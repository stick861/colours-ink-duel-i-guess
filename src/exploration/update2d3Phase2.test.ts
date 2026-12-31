import assert from 'node:assert/strict';
import test from 'node:test';
import { FighterId } from '../engine/types';
import {
  ALL_EXPLORATION_ACTIVITIES,
  CORE_2D2_EXPLORATION_ACTIVITIES,
  CORE_2D2_FIELD_GUIDE_ACTIVITY_IDS,
  countCore2D2CompletedActivities,
  evaluateActivityMedal,
  evaluateActivityMedalForId,
  EXPLORATION_ACTIVITIES,
  pickHigherMedal,
} from './activities';
import { getExplorationArea } from './areas';
import { getNpcDefinitionsForArea, PLAYABLE_EXPLORATION_FIGHTERS } from './colourites';
import { ALL_EXPLORATION_DISCOVERIES } from './discoveries';
import { RANDOM_ENCOUNTERS } from './encounters';
import {
  buildExplorationHudSnapshot,
  closeArcadeHighScoreBoard,
  createExplorationState,
  openArcadeHighScoreBoard,
  resetExplorationStoryProgress,
  startExplorationActivity,
  stepExploration,
  triggerActiveInteraction,
} from './engine';
import { ALL_EXPLORATION_ERRANDS } from './errands';
import {
  createDefaultExplorationSave,
  EXPLORATION_PROGRESS_SAVE_KEY,
  loadExplorationProgress,
  recordExplorationActivityCompletion,
  sanitizeExplorationSaveData,
  saveExplorationProgress,
} from './explorationSave';
import { ALL_FIELD_GUIDE_STAMPS } from './fieldGuide';
import { sampleAreaFloorY } from './minimapNavigation';
import { PLAYABLE_ROAMING_HANGOUTS } from './playableRoaming';
import { ALL_STORY_SIDE_MISSIONS, createDefaultStorySave } from './story';
import {
  AreaDefinition,
  ExplorationActivityId,
  ExplorationInputState,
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

function installMockLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem(key: string): string | null {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string): void {
      store.set(key, String(value));
    },
    removeItem(key: string): void {
      store.delete(key);
    },
    clear(): void {
      store.clear();
    },
    key(index: number): string | null {
      return Array.from(store.keys())[index] ?? null;
    },
    get length(): number {
      return store.size;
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

function isRestingOnFloorOrPlatform(
  area: AreaDefinition,
  x: number,
  y: number
): boolean {
  const floorY = sampleAreaFloorY(area, x);
  if (Math.abs(y - floorY) <= 4) return true;
  return area.solids.some(
    (s) =>
      s.type === 'platform' &&
      x >= s.x - 4 &&
      x <= s.x + s.width + 4 &&
      Math.abs(y - s.y) <= 4
  );
}

/**
 * 60fps physics-stepped runner proving that any playable Colourite can clear
 * a timed course via actual movement, variable-height jumps, and interactions
 * without relying on Phase 1 shortcuts or character-specific shortcuts.
 */
function simulatePhysicsCourseRun(
  activityId: ExplorationActivityId,
  fighterId: FighterId
): {
  status: 'active' | 'won' | 'failed';
  completionTimeMs: number | null;
  earnedMedal: 'bronze' | 'silver' | 'gold' | null;
  framesElapsed: number;
} {
  const def = EXPLORATION_ACTIVITIES[activityId];
  const state = createExplorationState(def.areaId, 1280, 720, fighterId);
  state.player.x = def.startX;
  state.player.y = def.startY;
  state.player.grounded = true;
  state.player.vx = 0;
  state.player.vy = 0;

  assert.equal(startExplorationActivity(state, activityId), true);

  let prevGrounded = state.player.grounded;
  let stuckFrames = 0;
  let lastX = state.player.x;
  let framesElapsed = 0;

  const maxFrames = def.timeLimitFrames + 120;
  for (let frame = 0; frame < maxFrames; frame += 1) {
    const act = state.activeActivity;
    if (!act || act.status !== 'active') break;
    framesElapsed = frame + 1;

    const nextIdx = act.targets.findIndex((t) => !t.completed);
    if (nextIdx < 0) break;
    const target = def.targets[nextIdx];
    const dx = target.x - state.player.x;
    const dy = target.y - state.player.y; // negative means target is higher up

    const input: ExplorationInputState = {
      left: dx < -10,
      right: dx > 10,
      down: false,
      sprint: def.kind === 'crate_clear' ? Math.abs(dx) > 12 : true,
      jump: false,
      jumpPressed: false,
      interactPressed: false,
    };

    if (Math.abs(state.player.x - lastX) < 0.8 && Math.abs(dx) > 30) {
      stuckFrames += 1;
    } else {
      stuckFrames = 0;
    }
    lastX = state.player.x;

    const needsDropThrough =
      dy > 45 && Math.abs(dx) < 80 && state.player.grounded && prevGrounded;
    const needsClimb = dy < -28;
    const needsJumpNow =
      !needsDropThrough && ((needsClimb && Math.abs(dx) < 420) || stuckFrames > 8);

    if (needsDropThrough) {
      input.down = true;
      input.jumpPressed = true;
      input.jump = true;
    } else if (needsJumpNow) {
      if (state.player.grounded && prevGrounded) {
        input.jumpPressed = true;
        input.jump = true;
      } else if (
        !state.player.grounded &&
        state.player.vy > 0.5 &&
        state.player.y > target.y + 18 &&
        state.player.airJumpsRemaining > 0
      ) {
        input.jumpPressed = true;
        input.jump = true;
      }
    }
    // Hold jump during ascent so variable-height jump reaches full apex cleanly
    if (!needsDropThrough && !state.player.grounded && state.player.vy < 0) {
      input.jump = true;
    }

    if (
      (def.kind === 'relay_circuit' || def.kind === 'crate_clear') &&
      Math.abs(dx) < 95 &&
      Math.abs(dy) < 95 &&
      frame % 3 === 0
    ) {
      input.interactPressed = true;
    }

    prevGrounded = state.player.grounded;
    stepExploration(state, input, 1280, 720);
  }

  return {
    status: state.activeActivity?.status ?? 'failed',
    completionTimeMs: state.activeActivity?.completionTimeMs ?? null,
    earnedMedal: state.activeActivity?.earnedMedal ?? null,
    framesElapsed,
  };
}

test('Update 2D.3 Phase 2 — catalogue has 6 courses, valid medal ordering, and clean geometry-aware clearance for new courses', () => {
  assert.equal(CORE_2D2_EXPLORATION_ACTIVITIES.length, 4);
  assert.equal(ALL_EXPLORATION_ACTIVITIES.length, 6);
  assert.equal(ALL_FIELD_GUIDE_STAMPS.length, 24);

  const newCourseIds: ExplorationActivityId[] = [
    'activity_campus_sprint',
    'activity_sunlit_glade_run',
  ];

  for (const act of ALL_EXPLORATION_ACTIVITIES) {
    const area = getExplorationArea(act.areaId);
    const timeLimitMs = Math.round((act.timeLimitFrames / 60) * 1000);
    assert.ok(act.medalThresholds.goldMs > 0);
    assert.ok(
      act.medalThresholds.goldMs < act.medalThresholds.silverMs,
      `${act.id} Gold threshold must be strictly faster than Silver`
    );
    assert.ok(
      act.medalThresholds.silverMs < act.medalThresholds.bronzeMs,
      `${act.id} Silver threshold must be strictly faster than Bronze`
    );
    assert.ok(
      act.medalThresholds.bronzeMs <= timeLimitMs,
      `${act.id} Bronze threshold must be <= course time limit`
    );
    assert.ok(
      isRestingOnFloorOrPlatform(area, act.startX, act.startY),
      `${act.id} start beacon must rest on a floor or platform`
    );
    assert.ok(act.rewardPounds >= 15 && act.rewardPounds <= 25);
  }

  // Geometry-/elevation-aware clearance for the 2 new optional courses
  for (const id of newCourseIds) {
    const act = EXPLORATION_ACTIVITIES[id];
    const area = getExplorationArea(act.areaId);
    assert.equal(act.isOptionalExpansion, true);
    assert.equal(act.stampId, undefined);

    for (const exit of area.exits) {
      const exitCenter = exit.x + exit.width * 0.5;
      assert.ok(
        Math.abs(act.startX - exitCenter) >= 120,
        `${id} start beacon must stay clear of exit ${exit.id}`
      );
    }

    for (const obj of area.interactables) {
      const objY = obj.anchorY ?? sampleAreaFloorY(area, obj.x);
      if (Math.abs(act.startY - objY) > 70) continue;
      assert.ok(
        Math.abs(act.startX - obj.x) >= 100,
        `${id} start beacon (x=${act.startX}) must stay clear of interactable ${obj.id} (x=${obj.x})`
      );
    }

    for (const sp of area.setPieces ?? []) {
      const spY = sp.y ?? sampleAreaFloorY(area, sp.x);
      if (Math.abs(act.startY - spY) > 70) continue;
      assert.ok(
        Math.abs(act.startX - sp.x) >= 110,
        `${id} start beacon (x=${act.startX}) must stay clear of set piece ${sp.id} (x=${sp.x})`
      );
    }

    for (const npc of getNpcDefinitionsForArea(act.areaId, 'green')) {
      if (Math.abs(act.startY - npc.anchorY) > 70) continue;
      assert.ok(
        Math.abs(act.startX - npc.anchorX) >= 95,
        `${id} start beacon (x=${act.startX}) must stay clear of NPC ${npc.id} (x=${npc.anchorX})`
      );
    }

    for (const disc of ALL_EXPLORATION_DISCOVERIES) {
      if (disc.areaId !== act.areaId) continue;
      if (Math.abs(act.startY - disc.y) > 70) continue;
      assert.ok(
        Math.abs(act.startX - disc.x) >= 110,
        `${id} start beacon must stay clear of discovery ${disc.id}`
      );
    }

    for (const errand of ALL_EXPLORATION_ERRANDS) {
      for (const target of errand.targets) {
        if (target.areaId !== act.areaId) continue;
        if (Math.abs(act.startY - target.y) > 70) continue;
        assert.ok(
          Math.abs(act.startX - target.x) >= 110,
          `${id} start beacon must stay clear of errand target ${target.id}`
        );
      }
    }

    for (const enc of Object.values(RANDOM_ENCOUNTERS)) {
      if (enc.areaId !== act.areaId) continue;
      if (Math.abs(act.startY - enc.y) > 70) continue;
      assert.ok(
        Math.abs(act.startX - enc.x) >= 110,
        `${id} start beacon must stay clear of encounter ${enc.id}`
      );
    }

    for (const relay of ALL_STORY_SIDE_MISSIONS) {
      if (relay.areaId !== act.areaId) continue;
      assert.ok(
        Math.abs(act.startX - relay.x) >= 140,
        `${id} start beacon must stay clear of side relay ${relay.id}`
      );
    }

    for (const hangout of PLAYABLE_ROAMING_HANGOUTS) {
      if (hangout.areaId !== act.areaId) continue;
      const hangoutY = hangout.y ?? sampleAreaFloorY(area, hangout.x);
      if (Math.abs(act.startY - hangoutY) > 70) continue;
      assert.ok(
        Math.abs(act.startX - hangout.x) >= 100,
        `${id} start beacon must stay clear of roaming hangout ${hangout.id}`
      );
    }
  }
});

test('Update 2D.3 Phase 2 — 60fps physics-stepped verification proves all 6 playable Colourites can earn Gold on all 6 courses without shortcuts', () => {
  const storage = installMockLocalStorage();
  try {
    for (const act of ALL_EXPLORATION_ACTIVITIES) {
      for (const fighter of PLAYABLE_EXPLORATION_FIGHTERS) {
        const result = simulatePhysicsCourseRun(act.id, fighter.id);
        assert.equal(
          result.status,
          'won',
          `${fighter.name} must finish ${act.id} via 60fps physics`
        );
        assert.ok(
          result.completionTimeMs !== null,
          `${fighter.name} completionTimeMs must be recorded for ${act.id}`
        );
        assert.equal(
          result.earnedMedal,
          'gold',
          `${fighter.name} (${result.completionTimeMs}ms) must realistically earn Gold (<= ${act.medalThresholds.goldMs}ms) on ${act.id}`
        );
        // Ensure a genuine human reaction buffer (>= 3.5s) below Gold cutoff
        assert.ok(
          act.medalThresholds.goldMs - result.completionTimeMs! >= 3500,
          `${fighter.name} on ${act.id}: Gold threshold (${act.medalThresholds.goldMs}ms) needs >= 3.5s human margin over physics optimal (${result.completionTimeMs}ms)`
        );
      }
    }
  } finally {
    storage.restore();
  }
});

test('Update 2D.3 Phase 2 — medal tier boundaries, upgrade-only progression, per-character PBs, and legacy 2D.2 save migration', () => {
  const campus = EXPLORATION_ACTIVITIES.activity_campus_sprint;
  assert.equal(evaluateActivityMedal(campus.medalThresholds.goldMs, campus.medalThresholds), 'gold');
  assert.equal(evaluateActivityMedal(campus.medalThresholds.goldMs + 1, campus.medalThresholds), 'silver');
  assert.equal(evaluateActivityMedal(campus.medalThresholds.silverMs, campus.medalThresholds), 'silver');
  assert.equal(evaluateActivityMedal(campus.medalThresholds.silverMs + 1, campus.medalThresholds), 'bronze');
  assert.equal(evaluateActivityMedal(campus.medalThresholds.bronzeMs, campus.medalThresholds), 'bronze');
  assert.equal(evaluateActivityMedal(campus.medalThresholds.bronzeMs + 1, campus.medalThresholds), null);
  assert.equal(pickHigherMedal('bronze', 'silver'), 'silver');
  assert.equal(pickHigherMedal('gold', 'bronze'), 'gold');
  assert.equal(evaluateActivityMedalForId('activity_campus_sprint', 9500), 'gold');

  const storage = installMockLocalStorage();
  try {
    let save = createDefaultExplorationSave();

    // Green earns Bronze first (24.0s)
    save = recordExplorationActivityCompletion(save, 'activity_campus_sprint', {
      bestTimeMs: 24000,
      characterId: 'green',
      earnedMedal: 'bronze',
    }).save;
    assert.equal(save.activityMedals.activity_campus_sprint, 'bronze');
    assert.equal(save.activityBestTimesMs.activity_campus_sprint, 24000);
    assert.equal(save.activityBestTimesByCharMs.activity_campus_sprint?.green, 24000);

    // Blue earns Silver (15.5s) -> upgrades overall best & medal without overwriting Green's PB
    save = recordExplorationActivityCompletion(save, 'activity_campus_sprint', {
      bestTimeMs: 15500,
      characterId: 'blue',
      earnedMedal: 'silver',
    }).save;
    assert.equal(save.activityMedals.activity_campus_sprint, 'silver');
    assert.equal(save.activityBestTimesMs.activity_campus_sprint, 15500);
    assert.equal(save.activityBestTimesByCharMs.activity_campus_sprint?.green, 24000);
    assert.equal(save.activityBestTimesByCharMs.activity_campus_sprint?.blue, 15500);

    // Orange earns Gold (9.8s)
    save = recordExplorationActivityCompletion(save, 'activity_campus_sprint', {
      bestTimeMs: 9800,
      characterId: 'orange',
      earnedMedal: 'gold',
    }).save;
    assert.equal(save.activityMedals.activity_campus_sprint, 'gold');
    assert.equal(save.activityBestTimesMs.activity_campus_sprint, 9800);
    assert.equal(save.activityBestTimesByCharMs.activity_campus_sprint?.orange, 9800);

    // Slower Orange replay (25.0s, Bronze) must NOT downgrade Gold or Orange's PB
    const slowerRes = recordExplorationActivityCompletion(save, 'activity_campus_sprint', {
      bestTimeMs: 25000,
      characterId: 'orange',
      earnedMedal: 'bronze',
    });
    assert.equal(slowerRes.changed, false);
    assert.equal(slowerRes.save.activityMedals.activity_campus_sprint, 'gold');
    assert.equal(slowerRes.save.activityBestTimesMs.activity_campus_sprint, 9800);
    assert.equal(slowerRes.save.activityBestTimesByCharMs.activity_campus_sprint?.orange, 9800);

    // Remaining Colourites (Black, Red, White) each store independent PBs
    for (const [fid, ms] of [
      ['black', 10400],
      ['red', 10700],
      ['white', 10200],
    ] as const) {
      save = recordExplorationActivityCompletion(save, 'activity_campus_sprint', {
        bestTimeMs: ms,
        characterId: fid,
        earnedMedal: 'gold',
      }).save;
    }

    assert.equal(
      Object.keys(save.activityBestTimesByCharMs.activity_campus_sprint ?? {}).length,
      6
    );
    saveExplorationProgress(save);
    const reloaded = loadExplorationProgress();
    assert.equal(reloaded.activityMedals.activity_campus_sprint, 'gold');
    assert.equal(reloaded.activityBestTimesMs.activity_campus_sprint, 9800);
    assert.equal(reloaded.activityBestTimesByCharMs.activity_campus_sprint?.green, 24000);
    assert.equal(reloaded.activityBestTimesByCharMs.activity_campus_sprint?.white, 10200);

    // Legacy Update 2D.2 save without activityBestTimesByCharMs or activityMedals
    // must load cleanly and retroactively derive medals from activityBestTimesMs!
    const legacyRaw = {
      version: 1 as const,
      pounds: 95,
      lifetimePoundsEarned: 95,
      unlockedMoneyMilestones: ['milestone_75' as const],
      fieldGuideStamps: ['activity_rooftop_sprint' as const],
      visitedExplorationAreaIds: ['downtown_rooftops' as const],
      discoveredSecretIds: [],
      completedActivityIds: ['activity_rooftop_sprint'],
      activityBestTimesMs: {
        activity_rooftop_sprint: 14200, // Gold <= 16000ms
        activity_pine_ridge_climb: 17500, // Silver <= 20000ms
      },
      errandProgress: {},
      completedEncounterIds: [],
      persistedRelayStates: {},
      persistedBrokenSetPieces: {},
      worldFlags: {},
    };
    storage.store.set(EXPLORATION_PROGRESS_SAVE_KEY, JSON.stringify(legacyRaw));
    const migrated = sanitizeExplorationSaveData(legacyRaw);
    assert.deepEqual(migrated.activityBestTimesByCharMs, {});
    assert.equal(migrated.activityMedals.activity_rooftop_sprint, 'gold');
    assert.equal(migrated.activityMedals.activity_pine_ridge_climb, 'silver');
    const loadedLegacy = loadExplorationProgress();
    assert.equal(loadedLegacy.activityMedals.activity_rooftop_sprint, 'gold');
    assert.equal(loadedLegacy.activityMedals.activity_pine_ridge_climb, 'silver');
  } finally {
    storage.restore();
  }
});

test('Update 2D.3 Phase 2 — Field Guide X/7 count excludes optional 2D.3 courses, anti-farming holds, and Story reset preserves Phase 2 records', () => {
  const storage = installMockLocalStorage();
  try {
    const storyBaseline = JSON.stringify(createDefaultStorySave());

    // Completing ONLY the 2 optional 2D.3 courses leaves core 2D.2 count at 0/7!
    assert.equal(
      countCore2D2CompletedActivities([
        'activity_campus_sprint',
        'activity_sunlit_glade_run',
      ]),
      0
    );

    // Completing ALL 6 timed courses + all 5 errands still caps core 2D.2 count strictly at 7/7!
    const allCompleted = [
      ...ALL_EXPLORATION_ACTIVITIES.map((a) => a.id),
      ...ALL_EXPLORATION_ERRANDS.map((e) => e.id),
    ];
    assert.equal(allCompleted.length, 11);
    assert.equal(CORE_2D2_FIELD_GUIDE_ACTIVITY_IDS.size, 7);
    assert.equal(countCore2D2CompletedActivities(allCompleted), 7);

    // First clear of Campus Sprint awards £20 & Gold medal; repeat awards £0
    const state = createExplorationState('school_grounds', 1280, 720, 'green');
    state.player.x = EXPLORATION_ACTIVITIES.activity_campus_sprint.startX;
    state.player.y = EXPLORATION_ACTIVITIES.activity_campus_sprint.startY;
    const beforePounds = state.explorationProgress.pounds;
    const beforeStamps = state.explorationProgress.fieldGuideStamps.length;

    const run1 = simulatePhysicsCourseRun('activity_campus_sprint', 'green');
    assert.equal(run1.status, 'won');
    assert.equal(run1.earnedMedal, 'gold');

    const loaded1 = loadExplorationProgress();
    assert.equal(loaded1.pounds, beforePounds + 20);
    assert.equal(loaded1.fieldGuideStamps.length, beforeStamps);
    assert.equal(loaded1.activityMedals.activity_campus_sprint, 'gold');
    assert.ok(typeof loaded1.activityBestTimesByCharMs.activity_campus_sprint?.green === 'number');

    // Second run with Blue awards £0 (anti-farming) while saving Blue's own PB
    const run2 = simulatePhysicsCourseRun('activity_campus_sprint', 'blue');
    assert.equal(run2.status, 'won');
    const loaded2 = loadExplorationProgress();
    assert.equal(loaded2.pounds, beforePounds + 20);
    assert.ok(typeof loaded2.activityBestTimesByCharMs.activity_campus_sprint?.green === 'number');
    assert.ok(typeof loaded2.activityBestTimesByCharMs.activity_campus_sprint?.blue === 'number');

    // Resetting Story Campaign keeps all Phase 2 medals & per-character PBs intact
    const resetState = createExplorationState('school_grounds', 1280, 720, 'green');
    resetExplorationStoryProgress(resetState);
    assert.equal(resetState.explorationProgress.activityMedals.activity_campus_sprint, 'gold');
    assert.ok(
      typeof resetState.explorationProgress.activityBestTimesByCharMs.activity_campus_sprint?.blue ===
        'number'
    );
    assert.equal(JSON.stringify(createDefaultStorySave()), storyBaseline);
  } finally {
    storage.restore();
  }
});

test('Update 2D.3 Phase 2 — Arcade High Score Board interactable opens modal cleanly, freezes world input, and restores prompts on close', () => {
  const storage = installMockLocalStorage();
  try {
    const arcadeArea = getExplorationArea('the_arcade');
    const boardObj = arcadeArea.interactables.find((o) => o.id === 'arcade_high_scores');
    assert.ok(boardObj, 'arcade_high_scores must exist in the_arcade');
    assert.equal(boardObj!.actionKind, 'arcade_high_scores');

    const state = createExplorationState('the_arcade', 1280, 720, 'green');
    state.player.x = boardObj!.x;
    state.player.y = 0;
    state.player.grounded = true;
    stepExploration(state, IDLE_INPUT, 1280, 720);

    assert.equal(state.nearbyInteractableId, 'arcade_high_scores');
    const hudBefore = buildExplorationHudSnapshot(state);
    assert.equal(hudBefore.arcadeHighScoreBoardOpen, false);
    assert.equal(hudBefore.nearbyInteractable?.id, 'arcade_high_scores');

    // Trigger [E] opens the Arcade High Score Board modal
    const opened = triggerActiveInteraction(state);
    assert.equal(opened, true);
    assert.equal(state.arcadeHighScoreBoardOpen, true);
    assert.equal(state.nearbyInteractableId, null);

    // Movement and interactions are blocked while modal is open
    const xWhileOpen = state.player.x;
    stepExploration(
      state,
      { ...IDLE_INPUT, right: true, sprint: true, interactPressed: true },
      1280,
      720
    );
    assert.equal(state.player.x, xWhileOpen);
    assert.equal(triggerActiveInteraction(state), false);

    // HUD exposes open flag & cloned per-character records/medals
    const hudOpen = buildExplorationHudSnapshot(state);
    assert.equal(hudOpen.arcadeHighScoreBoardOpen, true);
    assert.equal(hudOpen.nearbyInteractable, null);
    assert.ok(hudOpen.explorationProgress.activityMedals !== undefined);
    assert.ok(hudOpen.explorationProgress.activityBestTimesByCharMs !== undefined);

    // Closing modal restores nearby interactable immediately
    closeArcadeHighScoreBoard(state);
    assert.equal(state.arcadeHighScoreBoardOpen, false);
    assert.equal(state.nearbyInteractableId, 'arcade_high_scores');

    // Direct helper check
    assert.equal(openArcadeHighScoreBoard(state), true);
    assert.equal(state.arcadeHighScoreBoardOpen, true);
    closeArcadeHighScoreBoard(state);
    assert.equal(state.arcadeHighScoreBoardOpen, false);
  } finally {
    storage.restore();
  }
});
