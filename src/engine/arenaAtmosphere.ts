import {
  ArenaTheme,
  ArenaTimeOfDay,
  ArenaTimePreference,
  ArenaWeather,
  ArenaWeatherPreference,
  WeatherAudioBed,
} from './types';
import {
  formatWorldClock,
  isOutdoorExplorationArea,
  normalizeWorldDay,
  normalizeWorldMinutes,
  WORLD_MINUTES_PER_DAY,
} from '../exploration/worldTime';
import type { AreaId } from '../exploration/types';

export interface ArenaEnvironmentMeta {
  id: ArenaTheme;
  label: string;
  shortLabel: string;
  isIndoor: boolean;
  hasWindows: boolean;
  defaultWeather: ArenaWeather;
  swatchTop: string;
  swatchBottom: string;
}

export const ALL_ARENA_THEMES: readonly ArenaTheme[] = [
  'warm_room',
  'neighbourhood_street',
  'bright_sky',
  'school_hallway',
  'detention_classroom',
  'school_grounds',
  'brick_yard',
  'town_centre',
  'town_hall',
  'shopping_centre',
  'the_arcade',
  'sandy_desert',
  'turquoises_lab',
  'forest_glade',
  'downtown_rooftops',
] as const;

export const ARENA_ENVIRONMENT_META: Record<ArenaTheme, ArenaEnvironmentMeta> = {
  warm_room: {
    id: 'warm_room',
    label: 'Warm Brown Room',
    shortLabel: 'House',
    isIndoor: true,
    hasWindows: true,
    defaultWeather: 'clear',
    swatchTop: '#C99664',
    swatchBottom: '#6D4221',
  },
  neighbourhood_street: {
    id: 'neighbourhood_street',
    label: 'Oak Lane',
    shortLabel: 'Oak Lane',
    isIndoor: false,
    hasWindows: false,
    defaultWeather: 'clear',
    swatchTop: '#60A5FA',
    swatchBottom: '#475569',
  },
  bright_sky: {
    id: 'bright_sky',
    label: 'Bright Sky & Grass',
    shortLabel: 'Yard',
    isIndoor: false,
    hasWindows: false,
    defaultWeather: 'clear',
    swatchTop: '#63B5FA',
    swatchBottom: '#38C24E',
  },
  school_hallway: {
    id: 'school_hallway',
    label: 'School Hallway',
    shortLabel: 'Hallway',
    isIndoor: true,
    hasWindows: false,
    defaultWeather: 'clear',
    swatchTop: '#C5D0DB',
    swatchBottom: '#A8A59C',
  },
  detention_classroom: {
    id: 'detention_classroom',
    label: 'Room 106 Detention',
    shortLabel: 'Room 106',
    isIndoor: true,
    hasWindows: true,
    defaultWeather: 'clear',
    swatchTop: '#335C49',
    swatchBottom: '#C7B89E',
  },
  school_grounds: {
    id: 'school_grounds',
    label: 'School Grounds',
    shortLabel: 'School',
    isIndoor: false,
    hasWindows: false,
    defaultWeather: 'clear',
    swatchTop: '#B94E3E',
    swatchBottom: '#5B6472',
  },
  brick_yard: {
    id: 'brick_yard',
    label: 'Brick Yard & Fence',
    shortLabel: 'Brick Yard',
    isIndoor: false,
    hasWindows: false,
    defaultWeather: 'clear',
    swatchTop: '#9A5134',
    swatchBottom: '#4C525C',
  },
  town_centre: {
    id: 'town_centre',
    label: 'Civic Square',
    shortLabel: 'Civic Sq.',
    isIndoor: false,
    hasWindows: false,
    defaultWeather: 'clear',
    swatchTop: '#7EC4FA',
    swatchBottom: '#C8C3B8',
  },
  town_hall: {
    id: 'town_hall',
    label: 'Town Hall Court',
    shortLabel: 'Town Hall',
    isIndoor: true,
    hasWindows: true,
    defaultWeather: 'clear',
    swatchTop: '#0F766E',
    swatchBottom: '#8B5A2B',
  },
  shopping_centre: {
    id: 'shopping_centre',
    label: 'Shopping Centre',
    shortLabel: 'Mall',
    isIndoor: true,
    hasWindows: true,
    defaultWeather: 'clear',
    swatchTop: '#38BDF8',
    swatchBottom: '#CBD5E1',
  },
  the_arcade: {
    id: 'the_arcade',
    label: 'The Arcade',
    shortLabel: 'Arcade',
    isIndoor: true,
    hasWindows: true,
    defaultWeather: 'clear',
    swatchTop: '#31255A',
    swatchBottom: '#C8D0DC',
  },
  sandy_desert: {
    id: 'sandy_desert',
    label: 'Sandy Desert',
    shortLabel: 'Desert',
    isIndoor: false,
    hasWindows: false,
    defaultWeather: 'clear',
    swatchTop: '#88B4FA',
    swatchBottom: '#DFAC5C',
  },
  turquoises_lab: {
    id: 'turquoises_lab',
    label: "Turquoise's Lab",
    shortLabel: 'Lab',
    isIndoor: true,
    hasWindows: true,
    defaultWeather: 'clear',
    swatchTop: '#24B8A8',
    swatchBottom: '#8FA6AE',
  },
  forest_glade: {
    id: 'forest_glade',
    label: 'Mossy Forest Glade',
    shortLabel: 'Forest',
    isIndoor: false,
    hasWindows: false,
    defaultWeather: 'clear',
    swatchTop: '#2D6A4F',
    swatchBottom: '#52B788',
  },
  downtown_rooftops: {
    id: 'downtown_rooftops',
    label: 'Downtown Rooftops',
    shortLabel: 'Rooftops',
    isIndoor: false,
    hasWindows: false,
    defaultWeather: 'clear',
    swatchTop: '#4F6D9A',
    swatchBottom: '#64748B',
  },
};

