import { FIGHTERS } from './fighters';
import { ArenaTheme, FighterId, FighterState, MatchState, StageType } from './types';
import { createMatchState } from './combat';

/* ============================================================================
 * CUTSCENE THEATER 2.0 — 60FPS MULTI-SEGMENT CHOREOGRAPHY ENGINE
 * ============================================================================ */

export type CutscenePose =
  // Movement & staging
  | 'idle'
  | 'walk'
  | 'run'
  | 'skid_stop'
  | 'turn_look'
  | 'look_over_shoulder'
  | 'step_back'
  | 'jump'
  | 'land_crouch'
  | 'crouch'
  | 'sit_couch'
  | 'stand_up'
  | 'dash_in'
  | 'dramatic_drop'
  // Personality gestures & comic acting
  | 'point_accuse'
  | 'shrug'
  | 'cross_arms'
  | 'facepalm'
  | 'wave_hi'
  | 'hands_up_frustrated'
  | 'lean_back_smug'
  | 'unimpressed_stare'
  | 'celebrate'
  | 'laugh_cackle'
  | 'taunt_beckon'
  | 'confused_tilt'
  // Reactions
  | 'shock_jolt'
  | 'rage_shake'
  | 'nervous_fidget'
  | 'recoil'
  | 'ko_slump'
  // Combat & character signature poses
  | 'sword_draw'
  | 'sword_swing'
  | 'blade_salute'
  | 'tk_channel'
  | 'tk_hover'
  | 'power_steal_aura'
  | 'angry_transform'
  | 'jail_orb_twirl'
  | 'battle_stance'
  | 'clash_lunge';

export const ALL_CUTSCENE_POSES: readonly CutscenePose[] = [
  'idle',
  'walk',
  'run',
  'skid_stop',
  'turn_look',
  'look_over_shoulder',
  'step_back',
  'jump',
  'land_crouch',
  'crouch',
  'sit_couch',
  'stand_up',
  'dash_in',
  'dramatic_drop',
  'point_accuse',
  'shrug',
  'cross_arms',
  'facepalm',
  'wave_hi',
  'hands_up_frustrated',
  'lean_back_smug',
  'unimpressed_stare',
  'celebrate',
  'laugh_cackle',
  'taunt_beckon',
  'confused_tilt',
  'shock_jolt',
  'rage_shake',
  'nervous_fidget',
  'recoil',
  'ko_slump',
  'sword_draw',
  'sword_swing',
  'blade_salute',
  'tk_channel',
  'tk_hover',
  'power_steal_aura',
  'angry_transform',
  'jail_orb_twirl',
  'battle_stance',
  'clash_lunge',
] as const;

export type CutsceneEmotion =
  | 'neutral'
  | 'angry'
  | 'nervous'
  | 'excited'
  | 'smug'
  | 'shocked'
  | 'unimpressed'
  | 'frustrated'
  | 'disappointed'
  | 'defeated';

export const ALL_CUTSCENE_EMOTIONS: readonly CutsceneEmotion[] = [
  'neutral',
  'angry',
  'nervous',
  'excited',
  'smug',
  'shocked',
  'unimpressed',
  'frustrated',
  'disappointed',
  'defeated',
] as const;

export type CutsceneListenReaction =
  | 'none'
  | 'glance'
  | 'eye_roll'
  | 'fidget'
  | 'lean_back'
  | 'nod'
  | 'scoff';

export type CutsceneGestureLayer =
  | 'none'
  | 'talk_walk'
  | 'seated_shrug'
  | 'point_shift'
  | 'tk_conduct'
  | 'bounce_wave'
  | 'mischief_flick'
  | 'sword_adjust';

export type CutscenePropAction =
  | 'none'
  | 'sword_sheathed'
  | 'sword_draw'
  | 'sword_ready'
  | 'jail_orb'
  | 'tk_glow'
  | 'power_steal'
  | 'angry_steam'
  | 'rulebook';

export type CutsceneEase = 'linear' | 'easeOut' | 'easeInOut' | 'easeOutBack' | 'snap';

export type CutsceneCameraShot =
  | 'establishing'
  | 'wide'
  | 'medium_two'
  | 'focus_p1'
  | 'focus_p2'
  | 'closeup_p1'
  | 'closeup_p2'
  | 'whip_p1'
  | 'whip_p2'
  | 'low_dramatic'
  | 'follow_p1'
  | 'follow_p2'
  | 'clash_zoom';

export type CutscenePopupKind = 'none' | 'alert' | 'question' | 'anger' | 'spark' | 'sweat' | 'star';

export type CutsceneFxKind =
  | 'none'
  | 'rage_burst'
  | 'tk_rings'
  | 'sword_slash'
  | 'blade_clash'
  | 'crimson_sparks'
  | 'speed_lines'
  | 'dust_stomp';

export type CutsceneEnvEffectKind =
  | 'door_slam_left'
  | 'door_slam_right'
  | 'house_rules_tilt'
  | 'couch_bounce'
  | 'chess_rattle'
  | 'locker_rattle'
  | 'desk_hop'
  | 'tk_textbooks'
  | 'light_flicker'
  | 'fence_rattle'
  | 'wind_gust'
  | 'ground_dust';

export interface CutsceneEnvEvent {
  frame: number;
  duration: number;
  kind: CutsceneEnvEffectKind;
  intensity?: number;
  x?: number;
}

export interface CutsceneFxEvent {
  frame: number;
  duration: number;
  kind: CutsceneFxKind;
  shakeFrames?: number;
  shakeIntensity?: number;
  impactFlashFrames?: number;
}

export interface CutsceneActionSegment {
  startFrame: number;
  endFrame: number;
  fromX: number;
  toX: number;
  fromY?: number;
  toY?: number;
  facing: 1 | -1;
  pose: CutscenePose;
  emotion: CutsceneEmotion;
  ease?: CutsceneEase;
  jumpHeight?: number;
  hopCount?: number;
  popup?: CutscenePopupKind;
  propAction?: CutscenePropAction;
  spawnAfterimages?: boolean;
  slashAtFrame?: number;
  glintAtFrame?: number;
  seated?: boolean;
}

export interface CutsceneCameraKeyframe {
  frame: number;
  shot: CutsceneCameraShot;
  offsetX?: number;
  offsetY?: number;
  zoomOverride?: number;
  tiltOverride?: number;
  lerp?: number;
}

