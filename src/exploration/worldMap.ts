import { EXPLORATION_AREAS } from './areas';
import type {
  AreaDefinition,
  AreaId,
  FastTravelDestination,
  TransitMode,
  WorldMapLocationId,
} from './types';

export type { WorldMapLocationId };

// =============================================================================
// UPDATE 0C — WORLD NAVIGATION & MAP FOUNDATIONS
// Geographical metadata, district groupings, discovery helpers, and live
// graph-backed physical route calculation over EXPLORATION_AREAS.
// =============================================================================

export type WorldDistrictId =
  | 'home_oak_lane'
  | 'forest_district'
  | 'school_campus'
  | 'town_centre'
  | 'sandy_outskirts';

export type WorldMapLocationTier = 'landmark' | 'minor' | 'interior';

export type WorldMapLocationCategory =
  | 'residence'
  | 'street'
  | 'school'
  | 'civic'
  | 'shop'
  | 'leisure'
  | 'wilderness'
  | 'laboratory';

export type WorldMapIconKind =
  | 'house'
  | 'road'
  | 'school'
  | 'plaza'
  | 'shop'
  | 'arcade'
  | 'hall'
  | 'desert'
  | 'lab'
  | 'forest'
  | 'bridge'
  | 'ridge'
  | 'mall'
  | 'precinct'
  | 'police'
  | 'hospital'
  | 'market'
  | 'rooftops';

export interface WorldMapDistrictRegion {
  x: number;
  y: number;
  width: number;
  height: number;
  labelX: number;
  labelY: number;
}

export interface WorldMapDistrictDefinition {
  id: WorldDistrictId;
  name: string;
  shortName: string;
  description: string;
  accentColor: string;
  surfaceTint: string;
  borderTint: string;
  region: WorldMapDistrictRegion;
}

export interface WorldMapSubAreaMeta {
  areaId: AreaId;
  label: string;
  group?: string;
}

export interface WorldMapLocationDefinition {
  id: WorldMapLocationId;
  name: string;
  shortName: string;
  subtitle: string;
  districtId: WorldDistrictId;
  tier: WorldMapLocationTier;
  category: WorldMapLocationCategory;
  icon: WorldMapIconKind;
  /** Canonical SVG map coordinate inside WORLD_MAP_VIEWBOX */
  x: number;
  y: number;
  /** Main entry area representing this landmark on the geographical map */
  primaryAreaId: AreaId;
  /** Optional parent landmark if this pin is a venue or sub-site off a hub */
  parentLocationId: WorldMapLocationId | null;
  /** All registered AreaIds grouped under this map location */
  areaIds: readonly AreaId[];
  /** Human-readable labels for each grouped sub-area */
  subAreas: readonly WorldMapSubAreaMeta[];
  /** Whether the location is intended to be visitable in exploration */
  visitable: boolean;
}

export interface PhysicalAreaTransitionEdge {
  fromAreaId: AreaId;
  toAreaId: AreaId;
  sourceId: string;
  sourceKind: 'exit' | 'interactable';
  label: string;
  x: number;
}

export interface BlockedPassageInfo {
  areaId: AreaId;
  sourceId: string;
  sourceKind: 'exit' | 'interactable';
  label: string;
  reason: string;
}

export interface RouteAccessOptions {
  /** Override area registry (defaults to live EXPLORATION_AREAS). */
  areas?: Partial<Record<AreaId, AreaDefinition>>;
  /** Areas temporarily inaccessible/locked (never routed into or through). */
  lockedAreaIds?: ReadonlySet<AreaId>;
  /** Specific exit or transition interactable IDs currently locked. */
  lockedExitIds?: ReadonlySet<string>;
  /** Session-scoped broken set-piece map (`${areaId}:${setPieceId}` -> true) unlocking barricade-gated passages. */
  persistedBrokenSetPieces?: Readonly<Record<string, boolean>>;
  /** Optional fine-grained transition accessibility predicate. */
  isTransitionAccessible?: (edge: PhysicalAreaTransitionEdge) => boolean;
}

export interface PhysicalRouteStep {
  fromAreaId: AreaId;
  toAreaId: AreaId;
  sourceId: string;
  sourceKind: 'exit' | 'interactable';
  label: string;
  fromLocationId: WorldMapLocationId;
  toLocationId: WorldMapLocationId;
}

export type RouteBlockedReason =
  | 'same_area'
  | 'unknown_area'
  | 'locked_origin'
  | 'locked_destination'
  | 'no_physical_path';

export interface PhysicalAreaRouteResult {
  reachable: boolean;
  fromAreaId: AreaId;
  toAreaId: AreaId;
  areaPath: AreaId[];
  steps: PhysicalRouteStep[];
  hopCount: number;
  blockedReason?: RouteBlockedReason;
}

export interface PhysicalLocationRouteResult {
  fromAreaId: AreaId;
  fromLocationId: WorldMapLocationId;
  targetLocationId: WorldMapLocationId;
  targetAreaId: AreaId;
  route: PhysicalAreaRouteResult;
}

export interface WorldMapConnection {
  id: string;
  fromLocationId: WorldMapLocationId;
  toLocationId: WorldMapLocationId;
  kind: 'physical' | 'bus' | 'car';
  accessible: boolean;
}

export interface WorldMapLocationSnapshot {
  def: WorldMapLocationDefinition;
  isCurrent: boolean;
  discovered: boolean;
  discoveredAreaIds: AreaId[];
  discoveredAreaCount: number;
  totalAreaCount: number;
  accessible: boolean;
  blockedPassages: BlockedPassageInfo[];
  busStops: FastTravelDestination[];
  carStops: FastTravelDestination[];
  hasPhysicalAccessFromCurrent: boolean;
}

export interface WorldMapSnapshot {
  currentAreaId: AreaId;
  currentLocationId: WorldMapLocationId;
  currentDistrictId: WorldDistrictId;
  discoveredAreaIds: AreaId[];
  totalRegisteredAreas: number;
  discoveredLocationCount: number;
  totalLocations: number;
  districts: readonly WorldMapDistrictDefinition[];
  locations: WorldMapLocationSnapshot[];
  physicalConnections: WorldMapConnection[];
  busConnections: WorldMapConnection[];
  carConnections: WorldMapConnection[];
}

export interface WorldMapIntegrityIssue {
  code:
    | 'orphan_area'
    | 'duplicate_area'
    | 'unknown_area'
    | 'invalid_primary_area'
    | 'invalid_district'
    | 'invalid_parent'
    | 'out_of_bounds'
    | 'pin_collision';
  message: string;
}

export const WORLD_MAP_VIEWBOX = {
  width: 1000,
  height: 540,
} as const;

