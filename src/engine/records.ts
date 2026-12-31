import { FighterId, FighterState, MatchModifier } from './types';

export interface MatchModifierOption {
  id: MatchModifier;
  label: string;
  shortLabel: string;
  description: string;
  accent: string;
}

export const MATCH_MODIFIER_OPTIONS: MatchModifierOption[] = [
  {
    id: 'standard',
    label: 'Standard',
    shortLabel: 'Standard',
    description: 'Classic balanced 60fps Ink Duel rules.',
    accent: '#14151C',
  },
  {
    id: 'prop_frenzy',
    label: 'Prop Frenzy',
    shortLabel: 'Prop Frenzy',
    description: 'Stage props drop 2x faster for chaotic Parry Tennis.',
    accent: '#EA580C',
  },
  {
    id: 'hyper_flow',
    label: 'Hyper Flow',
    shortLabel: 'Hyper Flow',
    description: 'Supercharged Soul & Colour-Rush Slow-Mo regeneration.',
    accent: '#0284C7',
  },
  {
    id: 'low_gravity',
    label: 'Low Gravity',
    shortLabel: 'Low Grav',
    description: 'Floaty anime air-combos and extended pogo strings.',
    accent: '#7C3AED',
  },
  {
    id: 'sudden_death',
    label: 'Sudden Death',
    shortLabel: '150 HP',
    description: 'High-tension 150 HP duels — every hit is lethal.',
    accent: '#DC2626',
  },
];

export interface FighterStatProfile {
  speed: number; // 1..5
  power: number; // 1..5
  trickery: number; // 1..5
  accentGlow: string;
  badgeText: string;
}

export const FIGHTER_STAT_PROFILES: Record<FighterId, FighterStatProfile> = {
  black: {
    speed: 5,
    power: 3,
    trickery: 4,
    accentGlow: '#000000',
    badgeText: '#FFFFFF',
  },
  blue: {
    speed: 3,
    power: 3,
    trickery: 5,
    accentGlow: '#0000FF',
    badgeText: '#FFFFFF',
  },
  green: {
    speed: 2,
    power: 5,
    trickery: 2,
    accentGlow: '#32CD32',
    badgeText: '#0F172A',
  },
  red: {
    speed: 4,
    power: 4,
    trickery: 5,
    accentGlow: '#FF0000',
    badgeText: '#FFFFFF',
  },
  orange: {
    speed: 5,
    power: 2,
    trickery: 4,
    accentGlow: '#FFA500',
    badgeText: '#0F172A',
  },
  white: {
    speed: 4,
    power: 4,
    trickery: 4,
    accentGlow: '#38BDF8',
    badgeText: '#0F172A',
  },
};

export interface MatchMedal {
  id: string;
  label: string;
  detail: string;
  accent: string;
}

