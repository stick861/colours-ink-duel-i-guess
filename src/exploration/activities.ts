import {
  ActivityMedalThresholds,
  ActivityMedalTier,
  ActivityTargetSpec,
  AreaId,
  ExplorationActivityDefinition,
  ExplorationActivityId,
} from './types';

/**
 * Update 2D.2 (Phase 4) + Update 2D.3 (Phase 2 — Activity Mastery):
 * Six Replayable Timed Exploration Challenges with Bronze, Silver, and Gold Medals.
 *
 * Design rules:
 * - Baseline-accessible for all six playable characters with zero mandatory perks or shortcuts.
 * - Rewards fall strictly within the approved £15–£25 first-clear target range (no repeat £ farming).
 * - Medal thresholds are calibrated against 60fps physics-stepped simulation across all 6 Colourites
 *   so every character has a fair, realistic opportunity to earn Gold.
 * - The original four Update 2D.2 activities retain their Field Guide stamps; the two optional
 *   Update 2D.3 courses (Campus Sprint and Sunlit Glade Run) do not inflate the 2D.2 X/7 tally.
 */
export const EXPLORATION_ACTIVITIES: Record<
  ExplorationActivityId,
  ExplorationActivityDefinition
> = {
  activity_rooftop_sprint: {
    id: 'activity_rooftop_sprint',
    title: 'Skyline Runner',
    shortLabel: 'Rooftop Sprint',
    areaId: 'downtown_rooftops',
    locationTag: 'Downtown Rooftops',
    kind: 'checkpoint_race',
    stampId: 'activity_rooftop_sprint',
    rewardPounds: 20,
    accentColor: '#E11D48',
    startX: 460,
    startY: 0,
    startRange: 96,
    promptText: 'Start Rooftop Sprint',
    objectiveHint: 'Pass through all 6 skyline rings before time runs out',
    timeLimitFrames: 42 * 60,
    medalThresholds: {
      goldMs: 16_000,
      silverMs: 26_000,
      bronzeMs: 42_000,
    },
    ordered: true,
    targets: [
      {
        id: 'rooftop_cp_1',
        label: 'West Skylight Catwalk',
        x: 850,
        y: -156,
        radius: 64,
      },
      {
        id: 'rooftop_cp_2',
        label: 'Skylight Crown Deck',
        x: 1260,
        y: -228,
        radius: 64,
      },
      {
        id: 'rooftop_cp_3',
        label: 'Solar Canopy',
        x: 1680,
        y: -168,
        radius: 64,
      },
      {
        id: 'rooftop_cp_4',
        label: 'Water Tower Tier',
        x: 2480,
        y: -168,
        radius: 64,
      },
      {
        id: 'rooftop_cp_5',
        label: 'Penthouse Ledge',
        x: 3130,
        y: -140,
        radius: 64,
      },
      {
        id: 'rooftop_cp_6',
        label: 'East Skyline Finish',
        x: 3720,
        y: -148,
        radius: 68,
      },
    ],
  },

  activity_pine_ridge_climb: {
    id: 'activity_pine_ridge_climb',
    title: 'Ridge Climber',
    shortLabel: 'Pine Ridge Climb',
    areaId: 'forest_pine_ridge',
    locationTag: 'Pine Ridge Overlook',
    kind: 'checkpoint_race',
    stampId: 'activity_pine_ridge_climb',
    rewardPounds: 20,
    accentColor: '#15803D',
    startX: 320,
    startY: 0,
    startRange: 96,
    promptText: 'Start Ridge Climb',
    objectiveHint: 'Climb through all 6 pine markers to the upper lookout',
    timeLimitFrames: 40 * 60,
    medalThresholds: {
      goldMs: 11_000,
      silverMs: 20_000,
      bronzeMs: 40_000,
    },
    ordered: true,
    targets: [
      {
        id: 'ridge_cp_1',
        label: 'Lower Crag Step',
        x: 515,
        y: -132,
        radius: 64,
      },
      {
        id: 'ridge_cp_2',
        label: 'West Rock Shelf',
        x: 790,
        y: -220,
        radius: 64,
      },
      {
        id: 'ridge_cp_3',
        label: 'West Pine Bough',
        x: 1060,
        y: -308,
        radius: 64,
      },
      {
        id: 'ridge_cp_4',
        label: 'Mid Crag Ledge',
        x: 1405,
        y: -344,
        radius: 64,
      },
      {
        id: 'ridge_cp_5',
        label: 'Upper Summit Step',
        x: 2050,
        y: -384,
        radius: 64,
      },
      {
        id: 'ridge_cp_6',
        label: 'High Pine Summit',
        x: 2350,
        y: -472,
        radius: 68,
      },
    ],
  },

  activity_crate_clear: {
    id: 'activity_crate_clear',
    title: 'Stockroom Sweep',
    shortLabel: 'Crate Sweep',
    areaId: 'town_centre',
    locationTag: 'Rainbow Mart Forecourt',
    kind: 'crate_clear',
    stampId: 'activity_crate_clear',
    rewardPounds: 18,
    accentColor: '#D97706',
    startX: 1490,
    startY: 0,
    startRange: 96,
    promptText: 'Start Crate Sweep',
    objectiveHint: 'Sprint-smash [Shift] or press [E] to clear all 6 delivery crates',
    timeLimitFrames: 35 * 60,
    medalThresholds: {
      goldMs: 10_000,
      silverMs: 18_000,
      bronzeMs: 35_000,
    },
    ordered: false,
    targets: [
      {
        id: 'crate_sweep_1',
        label: 'West Kerb Stack',
        x: 1350,
        y: 0,
        radius: 62,
        maxHp: 2,
      },
      {
        id: 'crate_sweep_2',
        label: 'Mart Front Stack',
        x: 1580,
        y: 0,
        radius: 62,
        maxHp: 2,
      },
      {
        id: 'crate_sweep_3',
        label: 'Aisle Delivery Stack',
        x: 1890,
        y: 0,
        radius: 62,
        maxHp: 2,
      },
      {
        id: 'crate_sweep_4',
        label: 'Mid-Plaza Stack',
        x: 2005,
        y: 0,
        radius: 62,
        maxHp: 2,
      },
      {
        id: 'crate_sweep_5',
        label: 'Arcade Kerb Stack',
        x: 2215,
        y: 0,
        radius: 62,
        maxHp: 2,
      },
      {
        id: 'crate_sweep_6',
        label: 'East Forecourt Stack',
        x: 2520,
        y: 0,
        radius: 62,
        maxHp: 2,
      },
    ],
  },

  activity_relay_circuit: {
    id: 'activity_relay_circuit',
    title: 'Circuit Tech',
    shortLabel: 'Relay Calibration',
    areaId: 'turquoises_lab',
    locationTag: "Turquoise's Lab",
    kind: 'relay_circuit',
    stampId: 'activity_relay_circuit',
    rewardPounds: 22,
    accentColor: '#0284C7',
    startX: 2230,
    startY: 0,
    startRange: 96,
    promptText: 'Start Relay Check',
    objectiveHint: 'Press [E] to calibrate all 5 lab relay nodes in sequence',
    timeLimitFrames: 38 * 60,
    medalThresholds: {
      goldMs: 12_500,
      silverMs: 21_000,
      bronzeMs: 38_000,
    },
    ordered: true,
    targets: [
      {
        id: 'lab_node_1',
        label: 'Alcove Node A1',
        x: 1920,
        y: 0,
        radius: 96,
      },
      {
        id: 'lab_node_2',
        label: 'East Catwalk Node B2',
        x: 1250,
        y: -194,
        radius: 96,
      },
      {
        id: 'lab_node_3',
        label: 'West Catwalk Node C3',
        x: 785,
        y: -194,
        radius: 96,
      },
      {
        id: 'lab_node_4',
        label: 'Lower Floor Node D4',
        x: 575,
        y: 0,
        radius: 96,
      },
      {
        id: 'lab_node_5',
        label: 'Workbench Node E5',
        x: 1280,
        y: 0,
        radius: 96,
      },
    ],
  },

  activity_campus_sprint: {
    id: 'activity_campus_sprint',
    title: 'Campus Sprint',
    shortLabel: 'Campus Sprint',
    areaId: 'school_grounds',
    locationTag: 'COLOURS High Grounds',
    kind: 'checkpoint_race',
    isOptionalExpansion: true,
    rewardPounds: 20,
    accentColor: '#2563EB',
    startX: 840,
    startY: 0,
    startRange: 96,
    promptText: 'Start Campus Sprint',
    objectiveHint: 'Sprint across the courtyard benches to the Brick Yard hoop',
    timeLimitFrames: 30 * 60,
    medalThresholds: {
      goldMs: 11_000,
      silverMs: 18_000,
      bronzeMs: 30_000,
    },
    ordered: true,
    targets: [
      {
        id: 'campus_cp_1',
        label: 'Bike Rack Vault',
        x: 1005,
        y: -52,
        radius: 64,
      },
      {
        id: 'campus_cp_2',
        label: 'West Courtyard Bench',
        x: 1394,
        y: -48,
        radius: 64,
      },
      {
        id: 'campus_cp_3',
        label: 'East Courtyard Bench',
        x: 2114,
        y: -48,
        radius: 64,
      },
      {
        id: 'campus_cp_4',
        label: 'Brick Yard Bench',
        x: 2642,
        y: -50,
        radius: 64,
      },
      {
        id: 'campus_cp_5',
        label: 'Sports Quad Bench',
        x: 3022,
        y: -50,
        radius: 64,
      },
      {
        id: 'campus_cp_6',
        label: 'Basketball Backboard Finish',
        x: 3169,
        y: -186,
        radius: 68,
      },
    ],
  },

  activity_sunlit_glade_run: {
    id: 'activity_sunlit_glade_run',
    title: 'Sunlit Glade Run',
    shortLabel: 'Sunlit Glade Run',
    areaId: 'forest_sunlit_glade',
    locationTag: 'Sunlit Birch Glade',
    kind: 'checkpoint_race',
    isOptionalExpansion: true,
    rewardPounds: 20,
    accentColor: '#0D9488',
    startX: 340,
    startY: 0,
    startRange: 96,
    promptText: 'Start Sunlit Glade Run',
    objectiveHint: 'Leap across all 6 silver birch platforms to the eastern border stone',
    timeLimitFrames: 36 * 60,
    medalThresholds: {
      goldMs: 13_500,
      silverMs: 22_000,
      bronzeMs: 36_000,
    },
    ordered: true,
    targets: [
      {
        id: 'glade_cp_1',
        label: 'Fallen Silver Birch',
        x: 758,
        y: -136,
        radius: 64,
      },
      {
        id: 'glade_cp_2',
        label: 'West Canopy Bough',
        x: 1010,
        y: -216,
        radius: 64,
      },
      {
        id: 'glade_cp_3',
        label: 'Sun-Dappled Bough',
        x: 1555,
        y: -186,
        radius: 64,
      },
      {
        id: 'glade_cp_4',
        label: 'Sunstone Rock Shelf',
        x: 2198,
        y: -176,
        radius: 64,
      },
      {
        id: 'glade_cp_5',
        label: 'Golden Birch Crown',
        x: 2375,
        y: -282,
        radius: 64,
      },
      {
        id: 'glade_cp_6',
        label: 'Hedgerow Border Stone',
        x: 2846,
        y: -90,
        radius: 68,
      },
    ],
  },
};

