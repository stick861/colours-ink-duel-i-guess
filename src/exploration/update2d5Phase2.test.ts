import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AMBIENT_CONVERSATION_SCRIPTS,
  AMBIENT_PAIR_COOLDOWN_WORLD_MINUTES,
  computeAmbientMeetingTargets,
  getAbsoluteWorldMinute,
  getAmbientPairKey,
  isAmbientPairOnCooldown,
  selectAmbientConversationScript,
  VALID_AMBIENT_SCRIPT_IDS,
} from './ambientInteractions';
import { EXPLORATION_AREAS } from './areas';
import { COLOURITE_CAST } from './colourites';
import {
  advanceExplorationWorldMinutes,
  createExplorationState,
  evaluateAmbientNpcInteractionStart,
  openNpcDialogue,
  setWorldMapDestination,
  stepExploration,
} from './engine';
import {
  createDefaultExplorationSave,
  EXPLORATION_PROGRESS_SAVE_KEY,
  loadExplorationProgress,
  sanitizeExplorationSaveData,
  saveExplorationProgress,
} from './explorationSave';
import {
  AreaId,
  ExplorationActiveDialogue,
  ExplorationInputState,
  ExplorationSaveData,
} from './types';
import { ACT_1_MISSIONS } from './story';

function makeEmptyInput(
  overrides?: Partial<ExplorationInputState>
): ExplorationInputState {
  return {
    left: false,
    right: false,
    down: false,
    sprint: false,
    jump: false,
    jumpPressed: false,
    interactPressed: false,
    ...overrides,
  };
}

