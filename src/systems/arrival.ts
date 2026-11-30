import { difficulty, type Difficulty } from './difficulty';
import { stallSeconds, WARNING_CHARM } from './arrivalPacing';

export type CueKind = 'text' | 'headlights' | 'carMusic' | 'hallway' | 'keys' | 'creak';
export interface ArrivalCue { before: number; kind: CueKind; text: string }
export interface StallText { seconds: number; request: string; reply: string }
export type Surprise =
  | { kind: 'early'; at: number; warning: number; noise: number; count: number; text: string }
  | { kind: 'keys'; stay: number; away: number; text: string; returnText: string }
  | { kind: 'friend'; text: string }
  | { kind: 'asleep'; noise: number; text: string; wakeText: string };

export interface ArrivalData {
  datePhase: number;
  arrivalCues: ArrivalCue[];
  surprises?: Surprise[];
  surpriseChance?: number;
}

const mix = (seed: number) => {
  const shuffled = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
  return ((shuffled ^ (shuffled >>> 16)) >>> 0) / 0x100000000;
};

export function selectSurprise(data: ArrivalData, seed: number, allowed: boolean) {
  const pool = data.surprises ?? [];
  if (!allowed || !pool.length || mix(seed ^ 0x62f18d99) >= (data.surpriseChance ?? 0)) return undefined;
  return pool[Math.floor(mix(seed ^ 0x36a16581) * pool.length)];
}

export const GHOST_CASH = 50;
export const dateCharm = (gain: number, date: boolean) => date && gain > 0 ? Math.round(gain * 11.2) / 10 : gain;

export class Arrival {
  readonly surprise?: Surprise;
  readonly cues: ArrivalCue[];
  arrivalAt: number;
  entered = false;
  sleeping = false;
  returning = false;
  homeTime = -1;
  stalls = 0;
  private stalledSeconds = 0;
  private warning = false;
  private early = false;
  private loud = 0;
  private lastLoud = -Infinity;
  private nextCue = 0;
  private lastUpdate = 0;
  private returned = false;
  private earlyAt = Infinity;

  constructor(data: ArrivalData, mode: Difficulty, seed: number, allowSurprise: boolean) {
    this.cues = [...data.arrivalCues].sort((a, b) => b.before - a.before);
    this.arrivalAt = (data.datePhase * (mode === 'Hard' ? 0.7 : difficulty[mode].arriveDelay) + (this.cues[0]?.before ?? 0)) * 1000;
    this.surprise = selectSurprise(data, seed, allowSurprise);
    if (this.surprise?.kind === 'early') this.earlyAt = this.surprise.at * difficulty[mode].arriveDelay * 1000;
    this.sleeping = this.surprise?.kind === 'asleep';
    this.entered = this.sleeping;
  }

  get act() { return this.entered ? 'home' : this.early || this.warning || this.nextCue ? 'warning' : 'date'; }
  get canStall() { return !this.entered && this.stalls < 2; }
  get ghost() { return !this.entered && this.lastUpdate < this.arrivalAt; }

  progress(now: number, charm: number, conversationFinished = false) {
    if (this.act !== 'date' || !this.cues.length || (!conversationFinished && charm < WARNING_CHARM)) return;
    this.warning = true;
    this.arrivalAt = Math.min(this.arrivalAt, now + (this.cues[0].before + this.stalledSeconds) * 1000);
  }

  stallDuration(text: StallText) { return stallSeconds(text.seconds, this.stalledSeconds, this.stalls); }

  stall(now: number, text: StallText) {
    if (!this.canStall || now >= this.arrivalAt) return false;
    const seconds = this.stallDuration(text);
    this.arrivalAt += seconds * 1000;
    this.earlyAt += seconds * 1000;
    this.stalledSeconds += seconds;
    this.stalls++;
    return true;
  }

  private surpriseEarly(now: number, surprise: Extract<Surprise, { kind: 'early' }>) {
    this.early = true;
    this.arrivalAt = Math.min(this.arrivalAt, now + surprise.warning * 1000);
    return surprise.text;
  }

  noise(now: number, radius: number) {
    const surprise = this.surprise;
    if (this.sleeping && surprise?.kind === 'asleep' && radius >= surprise.noise) {
      this.sleeping = false;
      this.homeTime = 0;
      return surprise.wakeText;
    }
    if (this.act !== 'date' || surprise?.kind !== 'early' || radius < surprise.noise) return undefined;
    if (now - this.lastLoud < 450) return undefined;
    this.loud = now - this.lastLoud > 7000 ? 1 : this.loud + 1;
    this.lastLoud = now;
    if (this.loud >= surprise.count) return this.surpriseEarly(now, surprise);
  }

  update(now: number) {
    const delta = now - this.lastUpdate;
    this.lastUpdate = now;
    const cues: ArrivalCue[] = [];
    const surprise = this.surprise;
    let message: string | undefined;
    let enter = false, leave = false;
    if (this.sleeping) return { cues, message, enter, leave };
    if (!this.entered) {
      if (surprise?.kind === 'early' && this.act === 'date' && now >= this.earlyAt && now < this.arrivalAt) {
        message = this.surpriseEarly(now, surprise);
      }
      if (now >= this.arrivalAt) {
        this.entered = enter = true;
        this.homeTime = 0;
        if (surprise?.kind === 'friend') message = surprise.text;
      } else if (!this.early) {
        while ((this.nextCue === 0 && this.warning) || this.cues[this.nextCue]?.before * 1000 >= this.arrivalAt - now) {
          cues.push(this.cues[this.nextCue++]);
        }
      }
    } else if (this.returning && now >= this.arrivalAt) {
      this.returning = false;
      this.returned = enter = true;
      if (surprise?.kind === 'keys') message = surprise.returnText;
    } else if (!this.returning) {
      this.homeTime += delta;
      if (!this.returned && surprise?.kind === 'keys' && this.homeTime >= surprise.stay * 1000) {
        this.returning = leave = true;
        this.arrivalAt = now + surprise.away * 1000;
        message = surprise.text;
      }
    }
    return { cues, message, enter, leave };
  }

  chip(now: number) {
    const seconds = Math.max(0, Math.ceil((this.arrivalAt - now) / 1000));
    if (this.sleeping) return 'Tiptoe';
    if (this.returning) return `Back in ${seconds}s`;
    if (this.act === 'warning') return `He’s coming · ${seconds}s`;
    return this.act === 'date' ? 'Date' : undefined;
  }
}