export const ARENA_TIME_OPTIONS: readonly {
  id: ArenaTimePreference;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'auto', label: 'Auto Time', shortLabel: 'Auto' },
  { id: 'morning', label: 'Morning', shortLabel: 'Morning' },
  { id: 'day', label: 'Daytime', shortLabel: 'Day' },
  { id: 'dusk', label: 'Dusk', shortLabel: 'Dusk' },
  { id: 'night', label: 'Night', shortLabel: 'Night' },
];

export const ARENA_WEATHER_OPTIONS: readonly {
  id: ArenaWeatherPreference;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'auto', label: 'Auto Weather', shortLabel: 'Auto' },
  { id: 'clear', label: 'Clear', shortLabel: 'Clear' },
  { id: 'overcast', label: 'Overcast', shortLabel: 'Cloudy' },
  { id: 'rain', label: 'Rain', shortLabel: 'Rain' },
  { id: 'storm', label: 'Storm', shortLabel: 'Storm' },
  { id: 'fog', label: 'Fog / Haze', shortLabel: 'Fog' },
  { id: 'sandstorm', label: 'Sandstorm', shortLabel: 'Wind' },
];

export function isIndoorArena(theme: ArenaTheme): boolean {
  return ARENA_ENVIRONMENT_META[theme].isIndoor;
}

export function arenaHasWindows(theme: ArenaTheme): boolean {
  return ARENA_ENVIRONMENT_META[theme].hasWindows;
}

export const VALID_ARENA_WEATHERS = new Set<ArenaWeather>([
  'clear',
  'overcast',
  'rain',
  'storm',
  'fog',
  'sandstorm',
]);

export function isValidArenaWeather(value: unknown): value is ArenaWeather {
  return typeof value === 'string' && VALID_ARENA_WEATHERS.has(value as ArenaWeather);
}

export function getWeatherDisplayLabel(weather: ArenaWeather): string {
  switch (weather) {
    case 'clear':
      return 'Clear';
    case 'overcast':
      return 'Overcast';
    case 'rain':
      return 'Rain';
    case 'storm':
      return 'Storm';
    case 'fog':
      return 'Fog';
    case 'sandstorm':
      return 'Sandstorm';
  }
}

export function getWeatherShortLabel(weather: ArenaWeather): string {
  switch (weather) {
    case 'clear':
      return 'Clear';
    case 'overcast':
      return 'Cloudy';
    case 'rain':
      return 'Rain';
    case 'storm':
      return 'Storm';
    case 'fog':
      return 'Fog';
    case 'sandstorm':
      return 'Wind';
  }
}

