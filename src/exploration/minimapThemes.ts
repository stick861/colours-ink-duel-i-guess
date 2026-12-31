import type { AreaDefinition, AreaId, SolidCollider } from './types';
import {
  DEFAULT_WORLD_MINUTES,
  getWindowLightingSpec,
  normalizeWorldMinutes,
} from './worldTime';

// =============================================================================
// UPDATE 2D.7 — ENVIRONMENT-AWARE MINIMAP THEMES & GEOMETRY CLASSIFICATION
// Strictly visual presentation derived from real AreaDefinition & collider data.
// Never invents fake world geometry or modifies navigation/pathfinding logic.
// =============================================================================

export type MinimapEnvironmentKind =
  | 'greens_house'
  | 'town_centre'
  | 'school'
  | 'hospital'
  | 'forest'
  | 'downtown'
  | 'desert_lab';

export type MinimapColliderVisualKind =
  | 'boundary_wall'
  | 'arch_header'
  | 'stair'
  | 'structure_roof'
  | 'natural_rock_bough'
  | 'furniture_prop'
  | 'solid_block'
  | 'platform_ledge';

export interface MinimapThemePalette {
  kind: MinimapEnvironmentKind;
  indoors: boolean;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  horizonFill: string;
  horizonAccent: string;
  ceilingFill: string;
  ceilingLine: string;
  bayTintA: string;
  bayTintB: string;
  bayDivider: string;
  gridLine: string;
  groundCap: string;
  groundFill: string;
  groundDeep: string;
  groundStroke: string;
  waterFill: string;
  waterHighlight: string;
  wallFill: string;
  wallStroke: string;
  furnitureFill: string;
  furnitureTop: string;
  furnitureStroke: string;
  stairFill: string;
  stairTread: string;
  roofFill: string;
  roofTrim: string;
  naturalFill: string;
  naturalTop: string;
  platformFill: string;
  platformTop: string;
  labelInk: string;
  zoneTagBg: string;
  zoneTagText: string;
}

const INDOOR_AREA_IDS = new Set<string>([
  'greens_living_room',
  'greens_house_upstairs',
  'greens_house_third_floor',
  'greens_basement',
  'greens_garage',
  'school_hallway',
  'rainbow_mart',
  'the_arcade',
  'town_hall',
  'turquoises_lab',
  'downtown_shopping_centre',
  'downtown_police_station',
  'downtown_hospital_reception',
  'forest_hollow_grotto',
]);

/**
 * Accurately identifies indoor (and enclosed cavern) areas across all 40 areas,
 * including upstairs/third-floor/basement rooms, police precinct, and hospital reception.
 */
export function isIndoorAreaId(areaId: string): boolean {
  return (
    INDOOR_AREA_IDS.has(areaId) ||
    areaId.startsWith('bedroom_') ||
    areaId.startsWith('classroom_') ||
    areaId.startsWith('greens_hallway_')
  );
}

/**
 * Maps every AreaId to one of the 7 environment presentation families.
 */
export function resolveMinimapEnvironmentKind(areaId: AreaId | string): MinimapEnvironmentKind {
  if (
    areaId === 'greens_living_room' ||
    areaId === 'greens_house_upstairs' ||
    areaId === 'greens_house_third_floor' ||
    areaId === 'greens_basement' ||
    areaId === 'greens_garage' ||
    areaId.startsWith('bedroom_')
  ) {
    return 'greens_house';
  }
  if (
    areaId === 'school_grounds' ||
    areaId === 'school_hallway' ||
    areaId.startsWith('classroom_')
  ) {
    return 'school';
  }
  if (
    areaId === 'downtown_hospital_grounds' ||
    areaId === 'downtown_hospital_reception'
  ) {
    return 'hospital';
  }
  if (areaId.startsWith('forest_')) {
    return 'forest';
  }
  if (areaId === 'sandy_desert' || areaId === 'turquoises_lab') {
    return 'desert_lab';
  }
  if (areaId.startsWith('downtown_')) {
    return 'downtown';
  }
  return 'town_centre';
}

