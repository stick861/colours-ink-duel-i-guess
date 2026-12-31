import { COLOURITE_CAST } from '../colourites';
import {
  ColouriteMood,
  ColouriteNpcId,
  StoryActorGesture,
  StoryBeatChoice,
  StoryBeatDelivery,
  StoryBeatFx,
  StoryComicPopup,
  StoryCutsceneBeat,
  StoryPortraitEmotion,
} from '../types';

export const SPECTRUM_LEAK_SAVE_KEY = 'colours_spectrum_leak_save_v1';
export const TOTAL_CAMPAIGN_MISSIONS = 30;
export const SECRET_ARCHIVE_LOGO_CLICKS_REQUIRED = 3;

export function isRemoteStoryBeat(
  beatLike: Pick<StoryCutsceneBeat, 'isIntercom' | 'delivery'> | null | undefined
): boolean {
  if (!beatLike) return false;
  return Boolean(
    beatLike.isIntercom ||
      beatLike.delivery === 'intercom' ||
      beatLike.delivery === 'radio'
  );
}

export function beat(
  speakerId: ColouriteNpcId,
  emotion: StoryPortraitEmotion,
  mood: ColouriteMood,
  stageDirection: string,
  line: string,
  opts?: {
    delivery?: StoryBeatDelivery;
    isIntercom?: boolean;
    gesture?: StoryActorGesture;
    popup?: StoryComicPopup;
    fx?: StoryBeatFx;
    durationFrames?: number;
    cameraShake?: number;
    cameraZoom?: number;
    cameraFocusId?: ColouriteNpcId;
    cameraPanOffsetX?: number;
    cameraPanSpeed?: number;
    hitStopFrames?: number;
    impactCallout?: StoryCutsceneBeat['impactCallout'];
    choices?: StoryBeatChoice[];
    actorStates?: StoryCutsceneBeat['actorStates'];
    requiredStoryFlag?: StoryCutsceneBeat['requiredStoryFlag'];
    skipIfStoryFlag?: StoryCutsceneBeat['skipIfStoryFlag'];
    optional?: boolean;
    setsMissionFlags?: StoryCutsceneBeat['setsMissionFlags'];
    lineByFlag?: StoryCutsceneBeat['lineByFlag'];
    stageDirectionByFlag?: StoryCutsceneBeat['stageDirectionByFlag'];
  }
): StoryCutsceneBeat {
  const def = COLOURITE_CAST[speakerId];
  const delivery: StoryBeatDelivery =
    opts?.delivery ?? (opts?.isIntercom ? 'intercom' : 'local');
  const isRemote = delivery === 'intercom' || delivery === 'radio';
  const speakerName = def.name;
  const speakerRole =
    delivery === 'radio'
      ? 'Radio Comms'
      : delivery === 'intercom'
        ? speakerId === 'turquoise'
          ? 'Lab Intercom'
          : 'Relay Intercom'
        : def.role;
  return {
    speakerId,
    speakerName,
    speakerRole,
    speakerColor: def.color,
    delivery,
    isIntercom: isRemote ? true : undefined,
    emotion,
    mood,
    stageDirection,
    line,
    gesture: opts?.gesture ?? 'none',
    popup: opts?.popup ?? 'none',
    fx: opts?.fx ?? 'none',
    durationFrames: opts?.durationFrames ?? 205,
    cameraShake: opts?.cameraShake,
    cameraZoom: opts?.cameraZoom,
    cameraFocusId: opts?.cameraFocusId,
    cameraPanOffsetX: opts?.cameraPanOffsetX,
    cameraPanSpeed: opts?.cameraPanSpeed,
    hitStopFrames: opts?.hitStopFrames,
    impactCallout: opts?.impactCallout,
    choices: opts?.choices,
    actorStates: opts?.actorStates,
    requiredStoryFlag: opts?.requiredStoryFlag,
    skipIfStoryFlag: opts?.skipIfStoryFlag,
    optional: opts?.optional,
    setsMissionFlags: opts?.setsMissionFlags,
    lineByFlag: opts?.lineByFlag,
    stageDirectionByFlag: opts?.stageDirectionByFlag,
  };
}
