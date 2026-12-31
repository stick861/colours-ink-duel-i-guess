import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_EXPLORATION_ACTIVITIES,
  CORE_2D2_FIELD_GUIDE_ACTIVITY_IDS,
  countCore2D2CompletedActivities,
} from './activities';
import { EXPLORATION_AREAS, getExplorationArea } from './areas';
import { PLAYABLE_EXPLORATION_FIGHTERS } from './colourites';
import { ALL_EXPLORATION_DISCOVERIES } from './discoveries';
import { RANDOM_ENCOUNTERS } from './encounters';
import {
  acceptOrCompleteActiveDialogueErrand,
  advanceActiveDialogue,
  buildExplorationHudSnapshot,
  createExplorationState,
  getActiveAreaColliders,
  openNpcDialogue,
  resetExplorationStoryProgress,
  stepExploration,
  triggerActiveInteraction,
  triggerErrandTarget,
} from './engine';
import {
  ALL_EXPLORATION_ERRANDS,
  CORE_2D2_EXPLORATION_ERRANDS,
  EXPLORATION_ERRANDS,
  getErrandStatusForNpc,
  getInteractableAreaErrandTargets,
  OPTIONAL_2D3_EXPLORATION_ERRANDS,
} from './errands';
import {
  createDefaultExplorationSave,
  EXPLORATION_PROGRESS_SAVE_KEY,
  loadExplorationProgress,
  recordQuietMomentSeen,
  sanitizeExplorationSaveData,
  saveExplorationProgress,
} from './explorationSave';
import {
  ALL_EXPLORATION_AREA_IDS,
  ALL_FIELD_GUIDE_STAMPS,
  PERSISTENT_SHORTCUT_CATALOG,
} from './fieldGuide';
import { buildMasterySummary } from './masterySummary';
import { sampleAreaFloorY } from './minimapNavigation';
import { PLAYABLE_ROAMING_HANGOUTS } from './playableRoaming';
import {
  ALL_QUIET_MOMENTS,
  buildQuietMomentDialogue,
  getQuietMomentForArea,
  QUIET_MOMENT_CATALOGUE,
} from './quietMoments';
import { ALL_KEEPSAKES, ALL_PLUSHIES, ALL_SNACKS } from './shops';
import { ALL_STORY_SIDE_MISSIONS, createDefaultStorySave } from './story';
import { AreaId, ExplorationInputState, QuietMomentId } from './types';

const IDLE_INPUT: ExplorationInputState = {
  left: false,
  right: false,
  down: false,
  sprint: false,
  jump: false,
  jumpPressed: false,
  interactPressed: false,
};

const VILLAIN_IDS = new Set(['maroon_villain', 'crimson', 'obsidian', 'void', 'shadow']);

function installMockLocalStorage(): { store: Map<string, string>; restore: () => void } {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: mockStorage,
  };
  return {
    store,
    restore() {
      if (prevWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = prevWindow;
      }
    },
  };
}

