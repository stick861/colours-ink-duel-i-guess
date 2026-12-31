import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  abortActiveStoryMission,
  advanceStorySceneBeat,
  beginStoryMission,
  buildExplorationHudSnapshot,
  createExplorationState,
  findNearestStoryWaypoint,
  retryActiveMissionStep,
  setStorySandboxUnlockAll,
  skipActiveStoryScene,
  stepExploration,
  triggerActiveInteraction,
  triggerNearbyStoryObjective,
  triggerStorySwitchNode,
} from './engine';
import {
  ACT_4_MISSIONS,
  ACT_5_MISSIONS,
  ALL_STORY_MISSIONS,
  attemptSwitchSequenceNode,
  beat,
  createActiveSwitchSequence,
  getRenderableOptionalWorldMarkers,
  isSwitchSequenceComplete,
  loadStoryProgress,
  resetSwitchSequenceProgress,
  resolveSwitchHazardPhase,
  sanitizeStorySaveData,
  SPECTRUM_LEAK_SAVE_KEY,
  STORY_ACTS,
  TOTAL_CAMPAIGN_MISSIONS,
} from './story';
import {
  ColouriteNpcId,
  ExplorationInputState,
  StoryCutsceneBeat,
  StoryMissionDefinition,
  StoryMissionStep,
  StorySceneDefinition,
  StorySwitchSequenceSpec,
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

function makeIdleInput(overrides?: Partial<ExplorationInputState>): ExplorationInputState {
  return {
    left: false,
    right: false,
    down: false,
    sprint: false,
    jump: false,
    jumpPressed: false,
    interactPressed: false,
    nudgePressed: false,
    ...overrides,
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
    }
  );
}

function makeScene(
  id: string,
  title: string,
  beats: StoryCutsceneBeat[],
  actorIds: ColouriteNpcId[] = ['orange']
): StorySceneDefinition {
  return {
    id,
    episodeLabel: 'STAGE 4.1 TEST',
    sceneTitle: title,
    actors: actorIds.map((actorId, idx) => ({
      id: actorId,
      offsetX: (idx - 1) * 110,
      facing: idx === 0 ? 1 : -1,
      mood: 'neutral',
      gesture: 'none',
    })),
    beats,
  };
}

function makeSampleSwitchSpec(withHazard = false): StorySwitchSequenceSpec {
  return {
    id: 'test_rooftop_breakers',
    label: 'Rooftop Breakers',
    promptPrefix: 'Flip',
    resetOnWrongOrder: true,
    nodes: [
      {
        id: 'sw_1',
        orderIndex: 1,
        label: 'Skylight Feed',
        x: 340,
        y: 0,
        range: 95,
        accentColor: '#F59E0B',
      },
      {
        id: 'sw_2',
        orderIndex: 2,
        label: 'Water Tower Shunt',
        x: 620,
        y: 0,
        range: 95,
        accentColor: '#F59E0B',
      },
      {
        id: 'sw_3',
        orderIndex: 3,
        label: 'Billboard Cut-Out',
        x: 900,
        y: 0,
        range: 95,
        accentColor: '#F59E0B',
      },
    ],
    ...(withHazard
      ? {
          hazards: [
            {
              id: 'hz_conduit_1',
              label: 'Live Conduit',
              x: 480,
              y: 0,
              width: 84,
              height: 120,
              periodFrames: 120,
              telegraphFrames: 30,
              activeFrames: 30,
              phaseOffsetFrames: 0,
              recoilVx: 7.5,
              recoilVy: -5.5,
              stunFrames: 16,
              accentColor: '#FACC15',
            },
          ],
        }
      : {}),
  };
}

