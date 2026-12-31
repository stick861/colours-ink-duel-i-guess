import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_STORY_MISSIONS,
  ACT_4_MISSIONS,
  ACT_5_MISSIONS,
  ALL_STORY_WORLD_STAGING,
  STORY_SCENE_CONTINUITY_DIRECTIVES,
  STORY_STEP_COMPANIONS,
  STORY_ACTS,
  SPECTRUM_LEAK_SAVE_KEY,
  TOTAL_CAMPAIGN_MISSIONS,
  getStoryMissionById,
  loadStoryProgress,
  sanitizeStorySaveData,
} from './story';
import {
  advanceStorySceneBeat,
  beginStoryMission,
  buildExplorationHudSnapshot,
  consumeRequestedStorySpar,
  createExplorationState,
  resolvePendingStorySpar,
  selectStoryBeatChoice,
  skipActiveStoryScene,
  stepExploration,
} from './engine';
import { ExplorationInputState, StoryCutsceneBeat, StorySceneDefinition } from './types';

function makeInput(overrides: Partial<ExplorationInputState> = {}): ExplorationInputState {
  return {
    left: false,
    right: false,
    down: false,
    jump: false,
    jumpPressed: false,
    sprint: false,
    interactPressed: false,
    nudgePressed: false,
    ...overrides,
  };
}

function installMockLocalStorage(): {
  store: Map<string, string>;
  restore: () => void;
} {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    },
  };
  return {
    store,
    restore: () => {
      if (prevWindow === undefined) {
        delete (globalThis as unknown as { window?: unknown }).window;
      } else {
        (globalThis as unknown as { window?: unknown }).window = prevWindow;
      }
    },
  };
}

function collectMissionScenes(missionId: (typeof ALL_STORY_MISSIONS)[number]['id']): StorySceneDefinition[] {
  const mission = getStoryMissionById(missionId);
  const scenes: StorySceneDefinition[] = [mission.openingScene];
  for (const step of mission.steps) {
    scenes.push(step.scene);
    if (step.postChaseScene) scenes.push(step.postChaseScene);
    if (step.postSparScene) scenes.push(step.postSparScene);
    for (const opt of step.optionalObjectives ?? []) {
      if (opt.scene) scenes.push(opt.scene);
    }
    for (const enc of step.optionalEncounters ?? []) {
      if (enc.introScene) scenes.push(enc.introScene);
      if (enc.postWinScene) scenes.push(enc.postWinScene);
      if (enc.postLossScene) scenes.push(enc.postLossScene);
    }
  }
  if (mission.postCreditsScene) {
    scenes.push(mission.postCreditsScene);
  }
  return scenes;
}

function collectSceneAllLines(scene: StorySceneDefinition): string[] {
  const lines: string[] = [];
  const visitBeat = (b: StoryCutsceneBeat) => {
    lines.push(b.line);
    if (b.lineByFlag) {
      for (const v of Object.values(b.lineByFlag.variants)) {
        lines.push(v);
      }
      if (b.lineByFlag.fallback) lines.push(b.lineByFlag.fallback);
    }
    for (const c of b.choices ?? []) {
      visitBeat(c.responseBeat);
      for (const f of c.followUpBeats ?? []) {
        visitBeat(f);
      }
    }
  };
  for (const b of scene.beats) visitBeat(b);
  return lines;
}

function collectMissionCorpus(missionId: (typeof ALL_STORY_MISSIONS)[number]['id']): string {
  const scenes = collectMissionScenes(missionId);
  const chunks: string[] = [];
  for (const scene of scenes) {
    chunks.push(scene.episodeLabel, scene.sceneTitle);
    for (const b of scene.beats) {
      chunks.push(b.stageDirection, b.line);
      if (b.lineByFlag) chunks.push(...Object.values(b.lineByFlag.variants));
      if (b.stageDirectionByFlag) chunks.push(...Object.values(b.stageDirectionByFlag.variants));
      for (const c of b.choices ?? []) {
        chunks.push(c.label, c.sublabel ?? '', c.responseBeat.stageDirection, c.responseBeat.line);
        for (const f of c.followUpBeats ?? []) {
          chunks.push(f.stageDirection, f.line);
        }
      }
    }
  }
  return chunks.join(' ');
}

