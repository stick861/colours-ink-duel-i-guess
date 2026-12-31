import { getDefaultStageTypeForArena } from '../../engine/combat';
import { AiDifficulty, FighterId, MatchModifier, StageType } from '../../engine/types';
import { COLOURITE_CAST } from '../colourites';
import {
  sanitizeActiveDestinationLocationId,
  sanitizeDiscoveredAreaIds,
} from '../worldMap';
import {
  AreaId,
  M13HouseStance,
  StoryActNumber,
  StoryActRegistryEntry,
  StoryDifficulty,
  StoryFlagValue,
  StoryMissionDefinition,
  StoryMissionId,
  StoryMissionRegistryEntry,
  StoryRoadmapEntry,
  StorySaveData,
  StorySaveDataInput,
  StorySideMissionId,
  StorySparSpec,
} from '../types';
import { ACT_1_MISSIONS } from './acts/act1';
import { ACT_2_MISSIONS } from './acts/act2';
import { ACT_3_MISSIONS } from './acts/act3';
import { ACT_4_MISSION_REGISTRY_ENTRIES, ACT_4_MISSIONS } from './acts/act4';
import { ACT_5_MISSION_REGISTRY_ENTRIES, ACT_5_MISSIONS } from './acts/act5';
import {
  SECRET_ARCHIVE_LOGO_CLICKS_REQUIRED,
  SPECTRUM_LEAK_SAVE_KEY,
  TOTAL_CAMPAIGN_MISSIONS,
} from './beat';
import { ALL_STORY_SIDE_MISSIONS } from './sideMissions';

function toRegistryEntries(
  missions: StoryMissionDefinition[]
): StoryMissionRegistryEntry[] {
  return missions.map((m) => ({
    id: m.id,
    missionNumber: m.missionNumber,
    act: m.act,
    title: m.title,
    leadFighterId: m.leadFighterId,
    definition: m,
  }));
}

function mergePlayableIntoRegistry(
  seeds: StoryMissionRegistryEntry[],
  playable: StoryMissionDefinition[]
): StoryMissionRegistryEntry[] {
  if (playable.length === 0) return seeds;
  const byId = new Map<StoryMissionId, StoryMissionDefinition>(
    playable.map((m) => [m.id, m])
  );
  return seeds.map((entry) => {
    const def = byId.get(entry.id) ?? entry.definition;
    return def
      ? {
          id: def.id,
          missionNumber: def.missionNumber,
          act: def.act,
          title: def.title,
          leadFighterId: def.leadFighterId,
          definition: def,
        }
      : entry;
  });
}

const ACT_1_REGISTRY_ENTRIES = toRegistryEntries(ACT_1_MISSIONS);
const ACT_2_REGISTRY_ENTRIES = toRegistryEntries(ACT_2_MISSIONS);
const ACT_3_REGISTRY_ENTRIES = toRegistryEntries(ACT_3_MISSIONS);
const ACT_4_REGISTRY_ENTRIES = mergePlayableIntoRegistry(
  ACT_4_MISSION_REGISTRY_ENTRIES,
  ACT_4_MISSIONS
);
const ACT_5_REGISTRY_ENTRIES = mergePlayableIntoRegistry(
  ACT_5_MISSION_REGISTRY_ENTRIES,
  ACT_5_MISSIONS
);

/**
 * Authoritative five-act, 30-mission campaign registry for COLOURS: Ink Duel.
 */
export const STORY_ACTS: readonly StoryActRegistryEntry[] = [
  {
    actNumber: 1,
    roman: 'I',
    title: 'Static on the Line',
    accentColor: '#7E22CE',
    missionRangeLabel: 'Missions 1–6',
    missionIds: ACT_1_REGISTRY_ENTRIES.map((m) => m.id),
    missions: ACT_1_REGISTRY_ENTRIES,
    playableMissions: ACT_1_MISSIONS,
  },
  {
    actNumber: 2,
    roman: 'II',
    title: 'Harmonic Drift',
    accentColor: '#9333EA',
    missionRangeLabel: 'Missions 7–12',
    missionIds: ACT_2_REGISTRY_ENTRIES.map((m) => m.id),
    missions: ACT_2_REGISTRY_ENTRIES,
    playableMissions: ACT_2_MISSIONS,
  },
  {
    actNumber: 3,
    roman: 'III',
    title: 'The Broken Circuit',
    accentColor: '#059669',
    missionRangeLabel: 'Missions 13–18',
    missionIds: ACT_3_REGISTRY_ENTRIES.map((m) => m.id),
    missions: ACT_3_REGISTRY_ENTRIES,
    playableMissions: ACT_3_MISSIONS,
  },
  {
    actNumber: 4,
    roman: 'IV',
    title: 'Dead Air',
    accentColor: '#475569',
    missionRangeLabel: 'Missions 19–24',
    missionIds: ACT_4_REGISTRY_ENTRIES.map((m) => m.id),
    missions: ACT_4_REGISTRY_ENTRIES,
    playableMissions: ACT_4_MISSIONS,
  },
  {
    actNumber: 5,
    roman: 'V',
    title: 'True Colours',
    accentColor: '#D97706',
    missionRangeLabel: 'Missions 25–30',
    missionIds: ACT_5_REGISTRY_ENTRIES.map((m) => m.id),
    missions: ACT_5_REGISTRY_ENTRIES,
    playableMissions: ACT_5_MISSIONS,
  },
];

