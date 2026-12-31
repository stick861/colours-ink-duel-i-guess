import { ArenaTheme, FighterId, MatchModifier } from '../engine/types';
import type { WorldTimeSnapshot } from './worldTime';
import type { PostGameSaveData, WaffleCupSprintRuntime } from './postGame';

export type RandomEncounterId =
  | 'waffle_stand_rush'
  | 'route16_bus_delay'
  | 'hallway_contraband_sweep'
  | 'brick_yard_challenge'
  | 'rainbow_mart_wotsits_spill'
  | 'arcade_highscore_dispute'
  | 'desert_duel_ambush'
  | 'loose_potion_containment'
  | 'fountain_waterslide_pitch'
  | 'shopping_centre_vip_queue'
  | 'civic_broadcast_interruption'
  | 'market_lane_lantern_mixup'
  | 'forest_trailhead_survey'
  | 'forest_creek_stray_parcel'
  | 'forest_glade_sparring_scout'
  | 'police_doughnut_break'
  | 'hospital_lost_and_found'
  | 'forest_signpost_scramble'
  | 'forest_echoing_clearing'
  | 'forest_windswept_survey_note';

export type EncounterPropVisual =
  | 'waffle_rush'
  | 'bus_delay'
  | 'contraband_sweep'
  | 'brick_yard_duel'
  | 'wotsits_spill'
  | 'arcade_dispute'
  | 'desert_ambush'
  | 'loose_potion'
  | 'fountain_petition'
  | 'vip_velvet_rope'
  | 'broadcast_mic_rig'
  | 'lantern_crate_cart'
  | 'woodland_sketch_kit'
  | 'creek_parcel_crate'
  | 'glade_training_camp'
  | 'police_doughnut_box'
  | 'hospital_lost_found_box'
  | 'forest_scrambled_signpost'
  | 'forest_echo_stone_ring'
  | 'forest_survey_cairn_note';

export interface EncounterPhysicalPresenceRequirement {
  /**
   * 'area_resident': Requires the resolved Colourite NPC to be physically present in state.npcs in this area.
   * 'visiting_actor': Renders the resolved Colourite NPC physically beside the encounter prop while active
   *                   (strictly blocked if that character is the active player, already in state.npcs, or departed/pinned elsewhere).
   */
  mode: 'area_resident' | 'visiting_actor';
  npcId: ColouriteNpcId;
  fallbackNpcByPlayer?: Partial<Record<FighterId, ColouriteNpcId>>;
  /** Horizontal offset from enc.x for drawing a visiting actor beside the encounter props */
  offsetX?: number;
  mood?: ColouriteMood;
}

export interface EncounterChoice {
  id: string;
  label: string;
  triggersSpar?: boolean;
  /** Optional multi-stage follow-up stage ID; when set, picking this choice advances the conversation instead of resolving immediately. */
  nextStageId?: string;
  /** Optional Phase 2 Red Option R1 perk gate: only visible/selectable when active character has hasBrazenBluff === true. */
  requiresBrazenBluff?: boolean;
  /** First-time completion reward in £ (5..15 range for random encounters). */
  rewardPounds?: number;
  /** Optional persistent world flag recorded in ExplorationSaveData.worldFlags upon resolving this choice. */
  worldFlag?: string;
  /** Concise player-facing summary shown when a persistent world flag or outcome note is logged. */
  worldFlagNote?: string;
  outcomeSpeakerName: string;
  outcomeSpeakerColor: string;
  outcomeSpeakerOverrides?: Partial<
    Record<FighterId, { name: string; color: string }>
  >;
  outcomeTitle: string;
  outcomeText: string;
  characterOutcomes?: Partial<Record<FighterId, string>>;
}

export interface EncounterStageDefinition {
  id: string;
  speakerName?: string;
  speakerRole?: string;
  speakerColor?: string;
  speakerOverrides?: Partial<
    Record<FighterId, { name: string; role: string; color: string }>
  >;
  defaultPrompt: string;
  characterPrompts?: Partial<Record<FighterId, string>>;
  choices: EncounterChoice[];
}

export interface RandomEncounterDefinition {
  id: RandomEncounterId;
  areaId: AreaId;
  title: string;
  locationTag: string;
  alertText: string;
  promptText: string;
  accentColor: string;
  propVisual: EncounterPropVisual;
  x: number;
  y: number;
  interactRange: number;
  lifetimeFrames: number;
  physicalPresence?: EncounterPhysicalPresenceRequirement;
  sparConfig?: {
    defaultOpponentId: FighterId;
    fallbackOpponentId: FighterId;
    arenaTheme: ArenaTheme;
  };
  speakerName: string;
  speakerRole: string;
  speakerColor: string;
  speakerOverrides?: Partial<
    Record<FighterId, { name: string; role: string; color: string }>
  >;
  defaultIntro: string;
  characterIntros: Partial<Record<FighterId, string>>;
  choices: EncounterChoice[];
  /** Optional multi-stage follow-up nodes keyed by stage ID. */
  stages?: Record<string, EncounterStageDefinition>;
}

export interface EncounterResolvedOutcome {
  choiceId: string;
  title: string;
  speakerName: string;
  speakerColor: string;
  text: string;
  poundsAwarded?: number;
  alreadyRewarded?: boolean;
  worldFlagNote?: string;
  usedBrazenBluff?: boolean;
}

export interface ActiveWorldEncounter {
  id: RandomEncounterId;
  areaId: AreaId;
  x: number;
  y: number;
  spawnedFrame: number;
  remainingFrames: number;
  maxFrames: number;
  alertFrames: number;
  engaged: boolean;
  resolved: boolean;
  currentStageId: string | null;
  stageIndex: number;
  resolvedActorNpcId: ColouriteNpcId | null;
  usedBrazenBluff?: boolean;
  resolvedOutcome: EncounterResolvedOutcome | null;
}

export interface EncounterHudModal {
  id: RandomEncounterId;
  title: string;
  locationTag: string;
  accentColor: string;
  speakerName: string;
  speakerRole: string;
  speakerColor: string;
  introText: string;
  stageNumber: number;
  totalStages: number;
  choices: Array<{
    id: string;
    label: string;
    triggersSpar: boolean;
    isBrazenBluff: boolean;
  }>;
  sparOpponentId: FighterId | null;
  sparArenaTheme: ArenaTheme | null;
  resolvedOutcome: EncounterResolvedOutcome | null;
}

export type AreaId =
  | 'greens_living_room'
  | 'greens_house_upstairs'
  | 'greens_house_third_floor'
  | 'greens_front_yard'
  | 'greens_back_garden'
  | 'greens_basement'
  | 'greens_garage'
  | 'bedroom_green'
  | 'bedroom_blue'
  | 'bedroom_orange'
  | 'bedroom_black'
  | 'bedroom_purple'
  | 'bedroom_pink'
  | 'bedroom_shared_west'
  | 'bedroom_shared_east'
  | 'neighbourhood_street'
  | 'school_grounds'
  | 'school_hallway'
  | 'classroom_year10'
  | 'classroom_year13'
  | 'classroom_detention'
  | 'town_centre'
  | 'town_hall'
  | 'rainbow_mart'
  | 'the_arcade'
  | 'sandy_desert'
  | 'turquoises_lab'
  | 'forest_edge_trail'
  | 'forest_creek_crossing'
  | 'forest_deep_woods'
  | 'forest_hollow_grotto'
  | 'forest_sunlit_glade'
  | 'forest_pine_ridge'
  | 'downtown_shopping_centre'
  | 'downtown_civic_boulevard'
  | 'downtown_market_lane'
  | 'downtown_rooftops'
  | 'downtown_police_station'
  | 'downtown_hospital_grounds'
  | 'downtown_hospital_reception';

export type AreaVisualTheme = AreaId;

export type TransitMode = 'car' | 'bus';

export type ColouriteNpcId =
  | FighterId
  | 'turquoise'
  | 'cyan'
  | 'rose'
  | 'yellow'
  | 'purple'
  | 'pink'
  | 'gold'
  | 'magenta'
  | 'brown'
  | 'silver'
  | 'teal'
  | 'bronze'
  | 'maroon'
  | 'olive'
  | 'aquamarine'
  | 'charcoal'
  | 'coral'
  | 'grey';

export type ColouriteMood =
  | 'neutral'
  | 'happy'
  | 'smug'
  | 'annoyed'
  | 'nervous'
  | 'intense'
  | 'chill'
  | 'focused';

export type ColouriteAccessory =
  | 'none'
  | 'waffle_apron'
  | 'judge_collar'
  | 'phone_tiktok'
  | 'headband'
  | 'lab_clipboard'
  | 'press_mic'
  | 'tax_folder';

export interface DialogueLine {
  speakerId: ColouriteNpcId;
  speakerName: string;
  speakerColor: string;
  mood: ColouriteMood;
  text: string;
}

export interface ColouriteNpcDefinition {
  id: ColouriteNpcId;
  name: string;
  role: string;
  color: string;
  accentColor: string;
  heightScale: number;
  hasLashes: boolean;
  hollowHead?: boolean;
  accessory?: ColouriteAccessory;
  defaultMood: ColouriteMood;
  /** Defined for the 6 Core Playable Colourites */
  playableFighterId?: FighterId;
  areaId: AreaId;
  anchorX: number;
  anchorY: number;
  defaultFacing: 1 | -1;
  /** Safe horizontal pacing distance from anchorX (0 = stationary at canon post) */
  paceRadius: number;
  paceSpeed: number;
  interactRange: number;
  defaultLines: DialogueLine[];
  speakerOverrides?: Partial<Record<FighterId, DialogueLine[]>>;
}

export type CharacterLifecycleMode =
  | 'stationary'
  | 'in_scene'
  | 'following'
  | 'traveling_to_point'
  | 'leaving_area'
  | 'in_transit'
  | 'arriving'
  | 'waiting'
  | 'departed';

export interface StoryCharacterDirective {
  id: ColouriteNpcId;
  /** Narrative action to execute immediately when this scene ends */
  mode: 'stay' | 'follow_player' | 'travel_to_point' | 'leave_to_area' | 'depart';
  /** Target world X inside the current area when mode === 'travel_to_point' */
  targetX?: number;
  /** Movement speed in px/frame for autonomous travel */
  speed?: number;
  /** Target area when mode === 'leave_to_area' (walks to real connected exit toward it) */
  destinationAreaId?: AreaId;
  /** Final settled world X inside destinationAreaId */
  destinationX?: number;
  destinationFacing?: 1 | -1;
  /** Mood to adopt while executing the directive */
  mood?: ColouriteMood;
  /** Optional narrative reason when mode === 'depart' */
  reason?: string;
}

export interface StoryCharacterContinuityRecord {
  id: ColouriteNpcId;
  areaId: AreaId;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  facing: 1 | -1;
  mode: CharacterLifecycleMode;
  mood: ColouriteMood;
  companionSlot?: number;
  targetX?: number | null;
  travelSpeed?: number;
  destinationAreaId?: AreaId | null;
  destinationX?: number | null;
  destinationFacing?: 1 | -1 | null;
  onArrivalMode?: 'stationary' | 'waiting' | 'departed' | null;
  transitFramesRemaining?: number;
  transitTicksRemaining?: number;
  /** True when established by an active mission/scene so the character persists across steps */
  storyPinned: boolean;
  sourceMissionId?: StoryMissionId | null;
  departureReason?: string;
}

