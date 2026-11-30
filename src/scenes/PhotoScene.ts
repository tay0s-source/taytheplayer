import Phaser from 'phaser';
import { mobilePanel } from '../ui/mobileMenus';
import { loadSave, recordPhoto, writeSave } from '../systems/SaveSystem';
import { dailyDate } from '../systems/daily';
import { colors, fonts } from '../ui/theme';
import { sceneButton } from '../ui/sceneButton';

const filters = {
  Original: '',
  Neon: 'saturate(1.7) contrast(1.1) hue-rotate(14deg)',
  Noir: 'grayscale(1) contrast(1.35)',
  VHS: 'saturate(0.72) contrast(1.14)',
  'Warm film': 'sepia(0.42) saturate(1.22) brightness(1.07)',
} as const;
type Filter = keyof typeof filters;
const stickers = [
  { label: '♥', color: '#ff94c9' }, { label: '★', color: '#ffda70' },
  { label: '!', color: '#fff2ec' }, { label: 'TAY THE PLAYER', color: '#fff0b6' },
];
const postRender = Phaser.Core.Events.POST_RENDER;

interface PhotoInit {
  camera: Phaser.Cameras.Scene2D.Camera;
  restore(): void;
  overlays: string[];
}

export class PhotoScene extends Phaser.Scene {
  private camera?: Phaser.Cameras.Scene2D.Camera;
  private arrows?: Phaser.Types.Input.Keyboard.CursorKeys;

  constructor() { super('Photo'); }