test('Stage 3.1: All playable missions preserve exact IDs, /30 labels, British English, <=128 char lines, and zero placeholders', () => {
  assert.equal(ALL_STORY_MISSIONS.length, 30);
  assert.equal(TOTAL_CAMPAIGN_MISSIONS, 30);

  const usSpellingRegex = /\b(organizes|realizes|practicing|stabilize|stabilized|tires|meters|honor|curb)\b/i;
  const placeholderRegex = /\b(TODO|TBD|PLACEHOLDER|LOREM IPSUM)\b/i;

  for (let i = 0; i < ALL_STORY_MISSIONS.length; i++) {
    const mission = ALL_STORY_MISSIONS[i];
    assert.equal(mission.missionNumber, i + 1);
    assert.equal(mission.totalCampaignMissions, 30);
    assert.equal(mission.act, i < 6 ? 1 : i < 12 ? 2 : i < 18 ? 3 : i < 24 ? 4 : 5);

    const scenes = collectMissionScenes(mission.id);
    for (const scene of scenes) {
      assert.equal(
        scene.episodeLabel.includes('/18'),
        false,
        `${mission.id} scene ${scene.id} still contains stale /18 label: ${scene.episodeLabel}`
      );
      const lines = collectSceneAllLines(scene);
      for (const line of lines) {
        assert.ok(
          line.length <= 128,
          `${mission.id} scene ${scene.id} line exceeds 128 chars (${line.length}): ${line}`
        );
        assert.equal(
          usSpellingRegex.test(line),
          false,
          `${mission.id} scene ${scene.id} contains non-British spelling: ${line}`
        );
        assert.equal(
          placeholderRegex.test(line),
          false,
          `${mission.id} scene ${scene.id} contains placeholder text: ${line}`
        );
      }
    }
  }
});

test('Stage 3.2: M2 establishes Orange blank scanner reading with physical vulnerability (no physical immunity)', () => {
  const corpus = collectMissionCorpus('m2_dont_touch_glowing_thing');
  assert.match(corpus, /blank|no power signature|zero reading|zero signature/i);
  assert.match(corpus, /spark|sting|burn|duck|ouch|hit/i);
  assert.doesNotMatch(corpus, /pass(es|ed)? straight through orange untouched|immune to (electricity|sparks|physical)/i);
});

test('Stage 3.3: M3 establishes Stage 1 scanning, T.E.A. inner-circle exclusion filter (Red & Grey), and Red single-power limit', () => {
  const corpus = collectMissionCorpus('m3_uncalibrated_test');
  assert.match(corpus, /stage one|stage 1|scanning|record(ed|ing)? power signatures/i);
  assert.match(corpus, /exclusion|excluded/i);
  assert.match(corpus, /grey/i);
  assert.match(corpus, /one power at a time|release/i);
});

test('Stage 3.4: M4 keeps Orange canonically powerless (no supernatural power over-amplification)', () => {
  const corpus = collectMissionCorpus('m4_by_the_book');
  assert.doesNotMatch(corpus, /over-amp(ed|ing)? orange('s)? power|supercharged orange('s)? power/i);
  assert.match(corpus, /projector|fizz|soda|panic|static/i);
});

test('Stage 3.5: M6 introduces Sandy Desert generator and Grey first significant involvement outside active relay range', () => {
  const corpus = collectMissionCorpus('m6_power_surge_dunes');
  assert.match(corpus, /generator|underground/i);
  assert.match(corpus, /grey/i);
  assert.match(corpus, /range|distance|outside|lab/i);

  const m6Staging = ALL_STORY_WORLD_STAGING.m6_power_surge_dunes;
  assert.ok(m6Staging);
  const ridgeActors = m6Staging.activeStepActors.m6_step_ridge_finale ?? [];
  assert.ok(
    ridgeActors.some((a) => a.id === 'grey'),
    'Grey must be staged safely in M6 ridge finale'
  );
});

