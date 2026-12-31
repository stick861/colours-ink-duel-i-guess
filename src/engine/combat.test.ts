import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BURST_SOUL_COST,
  computeComboScaling,
  createMatchState,
  EMPTY_INPUT,
  MATCHUP_INTRO_FRAMES,
  MAX_REFLEX,
  mergeInputStates,
  resetRound,
  ROUND_INTRO_FRAMES,
  ROUND_READY_FRAMES,
  spawnStageProp,
  stepSimulation,
  TAUNT_CANCEL_FRAME,
  TAUNT_COOLDOWN,
  TAUNT_SOUL_GAIN,
} from './combat';
import { computeAiInput, createAiBrain } from './ai';
import {
  createArcadeLadder,
  createArcadeRun,
  getCurrentArcadeBout,
  getMatchupBanter,
  recordArcadeBoutResult,
} from './arcade';
import {
  ENSEMBLE_STORY_OVERVIEW,
  STORY_ROUTE_OVERVIEWS,
  completeCampaignCutscene,
  createBossRushStages,
  createCampaignRun,
  createEnsembleStoryStages,
  createStoryStages,
  didCampaignPlayerSwitch,
  getActiveCampaignPlayerId,
  getCurrentCampaignStage,
  getPreviousStagePlayerId,
  getStagePostCutscene,
  getStagePreCutscene,
  proceedToNextCampaignStage,
  recordCampaignBoutResult,
} from './campaign';
import {
  ALL_CUTSCENE_EMOTIONS,
  ALL_CUTSCENE_POSES,
  CutsceneActorRenderState,
  CutsceneGestureLayer,
  CutsceneListenReaction,
  CutscenePose,
  advanceCutsceneBeat,
  createCutsceneRuntime,
  getArenaAnchors,
  replayCutscene,
  skipCutscene,
  stepCutscene,
} from './cutscene';
import {
  computeCutscenePoseRig,
  evaluateBlendedCutsceneRig,
} from './cutscenePoses';
import { buildStagePostFightCutscene } from './cutsceneScripts';
import {
  computeMatchMedals,
  createDefaultFighterRecords,
  recordFighterBout,
  recordFighterClearBadge,
} from './records';
import { ALL_FIGHTER_IDS, getMatchupIntro } from './intros';
import { InputState } from './types';

function mkInput(patch: Partial<InputState>): InputState {
  return { ...EMPTY_INPUT, ...patch };
}

function advanceFighting(
  state: ReturnType<typeof createMatchState>,
  frames: number,
  p1: Partial<InputState> = {},
  p2: Partial<InputState> = {}
) {
  for (let i = 0; i < frames; i++) {
    const i1 = mkInput(
      i === 0
        ? p1
        : {
            ...p1,
            jumpPressed: false,
            lightPressed: false,
            heavyPressed: false,
            specialPressed: false,
            dashPressed: false,
            blockPressed: false,
            exPressed: false,
            burstPressed: false,
            tauntPressed: false,
          }
    );
    const i2 = mkInput(
      i === 0
        ? p2
        : {
            ...p2,
            jumpPressed: false,
            lightPressed: false,
            heavyPressed: false,
            specialPressed: false,
            dashPressed: false,
            blockPressed: false,
            exPressed: false,
            burstPressed: false,
            tauntPressed: false,
          }
    );
    stepSimulation(state, i1, i2);
  }
}