export interface CutsceneBeat {
  id: string;
  speaker: 'p1' | 'p2' | 'narrator';
  speakerLabel?: string;
  line: string;
  stageDirection: string;
  durationFrames: number;
  cameraShot: CutsceneCameraShot;
  cameraTrack?: CutsceneCameraKeyframe[];
  shakeFrames?: number;
  shakeIntensity?: number;
  impactFlashFrames?: number;
  freezePunchline?: boolean;
  fx?: CutsceneFxKind;
  fxEvents?: CutsceneFxEvent[];
  envEvents?: CutsceneEnvEvent[];
  p1Segments: CutsceneActionSegment[];
  p2Segments: CutsceneActionSegment[];
}

export interface CutsceneScript {
  id: string;
  episodeLabel: string;
  title: string;
  subtitle: string;
  arenaTheme: ArenaTheme;
  stageType: StageType;
  p1Id: FighterId;
  p2Id: FighterId;
  phase: 'pre_fight' | 'post_fight';
  beats: CutsceneBeat[];
}

export interface CutscenePopupVisual {
  slot: 0 | 1;
  kind: CutscenePopupKind;
  x: number;
  y: number;
  progress: number;
}

export interface CutsceneActorRenderState {
  fighterId: FighterId;
  pose: CutscenePose;
  prevPose: CutscenePose;
  poseBlend: number;
  poseFrame: number;
  segmentProgress: number;
  emotion: CutsceneEmotion;
  speaking: boolean;
  speakPulse: number;
  propAction: CutscenePropAction;
  facing: 1 | -1;
  lookBack: boolean;
  rageIntensity: number;
  tkIntensity: number;
  powerStealIntensity: number;
  bladeDrawProgress: number;
  seated: boolean;
  /** Lightweight additive acting layers for continuous life (listening reactions, walking-while-talking, gesture combos) */
  listenReaction: CutsceneListenReaction;
  listenPulse: number;
  gestureLayer: CutsceneGestureLayer;
  headNod: number;
}

export interface CutsceneDustPuff {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  color: string;
  scale: number;
}

export interface CutsceneEnvRenderState {
  arenaTheme: ArenaTheme;
  doorSlamLeft: number; // 0..1 open/slam impulse (Warm Room door / Hallway 104)
  doorSlamRight: number; // 0..1 open/slam impulse (Hallway 105)
  houseRulesTilt: number; // radians tilt & swing on "HOUSE RULES" sign
  couchBounce: number; // 0..1 cushion bounce
  chessRattle: number; // 0..1 table & chess piece hop
  lockerRattle: number; // 0..1 school lockers shake
  deskHop: number; // 0..1 hallway desks hop
  tkTextbooks: number; // 0..1 floating textbooks levitation intensity
  tkBooksPhase: number; // continuous orbit angle for levitating textbooks
  tkBooksFocusX: number; // anchor X textbooks orbit around (tracks Blue's position when present)
  tkBooksEnergy: number; // 0..1.6 emotional/TK intensity scaling orbit width, glow & speed
  fenceRattle: number; // 0..1 chain-link fence shake in Brick Yard
  windGust: number; // 0..1 Bright Sky wind rustle + leaves
  windPhase: number; // continuous gust animation phase
  dustPuffs: CutsceneDustPuff[];
}

export interface CutsceneRuntimeState {
  script: CutsceneScript;
  beatIndex: number;
  beatFrame: number;
  totalFrame: number;
  autoAdvance: boolean;
  completed: boolean;
  skipped: boolean;
  /** Synthetic MatchState reused by renderer.ts so cutscene actors render with exact ibisPaint COLOURS art & reactive arenas */
  previewMatch: MatchState;
  actors: [CutsceneActorRenderState, CutsceneActorRenderState];
  env: CutsceneEnvRenderState;
  activeFx: CutsceneFxKind;
  freezePunchlineActive: boolean;
  popups: CutscenePopupVisual[];
  cameraTargetX: number;
  cameraTargetY: number;
  cameraTargetZoom: number;
  cameraTargetTilt: number;
}

/* ============================================================================
 * EXACT ARENA LANDMARK ANCHORS (SYNCED WITH renderer.ts drawArenaWorldProps)
 * ============================================================================ */

export interface ArenaAnchorMap {
  theme: ArenaTheme;
  entryLeftX: number;
  entryRightX: number;
  stageLeftX: number;
  centerLeftX: number;
  centerRightX: number;
  stageRightX: number;
  // Warm Room
  doorLeftX: number;
  houseRulesX: number;
  couchLeftX: number;
  couchCenterX: number;
  couchRightX: number;
  couchSeatY: number;
  chessTableX: number;
  chessLeftX: number;
  chessRightX: number;
  stairsBaseX: number;
  stairsStepX: number;
  stairsStepY: number;
  // School Hallway
  door104X: number;
  bulletinX: number;
  deskLeftX: number;
  deskRightX: number;
  lockersX: number;
  door105X: number;
  // Brick Yard
  windowLeftX: number;
  windowRightX: number;
  fenceLeftX: number;
  fenceRightX: number;
  // Bright Sky
  houseDoorX: number;
  bushLeftX: number;
  bushRightX: number;
  treeRightX: number;
}

export function getArenaAnchors(theme: ArenaTheme): ArenaAnchorMap {
  // Coordinates strictly match drawArenaWorldProps in src/engine/renderer.ts
  const base: ArenaAnchorMap = {
    theme,
    entryLeftX: -435,
    entryRightX: 435,
    stageLeftX: -275,
    centerLeftX: -155,
    centerRightX: 155,
    stageRightX: 275,
    // Warm Room landmarks
    doorLeftX: -413, // Mahogany "Green, STAY OUT!" door (-468..-358)
    houseRulesX: -225, // Framed "HOUSE RULES" wall sign
    couchLeftX: -265,
    couchCenterX: -232, // Living room couch (-322..-142)
    couchRightX: -195,
    couchSeatY: -26,
    chessTableX: 89, // Chess table (8..170)
    chessLeftX: -24,
    chessRightX: 196,
    stairsBaseX: 256,
    stairsStepX: 314,
    stairsStepY: -52,
    // School Hallway landmarks
    door104X: -399, // Room 104 door (-455..-343)
    bulletinX: -156, // Cork bulletin board
    deskLeftX: -200,
    deskRightX: -88,
    lockersX: 136, // Lockers bank (24..248)
    door105X: 391, // Room 105 door (335..447)
    // Brick Yard landmarks
    windowLeftX: -260,
    windowRightX: 64,
    fenceLeftX: -395,
    fenceRightX: 320, // Right chain-link fence (290..730)
    // Bright Sky landmarks
    houseDoorX: -386, // Green's house door (-475..-297)
    bushLeftX: -235,
    bushRightX: 165,
    treeRightX: 385,
  };

  if (theme === 'bright_sky') {
    return {
      ...base,
      entryLeftX: -455,
      entryRightX: 455,
      centerLeftX: -170,
      centerRightX: 170,
    };
  }
  if (theme === 'brick_yard') {
    return {
      ...base,
      centerLeftX: -165,
      centerRightX: 165,
    };
  }
  return base;
}

