// Tiny WebAudio synth: SFX + an ambient lo-fi loop.
import { saveSetting, settings, volume } from './settings';

export type SfxName =
  | 'move' | 'select' | 'charm' | 'oops' | 'suspicious' | 'alert' | 'caught'
  | 'blip' | 'heartbeat' | 'hide' | 'escape' | 'win' | 'throw' | 'arrive' | 'buzz' | 'ring' | 'beat' | 'kiss' | 'creak' | 'bark' | 'knock';

const MUTE_KEY = 'taytheplayer.muted';

class Audio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicTimer: number | null = null;
  muted = typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1';

  /** Must run after a user gesture (browser autoplay rules). */
  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.6;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.gain.value = settings.music;
      this.sfxGain.gain.value = settings.sfx;
      this.musicGain.connect(this.master);
      this.sfxGain.connect(this.master);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    if (this.musicTimer === null) this.startMusic();
  }

  toggle() {
    this.muted = !this.muted;
    localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.6;
  }

  setMusicVolume(value: number) {
    saveSetting('music', volume(value));
    if (this.musicGain) this.musicGain.gain.value = settings.music;
  }

  setSfxVolume(value: number) {
    saveSetting('sfx', volume(value));
    if (this.sfxGain) this.sfxGain.gain.value = settings.sfx;
  }

  private tone(freq: number, dur: number, wave: OscillatorType = 'sine', vol = 0.15, slideTo?: number, at = 0, music = false) {
    const output = music ? this.musicGain : this.sfxGain;
    if (!this.ctx || !output) return;
    const t = this.ctx.currentTime + at;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(output);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol = 0.1, at = 0) {
    if (!this.ctx || !this.sfxGain) return;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.buffer = buf;
    src.connect(g).connect(this.sfxGain);
    src.start(this.ctx.currentTime + at);
  }

  play(name: SfxName) {
    if (!this.ctx) return;
    switch (name) {
      case 'blip': this.tone(470, 0.045, 'triangle', 0.035, 360); break;
      case 'heartbeat': this.tone(79, 0.14, 'sine', 0.19, 44); this.tone(71, 0.13, 'sine', 0.13, 43, 0.16); break;
      case 'move': this.tone(660, 0.05, 'square', 0.04); break;
      case 'select': this.tone(520, 0.08, 'triangle', 0.1); this.tone(780, 0.1, 'triangle', 0.1, undefined, 0.06); break;
      case 'charm': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.09, undefined, i * 0.06)); break;
      case 'oops': this.tone(330, 0.25, 'sawtooth', 0.06, 160); break;
      case 'suspicious': this.tone(440, 0.12, 'square', 0.06); this.tone(554, 0.16, 'square', 0.06, undefined, 0.12); break;
      case 'alert': this.tone(880, 0.09, 'square', 0.1); this.tone(1175, 0.2, 'square', 0.1, undefined, 0.09); break;
      case 'caught': this.tone(196, 0.5, 'sawtooth', 0.12, 98); this.noise(0.25, 0.08); break;
      case 'hide': this.noise(0.22, 0.06); this.tone(300, 0.18, 'sine', 0.06, 180); break;
      case 'escape': [392, 523, 659].forEach((f, i) => this.tone(f, 0.14, 'square', 0.07, undefined, i * 0.07)); break;
      case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.1, undefined, i * 0.09)); break;
      case 'throw': this.noise(0.1, 0.05); this.tone(200, 0.12, 'sine', 0.1, 90, 0.35); break;
      case 'arrive': this.tone(147, 0.35, 'sawtooth', 0.08); this.tone(139, 0.45, 'sawtooth', 0.08, undefined, 0.3); break;
      case 'buzz': this.tone(95, 0.18, 'triangle', 0.06); break;
      case 'ring': [784, 1047, 784].forEach((f, i) => this.tone(f, 0.16, 'square', 0.06, undefined, i * 0.18)); break;
      case 'beat': this.tone(125, 0.11, 'sine', 0.14, 55); break;
      case 'kiss': [698, 880, 1047].forEach((f, i) => this.tone(f, 0.38, 'sine', 0.075, undefined, i * 0.09)); break;
      case 'creak': this.tone(143, 0.19, 'triangle', 0.045, 93); break;
      case 'bark': this.tone(225, 0.16, 'sawtooth', 0.08, 105); this.noise(0.11, 0.06); break;
      case 'knock':
        [0, 0.17].forEach((at) => { this.tone(132, 0.09, 'triangle', 0.13, 65, at); this.noise(0.04, 0.04, at); });
        break;
    }
  }

  /** Slow neon lo-fi pad: Am7 - Fmaj7 - Cmaj7 - G6, soft bass. */
  private startMusic() {
    const chords = [[220, 262, 330, 392], [175, 220, 262, 330], [131, 196, 247, 330], [196, 247, 294, 330]];
    let i = 0;
    const bar = () => {
      const c = chords[i++ % chords.length];
      c.forEach((f, k) => this.tone(f, 2.3, 'triangle', 0.018, undefined, k * 0.02, true));
      this.tone(c[0] / 2, 0.5, 'sine', 0.05, undefined, 0, true);
      this.tone(c[0] / 2, 0.4, 'sine', 0.035, undefined, 1.2, true);
      this.tone(c[2] * 2, 0.18, 'sine', 0.012, undefined, 0.6 + (i % 2) * 0.6, true);
    };
    bar();
    this.musicTimer = window.setInterval(bar, 2400);
  }
}

export const sfx = new Audio();

if (typeof window !== 'undefined') {
  const go = () => sfx.unlock();
  window.addEventListener('keydown', go);
  window.addEventListener('pointerdown', go);
}
