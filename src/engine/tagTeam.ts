import { FighterId, GameMode, HitHeight, MoveDefinition } from './types';

/**
 * Playable roster for 2v2 Tag-Team / Assist Duels.
 * Strictly the 6 main Colourites — Grey remains canonically non-playable.
 */
export const PLAYABLE_TAG_ROSTER: readonly FighterId[] = [
  'black',
  'blue',
  'green',
  'red',
  'orange',
  'white',
] as const;

export const TAG_SWAP_COOLDOWN_FRAMES = 240; // 4.0s
export const TAG_SWAP_BASE_INVULN_FRAMES = 14;
export const TAG_SWAP_RECOVERY_FRAMES = 8;

export interface AssistMoveSpec {
  fighterId: FighterId;
  name: string;
  shortTag: string;
  description: string;
  cooldownFrames: number;
  enterFrames: number;
  activeFrames: number;
  exitFrames: number;
  dashSpeed: number;
  damage: number;
  chipDamage: number;
  hitstun: number;
  blockstun: number;
  knockbackX: number;
  knockbackY: number;
  hitstop: number;
  hitHeight: HitHeight;
  soulGain: number;
  hitboxOffsetX: number;
  hitboxOffsetY: number;
  hitboxW: number;
  hitboxH: number;
  slashStyle: MoveDefinition['slashStyle'];
  slashColor: string;
  /** Blue & White fire a crisp assist wave/beam projectile on their active beat */
  spawnsProjectile?: boolean;
  /** Green grants the lead fighter a brief protective shield & clears nearby projectiles */
  grantsLeadShield?: boolean;
  calloutText: string;
}

export interface TeamSynergySpec {
  id: string;
  pair: [FighterId, FighterId];
  title: string;
  bonusLabel: string;
  introLine: string;
  assistCallout: string;
  /** Multiplier on assist cooldown (< 1.0 = faster recharge) */
  assistCooldownMult: number;
  /** Multiplier on tag-swap cooldown (< 1.0 = faster tag) */
  tagCooldownMult: number;
  /** Multiplier on assist damage */
  assistDamageMult: number;
  /** Extra hitstun frames on assist hit */
  assistHitstunBonus: number;
  /** Bonus Soul granted when assist connects */
  assistSoulBonus: number;
  /** Extra invulnerability frames on Quick-Tag Swap */
  tagInvulnBonus: number;
}

/**
 * Six distinct signature assist moves — strictly canon-accurate:
 * Orange has NO superpowers (athletic springboard pop-up only).
 */
