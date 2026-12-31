import { FIGHTERS } from '../engine/fighters';
import { ArenaTheme, ArenaWeather, FighterId, MatchModifier } from '../engine/types';
import {
  isValidArenaWeather,
  resolveExplorationWeather,
} from '../engine/arenaAtmosphere';
import {
  DEFAULT_EXPLORATION_AREA_ID,
  EXPLORATION_AREAS,
  getExplorationArea,
} from './areas';
import {
  ALL_COLOURITE_IDS,
  COLOURITE_CAST,
  getColouriteById,
  getPlayableColouriteOption,
  PLAYABLE_EXPLORATION_FIGHTERS,
  resolveNpcDialogueLines,
} from './colourites';
import {
  PLAYABLE_ROAMING_FIGHTER_IDS,
  relocateParkedPlayableCharacters,
} from './playableRoaming';
import { resolveWorldNpcScheduleMap } from './npcSchedules';
import {
  advanceWorldClockMinutes,
  buildWorldTimeSnapshot,
  DEFAULT_WORLD_DAY,
  DEFAULT_WORLD_MINUTES,
  formatWorldClock,
  FRAMES_PER_WORLD_MINUTE,
  getNextPeriodTarget,
  getPeriodLabel,
  getScheduleBucketKey,
  getTimeOfDayPeriod,
  isOutdoorExplorationArea,
  normalizeWorldDay,
  normalizeWorldMinutes,
  TimeOfDayPeriod,
} from './worldTime';
import {
  AMBIENT_APPROACH_TIMEOUT_FRAMES,
  AMBIENT_AREA_BREATHER_FRAMES,
  AMBIENT_DEFAULT_BEAT_FRAMES,
  AMBIENT_INITIAL_AREA_DELAY_FRAMES,
  AMBIENT_MAX_APPROACH_DISTANCE_PX,
  AMBIENT_MAX_ELEVATION_DIFF_PX,
  AMBIENT_MAX_PERSISTED_PAIR_COOLDOWNS,
  AMBIENT_PAIR_COOLDOWN_WORLD_MINUTES,
  AMBIENT_PLAYER_INTERRUPT_COOLDOWN_WORLD_MINUTES,
  AMBIENT_RECENT_SCRIPTS_LIMIT,
  AMBIENT_SCAN_INTERVAL_FRAMES,
  AMBIENT_WRAP_UP_FRAMES,
  computeAmbientMeetingTargets,
  getAbsoluteWorldMinute,
  getAmbientPairKey,
  hasBlockingSolidBetween,
  isAmbientPairOnCooldown,
  selectAmbientConversationScript,
} from './ambientInteractions';
import {
  buildEncounterHudModal,
  checkEncounterPhysicalPresence,
  createActiveWorldEncounter,
  ENCOUNTER_CONSTANTS,
  ENCOUNTER_ELIGIBLE_AREAS,
  findEncounterChoiceById,
  getRandomEncounterById,
  pickEncounterForArea,
  resolveEncounterChoiceOutcome,
  resolveEncounterSparConfig,
} from './encounters';
import {
  ACT_2_MISSIONS,
  ACT_3_PART_1_IDS,
  ALL_STORY_MISSIONS,
  ALL_STORY_SIDE_MISSIONS,
  attemptSwitchSequenceNode,
  buildMissionUnlockMap,
  computeCompletedActNumbers,
  createActiveSwitchSequence,
  findStoryMissionById,
  getEffectiveStepLeadFighterId,
  getMissionWorldPhase,
  getNextUnlockedCampaignMission,
  getNextUnlockedCampaignMissionEntry,
  getPostSceneDirectives,
  getRenderableOptionalWorldMarkers,
  getSideMissionById,
  createMissionObjectiveTrackers,
  findFirstIncludedBeatIndex,
  findNextIncludedBeatIndex,
  getAvailableStoryBeatChoices,
  getEligibleOptionalEncounters,
  getEligibleOptionalObjectives,
  getIncludedBeatIndices,
  getStepCompanions,
  getStoryActByNumber,
  getStoryMissionById,
  getStoryMissionPrerequisiteEntry,
  getStoryMissionRegistryEntry,
  isAct2WorldShiftArea,
  isAreaProtectedByStory,
  isRemoteStoryBeat,
  isStoryMissionUnlocked,
  isSwitchSequenceComplete,
  loadStoryProgress,
  resetStoryProgress,
  resetSwitchSequenceProgress,
  resolveAreaStoryWorldStaging,
  resolveMissionTransitionPlan,
  resolveStoryBeatForState,
  resolveSwitchHazardPhase,
  saveStoryProgress,
  shouldIncludeStoryBeat,
  StoryWorldStateSnapshot,
  SWITCH_SEQUENCE_ERROR_FLASH_FRAMES,
  TOTAL_CAMPAIGN_MISSIONS,
} from './story';
import {
  evaluateActivityMedal,
  formatActivityTimeMs,
  formatMedalLabel,
  getActiveOrderedTarget,
  getAreaExplorationActivities,
  getExplorationActivityById,
  pickHigherMedal,
} from './activities';
import {
  buildActiveErrandSummaries,
  getErrandDialogueLines,
  getErrandProgressRecord,
  getErrandStatusForNpc,
  getExplorationErrandById,
  getInteractableAreaErrandTargets,
} from './errands';
import {
  ALL_EXPLORATION_DISCOVERIES,
  countBlackDiscoveryResonanceTargets,
  getAreaExplorationDiscoveries,
  getEffectiveDiscoveryInteractRange,
  getExplorationDiscoveryById,
  isDiscoveryFound,
} from './discoveries';
import {
  awardExplorationPounds,
  giveSnackGiftToNpc,
  grantFieldGuideStamp,
  loadExplorationProgress,
  purchaseKeepsake,
  purchaseSnack,
  recordCompletedExplorationEncounter,
  recordDynamicEventParticipation,
  recordExplorationActivityCompletion,
  recordExplorationAreaVisit,
  recordExplorationErrandProgress,
  recordExplorationSecretDiscovery,
  recordExplorationWorldFlag,
  recordNpcConversationMemory,
  recordNpcPlayfulNudgeMemory,
  recordNpcSparMemory,
  recordPersistedBrokenSetPiece,
  recordPersistedRelayState,
  recordQuietMomentSeen,
  resolveClawMachineAttempt,
  saveExplorationProgress,
  setPersistedWayfinderTarget,
} from './explorationSave';
import {
  createWaffleCupSprintRuntime,
  equipPostGameBadge,
  findCutsceneTheaterEntry,
  isPostGameUnlocked,
  loadPostGameProgress,
  POST_GAME_KEEPSAKE_BY_ID,
  POST_GAME_UNLOCK_MISSION_ID,
  PostGameBossId,
  PostGameKeepsakeId,
  recordBossRematchVictory,
  recordCutsceneReplay,
  recordWaffleCupSprintCompletion,
  resolvePostGameNpcDialogue,
  savePostGameProgress,
  stepWaffleCupSprintRuntime,
  WAFFLE_CUP_SPRINT_COURSE,
} from './postGame';
import {
  buildDynamicEventDialogue,
  DYNAMIC_EVENT_BY_ID,
  getActiveDynamicEventForArea,
  getDynamicEventDayKey,
  resolveActiveDynamicEvents,
} from './dynamicEvents';
import { resolveNpcMemoryDialogue } from './npcMemories';
import {
  getPlayerNudgeImpactColor,
  getPlayerNudgePose,
  isNpcOnPhysicalReactionCooldown,
  NPC_ESCALATION_DECAY_FRAMES,
  PLAYER_NUDGE_COOLDOWN_FRAMES,
  PLAYER_NUDGE_DURATION_FRAMES,
  PLAYER_NUDGE_MAX_DY_PX,
  PLAYER_NUDGE_REACH_PX,
  resolvePhysicalReaction,
  SPRINT_BUMP_MIN_SPEED,
  SPRINT_BUMP_MIN_SPRINT_BLEND,
  SPRINT_BUMP_REACH_PX,
} from './physicalReactions';
import { clearWayfinderCaches, WAYFINDER_PHYSICS } from './wayfinder';
import {
  buildQuietMomentDialogue,
  getQuietMomentById,
} from './quietMoments';
import {
  getAvailableGiftOptionsForNpc,
  getSnackGiftDialogueLines,
  KEEPSAKE_CATALOGUE,
  PLUSHIE_CATALOGUE,
  SHOP_CATALOGUE,
  SNACK_CATALOGUE,
} from './shops';
import {
  ALL_EXPLORATION_AREA_IDS,
  ALL_FIELD_GUIDE_STAMPS,
  formatPounds,
  getFieldGuideStampById,
  getMoneyMilestoneById,
} from './fieldGuide';
import {
  countBlackResonanceTargets,
  getCharacterExplorationPerk,
  getEffectiveDestructibleSmashDamage,
  getEffectiveHazardRecoil,
  getEffectiveInteractableRange,
  getEffectiveSetPieceInteractRange,
  getEffectiveSetPieceVerticalRange,
  getEffectiveSprintAccel,
  getEffectiveSprintSmashBlendThreshold,
  getEffectiveSprintSpeed,
} from './perks';
import {
  ActiveAmbientInteractionRuntime,
  ActiveStoryChaseRuntime,
  ActiveStorySceneRuntime,
  ActivityMedalTier,
  AreaCameraBounds,
  AreaDefinition,
  AreaId,
  AreaSpawnPoint,
  ClawMachineMode,
  ColouriteNpcId,
  ExplorationActivityHudSnapshot,
  ExplorationActivityId,
  ExplorationDiscoveryId,
  ExplorationHudSnapshot,
  ExplorationInputState,
  ExplorationNpcRuntime,
  ExplorationPlayerState,
  ExplorationState,
  ExplorationStoryChaseHud,
  ExplorationStoryState,
  ExplorationWeatherVisualTransition,
  CarFastTravelZoneId,
  DynamicEventId,
  FastTravelDestination,
  FieldGuideStampId,
  HazardPhase,
  InteractableObject,
  KeepsakeId,
  MoneyMilestoneId,
  PendingStorySparState,
  PersistedWayfinderTarget,
  PlushieId,
  QuietMomentId,
  RandomEncounterId,
  SavedCharacterLocation,
  ShopId,
  SnackId,
  SolidCollider,
  StoryActorMoveStyle,
  StoryActorPose,
  StoryCharacterContinuityRecord,
  StoryCharacterDirective,
  StoryChaseActorRuntime,
  StoryChaseSpec,
  StoryComicCalloutRuntime,
  StoryComicCalloutSpec,
  StoryCutsceneBeat,
  StoryDifficulty,
  StoryFlagValue,
  StoryImpactRingRuntime,
  StoryListenerReaction,
  StoryMissionFailureReason,
  StoryMissionId,
  StorySaveData,
  StorySceneDefinition,
  StorySideMissionId,
  StorySparSpec,
  StoryStageActorRuntime,
  StoryStageDustPuff,
  TransitMode,
  WorldMapLocationId,
  WorldSetPieceDefinition,
  WorldSetPieceParticle,
  WorldSetPieceRuntime,
} from './types';
import {
  buildSpatialColliderIndex,
  DEFAULT_SPATIAL_CELL_SIZE,
  findActiveColliderById,
  getCachedActiveAreaColliders,
  getCachedDynamicColliders,
  getStaticAreaColliderIndex,
  invalidateDynamicColliderCache,
  queryAreaColliders,
  querySpatialIndex,
} from './spatialIndex';
import { computeMinimapNavigationState } from './minimapNavigation';
import {
  getMapLocationIdForArea,
  isWorldMapLocationDiscovered,
  mergeDiscoveredAreaId,
  sanitizeActiveDestinationLocationId,
  sanitizeDiscoveredAreaIds,
  WORLD_MAP_LOCATION_BY_ID,
} from './worldMap';

export {
  buildSpatialColliderIndex,
  DEFAULT_SPATIAL_CELL_SIZE,
  findActiveColliderById,
  getCachedDynamicColliders,
  getStaticAreaColliderIndex,
  invalidateDynamicColliderCache,
  queryAreaColliders,
  querySpatialIndex,
};
export type { SpatialAABB, SpatialColliderIndex } from './spatialIndex';

// Reusable non-reentrant scratch buffers for zero-allocation broad-phase queries
const playerQueryScratch: SolidCollider[] = [];
const npcQueryScratch: SolidCollider[] = [];
const chaseQueryScratch: SolidCollider[] = [];
const utilityQueryScratch: SolidCollider[] = [];

export interface CarFastTravelZoneDefinition {
  id: CarFastTravelZoneId;
  label: string;
  shortLabel: string;
  accentColor: string;
}

export const CAR_FAST_TRAVEL_ZONES: readonly CarFastTravelZoneDefinition[] = [
  {
    id: 'oak_school',
    label: 'Oak Lane & School',
    shortLabel: 'Oak & School',
    accentColor: '#16A34A',
  },
  {
    id: 'forest',
    label: 'Forest District',
    shortLabel: 'Forest',
    accentColor: '#15803D',
  },
  {
    id: 'town_centre',
    label: 'Town Centre',
    shortLabel: 'Town Centre',
    accentColor: '#D97706',
  },
  {
    id: 'downtown',
    label: 'Downtown',
    shortLabel: 'Downtown',
    accentColor: '#2563EB',
  },
  {
    id: 'desert',
    label: 'Sandy Desert',
    shortLabel: 'Desert',
    accentColor: '#C2410C',
  },
];

export function getDefaultCarFastTravelZoneForArea(
  areaId: AreaId
): CarFastTravelZoneId {
  if (areaId.startsWith('forest_')) return 'forest';
  if (areaId.startsWith('downtown_')) return 'downtown';
  if (areaId === 'sandy_desert' || areaId === 'turquoises_lab') return 'desert';
  if (
    areaId === 'town_centre' ||
    areaId === 'rainbow_mart' ||
    areaId === 'the_arcade' ||
    areaId === 'town_hall'
  ) {
    return 'town_centre';
  }
  return 'oak_school';
}

export const FAST_TRAVEL_DESTINATIONS: FastTravelDestination[] = [
  // Oak Lane & School (3 stops)
  {
    id: 'greens_driveway',
    label: "Green's House — Driveway",
    subtitle: 'Oak Lane · Home',
    areaId: 'greens_front_yard',
    spawn: { x: 1870, y: 0, facing: 1 },
    carZoneId: 'oak_school',
  },
  {
    id: 'waffle_stand',
    label: "Silver's Waffle Stand",
    subtitle: 'Neighbourhood Street · 60% Off!',
    areaId: 'neighbourhood_street',
    spawn: { x: 2420, y: 0, facing: -1 },
    carZoneId: 'oak_school',
  },
  {
    id: 'school_car_park',
    label: 'COLOURS High School — Car Park',
    subtitle: 'School Grounds & Classrooms',
    areaId: 'school_grounds',
    spawn: { x: 640, y: 0, facing: 1 },
    carZoneId: 'oak_school',
  },

  // Forest District (3 stops)
  {
    id: 'forest_trailhead_stop',
    label: 'Whispering Trailhead',
    subtitle: 'Forest Edge · Woodland Entrance',
    areaId: 'forest_edge_trail',
    spawn: { x: 220, y: 0, facing: 1 },
    carZoneId: 'forest',
  },
  {
    id: 'forest_glade_stop',
    label: 'Sunlit Birch Glade',
    subtitle: 'Birch Groves & Glade Run Trail',
    areaId: 'forest_sunlit_glade',
    spawn: { x: 200, y: 0, facing: 1 },
    carZoneId: 'forest',
  },
  {
    id: 'forest_ridge_stop',
    label: 'Pine Ridge Overlook',
    subtitle: 'Highland Summit Lookout',
    areaId: 'forest_pine_ridge',
    spawn: { x: 200, y: 0, facing: 1 },
    carZoneId: 'forest',
  },

  // Town Centre (4 stops)
  {
    id: 'town_centre_plaza',
    label: 'Town Centre Plaza',
    subtitle: 'High Street · Shops & Fountain',
    areaId: 'town_centre',
    spawn: { x: 640, y: 0, facing: 1 },
    carZoneId: 'town_centre',
  },
  {
    id: 'rainbow_mart_stop',
    label: 'Rainbow Mart',
    subtitle: 'Snacks, Wotsits & Bargains',
    areaId: 'rainbow_mart',
    spawn: { x: 240, y: 0, facing: 1 },
    carZoneId: 'town_centre',
  },
  {
    id: 'the_arcade_stop',
    label: 'The Arcade',
    subtitle: 'Cabinets, Claw Machine & Prizes',
    areaId: 'the_arcade',
    spawn: { x: 220, y: 0, facing: 1 },
    carZoneId: 'town_centre',
  },
  {
    id: 'town_hall_stop',
    label: 'Town Hall',
    subtitle: "Civic Square · Judge Teal's Courtroom",
    areaId: 'town_hall',
    spawn: { x: 240, y: 0, facing: 1 },
    carZoneId: 'town_centre',
  },

  // Downtown (5 stops)
  {
    id: 'downtown_shopping_stop',
    label: 'Downtown Shopping Centre',
    subtitle: 'Indoor Mall & Skylight Atrium',
    areaId: 'downtown_shopping_centre',
    spawn: { x: 210, y: 0, facing: 1 },
    carZoneId: 'downtown',
  },
  {
    id: 'downtown_market_stop',
    label: 'Market Lane',
    subtitle: "Coral's Stall & Noodle Counter",
    areaId: 'downtown_market_lane',
    spawn: { x: 185, y: 0, facing: 1 },
    carZoneId: 'downtown',
  },
  {
    id: 'downtown_civic_stop',
    label: 'Civic Boulevard',
    subtitle: 'Downtown Precinct & Promenade',
    areaId: 'downtown_civic_boulevard',
    spawn: { x: 210, y: 0, facing: 1 },
    carZoneId: 'downtown',
  },
  {
    id: 'downtown_police_stop',
    label: 'Police Station',
    subtitle: 'Front Desk & Case Notice Board',
    areaId: 'downtown_police_station',
    spawn: { x: 185, y: 0, facing: 1 },
    carZoneId: 'downtown',
  },
  {
    id: 'downtown_hospital_stop',
    label: 'Hospital Grounds',
    subtitle: 'Courtyard Gardens & Reception',
    areaId: 'downtown_hospital_grounds',
    spawn: { x: 190, y: 0, facing: 1 },
    carZoneId: 'downtown',
  },

  // Sandy Desert (2 stops)
  {
    id: 'sandy_desert_outpost',
    label: 'Sandy Desert Outpost',
    subtitle: "Golden Dunes & Turquoise's Trail",
    areaId: 'sandy_desert',
    spawn: { x: 420, y: 0, facing: 1 },
    carZoneId: 'desert',
  },
  {
    id: 'turquoises_lab_stop',
    label: "Turquoise's Secret Lab",
    subtitle: 'Desert Main Laboratory',
    areaId: 'turquoises_lab',
    spawn: { x: 220, y: 0, facing: 1 },
    carZoneId: 'desert',
  },
];

export const BUS_ROUTE_DESTINATIONS: FastTravelDestination[] = [
  {
    id: 'bus_oak_lane',
    label: "Oak Lane & Waffle Stand",
    subtitle: "Route 16 · Near Green's House",
    areaId: 'neighbourhood_street',
    spawn: { x: 900, y: 0, facing: 1 },
  },
  {
    id: 'bus_school_gates',
    label: 'COLOURS High School Gates',
    subtitle: 'Route 16 · School Grounds & Classrooms',
    areaId: 'neighbourhood_street',
    spawn: { x: 3242, y: 0, facing: 1 },
  },
  {
    id: 'bus_town_centre',
    label: 'Town Centre Plaza',
    subtitle: 'Route 16 · Rainbow Mart, Arcade & Town Hall',
    areaId: 'town_centre',
    spawn: { x: 640, y: 0, facing: 1 },
  },
];

export function getTransitDestinations(mode: TransitMode): FastTravelDestination[] {
  return mode === 'bus' ? BUS_ROUTE_DESTINATIONS : FAST_TRAVEL_DESTINATIONS;
}

export function isCurrentTransitStop(
  areaId: AreaId,
  playerX: number,
  dest: FastTravelDestination
): boolean {
  return areaId === dest.areaId && Math.abs(playerX - dest.spawn.x) < 260;
}

export const EXPLORATION_FIXED_DT = 1 / 60;

// Tuned 2D side-view exploration movement physics (60fps fixed step)
export const EXPLORATION_PHYSICS = {
  /** Renders Green at 1.35x combat rig scale so he fits room doors & furniture naturally */
  avatarScale: 1.35,
  playerWidth: 50,
  playerHeight: 154,
  maxWalkSpeed: 4.5,
  maxSprintSpeed: 7.4,
  walkAccel: 0.56,
  sprintAccel: 0.72,
  groundFriction: 0.62,
  airAccel: 0.44,
  airDrag: 0.12,
  gravity: 0.68,
  maxFallSpeed: 15.5,
  jumpVelocity: -13.6,
  doubleJumpVelocity: -12.6,
  jumpCutMultiplier: 0.58,
  coyoteFrames: 6,
  jumpBufferFrames: 6,
  maxAirJumps: 1,
  doubleJumpCueFrames: 16,
  dropThroughFrames: 14,
  walkStrideRate: 0.032,
  sprintStrideRate: 0.028,
  noticeDurationFrames: 360, // ~6 seconds for comfortable lore reading (still dismissible anytime)
  transitionHalfFrames: 11, // ~0.18s fade-out + ~0.18s fade-in
  cameraLerp: 0.14,
  cameraLeadX: 44,
  baseZoom: 1.0,
} as const;

export const EMPTY_EXPLORATION_INPUT: ExplorationInputState = {
  left: false,
  right: false,
  down: false,
  sprint: false,
  jump: false,
  jumpPressed: false,
  interactPressed: false,
};

export interface PlayerBounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export function getPlayerBounds(player: ExplorationPlayerState): PlayerBounds {
  const halfW = player.width * 0.5;
  return {
    left: player.x - halfW,
    right: player.x + halfW,
    top: player.y - player.height,
    bottom: player.y,
  };
}

function rectsOverlap(
  aLeft: number,
  aRight: number,
  aTop: number,
  aBottom: number,
  b: SolidCollider
): boolean {
  const bLeft = b.x;
  const bRight = b.x + b.width;
  const bTop = b.y;
  const bBottom = b.y + b.height;
  return aLeft < bRight && aRight > bLeft && aTop < bBottom && aBottom > bTop;
}

export function computeViewportWorldWidth(
  viewportWidth: number,
  viewportHeight: number,
  zoom: number = EXPLORATION_PHYSICS.baseZoom
): { scale: number; visibleWorldWidth: number } {
  const safeW = Math.max(320, viewportWidth);
  const safeH = Math.max(240, viewportHeight);
  // Consistent framing scale across resolutions so character and furniture stay clearly framed
  const baseScale = Math.min(safeW / 1240, safeH / 700);
  const scale = Math.max(0.45, baseScale * zoom);
  return {
    scale,
    visibleWorldWidth: safeW / scale,
  };
}

export function clampCameraX(
  desiredX: number,
  worldWidth: number,
  visibleWorldWidth: number
): number {
  if (visibleWorldWidth >= worldWidth) {
    return worldWidth * 0.5;
  }
  const halfView = visibleWorldWidth * 0.5;
  return Math.max(halfView, Math.min(worldWidth - halfView, desiredX));
}

/**
 * Maximum per-tick downward terrain drop (world Y pixels) that a grounded actor
 * sticks to smoothly when walking downhill on a `groundProfile` slope.
 * Steeper drops (> 16px) detach cleanly so gravity takes over on steps/ledges.
 */
const MAX_TERRAIN_SLOPE_SNAP_DOWN = 16;

/**
 * Evaluates the main ground surface Y coordinate at horizontal position `x`.
 *
 * Behaviour & conventions:
 * - Zero heap allocations (safe for per-frame physics, NPC, chase, and shadow queries).
 * - Legacy fallback: when `area.groundProfile` is omitted/empty, `x` is non-finite,
 *   or all profile segments are malformed, returns `area.floorY` (or `0` if non-finite).
 * - Malformed segments (non-finite coordinates or `x2 < x1`) are safely ignored.
 * - Zero-width segments (`x1 === x2`) resolve to `y2` without division by zero.
 * - Shared boundary convention: interior segments are treated as half-open `[x1, x2)`
 *   when another valid segment starts at `x`, so crossing a shared boundary `x = segA.x2 = segB.x1`
 *   deterministically resolves to `segB.y1` regardless of segment ordering.
 * - Coordinates outside the profile clamp to the leftmost valid segment's `y1` (left)
 *   or rightmost valid segment's `y2` (right); coordinates in gaps between disconnected
 *   segments resolve to the nearest valid segment endpoint Y.
 */
export function getFloorYAt(area: AreaDefinition, x: number): number {
  const fallbackY = Number.isFinite(area.floorY) ? area.floorY : 0;
  const profile = area.groundProfile;
  if (!profile || profile.length === 0 || !Number.isFinite(x)) {
    return fallbackY;
  }

  let hasValid = false;
  let leftmostX = Number.POSITIVE_INFINITY;
  let leftmostY = fallbackY;
  let rightmostX = Number.NEGATIVE_INFINITY;
  let rightmostY = fallbackY;

  let foundMatch = false;
  let matchedStrict = false;
  let matchedSegX1 = Number.NEGATIVE_INFINITY;
  let matchedY = fallbackY;

  let nearestGapDist = Number.POSITIVE_INFINITY;
  let nearestGapY = fallbackY;

  for (let i = 0; i < profile.length; i += 1) {
    const seg = profile[i];
    if (
      !seg ||
      !Number.isFinite(seg.x1) ||
      !Number.isFinite(seg.x2) ||
      !Number.isFinite(seg.y1) ||
      !Number.isFinite(seg.y2) ||
      seg.x2 < seg.x1
    ) {
      continue;
    }

    hasValid = true;

    if (seg.x1 < leftmostX) {
      leftmostX = seg.x1;
      leftmostY = seg.y1;
    }
    if (seg.x2 > rightmostX) {
      rightmostX = seg.x2;
      rightmostY = seg.y2;
    }

    if (x >= seg.x1 && x <= seg.x2) {
      const span = seg.x2 - seg.x1;
      const segY = span === 0 ? seg.y2 : seg.y1 + ((x - seg.x1) / span) * (seg.y2 - seg.y1);
      const isStrict = x < seg.x2;

      if (
        !foundMatch ||
        (isStrict && !matchedStrict) ||
        (isStrict === matchedStrict && seg.x1 >= matchedSegX1)
      ) {
        foundMatch = true;
        matchedStrict = isStrict;
        matchedSegX1 = seg.x1;
        matchedY = segY;
      }
    } else if (!foundMatch) {
      if (x < seg.x1) {
        const dist = seg.x1 - x;
        if (dist < nearestGapDist) {
          nearestGapDist = dist;
          nearestGapY = seg.y1;
        }
      } else {
        const dist = x - seg.x2;
        if (dist < nearestGapDist) {
          nearestGapDist = dist;
          nearestGapY = seg.y2;
        }
      }
    }
  }

  if (!hasValid) {
    return fallbackY;
  }
  if (foundMatch) {
    return matchedY;
  }
  if (x < leftmostX) {
    return leftmostY;
  }
  if (x > rightmostX) {
    return rightmostY;
  }
  return nearestGapY;
}

/**
 * Surfaces a coordinate that would otherwise spawn buried beneath a `groundProfile`
 * slope while leaving legacy areas and elevated platform spawns untouched.
 */
function resolveTerrainGroundedY(area: AreaDefinition, x: number, y: number): number {
  if (!area.groundProfile || area.groundProfile.length === 0) {
    return y;
  }
  const floorY = getFloorYAt(area, x);
  return y > floorY ? floorY : y;
}

export function clampCameraY(
  desiredY: number,
  cameraBounds?: AreaCameraBounds
): number {
  if (
    !cameraBounds ||
    !Number.isFinite(cameraBounds.minY) ||
    !Number.isFinite(cameraBounds.maxY)
  ) {
    return desiredY;
  }
  const minY = Math.min(cameraBounds.minY, cameraBounds.maxY);
  const maxY = Math.max(cameraBounds.minY, cameraBounds.maxY);
  return Math.max(minY, Math.min(maxY, desiredY));
}

export function resolveExplorationCameraTargetY(
  area: AreaDefinition,
  focusY: number,
  mode: 'explore' | 'chase' | 'scene' = 'explore'
): number {
  const safeFocusY = Number.isFinite(focusY) ? focusY : 0;
  const hasCustomBounds =
    area.cameraBounds !== undefined &&
    Number.isFinite(area.cameraBounds.minY) &&
    Number.isFinite(area.cameraBounds.maxY);
  const hasCustomBias =
    area.verticalFollowBias !== undefined && Number.isFinite(area.verticalFollowBias);

  // Preserve exact legacy vertical camera behaviour when no vertical config is provided
  if (!hasCustomBounds && !hasCustomBias) {
    if (mode === 'scene') {
      return Math.max(-118, Math.min(28, safeFocusY * 0.34 + 14));
    }
    if (mode === 'chase') {
      return Math.max(-124, Math.min(0, safeFocusY * 0.34));
    }
    return Math.max(-118, Math.min(0, safeFocusY * 0.34));
  }

  const bias = hasCustomBias ? area.verticalFollowBias! : 0;
  if (hasCustomBounds) {
    const rawTargetY = (mode === 'scene' ? safeFocusY + 14 : safeFocusY) + bias;
    return clampCameraY(rawTargetY, area.cameraBounds);
  }

  // Custom verticalFollowBias only: shift the legacy vertical envelope smoothly
  const rawTargetY = (mode === 'scene' ? safeFocusY * 0.34 + 14 : safeFocusY * 0.34) + bias;
  if (mode === 'scene') {
    return Math.max(-118 + bias, Math.min(28 + bias, rawTargetY));
  }
  if (mode === 'chase') {
    return Math.max(-124 + bias, Math.min(bias, rawTargetY));
  }
  return Math.max(-118 + bias, Math.min(bias, rawTargetY));
}

export function resolveAreaSubtitle(area: AreaDefinition, playerX: number): string {
  if (!area.subZones || area.subZones.length === 0) {
    return area.subtitle;
  }
  for (const zone of area.subZones) {
    if (playerX >= zone.startX && playerX < zone.endX) {
      return zone.name;
    }
  }
  return area.subZones[area.subZones.length - 1].name;
}

export function getTransitionFadeAlpha(state: ExplorationState): number {
  const tr = state.transition;
  if (!tr) return 0;
  const t = Math.max(0, Math.min(1, tr.frame / Math.max(1, tr.durationFrames)));
  // Smooth ease-in-out curve for crisp, non-jarring fades
  const eased = t * t * (3 - 2 * t);
  return tr.phase === 'fade_out' ? eased : 1 - eased;
}

export const SET_PIECE_DEFAULTS = {
  interactRange: 76,
  maxVerticalDelta: 68,
  propMaxHp: 2,
  sprintBlendThreshold: 0.55,
  telegraphFrames: 54,
  activeFrames: 44,
  hazardCooldownFrames: 68,
  recoilVx: 6.8,
  recoilVy: -6.6,
  recoilCooldownFrames: 26,
  maxParticles: 64,
} as const;

export function resolveHazardCyclePhase(
  def: Pick<
    WorldSetPieceDefinition,
    'telegraphFrames' | 'activeFrames' | 'hazardCooldownFrames'
  >,
  cycleFrame: number,
  suppressed: boolean
): { phase: HazardPhase; progress: number } {
  if (suppressed) {
    return { phase: 'suppressed', progress: 0 };
  }
  const telegraph = Math.max(1, def.telegraphFrames ?? SET_PIECE_DEFAULTS.telegraphFrames);
  const active = Math.max(1, def.activeFrames ?? SET_PIECE_DEFAULTS.activeFrames);
  const cooldown = Math.max(
    1,
    def.hazardCooldownFrames ?? SET_PIECE_DEFAULTS.hazardCooldownFrames
  );
  const total = telegraph + active + cooldown;
  const f = ((Math.floor(cycleFrame) % total) + total) % total;

  if (f < telegraph) {
    return { phase: 'telegraph', progress: f / telegraph };
  }
  if (f < telegraph + active) {
    return { phase: 'active', progress: (f - telegraph) / active };
  }
  return { phase: 'cooldown', progress: (f - telegraph - active) / cooldown };
}

export function createAreaSetPieces(
  area: AreaDefinition,
  persistedRelayStates?: Record<string, boolean>,
  persistedBrokenSetPieces?: Record<string, boolean>
): WorldSetPieceRuntime[] {
  const defs = area.setPieces;
  if (!defs || defs.length === 0) return [];
  return defs.map((def) => {
    const maxHp = Math.max(1, def.maxHp ?? SET_PIECE_DEFAULTS.propMaxHp);
    const offset = def.cycleOffsetFrames ?? 0;
    const persistedKey = `${area.id}:${def.id}`;
    const isPersistedActive =
      def.kind === 'toggle_relay' &&
      Boolean(def.persistRelayAcrossVisits) &&
      Boolean(persistedRelayStates?.[persistedKey]);
    const isPersistedBroken =
      def.kind === 'destructible_prop' &&
      Boolean(def.persistBrokenAcrossVisits) &&
      Boolean(persistedBrokenSetPieces?.[persistedKey]);
    const initialHazard =
      def.kind === 'reactive_hazard'
        ? resolveHazardCyclePhase(def, offset, false)
        : { phase: 'cooldown' as HazardPhase, progress: 0 };
    return {
      id: def.id,
      kind: def.kind,
      relayStatus: isPersistedActive ? 'active' : 'idle',
      relayRemainingFrames: 0,
      hp: isPersistedBroken ? 0 : maxHp,
      maxHp,
      broken: isPersistedBroken,
      hitFlashFrames: 0,
      hazardPhase: initialHazard.phase,
      hazardCycleFrame: offset,
      hazardPhaseProgress: initialHazard.progress,
      hazardRecoilCooldownFrames: 0,
    };
  });
}

export function resetAreaSetPieces(state: ExplorationState): void {
  state.setPieces = createAreaSetPieces(
    state.area,
    state.persistedRelayStates,
    state.persistedBrokenSetPieces
  );
  state.setPieceParticles = [];
  state.nearbySetPieceId = null;
  invalidateDynamicColliderCache(state);
}

export function getSetPieceDefinition(
  area: AreaDefinition,
  id: string
): WorldSetPieceDefinition | null {
  return area.setPieces?.find((sp) => sp.id === id) ?? null;
}

export function getSetPieceRuntime(
  state: ExplorationState,
  id: string
): WorldSetPieceRuntime | null {
  return state.setPieces.find((sp) => sp.id === id) ?? null;
}

export function isHazardSuppressed(
  state: ExplorationState,
  hazardId: string
): boolean {
  const defs = state.area.setPieces;
  if (!defs || defs.length === 0) return false;
  for (const def of defs) {
    if (def.kind !== 'toggle_relay' || def.suppressesHazardId !== hazardId) {
      continue;
    }
    const rt = getSetPieceRuntime(state, def.id);
    if (rt && rt.relayStatus === 'active') {
      return true;
    }
  }
  return false;
}

/**
 * Update 2D.9 (A9): Resolves horizontal NPC movement against solid area colliders
 * so travelling, following, and approaching NPCs never walk straight through tall walls
 * or un-cleared solid obstacles. Returns the clamped X, whether movement was blocked,
 * and the height of the blocking solid above the NPC's feet so low obstacles can still be hopped.
 */
function resolveNpcHorizontalMove(
  npc: ExplorationNpcRuntime,
  desiredDx: number,
  state: ExplorationState
): { nextX: number; blocked: boolean; solidHeight: number } {
  const { area } = state;
  let candidateX = clampNpcX(area, npc.x + desiredDx);
  if (Math.abs(candidateX - npc.x) < 0.001) {
    return { nextX: candidateX, blocked: false, solidHeight: 0 };
  }

  const halfW = EXPLORATION_PHYSICS.playerWidth * 0.44;
  const npcTop = npc.y - EXPLORATION_PHYSICS.playerHeight * 0.85;
  const npcBottom = npc.y - 2;
  const queryMinX = Math.min(npc.x, candidateX) - halfW - 6;
  const queryMaxX = Math.max(npc.x, candidateX) + halfW + 6;
  const candidates = queryAreaColliders(
    state,
    queryMinX,
    queryMaxX,
    npcTop,
    npcBottom,
    npcQueryScratch
  );

  let blocked = false;
  let solidHeight = 0;
  for (let i = 0; i < candidates.length; i += 1) {
    const col = candidates[i];
    if (col.type !== 'solid') continue;
    if (npcBottom <= col.y || npcTop >= col.y + col.height) continue;

    if (desiredDx > 0) {
      if (npc.x + halfW <= col.x + 8 && candidateX + halfW > col.x) {
        candidateX = Math.max(npc.x, col.x - halfW);
        blocked = true;
        solidHeight = Math.max(solidHeight, npc.y - col.y);
      }
    } else if (desiredDx < 0) {
      const colRight = col.x + col.width;
      if (npc.x - halfW >= colRight - 8 && candidateX - halfW < colRight) {
        candidateX = Math.min(npc.x, colRight + halfW);
        blocked = true;
        solidHeight = Math.max(solidHeight, npc.y - col.y);
      }
    }
  }

  return { nextX: clampNpcX(area, candidateX), blocked, solidHeight };
}

export function getActiveAreaColliders(state: ExplorationState): SolidCollider[] {
  return getCachedActiveAreaColliders(state);
}

function getPropBounds(def: WorldSetPieceDefinition): {
  left: number;
  right: number;
  top: number;
  bottom: number;
} {
  if (def.blockingCollider) {
    return {
      left: def.blockingCollider.x,
      right: def.blockingCollider.x + def.blockingCollider.width,
      top: def.blockingCollider.y,
      bottom: def.blockingCollider.y + def.blockingCollider.height,
    };
  }
  return {
    left: def.x - def.width * 0.5,
    right: def.x + def.width * 0.5,
    top: def.y - def.height,
    bottom: def.y,
  };
}

function getHazardBounds(def: WorldSetPieceDefinition): {
  left: number;
  right: number;
  top: number;
  bottom: number;
} {
  if (def.hazardBounds) {
    return {
      left: def.hazardBounds.x,
      right: def.hazardBounds.x + def.hazardBounds.width,
      top: def.hazardBounds.y,
      bottom: def.hazardBounds.y + def.hazardBounds.height,
    };
  }
  return {
    left: def.x - def.width * 0.5,
    right: def.x + def.width * 0.5,
    top: def.y - def.height,
    bottom: def.y,
  };
}

function spawnSetPieceBurst(
  state: ExplorationState,
  x: number,
  y: number,
  color: string,
  count: number,
  shape: WorldSetPieceParticle['shape'],
  dirBias = 0,
  speedScale = 1
): void {
  const seedBase = (state.frameCount * 31 + Math.round(x) * 7 + count * 13) >>> 0;
  for (let i = 0; i < count; i += 1) {
    const h1 = (((seedBase + i * 2654435761) >>> 0) % 1000) / 1000;
    const h2 = (((seedBase + (i + 17) * 2246822519) >>> 0) % 1000) / 1000;
    const angle = -Math.PI * (0.12 + h1 * 0.76);
    const spd = (2.1 + h2 * 4.4) * speedScale;
    const vx = Math.cos(angle) * spd + dirBias * (1.8 + h1 * 2.2);
    const vy = Math.sin(angle) * spd - (shape === 'puff' ? 0.6 : 1.6);
    state.setPieceParticles.push({
      x: x + (h1 - 0.5) * 22,
      y: y + (h2 - 0.5) * 18,
      vx,
      vy,
      size: shape === 'puff' ? 9 + h2 * 8 : shape === 'spark' ? 5 + h1 * 5 : 6 + h2 * 7,
      rotation: h1 * Math.PI * 2,
      vRot: (h2 - 0.5) * 0.34,
      color,
      outline: '#111827',
      life: 0,
      maxLife: shape === 'puff' ? 22 + Math.floor(h2 * 10) : 26 + Math.floor(h1 * 16),
      shape,
    });
  }
  if (state.setPieceParticles.length > SET_PIECE_DEFAULTS.maxParticles) {
    state.setPieceParticles.splice(
      0,
      state.setPieceParticles.length - SET_PIECE_DEFAULTS.maxParticles
    );
  }
}

export function damageDestructibleProp(
  state: ExplorationState,
  def: WorldSetPieceDefinition,
  rt: WorldSetPieceRuntime,
  damage: number,
  impactDir: 1 | -1
): boolean {
  if (def.kind !== 'destructible_prop' || rt.broken || damage <= 0) {
    return false;
  }
  rt.hp = Math.max(0, rt.hp - damage);
  rt.hitFlashFrames = 10;
  const centerY = def.y - def.height * 0.5;

  if (rt.hp <= 0) {
    rt.broken = true;
    if (def.persistBrokenAcrossVisits) {
      const persistedKey = `${state.areaId}:${def.id}`;
      state.persistedBrokenSetPieces[persistedKey] = true;
      const updated = recordPersistedBrokenSetPiece(
        state.explorationProgress,
        persistedKey,
        true
      );
      if (updated.changed) {
        state.explorationProgress = updated.save;
        persistExplorationProgress(state);
      }
    }
    invalidateDynamicColliderCache(state);
    clearWayfinderCaches();
    spawnSetPieceBurst(state, def.x, centerY, def.accentColor, 10, 'chip', impactDir, 1.25);
    spawnSetPieceBurst(state, def.x, centerY + 8, '#F8FAFC', 5, 'puff', impactDir * 0.5, 0.85);
    spawnSetPieceBurst(state, def.x, centerY - 6, '#FACC15', 4, 'spark', impactDir, 1.1);
  } else {
    spawnSetPieceBurst(state, def.x, centerY, def.accentColor, 5, 'chip', impactDir, 0.85);
    spawnSetPieceBurst(state, def.x, centerY, '#F8FAFC', 3, 'puff', impactDir * 0.3, 0.6);
  }
  return true;
}

export function isInteractableUnlocked(
  state: ExplorationState,
  obj: InteractableObject
): boolean {
  const reqId = obj.requiresBrokenSetPieceId;
  if (!reqId) return true;
  const rt = getSetPieceRuntime(state, reqId);
  if (rt) return rt.broken;
  return Boolean(state.persistedBrokenSetPieces[`${state.areaId}:${reqId}`]);
}

function syncSuppressedHazardsForRelay(
  state: ExplorationState,
  relayDef: WorldSetPieceDefinition
): void {
  if (!relayDef.suppressesHazardId) return;
  const hazDef = getSetPieceDefinition(state.area, relayDef.suppressesHazardId);
  const hazRt = getSetPieceRuntime(state, relayDef.suppressesHazardId);
  if (!hazDef || !hazRt) return;
  const suppressed = isHazardSuppressed(state, hazDef.id);
  const next = resolveHazardCyclePhase(hazDef, hazRt.hazardCycleFrame, suppressed);
  hazRt.hazardPhase = next.phase;
  hazRt.hazardPhaseProgress = next.progress;
}

function toggleRelaySetPiece(
  state: ExplorationState,
  def: WorldSetPieceDefinition,
  rt: WorldSetPieceRuntime
): void {
  const nextActive = rt.relayStatus === 'idle';
  rt.relayStatus = nextActive ? 'active' : 'idle';
  rt.relayRemainingFrames = nextActive ? Math.max(0, def.cooldownFrames ?? 0) : 0;
  rt.hitFlashFrames = 12;
  if (def.persistRelayAcrossVisits) {
    const persistedKey = `${state.areaId}:${def.id}`;
    state.persistedRelayStates[persistedKey] = nextActive;
    const updated = recordPersistedRelayState(
      state.explorationProgress,
      persistedKey,
      nextActive
    );
    if (updated.changed) {
      state.explorationProgress = updated.save;
      persistExplorationProgress(state);
    }
  }
  invalidateDynamicColliderCache(state);
  clearWayfinderCaches();

  syncSuppressedHazardsForRelay(state, def);

  spawnSetPieceBurst(
    state,
    def.x,
    def.y - def.height * 0.6,
    nextActive ? def.accentColor : '#94A3B8',
    6,
    'spark',
    0,
    0.9
  );
  // Blue Telekinetic Reach feedback burst when activating a relay from extended distance
  const baseRelayRange = def.interactRange ?? SET_PIECE_DEFAULTS.interactRange;
  if (
    getCharacterExplorationPerk(state.player.avatarId).relayInteractRangeBonusPx > 0 &&
    Math.abs(state.player.x - def.x) > baseRelayRange
  ) {
    spawnSetPieceBurst(
      state,
      state.player.x,
      state.player.y - state.player.height * 0.55,
      '#3B82F6',
      5,
      'spark',
      def.x >= state.player.x ? 1 : -1,
      0.85
    );
    spawnSetPieceBurst(
      state,
      def.x,
      def.y - def.height * 0.55,
      '#60A5FA',
      6,
      'spark',
      0,
      1.0
    );
  }
  if (def.linkedCollider) {
    const cx = def.linkedCollider.x + def.linkedCollider.width * 0.5;
    const cy = def.linkedCollider.y + def.linkedCollider.height * 0.5;
    spawnSetPieceBurst(state, cx, cy, def.accentColor, 6, 'puff', 0, 0.75);
  }
}

export function findNearestSetPiece(
  state: ExplorationState
): { def: WorldSetPieceDefinition; rt: WorldSetPieceRuntime } | null {
  if (
    state.transition ||
    state.fastTravelOpen ||
    state.activeDialogue ||
    state.characterSwitcherOpen ||
    state.activeEncounter?.engaged ||
    state.story.activeScene ||
    state.story.journalOpen
  ) {
    return null;
  }
  const defs = state.area.setPieces;
  if (!defs || defs.length === 0) return null;

  const { player } = state;
  let best: { def: WorldSetPieceDefinition; rt: WorldSetPieceRuntime } | null = null;
  let bestDist = Number.POSITIVE_INFINITY;

  for (let i = 0; i < defs.length; i += 1) {
    const def = defs[i];
    if (def.kind === 'reactive_hazard') continue;
    const rt = state.setPieces[i]?.id === def.id
      ? state.setPieces[i]
      : getSetPieceRuntime(state, def.id);
    if (!rt) continue;
    if (def.kind === 'destructible_prop' && rt.broken) continue;

    const range = getEffectiveSetPieceInteractRange(
      player.avatarId,
      def,
      SET_PIECE_DEFAULTS.interactRange
    );
    const dx = Math.abs(player.x - def.x);
    if (dx > range) continue;

    const maxVert = getEffectiveSetPieceVerticalRange(
      player.avatarId,
      def,
      SET_PIECE_DEFAULTS.maxVerticalDelta
    );
    const dy = Math.abs(player.y - def.y);
    if (dy > maxVert) continue;

    if (dx < bestDist) {
      bestDist = dx;
      best = { def, rt };
    }
  }
  return best;
}

export function triggerSetPieceInteraction(
  state: ExplorationState,
  targetId?: string
): boolean {
  const match = targetId
    ? (() => {
        const def = getSetPieceDefinition(state.area, targetId);
        const rt = getSetPieceRuntime(state, targetId);
        return def && rt ? { def, rt } : null;
      })()
    : findNearestSetPiece(state);
  if (!match) return false;
  const { def, rt } = match;

  if (def.kind === 'toggle_relay') {
    state.interactionCount += 1;
    state.lastTriggeredInteractableId = def.id;
    toggleRelaySetPiece(state, def, rt);
    refreshNearbyTargets(state);
    return true;
  }
  if (def.kind === 'destructible_prop' && !rt.broken) {
    state.interactionCount += 1;
    state.lastTriggeredInteractableId = def.id;
    damageDestructibleProp(state, def, rt, 1, state.player.facing);
    refreshNearbyTargets(state);
    return true;
  }
  return false;
}

function stepAreaSetPieces(state: ExplorationState, paused: boolean): void {
  // Always decay particles gently so shatter debris finishes cleanly
  for (let i = state.setPieceParticles.length - 1; i >= 0; i -= 1) {
    const p = state.setPieceParticles[i];
    p.life += 1;
    if (p.life >= p.maxLife) {
      state.setPieceParticles.splice(i, 1);
      continue;
    }
    p.x += p.vx;
    p.y += p.vy;
    if (p.shape === 'chip') {
      p.vy += 0.28;
      p.vx *= 0.96;
    } else if (p.shape === 'spark') {
      p.vy += 0.1;
      p.vx *= 0.94;
    } else {
      p.vx *= 0.92;
      p.vy *= 0.92;
    }
    p.rotation += p.vRot;
  }

  if (paused) return;
  const defs = state.area.setPieces;
  if (!defs || defs.length === 0 || state.setPieces.length === 0) return;

  // Pass 1: Step relays & flash/cooldown timers
  for (let i = 0; i < defs.length; i += 1) {
    const def = defs[i];
    const rt = state.setPieces[i]?.id === def.id
      ? state.setPieces[i]
      : getSetPieceRuntime(state, def.id);
    if (!rt) continue;

    if (rt.hitFlashFrames > 0) rt.hitFlashFrames -= 1;
    if (rt.hazardRecoilCooldownFrames > 0) rt.hazardRecoilCooldownFrames -= 1;

    if (
      def.kind === 'toggle_relay' &&
      rt.relayStatus === 'active' &&
      rt.relayRemainingFrames > 0
    ) {
      rt.relayRemainingFrames -= 1;
      if (rt.relayRemainingFrames <= 0) {
        rt.relayStatus = 'idle';
        rt.relayRemainingFrames = 0;
        invalidateDynamicColliderCache(state);
        clearWayfinderCaches();
        syncSuppressedHazardsForRelay(state, def);
        spawnSetPieceBurst(
          state,
          def.x,
          def.y - def.height * 0.5,
          '#94A3B8',
          4,
          'spark',
          0,
          0.65
        );
      }
    }
  }

  // Pass 2: Step reactive hazards & apply non-lethal knockback recoil on active contact
  const { player } = state;
  const pb = getPlayerBounds(player);
  for (let i = 0; i < defs.length; i += 1) {
    const def = defs[i];
    if (def.kind !== 'reactive_hazard') continue;
    const rt = state.setPieces[i]?.id === def.id
      ? state.setPieces[i]
      : getSetPieceRuntime(state, def.id);
    if (!rt) continue;

    const suppressed = isHazardSuppressed(state, def.id);
    if (!suppressed) {
      rt.hazardCycleFrame += 1;
    }
    const next = resolveHazardCyclePhase(def, rt.hazardCycleFrame, suppressed);
    rt.hazardPhase = next.phase;
    rt.hazardPhaseProgress = next.progress;

    if (rt.hazardPhase === 'active' && rt.hazardRecoilCooldownFrames === 0) {
      const hb = getHazardBounds(def);
      const overlaps =
        pb.left < hb.right &&
        pb.right > hb.left &&
        pb.top < hb.bottom &&
        pb.bottom > hb.top;
      if (overlaps) {
        const pushDir: 1 | -1 = player.x >= def.x ? 1 : -1;
        const baseRecoilVx = def.recoilVx ?? SET_PIECE_DEFAULTS.recoilVx;
        const baseRecoilVy = def.recoilVy ?? SET_PIECE_DEFAULTS.recoilVy;
        const { recoilVx, recoilVy } = state.story.activeChase
          ? { recoilVx: baseRecoilVx, recoilVy: baseRecoilVy }
          : getEffectiveHazardRecoil(player.avatarId, baseRecoilVx, baseRecoilVy);
        player.vx = pushDir * recoilVx;
        player.vy = recoilVy;
        player.grounded = false;
        player.standingOnId = null;
        player.coyoteFrames = 0;
        player.sprinting = false;
        player.sprintBlend = 0;
        player.expression.landImpact = Math.max(player.expression.landImpact, 0.85);
        rt.hazardRecoilCooldownFrames = SET_PIECE_DEFAULTS.recoilCooldownFrames;
        rt.hitFlashFrames = 10;
        spawnSetPieceBurst(
          state,
          player.x,
          player.y - player.height * 0.45,
          def.accentColor,
          7,
          'spark',
          pushDir,
          1.1
        );
      }
    }
  }
}

function resolveSpawnStandingSurface(
  area: AreaDefinition,
  x: number,
  y: number,
  playerWidth: number,
  colliders?: readonly SolidCollider[]
): string {
  if (Math.abs(y - getFloorYAt(area, x)) <= 2) {
    return 'floor';
  }
  const halfW = playerWidth * 0.5;
  const candidates =
    colliders ??
    querySpatialIndex(
      getStaticAreaColliderIndex(area),
      x - halfW,
      x + halfW,
      y - 8,
      y + 8,
      area.solids,
      utilityQueryScratch
    );
  for (const solid of candidates) {
    if (
      x + halfW > solid.x &&
      x - halfW < solid.x + solid.width &&
      Math.abs(y - solid.y) <= 6
    ) {
      return solid.id;
    }
  }
  return 'floor';
}

export function createInitialCharacterLocations(
  initialAreaId: AreaId,
  initialSpawn: AreaSpawnPoint,
  initialAvatarId: FighterId
): Record<FighterId, SavedCharacterLocation> {
  const locs = {} as Record<FighterId, SavedCharacterLocation>;
  for (const opt of PLAYABLE_EXPLORATION_FIGHTERS) {
    const def = COLOURITE_CAST[opt.id];
    locs[opt.id] = {
      areaId: def.areaId,
      x: def.anchorX,
      y: def.anchorY,
      facing: def.defaultFacing,
    };
  }
  locs[initialAvatarId] = {
    areaId: initialAreaId,
    x: initialSpawn.x,
    y: initialSpawn.y,
    facing: initialSpawn.facing,
  };
  return locs;
}

export function resolveSavedLocationLabel(loc: SavedCharacterLocation): string {
  const area = getExplorationArea(loc.areaId);
  const sub = resolveAreaSubtitle(area, loc.x);
  if (area.id === 'greens_living_room') {
    return sub === 'Living Room' ? "Green's House" : sub;
  }
  if (area.id === 'greens_house_upstairs') {
    return sub === 'Upstairs Bathroom' ? 'Upstairs Bathroom' : 'Upstairs Hallway';
  }
  if (area.id === 'greens_house_third_floor') {
    return '3rd Floor Wing';
  }
  if (area.id === 'greens_front_yard') {
    return 'Front Yard';
  }
  if (area.id === 'greens_back_garden') {
    return 'Back Garden';
  }
  if (area.id === 'greens_basement') {
    return 'Basement';
  }
  if (area.id === 'greens_garage') {
    return 'Garage';
  }
  if (area.id === 'school_grounds') {
    return 'School Grounds';
  }
  if (area.id === 'school_hallway') {
    return 'School Hallway';
  }
  return area.name;
}

function resolveGroundedSurfaceY(
  area: AreaDefinition,
  x: number,
  y: number,
  playerWidth: number,
  colliders?: readonly SolidCollider[]
): number {
  const halfW = playerWidth * 0.5;
  let bestY = getFloorYAt(area, x);
  const candidates =
    colliders ??
    querySpatialIndex(
      getStaticAreaColliderIndex(area),
      x - halfW,
      x + halfW,
      Math.min(y - 4, bestY - 4),
      Math.max(y + 4, bestY + 4),
      area.solids,
      utilityQueryScratch
    );
  for (const solid of candidates) {
    if (
      x + halfW > solid.x &&
      x - halfW < solid.x + solid.width &&
      solid.y >= y - 2 &&
      solid.y < bestY
    ) {
      bestY = solid.y;
    }
  }
  return bestY;
}

export function syncActiveCharacterLocation(state: ExplorationState): void {
  let savedY = state.player.y;
  if (!state.player.grounded) {
    const halfW = state.player.width * 0.5;
    const floorY = getFloorYAt(state.area, state.player.x);
    const candidates = queryAreaColliders(
      state,
      state.player.x - halfW,
      state.player.x + halfW,
      Math.min(state.player.y - 4, floorY - 4),
      Math.max(state.player.y + 4, floorY + 4),
      utilityQueryScratch
    );
    savedY = resolveGroundedSurfaceY(
      state.area,
      state.player.x,
      state.player.y,
      state.player.width,
      candidates
    );
  }
  state.characterLocations[state.player.avatarId] = {
    areaId: state.areaId,
    x: state.player.x,
    y: savedY,
    facing: state.player.facing,
  };
}

/**
 * Single Anti-Duplication NPC Resolver for every area in Free Roam & Story Mode.
 * Enforces strict priority:
 *   1. Active Player Avatar (never duplicated as an NPC)
 *   2. Staged Pre-Mission / Active Story Cast (distinct mood & safe staged coordinates)
 *   3. Regular Free Roam NPCs (COLOURITE_CAST + post-mission aftermath mood overrides)
 */
export interface AreaExitStep {
  exitX: number;
  targetAreaId: AreaId;
  targetSpawnX: number;
  hops: number;
}

function collectAreaTransitions(areaDef: AreaDefinition): AreaExitStep[] {
  const steps: AreaExitStep[] = [];
  for (const obj of areaDef.interactables) {
    if (obj.actionKind !== 'transition' || !obj.targetAreaId || !obj.targetSpawn) {
      continue;
    }
    steps.push({
      exitX: obj.x,
      targetAreaId: obj.targetAreaId,
      targetSpawnX: obj.targetSpawn.x,
      hops: 1,
    });
  }
  for (const ex of areaDef.exits) {
    if (!ex.targetAreaId) continue;
    steps.push({
      exitX: ex.x + ex.width * 0.5,
      targetAreaId: ex.targetAreaId,
      targetSpawnX: ex.targetSpawnX ?? 0,
      hops: 1,
    });
  }
  return steps;
}

/**
 * Deterministic BFS over real EXPLORATION_AREAS doorway/road exits so autonomous
 * NPCs always walk/run to an actual area exit when moving between areas.
 */
export function findNextExitTowardArea(
  fromAreaId: AreaId,
  toAreaId: AreaId
): AreaExitStep | null {
  if (fromAreaId === toAreaId) return null;
  const visited = new Set<AreaId>([fromAreaId]);
  const queue: Array<{
    areaId: AreaId;
    firstStep: AreaExitStep | null;
    hops: number;
  }> = [{ areaId: fromAreaId, firstStep: null, hops: 0 }];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const areaDef = EXPLORATION_AREAS[current.areaId];
    if (!areaDef) continue;

    for (const candidate of collectAreaTransitions(areaDef)) {
      const nextAreaId = candidate.targetAreaId;
      const step: AreaExitStep = current.firstStep ?? {
        exitX: candidate.exitX,
        targetAreaId: nextAreaId,
        targetSpawnX: candidate.targetSpawnX,
        hops: current.hops + 1,
      };
      if (nextAreaId === toAreaId) {
        return {
          ...step,
          hops: current.hops + 1,
        };
      }
      if (!visited.has(nextAreaId)) {
        visited.add(nextAreaId);
        queue.push({
          areaId: nextAreaId,
          firstStep: step,
          hops: current.hops + 1,
        });
      }
    }
  }
  return null;
}

function findNearestAreaExit(
  area: AreaDefinition,
  fromX: number,
  preferredDir?: -1 | 1
): AreaExitStep | null {
  let best: AreaExitStep | null = null;
  let bestScore = Number.POSITIVE_INFINITY;
  for (const candidate of collectAreaTransitions(area)) {
    const dx = candidate.exitX - fromX;
    let score = Math.abs(dx);
    if (preferredDir && dx * preferredDir < -24) {
      score += 1800;
    }
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return best;
}

function clampNpcX(area: AreaDefinition, x: number): number {
  const minX = area.wallThickness + 44;
  const maxX = area.worldWidth - area.wallThickness - 44;
  return Math.max(minX, Math.min(maxX, x));
}

function syncContinuityCharacterLocation(
  state: ExplorationState,
  id: ColouriteNpcId,
  areaId: AreaId,
  x: number,
  y: number,
  facing: -1 | 1
): void {
  const def = COLOURITE_CAST[id];
  if (def?.playableFighterId) {
    state.characterLocations[def.playableFighterId] = {
      areaId,
      x,
      y,
      facing,
    };
  }
}

/**
 * Single Anti-Duplication NPC Resolver for every area in Free Roam & Story Mode.
 * Enforces strict priority:
 *   1. Active Player Avatar & Active 2D Chase Actor (never duplicated as an NPC)
 *   2. Active Character Continuity Records (companions, post-scene stationary/waiting, autonomous travelers)
 *   3. Staged Pre-Mission / Active Story Cast (distinct mood & safe staged coordinates)
 *   4. Regular Free Roam NPCs (COLOURITE_CAST + post-mission aftermath mood overrides)
 */
export function spawnNpcsForArea(
  areaId: AreaId,
  activeAvatarId: FighterId,
  preserveExisting?: ExplorationNpcRuntime[],
  characterLocations?: Record<FighterId, SavedCharacterLocation>,
  story?: StoryWorldStateSnapshot | null,
  characterContinuity?: Partial<Record<ColouriteNpcId, StoryCharacterContinuityRecord>>,
  activeChaseActorId?: ColouriteNpcId | null,
  worldScheduleContext?: {
    worldMinutes: number;
    worldDay: number;
    discoveredAreaIds: ReadonlyArray<AreaId>;
  }
): ExplorationNpcRuntime[] {
  const area = getExplorationArea(areaId);
  const spawned: ExplorationNpcRuntime[] = [];
  const claimedIds = new Set<ColouriteNpcId>();
  let idx = 0;
  const scheduleMap = worldScheduleContext
    ? resolveWorldNpcScheduleMap(
        worldScheduleContext.worldMinutes,
        worldScheduleContext.worldDay,
        worldScheduleContext.discoveredAreaIds
      )
    : null;

  // Priority 1: Active Player Avatar & Active Chase Actor own their Colourite identity
  claimedIds.add(activeAvatarId);
  if (activeChaseActorId) {
    claimedIds.add(activeChaseActorId);
  }

  // Priority 2: Unified Character Continuity Records
  if (characterContinuity) {
    for (const id of ALL_COLOURITE_IDS) {
      const rec = characterContinuity[id];
      if (!rec || claimedIds.has(id)) continue;

      // Characters explicitly departed, in transit, or pinned/moving in ANOTHER area
      // must NOT spawn a duplicate free-roam copy in this area.
      if (rec.mode === 'departed' || rec.mode === 'in_transit') {
        claimedIds.add(id);
        continue;
      }
      if (rec.areaId !== areaId) {
        if (
          rec.storyPinned ||
          rec.mode === 'following' ||
          rec.mode === 'leaving_area' ||
          rec.mode === 'traveling_to_point' ||
          rec.mode === 'arriving'
        ) {
          claimedIds.add(id);
        }
        continue;
      }

      claimedIds.add(id);
      const clampedX = clampNpcX(area, rec.x);
      const prev = preserveExisting?.find((n) => n.id === id);
      if (prev) {
        prev.x = clampNpcX(area, prev.x);
        prev.mood = rec.mood;
        prev.lifecycleMode = rec.mode;
        prev.targetX = rec.targetX;
        prev.storyStaging = undefined;
        if (prev.vy === undefined) prev.vy = 0;
        if (prev.grounded === undefined) prev.grounded = prev.y >= getFloorYAt(area, prev.x);
        spawned.push(prev);
        idx += 1;
        continue;
      }

      const recY = resolveTerrainGroundedY(area, clampedX, rec.y);
      spawned.push({
        id,
        x: clampedX,
        y: recY,
        vx: 0,
        vy: 0,
        grounded: recY >= getFloorYAt(area, clampedX),
        running: rec.mode === 'leaving_area' || rec.mode === 'traveling_to_point',
        facing: rec.facing,
        walkCycle: 0,
        moveBlend: 0,
        paceDir: rec.facing,
        pauseFrames: 45 + ((idx * 29) % 70),
        blinkTimer: 95 + ((idx * 41) % 120),
        isBlinking: false,
        mood: rec.mood,
        lifecycleMode: rec.mode,
        targetX: rec.targetX,
      });
      idx += 1;
    }
  }

  const staging = resolveAreaStoryWorldStaging(areaId, story);

  // Priority 3: Pre-Mission & Active Mission Staged Cast
  if (staging.missionId && (staging.phase === 'pre_mission' || staging.phase === 'active_mission')) {
    for (const actor of staging.stagedActors) {
      if (claimedIds.has(actor.id)) continue;
      claimedIds.add(actor.id);

      const prev = preserveExisting?.find(
        (n) =>
          n.id === actor.id &&
          n.storyStaging?.missionId === staging.missionId &&
          n.storyStaging?.phase === staging.phase
      );
      if (prev) {
        prev.mood = actor.mood;
        prev.lifecycleMode = 'stationary';
        prev.targetX = null;
        prev.storyStaging = {
          missionId: staging.missionId,
          phase: staging.phase,
          anchorX: actor.x,
          paceRadius: actor.paceRadius ?? 0,
        };
        spawned.push(prev);
        idx += 1;
        continue;
      }

      const actorY = resolveTerrainGroundedY(area, actor.x, actor.y);
      spawned.push({
        id: actor.id,
        x: actor.x,
        y: actorY,
        vx: 0,
        vy: 0,
        grounded: actorY >= getFloorYAt(area, actor.x),
        running: false,
        facing: actor.facing,
        walkCycle: 0,
        moveBlend: 0,
        paceDir: actor.facing,
        pauseFrames: 45 + ((idx * 29) % 70),
        blinkTimer: 95 + ((idx * 41) % 120),
        isBlinking: false,
        mood: actor.mood,
        lifecycleMode: 'stationary',
        targetX: null,
        storyStaging: {
          missionId: staging.missionId,
          phase: staging.phase,
          anchorX: actor.x,
          paceRadius: actor.paceRadius ?? 0,
        },
      });
      idx += 1;
    }
  }

  // Priority 4: Regular Free Roam NPCs (skipping active player, continuity actors & staged story actors)
  for (const id of ALL_COLOURITE_IDS) {
    if (claimedIds.has(id)) continue;
    const def = COLOURITE_CAST[id];
    const resolvedMood = staging.aftermathMoodOverrides[id] ?? def.defaultMood;

    if (def.playableFighterId) {
      const saved = characterLocations?.[def.playableFighterId];
      const targetAreaId = saved ? saved.areaId : def.areaId;
      if (targetAreaId !== areaId) continue;

      claimedIds.add(id);
      const prev = preserveExisting?.find((n) => n.id === def.id && !n.storyStaging);
      if (prev) {
        prev.mood = resolvedMood;
        prev.lifecycleMode = 'stationary';
        prev.targetX = null;
        spawned.push(prev);
        idx += 1;
        continue;
      }
      const npcX = saved ? saved.x : def.anchorX;
      const npcY = resolveTerrainGroundedY(area, npcX, saved ? saved.y : def.anchorY);
      spawned.push({
        id: def.id,
        x: npcX,
        y: npcY,
        vx: 0,
        vy: 0,
        grounded: npcY >= getFloorYAt(area, npcX),
        running: false,
        facing: saved ? saved.facing : def.defaultFacing,
        walkCycle: 0,
        moveBlend: 0,
        paceDir: saved ? saved.facing : def.defaultFacing,
        pauseFrames: 45 + ((idx * 29) % 70),
        blinkTimer: 95 + ((idx * 41) % 120),
        isBlinking: false,
        mood: resolvedMood,
        lifecycleMode: 'stationary',
        targetX: null,
      });
      idx += 1;
      continue;
    }

    const scheduled = scheduleMap ? scheduleMap[id] : undefined;
    const effectiveAreaId = scheduled ? scheduled.areaId : def.areaId;
    if (effectiveAreaId !== areaId) continue;
    const effectiveAnchorX = scheduled ? scheduled.x : def.anchorX;
    const effectiveAnchorY = scheduled ? scheduled.y : def.anchorY;
    const effectiveFacing = scheduled ? scheduled.facing : def.defaultFacing;
    const effectivePaceRadius = scheduled ? scheduled.paceRadius : def.paceRadius;

    claimedIds.add(id);
    const prev = preserveExisting?.find((n) => n.id === def.id && !n.storyStaging);
    if (prev) {
      prev.mood = resolvedMood;
      prev.lifecycleMode = 'stationary';
      prev.targetX = null;
      prev.anchorXOverride = effectiveAnchorX;
      prev.paceRadiusOverride = effectivePaceRadius;
      spawned.push(prev);
      idx += 1;
      continue;
    }
    const anchorY = resolveTerrainGroundedY(area, effectiveAnchorX, effectiveAnchorY);
    spawned.push({
      id: def.id,
      x: effectiveAnchorX,
      y: anchorY,
      vx: 0,
      vy: 0,
      grounded: anchorY >= getFloorYAt(area, effectiveAnchorX),
      running: false,
      facing: effectiveFacing,
      walkCycle: 0,
      moveBlend: 0,
      paceDir: effectiveFacing,
      pauseFrames: 45 + ((idx * 29) % 70),
      blinkTimer: 95 + ((idx * 41) % 120),
      isBlinking: false,
      mood: resolvedMood,
      lifecycleMode: 'stationary',
      targetX: null,
      anchorXOverride: effectiveAnchorX,
      paceRadiusOverride: effectivePaceRadius,
    });
    idx += 1;
  }

  return spawned;
}

function getWorldScheduleContext(state: ExplorationState): {
  worldMinutes: number;
  worldDay: number;
  discoveredAreaIds: ReadonlyArray<AreaId>;
} {
  return {
    worldMinutes: state.worldMinutes,
    worldDay: state.worldDay,
    discoveredAreaIds: state.discoveredAreaIds,
  };
}

function syncWorldClockToSave(state: ExplorationState, persist: boolean): void {
  state.explorationProgress = {
    ...state.explorationProgress,
    worldMinutes: state.worldMinutes,
    worldDay: state.worldDay,
    worldWeather: state.worldWeather ?? null,
  };
  if (persist) {
    saveExplorationProgress(state.explorationProgress);
  }
}

export const WEATHER_CROSSFADE_FRAMES = 150; // 2.5 seconds at 60fps

function smoothstepWeather(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function createSettledWeatherVisual(
  weather: ArenaWeather
): ExplorationWeatherVisualTransition {
  return {
    fromWeather: weather,
    toWeather: weather,
    elapsedFrames: WEATHER_CROSSFADE_FRAMES,
    durationFrames: WEATHER_CROSSFADE_FRAMES,
    progress: 1,
  };
}

export function stepExplorationWeatherTransition(state: ExplorationState): void {
  if (!isOutdoorExplorationArea(state.areaId)) {
    state.weatherVisual = createSettledWeatherVisual('clear');
    return;
  }

  const target = resolveExplorationWeather({
    worldDay: state.worldDay,
    worldMinutes: state.worldMinutes,
    areaId: state.areaId,
    explicitWorldWeather: state.worldWeather,
  }).effectiveWeather;

  const cur = state.weatherVisual;
  if (!cur) {
    state.weatherVisual = createSettledWeatherVisual(target);
    return;
  }

  if (cur.toWeather !== target) {
    const startFrom = cur.progress >= 0.5 ? cur.toWeather : cur.fromWeather;
    if (startFrom === target) {
      state.weatherVisual = createSettledWeatherVisual(target);
      return;
    }
    state.weatherVisual = {
      fromWeather: startFrom,
      toWeather: target,
      elapsedFrames: 0,
      durationFrames: WEATHER_CROSSFADE_FRAMES,
      progress: 0,
    };
    return;
  }

  if (cur.elapsedFrames < cur.durationFrames) {
    cur.elapsedFrames = Math.min(cur.durationFrames, cur.elapsedFrames + 1);
    cur.progress = smoothstepWeather(cur.elapsedFrames / cur.durationFrames);
    if (cur.elapsedFrames >= cur.durationFrames) {
      cur.fromWeather = cur.toWeather;
      cur.progress = 1;
    }
  }
}

/**
 * Sets or clears (null = Auto) the player's optional Free Roam weather override
 * and persists it safely in ExplorationSaveData.
 */
export function setExplorationWorldWeatherOverride(
  state: ExplorationState,
  weather: ArenaWeather | null
): void {
  state.worldWeather = isValidArenaWeather(weather) ? weather : null;
  if (state.frameCount === 0) {
    const eff = resolveExplorationWeather({
      worldDay: state.worldDay,
      worldMinutes: state.worldMinutes,
      areaId: state.areaId,
      explicitWorldWeather: state.worldWeather,
    }).effectiveWeather;
    state.weatherVisual = createSettledWeatherVisual(eff);
  }
  syncWorldClockToSave(state, true);
}

const WORLD_TIME_PERIOD_PRESET_MINUTES: Record<TimeOfDayPeriod, number> = {
  morning: 8 * 60 + 30, // 8:30 AM
  afternoon: 13 * 60 + 30, // 1:30 PM
  evening: 18 * 60 + 15, // 6:15 PM (Golden Hour / Dusk)
  night: 22 * 60 + 0, // 10:00 PM
};

/**
 * Sets the Free Roam clock directly to a chosen time-of-day period preset
 * (from the Pause Menu Time & Weather controls), refreshes local resident schedules,
 * and persists cleanly.
 */
export function setExplorationWorldTimePeriod(
  state: ExplorationState,
  period: TimeOfDayPeriod
): boolean {
  if (
    state.transition ||
    state.story.activeScene ||
    state.story.activeChase ||
    state.activeActivity
  ) {
    return false;
  }
  const targetMinutes = WORLD_TIME_PERIOD_PRESET_MINUTES[period];
  state.worldMinutes = targetMinutes;
  state.worldMinuteFrameAccumulator = 0;
  state.lastScheduleBucketKey = getScheduleBucketKey(state.worldMinutes, state.worldDay);

  for (const id of ALL_COLOURITE_IDS) {
    const rec = state.characterContinuity[id];
    if (rec && !rec.storyPinned && rec.mode !== 'following') {
      delete state.characterContinuity[id];
    }
  }

  syncWorldClockToSave(state, true);
  clearAllActiveAmbientInteractions(state);
  state.npcs = spawnNpcsForArea(
    state.areaId,
    state.player.avatarId,
    undefined,
    state.characterLocations,
    state.story,
    state.characterContinuity,
    null,
    getWorldScheduleContext(state)
  );
  refreshNearbyTargets(state);
  return true;
}

function refreshAreaNpcs(state: ExplorationState): void {
  state.npcs = spawnNpcsForArea(
    state.areaId,
    state.player.avatarId,
    state.npcs,
    state.characterLocations,
    state.story,
    state.characterContinuity,
    state.story.activeChase?.spec.actorId ?? null,
    getWorldScheduleContext(state)
  );
}

/**
 * Evaluates live routine departures & doorway arrivals inside the player's
 * currently loaded area whenever the 15-minute schedule bucket changes.
 *
 * - Departing residents walk smoothly to the real connected exit via non-pinned
 *   `leaving_area` continuity records (zero teleporting or popping out).
 * - Arriving residents spawn at the real connected doorway via non-pinned
 *   `arriving` records and walk cleanly to their scheduled stop.
 * - Strictly yields to active scenes, chases, story-pinned actors, companions,
 *   playable Colourites, and any NPC currently talking to the player.
 */
export function evaluateAreaRoutineTransitions(state: ExplorationState): void {
  if (state.story.activeScene || state.story.activeChase) {
    return;
  }

  const scheduleMap = resolveWorldNpcScheduleMap(
    state.worldMinutes,
    state.worldDay,
    state.discoveredAreaIds
  );
  const liveById = new Map<ColouriteNpcId, ExplorationNpcRuntime>();
  for (const npc of state.npcs) {
    liveById.set(npc.id, npc);
  }

  let needsRefresh = false;

  // 1. Departing non-playable residents currently in this area
  for (const npc of state.npcs) {
    const def = COLOURITE_CAST[npc.id];
    if (!def || def.playableFighterId) continue;
    if (npc.storyStaging) continue;
    if (state.activeDialogue?.npcId === npc.id) continue;

    const existingRec = state.characterContinuity[npc.id];
    if (
      existingRec &&
      (existingRec.storyPinned ||
        existingRec.mode === 'following' ||
        existingRec.mode === 'leaving_area' ||
        existingRec.mode === 'arriving' ||
        existingRec.mode === 'traveling_to_point')
    ) {
      continue;
    }

    const scheduled = scheduleMap[npc.id];
    if (!scheduled) continue;

    if (scheduled.areaId !== state.areaId) {
      const exitStep = findNextExitTowardArea(state.areaId, scheduled.areaId);
      if (!exitStep) continue;
      cancelAmbientInteractionsForNpc(state, npc.id, false);
      state.characterContinuity[npc.id] = {
        id: npc.id,
        areaId: state.areaId,
        x: npc.x,
        y: npc.y,
        facing: exitStep.exitX >= npc.x ? 1 : -1,
        mode: 'leaving_area',
        targetX: exitStep.exitX,
        travelSpeed: 3.1,
        destinationAreaId: scheduled.areaId,
        destinationX: scheduled.x,
        destinationFacing: scheduled.facing,
        onArrivalMode: 'stationary',
        mood: npc.mood,
        storyPinned: false,
      };
      npc.lifecycleMode = 'leaving_area';
      npc.targetX = exitStep.exitX;
    } else {
      // Staying in this area — smoothly update scheduled anchor
      npc.anchorXOverride = scheduled.x;
      npc.paceRadiusOverride = scheduled.paceRadius;
    }
  }

  // 2. Arriving non-playable residents newly scheduled into this area
  for (const assignment of Object.values(scheduleMap)) {
    if (assignment.areaId !== state.areaId) continue;
    const npcId = assignment.npcId;
    if (npcId === state.player.avatarId) continue;
    if (liveById.has(npcId)) continue;

    const existingRec = state.characterContinuity[npcId];
    if (
      existingRec &&
      (existingRec.storyPinned ||
        existingRec.mode === 'following' ||
        existingRec.mode === 'leaving_area' ||
        existingRec.mode === 'arriving' ||
        existingRec.mode === 'in_transit' ||
        existingRec.mode === 'departed')
    ) {
      continue;
    }

    const def = COLOURITE_CAST[npcId];
    if (!def || def.playableFighterId) continue;

    // Enter through the real connected doorway closest to where they came from
    const fromAreaId: AreaId =
      def.areaId !== state.areaId ? def.areaId : state.areaId;
    const inboundExit =
      fromAreaId !== state.areaId
        ? findNextExitTowardArea(state.areaId, fromAreaId)
        : null;
    const fallbackExit = state.area.exits[0];
    const doorX = clampNpcX(
      state.area,
      inboundExit
        ? inboundExit.exitX
        : fallbackExit
          ? fallbackExit.x + fallbackExit.width * 0.5
          : state.area.spawn.x
    );
    const doorY = getFloorYAt(state.area, doorX);

    state.characterContinuity[npcId] = {
      id: npcId,
      areaId: state.areaId,
      x: doorX,
      y: doorY,
      facing: assignment.x >= doorX ? 1 : -1,
      mode: 'arriving',
      targetX: clampNpcX(state.area, assignment.x),
      travelSpeed: 3.0,
      destinationAreaId: state.areaId,
      destinationX: clampNpcX(state.area, assignment.x),
      destinationFacing: assignment.facing,
      onArrivalMode: 'stationary',
      mood: def.defaultMood,
      storyPinned: false,
    };
    needsRefresh = true;
  }

  if (needsRefresh) {
    refreshAreaNpcs(state);
  }
}

/**
 * Advances the in-game clock by `deltaMinutes`, updates persistence when
 * requested, and evaluates live routine transitions on 15-minute buckets.
 */
export function advanceExplorationWorldMinutes(
  state: ExplorationState,
  deltaMinutes: number,
  options?: { persist?: boolean; triggerLiveTransitions?: boolean }
): void {
  const safeDelta = Math.max(0, Math.floor(deltaMinutes));
  if (safeDelta <= 0) return;

  const next = advanceWorldClockMinutes(state.worldMinutes, state.worldDay, safeDelta);
  state.worldMinutes = next.minutes;
  state.worldDay = next.day;

  const bucketKey = getScheduleBucketKey(state.worldMinutes, state.worldDay);
  const bucketChanged = bucketKey !== state.lastScheduleBucketKey;
  if (bucketChanged) {
    state.lastScheduleBucketKey = bucketKey;
  }

  syncWorldClockToSave(state, Boolean(options?.persist || bucketChanged));

  if (bucketChanged && options?.triggerLiveTransitions !== false) {
    evaluateAreaRoutineTransitions(state);
  }
}

/**
 * Triggered on `[E]` at an optional resting spot (sofa, park bench, birch log).
 * Smoothly advances time to the next time-of-day period, settles non-pinned
 * routine travel, refreshes local residents, persists the new clock, and
 * leaves Wayfinder targets & player position untouched.
 */
export function passTimeToNextPeriod(state: ExplorationState): boolean {
  if (
    state.transition ||
    state.story.activeScene ||
    state.story.activeChase ||
    state.activeActivity
  ) {
    return false;
  }

  const next = getNextPeriodTarget(state.worldMinutes, state.worldDay);
  state.worldMinutes = next.targetMinutes;
  state.worldDay = next.targetDay;
  state.worldMinuteFrameAccumulator = 0;
  state.lastScheduleBucketKey = getScheduleBucketKey(state.worldMinutes, state.worldDay);

  // Clear non-pinned routine travel so residents settle cleanly at their new period stops
  for (const id of ALL_COLOURITE_IDS) {
    const rec = state.characterContinuity[id];
    if (rec && !rec.storyPinned && rec.mode !== 'following') {
      delete state.characterContinuity[id];
    }
  }

  syncWorldClockToSave(state, true);

  // Clear any active ambient interactions so newly settled residents start fresh
  clearAllActiveAmbientInteractions(state);

  // Freshly populate the current area for the new time of day (without keeping stale non-story positions)
  state.npcs = spawnNpcsForArea(
    state.areaId,
    state.player.avatarId,
    undefined,
    state.characterLocations,
    state.story,
    state.characterContinuity,
    null,
    getWorldScheduleContext(state)
  );
  refreshNearbyTargets(state);

  const periodLabel = getPeriodLabel(next.targetPeriod);
  const clockLabel = formatWorldClock(state.worldMinutes);
  state.explorationToast = {
    id: `rest_pass_time_${state.worldDay}_${state.worldMinutes}_${state.frameCount}`,
    title: `${periodLabel} · ${clockLabel}`,
    subtitle: `Day ${state.worldDay} — The neighbourhood shifts into its ${periodLabel.toLowerCase()} routine.`,
    accentColor:
      next.targetPeriod === 'evening'
        ? '#F97316'
        : next.targetPeriod === 'night'
          ? '#6366F1'
          : '#0EA5E9',
    remainingFrames: 180,
  };
  return true;
}

// =============================================================================
// UPDATE 2D.5 PHASE 2 — AUTONOMOUS CHARACTER-TO-CHARACTER AMBIENT INTERACTIONS
// =============================================================================

function clearNpcAmbientState(npc: ExplorationNpcRuntime): void {
  const def = getColouriteById(npc.id);
  npc.ambientInteractionId = null;
  npc.ambientPose = undefined;
  npc.ambientPoseFrame = 0;
  npc.ambientReaction = undefined;
  npc.ambientReactionFrame = 0;
  npc.ambientBubbleText = null;
  npc.ambientBubbleAlpha = 0;
  if (!npc.storyStaging && !npc.lifecycleMode) {
    npc.mood = def.defaultMood;
  } else if (npc.lifecycleMode === 'stationary' && !npc.storyStaging) {
    npc.mood = def.defaultMood;
  }
}

function syncAmbientMemoryToSave(state: ExplorationState, persist: boolean): void {
  // Trim persisted cooldown table to most recent entries so saves stay compact
  const sortedCooldowns = Object.entries(state.ambientPairLastWorldMinute)
    .sort((a, b) => b[1] - a[1])
    .slice(0, AMBIENT_MAX_PERSISTED_PAIR_COOLDOWNS);
  const trimmedMap: Record<string, number> = {};
  for (const [k, v] of sortedCooldowns) {
    trimmedMap[k] = v;
  }
  state.ambientPairLastWorldMinute = trimmedMap;
  state.ambientRecentScriptIds = state.ambientRecentScriptIds.slice(
    0,
    AMBIENT_RECENT_SCRIPTS_LIMIT
  );

  state.explorationProgress = {
    ...state.explorationProgress,
    ambientRecentScriptIds: [...state.ambientRecentScriptIds],
    ambientPairLastWorldMinute: { ...trimmedMap },
  };
  if (persist) {
    saveExplorationProgress(state.explorationProgress);
  }
}

function recordAmbientPairCooldown(
  state: ExplorationState,
  pairKey: string,
  scriptId: string | null,
  shortCooldown = false
): void {
  const nowAbs = getAbsoluteWorldMinute(state.worldDay, state.worldMinutes);
  const effectiveMinute = shortCooldown
    ? Math.max(
        0,
        nowAbs -
          (AMBIENT_PAIR_COOLDOWN_WORLD_MINUTES -
            AMBIENT_PLAYER_INTERRUPT_COOLDOWN_WORLD_MINUTES)
      )
    : nowAbs;
  state.ambientPairLastWorldMinute[pairKey] = effectiveMinute;
  if (scriptId) {
    state.ambientRecentScriptIds = [
      scriptId,
      ...state.ambientRecentScriptIds.filter((id) => id !== scriptId),
    ].slice(0, AMBIENT_RECENT_SCRIPTS_LIMIT);
  }
  syncAmbientMemoryToSave(state, true);
}

export function cancelAmbientInteractionsForNpc(
  state: ExplorationState,
  npcId: ColouriteNpcId,
  applyShortCooldown = false
): void {
  if (state.activeAmbientInteractions.length === 0) return;
  for (let i = state.activeAmbientInteractions.length - 1; i >= 0; i -= 1) {
    const inter = state.activeAmbientInteractions[i];
    if (inter.npcAId !== npcId && inter.npcBId !== npcId) continue;
    const npcA = state.npcs.find((n) => n.id === inter.npcAId);
    const npcB = state.npcs.find((n) => n.id === inter.npcBId);
    if (npcA) clearNpcAmbientState(npcA);
    if (npcB) clearNpcAmbientState(npcB);
    if (applyShortCooldown) {
      recordAmbientPairCooldown(state, inter.pairKey, null, true);
      state.ambientAreaBreatherFrames = Math.max(
        state.ambientAreaBreatherFrames,
        Math.round(AMBIENT_AREA_BREATHER_FRAMES * 0.5)
      );
    }
    state.activeAmbientInteractions.splice(i, 1);
  }
}

function clearAllActiveAmbientInteractions(state: ExplorationState): void {
  for (const npc of state.npcs) {
    if (npc.ambientInteractionId) {
      clearNpcAmbientState(npc);
    }
  }
  state.activeAmbientInteractions = [];
  state.ambientInteractionScanTimer = AMBIENT_INITIAL_AREA_DELAY_FRAMES;
  state.ambientAreaBreatherFrames = 0;
}

function isNpcEligibleForAmbientInteraction(
  state: ExplorationState,
  npc: ExplorationNpcRuntime
): boolean {
  if (npc.id === state.player.avatarId) return false;
  if (npc.storyStaging) return false;
  if (npc.ambientInteractionId) return false;
  if (npc.physicalReaction) return false;
  if (state.activeDialogue?.npcId === npc.id) return false;
  if (npc.grounded === false) return false;

  const rec = state.characterContinuity[npc.id];
  if (rec) {
    // Never pull story-pinned actors, companions, or NPCs actively entering/leaving the area
    if (
      rec.storyPinned ||
      rec.mode === 'following' ||
      rec.mode === 'leaving_area' ||
      rec.mode === 'arriving' ||
      rec.mode === 'traveling_to_point' ||
      rec.mode === 'in_transit' ||
      rec.mode === 'departed'
    ) {
      return false;
    }
  }
  return true;
}

function isAmbientNpcStationary(npc: ExplorationNpcRuntime): boolean {
  const def = getColouriteById(npc.id);
  const paceRadius = npc.paceRadiusOverride ?? def.paceRadius;
  return paceRadius <= 0 || def.paceSpeed <= 0;
}

function isAmbientInteractionPausedByWorldState(
  state: ExplorationState,
  holdStill: boolean
): boolean {
  return Boolean(
    holdStill ||
      state.transition ||
      state.story.activeScene ||
      state.story.activeChase ||
      state.activeDialogue ||
      state.activeNotice ||
      state.activeDiscovery ||
      state.activeEncounter?.engaged ||
      state.activeActivity ||
      state.fastTravelOpen ||
      state.characterSwitcherOpen ||
      state.worldMapOpen ||
      state.policeCaseBoardOpen ||
      state.arcadeHighScoreBoardOpen ||
      state.activeShopId ||
      state.clawMachineOpen ||
      state.keepsakeShelfOpen
  );
}

function applyAmbientBeatToParticipants(
  inter: ActiveAmbientInteractionRuntime,
  npcA: ExplorationNpcRuntime,
  npcB: ExplorationNpcRuntime
): void {
  const activeBeat = inter.beats[inter.beatIndex];
  if (!activeBeat) return;

  const speaker = activeBeat.speaker === npcA.id ? npcA : npcB;
  const listener = speaker === npcA ? npcB : npcA;
  const listenerDef = getColouriteById(listener.id);
  const duration = activeBeat.durationFrames ?? AMBIENT_DEFAULT_BEAT_FRAMES;
  const fadeIn = Math.min(1, inter.phaseFrames / 12);
  const fadeOut = Math.min(1, Math.max(0, (duration - inter.phaseFrames) / 14));
  const alpha = Math.max(0, Math.min(1, Math.min(fadeIn, fadeOut)));

  speaker.mood = activeBeat.mood;
  speaker.ambientPose = activeBeat.pose;
  speaker.ambientPoseFrame = inter.phaseFrames;
  speaker.ambientReaction = undefined;
  speaker.ambientReactionFrame = 0;
  speaker.ambientBubbleText = activeBeat.text;
  speaker.ambientBubbleAlpha = alpha;

  listener.mood = activeBeat.listenerMood ?? listenerDef.defaultMood;
  listener.ambientPose = undefined;
  listener.ambientPoseFrame = 0;
  listener.ambientReaction = activeBeat.listenerReaction;
  listener.ambientReactionFrame = inter.phaseFrames;
  listener.ambientBubbleText = null;
  listener.ambientBubbleAlpha = 0;
}

/**
 * Evaluates whether an eligible pair of Colourites in the current area should
 * naturally strike up a short character-to-character conversation.
 * Lightweight O(k^2) over only the <= 5–7 NPCs present in the current area,
 * invoked only on coarse scan intervals (never heavy graph work per frame).
 */
export function evaluateAmbientNpcInteractionStart(
  state: ExplorationState,
  options?: { ignoreCooldown?: boolean; forcedPair?: readonly [ColouriteNpcId, ColouriteNpcId] }
): ActiveAmbientInteractionRuntime | null {
  if (state.activeAmbientInteractions.length >= 1) return null;
  if (isAmbientInteractionPausedByWorldState(state, false)) return null;

  const eligible = state.npcs.filter((npc) =>
    isNpcEligibleForAmbientInteraction(state, npc)
  );
  if (eligible.length < 2) return null;

  const period = getTimeOfDayPeriod(state.worldMinutes);
  const nowAbs = getAbsoluteWorldMinute(state.worldDay, state.worldMinutes);

  const candidates: Array<{
    npcA: ExplorationNpcRuntime;
    npcB: ExplorationNpcRuntime;
    pairKey: string;
    dist: number;
    stationaryA: boolean;
    stationaryB: boolean;
    targets: { meetX: number; targetAX: number; targetBX: number };
    script: NonNullable<ReturnType<typeof selectAmbientConversationScript>>;
  }> = [];

  for (let i = 0; i < eligible.length; i += 1) {
    for (let j = i + 1; j < eligible.length; j += 1) {
      const npcA = eligible[i];
      const npcB = eligible[j];
      if (options?.forcedPair) {
        const [f1, f2] = options.forcedPair;
        const matchesForced =
          (npcA.id === f1 && npcB.id === f2) || (npcA.id === f2 && npcB.id === f1);
        if (!matchesForced) continue;
      }

      if (Math.abs(npcA.y - npcB.y) > AMBIENT_MAX_ELEVATION_DIFF_PX) continue;
      const dist = Math.abs(npcA.x - npcB.x);
      if (dist > AMBIENT_MAX_APPROACH_DISTANCE_PX) continue;

      const pairKey = getAmbientPairKey(npcA.id, npcB.id);
      if (
        !options?.ignoreCooldown &&
        isAmbientPairOnCooldown(pairKey, nowAbs, state.ambientPairLastWorldMinute)
      ) {
        continue;
      }

      const stationaryA = isAmbientNpcStationary(npcA);
      const stationaryB = isAmbientNpcStationary(npcB);
      if (stationaryA && stationaryB) continue;

      if (hasBlockingSolidBetween(state.area, npcA.x, npcB.x, Math.min(npcA.y, npcB.y))) {
        continue;
      }

      const targets = computeAmbientMeetingTargets(
        npcA.x,
        npcB.x,
        state.area,
        stationaryA,
        stationaryB
      );
      if (!targets) continue;

      // Ensure chosen meeting point is not blocked by a tall solid for either participant
      if (
        hasBlockingSolidBetween(state.area, npcA.x, targets.targetAX, npcA.y) ||
        hasBlockingSolidBetween(state.area, npcB.x, targets.targetBX, npcB.y)
      ) {
        continue;
      }

      const seed =
        (state.frameCount +
          state.worldMinutes * 13 +
          state.worldDay * 31 +
          npcA.id.charCodeAt(0) * 7 +
          npcB.id.charCodeAt(0) * 11) |
        0;
      const activeWeather = resolveExplorationWeather({
        worldDay: state.worldDay,
        worldMinutes: state.worldMinutes,
        areaId: state.areaId,
        explicitWorldWeather: state.worldWeather,
      }).effectiveWeather;
      const script = selectAmbientConversationScript(
        npcA.id,
        npcB.id,
        state.areaId,
        period,
        state.ambientRecentScriptIds,
        seed,
        activeWeather
      );
      if (!script) continue;

      candidates.push({
        npcA,
        npcB,
        pairKey,
        dist,
        stationaryA,
        stationaryB,
        targets,
        script,
      });
    }
  }

  if (candidates.length === 0) return null;

  // Prefer closer natural pairs while rotating deterministically among similarly close pairs
  candidates.sort((a, b) => a.dist - b.dist);
  const pickIdx =
    Math.abs((state.worldMinutes + state.worldDay * 7 + state.frameCount) | 0) %
    Math.min(2, candidates.length);
  const chosen = candidates[pickIdx] ?? candidates[0];

  const interId = `amb_${chosen.pairKey}_${state.frameCount}_${state.worldMinutes}`;
  const runtime: ActiveAmbientInteractionRuntime = {
    id: interId,
    scriptId: chosen.script.id,
    pairKey: chosen.pairKey,
    areaId: state.areaId,
    npcAId: chosen.npcA.id,
    npcBId: chosen.npcB.id,
    meetX: chosen.targets.meetX,
    targetAX: chosen.targets.targetAX,
    targetBX: chosen.targets.targetBX,
    stationaryA: chosen.stationaryA,
    stationaryB: chosen.stationaryB,
    phase: 'approaching',
    beats: chosen.script.beats,
    beatIndex: 0,
    phaseFrames: 0,
    approachFrames: 0,
    stuckFramesA: 0,
    stuckFramesB: 0,
    paused: false,
  };

  chosen.npcA.ambientInteractionId = interId;
  chosen.npcB.ambientInteractionId = interId;
  chosen.npcA.pauseFrames = 0;
  chosen.npcB.pauseFrames = 0;
  state.activeAmbientInteractions.push(runtime);
  return runtime;
}

function stepApproachingAmbientNpc(
  npc: ExplorationNpcRuntime,
  targetX: number,
  stationary: boolean,
  partnerX: number,
  state: ExplorationState
): { arrived: boolean; stuck: boolean } {
  if (stationary) {
    npc.vx = 0;
    npc.running = false;
    npc.moveBlend *= 0.82;
    if (npc.moveBlend < 0.01) {
      npc.moveBlend = 0;
      npc.walkCycle = 0;
    }
    npc.facing = partnerX >= npc.x ? 1 : -1;
    stepNpcVerticalPhysics(npc, state, false);
    return { arrived: true, stuck: false };
  }

  const def = getColouriteById(npc.id);
  const dx = targetX - npc.x;
  const absDx = Math.abs(dx);
  const speed = Math.min(2.35, Math.max(1.55, def.paceSpeed * 1.9));
  if (absDx <= speed + 0.5) {
    npc.x = clampNpcX(state.area, targetX);
    npc.vx = 0;
    npc.running = false;
    npc.moveBlend *= 0.72;
    if (npc.moveBlend < 0.02) {
      npc.moveBlend = 0;
      npc.walkCycle = 0;
    }
    npc.facing = partnerX >= npc.x ? 1 : -1;
    stepNpcVerticalPhysics(npc, state, false);
    return { arrived: true, stuck: false };
  }

  const moveDir: -1 | 1 = dx >= 0 ? 1 : -1;
  const stepX = Math.min(absDx, speed);
  const prevX = npc.x;
  const moveRes = resolveNpcHorizontalMove(npc, moveDir * stepX, state);
  const obstacleAhead =
    (moveRes.blocked && moveRes.solidHeight <= 115) ||
    hasSolidObstacleAhead(npc.x, npc.y, moveDir, state);

  npc.x = moveRes.nextX;
  npc.vx = npc.x - prevX;
  npc.facing = moveDir;
  npc.running = false;
  stepNpcVerticalPhysics(npc, state, obstacleAhead && (!moveRes.blocked || moveRes.solidHeight <= 115));

  const moved = Math.abs(npc.x - prevX);
  if (moved > 0.25) {
    npc.moveBlend += (1 - npc.moveBlend) * 0.24;
    npc.walkCycle =
      (npc.walkCycle + moved * EXPLORATION_PHYSICS.walkStrideRate * 1.35) % (Math.PI * 2);
    return { arrived: false, stuck: false };
  }

  npc.vx = 0;
  npc.moveBlend *= 0.8;
  return { arrived: false, stuck: true };
}

function stepAmbientNpcInteractions(
  state: ExplorationState,
  holdStill: boolean
): void {
  const paused = isAmbientInteractionPausedByWorldState(state, holdStill);

  for (let i = state.activeAmbientInteractions.length - 1; i >= 0; i -= 1) {
    const inter = state.activeAmbientInteractions[i];
    const npcA = state.npcs.find((n) => n.id === inter.npcAId);
    const npcB = state.npcs.find((n) => n.id === inter.npcBId);

    // Abort cleanly if area swapped, either NPC left/became player/story-staged/in-continuity
    const invalidParticipant =
      inter.areaId !== state.areaId ||
      !npcA ||
      !npcB ||
      npcA.id === state.player.avatarId ||
      npcB.id === state.player.avatarId ||
      Boolean(npcA.storyStaging) ||
      Boolean(npcB.storyStaging) ||
      state.activeDialogue?.npcId === npcA.id ||
      state.activeDialogue?.npcId === npcB.id ||
      Boolean(
        state.characterContinuity[npcA.id] &&
          state.characterContinuity[npcA.id]?.mode !== 'stationary' &&
          state.characterContinuity[npcA.id]?.mode !== 'waiting'
      ) ||
      Boolean(
        state.characterContinuity[npcB.id] &&
          state.characterContinuity[npcB.id]?.mode !== 'stationary' &&
          state.characterContinuity[npcB.id]?.mode !== 'waiting'
      );

    if (invalidParticipant) {
      if (npcA) clearNpcAmbientState(npcA);
      if (npcB) clearNpcAmbientState(npcB);
      state.activeAmbientInteractions.splice(i, 1);
      continue;
    }

    inter.paused = paused;
    if (paused) {
      npcA.vx = 0;
      npcB.vx = 0;
      npcA.running = false;
      npcB.running = false;
      npcA.moveBlend *= 0.82;
      npcB.moveBlend *= 0.82;
      continue;
    }

    if (inter.phase === 'approaching') {
      inter.approachFrames += 1;
      const resA = stepApproachingAmbientNpc(
        npcA,
        inter.targetAX,
        inter.stationaryA,
        npcB.x,
        state
      );
      const resB = stepApproachingAmbientNpc(
        npcB,
        inter.targetBX,
        inter.stationaryB,
        npcA.x,
        state
      );

      inter.stuckFramesA = resA.stuck ? inter.stuckFramesA + 1 : 0;
      inter.stuckFramesB = resB.stuck ? inter.stuckFramesB + 1 : 0;

      if (
        inter.stuckFramesA >= 28 ||
        inter.stuckFramesB >= 28 ||
        inter.approachFrames >= AMBIENT_APPROACH_TIMEOUT_FRAMES
      ) {
        clearNpcAmbientState(npcA);
        clearNpcAmbientState(npcB);
        recordAmbientPairCooldown(state, inter.pairKey, null, true);
        state.ambientAreaBreatherFrames = Math.round(AMBIENT_AREA_BREATHER_FRAMES * 0.5);
        state.activeAmbientInteractions.splice(i, 1);
        continue;
      }

      if (resA.arrived && resB.arrived) {
        // Guarantee minimum separation so participants never stack
        const separation = Math.abs(npcA.x - npcB.x);
        if (separation < 64) {
          clearNpcAmbientState(npcA);
          clearNpcAmbientState(npcB);
          state.activeAmbientInteractions.splice(i, 1);
          continue;
        }
        inter.phase = 'conversing';
        inter.beatIndex = 0;
        inter.phaseFrames = 0;
        npcA.vx = 0;
        npcB.vx = 0;
        npcA.moveBlend = 0;
        npcB.moveBlend = 0;
        npcA.walkCycle = 0;
        npcB.walkCycle = 0;
        npcA.facing = npcB.x >= npcA.x ? 1 : -1;
        npcB.facing = -npcA.facing as 1 | -1;
        applyAmbientBeatToParticipants(inter, npcA, npcB);
      }
      continue;
    }

    if (inter.phase === 'conversing') {
      npcA.vx = 0;
      npcB.vx = 0;
      npcA.running = false;
      npcB.running = false;
      npcA.moveBlend *= 0.78;
      npcB.moveBlend *= 0.78;
      if (npcA.moveBlend < 0.01) {
        npcA.moveBlend = 0;
        npcA.walkCycle = 0;
      }
      if (npcB.moveBlend < 0.01) {
        npcB.moveBlend = 0;
        npcB.walkCycle = 0;
      }
      npcA.facing = npcB.x >= npcA.x ? 1 : -1;
      npcB.facing = -npcA.facing as 1 | -1;
      stepNpcVerticalPhysics(npcA, state, false);
      stepNpcVerticalPhysics(npcB, state, false);

      inter.phaseFrames += 1;
      const activeBeat = inter.beats[inter.beatIndex];
      const beatDuration = activeBeat?.durationFrames ?? AMBIENT_DEFAULT_BEAT_FRAMES;
      if (!activeBeat || inter.phaseFrames >= beatDuration) {
        inter.beatIndex += 1;
        inter.phaseFrames = 0;
        if (inter.beatIndex >= inter.beats.length) {
          inter.phase = 'wrapping_up';
          npcA.ambientBubbleText = null;
          npcB.ambientBubbleText = null;
          npcA.ambientBubbleAlpha = 0;
          npcB.ambientBubbleAlpha = 0;
          npcA.ambientPose = undefined;
          npcB.ambientPose = undefined;
          npcA.ambientReaction = undefined;
          npcB.ambientReaction = undefined;
          npcA.mood = getColouriteById(npcA.id).defaultMood;
          npcB.mood = getColouriteById(npcB.id).defaultMood;
        } else {
          applyAmbientBeatToParticipants(inter, npcA, npcB);
        }
      } else {
        applyAmbientBeatToParticipants(inter, npcA, npcB);
      }
      continue;
    }

    // wrapping_up: gentle post-conversation pause before resuming normal routines
    npcA.vx = 0;
    npcB.vx = 0;
    stepNpcVerticalPhysics(npcA, state, false);
    stepNpcVerticalPhysics(npcB, state, false);
    inter.phaseFrames += 1;
    if (inter.phaseFrames >= AMBIENT_WRAP_UP_FRAMES) {
      clearNpcAmbientState(npcA);
      clearNpcAmbientState(npcB);
      // Set a brief natural pause so they stroll away smoothly instead of jerking instantly
      npcA.pauseFrames = 32;
      npcB.pauseFrames = 48;
      // Keep playable characterLocations synced if a parked playable participant walked a short distance
      const defA = getColouriteById(npcA.id);
      if (defA.playableFighterId && state.characterLocations[defA.playableFighterId]) {
        state.characterLocations[defA.playableFighterId] = {
          areaId: state.areaId,
          x: npcA.x,
          y: npcA.y,
          facing: npcA.facing,
        };
      }
      const defB = getColouriteById(npcB.id);
      if (defB.playableFighterId && state.characterLocations[defB.playableFighterId]) {
        state.characterLocations[defB.playableFighterId] = {
          areaId: state.areaId,
          x: npcB.x,
          y: npcB.y,
          facing: npcB.facing,
        };
      }
      recordAmbientPairCooldown(state, inter.pairKey, inter.scriptId, false);
      state.ambientAreaBreatherFrames = AMBIENT_AREA_BREATHER_FRAMES;
      state.activeAmbientInteractions.splice(i, 1);
    }
  }

  // Lightweight periodic scan to initiate occasional ambient conversations
  if (paused) return;
  if (state.ambientAreaBreatherFrames > 0) {
    state.ambientAreaBreatherFrames -= 1;
    return;
  }
  if (state.activeAmbientInteractions.length > 0) return;

  state.ambientInteractionScanTimer -= 1;
  if (state.ambientInteractionScanTimer <= 0) {
    state.ambientInteractionScanTimer = AMBIENT_SCAN_INTERVAL_FRAMES;
    evaluateAmbientNpcInteractionStart(state);
  }
}

function createInitialStoryState(save: StorySaveData = loadStoryProgress()): ExplorationStoryState {
  const completedActNumbers =
    save.completedActNumbers && save.completedActNumbers.length > 0
      ? [...save.completedActNumbers]
      : computeCompletedActNumbers(save.completedMissionIds);
  return {
    activeMissionId: save.activeMissionId,
    activeStepIndex: save.activeStepIndex,
    startedMissionIds: [...save.startedMissionIds],
    completedMissionIds: [...save.completedMissionIds],
    completedSideMissionIds: [...save.completedSideMissionIds],
    completedActNumbers,
    act1Completed: save.act1Completed || completedActNumbers.includes(1),
    act2Completed: save.act2Completed || completedActNumbers.includes(2),
    act3Completed: save.act3Completed || completedActNumbers.includes(3),
    act4Completed: save.act4Completed || completedActNumbers.includes(4),
    act5Completed: save.act5Completed || completedActNumbers.includes(5),
    storyDifficulty: save.storyDifficulty,
    storyFlags: { ...(save.storyFlags ?? {}) },
    canonicalChoiceHistory: { ...(save.canonicalChoiceHistory ?? {}) },
    totalStorySparsWon: save.totalStorySparsWon ?? 0,
    lastCompletedMissionId: save.lastCompletedMissionId ?? null,
    isReplayRun: false,
    transientReplayFlags: {},
    missionRuntimeFlags: {},
    completedOptionalObjectiveIds: [],
    completedOptionalEncounterIds: [],
    failedOptionalEncounterIds: [],
    missionFailure: null,
    sandboxUnlockAllMissions: false,
    retryCue: null,
    activeScene: null,
    activeChase: null,
    activeSwitchSequence: null,
    pendingStepSparModifier: null,
    pendingStepSparOpponentId: null,
    pendingChoiceOutcomeTag: null,
    pendingSpar: null,
    requestedSparLaunch: null,
    journalOpen: false,
    letterboxAlpha: 0,
    cameraZoom: EXPLORATION_PHYSICS.baseZoom,
    nearbyStoryWaypointId: null,
    nearbySideRelayId: null,
    storyToast: null,
  };
}

function clearTransientReplayState(state: ExplorationState): void {
  state.story.isReplayRun = false;
  state.story.transientReplayFlags = {};
}

function clearMissionRuntimeState(state: ExplorationState): void {
  state.story.missionRuntimeFlags = {};
  state.story.completedOptionalObjectiveIds = [];
  state.story.completedOptionalEncounterIds = [];
  state.story.failedOptionalEncounterIds = [];
  state.story.missionFailure = null;
  state.story.activeSwitchSequence = null;
}

/**
 * Ensures `state.story.activeSwitchSequence` matches the current active step's `switchSequence`
 * spec (if any), and clears it cleanly whenever the active step has no switch sequence.
 */
function syncActiveStepSwitchSequence(state: ExplorationState): void {
  const missionId = state.story.activeMissionId;
  if (!missionId) {
    state.story.activeSwitchSequence = null;
    return;
  }
  const mission = findStoryMissionById(missionId);
  const step = mission?.steps[state.story.activeStepIndex];
  if (!mission || !step?.switchSequence) {
    state.story.activeSwitchSequence = null;
    return;
  }
  const cur = state.story.activeSwitchSequence;
  if (
    !cur ||
    cur.missionId !== mission.id ||
    cur.stepId !== step.id ||
    cur.sequenceId !== step.switchSequence.id
  ) {
    state.story.activeSwitchSequence = createActiveSwitchSequence(
      mission.id,
      step.id,
      step.switchSequence
    );
  }
}

/**
 * Steps active mission-scoped switch-sequence timers and optional electrical surge hazards.
 * Physical electrical contact applies knockback + brief stun + resets breaker progress to 0/N
 * with clear player feedback, WITHOUT failing the mission or mutating persistent saves.
 */
function stepActiveStorySwitchSequence(state: ExplorationState): void {
  const missionId = state.story.activeMissionId;
  if (!missionId) {
    state.story.activeSwitchSequence = null;
    return;
  }
  const mission = findStoryMissionById(missionId);
  const step = mission?.steps[state.story.activeStepIndex];
  const spec = step?.switchSequence;
  if (!mission || !step || !spec) {
    state.story.activeSwitchSequence = null;
    return;
  }
  syncActiveStepSwitchSequence(state);
  const rt = state.story.activeSwitchSequence;
  if (!rt) return;

  if (rt.errorFlashFrames > 0) {
    rt.errorFlashFrames -= 1;
    if (rt.errorFlashFrames === 0) {
      rt.errorNodeId = null;
    }
  }
  if (rt.hazardStunFrames > 0) {
    rt.hazardStunFrames -= 1;
  }
  for (const hId of Object.keys(rt.hazardCooldownFrames)) {
    if (rt.hazardCooldownFrames[hId] > 0) {
      rt.hazardCooldownFrames[hId] -= 1;
    }
  }

  if (step.areaId !== state.areaId) return;
  rt.elapsedFrames += 1;

  const hazards = spec.hazards;
  if (!hazards || hazards.length === 0) return;

  const { player } = state;
  const pb = getPlayerBounds(player);
  for (let i = 0; i < hazards.length; i += 1) {
    const hz = hazards[i];
    const phaseInfo = resolveSwitchHazardPhase(hz, rt.elapsedFrames);
    const cd = rt.hazardCooldownFrames[hz.id] ?? 0;
    if (phaseInfo.phase !== 'active' || cd > 0) continue;

    const hzLeft = hz.x - hz.width * 0.5;
    const hzRight = hz.x + hz.width * 0.5;
    const hzTop = hz.y - hz.height;
    const hzBottom = hz.y;
    const overlaps =
      pb.left < hzRight &&
      pb.right > hzLeft &&
      pb.top < hzBottom &&
      pb.bottom > hzTop;

    if (overlaps) {
      const pushDir: 1 | -1 = player.x >= hz.x ? 1 : -1;
      const recoilVx = hz.recoilVx ?? SET_PIECE_DEFAULTS.recoilVx;
      const recoilVy = hz.recoilVy ?? SET_PIECE_DEFAULTS.recoilVy;
      player.vx = pushDir * recoilVx;
      player.vy = recoilVy;
      player.grounded = false;
      player.standingOnId = null;
      player.coyoteFrames = 0;
      player.sprinting = false;
      player.sprintBlend = 0;
      player.expression.landImpact = Math.max(player.expression.landImpact, 0.85);

      const stunFrames = hz.stunFrames ?? 18;
      const resetRt = resetSwitchSequenceProgress(rt, {
        errorFlashFrames: SWITCH_SEQUENCE_ERROR_FLASH_FRAMES,
        errorNodeId: null,
        hazardStunFrames: stunFrames,
      });
      resetRt.hazardCooldownFrames[hz.id] = SET_PIECE_DEFAULTS.recoilCooldownFrames;
      state.story.activeSwitchSequence = resetRt;

      state.story.storyToast = {
        id: `sw_hazard_${hz.id}_${state.frameCount}`,
        title: `Electrical Surge · Breakers Reset (0/${spec.nodes.length})`,
        subtitle: `Live conduit shock knocked you back — watch the amber telegraph and restart from Breaker 1.`,
        accentColor: '#F59E0B',
        remainingFrames: 260,
      };
      spawnSetPieceBurst(
        state,
        player.x,
        player.y - player.height * 0.45,
        hz.accentColor ?? '#FACC15',
        9,
        'spark',
        pushDir,
        1.15
      );
      break;
    }
  }
}


/**
 * Sets a mission-scoped temporary runtime flag (strictly separate from canonical StorySaveData.storyFlags
 * and automatically cleared on mission launch, completion, abort, restart, or story reset).
 */
export function setMissionRuntimeFlag(
  state: ExplorationState,
  key: string,
  value: StoryFlagValue
): void {
  if (!key) return;
  state.story.missionRuntimeFlags[key] = value;
}

export function getMissionRuntimeFlag(
  state: ExplorationState,
  key: string
): StoryFlagValue | undefined {
  return state.story.missionRuntimeFlags[key];
}

function persistExplorationStory(state: ExplorationState): void {
  // Never corrupt real StorySaveData while an unearned Debug/Sandbox mission is active
  if (
    state.story.sandboxUnlockAllMissions &&
    state.story.activeMissionId &&
    !isStoryMissionUnlocked(
      state.story.activeMissionId,
      state.story.completedMissionIds,
      false
    )
  ) {
    return;
  }

  const activeId = state.story.activeMissionId;
  const activeUnlockedLinear = Boolean(
    activeId &&
      findStoryMissionById(activeId) !== null &&
      isStoryMissionUnlocked(activeId, state.story.completedMissionIds, false)
  );
  const isReplay = Boolean(
    state.story.isReplayRun ||
      (activeId && state.story.completedMissionIds.includes(activeId))
  );
  const completedActNumbers = computeCompletedActNumbers(
    state.story.completedMissionIds
  );
  const act1Completed = completedActNumbers.includes(1);
  const act2Completed = completedActNumbers.includes(2);
  const act3Completed = completedActNumbers.includes(3);
  const act4Completed = completedActNumbers.includes(4);
  const act5Completed = completedActNumbers.includes(5);

  const existingSavedForFreeRoam =
    state.freeRoamMode && state.story.activeMissionId === null
      ? loadStoryProgress()
      : null;

  let savedActiveId: StoryMissionId | null;
  if (existingSavedForFreeRoam) {
    savedActiveId = existingSavedForFreeRoam.activeMissionId;
  } else if (act5Completed) {
    savedActiveId = null;
  } else if (activeId && activeUnlockedLinear && !isReplay) {
    savedActiveId = activeId;
  } else if (!act1Completed) {
    savedActiveId =
      getNextUnlockedCampaignMission(state.story.completedMissionIds)?.id ?? null;
  } else {
    savedActiveId = null;
  }

  const savedStepIndex = existingSavedForFreeRoam
    ? existingSavedForFreeRoam.activeStepIndex
    : savedActiveId && savedActiveId === activeId
      ? state.story.activeStepIndex
      : 0;

  // Note: Runtime-only `isReplayRun` and `transientReplayFlags` are NEVER passed or serialized.
  saveStoryProgress({
    version: 2,
    activeMissionId: savedActiveId,
    activeStepIndex: savedStepIndex,
    startedMissionIds: [...state.story.startedMissionIds],
    completedMissionIds: [...state.story.completedMissionIds],
    completedSideMissionIds: [...state.story.completedSideMissionIds],
    completedActNumbers,
    act1Completed,
    act2Completed,
    act3Completed,
    act4Completed,
    act5Completed,
    storyDifficulty: state.story.storyDifficulty,
    storyFlags: { ...state.story.storyFlags },
    canonicalChoiceHistory: { ...state.story.canonicalChoiceHistory },
    totalStorySparsWon: state.story.totalStorySparsWon,
    lastCompletedMissionId: state.story.lastCompletedMissionId,
    discoveredAreaIds: [...state.discoveredAreaIds],
    ...(state.activeDestinationLocationId
      ? { activeDestinationLocationId: state.activeDestinationLocationId }
      : {}),
  });
}

function persistExplorationProgress(state: ExplorationState): void {
  if (state.story.sandboxUnlockAllMissions) return;
  saveExplorationProgress(state.explorationProgress);
}

function pushExplorationProgressToast(
  state: ExplorationState,
  title: string,
  subtitle: string,
  accentColor: string,
  remainingFrames = 240
): void {
  state.explorationToast = {
    id: `exp_toast_${state.frameCount}_${title}`,
    title,
    subtitle,
    accentColor,
    remainingFrames,
  };
}

function notifyDerivedRewards(
  state: ExplorationState,
  newlyEarnedStamps: readonly FieldGuideStampId[],
  newlyEarnedMilestones: readonly MoneyMilestoneId[],
  poundsAdded = 0
): void {
  if (newlyEarnedMilestones.length > 0) {
    const milestone = getMoneyMilestoneById(newlyEarnedMilestones[0]);
    if (milestone) {
      pushExplorationProgressToast(
        state,
        `Milestone: ${milestone.title}`,
        `${formatPounds(milestone.thresholdPounds)} reached — ${milestone.description}`,
        milestone.accentColor,
        280
      );
      return;
    }
  }
  if (newlyEarnedStamps.length > 0) {
    const stamp = getFieldGuideStampById(newlyEarnedStamps[0]);
    if (stamp) {
      pushExplorationProgressToast(
        state,
        `Field Guide Stamp: ${stamp.title}`,
        stamp.earnedNote,
        stamp.accentColor,
        260
      );
      return;
    }
  }
  if (poundsAdded > 0) {
    pushExplorationProgressToast(
      state,
      `+${formatPounds(poundsAdded)} Earned`,
      `Wallet balance: ${formatPounds(state.explorationProgress.pounds)}`,
      '#15803D',
      200
    );
  }
}

export function awardExplorationReward(
  state: ExplorationState,
  options: {
    pounds?: number;
    stampId?: FieldGuideStampId;
    secretId?: string;
    activityId?: string;
    bestTimeMs?: number;
    characterId?: FighterId;
    earnedMedal?: ActivityMedalTier | null;
    toastTitle?: string;
    toastSubtitle?: string;
    accentColor?: string;
    persist?: boolean;
  }
): {
  poundsAdded: number;
  newlyEarnedStamps: FieldGuideStampId[];
  newlyEarnedMilestones: MoneyMilestoneId[];
} {
  let next = state.explorationProgress;
  let changed = false;
  let poundsAdded = 0;
  const newlyEarnedStamps: FieldGuideStampId[] = [];
  const newlyEarnedMilestones: MoneyMilestoneId[] = [];

  if (options.secretId) {
    const res = recordExplorationSecretDiscovery(
      next,
      options.secretId,
      options.stampId
    );
    if (res.changed) {
      next = res.save;
      changed = true;
      newlyEarnedStamps.push(...res.newlyEarnedStamps);
    }
  } else if (options.activityId) {
    const res = recordExplorationActivityCompletion(next, options.activityId, {
      bestTimeMs: options.bestTimeMs,
      characterId: options.characterId,
      earnedMedal: options.earnedMedal,
      stampId: options.stampId,
    });
    if (res.changed) {
      next = res.save;
      changed = true;
      newlyEarnedStamps.push(...res.newlyEarnedStamps);
    }
  } else if (options.stampId) {
    const res = grantFieldGuideStamp(next, options.stampId);
    if (res.changed) {
      next = res.save;
      changed = true;
      newlyEarnedStamps.push(...res.newlyEarnedStamps);
    }
  }

  if (options.pounds && options.pounds > 0) {
    const res = awardExplorationPounds(next, options.pounds);
    if (res.changed) {
      next = res.save;
      changed = true;
      poundsAdded += res.poundsAdded;
      newlyEarnedStamps.push(...res.newlyEarnedStamps);
      newlyEarnedMilestones.push(...res.newlyEarnedMilestones);
    }
  }

  if (changed) {
    state.explorationProgress = next;
    if (options.persist !== false) {
      persistExplorationProgress(state);
    }
  }

  if (options.toastTitle && (changed || poundsAdded > 0)) {
    pushExplorationProgressToast(
      state,
      options.toastTitle,
      options.toastSubtitle ??
        (poundsAdded > 0
          ? `+${formatPounds(poundsAdded)} · Balance ${formatPounds(state.explorationProgress.pounds)}`
          : 'Logged in your Field Guide.'),
      options.accentColor ?? '#15803D',
      240
    );
  } else if (
    newlyEarnedMilestones.length > 0 ||
    newlyEarnedStamps.length > 0 ||
    poundsAdded > 0
  ) {
    notifyDerivedRewards(
      state,
      newlyEarnedStamps,
      newlyEarnedMilestones,
      poundsAdded
    );
  }

  return { poundsAdded, newlyEarnedStamps, newlyEarnedMilestones };
}

// ── Update 2D.2 Phase 4: Timed Exploration Challenges & Multi-Step NPC Errands ──

function spawnActivityBurstParticles(
  state: ExplorationState,
  x: number,
  y: number,
  color: string,
  shape: 'chip' | 'spark' | 'puff',
  count = 10
): void {
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + ((state.frameCount % 7) * 0.08);
    const speed = shape === 'spark' ? 2.4 + (i % 3) * 1.1 : 1.9 + (i % 4) * 0.85;
    state.setPieceParticles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (shape === 'chip' ? 3.1 : 1.4),
      size: shape === 'chip' ? 5 + (i % 3) * 2 : 4 + (i % 2) * 2,
      rotation: angle,
      vRot: (i % 2 === 0 ? 1 : -1) * 0.18,
      color,
      outline: '#14151C',
      life: 24 + (i % 8),
      maxLife: 32,
      shape,
    });
  }
}

function findNearestActivityStart(
  state: ExplorationState
): ExplorationActivityId | null {
  if (state.activeActivity?.status === 'active') return null;
  const areaActivities = getAreaExplorationActivities(state.areaId);
  let bestId: ExplorationActivityId | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const act of areaActivities) {
    const dx = Math.abs(state.player.x - act.startX);
    const dy = Math.abs(state.player.y - act.startY);
    if (dx <= act.startRange && dy <= 110 && dx < bestDist) {
      bestDist = dx;
      bestId = act.id;
    }
  }
  return bestId;
}

function findNearestActivityTarget(state: ExplorationState): string | null {
  const act = state.activeActivity;
  if (!act || act.status !== 'active' || act.areaId !== state.areaId) return null;
  const def = getExplorationActivityById(act.id);
  if (def.kind === 'checkpoint_race') return null;

  const completedSet = new Set(
    act.targets.filter((t) => t.completed).map((t) => t.id)
  );

  if (def.kind === 'relay_circuit') {
    const nextSpec = getActiveOrderedTarget(def, completedSet);
    if (!nextSpec) return null;
    const effRange = getEffectiveSetPieceInteractRange(
      state.player.avatarId,
      { kind: 'toggle_relay', interactRange: nextSpec.radius },
      nextSpec.radius
    );
    const effVert = getEffectiveSetPieceVerticalRange(
      state.player.avatarId,
      { kind: 'toggle_relay', maxVerticalDelta: 115 },
      115
    );
    const dx = Math.abs(state.player.x - nextSpec.x);
    const dy = Math.abs(state.player.y - nextSpec.y);
    return dx <= effRange && dy <= effVert ? nextSpec.id : null;
  }

  // crate_clear: any uncompleted crate within [E] range
  let bestId: string | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const spec of def.targets) {
    if (completedSet.has(spec.id)) continue;
    const dx = Math.abs(state.player.x - spec.x);
    const dy = Math.abs(state.player.y - spec.y);
    if (dx <= 96 && dy <= 105 && dx < bestDist) {
      bestDist = dx;
      bestId = spec.id;
    }
  }
  return bestId;
}

function findNearestErrandTarget(state: ExplorationState): string | null {
  if (state.activeActivity?.status === 'active') return null;
  const candidates = getInteractableAreaErrandTargets(
    state.explorationProgress,
    state.areaId
  );
  let bestId: string | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const target of candidates) {
    const dx = Math.abs(state.player.x - target.x);
    const dy = Math.abs(state.player.y - target.y);
    if (dx <= target.range && dy <= 115 && dx < bestDist) {
      bestDist = dx;
      bestId = target.id;
    }
  }
  return bestId;
}

function findNearestDiscovery(state: ExplorationState): ExplorationDiscoveryId | null {
  if (state.activeActivity?.status === 'active') return null;
  const discoveries = getAreaExplorationDiscoveries(state.areaId);
  let bestId: ExplorationDiscoveryId | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const def of discoveries) {
    const effRange = getEffectiveDiscoveryInteractRange(state.player.avatarId, def);
    const dx = Math.abs(state.player.x - def.x);
    const dy = Math.abs(state.player.y - def.y);
    if (dx <= effRange && dy <= def.maxVerticalDelta && dx < bestDist) {
      bestDist = dx;
      bestId = def.id;
    }
  }
  return bestId;
}

export function inspectExplorationDiscovery(
  state: ExplorationState,
  discoveryId: ExplorationDiscoveryId
): boolean {
  const def = getExplorationDiscoveryById(discoveryId);
  if (!def || def.areaId !== state.areaId) return false;
  if (
    state.transition ||
    state.story.activeScene ||
    state.story.activeChase ||
    state.fastTravelOpen ||
    state.characterSwitcherOpen ||
    state.worldMapOpen ||
    state.policeCaseBoardOpen ||
    state.arcadeHighScoreBoardOpen ||
    state.activeShopId !== null ||
    state.clawMachineOpen ||
    state.keepsakeShelfOpen ||
    state.story.journalOpen ||
    state.activeActivity?.status === 'active'
  ) {
    return false;
  }

  const wasAlreadyFound = isDiscoveryFound(state.explorationProgress, def.id);
  let poundsAwarded = 0;

  if (!wasAlreadyFound) {
    const res = recordExplorationSecretDiscovery(
      state.explorationProgress,
      def.id,
      def.stampId,
      {
        rewardPounds: def.rewardPounds,
        worldFlag: def.worldFlag,
      }
    );
    if (res.changed) {
      state.explorationProgress = res.save;
      poundsAwarded = res.poundsAdded;
      persistExplorationProgress(state);
      spawnActivityBurstParticles(state, def.x, def.y - 34, def.accentColor, 'spark', 12);

      const milestone =
        res.newlyEarnedMilestones.length > 0
          ? getMoneyMilestoneById(res.newlyEarnedMilestones[0])
          : undefined;
      if (milestone) {
        pushExplorationProgressToast(
          state,
          `Milestone: ${milestone.title}!`,
          `${formatPounds(milestone.thresholdPounds)} reached · ${def.title} logged`,
          milestone.accentColor,
          260
        );
      } else {
        pushExplorationProgressToast(
          state,
          `Discovery: ${def.title}`,
          poundsAwarded > 0
            ? `Stamp earned · +${formatPounds(poundsAwarded)} (${state.explorationProgress.discoveredSecretIds.length}/${ALL_EXPLORATION_DISCOVERIES.length})`
            : `Field Guide stamp earned (${state.explorationProgress.discoveredSecretIds.length}/${ALL_EXPLORATION_DISCOVERIES.length})`,
          def.accentColor,
          240
        );
      }
    }
  }

  const avatarOpt = getPlayableColouriteOption(state.player.avatarId);
  state.activeNotice = null;
  state.activeDialogue = null;
  state.player.vx = 0;
  state.player.sprinting = false;
  state.interactionCount += 1;
  state.lastTriggeredInteractableId = def.id;

  state.activeDiscovery = {
    id: def.id,
    title: def.title,
    subtitle: def.subtitle,
    districtTag: def.districtTag,
    accentColor: def.accentColor,
    loreHeading: def.loreHeading,
    loreBody: def.loreBody,
    characterId: state.player.avatarId,
    characterName: avatarOpt.name,
    characterColor: avatarOpt.color,
    characterRemark: def.characterRemarks[state.player.avatarId],
    isFirstDiscovery: !wasAlreadyFound,
    poundsAwarded,
    rewardReason: poundsAwarded > 0 ? def.rewardReason : undefined,
    discoveredCount: state.explorationProgress.discoveredSecretIds.length,
    totalDiscoveries: ALL_EXPLORATION_DISCOVERIES.length,
  };
  refreshNearbyTargets(state);
  return true;
}

export function closeActiveDiscoveryModal(state: ExplorationState): boolean {
  if (!state.activeDiscovery) return false;
  state.activeDiscovery = null;
  refreshNearbyTargets(state);
  return true;
}

export function startExplorationActivity(
  state: ExplorationState,
  activityId: ExplorationActivityId
): boolean {
  const def = getExplorationActivityById(activityId);
  if (!def || def.areaId !== state.areaId) return false;
  if (
    state.transition ||
    state.story.activeScene ||
    state.story.activeChase ||
    state.fastTravelOpen ||
    state.characterSwitcherOpen ||
    state.worldMapOpen ||
    state.policeCaseBoardOpen ||
    state.arcadeHighScoreBoardOpen ||
    state.activeShopId !== null ||
    state.clawMachineOpen ||
    state.keepsakeShelfOpen ||
    state.story.journalOpen
  ) {
    return false;
  }

  // Clear any ambient encounter so the timed course is unobstructed
  if (state.activeEncounter && !state.activeEncounter.engaged) {
    state.activeEncounter = null;
    state.nearbyEncounterId = null;
  }
  state.activeNotice = null;
  state.activeDialogue = null;

  state.activeActivity = {
    id: def.id,
    areaId: def.areaId,
    status: 'active',
    elapsedFrames: 0,
    remainingFrames: def.timeLimitFrames,
    timeLimitFrames: def.timeLimitFrames,
    completedCount: 0,
    totalCount: def.targets.length,
    targets: def.targets.map((t) => ({
      id: t.id,
      completed: false,
      hp: t.maxHp ?? 1,
      maxHp: t.maxHp ?? 1,
      hitCooldownFrames: 0,
      hitFlashFrames: 0,
    })),
    resultBannerFrames: 0,
    completionTimeMs: null,
    isNewBestTime: false,
    isNewCharacterBest: false,
    earnedMedal: null,
    isNewMedal: false,
    poundsAwarded: 0,
  };
  spawnActivityBurstParticles(state, def.startX, def.startY - 34, def.accentColor, 'spark', 10);
  refreshNearbyTargets(state);
  return true;
}

export function restartActiveExplorationActivity(
  state: ExplorationState
): boolean {
  const act = state.activeActivity;
  if (!act) return false;
  const def = getExplorationActivityById(act.id);
  if (def.areaId !== state.areaId) return false;
  state.player.x = def.startX;
  state.player.y = resolveTerrainGroundedY(state.area, def.startX, def.startY);
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.grounded = true;
  return startExplorationActivity(state, def.id);
}

export function cancelActiveExplorationActivity(
  state: ExplorationState
): boolean {
  if (!state.activeActivity) return false;
  state.activeActivity = null;
  state.nearbyActivityTargetId = null;
  refreshNearbyTargets(state);
  return true;
}

function completeActiveExplorationActivity(state: ExplorationState): void {
  const act = state.activeActivity;
  if (!act || act.status !== 'active') return;
  const def = getExplorationActivityById(act.id);

  const completionTimeMs = Math.max(100, Math.round((act.elapsedFrames / 60) * 1000));
  const characterId = state.player.avatarId;
  const characterName = getPlayableColouriteOption(characterId).name;
  const alreadyCompleted = state.explorationProgress.completedActivityIds.includes(def.id);
  const prevBest = state.explorationProgress.activityBestTimesMs[def.id];
  const isNewBestTime = prevBest === undefined || completionTimeMs < prevBest;
  const prevCharBest =
    state.explorationProgress.activityBestTimesByCharMs[def.id]?.[characterId];
  const isNewCharacterBest =
    prevCharBest === undefined || completionTimeMs < prevCharBest;
  const earnedMedal = evaluateActivityMedal(completionTimeMs, def.medalThresholds);
  const prevMedal = state.explorationProgress.activityMedals[def.id] ?? null;
  const nextBestMedal = pickHigherMedal(prevMedal, earnedMedal);
  const isNewMedal = Boolean(nextBestMedal && nextBestMedal !== prevMedal);
  const medalTag = earnedMedal ? formatMedalLabel(earnedMedal) : null;
  const poundsToAward = alreadyCompleted ? 0 : def.rewardPounds;

  const reward = awardExplorationReward(state, {
    activityId: def.id,
    stampId: def.stampId,
    bestTimeMs: completionTimeMs,
    characterId,
    earnedMedal,
    pounds: poundsToAward,
    toastTitle: alreadyCompleted
      ? isNewMedal && medalTag
        ? `${medalTag} Medal · ${def.title}!`
        : isNewBestTime
          ? `New Overall Best · ${def.title}!`
          : isNewCharacterBest
            ? `New ${characterName} Best · ${def.title}!`
            : `${def.title} Cleared`
      : `${def.title} Complete!${medalTag ? ` (${medalTag})` : ''}`,
    toastSubtitle: alreadyCompleted
      ? `${formatActivityTimeMs(completionTimeMs)}${medalTag ? ` · ${medalTag}` : ''}${
          isNewBestTime && prevBest !== undefined
            ? ` (beat ${formatActivityTimeMs(prevBest)})`
            : isNewCharacterBest
              ? ` · ${characterName} PB`
              : def.stampId
                ? ' · Logged in Field Guide'
                : ' · Logged on Arcade Board'
        }`
      : `${formatActivityTimeMs(completionTimeMs)} · +${formatPounds(poundsToAward)}${
          def.stampId ? ' & Stamp Earned' : ' · Logged on Arcade Board'
        }`,
    accentColor: def.accentColor,
  });

  act.status = 'won';
  act.completionTimeMs = completionTimeMs;
  act.isNewBestTime = isNewBestTime;
  act.isNewCharacterBest = isNewCharacterBest;
  act.earnedMedal = earnedMedal;
  act.isNewMedal = isNewMedal;
  act.poundsAwarded = reward.poundsAdded;
  act.resultBannerFrames = 260;
  state.nearbyActivityTargetId = null;
  refreshNearbyTargets(state);
}

function hitActivityCrateTarget(
  state: ExplorationState,
  targetIndex: number,
  damage: number
): boolean {
  const act = state.activeActivity;
  if (!act || act.status !== 'active') return false;
  const def = getExplorationActivityById(act.id);
  const rt = act.targets[targetIndex];
  const spec = def.targets[targetIndex];
  if (!rt || !spec || rt.completed || rt.hitCooldownFrames > 0) return false;

  rt.hp = Math.max(0, rt.hp - Math.max(1, damage));
  rt.hitFlashFrames = 10;
  rt.hitCooldownFrames = 14;
  spawnActivityBurstParticles(
    state,
    spec.x,
    spec.y - 32,
    rt.hp <= 0 ? '#D97706' : '#F59E0B',
    'chip',
    rt.hp <= 0 ? 12 : 6
  );

  if (rt.hp <= 0) {
    rt.completed = true;
    act.completedCount = act.targets.filter((t) => t.completed).length;
    if (act.completedCount >= act.totalCount) {
      completeActiveExplorationActivity(state);
    }
  }
  return true;
}

export function triggerActivityTargetInteraction(
  state: ExplorationState,
  targetId: string
): boolean {
  const act = state.activeActivity;
  if (!act || act.status !== 'active') return false;
  const def = getExplorationActivityById(act.id);
  const idx = act.targets.findIndex((t) => t.id === targetId);
  if (idx < 0) return false;
  const rt = act.targets[idx];
  const spec = def.targets[idx];
  if (!rt || !spec || rt.completed) return false;

  if (def.kind === 'crate_clear') {
    const dmg = getEffectiveDestructibleSmashDamage(state.player.avatarId, 1);
    return hitActivityCrateTarget(state, idx, dmg);
  }

  if (def.kind === 'relay_circuit') {
    const completedSet = new Set(
      act.targets.filter((t) => t.completed).map((t) => t.id)
    );
    const nextOrdered = getActiveOrderedTarget(def, completedSet);
    if (!nextOrdered || nextOrdered.id !== spec.id) return false;
    rt.completed = true;
    rt.hitFlashFrames = 12;
    act.completedCount = act.targets.filter((t) => t.completed).length;
    spawnActivityBurstParticles(state, spec.x, spec.y - 42, '#38BDF8', 'spark', 12);
    if (act.completedCount >= act.totalCount) {
      completeActiveExplorationActivity(state);
    }
    refreshNearbyTargets(state);
    return true;
  }

  return false;
}

function stepActiveExplorationActivity(state: ExplorationState): void {
  const act = state.activeActivity;
  if (!act) return;

  if (act.areaId !== state.areaId) {
    state.activeActivity = null;
    return;
  }

  if (act.status === 'won' || act.status === 'failed') {
    if (act.resultBannerFrames > 0) {
      act.resultBannerFrames -= 1;
      if (act.resultBannerFrames <= 0) {
        state.activeActivity = null;
        refreshNearbyTargets(state);
      }
    }
    return;
  }

  const def = getExplorationActivityById(act.id);
  act.elapsedFrames += 1;
  act.remainingFrames = Math.max(0, act.remainingFrames - 1);

  for (const rt of act.targets) {
    if (rt.hitCooldownFrames > 0) rt.hitCooldownFrames -= 1;
    if (rt.hitFlashFrames > 0) rt.hitFlashFrames -= 1;
  }

  const playerCenterY = state.player.y - state.player.height * 0.45;

  if (def.kind === 'checkpoint_race') {
    const completedSet = new Set(
      act.targets.filter((t) => t.completed).map((t) => t.id)
    );
    const nextSpec = getActiveOrderedTarget(def, completedSet);
    if (nextSpec) {
      const targetCenterY = nextSpec.y - 38;
      const dx = state.player.x - nextSpec.x;
      const dy = playerCenterY - targetCenterY;
      if (Math.hypot(dx, dy) <= nextSpec.radius) {
        const idx = act.targets.findIndex((t) => t.id === nextSpec.id);
        if (idx >= 0) {
          act.targets[idx].completed = true;
          act.completedCount = act.targets.filter((t) => t.completed).length;
          spawnActivityBurstParticles(
            state,
            nextSpec.x,
            targetCenterY,
            def.accentColor,
            'spark',
            12
          );
          if (act.completedCount >= act.totalCount) {
            completeActiveExplorationActivity(state);
            return;
          }
        }
      }
    }
  } else if (def.kind === 'crate_clear') {
    const sprintThreshold = getEffectiveSprintSmashBlendThreshold(
      state.player.avatarId,
      0.52
    );
    if (
      state.player.sprintBlend >= sprintThreshold &&
      Math.abs(state.player.vx) >= 3.2
    ) {
      const smashDmg = getEffectiveDestructibleSmashDamage(state.player.avatarId, 1);
      for (let i = 0; i < def.targets.length; i += 1) {
        const spec = def.targets[i];
        const rt = act.targets[i];
        if (!rt || rt.completed || rt.hitCooldownFrames > 0) continue;
        const dx = Math.abs(state.player.x - spec.x);
        const dy = Math.abs(state.player.y - spec.y);
        if (dx <= spec.radius && dy <= 76) {
          hitActivityCrateTarget(state, i, smashDmg);
          if (act.status !== 'active') return;
        }
      }
    }
  }

  if (act.remainingFrames <= 0 && act.status === 'active') {
    act.status = 'failed';
    act.resultBannerFrames = 300;
    state.nearbyActivityTargetId = null;
    pushExplorationProgressToast(
      state,
      `Time Up · ${def.title}`,
      `${act.completedCount}/${act.totalCount} cleared — press Retry or visit the beacon again.`,
      '#EF4444',
      220
    );
    refreshNearbyTargets(state);
  }
}

export function triggerErrandTarget(
  state: ExplorationState,
  targetId: string
): boolean {
  const candidates = getInteractableAreaErrandTargets(
    state.explorationProgress,
    state.areaId
  );
  const target = candidates.find((t) => t.id === targetId);
  if (!target) return false;

  const errand = getExplorationErrandById(target.errandId);
  const currentRec = getErrandProgressRecord(state.explorationProgress, errand.id);
  const nextFlags = Array.from(new Set([...(currentRec.flags ?? []), target.id]));
  const allTargetsDone = errand.targets.every((t) => nextFlags.includes(t.id));
  const nextStage = allTargetsDone ? 2 : 1;

  const res = recordExplorationErrandProgress(
    state.explorationProgress,
    errand.id,
    {
      stage: nextStage,
      completed: false,
      flags: nextFlags,
    }
  );
  if (res.changed) {
    state.explorationProgress = res.save;
    persistExplorationProgress(state);
  }

  spawnActivityBurstParticles(
    state,
    target.x,
    target.y - 34,
    errand.accentColor,
    'spark',
    10
  );
  pushExplorationProgressToast(
    state,
    allTargetsDone
      ? `${errand.title} · Ready to Turn In!`
      : `${errand.title} (${nextFlags.length}/${errand.targets.length})`,
    allTargetsDone ? errand.returnHint : target.collectedToast,
    errand.accentColor,
    250
  );
  state.interactionCount += 1;
  state.lastTriggeredInteractableId = `errand_${target.id}`;
  refreshNearbyTargets(state);
  return true;
}

function commitDialogueErrandAction(
  state: ExplorationState,
  action: NonNullable<NonNullable<ExplorationState['activeDialogue']>['errandAction']>
): void {
  const errand = getExplorationErrandById(action.errandId);
  const rec = getErrandProgressRecord(state.explorationProgress, errand.id);
  if (rec.completed) return;

  if (action.kind === 'offer' && rec.stage === 0) {
    const res = recordExplorationErrandProgress(
      state.explorationProgress,
      errand.id,
      { stage: 1, completed: false, flags: [] }
    );
    if (res.changed) {
      state.explorationProgress = res.save;
      persistExplorationProgress(state);
    }
    pushExplorationProgressToast(
      state,
      `Errand Started · ${errand.title}`,
      errand.summaryHint,
      errand.accentColor,
      260
    );
  } else if (action.kind === 'turn_in' && rec.stage >= 2) {
    const res = recordExplorationErrandProgress(
      state.explorationProgress,
      errand.id,
      { stage: 3, completed: true, flags: rec.flags ?? [] },
      {
        completeActivityId: errand.id,
        stampId: errand.stampId,
        worldFlag: errand.worldFlag,
        rewardPounds: errand.rewardPounds,
      }
    );
    if (res.changed) {
      state.explorationProgress = res.save;
      persistExplorationProgress(state);
    }
    pushExplorationProgressToast(
      state,
      `Errand Complete · ${errand.title}!`,
      errand.stampId
        ? `+${formatPounds(res.poundsAdded)} · Field Guide Stamp Earned`
        : `+${formatPounds(res.poundsAdded)} · Logged in Mastery Ledger`,
      errand.accentColor,
      270
    );
  }
}

export function acceptOrCompleteActiveDialogueErrand(
  state: ExplorationState
): boolean {
  const dlg = state.activeDialogue;
  if (!dlg?.errandAction || dlg.errandAction.kind === 'reminder') return false;
  const action = dlg.errandAction;
  closeActiveDialogue(state);
  commitDialogueErrandAction(state, action);
  return true;
}

export function recordExplorationWorldChange(
  state: ExplorationState,
  flag: string,
  value = true,
  persist = true
): boolean {
  const updated = recordExplorationWorldFlag(state.explorationProgress, flag, value);
  if (!updated.changed) return false;
  state.explorationProgress = updated.save;
  if (persist) {
    persistExplorationProgress(state);
  }
  return true;
}

/**
 * Records an AreaId as discovered (deduplicated, isolated to that exact AreaId).
 * Never auto-discovers sibling areas or districts; respects sandbox save protection.
 */
export function recordDiscoveredArea(
  state: ExplorationState,
  areaId: AreaId,
  persist = true
): boolean {
  const { list, added } = mergeDiscoveredAreaId(state.discoveredAreaIds, areaId);
  if (added) {
    state.discoveredAreaIds = list;
    if (persist && !state.story.sandboxUnlockAllMissions) {
      persistExplorationStory(state);
    }
  }

  const visitResult = recordExplorationAreaVisit(state.explorationProgress, areaId);
  if (visitResult.changed) {
    state.explorationProgress = visitResult.save;
    if (persist) {
      persistExplorationProgress(state);
    }
    if (visitResult.newlyEarnedStamps.length > 0) {
      notifyDerivedRewards(state, visitResult.newlyEarnedStamps, [], 0);
    }
  }

  return added;
}

function inferStoryActorPose(
  beat: StoryCutsceneBeat | undefined,
  isSpeaking: boolean,
  mood: StoryStageActorRuntime['mood'],
  gesture: StoryStageActorRuntime['gesture'],
  popup: StoryStageActorRuntime['popup'],
  explicitPose?: StoryActorPose
): StoryActorPose {
  if (explicitPose) return explicitPose;
  const dir = (beat?.stageDirection ?? '').toLowerCase();

  if (isSpeaking) {
    if (/(clash|lunge|rush|charge|strike|swing|dash|burst)/.test(dir)) return 'clash_lunge';
    if (/(battle|stance|guard|fists|square up|ready|brace)/.test(dir)) return 'battle_stance';
    if (/(laugh|cackle|chuckle|snicker|cackl)/.test(dir)) return 'laugh_cackle';
    if (/(facepalm|groan|sigh|rubs|pinches)/.test(dir)) return 'facepalm';
    if (/(shrug|spreads|palms)/.test(dir)) return 'shrug';
    if (/(crosses arms|folds arms|arms crossed|smirks|leans back)/.test(dir)) return 'cross_arms';
    if (/(shock|jolts|startled|jumps back|flinch|gasps)/.test(dir)) return 'shock_jolt';
    if (/(recoil|stumbles|steps back|backs up|skids)/.test(dir)) return 'recoil';
    if (/(rage|fumes|roars|flares|snaps|slams|stomps)/.test(dir)) return 'rage_shake';
    if (/(points|jabs|wags|holds up|waves|taps|gestures)/.test(dir)) return 'point_accuse';

    if (gesture === 'crimson_flare' || beat?.fx === 'crimson_flare') return 'rage_shake';
    if (gesture === 'rulebook_point' || gesture === 'intercom_wave') return 'point_accuse';
    if (gesture === 'composed_back' || mood === 'smug') return 'cross_arms';
    if (gesture === 'orb_twirl') return 'battle_stance';
    if (gesture === 'nervous_bounce' || mood === 'nervous') return 'shock_jolt';
    if (beat?.emotion === 'angry' || mood === 'intense') return 'point_accuse';
    if (beat?.emotion === 'nervous') return 'shock_jolt';
    if (beat?.emotion === 'excited' || mood === 'happy') return 'laugh_cackle';
    if (beat?.emotion === 'neutral' && mood === 'chill') return 'shrug';
    if (mood === 'annoyed') return 'facepalm';
    return 'point_accuse';
  }

  if (popup === 'alert' || beat?.fx === 'shockwave') return 'shock_jolt';
  if (popup === 'sweat' || mood === 'nervous') return 'recoil';
  if (popup === 'anger' || mood === 'intense') return 'battle_stance';
  if (gesture === 'composed_back' || mood === 'smug') return 'cross_arms';
  if (mood === 'annoyed') return 'facepalm';
  return 'idle';
}

function inferStoryListenerReaction(
  beat: StoryCutsceneBeat | undefined,
  isSpeaking: boolean,
  mood: StoryStageActorRuntime['mood'],
  popup: StoryStageActorRuntime['popup'],
  explicitReaction?: StoryListenerReaction
): StoryListenerReaction {
  if (explicitReaction) return explicitReaction;
  if (isSpeaking) return 'none';
  if (beat?.fx === 'shockwave' || beat?.fx === 'crimson_flare' || popup === 'alert') {
    return 'double_take';
  }
  if (mood === 'nervous' || popup === 'sweat') return 'nervous_fidget';
  if (beat?.emotion === 'angry' || mood === 'intense') return 'recoil_step';
  if (beat?.emotion === 'excited' || mood === 'happy') return 'lean_in';
  return 'head_turn';
}

function resolveStoryDustColor(area: AreaDefinition): string {
  if (area.theme === 'sandy_desert') return 'rgba(240, 200, 128, 0.78)';
  if (area.theme === 'turquoises_lab' || area.theme === 'the_arcade') {
    return 'rgba(180, 232, 245, 0.66)';
  }
  if (area.theme === 'greens_basement' || area.theme === 'greens_garage') {
    return 'rgba(205, 205, 214, 0.65)';
  }
  return 'rgba(248, 242, 228, 0.72)';
}

function spawnStoryDustBurst(
  dustPuffs: StoryStageDustPuff[],
  x: number,
  y: number,
  count: number,
  spreadVx: number,
  color: string
): void {
  for (let i = 0; i < count; i++) {
    const dir = count === 1 ? (i % 2 === 0 ? -1 : 1) : i % 2 === 0 ? -1 : 1;
    const mag = 0.7 + ((i + 1) / Math.max(1, count)) * 1.1;
    dustPuffs.push({
      x: x + dir * (4 + i * 3),
      y: y - 3 - (i % 2) * 3,
      vx: dir * spreadVx * mag,
      vy: -0.65 - (i % 3) * 0.35,
      radius: 4.5 + (i % 2) * 2.5,
      life: 16 + (i % 3) * 4,
      maxLife: 24,
      color,
    });
  }
  if (dustPuffs.length > 36) {
    dustPuffs.splice(0, dustPuffs.length - 36);
  }
}

function spawnStoryComicCallout(
  callouts: StoryComicCalloutRuntime[],
  spec: StoryComicCalloutSpec,
  baseX: number,
  baseY: number,
  seed = 0
): void {
  const upper = spec.text.toUpperCase();
  const defaultColors =
    upper.includes('ZAP') || upper.includes('CRACK')
      ? { color: '#C084FC', accentColor: '#FDE047' }
      : upper.includes('BOOM') || upper.includes('WHAM') || upper.includes('SMASH')
        ? { color: '#EF4444', accentColor: '#FACC15' }
        : upper.includes('SKID') || upper.includes('WHOOSH')
          ? { color: '#38BDF8', accentColor: '#F8FAFC' }
          : { color: '#FACC15', accentColor: '#FFFFFF' };

  const rotSign = (callouts.length + seed) % 2 === 0 ? -1 : 1;
  callouts.push({
    text: upper,
    x: baseX + (spec.offsetX ?? 0),
    y: baseY + (spec.offsetY ?? -176),
    color: spec.color ?? defaultColors.color,
    accentColor: spec.accentColor ?? defaultColors.accentColor,
    scale: spec.scale ?? 1,
    rotation: rotSign * (0.08 + ((seed % 3) * 0.03)),
    life: 44,
    maxLife: 44,
  });
  if (callouts.length > 6) {
    callouts.splice(0, callouts.length - 6);
  }
}

function spawnStoryImpactRing(
  rings: StoryImpactRingRuntime[],
  x: number,
  y: number,
  maxRadius: number,
  color: string
): void {
  rings.push({
    x,
    y,
    radius: 12,
    maxRadius,
    color,
    life: 24,
    maxLife: 24,
  });
  if (rings.length > 8) {
    rings.splice(0, rings.length - 8);
  }
}

function resolveBeatCameraMotion(
  scene: StorySceneDefinition,
  beat: StoryCutsceneBeat | undefined,
  speakerPose: StoryActorPose,
  isInitialEntrance: boolean,
  hasImpactAction = false
): {
  targetZoom: number;
  shakeFrames: number;
  shakeMagnitude: number;
  focusId: ColouriteNpcId | null;
  panOffsetX: number;
  panSpeed: number;
  hitStopFrames: number;
} {
  const baseZoom = scene.cameraZoom ?? 1.16;
  const highImpact =
    hasImpactAction ||
    beat?.fx === 'shockwave' ||
    beat?.fx === 'crimson_flare' ||
    speakerPose === 'clash_lunge' ||
    speakerPose === 'rage_shake';
  const targetZoom =
    beat?.cameraZoom ??
    (highImpact
      ? Math.min(1.3, baseZoom + 0.09)
      : beat?.emotion === 'nervous'
        ? Math.min(1.24, baseZoom + 0.05)
        : baseZoom);

  let shakeMagnitude = 0;
  let shakeFrames = 0;
  if (typeof beat?.cameraShake === 'number' && beat.cameraShake > 0) {
    shakeMagnitude = beat.cameraShake;
    shakeFrames = Math.round(12 + beat.cameraShake * 1.6);
  } else if (beat?.fx === 'shockwave') {
    shakeMagnitude = 8.5;
    shakeFrames = 22;
  } else if (beat?.fx === 'crimson_flare') {
    shakeMagnitude = 6.5;
    shakeFrames = 18;
  } else if (hasImpactAction || speakerPose === 'clash_lunge' || speakerPose === 'rage_shake') {
    shakeMagnitude = 5.6;
    shakeFrames = 17;
  } else if (speakerPose === 'shock_jolt' || beat?.popup === 'alert') {
    shakeMagnitude = 3.2;
    shakeFrames = 11;
  } else if (isInitialEntrance) {
    shakeMagnitude = 1.8;
    shakeFrames = 7;
  }

  let hitStopFrames = beat?.hitStopFrames ?? 0;
  if (beat?.actorStates) {
    for (const override of Object.values(beat.actorStates)) {
      if (override?.hitStopFrames && override.hitStopFrames > hitStopFrames) {
        hitStopFrames = override.hitStopFrames;
      }
    }
  }
  if (hitStopFrames === 0 && hasImpactAction && (beat?.fx === 'shockwave' || speakerPose === 'clash_lunge')) {
    hitStopFrames = 4;
  }
  hitStopFrames = Math.max(0, Math.min(8, Math.round(hitStopFrames)));

  const panOffsetX = beat?.cameraPanOffsetX ?? 0;
  const panSpeed = Math.max(0.05, Math.min(0.24, beat?.cameraPanSpeed ?? (highImpact ? 0.14 : 0.1)));

  return {
    targetZoom,
    shakeFrames,
    shakeMagnitude,
    focusId: beat?.cameraFocusId ?? null,
    panOffsetX,
    panSpeed,
    hitStopFrames,
  };
}

export function getRemoteOnlySceneActorIds(
  scene: StorySceneDefinition
): Set<ColouriteNpcId> {
  const remoteSpeakers = new Set<ColouriteNpcId>();
  const localSpeakers = new Set<ColouriteNpcId>();
  const physicalPresence = new Set<ColouriteNpcId>();

  const scanBeat = (b: StoryCutsceneBeat) => {
    if (isRemoteStoryBeat(b)) {
      remoteSpeakers.add(b.speakerId);
    } else {
      localSpeakers.add(b.speakerId);
    }
    if (b.actorStates) {
      for (const [id, ov] of Object.entries(b.actorStates)) {
        if (ov?.enter || ov?.exit) {
          physicalPresence.add(id as ColouriteNpcId);
        }
      }
    }
    for (const ch of b.choices ?? []) {
      scanBeat(ch.responseBeat);
      for (const follow of ch.followUpBeats ?? []) {
        scanBeat(follow);
      }
    }
  };

  for (const b of scene.beats) {
    scanBeat(b);
  }
  for (const spec of scene.actors) {
    if (spec.initialEntranceMode) {
      physicalPresence.add(spec.id);
    }
  }

  const remoteOnly = new Set<ColouriteNpcId>();
  for (const spec of scene.actors) {
    if (spec.remote) {
      remoteOnly.add(spec.id);
    }
  }
  for (const id of remoteSpeakers) {
    if (!localSpeakers.has(id) && !physicalPresence.has(id)) {
      remoteOnly.add(id);
    }
  }
  return remoteOnly;
}

function buildStoryStageActors(
  scene: StorySceneDefinition,
  beat: StoryCutsceneBeat | undefined,
  anchorX: number,
  anchorY: number,
  area: AreaDefinition,
  prevActors?: StoryStageActorRuntime[],
  isInitialEntrance = false,
  dustPuffs?: StoryStageDustPuff[],
  comicCallouts?: StoryComicCalloutRuntime[],
  impactRings?: StoryImpactRingRuntime[],
  beatHitStop = 0
): StoryStageActorRuntime[] {
  const resolvedBeat = beat ?? scene.beats[0];
  const minX = area.wallThickness + 68;
  const maxX = area.worldWidth - area.wallThickness - 68;
  const exitMinX = area.wallThickness + 24;
  const exitMaxX = area.worldWidth - area.wallThickness - 24;
  const safeAnchor = Math.max(minX + 120, Math.min(maxX - 120, anchorX));
  const dustColor = resolveStoryDustColor(area);
  const remoteOnlyIds = getRemoteOnlySceneActorIds(scene);

  const prevById = new Map<ColouriteNpcId, StoryStageActorRuntime>();
  if (prevActors) {
    for (const actor of prevActors) {
      prevById.set(actor.id, actor);
    }
  }

  // First pass: resolve visibility, entrances, exits, knockbacks, poses & target X marks
  // Remote/intercom-only speakers are strictly excluded so they never physically appear in the world scene.
  const physicalActorSpecs = scene.actors.filter((spec) => !remoteOnlyIds.has(spec.id));
  const drafted = physicalActorSpecs.map((spec) => {
    const prev = prevById.get(spec.id);
    const def = getColouriteById(spec.id);
    const isSpeaking = Boolean(
      resolvedBeat && resolvedBeat.speakerId === spec.id && !isRemoteStoryBeat(resolvedBeat)
    );
    const override = resolvedBeat?.actorStates?.[spec.id];

    const enterMode =
      override?.enter ?? (isInitialEntrance ? spec.initialEntranceMode : undefined);
    const exitMode = override?.exit;
    const wasVisible = prev ? prev.visible && !prev.exiting : !spec.startsOffstage;
    const shouldBeVisible = Boolean(
      enterMode || exitMode || isSpeaking || override?.offsetX !== undefined || wasVisible
    );

    const mood = isSpeaking
      ? resolvedBeat.mood
      : override?.mood ?? spec.mood ?? def.defaultMood;
    const gesture = isSpeaking
      ? resolvedBeat.gesture ?? spec.gesture ?? 'none'
      : override?.gesture ?? spec.gesture ?? 'none';
    const popup = isSpeaking
      ? resolvedBeat.popup ?? 'none'
      : override?.popup ?? 'none';
    const pose = inferStoryActorPose(resolvedBeat, isSpeaking, mood, gesture, popup, override?.pose);
    const reaction = inferStoryListenerReaction(
      resolvedBeat,
      isSpeaking,
      mood,
      popup,
      override?.reaction
    );

    const towardCenter = spec.offsetX === 0 ? 0 : -Math.sign(spec.offsetX);
    let desiredOffset = override?.offsetX ?? spec.offsetX;
    let moveStyle: StoryActorMoveStyle = override?.moveStyle ?? 'walk';

    if (override?.offsetX === undefined) {
      if (isSpeaking) {
        if (pose === 'clash_lunge' || pose === 'rage_shake') {
          desiredOffset = spec.offsetX + towardCenter * 34;
          moveStyle = override?.moveStyle ?? 'dash';
        } else if (pose === 'recoil' || pose === 'shock_jolt') {
          desiredOffset = spec.offsetX - towardCenter * 22;
          moveStyle = override?.moveStyle ?? 'hop';
        } else if (pose === 'point_accuse' || pose === 'battle_stance') {
          desiredOffset = spec.offsetX + towardCenter * 20;
          moveStyle = override?.moveStyle ?? 'run';
        } else {
          desiredOffset = spec.offsetX + towardCenter * 12;
          moveStyle = override?.moveStyle ?? 'walk';
        }
      } else if (reaction === 'recoil_step' || pose === 'recoil') {
        desiredOffset = spec.offsetX - towardCenter * 16;
        moveStyle = override?.moveStyle ?? 'slide';
      } else if (reaction === 'lean_in') {
        desiredOffset = spec.offsetX + towardCenter * 10;
        moveStyle = override?.moveStyle ?? 'walk';
      }
    }

    let targetX = Math.max(minX, Math.min(maxX, safeAnchor + desiredOffset));

    if (typeof override?.knockbackX === 'number' && override.knockbackX !== 0) {
      const baseFromX = prev && !isInitialEntrance ? prev.x : targetX;
      targetX = Math.max(minX, Math.min(maxX, baseFromX + override.knockbackX));
      moveStyle = 'slide';
    }

    if (enterMode) {
      moveStyle =
        override?.moveStyle ??
        (enterMode === 'side_dash'
          ? 'dash'
          : enterMode === 'side_run'
            ? 'run'
            : 'hop');
    } else if (isInitialEntrance) {
      moveStyle =
        override?.moveStyle ??
        spec.entranceMoveStyle ??
        (spec.id === 'orange' || spec.id === 'red'
          ? 'dash'
          : spec.id === 'silver' || spec.id === 'cyan'
            ? 'hop'
            : 'walk');
    }

    let exiting = false;
    if (exitMode) {
      exiting = true;
      const exitDir =
        exitMode === 'dash_left' || exitMode === 'flee_left'
          ? -1
          : exitMode === 'dash_right' || exitMode === 'flee_right'
            ? 1
            : spec.offsetX >= 0
              ? 1
              : -1;
      const exitSpan = 340;
      targetX = Math.max(exitMinX, Math.min(exitMaxX, safeAnchor + exitDir * exitSpan));
      moveStyle = exitMode === 'hop_out' ? 'hop' : 'dash';
    }

    return {
      spec,
      prev,
      isSpeaking,
      override,
      enterMode,
      exitMode,
      exiting,
      visible: shouldBeVisible,
      mood,
      gesture,
      popup,
      pose,
      reaction,
      moveStyle,
      targetX,
    };
  });

  const speakerDraft = drafted.find((d) => d.isSpeaking && d.visible);

  return drafted.map((item, idx) => {
    const prev = item.prev;
    const autoListenerFacing: 1 | -1 =
      !item.isSpeaking && speakerDraft && Math.abs(speakerDraft.targetX - item.targetX) > 10
        ? speakerDraft.targetX >= item.targetX
          ? 1
          : -1
        : item.spec.facing;
    const targetFacing = item.override?.facing ?? autoListenerFacing;

    let startX = prev && prev.visible ? prev.x : item.targetX;
    let startY = prev && !isInitialEntrance && prev.visible ? prev.y : anchorY;
    let vy = prev && !isInitialEntrance && prev.visible ? prev.vy : 0;
    let vx = prev && !isInitialEntrance && prev.visible ? prev.vx * 0.5 : 0;
    let slamPending = false;
    let knockbackActive = false;
    let pendingLaunchVx = 0;
    let pendingLaunchVy = 0;

    if (item.enterMode) {
      const sideSign = item.spec.offsetX >= 0 ? 1 : -1;
      if (item.enterMode === 'drop_in') {
        startX = item.targetX;
        startY = anchorY - 240;
        vy = 2.4;
        slamPending = true;
      } else {
        const enterDist = item.enterMode === 'side_dash' ? 230 : 185;
        const rawStart = item.targetX + (item.spec.entranceOffsetX ?? sideSign * enterDist);
        startX = Math.max(exitMinX, Math.min(exitMaxX, rawStart));
        startY = anchorY;
        if (item.enterMode === 'hop_in') {
          vy = -5.6;
        }
      }
    } else if (isInitialEntrance || !prev) {
      const entranceDelta =
        item.spec.entranceOffsetX ?? (item.spec.offsetX >= 0 ? 78 : -78);
      startX = Math.max(minX, Math.min(maxX, item.targetX + entranceDelta));
      startY = anchorY;
    }

    const groundedNow = startY >= anchorY - 0.5;
    let grounded = groundedNow && vy >= 0;
    let squashX = prev && !isInitialEntrance ? prev.squashX : 1;
    let squashY = prev && !isInitialEntrance ? prev.squashY : 1;

    const hasKnockback =
      typeof item.override?.knockbackX === 'number' && item.override.knockbackX !== 0;
    const hasSlam = Boolean(item.override?.slam);

    if (hasKnockback || hasSlam) {
      knockbackActive = true;
      slamPending = hasSlam || Math.abs(item.override?.knockbackX ?? 0) >= 65;
      const kbDir = hasKnockback ? Math.sign(item.override!.knockbackX!) : -targetFacing;
      const launchVx = kbDir * Math.max(5.5, Math.min(11.5, Math.abs(item.override?.knockbackX ?? 70) * 0.11));
      const launchVy = item.override?.launchVy ?? (hasSlam ? -8.2 : -6.4);

      if (beatHitStop > 0) {
        // Hold launch during hit-stop micro-freeze so the impact frame pops before release
        pendingLaunchVx = launchVx;
        pendingLaunchVy = launchVy;
        vx = 0;
        vy = 0;
        squashX = 0.78;
        squashY = 1.24;
      } else {
        vx = launchVx;
        vy = launchVy;
        grounded = false;
        squashX = 0.82;
        squashY = 1.22;
      }
      if (dustPuffs) {
        spawnStoryDustBurst(dustPuffs, startX, anchorY, 4, 2.4, dustColor);
      }
      if (impactRings) {
        spawnStoryImpactRing(
          impactRings,
          startX,
          anchorY - 68,
          hasSlam ? 96 : 68,
          resolvedBeat?.fx === 'crimson_flare' ? '#EF4444' : '#A855F7'
        );
      }
    } else {
      const shouldHop = Boolean(
        item.override?.hop ||
          item.moveStyle === 'hop' ||
          item.exitMode === 'hop_out' ||
          item.pose === 'shock_jolt' ||
          (item.pose === 'clash_lunge' && item.isSpeaking) ||
          (item.reaction === 'double_take' && !item.isSpeaking)
      );

      if (shouldHop && groundedNow) {
        vy = item.pose === 'clash_lunge' ? -6.2 : item.pose === 'shock_jolt' ? -5.4 : -4.8;
        grounded = false;
        squashX = 0.84;
        squashY = 1.18;
        if (dustPuffs) {
          spawnStoryDustBurst(dustPuffs, startX, anchorY, 2, 1.5, dustColor);
        }
      } else if (
        item.visible &&
        Math.abs(item.targetX - startX) > 26 &&
        (item.moveStyle === 'dash' || item.moveStyle === 'run')
      ) {
        squashX = 1.12;
        squashY = 0.9;
        if (dustPuffs) {
          spawnStoryDustBurst(dustPuffs, startX, anchorY, 2, 1.8, dustColor);
        }
      }
    }

    if (item.override?.callout && comicCallouts) {
      spawnStoryComicCallout(comicCallouts, item.override.callout, startX, anchorY, idx);
    }

    const moveDir: 1 | -1 =
      item.exiting
        ? item.targetX >= startX
          ? 1
          : -1
        : Math.abs(item.targetX - startX) > 6 &&
            item.moveStyle !== 'slide' &&
            item.pose !== 'recoil' &&
            !knockbackActive
          ? item.targetX >= startX
            ? 1
            : -1
          : targetFacing;

    return {
      id: item.spec.id,
      x: startX,
      y: startY,
      targetX: item.targetX,
      groundY: anchorY,
      vx,
      vy,
      grounded,
      visible: item.visible,
      exiting: item.exiting,
      knockbackActive,
      slamPending,
      pendingLaunchVx,
      pendingLaunchVy,
      facing: moveDir,
      targetFacing,
      moveStyle: item.moveStyle,
      walkCycle: prev && !isInitialEntrance ? prev.walkCycle : 0,
      moveSpeedRatio: prev && !isInitialEntrance ? prev.moveSpeedRatio : 0,
      sprintBlend: prev && !isInitialEntrance ? prev.sprintBlend : 0,
      squashX,
      squashY,
      landSquashFrames: 0,
      pose: item.pose,
      poseFrame: 0,
      reaction: item.reaction,
      reactionFrame: 0,
      mood: item.mood,
      gesture: item.gesture,
      popup: item.popup,
      isSpeaking: item.isSpeaking,
    };
  });
}

function stepActiveStoryScene(state: ExplorationState): void {
  const sceneRt = state.story.activeScene;
  if (!sceneRt) return;
  const dustColor = resolveStoryDustColor(state.area);
  const minX = state.area.wallThickness + 68;
  const maxX = state.area.worldWidth - state.area.wallThickness - 68;

  // Step localized impact rings & comic starburst callouts even during hit-stop so impacts pop crisply
  for (let i = sceneRt.impactRings.length - 1; i >= 0; i--) {
    const r = sceneRt.impactRings[i];
    r.life -= 1;
    const t = 1 - r.life / r.maxLife;
    r.radius = 12 + (r.maxRadius - 12) * (1 - Math.pow(1 - t, 2));
    if (r.life <= 0) {
      sceneRt.impactRings.splice(i, 1);
    }
  }

  for (let i = sceneRt.comicCallouts.length - 1; i >= 0; i--) {
    const c = sceneRt.comicCallouts[i];
    c.life -= 1;
    if (c.life <= 0) {
      sceneRt.comicCallouts.splice(i, 1);
    }
  }

  // Cartoon hit-stop impact micro-freeze: hold physics for a few frames then release queued knockbacks!
  if (sceneRt.hitStopFrames > 0) {
    sceneRt.hitStopFrames -= 1;
    if (sceneRt.hitStopFrames === 0) {
      for (const actor of sceneRt.actors) {
        if (actor.pendingLaunchVx !== 0 || actor.pendingLaunchVy !== 0) {
          actor.vx = actor.pendingLaunchVx;
          actor.vy = actor.pendingLaunchVy;
          actor.pendingLaunchVx = 0;
          actor.pendingLaunchVy = 0;
          if (actor.vy < 0) {
            actor.grounded = false;
          }
          actor.squashX = 0.82;
          actor.squashY = 1.22;
        }
      }
    }
    // Keep camera micro-shake alive during hit-stop for visceral impact feel
    if (sceneRt.cameraShakeFrames > 0) {
      const mag = sceneRt.cameraShakeMagnitude * 0.9;
      sceneRt.cameraShakeX = Math.sin(sceneRt.hitStopFrames * 2.7) * mag;
      sceneRt.cameraShakeY = Math.cos(sceneRt.hitStopFrames * 3.1) * mag * 0.65;
    }
    return;
  }

  for (const actor of sceneRt.actors) {
    if (!actor.visible) continue;
    actor.poseFrame += 1;
    actor.reactionFrame += 1;

    const dx = actor.targetX - actor.x;
    const absDx = Math.abs(dx);

    if (actor.knockbackActive) {
      // Knockback / slam trajectory: move smoothly to clamped targetX while arcing through air & skidding
      const dir = Math.sign(dx);
      if (absDx > 2.4) {
        const kbSpeed = actor.grounded ? Math.max(2.4, Math.abs(actor.vx) * 0.86) : Math.max(4.6, Math.abs(actor.vx));
        const step = Math.min(absDx, kbSpeed);
        actor.vx = dir * step;
        actor.x = Math.max(minX, Math.min(maxX, actor.x + actor.vx));
        actor.moveSpeedRatio = 0.25;
        actor.sprintBlend = 0;
        if (actor.grounded && sceneRt.beatFrame % 4 === 0) {
          spawnStoryDustBurst(sceneRt.dustPuffs, actor.x - dir * 8, actor.groundY, 1, 1.4, dustColor);
        }
      } else {
        actor.x = Math.max(minX, Math.min(maxX, actor.targetX));
        actor.vx = 0;
        actor.moveSpeedRatio *= 0.7;
        if (actor.grounded) {
          actor.knockbackActive = false;
          actor.facing = actor.targetFacing;
        }
      }
    } else {
      const styleConfig =
        actor.moveStyle === 'dash'
          ? { maxSpeed: 9.2, accel: 1.55, sprint: 1.0, cycleRate: 0.094, dustInterval: 4 }
          : actor.moveStyle === 'run'
            ? { maxSpeed: 5.9, accel: 0.88, sprint: 0.82, cycleRate: 0.084, dustInterval: 7 }
            : actor.moveStyle === 'slide'
              ? { maxSpeed: 6.2, accel: 1.0, sprint: 0.15, cycleRate: 0.04, dustInterval: 6 }
              : actor.moveStyle === 'hop'
                ? { maxSpeed: 4.8, accel: 0.72, sprint: 0.35, cycleRate: 0.072, dustInterval: 9 }
                : { maxSpeed: 3.3, accel: 0.48, sprint: 0.0, cycleRate: 0.072, dustInterval: 14 };

      if (absDx > 2.2) {
        const dir = Math.sign(dx);
        const arrivalScale = !actor.exiting && absDx < 26 ? Math.max(0.32, absDx / 26) : 1;
        const desiredVx = dir * styleConfig.maxSpeed * arrivalScale;
        const deltaVx = desiredVx - actor.vx;
        const stepVx = Math.sign(deltaVx) * Math.min(Math.abs(deltaVx), styleConfig.accel);
        actor.vx += stepVx;

        if (Math.abs(actor.vx) >= absDx) {
          actor.x = actor.targetX;
        } else {
          actor.x += actor.vx;
        }

        const speedRatio = Math.min(1, Math.abs(actor.vx) / 3.2);
        actor.moveSpeedRatio += (speedRatio - actor.moveSpeedRatio) * 0.32;
        actor.sprintBlend += (styleConfig.sprint - actor.sprintBlend) * 0.24;
        actor.walkCycle += Math.max(0.12, Math.abs(actor.vx) * styleConfig.cycleRate);

        if (actor.moveStyle !== 'slide' && actor.pose !== 'recoil') {
          actor.facing = dir >= 0 ? 1 : -1;
        }

        if (
          actor.grounded &&
          Math.abs(actor.vx) > 2.6 &&
          sceneRt.beatFrame % styleConfig.dustInterval === 0
        ) {
          spawnStoryDustBurst(sceneRt.dustPuffs, actor.x - dir * 8, actor.groundY, 1, 1.1, dustColor);
        }
      } else {
        const hadSkid = Math.abs(actor.vx) > 2.4;
        actor.x = actor.targetX;
        actor.vx = 0;
        actor.moveSpeedRatio *= 0.7;
        if (actor.moveSpeedRatio < 0.02) actor.moveSpeedRatio = 0;
        actor.sprintBlend *= 0.7;
        if (actor.sprintBlend < 0.02) actor.sprintBlend = 0;
        actor.facing = actor.targetFacing;

        if (actor.exiting) {
          actor.exiting = false;
          actor.visible = false;
          spawnStoryDustBurst(sceneRt.dustPuffs, actor.x, actor.groundY, 3, 2.0, dustColor);
          continue;
        }

        if (hadSkid && actor.grounded) {
          actor.squashX = 1.16;
          actor.squashY = 0.86;
          actor.landSquashFrames = 8;
          spawnStoryDustBurst(sceneRt.dustPuffs, actor.x, actor.groundY, 2, 1.7, dustColor);
        }
      }
    }

    // Vertical hop, drop-in, knockback arc & cartoon slam landing physics
    if (!actor.grounded || actor.y < actor.groundY || actor.vy < 0) {
      actor.vy += actor.slamPending ? 0.56 : 0.42;
      actor.y += actor.vy;
      if (actor.y >= actor.groundY) {
        actor.y = actor.groundY;
        actor.vy = 0;
        actor.grounded = true;
        if (actor.slamPending) {
          actor.slamPending = false;
          actor.landSquashFrames = 14;
          actor.squashX = 1.34;
          actor.squashY = 0.68;
          spawnStoryDustBurst(sceneRt.dustPuffs, actor.x, actor.groundY, 5, 2.6, dustColor);
          spawnStoryImpactRing(sceneRt.impactRings, actor.x, actor.groundY - 12, 88, '#FACC15');
          sceneRt.cameraShakeFrames = Math.max(sceneRt.cameraShakeFrames, 14);
          sceneRt.cameraShakeMagnitude = Math.max(sceneRt.cameraShakeMagnitude, 6.2);
        } else {
          actor.landSquashFrames = 10;
          actor.squashX = 1.22;
          actor.squashY = 0.78;
          spawnStoryDustBurst(sceneRt.dustPuffs, actor.x, actor.groundY, 3, 1.9, dustColor);
        }
      }
    }

    if (actor.landSquashFrames > 0) {
      actor.landSquashFrames -= 1;
    }
    actor.squashX += (1 - actor.squashX) * 0.22;
    actor.squashY += (1 - actor.squashY) * 0.22;
  }

  // Step dust puffs
  for (let i = sceneRt.dustPuffs.length - 1; i >= 0; i--) {
    const p = sceneRt.dustPuffs[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.91;
    p.vy *= 0.93;
    p.radius += 0.22;
    p.life -= 1;
    if (p.life <= 0) {
      sceneRt.dustPuffs.splice(i, 1);
    }
  }

  // Step deterministic camera micro-shake
  if (sceneRt.cameraShakeFrames > 0) {
    sceneRt.cameraShakeFrames -= 1;
    const decay = sceneRt.cameraShakeFrames / (sceneRt.cameraShakeFrames + 6);
    const mag = sceneRt.cameraShakeMagnitude * decay;
    sceneRt.cameraShakeX = Math.sin(sceneRt.beatFrame * 1.95) * mag;
    sceneRt.cameraShakeY = Math.cos(sceneRt.beatFrame * 2.45) * mag * 0.62;
  } else {
    sceneRt.cameraShakeX = 0;
    sceneRt.cameraShakeY = 0;
  }
}

function applyStoryBeatTransition(
  state: ExplorationState,
  sceneRt: ActiveStorySceneRuntime,
  beat: StoryCutsceneBeat | undefined,
  isInitialEntrance = false
): void {
  sceneRt.beatFrame = 0;

  const hasImpactAction = Boolean(
    beat?.impactCallout ||
      (beat?.actorStates &&
        Object.values(beat.actorStates).some(
          (ov) =>
            Boolean(ov?.slam) ||
            (typeof ov?.knockbackX === 'number' && ov.knockbackX !== 0) ||
            ov?.enter === 'drop_in'
        ))
  );

  // Pre-resolve beat hit-stop & camera motion so buildStoryStageActors can arm knockbacks cleanly
  const preliminaryCam = resolveBeatCameraMotion(
    sceneRt.scene,
    beat,
    'idle',
    isInitialEntrance,
    hasImpactAction
  );

  sceneRt.actors = buildStoryStageActors(
    sceneRt.scene,
    beat,
    sceneRt.anchorX,
    sceneRt.anchorY,
    state.area,
    isInitialEntrance ? undefined : sceneRt.actors,
    isInitialEntrance,
    sceneRt.dustPuffs,
    sceneRt.comicCallouts,
    sceneRt.impactRings,
    preliminaryCam.hitStopFrames
  );

  const speakerActor = sceneRt.actors.find((a) => a.isSpeaking);
  const camMotion = resolveBeatCameraMotion(
    sceneRt.scene,
    beat,
    speakerActor?.pose ?? 'idle',
    isInitialEntrance,
    hasImpactAction
  );
  sceneRt.targetCameraZoom = camMotion.targetZoom;
  sceneRt.cameraFocusId = camMotion.focusId;
  sceneRt.cameraPanOffsetX = camMotion.panOffsetX;
  sceneRt.cameraPanSpeed = camMotion.panSpeed;
  sceneRt.hitStopFrames = camMotion.hitStopFrames;
  sceneRt.cameraShakeFrames = camMotion.shakeFrames;
  sceneRt.cameraShakeMagnitude = camMotion.shakeMagnitude;
  sceneRt.cameraShakeX = 0;
  sceneRt.cameraShakeY = 0;

  if (beat?.impactCallout) {
    const anchorActor = speakerActor ?? sceneRt.actors.find((a) => a.visible);
    spawnStoryComicCallout(
      sceneRt.comicCallouts,
      beat.impactCallout,
      anchorActor ? anchorActor.x : sceneRt.anchorX,
      sceneRt.anchorY,
      sceneRt.beatIndex
    );
  }
}

function launchStorySceneInternal(
  state: ExplorationState,
  opts: {
    scene: StorySceneDefinition;
    missionId: StoryMissionId | null;
    sideMissionId: StorySideMissionId | null;
    phase: ActiveStorySceneRuntime['phase'];
    stepId: string | null;
    optionalObjectiveId?: string | null;
    optionalEncounterId?: string | null;
    anchorX: number;
    anchorY: number;
    pendingSpar?: StorySparSpec | null;
  }
): void {
  state.activeDialogue = null;
  state.activeNotice = null;
  state.activeEncounter = null;
  state.nearbyEncounterId = null;
  state.fastTravelOpen = false;
  state.transitMode = null;
  state.characterSwitcherOpen = false;
  state.story.journalOpen = false;
  state.nearbyInteractableId = null;
  state.nearbyNpcId = null;
  state.story.nearbyStoryWaypointId = null;
  state.story.nearbySideRelayId = null;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.sprinting = false;

  // For side relay scenes, ensure the active player is staged on the left side facing the relay partner
  const hasPlayerActor = opts.scene.actors.some((a) => a.id === state.player.avatarId);
  const effectiveScene: StorySceneDefinition =
    opts.phase === 'side_relay' && !hasPlayerActor
      ? {
          ...opts.scene,
          actors: [
            {
              id: state.player.avatarId,
              offsetX: -90,
              facing: 1,
              mood: 'neutral',
              gesture: 'none',
            },
            ...opts.scene.actors,
          ],
        }
      : opts.scene;

  const dustPuffs: StoryStageDustPuff[] = [];
  const sceneRt: ActiveStorySceneRuntime = {
    scene: effectiveScene,
    missionId: opts.missionId,
    sideMissionId: opts.sideMissionId,
    phase: opts.phase,
    stepId: opts.stepId,
    optionalObjectiveId: opts.optionalObjectiveId ?? null,
    optionalEncounterId: opts.optionalEncounterId ?? null,
    anchorX: opts.anchorX,
    anchorY: opts.anchorY,
    beatIndex: 0,
    beatFrame: 0,
    hitStopFrames: 0,
    autoAdvance: false,
    selectedChoiceId: null,
    choiceResponseBeat: null,
    choiceResponseQueue: [],
    choiceResponseIndex: 0,
    skipRemainingAfterChoice: false,
    sceneEntryTransientFlags: { ...state.story.transientReplayFlags },
    sceneEntryMissionFlags: { ...state.story.missionRuntimeFlags },
    actors: [],
    dustPuffs,
    comicCallouts: [],
    impactRings: [],
    cameraShakeFrames: 0,
    cameraShakeMagnitude: 0,
    cameraShakeX: 0,
    cameraShakeY: 0,
    targetCameraZoom: effectiveScene.cameraZoom ?? 1.16,
    cameraFocusId: null,
    cameraPanOffsetX: 0,
    cameraPanSpeed: 0.1,
    pendingSpar: opts.pendingSpar ?? null,
  };

  const firstIncludedIdx = findFirstIncludedBeatIndex(effectiveScene, state.story);
  if (firstIncludedIdx < 0) {
    // All beats gated out by story flags -> finalize cleanly without playing skipped dialogue
    state.story.activeScene = sceneRt;
    finalizeActiveStoryScene(state);
    return;
  }

  sceneRt.beatIndex = firstIncludedIdx;
  const initialBeat = resolveStoryBeatForState(
    effectiveScene.beats[firstIncludedIdx],
    state.story
  );
  if (initialBeat.setsMissionFlags) {
    Object.assign(state.story.missionRuntimeFlags, initialBeat.setsMissionFlags);
  }
  applyStoryBeatTransition(state, sceneRt, initialBeat, true);
  state.story.activeScene = sceneRt;
}

/**
 * Reusable public cutscene launcher for standalone or mission-attached story scenes.
 * Guarantees clean modal dismissal, conditional beat start resolution, and cleanup on exit.
 */
export function launchStoryCutscene(
  state: ExplorationState,
  scene: StorySceneDefinition,
  opts?: {
    missionId?: StoryMissionId | null;
    phase?: ActiveStorySceneRuntime['phase'];
    stepId?: string | null;
    anchorX?: number;
    anchorY?: number;
    pendingSpar?: StorySparSpec | null;
  }
): boolean {
  if (!scene || scene.beats.length === 0) return false;
  launchStorySceneInternal(state, {
    scene,
    missionId: opts?.missionId ?? state.story.activeMissionId,
    sideMissionId: null,
    phase: opts?.phase ?? 'standalone',
    stepId: opts?.stepId ?? null,
    anchorX: opts?.anchorX ?? state.player.x,
    anchorY: opts?.anchorY ?? state.player.y,
    pendingSpar: opts?.pendingSpar ?? null,
  });
  return state.story.activeScene !== null;
}

function clearPendingStoryBranchState(state: ExplorationState): void {
  state.story.pendingStepSparModifier = null;
  state.story.pendingStepSparOpponentId = null;
  state.story.pendingChoiceOutcomeTag = null;
}

function formatMatchModifierLabel(mod: MatchModifier): string {
  switch (mod) {
    case 'hyper_flow':
      return 'Hyper Flow';
    case 'prop_frenzy':
      return 'Prop Frenzy';
    case 'low_gravity':
      return 'Low Gravity';
    case 'standard':
    default:
      return 'Standard Rules';
  }
}

function upsertContinuityRecord(
  state: ExplorationState,
  id: ColouriteNpcId,
  record: StoryCharacterContinuityRecord
): void {
  state.characterContinuity[id] = record;
  if (record.mode !== 'departed' && record.mode !== 'in_transit') {
    syncContinuityCharacterLocation(
      state,
      id,
      record.areaId,
      record.x,
      record.y,
      record.facing
    );
  }
}

function reindexCompanionSlots(state: ExplorationState): void {
  let slot = 0;
  for (const id of ALL_COLOURITE_IDS) {
    const rec = state.characterContinuity[id];
    if (rec && rec.mode === 'following') {
      rec.companionSlot = slot;
      slot += 1;
    }
  }
}

function syncActiveStepCompanions(
  state: ExplorationState,
  missionId: StoryMissionId,
  stepIndex: number
): void {
  const mission = getStoryMissionById(missionId);
  const step = mission.steps[stepIndex];
  const desired = new Set<ColouriteNpcId>(getStepCompanions(step));
  desired.delete(state.player.avatarId);

  // Release any former companions not listed on this step to stay right where they are (never vanish!)
  for (const id of ALL_COLOURITE_IDS) {
    const rec = state.characterContinuity[id];
    if (rec && rec.mode === 'following' && !desired.has(id)) {
      rec.mode = 'stationary';
      rec.companionSlot = 0;
      rec.targetX = null;
      rec.storyPinned = true;
    }
  }

  // Ensure every active companion listed for this step is actively following
  let slot = 0;
  for (const companionId of desired) {
    const existing = state.characterContinuity[companionId];
    if (existing && existing.areaId === state.areaId && existing.mode !== 'departed') {
      existing.mode = 'following';
      existing.companionSlot = slot;
      existing.targetX = null;
      existing.storyPinned = true;
    } else if (!existing || existing.mode === 'departed') {
      const spawnX = clampNpcX(
        state.area,
        state.player.x - state.player.facing * (76 + slot * 48)
      );
      upsertContinuityRecord(state, companionId, {
        id: companionId,
        areaId: state.areaId,
        x: spawnX,
        y: 0,
        facing: state.player.facing,
        mood: COLOURITE_CAST[companionId]?.defaultMood ?? 'neutral',
        mode: 'following',
        companionSlot: slot,
        targetX: null,
        travelSpeed: 4.4,
        destinationAreaId: null,
        destinationX: null,
        destinationFacing: null,
        onArrivalMode: null,
        transitFramesRemaining: 0,
        storyPinned: true,
      });
    } else {
      // Already following or staged in another area: keep following if they are companion
      existing.mode = 'following';
      existing.companionSlot = slot;
      existing.storyPinned = true;
    }
    slot += 1;
  }
  reindexCompanionSlots(state);
}

function applyPostSceneContinuity(
  state: ExplorationState,
  sceneRt: ActiveStorySceneRuntime
): void {
  const directives = getPostSceneDirectives(sceneRt.scene);
  const directiveById = new Map<ColouriteNpcId, StoryCharacterDirective>();
  for (const d of directives) {
    directiveById.set(d.id, d);
  }

  const processed = new Set<ColouriteNpcId>();
  const applyDirectiveForActor = (
    actorId: ColouriteNpcId,
    actorX: number,
    actorFacing: -1 | 1,
    actorMood: StoryStageActorRuntime['mood'],
    wasExiting: boolean,
    dir: StoryCharacterDirective | undefined
  ) => {
    if (actorId === state.player.avatarId) return;
    processed.add(actorId);

    const safeBaseX = wasExiting
      ? clampNpcX(state.area, state.player.x + actorFacing * 125)
      : clampNpcX(state.area, actorX);
    const resolvedMood = dir?.mood ?? actorMood;
    const action = dir?.mode;

    if (action === 'follow_player') {
      upsertContinuityRecord(state, actorId, {
        id: actorId,
        areaId: state.areaId,
        x: safeBaseX,
        y: 0,
        facing: dir?.destinationFacing ?? actorFacing,
        mood: resolvedMood,
        mode: 'following',
        companionSlot: 0,
        targetX: null,
        travelSpeed: dir?.speed ?? 4.4,
        destinationAreaId: null,
        destinationX: null,
        destinationFacing: null,
        onArrivalMode: null,
        transitFramesRemaining: 0,
        storyPinned: true,
      });
      return;
    }

    if (action === 'travel_to_point' && dir?.targetX !== undefined) {
      const targetX = clampNpcX(state.area, dir.targetX);
      upsertContinuityRecord(state, actorId, {
        id: actorId,
        areaId: state.areaId,
        x: safeBaseX,
        y: 0,
        facing: targetX >= safeBaseX ? 1 : -1,
        mood: resolvedMood,
        mode: 'traveling_to_point',
        companionSlot: 0,
        targetX,
        travelSpeed: dir.speed ?? 4.2,
        destinationAreaId: state.areaId,
        destinationX: targetX,
        destinationFacing: dir.destinationFacing ?? actorFacing,
        onArrivalMode: 'waiting',
        transitFramesRemaining: 0,
        storyPinned: true,
      });
      return;
    }

    if (action === 'leave_to_area' && dir?.destinationAreaId) {
      const exitStep =
        findNextExitTowardArea(state.areaId, dir.destinationAreaId) ??
        findNearestAreaExit(state.area, safeBaseX, actorFacing);
      if (exitStep) {
        upsertContinuityRecord(state, actorId, {
          id: actorId,
          areaId: state.areaId,
          x: safeBaseX,
          y: 0,
          facing: exitStep.exitX >= safeBaseX ? 1 : -1,
          mood: resolvedMood,
          mode: 'leaving_area',
          companionSlot: 0,
          targetX: exitStep.exitX,
          travelSpeed: dir.speed ?? 3.8,
          destinationAreaId: dir.destinationAreaId,
          destinationX: dir.destinationX ?? exitStep.targetSpawnX,
          destinationFacing: dir.destinationFacing ?? -1,
          onArrivalMode: 'waiting',
          transitFramesRemaining: 0,
          storyPinned: true,
        });
      } else {
        upsertContinuityRecord(state, actorId, {
          id: actorId,
          areaId: dir.destinationAreaId,
          x: dir.destinationX ?? getExplorationArea(dir.destinationAreaId).spawn.x,
          y: 0,
          facing: dir.destinationFacing ?? -1,
          mood: resolvedMood,
          mode: 'waiting',
          companionSlot: 0,
          targetX: null,
          travelSpeed: dir.speed ?? 3.8,
          destinationAreaId: null,
          destinationX: null,
          destinationFacing: null,
          onArrivalMode: null,
          transitFramesRemaining: 0,
          storyPinned: true,
        });
      }
      return;
    }

    if (action === 'depart') {
      const exitStep = findNearestAreaExit(state.area, safeBaseX, actorFacing);
      if (exitStep) {
        upsertContinuityRecord(state, actorId, {
          id: actorId,
          areaId: state.areaId,
          x: safeBaseX,
          y: 0,
          facing: exitStep.exitX >= safeBaseX ? 1 : -1,
          mood: resolvedMood,
          mode: 'leaving_area',
          companionSlot: 0,
          targetX: exitStep.exitX,
          travelSpeed: dir?.speed ?? 3.8,
          destinationAreaId: null,
          destinationX: null,
          destinationFacing: null,
          onArrivalMode: 'departed',
          transitFramesRemaining: 0,
          storyPinned: true,
        });
      } else {
        state.characterContinuity[actorId] = {
          id: actorId,
          areaId: state.areaId,
          x: safeBaseX,
          y: 0,
          facing: actorFacing,
          mood: resolvedMood,
          mode: 'departed',
          companionSlot: 0,
          targetX: null,
          travelSpeed: 3.8,
          destinationAreaId: null,
          destinationX: null,
          destinationFacing: null,
          onArrivalMode: 'departed',
          transitFramesRemaining: 0,
          storyPinned: true,
        };
      }
      return;
    }

    // Explicit 'stay' OR universal default: characters remain physically grounded
    // right where they stood after dialogue instead of vanishing!
    if (wasExiting && !dir) {
      const exitStep = findNearestAreaExit(state.area, safeBaseX, actorFacing);
      if (exitStep) {
        upsertContinuityRecord(state, actorId, {
          id: actorId,
          areaId: state.areaId,
          x: safeBaseX,
          y: 0,
          facing: exitStep.exitX >= safeBaseX ? 1 : -1,
          mood: resolvedMood,
          mode: 'leaving_area',
          companionSlot: 0,
          targetX: exitStep.exitX,
          travelSpeed: 4.0,
          destinationAreaId: null,
          destinationX: null,
          destinationFacing: null,
          onArrivalMode: 'departed',
          transitFramesRemaining: 0,
          storyPinned: true,
        });
        return;
      }
    }

    upsertContinuityRecord(state, actorId, {
      id: actorId,
      areaId: state.areaId,
      x: safeBaseX,
      y: 0,
      facing: dir?.destinationFacing ?? actorFacing,
      mood: resolvedMood,
      mode: 'stationary',
      companionSlot: 0,
      targetX: null,
      travelSpeed: 3.6,
      destinationAreaId: null,
      destinationX: null,
      destinationFacing: null,
      onArrivalMode: null,
      transitFramesRemaining: 0,
      storyPinned: true,
    });
  };

  const remoteOnlyIds = getRemoteOnlySceneActorIds(sceneRt.scene);

  for (const actor of sceneRt.actors) {
    if (remoteOnlyIds.has(actor.id)) continue;
    applyDirectiveForActor(
      actor.id,
      actor.x,
      actor.facing,
      actor.mood,
      actor.exiting,
      directiveById.get(actor.id)
    );
  }

  for (const dir of directives) {
    if (processed.has(dir.id) || dir.id === state.player.avatarId || remoteOnlyIds.has(dir.id)) continue;
    const existing = state.characterContinuity[dir.id];
    const startX =
      existing && existing.areaId === state.areaId
        ? existing.x
        : clampNpcX(state.area, state.player.x + state.player.facing * 96);
    applyDirectiveForActor(
      dir.id,
      startX,
      existing?.facing ?? (-state.player.facing as -1 | 1),
      dir.mood ?? existing?.mood ?? COLOURITE_CAST[dir.id]?.defaultMood ?? 'neutral',
      false,
      dir
    );
  }

  reindexCompanionSlots(state);
  refreshAreaNpcs(state);
}

function completeStoryMissionInternal(
  state: ExplorationState,
  missionId: StoryMissionId
): void {
  const completedMission = getStoryMissionById(missionId);
  const wasReplayRun = state.story.isReplayRun;
  clearPendingStoryBranchState(state);
  clearTransientReplayState(state);
  clearMissionRuntimeState(state);

  // If completed out-of-order via Debug/Sandbox Mode, never corrupt StorySaveData or mark unearned missions complete!
  const isUnearnedSandboxRun =
    state.story.sandboxUnlockAllMissions &&
    !isStoryMissionUnlocked(missionId, state.story.completedMissionIds, false);
  if (isUnearnedSandboxRun) {
    state.story.activeMissionId = null;
    state.story.activeStepIndex = 0;
    state.story.retryCue = null;
    state.story.storyToast = {
      id: `sandbox_clear_${missionId}_${state.frameCount}`,
      title: `SANDBOX CLEAR · ${completedMission.title}`,
      subtitle:
        'Debug/Sandbox run finished — campaign progression & StorySaveData left untouched.',
      accentColor: '#F59E0B',
      remainingFrames: 360,
    };
    refreshAreaNpcs(state);
    return;
  }

  const isFirstClear = !state.story.completedMissionIds.includes(missionId);
  if (isFirstClear) {
    state.story.completedMissionIds.push(missionId);
    state.story.lastCompletedMissionId = missionId;
  }

  const completedActNumbers = computeCompletedActNumbers(
    state.story.completedMissionIds
  );
  const allAct1Done = completedActNumbers.includes(1);
  const allAct2Done = completedActNumbers.includes(2);
  const allAct3Done = completedActNumbers.includes(3);
  const allAct4Done = completedActNumbers.includes(4);
  const allAct5Done = completedActNumbers.includes(5);

  state.story.completedActNumbers = completedActNumbers;
  state.story.act1Completed = allAct1Done;
  state.story.act2Completed = allAct2Done;
  state.story.act3Completed = allAct3Done;
  state.story.act4Completed = allAct4Done;
  state.story.act5Completed = allAct5Done;

  if (missionId === POST_GAME_UNLOCK_MISSION_ID || isPostGameUnlocked(state.story)) {
    state.postGameProgress = savePostGameProgress(state.postGameProgress, true);
  }

  if (wasReplayRun) {
    state.story.activeMissionId = null;
    state.story.activeStepIndex = 0;
    state.story.storyToast = {
      id: `replay_complete_${missionId}_${state.frameCount}`,
      title: `Replay Complete · ${completedMission.title}`,
      subtitle: 'Canonical story choices and campaign progress preserved.',
      accentColor: '#9333EA',
      remainingFrames: 340,
    };
  } else if (allAct5Done && completedMission.act === 5) {
    state.story.activeMissionId = null;
    state.story.activeStepIndex = 0;
    state.story.storyToast = {
      id: `campaign_complete_${state.frameCount}`,
      title: 'CAMPAIGN COMPLETE · FULL SPECTRUM CLEARED',
      subtitle: `All ${TOTAL_CAMPAIGN_MISSIONS} missions across Acts I–V cleared! Free Roam, Replays & all ${ALL_STORY_SIDE_MISSIONS.length} Relays remain open.`,
      accentColor: '#00F08A',
      remainingFrames: 480,
    };
  } else if (allAct4Done && completedMission.act === 4 && !allAct5Done) {
    const act5 = getStoryActByNumber(5);
    const act5Playable = act5.playableMissions.length > 0;
    state.story.activeMissionId = null;
    state.story.activeStepIndex = 0;
    state.story.storyToast = {
      id: `act4_complete_${state.frameCount}`,
      title: act5Playable
        ? 'ACT IV COMPLETE · ACT V UNLOCKED IN JOURNAL'
        : 'ACT IV COMPLETE · ACT V COMING NEXT',
      subtitle: act5Playable
        ? `Act V: ${act5.title} (${act5.missionRangeLabel}) is now unlocked in Journal [J].`
        : `Act IV cleared! Act V: ${act5.title} (${act5.missionRangeLabel}) is registered and arrives in a future stage.`,
      accentColor: '#D97706',
      remainingFrames: 440,
    };
  } else if (allAct3Done && completedMission.act === 3 && !allAct4Done) {
    const act4 = getStoryActByNumber(4);
    state.story.activeMissionId = null;
    state.story.activeStepIndex = 0;
    state.story.storyToast = {
      id: `act3_complete_${state.frameCount}`,
      title: 'ACT III COMPLETE · ACT IV UNLOCKED IN JOURNAL',
      subtitle: `Act III cleared! Act IV: ${act4.title} (Mission 19) is now unlocked in Journal [J]. Free Roam, Replays & all ${ALL_STORY_SIDE_MISSIONS.length} Relays remain open.`,
      accentColor: '#00F08A',
      remainingFrames: 480,
    };
  } else if (
    allAct2Done &&
    completedMission.id === 'm12_prism_fracture' &&
    !state.story.completedMissionIds.includes('m13_house_meeting_for_real')
  ) {
    const act3 = getStoryActByNumber(3);
    state.story.activeMissionId = null;
    state.story.activeStepIndex = 0;
    state.story.storyToast = {
      id: `act2_complete_${state.frameCount}`,
      title: 'ACT II COMPLETE · ACT III UNLOCKED IN JOURNAL',
      subtitle: `Act III: ${act3.title} (Mission 13) is now unlocked! Free Roam, Replays & all ${ALL_STORY_SIDE_MISSIONS.length} Relays remain open.`,
      accentColor: '#00F08A',
      remainingFrames: 440,
    };
  } else if (
    allAct1Done &&
    completedMission.id === 'm6_power_surge_dunes' &&
    !state.story.completedMissionIds.includes('m7_emergency_lab_briefing')
  ) {
    const act2 = getStoryActByNumber(2);
    state.story.activeMissionId = null;
    state.story.activeStepIndex = 0;
    state.story.storyToast = {
      id: `act1_complete_${state.frameCount}`,
      title: 'ACT I COMPLETE · ACT II UNLOCKED IN JOURNAL',
      subtitle: `All 6 Act I missions cleared! Act II: ${act2.title} (Mission 7) is now unlocked in Journal [J].`,
      accentColor: '#32CD32',
      remainingFrames: 420,
    };
  } else {
    const nextMission = getNextUnlockedCampaignMission(state.story.completedMissionIds);
    state.story.activeMissionId = nextMission?.id ?? null;
    state.story.activeStepIndex = 0;
    if (nextMission) {
      const leadDef = getColouriteById(nextMission.leadFighterId);
      const actTag = `Act ${getStoryActByNumber(nextMission.act).roman}`;
      state.story.storyToast = {
        id: `mission_next_${nextMission.id}_${state.frameCount}`,
        title: `${actTag} Mission Cleared · Next: ${nextMission.title}`,
        subtitle: `Lead: ${leadDef.name} — Press Switch & Begin in the HUD or open Journal [J].`,
        accentColor: '#9333EA',
        remainingFrames: 360,
      };
    }
  }
  state.story.retryCue = null;
  persistExplorationStory(state);
  refreshAreaNpcs(state);

  if (completedMission.postCreditsScene) {
    const returnAreaId = state.areaId;
    const returnX = state.player.x;
    const returnY = state.player.y;
    const targetAreaId = completedMission.postCreditsAreaId ?? state.areaId;
    const anchorX = completedMission.postCreditsAnchorX ?? state.player.x;
    const anchorY = completedMission.postCreditsAnchorY ?? 0;
    if (targetAreaId !== state.areaId) {
      applyAreaSwap(
        state,
        targetAreaId,
        { x: anchorX, y: anchorY, facing: 1 },
        1280,
        720,
        false,
        true
      );
    }
    launchStoryCutscene(state, completedMission.postCreditsScene, {
      missionId,
      phase: 'standalone',
      anchorX,
      anchorY,
    });
    if (state.story.activeScene) {
      state.story.activeScene.returnAreaId = returnAreaId;
      state.story.activeScene.returnX = returnX;
      state.story.activeScene.returnY = returnY;
    }
  }
}

function advanceMissionStepOrComplete(
  state: ExplorationState,
  missionId: StoryMissionId
): void {
  const mission = getStoryMissionById(missionId);
  const finishedStep = mission.steps[state.story.activeStepIndex];
  if (finishedStep?.setsMissionFlagsOnComplete) {
    Object.assign(
      state.story.missionRuntimeFlags,
      finishedStep.setsMissionFlagsOnComplete
    );
  }
  state.story.retryCue = null;
  state.story.missionFailure = null;
  state.story.activeSwitchSequence = null;

  const transition = resolveMissionTransitionPlan(
    mission,
    state.story.activeStepIndex,
    state.areaId,
    state.player.avatarId,
    state.story
  );

  if (transition.kind === 'next_step' && transition.nextStepIndex !== null) {
    state.story.activeStepIndex = transition.nextStepIndex;
    const nextStep = mission.steps[state.story.activeStepIndex];
    syncActiveStepSwitchSequence(state);
    syncActiveStepCompanions(state, missionId, state.story.activeStepIndex);
    const handoffFighterId = nextStep.switchLeadToFighterId;
    const needsHandoff = Boolean(
      handoffFighterId && handoffFighterId !== state.player.avatarId
    );
    const handoffName = handoffFighterId ? getColouriteById(handoffFighterId).name : null;
    state.story.storyToast = {
      id: `step_${nextStep.id}_${state.frameCount}`,
      title: needsHandoff && handoffName
        ? `Character Handoff · Switch to ${handoffName}`
        : `Objective Updated · Mission ${mission.missionNumber}/${TOTAL_CAMPAIGN_MISSIONS}`,
      subtitle: nextStep.objectiveText,
      accentColor: nextStep.accentColor,
      remainingFrames: 340,
    };
    persistExplorationStory(state);
    refreshAreaNpcs(state);
  } else {
    completeStoryMissionInternal(state, missionId);
  }
}

function createChaseActorRuntime(
  spec: StoryChaseSpec,
  area: AreaDefinition
): StoryChaseActorRuntime {
  const actorStartY = resolveTerrainGroundedY(area, spec.actorStartX, spec.actorStartY);
  return {
    id: spec.actorId,
    x: spec.actorStartX,
    y: actorStartY,
    vx: spec.direction * spec.baseSpeed * 0.72,
    vy: 0,
    width: 44,
    height: 112,
    facing: spec.direction,
    grounded: actorStartY >= getFloorYAt(area, spec.actorStartX),
    sprinting: true,
    moveBlend: 1,
    sprintBlend: 1,
    walkCycle: 0,
    landingSquashFrames: 0,
    jumpCooldownFrames: 0,
    firedHopIndices: [],
  };
}

function evaluateChaseBanterCues(
  state: ExplorationState,
  chase: ActiveStoryChaseRuntime
): void {
  const { spec, actor } = chase;
  const cues = spec.banterCues;
  if (!cues || cues.length === 0) return;

  const laneStart = spec.mode === 'pursuit' ? spec.actorStartX : spec.playerStartX;
  const laneSpan = Math.max(1, Math.abs(spec.finishX - laneStart));
  const leaderX = spec.mode === 'pursuit' ? actor.x : state.player.x;
  const progress = Math.max(
    0,
    Math.min(1, ((leaderX - laneStart) * spec.direction) / laneSpan)
  );
  const gap = Math.hypot(state.player.x - actor.x, (state.player.y - actor.y) * 0.62);

  for (const cue of cues) {
    if (chase.triggeredBanterIds.includes(cue.id)) continue;
    const progressHit =
      cue.triggerProgress !== undefined && progress >= cue.triggerProgress;
    const gapHit = cue.triggerGapUnder !== undefined && gap <= cue.triggerGapUnder;
    if (progressHit || gapHit) {
      chase.triggeredBanterIds.push(cue.id);
      const maxFrames = cue.durationFrames ?? 180;
      chase.activeBanter = {
        id: cue.id,
        speakerId: cue.speakerId,
        speakerName: cue.speakerName,
        speakerColor: cue.speakerColor,
        line: cue.line,
        remainingFrames: maxFrames,
        maxFrames,
      };
      break;
    }
  }
}

export function startStoryStepChase(
  state: ExplorationState,
  missionId: StoryMissionId,
  stepId: string,
  opts?: {
    viewportWidth?: number;
    viewportHeight?: number;
    retryCount?: number;
  }
): boolean {
  if (
    !isStoryMissionUnlocked(
      missionId,
      state.story.completedMissionIds,
      state.story.sandboxUnlockAllMissions
    )
  ) {
    return false;
  }
  const mission = getStoryMissionById(missionId);
  const stepIndex = mission.steps.findIndex((s) => s.id === stepId);
  if (stepIndex < 0) return false;
  const step = mission.steps[stepIndex];
  if (!step.chase) return false;

  const spec = step.chase;
  const vpW = opts?.viewportWidth ?? 1280;
  const vpH = opts?.viewportHeight ?? 720;

  state.story.activeMissionId = mission.id;
  state.story.activeStepIndex = stepIndex;
  if (!state.story.startedMissionIds.includes(mission.id)) {
    state.story.startedMissionIds.push(mission.id);
  }
  state.story.activeScene = null;
  state.story.journalOpen = false;
  state.story.retryCue = null;
  state.story.pendingSpar = null;
  state.story.requestedSparLaunch = null;
  state.activeDialogue = null;
  state.activeNotice = null;
  state.activeEncounter = null;
  state.nearbyEncounterId = null;
  state.fastTravelOpen = false;
  state.transitMode = null;
  state.characterSwitcherOpen = false;
  state.transition = null;

  const expectedLead = getEffectiveStepLeadFighterId(mission, stepIndex);
  if (state.player.avatarId !== expectedLead) {
    state.player.avatarId = expectedLead;
  }

  if (state.areaId !== step.areaId) {
    applyAreaSwap(
      state,
      step.areaId,
      { x: spec.playerStartX, y: spec.playerStartY, facing: spec.direction },
      vpW,
      vpH
    );
  } else {
    resetAreaSetPieces(state);
  }

  const { player, area } = state;
  const halfW = player.width * 0.5;
  player.x = Math.max(
    area.wallThickness + halfW,
    Math.min(area.worldWidth - area.wallThickness - halfW, spec.playerStartX)
  );
  player.y = resolveTerrainGroundedY(area, player.x, spec.playerStartY);
  player.vx = 0;
  player.vy = 0;
  player.facing = spec.direction;
  player.grounded = player.y >= getFloorYAt(area, player.x);
  player.sprinting = false;
  player.moveBlend = 0;
  player.sprintBlend = 0;
  player.coyoteFrames = EXPLORATION_PHYSICS.coyoteFrames;
  player.jumpBufferFrames = 0;
  player.airJumpsRemaining = player.maxAirJumps;
  player.doubleJumpCueFrames = 0;
  player.dropThroughFrames = 0;
  player.landingSquashFrames = 0;
  player.standingOnId = resolveSpawnStandingSurface(
    area,
    player.x,
    player.y,
    player.width,
    queryAreaColliders(
      state,
      player.x - player.width * 0.5,
      player.x + player.width * 0.5,
      player.y - 8,
      player.y + 8,
      utilityQueryScratch
    )
  );

  const chaseRt: ActiveStoryChaseRuntime = {
    missionId: mission.id,
    stepId: step.id,
    spec,
    status: 'active',
    failReason: null,
    elapsedFrames: 0,
    remainingFrames: spec.timeLimitFrames,
    actor: createChaseActorRuntime(spec, area),
    triggeredBanterIds: [],
    activeBanter: null,
    trailParticles: [],
    pendingSpar: step.triggersSpar ? { ...step.triggersSpar } : null,
    postChaseScene: step.postChaseScene ?? null,
    anchorX: step.x,
    anchorY: step.y,
    retryCount: opts?.retryCount ?? 0,
  };

  state.story.activeChase = chaseRt;
  evaluateChaseBanterCues(state, chaseRt);
  refreshAreaNpcs(state);
  updateExplorationCamera(state, vpW, vpH, true);
  refreshNearbyTargets(state);
  return true;
}

export function retryActiveChase(
  state: ExplorationState,
  viewportWidth = 1280,
  viewportHeight = 720
): boolean {
  const chase = state.story.activeChase;
  if (!chase) return false;
  return startStoryStepChase(state, chase.missionId, chase.stepId, {
    viewportWidth,
    viewportHeight,
    retryCount: chase.retryCount + 1,
  });
}

function launchStepSparOrAdvance(
  state: ExplorationState,
  missionId: StoryMissionId,
  stepId: string,
  pendingSpar: StorySparSpec | null,
  anchorX: number,
  anchorY: number
): void {
  if (pendingSpar) {
    const pending: PendingStorySparState = {
      missionId,
      stepId,
      spec: {
        ...pendingSpar,
        opponentId: state.story.pendingStepSparOpponentId ?? pendingSpar.opponentId,
        matchModifier:
          state.story.pendingStepSparModifier ??
          pendingSpar.matchModifier ??
          'standard',
      },
      anchorX,
      anchorY,
    };
    state.story.pendingSpar = pending;
    state.story.requestedSparLaunch = pending;
    refreshNearbyTargets(state);
    return;
  }
  advanceMissionStepOrComplete(state, missionId);
  refreshNearbyTargets(state);
}

function completeActiveChase(state: ExplorationState): void {
  const chase = state.story.activeChase;
  if (!chase) return;
  state.story.activeChase = null;
  state.player.vx *= 0.3;
  state.player.sprinting = false;

  // Preserve chase actor continuity so they never pop out of existence on chase finish
  const chaseActorId = chase.spec.actorId;
  if (chaseActorId !== state.player.avatarId) {
    const actorSafeX = clampNpcX(state.area, chase.actor.x);
    if (chase.spec.id === 'm14_route_16_escape') {
      const exitStep = findNextExitTowardArea(state.areaId, 'town_centre');
      upsertContinuityRecord(state, chaseActorId, {
        id: chaseActorId,
        areaId: state.areaId,
        x: Math.min(actorSafeX, clampNpcX(state.area, state.player.x - 140)),
        y: 0,
        facing: 1,
        mood: 'intense',
        mode: exitStep ? 'leaving_area' : 'stationary',
        companionSlot: 0,
        targetX: exitStep ? exitStep.exitX : null,
        travelSpeed: 5.4,
        destinationAreaId: 'town_centre',
        destinationX: 980,
        destinationFacing: -1,
        onArrivalMode: 'waiting',
        transitFramesRemaining: 0,
        storyPinned: true,
      });
    } else if (chase.spec.id === 'm2_high_street_spark_sprint') {
      const exitStep = findNextExitTowardArea(state.areaId, 'the_arcade');
      upsertContinuityRecord(state, chaseActorId, {
        id: chaseActorId,
        areaId: state.areaId,
        x: actorSafeX,
        y: 0,
        facing: 1,
        mood: 'smug',
        mode: exitStep ? 'leaving_area' : 'stationary',
        companionSlot: 0,
        targetX: exitStep ? exitStep.exitX : null,
        travelSpeed: 4.6,
        destinationAreaId: 'the_arcade',
        destinationX: 1120,
        destinationFacing: -1,
        onArrivalMode: 'waiting',
        transitFramesRemaining: 0,
        storyPinned: true,
      });
    } else {
      upsertContinuityRecord(state, chaseActorId, {
        id: chaseActorId,
        areaId: state.areaId,
        x: actorSafeX,
        y: 0,
        facing: state.player.x >= actorSafeX ? 1 : -1,
        mood: 'intense',
        mode: 'stationary',
        companionSlot: 0,
        targetX: null,
        travelSpeed: 3.8,
        destinationAreaId: null,
        destinationX: null,
        destinationFacing: null,
        onArrivalMode: null,
        transitFramesRemaining: 0,
        storyPinned: true,
      });
    }
  }
  refreshAreaNpcs(state);

  if (chase.postChaseScene) {
    launchStorySceneInternal(state, {
      scene: chase.postChaseScene,
      missionId: chase.missionId,
      sideMissionId: null,
      phase: 'post_chase',
      stepId: chase.stepId,
      anchorX: state.player.x,
      anchorY: state.player.y,
      pendingSpar: chase.pendingSpar,
    });
    return;
  }

  launchStepSparOrAdvance(
    state,
    chase.missionId,
    chase.stepId,
    chase.pendingSpar,
    state.player.x,
    state.player.y
  );
}

function stepActiveStoryChase(state: ExplorationState): void {
  const chase = state.story.activeChase;
  if (!chase || chase.status !== 'active') return;

  const { spec, actor } = chase;
  const { player, area } = state;

  chase.elapsedFrames += 1;
  chase.remainingFrames = Math.max(0, chase.remainingFrames - 1);

  if (chase.activeBanter) {
    chase.activeBanter.remainingFrames -= 1;
    if (chase.activeBanter.remainingFrames <= 0) {
      chase.activeBanter = null;
    }
  }

  // Step deterministic lineless dust & speed ribbon particles
  for (let i = chase.trailParticles.length - 1; i >= 0; i -= 1) {
    const p = chase.trailParticles[i];
    p.x += p.vx;
    p.y += p.vy;
    if (p.kind === 'dust') {
      p.vx *= 0.9;
      p.vy *= 0.92;
      p.radius += 0.24;
    } else {
      p.vx *= 0.94;
      p.width *= 0.96;
    }
    p.life -= 1;
    if (p.life <= 0) {
      chase.trailParticles.splice(i, 1);
    }
  }

  // Deterministic rubber-banding & momentum curve (ZERO Math.random)
  const signedLead = (actor.x - player.x) * spec.direction;
  let targetSpeed = spec.baseSpeed;
  if (spec.mode === 'pursuit') {
    if (signedLead > 360) {
      const t = Math.min(1, (signedLead - 360) / 360);
      targetSpeed = spec.baseSpeed - (spec.baseSpeed - spec.minSpeed) * t;
    } else if (signedLead < 150) {
      const t = Math.min(1, (150 - Math.max(0, signedLead)) / 150);
      targetSpeed = spec.baseSpeed + (spec.maxSpeed - spec.baseSpeed) * t;
    }
  } else {
    const behindDist = -signedLead;
    if (behindDist > 360) {
      const t = Math.min(1, (behindDist - 360) / 320);
      targetSpeed = spec.baseSpeed + (spec.maxSpeed - spec.baseSpeed) * t;
    } else if (behindDist < 130) {
      const t = Math.min(1, (130 - Math.max(0, behindDist)) / 130);
      targetSpeed = spec.baseSpeed - (spec.baseSpeed - spec.minSpeed) * t;
    }
  }
  const desiredVx = spec.direction * targetSpeed;
  actor.vx += (desiredVx - actor.vx) * 0.14;
  actor.facing = spec.direction;

  if (actor.jumpCooldownFrames > 0) actor.jumpCooldownFrames -= 1;
  if (actor.landingSquashFrames > 0) actor.landingSquashFrames -= 1;

  // Deterministic route hops onto elevated platforms/scaffolds/mesas
  if (actor.grounded && actor.jumpCooldownFrames === 0 && spec.routeHops) {
    for (let i = 0; i < spec.routeHops.length; i += 1) {
      if (actor.firedHopIndices.includes(i)) continue;
      const hop = spec.routeHops[i];
      const deltaAlong = (actor.x - hop.triggerX) * spec.direction;
      const yOk =
        (hop.minY === undefined || actor.y >= hop.minY) &&
        (hop.maxY === undefined || actor.y <= hop.maxY);
      if (deltaAlong >= -26 && deltaAlong <= 38 && yOk) {
        actor.vy = hop.jumpVy;
        actor.grounded = false;
        actor.jumpCooldownFrames = 24;
        actor.firedHopIndices.push(i);
        chase.trailParticles.push({
          x: actor.x - spec.direction * 10,
          y: actor.y - 4,
          vx: -spec.direction * 1.6,
          vy: -0.7,
          radius: 9,
          width: 18,
          color: '#F1F5F9',
          life: 16,
          maxLife: 16,
          kind: 'dust',
        });
        break;
      }
    }
  }

  // Deterministic obstacle vault over any unbroken solid set piece ahead
  if (actor.grounded && actor.jumpCooldownFrames === 0) {
    const lookAheadX = actor.x + spec.direction * 54;
    const lookAheadCandidates = queryAreaColliders(
      state,
      lookAheadX - 20,
      lookAheadX + 20,
      actor.y - actor.height,
      actor.y,
      chaseQueryScratch
    );
    let blockingAhead = false;
    for (let i = 0; i < lookAheadCandidates.length; i += 1) {
      const c = lookAheadCandidates[i];
      if (
        c.type === 'solid' &&
        c.id !== 'wall_left' &&
        c.id !== 'wall_right' &&
        lookAheadX + 20 > c.x &&
        lookAheadX - 20 < c.x + c.width &&
        actor.y > c.y &&
        actor.y - actor.height < c.y + c.height
      ) {
        blockingAhead = true;
        break;
      }
    }
    if (blockingAhead) {
      actor.vy = -12.6;
      actor.grounded = false;
      actor.jumpCooldownFrames = 26;
    }
  }

  // Horizontal integration & wall bounds
  const prevX = actor.x;
  const prevY = actor.y;
  actor.x += actor.vx;
  const halfW = actor.width * 0.5;
  actor.x = Math.max(
    area.wallThickness + halfW,
    Math.min(area.worldWidth - area.wallThickness - halfW, actor.x)
  );

  // Horizontal solid push-out + auto-vault safeguard
  const horizPad = Math.max(128, Math.abs(actor.vx) + actor.width * 2);
  const horizCandidates = queryAreaColliders(
    state,
    actor.x - halfW - horizPad,
    actor.x + halfW + horizPad,
    actor.y - actor.height,
    actor.y,
    chaseQueryScratch
  );
  for (let i = 0; i < horizCandidates.length; i += 1) {
    const col = horizCandidates[i];
    if (col.type !== 'solid') continue;
    const colTop = col.y;
    const colBottom = col.y + col.height;
    if (actor.y <= colTop + 4 || actor.y - actor.height >= colBottom - 4) continue;
    const aLeft = actor.x - halfW;
    const aRight = actor.x + halfW;
    if (aRight > col.x && aLeft < col.x + col.width) {
      if (actor.vx > 0) {
        actor.x = col.x - halfW;
      } else {
        actor.x = col.x + col.width + halfW;
      }
      if (actor.grounded && actor.jumpCooldownFrames === 0) {
        actor.vy = -12.8;
        actor.grounded = false;
        actor.jumpCooldownFrames = 24;
      }
    }
  }

  // Vertical integration + platform/floor landing
  const wasGrounded = actor.grounded;
  const prevFloorY = getFloorYAt(area, prevX);
  const wasOnFloor = wasGrounded && Math.abs(prevY - prevFloorY) <= 4;

  actor.vy = Math.min(
    EXPLORATION_PHYSICS.maxFallSpeed,
    actor.vy + EXPLORATION_PHYSICS.gravity
  );
  actor.y += actor.vy;

  let landed = false;

  if (actor.vy >= 0) {
    let bestTop = Number.POSITIVE_INFINITY;
    const aLeft = actor.x - halfW * 0.85;
    const aRight = actor.x + halfW * 0.85;
    const vertCandidates = queryAreaColliders(
      state,
      aLeft,
      aRight,
      Math.min(prevY, actor.y) - 12,
      Math.max(prevY, actor.y) + 4,
      chaseQueryScratch
    );
    for (let i = 0; i < vertCandidates.length; i += 1) {
      const col = vertCandidates[i];
      if (aRight <= col.x || aLeft >= col.x + col.width) continue;
      if (prevY <= col.y + 10 && actor.y >= col.y && col.y < bestTop) {
        bestTop = col.y;
      }
    }
    if (bestTop !== Number.POSITIVE_INFINITY) {
      actor.y = bestTop;
      actor.vy = 0;
      landed = true;
    }
  }

  const floorY = getFloorYAt(area, actor.x);
  if ((!landed && actor.y >= floorY) || actor.y > floorY) {
    actor.y = floorY;
    actor.vy = 0;
    landed = true;
  } else if (
    !landed &&
    wasOnFloor &&
    actor.vy >= 0 &&
    floorY - prevY <= MAX_TERRAIN_SLOPE_SNAP_DOWN
  ) {
    actor.y = floorY;
    actor.vy = 0;
    landed = true;
  }

  actor.grounded = landed;
  if (landed && !wasGrounded) {
    actor.landingSquashFrames = 7;
    chase.trailParticles.push({
      x: actor.x,
      y: actor.y - 3,
      vx: -spec.direction * 1.4,
      vy: -0.6,
      radius: 10,
      width: 20,
      color: '#E2E8F0',
      life: 16,
      maxLife: 16,
      kind: 'dust',
    });
  }

  actor.sprinting = Math.abs(actor.vx) > 3.2;
  actor.moveBlend = Math.min(1, Math.abs(actor.vx) / 4.2);
  actor.sprintBlend = Math.min(1, Math.max(0, (Math.abs(actor.vx) - 3.0) / 3.0));
  actor.walkCycle += Math.abs(actor.vx) * 0.088;

  // Deterministic lineless speed ribbons & heel dust clouds
  if (chase.elapsedFrames % 5 === 0 && actor.grounded && Math.abs(actor.vx) > 3.2) {
    chase.trailParticles.push({
      x: actor.x - spec.direction * 16,
      y: actor.y - 6,
      vx: -spec.direction * 1.5,
      vy: -0.45,
      radius: 7 + (chase.elapsedFrames % 3) * 1.5,
      width: 14,
      color: '#F8FAFC',
      life: 15,
      maxLife: 15,
      kind: 'dust',
    });
  }
  if (chase.elapsedFrames % 6 === 0 && Math.abs(actor.vx) > 4.2) {
    const laneOffset = ((chase.elapsedFrames / 6) % 3) * 18;
    chase.trailParticles.push({
      x: actor.x - spec.direction * 22,
      y: actor.y - 34 - laneOffset,
      vx: -spec.direction * 2.4,
      vy: 0,
      radius: 4,
      width: 34,
      color: spec.actorColor,
      life: 14,
      maxLife: 14,
      kind: 'ribbon',
    });
  }
  if (
    chase.elapsedFrames % 6 === 3 &&
    player.sprinting &&
    Math.abs(player.vx) > 4.8
  ) {
    const playerOpt = getPlayableColouriteOption(player.avatarId);
    chase.trailParticles.push({
      x: player.x - player.facing * 20,
      y: player.y - 42 - ((chase.elapsedFrames % 2) * 20),
      vx: -player.facing * 2.2,
      vy: 0,
      radius: 3.5,
      width: 30,
      color: playerOpt.color,
      life: 13,
      maxLife: 13,
      kind: 'ribbon',
    });
  }

  // Keep particle count bounded
  if (chase.trailParticles.length > 48) {
    chase.trailParticles.splice(0, chase.trailParticles.length - 48);
  }

  // Non-blocking banter cue checks
  evaluateChaseBanterCues(state, chase);

  // Win / Fail evaluation
  const dist = Math.hypot(player.x - actor.x, (player.y - actor.y) * 0.62);
  const playerReachedFinish =
    spec.direction > 0 ? player.x >= spec.finishX : player.x <= spec.finishX;
  const actorReachedFinish =
    spec.direction > 0 ? actor.x >= spec.finishX : actor.x <= spec.finishX;

  if (spec.mode === 'pursuit') {
    if (dist <= spec.catchRadius) {
      chase.status = 'won';
      completeActiveChase(state);
      return;
    }
    if (actorReachedFinish) {
      chase.status = 'failed';
      chase.failReason = 'target_escaped';
      player.vx = 0;
      player.sprinting = false;
      return;
    }
    if (chase.remainingFrames <= 0) {
      chase.status = 'failed';
      chase.failReason = 'time_expired';
      player.vx = 0;
      player.sprinting = false;
      return;
    }
  } else {
    if (playerReachedFinish) {
      chase.status = 'won';
      completeActiveChase(state);
      return;
    }
    if (dist <= spec.catchRadius) {
      chase.status = 'failed';
      chase.failReason = 'caught_by_pursuer';
      player.vx = 0;
      player.sprinting = false;
      return;
    }
    if (chase.remainingFrames <= 0) {
      chase.status = 'failed';
      chase.failReason = 'time_expired';
      player.vx = 0;
      player.sprinting = false;
      return;
    }
  }
}

function finalizeActiveStoryScene(
  state: ExplorationState,
  opts?: { skipChase?: boolean }
): void {
  const sceneRt = state.story.activeScene;
  if (!sceneRt) return;
  state.story.activeScene = null;

  // Standalone scene (M18 Grey Forest flashback or Cutscene Theater replay):
  // restore return area if requested and exit cleanly without mutating campaign state or spawning lingering NPCs
  if (sceneRt.phase === 'standalone') {
    state.story.isReplayRun = false;
    state.story.transientReplayFlags = {};
    state.story.missionRuntimeFlags = {};
    if (sceneRt.returnAreaId && sceneRt.returnAreaId !== state.areaId) {
      applyAreaSwap(
        state,
        sceneRt.returnAreaId,
        { x: sceneRt.returnX ?? 680, y: sceneRt.returnY ?? 0, facing: 1 },
        1280,
        720,
        false,
        true
      );
    }
    refreshNearbyTargets(state);
    return;
  }

  // Apply unified post-scene character continuity BEFORE advancing or launching next beat
  // so no character ever vanishes without a narrative reason!
  const missionForStep = sceneRt.missionId ? getStoryMissionById(sceneRt.missionId) : null;
  const stepForScene =
    missionForStep && sceneRt.stepId
      ? missionForStep.steps.find((s) => s.id === sceneRt.stepId) ?? null
      : null;
  const willImmediatelyChase = Boolean(
    sceneRt.phase === 'step' && !opts?.skipChase && stepForScene?.chase
  );
  if (!willImmediatelyChase) {
    applyPostSceneContinuity(state, sceneRt);
  }

  if (sceneRt.phase === 'side_relay' && sceneRt.sideMissionId) {
    if (!state.story.completedSideMissionIds.includes(sceneRt.sideMissionId)) {
      state.story.completedSideMissionIds.push(sceneRt.sideMissionId);
    }
    const relay = getSideMissionById(sceneRt.sideMissionId);
    state.story.storyToast = {
      id: `relay_${relay.id}_${state.frameCount}`,
      title: `Relay Calibrated · ${state.story.completedSideMissionIds.length}/${ALL_STORY_SIDE_MISSIONS.length}`,
      subtitle: `${relay.title} stabilised for Turquoise.`,
      accentColor: '#00F08A',
      remainingFrames: 320,
    };
    persistExplorationStory(state);
    refreshNearbyTargets(state);
    return;
  }

  if (sceneRt.phase === 'opening') {
    if (sceneRt.missionId) {
      syncActiveStepSwitchSequence(state);
      syncActiveStepCompanions(state, sceneRt.missionId, state.story.activeStepIndex);
      refreshAreaNpcs(state);
    }
    refreshNearbyTargets(state);
    return;
  }

  if (sceneRt.phase === 'step' && sceneRt.missionId && sceneRt.stepId) {
    if (!opts?.skipChase && stepForScene?.chase) {
      startStoryStepChase(state, sceneRt.missionId, sceneRt.stepId);
      return;
    }
    launchStepSparOrAdvance(
      state,
      sceneRt.missionId,
      sceneRt.stepId,
      sceneRt.pendingSpar,
      sceneRt.anchorX,
      sceneRt.anchorY
    );
    return;
  }

  if (sceneRt.phase === 'post_chase' && sceneRt.missionId && sceneRt.stepId) {
    launchStepSparOrAdvance(
      state,
      sceneRt.missionId,
      sceneRt.stepId,
      sceneRt.pendingSpar,
      sceneRt.anchorX,
      sceneRt.anchorY
    );
    return;
  }

  if (sceneRt.phase === 'optional_objective' && sceneRt.missionId && sceneRt.optionalObjectiveId) {
    const opt = stepForScene?.optionalObjectives?.find(
      (o) => o.id === sceneRt.optionalObjectiveId
    );
    if (!state.story.completedOptionalObjectiveIds.includes(sceneRt.optionalObjectiveId)) {
      state.story.completedOptionalObjectiveIds.push(sceneRt.optionalObjectiveId);
    }
    if (opt?.setsMissionFlags) {
      Object.assign(state.story.missionRuntimeFlags, opt.setsMissionFlags);
    }
    state.story.storyToast = {
      id: `opt_obj_${sceneRt.optionalObjectiveId}_${state.frameCount}`,
      title: `Optional Objective Complete`,
      subtitle: opt?.completionToast ?? opt?.label ?? 'Optional objective completed.',
      accentColor: opt?.accentColor ?? '#38BDF8',
      remainingFrames: 280,
    };
    refreshNearbyTargets(state);
    return;
  }

  if (sceneRt.phase === 'optional_encounter' && sceneRt.missionId && sceneRt.stepId && sceneRt.optionalEncounterId) {
    const enc = stepForScene?.optionalEncounters?.find(
      (e) => e.id === sceneRt.optionalEncounterId
    );
    if (enc?.spar) {
      const pending: PendingStorySparState = {
        missionId: sceneRt.missionId,
        stepId: sceneRt.stepId,
        optionalEncounterId: enc.id,
        spec: { ...enc.spar },
        anchorX: sceneRt.anchorX,
        anchorY: sceneRt.anchorY,
      };
      state.story.pendingSpar = pending;
      state.story.requestedSparLaunch = pending;
      refreshNearbyTargets(state);
      return;
    }
    if (!state.story.completedOptionalEncounterIds.includes(sceneRt.optionalEncounterId)) {
      state.story.completedOptionalEncounterIds.push(sceneRt.optionalEncounterId);
    }
    if (enc?.setsMissionFlagsOnWin) {
      Object.assign(state.story.missionRuntimeFlags, enc.setsMissionFlagsOnWin);
    }
    refreshNearbyTargets(state);
    return;
  }

  if (sceneRt.phase === 'optional_encounter_post') {
    if (sceneRt.returnAreaId && sceneRt.returnAreaId !== state.areaId) {
      applyAreaSwap(
        state,
        sceneRt.returnAreaId,
        { x: sceneRt.returnX ?? 680, y: sceneRt.returnY ?? 0, facing: 1 },
        1280,
        720,
        false,
        true
      );
    }
    refreshNearbyTargets(state);
    return;
  }

  if (sceneRt.phase === 'post_spar' && sceneRt.missionId) {
    clearPendingStoryBranchState(state);
    advanceMissionStepOrComplete(state, sceneRt.missionId);
    refreshNearbyTargets(state);
  }
}

export function selectStoryBeatChoice(
  state: ExplorationState,
  choiceId: string
): boolean {
  const sceneRt = state.story.activeScene;
  if (!sceneRt || sceneRt.choiceResponseBeat) return false;
  const currentBeat = sceneRt.scene.beats[sceneRt.beatIndex];
  const availableChoices = getAvailableStoryBeatChoices(currentBeat, state.story);
  const choice = availableChoices.find((c) => c.id === choiceId);
  if (!choice) return false;

  sceneRt.selectedChoiceId = choice.id;
  sceneRt.skipRemainingAfterChoice = Boolean(choice.skipRemainingSceneBeats);
  if (choice.setsMissionFlags) {
    // Mission-scoped temporary flags NEVER touch canonical StorySaveData
    Object.assign(state.story.missionRuntimeFlags, choice.setsMissionFlags);
  }
  if (choice.setsStoryFlags) {
    if (state.story.isReplayRun) {
      // Non-destructive replay: store only in transientReplayFlags so canonical save is never overwritten
      Object.assign(state.story.transientReplayFlags, choice.setsStoryFlags);
    } else {
      Object.assign(state.story.storyFlags, choice.setsStoryFlags);
      if (sceneRt.missionId) {
        state.story.canonicalChoiceHistory[sceneRt.missionId] = choice.id;
      }
      persistExplorationStory(state);
    }
  }
  const resolvedResponse = resolveStoryBeatForState(
    choice.responseBeat,
    state.story
  );
  if (resolvedResponse.setsMissionFlags) {
    Object.assign(state.story.missionRuntimeFlags, resolvedResponse.setsMissionFlags);
  }
  sceneRt.choiceResponseBeat = resolvedResponse;
  sceneRt.choiceResponseQueue = (choice.followUpBeats ?? [])
    .filter((fb) => shouldIncludeStoryBeat(fb, state.story))
    .map((fb) => resolveStoryBeatForState(fb, state.story));
  sceneRt.choiceResponseIndex = 0;
  applyStoryBeatTransition(state, sceneRt, resolvedResponse, false);
  if (choice.sparModifierOverride !== undefined) {
    state.story.pendingStepSparModifier = choice.sparModifierOverride;
    if (sceneRt.pendingSpar) {
      sceneRt.pendingSpar = {
        ...sceneRt.pendingSpar,
        matchModifier: choice.sparModifierOverride,
      };
    }
  }
  if (choice.sparOpponentOverride !== undefined) {
    state.story.pendingStepSparOpponentId = choice.sparOpponentOverride;
    if (sceneRt.pendingSpar) {
      sceneRt.pendingSpar = {
        ...sceneRt.pendingSpar,
        opponentId: choice.sparOpponentOverride,
      };
    }
  }
  const hasConsequence = Boolean(
    choice.choiceOutcomeTag ||
      choice.sparModifierOverride !== undefined ||
      choice.sparOpponentOverride !== undefined
  );
  if (hasConsequence) {
    const tag =
      choice.choiceOutcomeTag ??
      (choice.sparOpponentOverride
        ? `vs ${getColouriteById(choice.sparOpponentOverride).name}`
        : choice.sparModifierOverride
          ? formatMatchModifierLabel(choice.sparModifierOverride)
          : choice.label);
    state.story.pendingChoiceOutcomeTag = tag;
    const detailParts: string[] = [];
    if (choice.sparOpponentOverride) {
      detailParts.push(`Duel vs ${getColouriteById(choice.sparOpponentOverride).name}`);
    }
    if (choice.sparModifierOverride) {
      detailParts.push(formatMatchModifierLabel(choice.sparModifierOverride));
    }
    state.story.storyToast = {
      id: `choice_${choice.id}_${state.frameCount}`,
      title: `Branch Locked · ${tag}`,
      subtitle:
        detailParts.length > 0
          ? `Next showdown applies: ${detailParts.join(' · ')}.`
          : choice.sublabel ?? choice.label,
      accentColor: choice.tone === 'bold' ? '#EF4444' : '#2563EB',
      remainingFrames: 300,
    };
  }
  return true;
}

export function advanceStorySceneBeat(state: ExplorationState): boolean {
  const sceneRt = state.story.activeScene;
  if (!sceneRt) return false;
  const currentBeat = sceneRt.scene.beats[sceneRt.beatIndex];
  const availableChoices = getAvailableStoryBeatChoices(currentBeat, state.story);
  // Pause advancement until the player selects an eligible branching choice card
  if (!sceneRt.choiceResponseBeat && availableChoices.length > 0) {
    return false;
  }
  if (sceneRt.choiceResponseBeat) {
    if (sceneRt.choiceResponseQueue.length > 0) {
      const nextFollowUp = resolveStoryBeatForState(
        sceneRt.choiceResponseQueue.shift()!,
        state.story
      );
      if (nextFollowUp.setsMissionFlags) {
        Object.assign(state.story.missionRuntimeFlags, nextFollowUp.setsMissionFlags);
      }
      sceneRt.choiceResponseBeat = nextFollowUp;
      sceneRt.choiceResponseIndex += 1;
      applyStoryBeatTransition(state, sceneRt, nextFollowUp, false);
      return true;
    }
    const shouldEndSceneNow = Boolean(sceneRt.skipRemainingAfterChoice);
    sceneRt.choiceResponseBeat = null;
    sceneRt.selectedChoiceId = null;
    sceneRt.choiceResponseIndex = 0;
    sceneRt.skipRemainingAfterChoice = false;
    if (shouldEndSceneNow) {
      finalizeActiveStoryScene(state);
      return false;
    }
  }
  const nextIdx = findNextIncludedBeatIndex(
    sceneRt.scene,
    sceneRt.beatIndex,
    state.story
  );
  if (nextIdx >= 0) {
    sceneRt.beatIndex = nextIdx;
    const nextBeat = resolveStoryBeatForState(
      sceneRt.scene.beats[sceneRt.beatIndex],
      state.story
    );
    if (nextBeat.setsMissionFlags) {
      Object.assign(state.story.missionRuntimeFlags, nextBeat.setsMissionFlags);
    }
    applyStoryBeatTransition(state, sceneRt, nextBeat, false);
    return true;
  }
  finalizeActiveStoryScene(state);
  return false;
}

export function replayActiveStoryScene(state: ExplorationState): boolean {
  const sceneRt = state.story.activeScene;
  if (!sceneRt) return false;
  const sceneHasChoices = sceneRt.scene.beats.some(
    (b) => Boolean(b.choices && b.choices.length > 0)
  );
  if (sceneHasChoices) {
    clearPendingStoryBranchState(state);
    if (sceneRt.missionId && sceneRt.stepId) {
      const mission = getStoryMissionById(sceneRt.missionId);
      const step = mission.steps.find((s) => s.id === sceneRt.stepId);
      if (step?.triggersSpar) {
        sceneRt.pendingSpar = { ...step.triggersSpar };
      }
    }
  }
  // Roll back any transient replay or mission-local flags written during this scene
  if (sceneRt.sceneEntryTransientFlags) {
    state.story.transientReplayFlags = { ...sceneRt.sceneEntryTransientFlags };
  }
  if (sceneRt.sceneEntryMissionFlags) {
    state.story.missionRuntimeFlags = { ...sceneRt.sceneEntryMissionFlags };
  }
  const firstIdx = findFirstIncludedBeatIndex(sceneRt.scene, state.story);
  sceneRt.beatIndex = firstIdx >= 0 ? firstIdx : 0;
  sceneRt.selectedChoiceId = null;
  sceneRt.choiceResponseBeat = null;
  sceneRt.choiceResponseQueue = [];
  sceneRt.choiceResponseIndex = 0;
  sceneRt.skipRemainingAfterChoice = false;
  sceneRt.hitStopFrames = 0;
  sceneRt.dustPuffs = [];
  sceneRt.comicCallouts = [];
  sceneRt.impactRings = [];
  const firstBeat = resolveStoryBeatForState(
    sceneRt.scene.beats[sceneRt.beatIndex],
    state.story
  );
  if (firstBeat.setsMissionFlags) {
    Object.assign(state.story.missionRuntimeFlags, firstBeat.setsMissionFlags);
  }
  applyStoryBeatTransition(state, sceneRt, firstBeat, true);
  return true;
}

export function skipActiveStoryScene(
  state: ExplorationState,
  opts?: { launchChase?: boolean }
): void {
  if (!state.story.activeScene) return;
  finalizeActiveStoryScene(state, { skipChase: !opts?.launchChase });
}

export function toggleStorySceneAutoAdvance(state: ExplorationState): boolean {
  if (!state.story.activeScene) return false;
  state.story.activeScene.autoAdvance = !state.story.activeScene.autoAdvance;
  return state.story.activeScene.autoAdvance;
}

/**
 * Post-Game "Living Town" & Boss/Cutscene Rematch Theater engine actions.
 */
export function openPostGameTheater(state: ExplorationState): boolean {
  if (!isPostGameUnlocked(state.story)) return false;
  if (
    state.transition ||
    state.story.activeScene ||
    state.story.activeChase?.status === 'active'
  ) {
    return false;
  }
  state.postGameProgress = loadPostGameProgress(true);
  state.activeDialogue = null;
  state.activeNotice = null;
  state.fastTravelOpen = false;
  state.characterSwitcherOpen = false;
  state.worldMapOpen = false;
  state.policeCaseBoardOpen = false;
  state.arcadeHighScoreBoardOpen = false;
  state.activeShopId = null;
  state.clawMachineOpen = false;
  state.keepsakeShelfOpen = false;
  state.story.journalOpen = false;
  state.postGameTheaterOpen = true;
  return true;
}

export function closePostGameTheater(state: ExplorationState): void {
  state.postGameTheaterOpen = false;
}

export function launchTheaterCutscene(
  state: ExplorationState,
  sceneId: string
): boolean {
  if (!isPostGameUnlocked(state.story)) return false;
  const entry = findCutsceneTheaterEntry(sceneId);
  if (!entry) return false;

  state.postGameTheaterOpen = false;
  state.waffleSprint = null;
  state.activeActivity = null;

  // Record replay in isolated post-game save (never mutates campaign save.ts)
  state.postGameProgress = savePostGameProgress(
    recordCutsceneReplay(state.postGameProgress, entry.sceneId),
    true
  );

  // Move to the scene's authentic area & spawn cleanly so staging backdrops match
  if (state.areaId !== entry.areaId) {
    applyAreaSwap(
      state,
      entry.areaId,
      { x: entry.spawnX, y: 0, facing: 1 },
      1280,
      720,
      false
    );
  } else {
    state.player.x = entry.spawnX;
    state.player.y = 0;
    state.player.vx = 0;
    state.player.vy = 0;
  }

  state.story.isReplayRun = true;
  state.story.transientReplayFlags = {};
  state.story.missionRuntimeFlags = {};

  launchStorySceneInternal(state, {
    scene: entry.scene,
    missionId: entry.missionId,
    sideMissionId: null,
    phase: 'standalone',
    stepId: null,
    anchorX: entry.spawnX,
    anchorY: 0,
    pendingSpar: null,
  });
  return true;
}

export function startWaffleCupSprint(state: ExplorationState): boolean {
  if (!isPostGameUnlocked(state.story)) return false;
  if (state.story.activeScene || state.story.activeChase?.status === 'active') {
    return false;
  }
  state.postGameTheaterOpen = false;
  state.activeDialogue = null;
  state.activeNotice = null;
  state.activeActivity = null;
  state.story.journalOpen = false;
  state.worldMapOpen = false;
  state.characterSwitcherOpen = false;
  state.fastTravelOpen = false;

  if (state.areaId !== WAFFLE_CUP_SPRINT_COURSE.areaId) {
    applyAreaSwap(
      state,
      WAFFLE_CUP_SPRINT_COURSE.areaId,
      {
        x: WAFFLE_CUP_SPRINT_COURSE.startX,
        y: WAFFLE_CUP_SPRINT_COURSE.startY,
        facing: 1,
      },
      1280,
      720,
      false
    );
  } else {
    state.player.x = WAFFLE_CUP_SPRINT_COURSE.startX;
    state.player.y = WAFFLE_CUP_SPRINT_COURSE.startY;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.facing = 1;
    state.player.grounded = true;
  }

  state.waffleSprint = createWaffleCupSprintRuntime();
  return true;
}

export function cancelWaffleCupSprint(state: ExplorationState): void {
  state.waffleSprint = null;
}

export function recordPostGameBossRematchWin(
  state: ExplorationState,
  bossId: PostGameBossId,
  difficulty: StoryDifficulty
): PostGameKeepsakeId[] {
  const unlocked = isPostGameUnlocked(state.story);
  const res = recordBossRematchVictory(
    state.postGameProgress,
    bossId,
    difficulty,
    unlocked
  );
  state.postGameProgress = savePostGameProgress(res.save, unlocked);
  if (res.newlyUnlockedKeepsakes.length > 0) {
    const first = POST_GAME_KEEPSAKE_BY_ID[res.newlyUnlockedKeepsakes[0]];
    if (first) {
      state.explorationToast = {
        id: `pg_keepsake_${first.id}_${state.frameCount}`,
        title: `Post-Game Keepsake Unlocked!`,
        subtitle: `${first.name} — equip it in the Rematch Theater.`,
        accentColor: first.accentColor,
        remainingFrames: 300,
      };
    }
  }
  return res.newlyUnlockedKeepsakes;
}

export function selectPostGameBadge(
  state: ExplorationState,
  badgeId: PostGameKeepsakeId | null
): void {
  const unlocked = isPostGameUnlocked(state.story);
  state.postGameProgress = savePostGameProgress(
    equipPostGameBadge(state.postGameProgress, badgeId),
    unlocked
  );
}

export function openStoryJournal(state: ExplorationState): boolean {
  if (
    state.transition ||
    state.fastTravelOpen ||
    state.activeEncounter?.engaged ||
    state.story.activeScene ||
    state.story.activeChase
  ) {
    return false;
  }
  state.activeDialogue = null;
  state.activeNotice = null;
  state.activeDiscovery = null;
  state.characterSwitcherOpen = false;
  state.worldMapOpen = false;
  state.policeCaseBoardOpen = false;
  state.arcadeHighScoreBoardOpen = false;
  state.activeShopId = null;
  state.clawMachineOpen = false;
  state.keepsakeShelfOpen = false;
  state.story.journalOpen = true;
  state.player.vx = 0;
  state.player.sprinting = false;
  refreshNearbyTargets(state);
  return true;
}

export function closeStoryJournal(state: ExplorationState): void {
  if (!state.story.journalOpen) return;
  state.story.journalOpen = false;
  refreshNearbyTargets(state);
}

export function openWorldMap(state: ExplorationState): boolean {
  if (
    state.transition ||
    state.fastTravelOpen ||
    state.activeEncounter?.engaged ||
    state.story.activeScene ||
    state.story.activeChase
  ) {
    return false;
  }
  state.activeDialogue = null;
  state.activeNotice = null;
  state.activeDiscovery = null;
  state.characterSwitcherOpen = false;
  state.story.journalOpen = false;
  state.policeCaseBoardOpen = false;
  state.arcadeHighScoreBoardOpen = false;
  state.activeShopId = null;
  state.clawMachineOpen = false;
  state.keepsakeShelfOpen = false;
  state.worldMapOpen = true;
  state.player.vx = 0;
  state.player.sprinting = false;
  refreshNearbyTargets(state);
  return true;
}

export function closeWorldMap(state: ExplorationState): void {
  if (!state.worldMapOpen) return;
  state.worldMapOpen = false;
  refreshNearbyTargets(state);
}

export function toggleWorldMap(state: ExplorationState): boolean {
  if (state.worldMapOpen) {
    closeWorldMap(state);
    return false;
  }
  return openWorldMap(state);
}

export function openPoliceCaseBoard(state: ExplorationState): boolean {
  if (
    state.transition ||
    state.fastTravelOpen ||
    state.activeEncounter?.engaged ||
    state.story.activeScene ||
    state.story.activeChase
  ) {
    return false;
  }
  state.activeDialogue = null;
  state.activeNotice = null;
  state.activeDiscovery = null;
  state.characterSwitcherOpen = false;
  state.story.journalOpen = false;
  state.worldMapOpen = false;
  state.arcadeHighScoreBoardOpen = false;
  state.activeShopId = null;
  state.clawMachineOpen = false;
  state.keepsakeShelfOpen = false;
  state.policeCaseBoardOpen = true;
  state.player.vx = 0;
  state.player.sprinting = false;
  refreshNearbyTargets(state);
  return true;
}

export function closePoliceCaseBoard(state: ExplorationState): void {
  if (!state.policeCaseBoardOpen) return;
  state.policeCaseBoardOpen = false;
  refreshNearbyTargets(state);
}

export function togglePoliceCaseBoard(state: ExplorationState): boolean {
  if (state.policeCaseBoardOpen) {
    closePoliceCaseBoard(state);
    return false;
  }
  return openPoliceCaseBoard(state);
}

export function openArcadeHighScoreBoard(state: ExplorationState): boolean {
  if (
    state.transition ||
    state.fastTravelOpen ||
    state.activeEncounter?.engaged ||
    state.story.activeScene ||
    state.story.activeChase
  ) {
    return false;
  }
  state.activeDialogue = null;
  state.activeNotice = null;
  state.activeDiscovery = null;
  state.characterSwitcherOpen = false;
  state.story.journalOpen = false;
  state.worldMapOpen = false;
  state.policeCaseBoardOpen = false;
  state.activeShopId = null;
  state.clawMachineOpen = false;
  state.keepsakeShelfOpen = false;
  state.arcadeHighScoreBoardOpen = true;
  state.player.vx = 0;
  state.player.sprinting = false;
  refreshNearbyTargets(state);
  return true;
}

export function closeArcadeHighScoreBoard(state: ExplorationState): void {
  if (!state.arcadeHighScoreBoardOpen) return;
  state.arcadeHighScoreBoardOpen = false;
  refreshNearbyTargets(state);
}

export function toggleArcadeHighScoreBoard(state: ExplorationState): boolean {
  if (state.arcadeHighScoreBoardOpen) {
    closeArcadeHighScoreBoard(state);
    return false;
  }
  return openArcadeHighScoreBoard(state);
}

export function openExplorationShop(
  state: ExplorationState,
  shopId: ShopId
): boolean {
  if (
    state.transition ||
    state.fastTravelOpen ||
    state.activeEncounter?.engaged ||
    state.story.activeScene ||
    state.story.activeChase
  ) {
    return false;
  }
  if (!SHOP_CATALOGUE[shopId]) return false;
  state.activeDialogue = null;
  state.activeNotice = null;
  state.activeDiscovery = null;
  state.characterSwitcherOpen = false;
  state.story.journalOpen = false;
  state.worldMapOpen = false;
  state.policeCaseBoardOpen = false;
  state.arcadeHighScoreBoardOpen = false;
  state.clawMachineOpen = false;
  state.keepsakeShelfOpen = false;
  state.activeShopId = shopId;
  state.player.vx = 0;
  state.player.sprinting = false;
  refreshNearbyTargets(state);
  return true;
}

export function closeExplorationShop(state: ExplorationState): void {
  if (state.activeShopId === null) return;
  state.activeShopId = null;
  refreshNearbyTargets(state);
}

export function openClawMachine(state: ExplorationState): boolean {
  if (
    state.transition ||
    state.fastTravelOpen ||
    state.activeEncounter?.engaged ||
    state.story.activeScene ||
    state.story.activeChase
  ) {
    return false;
  }
  state.activeDialogue = null;
  state.activeNotice = null;
  state.activeDiscovery = null;
  state.characterSwitcherOpen = false;
  state.story.journalOpen = false;
  state.worldMapOpen = false;
  state.policeCaseBoardOpen = false;
  state.arcadeHighScoreBoardOpen = false;
  state.activeShopId = null;
  state.keepsakeShelfOpen = false;
  state.clawMachineOpen = true;
  state.player.vx = 0;
  state.player.sprinting = false;
  refreshNearbyTargets(state);
  return true;
}

export function closeClawMachine(state: ExplorationState): void {
  if (!state.clawMachineOpen) return;
  state.clawMachineOpen = false;
  refreshNearbyTargets(state);
}

export function openKeepsakeShelf(state: ExplorationState): boolean {
  if (
    state.transition ||
    state.fastTravelOpen ||
    state.activeEncounter?.engaged ||
    state.story.activeScene ||
    state.story.activeChase
  ) {
    return false;
  }
  state.activeDialogue = null;
  state.activeNotice = null;
  state.activeDiscovery = null;
  state.characterSwitcherOpen = false;
  state.story.journalOpen = false;
  state.worldMapOpen = false;
  state.policeCaseBoardOpen = false;
  state.arcadeHighScoreBoardOpen = false;
  state.activeShopId = null;
  state.clawMachineOpen = false;
  state.keepsakeShelfOpen = true;
  state.player.vx = 0;
  state.player.sprinting = false;
  refreshNearbyTargets(state);
  return true;
}

export function closeKeepsakeShelf(state: ExplorationState): void {
  if (!state.keepsakeShelfOpen) return;
  state.keepsakeShelfOpen = false;
  refreshNearbyTargets(state);
}

export function buyExplorationKeepsake(
  state: ExplorationState,
  keepsakeId: KeepsakeId
): { ok: boolean; spentPounds: number; reason?: string } {
  const res = purchaseKeepsake(state.explorationProgress, keepsakeId);
  if (!res.changed) {
    return { ok: false, spentPounds: 0, reason: res.reason };
  }
  state.explorationProgress = res.save;
  persistExplorationProgress(state);
  const item = KEEPSAKE_CATALOGUE[keepsakeId];
  pushExplorationProgressToast(
    state,
    `Keepsake: ${item.name}`,
    `Displayed on Green's Living Room shelf (-${formatPounds(res.poundsSpent)})`,
    item.accentColor,
    220
  );
  return { ok: true, spentPounds: res.poundsSpent };
}

export function buyExplorationSnack(
  state: ExplorationState,
  snackId: SnackId
): { ok: boolean; spentPounds: number; newQuantity: number; reason?: string } {
  const res = purchaseSnack(state.explorationProgress, snackId);
  const newQuantity = res.save.snackInventory[snackId] ?? 0;
  if (!res.changed) {
    return {
      ok: false,
      spentPounds: 0,
      newQuantity,
      reason: res.reason,
    };
  }
  state.explorationProgress = res.save;
  persistExplorationProgress(state);
  const snack = SNACK_CATALOGUE[snackId];
  pushExplorationProgressToast(
    state,
    `Snack Bought: ${snack.name}`,
    `${newQuantity}/3 in bag (-${formatPounds(res.poundsSpent)})`,
    snack.accentColor,
    180
  );
  return {
    ok: true,
    spentPounds: res.poundsSpent,
    newQuantity,
  };
}

export function resolveExplorationClawAttempt(
  state: ExplorationState,
  params: {
    mode: ClawMachineMode;
    plushieId: PlushieId;
    caught: boolean;
  }
): { chargedPounds: number; newlyOwned: boolean; reason?: string } {
  const res = resolveClawMachineAttempt(state.explorationProgress, params);
  const newlyOwned = res.changed && params.mode === 'prize' && params.caught;
  if (res.changed) {
    state.explorationProgress = res.save;
    persistExplorationProgress(state);
    if (newlyOwned) {
      const plushie = PLUSHIE_CATALOGUE[params.plushieId];
      pushExplorationProgressToast(
        state,
        `Plushie Won: ${plushie.name}!`,
        `Added to Green's Keepsake Shelf (-${formatPounds(res.poundsSpent)})`,
        plushie.accentColor,
        240
      );
    }
  }
  return {
    chargedPounds: res.poundsSpent,
    newlyOwned,
    reason: res.reason,
  };
}

export function giftSnackToActiveDialogueNpc(
  state: ExplorationState,
  snackId: SnackId
): boolean {
  const dlg = state.activeDialogue;
  if (!dlg) return false;
  const res = giveSnackGiftToNpc(state.explorationProgress, dlg.npcId, snackId);
  if (!res.changed) return false;

  state.explorationProgress = res.save;
  persistExplorationProgress(state);

  const reactionLines = getSnackGiftDialogueLines(dlg.npcId, snackId);
  const remainingGifts = getAvailableGiftOptionsForNpc(
    dlg.npcId,
    state.explorationProgress.snackInventory,
    state.explorationProgress.giftedNpcSnacks
  );
  const snack = SNACK_CATALOGUE[snackId];

  dlg.lines = reactionLines;
  dlg.lineIndex = 0;
  dlg.errandAction = undefined;
  dlg.giftOptions = remainingGifts.length > 0 ? remainingGifts : undefined;

  const npc = state.npcs.find((n) => n.id === dlg.npcId);
  const firstLine = reactionLines[0];
  if (npc && firstLine && firstLine.speakerId === npc.id) {
    npc.mood = firstLine.mood;
  }

  pushExplorationProgressToast(
    state,
    `Gift Shared with ${dlg.npcName}`,
    `${snack.name} handed over!`,
    snack.accentColor,
    200
  );
  return true;
}

export function openQuietMoment(
  state: ExplorationState,
  momentId: QuietMomentId
): boolean {
  const def = getQuietMomentById(momentId);
  if (!def) return false;
  state.activeNotice = null;
  state.activeDiscovery = null;
  state.activeShopId = null;
  state.clawMachineOpen = false;
  state.keepsakeShelfOpen = false;
  state.fastTravelOpen = false;
  state.characterSwitcherOpen = false;
  state.worldMapOpen = false;
  state.policeCaseBoardOpen = false;
  state.arcadeHighScoreBoardOpen = false;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.sprinting = false;

  state.activeDialogue = buildQuietMomentDialogue(momentId, state.player.avatarId);

  const seenRes = recordQuietMomentSeen(state.explorationProgress, momentId);
  if (seenRes.changed) {
    state.explorationProgress = seenRes.save;
    persistExplorationProgress(state);
    pushExplorationProgressToast(
      state,
      `Quiet Moment · ${def.roomLabel}`,
      `${def.title} logged in Mastery Ledger`,
      def.accentColor,
      220
    );
  }

  refreshNearbyTargets(state);
  return true;
}

function syncPersistedWayfinderTarget(
  state: ExplorationState,
  target: PersistedWayfinderTarget | null,
  persist: boolean
): void {
  state.activeWayfinderTarget = target;
  state.activeDestinationLocationId = target ? target.locationId : null;
  if (persist) {
    const updated = setPersistedWayfinderTarget(state.explorationProgress, target);
    if (updated.changed) {
      state.explorationProgress = updated.save;
      persistExplorationProgress(state);
    }
    if (!state.story.sandboxUnlockAllMissions) {
      persistExplorationStory(state);
    }
  }
}

/**
 * Update 2B.1 & 2D.4 — Marks a discovered World Map location as the active live
 * Wayfinder navigation destination. Rejects undiscovered or current locations.
 */
export function setWorldMapDestination(
  state: ExplorationState,
  locationId: WorldMapLocationId,
  persist = true
): boolean {
  if (!WORLD_MAP_LOCATION_BY_ID[locationId]) return false;
  if (!isWorldMapLocationDiscovered(locationId, state.discoveredAreaIds, state.areaId)) {
    return false;
  }
  if (getMapLocationIdForArea(state.areaId) === locationId) {
    return false;
  }
  state.navigationArrivalNotice = null;
  syncPersistedWayfinderTarget(state, { kind: 'location', locationId }, persist);
  return true;
}

/**
 * Update 2D.4 — Marks a specific discovered exploration sub-area (e.g. a bedroom,
 * basement, classroom, or Hollow Grotto) as the active Wayfinder destination,
 * including sub-areas inside the player's current parent World Map landmark.
 */
export function setWorldMapAreaDestination(
  state: ExplorationState,
  areaId: AreaId,
  persist = true
): boolean {
  if (!EXPLORATION_AREAS[areaId]) return false;
  if (state.areaId === areaId) return false;
  if (!state.discoveredAreaIds.includes(areaId)) return false;
  const locationId = getMapLocationIdForArea(areaId);
  if (!WORLD_MAP_LOCATION_BY_ID[locationId]) return false;

  state.navigationArrivalNotice = null;
  syncPersistedWayfinderTarget(
    state,
    { kind: 'area', locationId, areaId },
    persist
  );
  return true;
}

/**
 * Update 2D.4 — Marks a specific world coordinate/landmark inside a discovered
 * area (defaults to the player's current area) as the active Wayfinder target.
 */
export function setSameAreaPointDestination(
  state: ExplorationState,
  x: number,
  y: number,
  label: string,
  persist = true,
  areaId: AreaId = state.areaId
): boolean {
  if (!EXPLORATION_AREAS[areaId]) return false;
  if (areaId !== state.areaId && !state.discoveredAreaIds.includes(areaId)) {
    return false;
  }
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  const trimmed = label.trim();
  if (!trimmed) return false;
  if (
    areaId === state.areaId &&
    Math.hypot(x - state.player.x, y - state.player.y) <=
      WAYFINDER_PHYSICS.pointArrivalRadiusPx
  ) {
    return false;
  }
  const locationId = getMapLocationIdForArea(areaId);
  state.navigationArrivalNotice = null;
  syncPersistedWayfinderTarget(
    state,
    {
      kind: 'point',
      locationId,
      areaId,
      x: Math.round(x),
      y: Math.round(y),
      label: trimmed.slice(0, 64),
    },
    persist
  );
  return true;
}

/**
 * Update 2B.1 & 2D.4 — Clears any active World Map / Wayfinder destination.
 */
export function clearWorldMapDestination(
  state: ExplorationState,
  persist = true
): boolean {
  if (!state.activeDestinationLocationId && !state.activeWayfinderTarget) {
    return false;
  }
  syncPersistedWayfinderTarget(state, null, persist);
  return true;
}

/**
 * Explicit runtime-only Debug / Sandbox Mode toggle.
 * OFF by default; NEVER persisted into StorySaveData; NEVER marks missions completed.
 */
export function setStorySandboxUnlockAll(
  state: ExplorationState,
  enabled: boolean
): boolean {
  if (state.story.sandboxUnlockAllMissions === enabled) {
    return state.story.sandboxUnlockAllMissions;
  }
  state.story.sandboxUnlockAllMissions = enabled;

  if (enabled) {
    state.story.storyToast = {
      id: `sandbox_on_${state.frameCount}`,
      title: 'DEBUG / SANDBOX MODE ACTIVE',
      subtitle: `All ${ALL_STORY_MISSIONS.length} playable missions (${TOTAL_CAMPAIGN_MISSIONS} registered) temporarily unlocked for testing — campaign save & completion flags untouched.`,
      accentColor: '#F59E0B',
      remainingFrames: 360,
    };
  } else {
    // If the currently active mission was unearned under strict linear progression, restore clean linear state
    if (
      state.story.activeMissionId &&
      !isStoryMissionUnlocked(
        state.story.activeMissionId,
        state.story.completedMissionIds,
        false
      )
    ) {
      const linearNext = getNextUnlockedCampaignMission(state.story.completedMissionIds);
      state.story.activeMissionId = linearNext?.id ?? null;
      state.story.activeStepIndex = 0;
      state.story.activeScene = null;
      state.story.activeChase = null;
      state.story.pendingSpar = null;
      state.story.requestedSparLaunch = null;
      state.characterContinuity = {};
    }
    state.story.storyToast = {
      id: `sandbox_off_${state.frameCount}`,
      title: 'Debug / Sandbox Mode Disabled',
      subtitle: 'Strict linear campaign progression restored.',
      accentColor: '#3B82F6',
      remainingFrames: 260,
    };
  }
  refreshAreaNpcs(state);
  refreshNearbyTargets(state);
  return state.story.sandboxUnlockAllMissions;
}

export function beginStoryMission(
  state: ExplorationState,
  missionId: StoryMissionId,
  opts?: {
    immediate?: boolean;
    viewportWidth?: number;
    viewportHeight?: number;
  }
): boolean {
  if (state.transition && !opts?.immediate) return false;
  if (
    !isStoryMissionUnlocked(
      missionId,
      state.story.completedMissionIds,
      state.story.sandboxUnlockAllMissions
    )
  ) {
    const prereq = getStoryMissionPrerequisiteEntry(missionId);
    state.story.storyToast = {
      id: `mission_locked_${missionId}_${state.frameCount}`,
      title: 'Mission Locked · Linear Progression',
      subtitle: prereq
        ? `Complete Mission ${prereq.missionNumber}: ${prereq.title} first (or enable Debug/Sandbox Mode in Journal [J]).`
        : 'Complete the previous campaign mission first.',
      accentColor: '#EF4444',
      remainingFrames: 320,
    };
    return false;
  }
  const mission = findStoryMissionById(missionId);
  if (!mission) {
    const entry = getStoryMissionRegistryEntry(missionId);
    const actInfo = getStoryActByNumber(entry.act);
    state.story.storyToast = {
      id: `mission_upcoming_${missionId}_${state.frameCount}`,
      title: `Act ${actInfo.roman} · ${entry.title}`,
      subtitle: `Registered in the ${actInfo.title} campaign registry — playable content arrives in a future stage.`,
      accentColor: actInfo.accentColor,
      remainingFrames: 320,
    };
    return false;
  }
  const leadOpt = getPlayableColouriteOption(mission.leadFighterId);
  const startArea = getExplorationArea(mission.startAreaId);

  state.freeRoamMode = false;
  // Always clear transient replay flags and mission-local runtime state before launching any mission.
  clearTransientReplayState(state);
  clearMissionRuntimeState(state);
  state.story.isReplayRun = state.story.completedMissionIds.includes(mission.id);
  state.story.activeMissionId = mission.id;
  state.story.activeStepIndex = 0;
  if (
    !state.story.sandboxUnlockAllMissions ||
    isStoryMissionUnlocked(mission.id, state.story.completedMissionIds, false)
  ) {
    if (!state.story.startedMissionIds.includes(mission.id)) {
      state.story.startedMissionIds.push(mission.id);
    }
  }
  state.story.retryCue = null;
  state.story.activeChase = null;
  clearPendingStoryBranchState(state);
  state.story.pendingSpar = null;
  state.story.requestedSparLaunch = null;
  state.story.journalOpen = false;
  state.activeDialogue = null;
  state.activeNotice = null;
  state.activeEncounter = null;
  state.nearbyEncounterId = null;
  state.characterSwitcherOpen = false;
  state.fastTravelOpen = false;
  state.transitMode = null;
  // Clear previous mission's pinned continuity cleanly for the fresh mission start
  state.characterContinuity = {};
  resetAreaSetPieces(state);
  persistExplorationStory(state);
  refreshAreaNpcs(state);

  if (opts?.immediate) {
    state.transition = null;
    syncActiveCharacterLocation(state);
    state.player.avatarId = mission.leadFighterId;
    applyAreaSwap(
      state,
      mission.startAreaId,
      mission.startSpawn,
      opts.viewportWidth ?? 1280,
      opts.viewportHeight ?? 720
    );
    launchStorySceneInternal(state, {
      scene: mission.openingScene,
      missionId: mission.id,
      sideMissionId: null,
      phase: 'opening',
      stepId: null,
      anchorX: mission.startSpawn.x,
      anchorY: mission.startSpawn.y,
    });
    updateExplorationCamera(
      state,
      opts.viewportWidth ?? 1280,
      opts.viewportHeight ?? 720,
      true
    );
    return true;
  }

  // Smooth GTA V-style transition straight to the mission lead & starting location
  syncActiveCharacterLocation(state);
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.sprinting = false;
  state.transition = {
    phase: 'fade_out',
    frame: 0,
    durationFrames: 10,
    targetAreaId: mission.startAreaId,
    targetSpawn: { ...mission.startSpawn },
    pendingReturnPoint: null,
    clearReturnPoint: true,
    targetAvatarId: mission.leadFighterId,
    bannerText: `Mission ${mission.missionNumber} · Switching to ${leadOpt.name} — ${startArea.name}...`,
    bannerColor: leadOpt.color,
    startStoryMissionSceneOnArrive: mission.id,
  };
  return true;
}

/**
 * Mid-mission GTA V-style character handoff: switches control directly to the current step's
 * `switchLeadToFighterId` (or mission lead) in the step's area WITHOUT resetting `activeStepIndex`,
 * preserves the outgoing character in characterContinuity so they remain physically present,
 * and immediately refreshes area NPCs to guarantee zero duplicates.
 */
export function handoffStoryStepLead(
  state: ExplorationState,
  opts?: {
    immediate?: boolean;
    viewportWidth?: number;
    viewportHeight?: number;
  }
): boolean {
  if (state.transition && !opts?.immediate) return false;
  if (!state.story.activeMissionId) return false;
  if (
    !isStoryMissionUnlocked(
      state.story.activeMissionId,
      state.story.completedMissionIds,
      state.story.sandboxUnlockAllMissions
    )
  ) {
    return false;
  }
  const mission = getStoryMissionById(state.story.activeMissionId);
  const step = mission.steps[state.story.activeStepIndex];
  if (!step) return false;

  const prevAvatarId = state.player.avatarId;
  const targetLeadId = getEffectiveStepLeadFighterId(mission, state.story.activeStepIndex);
  const targetArea = getExplorationArea(step.areaId);
  const leadOpt = getPlayableColouriteOption(targetLeadId);
  const halfW = state.player.width * 0.5;

  // If the incoming lead is already physically present in this area (e.g. companion Blue in Turquoise's Lab),
  // seamlessly take over their live position instead of teleporting or duplicating them!
  const existingTargetNpc =
    state.areaId === step.areaId
      ? state.npcs.find((n) => n.id === targetLeadId)
      : undefined;
  const existingTargetContinuity = state.characterContinuity[targetLeadId];

  const preferredX =
    existingTargetNpc
      ? existingTargetNpc.x
      : existingTargetContinuity && existingTargetContinuity.areaId === step.areaId
        ? existingTargetContinuity.x
        : state.areaId === step.areaId
          ? state.player.x
          : Math.max(
              targetArea.wallThickness + halfW + 40,
              Math.min(targetArea.worldWidth - targetArea.wallThickness - halfW - 40, step.x - 130)
            );
  const targetSpawn: AreaSpawnPoint = {
    x: preferredX,
    y: 0,
    facing: preferredX <= step.x ? 1 : -1,
  };

  // Preserve the outgoing player avatar right where they stand so they stay visibly in the room!
  if (prevAvatarId !== targetLeadId) {
    upsertContinuityRecord(state, prevAvatarId, {
      id: prevAvatarId,
      areaId: state.areaId,
      x: clampNpcX(state.area, state.player.x),
      y: 0,
      facing: state.player.facing,
      mood: COLOURITE_CAST[prevAvatarId]?.defaultMood ?? 'neutral',
      mode: 'stationary',
      companionSlot: 0,
      targetX: null,
      travelSpeed: 3.6,
      destinationAreaId: null,
      destinationX: null,
      destinationFacing: null,
      onArrivalMode: null,
      transitFramesRemaining: 0,
      storyPinned: true,
    });
    // Incoming lead is now player-controlled — clear their NPC continuity entry to guarantee zero duplicates
    delete state.characterContinuity[targetLeadId];
  }

  state.story.journalOpen = false;
  state.activeDialogue = null;
  state.activeNotice = null;
  state.activeEncounter = null;
  state.nearbyEncounterId = null;
  state.characterSwitcherOpen = false;
  state.fastTravelOpen = false;
  state.transitMode = null;

  if (opts?.immediate) {
    state.transition = null;
    syncActiveCharacterLocation(state);
    state.player.avatarId = targetLeadId;
    state.player.swapCueFrames = 22;
    if (state.areaId === step.areaId) {
      state.player.x = clampNpcX(state.area, preferredX);
      state.player.facing = targetSpawn.facing;
      syncActiveCharacterLocation(state);
      syncActiveStepCompanions(state, mission.id, state.story.activeStepIndex);
      refreshAreaNpcs(state);
      refreshNearbyTargets(state);
    } else {
      applyAreaSwap(
        state,
        step.areaId,
        targetSpawn,
        opts.viewportWidth ?? 1280,
        opts.viewportHeight ?? 720
      );
      syncActiveStepCompanions(state, mission.id, state.story.activeStepIndex);
      refreshAreaNpcs(state);
    }
    state.story.storyToast = {
      id: `handoff_${targetLeadId}_${state.frameCount}`,
      title: `Handoff Complete · Playing as ${leadOpt.name}`,
      subtitle: state.story.pendingChoiceOutcomeTag
        ? `Branch active: ${state.story.pendingChoiceOutcomeTag} — ${step.objectiveText}`
        : step.objectiveText,
      accentColor: leadOpt.color,
      remainingFrames: 260,
    };
    return true;
  }

  syncActiveCharacterLocation(state);
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.sprinting = false;
  state.transition = {
    phase: 'fade_out',
    frame: 0,
    durationFrames: 10,
    targetAreaId: step.areaId,
    targetSpawn,
    pendingReturnPoint: null,
    clearReturnPoint: true,
    targetAvatarId: targetLeadId,
    bannerText: `Mission ${mission.missionNumber} Handoff · Switching to ${leadOpt.name} — ${targetArea.name}...`,
    bannerColor: leadOpt.color,
  };
  return true;
}

export function consumeRequestedStorySpar(
  state: ExplorationState
): PendingStorySparState | null {
  const req = state.story.requestedSparLaunch;
  state.story.requestedSparLaunch = null;
  return req;
}

export function setExplorationStoryDifficulty(
  state: ExplorationState,
  difficulty: StoryDifficulty
): void {
  if (state.story.storyDifficulty === difficulty) return;
  state.story.storyDifficulty = difficulty;
  persistExplorationStory(state);
}

export function resolvePendingStorySpar(
  state: ExplorationState,
  playerWon: boolean
): boolean {
  const pending = state.story.pendingSpar;
  if (!pending) return false;
  state.story.pendingSpar = null;
  state.story.requestedSparLaunch = null;

  const mission = getStoryMissionById(pending.missionId);
  const step = mission.steps.find((s) => s.id === pending.stepId);

  // Optional encounter spar: resolves without failing or advancing the main mission objective
  if (pending.optionalEncounterId) {
    const enc = step?.optionalEncounters?.find(
      (e) => e.id === pending.optionalEncounterId
    );
    if (playerWon) {
      if (!state.story.completedOptionalEncounterIds.includes(pending.optionalEncounterId)) {
        state.story.completedOptionalEncounterIds.push(pending.optionalEncounterId);
      }
      state.story.failedOptionalEncounterIds =
        state.story.failedOptionalEncounterIds.filter(
          (id) => id !== pending.optionalEncounterId
        );
      if (enc?.setsMissionFlagsOnWin) {
        Object.assign(state.story.missionRuntimeFlags, enc.setsMissionFlagsOnWin);
      }
      if (
        !state.story.sandboxUnlockAllMissions ||
        isStoryMissionUnlocked(mission.id, state.story.completedMissionIds, false)
      ) {
        state.story.totalStorySparsWon += 1;
      }
      if (enc?.postWinScene) {
        launchStorySceneInternal(state, {
          scene: enc.postWinScene,
          missionId: mission.id,
          sideMissionId: null,
          phase: 'optional_encounter_post',
          stepId: step?.id ?? null,
          optionalEncounterId: enc.id,
          anchorX: pending.anchorX,
          anchorY: pending.anchorY,
        });
      }
      refreshNearbyTargets(state);
      return true;
    }

    if (!state.story.failedOptionalEncounterIds.includes(pending.optionalEncounterId)) {
      state.story.failedOptionalEncounterIds.push(pending.optionalEncounterId);
    }
    if (enc?.setsMissionFlagsOnLoss) {
      Object.assign(state.story.missionRuntimeFlags, enc.setsMissionFlagsOnLoss);
    }
    if (enc?.postLossScene) {
      launchStorySceneInternal(state, {
        scene: enc.postLossScene,
        missionId: mission.id,
        sideMissionId: null,
        phase: 'optional_encounter_post',
        stepId: step?.id ?? null,
        optionalEncounterId: enc.id,
        anchorX: pending.anchorX,
        anchorY: pending.anchorY,
      });
    }
    refreshNearbyTargets(state);
    return false;
  }

  if (!playerWon) {
    const areaLabel = step
      ? getExplorationArea(step.areaId).name
      : state.area.name;
    state.story.retryCue = {
      missionId: mission.id,
      stepId: pending.stepId,
      promptText: step?.promptText ?? 'Retry Story Duel',
      areaLabel,
    };
    state.story.missionFailure = {
      missionId: mission.id,
      stepId: pending.stepId,
      reason: 'spar_defeat',
      title: 'Duel Lost — Ready for a Rematch',
      detail: `Return to ${step?.markerLabel ?? 'the mission marker'} and press [E] to retry.`,
      retryable: true,
    };
    state.story.storyToast = {
      id: `story_retry_${pending.stepId}_${state.frameCount}`,
      title: 'Duel Lost — Ready for a Rematch',
      subtitle: `Return to ${step?.markerLabel ?? 'the mission marker'} and press [E] to retry (or adjust Difficulty in Journal [J]).`,
      accentColor: '#F59E0B',
      remainingFrames: 360,
    };
    refreshAreaNpcs(state);
    refreshNearbyTargets(state);
    return false;
  }

  state.story.retryCue = null;
  state.story.missionFailure = null;
  clearPendingStoryBranchState(state);
  if (
    !state.story.sandboxUnlockAllMissions ||
    isStoryMissionUnlocked(mission.id, state.story.completedMissionIds, false)
  ) {
    state.story.totalStorySparsWon += 1;
  }
  if (step?.postSparScene) {
    launchStorySceneInternal(state, {
      scene: step.postSparScene,
      missionId: mission.id,
      sideMissionId: null,
      phase: 'post_spar',
      stepId: step.id,
      anchorX: pending.anchorX,
      anchorY: pending.anchorY,
    });
    return true;
  }

  advanceMissionStepOrComplete(state, mission.id);
  refreshNearbyTargets(state);
  return true;
}

/**
 * Reusable mission step failure handler (for non-combat, stealth, timer, chase, or objective failures).
 * Preserves canonical save state and sets up clean retry/restart handling.
 */
export function failActiveStoryMissionStep(
  state: ExplorationState,
  reason: StoryMissionFailureReason,
  opts?: {
    title?: string;
    detail?: string;
    retryable?: boolean;
  }
): boolean {
  if (!state.story.activeMissionId) return false;
  const mission = findStoryMissionById(state.story.activeMissionId);
  if (!mission) return false;
  const step = mission.steps[state.story.activeStepIndex];
  if (!step) return false;

  const areaLabel = getExplorationArea(step.areaId).name;
  const title = opts?.title ?? 'Objective Failed — Ready to Retry';
  const detail =
    opts?.detail ??
    `Return to ${step.markerLabel} in ${areaLabel} or retry this objective cleanly.`;
  const retryable = opts?.retryable ?? true;

  state.story.activeScene = null;
  state.story.activeChase = null;
  state.story.pendingSpar = null;
  state.story.requestedSparLaunch = null;
  state.story.missionFailure = {
    missionId: mission.id,
    stepId: step.id,
    reason,
    title,
    detail,
    retryable,
  };
  if (retryable) {
    state.story.retryCue = {
      missionId: mission.id,
      stepId: step.id,
      promptText: step.promptText,
      areaLabel,
    };
  }
  state.story.storyToast = {
    id: `mission_fail_${step.id}_${state.frameCount}`,
    title,
    subtitle: detail,
    accentColor: '#EF4444',
    remainingFrames: 360,
  };
  refreshAreaNpcs(state);
  refreshNearbyTargets(state);
  return true;
}

/**
 * Cleanly clears a mission step failure and readies the active step for retry
 * without losing earlier steps or mutating canonical campaign decisions.
 */
export function retryActiveMissionStep(
  state: ExplorationState,
  opts?: { viewportWidth?: number; viewportHeight?: number }
): boolean {
  if (!state.story.activeMissionId) return false;
  const mission = findStoryMissionById(state.story.activeMissionId);
  if (!mission) return false;
  const step = mission.steps[state.story.activeStepIndex];
  if (!step) return false;

  const prevFailure = state.story.missionFailure;
  state.story.missionFailure = null;
  state.story.retryCue = null;
  state.story.activeScene = null;
  state.story.pendingSpar = null;
  state.story.requestedSparLaunch = null;
  state.story.activeSwitchSequence = null;

  if (prevFailure?.reason === 'chase_failed' && step.chase) {
    return startStoryStepChase(state, mission.id, step.id, {
      viewportWidth: opts?.viewportWidth,
      viewportHeight: opts?.viewportHeight,
    });
  }

  syncActiveStepSwitchSequence(state);
  resetAreaSetPieces(state);
  refreshAreaNpcs(state);
  refreshNearbyTargets(state);
  return true;
}

/**
 * Cleanly restarts the active mission from Step 0, clearing transient replay flags,
 * mission-local runtime flags, optional objective progress, and failure state while
 * preserving canonical campaign decisions and save integrity.
 */
export function restartActiveStoryMission(
  state: ExplorationState,
  opts?: {
    immediate?: boolean;
    viewportWidth?: number;
    viewportHeight?: number;
  }
): boolean {
  const missionId = state.story.activeMissionId;
  if (!missionId) return false;
  return beginStoryMission(state, missionId, {
    immediate: opts?.immediate ?? true,
    viewportWidth: opts?.viewportWidth,
    viewportHeight: opts?.viewportHeight,
  });
}

/**
 * Cleanly triggers an optional objective belonging to the active mission step.
 * Never blocks or mutates canonical campaign progression.
 */
export function triggerOptionalMissionObjective(
  state: ExplorationState,
  objectiveId: string
): boolean {
  if (!state.story.activeMissionId) return false;
  const mission = findStoryMissionById(state.story.activeMissionId);
  const step = mission?.steps[state.story.activeStepIndex];
  if (!mission || !step) return false;
  const eligible = getEligibleOptionalObjectives(step, state.story);
  const opt = eligible.find((o) => o.id === objectiveId);
  if (!opt) return false;
  if (state.story.completedOptionalObjectiveIds.includes(opt.id)) return false;

  if (opt.scene) {
    launchStorySceneInternal(state, {
      scene: opt.scene,
      missionId: mission.id,
      sideMissionId: null,
      phase: 'optional_objective',
      stepId: step.id,
      optionalObjectiveId: opt.id,
      anchorX: opt.x,
      anchorY: opt.y,
    });
    return true;
  }

  state.story.completedOptionalObjectiveIds.push(opt.id);
  if (opt.setsMissionFlags) {
    Object.assign(state.story.missionRuntimeFlags, opt.setsMissionFlags);
  }
  state.story.storyToast = {
    id: `opt_obj_${opt.id}_${state.frameCount}`,
    title: 'Optional Objective Complete',
    subtitle: opt.completionToast ?? opt.label,
    accentColor: opt.accentColor ?? '#38BDF8',
    remainingFrames: 280,
  };
  refreshNearbyTargets(state);
  return true;
}

/**
 * Cleanly triggers an optional encounter belonging to the active mission step.
 * Winning or losing the optional encounter records mission-local results without gating the main step.
 */
export function triggerOptionalMissionEncounter(
  state: ExplorationState,
  encounterId: string
): boolean {
  if (!state.story.activeMissionId) return false;
  const mission = findStoryMissionById(state.story.activeMissionId);
  const step = mission?.steps[state.story.activeStepIndex];
  if (!mission || !step) return false;
  const eligible = getEligibleOptionalEncounters(step, state.story);
  const enc = eligible.find((e) => e.id === encounterId);
  if (!enc) return false;
  if (state.story.completedOptionalEncounterIds.includes(enc.id)) return false;

  launchStorySceneInternal(state, {
    scene: enc.introScene,
    missionId: mission.id,
    sideMissionId: null,
    phase: 'optional_encounter',
    stepId: step.id,
    optionalEncounterId: enc.id,
    anchorX: enc.x,
    anchorY: enc.y,
    pendingSpar: enc.spar ? { ...enc.spar } : null,
  });
  return true;
}

/**
 * Cleanly aborts an active mission run/chase/scene without corrupting StorySaveData
 * or leaking pending branching modifiers/opponents/transient replay/mission-local flags into subsequent runs.
 */
export function abortActiveStoryMission(state: ExplorationState): void {
  state.story.activeMissionId = null;
  state.story.activeStepIndex = 0;
  state.story.activeScene = null;
  state.story.activeChase = null;
  state.story.pendingSpar = null;
  state.story.requestedSparLaunch = null;
  state.story.retryCue = null;
  state.characterContinuity = {};
  clearPendingStoryBranchState(state);
  clearTransientReplayState(state);
  clearMissionRuntimeState(state);
  resetAreaSetPieces(state);
  refreshAreaNpcs(state);
  refreshNearbyTargets(state);
}

export function resetExplorationStoryProgress(state: ExplorationState): void {
  const fresh = resetStoryProgress();
  state.story.activeMissionId = fresh.activeMissionId;
  state.story.activeStepIndex = fresh.activeStepIndex;
  state.story.startedMissionIds = [];
  state.story.completedMissionIds = [];
  state.story.completedSideMissionIds = [];
  state.story.completedActNumbers = [];
  state.story.act1Completed = false;
  state.story.act2Completed = false;
  state.story.act3Completed = false;
  state.story.act4Completed = false;
  state.story.act5Completed = false;
  state.story.storyDifficulty = fresh.storyDifficulty;
  state.story.storyFlags = {};
  state.story.canonicalChoiceHistory = {};
  state.story.totalStorySparsWon = 0;
  state.story.lastCompletedMissionId = null;
  clearTransientReplayState(state);
  clearMissionRuntimeState(state);
  state.story.sandboxUnlockAllMissions = false;
  state.story.retryCue = null;
  state.story.activeScene = null;
  state.story.activeChase = null;
  state.characterContinuity = {};
  clearPendingStoryBranchState(state);
  state.story.pendingSpar = null;
  state.story.requestedSparLaunch = null;
  state.story.journalOpen = false;
  state.worldMapOpen = false;
  state.policeCaseBoardOpen = false;
  state.arcadeHighScoreBoardOpen = false;
  state.activeShopId = null;
  state.clawMachineOpen = false;
  state.keepsakeShelfOpen = false;
  state.discoveredAreaIds = [state.areaId];
  state.activeDestinationLocationId = null;
  state.activeWayfinderTarget = null;
  state.navigationArrivalNotice = null;
  state.story.storyToast = {
    id: `story_reset_${state.frameCount}`,
    title: 'Story Progress Reset',
    subtitle: 'Act I reset to Mission 1 (Field Guide, £ & shortcuts kept).',
    accentColor: '#9333EA',
    remainingFrames: 260,
  };
  // Update 2D.2: Preserve exploration shortcuts (relays & broken barricades),
  // Field Guide stamps, pounds, milestones, discoveries, completed encounters,
  // and worldFlags inside colours_exploration_progress_v1.
  resetAreaSetPieces(state);
  refreshAreaNpcs(state);
  refreshNearbyTargets(state);
}

export function findNearestStoryWaypoint(
  state: ExplorationState
): {
  missionId: StoryMissionId;
  stepId: string;
  isPreMission: boolean;
  x: number;
  y: number;
  promptText: string;
  label: string;
} | null {
  if (
    state.transition ||
    state.fastTravelOpen ||
    state.activeDialogue ||
    state.characterSwitcherOpen ||
    state.activeEncounter?.engaged ||
    state.story.activeScene ||
    state.story.journalOpen ||
    !state.story.activeMissionId
  ) {
    return null;
  }
  if (
    !isStoryMissionUnlocked(
      state.story.activeMissionId,
      state.story.completedMissionIds,
      state.story.sandboxUnlockAllMissions
    )
  ) {
    return null;
  }
  const mission = getStoryMissionById(state.story.activeMissionId);
  const isMissionLead = state.player.avatarId === mission.leadFighterId;
  const missionLeadName = getColouriteById(mission.leadFighterId).name;

  // 1. Check Pre-Mission World Staging clue trigger if mission has not been activated yet
  const staging = resolveAreaStoryWorldStaging(state.areaId, state.story);
  if (staging.phase === 'pre_mission' && staging.preMissionClue) {
    const clue = staging.preMissionClue;
    const dx = Math.abs(state.player.x - clue.x);
    const dy = Math.abs(state.player.y - clue.y);
    if (dx <= clue.range && dy <= 105) {
      return {
        missionId: mission.id,
        stepId: clue.id,
        isPreMission: true,
        x: clue.x,
        y: clue.y,
        promptText: isMissionLead ? clue.promptText : `Switch to ${missionLeadName} & Begin`,
        label: clue.label,
      };
    }
  }

  // 2. Check active mission step switch sequence OR primary mission step waypoint
  const step = mission.steps[state.story.activeStepIndex];
  if (step && step.areaId === state.areaId) {
    const effectiveStepLeadId = getEffectiveStepLeadFighterId(
      mission,
      state.story.activeStepIndex
    );
    const isStepLead = state.player.avatarId === effectiveStepLeadId;
    const stepLeadName = getColouriteById(effectiveStepLeadId).name;
    const isHandoff = Boolean(
      step.switchLeadToFighterId && step.switchLeadToFighterId !== mission.leadFighterId
    );

    if (step.switchSequence && step.switchSequence.nodes.length > 0) {
      syncActiveStepSwitchSequence(state);
      const seq = step.switchSequence;
      const rt = state.story.activeSwitchSequence;
      let nearestNode: (typeof seq.nodes)[number] | null = null;
      let nearestDist = Number.POSITIVE_INFINITY;
      for (const node of seq.nodes) {
        const dx = Math.abs(state.player.x - node.x);
        const dy = Math.abs(state.player.y - node.y);
        const maxDy = node.maxVerticalDelta ?? 105;
        if (dx <= node.range && dy <= maxDy && dx < nearestDist) {
          nearestNode = node;
          nearestDist = dx;
        }
      }
      if (nearestNode) {
        const alreadyActive = Boolean(rt?.completedNodeIds.includes(nearestNode.id));
        const prefix = seq.promptPrefix ?? 'Flip';
        return {
          missionId: mission.id,
          stepId: `sw_node:${nearestNode.id}`,
          isPreMission: false,
          x: nearestNode.x,
          y: nearestNode.y,
          promptText: isStepLead
            ? alreadyActive
              ? `Breaker ${nearestNode.orderIndex} Active`
              : `${prefix} Breaker ${nearestNode.orderIndex}: ${nearestNode.label}`
            : isHandoff
              ? `Switch to ${stepLeadName} & Continue`
              : `Switch to ${stepLeadName} & Begin`,
          label: `#${nearestNode.orderIndex} ${nearestNode.label}`,
        };
      }
      // Incomplete switch sequence must NEVER allow bypassing straight to the step's primary waypoint
    } else {
      const dx = Math.abs(state.player.x - step.x);
      const dy = Math.abs(state.player.y - step.y);
      if (dx <= step.range && dy <= 105) {
        const isRetryStep = state.story.retryCue?.stepId === step.id;
        return {
          missionId: mission.id,
          stepId: step.id,
          isPreMission: false,
          x: step.x,
          y: step.y,
          promptText: isStepLead
            ? isRetryStep
              ? `Retry: ${step.promptText}`
              : step.promptText
            : isHandoff
              ? `Switch to ${stepLeadName} & Continue`
              : `Switch to ${stepLeadName} & Begin`,
          label: step.markerLabel,
        };
      }
    }
  }

  // 3. Check eligible optional objectives & optional encounters on the active step
  if (step) {
    const optionalMarkers = getRenderableOptionalWorldMarkers(
      step,
      state.areaId,
      state.story
    );
    for (const marker of optionalMarkers) {
      const dx = Math.abs(state.player.x - marker.x);
      const dy = Math.abs(state.player.y - marker.y);
      if (dx <= marker.range && dy <= 105) {
        return {
          missionId: mission.id,
          stepId: marker.waypointKey,
          isPreMission: false,
          x: marker.x,
          y: marker.y,
          promptText: marker.promptText,
          label: marker.markerLabel,
        };
      }
    }
  }

  return null;
}

export function findNearestSideRelay(
  state: ExplorationState
): { id: StorySideMissionId; x: number; y: number; promptText: string; title: string } | null {
  if (
    state.transition ||
    state.fastTravelOpen ||
    state.activeDialogue ||
    state.characterSwitcherOpen ||
    state.activeEncounter?.engaged ||
    state.story.activeScene ||
    state.story.journalOpen
  ) {
    return null;
  }
  for (const relay of ALL_STORY_SIDE_MISSIONS) {
    if (relay.areaId !== state.areaId) continue;
    if (state.story.completedSideMissionIds.includes(relay.id)) continue;
    const dx = Math.abs(state.player.x - relay.x);
    const dy = Math.abs(state.player.y - relay.y);
    if (dx <= relay.range && dy <= 100) {
      return {
        id: relay.id,
        x: relay.x,
        y: relay.y,
        promptText: relay.promptText,
        title: relay.title,
      };
    }
  }
  return null;
}

/**
 * Handles activating a physical mission-scoped switch node via the normal E interaction path.
 * Strictly runtime-only; never mutates Free Roam relay persistence or StorySaveData.
 */
export function triggerStorySwitchNode(
  state: ExplorationState,
  nodeId: string
): boolean {
  if (!state.story.activeMissionId) return false;
  const mission = findStoryMissionById(state.story.activeMissionId);
  const step = mission?.steps[state.story.activeStepIndex];
  if (!mission || !step?.switchSequence) return false;

  const effectiveStepLeadId = getEffectiveStepLeadFighterId(
    mission,
    state.story.activeStepIndex
  );
  if (state.player.avatarId !== effectiveStepLeadId) {
    if (
      state.story.startedMissionIds.includes(mission.id) ||
      state.story.activeStepIndex > 0
    ) {
      return handoffStoryStepLead(state);
    }
    return beginStoryMission(state, mission.id);
  }

  syncActiveStepSwitchSequence(state);
  const runtime = state.story.activeSwitchSequence;
  if (!runtime) return false;

  const spec = step.switchSequence;
  const result = attemptSwitchSequenceNode(runtime, spec, nodeId);
  if (result.status === 'unknown_node' || !result.node) {
    return false;
  }

  state.story.activeSwitchSequence = result.nextRuntime;
  state.interactionCount += 1;
  state.lastTriggeredInteractableId = `story_switch_${result.node.id}`;

  if (result.status === 'already_active') {
    state.story.storyToast = {
      id: `sw_dup_${result.node.id}_${state.frameCount}`,
      title: `Breaker ${result.node.orderIndex} Already Engaged`,
      subtitle: result.expectedNextNode
        ? `${result.completedCount}/${result.totalCount} active — proceed to Breaker ${result.expectedNextNode.orderIndex}: ${result.expectedNextNode.label}.`
        : `${result.completedCount}/${result.totalCount} active.`,
      accentColor: '#38BDF8',
      remainingFrames: 200,
    };
    refreshNearbyTargets(state);
    return true;
  }

  if (result.status === 'wrong_order') {
    const firstExpected = result.expectedNextNode;
    state.story.storyToast = {
      id: `sw_err_${result.node.id}_${state.frameCount}`,
      title: `Wrong Sequence · Breakers Reset (0/${result.totalCount})`,
      subtitle: firstExpected
        ? `Out-of-order trip! Start with Breaker ${firstExpected.orderIndex}: ${firstExpected.label}.`
        : 'Out-of-order trip! Breakers reset to 0.',
      accentColor: '#EF4444',
      remainingFrames: 280,
    };
    spawnSetPieceBurst(
      state,
      result.node.x,
      result.node.y - 46,
      '#EF4444',
      8,
      'spark',
      state.player.facing,
      1.05
    );
    refreshNearbyTargets(state);
    return true;
  }

  if (result.status === 'activated') {
    state.story.storyToast = {
      id: `sw_ok_${result.node.id}_${state.frameCount}`,
      title: `Breaker ${result.completedCount}/${result.totalCount} Engaged`,
      subtitle: result.expectedNextNode
        ? `${result.node.label} tripped — next: Breaker ${result.expectedNextNode.orderIndex} (${result.expectedNextNode.label}).`
        : `${result.node.label} tripped.`,
      accentColor: '#22C55E',
      remainingFrames: 240,
    };
    spawnSetPieceBurst(
      state,
      result.node.x,
      result.node.y - 46,
      '#22C55E',
      6,
      'spark',
      state.player.facing,
      0.85
    );
    refreshNearbyTargets(state);
    return true;
  }

  // Completed! Launch the step's scene and clear transient switch runtime cleanly
  if (
    result.status === 'completed' &&
    isSwitchSequenceComplete(result.nextRuntime, spec)
  ) {
    if (!state.story.startedMissionIds.includes(mission.id)) {
      state.story.startedMissionIds.push(mission.id);
      persistExplorationStory(state);
    }
    state.story.activeSwitchSequence = null;
    state.story.retryCue = null;
    state.story.missionFailure = null;
    const resolvedSpar: StorySparSpec | null = step.triggersSpar
      ? {
          ...step.triggersSpar,
          opponentId:
            state.story.pendingStepSparOpponentId ?? step.triggersSpar.opponentId,
          matchModifier:
            state.story.pendingStepSparModifier ??
            step.triggersSpar.matchModifier ??
            'standard',
        }
      : null;
    launchStorySceneInternal(state, {
      scene: step.scene,
      missionId: mission.id,
      sideMissionId: null,
      phase: 'step',
      stepId: step.id,
      anchorX: result.node.x,
      anchorY: result.node.y,
      pendingSpar: resolvedSpar,
    });
    return true;
  }

  return false;
}

export function triggerNearbyStoryObjective(state: ExplorationState): boolean {
  const wp = findNearestStoryWaypoint(state);
  if (wp) {
    if (wp.stepId.startsWith('sw_node:')) {
      return triggerStorySwitchNode(state, wp.stepId.slice('sw_node:'.length));
    }
    if (wp.stepId.startsWith('opt_obj:')) {
      return triggerOptionalMissionObjective(state, wp.stepId.slice('opt_obj:'.length));
    }
    if (wp.stepId.startsWith('opt_enc:')) {
      return triggerOptionalMissionEncounter(state, wp.stepId.slice('opt_enc:'.length));
    }
    const mission = getStoryMissionById(wp.missionId);
    if (wp.isPreMission) {
      const sameLeadAndArea =
        state.player.avatarId === mission.leadFighterId &&
        state.areaId === mission.startAreaId;
      return beginStoryMission(state, mission.id, { immediate: sameLeadAndArea });
    }
    const effectiveStepLeadId = getEffectiveStepLeadFighterId(
      mission,
      state.story.activeStepIndex
    );
    if (state.player.avatarId !== effectiveStepLeadId) {
      if (state.story.startedMissionIds.includes(mission.id) || state.story.activeStepIndex > 0) {
        return handoffStoryStepLead(state);
      }
      return beginStoryMission(state, mission.id);
    }
    const step = mission.steps[state.story.activeStepIndex];
    if (!step) return false;
    // Defensive guard: never allow an incomplete switch sequence step to complete directly
    if (
      step.switchSequence &&
      !isSwitchSequenceComplete(state.story.activeSwitchSequence, step.switchSequence)
    ) {
      return false;
    }
    if (!state.story.startedMissionIds.includes(mission.id)) {
      state.story.startedMissionIds.push(mission.id);
      persistExplorationStory(state);
    }
    state.story.retryCue = null;
    state.story.missionFailure = null;
    state.interactionCount += 1;
    state.lastTriggeredInteractableId = `story_${step.id}`;
    const resolvedSpar: StorySparSpec | null = step.triggersSpar
      ? {
          ...step.triggersSpar,
          opponentId:
            state.story.pendingStepSparOpponentId ?? step.triggersSpar.opponentId,
          matchModifier:
            state.story.pendingStepSparModifier ??
            step.triggersSpar.matchModifier ??
            'standard',
        }
      : null;
    launchStorySceneInternal(state, {
      scene: step.scene,
      missionId: mission.id,
      sideMissionId: null,
      phase: 'step',
      stepId: step.id,
      anchorX: step.x,
      anchorY: step.y,
      pendingSpar: resolvedSpar,
    });
    return true;
  }

  const relay = findNearestSideRelay(state);
  if (relay) {
    const def = getSideMissionById(relay.id);
    state.interactionCount += 1;
    state.lastTriggeredInteractableId = `relay_${def.id}`;
    launchStorySceneInternal(state, {
      scene: def.scene,
      missionId: null,
      sideMissionId: def.id,
      phase: 'side_relay',
      stepId: null,
      anchorX: def.x,
      anchorY: def.y,
    });
    return true;
  }
  return false;
}

function refreshNearbyTargets(state: ExplorationState): void {
  if (
    state.transition ||
    state.fastTravelOpen ||
    state.worldMapOpen ||
    state.policeCaseBoardOpen ||
    state.arcadeHighScoreBoardOpen ||
    state.activeShopId !== null ||
    state.clawMachineOpen ||
    state.keepsakeShelfOpen ||
    state.activeDialogue ||
    state.activeDiscovery ||
    state.characterSwitcherOpen ||
    state.activeEncounter?.engaged ||
    state.story.activeScene ||
    state.story.journalOpen ||
    state.story.activeChase?.status === 'failed'
  ) {
    state.nearbyInteractableId = null;
    state.nearbySetPieceId = null;
    state.nearbyNpcId = null;
    state.nearbyEncounterId = null;
    state.nearbyActivityStartId = null;
    state.nearbyActivityTargetId = null;
    state.nearbyErrandTargetId = null;
    state.nearbyDiscoveryId = null;
    state.nearbyDynamicEventId = null;
    state.story.nearbyStoryWaypointId = null;
    state.story.nearbySideRelayId = null;
    return;
  }

  // During an active 2D chase, only relays & destructible props are interactable so [E] never opens doors/chat
  if (state.story.activeChase?.status === 'active') {
    const nearbySetPiece = findNearestSetPiece(state);
    state.nearbyInteractableId = null;
    state.nearbyNpcId = null;
    state.nearbyEncounterId = null;
    state.nearbyActivityStartId = null;
    state.nearbyActivityTargetId = null;
    state.nearbyErrandTargetId = null;
    state.nearbyDiscoveryId = null;
    state.nearbyDynamicEventId = null;
    state.story.nearbyStoryWaypointId = null;
    state.story.nearbySideRelayId = null;
    state.nearbySetPieceId = nearbySetPiece ? nearbySetPiece.def.id : null;
    return;
  }

  // During an active Timed Exploration Challenge, prioritize active challenge targets & relays cleanly
  if (state.activeActivity?.status === 'active') {
    const nearbyActTarget = findNearestActivityTarget(state);
    const nearbySetPiece = findNearestSetPiece(state);
    state.nearbyInteractableId = null;
    state.nearbyNpcId = null;
    state.nearbyEncounterId = null;
    state.nearbyActivityStartId = null;
    state.nearbyErrandTargetId = null;
    state.nearbyDiscoveryId = null;
    state.story.nearbyStoryWaypointId = null;
    state.story.nearbySideRelayId = null;
    state.nearbyActivityTargetId = nearbyActTarget;
    state.nearbySetPieceId =
      !nearbyActTarget && nearbySetPiece ? nearbySetPiece.def.id : null;
    return;
  }

  const nearbyStoryWp = findNearestStoryWaypoint(state);
  const nearbyRelay = findNearestSideRelay(state);
  const nearbyObj = findNearestInteractable(state);
  const nearbySetPiece = findNearestSetPiece(state);
  const nearbyNpc = findNearestNpc(state);
  const nearbyEnc = findNearestEncounter(state);
  const nearbyActStart = findNearestActivityStart(state);
  const nearbyErrand = findNearestErrandTarget(state);
  const nearbyDiscovery = findNearestDiscovery(state);

  // Story mission waypoints and Turquoise Stabiliser Relays take clear priority when right on top of them
  if (nearbyStoryWp) {
    state.story.nearbyStoryWaypointId = nearbyStoryWp.stepId;
    state.story.nearbySideRelayId = null;
    state.nearbyInteractableId = null;
    state.nearbySetPieceId = null;
    state.nearbyNpcId = null;
    state.nearbyEncounterId = null;
    state.nearbyActivityStartId = null;
    state.nearbyActivityTargetId = null;
    state.nearbyErrandTargetId = null;
    state.nearbyDiscoveryId = null;
    return;
  }
  if (nearbyRelay) {
    state.story.nearbyStoryWaypointId = null;
    state.story.nearbySideRelayId = nearbyRelay.id;
    state.nearbyInteractableId = null;
    state.nearbySetPieceId = null;
    state.nearbyNpcId = null;
    state.nearbyEncounterId = null;
    state.nearbyActivityStartId = null;
    state.nearbyActivityTargetId = null;
    state.nearbyErrandTargetId = null;
    state.nearbyDiscoveryId = null;
    return;
  }

  state.story.nearbyStoryWaypointId = null;
  state.story.nearbySideRelayId = null;
  state.nearbyActivityTargetId = null;

  let bestKind:
    | 'obj'
    | 'setpiece'
    | 'npc'
    | 'enc'
    | 'act_start'
    | 'errand'
    | 'discovery'
    | null = null;
  let bestDist = Number.POSITIVE_INFINITY;

  if (nearbyObj) {
    const d = Math.abs(state.player.x - nearbyObj.x);
    if (d < bestDist) {
      bestDist = d;
      bestKind = 'obj';
    }
  }
  if (nearbySetPiece) {
    const d = Math.abs(state.player.x - nearbySetPiece.def.x);
    if (d < bestDist) {
      bestDist = d;
      bestKind = 'setpiece';
    }
  }
  if (nearbyNpc) {
    const isActiveCompanion = nearbyNpc.lifecycleMode === 'following';
    const isDoorOrTransitNearby = Boolean(
      nearbyObj &&
        (nearbyObj.actionKind === 'transition' ||
          nearbyObj.actionKind === 'fast_travel' ||
          nearbyObj.actionKind === 'bus_travel')
    );
    // Active following companions stay right beside the player, so doorways/transit/world objects
    // must take clear priority over chatting with your companion when standing near them.
    if (!(isActiveCompanion && isDoorOrTransitNearby)) {
      const d = Math.abs(state.player.x - nearbyNpc.x) + (isActiveCompanion ? 160 : 0);
      if (d < bestDist) {
        bestDist = d;
        bestKind = 'npc';
      }
    }
  }
  if (nearbyEnc) {
    const d = Math.abs(state.player.x - nearbyEnc.x);
    if (d < bestDist) {
      bestDist = d;
      bestKind = 'enc';
    }
  }
  if (nearbyActStart) {
    const actDef = getExplorationActivityById(nearbyActStart);
    const d = Math.abs(state.player.x - actDef.startX);
    if (d < bestDist) {
      bestDist = d;
      bestKind = 'act_start';
    }
  }
  if (nearbyErrand) {
    const target = getInteractableAreaErrandTargets(
      state.explorationProgress,
      state.areaId
    ).find((t) => t.id === nearbyErrand);
    if (target) {
      const d = Math.abs(state.player.x - target.x);
      if (d < bestDist) {
        bestDist = d;
        bestKind = 'errand';
      }
    }
  }
  if (nearbyDiscovery) {
    const discDef = getExplorationDiscoveryById(nearbyDiscovery);
    const d = Math.abs(state.player.x - discDef.x);
    if (d < bestDist) {
      bestDist = d;
      bestKind = 'discovery';
    }
  }

  state.nearbyInteractableId = bestKind === 'obj' && nearbyObj ? nearbyObj.id : null;
  state.nearbySetPieceId =
    bestKind === 'setpiece' && nearbySetPiece ? nearbySetPiece.def.id : null;
  state.nearbyNpcId = bestKind === 'npc' && nearbyNpc ? nearbyNpc.id : null;
  state.nearbyEncounterId = bestKind === 'enc' && nearbyEnc ? nearbyEnc.id : null;
  state.nearbyActivityStartId =
    bestKind === 'act_start' && nearbyActStart ? nearbyActStart : null;
  state.nearbyErrandTargetId =
    bestKind === 'errand' && nearbyErrand ? nearbyErrand : null;
  state.nearbyDiscoveryId =
    bestKind === 'discovery' && nearbyDiscovery ? nearbyDiscovery : null;

  // Update 2D.5 Phase 3: Dynamic Neighbourhood Event proximity (strictly lower priority
  // than doors, NPCs, errands, shops, set pieces, activities, discoveries, and story triggers).
  let nearbyEventId: DynamicEventId | null = null;
  if (bestKind === null && !state.activeActivity) {
    const areaEvt = getActiveDynamicEventForArea({
      areaId: state.areaId,
      worldDay: state.worldDay,
      worldMinutes: state.worldMinutes,
      discoveredAreaIds: state.discoveredAreaIds,
      storyBlocking: Boolean(state.story.activeScene || state.story.activeChase),
    });
    if (areaEvt) {
      const evtFloorY = getFloorYAt(state.area, areaEvt.x);
      if (
        Math.abs(state.player.x - areaEvt.x) <= areaEvt.range &&
        Math.abs(state.player.y - evtFloorY) <= 84
      ) {
        nearbyEventId = areaEvt.id;
      }
    }
  }
  state.nearbyDynamicEventId = nearbyEventId;
}

function announceAreaDynamicEventIfNeeded(state: ExplorationState): void {
  if (
    state.story.activeScene ||
    state.story.activeChase ||
    state.activeActivity ||
    state.activeEncounter?.engaged
  ) {
    return;
  }
  const areaEvt = getActiveDynamicEventForArea({
    areaId: state.areaId,
    worldDay: state.worldDay,
    worldMinutes: state.worldMinutes,
    discoveredAreaIds: state.discoveredAreaIds,
    storyBlocking: false,
  });
  if (!areaEvt) return;
  const dayKey = getDynamicEventDayKey(areaEvt.id, state.worldDay);
  if (state.announcedEventDayKeys.includes(dayKey)) return;
  state.announcedEventDayKeys.push(dayKey);
  if (!state.explorationToast) {
    pushExplorationProgressToast(
      state,
      `Happening Nearby · ${areaEvt.title}`,
      areaEvt.entryNotice,
      areaEvt.accentColor
    );
  }
}

export function applyAreaSwap(
  state: ExplorationState,
  targetAreaId: AreaId,
  spawn: AreaSpawnPoint,
  viewportWidth: number,
  viewportHeight: number,
  allowParkedRoaming = false,
  skipDiscovery = false
): void {
  const prevAreaId = state.areaId;
  const prevWasOutdoor = isOutdoorExplorationArea(prevAreaId);
  const prevEffWeather = prevWasOutdoor
    ? resolveExplorationWeather({
        worldDay: state.worldDay,
        worldMinutes: state.worldMinutes,
        areaId: prevAreaId,
        explicitWorldWeather: state.worldWeather,
      }).effectiveWeather
    : 'clear';
  const nextArea = getExplorationArea(targetAreaId);
  const { player } = state;

  state.areaId = nextArea.id;
  state.area = nextArea;
  const nextIsOutdoor = isOutdoorExplorationArea(nextArea.id);
  if (!nextIsOutdoor) {
    state.weatherVisual = createSettledWeatherVisual('clear');
  } else {
    const nextEffWeather = resolveExplorationWeather({
      worldDay: state.worldDay,
      worldMinutes: state.worldMinutes,
      areaId: nextArea.id,
      explicitWorldWeather: state.worldWeather,
    }).effectiveWeather;
    if (!prevWasOutdoor && nextEffWeather !== 'clear') {
      // Stepping outdoors through a doorway: fade active weather in smoothly over 2.5s
      state.weatherVisual = {
        fromWeather: 'clear',
        toWeather: nextEffWeather,
        elapsedFrames: 0,
        durationFrames: WEATHER_CROSSFADE_FRAMES,
        progress: 0,
      };
    } else if (prevEffWeather !== nextEffWeather) {
      state.weatherVisual = {
        fromWeather: prevEffWeather,
        toWeather: nextEffWeather,
        elapsedFrames: 0,
        durationFrames: WEATHER_CROSSFADE_FRAMES,
        progress: 0,
      };
    } else {
      state.weatherVisual = createSettledWeatherVisual(nextEffWeather);
    }
  }
  clearAllActiveAmbientInteractions(state);
  state.npcPhysicalEscalations = {};
  state.player.nudgeAction = undefined;
  resetAreaSetPieces(state);
  state.activeNotice = null;
  state.activeDialogue = null;
  state.activeDiscovery = null;
  state.activeEncounter = null;
  state.nearbyEncounterId = null;
  state.activeActivity = null;
  state.nearbyActivityStartId = null;
  state.nearbyActivityTargetId = null;
  state.nearbyErrandTargetId = null;
  state.nearbyDiscoveryId = null;
  state.nearbyDynamicEventId = null;
  state.encounterCheckTimer = ENCOUNTER_ELIGIBLE_AREAS.has(nextArea.id) ? 36 : 0;
  state.fastTravelOpen = false;
  state.transitMode = null;
  state.characterSwitcherOpen = false;
  state.worldMapOpen = false;
  state.policeCaseBoardOpen = false;
  state.arcadeHighScoreBoardOpen = false;
  state.activeShopId = null;
  state.clawMachineOpen = false;
  state.keepsakeShelfOpen = false;
  if (!skipDiscovery) {
    recordDiscoveredArea(state, nextArea.id, !state.story.sandboxUnlockAllMissions);
  }

  // Automatically recognize destination arrival when entering the marked location or sub-area
  const activeTarget = state.activeWayfinderTarget;
  if (activeTarget) {
    if (activeTarget.kind === 'area' && nextArea.id === activeTarget.areaId) {
      syncPersistedWayfinderTarget(state, null, true);
      state.navigationArrivalNotice = {
        locationId: activeTarget.locationId,
        locationName: nextArea.name,
        remainingFrames: 240,
      };
    } else if (activeTarget.kind === 'location') {
      const arrivedLocId = getMapLocationIdForArea(nextArea.id);
      if (arrivedLocId === activeTarget.locationId) {
        const destDef = WORLD_MAP_LOCATION_BY_ID[arrivedLocId];
        syncPersistedWayfinderTarget(state, null, true);
        state.navigationArrivalNotice = {
          locationId: arrivedLocId,
          locationName: destDef.name,
          remainingFrames: 240,
        };
      }
    }
  } else if (state.activeDestinationLocationId) {
    const arrivedLocId = getMapLocationIdForArea(nextArea.id);
    if (arrivedLocId === state.activeDestinationLocationId) {
      const destDef = WORLD_MAP_LOCATION_BY_ID[arrivedLocId];
      syncPersistedWayfinderTarget(state, null, true);
      state.navigationArrivalNotice = {
        locationId: arrivedLocId,
        locationName: destDef.name,
        remainingFrames: 240,
      };
    }
  }

  const halfW = player.width * 0.5;
  const clampedX = Math.max(
    nextArea.wallThickness + halfW,
    Math.min(nextArea.worldWidth - nextArea.wallThickness - halfW, spawn.x)
  );

  const spawnY = resolveTerrainGroundedY(nextArea, clampedX, spawn.y);

  player.x = clampedX;
  player.y = spawnY;
  player.vx = 0;
  player.vy = 0;
  player.facing = spawn.facing;
  player.grounded = true;
  player.sprinting = false;
  player.moveBlend = 0;
  player.sprintBlend = 0;
  player.coyoteFrames = EXPLORATION_PHYSICS.coyoteFrames;
  player.jumpBufferFrames = 0;
  player.airJumpsRemaining = player.maxAirJumps;
  player.doubleJumpCueFrames = 0;
  player.dropThroughFrames = 0;
  player.walkCycle = 0;
  player.landingSquashFrames = 0;
  player.standingOnId = resolveSpawnStandingSurface(
    nextArea,
    clampedX,
    spawnY,
    player.width,
    queryAreaColliders(
      state,
      clampedX - halfW,
      clampedX + halfW,
      spawnY - 8,
      spawnY + 8,
      utilityQueryScratch
    )
  );
  player.expression.focus = 0;
  player.expression.airborne = 0;
  player.expression.airDir = 0;
  player.expression.landImpact = 0;

  // Carry companions seamlessly across doors/fast-travel & settle offscreen travelers cleanly
  for (const id of ALL_COLOURITE_IDS) {
    const rec = state.characterContinuity[id];
    if (!rec) continue;
    if (id === player.avatarId) {
      delete state.characterContinuity[id];
      continue;
    }

    if (rec.mode === 'following') {
      const followOffset = ((rec.companionSlot ?? 0) + 1) * 64;
      const preferredCompanionX = clampedX - spawn.facing * followOffset;
      const companionX = clampNpcX(nextArea, preferredCompanionX);
      const companionY = getFloorYAt(nextArea, companionX);
      rec.areaId = nextArea.id;
      rec.x = companionX;
      rec.y = companionY;
      rec.facing = spawn.facing;
      rec.targetX = null;
      syncContinuityCharacterLocation(state, id, nextArea.id, companionX, companionY, spawn.facing);
    } else if (rec.mode === 'leaving_area' && rec.areaId === prevAreaId && prevAreaId !== nextArea.id) {
      if (rec.onArrivalMode === 'departed' || !rec.destinationAreaId) {
        rec.mode = 'departed';
        rec.targetX = null;
      } else {
        const destArea = getExplorationArea(rec.destinationAreaId);
        const destX = clampNpcX(destArea, rec.destinationX ?? destArea.spawn.x);
        const destY = getFloorYAt(destArea, destX);
        rec.areaId = rec.destinationAreaId;
        rec.x = destX;
        rec.y = destY;
        rec.facing = rec.destinationFacing ?? 1;
        rec.mode = rec.onArrivalMode ?? 'waiting';
        rec.targetX = null;
        rec.transitFramesRemaining = 0;
        syncContinuityCharacterLocation(state, id, rec.areaId, destX, destY, rec.facing);
      }
    } else if (rec.mode === 'in_transit' && rec.destinationAreaId === nextArea.id) {
      const destX = clampNpcX(nextArea, rec.destinationX ?? nextArea.spawn.x);
      const destY = getFloorYAt(nextArea, destX);
      rec.areaId = nextArea.id;
      rec.x = destX;
      rec.y = destY;
      rec.facing = rec.destinationFacing ?? 1;
      rec.mode = rec.onArrivalMode ?? 'waiting';
      rec.targetX = null;
      rec.transitFramesRemaining = 0;
      syncContinuityCharacterLocation(state, id, nextArea.id, destX, destY, rec.facing);
    } else if (
      rec.mode === 'traveling_to_point' &&
      rec.areaId === prevAreaId &&
      prevAreaId !== nextArea.id &&
      typeof rec.targetX === 'number'
    ) {
      const prevAreaDef = getExplorationArea(prevAreaId);
      const targetY = getFloorYAt(prevAreaDef, rec.targetX);
      rec.x = rec.targetX;
      rec.y = targetY;
      rec.facing = rec.destinationFacing ?? rec.facing;
      rec.mode = rec.onArrivalMode ?? 'waiting';
      rec.targetX = null;
      syncContinuityCharacterLocation(state, id, rec.areaId, rec.x, targetY, rec.facing);
    }
  }

  syncActiveCharacterLocation(state);
  if (
    allowParkedRoaming &&
    prevAreaId !== nextArea.id &&
    !state.story.activeScene &&
    !state.story.activeChase
  ) {
    const protectedCharacterIds = new Set<FighterId>();
    const nextStaging = resolveAreaStoryWorldStaging(nextArea.id, state.story);
    const prevStaging = resolveAreaStoryWorldStaging(prevAreaId, state.story);
    for (const actor of [...nextStaging.stagedActors, ...prevStaging.stagedActors]) {
      if (PLAYABLE_ROAMING_FIGHTER_IDS.includes(actor.id as FighterId)) {
        protectedCharacterIds.add(actor.id as FighterId);
      }
    }
    relocateParkedPlayableCharacters(state, { protectedCharacterIds });
  }
  // Clear non-pinned routine travel records when transitioning areas so the next area reflects the live schedule cleanly
  for (const id of ALL_COLOURITE_IDS) {
    const rec = state.characterContinuity[id];
    if (
      rec &&
      !rec.storyPinned &&
      rec.mode !== 'following' &&
      (rec.mode === 'leaving_area' ||
        rec.mode === 'in_transit' ||
        rec.mode === 'arriving' ||
        rec.mode === 'stationary')
    ) {
      delete state.characterContinuity[id];
    }
  }
  syncWorldClockToSave(state, true);

  state.npcs = spawnNpcsForArea(
    nextArea.id,
    player.avatarId,
    undefined,
    state.characterLocations,
    state.story,
    state.characterContinuity,
    state.story.activeChase?.spec.actorId ?? null,
    getWorldScheduleContext(state)
  );
  updateExplorationCamera(state, viewportWidth, viewportHeight, true);
  refreshNearbyTargets(state);
  announceAreaDynamicEventIfNeeded(state);
}

export function createExplorationState(
  areaId: AreaId = DEFAULT_EXPLORATION_AREA_ID,
  viewportWidth = 1280,
  viewportHeight = 720,
  initialAvatarId: FighterId = 'green',
  options?: { freeRoamOnly?: boolean }
): ExplorationState {
  const area = getExplorationArea(areaId);
  const initialY = resolveTerrainGroundedY(area, area.spawn.x, area.spawn.y);
  const player: ExplorationPlayerState = {
    avatarId: initialAvatarId,
    scale: EXPLORATION_PHYSICS.avatarScale,
    x: area.spawn.x,
    y: initialY,
    vx: 0,
    vy: 0,
    width: EXPLORATION_PHYSICS.playerWidth,
    height: EXPLORATION_PHYSICS.playerHeight,
    facing: area.spawn.facing,
    grounded: true,
    sprinting: false,
    moveBlend: 0,
    sprintBlend: 0,
    coyoteFrames: EXPLORATION_PHYSICS.coyoteFrames,
    jumpBufferFrames: 0,
    airJumpsRemaining: EXPLORATION_PHYSICS.maxAirJumps,
    maxAirJumps: EXPLORATION_PHYSICS.maxAirJumps,
    doubleJumpCueFrames: 0,
    doubleJumpCueX: area.spawn.x,
    doubleJumpCueY: initialY,
    swapCueFrames: 0,
    dropThroughFrames: 0,
    walkCycle: 0,
    landingSquashFrames: 0,
    standingOnId: resolveSpawnStandingSurface(
      area,
      area.spawn.x,
      initialY,
      EXPLORATION_PHYSICS.playerWidth
    ),
    expression: {
      focus: 0,
      airborne: 0,
      airDir: 0,
      landImpact: 0,
    },
  };

  const { visibleWorldWidth } = computeViewportWorldWidth(
    viewportWidth,
    viewportHeight,
    EXPLORATION_PHYSICS.baseZoom
  );
  const initialCamX = clampCameraX(player.x, area.worldWidth, visibleWorldWidth);

  const initialCharacterLocations = createInitialCharacterLocations(
    area.id,
    { ...area.spawn, y: initialY },
    initialAvatarId
  );

  const initialSave = loadStoryProgress();
  const freeRoamMode = Boolean(options?.freeRoamOnly);
  const initialStory = createInitialStoryState(initialSave);
  if (freeRoamMode) {
    initialStory.activeMissionId = null;
    initialStory.activeStepIndex = 0;
  }
  let initialExplorationProgress = loadExplorationProgress();
  let initialDiscoveredAreas = mergeDiscoveredAreaId(
    sanitizeDiscoveredAreaIds(initialSave.discoveredAreaIds),
    area.id
  ).list;
  for (const visitedId of initialExplorationProgress.visitedExplorationAreaIds) {
    initialDiscoveredAreas = mergeDiscoveredAreaId(
      initialDiscoveredAreas,
      visitedId
    ).list;
  }
  const initialActiveDestination = sanitizeActiveDestinationLocationId(
    initialSave.activeDestinationLocationId,
    initialDiscoveredAreas,
    area.id
  );

  for (const discoveredId of initialDiscoveredAreas) {
    const mergedVisit = recordExplorationAreaVisit(
      initialExplorationProgress,
      discoveredId
    );
    if (mergedVisit.changed) {
      initialExplorationProgress = mergedVisit.save;
    }
  }
  const initialPersistedRelayStates = {
    ...initialExplorationProgress.persistedRelayStates,
  };
  const initialPersistedBrokenSetPieces = {
    ...initialExplorationProgress.persistedBrokenSetPieces,
  };
  const initialCompletedEncounterIds = [
    ...initialExplorationProgress.completedEncounterIds,
  ];

  const initialWorldMinutes = normalizeWorldMinutes(
    initialExplorationProgress.worldMinutes ?? DEFAULT_WORLD_MINUTES
  );
  const initialWorldDay = normalizeWorldDay(
    initialExplorationProgress.worldDay ?? DEFAULT_WORLD_DAY
  );
  const initialScheduleBucketKey = getScheduleBucketKey(
    initialWorldMinutes,
    initialWorldDay
  );

  const state: ExplorationState = {
    areaId: area.id,
    area,
    freeRoamMode,
    frameCount: 0,
    player,
    camera: {
      x: initialCamX,
      y: resolveExplorationCameraTargetY(area, player.y, 'explore'),
      zoom: EXPLORATION_PHYSICS.baseZoom,
    },
    characterLocations: initialCharacterLocations,
    characterContinuity: {},
    npcs: spawnNpcsForArea(
      area.id,
      player.avatarId,
      undefined,
      initialCharacterLocations,
      initialStory,
      {},
      null,
      {
        worldMinutes: initialWorldMinutes,
        worldDay: initialWorldDay,
        discoveredAreaIds: initialDiscoveredAreas,
      }
    ),
    nearbyInteractableId: null,
    nearbySetPieceId: null,
    nearbyNpcId: null,
    nearbyEncounterId: null,
    nearbyActivityStartId: null,
    nearbyActivityTargetId: null,
    nearbyErrandTargetId: null,
    nearbyDiscoveryId: null,
    activeDiscovery: null,
    activeActivity: null,
    setPieces: createAreaSetPieces(
      area,
      initialPersistedRelayStates,
      initialPersistedBrokenSetPieces
    ),
    setPieceParticles: [],
    persistedRelayStates: initialPersistedRelayStates,
    persistedBrokenSetPieces: initialPersistedBrokenSetPieces,
    activeNotice: null,
    activeDialogue: null,
    activeEncounter: null,
    encounterRngSeed: 0x517cc1b7,
    encounterCooldownFrames: 0,
    encounterCheckTimer: ENCOUNTER_ELIGIBLE_AREAS.has(area.id) ? 45 : 0,
    lastEncounterId: null,
    completedEncounterIds: initialCompletedEncounterIds,
    interactionCount: 0,
    lastTriggeredInteractableId: null,
    transition: null,
    returnPoint: null,
    fastTravelOpen: false,
    transitMode: null,
    characterSwitcherOpen: false,
    worldMapOpen: false,
    policeCaseBoardOpen: false,
    arcadeHighScoreBoardOpen: false,
    activeShopId: null,
    clawMachineOpen: false,
    keepsakeShelfOpen: false,
    postGameTheaterOpen: false,
    postGameProgress: loadPostGameProgress(isPostGameUnlocked(initialStory)),
    waffleSprint: null,
    discoveredAreaIds: initialDiscoveredAreas,
    activeDestinationLocationId: (() => {
      const savedWf = initialExplorationProgress.activeWayfinderTarget ?? null;
      if (savedWf) {
        const locOk = isWorldMapLocationDiscovered(
          savedWf.locationId,
          initialDiscoveredAreas,
          area.id
        );
        const areaOk =
          savedWf.kind === 'location'
            ? getMapLocationIdForArea(area.id) !== savedWf.locationId
            : savedWf.kind === 'area'
              ? initialDiscoveredAreas.includes(savedWf.areaId) && savedWf.areaId !== area.id
              : initialDiscoveredAreas.includes(savedWf.areaId);
        if (locOk && areaOk) return savedWf.locationId;
      }
      return initialActiveDestination;
    })(),
    activeWayfinderTarget: (() => {
      const savedWf = initialExplorationProgress.activeWayfinderTarget ?? null;
      if (savedWf) {
        const locOk = isWorldMapLocationDiscovered(
          savedWf.locationId,
          initialDiscoveredAreas,
          area.id
        );
        const areaOk =
          savedWf.kind === 'location'
            ? getMapLocationIdForArea(area.id) !== savedWf.locationId
            : savedWf.kind === 'area'
              ? initialDiscoveredAreas.includes(savedWf.areaId) && savedWf.areaId !== area.id
              : initialDiscoveredAreas.includes(savedWf.areaId);
        if (locOk && areaOk) return savedWf;
      }
      return initialActiveDestination
        ? { kind: 'location' as const, locationId: initialActiveDestination }
        : null;
    })(),
    navigationArrivalNotice: null,
    npcDialogueCycleCounts: {},
    explorationProgress: initialExplorationProgress,
    explorationToast: null,
    worldMinutes: initialWorldMinutes,
    worldDay: initialWorldDay,
    worldWeather: isValidArenaWeather(initialExplorationProgress.worldWeather)
      ? initialExplorationProgress.worldWeather
      : null,
    weatherVisual: createSettledWeatherVisual(
      resolveExplorationWeather({
        worldDay: initialWorldDay,
        worldMinutes: initialWorldMinutes,
        areaId: area.id,
        explicitWorldWeather: isValidArenaWeather(initialExplorationProgress.worldWeather)
          ? initialExplorationProgress.worldWeather
          : null,
      }).effectiveWeather
    ),
    worldMinuteFrameAccumulator: 0,
    lastScheduleBucketKey: initialScheduleBucketKey,
    activeAmbientInteractions: [],
    ambientInteractionScanTimer: AMBIENT_INITIAL_AREA_DELAY_FRAMES,
    ambientAreaBreatherFrames: 0,
    ambientRecentScriptIds: [...(initialExplorationProgress.ambientRecentScriptIds ?? [])],
    ambientPairLastWorldMinute: {
      ...(initialExplorationProgress.ambientPairLastWorldMinute ?? {}),
    },
    nearbyDynamicEventId: null,
    announcedEventDayKeys: [],
    npcPhysicalEscalations: {},
    story: initialStory,
  };

  refreshNearbyTargets(state);
  return state;
}

export function resetExplorationPlayer(
  state: ExplorationState,
  viewportWidth = 1280,
  viewportHeight = 720
): void {
  const { area } = state;
  state.transition = null;
  state.fastTravelOpen = false;
  state.transitMode = null;
  applyAreaSwap(state, area.id, area.spawn, viewportWidth, viewportHeight);
}

export function findNearestInteractable(
  state: ExplorationState
): InteractableObject | null {
  if (
    state.transition ||
    state.fastTravelOpen ||
    state.activeDialogue ||
    state.characterSwitcherOpen ||
    state.worldMapOpen ||
    state.policeCaseBoardOpen ||
    state.arcadeHighScoreBoardOpen ||
    state.activeShopId !== null ||
    state.clawMachineOpen ||
    state.keepsakeShelfOpen ||
    state.activeEncounter?.engaged
  ) {
    return null;
  }
  const { player, area } = state;
  let best: InteractableObject | null = null;
  let bestDist = Number.POSITIVE_INFINITY;

  for (const obj of area.interactables) {
    if (!isInteractableUnlocked(state, obj)) continue;
    const dx = Math.abs(player.x - obj.x);
    const effectiveRange = getEffectiveInteractableRange(player.avatarId, obj);
    if (dx > effectiveRange) continue;

    if (obj.maxVerticalDelta !== undefined) {
      const targetY = obj.anchorY ?? getFloorYAt(area, obj.x);
      const dy = Math.abs(player.y - targetY);
      if (dy > obj.maxVerticalDelta) continue;
    }

    if (dx < bestDist) {
      bestDist = dx;
      best = obj;
    }
  }

  return best;
}

export function findNearestNpc(
  state: ExplorationState
): ExplorationNpcRuntime | null {
  if (
    state.transition ||
    state.fastTravelOpen ||
    state.activeDialogue ||
    state.characterSwitcherOpen ||
    state.worldMapOpen ||
    state.policeCaseBoardOpen ||
    state.arcadeHighScoreBoardOpen ||
    state.activeShopId !== null ||
    state.clawMachineOpen ||
    state.keepsakeShelfOpen ||
    state.activeEncounter?.engaged
  ) {
    return null;
  }
  const { player } = state;
  let best: ExplorationNpcRuntime | null = null;
  let bestDist = Number.POSITIVE_INFINITY;

  for (const npc of state.npcs) {
    const def = getColouriteById(npc.id);
    const dx = Math.abs(player.x - npc.x);
    if (dx > def.interactRange) continue;
    const dy = Math.abs(player.y - npc.y);
    if (dy > 88) continue;
    if (dx < bestDist) {
      bestDist = dx;
      best = npc;
    }
  }
  return best;
}

export function findNearestEncounter(
  state: ExplorationState
): { id: RandomEncounterId; x: number; y: number } | null {
  if (
    state.transition ||
    state.fastTravelOpen ||
    state.activeDialogue ||
    state.characterSwitcherOpen ||
    state.worldMapOpen ||
    state.policeCaseBoardOpen ||
    state.arcadeHighScoreBoardOpen ||
    state.activeShopId !== null ||
    state.clawMachineOpen ||
    state.keepsakeShelfOpen
  ) {
    return null;
  }
  const enc = state.activeEncounter;
  if (!enc || enc.engaged || enc.resolved || enc.areaId !== state.areaId) {
    return null;
  }
  const def = getRandomEncounterById(enc.id);
  const dx = Math.abs(state.player.x - enc.x);
  const dy = Math.abs(state.player.y - enc.y);
  if (dx <= def.interactRange && dy <= 95) {
    return { id: enc.id, x: enc.x, y: enc.y };
  }
  return null;
}

function buildEncounterPresenceContext(state: ExplorationState) {
  return {
    activeAvatarId: state.player.avatarId,
    presentNpcIds: new Set(state.npcs.map((n) => n.id)),
    characterContinuity: state.characterContinuity,
  };
}

export function trySpawnAreaEncounter(
  state: ExplorationState,
  forceSpawn = false
): boolean {
  if (
    state.activeEncounter ||
    state.activeActivity?.status === 'active' ||
    state.transition ||
    state.activeDialogue ||
    state.fastTravelOpen ||
    state.characterSwitcherOpen ||
    state.worldMapOpen ||
    state.policeCaseBoardOpen ||
    state.arcadeHighScoreBoardOpen ||
    state.activeShopId !== null ||
    state.clawMachineOpen ||
    state.keepsakeShelfOpen ||
    state.story.journalOpen ||
    isAreaProtectedByStory(
      state.areaId,
      state.story.activeMissionId,
      state.story.activeStepIndex,
      state.story.activeScene !== null
    )
  ) {
    return false;
  }
  if (!forceSpawn && state.encounterCooldownFrames > 0) {
    return false;
  }
  const { nextSeed, encounter, resolvedActorNpcId } = pickEncounterForArea(
    state.areaId,
    state.encounterRngSeed,
    state.lastEncounterId,
    state.completedEncounterIds,
    forceSpawn,
    buildEncounterPresenceContext(state)
  );
  state.encounterRngSeed = nextSeed;
  if (!encounter) {
    return false;
  }
  state.activeEncounter = createActiveWorldEncounter(
    encounter,
    state.frameCount,
    resolvedActorNpcId
  );
  state.lastEncounterId = encounter.id;
  refreshNearbyTargets(state);
  return true;
}

export function spawnSpecificEncounter(
  state: ExplorationState,
  encounterId: RandomEncounterId
): boolean {
  const def = getRandomEncounterById(encounterId);
  if (!def || def.areaId !== state.areaId) {
    return false;
  }
  const presence = checkEncounterPhysicalPresence(
    def,
    buildEncounterPresenceContext(state)
  );
  if (!presence.eligible) {
    return false;
  }
  state.activeEncounter = createActiveWorldEncounter(
    def,
    state.frameCount,
    presence.resolvedActorNpcId
  );
  state.lastEncounterId = def.id;
  state.encounterCooldownFrames = 0;
  refreshNearbyTargets(state);
  return true;
}

export function clearActiveEncounter(
  state: ExplorationState,
  cooldownFrames = 0
): void {
  state.activeEncounter = null;
  state.nearbyEncounterId = null;
  if (cooldownFrames > 0) {
    state.encounterCooldownFrames = Math.max(
      state.encounterCooldownFrames,
      cooldownFrames
    );
  }
  refreshNearbyTargets(state);
}

export function engageActiveEncounter(state: ExplorationState): boolean {
  const enc = state.activeEncounter;
  if (!enc || enc.engaged || enc.resolved || enc.areaId !== state.areaId) {
    return false;
  }
  enc.engaged = true;
  enc.alertFrames = 0;
  state.activeNotice = null;
  state.activeDialogue = null;
  state.characterSwitcherOpen = false;
  state.worldMapOpen = false;
  state.policeCaseBoardOpen = false;
  state.arcadeHighScoreBoardOpen = false;
  state.activeShopId = null;
  state.clawMachineOpen = false;
  state.keepsakeShelfOpen = false;
  state.fastTravelOpen = false;
  state.nearbyInteractableId = null;
  state.nearbyNpcId = null;
  state.nearbyEncounterId = null;
  state.player.facing = enc.x >= state.player.x ? 1 : -1;
  state.player.vx = 0;
  state.player.sprinting = false;
  state.interactionCount += 1;
  state.lastTriggeredInteractableId = `encounter_${enc.id}`;
  return true;
}

export function selectEncounterChoice(
  state: ExplorationState,
  choiceId: string
): {
  kind: 'advanced' | 'resolved' | 'spar' | 'none';
  opponentId?: FighterId;
  arenaTheme?: ArenaTheme;
} {
  const enc = state.activeEncounter;
  if (!enc || !enc.engaged || enc.resolved) {
    return { kind: 'none' };
  }
  const def = getRandomEncounterById(enc.id);
  const choice = findEncounterChoiceById(
    def,
    enc.currentStageId,
    choiceId,
    state.player.avatarId
  );
  if (!choice) {
    return { kind: 'none' };
  }

  // Multi-stage encounter progression: advance to next conversational beat without resolving yet
  if (choice.nextStageId && def.stages?.[choice.nextStageId]) {
    if (choice.requiresBrazenBluff) {
      enc.usedBrazenBluff = true;
    }
    enc.currentStageId = choice.nextStageId;
    enc.stageIndex += 1;
    return { kind: 'advanced' };
  }

  const wasAlreadyCompleted =
    state.explorationProgress.completedEncounterIds.includes(enc.id);

  if (!state.completedEncounterIds.includes(enc.id)) {
    state.completedEncounterIds.push(enc.id);
  }

  let nextSave = state.explorationProgress;
  let saveChanged = false;
  let poundsAdded = 0;
  const newlyEarnedStamps: FieldGuideStampId[] = [];
  const newlyEarnedMilestones: MoneyMilestoneId[] = [];

  const encProgressUpdate = recordCompletedExplorationEncounter(nextSave, enc.id);
  if (encProgressUpdate.changed) {
    nextSave = encProgressUpdate.save;
    saveChanged = true;
    newlyEarnedStamps.push(...encProgressUpdate.newlyEarnedStamps);
    newlyEarnedMilestones.push(...encProgressUpdate.newlyEarnedMilestones);
  }

  if (choice.worldFlag) {
    const flagUpdate = recordExplorationWorldFlag(nextSave, choice.worldFlag, true);
    if (flagUpdate.changed) {
      nextSave = flagUpdate.save;
      saveChanged = true;
    }
  }

  // Award narrative £5–£15 reward strictly on first-time encounter resolution (prevents infinite farming)
  if (!wasAlreadyCompleted && choice.rewardPounds && choice.rewardPounds > 0) {
    const moneyUpdate = awardExplorationPounds(nextSave, choice.rewardPounds);
    if (moneyUpdate.changed) {
      nextSave = moneyUpdate.save;
      saveChanged = true;
      poundsAdded += moneyUpdate.poundsAdded;
      newlyEarnedStamps.push(...moneyUpdate.newlyEarnedStamps);
      newlyEarnedMilestones.push(...moneyUpdate.newlyEarnedMilestones);
    }
  }

  if (saveChanged) {
    state.explorationProgress = nextSave;
    persistExplorationProgress(state);
    if (
      newlyEarnedMilestones.length > 0 ||
      newlyEarnedStamps.length > 0 ||
      poundsAdded > 0
    ) {
      notifyDerivedRewards(
        state,
        newlyEarnedStamps,
        newlyEarnedMilestones,
        poundsAdded
      );
    }
  }

  if (choice.triggersSpar) {
    const spar = resolveEncounterSparConfig(def, state.player.avatarId);
    state.activeEncounter = null;
    state.nearbyEncounterId = null;
    state.encounterCooldownFrames = ENCOUNTER_CONSTANTS.postResolveCooldownFrames;
    refreshNearbyTargets(state);
    if (spar) {
      return {
        kind: 'spar',
        opponentId: spar.opponentId,
        arenaTheme: spar.arenaTheme,
      };
    }
    return { kind: 'none' };
  }

  const outcome = resolveEncounterChoiceOutcome(
    def,
    choiceId,
    state.player.avatarId,
    enc.currentStageId,
    {
      poundsAwarded: poundsAdded,
      alreadyRewarded: wasAlreadyCompleted,
      usedBrazenBluff: Boolean(enc.usedBrazenBluff || choice.requiresBrazenBluff),
    }
  );
  if (!outcome) {
    return { kind: 'none' };
  }
  enc.resolved = true;
  enc.resolvedOutcome = outcome;
  return { kind: 'resolved' };
}

export function closeActiveEncounterModal(state: ExplorationState): void {
  const enc = state.activeEncounter;
  if (!enc || !enc.engaged) return;
  if (enc.resolved) {
    state.activeEncounter = null;
    state.nearbyEncounterId = null;
    state.encounterCooldownFrames = ENCOUNTER_CONSTANTS.postResolveCooldownFrames;
  } else {
    enc.engaged = false;
  }
  refreshNearbyTargets(state);
}

export function openNpcDialogue(
  state: ExplorationState,
  npcId: ColouriteNpcId
): boolean {
  const npc = state.npcs.find((n) => n.id === npcId);
  if (!npc) return false;
  // Player pressing [E] always takes clean priority over ambient chats & slapstick reactions
  cancelAmbientInteractionsForNpc(state, npcId, true);
  if (npc.physicalReaction) {
    npc.mood = npc.physicalReaction.previousMood;
    npc.physicalReaction = null;
  }
  const def = getColouriteById(npcId);
  const errandStatus = getErrandStatusForNpc(
    state.explorationProgress,
    npcId,
    state.areaId
  );
  const cycleKey = `${state.areaId}:${npcId}:${state.player.avatarId}`;
  const variantIndex = state.npcDialogueCycleCounts[cycleKey] ?? 0;
  state.npcDialogueCycleCounts[cycleKey] = variantIndex + 1;

  // Post-Game Living Town: post-M30 NPC reactions referencing the finale (when no errand is pending)
  const postGameLines =
    !errandStatus && isPostGameUnlocked(state.story)
      ? resolvePostGameNpcDialogue({
          npcId,
          avatarId: state.player.avatarId,
          areaId: state.areaId,
          variantIndex,
          postGameSave: state.postGameProgress,
        })
      : null;

  // Update 2D.5 Phase 4: Check earned persistent memories when no errand or post-game line is active
  const memoryDialogue = !errandStatus && !postGameLines
    ? resolveNpcMemoryDialogue({
        npcId,
        avatarId: state.player.avatarId,
        areaId: state.areaId,
        save: state.explorationProgress,
        variantIndex,
      })
    : null;

  const activeWeather = resolveExplorationWeather({
    worldDay: state.worldDay,
    worldMinutes: state.worldMinutes,
    areaId: state.areaId,
    explicitWorldWeather: state.worldWeather,
  }).effectiveWeather;

  const lines = errandStatus
    ? getErrandDialogueLines(
        errandStatus.errand,
        errandStatus.kind,
        state.player.avatarId
      )
    : postGameLines
      ? postGameLines
      : memoryDialogue
        ? memoryDialogue.lines
        : resolveNpcDialogueLines(
            npcId,
            state.player.avatarId,
            state.areaId,
            variantIndex,
            activeWeather
          );

  const memRec = recordNpcConversationMemory(state.explorationProgress, {
    npcId,
    areaId: state.areaId,
    avatarId: state.player.avatarId,
    worldDay: state.worldDay,
    mentionedMemoryId: memoryDialogue?.memoryId ?? null,
  });
  if (memRec.changed) {
    state.explorationProgress = memRec.save;
    persistExplorationProgress(state);
  }

  // Turn NPC and player naturally toward one another
  npc.facing = state.player.x < npc.x ? -1 : 1;
  npc.vx = 0;
  state.player.facing = npc.x >= state.player.x ? 1 : -1;
  state.player.vx = 0;
  state.player.sprinting = false;

  const playableFighterId = def.playableFighterId ?? null;
  const isDifferentPlayable =
    playableFighterId !== null && playableFighterId !== state.player.avatarId;

  state.activeNotice = null;
  state.nearbyInteractableId = null;
  state.nearbyNpcId = null;
  state.characterSwitcherOpen = false;
  state.worldMapOpen = false;
  state.policeCaseBoardOpen = false;
  state.arcadeHighScoreBoardOpen = false;
  state.activeShopId = null;
  state.clawMachineOpen = false;
  state.keepsakeShelfOpen = false;
  const giftOptions = getAvailableGiftOptionsForNpc(
    npcId,
    state.explorationProgress.snackInventory,
    state.explorationProgress.giftedNpcSnacks
  );
  state.activeDialogue = {
    npcId,
    npcName: def.name,
    npcRole: def.role,
    npcColor: def.color,
    lines,
    lineIndex: 0,
    playableFighterId,
    canSwap: isDifferentPlayable,
    canSpar: isDifferentPlayable,
    errandAction: errandStatus
      ? {
          errandId: errandStatus.errand.id,
          kind: errandStatus.kind,
          title: errandStatus.errand.title,
          rewardPounds: errandStatus.errand.rewardPounds,
          accentColor: errandStatus.errand.accentColor,
        }
      : undefined,
    giftOptions: giftOptions.length > 0 ? giftOptions : undefined,
    memoryContext: memoryDialogue
      ? {
          memoryId: memoryDialogue.memoryId,
          label: memoryDialogue.label,
          familiarity: memoryDialogue.familiarity,
        }
      : undefined,
  };
  const firstLine = lines[0];
  if (firstLine && firstLine.speakerId === npc.id) {
    npc.mood = firstLine.mood;
  }
  state.interactionCount += 1;
  state.lastTriggeredInteractableId = `npc_${npcId}`;
  return true;
}

/**
 * Update 2D.5 Phase 4: Records the outcome of a Free Roam quick spar in
 * ExplorationSaveData so playable Colourites remember the match next chat.
 */
export function recordExplorationQuickSparResult(
  state: ExplorationState,
  opponentId: FighterId,
  outcome: 'win' | 'loss'
): boolean {
  const res = recordNpcSparMemory(state.explorationProgress, {
    opponentId,
    outcome,
    worldDay: state.worldDay,
  });
  if (!res.changed) return false;
  state.explorationProgress = res.save;
  persistExplorationProgress(state);
  return true;
}

export function advanceActiveDialogue(state: ExplorationState): boolean {
  const dlg = state.activeDialogue;
  if (!dlg) return false;
  if (dlg.lineIndex + 1 < dlg.lines.length) {
    dlg.lineIndex += 1;
    const activeLine = dlg.lines[dlg.lineIndex];
    const npc = state.npcs.find((n) => n.id === dlg.npcId);
    if (npc && activeLine && activeLine.speakerId === npc.id) {
      npc.mood = activeLine.mood;
    }
    return true;
  }
  const pendingErrand = dlg.errandAction;
  closeActiveDialogue(state);
  if (pendingErrand && pendingErrand.kind !== 'reminder') {
    commitDialogueErrandAction(state, pendingErrand);
  }
  return false;
}

export function closeActiveDialogue(state: ExplorationState): void {
  if (!state.activeDialogue) return;
  const talkingNpc = state.npcs.find((n) => n.id === state.activeDialogue?.npcId);
  if (talkingNpc) {
    const staging = resolveAreaStoryWorldStaging(state.areaId, state.story);
    const stagedMatch = staging.stagedActors.find((a) => a.id === talkingNpc.id);
    talkingNpc.mood =
      stagedMatch?.mood ??
      staging.aftermathMoodOverrides[talkingNpc.id] ??
      getColouriteById(talkingNpc.id).defaultMood;
  }
  state.activeDialogue = null;
  refreshNearbyTargets(state);
}

export function openCharacterSwitcher(state: ExplorationState): boolean {
  if (
    state.transition ||
    state.fastTravelOpen ||
    state.activeEncounter?.engaged ||
    state.story.activeScene ||
    state.story.journalOpen
  ) {
    return false;
  }
  state.activeDialogue = null;
  state.activeNotice = null;
  state.activeDiscovery = null;
  state.worldMapOpen = false;
  state.policeCaseBoardOpen = false;
  state.arcadeHighScoreBoardOpen = false;
  state.activeShopId = null;
  state.clawMachineOpen = false;
  state.keepsakeShelfOpen = false;
  state.characterSwitcherOpen = true;
  state.player.vx = 0;
  state.player.sprinting = false;
  refreshNearbyTargets(state);
  return true;
}

export function closeCharacterSwitcher(state: ExplorationState): void {
  if (!state.characterSwitcherOpen) return;
  state.characterSwitcherOpen = false;
  refreshNearbyTargets(state);
}

export function switchExplorationAvatar(
  state: ExplorationState,
  nextAvatarId: FighterId
): boolean {
  if (state.transition) return false;
  if (state.transition !== null || state.player.avatarId === nextAvatarId) {
    state.characterSwitcherOpen = false;
    state.activeDialogue = null;
    refreshNearbyTargets(state);
    return false;
  }

  // 1. Persist the outgoing character's exact current world position
  syncActiveCharacterLocation(state);

  // 2. If the target playable Colourite is currently standing/pacing as a live NPC in this area,
  // capture their live coordinates so we seamlessly take over their exact spot!
  const liveTargetNpc = state.npcs.find((n) => n.id === nextAvatarId);
  if (liveTargetNpc) {
    state.characterLocations[nextAvatarId] = {
      areaId: state.areaId,
      x: liveTargetNpc.x,
      y: liveTargetNpc.y,
      facing: liveTargetNpc.facing,
    };
  }

  const targetLoc = state.characterLocations[nextAvatarId];
  const targetOpt = getPlayableColouriteOption(nextAvatarId);
  const locationLabel = resolveSavedLocationLabel(targetLoc);

  state.activeDialogue = null;
  state.activeNotice = null;
  // Cleanly clear any transient encounter from the old area and allow a fresh roll after switching
  state.activeEncounter = null;
  state.nearbyEncounterId = null;
  state.encounterCooldownFrames = Math.min(
    state.encounterCooldownFrames,
    ENCOUNTER_CONSTANTS.postSwitchCooldownFrames
  );
  state.characterSwitcherOpen = false;
  state.worldMapOpen = false;
  state.policeCaseBoardOpen = false;
  state.arcadeHighScoreBoardOpen = false;
  state.activeShopId = null;
  state.clawMachineOpen = false;
  state.keepsakeShelfOpen = false;
  state.fastTravelOpen = false;
  state.transitMode = null;
  state.nearbyInteractableId = null;
  state.nearbyNpcId = null;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.sprinting = false;

  // 3. GTA V-style snappy camera/fade transition directly to the target Colourite's live world location
  state.transition = {
    phase: 'fade_out',
    frame: 0,
    durationFrames: 10,
    targetAreaId: targetLoc.areaId,
    targetSpawn: {
      x: targetLoc.x,
      y: targetLoc.y,
      facing: targetLoc.facing,
    },
    pendingReturnPoint: null,
    clearReturnPoint: true,
    targetAvatarId: nextAvatarId,
    bannerText: `Switching to ${targetOpt.name} — ${locationLabel}...`,
    bannerColor: targetOpt.color,
  };
  return true;
}

export function triggerActiveInteraction(state: ExplorationState): boolean {
  if (
    state.transition ||
    state.fastTravelOpen ||
    state.characterSwitcherOpen ||
    state.worldMapOpen ||
    state.policeCaseBoardOpen ||
    state.arcadeHighScoreBoardOpen ||
    state.activeShopId !== null ||
    state.clawMachineOpen ||
    state.keepsakeShelfOpen ||
    state.story.journalOpen
  ) {
    return false;
  }
  if (state.story.activeScene) {
    advanceStorySceneBeat(state);
    return true;
  }
  if (state.story.activeChase?.status === 'failed') {
    return retryActiveChase(state);
  }
  if (state.activeEncounter?.engaged) {
    if (state.activeEncounter.resolved) {
      closeActiveEncounterModal(state);
      return true;
    }
    return false;
  }
  if (state.activeDiscovery) {
    closeActiveDiscoveryModal(state);
    return true;
  }
  if (state.activeDialogue) {
    advanceActiveDialogue(state);
    return true;
  }

  refreshNearbyTargets(state);

  if (state.nearbyActivityTargetId) {
    return triggerActivityTargetInteraction(state, state.nearbyActivityTargetId);
  }

  if (state.story.nearbyStoryWaypointId || state.story.nearbySideRelayId) {
    return triggerNearbyStoryObjective(state);
  }

  if (state.nearbyEncounterId) {
    return engageActiveEncounter(state);
  }

  if (state.nearbyErrandTargetId) {
    return triggerErrandTarget(state, state.nearbyErrandTargetId);
  }

  if (state.nearbyActivityStartId) {
    return startExplorationActivity(state, state.nearbyActivityStartId);
  }

  if (state.nearbyDiscoveryId) {
    return inspectExplorationDiscovery(state, state.nearbyDiscoveryId);
  }

  if (state.nearbyNpcId) {
    return openNpcDialogue(state, state.nearbyNpcId);
  }

  if (state.nearbySetPieceId) {
    return triggerSetPieceInteraction(state, state.nearbySetPieceId);
  }

  const target = findNearestInteractable(state);
  if (!target || !isInteractableUnlocked(state, target)) {
    if (state.nearbyDynamicEventId) {
      return triggerDynamicEventInteraction(state, state.nearbyDynamicEventId);
    }
    return false;
  }

  state.interactionCount += 1;
  state.lastTriggeredInteractableId = target.id;

  if (target.actionKind === 'police_board') {
    return openPoliceCaseBoard(state);
  }

  if (target.actionKind === 'arcade_high_scores') {
    return openArcadeHighScoreBoard(state);
  }

  if (target.actionKind === 'shop' && target.shopId) {
    return openExplorationShop(state, target.shopId);
  }

  if (target.actionKind === 'claw_machine') {
    return openClawMachine(state);
  }

  if (target.actionKind === 'keepsake_shelf') {
    return openKeepsakeShelf(state);
  }

  if (target.actionKind === 'quiet_moment' && target.quietMomentId) {
    return openQuietMoment(state, target.quietMomentId);
  }

  if (target.actionKind === 'rest_spot') {
    return passTimeToNextPeriod(state);
  }

  if (target.actionKind === 'fast_travel' || target.actionKind === 'bus_travel') {
    state.activeNotice = null;
    state.nearbyInteractableId = null;
    state.nearbyNpcId = null;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.sprinting = false;
    state.fastTravelOpen = true;
    state.transitMode = target.actionKind === 'bus_travel' ? 'bus' : 'car';
    return true;
  }

  if (target.actionKind === 'transition') {
    const useStoredReturn = Boolean(target.useReturnPoint && state.returnPoint);
    const destAreaId = useStoredReturn
      ? state.returnPoint!.areaId
      : target.targetAreaId;
    const destSpawn: AreaSpawnPoint | undefined = useStoredReturn
      ? {
          x: state.returnPoint!.x,
          y: state.returnPoint!.y,
          facing: state.returnPoint!.facing,
        }
      : target.targetSpawn;

    if (destAreaId && destSpawn) {
      const returnX = target.returnSpawn?.x ?? target.x;
      const pendingReturnPoint = target.recordReturnPoint
        ? {
            areaId: state.areaId,
            x: returnX,
            y: target.returnSpawn?.y ?? (target.anchorY ?? getFloorYAt(state.area, returnX)),
            facing: target.returnSpawn?.facing ?? state.player.facing,
          }
        : null;

      state.activeNotice = null;
      state.nearbyInteractableId = null;
      state.nearbyNpcId = null;
      state.player.vx = 0;
      state.player.vy = 0;
      state.player.sprinting = false;
      state.transition = {
        phase: 'fade_out',
        frame: 0,
        durationFrames: EXPLORATION_PHYSICS.transitionHalfFrames,
        targetAreaId: destAreaId,
        targetSpawn: destSpawn,
        pendingReturnPoint,
        clearReturnPoint: useStoredReturn,
      };
      return true;
    }
  }

  state.activeNotice = {
    id: `${target.id}_${state.interactionCount}`,
    interactableId: target.id,
    title: target.noticeTitle,
    body: target.noticeBody,
    remainingFrames: EXPLORATION_PHYSICS.noticeDurationFrames,
    maxFrames: EXPLORATION_PHYSICS.noticeDurationFrames,
  };
  return true;
}

export function closeFastTravel(state: ExplorationState): void {
  if (!state.fastTravelOpen && state.transitMode === null) return;
  state.fastTravelOpen = false;
  state.transitMode = null;
  refreshNearbyTargets(state);
}

export function triggerDynamicEventInteraction(
  state: ExplorationState,
  eventId: DynamicEventId
): boolean {
  const evt = DYNAMIC_EVENT_BY_ID[eventId];
  if (!evt || evt.areaId !== state.areaId) return false;
  const active = getActiveDynamicEventForArea({
    areaId: state.areaId,
    worldDay: state.worldDay,
    worldMinutes: state.worldMinutes,
    discoveredAreaIds: state.discoveredAreaIds,
    storyBlocking: Boolean(state.story.activeScene || state.story.activeChase),
  });
  if (!active || active.id !== eventId) return false;

  // Release any ambient chat involving the event host so the vignette runs cleanly
  cancelAmbientInteractionsForNpc(state, evt.hostNpcId, true);

  const res = recordDynamicEventParticipation(
    state.explorationProgress,
    evt.id,
    state.worldDay
  );
  if (res.changed) {
    state.explorationProgress = res.save;
    persistExplorationProgress(state);
    if (res.poundsAwarded > 0) {
      pushExplorationProgressToast(
        state,
        `+${formatPounds(res.poundsAwarded)} · ${evt.title}`,
        evt.dailyRewardNote ?? 'Community token earned.',
        evt.accentColor
      );
    }
  }

  state.activeNotice = null;
  state.nearbyInteractableId = null;
  state.nearbyNpcId = null;
  state.nearbyDynamicEventId = null;
  state.characterSwitcherOpen = false;
  state.worldMapOpen = false;
  state.policeCaseBoardOpen = false;
  state.arcadeHighScoreBoardOpen = false;
  state.activeShopId = null;
  state.clawMachineOpen = false;
  state.keepsakeShelfOpen = false;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.sprinting = false;
  state.interactionCount += 1;
  state.lastTriggeredInteractableId = `dynamic_event_${evt.id}`;

  const activeEventWeather = resolveExplorationWeather({
    worldDay: state.worldDay,
    worldMinutes: state.worldMinutes,
    areaId: state.areaId,
    explicitWorldWeather: state.worldWeather,
  }).effectiveWeather;

  state.activeDialogue = buildDynamicEventDialogue(
    evt,
    state.player.avatarId,
    res.poundsAwarded,
    activeEventWeather
  );
  return true;
}

export function triggerTransitByStopId(
  state: ExplorationState,
  mode: TransitMode,
  stopId: string
): boolean {
  if (state.transition) return false;
  const list = getTransitDestinations(mode);
  const dest = list.find((d) => d.id === stopId);
  if (!dest || isCurrentTransitStop(state.areaId, state.player.x, dest)) {
    return false;
  }

  state.fastTravelOpen = false;
  state.transitMode = null;
  state.worldMapOpen = false;
  state.policeCaseBoardOpen = false;
  state.arcadeHighScoreBoardOpen = false;
  state.activeShopId = null;
  state.clawMachineOpen = false;
  state.keepsakeShelfOpen = false;
  state.activeNotice = null;
  state.nearbyInteractableId = null;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.sprinting = false;
  state.transition = {
    phase: 'fade_out',
    frame: 0,
    durationFrames: EXPLORATION_PHYSICS.transitionHalfFrames,
    targetAreaId: dest.areaId,
    targetSpawn: { ...dest.spawn },
    pendingReturnPoint: null,
    clearReturnPoint: true,
  };
  return true;
}

export function triggerFastTravel(
  state: ExplorationState,
  targetAreaId: AreaId
): boolean {
  if (state.transition) return false;
  const dest = FAST_TRAVEL_DESTINATIONS.find((d) => d.areaId === targetAreaId);
  if (!dest || dest.areaId === state.areaId) {
    return false;
  }
  return triggerTransitByStopId(state, 'car', dest.id);
}

export function updateExplorationCamera(
  state: ExplorationState,
  viewportWidth: number,
  viewportHeight: number,
  snap = false
): void {
  const activeScene = state.story.activeScene;
  const targetZoom = activeScene
    ? activeScene.targetCameraZoom ?? activeScene.scene.cameraZoom ?? 1.22
    : EXPLORATION_PHYSICS.baseZoom;
  const sceneZoomLerp = activeScene ? activeScene.cameraPanSpeed : 0.1;

  if (snap) {
    state.camera.zoom = targetZoom;
    state.story.cameraZoom = targetZoom;
    state.story.letterboxAlpha = activeScene ? 1 : 0;
  } else {
    state.camera.zoom += (targetZoom - state.camera.zoom) * sceneZoomLerp;
    state.story.cameraZoom = state.camera.zoom;
    const targetLetterbox = activeScene ? 1 : 0;
    state.story.letterboxAlpha += (targetLetterbox - state.story.letterboxAlpha) * 0.14;
    if (state.story.letterboxAlpha < 0.005) state.story.letterboxAlpha = 0;
    if (state.story.letterboxAlpha > 0.995) state.story.letterboxAlpha = 1;
  }

  const { visibleWorldWidth } = computeViewportWorldWidth(
    viewportWidth,
    viewportHeight,
    state.camera.zoom
  );

  let desiredX: number;
  let targetY: number;

  if (activeScene && activeScene.actors.length > 0) {
    const framingActors = activeScene.actors.filter((a) => a.visible && !a.exiting);
    const pool = framingActors.length > 0 ? framingActors : activeScene.actors;
    const sumX = pool.reduce((acc, a) => acc + a.x, 0);
    const midX = sumX / pool.length;
    const explicitFocus = activeScene.cameraFocusId
      ? pool.find((a) => a.id === activeScene.cameraFocusId)
      : undefined;
    const impactActor = pool.find((a) => a.knockbackActive || a.slamPending);
    const speaker = explicitFocus ?? impactActor ?? pool.find((a) => a.isSpeaking);
    // Smoothly track explicit focus, active knockback/slams, or speaker + beat pan offset
    const focusWeight = explicitFocus ? 0.58 : impactActor ? 0.48 : 0.38;
    const focusX =
      (speaker ? midX * (1 - focusWeight) + speaker.x * focusWeight : midX) +
      activeScene.cameraPanOffsetX;
    desiredX = clampCameraX(focusX, state.area.worldWidth, visibleWorldWidth);
    targetY = resolveExplorationCameraTargetY(state.area, activeScene.anchorY, 'scene');
  } else if (state.story.activeChase?.status === 'active') {
    const chase = state.story.activeChase;
    const { spec, actor } = chase;
    const speedRatio = Math.min(
      1,
      Math.abs(state.player.vx) / EXPLORATION_PHYSICS.maxSprintSpeed
    );
    const dirLead = spec.direction * (95 + speedRatio * 55);
    const actorPull = Math.max(
      -90,
      Math.min(90, (actor.x - state.player.x) * 0.28)
    );
    const totalOffset = Math.max(-185, Math.min(185, dirLead + actorPull));
    desiredX = clampCameraX(
      state.player.x + totalOffset,
      state.area.worldWidth,
      visibleWorldWidth
    );
    const focusY = Math.min(state.player.y, actor.y * 0.4 + state.player.y * 0.6);
    targetY = resolveExplorationCameraTargetY(state.area, focusY, 'chase');
  } else {
    const speedRatio = Math.min(
      1,
      Math.abs(state.player.vx) / EXPLORATION_PHYSICS.maxSprintSpeed
    );
    const lead =
      Math.abs(state.player.vx) > 0.35
        ? Math.sign(state.player.vx) *
          (EXPLORATION_PHYSICS.cameraLeadX * (0.65 + speedRatio * 0.65))
        : 0;
    desiredX = clampCameraX(
      state.player.x + lead,
      state.area.worldWidth,
      visibleWorldWidth
    );
    // Subtle vertical follow on legacy areas, or full clamped vertical follow when cameraBounds is configured
    targetY = resolveExplorationCameraTargetY(state.area, state.player.y, 'explore');
  }

  if (snap) {
    state.camera.x = desiredX;
    state.camera.y = targetY;
  } else {
    const camXLerp = activeScene ? activeScene.cameraPanSpeed : EXPLORATION_PHYSICS.cameraLerp;
    state.camera.x += (desiredX - state.camera.x) * camXLerp;
    state.camera.x = clampCameraX(
      state.camera.x,
      state.area.worldWidth,
      visibleWorldWidth
    );
    state.camera.y += (targetY - state.camera.y) * 0.12;
    if (state.area.cameraBounds) {
      state.camera.y = clampCameraY(state.camera.y, state.area.cameraBounds);
    }
  }
}

function stepNpcVerticalPhysics(
  npc: ExplorationNpcRuntime,
  state: ExplorationState,
  shouldHop: boolean
): void {
  const { area } = state;
  const halfW = EXPLORATION_PHYSICS.playerWidth * 0.44;
  const floorY = getFloorYAt(area, npc.x);
  if (npc.vy === undefined) npc.vy = 0;
  if (npc.grounded === undefined) npc.grounded = npc.y >= floorY;

  if (shouldHop && npc.grounded) {
    npc.vy = -12.6;
    npc.grounded = false;
  }

  const prevY = npc.y;
  let supportedByCollider = false;
  if (npc.grounded && npc.vy === 0) {
    const supportCandidates = queryAreaColliders(
      state,
      npc.x - halfW,
      npc.x + halfW,
      npc.y - 6,
      npc.y + 6,
      npcQueryScratch
    );
    for (let i = 0; i < supportCandidates.length; i += 1) {
      const col = supportCandidates[i];
      const horizOverlap =
        npc.x + halfW > col.x + 2 && npc.x - halfW < col.x + col.width - 2;
      if (horizOverlap && Math.abs(npc.y - col.y) <= 4 && col.y <= floorY) {
        supportedByCollider = true;
        break;
      }
    }
  }

  if (npc.grounded && npc.vy === 0 && !supportedByCollider) {
    if (npc.y >= floorY || floorY - npc.y <= MAX_TERRAIN_SLOPE_SNAP_DOWN) {
      // Follow ascending or gentle descending terrain smoothly without airborne stutter
      npc.y = floorY;
      npc.vy = 0;
      npc.grounded = true;
      return;
    }
    // Walked off a steep ledge or elevated platform
    npc.grounded = false;
  }

  if (!npc.grounded || npc.vy !== 0) {
    npc.vy = Math.min(EXPLORATION_PHYSICS.maxFallSpeed, npc.vy + EXPLORATION_PHYSICS.gravity);
    npc.y += npc.vy;
    npc.grounded = false;

    if (npc.vy >= 0) {
      const landingCandidates = queryAreaColliders(
        state,
        npc.x - halfW,
        npc.x + halfW,
        Math.min(prevY, npc.y) - 8,
        Math.max(prevY, npc.y) + 4,
        npcQueryScratch
      );
      for (let i = 0; i < landingCandidates.length; i += 1) {
        const col = landingCandidates[i];
        const horizOverlap =
          npc.x + halfW > col.x + 2 && npc.x - halfW < col.x + col.width - 2;
        if (!horizOverlap) continue;
        if (prevY <= col.y + 6 && npc.y >= col.y && col.y <= floorY) {
          npc.y = col.y;
          npc.vy = 0;
          npc.grounded = true;
          break;
        }
      }
    }

    if (npc.y >= floorY) {
      npc.y = floorY;
      npc.vy = 0;
      npc.grounded = true;
    }
  } else if (supportedByCollider && npc.y > floorY) {
    npc.y = floorY;
    npc.vy = 0;
    npc.grounded = true;
  }
}

function hasSolidObstacleAhead(
  npcX: number,
  npcY: number,
  dir: -1 | 1,
  state: ExplorationState
): boolean {
  const probeX = npcX + dir * 32;
  const npcTop = npcY - EXPLORATION_PHYSICS.playerHeight * 0.78;
  const candidates = queryAreaColliders(
    state,
    probeX - 12,
    probeX + 12,
    npcTop,
    npcY,
    npcQueryScratch
  );
  for (let i = 0; i < candidates.length; i += 1) {
    const col = candidates[i];
    if (col.type !== 'solid') continue;
    if (npcY <= col.y + 4 || npcTop >= col.y + col.height) continue;
    if (probeX >= col.x - 10 && probeX <= col.x + col.width + 10) {
      return true;
    }
  }
  return false;
}

function stepAreaNpcs(state: ExplorationState, holdStill: boolean): void {
  const { player, area } = state;
  const minX = area.wallThickness + 44;
  const maxX = area.worldWidth - area.wallThickness - 44;
  let needsNpcRefresh = false;

  // Tick offscreen 'in_transit' characters so multi-hop journeys complete naturally
  if (!holdStill) {
    for (const id of ALL_COLOURITE_IDS) {
      const rec = state.characterContinuity[id];
      if (!rec || rec.mode !== 'in_transit') continue;
      rec.transitFramesRemaining = Math.max(0, (rec.transitFramesRemaining ?? 0) - 1);
      if (rec.transitFramesRemaining <= 0) {
        if (rec.destinationAreaId) {
          const destArea = getExplorationArea(rec.destinationAreaId);
          const destX = clampNpcX(destArea, rec.destinationX ?? destArea.spawn.x);
          const destFloorY = getFloorYAt(destArea, destX);
          rec.areaId = rec.destinationAreaId;
          rec.x = destX;
          rec.y = destFloorY;
          rec.facing = rec.destinationFacing ?? 1;
          rec.mode = rec.onArrivalMode ?? 'waiting';
          rec.targetX = null;
          syncContinuityCharacterLocation(state, id, rec.areaId, destX, destFloorY, rec.facing);
          if (!rec.storyPinned) {
            const arrivedInCurrentArea = rec.areaId === state.areaId;
            delete state.characterContinuity[id];
            if (arrivedInCurrentArea) {
              needsNpcRefresh = true;
            }
          } else if (rec.areaId === state.areaId) {
            needsNpcRefresh = true;
          }
        } else {
          if (!rec.storyPinned) {
            delete state.characterContinuity[id];
          } else {
            rec.mode = 'departed';
          }
        }
      }
    }
  }

  for (let i = state.npcs.length - 1; i >= 0; i -= 1) {
    const npc = state.npcs[i];
    const def = getColouriteById(npc.id);

    // Natural eye blink cycle
    npc.blinkTimer -= 1;
    if (npc.isBlinking) {
      if (npc.blinkTimer <= 0) {
        npc.isBlinking = false;
        npc.blinkTimer = 135 + ((def.id.charCodeAt(0) * 23 + state.frameCount) % 120);
      }
    } else if (npc.blinkTimer <= 0) {
      npc.isBlinking = true;
      npc.blinkTimer = 7;
    }

    const rec = state.characterContinuity[npc.id];
    const dxToPlayer = player.x - npc.x;
    const dyToPlayer = Math.abs(player.y - npc.y);
    const playerNearby = Math.abs(dxToPlayer) <= def.interactRange + 70 && dyToPlayer <= 95;
    const isTalking = state.activeDialogue?.npcId === npc.id;

    // 0. Update 2D.6 — Active harmless slapstick physical reaction (recoil, expression, optional step-away, clean resume)
    if (npc.physicalReaction) {
      const rx = npc.physicalReaction;
      if (isTalking) {
        npc.mood = rx.previousMood;
        npc.physicalReaction = null;
      } else if (holdStill) {
        npc.vx = 0;
        npc.running = false;
        npc.moveBlend *= 0.82;
        stepNpcVerticalPhysics(npc, state, false);
        continue;
      } else {
        rx.frame += 1;
        npc.mood = rx.mood;

        // Initial subtle recoil impulse & optional tiny slapstick hop (strictly clamped to walls/solids)
        if (!rx.hopTriggered && rx.frame === 1) {
          rx.hopTriggered = true;
          if (rx.hopVy < 0 && (npc.grounded ?? true)) {
            npc.vy = rx.hopVy;
            npc.grounded = false;
          }
        }

        if (rx.frame <= 18 && Math.abs(rx.recoilVx) > 0.14) {
          const pushDir: 1 | -1 = rx.recoilVx >= 0 ? 1 : -1;
          if (!hasSolidObstacleAhead(npc.x, npc.y, pushDir, state)) {
            npc.x = clampNpcX(area, npc.x + rx.recoilVx);
          } else {
            rx.recoilVx = 0;
          }
          rx.recoilVx *= 0.78;
          npc.vx = rx.recoilVx;
          npc.moveBlend *= 0.75;
        } else if (
          rx.stepAwayTargetX !== null &&
          !rx.stepAwayDone &&
          rx.frame >= 44 &&
          rx.frame < rx.durationFrames - 18
        ) {
          const dxStep = rx.stepAwayTargetX - npc.x;
          if (Math.abs(dxStep) <= Math.max(4, rx.stepAwaySpeed * 1.1)) {
            npc.x = clampNpcX(area, rx.stepAwayTargetX);
            npc.vx = 0;
            rx.stepAwayDone = true;
            npc.facing = dxToPlayer >= 0 ? 1 : -1;
          } else {
            const walkDir: 1 | -1 = dxStep >= 0 ? 1 : -1;
            if (hasSolidObstacleAhead(npc.x, npc.y, walkDir, state)) {
              npc.vx = 0;
              rx.stepAwayDone = true;
              npc.facing = dxToPlayer >= 0 ? 1 : -1;
            } else {
              npc.vx = walkDir * rx.stepAwaySpeed;
              npc.x = clampNpcX(area, npc.x + npc.vx);
              npc.facing = walkDir;
              npc.moveBlend += (0.85 - npc.moveBlend) * 0.25;
              npc.walkCycle =
                (npc.walkCycle + Math.abs(npc.vx) * EXPLORATION_PHYSICS.walkStrideRate * 1.4) %
                (Math.PI * 2);
            }
          }
        } else {
          npc.vx = 0;
          npc.running = false;
          npc.moveBlend *= 0.8;
          if (npc.moveBlend < 0.01) {
            npc.moveBlend = 0;
            npc.walkCycle = 0;
          }
          if (Math.abs(dxToPlayer) > 6) {
            npc.facing = dxToPlayer >= 0 ? 1 : -1;
          }
        }

        // Brief snappy squash/stretch pop decaying cleanly back to 1.0
        if (rx.frame <= 10) {
          const pop = 1 - rx.frame / 10;
          rx.squashX = 1 - pop * 0.14;
          rx.squashY = 1 + pop * 0.14;
        } else {
          rx.squashX = 1;
          rx.squashY = 1;
        }

        stepNpcVerticalPhysics(npc, state, false);

        if (def.playableFighterId) {
          syncContinuityCharacterLocation(state, npc.id, state.areaId, npc.x, npc.y, npc.facing);
        }

        if (rx.frame >= rx.durationFrames) {
          npc.mood = rx.previousMood;
          npc.physicalReaction = null;
          npc.vx = 0;
          npc.running = false;
          npc.pauseFrames = 24;
        }
        continue;
      }
    }

    // 1. Companion Following Mode (e.g. M7 Blue accompanying Green across rooms, streets & labs)
    if (rec && rec.mode === 'following') {
      npc.lifecycleMode = 'following';
      if (holdStill || isTalking) {
        npc.vx = 0;
        npc.running = false;
        npc.moveBlend *= 0.82;
        if (npc.moveBlend < 0.01) {
          npc.moveBlend = 0;
          npc.walkCycle = 0;
        }
        if (isTalking || playerNearby) {
          npc.facing = dxToPlayer >= 0 ? 1 : -1;
        }
        stepNpcVerticalPhysics(npc, state, false);
        continue;
      }

      const slotOffset = 74 + (rec.companionSlot ?? 0) * 48;
      const desiredX = clampNpcX(area, player.x - player.facing * slotOffset);
      const dx = desiredX - npc.x;
      const absDx = Math.abs(dx);
      const deadzone = 22;

      if (absDx <= deadzone && Math.abs(player.vx) < 0.45) {
        npc.vx *= 0.65;
        if (Math.abs(npc.vx) < 0.12) npc.vx = 0;
        npc.running = false;
        npc.facing = Math.abs(dxToPlayer) > 8 ? (dxToPlayer >= 0 ? 1 : -1) : player.facing;
        const playerOnHigherPlatform =
          player.grounded && player.y < npc.y - 42 && Math.abs(player.x - npc.x) < 210;
        stepNpcVerticalPhysics(npc, state, playerOnHigherPlatform);
      } else {
        const moveDir: -1 | 1 = dx >= 0 ? 1 : -1;
        const speed =
          absDx > 520
            ? 8.0
            : absDx > 165 || player.sprinting
              ? 6.6
              : absDx > 78
                ? 4.6
                : 3.4;
        const stepX = Math.min(absDx, speed);
        const prevX = npc.x;
        const moveRes = resolveNpcHorizontalMove(npc, moveDir * stepX, state);
        npc.x = moveRes.nextX;
        npc.vx = npc.x - prevX;
        npc.facing = moveDir;
        npc.running = speed >= 5.2 && Math.abs(npc.vx) > 0.3;
        const shouldHopBlocked = moveRes.blocked && moveRes.solidHeight <= 115;
        const obstacleAhead =
          shouldHopBlocked ||
          (Math.abs(npc.vx) > 0.3 && hasSolidObstacleAhead(npc.x, npc.y, moveDir, state));
        const playerOnHigherPlatform =
          player.grounded && player.y < npc.y - 42 && Math.abs(player.x - npc.x) < 210;
        stepNpcVerticalPhysics(npc, state, obstacleAhead || playerOnHigherPlatform);
      }

      const targetBlend = Math.abs(npc.vx) > 0.15 ? 1 : 0;
      npc.moveBlend += (targetBlend - npc.moveBlend) * 0.24;
      if (Math.abs(npc.vx) > 0.15) {
        npc.walkCycle =
          (npc.walkCycle + Math.abs(npc.vx) * EXPLORATION_PHYSICS.walkStrideRate * 1.35) %
          (Math.PI * 2);
      } else if (npc.moveBlend < 0.02) {
        npc.moveBlend = 0;
        npc.walkCycle = 0;
      }

      rec.x = npc.x;
      rec.y = npc.y;
      rec.facing = npc.facing;
      syncContinuityCharacterLocation(state, npc.id, state.areaId, npc.x, npc.y, npc.facing);
      continue;
    }

    // 2. Autonomous Travel / Leaving Area / Arriving Mode
    if (
      rec &&
      (rec.mode === 'traveling_to_point' ||
        rec.mode === 'leaving_area' ||
        rec.mode === 'arriving')
    ) {
      npc.lifecycleMode = rec.mode;
      npc.targetX = rec.targetX;
      if (holdStill || isTalking) {
        npc.vx = 0;
        npc.running = false;
        npc.moveBlend *= 0.82;
        stepNpcVerticalPhysics(npc, state, false);
        continue;
      }

      const targetX = clampNpcX(area, rec.targetX ?? npc.x);
      const dx = targetX - npc.x;
      const absDx = Math.abs(dx);
      const baseSpeed = Math.max(2.4, rec.travelSpeed || 3.8);
      // Update 2D.9 (B5): Smooth deceleration inside final 30px instead of 10px jump + instant moveBlend=0
      const speed =
        rec.mode !== 'leaving_area' && absDx < 30
          ? Math.max(0.85, baseSpeed * (absDx / 30))
          : baseSpeed;
      const arrivalThresh = rec.mode === 'leaving_area' ? Math.max(10, baseSpeed * 1.4) : 2.6;

      if (absDx <= arrivalThresh) {
        npc.x = targetX;
        npc.vx = 0;
        npc.running = false;
        npc.moveBlend *= 0.72;
        if (npc.moveBlend < 0.02) {
          npc.moveBlend = 0;
          npc.walkCycle = 0;
        }
        stepNpcVerticalPhysics(npc, state, false);

        if (rec.mode === 'leaving_area') {
          if (rec.onArrivalMode === 'departed' || !rec.destinationAreaId) {
            rec.mode = 'departed';
            rec.targetX = null;
          } else {
            const exitStep = findNextExitTowardArea(state.areaId, rec.destinationAreaId);
            if (exitStep && exitStep.targetAreaId === rec.destinationAreaId) {
              const destArea = getExplorationArea(rec.destinationAreaId);
              const spawnAtDoorX = clampNpcX(destArea, exitStep.targetSpawnX);
              const doorFloorY = getFloorYAt(destArea, spawnAtDoorX);
              const destFinalX = clampNpcX(
                destArea,
                rec.destinationX ?? exitStep.targetSpawnX
              );
              rec.areaId = rec.destinationAreaId;
              rec.x = spawnAtDoorX;
              rec.y = doorFloorY;
              rec.mode = 'arriving';
              rec.targetX = destFinalX;
              rec.facing = destFinalX >= spawnAtDoorX ? 1 : -1;
              syncContinuityCharacterLocation(
                state,
                npc.id,
                rec.areaId,
                rec.x,
                doorFloorY,
                rec.facing
              );
            } else {
              rec.mode = 'in_transit';
              rec.targetX = null;
              rec.transitFramesRemaining = Math.min(180, (exitStep?.hops ?? 2) * 45);
            }
          }
          // Smoothly remove from current area's live NPCs right as they pass through the exit!
          state.npcs.splice(i, 1);
          continue;
        }

        // Arrived at point inside area
        const settledFacing = rec.destinationFacing ?? npc.facing;
        const settledX = npc.x;
        const settledY = npc.y;
        npc.facing = settledFacing;
        npc.targetX = null;
        if (!rec.storyPinned) {
          npc.lifecycleMode = 'stationary';
          npc.anchorXOverride = settledX;
          delete state.characterContinuity[npc.id];
        } else {
          rec.x = settledX;
          rec.y = settledY;
          rec.facing = settledFacing;
          rec.mode = rec.onArrivalMode ?? 'waiting';
          rec.targetX = null;
          npc.lifecycleMode = rec.mode;
          syncContinuityCharacterLocation(
            state,
            npc.id,
            state.areaId,
            settledX,
            settledY,
            settledFacing
          );
        }
        continue;
      }

      const moveDir: -1 | 1 = dx >= 0 ? 1 : -1;
      const prevX = npc.x;
      const moveRes = resolveNpcHorizontalMove(npc, moveDir * speed, state);
      npc.x = moveRes.nextX;
      npc.vx = npc.x - prevX;
      npc.facing = moveDir;
      npc.running = speed >= 4.8 && Math.abs(npc.vx) > 0.3;
      const canHop =
        (moveRes.blocked && moveRes.solidHeight <= 115) ||
        (!moveRes.blocked && hasSolidObstacleAhead(npc.x, npc.y, moveDir, state));
      stepNpcVerticalPhysics(npc, state, canHop);

      const movedTravel = Math.abs(npc.vx) > 0.15;
      npc.moveBlend += ((movedTravel ? 1 : 0) - npc.moveBlend) * 0.24;
      if (movedTravel) {
        npc.walkCycle =
          (npc.walkCycle + Math.abs(npc.vx) * EXPLORATION_PHYSICS.walkStrideRate * 1.35) %
          (Math.PI * 2);
      } else if (npc.moveBlend < 0.02) {
        npc.moveBlend = 0;
        npc.walkCycle = 0;
      }
      rec.x = npc.x;
      rec.y = npc.y;
      rec.facing = npc.facing;
      syncContinuityCharacterLocation(state, npc.id, state.areaId, npc.x, npc.y, npc.facing);
      continue;
    }

    // 3. Continuity Stationary / Waiting Mode (settled post-scene actors stay grounded right where they are)
    if (rec && (rec.mode === 'stationary' || rec.mode === 'waiting')) {
      npc.lifecycleMode = rec.mode;
      npc.vx = 0;
      npc.running = false;
      npc.moveBlend *= 0.82;
      if (npc.moveBlend < 0.01) {
        npc.moveBlend = 0;
        npc.walkCycle = 0;
      }
      if (playerNearby || isTalking) {
        npc.facing = dxToPlayer >= 0 ? 1 : -1;
      }
      stepNpcVerticalPhysics(npc, state, false);
      continue;
    }

    // 3b. Update 2D.5 Phase 2 — Skip local idle pacing while participating in an ambient chat
    if (npc.ambientInteractionId) {
      continue;
    }

    // 4. Standard Free-Roam / Staged NPCs (original local pacing + wall/solid bounds)
    const effectivePaceRadius = npc.storyStaging
      ? npc.storyStaging.paceRadius
      : npc.paceRadiusOverride ?? def.paceRadius;

    if (holdStill || isTalking || playerNearby || effectivePaceRadius <= 0 || def.paceSpeed <= 0) {
      npc.vx = 0;
      npc.running = false;
      npc.moveBlend *= 0.82;
      if (npc.moveBlend < 0.01) {
        npc.moveBlend = 0;
        npc.walkCycle = 0;
      }
      if (playerNearby || isTalking) {
        npc.facing = dxToPlayer >= 0 ? 1 : -1;
      }
      stepNpcVerticalPhysics(npc, state, false);
      continue;
    }

    if (npc.pauseFrames > 0) {
      npc.pauseFrames -= 1;
      npc.vx = 0;
      npc.running = false;
      npc.moveBlend *= 0.82;
      if (npc.moveBlend < 0.01) {
        npc.moveBlend = 0;
        npc.walkCycle = 0;
      }
      stepNpcVerticalPhysics(npc, state, false);
      continue;
    }

    // Light local pacing strictly clamped inside staged tether, saved tether, scheduled stop, room walls, and solid obstacles
    const savedAnchorX = npc.storyStaging
      ? npc.storyStaging.anchorX
      : def.playableFighterId
        ? state.characterLocations[def.playableFighterId]?.x ?? def.anchorX
        : npc.anchorXOverride ?? def.anchorX;
    let leftBound = Math.max(minX, savedAnchorX - effectivePaceRadius);
    let rightBound = Math.min(maxX, savedAnchorX + effectivePaceRadius);
    const npcHalfW = EXPLORATION_PHYSICS.playerWidth * 0.5 + 4;
    const npcTop = npc.y - EXPLORATION_PHYSICS.playerHeight;
    const paceCandidates = queryAreaColliders(
      state,
      Math.min(leftBound, npc.x) - npcHalfW - 4,
      Math.max(rightBound, npc.x) + npcHalfW + 4,
      npcTop,
      npc.y,
      npcQueryScratch
    );
    for (let k = 0; k < paceCandidates.length; k += 1) {
      const solid = paceCandidates[k];
      if (solid.type !== 'solid') continue;
      if (npc.y <= solid.y || npcTop >= solid.y + solid.height) continue;
      const solidLeft = solid.x;
      const solidRight = solid.x + solid.width;
      if (solidRight <= npc.x + 2) {
        leftBound = Math.max(leftBound, solidRight + npcHalfW);
      } else if (solidLeft >= npc.x - 2) {
        rightBound = Math.min(rightBound, solidLeft - npcHalfW);
      }
    }
    if (leftBound >= rightBound - 1) {
      npc.vx = 0;
      npc.moveBlend *= 0.82;
      stepNpcVerticalPhysics(npc, state, false);
      continue;
    }
    if (npc.x < leftBound - 2) {
      // Smoothly stroll back into normal pacing zone (e.g., after finishing an ambient chat)
      npc.paceDir = 1;
      npc.vx = Math.min(leftBound - npc.x, Math.max(1.2, def.paceSpeed * 1.4));
      npc.facing = 1;
      npc.x = clampNpcX(area, npc.x + npc.vx);
    } else if (npc.x > rightBound + 2) {
      npc.paceDir = -1;
      npc.vx = -Math.min(npc.x - rightBound, Math.max(1.2, def.paceSpeed * 1.4));
      npc.facing = -1;
      npc.x = clampNpcX(area, npc.x + npc.vx);
    } else {
      npc.vx = npc.paceDir * def.paceSpeed;
      npc.facing = npc.paceDir;
      npc.x += npc.vx;

      if (npc.x <= leftBound) {
        npc.x = leftBound;
        npc.paceDir = 1;
        npc.pauseFrames = 75 + ((def.id.charCodeAt(0) * 17 + state.frameCount) % 75);
        npc.vx = 0;
      } else if (npc.x >= rightBound) {
        npc.x = rightBound;
        npc.paceDir = -1;
        npc.pauseFrames = 75 + ((def.id.charCodeAt(0) * 19 + state.frameCount) % 75);
        npc.vx = 0;
      }
    }
    stepNpcVerticalPhysics(npc, state, false);

    const targetBlend = Math.abs(npc.vx) > 0.05 ? 0.82 : 0;
    npc.moveBlend += (targetBlend - npc.moveBlend) * 0.2;
    if (Math.abs(npc.vx) > 0.05) {
      npc.walkCycle =
        (npc.walkCycle + Math.abs(npc.vx) * EXPLORATION_PHYSICS.walkStrideRate * 1.45) %
        (Math.PI * 2);
    }
  }

  // Update 2D.5 Phase 2 — Step autonomous character-to-character ambient conversations
  stepAmbientNpcInteractions(state, holdStill);

  if (needsNpcRefresh) {
    refreshAreaNpcs(state);
  }
}

export function stepExploration(
  state: ExplorationState,
  input: ExplorationInputState,
  viewportWidth = 1280,
  viewportHeight = 720
): void {
  state.frameCount += 1;
  stepExplorationWeatherTransition(state);

  if (state.player.swapCueFrames > 0) {
    state.player.swapCueFrames -= 1;
  }

  if (state.story.storyToast) {
    state.story.storyToast.remainingFrames -= 1;
    if (state.story.storyToast.remainingFrames <= 0) {
      state.story.storyToast = null;
    }
  }

  if (state.explorationToast) {
    state.explorationToast.remainingFrames -= 1;
    if (state.explorationToast.remainingFrames <= 0) {
      state.explorationToast = null;
    }
  }

  // Handle active smooth area transition (fade-out -> atomic area swap -> fade-in)
  if (state.transition) {
    const tr = state.transition;
    tr.frame += 1;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.moveBlend *= 0.8;
    state.player.sprintBlend *= 0.8;

    if (tr.phase === 'fade_out' && tr.frame >= tr.durationFrames) {
      if (tr.pendingReturnPoint) {
        state.returnPoint = tr.pendingReturnPoint;
      } else if (tr.clearReturnPoint) {
        state.returnPoint = null;
      }
      if (tr.targetAvatarId) {
        state.player.avatarId = tr.targetAvatarId;
        state.player.swapCueFrames = 22;
      }
      applyAreaSwap(
        state,
        tr.targetAreaId,
        tr.targetSpawn,
        viewportWidth,
        viewportHeight,
        !tr.targetAvatarId
      );
      tr.phase = 'fade_in';
      tr.frame = 0;
    } else if (tr.phase === 'fade_in' && tr.frame >= tr.durationFrames) {
      const launchMissionId = tr.startStoryMissionSceneOnArrive;
      state.transition = null;
      if (launchMissionId) {
        const mission = getStoryMissionById(launchMissionId);
        launchStorySceneInternal(state, {
          scene: mission.openingScene,
          missionId: mission.id,
          sideMissionId: null,
          phase: 'opening',
          stepId: null,
          anchorX: mission.startSpawn.x,
          anchorY: mission.startSpawn.y,
        });
      }
      refreshNearbyTargets(state);
    }
    return;
  }

  // Story Theater Cinema Scene Mode: pause player locomotion, step 60fps actor choreography, camera zoom/shake & auto-advance
  if (state.story.activeScene) {
    const sceneRt = state.story.activeScene;
    sceneRt.beatFrame += 1;
    stepActiveStoryScene(state);
    state.player.vx = 0;
    state.player.sprinting = false;
    state.player.moveBlend *= 0.8;
    state.player.sprintBlend *= 0.8;
    state.nearbyInteractableId = null;
    state.nearbySetPieceId = null;
    state.nearbyNpcId = null;
    state.nearbyEncounterId = null;
    state.story.nearbyStoryWaypointId = null;
    state.story.nearbySideRelayId = null;
    stepAreaSetPieces(state, true);
    stepAreaNpcs(state, true);
    updateExplorationCamera(state, viewportWidth, viewportHeight, false);

    const activeBeat = sceneRt.choiceResponseBeat ?? sceneRt.scene.beats[sceneRt.beatIndex];
    const awaitingChoice = Boolean(
      !sceneRt.choiceResponseBeat &&
        sceneRt.scene.beats[sceneRt.beatIndex]?.choices &&
        (sceneRt.scene.beats[sceneRt.beatIndex]?.choices?.length ?? 0) > 0
    );
    if (
      sceneRt.autoAdvance &&
      !awaitingChoice &&
      activeBeat &&
      sceneRt.beatFrame >= (activeBeat.durationFrames ?? 215)
    ) {
      advanceStorySceneBeat(state);
    } else if (input.interactPressed && !awaitingChoice) {
      advanceStorySceneBeat(state);
    }
    return;
  }

  // Failed 2D Chase: hold locomotion cleanly until instant retry
  if (state.story.activeChase?.status === 'failed') {
    state.player.vx = 0;
    state.player.sprinting = false;
    state.player.moveBlend *= 0.8;
    state.player.sprintBlend *= 0.8;
    state.nearbyInteractableId = null;
    state.nearbySetPieceId = null;
    state.nearbyNpcId = null;
    state.nearbyEncounterId = null;
    state.story.nearbyStoryWaypointId = null;
    state.story.nearbySideRelayId = null;
    stepAreaSetPieces(state, true);
    stepAreaNpcs(state, true);
    updateExplorationCamera(state, viewportWidth, viewportHeight, false);
    if (input.interactPressed) {
      retryActiveChase(state, viewportWidth, viewportHeight);
    }
    return;
  }

  // Pause exploration movement while Fast Travel, Character Switcher, World Map, Police Case Board, Mission Journal, NPC Dialogue, or Encounter Card is open
  if (
    state.fastTravelOpen ||
    state.characterSwitcherOpen ||
    state.worldMapOpen ||
    state.policeCaseBoardOpen ||
    state.arcadeHighScoreBoardOpen ||
    state.activeShopId !== null ||
    state.clawMachineOpen ||
    state.keepsakeShelfOpen ||
    state.postGameTheaterOpen ||
    state.story.journalOpen ||
    state.activeDialogue ||
    state.activeDiscovery ||
    state.activeEncounter?.engaged
  ) {
    state.player.vx = 0;
    state.player.sprinting = false;
    state.player.moveBlend *= 0.8;
    state.player.sprintBlend *= 0.8;
    state.nearbyInteractableId = null;
    state.nearbySetPieceId = null;
    state.nearbyNpcId = null;
    state.nearbyEncounterId = null;
    state.nearbyActivityStartId = null;
    state.nearbyActivityTargetId = null;
    state.nearbyErrandTargetId = null;
    state.nearbyDiscoveryId = null;
    state.story.nearbyStoryWaypointId = null;
    state.story.nearbySideRelayId = null;
    stepAreaSetPieces(state, true);
    stepAreaNpcs(state, true);
    updateExplorationCamera(state, viewportWidth, viewportHeight, false);
    if (state.activeDiscovery && input.interactPressed) {
      closeActiveDiscoveryModal(state);
    } else if (state.activeDialogue && input.interactPressed) {
      advanceActiveDialogue(state);
    } else if (state.activeEncounter?.engaged && state.activeEncounter.resolved && input.interactPressed) {
      closeActiveEncounterModal(state);
    }
    return;
  }

  const { player, area } = state;

  // Update 2D.5 Phase 1: World clock advances smoothly during active free roam (24 real mins = 1 full day)
  if (!state.story.activeChase && !state.activeActivity) {
    state.worldMinuteFrameAccumulator += 1;
    if (state.worldMinuteFrameAccumulator >= FRAMES_PER_WORLD_MINUTE) {
      const elapsedMinutes = Math.floor(
        state.worldMinuteFrameAccumulator / FRAMES_PER_WORLD_MINUTE
      );
      state.worldMinuteFrameAccumulator %= FRAMES_PER_WORLD_MINUTE;
      advanceExplorationWorldMinutes(state, elapsedMinutes, {
        persist: false,
        triggerLiveTransitions: true,
      });
    }
  }

  if (player.landingSquashFrames > 0) {
    player.landingSquashFrames -= 1;
  }
  if ((player.turnaroundFrames ?? 0) > 0) {
    player.turnaroundFrames = (player.turnaroundFrames ?? 1) - 1;
  }
  if (player.doubleJumpCueFrames > 0) {
    player.doubleJumpCueFrames -= 1;
  }
  if (player.dropThroughFrames > 0) {
    player.dropThroughFrames -= 1;
  }

  // 1. Horizontal walk / sprint acceleration, momentum build-up & deceleration
  const switchHazardStunned =
    (state.story.activeSwitchSequence?.hazardStunFrames ?? 0) > 0;
  const moveDir = switchHazardStunned
    ? 0
    : (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const wantsSprint = !switchHazardStunned && input.sprint && moveDir !== 0;
  const targetMaxSpeed = wantsSprint
    ? state.story.activeChase
      ? EXPLORATION_PHYSICS.maxSprintSpeed
      : getEffectiveSprintSpeed(player.avatarId, EXPLORATION_PHYSICS.maxSprintSpeed)
    : EXPLORATION_PHYSICS.maxWalkSpeed;
  const accel = player.grounded
    ? wantsSprint
      ? state.story.activeChase
        ? EXPLORATION_PHYSICS.sprintAccel
        : getEffectiveSprintAccel(player.avatarId, EXPLORATION_PHYSICS.sprintAccel)
      : EXPLORATION_PHYSICS.walkAccel
    : EXPLORATION_PHYSICS.airAccel;
  const decel = player.grounded
    ? EXPLORATION_PHYSICS.groundFriction
    : EXPLORATION_PHYSICS.airDrag;

  if (moveDir !== 0) {
    const prevFacing = player.facing;
    const nextFacing: 1 | -1 = moveDir > 0 ? 1 : -1;
    // Update 2D.9 (B1): Trigger brief turnaround/skid lean when reversing from active horizontal momentum
    if (
      player.grounded &&
      nextFacing !== prevFacing &&
      Math.abs(player.vx) >= 2.2
    ) {
      player.turnaroundFrames = 8;
      player.turnaroundDir = nextFacing;
    }
    player.facing = nextFacing;
    // Smoothly cap or ease down if player releases Shift mid-run
    if (Math.abs(player.vx) > targetMaxSpeed && Math.sign(player.vx) === moveDir) {
      const slowStep = player.grounded
        ? !wantsSprint && Math.abs(player.vx) > EXPLORATION_PHYSICS.maxSprintSpeed
          ? 1.1
          : 0.35
        : 0.14;
      player.vx -=
        Math.sign(player.vx) * Math.min(slowStep, Math.abs(player.vx) - targetMaxSpeed);
    } else {
      player.vx += moveDir * accel;
      if (Math.abs(player.vx) > targetMaxSpeed) {
        player.vx = Math.sign(player.vx) * targetMaxSpeed;
      }
    }
  } else if (Math.abs(player.vx) <= decel) {
    player.vx = 0;
  } else {
    player.vx -= Math.sign(player.vx) * decel;
  }

  const isActivelySprinting =
    wantsSprint && Math.abs(player.vx) > EXPLORATION_PHYSICS.maxWalkSpeed * 0.88;
  player.sprinting = isActivelySprinting;
  const targetSprintBlend = isActivelySprinting ? 1 : 0;
  player.sprintBlend += (targetSprintBlend - player.sprintBlend) * 0.14;
  if (player.sprintBlend < 0.008) player.sprintBlend = 0;
  if (player.sprintBlend > 0.992) player.sprintBlend = 1;

  // 2. Coyote time, jump buffer, platform drop-through, ground jump & double jump
  if (player.grounded) {
    player.coyoteFrames = EXPLORATION_PHYSICS.coyoteFrames;
    player.airJumpsRemaining = player.maxAirJumps;
  } else if (player.coyoteFrames > 0) {
    player.coyoteFrames -= 1;
  }

  if (input.jumpPressed && !switchHazardStunned) {
    player.jumpBufferFrames = EXPLORATION_PHYSICS.jumpBufferFrames;
  } else if (player.jumpBufferFrames > 0) {
    player.jumpBufferFrames -= 1;
  }

  const standingCollider = player.standingOnId
    ? findActiveColliderById(state, player.standingOnId)
    : null;

  if (player.jumpBufferFrames > 0) {
    if (
      input.down &&
      player.grounded &&
      standingCollider &&
      standingCollider.type === 'platform'
    ) {
      // Optional drop-through on one-way elevated platforms (e.g. living-room sofa, stairs)
      player.dropThroughFrames = EXPLORATION_PHYSICS.dropThroughFrames;
      player.y += 2;
      player.vy = 2.2;
      player.grounded = false;
      player.coyoteFrames = 0;
      player.jumpBufferFrames = 0;
      player.standingOnId = null;
    } else if (player.coyoteFrames > 0) {
      // Ground / coyote jump
      player.vy = EXPLORATION_PHYSICS.jumpVelocity;
      player.grounded = false;
      player.coyoteFrames = 0;
      player.jumpBufferFrames = 0;
      player.standingOnId = null;
    } else if (player.airJumpsRemaining > 0) {
      // Mid-air Double Jump!
      player.vy = EXPLORATION_PHYSICS.doubleJumpVelocity;
      player.airJumpsRemaining -= 1;
      player.jumpBufferFrames = 0;
      player.doubleJumpCueFrames = EXPLORATION_PHYSICS.doubleJumpCueFrames;
      player.doubleJumpCueX = player.x;
      player.doubleJumpCueY = player.y;
      if (moveDir !== 0 && Math.abs(player.vx) < targetMaxSpeed * 0.72) {
        player.vx = moveDir * targetMaxSpeed * 0.72;
      }
    }
  }

  // Variable jump height when releasing jump early while ascending
  if (!input.jump && player.vy < -4.2) {
    player.vy *= EXPLORATION_PHYSICS.jumpCutMultiplier;
  }

  // 3. Apply gravity
  player.vy = Math.min(
    EXPLORATION_PHYSICS.maxFallSpeed,
    player.vy + EXPLORATION_PHYSICS.gravity
  );

  // 4. Horizontal movement + sprint-dash prop shatter + solid X collision resolution
  const prevY = player.y;
  const preLandingVy = player.vy;
  const wasGrounded = player.grounded;
  const prevStandingOnId = player.standingOnId;
  const halfW = player.width * 0.5;
  player.x += player.vx;

  // Clamp against hard world boundaries first
  const minWorldX = area.wallThickness + halfW;
  const maxWorldX = area.worldWidth - area.wallThickness - halfW;
  if (player.x < minWorldX) {
    player.x = minWorldX;
    player.vx = 0;
  } else if (player.x > maxWorldX) {
    player.x = maxWorldX;
    player.vx = 0;
  }

  // 4a. Sprint-dash smash through breakable set-piece props without adding any new combat keybind
  const areaSetPieces = area.setPieces;
  if (areaSetPieces && areaSetPieces.length > 0 && Math.abs(player.vx) > 0.2) {
    const pb = getPlayerBounds(player);
    const padLeft = player.vx < 0 ? 5 : 0;
    const padRight = player.vx > 0 ? 5 : 0;
    for (let i = 0; i < areaSetPieces.length; i += 1) {
      const def = areaSetPieces[i];
      if (def.kind !== 'destructible_prop' || def.sprintSmashable === false) continue;
      const rt = state.setPieces[i]?.id === def.id
        ? state.setPieces[i]
        : getSetPieceRuntime(state, def.id);
      if (!rt || rt.broken) continue;
      const baseMinBlend = def.sprintBlendThreshold ?? SET_PIECE_DEFAULTS.sprintBlendThreshold;
      const minBlend = state.story.activeChase
        ? baseMinBlend
        : getEffectiveSprintSmashBlendThreshold(player.avatarId, baseMinBlend);
      const qualifiesForSmash =
        player.sprintBlend >= minBlend ||
        (player.sprinting && Math.abs(player.vx) >= EXPLORATION_PHYSICS.maxWalkSpeed * 1.05);
      if (!qualifiesForSmash) continue;
      const propB = getPropBounds(def);
      const overlaps =
        pb.left - padLeft < propB.right &&
        pb.right + padRight > propB.left &&
        pb.top + 1 < propB.bottom &&
        pb.bottom - 1 > propB.top;
      if (overlaps) {
        const perk = getCharacterExplorationPerk(player.avatarId);
        const dmg = getEffectiveDestructibleSmashDamage(
          player.avatarId,
          def.sprintDamage ?? rt.maxHp
        );
        const impactDir: 1 | -1 = player.vx >= 0 ? 1 : -1;
        damageDestructibleProp(state, def, rt, dmg, impactDir);
        if (perk.keepSprintMomentumOnSmash) {
          // Red Option R1: Reckless Sprint-Smash preserves full sprint momentum with fiery sparks
          const maxSpd = getEffectiveSprintSpeed(
            player.avatarId,
            EXPLORATION_PHYSICS.maxSprintSpeed
          );
          player.vx = impactDir * Math.max(Math.abs(player.vx), maxSpd * 0.96);
          spawnSetPieceBurst(
            state,
            def.x,
            def.y - def.height * 0.5,
            '#EF4444',
            6,
            'spark',
            impactDir,
            1.2
          );
        }
      }
    }
  }

  const horizPad = Math.max(160, Math.abs(player.vx) + player.width * 2);
  const horizCandidates = queryAreaColliders(
    state,
    player.x - halfW - horizPad,
    player.x + halfW + horizPad,
    player.y - player.height - 2,
    player.y + 2,
    playerQueryScratch
  );

  for (let i = 0; i < horizCandidates.length; i += 1) {
    const solid = horizCandidates[i];
    if (solid.type !== 'solid') continue;
    const b = getPlayerBounds(player);
    if (rectsOverlap(b.left, b.right, b.top + 1, b.bottom - 1, solid)) {
      if (player.vx > 0) {
        player.x = solid.x - halfW;
        player.vx = 0;
      } else if (player.vx < 0) {
        player.x = solid.x + solid.width + halfW;
        player.vx = 0;
      } else {
        const centerSolid = solid.x + solid.width * 0.5;
        player.x =
          player.x < centerSolid
            ? solid.x - halfW
            : solid.x + solid.width + halfW;
      }
    }
  }

  // Smooth stair ascent assist: once already standing on a stair tread, walking
  // right naturally steps up onto the adjacent next tread or landing (ground-floor
  // walking on y=0 never snaps onto the stairs, keeping ground traversal effortless).
  let steppedUpStair: SolidCollider | null = null;
  if (
    wasGrounded &&
    player.vy >= 0 &&
    player.dropThroughFrames === 0 &&
    prevStandingOnId &&
    prevStandingOnId.startsWith('stair_step_') &&
    player.vx > 0
  ) {
    const stairCandidates = queryAreaColliders(
      state,
      player.x - 2,
      player.x + halfW * 0.45 + 2,
      prevY - 32,
      prevY,
      playerQueryScratch
    );
    for (let i = 0; i < stairCandidates.length; i += 1) {
      const solid = stairCandidates[i];
      if (
        solid.type !== 'platform' ||
        (!solid.id.startsWith('stair_step_') && solid.id !== 'stair_landing')
      ) {
        continue;
      }
      const rise = prevY - solid.y;
      if (rise > 2 && rise <= 30) {
        if (player.x + halfW * 0.45 >= solid.x && player.x <= solid.x + solid.width) {
          steppedUpStair = solid;
          break;
        }
      }
    }
  }

  // 5. Vertical movement + solid & platform Y collision resolution
  if (steppedUpStair) {
    player.y = steppedUpStair.y;
    player.vy = 0;
    player.grounded = true;
    player.standingOnId = steppedUpStair.id;
  } else {
    player.y += player.vy;
    player.grounded = false;
    player.standingOnId = null;

    // Ceiling bound
    if (player.y - player.height < area.ceilingY) {
      player.y = area.ceilingY + player.height;
      if (player.vy < 0) player.vy = 0;
    }

    const vertCandidates = queryAreaColliders(
      state,
      player.x - halfW,
      player.x + halfW,
      Math.min(prevY, player.y) - player.height - 16,
      Math.max(prevY, player.y) + 16,
      playerQueryScratch
    );

    for (let i = 0; i < vertCandidates.length; i += 1) {
      const solid = vertCandidates[i];
      const b = getPlayerBounds(player);
      const horizOverlap = b.right - 1 > solid.x && b.left + 1 < solid.x + solid.width;
      if (!horizOverlap) continue;

      if (solid.type === 'platform') {
        // One-way walkable surface: land when descending unless dropping through
        if (
          player.dropThroughFrames === 0 &&
          player.vy >= 0 &&
          prevY <= solid.y + 5 &&
          b.bottom >= solid.y
        ) {
          player.y = solid.y;
          player.vy = 0;
          player.grounded = true;
          player.standingOnId = solid.id;
        }
      } else {
        // Full solid obstacle: land on top or bonk head from underneath
        const solidTop = solid.y;
        const solidBottom = solid.y + solid.height;
        if (b.bottom > solidTop && b.top < solidBottom) {
          if (player.vy >= 0 && prevY <= solidTop + 14) {
            player.y = solidTop;
            player.vy = 0;
            player.grounded = true;
            player.standingOnId = solid.id;
          } else if (player.vy < 0 && prevY - player.height >= solidBottom - 14) {
            player.y = solidBottom + player.height;
            player.vy = 0;
          }
        }
      }
    }

    // Main terrain / floor collision (elevated platforms above terrain keep priority)
    const floorY = getFloorYAt(area, player.x);
    if (player.y >= floorY) {
      player.y = floorY;
      player.vy = 0;
      player.grounded = true;
      player.standingOnId = 'floor';
    } else if (
      !player.grounded &&
      wasGrounded &&
      prevStandingOnId === 'floor' &&
      player.vy >= 0 &&
      floorY - prevY <= MAX_TERRAIN_SLOPE_SNAP_DOWN
    ) {
      player.y = floorY;
      player.vy = 0;
      player.grounded = true;
      player.standingOnId = 'floor';
    }
  }

  // Landing feedback + air jump reset
  if (player.grounded) {
    player.airJumpsRemaining = player.maxAirJumps;
    if (!wasGrounded) {
      player.landingSquashFrames = 7;
      // Scale brief landing facial brace subtly by impact speed (restrained even on high drops)
      const impactStrength = Math.max(0.55, Math.min(1, preLandingVy / 11.5));
      player.expression.landImpact = Math.max(
        player.expression.landImpact,
        impactStrength
      );
    }
  }

  // 6. Smooth locomotion blend & speed-coupled stride cadence (zero snapping on start/stop)
  const targetMoveBlend = player.grounded
    ? Math.min(1, Math.abs(player.vx) / EXPLORATION_PHYSICS.maxWalkSpeed)
    : 0;
  const moveLerp = targetMoveBlend > player.moveBlend ? 0.24 : 0.18;
  player.moveBlend += (targetMoveBlend - player.moveBlend) * moveLerp;
  if (player.moveBlend < 0.006) player.moveBlend = 0;
  if (player.moveBlend > 0.994) player.moveBlend = 1;

  if (player.grounded && Math.abs(player.vx) > 0.15) {
    // Update 2D.9 (B2): Match stance-foot horizontal speed to ground velocity |vx| for ALL 6 playable heights
    // Stance foot dx/dPhase at mid-stance = halfStridePx * hs * avatarScale, where halfStridePx blends 16.5 -> 22.5
    const avatarHs = FIGHTERS[player.avatarId].heightScale;
    const halfStridePx = 16.5 + (22.5 - 16.5) * player.sprintBlend;
    const effectiveStrideRate = 1 / Math.max(8, halfStridePx * avatarHs * player.scale);
    player.walkCycle = (player.walkCycle + Math.abs(player.vx) * effectiveStrideRate) % (Math.PI * 2);
  } else if (player.grounded && player.moveBlend === 0) {
    // Only reset cycle phase once fully settled into idle pose (never mid-stop!)
    player.walkCycle = 0;
  }

  // 6b. Smooth, restrained contextual facial expression weights + natural periodic blink (B3)
  const expr = player.expression;
  const targetFocus = player.moveBlend * 0.28 + player.sprintBlend * 0.72;
  const focusRate = targetFocus > expr.focus ? 0.16 : 0.12;
  expr.focus += (targetFocus - expr.focus) * focusRate;
  if (expr.focus < 0.005) expr.focus = 0;
  if (expr.focus > 0.995) expr.focus = 1;

  const targetAirborne = player.grounded ? 0 : 1;
  expr.airborne += (targetAirborne - expr.airborne) * (player.grounded ? 0.28 : 0.34);
  if (expr.airborne < 0.005) expr.airborne = 0;
  if (expr.airborne > 0.995) expr.airborne = 1;

  const targetAirDir = player.grounded
    ? 0
    : player.vy < -1.5
      ? Math.min(1, -player.vy / 9.5)
      : player.vy > 1.5
        ? -Math.min(0.85, player.vy / 11)
        : 0;
  expr.airDir += (targetAirDir - expr.airDir) * 0.22;
  if (Math.abs(expr.airDir) < 0.005 && player.grounded) expr.airDir = 0;

  if (expr.landImpact > 0) {
    // Hold briefly during landing squash, then decay smoothly back to neutral
    const decay = player.landingSquashFrames > 3 ? 0.94 : 0.8;
    expr.landImpact *= decay;
    if (expr.landImpact < 0.01) expr.landImpact = 0;
  }

  // Natural periodic eye blink (~3.2s - 5.2s interval, 6-frame blink duration, paused during intense sprint/landing)
  if (player.blinkTimer === undefined) {
    player.blinkTimer = 190 + ((player.avatarId.charCodeAt(0) * 37) % 90);
    player.isBlinking = false;
  }
  const canBlinkNow =
    player.grounded &&
    player.sprintBlend < 0.45 &&
    expr.landImpact < 0.2 &&
    !(player.nudgeAction && player.nudgeAction.activeFrames > 0);
  if (canBlinkNow) {
    player.blinkTimer -= 1;
    if (player.blinkTimer <= 0) {
      if (player.isBlinking) {
        player.isBlinking = false;
        player.blinkTimer = 195 + ((state.frameCount * 29 + player.avatarId.charCodeAt(0) * 19) % 120);
      } else {
        player.isBlinking = true;
        player.blinkTimer = 6;
      }
    }
  } else {
    player.isBlinking = false;
  }
  expr.isBlinking = Boolean(player.isBlinking);

  // 6c. Step interactive area set pieces (relays, reactive hazards, debris particles)
  stepAreaSetPieces(state, false);

  // 6c-1b. Step active Phase 4 Timed Exploration Challenge (checkpoints, crate smashes, timer)
  if (state.activeActivity) {
    stepActiveExplorationActivity(state);
  }

  // 6c-1c. Step Post-Game Silver's Waffle Cup Sprint on Oak Lane
  if (state.waffleSprint) {
    if (state.areaId !== WAFFLE_CUP_SPRINT_COURSE.areaId) {
      state.waffleSprint = null;
    } else {
      const stepped = stepWaffleCupSprintRuntime(
        state.waffleSprint,
        state.player.x,
        state.player.y
      );
      state.waffleSprint = stepped.runtime;
      if (stepped.justCompleted && stepped.runtime.finishedTimeMs !== null) {
        const res = recordWaffleCupSprintCompletion(
          state.postGameProgress,
          stepped.runtime.finishedTimeMs,
          state.player.avatarId,
          isPostGameUnlocked(state.story)
        );
        state.postGameProgress = savePostGameProgress(
          res.save,
          isPostGameUnlocked(state.story)
        );
        state.waffleSprint.isNewBest = res.isNewBest;
        const medalLabel = res.earnedMedal ? ` · ${formatMedalLabel(res.earnedMedal)}` : '';
        const keepsakeNote =
          res.newlyUnlockedKeepsakes.length > 0
            ? ` · Unlocked ${POST_GAME_KEEPSAKE_BY_ID[res.newlyUnlockedKeepsakes[0]].shortLabel}!`
            : '';
        state.explorationToast = {
          id: `waffle_sprint_${state.frameCount}`,
          title: res.isNewBest
            ? `New Waffle Cup Record! ${formatActivityTimeMs(stepped.runtime.finishedTimeMs)}${medalLabel}`
            : `Waffle Cup Cleared · ${formatActivityTimeMs(stepped.runtime.finishedTimeMs)}${medalLabel}`,
          subtitle: `Silver raises a hot waffle in salute${keepsakeNote}`,
          accentColor: '#EA580C',
          remainingFrames: 300,
        };
      } else if (
        stepped.runtime.status !== 'active' &&
        stepped.runtime.bannerTimerFrames <= 0
      ) {
        state.waffleSprint = null;
      }
    }
  }

  // 6c-2. Step active 2D Story Chase & Pursuit (deterministic actor movement, banter, win/fail)
  if (state.story.activeChase?.status === 'active') {
    stepActiveStoryChase(state);
  }

  // 6c-3. Step active mission-scoped physical switch sequence & periodic electrical hazards
  stepActiveStorySwitchSequence(state);

  // 6d. Update living area Colourite NPCs (blinking, facing nearby player, light pacing)
  stepAreaNpcs(state, false);

  // 7. Interactable / Set Piece / NPC detection & E trigger
  refreshNearbyTargets(state);

  // 7b. Update 2D.6 — Deliberate playful nudge (KeyF) & sustained full-sprint shoulder-bump
  stepPlayerNudgeActionAndReactions(state, Boolean(input.nudgePressed));

  if (input.interactPressed) {
    triggerActiveInteraction(state);
  }

  // 8. Notice countdown timer
  if (state.activeNotice) {
    state.activeNotice.remainingFrames -= 1;
    if (state.activeNotice.remainingFrames <= 0) {
      state.activeNotice = null;
    }
  }

  // 8a. Dynamic Random Encounters: cooldown, organic spawning, alert toast & despawn timers
  if (state.encounterCooldownFrames > 0) {
    state.encounterCooldownFrames -= 1;
  }
  if (state.activeEncounter) {
    if (state.activeEncounter.alertFrames > 0) {
      state.activeEncounter.alertFrames -= 1;
    }
    if (!state.activeEncounter.engaged) {
      state.activeEncounter.remainingFrames -= 1;
      if (state.activeEncounter.remainingFrames <= 0) {
        clearActiveEncounter(state, ENCOUNTER_CONSTANTS.postTimeoutCooldownFrames);
      }
    }
  } else if (
    !state.story.activeChase &&
    state.activeActivity?.status !== 'active' &&
    state.encounterCooldownFrames === 0 &&
    ENCOUNTER_ELIGIBLE_AREAS.has(state.areaId)
  ) {
    if (state.encounterCheckTimer > 0) {
      state.encounterCheckTimer -= 1;
    } else {
      trySpawnAreaEncounter(state, false);
      state.encounterCheckTimer = ENCOUNTER_CONSTANTS.periodicCheckIntervalFrames;
    }
  }

  // 8b. Live same-area point destination arrival recognition + toast timer
  if (
    state.activeWayfinderTarget?.kind === 'point' &&
    state.activeWayfinderTarget.areaId === state.areaId
  ) {
    const pt = state.activeWayfinderTarget;
    if (
      Math.hypot(state.player.x - pt.x, state.player.y - pt.y) <=
      WAYFINDER_PHYSICS.pointArrivalRadiusPx
    ) {
      syncPersistedWayfinderTarget(state, null, true);
      state.navigationArrivalNotice = {
        locationId: pt.locationId,
        locationName: pt.label,
        remainingFrames: 240,
      };
    }
  }
  if (state.navigationArrivalNotice) {
    state.navigationArrivalNotice.remainingFrames -= 1;
    if (state.navigationArrivalNotice.remainingFrames <= 0) {
      state.navigationArrivalNotice = null;
    }
  }

  // 8c. Keep active playable Colourite's persistent world coordinates continuously synced
  syncActiveCharacterLocation(state);

  // 9. Camera follow + world bounds clamping
  updateExplorationCamera(state, viewportWidth, viewportHeight, false);
}

// =============================================================================
// UPDATE 2D.6 — "DON'T START SOMETHING" PHYSICAL INTERACTIONS & REACTIONS
// =============================================================================

function canTriggerPhysicalInteraction(state: ExplorationState): boolean {
  return !(
    state.transition !== null ||
    state.story.activeScene !== null ||
    state.story.activeChase !== null ||
    state.activeActivity?.status === 'active' ||
    state.activeDialogue !== null ||
    state.activeDiscovery !== null ||
    state.fastTravelOpen ||
    state.characterSwitcherOpen ||
    state.worldMapOpen ||
    state.policeCaseBoardOpen ||
    state.arcadeHighScoreBoardOpen ||
    state.activeShopId !== null ||
    state.clawMachineOpen ||
    state.keepsakeShelfOpen ||
    state.postGameTheaterOpen ||
    state.story.journalOpen ||
    Boolean(state.activeEncounter?.engaged)
  );
}

function findPhysicalInteractionTarget(
  state: ExplorationState,
  kind: 'nudge' | 'sprint_bump'
): ExplorationNpcRuntime | null {
  const { player } = state;
  let best: ExplorationNpcRuntime | null = null;
  let bestDist = Infinity;

  for (const npc of state.npcs) {
    if (npc.lifecycleMode === 'leaving_area' || npc.lifecycleMode === 'departed') {
      continue;
    }
    const dy = Math.abs(npc.y - player.y);
    const maxDy = kind === 'sprint_bump' ? 52 : PLAYER_NUDGE_MAX_DY_PX;
    if (dy > maxDy) continue;

    const dx = npc.x - player.x;
    const absDx = Math.abs(dx);
    if (kind === 'sprint_bump') {
      const moveDir: 1 | -1 = player.vx >= 0 ? 1 : -1;
      if (dx * moveDir < -10 || dx * moveDir > SPRINT_BUMP_REACH_PX) continue;
      if (
        isNpcOnPhysicalReactionCooldown(
          state.npcPhysicalEscalations[npc.id],
          state.frameCount
        )
      ) {
        continue;
      }
    } else {
      const inFront = dx * player.facing >= -18 && absDx <= PLAYER_NUDGE_REACH_PX;
      const veryClose = absDx <= 76;
      if (!inFront && !veryClose) continue;
    }

    if (absDx < bestDist) {
      bestDist = absDx;
      best = npc;
    }
  }
  return best;
}

function applyPhysicalReactionToNpc(
  state: ExplorationState,
  npc: ExplorationNpcRuntime,
  kind: 'nudge' | 'sprint_bump'
): boolean {
  const tracker = state.npcPhysicalEscalations[npc.id];
  if (isNpcOnPhysicalReactionCooldown(tracker, state.frameCount)) {
    return false;
  }

  // Cleanly wrap up any active ambient chat so speech bubbles never collide
  if (npc.ambientInteractionId) {
    cancelAmbientInteractionsForNpc(state, npc.id, true);
  }

  const resolved = resolvePhysicalReaction({
    npcId: npc.id,
    initiatorId: state.player.avatarId,
    kind,
    currentFrame: state.frameCount,
    tracker,
  });

  const { player, area } = state;
  const pushDir: 1 | -1 =
    Math.abs(npc.x - player.x) < 2 ? player.facing : npc.x >= player.x ? 1 : -1;

  // Update 2D.9 (B5): Replace instant 14px teleport with smooth extra initial recoil impulse so NPCs never pop
  const closeSeparationBoost =
    Math.abs(npc.x - player.x) < 34 && !hasSolidObstacleAhead(npc.x, npc.y, pushDir, state)
      ? 2.8
      : 0;

  let stepAwayTargetX: number | null = null;
  if (resolved.stepAwayDistancePx > 0) {
    const primaryTarget = clampNpcX(
      area,
      npc.x + pushDir * resolved.stepAwayDistancePx
    );
    if (Math.abs(primaryTarget - npc.x) >= 34) {
      stepAwayTargetX = primaryTarget;
    } else {
      const altTarget = clampNpcX(
        area,
        npc.x - pushDir * resolved.stepAwayDistancePx
      );
      if (Math.abs(altTarget - npc.x) >= 34) {
        stepAwayTargetX = altTarget;
      }
    }
  }

  const previousMood = npc.physicalReaction
    ? npc.physicalReaction.previousMood
    : npc.mood;

  npc.facing = pushDir === 1 ? -1 : 1;
  npc.mood = resolved.mood;
  npc.physicalReaction = {
    initiatorId: player.avatarId,
    kind,
    tier: resolved.tier,
    lineId: resolved.lineId,
    bubbleText: resolved.bubbleText,
    mood: resolved.mood,
    pose: resolved.pose,
    listenerReaction: resolved.listenerReaction,
    frame: 0,
    durationFrames: resolved.durationFrames,
    recoilVx: pushDir * (resolved.recoilSpeed + closeSeparationBoost),
    hopVy: resolved.hopVy,
    hopTriggered: false,
    stepAwayTargetX,
    stepAwaySpeed: resolved.stepAwaySpeed,
    stepAwayDone: false,
    previousMood,
    squashX: 0.86,
    squashY: 1.14,
  };

  state.npcPhysicalEscalations[npc.id] = resolved.nextTracker;

  // Lightweight persistent memory integration ONLY on Tier 3 escalation (never minor bumps)
  if (resolved.escalatedToTier3) {
    const memResult = recordNpcPlayfulNudgeMemory(state.explorationProgress, {
      npcId: npc.id,
      worldDay: state.worldDay,
    });
    if (memResult.changed) {
      state.explorationProgress = memResult.save;
      saveExplorationProgress(state.explorationProgress);
    }
  }

  return true;
}

/**
 * Update 2D.6: Triggers a deliberate harmless playful nudge/poke from the active
 * playable Colourite toward a nearby Colourite (returns true if a reaction fired).
 */
export function triggerPlayfulNudge(state: ExplorationState): boolean {
  if (!canTriggerPhysicalInteraction(state)) return false;

  const { player } = state;
  const curAction = player.nudgeAction;
  if (curAction && curAction.cooldownFrames > 0) return false;

  const target = findPhysicalInteractionTarget(state, 'nudge');
  const pose = getPlayerNudgePose(player.avatarId);
  const impactColor = getPlayerNudgeImpactColor(player.avatarId);

  let reacted = false;
  if (target) {
    if (Math.abs(target.x - player.x) > 4) {
      player.facing = target.x >= player.x ? 1 : -1;
    }
    reacted = applyPhysicalReactionToNpc(state, target, 'nudge');
  }

  player.nudgeAction = {
    activeFrames: PLAYER_NUDGE_DURATION_FRAMES,
    totalFrames: PLAYER_NUDGE_DURATION_FRAMES,
    cooldownFrames: PLAYER_NUDGE_COOLDOWN_FRAMES,
    pose,
    connectedNpcId: reacted && target ? target.id : null,
    impactPuffX: reacted && target ? (player.x + target.x) * 0.5 : player.x + player.facing * 46,
    impactPuffY: reacted && target ? target.y - 68 : player.y - 62,
    impactPuffColor: impactColor,
    impactPuffFrames: reacted ? 14 : 10,
  };

  return reacted;
}

function stepPlayerNudgeActionAndReactions(
  state: ExplorationState,
  nudgePressed: boolean
): void {
  const { player } = state;
  if (player.nudgeAction) {
    if (player.nudgeAction.activeFrames > 0) {
      player.nudgeAction.activeFrames -= 1;
    }
    if (player.nudgeAction.cooldownFrames > 0) {
      player.nudgeAction.cooldownFrames -= 1;
    }
    if (player.nudgeAction.impactPuffFrames > 0) {
      player.nudgeAction.impactPuffFrames -= 1;
    }
    if (
      player.nudgeAction.activeFrames <= 0 &&
      player.nudgeAction.cooldownFrames <= 0 &&
      player.nudgeAction.impactPuffFrames <= 0
    ) {
      player.nudgeAction = undefined;
    }
  }

  // Periodically prune fully decayed escalation entries so escalation settles back to 0 cleanly
  if (state.frameCount % 60 === 0) {
    for (const [npcId, tracker] of Object.entries(state.npcPhysicalEscalations)) {
      if (
        tracker &&
        state.frameCount - tracker.lastHitFrame >= NPC_ESCALATION_DECAY_FRAMES
      ) {
        delete state.npcPhysicalEscalations[npcId as ColouriteNpcId];
      }
    }
  }

  if (!canTriggerPhysicalInteraction(state)) return;

  // 1. Primary deliberate action: KeyF playful nudge / poke
  if (nudgePressed) {
    triggerPlayfulNudge(state);
    return;
  }

  // 2. Deliberate sustained full-sprint shoulder-bump (never triggers from ordinary walking!)
  if (
    player.grounded &&
    player.sprinting &&
    player.sprintBlend >= SPRINT_BUMP_MIN_SPRINT_BLEND &&
    Math.abs(player.vx) >= SPRINT_BUMP_MIN_SPEED &&
    !(player.nudgeAction && player.nudgeAction.cooldownFrames > 0)
  ) {
    const sprintTarget = findPhysicalInteractionTarget(state, 'sprint_bump');
    if (sprintTarget && applyPhysicalReactionToNpc(state, sprintTarget, 'sprint_bump')) {
      player.nudgeAction = {
        activeFrames: 10,
        totalFrames: 10,
        cooldownFrames: PLAYER_NUDGE_COOLDOWN_FRAMES,
        pose: 'clash_lunge',
        connectedNpcId: sprintTarget.id,
        impactPuffX: (player.x + sprintTarget.x) * 0.5,
        impactPuffY: sprintTarget.y - 68,
        impactPuffColor: getPlayerNudgeImpactColor(player.avatarId),
        impactPuffFrames: 12,
      };
    }
  }
}

/**
 * Resolves a playable character's effective location for Character Switcher & HUD,
 * honouring live story-staged NPC presence in the current area (Update 2D.9 A5)
 * before falling back to saved characterLocations.
 */
function resolvePlayableCharacterEffectiveLocation(
  state: ExplorationState,
  fighterId: FighterId
): SavedCharacterLocation {
  if (state.player.avatarId === fighterId) {
    return {
      areaId: state.areaId,
      x: state.player.x,
      y: state.player.y,
      facing: state.player.facing,
    };
  }
  const liveNpc = state.npcs.find((n) => n.id === fighterId);
  if (liveNpc) {
    return {
      areaId: state.areaId,
      x: liveNpc.x,
      y: liveNpc.y,
      facing: liveNpc.facing,
    };
  }
  return state.characterLocations[fighterId];
}

/**
 * Update 2D.9 (E1): Zero-allocation HUD change signature computed directly from
 * ExplorationState so the 60Hz animation loop skips buildExplorationHudSnapshot()
 * unless HUD-visible state actually changed.
 */
export function computeExplorationHudChangeKey(state: ExplorationState): string {
  const blocked =
    state.transition !== null ||
    state.fastTravelOpen ||
    state.activeDialogue !== null ||
    state.activeDiscovery !== null ||
    state.characterSwitcherOpen ||
    state.worldMapOpen ||
    state.policeCaseBoardOpen ||
    state.arcadeHighScoreBoardOpen ||
    state.activeShopId !== null ||
    state.clawMachineOpen ||
    state.keepsakeShelfOpen ||
    state.postGameTheaterOpen ||
    state.story.activeScene !== null ||
    state.story.journalOpen ||
    Boolean(state.activeEncounter?.engaged);

  // Character locations (A5-consistent)
  let locKey = '';
  for (let i = 0; i < PLAYABLE_EXPLORATION_FIGHTERS.length; i += 1) {
    const fid = PLAYABLE_EXPLORATION_FIGHTERS[i].id;
    const eff = resolvePlayableCharacterEffectiveLocation(state, fid);
    const sub = resolveAreaSubtitle(getExplorationArea(eff.areaId), eff.x);
    locKey += `${eff.areaId}:${sub},`;
  }

  // Nearby prompt key (only includes dynamic runtime fields when relevant)
  let nearbyKey = '';
  if (!blocked) {
    if (state.nearbyActivityTargetId && state.activeActivity?.status === 'active') {
      nearbyKey = `at:${state.nearbyActivityTargetId}`;
    } else if (state.story.nearbyStoryWaypointId && state.story.activeMissionId) {
      nearbyKey = `sw:${state.story.nearbyStoryWaypointId}:${state.story.activeMissionId}:${state.story.activeStepIndex}`;
    } else if (state.story.nearbySideRelayId) {
      nearbyKey = `sr:${state.story.nearbySideRelayId}`;
    } else if (state.nearbyEncounterId) {
      nearbyKey = `en:${state.nearbyEncounterId}`;
    } else if (state.nearbyErrandTargetId) {
      nearbyKey = `et:${state.nearbyErrandTargetId}`;
    } else if (state.nearbyActivityStartId) {
      nearbyKey = `as:${state.nearbyActivityStartId}`;
    } else if (state.nearbyDiscoveryId) {
      nearbyKey = `di:${state.nearbyDiscoveryId}`;
    } else if (state.nearbyNpcId) {
      nearbyKey = `np:${state.nearbyNpcId}`;
    } else if (state.nearbySetPieceId) {
      const rt = getSetPieceRuntime(state, state.nearbySetPieceId);
      nearbyKey = rt
        ? `sp:${state.nearbySetPieceId}:${rt.broken ? 1 : 0}:${rt.hp}:${rt.relayStatus}:${Math.ceil(rt.relayRemainingFrames / 60)}`
        : `sp:${state.nearbySetPieceId}`;
    } else if (state.nearbyInteractableId) {
      nearbyKey = `in:${state.nearbyInteractableId}`;
    } else if (state.nearbyDynamicEventId) {
      nearbyKey = `de:${state.nearbyDynamicEventId}`;
    }
  }

  // Wayfinder + cached minimap navigation summary
  const wf = state.activeWayfinderTarget;
  const wfKey = wf
    ? wf.kind === 'point'
      ? `pt:${wf.areaId}:${wf.x},${wf.y}`
      : wf.kind === 'area'
        ? `area:${wf.areaId}`
        : `loc:${wf.locationId}`
    : '';
  const navSum = computeMinimapNavigationState(state).summary;
  const navKey = navSum
    ? `${navSum.destinationLocationId}:${navSum.status}:${navSum.hopCount}:${navSum.nextAreaId ?? ''}:${navSum.direction}:${navSum.nextManeuver ?? ''}:${navSum.nextCueText ?? ''}:${navSum.usedShortcutCount ?? 0}:${navSum.blockedReason ?? ''}`
    : '';

  // Story + scene + chase
  const sc = state.story.activeScene;
  const sceneKey = sc
    ? `${sc.scene.id}:${sc.beatIndex}:${sc.selectedChoiceId ?? ''}:${sc.choiceResponseIndex}:${sc.choiceResponseQueue.length}:${sc.autoAdvance ? 1 : 0}:${sc.choiceResponseBeat ? 1 : 0}`
    : '';
  const ch = state.story.activeChase;
  const chaseKey = ch
    ? `${ch.spec.id}:${ch.status}:${ch.failReason ?? ''}:${Math.ceil(ch.remainingFrames / 60)}:${Math.round(state.player.x / 18)}:${Math.round(ch.actor.x / 18)}:${ch.activeBanter?.id ?? ''}`
    : '';
  const swSeq = state.story.activeSwitchSequence;
  const swSeqKey = swSeq
    ? `${swSeq.sequenceId}:${swSeq.completedNodeIds.length}/${swSeq.totalNodes}:${swSeq.errorFlashFrames > 0 ? 1 : 0}`
    : '';
  let companionKey = '';
  for (let i = 0; i < ALL_COLOURITE_IDS.length; i += 1) {
    const cid = ALL_COLOURITE_IDS[i];
    if (state.characterContinuity[cid]?.mode === 'following') companionKey += `${cid},`;
  }

  // Activity
  const act = state.activeActivity;
  const actKey = act
    ? `${act.id}:${act.status}:${act.completedCount}/${act.totalCount}:${Math.ceil(act.remainingFrames / 60)}:${act.earnedMedal ?? ''}:${act.poundsAwarded}`
    : '';

  // Encounter
  const enc = state.activeEncounter;
  const encKey = enc
    ? `${enc.id}:${enc.engaged ? 1 : 0}:${enc.resolved ? 1 : 0}:${enc.alertFrames > 0 ? 1 : 0}:${enc.stageIndex}:${enc.resolvedOutcome?.choiceId ?? ''}`
    : '';

  // Progress / inventory / memories counters (no allocations)
  const prog = state.explorationProgress;
  let snackCount = 0;
  for (const k in prog.snackInventory) {
    snackCount += prog.snackInventory[k as keyof typeof prog.snackInventory] ?? 0;
  }
  let giftedCount = 0;
  for (const k in prog.giftedNpcSnacks) {
    giftedCount += prog.giftedNpcSnacks[k as keyof typeof prog.giftedNpcSnacks]?.length ?? 0;
  }
  let memSum = 0;
  const mems = prog.npcMemories;
  if (mems) {
    for (const k in mems) {
      const rec = mems[k as keyof typeof mems];
      if (rec) {
        memSum +=
          (rec.talkCount ?? 0) +
          (rec.mentionedMemoryIds?.length ?? 0) * 10 +
          (rec.sparCount ?? 0) * 100 +
          (rec.playfulNudgeCount ?? 0) * 1000;
      }
    }
  }
  let errandSum = 0;
  for (const k in prog.errandProgress) {
    const ep = prog.errandProgress[k as keyof typeof prog.errandProgress];
    if (ep) errandSum += ep.stage * 3 + (ep.completed ? 1 : 0) + (ep.flags?.length ?? 0) * 17;
  }
  let brokenCount = 0;
  for (const k in state.persistedBrokenSetPieces) {
    if (state.persistedBrokenSetPieces[k]) brokenCount += 1;
  }
  let relayCount = 0;
  for (const k in state.persistedRelayStates) {
    if (state.persistedRelayStates[k]) relayCount += 1;
  }

  // Black's resonance nearby count (only non-zero when playing as Black)
  const resonanceCount =
    state.player.avatarId === 'black'
      ? countBlackResonanceTargets(
          'black',
          state.area,
          state.setPieces,
          state.player.x,
          state.player.y
        ) +
        countBlackDiscoveryResonanceTargets(
          'black',
          state.areaId,
          state.player.x,
          state.player.y,
          prog.discoveredSecretIds
        )
      : 0;

  return (
    `${state.areaId}|${resolveAreaSubtitle(state.area, state.player.x)}|${state.player.avatarId}|${resonanceCount}|` +
    `${state.transition !== null ? 1 : 0}|${state.transition?.bannerText ?? ''}|${locKey}|` +
    `${state.fastTravelOpen ? 1 : 0}|${state.transitMode ?? ''}|${state.characterSwitcherOpen ? 1 : 0}|` +
    `${state.worldMapOpen ? 1 : 0}|${state.policeCaseBoardOpen ? 1 : 0}|${state.arcadeHighScoreBoardOpen ? 1 : 0}|` +
    `${state.activeShopId ?? ''}|${state.clawMachineOpen ? 1 : 0}|${state.keepsakeShelfOpen ? 1 : 0}|` +
    `${state.worldDay}:${Math.floor(state.worldMinutes)}:${state.worldWeather ?? 'auto'}|${state.discoveredAreaIds.length}|${brokenCount}:${relayCount}|` +
    `${wfKey}|${state.activeDestinationLocationId ?? ''}|${navKey}|${state.navigationArrivalNotice?.locationId ?? ''}|` +
    `${state.activeDialogue?.npcId ?? ''}:${state.activeDialogue?.lineIndex ?? -1}:${state.activeDialogue?.memoryContext?.memoryId ?? ''}:${state.activeDialogue?.giftOptions?.length ?? 0}|` +
    `${state.activeDiscovery?.id ?? ''}|${actKey}|${nearbyKey}|${state.activeNotice?.id ?? ''}|${encKey}|` +
    `${prog.pounds}:${prog.ownedKeepsakeIds.length}:${prog.ownedPlushieIds.length}:${snackCount}:${giftedCount}:` +
    `${prog.seenQuietMomentIds.length}:${prog.seenDynamicEventIds?.length ?? 0}:${prog.participatedEventDayKeys?.length ?? 0}:` +
    `${prog.fieldGuideStamps.length}:${prog.discoveredSecretIds.length}:${prog.completedActivityIds.length}:${memSum}:${errandSum}:` +
    `${state.explorationToast?.id ?? ''}|` +
    `${state.story.activeMissionId ?? ''}:${state.story.activeStepIndex}:${state.story.storyDifficulty}:` +
    `${state.story.sandboxUnlockAllMissions ? 1 : 0}:${state.story.retryCue?.stepId ?? ''}:${state.story.missionFailure?.reason ?? ''}:` +
    `${state.story.completedOptionalObjectiveIds.length}:${state.story.completedOptionalEncounterIds.length}:${state.story.failedOptionalEncounterIds.length}:` +
    `${state.story.journalOpen ? 1 : 0}:${state.story.completedMissionIds.length}:${state.story.completedSideMissionIds.length}:` +
    `${state.story.act1Completed ? 1 : 0}:${state.story.act2Completed ? 1 : 0}:${state.story.act3Completed ? 1 : 0}:${state.story.act4Completed ? 1 : 0}:${state.story.act5Completed ? 1 : 0}:${state.story.isReplayRun ? 1 : 0}:` +
    `${state.story.storyToast?.id ?? ''}:${companionKey}:${sceneKey}:${chaseKey}:${swSeqKey}|` +
    `pg:${state.postGameTheaterOpen ? 1 : 0}:${state.postGameProgress.equippedBadgeId ?? ''}:${state.postGameProgress.unlockedKeepsakeIds.length}:${state.postGameProgress.waffleSprintBestMs ?? 0}:${state.waffleSprint ? `${state.waffleSprint.status}:${state.waffleSprint.currentCheckpointIndex}:${Math.floor(state.waffleSprint.elapsedFrames / 6)}:${state.waffleSprint.bannerMessage ?? ''}` : ''}`
  );
}

export function buildExplorationHudSnapshot(
  state: ExplorationState
): ExplorationHudSnapshot {
  const avatarOpt = getPlayableColouriteOption(state.player.avatarId);
  const blocked =
    state.transition !== null ||
    state.fastTravelOpen ||
    state.activeDialogue !== null ||
    state.activeDiscovery !== null ||
    state.characterSwitcherOpen ||
    state.worldMapOpen ||
    state.policeCaseBoardOpen ||
    state.arcadeHighScoreBoardOpen ||
    state.activeShopId !== null ||
    state.clawMachineOpen ||
    state.keepsakeShelfOpen ||
    state.postGameTheaterOpen ||
    state.story.activeScene !== null ||
    state.story.journalOpen ||
    Boolean(state.activeEncounter?.engaged);

  let nearbyInteractable: ExplorationHudSnapshot['nearbyInteractable'] = null;
  if (!blocked && state.nearbyActivityTargetId && state.activeActivity?.status === 'active') {
    const actDef = getExplorationActivityById(state.activeActivity.id);
    const targetSpec = actDef.targets.find((t) => t.id === state.nearbyActivityTargetId);
    if (targetSpec) {
      nearbyInteractable = {
        id: `activity_target_${targetSpec.id}`,
        label: targetSpec.label,
        promptText:
          actDef.kind === 'relay_circuit'
            ? `Calibrate ${targetSpec.label}`
            : `Smash ${targetSpec.label}`,
        isActivity: true,
        secondaryHint:
          actDef.kind === 'crate_clear' ? 'or Sprint [Shift]' : actDef.title,
      };
    }
  } else if (!blocked && state.story.nearbyStoryWaypointId && state.story.activeMissionId) {
    const wp = findNearestStoryWaypoint(state);
    if (wp) {
      nearbyInteractable = {
        id: `story_${wp.stepId}`,
        label: wp.label,
        promptText: wp.promptText,
        isStory: true,
      };
    }
  } else if (!blocked && state.story.nearbySideRelayId) {
    const relay = getSideMissionById(state.story.nearbySideRelayId);
    nearbyInteractable = {
      id: `relay_${relay.id}`,
      label: relay.title,
      promptText: relay.promptText,
      isStory: true,
    };
  } else if (!blocked && state.nearbyEncounterId) {
    const def = getRandomEncounterById(state.nearbyEncounterId);
    nearbyInteractable = {
      id: `encounter_${def.id}`,
      label: def.title,
      promptText: def.promptText,
      isEncounter: true,
    };
  } else if (!blocked && state.nearbyErrandTargetId) {
    const target = getInteractableAreaErrandTargets(
      state.explorationProgress,
      state.areaId
    ).find((t) => t.id === state.nearbyErrandTargetId);
    if (target) {
      const errand = getExplorationErrandById(target.errandId);
      nearbyInteractable = {
        id: `errand_${target.id}`,
        label: target.label,
        promptText: target.promptText,
        isErrand: true,
        secondaryHint: errand.title,
      };
    }
  } else if (!blocked && state.nearbyActivityStartId) {
    const actDef = getExplorationActivityById(state.nearbyActivityStartId);
    const prevBest = state.explorationProgress.activityBestTimesMs[actDef.id];
    const earnedMedal = state.explorationProgress.activityMedals[actDef.id];
    const cleared = state.explorationProgress.completedActivityIds.includes(actDef.id);
    nearbyInteractable = {
      id: `activity_start_${actDef.id}`,
      label: actDef.title,
      promptText: cleared ? `Replay ${actDef.shortLabel}` : actDef.promptText,
      isActivity: true,
      secondaryHint:
        prevBest !== undefined
          ? `${earnedMedal ? `${formatMedalLabel(earnedMedal)} · ` : ''}PB ${formatActivityTimeMs(prevBest)}`
          : `Reward ${formatPounds(actDef.rewardPounds)}`,
    };
  } else if (!blocked && state.nearbyDiscoveryId) {
    const discDef = getExplorationDiscoveryById(state.nearbyDiscoveryId);
    const alreadyFound = isDiscoveryFound(state.explorationProgress, discDef.id);
    nearbyInteractable = {
      id: `discovery_${discDef.id}`,
      label: discDef.title,
      promptText: discDef.promptText,
      isDiscovery: true,
      secondaryHint: alreadyFound ? 'Logged in Field Guide' : 'Field Guide Discovery',
    };
  } else if (!blocked && state.nearbyNpcId) {
    const def = getColouriteById(state.nearbyNpcId);
    const isPlayableNpc = Boolean(def.playableFighterId);
    const errandStatus = getErrandStatusForNpc(
      state.explorationProgress,
      state.nearbyNpcId,
      state.areaId
    );
    nearbyInteractable = {
      id: `npc_${def.id}`,
      label: def.name,
      promptText:
        errandStatus?.kind === 'turn_in'
          ? `Turn In: ${errandStatus.errand.title}`
          : errandStatus?.kind === 'offer'
            ? `Errand: Talk to ${def.name}`
            : `Talk to ${def.name}`,
      isNpc: true,
      isPlayableNpc,
      isErrand: Boolean(errandStatus),
      secondaryHint:
        errandStatus?.kind === 'turn_in'
          ? `+${formatPounds(errandStatus.errand.rewardPounds)}`
          : errandStatus?.kind === 'offer'
            ? `${errandStatus.errand.title} · ${formatPounds(errandStatus.errand.rewardPounds)}`
            : isPlayableNpc
              ? 'Playable · Switch / Spar'
              : 'NPC',
    };
  } else if (!blocked && state.nearbySetPieceId) {
    const def = getSetPieceDefinition(state.area, state.nearbySetPieceId);
    const rt = getSetPieceRuntime(state, state.nearbySetPieceId);
    if (def && rt) {
      if (def.kind === 'toggle_relay') {
        const isActive = rt.relayStatus === 'active';
        const promptText = isActive
          ? def.activePromptText ?? `Reset ${def.label}`
          : def.promptText ?? `Flip ${def.label}`;
        const secondaryHint = isActive
          ? rt.relayRemainingFrames > 0
            ? `Active · ${Math.ceil(rt.relayRemainingFrames / 60)}s`
            : 'Active'
          : def.suppressesHazardId && def.linkedCollider
            ? def.linkedCollider.activeWhen === 'when_idle'
              ? 'Drops Barrier + Safe'
              : 'Bridge + Safe'
            : def.linkedCollider?.activeWhen === 'when_idle'
              ? 'Drops Barrier'
              : def.linkedCollider
                ? 'Extends Bridge'
                : 'Suppresses Hazard';
        nearbyInteractable = {
          id: `setpiece_${def.id}`,
          label: def.label,
          promptText,
          isSetPiece: true,
          setPieceKind: def.kind,
          secondaryHint,
        };
      } else if (def.kind === 'destructible_prop' && !rt.broken) {
        const promptText =
          rt.hp < rt.maxHp
            ? `Smash ${def.label} (Cracked)`
            : def.promptText ?? `Smash ${def.label}`;
        nearbyInteractable = {
          id: `setpiece_${def.id}`,
          label: def.label,
          promptText,
          isSetPiece: true,
          setPieceKind: def.kind,
          secondaryHint:
            def.sprintSmashable !== false ? 'or Sprint [Shift]' : undefined,
        };
      }
    }
  } else if (!blocked && state.nearbyInteractableId) {
    const nearby =
      state.area.interactables.find((o) => o.id === state.nearbyInteractableId) ?? null;
    if (nearby) {
      const isRestSpot = nearby.actionKind === 'rest_spot';
      const nextPeriod = isRestSpot
        ? getNextPeriodTarget(state.worldMinutes, state.worldDay)
        : null;
      nearbyInteractable = {
        id: nearby.id,
        label: nearby.label,
        promptText: nearby.promptText,
        isNpc: false,
        isRestSpot,
        secondaryHint: nextPeriod
          ? `Pass time to ${getPeriodLabel(nextPeriod.targetPeriod)} (${formatWorldClock(nextPeriod.targetMinutes)})`
          : undefined,
      };
    }
  } else if (!blocked && state.nearbyDynamicEventId) {
    const evt = DYNAMIC_EVENT_BY_ID[state.nearbyDynamicEventId];
    if (evt) {
      const dayKey = getDynamicEventDayKey(evt.id, state.worldDay);
      const alreadyDone = (
        state.explorationProgress.participatedEventDayKeys ?? []
      ).includes(dayKey);
      nearbyInteractable = {
        id: `dynamic_event_${evt.id}`,
        label: evt.title,
        promptText: evt.promptText,
        isDynamicEvent: true,
        secondaryHint: alreadyDone
          ? `${evt.subtitle} · Visited today`
          : evt.dailyRewardPounds > 0
            ? `${evt.subtitle} · +${formatPounds(evt.dailyRewardPounds)}`
            : evt.subtitle,
      };
    }
  }

  const characterLocations = {} as Record<
    FighterId,
    { areaId: AreaId; locationLabel: string }
  >;
  for (const opt of PLAYABLE_EXPLORATION_FIGHTERS) {
    const resolvedLoc = resolvePlayableCharacterEffectiveLocation(state, opt.id);
    characterLocations[opt.id] = {
      areaId: resolvedLoc.areaId,
      locationLabel: resolveSavedLocationLabel(resolvedLoc),
    };
  }

  const transitionBanner =
    state.transition?.bannerText
      ? {
          text: state.transition.bannerText,
          color: state.transition.bannerColor ?? '#22C55E',
        }
      : null;

  const activeEnc = state.activeEncounter;
  const activeEncDef = activeEnc ? getRandomEncounterById(activeEnc.id) : null;
  const encounterAlert =
    activeEnc &&
    activeEncDef &&
    !activeEnc.engaged &&
    !activeEnc.resolved &&
    activeEnc.alertFrames > 0 &&
    !state.activeDialogue &&
    !state.fastTravelOpen &&
    !state.characterSwitcherOpen &&
    !state.worldMapOpen &&
    !state.policeCaseBoardOpen &&
    !state.arcadeHighScoreBoardOpen &&
    state.activeShopId === null &&
    !state.clawMachineOpen &&
    !state.keepsakeShelfOpen &&
    !state.postGameTheaterOpen &&
    !state.story.activeScene &&
    !state.story.journalOpen
      ? {
          id: activeEncDef.id,
          title: activeEncDef.title,
          locationTag: activeEncDef.locationTag,
          alertText: activeEncDef.alertText,
          accentColor: activeEncDef.accentColor,
        }
      : null;

  const activeEncounterModal =
    activeEnc && activeEnc.engaged
      ? buildEncounterHudModal(activeEnc, state.player.avatarId)
      : null;

  // Build Story Campaign HUD Snapshot
  const activeMission = state.story.activeMissionId
    ? findStoryMissionById(state.story.activeMissionId)
    : null;
  const activeStep = activeMission
    ? activeMission.steps[state.story.activeStepIndex] ?? null
    : null;
  const effectiveLeadId = activeMission
    ? getEffectiveStepLeadFighterId(activeMission, state.story.activeStepIndex)
    : null;
  const isStepLeadHandoff = Boolean(
    activeMission &&
      activeStep?.switchLeadToFighterId &&
      activeStep.switchLeadToFighterId !== activeMission.leadFighterId
  );
  const completedActNumbers = computeCompletedActNumbers(
    state.story.completedMissionIds
  );
  const act2BatchCompleted = ACT_2_MISSIONS.every((m) =>
    state.story.completedMissionIds.includes(m.id)
  );
  const act3Part1Completed = ACT_3_PART_1_IDS.every((id) =>
    state.story.completedMissionIds.includes(id)
  );
  const act1Completed =
    state.story.act1Completed || completedActNumbers.includes(1);
  const act2Completed =
    state.story.act2Completed || completedActNumbers.includes(2);
  const act3Completed =
    state.story.act3Completed || completedActNumbers.includes(3);
  const act4Completed =
    state.story.act4Completed || completedActNumbers.includes(4);
  const act5Completed =
    state.story.act5Completed || completedActNumbers.includes(5);
  const campaignCompleted = act5Completed;
  const nextMissionEntry = getNextUnlockedCampaignMissionEntry(
    state.story.completedMissionIds
  );
  const nextMission = nextMissionEntry;
  const activeSceneRt = state.story.activeScene;
  const rawBeat = activeSceneRt
    ? activeSceneRt.scene.beats[activeSceneRt.beatIndex] ?? null
    : null;
  const effectiveBeat = activeSceneRt
    ? activeSceneRt.choiceResponseBeat
      ? resolveStoryBeatForState(activeSceneRt.choiceResponseBeat, state.story)
      : rawBeat
        ? resolveStoryBeatForState(rawBeat, state.story)
        : null
    : null;
  const availableBeatChoices = getAvailableStoryBeatChoices(rawBeat, state.story);
  const awaitingChoice = Boolean(
    activeSceneRt &&
      !activeSceneRt.choiceResponseBeat &&
      availableBeatChoices.length > 0
  );
  const includedBeatIndices = activeSceneRt
    ? getIncludedBeatIndices(activeSceneRt.scene, state.story)
    : [];
  const visibleTotalBeats = Math.max(
    1,
    includedBeatIndices.length || (activeSceneRt?.scene.beats.length ?? 0)
  );
  const visibleBeatPos = activeSceneRt
    ? includedBeatIndices.indexOf(activeSceneRt.beatIndex)
    : -1;
  const visibleBeatNumber =
    visibleBeatPos >= 0
      ? visibleBeatPos + 1
      : activeSceneRt
        ? activeSceneRt.beatIndex + 1
        : 0;
  const hasMoreIncludedBeats = activeSceneRt
    ? !activeSceneRt.skipRemainingAfterChoice &&
      findNextIncludedBeatIndex(
        activeSceneRt.scene,
        activeSceneRt.beatIndex,
        state.story
      ) >= 0
    : false;
  const objectives = createMissionObjectiveTrackers(
    activeMission,
    state.story.activeStepIndex,
    state.story
  );
  const optionalTrackers = objectives.filter((o) => o.optional);
  const completedOptionalCount = optionalTrackers.filter(
    (o) => o.status === 'completed'
  ).length;
  const totalOptionalCount = optionalTrackers.length;

  const activeWorldPhase = activeMission
    ? getMissionWorldPhase(activeMission.id, state.story)
    : null;
  const areaStaging = resolveAreaStoryWorldStaging(state.areaId, state.story);
  const activeCompanions = ALL_COLOURITE_IDS.filter(
    (id) => state.characterContinuity[id]?.mode === 'following'
  ).map((id) => {
    const def = getColouriteById(id);
    return {
      id,
      name: def.name,
      color: def.color,
    };
  });
  const missionUnlocks = buildMissionUnlockMap(
    state.story.completedMissionIds,
    state.story.sandboxUnlockAllMissions
  );

  const activePerkDef = getCharacterExplorationPerk(state.player.avatarId);
  const resonanceNearbyCount =
    countBlackResonanceTargets(
      state.player.avatarId,
      state.area,
      state.setPieces,
      state.player.x,
      state.player.y
    ) +
    countBlackDiscoveryResonanceTargets(
      state.player.avatarId,
      state.areaId,
      state.player.x,
      state.player.y,
      state.explorationProgress.discoveredSecretIds
    );

  return {
    areaId: state.areaId,
    areaName: state.area.name,
    areaSubtitle: resolveAreaSubtitle(state.area, state.player.x),
    activeAvatarId: state.player.avatarId,
    activeAvatarName: avatarOpt.name,
    activeAvatarColor: avatarOpt.color,
    activePerk: {
      fighterId: activePerkDef.fighterId,
      name: activePerkDef.name,
      shortSummary: activePerkDef.shortSummary,
      accentColor: activePerkDef.accentColor,
      resonanceNearbyCount,
      hasBrazenBluff: activePerkDef.hasBrazenBluff,
      showsTacticalEye: activePerkDef.showsHazardTimingOverlay,
    },
    characterLocations,
    transitionBanner,
    nearbyInteractable,
    activeNotice: state.activeNotice
      ? {
          id: state.activeNotice.id,
          title: state.activeNotice.title,
          body: state.activeNotice.body,
        }
      : null,
    activeDialogue: state.activeDialogue
      ? {
          ...state.activeDialogue,
          lines: state.activeDialogue.lines,
        }
      : null,
    encounterAlert,
    activeEncounterModal,
    activeActivity: ((): ExplorationActivityHudSnapshot | null => {
      const act = state.activeActivity;
      if (!act) return null;
      const def = getExplorationActivityById(act.id);
      const best = state.explorationProgress.activityBestTimesMs[act.id] ?? null;
      const charBest =
        state.explorationProgress.activityBestTimesByCharMs[act.id]?.[
          state.player.avatarId
        ] ?? null;
      const elapsedMs = Math.round((act.elapsedFrames / 60) * 1000);
      return {
        id: act.id,
        title: def.title,
        kind: def.kind,
        accentColor: def.accentColor,
        status: act.status,
        completedCount: act.completedCount,
        totalCount: act.totalCount,
        elapsedMs,
        remainingSeconds: Math.ceil(act.remainingFrames / 60),
        bestTimeMs: best,
        characterBestTimeMs: charBest,
        isNewBestTime: act.isNewBestTime,
        isNewCharacterBest: act.isNewCharacterBest,
        medalThresholds: { ...def.medalThresholds },
        liveMedalTier:
          act.status === 'failed'
            ? null
            : evaluateActivityMedal(elapsedMs, def.medalThresholds),
        earnedMedal: act.earnedMedal,
        isNewMedal: act.isNewMedal,
        poundsAwarded: act.poundsAwarded,
        objectiveHint: def.objectiveHint,
      };
    })(),
    activeErrands: buildActiveErrandSummaries(state.explorationProgress),
    activeDiscovery: state.activeDiscovery ? { ...state.activeDiscovery } : null,
    playerX: Math.round(state.player.x),
    playerY: Math.round(state.player.y),
    grounded: state.player.grounded,
    isTransitioning: state.transition !== null,
    fastTravelOpen: state.fastTravelOpen,
    transitMode: state.transitMode,
    characterSwitcherOpen: state.characterSwitcherOpen,
    worldMapOpen: state.worldMapOpen,
    policeCaseBoardOpen: state.policeCaseBoardOpen,
    arcadeHighScoreBoardOpen: state.arcadeHighScoreBoardOpen,
    activeShopId: state.activeShopId,
    clawMachineOpen: state.clawMachineOpen,
    keepsakeShelfOpen: state.keepsakeShelfOpen,
    discoveredAreaIds: [...state.discoveredAreaIds],
    persistedBrokenSetPieces: { ...state.persistedBrokenSetPieces },
    persistedRelayStates: { ...state.persistedRelayStates },
    activeDestinationLocationId: state.activeDestinationLocationId,
    activeWayfinderTarget: state.activeWayfinderTarget
      ? { ...state.activeWayfinderTarget }
      : null,
    navigationSummary: computeMinimapNavigationState(state).summary,
    navigationArrivalNotice: state.navigationArrivalNotice
      ? { ...state.navigationArrivalNotice }
      : null,
    explorationProgress: {
      pounds: state.explorationProgress.pounds,
      lifetimePoundsEarned: state.explorationProgress.lifetimePoundsEarned,
      unlockedMoneyMilestones: [...state.explorationProgress.unlockedMoneyMilestones],
      fieldGuideStamps: [...state.explorationProgress.fieldGuideStamps],
      totalStamps: ALL_FIELD_GUIDE_STAMPS.length,
      visitedExplorationAreaIds: [...state.explorationProgress.visitedExplorationAreaIds],
      totalExplorationAreas: ALL_EXPLORATION_AREA_IDS.length,
      discoveredSecretIds: [...state.explorationProgress.discoveredSecretIds],
      completedActivityIds: [...state.explorationProgress.completedActivityIds],
      activityBestTimesMs: { ...state.explorationProgress.activityBestTimesMs },
      activityBestTimesByCharMs: Object.fromEntries(
        Object.entries(state.explorationProgress.activityBestTimesByCharMs).map(
          ([k, v]) => [k, { ...v }]
        )
      ),
      activityMedals: { ...state.explorationProgress.activityMedals },
      errandProgress: Object.fromEntries(
        Object.entries(state.explorationProgress.errandProgress).map(([k, v]) => [
          k,
          {
            stage: v.stage,
            completed: v.completed,
            ...(v.flags ? { flags: [...v.flags] } : {}),
          },
        ])
      ),
      completedEncounterIds: [...state.explorationProgress.completedEncounterIds],
      persistedRelayStates: { ...state.explorationProgress.persistedRelayStates },
      persistedBrokenSetPieces: {
        ...state.explorationProgress.persistedBrokenSetPieces,
      },
      worldFlags: { ...state.explorationProgress.worldFlags },
      ownedKeepsakeIds: [...state.explorationProgress.ownedKeepsakeIds],
      ownedPlushieIds: [...state.explorationProgress.ownedPlushieIds],
      snackInventory: { ...state.explorationProgress.snackInventory },
      giftedNpcSnacks: Object.fromEntries(
        Object.entries(state.explorationProgress.giftedNpcSnacks).map(([k, v]) => [
          k,
          [...v],
        ])
      ),
      seenQuietMomentIds: [...state.explorationProgress.seenQuietMomentIds],
      seenDynamicEventIds: [...(state.explorationProgress.seenDynamicEventIds ?? [])],
      participatedEventDayKeys: [
        ...(state.explorationProgress.participatedEventDayKeys ?? []),
      ],
      npcMemories: Object.fromEntries(
        Object.entries(state.explorationProgress.npcMemories ?? {}).map(([npcId, rec]) => [
          npcId,
          rec
            ? {
                talkCount: rec.talkCount,
                lastTalkDay: rec.lastTalkDay,
                ...(rec.lastAvatarId ? { lastAvatarId: rec.lastAvatarId } : {}),
                metAreaIds: [...rec.metAreaIds],
                mentionedMemoryIds: [...rec.mentionedMemoryIds],
                ...(rec.sparCount !== undefined ? { sparCount: rec.sparCount } : {}),
                ...(rec.lastSparOutcome ? { lastSparOutcome: rec.lastSparOutcome } : {}),
                ...(rec.lastSparDay !== undefined ? { lastSparDay: rec.lastSparDay } : {}),
                ...(rec.lastMemoryCalloutDay !== undefined
                  ? { lastMemoryCalloutDay: rec.lastMemoryCalloutDay }
                  : {}),
                ...(rec.playfulNudgeCount !== undefined
                  ? { playfulNudgeCount: rec.playfulNudgeCount }
                  : {}),
                ...(rec.lastPlayfulNudgeDay !== undefined
                  ? { lastPlayfulNudgeDay: rec.lastPlayfulNudgeDay }
                  : {}),
              }
            : rec,
        ])
      ),
      toast: state.explorationToast
        ? {
            id: state.explorationToast.id,
            title: state.explorationToast.title,
            subtitle: state.explorationToast.subtitle,
            accentColor: state.explorationToast.accentColor,
          }
        : null,
    },
    worldTime: buildWorldTimeSnapshot(state.worldMinutes, state.worldDay),
    worldWeather: resolveExplorationWeather({
      worldDay: state.worldDay,
      worldMinutes: state.worldMinutes,
      areaId: state.areaId,
      explicitWorldWeather: state.worldWeather,
    }),
    activeAreaEvent: (() => {
      const evt = getActiveDynamicEventForArea({
        areaId: state.areaId,
        worldDay: state.worldDay,
        worldMinutes: state.worldMinutes,
        discoveredAreaIds: state.discoveredAreaIds,
        storyBlocking: Boolean(state.story.activeScene || state.story.activeChase),
      });
      if (!evt) return null;
      const dayKey = getDynamicEventDayKey(evt.id, state.worldDay);
      return {
        id: evt.id,
        areaId: evt.areaId,
        title: evt.title,
        subtitle: evt.subtitle,
        promptText: evt.promptText,
        accentColor: evt.accentColor,
        hostNpcId: evt.hostNpcId,
        participatedToday: (
          state.explorationProgress.participatedEventDayKeys ?? []
        ).includes(dayKey),
      };
    })(),
    activeWorldEvents: resolveActiveDynamicEvents({
      worldDay: state.worldDay,
      worldMinutes: state.worldMinutes,
      discoveredAreaIds: state.discoveredAreaIds,
      participatedEventDayKeys: state.explorationProgress.participatedEventDayKeys,
    }),
    postGameUnlocked: isPostGameUnlocked(state.story),
    postGameTheaterOpen: state.postGameTheaterOpen,
    postGameProgress: state.postGameProgress,
    waffleSprint: state.waffleSprint ? { ...state.waffleSprint } : null,
    story: {
      activeMissionId: activeMission?.id ?? null,
      activeMissionNumber: activeMission?.missionNumber ?? null,
      activeMissionAct: activeMission?.act ?? null,
      totalCampaignMissions: TOTAL_CAMPAIGN_MISSIONS,
      activeMissionTitle: activeMission?.title ?? null,
      activeLeadFighterId: effectiveLeadId,
      activeLeadFighterName: effectiveLeadId
        ? getColouriteById(effectiveLeadId).name
        : null,
      needsLeadSwitch: Boolean(
        effectiveLeadId && state.player.avatarId !== effectiveLeadId
      ),
      isStepLeadHandoff,
      objectiveText: activeStep?.objectiveText ?? null,
      objectiveAreaId: activeStep?.areaId ?? null,
      objectiveAreaLabel: activeStep ? getExplorationArea(activeStep.areaId).name : null,
      inObjectiveArea: Boolean(activeStep && activeStep.areaId === state.areaId),
      objectives,
      completedOptionalCount,
      totalOptionalCount,
      missionFailure: state.story.missionFailure
        ? { ...state.story.missionFailure }
        : null,
      activeWorldPhase,
      preMissionClueLabel: areaStaging.preMissionClue?.label ?? null,
      storyDifficulty: state.story.storyDifficulty,
      sandboxUnlockAllMissions: state.story.sandboxUnlockAllMissions,
      activeCompanions,
      missionUnlocks,
      retryCue: state.story.retryCue ? { ...state.story.retryCue } : null,
      nextMissionId: nextMission?.id ?? null,
      nextMissionTitle: nextMission?.title ?? null,
      nextMissionLeadId: nextMission?.leadFighterId ?? null,
      nextMissionLeadName: nextMission
        ? getColouriteById(nextMission.leadFighterId).name
        : null,
      completedMissionIds: [...state.story.completedMissionIds],
      completedSideMissionIds: [...state.story.completedSideMissionIds],
      completedActNumbers,
      act1Completed,
      act2Completed: act2Completed || act2BatchCompleted,
      act2BatchCompleted: act2Completed || act2BatchCompleted,
      act3Part1Completed,
      act3Completed,
      act4Completed,
      act5Completed,
      campaignCompleted,
      isReplayRun: state.story.isReplayRun,
      act2WorldShiftActive: isAct2WorldShiftArea(state.areaId, act1Completed),
      activeScene:
        activeSceneRt && effectiveBeat
          ? {
              sceneId: activeSceneRt.scene.id,
              episodeLabel: activeSceneRt.scene.episodeLabel,
              sceneTitle: activeSceneRt.scene.sceneTitle,
              beatIndex: activeSceneRt.beatIndex,
              totalBeats: activeSceneRt.scene.beats.length,
              visibleBeatNumber,
              visibleTotalBeats,
              hasMoreIncludedBeats,
              beat: effectiveBeat,
              autoAdvance: activeSceneRt.autoAdvance,
              willLaunchSpar: Boolean(activeSceneRt.pendingSpar),
              sparOpponentId: activeSceneRt.pendingSpar?.opponentId ?? null,
              awaitingChoice,
              selectedChoiceId: activeSceneRt.selectedChoiceId,
              choiceResponseIndex: activeSceneRt.choiceResponseIndex,
              choiceBranchRemaining: activeSceneRt.choiceResponseQueue.length,
              activeChoiceOutcomeTag: state.story.pendingChoiceOutcomeTag,
              activeSparModifier:
                activeSceneRt.pendingSpar?.matchModifier ??
                state.story.pendingStepSparModifier ??
                null,
            }
          : null,
      activeSwitchSequence: (() => {
        const swRt = state.story.activeSwitchSequence;
        const spec = activeStep?.switchSequence;
        if (!swRt || !spec || swRt.sequenceId !== spec.id) return null;
        return {
          sequenceId: spec.id,
          label: spec.label,
          completedCount: swRt.completedNodeIds.length,
          totalCount: spec.nodes.length,
          errorFlashing: swRt.errorFlashFrames > 0,
        };
      })(),
      activeChase: ((): ExplorationStoryChaseHud | null => {
        const chase = state.story.activeChase;
        if (!chase) return null;
        const { spec, actor } = chase;
        const laneStart = Math.min(spec.playerStartX, spec.actorStartX);
        const laneEnd = spec.finishX;
        const laneSpan = Math.max(1, Math.abs(laneEnd - laneStart));
        const origin = spec.direction > 0 ? laneStart : Math.max(spec.playerStartX, spec.actorStartX);
        const progressRatio = Math.max(
          0,
          Math.min(1, ((state.player.x - origin) * spec.direction) / laneSpan)
        );
        const actorProgressRatio = Math.max(
          0,
          Math.min(1, ((actor.x - origin) * spec.direction) / laneSpan)
        );
        const gapPx = Math.hypot(state.player.x - actor.x, (state.player.y - actor.y) * 0.62);
        return {
          id: spec.id,
          mode: spec.mode,
          title: spec.title,
          objectiveLabel: spec.objectiveLabel,
          accentColor: spec.accentColor,
          actorId: spec.actorId,
          actorName: spec.actorName,
          actorColor: spec.actorColor,
          status: chase.status,
          failReason: chase.failReason,
          remainingSeconds: Math.max(0, Math.ceil(chase.remainingFrames / 60)),
          progressRatio,
          actorProgressRatio,
          gapMeters: Math.max(0, Math.round(gapPx / 28)),
          banter: chase.activeBanter
            ? {
                id: chase.activeBanter.id,
                speakerName: chase.activeBanter.speakerName,
                speakerColor: chase.activeBanter.speakerColor,
                line: chase.activeBanter.line,
              }
            : null,
        };
      })(),
      pendingBranchCue:
        state.story.pendingChoiceOutcomeTag ||
        state.story.pendingStepSparModifier ||
        state.story.pendingStepSparOpponentId
          ? {
              tag:
                state.story.pendingChoiceOutcomeTag ??
                (state.story.pendingStepSparOpponentId
                  ? `vs ${getColouriteById(state.story.pendingStepSparOpponentId).name}`
                  : state.story.pendingStepSparModifier
                    ? formatMatchModifierLabel(state.story.pendingStepSparModifier)
                    : 'Branch Active'),
              modifier: state.story.pendingStepSparModifier,
              opponentName: state.story.pendingStepSparOpponentId
                ? getColouriteById(state.story.pendingStepSparOpponentId).name
                : null,
            }
          : null,
      journalOpen: state.story.journalOpen,
      storyToast: state.story.storyToast
        ? {
            id: state.story.storyToast.id,
            title: state.story.storyToast.title,
            subtitle: state.story.storyToast.subtitle,
            accentColor: state.story.storyToast.accentColor,
          }
        : null,
    },
  };
}
