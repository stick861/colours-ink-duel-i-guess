import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import {
  abortActiveStoryMission,
  advanceStorySceneBeat,
  beginStoryMission,
  buildExplorationHudSnapshot,
  createExplorationState,
  failActiveStoryMissionStep,
  getMissionRuntimeFlag,
  launchStoryCutscene,
  replayActiveStoryScene,
  resetExplorationStoryProgress,
  resolvePendingStorySpar,
  restartActiveStoryMission,
  retryActiveMissionStep,
  selectStoryBeatChoice,
  setMissionRuntimeFlag,
  skipActiveStoryScene,
  triggerNearbyStoryObjective,
  triggerOptionalMissionEncounter,
} from './engine';
import {
  ALL_CAMPAIGN_MISSION_REGISTRY,
  ALL_STORY_MISSIONS,
  SPECTRUM_LEAK_SAVE_KEY,
  STORY_ACTS,
  TOTAL_CAMPAIGN_MISSIONS,
  beat,
  createMissionObjectiveTrackers,
  evaluateStoryFlagCondition,
  findFirstIncludedBeatIndex,
  findNextIncludedBeatIndex,
  findNextIncludedStepIndex,
  findStoryMissionById,
  getAvailableStoryBeatChoices,
  getEffectiveStoryFlag,
  getEligibleOptionalEncounters,
  getEligibleOptionalObjectives,
  getIncludedBeatIndices,
  loadStoryProgress,
  resolveMissionTransitionPlan,
  resolveStoryBeatForState,
  sanitizeStorySaveData,
  saveStoryProgress,
  shouldIncludeMissionStep,
  shouldIncludeStoryBeat,
} from './story';
import {
  ColouriteNpcId,
  StoryCutsceneBeat,
  StoryMissionDefinition,
  StoryMissionId,
  StorySceneDefinition,
} from './types';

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

function makeBeat(
  speakerId: ColouriteNpcId,
  line: string,
  extra?: Partial<StoryCutsceneBeat>
): StoryCutsceneBeat {
  return beat(
    speakerId,
    extra?.emotion ?? 'neutral',
    extra?.mood ?? 'neutral',
    extra?.stageDirection ?? 'looks ahead',
    line,
    {
      choices: extra?.choices,
      requiredStoryFlag: extra?.requiredStoryFlag,
      skipIfStoryFlag: extra?.skipIfStoryFlag,
      optional: extra?.optional,
      setsMissionFlags: extra?.setsMissionFlags,
      lineByFlag: extra?.lineByFlag,
      stageDirectionByFlag: extra?.stageDirectionByFlag,
    }
  );
}

function makeScene(
  id: string,
  sceneTitle: string,
  beats: StoryCutsceneBeat[],
  actorIds: ColouriteNpcId[] = ['green', 'purple', 'orange']
): StorySceneDefinition {
  return {
    id,
    episodeLabel: 'Stage 2 Test',
    sceneTitle,
    actors: actorIds.map((actorId, idx) => ({
      id: actorId,
      offsetX: (idx - 1) * 110,
      facing: idx === 0 ? 1 : -1,
      initialMood: 'neutral',
    })),
    beats,
  };
}

/**
 * Temporarily swaps a test-scoped synthetic mission into ALL_STORY_MISSIONS[0]
 * for the duration of `fn`, guaranteeing zero pollution of the canonical M1–M18 mission list.
 */
function withSyntheticMission<T>(
  mission: StoryMissionDefinition,
  fn: () => T
): T {
  const prev = ALL_STORY_MISSIONS[0];
  ALL_STORY_MISSIONS[0] = mission;
  try {
    return fn();
  } finally {
    ALL_STORY_MISSIONS[0] = prev;
  }
}

