import { ArenaTheme, FighterId } from '../engine/types';
import { COLOURITE_CAST } from './colourites';
import {
  ActivityMedalTier,
  AreaId,
  ColouriteNpcId,
  DialogueLine,
  StoryActNumber,
  StoryDifficulty,
  StoryMissionId,
  StorySaveData,
  StorySceneDefinition,
  StorySparSpec,
} from './types';
import {
  ALL_STORY_MISSIONS,
  STORY_ACTS,
  findStoryMissionById,
} from './story/save';
import { evaluateActivityMedal, pickHigherMedal } from './activities';

/**
 * Post-Game "Living Town" & Boss/Cutscene Rematch Theater (Pure & Decoupled).
 *
 * Unlocked once Mission 30 (The Spectrum Leak) is cleared.
 * Persists strictly in its own isolated key (`colours_postgame_living_town_v1`)
 * so `StorySaveData` v1->v2 migration and `ExplorationSaveData` stay 100% lossless.
 */

export const POST_GAME_SAVE_KEY = 'colours_postgame_living_town_v1';
export const POST_GAME_UNLOCK_MISSION_ID: StoryMissionId = 'm30_full_spectrum';

export type PostGameBossId =
  | 'boss_m5_red'
  | 'boss_m9_black'
  | 'boss_m12_white'
  | 'boss_m18_white'
  | 'boss_m24_green'
  | 'boss_m30_white';

export type PostGameKeepsakeId =
  | 'pg_spectrum_crest'
  | 'pg_waffle_pin'
  | 'pg_golden_iron'
  | 'pg_boss_contender'
  | 'pg_six_crowns';

export interface PostGameBossRematchEntry {
  id: PostGameBossId;
  missionId: StoryMissionId;
  missionNumber: number;
  act: StoryActNumber;
  actRoman: string;
  missionTitle: string;
  bossTitle: string;
  opponentId: FighterId;
  opponentName: string;
  recommendedHeroId: FighterId;
  arenaTheme: ArenaTheme;
  tagline: string;
  sparSpec: StorySparSpec;
}

export interface PostGameCutsceneEntry {
  id: string;
  sceneId: string;
  missionId: StoryMissionId;
  missionNumber: number;
  act: StoryActNumber;
  actRoman: string;
  missionTitle: string;
  sceneTitle: string;
  category: 'opening' | 'showdown' | 'finale';
  leadFighterId: FighterId;
  areaId: AreaId;
  spawnX: number;
  isHighlight: boolean;
  scene: StorySceneDefinition;
}

export interface PostGameKeepsakeDefinition {
  id: PostGameKeepsakeId;
  name: string;
  shortLabel: string;
  unlockRequirement: string;
  description: string;
  accentColor: string;
  badgeBg: string;
  badgeText: string;
  borderColor: string;
}

export interface WaffleSprintCheckpoint {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
}

export interface WaffleCupSprintCourse {
  id: 'waffle_cup_sprint';
  title: string;
  hostNpcId: 'silver';
  areaId: 'neighbourhood_street';
  startX: number;
  startY: number;
  timeLimitFrames: number;
  medalThresholds: {
    goldMs: number;
    silverMs: number;
    bronzeMs: number;
  };
  checkpoints: readonly WaffleSprintCheckpoint[];
}

export interface WaffleCupSprintRuntime {
  status: 'active' | 'completed' | 'failed';
  elapsedFrames: number;
  remainingFrames: number;
  currentCheckpointIndex: number;
  completedCheckpointIds: string[];
  finishedTimeMs: number | null;
  earnedMedal: ActivityMedalTier | null;
  isNewBest: boolean;
  bannerMessage: string | null;
  bannerTimerFrames: number;
}

export interface PostGameSaveData {
  version: 1;
  bossRematchWins: Partial<Record<PostGameBossId, number>>;
  bossRematchBestDifficulty: Partial<Record<PostGameBossId, StoryDifficulty>>;
  waffleSprintBestMs: number | null;
  waffleSprintBestByCharMs: Partial<Record<FighterId, number>>;
  waffleSprintCompletions: number;
  waffleSprintMedal: ActivityMedalTier | null;
  unlockedKeepsakeIds: PostGameKeepsakeId[];
  equippedBadgeId: PostGameKeepsakeId | null;
  replayedSceneIds: string[];
}

const VALID_FIGHTER_IDS = new Set<FighterId>([
  'green',
  'blue',
  'black',
  'orange',
  'red',
  'white',
]);

const DIFFICULTY_RANK: Record<StoryDifficulty, number> = {
  relaxed: 1,
  standard: 2,
  hard: 3,
};

const VALID_BOSS_IDS: readonly PostGameBossId[] = [
  'boss_m5_red',
  'boss_m9_black',
  'boss_m12_white',
  'boss_m18_white',
  'boss_m24_green',
  'boss_m30_white',
];

const VALID_BOSS_ID_SET = new Set<PostGameBossId>(VALID_BOSS_IDS);

