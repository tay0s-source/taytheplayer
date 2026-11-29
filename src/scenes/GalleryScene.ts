import Phaser from 'phaser';
import script from '../data/dialogue.json';
import ryanna from '../data/ryanna.json';
import type { PillowTalk } from '../data/types';
import { roomStages } from '../systems/campaign';
import { loadSave } from '../systems/SaveSystem';
import { drawCity } from '../ui/backdrop';
import { cutawayCard } from '../ui/cutawayCard';
import { glass, menuCard } from '../ui/menuArt';
import { sceneButton } from '../ui/sceneButton';
import { colors, fonts } from '../ui/theme';

const tabs = ['Cuddle cards', 'Results', 'Ryanna', 'Endings'];
type Moment = { label: string; play?: () => void };

export class GalleryScene extends Phaser.Scene {
  constructor() { super('Gallery'); }

  create(data?: { tab?: number; cutaway?: string }) {
    const { width: W } = this.scale;
    const save = loadSave();
    const tab = data?.tab ?? 0;
    if (data?.cutaway && save.gallery.cuddles.includes(data.cutaway)) {
      const talk = (script as Record<string, { pillowTalk: PillowTalk }>)[data.cutaway]?.pillowTalk;
      if (talk) {
        cutawayCard(this, talk.cutaway);
        const back = () => this.scene.restart({ tab });
        sceneButton(this, W / 2, 605, 226, 'Gallery  ·  Esc', back).group.setDepth(51);
        this.input.keyboard?.on('keydown-ESC', back).on('keydown-ENTER', back);
        this.input.gamepad?.on('down', (_pad: unknown, b: Phaser.Input.Gamepad.Button) => { if (b.index <= 1) back(); });
        return;
      }
    }
    drawCity(this, 'scene-gallery', { moon: true });
    glass(this, W / 2, 360, 970, 579, colors.magenta, 18);
    this.add.text(W / 2, 114, 'GALLERY', { fontFamily: fonts.display, fontSize: '44px', color: '#ffe5d6' }).setOrigin(0.5);
    const changeTab = (next: number) => this.scene.restart({ tab: (next + tabs.length) % tabs.length });
    tabs.forEach((label, i) => {
      const button = menuCard(this, 301 + i * 226, 183, 205, 53, { label, accent: colors.gold });
      button.select(i === tab);
      button.group.on('pointerup', () => { if (i !== tab) changeTab(i); });
    });
    const { cuddles, results, endings } = save.gallery;
    const ending = (good: boolean, title: string): Moment => {
      const trust = endings[good ? 'good' : 'quiet'];
      return {
        label: title,
        play: trust !== undefined || (good && save.endingSeen)
          ? () => this.scene.start('Ending', { good, trust, replay: true }) : undefined,
      };
    };
    const lists: Moment[][] = [
      roomStages.map((s) => ({
        label: `${s.woman.name} · ${s.name}`,
        play: cuddles.includes(s.id) ? () => this.scene.restart({ tab, cutaway: s.id }) : undefined,
      })),
      roomStages.map((s) => {
        const result = results[s.id];
        return { label: s.name, play: result ? () => this.scene.start('Results', { ...result, replay: true }) : undefined };
      }),
      ryanna.parts.map((part, i) => ({
        label: part.title, play: save.gallery.ryanna[i] !== undefined
          ? () => this.scene.start('Ryanna', { replayPart: i }) : undefined,
      })),
      [ending(true, 'The Honest Ending'), ending(false, 'The Quiet Ending')],
    ];
    const moments = lists[tab];
    let selected = Math.max(0, moments.findIndex((m) => !!m.play));
    const rows = moments.map(({ label, play }, i) => {
      const row = menuCard(this, W / 2, 248 + i * 52, 809, 45, {
        label: `${label}   ·   ${play ? 'Replay' : 'Locked'}`, left: true, fontSize: 20, accent: colors.gold,
      });
      if (!play) row.group.setAlpha(0.72);
      row.group.on('pointerover', () => { selected = i; paint(); })
        .on('pointerup', () => { selected = i; paint(); play?.(); });
      return row;
    });
    const paint = () => rows.forEach((row, i) => row.select(i === selected));
    const move = (direction: number) => {
      selected = (selected + direction + moments.length) % moments.length;
      paint();
    };
    const play = () => moments[selected].play?.();
    const back = () => this.scene.start('Title');
    sceneButton(this, W / 2, 610, 192, 'Title  ·  Esc', back);
    this.input.keyboard?.on('keydown-LEFT', () => changeTab(tab - 1)).on('keydown-RIGHT', () => changeTab(tab + 1))
      .on('keydown-UP', () => move(-1)).on('keydown-DOWN', () => move(1)).on('keydown-ENTER', play).on('keydown-ESC', back);
    this.input.gamepad?.on('down', (_pad: unknown, b: Phaser.Input.Gamepad.Button) => {
      if (b.index === 12) move(-1);
      if (b.index === 13) move(1);
      if (b.index === 14) changeTab(tab - 1);
      if (b.index === 15) changeTab(tab + 1);
      if (b.index === 0) play();
      if (b.index === 1) back();
    });
    paint();
  }
}
