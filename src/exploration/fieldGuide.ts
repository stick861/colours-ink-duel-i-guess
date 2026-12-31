import {
  AreaId,
  ExplorationSaveData,
  FieldGuideStampCategory,
  FieldGuideStampId,
  MoneyMilestoneId,
} from './types';

export interface FieldGuideStampDefinition {
  id: FieldGuideStampId;
  category: FieldGuideStampCategory;
  title: string;
  districtTag: string;
  hint: string;
  earnedNote: string;
  accentColor: string;
  /** Short 2-letter monogram drawn inside the ink stamp seal */
  sealCode: string;
}

export interface MoneyMilestoneDefinition {
  id: MoneyMilestoneId;
  thresholdPounds: number;
  title: string;
  description: string;
  accentColor: string;
}

export interface PersistentShortcutMetadata {
  key: string;
  kind: 'relay' | 'barricade';
  label: string;
  district: string;
}

export const DISTRICT_STAMP_REQUIREMENTS: Record<
  | 'district_greens_home'
  | 'district_school'
  | 'district_town_outskirts'
  | 'district_forest'
  | 'district_downtown',
  readonly AreaId[]
> = {
  district_greens_home: [
    'greens_living_room',
    'greens_house_upstairs',
    'greens_house_third_floor',
    'greens_front_yard',
    'greens_back_garden',
    'greens_basement',
    'greens_garage',
    'bedroom_green',
    'bedroom_blue',
    'bedroom_orange',
    'bedroom_black',
    'bedroom_purple',
    'bedroom_pink',
    'bedroom_shared_west',
    'bedroom_shared_east',
    'neighbourhood_street',
  ],
  district_school: [
    'school_grounds',
    'school_hallway',
    'classroom_year10',
    'classroom_year13',
    'classroom_detention',
  ],
  district_town_outskirts: [
    'town_centre',
    'town_hall',
    'rainbow_mart',
    'the_arcade',
    'sandy_desert',
    'turquoises_lab',
  ],
  district_forest: [
    'forest_edge_trail',
    'forest_creek_crossing',
    'forest_deep_woods',
    'forest_hollow_grotto',
    'forest_sunlit_glade',
    'forest_pine_ridge',
  ],
  district_downtown: [
    'downtown_shopping_centre',
    'downtown_civic_boulevard',
    'downtown_police_station',
    'downtown_hospital_grounds',
    'downtown_hospital_reception',
    'downtown_market_lane',
    'downtown_rooftops',
  ],
};

export const ALL_EXPLORATION_AREA_IDS: readonly AreaId[] = [
  ...DISTRICT_STAMP_REQUIREMENTS.district_greens_home,
  ...DISTRICT_STAMP_REQUIREMENTS.district_school,
  ...DISTRICT_STAMP_REQUIREMENTS.district_town_outskirts,
  ...DISTRICT_STAMP_REQUIREMENTS.district_forest,
  ...DISTRICT_STAMP_REQUIREMENTS.district_downtown,
];