/** Flat chronological registry of all 30 campaign missions across Acts I–V. */
export const ALL_CAMPAIGN_MISSION_REGISTRY: readonly StoryMissionRegistryEntry[] =
  STORY_ACTS.flatMap((act) => act.missions);

/** All currently playable campaign mission definitions (M1–M18 in Stage 1). */
export const ALL_STORY_MISSIONS: StoryMissionDefinition[] = STORY_ACTS.flatMap(
  (act) => act.playableMissions
);

/** Registered campaign missions whose playable definitions are pending in later stages. */
export const UPCOMING_STORY_ROADMAP: StoryRoadmapEntry[] =
  ALL_CAMPAIGN_MISSION_REGISTRY.filter((entry) => entry.definition === null).map(
    (entry) => {
      const actInfo = STORY_ACTS.find((a) => a.actNumber === entry.act)!;
      return {
        missionNumber: entry.missionNumber,
        act: entry.act,
        title: entry.title,
        leadFighterId: entry.leadFighterId,
        summary: `Act ${actInfo.roman}: ${actInfo.title}`,
      };
    }
  );

export const ACT_3_PART_1_IDS: StoryMissionId[] = [
  'm13_house_meeting_for_real',
  'm14_route_16_blitz',
  'm15_order_in_the_court',
];

export const DEFAULT_STORY_DIFFICULTY: StoryDifficulty = 'relaxed';

export const STORY_DIFFICULTY_OPTIONS: Array<{
  id: StoryDifficulty;
  label: string;
  summary: string;
}> = [
  {
    id: 'relaxed',
    label: 'Relaxed',
    summary: 'Story-first AI with gentler boss HP & damage.',
  },
  {
    id: 'standard',
    label: 'Standard',
    summary: 'Balanced ramp: approachable early duels, tougher Act I climax.',
  },
  {
    id: 'hard',
    label: 'Hard',
    summary: 'Aggressive combat AI and full boss multipliers throughout.',
  },
];

export function getStoryActByNumber(
  actNumber: StoryActNumber
): StoryActRegistryEntry {
  return (
    STORY_ACTS.find((a) => a.actNumber === actNumber) ?? STORY_ACTS[0]
  );
}

export function getStoryMissionRegistryEntry(
  id: StoryMissionId
): StoryMissionRegistryEntry {
  return (
    ALL_CAMPAIGN_MISSION_REGISTRY.find((entry) => entry.id === id) ??
    ALL_CAMPAIGN_MISSION_REGISTRY[0]
  );
}

export function findStoryMissionById(
  id: StoryMissionId
): StoryMissionDefinition | null {
  return ALL_STORY_MISSIONS.find((m) => m.id === id) ?? null;
}

export function getStoryMissionById(
  id: StoryMissionId
): StoryMissionDefinition {
  const found = findStoryMissionById(id);
  return found ?? ACT_1_MISSIONS[0];
}

export function getStoryMissionByNumber(
  missionNumber: number
): StoryMissionDefinition | null {
  return ALL_STORY_MISSIONS.find((m) => m.missionNumber === missionNumber) ?? null;
}

export function getEffectiveStepLeadFighterId(
  mission: StoryMissionDefinition,
  stepIndex: number
): FighterId {
  const step = mission.steps[stepIndex];
  return step?.switchLeadToFighterId ?? mission.leadFighterId;
}

export function getNextUncompletedMissionInAct(
  actNumber: StoryActNumber,
  completedMissionIds: StoryMissionId[]
): StoryMissionDefinition | null {
  const act = getStoryActByNumber(actNumber);
  for (const m of act.playableMissions) {
    if (!completedMissionIds.includes(m.id)) {
      return m;
    }
  }
  return null;
}

export function getNextUncompletedAct1Mission(
  completedMissionIds: StoryMissionId[]
): StoryMissionDefinition | null {
  return getNextUncompletedMissionInAct(1, completedMissionIds);
}

