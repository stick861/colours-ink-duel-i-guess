import { FighterId } from '../engine/types';
import { getExplorationArea } from './areas';
import { sampleAreaFloorY } from './minimapNavigation';
import type { AreaId, ExplorationState, SavedCharacterLocation } from './types';
import { getMapLocationIdForArea, WORLD_MAP_LOCATION_BY_ID } from './worldMap';

// =============================================================================
// UPDATE 2C — PARKED PLAYABLE CHARACTER CROSS-DISTRICT ROAMING
// Lets the 5 non-active playable Core Colourites naturally relocate across
// already-discovered districts as the player explores, while protecting:
//   - Active player avatar (never moved externally)
//   - Authoritative 6-character roster lock (never moves canon NPCs)
//   - Strict discovery masking (never moves into undiscovered areas)
//   - Story continuity, companions, chases, and staged mission actors
// =============================================================================

export const PLAYABLE_ROAMING_FIGHTER_IDS: readonly FighterId[] = [
  'green',
  'blue',
  'black',
  'orange',
  'red',
  'white',
] as const;

export interface PlayableRoamingHangout {
  id: string;
  areaId: AreaId;
  x: number;
  /** Optional platform surface Y; if omitted, snaps cleanly to sampleAreaFloorY */
  y?: number;
  facing: 1 | -1;
  /** Characters who naturally gravitate toward this district spot */
  preferredBy?: readonly FighterId[];
}

export const PLAYABLE_ROAMING_HANGOUTS: readonly PlayableRoamingHangout[] = [
  // Oak Lane & Home
  {
    id: 'hangout_living_room',
    areaId: 'greens_living_room',
    x: 820,
    facing: 1,
    preferredBy: ['green', 'blue', 'orange'],
  },
  {
    id: 'hangout_front_yard',
    areaId: 'greens_front_yard',
    x: 920,
    facing: -1,
    preferredBy: ['green', 'orange'],
  },
  {
    id: 'hangout_oak_lane',
    areaId: 'neighbourhood_street',
    x: 1320,
    facing: 1,
    preferredBy: ['red', 'orange', 'green'],
  },
  // Forest District
  {
    id: 'hangout_forest_edge',
    areaId: 'forest_edge_trail',
    x: 1480,
    facing: 1,
    preferredBy: ['green', 'blue'],
  },
  {
    id: 'hangout_deep_woods',
    areaId: 'forest_deep_woods',
    x: 1620,
    facing: -1,
    preferredBy: ['black', 'blue'],
  },
  {
    id: 'hangout_birch_glade',
    areaId: 'forest_sunlit_glade',
    x: 1520,
    facing: 1,
    preferredBy: ['green', 'orange'],
  },
  // COLOURS High Campus
  {
    id: 'hangout_school_grounds',
    areaId: 'school_grounds',
    x: 1420,
    facing: -1,
    preferredBy: ['blue', 'orange', 'black'],
  },
  // Town Centre & Downtown District
  {
    id: 'hangout_town_centre',
    areaId: 'town_centre',
    x: 1680,
    facing: 1,
    preferredBy: ['green', 'blue', 'red'],
  },
  {
    id: 'hangout_arcade',
    areaId: 'the_arcade',
    x: 920,
    facing: -1,
    preferredBy: ['orange', 'blue', 'black'],
  },
  {
    id: 'hangout_shopping_west',
    areaId: 'downtown_shopping_centre',
    x: 1560,
    facing: 1,
    preferredBy: ['green', 'blue'],
  },
  {
    id: 'hangout_shopping_east',
    areaId: 'downtown_shopping_centre',
    x: 2740,
    facing: -1,
    preferredBy: ['white', 'orange'],
  },
  {
    id: 'hangout_civic_terrace',
    areaId: 'downtown_civic_boulevard',
    x: 2120,
    y: -60,
    facing: -1,
    preferredBy: ['blue', 'white'],
  },
  {
    id: 'hangout_civic_east',
    areaId: 'downtown_civic_boulevard',
    x: 3320,
    facing: -1,
    preferredBy: ['red', 'green'],
  },
  {
    id: 'hangout_market_arcade',
    areaId: 'downtown_market_lane',
    x: 1380,
    facing: 1,
    preferredBy: ['orange', 'green', 'blue'],
  },
  {
    id: 'hangout_market_lanterns',
    areaId: 'downtown_market_lane',
    x: 2220,
    y: -48,
    facing: -1,
    preferredBy: ['red', 'black', 'white'],
  },
  {
    id: 'hangout_rooftops_skylight',
    areaId: 'downtown_rooftops',
    x: 1520,
    y: -72,
    facing: 1,
    preferredBy: ['orange', 'red', 'black'],
  },
  {
    id: 'hangout_rooftops_water_tower',
    areaId: 'downtown_rooftops',
    x: 2510,
    y: -332,
    facing: -1,
    preferredBy: ['black', 'white', 'green'],
  },
  {
    id: 'hangout_police_station',
    areaId: 'downtown_police_station',
    x: 1080,
    facing: -1,
    preferredBy: ['green', 'blue', 'black'],
  },
  {
    id: 'hangout_hospital_grounds',
    areaId: 'downtown_hospital_grounds',
    x: 1120,
    facing: 1,
    preferredBy: ['blue', 'green', 'orange'],
  },
  // Sandy Outskirts
  {
    id: 'hangout_sandy_desert',
    areaId: 'sandy_desert',
    x: 1480,
    facing: -1,
    preferredBy: ['red', 'white', 'black'],
  },
  // Update 2D.3 Phase 1 — Quiet-District Roaming Hangouts
  {
    id: 'hangout_back_garden',
    areaId: 'greens_back_garden',
    x: 760,
    facing: 1,
    preferredBy: ['green', 'orange', 'blue'],
  },
  {
    id: 'hangout_upstairs_landing',
    areaId: 'greens_house_upstairs',
    x: 1490,
    facing: -1,
    preferredBy: ['green', 'black', 'orange'],
  },
  {
    id: 'hangout_third_floor',
    areaId: 'greens_house_third_floor',
    x: 1990,
    facing: -1,
    preferredBy: ['blue', 'white', 'black'],
  },
  {
    id: 'hangout_school_hallway',
    areaId: 'school_hallway',
    x: 1010,
    facing: 1,
    preferredBy: ['green', 'blue', 'white'],
  },
  {
    id: 'hangout_school_courtyard',
    areaId: 'school_grounds',
    x: 2050,
    facing: 1,
    preferredBy: ['orange', 'red', 'green'],
  },
  {
    id: 'hangout_forest_creek',
    areaId: 'forest_creek_crossing',
    x: 420,
    facing: 1,
    preferredBy: ['green', 'blue', 'orange'],
  },
  {
    id: 'hangout_pine_ridge',
    areaId: 'forest_pine_ridge',
    x: 2050,
    y: -384,
    facing: 1,
    preferredBy: ['red', 'white', 'black'],
  },
  {
    id: 'hangout_rainbow_mart',
    areaId: 'rainbow_mart',
    x: 1185,
    facing: -1,
    preferredBy: ['black', 'orange', 'blue'],
  },
  {
    id: 'hangout_town_hall',
    areaId: 'town_hall',
    x: 820,
    facing: 1,
    preferredBy: ['white', 'green', 'red'],
  },
];

