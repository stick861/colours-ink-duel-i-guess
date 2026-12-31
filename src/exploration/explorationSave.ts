import { FighterId } from '../engine/types';
import { isValidArenaWeather } from '../engine/arenaAtmosphere';
import {
  evaluateActivityMedalForId,
  EXPLORATION_ACTIVITIES,
  pickHigherMedal,
} from './activities';
import {
  ALL_FIELD_GUIDE_STAMPS,
  ALL_MONEY_MILESTONES,
  VALID_EXPLORATION_AREA_IDS,
  VALID_FIELD_GUIDE_STAMP_IDS,
  VALID_MONEY_MILESTONE_IDS,
  syncDerivedFieldGuideProgress,
} from './fieldGuide';
import {
  ALL_KEEPSAKES,
  ALL_PLUSHIES,
  ALL_SNACKS,
  CLAW_MACHINE_PRIZE_COST_POUNDS,
  isNpcEligibleForSnack,
  KEEPSAKE_CATALOGUE,
  MAX_SNACK_HOLD_PER_TYPE,
  PLUSHIE_CATALOGUE,
  SNACK_CATALOGUE,
  VALID_KEEPSAKE_IDS,
  VALID_PLUSHIE_IDS,
  VALID_SNACK_IDS,
} from './shops';
import {
  ALL_QUIET_MOMENTS,
  VALID_QUIET_MOMENT_IDS,
} from './quietMoments';
import {
  ActivityMedalTier,
  AreaId,
  ClawMachineMode,
  ColouriteNpcId,
  DynamicEventId,
  ErrandProgressRecord,
  ExplorationActivityId,
  ExplorationSaveData,
  FieldGuideStampId,
  KeepsakeId,
  MoneyMilestoneId,
  NpcMemoryRecord,
  PersistedWayfinderTarget,
  PlushieId,
  QuietMomentId,
  RandomEncounterId,
  SnackId,
  WorldMapLocationId,
} from './types';
import { WORLD_MAP_LOCATION_BY_ID } from './worldMap';
import {
  DEFAULT_WORLD_DAY,
  DEFAULT_WORLD_MINUTES,
  normalizeWorldDay,
  normalizeWorldMinutes,
} from './worldTime';
import {
  AMBIENT_MAX_PERSISTED_PAIR_COOLDOWNS,
  AMBIENT_RECENT_SCRIPTS_LIMIT,
  VALID_AMBIENT_SCRIPT_IDS,
} from './ambientInteractions';
import {
  DYNAMIC_EVENT_BY_ID,
  DYNAMIC_EVENT_MAX_PERSISTED_DAY_KEYS,
  getDynamicEventDayKey,
  VALID_DYNAMIC_EVENT_IDS,
} from './dynamicEvents';
import {
  NPC_MEMORY_MAX_MENTIONED_IDS,
  NPC_MEMORY_MAX_MET_AREAS,
  VALID_COLOURITE_NPC_IDS,
} from './npcMemories';

const VALID_PLAYABLE_FIGHTER_IDS = new Set<FighterId>([
  'green',
  'blue',
  'black',
  'orange',
  'red',
  'white',
]);

const VALID_MEDAL_TIERS = new Set<ActivityMedalTier>(['bronze', 'silver', 'gold']);

export const EXPLORATION_PROGRESS_SAVE_KEY = 'colours_exploration_progress_v1';

const MAX_SAFE_POUNDS = 999_999;

export function createDefaultExplorationSave(): ExplorationSaveData {
  return {
    version: 1,
    pounds: 0,
    lifetimePoundsEarned: 0,
    unlockedMoneyMilestones: [],
    fieldGuideStamps: [],
    visitedExplorationAreaIds: ['greens_living_room'],
    discoveredSecretIds: [],
    completedActivityIds: [],
    activityBestTimesMs: {},
    activityBestTimesByCharMs: {},
    activityMedals: {},
    errandProgress: {},
    completedEncounterIds: [],
    persistedRelayStates: {},
    persistedBrokenSetPieces: {},
    worldFlags: {},
    ownedKeepsakeIds: [],
    ownedPlushieIds: [],
    snackInventory: {},
    giftedNpcSnacks: {},
    seenQuietMomentIds: [],
    activeWayfinderTarget: null,
    worldMinutes: DEFAULT_WORLD_MINUTES,
    worldDay: DEFAULT_WORLD_DAY,
    worldWeather: null,
    ambientRecentScriptIds: [],
    ambientPairLastWorldMinute: {},
    participatedEventDayKeys: [],
    seenDynamicEventIds: [],
    npcMemories: {},
  };
}

function sanitizeStringList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

function sanitizeBooleanMap(raw: unknown): Record<string, boolean> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, boolean> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const trimmed = key.trim();
    if (!trimmed || typeof value !== 'boolean') continue;
    out[trimmed] = value;
  }
  return out;
}

function sanitizeBestTimesMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const trimmed = key.trim();
    if (!trimmed || typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
      continue;
    }
    out[trimmed] = Math.round(value);
  }
  return out;
}

function sanitizeBestTimesByCharMap(
  raw: unknown
): Record<string, Partial<Record<FighterId, number>>> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, Partial<Record<FighterId, number>>> = {};
  for (const [activityKey, charMap] of Object.entries(raw as Record<string, unknown>)) {
    const trimmed = activityKey.trim();
    if (!trimmed || !charMap || typeof charMap !== 'object' || Array.isArray(charMap)) {
      continue;
    }
    const perChar: Partial<Record<FighterId, number>> = {};
    let hasAny = false;
    for (const [charKey, value] of Object.entries(charMap as Record<string, unknown>)) {
      if (
        !VALID_PLAYABLE_FIGHTER_IDS.has(charKey as FighterId) ||
        typeof value !== 'number' ||
        !Number.isFinite(value) ||
        value <= 0
      ) {
        continue;
      }
      perChar[charKey as FighterId] = Math.round(value);
      hasAny = true;
    }
    if (hasAny) {
      out[trimmed] = perChar;
    }
  }
  return out;
}

function sanitizeActivityMedalsMap(
  raw: unknown
): Record<string, ActivityMedalTier> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, ActivityMedalTier> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const trimmed = key.trim();
    if (!trimmed || typeof value !== 'string') continue;
    if (!VALID_MEDAL_TIERS.has(value as ActivityMedalTier)) continue;
    out[trimmed] = value as ActivityMedalTier;
  }
  return out;
}

function sanitizeErrandProgressMap(
  raw: unknown
): Record<string, ErrandProgressRecord> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, ErrandProgressRecord> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const trimmed = key.trim();
    if (!trimmed || !value || typeof value !== 'object' || Array.isArray(value)) {
      continue;
    }
    const candidate = value as Partial<ErrandProgressRecord>;
    const stage =
      typeof candidate.stage === 'number' && Number.isFinite(candidate.stage)
        ? Math.max(0, Math.floor(candidate.stage))
        : 0;
    const completed = Boolean(candidate.completed);
    const flags = sanitizeStringList(candidate.flags);
    out[trimmed] =
      flags.length > 0 ? { stage, completed, flags } : { stage, completed };
  }
  return out;
}

