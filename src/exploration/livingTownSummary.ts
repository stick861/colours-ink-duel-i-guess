import { FighterId } from '../engine/types';
import { EXPLORATION_AREAS } from './areas';
import { COLOURITE_CAST } from './colourites';
import {
  DYNAMIC_EVENT_BY_ID,
  resolveActiveDynamicEvents,
} from './dynamicEvents';
import { createDefaultExplorationSave } from './explorationSave';
import {
  computeNpcFamiliarityTier,
  listEarnedMemoriesForNpc,
} from './npcMemories';
import {
  NpcRoutineStyle,
  resolveWorldNpcScheduleMap,
} from './npcSchedules';
import {
  AreaId,
  ColouriteNpcId,
  DynamicEventHudSummary,
  DynamicEventId,
  ExplorationProgressHudSnapshot,
  ExplorationSaveData,
  NpcMemoryFamiliarityTier,
} from './types';
import {
  getPeriodLabel,
  TimeOfDayPeriod,
  WorldTimeSnapshot,
} from './worldTime';

/**
 * Update 2D.5 Phase 5 — Living Town Field Guide Summary (Pure & Decoupled).
 *
 * Builds an optional, pressure-free neighbourhood companion view from live
 * world time, Phase 1 schedules, Phase 3 dynamic happenings, and Phase 4
 * persistent memories.
 *
 * Design guarantees:
 * - Zero completionist pressure: never defines collectibles, percentages, or
 *   mastery requirements for ambient conversations or town events.
 * - Strict discovery masking: never reveals undiscovered area names for
 *   residents or dynamic events.
 * - Zero React/DOM/storage dependencies (100% unit-testable).
 */

export type LivingTownResidentFilter = 'all' | 'familiar' | 'playable';

export interface LivingTownHappeningEntry {
  id: DynamicEventId;
  areaId: AreaId;
  areaName: string;
  title: string;
  subtitle: string;
  hostNpcId: ColouriteNpcId;
  hostName: string;
  hostColor: string;
  accentColor: string;
  participatedToday: boolean;
  isInCurrentArea: boolean;
  canRouteTo: boolean;
}

export interface LivingTownScrapbookEntry {
  id: DynamicEventId;
  title: string;
  subtitle: string;
  areaId: AreaId;
  areaName: string;
  hostName: string;
  hostColor: string;
  accentColor: string;
  periodSummary: string;
}

export interface LivingTownResidentEntry {
  npcId: ColouriteNpcId;
  name: string;
  role: string;
  color: string;
  isPlayable: boolean;
  isActiveAvatar: boolean;
  routineStyle: NpcRoutineStyle | 'playable';
  currentAreaId: AreaId;
  isLocationDiscovered: boolean;
  locationLabel: string;
  activityNote: string;
  isInCurrentArea: boolean;
  canRouteTo: boolean;
  familiarityTier: NpcMemoryFamiliarityTier;
  familiarityLabel: string | null;
  talkCount: number;
  sparCount: number;
  lastSparOutcome: 'win' | 'loss' | null;
  giftedSnackCount: number;
  memoryLabels: string[];
  hasSharedHistory: boolean;
}

export interface LivingTownSummary {
  worldTime: WorldTimeSnapshot;
  activeHappenings: LivingTownHappeningEntry[];
  rememberedHappenings: LivingTownScrapbookEntry[];
  residents: LivingTownResidentEntry[];
  inCurrentAreaResidents: LivingTownResidentEntry[];
  familiarResidentCount: number;
  quietRhythmHint: string;
}

export interface BuildLivingTownSummaryParams {
  explorationProgress: ExplorationProgressHudSnapshot | ExplorationSaveData;
  worldTime: WorldTimeSnapshot;
  activeAreaId: AreaId;
  activeAvatarId: FighterId;
  characterLocations: Record<FighterId, { areaId: AreaId; locationLabel: string }>;
  discoveredAreaIds: ReadonlyArray<AreaId>;
  activeWorldEvents?: ReadonlyArray<DynamicEventHudSummary>;
}

const MAX_DISPLAYED_MEMORY_LABELS = 4;

const PLAYABLE_ORDER: ReadonlyArray<ColouriteNpcId> = [
  'green',
  'blue',
  'black',
  'orange',
  'red',
  'white',
];

function formatFamiliarityLabel(tier: NpcMemoryFamiliarityTier): string | null {
  switch (tier) {
    case 'close':
      return 'Close Friend';
    case 'familiar':
      return 'Familiar';
    case 'acquainted':
      return 'Acquainted';
    case 'new':
    default:
      return null;
  }
}

function formatPeriodsSummary(periods: ReadonlyArray<TimeOfDayPeriod>): string {
  return periods.map((p) => getPeriodLabel(p)).join(' & ');
}