/* ============================================================================
 * EASING & INTERPOLATION HELPERS
 * ============================================================================ */

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function applyCutsceneEase(t: number, ease: CutsceneEase = 'easeOut'): number {
  const c = clamp01(t);
  switch (ease) {
    case 'linear':
      return c;
    case 'snap':
      return c < 0.25 ? c * 3.2 : 1 - Math.pow(1 - c, 4) * 0.2;
    case 'easeInOut':
      return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
    case 'easeOutBack': {
      const c1 = 1.35;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
    }
    case 'easeOut':
    default:
      return 1 - Math.pow(1 - c, 3);
  }
}

export function getActiveCutsceneBeat(runtime: CutsceneRuntimeState | null): CutsceneBeat | null {
  if (!runtime || runtime.completed) return null;
  return runtime.script.beats[runtime.beatIndex] ?? null;
}

export function getActiveSegmentForFrame(
  segments: CutsceneActionSegment[],
  beatFrame: number
): { segment: CutsceneActionSegment; prevSegment: CutsceneActionSegment | null; index: number } {
  if (segments.length === 0) {
    const fallback: CutsceneActionSegment = {
      startFrame: 0,
      endFrame: 120,
      fromX: 0,
      toX: 0,
      facing: 1,
      pose: 'idle',
      emotion: 'neutral',
    };
    return { segment: fallback, prevSegment: null, index: 0 };
  }
  let activeIdx = 0;
  for (let i = 0; i < segments.length; i++) {
    if (beatFrame >= segments[i].startFrame) {
      activeIdx = i;
    } else {
      break;
    }
  }
  return {
    segment: segments[activeIdx],
    prevSegment: activeIdx > 0 ? segments[activeIdx - 1] : null,
    index: activeIdx,
  };
}

function createInitialActorState(fighterId: FighterId, facing: 1 | -1): CutsceneActorRenderState {
  return {
    fighterId,
    pose: 'idle',
    prevPose: 'idle',
    poseBlend: 1,
    poseFrame: 0,
    segmentProgress: 0,
    emotion: 'neutral',
    speaking: false,
    speakPulse: 0,
    propAction: fighterId === 'black' || fighterId === 'white' ? 'sword_sheathed' : 'none',
    facing,
    lookBack: false,
    rageIntensity: 0,
    tkIntensity: 0,
    powerStealIntensity: 0,
    bladeDrawProgress: 0,
    seated: false,
    listenReaction: 'none',
    listenPulse: 0,
    gestureLayer: 'none',
    headNod: 0,
  };
}

function createInitialEnvState(arenaTheme: ArenaTheme): CutsceneEnvRenderState {
  return {
    arenaTheme,
    doorSlamLeft: 0,
    doorSlamRight: 0,
    houseRulesTilt: 0,
    couchBounce: 0,
    chessRattle: 0,
    lockerRattle: 0,
    deskHop: 0,
    tkTextbooks: 0,
    tkBooksPhase: 0,
    tkBooksFocusX: 40,
    tkBooksEnergy: 0.6,
    fenceRattle: 0,
    windGust: 0,
    windPhase: 0,
    dustPuffs: [],
  };
}

function defaultPropForPose(fighterId: FighterId, pose: CutscenePose): CutscenePropAction {
  if (pose === 'jail_orb_twirl') return 'jail_orb';
  if (pose === 'tk_channel' || pose === 'tk_hover') return 'tk_glow';
  if (pose === 'power_steal_aura') return 'power_steal';
  if (pose === 'angry_transform' || pose === 'rage_shake') {
    return fighterId === 'green' ? 'angry_steam' : 'none';
  }
  if (pose === 'sword_draw') return 'sword_draw';
  if (
    pose === 'sword_swing' ||
    pose === 'blade_salute' ||
    pose === 'clash_lunge' ||
    pose === 'battle_stance'
  ) {
    return fighterId === 'black' || fighterId === 'white' ? 'sword_ready' : 'none';
  }
  if (fighterId === 'black' || fighterId === 'white') return 'sword_sheathed';
  return 'none';
}

