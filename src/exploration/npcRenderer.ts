import { renderExplorationAvatar } from '../engine/renderer';
import { getColouriteById } from './colourites';
import { EXPLORATION_PHYSICS, getFloorYAt } from './engine';
import { getErrandStatusForNpc } from './errands';
import {
  ColouriteAccessory,
  ColouriteMood,
  ColouriteNpcDefinition,
  ColouriteNpcId,
  ExplorationNpcRuntime,
  ExplorationState,
  StoryActorPose,
  StoryListenerReaction,
} from './types';

// Exact COLOURS creator ibisPaint proportion ratios (shared with src/engine/renderer.ts!)
const IBIS_BODY_RATIO = 96 / 602;
const IBIS_MAIN_FACE_RATIO = 48 / 602;
const IBIS_SMALL_FACE_RATIO = 24 / 602;

export interface NpcStoryActingParams {
  pose: StoryActorPose;
  poseFrame: number;
  reaction: StoryListenerReaction;
  reactionFrame: number;
  grounded: boolean;
  vy: number;
  groundY: number;
  squashX: number;
  squashY: number;
}

export type NpcFaceArchetype =
  | 'observant'
  | 'stern_judge'
  | 'bright_pal'
  | 'cocky_creator'
  | 'focused_athlete'
  | 'gentle_artist'
  | 'deadpan_critic'
  | 'sassy'
  | 'bubbly'
  | 'sharp_scout'
  | 'chill_relaxed';

export interface NpcVisualProfile {
  id: ColouriteNpcId;
  faceArchetype: NpcFaceArchetype;
  headDiameter: number;
  headR: number;
  bodyStroke: number;
  mainFaceBrush: number;
  smallFaceBrush: number;
  gazeOffsetRatio: number;
  defaultHalfLidded: boolean;
  hasLashes: boolean;
  featureInkColor: string;
  idleSpineCurve: number;
  idleLeanX: number;
  stanceWidth: number;
  footLen: number;
  idleArmStyle:
    | 'clipboard'
    | 'gavel_formal'
    | 'friendly_open'
    | 'cocky_hips'
    | 'athlete_ready'
    | 'gentle_clasp'
    | 'crossed_cool'
    | 'phone_pose'
    | 'energetic_wave'
    | 'poised_scout'
    | 'relaxed_apron';
  headContour: { rx: number; ry: number; topShift: number; cheek: number; chin: number };
}

const NPC_FACE_ARCHETYPE_MAP: Partial<Record<ColouriteNpcId, NpcFaceArchetype>> = {
  turquoise: 'observant',
  teal: 'stern_judge',
  silver: 'bright_pal',
  gold: 'cocky_creator',
  cyan: 'focused_athlete',
  rose: 'gentle_artist',
  purple: 'deadpan_critic',
  pink: 'sassy',
  yellow: 'bubbly',
  magenta: 'sharp_scout',
  brown: 'chill_relaxed',
  bronze: 'observant',
  maroon: 'deadpan_critic',
  olive: 'stern_judge',
  aquamarine: 'bubbly',
  charcoal: 'cocky_creator',
  coral: 'chill_relaxed',
  grey: 'deadpan_critic',
};

const NPC_HEAD_CONTOUR_MAP: Partial<
  Record<ColouriteNpcId, { rx: number; ry: number; topShift: number; cheek: number; chin: number }>
> = {
  turquoise: { rx: 0.99, ry: 1.03, topShift: -0.01, cheek: 0.02, chin: 0.02 },
  teal: { rx: 0.98, ry: 1.04, topShift: 0.01, cheek: -0.01, chin: 0.03 },
  silver: { rx: 1.02, ry: 0.99, topShift: -0.02, cheek: 0.03, chin: -0.01 },
  gold: { rx: 1.03, ry: 0.99, topShift: 0.02, cheek: 0.03, chin: -0.02 },
  cyan: { rx: 1.02, ry: 0.98, topShift: -0.01, cheek: 0.03, chin: 0.01 },
  rose: { rx: 1.0, ry: 1.02, topShift: 0.01, cheek: 0.02, chin: 0.02 },
  purple: { rx: 0.99, ry: 1.03, topShift: -0.02, cheek: 0.01, chin: 0.02 },
  pink: { rx: 1.02, ry: 1.0, topShift: 0.02, cheek: 0.03, chin: 0.0 },
  yellow: { rx: 1.04, ry: 0.98, topShift: -0.02, cheek: 0.04, chin: -0.01 },
  magenta: { rx: 1.01, ry: 1.01, topShift: 0.02, cheek: 0.02, chin: 0.01 },
  brown: { rx: 1.03, ry: 0.99, topShift: -0.01, cheek: 0.03, chin: -0.01 },
  bronze: { rx: 1.01, ry: 1.0, topShift: 0.01, cheek: 0.02, chin: 0.01 },
  maroon: { rx: 0.99, ry: 1.02, topShift: -0.02, cheek: 0.0, chin: 0.02 },
  olive: { rx: 1.0, ry: 1.03, topShift: 0.01, cheek: 0.01, chin: 0.03 },
  aquamarine: { rx: 1.03, ry: 0.99, topShift: -0.02, cheek: 0.04, chin: -0.01 },
  charcoal: { rx: 1.01, ry: 1.01, topShift: 0.02, cheek: 0.02, chin: 0.0 },
  coral: { rx: 1.02, ry: 0.99, topShift: -0.01, cheek: 0.02, chin: 0.0 },
  grey: { rx: 1.0, ry: 1.02, topShift: -0.02, cheek: 0.0, chin: 0.02 },
};

/**
 * Pure proportion & facial personality resolver for exploration NPCs.
 * Keeps every non-playable Colourite aligned with the main playable cast's
 * ibisPaint 602:96:48:24 stroke ratios, head diameter (~44px), curved posture, and face archetype.
 */
export function resolveNpcVisualProfile(def: ColouriteNpcDefinition): NpcVisualProfile {
  const archetype: NpcFaceArchetype = NPC_FACE_ARCHETYPE_MAP[def.id] ?? 'observant';
  // Match main fighters' creator 602px brush head (42.0–45.4px) gently modulated by heightScale
  const headDiameter = 44.0 + (def.heightScale - 1.0) * 4.5;
  const headR = headDiameter * 0.5;
  const bodyStroke = headDiameter * IBIS_BODY_RATIO;
  const mainFaceBrush = 48 * IBIS_MAIN_FACE_RATIO;
  const smallFaceBrush = 48 * IBIS_SMALL_FACE_RATIO;

  const postureByArchetype: Record<
    NpcFaceArchetype,
    {
      spineCurve: number;
      leanX: number;
      stanceWidth: number;
      gaze: number;
      halfLid: boolean;
      armStyle: NpcVisualProfile['idleArmStyle'];
    }
  > = {
    observant: {
      spineCurve: -1.1,
      leanX: 0.8,
      stanceWidth: 10.0,
      gaze: 0.21,
      halfLid: false,
      armStyle: 'clipboard',
    },
    stern_judge: {
      spineCurve: -1.6,
      leanX: -0.8,
      stanceWidth: 9.6,
      gaze: 0.19,
      halfLid: false,
      armStyle: 'gavel_formal',
    },
    bright_pal: {
      spineCurve: 1.5,
      leanX: 1.6,
      stanceWidth: 10.6,
      gaze: 0.22,
      halfLid: false,
      armStyle: 'friendly_open',
    },
    cocky_creator: {
      spineCurve: -2.0,
      leanX: -1.4,
      stanceWidth: 11.2,
      gaze: 0.22,
      halfLid: true,
      armStyle: 'cocky_hips',
    },
    focused_athlete: {
      spineCurve: 2.1,
      leanX: 2.2,
      stanceWidth: 12.2,
      gaze: 0.22,
      halfLid: false,
      armStyle: 'athlete_ready',
    },
    gentle_artist: {
      spineCurve: 1.1,
      leanX: 0.5,
      stanceWidth: 8.6,
      gaze: 0.19,
      halfLid: false,
      armStyle: 'gentle_clasp',
    },
    deadpan_critic: {
      spineCurve: -1.8,
      leanX: -1.2,
      stanceWidth: 9.8,
      gaze: 0.21,
      halfLid: true,
      armStyle: 'crossed_cool',
    },
    sassy: {
      spineCurve: -1.7,
      leanX: -0.6,
      stanceWidth: 9.6,
      gaze: 0.22,
      halfLid: false,
      armStyle: 'phone_pose',
    },
    bubbly: {
      spineCurve: 1.8,
      leanX: 1.4,
      stanceWidth: 10.2,
      gaze: 0.21,
      halfLid: false,
      armStyle: 'energetic_wave',
    },
    sharp_scout: {
      spineCurve: 1.2,
      leanX: 1.2,
      stanceWidth: 10.6,
      gaze: 0.22,
      halfLid: false,
      armStyle: 'poised_scout',
    },
    chill_relaxed: {
      spineCurve: -1.9,
      leanX: -1.3,
      stanceWidth: 10.8,
      gaze: 0.2,
      halfLid: true,
      armStyle: 'relaxed_apron',
    },
  };

  const p = postureByArchetype[archetype];
  return {
    id: def.id,
    faceArchetype: archetype,
    headDiameter,
    headR,
    bodyStroke,
    mainFaceBrush,
    smallFaceBrush,
    gazeOffsetRatio: p.gaze,
    defaultHalfLidded: p.halfLid,
    hasLashes: Boolean(def.hasLashes),
    featureInkColor: '#09090B',
    idleSpineCurve: p.spineCurve * def.heightScale,
    idleLeanX: p.leanX * def.heightScale,
    stanceWidth: p.stanceWidth * def.heightScale,
    footLen: 11.2 * def.heightScale,
    idleArmStyle: p.armStyle,
    headContour: NPC_HEAD_CONTOUR_MAP[def.id] ?? {
      rx: 1.01,
      ry: 1.0,
      topShift: 0,
      cheek: 0.02,
      chin: 0,
    },
  };
}