function toMemoryLookupSave(
  progress: ExplorationProgressHudSnapshot | ExplorationSaveData
): ExplorationSaveData {
  const base = createDefaultExplorationSave();
  return {
    ...base,
    visitedExplorationAreaIds: [...progress.visitedExplorationAreaIds],
    activityMedals: { ...progress.activityMedals },
    errandProgress: { ...progress.errandProgress },
    ownedKeepsakeIds: [...progress.ownedKeepsakeIds],
    ownedPlushieIds: [...progress.ownedPlushieIds],
    giftedNpcSnacks: { ...progress.giftedNpcSnacks },
    seenDynamicEventIds: [...(progress.seenDynamicEventIds ?? [])],
    participatedEventDayKeys: [...(progress.participatedEventDayKeys ?? [])],
    npcMemories: { ...(progress.npcMemories ?? {}) },
  };
}

function getQuietRhythmHint(period: TimeOfDayPeriod): string {
  switch (period) {
    case 'morning':
      return 'Quiet morning across your visited spots. Rest on a bench or living-room sofa to drift into the afternoon.';
    case 'afternoon':
      return 'A calm afternoon stretch across your visited spots. Market lanes and hangouts shift again as evening settles in.';
    case 'evening':
      return 'A peaceful evening across your visited spots. Lanterns and twilight clearings glow best after dusk.';
    case 'night':
      return 'Still night hours across your visited spots. Rest until morning when shops and streets wake back up.';
  }
}

export function filterLivingTownResidents(
  residents: ReadonlyArray<LivingTownResidentEntry>,
  filter: LivingTownResidentFilter
): LivingTownResidentEntry[] {
  if (filter === 'playable') {
    return residents.filter((r) => r.isPlayable);
  }
  if (filter === 'familiar') {
    return residents.filter((r) => r.hasSharedHistory);
  }
  return [...residents];
}

