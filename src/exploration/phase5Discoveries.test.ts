import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { FighterId } from '../engine/types';
import { ALL_EXPLORATION_ACTIVITIES } from './activities';
import { EXPLORATION_AREAS } from './areas';
import {
  ALL_EXPLORATION_DISCOVERIES,
  countBlackDiscoveryResonanceTargets,
  EXPLORATION_DISCOVERIES,
  getAreaExplorationDiscoveries,
  getEffectiveDiscoveryInteractRange,
  isDiscoveryFound,
  isDiscoveryResonatingForPlayer,
} from './discoveries';
import { RANDOM_ENCOUNTERS } from './encounters';
import {
  buildExplorationHudSnapshot,
  closeActiveDiscoveryModal,
  closePoliceCaseBoard,
  closeWorldMap,
  createExplorationState,
  inspectExplorationDiscovery,
  openPoliceCaseBoard,
  openWorldMap,
  startExplorationActivity,
  stepExploration,
  triggerActiveInteraction,
} from './engine';
import { ALL_EXPLORATION_ERRANDS } from './errands';
import {
  awardExplorationPounds,
  createDefaultExplorationSave,
  recordCompletedExplorationEncounter,
  recordExplorationActivityCompletion,
  recordExplorationAreaVisit,
  recordExplorationErrandProgress,
  recordExplorationSecretDiscovery,
  sanitizeExplorationSaveData,
} from './explorationSave';
import {
  ALL_EXPLORATION_AREA_IDS,
  ALL_FIELD_GUIDE_STAMPS,
  ALL_MONEY_MILESTONES,
  syncDerivedFieldGuideProgress,
} from './fieldGuide';
import { ALL_STORY_SIDE_MISSIONS, createDefaultStorySave } from './story';
import {
  ActiveExplorationDiscoveryModal,
  AreaId,
  ExplorationInputState,
  ExplorationState,
} from './types';

const IDLE_INPUT: ExplorationInputState = {
  left: false,
  right: false,
  down: false,
  sprint: false,
  jump: false,
  jumpPressed: false,
  interactPressed: false,
};

const ALL_SIX_FIGHTERS: readonly FighterId[] = [
  'green',
  'blue',
  'black',
  'white',
  'orange',
  'red',
];

function createIsolatedTestState(
  areaId: AreaId,
  avatarId: FighterId,
  x: number,
  y = 0
): ExplorationState {
  const state = createExplorationState(areaId, 1440, 900, avatarId);
  state.explorationProgress = createDefaultExplorationSave();
  state.player.x = x;
  state.player.y = y;
  state.player.grounded = true;
  return state;
}

