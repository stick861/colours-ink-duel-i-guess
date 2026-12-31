import { FighterId } from '../engine/types';
import {
  AreaDefinition,
  InteractableObject,
  WorldSetPieceDefinition,
  WorldSetPieceRuntime,
} from './types';

/**
 * Update 2D.2 Phase 2 — Six Character Exploration Perks.
 * Strictly exploration-only (zero impact on Ink Duel combat fighters/physics/records)
 * and zero mandatory character gating: every area, jump, relay, and barricade remains
 * 100% accessible to all six playable characters.
 */
export interface CharacterExplorationPerk {
  fighterId: FighterId;
  name: string;
  shortSummary: string;
  accentColor: string;
  /** Modest sprint speed multiplier (1.0 = baseline; Orange = 1.12 sprint-only, NO landing rebound) */
  sprintSpeedMultiplier: number;
  /** Modest sprint acceleration multiplier */
  sprintAccelMultiplier: number;
  /** Multiplier applied to destructible barricade/crate smash damage (Green & Red = 2.0) */
  destructibleSmashMultiplier: number;
  /** Reduction in required sprintBlend threshold to smash breakable props while sprinting */
  sprintSmashBlendReduction: number;
  /** When true, smashing destructibles while sprinting preserves full sprint momentum (Red Option R1) */
  keepSprintMomentumOnSmash: boolean;
  /** Multiplier applied to hazard knockback recoil (Green = 0.5) */
  hazardRecoilMultiplier: number;
  /** Extra horizontal reach (px) when interacting with toggle_relay set pieces (Blue = 95) */
  relayInteractRangeBonusPx: number;
  /** Extra vertical reach (px) when interacting with toggle_relay set pieces (Blue = 50) */
  relayVerticalRangeBonusPx: number;
  /** Extra horizontal reach (px) for non-exit inspection/switch interactables (Blue = 36) */
  interactableRangeBonusPx: number;
  /** Sensing range (px) for Black's Jail-Orb Resonance highlighting nearby relays/barricades/secrets */
  orbResonanceRangePx: number;
  /** Enables Red's Option R1 Brazen Bluff hook for exploration encounters & banter */
  hasBrazenBluff: boolean;
  /** Enables White's Tactical Eye hazard timing gauge on canvas */
  showsHazardTimingOverlay: boolean;
  /** Bonus ratio to live minimap horizontal view window (White = 0.25) */
  minimapWindowBonusRatio: number;
  /** Enables White's tactical shortcut/relay markers on the live minimap */
  showsMinimapTacticalMarkers: boolean;
}

export const CHARACTER_EXPLORATION_PERKS: Record<
  FighterId,
  CharacterExplorationPerk