function sanitizeOwnedKeepsakeIds(raw: unknown): KeepsakeId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<KeepsakeId>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    if (VALID_KEEPSAKE_IDS.has(item as KeepsakeId)) {
      seen.add(item as KeepsakeId);
    }
  }
  return ALL_KEEPSAKES.map((k) => k.id).filter((id) => seen.has(id));
}

function sanitizeOwnedPlushieIds(raw: unknown): PlushieId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<PlushieId>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    if (VALID_PLUSHIE_IDS.has(item as PlushieId)) {
      seen.add(item as PlushieId);
    }
  }
  return ALL_PLUSHIES.map((p) => p.id).filter((id) => seen.has(id));
}

function sanitizeSnackInventory(raw: unknown): Partial<Record<SnackId, number>> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Partial<Record<SnackId, number>> = {};
  for (const snack of ALL_SNACKS) {
    const val = (raw as Record<string, unknown>)[snack.id];
    if (typeof val !== 'number' || !Number.isFinite(val)) continue;
    const clamped = Math.max(0, Math.min(snack.maxHeld, Math.floor(val)));
    if (clamped > 0) {
      out[snack.id] = clamped;
    }
  }
  return out;
}

function sanitizeGiftedNpcSnacks(
  raw: unknown
): Partial<Record<ColouriteNpcId, SnackId[]>> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Partial<Record<ColouriteNpcId, SnackId[]>> = {};
  for (const [npcKey, list] of Object.entries(raw as Record<string, unknown>)) {
    const npcId = npcKey.trim() as ColouriteNpcId;
    if (!npcId || !Array.isArray(list)) continue;
    const seen = new Set<SnackId>();
    for (const item of list) {
      if (
        typeof item === 'string' &&
        VALID_SNACK_IDS.has(item as SnackId) &&
        isNpcEligibleForSnack(npcId, item as SnackId)
      ) {
        seen.add(item as SnackId);
      }
    }
    if (seen.size > 0) {
      out[npcId] = ALL_SNACKS.map((s) => s.id).filter((id) => seen.has(id));
    }
  }
  return out;
}

function sanitizeSeenQuietMomentIds(raw: unknown): QuietMomentId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<QuietMomentId>();
  for (const item of raw) {
    if (typeof item === 'string' && VALID_QUIET_MOMENT_IDS.has(item as QuietMomentId)) {
      seen.add(item as QuietMomentId);
    }
  }
  return ALL_QUIET_MOMENTS.map((m) => m.id).filter((id) => seen.has(id));
}

export function sanitizeWayfinderTarget(
  raw: unknown
): PersistedWayfinderTarget | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const candidate = raw as Partial<PersistedWayfinderTarget> & {
    areaId?: unknown;
    locationId?: unknown;
    x?: unknown;
    y?: unknown;
    label?: unknown;
  };
  if (typeof candidate.locationId !== 'string') return null;
  const locationId = candidate.locationId as WorldMapLocationId;
  if (!WORLD_MAP_LOCATION_BY_ID[locationId]) return null;

  if (candidate.kind === 'location') {
    return { kind: 'location', locationId };
  }
  if (candidate.kind === 'area') {
    if (
      typeof candidate.areaId !== 'string' ||
      !VALID_EXPLORATION_AREA_IDS.has(candidate.areaId as AreaId)
    ) {
      return null;
    }
    return {
      kind: 'area',
      locationId,
      areaId: candidate.areaId as AreaId,
    };
  }
  if (candidate.kind === 'point') {
    if (
      typeof candidate.areaId !== 'string' ||
      !VALID_EXPLORATION_AREA_IDS.has(candidate.areaId as AreaId) ||
      typeof candidate.x !== 'number' ||
      !Number.isFinite(candidate.x) ||
      typeof candidate.y !== 'number' ||
      !Number.isFinite(candidate.y) ||
      typeof candidate.label !== 'string' ||
      candidate.label.trim().length === 0
    ) {
      return null;
    }
    return {
      kind: 'point',
      locationId,
      areaId: candidate.areaId as AreaId,
      x: Math.round(candidate.x),
      y: Math.round(candidate.y),
      label: candidate.label.trim().slice(0, 64),
    };
  }
  return null;
}

