// Procedural FIFA-Style Soundtrack Engine for Main Menu

export interface SongInfo {
  id: number;
  nameAr: string;
  nameEn: string;
  genreAr: string;
  bpm: number;
}

export const MENU_SONGS: SongInfo[] = [
  { id: 1, nameAr: 'حماس', nameEn: 'Hamas', genreAr: 'إيقاع طبول وهتاف حماسي', bpm: 128 },
  { id: 2, nameAr: 'بطل', nameEn: 'Batal', genreAr: 'نشيد مصري حماسي للاستاد', bpm: 124 },
  { id: 3, nameAr: 'الملعب', nameEn: 'Al Malaab', genreAr: 'هيب هوب كروي سريع', bpm: 108 },
  { id: 4, nameAr: 'الجمهور', nameEn: 'Al Gomhour', genreAr: 'كورال جماهير وكوردات ملحمية', bpm: 120 },
  { id: 5, nameAr: 'النهائي', nameEn: 'Al Nihai', genreAr: 'موسيقى النهائي الملكي الكبير', bpm: 130 },
];

class MenuMusicEngine {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private musicEnabled = true;
  private volumeLevel: 'low' | 'medium' | 'high' = 'medium';
  private currentSongIndex = 0; // 0..4
  private userSelectedSongId: number | null = null; // null = auto loop in order
  private isImportantMatchActive = false;

  private stepTimer: number | null = null;
  private currentStep = 0;
  private masterGain: GainNode | null = null;
  private celebrationTimer: number | null = null;

  private ensureContext(): AudioContext | null {
    if (!this.musicEnabled) return null;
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

  private getVolume(): number {
    if (!this.musicEnabled) return 0;
    if (this.volumeLevel === 'low') return 0.08;
    if (this.volumeLevel === 'high') return 0.28;
    return 0.16;
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stop();
    } else {
      if (!this.isPlaying) {
        this.start();
      }
    }
  }

  public isEnabled(): boolean {
    return this.musicEnabled;
  }