const DOWNTOWN_ROAMING_AREAS: ReadonlySet<AreaId> = new Set<AreaId>([
  'town_centre',
  'downtown_shopping_centre',
  'downtown_civic_boulevard',
  'downtown_police_station',
  'downtown_hospital_grounds',
  'downtown_hospital_reception',
  'downtown_market_lane',
  'downtown_rooftops',
]);

export interface RelocateParkedResult {
  movedCharacterIds: FighterId[];
}

function nextDeterministicFloat(seed: number): { value: number; nextSeed: number } {
  const nextSeed = (Math.imul(seed | 0, 1664525) + 1013904223) >>> 0;
  return {
    value: nextSeed / 0x100000000,
    nextSeed,
  };
}

function resolveHangoutLocation(hangout: PlayableRoamingHangout): SavedCharacterLocation {
  const area = getExplorationArea(hangout.areaId);
  const clampedX = Math.max(
    area.wallThickness + 64,
    Math.min(area.worldWidth - area.wallThickness - 64, hangout.x)
  );
  const floorY = sampleAreaFloorY(area, clampedX);
  const resolvedY =
    typeof hangout.y === 'number' && hangout.y <= floorY ? hangout.y : floorY;
  return {
    areaId: hangout.areaId,
    x: clampedX,
    y: resolvedY,
    facing: hangout.facing,
  };
}

/**
 * Relocates 1–2 parked non-active playable characters across already-discovered
 * districts on area transitions. Keeps `state.characterLocations` in sync with
 * both the Character Switcher and physical room spawns (`spawnNpcsForArea`).
 *
 * Strictly skips:
 *   - The active player avatar
 *   - Any character currently tracked in `state.characterContinuity`
 *   - Any active story scene, chase, or protected actor IDs
 *   - Undiscovered areas (zero discovery leakage)
 */