export const WORLD_MAP_DISTRICTS: readonly WorldMapDistrictDefinition[] = [
  {
    id: 'home_oak_lane',
    name: "Oak Lane & Green's House",
    shortName: 'Oak Lane',
    description:
      "Quiet residential cul-de-sac anchored by Green's three-storey house, Silver's Waffle Stand, and the west Route 16 bus stop.",
    accentColor: '#16A34A',
    surfaceTint: '#DCFCE7',
    borderTint: '#86EFAC',
    region: { x: 24, y: 242, width: 356, height: 265, labelX: 42, labelY: 266 },
  },
  {
    id: 'forest_district',
    name: 'Forest District',
    shortName: 'Forest District',
    description:
      "Sunlit woodland stretching from Green's Back Garden and Oak Lane through Mossy Creek, Deep Woodland Clearing, Pine Ridge Overlook, and Sunlit Birch Glade to the rear gate of COLOURS High.",
    accentColor: '#15803D',
    surfaceTint: '#D1FAE5',
    borderTint: '#6EE7B7',
    region: { x: 24, y: 20, width: 312, height: 212, labelX: 38, labelY: 42 },
  },
  {
    id: 'school_campus',
    name: 'COLOURS High Campus',
    shortName: 'COLOURS High',
    description:
      'Northern hilltop school grounds featuring the courtyard, rear woodland gate, main hallway, Year 10 & Year 13 classrooms, and Detention Room 106.',
    accentColor: '#2563EB',
    surfaceTint: '#DBEAFE',
    borderTint: '#93C5FD',
    region: { x: 346, y: 20, width: 162, height: 126, labelX: 360, labelY: 42 },
  },
  {
    id: 'town_centre',
    name: 'Town Centre',
    shortName: 'Town Centre',
    description:
      'Bustling downtown hub linking Rainbow Mart, the Shopping Centre, Market Lane, Downtown Rooftops, The Arcade, Town Hall, Civic Boulevard, the Police Station, Hospital Grounds, and the Route 16 interchange.',
    accentColor: '#D97706',
    surfaceTint: '#FEF3C7',
    borderTint: '#FCD34D',
    region: { x: 392, y: 156, width: 394, height: 368, labelX: 408, labelY: 178 },
  },
  {
    id: 'sandy_outskirts',
    name: 'Sandy Desert & Outskirts',
    shortName: 'Sandy Outskirts',
    description:
      "Arid eastern dunes beyond Town Centre leading past the frontier marker to Turquoise's hidden desert laboratory.",
    accentColor: '#C2410C',
    surfaceTint: '#FFEDD5',
    borderTint: '#FDBA74',
    region: { x: 796, y: 156, width: 184, height: 368, labelX: 810, labelY: 178 },
  },
];

export const WORLD_MAP_DISTRICT_BY_ID: Record<
  WorldDistrictId,
  WorldMapDistrictDefinition
> = WORLD_MAP_DISTRICTS.reduce(
  (acc, d) => {
    acc[d.id] = d;
    return acc;
  },
  {} as Record<WorldDistrictId, WorldMapDistrictDefinition>
);

