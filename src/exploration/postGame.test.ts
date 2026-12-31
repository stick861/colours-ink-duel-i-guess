import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  createDefaultPostGameSave,
  createWaffleCupSprintRuntime,
  equipPostGameBadge,
  findCutsceneTheaterEntry,
  getCutsceneTheaterCatalog,
  getPostGameBossById,
  getPostGameBossRematches,
  getPostGameFinaleMissionTitle,
  getPostGameUnlockSummary,
  isPostGameUnlocked,
  POST_GAME_KEEPSAKES,
  POST_GAME_SAVE_KEY,
  POST_GAME_UNLOCK_MISSION_ID,
  recordBossRematchVictory,
  recordCutsceneReplay,
  recordWaffleCupSprintCompletion,
  resolvePostGameNpcDialogue,
  sanitizePostGameSaveData,
  stepWaffleCupSprintRuntime,
  WAFFLE_CUP_SPRINT_COURSE,
} from './postGame';
import {
  ALL_STORY_MISSIONS,
  createDefaultStorySave,
  sanitizeStorySaveData,
} from './story/save';
import {
  buildExplorationHudSnapshot,
  cancelWaffleCupSprint,
  closePostGameTheater,
  createExplorationState,
  launchTheaterCutscene,
  openPostGameTheater,
  recordPostGameBossRematchWin,
  selectPostGameBadge,
  skipActiveStoryScene,
  startWaffleCupSprint,
  stepExploration,
} from './engine';
import { beat } from './story/beat';
import { ExplorationInputState } from './types';

const IDLE_INPUT: ExplorationInputState = {
  left: false,
  right: false,
  down: false,
  sprint: false,
  jump: false,
  jumpPressed: false,
  interactPressed: false,
  nudgePressed: false,
};

test('Post-Game Living Town unlock gates strictly on Mission 30 completion', () => {
  const fresh = createDefaultStorySave();
  assert.equal(isPostGameUnlocked(fresh), false);

  const act4Only = {
    act5Completed: false,
    completedMissionIds: ALL_STORY_MISSIONS.filter((m) => m.missionNumber < 30).map((m) => m.id),
  };
  assert.equal(isPostGameUnlocked(act4Only), false);

  const m30Done = {
    act5Completed: true,
    completedMissionIds: [POST_GAME_UNLOCK_MISSION_ID],
  };
  assert.equal(isPostGameUnlocked(m30Done), true);
  assert.equal(getPostGameFinaleMissionTitle(), 'Full Spectrum');
});

test('Post-Game Boss Rematch catalog exposes all 6 canonical Boss Duels (M5/M9/M12/M18/M24/M30)', () => {
  const bosses = getPostGameBossRematches();
  assert.equal(bosses.length, 6);
  assert.deepEqual(
    bosses.map((b) => [b.missionNumber, b.opponentId]),
    [
      [5, 'red'],
      [9, 'black'],
      [12, 'white'],
      [18, 'white'],
      [24, 'green'],
      [30, 'white'],
    ]
  );

  for (const boss of bosses) {
    assert.equal(boss.sparSpec.isBoss, true);
    assert.ok(boss.bossTitle.length > 0);
    assert.equal(getPostGameBossById(boss.id)?.missionId, boss.missionId);
  }
});

test('Post-Game Cutscene Theater covers all 5 Acts and replays standalone scenes without mutating campaign state', () => {
  const catalog = getCutsceneTheaterCatalog();
  assert.ok(catalog.length >= 30, 'Should include all mission openings plus showdowns/finales');
  for (const act of [1, 2, 3, 4, 5] as const) {
    assert.ok(
      catalog.some((entry) => entry.act === act),
      `Act ${act} must be represented in Cutscene Theater`
    );
  }

  const m25Entry = findCutsceneTheaterEntry('m25_opening');
  assert.ok(m25Entry, 'Act V M25 opening scene should exist in Cutscene Theater');

  const state = createExplorationState('neighbourhood_street', 1280, 720, 'green');
  // Locked before M30
  assert.equal(openPostGameTheater(state), false);
  assert.equal(launchTheaterCutscene(state, m25Entry.sceneId), false);

  // Unlock post-game via M30 completion
  state.story.completedMissionIds = ALL_STORY_MISSIONS.map((m) => m.id);
  state.story.act5Completed = true;
  state.story.storyFlags = { m13_house_stance: 'house_united' };
  const prevMissionCount = state.story.completedMissionIds.length;

  assert.equal(openPostGameTheater(state), true);
  assert.equal(state.postGameTheaterOpen, true);

  assert.equal(launchTheaterCutscene(state, m25Entry.sceneId), true);
  assert.equal(state.postGameTheaterOpen, false);
  assert.equal(state.story.activeScene?.scene.id, m25Entry.sceneId);
  assert.equal(state.story.activeScene?.phase, 'standalone');
  assert.ok(state.postGameProgress.replayedSceneIds.includes(m25Entry.sceneId));

  // Skip cleanly back to exploration without altering campaign progress or flags
  skipActiveStoryScene(state);
  assert.equal(state.story.activeScene, null);
  assert.equal(state.story.completedMissionIds.length, prevMissionCount);
  assert.deepEqual(state.story.storyFlags, { m13_house_stance: 'house_united' });
  closePostGameTheater(state);
});