export function getNextUncompletedAct2Mission(
  completedMissionIds: StoryMissionId[]
): StoryMissionDefinition | null {
  return getNextUncompletedMissionInAct(2, completedMissionIds);
}

export function getNextUncompletedAct3Mission(
  completedMissionIds: StoryMissionId[]
): StoryMissionDefinition | null {
  return getNextUncompletedMissionInAct(3, completedMissionIds);
}

/**
 * Computes completed acts strictly from the authoritative STORY_ACTS registry.
 * An act is complete only when all of its registered mission IDs AND all preceding acts are cleared.
 */
export function computeCompletedActNumbers(
  completedMissionIds: readonly StoryMissionId[]
): StoryActNumber[] {
  const completedSet = new Set<StoryMissionId>(completedMissionIds);
  const completedActs: StoryActNumber[] = [];
  for (const act of STORY_ACTS) {
    if (
      act.missionIds.length > 0 &&
      act.missionIds.every((id) => completedSet.has(id))
    ) {
      completedActs.push(act.actNumber);
    } else {
      break;
    }
  }
  return completedActs;
}

/**
 * Strict chronological campaign progression helpers across all 30 registered missions (M1 -> M30).
 */
export function getStoryMissionPrerequisiteEntry(
  missionId: StoryMissionId
): StoryMissionRegistryEntry | null {
  const idx = ALL_CAMPAIGN_MISSION_REGISTRY.findIndex((m) => m.id === missionId);
  if (idx <= 0) return null;
  return ALL_CAMPAIGN_MISSION_REGISTRY[idx - 1];
}

export function getStoryMissionPrerequisite(
  missionId: StoryMissionId
): StoryMissionDefinition | null {
  const prereqEntry = getStoryMissionPrerequisiteEntry(missionId);
  return prereqEntry?.definition ?? null;
}

export function isStoryMissionUnlocked(
  missionId: StoryMissionId,
  completedMissionIds: StoryMissionId[],
  sandboxUnlockAll = false
): boolean {
  if (sandboxUnlockAll) return true;
  if (completedMissionIds.includes(missionId)) return true;
  const prereq = getStoryMissionPrerequisiteEntry(missionId);
  if (!prereq) return true;
  return completedMissionIds.includes(prereq.id);
}

export function getNextUnlockedCampaignMissionEntry(
  completedMissionIds: StoryMissionId[]
): StoryMissionRegistryEntry | null {
  for (const entry of ALL_CAMPAIGN_MISSION_REGISTRY) {
    if (!completedMissionIds.includes(entry.id)) {
      return entry;
    }
  }
  return null;
}

export function getNextUnlockedCampaignMission(
  completedMissionIds: StoryMissionId[]
): StoryMissionDefinition | null {
  const nextEntry = getNextUnlockedCampaignMissionEntry(completedMissionIds);
  return nextEntry?.definition ?? null;
}

export function buildMissionUnlockMap(
  completedMissionIds: StoryMissionId[],
  sandboxUnlockAll = false
): Record<
  StoryMissionId,
  {
    unlocked: boolean;
    unlockedByProgression: boolean;
    completed: boolean;
    prerequisiteMissionNumber: number | null;
    prerequisiteTitle: string | null;
    prerequisiteLabel: string | null;
  }
> {
  const result = {} as Record<
    StoryMissionId,
    {
      unlocked: boolean;
      unlockedByProgression: boolean;
      completed: boolean;
      prerequisiteMissionNumber: number | null;
      prerequisiteTitle: string | null;
      prerequisiteLabel: string | null;
    }
  >;
  for (const entry of ALL_CAMPAIGN_MISSION_REGISTRY) {
    const prereq = getStoryMissionPrerequisiteEntry(entry.id);
    result[entry.id] = {
      unlocked: isStoryMissionUnlocked(entry.id, completedMissionIds, sandboxUnlockAll),
      unlockedByProgression: isStoryMissionUnlocked(entry.id, completedMissionIds, false),
      completed: completedMissionIds.includes(entry.id),
      prerequisiteMissionNumber: prereq ? prereq.missionNumber : null,
      prerequisiteTitle: prereq ? prereq.title : null,
      prerequisiteLabel: prereq
        ? `Complete Mission ${prereq.missionNumber}: ${prereq.title}`
        : null,
    };
  }
  return result;
}

export {
  getEffectiveStoryFlag,
  resolveStoryBeatForState,
  shouldIncludeStoryBeat,
} from './mechanics';
export type { StoryFlagReadableState } from './mechanics';