export interface ExplorationNpcRuntime {
  id: ColouriteNpcId;
  x: number;
  y: number;
  vx: number;
  vy?: number;
  grounded?: boolean;
  running?: boolean;
  facing: 1 | -1;
  walkCycle: number;
  moveBlend: number;
  paceDir: 1 | -1;
  pauseFrames: number;
  blinkTimer: number;
  isBlinking: boolean;
  mood: ColouriteMood;
  lifecycleMode?: CharacterLifecycleMode;
  targetX?: number | null;
  /** Update 2D.5 Phase 1: Optional scheduled anchor X & pace radius when visiting a non-home area */
  anchorXOverride?: number;
  paceRadiusOverride?: number;
  /** Update 2D.5 Phase 2: Active autonomous character-to-character interaction state */
  ambientInteractionId?: string | null;
  ambientPose?: StoryActorPose;
  ambientPoseFrame?: number;
  ambientReaction?: StoryListenerReaction;
  ambientReactionFrame?: number;
  ambientBubbleText?: string | null;
  ambientBubbleAlpha?: number;
  /** Update 2D.6: Active slapstick physical reaction runtime (purely harmless, zero health/damage) */
  physicalReaction?: NpcPhysicalReactionRuntime | null;
  /** Present when this NPC is temporarily staged by a pre-mission or active story step */
  storyStaging?: {
    missionId: StoryMissionId;
    phase: 'pre_mission' | 'active_mission';
    anchorX: number;
    paceRadius: number;
    clueTint?: string;
  };
}

export type PhysicalInteractionKind = 'nudge' | 'sprint_bump';
export type PhysicalReactionTier = 1 | 2 | 3;

export interface NpcPhysicalReactionRuntime {
  initiatorId: FighterId;
  kind: PhysicalInteractionKind;
  tier: PhysicalReactionTier;
  lineId: string;
  bubbleText: string;
  mood: ColouriteMood;
  pose: StoryActorPose;
  listenerReaction: StoryListenerReaction;
  frame: number;
  durationFrames: number;
  recoilVx: number;
  hopVy: number;
  hopTriggered: boolean;
  stepAwayTargetX: number | null;
  stepAwaySpeed: number;
  stepAwayDone: boolean;
  previousMood: ColouriteMood;
  squashX: number;
  squashY: number;
}

export interface NpcPhysicalEscalationTracker {
  count: number;
  lastHitFrame: number;
  recentLineIds: string[];
}

export interface PlayerNudgeActionRuntime {
  activeFrames: number;
  totalFrames: number;
  cooldownFrames: number;
  pose: StoryActorPose;
  connectedNpcId: ColouriteNpcId | null;
  impactPuffX: number;
  impactPuffY: number;
  impactPuffColor: string;
  impactPuffFrames: number;
}

export type AmbientInteractionPhase = 'approaching' | 'conversing' | 'wrapping_up';

export interface AmbientConversationBeat {
  speaker: ColouriteNpcId;
  text: string;
  mood: ColouriteMood;
  listenerMood?: ColouriteMood;
  pose?: StoryActorPose;
  listenerReaction?: StoryListenerReaction;
  durationFrames?: number;
}

export interface AmbientConversationScript {
  id: string;
  pair: readonly [ColouriteNpcId, ColouriteNpcId];
  areas?: readonly AreaId[];
  periods?: readonly ('morning' | 'afternoon' | 'evening' | 'night')[];
  weathers?: readonly import('../engine/types').ArenaWeather[];
  beats: readonly AmbientConversationBeat[];
}

export interface ActiveAmbientInteractionRuntime {
  id: string;
  scriptId: string;
  pairKey: string;
  areaId: AreaId;
  npcAId: ColouriteNpcId;
  npcBId: ColouriteNpcId;
  meetX: number;
  targetAX: number;
  targetBX: number;
  stationaryA: boolean;
  stationaryB: boolean;
  phase: AmbientInteractionPhase;
  beats: readonly AmbientConversationBeat[];
  beatIndex: number;
  phaseFrames: number;
  approachFrames: number;
  stuckFramesA: number;
  stuckFramesB: number;
  paused: boolean;
}

export interface ExplorationActiveDialogue {
  npcId: ColouriteNpcId;
  npcName: string;
  npcRole: string;
  npcColor: string;
  lines: DialogueLine[];
  lineIndex: number;
  playableFighterId: FighterId | null;
  canSwap: boolean;
  canSpar: boolean;
  /** Optional Phase 4 NPC Errand lifecycle hook fired when finishing this conversation */
  errandAction?: {
    errandId: ExplorationErrandId;
    kind: 'offer' | 'reminder' | 'turn_in';
    title: string;
    rewardPounds: number;
    accentColor: string;
  };
  /** Update 2D.3 Phase 3: Eligible held snacks not yet gifted to this NPC */
  giftOptions?: Array<{
    snackId: SnackId;
    label: string;
    heldCount: number;
    accentColor: string;
  }>;
  /** Update 2D.5 Phase 4: Subtle context when an NPC is recalling a persistent shared memory */
  memoryContext?: NpcMemoryContext;
}

export type WorldMapLocationId =
  | 'loc_greens_house'
  | 'loc_oak_lane'
  | 'loc_forest_edge'
  | 'loc_forest_creek'
  | 'loc_forest_deep_woods'
  | 'loc_forest_pine_ridge'
  | 'loc_forest_sunlit_glade'
  | 'loc_colours_high'
  | 'loc_town_centre'
  | 'loc_rainbow_mart'
  | 'loc_shopping_centre'
  | 'loc_civic_precinct'
  | 'loc_market_lane'
  | 'loc_downtown_rooftops'
  | 'loc_police_station'
  | 'loc_hospital_grounds'
  | 'loc_the_arcade'
  | 'loc_town_hall'
  | 'loc_sandy_desert'
  | 'loc_turquoises_lab';

export interface NavigationArrivalNotice {
  locationId: WorldMapLocationId;
  locationName: string;
  remainingFrames: number;
}

export type MinimapDirectionCue = 'left' | 'right' | 'up' | 'down' | 'here';

export type MinimapZoomMode = 'close' | 'wide';

export type WayfinderManeuverKind =
  | 'start'
  | 'walk'
  | 'jump'
  | 'drop'
  | 'interact'
  | 'target';

export type PersistedWayfinderTarget =
  | {
      kind: 'location';
      locationId: WorldMapLocationId;
    }
  | {
      kind: 'area';
      locationId: WorldMapLocationId;
      areaId: AreaId;
    }
  | {
      kind: 'point';
      locationId: WorldMapLocationId;
      areaId: AreaId;
      x: number;
      y: number;
      label: string;
    };

export interface MinimapNavigationSummary {
  destinationLocationId: WorldMapLocationId;
  destinationName: string;
  destinationShortName: string;
  status: 'routing' | 'arrived' | 'unreachable';
  hopCount: number;
  nextAreaId: AreaId | null;
  nextAreaName: string | null;
  nextExitLabel: string | null;
  direction: MinimapDirectionCue;
  distancePx: number | null;
  blockedReason: string | null;
  /** Update 2D.4: Extended Wayfinder metadata */
  targetKind?: 'location' | 'area' | 'point';
  targetAreaId?: AreaId | null;
  nextCueText?: string | null;
  nextManeuver?: WayfinderManeuverKind;
  usedShortcutCount?: number;
  totalDistancePx?: number | null;
  routeAreaCount?: number;
}

export type CarFastTravelZoneId =
  | 'oak_school'
  | 'forest'
  | 'town_centre'
  | 'downtown'
  | 'desert';

export interface FastTravelDestination {
  id: string;
  label: string;
  subtitle: string;
  areaId: AreaId;
  spawn: AreaSpawnPoint;
  carZoneId?: CarFastTravelZoneId;
}

export type ColliderType = 'solid' | 'platform';

export interface SolidCollider {
  id: string;
  label: string;
  type: ColliderType;
  /** Left edge in world pixels */
  x: number;
  /** Top edge in world pixels (floor is 0, upward is negative) */
  y: number;
  width: number;
  height: number;
}

export interface AreaSubZone {
  id: string;
  name: string;
  startX: number;
  endX: number;
}

export interface AreaSpawnPoint {
  x: number;
  y: number;
  facing: 1 | -1;
}

export interface InteractableObject {
  id: string;
  label: string;
  promptText: string;
  /** World X center of the interactable */
  x: number;
  /** World Y anchor for prompt display (negative is above floor) */
  y: number;
  /** Feet Y elevation where the player should stand to interact (defaults to area.floorY) */
  anchorY?: number;
  /** Maximum horizontal distance from player center to trigger prompt */
  range: number;
  /** Optional vertical tolerance above/below anchorY */
  maxVerticalDelta?: number;
  actionKind:
    | 'notice'
    | 'exit_placeholder'
    | 'transition'
    | 'fast_travel'
    | 'bus_travel'
    | 'police_board'
    | 'arcade_high_scores'
    | 'shop'
    | 'claw_machine'
    | 'keepsake_shelf'
    | 'quiet_moment'
    | 'rest_spot';
  /** Shop identifier when actionKind === 'shop' */
  shopId?: ShopId;
  /** Quiet moment identifier when actionKind === 'quiet_moment' */
  quietMomentId?: QuietMomentId;
  noticeTitle: string;
  noticeBody: string;
  /** Destination area when actionKind === 'transition' */
  targetAreaId?: AreaId;
  /** Destination spawn coordinates when actionKind === 'transition' */
  targetSpawn?: AreaSpawnPoint;
  /** When true, stores current area & doorway location so the destination exit returns cleanly */
  recordReturnPoint?: boolean;
  /** Optional explicit return point stored when recordReturnPoint is true */
  returnSpawn?: AreaSpawnPoint;
  /** When true, returns to the previously stored returnPoint (falling back to targetAreaId/targetSpawn) */
  useReturnPoint?: boolean;
  /** Optional destructible set-piece ID in the same area that must be broken before this interactable unlocks */
  requiresBrokenSetPieceId?: string;
}

export interface AreaExit {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Null for placeholder exits not yet connected (e.g. Front Door, Back Garden Door) */
  targetAreaId: AreaId | null;
  targetSpawnX?: number;
  targetSpawnY?: number;
  targetFacing?: 1 | -1;
  /** Optional destructible set-piece ID in the same area that must be broken before this exit is passable */
  requiresBrokenSetPieceId?: string;
}

export type WorldSetPieceKind =
  | 'toggle_relay'
  | 'destructible_prop'
  | 'reactive_hazard';

export type SetPieceVisualTheme =
  | 'breaker_box'
  | 'street_switch'
  | 'court_lever'
  | 'desert_pylon'
  | 'cardboard_stack'
  | 'wooden_barricade'
  | 'crate_stack'
  | 'sandstone_cairn'
  | 'steam_vent'
  | 'static_surge'
  | 'security_beam'
  | 'sand_geyser'
  | 'timber_winch'
  | 'leech_mud'
  | 'dry_root_barricade';

export interface WorldSetPieceColliderSpec extends SolidCollider {
  /** 'when_active' = collider exists while relay is active (bridges); 'when_idle' = exists while idle (retractable barriers) */
  activeWhen: 'when_active' | 'when_idle';
}

