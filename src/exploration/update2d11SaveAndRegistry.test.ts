import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import {
  abortActiveStoryMission,
  advanceStorySceneBeat,
  beginStoryMission,
  buildExplorationHudSnapshot,
  createExplorationState,
  resetExplorationStoryProgress,
  selectStoryBeatChoice,
  setExplorationStoryDifficulty,
  skipActiveStoryScene,
} from './engine';
import {
  ACT_1_MISSIONS,
  ACT_2_MISSIONS,
  ACT_3_MISSIONS,
  ACT_4_MISSIONS,
  ACT_5_MISSIONS,
  ALL_CAMPAIGN_MISSION_REGISTRY,
  ALL_STORY_MISSIONS,
  SPECTRUM_LEAK_SAVE_KEY,
  STORY_ACTS,
  TOTAL_CAMPAIGN_MISSIONS,
  UPCOMING_STORY_ROADMAP,
  beat,
  buildMissionUnlockMap,
  buildStoryTitleCardSummary,
  computeCompletedActNumbers,
  findStoryMissionById,
  getEffectiveStoryFlag,
  isStoryMissionUnlocked,
  loadStoryProgress,
  resolveStoryBeatForState,
  sanitizeStorySaveData,
  saveStoryProgress,
  shouldIncludeStoryBeat,
} from './story';
import {
  ActiveStorySceneRuntime,
  StoryCutsceneBeat,
  StoryMissionId,
  StorySceneDefinition,
  StorySideMissionId,
} from './types';

function makeTestSceneRuntime(opts: {
  scene: StorySceneDefinition;
  missionId: StoryMissionId;
  phase: ActiveStorySceneRuntime['phase'];
  stepId: string | null;
}): ActiveStorySceneRuntime {
  return {
    scene: opts.scene,
    missionId: opts.missionId,
    sideMissionId: null,
    phase: opts.phase,
    stepId: opts.stepId,
    anchorX: 400,
    anchorY: 0,
    beatIndex: 0,
    beatFrame: 0,
    hitStopFrames: 0,
    autoAdvance: false,
    actors: [],
    dustPuffs: [],
    comicCallouts: [],
    impactRings: [],
    cameraShakeFrames: 0,
    cameraShakeMagnitude: 0,
    cameraShakeX: 0,
    cameraShakeY: 0,
    targetCameraZoom: 1,
    cameraFocusId: null,
    cameraPanOffsetX: 0,
    cameraPanSpeed: 0,
    pendingSpar: null,
    selectedChoiceId: null,
    choiceResponseBeat: null,
    choiceResponseQueue: [],
    choiceResponseIndex: 0,
  };
}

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

const EXPECTED_M1_TO_M18_IDS: StoryMissionId[] = [
  'm1_rent_day_static_shock',
  'm2_dont_touch_glowing_thing',
  'm3_uncalibrated_test',
  'm4_by_the_book',
  'm5_not_my_problem',
  'm6_power_surge_dunes',
  'm7_emergency_lab_briefing',
  'm8_detention_lockdown',
  'm9_claw_machine_heist',
  'm10_jail_orb_interference',
  'm11_feedback_burnout',
  'm12_prism_fracture',
  'm13_house_meeting_for_real',
  'm14_route_16_blitz',
  'm15_order_in_the_court',
  'm16_two_against_the_dunes',
  'm17_core_meltdown',
  'm18_full_spectrum_finale',
];

const EXPECTED_M19_TO_M30_IDS: StoryMissionId[] = [
  'm19_quiet_hours',
  'm20_badge_and_interference',
  'm21_blind_spot',
  'm22_double_exposure',
  'm23_moss_and_static',
  'm24_hollow_signal',
  'm25_when_colours_fade',
  'm26_quiet_exit',
  'm27_blackout_sprint',
  'm28_unbonded',
  'm29_masterminds_echo',
  'm30_full_spectrum',
];

const ALL_30_MISSION_IDS: StoryMissionId[] = [
  ...EXPECTED_M1_TO_M18_IDS,
  ...EXPECTED_M19_TO_M30_IDS,
];