/**
 * Canonical exploration area representing each combat ArenaTheme.
 * Used by Post-Game Boss Rematches so boss arena weather reflects that arena's
 * home district instead of inheriting whichever biome the player stood in when
 * opening the Rematch Theater.
 */
export const CANONICAL_AREA_FOR_ARENA_THEME: Readonly<Record<ArenaTheme, AreaId>> = {
  warm_room: 'greens_living_room',
  neighbourhood_street: 'neighbourhood_street',
  bright_sky: 'greens_front_yard',
  school_hallway: 'school_hallway',
  detention_classroom: 'classroom_detention',
  school_grounds: 'school_grounds',
  brick_yard: 'school_grounds',
  town_centre: 'town_centre',
  town_hall: 'town_hall',
  shopping_centre: 'downtown_shopping_centre',
  the_arcade: 'the_arcade',
  sandy_desert: 'sandy_desert',
  turquoises_lab: 'turquoises_lab',
  forest_glade: 'forest_sunlit_glade',
  downtown_rooftops: 'downtown_rooftops',
};

export function getCanonicalAreaIdForArenaTheme(theme: ArenaTheme): AreaId {
  return CANONICAL_AREA_FOR_ARENA_THEME[theme];
}

/**
 * Maps exploration worldMinutes into the 4 combat ArenaTimeOfDay bands, aligned
 * with Free Roam's visual Dawn (05:30–07:29) and Golden Hour (16:15–18:59) bands
 * so entering a fight never snaps abruptly from sunset back to midday.
 */
export function mapWorldMinutesToArenaTime(worldMinutes: number): ArenaTimeOfDay {
  const m = normalizeWorldMinutes(worldMinutes);
  if (m >= 330 && m < 720) return 'morning'; // 05:30 - 11:59 (Dawn + Morning)
  if (m >= 720 && m < 975) return 'day'; // 12:00 - 16:14 (Clear Afternoon)
  if (m >= 975 && m < 1260) return 'dusk'; // 16:15 - 20:59 (Golden Hour + Dusk Twilight)
  return 'night'; // 21:00 - 05:29 (Night)
}

/**
 * Deterministic, area-aware open-world weather schedule.
 * - Day 1 Morning (the fresh campaign baseline) is always crisp 'clear'.
 * - Subsequent 3-hour weather blocks cycle naturally with area-appropriate flavours
 *   (Sandy Desert favours clear/sandstorm/overcast; Forest favours clear/fog/rain;
 *   Town & Suburbs favour clear/overcast/rain/storm).
 */
export function deriveOpenWorldWeather(
  worldDay: number,
  worldMinutes: number,
  areaId: AreaId
): ArenaWeather {
  const day = normalizeWorldDay(worldDay);
  const mins = normalizeWorldMinutes(worldMinutes);

  // Fresh start Day 1 morning stays bright & clear
  if (day === 1 && mins >= 360 && mins < 780) {
    return 'clear';
  }

  const blockIndex = Math.floor(mins / 180); // 8 blocks per day (3 hours each)
  const seed = Math.abs(day * 13 + blockIndex * 7);

  if (areaId === 'sandy_desert') {
    // Keep Sandy Desert crisp & clear by default during nighttime Stargazing hours (20:00–05:29)
    // so Turquoise's nightly Desert Stargazing dynamic event matches the sky unless overridden.
    if (mins >= 20 * 60 || mins < 5 * 60 + 30) {
      return 'clear';
    }
    const desertCycle: readonly ArenaWeather[] = [
      'clear',
      'clear',
      'sandstorm',
      'clear',
      'overcast',
      'sandstorm',
      'clear',
      'fog',
    ];
    return desertCycle[seed % desertCycle.length];
  }

  if (areaId.startsWith('forest_')) {
    const forestCycle: readonly ArenaWeather[] = [
      'clear',
      'fog',
      'overcast',
      'rain',
      'clear',
      'fog',
      'storm',
      'clear',
    ];
    return forestCycle[seed % forestCycle.length];
  }

  const townCycle: readonly ArenaWeather[] = [
    'clear',
    'clear',
    'overcast',
    'rain',
    'clear',
    'overcast',
    'storm',
    'fog',
  ];
  return townCycle[seed % townCycle.length];
}

