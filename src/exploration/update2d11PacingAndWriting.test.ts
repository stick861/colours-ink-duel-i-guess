import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_STORY_MISSIONS,
  STORY_ACTS,
  STORY_SCENE_CONTINUITY_DIRECTIVES,
  TOTAL_CAMPAIGN_MISSIONS,
} from './story';
import { StoryCutsceneBeat, StoryMissionDefinition, StorySceneDefinition } from './types';

function collectMissionScenes(mission: StoryMissionDefinition): StorySceneDefinition[] {
  const scenes: StorySceneDefinition[] = [mission.openingScene];
  for (const step of mission.steps) {
    scenes.push(step.scene);
    if (step.postChaseScene) scenes.push(step.postChaseScene);
    if (step.postSparScene) scenes.push(step.postSparScene);
    for (const opt of step.optionalObjectives ?? []) {
      if (opt.scene) scenes.push(opt.scene);
    }
  }
  return scenes;
}

function collectBeatLines(beat: StoryCutsceneBeat): string[] {
  const out: string[] = [beat.line];
  if (beat.lineByFlag) {
    out.push(...Object.values(beat.lineByFlag.variants));
  }
  for (const ch of beat.choices ?? []) {
    out.push(ch.responseBeat.line);
    if (ch.responseBeat.lineByFlag) {
      out.push(...Object.values(ch.responseBeat.lineByFlag.variants));
    }
    for (const fb of ch.followUpBeats ?? []) {
      out.push(fb.line);
    }
  }
  return out;
}

describe('Pacing, Combat-Density & Cutscene-Writing Pass (M1–M30)', () => {
  it('1. maintains 30/30 playable missions with balanced combat density (17 combat / 13 non-combat) and max streak <= 2', () => {
    assert.equal(ALL_STORY_MISSIONS.length, TOTAL_CAMPAIGN_MISSIONS);
    assert.equal(ALL_STORY_MISSIONS.length, 30);

    const combatMissionNumbers: number[] = [];
    const nonCombatMissionNumbers: number[] = [];
    const bossMissionNumbers: number[] = [];

    let streak = 0;
    let maxStreak = 0;

    for (const mission of ALL_STORY_MISSIONS) {
      const hasCombat = mission.steps.some((step) => Boolean(step.triggersSpar));
      const hasBoss = mission.steps.some((step) => Boolean(step.triggersSpar?.isBoss));
      if (hasCombat) {
        combatMissionNumbers.push(mission.missionNumber);
        streak += 1;
        maxStreak = Math.max(maxStreak, streak);
      } else {
        nonCombatMissionNumbers.push(mission.missionNumber);
        streak = 0;
      }
      if (hasBoss) {
        bossMissionNumbers.push(mission.missionNumber);
      }
    }

    assert.equal(combatMissionNumbers.length, 17, `Expected 17 combat missions, got ${combatMissionNumbers.join(',')}`);
    assert.equal(nonCombatMissionNumbers.length, 13, `Expected 13 non-combat missions, got ${nonCombatMissionNumbers.join(',')}`);
    assert.deepEqual(nonCombatMissionNumbers, [2, 4, 7, 10, 11, 14, 17, 19, 21, 23, 25, 27, 29]);
    assert.deepEqual(bossMissionNumbers, [5, 9, 12, 18, 24, 30]);
    assert.ok(maxStreak <= 2, `Expected max consecutive combat streak <= 2, got ${maxStreak}`);

    // Every act has 3–4 combat missions (no wall-to-wall 6/6 fighting)
    for (const actDef of STORY_ACTS) {
      const actMissions = ALL_STORY_MISSIONS.filter((m) => m.act === actDef.actNumber);
      const actCombatCount = actMissions.filter((m) => m.steps.some((s) => Boolean(s.triggersSpar))).length;
      assert.ok(
        actCombatCount >= 3 && actCombatCount <= 4,
        `Act ${actDef.actNumber} combat count ${actCombatCount} should stay in 3..4`
      );
    }
  });

  it('2. eliminates confusing technical jargon, keeps dialogue <= 128 chars, British English, and valid continuity keys', () => {
    const bannedJargon = /\b(acoustic splitter|counter-harmonic|exclusion header|cipher shard|diagnostic bounce|overdrive installation)\b/i;
    const usSpelling = /\b(organizes|realizes|practicing|stabilize|stabilized|tires|meters|honor|curb|color|colors)\b/i;

    const allSceneIds = new Set<string>();

    for (const mission of ALL_STORY_MISSIONS) {
      for (const scene of collectMissionScenes(mission)) {
        allSceneIds.add(scene.id);
        for (const beat of scene.beats) {
          for (const line of collectBeatLines(beat)) {
            assert.ok(
              line.length <= 128,
              `${mission.id}/${scene.id} dialogue exceeds 128 chars (${line.length}): ${line}`
            );
            assert.equal(
              bannedJargon.test(line),
              false,
              `${mission.id}/${scene.id} contains banned jargon: ${line}`
            );
            assert.equal(
              usSpelling.test(line),
              false,
              `${mission.id}/${scene.id} contains US spelling: ${line}`
            );
          }

          // Remote/intercom speakers must never be staged physically as on-stage actors
          if (beat.delivery === 'radio' || beat.delivery === 'intercom' || beat.isIntercom) {
            assert.equal(
              scene.actors.some((a) => a.id === beat.speakerId),
              false,
              `Remote speaker ${beat.speakerId} must stay off-stage in ${scene.id}`
            );
          }
        }
      }
    }

    // Every continuity directive key must reference an actual existing scene ID (no orphaned post-spar keys!)
    for (const sceneId of Object.keys(STORY_SCENE_CONTINUITY_DIRECTIVES)) {
      assert.ok(
        allSceneIds.has(sceneId),
        `STORY_SCENE_CONTINUITY_DIRECTIVES contains orphaned scene key: ${sceneId}`
      );
    }
  });
});
