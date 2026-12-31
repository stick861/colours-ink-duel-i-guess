import type { StoryBeatDelivery, StoryPortraitEmotion } from '../exploration/types';
import type { WeatherAudioBed } from './types';

export interface VoiceBlipProfile {
  speakerId: string;
  baseHz: number;
  pitchJitter: number;
  pitchSlide: number;
  waveform: OscillatorType;
  durationSec: number;
  minIntervalMs: number;
  gain: number;
  /** Optional subtle lowpass cutoff to soften sawtooth/square harmonics */
  lowpassHz?: number;
}

export type SoundscapeMood =
  | 'silent'
  | 'exploration_indoor'
  | 'exploration_outdoor'
  | 'story_scene'
  | 'chase'
  | 'duel'
  | 'boss_phase1'
  | 'boss_phase2';

export interface SoundscapeMoodContext {
  screen: 'title' | 'select' | 'playing' | 'paused' | 'gameover' | 'explore';
  paused?: boolean;
  muted?: boolean;
  inStoryScene?: boolean;
  inCutscene?: boolean;
  inChase?: boolean;
  isOutdoorArea?: boolean;
  isBossMatch?: boolean;
  bossPhase2Active?: boolean;
}

export interface VoiceBlipTriggerOptions {
  speakerId: string;
  char: string;
  charIndex: number;
  delivery?: StoryBeatDelivery;
  isIntercom?: boolean;
  emotion?: StoryPortraitEmotion;
  nowMs?: number;
}

export interface VoiceBlipComputedNote {
  frequencyStartHz: number;
  frequencyEndHz: number;
  durationSec: number;
  waveform: OscillatorType;
  gain: number;
  lowpassHz?: number;
  commsChannel: 'local' | 'radio' | 'intercom';
}

/**
 * Distinct procedural voice profiles for the COLOURS cast.
 * Every main fighter & recurring speaker has an immediately recognisable pitch,
 * timbre, and syllable cadence.
 */
