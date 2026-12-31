import { EXPLORATION_AREAS } from './areas';
import { COLOURITE_CAST } from './colourites';
import { AreaId, ColouriteNpcDefinition, ColouriteNpcId } from './types';
import {
  getTimeOfDayPeriod,
  normalizeWorldDay,
  normalizeWorldMinutes,
  TimeOfDayPeriod,
} from './worldTime';

/**
 * Update 2D.5 Phase 1 — Daily Routines & Flexible NPC Schedules.
 *
 * Design principles (per approved Phase 0 audit & 6 user adjustments):
 * 1. Recognisable yet organic: Some residents keep predictable schedules
 *    (Judge Teal, Turquoise, Silver, Coral, Magenta, Olive, Cyan), while others
 *    have flexible/spontaneous alternates that deterministically rotate by day.
 * 2. Morning canon baseline: Every resident begins Morning (06:00–11:59) at
 *    their canonical `COLOURITE_CAST` home area & anchorX so fresh saves and
 *    existing baseline expectations remain 100% intact.
 * 3. Role & service preservation: Silver stays on Oak Lane Morning & Afternoon,
 *    Coral stays on Market Lane Morning & Afternoon, Magenta stays at Rainbow Mart
 *    Morning & Afternoon, and shop counters/errand turn-ins always stay accessible.
 * 4. Strict discovery masking: Schedules never relocate a resident into an area
 *    the player has not discovered yet (except their own canonical home area).
 * 5. Zero per-frame cost & spatial hygiene: Max 5 scheduled non-story residents
 *    per area, >= 96px separation between scheduled residents, and clamped safely
 *    away from boundary walls.
 */

export type NpcRoutineStyle = 'predictable' | 'flexible';

export interface NpcScheduleStop {
  areaId: AreaId;
  x: number;
  y?: number;
  facing?: 1 | -1;
  paceRadius?: number;
  activityTag: string;
}

export interface NpcDailyRoutineSpec {
  npcId: ColouriteNpcId;
  style: NpcRoutineStyle;
  slots: Record<TimeOfDayPeriod, NpcScheduleStop[]>;
}

export interface ResolvedNpcScheduleAssignment {
  npcId: ColouriteNpcId;
  areaId: AreaId;
  x: number;
  y: number;
  facing: 1 | -1;
  paceRadius: number;
  activityTag: string;
  style: NpcRoutineStyle;
  isHomeLocation: boolean;
}

export const MAX_SCHEDULED_NPCS_PER_AREA = 5;
export const MIN_SCHEDULED_NPC_SEPARATION_PX = 96;

function homeStop(npcId: ColouriteNpcId, activityTag: string): NpcScheduleStop {
  const def = COLOURITE_CAST[npcId];
  return {
    areaId: def.areaId,
    x: def.anchorX,
    y: def.anchorY,
    facing: def.defaultFacing,
    paceRadius: def.paceRadius,
    activityTag,
  };
}

/**
 * Daily schedules for all 17 non-playable Colourite residents.
 * (The 6 playable Colourites continue to use `playableRoaming.ts` so the two
 * systems never fight over ownership of playable character locations.)
 */
