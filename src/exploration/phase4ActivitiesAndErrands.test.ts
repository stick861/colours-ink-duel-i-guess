import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_EXPLORATION_ACTIVITIES,
  CORE_2D2_EXPLORATION_ACTIVITIES,
  EXPLORATION_ACTIVITIES,
  formatActivityTimeMs,
} from './activities';
import { EXPLORATION_AREAS } from './areas';
import { RANDOM_ENCOUNTERS } from './encounters';
import {
  ALL_EXPLORATION_ERRANDS,
  buildActiveErrandSummaries,
  CORE_2D2_EXPLORATION_ERRANDS,
  EXPLORATION_ERRANDS,
  getAreaErrandTargetDecorations,
  getErrandStatusForNpc,
  getInteractableAreaErrandTargets,
} from './errands';
import {
  acceptOrCompleteActiveDialogueErrand,
  advanceActiveDialogue,
  buildExplorationHudSnapshot,
  cancelActiveExplorationActivity,
  createExplorationState,
  openNpcDialogue,
  restartActiveExplorationActivity,
  startExplorationActivity,
  stepExploration,
  triggerActiveInteraction,
  triggerErrandTarget,
  trySpawnAreaEncounter,
} from './engine';
import {
  createDefaultExplorationSave,
  recordExplorationErrandProgress,
  sanitizeExplorationSaveData,
} from './explorationSave';
import { VALID_FIELD_GUIDE_STAMP_IDS } from './fieldGuide';
import { ALL_STORY_SIDE_MISSIONS } from './story';
import { ExplorationInputState } from './types';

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

test('Phase 4 catalogue: all 4 core timed challenges (+ 2 optional 2D.3 courses) & 3 core errands (+ 2 optional 2D.3 errands) have valid bounds, stamps, and approved £ ranges', () => {
  assert.equal(CORE_2D2_EXPLORATION_ACTIVITIES.length, 4);
  assert.equal(ALL_EXPLORATION_ACTIVITIES.length, 6);
  assert.equal(CORE_2D2_EXPLORATION_ERRANDS.length, 3);
  assert.equal(ALL_EXPLORATION_ERRANDS.length, 5);

  for (const act of ALL_EXPLORATION_ACTIVITIES) {
    const area = EXPLORATION_AREAS[act.areaId];
    assert.ok(area, `Area ${act.areaId} must exist for ${act.id}`);
    if (!act.isOptionalExpansion) {
      assert.ok(
        act.stampId && VALID_FIELD_GUIDE_STAMP_IDS.has(act.stampId),
        `Core activity ${act.id} stamp ${act.stampId} must exist in Field Guide`
      );
    }
    assert.ok(
      act.rewardPounds >= 15 && act.rewardPounds <= 25,
      `${act.id} reward £${act.rewardPounds} must be in £15–£25 range`
    );
    assert.ok(
      act.startX > area.wallThickness && act.startX < area.worldWidth - area.wallThickness,
      `${act.id} startX must be within area bounds`
    );
    assert.ok(act.targets.length >= 5, `${act.id} should have at least 5 targets`);

    for (const exit of area.exits) {
      const exitCenter = exit.x + exit.width * 0.5;
      assert.ok(
        Math.abs(act.startX - exitCenter) >= 120,
        `${act.id} start beacon must stay clear of exit ${exit.id}`
      );
    }

    for (const sideRelay of ALL_STORY_SIDE_MISSIONS) {
      if (sideRelay.areaId !== act.areaId) continue;
      assert.ok(
        Math.abs(act.startX - sideRelay.x) >= 140,
        `${act.id} start beacon must stay clear of story side relay ${sideRelay.id}`
      );
    }

    for (const t of act.targets) {
      assert.ok(
        t.x > area.wallThickness && t.x < area.worldWidth - area.wallThickness,
        `${act.id} target ${t.id} must be inside area bounds`
      );
    }
  }

  for (const errand of ALL_EXPLORATION_ERRANDS) {
    assert.ok(!VILLAIN_IDS.has(errand.giverNpcId));
    assert.ok(
      ['olive', 'bronze', 'silver', 'turquoise', 'cyan'].includes(errand.giverNpcId),
      `Errand giver ${errand.giverNpcId} must be a canon non-villain Colourite`
    );
    if (!errand.isOptionalExpansion) {
      assert.ok(
        errand.stampId && VALID_FIELD_GUIDE_STAMP_IDS.has(errand.stampId),
        `Core errand ${errand.id} stamp must exist in Field Guide`
      );
    }
    assert.ok(
      errand.rewardPounds >= 20 && errand.rewardPounds <= 35,
      `${errand.id} reward £${errand.rewardPounds} must be in £20–£35 range`
    );
    assert.ok(errand.targets.length >= 2);

    for (const t of errand.targets) {
      const area = EXPLORATION_AREAS[t.areaId];
      assert.ok(area, `Errand target area ${t.areaId} must exist`);
      assert.ok(
        t.x > area.wallThickness && t.x < area.worldWidth - area.wallThickness,
        `Errand target ${t.id} must sit inside area bounds`
      );
      const areaEncounters = Object.values(RANDOM_ENCOUNTERS).filter(
        (e) => e.areaId === t.areaId
      );
      for (const enc of areaEncounters) {
        assert.ok(
          Math.abs(t.x - enc.x) >= 150,
          `Errand target ${t.id} must keep clearance from encounter ${enc.id}`
        );
      }
    }
  }

  assert.equal(formatActivityTimeMs(12440), '12.4s');
  assert.equal(formatActivityTimeMs(65320), '1:05.3s');
});

