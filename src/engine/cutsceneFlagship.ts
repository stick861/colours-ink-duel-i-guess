import { FIGHTERS } from './fighters';
import { FighterId } from './types';
import {
  ArenaAnchorMap,
  CutsceneActionSegment,
  CutsceneBeat,
  CutsceneEmotion,
  CutsceneEnvEvent,
  CutscenePose,
  CutsceneScript,
} from './cutscene';

export interface FlagshipSceneMeta {
  p1Id: FighterId;
  p2Id: FighterId;
  stageNumber: number;
  episodeLabel: string;
  title: string;
  subtitle: string;
  arenaTheme: CutsceneScript['arenaTheme'];
  stageType: CutsceneScript['stageType'];
  isBoss: boolean;
  bossTitle: string;
  introP1Line: string;
  introP2Line: string;
  variant: 'story' | 'ensemble_story' | 'boss_rush';
}

export interface FlagshipNarrativeSpec {
  openLine: string;
  openSpeaker: 'p1' | 'p2';
  openDirection: string;
  escalateLine: string;
  escalateSpeaker: 'p1' | 'p2';
  escalateDirection: string;
  clashLine: string;
  clashSpeaker: 'p1' | 'p2';
  clashDirection: string;
}

export interface FlagshipActorProfile {
  entryPose: CutscenePose;
  entrySettle: CutscenePose;
  idlePose: CutscenePose;
  smugPose: CutscenePose;
  tauntPose: CutscenePose;
  signaturePose: CutscenePose;
  frustratedPose: CutscenePose;
  defaultEmotion: CutsceneEmotion;
  challengeEmotion: CutsceneEmotion;
  signatureFx: CutsceneBeat['fx'];
}

/* ============================================================================
 * 1. BLACK EPISODE 2 — "NO SWORDS INDOORS" (FLAGSHIP LIVING ROOM EPISODE)
 * ============================================================================ */

export function buildBlackEp2CouchDoorScene(
  meta: FlagshipSceneMeta,
  a: ArenaAnchorMap
): CutsceneScript {
  return {
    id: `cutscene-${meta.variant}-${meta.p1Id}-${meta.stageNumber}-pre`,
    episodeLabel: meta.episodeLabel,
    title: meta.title,
    subtitle: meta.subtitle,
    arenaTheme: meta.arenaTheme,
    stageType: meta.stageType,
    p1Id: meta.p1Id,
    p2Id: meta.p2Id,
    phase: 'pre_fight',
    beats: [
      {
        id: 'black-ep2-b1',
        speaker: 'p2',
        line: 'Why does it sound like somebody is swinging a sword in my living room?!',
        stageDirection:
          'Black lounges lazily on the sofa until Green blasts open the STAY OUT door and points straight at HOUSE RULES!',
        durationFrames: 160,
        cameraShot: 'establishing',
        cameraTrack: [
          { frame: 0, shot: 'establishing', offsetX: -125, lerp: 0.1 },
          { frame: 28, shot: 'whip_p2', offsetX: 35, lerp: 0.25 },
          { frame: 96, shot: 'medium_two', lerp: 0.11 },
        ],
        envEvents: [
          { frame: 24, duration: 30, kind: 'door_slam_left', intensity: 1.25 },
          { frame: 30, duration: 28, kind: 'house_rules_tilt', intensity: 0.65 },
          { frame: 76, duration: 20, kind: 'ground_dust', x: -332, intensity: 1.05 },
        ],
        fxEvents: [
          { frame: 24, duration: 18, kind: 'dust_stomp', shakeFrames: 10, shakeIntensity: 7 },
        ],
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 46,
            fromX: a.couchRightX,
            toX: a.couchRightX,
            fromY: a.couchSeatY,
            toY: a.couchSeatY,
            facing: 1,
            pose: 'sit_couch',
            emotion: 'smug',
            seated: true,
            propAction: 'sword_sheathed',
          },
          {
            startFrame: 46,
            endFrame: 160,
            fromX: a.couchRightX,
            toX: a.couchRightX,
            fromY: a.couchSeatY,
            toY: a.couchSeatY,
            facing: -1,
            pose: 'look_over_shoulder',
            emotion: 'unimpressed',
            seated: true,
            popup: 'question',
            propAction: 'sword_sheathed',
          },
        ],
        p2Segments: [
          {
            startFrame: 0,
            endFrame: 24,
            fromX: a.doorLeftX - 18,
            toX: a.doorLeftX - 18,
            facing: 1,
            pose: 'crouch',
            emotion: 'angry',
          },
          {
            startFrame: 24,
            endFrame: 80,
            fromX: a.doorLeftX,
            toX: -326,
            facing: 1,
            pose: 'run',
            emotion: 'angry',
            ease: 'easeOut',
            popup: 'anger',
          },
          {
            startFrame: 80,
            endFrame: 160,
            fromX: -326,
            toX: -326,
            facing: 1,
            pose: 'point_accuse',
            emotion: 'angry',
            popup: 'anger',
          },
        ],
      },
      {
        id: 'black-ep2-b2',
        speaker: 'p2',
        line: meta.introP2Line,
        stageDirection:
          'Green stomps past the tilted HOUSE RULES frame—bouncing the couch—while Black answers with a lazy seated shrug.',
        durationFrames: 172,
        cameraShot: 'focus_p2',
        cameraTrack: [
          { frame: 0, shot: 'focus_p2', offsetX: 52, lerp: 0.14 },
          { frame: 90, shot: 'medium_two', lerp: 0.12 },
        ],
        envEvents: [
          { frame: 20, duration: 38, kind: 'house_rules_tilt', intensity: 1.3 },
          { frame: 22, duration: 26, kind: 'couch_bounce', intensity: 1.05 },
          { frame: 26, duration: 30, kind: 'chess_rattle', intensity: 0.9 },
        ],
        fxEvents: [
          { frame: 20, duration: 28, kind: 'rage_burst', shakeFrames: 10, shakeIntensity: 7 },
        ],
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 44,
            fromX: a.couchRightX,
            toX: a.couchRightX,
            fromY: a.couchSeatY,
            toY: a.couchSeatY,
            facing: -1,
            pose: 'look_over_shoulder',
            emotion: 'unimpressed',
            seated: true,
            propAction: 'sword_sheathed',
          },
          {
            startFrame: 44,
            endFrame: 120,
            fromX: a.couchRightX,
            toX: a.couchRightX,
            fromY: a.couchSeatY,
            toY: a.couchSeatY,
            facing: -1,
            pose: 'shrug',
            emotion: 'unimpressed',
            seated: true,
            popup: 'sweat',
            propAction: 'sword_sheathed',
          },
          {
            startFrame: 120,
            endFrame: 172,
            fromX: a.couchRightX,
            toX: a.couchRightX,
            fromY: a.couchSeatY,
            toY: a.couchSeatY,
            facing: -1,
            pose: 'sit_couch',
            emotion: 'smug',
            seated: true,
            propAction: 'sword_sheathed',
          },
        ],
        p2Segments: [
          {
            startFrame: 0,
            endFrame: 36,
            fromX: -326,
            toX: -286,
            facing: 1,
            pose: 'walk',
            emotion: 'angry',
            ease: 'easeOut',
          },
          {
            startFrame: 36,
            endFrame: 102,
            fromX: -286,
            toX: -286,
            facing: 1,
            pose: 'point_accuse',
            emotion: 'angry',
            popup: 'anger',
          },
          {
            startFrame: 102,
            endFrame: 172,
            fromX: -286,
            toX: -286,
            facing: 1,
            pose: 'hands_up_frustrated',
            emotion: 'frustrated',
            popup: 'anger',
            propAction: 'angry_steam',
          },
        ],
      },
      {
        id: 'black-ep2-b3',
        speaker: 'p1',
        line: meta.introP1Line,
        stageDirection:
          'Black stands lazily off the sofa, strolls past the chessboard while talking, and twirls a smug Jail-Orb.',
        durationFrames: 172,
        cameraShot: 'follow_p1',
        cameraTrack: [
          { frame: 0, shot: 'follow_p1', lerp: 0.14 },
          { frame: 96, shot: 'closeup_p1', lerp: 0.13 },
        ],
        envEvents: [
          { frame: 8, duration: 24, kind: 'couch_bounce', intensity: 0.78 },
          { frame: 10, duration: 30, kind: 'house_rules_tilt', intensity: 1.1 },
          { frame: 98, duration: 24, kind: 'chess_rattle', intensity: 0.7 },
        ],
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 30,
            fromX: a.couchRightX,
            toX: -142,
            fromY: a.couchSeatY,
            toY: 0,
            facing: 1,
            pose: 'stand_up',
            emotion: 'unimpressed',
            ease: 'easeOut',
            propAction: 'sword_sheathed',
          },
          {
            startFrame: 30,
            endFrame: 96,
            fromX: -142,
            toX: -54,
            facing: 1,
            pose: 'walk',
            emotion: 'smug',
            ease: 'easeInOut',
            propAction: 'sword_sheathed',
          },
          {
            startFrame: 96,
            endFrame: 172,
            fromX: -54,
            toX: -54,
            facing: -1,
            pose: 'jail_orb_twirl',
            emotion: 'smug',
            popup: 'spark',
            propAction: 'jail_orb',
          },
        ],
        p2Segments: [
          {
            startFrame: 0,
            endFrame: 72,
            fromX: -286,
            toX: -242,
            facing: 1,
            pose: 'walk',
            emotion: 'angry',
          },
          {
            startFrame: 72,
            endFrame: 172,
            fromX: -242,
            toX: -242,
            facing: 1,
            pose: 'rage_shake',
            emotion: 'angry',
            popup: 'anger',
            propAction: 'angry_steam',
          },
        ],
      },
      {
        id: 'black-ep2-b4',
        speaker: 'p2',
        line: 'THAT IS IT! Holy colour wheel—I’m confiscating that sword myself!',
        stageDirection:
          'Green explodes into Angry Green aura, hopping chess pieces off the table as Black whips out his bonded blade!',
        durationFrames: 168,
        cameraShot: 'low_dramatic',
        cameraTrack: [
          { frame: 0, shot: 'whip_p2', lerp: 0.25 },
          { frame: 66, shot: 'low_dramatic', lerp: 0.13 },
        ],
        envEvents: [
          { frame: 18, duration: 42, kind: 'chess_rattle', intensity: 1.35 },
          { frame: 18, duration: 46, kind: 'house_rules_tilt', intensity: 1.5 },
          { frame: 18, duration: 30, kind: 'couch_bounce', intensity: 1.25 },
          { frame: 20, duration: 24, kind: 'ground_dust', x: -206, intensity: 1.3 },
        ],
        fxEvents: [
          {
            frame: 18,
            duration: 46,
            kind: 'rage_burst',
            shakeFrames: 14,
            shakeIntensity: 9,
            impactFlashFrames: 2,
          },
        ],
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 38,
            fromX: -54,
            toX: -24,
            facing: -1,
            pose: 'step_back',
            emotion: 'shocked',
            popup: 'alert',
            propAction: 'sword_sheathed',
          },
          {
            startFrame: 38,
            endFrame: 108,
            fromX: -24,
            toX: -24,
            facing: -1,
            pose: 'sword_draw',
            emotion: 'smug',
            propAction: 'sword_draw',
            glintAtFrame: 14,
          },
          {
            startFrame: 108,
            endFrame: 168,
            fromX: -24,
            toX: -46,
            facing: -1,
            pose: 'battle_stance',
            emotion: 'smug',
            propAction: 'sword_ready',
          },
        ],
        p2Segments: [
          {
            startFrame: 0,
            endFrame: 22,
            fromX: -242,
            toX: -206,
            facing: 1,
            pose: 'jump',
            emotion: 'angry',
            jumpHeight: 44,
            propAction: 'angry_steam',
          },
          {
            startFrame: 22,
            endFrame: 102,
            fromX: -206,
            toX: -206,
            facing: 1,
            pose: 'angry_transform',
            emotion: 'angry',
            popup: 'anger',
            propAction: 'angry_steam',
          },
          {
            startFrame: 102,
            endFrame: 168,
            fromX: -206,
            toX: -172,
            facing: 1,
            pose: 'battle_stance',
            emotion: 'angry',
            propAction: 'angry_steam',
          },
        ],
      },
      {
        id: 'black-ep2-b5',
        speaker: 'p1',
        line: 'Alright, Green—let’s see if House Rules beat a bonded sword!',
        stageDirection:
          'CLASH! Black and Angry Green lunge together across the living room floor!',
        durationFrames: 140,
        cameraShot: 'clash_zoom',
        cameraTrack: [{ frame: 0, shot: 'clash_zoom', lerp: 0.22 }],
        shakeFrames: 12,
        shakeIntensity: 9,
        impactFlashFrames: 2,
        freezePunchline: true,
        fx: 'speed_lines',
        envEvents: [
          { frame: 12, duration: 28, kind: 'chess_rattle', intensity: 1.15 },
          { frame: 12, duration: 36, kind: 'house_rules_tilt', intensity: 1.5 },
        ],
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 140,
            fromX: -46,
            toX: -82,
            facing: 1,
            pose: 'clash_lunge',
            emotion: 'excited',
            popup: 'spark',
            propAction: 'sword_ready',
          },
        ],
        p2Segments: [
          {
            startFrame: 0,
            endFrame: 140,
            fromX: -172,
            toX: 82,
            facing: -1,
            pose: 'clash_lunge',
            emotion: 'angry',
            popup: 'anger',
            propAction: 'angry_steam',
          },
        ],
      },
    ],
  };
}