export const WORLD_MAP_LOCATIONS: readonly WorldMapLocationDefinition[] = [
  {
    id: 'loc_greens_house',
    name: "Green's House",
    shortName: "Green's House",
    subtitle: 'Three-storey Colourite home, yard, garage & canon shared bedrooms',
    districtId: 'home_oak_lane',
    tier: 'landmark',
    category: 'residence',
    icon: 'house',
    x: 122,
    y: 344,
    primaryAreaId: 'greens_front_yard',
    parentLocationId: null,
    areaIds: [
      'greens_front_yard',
      'greens_living_room',
      'greens_back_garden',
      'greens_garage',
      'greens_basement',
      'greens_house_upstairs',
      'greens_house_third_floor',
      'bedroom_green',
      'bedroom_blue',
      'bedroom_orange',
      'bedroom_black',
      'bedroom_purple',
      'bedroom_pink',
      'bedroom_shared_west',
      'bedroom_shared_east',
    ],
    subAreas: [
      { areaId: 'greens_front_yard', label: 'Front Yard & Driveway', group: 'Outside' },
      { areaId: 'greens_back_garden', label: 'Back Garden', group: 'Outside' },
      { areaId: 'greens_garage', label: 'Garage', group: 'Outside' },
      { areaId: 'greens_living_room', label: 'Downstairs Living Room', group: 'Ground Floor' },
      { areaId: 'greens_basement', label: 'Basement', group: 'Ground Floor' },
      { areaId: 'greens_house_upstairs', label: '2nd Floor Landing', group: '2nd Floor' },
      { areaId: 'bedroom_green', label: "Green & Yellow's Room", group: '2nd Floor' },
      { areaId: 'bedroom_blue', label: "Blue & Cyan's Room", group: '2nd Floor' },
      { areaId: 'bedroom_orange', label: "Orange's Room", group: '2nd Floor' },
      { areaId: 'bedroom_black', label: "Rose & Black's Room", group: '2nd Floor' },
      { areaId: 'greens_house_third_floor', label: '3rd Floor Hallway', group: '3rd Floor' },
      { areaId: 'bedroom_purple', label: "Purple's Room", group: '3rd Floor' },
      { areaId: 'bedroom_pink', label: "Pink's Room", group: '3rd Floor' },
      { areaId: 'bedroom_shared_west', label: 'Shared Bedroom (West)', group: '3rd Floor' },
      { areaId: 'bedroom_shared_east', label: 'Shared Bedroom (East)', group: '3rd Floor' },
    ],
    visitable: true,
  },
  {
    id: 'loc_oak_lane',
    name: 'Oak Lane',
    shortName: 'Oak Lane',
    subtitle: "Neighbourhood Street · Silver's Waffle Stand & Route 16 Bus Stops",
    districtId: 'home_oak_lane',
    tier: 'minor',
    category: 'street',
    icon: 'road',
    x: 300,
    y: 344,
    primaryAreaId: 'neighbourhood_street',
    parentLocationId: null,
    areaIds: ['neighbourhood_street'],
    subAreas: [{ areaId: 'neighbourhood_street', label: 'Neighbourhood Street' }],
    visitable: true,
  },
  {
    id: 'loc_forest_edge',
    name: 'Whispering Trailhead',
    shortName: 'Trailhead',
    subtitle: "Woodland Border · Back Garden Gate & Oak Lane Archway",
    districtId: 'forest_district',
    tier: 'landmark',
    category: 'wilderness',
    icon: 'forest',
    x: 116,
    y: 196,
    primaryAreaId: 'forest_edge_trail',
    parentLocationId: null,
    areaIds: ['forest_edge_trail'],
    subAreas: [{ areaId: 'forest_edge_trail', label: 'Whispering Trailhead' }],
    visitable: true,
  },
  {
    id: 'loc_forest_creek',
    name: 'Mossy Creek & Timber Bridge',
    shortName: 'Mossy Creek',
    subtitle: 'Forest Ravine · Stepping Stones, Timber Winch & Pine Canopy',
    districtId: 'forest_district',
    tier: 'landmark',
    category: 'wilderness',
    icon: 'bridge',
    x: 68,
    y: 108,
    primaryAreaId: 'forest_creek_crossing',
    parentLocationId: 'loc_forest_edge',
    areaIds: ['forest_creek_crossing', 'forest_hollow_grotto'],
    subAreas: [
      { areaId: 'forest_creek_crossing', label: 'Mossy Creek & Timber Bridge', group: 'Creek Ravine' },
      { areaId: 'forest_hollow_grotto', label: 'Mossy Root Hollow', group: 'Hidden Chamber' },
    ],
    visitable: true,
  },
  {
    id: 'loc_forest_deep_woods',
    name: 'Deep Woodland Clearing',
    shortName: 'Deep Woods',
    subtitle: 'Old-Growth Canopy · Fallen Trunks & Sunlit Heartwood Clearing',
    districtId: 'forest_district',
    tier: 'landmark',
    category: 'wilderness',
    icon: 'forest',
    x: 190,
    y: 148,
    primaryAreaId: 'forest_deep_woods',
    parentLocationId: 'loc_forest_edge',
    areaIds: ['forest_deep_woods'],
    subAreas: [{ areaId: 'forest_deep_woods', label: 'Deep Woodland Clearing' }],
    visitable: true,
  },
  {
    id: 'loc_forest_pine_ridge',
    name: 'Pine Ridge Overlook',
    shortName: 'Pine Ridge',
    subtitle: 'Highland Granite Crags · Survey Cairn & Panoramic Forest Vista',
    districtId: 'forest_district',
    tier: 'landmark',
    category: 'wilderness',
    icon: 'ridge',
    x: 222,
    y: 58,
    primaryAreaId: 'forest_pine_ridge',
    parentLocationId: 'loc_forest_deep_woods',
    areaIds: ['forest_pine_ridge'],
    subAreas: [{ areaId: 'forest_pine_ridge', label: 'Pine Ridge Overlook' }],
    visitable: true,
  },
  {
    id: 'loc_forest_sunlit_glade',
    name: 'Sunlit Birch Glade',
    shortName: 'Birch Glade',
    subtitle: 'Silver Birch Groves · Sunstone Knoll & COLOURS High Rear Gate',
    districtId: 'forest_district',
    tier: 'landmark',
    category: 'wilderness',
    icon: 'forest',
    x: 294,
    y: 134,
    primaryAreaId: 'forest_sunlit_glade',
    parentLocationId: 'loc_forest_deep_woods',
    areaIds: ['forest_sunlit_glade'],
    subAreas: [{ areaId: 'forest_sunlit_glade', label: 'Sunlit Birch Glade' }],
    visitable: true,
  },
  {
    id: 'loc_colours_high',
    name: 'COLOURS High School',
    shortName: 'COLOURS High',
    subtitle: 'School grounds, rear woodland gate, main hallway & three classrooms',
    districtId: 'school_campus',
    tier: 'landmark',
    category: 'school',
    icon: 'school',
    x: 424,
    y: 90,
    primaryAreaId: 'school_grounds',
    parentLocationId: null,
    areaIds: [
      'school_grounds',
      'school_hallway',
      'classroom_year10',
      'classroom_year13',
      'classroom_detention',
    ],
    subAreas: [
      { areaId: 'school_grounds', label: 'School Grounds & Car Park', group: 'Exterior' },
      { areaId: 'school_hallway', label: 'Main Hallway', group: 'Interior' },
      { areaId: 'classroom_year10', label: 'Room 104 — Year 10', group: 'Classrooms' },
      { areaId: 'classroom_year13', label: 'Room 105 — Year 13', group: 'Classrooms' },
      { areaId: 'classroom_detention', label: 'Room 106 — Detention', group: 'Classrooms' },
    ],
    visitable: true,
  },
  {
    id: 'loc_town_centre',
    name: 'Town Centre',
    shortName: 'Town Centre',
    subtitle: 'High Street · Fountain Plaza & Route 16 Interchange',
    districtId: 'town_centre',
    tier: 'landmark',
    category: 'civic',
    icon: 'plaza',
    x: 520,
    y: 332,
    primaryAreaId: 'town_centre',
    parentLocationId: null,
    areaIds: ['town_centre'],
    subAreas: [{ areaId: 'town_centre', label: 'West Plaza & High Street' }],
    visitable: true,
  },
  {
    id: 'loc_rainbow_mart',
    name: 'Rainbow Mart',
    shortName: 'Rainbow Mart',
    subtitle: 'Supermarket · Snacks, Wotsits & Bargain Aisles',
    districtId: 'town_centre',
    tier: 'interior',
    category: 'shop',
    icon: 'shop',
    x: 458,
    y: 222,
    primaryAreaId: 'rainbow_mart',
    parentLocationId: 'loc_town_centre',
    areaIds: ['rainbow_mart'],
    subAreas: [{ areaId: 'rainbow_mart', label: 'Rainbow Mart Interior' }],
    visitable: true,
  },
  {
    id: 'loc_shopping_centre',
    name: 'Shopping Centre',
    shortName: 'Shopping Ctr',
    subtitle: 'Two-Level Skylight Atrium · Concourse & Upper Galleries',
    districtId: 'town_centre',
    tier: 'landmark',
    category: 'shop',
    icon: 'mall',
    x: 584,
    y: 214,
    primaryAreaId: 'downtown_shopping_centre',
    parentLocationId: 'loc_town_centre',
    areaIds: ['downtown_shopping_centre'],
    subAreas: [{ areaId: 'downtown_shopping_centre', label: 'Shopping Centre Atrium' }],
    visitable: true,
  },
  {
    id: 'loc_civic_precinct',
    name: 'Civic Boulevard',
    shortName: 'Civic Blvd',
    subtitle: 'Broad Civic Avenue · Central Terrace, Police Steps & Hospital Gate',
    districtId: 'town_centre',
    tier: 'landmark',
    category: 'civic',
    icon: 'precinct',
    x: 646,
    y: 366,
    primaryAreaId: 'downtown_civic_boulevard',
    parentLocationId: 'loc_town_centre',
    areaIds: ['downtown_civic_boulevard'],
    subAreas: [{ areaId: 'downtown_civic_boulevard', label: 'Civic Boulevard' }],
    visitable: true,
  },
  {
    id: 'loc_police_station',
    name: 'COLOURS Police Station',
    shortName: 'Police Stn',
    subtitle: 'Precinct Lobby · Episode 6 Case Board, Doughnut Break Room & Holding Cell',
    districtId: 'town_centre',
    tier: 'interior',
    category: 'civic',
    icon: 'police',
    x: 740,
    y: 368,
    primaryAreaId: 'downtown_police_station',
    parentLocationId: 'loc_civic_precinct',
    areaIds: ['downtown_police_station'],
    subAreas: [{ areaId: 'downtown_police_station', label: 'Precinct Main Floor' }],
    visitable: true,
  },
  {
    id: 'loc_hospital_grounds',
    name: 'Hospital Grounds',
    shortName: 'Hospital',
    subtitle: 'Landscaped Courtyard, Ambulance Bay & Bright Reception Lobby',
    districtId: 'town_centre',
    tier: 'landmark',
    category: 'civic',
    icon: 'hospital',
    x: 736,
    y: 464,
    primaryAreaId: 'downtown_hospital_grounds',
    parentLocationId: 'loc_civic_precinct',
    areaIds: ['downtown_hospital_grounds', 'downtown_hospital_reception'],
    subAreas: [
      { areaId: 'downtown_hospital_grounds', label: 'Hospital Grounds & Courtyard', group: 'Exterior' },
      { areaId: 'downtown_hospital_reception', label: 'Hospital Reception Lobby', group: 'Interior' },
    ],
    visitable: true,
  },
  {
    id: 'loc_market_lane',
    name: 'Market Lane',
    shortName: 'Market Lane',
    subtitle: 'Lantern Stall Arcade · Delivery Gantry & East Fire Escape',
    districtId: 'town_centre',
    tier: 'landmark',
    category: 'shop',
    icon: 'market',
    x: 714,
    y: 274,
    primaryAreaId: 'downtown_market_lane',
    parentLocationId: 'loc_shopping_centre',
    areaIds: ['downtown_market_lane'],
    subAreas: [{ areaId: 'downtown_market_lane', label: 'Market Lane' }],
    visitable: true,
  },
  {
    id: 'loc_downtown_rooftops',
    name: 'Downtown Rooftops',
    shortName: 'Rooftops',
    subtitle: 'Skylight Deck · Water Tower Lookout & Billboard Catwalk',
    districtId: 'town_centre',
    tier: 'landmark',
    category: 'street',
    icon: 'rooftops',
    x: 674,
    y: 184,
    primaryAreaId: 'downtown_rooftops',
    parentLocationId: 'loc_shopping_centre',
    areaIds: ['downtown_rooftops'],
    subAreas: [{ areaId: 'downtown_rooftops', label: 'Downtown Rooftops' }],
    visitable: true,
  },
  {
    id: 'loc_the_arcade',
    name: 'The Arcade',
    shortName: 'The Arcade',
    subtitle: 'Neon Cabinets, Claw Machines & High-Score Floor',
    districtId: 'town_centre',
    tier: 'interior',
    category: 'leisure',
    icon: 'arcade',
    x: 458,
    y: 458,
    primaryAreaId: 'the_arcade',
    parentLocationId: 'loc_town_centre',
    areaIds: ['the_arcade'],
    subAreas: [{ areaId: 'the_arcade', label: 'The Arcade Floor' }],
    visitable: true,
  },
  {
    id: 'loc_town_hall',
    name: 'Town Hall',
    shortName: 'Town Hall',
    subtitle: "Civic Square · Judge Teal's Courtroom",
    districtId: 'town_centre',
    tier: 'landmark',
    category: 'civic',
    icon: 'hall',
    x: 584,
    y: 458,
    primaryAreaId: 'town_hall',
    parentLocationId: 'loc_town_centre',
    areaIds: ['town_hall'],
    subAreas: [{ areaId: 'town_hall', label: 'Civic Hall & Courtroom' }],
    visitable: true,
  },
  {
    id: 'loc_sandy_desert',
    name: 'Sandy Desert',
    shortName: 'Sandy Desert',
    subtitle: 'Golden Dunes, Outpost Trail & Eastern Frontier Marker',
    districtId: 'sandy_outskirts',
    tier: 'landmark',
    category: 'wilderness',
    icon: 'desert',
    x: 862,
    y: 278,
    primaryAreaId: 'sandy_desert',
    parentLocationId: null,
    areaIds: ['sandy_desert'],
    subAreas: [{ areaId: 'sandy_desert', label: 'Golden Dunes' }],
    visitable: true,
  },
  {
    id: 'loc_turquoises_lab',
    name: "Turquoise's Secret Lab",
    shortName: "Turquoise's Lab",
    subtitle: 'Hidden Desert Research Bunker & Gadget Workshop',
    districtId: 'sandy_outskirts',
    tier: 'landmark',
    category: 'laboratory',
    icon: 'lab',
    x: 914,
    y: 416,
    primaryAreaId: 'turquoises_lab',
    parentLocationId: 'loc_sandy_desert',
    areaIds: ['turquoises_lab'],
    subAreas: [{ areaId: 'turquoises_lab', label: 'Main Laboratory Chamber' }],
    visitable: true,
  },
];

