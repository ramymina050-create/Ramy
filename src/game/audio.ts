import { CrowdMood } from './types';

class MatchAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  // Continuous stadium surround bed (always playing once user interacts)
  private ambienceStarted = false;
  private ambienceGain: GainNode | null = null;
  private ambienceFilter: BiquadFilterNode | null = null;
  private drumBeatTimer = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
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
    if (this.ctx && !this.ambienceStarted) {
      this.startStadiumAmbience(this.ctx);
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.ambienceGain && this.ctx) {
      this.ambienceGain.gain.setTargetAtTime(muted ? 0 : 0.14, this.ctx.currentTime, 0.08);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private startStadiumAmbience(ctx: AudioContext) {
    this.ambienceStarted = true;
    // Stereo 4-second looping pink-ish stadium crowd noise bed
    const len = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99 * b0 + white * 0.06;
        b1 = 0.96 * b1 + white * 0.09;
        b2 = 0.85 * b2 + white * 0.15;
        d[i] = (b0 + b1 + b2) * 0.45;
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 540;
    filter.Q.value = 0.55;

    // Surround stadium reverb-like stereo delay tap
    const delay = ctx.createDelay(0.25);
    delay.delayTime.value = 0.075;
    const delayGain = ctx.createGain();
    delayGain.gain.value = 0.32;

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.14;

    src.connect(filter);
    filter.connect(master);
    filter.connect(delay);
    delay.connect(delayGain);
    delayGain.connect(master);
    master.connect(ctx.destination);
    src.start();

    this.ambienceGain = master;
    this.ambienceFilter = filter;
  }

  /**
   * Called each frame (~dt) to modulate continuous stadium crowd roar, drums, and chants.
   */
  public updateCrowdAmbience(dt: number, mood: CrowdMood, ballNearGoal: boolean) {
    const ctx = this.ctx;
    if (!ctx || this.muted || !this.ambienceGain || !this.ambienceFilter) return;

    const targetGain =
      mood === 'home_goal'
        ? 0.34
        : mood === 'away_goal'
        ? 0.24
        : mood === 'home_attack'
        ? ballNearGoal
          ? 0.24
          : 0.18
        : mood === 'foul'
        ? 0.2
        : 0.12;

    const targetFreq =
      mood === 'home_goal'
        ? 840
        : mood === 'home_attack' && ballNearGoal
        ? 720
        : mood === 'foul'
        ? 920
        : 520;

    this.ambienceGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.18);
    this.ambienceFilter.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.18);

    // Rhythmic stadium drums & clapping during active play or goal celebrations
    const beatInterval = mood === 'home_goal' ? 0.26 : mood === 'home_attack' ? 0.42 : 0.68;
    this.drumBeatTimer += dt;
    if (this.drumBeatTimer >= beatInterval) {
      this.drumBeatTimer = 0;
      this.playStadiumDrum(mood === 'home_goal' ? 0.9 : mood === 'home_attack' ? 0.55 : 0.3);
    }
  }

  private playStadiumDrum(intensity = 0.5) {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
    gain.gain.setValueAtTime(0.08 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playWhistle(kind: 'short' | 'long' | 'double' | 'triple' = 'short') {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const triggerBlast = (startOffset: number, duration: number) => {
      const now = ctx.currentTime + startOffset;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const masterGain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(2820, now);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(3040, now);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(38, now);
      lfoGain.gain.setValueAtTime(95, now);

      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);
      lfoGain.connect(osc2.frequency);

      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.exponentialRampToValueAtTime(0.16, now + 0.025);
      masterGain.gain.setValueAtTime(0.15, now + Math.max(0.04, duration - 0.04));
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc1.connect(masterGain);
      osc2.connect(masterGain);
      masterGain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      lfo.start(now);
      osc1.stop(now + duration + 0.02);
      osc2.stop(now + duration + 0.02);
      lfo.stop(now + duration + 0.02);
    };

    if (kind === 'short') {
      triggerBlast(0, 0.24);
    } else if (kind === 'long') {
      triggerBlast(0, 0.55);
    } else if (kind === 'double') {
      triggerBlast(0, 0.24);
      triggerBlast(0.36, 0.48);
    } else {
      triggerBlast(0, 0.2);
      triggerBlast(0.28, 0.2);
      triggerBlast(0.56, 0.52);
    }
  }

  // 1. PASS: Short, clean leather tap "طق" — low volume for short pass, higher for long pass
  public playPass(isLong = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = isLong ? 0.42 : 0.24;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isLong ? 240 : 280, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.042);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  // 2. SHOOT: Deep loud punchy leather boom "بووم" — scales strongly with power
  public playShoot(power = 0.8) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const p = Math.max(0.3, Math.min(1.0, power));

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125 + p * 35, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.16);
    gain.gain.setValueAtTime(0.32 + p * 0.34, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);

    // Crisp boot impact transient
    const click = ctx.createOscillator();
    const clickGain = ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(310, now);
    click.frequency.exponentialRampToValueAtTime(70, now + 0.035);
    clickGain.gain.setValueAtTime(0.16 + p * 0.16, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    click.connect(clickGain);
    clickGain.connect(ctx.destination);
    click.start(now);
    click.stop(now + 0.045);
  }

  // Legacy wrapper routing appropriately by power
  public playKick(power = 0.5) {
    if (power >= 0.7) this.playShoot(power);
    else this.playPass(power >= 0.45);
  }

  // 3. BALL BOUNCE: Soft, low grass thud "دب"
  public playBounce(strength = 0.5) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const s = Math.max(0.18, Math.min(1, strength));
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(132, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.055);
    gain.gain.setValueAtTime(0.11 * s, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.062);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  // 4. BALL CONTROL: Soft light foot tap "تك" when trapping/controlling a pass
  public playControl() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(135, now + 0.026);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  // 5. HEADER: Solid dull head-hit thud "طب"
  public playHeader() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.07);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  // 6. BALL IN NET: Soft realistic mesh swish "فش"
  public playNetSwish() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.36;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1550, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + dur);
    filter.Q.value = 1.1;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  // Goal explosion roar (5 seconds) / Miss groan / Foul whistle swell
  public playCrowdRoar(intensity = 0.9, durationSec = 4.8) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const sampleRate = ctx.sampleRate;
    const bufferSize = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, bufferSize, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.55;
      }
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(640, ctx.currentTime);
    filter.Q.setValueAtTime(0.65, ctx.currentTime);

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.26 * intensity, now + 0.25);
    gain.gain.setValueAtTime(0.22 * intensity, now + durationSec * 0.55);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + durationSec);
  }

  public playMissGroan() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.85);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 480;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.92);
  }

  // 7. POST / CROSSBAR: Sharp metallic ringing "طخ" (~1.0s resonance, louder on crossbar)
  public playPostHit(isCrossbar = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const volScale = isCrossbar ? 1.25 : 0.95;

    for (const [freq, baseVol] of [
      [780, 0.22],
      [1240, 0.14],
      [1890, 0.08],
    ] as Array<[number, number]>) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(baseVol * volScale, now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 1.0);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.02);
    }
  }

  // Cheerful stadium "اوه!" reaction on clean slide tackles / saves
  public playCrowdOoh() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.55);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.1, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.62);
  }

  // Ceremonial FIFA-style brass walkout anthem during player tunnel entrance
  public playEntranceAnthem() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 392.0, 523.25];
    const durs = [0.45, 0.45, 0.75, 0.75, 0.45, 0.45, 0.5, 0.5, 1.1];
    let t = ctx.currentTime + 0.05;
    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator();
      const oscSub = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      oscSub.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], t);
      oscSub.frequency.setValueAtTime(notes[i] * 0.5, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1250, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.085, t + 0.06);
      gain.gain.setValueAtTime(0.075, t + durs[i] - 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, t + durs[i]);
      osc.connect(filter);
      oscSub.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      oscSub.start(t);
      osc.stop(t + durs[i] + 0.02);
      oscSub.stop(t + durs[i] + 0.02);
      t += durs[i];
    }
  }

  public speakArabicAnnouncement(text: string) {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ar-EG';
      utter.rate = 1.02;
      utter.pitch = 1.0;
      utter.volume = 0.9;
      synth.speak(utter);
    } catch {
      // SpeechSynthesis unavailable on this browser
    }
  }
}

export const matchAudio = new MatchAudioEngine();
