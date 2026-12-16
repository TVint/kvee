/**
 * KVEE Generative Soft Jazz & Minimal UI Audio Engine (Web Audio API).
 * Zero external audio files — warm lounge electric piano, soft upright bass,
 * subtle brushed ride swing, and crisp minimal click sounds on section interactions.
 */

interface JazzBar {
  /** Chord notes in MIDI numbers */
  chord: number[];
  /** Walking bass line (4 quarter-note beats) in MIDI numbers */
  bass: [number, number, number, number];
}

// Warm 8-bar midnight lounge jazz progression (ii-V-I in C / Am)
const JAZZ_PROGRESSION: JazzBar[] = [
  // Dm9: D3, F3, A3, C4, E4
  { chord: [53, 57, 60, 64], bass: [38, 41, 45, 43] },
  // G13: F3, A3, B3, E4
  { chord: [53, 57, 59, 64], bass: [43, 47, 50, 48] },
  // Cmaj9: E3, G3, B3, D4
  { chord: [52, 55, 59, 62], bass: [36, 40, 43, 45] },
  // A7b13: G3, Bb3, C#4, F4
  { chord: [55, 58, 61, 65], bass: [45, 43, 41, 40] },
  // Dm9
  { chord: [53, 57, 60, 64], bass: [38, 45, 43, 41] },
  // G9sus4 -> G9
  { chord: [53, 55, 59, 62], bass: [43, 41, 40, 38] },
  // Em9: G3, B3, D4, F#4
  { chord: [55, 59, 62, 66], bass: [40, 43, 47, 45] },
  // A7alt: G3, C4, C#4, F4
  { chord: [55, 58, 61, 64], bass: [45, 40, 41, 39] },
];