export interface WorldSetPieceDefinition {
  id: string;
  label: string;
  kind: WorldSetPieceKind;
  visual: SetPieceVisualTheme;
  /** World X center */
  x: number;
  /** Base / feet Y coordinate (0 = floor, negative = elevated surface) */
  y: number;
  width: number;
  height: number;
  accentColor: string;
  /** Interaction radius for toggle_relay / destructible_prop */
  interactRange?: number;
  /** Optional vertical tolerance for elevated set pieces */
  maxVerticalDelta?: number;
  /** Optional custom prompt text while idle/intact */
  promptText?: string;
  /** Optional custom prompt text while relay is active */
  activePromptText?: string;
  /** Optional auto-reset cooldown frames for toggle_relay once activated */
  cooldownFrames?: number;
  /** When true, a toggled toggle_relay retains its active state across area transitions in the current session */
  persistRelayAcrossVisits?: boolean;
  /** When true, a destructible_prop retains its broken state across area transitions in the current session */
  persistBrokenAcrossVisits?: boolean;
  /** Dynamic platform or barrier toggled by a toggle_relay */
  linkedCollider?: WorldSetPieceColliderSpec;
  /** Reactive hazard ID suppressed while this toggle_relay is active */
  suppressesHazardId?: string;
  /** Hit points for destructible_prop (default 2) */
  maxHp?: number;
  /** Whether sprinting into a destructible_prop damages/shatters it on contact */
  sprintSmashable?: boolean;
  /** Minimum sprintBlend threshold for sprint-dash shatter (default 0.55) */
  sprintBlendThreshold?: number;
  /** Damage applied on sprint-dash contact (defaults to maxHp for clean dash-through) */
  sprintDamage?: number;
  /** Solid collider active while destructible_prop is unbroken */
  blockingCollider?: SolidCollider;
  /** Deterministic hazard telegraph duration in frames */
  telegraphFrames?: number;
  /** Deterministic hazard active duration in frames */
  activeFrames?: number;
  /** Deterministic hazard cooldown duration in frames */
  hazardCooldownFrames?: number;
  /** Optional starting cycle offset in frames */
  cycleOffsetFrames?: number;
  /** World-space danger bounds checked during reactive_hazard 'active' phase */
  hazardBounds?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  /** Non-lethal horizontal knockback velocity on active hazard contact */
  recoilVx?: number;
  /** Non-lethal upward knockback hop velocity on active hazard contact */
  recoilVy?: number;
}

export type RelayRuntimeStatus = 'idle' | 'active';
export type HazardPhase = 'telegraph' | 'active' | 'cooldown' | 'suppressed';

export interface WorldSetPieceRuntime {
  id: string;
  kind: WorldSetPieceKind;
  relayStatus: RelayRuntimeStatus;
  relayRemainingFrames: number;
  hp: number;
  maxHp: number;
  broken: boolean;
  hitFlashFrames: number;
  hazardPhase: HazardPhase;
  hazardCycleFrame: number;
  hazardPhaseProgress: number;
  hazardRecoilCooldownFrames: number;
}

export interface WorldSetPieceParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  color: string;
  outline: string;
  life: number;
  maxLife: number;
  shape: 'chip' | 'spark' | 'puff';
}

/**
 * A single piecewise-linear ground segment in world coordinates.
 * Upward is negative Y, downward is positive Y (matching `AreaDefinition.floorY`).
 * Valid segments satisfy finite coordinates and `x2 >= x1`.
 */
export interface TerrainSegment {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
}

/**
 * Optional vertical camera world-Y clamp bounds for tall or multi-tier areas.
 * Upward is negative Y, downward is positive Y (`minY <= maxY`).
 */
export interface AreaCameraBounds {
  minY: number;
  maxY: number;
}

export interface AreaDefinition {
  id: AreaId;
  name: string;
  subtitle: string;
  theme: AreaVisualTheme;
  /** Optional viewport outer backdrop color behind walls/sky (defaults to dark walnut #3B200E) */
  backdropColor?: string;
  worldWidth: number;
  worldHeight: number;
  floorY: number;
  ceilingY: number;
  wallThickness: number;
  spawn: AreaSpawnPoint;
  subZones?: AreaSubZone[];
  solids: SolidCollider[];
  interactables: InteractableObject[];
  exits: AreaExit[];
  setPieces?: WorldSetPieceDefinition[];
  /** Optional piecewise-linear ground surface profile; falls back to flat `floorY` when omitted */
  groundProfile?: TerrainSegment[];
  /** Optional vertical camera world-Y clamp bounds for tall or multi-tier areas */
  cameraBounds?: AreaCameraBounds;
  /** Optional vertical camera follow offset/bias (world Y units, negative looks higher) */
  verticalFollowBias?: number;
}

export interface SavedCharacterLocation {
  areaId: AreaId;
  x: number;
  y: number;
  facing: 1 | -1;
}

export interface ExplorationReturnPoint {
  areaId: AreaId;
  x: number;
  y: number;
  facing: 1 | -1;
}

export interface ExplorationTransitionState {
  phase: 'fade_out' | 'fade_in';
  frame: number;
  durationFrames: number;
  targetAreaId: AreaId;
  targetSpawn: AreaSpawnPoint;
  pendingReturnPoint: ExplorationReturnPoint | null;
  clearReturnPoint: boolean;
  /** Defined during GTA V-style character switching to swap active fighter at fade midpoint */
  targetAvatarId?: FighterId;
  /** Optional sleek transition banner shown during character switching */
  bannerText?: string;
  bannerColor?: string;
  /** Optional story mission opening scene to launch right after a GTA-style lead switch completes */
  startStoryMissionSceneOnArrive?: StoryMissionId;
}

export interface ExplorationInputState {
  left: boolean;
  right: boolean;
  down: boolean;
  sprint: boolean;
  jump: boolean;
  jumpPressed: boolean;
  interactPressed: boolean;
  /** Update 2D.6: Deliberate playful nudge / poke action (KeyF) */
  nudgePressed?: boolean;
}

export interface ExplorationExpressionState {
  /** Smooth 0..1 focus intensity (0 = idle deadpan, ~0.28 = walk, 1 = sprint focus) */
  focus: number;
  /** Smooth 0..1 airborne intensity during jump/fall */
  airborne: number;
  /** Smooth -1..+1 vertical gaze/exertion direction (+1 ascending jump, -1 falling, 0 grounded) */
  airDir: number;
  /** Smooth 0..1 brief landing impact brace that decays cleanly back to neutral */
  landImpact: number;
  /** Update 2D.9 (B3): True during a brief natural periodic blink */
  isBlinking?: boolean;
}

export interface ExplorationPlayerState {
  avatarId: FighterId;
  /** Visual render scale multiplier applied to the shared combat fighter rig */
  scale: number;
  x: number;
  /** Feet Y coordinate (0 = floor, negative = above floor) */
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  facing: 1 | -1;
  grounded: boolean;
  sprinting: boolean;
  /** Smooth 0..1 transition between standing idle and horizontal locomotion */
  moveBlend: number;
  /** Smooth 0..1 transition between walking and sprinting momentum/posture */
  sprintBlend: number;
  coyoteFrames: number;
  jumpBufferFrames: number;
  airJumpsRemaining: number;
  maxAirJumps: number;
  doubleJumpCueFrames: number;
  doubleJumpCueX: number;
  doubleJumpCueY: number;
  swapCueFrames: number;
  dropThroughFrames: number;
  walkCycle: number;
  landingSquashFrames: number;
  /** Update 2D.9 (B1): Brief turnaround/skid lean countdown when reversing momentum */
  turnaroundFrames?: number;
  turnaroundDir?: 1 | -1;
  /** Update 2D.9 (B3): Periodic eye blink countdown & active flag */
  blinkTimer?: number;
  isBlinking?: boolean;
  standingOnId: string | null;
  expression: ExplorationExpressionState;
  /** Update 2D.6: Transient playful nudge animation & lineless impact puff */
  nudgeAction?: PlayerNudgeActionRuntime;
}

export interface ExplorationCameraState {
  /** World X coordinate at the center of the camera viewport */
  x: number;
  /** World Y vertical bias */
  y: number;
  zoom: number;
}

export interface ExplorationNotice {
  id: string;
  interactableId: string;
  title: string;
  body: string;
  remainingFrames: number;
  maxFrames: number;
}

export type StoryActNumber = 1 | 2 | 3 | 4 | 5;

export type StoryDifficulty = 'relaxed' | 'standard' | 'hard';

export type StoryWorldPhase = 'pre_mission' | 'active_mission' | 'post_mission';

export type StoryFlagValue = string | boolean | number;

export type M13HouseStance = 'house_united' | 'house_strained' | 'unrecorded';

export type StoryMissionId =
  | 'm1_rent_day_static_shock'
  | 'm2_dont_touch_glowing_thing'
  | 'm3_uncalibrated_test'
  | 'm4_by_the_book'
  | 'm5_not_my_problem'
  | 'm6_power_surge_dunes'
  | 'm7_emergency_lab_briefing'
  | 'm8_detention_lockdown'
  | 'm9_claw_machine_heist'
  | 'm10_jail_orb_interference'
  | 'm11_feedback_burnout'
  | 'm12_prism_fracture'
  | 'm13_house_meeting_for_real'
  | 'm14_route_16_blitz'
  | 'm15_order_in_the_court'
  | 'm16_two_against_the_dunes'
  | 'm17_core_meltdown'
  | 'm18_full_spectrum_finale'
  | 'm19_quiet_hours'
  | 'm20_badge_and_interference'
  | 'm21_blind_spot'
  | 'm22_double_exposure'
  | 'm23_moss_and_static'
  | 'm24_hollow_signal'
  | 'm25_when_colours_fade'
  | 'm26_quiet_exit'
  | 'm27_blackout_sprint'
  | 'm28_unbonded'
  | 'm29_masterminds_echo'
  | 'm30_full_spectrum';

export interface StoryWorldActorStageSpec {
  id: ColouriteNpcId;
  areaId: AreaId;
  x: number;
  y: number;
  facing: 1 | -1;
  mood: ColouriteMood;
  paceRadius?: number;
}

export interface StoryPreMissionClueSpec {
  id: string;
  areaId: AreaId;
  x: number;
  y: number;
  range: number;
  label: string;
  promptText: string;
  accentColor: string;
}

export interface StoryWorldStagingDefinition {
  missionId: StoryMissionId;
  preMissionClue: StoryPreMissionClueSpec;
  preMissionActors: StoryWorldActorStageSpec[];
  activeStepActors: Record<string, StoryWorldActorStageSpec[]>;
  aftermathMoodOverrides: Partial<Record<AreaId, Partial<Record<ColouriteNpcId, ColouriteMood>>>>;
}

export interface StoryRetryCue {
  missionId: StoryMissionId;
  stepId: string;
  promptText: string;
  areaLabel: string;
}

export type StorySideMissionId =
  | 'relay_neighbourhood'
  | 'relay_school'
  | 'relay_mart'
  | 'relay_town_hall'
  | 'relay_desert_outpost'
  | 'relay_lab_catwalk';

export type StoryPortraitEmotion =
  | 'neutral'
  | 'angry'
  | 'nervous'
  | 'excited'
  | 'smug';

export type StoryActorGesture =
  | 'none'
  | 'hands_on_hips'
  | 'orb_twirl'
  | 'rulebook_point'
  | 'crimson_flare'
  | 'composed_back'
  | 'nervous_bounce'
  | 'intercom_wave';

export type StoryComicPopup =
  | 'none'
  | 'alert'
  | 'question'
  | 'anger'
  | 'sparks'
  | 'sweat';

export type StoryBeatFx =
  | 'none'
  | 'shockwave'
  | 'violet_sparks'
  | 'static_flicker'
  | 'crimson_flare';

export type StoryActorPose =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'land_crouch'
  | 'point_accuse'
  | 'cross_arms'
  | 'shrug'
  | 'facepalm'
  | 'shock_jolt'
  | 'rage_shake'
  | 'recoil'
  | 'laugh_cackle'
  | 'battle_stance'
  | 'clash_lunge'
  | 'casual_poke';

export type StoryActorMoveStyle = 'walk' | 'run' | 'dash' | 'hop' | 'slide';

export type StoryActorEntranceMode = 'side_run' | 'side_dash' | 'drop_in' | 'hop_in';

export type StoryActorExitMode =
  | 'dash_left'
  | 'dash_right'
  | 'flee_left'
  | 'flee_right'
  | 'hop_out';

export interface StoryComicCalloutSpec {
  text: string;
  color?: string;
  accentColor?: string;
  offsetX?: number;
  offsetY?: number;
  scale?: number;
}

