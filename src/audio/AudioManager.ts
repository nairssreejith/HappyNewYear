import { useSyncExternalStore } from 'react';

export type SoundtrackMood =
  | 'opening'
  | 'memory-trail'
  | 'fun-zone'
  | 'wishing-tree'
  | 'finale';

export interface SoundtrackMoodSpec {
  id: SoundtrackMood;
  label: string;
  tempoMs: number;
  melody: number[];
  padRoots: number[];
  bellVolume: number;
  bellDecay: number;
  bellWave: OscillatorType;
  overtoneMultiplier: number;
  overtoneVolume: number;
  padFilterHz: number;
  padVolume: number;
  padWave: OscillatorType;
  fullChord: boolean;
  ambienceLevel: number;
}

export const MOOD_SPECS: Record<SoundtrackMood, SoundtrackMoodSpec> = {
  opening: {
    id: 'opening',
    label: 'Mysterious & Magical',
    tempoMs: 1220,
    // Am / F / Dm / E crystalline twilight motif
    melody: [
      440.0, 523.25, 659.25, 493.88,
      349.23, 440.0, 523.25, 659.25,
      293.66, 349.23, 440.0, 523.25,
      329.63, 493.88, 659.25, 587.33,
    ],
    padRoots: [220.0, 174.61, 146.83, 164.81],
    bellVolume: 0.052,
    bellDecay: 2.9,
    bellWave: 'sine',
    overtoneMultiplier: 2.0,
    overtoneVolume: 0.018,
    padFilterHz: 460,
    padVolume: 0.032,
    padWave: 'sine',
    fullChord: false,
    ambienceLevel: 0.85,
  },
  'memory-trail': {
    id: 'memory-trail',
    label: 'Warm & Nostalgic',
    tempoMs: 1020,
    // C / Am / F / G nostalgic music-box progression
    melody: [
      523.25, 659.25, 783.99, 659.25,
      440.0, 523.25, 659.25, 587.33,
      349.23, 440.0, 523.25, 659.25,
      392.0, 493.88, 587.33, 783.99,
    ],
    padRoots: [261.63, 220.0, 174.61, 196.0],
    bellVolume: 0.058,
    bellDecay: 2.5,
    bellWave: 'sine',
    overtoneMultiplier: 2.0,
    overtoneVolume: 0.014,
    padFilterHz: 580,
    padVolume: 0.03,
    padWave: 'sine',
    fullChord: true,
    ambienceLevel: 0.72,
  },
  'fun-zone': {
    id: 'fun-zone',
    label: 'Playful & Cheerful',
    tempoMs: 560,
    // Bright G / Em / C / D bouncy pluck motif
    melody: [
      392.0, 493.88, 587.33, 783.99,
      659.25, 587.33, 493.88, 659.25,
      523.25, 659.25, 783.99, 659.25,
      587.33, 739.99, 880.0, 739.99,
    ],
    padRoots: [196.0, 164.81, 261.63, 293.66],
    bellVolume: 0.052,
    bellDecay: 1.05,
    bellWave: 'triangle',
    overtoneMultiplier: 2.0,
    overtoneVolume: 0.014,
    padFilterHz: 780,
    padVolume: 0.02,
    padWave: 'sine',
    fullChord: false,
    ambienceLevel: 0.42,
  },
  'wishing-tree': {
    id: 'wishing-tree',
    label: 'Soft & Emotional',
    tempoMs: 1320,
    // Tender F / Dm / Bb / C celesta progression
    melody: [
      523.25, 698.46, 880.0, 659.25,
      587.33, 698.46, 880.0, 783.99,
      466.16, 587.33, 698.46, 880.0,
      523.25, 659.25, 783.99, 698.46,
    ],
    padRoots: [174.61, 146.83, 233.08, 261.63],
    bellVolume: 0.048,
    bellDecay: 3.3,
    bellWave: 'sine',
    overtoneMultiplier: 1.5,
    overtoneVolume: 0.015,
    padFilterHz: 520,
    padVolume: 0.034,
    padWave: 'sine',
    fullChord: true,
    ambienceLevel: 0.55,
  },
  finale: {
    id: 'finale',
    label: 'Cinematic & Celebratory',
    tempoMs: 740,
    // Soaring C / G / Am / F triumphant arpeggios
    melody: [
      523.25, 659.25, 783.99, 1046.5,
      587.33, 783.99, 987.77, 1174.66,
      523.25, 659.25, 880.0, 1046.5,
      698.46, 880.0, 1046.5, 1318.5,
    ],
    padRoots: [261.63, 196.0, 220.0, 174.61],
    bellVolume: 0.072,
    bellDecay: 2.8,
    bellWave: 'sine',
    overtoneMultiplier: 1.5,
    overtoneVolume: 0.024,
    padFilterHz: 940,
    padVolume: 0.034,
    padWave: 'triangle',
    fullChord: true,
    ambienceLevel: 0.25,
  },
};