function createMockLocalStorage() {
  const store = new Map<string, string>();
  return {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
    removeItem(key: string) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
}

function installMockWindowStorage() {
  const mock = createMockLocalStorage();
  (globalThis as unknown as { window?: { localStorage: typeof mock } }).window = {
    localStorage: mock,
  };
  return mock;
}

function seedDiscoveredSave(
  overrides: Partial<ExplorationSaveData>
): ExplorationSaveData {
  const allAreas = Object.keys(EXPLORATION_AREAS) as AreaId[];
  const base: ExplorationSaveData = {
    ...createDefaultExplorationSave(),
    visitedExplorationAreaIds: allAreas,
    ...overrides,
  };
  saveExplorationProgress(base);
  return base;
}

test('Update 2D.5 Phase 2 — script catalogue integrity, canon speaker attribution, and non-repetition', () => {
  assert.ok(
    AMBIENT_CONVERSATION_SCRIPTS.length >= 45,
    `Expected rich ambient script library, got ${AMBIENT_CONVERSATION_SCRIPTS.length}`
  );

  const seenIds = new Set<string>();
  const uniquePairs = new Set<string>();

  for (const script of AMBIENT_CONVERSATION_SCRIPTS) {
    assert.ok(!seenIds.has(script.id), `Duplicate script id ${script.id}`);
    seenIds.add(script.id);
    assert.ok(VALID_AMBIENT_SCRIPT_IDS.has(script.id));

    const [a, b] = script.pair;
    assert.notEqual(a, b, `Script ${script.id} must have two distinct Colourites`);
    assert.ok(COLOURITE_CAST[a], `Invalid Colourite ${a}`);
    assert.ok(COLOURITE_CAST[b], `Invalid Colourite ${b}`);
    uniquePairs.add(getAmbientPairKey(a, b));

    assert.ok(
      script.beats.length >= 2 && script.beats.length <= 3,
      `Script ${script.id} should be a concise 2–3 beat exchange`
    );
    for (const beat of script.beats) {
      assert.ok(
        beat.speaker === a || beat.speaker === b,
        `Beat speaker ${beat.speaker} must belong to pair [${a}, ${b}] in ${script.id}`
      );
      assert.ok(
        beat.text.length >= 8 && beat.text.length <= 76,
        `Beat text in ${script.id} should stay concise for world speech bubbles (len=${beat.text.length})`
      );
    }
  }

  assert.ok(uniquePairs.size >= 25, `Expected >= 25 distinct pairs, got ${uniquePairs.size}`);

  // Non-repetition check: recently played script is skipped in favour of a fresh one
  const firstPick = selectAmbientConversationScript(
    'olive',
    'brown',
    'greens_front_yard',
    'evening',
    [],
    0
  );
  assert.ok(firstPick, 'Expected Olive + Brown script in Front Yard evening');
  const secondPick = selectAmbientConversationScript(
    'olive',
    'brown',
    'greens_front_yard',
    'evening',
    [firstPick.id],
    0
  );
  assert.ok(secondPick);
  assert.notEqual(
    secondPick.id,
    firstPick.id,
    'Second pick should avoid repeating the recently played script'
  );
});

test('Update 2D.5 Phase 2 — multiple pairs physically approach, face each other, converse, and resume routines without teleporting or stacking', () => {
  installMockWindowStorage();

  // Case 1: Olive + Brown in Green's Front Yard during Evening (both mobile)
  seedDiscoveredSave({ worldMinutes: 17 * 60 + 45, worldDay: 1 });
  const frontYard = createExplorationState('greens_front_yard', 1280, 720, 'green');
  const olive = frontYard.npcs.find((n) => n.id === 'olive');
  const brown = frontYard.npcs.find((n) => n.id === 'brown');
  assert.ok(olive && brown, 'Expected both Olive and Brown in Front Yard at 5:45 PM');

  // Step until natural scan initiates the conversation (no forced trigger needed)
  let started = false;
  let reachedConversing = false;
  let sawBubble = false;
  let maxStepDelta = 0;

  for (let f = 0; f < 1600; f += 1) {
    const prevOliveX = olive.x;
    const prevBrownX = brown.x;
    stepExploration(frontYard, makeEmptyInput(), 1280, 720);

    maxStepDelta = Math.max(
      maxStepDelta,
      Math.abs(olive.x - prevOliveX),
      Math.abs(brown.x - prevBrownX)
    );

    if (frontYard.activeAmbientInteractions.length === 1) {
      started = true;
      const inter = frontYard.activeAmbientInteractions[0];
      if (inter.phase === 'conversing') {
        reachedConversing = true;
        // Must face each other and never stack
        assert.equal(olive.facing, -brown.facing, 'Conversing NPCs must face each other');
        assert.ok(
          Math.abs(olive.x - brown.x) >= 64,
          `Conversing NPCs must maintain separation, got ${Math.abs(olive.x - brown.x)}`
        );
        if (olive.ambientBubbleText || brown.ambientBubbleText) {
          sawBubble = true;
        }
        // Only one NPC speaks at a time
        assert.ok(
          !(olive.ambientBubbleText && brown.ambientBubbleText),
          'Both NPCs must never show overlapping speech bubbles at the exact same frame'
        );
      }
    } else if (reachedConversing) {
      // Conversation completed cleanly!
      break;
    }
  }

  assert.equal(started, true, 'Expected Olive & Brown ambient conversation to start naturally');
  assert.equal(reachedConversing, true, 'Expected Olive & Brown to reach conversing phase');
  assert.equal(sawBubble, true, 'Expected live speech bubble during conversation');
  assert.ok(
    maxStepDelta <= 4.0,
    `NPCs must walk smoothly without teleporting or snapping (max delta=${maxStepDelta})`
  );
  assert.equal(frontYard.activeAmbientInteractions.length, 0, 'Interaction should finish cleanly');
  assert.equal(olive.ambientInteractionId, null);
  assert.equal(brown.ambientInteractionId, null);

  // Verify cooldown prevents immediate re-triggering
  const pairKey = getAmbientPairKey('olive', 'brown');
  const absNow = getAbsoluteWorldMinute(frontYard.worldDay, frontYard.worldMinutes);
  assert.equal(
    isAmbientPairOnCooldown(pairKey, absNow, frontYard.ambientPairLastWorldMinute),
    true,
    'Pair must enter cooldown right after finishing a conversation'
  );
  assert.equal(
    evaluateAmbientNpcInteractionStart(frontYard),
    null,
    'Pair must not immediately re-trigger while on cooldown'
  );

  // Verify smooth return-to-routine pacing (zero snap on post-chat frames)
  for (let f = 0; f < 120; f += 1) {
    const prevO = olive.x;
    const prevB = brown.x;
    stepExploration(frontYard, makeEmptyInput(), 1280, 720);
    assert.ok(Math.abs(olive.x - prevO) <= 4.0, 'Olive must resume pacing smoothly without snap');
    assert.ok(Math.abs(brown.x - prevB) <= 4.0, 'Brown must resume pacing smoothly without snap');
  }

  // Case 2: Judge Teal (stationary post) + Olive (mobile visitor) in Town Hall during Afternoon
  installMockWindowStorage();
  seedDiscoveredSave({ worldMinutes: 13 * 60 + 30, worldDay: 1 });
  const townHall = createExplorationState('town_hall', 1280, 720, 'green');
  const teal = townHall.npcs.find((n) => n.id === 'teal');
  const oliveAtHall = townHall.npcs.find((n) => n.id === 'olive');
  assert.ok(teal && oliveAtHall, 'Expected Judge Teal and Olive at Town Hall in Afternoon');
  const tealStartX = teal.x;

  const hallInter = evaluateAmbientNpcInteractionStart(townHall, {
    forcedPair: ['teal', 'olive'],
  });
  assert.ok(hallInter, 'Expected Judge Teal & Olive to be eligible at Town Hall');

  let hallConversed = false;
  for (let f = 0; f < 500; f += 1) {
    stepExploration(townHall, makeEmptyInput(), 1280, 720);
    assert.equal(
      teal.x,
      tealStartX,
      'Stationary Judge Teal must stay planted at his bench while Olive approaches'
    );
    if (townHall.activeAmbientInteractions[0]?.phase === 'conversing') {
      hallConversed = true;
      assert.ok(Math.abs(oliveAtHall.x - teal.x) >= 64);
      assert.equal(teal.facing, -oliveAtHall.facing);
      break;
    }
  }
  assert.equal(hallConversed, true, 'Olive should walk up to Judge Teal and converse');

  // Case 3: Purple + Pink (3rd Floor Morning), Bronze + Maroon (Civic Blvd Morning), Red + White (Sandy Desert)
  const extraScenarios: Array<{
    areaId: AreaId;
    minutes: number;
    pair: readonly ['purple', 'pink'] | readonly ['bronze', 'maroon'] | readonly ['red', 'white'];
  }> = [
    { areaId: 'greens_house_third_floor', minutes: 10 * 60 + 30, pair: ['purple', 'pink'] },
    { areaId: 'downtown_civic_boulevard', minutes: 10 * 60 + 30, pair: ['bronze', 'maroon'] },
    { areaId: 'sandy_desert', minutes: 10 * 60 + 30, pair: ['red', 'white'] },
  ];

  for (const sc of extraScenarios) {
    installMockWindowStorage();
    seedDiscoveredSave({ worldMinutes: sc.minutes, worldDay: 1 });
    const st = createExplorationState(sc.areaId, 1280, 720, 'green');
    const startedInter = evaluateAmbientNpcInteractionStart(st, { forcedPair: sc.pair });
    assert.ok(startedInter, `Expected ${sc.pair.join('+')} to start in ${sc.areaId}`);
    let hitConverse = false;
    for (let f = 0; f < 450; f += 1) {
      stepExploration(st, makeEmptyInput(), 1280, 720);
      if (st.activeAmbientInteractions[0]?.phase === 'conversing') {
        hitConverse = true;
        break;
      }
    }
    assert.equal(
      hitConverse,
      true,
      `Expected ${sc.pair.join('+')} to approach and converse cleanly in ${sc.areaId}`
    );
  }
});

test('Update 2D.5 Phase 2 — player control never interrupted, E-interact & errands work mid-chat, modals pause cleanly', () => {
  installMockWindowStorage();
  seedDiscoveredSave({ worldMinutes: 17 * 60 + 45, worldDay: 1 });
  const state = createExplorationState('greens_front_yard', 1280, 720, 'green');

  // Start Olive + Brown conversation and advance into conversing phase
  const inter = evaluateAmbientNpcInteractionStart(state, { forcedPair: ['olive', 'brown'] });
  assert.ok(inter);
  for (let f = 0; f < 300; f += 1) {
    stepExploration(state, makeEmptyInput(), 1280, 720);
    if (state.activeAmbientInteractions[0]?.phase === 'conversing') break;
  }
  assert.equal(state.activeAmbientInteractions[0]?.phase, 'conversing');
  assert.equal(
    state.activeDialogue,
    null,
    'Ambient conversations must never automatically open a player dialogue box'
  );

  // Player can move freely right past the conversing pair without losing control
  const startPlayerX = state.player.x;
  for (let f = 0; f < 25; f += 1) {
    stepExploration(state, makeEmptyInput({ right: true }), 1280, 720);
  }
  assert.ok(
    state.player.x > startPlayerX + 40,
    'Player movement must never be blocked or interrupted by ambient conversations'
  );
  assert.equal(state.activeDialogue, null);

  // Opening a blocking modal (e.g. World Map) pauses ambient beat timer cleanly
  state.worldMapOpen = true;
  const pausedFrameBefore = state.activeAmbientInteractions[0].phaseFrames;
  for (let f = 0; f < 20; f += 1) {
    stepExploration(state, makeEmptyInput(), 1280, 720);
  }
  assert.equal(state.activeAmbientInteractions[0].paused, true);
  assert.equal(
    state.activeAmbientInteractions[0].phaseFrames,
    pausedFrameBefore,
    'Ambient beat timer must freeze while a blocking modal is open'
  );
  state.worldMapOpen = false;
  stepExploration(state, makeEmptyInput(), 1280, 720);
  assert.equal(state.activeAmbientInteractions[0].paused, false);

  // Pressing [E] on Olive mid-conversation opens her normal/errand dialogue & releases Brown cleanly
  const opened = openNpcDialogue(state, 'olive');
  assert.equal(opened, true);
  const dlg = state.activeDialogue as ExplorationActiveDialogue | null;
  assert.equal(dlg?.npcId, 'olive');
  assert.equal(
    dlg?.errandAction?.errandId,
    'errand_olive_receipts',
    'Olive errand interaction must still work cleanly when triggered mid-ambient-chat'
  );
  assert.equal(
    state.activeAmbientInteractions.length,
    0,
    'Player dialogue must cleanly cancel the ambient conversation'
  );
  const brown = state.npcs.find((n) => n.id === 'brown')!;
  assert.equal(brown.ambientInteractionId, null, 'Partner must be released back to normal routine');
});

test('Update 2D.5 Phase 2 — Phase 1 departure, story staging, Wayfinder preservation, and save/load persistence', () => {
  const storage = installMockWindowStorage();
  seedDiscoveredSave({ worldMinutes: 17 * 60 + 45, worldDay: 1 });
  const state = createExplorationState('greens_front_yard', 1280, 720, 'green');

  // Set a Wayfinder target and ensure ambient interactions never disturb it
  setWorldMapDestination(state, 'loc_town_centre');
  assert.equal(state.activeWayfinderTarget?.locationId, 'loc_town_centre');

  // Story-staged NPCs must never be pulled into ambient chats
  const olive = state.npcs.find((n) => n.id === 'olive')!;
  olive.storyStaging = {
    missionId: ACT_1_MISSIONS[0].id,
    phase: 'pre_mission',
    anchorX: olive.x,
    paceRadius: 0,
  };
  assert.equal(
    evaluateAmbientNpcInteractionStart(state, { forcedPair: ['olive', 'brown'] }),
    null,
    'Story-staged actors must never be recruited into ambient chats'
  );
  olive.storyStaging = undefined;

  // Start Olive + Brown chat, then trigger Phase 1 Night transition (Brown departs Front Yard for Oak Lane!)
  const inter = evaluateAmbientNpcInteractionStart(state, { forcedPair: ['olive', 'brown'] });
  assert.ok(inter);
  // Advance from 17:45 -> 21:00 (Night) to trigger Brown's Phase 1 departure
  advanceExplorationWorldMinutes(state, 195, { persist: true, triggerLiveTransitions: true });
  assert.equal(
    state.activeAmbientInteractions.length,
    0,
    'Phase 1 scheduled departure must cleanly cancel active ambient chat so resident can exit'
  );
  assert.equal(state.characterContinuity.brown?.mode, 'leaving_area');
  assert.equal(
    state.activeWayfinderTarget?.locationId,
    'loc_town_centre',
    'Wayfinder route target must remain completely untouched'
  );

  // Complete a fresh conversation and verify minimal persistence & legacy save compatibility
  installMockWindowStorage();
  seedDiscoveredSave({ worldMinutes: 10 * 60 + 30, worldDay: 1 });
  const thirdFloor = createExplorationState('greens_house_third_floor', 1280, 720, 'green');
  const tfInter = evaluateAmbientNpcInteractionStart(thirdFloor, {
    forcedPair: ['purple', 'pink'],
  });
  assert.ok(tfInter);
  const playedScriptId = tfInter.scriptId;

  for (let f = 0; f < 1600; f += 1) {
    stepExploration(thirdFloor, makeEmptyInput(), 1280, 720);
    if (thirdFloor.activeAmbientInteractions.length === 0) break;
  }

  const reloadedSave = loadExplorationProgress();
  assert.ok(
    reloadedSave.ambientRecentScriptIds?.includes(playedScriptId),
    'Completed ambient script ID should persist to prevent immediate repeat after reload'
  );
  const ppKey = getAmbientPairKey('purple', 'pink');
  assert.equal(
    typeof reloadedSave.ambientPairLastWorldMinute?.[ppKey],
    'number',
    'Completed pair cooldown timestamp should persist across reloads'
  );

  // Reloading a fresh state hydrates cooldown memory so Purple + Pink stay on cooldown
  const reloadedState = createExplorationState('greens_house_third_floor', 1280, 720, 'green');
  assert.equal(
    evaluateAmbientNpcInteractionStart(reloadedState, { forcedPair: ['purple', 'pink'] }),
    null,
    'Hydrated cooldown should prevent immediate re-trigger right after reload'
  );

  // Advancing past cooldown unlocks the pair again and chooses a different script
  advanceExplorationWorldMinutes(
    reloadedState,
    AMBIENT_PAIR_COOLDOWN_WORLD_MINUTES + 2,
    { persist: false, triggerLiveTransitions: false }
  );
  const secondInter = evaluateAmbientNpcInteractionStart(reloadedState, {
    forcedPair: ['purple', 'pink'],
  });
  assert.ok(secondInter, 'Pair should be eligible again after cooldown expires');
  assert.notEqual(
    secondInter.scriptId,
    playedScriptId,
    'Second chat after reload should pick a fresh non-repeated script'
  );

  // Legacy pre-Phase-2 save sanitization check (missing fields & invalid IDs stripped)
  const sanitized = sanitizeExplorationSaveData({
    version: 1,
    pounds: 45,
    ambientRecentScriptIds: ['invalid_fake_script_id', playedScriptId],
    ambientPairLastWorldMinute: {
      badkey: 10,
      [ppKey]: 630,
      negative__pair: -5,
    },
  });
  assert.deepEqual(sanitized.ambientRecentScriptIds, [playedScriptId]);
  assert.deepEqual(sanitized.ambientPairLastWorldMinute, { [ppKey]: 630 });

  // Verify meeting geometry clamps safely inside walls
  const targets = computeAmbientMeetingTargets(
    70,
    120,
    EXPLORATION_AREAS.greens_living_room,
    false,
    false
  );
  assert.ok(targets);
  assert.ok(targets.targetAX >= EXPLORATION_AREAS.greens_living_room.wallThickness + 68);
  assert.ok(Math.abs(targets.targetBX - targets.targetAX) >= 80);

  // Keep storage reference live
  assert.ok(storage.getItem(EXPLORATION_PROGRESS_SAVE_KEY) !== undefined);
});
