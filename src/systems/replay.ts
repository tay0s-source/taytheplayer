import type { Vec } from './detection';

export const replayCaptions = {
  panic: 'SMOOTH ESCAPE',
  near: 'A narrow miss.',
  creak: 'Heard a creak. Blamed the cat.',
  spotted: 'Definitely saw a guy. Decided not to think about it.',
  chase: 'Decided to think about it.',
  escape: 'Lost him. Claims he was giving a tour.',
  date: 'Someone was making a lot of noise for a quiet night.',
  clear: 'Nothing unusual to report. Obviously.',
} as const;
export type ReplayEvent = keyof typeof replayCaptions;
export interface ReplayData { positions: number[]; events: [number, ReplayEvent][]; step?: number }
export const REPLAY_SAMPLE_MS = 100;
const FIELDS = 5;
const MAX_SAMPLES = 1800;

export class ReplayRecorder {
  private next = 0;
  private data: ReplayData = { positions: [], events: [] };

  sample(time: number, tay: Vec, husband: Vec & { facing: number; offMap: boolean }) {
    if (time < this.next) return;
    if (this.data.positions.length >= MAX_SAMPLES * FIELDS) {
      this.data.positions = this.data.positions.filter((_, i) => Math.floor(i / FIELDS) % 2 === 0);
      this.data.events = this.data.events.map(([index, kind]) => [Math.floor(index / 2), kind]);
      this.data.step = (this.data.step ?? REPLAY_SAMPLE_MS) * 2;
    }
    this.next = time + (this.data.step ?? REPLAY_SAMPLE_MS);
    this.data.positions.push(Math.round(tay.x / 2), Math.round(tay.y / 2),
      husband.offMap ? -1 : Math.round(husband.x / 2), Math.round(husband.y / 2), Math.round(husband.facing * 100));
  }

  event(kind: ReplayEvent) {
    const at = Math.floor(this.data.positions.length / FIELDS);
    const last = this.data.events.at(-1);
    if (kind === last?.[1] && at - last[0] < 20) return;
    if (this.data.events.length < 100) this.data.events.push([at, kind]);
  }

  snapshot(): ReplayData | undefined {
    return this.data.positions.length > FIELDS ? this.data : undefined;
  }
}

export function replayFrame(data: ReplayData, sample: number) {
  const at = Math.max(0, Math.min(Math.floor(sample), data.positions.length / FIELDS - 1));
  const [x, y, hx, hy, angle] = data.positions.slice(at * FIELDS, (at + 1) * FIELDS);
  return { tay: { x: x * 2, y: y * 2 }, husband: { x: hx * 2, y: hy * 2 }, facing: angle / 100, away: hx < 0 };
}
export const replayLength = (data: ReplayData) => data.positions.length / FIELDS;
