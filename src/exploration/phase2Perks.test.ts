import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { FighterId } from '../engine/types';
import {
  buildExplorationHudSnapshot,
  createExplorationState,
  EMPTY_EXPLORATION_INPUT,
  EXPLORATION_PHYSICS,
  findNearestSetPiece,
  getSetPieceDefinition,
  getSetPieceRuntime,
  stepExploration,
  triggerSetPieceInteraction,
} from './engine';
import { computeMinimapWindowBounds } from './minimapRenderer';
import {
  CHARACTER_EXPLORATION_PERKS,
  countBlackResonanceTargets,
  getCharacterExplorationPerk,
  getEffectiveDestructibleSmashDamage,
  getEffectiveHazardRecoil,
  getEffectiveInteractableRange,
  getEffectiveSprintSpeed,
} from './perks';

const ALL_PLAYABLE_IDS: FighterId[] = [
  'green',
  'blue',
  'black',
  'orange',
  'red',
  'white',
];

describe('Update 2D.2 Phase 2 — Six Character Exploration Perks', () => {
  it('defines distinct exploration-only perks for all 6 playable characters with zero combat coupling', () => {
    const names = new Set<string>();
    for (const id of ALL_PLAYABLE_IDS) {
      const perk = getCharacterExplorationPerk(id);
      assert.equal(perk.fighterId, id);
      assert.ok(perk.name.length > 0);
      assert.ok(perk.shortSummary.length > 0);
      names.add(perk.name);
    }
    assert.equal(names.size, 6);
    assert.equal(Object.keys(CHARACTER_EXPLORATION_PERKS).length, 6);
  });

  it('Green (Heavy Shoulder): delivers 2x sprint-smash power, earlier shoulder-barge break, and 35% softer hazard recoil', () => {
    assert.equal(getEffectiveDestructibleSmashDamage('green', 1), 2);
    assert.equal(getEffectiveDestructibleSmashDamage('blue', 1), 1);

    const greenRecoil = getEffectiveHazardRecoil('green', 6.8, -8.0);
    const blueRecoil = getEffectiveHazardRecoil('blue', 6.8, -8.0);
    assert.ok(Math.abs(greenRecoil.recoilVx - blueRecoil.recoilVx * 0.65) < 1e-6);
    assert.ok(Math.abs(greenRecoil.recoilVy - blueRecoil.recoilVy * 0.65) < 1e-6);

    // Live sprint shoulder-barge through 2-HP barricade in forest_creek_crossing
    const state = createExplorationState('forest_creek_crossing', 1280, 720, 'green');
    const barDef = getSetPieceDefinition(state.area, 'creek_dry_root_barricade')!;
    const barRt = getSetPieceRuntime(state, 'creek_dry_root_barricade')!;
    assert.ok(barDef && barRt);
    barRt.hp = 2;
    barRt.maxHp = 2;
    barRt.broken = false;

    state.player.x = barDef.x - 105;
    state.player.y = barDef.y;
    const sprintRight = { ...EMPTY_EXPLORATION_INPUT, right: true, sprint: true };
    for (let f = 0; f < 30; f += 1) {
      stepExploration(state, sprintRight, 1280, 720);
      if (barRt.broken) break;
    }
    assert.equal(barRt.broken, true, 'Green Heavy Shoulder should shoulder-smash 2-HP barricade cleanly');
  });

  it('Blue (Telekinetic Reach): reaches relays from afar while keeping doorways identical & baseline accessible', () => {
    const blueState = createExplorationState('forest_creek_crossing', 1280, 720, 'blue');
    const greenState = createExplorationState('forest_creek_crossing', 1280, 720, 'green');
    const winchDef = getSetPieceDefinition(blueState.area, 'creek_timber_winch')!;
    assert.ok(winchDef);

    // Stand 145px away horizontally (beyond baseline 76-96px, within Blue's +95px Telekinetic Reach)
    const testX = winchDef.x - 145;
    blueState.player.x = testX;
    blueState.player.y = winchDef.y;
    greenState.player.x = testX;
    greenState.player.y = winchDef.y;

    assert.equal(
      findNearestSetPiece(blueState)?.def.id,
      'creek_timber_winch',
      'Blue should reach the relay telekinetically from 145px away'
    );
    assert.equal(
      findNearestSetPiece(greenState),
      null,
      'Baseline characters should not reach from 145px away'
    );

    // Blue triggers the relay from afar cleanly
    const toggled = triggerSetPieceInteraction(blueState);
    assert.equal(toggled, true);
    assert.equal(
      getSetPieceRuntime(blueState, 'creek_timber_winch')?.relayStatus,
      'active'
    );

    // Baseline character can STILL reach and trigger the relay at normal range (zero gating!)
    greenState.player.x = winchDef.x - 40;
    assert.equal(findNearestSetPiece(greenState)?.def.id, 'creek_timber_winch');

    // Area transitions/exits do NOT expand range for Blue, while inspectables gain +36px
    assert.equal(
      getEffectiveInteractableRange('blue', { actionKind: 'transition', range: 70 }),
      70
    );
    assert.equal(
      getEffectiveInteractableRange('blue', { actionKind: 'exit_placeholder', range: 70 }),
      70
    );
    assert.equal(
      getEffectiveInteractableRange('blue', { actionKind: 'notice', range: 70 }),
      106
    );
    assert.equal(
      getEffectiveInteractableRange('blue', { actionKind: 'police_board', range: 70 }),
      106
    );
  });

  it('Black (Jail-Orb Resonance): senses nearby relays & barricades and updates count when cleared', () => {
    const blackState = createExplorationState('forest_creek_crossing', 1280, 720, 'black');
    const winchDef = getSetPieceDefinition(blackState.area, 'creek_timber_winch')!;
    assert.ok(winchDef);

    blackState.player.x = winchDef.x - 120;
    blackState.player.y = winchDef.y;

    const initialCount = countBlackResonanceTargets(
      'black',
      blackState.area,
      blackState.setPieces,
      blackState.player.x,
      blackState.player.y
    );
    assert.ok(initialCount >= 1, 'Black should detect nearby unactivated relay/barricade');

    // HUD snapshot surfaces resonance count for Black
    const hudBefore = buildExplorationHudSnapshot(blackState);
    assert.equal(hudBefore.activePerk.name, 'Jail-Orb Resonance');
    assert.equal(hudBefore.activePerk.resonanceNearbyCount, initialCount);

    // Non-Black characters never report Jail-Orb Resonance targets
    assert.equal(
      countBlackResonanceTargets(
        'green',
        blackState.area,
        blackState.setPieces,
        blackState.player.x,
        blackState.player.y
      ),
      0
    );

    // Activating the relay reduces resonance count by 1
    blackState.player.x = winchDef.x;
    triggerSetPieceInteraction(blackState);
    const afterCount = countBlackResonanceTargets(
      'black',
      blackState.area,
      blackState.setPieces,
      winchDef.x - 120,
      winchDef.y
    );
    assert.equal(afterCount, initialCount - 1);
  });

  it('Orange (Spring-Step Stride): modest +10% sprint boost with STRICTLY NO landing rebound or jump boost', () => {
    const baseSprint = EXPLORATION_PHYSICS.maxSprintSpeed;
    const orangeSprint = getEffectiveSprintSpeed('orange', baseSprint);
    assert.ok(
      Math.abs(orangeSprint - baseSprint * 1.1) < 1e-6,
      'Orange sprint speed should be exactly +10%'
    );
    for (const other of ['green', 'blue', 'black', 'red', 'white'] as FighterId[]) {
      assert.equal(getEffectiveSprintSpeed(other, baseSprint), baseSprint);
    }

    // Live sprint test on open street stretch
    const orangeState = createExplorationState('neighbourhood_street', 1280, 720, 'orange');
    const greenState = createExplorationState('neighbourhood_street', 1280, 720, 'green');
    orangeState.player.x = 900;
    greenState.player.x = 900;

    const sprintRight = { ...EMPTY_EXPLORATION_INPUT, right: true, sprint: true };
    for (let f = 0; f < 25; f += 1) {
      stepExploration(orangeState, sprintRight, 1280, 720);
      stepExploration(greenState, sprintRight, 1280, 720);
    }
    assert.ok(
      orangeState.player.vx > greenState.player.vx + 0.4,
      `Orange (${orangeState.player.vx}) should outpace baseline sprint (${greenState.player.vx}) smoothly`
    );

    // Verify STRICTLY NO landing rebound mechanic: jump and land -> stays grounded with vy === 0
    const jumpState = createExplorationState('neighbourhood_street', 1280, 720, 'orange');
    jumpState.player.x = 900;
    stepExploration(
      jumpState,
      { ...EMPTY_EXPLORATION_INPUT, jump: true, jumpPressed: true },
      1280,
      720
    );
    assert.equal(jumpState.player.grounded, false);
    assert.equal(
      jumpState.player.vy,
      EXPLORATION_PHYSICS.jumpVelocity + EXPLORATION_PHYSICS.gravity,
      'Orange jump velocity must match baseline'
    );

    let landed = false;
    for (let f = 0; f < 90; f += 1) {
      stepExploration(jumpState, EMPTY_EXPLORATION_INPUT, 1280, 720);
      if (jumpState.player.grounded) {
        landed = true;
        // Step 3 more frames to confirm zero bounce/rebound
        for (let k = 0; k < 3; k += 1) {
          stepExploration(jumpState, EMPTY_EXPLORATION_INPUT, 1280, 720);
          assert.equal(
            jumpState.player.grounded,
            true,
            'Orange must stay grounded on landing (no rebound mechanic)'
          );
          assert.equal(jumpState.player.vy, 0);
        }
        break;
      }
    }
    assert.equal(landed, true);
  });

  it('Red (Option R1 — Brazen Bluff & Reckless Smash): 2x smash with full sprint momentum and Brazen Bluff flag', () => {
    const redPerk = getCharacterExplorationPerk('red');
    assert.equal(redPerk.hasBrazenBluff, true);
    assert.equal(redPerk.keepSprintMomentumOnSmash, true);
    assert.equal(redPerk.destructibleSmashMultiplier, 2.0);
    for (const other of ['green', 'blue', 'black', 'orange', 'white'] as FighterId[]) {
      assert.equal(getCharacterExplorationPerk(other).hasBrazenBluff, false);
    }

    // Live sprint-smash test through creek_dry_root_barricade
    const redState = createExplorationState('forest_creek_crossing', 1280, 720, 'red');
    const barDef = getSetPieceDefinition(redState.area, 'creek_dry_root_barricade')!;
    const barRt = getSetPieceRuntime(redState, 'creek_dry_root_barricade')!;
    barRt.hp = 2;
    barRt.maxHp = 2;
    barRt.broken = false;

    redState.player.x = barDef.x - 120;
    redState.player.y = barDef.y;
    const sprintRight = { ...EMPTY_EXPLORATION_INPUT, right: true, sprint: true };
    let smashedWithMomentum = false;
    for (let f = 0; f < 40; f += 1) {
      stepExploration(redState, sprintRight, 1280, 720);
      if (barRt.broken) {
        smashedWithMomentum =
          redState.player.vx >= EXPLORATION_PHYSICS.maxSprintSpeed * 0.92;
        break;
      }
    }
    assert.equal(barRt.broken, true, 'Red should smash through barricade while sprinting');
    assert.equal(
      smashedWithMomentum,
      true,
      'Red Reckless Sprint-Smash must preserve full sprint momentum'
    );
  });

  it('White (Tactical Eye): widens live minimap window by +25% and enables hazard timing & minimap markers', () => {
    const whitePerk = getCharacterExplorationPerk('white');
    assert.equal(whitePerk.showsHazardTimingOverlay, true);
    assert.equal(whitePerk.showsMinimapTacticalMarkers, true);

    const baseWin = computeMinimapWindowBounds(4000, 1800, 'close', 'green').windowWidth;
    const whiteWin = computeMinimapWindowBounds(4000, 1800, 'close', 'white').windowWidth;
    assert.equal(baseWin, 1340);
    assert.equal(whiteWin, Math.round(1340 * 1.25));

    const whiteState = createExplorationState('greens_living_room', 1280, 720, 'white');
    const hud = buildExplorationHudSnapshot(whiteState);
    assert.equal(hud.activePerk.name, 'Tactical Eye');
    assert.equal(hud.activePerk.showsTacticalEye, true);
  });

  it('preserves strict lineless zero-stroke discipline inside setPieceRenderer.ts', () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), 'src/exploration/setPieceRenderer.ts'),
      'utf8'
    );
    assert.equal(/\.\s*stroke\s*\(/.test(src), false);
    assert.equal(/\.\s*strokeRect\s*\(/.test(src), false);
    assert.equal(/\.\s*setLineDash\s*\(/.test(src), false);
  });
});