export const ALL_FIELD_GUIDE_STAMPS: readonly FieldGuideStampDefinition[] = [
  // 1. Districts (5)
  {
    id: 'district_greens_home',
    category: 'districts',
    title: 'Home Turf',
    districtTag: "Green's House",
    hint: "Visit every room in Green's House, the yard, garage, basement, and Neighbourhood Street.",
    earnedNote: 'You know every creaking floorboard from the basement to the third-floor landing.',
    accentColor: '#1E8A44',
    sealCode: 'GH',
  },
  {
    id: 'district_school',
    category: 'districts',
    title: 'Hall Pass',
    districtTag: 'School',
    hint: 'Visit the School Grounds, School Hallway, and all three classrooms.',
    earnedNote: 'From Year 10 maths to the Detention Room — every corridor logged.',
    accentColor: '#1E64D8',
    sealCode: 'SC',
  },
  {
    id: 'district_town_outskirts',
    category: 'districts',
    title: 'Town & Dunes',
    districtTag: 'Town Centre',
    hint: "Visit Town Centre, Town Hall, Rainbow Mart, The Arcade, Sandy Desert, and Turquoise's Lab.",
    earnedNote: 'From Rainbow Mart aisles all the way out to the desert laboratory.',
    accentColor: '#E57A19',
    sealCode: 'TD',
  },
  {
    id: 'district_forest',
    category: 'districts',
    title: 'Woodland Ranger',
    districtTag: 'Forest District',
    hint: 'Explore all six trails, creeks, clearings, and ridges across the Forest District.',
    earnedNote: 'Every timber bridge, hollow grotto, and pine lookout mapped cleanly.',
    accentColor: '#15803D',
    sealCode: 'FD',
  },
  {
    id: 'district_downtown',
    category: 'districts',
    title: 'City Slicker',
    districtTag: 'Downtown',
    hint: 'Visit all seven Downtown streets, civic interiors, Market Lane, and the Rooftops.',
    earnedNote: 'Shopping Centre to the skyline rooftops — Downtown is wide open.',
    accentColor: '#4338CA',
    sealCode: 'DT',
  },

  // 2. Activities & Errands (7)
  {
    id: 'activity_rooftop_sprint',
    category: 'activities',
    title: 'Skyline Runner',
    districtTag: 'Downtown Rooftops',
    hint: 'Complete the timed Rooftop Sprint Course above Downtown.',
    earnedNote: 'Clean leaps across the skylights and steel beams without missing a beat.',
    accentColor: '#E11D48',
    sealCode: 'SR',
  },
  {
    id: 'activity_pine_ridge_climb',
    category: 'activities',
    title: 'Ridge Climber',
    districtTag: 'Pine Ridge',
    hint: 'Finish the Pine Ridge Trail Climb to the upper lookout.',
    earnedNote: 'Reached the summit trail marker before the timer wound down.',
    accentColor: '#15803D',
    sealCode: 'RC',
  },
  {
    id: 'activity_crate_clear',
    category: 'activities',
    title: 'Stockroom Sweep',
    districtTag: 'Town Centre',
    hint: 'Clear the Rainbow Mart delivery crates during the yard sweep challenge.',
    earnedNote: 'Stacked crates cleared out in record time — aisles back to normal.',
    accentColor: '#D97706',
    sealCode: 'SS',
  },
  {
    id: 'activity_relay_circuit',
    category: 'activities',
    title: 'Circuit Tech',
    districtTag: "Turquoise's Lab",
    hint: "Complete Turquoise's timed Relay Calibration check in the Lab.",
    earnedNote: 'Every relay calibrated without tripping a single lab breaker.',
    accentColor: '#0284C7',
    sealCode: 'CT',
  },
  {
    id: 'errand_olive_receipts',
    category: 'activities',
    title: 'Rent Receipts',
    districtTag: "Green's House",
    hint: "Help Olive track down his misplaced rent receipts around Green's House and town.",
    earnedNote: 'Paperwork sorted, rent ledger balanced, and Olive finally stopped pacing.',
    accentColor: '#65A30D',
    sealCode: 'OR',
  },
  {
    id: 'errand_bronze_flyers',
    category: 'activities',
    title: 'Wotsits Flyer Run',
    districtTag: 'Downtown',
    hint: "Post Bronze's £2 Wotsits promotional flyers along his town route.",
    earnedNote: 'Every noticeboard covered — Bronze swears sales are about to skyrocket.',
    accentColor: '#C2410C',
    sealCode: 'WF',
  },
  {
    id: 'errand_silver_coffee',
    category: 'activities',
    title: 'Beat Patrol Brew',
    districtTag: 'Police Station',
    hint: "Deliver Silver's doughnut-break coffee order across Downtown to the Police Station.",
    earnedNote: 'Warm cups delivered on schedule before the shift briefing started.',
    accentColor: '#64748B',
    sealCode: 'BP',
  },

  // 3. Environmental Discoveries (8)
  {
    id: 'discovery_fireplace_form',
    category: 'discoveries',
    title: 'Charred Application',
    districtTag: "Green's Living Room",
    hint: "Inspect near the hearth in Green's Living Room for a familiar singed scrap.",
    earnedNote: "Green's old paper police form — slightly toasted courtesy of Black.",
    accentColor: '#B45309',
    sealCode: 'CA',
  },
  {
    id: 'discovery_garage_sketches',
    category: 'discoveries',
    title: 'Garage Blueprints',
    districtTag: "Green's Garage",
    hint: "Check the workbench shelves inside Green's Garage.",
    earnedNote: 'Half-finished contraption notes and chalk sketches tucked behind the toolbox.',
    accentColor: '#0F766E',
    sealCode: 'GB',
  },
  {
    id: 'discovery_detention_tally',
    category: 'discoveries',
    title: 'Detention Wall Tally',
    districtTag: 'Detention Room',
    hint: 'Look closely along the back wall of the School Detention Room.',
    earnedNote: 'Row after row of chalk marks left by repeat visitors.',
    accentColor: '#475569',
    sealCode: 'DW',
  },
  {
    id: 'discovery_lab_chalkboard',
    category: 'discoveries',
    title: 'Lab Equation Notes',
    districtTag: "Turquoise's Lab",
    hint: "Examine the crowded side notes in Turquoise's Lab.",
    earnedNote: 'Tightly packed colour-frequency doodles alongside tea mug rings.',
    accentColor: '#0E7490',
    sealCode: 'LE',
  },
  {
    id: 'discovery_grotto_carving',
    category: 'discoveries',
    title: 'Hollow Grotto Carving',
    districtTag: 'Hollow Grotto',
    hint: 'Search the sheltered stonework inside the Forest Hollow Grotto.',
    earnedNote: 'An old hiker mark carved neatly beneath the moss.',
    accentColor: '#166534',
    sealCode: 'HG',
  },
  {
    id: 'discovery_ridge_viewfinder',
    category: 'discoveries',
    title: 'Ridge Horizon View',
    districtTag: 'Pine Ridge',
    hint: 'Inspect the quiet lookout marker perched high on Pine Ridge.',
    earnedNote: 'Clear line of sight all the way from the woods back to Downtown.',
    accentColor: '#0369A1',
    sealCode: 'RV',
  },
  {
    id: 'discovery_market_billboard',
    category: 'discoveries',
    title: 'Vintage Wotsits Poster',
    districtTag: 'Market Lane',
    hint: 'Spot a weathered promotional poster tucked along Market Lane.',
    earnedNote: 'An early £2 Wotsits flyer with hand-drawn starbursts around the price.',
    accentColor: '#EA580C',
    sealCode: 'VP',
  },
  {
    id: 'discovery_rooftop_antenna',
    category: 'discoveries',
    title: 'Rooftop Broadcast Log',
    districtTag: 'Downtown Rooftops',
    hint: 'Check the broadcast equipment tucked up on Downtown Rooftops.',
    earnedNote: "Maroon's grumpy local-news notes clipped to the rooftop aerial.",
    accentColor: '#9F1239',
    sealCode: 'RB',
  },

  // 4. Street Stories / Random Encounters (4)
  {
    id: 'encounter_first',
    category: 'encounters',
    title: 'First Detour',
    districtTag: 'Anywhere',
    hint: 'Step into and resolve your first Random Encounter while exploring.',
    earnedNote: 'Stopped to see what the commotion was — never a quiet walk in this town.',
    accentColor: '#7C3AED',
    sealCode: 'D1',
  },
  {
    id: 'encounter_five',
    category: 'encounters',
    title: 'Town Talk',
    districtTag: 'Anywhere',
    hint: 'Resolve 5 distinct Random Encounters across the world.',
    earnedNote: 'Half the neighbourhood already has a story about running into you.',
    accentColor: '#9333EA',
    sealCode: 'D5',
  },
  {
    id: 'encounter_ten',
    category: 'encounters',
    title: 'Local Legend',
    districtTag: 'Anywhere',
    hint: 'Resolve 10 distinct Random Encounters across the districts.',
    earnedNote: 'Wherever trouble or banter breaks out, you always seem to turn the corner.',
    accentColor: '#C026D3',
    sealCode: '10',
  },
  {
    id: 'encounter_fifteen',
    category: 'encounters',
    title: 'Word Around Town',
    districtTag: 'Anywhere',
    hint: 'Resolve 15 distinct Random Encounters across the districts.',
    earnedNote: 'From Green’s street to the forest trails and Downtown — you have seen it all.',
    accentColor: '#DB2777',
    sealCode: '15',
  },
];