test('Update 2D.3 Phase 4 — catalogues preserve 2D.2 totals (24 stamps, 3 core errands, 7 core activities) and all 40 areas remain reachable', () => {
  assert.equal(ALL_EXPLORATION_AREA_IDS.length, 40);
  assert.equal(ALL_FIELD_GUIDE_STAMPS.length, 24);
  assert.equal(CORE_2D2_EXPLORATION_ERRANDS.length, 3);
  assert.equal(OPTIONAL_2D3_EXPLORATION_ERRANDS.length, 2);
  assert.equal(ALL_EXPLORATION_ERRANDS.length, 5);
  assert.equal(ALL_QUIET_MOMENTS.length, 6);

  // Neither optional 2D.3 errand has a 2D.2 Field Guide stamp or inflates the X/7 core count
  for (const errand of OPTIONAL_2D3_EXPLORATION_ERRANDS) {
    assert.equal(errand.isOptionalExpansion, true);
    assert.equal(errand.stampId, undefined);
    assert.ok(!VILLAIN_IDS.has(errand.giverNpcId));
    assert.ok(!CORE_2D2_FIELD_GUIDE_ACTIVITY_IDS.has(errand.id));
  }

  assert.equal(
    countCore2D2CompletedActivities(['errand_turquoise_samples', 'errand_cyan_gear']),
    0
  );

  // Every exploration area remains reachable from Green's Living Room without perks or Phase 4 actions
  const visited = new Set<AreaId>(['greens_living_room']);
  const queue: AreaId[] = ['greens_living_room'];
  while (queue.length > 0) {
    const id = queue.shift()!;
    const area = getExplorationArea(id);
    for (const obj of area.interactables) {
      if (obj.actionKind === 'transition' && obj.targetAreaId && !visited.has(obj.targetAreaId)) {
        visited.add(obj.targetAreaId);
        queue.push(obj.targetAreaId);
      }
    }
    for (const ex of area.exits) {
      if (ex.targetAreaId && !visited.has(ex.targetAreaId)) {
        visited.add(ex.targetAreaId);
        queue.push(ex.targetAreaId);
      }
    }
  }
  assert.equal(visited.size, ALL_EXPLORATION_AREA_IDS.length);
  for (const areaId of ALL_EXPLORATION_AREA_IDS) {
    assert.ok(visited.has(areaId), `Area ${areaId} must remain reachable`);
  }
});