export const ASSIST_MOVES: Record<FighterId, AssistMoveSpec> = {
  orange: {
    fighterId: 'orange',
    name: 'Springboard Pop-Up',
    shortTag: 'Pop-Up',
    description: 'Athletic diving kick that launches foes high for a juggle (no powers — pure bounce!).',
    cooldownFrames: 330,
    enterFrames: 10,
    activeFrames: 10,
    exitFrames: 14,
    dashSpeed: 10.5,
    damage: 56,
    chipDamage: 6,
    hitstun: 28,
    blockstun: 12,
    knockbackX: 4.0,
    knockbackY: -12.6,
    hitstop: 6,
    hitHeight: 'mid',
    soulGain: 8,
    hitboxOffsetX: 44,
    hitboxOffsetY: -62,
    hitboxW: 78,
    hitboxH: 88,
    slashStyle: 'uppercut',
    slashColor: '#F97316',
    calloutText: 'BOUNCE POP-UP!',
  },
  blue: {
    fighterId: 'blue',
    name: 'Telekinetic Nudge',
    shortTag: 'TK Juggle',
    description: 'Crisp cyan telekinetic wave that lifts and steadies opponents into combo range.',
    cooldownFrames: 360,
    enterFrames: 11,
    activeFrames: 10,
    exitFrames: 15,
    dashSpeed: 8.5,
    damage: 54,
    chipDamage: 8,
    hitstun: 26,
    blockstun: 13,
    knockbackX: 6.2,
    knockbackY: -9.8,
    hitstop: 5,
    hitHeight: 'mid',
    soulGain: 8,
    hitboxOffsetX: 62,
    hitboxOffsetY: -56,
    hitboxW: 86,
    hitboxH: 76,
    slashStyle: 'wave',
    slashColor: '#38BDF8',
    spawnsProjectile: true,
    calloutText: 'TK NUDGE!',
  },
  green: {
    fighterId: 'green',
    name: 'Shield Pulse',
    shortTag: 'Barrier',
    description: 'Protective housemate guard pulse that shields the lead, clears shots, and pushes foes back.',
    cooldownFrames: 390,
    enterFrames: 10,
    activeFrames: 12,
    exitFrames: 16,
    dashSpeed: 7.5,
    damage: 58,
    chipDamage: 8,
    hitstun: 22,
    blockstun: 14,
    knockbackX: 11.5,
    knockbackY: -5.4,
    hitstop: 7,
    hitHeight: 'mid',
    soulGain: 10,
    hitboxOffsetX: 36,
    hitboxOffsetY: -58,
    hitboxW: 118,
    hitboxH: 96,
    slashStyle: 'slam',
    slashColor: '#22C55E',
    grantsLeadShield: true,
    calloutText: 'SHIELD PULSE!',
  },
  red: {
    fighterId: 'red',
    name: 'Crimson Rush Jab',
    shortTag: 'Rush Jab',
    description: 'Blistering forward blitz strike that locks down opponents to extend lead pressure.',
    cooldownFrames: 330,
    enterFrames: 8,
    activeFrames: 10,
    exitFrames: 14,
    dashSpeed: 13.5,
    damage: 62,
    chipDamage: 7,
    hitstun: 24,
    blockstun: 14,
    knockbackX: 7.4,
    knockbackY: -3.2,
    hitstop: 6,
    hitHeight: 'mid',
    soulGain: 8,
    hitboxOffsetX: 58,
    hitboxOffsetY: -54,
    hitboxW: 94,
    hitboxH: 64,
    slashStyle: 'thrust',
    slashColor: '#FF0000',
    calloutText: 'RUSH JAB!',
  },
  black: {
    fighterId: 'black',
    name: 'Ink Low Sweep',
    shortTag: 'Low Sweep',
    description: 'Fast low sword sweep that clips standing guards and sets up clean pressure cancels.',
    cooldownFrames: 360,
    enterFrames: 10,
    activeFrames: 10,
    exitFrames: 14,
    dashSpeed: 10.0,
    damage: 60,
    chipDamage: 7,
    hitstun: 26,
    blockstun: 13,
    knockbackX: 5.2,
    knockbackY: -6.8,
    hitstop: 6,
    hitHeight: 'low',
    soulGain: 9,
    hitboxOffsetX: 54,
    hitboxOffsetY: -22,
    hitboxW: 100,
    hitboxH: 46,
    slashStyle: 'horizontal',
    slashColor: '#14151C',
    calloutText: 'LOW SWEEP!',
  },
  white: {
    fighterId: 'white',
    name: 'Sonic Baton Push',
    shortTag: 'Sonic Beam',
    description: 'Measured sonokinetic burst beam that spaces rivals cleanly across the arena.',
    cooldownFrames: 375,
    enterFrames: 11,
    activeFrames: 11,
    exitFrames: 15,
    dashSpeed: 7.8,
    damage: 64,
    chipDamage: 10,
    hitstun: 22,
    blockstun: 15,
    knockbackX: 12.8,
    knockbackY: -4.4,
    hitstop: 7,
    hitHeight: 'mid',
    soulGain: 9,
    hitboxOffsetX: 74,
    hitboxOffsetY: -58,
    hitboxW: 112,
    hitboxH: 64,
    slashStyle: 'wave',
    slashColor: '#0284C7',
    spawnsProjectile: true,
    calloutText: 'SONIC PUSH!',
  },
};

const DEFAULT_PARTNER_MAP: Record<FighterId, FighterId> = {
  black: 'green',
  green: 'black',
  orange: 'blue',
  blue: 'orange',
  red: 'black',
  white: 'blue',
};