export interface StoryComicCalloutRuntime {
  text: string;
  x: number;
  y: number;
  color: string;
  accentColor: string;
  scale: number;
  rotation: number;
  life: number;
  maxLife: number;
}

export interface StoryImpactRingRuntime {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export type StoryListenerReaction =
  | 'none'
  | 'double_take'
  | 'nervous_fidget'
  | 'head_turn'
  | 'lean_in'
  | 'recoil_step';

export interface StoryStageDustPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface StoryStageActorSpec {
  id: ColouriteNpcId;
  offsetX: number;
  facing: 1 | -1;
  mood?: ColouriteMood;
  gesture?: StoryActorGesture;
  entranceOffsetX?: number;
  entranceMoveStyle?: StoryActorMoveStyle;
  /** Optional entrance mode on Beat 0 (e.g. drop_in from above or high-speed side_dash) */
  initialEntranceMode?: StoryActorEntranceMode;
  /** Keep actor hidden offstage until a later beat triggers enter */
  startsOffstage?: boolean;
  /** Explicitly marks a remote/comms-only speaker who must never spawn physically in the scene */
  remote?: boolean;
}

export interface StoryFlagPredicate {
  key: string;
  equals?: StoryFlagValue;
  notEquals?: StoryFlagValue;
  oneOf?: StoryFlagValue[];
  exists?: boolean;
}

export type StoryFlagCondition =
  | StoryFlagPredicate
  | { allOf: StoryFlagCondition[] }
  | { anyOf: StoryFlagCondition[] };

export interface StoryBeatChoice {
  id: string;
  label: string;
  sublabel?: string;
  tone?: 'calm' | 'bold';
  /** Optional conditional gate evaluated via getEffectiveStoryFlag */
  requiredStoryFlag?: StoryFlagCondition;
  /** Immediate follow-up response beat displayed right after selecting this choice */
  responseBeat: StoryCutsceneBeat;
  /** Optional additional follow-up beats played in sequence for multi-beat branching paths */
  followUpBeats?: StoryCutsceneBeat[];
  /** Optional MatchModifier override applied to this mission's upcoming spar */
  sparModifierOverride?: MatchModifier;
  /** Optional opponent override for choice-reactive duels */
  sparOpponentOverride?: FighterId;
  /** Optional short label describing the tangible branch consequence shown in HUD/tests */
  choiceOutcomeTag?: string;
  /** Optional canonical story flags written by this choice (canonical on first run, transient during replay) */
  setsStoryFlags?: Record<string, StoryFlagValue>;
  /** Optional mission-scoped temporary flags written strictly for the active mission run (never persisted) */
  setsMissionFlags?: Record<string, StoryFlagValue>;
  /** When true, ends the active scene cleanly after this choice's response/follow-up beats finish */
  skipRemainingSceneBeats?: boolean;
}

export type StoryBeatDelivery = 'local' | 'intercom' | 'radio';

export interface StoryCutsceneBeat {
  speakerId: ColouriteNpcId;
  speakerName: string;
  speakerRole: string;
  speakerColor: string;
  /** Explicit delivery channel: 'local' (on-location) vs 'intercom' / 'radio' (remote comms only) */
  delivery?: StoryBeatDelivery;
  isIntercom?: boolean;
  emotion: StoryPortraitEmotion;
  mood: ColouriteMood;
  stageDirection: string;
  line: string;
  /** Optional conditional gate evaluated via getEffectiveStoryFlag */
  requiredStoryFlag?: StoryFlagCondition;
  /** Optional negative conditional gate: skips this beat when the condition matches */
  skipIfStoryFlag?: StoryFlagCondition;
  /** Marks this beat as an optional scene beat */
  optional?: boolean;
  /** Optional mission-scoped temporary flags set when this beat plays (never persisted) */
  setsMissionFlags?: Record<string, StoryFlagValue>;
  /** Optional flag-reactive dialogue override evaluated via getEffectiveStoryFlag */
  lineByFlag?: {
    key: string;
    variants: Record<string, string>;
    fallback?: string;
  };
  /** Optional flag-reactive stage direction override evaluated via getEffectiveStoryFlag */
  stageDirectionByFlag?: {
    key: string;
    variants: Record<string, string>;
    fallback?: string;
  };
  gesture?: StoryActorGesture;
  popup?: StoryComicPopup;
  fx?: StoryBeatFx;
  durationFrames?: number;
  /** Optional camera micro-shake impulse in pixels for impacts, slams, or shock jolts */
  cameraShake?: number;
  /** Optional per-beat camera zoom target for close-ups or wide ensemble staging */
  cameraZoom?: number;
  /** Optional explicit camera focus actor override */
  cameraFocusId?: ColouriteNpcId;
  /** Optional signed X camera pan offset for tracking reveals or wide beats */
  cameraPanOffsetX?: number;
  /** Optional smooth camera pan/zoom interpolation speed (default 0.1) */
  cameraPanSpeed?: number;
  /** Optional cartoon hit-stop impact micro-freeze frames (typically 3-6 frames) */
  hitStopFrames?: number;
  /** Optional bold comic-book starburst impact callout (e.g. WHAM!, ZAP!, BOOM!, SNAP!) */
  impactCallout?: StoryComicCalloutSpec;
  /** Optional branching choices presented on this beat in Story Theater */
  choices?: StoryBeatChoice[];
  /** Optional explicit mood/gesture/movement/pose/impact overrides for actors on stage */
  actorStates?: Partial<
    Record<
      ColouriteNpcId,
      {
        mood?: ColouriteMood;
        gesture?: StoryActorGesture;
        popup?: StoryComicPopup;
        facing?: 1 | -1;
        offsetX?: number;
        moveStyle?: StoryActorMoveStyle;
        pose?: StoryActorPose;
        reaction?: StoryListenerReaction;
        hop?: boolean;
        /** Explicit mid-scene entrance (sprint/dash from offscreen or drop in from above) */
        enter?: StoryActorEntranceMode;
        /** Explicit mid-scene exit (dash/flee/hop cleanly off-frame) */
        exit?: StoryActorExitMode;
        /** Signed knockback displacement (clamped safely within area bounds) */
        knockbackX?: number;
        /** Upward launch impulse for knockback / slam arcs (negative = upward) */
        launchVy?: number;
        /** Triggers heavy slam landing squash, shockwave ring, dust burst & camera shake */
        slam?: boolean;
        /** Optional brief hit-stop micro-freeze before releasing knockback launch */
        hitStopFrames?: number;
        /** Optional comic starburst callout anchored directly at this actor */
        callout?: StoryComicCalloutSpec;
      }
    >
  >;
}

export interface StorySceneDefinition {
  id: string;
  episodeLabel: string;
  sceneTitle: string;
  actors: StoryStageActorSpec[];
  beats: StoryCutsceneBeat[];
  cameraZoom?: number;
  /** Explicit post-scene character continuity & autonomous travel directives */
  postSceneDirectives?: StoryCharacterDirective[];
  /** When true, hides the exploration player avatar during cutaway/flashback scenes where they are absent */
  hidePlayerAvatar?: boolean;
}

export interface StorySparSpec {
  opponentId: FighterId;
  arenaTheme: ArenaTheme;
  isBoss?: boolean;
  bossPhase2Enabled?: boolean;
  bossTitle?: string;
  bossHpMult?: number;
  bossDamageMult?: number;
  matchModifier?: MatchModifier;
}

export type StoryChaseMode = 'pursuit' | 'escape';

export type StoryChaseStatus = 'active' | 'won' | 'failed';

export type StoryChaseFailReason =
  | 'target_escaped'
  | 'caught_by_pursuer'
  | 'time_expired';

export interface StoryChaseBanterCue {
  id: string;
  /** 0..1 progress threshold along the chase lane */
  triggerProgress?: number;
  /** Trigger when distance between player and chase actor drops under this pixel gap */
  triggerGapUnder?: number;
  speakerId: ColouriteNpcId;
  speakerName: string;
  speakerColor: string;
  line: string;
  durationFrames?: number;
}

export interface StoryChaseRouteHop {
  /** World X coordinate where the chase actor executes a deterministic leap */
  triggerX: number;
  /** Upward velocity impulse (negative = up, e.g. -12.6) */
  jumpVy: number;
  /** Optional vertical band guard so the actor only hops from expected height */
  minY?: number;
  maxY?: number;
}

export interface StoryChaseSpec {
  id: string;
  mode: StoryChaseMode;
  title: string;
  objectiveLabel: string;
  actorId: ColouriteNpcId;
  actorName: string;
  actorColor: string;
  accentColor: string;
  /** +1 chasing/escaping east, -1 west */
  direction: 1 | -1;
  playerStartX: number;
  playerStartY: number;
  actorStartX: number;
  actorStartY: number;
  finishX: number;
  catchRadius: number;
  timeLimitFrames: number;
  baseSpeed: number;
  minSpeed: number;
  maxSpeed: number;
  routeHops?: StoryChaseRouteHop[];
  banterCues?: StoryChaseBanterCue[];
}

export interface StoryChaseTrailParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  width: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'dust' | 'ribbon';
}

export interface StoryChaseActorRuntime {
  id: ColouriteNpcId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  facing: 1 | -1;
  grounded: boolean;
  sprinting: boolean;
  moveBlend: number;
  sprintBlend: number;
  walkCycle: number;
  landingSquashFrames: number;
  jumpCooldownFrames: number;
  firedHopIndices: number[];
}

export interface ActiveStoryChaseRuntime {
  missionId: StoryMissionId;
  stepId: string;
  spec: StoryChaseSpec;
  status: StoryChaseStatus;
  failReason: StoryChaseFailReason | null;
  elapsedFrames: number;
  remainingFrames: number;
  actor: StoryChaseActorRuntime;
  triggeredBanterIds: string[];
  activeBanter: {
    id: string;
    speakerId: ColouriteNpcId;
    speakerName: string;
    speakerColor: string;
    line: string;
    remainingFrames: number;
    maxFrames: number;
  } | null;
  trailParticles: StoryChaseTrailParticle[];
  pendingSpar: StorySparSpec | null;
  postChaseScene: StorySceneDefinition | null;
  anchorX: number;
  anchorY: number;
  retryCount: number;
}

export interface ExplorationStoryChaseHud {
  id: string;
  mode: StoryChaseMode;
  title: string;
  objectiveLabel: string;
  accentColor: string;
  actorId: ColouriteNpcId;
  actorName: string;
  actorColor: string;
  status: StoryChaseStatus;
  failReason: StoryChaseFailReason | null;
  remainingSeconds: number;
  progressRatio: number;
  actorProgressRatio: number;
  gapMeters: number;
  banter: {
    id: string;
    speakerName: string;
    speakerColor: string;
    line: string;
  } | null;
}

export interface StoryOptionalObjectiveSpec {
  id: string;
  label: string;
  areaId: AreaId;
  x: number;
  y: number;
  range: number;
  promptText: string;
  markerLabel: string;
  accentColor?: string;
  requiredStoryFlag?: StoryFlagCondition;
  scene?: StorySceneDefinition;
  /** Mission-scoped temporary flags written on completion (never persisted to canonical StorySaveData) */
  setsMissionFlags?: Record<string, StoryFlagValue>;
  completionToast?: string;
}

export interface StoryOptionalEncounterSpec {
  id: string;
  label: string;
  areaId: AreaId;
  x: number;
  y: number;
  range: number;
  promptText: string;
  markerLabel: string;
  accentColor?: string;
  requiredStoryFlag?: StoryFlagCondition;
  introScene: StorySceneDefinition;
  spar?: StorySparSpec;
  postWinScene?: StorySceneDefinition;
  postLossScene?: StorySceneDefinition;
  setsMissionFlagsOnWin?: Record<string, StoryFlagValue>;
  setsMissionFlagsOnLoss?: Record<string, StoryFlagValue>;
}