function drawNpcOrganicHeadPath(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  r: number,
  contour: NpcVisualProfile['headContour']
): void {
  const rx = r * contour.rx;
  const ry = r * contour.ry;
  const k = 0.558;

  ctx.beginPath();
  ctx.moveTo(hx + rx * contour.topShift, hy - ry);
  ctx.bezierCurveTo(
    hx + rx * (k + 0.03),
    hy - ry * 0.99,
    hx + rx * (1 + contour.cheek),
    hy - ry * (k - 0.02),
    hx + rx,
    hy + ry * 0.04
  );
  ctx.bezierCurveTo(
    hx + rx * 0.98,
    hy + ry * (k + 0.04),
    hx + rx * (k - 0.02),
    hy + ry * (1 + contour.chin * 0.5),
    hx - rx * 0.02,
    hy + ry
  );
  ctx.bezierCurveTo(
    hx - rx * (k + 0.02),
    hy + ry * 0.99,
    hx - rx * 1.01,
    hy + ry * (k + 0.01),
    hx - rx,
    hy - ry * 0.02
  );
  ctx.bezierCurveTo(
    hx - rx * 0.99,
    hy - ry * (k + 0.02),
    hx - rx * (k - 0.01),
    hy - ry * 1.01,
    hx + rx * contour.topShift,
    hy - ry
  );
  ctx.closePath();
}

