import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CombatAudioEngine } from './audio';
import {
  computeVoiceBlipNote,
  DynamicSoundscapeController,
  getVoiceBlipProfile,
  isAudibleVoiceChar,
  resolveCommsChannel,
  resolveSoundscapeMood,
  SOUNDSCAPE_MOOD_SPECS,
  VOICE_BLIP_PROFILES,
  VoiceBlipThrottle,
} from './soundscape';

interface RecordedFilter {
  type: BiquadFilterType;
  frequency: number;
  q: number;
}

interface MockAudioRecorder {
  oscillators: Array<{ type: OscillatorType; started: boolean; stopped: boolean; onended: (() => void) | null }>;
  filters: RecordedFilter[];
  bufferSources: number;
  gainTargets: number[];
}

function createMockAudioContext(): { ctx: AudioContext; recorder: MockAudioRecorder } {
  const recorder: MockAudioRecorder = {
    oscillators: [],
    filters: [],
    bufferSources: 0,
    gainTargets: [],
  };

  const makeParam = (onSet?: (val: number) => void) => ({
    value: 0,
    setValueAtTime(v: number) {
      this.value = v;
      onSet?.(v);
      return this;
    },
    linearRampToValueAtTime(v: number) {
      this.value = v;
      onSet?.(v);
      return this;
    },
    exponentialRampToValueAtTime(v: number) {
      this.value = v;
      onSet?.(v);
      return this;
    },
    setTargetAtTime(v: number) {
      this.value = v;
      onSet?.(v);
      return this;
    },
    cancelScheduledValues() {
      return this;
    },
  });

  const makeNode = () => ({
    connect<T>(dest: T): T {
      return dest;
    },
    disconnect() {},
  });

  const ctx = {
    state: 'running',
    currentTime: 1.0,
    sampleRate: 44100,
    destination: makeNode(),
    resume: () => Promise.resolve(),
    createOscillator() {
      const entry = {
        type: 'sine' as OscillatorType,
        started: false,
        stopped: false,
        onended: null as (() => void) | null,
      };
      recorder.oscillators.push(entry);
      return {
        ...makeNode(),
        get type() {
          return entry.type;
        },
        set type(v: OscillatorType) {
          entry.type = v;
        },
        frequency: makeParam(),
        get onended() {
          return entry.onended;
        },
        set onended(fn: (() => void) | null) {
          entry.onended = fn;
        },
        start() {
          entry.started = true;
        },
        stop() {
          entry.stopped = true;
        },
      };
    },
    createGain() {
      return {
        ...makeNode(),
        gain: makeParam((v) => recorder.gainTargets.push(v)),
      };
    },
    createBiquadFilter() {
      const rec: RecordedFilter = { type: 'lowpass', frequency: 0, q: 0 };
      recorder.filters.push(rec);
      return {
        ...makeNode(),
        get type() {
          return rec.type;
        },
        set type(v: BiquadFilterType) {
          rec.type = v;
        },
        frequency: makeParam((v) => {
          rec.frequency = v;
        }),
        Q: {
          get value() {
            return rec.q;
          },
          set value(v: number) {
            rec.q = v;
          },
        },
      };
    },
    createBuffer(channels: number, length: number) {
      const data = new Float32Array(length);
      return {
        numberOfChannels: channels,
        length,
        getChannelData: () => data,
      };
    },
    createBufferSource() {
      recorder.bufferSources += 1;
      return {
        ...makeNode(),
        buffer: null,
        start() {},
        stop() {},
      };
    },
  } as unknown as AudioContext;

  return { ctx, recorder };
}

