import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ASSIST_MOVES,
  PLAYABLE_TAG_ROSTER,
  TAG_SWAP_BASE_INVULN_FRAMES,
  TAG_SWAP_COOLDOWN_FRAMES,
  computeEffectiveAssistCooldown,
  computeEffectiveTagCooldown,
  computeSharedTeamMaxHp,
  getTeamSynergy,
  isPlayableTagFighter,
  isTagModeAllowedForGameMode,
  isValidTagTeam,
  listAllValidTeamPairs,
  resolveDistinctPartner,
} from './tagTeam';
import {
  EMPTY_INPUT,
  buildHudSnapshot,
  canCallAssist,
  canTriggerTagSwap,
  createMatchState,
  resetRound,
  stepSimulation,
} from './combat';
import { FIGHTERS } from './fighters';
import type { FighterId, InputState, MatchState } from './types';

function makeFightingState(opts: {
  p1?: FighterId;
  p2?: FighterId;
  p1Partner?: FighterId;
  p2Partner?: FighterId;
  tagTeamEnabled?: boolean;
  mode?: 'vs_ai' | 'local_2p' | 'arcade' | 'training' | 'story' | 'boss_rush';
}): MatchState {
  const state = createMatchState({
    p1: opts.p1 ?? 'orange',
    p2: opts.p2 ?? 'red',
    p1Partner: opts.p1Partner ?? 'blue',
    p2Partner: opts.p2Partner ?? 'black',
    tagTeamEnabled: opts.tagTeamEnabled ?? true,
    mode: opts.mode ?? 'vs_ai',
    aiDifficulty: 'dummy',
    stageType: 'flat',
  });
  state.roundPhase = 'fighting';
  state.phaseFrames = 0;
  return state;
}

function withInput(patch: Partial<InputState>): InputState {
  return { ...EMPTY_INPUT, ...patch };
}