export interface ExplorationWeatherSnapshot {
  isIndoor: boolean;
  isOutdoor: boolean;
  /** The active outside weather for this district (or manual override). */
  outdoorWeather: ArenaWeather;
  /** Strictly 'clear' on all 25 indoor areas; equals outdoorWeather on all 15 outdoor areas. */
  effectiveWeather: ArenaWeather;
  /** Manual override set by the player, or null when running on automatic schedule. */
  overrideWeather: ArenaWeather | null;
  isOverridden: boolean;
  /** Active Free Roam Web Audio weather bed (strictly 'none' indoors). */
  weatherAudioBed: WeatherAudioBed;
  label: string;
  shortLabel: string;
  outdoorLabel: string;
  nextWeather: ArenaWeather;
  nextWeatherLabel: string;
  nextWeatherClockLabel: string;
}

/**
 * Resolves the live Free Roam weather state, indoor suppression, audio bed, and
 * next 3-hour weather forecast block for any exploration area and clock state.
 */
export function resolveExplorationWeather(opts: {
  worldDay: number;
  worldMinutes: number;
  areaId: AreaId;
  explicitWorldWeather?: ArenaWeather | null;
}): ExplorationWeatherSnapshot {
  const day = normalizeWorldDay(opts.worldDay);
  const mins = normalizeWorldMinutes(opts.worldMinutes);
  const isIndoor = !isOutdoorExplorationArea(opts.areaId);
  const overrideWeather: ArenaWeather | null = isValidArenaWeather(opts.explicitWorldWeather)
    ? opts.explicitWorldWeather
    : null;
  const outdoorWeather: ArenaWeather =
    overrideWeather ?? deriveOpenWorldWeather(day, mins, opts.areaId);
  const effectiveWeather: ArenaWeather = isIndoor ? 'clear' : outdoorWeather;

  let weatherAudioBed: WeatherAudioBed = 'none';
  if (!isIndoor) {
    if (effectiveWeather === 'rain') weatherAudioBed = 'rain';
    else if (effectiveWeather === 'storm') weatherAudioBed = 'storm';
    else if (effectiveWeather === 'sandstorm') weatherAudioBed = 'wind';
  }

  // Next 3-hour weather block forecast
  const nextBlockStartRaw = (Math.floor(mins / 180) + 1) * 180;
  const nextBlockDay = nextBlockStartRaw >= WORLD_MINUTES_PER_DAY ? normalizeWorldDay(day + 1) : day;
  const nextBlockMinutes = nextBlockStartRaw % WORLD_MINUTES_PER_DAY;
  const nextWeather: ArenaWeather =
    overrideWeather ?? deriveOpenWorldWeather(nextBlockDay, nextBlockMinutes, opts.areaId);

  return {
    isIndoor,
    isOutdoor: !isIndoor,
    outdoorWeather,
    effectiveWeather,
    overrideWeather,
    isOverridden: overrideWeather !== null,
    weatherAudioBed,
    label: isIndoor ? 'Indoors' : getWeatherDisplayLabel(effectiveWeather),
    shortLabel: isIndoor ? 'Indoors' : getWeatherShortLabel(effectiveWeather),
    outdoorLabel: getWeatherDisplayLabel(outdoorWeather),
    nextWeather,
    nextWeatherLabel: getWeatherDisplayLabel(nextWeather),
    nextWeatherClockLabel: formatWorldClock(nextBlockMinutes),
  };
}

export interface ResolvedArenaAtmosphere {
  arenaTheme: ArenaTheme;
  isIndoor: boolean;
  hasWindows: boolean;
  timeOfDay: ArenaTimeOfDay;
  requestedWeather: ArenaWeather;
  /** Strictly 'clear' for indoor arenas so outdoor precipitation never renders inside! */
  effectiveWeather: ArenaWeather;
  weatherAudioBed: WeatherAudioBed;
}