describe('Character voice blip profiles & note synthesis', () => {
  it('defines distinct voice profiles for the core cast and recurring speakers', () => {
    const requiredCast = [
      'orange',
      'blue',
      'green',
      'red',
      'black',
      'white',
      'grey',
      'teal',
      'turquoise',
    ];
    for (const id of requiredCast) {
      assert.ok(VOICE_BLIP_PROFILES[id], `missing voice profile for ${id}`);
    }

    // Orange should be fastest/highest; Teal booming low square; Black/Grey low & measured
    assert.ok(VOICE_BLIP_PROFILES.orange.baseHz > VOICE_BLIP_PROFILES.blue.baseHz);
    assert.ok(VOICE_BLIP_PROFILES.blue.baseHz > VOICE_BLIP_PROFILES.green.baseHz);
    assert.ok(VOICE_BLIP_PROFILES.green.baseHz > VOICE_BLIP_PROFILES.black.baseHz);
    assert.equal(VOICE_BLIP_PROFILES.teal.waveform, 'square');
    assert.ok(VOICE_BLIP_PROFILES.teal.baseHz < 170);
    assert.equal(VOICE_BLIP_PROFILES.red.waveform, 'sawtooth');
    assert.ok(VOICE_BLIP_PROFILES.orange.minIntervalMs < VOICE_BLIP_PROFILES.black.minIntervalMs);
    assert.ok(VOICE_BLIP_PROFILES.white.durationSec < VOICE_BLIP_PROFILES.green.durationSec);

    // Unknown speakers get a deterministic non-empty fallback profile
    const f1 = getVoiceBlipProfile('mystery_clerk');
    const f2 = getVoiceBlipProfile('mystery_clerk');
    assert.deepEqual(f1, f2);
    assert.ok(f1.baseHz >= 260 && f1.baseHz <= 480);
  });

  it('filters out silent punctuation/spaces and adds expressive pitch lift for ? and !', () => {
    assert.equal(isAudibleVoiceChar(' '), false);
    assert.equal(isAudibleVoiceChar('.'), false);
    assert.equal(isAudibleVoiceChar(','), false);
    assert.equal(isAudibleVoiceChar('—'), false);
    assert.equal(isAudibleVoiceChar('a'), true);
    assert.equal(isAudibleVoiceChar('7'), true);
    assert.equal(isAudibleVoiceChar('?'), true);
    assert.equal(isAudibleVoiceChar('!'), true);

    assert.equal(
      computeVoiceBlipNote({ speakerId: 'orange', char: ' ', charIndex: 3 }),
      null
    );

    const qNote = computeVoiceBlipNote({
      speakerId: 'blue',
      char: '?',
      charIndex: 10,
    });
    assert.ok(qNote);
    assert.ok(qNote.frequencyEndHz > qNote.frequencyStartHz * 1.15);
  });

  it('resolves local, radio, and intercom channels accurately', () => {
    assert.equal(resolveCommsChannel('local', false), 'local');
    assert.equal(resolveCommsChannel('radio', false), 'radio');
    assert.equal(resolveCommsChannel('intercom', false), 'intercom');
    assert.equal(resolveCommsChannel(undefined, true), 'intercom');

    const radioNote = computeVoiceBlipNote({
      speakerId: 'turquoise',
      char: 'H',
      charIndex: 0,
      delivery: 'radio',
    });
    assert.ok(radioNote);
    assert.equal(radioNote.commsChannel, 'radio');
  });

  it('throttles rapid character reveals so fast skips never stack oscillators', () => {
    const throttle = new VoiceBlipThrottle();
    assert.equal(throttle.canPlay(100, 45), true);
    assert.equal(throttle.canPlay(110, 45), false);
    assert.equal(throttle.canPlay(144, 45), false);
    assert.equal(throttle.canPlay(145, 45), true);
    throttle.reset();
    assert.equal(throttle.canPlay(146, 45), true);
  });
});

describe('Dynamic soundscape mood resolution', () => {
  it('resolves silent when muted, paused, or on title/select/gameover screens', () => {
    assert.equal(resolveSoundscapeMood({ screen: 'title' }), 'silent');
    assert.equal(resolveSoundscapeMood({ screen: 'select' }), 'silent');
    assert.equal(resolveSoundscapeMood({ screen: 'gameover' }), 'silent');
    assert.equal(resolveSoundscapeMood({ screen: 'explore', muted: true }), 'silent');
    assert.equal(resolveSoundscapeMood({ screen: 'playing', paused: true }), 'silent');
  });

  it('switches cleanly between indoor, outdoor, story scene, chase, duel, and Boss Phase 1/2 moods', () => {
    assert.equal(
      resolveSoundscapeMood({ screen: 'explore', isOutdoorArea: false }),
      'exploration_indoor'
    );
    assert.equal(
      resolveSoundscapeMood({ screen: 'explore', isOutdoorArea: true }),
      'exploration_outdoor'
    );
    assert.equal(
      resolveSoundscapeMood({ screen: 'explore', inStoryScene: true, isOutdoorArea: true }),
      'story_scene'
    );
    assert.equal(
      resolveSoundscapeMood({ screen: 'explore', inChase: true, isOutdoorArea: true }),
      'chase'
    );
    assert.equal(
      resolveSoundscapeMood({ screen: 'playing', inCutscene: true, isBossMatch: true }),
      'story_scene'
    );
    assert.equal(resolveSoundscapeMood({ screen: 'playing' }), 'duel');
    assert.equal(
      resolveSoundscapeMood({ screen: 'playing', isBossMatch: true, bossPhase2Active: false }),
      'boss_phase1'
    );
    assert.equal(
      resolveSoundscapeMood({ screen: 'playing', isBossMatch: true, bossPhase2Active: true }),
      'boss_phase2'
    );

    // Phase 2 tension should be faster than Phase 1
    assert.ok(
      SOUNDSCAPE_MOOD_SPECS.boss_phase2.pulseIntervalMs <
        SOUNDSCAPE_MOOD_SPECS.boss_phase1.pulseIntervalMs
    );
  });
});