function evaluateEnvTrack(runtime: CutsceneRuntimeState, beat: CutsceneBeat): void {
  const env = runtime.env;
  const st = runtime.previewMatch;
  const bf = runtime.beatFrame;

  // Gentle natural ambient decay between beats (preserves houseRulesTilt slightly if it tilted!)
  env.doorSlamLeft = 0;
  env.doorSlamRight = 0;
  env.couchBounce = 0;
  env.chessRattle = 0;
  env.lockerRattle = 0;
  env.deskHop = 0;
  env.tkTextbooks = 0;
  env.fenceRattle = 0;
  env.windGust = env.arenaTheme === 'bright_sky' ? 0.16 : 0;
  // Track Blue's live position and emotional intensity so orbiting textbooks react directly to Blue!
  const blueSlot: 0 | 1 | null =
    st.fighters[0].id === 'blue' ? 0 : st.fighters[1].id === 'blue' ? 1 : null;
  const blueActor = blueSlot !== null ? runtime.actors[blueSlot] : null;
  const blueEnergy = blueActor
    ? blueActor.emotion === 'angry'
      ? 1.48
      : blueActor.emotion === 'frustrated'
        ? 1.25
        : blueActor.tkIntensity > 0.35
          ? 1.05
          : 0.62
    : 0.85;
  env.tkBooksFocusX = blueSlot !== null ? st.fighters[blueSlot].x : 0;
  env.tkBooksEnergy = blueEnergy;
  env.tkBooksPhase = runtime.totalFrame * (0.048 + blueEnergy * 0.022);
  env.windPhase = runtime.totalFrame * 0.06;

  // Age dust puffs
  for (const puff of env.dustPuffs) {
    puff.age += 1;
  }
  env.dustPuffs = env.dustPuffs.filter((p) => p.age < p.maxAge);

  let tiltAccumulator = 0;
  const events = beat.envEvents ?? [];
  for (const ev of events) {
    if (bf < ev.frame) continue;
    const localF = bf - ev.frame;
    const dur = Math.max(1, ev.duration);
    const amp = ev.intensity ?? 1;

    if (ev.kind === 'house_rules_tilt') {
      // Stays slightly crooked after getting bumped, with damped wobble!
      const wobble =
        localF < dur
          ? Math.sin((localF / dur) * Math.PI * 3.2) * (1 - localF / dur) * 0.22 * amp
          : 0;
      const restingCrook = 0.14 * amp;
      tiltAccumulator += restingCrook + wobble;
      continue;
    }

    if (ev.kind === 'tk_textbooks') {
      // Smooth rise & sustained levitation throughout duration
      if (localF <= dur) {
        const rise = clamp01(localF / 18);
        const fadeOut = localF > dur - 16 ? clamp01((dur - localF) / 16) : 1;
        env.tkTextbooks = Math.max(env.tkTextbooks, Math.min(rise, fadeOut) * amp);
      }
      continue;
    }

    if (localF > dur) continue;
    const norm = localF / dur;
    const pulse = Math.sin(norm * Math.PI) * (1 - norm * 0.35) * amp;
    const sharpDecay = Math.pow(1 - norm, 1.7) * amp;

    switch (ev.kind) {
      case 'door_slam_left':
        env.doorSlamLeft = Math.max(env.doorSlamLeft, sharpDecay);
        if (localF === 0) {
          st.stageRattleFrames = Math.max(st.stageRattleFrames, 12);
          env.dustPuffs.push({
            x: getArenaAnchors(env.arenaTheme).doorLeftX + 26,
            y: -12,
            age: 0,
            maxAge: 20,
            color: env.arenaTheme === 'warm_room' ? '#B9926E' : '#CBD5E1',
            scale: 1.25,
          });
        }
        break;
      case 'door_slam_right':
        env.doorSlamRight = Math.max(env.doorSlamRight, sharpDecay);
        if (localF === 0) {
          st.stageRattleFrames = Math.max(st.stageRattleFrames, 12);
        }
        break;
      case 'couch_bounce':
        env.couchBounce = Math.max(env.couchBounce, pulse);
        break;
      case 'chess_rattle':
        env.chessRattle = Math.max(env.chessRattle, sharpDecay);
        break;
      case 'locker_rattle':
        env.lockerRattle = Math.max(env.lockerRattle, sharpDecay);
        break;
      case 'desk_hop':
        env.deskHop = Math.max(env.deskHop, pulse);
        break;
      case 'light_flicker':
        if (localF === 0) {
          st.lightFlickerFrames = Math.max(st.lightFlickerFrames, dur);
        }
        break;
      case 'fence_rattle':
        env.fenceRattle = Math.max(env.fenceRattle, sharpDecay);
        break;
      case 'wind_gust':
        env.windGust = Math.max(env.windGust, Math.sin(norm * Math.PI) * amp);
        break;
      case 'ground_dust':
        if (localF === 0) {
          const dustColor =
            env.arenaTheme === 'bright_sky'
              ? '#86EFAC'
              : env.arenaTheme === 'brick_yard'
                ? '#94A3B8'
                : env.arenaTheme === 'school_hallway'
                  ? '#CBD5E1'
                  : '#B9926E';
          env.dustPuffs.push({
            x: ev.x ?? 0,
            y: -4,
            age: 0,
            maxAge: 22,
            color: dustColor,
            scale: 1.1 * amp,
          });
        }
        break;
    }
  }

  env.houseRulesTilt = tiltAccumulator;
}

