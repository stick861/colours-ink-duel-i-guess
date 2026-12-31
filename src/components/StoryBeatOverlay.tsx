import React, { useEffect, useRef } from 'react';
import { ChevronRight, FastForward, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  CutsceneBeat,
  CutsceneEmotion,
  CutscenePose,
  CutsceneScript,
} from '../engine/cutscene';
import { FIGHTERS } from '../engine/fighters';
import type { VoiceBlipTriggerOptions } from '../engine/soundscape';
import { FighterId } from '../engine/types';
import { FighterPortrait } from './FighterPortrait';

function getSpeakerAccent(id: FighterId): string {
  switch (id) {
    case 'black':
      return '#14151C';
    case 'blue':
      return '#0000FF';
    case 'green':
      return '#22C55E';
    case 'red':
      return '#FF0000';
    case 'orange':
      return '#F97316';
    case 'white':
      return '#0284C7';
  }
}

function mapToPortraitEmotion(
  emo: CutsceneEmotion
): 'neutral' | 'angry' | 'nervous' | 'excited' | 'smug' {
  switch (emo) {
    case 'angry':
    case 'frustrated':
      return 'angry';
    case 'nervous':
    case 'shocked':
    case 'disappointed':
    case 'defeated':
      return 'nervous';
    case 'smug':
    case 'unimpressed':
      return 'smug';
    case 'excited':
      return 'excited';
    case 'neutral':
    default:
      return 'neutral';
  }
}

export interface CutsceneHudSnapshot {
  script: CutsceneScript;
  beatIndex: number;
  beatFrame: number;
  beat: CutsceneBeat;
  beatProgressPct: number;
  autoAdvance: boolean;
  p1Pose: CutscenePose;
  p2Pose: CutscenePose;
  p1Emotion: CutsceneEmotion;
  p2Emotion: CutsceneEmotion;
  nowPlayingAs?: {
    fighterId: FighterId;
    switchedFrom: FighterId | null;
    isEnsemble: boolean;
  } | null;
  branchCue?: {
    tag: string;
    detail?: string;
  } | null;
}

interface StoryBeatOverlayProps {
  snapshot: CutsceneHudSnapshot;
  muted?: boolean;
  onToggleMute?: () => void;
  onVoiceBlip?: (opts: VoiceBlipTriggerOptions) => void;
  onNextBeat: () => void;
  onSkipScene: () => void;
  onReplayScene: () => void;
  onToggleAutoAdvance: () => void;
}