/* ============================================================================
 * 2. BLACK EPISODE 3 — "HALLWAY LECTURE" (TELEKINETIC TEXTBOOK SHOWPIECE)
 * ============================================================================ */

export function buildBlackEp3HallwayTkScene(
  meta: FlagshipSceneMeta,
  spec: FlagshipNarrativeSpec,
  a: ArenaAnchorMap
): CutsceneScript {
  return {
    id: `cutscene-${meta.variant}-${meta.p1Id}-${meta.stageNumber}-pre`,
    episodeLabel: meta.episodeLabel,
    title: meta.title,
    subtitle: meta.subtitle,
    arenaTheme: meta.arenaTheme,
    stageType: meta.stageType,
    p1Id: meta.p1Id,
    p2Id: meta.p2Id,
    phase: 'pre_fight',
    beats: [
      {
        id: 'black-ep3-b1',
        speaker: 'p1',
        line: spec.openLine,
        stageDirection:
          'Black strolls out of Room 104 casually while nervous Blue steps from the lockers and a faint cyan hum lifts nearby books.',
        durationFrames: 154,
        cameraShot: 'establishing',
        cameraTrack: [
          { frame: 0, shot: 'establishing', lerp: 0.09 },
          { frame: 66, shot: 'wide', lerp: 0.11 },
          { frame: 112, shot: 'medium_two', lerp: 0.11 },
        ],
        envEvents: [
          { frame: 12, duration: 24, kind: 'door_slam_left', intensity: 0.85 },
          { frame: 58, duration: 95, kind: 'tk_textbooks', intensity: 0.52 },
          { frame: 62, duration: 30, kind: 'locker_rattle', intensity: 0.72 },
        ],
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 78,
            fromX: a.door104X,
            toX: a.centerLeftX - 24,
            facing: 1,
            pose: 'walk',
            emotion: 'unimpressed',
            ease: 'easeOut',
            propAction: 'sword_sheathed',
          },
          {
            startFrame: 78,
            endFrame: 154,
            fromX: a.centerLeftX - 24,
            toX: a.centerLeftX - 24,
            facing: 1,
            pose: 'jail_orb_twirl',
            emotion: 'smug',
            propAction: 'jail_orb',
          },
        ],
        p2Segments: [
          {
            startFrame: 0,
            endFrame: 60,
            fromX: a.door105X - 18,
            toX: a.lockersX + 26,
            facing: -1,
            pose: 'walk',
            emotion: 'nervous',
            ease: 'easeOut',
          },
          {
            startFrame: 60,
            endFrame: 154,
            fromX: a.lockersX + 26,
            toX: a.lockersX + 26,
            facing: -1,
            pose: 'nervous_fidget',
            emotion: 'nervous',
            popup: 'sweat',
            propAction: 'tk_glow',
          },
        ],
      },
      {
        id: 'black-ep3-b2',
        speaker: 'p1',
        line: meta.introP1Line,
        stageDirection:
          'Black strolls closer talking with a smirk as Blue fidgets harder and orbiting textbooks rise above the desks!',
        durationFrames: 164,
        cameraShot: 'follow_p1',
        cameraTrack: [
          { frame: 0, shot: 'follow_p1', lerp: 0.14 },
          { frame: 82, shot: 'medium_two', lerp: 0.12 },
        ],
        envEvents: [
          { frame: 0, duration: 164, kind: 'tk_textbooks', intensity: 0.9 },
          { frame: 44, duration: 30, kind: 'locker_rattle', intensity: 0.95 },
          { frame: 84, duration: 28, kind: 'desk_hop', intensity: 0.8 },
        ],
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 56,
            fromX: a.centerLeftX - 24,
            toX: a.centerLeftX + 18,
            facing: 1,
            pose: 'walk',
            emotion: 'smug',
            propAction: 'sword_sheathed',
          },
          {
            startFrame: 56,
            endFrame: 112,
            fromX: a.centerLeftX + 18,
            toX: a.centerLeftX + 18,
            facing: 1,
            pose: 'lean_back_smug',
            emotion: 'smug',
            popup: 'spark',
            propAction: 'sword_sheathed',
          },
          {
            startFrame: 112,
            endFrame: 164,
            fromX: a.centerLeftX + 18,
            toX: a.centerLeftX + 18,
            facing: 1,
            pose: 'shrug',
            emotion: 'unimpressed',
            propAction: 'sword_sheathed',
          },
        ],
        p2Segments: [
          {
            startFrame: 0,
            endFrame: 56,
            fromX: a.lockersX + 26,
            toX: a.lockersX + 8,
            facing: -1,
            pose: 'nervous_fidget',
            emotion: 'nervous',
            propAction: 'tk_glow',
          },
          {
            startFrame: 56,
            endFrame: 120,
            fromX: a.lockersX + 8,
            toX: a.lockersX + 8,
            facing: -1,
            pose: 'hands_up_frustrated',
            emotion: 'frustrated',
            popup: 'alert',
            propAction: 'tk_glow',
          },
          {
            startFrame: 120,
            endFrame: 164,
            fromX: a.lockersX + 8,
            toX: a.lockersX,
            facing: -1,
            pose: 'tk_channel',
            emotion: 'frustrated',
            propAction: 'tk_glow',
          },
        ],
      },
      {
        id: 'black-ep3-b3',
        speaker: 'p2',
        line: meta.introP2Line,
        stageDirection:
          'Blue snaps—levitating off the tiled floor as textbooks whip into a glowing orbital storm and lights flicker!',
        durationFrames: 176,
        cameraShot: 'whip_p2',
        cameraTrack: [
          { frame: 0, shot: 'whip_p2', lerp: 0.24 },
          { frame: 72, shot: 'low_dramatic', lerp: 0.13 },
        ],
        envEvents: [
          { frame: 0, duration: 176, kind: 'tk_textbooks', intensity: 1.38 },
          { frame: 18, duration: 36, kind: 'desk_hop', intensity: 1.15 },
          { frame: 20, duration: 40, kind: 'light_flicker', intensity: 1.1 },
          { frame: 24, duration: 34, kind: 'locker_rattle', intensity: 1.2 },
        ],
        fxEvents: [
          {
            frame: 18,
            duration: 54,
            kind: 'tk_rings',
            shakeFrames: 10,
            shakeIntensity: 7,
            impactFlashFrames: 2,
          },
        ],
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 46,
            fromX: a.centerLeftX + 18,
            toX: a.centerLeftX - 14,
            facing: 1,
            pose: 'recoil',
            emotion: 'shocked',
            popup: 'alert',
            propAction: 'sword_sheathed',
          },
          {
            startFrame: 46,
            endFrame: 118,
            fromX: a.centerLeftX - 14,
            toX: a.centerLeftX - 14,
            facing: 1,
            pose: 'confused_tilt',
            emotion: 'unimpressed',
            popup: 'question',
            propAction: 'sword_sheathed',
          },
          {
            startFrame: 118,
            endFrame: 176,
            fromX: a.centerLeftX - 14,
            toX: a.centerLeftX - 6,
            facing: 1,
            pose: 'facepalm',
            emotion: 'unimpressed',
            propAction: 'sword_sheathed',
          },
        ],
        p2Segments: [
          {
            startFrame: 0,
            endFrame: 28,
            fromX: a.lockersX,
            toX: a.centerRightX - 14,
            facing: -1,
            pose: 'tk_channel',
            emotion: 'frustrated',
            propAction: 'tk_glow',
          },
          {
            startFrame: 28,
            endFrame: 122,
            fromX: a.centerRightX - 14,
            toX: a.centerRightX - 14,
            facing: -1,
            pose: 'tk_hover',
            emotion: 'angry',
            popup: 'anger',
            propAction: 'tk_glow',
          },
          {
            startFrame: 122,
            endFrame: 176,
            fromX: a.centerRightX - 14,
            toX: a.centerRightX - 24,
            facing: -1,
            pose: 'point_accuse',
            emotion: 'angry',
            propAction: 'tk_glow',
          },
        ],
      },
      {
        id: 'black-ep3-b4',
        speaker: 'p2',
        line: spec.escalateLine,
        stageDirection:
          'Blue gestures toward the swirling books in full peacekeeper overload while Black sighs and draws his blade!',
        durationFrames: 158,
        cameraShot: 'medium_two',
        cameraTrack: [
          { frame: 0, shot: 'focus_p2', lerp: 0.14 },
          { frame: 76, shot: 'focus_p1', lerp: 0.15 },
        ],
        envEvents: [
          { frame: 0, duration: 158, kind: 'tk_textbooks', intensity: 1.25 },
          { frame: 18, duration: 32, kind: 'locker_rattle', intensity: 1.05 },
        ],
        fxEvents: [{ frame: 14, duration: 38, kind: 'tk_rings' }],
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 62,
            fromX: a.centerLeftX - 6,
            toX: a.centerLeftX + 12,
            facing: 1,
            pose: 'walk',
            emotion: 'smug',
            propAction: 'sword_sheathed',
          },
          {
            startFrame: 62,
            endFrame: 114,
            fromX: a.centerLeftX + 12,
            toX: a.centerLeftX + 12,
            facing: 1,
            pose: 'sword_draw',
            emotion: 'smug',
            propAction: 'sword_draw',
            glintAtFrame: 14,
          },
          {
            startFrame: 114,
            endFrame: 158,
            fromX: a.centerLeftX + 12,
            toX: a.centerLeftX + 24,
            facing: 1,
            pose: 'battle_stance',
            emotion: 'excited',
            propAction: 'sword_ready',
          },
        ],
        p2Segments: [
          {
            startFrame: 0,
            endFrame: 86,
            fromX: a.centerRightX - 24,
            toX: a.centerRightX - 24,
            facing: -1,
            pose: 'tk_hover',
            emotion: 'angry',
            popup: 'anger',
            propAction: 'tk_glow',
          },
          {
            startFrame: 86,
            endFrame: 158,
            fromX: a.centerRightX - 24,
            toX: a.centerRightX - 28,
            facing: -1,
            pose: 'tk_channel',
            emotion: 'angry',
            propAction: 'tk_glow',
          },
        ],
      },
      {
        id: 'black-ep3-b5',
        speaker: 'p1',
        line: spec.clashLine,
        stageDirection:
          'Black dashes low under the orbiting textbooks as Blue unleashes a blinding hallway mind pulse!',
        durationFrames: 138,
        cameraShot: 'clash_zoom',
        cameraTrack: [{ frame: 0, shot: 'clash_zoom', lerp: 0.22 }],
        shakeFrames: 11,
        shakeIntensity: 8,
        impactFlashFrames: 2,
        freezePunchline: true,
        fx: 'speed_lines',
        envEvents: [
          { frame: 0, duration: 138, kind: 'tk_textbooks', intensity: 1.4 },
          { frame: 10, duration: 30, kind: 'light_flicker', intensity: 1.1 },
        ],
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 138,
            fromX: a.centerLeftX + 24,
            toX: -82,
            facing: 1,
            pose: 'clash_lunge',
            emotion: 'excited',
            popup: 'spark',
            propAction: 'sword_ready',
          },
        ],
        p2Segments: [
          {
            startFrame: 0,
            endFrame: 138,
            fromX: a.centerRightX - 28,
            toX: 82,
            facing: -1,
            pose: 'clash_lunge',
            emotion: 'angry',
            popup: 'anger',
            propAction: 'tk_glow',
          },
        ],
      },
    ],
  };
}

