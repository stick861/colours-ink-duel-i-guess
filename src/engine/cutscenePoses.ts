import {
  CutsceneActorRenderState,
  CutsceneGestureLayer,
  CutsceneListenReaction,
  CutscenePose,
} from './cutscene';
import { FighterId } from './types';

export interface CutsceneAdditiveLayer {
  speaking?: boolean;
  listenReaction?: CutsceneListenReaction;
  listenPulse?: number;
  gestureLayer?: CutsceneGestureLayer;
  headNod?: number;
}

export interface CutscenePoseRig {
  hipX: number;
  hipY: number;
  shoulderX: number;
  shoulderY: number;
  spineCurve: number;
  headX: number;
  headY: number;
  leftFootX: number;
  leftFootY: number;
  rightFootX: number;
  rightFootY: number;
  kneeBendX: number;
  backHandX: number;
  backHandY: number;
  backElbowOffsetX: number;
  backElbowOffsetY: number;
  frontHandX: number;
  frontHandY: number;
  frontElbowOffsetX: number;
  frontElbowOffsetY: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpCutsceneRig(a: CutscenePoseRig, b: CutscenePoseRig, t: number): CutscenePoseRig {
  return {
    hipX: lerp(a.hipX, b.hipX, t),
    hipY: lerp(a.hipY, b.hipY, t),
    shoulderX: lerp(a.shoulderX, b.shoulderX, t),
    shoulderY: lerp(a.shoulderY, b.shoulderY, t),
    spineCurve: lerp(a.spineCurve, b.spineCurve, t),
    headX: lerp(a.headX, b.headX, t),
    headY: lerp(a.headY, b.headY, t),
    leftFootX: lerp(a.leftFootX, b.leftFootX, t),
    leftFootY: lerp(a.leftFootY, b.leftFootY, t),
    rightFootX: lerp(a.rightFootX, b.rightFootX, t),
    rightFootY: lerp(a.rightFootY, b.rightFootY, t),
    kneeBendX: lerp(a.kneeBendX, b.kneeBendX, t),
    backHandX: lerp(a.backHandX, b.backHandX, t),
    backHandY: lerp(a.backHandY, b.backHandY, t),
    backElbowOffsetX: lerp(a.backElbowOffsetX, b.backElbowOffsetX, t),
    backElbowOffsetY: lerp(a.backElbowOffsetY, b.backElbowOffsetY, t),
    frontHandX: lerp(a.frontHandX, b.frontHandX, t),
    frontHandY: lerp(a.frontHandY, b.frontHandY, t),
    frontElbowOffsetX: lerp(a.frontElbowOffsetX, b.frontElbowOffsetX, t),
    frontElbowOffsetY: lerp(a.frontElbowOffsetY, b.frontElbowOffsetY, t),
  };
}

export function computeCutscenePoseRig(
  pose: CutscenePose,
  fighterId: FighterId,
  hs: number,
  headR: number,
  poseFrame: number,
  walkCycle: number,
  speakPulse: number,
  seated = false,
  additive?: CutsceneAdditiveLayer
): CutscenePoseRig {
  const breathe = Math.sin(poseFrame * 0.11) * 1.5 * hs;
  const talkBob = speakPulse * 2.2 * hs;
  const talkGesture = speakPulse * 4.2 * hs;

  // Baseline neutral standing rig matching COLOURS lineup proportions (zero neck gap)
  const rig: CutscenePoseRig = {
    hipX: 0,
    hipY: -36 * hs,
    shoulderX: 0,
    shoulderY: -66 * hs + breathe,
    spineCurve: fighterId === 'black' ? -2.5 * hs : fighterId === 'white' ? 0 : -1 * hs,
    headX: 0,
    headY: -66 * hs - headR * 0.78 + breathe - talkBob * 0.4,
    leftFootX: -12 * hs,
    leftFootY: 0,
    rightFootX: 12 * hs,
    rightFootY: 0,
    kneeBendX: 3.5 * hs,
    backHandX: -15 * hs,
    backHandY: -40 * hs + breathe,
    backElbowOffsetX: -4 * hs,
    backElbowOffsetY: 5 * hs,
    frontHandX: 17 * hs,
    frontHandY: -42 * hs + breathe - talkGesture * 0.6,
    frontElbowOffsetX: 3 * hs,
    frontElbowOffsetY: 6 * hs,
  };

  switch (pose) {
    case 'idle': {
      // Subtle character-specific resting stance
      if (fighterId === 'black') {
        rig.spineCurve = -4 * hs;
        rig.backHandX = -11 * hs;
        rig.backHandY = -36 * hs;
        rig.frontHandX = 16 * hs;
        rig.frontHandY = -44 * hs - talkGesture * 0.7;
      } else if (fighterId === 'orange') {
        const bounce = Math.abs(Math.sin(poseFrame * 0.22)) * 3.5 * hs;
        rig.hipY -= bounce;
        rig.shoulderY -= bounce;
        rig.headY -= bounce;
        rig.frontHandX = 20 * hs;
        rig.frontHandY = -50 * hs - bounce;
        rig.backHandX = -18 * hs;
        rig.backHandY = -46 * hs - bounce;
      } else if (fighterId === 'blue') {
        rig.frontHandX = 12 * hs;
        rig.frontHandY = -46 * hs - talkGesture * 0.6;
        rig.backHandX = -10 * hs;
        rig.backHandY = -44 * hs;
      }
      break;
    }

    case 'walk': {
      const s = Math.sin(walkCycle);
      const lift = Math.abs(Math.cos(walkCycle)) * 4.5 * hs;
      rig.shoulderX = 4.5 * hs;
      rig.headX = 5.5 * hs;
      rig.spineCurve = 2.5 * hs;
      rig.hipY = -35 * hs - lift * 0.45;
      rig.shoulderY = -65 * hs - lift * 0.5;
      rig.headY = rig.shoulderY - headR * 0.78;
      rig.leftFootX = -15 * hs * s;
      rig.leftFootY = Math.min(0, s * 6 * hs);
      rig.rightFootX = 15 * hs * s;
      rig.rightFootY = Math.min(0, -s * 6 * hs);
      rig.kneeBendX = 6 * hs;
      rig.frontHandX = 4 * hs - s * 16 * hs;
      rig.frontHandY = -42 * hs;
      rig.backHandX = 4 * hs + s * 16 * hs;
      rig.backHandY = -42 * hs;
      break;
    }

    case 'run': {
      const s = Math.sin(walkCycle);
      const bounce = Math.abs(Math.cos(walkCycle)) * 6 * hs;
      rig.shoulderX = 11 * hs;
      rig.headX = 13 * hs;
      rig.spineCurve = 5 * hs;
      rig.hipY = -34 * hs - bounce * 0.5;
      rig.shoulderY = -61 * hs - bounce * 0.5;
      rig.headY = rig.shoulderY - headR * 0.75;
      rig.leftFootX = -20 * hs * s;
      rig.leftFootY = Math.min(0, s * 10 * hs);
      rig.rightFootX = 20 * hs * s;
      rig.rightFootY = Math.min(0, -s * 10 * hs);
      rig.kneeBendX = 10 * hs;
      rig.frontHandX = 12 * hs - s * 20 * hs;
      rig.frontHandY = -48 * hs;
      rig.frontElbowOffsetX = -6 * hs;
      rig.frontElbowOffsetY = 8 * hs;
      rig.backHandX = 4 * hs + s * 20 * hs;
      rig.backHandY = -44 * hs;
      rig.backElbowOffsetX = -8 * hs;
      rig.backElbowOffsetY = 8 * hs;
      break;
    }

    case 'step_back': {
      const s = Math.sin(walkCycle);
      rig.shoulderX = -6 * hs;
      rig.headX = -7 * hs;
      rig.spineCurve = -4 * hs;
      rig.leftFootX = -18 * hs + s * 8 * hs;
      rig.rightFootX = 10 * hs - s * 8 * hs;
      rig.frontHandX = 20 * hs;
      rig.frontHandY = -54 * hs;
      rig.backHandX = -18 * hs;
      rig.backHandY = -48 * hs;
      break;
    }

    case 'skid_stop': {
      rig.shoulderX = -11 * hs;
      rig.headX = -12 * hs;
      rig.spineCurve = -6 * hs;
      rig.hipY = -31 * hs;
      rig.shoulderY = -58 * hs;
      rig.headY = rig.shoulderY - headR * 0.76;
      rig.leftFootX = -8 * hs;
      rig.rightFootX = 22 * hs;
      rig.kneeBendX = -6 * hs;
      rig.frontHandX = 16 * hs;
      rig.frontHandY = -52 * hs;
      rig.backHandX = -24 * hs;
      rig.backHandY = -48 * hs;
      break;
    }

    case 'dash_in': {
      rig.shoulderX = 16 * hs;
      rig.headX = 19 * hs;
      rig.spineCurve = 6 * hs;
      rig.hipY = -32 * hs;
      rig.shoulderY = -56 * hs;
      rig.headY = rig.shoulderY - headR * 0.74;
      rig.leftFootX = -22 * hs;
      rig.leftFootY = -5 * hs;
      rig.rightFootX = 16 * hs;
      rig.kneeBendX = 11 * hs;
      rig.frontHandX = 24 * hs;
      rig.frontHandY = -48 * hs;
      rig.backHandX = -20 * hs;
      rig.backHandY = -46 * hs;
      break;
    }

    case 'dramatic_drop': {
      rig.shoulderX = 4 * hs;
      rig.headX = 5 * hs;
      rig.hipY = -38 * hs;
      rig.shoulderY = -66 * hs;
      rig.headY = rig.shoulderY - headR * 0.78;
      rig.leftFootX = -13 * hs;
      rig.leftFootY = -6 * hs;
      rig.rightFootX = 10 * hs;
      rig.rightFootY = -12 * hs;
      rig.kneeBendX = 10 * hs;
      rig.frontHandX = 26 * hs;
      rig.frontHandY = -72 * hs;
      rig.backHandX = -24 * hs;
      rig.backHandY = -74 * hs;
      break;
    }

    case 'jump': {
      rig.shoulderX = 4 * hs;
      rig.headX = 5 * hs;
      rig.hipY = -38 * hs;
      rig.shoulderY = -67 * hs;
      rig.headY = rig.shoulderY - headR * 0.78;
      rig.leftFootX = -10 * hs;
      rig.leftFootY = -9 * hs;
      rig.rightFootX = 14 * hs;
      rig.rightFootY = -14 * hs;
      rig.kneeBendX = 11 * hs;
      rig.frontHandX = 22 * hs;
      rig.frontHandY = -78 * hs;
      rig.backHandX = -18 * hs;
      rig.backHandY = -62 * hs;
      break;
    }

    case 'land_crouch':
    case 'crouch': {
      rig.hipX = -2 * hs;
      rig.hipY = -22 * hs;
      rig.shoulderX = 6 * hs;
      rig.shoulderY = -44 * hs;
      rig.spineCurve = 5 * hs;
      rig.headX = 8 * hs;
      rig.headY = rig.shoulderY - headR * 0.75;
      rig.leftFootX = -16 * hs;
      rig.rightFootX = 16 * hs;
      rig.kneeBendX = 12 * hs;
      rig.frontHandX = 22 * hs;
      rig.frontHandY = -26 * hs;
      rig.backHandX = -18 * hs;
      rig.backHandY = -28 * hs;
      break;
    }

    case 'sit_couch': {
      // Relaxed seated posture matching Warm Room couch cushion (couchSeatY = -26 -> hips at -42, feet on floor!)
      rig.hipX = -3 * hs;
      rig.hipY = -16 * hs;
      rig.shoulderX = -9 * hs;
      rig.shoulderY = -46 * hs + breathe * 0.6;
      rig.spineCurve = -6 * hs;
      rig.headX = -10 * hs;
      rig.headY = rig.shoulderY - headR * 0.78;
      rig.leftFootX = 10 * hs;
      rig.leftFootY = 24 * hs; // legs reach cleanly down onto living room floor from seat!
      rig.rightFootX = 22 * hs;
      rig.rightFootY = 24 * hs;
      rig.kneeBendX = 18 * hs;
      // Back arm casually draped along couch backrest, front hand resting on lap / gesturing
      rig.backHandX = -26 * hs;
      rig.backHandY = -44 * hs;
      rig.backElbowOffsetX = -6 * hs;
      rig.backElbowOffsetY = -4 * hs;
      rig.frontHandX = 14 * hs;
      rig.frontHandY = -24 * hs - talkGesture * 0.5;
      rig.frontElbowOffsetX = -2 * hs;
      rig.frontElbowOffsetY = 8 * hs;
      break;
    }

    case 'stand_up': {
      rig.hipX = 2 * hs;
      rig.hipY = -32 * hs;
      rig.shoulderX = 7 * hs;
      rig.shoulderY = -60 * hs;
      rig.spineCurve = 4 * hs;
      rig.headX = 7 * hs;
      rig.headY = rig.shoulderY - headR * 0.78;
      rig.leftFootX = -10 * hs;
      rig.rightFootX = 14 * hs;
      rig.kneeBendX = 8 * hs;
      rig.frontHandX = 16 * hs;
      rig.frontHandY = -38 * hs;
      rig.backHandX = -14 * hs;
      rig.backHandY = -40 * hs;
      break;
    }

    case 'turn_look': {
      const pivot = Math.sin(poseFrame * 0.14) * 3 * hs;
      rig.shoulderX = -2 * hs + pivot;
      rig.headX = -5 * hs + pivot;
      rig.spineCurve = -3 * hs;
      rig.frontHandX = 14 * hs;
      rig.frontHandY = -44 * hs;
      rig.backHandX = -16 * hs;
      rig.backHandY = -42 * hs;
      break;
    }

    case 'look_over_shoulder': {
      // Torso angled forward/seated, head turned cleanly back over shoulder!
      rig.hipX = -2 * hs;
      rig.shoulderX = -7 * hs;
      rig.shoulderY = -62 * hs + breathe * 0.6;
      rig.spineCurve = -5 * hs;
      rig.headX = -12 * hs;
      rig.headY = rig.shoulderY - headR * 0.78;
      rig.backHandX = -22 * hs;
      rig.backHandY = -46 * hs;
      rig.frontHandX = 12 * hs;
      rig.frontHandY = -40 * hs - talkGesture * 0.5;
      break;
    }

    case 'point_accuse': {
      // Dramatic forward lean + sharp accusing point straight at opponent/prop!
      const jab = Math.sin(poseFrame * 0.32) * 3.2 * hs + talkGesture * 0.5;
      rig.shoulderX = 9 * hs;
      rig.shoulderY = -64 * hs;
      rig.spineCurve = 4 * hs;
      rig.headX = 11 * hs;
      rig.headY = rig.shoulderY - headR * 0.78;
      rig.leftFootX = -16 * hs;
      rig.rightFootX = 17 * hs;
      rig.frontHandX = 37 * hs + jab;
      rig.frontHandY = -66 * hs - Math.sin(poseFrame * 0.25) * 2 * hs;
      rig.frontElbowOffsetX = 0;
      rig.frontElbowOffsetY = -1 * hs;
      // Back hand firmly on hip!
      rig.backHandX = -7 * hs;
      rig.backHandY = -38 * hs;
      rig.backElbowOffsetX = -14 * hs;
      rig.backElbowOffsetY = 0;
      break;
    }

    case 'shrug': {
      // Classic cartoon shrug: raised shoulders, both palms out, amused/unbothered lean!
      const bob = Math.sin(poseFrame * 0.2) * 2.4 * hs;
      rig.shoulderX = -2 * hs;
      rig.shoulderY = -68 * hs - bob;
      rig.headX = -3 * hs;
      rig.headY = rig.shoulderY - headR * 0.74;
      rig.frontHandX = 27 * hs;
      rig.frontHandY = -62 * hs - bob - talkGesture * 0.6;
      rig.frontElbowOffsetX = -3 * hs;
      rig.frontElbowOffsetY = 12 * hs;
      rig.backHandX = -26 * hs;
      rig.backHandY = -62 * hs - bob;
      rig.backElbowOffsetX = 3 * hs;
      rig.backElbowOffsetY = 12 * hs;
      break;
    }

    case 'cross_arms': {
      // Cool arms folded across chest + subtle impatient foot tap!
      const tap = poseFrame % 28 < 7 ? -3.5 * hs : 0;
      rig.shoulderX = -4 * hs;
      rig.spineCurve = -4 * hs;
      rig.headX = -3 * hs;
      rig.rightFootY = tap;
      rig.frontHandX = -6 * hs;
      rig.frontHandY = -52 * hs;
      rig.frontElbowOffsetX = 16 * hs;
      rig.frontElbowOffsetY = 9 * hs;
      rig.backHandX = 11 * hs;
      rig.backHandY = -53 * hs;
      rig.backElbowOffsetX = -14 * hs;
      rig.backElbowOffsetY = 9 * hs;
      break;
    }

    case 'facepalm': {
      // Hand slapped right over forehead in total disbelief!
      rig.shoulderX = -3 * hs;
      rig.shoulderY = -63 * hs;
      rig.spineCurve = -3 * hs;
      rig.headX = 2 * hs;
      rig.headY = rig.shoulderY - headR * 0.72 + 2 * hs;
      rig.frontHandX = rig.headX + 5 * hs;
      rig.frontHandY = rig.headY - 2 * hs;
      rig.frontElbowOffsetX = 16 * hs;
      rig.frontElbowOffsetY = 8 * hs;
      rig.backHandX = -14 * hs;
      rig.backHandY = -36 * hs;
      break;
    }

    case 'wave_hi': {
      // Cheerful / hyperactive waving hand high above shoulder!
      const wave = Math.sin(poseFrame * 0.45) * 10 * hs;
      rig.shoulderX = 2 * hs;
      rig.headX = 3 * hs;
      rig.frontHandX = 22 * hs + wave;
      rig.frontHandY = -88 * hs;
      rig.frontElbowOffsetX = 9 * hs;
      rig.frontElbowOffsetY = 4 * hs;
      rig.backHandX = -15 * hs;
      rig.backHandY = -40 * hs;
      break;
    }

    case 'hands_up_frustrated': {
      // Both arms thrown wide up in exasperated "ARE YOU SERIOUS?!" gesture!
      const shake = Math.sin(poseFrame * 0.65) * 2.5 * hs;
      rig.shoulderX = -2 * hs + shake * 0.4;
      rig.shoulderY = -65 * hs;
      rig.headX = -1 * hs + shake * 0.5;
      rig.headY = rig.shoulderY - headR * 0.78;
      rig.leftFootX = -15 * hs;
      rig.rightFootX = 15 * hs;
      rig.frontHandX = 29 * hs + shake;
      rig.frontHandY = -88 * hs - talkGesture * 0.5;
      rig.frontElbowOffsetX = 6 * hs;
      rig.frontElbowOffsetY = 9 * hs;
      rig.backHandX = -29 * hs - shake;
      rig.backHandY = -86 * hs;
      rig.backElbowOffsetX = -6 * hs;
      rig.backElbowOffsetY = 9 * hs;
      break;
    }

    case 'lean_back_smug': {
      // Cocky S-curve lean back, one hand on hip, front hand gesturing casually!
      rig.hipX = 4 * hs;
      rig.shoulderX = -9 * hs;
      rig.shoulderY = -64 * hs + breathe;
      rig.spineCurve = -7 * hs;
      rig.headX = -10 * hs;
      rig.headY = rig.shoulderY - headR * 0.8;
      rig.leftFootX = -14 * hs;
      rig.rightFootX = 16 * hs;
      rig.backHandX = -2 * hs;
      rig.backHandY = -36 * hs;
      rig.backElbowOffsetX = -15 * hs;
      rig.backElbowOffsetY = 2 * hs;
      rig.frontHandX = 20 * hs;
      rig.frontHandY = -56 * hs - talkGesture;
      rig.frontElbowOffsetX = 2 * hs;
      rig.frontElbowOffsetY = 9 * hs;
      break;
    }

    case 'unimpressed_stare': {
      // Deadpan straight-backed, arms low/relaxed, completely unbothered!
      rig.shoulderX = -1 * hs;
      rig.spineCurve = -1 * hs;
      rig.headX = -1 * hs;
      rig.leftFootX = -9 * hs;
      rig.rightFootX = 9 * hs;
      rig.frontHandX = 11 * hs;
      rig.frontHandY = -35 * hs;
      rig.backHandX = -11 * hs;
      rig.backHandY = -35 * hs;
      break;
    }

    case 'celebrate': {
      // Triumphant victory pose with fists pumping skyward!
      const pump = Math.sin(poseFrame * 0.35) * 6 * hs;
      rig.shoulderX = 2 * hs;
      rig.shoulderY = -68 * hs;
      rig.headX = 2 * hs;
      rig.headY = rig.shoulderY - headR * 0.82;
      rig.leftFootX = -15 * hs;
      rig.rightFootX = 15 * hs;
      rig.frontHandX = 24 * hs;
      rig.frontHandY = -92 * hs - pump;
      rig.frontElbowOffsetX = 7 * hs;
      rig.frontElbowOffsetY = 6 * hs;
      rig.backHandX = -22 * hs;
      rig.backHandY = -88 * hs + pump * 0.6;
      rig.backElbowOffsetX = -7 * hs;
      rig.backElbowOffsetY = 6 * hs;
      break;
    }

    case 'laugh_cackle': {
      // Arched-back unhinged villain cackle!
      const cackle = Math.sin(poseFrame * 0.55) * 4 * hs;
      rig.hipX = 5 * hs;
      rig.shoulderX = -11 * hs;
      rig.shoulderY = -63 * hs + cackle * 0.5;
      rig.spineCurve = -8 * hs;
      rig.headX = -15 * hs;
      rig.headY = rig.shoulderY - headR * 0.82 - Math.abs(cackle) * 0.4;
      rig.leftFootX = -15 * hs;
      rig.rightFootX = 16 * hs;
      rig.frontHandX = 28 * hs;
      rig.frontHandY = -74 * hs + cackle;
      rig.backHandX = -26 * hs;
      rig.backHandY = -72 * hs - cackle;
      break;
    }

    case 'taunt_beckon': {
      // Leaning back with front hand doing "bring it on" beckon curl!
      const curl = Math.sin(poseFrame * 0.38) * 6 * hs;
      rig.shoulderX = -5 * hs;
      rig.spineCurve = -5 * hs;
      rig.headX = -5 * hs;
      rig.frontHandX = 26 * hs - Math.max(0, curl);
      rig.frontHandY = -64 * hs - Math.abs(curl) * 0.5;
      rig.frontElbowOffsetX = 4 * hs;
      rig.frontElbowOffsetY = 8 * hs;
      rig.backHandX = -12 * hs;
      rig.backHandY = -38 * hs;
      break;
    }

    case 'confused_tilt': {
      // Curious head tilt + hand scratching cheek/head!
      rig.shoulderX = 2 * hs;
      rig.headX = 6 * hs;
      rig.headY = rig.shoulderY - headR * 0.76 + 1.5 * hs;
      rig.frontHandX = rig.headX + 10 * hs;
      rig.frontHandY = rig.headY - 4 * hs;
      rig.frontElbowOffsetX = 14 * hs;
      rig.frontElbowOffsetY = 6 * hs;
      rig.backHandX = -14 * hs;
      rig.backHandY = -40 * hs;
      break;
    }

    case 'shock_jolt': {
      // Startled comic hop/jolt!
      rig.shoulderX = -7 * hs;
      rig.shoulderY = -67 * hs;
      rig.spineCurve = -6 * hs;
      rig.headX = -9 * hs;
      rig.headY = rig.shoulderY - headR * 0.82;
      rig.leftFootX = -16 * hs;
      rig.rightFootX = 15 * hs;
      rig.frontHandX = 26 * hs;
      rig.frontHandY = -76 * hs;
      rig.backHandX = -26 * hs;
      rig.backHandY = -74 * hs;
      break;
    }

    case 'rage_shake': {
      // Hunched trembling fury with clenched shaking fists!
      const tremX = Math.sin(poseFrame * 1.4) * 2.8 * hs;
      const tremY = Math.cos(poseFrame * 1.7) * 1.8 * hs;
      rig.hipY = -33 * hs;
      rig.shoulderX = 6 * hs + tremX;
      rig.shoulderY = -60 * hs + tremY;
      rig.spineCurve = 5 * hs;
      rig.headX = 8 * hs + tremX * 1.2;
      rig.headY = rig.shoulderY - headR * 0.75;
      rig.leftFootX = -17 * hs;
      rig.rightFootX = 17 * hs;
      rig.frontHandX = 20 * hs + tremX;
      rig.frontHandY = -44 * hs + tremY;
      rig.frontElbowOffsetX = 8 * hs;
      rig.frontElbowOffsetY = 6 * hs;
      rig.backHandX = -20 * hs - tremX;
      rig.backHandY = -44 * hs - tremY;
      rig.backElbowOffsetX = -8 * hs;
      rig.backElbowOffsetY = 6 * hs;
      break;
    }

    case 'nervous_fidget': {
      // Classic anxious Blue/Orange fidget: hunched slightly, hands nervously up near chest!
      const fidget = Math.sin(poseFrame * 0.42) * 2.2 * hs;
      rig.shoulderX = 2 * hs;
      rig.shoulderY = -63 * hs;
      rig.spineCurve = 2 * hs;
      rig.headX = 3 * hs;
      rig.headY = rig.shoulderY - headR * 0.75;
      rig.leftFootX = -8 * hs;
      rig.rightFootX = 9 * hs;
      rig.frontHandX = 12 * hs + fidget;
      rig.frontHandY = -52 * hs - Math.abs(fidget) * 0.6;
      rig.frontElbowOffsetX = 6 * hs;
      rig.frontElbowOffsetY = 9 * hs;
      rig.backHandX = 4 * hs - fidget;
      rig.backHandY = -50 * hs;
      rig.backElbowOffsetX = -9 * hs;
      rig.backElbowOffsetY = 9 * hs;
      break;
    }

    case 'recoil': {
      rig.shoulderX = -13 * hs;
      rig.shoulderY = -61 * hs;
      rig.spineCurve = -7 * hs;
      rig.headX = -16 * hs;
      rig.headY = rig.shoulderY - headR * 0.78;
      rig.leftFootX = -18 * hs;
      rig.rightFootX = 12 * hs;
      rig.frontHandX = 18 * hs;
      rig.frontHandY = -66 * hs;
      rig.backHandX = -24 * hs;
      rig.backHandY = -58 * hs;
      break;
    }

    case 'ko_slump': {
      rig.hipX = -6 * hs;
      rig.hipY = -14 * hs;
      rig.shoulderX = -18 * hs;
      rig.shoulderY = -28 * hs;
      rig.spineCurve = -6 * hs;
      rig.headX = -22 * hs;
      rig.headY = rig.shoulderY - headR * 0.55;
      rig.leftFootX = 6 * hs;
      rig.rightFootX = 24 * hs;
      rig.kneeBendX = 8 * hs;
      rig.frontHandX = 4 * hs;
      rig.frontHandY = -8 * hs;
      rig.backHandX = -26 * hs;
      rig.backHandY = -6 * hs;
      break;
    }

    case 'sword_draw': {
      // Smooth unsheathing sweep from hip across body to ready slash guard!
      const p = Math.min(1, poseFrame / 18);
      rig.shoulderX = lerp(-4, 7, p) * hs;
      rig.headX = lerp(-3, 8, p) * hs;
      rig.spineCurve = lerp(-3, 3, p) * hs;
      rig.leftFootX = -15 * hs;
      rig.rightFootX = 16 * hs;
      rig.frontHandX = lerp(-12, 28, p) * hs;
      rig.frontHandY = lerp(-34, -58, p) * hs;
      rig.frontElbowOffsetX = lerp(-8, 4, p) * hs;
      rig.frontElbowOffsetY = 6 * hs;
      rig.backHandX = -14 * hs;
      rig.backHandY = -42 * hs;
      break;
    }

    case 'sword_swing': {
      const windup = poseFrame < 7;
      rig.shoulderX = (windup ? -8 : 13) * hs;
      rig.headX = (windup ? -6 : 14) * hs;
      rig.spineCurve = (windup ? -5 : 6) * hs;
      rig.leftFootX = -18 * hs;
      rig.rightFootX = 20 * hs;
      rig.frontHandX = (windup ? -22 : 34) * hs;
      rig.frontHandY = (windup ? -78 : -48) * hs;
      rig.backHandX = -18 * hs;
      rig.backHandY = -48 * hs;
      break;
    }

    case 'blade_salute': {
      // White's refined vertical sword salute!
      rig.shoulderX = -2 * hs;
      rig.spineCurve = -1 * hs;
      rig.headX = 0;
      rig.leftFootX = -13 * hs;
      rig.rightFootX = 13 * hs;
      rig.frontHandX = 22 * hs;
      rig.frontHandY = -66 * hs;
      rig.frontElbowOffsetX = 4 * hs;
      rig.frontElbowOffsetY = 10 * hs;
      rig.backHandX = -19 * hs;
      rig.backHandY = -44 * hs;
      rig.backElbowOffsetX = -6 * hs;
      rig.backElbowOffsetY = 6 * hs;
      break;
    }

    case 'tk_channel': {
      // Blue channeling cyan telekinesis with focused outstretched palms!
      const hum = Math.sin(poseFrame * 0.25) * 2.5 * hs;
      rig.shoulderX = 6 * hs;
      rig.headX = 7 * hs;
      rig.spineCurve = 3 * hs;
      rig.leftFootX = -15 * hs;
      rig.rightFootX = 15 * hs;
      rig.frontHandX = 32 * hs;
      rig.frontHandY = -62 * hs + hum;
      rig.frontElbowOffsetX = 2 * hs;
      rig.frontElbowOffsetY = 4 * hs;
      rig.backHandX = 18 * hs;
      rig.backHandY = -56 * hs - hum;
      rig.backElbowOffsetX = -4 * hs;
      rig.backElbowOffsetY = 8 * hs;
      break;
    }

    case 'tk_hover': {
      // Levitating mid-air surrounded by psychic rings!
      const sway = Math.sin(poseFrame * 0.16) * 3.5 * hs;
      rig.shoulderX = -2 * hs;
      rig.headX = -1 * hs;
      rig.spineCurve = -3 * hs;
      rig.leftFootX = -9 * hs + sway * 0.4;
      rig.leftFootY = -6 * hs;
      rig.rightFootX = 10 * hs - sway * 0.4;
      rig.rightFootY = -12 * hs;
      rig.kneeBendX = 8 * hs;
      rig.frontHandX = 28 * hs;
      rig.frontHandY = -72 * hs + sway;
      rig.backHandX = -26 * hs;
      rig.backHandY = -70 * hs - sway;
      break;
    }

    case 'power_steal_aura': {
      // Red crouched mischievously with crimson copying claws raised!
      const twitch = Math.sin(poseFrame * 0.42) * 3 * hs;
      rig.hipY = -30 * hs;
      rig.shoulderX = 9 * hs;
      rig.shoulderY = -57 * hs;
      rig.spineCurve = 5 * hs;
      rig.headX = 11 * hs;
      rig.headY = rig.shoulderY - headR * 0.76;
      rig.leftFootX = -18 * hs;
      rig.rightFootX = 17 * hs;
      rig.kneeBendX = 9 * hs;
      rig.frontHandX = 30 * hs + twitch;
      rig.frontHandY = -64 * hs - twitch * 0.5;
      rig.frontElbowOffsetX = 4 * hs;
      rig.frontElbowOffsetY = 9 * hs;
      rig.backHandX = -18 * hs - twitch;
      rig.backHandY = -54 * hs;
      break;
    }

    case 'angry_transform': {
      // Explosive Angry Green power-up stance: stomped wide, roaring, arms clenched down-outward!
      const quake = Math.sin(poseFrame * 1.1) * 2.5 * hs;
      rig.hipY = -30 * hs;
      rig.shoulderX = 4 * hs + quake;
      rig.shoulderY = -58 * hs;
      rig.spineCurve = -3 * hs;
      rig.headX = 2 * hs + quake;
      rig.headY = rig.shoulderY - headR * 0.8;
      rig.leftFootX = -22 * hs;
      rig.rightFootX = 22 * hs;
      rig.kneeBendX = 8 * hs;
      rig.frontHandX = 30 * hs + quake;
      rig.frontHandY = -44 * hs;
      rig.frontElbowOffsetX = 8 * hs;
      rig.frontElbowOffsetY = -4 * hs;
      rig.backHandX = -30 * hs - quake;
      rig.backHandY = -44 * hs;
      rig.backElbowOffsetX = -8 * hs;
      rig.backElbowOffsetY = -4 * hs;
      break;
    }

    case 'jail_orb_twirl': {
      // Black casually tossing / spinning a glowing dark Jail-Orb above front hand!
      const toss = Math.sin(poseFrame * 0.25) * 4 * hs;
      rig.shoulderX = -5 * hs;
      rig.spineCurve = -5 * hs;
      rig.headX = -4 * hs;
      rig.backHandX = -10 * hs;
      rig.backHandY = -36 * hs;
      rig.backElbowOffsetX = -10 * hs;
      rig.backElbowOffsetY = 2 * hs;
      rig.frontHandX = 22 * hs;
      rig.frontHandY = -56 * hs + toss * 0.4;
      rig.frontElbowOffsetX = 2 * hs;
      rig.frontElbowOffsetY = 10 * hs;
      break;
    }

    case 'battle_stance': {
      rig.hipY = -33 * hs;
      rig.shoulderX = 6 * hs;
      rig.shoulderY = -61 * hs + breathe;
      rig.spineCurve = 3 * hs;
      rig.headX = 7 * hs;
      rig.headY = rig.shoulderY - headR * 0.78;
      rig.leftFootX = -17 * hs;
      rig.rightFootX = 18 * hs;
      rig.kneeBendX = 8 * hs;
      rig.frontHandX = 26 * hs;
      rig.frontHandY = -54 * hs + breathe;
      rig.backHandX = -15 * hs;
      rig.backHandY = -50 * hs;
      break;
    }

    case 'clash_lunge': {
      rig.hipY = -31 * hs;
      rig.shoulderX = 16 * hs;
      rig.shoulderY = -55 * hs;
      rig.spineCurve = 7 * hs;
      rig.headX = 18 * hs;
      rig.headY = rig.shoulderY - headR * 0.74;
      rig.leftFootX = -24 * hs;
      rig.rightFootX = 22 * hs;
      rig.kneeBendX = 12 * hs;
      rig.frontHandX = 36 * hs;
      rig.frontHandY = -58 * hs;
      rig.backHandX = -20 * hs;
      rig.backHandY = -50 * hs;
      break;
    }
  }

  // Keep lower body cleanly seated on the couch when performing upper-body acting poses while seated!
  if (seated && pose !== 'sit_couch') {
    const dy = -16 * hs - rig.hipY;
    rig.hipX = -3 * hs;
    rig.hipY = -16 * hs;
    rig.shoulderY += dy;
    rig.headY += dy;
    rig.backHandY += dy;
    rig.frontHandY += dy;
    rig.leftFootX = 10 * hs;
    rig.leftFootY = 24 * hs;
    rig.rightFootX = 22 * hs;
    rig.rightFootY = 24 * hs;
    rig.kneeBendX = 18 * hs;
  }

  // Lightweight additive continuous acting layers (never break grounded feet or overwrite base pose!)
  if (additive && pose !== 'ko_slump') {
    const lp = additive.listenPulse ?? 0;
    const gl = additive.gestureLayer ?? 'none';
    const lr = additive.listenReaction ?? 'none';
    const nod = additive.headNod ?? 0;

    // 1. Subtle expressive head bob / tilt
    rig.headY += nod * 2.2 * hs;
    rig.headX += nod * 1.1 * hs;

    // 2. Signature gesture combinations
    switch (gl) {
      case 'talk_walk': {
        // Walking while talking: front hand lifts naturally to converse while stride continues
        const g = 0.45 + speakPulse * 0.55;
        rig.frontHandX = lerp(rig.frontHandX, 22 * hs + speakPulse * 4 * hs, 0.72);
        rig.frontHandY = lerp(rig.frontHandY, -50 * hs - speakPulse * 6 * hs, 0.72);
        rig.frontElbowOffsetX = 4 * hs;
        rig.frontElbowOffsetY = 9 * hs;
        rig.headX += 1.8 * hs * g;
        break;
      }
      case 'seated_shrug': {
        // Casual couch acting: expressive palm/shoulder micro-lift while staying firmly seated
        const wave = Math.sin(poseFrame * 0.14) * 2.4 * hs + speakPulse * 3.5 * hs;
        rig.shoulderY -= Math.max(0, wave * 0.4);
        rig.frontHandY -= wave * 0.9;
        rig.frontHandX += Math.sin(poseFrame * 0.12) * 2.5 * hs;
        break;
      }
      case 'point_shift': {
        // Green shifting his weight angrily while jabbing a finger or fuming
        const shift = Math.sin(poseFrame * 0.24) * 3.8 * hs;
        rig.shoulderX += shift;
        rig.headX += shift * 1.1;
        rig.frontHandX += shift * 1.35;
        rig.frontHandY -= Math.abs(shift) * 0.45;
        break;
      }
      case 'tk_conduct': {
        // Blue smoothly conducting orbiting textbooks with both glowing hands
        const c1 = Math.cos(poseFrame * 0.15) * 4.5 * hs;
        const s1 = Math.sin(poseFrame * 0.15) * 4.5 * hs;
        rig.frontHandX += c1;
        rig.frontHandY += s1;
        rig.backHandX -= c1 * 0.85;
        rig.backHandY -= s1 * 0.85;
        break;
      }
      case 'bounce_wave': {
        // Orange bouncy energy while waving or hyping up (keeps feet grounded/springy)
        const spring = Math.abs(Math.sin(poseFrame * 0.24)) * 3.2 * hs;
        rig.hipY -= spring * 0.6;
        rig.shoulderY -= spring;
        rig.headY -= spring * 1.1;
        rig.frontHandY -= spring * 1.2;
        rig.frontHandX += Math.sin(poseFrame * 0.34) * 3.2 * hs;
        break;
      }
      case 'mischief_flick': {
        // Red cocky lean + mischievous wrist flick while laughing or scheming
        const flick = Math.sin(poseFrame * 0.26) * 4.2 * hs;
        rig.shoulderX -= 2.2 * hs;
        rig.frontHandX += flick;
        rig.frontHandY -= Math.abs(flick) * 0.55;
        break;
      }
      case 'sword_adjust': {
        // White composed, minimal hilt-hand adjustment (spine stays razor-straight)
        const adj = Math.sin(poseFrame * 0.1) * 1.8 * hs;
        rig.frontHandY += adj;
        rig.frontHandX += adj * 0.6;
        break;
      }
    }

    // 3. Natural listening micro-reactions while the other fighter speaks
    if (lp > 0.02) {
      switch (lr) {
        case 'eye_roll':
          rig.headX -= 2.4 * hs * lp;
          rig.headY -= 1.6 * hs * lp;
          rig.shoulderY += 1.4 * hs * lp;
          break;
        case 'lean_back':
          rig.shoulderX -= 4.5 * hs * lp;
          rig.headX -= 5.2 * hs * lp;
          rig.spineCurve -= 2.5 * hs * lp;
          break;
        case 'scoff':
          rig.shoulderX -= 3.2 * hs * lp;
          rig.headX -= 3.6 * hs * lp;
          rig.frontHandY -= 3.5 * hs * lp;
          break;
        case 'fidget': {
          const jitter = Math.sin(poseFrame * 0.55) * 2.2 * hs * lp;
          rig.frontHandX += jitter;
          rig.backHandX -= jitter;
          rig.shoulderY += 1.5 * hs * lp;
          break;
        }
        case 'nod': {
          const bounce = Math.abs(Math.sin(poseFrame * 0.36)) * 2.8 * hs * lp;
          rig.headY += bounce;
          rig.shoulderY += bounce * 0.4;
          break;
        }
        case 'glance':
          rig.headX += 2.6 * hs * lp;
          break;
      }
    }
  }

  return rig;
}

export function evaluateBlendedCutsceneRig(
  actor: CutsceneActorRenderState,
  hs: number,
  headR: number,
  walkCycle: number
): CutscenePoseRig {
  const additive: CutsceneAdditiveLayer = {
    speaking: actor.speaking,
    listenReaction: actor.listenReaction,
    listenPulse: actor.listenPulse,
    gestureLayer: actor.gestureLayer,
    headNod: actor.headNod,
  };
  const current = computeCutscenePoseRig(
    actor.pose,
    actor.fighterId,
    hs,
    headR,
    actor.poseFrame,
    walkCycle,
    actor.speakPulse,
    actor.seated,
    additive
  );
  if (actor.poseBlend >= 0.99 || actor.prevPose === actor.pose) {
    return current;
  }
  const previous = computeCutscenePoseRig(
    actor.prevPose,
    actor.fighterId,
    hs,
    headR,
    actor.poseFrame,
    walkCycle,
    actor.speakPulse,
    actor.prevPose === 'sit_couch' || actor.seated,
    additive
  );
  return lerpCutsceneRig(previous, current, actor.poseBlend);
}
