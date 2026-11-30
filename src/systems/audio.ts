// Tiny WebAudio synth: SFX + an ambient lo-fi loop.
import { saveSetting, settings, volume } from './settings';
import type { Level } from './detection';
import type { CueKind } from './arrival';

export interface Voice { pitch: number; formant: number }
export type Bark = 'hm' | 'hey' | 'huh' | 'giggle' | 'sigh' | 'smooth' | 'home';
const barks: Record<Bark, [number, number, number][]> = {
  hm: [[1, 1.32, 0.19]], hey: [[1.4, 0.82, 0.23]], huh: [[0.92, 1.22, 0.16]],
  giggle: [[1.35, 1.05, 0.085], [1.2, 0.86, 0.095]], sigh: [[1.1, 0.67, 0.28]],
  smooth: [[0.93, 1.14, 0.09], [1.08, 0.7, 0.19]],
  home: [[1.13, 1.27, 0.14], [1.17, 0.78, 0.29]],
};
const musicTracks = ['pad', 'bass', 'hats', 'tension', 'romance'] as const;
type MusicTrack = typeof musicTracks[number];

export type SfxName =
  | 'move' | 'select' | 'charm' | 'oops' | 'suspicious' | 'alert' | 'caught'
  | 'blip' | 'heartbeat' | 'hide' | 'escape' | 'win' | 'throw' | 'arrive' | 'buzz' | 'ring' | 'beat' | 'kiss' | 'creak' | 'bark' | 'knock' | 'thunder' | 'sneeze';

const MUTE_KEY = 'taytheplayer.muted';