test('Stage 3.6: M7 explains Prism Core, three stages, desert generator, underground line, Civic Square hub, reserve battery, Rooftops, and Forest backup relay', () => {
  const corpus = collectMissionCorpus('m7_emergency_lab_briefing');
  assert.match(corpus, /prism core/i);
  assert.match(corpus, /stage/i);
  assert.match(corpus, /desert generator|sandy desert/i);
  assert.match(corpus, /underground/i);
  assert.match(corpus, /civic square/i);
  assert.match(corpus, /reserve battery/i);
  assert.match(corpus, /rooftop/i);
  assert.match(corpus, /forest backup relay|forest/i);
});

test('Stage 3.7: M12 clarifies Green destroys only the local overdrive installation / active relay link while Civic Square central hub survives + Grey elevated involvement', () => {
  const corpus = collectMissionCorpus('m12_prism_fracture');
  assert.match(corpus, /overdrive|active relay|local/i);
  assert.match(corpus, /central hub/i);
  assert.match(corpus, /intact|survive|still standing|still there/i);
  assert.match(corpus, /grey/i);

  const m12Staging = ALL_STORY_WORLD_STAGING.m12_prism_fracture;
  assert.ok(m12Staging);
  const civicActors = m12Staging.activeStepActors.m12_step2_civic_climax ?? [];
  assert.ok(
    civicActors.some((a) => a.id === 'grey'),
    'Grey must be staged in M12 Civic Square climax'
  );
});

test('Stage 3.8: M13 persists canonical m13_house_stance (house_united / house_strained) and isolates replay alternate stance cleanly', () => {
  const { restore } = installMockLocalStorage();
  try {
    const state = createExplorationState('greens_living_room', 1280, 720, 'green');
    // Unlock M13 by completing Acts I-II
    state.story.completedMissionIds = ALL_STORY_MISSIONS.slice(0, 12).map((m) => m.id);
    state.story.act1Completed = true;
    state.story.act2Completed = true;

    // 1. Canonical playthrough picks 'strict_five_step' -> house_united
    assert.equal(beginStoryMission(state, 'm13_house_meeting_for_real', { immediate: true }), true);
    skipActiveStoryScene(state); // finish opening

    const m13 = getStoryMissionById('m13_house_meeting_for_real');
    state.player.x = m13.steps[0].x;
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    let guard = 0;
    while (
      state.story.activeScene &&
      !buildExplorationHudSnapshot(state).story.activeScene?.awaitingChoice &&
      guard < 10
    ) {
      advanceStorySceneBeat(state);
      guard += 1;
    }
    assert.equal(selectStoryBeatChoice(state, 'strict_five_step'), true);
    assert.equal(state.story.storyFlags.m13_house_stance, 'house_united');
    skipActiveStoryScene(state); // advance to Step 2

    // Step 2 reflects canonical house_united stance
    state.player.x = m13.steps[1].x;
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    const unitedStep2Line = buildExplorationHudSnapshot(state).story.activeScene?.beat.line ?? '';
    assert.match(unitedStep2Line, /locked in|captain/i);
    skipActiveStoryScene(state);

    const spar = consumeRequestedStorySpar(state);
    assert.ok(spar);
    assert.equal(resolvePendingStorySpar(state, true), true);
    const unitedPostLine = buildExplorationHudSnapshot(state).story.activeScene?.beat.line ?? '';
    assert.match(unitedPostLine, /united house/i);
    skipActiveStoryScene(state);

    // Persisted in save storage
    const savedAfterCanonical = loadStoryProgress();
    assert.equal(savedAfterCanonical.storyFlags.m13_house_stance, 'house_united');
    assert.ok(savedAfterCanonical.completedMissionIds.includes('m13_house_meeting_for_real'));

    // 2. Non-destructive replay of M13 selecting 'embrace_chaos' -> transient house_strained ONLY
    assert.equal(beginStoryMission(state, 'm13_house_meeting_for_real', { immediate: true }), true);
    assert.equal(state.story.isReplayRun, true);
    skipActiveStoryScene(state);

    state.player.x = m13.steps[0].x;
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    guard = 0;
    while (
      state.story.activeScene &&
      !buildExplorationHudSnapshot(state).story.activeScene?.awaitingChoice &&
      guard < 10
    ) {
      advanceStorySceneBeat(state);
      guard += 1;
    }
    assert.equal(selectStoryBeatChoice(state, 'embrace_chaos'), true);
    assert.equal(state.story.transientReplayFlags.m13_house_stance, 'house_strained');
    assert.equal(
      state.story.storyFlags.m13_house_stance,
      'house_united',
      'Replay must NEVER overwrite canonical storyFlags.m13_house_stance'
    );
    skipActiveStoryScene(state);

    // Replayed Step 2 immediately reflects alternate house_strained stance!
    state.player.x = m13.steps[1].x;
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    const replayStep2Line = buildExplorationHudSnapshot(state).story.activeScene?.beat.line ?? '';
    assert.match(replayStep2Line, /snapping|warm-up/i);
    assert.notEqual(replayStep2Line, unitedStep2Line);
    skipActiveStoryScene(state);

    const replaySpar = consumeRequestedStorySpar(state);
    assert.ok(replaySpar);
    assert.equal(replaySpar.spec.opponentId, 'red');
    assert.equal(resolvePendingStorySpar(state, true), true);
    const replayPostLine = buildExplorationHudSnapshot(state).story.activeScene?.beat.line ?? '';
    assert.match(replayPostLine, /running hot/i);
    skipActiveStoryScene(state);

    // After replay finishes, canonical save is completely untouched!
    assert.equal(state.story.storyFlags.m13_house_stance, 'house_united');
    assert.equal(loadStoryProgress().storyFlags.m13_house_stance, 'house_united');
  } finally {
    restore();
  }
});