export interface ResolvedStorySparConfig {
  aiDifficulty: AiDifficulty;
  stageType: StageType;
  matchModifier: MatchModifier;
  bossPhase2Enabled: boolean;
  bossHpMult?: number;
  bossDamageMult?: number;
}

/**
 * Resolves AI difficulty, default stage geometry, match modifier, and boss multipliers for a Story Spar
 * based on the player's selected Story Difficulty (Relaxed / Standard / Hard) and any beat-choice modifier.
 */
export function resolveStorySparConfig(
  spec: StorySparSpec,
  missionNumber: number,
  difficulty: StoryDifficulty,
  modifierOverride?: MatchModifier | null
): ResolvedStorySparConfig {
  const stageType = getDefaultStageTypeForArena(spec.arenaTheme);
  const matchModifier: MatchModifier = modifierOverride ?? spec.matchModifier ?? 'standard';
  const bossPhase2Enabled = Boolean(spec.bossPhase2Enabled ?? spec.isBoss);
  const baseHp = spec.bossHpMult ?? 1;
  const baseDmg = spec.bossDamageMult ?? 1;

  if (difficulty === 'relaxed') {
    return {
      aiDifficulty: 'easy',
      stageType,
      matchModifier,
      bossPhase2Enabled,
      bossHpMult: spec.isBoss ? Number(Math.max(0.85, baseHp * 0.8).toFixed(2)) : undefined,
      bossDamageMult: spec.isBoss ? Number(Math.max(0.78, baseDmg * 0.82).toFixed(2)) : undefined,
    };
  }

  if (difficulty === 'hard') {
    return {
      aiDifficulty: 'aggressive',
      stageType,
      matchModifier,
      bossPhase2Enabled,
      bossHpMult: spec.isBoss ? spec.bossHpMult : undefined,
      bossDamageMult: spec.isBoss ? spec.bossDamageMult : undefined,
    };
  }

  // Standard: gentler AI on Missions 1-3, aggressive on Missions 4+ or Boss Duels
  const aiDifficulty: AiDifficulty =
    spec.isBoss || missionNumber >= 4 ? 'aggressive' : 'easy';
  return {
    aiDifficulty,
    stageType,
    matchModifier,
    bossPhase2Enabled,
    bossHpMult: spec.isBoss ? spec.bossHpMult : undefined,
    bossDamageMult: spec.isBoss ? spec.bossDamageMult : undefined,
  };
}

/**
 * Pure deterministic key generator for the Exploration HUD dialogue typewriter.
 * Depends strictly on primitive identifiers so fresh HUD snapshot objects never reset mid-line typing.
 */
export function buildDialogueTypewriterKey(opts: {
  storySceneId?: string | null;
  storyBeatIndex?: number | null;
  storyChoiceId?: string | null;
  storyChoiceIndex?: number | null;
  encounterId?: string | null;
  encounterStageIndex?: number | null;
  encounterOutcomeChoiceId?: string | null;
  npcId?: string | null;
  npcLineIndex?: number | null;
}): string {
  if (opts.storySceneId) {
    if (opts.storyChoiceId) {
      const idxSuffix =
        opts.storyChoiceIndex && opts.storyChoiceIndex > 0
          ? `:${opts.storyChoiceIndex}`
          : '';
      return `story:${opts.storySceneId}:${opts.storyBeatIndex ?? 0}:choice:${opts.storyChoiceId}${idxSuffix}`;
    }
    return `story:${opts.storySceneId}:${opts.storyBeatIndex ?? 0}`;
  }
  if (opts.encounterId) {
    if (opts.encounterOutcomeChoiceId) {
      return `enc:${opts.encounterId}:out:${opts.encounterOutcomeChoiceId}`;
    }
    if (opts.encounterStageIndex && opts.encounterStageIndex > 0) {
      return `enc:${opts.encounterId}:stage:${opts.encounterStageIndex}`;
    }
    return `enc:${opts.encounterId}:intro`;
  }
  if (opts.npcId) {
    return `npc:${opts.npcId}:${opts.npcLineIndex ?? 0}`;
  }
  return '';
}

function isValidStoryDifficulty(val: unknown): val is StoryDifficulty {
  return val === 'relaxed' || val === 'standard' || val === 'hard';
}

function isValidStoryFlagValue(val: unknown): val is StoryFlagValue {
  return (
    typeof val === 'string' ||
    typeof val === 'boolean' ||
    (typeof val === 'number' && Number.isFinite(val))
  );
}

function isValidM13HouseStance(val: unknown): val is M13HouseStance {
  return (
    val === 'house_united' ||
    val === 'house_strained' ||
    val === 'unrecorded'
  );
}