export interface AudioManagerSnapshot {
  unlocked: boolean;
  playing: boolean;
  muted: boolean;
  volume: number;
  mood: SoundtrackMood;
  moodLabel: string;
  ducked: boolean;
  lastCue: string | null;
}

type Listener = () => void;

/**
 * Centralized Web Audio Manager for "A Little Journey Into 2027".
 *
 * - Strictly initializes/unlocks only after explicit user interaction.
 * - Drives 5 smoothly evolving instrumental soundtrack moods (opening,
 *   memory-trail, fun-zone, wishing-tree, finale) with optional external MP3.
 * - Synthesizes living forest ambience (night breeze + distant crickets).
 * - Routes every scene sound effect through a dynamics-compressed SFX bus with
 *   per-cue cooldowns to avoid overlapping or duplicated playback.
 * - Smoothly fades on play/pause, mute/unmute, volume change, mood transition,
 *   and ducks softly during memory station photo reveals.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private breezeSource: AudioBufferSourceNode | null = null;
  private breezeFilter: BiquadFilterNode | null = null;
  private breezeLfo: OscillatorNode | null = null;
  private cricketTimer: number | null = null;
  private ambientTimer: number | null = null;
  private moodRestoreTimer: number | null = null;

  private trackAudio: HTMLAudioElement | null = null;
  private trackUrl: string | null = null;

  private unlocked = false;
  private playing = false;
  private muted = true;
  private volume = 0.5;
  private mood: SoundtrackMood = 'opening';
  private ducked = false;
  private noteStep = 0;
  private lastCue: string | null = null;
  private lastCueTimes = new Map<string, number>();

  private listeners = new Set<Listener>();
  private cachedSnapshot: AudioManagerSnapshot;

  constructor() {
    this.cachedSnapshot = this.buildSnapshot();
  }

  private buildSnapshot(): AudioManagerSnapshot {
    return {
      unlocked: this.unlocked,
      playing: this.playing,
      muted: this.muted,
      volume: this.volume,
      mood: this.mood,
      moodLabel: MOOD_SPECS[this.mood].label,
      ducked: this.ducked,
      lastCue: this.lastCue,
    };
  }

  private emit(): void {
    this.cachedSnapshot = this.buildSnapshot();
    this.listeners.forEach((l) => l());
  }

  public subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): AudioManagerSnapshot => this.cachedSnapshot;

  public configureTrack(url: string | null, volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.trackUrl === url) {
      this.applyGainTargets(0.12);
      return;
    }
    this.trackUrl = url;

    if (this.trackAudio) {
      this.trackAudio.pause();
      this.trackAudio = null;
    }

    if (url && typeof Audio !== 'undefined') {
      const audio = new Audio(url);
      audio.loop = true;
      audio.preload = 'none';
      audio.volume = this.muted || !this.playing ? 0 : this.getEffectiveMusicLevel();
      this.trackAudio = audio;
    }
    this.emit();
  }

  private ensureAudioGraph(): void {
    if (typeof window === 'undefined' || this.ctx) return;
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.008;
    compressor.release.value = 0.16;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;

    const musicGain = ctx.createGain();
    musicGain.gain.value = 0.0001;

    const ambienceGain = ctx.createGain();
    ambienceGain.gain.value = 0.0001;

    const sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.9;

    musicGain.connect(masterGain);
    ambienceGain.connect(masterGain);
    sfxGain.connect(masterGain);
    masterGain.connect(compressor);
    compressor.connect(ctx.destination);

    this.ctx = ctx;
    this.compressor = compressor;
    this.masterGain = masterGain;
    this.musicGain = musicGain;
    this.ambienceGain = ambienceGain;
    this.sfxGain = sfxGain;
  }

  private getEffectiveMusicLevel(): number {
    return this.ducked ? 0.56 : 1.0;
  }

  private applyGainTargets(timeConstant = 0.18): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.ambienceGain || !this.sfxGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const active = this.playing && !this.muted;
    const masterTarget = active ? Math.max(0.0001, this.volume) : 0.0001;
    const musicTarget = active ? this.getEffectiveMusicLevel() : 0.0001;
    const spec = MOOD_SPECS[this.mood];
    const ambTarget = active ? spec.ambienceLevel * (this.ducked ? 0.65 : 1.0) : 0.0001;

    this.masterGain.gain.setTargetAtTime(masterTarget, now, timeConstant);
    this.musicGain.gain.setTargetAtTime(musicTarget, now, timeConstant * 1.3);
    this.ambienceGain.gain.setTargetAtTime(ambTarget, now, timeConstant * 1.6);
    this.sfxGain.gain.setTargetAtTime(active ? 0.95 : 0.0001, now, 0.08);

    if (this.trackAudio) {
      this.trackAudio.volume = active ? Math.min(1, this.volume * this.getEffectiveMusicLevel()) : 0;
    }
  }

  public async unlock(): Promise<void> {
    this.ensureAudioGraph();
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume().catch(() => undefined);
    }
    this.unlocked = Boolean(this.ctx);
    this.emit();
  }

  public async play(): Promise<void> {
    await this.unlock();
    this.playing = true;
    this.muted = false;
    this.startForestAmbience();
    if (this.trackAudio) {
      this.trackAudio.play().catch(() => {
        this.startScoreLoop();
      });
    } else {
      this.startScoreLoop();
    }
    this.applyGainTargets(0.28);
    this.emit();
  }

  public pause(): void {
    this.playing = false;
    this.applyGainTargets(0.18);
    if (this.trackAudio) {
      this.trackAudio.pause();
    }
    this.stopScoreLoop();
    this.stopCricketLoop();
    this.emit();
  }

  public async togglePlayPause(): Promise<void> {
    if (this.playing && !this.muted) {
      this.pause();
    } else {
      await this.play();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (!muted && this.unlocked) {
      this.playing = true;
      this.startForestAmbience();
      if (this.trackAudio) {
        this.trackAudio.play().catch(() => {
          this.startScoreLoop();
        });
      } else {
        this.startScoreLoop();
      }
    } else if (muted) {
      if (this.trackAudio) {
        this.trackAudio.pause();
      }
      this.stopScoreLoop();
      this.stopCricketLoop();
    }
    this.applyGainTargets(0.15);
    this.emit();
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.applyGainTargets(0.08);
    this.emit();
  }

  public setStationDucking(ducked: boolean): void {
    if (this.ducked === ducked) return;
    this.ducked = ducked;
    this.applyGainTargets(0.26);
    this.emit();
  }

  /**
   * Smoothly evolves the instrumental soundtrack & ambience between story moods:
   * opening -> memory-trail -> fun-zone -> wishing-tree -> finale.
   */
  public setMood(nextMood: SoundtrackMood): void {
    if (this.mood === nextMood) return;
    this.mood = nextMood;

    // Gentle dip-and-swell fade so mood changes feel cinematic & seamless
    if (this.ctx && this.musicGain && this.playing && !this.muted) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(0.32, now, 0.25);

      if (this.moodRestoreTimer !== null) {
        window.clearTimeout(this.moodRestoreTimer);
      }
      this.moodRestoreTimer = window.setTimeout(() => {
        this.moodRestoreTimer = null;
        this.applyGainTargets(0.45);
      }, 420);
    } else {
      this.applyGainTargets(0.35);
    }

    // Restart phrase gently on measure boundary
    this.noteStep = Math.floor(this.noteStep / 4) * 4;
    if (this.playing && !this.muted && !this.trackAudio) {
      this.stopScoreLoop();
      this.startScoreLoop();
    }
    this.emit();
  }

  public setClimaxMode(enabled: boolean): void {
    this.setMood(enabled ? 'finale' : 'memory-trail');
  }

  public resetScore(): void {
    this.noteStep = 0;
    this.ducked = false;
    this.setMood('opening');
    if (this.trackAudio) {
      try {
        this.trackAudio.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata is ready
      }
    }
    this.applyGainTargets(0.22);
    this.emit();
  }

  public startAmbientMusic(): void {
    if (!this.unlocked) return;
    this.playing = true;
    this.startForestAmbience();
    if (this.trackAudio) {
      if (!this.muted) {
        this.trackAudio.play().catch(() => {
          this.startScoreLoop();
        });
      }
      return;
    }
    this.startScoreLoop();
    this.applyGainTargets(0.32);
  }

  private startScoreLoop(): void {
    if (this.ambientTimer !== null || !this.playing || this.muted) return;
    this.scheduleScoreStep();
  }

  private stopScoreLoop(): void {
    if (this.ambientTimer !== null) {
      window.clearTimeout(this.ambientTimer);
      this.ambientTimer = null;
    }
  }

  private scheduleScoreStep = (): void => {
    if (!this.playing || this.muted || !this.ctx || !this.musicGain) {
      this.ambientTimer = null;
      return;
    }
    if (this.ctx.state !== 'running') {
      this.ambientTimer = window.setTimeout(this.scheduleScoreStep, 500);
      return;
    }

    const spec = MOOD_SPECS[this.mood];
    const now = this.ctx.currentTime;
    const freq = spec.melody[this.noteStep % spec.melody.length];

    // Primary melodic bell/celesta/pluck voice
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = spec.bellWave;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(spec.bellVolume, now + (spec.id === 'fun-zone' ? 0.015 : 0.045));
    g.gain.exponentialRampToValueAtTime(0.0001, now + spec.bellDecay);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + spec.bellDecay + 0.08);

    // Shimmer harmonic overtone
    if (spec.id === 'finale' || spec.id === 'wishing-tree' || this.noteStep % 2 === 0) {
      const ov = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      ov.type = 'triangle';
      ov.frequency.setValueAtTime(freq * spec.overtoneMultiplier, now);
      og.gain.setValueAtTime(0.0001, now);
      og.gain.linearRampToValueAtTime(spec.overtoneVolume, now + 0.05);
      og.gain.exponentialRampToValueAtTime(0.0001, now + spec.bellDecay * 0.68);
      ov.connect(og);
      og.connect(this.musicGain);
      ov.start(now);
      ov.stop(now + spec.bellDecay * 0.72 + 0.05);
    }

    // Warm cinematic pad chord at the start of each 4-beat measure
    if (this.noteStep % 4 === 0) {
      const measureIdx = Math.floor(this.noteStep / 4) % spec.padRoots.length;
      const root = spec.padRoots[measureIdx];
      const minorMood = spec.id === 'opening';
      const chord = spec.fullChord
        ? [root, root * (minorMood ? 1.2 : 1.25), root * 1.5, root * 2]
        : [root, root * 1.5];
      const padLength = Math.max(2.6, (spec.tempoMs * 4) / 1000 + 1.1);

      chord.forEach((pFreq) => {
        if (!this.ctx || !this.musicGain) return;
        const pad = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const pg = this.ctx.createGain();
        pad.type = spec.padWave;
        pad.frequency.setValueAtTime(pFreq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(spec.padFilterHz, now);
        pg.gain.setValueAtTime(0.0001, now);
        pg.gain.linearRampToValueAtTime(spec.padVolume, now + 0.85);
        pg.gain.linearRampToValueAtTime(spec.padVolume * 0.7, now + padLength * 0.62);
        pg.gain.exponentialRampToValueAtTime(0.0001, now + padLength);
        pad.connect(filter);
        filter.connect(pg);
        pg.connect(this.musicGain);
        pad.start(now);
        pad.stop(now + padLength + 0.08);
      });
    }

    this.noteStep += 1;
    this.ambientTimer = window.setTimeout(this.scheduleScoreStep, spec.tempoMs);
  };

  /**
   * Generates a looping soft pink-noise night breeze through a slowly swaying
   * bandpass filter plus subtle distant twilight cricket shimmers.
   */
  private startForestAmbience(): void {
    if (!this.ctx || !this.ambienceGain) return;

    if (!this.breezeSource) {
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 3;
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);

      // Soft pink/brown noise approximation for natural rustling leaves
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.02) * 0.35;
      }

      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 0.7;

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 115;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const breezeGain = this.ctx.createGain();
      breezeGain.gain.value = 0.24;

      source.connect(filter);
      filter.connect(breezeGain);
      breezeGain.connect(this.ambienceGain);

      source.start();
      lfo.start();

      this.breezeSource = source;
      this.breezeFilter = filter;
      this.breezeLfo = lfo;
    }

    this.startCricketLoop();
  }

  private startCricketLoop(): void {
    if (this.cricketTimer !== null || !this.playing || this.muted) return;
    const chirp = () => {
      if (!this.playing || this.muted || !this.ctx || !this.ambienceGain) {
        this.cricketTimer = null;
        return;
      }
      if (this.ctx.state === 'running' && this.mood !== 'finale') {
        const now = this.ctx.currentTime;
        const baseFreq = 3850 + Math.random() * 480;
        for (let p = 0; p < 3; p += 1) {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(baseFreq, now + p * 0.065);
          g.gain.setValueAtTime(0.0001, now + p * 0.065);
          g.gain.linearRampToValueAtTime(0.0045, now + p * 0.065 + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, now + p * 0.065 + 0.05);
          osc.connect(g);
          g.connect(this.ambienceGain);
          osc.start(now + p * 0.065);
          osc.stop(now + p * 0.065 + 0.06);
        }
      }
      this.cricketTimer = window.setTimeout(chirp, 2600 + Math.random() * 3400);
    };
    this.cricketTimer = window.setTimeout(chirp, 1600);
  }

  private stopCricketLoop(): void {
    if (this.cricketTimer !== null) {
      window.clearTimeout(this.cricketTimer);
      this.cricketTimer = null;
    }
  }

  private canPlayCue(cueId: string, cooldownMs: number): boolean {
    const nowMs = performance.now();
    const last = this.lastCueTimes.get(cueId) ?? -Infinity;
    if (nowMs - last < cooldownMs) return false;
    this.lastCueTimes.set(cueId, nowMs);
    return true;
  }

  private playFilteredNoiseBurst(
    startTime: number,
    durationSec: number,
    freqHz: number,
    q: number,
    gainLevel: number,
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const len = Math.max(128, Math.floor(this.ctx.sampleRate * durationSec));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freqHz;
    filter.Q.value = q;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainLevel, startTime);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(startTime);
    src.stop(startTime + durationSec + 0.02);
  }

  /**
   * Plays scene-specific sound effects with built-in cooldown guards to prevent
   * duplicated or harsh overlapping playback.
   */
  public playCue(cueId: string): void {
    if (this.muted || !this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // 1. Character footsteps (soft cobblestone tap + tiny grit)
    if (cueId === 'footstep') {
      if (!this.canPlayCue('footstep', 165)) return;
      const jitter = 0.92 + Math.random() * 0.16;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(48 * jitter, now + 0.068);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.055, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.085);
      this.playFilteredNoiseBurst(now, 0.045, 780 * jitter, 1.4, 0.018);
      return;
    }

    // 2. Balloon pop (crisp pitch drop + airy pop transient + confetti sparkles)
    if (cueId === 'balloon-pop') {
      if (!this.canPlayCue('balloon-pop', 120)) return;
      const pop = this.ctx.createOscillator();
      const pg = this.ctx.createGain();
      pop.type = 'sine';
      pop.frequency.setValueAtTime(540, now);
      pop.frequency.exponentialRampToValueAtTime(88, now + 0.09);
      pg.gain.setValueAtTime(0.0001, now);
      pg.gain.exponentialRampToValueAtTime(0.28, now + 0.006);
      pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      pop.connect(pg);
      pg.connect(this.sfxGain);
      pop.start(now);
      pop.stop(now + 0.12);

      this.playFilteredNoiseBurst(now, 0.075, 1900, 1.1, 0.14);

      const sparkle = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      sparkle.type = 'triangle';
      sparkle.frequency.setValueAtTime(1180, now + 0.035);
      sparkle.frequency.exponentialRampToValueAtTime(1680, now + 0.15);
      sg.gain.setValueAtTime(0.0001, now + 0.035);
      sg.gain.exponentialRampToValueAtTime(0.055, now + 0.055);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      sparkle.connect(sg);
      sg.connect(this.sfxGain);
      sparkle.start(now + 0.035);
      sparkle.stop(now + 0.26);
      this.lastCue = cueId;
      return;
    }

    // 3. Gift opening (soft shake rattle -> glowing unboxing chord fanfare)
    if (cueId === 'gift-open') {
      if (!this.canPlayCue('gift-open', 350)) return;
      this.playFilteredNoiseBurst(now, 0.08, 1200, 2.2, 0.06);
      this.playFilteredNoiseBurst(now + 0.09, 0.07, 1500, 2.2, 0.075);

      [523.25, 659.25, 783.99, 987.77, 1318.5].forEach((freq, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const start = now + 0.14 + idx * 0.065;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx >= 3 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(0.075, start + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 1.4);
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(start);
        osc.stop(start + 1.45);
      });
      this.lastCue = cueId;
      return;
    }

    // 4. Countdown tick (5..4..3..2..1)
    if (cueId === 'countdown-tick') {
      if (!this.canPlayCue('countdown-tick', 300)) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(659.25, now);
      osc.frequency.exponentialRampToValueAtTime(523.25, now + 0.18);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.14, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.44);
      this.lastCue = cueId;
      return;
    }

    // 5. Fireworks boom + shimmering crackle tail
    if (cueId === 'firework-burst') {
      if (!this.canPlayCue('firework-burst', 190)) return;
      const boom = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(140 + Math.random() * 22, now);
      boom.frequency.exponentialRampToValueAtTime(38, now + 0.34);
      bg.gain.setValueAtTime(0.0001, now);
      bg.gain.exponentialRampToValueAtTime(0.22, now + 0.018);
      bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);
      boom.connect(bg);
      bg.connect(this.sfxGain);
      boom.start(now);
      boom.stop(now + 0.46);

      // Filtered noise burst crackle
      this.playFilteredNoiseBurst(now + 0.02, 0.38, 1650 + Math.random() * 900, 0.9, 0.09);
      this.playFilteredNoiseBurst(now + 0.12, 0.34, 3400 + Math.random() * 800, 1.8, 0.04);
      this.lastCue = cueId;
      return;
    }

    // 6. Magical photograph reveals, wishing tree chimes, star catch & celebratory finale chord
    if (!this.canPlayCue(cueId, 160)) return;

    const freqs =
      cueId === 'wish-ascend'
        ? [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66]
        : cueId === 'wish-gold'
          ? [523.25, 659.25, 783.99]
          : cueId === 'wish-blue'
            ? [440.0, 587.33, 659.25]
            : cueId === 'wish-pink'
              ? [493.88, 659.25, 783.99]
              : cueId === 'wish-purple'
                ? [392.0, 523.25, 783.99]
                : cueId === 'wish-white'
                  ? [587.33, 783.99, 1046.5]
                  : cueId === 'star-catch'
                    ? [880.0, 1174.66, 1567.98]
                    : cueId === 'chime-finale'
                      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
                      : cueId === 'chime-chest'
                        ? [392.0, 493.88, 587.33, 783.99]
                        : cueId === 'chime-sparkle'
                          ? [659.25, 880.0, 1174.66]
                          : cueId === 'chime-page'
                            ? [349.23, 440.0, 523.25]
                            : cueId === 'chime-bell'
                              ? [587.33, 880.0]
                              : cueId === 'chime-warm'
                                ? [440.0, 554.37, 659.25]
                                : [392.0, 523.25];

    const stepDelay =
      cueId === 'wish-ascend'
        ? 0.095
        : cueId === 'star-catch'
          ? 0.05
          : cueId === 'chime-finale'
            ? 0.075
            : 0.08;
    const waveType: OscillatorType = cueId === 'star-catch' ? 'triangle' : 'sine';
    const decay = cueId.startsWith('wish-') || cueId === 'chime-finale' ? 2.1 : 1.35;

    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const start = now + idx * stepDelay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = waveType;
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(0.072, start + 0.028);
      g.gain.exponentialRampToValueAtTime(0.0001, start + decay);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + decay + 0.08);
    });
    this.lastCue = cueId;
  }

  public dispose(): void {
    this.stopScoreLoop();
    this.stopCricketLoop();
    if (this.moodRestoreTimer !== null) {
      window.clearTimeout(this.moodRestoreTimer);
      this.moodRestoreTimer = null;
    }
    if (this.breezeSource) {
      try {
        this.breezeSource.stop();
      } catch {
        // Ignore already stopped source
      }
      this.breezeSource.disconnect();
      this.breezeSource = null;
    }
    if (this.breezeLfo) {
      try {
        this.breezeLfo.stop();
      } catch {
        // Ignore
      }
      this.breezeLfo.disconnect();
      this.breezeLfo = null;
    }
    this.breezeFilter?.disconnect();
    this.breezeFilter = null;

    if (this.trackAudio) {
      this.trackAudio.pause();
      this.trackAudio = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => undefined);
      this.ctx = null;
      this.compressor = null;
      this.masterGain = null;
      this.musicGain = null;
      this.ambienceGain = null;
      this.sfxGain = null;
    }
    this.listeners.clear();
  }
}

export const audioManager = new AudioManager();

export function useAudioState(): AudioManagerSnapshot {
  return useSyncExternalStore(
    audioManager.subscribe,
    audioManager.getSnapshot,
    audioManager.getSnapshot,
  );
}