function evaluateActorTrack(
  runtime: CutsceneRuntimeState,
  slot: 0 | 1,
  beat: CutsceneBeat
): CutscenePopupVisual | null {
  const st = runtime.previewMatch;
  const f: FighterState = st.fighters[slot];
  const cfg = FIGHTERS[f.id];
  const actor = runtime.actors[slot];
  const segments = slot === 0 ? beat.p1Segments : beat.p2Segments;
  const bf = runtime.beatFrame;

  const { segment, prevSegment } = getActiveSegmentForFrame(segments, bf);
  const segDur = Math.max(1, segment.endFrame - segment.startFrame);
  const localFrame = Math.max(0, bf - segment.startFrame);
  const rawProgress = clamp01(localFrame / segDur);
  const easedProgress = applyCutsceneEase(rawProgress, segment.ease ?? 'easeOut');

  // Track smooth pose blend across segment transitions (8-frame ease)
  if (actor.pose !== segment.pose) {
    actor.prevPose = actor.pose;
    actor.pose = segment.pose;
    actor.poseFrame = 0;
  } else {
    actor.poseFrame = localFrame;
  }
  const prevPose = prevSegment && localFrame < 10 ? prevSegment.pose : actor.prevPose;
  actor.prevPose = prevPose;
  actor.poseBlend = prevPose === segment.pose ? 1 : applyCutsceneEase(clamp01(localFrame / 9), 'easeOut');
  actor.segmentProgress = rawProgress;
  actor.emotion = segment.emotion;
  actor.facing = segment.facing;
  actor.lookBack = segment.pose === 'look_over_shoulder' || segment.pose === 'turn_look';
  actor.seated =
    segment.pose === 'sit_couch' ||
    segment.seated === true ||
    ((segment.fromY ?? 0) <= -18 &&
      (segment.toY ?? 0) <= -18 &&
      segment.pose !== 'jump' &&
      segment.pose !== 'dramatic_drop' &&
      segment.pose !== 'tk_hover');

  // Speaking pulse (deterministic rhythmic mouth & micro-gesture motion while this actor speaks)
  const isSpeaker = (slot === 0 && beat.speaker === 'p1') || (slot === 1 && beat.speaker === 'p2');
  const lineChars = Math.max(12, beat.line.length);
  const speakDuration = Math.min(beat.durationFrames - 10, Math.max(36, Math.round(lineChars * 1.15)));
  const activelyTalking = isSpeaker && bf >= 4 && bf <= speakDuration;
  actor.speaking = activelyTalking;
  actor.speakPulse = activelyTalking
    ? Math.max(0, Math.sin(bf * 0.58) * 0.65 + Math.sin(bf * 1.15) * 0.35)
    : 0;

  // Lightweight additive listening reaction when the OTHER fighter is speaking (organic mid-beat window, zero constant jitter)
  const otherSpeaking =
    (slot === 0 && beat.speaker === 'p2') || (slot === 1 && beat.speaker === 'p1');
  if (otherSpeaking && segment.pose !== 'ko_slump' && segment.pose !== 'clash_lunge' && segment.pose !== 'dramatic_drop') {
    const reactStart = Math.max(18, Math.floor(beat.durationFrames * 0.24));
    const reactDur = 46;
    const reactLocal = bf - reactStart;
    const reactPulse =
      reactLocal >= 0 && reactLocal <= reactDur
        ? Math.sin((reactLocal / reactDur) * Math.PI)
        : 0;
    actor.listenPulse = reactPulse;
    if (reactPulse > 0.02) {
      if (f.id === 'black') {
        actor.listenReaction =
          segment.emotion === 'unimpressed' || actor.seated ? 'eye_roll' : 'scoff';
      } else if (f.id === 'white') {
        actor.listenReaction = segment.emotion === 'unimpressed' ? 'glance' : 'scoff';
      } else if (f.id === 'green') {
        actor.listenReaction =
          segment.emotion === 'angry' || segment.emotion === 'frustrated' ? 'scoff' : 'glance';
      } else if (f.id === 'blue') {
        actor.listenReaction =
          segment.emotion === 'nervous' || segment.emotion === 'shocked' ? 'fidget' : 'glance';
      } else if (f.id === 'orange') {
        actor.listenReaction = 'nod';
      } else {
        actor.listenReaction = 'lean_back';
      }
    } else {
      actor.listenReaction = 'none';
    }
  } else {
    actor.listenReaction = 'none';
    actor.listenPulse = 0;
  }

  // Lightweight additive gesture combination layer (walking-while-talking, seated shrug, TK conduct, sword adjust, etc.)
  if (activelyTalking && segment.pose === 'walk') {
    actor.gestureLayer = 'talk_walk';
  } else if (actor.seated && (segment.pose === 'shrug' || segment.pose === 'look_over_shoulder' || segment.pose === 'sit_couch')) {
    actor.gestureLayer = 'seated_shrug';
  } else if (f.id === 'green' && (segment.pose === 'point_accuse' || segment.pose === 'rage_shake' || segment.pose === 'hands_up_frustrated')) {
    actor.gestureLayer = 'point_shift';
  } else if (f.id === 'blue' && (segment.pose === 'tk_channel' || segment.pose === 'tk_hover' || (segment.propAction === 'tk_glow'))) {
    actor.gestureLayer = 'tk_conduct';
  } else if (f.id === 'orange' && (segment.pose === 'wave_hi' || segment.pose === 'celebrate' || segment.pose === 'idle' || segment.pose === 'point_accuse')) {
    actor.gestureLayer = 'bounce_wave';
  } else if (f.id === 'red' && (segment.pose === 'laugh_cackle' || segment.pose === 'lean_back_smug' || segment.pose === 'taunt_beckon')) {
    actor.gestureLayer = 'mischief_flick';
  } else if (f.id === 'white' && (segment.pose === 'cross_arms' || segment.pose === 'unimpressed_stare' || segment.pose === 'blade_salute')) {
    actor.gestureLayer = 'sword_adjust';
  } else {
    actor.gestureLayer = 'none';
  }

  // Smooth head tilt / nod modulation combining speech rhythm + listening micro-reaction
  actor.headNod = activelyTalking
    ? Math.sin(bf * 0.28) * 0.65 * actor.speakPulse
    : actor.listenReaction === 'nod'
      ? Math.sin(bf * 0.42) * actor.listenPulse
      : actor.listenReaction === 'eye_roll' || actor.listenReaction === 'lean_back'
        ? -0.75 * actor.listenPulse
        : actor.listenReaction === 'scoff'
          ? -0.5 * actor.listenPulse
          : 0;

  // Prop & aura intensities
  const propAction = segment.propAction ?? defaultPropForPose(f.id, segment.pose);
  actor.propAction = propAction;
  actor.bladeDrawProgress =
    segment.pose === 'sword_draw'
      ? applyCutsceneEase(clamp01(localFrame / Math.min(20, segDur)), 'easeOut')
      : propAction === 'sword_ready'
        ? 1
        : 0;
  actor.rageIntensity =
    segment.pose === 'angry_transform'
      ? clamp01(localFrame / 14)
      : segment.pose === 'rage_shake'
        ? 0.78
        : propAction === 'angry_steam'
          ? 0.65
          : 0;
  actor.tkIntensity =
    segment.pose === 'tk_hover' || segment.pose === 'tk_channel' || propAction === 'tk_glow'
      ? 0.55 + Math.sin(runtime.totalFrame * 0.2) * 0.25 + clamp01(localFrame / 12) * 0.2
      : 0;
  actor.powerStealIntensity =
    segment.pose === 'power_steal_aura' || propAction === 'power_steal'
      ? 0.65 + Math.sin(runtime.totalFrame * 0.26) * 0.25
      : 0;

  // Base interpolated position
  let x = segment.fromX + (segment.toX - segment.fromX) * easedProgress;
  let y = (segment.fromY ?? 0) + ((segment.toY ?? 0) - (segment.fromY ?? 0)) * easedProgress;
  let state: FighterState['state'] = 'idle';
  let activeMove: FighterState['activeMove'] = null;
  let squashX = 1;
  let squashY = 1;
  let hitFlashFrames = 0;

  const movingDist = Math.abs(segment.toX - segment.fromX);
  const isMoving = movingDist > 2 && rawProgress < 0.99;

  // Parabolic jump or multi-hop overlay
  if (segment.hopCount && segment.hopCount > 0) {
    const hopProgress = (rawProgress * segment.hopCount) % 1;
    const h = segment.jumpHeight ?? 54;
    if (rawProgress < 0.98) {
      y -= Math.sin(hopProgress * Math.PI) * h;
      if (hopProgress > 0.88) {
        squashX = 1.14;
        squashY = 0.88;
      }
    }
  } else if (segment.jumpHeight && segment.jumpHeight > 0) {
    y -= Math.sin(rawProgress * Math.PI) * segment.jumpHeight;
  }

  // Pose-specific physical dynamics, squash/stretch, afterimages & walkCycle
  switch (segment.pose) {
    case 'walk':
      state = isMoving ? 'walk' : 'idle';
      if (isMoving) f.walkCycle += 0.23;
      break;
    case 'run':
      state = isMoving ? 'walk' : 'idle';
      if (isMoving) f.walkCycle += 0.36;
      break;
    case 'step_back':
      state = isMoving ? 'walk' : 'idle';
      if (isMoving) f.walkCycle -= 0.19;
      break;
    case 'skid_stop':
      state = 'dash';
      if (localFrame < 12) {
        squashX = 1.12;
        squashY = 0.9;
      }
      if (localFrame === 3) {
        runtime.env.dustPuffs.push({
          x: x + segment.facing * 12,
          y: -4,
          age: 0,
          maxAge: 18,
          color: '#CBD5E1',
          scale: 0.9,
        });
      }
      break;
    case 'dash_in':
      state = rawProgress < 0.88 ? 'dash' : 'idle';
      if (segment.spawnAfterimages !== false && rawProgress < 0.85 && localFrame % 3 === 0) {
        st.afterimages.push({
          fighterId: f.id,
          x,
          y,
          facing: segment.facing,
          state: 'dash',
          color: cfg.bodyColor,
          hollowHead: cfg.hollowHead,
          heightScale: cfg.heightScale,
          age: 0,
          maxAge: 13,
        });
      }
      break;
    case 'dramatic_drop':
      state = y < -4 ? 'fall' : 'idle';
      if (y >= -4 && localFrame > 6 && localFrame < 22) {
        squashX = 1.2;
        squashY = 0.82;
      }
      break;
    case 'jump':
      state = rawProgress < 0.5 ? 'jump' : 'fall';
      if (rawProgress < 0.12) {
        squashX = 1.12;
        squashY = 0.88;
      }
      break;
    case 'land_crouch':
      state = 'crouch';
      if (localFrame < 10) {
        squashX = 1.18;
        squashY = 0.84;
      }
      break;
    case 'crouch':
      state = 'crouch';
      break;
    case 'sit_couch':
      state = 'idle';
      // Subtle couch bounce coupling when the room shakes or someone hops on it
      y += runtime.env.couchBounce * -6;
      break;
    case 'stand_up':
      state = 'idle';
      if (rawProgress < 0.35) {
        squashX = 1.1;
        squashY = 0.91;
      } else if (rawProgress < 0.65) {
        squashX = 0.94;
        squashY = 1.07;
      }
      break;
    case 'shock_jolt':
      state = 'hitstun';
      if (localFrame < 14) {
        y -= Math.sin((localFrame / 14) * Math.PI) * 20;
        squashX = 0.9;
        squashY = 1.12;
      }
      break;
    case 'recoil':
      state = localFrame < 22 ? 'hitstun' : 'idle';
      if (localFrame < 16) {
        y -= Math.sin((localFrame / 16) * Math.PI) * 18;
      }
      hitFlashFrames = localFrame < 5 ? 3 : 0;
      break;
    case 'rage_shake':
    case 'angry_transform':
      state = 'taunt';
      if (localFrame < 12 && segment.pose === 'angry_transform') {
        squashX = 1.16;
        squashY = 0.86;
      }
      break;
    case 'tk_hover':
      state = 'taunt';
      y -= 18 + Math.sin(runtime.totalFrame * 0.17) * 8;
      break;
    case 'laugh_cackle':
      state = 'taunt';
      y -= Math.abs(Math.sin(runtime.totalFrame * 0.32)) * 10;
      break;
    case 'celebrate':
      state = 'taunt';
      if (!segment.jumpHeight && !segment.hopCount) {
        y -= Math.abs(Math.sin(localFrame * 0.24)) * 18;
      }
      break;
    case 'sword_swing':
      state = localFrame < 24 ? 'attack' : 'idle';
      if (localFrame < 24) {
        activeMove = {
          move: cfg.moves.heavy_neutral,
          frame: Math.max(1, Math.min(18, localFrame + 1)),
          hasHit: false,
          hitCount: 0,
          lastHitFrame: 0,
          wasBlocked: false,
          hasSpawnedProjectile: false,
          hasTeleported: false,
          armorBroken: false,
        };
      }
      break;
    case 'clash_lunge':
      state = localFrame >= 10 ? 'attack' : 'dash';
      if (localFrame >= 10) {
        activeMove = {
          move: cfg.moves.light_neutral,
          frame: Math.max(1, Math.min(10, localFrame - 9)),
          hasHit: false,
          hitCount: 0,
          lastHitFrame: 0,
          wasBlocked: false,
          hasSpawnedProjectile: false,
          hasTeleported: false,
          armorBroken: false,
        };
      }
      if (localFrame >= 12 && localFrame <= 26 && slot === 0) {
        const otherX = st.fighters[1].x;
        st.impactBursts.push({
          x: (x + otherX) * 0.5,
          y: -66,
          dirX: segment.facing,
          weight: 'ex',
          color: '#FACC15',
          age: localFrame - 12,
          maxAge: 15,
          seed: 93,
        });
      }
      break;
    case 'ko_slump':
      state = 'ko';
      break;
    default:
      state = 'idle';
      break;
  }

  // Optional crisp slash arc cue on sword swings
  const slashTrigger = segment.slashAtFrame ?? (segment.pose === 'sword_swing' ? 7 : -1);
  if (slashTrigger >= 0 && localFrame >= slashTrigger && localFrame <= slashTrigger + 10) {
    st.slashes.push({
      x: x + segment.facing * 42,
      y: y - 58 * cfg.heightScale,
      facing: segment.facing,
      style: 'horizontal',
      color: f.id === 'black' ? '#14151C' : f.id === 'white' ? '#38BDF8' : cfg.bodyColor,
      coreColor: '#FFFFFF',
      age: localFrame - slashTrigger,
      maxAge: 11,
      scale: 1.15,
    });
  }

  // Optional blade glint cue on blade salute / sword draw
  const glintTrigger =
    segment.glintAtFrame ??
    (segment.pose === 'blade_salute' ? 10 : segment.pose === 'sword_draw' ? 12 : -1);
  if (glintTrigger >= 0 && localFrame >= glintTrigger && localFrame <= glintTrigger + 12) {
    st.impactBursts.push({
      x: x + segment.facing * 36,
      y: y - 74 * cfg.heightScale,
      dirX: segment.facing,
      weight: 'light',
      color: f.id === 'white' ? '#38BDF8' : '#FACC15',
      age: localFrame - glintTrigger,
      maxAge: 13,
      seed: 41 + slot * 17,
    });
  }

  // Apply to synthetic FighterState
  f.x = x;
  f.y = y;
  f.vx = isMoving ? Math.sign(segment.toX - segment.fromX) * 4.5 : 0;
  f.facing = segment.facing;
  f.state = state;
  f.stateFrame = localFrame;
  f.activeMove = activeMove;
  f.angryInstallFrames = f.id === 'green' && actor.rageIntensity > 0.3 ? 60 : 0;
  f.squashX = squashX;
  f.squashY = squashY;
  f.hitFlashFrames = hitFlashFrames;
  f.grounded = y >= -1;

  if (segment.popup && segment.popup !== 'none') {
    return {
      slot,
      kind: segment.popup,
      x,
      y: y - Math.max(cfg.hurtboxHeight, 78 * cfg.heightScale) - 34,
      progress: clamp01(localFrame / 12),
    };
  }
  return null;
}

