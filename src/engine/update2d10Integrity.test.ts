import test from 'node:test';
import assert from 'node:assert/strict';

import { FIGHTERS } from './fighters';
import { createMatchState, EMPTY_INPUT, stepSimulation } from './combat';
import { createAiBrain, computeAiInput } from './ai';
import type { FighterId, InputState } from './types';
import { COLOURITE_CAST } from '../exploration/colourites';
import { NPC_DAILY_ROUTINES } from '../exploration/npcSchedules';
import { PHYSICAL_REACTION_PROFILES } from '../exploration/physicalReactions';
import {
  beginStoryMission,
  buildExplorationHudSnapshot,
  createExplorationState,
} from '../exploration/engine';

function makeInput(overrides?: Partial<InputState>): InputState {
  return { ...EMPTY_INPUT, ...overrides };
}

function enterFightingPhase(
  p1: FighterId,
  p2: FighterId,
  opts?: { distance?: number; soulP1?: number; soulP2?: number }
) {
  const st = createMatchState({
    p1,
    p2,
    mode: 'training',
    aiDifficulty: 'dummy',
    stageType: 'flat',
    arenaTheme: 'warm_room',
    impactFrameFrequency: 'off',
  });
  st.roundPhase = 'fighting';
  st.phaseFrames = 0;
  const dist = opts?.distance ?? 180;
  st.fighters[0].x = -dist * 0.5;
  st.fighters[1].x = dist * 0.5;
  st.fighters[0].facing = 1;
  st.fighters[1].facing = -1;
  st.fighters[0].soul = opts?.soulP1 ?? 100;
  st.fighters[1].soul = opts?.soulP2 ?? 100;
  return st;
}

test('Phase 2A: Orange has strictly non-supernatural melee kit with zero projectiles', () => {
  const orange = FIGHTERS.orange;
  assert.equal(orange.signatureProjectile, undefined);

  // Neutral Special: Scrappy Windmill Flurry (physical multi-hit rush, 0 projectiles)
  const stSpecial = enterFightingPhase('orange', 'blue', { distance: 110 });
  stepSimulation(stSpecial, makeInput({ specialPressed: true }), EMPTY_INPUT);
  for (let i = 0; i < 24; i++) {
    stepSimulation(stSpecial, EMPTY_INPUT, EMPTY_INPUT);
  }
  assert.equal(stSpecial.projectiles.length, 0, 'Orange special_neutral must spawn 0 projectiles');
  assert.ok(
    stSpecial.fighters[1].hp < stSpecial.fighters[1].maxHp,
    'Orange special_neutral must still connect and deal physical damage'
  );

  // EX Neutral: EX Tantrum Dropkick (armored physical dropkick, 0 projectiles)
  const stEx = enterFightingPhase('orange', 'blue', { distance: 135 });
  stepSimulation(stEx, makeInput({ exPressed: true }), EMPTY_INPUT);
  for (let i = 0; i < 26; i++) {
    stepSimulation(stEx, EMPTY_INPUT, EMPTY_INPUT);
  }
  assert.equal(stEx.projectiles.length, 0, 'Orange ex_neutral must spawn 0 projectiles');
  assert.ok(
    stEx.fighters[1].hp < stEx.fighters[1].maxHp,
    'Orange ex_neutral must deal physical damage'
  );
});

test('Phase 2B: Red Power Steal fizzles harmlessly vs powerless Orange with partial Soul refund, and steals canon powers from others', () => {
  // Vs Orange -> no power to steal, 0 projectiles, partial Soul refund (100 - 25 + 12 = 87)
  const vsOrange = enterFightingPhase('red', 'orange', { distance: 260, soulP1: 100 });
  stepSimulation(vsOrange, makeInput({ specialPressed: true }), EMPTY_INPUT);
  for (let i = 0; i < 18; i++) {
    stepSimulation(vsOrange, EMPTY_INPUT, EMPTY_INPUT);
  }
  assert.equal(vsOrange.projectiles.length, 0, 'Red must NOT steal a projectile from powerless Orange');
  assert.ok(
    vsOrange.callouts.some((c) => c.text.includes('NO POWER TO STEAL')),
    'Red should display NO POWER TO STEAL! callout against Orange'
  );
  assert.ok(vsOrange.fighters[0].soul >= 85, `Expected partial Soul refund, got ${vsOrange.fighters[0].soul}`);

  // Vs powered opponents -> steals each fighter's canonical signature projectile
  const expectedByOpponent: Array<[FighterId, string]> = [
    ['blue', 'tk_wave'],
    ['black', 'jail_orb'],
    ['white', 'sonic_wave'],
    ['green', 'mind_pulse'],
  ];

  for (const [oppId, expectedKind] of expectedByOpponent) {
    const st = enterFightingPhase('red', oppId, { distance: 320, soulP1: 100 });
    stepSimulation(st, makeInput({ specialPressed: true }), EMPTY_INPUT);
    let spawnedKind: string | null = null;
    for (let i = 0; i < 20; i++) {
      stepSimulation(st, EMPTY_INPUT, EMPTY_INPUT);
      if (st.projectiles.length > 0) {
        spawnedKind = st.projectiles[0].kind;
        break;
      }
    }
    assert.equal(
      spawnedKind,
      expectedKind,
      `Red stealing from ${oppId} should spawn ${expectedKind}, got ${spawnedKind}`
    );
  }
});

