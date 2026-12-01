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
  private musicMasterGain: GainNode | null = null;
  private sfxEnabled: boolean = true;
  private musicEnabled: boolean = true;
  private musicTimerId: number | null = null;
  private stepIndex: number = 0;
  private hasUnlocked: boolean = false;
  private isBackgrounded: boolean = false;
  private swooshBuffer: AudioBuffer | null = null;

  constructor() {
    try {
      this.sfxEnabled = localStorage.getItem(SFX_KEY) !== 'false';
      this.musicEnabled = localStorage.getItem(MUSIC_KEY) !== 'false';
    } catch {
      this.sfxEnabled = true;
      this.musicEnabled = true;
    }
  }

  private isPageHidden(): boolean {
    if (typeof document === 'undefined') return false;
    return document.hidden || document.visibilityState !== 'visible';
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
      this.isBackgrounded = this.isPageHidden();
      this.startMusic();
    } else {
      this.stopMusic();
    }
    return this.musicEnabled;
  }

  private ensureCtx(): AudioContext | null {
    if (this.isBackgrounded || this.isPageHidden()) {
      return null;
    }
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.musicMasterGain = this.ctx.createGain();
      this.musicMasterGain.gain.setValueAtTime(1, this.ctx.currentTime);
      this.musicMasterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlockAndStartMusic(): void {
    if (this.isBackgrounded || this.isPageHidden()) return;
    this.hasUnlocked = true;
    this.ensureCtx();
    if (this.musicEnabled) {
      this.startMusic();
    }
  }

  public startMusic(): void {
    if (!this.musicEnabled || this.musicTimerId !== null) return;
    if (this.isBackgrounded || this.isPageHidden()) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    if (this.musicMasterGain) {
      this.musicMasterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.musicMasterGain.gain.setValueAtTime(1, ctx.currentTime);
    }

    this.musicTimerId = window.setInterval(() => {
      if (!this.musicEnabled || this.isBackgrounded || this.isPageHidden()) {
        this.stopMusic();
        return;
      }
      const c = this.ctx;
      const master = this.musicMasterGain;
      if (!c || !master || c.state !== 'running') return;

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
        gain.connect(master);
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
        gain.connect(master);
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
    if (this.ctx && this.musicMasterGain) {
      try {
        this.musicMasterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.musicMasterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      } catch {
        // Ignore AudioParam errors on closed context
      }
    }
  }

  public suspendForBackground(): void {
    this.isBackgrounded = true;
    this.stopMusic();
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

  public resumeFromBackground(): void {
    if (this.isPageHidden()) return;
    this.isBackgrounded = false;
    if (!this.hasUnlocked || !this.musicEnabled) return;
    this.startMusic();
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

  private getSwooshBuffer(ctx: AudioContext): AudioBuffer {
    if (this.swooshBuffer && this.swooshBuffer.sampleRate === ctx.sampleRate) {
      return this.swooshBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.24);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      // Textured fizzle envelope for "bjjillab" sparkle-vanish texture
      const env = Math.pow(1 - i / len, 1.35);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    this.swooshBuffer = buffer;
    return buffer;
  }

  public playClear(linesCount: number, comboCount: number = 1): void {
    this.vibrate(Math.min(50, 18 + linesCount * 8));
    if (!this.sfxEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Sizzling "Bjjj!" high-frequency sparkle-fizzle vanish burst
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.getSwooshBuffer(ctx);
    const fizzFilter = ctx.createBiquadFilter();
    fizzFilter.type = 'bandpass';
    fizzFilter.Q.setValueAtTime(2.4, now);
    fizzFilter.frequency.setValueAtTime(3400, now);
    fizzFilter.frequency.exponentialRampToValueAtTime(950, now + 0.22);
    const fizzGain = ctx.createGain();
    fizzGain.gain.setValueAtTime(0.001, now);
    fizzGain.gain.linearRampToValueAtTime(0.24, now + 0.015);
    fizzGain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    noiseSrc.connect(fizzFilter);
    fizzFilter.connect(fizzGain);
    fizzGain.connect(ctx.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.24);

    // 2. Rapid crystalline micro-pops ("bjjillab" crackle sparkles)
    const sparkleNotes = [1480, 1975, 2349, 2793, 3135];
    sparkleNotes.forEach((freq, idx) => {
      const spOsc = ctx.createOscillator();
      const spGain = ctx.createGain();
      spOsc.type = 'sine';
      const st = now + idx * 0.032;
      spOsc.frequency.setValueAtTime(freq, st);
      spOsc.frequency.exponentialRampToValueAtTime(freq * 1.18, st + 0.045);
      spGain.gain.setValueAtTime(0.055, st);
      spGain.gain.exponentialRampToValueAtTime(0.001, st + 0.055);
      spOsc.connect(spGain);
      spGain.connect(ctx.destination);
      spOsc.start(st);
      spOsc.stop(st + 0.06);
    });

    // 3. Dedicated Celebratory Clear Music Riff ("alohida music" distinct from background)
    const comboMult = 1 + Math.min(7, Math.max(0, comboCount - 1)) * 0.07;
    const fanfareLead = [392.0, 523.25, 659.25, 783.99, 1046.5];
    const leadCount = linesCount >= 2 ? 5 : 4;
    for (let i = 0; i < leadCount; i++) {
      const freq = fanfareLead[i] * comboMult;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + 0.025 + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.115, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.29);
    }

    // Warm triumph bass root hit to make the clear music feel full and rewarding
    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassOsc.type = 'sine';
    bassOsc.frequency.setValueAtTime(196 * comboMult, now + 0.02);
    bassOsc.frequency.exponentialRampToValueAtTime(130.8 * comboMult, now + 0.26);
    bassGain.gain.setValueAtTime(0.13, now + 0.02);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    bassOsc.connect(bassGain);
    bassGain.connect(ctx.destination);
    bassOsc.start(now + 0.02);
    bassOsc.stop(now + 0.29);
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
