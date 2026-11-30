import { type Achievement, type Challenge, earnedAchievements } from './challenges';
import { type Difficulty } from './difficulty';
import { defaultLook, parseLook, type TayLook } from './look';
import type { Gossip } from './campaignExtras';
import type { ReplayData } from './replay';
import { stageIds } from './campaign';
import { defaultRanks, type SkillRanks } from './skills';
import type { DailyBest } from './daily';
import type { Prep } from './roomPrep';
import type { FinalChoice } from './lateCampaign';
import type { Memory } from './relationshipMemories';
import type { Playstyle } from './timeline';
import type { Unlock } from './unlocks';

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
  ghostClear?: boolean;
  ngPlus?: number;
  dre?: { fee: number; assists: number; saves: number };
  night2?: boolean;
  night?: { left: string[]; cleaned: string[]; spotless: boolean; opportunist: boolean; badge: Playstyle };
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
  memories: Record<string, Memory[]>;
  replyCharm: Record<string, number>;
  repliedTexts: string[];
  prep: Record<string, Prep[]>;
  intel: string[];
  bestRuns: Record<string, { time: number; ghost: boolean }>;
  ngPlus: number;
  finalChoice?: FinalChoice;
  endingChoices: Partial<Record<"good" | "quiet", FinalChoice>>;
  tutorial?: "complete" | "skipped";
  tipsSeen: string[];
  unlocksSeen: Unlock[];
  dreAssists: number;
  hireDre: boolean;
  dreUpgrades: import('./wingmanAI').DreUpgrade[];
  apartmentAttempted: boolean;
  lifetimeStyle: number;
  skills: SkillRanks;
  repHeat: number;
  gossip: Gossip[];
  nightStars: Partial<Record<Difficulty, Record<string, number>>>;
  replays: Record<string, ReplayData>;
  wingman: boolean;
  readMessages: string[];
  daily: Record<string, DailyBest>;
  photos: PhotoRecord[];
  lastStage: number;
  modeStars: Record<'Easy' | 'Hard', Record<string, number>>;
  medals: Record<string, Challenge[]>;
  achievements: Achievement[];
  look: TayLook;
  gallery: {
    cuddles: string[];
    results: Record<string, StageResult>;
    ryanna: Record<number, number>;
    endings: { good?: number; quiet?: number; rooftop?: number };
  };
}

export interface PhotoRecord { taken: string; jpeg: string }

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
  memories: {}, replyCharm: {}, repliedTexts: [], prep: {}, intel: [], bestRuns: {},
  ngPlus: 0, endingChoices: {}, tipsSeen: [], unlocksSeen: [], dreAssists: 0, hireDre: false, dreUpgrades: [],
  apartmentAttempted: false,
  lifetimeStyle: 0,
  skills: defaultRanks(),
  repHeat: 0,
  gossip: [],
  nightStars: {},
  replays: {},
  wingman: false,
  readMessages: [],
  daily: {},
  photos: [],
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
  const save: SaveData = {
    ...base, ...data, look: parseLook(data.look),
    skills: { ...base.skills, ...data.skills },
    modeStars: { ...base.modeStars, ...data.modeStars },
    achievements: [...(data.achievements ?? base.achievements)],
    unlocksSeen: [...(data.unlocksSeen ?? base.unlocksSeen)],
    gallery: { ...base.gallery, ...data.gallery, endings: { ...data.gallery?.endings } },
  };
  if (!data.bestRuns) {
    for (const run of Object.values(save.gallery.results)) {
      if (!Number.isFinite(run.timeSec)) continue;
      const key = run.stageId + ':' + (run.mode ?? 'Normal');
      const previous = save.bestRuns[key];
      save.bestRuns[key] = { time: Math.min(previous?.time ?? Infinity, run.timeSec), ghost: !!(previous?.ghost || run.ghostClear) };
    }
  }
  return save;
}

export function clearedRooms(save: SaveData) {
  return stageIds.filter((id) => id in save.gallery.results || [save.stageStars, save.modeStars.Easy, save.modeStars.Hard]
    .some((table) => (table[id] ?? 0) > 0));
}

export function recordRooftop(save: SaveData) {
  const good = save.gallery.endings.good ?? (save.endingSeen ? 85 : undefined);
  if (good === undefined || save.gallery.endings.rooftop !== undefined) return false;
  if (!stageIds.every((id) => [save.stageStars, save.modeStars.Easy, save.modeStars.Hard].some((table) => table[id] >= 3))) return false;
  save.gallery.endings.rooftop = good;
  if (!save.achievements.includes('rooftop')) save.achievements.push('rooftop');
  return true;
}

export function recordPhoto(save: SaveData, photo: PhotoRecord) {
  save.photos = [photo, ...save.photos].slice(0, 12);
}

function migrate(storage: Storage) {
  const raw = storage.getItem(SAVE_KEY);
  if (raw === null) return;
  const legacy = read(raw);
  if (legacy && storage.getItem(slotKey(1)) === null) {
    const progressed = (legacy.unlockedStage ?? 1) > 1 || !!legacy.endingSeen || Object.keys(legacy.stageStars ?? {}).length > 0;
    const save = normalize({ ...legacy, started: legacy.started ?? progressed });
    recordAchievements(save, stageIds, false, save.endingSeen);
    recordRooftop(save);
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
  if (!saved) return undefined;
  const save = normalize(saved);
  if (recordRooftop(save)) storage.setItem(slotKey(slot), JSON.stringify(save));
  return save;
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