export const VOICE_BLIP_PROFILES: Record<string, VoiceBlipProfile> = {
  orange: {
    speakerId: 'orange',
    baseHz: 560,
    pitchJitter: 0.16,
    pitchSlide: 1.24,
    waveform: 'triangle',
    durationSec: 0.044,
    minIntervalMs: 42,
    gain: 0.082,
  },
  blue: {
    speakerId: 'blue',
    baseHz: 372,
    pitchJitter: 0.06,
    pitchSlide: 1.05,
    waveform: 'triangle',
    durationSec: 0.05,
    minIntervalMs: 56,
    gain: 0.078,
  },
  green: {
    speakerId: 'green',
    baseHz: 308,
    pitchJitter: 0.09,
    pitchSlide: 1.09,
    waveform: 'sine',
    durationSec: 0.056,
    minIntervalMs: 52,
    gain: 0.092,
  },
  red: {
    speakerId: 'red',
    baseHz: 422,
    pitchJitter: 0.11,
    pitchSlide: 0.91,
    waveform: 'sawtooth',
    durationSec: 0.042,
    minIntervalMs: 44,
    gain: 0.058,
    lowpassHz: 1850,
  },
  black: {
    speakerId: 'black',
    baseHz: 186,
    pitchJitter: 0.025,
    pitchSlide: 0.98,
    waveform: 'triangle',
    durationSec: 0.056,
    minIntervalMs: 68,
    gain: 0.092,
    lowpassHz: 1100,
  },
  white: {
    speakerId: 'white',
    baseHz: 448,
    pitchJitter: 0.035,
    pitchSlide: 1.02,
    waveform: 'sine',
    durationSec: 0.035,
    minIntervalMs: 54,
    gain: 0.076,
  },
  grey: {
    speakerId: 'grey',
    baseHz: 214,
    pitchJitter: 0.02,
    pitchSlide: 0.96,
    waveform: 'sine',
    durationSec: 0.054,
    minIntervalMs: 74,
    gain: 0.07,
    lowpassHz: 960,
  },
  teal: {
    speakerId: 'teal',
    baseHz: 146,
    pitchJitter: 0.05,
    pitchSlide: 0.93,
    waveform: 'square',
    durationSec: 0.062,
    minIntervalMs: 64,
    gain: 0.056,
    lowpassHz: 920,
  },
  turquoise: {
    speakerId: 'turquoise',
    baseHz: 468,
    pitchJitter: 0.085,
    pitchSlide: 1.12,
    waveform: 'triangle',
    durationSec: 0.045,
    minIntervalMs: 48,
    gain: 0.076,
  },
  silver: {
    speakerId: 'silver',
    baseHz: 496,
    pitchJitter: 0.13,
    pitchSlide: 1.17,
    waveform: 'triangle',
    durationSec: 0.046,
    minIntervalMs: 46,
    gain: 0.075,
  },
  yellow: {
    speakerId: 'yellow',
    baseHz: 518,
    pitchJitter: 0.12,
    pitchSlide: 1.15,
    waveform: 'sine',
    durationSec: 0.046,
    minIntervalMs: 48,
    gain: 0.078,
  },
  cyan: {
    speakerId: 'cyan',
    baseHz: 410,
    pitchJitter: 0.09,
    pitchSlide: 1.1,
    waveform: 'triangle',
    durationSec: 0.046,
    minIntervalMs: 48,
    gain: 0.075,
  },
  magenta: {
    speakerId: 'magenta',
    baseHz: 392,
    pitchJitter: 0.06,
    pitchSlide: 1.03,
    waveform: 'sine',
    durationSec: 0.048,
    minIntervalMs: 54,
    gain: 0.078,
  },
  brown: {
    speakerId: 'brown',
    baseHz: 244,
    pitchJitter: 0.05,
    pitchSlide: 1.01,
    waveform: 'sine',
    durationSec: 0.058,
    minIntervalMs: 62,
    gain: 0.086,
  },
  pink: {
    speakerId: 'pink',
    baseHz: 536,
    pitchJitter: 0.12,
    pitchSlide: 1.14,
    waveform: 'sine',
    durationSec: 0.044,
    minIntervalMs: 46,
    gain: 0.076,
  },
  olive: {
    speakerId: 'olive',
    baseHz: 268,
    pitchJitter: 0.06,
    pitchSlide: 0.94,
    waveform: 'triangle',
    durationSec: 0.054,
    minIntervalMs: 58,
    gain: 0.08,
  },
  purple: {
    speakerId: 'purple',
    baseHz: 332,
    pitchJitter: 0.07,
    pitchSlide: 1.04,
    waveform: 'triangle',
    durationSec: 0.05,
    minIntervalMs: 56,
    gain: 0.076,
  },
  rose: {
    speakerId: 'rose',
    baseHz: 482,
    pitchJitter: 0.09,
    pitchSlide: 1.1,
    waveform: 'sine',
    durationSec: 0.046,
    minIntervalMs: 50,
    gain: 0.076,
  },
  gold: {
    speakerId: 'gold',
    baseHz: 356,
    pitchJitter: 0.07,
    pitchSlide: 1.08,
    waveform: 'triangle',
    durationSec: 0.05,
    minIntervalMs: 54,
    gain: 0.076,
  },
  bronze: {
    speakerId: 'bronze',
    baseHz: 226,
    pitchJitter: 0.05,
    pitchSlide: 0.97,
    waveform: 'triangle',
    durationSec: 0.056,
    minIntervalMs: 60,
    gain: 0.082,
  },
  maroon: {
    speakerId: 'maroon',
    baseHz: 256,
    pitchJitter: 0.06,
    pitchSlide: 0.95,
    waveform: 'triangle',
    durationSec: 0.054,
    minIntervalMs: 58,
    gain: 0.08,
  },
  aquamarine: {
    speakerId: 'aquamarine',
    baseHz: 438,
    pitchJitter: 0.08,
    pitchSlide: 1.08,
    waveform: 'sine',
    durationSec: 0.048,
    minIntervalMs: 52,
    gain: 0.076,
  },
  charcoal: {
    speakerId: 'charcoal',
    baseHz: 196,
    pitchJitter: 0.04,
    pitchSlide: 0.97,
    waveform: 'triangle',
    durationSec: 0.056,
    minIntervalMs: 64,
    gain: 0.082,
  },
  coral: {
    speakerId: 'coral',
    baseHz: 492,
    pitchJitter: 0.1,
    pitchSlide: 1.12,
    waveform: 'sine',
    durationSec: 0.046,
    minIntervalMs: 48,
    gain: 0.076,
  },
};