function sanitizeStoryFlags(raw: unknown): Record<string, StoryFlagValue> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const clean: Record<string, StoryFlagValue> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (
      !k ||
      k === 'isReplayRun' ||
      k === 'transientReplayFlags' ||
      k === 'missionRuntimeFlags' ||
      k === 'completedOptionalObjectiveIds' ||
      k === 'completedOptionalEncounterIds' ||
      k === 'failedOptionalEncounterIds' ||
      k === 'missionFailure'
    ) {
      continue;
    }
    if (isValidStoryFlagValue(v)) {
      clean[k] = v;
    }
  }
  return clean;
}

function sanitizeCanonicalChoiceHistory(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (k && typeof v === 'string' && v.length > 0) {
      clean[k] = v;
    }
  }
  return clean;
}

export function createDefaultStorySave(): StorySaveData {
  return {
    version: 2,
    activeMissionId: 'm1_rent_day_static_shock',
    activeStepIndex: 0,
    startedMissionIds: [],
    completedMissionIds: [],
    completedSideMissionIds: [],
    completedActNumbers: [],
    act1Completed: false,
    act2Completed: false,
    act3Completed: false,
    act4Completed: false,
    act5Completed: false,
    storyDifficulty: DEFAULT_STORY_DIFFICULTY,
    storyFlags: {},
    canonicalChoiceHistory: {},
    totalStorySparsWon: 0,
    lastCompletedMissionId: null,
    discoveredAreaIds: [],
  };
}

/**
 * Lossless v1 -> v2 save sanitizer and migrator.
 * - Preserves all completed missions, side relays, difficulty, statistics, and canonical flags/choices.
 * - Derives act completion cleanly from STORY_ACTS (Acts 1–3 complete on 18/18 saves; Acts 4–5 incomplete).
 * - If M13 is already completed without a recorded stance (e.g. legacy v1 save), sets
 *   `storyFlags.m13_house_stance = 'unrecorded'` instead of inventing `'house_united'`.
 * - For partial saves that have not completed M13, never invents an M13 choice.
 * - Never serializes or retains runtime replay state (`isReplayRun`, `transientReplayFlags`).
 */