class Audio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private layers = new Map<MusicTrack, GainNode>();
  private level: Level = 'calm';
  private romantic = false;
  private studio = false;
  muted = typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1';

  /** Must run after a user gesture (browser autoplay rules). */
  unlock() {
    if (typeof window === 'undefined' || document.hidden) return;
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
      for (const name of musicTracks) {
        const gain = this.ctx.createGain();
        gain.gain.value = 0;
        gain.connect(this.musicGain);
        this.layers.set(name, gain);
      }
      this.mix();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    if (this.musicTimer === null) this.startMusic();
  }

  followVisibility() {
    if (!this.ctx) return;
    if (!document.hidden) { this.unlock(); return; }
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
    void this.ctx.suspend();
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

  private tone(freq: number, dur: number, wave: OscillatorType = 'sine', vol = 0.15, slideTo?: number, at = 0, bus?: MusicTrack | 'music') {
    const output = bus === 'music' ? this.musicGain : bus ? this.layers.get(bus) : this.sfxGain;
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

  private noise(dur: number, vol = 0.1, at = 0, bus?: MusicTrack) {
    const output = bus ? this.layers.get(bus) : this.sfxGain;
    if (!this.ctx || !output) return;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.buffer = buf;
    src.connect(g).connect(output);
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
      case 'arrive':
        this.noise(0.07, 0.044);
        this.tone(142, 0.26, 'triangle', 0.11, 63, 0.06);
        this.tone(139, 0.35, 'sawtooth', 0.058, 102, 0.25);
        break;
      case 'buzz': this.tone(95, 0.18, 'triangle', 0.06); break;
      case 'ring': [784, 1047, 784].forEach((f, i) => this.tone(f, 0.16, 'square', 0.06, undefined, i * 0.18)); break;
      case 'beat': this.tone(125, 0.11, 'sine', 0.14, 55); break;
      case 'kiss': [698, 880, 1047].forEach((f, i) => this.tone(f, 0.38, 'sine', 0.075, undefined, i * 0.09)); break;
      case 'creak': this.tone(143, 0.19, 'triangle', 0.045, 93); break;
      case 'bark': this.tone(225, 0.16, 'sawtooth', 0.08, 105); this.noise(0.11, 0.06); break;
      case 'thunder': this.noise(0.58, 0.19); this.tone(68, 0.72, 'triangle', 0.13, 31); break;
      case 'sneeze': this.tone(435, 0.11, 'sine', 0.06, 146); this.noise(0.24, 0.19, 0.085); break;
      case 'knock':
        [0, 0.17].forEach((at) => { this.tone(132, 0.09, 'triangle', 0.13, 65, at); this.noise(0.04, 0.04, at); });
        break;
    }
  }

  approach(cue: CueKind) {
    switch (cue) {
      case 'text': this.play('buzz'); break;
      case 'creak': this.play('creak'); break;
      case 'headlights':
      case 'carMusic':
        this.tone(45, 1.4, 'triangle', 0.09, 74);
        if (cue === 'carMusic') [0, 0.3, 0.6, 0.9, 1.2].forEach((at) => this.tone(105, 0.19, 'sine', 0.17, 44, at));
        break;
      case 'hallway':
        this.tone(880, 0.38, 'sine', 0.08);
        [0.35, 0.61, 0.9].forEach((at) => this.tone(119, 0.13, 'triangle', 0.09, 57, at));
        break;
      case 'keys':
        [0, 0.072, 0.17].forEach((at, i) => this.tone(1840 + i * 210, 0.11, 'triangle', 0.07, 1420, at));
        break;
    }
  }

  atHome(kind: 'tv' | 'shower', volume: number, muffled: boolean) {
    if (volume < 0.01) return;
    const notes = kind === 'tv' ? [165, 196, 247, 196] : [147, 165, 196];
    notes.forEach((note, i) => this.tone(note, kind === 'tv' ? 0.22 : 0.43,
      muffled ? 'sine' : 'triangle', volume * 0.095, undefined, i * 0.27));
  }

  setMusic(level: Level, romantic = false) {
    if (this.level === level && this.romantic === romantic) return;
    this.level = level;
    this.romantic = romantic;
    this.mix();
  }

  setStudio(studio: boolean) {
    if (this.studio === studio) return;
    this.studio = studio;
    this.mix();
  }

  studioBeat(beat: number) {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted || settings.music === 0) return;
    const root = [130.81, 130.81, 155.56, 146.83][Math.floor(beat / 4) % 4];
    this.tone(root, 0.15, 'sine', 0.12, undefined, 0, 'music');
    this.tone(root * (beat % 4 === 0 ? 3 : 2.5), 0.09, 'triangle', 0.10, undefined, 0, 'music');
    if (beat % 4 !== 1) this.tone(680, 0.045, 'triangle', 0.055, 460, 0.23, 'music');
  }

  panSizzle(volume: number) {
    if (this.ctx?.state === 'running' && !this.muted && settings.sfx > 0 && volume > 0) {
      this.noise(0.27, volume * 0.06);
    }
  }

  private mix() {
    if (!this.ctx) return;
    const target: Record<MusicTrack, number> = {
      pad: this.level === 'alert' ? 0.64 : 1,
      bass: this.romantic ? 0.45 : 1,
      hats: this.level === 'calm' ? 0 : this.romantic ? 0.48 : 1,
      tension: this.level === 'alert' ? 1 : 0,
      romance: this.romantic ? 1 : 0,
    };
    for (const name of musicTracks) this.layers.get(name)?.gain.setTargetAtTime(this.studio ? 0 : target[name], this.ctx.currentTime, 0.17);
  }

  bark(kind: Bark, voice: Voice = { pitch: 153, formant: 960 }) {
    if (!this.ctx || !this.sfxGain || this.muted || settings.sfx === 0) return;
    let at = this.ctx.currentTime;
    for (const [start, finish, duration] of barks[kind]) {
      const osc = this.ctx.createOscillator();
      const formant = this.ctx.createBiquadFilter();
      const shape = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(voice.pitch * start, at);
      osc.frequency.exponentialRampToValueAtTime(voice.pitch * finish, at + duration);
      formant.type = 'bandpass';
      formant.frequency.value = voice.formant;
      formant.Q.value = 3.4;
      shape.gain.setValueAtTime(0.001, at);
      shape.gain.linearRampToValueAtTime(0.25, at + 0.035);
      shape.gain.exponentialRampToValueAtTime(0.001, at + duration);
      osc.connect(formant).connect(shape).connect(this.sfxGain);
      osc.start(at);
      osc.stop(at + duration);
      at += duration + 0.032;
    }
  }

  stinger(kind: 'alert' | 'full') {
    const notes = kind === 'alert' ? [311, 220, 147] : [494, 659, 880];
    notes.forEach((note, i) => this.tone(note, 0.28, 'triangle', 0.10, undefined, i * 0.065, 'music'));
  }

  /** Four shared bars keep all layers in phase as their gains change. */
  private startMusic() {
    const chords = [[220, 262, 330, 392], [175, 220, 262, 330], [131, 196, 247, 330], [196, 247, 294, 330]];
    let i = 0;
    const bar = () => {
      if (this.studio) return;
      const c = chords[i++ % chords.length];
      c.forEach((f, k) => this.tone(f, 2.3, 'triangle', 0.026, undefined, k * 0.02, 'pad'));
      this.tone(c[0] / 2, 0.58, 'sine', 0.08, undefined, 0, 'bass');
      this.tone(c[0] / 2, 0.44, 'sine', 0.06, undefined, 1.2, 'bass');
      for (let beat = 0; beat < 8; beat++) {
        this.noise(0.045, beat % 2 ? 0.047 : 0.022, beat * 0.3, 'hats');
        this.tone(c[beat % 4] * 2, 0.15, 'triangle', 0.055, undefined, beat * 0.3, 'tension');
        this.tone(c[(beat + 2) % 4] * 2, 0.10, 'triangle', 0.033, undefined, beat * 0.3 + 0.15, 'tension');
      }
      this.tone(c[2] * 2, 0.9, 'sine', 0.053, undefined, 0.3, 'romance');
      this.tone(c[3] * 2, 0.85, 'sine', 0.043, undefined, 1.18, 'romance');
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
  window.addEventListener('touchend', go, { passive: true });
  document.addEventListener('visibilitychange', () => sfx.followVisibility());
}