export function sanitizeExplorationSaveData(
  raw: Partial<ExplorationSaveData> | null | undefined
): ExplorationSaveData {
  if (!raw || typeof raw !== 'object') {
    return createDefaultExplorationSave();
  }

  const rawPounds =
    typeof raw.pounds === 'number' && Number.isFinite(raw.pounds)
      ? Math.max(0, Math.min(MAX_SAFE_POUNDS, Math.floor(raw.pounds)))
      : 0;

  const rawLifetime =
    typeof raw.lifetimePoundsEarned === 'number' &&
    Number.isFinite(raw.lifetimePoundsEarned)
      ? Math.max(0, Math.min(MAX_SAFE_POUNDS, Math.floor(raw.lifetimePoundsEarned)))
      : 0;

  const lifetimePoundsEarned = Math.max(rawPounds, rawLifetime);

  const visitedAreas: AreaId[] = [];
  const visitedSet = new Set<AreaId>();
  const addVisited = (areaId: AreaId) => {
    if (!VALID_EXPLORATION_AREA_IDS.has(areaId) || visitedSet.has(areaId)) return;
    visitedSet.add(areaId);
    visitedAreas.push(areaId);
  };
  addVisited('greens_living_room');
  if (Array.isArray(raw.visitedExplorationAreaIds)) {
    for (const candidate of raw.visitedExplorationAreaIds) {
      if (typeof candidate === 'string') {
        addVisited(candidate as AreaId);
      }
    }
  }

  const fieldGuideStamps: FieldGuideStampId[] = [];
  const stampSet = new Set<FieldGuideStampId>();
  if (Array.isArray(raw.fieldGuideStamps)) {
    for (const candidate of raw.fieldGuideStamps) {
      if (
        typeof candidate === 'string' &&
        VALID_FIELD_GUIDE_STAMP_IDS.has(candidate as FieldGuideStampId) &&
        !stampSet.has(candidate as FieldGuideStampId)
      ) {
        stampSet.add(candidate as FieldGuideStampId);
        fieldGuideStamps.push(candidate as FieldGuideStampId);
      }
    }
  }

  const unlockedMoneyMilestones: MoneyMilestoneId[] = [];
  const milestoneSet = new Set<MoneyMilestoneId>();
  if (Array.isArray(raw.unlockedMoneyMilestones)) {
    for (const candidate of raw.unlockedMoneyMilestones) {
      if (
        typeof candidate === 'string' &&
        VALID_MONEY_MILESTONE_IDS.has(candidate as MoneyMilestoneId) &&
        !milestoneSet.has(candidate as MoneyMilestoneId)
      ) {
        milestoneSet.add(candidate as MoneyMilestoneId);
        unlockedMoneyMilestones.push(candidate as MoneyMilestoneId);
      }
    }
  }

  // Keep stamp and milestone ordering clean while retaining all valid entries
  const orderedMilestones = ALL_MONEY_MILESTONES.map((m) => m.id).filter((id) =>
    milestoneSet.has(id)
  );
  const orderedStamps = ALL_FIELD_GUIDE_STAMPS.map((s) => s.id).filter((id) =>
    stampSet.has(id)
  );

  const sanitizedBestTimes = sanitizeBestTimesMap(raw.activityBestTimesMs);
  const sanitizedBestTimesByChar = sanitizeBestTimesByCharMap(
    raw.activityBestTimesByCharMs
  );
  const sanitizedMedals = sanitizeActivityMedalsMap(raw.activityMedals);

  // Reconcile overall PBs from per-character PBs and retroactively derive medals from PBs
  for (const [activityId, charTimes] of Object.entries(sanitizedBestTimesByChar)) {
    for (const ms of Object.values(charTimes)) {
      if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) continue;
      if (
        sanitizedBestTimes[activityId] === undefined ||
        ms < sanitizedBestTimes[activityId]
      ) {
        sanitizedBestTimes[activityId] = ms;
      }
    }
  }
  for (const [activityId, bestMs] of Object.entries(sanitizedBestTimes)) {
    if (activityId in EXPLORATION_ACTIVITIES) {
      const derived = evaluateActivityMedalForId(
        activityId as ExplorationActivityId,
        bestMs
      );
      const bestMedal = pickHigherMedal(sanitizedMedals[activityId], derived);
      if (bestMedal) {
        sanitizedMedals[activityId] = bestMedal;
      }
    }
  }

  const base: ExplorationSaveData = {
    version: 1,
    pounds: rawPounds,
    lifetimePoundsEarned,
    unlockedMoneyMilestones: orderedMilestones,
    fieldGuideStamps: orderedStamps,
    visitedExplorationAreaIds: visitedAreas,
    discoveredSecretIds: sanitizeStringList(raw.discoveredSecretIds),
    completedActivityIds: sanitizeStringList(raw.completedActivityIds),
    activityBestTimesMs: sanitizedBestTimes,
    activityBestTimesByCharMs: sanitizedBestTimesByChar,
    activityMedals: sanitizedMedals,
    errandProgress: sanitizeErrandProgressMap(raw.errandProgress),
    completedEncounterIds: sanitizeStringList(
      raw.completedEncounterIds
    ) as RandomEncounterId[],
    persistedRelayStates: sanitizeBooleanMap(raw.persistedRelayStates),
    persistedBrokenSetPieces: sanitizeBooleanMap(raw.persistedBrokenSetPieces),
    worldFlags: sanitizeBooleanMap(raw.worldFlags),
    ownedKeepsakeIds: sanitizeOwnedKeepsakeIds(raw.ownedKeepsakeIds),
    ownedPlushieIds: sanitizeOwnedPlushieIds(raw.ownedPlushieIds),
    snackInventory: sanitizeSnackInventory(raw.snackInventory),
    giftedNpcSnacks: sanitizeGiftedNpcSnacks(raw.giftedNpcSnacks),
    seenQuietMomentIds: sanitizeSeenQuietMomentIds(raw.seenQuietMomentIds),
    activeWayfinderTarget: sanitizeWayfinderTarget(raw.activeWayfinderTarget),
    worldMinutes:
      typeof raw.worldMinutes === 'number'
        ? normalizeWorldMinutes(raw.worldMinutes)
        : DEFAULT_WORLD_MINUTES,
    worldDay:
      typeof raw.worldDay === 'number'
        ? normalizeWorldDay(raw.worldDay)
        : DEFAULT_WORLD_DAY,
    worldWeather: isValidArenaWeather(raw.worldWeather) ? raw.worldWeather : null,
    ambientRecentScriptIds: sanitizeAmbientRecentScriptIds(raw.ambientRecentScriptIds),
    ambientPairLastWorldMinute: sanitizeAmbientPairLastWorldMinute(
      raw.ambientPairLastWorldMinute
    ),
    participatedEventDayKeys: sanitizeParticipatedEventDayKeys(
      raw.participatedEventDayKeys
    ),
    seenDynamicEventIds: sanitizeSeenDynamicEventIds(raw.seenDynamicEventIds),
    npcMemories: sanitizeNpcMemories(raw.npcMemories),
  };

  return syncDerivedFieldGuideProgress(base).save;
}

