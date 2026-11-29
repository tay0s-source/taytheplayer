import type Phaser from 'phaser';

export function openChild(scene: Phaser.Scene, key: string, hide = false) {
  if (hide) scene.scene.setVisible(false);
  scene.scene.pause();
  scene.scene.launch(key, { parent: scene.scene.key });
  scene.scene.bringToTop(key);
}

export function returnTo(scene: Phaser.Scene, parent?: string, fallback = 'Title') {
  if (parent) {
    scene.scene.resume(parent);
    scene.scene.stop();
  } else scene.scene.start(fallback);
}
