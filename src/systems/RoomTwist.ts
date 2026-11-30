import Phaser from 'phaser';
import type { StageData } from '../data/types';
import type { Husband } from '../entities/Husband';
import type { Tay } from '../entities/Tay';
import { colors, fonts } from '../ui/theme';
import { sfx } from './audio';
import { dist, hasLineOfSight, inCone, rayClearFraction, segmentRectT, type Rect, type Vec } from './detection';
import { beatMs, beatPhase, byStove, cameraSuspicion, drillAt, mirrorSight, onBeat, smokeAt, stove, studioMirror, webcam } from './stageTwists';

export class RoomTwist {
  private elapsed = 0;
  private tick = -1;
  private alarm = false;
  private smoke?: Rect;
  private lastSmell = -6000;
  private cameraFacing = Math.PI;
  private unplugged = false;
  private readonly floor: Phaser.GameObjects.Graphics;
  status!: Phaser.GameObjects.Text;
  chat = 0;
  flash = false;
  thermal = false;

  constructor(scene: Phaser.Scene, readonly kind: NonNullable<StageData['twist']>, private blockers: Rect[]) {
    this.floor = scene.add.graphics().setDepth(6.15);
  }

  createStatus(scene: Phaser.Scene) {
    this.status = scene.add.text(640, 111, '', {
      fontFamily: fonts.family, fontSize: '19px', color: '#fff2de', backgroundColor: '#181327',
      padding: { x: 10, y: 5 }, align: 'center',
    }).setOrigin(0.5).setDepth(34);
  }

  reflected(from: Vec, to: Vec, facing: number, range: number, half: number) {
    return this.kind === 'salsa' && mirrorSight(from, to, facing, range, half, this.blockers);
  }

  obscured(from: Vec, to: Vec) { return !!this.smoke && segmentRectT(from, to, this.smoke) !== null; }
  masks(point: Vec) { return this.kind === 'kitchen' && byStove(point); }
  quietStep() { return this.kind === 'salsa' && onBeat(this.elapsed); }
  scent(point: Vec, husband: Husband) {
    return this.kind === 'kitchen' && !husband.offMap && !byStove(point) && dist(husband, point) < 350;
  }

  cameraAction(tay: Tay, husband: Husband) {
    if (this.kind !== 'stream' || dist(tay, webcam) > 62 || this.unplugged) return '';
    return husband.offMap || dist(husband, webcam) > 150 && !husband.canSee(webcam) ? 'Adjust webcam' : '';
  }

  useCamera(unplug: boolean) {
    if (unplug) this.unplugged = true;
    else this.cameraFacing = 0;
    sfx.play('move');
  }

  update(elapsed: number, delta: number, homeTime: number, tay: Tay, husband: Husband, caught: () => void) {
    this.elapsed = elapsed;
    const g = this.floor.clear();
    let line = '';
    if (this.kind === 'salsa') {
      const phase = beatPhase(elapsed);
      const beat = Math.floor(elapsed / beatMs);
      if (beat !== this.tick) sfx.studioBeat(beat);
      this.tick = beat;
      g.lineStyle(7, 0xb5eaff, 0.85).lineBetween(studioMirror.left, studioMirror.y, studioMirror.right, studioMirror.y);
      g.lineStyle(2, colors.gold, 0.65 * (1 - phase)).strokeCircle(720, 205, 26 + phase * 24);
      if (!husband.offMap) {
        g.lineStyle(2, 0xb5eaff, 0.42);
        for (let x = studioMirror.left; x <= studioMirror.right; x += 24) {
          const hit = { x, y: studioMirror.y };
          if (!husband.canSee(hit)) continue;
          const dx = x - husband.x, dy = husband.y - studioMirror.y;
          const traveled = Math.hypot(dx, dy);
          const tail = Math.max(0, husband.sightRange - traveled) / Math.max(1, traveled);
          const reflected = { x: x + dx * tail, y: studioMirror.y + dy * tail };
          const fraction = rayClearFraction(hit, reflected, this.blockers);
          g.lineBetween(x, studioMirror.y, x + (reflected.x - x) * fraction, studioMirror.y + (reflected.y - studioMirror.y) * fraction);
        }
      }
      line = phase < 0.2 ? 'On beat · Quiet steps' : 'Studio beat';
    } else if (this.kind === 'kitchen') {
      const pulse = Math.floor(elapsed / 410);
      if (pulse !== this.tick) sfx.panSizzle(Math.max(0, 1 - dist(tay, stove) / 235));
      this.tick = pulse;
      this.smoke = smokeAt(elapsed);
      g.lineStyle(2, 0xffb771, 0.42).strokeCircle(stove.x, stove.y, 125);
      if (this.smoke) for (let i = 0; i < 5; i++) {
        g.fillStyle(0xc0bacb, 0.17).fillEllipse(this.smoke.x + 53 + Math.sin(elapsed / 450 + i) * 24, this.smoke.y + 16 + i * 12, 71, 42);
      }
      if (!husband.offMap && !byStove(tay) && dist(husband, tay) < 108 && elapsed - this.lastSmell > 5500) {
        this.lastSmell = elapsed;
        husband.findClue('Someone smells like rehearsal cologne.');
        husband.distractTo(tay);
      }
      line = byStove(tay) ? 'Sizzle covers your scent and steps' : this.smoke ? 'Kitchen smoke blocks sight' : 'Bernard can smell nearby visitors';
    } else if (this.kind === 'drill') {
      const drill = drillAt(homeTime);
      this.thermal = !husband.offMap && drill.alarm;
      this.flash = this.thermal && drill.flash;
      if (this.thermal && !this.alarm) {
        sfx.play('alert');
        husband.sweep();
      }
      this.alarm = this.thermal;
      line = this.thermal ? 'Fire drill · Thermal sweep · Shut a door' : 'Fire drill standing by';
    } else if (this.kind === 'stream') {
      if (!this.unplugged) {
        const edge = (angle: number) => {
          const end = { x: webcam.x + Math.cos(angle) * 365, y: webcam.y + Math.sin(angle) * 365 };
          const f = rayClearFraction(webcam, end, this.blockers);
          return { x: webcam.x + (end.x - webcam.x) * f, y: webcam.y + (end.y - webcam.y) * f };
        };
        g.fillStyle(0xb695ff, 0.16).beginPath().moveTo(webcam.x, webcam.y);
        for (let i = 0; i <= 12; i++) {
          const p = edge(this.cameraFacing - 0.46 + i * 0.92 / 12);
          g.lineTo(p.x, p.y);
        }
        g.closePath().fillPath();
      }
      g.fillStyle(0x252137).fillRoundedRect(webcam.x - 10, webcam.y - 7, 20, 14, 4);
      g.fillStyle(this.unplugged ? 0x72728b : colors.magenta)
        .fillCircle(webcam.x + Math.cos(this.cameraFacing) * 6, webcam.y, 4);
      this.chat = cameraSuspicion(this.chat, !this.unplugged && !tay.hidden
        && inCone(webcam, this.cameraFacing, tay, 365, 0.46) && hasLineOfSight(webcam, tay, this.blockers), delta);
      const reaction = this.chat >= 65 ? 'clip it!!' : this.chat >= 20 ? 'is that the tutorial guy?' : 'plant cam when';
      line = this.unplugged ? 'Webcam offline · Chat is discussing the plant' : `LIVE chat  ${Math.round(this.chat)}% · ${reaction}`;
      if (this.chat >= 100 && !husband.offMap) { this.chat = 38; caught(); }
    } else line = 'Security detail · Grant reports sightings to Vance';
    if (this.status.text !== line) this.status.setText(line);
  }
}