export const ALL_MONEY_MILESTONES: readonly MoneyMilestoneDefinition[] = [
  {
    id: 'milestone_25',
    thresholdPounds: 25,
    title: 'Pocket Change',
    description: 'Enough for a stack of Rainbow Mart snacks.',
    accentColor: '#16A34A',
  },
  {
    id: 'milestone_75',
    thresholdPounds: 75,
    title: 'Waffle Fund',
    description: 'Covers a whole week of kitchen waffles and arcade tokens.',
    accentColor: '#0284C7',
  },
  {
    id: 'milestone_150',
    thresholdPounds: 150,
    title: 'Town Regular',
    description: 'Halfway to covering any unexpected town fines.',
    accentColor: '#D97706',
  },
  {
    id: 'milestone_300',
    thresholdPounds: 300,
    title: 'Bail Fund Ready!',
    description: "Exact change for Black's infamous £300 Rainbow Mart fine.",
    accentColor: '#7C3AED',
  },
];

export const PERSISTENT_SHORTCUT_CATALOG: readonly PersistentShortcutMetadata[] = [
  {
    key: 'forest_creek_crossing:creek_timber_winch',
    kind: 'relay',
    label: 'Creek Timber Winch Bridge',
    district: 'Forest District',
  },
  {
    key: 'forest_creek_crossing:creek_dry_root_barricade',
    kind: 'barricade',
    label: 'Creek Dry Root Barricade',
    district: 'Forest District',
  },
  {
    key: 'downtown_market_lane:market_gantry_relay',
    kind: 'relay',
    label: 'Market Lane Gantry Lift',
    district: 'Downtown',
  },
  {
    key: 'downtown_rooftops:rooftops_crane_relay',
    kind: 'relay',
    label: 'Rooftops Crane Bridge',
    district: 'Downtown',
  },
  {
    key: 'school_grounds:school_courtyard_gate_relay',
    kind: 'relay',
    label: 'School Courtyard Awning Bridge',
    district: 'COLOURS High',
  },
  {
    key: 'downtown_shopping_centre:shopping_atrium_lift_relay',
    kind: 'relay',
    label: 'Shopping Centre Atrium Skybridge',
    district: 'Downtown',
  },
  {
    key: 'downtown_hospital_grounds:hospital_maintenance_barricade',
    kind: 'barricade',
    label: 'Hospital Grounds Barricade',
    district: 'Downtown',
  },
  {
    key: 'forest_sunlit_glade:glade_canopy_winch',
    kind: 'relay',
    label: 'Sunlit Glade Canopy Bridge',
    district: 'Forest District',
  },
];