export function buildLivingTownSummary(
  params: BuildLivingTownSummaryParams
): LivingTownSummary {
  const {
    explorationProgress,
    worldTime,
    activeAreaId,
    activeAvatarId,
    characterLocations,
    discoveredAreaIds,
  } = params;

  const discoveredSet = new Set<AreaId>([
    ...discoveredAreaIds,
    ...explorationProgress.visitedExplorationAreaIds,
    activeAreaId,
  ]);
  const discoveredList = Array.from(discoveredSet);

  const memorySave = toMemoryLookupSave(explorationProgress);

  // 1. Active Neighbourhood Happenings (strictly masked to discovered areas)
  const resolvedActiveEvents =
    params.activeWorldEvents !== undefined
      ? params.activeWorldEvents.filter((evt) => discoveredSet.has(evt.areaId))
      : resolveActiveDynamicEvents({
          worldDay: worldTime.day,
          worldMinutes: worldTime.minutes,
          discoveredAreaIds: discoveredList,
          participatedEventDayKeys: explorationProgress.participatedEventDayKeys ?? [],
        });

  const activeHappenings: LivingTownHappeningEntry[] = resolvedActiveEvents.map(
    (evt) => {
      const def = DYNAMIC_EVENT_BY_ID[evt.id];
      const areaName = EXPLORATION_AREAS[evt.areaId]?.name ?? evt.subtitle;
      const isInCurrentArea = evt.areaId === activeAreaId;
      return {
        id: evt.id,
        areaId: evt.areaId,
        areaName,
        title: evt.title,
        subtitle: evt.subtitle,
        hostNpcId: evt.hostNpcId,
        hostName: def?.hostName ?? COLOURITE_CAST[evt.hostNpcId]?.name ?? 'Resident',
        hostColor: def?.hostColor ?? COLOURITE_CAST[evt.hostNpcId]?.color ?? '#14151C',
        accentColor: evt.accentColor,
        participatedToday: evt.participatedToday,
        isInCurrentArea,
        canRouteTo: !isInCurrentArea && discoveredSet.has(evt.areaId),
      };
    }
  );

  // 2. Community Scrapbook — strictly experienced events only (never a checklist)
  const seenEventIds = explorationProgress.seenDynamicEventIds ?? [];
  const rememberedHappenings: LivingTownScrapbookEntry[] = [];
  for (const eventId of seenEventIds) {
    const def = DYNAMIC_EVENT_BY_ID[eventId];
    if (!def) continue;
    const areaName = discoveredSet.has(def.areaId)
      ? EXPLORATION_AREAS[def.areaId]?.name ?? def.subtitle
      : def.subtitle;
    rememberedHappenings.push({
      id: def.id,
      title: def.title,
      subtitle: def.subtitle,
      areaId: def.areaId,
      areaName,
      hostName: def.hostName,
      hostColor: def.hostColor,
      accentColor: def.accentColor,
      periodSummary: formatPeriodsSummary(def.periods),
    });
  }

  // 3. Residents Directory (6 playable squad + 17 scheduled residents)
  const scheduleMap = resolveWorldNpcScheduleMap(
    worldTime.minutes,
    worldTime.day,
    discoveredList
  );

  const allNpcIds = Object.keys(COLOURITE_CAST) as ColouriteNpcId[];
  const nonPlayableIds = allNpcIds
    .filter((id) => !COLOURITE_CAST[id].playableFighterId)
    .sort((a, b) => COLOURITE_CAST[a].name.localeCompare(COLOURITE_CAST[b].name));

  const orderedIds: ColouriteNpcId[] = [...PLAYABLE_ORDER, ...nonPlayableIds];

  const residents: LivingTownResidentEntry[] = orderedIds.map((npcId) => {
    const def = COLOURITE_CAST[npcId];
    const isPlayable = Boolean(def.playableFighterId);
    const isActiveAvatar = def.playableFighterId === activeAvatarId;

    let currentAreaId: AreaId = def.areaId;
    let activityNote = 'Hanging out in the neighbourhood';
    let routineStyle: NpcRoutineStyle | 'playable' = 'playable';

    if (isPlayable && def.playableFighterId) {
      const savedLoc = characterLocations[def.playableFighterId];
      if (isActiveAvatar) {
        currentAreaId = activeAreaId;
        activityNote = 'Currently exploring with you';
      } else if (savedLoc) {
        currentAreaId = savedLoc.areaId;
        activityNote = `Hanging out at ${savedLoc.locationLabel}`;
      }
    } else {
      const assignment = scheduleMap[npcId];
      if (assignment) {
        currentAreaId = assignment.areaId;
        activityNote = assignment.activityTag;
        routineStyle = assignment.style;
      } else {
        routineStyle = 'predictable';
        activityNote = `Usually around ${EXPLORATION_AREAS[def.areaId]?.name ?? 'town'}`;
      }
    }

    const isLocationDiscovered =
      isActiveAvatar || discoveredSet.has(currentAreaId);
    const locationLabel = isLocationDiscovered
      ? EXPLORATION_AREAS[currentAreaId]?.name ?? 'Neighbourhood'
      : 'Around Town';

    const maskedActivityNote = isLocationDiscovered
      ? activityNote
      : 'Going about their day in an unvisited part of town';

    const memoryRec = memorySave.npcMemories?.[npcId];
    const talkCount = memoryRec?.talkCount ?? 0;
    const sparCount = memoryRec?.sparCount ?? 0;
    const lastSparOutcome = memoryRec?.lastSparOutcome ?? null;
    const giftedSnackCount = (memorySave.giftedNpcSnacks[npcId] ?? []).length;

    const familiarityTier = computeNpcFamiliarityTier(npcId, memorySave);
    const familiarityLabel = formatFamiliarityLabel(familiarityTier);

    const earnedMemories = listEarnedMemoriesForNpc(npcId, memorySave, activeAreaId);
    const seenLabels = new Set<string>();
    const memoryLabels: string[] = [];
    for (const mem of earnedMemories) {
      if (seenLabels.has(mem.label)) continue;
      seenLabels.add(mem.label);
      memoryLabels.push(mem.label);
      if (memoryLabels.length >= MAX_DISPLAYED_MEMORY_LABELS) break;
    }

    const isInCurrentArea = !isActiveAvatar && currentAreaId === activeAreaId;
    const canRouteTo =
      !isActiveAvatar && isLocationDiscovered && currentAreaId !== activeAreaId;
    const hasSharedHistory =
      talkCount > 0 ||
      sparCount > 0 ||
      giftedSnackCount > 0 ||
      memoryLabels.length > 0;

    return {
      npcId,
      name: def.name,
      role: def.role,
      color: def.color,
      isPlayable,
      isActiveAvatar,
      routineStyle,
      currentAreaId,
      isLocationDiscovered,
      locationLabel,
      activityNote: maskedActivityNote,
      isInCurrentArea,
      canRouteTo,
      familiarityTier,
      familiarityLabel,
      talkCount,
      sparCount,
      lastSparOutcome,
      giftedSnackCount,
      memoryLabels,
      hasSharedHistory,
    };
  });

  const inCurrentAreaResidents = residents.filter((r) => r.isInCurrentArea);
  const familiarResidentCount = residents.filter((r) => r.hasSharedHistory).length;

  return {
    worldTime,
    activeHappenings,
    rememberedHappenings,
    residents,
    inCurrentAreaResidents,
    familiarResidentCount,
    quietRhythmHint: getQuietRhythmHint(worldTime.period),
  };
}