const BPM = 76;
const BEAT_SEC = 60 / BPM; // ~0.789s per quarter note
const BAR_SEC = BEAT_SEC * 4;

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class KveeAudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isPlaying = false;
  private isMutedByUser = false;
  private barIndex = 0;
  private nextBarTime = 0;
  private schedulerId: number | null = null;
  private listeners = new Set<(playing: boolean) => void>();

  public subscribe(fn: (playing: boolean) => void): () => void {
    this.listeners.add(fn);
    fn(this.isPlaying);
    return () => this.listeners.delete(fn);
  }

  private notify() {
    this.listeners.forEach((fn) => fn(this.isPlaying));
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(ctx.destination);

      const music = ctx.createGain();
      music.gain.value = 0.0001;
      music.connect(master);

      // Warm subtle room echo for the electric piano
      const delay = ctx.createDelay(0.6);
      delay.delayTime.value = 0.29;
      const delayFb = ctx.createGain();
      delayFb.gain.value = 0.24;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1400;
      const delayWet = ctx.createGain();
      delayWet.gain.value = 0.22;

      delay.connect(delayFilter);
      delayFilter.connect(delayFb);
      delayFb.connect(delay);
      delayFilter.connect(delayWet);
      delayWet.connect(music);

      const sfx = ctx.createGain();
      sfx.gain.value = 0.55;
      sfx.connect(master);

      // Pre-generate short white-noise buffer for soft brushed ride cymbals
      const bufferSize = Math.floor(ctx.sampleRate * 0.25);
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      this.ctx = ctx;
      this.musicGain = music;
      this.sfxGain = sfx;
      this.delayNode = delay;
      this.noiseBuffer = noiseBuf;
    }
    return this.ctx;
  }

  /**
   * Starts the soft jazz background music if the user has not explicitly muted it.
   * Safe to call on the first user gesture (click/tap).
   */
  public startOnFirstGesture() {
    if (this.isMutedByUser || this.isPlaying) return;
    this.startMusic();
  }

  public startMusic() {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    this.isMutedByUser = false;
    if (this.isPlaying) return;

    this.isPlaying = true;
    const now = ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(Math.max(0.0001, this.musicGain.gain.value), now);
    this.musicGain.gain.linearRampToValueAtTime(0.32, now + 1.2);

    this.nextBarTime = now + 0.08;
    this.scheduleLoop();
    this.notify();
  }

  public stopMusic(byUser = true) {
    if (byUser) {
      this.isMutedByUser = true;
    }
    if (!this.isPlaying) return;
    this.isPlaying = false;

    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }

    if (this.ctx && this.musicGain) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
      this.musicGain.gain.linearRampToValueAtTime(0.0001, now + 0.4);
    }
    this.notify();
  }

  public toggleMusic(): boolean {
    if (this.isPlaying) {
      this.stopMusic(true);
      return false;
    }
    this.startMusic();
    return true;
  }

  public getPlaying(): boolean {
    return this.isPlaying;
  }

  private scheduleLoop() {
    const tick = () => {
      if (!this.isPlaying || !this.ctx) return;
      while (this.nextBarTime < this.ctx.currentTime + 0.6) {
        const bar = JAZZ_PROGRESSION[this.barIndex % JAZZ_PROGRESSION.length];
        this.scheduleBar(bar, this.nextBarTime);
        this.nextBarTime += BAR_SEC;
        this.barIndex += 1;
      }
    };

    tick();
    this.schedulerId = window.setInterval(tick, 220);
  }

  private scheduleBar(bar: JazzBar, startTime: number) {
    // Soft Rhodes chord on beat 1 and gentle syncopated comp on beat 2.66 (swing)
    this.playRhodesChord(bar.chord, startTime, BEAT_SEC * 2.4, 0.14);
    this.playRhodesChord(bar.chord, startTime + BEAT_SEC * 2.66, BEAT_SEC * 1.4, 0.09);

    // Soft walking upright bass on beats 1, 2, 3, 4
    bar.bass.forEach((midi, beatIdx) => {
      this.playUprightBass(midi, startTime + beatIdx * BEAT_SEC, BEAT_SEC * 0.88, 0.24);
    });

    // Subtle brushed ride swing pattern (1, 2, 2.66, 3, 4, 4.66)
    const brushHits: [number, number][] = [
      [0, 0.032],
      [1, 0.024],
      [1.66, 0.018],
      [2, 0.03],
      [3, 0.024],
      [3.66, 0.018],
    ];
    for (const [beatOffset, vol] of brushHits) {
      this.playBrushHit(startTime + beatOffset * BEAT_SEC, vol);
    }
  }

  private playRhodesChord(notes: number[], time: number, duration: number, peakGain: number) {
    if (!this.ctx || !this.musicGain || !this.delayNode) return;

    const perVoice = peakGain / Math.max(notes.length, 1);
    notes.forEach((midi, idx) => {
      const t = time + idx * 0.018; // Subtle human strum roll
      const freq = midiToFreq(midi);

      const osc1 = this.ctx!.createOscillator();
      const osc2 = this.ctx!.createOscillator();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 2, t);

      const overtoneGain = this.ctx!.createGain();
      overtoneGain.gain.setValueAtTime(0.11, t);
      overtoneGain.gain.exponentialRampToValueAtTime(0.008, t + duration * 0.45);

      const filter = this.ctx!.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1450, t);
      filter.frequency.exponentialRampToValueAtTime(620, t + duration);

      const env = this.ctx!.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(perVoice, t + 0.035);
      env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      osc1.connect(filter);
      osc2.connect(overtoneGain);
      overtoneGain.connect(filter);
      filter.connect(env);
      env.connect(this.musicGain!);
      env.connect(this.delayNode!);

      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + duration + 0.05);
      osc2.stop(t + duration + 0.05);
    });
  }

  private playUprightBass(midi: number, time: number, duration: number, peakGain: number) {
    if (!this.ctx || !this.musicGain) return;

    const freq = midiToFreq(midi);
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, time);
    filter.frequency.exponentialRampToValueAtTime(160, time + duration);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);

    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  private playBrushHit(time: number, peakGain: number) {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(6200, time);
    hp.Q.setValueAtTime(1.4, time);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peakGain, time + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);

    src.connect(hp);
    hp.connect(env);
    env.connect(this.musicGain);

    src.start(time);
    src.stop(time + 0.11);
  }

  /**
   * Minimal warm woody harmonic click for section navigation & card headers.
   */
  public playSectionClick() {
    if (this.isMutedByUser) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.055);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.14, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    osc.connect(env);
    env.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.075);
  }

  /**
   * Ultra-subtle tick for secondary UI buttons & switches.
   */
  public playUiTick() {
    if (this.isMutedByUser) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.032);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.08, now + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

    osc.connect(env);
    env.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.045);
  }

  /**
   * Soft airy chord shimmer accompanying the 3D sculpture explosion.
   */
  public playExplodeSfx() {
    if (this.isMutedByUser) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const notes = [50, 57, 62, 64, 69]; // Open warm Dm9/sus chord
    notes.forEach((midi, idx) => {
      const t = now + idx * 0.025;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToFreq(midi), t);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.07, t + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);

      osc.connect(env);
      env.connect(this.sfxGain!);

      osc.start(t);
      osc.stop(t + 0.9);
    });
  }
}

export const kveeAudio = new KveeAudioEngine();