export function getVoiceBlipProfile(speakerId: string): VoiceBlipProfile {
  const key = (speakerId || '').toLowerCase().trim();
  const known = VOICE_BLIP_PROFILES[key];
  if (known) return known;

  // Deterministic sensible fallback for any future / custom speaker ID
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) % 997;
  }
  const baseHz = 260 + (hash % 220);
  return {
    speakerId: key || 'default',
    baseHz,
    pitchJitter: 0.07,
    pitchSlide: 1.04,
    waveform: hash % 2 === 0 ? 'triangle' : 'sine',
    durationSec: 0.048,
    minIntervalMs: 54,
    gain: 0.076,
  };
}

/**
 * Only audible speech characters (alphanumerics and expressive !/? punctuation) trigger voice blips.
 * Spaces, dashes, quotes, commas, and periods create natural conversational pauses.
 */
export function isAudibleVoiceChar(char: string): boolean {
  if (!char || char.length === 0) return false;
  return /[A-Za-z0-9!?]/.test(char[0]);
}

export function resolveCommsChannel(
  delivery?: StoryBeatDelivery,
  isIntercom?: boolean
): 'local' | 'radio' | 'intercom' {
  if (delivery === 'radio') return 'radio';
  if (delivery === 'intercom' || isIntercom) return 'intercom';
  return 'local';
}

/**
 * Pure deterministic calculator for a single character's voice-blip pitch, envelope, and comms channel.
 * Deterministic hash from charCode + charIndex ensures lively organic inflection without Math.random() flakiness in tests.
 */
export function computeVoiceBlipNote(
  opts: VoiceBlipTriggerOptions
): VoiceBlipComputedNote | null {
  if (!isAudibleVoiceChar(opts.char)) return null;
  const profile = getVoiceBlipProfile(opts.speakerId);
  const code = opts.char.charCodeAt(0);
  const seededUnit = (((code * 37 + opts.charIndex * 17) % 101) / 50) - 1; // [-1, 1]

  let emotionMult = 1.0;
  if (opts.emotion === 'excited') emotionMult = 1.09;
  else if (opts.emotion === 'angry') emotionMult = 0.94;
  else if (opts.emotion === 'nervous') emotionMult = 1.06;
  else if (opts.emotion === 'smug') emotionMult = 0.97;

  let punctMult = 1.0;
  let slideMult = profile.pitchSlide;
  if (opts.char === '?') {
    punctMult = 1.12;
    slideMult = Math.max(profile.pitchSlide, 1.22);
  } else if (opts.char === '!') {
    punctMult = 1.08;
  }

  const startHz = Math.max(
    85,
    Math.min(1250, profile.baseHz * (1 + seededUnit * profile.pitchJitter) * emotionMult * punctMult)
  );
  const endHz = Math.max(70, Math.min(1450, startHz * slideMult));
  const commsChannel = resolveCommsChannel(opts.delivery, opts.isIntercom);

  return {
    frequencyStartHz: Math.round(startHz * 10) / 10,
    frequencyEndHz: Math.round(endHz * 10) / 10,
    durationSec: profile.durationSec,
    waveform: profile.waveform,
    gain: commsChannel === 'local' ? profile.gain : profile.gain * 0.92,
    lowpassHz: profile.lowpassHz,
    commsChannel,
  };
}

/**
 * Pure throttle gate ensuring rapid text skips or high-refresh reveals never stack oscillators.
 */
export class VoiceBlipThrottle {
  private lastPlayedMs = -Infinity;

  public canPlay(nowMs: number, minIntervalMs: number): boolean {
    if (nowMs - this.lastPlayedMs < minIntervalMs) {
      return false;
    }
    this.lastPlayedMs = nowMs;
    return true;
  }

  public reset(): void {
    this.lastPlayedMs = -Infinity;
  }
}

/**
 * Pure resolver mapping live game context to the appropriate procedural soundscape mood.
 */
export function resolveSoundscapeMood(ctx: SoundscapeMoodContext): SoundscapeMood {
  if (ctx.muted || ctx.paused) return 'silent';
  if (ctx.screen === 'title' || ctx.screen === 'select' || ctx.screen === 'paused' || ctx.screen === 'gameover') {
    return 'silent';
  }
  if (ctx.screen === 'explore') {
    if (ctx.inChase) return 'chase';
    if (ctx.inStoryScene) return 'story_scene';
    return ctx.isOutdoorArea ? 'exploration_outdoor' : 'exploration_indoor';
  }
  // Fighting / Cutscene screen
  if (ctx.inCutscene) return 'story_scene';
  if (ctx.isBossMatch) {
    return ctx.bossPhase2Active ? 'boss_phase2' : 'boss_phase1';
  }
  return 'duel';
}