export type StoryObjectiveStatus = 'active' | 'completed' | 'failed' | 'skipped';

export interface StoryMissionObjectiveRuntime {
  id: string;
  label: string;
  areaId: AreaId;
  optional: boolean;
  kind: 'main' | 'optional_objective' | 'optional_encounter';
  status: StoryObjectiveStatus;
  progress: number;
  targetCount: number;
}

export type StoryMissionFailureReason =
  | 'spar_defeat'
  | 'chase_failed'
  | 'objective_failed'
  | 'time_expired'
  | 'detected'
  | 'aborted';

export interface StoryMissionFailureState {
  missionId: StoryMissionId;
  stepId: string;
  reason: StoryMissionFailureReason;
  title: string;
  detail: string;
  retryable: boolean;
}

export interface StoryMissionTransitionPlan {
  kind: 'next_step' | 'complete_mission';
  nextStepIndex: number | null;
  nextStepId: string | null;
  requiresAreaChange: boolean;
  requiresLeadSwitch: boolean;
  targetAreaId: AreaId | null;
  targetLeadId: FighterId | null;
  skippedStepIds: string[];
}

export interface StorySwitchSequenceNode {
  id: string;
  /** Required 1-based activation order (e.g. 1, 2, 3) */
  orderIndex: number;
  label: string;
  x: number;
  y: number;
  range: number;
  /** Optional vertical reach tolerance (defaults to 105px) */
  maxVerticalDelta?: number;
  accentColor: string;
}

export interface StorySwitchHazardSpec {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Total periodic cycle length in 60fps frames */
  periodFrames: number;
  /** Amber telegraph duration immediately before the active surge window */
  telegraphFrames: number;
  /** Active electrical surge window duration in frames */
  activeFrames: number;
  /** Optional cycle phase offset so multiple conduits stagger cleanly */
  phaseOffsetFrames?: number;
  /** Non-lethal horizontal knockback velocity on contact */
  recoilVx?: number;
  /** Non-lethal upward hop recoil velocity on contact (negative = upward) */
  recoilVy?: number;
  /** Brief stun duration in frames after contact */
  stunFrames?: number;
  accentColor?: string;
}

export interface StorySwitchSequenceSpec {
  id: string;
  /** Short HUD & objective label (e.g. 'Rooftop Breakers') */
  label: string;
  /** Optional interaction prompt verb prefix (defaults to 'Flip') */
  promptPrefix?: string;
  /** Physical switch nodes belonging exclusively to this mission step */
  nodes: StorySwitchSequenceNode[];
  /** Reset progress to 0 when activated out of order (defaults to true) */
  resetOnWrongOrder?: boolean;
  /** Optional mission-scoped physical electrical surge hazards */
  hazards?: StorySwitchHazardSpec[];
}

export interface ActiveStorySwitchSequenceRuntime {
  missionId: StoryMissionId;
  stepId: string;
  sequenceId: string;
  /** Ordered IDs of nodes activated in the current attempt */
  completedNodeIds: string[];
  totalNodes: number;
  /** Remaining red error-flash frames following an incorrect press or hazard reset */
  errorFlashFrames: number;
  /** Node ID that triggered the most recent incorrect-order flash */
  errorNodeId: string | null;
  /** Remaining brief stun frames after physical electrical hazard contact */
  hazardStunFrames: number;
  /** Per-hazard recoil cooldown frames to avoid consecutive-frame re-triggers */
  hazardCooldownFrames: Record<string, number>;
  /** Mission-scoped elapsed frame counter driving periodic hazard cycles */
  elapsedFrames: number;
}

export interface StoryMissionStep {
  id: string;
  objectiveText: string;
  areaId: AreaId;
  x: number;
  y: number;
  range: number;
  promptText: string;
  markerLabel: string;
  accentColor: string;
  /** Optional conditional gate evaluated via getEffectiveStoryFlag; skipped cleanly when false */
  requiredStoryFlag?: StoryFlagCondition;
  /** Optional mission-scoped temporary flags set when this step completes */
  setsMissionFlagsOnComplete?: Record<string, StoryFlagValue>;
  /** Optional mid-mission GTA V-style character handoff to a different playable fighter */
  switchLeadToFighterId?: FighterId;
  /** Characters accompanying the player as active followers during this step */
  companions?: ColouriteNpcId[];
  scene: StorySceneDefinition;
  /** Optional playable 2D chase/pursuit sequence launched seamlessly after `scene` */
  chase?: StoryChaseSpec;
  /** Optional short scene played immediately upon winning `chase` before spar or next step */
  postChaseScene?: StorySceneDefinition;
  triggersSpar?: StorySparSpec;
  postSparScene?: StorySceneDefinition;
  /** Optional mission-scoped physical ordered switch sequence (reusable across Act IV & V) */
  switchSequence?: StorySwitchSequenceSpec;
  /** Optional non-blocking objectives available during this step */
  optionalObjectives?: StoryOptionalObjectiveSpec[];
  /** Optional non-blocking encounters/duels available during this step */
  optionalEncounters?: StoryOptionalEncounterSpec[];
}

export interface StoryMissionDefinition {
  id: StoryMissionId;
  missionNumber: number;
  totalCampaignMissions: number;
  act: StoryActNumber;
  title: string;
  subtitle: string;
  leadFighterId: FighterId;
  startAreaId: AreaId;
  startSpawn: AreaSpawnPoint;
  openingScene: StorySceneDefinition;
  steps: StoryMissionStep[];
  /** Optional separate post-credits scene played after mission completion & save persistence */
  postCreditsScene?: StorySceneDefinition;
  /** Optional cutaway area for postCreditsScene (restores previous area when scene closes) */
  postCreditsAreaId?: AreaId;
  /** Optional anchor X inside postCreditsAreaId */
  postCreditsAnchorX?: number;
  /** Optional anchor Y inside postCreditsAreaId */
  postCreditsAnchorY?: number;
}

export interface StoryRoadmapEntry {
  missionNumber: number;
  act: StoryActNumber;
  title: string;
  leadFighterId: FighterId;
  summary: string;
}

export interface StorySideMissionDefinition {
  id: StorySideMissionId;
  act?: StoryActNumber;
  title: string;
  subtitle: string;
  areaId: AreaId;
  areaLabel: string;
  x: number;
  y: number;
  range: number;
  promptText: string;
  scene: StorySceneDefinition;
}

export interface StoryMissionRegistryEntry {
  id: StoryMissionId;
  missionNumber: number;
  act: StoryActNumber;
  title: string;
  leadFighterId: FighterId;
  /** Playable mission definition when implemented; null for registered-upcoming missions */
  definition: StoryMissionDefinition | null;
}

export interface StoryActRegistryEntry {
  actNumber: StoryActNumber;
  roman: 'I' | 'II' | 'III' | 'IV' | 'V';
  title: string;
  accentColor: string;
  missionRangeLabel: string;
  missionIds: StoryMissionId[];
  missions: StoryMissionRegistryEntry[];
  playableMissions: StoryMissionDefinition[];
}

export interface StorySaveData {
  version: 2;
  activeMissionId: StoryMissionId | null;
  activeStepIndex: number;
  startedMissionIds: StoryMissionId[];
  completedMissionIds: StoryMissionId[];
  completedSideMissionIds: StorySideMissionId[];
  completedActNumbers: StoryActNumber[];
  act1Completed: boolean;
  act2Completed: boolean;
  act3Completed: boolean;
  act4Completed: boolean;
  act5Completed: boolean;
  storyDifficulty: StoryDifficulty;
  /** Persistent canonical narrative flags (never overwritten by replay runs) */
  storyFlags: Record<string, StoryFlagValue>;
  /** Persistent canonical branch choices recorded on first playthrough */
  canonicalChoiceHistory: Record<string, string>;
  /** Preserved campaign statistics */
  totalStorySparsWon?: number;
  lastCompletedMissionId?: StoryMissionId | null;
  /** Update 0C: Optional backward-compatible list of discovered AreaIds */
  discoveredAreaIds?: AreaId[];
  /** Update 2B.1: Optional backward-compatible marked World Map destination */
  activeDestinationLocationId?: WorldMapLocationId | null;
}

/** Input shape accepted by sanitizeStorySaveData for lossless v1 -> v2 migration */
export type StorySaveDataInput =
  | (Omit<Partial<StorySaveData>, 'version'> & { version?: 1 | 2 })
  | null
  | undefined;

export interface StoryStageActorRuntime {
  id: ColouriteNpcId;
  x: number;
  y: number;
  targetX: number;
  groundY: number;
  vx: number;
  vy: number;
  grounded: boolean;
  visible: boolean;
  exiting: boolean;
  knockbackActive: boolean;
  slamPending: boolean;
  pendingLaunchVx: number;
  pendingLaunchVy: number;
  facing: 1 | -1;
  targetFacing: 1 | -1;
  moveStyle: StoryActorMoveStyle;
  walkCycle: number;
  moveSpeedRatio: number;
  sprintBlend: number;
  squashX: number;
  squashY: number;
  landSquashFrames: number;
  pose: StoryActorPose;
  poseFrame: number;
  reaction: StoryListenerReaction;
  reactionFrame: number;
  mood: ColouriteMood;
  gesture: StoryActorGesture;
  popup: StoryComicPopup;
  isSpeaking: boolean;
}

export interface ActiveStorySceneRuntime {
  scene: StorySceneDefinition;
  missionId: StoryMissionId | null;
  sideMissionId: StorySideMissionId | null;
  phase:
    | 'opening'
    | 'step'
    | 'post_chase'
    | 'post_spar'
    | 'side_relay'
    | 'optional_objective'
    | 'optional_encounter'
    | 'optional_encounter_post'
    | 'standalone';
  stepId: string | null;
  optionalObjectiveId?: string | null;
  optionalEncounterId?: string | null;
  anchorX: number;
  anchorY: number;
  beatIndex: number;
  beatFrame: number;
  hitStopFrames: number;
  autoAdvance: boolean;
  actors: StoryStageActorRuntime[];
  dustPuffs: StoryStageDustPuff[];
  comicCallouts: StoryComicCalloutRuntime[];
  impactRings: StoryImpactRingRuntime[];
  cameraShakeFrames: number;
  cameraShakeMagnitude: number;
  cameraShakeX: number;
  cameraShakeY: number;
  targetCameraZoom: number;
  cameraFocusId: ColouriteNpcId | null;
  cameraPanOffsetX: number;
  cameraPanSpeed: number;
  pendingSpar: StorySparSpec | null;
  selectedChoiceId: string | null;
  choiceResponseBeat: StoryCutsceneBeat | null;
  /** Remaining follow-up beats queued by a multi-beat StoryBeatChoice */
  choiceResponseQueue: StoryCutsceneBeat[];
  /** Index within the active choice branch (0 = responseBeat, 1+ = followUpBeats) */
  choiceResponseIndex: number;
  /** When true, finishes the scene right after the active choice response queue drains */
  skipRemainingAfterChoice?: boolean;
  /** Snapshot of transientReplayFlags at scene launch for clean scene replay rollback */
  sceneEntryTransientFlags?: Record<string, StoryFlagValue>;
  /** Snapshot of missionRuntimeFlags at scene launch for clean scene replay rollback */
  sceneEntryMissionFlags?: Record<string, StoryFlagValue>;
  /** Optional return area restored when a cutaway standalone/post-credits scene closes */
  returnAreaId?: AreaId;
  returnX?: number;
  returnY?: number;
}

export interface PendingStorySparState {
  missionId: StoryMissionId;
  stepId: string;
  spec: StorySparSpec;
  anchorX: number;
  anchorY: number;
  /** Present when this spar belongs to an optional encounter that does not gate main mission progression */
  optionalEncounterId?: string | null;
}