test('Phase 5 catalogue: all 8 environmental discoveries match Field Guide stamps 1:1, have valid terrain placement & spatial clearance', () => {
  assert.equal(ALL_EXPLORATION_DISCOVERIES.length, 8);

  const discoveryStamps = ALL_FIELD_GUIDE_STAMPS.filter(
    (s) => s.category === 'discoveries'
  );
  assert.equal(discoveryStamps.length, 8);

  const stampIdSet = new Set(discoveryStamps.map((s) => s.id));
  const seenStampIds = new Set<string>();
  const allEncounters = Object.values(RANDOM_ENCOUNTERS);

  for (const def of ALL_EXPLORATION_DISCOVERIES) {
    assert.ok(stampIdSet.has(def.stampId), `${def.id} must map to a valid discoveries stamp`);
    assert.ok(!seenStampIds.has(def.stampId), `Duplicate stampId ${def.stampId}`);
    seenStampIds.add(def.stampId);

    const area = EXPLORATION_AREAS[def.areaId];
    assert.ok(area, `Area ${def.areaId} must exist for ${def.id}`);
    assert.ok(
      def.x >= area.wallThickness + 60 && def.x <= area.worldWidth - area.wallThickness - 60,
      `${def.id} x=${def.x} must sit cleanly inside ${def.areaId} [0..${area.worldWidth}]`
    );

    // Must not overlap default spawn point on same vertical level
    if (Math.abs(area.spawn.y - def.y) < 70) {
      const spawnDx = Math.abs(area.spawn.x - def.x);
      assert.ok(
        spawnDx >= 140,
        `${def.id} (${def.x}) must remain clear of ${def.areaId} spawn (${area.spawn.x}) (dx=${spawnDx})`
      );
    }

    // Must rest cleanly on ground (y === 0) or on an existing solid/platform top in that area
    if (def.y < 0) {
      const supportingSurface = area.solids.find(
        (s) =>
          Math.abs(s.y - def.y) <= 2 &&
          def.x >= s.x + 20 &&
          def.x <= s.x + s.width - 20
      );
      assert.ok(
        supportingSurface,
        `${def.id} at (${def.x}, ${def.y}) must rest on a valid platform/solid top in ${def.areaId}`
      );
    } else {
      assert.equal(def.y, 0, `${def.id} ground discovery must have y=0`);
    }

    // Clearance from exits on same vertical level
    for (const exit of area.exits) {
      const exitCenterX = exit.x + exit.width * 0.5;
      const exitBottomY = exit.y + exit.height;
      if (Math.abs(exitBottomY - def.y) < 70) {
        const dx = Math.abs(exitCenterX - def.x);
        assert.ok(
          dx >= 120,
          `${def.id} (${def.x}) overlaps exit ${exit.id} (${exitCenterX}) in ${def.areaId} (dx=${dx})`
        );
      }
    }

    // Clearance from area interactables on same vertical level
    for (const inter of area.interactables) {
      const interY = inter.y ?? 0;
      const nearSameFloor =
        (def.y === 0 && interY <= 0 && interY >= -280) ||
        Math.abs(interY - def.y) < 70;
      if (nearSameFloor) {
        const dx = Math.abs(inter.x - def.x);
        assert.ok(
          dx >= 120,
          `${def.id} (${def.x}) overlaps interactable ${inter.id} (${inter.x}) in ${def.areaId} (dx=${dx})`
        );
      }
    }

    // Clearance from Act II Story Side Relays
    for (const sm of ALL_STORY_SIDE_MISSIONS) {
      if (sm.areaId !== def.areaId) continue;
      const smY = sm.y ?? 0;
      if (Math.abs(smY - def.y) < 70) {
        const dx = Math.abs(sm.x - def.x);
        assert.ok(
          dx >= 120,
          `${def.id} (${def.x}) overlaps side relay ${sm.id} (${sm.x}) in ${def.areaId}`
        );
      }
    }

    // Clearance from Random Encounters on same vertical level
    for (const enc of allEncounters) {
      if (enc.areaId !== def.areaId) continue;
      if (Math.abs(def.y) < 70) {
        const dx = Math.abs(enc.x - def.x);
        assert.ok(
          dx >= 120,
          `${def.id} (${def.x}) overlaps encounter ${enc.id} (${enc.x}) in ${def.areaId}`
        );
      }
    }

    // Clearance from Timed Activity start beacons on same vertical level
    for (const act of ALL_EXPLORATION_ACTIVITIES) {
      if (act.areaId !== def.areaId) continue;
      if (Math.abs(act.startY - def.y) < 70) {
        const dx = Math.abs(act.startX - def.x);
        assert.ok(
          dx >= 120,
          `${def.id} (${def.x}) overlaps activity start ${act.id} (${act.startX}) in ${def.areaId}`
        );
      }
    }

    // Clearance from Phase 4 Errand targets on same vertical level
    for (const err of ALL_EXPLORATION_ERRANDS) {
      for (const target of err.targets) {
        if (target.areaId !== def.areaId) continue;
        if (Math.abs(target.y - def.y) < 70) {
          const dx = Math.abs(target.x - def.x);
          assert.ok(
            dx >= 140,
            `${def.id} (${def.x}) overlaps Phase 4 errand target ${target.id} (${target.x}) in ${def.areaId} (dx=${dx})`
          );
        }
      }
    }

    // Clearance from spawned NPCs on same vertical level (check both Green and Black avatars)
    for (const probeAvatar of ['green', 'black'] as const) {
      const probeState = createExplorationState(def.areaId, 1440, 900, probeAvatar);
      for (const npc of probeState.npcs) {
        if (Math.abs(npc.y - def.y) < 70) {
          const dx = Math.abs(npc.x - def.x);
          assert.ok(
            dx >= 140,
            `${def.id} (${def.x}) overlaps NPC ${npc.id} (${npc.x}) in ${def.areaId} when playing as ${probeAvatar} (dx=${dx})`
          );
        }
      }
    }

    // Every playable fighter must have a bespoke character remark
    for (const fighterId of ALL_SIX_FIGHTERS) {
      const remark = def.characterRemarks[fighterId];
      assert.ok(
        typeof remark === 'string' && remark.trim().length >= 16,
        `${def.id} must provide a meaningful remark for ${fighterId}`
      );
    }
  }
});