export const POST_GAME_KEEPSAKES: readonly PostGameKeepsakeDefinition[] = [
  {
    id: 'pg_spectrum_crest',
    name: 'Spectrum Restored Crest',
    shortLabel: 'Spectrum Crest',
    unlockRequirement: 'Complete Mission 30: The Spectrum Leak',
    description:
      'A neat brass lapel pin minted after the civic plaza calmed down. Zero Prism Core radiation included.',
    accentColor: '#D97706',
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
    borderColor: '#D97706',
  },
  {
    id: 'pg_waffle_pin',
    name: "Silver's Waffle Cup Pin",
    shortLabel: 'Waffle Pin',
    unlockRequirement: "Finish Silver's Waffle Cup Sprint on Oak Lane",
    description:
      'Stamped with a tiny syrup-glazed waffle iron. Silver insists it is worth £54.99 (60% off).',
    accentColor: '#EA580C',
    badgeBg: '#FFEDD5',
    badgeText: '#9A3412',
    borderColor: '#EA580C',
  },
  {
    id: 'pg_golden_iron',
    name: 'Golden Waffle Whisk',
    shortLabel: 'Golden Whisk',
    unlockRequirement: "Earn Gold (≤ 14.5s) on Silver's Waffle Cup Sprint",
    description:
      'Awarded to Oak Lane’s quickest sprinter. Orange immediately asked if it doubles as a baton.',
    accentColor: '#CA8A04',
    badgeBg: '#FEF9C3',
    badgeText: '#854D0E',
    borderColor: '#CA8A04',
  },
  {
    id: 'pg_boss_contender',
    name: 'Ink Duelist Seal',
    shortLabel: 'Duelist Seal',
    unlockRequirement: 'Win any Boss Rematch in the Rematch Theater',
    description:
      'Clean ink-stamped contender ribbon earned in fair post-campaign sparring—strictly no rigged machines.',
    accentColor: '#DC2626',
    badgeBg: '#FEE2E2',
    badgeText: '#991B1B',
    borderColor: '#DC2626',
  },
  {
    id: 'pg_six_crowns',
    name: 'True Colours Crown',
    shortLabel: 'Six Crowns',
    unlockRequirement: 'Clear all 6 Boss Rematches (M5, M9, M12, M18, M24 & M30)',
    description:
      'The complete six-clash emblem celebrating every major duel from Act I to Act V.',
    accentColor: '#7E22CE',
    badgeBg: '#F3E8FF',
    badgeText: '#581C87',
    borderColor: '#7E22CE',
  },
] as const;

export const POST_GAME_KEEPSAKE_BY_ID: Record<
  PostGameKeepsakeId,
  PostGameKeepsakeDefinition
> = POST_GAME_KEEPSAKES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<PostGameKeepsakeId, PostGameKeepsakeDefinition>
);

const VALID_KEEPSAKE_ID_SET = new Set<PostGameKeepsakeId>(
  POST_GAME_KEEPSAKES.map((k) => k.id)
);

/**
 * Silver's Oak Lane Waffle Cup Sprint — 6 baseline-accessible checkpoints
 * looping across Silver's Waffle Stand, Green's Car Roof, the School Approach
 * Gantry, and back over the Waffle Stand Awning to Silver's counter!
 */
export const WAFFLE_CUP_SPRINT_COURSE: WaffleCupSprintCourse = {
  id: 'waffle_cup_sprint',
  title: "Silver's Waffle Cup Sprint",
  hostNpcId: 'silver',
  areaId: 'neighbourhood_street',
  startX: 1840,
  startY: 0,
  timeLimitFrames: 36 * 60,
  medalThresholds: {
    goldMs: 14_500,
    silverMs: 22_000,
    bronzeMs: 36_000,
  },
  checkpoints: [
    {
      id: 'waffle_cp_1',
      label: 'East Picnic Launch',
      x: 2140,
      y: -74,
      radius: 70,
    },
    {
      id: 'waffle_cp_2',
      label: "Green's Car Roof",
      x: 2415,
      y: -146,
      radius: 72,
    },
    {
      id: 'waffle_cp_3',
      label: 'Approach Gantry Crest',
      x: 2840,
      y: -210,
      radius: 74,
    },
    {
      id: 'waffle_cp_4',
      label: 'School Bus Turnaround',
      x: 3240,
      y: -70,
      radius: 74,
    },
    {
      id: 'waffle_cp_5',
      label: 'Waffle Stand Awning',
      x: 1840,
      y: -228,
      radius: 76,
    },
    {
      id: 'waffle_cp_6',
      label: "Silver's Finish Counter",
      x: 1840,
      y: -30,
      radius: 78,
    },
  ],
};

/**
 * Checks whether Post-Game "Living Town" & Rematch Theater is unlocked.
 * Unlocked once Mission 30 (The Spectrum Leak) is complete.
 */
export function isPostGameUnlocked(
  storyLike:
    | Pick<StorySaveData, 'act5Completed' | 'completedMissionIds'>
    | { act5Completed?: boolean; completedMissionIds?: readonly StoryMissionId[] }
    | null
    | undefined
): boolean {
  if (!storyLike) return false;
  if (storyLike.act5Completed) return true;
  return Boolean(
    storyLike.completedMissionIds?.includes(POST_GAME_UNLOCK_MISSION_ID)
  );
}

