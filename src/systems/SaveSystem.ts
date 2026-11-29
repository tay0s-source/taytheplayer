export interface SaveData {
  cash: number;
  unlockedStage: number;
  ownedOutfits: string[];
  equippedOutfit: string;
  equippedAccessory: string;
  stageStars: Record<string, number>;
  endingSeen?: boolean;
}

export const SAVE_KEY = 'taytheplayer.save.v1';

export const defaultSave = (): SaveData => ({
  cash: 0,
  unlockedStage: 1,
  ownedOutfits: ['classic'],
  equippedOutfit: 'classic',
  equippedAccessory: '',
  stageStars: {},
});

export function loadSave(storage: Storage = localStorage): SaveData {
  const raw = storage.getItem(SAVE_KEY);
  if (!raw) return defaultSave();
  try {
    return { ...defaultSave(), ...JSON.parse(raw) };
  } catch {
    return defaultSave();
  }
}

export function writeSave(data: SaveData, storage: Storage = localStorage): void {
  storage.setItem(SAVE_KEY, JSON.stringify(data));
}

export function resetProgress(storage: Storage = localStorage): void {
  storage.removeItem(SAVE_KEY);
}