export const NPC_DAILY_ROUTINES: Readonly<Partial<Record<ColouriteNpcId, NpcDailyRoutineSpec>>> = {
  // === PREDICTABLE / STRUCTURED RESIDENTS ===
  silver: {
    npcId: 'silver',
    style: 'predictable',
    slots: {
      morning: [homeStop('silver', 'Oak Lane morning patrol & waffle stop')],
      afternoon: [homeStop('silver', 'Oak Lane afternoon beat')],
      evening: [
        {
          areaId: 'downtown_police_station',
          x: 820,
          facing: 1,
          paceRadius: 48,
          activityTag: 'Evening shift check-in at Police Station',
        },
        homeStop('silver', 'Oak Lane evening watch'),
      ],
      night: [homeStop('silver', 'Late Oak Lane neighbourhood watch')],
    },
  },
  coral: {
    npcId: 'coral',
    style: 'predictable',
    slots: {
      morning: [homeStop('coral', 'Opening the Market Lane stall')],
      afternoon: [homeStop('coral', 'Busy afternoon trade on Market Lane')],
      evening: [
        {
          areaId: 'town_centre',
          x: 2150,
          facing: -1,
          paceRadius: 54,
          activityTag: 'Evening stroll along Town Centre High Street',
        },
        homeStop('coral', 'Tidying the Market Lane stall'),
      ],
      night: [homeStop('coral', 'Packing up the Market Lane stall')],
    },
  },
  magenta: {
    npcId: 'magenta',
    style: 'predictable',
    slots: {
      morning: [homeStop('magenta', 'Morning shift at Rainbow Mart')],
      afternoon: [homeStop('magenta', 'Restocking aisles at Rainbow Mart')],
      evening: [
        {
          areaId: 'town_centre',
          x: 1920,
          facing: -1,
          paceRadius: 48,
          activityTag: 'Taking a breather outside Rainbow Mart',
        },
        homeStop('magenta', 'Evening checkout shift at Rainbow Mart'),
      ],
      night: [homeStop('magenta', 'Closing ledger at Rainbow Mart')],
    },
  },
  teal: {
    npcId: 'teal',
    style: 'predictable',
    slots: {
      morning: [homeStop('teal', 'Morning hearings at Town Hall')],
      afternoon: [homeStop('teal', 'Reviewing bylaws at Town Hall')],
      evening: [
        {
          areaId: 'downtown_civic_boulevard',
          x: 1520,
          facing: 1,
          paceRadius: 42,
          activityTag: 'Evening walk along Civic Boulevard',
        },
        homeStop('teal', 'Evening notes at Town Hall'),
      ],
      night: [homeStop('teal', 'Late chambers at Town Hall')],
    },
  },
  turquoise: {
    npcId: 'turquoise',
    style: 'predictable',
    slots: {
      morning: [homeStop('turquoise', 'Morning experiments in the Lab')],
      afternoon: [homeStop('turquoise', 'Calibrating equipment in the Lab')],
      evening: [
        {
          areaId: 'rainbow_mart',
          x: 1120,
          facing: 1,
          paceRadius: 44,
          activityTag: 'Picking up snacks & batteries at Rainbow Mart',
        },
        {
          areaId: 'town_centre',
          x: 1540,
          facing: 1,
          paceRadius: 44,
          activityTag: 'Quick errands in Town Centre',
        },
      ],
      night: [homeStop('turquoise', 'Late-night lab tinkering')],
    },
  },
  olive: {
    npcId: 'olive',
    style: 'predictable',
    slots: {
      morning: [homeStop('olive', 'Morning inspection by Green’s Front Yard')],
      afternoon: [
        {
          areaId: 'town_hall',
          x: 780,
          facing: 1,
          paceRadius: 46,
          activityTag: 'Filing property paperwork at Town Hall',
        },
        homeStop('olive', 'Checking property lines on Oak Lane'),
      ],
      evening: [homeStop('olive', 'Evening check outside Green’s House')],
      night: [homeStop('olive', 'Wrapping up rent ledgers on the porch')],
    },
  },
  cyan: {
    npcId: 'cyan',
    style: 'predictable',
    slots: {
      morning: [homeStop('cyan', 'Morning warm-up in the Brick Yard')],
      afternoon: [
        {
          areaId: 'school_hallway',
          x: 1240,
          facing: 1,
          paceRadius: 56,
          activityTag: 'Hanging out between classes in School Hallway',
        },
        homeStop('cyan', 'Solo sprint practice on School Grounds'),
      ],
      evening: [
        {
          areaId: 'forest_sunlit_glade',
          x: 2560,
          facing: -1,
          paceRadius: 64,
          activityTag: 'Evening jog through Sunlit Birch Glade',
        },
        homeStop('cyan', 'Cooling down in the Brick Yard'),
      ],
      night: [
        {
          areaId: 'neighbourhood_street',
          x: 3260,
          facing: -1,
          paceRadius: 44,
          activityTag: 'Heading home down Oak Lane',
        },
        homeStop('cyan', 'Packing up his gym bag on School Grounds'),
      ],
    },
  },

  // === FLEXIBLE / SPONTANEOUS RESIDENTS ===
  brown: {
    npcId: 'brown',
    style: 'flexible',
    slots: {
      morning: [homeStop('brown', 'Catching up along Oak Lane')],
      afternoon: [
        {
          areaId: 'town_centre',
          x: 1180,
          facing: 1,
          paceRadius: 54,
          activityTag: 'Browsing the Town Centre plaza',
        },
        {
          areaId: 'rainbow_mart',
          x: 920,
          facing: 1,
          paceRadius: 48,
          activityTag: 'Grabbing snacks at Rainbow Mart',
        },
        homeStop('brown', 'Hanging out on Oak Lane'),
      ],
      evening: [
        {
          areaId: 'greens_front_yard',
          x: 610,
          facing: 1,
          paceRadius: 44,
          activityTag: 'Dropping by Green’s Front Yard',
        },
        homeStop('brown', 'Evening chat on Oak Lane'),
      ],
      night: [homeStop('brown', 'Heading home along Oak Lane')],
    },
  },
  yellow: {
    npcId: 'yellow',
    style: 'flexible',
    slots: {
      morning: [homeStop('yellow', 'Hanging out in the Back Garden')],
      afternoon: [
        {
          areaId: 'forest_edge_trail',
          x: 920,
          facing: 1,
          paceRadius: 58,
          activityTag: 'Exploring the Whispering Trailhead',
        },
        {
          areaId: 'forest_sunlit_glade',
          x: 2420,
          facing: -1,
          paceRadius: 56,
          activityTag: 'Relaxing in Sunlit Birch Glade',
        },
        {
          areaId: 'school_grounds',
          x: 1080,
          facing: 1,
          paceRadius: 52,
          activityTag: 'Hanging around COLOURS High lawn',
        },
      ],
      evening: [
        {
          areaId: 'greens_living_room',
          x: 2480,
          facing: -1,
          paceRadius: 44,
          activityTag: 'Grabbing a bite in Green’s Dining Area',
        },
        homeStop('yellow', 'Watching dusk in the Back Garden'),
      ],
      night: [homeStop('yellow', 'Stargazing in the Back Garden')],
    },
  },
  rose: {
    npcId: 'rose',
    style: 'flexible',
    slots: {
      morning: [homeStop('rose', 'Morning routine upstairs at Green’s')],
      afternoon: [
        {
          areaId: 'downtown_shopping_centre',
          x: 1360,
          facing: 1,
          paceRadius: 54,
          activityTag: 'Window-shopping in the Shopping Centre',
        },
        {
          areaId: 'downtown_market_lane',
          x: 1760,
          facing: -1,
          paceRadius: 50,
          activityTag: 'Browsing stalls along Market Lane',
        },
        {
          areaId: 'town_centre',
          x: 1520,
          facing: 1,
          paceRadius: 48,
          activityTag: 'Afternoon walk in Town Centre',
        },
      ],
      evening: [
        {
          areaId: 'greens_living_room',
          x: 2360,
          facing: 1,
          paceRadius: 42,
          activityTag: 'Unwinding downstairs at Green’s House',
        },
        homeStop('rose', 'Relaxing upstairs at Green’s'),
      ],
      night: [homeStop('rose', 'Quiet evening upstairs at Green’s')],
    },
  },
  purple: {
    npcId: 'purple',
    style: 'flexible',
    slots: {
      morning: [homeStop('purple', 'Chilling on the Third Floor')],
      afternoon: [
        {
          areaId: 'the_arcade',
          x: 880,
          facing: 1,
          paceRadius: 52,
          activityTag: 'Checking out cabinets at The Arcade',
        },
        {
          areaId: 'town_centre',
          x: 2220,
          facing: -1,
          paceRadius: 50,
          activityTag: 'Hanging out near The Arcade entrance',
        },
        {
          areaId: 'school_grounds',
          x: 1090,
          facing: 1,
          paceRadius: 48,
          activityTag: 'Catching up near COLOURS High',
        },
      ],
      evening: [
        {
          areaId: 'greens_living_room',
          x: 2740,
          facing: -1,
          paceRadius: 46,
          activityTag: 'Raiding the kitchen at Green’s House',
        },
        homeStop('purple', 'Evening hangout on the Third Floor'),
      ],
      night: [homeStop('purple', 'Late night on the Third Floor')],
    },
  },
  pink: {
    npcId: 'pink',
    style: 'flexible',
    slots: {
      morning: [homeStop('pink', 'Morning on the Third Floor')],
      afternoon: [
        {
          areaId: 'downtown_market_lane',
          x: 1620,
          facing: 1,
          paceRadius: 48,
          activityTag: 'Checking out lanterns on Market Lane',
        },
        {
          areaId: 'rainbow_mart',
          x: 840,
          facing: 1,
          paceRadius: 46,
          activityTag: 'Picking up treats at Rainbow Mart',
        },
        {
          areaId: 'greens_back_garden',
          x: 920,
          facing: 1,
          paceRadius: 48,
          activityTag: 'Getting fresh air in the Back Garden',
        },
      ],
      evening: [
        {
          areaId: 'greens_house_upstairs',
          x: 1640,
          facing: 1,
          paceRadius: 44,
          activityTag: 'Chatting in the Upstairs Hallway',
        },
        homeStop('pink', 'Evening on the Third Floor'),
      ],
      night: [homeStop('pink', 'Winding down on the Third Floor')],
    },
  },
  gold: {
    npcId: 'gold',
    style: 'flexible',
    slots: {
      morning: [homeStop('gold', 'Tinkering in the Basement')],
      afternoon: [
        {
          areaId: 'the_arcade',
          x: 1120,
          facing: -1,
          paceRadius: 48,
          activityTag: 'Chasing cabinet scores at The Arcade',
        },
        {
          areaId: 'downtown_shopping_centre',
          x: 1580,
          facing: 1,
          paceRadius: 52,
          activityTag: 'Checking out tech shops in the Shopping Centre',
        },
        {
          areaId: 'neighbourhood_street',
          x: 1460,
          facing: 1,
          paceRadius: 52,
          activityTag: 'Taking a walk down Oak Lane',
        },
      ],
      evening: [
        {
          areaId: 'greens_living_room',
          x: 2880,
          facing: -1,
          paceRadius: 42,
          activityTag: 'Grabbing a snack in Green’s Kitchen',
        },
        homeStop('gold', 'Evening projects in the Basement'),
      ],
      night: [homeStop('gold', 'Quiet night in the Basement')],
    },
  },
  bronze: {
    npcId: 'bronze',
    style: 'flexible',
    slots: {
      morning: [homeStop('bronze', 'Morning buzz along Civic Boulevard')],
      afternoon: [
        {
          areaId: 'town_centre',
          x: 2480,
          facing: -1,
          paceRadius: 54,
          activityTag: 'Checking out High Street deals',
        },
        {
          areaId: 'rainbow_mart',
          x: 1180,
          facing: -1,
          paceRadius: 46,
          activityTag: 'Scouting crisp deals at Rainbow Mart',
        },
        {
          areaId: 'downtown_market_lane',
          x: 1380,
          facing: 1,
          paceRadius: 48,
          activityTag: 'Browsing Market Lane stalls',
        },
      ],
      evening: [
        {
          areaId: 'the_arcade',
          x: 980,
          facing: 1,
          paceRadius: 48,
          activityTag: 'Evening rounds at The Arcade',
        },
        homeStop('bronze', 'Evening hangout on Civic Boulevard'),
      ],
      night: [homeStop('bronze', 'Heading back along Civic Boulevard')],
    },
  },
  maroon: {
    npcId: 'maroon',
    style: 'flexible',
    slots: {
      morning: [homeStop('maroon', 'Morning watch on Civic Boulevard')],
      afternoon: [
        {
          areaId: 'downtown_police_station',
          x: 980,
          facing: -1,
          paceRadius: 44,
          activityTag: 'Catching up at the Police Station lobby',
        },
        {
          areaId: 'town_centre',
          x: 2760,
          facing: -1,
          paceRadius: 50,
          activityTag: 'Taking in the view by Civic Fountain',
        },
        {
          areaId: 'downtown_hospital_grounds',
          x: 1260,
          facing: 1,
          paceRadius: 48,
          activityTag: 'Quiet afternoon stroll on Hospital Grounds',
        },
      ],
      evening: [
        homeStop('maroon', 'Evening stroll on Civic Boulevard'),
        {
          areaId: 'downtown_police_station',
          x: 980,
          facing: -1,
          paceRadius: 44,
          activityTag: 'Stopping by the Police Station',
        },
      ],
      night: [homeStop('maroon', 'Late patrol along Civic Boulevard')],
    },
  },
  aquamarine: {
    npcId: 'aquamarine',
    style: 'flexible',
    slots: {
      morning: [homeStop('aquamarine', 'Morning people-watching in Town Centre')],
      afternoon: [
        {
          areaId: 'downtown_hospital_grounds',
          x: 1340,
          facing: -1,
          paceRadius: 46,
          activityTag: 'Peaceful afternoon in Hospital Grounds',
        },
        {
          areaId: 'forest_edge_trail',
          x: 1180,
          facing: 1,
          paceRadius: 50,
          activityTag: 'Listening to the breeze at Whispering Trailhead',
        },
        {
          areaId: 'downtown_shopping_centre',
          x: 1220,
          facing: 1,
          paceRadius: 48,
          activityTag: 'Relaxing in the Shopping Centre atrium',
        },
      ],
      evening: [
        homeStop('aquamarine', 'Evening breeze in Town Centre'),
        {
          areaId: 'downtown_civic_boulevard',
          x: 1720,
          facing: 1,
          paceRadius: 46,
          activityTag: 'Evening promenade on Civic Boulevard',
        },
      ],
      night: [homeStop('aquamarine', 'Quiet night in Town Centre')],
    },
  },
  charcoal: {
    npcId: 'charcoal',
    style: 'flexible',
    slots: {
      morning: [homeStop('charcoal', 'Morning stroll in the Shopping Centre')],
      afternoon: [
        {
          areaId: 'downtown_market_lane',
          x: 2140,
          facing: -1,
          paceRadius: 48,
          activityTag: 'Wandering under Market Lane lanterns',
        },
        {
          areaId: 'the_arcade',
          x: 1260,
          facing: -1,
          paceRadius: 44,
          activityTag: 'Watching matches at The Arcade',
        },
        {
          areaId: 'town_centre',
          x: 1840,
          facing: 1,
          paceRadius: 46,
          activityTag: 'Standing by the High Street shops',
        },
      ],
      evening: [
        homeStop('charcoal', 'Evening lounge in the Shopping Centre'),
        {
          areaId: 'downtown_civic_boulevard',
          x: 1360,
          facing: 1,
          paceRadius: 44,
          activityTag: 'Quiet walk down Civic Boulevard',
        },
      ],
      night: [homeStop('charcoal', 'Late quiet in the Shopping Centre')],
    },
  },
  grey: {
    npcId: 'grey',
    style: 'predictable',
    slots: {
      morning: [homeStop('grey', "Standing watch outside White's Base")],
      afternoon: [homeStop('grey', "Brooding outside White's Base in the heat")],
      evening: [homeStop('grey', "Keeping quiet watch over the outer dunes")],
      night: [
        homeStop('grey', "Night watch outside White's Base"),
        {
          areaId: 'sandy_desert',
          x: 2020,
          facing: -1,
          paceRadius: 24,
          activityTag: "Checking the sand near Red's outpost",
        },
      ],
    },
  },
};

