import {
  canCallAssist,
  canTriggerTagSwap,
  canTriggerInkBurst,
  EMPTY_INPUT,
  PROP_PICKUP_RANGE_X,
  PROP_PICKUP_RANGE_Y,
} from './combat';
import { FIGHTERS } from './fighters';
import { AiDifficulty, FighterId, FighterState, InputState, MatchState } from './types';

export type AiTactic = 'pressure' | 'footsies' | 'zone' | 'bait';

export interface AiBrain {
  rngState: number;
  tactic: AiTactic;
  tacticFrames: number;
  decisionCooldown: number;
  blockHoldFrames: number;
  crouchBlock: boolean;
  retreatFrames: number;
  wantsComboFollowup: number;
  burstDelayFrames: number;
}

let brainInstanceCounter = 1;

function normalizeSeed(seed: number): number {
  const s = seed >>> 0;
  return s === 0 ? 0x9e3779b9 : s;
}

function nextBrainRand(brain: AiBrain): number {
  let x = brain.rngState >>> 0;
  if (x === 0) x = 0x9e3779b9;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  brain.rngState = x >>> 0;
  return (brain.rngState & 0xfffffff) / 0x10000000;
}

function pickNextTactic(id: FighterId, brain: AiBrain): AiTactic {
  const r = nextBrainRand(brain);
  switch (id) {
    case 'blue':
      // Zoner / Counter: blends ranged TK zoning with close Rulebook Slam pressure
      if (r < 0.42) return 'zone';
      if (r < 0.72) return 'footsies';
      if (r < 0.88) return 'pressure';
      return 'bait';
    case 'white':
      // Tactician / Sonokinesis: balanced footsies, sonic zoning, and counter-baiting
      if (r < 0.34) return 'footsies';
      if (r < 0.62) return 'zone';
      if (r < 0.82) return 'bait';
      return 'pressure';
    case 'orange':
      // Hyper Rushdown (no projectile): high pressure and feint baits
      if (r < 0.56) return 'pressure';
      if (r < 0.84) return 'footsies';
      return 'bait';
    case 'black':
      // Agile Sword & Jail-Orb Rushdown
      if (r < 0.54) return 'pressure';
      if (r < 0.84) return 'footsies';
      if (r < 0.92) return 'zone';
      return 'bait';
    case 'green':
      // Heavy Brawler + Angry Mind Control
      if (r < 0.42) return 'pressure';
      if (r < 0.74) return 'footsies';
      if (r < 0.88) return 'zone';
      return 'bait';
    case 'red':
      // Unpredictable Trickster
      if (r < 0.36) return 'pressure';
      if (r < 0.64) return 'footsies';
      if (r < 0.82) return 'bait';
      return 'zone';
  }
}

