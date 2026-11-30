export const outfitSets = [
  { fit: 'ninja', accessory: 'sneakers', name: 'Invisible', description: 'Quieter steps and slower detection', noise: 0.65, sight: 0.8 },
  { fit: 'suit', accessory: 'cologne', name: 'Irresistible', description: 'Charm combos build twice as fast', combo: 2 },
  { fit: 'track', accessory: 'vibrate', name: 'Escape Artist', description: 'More forgiving escape attempts', escape: 1.2 },
  { fit: 'delivery', name: 'Legit', description: 'More believable disguises', bluff: 0.15 },
] as const;

export function outfitSet(fit: string, accessory = '') {
  return outfitSets.find((set) => set.fit === fit && (!('accessory' in set) || set.accessory === accessory));
}