describe('2v2 Tag-Team & Assist Duels', () => {
  it('validates exactly 30 distinct playable team pairs and rejects Grey & self-pairs', () => {
    assert.equal(PLAYABLE_TAG_ROSTER.length, 6);
    assert.equal(isPlayableTagFighter('grey'), false);
    assert.equal(isValidTagTeam('orange', 'orange'), false);
    assert.equal(isValidTagTeam('grey', 'blue'), false);
    assert.equal(isValidTagTeam('blue', 'grey'), false);

    const pairs = listAllValidTeamPairs();
    assert.equal(pairs.length, 30);
    const uniqueKeys = new Set(pairs.map(([a, b]) => `${a}->${b}`));
    assert.equal(uniqueKeys.size, 30);
    for (const [lead, partner] of pairs) {
      assert.notEqual(lead, partner);
      assert.equal(isValidTagTeam(lead, partner), true);
    }

    for (const lead of PLAYABLE_TAG_ROSTER) {
      const resolved = resolveDistinctPartner(lead, lead);
      assert.notEqual(resolved, lead);
      assert.equal(isPlayableTagFighter(resolved), true);
    }
  });

  it('allows Tag Mode in Versus/Arcade/Training and strictly enforces 1v1 in Story & Boss Rush', () => {
    assert.equal(isTagModeAllowedForGameMode('vs_ai'), true);
    assert.equal(isTagModeAllowedForGameMode('local_2p'), true);
    assert.equal(isTagModeAllowedForGameMode('arcade'), true);
    assert.equal(isTagModeAllowedForGameMode('training'), true);
    assert.equal(isTagModeAllowedForGameMode('story'), false);
    assert.equal(isTagModeAllowedForGameMode('boss_rush'), false);

    for (const blockedMode of ['story', 'boss_rush'] as const) {
      const state = makeFightingState({
        mode: blockedMode,
        p1: 'orange',
        p2: 'red',
        p1Partner: 'green',
        p2Partner: 'black',
        tagTeamEnabled: true,
      });
      assert.equal(state.tagTeamEnabled, false);
      assert.deepEqual(state.tagPartners, [null, null]);
      assert.equal(state.fighters[0].maxHp, FIGHTERS.orange.maxHp);
      assert.equal(state.fighters[1].maxHp, FIGHTERS.red.maxHp);
    }
  });

  it('preserves standard 1v1 fallback when Tag Mode is disabled', () => {
    const state = makeFightingState({
      mode: 'vs_ai',
      p1: 'orange',
      p2: 'red',
      tagTeamEnabled: false,
    });
    assert.equal(state.tagTeamEnabled, false);
    assert.equal(state.fighters[0].maxHp, FIGHTERS.orange.maxHp);
    assert.equal(canCallAssist(state, 0), false);
    assert.equal(canTriggerTagSwap(state, 0), false);

    stepSimulation(
      state,
      withInput({ assistPressed: true, tagSwapPressed: true }),
      EMPTY_INPUT
    );
    assert.equal(state.activeAssists.length, 0);
    assert.equal(state.fighters[0].id, 'orange');

    const hud = buildHudSnapshot(state);
    assert.equal(hud.tagTeamEnabled, false);
    assert.deepEqual(hud.partners, [null, null]);
  });

  it('computes shared team HP pool and exposes partner strip telemetry in HUD snapshot', () => {
    const state = makeFightingState({
      p1: 'green',
      p1Partner: 'orange',
      p2: 'white',
      p2Partner: 'blue',
      tagTeamEnabled: true,
    });

    const expectedP1Max = computeSharedTeamMaxHp(FIGHTERS.green.maxHp, FIGHTERS.orange.maxHp);
    const expectedP2Max = computeSharedTeamMaxHp(FIGHTERS.white.maxHp, FIGHTERS.blue.maxHp);
    assert.equal(state.fighters[0].maxHp, expectedP1Max);
    assert.equal(state.fighters[1].maxHp, expectedP2Max);

    const hud = buildHudSnapshot(state);
    assert.equal(hud.tagTeamEnabled, true);
    assert.equal(hud.partners[0]?.id, 'orange');
    assert.equal(hud.partners[0]?.assistShortTag, ASSIST_MOVES.orange.shortTag);
    assert.equal(hud.partners[0]?.synergyTitle, 'Big Brother Watch');
    assert.equal(hud.partners[1]?.id, 'blue');
    assert.equal(hud.partners[1]?.synergyTitle, 'By The Book');
  });

  it('enforces assist cooldown gating, clean exit, and round reset', () => {
    const state = makeFightingState({
      p1: 'orange',
      p1Partner: 'red',
      p2: 'blue',
      p2Partner: 'white',
    });

    assert.equal(canCallAssist(state, 0), true);
    stepSimulation(state, withInput({ assistPressed: true }), EMPTY_INPUT);

    assert.equal(state.activeAssists.length, 1);
    assert.equal(state.activeAssists[0].fighterId, 'red');
    const partner = state.tagPartners[0];
    assert.ok(partner);
    const expectedCd = computeEffectiveAssistCooldown('orange', 'red');
    assert.equal(partner.assistCooldown, expectedCd);
    assert.equal(canCallAssist(state, 0), false);

    // Spamming assistPressed during cooldown must NOT spawn a second assist
    stepSimulation(state, withInput({ assistPressed: true }), EMPTY_INPUT);
    assert.equal(state.activeAssists.length, 1);

    // Step through full enter + active + exit lifecycle
    const totalLifecycle =
      ASSIST_MOVES.red.enterFrames +
      ASSIST_MOVES.red.activeFrames +
      ASSIST_MOVES.red.exitFrames +
      5;
    for (let f = 0; f < totalLifecycle; f++) {
      stepSimulation(state, EMPTY_INPUT, EMPTY_INPUT);
    }
    assert.equal(state.activeAssists.length, 0);
    assert.ok(partner.assistCooldown > 0, 'cooldown must still remain after assist exits');
    assert.equal(canCallAssist(state, 0), false);

    // Step remaining cooldown frames
    const remaining = partner.assistCooldown + 2;
    for (let f = 0; f < remaining; f++) {
      stepSimulation(state, EMPTY_INPUT, EMPTY_INPUT);
    }
    assert.equal(partner.assistCooldown, 0);
    assert.equal(canCallAssist(state, 0), true);

    // Call again and verify resetRound clears cooldown & active assists
    stepSimulation(state, withInput({ assistPressed: true }), EMPTY_INPUT);
    assert.equal(state.activeAssists.length, 1);
    resetRound(state, false);
    assert.equal(state.activeAssists.length, 0);
    assert.equal(state.tagPartners[0]?.assistCooldown, 0);
    assert.equal(state.tagPartners[0]?.tagCooldown, 0);
  });

  it('executes all 6 signature assist moves accurately (including non-superpowered Orange, Green shield, and Blue/White waves)', () => {
    // Canon check: Orange's assist is athletic only (no superpowers)
    assert.equal(ASSIST_MOVES.orange.spawnsProjectile, undefined);
    assert.equal(ASSIST_MOVES.orange.grantsLeadShield, undefined);
    assert.ok(ASSIST_MOVES.orange.knockbackY < -10);
    assert.match(ASSIST_MOVES.orange.description.toLowerCase(), /no powers|athletic/);

    // 1) Melee assists (Orange pop-up, Red rush jab, Black low sweep) deal damage at close range
    for (const partnerId of ['orange', 'red', 'black'] as const) {
      const leadId: FighterId = partnerId === 'orange' ? 'blue' : 'orange';
      const state = makeFightingState({
        p1: leadId,
        p1Partner: partnerId,
        p2: 'green',
        p2Partner: 'white',
      });
      state.fighters[0].x = -60;
      state.fighters[1].x = 40;
      const startHp = state.fighters[1].hp;

      stepSimulation(state, withInput({ assistPressed: true }), EMPTY_INPUT);
      for (let f = 0; f < 30; f++) {
        stepSimulation(state, EMPTY_INPUT, EMPTY_INPUT);
      }

      assert.ok(
        state.fighters[1].hp < startHp,
        `Expected ${partnerId} assist to damage opponent (start=${startHp}, now=${state.fighters[1].hp})`
      );
      if (partnerId === 'black') {
        assert.equal(ASSIST_MOVES.black.hitHeight, 'low');
      }
    }

    // 2) Projectile assists (Blue TK Nudge & White Sonic Baton Push) spawn an assist projectile
    for (const partnerId of ['blue', 'white'] as const) {
      const state = makeFightingState({
        p1: 'orange',
        p1Partner: partnerId,
        p2: 'red',
        p2Partner: 'black',
      });
      state.fighters[0].x = -240;
      state.fighters[1].x = 240;

      let sawProjectile = false;
      stepSimulation(state, withInput({ assistPressed: true }), EMPTY_INPUT);
      for (let f = 0; f < 25; f++) {
        stepSimulation(state, EMPTY_INPUT, EMPTY_INPUT);
        if (state.projectiles.some((p) => p.ownerSlot === 0)) {
          sawProjectile = true;
          break;
        }
      }
      assert.equal(sawProjectile, true, `Expected ${partnerId} assist to spawn a wave/beam projectile`);
    }

    // 3) Green Shield Pulse grants lead invulnerability and clears nearby opposing projectiles
    {
      const state = makeFightingState({
        p1: 'black',
        p1Partner: 'green',
        p2: 'blue',
        p2Partner: 'white',
      });
      state.fighters[0].x = -120;
      state.fighters[1].x = 240;
      state.projectiles.push({
        id: 999,
        ownerSlot: 1,
        ownerId: 'blue',
        kind: 'tk_wave',
        x: -70,
        y: -52,
        vx: -2,
        vy: 0,
        radius: 16,
        life: 60,
        maxLife: 60,
        damage: 40,
        hitstun: 14,
        blockstun: 10,
        knockbackX: 5,
        knockbackY: -2,
        hitstop: 4,
        hitHeight: 'mid',
        color: '#38BDF8',
        accentColor: '#7DD3FC',
        snareFrames: 0,
        mindControlFrames: 0,
        pullStrength: 0,
        hitsRemaining: 1,
        hitCooldown: 0,
      });

      stepSimulation(state, withInput({ assistPressed: true }), EMPTY_INPUT);
      let grantedInvuln = false;
      let clearedProjectile = false;
      for (let f = 0; f < 22; f++) {
        stepSimulation(state, EMPTY_INPUT, EMPTY_INPUT);
        if (state.fighters[0].invulnFrames > 0) grantedInvuln = true;
        if (!state.projectiles.some((p) => p.id === 999)) clearedProjectile = true;
      }
      assert.equal(grantedInvuln, true, 'Green Shield Pulse must grant lead invulnerability');
      assert.equal(clearedProjectile, true, 'Green Shield Pulse must clear nearby enemy projectiles');
    }
  });

  it('performs Quick-Tag Swap cleanly with shared HP, invuln frames, and tag cooldown', () => {
    const state = makeFightingState({
      p1: 'green',
      p1Partner: 'orange',
      p2: 'red',
      p2Partner: 'black',
    });

    // Simulate damaged shared team HP before tag swap
    state.fighters[0].hp = 520;
    state.fighters[0].displayHp = 520;
    assert.equal(canTriggerTagSwap(state, 0), true);

    stepSimulation(state, withInput({ tagSwapPressed: true }), EMPTY_INPUT);

    assert.equal(state.fighters[0].id, 'orange');
    assert.equal(state.tagPartners[0]?.partnerId, 'green');
    assert.equal(state.fighters[0].hp, 520);
    // Green + Orange ("Big Brother Watch") grants +4f tag invuln bonus
    const synergy = getTeamSynergy('green', 'orange');
    assert.equal(synergy.tagInvulnBonus, 4);
    assert.ok(
      state.fighters[0].invulnFrames >= TAG_SWAP_BASE_INVULN_FRAMES + synergy.tagInvulnBonus - 1,
      `Expected invuln frames with synergy bonus, got ${state.fighters[0].invulnFrames}`
    );
    assert.equal(state.tagPartners[0]?.tagCooldown, computeEffectiveTagCooldown('orange', 'green'));
    assert.equal(canTriggerTagSwap(state, 0), false);
  });

  it('applies housemate synergy micro-bonuses symmetrically for featured pairs', () => {
    const gb = getTeamSynergy('green', 'black');
    const bg = getTeamSynergy('black', 'green');
    assert.equal(gb.id, bg.id);
    assert.equal(gb.title, 'Quiet Flatmates');
    assert.ok(
      computeEffectiveAssistCooldown('green', 'black') < ASSIST_MOVES.black.cooldownFrames
    );
    assert.ok(gb.assistSoulBonus > 0);

    const ob = getTeamSynergy('orange', 'blue');
    assert.equal(ob.title, 'Chaos & Order');
    assert.equal(ob.assistHitstunBonus, 3);

    const rb = getTeamSynergy('red', 'black');
    assert.equal(rb.title, 'Crimson & Ink');
    assert.ok(rb.assistDamageMult > 1.0);

    const ro = getTeamSynergy('red', 'orange');
    assert.equal(ro.title, 'No Brakes Squad');
    assert.ok(computeEffectiveTagCooldown('red', 'orange') < TAG_SWAP_COOLDOWN_FRAMES);
  });
});