export const ALL_EXPLORATION_ACTIVITIES: readonly ExplorationActivityDefinition[] =
  Object.values(EXPLORATION_ACTIVITIES);

/** Original four Update 2D.2 timed activities that grant Field Guide stamps */
export const CORE_2D2_EXPLORATION_ACTIVITIES: readonly ExplorationActivityDefinition[] =
  ALL_EXPLORATION_ACTIVITIES.filter((act) => !act.isOptionalExpansion);

/**
 * Original 7 Update 2D.2 Activity & Errand IDs counted by the Field Guide Ledger (`X/7`).
 * Optional Update 2D.3 courses (Campus Sprint & Sunlit Glade Run) are intentionally excluded
 * so completing them never pushes the 2D.2 ledger above 7/7.
 */
export const CORE_2D2_FIELD_GUIDE_ACTIVITY_IDS: ReadonlySet<string> = new Set<string>([
  'activity_rooftop_sprint',
  'activity_pine_ridge_climb',
  'activity_crate_clear',
  'activity_relay_circuit',
  'errand_olive_receipts',
  'errand_bronze_flyers',
  'errand_silver_coffee',
]);

export function countCore2D2CompletedActivities(
  completedActivityIds: readonly string[]
): number {
  let count = 0;
  for (const id of completedActivityIds) {
    if (CORE_2D2_FIELD_GUIDE_ACTIVITY_IDS.has(id)) {
      count += 1;
    }
  }
  return count;
}