> = {
  green: {
    fighterId: 'green',
    name: 'Heavy Shoulder',
    shortSummary: '2x sprint-smash power, easy shoulder-barge & 35% softer hazard knockback.',
    accentColor: '#16A34A',
    sprintSpeedMultiplier: 1.0,
    sprintAccelMultiplier: 1.0,
    destructibleSmashMultiplier: 2.0,
    sprintSmashBlendReduction: 0.22,
    keepSprintMomentumOnSmash: false,
    hazardRecoilMultiplier: 0.65,
    relayInteractRangeBonusPx: 0,
    relayVerticalRangeBonusPx: 0,
    interactableRangeBonusPx: 0,
    orbResonanceRangePx: 0,
    hasBrazenBluff: false,
    showsHazardTimingOverlay: false,
    minimapWindowBonusRatio: 0,
    showsMinimapTacticalMarkers: false,
  },
  blue: {
    fighterId: 'blue',
    name: 'Telekinetic Reach',
    shortSummary: 'Trigger relays & inspect objects from afar with telekinesis.',
    accentColor: '#2563EB',
    sprintSpeedMultiplier: 1.0,
    sprintAccelMultiplier: 1.0,
    destructibleSmashMultiplier: 1.0,
    sprintSmashBlendReduction: 0,
    keepSprintMomentumOnSmash: false,
    hazardRecoilMultiplier: 1.0,
    relayInteractRangeBonusPx: 95,
    relayVerticalRangeBonusPx: 50,
    interactableRangeBonusPx: 36,
    orbResonanceRangePx: 0,
    hasBrazenBluff: false,
    showsHazardTimingOverlay: false,
    minimapWindowBonusRatio: 0,
    showsMinimapTacticalMarkers: false,
  },
  black: {
    fighterId: 'black',
    name: 'Jail-Orb Resonance',
    shortSummary: 'Senses nearby relays, barricades & hidden discoveries.',
    accentColor: '#7C3AED',
    sprintSpeedMultiplier: 1.0,
    sprintAccelMultiplier: 1.0,
    destructibleSmashMultiplier: 1.0,
    sprintSmashBlendReduction: 0,
    keepSprintMomentumOnSmash: false,
    hazardRecoilMultiplier: 1.0,
    relayInteractRangeBonusPx: 0,
    relayVerticalRangeBonusPx: 0,
    interactableRangeBonusPx: 0,
    orbResonanceRangePx: 460,
    hasBrazenBluff: false,
    showsHazardTimingOverlay: false,
    minimapWindowBonusRatio: 0,
    showsMinimapTacticalMarkers: false,
  },
  orange: {
    fighterId: 'orange',
    name: 'Spring-Step Stride',
    shortSummary: 'Modest +10% sprint speed boost across wide streets.',
    accentColor: '#EA580C',
    sprintSpeedMultiplier: 1.1,
    sprintAccelMultiplier: 1.08,
    destructibleSmashMultiplier: 1.0,
    sprintSmashBlendReduction: 0,
    keepSprintMomentumOnSmash: false,
    hazardRecoilMultiplier: 1.0,
    relayInteractRangeBonusPx: 0,
    relayVerticalRangeBonusPx: 0,
    interactableRangeBonusPx: 0,
    orbResonanceRangePx: 0,
    hasBrazenBluff: false,
    showsHazardTimingOverlay: false,
    minimapWindowBonusRatio: 0,
    showsMinimapTacticalMarkers: false,
  },
  red: {
    fighterId: 'red',
    name: 'Brazen Bluff & Reckless Smash',
    shortSummary: '2x smash power with full sprint momentum + bold encounter bluffs.',
    accentColor: '#DC2626',
    sprintSpeedMultiplier: 1.0,
    sprintAccelMultiplier: 1.0,
    destructibleSmashMultiplier: 2.0,
    sprintSmashBlendReduction: 0.12,
    keepSprintMomentumOnSmash: true,
    hazardRecoilMultiplier: 1.0,
    relayInteractRangeBonusPx: 0,
    relayVerticalRangeBonusPx: 0,
    interactableRangeBonusPx: 0,
    orbResonanceRangePx: 0,
    hasBrazenBluff: true,
    showsHazardTimingOverlay: false,
    minimapWindowBonusRatio: 0,
    showsMinimapTacticalMarkers: false,
  },
  white: {
    fighterId: 'white',
    name: 'Tactical Eye',
    shortSummary: 'Shows hazard cycle gauges & wider tactical minimap view.',
    accentColor: '#0284C7',
    sprintSpeedMultiplier: 1.0,
    sprintAccelMultiplier: 1.0,
    destructibleSmashMultiplier: 1.0,
    sprintSmashBlendReduction: 0,
    keepSprintMomentumOnSmash: false,
    hazardRecoilMultiplier: 1.0,
    relayInteractRangeBonusPx: 0,
    relayVerticalRangeBonusPx: 0,
    interactableRangeBonusPx: 0,
    orbResonanceRangePx: 0,
    hasBrazenBluff: false,
    showsHazardTimingOverlay: true,
    minimapWindowBonusRatio: 0.25,
    showsMinimapTacticalMarkers: true,
  },
};

export function getCharacterExplorationPerk(
  fighterId: FighterId
): CharacterExplorationPerk {
  return CHARACTER_EXPLORATION_PERKS[fighterId] ?? CHARACTER_EXPLORATION_PERKS.green;
}

export function getEffectiveSprintSpeed(
  fighterId: FighterId,
  baseMaxSprintSpeed: number
): number {
  const perk = getCharacterExplorationPerk(fighterId);
  return baseMaxSprintSpeed * perk.sprintSpeedMultiplier;
}

export function getEffectiveSprintAccel(
  fighterId: FighterId,
  baseSprintAccel: number
): number {
  const perk = getCharacterExplorationPerk(fighterId);
  return baseSprintAccel * perk.sprintAccelMultiplier;
}

