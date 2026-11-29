const KEY = 'taytheplayer.settings';
const defaults = { music: 1, sfx: 1, shake: true };
export type Settings = typeof defaults;
export const volume = (value: number) => Math.max(0, Math.min(1, value));

function load(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return {
      music: Number.isFinite(saved.music) ? volume(saved.music) : defaults.music,
      sfx: Number.isFinite(saved.sfx) ? volume(saved.sfx) : defaults.sfx,
      shake: typeof saved.shake === 'boolean' ? saved.shake : defaults.shake,
    };
  } catch {
    return { ...defaults };
  }
}

export const settings = load();

export function saveSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  settings[key] = value;
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* Session settings still apply. */ }
}
