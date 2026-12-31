import { SoundEvent, WeatherAudioBed } from './types';
import {
  computeVoiceBlipNote,
  DynamicSoundscapeController,
  getVoiceBlipProfile,
  SoundscapeMood,
  VoiceBlipThrottle,
  VoiceBlipTriggerOptions,
} from './soundscape';

const MAX_ACTIVE_VOICE_BLIPS = 3;

export class CombatAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private _muted = false;
  private voiceThrottle = new VoiceBlipThrottle();
  private activeVoiceBlips = 0;
  private soundscape = new DynamicSoundscapeController();
  private pendingMood: SoundscapeMood = 'silent';
  private pendingWeatherBed: WeatherAudioBed = 'none';

  public get muted(): boolean {
    return this._muted;
  }

  public set muted(val: boolean) {
    this.setMuted(val);
  }

  public setMuted(muted: boolean): void {
    this._muted = Boolean(muted);
    this.voiceThrottle.reset();
    this.soundscape.setMuted(this.ctx, this._muted);
    if (!this._muted && this.ctx && this.ctx.state === 'running') {
      this.soundscape.setMood(this.ctx, this.noiseBuffer, this.pendingMood);
      this.soundscape.setWeatherAmbience(this.ctx, this.noiseBuffer, this.pendingWeatherBed);
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx
          .resume()
          .then(() => {
            if (!this._muted && this.ctx && this.ctx.state === 'running') {
              this.soundscape.setMood(this.ctx, this.noiseBuffer, this.pendingMood);
              this.soundscape.setWeatherAmbience(this.ctx, this.noiseBuffer, this.pendingWeatherBed);
            }
          })
          .catch(() => {});
      } else if (!this._muted && this.ctx.state === 'running') {
        this.soundscape.setMood(this.ctx, this.noiseBuffer, this.pendingMood);
        this.soundscape.setWeatherAmbience(this.ctx, this.noiseBuffer, this.pendingWeatherBed);
      }
    } catch {
      // Safe no-op in restricted / headless browsers without Web Audio support
    }
  }

  public setSoundscapeMood(mood: SoundscapeMood): void {
    this.pendingMood = mood;
    if (this._muted || mood === 'silent') {
      this.soundscape.setMood(this.ctx, this.noiseBuffer, 'silent');
      this.soundscape.setWeatherAmbience(this.ctx, this.noiseBuffer, 'none');
      return;
    }
    if (!this.ctx || this.ctx.state !== 'running') return;
    this.soundscape.setMood(this.ctx, this.noiseBuffer, mood);
    this.soundscape.setWeatherAmbience(this.ctx, this.noiseBuffer, this.pendingWeatherBed);
  }

  public getSoundscapeMood(): SoundscapeMood {
    return this.soundscape.getMood();
  }

  public setWeatherAmbience(bed: WeatherAudioBed): void {
    this.pendingWeatherBed = bed;
    if (this._muted || this.pendingMood === 'silent' || bed === 'none') {
      this.soundscape.setWeatherAmbience(this.ctx, this.noiseBuffer, 'none');
      return;
    }
    if (!this.ctx || this.ctx.state !== 'running') return;
    this.soundscape.setWeatherAmbience(this.ctx, this.noiseBuffer, bed);
  }

  public getWeatherAmbience(): WeatherAudioBed {
    return this.soundscape.getWeatherAmbience();
  }

  public stopSoundscape(): void {
    this.pendingMood = 'silent';
    this.pendingWeatherBed = 'none';
    this.soundscape.dispose();
  }

  public resetVoiceBlipThrottle(): void {
    this.voiceThrottle.reset();
  }

  /**
   * Procedural character voice blip synced to dialogue typewriter reveal.
   * Throttled by character cadence and capped for concurrency so fast reveals / skips never clip.
   */
  public playVoiceBlip(opts: VoiceBlipTriggerOptions): boolean {
    if (this._muted || !this.ctx || this.ctx.state !== 'running') return false;
    if (this.activeVoiceBlips >= MAX_ACTIVE_VOICE_BLIPS) return false;

    const note = computeVoiceBlipNote(opts);
    if (!note) return false;

    const profile = getVoiceBlipProfile(opts.speakerId);
    const nowMs = opts.nowMs ?? (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (!this.voiceThrottle.canPlay(nowMs, profile.minIntervalMs)) {
      return false;
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = note.waveform;
    osc.frequency.setValueAtTime(note.frequencyStartHz, now);
    osc.frequency.exponentialRampToValueAtTime(note.frequencyEndHz, now + note.durationSec);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(note.gain, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + note.durationSec);

    let tail: AudioNode = osc;
    if (note.commsChannel !== 'local') {
      // Bandpass + highpass radio/intercom filter chain
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(note.commsChannel === 'radio' ? 680 : 540, now);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(note.commsChannel === 'radio' ? 1680 : 1420, now);
      bp.Q.value = note.commsChannel === 'radio' ? 2.8 : 2.1;

      tail.connect(hp);
      hp.connect(bp);
      tail = bp;
    } else if (note.lowpassHz) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(note.lowpassHz, now);
      tail.connect(lp);
      tail = lp;
    }

    tail.connect(gain);
    gain.connect(ctx.destination);

    this.activeVoiceBlips += 1;
    osc.onended = () => {
      this.activeVoiceBlips = Math.max(0, this.activeVoiceBlips - 1);
    };

    osc.start(now);
    osc.stop(now + note.durationSec + 0.008);
    return true;
  }

  /**
   * Subtle radio/intercom static crackle + brief squelch cue at the start of remote comms beats.
   */
  public playCommsStaticBurst(channel: 'radio' | 'intercom'): boolean {
    if (this._muted || !this.ctx || this.ctx.state !== 'running' || !this.noiseBuffer) {
      return false;
    }
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = channel === 'radio' ? 0.062 : 0.048;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(channel === 'radio' ? 2250 : 1750, now);
    bp.Q.value = channel === 'radio' ? 3.2 : 2.2;

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.linearRampToValueAtTime(channel === 'radio' ? 0.055 : 0.042, now + 0.008);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp).connect(ng).connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.01);

    // Subtle crisp squelch chirp
    const chirp = ctx.createOscillator();
    const cg = ctx.createGain();
    chirp.type = 'sine';
    const startHz = channel === 'radio' ? 1860 : 1340;
    const endHz = channel === 'radio' ? 2280 : 1620;
    chirp.frequency.setValueAtTime(startHz, now);
    chirp.frequency.exponentialRampToValueAtTime(endHz, now + 0.032);
    cg.gain.setValueAtTime(0.0001, now);
    cg.gain.linearRampToValueAtTime(0.026, now + 0.005);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

    chirp.connect(cg).connect(ctx.destination);
    chirp.start(now);
    chirp.stop(now + 0.04);
    return true;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.5));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public playQueue(events: SoundEvent[]): void {
    if (events.length === 0) return;
    if (this._muted || !this.ctx || this.ctx.state !== 'running') {
      events.length = 0;
      return;
    }
    for (const ev of events) {
      this.play(ev);
    }
    events.length = 0;
  }

  public playUiClick(pitch = 1.0): void {
    this.unlock();
    if (this._muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(780 * pitch, now + 0.045);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  private play(ev: SoundEvent): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitch = ev.pitch ?? 1.0;
    const vol = (ev.volume ?? 1.0) * 0.24;

    switch (ev.type) {
      case 'whoosh_light':
        this.playNoiseSweep(now, 1400 * pitch, 420 * pitch, 0.08, vol * 0.45, 'bandpass');
        break;

      case 'whoosh_heavy':
        this.playNoiseSweep(now, 880 * pitch, 180 * pitch, 0.16, vol * 0.75, 'bandpass');
        this.playTone(now, 'triangle', 190 * pitch, 85 * pitch, 0.12, vol * 0.45);
        break;

      case 'hit_light':
        this.playTone(now, 'triangle', 260 * pitch, 72 * pitch, 0.09, vol * 0.9);
        this.playNoiseSweep(now, 2400 * pitch, 650, 0.065, vol * 0.7, 'highpass');
        break;

      case 'hit_heavy':
        this.playTone(now, 'sawtooth', 175 * pitch, 42 * pitch, 0.17, vol * 1.1);
        this.playTone(now, 'sine', 110 * pitch, 34, 0.2, vol * 1.2);
        this.playNoiseSweep(now, 1800 * pitch, 240, 0.13, vol * 0.95, 'lowpass');
        break;

      case 'block':
        this.playTone(now, 'square', 440 * pitch, 290 * pitch, 0.08, vol * 0.55);
        this.playNoiseSweep(now, 1200, 400, 0.05, vol * 0.4, 'bandpass');
        break;

      case 'parry':
        // Crisp metallic Hollow Knight / Third Strike parry chime!
        this.playTone(now, 'sine', 1046 * pitch, 1568 * pitch, 0.28, vol * 0.85);
        this.playTone(now, 'triangle', 2093 * pitch, 1980 * pitch, 0.32, vol * 0.55);
        this.playTone(now, 'sine', 523 * pitch, 523 * pitch, 0.18, vol * 0.45);
        this.playNoiseSweep(now, 4200, 1800, 0.05, vol * 0.5, 'highpass');
        break;

      case 'pogo':
        // Tactile nail-bounce springy ting!
        this.playTone(now, 'triangle', 580 * pitch, 1180 * pitch, 0.11, vol * 0.75);
        this.playTone(now, 'sine', 1160 * pitch, 1480 * pitch, 0.14, vol * 0.45);
        break;

      case 'jump':
        this.playTone(now, 'sine', 210 * pitch, 440 * pitch, 0.09, vol * 0.42);
        break;

      case 'dash':
        this.playNoiseSweep(now, 1900 * pitch, 340, 0.12, vol * 0.65, 'bandpass');
        this.playTone(now, 'sine', 340 * pitch, 140, 0.1, vol * 0.35);
        break;

      case 'land':
        this.playTone(now, 'sine', 120 * pitch, 48, 0.06, vol * 0.45);
        break;

      case 'projectile':
        this.playTone(now, 'sawtooth', 420 * pitch, 210 * pitch, 0.16, vol * 0.55);
        this.playNoiseSweep(now, 1400, 500, 0.1, vol * 0.4, 'bandpass');
        break;

      case 'snare':
        this.playTone(now, 'square', 220, 110, 0.22, vol * 0.7);
        this.playTone(now, 'triangle', 660, 330, 0.24, vol * 0.5);
        break;

      case 'teleport':
        this.playTone(now, 'sine', 920 * pitch, 240 * pitch, 0.11, vol * 0.55);
        this.playNoiseSweep(now, 3000, 900, 0.08, vol * 0.5, 'highpass');
        break;

      case 'focus_tick':
        this.playTone(now, 'sine', 420 * pitch, 480 * pitch, 0.1, vol * 0.3);
        break;

      case 'focus_heal':
        this.playTone(now, 'sine', 523.25, 783.99, 0.32, vol * 0.7);
        this.playTone(now + 0.04, 'triangle', 659.25, 1046.5, 0.34, vol * 0.55);
        break;

      case 'angry_install':
        this.playTone(now, 'sawtooth', 130, 62, 0.42, vol * 1.0);
        this.playTone(now, 'square', 260, 185, 0.35, vol * 0.65);
        this.playNoiseSweep(now, 950, 140, 0.35, vol * 0.9, 'lowpass');
        break;

      case 'ex_activate':
        // Crisp anime-fighter EX activation flash chime + sub drop!
        this.playTone(now, 'sine', 660 * pitch, 1320 * pitch, 0.22, vol * 0.8);
        this.playTone(now + 0.03, 'triangle', 990 * pitch, 1760 * pitch, 0.24, vol * 0.6);
        this.playTone(now, 'sine', 160, 58, 0.25, vol * 0.95);
        this.playNoiseSweep(now, 3200, 640, 0.14, vol * 0.55, 'bandpass');
        break;

      case 'stage_rumble':
        // Deep floor-impact bass thud + subtle wood/tile debris rattle
        this.playTone(now, 'sine', 96 * pitch, 34, 0.28, vol * 1.15);
        this.playTone(now, 'triangle', 142 * pitch, 52, 0.18, vol * 0.65);
        this.playNoiseSweep(now, 620, 110, 0.24, vol * 0.85, 'lowpass');
        break;

      case 'wall_bounce':
        // Heavy wall-slam crunch + springy impact thump
        this.playTone(now, 'sawtooth', 160 * pitch, 48, 0.19, vol * 0.95);
        this.playTone(now + 0.02, 'sine', 118 * pitch, 38, 0.24, vol * 1.1);
        this.playNoiseSweep(now, 2100, 180, 0.17, vol * 0.9, 'bandpass');
        break;

      case 'counter_hit':
        // Razor-sharp counter/punish metallic ping!
        this.playTone(now, 'triangle', 1320 * pitch, 880 * pitch, 0.14, vol * 0.72);
        this.playTone(now, 'sine', 1760 * pitch, 2200 * pitch, 0.16, vol * 0.45);
        break;

      case 'ko_finish':
        // Dramatic cinematic KO bass drop + resonant comic impact gong!
        this.playTone(now, 'sine', 175, 30, 0.68, vol * 1.45);
        this.playTone(now, 'sawtooth', 260, 44, 0.52, vol * 0.95);
        this.playTone(now + 0.04, 'triangle', 520, 260, 0.36, vol * 0.55);
        this.playNoiseSweep(now, 2600, 110, 0.48, vol * 1.15, 'lowpass');
        break;

      case 'round_start':
        this.playTone(now, 'triangle', 330, 440, 0.14, vol * 0.6);
        this.playTone(now + 0.13, 'triangle', 440, 660, 0.22, vol * 0.75);
        this.playTone(now + 0.13, 'sine', 880, 880, 0.16, vol * 0.35);
        break;

      case 'taunt':
        // Cheeky two-note COLOURS cartoon taunt flourish!
        this.playTone(now, 'triangle', 520 * pitch, 680 * pitch, 0.08, vol * 0.62);
        this.playTone(now + 0.075, 'sine', 780 * pitch, 980 * pitch, 0.14, vol * 0.58);
        break;

      case 'reflex_start':
        // Smooth time-dilation Colour-Rush slow-mo downward shimmer!
        this.playTone(now, 'sine', 740 * pitch, 240 * pitch, 0.24, vol * 0.7);
        this.playTone(now + 0.02, 'triangle', 1120 * pitch, 360 * pitch, 0.22, vol * 0.45);
        this.playNoiseSweep(now, 2200, 320, 0.18, vol * 0.4, 'bandpass');
        break;

      case 'ink_burst':
        // Explosive anti-combo Emergency Ink Burst shockwave!
        this.playTone(now, 'sawtooth', 165 * pitch, 48, 0.34, vol * 1.15);
        this.playTone(now, 'sine', 420 * pitch, 980 * pitch, 0.2, vol * 0.85);
        this.playNoiseSweep(now, 3200, 180, 0.28, vol * 1.1, 'bandpass');
        break;

      case 'prop_throw':
        // Snappy cartoon wind-up & chuck whoosh!
        this.playNoiseSweep(now, 950 * pitch, 2100 * pitch, 0.1, vol * 0.65, 'bandpass');
        this.playTone(now, 'triangle', 310 * pitch, 560 * pitch, 0.09, vol * 0.55);
        break;

      case 'prop_break':
        // Crunchy wood/brick/book smash impact!
        this.playTone(now, 'square', 220 * pitch, 64, 0.13, vol * 0.85);
        this.playNoiseSweep(now, 2600, 260, 0.15, vol * 0.95, 'lowpass');
        break;
    }
  }

  private playTone(
    startTime: number,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    volume: number
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, startFreq), startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    gain.gain.setValueAtTime(Math.max(0.001, volume), startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  private playNoiseSweep(
    startTime: number,
    startFreq: number,
    endFreq: number,
    duration: number,
    volume: number,
    filterType: BiquadFilterType
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(startFreq, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.001, volume), startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(startTime);
    src.stop(startTime + duration + 0.01);
  }
}