export const WORLD_MAP_LOCATION_BY_ID: Record<
  WorldMapLocationId,
  WorldMapLocationDefinition
> = WORLD_MAP_LOCATIONS.reduce(
  (acc, loc) => {
    acc[loc.id] = loc;
    return acc;
  },
  {} as Record<WorldMapLocationId, WorldMapLocationDefinition>
);

const AREA_TO_LOCATION_MAP: Record<AreaId, WorldMapLocationId> = (() => {
  const mapping = {} as Record<AreaId, WorldMapLocationId>;
  for (const loc of WORLD_MAP_LOCATIONS) {
    for (const areaId of loc.areaIds) {
      mapping[areaId] = loc.id;
    }
  }
  return mapping;
})();

const AREA_SUB_LABEL_MAP: Record<AreaId, string> = (() => {
  const mapping = {} as Record<AreaId, string>;
  for (const loc of WORLD_MAP_LOCATIONS) {
    for (const sub of loc.subAreas) {
      mapping[sub.areaId] = sub.label;
    }
  }
  return mapping;
})();

export function getMapLocationIdForArea(areaId: AreaId): WorldMapLocationId {
  return AREA_TO_LOCATION_MAP[areaId];
}

export function getMapLocationForArea(areaId: AreaId): WorldMapLocationDefinition {
  return WORLD_MAP_LOCATION_BY_ID[AREA_TO_LOCATION_MAP[areaId]];
}

export function getDistrictForArea(areaId: AreaId): WorldMapDistrictDefinition {
  const loc = getMapLocationForArea(areaId);
  return WORLD_MAP_DISTRICT_BY_ID[loc.districtId];
}

export function getAreaShortLabel(areaId: AreaId): string {
  return AREA_SUB_LABEL_MAP[areaId] ?? EXPLORATION_AREAS[areaId]?.name ?? areaId;
}

export function isRegisteredAreaId(value: unknown): value is AreaId {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(EXPLORATION_AREAS, value)
  );
}

/**
 * Pure, deduplicated sanitization of discovered AreaIds.
 * Ignores unknown/corrupted IDs and preserves first-seen order.
 */
export function sanitizeDiscoveredAreaIds(raw: unknown): AreaId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<AreaId>();
  const out: AreaId[] = [];
  for (const entry of raw) {
    if (isRegisteredAreaId(entry) && !seen.has(entry)) {
      seen.add(entry);
      out.push(entry);
    }
  }
  return out;
}

/**
 * Returns a new deduplicated discovered list including `areaId` (or the same
 * array contents if already discovered). Does NOT auto-discover sibling areas.
 */
export function mergeDiscoveredAreaId(
  current: readonly AreaId[],
  areaId: AreaId
): { list: AreaId[]; added: boolean } {
  if (!isRegisteredAreaId(areaId)) {
    return { list: [...current], added: false };
  }
  if (current.includes(areaId)) {
    return { list: [...current], added: false };
  }
  return { list: [...current, areaId], added: true };
}

// =============================================================================
// GRAPH-BACKED PHYSICAL TRANSITIONS & ROUTE CALCULATION
// Always derived directly from live EXPLORATION_AREAS — no duplicate edge list.
// =============================================================================

function resolveAreaRegistry(
  options?: RouteAccessOptions
): Partial<Record<AreaId, AreaDefinition>> {
  return options?.areas ?? EXPLORATION_AREAS;
}

/**
 * Collects live, accessible physical transitions leaving `areaId`.
 * Strictly excludes:
 *   - AreaExits with `targetAreaId === null` (placeholder exits)
 *   - Interactables with `actionKind === 'exit_placeholder'` (locked/unbuilt doors)
 *   - Transitions blocked by `lockedExitIds`, `lockedAreaIds`, or `isTransitionAccessible`
 *   - Bus/car transit interactables (`bus_travel`, `fast_travel`) — kept strictly separate!
 */
