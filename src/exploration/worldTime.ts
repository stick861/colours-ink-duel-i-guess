import { AreaId } from './types';
import type { ArenaWeather } from '../engine/types';

/**
 * Update 2D.5 Phase 1 — Living Characters World Time Clock & Atmospheric Mood.
 *
 * Pacing:
 * - 60 simulation frames (1 real second at 60 FPS) = 1 in-game minute.
 * - 1,440 in-game minutes = 24.0 real-world minutes per full in-game day
 *   (comfortably centred within the approved 20–30 minute target).
 * - Default fresh-save start: Day 1, 10:30 AM (Morning), ensuring every NPC
 *   begins at their canonical home area for complete baseline compatibility.
 */

export type TimeOfDayPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

export const WORLD_MINUTES_PER_DAY = 1440;
export const FRAMES_PER_WORLD_MINUTE = 60;
export const DEFAULT_WORLD_MINUTES = 10 * 60 + 30; // 10:30 AM (630)
export const DEFAULT_WORLD_DAY = 1;
export const SCHEDULE_EVAL_INTERVAL_MINUTES = 15;

export interface WorldTimeSnapshot {
  minutes: number;
  day: number;
  period: TimeOfDayPeriod;
  periodLabel: string;
  clockLabel: string;
  nextPeriodLabel: string;
  nextPeriodClockLabel: string;
}

export interface OutdoorAtmosphereSpec {
  period: TimeOfDayPeriod;
  /** Subtle flat-fill tint drawn over outdoor skies/backdrops (lineless COLOURS aesthetic). */
  skyTintColor: string;
  skyTintAlpha: number;
  /** Gentle atmospheric colour grade over outdoor world layers (kept light for crisp legibility). */
  ambientTintColor: string;
  ambientTintAlpha: number;
  /** Window sky colour used by interior windows (e.g. Green's Living Room window). */
  windowSkyTop: string;
  windowSkyBottom: string;
  /** Warmth intensity (0..1) for evening/night lamps, windows, and cosy accents. */
  lampGlowAlpha: number;
  /** Star/twilight speck visibility (0..1) on outdoor skies at night. */
  starAlpha: number;
}

export function normalizeWorldMinutes(minutes: number): number {
  if (!Number.isFinite(minutes)) return DEFAULT_WORLD_MINUTES;
  const floored = Math.floor(minutes);
  return ((floored % WORLD_MINUTES_PER_DAY) + WORLD_MINUTES_PER_DAY) % WORLD_MINUTES_PER_DAY;
}

export function normalizeWorldDay(day: number): number {
  if (!Number.isFinite(day) || day < 1) return DEFAULT_WORLD_DAY;
  return Math.max(1, Math.min(9999, Math.floor(day)));
}

export function getTimeOfDayPeriod(worldMinutes: number): TimeOfDayPeriod {
  const m = normalizeWorldMinutes(worldMinutes);
  if (m >= 6 * 60 && m < 12 * 60) return 'morning';
  if (m >= 12 * 60 && m < 17 * 60) return 'afternoon';
  if (m >= 17 * 60 && m < 21 * 60) return 'evening';
  return 'night';
}

export function getPeriodLabel(period: TimeOfDayPeriod): string {
  switch (period) {
    case 'morning':
      return 'Morning';
    case 'afternoon':
      return 'Afternoon';
    case 'evening':
      return 'Evening';
    case 'night':
      return 'Night';
  }
}