function evaluateCameraTrack(runtime: CutsceneRuntimeState, beat: CutsceneBeat): void {
  const st = runtime.previewMatch;
  const p1X = st.fighters[0].x;
  const p2X = st.fighters[1].x;
  const midX = (p1X + p2X) * 0.5;
  const bf = runtime.beatFrame;

  // Pick active camera keyframe (or fallback to beat.cameraShot)
  let kf: CutsceneCameraKeyframe = { frame: 0, shot: beat.cameraShot };
  if (beat.cameraTrack && beat.cameraTrack.length > 0) {
    kf = beat.cameraTrack[0];
    for (let i = 0; i < beat.cameraTrack.length; i++) {
      if (bf >= beat.cameraTrack[i].frame) {
        kf = beat.cameraTrack[i];
      } else {
        break;
      }
    }
  }

  let targetX = 0;
  let targetY = -12;
  let targetZoom = 1.04;
  let targetTilt = 0;
  let lerp = kf.lerp ?? 0.13;

  switch (kf.shot) {
    case 'establishing':
      targetX = midX * 0.12;
      targetY = -22;
      targetZoom = 0.96;
      targetTilt = 0;
      lerp = kf.lerp ?? 0.08;
      break;
    case 'wide':
      targetX = midX * 0.25;
      targetY = -14;
      targetZoom = 1.03;
      targetTilt = 0;
      lerp = kf.lerp ?? 0.1;
      break;
    case 'medium_two':
      targetX = midX;
      targetY = -26;
      targetZoom = 1.18;
      targetTilt = 0;
      lerp = kf.lerp ?? 0.12;
      break;
    case 'focus_p1':
      targetX = p1X + 42;
      targetY = -36;
      targetZoom = 1.32;
      targetTilt = -0.008;
      lerp = kf.lerp ?? 0.14;
      break;
    case 'focus_p2':
      targetX = p2X - 42;
      targetY = -36;
      targetZoom = 1.32;
      targetTilt = 0.008;
      lerp = kf.lerp ?? 0.14;
      break;
    case 'closeup_p1':
      targetX = p1X + 26;
      targetY = -52;
      targetZoom = 1.52;
      targetTilt = -0.012;
      lerp = kf.lerp ?? 0.16;
      break;
    case 'closeup_p2':
      targetX = p2X - 26;
      targetY = -52;
      targetZoom = 1.52;
      targetTilt = 0.012;
      lerp = kf.lerp ?? 0.16;
      break;
    case 'whip_p1':
      targetX = p1X + 34;
      targetY = -40;
      targetZoom = 1.42;
      targetTilt = -0.02;
      lerp = kf.lerp ?? 0.3;
      break;
    case 'whip_p2':
      targetX = p2X - 34;
      targetY = -40;
      targetZoom = 1.42;
      targetTilt = 0.02;
      lerp = kf.lerp ?? 0.3;
      break;
    case 'low_dramatic':
      targetX = midX;
      targetY = -46;
      targetZoom = 1.28;
      targetTilt = -0.016;
      lerp = kf.lerp ?? 0.12;
      break;
    case 'follow_p1':
      targetX = p1X + 24;
      targetY = -28;
      targetZoom = 1.24;
      targetTilt = 0;
      lerp = kf.lerp ?? 0.16;
      break;
    case 'follow_p2':
      targetX = p2X - 24;
      targetY = -28;
      targetZoom = 1.24;
      targetTilt = 0;
      lerp = kf.lerp ?? 0.16;
      break;
    case 'clash_zoom':
      targetX = midX;
      targetY = -38;
      targetZoom = 1.34;
      targetTilt = Math.sin(bf * 0.18) * 0.012;
      lerp = kf.lerp ?? 0.2;
      break;
  }

  if (kf.offsetX !== undefined) targetX += kf.offsetX;
  if (kf.offsetY !== undefined) targetY += kf.offsetY;
  if (kf.zoomOverride !== undefined) targetZoom = kf.zoomOverride;
  if (kf.tiltOverride !== undefined) targetTilt = kf.tiltOverride;

  runtime.cameraTargetX = targetX;
  runtime.cameraTargetY = targetY;
  runtime.cameraTargetZoom = targetZoom;
  runtime.cameraTargetTilt = targetTilt;

  if (runtime.totalFrame === 0) {
    st.camera.x = targetX;
    st.camera.y = targetY;
    st.camera.zoom = targetZoom;
    st.camera.tilt = targetTilt;
  } else {
    st.camera.x += (targetX - st.camera.x) * lerp;
    st.camera.y += (targetY - st.camera.y) * lerp;
    st.camera.zoom += (targetZoom - st.camera.zoom) * lerp;
    st.camera.tilt += (targetTilt - st.camera.tilt) * lerp;
  }
}