test('Phase 2C: White uses Sonokinesis acoustic waves instead of sword blades and retains 10f parry advantage', () => {
  const white = FIGHTERS.white;
  assert.equal(white.signatureProjectile?.kind, 'sonic_wave');
  assert.ok(
    white.archetype.toLowerCase().includes('sonokinesis'),
    'White archetype should reflect canon Sonokinesis'
  );

  // Neutral Special fires sonic_wave
  const st = enterFightingPhase('white', 'blue', { distance: 300, soulP1: 100 });
  stepSimulation(st, makeInput({ specialPressed: true }), EMPTY_INPUT);
  let sawSonicWave = false;
  for (let i = 0; i < 20; i++) {
    stepSimulation(st, EMPTY_INPUT, EMPTY_INPUT);
    if (st.projectiles.some((p) => p.kind === 'sonic_wave')) {
      sawSonicWave = true;
      break;
    }
  }
  assert.equal(sawSonicWave, true, 'White neutral special should fire a sonic_wave projectile');

  // Verify White retains 10f parry window
  const parrySt = enterFightingPhase('white', 'green', { distance: 120, soulP1: 0 });
  stepSimulation(parrySt, makeInput({ block: true, blockPressed: true }), EMPTY_INPUT);
  assert.equal(parrySt.fighters[0].parryWindowFrames, 10, 'White must retain 10-frame parry window');
});

test('Phase 2D: Calm Green uses shockwave; Angry Green uses Mind Control pulse that hijacks victim movement cleanly and allows Burst escape', () => {
  // Calm Green neutral special -> shockwave (no mind control)
  const calmSt = enterFightingPhase('green', 'blue', { distance: 320, soulP1: 100 });
  calmSt.fighters[0].angryInstallFrames = 0;
  stepSimulation(calmSt, makeInput({ specialPressed: true }), EMPTY_INPUT);
  let calmKind: string | null = null;
  for (let i = 0; i < 20; i++) {
    stepSimulation(calmSt, EMPTY_INPUT, EMPTY_INPUT);
    if (calmSt.projectiles.length > 0) {
      calmKind = calmSt.projectiles[0].kind;
      break;
    }
  }
  assert.equal(calmKind, 'shockwave', 'Calm Green special_neutral should remain Ground-Pound Shockwave');

  // Angry Green neutral special -> mind_pulse that inflicts mindControlFrames on hit
  const angrySt = enterFightingPhase('green', 'blue', { distance: 260, soulP1: 100 });
  angrySt.fighters[0].angryInstallFrames = 300;
  stepSimulation(angrySt, makeInput({ specialPressed: true }), EMPTY_INPUT);
  let sawMindPulse = false;
  let blueMindControlled = false;
  for (let i = 0; i < 45; i++) {
    stepSimulation(angrySt, EMPTY_INPUT, EMPTY_INPUT);
    if (angrySt.projectiles.some((p) => p.kind === 'mind_pulse')) {
      sawMindPulse = true;
    }
    if (angrySt.fighters[1].mindControlFrames > 0) {
      blueMindControlled = true;
      break;
    }
  }
  assert.equal(sawMindPulse, true, 'Angry Green special_neutral must fire mind_pulse');
  assert.equal(blueMindControlled, true, 'Clean mind_pulse hit must apply mindControlFrames to defender');

  // Let hitstop & brief knockback hitstun settle naturally, then verify Blue walks toward Green even while holding away
  for (let i = 0; i < 16; i++) {
    stepSimulation(angrySt, EMPTY_INPUT, makeInput({ right: true }));
  }
  assert.ok(angrySt.fighters[1].mindControlFrames > 0, 'Mind Control should persist past initial hitstun');
  const startDist = Math.abs(angrySt.fighters[1].x - angrySt.fighters[0].x);
  for (let i = 0; i < 16; i++) {
    stepSimulation(angrySt, EMPTY_INPUT, makeInput({ right: true }));
  }
  const endDist = Math.abs(angrySt.fighters[1].x - angrySt.fighters[0].x);
  assert.ok(
    endDist < startDist - 18,
    `Mind-controlled fighter should walk toward controller (startDist=${startDist}, endDist=${endDist})`
  );

  // Emergency Ink Burst escapes Mind Control cleanly
  angrySt.fighters[1].mindControlFrames = 30;
  angrySt.fighters[1].burstReady = true;
  angrySt.fighters[1].soul = 100;
  stepSimulation(angrySt, EMPTY_INPUT, makeInput({ burstPressed: true }));
  assert.equal(angrySt.fighters[1].mindControlFrames, 0, 'Emergency Ink Burst must clear Mind Control');
});