/* ============================================================================
 * 3. WHITE'S BRICK YARD ENCOUNTERS — COMPOSED, PRECISE STEEL PRESENTATION
 * ============================================================================ */

export function buildWhiteBrickYardScene(
  meta: FlagshipSceneMeta,
  spec: FlagshipNarrativeSpec,
  a: ArenaAnchorMap,
  p1Prof: FlagshipActorProfile,
  p2Prof: FlagshipActorProfile
): CutsceneScript {
  const whiteIsP1 = meta.p1Id === 'white';
  const otherId = whiteIsP1 ? meta.p2Id : meta.p1Id;
  const otherProf = whiteIsP1 ? p2Prof : p1Prof;
  const otherName = FIGHTERS[otherId].name;

  const whiteFacing: 1 | -1 = whiteIsP1 ? 1 : -1;
  const otherFacing: 1 | -1 = whiteIsP1 ? -1 : 1;
  const whiteAnchor = whiteIsP1 ? a.stageLeftX + 18 : a.fenceRightX - 26;
  const whiteMid = whiteIsP1 ? a.centerLeftX - 4 : a.centerRightX + 10;
  const otherEntry = whiteIsP1 ? a.entryRightX : a.entryLeftX;
  const otherMid = whiteIsP1 ? a.centerRightX + 8 : a.centerLeftX - 10;

  // White always moves deliberately: still silhouette -> measured walk -> unhurried sword draw -> razor blade salute
  const whiteB1: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 78,
      fromX: whiteAnchor,
      toX: whiteAnchor,
      facing: whiteFacing,
      pose: 'cross_arms',
      emotion: 'unimpressed',
      propAction: 'sword_sheathed',
    },
    {
      startFrame: 78,
      endFrame: 122,
      fromX: whiteAnchor,
      toX: whiteMid,
      facing: whiteFacing,
      pose: 'walk',
      emotion: 'neutral',
      ease: 'easeInOut',
      propAction: 'sword_sheathed',
    },
    {
      startFrame: 122,
      endFrame: 152,
      fromX: whiteMid,
      toX: whiteMid,
      facing: whiteFacing,
      pose: 'unimpressed_stare',
      emotion: 'unimpressed',
      propAction: 'sword_sheathed',
    },
  ];

  const otherB1: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 64,
      fromX: otherEntry,
      toX: otherMid + otherFacing * -18,
      facing: otherFacing,
      pose: otherId === 'orange' ? 'jump' : otherId === 'red' ? 'dash_in' : otherProf.entryPose,
      emotion: otherProf.defaultEmotion,
      ease: 'easeOut',
      hopCount: otherId === 'orange' ? 3 : 0,
      jumpHeight: otherId === 'orange' ? 54 : 0,
      spawnAfterimages: otherId === 'red' || otherId === 'black',
    },
    {
      startFrame: 64,
      endFrame: 98,
      fromX: otherMid + otherFacing * -18,
      toX: otherMid,
      facing: otherFacing,
      pose: otherId === 'orange' || otherId === 'red' ? 'skid_stop' : 'turn_look',
      emotion: otherProf.defaultEmotion,
    },
    {
      startFrame: 98,
      endFrame: 152,
      fromX: otherMid,
      toX: otherMid,
      facing: otherFacing,
      pose: otherProf.entrySettle,
      emotion: otherProf.challengeEmotion,
      popup: otherId === 'orange' ? 'star' : otherId === 'green' ? 'anger' : 'spark',
    },
  ];

  const whiteB2: CutsceneActionSegment[] = whiteIsP1
    ? [
        {
          startFrame: 0,
          endFrame: 54,
          fromX: whiteMid,
          toX: whiteMid + 16,
          facing: 1,
          pose: 'walk',
          emotion: 'unimpressed',
          ease: 'easeInOut',
          propAction: 'sword_sheathed',
        },
        {
          startFrame: 54,
          endFrame: 112,
          fromX: whiteMid + 16,
          toX: whiteMid + 16,
          facing: 1,
          pose: 'sword_draw',
          emotion: 'neutral',
          propAction: 'sword_draw',
          glintAtFrame: 14,
        },
        {
          startFrame: 112,
          endFrame: 164,
          fromX: whiteMid + 16,
          toX: whiteMid + 16,
          facing: 1,
          pose: 'blade_salute',
          emotion: 'smug',
          propAction: 'sword_ready',
          glintAtFrame: 10,
        },
      ]
    : [
        {
          startFrame: 0,
          endFrame: 92,
          fromX: whiteMid,
          toX: whiteMid,
          facing: -1,
          pose: 'cross_arms',
          emotion: 'unimpressed',
          propAction: 'sword_sheathed',
        },
        {
          startFrame: 92,
          endFrame: 164,
          fromX: whiteMid,
          toX: whiteMid - 10,
          facing: -1,
          pose: 'unimpressed_stare',
          emotion: 'unimpressed',
          propAction: 'sword_sheathed',
        },
      ];

  const otherB2: CutsceneActionSegment[] = whiteIsP1
    ? [
        {
          startFrame: 0,
          endFrame: 66,
          fromX: otherMid,
          toX: otherMid,
          facing: -1,
          pose: otherId === 'orange' ? 'wave_hi' : otherProf.idlePose,
          emotion: otherProf.defaultEmotion,
        },
        {
          startFrame: 66,
          endFrame: 114,
          fromX: otherMid,
          toX: otherMid + 16,
          facing: -1,
          pose: otherId === 'red' ? 'laugh_cackle' : 'shock_jolt',
          emotion: otherId === 'red' ? 'smug' : 'shocked',
          popup: otherId === 'red' ? 'spark' : 'alert',
        },
        {
          startFrame: 114,
          endFrame: 164,
          fromX: otherMid + 16,
          toX: otherMid + 8,
          facing: -1,
          pose: otherProf.tauntPose,
          emotion: otherProf.challengeEmotion,
        },
      ]
    : [
        {
          startFrame: 0,
          endFrame: 52,
          fromX: otherMid,
          toX: otherMid + 26,
          facing: 1,
          pose: otherId === 'orange' ? 'jump' : 'walk',
          emotion: otherProf.challengeEmotion,
          jumpHeight: otherId === 'orange' ? 56 : 0,
        },
        {
          startFrame: 52,
          endFrame: 164,
          fromX: otherMid + 26,
          toX: otherMid + 26,
          facing: 1,
          pose: otherProf.signaturePose,
          emotion: otherProf.challengeEmotion,
          popup: otherId === 'green' ? 'anger' : 'spark',
        },
      ];

  const whiteB3: CutsceneActionSegment[] = whiteIsP1
    ? [
        {
          startFrame: 0,
          endFrame: 86,
          fromX: whiteMid + 16,
          toX: whiteMid + 16,
          facing: 1,
          pose: 'blade_salute',
          emotion: 'unimpressed',
          propAction: 'sword_ready',
        },
        {
          startFrame: 86,
          endFrame: 170,
          fromX: whiteMid + 16,
          toX: whiteMid + 24,
          facing: 1,
          pose: 'battle_stance',
          emotion: 'smug',
          propAction: 'sword_ready',
        },
      ]
    : [
        {
          startFrame: 0,
          endFrame: 46,
          fromX: whiteMid - 10,
          toX: whiteMid - 24,
          facing: -1,
          pose: 'walk',
          emotion: 'neutral',
          ease: 'easeInOut',
          propAction: 'sword_sheathed',
        },
        {
          startFrame: 46,
          endFrame: 108,
          fromX: whiteMid - 24,
          toX: whiteMid - 24,
          facing: -1,
          pose: 'sword_draw',
          emotion: 'neutral',
          propAction: 'sword_draw',
          glintAtFrame: 14,
        },
        {
          startFrame: 108,
          endFrame: 170,
          fromX: whiteMid - 24,
          toX: whiteMid - 24,
          facing: -1,
          pose: 'blade_salute',
          emotion: 'smug',
          popup: 'spark',
          propAction: 'sword_ready',
          glintAtFrame: 10,
        },
      ];

  const otherB3: CutsceneActionSegment[] = whiteIsP1
    ? [
        {
          startFrame: 0,
          endFrame: 48,
          fromX: otherMid + 8,
          toX: otherMid - 22,
          facing: -1,
          pose: otherId === 'red' ? 'dash_in' : otherId === 'orange' ? 'jump' : 'walk',
          emotion: otherProf.challengeEmotion,
          hopCount: otherId === 'orange' ? 2 : 0,
          jumpHeight: otherId === 'orange' ? 58 : 0,
          spawnAfterimages: otherId === 'red',
        },
        {
          startFrame: 48,
          endFrame: 170,
          fromX: otherMid - 22,
          toX: otherMid - 22,
          facing: -1,
          pose: otherProf.signaturePose,
          emotion: otherProf.challengeEmotion,
          popup: otherId === 'red' ? 'star' : 'spark',
        },
      ]
    : [
        {
          startFrame: 0,
          endFrame: 66,
          fromX: otherMid + 26,
          toX: otherMid + 12,
          facing: 1,
          pose: 'step_back',
          emotion: otherId === 'black' ? 'smug' : 'shocked',
          popup: 'alert',
        },
        {
          startFrame: 66,
          endFrame: 170,
          fromX: otherMid + 12,
          toX: otherMid + 18,
          facing: 1,
          pose: otherProf.smugPose,
          emotion: otherProf.challengeEmotion,
        },
      ];

  const whiteB4X = whiteIsP1 ? whiteMid + 24 : whiteMid - 24;
  const otherB4X = whiteIsP1 ? otherMid - 22 : otherMid + 18;

  const whiteB4: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 76,
      fromX: whiteB4X,
      toX: whiteB4X,
      facing: whiteFacing,
      pose: 'blade_salute',
      emotion: 'smug',
      propAction: 'sword_ready',
      glintAtFrame: 16,
    },
    {
      startFrame: 76,
      endFrame: 148,
      fromX: whiteB4X,
      toX: whiteB4X + whiteFacing * 14,
      facing: whiteFacing,
      pose: 'battle_stance',
      emotion: 'neutral',
      propAction: 'sword_ready',
    },
  ];

  const otherB4: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 76,
      fromX: otherB4X,
      toX: otherB4X + otherFacing * 12,
      facing: otherFacing,
      pose: otherProf.tauntPose,
      emotion: otherProf.challengeEmotion,
      hopCount: otherId === 'orange' ? 2 : 0,
      jumpHeight: otherId === 'orange' ? 52 : 0,
    },
    {
      startFrame: 76,
      endFrame: 148,
      fromX: otherB4X + otherFacing * 12,
      toX: otherB4X + otherFacing * 18,
      facing: otherFacing,
      pose: 'battle_stance',
      emotion: otherProf.challengeEmotion,
    },
  ];

  const p1EndX = whiteIsP1 ? whiteB4X + 14 : otherB4X + 18;
  const p2EndX = whiteIsP1 ? otherB4X - 18 : whiteB4X - 14;

  return {
    id: `cutscene-${meta.variant}-${meta.p1Id}-${meta.stageNumber}-pre`,
    episodeLabel: meta.episodeLabel,
    title: meta.title,
    subtitle: meta.subtitle,
    arenaTheme: meta.arenaTheme,
    stageType: meta.stageType,
    p1Id: meta.p1Id,
    p2Id: meta.p2Id,
    phase: 'pre_fight',
    beats: [
      {
        id: `${meta.p1Id}-yard-b1`,
        speaker: spec.openSpeaker,
        line: spec.openLine,
        stageDirection: spec.openDirection,
        durationFrames: 152,
        cameraShot: 'establishing',
        cameraTrack: [
          { frame: 0, shot: 'establishing', lerp: 0.08 },
          { frame: 84, shot: 'medium_two', lerp: 0.1 },
        ],
        envEvents: [
          { frame: 28, duration: 24, kind: 'ground_dust', x: otherMid, intensity: 0.9 },
          { frame: 66, duration: 30, kind: 'fence_rattle', intensity: 0.78 },
        ],
        p1Segments: whiteIsP1 ? whiteB1 : otherB1,
        p2Segments: whiteIsP1 ? otherB1 : whiteB1,
      },
      {
        id: `${meta.p1Id}-yard-b2`,
        speaker: 'p1',
        line: meta.introP1Line,
        stageDirection: whiteIsP1
          ? `White draws his steel in one measured line while ${otherName} tries to match his calm.`
          : `${otherName} presses forward as White watches silently from the chain-link fence.`,
        durationFrames: 164,
        cameraShot: 'focus_p1',
        cameraTrack: [
          { frame: 0, shot: 'focus_p1', lerp: 0.12 },
          { frame: 88, shot: 'closeup_p1', lerp: 0.11 },
        ],
        envEvents: [{ frame: 56, duration: 28, kind: 'fence_rattle', intensity: 0.9 }],
        fxEvents: whiteIsP1
          ? [{ frame: 56, duration: 28, kind: 'blade_clash' }]
          : [{ frame: 54, duration: 32, kind: p1Prof.signatureFx ?? 'none' }],
        p1Segments: whiteIsP1 ? whiteB2 : otherB2,
        p2Segments: whiteIsP1 ? otherB2 : whiteB2,
      },
      {
        id: `${meta.p1Id}-yard-b3`,
        speaker: 'p2',
        line: meta.introP2Line,
        stageDirection: whiteIsP1
          ? `${otherName} bursts into motion across the concrete as White holds his razor poise.`
          : 'White executes a composed, unhurried sword draw and crisp cyan blade salute!',
        durationFrames: 170,
        cameraShot: 'focus_p2',
        cameraTrack: [
          { frame: 0, shot: 'focus_p2', lerp: 0.13 },
          { frame: 82, shot: 'low_dramatic', lerp: 0.11 },
        ],
        envEvents: [
          { frame: 48, duration: 34, kind: 'fence_rattle', intensity: 1.15 },
          { frame: 50, duration: 24, kind: 'ground_dust', x: 120, intensity: 0.95 },
        ],
        fxEvents: [
          {
            frame: 48,
            duration: 36,
            kind: whiteIsP1 ? p2Prof.signatureFx ?? 'none' : 'blade_clash',
            shakeFrames: 6,
            shakeIntensity: 5,
          },
        ],
        p1Segments: whiteIsP1 ? whiteB3 : otherB3,
        p2Segments: whiteIsP1 ? otherB3 : whiteB3,
      },
      {
        id: `${meta.p1Id}-yard-b4`,
        speaker: spec.escalateSpeaker,
        line: spec.escalateLine,
        stageDirection: spec.escalateDirection,
        durationFrames: 148,
        cameraShot: 'medium_two',
        cameraTrack: [
          { frame: 0, shot: 'low_dramatic', lerp: 0.11 },
          { frame: 74, shot: 'medium_two', lerp: 0.12 },
        ],
        envEvents: [{ frame: 20, duration: 30, kind: 'fence_rattle', intensity: 1.0 }],
        p1Segments: whiteIsP1 ? whiteB4 : otherB4,
        p2Segments: whiteIsP1 ? otherB4 : whiteB4,
      },
      {
        id: `${meta.p1Id}-yard-b5`,
        speaker: spec.clashSpeaker,
        line: spec.clashLine,
        stageDirection: spec.clashDirection,
        durationFrames: 136,
        cameraShot: 'clash_zoom',
        cameraTrack: [{ frame: 0, shot: 'clash_zoom', lerp: 0.21 }],
        shakeFrames: 10,
        shakeIntensity: 8,
        impactFlashFrames: 2,
        freezePunchline: true,
        fx: 'blade_clash',
        envEvents: [
          { frame: 10, duration: 32, kind: 'fence_rattle', intensity: 1.25 },
          { frame: 12, duration: 24, kind: 'ground_dust', x: 0, intensity: 1.1 },
        ],
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 136,
            fromX: p1EndX,
            toX: -78,
            facing: 1,
            pose: 'clash_lunge',
            emotion: whiteIsP1 ? 'smug' : 'excited',
            popup: 'spark',
            propAction: whiteIsP1 ? 'sword_ready' : undefined,
          },
        ],
        p2Segments: [
          {
            startFrame: 0,
            endFrame: 136,
            fromX: p2EndX,
            toX: 78,
            facing: -1,
            pose: 'clash_lunge',
            emotion: whiteIsP1 ? 'excited' : 'smug',
            popup: whiteIsP1 ? 'anger' : 'spark',
            propAction: whiteIsP1 ? undefined : 'sword_ready',
          },
        ],
      },
    ],
  };
}