test('Update 2D.3 Phase 4 — geometry & spatial clearance for all 6 new errand targets and all 6 bedroom quiet moments (including Black bare-corner canon)', () => {
  for (const errand of OPTIONAL_2D3_EXPLORATION_ERRANDS) {
    for (const target of errand.targets) {
      const area = EXPLORATION_AREAS[target.areaId];
      assert.ok(area, `Area ${target.areaId} must exist for ${target.id}`);

      // Within playable wall bounds
      assert.ok(
        target.x >= area.wallThickness + 80 &&
          target.x <= area.worldWidth - area.wallThickness - 80,
        `Target ${target.id} at x=${target.x} must sit cleanly inside ${target.areaId} wall bounds`
      );

      // Exact floor Y match
      const expectedFloorY = sampleAreaFloorY(area, target.x);
      assert.equal(
        target.y,
        expectedFloorY,
        `Target ${target.id} y=${target.y} must match sampled floorY=${expectedFloorY} at x=${target.x}`
      );

      // Zero overlap with solid colliders
      const state = createExplorationState(target.areaId, 1280, 720, 'green');
      const solids = getActiveAreaColliders(state);
      const probeTop = target.y - 44;
      const probeBottom = target.y - 2;
      for (const col of solids) {
        const horizOverlap = target.x + 22 > col.x && target.x - 22 < col.x + col.width;
        const vertOverlap = probeBottom > col.y && probeTop < col.y + col.height;
        assert.equal(
          horizOverlap && vertOverlap,
          false,
          `Target ${target.id} in ${target.areaId} overlaps solid collider ${col.id}`
        );
      }

      // Clearance >= 140px from exits, doors/interactables, set pieces, encounters, activities, discoveries, story relays, NPCs & roaming hangouts
      for (const exit of area.exits) {
        const center = exit.x + exit.width * 0.5;
        assert.ok(
          Math.abs(target.x - center) >= 140,
          `Target ${target.id} too close to exit ${exit.id} (${Math.abs(target.x - center)}px)`
        );
      }
      for (const obj of area.interactables) {
        assert.ok(
          Math.abs(target.x - obj.x) >= 140,
          `Target ${target.id} too close to interactable ${obj.id} (${Math.abs(target.x - obj.x)}px)`
        );
      }
      for (const sp of area.setPieces ?? []) {
        assert.ok(
          Math.abs(target.x - sp.x) >= 140,
          `Target ${target.id} too close to set piece ${sp.id} (${Math.abs(target.x - sp.x)}px)`
        );
      }
      for (const enc of Object.values(RANDOM_ENCOUNTERS)) {
        if (enc.areaId !== target.areaId) continue;
        assert.ok(
          Math.abs(target.x - enc.x) >= 150,
          `Target ${target.id} too close to encounter ${enc.id} (${Math.abs(target.x - enc.x)}px)`
        );
      }
      for (const act of ALL_EXPLORATION_ACTIVITIES) {
        if (act.areaId !== target.areaId) continue;
        assert.ok(
          Math.abs(target.x - act.startX) >= 140,
          `Target ${target.id} too close to activity start ${act.id}`
        );
      }
      for (const disc of ALL_EXPLORATION_DISCOVERIES) {
        if (disc.areaId !== target.areaId) continue;
        assert.ok(
          Math.abs(target.x - disc.x) >= 140,
          `Target ${target.id} too close to discovery ${disc.id}`
        );
      }
      for (const relay of ALL_STORY_SIDE_MISSIONS) {
        if (relay.areaId !== target.areaId) continue;
        assert.ok(
          Math.abs(target.x - relay.x) >= 140,
          `Target ${target.id} too close to story side mission ${relay.id}`
        );
      }
      for (const npc of state.npcs) {
        assert.ok(
          Math.abs(target.x - npc.x) >= 140,
          `Target ${target.id} too close to NPC ${npc.id} (${Math.abs(target.x - npc.x)}px)`
        );
      }
      for (const hangout of PLAYABLE_ROAMING_HANGOUTS) {
        if (hangout.areaId !== target.areaId) continue;
        assert.ok(
          Math.abs(target.x - hangout.x) >= 140,
          `Target ${target.id} too close to roaming hangout ${hangout.id} (${Math.abs(target.x - hangout.x)}px)`
        );
      }
      // Clear of all existing core errand targets in the same area
      for (const otherErrand of CORE_2D2_EXPLORATION_ERRANDS) {
        for (const otherTarget of otherErrand.targets) {
          if (otherTarget.areaId !== target.areaId) continue;
          assert.ok(
            Math.abs(target.x - otherTarget.x) >= 140,
            `Target ${target.id} too close to core errand target ${otherTarget.id}`
          );
        }
      }
    }
  }

  // Bedroom quiet moments clearance & Black bare-corner canon verification
  for (const moment of ALL_QUIET_MOMENTS) {
    const area = EXPLORATION_AREAS[moment.areaId];
    assert.ok(area, `Bedroom area ${moment.areaId} must exist for ${moment.id}`);
    const obj = area.interactables.find((i) => i.quietMomentId === moment.id);
    assert.ok(obj, `Quiet moment interactable for ${moment.id} must exist in ${moment.areaId}`);
    assert.equal(obj.actionKind, 'quiet_moment');
    assert.ok(
      obj.x >= area.wallThickness + 40 && obj.x <= area.worldWidth - area.wallThickness - 40,
      `Quiet moment ${moment.id} must sit inside ${moment.areaId} bounds`
    );

    // Must not overlap hallway door or other interactables
    for (const other of area.interactables) {
      if (other.id === obj.id) continue;
      assert.ok(
        Math.abs(obj.x - other.x) >= 120,
        `Quiet moment ${moment.id} in ${moment.areaId} must keep >=120px clearance from ${other.id} (got ${Math.abs(obj.x - other.x)}px)`
      );
    }
  }

  // Black's bedroom canon: bare floorboards & single floor pillow only — zero added furniture/interactables
  const blackRoom = EXPLORATION_AREAS.bedroom_black;
  const blackFloorPillow = blackRoom.interactables.find((i) => i.id === 'black_floor_pillow');
  assert.ok(blackFloorPillow, 'bedroom_black must preserve exact black_floor_pillow interactable');
  assert.equal(blackFloorPillow.x, 928);
  assert.equal(blackFloorPillow.quietMomentId, 'moment_bedroom_black');
  assert.equal(
    blackRoom.interactables.length,
    2,
    'bedroom_black must stay minimal (only hallway door + bare floor pillow, zero added furniture)'
  );
  const blackCornerFurnitureColliders = getActiveAreaColliders(
    createExplorationState('bedroom_black', 1280, 720, 'black')
  ).filter((c) => c.id !== 'wall_left' && c.id !== 'wall_right' && c.x >= 640);
  assert.equal(
    blackCornerFurnitureColliders.length,
    0,
    "Black's corner of bedroom_black must have zero added furniture colliders"
  );
});