export function computeMatchMedals(params: {
  winnerStats: FighterState['stats'];
  winnerHpRatio: number;
  winnerRounds: number;
  loserRounds: number;
  playerWon?: boolean;
}): MatchMedal[] {
  const { winnerStats, winnerHpRatio, winnerRounds, loserRounds } = params;
  const candidates: { score: number; medal: MatchMedal }[] = [];

  if (winnerHpRatio >= 0.85) {
    candidates.push({
      score: 100,
      medal: {
        id: 'untouchable',
        label: 'UNTOUCHABLE',
        detail: 'Finished with 85%+ HP intact',
        accent: '#0EA5E9',
      },
    });
  }
  if (winnerStats.parries >= 2) {
    candidates.push({
      score: 94 + winnerStats.parries * 4,
      medal: {
        id: 'parry_king',
        label: 'PARRY KING',
        detail: `${winnerStats.parries} perfect parries landed`,
        accent: '#F59E0B',
      },
    });
  }
  if (winnerStats.propsThrown >= 2) {
    candidates.push({
      score: 90 + winnerStats.propsThrown * 4,
      medal: {
        id: 'prop_menace',
        label: 'PROP MENACE',
        detail: `${winnerStats.propsThrown} stage props launched`,
        accent: '#EA580C',
      },
    });
  }
  if (winnerStats.maxCombo >= 5) {
    candidates.push({
      score: 88 + winnerStats.maxCombo * 2,
      medal: {
        id: 'combo_master',
        label: 'COMBO MASTER',
        detail: `Peak ${winnerStats.maxCombo}-hit combo chain`,
        accent: '#EC1414',
      },
    });
  }
  if (winnerStats.pogos >= 2) {
    candidates.push({
      score: 84 + winnerStats.pogos * 3,
      medal: {
        id: 'pogo_ace',
        label: 'POGO ACE',
        detail: `${winnerStats.pogos} aerial pogo bounces`,
        accent: '#16A34A',
      },
    });
  }
  if (winnerStats.bursts >= 1) {
    candidates.push({
      score: 80 + winnerStats.bursts * 3,
      medal: {
        id: 'burst_escape',
        label: 'BURST ESCAPE',
        detail: 'Escaped pressure with Ink Burst',
        accent: '#2563EB',
      },
    });
  }
  if (winnerStats.exLanded >= 2) {
    candidates.push({
      score: 78 + winnerStats.exLanded * 2,
      medal: {
        id: 'ex_overdrive',
        label: 'EX OVERDRIVE',
        detail: `${winnerStats.exLanded} EX finishers connected`,
        accent: '#DC2626',
      },
    });
  }
  if (winnerRounds >= 2 && loserRounds === 0) {
    candidates.push({
      score: 72,
      medal: {
        id: 'clean_sweep',
        label: 'CLEAN SWEEP',
        detail: 'Straight 2–0 victory',
        accent: '#14151C',
      },
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  if (candidates.length === 0) {
    return [
      {
        id: 'ink_duelist',
        label: 'INK DUELIST',
        detail: `${winnerStats.damageDealt} total damage dealt`,
        accent: '#14151C',
      },
    ];
  }
  return candidates.slice(0, 2).map((c) => c.medal);
}

export interface FighterRecord {
  wins: number;
  matches: number;
  storyCleared: boolean;
  bossRushCleared: boolean;
  arcadeCleared: boolean;
  bestCombo: number;
}

export type FighterRecordMap = Record<FighterId, FighterRecord>;

const RECORDS_STORAGE_KEY = 'colours_fighter_records_v1';

const ALL_IDS: FighterId[] = ['black', 'blue', 'green', 'red', 'orange', 'white'];

function emptyRecord(): FighterRecord {
  return {
    wins: 0,
    matches: 0,
    storyCleared: false,
    bossRushCleared: false,
    arcadeCleared: false,
    bestCombo: 0,
  };
}

export function createDefaultFighterRecords(): FighterRecordMap {
  return {
    black: emptyRecord(),
    blue: emptyRecord(),
    green: emptyRecord(),
    red: emptyRecord(),
    orange: emptyRecord(),
    white: emptyRecord(),
  };
}

export function loadFighterRecords(): FighterRecordMap {
  const base = createDefaultFighterRecords();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(RECORDS_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Record<FighterId, Partial<FighterRecord>>>;
    for (const id of ALL_IDS) {
      const rec = parsed[id];
      if (!rec) continue;
      base[id] = {
        wins: Number(rec.wins) || 0,
        matches: Number(rec.matches) || 0,
        storyCleared: Boolean(rec.storyCleared),
        bossRushCleared: Boolean(rec.bossRushCleared),
        arcadeCleared: Boolean(rec.arcadeCleared),
        bestCombo: Number(rec.bestCombo) || 0,
      };
    }
    return base;
  } catch {
    return base;
  }
}

function persistFighterRecords(records: FighterRecordMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage access restrictions
  }
}

export function recordFighterBout(
  records: FighterRecordMap,
  fighterId: FighterId,
  won: boolean,
  maxCombo: number
): FighterRecordMap {
  const cur = records[fighterId] ?? emptyRecord();
  const next: FighterRecordMap = {
    ...records,
    [fighterId]: {
      ...cur,
      wins: cur.wins + (won ? 1 : 0),
      matches: cur.matches + 1,
      bestCombo: Math.max(cur.bestCombo, maxCombo),
    },
  };
  persistFighterRecords(next);
  return next;
}

export function recordFighterClearBadge(
  records: FighterRecordMap,
  fighterId: FighterId,
  badge: 'story' | 'boss_rush' | 'arcade'
): FighterRecordMap {
  const cur = records[fighterId] ?? emptyRecord();
  const next: FighterRecordMap = {
    ...records,
    [fighterId]: {
      ...cur,
      storyCleared: cur.storyCleared || badge === 'story',
      bossRushCleared: cur.bossRushCleared || badge === 'boss_rush',
      arcadeCleared: cur.arcadeCleared || badge === 'arcade',
    },
  };
  persistFighterRecords(next);
  return next;
}