test('Stage 3.9: M15 establishes Town Hall grid-feed shutoff forcing Civic Square onto Sandy Desert underground line + reserve battery backup', () => {
  const corpus = collectMissionCorpus('m15_order_in_the_court');
  assert.match(corpus, /town hall.*(mains|grid)/i);
  assert.match(corpus, /sandy desert line|desert line/i);
  assert.match(corpus, /civic square/i);
  assert.match(corpus, /reserve battery/i);
});

test('Stage 3.10: M16 and M18 dynamically react to house_united, house_strained, and unrecorded neutral fallback', () => {
  const { store, restore } = installMockLocalStorage();
  try {
    const captureOpeningLine = (
      missionId: 'm16_two_against_the_dunes' | 'm18_full_spectrum_finale',
      stance: 'house_united' | 'house_strained' | null,
      beatAdvanceCount: number
    ): string => {
      store.clear();
      const state = createExplorationState('greens_living_room', 1280, 720, 'green');
      state.story.completedMissionIds = ALL_STORY_MISSIONS.slice(0, 17).map((m) => m.id);
      if (stance) {
        state.story.storyFlags.m13_house_stance = stance;
      } else {
        delete state.story.storyFlags.m13_house_stance;
      }
      assert.equal(beginStoryMission(state, missionId, { immediate: true }), true);
      for (let i = 0; i < beatAdvanceCount; i++) {
        advanceStorySceneBeat(state);
      }
      return buildExplorationHudSnapshot(state).story.activeScene?.beat.line ?? '';
    };

    // M16 Beat 0 reacts across all 3 states
    const m16United = captureOpeningLine('m16_two_against_the_dunes', 'house_united', 0);
    const m16Strained = captureOpeningLine('m16_two_against_the_dunes', 'house_strained', 0);
    const m16Neutral = captureOpeningLine('m16_two_against_the_dunes', null, 0);
    assert.notEqual(m16United, m16Strained);
    assert.notEqual(m16United, m16Neutral);
    assert.notEqual(m16Strained, m16Neutral);

    // M18 Beat 2 (Black) reacts across all 3 states
    const m18United = captureOpeningLine('m18_full_spectrum_finale', 'house_united', 2);
    const m18Strained = captureOpeningLine('m18_full_spectrum_finale', 'house_strained', 2);
    const m18Neutral = captureOpeningLine('m18_full_spectrum_finale', null, 2);
    assert.notEqual(m18United, m18Strained);
    assert.notEqual(m18United, m18Neutral);
    assert.notEqual(m18Strained, m18Neutral);
  } finally {
    restore();
  }
});