const FEATURED_SYNERGIES: readonly TeamSynergySpec[] = [
  {
    id: 'green_black',
    pair: ['green', 'black'],
    title: 'Quiet Flatmates',
    bonusLabel: '-8% Assist CD · +4 Soul',
    introLine: 'Green: Try not to scorch the carpet. Black: No promises.',
    assistCallout: 'SORTED!',
    assistCooldownMult: 0.92,
    tagCooldownMult: 1.0,
    assistDamageMult: 1.0,
    assistHitstunBonus: 0,
    assistSoulBonus: 4,
    tagInvulnBonus: 0,
  },
  {
    id: 'orange_blue',
    pair: ['orange', 'blue'],
    title: 'Chaos & Order',
    bonusLabel: '+3f Assist Juggle · +4 Soul',
    introLine: 'Orange: Watch this bounce! Blue: Kindly mind the furniture.',
    assistCallout: 'MIND THE LAMPS!',
    assistCooldownMult: 1.0,
    tagCooldownMult: 1.0,
    assistDamageMult: 1.0,
    assistHitstunBonus: 3,
    assistSoulBonus: 4,
    tagInvulnBonus: 0,
  },
  {
    id: 'red_black',
    pair: ['red', 'black'],
    title: 'Crimson & Ink',
    bonusLabel: '+8% Assist DMG',
    introLine: 'Red: Bet I land more hits! Black: Just stay out of my swing.',
    assistCallout: 'KEEP UP!',
    assistCooldownMult: 1.0,
    tagCooldownMult: 1.0,
    assistDamageMult: 1.08,
    assistHitstunBonus: 0,
    assistSoulBonus: 0,
    tagInvulnBonus: 0,
  },
  {
    id: 'green_orange',
    pair: ['green', 'orange'],
    title: 'Big Brother Watch',
    bonusLabel: '+4f Tag Invuln · +3 Soul',
    introLine: 'Green: Duck if sparks fly, Orange. Orange: Always do!',
    assistCallout: 'GOT YOU COVERED!',
    assistCooldownMult: 1.0,
    tagCooldownMult: 1.0,
    assistDamageMult: 1.0,
    assistHitstunBonus: 0,
    assistSoulBonus: 3,
    tagInvulnBonus: 4,
  },
  {
    id: 'white_blue',
    pair: ['white', 'blue'],
    title: 'By The Book',
    bonusLabel: '+6 Soul on Assist Hit',
    introLine: 'White: Maintain proper spacing. Blue: Already noted, thank you.',
    assistCallout: 'BY THE BOOK!',
    assistCooldownMult: 1.0,
    tagCooldownMult: 1.0,
    assistDamageMult: 1.0,
    assistHitstunBonus: 0,
    assistSoulBonus: 6,
    tagInvulnBonus: 0,
  },
  {
    id: 'red_orange',
    pair: ['red', 'orange'],
    title: 'No Brakes Squad',
    bonusLabel: '-10% Tag Cooldown',
    introLine: 'Red: Fifty steps ahead! Orange: Wait up, I am right behind you!',
    assistCallout: 'FULL SPEED!',
    assistCooldownMult: 1.0,
    tagCooldownMult: 0.9,
    assistDamageMult: 1.0,
    assistHitstunBonus: 0,
    assistSoulBonus: 0,
    tagInvulnBonus: 0,
  },
  {
    id: 'white_black',
    pair: ['white', 'black'],
    title: 'Sharp Edges',
    bonusLabel: '+6% Assist DMG',
    introLine: 'White: Stay composed. Black: Try to stay awake.',
    assistCallout: 'CLEAN CUT!',
    assistCooldownMult: 1.0,
    tagCooldownMult: 1.0,
    assistDamageMult: 1.06,
    assistHitstunBonus: 0,
    assistSoulBonus: 0,
    tagInvulnBonus: 0,
  },
  {
    id: 'green_blue',
    pair: ['green', 'blue'],
    title: 'House Rules',
    bonusLabel: '-6% Assist CD · +4 Soul',
    introLine: 'Green: Let us finish before tea. Blue: Splendid plan.',
    assistCallout: 'ORDER!',
    assistCooldownMult: 0.94,
    tagCooldownMult: 1.0,
    assistDamageMult: 1.0,
    assistHitstunBonus: 0,
    assistSoulBonus: 4,
    tagInvulnBonus: 0,
  },
  {
    id: 'white_red',
    pair: ['white', 'red'],
    title: 'Plan & Improvise',
    bonusLabel: '+5% Assist DMG · +4 Soul',
    introLine: 'White: Follow the diagram. Red: Already improvised three!',
    assistCallout: 'ON CUE!',
    assistCooldownMult: 1.0,
    tagCooldownMult: 1.0,
    assistDamageMult: 1.05,
    assistHitstunBonus: 0,
    assistSoulBonus: 4,
    tagInvulnBonus: 0,
  },
];