function drawColouriteFace(
  ctx: CanvasRenderingContext2D,
  def: ColouriteNpcDefinition,
  profile: NpcVisualProfile,
  npc: ExplorationNpcRuntime,
  headX: number,
  headY: number,
  headR: number,
  mood: ColouriteMood,
  frameCount: number,
  isTalking: boolean,
  pose?: StoryActorPose,
  reaction?: StoryListenerReaction
): void {
  // Normalized 24-unit face coordinate space (exact match to drawFighterFace in src/engine/renderer.ts!)
  // Because parent context is already scaled by (npc.facing, 1), +X always faces forward!
  const scale = headR / 24;
  const mainBrush = profile.mainFaceBrush;
  const smallBrush = profile.smallFaceBrush;
  const talkPulse = isTalking ? Math.max(0, Math.sin(frameCount * 0.44)) : 0;
  const isTalkOpen = isTalking && talkPulse > 0.28;

  ctx.save();
  const reactionGazeX =
    reaction === 'head_turn' || reaction === 'double_take'
      ? -1.6
      : reaction === 'lean_in'
        ? 2.2
        : 0;
  const reactionGazeY =
    pose === 'shock_jolt' || reaction === 'double_take'
      ? -1.2
      : pose === 'facepalm'
        ? 1.4
        : 0;
  ctx.translate(
    headX + headR * profile.gazeOffsetRatio + reactionGazeX * scale,
    headY + reactionGazeY * scale
  );
  ctx.scale(scale, scale);

  ctx.strokeStyle = profile.featureInkColor;
  ctx.fillStyle = profile.featureInkColor;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const arch = profile.faceArchetype;
  const isShocked = pose === 'shock_jolt' || reaction === 'double_take';
  const isJoyArcs =
    pose === 'laugh_cackle' ||
    (mood === 'happy' && (arch === 'bubbly' || arch === 'bright_pal'));
  const isHalfLidded =
    !isShocked &&
    !isJoyArcs &&
    ((profile.defaultHalfLidded && mood !== 'nervous' && mood !== 'happy') ||
      mood === 'chill' ||
      (arch === 'deadpan_critic' && mood !== 'nervous'));

  // ==================== 1. EYES & LIDS ====================
  if (npc.isBlinking && !isShocked && !isTalkOpen) {
    // Crisp closed cartoon blink arcs
    ctx.lineWidth = mainBrush * 0.88;
    ctx.beginPath();
    ctx.moveTo(-8.8, -1.6);
    ctx.quadraticCurveTo(-5.4, 0.4, -2.0, -1.6);
    ctx.moveTo(2.4, -1.6);
    ctx.quadraticCurveTo(5.8, 0.4, 9.2, -1.6);
    ctx.stroke();
  } else if (isShocked) {
    // Crisp cartoon wide-eyed shock circles + dot pupils
    ctx.lineWidth = mainBrush * 0.85;
    ctx.beginPath();
    ctx.arc(-5.4, -2.5, 3.6, 0, Math.PI * 2);
    ctx.arc(5.8, -2.5, 3.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-5.4, -2.5, 1.4, 0, Math.PI * 2);
    ctx.arc(5.8, -2.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (isJoyArcs) {
    // Joyful cartoon ^ ^ happy eye arcs (Yellow, Silver, or laugh_cackle)
    ctx.lineWidth = mainBrush * 0.94;
    ctx.beginPath();
    ctx.moveTo(-9.2, -0.4);
    ctx.quadraticCurveTo(-5.2, -6.2, -1.2, -0.4);
    ctx.moveTo(2.0, -0.4);
    ctx.quadraticCurveTo(6.0, -6.2, 10.0, -0.4);
    ctx.stroke();
  } else if (isHalfLidded) {
    // Cool heavy half-lidded eyes (Purple, Brown, Gold, or any NPC in 'chill' mood)
    const lidY = mood === 'annoyed' || mood === 'intense' ? -4.2 : -5.0;
    const tilt = mood === 'annoyed' || mood === 'intense' ? 1.4 : mood === 'smug' ? -0.6 : 0;
    ctx.lineWidth = mainBrush * 0.94;
    ctx.beginPath();
    ctx.moveTo(-10.2, lidY - tilt * 0.5);
    ctx.lineTo(-1.6, lidY + tilt);
    ctx.moveTo(2.0, lidY + tilt);
    ctx.lineTo(10.8, lidY - tilt * 0.5 + (mood === 'smug' ? -1.0 : 0));
    ctx.stroke();

    // Clean vertical pupil ticks tucked under lids
    ctx.lineWidth = mainBrush * 0.88;
    ctx.beginPath();
    ctx.moveTo(-5.6, lidY + 0.4);
    ctx.lineTo(-5.6, 1.0);
    ctx.moveTo(6.2, lidY + 0.4);
    ctx.lineTo(6.2, 1.0);
    ctx.stroke();
  } else {
    // Canonical COLOURS vertical capsule eyes with subtle archetype height/slant
    const eyeTop =
      mood === 'nervous'
        ? -6.6
        : arch === 'bubbly' || arch === 'bright_pal'
          ? -6.2
          : arch === 'stern_judge' || arch === 'focused_athlete'
            ? -5.0
            : -5.6;
    const eyeBot =
      mood === 'nervous'
        ? 2.2
        : arch === 'bubbly' || arch === 'bright_pal'
          ? 2.4
          : 1.8;
    const slant = arch === 'sassy' || arch === 'sharp_scout' ? 0.5 : 0;
    ctx.lineWidth = mainBrush * 0.96;
    ctx.beginPath();
    ctx.moveTo(-5.4 - slant, eyeTop);
    ctx.lineTo(-5.4 + slant, eyeBot);
    ctx.moveTo(6.0 - slant, eyeTop - 0.3);
    ctx.lineTo(6.0 + slant, eyeBot - 0.2);
    ctx.stroke();
  }

  // Signature subtle upper-outer eyelashes (Turquoise, Rose, Purple, Pink, Yellow, Magenta)
  if (profile.hasLashes && !isShocked && !isJoyArcs && !npc.isBlinking) {
    const lashY = isHalfLidded ? -5.0 : -4.4;
    ctx.lineWidth = smallBrush * 1.15;
    ctx.beginPath();
    ctx.moveTo(-7.2, lashY);
    ctx.lineTo(-10.8, lashY - 2.2);
    ctx.moveTo(8.2, lashY - 0.3);
    ctx.lineTo(12.0, lashY - 2.6);
    if (arch === 'sassy' || arch === 'sharp_scout' || arch === 'deadpan_critic') {
      ctx.moveTo(8.4, lashY + 1.4);
      ctx.lineTo(11.6, lashY + 0.4);
    }
    ctx.stroke();
  }

  // ==================== 2. CHARACTER-MATCHED EYEBROWS ====================
  const browBaseY = def.accessory === 'headband' ? -8.0 : -9.8;
  ctx.lineWidth =
    arch === 'stern_judge' || mood === 'intense' || mood === 'annoyed' || pose === 'rage_shake'
      ? mainBrush * 0.92
      : smallBrush * 1.32;

  ctx.beginPath();
  if (mood === 'annoyed' || mood === 'intense' || pose === 'rage_shake' || pose === 'point_accuse') {
    // Sharp V-angled intense brows
    ctx.moveTo(-10.8, browBaseY - 1.2);
    ctx.lineTo(-1.4, browBaseY + 2.8);
    ctx.moveTo(1.8, browBaseY + 2.8);
    ctx.lineTo(11.6, browBaseY - 1.4);
  } else if (mood === 'nervous' || isShocked || reaction === 'nervous_fidget') {
    // High empathetic / worried upturned brows
    ctx.moveTo(-10.4, browBaseY + 1.0);
    ctx.quadraticCurveTo(-5.8, browBaseY - 2.6, -1.6, browBaseY - 1.0);
    ctx.moveTo(2.0, browBaseY - 1.0);
    ctx.quadraticCurveTo(6.4, browBaseY - 2.6, 11.0, browBaseY + 1.0);
  } else if (mood === 'smug' || arch === 'cocky_creator' || arch === 'sassy') {
    // Flat/steady back brow + sleek arched confident front brow
    ctx.moveTo(-10.4, browBaseY + 1.2);
    ctx.lineTo(-1.8, browBaseY + 1.8);
    ctx.moveTo(2.0, browBaseY + 0.4);
    ctx.quadraticCurveTo(6.8, browBaseY - 3.2, 11.4, browBaseY + 0.2);
  } else if (mood === 'focused' || arch === 'stern_judge' || arch === 'focused_athlete') {
    // Authoritative low straight-to-angled focused brows
    ctx.moveTo(-10.6, browBaseY + 0.4);
    ctx.lineTo(-1.6, browBaseY + 2.1);
    ctx.moveTo(2.0, browBaseY + 2.1);
    ctx.lineTo(11.2, browBaseY + 0.2);
  } else if (mood === 'happy' || arch === 'bubbly' || arch === 'bright_pal') {
    // Friendly lifted arched brows
    ctx.moveTo(-9.8, browBaseY + 0.2);
    ctx.quadraticCurveTo(-5.4, browBaseY - 2.6, -1.4, browBaseY - 0.2);
    ctx.moveTo(2.2, browBaseY - 0.2);
    ctx.quadraticCurveTo(6.4, browBaseY - 2.6, 10.6, browBaseY + 0.2);
  } else if (arch === 'gentle_artist') {
    // Soft gentle brows
    ctx.moveTo(-9.6, browBaseY + 1.2);
    ctx.quadraticCurveTo(-5.6, browBaseY - 1.0, -1.8, browBaseY + 0.2);
    ctx.moveTo(2.2, browBaseY + 0.2);
    ctx.quadraticCurveTo(6.0, browBaseY - 1.0, 10.2, browBaseY + 1.2);
  } else if (arch === 'deadpan_critic' || arch === 'chill_relaxed' || mood === 'chill') {
    // Relaxed flat unbothered brows
    ctx.moveTo(-10.0, browBaseY + 1.6);
    ctx.lineTo(-1.8, browBaseY + 1.8);
    ctx.moveTo(2.2, browBaseY + 1.8);
    ctx.lineTo(10.6, browBaseY + 1.4);
  } else {
    // Observant / sharp scout subtle asymmetry
    ctx.moveTo(-10.0, browBaseY + 1.0);
    ctx.lineTo(-1.8, browBaseY + 1.3);
    ctx.moveTo(2.2, browBaseY + 0.6);
    ctx.quadraticCurveTo(6.4, browBaseY - 1.2, 10.6, browBaseY + 0.8);
  }
  ctx.stroke();

  // ==================== 3. EXPRESSIVE MOUTH (+ LIVE SPEECH ANIMATION) ====================
  ctx.lineWidth = mainBrush * 0.88;
  if (isShocked) {
    ctx.beginPath();
    ctx.ellipse(0.6, 9.6, 4.2, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (isTalkOpen) {
    // Mood-flavored live speech mouth animation
    const openY = 2.6 + talkPulse * 3.0;
    if (mood === 'happy' || arch === 'bubbly' || arch === 'bright_pal' || pose === 'laugh_cackle') {
      ctx.beginPath();
      ctx.moveTo(-6.2, 7.6);
      ctx.quadraticCurveTo(0.8, 12.2 + openY, 7.8, 7.4);
      ctx.quadraticCurveTo(0.8, 8.2, -6.2, 7.6);
      ctx.closePath();
      ctx.fill();
    } else if (mood === 'annoyed' || mood === 'intense' || pose === 'rage_shake') {
      ctx.beginPath();
      ctx.roundRect(-5.6, 7.8, 12.2, 3.6 + talkPulse * 2.6, 2.2);
      ctx.fill();
    } else if (mood === 'smug' || arch === 'deadpan_critic') {
      ctx.beginPath();
      ctx.moveTo(-4.8, 9.2);
      ctx.quadraticCurveTo(1.2, 9.6 + openY * 0.65, 7.6, 7.6);
      ctx.quadraticCurveTo(1.2, 8.6, -4.8, 9.2);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(0.6, 9.6, 4.8, 2.2 + talkPulse * 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mood === 'happy' || pose === 'laugh_cackle') {
    if (arch === 'bubbly' || arch === 'bright_pal' || pose === 'laugh_cackle') {
      ctx.beginPath();
      ctx.moveTo(-6.8, 7.4);
      ctx.quadraticCurveTo(0.6, 16.0, 8.0, 7.4);
      ctx.quadraticCurveTo(0.6, 8.6, -6.8, 7.4);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-5.8, 8.2);
      ctx.quadraticCurveTo(0.6, 13.8, 7.2, 8.0);
      ctx.stroke();
    }
  } else if (mood === 'smug') {
    ctx.beginPath();
    ctx.moveTo(-4.8, 9.8);
    ctx.quadraticCurveTo(1.8, 11.2, 8.2, 6.8);
    ctx.stroke();
  } else if (mood === 'annoyed') {
    ctx.beginPath();
    ctx.moveTo(-5.4, 10.6);
    ctx.quadraticCurveTo(0.6, 7.8, 6.8, 10.8);
    ctx.stroke();
  } else if (mood === 'intense' || pose === 'rage_shake') {
    ctx.beginPath();
    ctx.roundRect(-5.6, 8.2, 12.0, 5.2, 2.2);
    ctx.fill();
  } else if (mood === 'nervous') {
    ctx.beginPath();
    ctx.moveTo(-5.8, 10.4);
    ctx.quadraticCurveTo(-2.2, 8.2, 0.8, 10.4);
    ctx.quadraticCurveTo(3.8, 12.2, 6.8, 9.6);
    ctx.stroke();
  } else if (mood === 'focused') {
    ctx.beginPath();
    ctx.moveTo(-5.0, 9.8);
    ctx.lineTo(5.8, 9.4);
    ctx.stroke();
  } else if (mood === 'chill') {
    ctx.beginPath();
    ctx.moveTo(-4.6, 9.4);
    ctx.quadraticCurveTo(1.2, 11.2, 6.8, 8.8);
    ctx.stroke();
  } else {
    // Character-specific neutral resting mouth
    if (arch === 'stern_judge' || arch === 'deadpan_critic') {
      ctx.beginPath();
      ctx.moveTo(-5.2, 9.8);
      ctx.lineTo(5.8, 9.5);
      ctx.stroke();
    } else if (arch === 'cocky_creator' || arch === 'sassy') {
      ctx.beginPath();
      ctx.moveTo(-4.6, 9.6);
      ctx.quadraticCurveTo(1.6, 11.0, 7.6, 7.6);
      ctx.stroke();
    } else if (arch === 'bubbly' || arch === 'bright_pal') {
      ctx.beginPath();
      ctx.moveTo(-5.8, 8.2);
      ctx.quadraticCurveTo(0.6, 13.4, 7.2, 8.0);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-4.8, 9.0);
      ctx.quadraticCurveTo(0.6, 11.8, 6.2, 8.6);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawNpcBodyAccessory(
  ctx: CanvasRenderingContext2D,
  accessory: ColouriteAccessory | undefined,
  hipX: number,
  hipY: number,
  shoulderX: number,
  shoulderY: number,
  frontHandX: number,
  frontHandY: number,
  hs: number
): void {
  if (!accessory || accessory === 'none' || accessory === 'headband') return;

  if (accessory === 'waffle_apron') {
    // Brown's crisp cream Waffle Stand apron tied around waist & chest
    ctx.save();
    ctx.fillStyle = '#FAF6EC';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.roundRect(hipX - 7.5 * hs, shoulderY + 12 * hs, 15 * hs, 24 * hs, 3);
    ctx.fill();
    ctx.stroke();
    // Pocket detail
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(hipX - 4.5 * hs, hipY - 8 * hs, 9 * hs, 6 * hs);
    ctx.strokeRect(hipX - 4.5 * hs, hipY - 8 * hs, 9 * hs, 6 * hs);
    ctx.restore();
    return;
  }

  if (accessory === 'judge_collar') {
    // Judge Teal's crisp white magistrate collar tabs at the neckline
    ctx.save();
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(shoulderX - 5 * hs, shoulderY + 2 * hs);
    ctx.lineTo(shoulderX + 6 * hs, shoulderY + 2 * hs);
    ctx.lineTo(shoulderX + 4 * hs, shoulderY + 14 * hs);
    ctx.lineTo(shoulderX + 0.5 * hs, shoulderY + 11 * hs);
    ctx.lineTo(shoulderX - 3 * hs, shoulderY + 14 * hs);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (accessory === 'lab_clipboard') {
    // Turquoise's scientific clipboard held cleanly in front hand
    ctx.save();
    ctx.translate(frontHandX + 5 * hs, frontHandY - 5 * hs);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#7C5435';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.roundRect(-8.5, -11.5, 17, 22, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(-6, -7.5, 12, 15);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-3.8, -13.5, 7.6, 4.2);
    ctx.strokeStyle = '#0D9488';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-3.5, -3.5);
    ctx.lineTo(3.5, -3.5);
    ctx.moveTo(-3.5, 0.5);
    ctx.lineTo(2.5, 0.5);
    ctx.moveTo(-3.5, 4.5);
    ctx.lineTo(4, 4.5);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (accessory === 'phone_tiktok') {
    // Gold's glowing smartphone held up in front hand
    ctx.save();
    ctx.translate(frontHandX + 4 * hs, frontHandY - 4 * hs);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#14151C';
    ctx.strokeStyle = '#14151C';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-5, -9, 10, 18, 2.5);
    ctx.fill();
    ctx.fillStyle = '#FDF2F8';
    ctx.fillRect(-3.5, -6.5, 7, 13);
    ctx.fillStyle = '#EC4899';
    ctx.fillRect(-2, -3, 4, 4);
    ctx.restore();
    return;
  }

  if (accessory === 'press_mic') {
    // Bronze's handheld local-news broadcast microphone with amber station flag
    ctx.save();
    ctx.translate(frontHandX + 4 * hs, frontHandY - 5 * hs);
    ctx.rotate(-0.26);
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(-2.4, -3, 4.8, 14, 2);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.roundRect(-5.5, -3.5, 11, 6.5, 1.5);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, -8.5, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.arc(-1.4, -9.8, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (accessory === 'tax_folder') {
    // Olive's crisp manila landlord & property tax ledger folder
    ctx.save();
    ctx.translate(frontHandX + 5 * hs, frontHandY - 4 * hs);
    ctx.rotate(-0.14);
    ctx.fillStyle = '#D6A85C';
    ctx.beginPath();
    ctx.roundRect(-8.5, -10.5, 17, 20, 2.5);
    ctx.fill();
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.roundRect(-8.5, -13, 8.5, 4, 1.5);
    ctx.fill();
    ctx.fillStyle = '#FAF6EC';
    ctx.fillRect(-6, -7.5, 12, 13.5);
    ctx.fillStyle = '#4D7C0F';
    ctx.fillRect(-4, -4.5, 8, 2);
    ctx.fillRect(-4, -0.5, 6.5, 2);
    ctx.fillRect(-4, 3.5, 8, 2);
    ctx.restore();
  }
}

function drawNpcHeadAccessory(
  ctx: CanvasRenderingContext2D,
  accessory: ColouriteAccessory | undefined,
  headX: number,
  headY: number,
  headR: number,
  frameCount: number
): void {
  if (accessory !== 'headband') return;

  // Cyan's crisp white athletic headband with dynamic trailing cloth tails!
  ctx.save();
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = Math.max(4.6, headR * 0.24);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(headX - headR * 0.96, headY - headR * 0.45);
  ctx.quadraticCurveTo(
    headX + headR * 0.08,
    headY - headR * 0.56,
    headX + headR * 0.97,
    headY - headR * 0.44
  );
  ctx.stroke();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(headX - headR * 0.94, headY - headR * 0.34);
  ctx.quadraticCurveTo(
    headX + headR * 0.08,
    headY - headR * 0.44,
    headX + headR * 0.95,
    headY - headR * 0.33
  );
  ctx.stroke();
  const flutter = Math.sin(frameCount * 0.14) * 3.2;
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = Math.max(3.4, headR * 0.17);
  ctx.beginPath();
  ctx.moveTo(headX - headR * 0.94, headY - headR * 0.44);
  ctx.quadraticCurveTo(
    headX - headR * 1.44,
    headY - headR * 0.22 + flutter,
    headX - headR * 1.72,
    headY + headR * 0.08 + flutter
  );
  ctx.moveTo(headX - headR * 0.92, headY - headR * 0.36);
  ctx.quadraticCurveTo(
    headX - headR * 1.32,
    headY + headR * 0.04 - flutter * 0.6,
    headX - headR * 1.54,
    headY + headR * 0.32 - flutter * 0.6
  );
  ctx.stroke();
  ctx.restore();
}

export function drawLinelessColouriteNpc(
  ctx: CanvasRenderingContext2D,
  def: ColouriteNpcDefinition,
  npc: ExplorationNpcRuntime,
  frameCount: number,
  isTalking: boolean,
  storyActing?: NpcStoryActingParams
): void {
  const scale = EXPLORATION_PHYSICS.avatarScale;
  const hs = def.heightScale;
  const profile = resolveNpcVisualProfile(def);
  const headR = profile.headR;
  const bodyStroke = profile.bodyStroke;
  const move = npc.moveBlend;
  const cycle = npc.walkCycle;

  const isAirborne = Boolean(storyActing && !storyActing.grounded);
  const pose = storyActing?.pose;
  const poseFrame = storyActing?.poseFrame ?? 0;
  const reaction = storyActing?.reaction;
  const reactionFrame = storyActing?.reactionFrame ?? 0;
  const squashX = storyActing?.squashX ?? 1;
  const squashY = storyActing?.squashY ?? 1;
  const shadowSurfaceY = storyActing?.groundY ?? npc.y;

  // Personality-matched gentle idle breathing + talking cadence
  const breathSpeed =
    profile.faceArchetype === 'bubbly' || profile.faceArchetype === 'bright_pal'
      ? 0.082
      : profile.faceArchetype === 'chill_relaxed' || profile.faceArchetype === 'deadpan_critic'
        ? 0.042
        : 0.06;
  const breathe = Math.sin(frameCount * breathSpeed + npc.x * 0.01) * 1.15;
  const talkBob = isTalking ? Math.abs(Math.sin(frameCount * 0.24)) * 2.2 : 0;

  let poseLeanX = 0;
  let poseDropY = 0;
  let poseHeadNod = 0;
  let poseSpineDelta = 0;
  if (pose === 'point_accuse' || pose === 'battle_stance' || pose === 'clash_lunge') {
    poseLeanX = pose === 'clash_lunge' ? 9.5 * hs : 5.5 * hs;
    poseDropY = pose === 'clash_lunge' ? 5.5 * hs : pose === 'battle_stance' ? 4.0 * hs : 1.8 * hs;
    poseSpineDelta = 2.8 * hs;
  } else if (pose === 'recoil') {
    const recoilPulse = Math.max(0.4, Math.exp(-poseFrame * 0.07));
    poseLeanX = -11.5 * hs * recoilPulse;
    poseDropY = 4.5 * hs * recoilPulse;
    poseSpineDelta = -3.8 * hs * recoilPulse;
  } else if (pose === 'shock_jolt') {
    const s = Math.max(0.3, Math.exp(-poseFrame * 0.09));
    poseLeanX = -6.0 * hs * s;
    poseDropY = -3.2 * hs * s;
    poseSpineDelta = -2.4 * hs * s;
  } else if (pose === 'rage_shake') {
    poseLeanX = 4.2 * hs + Math.sin(poseFrame * 1.1) * 1.6;
    poseDropY = 4.8 * hs;
    poseSpineDelta = 2.6 * hs;
  } else if (pose === 'land_crouch') {
    poseDropY = 9.0 * hs;
    poseLeanX = 2.5 * hs;
  } else if (pose === 'laugh_cackle') {
    poseLeanX = -3.2 * hs;
    poseHeadNod = Math.sin(poseFrame * 0.55) * 3.0;
  } else if (pose === 'facepalm') {
    poseLeanX = 2.0 * hs;
    poseHeadNod = 2.6;
  }

  if (reaction === 'lean_in') {
    poseLeanX += 4.2 * hs * Math.min(1, reactionFrame / 10);
  } else if (reaction === 'recoil_step' || reaction === 'double_take') {
    const s = Math.max(0, 1 - reactionFrame / 24);
    poseLeanX -= 5.0 * hs * s;
    poseDropY -= 1.8 * hs * s;
  } else if (reaction === 'nervous_fidget') {
    poseLeanX += Math.sin(reactionFrame * 0.65) * 1.4;
  }

  // Grounded contact shadow matching main fighters
  const heightAbove = Math.max(0, shadowSurfaceY - npc.y);
  const shadowScale = Math.max(0.34, 1 - heightAbove / 360);
  ctx.save();
  ctx.fillStyle = `rgba(12, 12, 16, ${0.24 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(
    npc.x,
    shadowSurfaceY + 2,
    27 * scale * shadowScale,
    6.5 * scale * shadowScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(npc.x, npc.y);
  ctx.scale(npc.facing * scale * squashX, scale * squashY);

  ctx.strokeStyle = def.color;
  ctx.fillStyle = def.color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Exact main-fighter body anchor proportions (matches drawFighter & evaluateExplorationLocomotionRig!)
  const hipX = 0;
  const hipY = -36 * hs - Math.abs(Math.sin(cycle)) * 2.6 * move + poseDropY;
  const shoulderX =
    profile.idleLeanX +
    move * 3.6 * hs +
    poseLeanX +
    Math.sin(frameCount * 0.04) * 0.45;
  const shoulderY = -66 * hs - breathe - talkBob + poseDropY * 0.92;
  const spineCurve = profile.idleSpineCurve + move * 2.2 * hs + poseSpineDelta;
  // Seamless neck/head seat directly onto curved upper spine (zero floating gap!)
  const headX = shoulderX + 1.8 * hs + poseLeanX * 0.25;
  const headY = shoulderY - headR * 0.78 + poseHeadNod;

  // ==================== 1. ARTICULATED CURVED LEGS & CURVED CARTOON FEET ====================
  const strideX = Math.sin(cycle) * 16.5 * hs * move;
  const liftA = Math.max(0, Math.cos(cycle)) * 7.2 * hs * move;
  const liftB = Math.max(0, -Math.cos(cycle)) * 7.2 * hs * move;

  const stanceSpread =
    pose === 'battle_stance' || pose === 'clash_lunge'
      ? profile.stanceWidth + 4.8 * hs
      : pose === 'recoil'
        ? profile.stanceWidth + 2.5 * hs
        : profile.stanceWidth;

  let backFootX = -stanceSpread + strideX;
  let backFootY = -liftA;
  let frontFootX = stanceSpread - strideX;
  let frontFootY = -liftB;

  if (isAirborne) {
    const rising = (storyActing?.vy ?? 0) < 0;
    backFootX = rising ? -11 * hs : -14 * hs;
    backFootY = rising ? -12 * hs : -7 * hs;
    frontFootX = rising ? 13 * hs : 11 * hs;
    frontFootY = rising ? -16 * hs : -9 * hs;
  } else if (pose === 'recoil') {
    backFootX = -14 * hs;
    backFootY = -2 * hs;
    frontFootX = 11 * hs;
    frontFootY = -3 * hs;
  }

  const kneeBendX =
    (isAirborne
      ? 9.5
      : 3.6 + move * 4.8 + (pose === 'battle_stance' || pose === 'clash_lunge' ? 5.2 : 0)) * hs;
  const footLen = profile.footLen;
  const footTurnT = Math.max(0, Math.min(1, (move - 0.08) / 0.3));
  const smoothFootT = footTurnT * footTurnT * (3 - 2 * footTurnT);
  const backFootDir = isAirborne ? 1 : -1 + 2 * smoothFootT;
  const footDrop = isAirborne ? 2.4 : 0;

  ctx.lineWidth = bodyStroke;
  ctx.beginPath();
  // Back Leg + Curved Foot
  ctx.moveTo(hipX, hipY);
  ctx.quadraticCurveTo(
    (hipX + backFootX) * 0.5 + kneeBendX * 0.72,
    (hipY + backFootY) * 0.5 + (pose === 'land_crouch' ? 4 * hs : 0),
    backFootX,
    backFootY - 1.5
  );
  ctx.quadraticCurveTo(
    backFootX + backFootDir * footLen * 0.46,
    backFootY + 0.8 + footDrop * 0.5,
    backFootX + backFootDir * footLen,
    backFootY - 0.6 + footDrop
  );

  // Front Leg + Curved Foot
  ctx.moveTo(hipX, hipY);
  ctx.quadraticCurveTo(
    (hipX + frontFootX) * 0.5 + kneeBendX,
    (hipY + frontFootY) * 0.5 + (pose === 'land_crouch' ? 4 * hs : 0),
    frontFootX,
    frontFootY - 1.5
  );
  ctx.quadraticCurveTo(
    frontFootX + footLen * 0.48,
    frontFootY + 0.8 + footDrop * 0.5,
    frontFootX + footLen,
    frontFootY - 0.6 + footDrop
  );
  ctx.stroke();

  // ==================== 2. ARTICULATED CURVED ARMS ====================
  const talkWave = isTalking ? Math.sin(frameCount * 0.22) * 5.2 : 0;
  let backElbowX = shoulderX - 13 * hs;
  let backElbowY = shoulderY + 14 * hs;
  let backHandX = shoulderX - 10 * hs - strideX * 0.6;
  let backHandY = shoulderY + 28 * hs;

  let frontElbowX = shoulderX + 12 * hs;
  let frontElbowY = shoulderY + 14 * hs;
  let frontHandX = shoulderX + 11 * hs + strideX * 0.6;
  let frontHandY = shoulderY + 27 * hs - talkWave;

  // Update 2D.9 (B5): Smoothly blend character-specific idle arms <-> walking swing (zero hard cut at move=0.22!)
  const rawIdleT = Math.max(0, Math.min(1, 1 - move / 0.36));
  const idleArmWeight = !isAirborne ? rawIdleT * rawIdleT * (3 - 2 * rawIdleT) : 0;
  if (idleArmWeight > 0.005) {
    let iBackElbowX = backElbowX;
    let iBackElbowY = backElbowY;
    let iBackHandX = backHandX;
    let iBackHandY = backHandY;
    let iFrontElbowX = frontElbowX;
    let iFrontElbowY = frontElbowY;
    let iFrontHandX = frontHandX;
    let iFrontHandY = frontHandY;

    switch (profile.idleArmStyle) {
      case 'cocky_hips':
        iBackElbowX = shoulderX - 19 * hs;
        iBackElbowY = shoulderY + 13 * hs;
        iBackHandX = hipX - 4 * hs;
        iBackHandY = hipY - 1.5 * hs;
        iFrontElbowX = shoulderX + 19 * hs;
        iFrontElbowY = shoulderY + 13 * hs;
        iFrontHandX = hipX + 5 * hs;
        iFrontHandY = hipY - 1.5 * hs;
        break;
      case 'crossed_cool':
        iBackElbowX = shoulderX - 14 * hs;
        iBackElbowY = shoulderY + 13 * hs;
        iBackHandX = shoulderX + 11 * hs;
        iBackHandY = shoulderY + 11 * hs;
        iFrontElbowX = shoulderX + 15 * hs;
        iFrontElbowY = shoulderY + 15 * hs;
        iFrontHandX = shoulderX - 10 * hs;
        iFrontHandY = shoulderY + 13 * hs;
        break;
      case 'clipboard':
        iBackElbowX = shoulderX - 13 * hs;
        iBackElbowY = shoulderY + 14 * hs;
        iBackHandX = shoulderX - 9 * hs;
        iBackHandY = shoulderY + 26 * hs;
        iFrontElbowX = shoulderX + 13 * hs;
        iFrontElbowY = shoulderY + 15 * hs;
        iFrontHandX = shoulderX + 20 * hs;
        iFrontHandY = shoulderY + 7 * hs - talkWave * 0.45;
        break;
      case 'gavel_formal':
        iBackElbowX = shoulderX - 15 * hs;
        iBackElbowY = shoulderY + 13 * hs;
        iBackHandX = hipX - 5 * hs;
        iBackHandY = hipY - 2 * hs;
        iFrontElbowX = shoulderX + 14 * hs;
        iFrontElbowY = shoulderY + 12 * hs;
        iFrontHandX = shoulderX + 18 * hs;
        iFrontHandY = shoulderY + 8 * hs - Math.abs(talkWave) * 0.45;
        break;
      case 'phone_pose':
        iBackElbowX = shoulderX - 16 * hs;
        iBackElbowY = shoulderY + 12 * hs;
        iBackHandX = hipX - 4 * hs;
        iBackHandY = hipY - 1.5 * hs;
        iFrontElbowX = shoulderX + 14 * hs;
        iFrontElbowY = shoulderY + 12 * hs;
        iFrontHandX = shoulderX + 21 * hs;
        iFrontHandY = shoulderY + 2 * hs - talkWave * 0.4;
        break;
      case 'energetic_wave': {
        const bounce = Math.sin(frameCount * 0.16) * 3.5;
        iBackElbowX = shoulderX - 15 * hs;
        iBackElbowY = shoulderY + 10 * hs;
        iBackHandX = shoulderX - 18 * hs;
        iBackHandY = shoulderY + 2 * hs - bounce;
        iFrontElbowX = shoulderX + 16 * hs;
        iFrontElbowY = shoulderY + 8 * hs;
        iFrontHandX = shoulderX + 22 * hs;
        iFrontHandY = shoulderY - 4 * hs + bounce;
        break;
      }
      case 'athlete_ready':
        iBackElbowX = shoulderX - 14 * hs;
        iBackElbowY = shoulderY + 11 * hs;
        iBackHandX = shoulderX - 2 * hs;
        iBackHandY = shoulderY + 6 * hs;
        iFrontElbowX = shoulderX + 15 * hs;
        iFrontElbowY = shoulderY + 12 * hs;
        iFrontHandX = shoulderX + 22 * hs;
        iFrontHandY = shoulderY + 3 * hs - talkWave * 0.45;
        break;
      case 'gentle_clasp':
        iBackElbowX = shoulderX - 12 * hs;
        iBackElbowY = shoulderY + 14 * hs;
        iBackHandX = shoulderX - 1 * hs;
        iBackHandY = shoulderY + 21 * hs;
        iFrontElbowX = shoulderX + 11 * hs;
        iFrontElbowY = shoulderY + 15 * hs;
        iFrontHandX = shoulderX + 5 * hs;
        iFrontHandY = shoulderY + 20 * hs;
        break;
      case 'poised_scout':
        iBackElbowX = shoulderX - 16 * hs;
        iBackElbowY = shoulderY + 12 * hs;
        iBackHandX = hipX - 4 * hs;
        iBackHandY = hipY - 2 * hs;
        iFrontElbowX = shoulderX + 14 * hs;
        iFrontElbowY = shoulderY + 13 * hs;
        iFrontHandX = shoulderX + 17 * hs;
        iFrontHandY = shoulderY + 22 * hs - talkWave * 0.5;
        break;
      case 'friendly_open':
        iBackElbowX = shoulderX - 13 * hs;
        iBackElbowY = shoulderY + 14 * hs;
        iBackHandX = shoulderX - 10 * hs;
        iBackHandY = shoulderY + 26 * hs;
        iFrontElbowX = shoulderX + 15 * hs;
        iFrontElbowY = shoulderY + 11 * hs;
        iFrontHandX = shoulderX + 21 * hs;
        iFrontHandY = shoulderY + 5 * hs - talkWave * 0.55;
        break;
      case 'relaxed_apron':
      default:
        iBackElbowX = shoulderX - 12 * hs;
        iBackElbowY = shoulderY + 15 * hs;
        iBackHandX = shoulderX - 9 * hs;
        iBackHandY = shoulderY + 29 * hs;
        iFrontElbowX = shoulderX + 13 * hs;
        iFrontElbowY = shoulderY + 14 * hs;
        iFrontHandX = shoulderX + 15 * hs;
        iFrontHandY = shoulderY + 22 * hs - talkWave * 0.55;
        break;
    }

    backElbowX += (iBackElbowX - backElbowX) * idleArmWeight;
    backElbowY += (iBackElbowY - backElbowY) * idleArmWeight;
    backHandX += (iBackHandX - backHandX) * idleArmWeight;
    backHandY += (iBackHandY - backHandY) * idleArmWeight;
    frontElbowX += (iFrontElbowX - frontElbowX) * idleArmWeight;
    frontElbowY += (iFrontElbowY - frontElbowY) * idleArmWeight;
    frontHandX += (iFrontHandX - frontHandX) * idleArmWeight;
    frontHandY += (iFrontHandY - frontHandY) * idleArmWeight;
  } else if (isAirborne) {
    backElbowX = shoulderX - 18 * hs;
    backElbowY = shoulderY + 4 * hs;
    backHandX = shoulderX - 24 * hs;
    backHandY = shoulderY - 12 * hs;
    frontElbowX = shoulderX + 18 * hs;
    frontElbowY = shoulderY + 3 * hs;
    frontHandX = shoulderX + 24 * hs;
    frontHandY = shoulderY - 14 * hs;
  }

  // Story Theater choreography arm overrides (matching all canonical StoryActorPose values!)
  if (pose && pose !== 'idle' && pose !== 'walk' && pose !== 'run' && !isAirborne) {
    const pOsc = Math.sin(poseFrame * 0.24);
    if (pose === 'point_accuse') {
      backElbowX = shoulderX - 15 * hs;
      backElbowY = shoulderY + 13 * hs;
      backHandX = hipX - 4 * hs;
      backHandY = hipY - 2 * hs;
      frontElbowX = shoulderX + 17 * hs;
      frontElbowY = shoulderY + 2 * hs;
      frontHandX = shoulderX + 33 * hs;
      frontHandY = shoulderY - 3 * hs + pOsc * 1.8;
    } else if (pose === 'cross_arms') {
      backElbowX = shoulderX - 14 * hs;
      backElbowY = shoulderY + 13 * hs;
      backHandX = shoulderX + 12 * hs;
      backHandY = shoulderY + 10 * hs;
      frontElbowX = shoulderX + 15 * hs;
      frontElbowY = shoulderY + 15 * hs;
      frontHandX = shoulderX - 11 * hs;
      frontHandY = shoulderY + 12 * hs;
    } else if (pose === 'battle_stance' || pose === 'clash_lunge') {
      backElbowX = shoulderX - 17 * hs;
      backElbowY = shoulderY + 7 * hs;
      backHandX = shoulderX - 22 * hs;
      backHandY = shoulderY + 14 * hs;
      frontElbowX = shoulderX + 17 * hs;
      frontElbowY = shoulderY + 7 * hs;
      frontHandX = shoulderX + 29 * hs;
      frontHandY = shoulderY - 2 * hs;
    } else if (pose === 'recoil' || pose === 'shock_jolt') {
      backElbowX = shoulderX - 18 * hs;
      backElbowY = shoulderY + 2 * hs;
      backHandX = shoulderX - 24 * hs;
      backHandY = shoulderY - 13 * hs;
      frontElbowX = shoulderX + 16 * hs;
      frontElbowY = shoulderY + 3 * hs;
      frontHandX = shoulderX + 22 * hs;
      frontHandY = shoulderY - 14 * hs;
    } else if (pose === 'rage_shake') {
      backElbowX = shoulderX - 17 * hs;
      backElbowY = shoulderY + 9 * hs;
      backHandX = shoulderX - 21 * hs;
      backHandY = shoulderY + 18 * hs + pOsc * 2.5;
      frontElbowX = shoulderX + 17 * hs;
      frontElbowY = shoulderY + 9 * hs;
      frontHandX = shoulderX + 22 * hs;
      frontHandY = shoulderY + 18 * hs - pOsc * 2.5;
    } else if (pose === 'shrug') {
      backElbowX = shoulderX - 16 * hs;
      backElbowY = shoulderY + 11 * hs;
      backHandX = shoulderX - 23 * hs;
      backHandY = shoulderY + 1 * hs;
      frontElbowX = shoulderX + 16 * hs;
      frontElbowY = shoulderY + 11 * hs;
      frontHandX = shoulderX + 23 * hs;
      frontHandY = shoulderY + 1 * hs;
    } else if (pose === 'laugh_cackle') {
      backElbowX = shoulderX - 15 * hs;
      backElbowY = shoulderY + 12 * hs;
      backHandX = hipX - 3 * hs;
      backHandY = hipY - 4 * hs;
      frontElbowX = shoulderX + 15 * hs;
      frontElbowY = shoulderY + 4 * hs;
      frontHandX = shoulderX + 19 * hs;
      frontHandY = shoulderY - 12 * hs + pOsc * 3;
    } else if (pose === 'facepalm') {
      backElbowX = shoulderX - 13 * hs;
      backElbowY = shoulderY + 15 * hs;
      backHandX = shoulderX - 9 * hs;
      backHandY = shoulderY + 27 * hs;
      frontElbowX = shoulderX + 14 * hs;
      frontElbowY = shoulderY + 5 * hs;
      frontHandX = headX + headR * 0.25;
      frontHandY = headY + 2;
    }
  }

  // Back Arm (curved organic sweep matching main fighters!)
  ctx.lineWidth = bodyStroke * 0.96;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 0.8 * hs, shoulderY + 2);
  ctx.quadraticCurveTo(backElbowX, backElbowY, backHandX, backHandY);
  ctx.stroke();

  // ==================== 3. CURVED S-SPINE TORSO (MATCHING drawFighter!) ====================
  ctx.lineWidth = bodyStroke * 1.06;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.quadraticCurveTo(
    (hipX + shoulderX) * 0.5 + spineCurve,
    (hipY + shoulderY) * 0.5,
    shoulderX,
    shoulderY
  );
  ctx.stroke();

  // Body/collar accessories (Brown's waffle apron, Judge Teal's collar)
  if (def.accessory === 'waffle_apron' || def.accessory === 'judge_collar') {
    drawNpcBodyAccessory(
      ctx,
      def.accessory,
      hipX,
      hipY,
      shoulderX,
      shoulderY,
      frontHandX,
      frontHandY,
      hs
    );
  }

  // Front Arm (drawn over torso for crisp 3/4 depth)
  ctx.strokeStyle = def.color;
  ctx.lineWidth = bodyStroke * 0.96;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 0.6 * hs, shoulderY + 2);
  ctx.quadraticCurveTo(frontElbowX, frontElbowY, frontHandX, frontHandY);
  ctx.stroke();

  // Hand-held accessories (Turquoise's lab clipboard, Gold's smartphone, Bronze's press mic, Olive's tax folder)
  if (
    def.accessory === 'lab_clipboard' ||
    def.accessory === 'phone_tiktok' ||
    def.accessory === 'press_mic' ||
    def.accessory === 'tax_folder'
  ) {
    drawNpcBodyAccessory(
      ctx,
      def.accessory,
      hipX,
      hipY,
      shoulderX,
      shoulderY,
      frontHandX,
      frontHandY,
      hs
    );
  }

  // ==================== 4. ORGANIC HAND-DRAWN LINELESS HEAD ====================
  ctx.fillStyle = def.color;
  drawNpcOrganicHeadPath(ctx, headX, headY, headR, profile.headContour);
  ctx.fill();

  // ==================== 5. EXPRESSIVE FACE + HEAD ACCESSORIES ====================
  drawColouriteFace(
    ctx,
    def,
    profile,
    npc,
    headX,
    headY,
    headR,
    npc.mood,
    frameCount,
    isTalking,
    pose,
    reaction
  );

  drawNpcHeadAccessory(ctx, def.accessory, headX, headY, headR, frameCount);

  ctx.restore();
}

export function drawNpcInteractPrompt(
  ctx: CanvasRenderingContext2D,
  npc: ExplorationNpcRuntime,
  frameCount: number,
  player?: { x: number; y: number; width: number; height: number }
): void {
  const def = getColouriteById(npc.id);
  const isPlayable = Boolean(def.playableFighterId);
  const bob = Math.sin(frameCount * 0.08) * 3;
  const label = def.name;
  const roleTag = isPlayable ? 'PLAYABLE' : 'NPC';
  let anchorY = npc.y - Math.round(162 * def.heightScale) + bob;

  ctx.save();
  ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
  const textW = ctx.measureText(label).width;
  ctx.font = '900 9px "Plus Jakarta Sans", sans-serif';
  const tagTextW = ctx.measureText(roleTag).width;
  const tagW = tagTextW + 10;
  const iconW = 11;
  const padX = 11;
  const pillW = padX * 2 + 5 + iconW + 7 + textW + 7 + tagW;
  const pillH = 31;
  const x = npc.x - pillW * 0.5;

  // Update 2D.9 (C3): Prevent NPC nameplate from overlapping the player's head/face when standing nearby
  if (player) {
    const pHalfW = player.width * 0.5 + 10;
    const pTop = player.y - player.height - 14;
    const pBottom = player.y;
    const horizOverlap = x < player.x + pHalfW && x + pillW > player.x - pHalfW;
    const tentativeTop = anchorY - pillH;
    const tentativeBottom = anchorY + 6;
    if (horizOverlap && tentativeBottom > pTop && tentativeTop < pBottom) {
      anchorY = Math.min(anchorY, pTop - 4 + bob * 0.5);
    }
  }

  const y = anchorY - pillH;

  // Update 2D.9 (C1): Strictly lineless warm-cream nameplate harmonised with ambient bubbles (zero strokes)
  ctx.fillStyle = 'rgba(20, 21, 28, 0.24)';
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 3, pillW, pillH, 10);
  ctx.fill();

  // Warm cream nameplate body
  ctx.fillStyle = isPlayable ? '#FFFBEB' : '#FAF6EC';
  ctx.beginPath();
  ctx.roundRect(x, y, pillW, pillH, 10);
  ctx.fill();

  // Left character colour accent bar (matches ambient speech bubbles)
  ctx.fillStyle = def.color === '#F8FAFC' ? '#94A3B8' : def.color;
  ctx.beginPath();
  ctx.roundRect(x, y, 5, pillH, [10, 0, 0, 10]);
  ctx.fill();

  // Soft lineless speech pointer triangle
  ctx.fillStyle = isPlayable ? '#FFFBEB' : '#FAF6EC';
  ctx.beginPath();
  ctx.moveTo(npc.x - 5, y + pillH - 1);
  ctx.lineTo(npc.x + 5, y + pillH - 1);
  ctx.lineTo(npc.x, y + pillH + 6);
  ctx.closePath();
  ctx.fill();

  // Non-colour-only shape indicator (strictly lineless):
  // Playable characters = rotated diamond (◆) with bright center dot
  // NPCs = crisp circle (●)
  const swatchX = x + padX + 8.5;
  const swatchY = y + pillH * 0.5;
  if (isPlayable) {
    ctx.save();
    ctx.translate(swatchX, swatchY);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = def.color === '#F8FAFC' ? '#64748B' : def.color;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-1.7, -1.7, 3.4, 3.4);
    ctx.restore();
  } else {
    ctx.fillStyle = def.color === '#F8FAFC' ? '#64748B' : def.color;
    ctx.beginPath();
    ctx.arc(swatchX, swatchY, 5.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Character Name
  const nameX = swatchX + 11;
  ctx.fillStyle = '#14151C';
  ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, nameX, y + pillH * 0.5 + 0.5);

  // Explicit Role Micro-Badge (`PLAYABLE` vs `NPC`, strictly lineless)
  const tagX = nameX + textW + 7;
  const tagH = 16;
  const tagY = y + (pillH - tagH) * 0.5;
  ctx.fillStyle = isPlayable ? '#14151C' : '#E2E8F0';
  ctx.beginPath();
  ctx.roundRect(tagX, tagY, tagW, tagH, 4);
  ctx.fill();

  ctx.fillStyle = isPlayable ? '#FACC15' : '#334155';
  ctx.font = '900 9px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(roleTag, tagX + tagW * 0.5, tagY + tagH * 0.5 + 0.5);

  ctx.restore();
}

export function renderExplorationNpcs(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  const stagedIds = state.story.activeScene
    ? new Set(state.story.activeScene.actors.map((a) => a.id))
    : null;
  const chaseActorId = state.story.activeChase?.actor.id ?? null;

  for (const npc of state.npcs) {
    if (stagedIds?.has(npc.id) || (chaseActorId && npc.id === chaseActorId)) continue;
    if (npc.x < viewLeft - 90 || npc.x > viewRight + 90) continue;
    const def = getColouriteById(npc.id);
    const rx = npc.physicalReaction ?? null;
    const isReactionWalkingAway = Boolean(
      rx &&
        rx.stepAwayTargetX !== null &&
        !rx.stepAwayDone &&
        rx.frame >= 44 &&
        Math.abs(npc.vx) > 0.2
    );
    const isAmbientSpeaking = Boolean(
      npc.ambientBubbleText && (npc.ambientBubbleAlpha ?? 0) > 0.05
    );
    const isReactionSpeaking = Boolean(
      rx && rx.frame < rx.durationFrames - 10
    );
    const isTalking =
      state.activeDialogue?.npcId === npc.id ||
      isAmbientSpeaking ||
      isReactionSpeaking;

    if (def.playableFighterId) {
      const npcGrounded = npc.grounded ?? true;
      const npcVy = npc.vy ?? 0;
      const npcAction: 'idle' | 'walk' | 'jump' | 'fall' = !npcGrounded
        ? npcVy < 0
          ? 'jump'
          : 'fall'
        : npc.moveBlend > 0.08
          ? 'walk'
          : 'idle';
      const npcSprintBlend = npc.running ? Math.min(1, Math.max(0.45, npc.moveBlend)) : 0;
      const stagedFocus =
        npc.mood === 'intense' || npc.mood === 'annoyed'
          ? 0.82
          : npc.mood === 'focused' || npc.mood === 'nervous'
            ? 0.45
            : npcSprintBlend > 0.4
              ? 0.35
              : 0;
      const activePose = rx
        ? isReactionWalkingAway
          ? undefined
          : rx.pose
        : npc.ambientPose;
      const activePoseFrame = rx ? rx.frame : npc.ambientPoseFrame;
      const activeReaction = rx
        ? isReactionWalkingAway
          ? undefined
          : rx.listenerReaction
        : npc.ambientReaction;
      const activeReactionFrame = rx ? rx.frame : npc.ambientReactionFrame;
      // Reuse the exact shared combat/exploration fighter rig for all 6 Core Colourites
      // and pass storyMood + storyPose + storyReaction + squash so playable NPCs react expressively!
      renderExplorationAvatar(ctx, {
        id: def.playableFighterId,
        scale: EXPLORATION_PHYSICS.avatarScale,
        x: npc.x,
        y: npc.y,
        vx: npc.vx,
        vy: npcVy,
        facing: npc.facing,
        grounded: npcGrounded,
        actionState: npcAction,
        walkCycle: npc.walkCycle,
        moveSpeedRatio: npc.moveBlend,
        sprintBlend: npcSprintBlend,
        doubleJumpCueFrames: 0,
        expression: {
          focus: stagedFocus,
          airborne: npcGrounded ? 0 : 1,
          airDir: npcGrounded ? 0 : npcVy < 0 ? 1 : -1,
          landImpact: 0,
          isBlinking: Boolean(npc.isBlinking && !rx && !isTalking),
        },
        squashX: rx ? rx.squashX : 1,
        squashY: rx ? rx.squashY : 1,
        frameCount: state.frameCount,
        shadowSurfaceY: getFloorYAt(state.area, npc.x),
        storyPose: activePose,
        storyPoseFrame: activePoseFrame,
        storyReaction: activeReaction,
        storyReactionFrame: activeReactionFrame,
        storyMood: npc.mood,
        storySpeaking: isTalking,
      });
    } else {
      const actingParams: NpcStoryActingParams | undefined = rx
        ? {
            pose: isReactionWalkingAway ? 'walk' : rx.pose,
            poseFrame: rx.frame,
            reaction: isReactionWalkingAway ? 'none' : rx.listenerReaction,
            reactionFrame: rx.frame,
            grounded: npc.grounded ?? true,
            vy: npc.vy ?? 0,
            groundY: getFloorYAt(state.area, npc.x),
            squashX: rx.squashX,
            squashY: rx.squashY,
          }
        : npc.ambientPose || npc.ambientReaction
          ? {
              pose: npc.ambientPose ?? 'idle',
              poseFrame: npc.ambientPoseFrame ?? 0,
              reaction: npc.ambientReaction ?? 'none',
              reactionFrame: npc.ambientReactionFrame ?? 0,
              grounded: npc.grounded ?? true,
              vy: npc.vy ?? 0,
              groundY: getFloorYAt(state.area, npc.x),
              squashX: 1,
              squashY: 1,
            }
          : undefined;
      drawLinelessColouriteNpc(ctx, def, npc, state.frameCount, isTalking, actingParams);
    }
  }
}

function wrapAmbientBubbleLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
      if (lines.length >= 2) break;
    }
  }
  if (current && lines.length < 3) {
    lines.push(current);
  }
  return lines;
}

function getReadableSpeakerTagColor(npcId: ColouriteNpcId, rawColor: string): string {
  // Ensure bright light colours (White, Yellow, Gold, Aquamarine, Turquoise) stay crisp on warm cream
  if (npcId === 'white') return '#475569';
  if (npcId === 'yellow') return '#A16207';
  if (npcId === 'gold') return '#A16207';
  if (npcId === 'aquamarine') return '#0F766E';
  if (npcId === 'turquoise') return '#0F766E';
  if (npcId === 'silver') return '#475569';
  return rawColor;
}

/**
 * Update 2D.5 Phase 2 — Strictly lineless world-space ambient speech bubbles
 * for autonomous character-to-character conversations (zero outlines, zero strokes).
 */
export function renderAmbientNpcSpeechBubbles(
  ctx: CanvasRenderingContext2D,
  state: ExplorationState,
  viewLeft: number,
  viewRight: number
): void {
  const hasPhysicalReactions = state.npcs.some((n) => Boolean(n.physicalReaction));
  if (
    state.story.activeScene ||
    state.story.activeChase ||
    state.activeDialogue ||
    (state.activeAmbientInteractions.length === 0 && !hasPhysicalReactions)
  ) {
    return;
  }

  for (const npc of state.npcs) {
    let text = npc.ambientBubbleText ?? null;
    let alpha = npc.ambientBubbleAlpha ?? 0;

    if (npc.physicalReaction) {
      const rx = npc.physicalReaction;
      text = rx.bubbleText;
      const fadeIn = Math.min(1, rx.frame / 7);
      const remaining = Math.max(0, rx.durationFrames - rx.frame);
      const fadeOut = Math.min(1, remaining / 18);
      alpha = Math.min(fadeIn, fadeOut);
    }

    if (!text || alpha <= 0.02) continue;
    if (npc.x < viewLeft - 140 || npc.x > viewRight + 140) continue;

    const def = getColouriteById(npc.id);
    const riseOffset = (1 - alpha) * 6;
    const hasErrandMarker = Boolean(
      getErrandStatusForNpc(state.explorationProgress, npc.id, state.areaId)
    );
    const extraLift =
      (state.nearbyNpcId === npc.id ? 42 : 12) + (hasErrandMarker ? 34 : 0);
    const anchorY = npc.y - Math.round(166 * def.heightScale) - extraLift + riseOffset;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

    ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
    const lines = wrapAmbientBubbleLines(ctx, text, 218);
    const maxLineW = lines.reduce(
      (acc, l) => Math.max(acc, ctx.measureText(l).width),
      0
    );

    ctx.font = '900 9.5px "Plus Jakarta Sans", sans-serif';
    const nameLabel = def.name.toUpperCase();
    const nameW = ctx.measureText(nameLabel).width;

    const padLeft = 15;
    const padRight = 13;
    const padY = 8;
    const lineH = 16;
    const headerH = 13;
    const contentW = Math.max(maxLineW, nameW + 6, 86);
    const bubbleW = Math.ceil(contentW + padLeft + padRight);
    const bubbleH = Math.ceil(padY * 2 + headerH + lines.length * lineH);

    const unclampedX = npc.x - bubbleW * 0.5;
    const bubbleX = Math.max(
      viewLeft + 14,
      Math.min(viewRight - bubbleW - 14, unclampedX)
    );
    const bubbleY = anchorY - bubbleH;
    const tailTipX = Math.max(
      bubbleX + 18,
      Math.min(bubbleX + bubbleW - 18, npc.x)
    );

    // 1. Flat tonal drop shadow (lineless, no stroke)
    ctx.fillStyle = 'rgba(20, 21, 28, 0.18)';
    ctx.beginPath();
    ctx.roundRect(bubbleX + 3, bubbleY + 4, bubbleW, bubbleH, 12);
    ctx.fill();

    // 2. Warm cream speech card fill
    ctx.fillStyle = '#FAF6EC';
    ctx.beginPath();
    ctx.roundRect(bubbleX, bubbleY, bubbleW, bubbleH, 12);
    ctx.fill();

    // 3. Flat speech pointer tail
    ctx.beginPath();
    ctx.moveTo(tailTipX - 7, bubbleY + bubbleH - 1);
    ctx.lineTo(tailTipX + 7, bubbleY + bubbleH - 1);
    ctx.lineTo(tailTipX, bubbleY + bubbleH + 8);
    ctx.closePath();
    ctx.fill();

    // 4. Left-edge signature colour bar (flat fill, no outline)
    ctx.fillStyle = def.id === 'white' ? '#94A3B8' : def.color;
    ctx.beginPath();
    ctx.roundRect(bubbleX + 5, bubbleY + 7, 4, bubbleH - 14, 2);
    ctx.fill();

    // 5. Speaker name micro-label
    ctx.fillStyle = getReadableSpeakerTagColor(def.id, def.color);
    ctx.font = '900 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(nameLabel, bubbleX + padLeft, bubbleY + padY - 1);

    // 6. Concise conversational line text
    ctx.fillStyle = '#14151C';
    ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
    for (let li = 0; li < lines.length; li += 1) {
      ctx.fillText(
        lines[li],
        bubbleX + padLeft,
        bubbleY + padY + headerH + li * lineH
      );
    }

    ctx.restore();
  }
}
