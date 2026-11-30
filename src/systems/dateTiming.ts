export const dateBeatHit = (phase: number) => phase >= 0.58 && phase <= 0.9;
const defaultPattern = [0, 1, 1, 0, 1, 0];
export const dateTarget = (index: number, pattern = defaultPattern) => pattern[index % pattern.length];
export const volumeTarget = (ms: number) => 0.5 + Math.sin(ms / 700) * 0.32;