test('Stage 3.11: M18 has Green destroy Prism Core, White ambiguous retreat, all 11 residents in celebration (NO Red, NO Grey), and separate Grey Forest post-credits flashback', () => {
  const { restore } = installMockLocalStorage();
  try {
    const m18 = getStoryMissionById('m18_full_spectrum_finale');

    // 1. Green destroys Prism Core, White retreats ambiguously
    const postSpar = m18.steps[0].postSparScene;
    assert.ok(postSpar);
    assert.equal(postSpar.beats[0].speakerId, 'green');
    assert.match(postSpar.beats[0].stageDirection, /green.*prism core.*shatter/i);
    assert.match(postSpar.beats[1].stageDirection, /vanish|smoke/i);
    assert.match(postSpar.beats[2].line, /nobody knows where he went|vanished/i);

    // 2. Household celebration contains ALL 11 established residents, strictly NO red and NO grey
    const epilogueScene = m18.steps[1].scene;
    const expectedEleven = [
      'green',
      'blue',
      'orange',
      'black',
      'yellow',
      'pink',
      'cyan',
      'gold',
      'purple',
      'rose',
      'magenta',
    ];
    const epilogueActorIds = epilogueScene.actors.map((a) => a.id);
    for (const resident of expectedEleven) {
      assert.ok(
        epilogueActorIds.includes(resident as never),
        `M18 celebration must include resident ${resident}`
      );
    }
    assert.equal(epilogueActorIds.includes('red'), false, 'Red must NOT appear in M18 household celebration');
    assert.equal(epilogueActorIds.includes('grey'), false, 'Grey must NOT appear in M18 household celebration');

    for (const b of epilogueScene.beats) {
      assert.notEqual(b.speakerId, 'red');
      assert.notEqual(b.speakerId, 'grey');
      assert.equal(Boolean(b.actorStates?.red), false);
      assert.equal(Boolean(b.actorStates?.grey), false);
    }

    const m18Staging = ALL_STORY_WORLD_STAGING.m18_full_spectrum_finale;
    assert.ok(m18Staging);
    const stagedEpilogueIds = (m18Staging.activeStepActors.m18_s2_roof_inspection_epilogue ?? []).map((a) => a.id);
    assert.equal(stagedEpilogueIds.includes('red'), false);
    assert.equal(stagedEpilogueIds.includes('grey'), false);
    assert.equal(
      (STORY_STEP_COMPANIONS.m18_s2_roof_inspection_epilogue ?? []).includes('red'),
      false
    );
    assert.equal(
      (STORY_SCENE_CONTINUITY_DIRECTIVES.m18_step2_epilogue ?? []).some((d) => d.id === 'red' || d.id === 'grey'),
      false
    );

    // 3. Separate post-credits flashback launches after M18 completion & restores player to greens_living_room
    assert.ok(m18.postCreditsScene);
    assert.equal(m18.postCreditsAreaId, 'forest_deep_woods');
    assert.equal(m18.postCreditsScene.hidePlayerAvatar, true);
    assert.deepEqual(
      m18.postCreditsScene.actors.map((a) => a.id),
      ['grey']
    );
    const postCreditsText = m18.postCreditsScene.beats
      .map((b) => `${b.stageDirection} ${b.line}`)
      .join(' ');
    assert.match(postCreditsText, /minutes before/i);
    assert.match(postCreditsText, /forest backup relay/i);
    assert.match(postCreditsText, /power signature/i);
    assert.match(postCreditsText, /access code/i);

    const state = createExplorationState('greens_living_room', 1280, 720, 'green');
    state.story.completedMissionIds = ALL_STORY_MISSIONS.slice(0, 17).map((m) => m.id);
    state.story.act1Completed = true;
    state.story.act2Completed = true;
    state.story.activeMissionId = 'm18_full_spectrum_finale';
    state.story.activeStepIndex = 1;
    state.story.startedMissionIds.push('m18_full_spectrum_finale');

    state.player.x = m18.steps[1].x;
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    assert.equal(state.story.activeScene?.scene.id, 'm18_step2_epilogue');

    // Finish household celebration -> persists Act III completion AND opens post-credits flashback in forest_deep_woods
    skipActiveStoryScene(state);
    assert.equal(state.story.act3Completed, true);
    assert.equal(state.story.completedMissionIds.length, 18);
    assert.equal(state.story.activeMissionId, null);
    assert.equal(state.story.activeScene?.scene.id, 'm18_post_credits_forest_relay');
    assert.equal(state.areaId, 'forest_deep_woods');

    // Close post-credits flashback -> cleanly restores player back to greens_living_room
    skipActiveStoryScene(state);
    assert.equal(state.story.activeScene, null);
    assert.equal(state.areaId, 'greens_living_room');
    assert.equal(loadStoryProgress().act3Completed, true);
  } finally {
    restore();
  }
});