interface SoundscapeMoodSpec {
  padFreqs: [number, number];
  padWaveform: OscillatorType;
  padFilterHz: number;
  padGain: number;
  pulseIntervalMs: number;
  pulsePatternHz: number[];
  pulseWaveform: OscillatorType;
  pulseGain: number;
  pulseDurationSec: number;
  tickGain: number;
}

export const SOUNDSCAPE_MOOD_SPECS: Record<Exclude<SoundscapeMood, 'silent'>, SoundscapeMoodSpec> = {
  exploration_indoor: {
    padFreqs: [146.83, 220.0], // Warm D3 + A3 room hum
    padWaveform: 'sine',
    padFilterHz: 520,
    padGain: 0.022,
    pulseIntervalMs: 0,
    pulsePatternHz: [],
    pulseWaveform: 'sine',
    pulseGain: 0,
    pulseDurationSec: 0,
    tickGain: 0,
  },
  exploration_outdoor: {
    padFreqs: [164.81, 246.94], // Airy E3 + B3 open fifth
    padWaveform: 'triangle',
    padFilterHz: 620,
    padGain: 0.018,
    pulseIntervalMs: 0,
    pulsePatternHz: [],
    pulseWaveform: 'sine',
    pulseGain: 0,
    pulseDurationSec: 0,
    tickGain: 0,
  },
  story_scene: {
    padFreqs: [130.81, 196.0], // Hushed C3 + G3 cinema bed (keeps voice blips crisp)
    padWaveform: 'sine',
    padFilterHz: 420,
    padGain: 0.014,
    pulseIntervalMs: 0,
    pulsePatternHz: [],
    pulseWaveform: 'sine',
    pulseGain: 0,
    pulseDurationSec: 0,
    tickGain: 0,
  },
  chase: {
    padFreqs: [146.83, 220.0],
    padWaveform: 'triangle',
    padFilterHz: 780,
    padGain: 0.02,
    pulseIntervalMs: 210, // ~142 BPM brisk chase pulse
    pulsePatternHz: [146.83, 174.61, 220.0, 174.61, 164.81, 196.0, 220.0, 261.63],
    pulseWaveform: 'triangle',
    pulseGain: 0.036,
    pulseDurationSec: 0.11,
    tickGain: 0.016,
  },
  duel: {
    padFreqs: [130.81, 196.0],
    padWaveform: 'triangle',
    padFilterHz: 640,
    padGain: 0.018,
    pulseIntervalMs: 270,
    pulsePatternHz: [130.81, 130.81, 155.56, 146.83],
    pulseWaveform: 'triangle',
    pulseGain: 0.024,
    pulseDurationSec: 0.12,
    tickGain: 0.008,
  },
  boss_phase1: {
    padFreqs: [110.0, 164.81], // A2 + E3 driving tension bed
    padWaveform: 'sawtooth',
    padFilterHz: 460,
    padGain: 0.022,
    pulseIntervalMs: 235,
    pulsePatternHz: [110.0, 110.0, 130.81, 123.47, 110.0, 146.83, 130.81, 123.47],
    pulseWaveform: 'triangle',
    pulseGain: 0.038,
    pulseDurationSec: 0.12,
    tickGain: 0.014,
  },
  boss_phase2: {
    padFreqs: [116.54, 174.61], // Raised Bb2 + F3 urgent Phase 2 tension
    padWaveform: 'sawtooth',
    padFilterHz: 680,
    padGain: 0.028,
    pulseIntervalMs: 182, // Elevated urgent tempo (~165 BPM)
    pulsePatternHz: [116.54, 138.59, 174.61, 155.56, 116.54, 174.61, 207.65, 174.61],
    pulseWaveform: 'sawtooth',
    pulseGain: 0.038,
    pulseDurationSec: 0.1,
    tickGain: 0.022,
  },
};

/**
 * Lightweight, zero-asset procedural ambient bed + pulse sequencer.
 * Uses smooth gain crossfades so scene/combat transitions never pop or clip,
 * and cleans up cleanly when muted, silent, or running in Node/headless environments.
 */
