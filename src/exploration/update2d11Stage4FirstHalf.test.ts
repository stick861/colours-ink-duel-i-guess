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
  findNearestStoryWaypoint,
  resolvePendingStorySpar,
  selectStoryBeatChoice,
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
  ALL_CAMPAIGN_MISSION_REGISTRY,
  ALL_STORY_MISSIONS,
  ALL_STORY_WORLD_STAGING,
  getRenderableOptionalWorldMarkers,
  getStoryMissionById,
  loadStoryProgress,
  saveStoryProgress,
  SPECTRUM_LEAK_SAVE_KEY,
  STORY_ACTS,
  STORY_SCENE_CONTINUITY_DIRECTIVES,
  STORY_STEP_COMPANIONS,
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

describe('Update 2D.11 — Stage 4.2: Act IV First Half (M19–M21)', () => {
  it('1. registers M19–M21 as playable in Act IV alongside complete Act V (M25–M30) for 30/30 playable missions', () => {
    const storage = installMockLocalStorage();
    try {
      assert.equal(TOTAL_CAMPAIGN_MISSIONS, 30);
      assert.equal(ACT_4_MISSIONS.length, 6);
      assert.deepEqual(
        ACT_4_MISSIONS.slice(0, 3).map((m) => m.id),
        ['m19_quiet_hours', 'm20_badge_and_interference', 'm21_blind_spot']
      );
      assert.equal(ACT_5_MISSIONS.length, 6);
      assert.equal(ALL_STORY_MISSIONS.length, 30);
      assert.equal(UPCOMING_STORY_ROADMAP.length, 0);
      assert.deepEqual(
        UPCOMING_STORY_ROADMAP.map((r) => r.missionNumber),
        []
      );

      const state = createExplorationState('greens_living_room');
      setStorySandboxUnlockAll(state, true);
      const act5Ids = STORY_ACTS.find((a) => a.actNumber === 5)?.missionIds ?? [];
      assert.equal(act5Ids.length, 6);
      for (const id of act5Ids) {
        assert.equal(
          beginStoryMission(state, id, { immediate: true }),
          true,
          `${id} must launch under Sandbox now that Act V is complete`
        );
        abortActiveStoryMission(state);
      }
    } finally {
      storage.restore();
    }
  });

  it('2. enforces strict linear progression from M18 → M19 → M20 → M21 → M22', () => {
    const storage = installMockLocalStorage();
    try {
      // M18 completed -> M19 unlocked, M20 & M21 still locked
      seedCompletedThrough(18);
      const state18 = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(state18, 'm20_badge_and_interference', { immediate: true }), false);
      assert.equal(beginStoryMission(state18, 'm21_blind_spot', { immediate: true }), false);
      assert.equal(beginStoryMission(state18, 'm19_quiet_hours', { immediate: true }), true);
      assert.equal(state18.story.activeMissionId, 'm19_quiet_hours');
      assert.equal(state18.areaId, 'downtown_hospital_grounds');
      assert.equal(state18.player.avatarId, 'blue');
      abortActiveStoryMission(state18);

      // M19 completed -> M20 unlocked, M21 still locked
      seedCompletedThrough(19);
      const state19 = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(state19, 'm21_blind_spot', { immediate: true }), false);
      assert.equal(beginStoryMission(state19, 'm20_badge_and_interference', { immediate: true }), true);
      assert.equal(state19.areaId, 'downtown_police_station');
      assert.equal(state19.player.avatarId, 'green');
      abortActiveStoryMission(state19);

      // M20 completed -> M21 unlocked, M22 still locked
      seedCompletedThrough(20);
      const state20 = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(state20, 'm22_double_exposure', { immediate: true }), false);
      assert.equal(beginStoryMission(state20, 'm21_blind_spot', { immediate: true }), true);
      assert.equal(state20.areaId, 'downtown_rooftops');
      assert.equal(state20.player.avatarId, 'orange');
      abortActiveStoryMission(state20);

      // M21 completed -> M22 unlocked, M23 still locked
      seedCompletedThrough(21);
      const state21 = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(state21, 'm23_moss_and_static', { immediate: true }), false);
      assert.equal(beginStoryMission(state21, 'm22_double_exposure', { immediate: true }), true);
      abortActiveStoryMission(state21);
    } finally {
      storage.restore();
    }
  });

  it('3. enforces canon, British English, <=128-char dialogue, /30 labels, choice tags, staging, and Blue/Orange accuracy across M19–M21', () => {
    const usSpellingRegex =
      /\b(organizes|realizes|practicing|stabilize|stabilized|pressurized|labeled|tires|meters|honor|curb|donut)\b/i;
    const placeholderRegex = /\b(TODO|TBD|PLACEHOLDER|LOREM IPSUM)\b/i;
    const blueMisgenderRegex = /\bblue\b[^.?!]{0,45}\b(she|her|hers|herself)\b/i;

    for (const mission of ACT_4_MISSIONS) {
      assert.equal(mission.act, 4);
      assert.equal(mission.totalCampaignMissions, 30);
      assert.ok(EXPLORATION_AREAS[mission.startAreaId], `Invalid startAreaId on ${mission.id}`);
      assert.ok(ALL_STORY_WORLD_STAGING[mission.id], `Missing world staging for ${mission.id}`);

      for (const step of mission.steps) {
        assert.ok(EXPLORATION_AREAS[step.areaId], `Invalid step areaId ${step.areaId}`);
        for (const opt of step.optionalObjectives ?? []) {
          assert.ok(EXPLORATION_AREAS[opt.areaId], `Invalid optional areaId ${opt.areaId}`);
        }
      }

      const scenes = collectMissionScenes(mission.id);
      for (const scene of scenes) {
        assert.equal(scene.episodeLabel.includes('/18'), false, `Stale /18 in ${scene.id}`);
        if (!scene.episodeLabel.includes('OPTIONAL')) {
          assert.ok(
            scene.episodeLabel.includes('/30'),
            `Expected /30 episode label on ${scene.id}, got "${scene.episodeLabel}"`
          );
        }

        for (const beat of scene.beats) {
          for (const line of collectBeatLines(beat)) {
            assert.ok(
              line.length <= 128,
              `${scene.id} line exceeds 128 chars (${line.length}): ${line}`
            );
            assert.equal(usSpellingRegex.test(line), false, `US spelling in ${scene.id}: ${line}`);
            assert.equal(placeholderRegex.test(line), false, `Placeholder in ${scene.id}: ${line}`);
          }
          assert.equal(
            blueMisgenderRegex.test(beat.stageDirection),
            false,
            `Blue misgendered in ${scene.id}: ${beat.stageDirection}`
          );
          for (const choice of beat.choices ?? []) {
            assert.ok(
              choice.choiceOutcomeTag && choice.choiceOutcomeTag.trim().length > 0,
              `Choice ${choice.id} in ${scene.id} must define a non-empty choiceOutcomeTag`
            );
          }
        }
      }
    }

    // M19–M21 post-scene continuity directives & M20 Silver companion
    assert.ok(STORY_SCENE_CONTINUITY_DIRECTIVES.m19_step2_civic_ambush?.length);
    assert.ok(STORY_SCENE_CONTINUITY_DIRECTIVES.m20_opening?.length);
    assert.ok(STORY_SCENE_CONTINUITY_DIRECTIVES.m20_post_spar?.length);
    assert.ok(STORY_SCENE_CONTINUITY_DIRECTIVES.m21_step2_rooftop_stand?.length);
    assert.deepEqual(STORY_STEP_COMPANIONS.m20_s1_civic_witness_sweep, ['silver']);

    // Orange canon check: M20 post-spar & M21 explicitly confirm blank power signature + physical vulnerability
    const m21AllText = collectMissionScenes('m21_blind_spot')
      .flatMap((sc) => sc.beats.flatMap((b) => [b.stageDirection, ...collectBeatLines(b)]))
      .join(' ');
    assert.ok(/blank/i.test(m21AllText), 'M21 must reference Orange’s blank power signature');
    assert.ok(/no power/i.test(m21AllText), 'M21 must confirm Orange has no supernatural powers');
    assert.ok(/live|surge|spark|hurt/i.test(m21AllText), 'M21 must confirm Orange remains physically vulnerable');
  });

  it('4. evaluates M13 house stance & M19 suppression lead conditional dialogue cleanly in M19 and M20', () => {
    const storage = installMockLocalStorage();
    try {
      // M19 opening beat 3 adapts to m13_house_stance (house_united, house_strained, unrecorded fallback)
      const stances: Array<{ value: string; expectedFragment: string }> = [
        { value: 'house_united', expectedFragment: 'house is united' },
        { value: 'house_strained', expectedFragment: 'before anyone argues' },
        { value: 'unrecorded', expectedFragment: 'Heading into Hospital Reception' },
      ];

      for (const { value, expectedFragment } of stances) {
        seedCompletedThrough(18, { m13_house_stance: value });
        const state = createExplorationState('greens_living_room');
        assert.equal(beginStoryMission(state, 'm19_quiet_hours', { immediate: true }), true);
        // Advance from beat 0 -> 1 -> 2 (the reactive beat)
        advanceStorySceneBeat(state);
        advanceStorySceneBeat(state);
        const hud = buildExplorationHudSnapshot(state);
        assert.ok(
          hud.story.activeScene?.beat.line.includes(expectedFragment),
          `Expected M19 beat 3 for stance=${value} to include "${expectedFragment}", got "${hud.story.activeScene?.beat.line}"`
        );
        abortActiveStoryMission(state);
      }

      // M20 opening beat 2 adapts to m19_suppression_lead
      for (const lead of [
        { value: 'harmonic_log', fragment: 'timing notes over' },
        { value: 'direct_sweep', fragment: 'Civic Boulevard already' },
      ]) {
        seedCompletedThrough(19, {
          m13_house_stance: 'house_united',
          m19_suppression_lead: lead.value,
        });
        const state = createExplorationState('greens_living_room');
        assert.equal(beginStoryMission(state, 'm20_badge_and_interference', { immediate: true }), true);
        advanceStorySceneBeat(state);
        const hud = buildExplorationHudSnapshot(state);
        assert.ok(
          hud.story.activeScene?.beat.line.includes(lead.fragment),
          `Expected M20 beat 2 for lead=${lead.value} to include "${lead.fragment}", got "${hud.story.activeScene?.beat.line}"`
        );
        abortActiveStoryMission(state);
      }
    } finally {
      storage.restore();
    }
  });

  it('5. renders and completes M19/M20/M21 optional world markers with mission-local flags only', () => {
    const storage = installMockLocalStorage();
    try {
      seedCompletedThrough(18);
      const state = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(state, 'm19_quiet_hours', { immediate: true }), true);
      skipActiveStoryScene(state);

      // M19 optional courtyard junction box sits in start area (downtown_hospital_grounds)
      const m19Step0 = getStoryMissionById('m19_quiet_hours')!.steps[0];
      const markersBefore = getRenderableOptionalWorldMarkers(m19Step0, state.areaId, state.story);
      assert.equal(markersBefore.length, 1);
      assert.equal(markersBefore[0].id, 'm19_opt_hospital_telemetry');
      assert.equal(markersBefore[0].x, 1180);

      state.player.x = 1180;
      state.player.y = 0;
      assert.equal(triggerNearbyStoryObjective(state), true);
      assert.equal(state.story.activeScene?.phase, 'optional_objective');
      skipActiveStoryScene(state);

      assert.equal(state.story.missionRuntimeFlags.m19_checked_courtyard_box, true);
      assert.equal(
        (state.story.storyFlags as Record<string, unknown>).m19_checked_courtyard_box,
        undefined,
        'Mission-local optional flag must never pollute canonical storyFlags'
      );
      assert.equal(getRenderableOptionalWorldMarkers(m19Step0, state.areaId, state.story).length, 0);

      const persisted = loadStoryProgress();
      assert.equal(
        (persisted.storyFlags as Record<string, unknown>).m19_checked_courtyard_box,
        undefined
      );
    } finally {
      storage.restore();
    }
  });

  it('6. completes M19 and M20 end-to-end, persisting canonical choice flags and unlocking the next mission', () => {
    const storage = installMockLocalStorage();
    try {
      // Full M19 playthrough
      seedCompletedThrough(18);
      const state = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(state, 'm19_quiet_hours', { immediate: true }), true);
      skipActiveStoryScene(state);

      // Step 1: Hospital Reception scan + choice
      state.areaId = 'downtown_hospital_reception';
      state.player.x = 885;
      state.player.y = 0;
      assert.equal(triggerNearbyStoryObjective(state), true);
      advanceStorySceneBeat(state); // beat 1
      advanceStorySceneBeat(state); // beat 2 (choice)
      assert.equal(selectStoryBeatChoice(state, 'm19_trace_calm'), true);
      skipActiveStoryScene(state);
      assert.equal(state.story.storyFlags.m19_suppression_lead, 'harmonic_log');
      assert.equal(state.story.activeStepIndex, 1);

      // Step 2: Civic Boulevard confrontation with Red (non-combat standoff)
      state.areaId = 'downtown_civic_boulevard';
      state.player.x = 3340;
      state.player.y = 0;
      assert.equal(triggerNearbyStoryObjective(state), true);
      skipActiveStoryScene(state);
      assert.equal(consumeRequestedStorySpar(state), null);

      assert.equal(state.story.activeMissionId, 'm20_badge_and_interference');
      assert.ok(state.story.completedMissionIds.includes('m19_quiet_hours'));

      // Full M20 playthrough (now unlocked cleanly by M19 completion)
      assert.equal(beginStoryMission(state, 'm20_badge_and_interference', { immediate: true }), true);
      skipActiveStoryScene(state);

      // Step 1: Civic Boulevard terrace check + choice
      state.areaId = 'downtown_civic_boulevard';
      state.player.x = 2630;
      state.player.y = -60;
      assert.equal(triggerNearbyStoryObjective(state), true);
      advanceStorySceneBeat(state);
      advanceStorySceneBeat(state);
      assert.equal(selectStoryBeatChoice(state, 'm20_choice_charge_in'), true);
      skipActiveStoryScene(state);
      assert.equal(state.story.storyFlags.m20_precinct_style, 'concourse_rush');
      assert.equal(state.story.activeStepIndex, 1);

      // Step 2: Shopping Centre concourse + Black spar
      state.areaId = 'downtown_shopping_centre';
      state.player.x = 1620;
      state.player.y = 0;
      assert.equal(triggerNearbyStoryObjective(state), true);
      skipActiveStoryScene(state);
      const spar20 = consumeRequestedStorySpar(state);
      assert.ok(spar20);
      assert.equal(spar20.spec.opponentId, 'black');
      assert.equal(spar20.spec.matchModifier, 'prop_frenzy');
      resolvePendingStorySpar(state, true);
      skipActiveStoryScene(state);

      assert.equal(state.story.activeMissionId, 'm21_blind_spot');
      assert.ok(state.story.completedMissionIds.includes('m20_badge_and_interference'));
    } finally {
      storage.restore();
    }
  });

  it('7. runs M21 Blind Spot live: ordered 1→2→3 breakers, wrong-order reset, BOTH periodic electrical hazard knockback+stun+0/3 resets without mission fail, and clean Red spar finish', () => {
    const storage = installMockLocalStorage();
    try {
      seedCompletedThrough(20);
      const state = createExplorationState('greens_living_room');
      assert.equal(beginStoryMission(state, 'm21_blind_spot', { immediate: true }), true);
      assert.equal(state.areaId, 'downtown_rooftops');
      assert.equal(state.player.avatarId, 'orange');
      skipActiveStoryScene(state);

      // Switch sequence should initialise automatically on Step 1
      assert.ok(state.story.activeSwitchSequence);
      assert.equal(state.story.activeSwitchSequence.sequenceId, 'm21_rooftop_breakers');
      assert.equal(state.story.activeSwitchSequence.completedNodeIds.length, 0);

      const hudStart = buildExplorationHudSnapshot(state);
      assert.ok(hudStart.story.activeSwitchSequence);
      assert.equal(hudStart.story.activeSwitchSequence.label, 'Rooftop Breakers');
      assert.equal(hudStart.story.activeSwitchSequence.completedCount, 0);
      assert.equal(hudStart.story.activeSwitchSequence.totalCount, 3);

      // Wrong order first: pressing Breaker 2 before Breaker 1 flashes error and stays 0/3
      state.player.x = 2480;
      state.player.y = -12;
      const wp2 = findNearestStoryWaypoint(state);
      assert.equal(wp2?.stepId, 'sw_node:m21_sw_2');
      assert.equal(triggerStorySwitchNode(state, 'm21_sw_2'), true);
      assert.equal(state.story.activeSwitchSequence.completedNodeIds.length, 0);
      assert.ok(state.story.activeSwitchSequence.errorFlashFrames > 0);
      assert.equal(state.story.missionFailure, null);

      // Flip Breaker 1 cleanly -> 1/3
      state.player.x = 1410;
      state.player.y = -72;
      assert.equal(triggerActiveInteraction(state), true);
      assert.deepEqual(state.story.activeSwitchSequence.completedNodeIds, ['m21_sw_1']);

      // Re-pressing already active Breaker 1 does not duplicate progress
      triggerStorySwitchNode(state, 'm21_sw_1');
      assert.deepEqual(state.story.activeSwitchSequence.completedNodeIds, ['m21_sw_1']);

      // Hazard 1 (West Skylight Conduit at x=1790, y=-72, phaseOffset=0):
      // active window is frames 138..179 of 180. Step into active window and verify knockback + stun + reset to 0/3 WITHOUT mission failure.
      state.story.activeSwitchSequence.elapsedFrames = 145;
      state.story.activeSwitchSequence.hazardCooldownFrames = {};
      state.player.x = 1790;
      state.player.y = -72;
      state.player.vx = 0;
      state.player.vy = 0;
      stepExploration(state, makeIdleInput());
      assert.equal(state.story.activeSwitchSequence.completedNodeIds.length, 0);
      assert.ok(
        state.story.activeSwitchSequence.hazardStunFrames > 0,
        'Orange must receive a brief stun on live electrical surge'
      );
      assert.ok(
        Math.abs(state.player.vx) > 0,
        'Orange must receive knockback on live electrical surge'
      );
      assert.equal(
        state.story.missionFailure,
        null,
        'Ordinary electrical hazard hit must NOT fail the mission'
      );
      assert.equal(state.story.activeMissionId, 'm21_blind_spot');

      // Recover stun & flip Breaker 1 then Breaker 2 -> 2/3
      state.story.activeSwitchSequence.hazardStunFrames = 0;
      state.story.activeSwitchSequence.hazardCooldownFrames = {};
      state.player.x = 1410;
      state.player.y = -72;
      assert.equal(triggerActiveInteraction(state), true);
      state.player.x = 2480;
      state.player.y = -12;
      assert.equal(triggerActiveInteraction(state), true);
      assert.deepEqual(state.story.activeSwitchSequence.completedNodeIds, [
        'm21_sw_1',
        'm21_sw_2',
      ]);

      // Hazard 2 (East Penthouse Conduit at x=2680, y=-12, phaseOffset=90):
      // active when (elapsedFrames + 90) % 180 >= 138 -> elapsedFrames = 55 gives 145 (active).
      state.story.activeSwitchSequence.elapsedFrames = 55;
      state.story.activeSwitchSequence.hazardCooldownFrames = {};
      state.player.x = 2680;
      state.player.y = -12;
      state.player.vx = 0;
      state.player.vy = 0;
      stepExploration(state, makeIdleInput());
      assert.equal(state.story.activeSwitchSequence.completedNodeIds.length, 0);
      assert.ok(state.story.activeSwitchSequence.hazardStunFrames > 0);
      assert.equal(state.story.missionFailure, null);

      // Now execute clean 1 -> 2 -> 3 breaker sequence -> launches Grey cutscene & advances to Step 2
      state.story.activeSwitchSequence.hazardStunFrames = 0;
      state.story.activeSwitchSequence.hazardCooldownFrames = {};
      state.player.x = 1410;
      state.player.y = -72;
      assert.equal(triggerActiveInteraction(state), true);
      state.player.x = 2480;
      state.player.y = -12;
      assert.equal(triggerActiveInteraction(state), true);
      state.player.x = 3460;
      state.player.y = -64;
      assert.equal(triggerActiveInteraction(state), true);

      assert.equal(state.story.activeSwitchSequence, null);
      assert.equal(state.story.activeScene?.scene.id, 'm21_step1_breakers_cut');
      skipActiveStoryScene(state);
      assert.equal(state.story.activeStepIndex, 1);

      // Step 2: Billboard Terrace stand -> choice -> Orange jukes Red cleanly (non-combat finish)
      state.player.x = 3560;
      state.player.y = -64;
      assert.equal(triggerNearbyStoryObjective(state), true);
      advanceStorySceneBeat(state); // choice beat
      assert.equal(selectStoryBeatChoice(state, 'm21_choice_steady_footwork'), true);
      skipActiveStoryScene(state);
      assert.equal(state.story.storyFlags.m21_rooftop_approach, 'steady_footwork');
      assert.equal(consumeRequestedStorySpar(state), null);

      assert.equal(state.story.activeMissionId, 'm22_double_exposure');
      assert.ok(state.story.completedMissionIds.includes('m21_blind_spot'));

      // Verify runtime switch sequence never leaks into persisted localStorage save
      const rawSave = storage.store.get(SPECTRUM_LEAK_SAVE_KEY) ?? '{}';
      assert.equal(rawSave.includes('activeSwitchSequence'), false);
      assert.equal(rawSave.includes('m21_rooftop_breakers'), false);
    } finally {
      storage.restore();
    }
  });

  it('8. verifies Sandbox Journal UI uses dynamic playable/registered counts (30 playable / 30 registered) without hardcoded 18', () => {
    const hudSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/ExplorationHUD.tsx'),
      'utf8'
    );
    assert.equal(
      hudSource.includes('all 18 playable'),
      false,
      'ExplorationHUD.tsx must not hardcode "all 18 playable"'
    );
    assert.ok(
      hudSource.includes('ALL_STORY_MISSIONS.length') &&
        hudSource.includes('TOTAL_CAMPAIGN_MISSIONS'),
      'ExplorationHUD.tsx must compute Sandbox playable/registered counts dynamically'
    );
    assert.equal(ALL_STORY_MISSIONS.length, 30);
    assert.equal(TOTAL_CAMPAIGN_MISSIONS, 30);
  });
});