const BOSS_META_BY_MISSION_NUM: Record<
  number,
  { id: PostGameBossId; tagline: string }
> = {
  5: {
    id: 'boss_m5_red',
    tagline: 'Act I Climax · High-speed brawl across Civic Square with zero holding back.',
  },
  9: {
    id: 'boss_m9_black',
    tagline: 'Act II Mid-Boss · Close-quarters sword & Jail-Orb duel in The Arcade.',
  },
  12: {
    id: 'boss_m12_white',
    tagline: 'Act II Finale · Hyper-Flow clash against White’s Prism Fracture Overdrive.',
  },
  18: {
    id: 'boss_m18_white',
    tagline: 'Act III Finale · Full-Spectrum Prism Core showdown before the shard shatters.',
  },
  24: {
    id: 'boss_m24_green',
    tagline: 'Act IV Finale · High-stakes Civic Square showdown against Green at full guard.',
  },
  30: {
    id: 'boss_m30_white',
    tagline: 'Act V Grand Finale · White’s Full-Spectrum Reckoning—pure skill, no machines.',
  },
};

let cachedBossRematches: readonly PostGameBossRematchEntry[] | null = null;

export function getPostGameBossRematches(): readonly PostGameBossRematchEntry[] {
  if (cachedBossRematches) return cachedBossRematches;
  const entries: PostGameBossRematchEntry[] = [];
  for (const mission of ALL_STORY_MISSIONS) {
    const meta = BOSS_META_BY_MISSION_NUM[mission.missionNumber];
    if (!meta) continue;
    const bossStep = mission.steps.find((s) => s.triggersSpar?.isBoss);
    if (!bossStep?.triggersSpar) continue;
    const spec = bossStep.triggersSpar;
    const actInfo = STORY_ACTS.find((a) => a.actNumber === mission.act);
    const opponentName = COLOURITE_CAST[spec.opponentId]?.name ?? spec.opponentId;
    entries.push({
      id: meta.id,
      missionId: mission.id,
      missionNumber: mission.missionNumber,
      act: mission.act,
      actRoman: actInfo?.roman ?? String(mission.act),
      missionTitle: mission.title,
      bossTitle: spec.bossTitle ?? `${opponentName.toUpperCase()} SHOWDOWN`,
      opponentId: spec.opponentId,
      opponentName,
      recommendedHeroId: bossStep.switchLeadToFighterId ?? mission.leadFighterId,
      arenaTheme: spec.arenaTheme,
      tagline: meta.tagline,
      sparSpec: { ...spec },
    });
  }
  cachedBossRematches = entries;
  return entries;
}

export function getPostGameBossById(
  bossId: PostGameBossId
): PostGameBossRematchEntry | null {
  return getPostGameBossRematches().find((b) => b.id === bossId) ?? null;
}

const HIGHLIGHT_MISSION_NUMBERS = new Set<number>([1, 5, 6, 9, 12, 13, 18, 24, 25, 30]);

let cachedCutsceneCatalog: readonly PostGameCutsceneEntry[] | null = null;

/**
 * Builds the Cutscene Theater catalog directly from canonical campaign scenes
 * across Acts I–V (openings, boss showdowns, and act-climax resolutions).
 */
export function getCutsceneTheaterCatalog(): readonly PostGameCutsceneEntry[] {
  if (cachedCutsceneCatalog) return cachedCutsceneCatalog;
  const list: PostGameCutsceneEntry[] = [];
  const seenSceneIds = new Set<string>();

  for (const mission of ALL_STORY_MISSIONS) {
    const actInfo = STORY_ACTS.find((a) => a.actNumber === mission.act);
    const actRoman = actInfo?.roman ?? String(mission.act);
    const isHighlightMission = HIGHLIGHT_MISSION_NUMBERS.has(mission.missionNumber);

    // 1. Mission Opening Scene
    if (mission.openingScene && !seenSceneIds.has(mission.openingScene.id)) {
      seenSceneIds.add(mission.openingScene.id);
      list.push({
        id: `${mission.id}__${mission.openingScene.id}`,
        sceneId: mission.openingScene.id,
        missionId: mission.id,
        missionNumber: mission.missionNumber,
        act: mission.act,
        actRoman,
        missionTitle: mission.title,
        sceneTitle: mission.openingScene.sceneTitle,
        category: 'opening',
        leadFighterId: mission.leadFighterId,
        areaId: mission.startAreaId,
        spawnX: mission.startSpawn.x,
        isHighlight:
          mission.missionNumber === 1 ||
          mission.missionNumber === 13 ||
          mission.missionNumber === 25 ||
          mission.missionNumber === 30,
        scene: mission.openingScene,
      });
    }

    // 2. Boss Showdowns & Act Finales from steps
    for (const step of mission.steps) {
      const isBossStep = Boolean(step.triggersSpar?.isBoss);
      const isActFinaleMission = mission.missionNumber % 6 === 0;
      if (isBossStep && step.scene && !seenSceneIds.has(step.scene.id)) {
        seenSceneIds.add(step.scene.id);
        list.push({
          id: `${mission.id}__${step.scene.id}`,
          sceneId: step.scene.id,
          missionId: mission.id,
          missionNumber: mission.missionNumber,
          act: mission.act,
          actRoman,
          missionTitle: mission.title,
          sceneTitle: step.scene.sceneTitle,
          category: 'showdown',
          leadFighterId: step.switchLeadToFighterId ?? mission.leadFighterId,
          areaId: step.areaId,
          spawnX: step.x,
          isHighlight: true,
          scene: step.scene,
        });
      }
      if (
        (isBossStep || isActFinaleMission) &&
        step.postSparScene &&
        !seenSceneIds.has(step.postSparScene.id)
      ) {
        seenSceneIds.add(step.postSparScene.id);
        list.push({
          id: `${mission.id}__${step.postSparScene.id}`,
          sceneId: step.postSparScene.id,
          missionId: mission.id,
          missionNumber: mission.missionNumber,
          act: mission.act,
          actRoman,
          missionTitle: mission.title,
          sceneTitle: step.postSparScene.sceneTitle,
          category: 'finale',
          leadFighterId: step.switchLeadToFighterId ?? mission.leadFighterId,
          areaId: step.areaId,
          spawnX: step.x,
          isHighlight: isHighlightMission,
          scene: step.postSparScene,
        });
      }
    }
  }

  cachedCutsceneCatalog = list;
  return list;
}

