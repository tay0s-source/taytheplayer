import Phaser from 'phaser';

export interface BustStyle { skin: number; hair: number; outfit: number; accent: number; curls?: boolean; scale?: number }

export const TAY_BUST: BustStyle = { skin: 0x8d5a3b, hair: 0x1a1010, outfit: 0x2b2b3a, accent: 0x7b2cff };
export const RYANNA_BUST: BustStyle = { skin: 0x9a6240, hair: 0x2a1610, outfit: 0xffc94a, accent: 0xff3fa4, curls: true };

/** Simple stylized bust (shoulders + head) for cutscenes. Returns a container centered at the shoulders. */
export function bust(scene: Phaser.Scene, x: number, y: number, s: BustStyle): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  g.fillStyle(s.outfit).fillRoundedRect(-70, 0, 140, 120, { tl: 60, tr: 60, bl: 0, br: 0 });
  g.fillStyle(s.accent).fillTriangle(-16, 0, 16, 0, 0, 40);
  g.fillStyle(s.skin).fillRect(-14, -18, 28, 24);
  if (s.curls) {
    g.fillStyle(s.hair);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      g.fillCircle(Math.cos(a) * 40, -56 + Math.sin(a) * 40, 18);
    }
  }
  g.fillStyle(s.skin).fillCircle(0, -56, 36);
  if (!s.curls) g.fillStyle(s.hair).fillEllipse(0, -84, 70, 26);
  g.fillStyle(0x1a0f0f).fillCircle(-12, -58, 3).fillCircle(12, -58, 3);
  g.lineStyle(3, 0x1a0f0f, 0.8).beginPath().arc(0, -46, 10, 0.2, Math.PI - 0.2).strokePath();
  return scene.add.container(x, y, [g]).setScale(s.scale ?? 1);
}
