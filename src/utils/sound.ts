class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainPeak = 0.08,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, gainPeak = 0.09, delay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950;

    const gain = ctx.createGain();
    const now = ctx.currentTime + delay;
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    src.start(now);
  }

  public playStart(): void {
    this.playTone(330, 330, 0.08, 'square', 0.07, 0);
    this.playTone(440, 440, 0.08, 'square', 0.07, 0.08);
    this.playTone(554, 554, 0.08, 'square', 0.07, 0.16);
    this.playTone(659, 659, 0.22, 'square', 0.09, 0.24);
  }

  public playFightBell(): void {
    this.playTone(523.25, 523.25, 0.12, 'triangle', 0.1, 0);
    this.playTone(659.25, 659.25, 0.12, 'triangle', 0.1, 0.1);
    this.playTone(783.99, 1046.5, 0.28, 'square', 0.08, 0.2);
  }

  public playJab(): void {
    this.playNoise(0.09, 0.1, 0);
    this.playTone(260, 95, 0.11, 'square', 0.09, 0.02);
  }

  public playRoundhouse(): void {
    this.playTone(340, 620, 0.12, 'sawtooth', 0.07, 0);
    this.playNoise(0.14, 0.12, 0.09);
    this.playTone(220, 75, 0.16, 'square', 0.11, 0.1);
  }

  public playHadouken(): void {
    this.playTone(280, 780, 0.22, 'sawtooth', 0.08, 0);
    this.playTone(420, 960, 0.24, 'triangle', 0.08, 0.04);
    this.playNoise(0.24, 0.13, 0.22);
    this.playTone(180, 55, 0.28, 'square', 0.12, 0.22);
  }

  public playBossPowerUp(): void {
    this.playTone(150, 460, 0.35, 'sawtooth', 0.08, 0);
    this.playTone(225, 690, 0.35, 'square', 0.06, 0.05);
  }

  public playBossTaunt(): void {
    // Playful 16-bit SNES boss chuckle ("heh-heh-heh!")
    this.playTone(392, 330, 0.08, 'square', 0.06, 0.08);
    this.playTone(349, 294, 0.08, 'square', 0.06, 0.19);
    this.playTone(311, 247, 0.13, 'square', 0.07, 0.30);
  }

  public playPlayerHurt(): void {
    this.playTone(240, 110, 0.18, 'sawtooth', 0.09, 0);
    this.playNoise(0.16, 0.11, 0.04);
    this.playTone(140, 65, 0.2, 'square', 0.09, 0.08);
  }

  public playTimerTick(): void {
    this.playTone(880, 820, 0.045, 'square', 0.035, 0);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n, idx === 3 ? 0.4 : 0.11, 'square', 0.08, idx * 0.11);
    });
  }

  public playDefeat(): void {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 0.96, idx === 3 ? 0.45 : 0.15, 'sawtooth', 0.07, idx * 0.15);
    });
  }
}

export const sound = new SoundEngine();
