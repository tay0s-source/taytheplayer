import type Phaser from 'phaser';
import { loadSave, writeSave } from '../systems/SaveSystem';
import { settings } from '../systems/settings';
import { sceneButton } from './sceneButton';
import { colors, fonts } from './theme';

export function coachMarks(scene: Phaser.Scene) {
  const save = loadSave();
  if (!settings.contextualTips || save.tipsSeen.includes('touch-coach')) return;
  const body = scene.add.rectangle(640, 292, 486, 182, 0x15112e, 0.97).setStrokeStyle(2, colors.teal);
  const copy = scene.add.text(420, 216,
    'MOVE  ·  Drag the stick\nACTION  ·  Use the highlighted object\nMORE  ·  Phone, cover and distractions', {
      fontFamily: fonts.family, fontSize: '22px', color: '#f9efff', lineSpacing: 9,
    });
  const dismiss = sceneButton(scene, 640, 355, 155, 'Got it', () => {
    const latest = loadSave();
    if (!latest.tipsSeen.includes('touch-coach')) latest.tipsSeen.push('touch-coach');
    writeSave(latest);
    panel.destroy();
  });
  const panel = scene.add.container(0, 0, [body, copy, dismiss.group]).setDepth(58);
}

const seenThisRoom = new WeakMap<Phaser.Scene, Set<string>>();

export function firstTimeTip(scene: Phaser.Scene, id: string, show: () => void) {
  if (!settings.contextualTips) return;
  let seen = seenThisRoom.get(scene);
  if (!seen) {
    seen = new Set();
    seenThisRoom.set(scene, seen);
    scene.events.once('shutdown', () => seenThisRoom.delete(scene));
  }
  if (seen.has(id)) return;
  seen.add(id);
  const save = loadSave();
  if (save.tipsSeen.includes(id)) return;
  save.tipsSeen.push(id);
  writeSave(save);
  show();
}