test('Update 2D.3 Phase 4 — Errand 4 (Turquoise: Woodland Spectrum Samples) full flow, £30 payout, world flag, and anti-farming', () => {
  const storage = installMockLocalStorage();
  try {
    const errand = EXPLORATION_ERRANDS.errand_turquoise_samples;
    const labState = createExplorationState('turquoises_lab', 1280, 720, 'blue');
    const startPounds = labState.explorationProgress.pounds;
    const startStamps = labState.explorationProgress.fieldGuideStamps.length;

    assert.equal(
      getErrandStatusForNpc(labState.explorationProgress, 'turquoise', 'turquoises_lab')?.kind,
      'offer'
    );

    // 1. Accept errand from Turquoise
    assert.equal(openNpcDialogue(labState, 'turquoise'), true);
    assert.equal(labState.activeDialogue?.errandAction?.errandId, 'errand_turquoise_samples');
    assert.equal(labState.activeDialogue?.errandAction?.kind, 'offer');

    const accepted = acceptOrCompleteActiveDialogueErrand(labState);
    assert.equal(accepted, true);
    assert.equal(labState.explorationProgress.errandProgress.errand_turquoise_samples?.stage, 1);
    assert.equal(
      labState.explorationProgress.errandProgress.errand_turquoise_samples?.completed,
      false
    );

    // Advance out of accept dialogue
    for (let i = 0; i < 6 && labState.activeDialogue; i += 1) {
      advanceActiveDialogue(labState);
    }

    // 2. Collect all 3 woodland specimens across the 3 Forest areas
    for (let idx = 0; idx < errand.targets.length; idx += 1) {
      const target = errand.targets[idx];
      const areaState = createExplorationState(target.areaId, 1280, 720, 'blue');
      const activeTargets = getInteractableAreaErrandTargets(
        areaState.explorationProgress,
        target.areaId
      );
      assert.ok(
        activeTargets.some((t) => t.id === target.id),
        `Specimen ${target.id} must be active in ${target.areaId}`
      );

      areaState.player.x = target.x;
      areaState.player.y = target.y;
      const collected = triggerErrandTarget(areaState, target.id);
      assert.equal(collected, true);
      assert.equal(
        areaState.explorationProgress.errandProgress.errand_turquoise_samples?.flags?.length,
        idx + 1
      );

      // Re-triggering the same specimen does nothing
      const repeat = triggerErrandTarget(areaState, target.id);
      assert.equal(repeat, false);
    }

    // 3. Return to Turquoise for turn-in
    const turnInState = createExplorationState('turquoises_lab', 1280, 720, 'blue');
    assert.equal(
      getErrandStatusForNpc(turnInState.explorationProgress, 'turquoise', 'turquoises_lab')?.kind,
      'turn_in'
    );
    assert.equal(openNpcDialogue(turnInState, 'turquoise'), true);
    assert.equal(turnInState.activeDialogue?.errandAction?.errandId, 'errand_turquoise_samples');
    assert.equal(turnInState.activeDialogue?.errandAction?.kind, 'turn_in');

    const completed = acceptOrCompleteActiveDialogueErrand(turnInState);
    assert.equal(completed, true);

    const saved = loadExplorationProgress();
    assert.equal(saved.pounds, startPounds + 30);
    assert.equal(saved.fieldGuideStamps.length, startStamps);
    assert.equal(saved.errandProgress.errand_turquoise_samples?.completed, true);
    assert.equal(saved.worldFlags.errand_turquoise_samples_done, true);
    assert.equal(countCore2D2CompletedActivities(saved.completedActivityIds), 0);

    // 4. Anti-farming: talking again offers no turn-in and grants £0
    const revisitState = createExplorationState('turquoises_lab', 1280, 720, 'blue');
    assert.equal(
      getErrandStatusForNpc(revisitState.explorationProgress, 'turquoise', 'turquoises_lab'),
      null
    );
    assert.equal(openNpcDialogue(revisitState, 'turquoise'), true);
    assert.equal(revisitState.activeDialogue?.errandAction, undefined);
    assert.equal(loadExplorationProgress().pounds, startPounds + 30);
  } finally {
    storage.restore();
  }
});