/* ============================================================================
 * 4. RED'S BRIGHT SKY AMBUSHES — UNEXPECTED DROPS, CROSS-UPS & COMEDY
 * ============================================================================ */

export function buildRedBrightSkyAmbushScene(
  meta: FlagshipSceneMeta,
  spec: FlagshipNarrativeSpec,
  a: ArenaAnchorMap,
  p1Prof: FlagshipActorProfile,
  p2Prof: FlagshipActorProfile
): CutsceneScript {
  const redIsP1 = meta.p1Id === 'red';
  const heroId = redIsP1 ? meta.p2Id : meta.p1Id;
  const heroProf = redIsP1 ? p2Prof : p1Prof;
  const heroName = FIGHTERS[heroId].name;

  // Beat 1: Hero walks into open park; Red literally drops from the bright blue sky and waves cheekily!
  const redB1: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 42,
      fromX: redIsP1 ? a.centerLeftX - 18 : a.centerRightX + 26,
      toX: redIsP1 ? a.centerLeftX - 18 : a.centerRightX + 26,
      fromY: -265,
      toY: 0,
      facing: redIsP1 ? 1 : -1,
      pose: 'dramatic_drop',
      emotion: 'smug',
      ease: 'easeOut',
    },
    {
      startFrame: 42,
      endFrame: 74,
      fromX: redIsP1 ? a.centerLeftX - 18 : a.centerRightX + 26,
      toX: redIsP1 ? a.centerLeftX - 18 : a.centerRightX + 26,
      facing: redIsP1 ? 1 : -1,
      pose: 'land_crouch',
      emotion: 'smug',
    },
    {
      startFrame: 74,
      endFrame: 155,
      fromX: redIsP1 ? a.centerLeftX - 18 : a.centerRightX + 26,
      toX: redIsP1 ? a.centerLeftX - 18 : a.centerRightX + 26,
      facing: redIsP1 ? 1 : -1,
      pose: 'wave_hi',
      emotion: 'excited',
      popup: 'star',
    },
  ];

  const heroB1: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 62,
      fromX: redIsP1 ? a.entryRightX : a.entryLeftX,
      toX: redIsP1 ? a.centerRightX + 16 : a.centerLeftX - 16,
      facing: redIsP1 ? -1 : 1,
      pose: heroProf.entryPose,
      emotion: heroProf.defaultEmotion,
      hopCount: heroId === 'orange' ? 2 : 0,
      jumpHeight: heroId === 'orange' ? 54 : 0,
    },
    {
      startFrame: 62,
      endFrame: 108,
      fromX: redIsP1 ? a.centerRightX + 16 : a.centerLeftX - 16,
      toX: redIsP1 ? a.centerRightX + 24 : a.centerLeftX - 24,
      facing: redIsP1 ? -1 : 1,
      pose: 'shock_jolt',
      emotion: 'shocked',
      popup: 'alert',
    },
    {
      startFrame: 108,
      endFrame: 155,
      fromX: redIsP1 ? a.centerRightX + 24 : a.centerLeftX - 24,
      toX: redIsP1 ? a.centerRightX + 24 : a.centerLeftX - 24,
      facing: redIsP1 ? -1 : 1,
      pose: heroProf.entrySettle,
      emotion: heroProf.defaultEmotion,
    },
  ];

  // Beat 2: Red pulls a mischievous cross-stage fakeout zip behind the hero and cackles!
  const redCrossTarget = redIsP1 ? a.centerRightX + 86 : a.centerLeftX - 86;
  const redB2: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 38,
      fromX: redIsP1 ? a.centerLeftX - 18 : a.centerRightX + 26,
      toX: redCrossTarget,
      facing: redIsP1 ? 1 : -1,
      pose: 'dash_in',
      emotion: 'smug',
      spawnAfterimages: true,
      ease: 'snap',
    },
    {
      startFrame: 38,
      endFrame: 112,
      fromX: redCrossTarget,
      toX: redCrossTarget,
      facing: redIsP1 ? -1 : 1,
      pose: 'laugh_cackle',
      emotion: 'excited',
      popup: 'star',
    },
    {
      startFrame: 112,
      endFrame: 168,
      fromX: redCrossTarget,
      toX: redIsP1 ? a.centerLeftX + 10 : a.centerRightX - 10,
      facing: redIsP1 ? 1 : -1,
      pose: 'dash_in',
      emotion: 'smug',
      spawnAfterimages: true,
      ease: 'easeOut',
    },
  ];

  const heroB2: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 42,
      fromX: redIsP1 ? a.centerRightX + 24 : a.centerLeftX - 24,
      toX: redIsP1 ? a.centerRightX + 10 : a.centerLeftX - 10,
      facing: redIsP1 ? -1 : 1,
      pose: 'walk',
      emotion: heroProf.challengeEmotion,
    },
    {
      startFrame: 42,
      endFrame: 114,
      fromX: redIsP1 ? a.centerRightX + 10 : a.centerLeftX - 10,
      toX: redIsP1 ? a.centerRightX + 10 : a.centerLeftX - 10,
      facing: redIsP1 ? 1 : -1, // Whips around to look at Red who zipped behind them!
      pose: 'look_over_shoulder',
      emotion: heroId === 'white' ? 'unimpressed' : 'shocked',
      popup: 'question',
    },
    {
      startFrame: 114,
      endFrame: 168,
      fromX: redIsP1 ? a.centerRightX + 10 : a.centerLeftX - 10,
      toX: redIsP1 ? a.centerRightX + 8 : a.centerLeftX - 8,
      facing: redIsP1 ? -1 : 1,
      pose: heroProf.frustratedPose,
      emotion: heroId === 'green' ? 'angry' : 'frustrated',
    },
  ];

  // Beat 3: Red flares Power Steal aura & beckons; Hero drops their signature response!
  const redB3: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 86,
      fromX: redIsP1 ? a.centerLeftX + 10 : a.centerRightX - 10,
      toX: redIsP1 ? a.centerLeftX + 18 : a.centerRightX - 18,
      facing: redIsP1 ? 1 : -1,
      pose: 'power_steal_aura',
      emotion: 'smug',
      popup: 'spark',
      propAction: 'power_steal',
    },
    {
      startFrame: 86,
      endFrame: 172,
      fromX: redIsP1 ? a.centerLeftX + 18 : a.centerRightX - 18,
      toX: redIsP1 ? a.centerLeftX + 18 : a.centerRightX - 18,
      facing: redIsP1 ? 1 : -1,
      pose: 'taunt_beckon',
      emotion: 'excited',
      propAction: 'power_steal',
    },
  ];

  const heroB3: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 56,
      fromX: redIsP1 ? a.centerRightX + 8 : a.centerLeftX - 8,
      toX: redIsP1 ? a.centerRightX - 12 : a.centerLeftX + 12,
      facing: redIsP1 ? -1 : 1,
      pose: heroProf.signaturePose,
      emotion: heroProf.challengeEmotion,
      popup: heroId === 'green' ? 'anger' : 'spark',
      hopCount: heroId === 'orange' ? 2 : 0,
      jumpHeight: heroId === 'orange' ? 56 : 0,
    },
    {
      startFrame: 56,
      endFrame: 172,
      fromX: redIsP1 ? a.centerRightX - 12 : a.centerLeftX + 12,
      toX: redIsP1 ? a.centerRightX - 18 : a.centerLeftX + 18,
      facing: redIsP1 ? -1 : 1,
      pose: heroProf.smugPose,
      emotion: heroProf.challengeEmotion,
    },
  ];

  const redB4: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 78,
      fromX: redIsP1 ? a.centerLeftX + 18 : a.centerRightX - 18,
      toX: redIsP1 ? a.centerLeftX + 18 : a.centerRightX - 18,
      facing: redIsP1 ? 1 : -1,
      pose: 'lean_back_smug',
      emotion: 'smug',
      propAction: 'power_steal',
    },
    {
      startFrame: 78,
      endFrame: 152,
      fromX: redIsP1 ? a.centerLeftX + 18 : a.centerRightX - 18,
      toX: redIsP1 ? a.centerLeftX + 28 : a.centerRightX - 28,
      facing: redIsP1 ? 1 : -1,
      pose: 'battle_stance',
      emotion: 'excited',
      propAction: 'power_steal',
    },
  ];

  const heroB4: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 76,
      fromX: redIsP1 ? a.centerRightX - 18 : a.centerLeftX + 18,
      toX: redIsP1 ? a.centerRightX - 18 : a.centerLeftX + 18,
      facing: redIsP1 ? -1 : 1,
      pose: heroId === 'black' ? 'jail_orb_twirl' : heroProf.tauntPose,
      emotion: heroProf.challengeEmotion,
    },
    {
      startFrame: 76,
      endFrame: 152,
      fromX: redIsP1 ? a.centerRightX - 18 : a.centerLeftX + 18,
      toX: redIsP1 ? a.centerRightX - 28 : a.centerLeftX + 28,
      facing: redIsP1 ? -1 : 1,
      pose: 'battle_stance',
      emotion: heroProf.challengeEmotion,
    },
  ];

  return {
    id: `cutscene-${meta.variant}-${meta.p1Id}-${meta.stageNumber}-pre`,
    episodeLabel: meta.episodeLabel,
    title: meta.title,
    subtitle: meta.subtitle,
    arenaTheme: meta.arenaTheme,
    stageType: meta.stageType,
    p1Id: meta.p1Id,
    p2Id: meta.p2Id,
    phase: 'pre_fight',
    beats: [
      {
        id: `${meta.p1Id}-sky-b1`,
        speaker: spec.openSpeaker,
        line: spec.openLine,
        stageDirection: spec.openDirection,
        durationFrames: 155,
        cameraShot: 'establishing',
        cameraTrack: [
          { frame: 0, shot: 'establishing', lerp: 0.09 },
          { frame: 46, shot: redIsP1 ? 'whip_p1' : 'whip_p2', lerp: 0.24 },
          { frame: 102, shot: 'medium_two', lerp: 0.12 },
        ],
        envEvents: [
          { frame: 8, duration: 100, kind: 'wind_gust', intensity: 1.15 },
          { frame: 42, duration: 24, kind: 'ground_dust', x: redIsP1 ? a.centerLeftX : a.centerRightX, intensity: 1.2 },
        ],
        fxEvents: [{ frame: 42, duration: 30, kind: 'crimson_sparks', shakeFrames: 7, shakeIntensity: 6 }],
        p1Segments: redIsP1 ? redB1 : heroB1,
        p2Segments: redIsP1 ? heroB1 : redB1,
      },
      {
        id: `${meta.p1Id}-sky-b2`,
        speaker: 'p1',
        line: meta.introP1Line,
        stageDirection: `Red zips straight behind ${heroName} with crimson afterimages, cackling before snapping back!`,
        durationFrames: 168,
        cameraShot: 'wide',
        cameraTrack: [
          { frame: 0, shot: 'wide', lerp: 0.14 },
          { frame: 44, shot: redIsP1 ? 'whip_p1' : 'whip_p2', lerp: 0.24 },
          { frame: 118, shot: 'medium_two', lerp: 0.13 },
        ],
        envEvents: [
          { frame: 16, duration: 95, kind: 'wind_gust', intensity: 1.0 },
          { frame: 38, duration: 22, kind: 'ground_dust', x: redCrossTarget, intensity: 1.0 },
        ],
        fxEvents: [{ frame: 36, duration: 34, kind: 'crimson_sparks' }],
        p1Segments: redIsP1 ? redB2 : heroB2,
        p2Segments: redIsP1 ? heroB2 : redB2,
      },
      {
        id: `${meta.p1Id}-sky-b3`,
        speaker: 'p2',
        line: meta.introP2Line,
        stageDirection: `Crimson Power Steal energy crackles across the grass as ${heroName} answers with full force!`,
        durationFrames: 172,
        cameraShot: 'low_dramatic',
        cameraTrack: [
          { frame: 0, shot: 'whip_p2', lerp: 0.22 },
          { frame: 74, shot: 'low_dramatic', lerp: 0.12 },
        ],
        envEvents: [{ frame: 12, duration: 100, kind: 'wind_gust', intensity: 1.3 }],
        fxEvents: [
          {
            frame: 22,
            duration: 44,
            kind: 'crimson_sparks',
            shakeFrames: 8,
            shakeIntensity: 7,
            impactFlashFrames: 2,
          },
        ],
        p1Segments: redIsP1 ? redB3 : heroB3,
        p2Segments: redIsP1 ? heroB3 : redB3,
      },
      {
        id: `${meta.p1Id}-sky-b4`,
        speaker: spec.escalateSpeaker,
        line: spec.escalateLine,
        stageDirection: spec.escalateDirection,
        durationFrames: 152,
        cameraShot: 'medium_two',
        cameraTrack: [
          { frame: 0, shot: spec.escalateSpeaker === 'p1' ? 'focus_p1' : 'focus_p2', lerp: 0.14 },
          { frame: 80, shot: 'medium_two', lerp: 0.12 },
        ],
        envEvents: [{ frame: 10, duration: 95, kind: 'wind_gust', intensity: 1.15 }],
        p1Segments: redIsP1 ? redB4 : heroB4,
        p2Segments: redIsP1 ? heroB4 : redB4,
      },
      {
        id: `${meta.p1Id}-sky-b5`,
        speaker: spec.clashSpeaker,
        line: spec.clashLine,
        stageDirection: spec.clashDirection,
        durationFrames: 138,
        cameraShot: 'clash_zoom',
        cameraTrack: [{ frame: 0, shot: 'clash_zoom', lerp: 0.22 }],
        shakeFrames: 12,
        shakeIntensity: 9,
        impactFlashFrames: 2,
        freezePunchline: true,
        fx: 'speed_lines',
        envEvents: [
          { frame: 8, duration: 95, kind: 'wind_gust', intensity: 1.4 },
          { frame: 12, duration: 24, kind: 'ground_dust', x: 0, intensity: 1.2 },
        ],
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 138,
            fromX: a.centerLeftX + 28,
            toX: -80,
            facing: 1,
            pose: 'clash_lunge',
            emotion: 'excited',
            popup: 'spark',
            propAction: redIsP1 ? 'power_steal' : undefined,
          },
        ],
        p2Segments: [
          {
            startFrame: 0,
            endFrame: 138,
            fromX: a.centerRightX - 28,
            toX: 80,
            facing: -1,
            pose: 'clash_lunge',
            emotion: redIsP1 ? 'angry' : 'excited',
            popup: redIsP1 ? 'anger' : 'star',
            propAction: redIsP1 ? undefined : 'power_steal',
          },
        ],
      },
    ],
  };
}

