import { type Achievement, type Challenge, earnedAchievements } from './challenges';
import { type Difficulty } from './difficulty';
import { defaultLook, parseLook, type TayLook } from './look';
import { stageIds } from './campaign';

export interface StageResult {
  stageId: string;
  stageName: string;
  order: number;
  woman: string;
  stars: number;
  cash: number;
  style?: number;
  timeSec: number;
  notes: string[];
  mode?: Difficulty;
  completed?: Challenge[];
  challengeCash?: number;
}

interface LegacySave {
  cash: number;
  unlockedStage: number;
  ownedOutfits: string[];
  equippedOutfit: string;
  equippedAccessory: string;
  stageStars: Record<string, number>;
  endingSeen?: boolean;
}

export interface SaveData extends LegacySave {
  started: boolean;
  lastStage: number;
  modeStars: Record<'Easy' | 'Hard', Record<string, number>>;
  medals: Record<string, Challenge[]>;
  achievements: Achievement[];
  look: TayLook;
  gallery: {
    cuddles: string[];
    results: Record<string, StageResult>;
    ryanna: Record<number, number>;
    endings: { good?: number; quiet?: number };
  };
}

export const SAVE_KEY = 'taytheplayer.save.v1';
export const ACTIVE_SLOT_KEY = 'taytheplayer.activeSlot';
export const SAVE_SLOTS = [1, 2, 3] as const;
export type SaveSlot = typeof SAVE_SLOTS[number];
export const slotKey = (slot: SaveSlot) => `taytheplayer.save.slot.${slot}`;

export const defaultSave = (): SaveData => ({
  cash: 0,
  unlockedStage: 1,
  ownedOutfits: ['classic'],
  equippedOutfit: 'classic',
  equippedAccessory: '',
  stageStars: {},
  started: false,
  lastStage: 0,
  modeStars: { Easy: {}, Hard: {} },
  medals: {},
  achievements: [],
  look: { ...defaultLook },
  gallery: { cuddles: [], results: {}, ryanna: {}, endings: {} },
});

function read(raw: string | null): Partial<SaveData> | undefined {
  try {
    const value = JSON.parse(raw ?? 'null');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : undefined;
  } catch { return undefined; }
}

function normalize(data: Partial<SaveData>): SaveData {
  const base = defaultSave();
  return {
    ...base, ...data, look: parseLook(data.look),
    modeStars: { ...base.modeStars, ...data.modeStars },
    gallery: { ...base.gallery, ...data.gallery },
  };
}

function migrate(storage: Storage) {
  const raw = storage.getItem(SAVE_KEY);
  if (raw === null) return;
  const legacy = read(raw);
  if (legacy && storage.getItem(slotKey(1)) === null) {
    const progressed = (legacy.unlockedStage ?? 1) > 1 || !!legacy.endingSeen || Object.keys(legacy.stageStars ?? {}).length > 0;
    const save = normalize({ ...legacy, started: legacy.started ?? progressed });
    recordAchievements(save, stageIds, false, save.endingSeen);
    storage.setItem(slotKey(1), JSON.stringify(save));
  }
  storage.removeItem(SAVE_KEY);
}

export function activeSlot(storage: Storage = localStorage): SaveSlot {
  const slot = Number(storage.getItem(ACTIVE_SLOT_KEY));
  return slot === 2 || slot === 3 ? slot : 1;
}

export function selectSlot(slot: SaveSlot, storage: Storage = localStorage): void {
  migrate(storage);
  storage.setItem(ACTIVE_SLOT_KEY, String(slot));
}

export function readSlot(slot: SaveSlot, storage: Storage = localStorage): SaveData | undefined {
  migrate(storage);
  const saved = read(storage.getItem(slotKey(slot)));
  return saved && normalize(saved);
}

export function loadSave(storage: Storage = localStorage): SaveData {
  return readSlot(activeSlot(storage), storage) ?? defaultSave();
}

export function writeSave(data: LegacySave & Partial<SaveData>, storage: Storage = localStorage): void {
  migrate(storage);
  storage.setItem(slotKey(activeSlot(storage)), JSON.stringify(normalize(data)));
}

export function eraseSlot(slot: SaveSlot, storage: Storage = localStorage): void {
  migrate(storage);
  storage.removeItem(slotKey(slot));
}

export function resetProgress(storage: Storage = localStorage): void {
  eraseSlot(activeSlot(storage), storage);
}

export function starsFor(save: SaveData, mode: Difficulty) {
  return mode === 'Normal' ? save.stageStars : save.modeStars[mode];
}

export function recordMedals(save: SaveData, stageId: string, completed: readonly Challenge[]) {
  save.medals[stageId] = [...new Set([...(save.medals[stageId] ?? []), ...completed])];
}

export function recordAchievements(save: SaveData, stageIds: readonly string[], ghost = false, good = false) {
  const earned = earnedAchievements(stageIds, [save.stageStars, save.modeStars.Easy, save.modeStars.Hard], ghost, good)
    .filter((id) => !save.achievements.includes(id));
  save.achievements.push(...earned);
  return earned;
}