export function relocateParkedPlayableCharacters(
  state: ExplorationState,
  options?: {
    rng?: () => number;
    maxRelocations?: number;
    protectedCharacterIds?: ReadonlySet<FighterId>;
  }
): RelocateParkedResult {
  // Never shuffle cast mid-scene or mid-chase
  if (state.story.activeScene || state.story.activeChase) {
    return { movedCharacterIds: [] };
  }

  const discoveredSet = new Set<AreaId>(state.discoveredAreaIds);
  discoveredSet.add(state.areaId);

  const eligibleHangouts = PLAYABLE_ROAMING_HANGOUTS.filter((h) =>
    discoveredSet.has(h.areaId)
  );
  const uniqueDiscoveredHangoutAreas = new Set(eligibleHangouts.map((h) => h.areaId));
  if (uniqueDiscoveredHangoutAreas.size < 2) {
    return { movedCharacterIds: [] };
  }

  const activeId = state.player.avatarId;
  const protectedIds = options?.protectedCharacterIds;

  // Candidates strictly from the 6 playable characters
  const candidates = PLAYABLE_ROAMING_FIGHTER_IDS.filter((id) => {
    if (id === activeId) return false;
    if (protectedIds?.has(id)) return false;
    if (state.characterContinuity[id]) return false;
    return true;
  });

  if (candidates.length === 0) {
    return { movedCharacterIds: [] };
  }

  let seed =
    (state.encounterRngSeed ^
      Math.imul(state.interactionCount + 17, 2654435761) ^
      state.areaId.length * 9973) >>>
    0;

  const drawFloat = (): number => {
    if (options?.rng) {
      return Math.max(0, Math.min(0.999999, options.rng()));
    }
    const step = nextDeterministicFloat(seed);
    seed = step.nextSeed;
    return step.value;
  };

  const maxMoves = Math.max(
    1,
    Math.min(options?.maxRelocations ?? 2, candidates.length)
  );
  const movedCharacterIds: FighterId[] = [];

  // Track occupied (areaId, x) slots so two parked characters never stack on top of each other
  const occupiedSlots: Array<{ areaId: AreaId; x: number }> = PLAYABLE_ROAMING_FIGHTER_IDS.map(
    (id) => {
      const loc = state.characterLocations[id];
      return { areaId: loc.areaId, x: loc.x };
    }
  );

  const isSlotClear = (areaId: AreaId, x: number): boolean =>
    !occupiedSlots.some((slot) => slot.areaId === areaId && Math.abs(slot.x - x) < 96);

  const shuffledCandidates = [...candidates];
  for (let i = shuffledCandidates.length - 1; i > 0; i -= 1) {
    const j = Math.floor(drawFloat() * (i + 1));
    const tmp = shuffledCandidates[i];
    shuffledCandidates[i] = shuffledCandidates[j];
    shuffledCandidates[j] = tmp;
  }

  // When entering a Downtown district area, bias the first relocation toward a discovered
  // Downtown spot (especially if no parked playable character is currently in that area)
  const enteringDowntown = DOWNTOWN_ROAMING_AREAS.has(state.areaId);
  const hasParkedInCurrentArea = candidates.some(
    (id) => state.characterLocations[id]?.areaId === state.areaId
  );

  for (const fighterId of shuffledCandidates) {
    if (movedCharacterIds.length >= maxMoves) break;
    const currentLoc = state.characterLocations[fighterId];
    const currentDistrict =
      WORLD_MAP_LOCATION_BY_ID[getMapLocationIdForArea(currentLoc.areaId)]?.districtId;

    // Filter to distinct areas (preferring cross-district movement when available)
    const openHangouts = eligibleHangouts.filter(
      (h) => h.areaId !== currentLoc.areaId && isSlotClear(h.areaId, h.x)
    );
    if (openHangouts.length === 0) continue;

    let pool = openHangouts;

    if (enteringDowntown && !hasParkedInCurrentArea && movedCharacterIds.length === 0) {
      const currentAreaHangouts = openHangouts.filter((h) => h.areaId === state.areaId);
      if (currentAreaHangouts.length > 0) {
        pool = currentAreaHangouts;
      }
    } else {
      // Encourage genuine cross-district travel when other districts are discovered
      const crossDistrict = openHangouts.filter((h) => {
        const destDistrict =
          WORLD_MAP_LOCATION_BY_ID[getMapLocationIdForArea(h.areaId)]?.districtId;
        return destDistrict !== currentDistrict;
      });
      if (crossDistrict.length > 0) {
        pool = crossDistrict;
      }
      // Subtle character preference weighting (keeps favourites lively without locking them)
      const preferred = pool.filter((h) => h.preferredBy?.includes(fighterId));
      if (preferred.length > 0 && drawFloat() < 0.65) {
        pool = preferred;
      }
    }

    const chosen = pool[Math.floor(drawFloat() * pool.length)];
    if (!chosen) continue;

    const resolved = resolveHangoutLocation(chosen);
    state.characterLocations[fighterId] = resolved;
    occupiedSlots.push({ areaId: resolved.areaId, x: resolved.x });
    movedCharacterIds.push(fighterId);
  }

  if (!options?.rng) {
    state.encounterRngSeed = seed;
  }

  return { movedCharacterIds };
}