/* ============================================================================
 * 5. ORANGE'S CHAOTIC COMEDY ENCOUNTERS — STAIRS, COUCH HOPS & SPEED ENERGY
 * ============================================================================ */

export function buildOrangeChaosScene(
  meta: FlagshipSceneMeta,
  spec: FlagshipNarrativeSpec,
  a: ArenaAnchorMap,
  p1Prof: FlagshipActorProfile,
  p2Prof: FlagshipActorProfile
): CutsceneScript {
  const orangeIsP1 = meta.p1Id === 'orange';
  const otherId = orangeIsP1 ? meta.p2Id : meta.p1Id;
  const otherProf = orangeIsP1 ? p2Prof : p1Prof;
  const otherName = FIGHTERS[otherId].name;
  const isWarm = meta.arenaTheme === 'warm_room';

  const orangeFacing: 1 | -1 = orangeIsP1 ? 1 : -1;
  const otherFacing: 1 | -1 = orangeIsP1 ? -1 : 1;

  // Beat 1: Orange rockets down the stairs or zooms in hopping across the furniture!
  const orangeB1: CutsceneActionSegment[] = isWarm
    ? orangeIsP1
      ? [
          {
            startFrame: 0,
            endFrame: 48,
            fromX: a.stairsStepX,
            toX: a.chessTableX + 18,
            fromY: a.stairsStepY,
            toY: 0,
            facing: -1,
            pose: 'jump',
            emotion: 'excited',
            jumpHeight: 62,
          },
          {
            startFrame: 48,
            endFrame: 102,
            fromX: a.chessTableX + 18,
            toX: a.centerLeftX - 12,
            facing: 1,
            pose: 'jump',
            emotion: 'excited',
            hopCount: 2,
            jumpHeight: 60,
          },
          {
            startFrame: 102,
            endFrame: 156,
            fromX: a.centerLeftX - 12,
            toX: a.centerLeftX - 12,
            facing: 1,
            pose: 'wave_hi',
            emotion: 'excited',
            popup: 'star',
          },
        ]
      : [
          {
            startFrame: 0,
            endFrame: 48,
            fromX: a.stairsStepX,
            toX: a.stairsBaseX - 18,
            fromY: a.stairsStepY,
            toY: 0,
            facing: -1,
            pose: 'jump',
            emotion: 'excited',
            jumpHeight: 54,
          },
          {
            startFrame: 48,
            endFrame: 106,
            fromX: a.stairsBaseX - 18,
            toX: a.centerRightX + 12,
            facing: -1,
            pose: 'jump',
            emotion: 'excited',
            hopCount: 2,
            jumpHeight: 58,
          },
          {
            startFrame: 106,
            endFrame: 156,
            fromX: a.centerRightX + 12,
            toX: a.centerRightX + 12,
            facing: -1,
            pose: 'wave_hi',
            emotion: 'excited',
            popup: 'alert',
          },
        ]
    : [
        {
          startFrame: 0,
          endFrame: 58,
          fromX: a.door104X,
          toX: a.centerLeftX - 14,
          facing: 1,
          pose: 'run',
          emotion: 'excited',
          hopCount: 2,
          jumpHeight: 52,
        },
        {
          startFrame: 58,
          endFrame: 96,
          fromX: a.centerLeftX - 14,
          toX: a.centerLeftX - 2,
          facing: 1,
          pose: 'skid_stop',
          emotion: 'excited',
        },
        {
          startFrame: 96,
          endFrame: 156,
          fromX: a.centerLeftX - 2,
          toX: a.centerLeftX - 2,
          facing: 1,
          pose: 'point_accuse',
          emotion: 'excited',
          popup: 'alert',
        },
      ];

  const blackOnCouch = isWarm && otherId === 'black' && !orangeIsP1;
  const otherB1: CutsceneActionSegment[] = blackOnCouch
    ? [
        {
          startFrame: 0,
          endFrame: 76,
          fromX: a.couchCenterX,
          toX: a.couchCenterX,
          fromY: a.couchSeatY,
          toY: a.couchSeatY,
          facing: 1,
          pose: 'sit_couch',
          emotion: 'smug',
          seated: true,
          propAction: 'sword_sheathed',
        },
        {
          startFrame: 76,
          endFrame: 156,
          fromX: a.couchCenterX,
          toX: a.couchCenterX,
          fromY: a.couchSeatY,
          toY: a.couchSeatY,
          facing: 1,
          pose: 'look_over_shoulder',
          emotion: 'unimpressed',
          seated: true,
          popup: 'question',
          propAction: 'sword_sheathed',
        },
      ]
    : [
        {
          startFrame: 0,
          endFrame: 66,
          fromX: orangeIsP1
            ? isWarm
              ? a.entryRightX - 30
              : a.lockersX + 32
            : isWarm && otherId === 'green'
              ? a.doorLeftX
              : a.entryLeftX,
          toX: orangeIsP1 ? a.centerRightX + 18 : a.centerLeftX - 18,
          facing: otherFacing,
          pose: otherProf.entryPose,
          emotion: otherProf.defaultEmotion,
          ease: 'easeOut',
        },
        {
          startFrame: 66,
          endFrame: 156,
          fromX: orangeIsP1 ? a.centerRightX + 18 : a.centerLeftX - 18,
          toX: orangeIsP1 ? a.centerRightX + 18 : a.centerLeftX - 18,
          facing: otherFacing,
          pose: otherId === 'green' ? 'point_accuse' : otherProf.frustratedPose,
          emotion: otherId === 'green' ? 'angry' : 'frustrated',
          popup: otherId === 'green' ? 'anger' : 'sweat',
        },
      ];

  const orangeX1 = orangeB1[orangeB1.length - 1].toX;
  const otherX1 = otherB1[otherB1.length - 1].toX;

  // Beat 2: P1 speaks while Orange zips / hops around the furniture causing comedic chaos!
  const orangeB2: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 56,
      fromX: orangeX1,
      toX: orangeX1 + orangeFacing * 48,
      facing: orangeFacing,
      pose: 'jump',
      emotion: 'excited',
      hopCount: 2,
      jumpHeight: 64,
    },
    {
      startFrame: 56,
      endFrame: 112,
      fromX: orangeX1 + orangeFacing * 48,
      toX: orangeX1 + orangeFacing * 28,
      facing: orangeFacing,
      pose: 'celebrate',
      emotion: 'excited',
      popup: 'star',
    },
    {
      startFrame: 112,
      endFrame: 168,
      fromX: orangeX1 + orangeFacing * 28,
      toX: orangeX1 + orangeFacing * 28,
      facing: orangeFacing,
      pose: 'point_accuse',
      emotion: 'excited',
    },
  ];

  const otherB2: CutsceneActionSegment[] = blackOnCouch
    ? [
        {
          startFrame: 0,
          endFrame: 32,
          fromX: a.couchCenterX,
          toX: a.centerLeftX - 24,
          fromY: a.couchSeatY,
          toY: 0,
          facing: 1,
          pose: 'stand_up',
          emotion: 'unimpressed',
          propAction: 'sword_sheathed',
        },
        {
          startFrame: 32,
          endFrame: 96,
          fromX: a.centerLeftX - 24,
          toX: a.centerLeftX + 10,
          facing: 1,
          pose: 'walk',
          emotion: 'smug',
          propAction: 'sword_sheathed',
        },
        {
          startFrame: 96,
          endFrame: 168,
          fromX: a.centerLeftX + 10,
          toX: a.centerLeftX + 10,
          facing: 1,
          pose: 'cross_arms',
          emotion: 'unimpressed',
          popup: 'sweat',
          propAction: 'sword_sheathed',
        },
      ]
    : [
        {
          startFrame: 0,
          endFrame: 60,
          fromX: otherX1,
          toX: otherX1,
          facing: otherFacing,
          pose: otherId === 'green' ? 'hands_up_frustrated' : 'facepalm',
          emotion: otherId === 'green' ? 'angry' : 'frustrated',
          popup: otherId === 'green' ? 'anger' : 'sweat',
        },
        {
          startFrame: 60,
          endFrame: 168,
          fromX: otherX1,
          toX: otherX1 + otherFacing * 24,
          facing: otherFacing,
          pose: 'walk',
          emotion: otherProf.challengeEmotion,
        },
      ];

  const orangeX2 = orangeB2[orangeB2.length - 1].toX;
  const otherX2 = otherB2[otherB2.length - 1].toX;

  // Beat 3: Serious brother flexes signature power; Orange jolts then immediately bounces with hype!
  const otherB3: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 52,
      fromX: otherX2,
      toX: otherX2 + otherFacing * 18,
      facing: otherFacing,
      pose: otherProf.signaturePose,
      emotion: otherProf.challengeEmotion,
      popup: otherId === 'green' ? 'anger' : 'spark',
      glintAtFrame: otherId === 'black' ? 14 : undefined,
    },
    {
      startFrame: 52,
      endFrame: 170,
      fromX: otherX2 + otherFacing * 18,
      toX: otherX2 + otherFacing * 18,
      facing: otherFacing,
      pose: otherProf.tauntPose,
      emotion: otherProf.challengeEmotion,
    },
  ];

  const orangeB3: CutsceneActionSegment[] = [
    {
      startFrame: 0,
      endFrame: 46,
      fromX: orangeX2,
      toX: orangeX2 - orangeFacing * 22,
      facing: orangeFacing,
      pose: 'shock_jolt',
      emotion: 'shocked',
      popup: 'alert',
    },
    {
      startFrame: 46,
      endFrame: 108,
      fromX: orangeX2 - orangeFacing * 22,
      toX: orangeX2 - orangeFacing * 22,
      facing: orangeFacing,
      pose: 'confused_tilt',
      emotion: 'excited',
      popup: 'question',
    },
    {
      startFrame: 108,
      endFrame: 170,
      fromX: orangeX2 - orangeFacing * 22,
      toX: orangeX2,
      facing: orangeFacing,
      pose: 'celebrate',
      emotion: 'excited',
      hopCount: 2,
      jumpHeight: 54,
      popup: 'star',
    },
  ];

  const envB1: CutsceneEnvEvent[] = isWarm
    ? [
        { frame: 18, duration: 24, kind: 'couch_bounce', intensity: 1.0 },
        { frame: 48, duration: 28, kind: 'chess_rattle', intensity: 1.1 },
        ...(otherId === 'green'
          ? [
              { frame: 14, duration: 28, kind: 'door_slam_left' as const, intensity: 1.15 },
              { frame: 18, duration: 30, kind: 'house_rules_tilt' as const, intensity: 0.9 },
            ]
          : []),
      ]
    : [
        { frame: 14, duration: 24, kind: 'door_slam_left', intensity: 1.0 },
        { frame: 58, duration: 22, kind: 'ground_dust', x: a.centerLeftX, intensity: 1.0 },
      ];

  const envB2: CutsceneEnvEvent[] = isWarm
    ? [
        { frame: 16, duration: 26, kind: 'couch_bounce', intensity: 1.05 },
        { frame: 52, duration: 26, kind: 'chess_rattle', intensity: 0.95 },
      ]
    : [{ frame: 22, duration: 28, kind: 'locker_rattle', intensity: 1.0 }];

  const envB3: CutsceneEnvEvent[] = isWarm
    ? [
        { frame: 18, duration: 30, kind: 'chess_rattle', intensity: 1.15 },
        ...(otherId === 'green'
          ? [{ frame: 18, duration: 34, kind: 'house_rules_tilt' as const, intensity: 1.3 }]
          : []),
      ]
    : [{ frame: 18, duration: 28, kind: 'desk_hop', intensity: 0.9 }];

  const p1EndX = orangeIsP1 ? orangeX2 : otherX2 + otherFacing * 18;
  const p2EndX = orangeIsP1 ? otherX2 + otherFacing * 18 : orangeX2;

  return {
    id: `cutscene-${meta.variant}-${meta.p1Id}-${meta.stageNumber}-pre`,
    episodeLabel: meta.episodeLabel,
    title: meta.title,
    subtitle: meta.subtitle,
    arenaTheme: meta.arenaTheme,
    stageType: meta.stageType,
    p1Id: meta.p1Id,
    p2Id: meta.p2Id,
    phase: 'pre_fight',
    beats: [
      {
        id: `${meta.p1Id}-org-b1`,
        speaker: spec.openSpeaker,
        line: spec.openLine,
        stageDirection: spec.openDirection,
        durationFrames: 156,
        cameraShot: 'establishing',
        cameraTrack: [
          { frame: 0, shot: 'establishing', lerp: 0.1 },
          { frame: 56, shot: orangeIsP1 ? 'follow_p1' : 'follow_p2', lerp: 0.14 },
          { frame: 108, shot: 'medium_two', lerp: 0.12 },
        ],
        envEvents: envB1,
        p1Segments: orangeIsP1 ? orangeB1 : otherB1,
        p2Segments: orangeIsP1 ? otherB1 : orangeB1,
      },
      {
        id: `${meta.p1Id}-org-b2`,
        speaker: 'p1',
        line: meta.introP1Line,
        stageDirection: orangeIsP1
          ? `Orange bounces circles around ${otherName}, rattling props with nonstop little-brother hype!`
          : `${otherName} tries to keep composure as Orange springs all over the furniture!`,
        durationFrames: 168,
        cameraShot: 'focus_p1',
        cameraTrack: [
          { frame: 0, shot: 'follow_p1', lerp: 0.15 },
          { frame: 90, shot: 'medium_two', lerp: 0.12 },
        ],
        envEvents: envB2,
        fxEvents: [{ frame: 46, duration: 24, kind: 'dust_stomp', shakeFrames: 5, shakeIntensity: 4 }],
        p1Segments: orangeIsP1 ? orangeB2 : otherB2,
        p2Segments: orangeIsP1 ? otherB2 : orangeB2,
      },
      {
        id: `${meta.p1Id}-org-b3`,
        speaker: 'p2',
        line: meta.introP2Line,
        stageDirection: orangeIsP1
          ? `${otherName} flashes their signature power—and Orange just gets EVEN MORE excited!`
          : `Orange jolts for half a second before bouncing right back into turbo trash-talk!`,
        durationFrames: 170,
        cameraShot: 'whip_p2',
        cameraTrack: [
          { frame: 0, shot: 'whip_p2', lerp: 0.23 },
          { frame: 84, shot: 'focus_p2', lerp: 0.13 },
        ],
        envEvents: envB3,
        fxEvents: [{ frame: 26, duration: 36, kind: otherProf.signatureFx ?? 'dust_stomp', shakeFrames: 7, shakeIntensity: 6 }],
        p1Segments: orangeIsP1 ? orangeB3 : otherB3,
        p2Segments: orangeIsP1 ? otherB3 : orangeB3,
      },
      {
        id: `${meta.p1Id}-org-b4`,
        speaker: spec.escalateSpeaker,
        line: spec.escalateLine,
        stageDirection: spec.escalateDirection,
        durationFrames: 146,
        cameraShot: 'medium_two',
        cameraTrack: [
          { frame: 0, shot: spec.escalateSpeaker === 'p1' ? 'whip_p1' : 'whip_p2', lerp: 0.22 },
          { frame: 72, shot: 'medium_two', lerp: 0.13 },
        ],
        envEvents: [{ frame: 14, duration: 24, kind: 'ground_dust', x: orangeX2, intensity: 1.0 }],
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 70,
            fromX: p1EndX,
            toX: p1EndX + 12,
            facing: 1,
            pose: orangeIsP1 ? 'jump' : p1Prof.frustratedPose,
            emotion: orangeIsP1 ? 'excited' : 'frustrated',
            hopCount: orangeIsP1 ? 2 : 0,
            jumpHeight: orangeIsP1 ? 62 : 0,
          },
          {
            startFrame: 70,
            endFrame: 146,
            fromX: p1EndX + 12,
            toX: a.centerLeftX + 20,
            facing: 1,
            pose: 'battle_stance',
            emotion: p1Prof.challengeEmotion,
          },
        ],
        p2Segments: [
          {
            startFrame: 0,
            endFrame: 70,
            fromX: p2EndX,
            toX: p2EndX - 12,
            facing: -1,
            pose: orangeIsP1 ? p2Prof.frustratedPose : 'jump',
            emotion: orangeIsP1 ? 'frustrated' : 'excited',
            hopCount: orangeIsP1 ? 0 : 2,
            jumpHeight: orangeIsP1 ? 0 : 62,
          },
          {
            startFrame: 70,
            endFrame: 146,
            fromX: p2EndX - 12,
            toX: a.centerRightX - 20,
            facing: -1,
            pose: 'battle_stance',
            emotion: p2Prof.challengeEmotion,
          },
        ],
      },
      {
        id: `${meta.p1Id}-org-b5`,
        speaker: spec.clashSpeaker,
        line: spec.clashLine,
        stageDirection: spec.clashDirection,
        durationFrames: 136,
        cameraShot: 'clash_zoom',
        cameraTrack: [{ frame: 0, shot: 'clash_zoom', lerp: 0.22 }],
        shakeFrames: 11,
        shakeIntensity: 8,
        impactFlashFrames: 2,
        freezePunchline: true,
        fx: 'speed_lines',
        envEvents: isWarm ? [{ frame: 10, duration: 28, kind: 'chess_rattle', intensity: 1.05 }] : [{ frame: 10, duration: 24, kind: 'locker_rattle', intensity: 1.0 }],
        p1Segments: [
          {
            startFrame: 0,
            endFrame: 136,
            fromX: a.centerLeftX + 20,
            toX: -78,
            facing: 1,
            pose: 'clash_lunge',
            emotion: 'excited',
            jumpHeight: orangeIsP1 ? 42 : 0,
            popup: 'spark',
          },
        ],
        p2Segments: [
          {
            startFrame: 0,
            endFrame: 136,
            fromX: a.centerRightX - 20,
            toX: 78,
            facing: -1,
            pose: 'clash_lunge',
            emotion: orangeIsP1 ? 'angry' : 'excited',
            jumpHeight: orangeIsP1 ? 0 : 42,
            popup: orangeIsP1 ? 'anger' : 'star',
          },
        ],
      },
    ],
  };
}