test('Phase 5 narrative-only money rule: only story-justified discoveries award modest £, never arbitrary coin drops', () => {
  const moneyDiscoveries = ALL_EXPLORATION_DISCOVERIES.filter(
    (d) => d.rewardPounds > 0
  );
  const loreOnlyDiscoveries = ALL_EXPLORATION_DISCOVERIES.filter(
    (d) => d.rewardPounds === 0
  );

  assert.equal(moneyDiscoveries.length, 3);
  assert.equal(loreOnlyDiscoveries.length, 5);

  let totalDiscoveryPounds = 0;
  for (const d of moneyDiscoveries) {
    assert.ok(
      d.rewardPounds >= 4 && d.rewardPounds <= 5,
      `${d.id} narrative reward (£${d.rewardPounds}) must remain modest (£4–£5)`
    );
    assert.ok(
      typeof d.rewardReason === 'string' && d.rewardReason.trim().length > 10,
      `${d.id} must explain why money was found narratively`
    );
    totalDiscoveryPounds += d.rewardPounds;
  }
  assert.equal(totalDiscoveryPounds, 14);
});

test('Phase 5 lineless art discipline: discoveryRenderer.ts contains zero black stroke calls', () => {
  const rendererPath = path.resolve(process.cwd(), 'src/exploration/discoveryRenderer.ts');
  const source = fs.readFileSync(rendererPath, 'utf8');
  assert.equal(/\.\s*stroke\s*\(/.test(source), false, 'discoveryRenderer.ts must not call ctx.stroke()');
  assert.equal(/\.\s*strokeRect\s*\(/.test(source), false, 'discoveryRenderer.ts must not call ctx.strokeRect()');
  assert.equal(/\.\s*strokeText\s*\(/.test(source), false, 'discoveryRenderer.ts must not call ctx.strokeText()');
});

test('Phase 5 inspection, character voice, persistence & strict anti-farming on lore-only (£0) and narrative (£5) discoveries', () => {
  // 1. Lore-only discovery (£0): Charred Application in Green's Living Room as Black
  const state = createIsolatedTestState(
    'greens_living_room',
    'black',
    EXPLORATION_DISCOVERIES.discovery_fireplace_form.x
  );

  // Step once to pick up nearby discovery
  stepExploration(state, IDLE_INPUT, 1440, 900);
  assert.equal(state.nearbyDiscoveryId, 'discovery_fireplace_form');

  const preHud = buildExplorationHudSnapshot(state);
  assert.equal(preHud.nearbyInteractable?.isDiscovery, true);
  assert.equal(preHud.nearbyInteractable?.promptText, 'Inspect Charred Paper');

  // Press E -> opens discovery modal with Black's remark, £0, grants stamp
  const triggered = triggerActiveInteraction(state);
  assert.equal(triggered, true);
  assert.ok(state.activeDiscovery);
  assert.equal(state.activeDiscovery.id, 'discovery_fireplace_form');
  assert.equal(state.activeDiscovery.isFirstDiscovery, true);
  assert.equal(state.activeDiscovery.poundsAwarded, 0);
  assert.equal(
    state.activeDiscovery.characterRemark,
    EXPLORATION_DISCOVERIES.discovery_fireplace_form.characterRemarks.black
  );
  assert.equal(state.explorationProgress.pounds, 0);
  assert.equal(
    isDiscoveryFound(state.explorationProgress, 'discovery_fireplace_form'),
    true
  );
  assert.ok(
    state.explorationProgress.fieldGuideStamps.includes('discovery_fireplace_form')
  );
  assert.equal(
    state.explorationProgress.worldFlags['discovery_fireplace_form_logged'],
    true
  );

  // Closing via E key in stepExploration dismisses modal cleanly
  stepExploration(
    state,
    { ...IDLE_INPUT, interactPressed: true },
    1440,
    900
  );
  assert.equal(state.activeDiscovery, null);

  // 2. Narrative-money discovery (£5): Garage Blueprints as Green
  const garageState = createIsolatedTestState(
    'greens_garage',
    'green',
    EXPLORATION_DISCOVERIES.discovery_garage_sketches.x
  );
  garageState.explorationProgress = state.explorationProgress;
  stepExploration(garageState, IDLE_INPUT, 1440, 900);
  assert.equal(garageState.nearbyDiscoveryId, 'discovery_garage_sketches');

  assert.equal(triggerActiveInteraction(garageState), true);
  const firstModal = garageState.activeDiscovery;
  assert.ok(firstModal);
  assert.equal(firstModal.isFirstDiscovery, true);
  assert.equal(firstModal.poundsAwarded, 5);
  assert.equal(garageState.explorationProgress.pounds, 5);
  assert.equal(garageState.explorationProgress.lifetimePoundsEarned, 5);
  assert.equal(
    firstModal.characterRemark,
    EXPLORATION_DISCOVERIES.discovery_garage_sketches.characterRemarks.green
  );

  // Opening World Map while discovery modal is open clears activeDiscovery (no modal overlap)
  assert.equal(openWorldMap(garageState), true);
  assert.equal(garageState.activeDiscovery, null);
  assert.equal(garageState.worldMapOpen, true);
  garageState.worldMapOpen = false;

  // Re-inspecting Garage Blueprints must NOT re-award £5 (anti-farming)
  assert.equal(
    inspectExplorationDiscovery(garageState, 'discovery_garage_sketches'),
    true
  );
  const repeatModal = garageState.activeDiscovery as ActiveExplorationDiscoveryModal | null;
  assert.ok(repeatModal);
  assert.equal(repeatModal.isFirstDiscovery, false);
  assert.equal(repeatModal.poundsAwarded, 0);
  assert.equal(garageState.explorationProgress.pounds, 5);
  assert.equal(garageState.explorationProgress.lifetimePoundsEarned, 5);
  assert.equal(closeActiveDiscoveryModal(garageState), true);
  assert.equal(garageState.activeDiscovery, null);

  // Persistence round-trip via sanitizeExplorationSaveData preserves secrets, flags, stamps & wallet
  const serialized = JSON.parse(JSON.stringify(garageState.explorationProgress));
  const sanitized = sanitizeExplorationSaveData(serialized);
  assert.deepEqual(sanitized.discoveredSecretIds, [
    'discovery_fireplace_form',
    'discovery_garage_sketches',
  ]);
  assert.equal(sanitized.pounds, 5);
  assert.equal(sanitized.worldFlags['discovery_garage_sketches_logged'], true);
});

test('Phase 5 character perk synergies (non-gating): Black Jail-Orb Resonance senses secrets; Blue Telekinetic Reach extends range', () => {
  const hearth = EXPLORATION_DISCOVERIES.discovery_fireplace_form;

  // Black senses undiscovered hearth secret at 320px away
  assert.equal(
    isDiscoveryResonatingForPlayer('black', hearth.x - 320, 0, hearth, []),
    true
  );
  // Green does not have Jail-Orb Resonance
  assert.equal(
    isDiscoveryResonatingForPlayer('green', hearth.x - 100, 0, hearth, []),
    false
  );
  // Once discovered, Black's resonance stops pinging it
  assert.equal(
    isDiscoveryResonatingForPlayer(
      'black',
      hearth.x - 100,
      0,
      hearth,
      ['discovery_fireplace_form']
    ),
    false
  );

  // Live HUD resonanceNearbyCount increments for Black near an undiscovered secret, then drops to 0 after discovery
  const blackState = createIsolatedTestState(
    'greens_living_room',
    'black',
    hearth.x - 260
  );
  stepExploration(blackState, IDLE_INPUT, 1440, 900);
  const hudBefore = buildExplorationHudSnapshot(blackState);
  assert.ok(
    hudBefore.activePerk.resonanceNearbyCount >= 1,
    'Black HUD should sense undiscovered hearth secret within 460px'
  );
  assert.equal(
    countBlackDiscoveryResonanceTargets(
      'black',
      'greens_living_room',
      hearth.x - 260,
      0,
      []
    ),
    1
  );

  // Discover it -> resonance count drops
  inspectExplorationDiscovery(blackState, 'discovery_fireplace_form');
  closeActiveDiscoveryModal(blackState);
  stepExploration(blackState, IDLE_INPUT, 1440, 900);
  assert.equal(
    countBlackDiscoveryResonanceTargets(
      'black',
      'greens_living_room',
      hearth.x - 260,
      0,
      blackState.explorationProgress.discoveredSecretIds
    ),
    0
  );

  // Blue Telekinetic Reach adds +36px (132px total) vs baseline 96px for other fighters
  assert.equal(getEffectiveDiscoveryInteractRange('green', hearth), 96);
  assert.equal(getEffectiveDiscoveryInteractRange('blue', hearth), 132);

  // At dx = 114px: Blue can reach, Green cannot yet (must walk 18px closer — zero gating!)
  const blueReachState = createIsolatedTestState(
    'greens_garage',
    'blue',
    EXPLORATION_DISCOVERIES.discovery_garage_sketches.x - 114
  );
  stepExploration(blueReachState, IDLE_INPUT, 1440, 900);
  assert.equal(blueReachState.nearbyDiscoveryId, 'discovery_garage_sketches');

  const greenFarState = createIsolatedTestState(
    'greens_garage',
    'green',
    EXPLORATION_DISCOVERIES.discovery_garage_sketches.x - 114
  );
  stepExploration(greenFarState, IDLE_INPUT, 1440, 900);
  assert.equal(greenFarState.nearbyDiscoveryId, null);

  // All 6 fighters can reach at baseline distance (dx = 70px)
  for (const fighterId of ALL_SIX_FIGHTERS) {
    const fState = createIsolatedTestState(
      'greens_garage',
      fighterId,
      EXPLORATION_DISCOVERIES.discovery_garage_sketches.x - 70
    );
    stepExploration(fState, IDLE_INPUT, 1440, 900);
    assert.equal(
      fState.nearbyDiscoveryId,
      'discovery_garage_sketches',
      `${fighterId} must be able to inspect discovery at baseline distance`
    );
  }
});

test('Phase 5 end-to-end 24/24 Field Guide stamps & 4/4 Money Milestones (£300 Bail Fund Ready!) are fully achievable and isolated from StorySaveData', () => {
  let save = createDefaultExplorationSave();
  const storySnapshot = JSON.stringify(createDefaultStorySave());

  // 1. Visit all 40 exploration areas -> 5 District stamps
  for (const areaId of ALL_EXPLORATION_AREA_IDS) {
    save = recordExplorationAreaVisit(save, areaId).save;
  }

  // 2. Complete all 4 timed activities -> 4 Activity stamps (£80 total)
  for (const act of ALL_EXPLORATION_ACTIVITIES) {
    save = recordExplorationActivityCompletion(save, act.id, {
      bestTimeMs: Math.round(((act.timeLimitFrames / 60) - 5) * 1000),
      stampId: act.stampId,
    }).save;
    save = awardExplorationPounds(save, act.rewardPounds).save;
  }

  // 3. Complete all 3 multi-step NPC errands -> 3 Errand stamps (£85 total)
  for (const err of ALL_EXPLORATION_ERRANDS) {
    save = recordExplorationErrandProgress(
      save,
      err.id,
      { stage: err.targets.length, completed: true },
      {
        completeActivityId: err.id,
        stampId: err.stampId,
        rewardPounds: err.rewardPounds,
      }
    ).save;
  }

  // 4. Find all 8 Environmental Discoveries -> 8 Discovery stamps (£14 total)
  for (const disc of ALL_EXPLORATION_DISCOVERIES) {
    save = recordExplorationSecretDiscovery(save, disc.id, disc.stampId, {
      rewardPounds: disc.rewardPounds,
      worldFlag: disc.worldFlag,
    }).save;
  }

  // 5. Resolve all 20 Random Encounters -> 4 Encounter stamps (1 / 5 / 10 / 15) + encounter £
  for (const enc of Object.values(RANDOM_ENCOUNTERS)) {
    save = recordCompletedExplorationEncounter(save, enc.id).save;
    save = awardExplorationPounds(save, 10).save;
  }

  const synced = syncDerivedFieldGuideProgress(save).save;

  // Every single one of the 24 Field Guide stamps is earned!
  assert.equal(synced.fieldGuideStamps.length, 24);
  for (const stamp of ALL_FIELD_GUIDE_STAMPS) {
    assert.ok(
      synced.fieldGuideStamps.includes(stamp.id),
      `Expected stamp ${stamp.id} to be earned in complete 24/24 playthrough`
    );
  }

  // Total lifetime earnings easily clears £300 Bail Fund Ready! milestone
  assert.ok(
    synced.lifetimePoundsEarned >= 300,
    `Expected complete Update 2D.2 playthrough earnings (£${synced.lifetimePoundsEarned}) to reach £300 milestone`
  );
  assert.equal(synced.unlockedMoneyMilestones.length, ALL_MONEY_MILESTONES.length);
  for (const m of ALL_MONEY_MILESTONES) {
    assert.ok(synced.unlockedMoneyMilestones.includes(m.id));
  }

  // Verify helper lookup returns discoveries per area cleanly
  assert.equal(getAreaExplorationDiscoveries('greens_living_room').length, 1);
  assert.equal(getAreaExplorationDiscoveries('downtown_rooftops').length, 1);
  assert.equal(getAreaExplorationDiscoveries('sandy_desert').length, 0);

  // StorySaveData untouched
  assert.equal(JSON.stringify(createDefaultStorySave()), storySnapshot);
});

test('Update 2D.2 stabilisation regression: World Map & Police Case Board clear nearby activity/errand targets and restore them cleanly on close', () => {
  // 1. World Map opened near a Timed Activity start beacon & while an activity target is nearby
  const act = ALL_EXPLORATION_ACTIVITIES.find((a) => a.id === 'activity_crate_clear')!;
  const actState = createIsolatedTestState(act.areaId, 'green', act.startX);
  stepExploration(actState, IDLE_INPUT, 1440, 900);
  assert.equal(actState.nearbyActivityStartId, 'activity_crate_clear');

  assert.equal(openWorldMap(actState), true);
  assert.equal(actState.nearbyActivityStartId, null, 'openWorldMap must clear nearbyActivityStartId');
  stepExploration(actState, IDLE_INPUT, 1440, 900);
  assert.equal(actState.nearbyActivityStartId, null, 'stepExploration modal-pause must keep nearbyActivityStartId null');
  closeWorldMap(actState);
  assert.equal(actState.nearbyActivityStartId, 'activity_crate_clear', 'closeWorldMap must restore nearbyActivityStartId');

  // Start the activity and stand beside crate #1 -> open World Map -> nearbyActivityTargetId clears & restores on close
  assert.equal(startExplorationActivity(actState, 'activity_crate_clear'), true);
  actState.player.x = act.targets[0].x;
  actState.player.y = act.targets[0].y;
  stepExploration(actState, IDLE_INPUT, 1440, 900);
  assert.equal(actState.nearbyActivityTargetId, act.targets[0].id);

  assert.equal(openWorldMap(actState), true);
  assert.equal(actState.nearbyActivityTargetId, null, 'openWorldMap must clear nearbyActivityTargetId');
  stepExploration(actState, IDLE_INPUT, 1440, 900);
  assert.equal(actState.nearbyActivityTargetId, null);
  closeWorldMap(actState);
  assert.equal(actState.nearbyActivityTargetId, act.targets[0].id, 'closeWorldMap must restore nearbyActivityTargetId');

  // 2. Police Case Board & World Map opened near an active Errand drop-off target in Police Station
  const silverErrand = ALL_EXPLORATION_ERRANDS.find((e) => e.id === 'errand_silver_coffee')!;
  const dropoff = silverErrand.targets.find((t) => t.id === 'silver_coffee_police_dropoff')!;
  const policeState = createIsolatedTestState(dropoff.areaId, 'green', dropoff.x);
  policeState.explorationProgress = recordExplorationErrandProgress(
    policeState.explorationProgress,
    'errand_silver_coffee',
    { stage: 1, completed: false, flags: ['silver_coffee_pastry_pickup'] }
  ).save;
  stepExploration(policeState, IDLE_INPUT, 1440, 900);
  assert.equal(policeState.nearbyErrandTargetId, 'silver_coffee_police_dropoff');

  assert.equal(openPoliceCaseBoard(policeState), true);
  assert.equal(policeState.nearbyErrandTargetId, null, 'openPoliceCaseBoard must clear nearbyErrandTargetId');
  stepExploration(policeState, IDLE_INPUT, 1440, 900);
  assert.equal(policeState.nearbyErrandTargetId, null, 'stepExploration modal-pause must keep nearbyErrandTargetId null');
  closePoliceCaseBoard(policeState);
  assert.equal(
    policeState.nearbyErrandTargetId,
    'silver_coffee_police_dropoff',
    'closePoliceCaseBoard must restore nearbyErrandTargetId'
  );

  // Also verify Olive's Living Room receipt (x=455) and Hearth discovery (x=1320) are cleanly separated
  const oliveErrand = ALL_EXPLORATION_ERRANDS.find((e) => e.id === 'errand_olive_receipts')!;
  const livingReceipt = oliveErrand.targets.find((t) => t.id === 'olive_receipt_living_room')!;
  const hearth = EXPLORATION_DISCOVERIES.discovery_fireplace_form;
  assert.ok(Math.abs(livingReceipt.x - hearth.x) >= 140);

  const livingState = createIsolatedTestState('greens_living_room', 'black', livingReceipt.x);
  livingState.explorationProgress = recordExplorationErrandProgress(
    livingState.explorationProgress,
    'errand_olive_receipts',
    { stage: 1, completed: false }
  ).save;
  stepExploration(livingState, IDLE_INPUT, 1440, 900);
  assert.equal(livingState.nearbyErrandTargetId, 'olive_receipt_living_room');
  assert.equal(livingState.nearbyDiscoveryId, null);

  livingState.player.x = hearth.x;
  stepExploration(livingState, IDLE_INPUT, 1440, 900);
  assert.equal(livingState.nearbyDiscoveryId, 'discovery_fireplace_form');
  assert.equal(livingState.nearbyErrandTargetId, null);
});