export function findCutsceneTheaterEntry(
  sceneId: string
): PostGameCutsceneEntry | null {
  return getCutsceneTheaterCatalog().find((e) => e.sceneId === sceneId) ?? null;
}

export function createDefaultPostGameSave(): PostGameSaveData {
  return {
    version: 1,
    bossRematchWins: {},
    bossRematchBestDifficulty: {},
    waffleSprintBestMs: null,
    waffleSprintBestByCharMs: {},
    waffleSprintCompletions: 0,
    waffleSprintMedal: null,
    unlockedKeepsakeIds: [],
    equippedBadgeId: null,
    replayedSceneIds: [],
  };
}

function syncDerivedPostGameKeepsakes(
  save: PostGameSaveData,
  campaignCompleted: boolean
): PostGameSaveData {
  const unlocked = new Set<PostGameKeepsakeId>(save.unlockedKeepsakeIds);

  if (campaignCompleted) {
    unlocked.add('pg_spectrum_crest');
  }
  if (save.waffleSprintCompletions > 0 || save.waffleSprintBestMs !== null) {
    unlocked.add('pg_waffle_pin');
  }
  if (
    save.waffleSprintMedal === 'gold' ||
    (save.waffleSprintBestMs !== null &&
      save.waffleSprintBestMs <= WAFFLE_CUP_SPRINT_COURSE.medalThresholds.goldMs)
  ) {
    unlocked.add('pg_golden_iron');
  }
  const beatenBossCount = VALID_BOSS_IDS.filter(
    (id) => (save.bossRematchWins[id] ?? 0) > 0
  ).length;
  if (beatenBossCount >= 1) {
    unlocked.add('pg_boss_contender');
  }
  if (beatenBossCount >= VALID_BOSS_IDS.length) {
    unlocked.add('pg_six_crowns');
  }

  const ordered = POST_GAME_KEEPSAKES.map((k) => k.id).filter((id) =>
    unlocked.has(id)
  );
  const equippedBadgeId =
    save.equippedBadgeId && unlocked.has(save.equippedBadgeId)
      ? save.equippedBadgeId
      : null;

  return {
    ...save,
    unlockedKeepsakeIds: ordered,
    equippedBadgeId,
  };
}

