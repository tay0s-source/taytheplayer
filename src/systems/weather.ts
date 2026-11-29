export type Weather = 'clear' | 'rain' | 'storm' | 'fog';
export type TimeOfDay = 'dusk' | 'night' | 'late-night' | 'dawn';
export const visionInWeather = (range: number, weather: Weather = 'clear') => range * (weather === 'fog' ? 0.85 : 1);
export const daylight = {
  dusk: { sky: '#302047', glow: '#ef8a9a', tint: 0xc16c95 },
  night: { sky: '#111634', glow: '#729eff', tint: 0x70b9ff },
  'late-night': { sky: '#0b1029', glow: '#717fd5', tint: 0x858ef3 },
  dawn: { sky: '#382446', glow: '#ffc38c', tint: 0xf1a078 },
} as const;
export function stormAt(elapsed: number) {
  const sinceFlash = (elapsed + 7000) % 18000;
  return { flash: sinceFlash < 300, masksNoise: sinceFlash < 1000 };
}