function applyOutdoorTimeOfDayToPalette(
  base: MinimapThemePalette,
  worldMinutes: number
): MinimapThemePalette {
  if (base.indoors) return base;

  const m = normalizeWorldMinutes(worldMinutes);
  const light = getWindowLightingSpec(m);

  // Dawn (05:30 - 07:30): fresh blue-to-apricot sunrise horizon
  if (m >= 330 && m < 450) {
    return {
      ...base,
      bgTop: '#78B2F7',
      bgMid: '#C7DCFC',
      bgBottom: '#FCE8AE',
      bayTintA: 'rgba(255, 251, 235, 0.14)',
      bayTintB: 'rgba(251, 191, 36, 0.08)',
    };
  }

  // Morning (07:30 - 12:00): keep each biome's crisp morning palette intact
  if (m >= 450 && m < 720) {
    return base;
  }

  // Afternoon (12:00 - 16:15): deeper vivid midday skies tuned per biome
  if (m >= 720 && m < 975) {
    switch (base.kind) {
      case 'desert_lab':
        return {
          ...base,
          bgTop: '#9EC7F7',
          bgMid: '#FBE6BA',
          bgBottom: '#F9DC9E',
        };
      case 'forest':
        return {
          ...base,
          bgTop: '#9ED7C0',
          bgMid: '#CBEAD8',
          bgBottom: '#E6F6EB',
        };
      case 'downtown':
        return {
          ...base,
          bgTop: '#7DBDF5',
          bgMid: '#B7DAF9',
          bgBottom: '#E0EFFB',
        };
      case 'school':
        return {
          ...base,
          bgTop: '#8FCBF7',
          bgMid: '#C2E4FB',
          bgBottom: '#E7F4FD',
        };
      case 'hospital':
        return {
          ...base,
          bgTop: '#95D7EC',
          bgMid: '#C6EAF5',
          bgBottom: '#E8F8F6',
        };
      default:
        return {
          ...base,
          bgTop: '#89CEF8',
          bgMid: '#BDE4FC',
          bgBottom: '#E3F4FE',
        };
    }
  }

  // Golden Hour Sunset (16:15 - 19:00): warm indigo-to-apricot evening skies
  if (m >= 975 && m < 1140) {
    const sunsetHorizonFill =
      base.kind === 'desert_lab'
        ? '#A65F38'
        : base.kind === 'forest'
          ? '#4D6E55'
          : base.kind === 'school'
            ? '#8E4B3A'
            : '#6B5A7A';
    const sunsetHorizonAccent =
      base.kind === 'desert_lab'
        ? '#7C3F21'
        : base.kind === 'forest'
          ? '#34513D'
          : '#4E3F60';
    return {
      ...base,
      bgTop: light.skyTop,
      bgMid: light.skyMid,
      bgBottom: light.skyBottom,
      horizonFill: sunsetHorizonFill,
      horizonAccent: sunsetHorizonAccent,
      bayTintA: 'rgba(255, 247, 237, 0.08)',
      bayTintB: 'rgba(124, 45, 18, 0.08)',
      bayDivider: 'rgba(254, 243, 199, 0.34)',
      labelInk: '#FEF3C7',
      zoneTagBg: 'rgba(30, 27, 75, 0.62)',
      zoneTagText: '#FEF3C7',
    };
  }

  // Dusk Twilight (19:00 - 21:00): deep twilight indigo-to-rose sky
  if (m >= 1140 && m < 1260) {
    const duskHorizonFill =
      base.kind === 'desert_lab'
        ? '#4E3245'
        : base.kind === 'forest'
          ? '#1E3A34'
          : '#2B3159';
    return {
      ...base,
      bgTop: light.skyTop,
      bgMid: light.skyMid,
      bgBottom: light.skyBottom,
      horizonFill: duskHorizonFill,
      horizonAccent: '#1E1B4B',
      bayTintA: 'rgba(255, 255, 255, 0.04)',
      bayTintB: 'rgba(15, 23, 42, 0.14)',
      bayDivider: 'rgba(226, 232, 240, 0.28)',
      labelInk: '#F8FAFC',
      zoneTagBg: 'rgba(15, 23, 42, 0.72)',
      zoneTagText: '#F8FAFC',
    };
  }

  // Crisp Moonlit Night (21:00 - 05:30): deep midnight sky synced to worldTime
  const nightHorizonFill =
    base.kind === 'desert_lab'
      ? '#3B283A'
      : base.kind === 'forest'
        ? '#142B28'
        : base.kind === 'downtown'
          ? '#1E293B'
          : '#1B2D52';
  const nightHorizonAccent =
    base.kind === 'desert_lab'
      ? '#2A1B2B'
      : base.kind === 'forest'
        ? '#0D1E1C'
        : '#0F172A';

  return {
    ...base,
    bgTop: light.skyTop,
    bgMid: light.skyMid,
    bgBottom: light.skyBottom,
    horizonFill: nightHorizonFill,
    horizonAccent: nightHorizonAccent,
    bayTintA: 'rgba(148, 163, 184, 0.05)',
    bayTintB: 'rgba(15, 23, 42, 0.16)',
    bayDivider: 'rgba(148, 163, 184, 0.28)',
    gridLine: 'rgba(148, 163, 184, 0.08)',
    labelInk: '#E2E8F0',
    zoneTagBg: 'rgba(11, 19, 43, 0.78)',
    zoneTagText: '#E2E8F0',
  };
}

