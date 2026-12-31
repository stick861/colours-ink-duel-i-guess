import { AreaDefinition, AreaId } from '../types';
import {
  BEDROOM_BLACK_AREA,
  BEDROOM_BLUE_AREA,
  BEDROOM_GREEN_AREA,
  BEDROOM_ORANGE_AREA,
} from './bedrooms';
import {
  BEDROOM_PINK_AREA,
  BEDROOM_PURPLE_AREA,
  BEDROOM_SHARED_EAST_AREA,
  BEDROOM_SHARED_WEST_AREA,
} from './extraBedrooms';
import {
  GREENS_BACK_GARDEN_AREA,
  GREENS_BASEMENT_AREA,
  GREENS_FRONT_YARD_AREA,
  GREENS_GARAGE_AREA,
  GREENS_HOUSE_THIRD_FLOOR_AREA,
} from './greensHousePhase3';
import { GREENS_HOUSE_UPSTAIRS_AREA } from './greensHouseUpstairs';
import { GREENS_LIVING_ROOM_AREA } from './greensLivingRoom';
import {
  CLASSROOM_DETENTION_AREA,
  CLASSROOM_YEAR10_AREA,
  CLASSROOM_YEAR13_AREA,
  NEIGHBOURHOOD_STREET_AREA,
  SCHOOL_GROUNDS_AREA,
  SCHOOL_HALLWAY_AREA,
} from './phase4World';
import {
  FOREST_CREEK_CROSSING_AREA,
  FOREST_DEEP_WOODS_AREA,
  FOREST_EDGE_TRAIL_AREA,
  FOREST_HOLLOW_GROTTO_AREA,
  FOREST_PINE_RIDGE_AREA,
  FOREST_SUNLIT_GLADE_AREA,
} from './forestDistrict';
import {
  RAINBOW_MART_AREA,
  SANDY_DESERT_AREA,
  THE_ARCADE_AREA,
  TOWN_CENTRE_AREA,
  TOWN_HALL_AREA,
  TURQUOISES_LAB_AREA,
} from './phase5World';
import {
  DOWNTOWN_CIVIC_BOULEVARD_AREA,
  DOWNTOWN_HOSPITAL_GROUNDS_AREA,
  DOWNTOWN_HOSPITAL_RECEPTION_AREA,
  DOWNTOWN_MARKET_LANE_AREA,
  DOWNTOWN_POLICE_STATION_AREA,
  DOWNTOWN_ROOFTOPS_AREA,
  DOWNTOWN_SHOPPING_CENTRE_AREA,
} from './downtownDistrict';

const LEGACY_REMOVED_THIRD_FLOOR_BEDROOMS = new Set<string>([
  'bedroom_cyan',
  'bedroom_rose',
  'bedroom_yellow',
  'bedroom_turquoise',
  'bedroom_gold',
  'bedroom_magenta',
]);

export const EXPLORATION_AREAS: Record<AreaId, AreaDefinition> = {
  greens_living_room: GREENS_LIVING_ROOM_AREA,
  greens_house_upstairs: GREENS_HOUSE_UPSTAIRS_AREA,
  greens_house_third_floor: GREENS_HOUSE_THIRD_FLOOR_AREA,
  greens_front_yard: GREENS_FRONT_YARD_AREA,
  greens_back_garden: GREENS_BACK_GARDEN_AREA,
  greens_basement: GREENS_BASEMENT_AREA,
  greens_garage: GREENS_GARAGE_AREA,
  bedroom_green: BEDROOM_GREEN_AREA,
  bedroom_blue: BEDROOM_BLUE_AREA,
  bedroom_orange: BEDROOM_ORANGE_AREA,
  bedroom_black: BEDROOM_BLACK_AREA,
  bedroom_purple: BEDROOM_PURPLE_AREA,
  bedroom_pink: BEDROOM_PINK_AREA,
  bedroom_shared_west: BEDROOM_SHARED_WEST_AREA,
  bedroom_shared_east: BEDROOM_SHARED_EAST_AREA,
  neighbourhood_street: NEIGHBOURHOOD_STREET_AREA,
  school_grounds: SCHOOL_GROUNDS_AREA,
  school_hallway: SCHOOL_HALLWAY_AREA,
  classroom_year10: CLASSROOM_YEAR10_AREA,
  classroom_year13: CLASSROOM_YEAR13_AREA,
  classroom_detention: CLASSROOM_DETENTION_AREA,
  town_centre: TOWN_CENTRE_AREA,
  town_hall: TOWN_HALL_AREA,
  rainbow_mart: RAINBOW_MART_AREA,
  the_arcade: THE_ARCADE_AREA,
  sandy_desert: SANDY_DESERT_AREA,
  turquoises_lab: TURQUOISES_LAB_AREA,
  forest_edge_trail: FOREST_EDGE_TRAIL_AREA,
  forest_creek_crossing: FOREST_CREEK_CROSSING_AREA,
  forest_deep_woods: FOREST_DEEP_WOODS_AREA,
  forest_hollow_grotto: FOREST_HOLLOW_GROTTO_AREA,
  forest_sunlit_glade: FOREST_SUNLIT_GLADE_AREA,
  forest_pine_ridge: FOREST_PINE_RIDGE_AREA,
  downtown_shopping_centre: DOWNTOWN_SHOPPING_CENTRE_AREA,
  downtown_civic_boulevard: DOWNTOWN_CIVIC_BOULEVARD_AREA,
  downtown_police_station: DOWNTOWN_POLICE_STATION_AREA,
  downtown_hospital_grounds: DOWNTOWN_HOSPITAL_GROUNDS_AREA,
  downtown_hospital_reception: DOWNTOWN_HOSPITAL_RECEPTION_AREA,
  downtown_market_lane: DOWNTOWN_MARKET_LANE_AREA,
  downtown_rooftops: DOWNTOWN_ROOFTOPS_AREA,
};

export const DEFAULT_EXPLORATION_AREA_ID: AreaId = 'greens_living_room';

export function getExplorationArea(id: AreaId): AreaDefinition {
  const area = EXPLORATION_AREAS[id];
  if (area) return area;
  if (LEGACY_REMOVED_THIRD_FLOOR_BEDROOMS.has(String(id))) {
    return GREENS_HOUSE_THIRD_FLOOR_AREA;
  }
  return GREENS_LIVING_ROOM_AREA;
}