test('Update 2D.3 Phase 4 — Errand 5 (Cyan: Lost Sports Kit) full flow, £26 payout, world flag, and anti-farming', () => {
  const storage = installMockLocalStorage();
  try {
    const errand = EXPLORATION_ERRANDS.errand_cyan_gear;
    const groundsState = createExplorationState('school_grounds', 1280, 720, 'orange');
    const startPounds = groundsState.explorationProgress.pounds;

    assert.equal(openNpcDialogue(groundsState, 'cyan'), true);
    assert.equal(groundsState.activeDialogue?.errandAction?.errandId, 'errand_cyan_gear');
    assert.equal(groundsState.activeDialogue?.errandAction?.kind, 'offer');
    assert.equal(acceptOrCompleteActiveDialogueErrand(groundsState), true);

    for (const target of errand.targets) {
      const areaState = createExplorationState(target.areaId, 1280, 720, 'orange');
      areaState.player.x = target.x;
      areaState.player.y = target.y;
      assert.equal(triggerErrandTarget(areaState, target.id), true);
    }

    const turnInState = createExplorationState('school_grounds', 1280, 720, 'orange');
    assert.equal(openNpcDialogue(turnInState, 'cyan'), true);
    assert.equal(turnInState.activeDialogue?.errandAction?.errandId, 'errand_cyan_gear');
    assert.equal(turnInState.activeDialogue?.errandAction?.kind, 'turn_in');
    assert.equal(acceptOrCompleteActiveDialogueErrand(turnInState), true);

    const saved = loadExplorationProgress();
    assert.equal(saved.pounds, startPounds + 26);
    assert.equal(saved.errandProgress.errand_cyan_gear?.completed, true);
    assert.equal(saved.worldFlags.errand_cyan_gear_done, true);
    assert.equal(countCore2D2CompletedActivities(saved.completedActivityIds), 0);

    // Repeat visit cannot re-claim
    const revisit = createExplorationState('school_grounds', 1280, 720, 'orange');
    assert.equal(openNpcDialogue(revisit, 'cyan'), true);
    assert.equal(revisit.activeDialogue?.errandAction, undefined);
    assert.equal(loadExplorationProgress().pounds, startPounds + 26);
  } finally {
    storage.restore();
  }
});