export function sanitizeStorySaveData(
  parsed: StorySaveDataInput
): StorySaveData {
  if (!parsed || typeof parsed !== 'object') {
    return createDefaultStorySave();
  }
  const validMissionIds = new Set<StoryMissionId>(
    ALL_CAMPAIGN_MISSION_REGISTRY.map((m) => m.id)
  );
  const validSideIds = new Set<StorySideMissionId>(
    ALL_STORY_SIDE_MISSIONS.map((s) => s.id)
  );

  const completedMissionIds = Array.isArray(parsed.completedMissionIds)
    ? Array.from(
        new Set(
          parsed.completedMissionIds.filter((id): id is StoryMissionId =>
            validMissionIds.has(id as StoryMissionId)
          )
        )
      )
    : [];
  const completedSet = new Set<StoryMissionId>(completedMissionIds);

  // Strict act completion derived cleanly from the authoritative 5-act registry
  const completedActNumbers = computeCompletedActNumbers(completedMissionIds);
  const act1Completed = completedActNumbers.includes(1);
  const act2Completed = completedActNumbers.includes(2);
  const act3Completed = completedActNumbers.includes(3);
  const act4Completed = completedActNumbers.includes(4);
  const act5Completed = completedActNumbers.includes(5);

  // Filter startedMissionIds so unearned future missions can never bypass linear unlocking
  const startedMissionIds = Array.isArray(parsed.startedMissionIds)
    ? Array.from(
        new Set(
          parsed.startedMissionIds.filter(
            (id): id is StoryMissionId =>
              validMissionIds.has(id as StoryMissionId) &&
              isStoryMissionUnlocked(id as StoryMissionId, completedMissionIds, false)
          )
        )
      )
    : [];

  const completedSideMissionIds = Array.isArray(parsed.completedSideMissionIds)
    ? Array.from(
        new Set(
          parsed.completedSideMissionIds.filter((id): id is StorySideMissionId =>
            validSideIds.has(id as StorySideMissionId)
          )
        )
      )
    : [];

  const nextUnlockedPlayable = getNextUnlockedCampaignMission(completedMissionIds);
  let activeMissionId: StoryMissionId | null = null;
  let activeStepIndex = 0;

  const rawActiveId =
    parsed.activeMissionId && validMissionIds.has(parsed.activeMissionId)
      ? parsed.activeMissionId
      : null;
  const rawActivePlayable = rawActiveId ? findStoryMissionById(rawActiveId) : null;

  if (
    rawActiveId &&
    rawActivePlayable &&
    !completedSet.has(rawActiveId) &&
    isStoryMissionUnlocked(rawActiveId, completedMissionIds, false)
  ) {
    // Valid unlocked playable in-progress checkpoint
    activeMissionId = rawActiveId;
    const rawStep =
      typeof parsed.activeStepIndex === 'number' ? parsed.activeStepIndex : 0;
    activeStepIndex = Math.max(
      0,
      Math.min(rawActivePlayable.steps.length - 1, Math.floor(rawStep))
    );
  } else if (!act1Completed) {
    // Fresh save or Act I in progress with missing/invalid/unearned activeMissionId
    activeMissionId = nextUnlockedPlayable?.id ?? null;
    activeStepIndex = 0;
  } else if (rawActiveId && !completedSet.has(rawActiveId)) {
    // Corrupted/unearned future activeMissionId -> sanitize safely to next unlocked playable mission
    activeMissionId = nextUnlockedPlayable?.id ?? null;
    activeStepIndex = 0;
  } else {
    // Completed Act boundary resting in Free Roam (or awaiting upcoming playable act)
    activeMissionId = null;
    activeStepIndex = 0;
  }

  const storyDifficulty: StoryDifficulty = isValidStoryDifficulty(
    parsed.storyDifficulty
  )
    ? parsed.storyDifficulty
    : DEFAULT_STORY_DIFFICULTY;

  const storyFlags = sanitizeStoryFlags(parsed.storyFlags);
  const canonicalChoiceHistory = sanitizeCanonicalChoiceHistory(
    parsed.canonicalChoiceHistory
  );

  // Explicit legacy M13 migration: if M13 was already cleared without a recorded choice,
  // record 'unrecorded' rather than inventing 'house_united'.
  if (completedSet.has('m13_house_meeting_for_real')) {
    if (!isValidM13HouseStance(storyFlags.m13_house_stance)) {
      storyFlags.m13_house_stance = 'unrecorded';
    }
  } else if (
    Object.prototype.hasOwnProperty.call(storyFlags, 'm13_house_stance') &&
    !isValidM13HouseStance(storyFlags.m13_house_stance)
  ) {
    delete storyFlags.m13_house_stance;
  }

  const totalStorySparsWon =
    typeof parsed.totalStorySparsWon === 'number' &&
    Number.isFinite(parsed.totalStorySparsWon) &&
    parsed.totalStorySparsWon >= 0
      ? Math.floor(parsed.totalStorySparsWon)
      : 0;

  const lastCompletedMissionId: StoryMissionId | null =
    parsed.lastCompletedMissionId &&
    validMissionIds.has(parsed.lastCompletedMissionId) &&
    completedSet.has(parsed.lastCompletedMissionId)
      ? parsed.lastCompletedMissionId
      : completedMissionIds.length > 0
        ? completedMissionIds[completedMissionIds.length - 1]
        : null;

  const discoveredAreaIds = sanitizeDiscoveredAreaIds(parsed.discoveredAreaIds);
  const activeDestinationLocationId = sanitizeActiveDestinationLocationId(
    parsed.activeDestinationLocationId,
    discoveredAreaIds
  );

  return {
    version: 2,
    activeMissionId,
    activeStepIndex,
    startedMissionIds,
    completedMissionIds,
    completedSideMissionIds,
    completedActNumbers,
    act1Completed,
    act2Completed,
    act3Completed,
    act4Completed,
    act5Completed,
    storyDifficulty,
    storyFlags,
    canonicalChoiceHistory,
    totalStorySparsWon,
    lastCompletedMissionId,
    discoveredAreaIds,
    ...(activeDestinationLocationId ? { activeDestinationLocationId } : {}),
  };
}

export function loadStoryProgress(): StorySaveData {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createDefaultStorySave();
  }
  try {
    const raw = window.localStorage.getItem(SPECTRUM_LEAK_SAVE_KEY);
    if (!raw) return createDefaultStorySave();
    const parsed = JSON.parse(raw) as StorySaveDataInput;
    return sanitizeStorySaveData(parsed);
  } catch {
    return createDefaultStorySave();
  }
}

/**
 * Persists StorySaveData v2 to localStorage under `colours_spectrum_leak_save_v1`,
 * always stripping any runtime-only replay properties before serialization.
 */
export function saveStoryProgress(data: StorySaveDataInput): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const sanitized = sanitizeStorySaveData(data);
    window.localStorage.setItem(SPECTRUM_LEAK_SAVE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota / privacy mode restrictions
  }
}