function isBarricadeGateUnlocked(
  areaId: AreaId,
  requiresBrokenSetPieceId: string | undefined,
  options?: RouteAccessOptions
): boolean {
  if (!requiresBrokenSetPieceId) return true;
  return Boolean(options?.persistedBrokenSetPieces?.[`${areaId}:${requiresBrokenSetPieceId}`]);
}

export function collectPhysicalAreaEdges(
  areaId: AreaId,
  options?: RouteAccessOptions
): PhysicalAreaTransitionEdge[] {
  const registry = resolveAreaRegistry(options);
  const areaDef = registry[areaId];
  if (!areaDef) return [];
  if (options?.lockedAreaIds?.has(areaId)) return [];

  const edges: PhysicalAreaTransitionEdge[] = [];

  for (const obj of areaDef.interactables) {
    if (obj.actionKind !== 'transition' || !obj.targetAreaId) {
      continue;
    }
    if (!registry[obj.targetAreaId]) continue;
    if (!isBarricadeGateUnlocked(areaId, obj.requiresBrokenSetPieceId, options)) continue;
    if (options?.lockedExitIds?.has(obj.id)) continue;
    if (options?.lockedAreaIds?.has(obj.targetAreaId)) continue;

    const edge: PhysicalAreaTransitionEdge = {
      fromAreaId: areaId,
      toAreaId: obj.targetAreaId,
      sourceId: obj.id,
      sourceKind: 'interactable',
      label: obj.label,
      x: obj.x,
    };
    if (options?.isTransitionAccessible && !options.isTransitionAccessible(edge)) {
      continue;
    }
    edges.push(edge);
  }

  for (const ex of areaDef.exits) {
    if (ex.targetAreaId === null) continue;
    if (!registry[ex.targetAreaId]) continue;
    if (!isBarricadeGateUnlocked(areaId, ex.requiresBrokenSetPieceId, options)) continue;
    if (options?.lockedExitIds?.has(ex.id)) continue;
    if (options?.lockedAreaIds?.has(ex.targetAreaId)) continue;

    const edge: PhysicalAreaTransitionEdge = {
      fromAreaId: areaId,
      toAreaId: ex.targetAreaId,
      sourceId: ex.id,
      sourceKind: 'exit',
      label: ex.label,
      x: ex.x + ex.width * 0.5,
    };
    if (options?.isTransitionAccessible && !options.isTransitionAccessible(edge)) {
      continue;
    }
    edges.push(edge);
  }

  return edges;
}

/**
 * Inspects `areaId` for placeholder or explicitly locked passages so the UI can
 * display honest locked/frontier indicators without ever routing through them.
 */
export function collectBlockedPassagesForArea(
  areaId: AreaId,
  options?: RouteAccessOptions
): BlockedPassageInfo[] {
  const registry = resolveAreaRegistry(options);
  const areaDef = registry[areaId];
  if (!areaDef) return [];

  const blocked: BlockedPassageInfo[] = [];

  for (const obj of areaDef.interactables) {
    if (obj.actionKind === 'exit_placeholder') {
      blocked.push({
        areaId,
        sourceId: obj.id,
        sourceKind: 'interactable',
        label: obj.label,
        reason: obj.noticeTitle || 'Locked / Unexplored Passage',
      });
    } else if (obj.actionKind === 'transition') {
      const barricadeLocked = !isBarricadeGateUnlocked(
        areaId,
        obj.requiresBrokenSetPieceId,
        options
      );
      const targetLocked = Boolean(
        obj.targetAreaId && options?.lockedAreaIds?.has(obj.targetAreaId)
      );
      const exitLocked = Boolean(options?.lockedExitIds?.has(obj.id));
      const predicateBlocked = Boolean(
        obj.targetAreaId &&
          options?.isTransitionAccessible &&
          !options.isTransitionAccessible({
            fromAreaId: areaId,
            toAreaId: obj.targetAreaId,
            sourceId: obj.id,
            sourceKind: 'interactable',
            label: obj.label,
            x: obj.x,
          })
      );
      if (barricadeLocked || targetLocked || exitLocked || predicateBlocked) {
        blocked.push({
          areaId,
          sourceId: obj.id,
          sourceKind: 'interactable',
          label: obj.label,
          reason: barricadeLocked ? 'Sealed by Barricade' : 'Currently Locked',
        });
      }
    }
  }

  for (const ex of areaDef.exits) {
    if (ex.targetAreaId === null) {
      blocked.push({
        areaId,
        sourceId: ex.id,
        sourceKind: 'exit',
        label: ex.label,
        reason: 'Frontier / Placeholder Exit',
      });
    } else {
      const barricadeLocked = !isBarricadeGateUnlocked(
        areaId,
        ex.requiresBrokenSetPieceId,
        options
      );
      const targetLocked = Boolean(options?.lockedAreaIds?.has(ex.targetAreaId));
      const exitLocked = Boolean(options?.lockedExitIds?.has(ex.id));
      const predicateBlocked = Boolean(
        options?.isTransitionAccessible &&
          !options.isTransitionAccessible({
            fromAreaId: areaId,
            toAreaId: ex.targetAreaId,
            sourceId: ex.id,
            sourceKind: 'exit',
            label: ex.label,
            x: ex.x + ex.width * 0.5,
          })
      );
      if (barricadeLocked || targetLocked || exitLocked || predicateBlocked) {
        blocked.push({
          areaId,
          sourceId: ex.id,
          sourceKind: 'exit',
          label: ex.label,
          reason: barricadeLocked ? 'Sealed by Barricade' : 'Currently Locked',
        });
      }
    }
  }

  return blocked;
}

/**
 * Deterministic shortest-path BFS physical walking route between two AreaIds
 * directly over live EXPLORATION_AREAS transitions.
 * Safely handles loops (e.g. Green's front yard <-> garage <-> back garden <-> living room),
 * multi-path graphs, locked exits, and placeholder exits.
 */