export function isPlayableTagFighter(id: string): id is FighterId {
  return (PLAYABLE_TAG_ROSTER as readonly string[]).includes(id);
}

export function isTagModeAllowedForGameMode(mode: GameMode): boolean {
  return mode === 'vs_ai' || mode === 'local_2p' || mode === 'arcade' || mode === 'training';
}

export function isValidTagTeam(lead: string, partner: string): boolean {
  return isPlayableTagFighter(lead) && isPlayableTagFighter(partner) && lead !== partner;
}

export function getDefaultPartnerForLead(lead: FighterId): FighterId {
  return DEFAULT_PARTNER_MAP[lead] ?? 'green';
}

export function resolveDistinctPartner(
  lead: FighterId,
  preferredPartner?: FighterId | null
): FighterId {
  if (preferredPartner && isValidTagTeam(lead, preferredPartner)) {
    return preferredPartner;
  }
  return getDefaultPartnerForLead(lead);
}

export function listAllValidTeamPairs(): Array<[FighterId, FighterId]> {
  const pairs: Array<[FighterId, FighterId]> = [];
  for (const lead of PLAYABLE_TAG_ROSTER) {
    for (const partner of PLAYABLE_TAG_ROSTER) {
      if (lead !== partner) {
        pairs.push([lead, partner]);
      }
    }
  }
  return pairs;
}

export function pickCpuPartner(lead: FighterId, seedIndex = 0): FighterId {
  const candidates = PLAYABLE_TAG_ROSTER.filter((id) => id !== lead);
  const idx = Math.abs(seedIndex) % candidates.length;
  return candidates[idx] ?? getDefaultPartnerForLead(lead);
}

export function getTeamSynergy(a: FighterId, b: FighterId): TeamSynergySpec {
  const found = FEATURED_SYNERGIES.find(
    (syn) => (syn.pair[0] === a && syn.pair[1] === b) || (syn.pair[0] === b && syn.pair[1] === a)
  );
  if (found) return found;
  return {
    id: `${a}_${b}`,
    pair: [a, b],
    title: 'Housemate Duo',
    bonusLabel: 'Tag-Team Chemistry',
    introLine: 'Ready to tag in whenever the opening appears.',
    assistCallout: ASSIST_MOVES[b]?.calloutText ?? 'ASSIST!',
    assistCooldownMult: 1.0,
    tagCooldownMult: 1.0,
    assistDamageMult: 1.0,
    assistHitstunBonus: 0,
    assistSoulBonus: 0,
    tagInvulnBonus: 0,
  };
}

export function computeEffectiveAssistCooldown(
  lead: FighterId,
  partner: FighterId
): number {
  const spec = ASSIST_MOVES[partner];
  const syn = getTeamSynergy(lead, partner);
  return Math.max(120, Math.round(spec.cooldownFrames * syn.assistCooldownMult));
}

export function computeEffectiveTagCooldown(
  lead: FighterId,
  partner: FighterId
): number {
  const syn = getTeamSynergy(lead, partner);
  return Math.max(120, Math.round(TAG_SWAP_COOLDOWN_FRAMES * syn.tagCooldownMult));
}

export function computeSharedTeamMaxHp(leadMaxHp: number, partnerMaxHp: number): number {
  return Math.round((leadMaxHp + partnerMaxHp) * 0.5);
}