export function resetStoryProgress(): StorySaveData {
  const existing = loadStoryProgress();
  const fresh: StorySaveData = {
    ...createDefaultStorySave(),
    storyDifficulty: existing.storyDifficulty,
  };
  saveStoryProgress(fresh);
  return fresh;
}

export interface StoryTitleCardSummary {
  actLabel: string;
  progressLabel: string;
  ctaLabel: string;
  missionTitle: string;
  missionSubtitle: string;
  leadFighterId: FighterId;
  leadFighterName: string;
  completedCount: number;
  totalAct1Count: number;
  totalCampaignCount: number;
  completedActCount: number;
  totalActCount: number;
  sideCompletedCount: number;
  totalSideCount: number;
  completedActNumbers: StoryActNumber[];
  act1Completed: boolean;
  act2Completed: boolean;
  act3Completed: boolean;
  act4Completed: boolean;
  act5Completed: boolean;
  campaignCompleted: boolean;
  missionNumber: number;
}

export function buildStoryTitleCardSummary(
  save: StorySaveData = loadStoryProgress()
): StoryTitleCardSummary {
  const completedActNumbers =
    save.completedActNumbers && save.completedActNumbers.length > 0
      ? save.completedActNumbers
      : computeCompletedActNumbers(save.completedMissionIds);
  const act1Completed =
    Boolean(save.act1Completed) || completedActNumbers.includes(1);
  const act2Completed =
    Boolean(save.act2Completed) || completedActNumbers.includes(2);
  const act3Completed =
    Boolean(save.act3Completed) || completedActNumbers.includes(3);
  const act4Completed =
    Boolean(save.act4Completed) || completedActNumbers.includes(4);
  const act5Completed =
    Boolean(save.act5Completed) || completedActNumbers.includes(5);
  const campaignCompleted = act5Completed;

  const act1 = getStoryActByNumber(1);
  const act3Part1Completed = ACT_3_PART_1_IDS.every((id) =>
    save.completedMissionIds.includes(id)
  );
  const completedCount = save.completedMissionIds.length;
  const totalAct1Count = act1.missionIds.length;
  const sideCompletedCount = save.completedSideMissionIds.length;
  const totalSideCount = ALL_STORY_SIDE_MISSIONS.length;

  const activeMission = save.activeMissionId
    ? findStoryMissionById(save.activeMissionId)
    : null;
  const nextEntry = getNextUnlockedCampaignMissionEntry(save.completedMissionIds);
  const targetEntry = activeMission
    ? getStoryMissionRegistryEntry(activeMission.id)
    : nextEntry ?? ALL_CAMPAIGN_MISSION_REGISTRY[ALL_CAMPAIGN_MISSION_REGISTRY.length - 1];

  const activeActInfo = activeMission
    ? getStoryActByNumber(activeMission.act)
    : null;
  const nextActInfo = nextEntry ? getStoryActByNumber(nextEntry.act) : null;

  const effectiveLeadId = activeMission
    ? getEffectiveStepLeadFighterId(activeMission, save.activeStepIndex)
    : targetEntry.leadFighterId;
  const leadDef = COLOURITE_CAST[effectiveLeadId];
  const hasProgress =
    completedCount > 0 || save.activeStepIndex > 0 || sideCompletedCount > 0;

  let actLabel: string;
  let ctaLabel: string;
  let missionTitle: string;
  let missionSubtitle: string;

  if (activeMission && activeActInfo) {
    actLabel = `ACT ${activeActInfo.roman} · MISSION ${activeMission.missionNumber}/${TOTAL_CAMPAIGN_MISSIONS}`;
    ctaLabel =
      activeMission.act === 1
        ? hasProgress
          ? 'RESUME CAMPAIGN'
          : 'BEGIN ACT I'
        : `RESUME ACT ${activeActInfo.roman}`;
    missionTitle = activeMission.title;
    missionSubtitle = activeMission.subtitle;
  } else if (campaignCompleted) {
    actLabel = `CAMPAIGN COMPLETE · ${TOTAL_CAMPAIGN_MISSIONS}/${TOTAL_CAMPAIGN_MISSIONS} CLEARED`;
    ctaLabel = 'EXPLORE & REPLAY';
    missionTitle = 'The Spectrum Leak — Full Campaign Cleared';
    missionSubtitle = `All ${TOTAL_CAMPAIGN_MISSIONS} missions across Acts I–V cleared! Replay any mission or calibrate all ${totalSideCount} Relays in Free Roam.`;
  } else if (act4Completed && nextActInfo) {
    actLabel = 'ACT IV COMPLETE · ACT V READY';
    ctaLabel = 'EXPLORE & REPLAY';
    missionTitle = `The Spectrum Leak — Act IV Cleared · Act V Ready`;
    missionSubtitle = `Act V: ${nextActInfo.title} (${nextActInfo.missionRangeLabel}) unlocked in Journal alongside Free Roam & ${totalSideCount} Relays.`;
  } else if (act3Completed && nextActInfo) {
    actLabel = 'ACT III COMPLETE · ACT IV READY';
    ctaLabel = 'EXPLORE & REPLAY';
    missionTitle = 'The Spectrum Leak — Act III Cleared · Act IV Ready';
    missionSubtitle = `Act IV: ${nextActInfo.title} (${nextActInfo.missionRangeLabel}) unlocked! Replay Acts I–III or calibrate all ${totalSideCount} Relays in Free Roam.`;
  } else if (act2Completed) {
    actLabel = act3Part1Completed
      ? 'ACT III PART 1 COMPLETE · FINALE READY'
      : 'ACT II COMPLETE · ACT III READY';
    ctaLabel = 'EXPLORE & REPLAY';
    missionTitle = act3Part1Completed
      ? 'The Spectrum Leak — Act III Finale Ready'
      : 'The Spectrum Leak — Act II Cleared · Act III Ready';
    missionSubtitle = act3Part1Completed
      ? `Launch the Act III Finale (Missions 16–18), replay any mission, or calibrate all ${totalSideCount} Relays.`
      : `Launch Act III: ${getStoryActByNumber(3).title} (Missions 13–18), replay Acts I–II, or calibrate all ${totalSideCount} Relays.`;
  } else if (act1Completed) {
    actLabel = 'ACT I COMPLETE · ACT II READY';
    ctaLabel = 'EXPLORE & REPLAY';
    missionTitle = 'The Spectrum Leak — Act I Cleared · Act II Ready';
    missionSubtitle = `Launch Act II: ${getStoryActByNumber(2).title} (Missions 7–12), replay Act I, or calibrate all ${totalSideCount} Stabiliser Relays.`;
  } else {
    actLabel = `ACT I · MISSION ${targetEntry.missionNumber}/${TOTAL_CAMPAIGN_MISSIONS}`;
    ctaLabel = hasProgress ? 'RESUME CAMPAIGN' : 'BEGIN ACT I';
    missionTitle = targetEntry.title;
    missionSubtitle =
      targetEntry.definition?.subtitle ?? `Act I: ${act1.title}`;
  }

  const progressLabel = `${completedCount}/${TOTAL_CAMPAIGN_MISSIONS} · ${completedActNumbers.length}/${STORY_ACTS.length} Acts`;

  return {
    actLabel,
    progressLabel,
    ctaLabel,
    missionTitle,
    missionSubtitle,
    leadFighterId: effectiveLeadId,
    leadFighterName: leadDef.name,
    completedCount,
    totalAct1Count,
    totalCampaignCount: TOTAL_CAMPAIGN_MISSIONS,
    completedActCount: completedActNumbers.length,
    totalActCount: STORY_ACTS.length,
    sideCompletedCount,
    totalSideCount,
    completedActNumbers,
    act1Completed,
    act2Completed,
    act3Completed,
    act4Completed,
    act5Completed,
    campaignCompleted,
    missionNumber: targetEntry.missionNumber,
  };
}

