import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  abortActiveStoryMission,
  advanceStorySceneBeat,
  beginStoryMission,
  buildExplorationHudSnapshot,
  consumeRequestedStorySpar,
  createExplorationState,
  getRemoteOnlySceneActorIds,
  resolvePendingStorySpar,
  selectStoryBeatChoice,
  setStorySandboxUnlockAll,
  skipActiveStoryScene,
  stepExploration,
  triggerNearbyStoryObjective,
  triggerStorySwitchNode,
} from './engine';
import {
  ACT_5_MISSIONS,
  ALL_CAMPAIGN_MISSION_REGISTRY,
  ALL_STORY_MISSIONS,
  ALL_STORY_SIDE_MISSIONS,
  ALL_STORY_WORLD_STAGING,
  beat,
  buildStoryTitleCardSummary,
  getRenderableOptionalWorldMarkers,
  getStoryMissionById,
  isRemoteStoryBeat,
  loadStoryProgress,
  saveStoryProgress,
  SPECTRUM_LEAK_SAVE_KEY,
  STORY_SCENE_CONTINUITY_DIRECTIVES,
  TOTAL_CAMPAIGN_MISSIONS,
  UPCOMING_STORY_ROADMAP,
} from './story';
import { EXPLORATION_AREAS } from './areas';
import {
  ExplorationInputState,
  StoryCutsceneBeat,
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

function collectMissionScenes(missionId: StoryMissionId): StorySceneDefinition[] {
  const mission = getStoryMissionById(missionId);
  assert.ok(mission, `Expected playable mission ${missionId}`);
  const scenes: StorySceneDefinition[] = [mission.openingScene];
  for (const step of mission.steps) {
    if (step.scene) scenes.push(step.scene);
    if (step.postSparScene) scenes.push(step.postSparScene);
    for (const opt of step.optionalObjectives ?? []) {
      if (opt.scene) scenes.push(opt.scene);
    }
  }
  return scenes;
}

function collectBeatLines(b: StoryCutsceneBeat): string[] {
  const lines = [b.line];
  if (b.lineByFlag) {
    lines.push(...Object.values(b.lineByFlag.variants));
  }
  for (const choice of b.choices ?? []) {
    lines.push(choice.responseBeat.line);
    if (choice.responseBeat.lineByFlag) {
      lines.push(...Object.values(choice.responseBeat.lineByFlag.variants));
    }
    for (const follow of choice.followUpBeats ?? []) {
      lines.push(follow.line);
      if (follow.lineByFlag) {
        lines.push(...Object.values(follow.lineByFlag.variants));
      }
    }
  }
  return lines;
}

function seedCompletedThrough(lastMissionNumber: number, extraFlags?: Record<string, string>) {
  const ids = ALL_CAMPAIGN_MISSION_REGISTRY.filter(
    (entry) => entry.missionNumber <= lastMissionNumber
  ).map((entry) => entry.id);

  saveStoryProgress({
    version: 2,
    activeMissionId: null,
    activeStepIndex: 0,
    startedMissionIds: [...ids],
    completedMissionIds: [...ids],
    completedSideMissionIds: [],
    storyFlags: {
      m13_house_stance: 'house_united',
      ...(extraFlags ?? {}),
    },
  });
}

function warpPlayerTo(
  state: ReturnType<typeof createExplorationState>,
  areaId: ReturnType<typeof createExplorationState>['areaId'],
  x: number,
  y = 0
) {
  state.areaId = areaId;
  state.player.x = x;
  state.player.y = y;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.grounded = true;
}

describe('Update 2D.11 — Stage 4.4: Act V (M25–M30) & Remote/Intercom Cutscene Fix', () => {
  it('1. completes the 30/30 playable campaign registry with zero locked or upcoming missions', () => {
    const storage = installMockLocalStorage();
    try {
      assert.equal(TOTAL_CAMPAIGN_MISSIONS, 30);
      assert.equal(ACT_5_MISSIONS.length, 6);
      assert.deepEqual(
        ACT_5_MISSIONS.map((m) => m.id),
        [
          'm25_when_colours_fade',
          'm26_quiet_exit',
          'm27_blackout_sprint',
          'm28_unbonded',
          'm29_masterminds_echo',
          'm30_full_spectrum',
        ]
      );
      assert.equal(ALL_STORY_MISSIONS.length, 30);
      assert.equal(UPCOMING_STORY_ROADMAP.length, 0);

      for (const entry of ALL_CAMPAIGN_MISSION_REGISTRY) {
        assert.ok(entry.definition, `Registry entry ${entry.id} must have a playable definition`);
      }

      // Sandbox Unlock-All launches every single mission 1..30 cleanly
      const state = createExplorationState('greens_living_room');
      setStorySandboxUnlockAll(state, true);
      for (const act5Mission of ACT_5_MISSIONS) {
        assert.equal(
          beginStoryMission(state, act5Mission.id, { immediate: true }),
          true,
          `Sandbox must launch ${act5Mission.id}`
        );
        assert.equal(state.story.activeMissionId, act5Mission.id);
        abortActiveStoryMission(state);
      }

      const hudSource = fs.readFileSync(
        path.resolve(process.cwd(), 'src/components/ExplorationHUD.tsx'),
        'utf8'
      );
      assert.ok(
        hudSource.includes('ALL_STORY_MISSIONS.length') &&
          hudSource.includes('TOTAL_CAMPAIGN_MISSIONS')
      );
    } finally {
      storage.restore();
    }
  });

  it('2. enforces strict linear progression across M24 → M25 → M26 → M27 → M28 → M29 → M30', () => {
    const storage = installMockLocalStorage();
    try {
      const checks: Array<{
        completedThrough: number;
        expectedNext: StoryMissionId;
        blockedNext: StoryMissionId | null;
        expectedArea: string;
        expectedLead: string;
      }> = [
        {
          completedThrough: 24,
          expectedNext: 'm25_when_colours_fade',
          blockedNext: 'm26_quiet_exit',
          expectedArea: 'greens_living_room',
          expectedLead: 'green',
        },
        {
          completedThrough: 25,
          expectedNext: 'm26_quiet_exit',
          blockedNext: 'm27_blackout_sprint',
          expectedArea: 'school_grounds',
          expectedLead: 'blue',
        },
        {
          completedThrough: 26,
          expectedNext: 'm27_blackout_sprint',
          blockedNext: 'm28_unbonded',
          expectedArea: 'forest_deep_woods',
          expectedLead: 'orange',
        },
        {
          completedThrough: 27,
          expectedNext: 'm28_unbonded',
          blockedNext: 'm29_masterminds_echo',
          expectedArea: 'downtown_civic_boulevard',
          expectedLead: 'black',
        },
        {
          completedThrough: 28,
          expectedNext: 'm29_masterminds_echo',
          blockedNext: 'm30_full_spectrum',
          expectedArea: 'turquoises_lab',
          expectedLead: 'blue',
        },
        {
          completedThrough: 29,
          expectedNext: 'm30_full_spectrum',
          blockedNext: null,
          expectedArea: 'town_centre',
          expectedLead: 'green',
        },
      ];

      for (const c of checks) {
        seedCompletedThrough(c.completedThrough);
        const state = createExplorationState('greens_living_room');
        if (c.blockedNext) {
          assert.equal(
            beginStoryMission(state, c.blockedNext, { immediate: true }),
            false,
            `${c.blockedNext} must remain locked after M${c.completedThrough}`
          );
        }
        assert.equal(
          beginStoryMission(state, c.expectedNext, { immediate: true }),
          true,
          `${c.expectedNext} must unlock after M${c.completedThrough}`
        );
        assert.equal(state.story.activeMissionId, c.expectedNext);
        assert.equal(state.areaId, c.expectedArea);
        assert.equal(state.player.avatarId, c.expectedLead);
        abortActiveStoryMission(state);
      }
    } finally {
      storage.restore();
    }
  });

  it('3. enforces canon, British English, <=128-char lines, /30 labels, choice tags, staging, and lineless rendering across M25–M30', () => {
    const usSpellingRegex =
      /\b(organizes|realizes|practicing|stabilize|stabilized|pressurized|labeled|tires|meters|honor|curb|donut|fiber|center)\b/i;
    const placeholderRegex = /\b(TODO|TBD|PLACEHOLDER|LOREM IPSUM)\b/i;
    const blueMisgenderRegex = /\bblue\b[^.?!]{0,45}\b(she|her|hers|herself)\b/i;
    const cyanCoachRegex = /\bcyan\b[^.?!]{0,45}\b(coach|instructor|teacher|staff)\b/i;
    const orangeSuperpowerRegex =
      /\borange\b[^.?!]{0,50}\b(shockproof|immune to electricity|superpower|energy blast)\b/i;

    const act5Source = fs.readFileSync(
      path.resolve(process.cwd(), 'src/exploration/story/acts/act5.ts'),
      'utf8'
    );
    assert.equal(/\.\s*stroke(Rect)?\s*\(/.test(act5Source), false, 'act5.ts must stay strictly lineless');

    for (const mission of ACT_5_MISSIONS) {
      assert.equal(mission.act, 5);
      assert.equal(mission.totalCampaignMissions, 30);
      assert.ok(EXPLORATION_AREAS[mission.startAreaId], `Invalid startAreaId on ${mission.id}`);
      assert.ok(ALL_STORY_WORLD_STAGING[mission.id], `Missing world staging for ${mission.id}`);
      assert.ok(mission.steps.length >= 2, `${mission.id} must have >= 2 steps`);

      for (const step of mission.steps) {
        assert.ok(EXPLORATION_AREAS[step.areaId], `Invalid step area ${step.areaId} on ${step.id}`);
        if (step.triggersSpar) {
          assert.notEqual(
            step.triggersSpar.opponentId as string,
            'grey',
            'Grey must never be a playable fighter spar opponent'
          );
        }
        for (const opt of step.optionalObjectives ?? []) {
          assert.ok(EXPLORATION_AREAS[opt.areaId], `Invalid optional area ${opt.areaId} on ${opt.id}`);
        }
      }

      const scenes = collectMissionScenes(mission.id);
      for (const scene of scenes) {
        assert.ok(
          scene.episodeLabel.includes('/30') || scene.episodeLabel.includes('OPTIONAL'),
          `${scene.id} episodeLabel must reference /30 or OPTIONAL: ${scene.episodeLabel}`
        );

        for (const b of scene.beats) {
          const allLines = collectBeatLines(b);
          for (const line of allLines) {
            assert.ok(
              line.length <= 128,
              `${scene.id} line exceeds 128 chars (${line.length}): ${line}`
            );
            assert.equal(usSpellingRegex.test(line), false, `US spelling in ${scene.id}: ${line}`);
            assert.equal(placeholderRegex.test(line), false, `Placeholder text in ${scene.id}: ${line}`);
            assert.equal(blueMisgenderRegex.test(line), false, `Blue misgendered in ${scene.id}: ${line}`);
            assert.equal(cyanCoachRegex.test(line), false, `Cyan mis-roled in ${scene.id}: ${line}`);
            assert.equal(
              orangeSuperpowerRegex.test(line),
              false,
              `Orange canon violation in ${scene.id}: ${line}`
            );
          }

          if (b.choices) {
            assert.ok(b.choices.length >= 2, `${scene.id} choice must have >= 2 options`);
            for (const ch of b.choices) {
              assert.ok(
                typeof ch.choiceOutcomeTag === 'string' && ch.choiceOutcomeTag.trim().length > 0,
                `Choice ${ch.id} in ${scene.id} must have a non-empty choiceOutcomeTag`
              );
            }
          }
        }
      }
    }
  });

  it('4. delivers conditional flag-reactive dialogue across M25–M30 with safe fallbacks', () => {
    const storage = installMockLocalStorage();
    try {
      // M25 reacts to M24 stance (beat 1)
      seedCompletedThrough(24, { m24_climax_stance: 'solo_seizure' });
      const s25 = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s25, 'm25_when_colours_fade', { immediate: true }), true);
      advanceStorySceneBeat(s25);
      const b25 = buildExplorationHudSnapshot(s25).story.activeScene?.beat;
      assert.ok(b25?.line.includes('seize Civic Square alone'));
      abortActiveStoryMission(s25);

      // M26 reacts to M25 morale call (beat 0)
      seedCompletedThrough(25, { m25_morale_call: 'white_blueprint' });
      const s26 = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s26, 'm26_quiet_exit', { immediate: true }), true);
      const b26 = buildExplorationHudSnapshot(s26).story.activeScene?.beat;
      assert.ok(b26?.line.includes("White's map"));
      abortActiveStoryMission(s26);

      // M27 reacts to M26 school call (beat 1)
      seedCompletedThrough(26, { m26_school_call: 'pa_overloaded' });
      const s27 = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s27, 'm27_blackout_sprint', { immediate: true }), true);
      advanceStorySceneBeat(s27);
      const b27 = buildExplorationHudSnapshot(s27).story.activeScene?.beat;
      assert.ok(b27?.line.includes('PA surge blinded'));
      abortActiveStoryMission(s27);

      // M28 reacts to M27 forest cut (beat 0)
      seedCompletedThrough(27, { m27_forest_cut: 'feedback_ping' });
      const s28 = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s28, 'm28_unbonded', { immediate: true }), true);
      const b28 = buildExplorationHudSnapshot(s28).story.activeScene?.beat;
      assert.ok(b28?.line.includes('signal ping'));
      abortActiveStoryMission(s28);

      // M29 reacts to M28 black move (beat 0)
      seedCompletedThrough(28, { m28_black_move: 'team_synced' });
      const s29 = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s29, 'm29_masterminds_echo', { immediate: true }), true);
      const b29 = buildExplorationHudSnapshot(s29).story.activeScene?.beat;
      assert.ok(b29?.line.includes("Black's sync ping"));
      abortActiveStoryMission(s29);

      // M30 reacts to M29 echo choice (beat 0), and falls back safely when unset
      seedCompletedThrough(29, { m29_echo_choice: 'rapid_purge' });
      const s30 = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s30, 'm30_full_spectrum', { immediate: true }), true);
      const b30 = buildExplorationHudSnapshot(s30).story.activeScene?.beat;
      assert.ok(b30?.line.includes('rapid-purge key'));
      abortActiveStoryMission(s30);

      seedCompletedThrough(29);
      const s30Fallback = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s30Fallback, 'm30_full_spectrum', { immediate: true }), true);
      const b30Fallback = buildExplorationHudSnapshot(s30Fallback).story.activeScene?.beat;
      assert.ok(b30Fallback?.line.includes('all six of us'));
    } finally {
      storage.restore();
    }
  });

  it('5. exposes optional world markers across M25–M30 and keeps optional flags strictly mission-local', () => {
    const storage = installMockLocalStorage();
    try {
      seedCompletedThrough(24);
      const state = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(state, 'm25_when_colours_fade', { immediate: true }), true);
      skipActiveStoryScene(state);

      const m25Step = getStoryMissionById('m25_when_colours_fade')!.steps[0];
      const markers = getRenderableOptionalWorldMarkers(
        m25Step,
        'greens_living_room',
        state.story
      );
      assert.equal(markers.length, 1);
      assert.equal(markers[0].id, 'm25_opt_living_room_radio');

      warpPlayerTo(state, 'greens_living_room', 960, 0);
      assert.equal(triggerNearbyStoryObjective(state), true);
      assert.equal(state.story.activeScene?.phase, 'optional_objective');
      skipActiveStoryScene(state);

      assert.equal(state.story.missionRuntimeFlags.m25_checked_house_radio, true);
      assert.equal(state.story.storyFlags.m25_checked_house_radio, undefined);
      const raw = storage.store.get(SPECTRUM_LEAK_SAVE_KEY) ?? '';
      assert.equal(raw.includes('m25_checked_house_radio'), false);
    } finally {
      storage.restore();
    }
  });

  it('6. runs M27 live woodland breaker sequence (1→2→3) and resets progress on electrical surge hit without failing the mission', () => {
    const storage = installMockLocalStorage();
    try {
      seedCompletedThrough(26);
      const state = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(state, 'm27_blackout_sprint', { immediate: true }), true);
      skipActiveStoryScene(state);

      assert.ok(state.story.activeSwitchSequence);
      assert.equal(state.story.activeSwitchSequence.sequenceId, 'm27_forest_backup_breakers');
      assert.equal(state.story.activeSwitchSequence.completedNodeIds.length, 0);

      // Wrong order (2 before 1) stays at 0/3
      assert.equal(triggerStorySwitchNode(state, 'm27_sw_2'), true);
      assert.equal(state.story.activeSwitchSequence.completedNodeIds.length, 0);

      // Pull 1 then 2 -> 2/3 progress
      assert.equal(triggerStorySwitchNode(state, 'm27_sw_1'), true);
      assert.equal(triggerStorySwitchNode(state, 'm27_sw_2'), true);
      assert.equal(state.story.activeSwitchSequence.completedNodeIds.length, 2);

      // Advance sequence clock until m27_hz_1 (period=180, telegraph=50, active=42, offset=0) is ACTIVE
      state.story.activeSwitchSequence.elapsedFrames = 145;
      state.story.activeSwitchSequence.hazardCooldownFrames = {};
      warpPlayerTo(state, 'forest_deep_woods', 1620, 40);
      stepExploration(state, makeIdleInput());

      // Orange is physically vulnerable: knockback + stun + breaker reset to 0/3, NOT mission failure
      assert.equal(state.story.missionFailure, null);
      assert.equal(state.story.activeMissionId, 'm27_blackout_sprint');
      assert.equal(state.story.activeSwitchSequence?.completedNodeIds.length, 0);
      assert.ok((state.story.activeSwitchSequence?.hazardStunFrames ?? 0) > 0);
      assert.ok(Math.abs(state.player.vx) > 0 || state.player.vy < 0);

      // Clear stun and complete 1 -> 2 -> 3 cleanly
      if (state.story.activeSwitchSequence) {
        state.story.activeSwitchSequence.hazardStunFrames = 0;
        state.story.activeSwitchSequence.hazardCooldownFrames = {};
      }
      warpPlayerTo(state, 'forest_deep_woods', 1120, 0);
      assert.equal(triggerStorySwitchNode(state, 'm27_sw_1'), true);
      warpPlayerTo(state, 'forest_deep_woods', 2140, -28);
      assert.equal(triggerStorySwitchNode(state, 'm27_sw_2'), true);
      warpPlayerTo(state, 'forest_deep_woods', 2580, -28);
      assert.equal(triggerStorySwitchNode(state, 'm27_sw_3'), true);

      assert.equal(state.story.activeScene?.scene.id, 'm27_step1_backup_cut');
    } finally {
      storage.restore();
    }
  });

  it('7. plays M25 → M30 end-to-end including M30 Boss Duel, epilogue, act5Completed, and 30/30 campaign completion', () => {
    const storage = installMockLocalStorage();
    try {
      seedCompletedThrough(24, { m24_climax_stance: 'reluctant_warning' });
      const state = createExplorationState('greens_living_room');

      // --- M25 (Non-combat Front Yard truce) ---
      assert.equal(beginStoryMission(state, 'm25_when_colours_fade', { immediate: true }), true);
      skipActiveStoryScene(state);
      warpPlayerTo(state, 'greens_basement', 680, 0);
      assert.equal(triggerNearbyStoryObjective(state), true);
      advanceStorySceneBeat(state); // beat 1 (radio)
      advanceStorySceneBeat(state); // beat 2 (choice)
      assert.equal(selectStoryBeatChoice(state, 'm25_choice_rally_house'), true);
      skipActiveStoryScene(state);
      warpPlayerTo(state, 'greens_front_yard', 1120, 0);
      assert.equal(triggerNearbyStoryObjective(state), true);
      skipActiveStoryScene(state);
      assert.equal(consumeRequestedStorySpar(state), null);
      assert.ok(state.story.completedMissionIds.includes('m25_when_colours_fade'));

      // --- M26 ---
      assert.equal(beginStoryMission(state, 'm26_quiet_exit', { immediate: true }), true);
      skipActiveStoryScene(state);
      warpPlayerTo(state, 'school_hallway', 1620, 0);
      assert.equal(triggerNearbyStoryObjective(state), true);
      advanceStorySceneBeat(state);
      assert.equal(selectStoryBeatChoice(state, 'm26_choice_guide_students'), true);
      skipActiveStoryScene(state);
      warpPlayerTo(state, 'school_grounds', 2420, 0);
      assert.equal(triggerNearbyStoryObjective(state), true);
      skipActiveStoryScene(state);
      const spar26 = consumeRequestedStorySpar(state);
      assert.equal(spar26?.spec.opponentId, 'red');
      resolvePendingStorySpar(state, true);
      skipActiveStoryScene(state);
      assert.ok(state.story.completedMissionIds.includes('m26_quiet_exit'));

      // --- M27 (Non-combat breaker sprint + Hollow Grotto check-in) ---
      assert.equal(beginStoryMission(state, 'm27_blackout_sprint', { immediate: true }), true);
      skipActiveStoryScene(state);
      assert.equal(triggerStorySwitchNode(state, 'm27_sw_1'), true);
      assert.equal(triggerStorySwitchNode(state, 'm27_sw_2'), true);
      assert.equal(triggerStorySwitchNode(state, 'm27_sw_3'), true);
      advanceStorySceneBeat(state);
      advanceStorySceneBeat(state);
      assert.equal(selectStoryBeatChoice(state, 'm27_choice_seal_manifold'), true);
      skipActiveStoryScene(state);
      warpPlayerTo(state, 'forest_hollow_grotto', 1240, -16);
      assert.equal(triggerNearbyStoryObjective(state), true);
      skipActiveStoryScene(state);
      assert.equal(consumeRequestedStorySpar(state), null);
      assert.ok(state.story.completedMissionIds.includes('m27_blackout_sprint'));

      // --- M28 ---
      assert.equal(beginStoryMission(state, 'm28_unbonded', { immediate: true }), true);
      skipActiveStoryScene(state);
      warpPlayerTo(state, 'downtown_civic_boulevard', 2630, -60);
      assert.equal(triggerNearbyStoryObjective(state), true);
      advanceStorySceneBeat(state);
      assert.equal(selectStoryBeatChoice(state, 'm28_choice_sync_team'), true);
      skipActiveStoryScene(state);
      warpPlayerTo(state, 'town_hall', 1180, 0);
      assert.equal(triggerNearbyStoryObjective(state), true);
      skipActiveStoryScene(state);
      const spar28 = consumeRequestedStorySpar(state);
      assert.equal(spar28?.spec.opponentId, 'white');
      resolvePendingStorySpar(state, true);
      skipActiveStoryScene(state);
      assert.ok(state.story.completedMissionIds.includes('m28_unbonded'));

      // --- M29 (Non-combat Reset Key build + shield-ring test) ---
      assert.equal(beginStoryMission(state, 'm29_masterminds_echo', { immediate: true }), true);
      skipActiveStoryScene(state);
      warpPlayerTo(state, 'turquoises_lab', 1620, 0);
      assert.equal(triggerNearbyStoryObjective(state), true);
      advanceStorySceneBeat(state);
      advanceStorySceneBeat(state);
      assert.equal(selectStoryBeatChoice(state, 'm29_choice_broadcast_truth'), true);
      skipActiveStoryScene(state);
      warpPlayerTo(state, 'town_centre', 2420, 0);
      assert.equal(triggerNearbyStoryObjective(state), true);
      skipActiveStoryScene(state);
      assert.equal(consumeRequestedStorySpar(state), null);
      assert.ok(state.story.completedMissionIds.includes('m29_masterminds_echo'));

      // --- M30 (Campaign Finale) ---
      assert.equal(beginStoryMission(state, 'm30_full_spectrum', { immediate: true }), true);
      skipActiveStoryScene(state);
      warpPlayerTo(state, 'town_centre', 3420, 0);
      assert.equal(triggerNearbyStoryObjective(state), true);
      advanceStorySceneBeat(state);
      advanceStorySceneBeat(state);
      assert.equal(selectStoryBeatChoice(state, 'm30_choice_stand_together'), true);
      skipActiveStoryScene(state);

      const spar30 = consumeRequestedStorySpar(state);
      assert.ok(spar30, 'M30 Step 1 must launch final Boss Duel');
      assert.equal(spar30.spec.opponentId, 'white');
      assert.equal(spar30.spec.isBoss, true);
      assert.equal(spar30.spec.bossPhase2Enabled, true);
      assert.equal(spar30.spec.bossTitle, 'WHITE · FULL-SPECTRUM RECKONING');
      resolvePendingStorySpar(state, true);
      skipActiveStoryScene(state);

      // Step 2: True Colours Epilogue in Green's Living Room
      warpPlayerTo(state, 'greens_living_room', 680, 0);
      assert.equal(triggerNearbyStoryObjective(state), true);
      assert.equal(state.story.activeScene?.scene.id, 'm30_epilogue_scene');
      skipActiveStoryScene(state);

      // Full 30/30 campaign completion checks
      assert.equal(state.story.completedMissionIds.length, 30);
      assert.equal(state.story.act5Completed, true);
      assert.equal(state.story.activeMissionId, null);

      const persisted = loadStoryProgress();
      assert.equal(persisted.completedMissionIds.length, 30);
      assert.equal(persisted.act5Completed, true);
      assert.equal(persisted.storyFlags.m25_morale_call, 'house_rallied');
      assert.equal(persisted.storyFlags.m26_school_call, 'students_first');
      assert.equal(persisted.storyFlags.m27_forest_cut, 'clean_cutoff');
      assert.equal(persisted.storyFlags.m28_black_move, 'team_synced');
      assert.equal(persisted.storyFlags.m29_echo_choice, 'open_broadcast');
      assert.equal(persisted.storyFlags.m30_finale_vow, 'together');

      const summary = buildStoryTitleCardSummary(persisted);
      assert.equal(summary.act5Completed, true);
      assert.equal(summary.campaignCompleted, true);
      assert.equal(summary.completedCount, 30);
      assert.equal(summary.totalCampaignCount, 30);
    } finally {
      storage.restore();
    }
  });

  it('8. regression: remote/intercom-only speakers never spawn in cutscene actors or post-scene continuity across all 30 missions + side relays', () => {
    const storage = installMockLocalStorage();
    try {
      // 8a. Static & structural audit across every single campaign scene and side mission scene
      const allScenes: StorySceneDefinition[] = [
        ...ALL_STORY_MISSIONS.flatMap((m) => collectMissionScenes(m.id)),
        ...ALL_STORY_SIDE_MISSIONS.map((sm) => sm.scene),
      ];

      let remoteBeatCount = 0;
      for (const scene of allScenes) {
        const remoteOnlyIds = getRemoteOnlySceneActorIds(scene);
        for (const b of scene.beats) {
          if (isRemoteStoryBeat(b)) {
            remoteBeatCount++;
            assert.ok(
              b.delivery === 'radio' || b.delivery === 'intercom',
              `Remote beat in ${scene.id} must specify delivery: 'radio' | 'intercom'`
            );
          }
        }
        for (const remoteId of remoteOnlyIds) {
          assert.equal(
            scene.actors.some((a) => a.id === remoteId && !a.remote),
            false,
            `Remote-only speaker "${remoteId}" must not be listed as a physical actor in ${scene.id}`
          );
          const directives = STORY_SCENE_CONTINUITY_DIRECTIVES[scene.id] ?? [];
          assert.equal(
            directives.some((d) => d.id === remoteId),
            false,
            `Remote-only speaker "${remoteId}" must not appear in post-scene continuity directives for ${scene.id}`
          );
        }
      }
      assert.ok(remoteBeatCount >= 18, `Expected >= 18 audited remote/intercom beats, found ${remoteBeatCount}`);

      // 8b. Live runtime check on M25 opening (Turquoise on radio in Green's Living Room)
      seedCompletedThrough(24);
      const s25 = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s25, 'm25_when_colours_fade', { immediate: true }), true);
      assert.ok(s25.story.activeScene);
      assert.equal(
        s25.story.activeScene.actors.some((a) => a.id === 'turquoise'),
        false,
        'Turquoise (radio speaker) must not spawn physically in m25_opening'
      );
      advanceStorySceneBeat(s25); // beat 1 (White)
      advanceStorySceneBeat(s25); // beat 2 (Turquoise radio)
      const hudRadio = buildExplorationHudSnapshot(s25);
      assert.equal(hudRadio.story.activeScene?.beat.speakerId, 'turquoise');
      assert.equal(hudRadio.story.activeScene?.beat.isIntercom, true);
      assert.equal(hudRadio.story.activeScene?.beat.delivery, 'radio');
      assert.equal(hudRadio.story.activeScene?.beat.speakerName, 'Turquoise');
      assert.equal(hudRadio.story.activeScene?.beat.speakerName.includes('(Radio)'), false);
      skipActiveStoryScene(s25);
      assert.equal(
        s25.npcs.some((n) => n.id === 'turquoise'),
        false,
        'Turquoise must not linger as an NPC in greens_living_room after m25_opening'
      );
      assert.equal(s25.characterContinuity.turquoise, undefined);

      // 8c. Live runtime check on M29 Step 1 (Turquoise IS physically in her lab, Grey is intercom-only)
      seedCompletedThrough(28);
      const s29 = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s29, 'm29_masterminds_echo', { immediate: true }), true);
      assert.equal(
        s29.story.activeScene?.actors.some((a) => a.id === 'turquoise'),
        true,
        'Local speaker Turquoise must still render physically inside turquoises_lab'
      );
      const hudLocal = buildExplorationHudSnapshot(s29);
      assert.equal(hudLocal.story.activeScene?.beat.speakerId, 'turquoise');
      assert.equal(Boolean(hudLocal.story.activeScene?.beat.isIntercom), false);
      skipActiveStoryScene(s29);

      warpPlayerTo(s29, 'turquoises_lab', 1620, 0);
      assert.equal(triggerNearbyStoryObjective(s29), true);
      assert.equal(s29.story.activeScene?.scene.id, 'm29_step1_grey_echo');
      assert.equal(
        s29.story.activeScene?.actors.some((a) => a.id === 'grey'),
        false,
        'Grey (intercom speaker) must not spawn physically inside turquoises_lab'
      );
      assert.equal(
        s29.story.activeScene?.actors.some((a) => a.id === 'turquoise'),
        true,
        'Turquoise (on-location) must stay rendered inside turquoises_lab'
      );
      const hudIntercom = buildExplorationHudSnapshot(s29);
      assert.equal(hudIntercom.story.activeScene?.beat.speakerId, 'grey');
      assert.equal(hudIntercom.story.activeScene?.beat.isIntercom, true);
      assert.equal(hudIntercom.story.activeScene?.beat.delivery, 'intercom');
      skipActiveStoryScene(s29);
      assert.equal(s29.npcs.some((n) => n.id === 'grey'), false);
      assert.equal(s29.characterContinuity.grey, undefined);

      // 8d. Synthetic defense-in-depth test: even if a scene mistakenly lists a remote-only speaker
      // in scene.actors or tags remote: true, getRemoteOnlySceneActorIds filters them out cleanly.
      const syntheticScene: StorySceneDefinition = {
        id: 'synthetic_remote_guard_scene',
        episodeLabel: 'TEST · 1/30',
        sceneTitle: 'Synthetic Comms Guard',
        actors: [
          { id: 'green', offsetX: -90, facing: 1, mood: 'focused' },
          { id: 'turquoise', offsetX: 90, facing: -1, mood: 'focused' },
          { id: 'grey', offsetX: 160, facing: -1, mood: 'neutral', remote: true },
        ],
        beats: [
          beat('green', 'neutral', 'focused', 'Green stands alone.', 'Testing local speech.'),
          beat('turquoise', 'excited', 'focused', 'Radio crackles.', 'Testing remote radio speech.', {
            delivery: 'radio',
          }),
          beat('grey', 'smug', 'neutral', 'Intercom hums.', 'Testing explicit remote actor flag.', {
            delivery: 'intercom',
          }),
        ],
      };

      const filteredRemoteIds = getRemoteOnlySceneActorIds(syntheticScene);
      assert.equal(filteredRemoteIds.has('turquoise'), true);
      assert.equal(filteredRemoteIds.has('grey'), true);
      assert.equal(filteredRemoteIds.has('green'), false);
    } finally {
      storage.restore();
    }
  });
});