test('Boss Rematch victories unlock Contender and Six Crowns keepsakes and track highest difficulty', () => {
  let save = sanitizePostGameSaveData(createDefaultPostGameSave(), true);
  assert.deepEqual(save.unlockedKeepsakeIds, ['pg_spectrum_crest']);

  const r1 = recordBossRematchVictory(save, 'boss_m5_red', 'relaxed', true);
  save = r1.save;
  assert.ok(r1.newlyUnlockedKeepsakes.includes('pg_boss_contender'));
  assert.equal(save.bossRematchWins.boss_m5_red, 1);
  assert.equal(save.bossRematchBestDifficulty.boss_m5_red, 'relaxed');

  // Beating same boss on Hard upgrades best difficulty, never downgrades on Relaxed
  const r2 = recordBossRematchVictory(save, 'boss_m5_red', 'hard', true);
  save = r2.save;
  assert.equal(save.bossRematchBestDifficulty.boss_m5_red, 'hard');
  const r3 = recordBossRematchVictory(save, 'boss_m5_red', 'relaxed', true);
  save = r3.save;
  assert.equal(save.bossRematchBestDifficulty.boss_m5_red, 'hard');
  assert.equal(save.bossRematchWins.boss_m5_red, 3);

  // Beat remaining 5 bosses to unlock pg_six_crowns
  for (const bossId of [
    'boss_m9_black',
    'boss_m12_white',
    'boss_m18_white',
    'boss_m24_green',
    'boss_m30_white',
  ] as const) {
    save = recordBossRematchVictory(save, bossId, 'standard', true).save;
  }
  assert.ok(save.unlockedKeepsakeIds.includes('pg_six_crowns'));

  // Equip & unequip badge safely
  save = equipPostGameBadge(save, 'pg_six_crowns');
  assert.equal(save.equippedBadgeId, 'pg_six_crowns');
  save = equipPostGameBadge(save, null);
  assert.equal(save.equippedBadgeId, null);

  // Replay tracking stays deduplicated
  save = recordCutsceneReplay(save, 'm30_ending');
  save = recordCutsceneReplay(save, 'm30_ending');
  assert.deepEqual(save.replayedSceneIds, ['m30_ending']);

  const summary = getPostGameUnlockSummary(
    { act5Completed: true, completedMissionIds: [POST_GAME_UNLOCK_MISSION_ID] },
    save
  );
  assert.equal(summary.unlocked, true);
  assert.equal(summary.bossesClearedCount, 6);
  assert.equal(summary.totalKeepsakes, POST_GAME_KEEPSAKES.length);
});

test('Silver Waffle Cup Sprint completes 6 checkpoints, awards Gold & keepsakes, and persists PB cleanly', () => {
  assert.equal(WAFFLE_CUP_SPRINT_COURSE.checkpoints.length, 6);
  let rt = createWaffleCupSprintRuntime();
  assert.equal(rt.status, 'active');

  let completed = false;
  for (const cp of WAFFLE_CUP_SPRINT_COURSE.checkpoints) {
    const step = stepWaffleCupSprintRuntime(rt, cp.x, cp.y + 46);
    rt = step.runtime;
    assert.equal(step.hitCheckpoint?.id, cp.id);
    if (step.justCompleted) {
      completed = true;
    }
  }
  assert.equal(completed, true);
  assert.equal(rt.status, 'completed');
  assert.ok(rt.finishedTimeMs !== null && rt.finishedTimeMs <= 14500);
  assert.equal(rt.earnedMedal, 'gold');

  // Record completion & verify keepsake unlocks
  const base = sanitizePostGameSaveData(createDefaultPostGameSave(), true);
  const rec = recordWaffleCupSprintCompletion(base, 12800, 'green', true);
  assert.equal(rec.isNewBest, true);
  assert.equal(rec.earnedMedal, 'gold');
  assert.ok(rec.newlyUnlockedKeepsakes.includes('pg_waffle_pin'));
  assert.ok(rec.newlyUnlockedKeepsakes.includes('pg_golden_iron'));

  // Engine integration: start, step, cancel, and HUD snapshot
  const state = createExplorationState('greens_living_room', 1280, 720, 'green');
  assert.equal(startWaffleCupSprint(state), false, 'Locked before M30');

  state.story.completedMissionIds = [POST_GAME_UNLOCK_MISSION_ID];
  state.story.act5Completed = true;
  assert.equal(startWaffleCupSprint(state), true);
  assert.equal(state.areaId, 'neighbourhood_street');
  assert.ok(state.waffleSprint !== null);

  stepExploration(state, IDLE_INPUT, 1280, 720);
  assert.ok((state.waffleSprint?.elapsedFrames ?? 0) >= 1);

  const hud = buildExplorationHudSnapshot(state);
  assert.equal(hud.postGameUnlocked, true);
  assert.ok(hud.waffleSprint !== null);

  recordPostGameBossRematchWin(state, 'boss_m30_white', 'standard');
  selectPostGameBadge(state, 'pg_boss_contender');
  assert.equal(state.postGameProgress.equippedBadgeId, 'pg_boss_contender');

  cancelWaffleCupSprint(state);
  assert.equal(state.waffleSprint, null);
});