export function getMinimapThemePalette(
  areaId: AreaId | string,
  worldMinutes: number = DEFAULT_WORLD_MINUTES
): MinimapThemePalette {
  const base = getBaseMinimapThemePalette(areaId);
  return applyOutdoorTimeOfDayToPalette(base, worldMinutes);
}

function getBaseMinimapThemePalette(areaId: AreaId | string): MinimapThemePalette {
  const indoors = isIndoorAreaId(areaId);
  const kind = resolveMinimapEnvironmentKind(areaId);

  switch (kind) {
    case 'greens_house': {
      const isUtilityFloor = areaId === 'greens_basement' || areaId === 'greens_garage';
      return {
        kind,
        indoors: true,
        bgTop: isUtilityFloor ? '#E5E7EB' : '#F8F1E3',
        bgMid: isUtilityFloor ? '#DCE1E8' : '#F2E7D3',
        bgBottom: isUtilityFloor ? '#D2D8E1' : '#E7D8BE',
        horizonFill: isUtilityFloor ? 'rgba(71, 85, 105, 0.12)' : 'rgba(180, 142, 92, 0.14)',
        horizonAccent: isUtilityFloor ? 'rgba(51, 65, 85, 0.24)' : 'rgba(146, 104, 56, 0.22)',
        ceilingFill: isUtilityFloor ? '#334155' : '#4A3728',
        ceilingLine: isUtilityFloor ? '#64748B' : '#A67C52',
        bayTintA: isUtilityFloor ? 'rgba(148, 163, 184, 0.10)' : 'rgba(255, 251, 240, 0.36)',
        bayTintB: isUtilityFloor ? 'rgba(100, 116, 139, 0.10)' : 'rgba(217, 192, 152, 0.18)',
        bayDivider: isUtilityFloor ? 'rgba(51, 65, 85, 0.28)' : 'rgba(120, 82, 44, 0.26)',
        gridLine: isUtilityFloor ? 'rgba(30, 41, 59, 0.08)' : 'rgba(120, 82, 44, 0.07)',
        groundCap: isUtilityFloor ? '#94A3B8' : '#C89B63',
        groundFill: isUtilityFloor ? '#64748B' : '#9B7043',
        groundDeep: isUtilityFloor ? '#475569' : '#6F4D2A',
        groundStroke: isUtilityFloor ? '#1E293B' : '#3E2716',
        waterFill: '#38BDF8',
        waterHighlight: '#BAE6FD',
        wallFill: isUtilityFloor ? '#334155' : '#4E3B2B',
        wallStroke: '#14151C',
        furnitureFill: isUtilityFloor ? '#526074' : '#8C6239',
        furnitureTop: isUtilityFloor ? '#CBD5E1' : '#E3B778',
        furnitureStroke: '#291D12',
        stairFill: '#7A5432',
        stairTread: '#F3C98B',
        roofFill: '#5C4430',
        roofTrim: '#EAB308',
        naturalFill: '#6B7280',
        naturalTop: '#D1D5DB',
        platformFill: isUtilityFloor ? '#475569' : '#7C5A3B',
        platformTop: isUtilityFloor ? '#E2E8F0' : '#F3C98B',
        labelInk: '#3E2716',
        zoneTagBg: 'rgba(62, 39, 22, 0.11)',
        zoneTagText: '#4A3220',
      };
    }

    case 'school':
      return indoors
        ? {
            kind,
            indoors: true,
            bgTop: '#F3F4F6',
            bgMid: '#EAECEF',
            bgBottom: '#DFE3EA',
            horizonFill: 'rgba(180, 83, 9, 0.09)',
            horizonAccent: 'rgba(37, 99, 235, 0.16)',
            ceilingFill: '#334155',
            ceilingLine: '#94A3B8',
            bayTintA: 'rgba(255, 255, 255, 0.35)',
            bayTintB: 'rgba(203, 213, 225, 0.25)',
            bayDivider: 'rgba(51, 65, 85, 0.26)',
            gridLine: 'rgba(30, 41, 59, 0.06)',
            groundCap: '#CBD5E1',
            groundFill: '#94A3B8',
            groundDeep: '#64748B',
            groundStroke: '#1E293B',
            waterFill: '#38BDF8',
            waterHighlight: '#BAE6FD',
            wallFill: '#3B4252',
            wallStroke: '#14151C',
            furnitureFill: '#9A6B42',
            furnitureTop: '#E7C18E',
            furnitureStroke: '#1E293B',
            stairFill: '#64748B',
            stairTread: '#E2E8F0',
            roofFill: '#2563EB',
            roofTrim: '#93C5FD',
            naturalFill: '#475569',
            naturalTop: '#94A3B8',
            platformFill: '#475569',
            platformTop: '#F59E0B',
            labelInk: '#1E293B',
            zoneTagBg: 'rgba(30, 41, 59, 0.10)',
            zoneTagText: '#1E293B',
          }
        : {
            kind,
            indoors: false,
            bgTop: '#CFE8FB',
            bgMid: '#E3F2FD',
            bgBottom: '#F2F7FB',
            horizonFill: '#C26A4A',
            horizonAccent: '#9A482F',
            ceilingFill: '#334155',
            ceilingLine: '#94A3B8',
            bayTintA: 'rgba(255, 255, 255, 0.14)',
            bayTintB: 'rgba(194, 106, 74, 0.07)',
            bayDivider: 'rgba(124, 45, 18, 0.22)',
            gridLine: 'rgba(30, 58, 138, 0.06)',
            groundCap: '#7EB36B',
            groundFill: '#8B909A',
            groundDeep: '#5C626E',
            groundStroke: '#272B36',
            waterFill: '#38BDF8',
            waterHighlight: '#BAE6FD',
            wallFill: '#8C3F2B',
            wallStroke: '#14151C',
            furnitureFill: '#6E513B',
            furnitureTop: '#D9A773',
            furnitureStroke: '#1F2937',
            stairFill: '#64748B',
            stairTread: '#E2E8F0',
            roofFill: '#9A482F',
            roofTrim: '#FBBF24',
            naturalFill: '#4D7C4F',
            naturalTop: '#86EFAC',
            platformFill: '#525B6B',
            platformTop: '#F59E0B',
            labelInk: '#3B1E14',
            zoneTagBg: 'rgba(124, 45, 18, 0.12)',
            zoneTagText: '#5C2614',
          };

    case 'hospital':
      return indoors
        ? {
            kind,
            indoors: true,
            bgTop: '#F0FAF8',
            bgMid: '#E4F4F1',
            bgBottom: '#D6ECE8',
            horizonFill: 'rgba(13, 148, 136, 0.10)',
            horizonAccent: 'rgba(220, 38, 38, 0.18)',
            ceilingFill: '#1E3A42',
            ceilingLine: '#5EEAD4',
            bayTintA: 'rgba(255, 255, 255, 0.42)',
            bayTintB: 'rgba(153, 246, 228, 0.18)',
            bayDivider: 'rgba(15, 118, 110, 0.26)',
            gridLine: 'rgba(15, 118, 110, 0.07)',
            groundCap: '#99D5CE',
            groundFill: '#6FA9A3',
            groundDeep: '#4B7D78',
            groundStroke: '#134E4A',
            waterFill: '#38BDF8',
            waterHighlight: '#BAE6FD',
            wallFill: '#244A52',
            wallStroke: '#14151C',
            furnitureFill: '#3B7A82',
            furnitureTop: '#A7F3D0',
            furnitureStroke: '#134E4A',
            stairFill: '#475569',
            stairTread: '#CCFBF1',
            roofFill: '#0F766E',
            roofTrim: '#5EEAD4',
            naturalFill: '#2E7D6B',
            naturalTop: '#86EFAC',
            platformFill: '#356E74',
            platformTop: '#5EEAD4',
            labelInk: '#134E4A',
            zoneTagBg: 'rgba(15, 118, 110, 0.12)',
            zoneTagText: '#115E59',
          }
        : {
            kind,
            indoors: false,
            bgTop: '#D3EEF7',
            bgMid: '#E5F6FA',
            bgBottom: '#F1FBF9',
            horizonFill: '#D4E4E8',
            horizonAccent: '#0D9488',
            ceilingFill: '#1E3A42',
            ceilingLine: '#5EEAD4',
            bayTintA: 'rgba(255, 255, 255, 0.16)',
            bayTintB: 'rgba(20, 184, 166, 0.08)',
            bayDivider: 'rgba(15, 118, 110, 0.24)',
            gridLine: 'rgba(15, 118, 110, 0.06)',
            groundCap: '#6BB89C',
            groundFill: '#8E9FA6',
            groundDeep: '#5C6F78',
            groundStroke: '#1E293B',
            waterFill: '#38BDF8',
            waterHighlight: '#BAE6FD',
            wallFill: '#334E58',
            wallStroke: '#14151C',
            furnitureFill: '#4C747E',
            furnitureTop: '#BAE6FD',
            furnitureStroke: '#1E293B',
            stairFill: '#64748B',
            stairTread: '#E2E8F0',
            roofFill: '#0F766E',
            roofTrim: '#EF4444',
            naturalFill: '#3B8A68',
            naturalTop: '#86EFAC',
            platformFill: '#476A73',
            platformTop: '#5EEAD4',
            labelInk: '#134E4A',
            zoneTagBg: 'rgba(15, 118, 110, 0.12)',
            zoneTagText: '#115E59',
          };

    case 'forest': {
      const isGrotto = areaId === 'forest_hollow_grotto';
      if (isGrotto) {
        return {
          kind,
          indoors: true,
          bgTop: '#23322D',
          bgMid: '#2D4139',
          bgBottom: '#395247',
          horizonFill: 'rgba(16, 26, 23, 0.45)',
          horizonAccent: 'rgba(74, 222, 128, 0.18)',
          ceilingFill: '#182420',
          ceilingLine: '#4E7A61',
          bayTintA: 'rgba(255, 255, 255, 0.04)',
          bayTintB: 'rgba(16, 185, 129, 0.06)',
          bayDivider: 'rgba(134, 239, 172, 0.20)',
          gridLine: 'rgba(167, 243, 208, 0.06)',
          groundCap: '#5FA86B',
          groundFill: '#4A5D4F',
          groundDeep: '#2A362E',
          groundStroke: '#0F1A14',
          waterFill: '#0EA5E9',
          waterHighlight: '#7DD3FC',
          wallFill: '#1C2924',
          wallStroke: '#0A100D',
          furnitureFill: '#6D4C33',
          furnitureTop: '#A3E635',
          furnitureStroke: '#14151C',
          stairFill: '#5B6B5F',
          stairTread: '#86EFAC',
          roofFill: '#3A4F42',
          roofTrim: '#86EFAC',
          naturalFill: '#556B5B',
          naturalTop: '#86EFAC',
          platformFill: '#6B4E37',
          platformTop: '#A3E635',
          labelInk: '#DCFCE7',
          zoneTagBg: 'rgba(15, 26, 20, 0.55)',
          zoneTagText: '#BBF7D0',
        };
      }
      return {
        kind,
        indoors: false,
        bgTop: '#CBEAD5',
        bgMid: '#DEF3E3',
        bgBottom: '#EDF8EF',
        horizonFill: '#8AC298',
        horizonAccent: '#5C9B6E',
        ceilingFill: '#1F3B27',
        ceilingLine: '#6BB37B',
        bayTintA: 'rgba(255, 255, 255, 0.12)',
        bayTintB: 'rgba(34, 139, 68, 0.06)',
        bayDivider: 'rgba(22, 101, 52, 0.22)',
        gridLine: 'rgba(20, 83, 45, 0.06)',
        groundCap: '#59A85B',
        groundFill: '#7C5D41',
        groundDeep: '#563D29',
        groundStroke: '#1D4222',
        waterFill: '#38BDF8',
        waterHighlight: '#E0F2FE',
        wallFill: '#224229',
        wallStroke: '#142619',
        furnitureFill: '#7B5335',
        furnitureTop: '#D4A36A',
        furnitureStroke: '#291C12',
        stairFill: '#8B6240',
        stairTread: '#E6BD87',
        roofFill: '#7C5436',
        roofTrim: '#E2B47A',
        naturalFill: '#5B6E60',
        naturalTop: '#8AD17B',
        platformFill: '#7C5436',
        platformTop: '#D9A76A',
        labelInk: '#14532D',
        zoneTagBg: 'rgba(20, 83, 45, 0.12)',
        zoneTagText: '#14532D',
      };
    }

    case 'desert_lab':
      return indoors
        ? {
            kind,
            indoors: true,
            bgTop: '#162833',
            bgMid: '#1C3442',
            bgBottom: '#224050',
            horizonFill: 'rgba(14, 165, 233, 0.10)',
            horizonAccent: 'rgba(45, 212, 191, 0.22)',
            ceilingFill: '#0E1C25',
            ceilingLine: '#2DD4BF',
            bayTintA: 'rgba(45, 212, 191, 0.06)',
            bayTintB: 'rgba(56, 189, 248, 0.09)',
            bayDivider: 'rgba(45, 212, 191, 0.30)',
            gridLine: 'rgba(45, 212, 191, 0.11)',
            groundCap: '#38BDF8',
            groundFill: '#2B4C5E',
            groundDeep: '#1A313E',
            groundStroke: '#0F172A',
            waterFill: '#2DD4BF',
            waterHighlight: '#CCFBF1',
            wallFill: '#0F1F29',
            wallStroke: '#060D12',
            furnitureFill: '#33596E',
            furnitureTop: '#5EEAD4',
            furnitureStroke: '#0F172A',
            stairFill: '#334155',
            stairTread: '#38BDF8',
            roofFill: '#1E3A4C',
            roofTrim: '#2DD4BF',
            naturalFill: '#3B5C6E',
            naturalTop: '#7DD3FC',
            platformFill: '#33596E',
            platformTop: '#2DD4BF',
            labelInk: '#CCFBF1',
            zoneTagBg: 'rgba(15, 23, 42, 0.56)',
            zoneTagText: '#99F6E4',
          }
        : {
            kind,
            indoors: false,
            bgTop: '#FDE8BA',
            bgMid: '#FEF1D2',
            bgBottom: '#FBE6BC',
            horizonFill: '#E9B972',
            horizonAccent: '#D29248',
            ceilingFill: '#78350F',
            ceilingLine: '#F59E0B',
            bayTintA: 'rgba(255, 255, 255, 0.14)',
            bayTintB: 'rgba(217, 119, 6, 0.08)',
            bayDivider: 'rgba(146, 64, 14, 0.24)',
            gridLine: 'rgba(146, 64, 14, 0.07)',
            groundCap: '#E6AE5E',
            groundFill: '#C98942',
            groundDeep: '#9E6126',
            groundStroke: '#6B3410',
            waterFill: '#38BDF8',
            waterHighlight: '#E0F2FE',
            wallFill: '#7C4520',
            wallStroke: '#3E1E0B',
            furnitureFill: '#9A5B2C',
            furnitureTop: '#FCD34D',
            furnitureStroke: '#451A03',
            stairFill: '#A16236',
            stairTread: '#FDE68A',
            roofFill: '#33596E',
            roofTrim: '#2DD4BF',
            naturalFill: '#B66F39',
            naturalTop: '#F3C178',
            platformFill: '#8F5A34',
            platformTop: '#FBBF24',
            labelInk: '#78350F',
            zoneTagBg: 'rgba(120, 53, 15, 0.12)',
            zoneTagText: '#78350F',
          };

    case 'downtown': {
      const isRooftops = areaId === 'downtown_rooftops';
      if (indoors) {
        const isPolice = areaId === 'downtown_police_station';
        return {
          kind,
          indoors: true,
          bgTop: isPolice ? '#E6ECF5' : '#F3F4F8',
          bgMid: isPolice ? '#DAE3F0' : '#ECEFF5',
          bgBottom: isPolice ? '#CEDAE9' : '#E2E6F0',
          horizonFill: isPolice ? 'rgba(30, 64, 175, 0.10)' : 'rgba(59, 130, 246, 0.08)',
          horizonAccent: isPolice ? 'rgba(37, 99, 235, 0.22)' : 'rgba(245, 158, 11, 0.20)',
          ceilingFill: isPolice ? '#1E293B' : '#334155',
          ceilingLine: isPolice ? '#60A5FA' : '#FBBF24',
          bayTintA: 'rgba(255, 255, 255, 0.42)',
          bayTintB: isPolice ? 'rgba(59, 130, 246, 0.08)' : 'rgba(148, 163, 184, 0.14)',
          bayDivider: 'rgba(30, 41, 59, 0.24)',
          gridLine: 'rgba(30, 41, 59, 0.06)',
          groundCap: '#B8C2D1',
          groundFill: '#8894A6',
          groundDeep: '#5E6B7E',
          groundStroke: '#1E293B',
          waterFill: '#38BDF8',
          waterHighlight: '#BAE6FD',
          wallFill: '#1E293B',
          wallStroke: '#0F172A',
          furnitureFill: isPolice ? '#3B5278' : '#58677E',
          furnitureTop: isPolice ? '#93C5FD' : '#FCD34D',
          furnitureStroke: '#0F172A',
          stairFill: '#475569',
          stairTread: '#FACC15',
          roofFill: '#334155',
          roofTrim: '#F59E0B',
          naturalFill: '#4B7A58',
          naturalTop: '#86EFAC',
          platformFill: '#3F4F66',
          platformTop: '#F59E0B',
          labelInk: '#1E293B',
          zoneTagBg: 'rgba(30, 41, 59, 0.11)',
          zoneTagText: '#1E293B',
        };
      }
      return {
        kind,
        indoors: false,
        bgTop: isRooftops ? '#A8C9EC' : '#C8E0F4',
        bgMid: isRooftops ? '#C8DEF4' : '#DCECF8',
        bgBottom: isRooftops ? '#E4EFFA' : '#ECF4FB',
        horizonFill: isRooftops ? '#6B829E' : '#95A9BF',
        horizonAccent: isRooftops ? '#4A5D75' : '#6F859E',
        ceilingFill: '#1E293B',
        ceilingLine: '#94A3B8',
        bayTintA: 'rgba(255, 255, 255, 0.14)',
        bayTintB: 'rgba(30, 41, 59, 0.06)',
        bayDivider: 'rgba(30, 41, 59, 0.22)',
        gridLine: 'rgba(30, 58, 138, 0.06)',
        groundCap: isRooftops ? '#94A3B8' : '#A6B0BD',
        groundFill: isRooftops ? '#566170' : '#646E7D',
        groundDeep: '#3D4552',
        groundStroke: '#1E293B',
        waterFill: '#38BDF8',
        waterHighlight: '#BAE6FD',
        wallFill: '#27303F',
        wallStroke: '#0F172A',
        furnitureFill: '#475569',
        furnitureTop: '#FCD34D',
        furnitureStroke: '#14151C',
        stairFill: '#475569',
        stairTread: '#FACC15',
        roofFill: '#334155',
        roofTrim: '#F59E0B',
        naturalFill: '#4D7C5A',
        naturalTop: '#86EFAC',
        platformFill: '#475569',
        platformTop: '#FACC15',
        labelInk: '#1E293B',
        zoneTagBg: 'rgba(30, 41, 59, 0.12)',
        zoneTagText: '#1E293B',
      };
    }

    case 'town_centre':
    default:
      if (indoors) {
        const isArcade = areaId === 'the_arcade';
        return {
          kind,
          indoors: true,
          bgTop: isArcade ? '#1E1B3A' : '#F8F4EA',
          bgMid: isArcade ? '#26214A' : '#F0E9DA',
          bgBottom: isArcade ? '#2E285B' : '#E5DCC8',
          horizonFill: isArcade ? 'rgba(168, 85, 247, 0.18)' : 'rgba(217, 119, 6, 0.10)',
          horizonAccent: isArcade ? 'rgba(56, 189, 248, 0.28)' : 'rgba(16, 185, 129, 0.18)',
          ceilingFill: isArcade ? '#141028' : '#3B352D',
          ceilingLine: isArcade ? '#C084FC' : '#F59E0B',
          bayTintA: isArcade ? 'rgba(192, 132, 252, 0.08)' : 'rgba(255, 255, 255, 0.36)',
          bayTintB: isArcade ? 'rgba(56, 189, 248, 0.08)' : 'rgba(217, 119, 6, 0.08)',
          bayDivider: isArcade ? 'rgba(192, 132, 252, 0.28)' : 'rgba(120, 82, 44, 0.24)',
          gridLine: isArcade ? 'rgba(192, 132, 252, 0.09)' : 'rgba(20, 21, 28, 0.06)',
          groundCap: isArcade ? '#7C3AED' : '#C9B79C',
          groundFill: isArcade ? '#4C1D95' : '#9A886D',
          groundDeep: isArcade ? '#2E1065' : '#6E5F49',
          groundStroke: '#14151C',
          waterFill: '#38BDF8',
          waterHighlight: '#BAE6FD',
          wallFill: isArcade ? '#181432' : '#3A3229',
          wallStroke: '#0B0914',
          furnitureFill: isArcade ? '#4338CA' : '#7C6245',
          furnitureTop: isArcade ? '#38BDF8' : '#F59E0B',
          furnitureStroke: '#14151C',
          stairFill: '#64748B',
          stairTread: '#FACC15',
          roofFill: isArcade ? '#6D28D9' : '#6B5540',
          roofTrim: isArcade ? '#F472B6' : '#FACC15',
          naturalFill: '#4B7A54',
          naturalTop: '#86EFAC',
          platformFill: isArcade ? '#4F46E5' : '#6B5540',
          platformTop: isArcade ? '#38BDF8' : '#F59E0B',
          labelInk: isArcade ? '#F3E8FF' : '#3B2F23',
          zoneTagBg: isArcade ? 'rgba(20, 16, 40, 0.60)' : 'rgba(59, 47, 35, 0.11)',
          zoneTagText: isArcade ? '#E9D5FF' : '#3B2F23',
        };
      }
      return {
        kind,
        indoors: false,
        bgTop: '#C9E7FA',
        bgMid: '#E0F2FC',
        bgBottom: '#EFF8FE',
        horizonFill: '#B3CCE0',
        horizonAccent: '#8CAEC9',
        ceilingFill: '#1E293B',
        ceilingLine: '#94A3B8',
        bayTintA: 'rgba(255, 255, 255, 0.16)',
        bayTintB: 'rgba(59, 130, 246, 0.06)',
        bayDivider: 'rgba(30, 58, 138, 0.20)',
        gridLine: 'rgba(20, 21, 28, 0.05)',
        groundCap: areaId === 'town_centre' ? '#B2BCC8' : '#6BB566',
        groundFill: areaId === 'town_centre' ? '#818C9B' : '#7E654B',
        groundDeep: areaId === 'town_centre' ? '#586270' : '#584432',
        groundStroke: '#1F3A26',
        waterFill: '#38BDF8',
        waterHighlight: '#E0F2FE',
        wallFill: '#2E3442',
        wallStroke: '#14151C',
        furnitureFill: '#6D543D',
        furnitureTop: '#EAB308',
        furnitureStroke: '#1F2937',
        stairFill: '#64748B',
        stairTread: '#E2E8F0',
        roofFill: '#4B5B73',
        roofTrim: '#FACC15',
        naturalFill: '#4F8554',
        naturalTop: '#86EFAC',
        platformFill: '#4B5B73',
        platformTop: '#FACC15',
        labelInk: '#1E293B',
        zoneTagBg: 'rgba(30, 41, 59, 0.11)',
        zoneTagText: '#1E293B',
      };
  }
}