test('Phase 2E: Canon Grey exists in Free Roam with schedule and reactions; non-canon Lavender and excluded Peach remain absent', () => {
  const cast = COLOURITE_CAST as Record<string, unknown>;
  assert.ok(cast.grey, 'Canon Grey must be present in COLOURITE_CAST');
  assert.equal(COLOURITE_CAST.grey.areaId, 'sandy_desert');
  assert.ok(NPC_DAILY_ROUTINES.grey, 'Canon Grey must have a daily schedule routine');
  assert.ok(PHYSICAL_REACTION_PROFILES.grey, 'Canon Grey must have physical reaction profiles');
  assert.equal(cast.lavender, undefined, 'Non-canon Lavender must NOT be added');
  assert.equal(cast.peach, undefined, 'Excluded Peach cameo must remain absent from cast');
});

test('Phase 2F: CPU brains produce deterministic results when seeded and varied matches when unseeded', () => {
  const simulateShortMatch = (seed1?: number, seed2?: number) => {
    const st = createMatchState({
      p1: 'red',
      p2: 'blue',
      mode: 'vs_ai',
      aiDifficulty: 'aggressive',
      stageType: 'flat',
      arenaTheme: 'warm_room',
      impactFrameFrequency: 'off',
    });
    st.roundPhase = 'fighting';
    st.phaseFrames = 0;
    const b1 = createAiBrain(seed1);
    const b2 = createAiBrain(seed2);
    for (let f = 0; f < 360; f++) {
      const i1 = computeAiInput(st, st.fighters[0], st.fighters[1], 'aggressive', b1);
      const i2 = computeAiInput(st, st.fighters[1], st.fighters[0], 'aggressive', b2);
      stepSimulation(st, i1, i2);
    }
    return `${st.fighters[0].hp}:${st.fighters[1].hp}:${Math.round(st.fighters[0].x)}:${Math.round(st.fighters[1].x)}`;
  };

  // Same seeds -> identical deterministic replay
  assert.equal(simulateShortMatch(12345, 67890), simulateShortMatch(12345, 67890));

  // Unseeded matches -> produce distinct trajectories
  const unseededSignatures = new Set<string>();
  for (let i = 0; i < 6; i++) {
    unseededSignatures.add(simulateShortMatch());
  }
  assert.ok(
    unseededSignatures.size >= 3,
    `Expected varied unseeded CPU match trajectories, got only ${unseededSignatures.size} unique`
  );
});

test('Phase 4B: Standalone Free Roam does not auto-activate Mission 1 while Story Campaign remains intact', () => {
  // Standalone Free Roam mode starts with no active story mission
  const freeRoam = createExplorationState('greens_living_room', 1280, 720, 'green', {
    freeRoamOnly: true,
  });
  assert.equal(freeRoam.freeRoamMode, true);
  assert.equal(freeRoam.story.activeMissionId, null);
  const freeRoamHud = buildExplorationHudSnapshot(freeRoam);
  assert.equal(freeRoamHud.story.activeMissionId, null);

  // Starting a mission manually from Journal seamlessly exits freeRoamMode
  const started = beginStoryMission(freeRoam, 'm1_rent_day_static_shock', { immediate: true });
  assert.equal(started, true);
  assert.equal(freeRoam.freeRoamMode, false);
  assert.equal(freeRoam.story.activeMissionId, 'm1_rent_day_static_shock');

  // Default createExplorationState (Story Campaign path) still loads Mission 1 normally
  const storyMode = createExplorationState('greens_living_room', 1280, 720, 'green');
  assert.equal(storyMode.freeRoamMode, false);
  assert.equal(storyMode.story.activeMissionId, 'm1_rent_day_static_shock');
});