test('Phase 4 checkpoint race (Rooftop Sprint & Pine Ridge Climb): ordered rings, first-clear £20, anti-farming PB replay, timeout & cancel', () => {
  const state = createExplorationState('downtown_rooftops', 1280, 720, 'green');
  const def = EXPLORATION_ACTIVITIES.activity_rooftop_sprint;

  // Walk to start beacon and press E to start
  state.player.x = def.startX;
  state.player.y = def.startY;
  stepExploration(state, IDLE_INPUT);
  assert.equal(state.nearbyActivityStartId, def.id);
  assert.equal(triggerActiveInteraction(state), true);
  assert.equal(state.activeActivity?.id, def.id);
  assert.equal(state.activeActivity?.status, 'active');

  // Spontaneous encounters must be blocked while mid-challenge
  assert.equal(trySpawnAreaEncounter(state, true), false);

  // Skipping ahead to checkpoint #2 does NOT advance order
  state.player.x = def.targets[1].x;
  state.player.y = def.targets[1].y;
  stepExploration(state, IDLE_INPUT);
  assert.equal(state.activeActivity?.completedCount, 0);

  // Passing through all 6 checkpoints in order completes the course
  for (let i = 0; i < def.targets.length; i += 1) {
    state.player.x = def.targets[i].x;
    state.player.y = def.targets[i].y;
    stepExploration(state, IDLE_INPUT);
    if (i < def.targets.length - 1) {
      stepExploration(state, IDLE_INPUT);
    }
  }

  assert.equal(state.activeActivity?.status, 'won');
  assert.equal(state.explorationProgress.pounds, 20);
  assert.ok(
    state.explorationProgress.completedActivityIds.includes('activity_rooftop_sprint')
  );
  assert.ok(
    state.explorationProgress.fieldGuideStamps.includes('activity_rooftop_sprint')
  );
  const firstPb = state.explorationProgress.activityBestTimesMs.activity_rooftop_sprint;
  assert.ok(typeof firstPb === 'number' && firstPb > 0);

  // Replay faster: awards £0 extra (anti-farming) and updates PB!
  assert.equal(restartActiveExplorationActivity(state), true);
  assert.equal(state.player.x, def.startX);
  for (const t of def.targets) {
    state.player.x = t.x;
    state.player.y = t.y;
    stepExploration(state, IDLE_INPUT);
  }
  assert.equal(state.activeActivity?.status, 'won');
  assert.equal(state.activeActivity?.poundsAwarded, 0);
  assert.equal(state.explorationProgress.pounds, 20, 'Repeat clear must not farm £');
  const secondPb = state.explorationProgress.activityBestTimesMs.activity_rooftop_sprint;
  assert.ok(secondPb <= firstPb);

  // Timeout failure & clean cancel
  const ridgeState = createExplorationState('forest_pine_ridge', 1280, 720, 'orange');
  assert.equal(startExplorationActivity(ridgeState, 'activity_pine_ridge_climb'), true);
  ridgeState.activeActivity!.remainingFrames = 1;
  stepExploration(ridgeState, IDLE_INPUT);
  assert.equal(ridgeState.activeActivity?.status, 'failed');
  assert.equal(cancelActiveExplorationActivity(ridgeState), true);
  assert.equal(ridgeState.activeActivity, null);
});