export interface ExplorationStoryState {
  activeMissionId: StoryMissionId | null;
  activeStepIndex: number;
  startedMissionIds: StoryMissionId[];
  completedMissionIds: StoryMissionId[];
  completedSideMissionIds: StorySideMissionId[];
  completedActNumbers: StoryActNumber[];
  act1Completed: boolean;
  act2Completed: boolean;
  act3Completed: boolean;
  act4Completed: boolean;
  act5Completed: boolean;
  storyDifficulty: StoryDifficulty;
  /** Persistent canonical narrative flags mirrored to StorySaveData */
  storyFlags: Record<string, StoryFlagValue>;
  /** Persistent canonical branch choices mirrored to StorySaveData */
  canonicalChoiceHistory: Record<string, string>;
  /** Preserved campaign statistics */
  totalStorySparsWon: number;
  lastCompletedMissionId: StoryMissionId | null;
  /** Runtime-only replay state — NEVER serialized into StorySaveData */
  isReplayRun: boolean;
  /** Runtime-only temporary flags selected during a replay — NEVER serialized into StorySaveData */
  transientReplayFlags: Record<string, StoryFlagValue>;
  /** Runtime-only mission-scoped temporary state separate from canonical decisions — NEVER serialized */
  missionRuntimeFlags: Record<string, StoryFlagValue>;
  /** Runtime-only optional objectives completed during the active mission run — NEVER serialized */
  completedOptionalObjectiveIds: string[];
  /** Runtime-only optional encounters won/completed during the active mission run — NEVER serialized */
  completedOptionalEncounterIds: string[];
  /** Runtime-only optional encounters lost/skipped during the active mission run — NEVER serialized */
  failedOptionalEncounterIds: string[];
  /** Runtime-only reusable mission failure state — NEVER serialized */
  missionFailure: StoryMissionFailureState | null;
  /** Runtime-only debug/sandbox unlock flag — ALWAYS false by default and never persisted into StorySaveData */
  sandboxUnlockAllMissions: boolean;
  retryCue: StoryRetryCue | null;
  /** Optional MatchModifier chosen during an earlier branching beat of the active mission */
  pendingStepSparModifier: MatchModifier | null;
  /** Optional opponent override chosen during an earlier branching beat of the active mission */
  pendingStepSparOpponentId: FighterId | null;
  /** Optional human-readable consequence tag from the active mission's branching choice */
  pendingChoiceOutcomeTag: string | null;
  activeScene: ActiveStorySceneRuntime | null;
  activeChase: ActiveStoryChaseRuntime | null;
  /** Runtime-only mission-scoped physical switch-sequence state — NEVER serialized into StorySaveData */
  activeSwitchSequence: ActiveStorySwitchSequenceRuntime | null;
  pendingSpar: PendingStorySparState | null;
  /** Set when a story cutscene finishes and requests launching a combat spar */
  requestedSparLaunch: PendingStorySparState | null;
  journalOpen: boolean;
  letterboxAlpha: number;
  cameraZoom: number;
  nearbyStoryWaypointId: string | null;
  nearbySideRelayId: StorySideMissionId | null;
  storyToast: {
    id: string;
    title: string;
    subtitle: string;
    accentColor: string;
    remainingFrames: number;
  } | null;
}

export interface ExplorationStorySceneHud {
  sceneId: string;
  episodeLabel: string;
  sceneTitle: string;
  beatIndex: number;
  totalBeats: number;
  visibleBeatNumber: number;
  visibleTotalBeats: number;
  hasMoreIncludedBeats: boolean;
  beat: StoryCutsceneBeat;
  autoAdvance: boolean;
  willLaunchSpar: boolean;
  sparOpponentId: FighterId | null;
  awaitingChoice: boolean;
  selectedChoiceId: string | null;
  choiceResponseIndex: number;
  choiceBranchRemaining: number;
  activeChoiceOutcomeTag: string | null;
  activeSparModifier: MatchModifier | null;
}

export interface ExplorationStoryHudSnapshot {
  activeMissionId: StoryMissionId | null;
  activeMissionAct: StoryActNumber | null;
  activeMissionNumber: number | null;
  totalCampaignMissions: number;
  activeMissionTitle: string | null;
  activeLeadFighterId: FighterId | null;
  activeLeadFighterName: string | null;
  needsLeadSwitch: boolean;
  isStepLeadHandoff: boolean;
  objectiveText: string | null;
  objectiveAreaId: AreaId | null;
  objectiveAreaLabel: string | null;
  inObjectiveArea: boolean;
  objectives: StoryMissionObjectiveRuntime[];
  completedOptionalCount: number;
  totalOptionalCount: number;
  missionFailure: StoryMissionFailureState | null;
  activeWorldPhase: StoryWorldPhase | null;
  preMissionClueLabel: string | null;
  storyDifficulty: StoryDifficulty;
  retryCue: StoryRetryCue | null;
  nextMissionId: StoryMissionId | null;
  nextMissionTitle: string | null;
  nextMissionLeadId: FighterId | null;
  nextMissionLeadName: string | null;
  completedMissionIds: StoryMissionId[];
  completedSideMissionIds: StorySideMissionId[];
  completedActNumbers: StoryActNumber[];
  act1Completed: boolean;
  act2Completed: boolean;
  act2BatchCompleted: boolean;
  act3Part1Completed: boolean;
  act3Completed: boolean;
  act4Completed: boolean;
  act5Completed: boolean;
  campaignCompleted: boolean;
  isReplayRun: boolean;
  act2WorldShiftActive: boolean;
  /** True only when the user explicitly toggled UNLOCK ALL MISSIONS — DEBUG / SANDBOX MODE */
  sandboxUnlockAllMissions: boolean;
  /** Currently active companion characters following the player */
  activeCompanions: Array<{
    id: ColouriteNpcId;
    name: string;
    color: string;
  }>;
  /** Per-mission linear unlock & prerequisite status derived from the campaign progression engine */
  missionUnlocks: Record<
    StoryMissionId,
    {
      unlocked: boolean;
      unlockedByProgression: boolean;
      completed: boolean;
      prerequisiteMissionNumber: number | null;
      prerequisiteTitle: string | null;
      prerequisiteLabel: string | null;
    }
  >;
  activeScene: ExplorationStorySceneHud | null;
  activeChase: ExplorationStoryChaseHud | null;
  /** Compact runtime-only switch-sequence indicator for the objective HUD when active */
  activeSwitchSequence: {
    sequenceId: string;
    label: string;
    completedCount: number;
    totalCount: number;
    errorFlashing: boolean;
  } | null;
  pendingBranchCue: {
    tag: string;
    modifier: MatchModifier | null;
    opponentName: string | null;
  } | null;
  journalOpen: boolean;
  storyToast: {
    id: string;
    title: string;
    subtitle: string;
    accentColor: string;
  } | null;
}

export type FieldGuideStampCategory =
  | 'districts'
  | 'activities'
  | 'discoveries'
  | 'encounters';

export type FieldGuideStampId =
  // Districts (5)
  | 'district_greens_home'
  | 'district_school'
  | 'district_town_outskirts'
  | 'district_forest'
  | 'district_downtown'
  // Activities & Errands (7)
  | 'activity_rooftop_sprint'
  | 'activity_pine_ridge_climb'
  | 'activity_crate_clear'
  | 'activity_relay_circuit'
  | 'errand_olive_receipts'
  | 'errand_bronze_flyers'
  | 'errand_silver_coffee'
  // Environmental Discoveries (8)
  | 'discovery_fireplace_form'
  | 'discovery_garage_sketches'
  | 'discovery_detention_tally'
  | 'discovery_lab_chalkboard'
  | 'discovery_grotto_carving'
  | 'discovery_ridge_viewfinder'
  | 'discovery_market_billboard'
  | 'discovery_rooftop_antenna'
  // Street Stories / Random Encounters (4)
  | 'encounter_first'
  | 'encounter_five'
  | 'encounter_ten'
  | 'encounter_fifteen';

export type MoneyMilestoneId =
  | 'milestone_25'
  | 'milestone_75'
  | 'milestone_150'
  | 'milestone_300';

export interface ErrandProgressRecord {
  stage: number;
  completed: boolean;
  flags?: string[];
}

/**
 * Update 2D.2 persistent exploration save data stored under its own key
 * (`colours_exploration_progress_v1`), strictly isolated from StorySaveData
 * (`colours_spectrum_leak_save_v1`) and combat records (`colours_fighter_records_v1`).
 */
export interface ExplorationSaveData {
  version: 1;
  pounds: number;
  lifetimePoundsEarned: number;
  unlockedMoneyMilestones: MoneyMilestoneId[];
  fieldGuideStamps: FieldGuideStampId[];
  visitedExplorationAreaIds: AreaId[];
  discoveredSecretIds: string[];
  completedActivityIds: string[];
  activityBestTimesMs: Record<string, number>;
  /** Update 2D.3 Phase 2: Individual personal-best times (ms) per activity and playable Colourite */
  activityBestTimesByCharMs: Record<string, Partial<Record<FighterId, number>>>;
  /** Update 2D.3 Phase 2: Highest medal tier earned per timed activity */
  activityMedals: Record<string, ActivityMedalTier>;
  errandProgress: Record<string, ErrandProgressRecord>;
  completedEncounterIds: RandomEncounterId[];
  persistedRelayStates: Record<string, boolean>;
  persistedBrokenSetPieces: Record<string, boolean>;
  worldFlags: Record<string, boolean>;
  /** Update 2D.3 Phase 3: Permanently owned keepsakes (9 total across 4 shops) */
  ownedKeepsakeIds: KeepsakeId[];
  /** Update 2D.3 Phase 3: Permanently owned Colourite plushies caught in the Claw Machine (6 total) */
  ownedPlushieIds: PlushieId[];
  /** Update 2D.3 Phase 3: Held snack inventory counts (capped per snack type) */
  snackInventory: Partial<Record<SnackId, number>>;
  /** Update 2D.3 Phase 3: Unique snacks already gifted per NPC (prevents repeat gift rewards/dialogue) */
  giftedNpcSnacks: Partial<Record<ColouriteNpcId, SnackId[]>>;
  /** Update 2D.3 Phase 4: Bedroom quiet moments experienced across Green's House (6 total) */
  seenQuietMomentIds: QuietMomentId[];
  /** Update 2D.4: Active Wayfinder destination target (location, specific sub-area, or same-area point) */
  activeWayfinderTarget?: PersistedWayfinderTarget | null;
  /** Update 2D.5 Phase 1: Persistent in-game clock minute of day (0..1439, default 630 = 10:30 AM) */
  worldMinutes?: number;
  /** Update 2D.5 Phase 1: Persistent in-game day counter (1-indexed, default 1) */
  worldDay?: number;
  /** Optional persistent Free Roam weather override (null/undefined = automatic schedule) */
  worldWeather?: import('../engine/types').ArenaWeather | null;
  /** Update 2D.5 Phase 2: Recent ambient conversation script IDs to prevent repetition across areas/reloads */
  ambientRecentScriptIds?: string[];
  /** Update 2D.5 Phase 2: Last absolute world minute per sorted pair key to preserve interaction cooldowns */
  ambientPairLastWorldMinute?: Record<string, number>;
  /** Update 2D.5 Phase 3: Recent `${eventId}@d${worldDay}` keys preventing same-day repeat event reward farming */
  participatedEventDayKeys?: string[];
  /** Update 2D.5 Phase 3: Distinct neighbourhood dynamic events witnessed or joined (optional living memory) */
  seenDynamicEventIds?: DynamicEventId[];
  /** Update 2D.5 Phase 4: Persistent per-NPC conversation, location, spar, and callback memory ledger */
  npcMemories?: Partial<Record<ColouriteNpcId, NpcMemoryRecord>>;
}