export function resolveArenaAtmosphere(opts: {
  arenaTheme: ArenaTheme;
  timeOfDay?: ArenaTimeOfDay;
  weather?: ArenaWeather;
}): ResolvedArenaAtmosphere {
  const meta = ARENA_ENVIRONMENT_META[opts.arenaTheme];
  const timeOfDay: ArenaTimeOfDay = opts.timeOfDay ?? 'day';
  const requestedWeather: ArenaWeather = opts.weather ?? meta.defaultWeather;
  const effectiveWeather: ArenaWeather = meta.isIndoor ? 'clear' : requestedWeather;

  let weatherAudioBed: WeatherAudioBed = 'none';
  if (!meta.isIndoor) {
    if (effectiveWeather === 'rain') weatherAudioBed = 'rain';
    else if (effectiveWeather === 'storm') weatherAudioBed = 'storm';
    else if (effectiveWeather === 'sandstorm') weatherAudioBed = 'wind';
  }

  return {
    arenaTheme: opts.arenaTheme,
    isIndoor: meta.isIndoor,
    hasWindows: meta.hasWindows,
    timeOfDay,
    requestedWeather,
    effectiveWeather,
    weatherAudioBed,
  };
}

/**
 * Resolves Versus / Arcade / Lab UI preferences ('auto' -> sensible per-arena defaults)
 * into concrete combat time-of-day and weather values.
 */
export function resolveMatchAtmosphereFromPreferences(opts: {
  arenaTheme: ArenaTheme;
  timePreference: ArenaTimePreference;
  weatherPreference: ArenaWeatherPreference;
}): { arenaTimeOfDay: ArenaTimeOfDay; arenaWeather: ArenaWeather } {
  const meta = ARENA_ENVIRONMENT_META[opts.arenaTheme];
  const arenaTimeOfDay: ArenaTimeOfDay =
    opts.timePreference === 'auto' ? 'day' : opts.timePreference;
  const arenaWeather: ArenaWeather =
    opts.weatherPreference === 'auto' ? meta.defaultWeather : opts.weatherPreference;
  return { arenaTimeOfDay, arenaWeather };
}

/**
 * Syncs open-world clock & weather directly into combat match creation for
 * Story Fights, Post-Game Boss Rematches, and Open-World Quick Spars.
 */
export function resolveExplorationCombatAtmosphere(opts: {
  worldMinutes: number;
  worldDay: number;
  areaId: AreaId;
  arenaTheme: ArenaTheme;
  explicitWorldWeather?: ArenaWeather | null;
}): ResolvedArenaAtmosphere {
  const timeOfDay = mapWorldMinutesToArenaTime(opts.worldMinutes);
  const worldWeather =
    opts.explicitWorldWeather ?? deriveOpenWorldWeather(opts.worldDay, opts.worldMinutes, opts.areaId);
  return resolveArenaAtmosphere({
    arenaTheme: opts.arenaTheme,
    timeOfDay,
    weather: worldWeather,
  });
}

export interface ArenaSkyPalette {
  /** 4 crisp flat comic-ink sky bands from zenith (top) to horizon (bottom) */
  bandTop: string;
  bandUpper: string;
  bandMid: string;
  bandHorizon: string;
  sunVisible: boolean;
  sunColor: string;
  sunHaloColor: string;
  moonVisible: boolean;
  moonColor: string;
  starAlpha: number;
  cloudColor: string;
  cloudShadowColor: string;
  cloudAlpha: number;
  cloudCount: number;
  /** Subtle outdoor ambient grade over world props (never darkens fighters into mud) */
  propTintColor: string;
  propTintAlpha: number;
  /** Window sky top/bottom used by indoor windows & skylights */
  windowSkyTop: string;
  windowSkyBottom: string;
  /** Warmth (0..1) for outdoor streetlamps, house windows, and subtle indoor evening glow */
  lampGlowAlpha: number;
  interiorAmbienceColor: string;
  interiorAmbienceAlpha: number;
  /** Weather-specific flat streak / haze colours tuned for fighter legibility */
  rainStreakColor: string;
  puddleRippleColor: string;
  fogColor: string;
  fogAlpha: number;
  sandColor: string;
  sandAlpha: number;
}

