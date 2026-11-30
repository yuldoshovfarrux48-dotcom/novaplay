const SFX_KEY = 'novaplay_sfx';
const MUSIC_KEY = 'novaplay_music';

// Cheerful marimba-inspired pentatonic loop (C major / A minor warm arcade groove)
const MELODY_NOTES = [
  523.25, 0, 659.25, 783.99,
  659.25, 587.33, 523.25, 0,
  440.0, 523.25, 659.25, 0,
  587.33, 523.25, 440.0, 392.0,
];

const BASS_NOTES = [
  130.81, 0, 130.81, 0,
  174.61, 0, 174.61, 0,
  110.0, 0, 110.0, 0,
  196.0, 0, 146.83, 0,
];

export class PuzzleAudio {
  private ctx: AudioContext | null = null;
  private sfxEnabled: boolean = true;
  private musicEnabled: boolean = true;
  private musicTimerId: number | null = null;
  private stepIndex: number = 0;

  constructor() {
    try {
      this.sfxEnabled = localStorage.getItem(SFX_KEY) !== 'false';
      this.musicEnabled = localStorage.getItem(MUSIC_KEY) !== 'false';
    } catch {
      this.sfxEnabled = true;
      this.musicEnabled = true;
    }
  }

  public isSfxEnabled(): boolean {
    return this.sfxEnabled;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public toggleSfx(): boolean {
    this.sfxEnabled = !this.sfxEnabled;
    try {
      localStorage.setItem(SFX_KEY, String(this.sfxEnabled));
    } catch {
      // Ignore storage errors
    }
    return this.sfxEnabled;
  }

  public toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    try {
      localStorage.setItem(MUSIC_KEY, String(this.musicEnabled));
    } catch {
      // Ignore storage errors
    }
    if (this.musicEnabled) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
    return this.musicEnabled;
  }

  private ensureCtx(): AudioContext | null {
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlockAndStartMusic(): void {
    this.ensureCtx();
    if (this.musicEnabled) {
      this.startMusic();
    }
  }

  public startMusic(): void {
    if (!this.musicEnabled || this.musicTimerId !== null) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    this.musicTimerId = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const c = this.ctx;
      if (!c || c.state !== 'running') return;

      const now = c.currentTime;
      const melFreq = MELODY_NOTES[this.stepIndex % MELODY_NOTES.length];
      const bassFreq = BASS_NOTES[this.stepIndex % BASS_NOTES.length];
      this.stepIndex = (this.stepIndex + 1) % MELODY_NOTES.length;

      if (melFreq > 0) {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(melFreq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.032, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.25);
      }

      if (bassFreq > 0) {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(bassFreq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.024, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.35);
      }
    }, 260);
  }

  public stopMusic(): void {
    if (this.musicTimerId !== null) {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  private vibrate(ms: number): void {
    if (!this.sfxEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(ms);
      } catch {
        // Ignore unsupported haptic calls
      }
    }
  }

  public playMove(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, now);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playRotate(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(460, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.055);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playPlace(): void {
    this.vibrate(10);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.08);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playClear(linesCount: number): void {
    this.vibrate(Math.min(40, 14 + linesCount * 8));
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const scale = [523.25, 659.25, 783.99, 1046.5];
    const count = Math.min(4, Math.max(1, linesCount));
    for (let i = 0; i < count + 1; i++) {
      const freq = scale[Math.min(scale.length - 1, i)] * (linesCount > 2 ? 1.12 : 1);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.095, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.23);
    }
  }

  public playLevelUp(): void {
    this.vibrate(25);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  public playGameOver(): void {
    this.vibrate(35);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [329.63, 293.66, 246.94, 196].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.11;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }
}