export class DynamicSoundscapeController {
  private mood: SoundscapeMood = 'silent';
  private masterGain: GainNode | null = null;
  private padOscA: OscillatorNode | null = null;
  private padOscB: OscillatorNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private padGain: GainNode | null = null;
  private pulseTimer: ReturnType<typeof setInterval> | null = null;
  private pulseStep = 0;
  private isMuted = false;
  private weatherBed: WeatherAudioBed = 'none';
  private weatherSource: AudioBufferSourceNode | null = null;
  private weatherFilter: BiquadFilterNode | null = null;
  private weatherGain: GainNode | null = null;

  public getMood(): SoundscapeMood {
    return this.mood;
  }

  public getWeatherAmbience(): WeatherAudioBed {
    return this.weatherBed;
  }

  public setMuted(ctx: AudioContext | null, muted: boolean): void {
    this.isMuted = muted;
    if (muted) {
      this.stopPulse();
      if (ctx && this.masterGain) {
        const now = ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.04);
      }
      if (ctx && this.weatherGain) {
        const now = ctx.currentTime;
        this.weatherGain.gain.cancelScheduledValues(now);
        this.weatherGain.gain.setTargetAtTime(0.0001, now, 0.04);
      }
      return;
    }
    if (ctx && ctx.state === 'running' && this.mood !== 'silent') {
      this.applyMood(ctx, null, this.mood, true);
    }
  }

  public setWeatherAmbience(
    ctx: AudioContext | null,
    noiseBuffer: AudioBuffer | null,
    bed: WeatherAudioBed
  ): void {
    this.weatherBed = bed;

    if (
      this.isMuted ||
      this.mood === 'silent' ||
      bed === 'none' ||
      !ctx ||
      ctx.state !== 'running' ||
      !noiseBuffer
    ) {
      if (ctx && this.weatherGain) {
        const now = ctx.currentTime;
        this.weatherGain.gain.cancelScheduledValues(now);
        this.weatherGain.gain.setTargetAtTime(0.0001, now, 0.12);
      }
      return;
    }

    this.ensurePadGraph(ctx);
    if (!this.masterGain) return;

    const now = ctx.currentTime;
    if (!this.weatherSource || !this.weatherFilter || !this.weatherGain) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.Q.value = 0.8;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);

      this.weatherSource = src;
      this.weatherFilter = filter;
      this.weatherGain = gain;
    }

    const targetFreq = bed === 'rain' ? 1680 : bed === 'storm' ? 1180 : 540;
    const targetQ = bed === 'rain' ? 0.72 : bed === 'storm' ? 0.56 : 1.35;
    const targetGain = bed === 'rain' ? 0.022 : bed === 'storm' ? 0.032 : 0.026;

    this.weatherFilter.frequency.setTargetAtTime(targetFreq, now, 0.22);
    this.weatherFilter.Q.setTargetAtTime(targetQ, now, 0.22);
    this.weatherGain.gain.cancelScheduledValues(now);
    this.weatherGain.gain.setTargetAtTime(targetGain, now, 0.24);
  }

  public setMood(
    ctx: AudioContext | null,
    noiseBuffer: AudioBuffer | null,
    nextMood: SoundscapeMood
  ): void {
    const prevMood = this.mood;
    this.mood = nextMood;

    if (this.isMuted || nextMood === 'silent' || !ctx || ctx.state !== 'running') {
      this.stopPulse();
      if (ctx && this.masterGain) {
        const now = ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
      }
      return;
    }

    if (prevMood === nextMood && this.padOscA) {
      // Ensure master gain stays up if resumed from suspension
      const now = ctx.currentTime;
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(1.0, now, 0.14);
      }
      return;
    }

    this.applyMood(ctx, noiseBuffer, nextMood, prevMood !== nextMood);
    if (nextMood === 'boss_phase2' && prevMood === 'boss_phase1') {
      this.playPhase2TensionSting(ctx);
    }
  }

  private ensurePadGraph(ctx: AudioContext): void {
    if (this.masterGain && this.padOscA && this.padOscB && this.padFilter && this.padGain) {
      return;
    }
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.connect(ctx.destination);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(480, ctx.currentTime);
    filter.Q.value = 0.8;

    const pGain = ctx.createGain();
    pGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = 'sine';
    oscB.type = 'sine';
    oscA.frequency.setValueAtTime(130.81, ctx.currentTime);
    oscB.frequency.setValueAtTime(196.0, ctx.currentTime);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(pGain);
    pGain.connect(master);

    oscA.start();
    oscB.start();

    this.masterGain = master;
    this.padFilter = filter;
    this.padGain = pGain;
    this.padOscA = oscA;
    this.padOscB = oscB;
  }

  private applyMood(
    ctx: AudioContext,
    noiseBuffer: AudioBuffer | null,
    mood: Exclude<SoundscapeMood, 'silent'>,
    resetPulse: boolean
  ): void {
    const spec = SOUNDSCAPE_MOOD_SPECS[mood];
    this.ensurePadGraph(ctx);
    const now = ctx.currentTime;

    if (this.padOscA && this.padOscB && this.padFilter && this.padGain && this.masterGain) {
      this.padOscA.type = spec.padWaveform;
      this.padOscB.type = 'sine';
      this.padOscA.frequency.setTargetAtTime(spec.padFreqs[0], now, 0.18);
      this.padOscB.frequency.setTargetAtTime(spec.padFreqs[1], now, 0.18);
      this.padFilter.frequency.setTargetAtTime(spec.padFilterHz, now, 0.22);
      this.padGain.gain.cancelScheduledValues(now);
      this.padGain.gain.setTargetAtTime(spec.padGain, now, 0.22);
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(1.0, now, 0.18);
    }

    if (resetPulse || (spec.pulseIntervalMs > 0 && !this.pulseTimer)) {
      this.stopPulse();
      if (spec.pulseIntervalMs > 0 && spec.pulsePatternHz.length > 0) {
        this.pulseStep = 0;
        this.pulseTimer = setInterval(() => {
          if (this.isMuted || ctx.state !== 'running' || !this.masterGain) return;
          const activeSpec =
            this.mood !== 'silent' ? SOUNDSCAPE_MOOD_SPECS[this.mood] : null;
          if (!activeSpec || activeSpec.pulsePatternHz.length === 0) return;

          const t = ctx.currentTime;
          const freq = activeSpec.pulsePatternHz[this.pulseStep % activeSpec.pulsePatternHz.length];
          const isAccent = this.pulseStep % 4 === 0;
          this.pulseStep += 1;

          // Rhythmic bass pulse
          const osc = ctx.createOscillator();
          const lp = ctx.createBiquadFilter();
          const g = ctx.createGain();
          osc.type = activeSpec.pulseWaveform;
          osc.frequency.setValueAtTime(freq, t);
          osc.frequency.exponentialRampToValueAtTime(Math.max(45, freq * 0.92), t + activeSpec.pulseDurationSec);

          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(isAccent ? 980 : 640, t);

          const peakGain = activeSpec.pulseGain * (isAccent ? 1.15 : 0.82);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(peakGain, t + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, t + activeSpec.pulseDurationSec);

          osc.connect(lp).connect(g).connect(this.masterGain);
          osc.start(t);
          osc.stop(t + activeSpec.pulseDurationSec + 0.015);

          // Crisp soft hi-hat / tension tick on off-beats
          if (noiseBuffer && activeSpec.tickGain > 0 && this.pulseStep % 2 === 0) {
            const src = ctx.createBufferSource();
            src.buffer = noiseBuffer;
            const hp = ctx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.setValueAtTime(4800, t);
            const tg = ctx.createGain();
            tg.gain.setValueAtTime(activeSpec.tickGain, t);
            tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.028);
            src.connect(hp).connect(tg).connect(this.masterGain);
            src.start(t);
            src.stop(t + 0.032);
          }
        }, spec.pulseIntervalMs);
      }
    }
  }

  private playPhase2TensionSting(ctx: AudioContext): void {
    if (!this.masterGain || this.isMuted || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(233.08, now);
    osc.frequency.exponentialRampToValueAtTime(466.16, now + 0.28);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1400, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(lp).connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  private stopPulse(): void {
    if (this.pulseTimer !== null) {
      clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }
  }

  public dispose(): void {
    this.stopPulse();
    try {
      this.padOscA?.stop();
      this.padOscB?.stop();
      this.weatherSource?.stop();
    } catch {
      // Ignore already-stopped oscillators / sources
    }
    this.padOscA = null;
    this.padOscB = null;
    this.padFilter = null;
    this.padGain = null;
    this.weatherSource = null;
    this.weatherFilter = null;
    this.weatherGain = null;
    this.masterGain = null;
    this.mood = 'silent';
    this.weatherBed = 'none';
  }
}