/**
 * Returns crisp, high-contrast comic-ink sky & atmosphere palettes for every
 * (timeOfDay × weather × arenaTheme) combination.
 *
 * Readability guarantee:
 * - Night horizons stay in rich mid-slate indigo (#3B5788..#4C6B9E) so pure #000000 Black
 *   pops sharply while upper skies stay deep (#1A2746) so pure #FFFFFF White pops cleanly.
 * - Fog uses cool blue-grey (#8FA3BA) at controlled opacity so White is never swallowed.
 */
export function getArenaSkyPalette(
  timeOfDay: ArenaTimeOfDay,
  weather: ArenaWeather,
  arenaTheme: ArenaTheme
): ArenaSkyPalette {
  const isDesert = arenaTheme === 'sandy_desert';

  // Base clear palettes per time of day
  let base: ArenaSkyPalette;
  if (timeOfDay === 'morning') {
    base = {
      bandTop: '#56A6F5',
      bandUpper: '#7DC3FA',
      bandMid: '#B5E0FD',
      bandHorizon: isDesert ? '#FDE4AF' : '#FBEEC4',
      sunVisible: true,
      sunColor: '#FFE066',
      sunHaloColor: 'rgba(255, 224, 102, 0.32)',
      moonVisible: false,
      moonColor: '#FEF9C3',
      starAlpha: 0,
      cloudColor: '#FFFDF5',
      cloudShadowColor: '#DBEAFE',
      cloudAlpha: 0.9,
      cloudCount: 4,
      propTintColor: '#FEF3C7',
      propTintAlpha: 0.05,
      windowSkyTop: '#7CC3FA',
      windowSkyBottom: '#FCE8B6',
      lampGlowAlpha: 0.12,
      interiorAmbienceColor: '#FEF3C7',
      interiorAmbienceAlpha: 0.03,
      rainStreakColor: 'rgba(71, 109, 148, 0.62)',
      puddleRippleColor: 'rgba(186, 230, 253, 0.58)',
      fogColor: '#94A8BE',
      fogAlpha: 0,
      sandColor: '#E0A44B',
      sandAlpha: 0,
    };
  } else if (timeOfDay === 'dusk') {
    base = {
      bandTop: '#453478',
      bandUpper: '#8D497C',
      bandMid: '#DC6F5D',
      bandHorizon: '#F4B471',
      sunVisible: true,
      sunColor: '#FF8A4C',
      sunHaloColor: 'rgba(255, 160, 92, 0.38)',
      moonVisible: false,
      moonColor: '#FEF3C7',
      starAlpha: 0.28,
      cloudColor: '#FFD9B8',
      cloudShadowColor: '#B86A7F',
      cloudAlpha: 0.86,
      cloudCount: 4,
      propTintColor: '#EA580C',
      propTintAlpha: 0.1,
      windowSkyTop: '#6D437C',
      windowSkyBottom: '#F5B06B',
      lampGlowAlpha: 0.78,
      interiorAmbienceColor: '#FDBA74',
      interiorAmbienceAlpha: 0.06,
      rainStreakColor: 'rgba(226, 232, 240, 0.58)',
      puddleRippleColor: 'rgba(253, 186, 116, 0.55)',
      fogColor: '#9C8AA5',
      fogAlpha: 0,
      sandColor: '#D97B3A',
      sandAlpha: 0,
    };
  } else if (timeOfDay === 'night') {
    base = {
      bandTop: '#1A2746',
      bandUpper: '#263A63',
      bandMid: '#344F80',
      bandHorizon: isDesert ? '#485A82' : '#456496',
      sunVisible: false,
      sunColor: '#FACC15',
      sunHaloColor: 'rgba(254, 240, 138, 0.2)',
      moonVisible: true,
      moonColor: '#FEF6C8',
      starAlpha: 0.88,
      cloudColor: '#5B749E',
      cloudShadowColor: '#2B3E63',
      cloudAlpha: 0.52,
      cloudCount: 3,
      propTintColor: '#1E3A6E',
      propTintAlpha: 0.14,
      windowSkyTop: '#1A2746',
      windowSkyBottom: '#3B5788',
      lampGlowAlpha: 0.96,
      interiorAmbienceColor: '#1E293B',
      interiorAmbienceAlpha: 0.075,
      rainStreakColor: 'rgba(186, 230, 253, 0.65)',
      puddleRippleColor: 'rgba(147, 197, 253, 0.6)',
      fogColor: '#7B90AC',
      fogAlpha: 0,
      sandColor: '#B58B58',
      sandAlpha: 0,
    };
  } else {
    // Crisp Daytime default
    base = {
      bandTop: isDesert ? '#6EA3F2' : '#3E9CF4',
      bandUpper: isDesert ? '#94BEFA' : '#66B7FA',
      bandMid: isDesert ? '#BDD7FB' : '#9BD3FC',
      bandHorizon: isDesert ? '#F2DCAA' : '#CFE9FE',
      sunVisible: true,
      sunColor: '#FFE854',
      sunHaloColor: 'rgba(255, 238, 128, 0.34)',
      moonVisible: false,
      moonColor: '#FEF9C3',
      starAlpha: 0,
      cloudColor: '#FFFFFF',
      cloudShadowColor: '#D8ECFD',
      cloudAlpha: 0.95,
      cloudCount: 4,
      propTintColor: '#FFFBEB',
      propTintAlpha: 0.02,
      windowSkyTop: '#4EA8F6',
      windowSkyBottom: '#C7E7FE',
      lampGlowAlpha: 0,
      interiorAmbienceColor: '#FFFBEB',
      interiorAmbienceAlpha: 0,
      rainStreakColor: 'rgba(51, 85, 122, 0.62)',
      puddleRippleColor: 'rgba(219, 234, 254, 0.62)',
      fogColor: '#8FA3BA',
      fogAlpha: 0,
      sandColor: '#D99B43',
      sandAlpha: 0,
    };
  }

  // Apply outdoor weather overrides (indoor arenas resolve effectiveWeather='clear' before calling)
  if (weather === 'overcast') {
    return {
      ...base,
      bandTop: timeOfDay === 'night' ? '#243147' : timeOfDay === 'dusk' ? '#514A6B' : '#6D819B',
      bandUpper: timeOfDay === 'night' ? '#324461' : timeOfDay === 'dusk' ? '#7A6882' : '#8599B2',
      bandMid: timeOfDay === 'night' ? '#43587A' : timeOfDay === 'dusk' ? '#A4858D' : '#A2B3C8',
      bandHorizon: timeOfDay === 'night' ? '#556C90' : timeOfDay === 'dusk' ? '#C7A69D' : '#BFCBD9',
      sunVisible: false,
      moonVisible: false,
      starAlpha: 0,
      cloudColor: timeOfDay === 'night' ? '#4B5E7D' : '#D2DCE6',
      cloudShadowColor: timeOfDay === 'night' ? '#31415A' : '#8FA1B5',
      cloudAlpha: 0.88,
      cloudCount: 6,
      propTintColor: '#475569',
      propTintAlpha: timeOfDay === 'night' ? 0.14 : 0.08,
    };
  }

  if (weather === 'rain') {
    return {
      ...base,
      bandTop: timeOfDay === 'night' ? '#1E2C44' : timeOfDay === 'dusk' ? '#42466B' : '#586F8C',
      bandUpper: timeOfDay === 'night' ? '#2B3F5E' : timeOfDay === 'dusk' ? '#5D5B80' : '#7087A3',
      bandMid: timeOfDay === 'night' ? '#3B5378' : timeOfDay === 'dusk' ? '#7E728F' : '#8EA3BC',
      bandHorizon: timeOfDay === 'night' ? '#4D6891' : timeOfDay === 'dusk' ? '#9C8D9E' : '#ACBDD0',
      sunVisible: false,
      moonVisible: false,
      starAlpha: 0,
      cloudColor: timeOfDay === 'night' ? '#425573' : '#BAC8D8',
      cloudShadowColor: timeOfDay === 'night' ? '#29384F' : '#798DA4',
      cloudAlpha: 0.92,
      cloudCount: 6,
      propTintColor: '#334E68',
      propTintAlpha: timeOfDay === 'night' ? 0.15 : 0.1,
    };
  }

  if (weather === 'storm') {
    return {
      ...base,
      bandTop: timeOfDay === 'night' ? '#1A243B' : '#3E4F6B',
      bandUpper: timeOfDay === 'night' ? '#253554' : '#506482',
      bandMid: timeOfDay === 'night' ? '#344970' : '#687E9C',
      bandHorizon: timeOfDay === 'night' ? '#49638E' : '#859BB8',
      sunVisible: false,
      moonVisible: false,
      starAlpha: 0,
      cloudColor: timeOfDay === 'night' ? '#384966' : '#95A7BD',
      cloudShadowColor: timeOfDay === 'night' ? '#212E45' : '#5D708A',
      cloudAlpha: 0.95,
      cloudCount: 7,
      propTintColor: '#1E293B',
      propTintAlpha: 0.14,
      rainStreakColor: 'rgba(186, 230, 253, 0.72)',
      puddleRippleColor: 'rgba(186, 230, 253, 0.68)',
    };
  }

  if (weather === 'fog') {
    return {
      ...base,
      bandTop: timeOfDay === 'night' ? '#2C3D59' : timeOfDay === 'dusk' ? '#6D6585' : '#889FB8',
      bandUpper: timeOfDay === 'night' ? '#3D5273' : timeOfDay === 'dusk' ? '#8E7F9B' : '#A0B4C9',
      bandMid: timeOfDay === 'night' ? '#51698C' : timeOfDay === 'dusk' ? '#AF9CAE' : '#B5C5D6',
      bandHorizon: timeOfDay === 'night' ? '#667FA3' : timeOfDay === 'dusk' ? '#C7B8C4' : '#C8D5E2',
      sunVisible: timeOfDay === 'morning' || timeOfDay === 'day',
      sunHaloColor: 'rgba(226, 232, 240, 0.25)',
      moonVisible: timeOfDay === 'night',
      starAlpha: timeOfDay === 'night' ? 0.2 : 0,
      cloudAlpha: 0.45,
      cloudCount: 3,
      fogAlpha: timeOfDay === 'night' ? 0.24 : 0.22,
      propTintColor: '#7E95AE',
      propTintAlpha: 0.08,
    };
  }

  if (weather === 'sandstorm') {
    return {
      ...base,
      bandTop: timeOfDay === 'night' ? '#3D3752' : timeOfDay === 'dusk' ? '#7D4B46' : '#B88952',
      bandUpper: timeOfDay === 'night' ? '#524966' : timeOfDay === 'dusk' ? '#A4644B' : '#CE9F62',
      bandMid: timeOfDay === 'night' ? '#6A5B73' : timeOfDay === 'dusk' ? '#C78254' : '#DFB476',
      bandHorizon: timeOfDay === 'night' ? '#826E7D' : timeOfDay === 'dusk' ? '#DFA26C' : '#EAC892',
      sunVisible: timeOfDay !== 'night',
      sunColor: '#FDE68A',
      moonVisible: timeOfDay === 'night',
      starAlpha: 0,
      cloudAlpha: 0.35,
      cloudCount: 3,
      sandAlpha: timeOfDay === 'night' ? 0.24 : 0.28,
      propTintColor: '#C2782D',
      propTintAlpha: 0.1,
    };
  }

  return base;
}

/**
 * Canonical expected fighting arena for every one of the 17 Story Campaign fights (M1-M30).
 * Used for both verification tests and ensuring zero location-fallback mismatches.
 */
export const STORY_FIGHT_EXPECTED_ARENAS: Readonly<Record<string, ArenaTheme>> = {
  m1_rent_day_static_shock: 'neighbourhood_street',
  m3_uncalibrated_test: 'turquoises_lab',
  m5_not_my_problem: 'town_centre',
  m6_power_surge_dunes: 'sandy_desert',
  m8_detention_lockdown: 'detention_classroom',
  m9_claw_machine_heist: 'the_arcade',
  m12_prism_fracture: 'town_centre',
  m13_house_meeting_for_real: 'warm_room',
  m15_order_in_the_court: 'town_hall',
  m16_two_against_the_dunes: 'sandy_desert',
  m18_full_spectrum_finale: 'town_centre',
  m20_badge_and_interference: 'shopping_centre',
  m22_double_exposure: 'neighbourhood_street',
  m24_hollow_signal: 'town_centre',
  m26_quiet_exit: 'school_grounds',
  m28_unbonded: 'town_hall',
  m30_full_spectrum: 'town_centre',
};