export function createAiBrain(seed?: number): AiBrain {
  const nonce = (brainInstanceCounter++ * 2654435761) >>> 0;
  const rawSeed =
    seed !== undefined
      ? seed
      : ((Date.now() & 0xffffffff) ^ nonce ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
  const brain: AiBrain = {
    rngState: normalizeSeed(rawSeed),
    tactic: 'footsies',
    tacticFrames: 0,
    decisionCooldown: 12,
    blockHoldFrames: 0,
    crouchBlock: false,
    retreatFrames: 0,
    wantsComboFollowup: 0,
    burstDelayFrames: 0,
  };
  brain.decisionCooldown = 12 + Math.floor(nextBrainRand(brain) * 10);
  brain.tacticFrames = 70 + Math.floor(nextBrainRand(brain) * 75);
  return brain;
}

function getEffectiveMeleeRange(id: FighterId): number {
  switch (id) {
    case 'orange':
      return 74;
    case 'red':
      return 84;
    case 'black':
      return 84;
    case 'blue':
      return 92;
    case 'green':
      return 100;
    case 'white':
      return 102;
  }
}

export function computeAiInput(
  state: MatchState,
  ai: FighterState,
  opp: FighterState,
  difficulty: AiDifficulty,
  brain: AiBrain
): InputState {
  const out: InputState = { ...EMPTY_INPUT };

  if (difficulty === 'dummy' || state.roundPhase !== 'fighting') {
    return out;
  }

  const dx = opp.x - ai.x;
  const dist = Math.abs(dx);
  const dy = opp.y - ai.y;
  const towardRight = dx > 0;
  const isAggressive = difficulty === 'aggressive';

  if (brain.decisionCooldown > 0) brain.decisionCooldown -= 1;
  if (brain.blockHoldFrames > 0) brain.blockHoldFrames -= 1;
  if (brain.retreatFrames > 0) brain.retreatFrames -= 1;
  if (brain.burstDelayFrames > 0) brain.burstDelayFrames -= 1;

  // Dynamic tactical stance switching so matchups vary organically across runs
  brain.tacticFrames -= 1;
  if (brain.tacticFrames <= 0) {
    brain.tactic = pickNextTactic(ai.id, brain);
    brain.tacticFrames = 65 + Math.floor(nextBrainRand(brain) * 85);
  }

  // 0. Aggressive AI defensive Emergency Ink Burst when juggled for 4+ hits or mind-controlled!
  if (
    isAggressive &&
    (ai.receivedComboHits >= 4 || ai.mindControlFrames > 18) &&
    canTriggerInkBurst(ai) &&
    brain.burstDelayFrames <= 0
  ) {
    if (ai.receivedComboHits >= 4 || nextBrainRand(brain) < 0.72) {
      out.burstPressed = true;
      brain.burstDelayFrames = 95;
      return out;
    }
    brain.burstDelayFrames = 24;
  }

  // 1. Human-like defensive reaction to incoming attacks, projectiles, or thrown props
  // Require at least 4 frames of visible startup (Aggressive) or 6 frames (Easy) — NEVER frame-1 input reading!
  const minReactFrame = isAggressive ? 4 : 6;
  const incomingMelee =
    opp.state === 'attack' &&
    opp.activeMove !== null &&
    dist < 138 &&
    opp.activeMove.frame >= minReactFrame &&
    opp.activeMove.frame <= opp.activeMove.move.startup + opp.activeMove.move.active;

  const incomingProj = state.projectiles.some(
    (p) =>
      p.ownerSlot !== ai.slot &&
      Math.abs(p.x - ai.x) < 132 &&
      Math.sign(p.vx) === Math.sign(ai.x - p.x)
  );

  const incomingProp = state.stageProps.find(
    (p) =>
      p.state === 'thrown' &&
      p.ownerSlot !== ai.slot &&
      Math.abs(p.x - ai.x) < 118 &&
      Math.sign(p.vx) === Math.sign(ai.x - p.x)
  );

  if ((incomingMelee || incomingProj || incomingProp) && ai.grounded && ai.state !== 'attack') {
    const reactRoll = nextBrainRand(brain);
    const baseThreshold = isAggressive
      ? brain.tactic === 'bait'
        ? 0.58
        : brain.tactic === 'pressure'
        ? 0.44
        : 0.52
      : 0.18;
    // Slight archetype awareness for counter specialists without distorting matchups
    const archetypeBonus = isAggressive && (ai.id === 'blue' || ai.id === 'white') ? 0.03 : 0;
    const reactThreshold = baseThreshold + archetypeBonus;

    if (reactRoll < reactThreshold && brain.blockHoldFrames === 0) {
      brain.blockHoldFrames = isAggressive ? 12 + Math.floor(nextBrainRand(brain) * 5) : 16;
      if (isAggressive) {
        const isLowMove = incomingMelee && opp.activeMove?.move.hitHeight === 'low';
        const isHighMove = incomingMelee && opp.activeMove?.move.hitHeight === 'high';
        const isLowProj = state.projectiles.some(
          (p) => p.ownerSlot !== ai.slot && p.hitHeight === 'low' && Math.abs(p.x - ai.x) < 135
        );
        // Imperfect high/low blocking (~78% read rate) so overheads and sweeps genuinely open up CPUs
        if (isLowMove || isLowProj) {
          brain.crouchBlock = nextBrainRand(brain) < 0.78;
        } else if (isHighMove) {
          brain.crouchBlock = nextBrainRand(brain) < 0.18;
        } else {
          brain.crouchBlock = nextBrainRand(brain) < 0.25;
        }
        // Occasional crisp parry against incoming thrown props or late-startup attacks
        if (incomingProp && Math.abs(incomingProp.x - ai.x) < 78) {
          out.blockPressed = true;
        } else if (
          incomingMelee &&
          opp.activeMove &&
          opp.activeMove.frame >= Math.max(4, opp.activeMove.move.startup - 1) &&
          nextBrainRand(brain) < (ai.id === 'blue' || ai.id === 'white' ? 0.26 : 0.2)
        ) {
          out.blockPressed = true;
        }
      } else {
        // Easy AI only standard stand-blocks — never input-reads lows or frame-parries!
        brain.crouchBlock = false;
      }
      out.block = true;
      out.down = brain.crouchBlock;
      return out;
    }
  }

  if (brain.blockHoldFrames > 0) {
    out.block = true;
    out.down = brain.crouchBlock;
    return out;
  }

  // 2. Combo follow-up canceling when AI's move just connected!
  if (ai.state === 'attack' && ai.activeMove && ai.activeMove.hasHit) {
    const cat = ai.activeMove.move.category;
    if (!isAggressive) {
      if (cat === 'light' && ai.comboCount < 2 && nextBrainRand(brain) < 0.35) {
        out.lightPressed = true;
        out.light = true;
        return out;
      }
      return out;
    }

    if (cat === 'light' && ai.comboCount < 3) {
      const r = nextBrainRand(brain);
      if (r < 0.52) {
        out.heavyPressed = true;
        out.heavy = true;
        if (nextBrainRand(brain) < 0.3) out.up = true;
      } else {
        out.lightPressed = true;
        out.light = true;
      }
      return out;
    }
    if (cat === 'heavy' && ai.comboCount < 4 && ai.soul >= 25) {
      const useEx = ai.soul >= 50 && nextBrainRand(brain) < 0.36;
      if (useEx) out.exPressed = true;
      else out.specialPressed = true;

      // Keep combos aligned with each fighter's actual combo-ender specials
      const neutralOk =
        (ai.id === 'orange' && dist < 110) ||
        ai.id === 'blue' ||
        ai.id === 'white' ||
        (ai.id === 'green' && ai.angryInstallFrames > 0 && !useEx);
      if (neutralOk && nextBrainRand(brain) < (ai.id === 'blue' || ai.id === 'white' ? 0.68 : 0.45)) {
        out.left = false;
        out.right = false;
      } else if (towardRight) {
        out.right = true;
      } else {
        out.left = true;
      }
      return out;
    }
  }

  // 3. Pick up & chuck a nearby grounded COLOURS stage prop!
  if (ai.grounded && brain.decisionCooldown <= 0) {
    const nearbyProp = state.stageProps.find(
      (p) =>
        p.state === 'grounded' &&
        Math.abs(p.x - ai.x) <= PROP_PICKUP_RANGE_X - 8 &&
        Math.abs(p.y - (ai.y - 45)) <= PROP_PICKUP_RANGE_Y
    );
    if (nearbyProp && dist > 105 && (isAggressive ? nextBrainRand(brain) < 0.72 : nextBrainRand(brain) < 0.4)) {
      if (towardRight) out.right = true;
      else out.left = true;
      out.lightPressed = true;
      out.light = true;
      brain.decisionCooldown = isAggressive ? 24 : 52;
      return out;
    }
  }

  // 4. Aerial Pogo attack when above opponent!
  if (!ai.grounded && dist < 86 && dy > 24 && ai.vy > -2 && (isAggressive ? nextBrainRand(brain) < 0.65 : nextBrainRand(brain) < 0.25)) {
    out.down = true;
    out.lightPressed = true;
    return out;
  }

  // 5. Capitalize immediately if opponent is Mind Controlled or Snared!
  if (isAggressive && (opp.mindControlFrames > 0 || opp.state === 'snared') && dist < 130 && brain.decisionCooldown <= 0) {
    if (dist > getEffectiveMeleeRange(ai.id)) {
      if (towardRight) out.right = true;
      else out.left = true;
      return out;
    }
    out.heavyPressed = true;
    brain.decisionCooldown = 16;
    return out;
  }

  // 6. Spacing & Offense decisions
  if (brain.retreatFrames > 0) {
    if (towardRight) out.left = true;
    else out.right = true;
    return out;
  }

  const meleeRange = getEffectiveMeleeRange(ai.id);
  const canFireRangedNeutral =
    ai.id === 'blue' ||
    ai.id === 'white' ||
    ai.id === 'black' ||
    ai.id === 'green' ||
    (ai.id === 'red' && Boolean(FIGHTERS[opp.id].signatureProjectile));

  // Blue's Telekinetic Pull reaches ~180px — use it cleanly in mid-range instead of whiffing lights!
  if (
    ai.id === 'blue' &&
    isAggressive &&
    brain.decisionCooldown <= 0 &&
    ai.soul >= 25 &&
    dist >= 115 &&
    dist <= 182 &&
    nextBrainRand(brain) < 0.36
  ) {
    if (towardRight) out.right = true;
    else out.left = true;
    if (ai.soul >= 50 && nextBrainRand(brain) < 0.28) {
      out.exPressed = true;
    } else {
      out.specialPressed = true;
    }
    brain.decisionCooldown = 26;
    return out;
  }

  // Angry Green actively casts canon Mind Control at mid-to-long range!
  if (
    ai.id === 'green' &&
    ai.angryInstallFrames > 0 &&
    opp.mindControlFrames <= 0 &&
    brain.decisionCooldown <= 0 &&
    ai.soul >= 25 &&
    dist >= 115 &&
    dist <= 320 &&
    nextBrainRand(brain) < (isAggressive ? 0.38 : 0.14)
  ) {
    out.specialPressed = true;
    brain.decisionCooldown = isAggressive ? 28 : 56;
    return out;
  }

  // Zoning tactic for ranged fighters at safe projectile range
  if (
    brain.tactic === 'zone' &&
    canFireRangedNeutral &&
    ai.soul >= 25 &&
    dist >= 155 &&
    brain.decisionCooldown <= 0
  ) {
    const fireProb =
      ai.id === 'blue' || ai.id === 'white'
        ? isAggressive
          ? 0.42
          : 0.16
        : isAggressive
        ? 0.28
        : 0.12;
    if (nextBrainRand(brain) < fireProb) {
      if (ai.soul >= 50 && isAggressive && nextBrainRand(brain) < 0.32) {
        out.exPressed = true;
      } else {
        out.specialPressed = true;
      }
      brain.decisionCooldown = isAggressive ? 24 + Math.floor(nextBrainRand(brain) * 10) : 56;
      return out;
    }
  }

  if (dist > meleeRange) {
    // Easy AI takes occasional friendly spacing breathers instead of relentless chase
    if (!isAggressive && nextBrainRand(brain) < 0.24) {
      return out;
    }

    // In zone/bait stances, occasionally backstep to maintain spacing instead of blindly walking into punches
    if (
      isAggressive &&
      brain.tactic === 'zone' &&
      canFireRangedNeutral &&
      dist < 170 &&
      Math.abs(ai.x) < state.arenaHalfWidth - 130 &&
      nextBrainRand(brain) < 0.08
    ) {
      brain.retreatFrames = 12;
      if (towardRight) out.left = true;
      else out.right = true;
      return out;
    }

    if (towardRight) out.right = true;
    else out.left = true;

    const dashChance = ai.id === 'orange' ? 0.065 : ai.id === 'black' || ai.id === 'red' ? 0.045 : 0.03;
    if (
      isAggressive &&
      dist > 165 &&
      dist < 340 &&
      ai.dashCooldown <= 0 &&
      nextBrainRand(brain) < dashChance
    ) {
      out.dashPressed = true;
    }

    // Mid/long-range specials (projectiles or burst gap-closers)
    if (brain.decisionCooldown <= 0 && ai.soul >= 25 && dist > 165) {
      const fireProb =
        ai.id === 'blue' || ai.id === 'white'
          ? isAggressive
            ? 0.24
            : 0.09
          : isAggressive
          ? 0.18
          : 0.08;
      if (nextBrainRand(brain) < fireProb) {
        const useEx = ai.soul >= 50 && isAggressive && nextBrainRand(brain) < 0.3;
        if (useEx) out.exPressed = true;
        else out.specialPressed = true;

        // Orange has NO projectile — uses Sprint Dash Kick / EX Tantrum Dropkick to close gaps
        // Red uses Teleport Feint when opponent has no power or on mixup rolls (capped so it isn't spammed)
        const shouldUseSide =
          ai.id === 'orange'
            ? !useEx || nextBrainRand(brain) < 0.55
            : ai.id === 'red'
            ? !FIGHTERS[opp.id].signatureProjectile || nextBrainRand(brain) < 0.42
            : false;

        if (shouldUseSide) {
          if (towardRight) out.right = true;
          else out.left = true;
        } else {
          out.left = false;
          out.right = false;
        }
        brain.decisionCooldown = isAggressive ? 28 + Math.floor(nextBrainRand(brain) * 10) : 60;
        return out;
      }
    }

    // Occasional jump-in
    const jumpChance = ai.id === 'orange' ? (isAggressive ? 0.032 : 0.012) : isAggressive ? 0.02 : 0.008;
    if (ai.grounded && dist > 110 && dist < 230 && nextBrainRand(brain) < jumpChance) {
      out.jumpPressed = true;
      out.jump = true;
    }
  } else {
    // Inside effective strike range!
    if (brain.decisionCooldown <= 0) {
      // Anti-air if opponent jumps above
      if (opp.y < -55 && dist < 112 && (isAggressive ? nextBrainRand(brain) < 0.72 : nextBrainRand(brain) < 0.3)) {
        out.up = true;
        if (ai.soul >= 25 && isAggressive && nextBrainRand(brain) < 0.55) out.specialPressed = true;
        else out.heavyPressed = true;
        brain.decisionCooldown = isAggressive ? 20 : 48;
        return out;
      }

      // Angry Green manual EX activation when meter is stocked
      if (
        ai.id === 'green' &&
        ai.soul >= 60 &&
        ai.angryInstallFrames <= 0 &&
        isAggressive &&
        nextBrainRand(brain) < 0.55
      ) {
        out.exPressed = true;
        brain.decisionCooldown = 26;
        return out;
      }

      const roll = nextBrainRand(brain);
      if (roll < 0.40) {
        out.lightPressed = true;
        if (isAggressive && nextBrainRand(brain) < 0.28) out.down = true;
      } else if (roll < 0.70) {
        out.heavyPressed = true;
        // Varied high/low heavy mixups (Red mixes sweeps ~42%, Blue relies on overhead Rulebook Slam!)
        if (isAggressive) {
          const sweepChance = ai.id === 'blue' ? 0.16 : ai.id === 'red' ? 0.42 : 0.28;
          if (nextBrainRand(brain) < sweepChance) out.down = true;
        }
      } else if (roll < 0.88 && ai.soul >= 25 && (isAggressive || nextBrainRand(brain) < 0.4)) {
        const useEx = ai.soul >= 50 && isAggressive && nextBrainRand(brain) < 0.28;
        if (useEx) out.exPressed = true;
        else out.specialPressed = true;

        // Orange uses close-quarters Scrappy Windmill Flurry / EX Tantrum Dropkick cleanly!
        if (ai.id === 'orange' && nextBrainRand(brain) < 0.55) {
          out.left = false;
          out.right = false;
        } else if (ai.id === 'red' && nextBrainRand(brain) < 0.55) {
          // Moderate Teleport Feint frequency so Red plays like a trickster without uncounterable teleport loops
          if (towardRight) out.right = true;
          else out.left = true;
        } else if (ai.id !== 'red') {
          if (towardRight) out.right = true;
          else out.left = true;
        }
      } else {
        brain.retreatFrames = isAggressive ? 10 + Math.floor(nextBrainRand(brain) * 8) : 24;
      }
      brain.decisionCooldown = isAggressive
        ? 16 + Math.floor(nextBrainRand(brain) * 8)
        : 44 + Math.floor(nextBrainRand(brain) * 18);
    }
  }

  // 2v2 Tag-Team AI: call assist partner in mid-range/pressure or tag-swap at safe spacing
  if (state.tagTeamEnabled && brain.decisionCooldown <= 4) {
    const partner = state.tagPartners[ai.slot];
    if (partner) {
      if (canCallAssist(state, ai.slot)) {
        const isShieldAssist = partner.partnerId === 'green';
        const goodAssistRange = isShieldAssist ? dist <= 160 : dist >= 105 && dist <= 310;
        const assistChance = isAggressive ? 0.036 : 0.014;
        if (goodAssistRange && nextBrainRand(brain) < assistChance) {
          out.assistPressed = true;
          brain.decisionCooldown = isAggressive ? 22 : 42;
        }
      } else if (
        canTriggerTagSwap(state, ai.slot) &&
        dist >= 175 &&
        ai.hp < ai.maxHp * 0.62 &&
        nextBrainRand(brain) < (isAggressive ? 0.016 : 0.008)
      ) {
        out.tagSwapPressed = true;
        brain.decisionCooldown = 28;
      }
    }
  }

  return out;
}