export function sanitizePostGameSaveData(
  raw: Partial<PostGameSaveData> | null | undefined,
  campaignCompleted = false
): PostGameSaveData {
  if (!raw || typeof raw !== 'object') {
    return syncDerivedPostGameKeepsakes(
      createDefaultPostGameSave(),
      campaignCompleted
    );
  }

  const bossRematchWins: Partial<Record<PostGameBossId, number>> = {};
  if (
    raw.bossRematchWins &&
    typeof raw.bossRematchWins === 'object' &&
    !Array.isArray(raw.bossRematchWins)
  ) {
    for (const [key, val] of Object.entries(raw.bossRematchWins)) {
      if (
        VALID_BOSS_ID_SET.has(key as PostGameBossId) &&
        typeof val === 'number' &&
        Number.isFinite(val) &&
        val > 0
      ) {
        bossRematchWins[key as PostGameBossId] = Math.min(999, Math.floor(val));
      }
    }
  }

  const bossRematchBestDifficulty: Partial<Record<PostGameBossId, StoryDifficulty>> = {};
  if (
    raw.bossRematchBestDifficulty &&
    typeof raw.bossRematchBestDifficulty === 'object' &&
    !Array.isArray(raw.bossRematchBestDifficulty)
  ) {
    for (const [key, val] of Object.entries(raw.bossRematchBestDifficulty)) {
      if (
        VALID_BOSS_ID_SET.has(key as PostGameBossId) &&
        (val === 'relaxed' || val === 'standard' || val === 'hard')
      ) {
        bossRematchBestDifficulty[key as PostGameBossId] = val;
      }
    }
  }

  let waffleSprintBestMs =
    typeof raw.waffleSprintBestMs === 'number' &&
    Number.isFinite(raw.waffleSprintBestMs) &&
    raw.waffleSprintBestMs > 0
      ? Math.round(raw.waffleSprintBestMs)
      : null;

  const waffleSprintBestByCharMs: Partial<Record<FighterId, number>> = {};
  if (
    raw.waffleSprintBestByCharMs &&
    typeof raw.waffleSprintBestByCharMs === 'object' &&
    !Array.isArray(raw.waffleSprintBestByCharMs)
  ) {
    for (const [k, v] of Object.entries(raw.waffleSprintBestByCharMs)) {
      if (
        VALID_FIGHTER_IDS.has(k as FighterId) &&
        typeof v === 'number' &&
        Number.isFinite(v) &&
        v > 0
      ) {
        const ms = Math.round(v);
        waffleSprintBestByCharMs[k as FighterId] = ms;
        if (waffleSprintBestMs === null || ms < waffleSprintBestMs) {
          waffleSprintBestMs = ms;
        }
      }
    }
  }

  const waffleSprintCompletions =
    typeof raw.waffleSprintCompletions === 'number' &&
    Number.isFinite(raw.waffleSprintCompletions) &&
    raw.waffleSprintCompletions >= 0
      ? Math.min(9999, Math.floor(raw.waffleSprintCompletions))
      : waffleSprintBestMs !== null
        ? 1
        : 0;

  const derivedMedal =
    waffleSprintBestMs !== null
      ? evaluateActivityMedal(
          waffleSprintBestMs,
          WAFFLE_CUP_SPRINT_COURSE.medalThresholds
        )
      : null;
  const rawMedal: ActivityMedalTier | null =
    raw.waffleSprintMedal === 'bronze' ||
    raw.waffleSprintMedal === 'silver' ||
    raw.waffleSprintMedal === 'gold'
      ? raw.waffleSprintMedal
      : null;
  const waffleSprintMedal = pickHigherMedal(rawMedal, derivedMedal);

  const unlockedKeepsakeIds: PostGameKeepsakeId[] = [];
  if (Array.isArray(raw.unlockedKeepsakeIds)) {
    for (const item of raw.unlockedKeepsakeIds) {
      if (
        typeof item === 'string' &&
        VALID_KEEPSAKE_ID_SET.has(item as PostGameKeepsakeId) &&
        !unlockedKeepsakeIds.includes(item as PostGameKeepsakeId)
      ) {
        unlockedKeepsakeIds.push(item as PostGameKeepsakeId);
      }
    }
  }

  const equippedBadgeId: PostGameKeepsakeId | null =
    typeof raw.equippedBadgeId === 'string' &&
    VALID_KEEPSAKE_ID_SET.has(raw.equippedBadgeId as PostGameKeepsakeId)
      ? (raw.equippedBadgeId as PostGameKeepsakeId)
      : null;

  const replayedSceneIds: string[] = [];
  if (Array.isArray(raw.replayedSceneIds)) {
    for (const id of raw.replayedSceneIds) {
      if (typeof id === 'string' && id.trim().length > 0 && !replayedSceneIds.includes(id)) {
        replayedSceneIds.push(id);
      }
    }
  }

  return syncDerivedPostGameKeepsakes(
    {
      version: 1,
      bossRematchWins,
      bossRematchBestDifficulty,
      waffleSprintBestMs,
      waffleSprintBestByCharMs,
      waffleSprintCompletions,
      waffleSprintMedal,
      unlockedKeepsakeIds,
      equippedBadgeId,
      replayedSceneIds: replayedSceneIds.slice(-64),
    },
    campaignCompleted
  );
}

export function loadPostGameProgress(
  campaignCompleted = false
): PostGameSaveData {
  if (typeof window === 'undefined' || !window.localStorage) {
    return syncDerivedPostGameKeepsakes(
      createDefaultPostGameSave(),
      campaignCompleted
    );
  }
  try {
    const raw = window.localStorage.getItem(POST_GAME_SAVE_KEY);
    if (!raw) {
      return syncDerivedPostGameKeepsakes(
        createDefaultPostGameSave(),
        campaignCompleted
      );
    }
    return sanitizePostGameSaveData(
      JSON.parse(raw) as Partial<PostGameSaveData>,
      campaignCompleted
    );
  } catch {
    return syncDerivedPostGameKeepsakes(
      createDefaultPostGameSave(),
      campaignCompleted
    );
  }
}

export function savePostGameProgress(
  data: PostGameSaveData,
  campaignCompleted = true
): PostGameSaveData {
  const clean = sanitizePostGameSaveData(data, campaignCompleted);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(POST_GAME_SAVE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage quota / privacy mode restrictions
    }
  }
  return clean;
}