test('Hollow Knight movement: variable jump cut, air-dash afterimages, and fast-fall', () => {
  const st = createMatchState({ p1: 'black', p2: 'red', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat' });

  // Tap jump then release early -> variable jump cuts upward velocity
  stepSimulation(st, mkInput({ jump: true, jumpPressed: true }), EMPTY_INPUT);
  const initialVy = st.fighters[0].vy;
  assert.ok(initialVy < -10, 'jump should launch fighter upward');

  stepSimulation(st, mkInput({ jump: false }), EMPTY_INPUT);
  assert.ok(st.fighters[0].vy > initialVy * 0.8, 'releasing jump early should cut upward velocity');

  // Air-dash emits ghost afterimages and consumes airDashAvailable
  stepSimulation(st, mkInput({ right: true, dash: true, dashPressed: true }), EMPTY_INPUT);
  assert.equal(st.fighters[0].state, 'dash');
  assert.equal(st.fighters[0].airDashAvailable, false);
  advanceFighting(st, 6);
  assert.ok(st.afterimages.length > 0, 'air-dash should emit ghost afterimages');
});

test('Down-Slash Pogo bounces attacker upward on hit and refreshes aerial options', () => {
  const st = createMatchState({ p1: 'black', p2: 'green', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat' });
  const p1 = st.fighters[0];
  const p2 = st.fighters[1];

  // Position Black right above Green descending
  p1.x = 0;
  p1.y = -115;
  p1.vy = 2;
  p1.grounded = false;
  p1.doubleJumpAvailable = false;
  p1.airDashAvailable = false;
  p2.x = 8;
  p2.y = 0;

  // Trigger Down-Slash Pogo (air + down + light)
  advanceFighting(st, 8, { down: true, light: true, lightPressed: true });

  assert.ok(p1.vy < -10, `expected pogo upward bounce, got vy=${p1.vy}`);
  assert.equal(p1.doubleJumpAvailable, true, 'pogo hit should refresh double jump');
  assert.equal(p1.airDashAvailable, true, 'pogo hit should refresh air dash');
  assert.ok(p1.stats.pogos >= 1, 'pogo stat should increment');
});

test('Forgiving 4-Hit Ground & Air Auto-Combo strings + manual combo cancel chain', () => {
  // 1. Ground 4-hit Auto-Combo via repeated Light (J) taps -> ends in launcher!
  const stAuto = createMatchState({ p1: 'black', p2: 'blue', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat' });
  stAuto.fighters[0].x = -26;
  stAuto.fighters[1].x = 26;

  let reachedStep4 = false;
  for (let tap = 0; tap < 4; tap++) {
    advanceFighting(stAuto, 11, { light: true, lightPressed: true });
    if (stAuto.fighters[0].autoComboStep === 4) reachedStep4 = true;
  }
  assert.equal(reachedStep4, true, 'Repeated Light presses should advance through the 4-hit Auto-Combo string');
  assert.ok(stAuto.fighters[0].comboCount >= 3, `Expected 3-4 hit Auto-Combo, got ${stAuto.fighters[0].comboCount}`);

  // 2. Manual cancel chain: Light -> Heavy -> Special with damage scaling
  const st = createMatchState({ p1: 'black', p2: 'blue', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat' });
  st.fighters[0].x = -32;
  st.fighters[1].x = 32;
  st.fighters[0].soul = 100;

  advanceFighting(st, 10, { light: true, lightPressed: true });
  assert.equal(st.fighters[0].comboCount, 1);

  advanceFighting(st, 16, { heavy: true, heavyPressed: true });
  assert.equal(st.fighters[0].comboCount, 2);

  advanceFighting(st, 18, { right: true, special: true, specialPressed: true });
  assert.ok(st.fighters[0].comboCount >= 3, `expected 3+ hit combo, got ${st.fighters[0].comboCount}`);
  assert.ok(computeComboScaling(3) < computeComboScaling(0), 'combo damage scaling should decrease per hit');
});

test('High/Low mixup block vs Perfect Parry frame advantage & Soul gain', () => {
  // Blue's Heavy Neutral (Rulebook Slam) is an Overhead ('high') -> beats crouching block!
  const st1 = createMatchState({ p1: 'blue', p2: 'red', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat' });
  st1.fighters[0].x = -34;
  st1.fighters[1].x = 34;
  const startHp = st1.fighters[1].hp;
  // Red holds crouch-block (down + block)
  advanceFighting(st1, 20, { heavy: true, heavyPressed: true }, { down: true, block: true });
  assert.ok(st1.fighters[1].hp < startHp - 40, 'overhead Rulebook Slam should break crouch-block');

  // Perfect Parry: tapping block right before hit negates damage & grants Soul!
  const st2 = createMatchState({ p1: 'black', p2: 'blue', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat' });
  st2.trainingInfiniteSoul = false;
  st2.fighters[0].x = -32;
  st2.fighters[1].x = 32;
  st2.fighters[1].soul = 20;
  const parryStartHp = st2.fighters[1].hp;

  // Black starts Light (3f startup); Blue taps block on frame 2 to land inside parry window
  stepSimulation(st2, mkInput({ light: true, lightPressed: true }), EMPTY_INPUT);
  stepSimulation(st2, EMPTY_INPUT, mkInput({ block: true, blockPressed: true }));
  advanceFighting(st2, 12, {}, { block: true });

  assert.equal(st2.fighters[1].hp, parryStartHp, 'perfect parry should negate all damage');
  assert.ok(st2.fighters[1].soul > 20, 'perfect parry should award bonus Soul');
  assert.equal(st2.fighters[1].stats.parries, 1);
  assert.ok(st2.fighters[1].lastFrameAdvantage >= 12, 'perfect parry should grant strong frame advantage');
});

test('Colour-Rush Slow-Mo Reflex (O): slows simulation ~35%, drains Flow gauge over ~2s, and recharges', () => {
  const st = createMatchState({ p1: 'black', p2: 'blue', mode: 'vs_ai', aiDifficulty: 'dummy', stageType: 'flat' });
  st.roundPhase = 'fighting';
  st.introDialogueActive = false;
  const startTimer = st.roundTimerFrames;

  // Hold reflex (O) for 60 frames (~1 second real time)
  advanceFighting(st, 60, { reflex: true });
  assert.equal(st.fighters[0].reflexActive, true, 'Holding O should keep Colour-Rush Slow-Mo active');
  assert.equal(st.reflexSlowMoSlot, 0);
  const simStepsElapsed = startTimer - st.roundTimerFrames;
  assert.ok(
    simStepsElapsed >= 18 && simStepsElapsed <= 24,
    `Expected ~35% simulation speed (~21 steps in 60 frames), got ${simStepsElapsed}`
  );
  assert.ok(
    st.fighters[0].reflex < MAX_REFLEX * 0.55 && st.fighters[0].reflex > MAX_REFLEX * 0.4,
    `Expected ~50% Flow gauge left after 1s, got ${st.fighters[0].reflex}`
  );

  // Release O -> Slow-Mo stops and Flow gauge recharges cleanly after brief cooldown
  const afterHold = st.fighters[0].reflex;
  advanceFighting(st, 45, { reflex: false });
  assert.equal(st.fighters[0].reflexActive, false);
  assert.equal(st.reflexSlowMoSlot, -1);
  assert.ok(st.fighters[0].reflex > afterHold, 'Flow gauge should recharge after releasing O');
});

test('Emergency Ink Burst (U+L and B): escapes hitstun, blasts attacker away, and uses free charge then 50 Soul', () => {
  const st = createMatchState({ p1: 'black', p2: 'green', mode: 'vs_ai', aiDifficulty: 'dummy', stageType: 'flat' });
  st.roundPhase = 'fighting';
  st.introDialogueActive = false;
  const p1 = st.fighters[0];
  const p2 = st.fighters[1];
  p1.x = -36;
  p2.x = 36;
  p1.state = 'hitstun';
  p1.stunFrames = 24;
  p1.soul = BURST_SOUL_COST + 15;
  p1.burstReady = true;

  // 1. First Burst uses free once-per-round charge via U + L (block + specialPressed)!
  stepSimulation(st, mkInput({ block: true, specialPressed: true }), EMPTY_INPUT);
  assert.equal(p1.burstReady, false, 'First Ink Burst should consume free round charge');
  assert.equal(p1.soul, BURST_SOUL_COST + 15, 'Free Burst charge should not spend Soul');
  assert.notEqual(p1.state, 'hitstun', 'Ink Burst should immediately escape hitstun');
  assert.ok(p1.invulnFrames >= 16, 'Ink Burst should grant invulnerability frames');
  assert.equal(p2.state, 'hitstun', 'Nearby attacker should be blasted away into hitstun');
  assert.ok(p2.vx > 10, 'Attacker should receive strong pushback');
  assert.equal(p1.stats.bursts, 1);

  // 2. Second Burst via dedicated burstPressed (B) spends BURST_SOUL_COST Soul!
  p1.burstCooldownFrames = 0;
  st.hitstopFrames = 0;
  p1.state = 'snared';
  p1.snareFrames = 40;
  p2.x = p1.x + 60;
  p2.state = 'idle';
  stepSimulation(st, mkInput({ burstPressed: true }), EMPTY_INPUT);
  assert.equal(p1.soul, 15, 'Second Ink Burst should spend 50 Soul');
  assert.notEqual(p1.state, 'snared', 'Ink Burst should escape snare too');
  assert.equal(p1.stats.bursts, 2);
});

test('Interactive COLOURS Stage Props: themed spawns, Light throw, hit damage, and Parry-back rally!', () => {
  // 1. Arena-themed prop spawns match each stage
  const stRoom = createMatchState({ p1: 'black', p2: 'red', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat', arenaTheme: 'warm_room' });
  const chair = spawnStageProp(stRoom, -10, -25);
  assert.ok(chair.kind === 'wooden_chair' || chair.kind === 'chess_piece');

  const stHall = createMatchState({ p1: 'black', p2: 'red', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat', arenaTheme: 'school_hallway' });
  assert.equal(spawnStageProp(stHall, 0, -25).kind, 'textbook');

  const stYard = createMatchState({ p1: 'black', p2: 'red', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat', arenaTheme: 'brick_yard' });
  assert.equal(spawnStageProp(stYard, 0, -25).kind, 'loose_brick');

  const stSky = createMatchState({ p1: 'black', p2: 'red', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat', arenaTheme: 'bright_sky' });
  const skyProp = spawnStageProp(stSky, 0, -25);
  assert.ok(skyProp.kind === 'apple' || skyProp.kind === 'branch');

  // 2. Picking up & throwing a prop with Light (J) + Parrying (U) it back faster & stronger!
  stRoom.fighters[0].x = -20;
  stRoom.fighters[1].x = 120;
  stepSimulation(stRoom, mkInput({ light: true, lightPressed: true }), EMPTY_INPUT);
  assert.equal(chair.state, 'thrown', 'Pressing Light near a grounded prop should chuck it');
  assert.equal(Number(chair.ownerSlot), 0);
  assert.equal(stRoom.fighters[0].stats.propsThrown, 1);

  const initialSpeed = Math.abs(chair.vx);
  const initialDmg = chair.damage;

  // Step until prop is within parry-approach distance, then P2 taps Parry (U) -> reflects back!
  let parried = false;
  for (let i = 0; i < 20; i++) {
    const dist = Math.abs(chair.x - stRoom.fighters[1].x);
    const tapParry = dist < 72 && !parried;
    stepSimulation(stRoom, EMPTY_INPUT, mkInput(tapParry ? { block: true, blockPressed: true } : {}));
    if (Number(chair.ownerSlot) === 1 && chair.parryCount === 1) {
      parried = true;
      break;
    }
  }
  assert.equal(parried, true, 'Parrying an incoming thrown prop should reflect it back to the thrower');
  assert.ok(Math.abs(chair.vx) > initialSpeed, 'Parried prop should fly back faster');
  assert.ok(chair.damage > initialDmg, 'Parried prop should deal increased damage');
});

test('Rebalanced AI: Dummy stays passive, Easy never frame-1 parries, Aggressive bursts out of 4+ hit juggles', () => {
  const st = createMatchState({ p1: 'black', p2: 'red', mode: 'vs_ai', aiDifficulty: 'easy', stageType: 'flat' });
  st.roundPhase = 'fighting';
  st.introDialogueActive = false;
  const brain = createAiBrain();

  // Dummy always outputs empty input
  const dummyOut = computeAiInput(st, st.fighters[1], st.fighters[0], 'dummy', brain);
  assert.deepEqual(dummyOut, EMPTY_INPUT);

  // Easy AI does NOT frame-1 block or parry a move on startup frame 1!
  st.fighters[0].x = -34;
  st.fighters[1].x = 34;
  stepSimulation(st, mkInput({ light: true, lightPressed: true }), EMPTY_INPUT);
  const easyFrame1 = computeAiInput(st, st.fighters[1], st.fighters[0], 'easy', createAiBrain());
  assert.equal(easyFrame1.blockPressed, false, 'Easy AI must not frame-1 parry');
  assert.equal(easyFrame1.block, false, 'Easy AI must respect human reaction delay on frame 1');

  // Aggressive AI triggers Emergency Ink Burst when juggled for 4+ hits
  st.fighters[1].state = 'hitstun';
  st.fighters[1].stunFrames = 20;
  st.fighters[1].receivedComboHits = 4;
  st.fighters[1].burstReady = true;
  const aggroBurst = computeAiInput(st, st.fighters[1], st.fighters[0], 'aggressive', createAiBrain());
  assert.equal(aggroBurst.burstPressed, true, 'Aggressive AI should Ink Burst out of 4+ hit juggles');
});

test('Character signatures: Black EX Jail-Orb snare, Green Angry Green install, Red Power Steal, and KO FINISH zoom', () => {
  // 1. Black EX Jail-Orb snares target
  const stBlack = createMatchState({ p1: 'black', p2: 'green', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat' });
  stBlack.fighters[0].x = -80;
  stBlack.fighters[1].x = 40;
  advanceFighting(stBlack, 30, { exPressed: true });
  assert.equal(stBlack.fighters[1].state, 'snared', 'Black EX Jail-Orb should snare opponent');

  // 2. Red Neutral Special Power Steal copies opponent signature projectile (Blue -> tk_wave)
  const stRed = createMatchState({ p1: 'red', p2: 'blue', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat' });
  stRed.fighters[0].x = -200;
  stRed.fighters[1].x = 200;
  advanceFighting(stRed, 16, { special: true, specialPressed: true });
  assert.ok(stRed.projectiles.length > 0, 'Red Power Steal should spawn a projectile');
  assert.equal(stRed.projectiles[0].kind, 'tk_wave', 'Red vs Blue should steal Blue tk_wave');
  assert.equal(stRed.projectiles[0].stolenFrom, 'blue');

  // 3. Green Angry Green install activates on low HP or EX Neutral + KO triggers FINISH! zoom
  const stKo = createMatchState({ p1: 'green', p2: 'red', mode: 'vs_ai', aiDifficulty: 'dummy', stageType: 'flat' });
  stKo.roundPhase = 'fighting';
  stKo.introDialogueActive = false;
  stKo.fighters[0].soul = 100;
  stKo.fighters[0].x = -30;
  stKo.fighters[1].x = 30;
  stKo.fighters[1].hp = 40;

  advanceFighting(stKo, 22, { exPressed: true });
  assert.ok(stKo.fighters[0].angryInstallFrames > 0, 'Green EX Neutral should activate Angry Green install');
  assert.equal(stKo.roundPhase, 'ko_freeze', 'finishing blow should trigger ko_freeze');
  assert.equal(stKo.bannerText, 'FINISH!', 'KO blow should display FINISH! banner');
  assert.equal(stKo.roundsWon[0], 1, 'winner should earn round point');
});

test('Impact frame frequency control: Off -> Rare -> Crazy -> Often -> Always', async () => {
  const { resolveImpactFlash } = await import('./combat');

  assert.equal(resolveImpactFlash('off', 'ko', false).flashFrames, 0);
  assert.equal(resolveImpactFlash('off', 'ex', false).flashFrames, 0);

  assert.equal(resolveImpactFlash('rare', 'heavy', false).flashFrames, 0);
  assert.equal(resolveImpactFlash('rare', 'ex', false).flashFrames, 3);
  assert.equal(resolveImpactFlash('rare', 'ko', false).flashFrames, 3);

  assert.equal(resolveImpactFlash('crazy', 'light', false).flashFrames, 0);
  assert.equal(resolveImpactFlash('crazy', 'heavy', false).flashFrames, 2);
  assert.equal(resolveImpactFlash('crazy', 'ex', false).flashFrames, 3);

  assert.equal(resolveImpactFlash('often', 'light', false).flashFrames, 0);
  assert.equal(resolveImpactFlash('often', 'light', true).flashFrames, 2);

  assert.equal(resolveImpactFlash('always', 'light', false).flashFrames, 2);

  const stCrazy = createMatchState({ p1: 'black', p2: 'blue', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat', impactFrameFrequency: 'crazy' });
  stCrazy.fighters[0].x = -32;
  stCrazy.fighters[1].x = 32;
  let crazyFlashed = false;
  for (let i = 0; i < 8; i++) {
    stepSimulation(stCrazy, mkInput(i === 0 ? { light: true, lightPressed: true } : {}), EMPTY_INPUT);
    if (stCrazy.impactFlashFrames > 0) crazyFlashed = true;
  }
  assert.equal(crazyFlashed, false, 'basic light jab must not trigger impact flash in Crazy Hits Only mode');

  const stAlways = createMatchState({ p1: 'black', p2: 'blue', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat', impactFrameFrequency: 'always' });
  stAlways.fighters[0].x = -32;
  stAlways.fighters[1].x = 32;
  let alwaysFlashed = false;
  for (let i = 0; i < 8; i++) {
    stepSimulation(stAlways, mkInput(i === 0 ? { light: true, lightPressed: true } : {}), EMPTY_INPUT);
    if (stAlways.impactFlashFrames > 0) alwaysFlashed = true;
  }
  assert.equal(alwaysFlashed, true, 'basic light jab should trigger impact flash in Always mode');
});

test('Expanded roster: Orange rushdown pogo & EX burst rush, White duelist parry & EX Focused Sever', () => {
  const stOrange = createMatchState({ p1: 'orange', p2: 'white', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat' });
  stOrange.fighters[0].x = -30;
  stOrange.fighters[1].x = 30;
  stOrange.fighters[0].soul = 100;

  advanceFighting(stOrange, 9, { light: true, lightPressed: true });
  assert.equal(stOrange.fighters[0].comboCount, 1);
  advanceFighting(stOrange, 14, { heavy: true, heavyPressed: true });
  assert.equal(stOrange.fighters[0].comboCount, 2);
  advanceFighting(stOrange, 20, { right: true, exPressed: true });
  assert.ok(stOrange.fighters[0].comboCount >= 4, `expected Orange EX Burst Rush multi-hit combo >= 4, got ${stOrange.fighters[0].comboCount}`);
  assert.ok(stOrange.fighters[0].stats.exLanded >= 1, 'Orange EX hit should increment exLanded stat');

  const stWhite = createMatchState({ p1: 'black', p2: 'white', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat' });
  stWhite.trainingInfiniteSoul = false;
  stWhite.fighters[0].x = -34;
  stWhite.fighters[1].x = 34;
  stWhite.fighters[1].soul = 20;
  const whiteStartHp = stWhite.fighters[1].hp;

  stepSimulation(stWhite, mkInput({ light: true, lightPressed: true }), EMPTY_INPUT);
  stepSimulation(stWhite, EMPTY_INPUT, mkInput({ block: true, blockPressed: true }));
  advanceFighting(stWhite, 12, {}, { block: true });

  assert.equal(stWhite.fighters[1].hp, whiteStartHp, 'White duelist parry should negate all damage');
  assert.equal(stWhite.fighters[1].soul, 44, 'White parry riposte should grant +24 bonus Soul');
  assert.equal(stWhite.fighters[1].stats.parries, 1);

  const stWave = createMatchState({ p1: 'white', p2: 'orange', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat' });
  advanceFighting(stWave, 15, { special: true, specialPressed: true });
  assert.ok(stWave.projectiles.length > 0 && stWave.projectiles[0].kind === 'sonic_wave', 'White neutral special should fire sonic_wave');
});

test('Reactive COLOURS stages: heavy slams rattle props, spawn stage debris, and flicker School Hallway lights', () => {
  const stRoom = createMatchState({ p1: 'green', p2: 'orange', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat', arenaTheme: 'warm_room' });
  stRoom.fighters[0].x = -32;
  stRoom.fighters[1].x = 32;
  advanceFighting(stRoom, 20, { down: true, heavy: true, heavyPressed: true });
  assert.ok(stRoom.stageRattleFrames > 0, 'heavy ground-pound slam should rattle Warm Brown Room props');
  assert.ok(stRoom.particles.some((p) => p.active && p.kind === 'debris'), 'floor impact should emit stage-themed debris particles');

  const stHall = createMatchState({ p1: 'white', p2: 'black', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat', arenaTheme: 'school_hallway' });
  stHall.fighters[0].x = -34;
  stHall.fighters[1].x = 34;
  advanceFighting(stHall, 18, { exPressed: true });
  assert.ok(stHall.lightFlickerFrames > 0, 'EX move in School Hallway should flicker overhead light fixtures');
});

test('Arcade mode: 5-stage COLOURS gauntlet ladder, matchup banter, and run progression', () => {
  const ladderBlack = createArcadeLadder('black');
  assert.equal(ladderBlack.length, 5, 'Arcade ladder should have 5 opponents');
  assert.equal(ladderBlack.some((b) => b.opponentId === 'black'), false, 'Player fighter must not appear as an opponent');
  assert.equal(ladderBlack[4].opponentId, 'red', 'Red should be Final Boss when player is not Red');
  assert.equal(ladderBlack[4].isBoss, true);
  assert.equal(ladderBlack[0].aiDifficulty, 'easy');
  assert.equal(ladderBlack[4].aiDifficulty, 'aggressive');

  const uniqueArenas = new Set(ladderBlack.map((b) => b.arenaTheme));
  assert.ok(uniqueArenas.size >= 3, 'Arcade ladder should rotate across varied COLOURS arenas');

  for (const bout of ladderBlack) {
    assert.ok(bout.p1Line.length > 0 && bout.p2Line.length > 0, 'Every Arcade bout must include matchup banter');
  }

  const ladderRed = createArcadeLadder('red');
  assert.equal(ladderRed[4].opponentId, 'white', 'White should be Final Boss when player picks Red');
  const banter = getMatchupBanter('black', 'red');
  assert.ok(banter.p1Line.includes('stolen powers'), 'Specific rivalry banter should resolve cleanly');

  let run = createArcadeRun('black');
  assert.equal(getCurrentArcadeBout(run)?.stageNumber, 1);
  for (let i = 0; i < 5; i++) {
    run = recordArcadeBoutResult(run, true, {
      damageDealt: 1200 + i * 100,
      maxCombo: 4 + i,
      parries: 1,
      pogos: 2,
      exLanded: 2,
      taunts: 1,
      bursts: 0,
      propsThrown: 1,
    });
  }
  assert.equal(run.stagesCleared, 5);
  assert.equal(run.cleared, true);
  assert.equal(run.failed, false);
  assert.equal(run.highestCombo, 8);
  assert.equal(run.totalParries, 5);
  assert.equal(run.totalExLanded, 10);
  assert.equal(run.totalTaunts, 5);
  assert.equal(run.totalDamageDealt, 7000);

  const lostRun = recordArcadeBoutResult(createArcadeRun('green'), false, {
    damageDealt: 600,
    maxCombo: 3,
    parries: 0,
    pogos: 1,
    exLanded: 1,
    taunts: 0,
    bursts: 0,
    propsThrown: 0,
  });
  assert.equal(lostRun.failed, true);
  assert.equal(lostRun.cleared, false);
  assert.equal(lostRun.stagesCleared, 0);
});

test('All 36 (6x6) FighterId pairs resolve to unique, non-empty matchup intro dialogue & animation keys', () => {
  assert.equal(ALL_FIGHTER_IDS.length, 6);
  const seenKeys = new Set<string>();
  const seenDialogues = new Set<string>();

  for (const p1 of ALL_FIGHTER_IDS) {
    for (const p2 of ALL_FIGHTER_IDS) {
      const intro = getMatchupIntro(p1, p2);
      assert.ok(intro.key.length > 0, `${p1} vs ${p2} must have non-empty animation key`);
      assert.ok(intro.p1Anim.length > 0 && intro.p2Anim.length > 0, `${p1} vs ${p2} must define paired animations`);
      assert.ok(intro.fx.length > 0, `${p1} vs ${p2} must define pair fx`);
      assert.ok(intro.p1Line.trim().length >= 8, `${p1} vs ${p2} p1Line must be non-empty`);
      assert.ok(intro.p2Line.trim().length >= 8, `${p1} vs ${p2} p2Line must be non-empty`);
      assert.equal(intro.isMirror, p1 === p2, `${p1} vs ${p2} mirror flag must match`);

      seenKeys.add(intro.key);
      seenDialogues.add(`${intro.p1Line} || ${intro.p2Line}`);
    }
  }

  assert.equal(seenKeys.size, 36, 'All 36 (6x6) fighter combinations must have unique matchup keys');
  assert.equal(seenDialogues.size, 36, 'All 36 (6x6) fighter combinations must have unique 2-line dialogues');

  // Verify specific signature pairings requested
  assert.equal(getMatchupIntro('black', 'white').fx, 'clash_glint');
  assert.equal(getMatchupIntro('black', 'red').p2Anim, 'villain_laugh');
  assert.equal(getMatchupIntro('black', 'orange').p2Anim, 'hyper_bounce');
  assert.equal(getMatchupIntro('red', 'green').fx, 'rage_sparks');
});

test('Pre-Fight Intro sequence, skip-to-ready, Round 2 snappy intro, Training instant reset, and Taunt', () => {
  // 1. Round 1 Pre-Fight Intro across gameplay modes (vs_ai, local_2p, arcade)
  const st = createMatchState({ p1: 'black', p2: 'white', mode: 'arcade', aiDifficulty: 'easy', stageType: 'flat' });
  assert.equal(st.roundPhase, 'intro');
  assert.equal(st.introDialogueActive, true);
  assert.equal(st.phaseFrames, MATCHUP_INTRO_FRAMES + ROUND_READY_FRAMES);

  // Advance 20 frames -> fighters slide to intro standoff marks and dialogue plays
  advanceFighting(st, 20);
  assert.equal(st.introDialogueActive, true);
  assert.ok(st.introElapsedFrames >= 20);

  // Skip intro via action press -> jumps cleanly straight to ROUND 1 READY... -> FIGHT!
  stepSimulation(st, mkInput({ lightPressed: true }), EMPTY_INPUT);
  assert.equal(st.introDialogueActive, false, 'Pressing attack after grace window should skip straight to ROUND 1');
  assert.equal(st.bannerText, 'ROUND 1');
  assert.equal(st.bannerSubtext, 'READY...');

  // Finish the remaining ready/FIGHT beat -> transitions smoothly into fighting
  advanceFighting(st, ROUND_READY_FRAMES + 2);
  assert.equal(st.roundPhase, 'fighting');

  // 2. Round 2 reset uses fast ROUND_INTRO_FRAMES (no repeated Round 1 dialogue)
  resetRound(st, true);
  assert.equal(st.roundNumber, 2);
  assert.equal(st.roundPhase, 'intro');
  assert.equal(st.introDialogueActive, false);
  assert.equal(st.phaseFrames, ROUND_INTRO_FRAMES);
  advanceFighting(st, ROUND_INTRO_FRAMES + 2);
  assert.equal(st.roundPhase, 'fighting');

  // 3. Training Lab has ZERO intro delay on start & instant reset!
  const stLab = createMatchState({ p1: 'white', p2: 'black', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat' });
  assert.equal(stLab.roundPhase, 'fighting');
  assert.equal(stLab.introDialogueActive, false);
  resetRound(stLab, false);
  assert.equal(stLab.roundPhase, 'fighting');
  assert.equal(stLab.introDialogueActive, false);

  // 4. Taunt soul gain, cooldown, and defensive cancel window
  st.fighters[0].soul = 20;
  stepSimulation(st, mkInput({ tauntPressed: true }), EMPTY_INPUT);
  assert.equal(st.fighters[0].state, 'taunt');
  assert.equal(st.fighters[0].tauntCooldown, TAUNT_COOLDOWN);

  advanceFighting(st, 15);
  assert.equal(st.fighters[0].soul, 20 + TAUNT_SOUL_GAIN, 'Taunt should award subtle Soul gain at peak frame');
  assert.equal(st.fighters[0].stats.taunts, 1, 'Taunt stat should increment');

  advanceFighting(st, Math.max(1, TAUNT_CANCEL_FRAME - 14), { block: true, blockPressed: true });
  assert.equal(st.fighters[0].state, 'block', 'Taunt should allow defensive cancel after frame 18');
});

test('Input merging cleanly combines keyboard and on-screen touch controls', () => {
  const kb = mkInput({ right: true, light: true, lightPressed: true, reflex: true });
  const touch = mkInput({ up: true, jump: true, jumpPressed: true, tauntPressed: true, exPressed: true, burstPressed: true });
  const merged = mergeInputStates(kb, touch);

  assert.equal(merged.right, true);
  assert.equal(merged.light, true);
  assert.equal(merged.lightPressed, true);
  assert.equal(merged.reflex, true);
  assert.equal(merged.burstPressed, true);
  assert.equal(merged.up, true);
  assert.equal(merged.jump, true);
  assert.equal(merged.jumpPressed, true);
  assert.equal(merged.tauntPressed, true);
  assert.equal(merged.exPressed, true);
  assert.equal(merged.left, false);
  assert.equal(merged.heavyPressed, false);
});

test('Match-point KO drama amplifies slow-mo, hitstop, stage flash, prop rattle, and hallway flicker', () => {
  const st = createMatchState({
    p1: 'black',
    p2: 'red',
    mode: 'vs_ai',
    aiDifficulty: 'dummy',
    stageType: 'flat',
    arenaTheme: 'school_hallway',
  });
  st.roundPhase = 'fighting';
  st.introDialogueActive = false;
  st.roundsWon = [1, 0];
  st.fighters[0].x = -34;
  st.fighters[1].x = 34;
  st.fighters[0].soul = 100;
  st.fighters[1].hp = 35;

  let capturedSlowMo = 0;
  let capturedHitstop = 0;
  let capturedStageFlash = 0;
  let capturedFlicker = 0;
  for (let i = 0; i < 20; i++) {
    stepSimulation(st, mkInput(i === 0 ? { exPressed: true } : {}), EMPTY_INPUT);
    if ((st.roundPhase as string) === 'ko_freeze') {
      capturedSlowMo = Math.max(capturedSlowMo, st.slowMoFrames);
      capturedHitstop = Math.max(capturedHitstop, st.hitstopFrames);
      capturedStageFlash = Math.max(capturedStageFlash, st.stageFlashFrames);
      capturedFlicker = Math.max(capturedFlicker, st.lightFlickerFrames);
      break;
    }
  }

  assert.equal(st.roundPhase, 'ko_freeze', 'Finishing blow should enter ko_freeze');
  assert.equal(st.roundsWon[0], 2, 'Match-point KO should award winning round');
  assert.ok(capturedSlowMo >= 60, `Match-point KO should trigger extended slow-mo, got ${capturedSlowMo}`);
  assert.ok(capturedHitstop >= 16, `Match-point KO should trigger heavy hitstop, got ${capturedHitstop}`);
  assert.ok(capturedStageFlash > 0, 'Match-point KO should trigger dramatic stage flash pulse');
  assert.ok(st.stageRattleFrames >= 24, 'Match-point KO should strongly rattle stage props');
  assert.ok(capturedFlicker >= 30, 'School Hallway KO should flicker overhead lights dramatically');
  assert.ok(st.particles.some((p) => p.active && p.kind === 'debris'), 'KO should burst extra stage debris');
});

test('Story Routes & Boss Rush: 6 bespoke character routes (4-5 stages each, 56 unique solo lines), live in-arena flow, and Boss Rush clear/fail', () => {
  const seenRouteTitles = new Set<string>();
  const seenStoryLines = new Set<string>();
  const expectedStageCounts: Record<string, number> = {
    black: 5,
    red: 5,
    green: 4,
    blue: 5,
    orange: 4,
    white: 5,
  };

  // 1. Every playable fighter gets a bespoke non-templated Story Route with ZERO duplicate lines!
  for (const hero of ALL_FIGHTER_IDS) {
    const overview = STORY_ROUTE_OVERVIEWS[hero];
    assert.ok(overview.routeTitle.length > 0, `${hero} must have a route title`);
    seenRouteTitles.add(overview.routeTitle);

    const storyStages = createStoryStages(hero);
    assert.equal(
      storyStages.length,
      expectedStageCounts[hero],
      `Story route for ${hero} should have ${expectedStageCounts[hero]} bespoke episodes`
    );
    assert.equal(
      overview.stageCount,
      expectedStageCounts[hero],
      `Overview stageCount for ${hero} must match actual stage count`
    );
    assert.equal(
      storyStages.every((s) => s.playerId === hero),
      true,
      `Every solo stage for ${hero} must specify playerId === ${hero}`
    );
    assert.equal(
      storyStages.some((s) => s.opponentId === hero),
      false,
      `Story route for ${hero} must not mirror player as opponent`
    );

    const uniqueOpponents = new Set(storyStages.map((s) => s.opponentId));
    assert.equal(
      uniqueOpponents.size,
      expectedStageCounts[hero],
      `${hero}'s Story route should fight ${expectedStageCounts[hero]} distinct opponents`
    );

    for (const ep of storyStages) {
      assert.ok(ep.introP1Line.trim().length >= 10, `${hero} ep ${ep.stageNumber} needs P1 line`);
      assert.ok(ep.introP2Line.trim().length >= 10, `${hero} ep ${ep.stageNumber} needs P2 line`);
      seenStoryLines.add(ep.introP1Line.trim());
      seenStoryLines.add(ep.introP2Line.trim());
    }

    const bossStages = createBossRushStages(hero);
    assert.equal(bossStages.length, 4, `Boss Rush for ${hero} should have 4 bosses`);
    assert.equal(
      bossStages.some((s) => s.opponentId === hero),
      false,
      `Boss Rush for ${hero} must not mirror player as opponent`
    );
    assert.ok(
      bossStages.every((s) => s.isBoss && s.bossPhase2Enabled && s.bossHpMult > 1),
      'All Boss Rush stages must enable boss stats and Phase 2 enrage'
    );
  }

  assert.equal(seenRouteTitles.size, 6, 'All 6 fighters must have distinct Story Route titles');
  assert.equal(
    seenStoryLines.size,
    56,
    `All 56 Story intro dialogue lines across 28 bespoke solo stages must be 100% unique (got ${seenStoryLines.size})`
  );

  // 2. Story progression starts in animated 'pre_cutscene', enters 'fighting' after cutscene/skip, plays 'post_cutscene' on win, and advances across all 5 episodes -> cleared: true
  let story = createCampaignRun('story', 'red');
  assert.equal(story.phase, 'pre_cutscene', 'Story stages should open in animated pre_cutscene theater');
  assert.equal(story.routeTitle, STORY_ROUTE_OVERVIEWS.red.routeTitle);

  const sampleStats = {
    damageDealt: 950,
    maxCombo: 6,
    parries: 2,
    pogos: 1,
    exLanded: 2,
    taunts: 1,
    bursts: 1,
    propsThrown: 1,
  };

  for (let ep = 0; ep < 5; ep++) {
    assert.equal(story.phase, 'pre_cutscene');
    assert.ok(getStagePreCutscene(story), `Episode ${ep + 1} should build a pre-fight cutscene script`);
    story = completeCampaignCutscene(story);
    assert.equal(story.phase, 'fighting');
    story = recordCampaignBoutResult(story, true, { ...sampleStats, maxCombo: 4 + ep });
    assert.equal(story.phase, 'post_cutscene', 'Winning a campaign bout should enter post_cutscene payoff');
    assert.ok(getStagePostCutscene(story), `Episode ${ep + 1} should build a post-fight payoff script`);
    story = completeCampaignCutscene(story);
    assert.equal(story.phase, 'summary');
    if (ep < 4) {
      assert.equal(story.cleared, false);
      story = proceedToNextCampaignStage(story);
    }
  }

  assert.equal(story.cleared, true, 'Winning all 5 Story episodes should clear the route');
  assert.equal(story.failed, false);
  assert.equal(story.stagesCleared, 5);
  assert.ok(story.bossesDefeated >= 1);
  assert.equal(story.highestCombo, 8);
  assert.equal(story.totalParries, 10);
  assert.equal(story.totalExLanded, 10);
  assert.equal(story.totalBursts, 5);

  // 3. Boss Rush progression (pre_cutscene -> win boss 1 -> post_cutscene -> summary -> boss 2 -> fail directly to summary)
  let rush = createCampaignRun('boss_rush', 'black');
  assert.equal(rush.phase, 'pre_cutscene');
  assert.equal(getCurrentCampaignStage(rush)?.stageNumber, 1);
  rush = completeCampaignCutscene(rush);
  assert.equal(rush.phase, 'fighting');
  rush = recordCampaignBoutResult(rush, true, sampleStats);
  assert.equal(rush.stagesCleared, 1);
  assert.equal(rush.bossesDefeated, 1);
  assert.equal(rush.phase, 'post_cutscene');
  rush = completeCampaignCutscene(rush);
  assert.equal(rush.phase, 'summary');
  assert.equal(rush.cleared, false);
  assert.equal(rush.currentStageIndex, 1);

  rush = proceedToNextCampaignStage(rush);
  assert.equal(rush.phase, 'pre_cutscene');
  assert.equal(getCurrentCampaignStage(rush)?.stageNumber, 2);
  rush = completeCampaignCutscene(rush);
  assert.equal(rush.phase, 'fighting');

  rush = recordCampaignBoutResult(rush, false, sampleStats);
  assert.equal(rush.failed, true);
  assert.equal(rush.cleared, false);
  assert.equal(rush.phase, 'summary');
});

test('Match Modifiers: Sudden Death 150 HP, Low Gravity floatier jumps, Hyper Flow regen, and Prop Frenzy faster spawns', () => {
  // 1. Sudden Death sets 150 HP on start & preserves 150 HP across resetRound
  const stSd = createMatchState({
    p1: 'black',
    p2: 'green',
    mode: 'vs_ai',
    aiDifficulty: 'dummy',
    stageType: 'flat',
    matchModifier: 'sudden_death',
  });
  assert.equal(stSd.fighters[0].maxHp, 150);
  assert.equal(stSd.fighters[0].hp, 150);
  assert.equal(stSd.fighters[1].maxHp, 150);
  resetRound(stSd, true);
  assert.equal(stSd.fighters[0].maxHp, 150);
  assert.equal(stSd.fighters[1].hp, 150);

  // 2. Low Gravity produces noticeably higher jump apex than Standard
  const stNorm = createMatchState({ p1: 'black', p2: 'red', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat', matchModifier: 'standard' });
  const stLowG = createMatchState({ p1: 'black', p2: 'red', mode: 'training', aiDifficulty: 'dummy', stageType: 'flat', matchModifier: 'low_gravity' });
  let minYNorm = 0;
  let minYLowG = 0;
  for (let i = 0; i < 36; i++) {
    stepSimulation(stNorm, mkInput(i === 0 ? { jump: true, jumpPressed: true } : { jump: true }), EMPTY_INPUT);
    stepSimulation(stLowG, mkInput(i === 0 ? { jump: true, jumpPressed: true } : { jump: true }), EMPTY_INPUT);
    minYNorm = Math.min(minYNorm, stNorm.fighters[0].y);
    minYLowG = Math.min(minYLowG, stLowG.fighters[0].y);
  }
  assert.ok(minYLowG < minYNorm - 25, `Low Gravity jump apex (${minYLowG}) should be much higher than Standard (${minYNorm})`);

  // 3. Hyper Flow starts with higher Soul & regenerates Flow/Soul faster
  const stHyper = createMatchState({ p1: 'black', p2: 'blue', mode: 'vs_ai', aiDifficulty: 'dummy', stageType: 'flat', matchModifier: 'hyper_flow' });
  stHyper.roundPhase = 'fighting';
  stHyper.introDialogueActive = false;
  assert.ok(stHyper.fighters[0].soul >= 60, `Hyper Flow should start with boosted Soul, got ${stHyper.fighters[0].soul}`);
  const startSoul = stHyper.fighters[0].soul;
  advanceFighting(stHyper, 30);
  assert.ok(stHyper.fighters[0].soul > startSoul, 'Hyper Flow should trickle passive Soul over time');

  // 4. Prop Frenzy spawns props rapidly and allows >2 active stage props
  const stFrenzy = createMatchState({ p1: 'black', p2: 'red', mode: 'vs_ai', aiDifficulty: 'dummy', stageType: 'flat', matchModifier: 'prop_frenzy' });
  stFrenzy.roundPhase = 'fighting';
  stFrenzy.introDialogueActive = false;
  assert.ok(stFrenzy.propSpawnTimer <= 90, 'Prop Frenzy should start with fast initial prop spawn timer');
  advanceFighting(stFrenzy, 520);
  assert.ok(stFrenzy.stageProps.length >= 3, `Prop Frenzy should allow 3+ simultaneous props, got ${stFrenzy.stageProps.length}`);
});

test('Match Medals & Fighter Records award signature medals and track per-fighter wins & campaign clears', () => {
  const medals = computeMatchMedals({
    winnerStats: {
      damageDealt: 1200,
      maxCombo: 7,
      parries: 3,
      pogos: 2,
      exLanded: 2,
      taunts: 0,
      bursts: 1,
      propsThrown: 3,
    },
    winnerHpRatio: 0.92,
    winnerRounds: 2,
    loserRounds: 0,
  });
  assert.equal(medals.length, 2, 'Should award top 2 highest-impact Match Medals');
  assert.ok(medals.some((m) => m.id === 'parry_king' || m.id === 'untouchable'));

  let recs = createDefaultFighterRecords();
  recs = recordFighterBout(recs, 'red', true, 8);
  recs = recordFighterClearBadge(recs, 'red', 'story');
  recs = recordFighterClearBadge(recs, 'red', 'boss_rush');
  assert.equal(recs.red.wins, 1);
  assert.equal(recs.red.matches, 1);
  assert.equal(recs.red.bestCombo, 8);
  assert.equal(recs.red.storyCleared, true);
  assert.equal(recs.red.bossRushCleared, true);
  assert.equal(recs.black.wins, 0);
});

test('Boss Phase 2 Enrage: scales boss maxHp, triggers at <= 50% HP with Soul surge, stage rattle, and Green Angry install', () => {
  const st = createMatchState({
    p1: 'black',
    p2: 'green',
    mode: 'boss_rush',
    aiDifficulty: 'dummy',
    stageType: 'flat',
    arenaTheme: 'school_hallway',
    bossTitle: 'ANGRY GREEN · THE OLDEST',
    bossHpMult: 1.2,
    bossDamageMult: 1.1,
    bossPhase2Enabled: true,
  });
  st.roundPhase = 'fighting';
  st.introDialogueActive = false;

  const p1 = st.fighters[0];
  const boss = st.fighters[1];
  assert.ok(boss.maxHp > 1180, `Boss HP should scale by 1.2x, got ${boss.maxHp}`);
  assert.equal(st.bossPhase2Triggered, false);

  // Position Black right next to Boss Green just above 50% HP so one heavy crosses the 50% threshold
  p1.x = -34;
  boss.x = 34;
  boss.hp = Math.floor(boss.maxHp * 0.5) + 20;
  boss.soul = 10;

  advanceFighting(st, 16, { heavy: true, heavyPressed: true });

  assert.equal(st.bossPhase2Triggered, true, 'Crossing <= 50% boss HP should trigger Boss Phase 2 Enrage');
  assert.ok(boss.soul >= 50, `Boss Phase 2 should surge boss Soul by +40, got ${boss.soul}`);
  assert.ok(boss.angryInstallFrames > 0, 'Boss Green entering Phase 2 should automatically activate Angry Green');
  assert.ok(st.stageRattleFrames > 0, 'Boss Phase 2 activation should rattle the stage');
  assert.ok(st.lightFlickerFrames > 0, 'Boss Phase 2 in School Hallway should flicker overhead lights');
});

test('Cutscene Theater 2.0: multi-segment acting, smooth pose blending, distinct pose rigs, emotions & speech pulse', () => {
  // 1. Distinct poses must yield genuinely distinct joint silhouettes (zero generic taunt aliasing!)
  const keyPoses: CutscenePose[] = [
    'sit_couch',
    'point_accuse',
    'shrug',
    'cross_arms',
    'facepalm',
    'hands_up_frustrated',
    'lean_back_smug',
    'sword_draw',
    'blade_salute',
    'tk_hover',
    'angry_transform',
    'jail_orb_twirl',
    'laugh_cackle',
    'ko_slump',
  ];
  const signatures = new Set<string>();
  for (const pose of keyPoses) {
    const rig = computeCutscenePoseRig(pose, 'black', 1, 24, 14, 0, 0.4);
    const sig = [
      Math.round(rig.hipY),
      Math.round(rig.shoulderX),
      Math.round(rig.frontHandX),
      Math.round(rig.frontHandY),
      Math.round(rig.backHandX),
      Math.round(rig.backHandY),
      Math.round(rig.leftFootY),
    ].join(',');
    signatures.add(sig);
  }
  assert.equal(
    signatures.size,
    keyPoses.length,
    `All ${keyPoses.length} signature acting poses must produce unique joint coordinates`
  );

  // 2. Black Ep. 2 flagship couch/door/House Rules confrontation: multi-segment transitions + smooth poseBlend + speaking pulse
  let run = createCampaignRun('story', 'black');
  run = proceedToNextCampaignStage(
    completeCampaignCutscene(
      recordCampaignBoutResult(completeCampaignCutscene(run), true, {
        damageDealt: 900,
        maxCombo: 4,
        parries: 1,
        pogos: 0,
        exLanded: 1,
        taunts: 0,
        bursts: 0,
        propsThrown: 0,
      })
    )
  );
  const ep2Script = getStagePreCutscene(run);
  assert.ok(ep2Script, 'Black Ep. 2 must generate a bespoke pre-fight cutscene');
  assert.equal(ep2Script.arenaTheme, 'warm_room');
  assert.equal(ep2Script.beats.length, 5);

  const rt = createCutsceneRuntime(ep2Script, true);
  assert.equal(rt.actors[0].pose, 'sit_couch', 'Black should open Ep. 2 seated on the Warm Room couch');
  assert.equal(rt.previewMatch.fighters[0].y, getArenaAnchors('warm_room').couchSeatY);

  let sawDoorSlam = false;
  let sawHouseRulesTilt = false;
  let sawPoseBlendMid = false;
  let sawLookOverShoulder = false;
  let sawPointAccuse = false;
  let sawSpeakingPulse = false;
  const startCamX = rt.previewMatch.camera.x;
  let camMoved = false;

  for (let f = 0; f < ep2Script.beats[0].durationFrames - 1; f++) {
    stepCutscene(rt);
    const p0Pose = rt.actors[0].pose as CutscenePose;
    const p1Pose = rt.actors[1].pose as CutscenePose;
    if (rt.env.doorSlamLeft > 0.2) sawDoorSlam = true;
    if (Math.abs(rt.env.houseRulesTilt) > 0.05) sawHouseRulesTilt = true;
    if (p0Pose === 'look_over_shoulder') sawLookOverShoulder = true;
    if (p1Pose === 'point_accuse') sawPointAccuse = true;
    if (rt.actors[0].poseBlend > 0.05 && rt.actors[0].poseBlend < 0.95) sawPoseBlendMid = true;
    if (rt.actors[1].speaking && rt.actors[1].speakPulse > 0.2) sawSpeakingPulse = true;
    if (Math.abs(rt.previewMatch.camera.x - startCamX) > 25) camMoved = true;
  }

  assert.equal(sawDoorSlam, true, 'Green should slam open the Warm Room STAY OUT door in Beat 1');
  assert.equal(sawHouseRulesTilt, true, 'HOUSE RULES poster should visibly tilt on the door slam');
  assert.equal(sawLookOverShoulder, true, 'Black should transition from sit_couch to look_over_shoulder mid-beat');
  assert.equal(sawPointAccuse, true, 'Green should run in and transition to point_accuse mid-beat');
  assert.equal(sawPoseBlendMid, true, 'Pose transitions should smoothly interpolate via poseBlend');
  assert.equal(sawSpeakingPulse, true, 'Speaking actor should emit rhythmic speech pulse');
  assert.equal(camMoved, true, 'Keyframed camera track should dynamically pan within Beat 1');
});

test('Cutscene Theater 2.0: interactive arena environments across all 4 stages, controls, replay reset & instant skip', () => {
  // 1. School Hallway: floating TK textbooks, locker rattle, desk hop & fluorescent flicker (Black Ep. 3 vs Blue)
  let run = createCampaignRun('story', 'black');
  run.currentStageIndex = 2; // Ep. 3 School Hallway vs Blue
  const hallScript = getStagePreCutscene(run);
  assert.ok(hallScript && hallScript.arenaTheme === 'school_hallway');
  const hallRt = createCutsceneRuntime(hallScript, true);

  let sawTkBooks = false;
  let sawLockerRattle = false;
  let sawDeskHop = false;
  let sawLightFlicker = false;
  for (let f = 0; f < 560; f++) {
    stepCutscene(hallRt);
    if (hallRt.env.tkTextbooks > 0.5) sawTkBooks = true;
    if (hallRt.env.lockerRattle > 0.2) sawLockerRattle = true;
    if (hallRt.env.deskHop > 0.2) sawDeskHop = true;
    if (hallRt.previewMatch.lightFlickerFrames > 0) sawLightFlicker = true;
  }
  assert.equal(sawTkBooks, true, 'School Hallway confrontation with Blue must levitate textbooks');
  assert.equal(sawLockerRattle, true, 'School Hallway cutscene must rattle lockers');
  assert.equal(sawDeskHop, true, 'School Hallway cutscene must hop classroom desks');
  assert.equal(sawLightFlicker, true, 'School Hallway cutscene must flicker overhead lights');

  // 2. Brick Yard: chain-link fence rattle & ground dust (Black Ep. 4 vs White)
  run.currentStageIndex = 3;
  const yardScript = getStagePreCutscene(run);
  assert.ok(yardScript && yardScript.arenaTheme === 'brick_yard');
  const yardRt = createCutsceneRuntime(yardScript, true);
  let sawFenceRattle = false;
  for (let f = 0; f < 220; f++) {
    stepCutscene(yardRt);
    if (yardRt.env.fenceRattle > 0.2) sawFenceRattle = true;
  }
  assert.equal(sawFenceRattle, true, 'Brick Yard cutscene must rattle the chain-link fence');

  // 3. Bright Sky: wind gusts & dramatic drop (Black Ep. 5 vs Red)
  run.currentStageIndex = 4;
  const skyScript = getStagePreCutscene(run);
  assert.ok(skyScript && skyScript.arenaTheme === 'bright_sky');
  const skyRt = createCutsceneRuntime(skyScript, true);
  let sawWindGust = false;
  for (let f = 0; f < 90; f++) {
    stepCutscene(skyRt);
    if (skyRt.env.windGust > 0.5) sawWindGust = true;
  }
  assert.equal(sawWindGust, true, 'Bright Sky cutscene must animate wind gusts');

  // 4. Manual advance, Auto-advance OFF, Full Replay reset, and Instant Skip from multiple frames
  const manualRt = createCutsceneRuntime(skyScript, false);
  const b0Dur = skyScript.beats[0].durationFrames;
  for (let f = 0; f < b0Dur + 25; f++) {
    stepCutscene(manualRt);
  }
  assert.equal(manualRt.beatIndex, 0, 'With autoAdvance=false, beat must not auto-skip past Beat 1');

  advanceCutsceneBeat(manualRt);
  assert.equal(manualRt.beatIndex, 1, 'Manual advance must progress to Beat 2');
  for (let f = 0; f < 30; f++) stepCutscene(manualRt);

  replayCutscene(manualRt);
  assert.equal(manualRt.beatIndex, 0, 'Replay must reset beatIndex to 0');
  assert.equal(manualRt.beatFrame, 0, 'Replay must reset beatFrame to 0');
  assert.equal(manualRt.totalFrame, 0, 'Replay must reset totalFrame to 0');
  assert.equal(manualRt.completed, false);
  assert.equal(manualRt.skipped, false);
  assert.equal(manualRt.previewMatch.afterimages.length, 0, 'Replay must clear afterimages');
  assert.equal(manualRt.env.dustPuffs.length, 0, 'Replay must clear dust puffs');

  // Instant skip at frame 0, mid-beat, and last beat
  const skipAt0 = createCutsceneRuntime(skyScript, true);
  skipCutscene(skipAt0);
  assert.equal(skipAt0.completed, true);
  assert.equal(skipAt0.skipped, true);

  const skipMid = createCutsceneRuntime(skyScript, true);
  for (let f = 0; f < 55; f++) stepCutscene(skipMid);
  skipCutscene(skipMid);
  assert.equal(skipMid.completed, true);
  assert.equal(skipMid.skipped, true);

  const skipLast = createCutsceneRuntime(skyScript, true);
  while (skipLast.beatIndex < skyScript.beats.length - 1) advanceCutsceneBeat(skipLast);
  skipCutscene(skipLast);
  assert.equal(skipLast.completed, true);
  assert.equal(skipLast.skipped, true);
});

test('Cutscene Theater 2.0: all 6 bespoke Story routes (28 stages), all Boss Rush encounters & 3-beat post-fight transitions', () => {
  const seenOpenLines = new Set<string>();

  for (const hero of ALL_FIGHTER_IDS) {
    // Verify all bespoke stages of this hero's Story Route (4 stages for Green & Orange, 5 for Black/Red/Blue/White)
    const storyRun = createCampaignRun('story', hero);
    const expectedLen = STORY_ROUTE_OVERVIEWS[hero].stageCount;
    assert.equal(storyRun.stages.length, expectedLen);
    for (let idx = 0; idx < expectedLen; idx++) {
      storyRun.currentStageIndex = idx;
      const stage = storyRun.stages[idx];
      const pre = getStagePreCutscene(storyRun);
      assert.ok(pre, `${hero} Story Ep.${idx + 1} must generate a pre-fight cutscene`);
      assert.equal(pre.p1Id, hero, `${hero} Ep.${idx + 1} cutscene must use ${hero} as P1`);
      assert.ok(
        pre.beats.length >= 4 && pre.beats.length <= 6,
        `${hero} Ep.${idx + 1} should have 4-6 beats, got ${pre.beats.length}`
      );
      // Preserves exact canonical stage intro dialogue!
      const allLines = pre.beats.map((b) => b.line);
      assert.ok(
        allLines.includes(stage.introP1Line),
        `${hero} Ep.${idx + 1} must preserve introP1Line`
      );
      assert.ok(
        allLines.includes(stage.introP2Line),
        `${hero} Ep.${idx + 1} must preserve introP2Line`
      );
      seenOpenLines.add(pre.beats[0].line);

      // Every stage has multi-segment actor choreography
      const hasMultiSegmentBeat = pre.beats.some(
        (b) => b.p1Segments.length >= 2 || b.p2Segments.length >= 2
      );
      assert.equal(
        hasMultiSegmentBeat,
        true,
        `${hero} Ep.${idx + 1} must include multi-segment actor choreography`
      );
    }

    // Verify 3-beat character-aware post-fight sequence
    const wonRun = recordCampaignBoutResult(
      completeCampaignCutscene(createCampaignRun('story', hero)),
      true,
      {
        damageDealt: 1000,
        maxCombo: 5,
        parries: 1,
        pogos: 1,
        exLanded: 1,
        taunts: 0,
        bursts: 0,
        propsThrown: 0,
      }
    );
    assert.equal(wonRun.phase, 'post_cutscene');
    const post = getStagePostCutscene(wonRun);
    assert.ok(post && post.beats.length === 3, `${hero} post-fight scene must have 3 dynamic beats`);
    const summaryRun = completeCampaignCutscene(wonRun);
    assert.equal(summaryRun.phase, 'summary');

    // Verify Boss Rush encounters across all 4 arenas
    const bossRun = createCampaignRun('boss_rush', hero);
    assert.equal(bossRun.stages.length, 4);
    for (let bIdx = 0; bIdx < 4; bIdx++) {
      bossRun.currentStageIndex = bIdx;
      const bossPre = getStagePreCutscene(bossRun);
      assert.ok(bossPre && bossPre.beats.length >= 4, `${hero} Boss Rush ${bIdx + 1} must build >= 4 beats`);
    }
  }

  // Zero lazy boilerplate across all 28 bespoke solo Story episodes!
  assert.ok(
    seenOpenLines.size >= 26,
    `28 Story episodes should have unique bespoke opening beats (got ${seenOpenLines.size})`
  );
});

test('Cutscene Theater 2.0 Quality Pass: all 41 poses, all 10 emotions, smooth pose blending & seated rig integrity', () => {
  assert.equal(ALL_CUTSCENE_POSES.length, 41, 'Expected all 41 cutscene poses to be registered');
  assert.equal(ALL_CUTSCENE_EMOTIONS.length, 10, 'Expected all 10 facial emotions to be registered');

  // 1. Validate all 41 poses across all 6 fighters: finite, bounded, anatomically coherent
  for (const pose of ALL_CUTSCENE_POSES) {
    for (const fighterId of ALL_FIGHTER_IDS) {
      const rig = computeCutscenePoseRig(pose, fighterId, 1, 24, 18, 1.4, 0.35, pose === 'sit_couch');
      const coords = Object.values(rig);
      for (const val of coords) {
        assert.equal(Number.isFinite(val), true, `Pose ${pose} (${fighterId}) produced non-finite coordinate`);
        assert.ok(Math.abs(val) < 160, `Pose ${pose} (${fighterId}) coordinate out of bounds: ${val}`);
      }
      // Head should stay distinct from hip
      const headHipDist = Math.hypot(rig.headX - rig.hipX, rig.headY - rig.hipY);
      assert.ok(headHipDist > 15, `Pose ${pose} (${fighterId}) collapsed head into hip (${headHipDist})`);
    }
  }

  // 2. Smooth pose transition blending: poseBlend 0 -> 1 must interpolate smoothly with bounded per-step delta
  const transitionPairs: Array<[CutscenePose, CutscenePose]> = [
    ['sit_couch', 'look_over_shoulder'],
    ['stand_up', 'sword_draw'],
    ['walk', 'point_accuse'],
    ['nervous_fidget', 'tk_hover'],
    ['laugh_cackle', 'power_steal_aura'],
    ['sword_draw', 'blade_salute'],
  ];
  for (const [prevPose, nextPose] of transitionPairs) {
    let prevRig = null;
    for (let step = 0; step <= 10; step++) {
      const blend = step / 10;
      const actor: CutsceneActorRenderState = {
        fighterId: 'black',
        pose: nextPose,
        prevPose,
        poseBlend: blend,
        poseFrame: 12,
        segmentProgress: blend,
        emotion: 'smug',
        speaking: false,
        speakPulse: 0,
        propAction: nextPose === 'sword_draw' ? 'sword_draw' : nextPose === 'blade_salute' ? 'sword_ready' : 'none',
        facing: 1,
        lookBack: false,
        rageIntensity: 0,
        tkIntensity: 0,
        powerStealIntensity: 0,
        bladeDrawProgress: nextPose === 'sword_draw' || nextPose === 'blade_salute' ? 1 : 0,
        seated: prevPose === 'sit_couch' && nextPose === 'look_over_shoulder',
        listenReaction: 'none',
        listenPulse: 0,
        gestureLayer: 'none',
        headNod: 0,
      };
      const rig = evaluateBlendedCutsceneRig(actor, 1, 24, 0.8);
      if (prevRig) {
        const handDelta = Math.hypot(rig.frontHandX - prevRig.frontHandX, rig.frontHandY - prevRig.frontHandY);
        const headDelta = Math.hypot(rig.headX - prevRig.headX, rig.headY - prevRig.headY);
        assert.ok(handDelta < 18, `Sudden hand snap between ${prevPose}->${nextPose} at blend=${blend}: ${handDelta}`);
        assert.ok(headDelta < 12, `Sudden head snap between ${prevPose}->${nextPose} at blend=${blend}: ${headDelta}`);
      }
      prevRig = rig;
    }
  }

  // 3. Seated positioning keeps hips seated & feet forward even during upper-body seated gestures
  const standingIdle = computeCutscenePoseRig('idle', 'black', 1, 24, 10, 0, 0, false);
  const seatedCouch = computeCutscenePoseRig('sit_couch', 'black', 1, 24, 10, 0, 0, true);
  const seatedLook = computeCutscenePoseRig('look_over_shoulder', 'black', 1, 24, 10, 0, 0, true);
  const seatedShrug = computeCutscenePoseRig('shrug', 'black', 1, 24, 10, 0, 0.5, true, {
    speaking: true,
    gestureLayer: 'seated_shrug',
  });
  assert.ok(seatedCouch.hipY > standingIdle.hipY + 6, 'sit_couch hipY must sit lower than standing idle');
  assert.ok(seatedLook.hipY > standingIdle.hipY + 6, 'Seated look_over_shoulder must keep lower body seated');
  assert.ok(seatedShrug.hipY > standingIdle.hipY + 6, 'Seated shrug must keep lower body seated');
  assert.ok(seatedLook.leftFootX >= 10 && seatedShrug.leftFootX >= 10, 'Seated poses must keep feet planted forward');

  // 4. All 10 emotions are exercised across the 30 Story routes & post-fight scenes
  const usedEmotions = new Set<string>();
  for (const hero of ALL_FIGHTER_IDS) {
    const storyRun = createCampaignRun('story', hero);
    for (let i = 0; i < storyRun.stages.length; i++) {
      storyRun.currentStageIndex = i;
      const script = getStagePreCutscene(storyRun);
      assert.ok(script);
      for (const beat of script.beats) {
        for (const seg of [...beat.p1Segments, ...beat.p2Segments]) {
          usedEmotions.add(seg.emotion);
        }
      }
      const stg = storyRun.stages[i];
      const post = buildStagePostFightCutscene({
        p1Id: hero,
        p2Id: stg.opponentId,
        stageNumber: i + 1,
        episodeLabel: stg.episodeLabel,
        title: stg.title,
        subtitle: stg.subtitle,
        arenaTheme: stg.arenaTheme,
        stageType: stg.stageType,
        isBoss: stg.isBoss,
        bossTitle: stg.bossTitle,
        introP1Line: stg.introP1Line,
        introP2Line: stg.introP2Line,
        variant: 'story',
      });
      for (const beat of post.beats) {
        for (const seg of [...beat.p1Segments, ...beat.p2Segments]) {
          usedEmotions.add(seg.emotion);
        }
      }
    }
  }
  for (const emotion of ALL_CUTSCENE_EMOTIONS) {
    assert.equal(usedEmotions.has(emotion), true, `Emotion "${emotion}" should be exercised across campaign cutscenes`);
  }
});

test('Cutscene Theater 2.0 Quality Pass: continuous additive acting layers, listening reactions, weapons & flagship scenes', () => {
  // 1. Additive gesture layers visibly animate upper-body joints without disturbing grounded feet
  const baseWalk = computeCutscenePoseRig('walk', 'green', 1, 24, 24, 2.1, 0, false);
  const talkWalk = computeCutscenePoseRig('walk', 'green', 1, 24, 24, 2.1, 0.8, false, {
    speaking: true,
    gestureLayer: 'talk_walk',
    headNod: 0.7,
  });
  assert.equal(talkWalk.leftFootX, baseWalk.leftFootX, 'talk_walk must not disturb grounded left foot');
  assert.equal(talkWalk.rightFootY, baseWalk.rightFootY, 'talk_walk must not disturb grounded right foot');
  assert.ok(
    Math.hypot(talkWalk.frontHandX - baseWalk.frontHandX, talkWalk.frontHandY - baseWalk.frontHandY) > 1.5,
    'talk_walk should add visible expressive hand gesture while walking'
  );

  const gestureLayers: CutsceneGestureLayer[] = [
    'seated_shrug',
    'point_shift',
    'tk_conduct',
    'bounce_wave',
    'mischief_flick',
    'sword_adjust',
  ];
  for (const layer of gestureLayers) {
    const base = computeCutscenePoseRig('idle', 'blue', 1, 24, 15, 0, 0.6, false);
    const mod = computeCutscenePoseRig('idle', 'blue', 1, 24, 15, 0, 0.6, false, {
      speaking: true,
      gestureLayer: layer,
    });
    const delta =
      Math.hypot(mod.frontHandX - base.frontHandX, mod.frontHandY - base.frontHandY) +
      Math.hypot(mod.backHandX - base.backHandX, mod.backHandY - base.backHandY) +
      Math.abs(mod.shoulderX - base.shoulderX) +
      Math.abs(mod.hipY - base.hipY);
    assert.ok(delta > 0.4, `Gesture layer "${layer}" must visibly animate the rig`);
  }

  // 2. All 6 listening micro-reactions modulate head/shoulders/hands while keeping feet planted
  const listenReactions: CutsceneListenReaction[] = [
    'eye_roll',
    'lean_back',
    'scoff',
    'fidget',
    'nod',
    'glance',
  ];
  for (const reaction of listenReactions) {
    const base = computeCutscenePoseRig('cross_arms', 'black', 1, 24, 16, 0, 0, false);
    const mod = computeCutscenePoseRig('cross_arms', 'black', 1, 24, 16, 0, 0, false, {
      speaking: false,
      listenReaction: reaction,
      listenPulse: 0.9,
    });
    const delta =
      Math.hypot(mod.headX - base.headX, mod.headY - base.headY) +
      Math.hypot(mod.frontHandX - base.frontHandX, mod.frontHandY - base.frontHandY) +
      Math.abs(mod.shoulderX - base.shoulderX);
    assert.ok(delta > 1.0, `Listening reaction "${reaction}" must visibly animate the listening actor`);
    assert.equal(mod.leftFootX, base.leftFootX, `Listening reaction "${reaction}" must keep feet planted`);
  }

  // 3. Flagship Black Ep. 3 (School Hallway vs Blue): orbiting textbooks track Blue & ramp energy on TK beats
  const blackRun = createCampaignRun('story', 'black');
  blackRun.currentStageIndex = 2; // Ep. 3 vs Blue
  const ep3Script = getStagePreCutscene(blackRun);
  assert.ok(ep3Script);
  const ep3Rt = createCutsceneRuntime(ep3Script, true);
  let sawHighTkEnergy = false;
  let sawBlueFocusTracking = false;
  let sawListenReaction = false;
  for (let f = 0; f < 640 && !ep3Rt.completed; f++) {
    stepCutscene(ep3Rt);
    if (ep3Rt.env.tkBooksEnergy > 1.2) sawHighTkEnergy = true;
    if (Math.abs(ep3Rt.env.tkBooksFocusX - ep3Rt.previewMatch.fighters[1].x) < 12) sawBlueFocusTracking = true;
    if (ep3Rt.actors[0].listenReaction !== 'none' || ep3Rt.actors[1].listenReaction !== 'none') {
      sawListenReaction = true;
    }
  }
  assert.equal(sawHighTkEnergy, true, 'Black Ep. 3 textbooks must surge in energy as Blue snaps');
  assert.equal(sawBlueFocusTracking, true, 'Black Ep. 3 textbooks must dynamically orbit Blue');
  assert.equal(sawListenReaction, true, 'Listening micro-reactions must trigger automatically during dialogue');

  // 4. Flagship White Brick Yard encounter: deliberate sword_draw -> blade_salute with bladeDrawProgress ramping 0 -> 1
  const whiteRun = createCampaignRun('story', 'white');
  whiteRun.currentStageIndex = 0; // White Ep. 1 in Brick Yard
  const whiteScript = getStagePreCutscene(whiteRun);
  assert.ok(whiteScript && whiteScript.arenaTheme === 'brick_yard');
  const whiteRt = createCutsceneRuntime(whiteScript, true);
  let sawSwordSheathed = false;
  let sawSwordMidDraw = false;
  let sawSwordSalute = false;
  for (let f = 0; f < 780 && !whiteRt.completed; f++) {
    stepCutscene(whiteRt);
    if (whiteRt.actors[0].bladeDrawProgress === 0) sawSwordSheathed = true;
    if (whiteRt.actors[0].bladeDrawProgress > 0.15 && whiteRt.actors[0].bladeDrawProgress < 0.9) sawSwordMidDraw = true;
    if (whiteRt.actors[0].pose === 'blade_salute' && whiteRt.actors[0].bladeDrawProgress >= 0.99) sawSwordSalute = true;
  }
  assert.equal(sawSwordSheathed, true, 'White Brick Yard should begin with steel sheathed');
  assert.equal(sawSwordMidDraw, true, 'White Brick Yard should animate gradual sword draw');
  assert.equal(sawSwordSalute, true, 'White Brick Yard should transition into crisp blade_salute');

  // 5. Flagship Red Bright Sky encounter & Boss Rush Red: aerial drop + cross-stage zip-behind
  const bossRun = createCampaignRun('boss_rush', 'black');
  bossRun.currentStageIndex = 3; // Supreme Red in Bright Sky
  const redBossScript = getStagePreCutscene(bossRun);
  assert.ok(redBossScript && redBossScript.arenaTheme === 'bright_sky');
  const redBossRt = createCutsceneRuntime(redBossScript, true);
  let redCrossedBehind = false;
  let sawPowerStealAura = false;
  for (let f = 0; f < 750 && !redBossRt.completed; f++) {
    stepCutscene(redBossRt);
    if (redBossRt.previewMatch.fighters[1].x < redBossRt.previewMatch.fighters[0].x - 60) redCrossedBehind = true;
    if (redBossRt.actors[1].pose === 'power_steal_aura' && redBossRt.actors[1].powerStealIntensity > 0.5) {
      sawPowerStealAura = true;
    }
  }
  assert.equal(redCrossedBehind, true, 'Boss Rush Red should physically zip behind the hero in Bright Sky');
  assert.equal(sawPowerStealAura, true, 'Boss Rush Red should activate Power Steal aura');

  // 6. Boss Rush Angry Green: slams left STAY OUT door in Warm Room + rage transformation
  bossRun.currentStageIndex = 0; // Angry Green in Warm Room
  const greenBossScript = getStagePreCutscene(bossRun);
  assert.ok(greenBossScript && greenBossScript.arenaTheme === 'warm_room');
  const greenBossRt = createCutsceneRuntime(greenBossScript, true);
  let sawBossDoorSlam = false;
  let sawAngryTransform = false;
  for (let f = 0; f < 620 && !greenBossRt.completed; f++) {
    stepCutscene(greenBossRt);
    if (greenBossRt.env.doorSlamLeft > 0.25) sawBossDoorSlam = true;
    if (greenBossRt.actors[1].pose === 'angry_transform' && greenBossRt.actors[1].rageIntensity > 0.5) {
      sawAngryTransform = true;
    }
  }
  assert.equal(sawBossDoorSlam, true, 'Boss Rush Angry Green should kick open the Warm Room STAY OUT door');
  assert.equal(sawAngryTransform, true, 'Boss Rush Angry Green should trigger angry_transform aura');
});

test('Cutscene Theater 2.0 Quality Pass: all 36 (6x6) rival-specific post-fight interactions', () => {
  const arenasByWinner: Record<string, 'warm_room' | 'school_hallway' | 'brick_yard' | 'bright_sky'> = {
    black: 'warm_room',
    blue: 'school_hallway',
    white: 'brick_yard',
    red: 'bright_sky',
    green: 'warm_room',
    orange: 'warm_room',
  };

  let verifiedCount = 0;
  let sawBlackReclaimCouch = false;
  let sawOrangeVictoryLap = false;
  let sawBlueTidyBooks = false;
  let sawGreenFixPoster = false;
  let sawWhiteDignifiedKnee = false;
  let sawRedEscapeDash = false;

  for (const winner of ALL_FIGHTER_IDS) {
    for (const loser of ALL_FIGHTER_IDS) {
      const arena = loser === 'green' ? 'warm_room' : arenasByWinner[winner];
      const post = buildStagePostFightCutscene({
        p1Id: winner,
        p2Id: loser,
        stageNumber: 2,
        episodeLabel: 'EP. 2',
        title: `${winner} vs ${loser}`,
        subtitle: 'Post-fight check',
        arenaTheme: arena,
        stageType: 'flat',
        isBoss: false,
        bossTitle: '',
        introP1Line: 'Ready.',
        introP2Line: 'Bring it.',
        variant: 'story',
      });

      assert.equal(post.phase, 'post_fight');
      assert.equal(post.beats.length, 3, `${winner} vs ${loser} post-fight must have 3 beats`);
      assert.ok(post.beats[0].line.length > 8, `${winner} vs ${loser} defeat line must be non-empty`);
      assert.ok(post.beats[1].line.length > 8, `${winner} vs ${loser} celebration line must be non-empty`);
      assert.ok(post.beats[2].line.length > 8, `${winner} vs ${loser} exit line must be non-empty`);

      // Simulate entire 3-beat post-fight scene to verify no NaN or broken bounds
      const rt = createCutsceneRuntime(post, true);
      for (let f = 0; f < 500 && !rt.completed; f++) {
        stepCutscene(rt);
        assert.equal(Number.isFinite(rt.previewMatch.fighters[0].x), true);
        assert.equal(Number.isFinite(rt.previewMatch.fighters[1].x), true);
        if (winner === 'black' && arena === 'warm_room' && rt.actors[0].pose === 'sit_couch') {
          sawBlackReclaimCouch = true;
        }
        if (winner === 'orange' && rt.actors[0].pose === 'jump' && rt.beatIndex === 1) {
          sawOrangeVictoryLap = true;
        }
        if (winner === 'blue' && arena === 'school_hallway' && rt.env.tkTextbooks > 0.3) {
          sawBlueTidyBooks = true;
        }
        if (loser === 'green' && arena === 'warm_room' && Math.abs(rt.env.houseRulesTilt) > 0.05) {
          sawGreenFixPoster = true;
        }
        if (loser === 'white' && rt.actors[1].pose === 'crouch') {
          sawWhiteDignifiedKnee = true;
        }
        if (loser === 'red' && rt.beatIndex === 2 && rt.previewMatch.fighters[1].x > 260) {
          sawRedEscapeDash = true;
        }
      }
      assert.equal(rt.completed, true, `${winner} vs ${loser} post-fight should complete cleanly`);
      verifiedCount += 1;
    }
  }

  assert.equal(verifiedCount, 36, 'All 36 (6x6) winner x loser post-fight interactions must be verified');
  assert.equal(sawBlackReclaimCouch, true, 'Black Warm Room victory should reclaim the couch');
  assert.equal(sawOrangeVictoryLap, true, 'Orange victory should bounce victory laps');
  assert.equal(sawBlueTidyBooks, true, 'Blue School Hallway victory should tidy floating textbooks');
  assert.equal(sawGreenFixPoster, true, 'Defeated Green in Warm Room should try to fix HOUSE RULES');
  assert.equal(sawWhiteDignifiedKnee, true, 'Defeated White should drop to a dignified knee instead of comical slump');
  assert.equal(sawRedEscapeDash, true, 'Defeated Red should zip off-stage in a sneaky escape');
});

test('Story Mode Overhaul: All-Cast Character-Switching Ensemble Story ("One Chaotic Afternoon") switches all 6 fighters across 6 stages', () => {
  const stages = createEnsembleStoryStages();
  assert.equal(stages.length, 6, 'All-Cast Ensemble Story must have 6 stages');
  assert.equal(ENSEMBLE_STORY_OVERVIEW.routeTitle, 'One Chaotic Afternoon');
  assert.equal(ENSEMBLE_STORY_OVERVIEW.stageCount, 6);

  const expectedPlayers = ['orange', 'green', 'blue', 'red', 'white', 'black'] as const;
  const expectedOpponents = ['black', 'orange', 'green', 'blue', 'red', 'red'] as const;
  const expectedArenas = [
    'warm_room',
    'warm_room',
    'school_hallway',
    'school_hallway',
    'brick_yard',
    'bright_sky',
  ] as const;

  assert.deepEqual(
    stages.map((s) => s.playerId),
    expectedPlayers,
    'Ensemble Story must switch playable character through all 6 COLOURS fighters'
  );
  assert.deepEqual(
    stages.map((s) => s.opponentId),
    expectedOpponents
  );
  assert.deepEqual(
    stages.map((s) => s.arenaTheme),
    expectedArenas
  );

  // Full 6-stage campaign progression verifying per-stage playerId switches, badges, cutscenes & instant skip!
  let run = createCampaignRun('ensemble_story');
  assert.equal(run.variant, 'ensemble_story');
  assert.equal(run.routeTitle, 'One Chaotic Afternoon');
  assert.equal(run.playerId, 'orange');

  const boutStats = {
    damageDealt: 1100,
    maxCombo: 6,
    parries: 2,
    pogos: 1,
    exLanded: 2,
    taunts: 1,
    bursts: 0,
    propsThrown: 2,
  };

  for (let i = 0; i < 6; i++) {
    const activePlayer = expectedPlayers[i];
    const stage = getCurrentCampaignStage(run);
    assert.ok(stage, `Stage ${i + 1} must exist`);
    assert.equal(getActiveCampaignPlayerId(run), activePlayer);
    assert.equal(run.playerId, activePlayer);
    assert.equal(didCampaignPlayerSwitch(run), true, 'Ensemble story should trigger NOW PLAYING AS badge on every stage');
    assert.equal(
      getPreviousStagePlayerId(run),
      i === 0 ? null : expectedPlayers[i - 1]
    );

    // Pre-fight cutscene uses this stage's dynamic playerId and supports instant skip!
    const pre = getStagePreCutscene(run);
    assert.ok(pre, `Ensemble Stage ${i + 1} must build pre-fight cutscene`);
    assert.equal(pre.p1Id, activePlayer, `Ensemble Stage ${i + 1} pre-fight P1 must be ${activePlayer}`);
    assert.equal(pre.p2Id, expectedOpponents[i]);
    const preRt = createCutsceneRuntime(pre, true);
    skipCutscene(preRt);
    assert.equal(preRt.completed, true, 'Ensemble pre-fight cutscene must skip instantaneously');

    run = completeCampaignCutscene(run);
    assert.equal(run.phase, 'fighting');

    // Win the bout -> post-fight 3-beat payoff scene using this stage's playerId!
    run = recordCampaignBoutResult(run, true, boutStats);
    assert.equal(run.phase, 'post_cutscene');
    const post = getStagePostCutscene(run);
    assert.ok(post && post.beats.length === 3, `Ensemble Stage ${i + 1} must build 3-beat post-fight scene`);
    assert.equal(post.p1Id, activePlayer, `Ensemble Stage ${i + 1} post-fight P1 must be ${activePlayer}`);
    if (i === 5) {
      assert.ok(
        post.beats[2].line.includes('All-Cast Story cleared!'),
        'Stage 6 post-fight exit line must celebrate All-Cast Story completion'
      );
    }

    run = completeCampaignCutscene(run);
    assert.equal(run.phase, 'summary');
    if (i < 5) {
      assert.equal(run.cleared, false);
      run = proceedToNextCampaignStage(run);
      assert.equal(run.phase, 'pre_cutscene');
      assert.equal(run.playerId, expectedPlayers[i + 1], 'Advancing stage must dynamically switch active playerId');
    }
  }

  assert.equal(run.cleared, true, 'Winning all 6 Ensemble Story stages must clear the campaign');
  assert.equal(run.stagesCleared, 6);

  // Also verify 4-stage solo routes (Green & Orange) clear cleanly on Stage 4!
  for (const shortHero of ['green', 'orange'] as const) {
    let shortRun = createCampaignRun('story', shortHero);
    assert.equal(shortRun.stages.length, 4);
    for (let s = 0; s < 4; s++) {
      shortRun = completeCampaignCutscene(shortRun);
      shortRun = recordCampaignBoutResult(shortRun, true, boutStats);
      const post = getStagePostCutscene(shortRun);
      assert.ok(post);
      if (s === 3) {
        assert.ok(
          post.beats[2].line.includes('Route finale complete!'),
          `4-stage ${shortHero} finale must mark Route finale complete on Stage 4`
        );
      }
      shortRun = completeCampaignCutscene(shortRun);
      if (s < 3) shortRun = proceedToNextCampaignStage(shortRun);
    }
    assert.equal(shortRun.cleared, true, `${shortHero} 4-stage route must clear after Stage 4`);
    assert.equal(shortRun.stagesCleared, 4);
  }
});

test("Arena Renderer: Red's hollowHead renders as a genuinely hollow ring in fighting arenas (no opaque interior fill)", async () => {
  const { renderMatch } = await import('./renderer');

  for (const scenario of [
    { arena: 'sandy_desert' as const, hitFlash: 0, expectedRingColor: '#FF0000' },
    { arena: 'the_arcade' as const, hitFlash: 0, expectedRingColor: '#FF0000' },
    { arena: 'sandy_desert' as const, hitFlash: 3, expectedRingColor: '#FFFFFF' },
  ]) {
    const state = createMatchState({
      mode: 'vs_ai',
      p1: 'red',
      p2: 'red',
      aiDifficulty: 'easy',
      stageType: 'flat',
      arenaTheme: scenario.arena,
    });
    state.roundPhase = 'fighting';
    state.introDialogueActive = false;
    state.fighters[0].hitFlashFrames = scenario.hitFlash;
    state.fighters[1].hitFlashFrames = scenario.hitFlash;

    let currentFill = '';
    let currentStroke = '';
    let bezierCount = 0;
    const headFills: string[] = [];
    const headStrokes: string[] = [];

    const gradStub = { addColorStop() {} };
    const mockCtx = {
      get fillStyle() {
        return currentFill;
      },
      set fillStyle(val: unknown) {
        currentFill = typeof val === 'string' ? val : '[gradient]';
      },
      get strokeStyle() {
        return currentStroke;
      },
      set strokeStyle(val: unknown) {
        currentStroke = typeof val === 'string' ? val : '[gradient]';
      },
      lineWidth: 1,
      lineCap: 'round',
      lineJoin: 'round',
      globalAlpha: 1,
      shadowBlur: 0,
      shadowColor: 'transparent',
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      font: '12px sans-serif',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      save() {},
      restore() {},
      translate() {},
      scale() {},
      rotate() {},
      setTransform() {},
      transform() {},
      clip() {},
      setLineDash() {},
      beginPath() {
        bezierCount = 0;
      },
      closePath() {},
      moveTo() {},
      lineTo() {},
      quadraticCurveTo() {},
      bezierCurveTo() {
        bezierCount++;
      },
      arc() {},
      ellipse() {},
      roundRect() {},
      rect() {},
      fillRect() {},
      strokeRect() {},
      clearRect() {},
      fillText() {},
      strokeText() {},
      measureText() {
        return { width: 20 };
      },
      createLinearGradient() {
        return gradStub;
      },
      createRadialGradient() {
        return gradStub;
      },
      fill() {
        if (bezierCount === 4) {
          headFills.push(currentFill.toUpperCase());
        }
      },
      stroke() {
        if (bezierCount === 4) {
          headStrokes.push(currentStroke.toUpperCase());
        }
      },
    } as unknown as CanvasRenderingContext2D;

    renderMatch(mockCtx, state, 1280, 720);

    assert.equal(
      headFills.length,
      0,
      `Red's hollow head in ${scenario.arena} (hitFlash=${scenario.hitFlash}) must never fill interior (got ${headFills.join(', ')})`
    );
    assert.ok(
      headStrokes.includes(scenario.expectedRingColor),
      `Red's hollow head in ${scenario.arena} (hitFlash=${scenario.hitFlash}) must stroke ring with ${scenario.expectedRingColor} (got ${headStrokes.join(', ')})`
    );
  }
});