export function calculatePhysicalAreaRoute(
  fromAreaId: AreaId,
  toAreaId: AreaId,
  options?: RouteAccessOptions
): PhysicalAreaRouteResult {
  const registry = resolveAreaRegistry(options);
  if (!registry[fromAreaId] || !registry[toAreaId]) {
    return {
      reachable: false,
      fromAreaId,
      toAreaId,
      areaPath: [],
      steps: [],
      hopCount: 0,
      blockedReason: 'unknown_area',
    };
  }
  if (options?.lockedAreaIds?.has(fromAreaId)) {
    return {
      reachable: false,
      fromAreaId,
      toAreaId,
      areaPath: [],
      steps: [],
      hopCount: 0,
      blockedReason: 'locked_origin',
    };
  }
  if (options?.lockedAreaIds?.has(toAreaId)) {
    return {
      reachable: false,
      fromAreaId,
      toAreaId,
      areaPath: [],
      steps: [],
      hopCount: 0,
      blockedReason: 'locked_destination',
    };
  }
  if (fromAreaId === toAreaId) {
    return {
      reachable: true,
      fromAreaId,
      toAreaId,
      areaPath: [fromAreaId],
      steps: [],
      hopCount: 0,
      blockedReason: 'same_area',
    };
  }

  const visited = new Set<AreaId>([fromAreaId]);
  const parentEdge = new Map<AreaId, PhysicalAreaTransitionEdge>();
  const queue: AreaId[] = [fromAreaId];
  let head = 0;

  while (head < queue.length) {
    const current = queue[head++];
    const edges = collectPhysicalAreaEdges(current, options);
    for (const edge of edges) {
      if (visited.has(edge.toAreaId)) continue;
      visited.add(edge.toAreaId);
      parentEdge.set(edge.toAreaId, edge);

      if (edge.toAreaId === toAreaId) {
        const steps: PhysicalRouteStep[] = [];
        const areaPath: AreaId[] = [toAreaId];
        let cursor: AreaId = toAreaId;
        while (cursor !== fromAreaId) {
          const e = parentEdge.get(cursor)!;
          steps.push({
            fromAreaId: e.fromAreaId,
            toAreaId: e.toAreaId,
            sourceId: e.sourceId,
            sourceKind: e.sourceKind,
            label: e.label,
            fromLocationId: getMapLocationIdForArea(e.fromAreaId),
            toLocationId: getMapLocationIdForArea(e.toAreaId),
          });
          areaPath.push(e.fromAreaId);
          cursor = e.fromAreaId;
        }
        steps.reverse();
        areaPath.reverse();
        return {
          reachable: true,
          fromAreaId,
          toAreaId,
          areaPath,
          steps,
          hopCount: steps.length,
        };
      }

      queue.push(edge.toAreaId);
    }
  }

  return {
    reachable: false,
    fromAreaId,
    toAreaId,
    areaPath: [],
    steps: [],
    hopCount: 0,
    blockedReason: 'no_physical_path',
  };
}

/**
 * Computes the shortest live physical walking route from `fromAreaId` to any
 * accessible area inside `targetLocationId` (preferring `primaryAreaId` on ties).
 */
export function calculatePhysicalLocationRoute(
  fromAreaId: AreaId,
  targetLocationId: WorldMapLocationId,
  options?: RouteAccessOptions
): PhysicalLocationRouteResult {
  const fromLocationId = getMapLocationIdForArea(fromAreaId);
  const targetLoc = WORLD_MAP_LOCATION_BY_ID[targetLocationId];

  // Already inside the target location
  if (targetLoc.areaIds.includes(fromAreaId)) {
    const sameRoute = calculatePhysicalAreaRoute(fromAreaId, fromAreaId, options);
    return {
      fromAreaId,
      fromLocationId,
      targetLocationId,
      targetAreaId: fromAreaId,
      route: sameRoute,
    };
  }

  // Evaluate primaryAreaId first so ties naturally prefer the main entrance
  const orderedTargets: AreaId[] = [
    targetLoc.primaryAreaId,
    ...targetLoc.areaIds.filter((id) => id !== targetLoc.primaryAreaId),
  ];

  let best: PhysicalAreaRouteResult | null = null;
  let bestTargetId: AreaId = targetLoc.primaryAreaId;

  for (const candidateAreaId of orderedTargets) {
    const candidate = calculatePhysicalAreaRoute(
      fromAreaId,
      candidateAreaId,
      options
    );
    if (!candidate.reachable) continue;
    if (!best || candidate.hopCount < best.hopCount) {
      best = candidate;
      bestTargetId = candidateAreaId;
    }
  }

  if (best) {
    return {
      fromAreaId,
      fromLocationId,
      targetLocationId,
      targetAreaId: bestTargetId,
      route: best,
    };
  }

  const fallbackRoute = calculatePhysicalAreaRoute(
    fromAreaId,
    targetLoc.primaryAreaId,
    options
  );
  return {
    fromAreaId,
    fromLocationId,
    targetLocationId,
    targetAreaId: targetLoc.primaryAreaId,
    route: fallbackRoute,
  };
}

/**
 * Derives unique location-to-location physical walking connections directly
 * from the live EXPLORATION_AREAS graph.
 */
export function derivePhysicalMapConnections(
  options?: RouteAccessOptions
): WorldMapConnection[] {
  const registry = resolveAreaRegistry(options);
  const edgeMap = new Map<string, WorldMapConnection>();

  const areaIds = Object.keys(registry) as AreaId[];
  for (const areaId of areaIds) {
    const fromLoc = getMapLocationIdForArea(areaId);
    if (!fromLoc) continue;

    // Collect unrestricted edges first so we know if a physical link exists at all,
    // then mark `accessible` based on live options.
    const rawEdges = collectPhysicalAreaEdges(areaId, { areas: registry });
    const accessibleEdges = new Set(
      collectPhysicalAreaEdges(areaId, options).map(
        (e) => `${e.fromAreaId}->${e.toAreaId}:${e.sourceId}`
      )
    );

    for (const edge of rawEdges) {
      const toLoc = getMapLocationIdForArea(edge.toAreaId);
      if (!toLoc || fromLoc === toLoc) continue;
      const pair = [fromLoc, toLoc].sort() as [
        WorldMapLocationId,
        WorldMapLocationId,
      ];
      const key = `physical:${pair[0]}<->${pair[1]}`;
      const isAcc = accessibleEdges.has(
        `${edge.fromAreaId}->${edge.toAreaId}:${edge.sourceId}`
      );
      const existing = edgeMap.get(key);
      if (!existing) {
        edgeMap.set(key, {
          id: key,
          fromLocationId: pair[0],
          toLocationId: pair[1],
          kind: 'physical',
          accessible: isAcc,
        });
      } else if (isAcc) {
        existing.accessible = true;
      }
    }
  }

  return Array.from(edgeMap.values());
}

/**
 * Derives sequential transit network connections strictly separated from
 * physical walking edges:
 *   - 'bus': Route 16 Bus ordered stops
 *   - 'car': Green's Car ordered fast-travel stops
 */