/**
 * Pure helper to determine whether an area currently has an active main story objective
 * or an active story cutscene — used to cleanly suppress transient Random Encounters.
 */
export function isAreaProtectedByStory(
  areaId: AreaId,
  activeMissionId: StoryMissionId | null,
  activeStepIndex: number,
  hasActiveScene: boolean
): boolean {
  if (hasActiveScene) return true;
  if (!activeMissionId) return false;
  const mission = findStoryMissionById(activeMissionId);
  if (!mission) return false;
  const step = mission.steps[activeStepIndex];
  if (!step) return false;
  return step.areaId === areaId;
}

/**
 * Pure helper for the Title Screen Secret Classics Archive hidden trigger logic.
 */
export function advanceSecretArchiveLogoClicks(currentCount: number): {
  nextCount: number;
  shouldOpenArchive: boolean;
} {
  const next = currentCount + 1;
  if (next >= SECRET_ARCHIVE_LOGO_CLICKS_REQUIRED) {
    return { nextCount: 0, shouldOpenArchive: true };
  }
  return { nextCount: next, shouldOpenArchive: false };
}

export function isSecretArchiveShortcutEvent(e: {
  shiftKey: boolean;
  code: string;
  repeat?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
}): boolean {
  return Boolean(
    e.shiftKey &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      e.code === 'KeyA' &&
      !e.repeat
  );
}
