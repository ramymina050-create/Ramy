// FIFA-Style UI Button Sound Engine using Web Audio API

class UIAudioEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private volumeLevel: 'low' | 'medium' | 'high' = 'medium';

  private getVolumeMultiplier(): number {
    if (!this.soundEnabled) return 0;
    if (this.volumeLevel === 'low') return 0.45;
    if (this.volumeLevel === 'high') return 1.35;
    return 0.85;
  }

  private ensureContext(): AudioContext | null {
    if (!this.soundEnabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setSoundEnabled(enabled: boolean) {
    this.soundEnabled = enabled;
  }

  public isSoundEnabled(): boolean {
    return this.soundEnabled;
  }

  public setVolume(level: 'low' | 'medium' | 'high') {
    this.volumeLevel = level;
  }

  public getVolume(): 'low' | 'medium' | 'high' {
    return this.volumeLevel;
  }

  // 1. Normal button click: crisp short "تك" (0.06s)
  public playClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const vol = this.getVolumeMultiplier();
    if (vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(820, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.05);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.Q.value = 1.2;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.24 * vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.06);
  }

  // 2. Buy button [ اشتري ]: "كاش" coins sound ("تشينج" + coins falling)
  public playBuy() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const vol = this.getVolumeMultiplier();
    if (vol <= 0) return;

    const now = ctx.currentTime;
    const frequencies = [1760, 2093, 2637, 3136];

    frequencies.forEach((freq, idx) => {
      const offset = idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.05, now + offset + 0.12);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.18 * vol, now + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + offset);
      osc.stop(now + offset + 0.25);
    });

    // Metallic chime body
    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(987, now + 0.08);
    chimeGain.gain.setValueAtTime(0.12 * vol, now + 0.08);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    chime.connect(chimeGain);
    chimeGain.connect(ctx.destination);
    chime.start(now + 0.08);
    chime.stop(now + 0.42);
  }

  // 3. Win / Success: "تصفيق" crowd clapping & cheer (1s)
  public playSuccess() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const vol = this.getVolumeMultiplier();
    if (vol <= 0) return;

    const now = ctx.currentTime;
    // Rhythmic celebration clapping
    for (let i = 0; i < 7; i++) {
      const offset = i * 0.12 + Math.random() * 0.02;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(650 + Math.random() * 100, now + offset);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, now + offset);
      filter.Q.value = 1.5;

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.16 * vol, now + offset + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.08);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + offset);
      osc.stop(now + offset + 0.09);
    }

    // Melodic fanfare chord
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((note) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(note, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.08 * vol, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.9);
    });
  }

  // 4. Lose / Error: "بووو" low sound, like "بززز" (0.2s)
  public playError() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const vol = this.getVolumeMultiplier();
    if (vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.22);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.2 * vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.24);
  }

  // 5. Back button [ رجوع ]: slightly lower soft click
  public playBack() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const vol = this.getVolumeMultiplier();
    if (vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.07);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.18 * vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.075);
  }

  // 6. Important match button [ العب الماتش المهم ]: energetic stadium drum
  public playImportantMatchButton() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const vol = this.getVolumeMultiplier();
    if (vol <= 0) return;

    const now = ctx.currentTime;
    // Deep kick drum
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);

    gain.gain.setValueAtTime(0.35 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);

    // Roll snare hit
    const snare = ctx.createOscillator();
    const snareGain = ctx.createGain();
    snare.type = 'triangle';
    snare.frequency.setValueAtTime(320, now + 0.05);
    snare.frequency.exponentialRampToValueAtTime(110, now + 0.18);
    snareGain.gain.setValueAtTime(0.22 * vol, now + 0.05);
    snareGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    snare.connect(snareGain);
    snareGain.connect(ctx.destination);
    snare.start(now + 0.05);
    snare.stop(now + 0.22);
  }

  // 7. In-match button: gentle subtle "تك"
  public playInMatchButton() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const vol = this.getVolumeMultiplier();
    if (vol <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.035);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.12 * vol, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.04);
  }
}

export const uiAudio = new UIAudioEngine();