export function recordBossRematchVictory(
  current: PostGameSaveData,
  bossId: PostGameBossId,
  difficulty: StoryDifficulty,
  campaignCompleted = true
): { save: PostGameSaveData; newlyUnlockedKeepsakes: PostGameKeepsakeId[] } {
  const prevUnlocked = new Set<PostGameKeepsakeId>(current.unlockedKeepsakeIds);
  const prevWins = current.bossRematchWins[bossId] ?? 0;
  const prevDiff = current.bossRematchBestDifficulty[bossId];
  const bestDiff: StoryDifficulty =
    !prevDiff || DIFFICULTY_RANK[difficulty] > DIFFICULTY_RANK[prevDiff]
      ? difficulty
      : prevDiff;

  const next = syncDerivedPostGameKeepsakes(
    {
      ...current,
      bossRematchWins: {
        ...current.bossRematchWins,
        [bossId]: prevWins + 1,
      },
      bossRematchBestDifficulty: {
        ...current.bossRematchBestDifficulty,
        [bossId]: bestDiff,
      },
    },
    campaignCompleted
  );

  const newlyUnlockedKeepsakes = next.unlockedKeepsakeIds.filter(
    (id) => !prevUnlocked.has(id)
  );
  return { save: next, newlyUnlockedKeepsakes };
}

export function recordWaffleCupSprintCompletion(
  current: PostGameSaveData,
  elapsedMs: number,
  fighterId: FighterId,
  campaignCompleted = true
): {
  save: PostGameSaveData;
  isNewBest: boolean;
  earnedMedal: ActivityMedalTier | null;
  newlyUnlockedKeepsakes: PostGameKeepsakeId[];
} {
  const safeMs = Math.max(100, Math.round(elapsedMs));
  const prevUnlocked = new Set<PostGameKeepsakeId>(current.unlockedKeepsakeIds);
  const isNewBest =
    current.waffleSprintBestMs === null || safeMs < current.waffleSprintBestMs;
  const nextBestMs = isNewBest ? safeMs : current.waffleSprintBestMs;

  const prevCharBest = current.waffleSprintBestByCharMs[fighterId];
  const nextCharBest =
    prevCharBest === undefined || safeMs < prevCharBest ? safeMs : prevCharBest;

  const earnedMedal = evaluateActivityMedal(
    safeMs,
    WAFFLE_CUP_SPRINT_COURSE.medalThresholds
  );
  const nextMedal = pickHigherMedal(current.waffleSprintMedal, earnedMedal);

  const next = syncDerivedPostGameKeepsakes(
    {
      ...current,
      waffleSprintBestMs: nextBestMs,
      waffleSprintBestByCharMs: {
        ...current.waffleSprintBestByCharMs,
        [fighterId]: nextCharBest,
      },
      waffleSprintCompletions: current.waffleSprintCompletions + 1,
      waffleSprintMedal: nextMedal,
    },
    campaignCompleted
  );

  const newlyUnlockedKeepsakes = next.unlockedKeepsakeIds.filter(
    (id) => !prevUnlocked.has(id)
  );
  return { save: next, isNewBest, earnedMedal, newlyUnlockedKeepsakes };
}

export function equipPostGameBadge(
  current: PostGameSaveData,
  badgeId: PostGameKeepsakeId | null
): PostGameSaveData {
  if (badgeId === null) {
    return { ...current, equippedBadgeId: null };
  }
  if (!current.unlockedKeepsakeIds.includes(badgeId)) {
    return current;
  }
  return { ...current, equippedBadgeId: badgeId };
}

export function recordCutsceneReplay(
  current: PostGameSaveData,
  sceneId: string
): PostGameSaveData {
  const clean = sceneId.trim();
  if (!clean || current.replayedSceneIds.includes(clean)) return current;
  return {
    ...current,
    replayedSceneIds: [...current.replayedSceneIds, clean].slice(-64),
  };
}

/**
 * Pure runtime factory & stepper for Silver's Waffle Cup Sprint.
 */
export function createWaffleCupSprintRuntime(): WaffleCupSprintRuntime {
  return {
    status: 'active',
    elapsedFrames: 0,
    remainingFrames: WAFFLE_CUP_SPRINT_COURSE.timeLimitFrames,
    currentCheckpointIndex: 0,
    completedCheckpointIds: [],
    finishedTimeMs: null,
    earnedMedal: null,
    isNewBest: false,
    bannerMessage: "Waffle Cup Sprint! Hit all 6 Oak Lane rings back to Silver's stand!",
    bannerTimerFrames: 180,
  };
}

