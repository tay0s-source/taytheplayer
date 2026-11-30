import { parseDifficulty, type Difficulty } from './difficulty';

export const graphicsModes = ['Auto', 'High', 'Low'] as const;

const KEY = 'taytheplayer.settings';
export const defaultBindings = {
  up: 'W', left: 'A', down: 'S', right: 'D', run: 'SHIFT', sneak: 'C',
  use: 'E', throw: 'Q', phone: 'P', pause: 'ESC', hub: 'F', ally: 'G', drop: 'R',
} as const;
export type Action = keyof typeof defaultBindings;
export const actionLabels: Record<Action, string> = {
  up: 'Move up', left: 'Move left', down: 'Move down', right: 'Move right',
  run: 'Run', sneak: 'Sneak', use: 'Use', throw: 'Throw', phone: 'Silence phone', pause: 'Pause', hub: 'Phone hub',
  ally: 'Ask her', drop: 'Drop prop',
};
export const bindableKeys = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', ...'0123456789',
  'UP', 'LEFT', 'DOWN', 'RIGHT', 'SHIFT', 'CTRL', 'SPACE', 'ESC'] as const;
export const keyLabel = (key: string) =>
  ({ UP: '↑', LEFT: '←', DOWN: '↓', RIGHT: '→', SHIFT: 'Shift', CTRL: 'Ctrl', SPACE: 'Space', ESC: 'Esc' })[key] ?? key;

const defaults = {
  music: 1, sfx: 1, shake: true, difficulty: 'Normal' as Difficulty,
  touch: false, colorblind: false, largeText: false, reducedMotion: false,
  zoom: null as number | null, seasonal: true, haptics: true, contextualTips: true,
  oneThumb: false, autoSneak: false, largeTouch: false,
  graphics: 'Auto' as typeof graphicsModes[number],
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
    for (const action of ['hub', 'ally', 'drop'] as const) {
      if (saved.bindings?.[action] !== undefined) continue;
      const assigned = Object.entries(bindings).filter(([id]) => id !== action).map(([, key]) => key);
      if (assigned.includes(bindings[action])) bindings[action] = bindableKeys.find((key) => !assigned.includes(key))!;
    }
    return {
      music: Number.isFinite(saved.music) ? volume(saved.music) : defaults.music,
      sfx: Number.isFinite(saved.sfx) ? volume(saved.sfx) : defaults.sfx,
      shake: typeof saved.shake === 'boolean' ? saved.shake : defaults.shake,
      difficulty: parseDifficulty(saved.difficulty), touch: saved.touch === true,
      colorblind: saved.colorblind === true, largeText: saved.largeText === true,
      zoom: Number.isFinite(saved.zoom) ? Math.max(1, Math.min(1.9, saved.zoom)) : null,
      seasonal: saved.seasonal !== false, haptics: saved.haptics !== false, contextualTips: saved.contextualTips !== false,
      oneThumb: saved.oneThumb === true, autoSneak: saved.autoSneak === true, largeTouch: saved.largeTouch === true,
      reducedMotion: saved.reducedMotion === true, bindings,
      graphics: graphicsModes.includes(saved.graphics) ? saved.graphics : defaults.graphics,
    };
  } catch {
    return { ...defaults };
  }
}

export const settings = load();

export const shakeEnabled = () => settings.shake && !settings.reducedMotion;
export const useTouch = (detected = false) => settings.touch || settings.oneThumb || detected;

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
