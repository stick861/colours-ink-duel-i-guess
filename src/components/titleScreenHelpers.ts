import { FIGHTERS } from '../engine/fighters';
import { FighterId } from '../engine/types';
import { StoryTitleCardSummary } from '../exploration/story';

export interface TitleFighterTheme {
  id: FighterId;
  /** Primary vibrant comic-ink accent for ribbons, splash bursts, and CTA highlights */
  accentHex: string;
  /** Secondary bright highlight colour for halftone/burst accents */
  burstHex: string;
  /** Soft comic paper tint for the upper-left canvas */
  paperTintHex: string;
  /** Mid-tone stage floor slab colour chosen to preserve sharp contrast for BOTH Black & White */
  stageDeckHex: string;
  /** Readable text colour on accentHex surfaces */
  onAccentHex: string;
  /** Short comic role label */
  tagline: string;
}

export const TITLE_FIGHTER_THEMES: Record<FighterId, TitleFighterTheme> = {
  black: {
    id: 'black',
    accentHex: '#E11D48',
    burstHex: '#FB7185',
    paperTintHex: '#FAF8F8',
    stageDeckHex: '#CBD5E1',
    onAccentHex: '#FFFFFF',
    tagline: 'Agile Sword & Jail-Orb Rushdown',
  },
  orange: {
    id: 'orange',
    accentHex: '#F97316',
    burstHex: '#FACC15',
    paperTintHex: '#FFFBF5',
    stageDeckHex: '#D5DCE6',
    onAccentHex: '#14151C',
    tagline: 'Hyper Rushdown & Scrappy Physical Brawler',
  },
  blue: {
    id: 'blue',
    accentHex: '#1D4ED8',
    burstHex: '#38BDF8',
    paperTintHex: '#F6FAFF',
    stageDeckHex: '#C7D6E8',
    onAccentHex: '#FFFFFF',
    tagline: 'Telekinetic Zoner & Rulebook Counter',
  },
  green: {
    id: 'green',
    accentHex: '#16A34A',
    burstHex: '#4ADE80',
    paperTintHex: '#F6FCF7',
    stageDeckHex: '#C8DDD2',
    onAccentHex: '#FFFFFF',
    tagline: 'Heavy Brawler · Angry Mind Control',
  },
  red: {
    id: 'red',
    accentHex: '#DC2626',
    burstHex: '#F87171',
    paperTintHex: '#FFF7F7',
    stageDeckHex: '#D2D6E2',
    onAccentHex: '#FFFFFF',
    tagline: 'Unpredictable Villain & Power-Steal Trickster',
  },
  white: {
    id: 'white',
    accentHex: '#0284C7',
    burstHex: '#38BDF8',
    paperTintHex: '#F4F9FC',
    stageDeckHex: '#BDD0E4',
    onAccentHex: '#FFFFFF',
    tagline: 'Crafty Sonokinesis Mastermind',
  },
};

export interface TitleStoryBadgeInfo {
  statusLabel: string;
  actionLabel: string;
  subLabel: string;
}

/**
 * Produces concise, non-truncating Story Mode badge copy for the Title Screen hero CTA
 * without altering the underlying save.ts StoryTitleCardSummary schema.
 */
export function formatTitleStoryBadge(
  summary: StoryTitleCardSummary
): TitleStoryBadgeInfo {
  if (summary.campaignCompleted) {
    return {
      statusLabel: `${summary.totalCampaignCount}/${summary.totalCampaignCount} CLEARED`,
      actionLabel: 'REPLAY',
      subLabel: 'Full Campaign · Living Town',
    };
  }

  if (summary.completedCount > 0) {
    return {
      statusLabel: `MISSION ${summary.missionNumber}/${summary.totalCampaignCount}`,
      actionLabel: 'RESUME',
      subLabel: '5-Act Campaign · Continue Story',
    };
  }

  return {
    statusLabel: `ACT I · 0/${summary.totalCampaignCount}`,
    actionLabel: 'PLAY',
    subLabel: '5-Act Campaign · 30 Missions',
  };
}

export function getTitleFighterTheme(id: FighterId): TitleFighterTheme {
  return TITLE_FIGHTER_THEMES[id] ?? TITLE_FIGHTER_THEMES.black;
}

export function getTitleFighterCallout(id: FighterId): string {
  const fighter = FIGHTERS[id];
  const theme = getTitleFighterTheme(id);
  return `${fighter.name} — ${theme.tagline}`;
}

export interface CompactMoveCallout {
  name: string;
  input: string;
  summary: string;
}

/**
 * Crisp 1-line move callouts designed to fit cleanly without ellipsis clipping
 * while strictly upholding COLOURS canon (Orange non-superpowered, British English).
 */
export const FIGHTER_COMPACT_MOVES: Record<FighterId, CompactMoveCallout[]> = {
  black: [
    { name: 'Jail-Orb', input: 'L / I', summary: 'Trap orb that snares on EX' },
    { name: 'Shadow Lunge', input: 'Side+L', summary: 'Fast sword pierce rush' },
    { name: 'Pogo Stab', input: 'Air ↓+J', summary: 'Downward blade bounce' },
  ],
  blue: [
    { name: 'Rulebook Slam', input: 'K', summary: 'Overhead hardcover slam' },
    { name: 'TK Wave / Pull', input: 'L / Side+L', summary: 'Push blast or psychic pull' },
    { name: 'Psychic Barrier', input: 'Tap U', summary: 'Extended parry shield' },
  ],
  green: [
    { name: 'Mind Control', input: 'Angry L', summary: 'Hijacks foe movement' },
    { name: 'Angry Install', input: 'I / Low HP', summary: 'Super armour & speed surge' },
    { name: 'Ground-Pound', input: 'L / Side+L', summary: 'Low tremor or tackle' },
  ],
  red: [
    { name: 'Power Steal', input: 'L', summary: 'Copies foe signature move' },
    { name: 'Teleport Feint', input: 'Side+L', summary: 'Cross-up blink strike' },
    { name: 'Dirty Sweep', input: '↓+K', summary: 'Fast low slide launcher' },
  ],
  orange: [
    { name: 'Windmill Flurry', input: 'L', summary: 'Pure physical multi-hit rush' },
    { name: 'Tantrum Dropkick', input: 'I', summary: 'Armoured flying gap-closer' },
    { name: 'Spring Pogo', input: 'Air ↓+J', summary: 'Highest aerial bounce kick' },
  ],
  white: [
    { name: 'Sonic Pulse', input: 'L', summary: 'Crisp sound-wave blast' },
    { name: 'Resonant Shatter', input: 'I', summary: 'Armoured sonic cleave' },
    { name: 'Pitch Anti-Air', input: '↑+K', summary: 'High resonant launcher' },
  ],
};

export function getFighterCompactMoves(id: FighterId): CompactMoveCallout[] {
  return FIGHTER_COMPACT_MOVES[id] ?? FIGHTER_COMPACT_MOVES.black;
}