function deterministicHash(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function clampScheduleX(areaId: AreaId, rawX: number): number {
  const area = EXPLORATION_AREAS[areaId];
  const minX = area.wallThickness + 88;
  const maxX = area.worldWidth - area.wallThickness - 88;
  return Math.max(minX, Math.min(maxX, Math.round(rawX)));
}

/**
 * Resolves a single non-playable resident's scheduled location for the given
 * clock time, day, and player-discovered areas.
 *
 * - Predictable residents use their primary stop (falling back to home if
 *   undiscovered).
 * - Flexible residents deterministically pick among discovered alternates
 *   seeded by (worldDay, period, npcId) so each day has organic variety without
 *   mid-period jitter.
 */
export function resolveScheduledNpcPlacement(
  npcId: ColouriteNpcId,
  worldMinutes: number,
  worldDay: number,
  discoveredAreaIds: ReadonlyArray<AreaId>
): ResolvedNpcScheduleAssignment | null {
  const def = COLOURITE_CAST[npcId];
  if (!def || def.playableFighterId) return null;

  const routine = NPC_DAILY_ROUTINES[npcId];
  const m = normalizeWorldMinutes(worldMinutes);
  const d = normalizeWorldDay(worldDay);
  const period = getTimeOfDayPeriod(m);

  const discoveredSet = new Set<AreaId>(discoveredAreaIds);
  // A resident's own canonical home area is always valid for their own schedule
  discoveredSet.add(def.areaId);

  if (!routine) {
    return {
      npcId,
      areaId: def.areaId,
      x: clampScheduleX(def.areaId, def.anchorX),
      y: def.anchorY,
      facing: def.defaultFacing,
      paceRadius: def.paceRadius,
      activityTag: 'Around the neighbourhood',
      style: 'predictable',
      isHomeLocation: true,
    };
  }

  const rawCandidates = routine.slots[period] ?? [];
  const allowedCandidates = rawCandidates.filter((stop) => discoveredSet.has(stop.areaId));
  const candidates =
    allowedCandidates.length > 0
      ? allowedCandidates
      : [homeStop(npcId, 'At home')];

  let chosen: NpcScheduleStop;
  if (routine.style === 'predictable' || candidates.length === 1) {
    chosen = candidates[0];
  } else {
    const idx = deterministicHash(`${npcId}:${period}:day${d}`) % candidates.length;
    chosen = candidates[idx];
  }

  const x = clampScheduleX(chosen.areaId, chosen.x);
  return {
    npcId,
    areaId: chosen.areaId,
    x,
    y: chosen.y ?? 0,
    facing: chosen.facing ?? def.defaultFacing,
    paceRadius: chosen.paceRadius ?? def.paceRadius,
    activityTag: chosen.activityTag,
    style: routine.style,
    isHomeLocation: chosen.areaId === def.areaId,
  };
}

/**
 * Resolves all 17 non-playable Colourites' scheduled assignments across the
 * world, enforcing the per-area cap (<= 5 scheduled residents per area) and
 * clean horizontal separation (>= 96px) between scheduled residents in the
 * same area.
 */
export function resolveWorldNpcScheduleMap(
  worldMinutes: number,
  worldDay: number,
  discoveredAreaIds: ReadonlyArray<AreaId>
): Record<ColouriteNpcId, ResolvedNpcScheduleAssignment> {
  const result = {} as Record<ColouriteNpcId, ResolvedNpcScheduleAssignment>;
  const byArea = new Map<AreaId, ResolvedNpcScheduleAssignment[]>();

  const npcIds = (Object.keys(COLOURITE_CAST) as ColouriteNpcId[]).filter(
    (id) => !COLOURITE_CAST[id].playableFighterId
  );

  for (const npcId of npcIds) {
    const resolved = resolveScheduledNpcPlacement(
      npcId,
      worldMinutes,
      worldDay,
      discoveredAreaIds
    );
    if (!resolved) continue;
    result[npcId] = resolved;
    const bucket = byArea.get(resolved.areaId) ?? [];
    bucket.push(resolved);
    byArea.set(resolved.areaId, bucket);
  }

  // Enforce per-area cap: canonical home residents keep priority, overflow visitors stay home
  for (const [areaId, residents] of byArea.entries()) {
    if (residents.length <= MAX_SCHEDULED_NPCS_PER_AREA) continue;
    residents.sort((a, b) => {
      if (a.isHomeLocation !== b.isHomeLocation) {
        return a.isHomeLocation ? -1 : 1;
      }
      if (a.style !== b.style) {
        return a.style === 'predictable' ? -1 : 1;
      }
      return a.npcId.localeCompare(b.npcId);
    });
    const kept = residents.slice(0, MAX_SCHEDULED_NPCS_PER_AREA);
    const overflow = residents.slice(MAX_SCHEDULED_NPCS_PER_AREA);
    byArea.set(areaId, kept);
    for (const extra of overflow) {
      const def = COLOURITE_CAST[extra.npcId];
      const fallback: ResolvedNpcScheduleAssignment = {
        ...extra,
        areaId: def.areaId,
        x: clampScheduleX(def.areaId, def.anchorX),
        y: def.anchorY,
        facing: def.defaultFacing,
        paceRadius: def.paceRadius,
        isHomeLocation: true,
      };
      result[extra.npcId] = fallback;
      const homeBucket = byArea.get(def.areaId) ?? [];
      homeBucket.push(fallback);
      byArea.set(def.areaId, homeBucket);
    }
  }

  // Enforce >= 96px horizontal separation inside each area without disturbing canonical home residents
  for (const [areaId, residents] of byArea.entries()) {
    const area = EXPLORATION_AREAS[areaId];
    const minX = area.wallThickness + 88;
    const maxX = area.worldWidth - area.wallThickness - 88;
    const placed: ResolvedNpcScheduleAssignment[] = [];

    // Place canonical home residents first so their exact anchorX never drifts
    const ordered = [...residents].sort((a, b) => {
      if (a.isHomeLocation !== b.isHomeLocation) {
        return a.isHomeLocation ? -1 : 1;
      }
      return a.x - b.x;
    });

    for (const item of ordered) {
      if (!item.isHomeLocation) {
        let candidateX = item.x;
        const conflicts = (x: number) =>
          placed.some(
            (other) =>
              Math.abs(other.y - item.y) < 72 &&
              Math.abs(other.x - x) < MIN_SCHEDULED_NPC_SEPARATION_PX
          );
        if (conflicts(candidateX)) {
          for (let step = 1; step <= 8; step += 1) {
            const rightX = Math.min(maxX, item.x + step * 108);
            if (!conflicts(rightX)) {
              candidateX = rightX;
              break;
            }
            const leftX = Math.max(minX, item.x - step * 108);
            if (!conflicts(leftX)) {
              candidateX = leftX;
              break;
            }
          }
        }
        item.x = clampScheduleX(areaId, candidateX);
      }
      placed.push(item);
    }
  }

  return result;
}

/**
 * Converts scheduled non-playable assignments for a target area into
 * `ExplorationNpcDefinition` entries ready for `spawnNpcsForArea`.
 */
export function getScheduledNpcDefinitionsForArea(
  areaId: AreaId,
  worldMinutes: number,
  worldDay: number,
  discoveredAreaIds: ReadonlyArray<AreaId>
): ColouriteNpcDefinition[] {
  const scheduleMap = resolveWorldNpcScheduleMap(worldMinutes, worldDay, discoveredAreaIds);
  const defs: ColouriteNpcDefinition[] = [];
  for (const assignment of Object.values(scheduleMap)) {
    if (assignment.areaId !== areaId) continue;
    const base = COLOURITE_CAST[assignment.npcId];
    if (!base) continue;
    defs.push({
      ...base,
      areaId: assignment.areaId,
      anchorX: assignment.x,
      anchorY: assignment.y,
      defaultFacing: assignment.facing,
      paceRadius: assignment.paceRadius,
    });
  }
  return defs;
}
