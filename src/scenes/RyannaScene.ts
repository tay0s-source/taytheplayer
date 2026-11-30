import { finalPaths } from '../systems/lateCampaign';
import { openConversation } from '../systems/relationshipMemories';
import Phaser from 'phaser';
import { settings, shakeEnabled } from '../systems/settings';
import { sfx } from '../systems/audio';
import data from '../data/ryanna.json';
import { historyFor } from '../systems/campaignExtras';
import { ryannaRumor } from '../data/rumors';
import { finalOrder } from '../systems/campaign';
import { RyannaData, clampTrust, isGoodEnding, stealthTrust } from '../systems/trust';
import { bust, RYANNA_BUST, tayBust } from '../ui/portraits';
import { colors, fonts, hex } from '../ui/theme';
import { glass } from '../ui/menuArt';
import { softLight } from '../ui/lighting';
import { drawCity, gradientFill } from '../ui/backdrop';
import type { DialogueInit } from './DialogueScene';
import { stages } from '../systems/campaign';
import { loadSave, writeSave } from '../systems/SaveSystem';
import { sceneButton } from '../ui/sceneButton';
import { achievementToast } from '../ui/achievementToast';
import type { Achievement } from '../systems/challenges';

const D = data as unknown as RyannaData;

export interface RyannaState { part: number; trust: number }

/** Final chapter: earn Ryanna's trust across dates, honesty and one stealth twist. */
export class RyannaScene extends Phaser.Scene {
  private st!: RyannaState;
  private bar!: Phaser.GameObjects.Graphics;
  private trustText!: Phaser.GameObjects.Text;
  private her!: ReturnType<typeof bust>;
  private replay = false;
  private parent?: string;

  constructor() { super('Ryanna'); }