function withTemporaryMissionOverride(
  mission: StoryMissionDefinition,
  fn: () => void
): void {
  const idx = ALL_STORY_MISSIONS.findIndex((m) => m.id === mission.id);
  assert.ok(idx >= 0, `Expected mission ${mission.id} in ALL_STORY_MISSIONS`);
  const original = ALL_STORY_MISSIONS[idx];
  ALL_STORY_MISSIONS[idx] = mission;
  try {
    fn();
  } finally {
    ALL_STORY_MISSIONS[idx] = original;
  }
}

function makeSyntheticSwitchMission(withHazard = false): StoryMissionDefinition {
  const spec = makeSampleSwitchSpec(withHazard);
  return {
    id: 'm1_rent_day_static_shock',
    missionNumber: 1,
    totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
    act: 1,
    title: 'Synthetic Switch Sequence Mission',
    subtitle: 'Stage 4.1 Test Fixture',
    leadFighterId: 'orange',
    startAreaId: 'greens_living_room',
    startSpawn: { x: 240, y: 0, facing: 1 },
    openingScene: makeScene('sw_open', 'Opening', [
      makeBeat('orange', 'Time to trip the three breakers in order.'),
    ]),
    steps: [
      {
        id: 'sw_step_1',
        areaId: 'greens_living_room',
        x: 780,
        y: 0,
        range: 120,
        markerLabel: 'Breaker Grid',
        objectiveText: 'Disengage all three rooftop breakers in sequence (1 → 2 → 3)',
        promptText: 'Complete Breaker Grid',
        accentColor: '#F59E0B',
        switchSequence: spec,
        scene: makeScene('sw_step_1_done', 'Grid Offline', [
          makeBeat('orange', 'All three breakers are down.'),
        ]),
        optionalObjectives: [
          {
            id: 'sw_opt_check',
            label: 'Check Conduit Label',
            areaId: 'greens_living_room',
            x: 1120,
            y: 0,
            range: 95,
            markerLabel: 'Conduit Tag',
            promptText: 'Inspect Conduit Tag',
          },
        ],
      },
    ],
  };
}

function drainActiveScene(state: ReturnType<typeof createExplorationState>): void {
  let guard = 0;
  while (state.story.activeScene && guard < 20) {
    advanceStorySceneBeat(state);
    guard += 1;
  }
}