export function deriveTransitMapConnections(
  mode: TransitMode,
  destinations: readonly FastTravelDestination[]
): WorldMapConnection[] {
  const seen = new Set<string>();
  const connections: WorldMapConnection[] = [];
  const orderedLocIds: WorldMapLocationId[] = [];

  for (const dest of destinations) {
    const locId = getMapLocationIdForArea(dest.areaId);
    if (!locId) continue;
    if (orderedLocIds[orderedLocIds.length - 1] !== locId) {
      orderedLocIds.push(locId);
    }
  }

  for (let i = 0; i < orderedLocIds.length - 1; i += 1) {
    const a = orderedLocIds[i];
    const b = orderedLocIds[i + 1];
    if (a === b) continue;
    const pair = [a, b].sort() as [WorldMapLocationId, WorldMapLocationId];
    const key = `${mode}:${pair[0]}<->${pair[1]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    connections.push({
      id: key,
      fromLocationId: pair[0],
      toLocationId: pair[1],
      kind: mode,
      accessible: true,
    });
  }

  return connections;
}

export function getTransitStopsForLocation(
  locationId: WorldMapLocationId,
  busDestinations: readonly FastTravelDestination[],
  carDestinations: readonly FastTravelDestination[]
): {
  busStops: FastTravelDestination[];
  carStops: FastTravelDestination[];
} {
  const loc = WORLD_MAP_LOCATION_BY_ID[locationId];
  const areaSet = new Set<AreaId>(loc.areaIds);
  return {
    busStops: busDestinations.filter((d) => areaSet.has(d.areaId)),
    carStops: carDestinations.filter((d) => areaSet.has(d.areaId)),
  };
}

/**
 * Computes all AreaIds physically reachable from `fromAreaId` under `options`.
 */
export function collectReachableAreaIds(
  fromAreaId: AreaId,
  options?: RouteAccessOptions
): Set<AreaId> {
  const registry = resolveAreaRegistry(options);
  const reachable = new Set<AreaId>();
  if (!registry[fromAreaId] || options?.lockedAreaIds?.has(fromAreaId)) {
    return reachable;
  }
  reachable.add(fromAreaId);
  const queue: AreaId[] = [fromAreaId];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    for (const edge of collectPhysicalAreaEdges(cur, options)) {
      if (!reachable.has(edge.toAreaId)) {
        reachable.add(edge.toAreaId);
        queue.push(edge.toAreaId);
      }
    }
  }
  return reachable;
}

/**
 * Pure snapshot builder for rendering the World Map interface and running
 * deterministic tests across any exploration state.
 */
export function buildWorldMapSnapshot(
  currentAreaId: AreaId,
  discoveredAreaIds: readonly AreaId[],
  busDestinations: readonly FastTravelDestination[],
  carDestinations: readonly FastTravelDestination[],
  options?: RouteAccessOptions
): WorldMapSnapshot {
  const registry = resolveAreaRegistry(options);
  const cleanDiscovered = sanitizeDiscoveredAreaIds(discoveredAreaIds);
  const discoveredSet = new Set<AreaId>(cleanDiscovered);
  // Ensure current area is treated as discovered in the live view
  if (isRegisteredAreaId(currentAreaId)) {
    discoveredSet.add(currentAreaId);
  }

  const reachableAreas = collectReachableAreaIds(currentAreaId, options);
  const currentLocationId = getMapLocationIdForArea(currentAreaId);
  const currentDistrictId = WORLD_MAP_LOCATION_BY_ID[currentLocationId].districtId;

  const locations: WorldMapLocationSnapshot[] = WORLD_MAP_LOCATIONS.map((def) => {
    const locDiscoveredAreas = def.areaIds.filter((id) => discoveredSet.has(id));
    const blockedPassages: BlockedPassageInfo[] = [];
    for (const areaId of def.areaIds) {
      blockedPassages.push(...collectBlockedPassagesForArea(areaId, options));
    }
    const accessible = def.areaIds.some(
      (id) => Boolean(registry[id]) && !options?.lockedAreaIds?.has(id)
    );
    const hasPhysicalAccessFromCurrent = def.areaIds.some((id) =>
      reachableAreas.has(id)
    );
    const { busStops, carStops } = getTransitStopsForLocation(
      def.id,
      busDestinations,
      carDestinations
    );

    return {
      def,
      isCurrent: def.id === currentLocationId,
      discovered: locDiscoveredAreas.length > 0,
      discoveredAreaIds: locDiscoveredAreas,
      discoveredAreaCount: locDiscoveredAreas.length,
      totalAreaCount: def.areaIds.length,
      accessible,
      blockedPassages,
      busStops,
      carStops,
      hasPhysicalAccessFromCurrent,
    };
  });

  const discoveredLocationCount = locations.filter((l) => l.discovered).length;
  const finalDiscovered = Array.from(discoveredSet);

  return {
    currentAreaId,
    currentLocationId,
    currentDistrictId,
    discoveredAreaIds: finalDiscovered,
    totalRegisteredAreas: Object.keys(EXPLORATION_AREAS).length,
    discoveredLocationCount,
    totalLocations: WORLD_MAP_LOCATIONS.length,
    districts: WORLD_MAP_DISTRICTS,
    locations,
    physicalConnections: derivePhysicalMapConnections(options),
    busConnections: deriveTransitMapConnections('bus', busDestinations),
    carConnections: deriveTransitMapConnections('car', carDestinations),
  };
}

/**
 * Validates world map metadata integrity against the registered EXPLORATION_AREAS.
 * Designed for automated regression tests and future Update 1A+ area additions.
 */
export function validateWorldMapIntegrity(
  areas: Record<AreaId, AreaDefinition> = EXPLORATION_AREAS
): WorldMapIntegrityIssue[] {
  const issues: WorldMapIntegrityIssue[] = [];
  const registeredIds = Object.keys(areas) as AreaId[];
  const registeredSet = new Set<AreaId>(registeredIds);
  const assignedAreas = new Map<AreaId, WorldMapLocationId>();
  const locationIds = new Set<WorldMapLocationId>(
    WORLD_MAP_LOCATIONS.map((l) => l.id)
  );

  for (const loc of WORLD_MAP_LOCATIONS) {
    if (!WORLD_MAP_DISTRICT_BY_ID[loc.districtId]) {
      issues.push({
        code: 'invalid_district',
        message: `Location ${loc.id} references unknown district ${loc.districtId}.`,
      });
    }
    if (
      loc.parentLocationId !== null &&
      (loc.parentLocationId === loc.id || !locationIds.has(loc.parentLocationId))
    ) {
      issues.push({
        code: 'invalid_parent',
        message: `Location ${loc.id} has invalid parentLocationId ${loc.parentLocationId}.`,
      });
    }
    if (!loc.areaIds.includes(loc.primaryAreaId) || !registeredSet.has(loc.primaryAreaId)) {
      issues.push({
        code: 'invalid_primary_area',
        message: `Location ${loc.id} primaryAreaId ${loc.primaryAreaId} is missing or not in areaIds.`,
      });
    }
    if (
      loc.x < 20 ||
      loc.x > WORLD_MAP_VIEWBOX.width - 20 ||
      loc.y < 20 ||
      loc.y > WORLD_MAP_VIEWBOX.height - 20
    ) {
      issues.push({
        code: 'out_of_bounds',
        message: `Location ${loc.id} coordinates (${loc.x}, ${loc.y}) lie outside viewBox.`,
      });
    }

    for (const areaId of loc.areaIds) {
      if (!registeredSet.has(areaId)) {
        issues.push({
          code: 'unknown_area',
          message: `Location ${loc.id} references unregistered areaId ${areaId}.`,
        });
        continue;
      }
      const existing = assignedAreas.get(areaId);
      if (existing) {
        issues.push({
          code: 'duplicate_area',
          message: `Area ${areaId} is assigned to both ${existing} and ${loc.id}.`,
        });
      } else {
        assignedAreas.set(areaId, loc.id);
      }
    }
  }

  for (const areaId of registeredIds) {
    if (!assignedAreas.has(areaId)) {
      issues.push({
        code: 'orphan_area',
        message: `Registered area ${areaId} is not assigned to any WorldMapLocation.`,
      });
    }
  }

  for (let i = 0; i < WORLD_MAP_LOCATIONS.length; i += 1) {
    for (let j = i + 1; j < WORLD_MAP_LOCATIONS.length; j += 1) {
      const a = WORLD_MAP_LOCATIONS[i];
      const b = WORLD_MAP_LOCATIONS[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist < 64) {
        issues.push({
          code: 'pin_collision',
          message: `Map pins ${a.id} and ${b.id} are too close (${dist.toFixed(1)}px).`,
        });
      }
    }
  }

  return issues;
}

// =============================================================================
// UPDATE 2B.1 — STRICT DISCOVERY MASKING & DESTINATION VALIDATION
// Undiscovered locations must never expose names, descriptions, icons, exact
// landmark positions, connections, or inspectable metadata to the player UI.
// =============================================================================

export interface MaskedWorldMapDistrictView {
  id: WorldDistrictId;
  discovered: boolean;
  /** Masked to "Uncharted Region" until at least one landmark in the district is discovered */
  displayLabel: string;
  /** Masked to null until discovered */
  displayDescription: string | null;
  accentColor: string;
  surfaceTint: string;
  borderTint: string;
  region: WorldMapDistrictDefinition['region'];
  discoveredLocationCount: number;
  totalLocationCount: number;
  hasUnchartedLandmarks: boolean;
}

export interface MaskedWorldMapView {
  currentAreaId: AreaId;
  currentLocationId: WorldMapLocationId;
  currentDistrictId: WorldDistrictId;
  discoveredAreaCount: number;
  totalRegisteredAreas: number;
  discoveredLocationCount: number;
  undiscoveredLocationCount: number;
  totalLocations: number;
  /** Strictly discovered locations only — undiscovered entries are completely withheld */
  visibleLocations: WorldMapLocationSnapshot[];
  /** Quick lookup map containing strictly discovered locations */
  visibleLocationById: Partial<Record<WorldMapLocationId, WorldMapLocationSnapshot>>;
  /** District panels with unvisited districts masked to neutral "Uncharted Region" */
  districts: MaskedWorldMapDistrictView[];
  /** Physical connections strictly between two discovered locations */
  visiblePhysicalConnections: WorldMapConnection[];
  /** Bus connections strictly between two discovered locations */
  visibleBusConnections: WorldMapConnection[];
  /** Car connections strictly between two discovered locations */
  visibleCarConnections: WorldMapConnection[];
}

export function isValidWorldMapLocationId(value: unknown): value is WorldMapLocationId {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(WORLD_MAP_LOCATION_BY_ID, value)
  );
}

/**
 * Checks whether a WorldMapLocationId has at least one discovered AreaId.
 */
export function isWorldMapLocationDiscovered(
  locationId: WorldMapLocationId,
  discoveredAreaIds: readonly AreaId[],
  currentAreaId?: AreaId
): boolean {
  const def = WORLD_MAP_LOCATION_BY_ID[locationId];
  if (!def) return false;
  if (currentAreaId && def.areaIds.includes(currentAreaId)) return true;
  const set = new Set<AreaId>(discoveredAreaIds);
  return def.areaIds.some((areaId) => set.has(areaId));
}

/**
 * Sanitizes a persisted activeDestinationLocationId from StorySaveData.
 * Rejects unknown IDs and undiscovered locations so stale/corrupt saves
 * never leak or route to unvisited landmarks.
 */
export function sanitizeActiveDestinationLocationId(
  rawId: unknown,
  discoveredAreaIds: readonly AreaId[],
  currentAreaId?: AreaId
): WorldMapLocationId | null {
  if (!isValidWorldMapLocationId(rawId)) return null;
  if (!isWorldMapLocationDiscovered(rawId, discoveredAreaIds, currentAreaId)) {
    return null;
  }
  if (currentAreaId && getMapLocationIdForArea(currentAreaId) === rawId) {
    return null;
  }
  return rawId;
}

/**
 * Builds the strictly discovery-masked presentation view of a WorldMapSnapshot.
 * Undiscovered locations are completely excluded from visibleLocations, connections,
 * coordinates, tooltips, icons, and inspectable records while preserving exact
 * 16-location and 39-area progress totals.
 */
export function buildMaskedWorldMapView(
  snapshot: WorldMapSnapshot
): MaskedWorldMapView {
  const visibleLocations: WorldMapLocationSnapshot[] = [];
  const visibleLocationById: Partial<Record<WorldMapLocationId, WorldMapLocationSnapshot>> = {};
  const discoveredLocSet = new Set<WorldMapLocationId>();

  for (const loc of snapshot.locations) {
    if (!loc.discovered) continue;
    discoveredLocSet.add(loc.def.id);
    // Keep only blocked passages belonging to areas the player has actually discovered
    const discoveredAreaSet = new Set<AreaId>(loc.discoveredAreaIds);
    const maskedLoc: WorldMapLocationSnapshot = {
      ...loc,
      blockedPassages: loc.blockedPassages.filter((bp) =>
        discoveredAreaSet.has(bp.areaId)
      ),
    };
    visibleLocations.push(maskedLoc);
    visibleLocationById[loc.def.id] = maskedLoc;
  }

  const filterConnections = (connections: readonly WorldMapConnection[]): WorldMapConnection[] =>
    connections.filter(
      (c) =>
        discoveredLocSet.has(c.fromLocationId) &&
        discoveredLocSet.has(c.toLocationId)
    );

  const districts: MaskedWorldMapDistrictView[] = snapshot.districts.map((dist) => {
    const distLocations = snapshot.locations.filter((l) => l.def.districtId === dist.id);
    const distDiscovered = distLocations.filter((l) => l.discovered).length;
    const isDiscovered = distDiscovered > 0;
    return {
      id: dist.id,
      discovered: isDiscovered,
      displayLabel: isDiscovered ? dist.name : 'Uncharted Region',
      displayDescription: isDiscovered ? dist.description : null,
      accentColor: isDiscovered ? dist.accentColor : '#64748B',
      surfaceTint: isDiscovered ? dist.surfaceTint : 'rgba(148, 163, 184, 0.14)',
      borderTint: isDiscovered ? dist.borderTint : 'rgba(100, 116, 139, 0.36)',
      region: dist.region,
      discoveredLocationCount: distDiscovered,
      totalLocationCount: distLocations.length,
      hasUnchartedLandmarks: distDiscovered < distLocations.length,
    };
  });

  return {
    currentAreaId: snapshot.currentAreaId,
    currentLocationId: snapshot.currentLocationId,
    currentDistrictId: snapshot.currentDistrictId,
    discoveredAreaCount: snapshot.discoveredAreaIds.length,
    totalRegisteredAreas: snapshot.totalRegisteredAreas,
    discoveredLocationCount: visibleLocations.length,
    undiscoveredLocationCount: Math.max(0, snapshot.totalLocations - visibleLocations.length),
    totalLocations: snapshot.totalLocations,
    visibleLocations,
    visibleLocationById,
    districts,
    visiblePhysicalConnections: filterConnections(snapshot.physicalConnections),
    visibleBusConnections: filterConnections(snapshot.busConnections),
    visibleCarConnections: filterConnections(snapshot.carConnections),
  };
}

/**
 * Validates whether the player is allowed to set a World Map destination marker
 * on `locationId` from the current snapshot.
 */
export function canSetWorldMapDestination(
  snapshot: WorldMapSnapshot,
  locationId: WorldMapLocationId
): { allowed: boolean; reason: string | null } {
  const loc = snapshot.locations.find((l) => l.def.id === locationId);
  if (!loc || !loc.discovered) {
    return { allowed: false, reason: 'Explore this landmark on foot before marking it as a destination.' };
  }
  if (loc.isCurrent) {
    return { allowed: false, reason: 'You are already at this location.' };
  }
  return { allowed: true, reason: null };
}