  public setVolumeLevel(level: 'low' | 'medium' | 'high') {
    this.volumeLevel = level;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.getVolume(), this.ctx.currentTime, 0.05);
    }
  }

  public getVolumeLevel(): 'low' | 'medium' | 'high' {
    return this.volumeLevel;
  }

  public selectSong(songId: number) {
    this.userSelectedSongId = songId;
    const idx = MENU_SONGS.findIndex((s) => s.id === songId);
    if (idx !== -1) {
      this.currentSongIndex = idx;
    }
    this.currentStep = 0;
  }

  public getSelectedSongId(): number {
    return MENU_SONGS[this.currentSongIndex]?.id ?? 1;
  }

  public getCurrentSong(): SongInfo {
    return MENU_SONGS[this.currentSongIndex] ?? MENU_SONGS[0];
  }

  public setImportantMatchMode(active: boolean) {
    this.isImportantMatchActive = active;
  }

  public start() {
    if (!this.musicEnabled) return;
    if (this.isPlaying) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    this.isPlaying = true;

    if (!this.masterGain) {
      this.masterGain = ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.getVolume(), ctx.currentTime);
      this.masterGain.connect(ctx.destination);
    }

    this.currentStep = 0;
    this.scheduleNextBeat();
  }

  public stop() {
    this.isPlaying = false;
    if (this.stepTimer !== null) {
      window.clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.celebrationTimer !== null) {
      window.clearTimeout(this.celebrationTimer);
      this.celebrationTimer = null;
    }
  }

  private scheduleNextBeat() {
    if (!this.isPlaying || !this.ctx || !this.musicEnabled) return;

    const song = this.getCurrentSong();
    // Accelerated tempo if important match is on
    const effectiveBpm = this.isImportantMatchActive ? song.bpm + 8 : song.bpm;
    const stepDurationMs = (60 / effectiveBpm / 4) * 1000; // 16th note in ms

    this.playStep(this.currentSongIndex, this.currentStep);
    this.currentStep++;

    // 64 steps = 4 bars per song phrase
    if (this.currentStep >= 64) {
      this.currentStep = 0;
      if (this.userSelectedSongId === null) {
        // Automatically advance to next song in order: 1 -> 2 -> 3 -> 4 -> 5 -> 1
        this.currentSongIndex = (this.currentSongIndex + 1) % MENU_SONGS.length;
      }
    }

    this.stepTimer = window.setTimeout(() => {
      this.scheduleNextBeat();
    }, stepDurationMs);
  }

  private playStep(songIdx: number, step: number) {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const boost = this.isImportantMatchActive ? 1.25 : 1.0;

    // 1. KICK DRUM: on beats 0, 4, 8, 12, etc. with syncopation
    const isKick =
      songIdx === 2 // Hip-hop: boom-bap pattern
        ? step % 16 === 0 || step % 16 === 6 || step % 16 === 10
        : songIdx === 0 // Hamas: 4-on-the-floor + upbeat
        ? step % 4 === 0 || (step % 16 === 14 && Math.random() > 0.4)
        : step % 4 === 0;

    if (isKick) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.12);
      gain.gain.setValueAtTime(0.45 * boost, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    // 2. SNARE / CLAP: on beats 4, 12
    const isSnare = step % 8 === 4;
    if (isSnare) {
      const noiseBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.1), ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1100, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.28 * boost, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 0.1);
    }

    // 3. HI-HAT: on 8th or 16th notes
    if (step % 2 === 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(4500, now);
      gain.gain.setValueAtTime(0.06 * boost, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.03);
    }

    // 4. BASS & MELODY SYNTH (Different musical scales per song)
    // Song 1 (Hamas): Energetic D Minor
    // Song 2 (Batal): Egyptian Bayati / Hijaz D (D - Eb - F# - G - A - Bb - C)
    // Song 3 (Al Malaab): F Minor bouncing groove
    // Song 4 (Al Gomhour): A Minor anthemic chords
    // Song 5 (Al Nihai): Triumphant C Major fanfare
    const notesHamas = [146.83, 174.61, 220.0, 261.63, 293.66]; // D3, F3, A3, C4, D4
    const notesBatal = [146.83, 155.56, 185.0, 196.0, 220.0, 233.08]; // D, Eb, F#, G, A, Bb
    const notesMalaab = [87.31, 116.54, 130.81, 146.83, 174.61]; // F2, Bb2, C3, D3, F3
    const notesGomhour = [220.0, 261.63, 329.63, 392.0, 440.0]; // A3, C4, E4, G4, A4
    const notesNihai = [261.63, 329.63, 392.0, 523.25, 659.25]; // C4, E4, G4, C5, E5

    const scale = [notesHamas, notesBatal, notesMalaab, notesGomhour, notesNihai][songIdx] || notesHamas;

    // Bass note on root/5th every 4 steps
    if (step % 4 === 0) {
      const rootNote = scale[0];
      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOsc.type = songIdx === 2 ? 'sine' : 'sawtooth';
      bassOsc.frequency.setValueAtTime(rootNote * 0.5, now);
      bassGain.gain.setValueAtTime(0.18, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      bassOsc.connect(bassGain);
      bassGain.connect(this.masterGain);
      bassOsc.start(now);
      bassOsc.stop(now + 0.24);
    }

    // Melodic arpeggio note
    if (step % 2 === 0 && (step % 8 !== 0 || songIdx === 1 || songIdx === 4)) {
      const noteIdx = (step / 2) % scale.length;
      const note = scale[noteIdx];
      const leadOsc = ctx.createOscillator();
      const leadFilter = ctx.createBiquadFilter();
      const leadGain = ctx.createGain();

      leadOsc.type = songIdx === 4 ? 'sawtooth' : 'triangle';
      leadOsc.frequency.setValueAtTime(note, now);

      leadFilter.type = 'lowpass';
      leadFilter.frequency.setValueAtTime(1400, now);
      leadFilter.frequency.exponentialRampToValueAtTime(600, now + 0.12);

      leadGain.gain.setValueAtTime(0.001, now);
      leadGain.gain.exponentialRampToValueAtTime(0.09 * boost, now + 0.01);
      leadGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

      leadOsc.connect(leadFilter);
      leadFilter.connect(leadGain);
      leadGain.connect(this.masterGain);

      leadOsc.start(now);
      leadOsc.stop(now + 0.12);
    }
  }

  // 10-second Victory Fanfare celebration after winning an important match!
  public playCelebrationFanfare() {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicEnabled) return;
    const now = ctx.currentTime;

    const chords = [
      [523.25, 659.25, 783.99], // C major
      [587.33, 739.99, 880.0],  // D major
      [659.25, 830.61, 987.77], // E major
      [783.99, 987.77, 1174.66], // G major
      [1046.5, 1318.5, 1567.98], // C high triumphant
    ];

    chords.forEach((chord, chordIdx) => {
      const chordTime = now + chordIdx * 1.6;
      chord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, chordTime);
        gain.gain.setValueAtTime(0.001, chordTime);
        gain.gain.exponentialRampToValueAtTime(0.12, chordTime + 0.08);
        gain.gain.setValueAtTime(0.1, chordTime + 1.2);
        gain.gain.exponentialRampToValueAtTime(0.0001, chordTime + 1.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(chordTime);
        osc.stop(chordTime + 1.6);
      });
    });

    // Crowd celebration clapping for 10 seconds
    for (let i = 0; i < 40; i++) {
      const clapTime = now + Math.random() * 9.5;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(700 + Math.random() * 200, clapTime);
      gain.gain.setValueAtTime(0.08, clapTime);
      gain.gain.exponentialRampToValueAtTime(0.001, clapTime + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(clapTime);
      osc.stop(clapTime + 0.07);
    }
  }
}

export const menuMusic = new MenuMusicEngine();