describe('Update 2D.11 Stage 4.1 — Shared Act IV Mechanics & Rendering Polish', () => {
  // ---------------------------------------------------------------------------
  // 1–4. Pure Switch-Sequence Mechanics
  // ---------------------------------------------------------------------------
  describe('Pure switch-sequence mechanics', () => {
    it('1. progresses cleanly through 1 -> 2 -> 3 and marks completion', () => {
      const spec = makeSampleSwitchSpec();
      const rt0 = createActiveSwitchSequence('m21_blind_spot', 'step_breakers', spec);

      assert.equal(rt0.completedNodeIds.length, 0);
      assert.equal(isSwitchSequenceComplete(rt0, spec), false);

      const r1 = attemptSwitchSequenceNode(rt0, spec, 'sw_1');
      assert.equal(r1.status, 'activated');
      assert.deepEqual(r1.nextRuntime.completedNodeIds, ['sw_1']);
      assert.equal(r1.completedCount, 1);
      assert.equal(isSwitchSequenceComplete(r1.nextRuntime, spec), false);

      const r2 = attemptSwitchSequenceNode(r1.nextRuntime, spec, 'sw_2');
      assert.equal(r2.status, 'activated');
      assert.deepEqual(r2.nextRuntime.completedNodeIds, ['sw_1', 'sw_2']);
      assert.equal(r2.completedCount, 2);
      assert.equal(isSwitchSequenceComplete(r2.nextRuntime, spec), false);

      const r3 = attemptSwitchSequenceNode(r2.nextRuntime, spec, 'sw_3');
      assert.equal(r3.status, 'completed');
      assert.deepEqual(r3.nextRuntime.completedNodeIds, ['sw_1', 'sw_2', 'sw_3']);
      assert.equal(r3.completedCount, 3);
      assert.equal(isSwitchSequenceComplete(r3.nextRuntime, spec), true);
    });

    it('2. resets on incorrect order (2 -> 1 -> 2 -> 3 recovers, and 1 -> 3 resets to 0/3)', () => {
      const spec = makeSampleSwitchSpec();
      const rt0 = createActiveSwitchSequence('m21_blind_spot', 'step_breakers', spec);

      // Starting on #2 flashes red and resets cleanly, then 1 -> 2 -> 3 succeeds
      const wrongStart = attemptSwitchSequenceNode(rt0, spec, 'sw_2');
      assert.equal(wrongStart.status, 'wrong_order');
      assert.deepEqual(wrongStart.nextRuntime.completedNodeIds, []);
      assert.ok(wrongStart.nextRuntime.errorFlashFrames > 0);
      assert.equal(wrongStart.nextRuntime.errorNodeId, 'sw_2');

      const s1 = attemptSwitchSequenceNode(wrongStart.nextRuntime, spec, 'sw_1');
      assert.equal(s1.status, 'activated');
      assert.equal(s1.nextRuntime.errorFlashFrames, 0);
      const s2 = attemptSwitchSequenceNode(s1.nextRuntime, spec, 'sw_2');
      const s3 = attemptSwitchSequenceNode(s2.nextRuntime, spec, 'sw_3');
      assert.equal(s3.status, 'completed');
      assert.equal(isSwitchSequenceComplete(s3.nextRuntime, spec), true);

      // 1 -> 3 resets cleanly back to 0/3
      const a1 = attemptSwitchSequenceNode(rt0, spec, 'sw_1');
      assert.deepEqual(a1.nextRuntime.completedNodeIds, ['sw_1']);
      const skipTo3 = attemptSwitchSequenceNode(a1.nextRuntime, spec, 'sw_3');
      assert.equal(skipTo3.status, 'wrong_order');
      assert.deepEqual(skipTo3.nextRuntime.completedNodeIds, []);
      assert.equal(skipTo3.completedCount, 0);
      assert.ok(skipTo3.nextRuntime.errorFlashFrames > 0);
      assert.equal(isSwitchSequenceComplete(skipTo3.nextRuntime, spec), false);
    });

    it('3. ignores repeated activation of an already completed switch without duplicate progress', () => {
      const spec = makeSampleSwitchSpec();
      const rt0 = createActiveSwitchSequence('m21_blind_spot', 'step_breakers', spec);

      const s1 = attemptSwitchSequenceNode(rt0, spec, 'sw_1');
      const repeat1 = attemptSwitchSequenceNode(s1.nextRuntime, spec, 'sw_1');
      assert.equal(repeat1.status, 'already_active');
      assert.deepEqual(repeat1.nextRuntime.completedNodeIds, ['sw_1']);
      assert.equal(repeat1.completedCount, 1);
      assert.equal(isSwitchSequenceComplete(repeat1.nextRuntime, spec), false);

      // Even repeating after 1 -> 2 cannot advance to 3
      const s2 = attemptSwitchSequenceNode(repeat1.nextRuntime, spec, 'sw_2');
      const repeat2 = attemptSwitchSequenceNode(s2.nextRuntime, spec, 'sw_2');
      assert.equal(repeat2.status, 'already_active');
      assert.deepEqual(repeat2.nextRuntime.completedNodeIds, ['sw_1', 'sw_2']);
      assert.equal(repeat2.completedCount, 2);
      assert.equal(isSwitchSequenceComplete(repeat2.nextRuntime, spec), false);
    });

    it('resolves periodic electrical hazard phases cleanly (idle -> telegraph -> active)', () => {
      const hz = makeSampleSwitchSpec(true).hazards![0];
      // period=120, telegraph=30, active=30 => idle 0..59, telegraph 60..89, active 90..119
      assert.equal(resolveSwitchHazardPhase(hz, 0).phase, 'idle');
      assert.equal(resolveSwitchHazardPhase(hz, 59).phase, 'idle');
      assert.equal(resolveSwitchHazardPhase(hz, 60).phase, 'telegraph');
      assert.equal(resolveSwitchHazardPhase(hz, 89).phase, 'telegraph');
      assert.equal(resolveSwitchHazardPhase(hz, 90).phase, 'active');
      assert.equal(resolveSwitchHazardPhase(hz, 119).phase, 'active');
      assert.equal(resolveSwitchHazardPhase(hz, 120).phase, 'idle');

      // Direct resetSwitchSequenceProgress zeroes progress cleanly
      const spec = makeSampleSwitchSpec();
      const rt = attemptSwitchSequenceNode(
        createActiveSwitchSequence('m21_blind_spot', 'step_breakers', spec),
        spec,
        'sw_1'
      ).nextRuntime;
      const cleared = resetSwitchSequenceProgress(rt, { errorFlashFrames: 30 });
      assert.deepEqual(cleared.completedNodeIds, []);
      assert.equal(cleared.errorFlashFrames, 30);
    });
  });

  // ---------------------------------------------------------------------------
  // 4–8. Engine Integration, Priority, Retry, Abort, Completion & Non-Persistence
  // ---------------------------------------------------------------------------
  describe('Engine switch-sequence lifecycle, interaction isolation & non-persistence', () => {
    it('4. blocks step completion while sequence is incomplete, isolates E interaction from unrelated targets, and completes cleanly on 1 -> 2 -> 3', () => {
      const storage = installMockLocalStorage();
      try {
        const mission = makeSyntheticSwitchMission();
        withTemporaryMissionOverride(mission, () => {
          const state = createExplorationState('greens_living_room');
          assert.equal(
            beginStoryMission(state, mission.id, { immediate: true }),
            true
          );
          drainActiveScene(state);

          assert.ok(state.story.activeSwitchSequence);
          assert.equal(state.story.activeSwitchSequence?.completedNodeIds.length, 0);

          // Standing directly on the step's primary (x=780, y=0) while sequence is incomplete must NOT complete the step!
          state.player.x = 780;
          state.player.y = 0;
          stepExploration(state, makeIdleInput());
          assert.equal(findNearestStoryWaypoint(state), null);
          assert.equal(triggerNearbyStoryObjective(state), false);
          assert.equal(state.story.activeScene, null);

          // Standing on Switch 1 (x=340) gives switch exclusive priority (no unrelated NPC/interactable triggered simultaneously)
          state.player.x = 340;
          state.player.y = 0;
          stepExploration(state, makeIdleInput());
          assert.equal(state.story.nearbyStoryWaypointId, 'sw_node:sw_1');
          assert.equal(state.nearbyNpcId, null);
          assert.equal(state.nearbyInteractableId, null);
          assert.equal(state.nearbySetPieceId, null);

          assert.equal(triggerActiveInteraction(state), true);
          assert.deepEqual(state.story.activeSwitchSequence?.completedNodeIds, ['sw_1']);
          assert.equal(state.activeDialogue, null);
          assert.equal(state.story.activeScene, null);

          // HUD snapshot exposes compact breaker progress indicator
          const hudMid = buildExplorationHudSnapshot(state);
          assert.deepEqual(hudMid.story.activeSwitchSequence, {
            sequenceId: 'test_rooftop_breakers',
            label: 'Rooftop Breakers',
            completedCount: 1,
            totalCount: 3,
            errorFlashing: false,
          });

          // Out-of-order press on Switch 3 resets back to 0/3 with error flash
          state.player.x = 900;
          stepExploration(state, makeIdleInput());
          assert.equal(triggerActiveInteraction(state), true);
          assert.deepEqual(state.story.activeSwitchSequence?.completedNodeIds, []);
          assert.ok((state.story.activeSwitchSequence?.errorFlashFrames ?? 0) > 0);
          assert.equal(buildExplorationHudSnapshot(state).story.activeSwitchSequence?.errorFlashing, true);

          // Complete cleanly: 1 -> 2 -> 3
          state.player.x = 340;
          stepExploration(state, makeIdleInput());
          assert.equal(triggerActiveInteraction(state), true);

          state.player.x = 620;
          stepExploration(state, makeIdleInput());
          assert.equal(triggerActiveInteraction(state), true);

          state.player.x = 900;
          stepExploration(state, makeIdleInput());
          assert.equal(triggerActiveInteraction(state), true);

          // Completing switch #3 launches the step scene and clears activeSwitchSequence
          const launchedScene = state.story.activeScene as {
            scene: StorySceneDefinition;
          } | null;
          assert.ok(launchedScene);
          assert.equal(launchedScene.scene.id, 'sw_step_1_done');
          assert.equal(state.story.activeSwitchSequence, null);

          // 7. Draining step scene completes the mission with activeSwitchSequence still clean
          drainActiveScene(state);
          assert.ok(state.story.completedMissionIds.includes(mission.id));
          assert.equal(state.story.activeSwitchSequence, null);
        });
      } finally {
        storage.restore();
      }
    });

    it('5 & 6. resets switch sequence on retry and cleans it up completely on abort', () => {
      const storage = installMockLocalStorage();
      try {
        const mission = makeSyntheticSwitchMission();
        withTemporaryMissionOverride(mission, () => {
          const state = createExplorationState('greens_living_room');
          assert.equal(
            beginStoryMission(state, mission.id, { immediate: true }),
            true
          );
          drainActiveScene(state);

          // Activate switches 1 and 2
          assert.equal(triggerStorySwitchNode(state, 'sw_1'), true);
          assert.equal(triggerStorySwitchNode(state, 'sw_2'), true);
          assert.deepEqual(state.story.activeSwitchSequence?.completedNodeIds, [
            'sw_1',
            'sw_2',
          ]);

          // 5. Retry resets switch sequence progress cleanly to 0/3
          assert.equal(retryActiveMissionStep(state), true);
          assert.ok(state.story.activeSwitchSequence);
          assert.deepEqual(state.story.activeSwitchSequence?.completedNodeIds, []);
          assert.equal(state.story.activeSwitchSequence?.errorFlashFrames, 0);

          // Activate switch 1 again, then 6. Abort cleans up runtime state completely
          assert.equal(triggerStorySwitchNode(state, 'sw_1'), true);
          assert.deepEqual(state.story.activeSwitchSequence?.completedNodeIds, ['sw_1']);
          abortActiveStoryMission(state);
          assert.equal(state.story.activeSwitchSequence, null);
          assert.equal(state.story.activeMissionId, null);
        });
      } finally {
        storage.restore();
      }
    });

    it('applies physical electrical hazard knockback, brief stun and 0/3 breaker reset without failing the mission', () => {
      const storage = installMockLocalStorage();
      try {
        const mission = makeSyntheticSwitchMission(true);
        withTemporaryMissionOverride(mission, () => {
          const state = createExplorationState('greens_living_room');
          assert.equal(
            beginStoryMission(state, mission.id, { immediate: true }),
            true
          );
          drainActiveScene(state);

          // Activate switch #1 first
          assert.equal(triggerStorySwitchNode(state, 'sw_1'), true);
          assert.deepEqual(state.story.activeSwitchSequence?.completedNodeIds, ['sw_1']);

          // Position player inside the conduit hazard right as its active window begins (frame 90)
          state.player.x = 485;
          state.player.y = 0;
          state.story.activeSwitchSequence!.elapsedFrames = 89;

          stepExploration(state, makeIdleInput());

          // Knockback + brief stun + reset to 0/3 + clear toast, WITHOUT failing mission
          assert.ok(Math.abs(state.player.vx) > 0, 'Expected physical knockback velocity');
          assert.ok(state.player.vy < 0, 'Expected upward physical recoil hop');
          assert.ok((state.story.activeSwitchSequence?.hazardStunFrames ?? 0) > 0);
          assert.deepEqual(state.story.activeSwitchSequence?.completedNodeIds, []);
          assert.ok((state.story.activeSwitchSequence?.errorFlashFrames ?? 0) > 0);
          assert.equal(state.story.missionFailure, null);
          assert.equal(state.story.activeMissionId, mission.id);
          assert.match(state.story.storyToast?.title ?? '', /Breakers Reset \(0\/3\)/);
        });
      } finally {
        storage.restore();
      }
    });

    it('8. never persists activeSwitchSequence into StorySaveData or ExplorationSaveData', () => {
      const storage = installMockLocalStorage();
      try {
        const mission = makeSyntheticSwitchMission();
        withTemporaryMissionOverride(mission, () => {
          const state = createExplorationState('greens_living_room');
          beginStoryMission(state, mission.id, { immediate: true });
          drainActiveScene(state);
          assert.equal(triggerStorySwitchNode(state, 'sw_1'), true);
          assert.equal(triggerStorySwitchNode(state, 'sw_2'), true);

          const rawStory = storage.store.get(SPECTRUM_LEAK_SAVE_KEY);
          assert.ok(rawStory, 'Story save should exist');
          assert.equal(rawStory.includes('activeSwitchSequence'), false);
          assert.equal(rawStory.includes('test_rooftop_breakers'), false);

          const rawExp = storage.store.get('colours_exploration_progress_v1') ?? '';
          assert.equal(rawExp.includes('activeSwitchSequence'), false);
          assert.equal(rawExp.includes('test_rooftop_breakers'), false);

          // Sanitizer also guarantees runtime fields are never kept in StorySaveData
          const sanitized = sanitizeStorySaveData({
            ...loadStoryProgress(),
            storyFlags: {
              kept_flag: true,
              activeSwitchSequence: { bad: true } as unknown as string,
            },
          });
          assert.equal(sanitized.storyFlags.kept_flag, true);
          assert.equal('activeSwitchSequence' in sanitized, false);
          assert.equal('activeSwitchSequence' in sanitized.storyFlags, false);
        });
      } finally {
        storage.restore();
      }
    });
  });

  // ---------------------------------------------------------------------------
  // 9. Optional World-Marker Eligibility
  // ---------------------------------------------------------------------------
  describe('Optional world-marker eligibility', () => {
    it('9. renders only eligible, active, in-area optional objectives and encounters and excludes completed, failed, or flag-gated items', () => {
      const step: StoryMissionStep = {
        id: 'opt_marker_step',
        areaId: 'greens_living_room',
        x: 500,
        y: 0,
        range: 100,
        markerLabel: 'Primary',
        objectiveText: 'Primary step',
        promptText: 'Primary',
        accentColor: '#9333EA',
        scene: makeScene('opt_s', 'Scene', [makeBeat('blue', 'Hi.')], ['blue']),
        optionalObjectives: [
          {
            id: 'opt_visible',
            label: 'Visible Clue',
            areaId: 'greens_living_room',
            x: 320,
            y: 0,
            range: 90,
            markerLabel: 'Clue',
            promptText: 'Inspect Clue',
          },
          {
            id: 'opt_completed',
            label: 'Already Done Clue',
            areaId: 'greens_living_room',
            x: 420,
            y: 0,
            range: 90,
            markerLabel: 'Done',
            promptText: 'Done',
          },
          {
            id: 'opt_wrong_area',
            label: 'Different Area Clue',
            areaId: 'town_centre',
            x: 600,
            y: 0,
            range: 90,
            markerLabel: 'Town Clue',
            promptText: 'Town Clue',
          },
          {
            id: 'opt_gated',
            label: 'Conditional Clue',
            areaId: 'greens_living_room',
            x: 720,
            y: 0,
            range: 90,
            markerLabel: 'Gated',
            promptText: 'Inspect Gated',
            requiredStoryFlag: { key: 'm13_house_stance', equals: 'house_united' },
          },
        ],
        optionalEncounters: [
          {
            id: 'enc_visible',
            label: 'Active Spar',
            areaId: 'greens_living_room',
            x: 840,
            y: 0,
            range: 90,
            markerLabel: 'Spar',
            promptText: 'Challenge',
            introScene: makeScene('enc_i', 'Spar', [makeBeat('red', 'Go.')], ['red']),
          },
          {
            id: 'enc_done',
            label: 'Won Spar',
            areaId: 'greens_living_room',
            x: 920,
            y: 0,
            range: 90,
            markerLabel: 'Won',
            promptText: 'Won',
            introScene: makeScene('enc_d', 'Won', [makeBeat('red', 'Done.')], ['red']),
          },
          {
            id: 'enc_failed',
            label: 'Missed Spar',
            areaId: 'greens_living_room',
            x: 1000,
            y: 0,
            range: 90,
            markerLabel: 'Missed',
            promptText: 'Missed',
            introScene: makeScene('enc_f', 'Missed', [makeBeat('red', 'Missed.')], ['red']),
          },
        ],
      };

      const baseRuntime = {
        storyFlags: { m13_house_stance: 'house_strained' as const },
        isReplayRun: false,
        transientReplayFlags: {},
        missionRuntimeFlags: {},
        completedOptionalObjectiveIds: ['opt_completed'],
        completedOptionalEncounterIds: ['enc_done'],
        failedOptionalEncounterIds: ['enc_failed'],
      };

      const markersStrained = getRenderableOptionalWorldMarkers(
        step,
        'greens_living_room',
        baseRuntime
      );
      assert.deepEqual(
        markersStrained.map((m) => m.id),
        ['opt_visible', 'enc_visible']
      );

      // When conditional flag matches, opt_gated becomes eligible
      const markersUnited = getRenderableOptionalWorldMarkers(
        step,
        'greens_living_room',
        {
          ...baseRuntime,
          storyFlags: { m13_house_stance: 'house_united' },
        }
      );
      assert.deepEqual(
        markersUnited.map((m) => m.id),
        ['opt_visible', 'opt_gated', 'enc_visible']
      );

      // In town_centre, only the town_centre optional marker appears
      const markersTown = getRenderableOptionalWorldMarkers(
        step,
        'town_centre',
        baseRuntime
      );
      assert.deepEqual(
        markersTown.map((m) => m.id),
        ['opt_wrong_area']
      );
    });
  });

  // ---------------------------------------------------------------------------
  // 10–12. Primary Waypoint Integrity, Dynamic Wording & Stage 4.1 Boundaries
  // ---------------------------------------------------------------------------
  describe('Primary waypoint integrity, dynamic counts & Stage 4.1 scope boundaries', () => {
    it('10. keeps existing primary mission waypoint behaviour intact for standard missions', () => {
      const storage = installMockLocalStorage();
      try {
        const m1 = ALL_STORY_MISSIONS.find((m) => m.id === 'm1_rent_day_static_shock')!;
        const step0 = m1.steps[0];
        const state = createExplorationState('greens_living_room');
        assert.equal(
          beginStoryMission(state, 'm1_rent_day_static_shock', { immediate: true }),
          true
        );
        skipActiveStoryScene(state);
        assert.equal(state.story.activeSwitchSequence, null);

        // Move into M1 Step 0's area (greens_front_yard) with the saved active mission
        const yardState = createExplorationState(step0.areaId);
        yardState.player.avatarId = m1.leadFighterId;
        yardState.player.x = step0.x;
        yardState.player.y = step0.y;
        stepExploration(yardState, makeIdleInput());

        const wp = findNearestStoryWaypoint(yardState);
        assert.ok(wp);
        assert.equal(wp.stepId, step0.id);
        assert.equal(triggerNearbyStoryObjective(yardState), true);
        assert.equal(yardState.story.activeScene?.scene.id, step0.scene.id);
      } finally {
        storage.restore();
      }
    });

    it('11. uses dynamic campaign registry counts in Sandbox toast & HUD (zero hardcoded "all 18 missions")', () => {
      const storage = installMockLocalStorage();
      try {
        const state = createExplorationState('greens_living_room');
        setStorySandboxUnlockAll(state, true);
        const toastSubtitle = state.story.storyToast?.subtitle ?? '';
        assert.ok(
          toastSubtitle.includes(`${ALL_STORY_MISSIONS.length} playable missions`),
          `Expected dynamic playable count in toast, got: ${toastSubtitle}`
        );
        assert.ok(
          toastSubtitle.includes(`${TOTAL_CAMPAIGN_MISSIONS} registered`),
          `Expected dynamic total count in toast, got: ${toastSubtitle}`
        );

        const engineSrc = fs.readFileSync(
          path.resolve(process.cwd(), 'src/exploration/engine.ts'),
          'utf8'
        );
        const hudSrc = fs.readFileSync(
          path.resolve(process.cwd(), 'src/components/ExplorationHUD.tsx'),
          'utf8'
        );
        assert.equal(engineSrc.includes('All 18 missions'), false);
        assert.equal(hudSrc.includes('all 18 missions'), false);
        assert.ok(
          engineSrc.includes("ACT IV COMPLETE · ACT V COMING NEXT"),
          'Expected guarded Act IV completion toast when Act V is not yet playable'
        );
      } finally {
        storage.restore();
      }
    });

    it('renders lineless breaker panels and optional world markers without dark strokes', () => {
      const storyRendererSrc = fs.readFileSync(
        path.resolve(process.cwd(), 'src/exploration/storyRenderer.ts'),
        'utf8'
      );
      const startIdx = storyRendererSrc.indexOf('function drawLinelessStoryTag');
      const endIdx = storyRendererSrc.indexOf('export function renderActiveStoryWaypoint');
      assert.ok(startIdx > 0 && endIdx > startIdx, 'Expected new lineless renderer block');
      const newRendererSlice = storyRendererSrc.slice(startIdx, endIdx);
      assert.equal(
        newRendererSlice.includes('.stroke('),
        false,
        'New Stage 4.1 breaker panels and optional markers must remain strictly lineless'
      );
      assert.equal(
        newRendererSlice.includes('.strokeRect('),
        false,
        'New Stage 4.1 breaker panels and optional markers must not call strokeRect'
      );
    });

    it('12. confirms full five-act campaign parity: ACT_4_MISSIONS holds M19–M24, ACT_5_MISSIONS holds M25–M30, and Sandbox launches all 30 missions', () => {
      const storage = installMockLocalStorage();
      try {
        assert.equal(ACT_4_MISSIONS.length, 6);
        assert.equal(ACT_5_MISSIONS.length, 6);
        assert.equal(ALL_STORY_MISSIONS.length, 30);
        assert.equal(TOTAL_CAMPAIGN_MISSIONS, 30);

        const state = createExplorationState('greens_living_room');
        // With Sandbox override ON, all Act V (M25–M30) missions are launchable
        setStorySandboxUnlockAll(state, true);
        const act5Ids = STORY_ACTS.find((a) => a.actNumber === 5)?.missionIds ?? [];
        assert.equal(act5Ids.length, 6);
        for (const id of act5Ids) {
          assert.equal(
            beginStoryMission(state, id, { immediate: true }),
            true,
            `Expected ${id} to launch under Sandbox in Stage 4.4`
          );
          abortActiveStoryMission(state);
        }
      } finally {
        storage.restore();
      }
    });
  });
});