test('Phase 4 Stockroom Sweep (activity_crate_clear): any-order clearing, Green/Red 1-hit perk synergy, and £18 reward', () => {
  // 1. Baseline character (Blue) takes 2 hits per 2-HP crate
  const blueState = createExplorationState('town_centre', 1280, 720, 'blue');
  const def = EXPLORATION_ACTIVITIES.activity_crate_clear;
  assert.equal(startExplorationActivity(blueState, def.id), true);

  // Stand at crate #3 (out of order!) and press E once -> cracked (HP 1)
  blueState.player.x = def.targets[2].x;
  blueState.player.y = def.targets[2].y;
  stepExploration(blueState, IDLE_INPUT);
  assert.equal(blueState.nearbyActivityTargetId, def.targets[2].id);
  assert.equal(triggerActiveInteraction(blueState), true);
  assert.equal(blueState.activeActivity?.targets[2].hp, 1);
  assert.equal(blueState.activeActivity?.targets[2].completed, false);

  // Wait out hit cooldown, press E again -> shattered!
  for (let f = 0; f < 16; f += 1) stepExploration(blueState, IDLE_INPUT);
  assert.equal(triggerActiveInteraction(blueState), true);
  assert.equal(blueState.activeActivity?.targets[2].completed, true);
  assert.equal(blueState.activeActivity?.completedCount, 1);

  // 2. Green (Heavy Shoulder) shatters every crate in 1 instant hit!
  const greenState = createExplorationState('town_centre', 1280, 720, 'green');
  assert.equal(startExplorationActivity(greenState, def.id), true);
  for (const t of def.targets) {
    greenState.player.x = t.x;
    greenState.player.y = t.y;
    stepExploration(greenState, IDLE_INPUT);
    assert.equal(triggerActiveInteraction(greenState), true);
  }
  assert.equal(greenState.activeActivity?.status, 'won');
  assert.equal(greenState.explorationProgress.pounds, 18);
  assert.ok(
    greenState.explorationProgress.fieldGuideStamps.includes('activity_crate_clear')
  );
});

test('Phase 4 Circuit Tech (activity_relay_circuit): Blue Telekinetic Reach extends node range while Green completes normally for £22', () => {
  const def = EXPLORATION_ACTIVITIES.activity_relay_circuit;

  // Blue can reach node 1 from 140px away via Telekinetic Reach; Green cannot until within 96px
  const blueState = createExplorationState('turquoises_lab', 1280, 720, 'blue');
  assert.equal(startExplorationActivity(blueState, def.id), true);
  blueState.player.x = def.targets[0].x + 140;
  blueState.player.y = def.targets[0].y;
  stepExploration(blueState, IDLE_INPUT);
  assert.equal(
    blueState.nearbyActivityTargetId,
    def.targets[0].id,
    'Blue Telekinetic Reach must extend lab relay calibration range'
  );

  const greenState = createExplorationState('turquoises_lab', 1280, 720, 'green');
  assert.equal(startExplorationActivity(greenState, def.id), true);
  greenState.player.x = def.targets[0].x + 140;
  greenState.player.y = def.targets[0].y;
  stepExploration(greenState, IDLE_INPUT);
  assert.equal(greenState.nearbyActivityTargetId, null);

  // Complete all 5 sequential nodes with Green
  for (const t of def.targets) {
    greenState.player.x = t.x;
    greenState.player.y = t.y;
    stepExploration(greenState, IDLE_INPUT);
    assert.equal(greenState.nearbyActivityTargetId, t.id);
    assert.equal(triggerActiveInteraction(greenState), true);
  }

  assert.equal(greenState.activeActivity?.status, 'won');
  assert.equal(greenState.explorationProgress.pounds, 22);
  assert.ok(
    greenState.explorationProgress.fieldGuideStamps.includes('activity_relay_circuit')
  );
});