test('Stage 3.12: Optional objectives are non-blocking and mission-local; Stage 3 scope guard keeps Acts IV-V unimplemented', () => {
  const { restore } = installMockLocalStorage();
  try {
    // Verify optional objectives exist across all 3 acts
    const act1OptCount = ALL_STORY_MISSIONS.filter((m) => m.act === 1).reduce(
      (sum, m) => sum + m.steps.reduce((s, st) => s + (st.optionalObjectives?.length ?? 0), 0),
      0
    );
    const act2OptCount = ALL_STORY_MISSIONS.filter((m) => m.act === 2).reduce(
      (sum, m) => sum + m.steps.reduce((s, st) => s + (st.optionalObjectives?.length ?? 0), 0),
      0
    );
    const act3OptCount = ALL_STORY_MISSIONS.filter((m) => m.act === 3).reduce(
      (sum, m) => sum + m.steps.reduce((s, st) => s + (st.optionalObjectives?.length ?? 0), 0),
      0
    );
    assert.ok(act1OptCount >= 3, 'Act I should have Stage 2 optional objectives');
    assert.ok(act2OptCount >= 3, 'Act II should have Stage 2 optional objectives');
    assert.ok(act3OptCount >= 3, 'Act III should have Stage 2 optional objectives');

    // Trigger M13 optional objective and verify it sets missionRuntimeFlags only, never polluting StorySaveData
    const state = createExplorationState('greens_living_room', 1280, 720, 'green');
    state.story.completedMissionIds = ALL_STORY_MISSIONS.slice(0, 12).map((m) => m.id);
    assert.equal(beginStoryMission(state, 'm13_house_meeting_for_real', { immediate: true }), true);
    skipActiveStoryScene(state);

    const m13 = getStoryMissionById('m13_house_meeting_for_real');
    const opt = m13.steps[0].optionalObjectives?.[0];
    assert.ok(opt);
    state.player.x = opt.x;
    stepExploration(state, makeInput({ interactPressed: true }), 1280, 720);
    assert.equal(state.story.activeScene?.phase, 'optional_objective');
    skipActiveStoryScene(state);

    assert.equal(state.story.missionRuntimeFlags.m13_checked_board, true);
    assert.equal(
      state.story.storyFlags.m13_checked_board,
      undefined,
      'Optional objective flags must remain mission-local and never pollute canonical storyFlags'
    );

    // All five acts (M1–M30) are playable while M25 remains locked out-of-order on an Act III save
    assert.equal(ACT_4_MISSIONS.length, 6);
    assert.equal(ACT_5_MISSIONS.length, 6);
    assert.equal(STORY_ACTS.length, 5);
    assert.equal(beginStoryMission(state, 'm25_when_colours_fade', { immediate: true }), false);

    // Legacy v1 save still sanitizes cleanly with empty storyFlags
    const migrated = sanitizeStorySaveData({
      version: 1,
      activeMissionId: 'm16_two_against_the_dunes',
      activeStepIndex: 0,
      startedMissionIds: ['m16_two_against_the_dunes'],
      completedMissionIds: ALL_STORY_MISSIONS.slice(0, 15).map((m) => m.id),
      completedSideMissionIds: [],
      act1Completed: true,
      act2Completed: true,
      act3Completed: false,
    });
    assert.equal(migrated.version, 2);
    assert.equal(migrated.storyFlags.m13_house_stance, 'unrecorded');
    assert.equal(migrated.completedMissionIds.length, 15);
    assert.ok(SPECTRUM_LEAK_SAVE_KEY.length > 0);
  } finally {
    restore();
  }
});