export function stepWaffleCupSprintRuntime(
  runtime: WaffleCupSprintRuntime,
  playerX: number,
  playerY: number
): {
  runtime: WaffleCupSprintRuntime;
  hitCheckpoint: WaffleSprintCheckpoint | null;
  justCompleted: boolean;
  justFailed: boolean;
} {
  if (runtime.status !== 'active') {
    const nextBanner = Math.max(0, runtime.bannerTimerFrames - 1);
    return {
      runtime: {
        ...runtime,
        bannerTimerFrames: nextBanner,
        bannerMessage: nextBanner > 0 ? runtime.bannerMessage : null,
      },
      hitCheckpoint: null,
      justCompleted: false,
      justFailed: false,
    };
  }

  const nextElapsed = runtime.elapsedFrames + 1;
  const nextRemaining = Math.max(0, runtime.remainingFrames - 1);
  let nextBannerFrames = Math.max(0, runtime.bannerTimerFrames - 1);
  let nextBannerMsg = nextBannerFrames > 0 ? runtime.bannerMessage : null;

  const target =
    WAFFLE_CUP_SPRINT_COURSE.checkpoints[runtime.currentCheckpointIndex];
  let hitCheckpoint: WaffleSprintCheckpoint | null = null;
  let nextIdx = runtime.currentCheckpointIndex;
  let nextCompletedIds = runtime.completedCheckpointIds;

  if (target) {
    const playerCenterY = playerY - 46;
    const dx = playerX - target.x;
    const dy = playerCenterY - target.y;
    if (Math.hypot(dx, dy) <= target.radius) {
      hitCheckpoint = target;
      nextCompletedIds = [...runtime.completedCheckpointIds, target.id];
      nextIdx = runtime.currentCheckpointIndex + 1;
      if (nextIdx >= WAFFLE_CUP_SPRINT_COURSE.checkpoints.length) {
        const finishedTimeMs = Math.max(100, Math.round((nextElapsed / 60) * 1000));
        const earnedMedal = evaluateActivityMedal(
          finishedTimeMs,
          WAFFLE_CUP_SPRINT_COURSE.medalThresholds
        );
        return {
          runtime: {
            status: 'completed',
            elapsedFrames: nextElapsed,
            remainingFrames: nextRemaining,
            currentCheckpointIndex: nextIdx,
            completedCheckpointIds: nextCompletedIds,
            finishedTimeMs,
            earnedMedal,
            isNewBest: false,
            bannerMessage: `Waffle Cup Cleared in ${(finishedTimeMs / 1000).toFixed(1)}s!`,
            bannerTimerFrames: 240,
          },
          hitCheckpoint,
          justCompleted: true,
          justFailed: false,
        };
      }
      const nextTarget = WAFFLE_CUP_SPRINT_COURSE.checkpoints[nextIdx];
      nextBannerMsg = `${nextIdx}/${WAFFLE_CUP_SPRINT_COURSE.checkpoints.length} · Next: ${nextTarget.label}`;
      nextBannerFrames = 135;
    }
  }

  if (nextRemaining <= 0) {
    return {
      runtime: {
        ...runtime,
        status: 'failed',
        elapsedFrames: nextElapsed,
        remainingFrames: 0,
        bannerMessage: "Time's up! Silver's waffles cooled off — swing by to retry!",
        bannerTimerFrames: 210,
      },
      hitCheckpoint,
      justCompleted: false,
      justFailed: true,
    };
  }

  return {
    runtime: {
      ...runtime,
      elapsedFrames: nextElapsed,
      remainingFrames: nextRemaining,
      currentCheckpointIndex: nextIdx,
      completedCheckpointIds: nextCompletedIds,
      bannerMessage: nextBannerMsg,
      bannerTimerFrames: nextBannerFrames,
    },
    hitCheckpoint,
    justCompleted: false,
    justFailed: false,
  };
}

function postLine(
  speakerId: ColouriteNpcId,
  mood: DialogueLine['mood'],
  text: string
): DialogueLine {
  const def = COLOURITE_CAST[speakerId];
  return {
    speakerId,
    speakerName: def.name,
    speakerColor: def.color,
    mood,
    text,
  };
}

/**
 * Post-M30 "Living Town" NPC reactions referencing the finale.
 * Strictly British English and strict canon:
 * - Orange has NO superpowers and is NOT shockproof.
 * - Blue uses he/him pronouns.
 * - M18 Prism Core remains destroyed; Grey remains non-playable.
 */
