export const GOOD_MS = 175;
export type Grade = 'Perfect' | 'Good' | 'Miss';

export function gradeBeat(offsetMs: number): Grade {
  const error = Math.abs(offsetMs);
  return error <= 75 ? 'Perfect' : error <= GOOD_MS ? 'Good' : 'Miss';
}

export function danceCharm(grades: Grade[], maxCharm: number): number {
  if (!grades.length) return 0;
  const score = grades.reduce((sum, grade) => sum + (grade === 'Perfect' ? 1 : grade === 'Good' ? 0.6 : 0), 0);
  return Math.round(maxCharm * score / grades.length);
}