test('Post-M30 NPC banter covers finale references and preserves strict canon & British English', () => {
  const white = resolvePostGameNpcDialogue({
    npcId: 'white',
    avatarId: 'green',
    areaId: 'neighbourhood_street',
    variantIndex: 0,
  });
  assert.ok(white && white.length === 2);
  assert.match(white[0].text, /No machines/i);
  assert.match(white[1].text, /iron your shirt/i);

  const green = resolvePostGameNpcDialogue({
    npcId: 'green',
    avatarId: 'blue',
    areaId: 'greens_living_room',
    variantIndex: 0,
  });
  assert.ok(green && green.some((l) => l.text.includes('£54.99') && /waffle/i.test(l.text)));

  const silver = resolvePostGameNpcDialogue({
    npcId: 'silver',
    avatarId: 'green',
    areaId: 'neighbourhood_street',
    variantIndex: 0,
  });
  assert.ok(silver && silver.some((l) => /Waffle Cup Sprint/i.test(l.text)));

  const teal = resolvePostGameNpcDialogue({
    npcId: 'teal',
    avatarId: 'green',
    areaId: 'neighbourhood_street',
    variantIndex: 0,
  });
  assert.ok(teal && teal.some((l) => l.text.includes('£300') && /fines/i.test(l.text)));

  const orange = resolvePostGameNpcDialogue({
    npcId: 'orange',
    avatarId: 'green',
    areaId: 'neighbourhood_street',
    variantIndex: 0,
  });
  assert.ok(orange && orange.some((l) => /No fancy superpowers/i.test(l.text)));
  assert.ok(orange && orange.some((l) => /Not shockproof/i.test(l.text)));

  const grey = resolvePostGameNpcDialogue({
    npcId: 'grey',
    avatarId: 'green',
    areaId: 'neighbourhood_street',
    variantIndex: 0,
  });
  assert.ok(grey && grey.some((l) => /sideline/i.test(l.text)));

  // Odd variant cycles yield null so regular dialogue stays reachable
  assert.equal(
    resolvePostGameNpcDialogue({
      npcId: 'white',
      avatarId: 'green',
      areaId: 'neighbourhood_street',
      variantIndex: 1,
    }),
    null
  );
});

test('Isolated Post-Game storage preserves save.ts v1->v2 migration and trims redundant (Radio)/(Intercom) speakerName suffix', () => {
  // Confirm v1 save migration in save.ts remains completely backwards compatible
  const legacyV1 = sanitizeStorySaveData({
    version: 1,
    completedMissionIds: ['m1_rent_day_static_shock', 'm2_dont_touch_glowing_thing'],
    storyFlags: { m13_house_stance: 'house_united' },
  });
  assert.equal(legacyV1.version, 2);
  assert.equal(legacyV1.completedMissionIds.length, 2);
  assert.notEqual(POST_GAME_SAVE_KEY, 'colours_spectrum_leak_save_v1');

  // Verify beat() trims redundant parenthetical suffix while keeping delivery metadata for adjacent badge
  const radioBeat = beat(
    'turquoise',
    'excited',
    'happy',
    'Turquoise crackles across the hand radio.',
    'Signal loud and clear.',
    { delivery: 'radio' }
  );
  assert.equal(radioBeat.speakerName, 'Turquoise');
  assert.equal(radioBeat.delivery, 'radio');
  assert.equal(radioBeat.isIntercom, true);

  const intercomBeat = beat(
    'teal',
    'neutral',
    'focused',
    'Judge Teal speaks over the hall speaker.',
    'Order in the hall.',
    { delivery: 'intercom' }
  );
  assert.equal(intercomBeat.speakerName, 'Judge Teal');
  assert.equal(intercomBeat.delivery, 'intercom');
  assert.equal(intercomBeat.isIntercom, true);

  // Guardrail: activityRenderer.ts stays strictly lineless (zero .stroke() / .strokeRect())
  const rendererSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/exploration/activityRenderer.ts'),
    'utf8'
  );
  assert.equal(rendererSrc.includes('.stroke('), false);
  assert.equal(rendererSrc.includes('.strokeRect('), false);
});