describe('CombatAudioEngine Node safety & radio/intercom Web Audio routing', () => {
  it('never throws in headless/Node environments without window or AudioContext', () => {
    const engine = new CombatAudioEngine();
    assert.doesNotThrow(() => {
      engine.unlock();
      engine.setSoundscapeMood('chase');
      engine.playVoiceBlip({ speakerId: 'orange', char: 'H', charIndex: 0, nowMs: 100 });
      engine.playCommsStaticBurst('radio');
      engine.playUiClick(1.0);
      engine.setMuted(true);
      engine.setMuted(false);
      engine.stopSoundscape();
    });
  });

  it('applies highpass + bandpass radio filter chain on remote beats and respects mute + concurrency cap', () => {
    const engine = new CombatAudioEngine();
    const { ctx, recorder } = createMockAudioContext();
    // Inject mock AudioContext and noiseBuffer without relying on browser globals
    const internals = engine as unknown as {
      ctx: AudioContext | null;
      noiseBuffer: AudioBuffer | null;
    };
    internals.ctx = ctx;
    internals.noiseBuffer = ctx.createBuffer(1, 22050, 44100);

    const playedRadio = engine.playVoiceBlip({
      speakerId: 'turquoise',
      char: 'A',
      charIndex: 0,
      delivery: 'radio',
      nowMs: 1000,
    });
    assert.equal(playedRadio, true);
    assert.equal(recorder.oscillators.length, 1);
    assert.ok(
      recorder.filters.some((f) => f.type === 'highpass' && f.frequency >= 600),
      'expected highpass radio filter'
    );
    assert.ok(
      recorder.filters.some((f) => f.type === 'bandpass' && f.frequency >= 1500),
      'expected bandpass radio filter'
    );

    // Static crackle + squelch burst on radio start
    const playedBurst = engine.playCommsStaticBurst('radio');
    assert.equal(playedBurst, true);
    assert.ok(recorder.bufferSources >= 1);

    // Concurrency cap: firing 4 spaced blips without ending earlier oscillators caps at 3
    assert.equal(
      engine.playVoiceBlip({ speakerId: 'orange', char: 'B', charIndex: 1, nowMs: 1200 }),
      true
    );
    assert.equal(
      engine.playVoiceBlip({ speakerId: 'orange', char: 'C', charIndex: 2, nowMs: 1400 }),
      true
    );
    assert.equal(
      engine.playVoiceBlip({ speakerId: 'orange', char: 'D', charIndex: 3, nowMs: 1600 }),
      false
    );

    // Ending one oscillator frees a slot
    recorder.oscillators[0].onended?.();
    assert.equal(
      engine.playVoiceBlip({ speakerId: 'orange', char: 'E', charIndex: 4, nowMs: 1800 }),
      true
    );

    // Muting blocks voice blips and static bursts immediately
    engine.setMuted(true);
    assert.equal(
      engine.playVoiceBlip({ speakerId: 'blue', char: 'F', charIndex: 5, nowMs: 2200 }),
      false
    );
    assert.equal(engine.playCommsStaticBurst('intercom'), false);

    // Dynamic soundscape controller handles Boss Phase 1 -> Phase 2 -> dispose cleanly
    const sc = new DynamicSoundscapeController();
    sc.setMood(ctx, internals.noiseBuffer, 'boss_phase1');
    assert.equal(sc.getMood(), 'boss_phase1');
    const oscBeforePhase2 = recorder.oscillators.length;
    sc.setMood(ctx, internals.noiseBuffer, 'boss_phase2');
    assert.equal(sc.getMood(), 'boss_phase2');
    assert.ok(
      recorder.oscillators.length > oscBeforePhase2,
      'expected Phase 2 transition tension sting oscillator'
    );
    sc.setMuted(ctx, true);
    sc.dispose();
    assert.equal(sc.getMood(), 'silent');
  });
});
