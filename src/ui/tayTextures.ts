import type Phaser from 'phaser';

const caches = new WeakMap<Phaser.Textures.TextureManager, Map<string, Set<string>>>();

/** Keep common looks warm without retaining every atlas the barber can generate. */
export function retainTayTexture(scene: Phaser.Scene, key: string, kind: 'sprite' | 'bust', removeAnimations?: (key: string) => void) {
  let cache = caches.get(scene.textures);
  if (!cache) caches.set(scene.textures, cache = new Map());
  let keys = cache.get(kind);
  if (!keys) cache.set(kind, keys = new Set());
  keys.delete(key);
  keys.add(key);
  const limit = kind === 'sprite' ? 18 : 36;
  if (keys.size > limit) {
    const oldest = keys.values().next().value!;
    keys.delete(oldest);
    removeAnimations?.(oldest);
    scene.textures.remove(oldest);
  }
}