test("Phase 4 Errand #1 (Olive's Rent Receipts): offer dialogue -> 3 cross-area pickups -> turn-in £25 + stamp + no repeat farming", () => {
  const yard = createExplorationState('greens_front_yard', 1280, 720, 'green');
  const statusBefore = getErrandStatusForNpc(
    yard.explorationProgress,
    'olive',
    'greens_front_yard'
  );
  assert.equal(statusBefore?.kind, 'offer');

  // Talk to Olive and advance to final line to accept
  assert.equal(openNpcDialogue(yard, 'olive'), true);
  assert.equal(yard.activeDialogue?.errandAction?.kind, 'offer');
  while (yard.activeDialogue) {
    advanceActiveDialogue(yard);
  }

  assert.equal(yard.explorationProgress.errandProgress.errand_olive_receipts?.stage, 1);
  assert.equal(yard.explorationProgress.errandProgress.errand_olive_receipts?.completed, false);
  const hudWithErrand = buildExplorationHudSnapshot(yard);
  assert.equal(hudWithErrand.activeErrands.length, 1);
  assert.equal(hudWithErrand.activeErrands[0].completedCount, 0);
  assert.equal(hudWithErrand.activeErrands[0].totalCount, 3);

  // Collect all 3 receipts across Living Room, Back Garden, and Neighbourhood Street
  const errand = EXPLORATION_ERRANDS.errand_olive_receipts;
  let sharedSave = yard.explorationProgress;
  for (const target of errand.targets) {
    const areaState = createExplorationState(target.areaId, 1280, 720, 'green');
    areaState.explorationProgress = sharedSave;
    areaState.player.x = target.x;
    areaState.player.y = target.y;
    stepExploration(areaState, IDLE_INPUT);
    assert.equal(areaState.nearbyErrandTargetId, target.id);
    assert.equal(triggerActiveInteraction(areaState), true);
    sharedSave = areaState.explorationProgress;
  }

  assert.equal(sharedSave.errandProgress.errand_olive_receipts?.stage, 2);
  assert.equal(sharedSave.errandProgress.errand_olive_receipts?.flags?.length, 3);

  // Return to Olive and turn in via quick action button
  const returnYard = createExplorationState('greens_front_yard', 1280, 720, 'green');
  returnYard.explorationProgress = sharedSave;
  assert.equal(openNpcDialogue(returnYard, 'olive'), true);
  assert.equal(returnYard.activeDialogue?.errandAction?.kind, 'turn_in');
  assert.equal(acceptOrCompleteActiveDialogueErrand(returnYard), true);

  assert.equal(returnYard.explorationProgress.pounds, 25);
  assert.equal(
    returnYard.explorationProgress.errandProgress.errand_olive_receipts?.completed,
    true
  );
  assert.ok(
    returnYard.explorationProgress.completedActivityIds.includes('errand_olive_receipts')
  );
  assert.ok(
    returnYard.explorationProgress.fieldGuideStamps.includes('errand_olive_receipts')
  );
  assert.equal(
    returnYard.explorationProgress.worldFlags.errand_olive_receipts_done,
    true
  );

  // Subsequent talk to Olive has no errandAction and awards no extra £
  assert.equal(openNpcDialogue(returnYard, 'olive'), true);
  assert.equal(returnYard.activeDialogue?.errandAction, undefined);
});