export function resolvePostGameNpcDialogue(params: {
  npcId: ColouriteNpcId;
  avatarId: FighterId;
  areaId: AreaId;
  variantIndex: number;
  postGameSave?: PostGameSaveData | null;
}): DialogueLine[] | null {
  const { npcId, avatarId, variantIndex, postGameSave } = params;
  // Trigger on first post-M30 chat and every other cycle thereafter so regular banter stays reachable
  if (variantIndex % 2 !== 0) return null;

  const bestMs = postGameSave?.waffleSprintBestMs ?? null;
  const bestLabel = bestMs ? `${(bestMs / 1000).toFixed(1)}s` : null;

  switch (npcId) {
    case 'white':
      return [
        postLine(
          'white',
          'chill',
          'No machines, no Prism Core, no rigged relays—just a proper friendly rematch whenever you fancy one.'
        ),
        postLine(
          'white',
          'smug',
          'Though do kindly iron your shirt first. Standards still matter in Civic Square.'
        ),
      ];

    case 'green':
      return [
        postLine(
          'green',
          'happy',
          "Quiet streets, intact living room, and zero alarms going off. Honestly feels surreal."
        ),
        postLine(
          'green',
          'annoyed',
          "Only catch is Silver tried to sell me a 'Victory Waffle' for £54.99—still claiming it's sixty per cent off!"
        ),
      ];

    case 'silver':
      return [
        postLine(
          'silver',
          'happy',
          bestLabel
            ? `Town hero on Oak Lane!! Your Waffle Cup Sprint record is ${bestLabel}—fancy another lap for the trophy?`
            : "Town hero on Oak Lane!! To celebrate saving Civic Square, I'm hosting the Waffle Cup Sprint right down this street!"
        ),
        postLine(
          'silver',
          'chill',
          "Green still won't pay £54.99 for a victory waffle, even with the 60% mates' discount. Tough crowd!"
        ),
      ];

    case 'teal':
      return [
        postLine(
          'teal',
          'focused',
          'Ahem! Saving the neighbourhood is commendable, naturally—yet the magistrate still keeps a keen eye on paperwork.'
        ),
        postLine(
          'teal',
          'smug',
          'Heroism does NOT waive £300 Rainbow Mart Wotsits fines, nor unauthorised rooftop loitering. Carry on sensibly!'
        ),
      ];

    case 'orange':
      return [
        postLine(
          'orange',
          'happy',
          'WOOHOO! We actually pulled it off! No fancy superpowers on my end—just decent trainers, knees, and pure bounce!'
        ),
        postLine(
          'orange',
          'chill',
          "Still giving every plug socket in town a wide berth, mind. Not shockproof and very happy to stay un-zapped!"
        ),
      ];

    case 'blue':
      return [
        postLine(
          'blue',
          'happy',
          avatarId === 'orange'
            ? 'Brilliant footwork in the finale, Orange—and thank you for keeping the furniture mostly upright.'
            : 'Peace and quiet at last! Even the Kid-Friendly Guidelines came through without a single torn page.'
        ),
        postLine(
          'blue',
          'chill',
          'He—well, I—finally finished updating the house chore rota too, now that nobody is siphoning our power lines.'
        ),
      ];

    case 'black':
      return [
        postLine(
          'black',
          'chill',
          'No sirens, no static storms, no giant glowing gizmos in the square. Almost suspiciously peaceful.'
        ),
        postLine(
          'black',
          'annoyed',
          'Though if someone leaves maple syrup on my sword hilt after that Waffle Cup race, we are sparring immediately.'
        ),
      ];

    case 'red':
      return [
        postLine(
          'red',
          'happy',
          'Oi! Now that the Spectrum Leak mess is sorted, you owe me a proper rematch in the Theater—no shortcuts!'
        ),
        postLine(
          'red',
          'smug',
          'Winner gets first pick at The Arcade, loser buys the £2 Wotsits. Deal?'
        ),
      ];

    case 'turquoise':
      return [
        postLine(
          'turquoise',
          'happy',
          'Zero stray resonance across all forty sectors! And with the Prism Core permanently gone, my lab kettle finally boils normally.'
        ),
        postLine(
          'turquoise',
          'chill',
          'Pop into the Rematch Theater anytime if you want to review our mission logs—pure archival playback, zero voltage spikes!'
        ),
      ];

    case 'grey':
      return [
        postLine(
          'grey',
          'chill',
          'Credit where it is due. You kept your nerve when the lights went out, and the town held.'
        ),
        postLine(
          'grey',
          'neutral',
          "Don't expect me stepping into the ring, though. Watching from the sideline suits me just fine."
        ),
      ];

    default:
      return null;
  }
}

export function getPostGameUnlockSummary(
  storySave: Pick<StorySaveData, 'act5Completed' | 'completedMissionIds'>,
  postGameSave: PostGameSaveData
): {
  unlocked: boolean;
  bossesClearedCount: number;
  totalBosses: number;
  keepsakesUnlockedCount: number;
  totalKeepsakes: number;
  waffleBestMs: number | null;
  waffleMedal: ActivityMedalTier | null;
  equippedBadge: PostGameKeepsakeDefinition | null;
} {
  const unlocked = isPostGameUnlocked(storySave);
  const bosses = getPostGameBossRematches();
  const bossesClearedCount = bosses.filter(
    (b) => (postGameSave.bossRematchWins[b.id] ?? 0) > 0
  ).length;
  const equippedBadge = postGameSave.equippedBadgeId
    ? POST_GAME_KEEPSAKE_BY_ID[postGameSave.equippedBadgeId] ?? null
    : null;
  return {
    unlocked,
    bossesClearedCount,
    totalBosses: bosses.length,
    keepsakesUnlockedCount: postGameSave.unlockedKeepsakeIds.length,
    totalKeepsakes: POST_GAME_KEEPSAKES.length,
    waffleBestMs: postGameSave.waffleSprintBestMs,
    waffleMedal: postGameSave.waffleSprintMedal,
    equippedBadge,
  };
}

/**
 * Helper verifying canonical M30 mission presence for tests/UI.
 */
export function getPostGameFinaleMissionTitle(): string {
  return findStoryMissionById(POST_GAME_UNLOCK_MISSION_ID)?.title ?? 'The Spectrum Leak';
}