  create(data?: PhotoInit) {
    const { width: W, height: H } = this.scale;
    this.camera = data?.camera;
    this.arrows = this.input.keyboard?.createCursorKeys();
    const canvas = this.game.canvas;
    const priorFilter = canvas.style.filter;
    let filter: Filter = 'Original';
    let sticker = -1;
    let dragging: { x: number; y: number; id: number } | undefined;
    let saving = false;

    const overlays = data?.overlays ?? [];
    overlays.forEach((key) => this.scene.setVisible(false, key));
    const scan = this.add.graphics().setDepth(14).setVisible(false).fillStyle(0x08051c, 0.2);
    for (let y = 0; y < H; y += 5) scan.fillRect(0, y, W, 2);
    const target = this.add.zone(W / 2, H / 2, W, H).setInteractive();
    const made: Phaser.GameObjects.Container[] = [];
    const controls = this.add.container(0, 0).setDepth(30);
    controls.add(this.add.rectangle(W / 2, 32, W, 64, 0x110d25, 0.96).setInteractive());
    controls.add(this.add.rectangle(W / 2, H - 30, W, 60, 0x110d25, 0.96).setInteractive());
    controls.add(this.add.text(24, 22, 'PHOTO MODE', {
      fontFamily: fonts.display, fontSize: '18px', color: '#fff2e7',
    }));
    const status = this.add.text(22, H - 30, 'Drag / arrows to pan   ·   Scroll or + / − to zoom', {
      fontFamily: fonts.family, fontSize: '17px', color: '#e5ceef',
    }).setOrigin(0, 0.5);
    controls.add(status);
    const back = () => {
      if (this.camera) {
        this.scene.setVisible(true, 'Pause');
        this.scene.resume('Pause');
        this.scene.stop();
      } else this.scene.start('Title');
    };
    const button = (x: number, y: number, width: number, label: string, run: () => void) => {
      const item = sceneButton(this, x, y, width, label, run, 41);
      controls.add(item.group);
      return item;
    };
    const filterButtons = (Object.keys(filters) as Filter[]).map((name, i) =>
      button(273 + i * 113, 32, 106, name, () => {
        filter = name;
        canvas.style.filter = filters[name];
        scan.setVisible(name === 'VHS');
        filterButtons.forEach((item, index) => item.select(index === i));
      }));
    filterButtons[0].select(true);
    const labels = ['♥', '★', '!', 'Logo'];
    const stickerButtons = labels.map((label, i) => button(861 + i * 67, 32, 60, label, () => {
      sticker = sticker === i ? -1 : i;
      stickerButtons.forEach((item, index) => item.select(index === sticker));
      status.setText(sticker < 0 ? 'Drag / arrows to pan   ·   Scroll or + / − to zoom' : 'Click or tap the frame to place a sticker');
    }));
    const undo = () => made.pop()?.destroy();
    button(1165, 32, 113, 'Undo sticker', undo).text.setFontSize(14);

    const capture = () => {
      try {
        const still = document.createElement('canvas');
        still.width = canvas.width;
        still.height = canvas.height;
        const ctx = still.getContext('2d')!;
        ctx.filter = filters[filter] || 'none';
        ctx.drawImage(canvas, 0, 0);
        const link = document.createElement('a');
        link.download = `taytheplayer-${dailyDate()}.png`;
        link.href = still.toDataURL('image/png');
        link.click();
        const thumbnail = document.createElement('canvas');
        thumbnail.width = 256;
        thumbnail.height = Math.round(still.height * 256 / still.width);
        thumbnail.getContext('2d')!.drawImage(still, 0, 0, thumbnail.width, thumbnail.height);
        const save = loadSave();
        recordPhoto(save, { taken: new Date().toISOString(), jpeg: thumbnail.toDataURL('image/jpeg', 0.66) });
        writeSave(save);
        status.setText('PNG downloaded and thumbnail added to Gallery.');
      } catch {
        status.setText('Couldn’t save the photo. Try again.');
      } finally {
        controls.setVisible(true);
        saving = false;
      }
    };
    const saveImage = () => {
      if (saving) return;
      saving = true;
      controls.setVisible(false);
      this.game.events.once(postRender, capture);
    };
    button(W - 240, H - 30, 149, 'Save PNG · S', saveImage);
    button(W - 85, H - 30, 137, 'Back · Esc', back);
    button(756, H - 30, 98, 'Zoom out', () => this.zoom(-0.12));
    button(865, H - 30, 98, 'Zoom in', () => this.zoom(0.12));
    mobilePanel(this, () => 'Photo Mode · Drag to pan or select a sticker and tap the room.');

    target.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (sticker < 0) {
        dragging = { x: p.x, y: p.y, id: p.id };
        return;
      }
      const item = stickers[sticker];
      const decal = this.add.container(p.x, p.y).setDepth(20);
      if (sticker === 2) {
        decal.add(this.add.triangle(-12, 17, 0, 15, 5, 0, 17, 2, 0xa21a69));
        decal.add(this.add.circle(0, 0, 24, 0xa21a69).setStrokeStyle(2, 0xf6add3));
      }
      decal.add(this.add.text(0, 0, item.label, {
        fontFamily: sticker === 3 ? fonts.display : fonts.family,
        fontSize: sticker === 3 ? '30px' : '43px', color: item.color,
        fontStyle: 'bold', stroke: '#381631', strokeThickness: 4, padding: { x: 7, y: 3 },
      }).setOrigin(0.5));
      made.push(decal);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.camera || !dragging || p.id !== dragging.id || !p.isDown) return;
      this.pan(dragging.x - p.x, dragging.y - p.y);
      dragging.x = p.x;
      dragging.y = p.y;
    });
    const endDrag = () => { dragging = undefined; };
    this.input.on('pointerup', endDrag).on('pointerupoutside', endDrag);
    this.input.on('wheel', (_pointer: unknown, _objects: unknown, _x: number, dy: number) => this.zoom(dy < 0 ? 0.12 : -0.12));
    this.input.keyboard?.on('keydown-ESC', back).on('keydown-S', saveImage).on('keydown-Z', undo)
      .on('keydown-PLUS', () => this.zoom(0.15)).on('keydown-MINUS', () => this.zoom(-0.15));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      canvas.style.filter = priorFilter;
      this.game.events.off(postRender, capture);
      data?.restore?.();
      overlays.forEach((key) => this.scene.setVisible(true, key));
    });
  }

  private zoom(delta: number) {
    if (this.camera) this.camera.setZoom(Phaser.Math.Clamp(this.camera.zoom + delta, 0.85, 2.8));
  }

  private pan(dx: number, dy: number) {
    const cam = this.camera;
    if (!cam) return;
    const bounds = cam.getBounds();
    const x = Phaser.Math.Clamp(cam.scrollX + dx / cam.zoom, bounds.left - cam.width / 2, bounds.right - cam.width / 2);
    const y = Phaser.Math.Clamp(cam.scrollY + dy / cam.zoom, bounds.top - cam.height / 2, bounds.bottom - cam.height / 2);
    cam.setScroll(x, y);
  }

  update(_time: number, delta: number) {
    if (!this.arrows) return;
    const { left, right, up, down } = this.arrows;
    this.pan((Number(right.isDown) - Number(left.isDown)) * delta * 0.36,
      (Number(down.isDown) - Number(up.isDown)) * delta * 0.36);
  }
}
