import type { ReplayData, ReplayEvent } from './replay';
import { replayFrame, replayLength, REPLAY_SAMPLE_MS } from './replay';
import { dist } from './detection';

const weight: Partial<Record<ReplayEvent, number>> = { panic: 100, chase: 90, near: 65, spotted: 40 };

export function highlightMoments(run: ReplayData) {
  const step = run.step ?? REPLAY_SAMPLE_MS;
  const ranked = run.events.filter(([, event]) => weight[event]).map(([sample, event]) => {
    const frame = replayFrame(run, sample);
    return { sample, event, score: weight[event]! + (frame.away ? 0 : Math.max(0, 25 - dist(frame.tay, frame.husband) / 12)) };
  }).sort((a, b) => b.score - a.score);
  const selected: typeof ranked = [];
  for (const moment of ranked) {
    if (selected.every(({ sample }) => Math.abs(moment.sample - sample) * step >= 1200)) selected.push(moment);
    if (selected.length === 3) break;
  }
  if (!selected.length) selected.push({ sample: replayLength(run) - 1, event: 'clear', score: 0 });
  return selected.sort((a, b) => a.sample - b.sample);
}

export function highlightFrame(run: ReplayData, elapsed: number) {
  const moments = highlightMoments(run);
  const length = 5000 / moments.length;
  const time = ((elapsed % 5000) + 5000) % 5000;
  const { sample, event } = moments[Math.floor(time / length)];
  const offset = (time % length - length * 0.6) / (run.step ?? REPLAY_SAMPLE_MS);
  return { ...replayFrame(run, sample + offset), event };
}