  create(init: { fresh?: boolean; replayPart?: number; parent?: string; fromStealth?: {
    bluffs: number; distractions: number; summary?: string; unlocked?: Achievement[];
  } }) {
    const save = loadSave();
    this.parent = init?.parent;
    this.replay = init?.replayPart !== undefined;
    let st = this.registry.get('ryanna') as RyannaState | undefined;
    if (this.replay) {
      const part = init.replayPart!;
      if (save.gallery.ryanna[part] === undefined || !D.parts[part]) {
        this.scene.start('Gallery', { tab: 2, parent: this.parent });
        return;
      }
      st = { part, trust: save.gallery.ryanna[part] };
    } else if (init?.fresh || !st) st = { part: 0, trust: clampTrust(D.startTrust + (save.finalChoice ? finalPaths[save.finalChoice].trust : 0) + historyFor(save.gossip, finalOrder).trust) };
    if (!st) return;
    this.st = st;
    let stealthNote = '';
    if (init?.fromStealth) {
      const d = stealthTrust(D, init.fromStealth.bluffs, init.fromStealth.distractions);
      st.trust = clampTrust(st.trust + d);
      st.part = D.parts.findIndex((p) => p.type === 'stealth') + 1;
      stealthNote = d > 0 ? 'You kept it clean. Trust +' + d : `She heard about the lies and tricks. Trust ${d}`;
      if (init.fromStealth.summary) stealthNote += '\n' + init.fromStealth.summary;
    }
    if (!this.replay) this.registry.set('ryanna', st);

    if (st.part >= D.parts.length) {
      this.scene.start('Ending', { good: isGoodEnding(D, st.trust), trust: st.trust });
      return;
    }
    if (!this.replay && save.gallery.ryanna[st.part] === undefined) {
      save.gallery.ryanna[st.part] = st.trust;
      writeSave(save);
    }
    const part = D.parts[st.part];
    this.drawBackdrop(part.scene ?? 'party');

    glass(this, this.scale.width / 2, 42, 472, 65, colors.gold, 14).setDepth(29);
    this.bar = this.add.graphics().setDepth(30);
    this.trustText = this.add.text(this.scale.width / 2, 26, '', {
      fontFamily: fonts.family, fontSize: settings.largeText ? '22px' : '18px', fontStyle: 'bold', color: hex(colors.gold),
    }).setOrigin(0.5).setDepth(30);
    this.drawTrust();

    bust(this, 380, 295, { ...tayBust(save.look), scale: 1.35 });
    this.her = bust(this, 900, 295, { ...RYANNA_BUST, scale: 1.35 }, true);
    if (!settings.reducedMotion) this.tweens.add({ targets: this.her, y: 289, yoyo: true, repeat: -1, duration: 1600, ease: 'Sine.InOut' });

    const { width: W, height: H } = this.scale;
    const card = this.add.container(0, 0).setDepth(40);
    card.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.6));
    card.add(glass(this, W / 2, H / 2, 880, part.type === 'stealth' ? 342 : 234, colors.magenta, 18, true));
    card.add(this.add.text(W / 2, H / 2 - 40, part.title, {
      fontFamily: fonts.display, fontSize: '38px', fontStyle: 'bold', color: hex(colors.magenta),
    }).setOrigin(0.5));
    const sub = stealthNote || part.intro || '';
    card.add(this.add.text(W / 2, H / 2 + 40, sub, {
      fontFamily: fonts.family, fontSize: '20px', color: '#ffffff', align: 'center', wordWrap: { width: 760 },
    }).setOrigin(0.5));

    let begun = false;
    const begin = () => {
      if (begun) return;
      begun = true;
      this.tweens.add({ targets: card, alpha: 0, duration: 400, onComplete: () => card.destroy() });
      if (part.type === 'stealth') {
        if (this.replay) this.scene.start('Gallery', { tab: 2, parent: this.parent });
        else this.scene.start('Room', { stageId: part.stageId });
      }
      else this.talk();
    };
    if (part.type === 'stealth') {
      card.add(sceneButton(this, W / 2, H / 2 + 130, 236, this.replay ? 'Gallery  ·  Enter' : 'Go  ·  Enter', begin).group);
      this.input.keyboard?.once('keydown-ENTER', begin);
      this.input.gamepad?.on('down', (_pad: unknown, b: Phaser.Input.Gamepad.Button) => { if (b.index === 0) begin(); });
    } else {
      this.time.delayedCall(stealthNote ? 2600 : 1600, begin);
    }
    if (init?.fromStealth?.unlocked) achievementToast(this, init.fromStealth.unlocked);
    const back = () => {
      if (this.scene.isActive('Dialogue')) return;
      this.scene.start(this.replay ? 'Gallery' : 'StageSelect', this.replay ? { tab: 2, parent: this.parent } : undefined);
    };
    this.input.keyboard?.on('keydown-ESC', back);
    sceneButton(this, W - 117, H - 51, 189, this.replay ? 'Gallery' : 'City map', back).group.setDepth(41);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      sfx.setMusic('calm');
      if (this.scene.isActive('Dialogue')) this.scene.stop('Dialogue');
    });
  }

  private talk() {
    sfx.setMusic('calm', true);
    const part = D.parts[this.st.part];
    const source = part.convo!;
    const choice = loadSave().finalChoice;
    const path = this.st.part === 0 && choice ? finalPaths[choice] : undefined;
    const first = source.nodes[source.start];
    const script = path ? { ...source, nodes: { ...source.nodes, [source.start]: {
      ...first, choices: first.choices.map((item, index) => index === 0 ? { ...item, text: path.reply } : item),
    } } } : source;
    const rumor = this.st.part === 0 && !this.replay ? ryannaRumor(historyFor(loadSave().gossip, finalOrder).trust) : '';
    const convo = rumor ? { ...script, nodes: { ...script.nodes, [script.start]: {
      ...script.nodes[script.start], text: rumor + ' ' + script.nodes[script.start].text,
    } } } : script;
    const init: DialogueInit = {
      speaker: 'Ryanna',
      portrait: RYANNA_BUST,
      tay: tayBust(loadSave().look),
      leaveHint: this.replay ? 'Gallery' : 'Walk away',
      convo: openConversation(convo, path?.line ?? ''),
      onChoice: (c) => {
        this.st.trust = clampTrust(this.st.trust + c.charm);
        this.drawTrust();
        this.react(c.charm);
        sfx.play(c.charm > 0 ? 'charm' : c.charm < 0 ? 'oops' : 'select');
        if (c.charm > 0) sfx.bark(c.charm >= 15 ? 'giggle' : 'sigh', stages.find((stage) => stage.reach)?.woman.voice);
      },
      onEnd: (finished) => {
        if (this.replay) { this.scene.start('Gallery', { tab: 2, parent: this.parent }); return; }
        if (!finished) { this.time.delayedCall(500, () => this.talk()); return; }
        this.st.part++;
        this.registry.set('ryanna', this.st);
        this.cameras.main.fadeOut(500, 0, 0, 0);
        this.time.delayedCall(520, () => this.scene.restart({}));
      },
    };
    this.scene.launch('Dialogue', init);
    this.scene.bringToTop('Dialogue');
  }

  private react(delta: number) {
    const x = this.her.x, y = this.her.y - 120;
    this.her.express(delta > 0 ? 'smile' : delta < 0 ? 'hurt' : 'neutral');
    if (delta > 0) {
      for (let i = 0; i < Math.ceil(delta / 4); i++) {
        const h = this.add.text(x + Phaser.Math.Between(-40, 40), y, '♥', {
          fontFamily: fonts.family, fontSize: '28px', color: hex(colors.magenta),
        }).setOrigin(0.5).setDepth(25);
        this.tweens.add({ targets: h, y: y - 80, alpha: 0, duration: 1000, delay: i * 80, onComplete: () => h.destroy() });
      }
    } else if (delta < 0) {
      const t = this.add.text(x, y, delta <= -10 ? '💔' : '...', { fontSize: '40px' }).setOrigin(0.5).setDepth(25);
      this.tweens.add({ targets: t, y: y - 40, alpha: 0, duration: 1200, onComplete: () => t.destroy() });
      if (shakeEnabled()) this.cameras.main.shake(150, 0.004);
      if (!settings.reducedMotion) this.tweens.add({ targets: this.her, x: x + 30, duration: 200, yoyo: true });
    }
  }

  private drawTrust() {
    const W = this.scale.width, w = 420, x = W / 2 - w / 2, y = 44;
    const goal = D.goodEndingTrust / 100;
    this.bar.clear()
      .fillStyle(0x000000, 0.6).fillRoundedRect(x - 3, y - 3, w + 6, 20, 6)
      .fillStyle(colors.gold, 1).fillRoundedRect(x, y, (this.st.trust / 100) * w, 14, 4)
      .fillStyle(0xffffff, 0.9).fillRect(x + goal * w - 1, y - 6, 3, 26);
    this.trustText.setText(`RYANNA'S TRUST  ${Math.round(this.st.trust)}%`);
  }

  private drawBackdrop(kind: string) {
    const { width: W, height: H } = this.scale;
    if (kind === 'gallery') {
      gradientFill(this, 0, 0, W, H, [0x21182f, 0x362344, 0x5c3d59, 0x3c233f]);
      gradientFill(this, 0, 345, W, H - 345, [0x26192f, 0x281830, 0x382142, 0x321e37]);
      const g = this.add.graphics();
      g.fillStyle(0x7a4968).fillRect(0, 339, W, 4).fillStyle(0x130f24).fillRect(0, 343, W, 7);
      for (let x = -180; x < W + 190; x += 118) {
        g.lineStyle(1, 0xa880a0, 0.23).lineBetween(640 + (x - 640) * 0.58, 350, x, H);
      }
      for (const y of [373, 416, 480, 571]) g.lineStyle(1, 0x38233c, 0.62).lineBetween(0, y, W, y);
      const frames = [[117, 158, 142, 142, 0x8570b8], [549, 122, 182, 177, 0xcf658a], [1023, 158, 142, 142, 0x629b9e]];
      for (const [x, y, w, h, tint] of frames) {
        g.fillStyle(0x160e26, 0.55).fillRoundedRect(x - 10, y - 8, w + 24, h + 23, 5);
        g.fillStyle(0x856176).fillRect(x - 7, y - 7, w + 14, h + 14);
        g.fillStyle(0xead1ac).fillRect(x - 4, y - 4, w + 8, h + 8);
        g.fillStyle(0x38264c).fillRect(x, y, w, h);
        g.fillStyle(tint, 0.87).fillTriangle(x + 7, y + h - 12, x + w * 0.57, y + 19, x + w - 8, y + h - 10);
        g.fillStyle(0xe1a786, 0.87).fillCircle(x + w * 0.47, y + h * 0.49, w * 0.19);
        g.lineStyle(2, 0xffddb3, 0.68).lineBetween(x + 11, y + h - 23, x + w - 13, y + 13);
        g.fillStyle(0x211628).fillRoundedRect(x + w / 2 - 31, y - 31, 62, 8, 3);
        g.fillStyle(0xffcb8d).fillRect(x + w / 2 - 25, y - 24, 50, 2);
        this.add.image(x + w / 2, y + 25, softLight(this, 0xffad82)).setDisplaySize(w + 145, h + 104)
          .setAlpha(0.22).setBlendMode(Phaser.BlendModes.ADD);
      }
      return;
    }

    drawCity(this, kind === 'dinner' ? 'ryanna-dinner' : 'ryanna-balcony', { moon: true });
    if (kind === 'dinner') {
      const wall = [0x38304f, 0x4b2846, 0x291b37, 0x38203b] as const;
      gradientFill(this, 0, 0, 444, H, wall);
      gradientFill(this, 836, 0, 444, H, wall);
      gradientFill(this, 444, 0, 392, 85, wall);
    }
    const g = this.add.graphics();
    if (kind === 'dinner') {
      g.fillStyle(0xa6807b).fillRect(438, 84, 404, 4).fillRect(438, 84, 4, 278).fillRect(838, 84, 4, 278);
      g.fillStyle(0x9b6c7e, 0.55).fillRect(636, 85, 3, 276);
      g.fillStyle(0x24152e).fillRect(0, 360, W, H - 360);
      g.fillStyle(0x2a182f).fillEllipse(640, 448, 506, 112);
      g.fillStyle(0x6c414f).fillEllipse(640, 435, 494, 100);
      g.lineStyle(2, 0xcd9b7a, 0.63).strokeEllipse(640, 434, 491, 97);
      for (const x of [583, 697]) {
        g.fillStyle(0x41273d).fillEllipse(x, 410, 40, 12);
        g.fillStyle(0xf2dab7).fillRoundedRect(x - 5, 372, 10, 39, 3);
        const light = this.add.image(x, 367, softLight(this, 0xffad65)).setDisplaySize(108, 96).setBlendMode(Phaser.BlendModes.ADD);
        const flame = this.add.ellipse(x, 367, 8, 14, 0xffca78);
        this.tweens.add({ targets: [flame, light], alpha: 0.64, duration: 270 + x % 35, repeat: -1, yoyo: true });
      }
    } else {
      g.fillStyle(0x2b1b3e).fillRect(0, 380, W, H - 380);
      g.fillStyle(0x785071).fillRect(0, 379, W, 7).fillStyle(0xd59c9d).fillRect(0, 377, W, 2);
      for (let x = 36; x < W; x += 96) g.fillStyle(0x412645).fillRect(x, 387, 3, H - 387);
    }
  }
}