function applyBeatToPreview(runtime: CutsceneRuntimeState): void {
  const beat = getActiveCutsceneBeat(runtime);
  if (!beat) return;
  const st = runtime.previewMatch;
  const duration = Math.max(1, beat.durationFrames);
  const t = clamp01(runtime.beatFrame / duration);
  const bf = runtime.beatFrame;

  st.frameCount = runtime.totalFrame;
  st.roundPhase = 'fighting';
  st.introDialogueActive = false;
  st.bannerText = '';
  st.bannerSubtext = '';
  st.slashes = [];
  st.impactBursts = [];

  if (bf === 0) {
    st.afterimages = [];
    if (beat.shakeFrames && beat.shakeFrames > 0) {
      st.stageRattleFrames = Math.max(st.stageRattleFrames, beat.shakeFrames);
      if (st.arenaTheme === 'school_hallway') {
        st.lightFlickerFrames = Math.max(st.lightFlickerFrames, beat.shakeFrames + 8);
      }
    }
    if (beat.impactFlashFrames && beat.impactFlashFrames > 0) {
      st.impactFlashFrames = beat.impactFlashFrames;
      st.impactFlashWeight = beat.freezePunchline ? 'ex' : 'heavy';
    }
  } else {
    if (st.stageRattleFrames > 0) st.stageRattleFrames -= 1;
    if (st.lightFlickerFrames > 0) st.lightFlickerFrames -= 1;
    if (st.impactFlashFrames > 0) st.impactFlashFrames -= 1;
  }

  // Age afterimages
  for (const img of st.afterimages) {
    img.age += 1;
  }
  st.afterimages = st.afterimages.filter((img) => img.age < img.maxAge);

  // Evaluate interactive environmental track first (so couch bounce / dust puffs couple cleanly)
  evaluateEnvTrack(runtime, beat);

  // Evaluate both actor timelines (multi-segment choreography!)
  const popups: CutscenePopupVisual[] = [];
  const p1Pop = evaluateActorTrack(runtime, 0, beat);
  const p2Pop = evaluateActorTrack(runtime, 1, beat);
  if (p1Pop) popups.push(p1Pop);
  if (p2Pop) popups.push(p2Pop);
  runtime.popups = popups;

  // Timed FX events + screen shake
  let activeFx: CutsceneFxKind = beat.fx ?? 'none';
  let shakeX = 0;
  let shakeY = 0;

  if (beat.shakeFrames && beat.shakeFrames > 0 && bf < beat.shakeFrames) {
    const decay = 1 - bf / beat.shakeFrames;
    const pow = beat.shakeIntensity ?? 6;
    shakeX += Math.sin(bf * 2.7) * pow * decay;
    shakeY += Math.cos(bf * 3.1) * pow * decay * 0.7;
  }

  if (beat.fxEvents) {
    for (const fxEv of beat.fxEvents) {
      if (bf >= fxEv.frame && bf <= fxEv.frame + fxEv.duration) {
        activeFx = fxEv.kind;
      }
      if (fxEv.shakeFrames && bf >= fxEv.frame && bf < fxEv.frame + fxEv.shakeFrames) {
        const localF = bf - fxEv.frame;
        const decay = 1 - localF / fxEv.shakeFrames;
        const pow = fxEv.shakeIntensity ?? 6;
        shakeX += Math.sin(localF * 2.9) * pow * decay;
        shakeY += Math.cos(localF * 3.3) * pow * decay * 0.7;
      }
      if (fxEv.impactFlashFrames && bf === fxEv.frame) {
        st.impactFlashFrames = fxEv.impactFlashFrames;
        st.impactFlashWeight = 'heavy';
      }
    }
  }

  runtime.activeFx = activeFx;
  runtime.freezePunchlineActive = Boolean(beat.freezePunchline) && t > 0.34;

  // Evaluate keyframed camera track
  evaluateCameraTrack(runtime, beat);
  st.camera.shakeX = shakeX;
  st.camera.shakeY = shakeY;
}

