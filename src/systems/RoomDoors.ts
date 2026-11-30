import Phaser from 'phaser';
import { dist, segmentRectT, type Rect, type Vec } from './detection';
import { doorRect, doorTransmission, type DoorData } from './doors';
import { colors } from '../ui/theme';

interface RoomDoor extends Vec {
  data: DoorData;
  rect: Rect;
  open: boolean;
  body: Phaser.Physics.Arcade.StaticBody;
  art: Phaser.GameObjects.Graphics;
}

function distanceTo(p: Vec, r: Rect) {
  return Math.hypot(Math.max(r.x - p.x, 0, p.x - r.x - r.w), Math.max(r.y - p.y, 0, p.y - r.y - r.h));
}

export class RoomDoors {
  readonly doors: RoomDoor[];
  readonly solids: Phaser.Physics.Arcade.StaticGroup;
  private readonly autoClose = new Map<RoomDoor, Vec>();

  constructor(scene: Phaser.Scene, data: readonly DoorData[], private blockers: Rect[],
    private occupants: () => Vec[], private creak: (at: Vec, player: boolean) => void) {
    this.solids = scene.physics.add.staticGroup();
    this.doors = data.map((entry) => {
      const rect = doorRect(entry);
      const panel = scene.add.rectangle(entry.x, entry.y, rect.w, rect.h).setVisible(false);
      this.solids.add(panel);
      const door = {
        x: entry.x, y: entry.y, data: entry, rect, open: entry.startOpen,
        body: panel.body as Phaser.Physics.Arcade.StaticBody, art: scene.add.graphics().setDepth(5.9),
      };
      this.setOpen(door, entry.startOpen);
      return door;
    });
  }

  near(point: Vec) {
    return this.doors.filter((door) => distanceTo(point, door.rect) <= 42)
      .sort((a, b) => distanceTo(point, a.rect) - distanceTo(point, b.rect))[0];
  }

  toggle(door: RoomDoor) {
    if (door.open && !this.canClose(door)) return false;
    this.autoClose.delete(door);
    this.setOpen(door, !door.open);
    if (door.data.creaky) this.creak(door, true);
    return true;
  }

  private canClose(door: RoomDoor) {
    return this.occupants().every((actor) => distanceTo(actor, door.rect) > 23);
  }

  follow(actor: Vec, next: Vec, closeBehind = false) {
    const length = dist(actor, next);
    if (!length) return;
    const ahead = { x: actor.x + (next.x - actor.x) * 44 / length, y: actor.y + (next.y - actor.y) * 44 / length };
    for (const door of this.doors) {
      if (door.open || segmentRectT(actor, ahead, door.rect) === null) continue;
      this.setOpen(door, true);
      if (closeBehind) this.autoClose.set(door, actor);
      if (door.data.creaky) this.creak(door, false);
    }
  }

  update() {
    for (const [door, actor] of this.autoClose) {
      if (distanceTo(actor, door.rect) < 52 || !this.canClose(door)) continue;
      this.autoClose.delete(door);
      this.setOpen(door, false);
      if (door.data.creaky) this.creak(door, false);
    }
  }

  transmission(from: Vec, to: Vec) {
    return doorTransmission(from, to, this.doors.filter((door) => !door.open).map((door) => door.data));
  }

  private setOpen(door: RoomDoor, open: boolean) {
    door.open = open;
    door.body.enable = !open;
    const index = this.blockers.indexOf(door.rect);
    if (index >= 0 && open) this.blockers.splice(index, 1);
    if (index < 0 && !open) this.blockers.push(door.rect);
    const { x, y, w, h } = door.rect;
    const vertical = door.data.orientation === 'vertical';
    const art = door.art.clear();
    if (open) {
      art.fillStyle(0x281831, 0.19).fillRect(x, y, w, h);
      art.lineStyle(1, colors.lavender, 0.36).strokeRect(x, y, w, h);
      art.fillStyle(0x925b6a).fillRect(x, y, vertical ? 31 : 12, vertical ? 12 : 31);
      art.lineStyle(2, colors.teal, 0.7).lineBetween(vertical ? x + 2 : x + w - 2, vertical ? y + h - 2 : y + 2, x + w - 2, y + h - 2);
      return;
    }
    art.fillStyle(0x281831).fillRect(x, y, w, h);
    art.lineStyle(2, colors.lavender, 0.55).strokeRect(x, y, w, h);
    art.fillStyle(0x925b6a).fillRect(x + 3, y + 3, w - 6, h - 6);
    art.lineStyle(2, 0x462642).strokeRect(x + 6, y + 6, w - 12, h - 12);
    art.fillStyle(colors.gold).fillCircle(vertical ? x + w / 2 : x + w - 13, vertical ? y + h - 13 : y + h / 2, 4);
  }
}