export function getEffectiveSetPieceInteractRange(
  fighterId: FighterId,
  def: Pick<WorldSetPieceDefinition, 'kind' | 'interactRange'>,
  defaultRange: number
): number {
  const base = def.interactRange ?? defaultRange;
  if (def.kind !== 'toggle_relay') return base;
  const perk = getCharacterExplorationPerk(fighterId);
  return base + perk.relayInteractRangeBonusPx;
}

export function getEffectiveSetPieceVerticalRange(
  fighterId: FighterId,
  def: Pick<WorldSetPieceDefinition, 'kind' | 'maxVerticalDelta'>,
  defaultMaxVert: number
): number {
  const base = def.maxVerticalDelta ?? defaultMaxVert;
  if (def.kind !== 'toggle_relay') return base;
  const perk = getCharacterExplorationPerk(fighterId);
  return base + perk.relayVerticalRangeBonusPx;
}

export function getEffectiveInteractableRange(
  fighterId: FighterId,
  obj: Pick<InteractableObject, 'actionKind' | 'range'>
): number {
  // Never expand exit/door/travel trigger ranges so doorway spacing stays consistent for all characters.
  if (
    obj.actionKind === 'transition' ||
    obj.actionKind === 'exit_placeholder' ||
    obj.actionKind === 'fast_travel' ||
    obj.actionKind === 'bus_travel'
  ) {
    return obj.range;
  }
  const perk = getCharacterExplorationPerk(fighterId);
  return obj.range + perk.interactableRangeBonusPx;
}

export function getEffectiveDestructibleSmashDamage(
  fighterId: FighterId,
  baseDamage: number
): number {
  const perk = getCharacterExplorationPerk(fighterId);
  return Math.max(1, Math.round(baseDamage * perk.destructibleSmashMultiplier));
}

export function getEffectiveSprintSmashBlendThreshold(
  fighterId: FighterId,
  baseThreshold: number
): number {
  const perk = getCharacterExplorationPerk(fighterId);
  return Math.max(0.1, baseThreshold - perk.sprintSmashBlendReduction);
}

export function getEffectiveHazardRecoil(
  fighterId: FighterId,
  baseRecoilVx: number,
  baseRecoilVy: number
): { recoilVx: number; recoilVy: number } {
  const perk = getCharacterExplorationPerk(fighterId);
  return {
    recoilVx: baseRecoilVx * perk.hazardRecoilMultiplier,
    recoilVy: baseRecoilVy * perk.hazardRecoilMultiplier,
  };
}

export function getEffectiveMinimapWindowWidth(
  fighterId: FighterId,
  baseWindowWidth: number
): number {
  const perk = getCharacterExplorationPerk(fighterId);
  return Math.round(baseWindowWidth * (1 + perk.minimapWindowBonusRatio));
}

export function isSetPieceResonatingForPlayer(
  fighterId: FighterId,
  playerX: number,
  playerY: number,
  def: WorldSetPieceDefinition,
  rt: WorldSetPieceRuntime
): boolean {
  const perk = getCharacterExplorationPerk(fighterId);
  if (perk.orbResonanceRangePx <= 0) return false;
  if (def.kind === 'toggle_relay') {
    if (rt.relayStatus === 'active') return false;
  } else if (def.kind === 'destructible_prop') {
    if (rt.broken) return false;
  } else {
    return false;
  }
  const dx = def.x - playerX;
  const dy = (def.y - playerY) * 0.65;
  return Math.hypot(dx, dy) <= perk.orbResonanceRangePx;
}

export function countBlackResonanceTargets(
  fighterId: FighterId,
  area: AreaDefinition,
  setPieces: readonly WorldSetPieceRuntime[],
  playerX: number,
  playerY: number
): number {
  const perk = getCharacterExplorationPerk(fighterId);
  if (perk.orbResonanceRangePx <= 0) return 0;
  const defs = area.setPieces;
  if (!defs || defs.length === 0) return 0;

  let count = 0;
  for (let i = 0; i < defs.length; i += 1) {
    const def = defs[i];
    const rt = setPieces[i]?.id === def.id
      ? setPieces[i]
      : setPieces.find((item) => item.id === def.id);
    if (!rt) continue;
    if (isSetPieceResonatingForPlayer(fighterId, playerX, playerY, def, rt)) {
      count += 1;
    }
  }
  return count;
}