export function createCutsceneRuntime(
  script: CutsceneScript,
  autoAdvance = true
): CutsceneRuntimeState {
  const previewMatch = createMatchState({
    p1: script.p1Id,
    p2: script.p2Id,
    mode: 'training',
    aiDifficulty: 'dummy',
    stageType: script.stageType,
    arenaTheme: script.arenaTheme,
    impactFrameFrequency: 'often',
    showHitboxes: false,
  });

  const runtime: CutsceneRuntimeState = {
    script,
    beatIndex: 0,
    beatFrame: 0,
    totalFrame: 0,
    autoAdvance,
    completed: script.beats.length === 0,
    skipped: false,
    previewMatch,
    actors: [
      createInitialActorState(script.p1Id, 1),
      createInitialActorState(script.p2Id, -1),
    ],
    env: createInitialEnvState(script.arenaTheme),
    activeFx: 'none',
    freezePunchlineActive: false,
    popups: [],
    cameraTargetX: 0,
    cameraTargetY: -12,
    cameraTargetZoom: 1.03,
    cameraTargetTilt: 0,
  };

  if (!runtime.completed) {
    applyBeatToPreview(runtime);
  }
  return runtime;
}

export function stepCutscene(runtime: CutsceneRuntimeState): CutsceneRuntimeState {
  if (runtime.completed) return runtime;
  const beat = getActiveCutsceneBeat(runtime);
  if (!beat) {
    runtime.completed = true;
    return runtime;
  }

  runtime.beatFrame += 1;
  runtime.totalFrame += 1;

  if (runtime.autoAdvance && runtime.beatFrame >= beat.durationFrames) {
    return advanceCutsceneBeat(runtime);
  }

  applyBeatToPreview(runtime);
  return runtime;
}

export function advanceCutsceneBeat(runtime: CutsceneRuntimeState): CutsceneRuntimeState {
  if (runtime.completed) return runtime;
  const nextIndex = runtime.beatIndex + 1;
  if (nextIndex >= runtime.script.beats.length) {
    runtime.completed = true;
    return runtime;
  }
  runtime.beatIndex = nextIndex;
  runtime.beatFrame = 0;
  applyBeatToPreview(runtime);
  return runtime;
}

export function skipCutscene(runtime: CutsceneRuntimeState): CutsceneRuntimeState {
  runtime.skipped = true;
  runtime.completed = true;
  return runtime;
}

export function replayCutscene(runtime: CutsceneRuntimeState): CutsceneRuntimeState {
  runtime.beatIndex = 0;
  runtime.beatFrame = 0;
  runtime.totalFrame = 0;
  runtime.completed = runtime.script.beats.length === 0;
  runtime.skipped = false;
  runtime.activeFx = 'none';
  runtime.freezePunchlineActive = false;
  runtime.popups = [];
  runtime.actors = [
    createInitialActorState(runtime.script.p1Id, 1),
    createInitialActorState(runtime.script.p2Id, -1),
  ];
  runtime.env = createInitialEnvState(runtime.script.arenaTheme);
  runtime.previewMatch.afterimages = [];
  runtime.previewMatch.slashes = [];
  runtime.previewMatch.impactBursts = [];
  runtime.previewMatch.stageRattleFrames = 0;
  runtime.previewMatch.lightFlickerFrames = 0;
  runtime.previewMatch.impactFlashFrames = 0;
  runtime.previewMatch.camera.shakeX = 0;
  runtime.previewMatch.camera.shakeY = 0;
  if (!runtime.completed) {
    applyBeatToPreview(runtime);
  }
  return runtime;
}

export {
  buildStagePreFightCutscene,
  buildStagePostFightCutscene,
} from './cutsceneScripts';
export type { StageCutsceneMeta } from './cutsceneScripts';