describe('Update 2D.11 Stage 2 — Reusable Mission & Cutscene Systems', () => {
  let storageEnv: ReturnType<typeof installMockLocalStorage>;

  beforeEach(() => {
    storageEnv = installMockLocalStorage();
  });

  afterEach(() => {
    storageEnv.restore();
  });

  // ---------------------------------------------------------------------------
  // 1. Flag Conditions, Conditional Dialogue & Beat Resolution
  // ---------------------------------------------------------------------------
  describe('Story flag conditions & conditional dialogue', () => {
    it('evaluates equals, notEquals, oneOf, exists, allOf, and anyOf via getEffectiveStoryFlag', () => {
      const state = {
        storyFlags: {
          m13_house_stance: 'house_united',
          clues_found: 2,
          spoke_to_cyan: true,
        },
        isReplayRun: false,
        transientReplayFlags: {},
        missionRuntimeFlags: {
          relay_scanned: true,
          route_choice: 'alley',
        },
      };

      assert.equal(
        evaluateStoryFlagCondition(
          { key: 'm13_house_stance', equals: 'house_united' },
          state
        ),
        true
      );
      assert.equal(
        evaluateStoryFlagCondition(
          { key: 'm13_house_stance', notEquals: 'house_strained' },
          state
        ),
        true
      );
      assert.equal(
        evaluateStoryFlagCondition(
          { key: 'route_choice', oneOf: ['roof', 'alley'] },
          state
        ),
        true
      );
      assert.equal(
        evaluateStoryFlagCondition({ key: 'missing_key', exists: false }, state),
        true
      );
      assert.equal(
        evaluateStoryFlagCondition({ key: 'relay_scanned', exists: true }, state),
        true
      );
      assert.equal(
        evaluateStoryFlagCondition(
          {
            allOf: [
              { key: 'm13_house_stance', equals: 'house_united' },
              {
                anyOf: [
                  { key: 'route_choice', equals: 'roof' },
                  { key: 'relay_scanned', equals: true },
                ],
              },
            ],
          },
          state
        ),
        true
      );
      assert.equal(
        evaluateStoryFlagCondition(
          {
            allOf: [
              { key: 'm13_house_stance', equals: 'house_united' },
              { key: 'route_choice', equals: 'roof' },
            ],
          },
          state
        ),
        false
      );
    });

    it('enforces flag precedence: transientReplayFlags (replay only) > missionRuntimeFlags > storyFlags', () => {
      const base = {
        storyFlags: { stance: 'canonical', globalOnly: 'yes' },
        isReplayRun: false,
        transientReplayFlags: { stance: 'replay_override' },
        missionRuntimeFlags: { stance: 'mission_temp', localOnly: 42 },
      };

      // Outside replay, transientReplayFlags are ignored; missionRuntimeFlags win over storyFlags
      assert.equal(getEffectiveStoryFlag(base, 'stance'), 'mission_temp');
      assert.equal(getEffectiveStoryFlag(base, 'localOnly'), 42);
      assert.equal(getEffectiveStoryFlag(base, 'globalOnly'), 'yes');

      // During replay, transientReplayFlags take highest precedence
      const replay = { ...base, isReplayRun: true };
      assert.equal(getEffectiveStoryFlag(replay, 'stance'), 'replay_override');
      assert.equal(getEffectiveStoryFlag(replay, 'localOnly'), 42);
      assert.equal(getEffectiveStoryFlag(replay, 'globalOnly'), 'yes');
    });

    it('filters beats with requiredStoryFlag & skipIfStoryFlag and resolves lineByFlag, stageDirectionByFlag, and conditional choices', () => {
      const scene = makeScene('test_cond_scene', 'Signal Check', [
        makeBeat('green', 'Base opener.'),
        makeBeat('purple', 'Only if united and not skipped.', {
          requiredStoryFlag: { key: 'stance', equals: 'united' },
          skipIfStoryFlag: { key: 'skip_purple', equals: true },
          optional: true,
        }),
        makeBeat('orange', 'Fallback line.', {
          lineByFlag: {
            key: 'stance',
            variants: {
              united: 'Orange grins — everyone is on board.',
              strained: 'Orange sighs — we need to patch this up.',
            },
          },
          stageDirectionByFlag: {
            key: 'stance',
            variants: {
              united: 'gives a thumbs-up',
              strained: 'taps the table nervously',
            },
          },
          choices: [
            {
              id: 'always_available',
              label: 'Keep moving',
              responseBeat: makeBeat('green', 'Right behind you.'),
            },
            {
              id: 'gated_choice',
              label: 'Use scanned relay code',
              requiredStoryFlag: { key: 'has_code', equals: true },
              responseBeat: makeBeat('purple', 'Code accepted!'),
            },
          ],
        }),
      ]);

      const storyWithoutCode = {
        storyFlags: { stance: 'united', skip_purple: true },
        isReplayRun: false,
        transientReplayFlags: {},
        missionRuntimeFlags: {},
      };

      assert.equal(shouldIncludeStoryBeat(scene.beats[1], storyWithoutCode), false);
      assert.deepEqual(getIncludedBeatIndices(scene, storyWithoutCode), [0, 2]);
      assert.equal(findFirstIncludedBeatIndex(scene, storyWithoutCode), 0);
      assert.equal(findNextIncludedBeatIndex(scene, 0, storyWithoutCode), 2);
      assert.equal(findNextIncludedBeatIndex(scene, 2, storyWithoutCode), -1);

      const resolvedNoCode = resolveStoryBeatForState(scene.beats[2], storyWithoutCode);
      assert.equal(resolvedNoCode.line, 'Orange grins — everyone is on board.');
      assert.equal(resolvedNoCode.stageDirection, 'gives a thumbs-up');
      assert.deepEqual(
        getAvailableStoryBeatChoices(scene.beats[2], storyWithoutCode).map((c) => c.id),
        ['always_available']
      );
      assert.equal(resolvedNoCode.choices?.length, 1);

      const storyWithCode = {
        storyFlags: { stance: 'strained' },
        isReplayRun: false,
        transientReplayFlags: {},
        missionRuntimeFlags: { has_code: true },
      };
      const resolvedWithCode = resolveStoryBeatForState(scene.beats[2], storyWithCode);
      assert.equal(resolvedWithCode.line, 'Orange sighs — we need to patch this up.');
      assert.equal(resolvedWithCode.stageDirection, 'taps the table nervously');
      assert.deepEqual(
        getAvailableStoryBeatChoices(scene.beats[2], storyWithCode).map((c) => c.id),
        ['always_available', 'gated_choice']
      );
    });
  });

  // ---------------------------------------------------------------------------
  // 2. Mission Objective Trackers & Transition Planning
  // ---------------------------------------------------------------------------
  describe('Mission objectives & conditional step transitions', () => {
    const sampleMission: StoryMissionDefinition = {
      id: 'm1_rent_day_static_shock',
      missionNumber: 1,
      totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
      act: 1,
      title: 'Test Multi-Step Ops',
      subtitle: 'Unit test synthetic mission',
      leadFighterId: 'green',
      startAreaId: 'greens_living_room',
      startSpawn: { x: 260, y: 0, facing: 1 },
      openingScene: makeScene('synth_open', 'Opening', [
        makeBeat('green', 'Let us roll.'),
      ]),
      steps: [
        {
          id: 'step_1',
          areaId: 'greens_living_room',
          x: 360,
          y: 0,
          range: 120,
          markerLabel: 'Table Radio',
          objectiveText: 'Check the table radio',
          promptText: 'Inspect Radio',
          accentColor: '#32CD32',
          setsMissionFlagsOnComplete: { radio_checked: true },
          scene: makeScene('step_1_scene', 'Radio Check', [
            makeBeat('green', 'Static on band 4.'),
          ]),
          optionalObjectives: [
            {
              id: 'opt_note',
              label: 'Read Purple’s sticky note',
              areaId: 'greens_living_room',
              x: 520,
              y: 0,
              range: 110,
              markerLabel: 'Sticky Note',
              promptText: 'Read Note',
              setsMissionFlags: { note_read: true },
            },
            {
              id: 'opt_gated',
              label: 'Check secret ledger',
              areaId: 'greens_living_room',
              x: 640,
              y: 0,
              range: 110,
              markerLabel: 'Ledger',
              promptText: 'Inspect Ledger',
              requiredStoryFlag: { key: 'unlocked_ledger', equals: true },
            },
          ],
          optionalEncounters: [
            {
              id: 'enc_red_warm_up',
              label: 'Optional Spar: Red',
              areaId: 'greens_living_room',
              x: 760,
              y: 0,
              range: 110,
              markerLabel: 'Red Warm-Up',
              promptText: 'Warm Up vs Red',
              introScene: makeScene(
                'enc_red_intro',
                'Red Wants a Warm-Up',
                [makeBeat('red', 'Quick round before we leave?')],
                ['green', 'red']
              ),
              spar: {
                opponentId: 'red',
                arenaTheme: 'warm_room',
              },
            },
          ],
        },
        {
          id: 'step_2_conditional',
          areaId: 'greens_front_yard',
          x: 420,
          y: 0,
          range: 120,
          markerLabel: 'Hidden Relay',
          objectiveText: 'Inspect the hidden relay',
          promptText: 'Inspect Relay',
          accentColor: '#32CD32',
          requiredStoryFlag: { key: 'found_shortcut', equals: true },
          scene: makeScene('step_2_scene', 'Hidden Relay', [
            makeBeat('green', 'Hidden relay disabled.'),
          ]),
        },
        {
          id: 'step_3_handoff',
          areaId: 'greens_back_garden',
          x: 500,
          y: 0,
          range: 120,
          markerLabel: 'Back Garden Hub',
          objectiveText: 'Meet Orange in the Back Garden',
          promptText: 'Talk to Orange',
          accentColor: '#F97316',
          switchLeadToFighterId: 'orange',
          scene: makeScene('step_3_scene', 'Garden Handoff', [
            makeBeat('orange', 'Taking point from here.'),
          ]),
        },
      ],
    };

    it('creates structured required + optional objective trackers reflecting active, completed, and failed statuses', () => {
      const runtime = {
        storyFlags: {},
        isReplayRun: false,
        transientReplayFlags: {},
        missionRuntimeFlags: {},
        completedOptionalObjectiveIds: ['opt_note'],
        completedOptionalEncounterIds: [],
        failedOptionalEncounterIds: ['enc_red_warm_up'],
        missionFailure: null,
      };

      const trackers = createMissionObjectiveTrackers(sampleMission, 0, runtime);
      // opt_gated is filtered out because unlocked_ledger is not true
      assert.equal(trackers.length, 3);
      assert.deepEqual(
        trackers.map((t) => ({
          id: t.id,
          kind: t.kind,
          optional: t.optional,
          status: t.status,
        })),
        [
          { id: 'step_1', kind: 'main', optional: false, status: 'active' },
          {
            id: 'opt_note',
            kind: 'optional_objective',
            optional: true,
            status: 'completed',
          },
          {
            id: 'enc_red_warm_up',
            kind: 'optional_encounter',
            optional: true,
            status: 'failed',
          },
        ]
      );

      // When missionFailure targets this step, main tracker reports 'failed'
      const failedTrackers = createMissionObjectiveTrackers(sampleMission, 0, {
        ...runtime,
        missionFailure: {
          missionId: sampleMission.id,
          stepId: 'step_1',
          reason: 'detected',
          title: 'Spotted!',
          detail: 'Resetting step.',
          retryable: true,
        },
      });
      assert.equal(failedTrackers[0].status, 'failed');

      assert.equal(
        getEligibleOptionalObjectives(sampleMission.steps[0], {
          ...runtime,
          missionRuntimeFlags: { unlocked_ledger: true },
        }).length,
        2
      );
      assert.equal(
        getEligibleOptionalEncounters(sampleMission.steps[0], runtime).length,
        1
      );
    });

    it('plans conditional step transitions, skipping ineligible steps and reporting area/lead handoffs', () => {
      const noShortcut = {
        storyFlags: {},
        isReplayRun: false,
        transientReplayFlags: {},
        missionRuntimeFlags: {},
      };

      assert.equal(shouldIncludeMissionStep(sampleMission.steps[1], noShortcut), false);
      assert.equal(findNextIncludedStepIndex(sampleMission, 0, noShortcut), 2);

      const skippedPlan = resolveMissionTransitionPlan(
        sampleMission,
        0,
        'greens_living_room',
        'green',
        noShortcut
      );
      assert.equal(skippedPlan.kind, 'next_step');
      assert.equal(skippedPlan.nextStepIndex, 2);
      assert.equal(skippedPlan.nextStepId, 'step_3_handoff');
      assert.deepEqual(skippedPlan.skippedStepIds, ['step_2_conditional']);
      assert.equal(skippedPlan.requiresAreaChange, true);
      assert.equal(skippedPlan.requiresLeadSwitch, true);
      assert.equal(skippedPlan.targetAreaId, 'greens_back_garden');
      assert.equal(skippedPlan.targetLeadId, 'orange');

      // With found_shortcut=true, step 2 is included
      const withShortcut = {
        ...noShortcut,
        missionRuntimeFlags: { found_shortcut: true },
      };
      const includedPlan = resolveMissionTransitionPlan(
        sampleMission,
        0,
        'greens_living_room',
        'green',
        withShortcut
      );
      assert.equal(includedPlan.kind, 'next_step');
      assert.equal(includedPlan.nextStepIndex, 1);
      assert.deepEqual(includedPlan.skippedStepIds, []);

      // From final step, resolves cleanly to complete_mission
      const finalPlan = resolveMissionTransitionPlan(
        sampleMission,
        2,
        'greens_back_garden',
        'orange',
        noShortcut
      );
      assert.equal(finalPlan.kind, 'complete_mission');
      assert.equal(finalPlan.nextStepIndex, null);
    });
  });

  // ---------------------------------------------------------------------------
  // 3. Standalone Cutscenes, Dialogue Progression, Choices & Scene Replay
  // ---------------------------------------------------------------------------
  describe('Cutscene launcher, dialogue progression, branching choices & rollback', () => {
    it('launches standalone cutscenes, tracks visible beat progress, applies setsMissionFlags, and handles skipRemainingSceneBeats', () => {
      const state = createExplorationState('greens_living_room', 1280, 720, 'green');
      const scene = makeScene('standalone_branch_test', 'Test Briefing', [
        makeBeat('green', 'Beat 1 sets mission flag.', {
          setsMissionFlags: { briefing_started: true },
        }),
        makeBeat('purple', 'Hidden beat (should never show).', {
          requiredStoryFlag: { key: 'never_true', equals: true },
        }),
        makeBeat('orange', 'Choose your approach.', {
          choices: [
            {
              id: 'fast_exit',
              label: 'Take the shortcut now',
              setsMissionFlags: { took_shortcut: true },
              skipRemainingSceneBeats: true,
              responseBeat: makeBeat('orange', 'Shortcut locked in.'),
              followUpBeats: [makeBeat('green', 'Moving out immediately!')],
            },
            {
              id: 'gated_hidden',
              label: 'Unavailable option',
              requiredStoryFlag: { key: 'impossible', equals: true },
              responseBeat: makeBeat('red', 'Should not be selectable.'),
            },
          ],
        }),
        makeBeat('yellow', 'Beat 4 should be skipped after fast_exit choice.'),
      ]);

      const launched = launchStoryCutscene(state, scene);
      assert.equal(launched, true);
      assert.equal(getMissionRuntimeFlag(state, 'briefing_started'), true);
      // Mission-local flag must NEVER leak into canonical storyFlags
      assert.equal(state.story.storyFlags.briefing_started, undefined);

      // Visible beats count excludes the gated hidden beat 1 -> 3 visible beats total
      let hud = buildExplorationHudSnapshot(state);
      assert.equal(hud.story.activeScene?.visibleBeatNumber, 1);
      assert.equal(hud.story.activeScene?.visibleTotalBeats, 3);
      assert.equal(hud.story.activeScene?.hasMoreIncludedBeats, true);

      // Advance skips hidden beat 1 and lands directly on beat 2 (choice beat)
      advanceStorySceneBeat(state);
      hud = buildExplorationHudSnapshot(state);
      assert.equal(hud.story.activeScene?.beatIndex, 2);
      assert.equal(hud.story.activeScene?.visibleBeatNumber, 2);
      assert.equal(hud.story.activeScene?.visibleTotalBeats, 3);
      assert.equal(hud.story.activeScene?.awaitingChoice, true);
      assert.deepEqual(
        hud.story.activeScene?.beat.choices?.map((c) => c.id),
        ['fast_exit']
      );

      // Selecting gated_hidden must be rejected
      assert.equal(selectStoryBeatChoice(state, 'gated_hidden'), false);

      // Selecting fast_exit writes mission-local flag and queues 2 response beats
      assert.equal(selectStoryBeatChoice(state, 'fast_exit'), true);
      assert.equal(getMissionRuntimeFlag(state, 'took_shortcut'), true);
      assert.equal(state.story.storyFlags.took_shortcut, undefined);

      hud = buildExplorationHudSnapshot(state);
      assert.equal(hud.story.activeScene?.beat.line, 'Shortcut locked in.');
      assert.equal(hud.story.activeScene?.choiceBranchRemaining, 1);

      // Advance to follow-up beat
      advanceStorySceneBeat(state);
      hud = buildExplorationHudSnapshot(state);
      assert.equal(hud.story.activeScene?.beat.line, 'Moving out immediately!');
      assert.equal(hud.story.activeScene?.choiceBranchRemaining, 0);

      // Advancing again respects skipRemainingSceneBeats and finishes cleanly without playing Beat 4
      advanceStorySceneBeat(state);
      assert.equal(state.story.activeScene, null);
    });

    it('finalizes safely with zero-eligible-beat scenes without soft-locking', () => {
      const state = createExplorationState('greens_living_room', 1280, 720, 'green');
      const allGatedScene = makeScene('all_gated_scene', 'Gated Out', [
        makeBeat('green', 'Cannot play', {
          requiredStoryFlag: { key: 'does_not_exist', equals: true },
        }),
      ]);

      const launched = launchStoryCutscene(state, allGatedScene);
      assert.equal(launched, false);
      assert.equal(state.story.activeScene, null);
    });

    it('rolls back transientReplayFlags and missionRuntimeFlags set inside a scene when replayed', () => {
      const state = createExplorationState('greens_living_room', 1280, 720, 'green');
      state.story.isReplayRun = true;
      state.story.transientReplayFlags = { pre_existing_replay: 'keep' };
      setMissionRuntimeFlag(state, 'pre_existing_local', 'keep');

      const scene = makeScene('rollback_scene', 'Rollback Check', [
        makeBeat('green', 'Pick a branch.', {
          choices: [
            {
              id: 'pick_a',
              label: 'Branch A',
              setsStoryFlags: { scene_replay_flag: 'A' },
              setsMissionFlags: { scene_local_flag: 'A' },
              responseBeat: makeBeat('green', 'Picked A.'),
            },
            {
              id: 'pick_b',
              label: 'Branch B',
              setsStoryFlags: { scene_replay_flag: 'B' },
              setsMissionFlags: { scene_local_flag: 'B' },
              responseBeat: makeBeat('green', 'Picked B.'),
            },
          ],
        }),
        makeBeat('purple', 'Follow-up beat.'),
      ]);

      assert.equal(launchStoryCutscene(state, scene), true);
      assert.equal(selectStoryBeatChoice(state, 'pick_a'), true);
      assert.equal(state.story.transientReplayFlags.scene_replay_flag, 'A');
      assert.equal(getMissionRuntimeFlag(state, 'scene_local_flag'), 'A');

      // Replaying rolls back both scene-local flags while preserving pre-existing flags
      assert.equal(replayActiveStoryScene(state), true);
      assert.equal(state.story.transientReplayFlags.pre_existing_replay, 'keep');
      assert.equal(state.story.transientReplayFlags.scene_replay_flag, undefined);
      assert.equal(getMissionRuntimeFlag(state, 'pre_existing_local'), 'keep');
      assert.equal(getMissionRuntimeFlag(state, 'scene_local_flag'), undefined);

      // Player can now cleanly pick Branch B
      assert.equal(selectStoryBeatChoice(state, 'pick_b'), true);
      assert.equal(state.story.transientReplayFlags.scene_replay_flag, 'B');
      assert.equal(getMissionRuntimeFlag(state, 'scene_local_flag'), 'B');
    });
  });

  // ---------------------------------------------------------------------------
  // 4. Optional Objectives, Optional Encounters, Failure, Retry, Abort & Restart
  // ---------------------------------------------------------------------------
  describe('Optional objectives/encounters, mission failure/retry, abort & restart', () => {
    it('triggers optional objectives & encounters (both direct and via [E] proximity), handles optional spar win & loss without failing main step, and skips conditional steps on completion', () => {
      const syntheticId: StoryMissionId = 'm1_rent_day_static_shock';
      const syntheticMission: StoryMissionDefinition = {
        id: syntheticId,
        missionNumber: 1,
        totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
        act: 1,
        title: 'Synthetic Stage 2 Live Verification Mission',
        subtitle: 'Test-Only',
        leadFighterId: 'green',
        startAreaId: 'greens_living_room',
        startSpawn: { x: 260, y: 0, facing: 1 },
        openingScene: makeScene('s2_open', 'Opening', [
          makeBeat('green', 'Beginning live test mission.'),
        ]),
        steps: [
          {
            id: 's2_step_1',
            areaId: 'greens_living_room',
            x: 320,
            y: 0,
            range: 120,
            markerLabel: 'Main Console',
            objectiveText: 'Activate the main console',
            promptText: 'Use Console',
            accentColor: '#38BDF8',
            setsMissionFlagsOnComplete: { step1_done: true },
            scene: makeScene('s2_step_1_scene', 'Console Ready', [
              makeBeat('green', 'Console online.'),
            ]),
            optionalObjectives: [
              {
                id: 's2_opt_note',
                label: 'Inspect Backup Log',
                areaId: 'greens_living_room',
                x: 680,
                y: 0,
                range: 120,
                markerLabel: 'Backup Log',
                promptText: 'Read Backup Log',
                setsMissionFlags: { backup_log_read: true },
              },
            ],
            optionalEncounters: [
              {
                id: 's2_opt_spar_loss',
                label: 'Optional Spar: Red',
                areaId: 'greens_living_room',
                x: 860,
                y: 0,
                range: 120,
                markerLabel: 'Red Spar',
                promptText: 'Spar Red',
                introScene: makeScene(
                  's2_opt_spar_loss_intro',
                  'Optional Spar',
                  [makeBeat('red', 'Let us test reflexes!')],
                  ['green', 'red']
                ),
                spar: {
                  opponentId: 'red',
                  arenaTheme: 'warm_room',
                },
              },
              {
                id: 's2_opt_spar_win',
                label: 'Optional Spar: Blue',
                areaId: 'greens_living_room',
                x: 980,
                y: 0,
                range: 120,
                markerLabel: 'Blue Spar',
                promptText: 'Spar Blue',
                introScene: makeScene(
                  's2_opt_spar_win_intro',
                  'Blue Warm-Up',
                  [makeBeat('blue', 'Ready when you are.')],
                  ['green', 'blue']
                ),
                spar: {
                  opponentId: 'blue',
                  arenaTheme: 'warm_room',
                },
                postWinScene: makeScene(
                  's2_opt_spar_win_post',
                  'After the Round',
                  [makeBeat('blue', 'Sharp footwork, Green.')],
                  ['green', 'blue']
                ),
                setsMissionFlagsOnWin: { beat_blue_optional: true },
              },
            ],
          },
          {
            id: 's2_step_2_skipped',
            areaId: 'greens_living_room',
            x: 500,
            y: 0,
            range: 120,
            markerLabel: 'Skipped Step',
            objectiveText: 'Should be skipped because flag is false',
            promptText: 'Skipped',
            accentColor: '#38BDF8',
            requiredStoryFlag: { key: 'never_set_flag', equals: true },
            scene: makeScene('s2_step_2_scene', 'Skipped', [
              makeBeat('green', 'Should not run.'),
            ]),
          },
          {
            id: 's2_step_3_final',
            areaId: 'greens_living_room',
            x: 420,
            y: 0,
            range: 120,
            markerLabel: 'Final Switch',
            objectiveText: 'Flip the final switch',
            promptText: 'Flip Switch',
            accentColor: '#32CD32',
            scene: makeScene('s2_step_3_scene', 'Mission Clear', [
              makeBeat('green', 'All systems steady.'),
            ]),
          },
        ],
      };

      withSyntheticMission(syntheticMission, () => {
        const state = createExplorationState('greens_living_room', 1280, 720, 'green');
        assert.equal(beginStoryMission(state, syntheticId, { immediate: true }), true);
        skipActiveStoryScene(state); // finish opening scene

        let hud = buildExplorationHudSnapshot(state);
        assert.equal(hud.story.totalOptionalCount, 3);
        assert.equal(hud.story.completedOptionalCount, 0);

        // 1) Proximity [E] triggers optional objective when standing near it
        state.player.x = 680;
        assert.equal(triggerNearbyStoryObjective(state), true);
        assert.deepEqual(state.story.completedOptionalObjectiveIds, ['s2_opt_note']);
        assert.equal(getMissionRuntimeFlag(state, 'backup_log_read'), true);

        // 2) Losing an optional encounter spar records optional failure WITHOUT failing or blocking main step
        assert.equal(triggerOptionalMissionEncounter(state, 's2_opt_spar_loss'), true);
        skipActiveStoryScene(state); // finishes intro and requests optional spar
        assert.equal(state.story.pendingSpar?.optionalEncounterId, 's2_opt_spar_loss');
        resolvePendingStorySpar(state, false);
        assert.deepEqual(state.story.failedOptionalEncounterIds, ['s2_opt_spar_loss']);
        assert.equal(state.story.missionFailure, null);
        assert.equal(state.story.retryCue, null);
        assert.equal(state.story.activeStepIndex, 0);

        // 3) Winning an optional encounter spar plays postWinScene & writes setsMissionFlagsOnWin
        assert.equal(triggerOptionalMissionEncounter(state, 's2_opt_spar_win'), true);
        skipActiveStoryScene(state);
        assert.equal(state.story.pendingSpar?.optionalEncounterId, 's2_opt_spar_win');
        resolvePendingStorySpar(state, true);
        assert.equal(state.story.activeScene?.phase, 'optional_encounter_post');
        skipActiveStoryScene(state);
        assert.deepEqual(state.story.completedOptionalEncounterIds, ['s2_opt_spar_win']);
        assert.equal(getMissionRuntimeFlag(state, 'beat_blue_optional'), true);

        hud = buildExplorationHudSnapshot(state);
        assert.equal(hud.story.completedOptionalCount, 2);
        assert.equal(hud.story.totalOptionalCount, 3);

        // 4) Non-combat mission failure & retry preserve step index and canonical state
        assert.equal(
          failActiveStoryMissionStep(state, 'time_expired', {
            title: 'Signal Lost',
            detail: 'Try the console again.',
            retryable: true,
          }),
          true
        );
        hud = buildExplorationHudSnapshot(state);
        assert.equal(hud.story.missionFailure?.reason, 'time_expired');
        assert.equal(hud.story.objectives[0].status, 'failed');
        assert.equal(retryActiveMissionStep(state), true);
        assert.equal(state.story.missionFailure, null);
        assert.equal(state.story.activeStepIndex, 0);

        // 5) Completing step 1 sets step1_done, skips ineligible step 2, and lands on step 3
        state.player.x = 320;
        assert.equal(triggerNearbyStoryObjective(state), true);
        skipActiveStoryScene(state);
        assert.equal(getMissionRuntimeFlag(state, 'step1_done'), true);
        assert.equal(state.story.activeStepIndex, 2);

        // 6) Completing step 3 finishes M1, advances to M2, and clears ALL mission-local runtime state
        state.player.x = 420;
        assert.equal(triggerNearbyStoryObjective(state), true);
        skipActiveStoryScene(state);
        assert.equal(state.story.completedMissionIds.includes(syntheticId), true);
        assert.equal(state.story.activeMissionId, 'm2_dont_touch_glowing_thing');
        assert.deepEqual(state.story.missionRuntimeFlags, {});
        assert.deepEqual(state.story.completedOptionalObjectiveIds, []);
        assert.deepEqual(state.story.completedOptionalEncounterIds, []);
        assert.deepEqual(state.story.failedOptionalEncounterIds, []);
        assert.equal(state.story.missionFailure, null);
        // None of the mission-local flags leaked into canonical storyFlags
        assert.equal(state.story.storyFlags.backup_log_read, undefined);
        assert.equal(state.story.storyFlags.beat_blue_optional, undefined);
        assert.equal(state.story.storyFlags.step1_done, undefined);
      });
    });

    it('clears mission-local & transient state cleanly on abort, restart, and story reset without corrupting canonical save', () => {
      const state = createExplorationState('greens_living_room', 1280, 720, 'green');
      // Establish canonical progress first
      state.story.completedMissionIds = ['m1_rent_day_static_shock'];
      state.story.storyFlags = { m13_house_stance: 'house_united' };
      saveStoryProgress({
        completedMissionIds: ['m1_rent_day_static_shock'],
        storyFlags: { m13_house_stance: 'house_united' },
      });

      // Start replay of M1 and mutate temporary mission-local + transient replay state
      assert.equal(
        beginStoryMission(state, 'm1_rent_day_static_shock', { immediate: true }),
        true
      );
      assert.equal(state.story.isReplayRun, true);
      setMissionRuntimeFlag(state, 'temp_flag', 'dirty');
      state.story.transientReplayFlags.m13_house_stance = 'house_strained';
      failActiveStoryMissionStep(state, 'objective_failed', {
        title: 'Temp Failure',
        detail: 'Testing restart/abort cleanup.',
      });

      // Restart wipes temp/transient/failure state and starts fresh at step 0
      assert.equal(restartActiveStoryMission(state, { immediate: true }), true);
      assert.equal(state.story.activeMissionId, 'm1_rent_day_static_shock');
      assert.equal(state.story.activeStepIndex, 0);
      assert.deepEqual(state.story.missionRuntimeFlags, {});
      assert.deepEqual(state.story.transientReplayFlags, {});
      assert.equal(state.story.missionFailure, null);
      assert.equal(state.story.storyFlags.m13_house_stance, 'house_united');

      // Abort clears active mission and temporary state while preserving canonical save
      setMissionRuntimeFlag(state, 'temp_flag_2', 99);
      abortActiveStoryMission(state);
      assert.equal(state.story.activeMissionId, null);
      assert.equal(state.story.isReplayRun, false);
      assert.deepEqual(state.story.missionRuntimeFlags, {});
      assert.deepEqual(state.story.transientReplayFlags, {});
      assert.equal(state.story.missionFailure, null);
      assert.equal(state.story.storyFlags.m13_house_stance, 'house_united');

      const persisted = loadStoryProgress();
      assert.equal(persisted.storyFlags.m13_house_stance, 'house_united');
      assert.deepEqual(persisted.completedMissionIds, ['m1_rent_day_static_shock']);

      // Full reset wipes both canonical and runtime state cleanly
      setMissionRuntimeFlag(state, 'before_reset', true);
      resetExplorationStoryProgress(state);
      assert.deepEqual(state.story.completedMissionIds, []);
      assert.deepEqual(state.story.storyFlags, {});
      assert.deepEqual(state.story.missionRuntimeFlags, {});
      assert.equal(state.story.missionFailure, null);
    });
  });

  // ---------------------------------------------------------------------------
  // 5. Full M13 Replay & Canonical Choice Scenario + Persistence Isolation
  // ---------------------------------------------------------------------------
  describe('M13 replay isolation & canonical persistence guarantees', () => {
    it('verifies full M13 scenario: canonical house_united -> replay picks house_strained -> replayed scenes use house_strained -> complete/abort leaves canonical house_united -> later missions read house_united', () => {
      const m13 = findStoryMissionById('m13_house_meeting_for_real');
      assert.ok(m13, 'M13 must exist in playable missions');

      // Reusable M13 house-stance choice scene exercising canonical vs transient replay writes
      const m13StanceChoiceScene = makeScene('m13_stance_choice_test', 'House Stance', [
        makeBeat('green', 'How do we handle the house meeting?', {
          choices: [
            {
              id: 'choose_united',
              label: 'Pull everyone together',
              setsStoryFlags: { m13_house_stance: 'house_united' },
              responseBeat: makeBeat('green', 'We face this as a house.'),
            },
            {
              id: 'choose_strained',
              label: 'Keep the investigation tight',
              setsStoryFlags: { m13_house_stance: 'house_strained' },
              responseBeat: makeBeat('green', 'We handle this our own way.'),
            },
          ],
        }),
        makeBeat('purple', 'Default stance follow-up.', {
          lineByFlag: {
            key: 'm13_house_stance',
            variants: {
              house_united: 'United beat inside M13.',
              house_strained: 'Strained beat inside M13.',
            },
          },
        }),
      ]);

      // Step 1: Canonical playthrough establishes house_united and completes M13
      const state = createExplorationState('greens_living_room', 1280, 720, 'green');
      state.story.completedMissionIds = ALL_STORY_MISSIONS
        .filter((m) => m.missionNumber <= 12)
        .map((m) => m.id);
      assert.equal(
        beginStoryMission(state, 'm13_house_meeting_for_real', { immediate: true }),
        true
      );
      assert.equal(state.story.isReplayRun, false);
      skipActiveStoryScene(state);

      assert.equal(
        launchStoryCutscene(state, m13StanceChoiceScene, {
          missionId: 'm13_house_meeting_for_real',
          phase: 'standalone',
        }),
        true
      );
      assert.equal(selectStoryBeatChoice(state, 'choose_united'), true);
      assert.equal(state.story.storyFlags.m13_house_stance, 'house_united');
      advanceStorySceneBeat(state); // follow-up beat reflects house_united
      assert.equal(
        buildExplorationHudSnapshot(state).story.activeScene?.beat.line,
        'United beat inside M13.'
      );
      skipActiveStoryScene(state);

      // Mark M13 completed canonically and persist
      if (!state.story.completedMissionIds.includes('m13_house_meeting_for_real')) {
        state.story.completedMissionIds.push('m13_house_meeting_for_real');
      }
      saveStoryProgress({
        completedMissionIds: state.story.completedMissionIds,
        storyFlags: state.story.storyFlags,
      });
      abortActiveStoryMission(state);

      // Step 2: Replay M13 and pick alternate house_strained
      assert.equal(
        beginStoryMission(state, 'm13_house_meeting_for_real', { immediate: true }),
        true
      );
      assert.equal(state.story.isReplayRun, true);
      skipActiveStoryScene(state);

      assert.equal(
        launchStoryCutscene(state, m13StanceChoiceScene, {
          missionId: 'm13_house_meeting_for_real',
          phase: 'standalone',
        }),
        true
      );
      assert.equal(selectStoryBeatChoice(state, 'choose_strained'), true);

      // Step 3: Replayed scenes read house_strained while canonical remains house_united
      assert.equal(state.story.transientReplayFlags.m13_house_stance, 'house_strained');
      assert.equal(getEffectiveStoryFlag(state.story, 'm13_house_stance'), 'house_strained');
      assert.equal(state.story.storyFlags.m13_house_stance, 'house_united');
      advanceStorySceneBeat(state);
      assert.equal(
        buildExplorationHudSnapshot(state).story.activeScene?.beat.line,
        'Strained beat inside M13.'
      );

      // Step 4a: Aborting replay leaves canonical house_united untouched
      abortActiveStoryMission(state);
      assert.equal(state.story.isReplayRun, false);
      assert.deepEqual(state.story.transientReplayFlags, {});
      assert.equal(state.story.storyFlags.m13_house_stance, 'house_united');
      assert.equal(getEffectiveStoryFlag(state.story, 'm13_house_stance'), 'house_united');

      // Step 4b: Completing a full replay also leaves canonical house_united untouched
      assert.equal(
        beginStoryMission(state, 'm13_house_meeting_for_real', { immediate: true }),
        true
      );
      state.story.transientReplayFlags.m13_house_stance = 'house_strained';
      state.story.activeStepIndex = m13.steps.length - 1;
      const lastStep = m13.steps[m13.steps.length - 1];
      launchStoryCutscene(state, lastStep.scene, {
        missionId: 'm13_house_meeting_for_real',
        phase: 'step',
        stepId: lastStep.id,
      });
      skipActiveStoryScene(state);
      assert.equal(state.story.activeMissionId, null);
      assert.equal(state.story.isReplayRun, false);
      assert.deepEqual(state.story.transientReplayFlags, {});
      assert.equal(state.story.storyFlags.m13_house_stance, 'house_united');

      // Step 5 & 6: Persisted save & later mission (M14) both see canonical house_united
      const saved = loadStoryProgress();
      assert.equal(saved.storyFlags.m13_house_stance, 'house_united');
      assert.equal(
        beginStoryMission(state, 'm14_route_16_blitz', { immediate: true }),
        true
      );
      assert.equal(state.story.isReplayRun, false);
      assert.equal(getEffectiveStoryFlag(state.story, 'm13_house_stance'), 'house_united');
      const reactiveBeat = makeBeat('purple', 'Default.', {
        lineByFlag: {
          key: 'm13_house_stance',
          variants: {
            house_united: 'United check in M14.',
            house_strained: 'Strained check in M14.',
          },
        },
      });
      assert.equal(
        resolveStoryBeatForState(reactiveBeat, state.story).line,
        'United check in M14.'
      );
    });

    it('never serializes missionRuntimeFlags, transientReplayFlags, or runtime failure/optional keys into localStorage', () => {
      const sanitized = sanitizeStorySaveData({
        storyFlags: {
          m13_house_stance: 'house_united',
          isReplayRun: true,
          transientReplayFlags: 'bad',
          missionRuntimeFlags: 'bad',
          completedOptionalObjectiveIds: 'bad',
          completedOptionalEncounterIds: 'bad',
          failedOptionalEncounterIds: 'bad',
          missionFailure: 'bad',
        },
      });

      assert.deepEqual(sanitized.storyFlags, {
        m13_house_stance: 'house_united',
      });

      // Verify raw persisted JSON string contains zero runtime keys
      saveStoryProgress(sanitized);
      const raw = storageEnv.store.get(SPECTRUM_LEAK_SAVE_KEY);
      assert.ok(raw, 'Save JSON must be written');
      for (const forbidden of [
        'isReplayRun',
        'transientReplayFlags',
        'missionRuntimeFlags',
        'completedOptionalObjectiveIds',
        'completedOptionalEncounterIds',
        'failedOptionalEncounterIds',
        'missionFailure',
      ]) {
        assert.equal(
          raw.includes(forbidden),
          false,
          `Save JSON must not contain ${forbidden}`
        );
      }
    });
  });

  // ---------------------------------------------------------------------------
  // 6. Compatibility with M1–M18 & Stage 1 30-Mission Registry Guard
  // ---------------------------------------------------------------------------
  describe('Compatibility with M1–M18 and M19–M30 registry guard', () => {
    it('keeps M1–M30 playable in the 5-act 30-mission registry while blocking out-of-order Act V launches on a fresh save', () => {
      assert.equal(TOTAL_CAMPAIGN_MISSIONS, 30);
      assert.equal(STORY_ACTS.length, 5);
      assert.equal(ALL_CAMPAIGN_MISSION_REGISTRY.length, 30);
      assert.equal(ALL_STORY_MISSIONS.length, 30);

      const state = createExplorationState('greens_living_room', 1280, 720, 'green');
      // M1 launches cleanly with visible beat counters and zero optional objectives
      assert.equal(
        beginStoryMission(state, 'm1_rent_day_static_shock', { immediate: true }),
        true
      );
      const hud = buildExplorationHudSnapshot(state);
      assert.ok(hud.story.activeScene);
      assert.equal(hud.story.activeScene.visibleBeatNumber, 1);
      assert.ok(hud.story.activeScene.visibleTotalBeats >= 1);
      assert.equal(hud.story.totalOptionalCount, 0);
      assert.equal(hud.story.missionFailure, null);
      abortActiveStoryMission(state);

      // M25–M30 are implemented & registered, and remain safely locked out-of-order on a fresh save
      for (const entry of ALL_CAMPAIGN_MISSION_REGISTRY.filter(
        (e) => e.missionNumber >= 25
      )) {
        assert.ok(entry.definition, `Expected playable definition on ${entry.id}`);
        assert.ok(findStoryMissionById(entry.id), `Expected lookup for ${entry.id}`);
        assert.equal(beginStoryMission(state, entry.id, { immediate: true }), false);
      }
    });
  });
});