export type NpcMemoryFamiliarityTier = 'new' | 'acquainted' | 'familiar' | 'close';

export interface NpcMemoryContext {
  memoryId: string;
  label: string;
  familiarity: NpcMemoryFamiliarityTier;
}

export interface NpcMemoryRecord {
  talkCount: number;
  lastTalkDay: number;
  lastAvatarId?: FighterId;
  metAreaIds: AreaId[];
  mentionedMemoryIds: string[];
  lastMemoryCalloutDay?: number;
  sparCount?: number;
  lastSparOutcome?: 'win' | 'loss';
  lastSparDay?: number;
  /** Update 2D.6: Lightweight count of escalated playful teasing episodes (never penalizes familiarity) */
  playfulNudgeCount?: number;
  lastPlayfulNudgeDay?: number;
}

export type DynamicEventId =
  | 'evt_waffle_rush'
  | 'evt_market_tasting'
  | 'evt_arcade_showdown'
  | 'evt_mart_restock'
  | 'evt_fountain_busking'
  | 'evt_courtyard_kickabout'
  | 'evt_town_hall_notice'
  | 'evt_glade_fireflies'
  | 'evt_desert_stargaze'
  | 'evt_porch_lanterns';

export type DynamicEventVisualKind =
  | 'waffle_steam'
  | 'market_bunting'
  | 'arcade_crowd'
  | 'mart_crates'
  | 'fountain_lanterns'
  | 'courtyard_ball'
  | 'civic_bulletin'
  | 'glade_fireflies'
  | 'desert_stargaze'
  | 'porch_lanterns';

export interface DynamicEventHudSummary {
  id: DynamicEventId;
  areaId: AreaId;
  title: string;
  subtitle: string;
  promptText: string;
  accentColor: string;
  hostNpcId: ColouriteNpcId;
  participatedToday: boolean;
}

export type QuietMomentId =
  | 'moment_bedroom_green'
  | 'moment_bedroom_blue'
  | 'moment_bedroom_orange'
  | 'moment_bedroom_black'
  | 'moment_bedroom_purple'
  | 'moment_bedroom_pink';

export type ShopId =
  | 'rainbow_mart'
  | 'silvers_waffle_stand'
  | 'corals_market_stall'
  | 'arcade_prize_counter';

export type KeepsakeId =
  | 'keepsake_wotsits_tin'
  | 'keepsake_shopping_trolley_mini'
  | 'keepsake_waffle_mug'
  | 'keepsake_brass_whistle'
  | 'keepsake_paper_lantern'
  | 'keepsake_ceramic_teapot'
  | 'keepsake_pixel_shades'
  | 'keepsake_gold_token'
  | 'keepsake_mini_cabinet';

export type PlushieId =
  | 'plushie_green'
  | 'plushie_blue'
  | 'plushie_black'
  | 'plushie_orange'
  | 'plushie_red'
  | 'plushie_white';

export type SnackId =
  | 'snack_wotsits_bag'
  | 'snack_warm_waffle'
  | 'snack_cinnamon_bun';

export type ClawMachineMode = 'practice' | 'prize';

export interface KeepsakeDefinition {
  id: KeepsakeId;
  name: string;
  shopId: ShopId;
  pricePounds: number;
  accentColor: string;
  secondaryColor: string;
  shelfTier: 1 | 2;
  shelfSlotIndex: number;
  description: string;
  shelfNote: string;
}

export interface PlushieDefinition {
  id: PlushieId;
  fighterId: FighterId;
  name: string;
  color: string;
  accentColor: string;
  shelfSlotIndex: number;
  description: string;
  catchLine: string;
}

export interface SnackDefinition {
  id: SnackId;
  name: string;
  shortLabel: string;
  shopId: ShopId;
  pricePounds: number;
  maxHeld: number;
  accentColor: string;
  description: string;
  eligibleNpcIds: readonly ColouriteNpcId[];
}

export interface ShopDefinition {
  id: ShopId;
  name: string;
  keeperName: string;
  keeperRole: string;
  areaId: AreaId;
  accentColor: string;
  tagline: string;
  greeting: string;
  keepsakeIds: readonly KeepsakeId[];
  snackIds: readonly SnackId[];
}

export type ActivityMedalTier = 'bronze' | 'silver' | 'gold';

export interface ActivityMedalThresholds {
  /** Maximum elapsed time (ms) to earn Bronze (matches course time limit) */
  bronzeMs: number;
  /** Maximum elapsed time (ms) to earn Silver */
  silverMs: number;
  /** Maximum elapsed time (ms) to earn Gold */
  goldMs: number;
}

export interface ExplorationToast {
  id: string;
  title: string;
  subtitle: string;
  accentColor: string;
  remainingFrames: number;
}

export type ExplorationActivityId =
  | 'activity_rooftop_sprint'
  | 'activity_pine_ridge_climb'
  | 'activity_crate_clear'
  | 'activity_relay_circuit'
  | 'activity_campus_sprint'
  | 'activity_sunlit_glade_run';

export type ExplorationErrandId =
  | 'errand_olive_receipts'
  | 'errand_bronze_flyers'
  | 'errand_silver_coffee'
  | 'errand_turquoise_samples'
  | 'errand_cyan_gear';

export type ExplorationActivityKind =
  | 'checkpoint_race'
  | 'crate_clear'
  | 'relay_circuit';

export interface ActivityTargetSpec {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  /** Used by crate_clear targets (default 2) */
  maxHp?: number;
}

export interface ExplorationActivityDefinition {
  id: ExplorationActivityId;
  title: string;
  shortLabel: string;
  areaId: AreaId;
  locationTag: string;
  kind: ExplorationActivityKind;
  /** Optional 2D.2 Field Guide stamp (omitted for optional Update 2D.3 expansion courses) */
  stampId?: FieldGuideStampId;
  /** True for optional Update 2D.3 expansion courses (excluded from original 2D.2 X/7 ledger count) */
  isOptionalExpansion?: boolean;
  rewardPounds: number;
  accentColor: string;
  /** World X/Y where the player activates [E] to start the challenge */
  startX: number;
  startY: number;
  startRange: number;
  promptText: string;
  objectiveHint: string;
  timeLimitFrames: number;
  /** Physics-calibrated Bronze, Silver, and Gold medal time thresholds (ms) */
  medalThresholds: ActivityMedalThresholds;
  /** True for checkpoint_race and relay_circuit (ordered targets), false for crate_clear (any order) */
  ordered: boolean;
  targets: ActivityTargetSpec[];
}

export interface ActivityTargetRuntime {
  id: string;
  completed: boolean;
  hp: number;
  maxHp: number;
  hitCooldownFrames: number;
  hitFlashFrames: number;
}

export interface ActiveExplorationActivityRuntime {
  id: ExplorationActivityId;
  areaId: AreaId;
  status: 'active' | 'won' | 'failed';
  elapsedFrames: number;
  remainingFrames: number;
  timeLimitFrames: number;
  completedCount: number;
  totalCount: number;
  targets: ActivityTargetRuntime[];
  resultBannerFrames: number;
  completionTimeMs: number | null;
  isNewBestTime: boolean;
  isNewCharacterBest: boolean;
  earnedMedal: ActivityMedalTier | null;
  isNewMedal: boolean;
  poundsAwarded: number;
}

export interface ExplorationActivityHudSnapshot {
  id: ExplorationActivityId;
  title: string;
  kind: ExplorationActivityKind;
  accentColor: string;
  status: 'active' | 'won' | 'failed';
  completedCount: number;
  totalCount: number;
  elapsedMs: number;
  remainingSeconds: number;
  bestTimeMs: number | null;
  characterBestTimeMs: number | null;
  isNewBestTime: boolean;
  isNewCharacterBest: boolean;
  medalThresholds: ActivityMedalThresholds;
  liveMedalTier: ActivityMedalTier | null;
  earnedMedal: ActivityMedalTier | null;
  isNewMedal: boolean;
  poundsAwarded: number;
  objectiveHint: string;
}

export type ErrandPropVisual =
  | 'olive_receipt'
  | 'bronze_flyer_board'
  | 'silver_pastry_pickup'
  | 'silver_coffee_dropoff'
  | 'turquoise_specimen'
  | 'cyan_sports_gear';

export interface ErrandTargetSpec {
  id: string;
  errandId: ExplorationErrandId;
  areaId: AreaId;
  areaLabel: string;
  label: string;
  promptText: string;
  collectedToast: string;
  x: number;
  y: number;
  range: number;
  visual: ErrandPropVisual;
  /** Optional prerequisite target ID within the same errand that must be done first */
  requiresFlag?: string;
}

export interface ExplorationErrandDefinition {
  id: ExplorationErrandId;
  title: string;
  giverNpcId: ColouriteNpcId;
  giverAreaId: AreaId;
  giverAreaLabel: string;
  /** Core 2D.2 Field Guide stamp (omitted for optional Update 2D.3 expansion errands) */
  stampId?: FieldGuideStampId;
  /** True for optional Update 2D.3 expansion errands (excluded from original 2D.2 X/7 ledger count) */
  isOptionalExpansion?: boolean;
  rewardPounds: number;
  worldFlag: string;
  accentColor: string;
  summaryHint: string;
  returnHint: string;
  offerLines: DialogueLine[];
  characterOfferOverrides?: Partial<Record<FighterId, DialogueLine[]>>;
  reminderLines: DialogueLine[];
  turnInLines: DialogueLine[];
  characterTurnInOverrides?: Partial<Record<FighterId, DialogueLine[]>>;
  targets: ErrandTargetSpec[];
}

export interface ActiveErrandSummaryHud {
  id: ExplorationErrandId;
  title: string;
  accentColor: string;
  stage: number;
  completedCount: number;
  totalCount: number;
  readyToTurnIn: boolean;
  nextStepText: string;
}

/** Update 2D.2 Phase 5: 8 Environmental Discoveries matching Field Guide discovery stamps */
export type ExplorationDiscoveryId =
  | 'discovery_fireplace_form'
  | 'discovery_garage_sketches'
  | 'discovery_detention_tally'
  | 'discovery_lab_chalkboard'
  | 'discovery_grotto_carving'
  | 'discovery_ridge_viewfinder'
  | 'discovery_market_billboard'
  | 'discovery_rooftop_antenna';

export type ExplorationDiscoveryVisual =
  | 'hearth_charred_form'
  | 'garage_blueprints'
  | 'detention_wall_tally'
  | 'lab_equation_board'
  | 'grotto_stone_carving'
  | 'ridge_lookout_viewfinder'
  | 'vintage_wotsits_poster'
  | 'rooftop_broadcast_aerial';

export interface ExplorationDiscoveryDefinition {
  id: ExplorationDiscoveryId;
  title: string;
  subtitle: string;
  areaId: AreaId;
  districtTag: string;
  stampId: FieldGuideStampId;
  visual: ExplorationDiscoveryVisual;
  accentColor: string;
  x: number;
  y: number;
  range: number;
  maxVerticalDelta: number;
  promptText: string;
  /** Modest £ reward ONLY where finding money makes narrative sense (0 for lore-only discoveries) */
  rewardPounds: number;
  rewardReason?: string;
  worldFlag: string;
  loreHeading: string;
  loreBody: string;
  characterRemarks: Record<FighterId, string>;
}

export interface ActiveExplorationDiscoveryModal {
  id: ExplorationDiscoveryId;
  title: string;
  subtitle: string;
  districtTag: string;
  accentColor: string;
  loreHeading: string;
  loreBody: string;
  characterId: FighterId;
  characterName: string;
  characterColor: string;
  characterRemark: string;
  isFirstDiscovery: boolean;
  poundsAwarded: number;
  rewardReason?: string;
  discoveredCount: number;
  totalDiscoveries: number;
}