export const VALID_FIELD_GUIDE_STAMP_IDS = new Set<FieldGuideStampId>(
  ALL_FIELD_GUIDE_STAMPS.map((stamp) => stamp.id)
);

export const VALID_MONEY_MILESTONE_IDS = new Set<MoneyMilestoneId>(
  ALL_MONEY_MILESTONES.map((milestone) => milestone.id)
);

export const VALID_EXPLORATION_AREA_IDS = new Set<AreaId>(ALL_EXPLORATION_AREA_IDS);

export function formatPounds(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.floor(amount)) : 0;
  return `£${safe.toLocaleString('en-GB')}`;
}

export function getFieldGuideStampById(
  id: FieldGuideStampId
): FieldGuideStampDefinition | undefined {
  return ALL_FIELD_GUIDE_STAMPS.find((stamp) => stamp.id === id);
}

export function getMoneyMilestoneById(
  id: MoneyMilestoneId
): MoneyMilestoneDefinition | undefined {
  return ALL_MONEY_MILESTONES.find((milestone) => milestone.id === id);
}

export function getNextMoneyMilestone(
  lifetimePoundsEarned: number,
  unlockedIds: readonly MoneyMilestoneId[]
): MoneyMilestoneDefinition | null {
  const unlockedSet = new Set(unlockedIds);
  for (const milestone of ALL_MONEY_MILESTONES) {
    if (!unlockedSet.has(milestone.id) || lifetimePoundsEarned < milestone.thresholdPounds) {
      return milestone;
    }
  }
  return null;
}