test("Phase 4 Errand #2 (Bronze's Wotsits Flyer Run) & Errand #3 (Silver's Beat Patrol Brew): persistent posters, sequential coffee route, and £30/£32 rewards", () => {
  // Bronze's Flyer Run: posted posters stay visible in world decorations as 'done'
  const civic = createExplorationState('downtown_civic_boulevard', 1280, 720, 'orange');
  assert.equal(openNpcDialogue(civic, 'bronze'), true);
  assert.equal(acceptOrCompleteActiveDialogueErrand(civic), true);

  let save = civic.explorationProgress;
  for (const t of EXPLORATION_ERRANDS.errand_bronze_flyers.targets) {
    const s = createExplorationState(t.areaId, 1280, 720, 'orange');
    s.explorationProgress = save;
    assert.equal(triggerErrandTarget(s, t.id), true);
    save = s.explorationProgress;
    const decos = getAreaErrandTargetDecorations(save, t.areaId);
    assert.ok(
      decos.some((d) => d.target.id === t.id && d.state === 'done'),
      `Posted £2 Wotsits flyer ${t.id} should stay visible on noticeboard`
    );
  }
  const bronzeReturn = createExplorationState('downtown_civic_boulevard', 1280, 720, 'orange');
  bronzeReturn.explorationProgress = save;
  assert.equal(openNpcDialogue(bronzeReturn, 'bronze'), true);
  assert.equal(acceptOrCompleteActiveDialogueErrand(bronzeReturn), true);
  assert.equal(bronzeReturn.explorationProgress.pounds, 30);
  assert.ok(
    bronzeReturn.explorationProgress.fieldGuideStamps.includes('errand_bronze_flyers')
  );

  // Silver's Beat Patrol Brew: Police Station dropoff is gated behind Market Lane pastry pickup!
  const street = createExplorationState('neighbourhood_street', 1280, 720, 'blue');
  street.explorationProgress = bronzeReturn.explorationProgress;
  assert.equal(openNpcDialogue(street, 'silver'), true);
  assert.equal(acceptOrCompleteActiveDialogueErrand(street), true);

  const policeEarly = getInteractableAreaErrandTargets(
    street.explorationProgress,
    'downtown_police_station'
  );
  assert.equal(
    policeEarly.length,
    0,
    'Police Station coffee dropoff must wait until Market Lane pastry pickup is done'
  );

  // Pick up pastries in Market Lane
  const market = createExplorationState('downtown_market_lane', 1280, 720, 'blue');
  market.explorationProgress = street.explorationProgress;
  assert.equal(triggerErrandTarget(market, 'silver_coffee_pastry_pickup'), true);

  // Now Police Station dropoff is available!
  const policeReady = getInteractableAreaErrandTargets(
    market.explorationProgress,
    'downtown_police_station'
  );
  assert.equal(policeReady.length, 1);
  assert.equal(policeReady[0].id, 'silver_coffee_police_dropoff');

  const police = createExplorationState('downtown_police_station', 1280, 720, 'blue');
  police.explorationProgress = market.explorationProgress;
  assert.equal(triggerErrandTarget(police, 'silver_coffee_police_dropoff'), true);
  assert.equal(police.explorationProgress.errandProgress.errand_silver_coffee?.stage, 2);

  // Return to Silver -> £32 + stamp (total £30 + £32 = £62)
  const silverReturn = createExplorationState('neighbourhood_street', 1280, 720, 'blue');
  silverReturn.explorationProgress = police.explorationProgress;
  assert.equal(openNpcDialogue(silverReturn, 'silver'), true);
  assert.equal(acceptOrCompleteActiveDialogueErrand(silverReturn), true);
  assert.equal(silverReturn.explorationProgress.pounds, 62);
  assert.ok(
    silverReturn.explorationProgress.fieldGuideStamps.includes('errand_silver_coffee')
  );
  assert.equal(
    silverReturn.explorationProgress.worldFlags.errand_silver_coffee_done,
    true
  );
});

test('Phase 4 persistence round-trip: sanitizeExplorationSaveData preserves errand steps, PBs, and summaries cleanly', () => {
  const base = createDefaultExplorationSave();
  const partial = recordExplorationErrandProgress(base, 'errand_olive_receipts', {
    stage: 1,
    completed: false,
    flags: ['olive_receipt_living_room', 'olive_receipt_living_room'],
  }).save;

  const reloaded = sanitizeExplorationSaveData(JSON.parse(JSON.stringify(partial)));
  assert.equal(reloaded.errandProgress.errand_olive_receipts?.stage, 1);
  assert.deepEqual(reloaded.errandProgress.errand_olive_receipts?.flags, [
    'olive_receipt_living_room',
  ]);
  const summaries = buildActiveErrandSummaries(reloaded);
  assert.equal(summaries.length, 1);
  assert.equal(summaries[0].completedCount, 1);
  assert.equal(summaries[0].totalCount, 3);
});