describe('Update 2D.11 Stage 1 — 5-Act Registry, Lossless v2 Save Migration & Non-Destructive Replay State', () => {
  let storageHarness: ReturnType<typeof installMockLocalStorage>;

  beforeEach(() => {
    storageHarness = installMockLocalStorage();
  });

  afterEach(() => {
    storageHarness.restore();
  });

  it('registers all five approved acts and all 30 mission IDs in strict chronological order', () => {
    assert.equal(TOTAL_CAMPAIGN_MISSIONS, 30);
    assert.equal(STORY_ACTS.length, 5);

    assert.deepEqual(
      STORY_ACTS.map((act) => ({
        actNumber: act.actNumber,
        roman: act.roman,
        title: act.title,
        count: act.missionIds.length,
      })),
      [
        { actNumber: 1, roman: 'I', title: 'Static on the Line', count: 6 },
        { actNumber: 2, roman: 'II', title: 'Harmonic Drift', count: 6 },
        { actNumber: 3, roman: 'III', title: 'The Broken Circuit', count: 6 },
        { actNumber: 4, roman: 'IV', title: 'Dead Air', count: 6 },
        { actNumber: 5, roman: 'V', title: 'True Colours', count: 6 },
      ]
    );

    assert.equal(ALL_CAMPAIGN_MISSION_REGISTRY.length, TOTAL_CAMPAIGN_MISSIONS);
    assert.deepEqual(
      ALL_CAMPAIGN_MISSION_REGISTRY.map((entry) => entry.id),
      ALL_30_MISSION_IDS
    );
    assert.deepEqual(
      ALL_CAMPAIGN_MISSION_REGISTRY.map((entry) => entry.missionNumber),
      Array.from({ length: 30 }, (_, idx) => idx + 1)
    );
    assert.equal(
      new Set(ALL_CAMPAIGN_MISSION_REGISTRY.map((entry) => entry.id)).size,
      30
    );
  });

  it('preserves all existing M1–M18 playable definitions and enables full Acts IV–V (M19–M30) across all 30 missions', () => {
    assert.equal(ACT_1_MISSIONS.length, 6);
    assert.equal(ACT_2_MISSIONS.length, 6);
    assert.equal(ACT_3_MISSIONS.length, 6);
    assert.equal(ACT_4_MISSIONS.length, 6);
    assert.equal(ACT_5_MISSIONS.length, 6);

    const expectedPlayableIds = [
      ...EXPECTED_M1_TO_M18_IDS,
      ...EXPECTED_M19_TO_M30_IDS,
    ];

    assert.equal(ALL_STORY_MISSIONS.length, 30);
    assert.deepEqual(
      ALL_STORY_MISSIONS.map((m) => m.id),
      expectedPlayableIds
    );
    assert.equal(UPCOMING_STORY_ROADMAP.length, 0);
    assert.equal(
      ALL_STORY_MISSIONS.length + UPCOMING_STORY_ROADMAP.length,
      TOTAL_CAMPAIGN_MISSIONS
    );

    for (const id of expectedPlayableIds) {
      const def = findStoryMissionById(id);
      assert.ok(def, `Expected playable definition for ${id}`);
      assert.ok(def.steps.length > 0, `Expected steps on ${id}`);
    }
  });

  it('migrates a full 18/18 v1 save losslessly to v2, marks Acts 1–3 complete, leaves Acts 4–5 incomplete, unlocks M19, and sets legacy M13 stance to unrecorded', () => {
    const legacyV1Save = {
      version: 1,
      activeMissionId: null,
      activeStepIndex: 0,
      startedMissionIds: [...EXPECTED_M1_TO_M18_IDS],
      completedMissionIds: [...EXPECTED_M1_TO_M18_IDS],
      completedSideMissionIds: [
        'relay_neighbourhood',
        'relay_school',
        'relay_town_hall',
      ] as StorySideMissionId[],
      act1Completed: true,
      act2Completed: true,
      act3Completed: true,
      storyDifficulty: 'hard' as const,
      discoveredAreaIds: ['greens_living_room', 'town_centre', 'rainbow_mart'],
    };

    storageHarness.store.set(SPECTRUM_LEAK_SAVE_KEY, JSON.stringify(legacyV1Save));

    const migrated = loadStoryProgress();
    assert.equal(migrated.version, 2);
    assert.deepEqual(migrated.completedMissionIds, EXPECTED_M1_TO_M18_IDS);
    assert.deepEqual(migrated.completedActNumbers, [1, 2, 3]);
    assert.equal(migrated.act1Completed, true);
    assert.equal(migrated.act2Completed, true);
    assert.equal(migrated.act3Completed, true);
    assert.equal(migrated.act4Completed, false);
    assert.equal(migrated.act5Completed, false);
    assert.equal(migrated.storyDifficulty, 'hard');
    assert.deepEqual(migrated.completedSideMissionIds, [
      'relay_neighbourhood',
      'relay_school',
      'relay_town_hall',
    ]);
    assert.equal(migrated.lastCompletedMissionId, 'm18_full_spectrum_finale');

    // Legacy M13 migration: MUST be 'unrecorded', NEVER invented as 'house_united'
    assert.equal(migrated.storyFlags.m13_house_stance, 'unrecorded');
    assert.notEqual(migrated.storyFlags.m13_house_stance, 'house_united');

    // M19 MUST unlock immediately for migrated 18/18 saves; M20 stays locked until M19 is cleared
    assert.equal(
      isStoryMissionUnlocked('m19_quiet_hours', migrated.completedMissionIds),
      true
    );
    assert.equal(
      isStoryMissionUnlocked(
        'm20_badge_and_interference',
        migrated.completedMissionIds
      ),
      false
    );

    const unlockMap = buildMissionUnlockMap(migrated.completedMissionIds);
    assert.equal(unlockMap.m19_quiet_hours.unlocked, true);
    assert.equal(unlockMap.m19_quiet_hours.completed, false);
    assert.equal(unlockMap.m20_badge_and_interference.unlocked, false);

    // Title card summary reflects Act III complete / Act IV ready, NOT Campaign Complete
    const summary = buildStoryTitleCardSummary(migrated);
    assert.equal(summary.completedCount, 18);
    assert.equal(summary.totalCampaignCount, 30);
    assert.equal(summary.completedActCount, 3);
    assert.equal(summary.totalActCount, 5);
    assert.equal(summary.campaignCompleted, false);
    assert.equal(summary.act3Completed, true);
    assert.equal(summary.act4Completed, false);
    assert.equal(summary.act5Completed, false);
    assert.equal(summary.actLabel, 'ACT III COMPLETE · ACT IV READY');
  });

  it('migrates partial v1 saves (e.g. M1–M7) without inventing an M13 choice and preserves active checkpoints', () => {
    const partialCompleted = EXPECTED_M1_TO_M18_IDS.slice(0, 7);
    const partialV1Save = {
      version: 1 as const,
      activeMissionId: 'm8_detention_lockdown' as StoryMissionId,
      activeStepIndex: 1,
      startedMissionIds: [...partialCompleted, 'm8_detention_lockdown' as StoryMissionId],
      completedMissionIds: partialCompleted,
      completedSideMissionIds: ['relay_neighbourhood'] as StorySideMissionId[],
      act1Completed: true,
      act2Completed: false,
      act3Completed: false,
      storyDifficulty: 'standard' as const,
    };

    const migrated = sanitizeStorySaveData(partialV1Save);
    assert.equal(migrated.version, 2);
    assert.deepEqual(migrated.completedMissionIds, partialCompleted);
    assert.deepEqual(migrated.completedActNumbers, [1]);
    assert.equal(migrated.act1Completed, true);
    assert.equal(migrated.act2Completed, false);
    assert.equal(migrated.act3Completed, false);
    assert.equal(migrated.act4Completed, false);
    assert.equal(migrated.act5Completed, false);
    assert.equal(migrated.activeMissionId, 'm8_detention_lockdown');
    assert.equal(migrated.activeStepIndex, 1);
    assert.equal(
      Object.prototype.hasOwnProperty.call(migrated.storyFlags, 'm13_house_stance'),
      false,
      'Partial pre-M13 saves must never invent m13_house_stance'
    );
    assert.equal(
      isStoryMissionUnlocked('m8_detention_lockdown', migrated.completedMissionIds),
      true
    );
    assert.equal(
      isStoryMissionUnlocked('m19_quiet_hours', migrated.completedMissionIds),
      false
    );
  });

  it('preserves existing statistics, side relays, difficulty, canonical flags, and canonical choice history across v2 round-trips', () => {
    const v2Input = {
      version: 2 as const,
      activeMissionId: null,
      activeStepIndex: 0,
      startedMissionIds: [...EXPECTED_M1_TO_M18_IDS],
      completedMissionIds: [...EXPECTED_M1_TO_M18_IDS],
      completedSideMissionIds: [
        'relay_neighbourhood',
        'relay_mart',
        'relay_lab_catwalk',
      ] as StorySideMissionId[],
      completedActNumbers: [1, 2, 3] as (1 | 2 | 3 | 4 | 5)[],
      act1Completed: true,
      act2Completed: true,
      act3Completed: true,
      act4Completed: false,
      act5Completed: false,
      storyDifficulty: 'hard' as const,
      storyFlags: {
        m13_house_stance: 'house_strained',
        tea_records_inspected: true,
        relays_logged: 6,
      },
      canonicalChoiceHistory: {
        m13_house_meeting_for_real: 'm13_choice_strained',
      },
      totalStorySparsWon: 14,
      lastCompletedMissionId: 'm18_full_spectrum_finale' as StoryMissionId,
      discoveredAreaIds: ['greens_living_room', 'town_centre', 'rainbow_mart'] as const,
    };

    saveStoryProgress({
      ...v2Input,
      discoveredAreaIds: [...v2Input.discoveredAreaIds],
    });
    const loaded = loadStoryProgress();
    assert.equal(loaded.version, 2);
    assert.equal(loaded.storyDifficulty, 'hard');
    assert.equal(loaded.totalStorySparsWon, 14);
    assert.equal(loaded.lastCompletedMissionId, 'm18_full_spectrum_finale');
    assert.deepEqual(loaded.completedSideMissionIds, [
      'relay_neighbourhood',
      'relay_mart',
      'relay_lab_catwalk',
    ]);
    assert.deepEqual(loaded.storyFlags, {
      m13_house_stance: 'house_strained',
      tea_records_inspected: true,
      relays_logged: 6,
    });
    assert.deepEqual(loaded.canonicalChoiceHistory, {
      m13_house_meeting_for_real: 'm13_choice_strained',
    });
    assert.deepEqual(computeCompletedActNumbers(ALL_30_MISSION_IDS), [1, 2, 3, 4, 5]);
  });

  it('uses transient replay flags during an M13 replay without overwriting persistent canonical storyFlags or canonicalChoiceHistory', () => {
    const completedUpToM13 = EXPECTED_M1_TO_M18_IDS.slice(0, 13);
    saveStoryProgress({
      version: 2,
      activeMissionId: null,
      activeStepIndex: 0,
      startedMissionIds: [...completedUpToM13],
      completedMissionIds: [...completedUpToM13],
      completedSideMissionIds: [],
      storyDifficulty: 'relaxed',
      storyFlags: { m13_house_stance: 'house_united' },
      canonicalChoiceHistory: {
        m13_house_meeting_for_real: 'm13_stance_united',
      },
      totalStorySparsWon: 5,
      lastCompletedMissionId: 'm13_house_meeting_for_real',
    });

    const state = createExplorationState('greens_living_room', 1280, 720, 'green');
    assert.equal(state.story.storyFlags.m13_house_stance, 'house_united');
    assert.equal(state.story.isReplayRun, false);
    assert.deepEqual(state.story.transientReplayFlags, {});

    // Begin replaying M13 -> marks isReplayRun = true
    const started = beginStoryMission(state, 'm13_house_meeting_for_real', {
      immediate: true,
    });
    assert.equal(started, true);
    assert.equal(state.story.isReplayRun, true);
    assert.deepEqual(state.story.transientReplayFlags, {});
    assert.equal(
      getEffectiveStoryFlag(state.story, 'm13_house_stance'),
      'house_united'
    );

    // Inject a synthetic scene on the active M13 replay run that sets m13_house_stance
    // to 'house_strained' and verifies both `requiredStoryFlag` and `lineByFlag` beats.
    const testBeatChoice: StoryCutsceneBeat = beat(
      'red',
      'neutral',
      'focused',
      'Red looks across the living room.',
      'How do we handle the house meeting?',
      {
        choices: [
          {
            id: 'm13_stance_strained',
            label: 'Push back hard',
            tone: 'bold',
            setsStoryFlags: { m13_house_stance: 'house_strained' },
            responseBeat: beat(
              'blue',
              'angry',
              'intense',
              'Blue folds his arms.',
              'Default response line',
              {
                lineByFlag: {
                  key: 'm13_house_stance',
                  variants: {
                    house_united: 'United response line',
                    house_strained: 'Strained response line',
                  },
                },
              }
            ),
          },
        ],
      }
    );

    const unitedOnlyBeat: StoryCutsceneBeat = beat(
      'green',
      'excited',
      'happy',
      'Green nods.',
      'This beat only plays when united.',
      {
        requiredStoryFlag: { key: 'm13_house_stance', equals: 'house_united' },
      }
    );

    const strainedOnlyBeat: StoryCutsceneBeat = beat(
      'purple',
      'nervous',
      'nervous',
      'Purple checks the doorway.',
      'Default strained line',
      {
        requiredStoryFlag: { key: 'm13_house_stance', equals: 'house_strained' },
        lineByFlag: {
          key: 'm13_house_stance',
          variants: {
            house_united: 'Should not appear during strained replay',
            house_strained: 'Replay scene reflects house_strained immediately!',
          },
        },
      }
    );

    const syntheticScene: StorySceneDefinition = {
      id: 'test_m13_replay_scene',
      episodeLabel: 'ACT III · MISSION 13',
      sceneTitle: 'M13 Replay Stance Test',
      actors: [
        { id: 'red', offsetX: -120, facing: 1, mood: 'focused' },
        { id: 'blue', offsetX: 120, facing: -1, mood: 'intense' },
      ],
      beats: [testBeatChoice, unitedOnlyBeat, strainedOnlyBeat],
    };

    state.story.activeScene = makeTestSceneRuntime({
      scene: syntheticScene,
      missionId: 'm13_house_meeting_for_real',
      phase: 'opening',
      stepId: null,
    });

    // Select the alternate choice during replay
    const picked = selectStoryBeatChoice(state, 'm13_stance_strained');
    assert.equal(picked, true);

    // Transient replay flag updates, while canonical storyFlags & choice history remain untouched
    assert.equal(state.story.transientReplayFlags.m13_house_stance, 'house_strained');
    assert.equal(state.story.storyFlags.m13_house_stance, 'house_united');
    assert.equal(
      state.story.canonicalChoiceHistory.m13_house_meeting_for_real,
      'm13_stance_united'
    );
    assert.equal(
      getEffectiveStoryFlag(state.story, 'm13_house_stance'),
      'house_strained'
    );

    // Response beat resolved using transient replay flag
    assert.equal(
      state.story.activeScene?.choiceResponseBeat?.line,
      'Strained response line'
    );

    // Advancing past the response beat MUST skip `unitedOnlyBeat` and land on `strainedOnlyBeat`
    // resolved via `lineByFlag` using the transient replay stance
    assert.equal(advanceStorySceneBeat(state), true);
    assert.equal(state.story.activeScene?.beatIndex, 2);
    const hudDuringReplay = buildExplorationHudSnapshot(state);
    assert.equal(hudDuringReplay.story.isReplayRun, true);
    assert.equal(
      hudDuringReplay.story.activeScene?.beat.line,
      'Replay scene reflects house_strained immediately!'
    );

    // Pure helpers agree with engine behavior during replay
    assert.equal(shouldIncludeStoryBeat(unitedOnlyBeat, state.story), false);
    assert.equal(shouldIncludeStoryBeat(strainedOnlyBeat, state.story), true);
    assert.equal(
      resolveStoryBeatForState(strainedOnlyBeat, state.story).line,
      'Replay scene reflects house_strained immediately!'
    );

    // Abort replay -> clears transient flags & isReplayRun, leaving canonical 'house_united' intact
    abortActiveStoryMission(state);
    assert.equal(state.story.isReplayRun, false);
    assert.deepEqual(state.story.transientReplayFlags, {});
    assert.equal(state.story.storyFlags.m13_house_stance, 'house_united');
    assert.equal(
      getEffectiveStoryFlag(state.story, 'm13_house_stance'),
      'house_united'
    );
    assert.equal(shouldIncludeStoryBeat(unitedOnlyBeat, state.story), true);
    assert.equal(shouldIncludeStoryBeat(strainedOnlyBeat, state.story), false);
  });

  it('clears transient replay flags on mission launch, replay completion, abort, and story reset', () => {
    const completedUpToM13 = EXPECTED_M1_TO_M18_IDS.slice(0, 13);
    saveStoryProgress({
      version: 2,
      activeMissionId: null,
      activeStepIndex: 0,
      startedMissionIds: [...completedUpToM13],
      completedMissionIds: [...completedUpToM13],
      completedSideMissionIds: [],
      storyFlags: { m13_house_stance: 'house_united' },
      canonicalChoiceHistory: {
        m13_house_meeting_for_real: 'm13_stance_united',
      },
    });

    const state = createExplorationState('greens_living_room', 1280, 720, 'green');

    // 1. Launching a new mission clears any leftover transient flags
    beginStoryMission(state, 'm13_house_meeting_for_real', { immediate: true });
    state.story.transientReplayFlags.m13_house_stance = 'house_strained';
    assert.equal(state.story.isReplayRun, true);

    beginStoryMission(state, 'm14_route_16_blitz', { immediate: true });
    assert.equal(state.story.isReplayRun, false);
    assert.deepEqual(state.story.transientReplayFlags, {});

    // 2. Completing a replayed mission (M1) clears transientReplayFlags & isReplayRun while preserving canonical flags
    beginStoryMission(state, 'm1_rent_day_static_shock', { immediate: true });
    assert.equal(state.story.isReplayRun, true);
    state.story.transientReplayFlags.m13_house_stance = 'house_strained';
    skipActiveStoryScene(state);

    // Fast-forward final step of M1 via post_spar scene skip to trigger completeStoryMissionInternal
    const m1 = findStoryMissionById('m1_rent_day_static_shock')!;
    state.story.activeStepIndex = m1.steps.length - 1;
    state.story.activeScene = makeTestSceneRuntime({
      scene: {
        id: 'test_complete_m1_replay',
        episodeLabel: 'ACT I · MISSION 1',
        sceneTitle: 'Finish Replay',
        actors: [{ id: 'red', offsetX: 0, facing: 1, mood: 'happy' }],
        beats: [
          beat('red', 'excited', 'happy', 'Red grins.', 'Replay done.'),
        ],
      },
      missionId: 'm1_rent_day_static_shock',
      phase: 'post_spar',
      stepId: m1.steps[m1.steps.length - 1].id,
    });
    skipActiveStoryScene(state);

    assert.equal(state.story.isReplayRun, false);
    assert.deepEqual(state.story.transientReplayFlags, {});
    assert.equal(state.story.storyFlags.m13_house_stance, 'house_united');
    assert.equal(
      state.story.canonicalChoiceHistory.m13_house_meeting_for_real,
      'm13_stance_united'
    );

    // 3. Aborting an active replay clears transient replay state
    beginStoryMission(state, 'm13_house_meeting_for_real', { immediate: true });
    state.story.transientReplayFlags.m13_house_stance = 'house_strained';
    abortActiveStoryMission(state);
    assert.equal(state.story.isReplayRun, false);
    assert.deepEqual(state.story.transientReplayFlags, {});

    // 4. Resetting story progress clears both canonical and transient flags
    beginStoryMission(state, 'm13_house_meeting_for_real', { immediate: true });
    state.story.transientReplayFlags.m13_house_stance = 'house_strained';
    resetExplorationStoryProgress(state);
    assert.equal(state.story.isReplayRun, false);
    assert.deepEqual(state.story.transientReplayFlags, {});
    assert.deepEqual(state.story.storyFlags, {});
    assert.deepEqual(state.story.canonicalChoiceHistory, {});
  });

  it('never serializes isReplayRun or transientReplayFlags into localStorage', () => {
    const completedUpToM13 = EXPECTED_M1_TO_M18_IDS.slice(0, 13);
    saveStoryProgress({
      version: 2,
      activeMissionId: null,
      activeStepIndex: 0,
      startedMissionIds: [...completedUpToM13],
      completedMissionIds: [...completedUpToM13],
      completedSideMissionIds: [],
      storyFlags: { m13_house_stance: 'house_united' },
      canonicalChoiceHistory: {
        m13_house_meeting_for_real: 'm13_stance_united',
      },
      // Simulate accidental runtime replay properties passed into saveStoryProgress
      ...({
        isReplayRun: true,
        transientReplayFlags: { m13_house_stance: 'house_strained' },
      } as Record<string, unknown>),
    });

    const rawDirect = storageHarness.store.get(SPECTRUM_LEAK_SAVE_KEY);
    assert.ok(rawDirect, 'Expected serialized story save in localStorage');
    const parsedDirect = JSON.parse(rawDirect) as Record<string, unknown>;
    assert.equal('isReplayRun' in parsedDirect, false);
    assert.equal('transientReplayFlags' in parsedDirect, false);
    assert.equal(
      (parsedDirect.storyFlags as Record<string, unknown>).m13_house_stance,
      'house_united'
    );

    // Also verify during an active engine replay session that triggers persistence
    const state = createExplorationState('greens_living_room', 1280, 720, 'green');
    beginStoryMission(state, 'm13_house_meeting_for_real', { immediate: true });
    state.story.transientReplayFlags.m13_house_stance = 'house_strained';
    state.story.transientReplayFlags.ephemeral_flag = true;
    setExplorationStoryDifficulty(state, 'hard');

    const rawEngine = storageHarness.store.get(SPECTRUM_LEAK_SAVE_KEY);
    assert.ok(rawEngine);
    const parsedEngine = JSON.parse(rawEngine) as Record<string, unknown>;
    assert.equal('isReplayRun' in parsedEngine, false);
    assert.equal('transientReplayFlags' in parsedEngine, false);
    assert.equal(
      (parsedEngine.storyFlags as Record<string, unknown>).m13_house_stance,
      'house_united'
    );
    assert.equal(
      'ephemeral_flag' in (parsedEngine.storyFlags as Record<string, unknown>),
      false
    );
  });

  it('launches unlocked Act V mission M25 after completing M1–M24 and blocks out-of-order M26 without corrupting state', () => {
    const completedThroughM24 = [
      ...EXPECTED_M1_TO_M18_IDS,
      ...EXPECTED_M19_TO_M30_IDS.slice(0, 6),
    ];
    saveStoryProgress({
      version: 2,
      activeMissionId: null,
      activeStepIndex: 0,
      startedMissionIds: [...completedThroughM24],
      completedMissionIds: [...completedThroughM24],
      completedSideMissionIds: [],
    });

    const state = createExplorationState('greens_living_room', 1280, 720, 'green');
    assert.equal(beginStoryMission(state, 'm26_quiet_exit', { immediate: true }), false);
    assert.equal(state.story.activeMissionId, null);

    const launched = beginStoryMission(state, 'm25_when_colours_fade', { immediate: true });
    assert.equal(launched, true);
    assert.equal(state.story.activeMissionId, 'm25_when_colours_fade');
    assert.deepEqual(state.story.completedMissionIds, completedThroughM24);
  });
});