export function evaluateDistrictStamps(
  visitedAreaIds: readonly AreaId[]
): FieldGuideStampId[] {
  const visited = new Set<AreaId>(visitedAreaIds);
  const earned: FieldGuideStampId[] = [];
  (
    Object.entries(DISTRICT_STAMP_REQUIREMENTS) as Array<
      [keyof typeof DISTRICT_STAMP_REQUIREMENTS, readonly AreaId[]]
    >
  ).forEach(([stampId, requiredAreas]) => {
    if (requiredAreas.every((areaId) => visited.has(areaId))) {
      earned.push(stampId);
    }
  });
  return earned;
}

export function evaluateEncounterStamps(
  completedEncounterCount: number
): FieldGuideStampId[] {
  const earned: FieldGuideStampId[] = [];
  if (completedEncounterCount >= 1) earned.push('encounter_first');
  if (completedEncounterCount >= 5) earned.push('encounter_five');
  if (completedEncounterCount >= 10) earned.push('encounter_ten');
  if (completedEncounterCount >= 15) earned.push('encounter_fifteen');
  return earned;
}

export function evaluateMoneyMilestones(
  lifetimePoundsEarned: number
): MoneyMilestoneId[] {
  return ALL_MONEY_MILESTONES.filter(
    (milestone) => lifetimePoundsEarned >= milestone.thresholdPounds
  ).map((milestone) => milestone.id);
}

export interface DerivedSyncResult {
  save: ExplorationSaveData;
  newlyEarnedStamps: FieldGuideStampId[];
  newlyEarnedMilestones: MoneyMilestoneId[];
}

/**
 * Reconciles derived district stamps, encounter stamps, and money milestones
 * cleanly from the current ExplorationSaveData without mutating the input.
 */
export function syncDerivedFieldGuideProgress(
  input: ExplorationSaveData
): DerivedSyncResult {
  const existingStamps = new Set<FieldGuideStampId>(input.fieldGuideStamps);
  const existingMilestones = new Set<MoneyMilestoneId>(input.unlockedMoneyMilestones);

  const derivedStamps: FieldGuideStampId[] = [
    ...evaluateDistrictStamps(input.visitedExplorationAreaIds),
    ...evaluateEncounterStamps(input.completedEncounterIds.length),
  ];

  const newlyEarnedStamps: FieldGuideStampId[] = [];
  const nextStamps = [...input.fieldGuideStamps];
  for (const stampId of derivedStamps) {
    if (!existingStamps.has(stampId)) {
      existingStamps.add(stampId);
      nextStamps.push(stampId);
      newlyEarnedStamps.push(stampId);
    }
  }

  const derivedMilestones = evaluateMoneyMilestones(input.lifetimePoundsEarned);
  const newlyEarnedMilestones: MoneyMilestoneId[] = [];
  const nextMilestones = [...input.unlockedMoneyMilestones];
  for (const milestoneId of derivedMilestones) {
    if (!existingMilestones.has(milestoneId)) {
      existingMilestones.add(milestoneId);
      nextMilestones.push(milestoneId);
      newlyEarnedMilestones.push(milestoneId);
    }
  }

  if (newlyEarnedStamps.length === 0 && newlyEarnedMilestones.length === 0) {
    return {
      save: input,
      newlyEarnedStamps: [],
      newlyEarnedMilestones: [],
    };
  }

  return {
    save: {
      ...input,
      fieldGuideStamps: nextStamps,
      unlockedMoneyMilestones: nextMilestones,
    },
    newlyEarnedStamps,
    newlyEarnedMilestones,
  };
}
