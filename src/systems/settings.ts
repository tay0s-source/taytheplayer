import { parseDifficulty, type Difficulty } from './difficulty';

const KEY = 'taytheplayer.settings';
export const defaultBindings = {
  up: 'W', left: 'A', down: 'S', right: 'D', run: 'SHIFT', sneak: 'C',
  use: 'E', throw: 'Q', phone: 'P', pause: 'ESC', hub: 'F',
} as const;
export type Action = keyof typeof defaultBindings;
export const actionLabels: Record<Action, string> = {
  up: 'Move up', left: 'Move left', down: 'Move down', right: 'Move right',
  run: 'Run', sneak: 'Sneak', use: 'Use', throw: 'Throw', phone: 'Silence phone', pause: 'Pause', hub: 'Phone hub',
};
export const bindableKeys = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', ...'0123456789',
  'UP', 'LEFT', 'DOWN', 'RIGHT', 'SHIFT', 'CTRL', 'SPACE', 'ESC'] as const;
export const keyLabel = (key: string) =>
  ({ UP: '↑', LEFT: '←', DOWN: '↓', RIGHT: '→', SHIFT: 'Shift', CTRL: 'Ctrl', SPACE: 'Space', ESC: 'Esc' })[key] ?? key;

const defaults = {
  music: 1, sfx: 1, shake: true, difficulty: 'Normal' as Difficulty,
  touch: false, colorblind: false, largeText: false, reducedMotion: false,
  bindings: { ...defaultBindings } as Record<Action, string>,
};
export type Settings = typeof defaults;
export const volume = (value: number) => Math.max(0, Math.min(1, value));

function load(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    const bindings = { ...defaults.bindings };
    for (const action of Object.keys(bindings) as Action[]) {
      if ((bindableKeys as readonly string[]).includes(saved.bindings?.[action])) bindings[action] = saved.bindings[action];
    }
    if (saved.bindings?.hub === undefined) {
      const assigned = Object.entries(bindings).filter(([action]) => action !== 'hub').map(([, key]) => key);
      if (assigned.includes(bindings.hub)) bindings.hub = bindableKeys.find((key) => !assigned.includes(key))!;
    }
    return {
      music: Number.isFinite(saved.music) ? volume(saved.music) : defaults.music,
      sfx: Number.isFinite(saved.sfx) ? volume(saved.sfx) : defaults.sfx,
      shake: typeof saved.shake === 'boolean' ? saved.shake : defaults.shake,
      difficulty: parseDifficulty(saved.difficulty), touch: saved.touch === true,
      colorblind: saved.colorblind === true, largeText: saved.largeText === true,
      reducedMotion: saved.reducedMotion === true, bindings,
    };
  } catch {
    return { ...defaults };
  }
}

export const settings = load();

export const shakeEnabled = () => settings.shake && !settings.reducedMotion;
export const useTouch = (detected = false) => settings.touch || detected;

export function remap(action: Action, key: string) {
  const bindings = { ...settings.bindings };
  const other = (Object.keys(bindings) as Action[]).find((id) => id !== action && bindings[id] === key);
  if (other) bindings[other] = bindings[action];
  bindings[action] = key;
  saveSetting('bindings', bindings);
}

export function saveSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  settings[key] = value;
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* Session settings still apply. */ }
}