export const StoryBeatOverlay: React.FC<StoryBeatOverlayProps> = ({
  snapshot,
  muted = false,
  onToggleMute,
  onVoiceBlip,
  onNextBeat,
  onSkipScene,
  onReplayScene,
  onToggleAutoAdvance,
}) => {
  const {
    script,
    beatIndex,
    beatFrame,
    beat,
    beatProgressPct,
    autoAdvance,
    p1Pose,
    p2Pose,
    p1Emotion,
    p2Emotion,
    nowPlayingAs,
    branchCue,
  } = snapshot;
  const totalBeats = script.beats.length;
  const isLastBeat = beatIndex >= totalBeats - 1;
  const activeSpeakerId: FighterId =
    beat.speaker === 'p2' ? script.p2Id : script.p1Id;
  const speakerCfg = FIGHTERS[activeSpeakerId];
  const speakerAccent = getSpeakerAccent(activeSpeakerId);
  const speakerEmotion = beat.speaker === 'p2' ? p2Emotion : p1Emotion;
  const portraitEmotion = mapToPortraitEmotion(speakerEmotion);

  const isPostFight = script.phase === 'post_fight';

  // Fast deterministic cartoon typewriter reveal (~3.4 chars/frame -> full line in ~0.45s, zero layout shift)
  const revealedCount = Math.min(
    beat.line.length,
    Math.max(12, Math.floor(beatFrame * 3.4) + 12)
  );
  const revealedText = beat.line.slice(0, revealedCount);
  const hiddenTail = beat.line.slice(revealedCount);

  const lastBlipRef = useRef<{ key: string; count: number }>({ key: '', count: 0 });
  const voiceBlipRef = useRef(onVoiceBlip);
  voiceBlipRef.current = onVoiceBlip;
  const beatKey = `${script.id}:${beatIndex}`;

  useEffect(() => {
    const prev = lastBlipRef.current;
    if (prev.key !== beatKey) {
      lastBlipRef.current = { key: beatKey, count: 0 };
    }
    if (revealedCount > lastBlipRef.current.count && revealedCount <= beat.line.length) {
      const idx = revealedCount - 1;
      lastBlipRef.current = { key: beatKey, count: revealedCount };
      voiceBlipRef.current?.({
        speakerId: activeSpeakerId,
        char: beat.line[idx] ?? '',
        charIndex: idx,
        emotion: portraitEmotion,
      });
    }
  }, [beatKey, revealedCount, beat.line, activeSpeakerId, portraitEmotion]);

  return (
    <div
      data-testid="story-cutscene-overlay"
      data-beat={beatIndex}
      data-pose-p1={p1Pose}
      data-pose-p2={p2Pose}
      className="pointer-events-none fixed inset-0 z-25 flex flex-col justify-between"
    >
      {/* Top Widescreen Cinema Letterbox Bar */}
      <header className="pointer-events-auto border-b-2 border-[#14151C] bg-[#14151C] px-4 py-2.5 text-[#F8FAFC] shadow-md sm:px-8">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3">
          {/* Episode & Scene Title */}
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono-num shrink-0 rounded border border-[#FACC15] bg-[#FACC15] px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#14151C]">
              {script.episodeLabel}
            </span>
            <div className="min-w-0">
              <div className="font-display truncate text-base font-extrabold tracking-tight text-[#F8FAFC] sm:text-lg">
                {script.title}
              </div>
              <div className="font-mono-num text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                {isPostFight ? 'Post-Match Scene' : 'Animated Cutscene'} · Beat {beatIndex + 1} / {totalBeats}
              </div>
            </div>
            {branchCue && (
              <span
                data-testid="cutscene-branch-cue"
                className="inline-flex items-center gap-1 rounded-md border border-[#FACC15]/70 bg-[#FACC15]/15 px-2 py-0.5 font-mono-num text-[10px] font-extrabold uppercase tracking-wider text-[#FDE68A] whitespace-nowrap shrink-0"
              >
                {branchCue.tag}
                {branchCue.detail ? ` · ${branchCue.detail}` : ''}
              </span>
            )}
          </div>

          {/* Beat Progress Segments */}
          <div
            aria-label={`Beat ${beatIndex + 1} of ${totalBeats}`}
            className="hidden md:flex items-center gap-1.5 flex-1 max-w-xs px-2"
          >
            {script.beats.map((b, idx) => {
              const fill =
                idx < beatIndex ? 100 : idx === beatIndex ? beatProgressPct : 0;
              return (
                <div
                  key={b.id}
                  className="h-2 flex-1 overflow-hidden rounded-full bg-[#334155]"
                >
                  <div
                    className="h-full bg-[#FACC15]"
                    style={{ width: `${Math.max(0, Math.min(100, fill))}%` }}
                  />
                </div>
              );
            })}
          </div>

          {/* Playback Controls + Always-Accessible SKIP SCENE */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleAutoAdvance}
              aria-pressed={autoAdvance}
              title="Toggle automatic beat pacing"
              className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-1.5 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                autoAdvance
                  ? 'border-[#38BDF8] bg-[#0F172A] text-[#38BDF8]'
                  : 'border-[#F8FAFC]/25 bg-[#1E202B] text-[#CBD5E1] hover:text-white'
              }`}
            >
              {autoAdvance ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5" />}
              Auto: {autoAdvance ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              data-testid="replay-cutscene-btn"
              onClick={onReplayScene}
              title="Replay animated scene from Beat 1"
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#F8FAFC]/25 bg-[#1E202B] px-2.5 py-1.5 text-xs font-extrabold text-[#F8FAFC] hover:border-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Replay
            </button>

            <button
              type="button"
              data-testid="skip-cutscene-btn"
              onClick={onSkipScene}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#FFFFFF] bg-[#FF0000] px-3.5 py-1.5 text-xs font-extrabold tracking-wide text-white shadow-[3px_3px_0px_#000000] hover:bg-[#DC2626] active:translate-y-0.5 transition-transform cursor-pointer whitespace-nowrap"
            >
              <FastForward className="h-3.5 w-3.5 fill-current" />
              SKIP SCENE
              <span className="hidden sm:inline rounded bg-black/30 px-1.5 py-0.2 font-mono-num text-[10px]">
                ESC / SPACE
              </span>
            </button>

            {onToggleMute && (
              <button
                type="button"
                data-testid="cutscene-mute-btn"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                aria-pressed={muted}
                title={muted ? 'Unmute audio' : 'Mute audio'}
                className={`inline-flex items-center justify-center rounded-lg border-2 px-2 py-1.5 text-xs font-extrabold transition-colors cursor-pointer shrink-0 ${
                  muted
                    ? 'border-[#EF4444]/80 bg-[#7F1D1D]/70 text-[#FECACA]'
                    : 'border-[#F8FAFC]/25 bg-[#1E202B] text-[#F8FAFC] hover:border-[#F8FAFC]'
                }`}
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Open Animated Stage Area (Click anywhere to advance to the next beat!) */}
      <div className="relative flex-1 w-full">
        {nowPlayingAs && !isPostFight && (
          <div className="pointer-events-none absolute left-4 top-3 z-10 sm:left-8">
            <div
              data-testid="now-playing-badge"
              className="inline-flex items-center gap-2.5 rounded-xl border-2 border-[#14151C] bg-[#F8FAFC] px-3 py-1.5 text-[#14151C]"
              style={{
                boxShadow: `4px 4px 0px ${getSpeakerAccent(nowPlayingAs.fighterId)}`,
              }}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#14151C] ${
                  nowPlayingAs.fighterId === 'white' ? 'bg-[#CBD5E1]' : 'bg-[#F1F5F9]'
                }`}
              >
                <FighterPortrait id={nowPlayingAs.fighterId} size={32} />
              </div>
              <div className="leading-tight">
                <div className="font-mono-num text-[10px] font-extrabold uppercase tracking-wider text-[#475569]">
                  {nowPlayingAs.switchedFrom
                    ? `Switched from ${FIGHTERS[nowPlayingAs.switchedFrom].name}`
                    : nowPlayingAs.isEnsemble
                      ? 'All-Cast Character Switch'
                      : 'Active Fighter'}
                </div>
                <div className="font-display text-sm font-extrabold uppercase tracking-tight text-[#14151C]">
                  NOW PLAYING AS: {FIGHTERS[nowPlayingAs.fighterId].name.toUpperCase()}
                </div>
              </div>
            </div>
          </div>
        )}
        <button
          type="button"
          aria-label="Advance cutscene beat"
          onClick={onNextBeat}
          className="pointer-events-auto h-full w-full bg-transparent cursor-pointer focus:outline-none"
        />
      </div>

      {/* Bottom Cinema Letterbox + Sleek Comic Dialogue Dock */}
      <footer className="pointer-events-auto border-t-3 border-[#14151C] bg-[#14151C]/95 px-4 py-2.5 text-[#F8FAFC] sm:px-7">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-3.5">
          {/* Expressive Speaker Portrait Frame (cool slate backdrop for lineless White!) */}
          <div
            className={`hidden sm:flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-[#F8FAFC] ${
              activeSpeakerId === 'white' ? 'bg-[#CBD5E1]' : 'bg-[#F8FAFC]'
            }`}
            style={{ boxShadow: `3px 3px 0px ${speakerAccent}` }}
          >
            <FighterPortrait
              id={activeSpeakerId}
              size={54}
              variant="full"
              emotion={portraitEmotion}
              className={beat.speaker === 'p2' ? '-scale-x-100' : ''}
            />
          </div>

          {/* Dialogue Card */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="font-display rounded-md border border-[#F8FAFC]/30 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white"
                style={{
                  backgroundColor:
                    activeSpeakerId === 'black' ? '#27272A' : speakerAccent,
                }}
              >
                {beat.speakerLabel || speakerCfg.name}
              </span>
              <span className="truncate text-xs font-semibold italic text-[#94A3B8]">
                {beat.stageDirection}
              </span>
            </div>

            <p
              data-testid="cutscene-dialogue-line"
              aria-label={beat.line}
              className="font-display mt-1 text-base font-extrabold leading-snug text-[#F8FAFC] sm:text-lg"
            >
              &ldquo;{revealedText}
              {hiddenTail.length > 0 && (
                <span className="opacity-0" aria-hidden="true">
                  {hiddenTail}
                </span>
              )}
              &rdquo;
            </p>
          </div>

          {/* Manual Next Beat / Fight CTA */}
          <button
            type="button"
            data-testid="next-beat-btn"
            onClick={onNextBeat}
            className="font-display inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-[#F8FAFC] bg-[#F8FAFC] px-3.5 py-2 text-xs sm:text-sm font-extrabold text-[#14151C] shadow-[3px_3px_0px_#FACC15] hover:bg-[#FACC15] active:translate-y-0.5 transition-transform cursor-pointer whitespace-nowrap"
          >
            <span>
              {isLastBeat ? (isPostFight ? 'Continue' : 'FIGHT!') : 'Next Beat'}
            </span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </footer>
    </div>
  );
};