export interface ExplorationProgressHudSnapshot {
  pounds: number;
  lifetimePoundsEarned: number;
  unlockedMoneyMilestones: MoneyMilestoneId[];
  fieldGuideStamps: FieldGuideStampId[];
  totalStamps: number;
  visitedExplorationAreaIds: AreaId[];
  totalExplorationAreas: number;
  discoveredSecretIds: string[];
  completedActivityIds: string[];
  activityBestTimesMs: Record<string, number>;
  activityBestTimesByCharMs: Record<string, Partial<Record<FighterId, number>>>;
  activityMedals: Record<string, ActivityMedalTier>;
  errandProgress: Record<string, ErrandProgressRecord>;
  completedEncounterIds: RandomEncounterId[];
  persistedRelayStates: Record<string, boolean>;
  persistedBrokenSetPieces: Record<string, boolean>;
  worldFlags: Record<string, boolean>;
  ownedKeepsakeIds: KeepsakeId[];
  ownedPlushieIds: PlushieId[];
  snackInventory: Partial<Record<SnackId, number>>;
  giftedNpcSnacks: Partial<Record<ColouriteNpcId, SnackId[]>>;
  seenQuietMomentIds: QuietMomentId[];
  seenDynamicEventIds: DynamicEventId[];
  participatedEventDayKeys: string[];
  npcMemories: Partial<Record<ColouriteNpcId, NpcMemoryRecord>>;
  toast: {
    id: string;
    title: string;
    subtitle: string;
    accentColor: string;
  } | null;
}

export interface ExplorationWeatherVisualTransition {
  fromWeather: import('../engine/types').ArenaWeather;
  toWeather: import('../engine/types').ArenaWeather;
  /** Linear elapsed frames (0..durationFrames) */
  elapsedFrames: number;
  /** Total crossfade duration in 60fps frames (default 150 = 2.5s) */
  durationFrames: number;
  /** Smoothstepped 0..1 blend factor from `fromWeather` to `toWeather` */
  progress: number;
}

export interface ExplorationState {
  areaId: AreaId;
  area: AreaDefinition;
  frameCount: number;
  player: ExplorationPlayerState;
  camera: ExplorationCameraState;
  npcs: ExplorationNpcRuntime[];
  /** Unified character continuity & lifecycle table (persists across steps and area swaps) */
  characterContinuity: Partial<Record<ColouriteNpcId, StoryCharacterContinuityRecord>>;
  /** Persistent world position for every playable Core Colourite (GTA V-style switching) */
  characterLocations: Record<FighterId, SavedCharacterLocation>;
  nearbyInteractableId: string | null;
  nearbySetPieceId: string | null;
  nearbyNpcId: ColouriteNpcId | null;
  nearbyEncounterId: RandomEncounterId | null;
  /** Update 2D.2 Phase 4: Nearby timed challenge start beacon, active challenge target, or NPC errand stop */
  nearbyActivityStartId: ExplorationActivityId | null;
  nearbyActivityTargetId: string | null;
  nearbyErrandTargetId: string | null;
  /** Update 2D.2 Phase 5: Nearby environmental discovery & active inspection modal */
  nearbyDiscoveryId: ExplorationDiscoveryId | null;
  activeDiscovery: ActiveExplorationDiscoveryModal | null;
  activeActivity: ActiveExplorationActivityRuntime | null;
  setPieces: WorldSetPieceRuntime[];
  setPieceParticles: WorldSetPieceParticle[];
  /** Persistent relay state for toggle_relay set pieces with persistRelayAcrossVisits (persisted in colours_exploration_progress_v1, never mutates StorySaveData) */
  persistedRelayStates: Record<string, boolean>;
  /** Persistent broken state for destructible_prop set pieces with persistBrokenAcrossVisits (persisted in colours_exploration_progress_v1, never mutates StorySaveData) */
  persistedBrokenSetPieces: Record<string, boolean>;
  activeNotice: ExplorationNotice | null;
  activeDialogue: ExplorationActiveDialogue | null;
  activeEncounter: ActiveWorldEncounter | null;
  encounterRngSeed: number;
  encounterCooldownFrames: number;
  encounterCheckTimer: number;
  lastEncounterId: RandomEncounterId | null;
  completedEncounterIds: RandomEncounterId[];
  interactionCount: number;
  lastTriggeredInteractableId: string | null;
  transition: ExplorationTransitionState | null;
  returnPoint: ExplorationReturnPoint | null;
  fastTravelOpen: boolean;
  transitMode: TransitMode | null;
  characterSwitcherOpen: boolean;
  /** Update 0C: World Map modal open state */
  worldMapOpen: boolean;
  /** Update 2D.1: Police Station Episode 6 Case & Notice Board modal open state */
  policeCaseBoardOpen: boolean;
  /** Update 2D.3 Phase 2: Arcade High Score Board modal open state */
  arcadeHighScoreBoardOpen: boolean;
  /** Update 2D.3 Phase 3: Active shop counter modal ID (null when closed) */
  activeShopId: ShopId | null;
  /** Update 2D.3 Phase 3: Arcade Claw Machine mini-game modal open state */
  clawMachineOpen: boolean;
  /** Update 2D.3 Phase 3: Green's Living Room 15-slot Keepsake Shelf modal open state */
  keepsakeShelfOpen: boolean;
  /** Update 0C: Ordered, deduplicated list of discovered exploration AreaIds */
  discoveredAreaIds: AreaId[];
  /** Update 2B.1: Active World Map marked destination for live minimap navigation */
  activeDestinationLocationId: WorldMapLocationId | null;
  /** Update 2D.4: Full Wayfinder target (location, sub-area, or local point) */
  activeWayfinderTarget: PersistedWayfinderTarget | null;
  /** Update 2B.1: Brief arrival toast when player reaches their marked destination */
  navigationArrivalNotice: NavigationArrivalNotice | null;
  /** Update 2B.1: Intentional E-interact dialogue cycle counts keyed by area+npc+avatar */
  npcDialogueCycleCounts: Record<string, number>;
  /** Update 2D.2: Persistent exploration wallet, milestones, Field Guide stamps & world shortcuts */
  explorationProgress: ExplorationSaveData;
  /** Update 2D.2: Brief non-blocking HUD notification for earned stamps, pounds, or milestones */
  explorationToast: ExplorationToast | null;
  /** Update 2D.5 Phase 1: Living Characters world clock & schedule bucket tracking */
  worldMinutes: number;
  worldDay: number;
  /** Optional explicit open-world weather override; when unset, derived deterministically from day/time/area */
  worldWeather?: import('../engine/types').ArenaWeather | null;
  /** Smooth 2.5s visual crossfade state for weather block changes & stepping outdoors */
  weatherVisual?: ExplorationWeatherVisualTransition;
  worldMinuteFrameAccumulator: number;
  lastScheduleBucketKey: string;
  /** Update 2D.5 Phase 2: Autonomous NPC-to-NPC ambient conversations (transient area runtime + cooldown memory) */
  activeAmbientInteractions: ActiveAmbientInteractionRuntime[];
  ambientInteractionScanTimer: number;
  ambientAreaBreatherFrames: number;
  ambientRecentScriptIds: string[];
  ambientPairLastWorldMinute: Record<string, number>;
  /** Update 2D.5 Phase 3: Active Dynamic Neighbourhood Event interaction tracking */
  nearbyDynamicEventId: DynamicEventId | null;
  announcedEventDayKeys: string[];
  /** Update 2D.6: Transient per-NPC escalation & anti-repetition trackers (auto-decay cleanly) */
  npcPhysicalEscalations: Partial<Record<ColouriteNpcId, NpcPhysicalEscalationTracker>>;
  /** Update 2D.10: True when entered via standalone Free Roam (prevents auto-starting Mission 1) */
  freeRoamMode?: boolean;
  /** Post-Game Living Town: Boss Rematch & Cutscene Theater modal, keepsakes & Silver's Waffle Cup Sprint */
  postGameTheaterOpen: boolean;
  postGameProgress: PostGameSaveData;
  waffleSprint: WaffleCupSprintRuntime | null;
  /** Flagship Story Campaign ("The Spectrum Leak") runtime & persistence state */
  story: ExplorationStoryState;
}

export interface ExplorationActivePerkHudSnapshot {
  fighterId: FighterId;
  name: string;
  shortSummary: string;
  accentColor: string;
  resonanceNearbyCount: number;
  hasBrazenBluff: boolean;
  showsTacticalEye: boolean;
}

export interface ExplorationHudSnapshot {
  areaId: AreaId;
  areaName: string;
  areaSubtitle: string;
  activeAvatarId: FighterId;
  activeAvatarName: string;
  activeAvatarColor: string;
  activePerk: ExplorationActivePerkHudSnapshot;
  characterLocations: Record<FighterId, { areaId: AreaId; locationLabel: string }>;
  transitionBanner: { text: string; color: string } | null;
  nearbyInteractable: {
    id: string;
    label: string;
    promptText: string;
    isNpc?: boolean;
    isPlayableNpc?: boolean;
    isEncounter?: boolean;
    isStory?: boolean;
    isSetPiece?: boolean;
    isActivity?: boolean;
    isErrand?: boolean;
    isDiscovery?: boolean;
    isRestSpot?: boolean;
    isDynamicEvent?: boolean;
    setPieceKind?: WorldSetPieceKind;
    secondaryHint?: string;
  } | null;
  activeNotice: {
    id: string;
    title: string;
    body: string;
  } | null;
  activeDialogue: ExplorationActiveDialogue | null;
  encounterAlert: {
    id: RandomEncounterId;
    title: string;
    locationTag: string;
    alertText: string;
    accentColor: string;
  } | null;
  activeEncounterModal: EncounterHudModal | null;
  activeActivity: ExplorationActivityHudSnapshot | null;
  activeErrands: ActiveErrandSummaryHud[];
  activeDiscovery: ActiveExplorationDiscoveryModal | null;
  playerX: number;
  playerY: number;
  grounded: boolean;
  isTransitioning: boolean;
  fastTravelOpen: boolean;
  transitMode: TransitMode | null;
  characterSwitcherOpen: boolean;
  worldMapOpen: boolean;
  policeCaseBoardOpen: boolean;
  arcadeHighScoreBoardOpen: boolean;
  activeShopId: ShopId | null;
  clawMachineOpen: boolean;
  keepsakeShelfOpen: boolean;
  discoveredAreaIds: AreaId[];
  persistedBrokenSetPieces: Record<string, boolean>;
  persistedRelayStates: Record<string, boolean>;
  activeDestinationLocationId: WorldMapLocationId | null;
  activeWayfinderTarget: PersistedWayfinderTarget | null;
  navigationSummary: MinimapNavigationSummary | null;
  navigationArrivalNotice: NavigationArrivalNotice | null;
  explorationProgress: ExplorationProgressHudSnapshot;
  /** Update 2D.5 Phase 1: Current in-game clock & period snapshot */
  worldTime: WorldTimeSnapshot;
  /** Live Free Roam weather state, indoor suppression, override & next-block forecast */
  worldWeather: import('../engine/arenaAtmosphere').ExplorationWeatherSnapshot;
  /** Update 2D.5 Phase 3: Active Dynamic Event in the current area (null if none) */
  activeAreaEvent: DynamicEventHudSummary | null;
  /** Update 2D.5 Phase 3: Currently active Dynamic Events across discovered areas (for World Map indicators) */
  activeWorldEvents: DynamicEventHudSummary[];
  /** Post-Game Living Town & Rematch Theater snapshot */
  postGameUnlocked: boolean;
  postGameTheaterOpen: boolean;
  postGameProgress: PostGameSaveData;
  waffleSprint: WaffleCupSprintRuntime | null;
  story: ExplorationStoryHudSnapshot;
}