export function formatWorldClock(worldMinutes: number): string {
  const m = normalizeWorldMinutes(worldMinutes);
  const hour24 = Math.floor(m / 60);
  const minute = m % 60;
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${suffix}`;
}

export function getScheduleBucketKey(worldMinutes: number, worldDay: number): string {
  const m = normalizeWorldMinutes(worldMinutes);
  const d = normalizeWorldDay(worldDay);
  const bucket = Math.floor(m / SCHEDULE_EVAL_INTERVAL_MINUTES);
  return `d${d}_b${bucket}`;
}

export function advanceWorldClockMinutes(
  worldMinutes: number,
  worldDay: number,
  deltaMinutes: number
): { minutes: number; day: number; dayWrapped: boolean } {
  const safeDelta = Math.max(0, Math.floor(deltaMinutes));
  const startMinutes = normalizeWorldMinutes(worldMinutes);
  const startDay = normalizeWorldDay(worldDay);
  const total = startMinutes + safeDelta;
  const extraDays = Math.floor(total / WORLD_MINUTES_PER_DAY);
  return {
    minutes: total % WORLD_MINUTES_PER_DAY,
    day: normalizeWorldDay(startDay + extraDays),
    dayWrapped: extraDays > 0,
  };
}

export function getNextPeriodTarget(
  worldMinutes: number,
  worldDay: number
): {
  targetMinutes: number;
  targetDay: number;
  targetPeriod: TimeOfDayPeriod;
  deltaMinutes: number;
} {
  const m = normalizeWorldMinutes(worldMinutes);
  const d = normalizeWorldDay(worldDay);
  const current = getTimeOfDayPeriod(m);

  if (current === 'morning') {
    const targetMinutes = 13 * 60; // 1:00 PM
    return {
      targetMinutes,
      targetDay: d,
      targetPeriod: 'afternoon',
      deltaMinutes: Math.max(1, targetMinutes - m),
    };
  }
  if (current === 'afternoon') {
    const targetMinutes = 17 * 60 + 30; // 5:30 PM
    return {
      targetMinutes,
      targetDay: d,
      targetPeriod: 'evening',
      deltaMinutes: Math.max(1, targetMinutes - m),
    };
  }
  if (current === 'evening') {
    const targetMinutes = 21 * 60 + 30; // 9:30 PM
    return {
      targetMinutes,
      targetDay: d,
      targetPeriod: 'night',
      deltaMinutes: Math.max(1, targetMinutes - m),
    };
  }

  // Night -> next Morning at 8:30 AM
  const targetMinutes = 8 * 60 + 30;
  if (m >= 21 * 60) {
    return {
      targetMinutes,
      targetDay: normalizeWorldDay(d + 1),
      targetPeriod: 'morning',
      deltaMinutes: WORLD_MINUTES_PER_DAY - m + targetMinutes,
    };
  }
  return {
    targetMinutes,
    targetDay: d,
    targetPeriod: 'morning',
    deltaMinutes: Math.max(1, targetMinutes - m),
  };
}

export function buildWorldTimeSnapshot(
  worldMinutes: number,
  worldDay: number
): WorldTimeSnapshot {
  const minutes = normalizeWorldMinutes(worldMinutes);
  const day = normalizeWorldDay(worldDay);
  const period = getTimeOfDayPeriod(minutes);
  const next = getNextPeriodTarget(minutes, day);
  return {
    minutes,
    day,
    period,
    periodLabel: getPeriodLabel(period),
    clockLabel: formatWorldClock(minutes),
    nextPeriodLabel: getPeriodLabel(next.targetPeriod),
    nextPeriodClockLabel: formatWorldClock(next.targetMinutes),
  };
}

const OUTDOOR_EXPLORATION_AREAS = new Set<AreaId>([
  'greens_front_yard',
  'greens_back_garden',
  'neighbourhood_street',
  'school_grounds',
  'town_centre',
  'sandy_desert',
  'forest_edge_trail',
  'forest_creek_crossing',
  'forest_deep_woods',
  'forest_sunlit_glade',
  'forest_pine_ridge',
  'downtown_civic_boulevard',
  'downtown_market_lane',
  'downtown_rooftops',
  'downtown_hospital_grounds',
]);

export function isOutdoorExplorationArea(areaId: AreaId): boolean {
  return OUTDOOR_EXPLORATION_AREAS.has(areaId);
}

function lerp(a: number, b: number, t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return a + (b - a) * clamped;
}

/**
 * Returns a smooth, readable, strictly lineless lighting/atmosphere spec for any
 * minute of the 24-hour day. Tints are deliberately gentle so characters,
 * platforms, interactables, and Wayfinder guides remain high-contrast at night.
 */
export function getOutdoorAtmosphereSpec(worldMinutes: number): OutdoorAtmosphereSpec {
  const m = normalizeWorldMinutes(worldMinutes);
  const period = getTimeOfDayPeriod(m);

  // Early dawn transition (05:30 - 07:30)
  if (m >= 330 && m < 450) {
    const t = (m - 330) / 120;
    return {
      period,
      skyTintColor: '#FDE68A',
      skyTintAlpha: lerp(0.14, 0.06, t),
      ambientTintColor: '#F59E0B',
      ambientTintAlpha: lerp(0.09, 0.03, t),
      windowSkyTop: '#93C5FD',
      windowSkyBottom: '#FDE68A',
      lampGlowAlpha: lerp(0.55, 0.05, t),
      starAlpha: lerp(0.4, 0, t),
    };
  }

  // Bright morning (07:30 - 12:00)
  if (m >= 450 && m < 720) {
    return {
      period: 'morning',
      skyTintColor: '#FEF3C7',
      skyTintAlpha: 0.04,
      ambientTintColor: '#FEF3C7',
      ambientTintAlpha: 0.02,
      windowSkyTop: '#7DD3FC',
      windowSkyBottom: '#DBEAFE',
      lampGlowAlpha: 0,
      starAlpha: 0,
    };
  }

  // Clear afternoon (12:00 - 16:15)
  if (m >= 720 && m < 975) {
    return {
      period: 'afternoon',
      skyTintColor: '#38BDF8',
      skyTintAlpha: 0.03,
      ambientTintColor: '#FFFBEB',
      ambientTintAlpha: 0.015,
      windowSkyTop: '#38BDF8',
      windowSkyBottom: '#BAE6FD',
      lampGlowAlpha: 0,
      starAlpha: 0,
    };
  }

  // Golden hour approaching evening (16:15 - 19:00)
  if (m >= 975 && m < 1140) {
    const t = (m - 975) / 165;
    return {
      period,
      skyTintColor: '#FB923C',
      skyTintAlpha: lerp(0.05, 0.22, t),
      ambientTintColor: '#F97316',
      ambientTintAlpha: lerp(0.03, 0.12, t),
      windowSkyTop: '#F97316',
      windowSkyBottom: '#FDE68A',
      lampGlowAlpha: lerp(0.1, 0.68, t),
      starAlpha: lerp(0, 0.2, t),
    };
  }

  // Dusk twilight (19:00 - 21:00)
  if (m >= 1140 && m < 1260) {
    const t = (m - 1140) / 120;
    return {
      period: 'evening',
      skyTintColor: '#312E81',
      skyTintAlpha: lerp(0.18, 0.34, t),
      ambientTintColor: '#1E1B4B',
      ambientTintAlpha: lerp(0.12, 0.22, t),
      windowSkyTop: '#312E81',
      windowSkyBottom: '#FB7185',
      lampGlowAlpha: lerp(0.68, 0.92, t),
      starAlpha: lerp(0.2, 0.72, t),
    };
  }

  // Crisp moonlit night (21:00 - 05:30)
  return {
    period: 'night',
    skyTintColor: '#0F172A',
    skyTintAlpha: 0.38,
    ambientTintColor: '#1E293B',
    ambientTintAlpha: 0.23,
    windowSkyTop: '#0F172A',
    windowSkyBottom: '#1E3A8A',
    lampGlowAlpha: 0.95,
    starAlpha: 0.85,
  };
}

export interface WindowLightingSpec {
  period: TimeOfDayPeriod;
  skyTop: string;
  skyUpperMid: string;
  skyMid: string;
  skyBottom: string;
  showSun: boolean;
  sunColor: string;
  sunHaloColor: string;
  showMoon: boolean;
  moonColor: string;
  starAlpha: number;
  cloudColor: string;
  cloudAlpha: number;
  hillColor: string;
  hillColorAlt: string;
  lampGlowAlpha: number;
  /** Warm interior glow intensity on exterior building windows at evening/night (0..1). */
  exteriorWarmAlpha: number;
  /** Subtle warm interior evening/night ambience behind indoor actors (0..0.14). */
  interiorWarmTintAlpha: number;
}

function applyWeatherToWindowLighting(
  base: WindowLightingSpec,
  weather?: ArenaWeather | null
): WindowLightingSpec {
  if (!weather || weather === 'clear') {
    return base;
  }
  const isNight = base.period === 'night';
  const isEvening = base.period === 'evening';

  if (weather === 'overcast') {
    return {
      ...base,
      skyTop: isNight ? base.skyTop : isEvening ? '#4C4668' : '#6A7E99',
      skyUpperMid: isNight ? '#2B3B57' : isEvening ? '#6B5D7C' : '#8296B0',
      skyMid: isNight ? '#394D70' : isEvening ? '#917B8B' : '#9EB0C5',
      skyBottom: isNight ? '#4B6288' : isEvening ? '#B89E9D' : '#BCC9D8',
      showSun: false,
      showMoon: false,
      starAlpha: 0,
      cloudColor: isNight ? '#475976' : '#CBD5E1',
      cloudAlpha: 0.92,
      lampGlowAlpha: Math.max(base.lampGlowAlpha, 0.36),
      exteriorWarmAlpha: Math.max(base.exteriorWarmAlpha, 0.28),
    };
  }

  if (weather === 'rain') {
    return {
      ...base,
      skyTop: isNight ? base.skyTop : isEvening ? '#3C4063' : '#536A87',
      skyUpperMid: isNight ? '#233552' : isEvening ? '#535478' : '#6B829E',
      skyMid: isNight ? '#31476B' : isEvening ? '#706987' : '#889EB8',
      skyBottom: isNight ? '#425C85' : isEvening ? '#8F8499' : '#A6B8CC',
      showSun: false,
      showMoon: false,
      starAlpha: 0,
      cloudColor: isNight ? '#3C4F6B' : '#B2C1D2',
      cloudAlpha: 0.94,
      lampGlowAlpha: Math.max(base.lampGlowAlpha, 0.68),
      exteriorWarmAlpha: Math.max(base.exteriorWarmAlpha, 0.48),
    };
  }

  if (weather === 'storm') {
    return {
      ...base,
      skyTop: isNight ? base.skyTop : '#354662',
      skyUpperMid: isNight ? '#1D2B48' : '#475B78',
      skyMid: isNight ? '#2B3E63' : '#5F7594',
      skyBottom: isNight ? '#3C5480' : '#7B92B0',
      showSun: false,
      showMoon: false,
      starAlpha: 0,
      cloudColor: isNight ? '#31425E' : '#8D9FB5',
      cloudAlpha: 0.96,
      lampGlowAlpha: Math.max(base.lampGlowAlpha, 0.86),
      exteriorWarmAlpha: Math.max(base.exteriorWarmAlpha, 0.68),
    };
  }

  if (weather === 'fog') {
    return {
      ...base,
      skyTop: isNight ? base.skyTop : isEvening ? '#655F7D' : '#859DB6',
      skyUpperMid: isNight ? '#374C6B' : isEvening ? '#847894' : '#9CB1C7',
      skyMid: isNight ? '#4A6285' : isEvening ? '#A595A8' : '#B2C3D4',
      skyBottom: isNight ? '#60799E' : isEvening ? '#C2B4C2' : '#C6D4E2',
      showSun: base.showSun && !isEvening,
      starAlpha: isNight ? 0.18 : 0,
      cloudColor: isNight ? '#5C7291' : '#D5E0EB',
      cloudAlpha: 0.62,
      lampGlowAlpha: Math.max(base.lampGlowAlpha, 0.56),
      exteriorWarmAlpha: Math.max(base.exteriorWarmAlpha, 0.42),
    };
  }

  if (weather === 'sandstorm') {
    return {
      ...base,
      skyTop: isNight ? base.skyTop : isEvening ? '#784844' : '#B68750',
      skyUpperMid: isNight ? '#4D4461' : isEvening ? '#9E6149' : '#CC9D60',
      skyMid: isNight ? '#65576F' : isEvening ? '#C27F52' : '#DDB274',
      skyBottom: isNight ? '#7E6A7A' : isEvening ? '#DBA06A' : '#E9C690',
      showSun: !isNight,
      starAlpha: 0,
      cloudColor: isNight ? '#7B6773' : '#E8C692',
      cloudAlpha: 0.48,
      lampGlowAlpha: Math.max(base.lampGlowAlpha, 0.48),
      exteriorWarmAlpha: Math.max(base.exteriorWarmAlpha, 0.36),
    };
  }

  return base;
}

/**
 * Update 2D.9 (A4 & C2): Pure time-of-day (+ optional outdoor weather) palette
 * driving indoor windows, exterior house windows, outdoor multi-band skies,
 * moon/stars, hills, streetlamps, and time-aware outdoor minimap palettes.
 */
export function getWindowLightingSpec(
  worldMinutes: number,
  weather?: ArenaWeather | null
): WindowLightingSpec {
  const base = getBaseWindowLightingSpec(worldMinutes);
  return applyWeatherToWindowLighting(base, weather);
}

function getBaseWindowLightingSpec(worldMinutes: number): WindowLightingSpec {
  const m = normalizeWorldMinutes(worldMinutes);
  const atmo = getOutdoorAtmosphereSpec(m);

  // Dawn (05:30 - 07:30)
  if (m >= 330 && m < 450) {
    return {
      period: atmo.period,
      skyTop: '#60A5FA',
      skyUpperMid: '#93C5FD',
      skyMid: '#BFDBFE',
      skyBottom: '#FDE68A',
      showSun: true,
      sunColor: '#FDE047',
      sunHaloColor: 'rgba(253, 224, 71, 0.38)',
      showMoon: false,
      moonColor: '#FEF9C3',
      starAlpha: atmo.starAlpha,
      cloudColor: '#FFFBEB',
      cloudAlpha: 0.92,
      hillColor: '#4ADE80',
      hillColorAlt: '#22C55E',
      lampGlowAlpha: atmo.lampGlowAlpha,
      exteriorWarmAlpha: atmo.lampGlowAlpha * 0.75,
      interiorWarmTintAlpha: 0.03,
    };
  }

  // Bright Morning (07:30 - 12:00)
  if (m >= 450 && m < 720) {
    return {
      period: 'morning',
      skyTop: '#7DD3FC',
      skyUpperMid: '#9CE0FD',
      skyMid: '#BAE6FD',
      skyBottom: '#E0F2FE',
      showSun: true,
      sunColor: '#FACC15',
      sunHaloColor: 'rgba(254, 240, 138, 0.36)',
      showMoon: false,
      moonColor: '#FEF9C3',
      starAlpha: 0,
      cloudColor: '#FFFFFF',
      cloudAlpha: 0.96,
      hillColor: '#4ADE80',
      hillColorAlt: '#22C55E',
      lampGlowAlpha: 0,
      exteriorWarmAlpha: 0,
      interiorWarmTintAlpha: 0,
    };
  }

  // Clear Afternoon (12:00 - 16:15)
  if (m >= 720 && m < 975) {
    return {
      period: 'afternoon',
      skyTop: '#38BDF8',
      skyUpperMid: '#5BCBF9',
      skyMid: '#7DD3FC',
      skyBottom: '#DDF4FF',
      showSun: true,
      sunColor: '#FDE047',
      sunHaloColor: 'rgba(254, 249, 195, 0.36)',
      showMoon: false,
      moonColor: '#FEF9C3',
      starAlpha: 0,
      cloudColor: '#FFFFFF',
      cloudAlpha: 0.98,
      hillColor: '#4ADE80',
      hillColorAlt: '#22C55E',
      lampGlowAlpha: 0,
      exteriorWarmAlpha: 0,
      interiorWarmTintAlpha: 0,
    };
  }

  // Golden Hour Sunset (16:15 - 19:00)
  if (m >= 975 && m < 1140) {
    return {
      period: atmo.period,
      skyTop: '#6366F1',
      skyUpperMid: '#B876A0',
      skyMid: '#FB923C',
      skyBottom: '#FDE68A',
      showSun: true,
      sunColor: '#FB923C',
      sunHaloColor: 'rgba(251, 146, 60, 0.42)',
      showMoon: false,
      moonColor: '#FEF9C3',
      starAlpha: atmo.starAlpha,
      cloudColor: '#FFEDD5',
      cloudAlpha: 0.88,
      hillColor: '#3F8F5C',
      hillColorAlt: '#2F6F49',
      lampGlowAlpha: atmo.lampGlowAlpha,
      exteriorWarmAlpha: Math.min(1, atmo.lampGlowAlpha * 1.15),
      interiorWarmTintAlpha: 0.055,
    };
  }

  // Dusk Twilight (19:00 - 21:00)
  if (m >= 1140 && m < 1260) {
    return {
      period: 'evening',
      skyTop: '#1E1B4B',
      skyUpperMid: '#312E81',
      skyMid: '#4338CA',
      skyBottom: '#FB7185',
      showSun: false,
      sunColor: '#FB923C',
      sunHaloColor: 'rgba(251, 146, 60, 0.25)',
      showMoon: true,
      moonColor: '#FEF3C7',
      starAlpha: atmo.starAlpha,
      cloudColor: '#C4B5FD',
      cloudAlpha: 0.42,
      hillColor: '#1E3A5F',
      hillColorAlt: '#172554',
      lampGlowAlpha: atmo.lampGlowAlpha,
      exteriorWarmAlpha: Math.min(1, atmo.lampGlowAlpha * 1.05),
      interiorWarmTintAlpha: 0.085,
    };
  }

  // Crisp Moonlit Night (21:00 - 05:30)
  return {
    period: 'night',
    skyTop: '#0B132B',
    skyUpperMid: '#101B3B',
    skyMid: '#15224A',
    skyBottom: '#1E3A6E',
    showSun: false,
    sunColor: '#FACC15',
    sunHaloColor: 'rgba(254, 240, 138, 0.2)',
    showMoon: true,
    moonColor: '#FEF9C3',
    starAlpha: atmo.starAlpha,
    cloudColor: '#334155',
    cloudAlpha: 0.3,
    hillColor: '#172554',
    hillColorAlt: '#0F172A',
    lampGlowAlpha: atmo.lampGlowAlpha,
    exteriorWarmAlpha: 0.96,
    interiorWarmTintAlpha: 0.1,
  };
}

/**
 * Returns the screen-space viewport clear color for any area at `worldMinutes`.
 * Indoor areas keep their authored room backdrop color; outdoor areas always match
 * the active time-of-day zenith sky so high jumps and tall/wide aspect ratios never
 * expose a legacy daytime backdropColor strip.
 */
export function getAreaBackdropColor(
  areaId: AreaId,
  fallbackBackdropColor: string | undefined,
  worldMinutes: number,
  weather?: ArenaWeather | null
): string {
  if (!isOutdoorExplorationArea(areaId)) {
    return fallbackBackdropColor ?? '#3B200E';
  }
  const light = getWindowLightingSpec(worldMinutes, weather);
  const isDay = light.period === 'morning' || light.period === 'afternoon';
  if (isDay && (!weather || weather === 'clear')) {
    if (areaId === 'sandy_desert') return '#8AB7FA';
    if (areaId === 'forest_deep_woods') return '#5BA8B8';
    if (areaId === 'forest_sunlit_glade') return '#7DD3FC';
    if (areaId === 'forest_pine_ridge') return '#38BDF8';
  }
  return light.skyTop;
}