/**
 * Classifies a real area collider strictly from its real position, dimensions, type, and label
 * so walls, stairs, furniture, canopies, and natural terrain features look visually distinct
 * without inventing geometry that contradicts the real playable space.
 */
export function classifyMinimapCollider(
  col: SolidCollider,
  area: Pick<AreaDefinition, 'worldWidth'>
): MinimapColliderVisualKind {
  const label = (col.label ?? '').toLowerCase();

  // Tall full-height boundary walls on the left/right edges of the area
  const isAtEdge = col.x <= 16 || col.x + col.width >= area.worldWidth - 16;
  if (col.type === 'solid' && isAtEdge && col.height >= 240) {
    return 'boundary_wall';
  }

  // Overhead doorway / archway headers suspended above floor level
  if (
    col.type === 'solid' &&
    (label.includes('archway') || label.includes('header') || label.includes('lintel')) &&
    col.y + col.height <= -120
  ) {
    return 'arch_header';
  }

  // Stairs, steps, escalators
  if (
    label.includes('stair') ||
    label.includes('step') ||
    label.includes('escalator')
  ) {
    return 'stair';
  }

  // Roofs, awnings, canopies, marquees, catwalks, balconies, bridges, spans
  if (
    label.includes('roof') ||
    label.includes('awning') ||
    label.includes('canopy') ||
    label.includes('marquee') ||
    label.includes('portico') ||
    label.includes('shelter') ||
    label.includes('gantry') ||
    label.includes('truss') ||
    label.includes('balcony') ||
    label.includes('catwalk') ||
    label.includes('mezzanine') ||
    label.includes('bridge') ||
    label.includes('span') ||
    label.includes('walkway') ||
    label.includes('rack') && col.y <= -140 ||
    label.includes('shelf') && col.y <= -130
  ) {
    return 'structure_roof';
  }

  // Natural boulders, tree boughs, branches, trunks, hedges, mesas, ledges, stones, planters
  if (
    label.includes('bough') ||
    label.includes('branch') ||
    label.includes('trunk') ||
    label.includes('boulder') ||
    label.includes('stone') ||
    label.includes('slate') ||
    label.includes('mesa') ||
    label.includes('ridge') ||
    label.includes('ledge') ||
    label.includes('root') ||
    label.includes('hedge') ||
    label.includes('planter') ||
    label.includes('shelf') && label.includes('granite')
  ) {
    return 'natural_rock_bough';
  }

  // Furniture, props, counters, vehicles, benches, cabinets, tables, desks, beds
  if (
    label.includes('sofa') ||
    label.includes('bed') ||
    label.includes('table') ||
    label.includes('desk') ||
    label.includes('counter') ||
    label.includes('cabinet') ||
    label.includes('dresser') ||
    label.includes('bench') ||
    label.includes('stove') ||
    label.includes('crate') ||
    label.includes('box') ||
    label.includes('car') ||
    label.includes('hood') ||
    label.includes('tyre') ||
    label.includes('bin') ||
    label.includes('display') ||
    label.includes('conveyor') ||
    label.includes('chair') ||
    label.includes('tub') ||
    label.includes('vanity') ||
    label.includes('locker') ||
    label.includes('basket') ||
    label.includes('fountain') ||
    label.includes('vent') ||
    label.includes('hvac') ||
    label.includes('panel') ||
    label.includes('duct') ||
    label.includes('grill') ||
    label.includes('parcel') ||
    label.includes('rack') ||
    label.includes('sideboard') ||
    label.includes('backboard') ||
    label.includes('landing')
  ) {
    return 'furniture_prop';
  }

  return col.type === 'platform' ? 'platform_ledge' : 'solid_block';
}