test('Update 2D.3 Phase 4 — all 6 House Bedroom Quiet Moments open character-voiced dialogue for every Colourite and persist without duplicates', () => {
  const storage = installMockLocalStorage();
  try {
    // Every playable Colourite has bespoke multi-line voice for every bedroom
    for (const moment of ALL_QUIET_MOMENTS) {
      assert.equal(getQuietMomentForArea(moment.areaId)?.id, moment.id);
      for (const fighter of PLAYABLE_EXPLORATION_FIGHTERS) {
        const dialogue = buildQuietMomentDialogue(moment.id, fighter.id);
        assert.ok(
          dialogue.lines.length >= 3,
          `${moment.id} for ${fighter.id} must have intro + at least 2 character lines`
        );
        for (const line of dialogue.lines) {
          assert.ok(
            line.text.trim().length > 10,
            `Dialogue line for ${moment.id}/${fighter.id} must be substantive`
          );
        }
      }
    }

    // Trigger all 6 via engine interaction across all 6 bedrooms
    for (let i = 0; i < ALL_QUIET_MOMENTS.length; i += 1) {
      const moment = ALL_QUIET_MOMENTS[i];
      const fighter = PLAYABLE_EXPLORATION_FIGHTERS[i % PLAYABLE_EXPLORATION_FIGHTERS.length];
      const state = createExplorationState(moment.areaId, 1280, 720, fighter.id);
      const spot = state.area.interactables.find((obj) => obj.quietMomentId === moment.id);
      assert.ok(spot, `Quiet moment spot for ${moment.id} must exist`);

      state.player.x = spot.x;
      state.player.y = spot.anchorY ?? sampleAreaFloorY(state.area, spot.x);
      stepExploration(state, IDLE_INPUT);

      const triggered = triggerActiveInteraction(state);
      assert.equal(triggered, true, `Interaction must trigger quiet moment ${moment.id}`);
      assert.ok(state.activeDialogue, `Quiet moment ${moment.id} must open activeDialogue`);
      assert.ok(state.activeDialogue.npcName.includes(moment.roomLabel));
      assert.ok(state.explorationProgress.seenQuietMomentIds.includes(moment.id));

      const hud = buildExplorationHudSnapshot(state);
      assert.ok(hud.explorationProgress.seenQuietMomentIds.includes(moment.id));
    }

    const loaded = loadExplorationProgress();
    assert.equal(loaded.seenQuietMomentIds.length, 6);

    // Repeating an already-seen quiet moment does not duplicate IDs
    const repeat = recordQuietMomentSeen(loaded, 'moment_bedroom_black');
    assert.equal(repeat.changed, false);
    assert.equal(repeat.save.seenQuietMomentIds.length, 6);
  } finally {
    storage.restore();
  }
});

