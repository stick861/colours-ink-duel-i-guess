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
  resolvePendingStorySpar,
  selectStoryBeatChoice,
  setStorySandboxUnlockAll,
  skipActiveStoryScene,
  stepExploration,
  triggerNearbyStoryObjective,
} from './engine';
import {
  ACT_4_MISSIONS,
  ACT_5_MISSIONS,
  ALL_CAMPAIGN_MISSION_REGISTRY,
  ALL_STORY_MISSIONS,
  ALL_STORY_WORLD_STAGING,
  buildStoryTitleCardSummary,
  getRenderableOptionalWorldMarkers,
  getStoryMissionById,
  loadStoryProgress,
  saveStoryProgress,
  STORY_ACTS,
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

function collectBeatLines(beat: StoryCutsceneBeat): string[] {
  const lines = [beat.line];
  if (beat.lineByFlag) {
    lines.push(...Object.values(beat.lineByFlag.variants));
  }
  for (const choice of beat.choices ?? []) {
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

describe('Update 2D.11 — Stage 4.3: Act IV Second Half (M22–M24)', () => {
  it('1. registers all six Act IV missions (M19–M24) as playable while keeping Act V (M25–M30) locked and empty', () => {
    const storage = installMockLocalStorage();
    try {
      assert.equal(TOTAL_CAMPAIGN_MISSIONS, 30);
      assert.equal(ACT_4_MISSIONS.length, 6);
      assert.deepEqual(
        ACT_4_MISSIONS.map((m) => m.id),
        [
          'm19_quiet_hours',
          'm20_badge_and_interference',
          'm21_blind_spot',
          'm22_double_exposure',
          'm23_moss_and_static',
          'm24_hollow_signal',
        ]
      );
      assert.equal(ACT_5_MISSIONS.length, 6);
      assert.equal(ALL_STORY_MISSIONS.length, 30);
      assert.equal(UPCOMING_STORY_ROADMAP.length, 0);
      assert.deepEqual(
        UPCOMING_STORY_ROADMAP.map((r) => r.missionNumber),
        []
      );

      // With Sandbox Unlock-All enabled, Act V (M25–M30) missions are all launchable
      const state = createExplorationState('greens_living_room');
      setStorySandboxUnlockAll(state, true);
      const act5Ids = STORY_ACTS.find((a) => a.actNumber === 5)?.missionIds ?? [];
      assert.equal(act5Ids.length, 6);
      for (const id of act5Ids) {
        assert.equal(
          beginStoryMission(state, id, { immediate: true }),
          true,
          `${id} must launch under Sandbox in Stage 4.4`
        );
        abortActiveStoryMission(state);
      }
    } finally {
      storage.restore();
    }
  });

  it('2. enforces strict linear progression from M21 → M22 → M23 → M24 → M25', () => {
    const storage = installMockLocalStorage();
    try {
      // M21 completed -> M22 unlocked, M23 & M24 still locked
      seedCompletedThrough(21);
      const state21 = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(state21, 'm23_moss_and_static', { immediate: true }), false);
      assert.equal(beginStoryMission(state21, 'm24_hollow_signal', { immediate: true }), false);
      assert.equal(beginStoryMission(state21, 'm22_double_exposure', { immediate: true }), true);
      assert.equal(state21.story.activeMissionId, 'm22_double_exposure');
      assert.equal(state21.areaId, 'downtown_market_lane');
      assert.equal(state21.player.avatarId, 'black');
      abortActiveStoryMission(state21);

      // M22 completed -> M23 unlocked, M24 still locked
      seedCompletedThrough(22);
      const state22 = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(state22, 'm24_hollow_signal', { immediate: true }), false);
      assert.equal(beginStoryMission(state22, 'm23_moss_and_static', { immediate: true }), true);
      assert.equal(state22.story.activeMissionId, 'm23_moss_and_static');
      assert.equal(state22.areaId, 'forest_edge_trail');
      assert.equal(state22.player.avatarId, 'blue');
      abortActiveStoryMission(state22);

      // M23 completed -> M24 unlocked, M25 still locked
      seedCompletedThrough(23);
      const state23 = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(state23, 'm25_when_colours_fade', { immediate: true }), false);
      assert.equal(beginStoryMission(state23, 'm24_hollow_signal', { immediate: true }), true);
      assert.equal(state23.story.activeMissionId, 'm24_hollow_signal');
      assert.equal(state23.areaId, 'sandy_desert');
      assert.equal(state23.player.avatarId, 'white');
      abortActiveStoryMission(state23);

      // M24 completed -> M25 now unlocks cleanly while M26 remains locked
      seedCompletedThrough(24);
      const state24 = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(state24, 'm26_quiet_exit', { immediate: true }), false);
      assert.equal(beginStoryMission(state24, 'm25_when_colours_fade', { immediate: true }), true);
      assert.equal(state24.story.activeMissionId, 'm25_when_colours_fade');
    } finally {
      storage.restore();
    }
  });

  it('3. enforces canon, British English, <=128-char dialogue, /30 labels, choice tags, staging, and continuity across M22–M24', () => {
    const usSpellingRegex =
      /\b(organizes|realizes|practicing|stabilize|stabilized|pressurized|labeled|tires|meters|honor|curb|donut|fiber|center)\b/i;
    const placeholderRegex = /\b(TODO|TBD|PLACEHOLDER|LOREM IPSUM)\b/i;
    const blueMisgenderRegex = /\bblue\b[^.?!]{0,45}\b(she|her|hers|herself)\b/i;
    const cyanCoachRegex = /\bcyan\b[^.?!]{0,45}\b(coach|instructor|teacher|staff)\b/i;

    const secondHalf = ACT_4_MISSIONS.slice(3);
    assert.equal(secondHalf.length, 3);

    for (const mission of secondHalf) {
      assert.equal(mission.act, 4);
      assert.equal(mission.totalCampaignMissions, 30);
      assert.ok(EXPLORATION_AREAS[mission.startAreaId], `Invalid start area ${mission.startAreaId}`);
      assert.ok(ALL_STORY_WORLD_STAGING[mission.id], `Missing world staging for ${mission.id}`);

      for (const step of mission.steps) {
        assert.ok(EXPLORATION_AREAS[step.areaId], `Invalid step area ${step.areaId}`);
        if (step.triggersSpar) {
          assert.notEqual(
            step.triggersSpar.opponentId,
            'grey' as unknown,
            'Grey is a non-playable NPC villain and must never be a fighter spar opponent'
          );
        }
        for (const opt of step.optionalObjectives ?? []) {
          assert.ok(EXPLORATION_AREAS[opt.areaId], `Invalid optional area ${opt.areaId}`);
        }
      }

      const scenes = collectMissionScenes(mission.id);
      for (const scene of scenes) {
        assert.ok(
          scene.episodeLabel.includes('/30') || scene.episodeLabel.includes('OPTIONAL'),
          `${scene.id} episodeLabel must use /30 or OPTIONAL: ${scene.episodeLabel}`
        );
        assert.equal(scene.episodeLabel.includes('/18'), false);
        for (const beat of scene.beats) {
          for (const line of collectBeatLines(beat)) {
            assert.ok(
              line.length <= 128,
              `${scene.id} line exceeds 128 chars (${line.length}): ${line}`
            );
            assert.equal(usSpellingRegex.test(line), false, `US spelling in ${scene.id}: ${line}`);
            assert.equal(placeholderRegex.test(line), false, `Placeholder in ${scene.id}: ${line}`);
            assert.equal(blueMisgenderRegex.test(line), false, `Blue misgendered in ${scene.id}: ${line}`);
            assert.equal(cyanCoachRegex.test(line), false, `Cyan misdescribed as coach in ${scene.id}: ${line}`);
          }
          for (const choice of beat.choices ?? []) {
            assert.ok(
              choice.choiceOutcomeTag && choice.choiceOutcomeTag.trim().length > 0,
              `Choice ${choice.id} in ${scene.id} must have non-empty choiceOutcomeTag`
            );
          }
        }
      }
    }

    // M22–M24 post-scene continuity directives
    assert.ok(STORY_SCENE_CONTINUITY_DIRECTIVES.m22_opening?.length);
    assert.ok(STORY_SCENE_CONTINUITY_DIRECTIVES.m22_step1_market_exposal?.length);
    assert.ok(STORY_SCENE_CONTINUITY_DIRECTIVES.m22_post_spar?.length);
    assert.ok(STORY_SCENE_CONTINUITY_DIRECTIVES.m23_step1_creek_trace?.length);
    assert.ok(STORY_SCENE_CONTINUITY_DIRECTIVES.m23_step2_hollow_white_encounter?.length);
    assert.ok(STORY_SCENE_CONTINUITY_DIRECTIVES.m24_post_spar?.length);

    // Narrative canon checks across M22–M24
    const m22Text = collectMissionScenes('m22_double_exposure')
      .flatMap((s) => s.beats.flatMap((b) => collectBeatLines(b)))
      .join(' ');
    assert.ok(/Green broke the Core/i.test(m22Text), 'M22 must confirm Green broke the Prism Core');
    assert.ok(/blank|no powers/i.test(m22Text), 'M22 must preserve Orange having zero supernatural powers');

    const m23Text = collectMissionScenes('m23_moss_and_static')
      .flatMap((s) => s.beats.flatMap((b) => collectBeatLines(b)))
      .join(' ');
    assert.ok(/Civic Square/i.test(m23Text) && /backup/i.test(m23Text), 'M23 must establish Civic Square feeding the Forest backup relay');

    const m24Text = collectMissionScenes('m24_hollow_signal')
      .flatMap((s) => s.beats.flatMap((b) => collectBeatLines(b)))
      .join(' ');
    assert.ok(/T\.E\.A\./i.test(m24Text) && /inner circle/i.test(m24Text), 'M24 must accurately explain T.E.A. inner-circle exclusion');
    assert.ok(/Orange's blank/i.test(m24Text), 'M24 Dead Air aftermath must highlight Orange’s blank signature surviving the power blackout');
    assert.ok(/Stage Three:\s*Dead Air/i.test(m24Text), 'M24 climax must trigger Stage Three: Dead Air');
  });

  it('4. resolves conditional dialogue across M22, M23, and M24 from prior Act IV flags plus neutral fallbacks', () => {
    const storage = installMockLocalStorage();
    try {
      // M22 reacts to m21_rooftop_approach (beat 0)
      seedCompletedThrough(21, { m21_rooftop_approach: 'steady_footwork' });
      const s22Steady = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s22Steady, 'm22_double_exposure', { immediate: true }), true);
      const steadyLine = buildExplorationHudSnapshot(s22Steady).story.activeScene?.beat.line ?? '';
      assert.ok(steadyLine.includes('out-stepped Red'), `Unexpected steady M22 line: ${steadyLine}`);

      seedCompletedThrough(21, { m21_rooftop_approach: 'wild_bait' });
      const s22Wild = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s22Wild, 'm22_double_exposure', { immediate: true }), true);
      const wildLine = buildExplorationHudSnapshot(s22Wild).story.activeScene?.beat.line ?? '';
      assert.ok(wildLine.includes('baited Red off the roof'), `Unexpected wild M22 line: ${wildLine}`);

      seedCompletedThrough(21);
      const s22Fallback = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s22Fallback, 'm22_double_exposure', { immediate: true }), true);
      const m22Fallback = buildExplorationHudSnapshot(s22Fallback).story.activeScene?.beat.line ?? '';
      assert.ok(m22Fallback.includes('killed all three roof breakers by hand'), `Unexpected fallback M22 line: ${m22Fallback}`);

      // M23 reacts to m22_exposure_move
      seedCompletedThrough(22, { m22_exposure_move: 'secured_footage' });
      const s23Secured = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s23Secured, 'm23_moss_and_static', { immediate: true }), true);
      const securedLine = buildExplorationHudSnapshot(s23Secured).story.activeScene?.beat.line ?? '';
      assert.ok(securedLine.includes('clean footage checked out'), `Unexpected secured M23 line: ${securedLine}`);

      seedCompletedThrough(22, { m22_exposure_move: 'rattled_red' });
      const s23Rattled = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s23Rattled, 'm23_moss_and_static', { immediate: true }), true);
      const rattledLine = buildExplorationHudSnapshot(s23Rattled).story.activeScene?.beat.line ?? '';
      assert.ok(rattledLine.includes("Red's out of Grey's corner"), `Unexpected rattled M23 line: ${rattledLine}`);

      seedCompletedThrough(22);
      const s23Fallback = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s23Fallback, 'm23_moss_and_static', { immediate: true }), true);
      const m23Fallback = buildExplorationHudSnapshot(s23Fallback).story.activeScene?.beat.line ?? '';
      assert.ok(m23Fallback.includes('dead-air pulse beneath the moss'), `Unexpected fallback M23 line: ${m23Fallback}`);

      // M24 reacts to m23_forest_tactic
      seedCompletedThrough(23, { m23_forest_tactic: 'relay_mapped' });
      const s24Mapped = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s24Mapped, 'm24_hollow_signal', { immediate: true }), true);
      const mappedLine = buildExplorationHudSnapshot(s24Mapped).story.activeScene?.beat.line ?? '';
      assert.ok(mappedLine.includes("logged that Forest relay's signal"), `Unexpected mapped M24 line: ${mappedLine}`);

      seedCompletedThrough(23, { m23_forest_tactic: 'grotto_push' });
      const s24Push = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s24Push, 'm24_hollow_signal', { immediate: true }), true);
      const pushLine = buildExplorationHudSnapshot(s24Push).story.activeScene?.beat.line ?? '';
      assert.ok(pushLine.includes('fast in that cavern'), `Unexpected push M24 line: ${pushLine}`);

      seedCompletedThrough(23);
      const s24Fallback = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(s24Fallback, 'm24_hollow_signal', { immediate: true }), true);
      const m24Fallback = buildExplorationHudSnapshot(s24Fallback).story.activeScene?.beat.line ?? '';
      assert.ok(m24Fallback.includes('cleared out every backup ledger'), `Unexpected fallback M24 line: ${m24Fallback}`);
    } finally {
      storage.restore();
    }
  });

  it('5. renders and completes M22/M23/M24 optional world markers using mission-local runtime flags only', () => {
    const storage = installMockLocalStorage();
    try {
      const checks: Array<{
        missionNum: number;
        missionId: StoryMissionId;
        optId: string;
        flagKey: string;
      }> = [
        {
          missionNum: 22,
          missionId: 'm22_double_exposure',
          optId: 'm22_opt_bronze_raw_tape',
          flagKey: 'm22_inspected_raw_reel',
        },
        {
          missionNum: 23,
          missionId: 'm23_moss_and_static',
          optId: 'm23_opt_trail_bark_splice',
          flagKey: 'm23_checked_bark_splice',
        },
        {
          missionNum: 24,
          missionId: 'm24_hollow_signal',
          optId: 'm24_opt_tea_ledger',
          flagKey: 'm24_checked_tea_slate',
        },
      ];

      for (const item of checks) {
        seedCompletedThrough(item.missionNum - 1);
        const state = createExplorationState('greens_living_room');
        assert.equal(beginStoryMission(state, item.missionId, { immediate: true }), true);
        skipActiveStoryScene(state);

        const mission = getStoryMissionById(item.missionId);
        const step = mission.steps[0];
        const markersBefore = getRenderableOptionalWorldMarkers(step, state.areaId, state.story);
        assert.equal(markersBefore.length, 1, `Expected 1 optional marker in ${item.missionId}`);
        assert.equal(markersBefore[0].id, item.optId);

        state.player.x = markersBefore[0].x;
        state.player.y = markersBefore[0].y;
        stepExploration(state, makeIdleInput({ interactPressed: true }), 1280, 720);
        assert.equal(state.story.activeScene?.phase, 'optional_objective');
        skipActiveStoryScene(state);

        assert.equal(state.story.missionRuntimeFlags[item.flagKey], true);
        assert.equal(state.story.storyFlags[item.flagKey], undefined);
        assert.equal(
          getRenderableOptionalWorldMarkers(step, state.areaId, state.story).length,
          0,
          `Optional marker ${item.optId} should clear after completion`
        );

        const persisted = loadStoryProgress();
        assert.equal(
          (persisted.storyFlags as Record<string, unknown>)[item.flagKey],
          undefined,
          `Mission-local flag ${item.flagKey} must never leak into persisted storyFlags`
        );
      }
    } finally {
      storage.restore();
    }
  });

  it('6. completes M22 → M23 → M24 end-to-end, triggers Act IV Boss Duel with Green, marks Act IV complete, and cleanly stops before Act V', () => {
    const storage = installMockLocalStorage();
    try {
      seedCompletedThrough(21, { m21_rooftop_approach: 'steady_footwork' });
      const state = createExplorationState('greens_living_room');

      // --- M22: Double Exposure (Black) ---
      assert.equal(beginStoryMission(state, 'm22_double_exposure', { immediate: true }), true);
      assert.equal(state.player.avatarId, 'black');
      skipActiveStoryScene(state);

      // M22 Step 1: Market Stall cover-up + choice (bait Red -> hyper_flow)
      state.areaId = 'downtown_market_lane';
      state.player.x = 2020;
      state.player.y = -48;
      assert.equal(triggerNearbyStoryObjective(state), true);
      advanceStorySceneBeat(state); // beat 1
      advanceStorySceneBeat(state); // beat 2 (choice)
      assert.equal(selectStoryBeatChoice(state, 'm22_choice_bait_red'), true);
      skipActiveStoryScene(state);
      assert.equal(state.story.storyFlags.m22_exposure_move, 'rattled_red');
      assert.equal(state.story.activeStepIndex, 1);

      // M22 Step 2: Oak Lane ambush -> Red spar (neighbourhood_street, hyper_flow)
      state.areaId = 'neighbourhood_street';
      state.player.x = 2240;
      state.player.y = 0;
      assert.equal(triggerNearbyStoryObjective(state), true);
      skipActiveStoryScene(state);
      const spar22 = consumeRequestedStorySpar(state);
      assert.ok(spar22);
      assert.equal(spar22.spec.opponentId, 'red');
      assert.equal(spar22.spec.arenaTheme, 'neighbourhood_street');
      assert.equal(spar22.spec.matchModifier, 'hyper_flow');
      resolvePendingStorySpar(state, true);
      skipActiveStoryScene(state);

      assert.ok(state.story.completedMissionIds.includes('m22_double_exposure'));
      assert.equal(state.story.activeMissionId, 'm23_moss_and_static');

      // --- M23: Moss & Static (Blue) ---
      assert.equal(beginStoryMission(state, 'm23_moss_and_static', { immediate: true }), true);
      assert.equal(state.player.avatarId, 'blue');
      assert.equal(state.areaId, 'forest_edge_trail');
      skipActiveStoryScene(state);

      // M23 Step 1: Creek Crossing cable trace + choice
      state.areaId = 'forest_creek_crossing';
      state.player.x = 3180;
      state.player.y = 0;
      assert.equal(triggerNearbyStoryObjective(state), true);
      advanceStorySceneBeat(state); // beat 1
      advanceStorySceneBeat(state); // beat 2 (choice)
      assert.equal(selectStoryBeatChoice(state, 'm23_choice_dampen_relay'), true);
      skipActiveStoryScene(state);
      assert.equal(state.story.storyFlags.m23_forest_tactic, 'relay_mapped');
      assert.equal(state.story.activeStepIndex, 1);

      // M23 Step 2: Hollow Grotto -> Grey's intercom standoff with White (non-combat)
      state.areaId = 'forest_hollow_grotto';
      state.player.x = 1240;
      state.player.y = -16;
      assert.equal(triggerNearbyStoryObjective(state), true);
      skipActiveStoryScene(state);
      assert.equal(consumeRequestedStorySpar(state), null);

      assert.ok(state.story.completedMissionIds.includes('m23_moss_and_static'));
      assert.equal(state.story.activeMissionId, 'm24_hollow_signal');

      // --- M24: Hollow Signal (White · Act IV Climax) ---
      assert.equal(beginStoryMission(state, 'm24_hollow_signal', { immediate: true }), true);
      assert.equal(state.player.avatarId, 'white');
      assert.equal(state.areaId, 'sandy_desert');
      skipActiveStoryScene(state);

      // M24 Step 1: Desert archive audit + choice
      state.areaId = 'sandy_desert';
      state.player.x = 1540;
      state.player.y = 0;
      assert.equal(triggerNearbyStoryObjective(state), true);
      advanceStorySceneBeat(state); // beat 1
      advanceStorySceneBeat(state); // beat 2 (choice)
      assert.equal(selectStoryBeatChoice(state, 'm24_choice_warn_green'), true);
      skipActiveStoryScene(state);
      assert.equal(state.story.storyFlags.m24_climax_stance, 'reluctant_warning');
      assert.equal(state.story.activeStepIndex, 1);

      // M24 Step 2: Civic Square Dead Air -> Boss Duel vs Green (town_centre, isBoss, bossPhase2Enabled)
      state.areaId = 'town_centre';
      state.player.x = 3420;
      state.player.y = 0;
      assert.equal(triggerNearbyStoryObjective(state), true);
      skipActiveStoryScene(state);
      const spar24 = consumeRequestedStorySpar(state);
      assert.ok(spar24);
      assert.equal(spar24.spec.opponentId, 'green');
      assert.equal(spar24.spec.arenaTheme, 'town_centre');
      assert.equal(spar24.spec.isBoss, true);
      assert.equal(spar24.spec.bossPhase2Enabled, true);
      resolvePendingStorySpar(state, true);
      skipActiveStoryScene(state);

      // Act IV completed; activeMissionId clears cleanly to null ready for M25 launch
      assert.ok(state.story.completedMissionIds.includes('m24_hollow_signal'));
      assert.equal(state.story.completedMissionIds.length, 24);
      assert.equal(state.story.act4Completed, true);
      assert.equal(state.story.act5Completed, false);
      assert.equal(state.story.activeMissionId, null);

      const persisted = loadStoryProgress();
      assert.equal(persisted.completedMissionIds.length, 24);
      assert.equal(persisted.act4Completed, true);
      assert.equal(persisted.act5Completed, false);
      assert.equal(persisted.storyFlags.m22_exposure_move, 'rattled_red');
      assert.equal(persisted.storyFlags.m23_forest_tactic, 'relay_mapped');
      assert.equal(persisted.storyFlags.m24_climax_stance, 'reluctant_warning');

      const summary = buildStoryTitleCardSummary(persisted);
      assert.equal(summary.act4Completed, true);
      assert.equal(summary.act5Completed, false);
      assert.equal(summary.actLabel, 'ACT IV COMPLETE · ACT V READY');
    } finally {
      storage.restore();
    }
  });

  it('7. verifies strict lineless rendering (zero .stroke()/.strokeRect() in Act IV & Act V code) and 30/30 playable parity', () => {
    const act5Source = fs.readFileSync(
      path.resolve(process.cwd(), 'src/exploration/story/acts/act5.ts'),
      'utf8'
    );
    assert.equal(/\.\s*stroke(Rect)?\s*\(/.test(act5Source), false);

    const act4Source = fs.readFileSync(
      path.resolve(process.cwd(), 'src/exploration/story/acts/act4.ts'),
      'utf8'
    );
    assert.equal(/\.\s*stroke(Rect)?\s*\(/.test(act4Source), false);
    assert.equal(ALL_STORY_MISSIONS.length, 30);
    assert.equal(TOTAL_CAMPAIGN_MISSIONS, 30);
  });
});
