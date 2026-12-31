import { FIGHTERS } from './fighters';
import { getMatchupIntro } from './intros';
import {
  AiDifficulty,
  ArenaTheme,
  FighterId,
  FighterState,
  StageType,
} from './types';

export interface ArcadeBout {
  stageIndex: number; // 0-based (0..4)
  stageNumber: number; // 1-based (1..5)
  opponentId: FighterId;
  arenaTheme: ArenaTheme;
  stageType: StageType;
  aiDifficulty: AiDifficulty;
  boutTitle: string;
  p1Line: string;
  p2Line: string;
  isBoss: boolean;
}

export interface ArcadeRunState {
  active: boolean;
  playerId: FighterId;
  bouts: ArcadeBout[];
  currentBoutIndex: number;
  stagesCleared: number;
  totalDamageDealt: number;
  highestCombo: number;
  totalParries: number;
  totalExLanded: number;
  totalTaunts: number;
  cleared: boolean;
  failed: boolean;
}

const DEFAULT_GAUNTLET_ORDER: FighterId[] = [
  'orange',
  'blue',
  'green',
  'white',
  'black',
  'red',
];

const ARENA_CYCLE: ArenaTheme[] = [
  'bright_sky',
  'school_hallway',
  'warm_room',
  'brick_yard',
  'warm_room',
];

const STAGE_TYPE_CYCLE: StageType[] = [
  'platforms',
  'flat',
  'platforms',
  'platforms',
  'flat',
];

const BOUT_TITLES: string[] = [
  'WARM-UP SKIRMISH',
  'HALLWAY SHOWDOWN',
  'HOUSE RULES BRAWL',
  'BACKYARD RIVALRY',
  'FINAL BOSS DUEL',
];

export function getMatchupBanter(p1: FighterId, p2: FighterId): { p1Line: string; p2Line: string } {
  const intro = getMatchupIntro(p1, p2);
  return {
    p1Line: intro.p1Line,
    p2Line: intro.p2Line,
  };
}

export function createArcadeLadder(playerId: FighterId): ArcadeBout[] {
  const pool = DEFAULT_GAUNTLET_ORDER.filter((id) => id !== playerId);
  // Make Red the final boss (or White if the player picked Red!)
  const bossId: FighterId = playerId === 'red' ? 'white' : 'red';
  const orderedOpponents = [...pool.filter((id) => id !== bossId), bossId];

  return orderedOpponents.map((opponentId, idx) => {
    const isBoss = idx === orderedOpponents.length - 1;
    const aiDifficulty: AiDifficulty = idx < 2 ? 'easy' : 'aggressive';
    const arenaTheme: ArenaTheme = isBoss
      ? opponentId === 'red'
        ? 'warm_room'
        : 'brick_yard'
      : ARENA_CYCLE[idx % ARENA_CYCLE.length];
    const stageType: StageType = STAGE_TYPE_CYCLE[idx % STAGE_TYPE_CYCLE.length];
    const banter = getMatchupBanter(playerId, opponentId);

    return {
      stageIndex: idx,
      stageNumber: idx + 1,
      opponentId,
      arenaTheme,
      stageType,
      aiDifficulty,
      boutTitle: isBoss
        ? `FINAL BOSS · ${FIGHTERS[opponentId].name.toUpperCase()}`
        : BOUT_TITLES[idx] ?? `STAGE ${idx + 1}`,
      p1Line: banter.p1Line,
      p2Line: banter.p2Line,
      isBoss,
    };
  });
}

export function createArcadeRun(playerId: FighterId): ArcadeRunState {
  return {
    active: true,
    playerId,
    bouts: createArcadeLadder(playerId),
    currentBoutIndex: 0,
    stagesCleared: 0,
    totalDamageDealt: 0,
    highestCombo: 0,
    totalParries: 0,
    totalExLanded: 0,
    totalTaunts: 0,
    cleared: false,
    failed: false,
  };
}

export function getCurrentArcadeBout(run: ArcadeRunState | null): ArcadeBout | null {
  if (!run || !run.active) return null;
  return run.bouts[run.currentBoutIndex] ?? null;
}

export function recordArcadeBoutResult(
  run: ArcadeRunState,
  playerWon: boolean,
  p1Stats: FighterState['stats']
): ArcadeRunState {
  const totalDamageDealt = run.totalDamageDealt + p1Stats.damageDealt;
  const highestCombo = Math.max(run.highestCombo, p1Stats.maxCombo);
  const totalParries = run.totalParries + p1Stats.parries;
  const totalExLanded = run.totalExLanded + p1Stats.exLanded;
  const totalTaunts = run.totalTaunts + p1Stats.taunts;

  if (!playerWon) {
    return {
      ...run,
      totalDamageDealt,
      highestCombo,
      totalParries,
      totalExLanded,
      totalTaunts,
      failed: true,
      cleared: false,
    };
  }

  const nextCleared = run.stagesCleared + 1;
  const allCleared = nextCleared >= run.bouts.length;

  return {
    ...run,
    stagesCleared: nextCleared,
    currentBoutIndex: allCleared ? run.currentBoutIndex : run.currentBoutIndex + 1,
    totalDamageDealt,
    highestCombo,
    totalParries,
    totalExLanded,
    totalTaunts,
    cleared: allCleared,
    failed: false,
  };
}