export function getExplorationActivityById(
  id: ExplorationActivityId
): ExplorationActivityDefinition {
  return EXPLORATION_ACTIVITIES[id];
}

export function getAreaExplorationActivities(
  areaId: AreaId
): ExplorationActivityDefinition[] {
  return ALL_EXPLORATION_ACTIVITIES.filter((act) => act.areaId === areaId);
}

export const ACTIVITY_MEDAL_RANK: Record<ActivityMedalTier, number> = {
  bronze: 1,
  silver: 2,
  gold: 3,
};

export function evaluateActivityMedal(
  elapsedMs: number,
  thresholds: ActivityMedalThresholds
): ActivityMedalTier | null {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return null;
  if (elapsedMs <= thresholds.goldMs) return 'gold';
  if (elapsedMs <= thresholds.silverMs) return 'silver';
  if (elapsedMs <= thresholds.bronzeMs) return 'bronze';
  return null;
}

export function evaluateActivityMedalForId(
  activityId: ExplorationActivityId,
  elapsedMs: number
): ActivityMedalTier | null {
  const def = EXPLORATION_ACTIVITIES[activityId];
  if (!def) return null;
  return evaluateActivityMedal(elapsedMs, def.medalThresholds);
}

export function pickHigherMedal(
  a: ActivityMedalTier | null | undefined,
  b: ActivityMedalTier | null | undefined
): ActivityMedalTier | null {
  if (!a) return b ?? null;
  if (!b) return a;
  return ACTIVITY_MEDAL_RANK[a] >= ACTIVITY_MEDAL_RANK[b] ? a : b;
}

export function formatMedalLabel(tier: ActivityMedalTier): string {
  if (tier === 'gold') return 'Gold';
  if (tier === 'silver') return 'Silver';
  return 'Bronze';
}

export function formatActivityTimeMs(ms: number): string {
  const safe = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  const totalTenths = Math.round(safe / 100);
  const tenths = totalTenths % 10;
  const totalSeconds = Math.floor(totalTenths / 10);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins > 0) {
    return `${mins}:${String(secs).padStart(2, '0')}.${tenths}s`;
  }
  return `${secs}.${tenths}s`;
}

export function getActiveOrderedTarget(
  def: ExplorationActivityDefinition,
  completedIds: ReadonlySet<string>
): ActivityTargetSpec | null {
  for (const target of def.targets) {
    if (!completedIds.has(target.id)) {
      return target;
    }
  }
  return null;
}