function sanitizeParticipatedEventDayKeys(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const match = /^([a-z0-9_]+)@d([1-9]\d{0,3})$/.exec(item.trim());
    if (!match) continue;
    const eventId = match[1] as DynamicEventId;
    if (!VALID_DYNAMIC_EVENT_IDS.has(eventId)) continue;
    const key = `${eventId}@d${Number(match[2])}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out.length > DYNAMIC_EVENT_MAX_PERSISTED_DAY_KEYS
    ? out.slice(-DYNAMIC_EVENT_MAX_PERSISTED_DAY_KEYS)
    : out;
}

function sanitizeSeenDynamicEventIds(raw: unknown): DynamicEventId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<DynamicEventId>();
  const out: DynamicEventId[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    if (!VALID_DYNAMIC_EVENT_IDS.has(item as DynamicEventId)) continue;
    if (seen.has(item as DynamicEventId)) continue;
    seen.add(item as DynamicEventId);
    out.push(item as DynamicEventId);
  }
  return out;
}

function sanitizeNpcMemories(
  raw: unknown
): Partial<Record<ColouriteNpcId, NpcMemoryRecord>> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Partial<Record<ColouriteNpcId, NpcMemoryRecord>> = {};
  for (const [npcKey, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!VALID_COLOURITE_NPC_IDS.has(npcKey as ColouriteNpcId)) continue;
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    const rec = value as Record<string, unknown>;

    const talkCount =
      typeof rec.talkCount === 'number' && Number.isFinite(rec.talkCount)
        ? Math.max(0, Math.min(9999, Math.floor(rec.talkCount)))
        : 0;
    const lastTalkDay =
      typeof rec.lastTalkDay === 'number' && Number.isFinite(rec.lastTalkDay)
        ? normalizeWorldDay(rec.lastTalkDay)
        : DEFAULT_WORLD_DAY;
    const lastAvatarId =
      typeof rec.lastAvatarId === 'string' &&
      VALID_PLAYABLE_FIGHTER_IDS.has(rec.lastAvatarId as FighterId)
        ? (rec.lastAvatarId as FighterId)
        : undefined;

    const metAreaIds: AreaId[] = [];
    if (Array.isArray(rec.metAreaIds)) {
      const seenAreas = new Set<AreaId>();
      for (const item of rec.metAreaIds) {
        if (typeof item !== 'string') continue;
        if (!VALID_EXPLORATION_AREA_IDS.has(item as AreaId)) continue;
        if (seenAreas.has(item as AreaId)) continue;
        seenAreas.add(item as AreaId);
        metAreaIds.push(item as AreaId);
      }
    }
    const boundedAreas =
      metAreaIds.length > NPC_MEMORY_MAX_MET_AREAS
        ? metAreaIds.slice(-NPC_MEMORY_MAX_MET_AREAS)
        : metAreaIds;

    const mentionedMemoryIds: string[] = [];
    if (Array.isArray(rec.mentionedMemoryIds)) {
      const seenMem = new Set<string>();
      for (const item of rec.mentionedMemoryIds) {
        if (typeof item !== 'string') continue;
        const clean = item.trim();
        if (!/^[a-z0-9_]{3,64}$/.test(clean) || seenMem.has(clean)) continue;
        seenMem.add(clean);
        mentionedMemoryIds.push(clean);
      }
    }
    const boundedMentioned =
      mentionedMemoryIds.length > NPC_MEMORY_MAX_MENTIONED_IDS
        ? mentionedMemoryIds.slice(-NPC_MEMORY_MAX_MENTIONED_IDS)
        : mentionedMemoryIds;

    const sparCount =
      typeof rec.sparCount === 'number' && Number.isFinite(rec.sparCount)
        ? Math.max(0, Math.min(999, Math.floor(rec.sparCount)))
        : undefined;
    const lastSparOutcome =
      rec.lastSparOutcome === 'win' || rec.lastSparOutcome === 'loss'
        ? rec.lastSparOutcome
        : undefined;
    const lastSparDay =
      typeof rec.lastSparDay === 'number' && Number.isFinite(rec.lastSparDay)
        ? normalizeWorldDay(rec.lastSparDay)
        : undefined;
    const lastMemoryCalloutDay =
      typeof rec.lastMemoryCalloutDay === 'number' &&
      Number.isFinite(rec.lastMemoryCalloutDay)
        ? normalizeWorldDay(rec.lastMemoryCalloutDay)
        : undefined;
    const playfulNudgeCount =
      typeof rec.playfulNudgeCount === 'number' &&
      Number.isFinite(rec.playfulNudgeCount) &&
      rec.playfulNudgeCount > 0
        ? Math.max(0, Math.min(99, Math.floor(rec.playfulNudgeCount)))
        : undefined;
    const lastPlayfulNudgeDay =
      typeof rec.lastPlayfulNudgeDay === 'number' &&
      Number.isFinite(rec.lastPlayfulNudgeDay)
        ? normalizeWorldDay(rec.lastPlayfulNudgeDay)
        : undefined;

    if (
      talkCount === 0 &&
      !sparCount &&
      !playfulNudgeCount &&
      boundedMentioned.length === 0
    ) {
      continue;
    }

    out[npcKey as ColouriteNpcId] = {
      talkCount,
      lastTalkDay,
      ...(lastAvatarId ? { lastAvatarId } : {}),
      metAreaIds: boundedAreas,
      mentionedMemoryIds: boundedMentioned,
      ...(lastMemoryCalloutDay !== undefined ? { lastMemoryCalloutDay } : {}),
      ...(sparCount && sparCount > 0 ? { sparCount } : {}),
      ...(lastSparOutcome ? { lastSparOutcome } : {}),
      ...(lastSparDay !== undefined ? { lastSparDay } : {}),
      ...(playfulNudgeCount !== undefined ? { playfulNudgeCount } : {}),
      ...(lastPlayfulNudgeDay !== undefined ? { lastPlayfulNudgeDay } : {}),
    };
  }
  return out;
}

function sanitizeAmbientRecentScriptIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    if (!VALID_AMBIENT_SCRIPT_IDS.has(item)) continue;
    if (seen.has(item)) continue;
    seen.add(item);
    out.push(item);
    if (out.length >= AMBIENT_RECENT_SCRIPTS_LIMIT) break;
  }
  return out;
}

function sanitizeAmbientPairLastWorldMinute(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const entries = Object.entries(raw as Record<string, unknown>)
    .filter(
      ([k, v]) =>
        typeof k === 'string' &&
        k.includes('__') &&
        typeof v === 'number' &&
        Number.isFinite(v) &&
        v >= 0
    )
    .map(([k, v]) => [k, Math.floor(v as number)] as const)
    .sort((a, b) => b[1] - a[1])
    .slice(0, AMBIENT_MAX_PERSISTED_PAIR_COOLDOWNS);
  const out: Record<string, number> = {};
  for (const [k, v] of entries) {
    out[k] = v;
  }
  return out;
}

export function loadExplorationProgress(): ExplorationSaveData {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createDefaultExplorationSave();
  }
  try {
    const raw = window.localStorage.getItem(EXPLORATION_PROGRESS_SAVE_KEY);
    if (!raw) return createDefaultExplorationSave();
    const parsed = JSON.parse(raw) as Partial<ExplorationSaveData>;
    return sanitizeExplorationSaveData(parsed);
  } catch {
    return createDefaultExplorationSave();
  }
}

export function saveExplorationProgress(data: ExplorationSaveData): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      EXPLORATION_PROGRESS_SAVE_KEY,
      JSON.stringify(data)
    );
  } catch {
    // Ignore storage quota / privacy mode restrictions
  }
}

export interface ExplorationMutationResult {
  save: ExplorationSaveData;
  changed: boolean;
  poundsAdded: number;
  newlyEarnedStamps: FieldGuideStampId[];
  newlyEarnedMilestones: MoneyMilestoneId[];
}

export function awardExplorationPounds(
  current: ExplorationSaveData,
  amount: number
): ExplorationMutationResult {
  const safeAdd = Number.isFinite(amount) ? Math.max(0, Math.floor(amount)) : 0;
  if (safeAdd <= 0) {
    return {
      save: current,
      changed: false,
      poundsAdded: 0,
      newlyEarnedStamps: [],
      newlyEarnedMilestones: [],
    };
  }

  const nextPounds = Math.min(MAX_SAFE_POUNDS, current.pounds + safeAdd);
  const nextLifetime = Math.min(
    MAX_SAFE_POUNDS,
    current.lifetimePoundsEarned + safeAdd
  );

  const synced = syncDerivedFieldGuideProgress({
    ...current,
    pounds: nextPounds,
    lifetimePoundsEarned: nextLifetime,
  });

  return {
    save: synced.save,
    changed: true,
    poundsAdded: nextPounds - current.pounds,
    newlyEarnedStamps: synced.newlyEarnedStamps,
    newlyEarnedMilestones: synced.newlyEarnedMilestones,
  };
}

export function grantFieldGuideStamp(
  current: ExplorationSaveData,
  stampId: FieldGuideStampId
): ExplorationMutationResult {
  if (
    !VALID_FIELD_GUIDE_STAMP_IDS.has(stampId) ||
    current.fieldGuideStamps.includes(stampId)
  ) {
    return {
      save: current,
      changed: false,
      poundsAdded: 0,
      newlyEarnedStamps: [],
      newlyEarnedMilestones: [],
    };
  }

  return {
    save: {
      ...current,
      fieldGuideStamps: [...current.fieldGuideStamps, stampId],
    },
    changed: true,
    poundsAdded: 0,
    newlyEarnedStamps: [stampId],
    newlyEarnedMilestones: [],
  };
}

export function recordExplorationAreaVisit(
  current: ExplorationSaveData,
  areaId: AreaId
): ExplorationMutationResult {
  if (
    !VALID_EXPLORATION_AREA_IDS.has(areaId) ||
    current.visitedExplorationAreaIds.includes(areaId)
  ) {
    return {
      save: current,
      changed: false,
      poundsAdded: 0,
      newlyEarnedStamps: [],
      newlyEarnedMilestones: [],
    };
  }

  const synced = syncDerivedFieldGuideProgress({
    ...current,
    visitedExplorationAreaIds: [...current.visitedExplorationAreaIds, areaId],
  });

  return {
    save: synced.save,
    changed: true,
    poundsAdded: 0,
    newlyEarnedStamps: synced.newlyEarnedStamps,
    newlyEarnedMilestones: synced.newlyEarnedMilestones,
  };
}

export function recordPersistedRelayState(
  current: ExplorationSaveData,
  key: string,
  active: boolean
): ExplorationMutationResult {
  const trimmed = key.trim();
  if (!trimmed || current.persistedRelayStates[trimmed] === active) {
    return {
      save: current,
      changed: false,
      poundsAdded: 0,
      newlyEarnedStamps: [],
      newlyEarnedMilestones: [],
    };
  }

  return {
    save: {
      ...current,
      persistedRelayStates: {
        ...current.persistedRelayStates,
        [trimmed]: active,
      },
    },
    changed: true,
    poundsAdded: 0,
    newlyEarnedStamps: [],
    newlyEarnedMilestones: [],
  };
}

export function recordPersistedBrokenSetPiece(
  current: ExplorationSaveData,
  key: string,
  broken = true
): ExplorationMutationResult {
  const trimmed = key.trim();
  if (!trimmed || current.persistedBrokenSetPieces[trimmed] === broken) {
    return {
      save: current,
      changed: false,
      poundsAdded: 0,
      newlyEarnedStamps: [],
      newlyEarnedMilestones: [],
    };
  }

  return {
    save: {
      ...current,
      persistedBrokenSetPieces: {
        ...current.persistedBrokenSetPieces,
        [trimmed]: broken,
      },
    },
    changed: true,
    poundsAdded: 0,
    newlyEarnedStamps: [],
    newlyEarnedMilestones: [],
  };
}

export function recordCompletedExplorationEncounter(
  current: ExplorationSaveData,
  encounterId: RandomEncounterId
): ExplorationMutationResult {
  if (!encounterId || current.completedEncounterIds.includes(encounterId)) {
    return {
      save: current,
      changed: false,
      poundsAdded: 0,
      newlyEarnedStamps: [],
      newlyEarnedMilestones: [],
    };
  }

  const synced = syncDerivedFieldGuideProgress({
    ...current,
    completedEncounterIds: [...current.completedEncounterIds, encounterId],
  });

  return {
    save: synced.save,
    changed: true,
    poundsAdded: 0,
    newlyEarnedStamps: synced.newlyEarnedStamps,
    newlyEarnedMilestones: synced.newlyEarnedMilestones,
  };
}

export function recordExplorationSecretDiscovery(
  current: ExplorationSaveData,
  secretId: string,
  stampId?: FieldGuideStampId,
  options?: { rewardPounds?: number; worldFlag?: string }
): ExplorationMutationResult {
  const trimmed = secretId.trim();
  if (!trimmed) {
    return {
      save: current,
      changed: false,
      poundsAdded: 0,
      newlyEarnedStamps: [],
      newlyEarnedMilestones: [],
    };
  }

  const isFirstDiscovery = !current.discoveredSecretIds.includes(trimmed);
  let next = current;
  let changed = false;
  let poundsAdded = 0;
  const newlyEarnedStamps: FieldGuideStampId[] = [];
  const newlyEarnedMilestones: MoneyMilestoneId[] = [];

  if (isFirstDiscovery) {
    next = {
      ...next,
      discoveredSecretIds: [...next.discoveredSecretIds, trimmed],
    };
    changed = true;
  }

  if (stampId) {
    const stamped = grantFieldGuideStamp(next, stampId);
    if (stamped.changed) {
      next = stamped.save;
      changed = true;
      newlyEarnedStamps.push(...stamped.newlyEarnedStamps);
    }
  }

  if (options?.worldFlag) {
    const flagged = recordExplorationWorldFlag(next, options.worldFlag, true);
    if (flagged.changed) {
      next = flagged.save;
      changed = true;
    }
  }

  // Anti-farming guard: narrative discovery £ bonus is ONLY granted on first discovery.
  if (isFirstDiscovery && options?.rewardPounds && options.rewardPounds > 0) {
    const paid = awardExplorationPounds(next, options.rewardPounds);
    if (paid.changed) {
      next = paid.save;
      changed = true;
      poundsAdded += paid.poundsAdded;
      newlyEarnedStamps.push(...paid.newlyEarnedStamps);
      newlyEarnedMilestones.push(...paid.newlyEarnedMilestones);
    }
  }

  return {
    save: next,
    changed,
    poundsAdded,
    newlyEarnedStamps,
    newlyEarnedMilestones,
  };
}

export function recordExplorationActivityCompletion(
  current: ExplorationSaveData,
  activityId: string,
  options?: {
    bestTimeMs?: number;
    characterId?: FighterId;
    earnedMedal?: ActivityMedalTier | null;
    stampId?: FieldGuideStampId;
  }
): ExplorationMutationResult {
  const trimmed = activityId.trim();
  if (!trimmed) {
    return {
      save: current,
      changed: false,
      poundsAdded: 0,
      newlyEarnedStamps: [],
      newlyEarnedMilestones: [],
    };
  }

  let next = current;
  let changed = false;

  if (!next.completedActivityIds.includes(trimmed)) {
    next = {
      ...next,
      completedActivityIds: [...next.completedActivityIds, trimmed],
    };
    changed = true;
  }

  const candidateTime = options?.bestTimeMs;
  if (
    typeof candidateTime === 'number' &&
    Number.isFinite(candidateTime) &&
    candidateTime > 0
  ) {
    const rounded = Math.round(candidateTime);
    const prevBest = next.activityBestTimesMs[trimmed];
    if (prevBest === undefined || rounded < prevBest) {
      next = {
        ...next,
        activityBestTimesMs: {
          ...next.activityBestTimesMs,
          [trimmed]: rounded,
        },
      };
      changed = true;
    }

    if (
      options?.characterId &&
      VALID_PLAYABLE_FIGHTER_IDS.has(options.characterId)
    ) {
      const charId = options.characterId;
      const existingCharMap = next.activityBestTimesByCharMs[trimmed] ?? {};
      const prevCharBest = existingCharMap[charId];
      if (prevCharBest === undefined || rounded < prevCharBest) {
        next = {
          ...next,
          activityBestTimesByCharMs: {
            ...next.activityBestTimesByCharMs,
            [trimmed]: {
              ...existingCharMap,
              [charId]: rounded,
            },
          },
        };
        changed = true;
      }
    }

    const derivedMedal =
      options?.earnedMedal ??
      (trimmed in EXPLORATION_ACTIVITIES
        ? evaluateActivityMedalForId(trimmed as ExplorationActivityId, rounded)
        : null);
    const prevMedal = next.activityMedals[trimmed];
    const highestMedal = pickHigherMedal(prevMedal, derivedMedal);
    if (highestMedal && highestMedal !== prevMedal) {
      next = {
        ...next,
        activityMedals: {
          ...next.activityMedals,
          [trimmed]: highestMedal,
        },
      };
      changed = true;
    }
  } else if (options?.earnedMedal) {
    const prevMedal = next.activityMedals[trimmed];
    const highestMedal = pickHigherMedal(prevMedal, options.earnedMedal);
    if (highestMedal && highestMedal !== prevMedal) {
      next = {
        ...next,
        activityMedals: {
          ...next.activityMedals,
          [trimmed]: highestMedal,
        },
      };
      changed = true;
    }
  }

  const newlyEarnedStamps: FieldGuideStampId[] = [];
  if (options?.stampId) {
    const stamped = grantFieldGuideStamp(next, options.stampId);
    if (stamped.changed) {
      next = stamped.save;
      changed = true;
      newlyEarnedStamps.push(...stamped.newlyEarnedStamps);
    }
  }

  return {
    save: next,
    changed,
    poundsAdded: 0,
    newlyEarnedStamps,
    newlyEarnedMilestones: [],
  };
}

export function recordExplorationWorldFlag(
  current: ExplorationSaveData,
  flag: string,
  value = true
): ExplorationMutationResult {
  const trimmed = flag.trim();
  if (!trimmed || current.worldFlags[trimmed] === value) {
    return {
      save: current,
      changed: false,
      poundsAdded: 0,
      newlyEarnedStamps: [],
      newlyEarnedMilestones: [],
    };
  }

  return {
    save: {
      ...current,
      worldFlags: {
        ...current.worldFlags,
        [trimmed]: value,
      },
    },
    changed: true,
    poundsAdded: 0,
    newlyEarnedStamps: [],
    newlyEarnedMilestones: [],
  };
}

export function recordExplorationErrandProgress(
  current: ExplorationSaveData,
  errandId: string,
  nextRecord: ErrandProgressRecord,
  options?: {
    completeActivityId?: string;
    stampId?: FieldGuideStampId;
    worldFlag?: string;
    rewardPounds?: number;
  }
): ExplorationMutationResult {
  const trimmed = errandId.trim();
  if (!trimmed) {
    return {
      save: current,
      changed: false,
      poundsAdded: 0,
      newlyEarnedStamps: [],
      newlyEarnedMilestones: [],
    };
  }

  const sanitizedStage = Math.max(0, Math.floor(nextRecord.stage));
  const sanitizedCompleted = Boolean(nextRecord.completed);
  const sanitizedFlags = Array.isArray(nextRecord.flags)
    ? sanitizeStringList(nextRecord.flags)
    : [];
  const normalized: ErrandProgressRecord =
    sanitizedFlags.length > 0
      ? { stage: sanitizedStage, completed: sanitizedCompleted, flags: sanitizedFlags }
      : { stage: sanitizedStage, completed: sanitizedCompleted };

  const prev = current.errandProgress[trimmed];
  const prevFlags = prev?.flags ?? [];
  const sameRecord =
    prev !== undefined &&
    prev.stage === normalized.stage &&
    prev.completed === normalized.completed &&
    prevFlags.length === sanitizedFlags.length &&
    prevFlags.every((f, idx) => f === sanitizedFlags[idx]);

  let next = current;
  let changed = false;
  let poundsAdded = 0;
  const newlyEarnedStamps: FieldGuideStampId[] = [];
  const newlyEarnedMilestones: MoneyMilestoneId[] = [];

  if (!sameRecord) {
    next = {
      ...next,
      errandProgress: {
        ...next.errandProgress,
        [trimmed]: normalized,
      },
    };
    changed = true;
  }

  if (options?.completeActivityId) {
    const actRes = recordExplorationActivityCompletion(
      next,
      options.completeActivityId,
      { stampId: options.stampId }
    );
    if (actRes.changed) {
      next = actRes.save;
      changed = true;
      newlyEarnedStamps.push(...actRes.newlyEarnedStamps);
    }
  } else if (options?.stampId) {
    const stampRes = grantFieldGuideStamp(next, options.stampId);
    if (stampRes.changed) {
      next = stampRes.save;
      changed = true;
      newlyEarnedStamps.push(...stampRes.newlyEarnedStamps);
    }
  }

  if (options?.worldFlag) {
    const flagRes = recordExplorationWorldFlag(next, options.worldFlag, true);
    if (flagRes.changed) {
      next = flagRes.save;
      changed = true;
    }
  }

  if (options?.rewardPounds && options.rewardPounds > 0) {
    const moneyRes = awardExplorationPounds(next, options.rewardPounds);
    if (moneyRes.changed) {
      next = moneyRes.save;
      changed = true;
      poundsAdded += moneyRes.poundsAdded;
      newlyEarnedStamps.push(...moneyRes.newlyEarnedStamps);
      newlyEarnedMilestones.push(...moneyRes.newlyEarnedMilestones);
    }
  }

  return {
    save: next,
    changed,
    poundsAdded,
    newlyEarnedStamps,
    newlyEarnedMilestones,
  };
}

export interface ExplorationPurchaseResult {
  save: ExplorationSaveData;
  changed: boolean;
  poundsSpent: number;
  reason?:
    | 'invalid_item'
    | 'already_owned'
    | 'insufficient_funds'
    | 'max_held'
    | 'practice_mode'
    | 'missed_drop';
}

export function purchaseKeepsake(
  current: ExplorationSaveData,
  keepsakeId: KeepsakeId
): ExplorationPurchaseResult {
  const def = KEEPSAKE_CATALOGUE[keepsakeId];
  if (!def) {
    return { save: current, changed: false, poundsSpent: 0, reason: 'invalid_item' };
  }
  if (current.ownedKeepsakeIds.includes(keepsakeId)) {
    return { save: current, changed: false, poundsSpent: 0, reason: 'already_owned' };
  }
  if (current.pounds < def.pricePounds) {
    return {
      save: current,
      changed: false,
      poundsSpent: 0,
      reason: 'insufficient_funds',
    };
  }
  const nextOwned = ALL_KEEPSAKES.map((k) => k.id).filter(
    (id) => id === keepsakeId || current.ownedKeepsakeIds.includes(id)
  );
  return {
    save: {
      ...current,
      pounds: current.pounds - def.pricePounds,
      ownedKeepsakeIds: nextOwned,
    },
    changed: true,
    poundsSpent: def.pricePounds,
  };
}

export function purchaseSnack(
  current: ExplorationSaveData,
  snackId: SnackId
): ExplorationPurchaseResult {
  const def = SNACK_CATALOGUE[snackId];
  if (!def) {
    return { save: current, changed: false, poundsSpent: 0, reason: 'invalid_item' };
  }
  const held = Math.max(0, Math.floor(current.snackInventory[snackId] ?? 0));
  const cap = def.maxHeld || MAX_SNACK_HOLD_PER_TYPE;
  if (held >= cap) {
    return { save: current, changed: false, poundsSpent: 0, reason: 'max_held' };
  }
  if (current.pounds < def.pricePounds) {
    return {
      save: current,
      changed: false,
      poundsSpent: 0,
      reason: 'insufficient_funds',
    };
  }
  return {
    save: {
      ...current,
      pounds: current.pounds - def.pricePounds,
      snackInventory: {
        ...current.snackInventory,
        [snackId]: held + 1,
      },
    },
    changed: true,
    poundsSpent: def.pricePounds,
  };
}

export function resolveClawMachineAttempt(
  current: ExplorationSaveData,
  attempt: {
    mode: ClawMachineMode;
    plushieId: PlushieId;
    caught: boolean;
  }
): ExplorationPurchaseResult {
  const def = PLUSHIE_CATALOGUE[attempt.plushieId];
  if (!def) {
    return { save: current, changed: false, poundsSpent: 0, reason: 'invalid_item' };
  }
  if (attempt.mode === 'practice') {
    return {
      save: current,
      changed: false,
      poundsSpent: 0,
      reason: 'practice_mode',
    };
  }
  // Missed attempts NEVER charge the player.
  if (!attempt.caught) {
    return {
      save: current,
      changed: false,
      poundsSpent: 0,
      reason: 'missed_drop',
    };
  }
  // Owned plushies cannot be won or charged again in Prize Mode.
  if (current.ownedPlushieIds.includes(attempt.plushieId)) {
    return {
      save: current,
      changed: false,
      poundsSpent: 0,
      reason: 'already_owned',
    };
  }
  if (current.pounds < CLAW_MACHINE_PRIZE_COST_POUNDS) {
    return {
      save: current,
      changed: false,
      poundsSpent: 0,
      reason: 'insufficient_funds',
    };
  }

  const nextPlushies = ALL_PLUSHIES.map((p) => p.id).filter(
    (id) => id === attempt.plushieId || current.ownedPlushieIds.includes(id)
  );
  return {
    save: {
      ...current,
      pounds: current.pounds - CLAW_MACHINE_PRIZE_COST_POUNDS,
      ownedPlushieIds: nextPlushies,
    },
    changed: true,
    poundsSpent: CLAW_MACHINE_PRIZE_COST_POUNDS,
  };
}

export interface ExplorationGiftResult {
  save: ExplorationSaveData;
  changed: boolean;
  reason?: 'invalid_item' | 'not_eligible' | 'already_gifted' | 'not_owned';
}

export function giveSnackGiftToNpc(
  current: ExplorationSaveData,
  npcId: ColouriteNpcId,
  snackId: SnackId
): ExplorationGiftResult {
  const def = SNACK_CATALOGUE[snackId];
  if (!def) {
    return { save: current, changed: false, reason: 'invalid_item' };
  }
  if (!isNpcEligibleForSnack(npcId, snackId)) {
    return { save: current, changed: false, reason: 'not_eligible' };
  }
  const prevGifted = current.giftedNpcSnacks[npcId] ?? [];
  if (prevGifted.includes(snackId)) {
    return { save: current, changed: false, reason: 'already_gifted' };
  }
  const held = Math.max(0, Math.floor(current.snackInventory[snackId] ?? 0));
  if (held <= 0) {
    return { save: current, changed: false, reason: 'not_owned' };
  }

  const nextInventory: Partial<Record<SnackId, number>> = {
    ...current.snackInventory,
  };
  if (held - 1 > 0) {
    nextInventory[snackId] = held - 1;
  } else {
    delete nextInventory[snackId];
  }

  const nextGiftedForNpc = ALL_SNACKS.map((s) => s.id).filter(
    (id) => id === snackId || prevGifted.includes(id)
  );

  return {
    save: {
      ...current,
      snackInventory: nextInventory,
      giftedNpcSnacks: {
        ...current.giftedNpcSnacks,
        [npcId]: nextGiftedForNpc,
      },
    },
    changed: true,
  };
}

export function recordQuietMomentSeen(
  current: ExplorationSaveData,
  momentId: QuietMomentId
): { save: ExplorationSaveData; changed: boolean } {
  if (!VALID_QUIET_MOMENT_IDS.has(momentId)) {
    return { save: current, changed: false };
  }
  if (current.seenQuietMomentIds.includes(momentId)) {
    return { save: current, changed: false };
  }
  const nextSeen = ALL_QUIET_MOMENTS.map((m) => m.id).filter(
    (id) => id === momentId || current.seenQuietMomentIds.includes(id)
  );
  return {
    save: {
      ...current,
      seenQuietMomentIds: nextSeen,
    },
    changed: true,
  };
}

export function setPersistedWayfinderTarget(
  current: ExplorationSaveData,
  target: PersistedWayfinderTarget | null
): { save: ExplorationSaveData; changed: boolean } {
  const sanitized = target ? sanitizeWayfinderTarget(target) : null;
  const prev = current.activeWayfinderTarget ?? null;
  const same = JSON.stringify(prev) === JSON.stringify(sanitized);
  if (same) {
    return { save: current, changed: false };
  }
  return {
    save: {
      ...current,
      activeWayfinderTarget: sanitized,
    },
    changed: true,
  };
}

export function recordDynamicEventParticipation(
  current: ExplorationSaveData,
  eventId: DynamicEventId,
  worldDay: number
): {
  save: ExplorationSaveData;
  changed: boolean;
  alreadyParticipatedToday: boolean;
  poundsAwarded: number;
} {
  const def = DYNAMIC_EVENT_BY_ID[eventId];
  if (!def) {
    return {
      save: current,
      changed: false,
      alreadyParticipatedToday: false,
      poundsAwarded: 0,
    };
  }
  const dayKey = getDynamicEventDayKey(eventId, worldDay);
  const prevKeys = current.participatedEventDayKeys ?? [];
  const prevSeen = current.seenDynamicEventIds ?? [];
  const alreadyParticipatedToday = prevKeys.includes(dayKey);

  if (alreadyParticipatedToday && prevSeen.includes(eventId)) {
    return {
      save: current,
      changed: false,
      alreadyParticipatedToday: true,
      poundsAwarded: 0,
    };
  }

  const nextKeys = alreadyParticipatedToday
    ? prevKeys
    : [dayKey, ...prevKeys.filter((k) => k !== dayKey)].slice(
        0,
        DYNAMIC_EVENT_MAX_PERSISTED_DAY_KEYS
      );
  const nextSeen = prevSeen.includes(eventId)
    ? prevSeen
    : [...prevSeen, eventId];

  const poundsToAdd = alreadyParticipatedToday ? 0 : Math.max(0, def.dailyRewardPounds);
  let nextSave: ExplorationSaveData = {
    ...current,
    participatedEventDayKeys: nextKeys,
    seenDynamicEventIds: nextSeen,
  };
  let poundsAwarded = 0;

  if (poundsToAdd > 0) {
    const awarded = awardExplorationPounds(nextSave, poundsToAdd);
    nextSave = awarded.save;
    poundsAwarded = awarded.poundsAdded;
  }

  return {
    save: nextSave,
    changed: true,
    alreadyParticipatedToday,
    poundsAwarded,
  };
}

/**
 * Update 2D.5 Phase 4: Records an intentional [E] NPC conversation in the
 * isolated ExplorationSaveData memory ledger (talk count, area met, avatar,
 * and optional newly-surfaced memory ID to prevent immediate repetition).
 */
export function recordNpcConversationMemory(
  current: ExplorationSaveData,
  params: {
    npcId: ColouriteNpcId;
    areaId: AreaId;
    avatarId: FighterId;
    worldDay: number;
    mentionedMemoryId?: string | null;
  }
): { save: ExplorationSaveData; changed: boolean } {
  if (!VALID_COLOURITE_NPC_IDS.has(params.npcId)) {
    return { save: current, changed: false };
  }
  const prevMap = current.npcMemories ?? {};
  const prev = prevMap[params.npcId];
  const cleanDay = normalizeWorldDay(params.worldDay);

  const prevAreas = prev?.metAreaIds ?? [];
  const nextAreas = prevAreas.includes(params.areaId)
    ? prevAreas
    : [...prevAreas, params.areaId].slice(-NPC_MEMORY_MAX_MET_AREAS);

  const prevMentioned = prev?.mentionedMemoryIds ?? [];
  let nextMentioned = prevMentioned;
  let lastMemoryCalloutDay = prev?.lastMemoryCalloutDay;
  if (params.mentionedMemoryId && /^[a-z0-9_]{3,64}$/.test(params.mentionedMemoryId)) {
    nextMentioned = [
      ...prevMentioned.filter((id) => id !== params.mentionedMemoryId),
      params.mentionedMemoryId,
    ].slice(-NPC_MEMORY_MAX_MENTIONED_IDS);
    lastMemoryCalloutDay = cleanDay;
  }

  const nextRec: NpcMemoryRecord = {
    ...(prev ?? {}),
    talkCount: Math.min(9999, (prev?.talkCount ?? 0) + 1),
    lastTalkDay: cleanDay,
    lastAvatarId: params.avatarId,
    metAreaIds: nextAreas,
    mentionedMemoryIds: nextMentioned,
    ...(lastMemoryCalloutDay !== undefined ? { lastMemoryCalloutDay } : {}),
  };

  return {
    save: {
      ...current,
      npcMemories: {
        ...prevMap,
        [params.npcId]: nextRec,
      },
    },
    changed: true,
  };
}

/**
 * Update 2D.5 Phase 4: Records the outcome of a Free Roam quick spar against
 * a playable Colourite so they remember the bout on future visits.
 */
export function recordNpcSparMemory(
  current: ExplorationSaveData,
  params: {
    opponentId: FighterId;
    outcome: 'win' | 'loss';
    worldDay: number;
  }
): { save: ExplorationSaveData; changed: boolean } {
  if (!VALID_PLAYABLE_FIGHTER_IDS.has(params.opponentId)) {
    return { save: current, changed: false };
  }
  const prevMap = current.npcMemories ?? {};
  const prev = prevMap[params.opponentId];
  const cleanDay = normalizeWorldDay(params.worldDay);

  const nextRec: NpcMemoryRecord = {
    talkCount: prev?.talkCount ?? 0,
    lastTalkDay: prev?.lastTalkDay ?? cleanDay,
    ...(prev?.lastAvatarId ? { lastAvatarId: prev.lastAvatarId } : {}),
    metAreaIds: prev?.metAreaIds ?? [],
    mentionedMemoryIds: prev?.mentionedMemoryIds ?? [],
    ...(prev?.lastMemoryCalloutDay !== undefined
      ? { lastMemoryCalloutDay: prev.lastMemoryCalloutDay }
      : {}),
    sparCount: Math.min(999, (prev?.sparCount ?? 0) + 1),
    lastSparOutcome: params.outcome,
    lastSparDay: cleanDay,
    ...(prev?.playfulNudgeCount !== undefined
      ? { playfulNudgeCount: prev.playfulNudgeCount }
      : {}),
    ...(prev?.lastPlayfulNudgeDay !== undefined
      ? { lastPlayfulNudgeDay: prev.lastPlayfulNudgeDay }
      : {}),
  };

  return {
    save: {
      ...current,
      npcMemories: {
        ...prevMap,
        [params.opponentId]: nextRec,
      },
    },
    changed: true,
  };
}

/**
 * Update 2D.6: Records a lightweight, non-punitive playful mischief note ONLY
 * when the player escalates physical teasing all the way to Tier 3. Never
 * records minor single bumps and never lowers familiarity.
 */
export function recordNpcPlayfulNudgeMemory(
  current: ExplorationSaveData,
  params: {
    npcId: ColouriteNpcId;
    worldDay: number;
  }
): { save: ExplorationSaveData; changed: boolean } {
  if (!VALID_COLOURITE_NPC_IDS.has(params.npcId)) {
    return { save: current, changed: false };
  }
  const prevMap = current.npcMemories ?? {};
  const prev = prevMap[params.npcId];
  const cleanDay = normalizeWorldDay(params.worldDay);

  // At most one persisted mischief increment per NPC per in-game day
  if (prev?.lastPlayfulNudgeDay === cleanDay && (prev.playfulNudgeCount ?? 0) > 0) {
    return { save: current, changed: false };
  }

  const nextRec: NpcMemoryRecord = {
    talkCount: prev?.talkCount ?? 0,
    lastTalkDay: prev?.lastTalkDay ?? cleanDay,
    ...(prev?.lastAvatarId ? { lastAvatarId: prev.lastAvatarId } : {}),
    metAreaIds: prev?.metAreaIds ?? [],
    mentionedMemoryIds: prev?.mentionedMemoryIds ?? [],
    ...(prev?.lastMemoryCalloutDay !== undefined
      ? { lastMemoryCalloutDay: prev.lastMemoryCalloutDay }
      : {}),
    ...(prev?.sparCount !== undefined ? { sparCount: prev.sparCount } : {}),
    ...(prev?.lastSparOutcome ? { lastSparOutcome: prev.lastSparOutcome } : {}),
    ...(prev?.lastSparDay !== undefined ? { lastSparDay: prev.lastSparDay } : {}),
    playfulNudgeCount: Math.min(99, (prev?.playfulNudgeCount ?? 0) + 1),
    lastPlayfulNudgeDay: cleanDay,
  };

  return {
    save: {
      ...current,
      npcMemories: {
        ...prevMap,
        [params.npcId]: nextRec,
      },
    },
    changed: true,
  };
}