test('Update 2D.3 Phase 4 — buildMasterySummary, legacy save sanitization, and Story reset isolation', () => {
  const storage = installMockLocalStorage();
  try {
    // 1. Empty default save produces clean 0-progress Mastery summary
    const emptySave = createDefaultExplorationSave();
    const emptySummary = buildMasterySummary(emptySave);
    assert.equal(emptySummary.goldMedalsEarned, 0);
    assert.equal(emptySummary.totalActivities, 6);
    assert.equal(emptySummary.keepsakesOwned, 0);
    assert.equal(emptySummary.totalKeepsakes, 9);
    assert.equal(emptySummary.plushiesOwned, 0);
    assert.equal(emptySummary.totalPlushies, 6);
    assert.equal(emptySummary.shelfItemsOwned, 0);
    assert.equal(emptySummary.totalShelfSlots, 15);
    assert.equal(emptySummary.optionalErrandsCompleted, 0);
    assert.equal(emptySummary.totalOptionalErrands, 2);
    assert.equal(emptySummary.quietMomentsSeen, 0);
    assert.equal(emptySummary.totalQuietMoments, 6);
    assert.equal(emptySummary.uniqueSnackGiftsShared, 0);
    assert.equal(emptySummary.totalPossibleSnackGifts, 15);
    assert.equal(emptySummary.shortcutsUnlocked, 0);
    assert.equal(emptySummary.totalShortcuts, 8);
    assert.equal(emptySummary.isMasteryComplete, false);

    // 2. Legacy Phase 3 save missing seenQuietMomentIds migrates cleanly & strips bogus IDs
    const legacy = sanitizeExplorationSaveData({
      version: 1,
      pounds: 95,
      seenQuietMomentIds: [
        'moment_bedroom_green',
        'moment_bogus_room',
        'moment_bedroom_green',
      ] as unknown as QuietMomentId[],
    });
    assert.deepEqual(legacy.seenQuietMomentIds, ['moment_bedroom_green']);

    const omittedLegacy = sanitizeExplorationSaveData({ version: 1, pounds: 40 });
    assert.deepEqual(omittedLegacy.seenQuietMomentIds, []);

    // 3. Full 100% Mastery save sets isMasteryComplete = true
    const fullSave = createDefaultExplorationSave();
    for (const act of ALL_EXPLORATION_ACTIVITIES) {
      fullSave.activityMedals[act.id] = 'gold';
      fullSave.activityBestTimesMs[act.id] = act.medalThresholds.goldMs - 1000;
      fullSave.activityBestTimesByCharMs[act.id] = { green: act.medalThresholds.goldMs - 1000 };
    }
    fullSave.ownedKeepsakeIds = ALL_KEEPSAKES.map((k) => k.id);
    fullSave.ownedPlushieIds = ALL_PLUSHIES.map((p) => p.id);
    fullSave.errandProgress.errand_turquoise_samples = {
      stage: 3,
      completed: true,
      flags: EXPLORATION_ERRANDS.errand_turquoise_samples.targets.map((t) => t.id),
    };
    fullSave.errandProgress.errand_cyan_gear = {
      stage: 3,
      completed: true,
      flags: EXPLORATION_ERRANDS.errand_cyan_gear.targets.map((t) => t.id),
    };
    fullSave.seenQuietMomentIds = Object.keys(QUIET_MOMENT_CATALOGUE) as QuietMomentId[];
    for (const shortcut of PERSISTENT_SHORTCUT_CATALOG) {
      if (shortcut.kind === 'relay') {
        fullSave.persistedRelayStates[shortcut.key] = true;
      } else {
        fullSave.persistedBrokenSetPieces[shortcut.key] = true;
      }
    }
    for (const snack of ALL_SNACKS) {
      for (const npcId of snack.eligibleNpcIds) {
        const list = fullSave.giftedNpcSnacks[npcId] ?? [];
        if (!list.includes(snack.id)) list.push(snack.id);
        fullSave.giftedNpcSnacks[npcId] = list;
      }
    }

    const fullSummary = buildMasterySummary(fullSave);
    assert.equal(fullSummary.goldMedalsEarned, 6);
    assert.equal(fullSummary.shelfItemsOwned, 15);
    assert.equal(fullSummary.optionalErrandsCompleted, 2);
    assert.equal(fullSummary.quietMomentsSeen, 6);
    assert.equal(fullSummary.shortcutsUnlocked, 8);
    assert.equal(fullSummary.uniqueSnackGiftsShared, 15);
    assert.equal(fullSummary.isMasteryComplete, true);

    // 4. Story campaign reset does NOT erase Phase 1-4 exploration save data
    saveExplorationProgress(fullSave);
    const storyBefore = JSON.stringify(createDefaultStorySave());
    const resetState = createExplorationState('greens_living_room', 1280, 720, 'green');
    resetExplorationStoryProgress(resetState);
    const afterStoryReset = loadExplorationProgress();
    assert.equal(afterStoryReset.seenQuietMomentIds.length, 6);
    assert.equal(afterStoryReset.errandProgress.errand_turquoise_samples?.completed, true);
    assert.equal(afterStoryReset.errandProgress.errand_cyan_gear?.completed, true);
    assert.equal(afterStoryReset.ownedKeepsakeIds.length, 9);
    assert.equal(afterStoryReset.ownedPlushieIds.length, 6);
    assert.ok(storage.store.has(EXPLORATION_PROGRESS_SAVE_KEY));
    assert.equal(JSON.stringify(createDefaultStorySave()), storyBefore);
  } finally {
    storage.restore();
  }
});
