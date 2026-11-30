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
import { ownKey } from '../ui/playerKeys';
import { returnTo } from '../ui/menuParent';
import { unlockedSystems } from '../systems/unlocks';

const tabs = ['Cuddle cards', 'Results', 'Ryanna', 'Endings', 'Photos', 'His side'];
type Moment = { label: string; play?: () => void };

export class GalleryScene extends Phaser.Scene {
  constructor() { super('Gallery'); }

  create(data?: { tab?: number; cutaway?: string; parent?: string }) {
    const { width: W } = this.scale;
    const save = loadSave();
    const canCuddle = unlockedSystems(save).has('cuddle');
    const visibleTabs = tabs.map((_, i) => i).filter((i) => i !== 0 || canCuddle);
    const tab = data?.tab !== undefined && visibleTabs.includes(data.tab) ? data.tab : visibleTabs[0];
    const parent = data?.parent;
    const back = () => returnTo(this, parent);
    const backLabel = parent ? 'Phone · Esc' : 'Title · Esc';
    if (canCuddle && save.finalChoice !== 'quit' && data?.cutaway && save.gallery.cuddles.includes(data.cutaway)) {
      const talk = (script as Record<string, { pillowTalk: PillowTalk }>)[data.cutaway]?.pillowTalk;
      if (talk) {
        cutawayCard(this, talk.cutaway);
        const back = () => this.scene.restart({ tab, parent });
        sceneButton(this, W / 2, 605, 226, 'Gallery  ·  Esc', back).group.setDepth(51);
        this.input.keyboard?.on('keydown-ESC', ownKey(back)).on('keydown-ENTER', ownKey(back));
        this.input.gamepad?.on('down', (_pad: unknown, b: Phaser.Input.Gamepad.Button) => { if (b.index <= 1) back(); });
        return;
      }
    }
    drawCity(this, 'scene-gallery', { moon: true });
    glass(this, W / 2, 360, 970, 579, colors.magenta, 18);
    this.add.text(W / 2, 114, 'GALLERY', { fontFamily: fonts.display, fontSize: '44px', color: '#ffe5d6' }).setOrigin(0.5);
    const changeTab = (next: number) => this.scene.restart({ tab: next, parent });
    const stepTab = (step: number) => changeTab(visibleTabs[
      (visibleTabs.indexOf(tab) + step + visibleTabs.length) % visibleTabs.length
    ]);
    visibleTabs.forEach((i, position) => {
      const x = W / 2 + (position - (visibleTabs.length - 1) / 2) * 155;
      const button = menuCard(this, x, 183, 146, 53, { label: tabs[i], accent: colors.gold });
      button.select(i === tab);
      button.group.on('pointerup', () => { if (i !== tab) changeTab(i); });
    });
    if (tab === 4) {
      if (!save.photos.length) this.add.text(W / 2, 342, 'Saved Photo Mode snapshots appear here.', {
        fontFamily: fonts.family, fontSize: '22px', color: '#ead9ef',
      }).setOrigin(0.5);
      const loaded: string[] = [];
      const pending: HTMLImageElement[] = [];
      save.photos.forEach(({ taken, jpeg }, i) => {
        const x = 321 + (i % 4) * 213, y = 278 + Math.floor(i / 4) * 111;
        const key = `photo-${i}-${taken}`;
        this.add.rectangle(x, y, 171, 96, 0x25182f).setStrokeStyle(2, 0x805790);
        const image = new Image();
        pending.push(image);
        image.onload = () => {
          this.textures.addImage(key, image);
          loaded.push(key);
          this.add.image(x, y, key).setDisplaySize(167, 92);
        };
        image.src = jpeg;
      });
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        pending.forEach((image) => { image.onload = null; });
        loaded.forEach((key) => this.textures.remove(key));
      });
      sceneButton(this, W / 2, 610, 192, backLabel, back);
      this.input.keyboard?.on('keydown-LEFT', ownKey(() => stepTab(-1))).on('keydown-RIGHT', ownKey(() => stepTab(1)))
        .on('keydown-ESC', ownKey(back));
      this.input.gamepad?.on('down', (_pad: unknown, b: Phaser.Input.Gamepad.Button) => {
        if (b.index === 14) stepTab(-1);
        if (b.index === 15) stepTab(1);
        if (b.index === 1) back();
      });
      return;
    }
    const { cuddles, results, endings } = save.gallery;
    const ending = (good: boolean, title: string): Moment => {
      const trust = endings[good ? 'good' : 'quiet'];
      return {
        label: title + (save.endingChoices[good ? 'good' : 'quiet'] === 'honest' ? ' · As you are' : save.endingChoices[good ? 'good' : 'quiet'] === 'quit' ? ' · Walk away' : ''),
        play: trust !== undefined || (good && save.endingSeen)
          ? () => this.scene.start('Ending', { good, trust, replay: true, parent }) : undefined,
      };
    };
    const lists: Moment[][] = [
      roomStages.map((s) => ({
        label: `${s.woman.name} · ${s.name}`,
        play: save.finalChoice !== 'quit' && cuddles.includes(s.id) ? () => this.scene.restart({ tab, cutaway: s.id, parent }) : undefined,
      })),
      roomStages.map((s) => {
        const result = results[s.id];
        return { label: s.name, play: result ? () => this.scene.start('Results', { ...result, replay: true, parent }) : undefined };
      }),
      ryanna.parts.map((part, i) => ({
        label: part.title, play: save.gallery.ryanna[i] !== undefined
          ? () => this.scene.start('Ryanna', { replayPart: i, parent }) : undefined,
      })),
      [ending(true, 'The Honest Ending'), ending(false, 'The Quiet Ending'), {
        label: 'First Light', play: endings.rooftop !== undefined
          ? () => this.scene.start('Rooftop', { replay: true, parent }) : undefined,
      }],
      [],
      roomStages.map((stage) => {
        const run = save.replays[stage.id];
        return { label: stage.name, play: run ? () => {
          this.scene.pause();
          this.scene.launch('Replay', { stageId: stage.id, run, parent: 'Gallery' });
          this.scene.bringToTop('Replay');
        } : undefined };
      }),
    ];
    const moments = lists[tab] ?? lists[0];
    let selected = Math.max(0, moments.findIndex((m) => !!m.play));
    const twoColumns = moments.length > 7;
    const rows = moments.map(({ label, play }, i) => {
      const x = twoColumns ? 428 + Math.floor(i / 6) * 426 : W / 2;
      const y = 248 + (twoColumns ? i % 6 : i) * 52;
      const row = menuCard(this, x, y, twoColumns ? 400 : 809, 45, {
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
    sceneButton(this, W / 2, 610, 192, backLabel, back);
    this.input.keyboard?.on('keydown-LEFT', ownKey(() => stepTab(-1))).on('keydown-RIGHT', ownKey(() => stepTab(1)))
      .on('keydown-UP', () => move(-1)).on('keydown-DOWN', () => move(1)).on('keydown-ENTER', ownKey(play)).on('keydown-ESC', ownKey(back));
    this.input.gamepad?.on('down', (_pad: unknown, b: Phaser.Input.Gamepad.Button) => {
      if (b.index === 12) move(-1);
      if (b.index === 13) move(1);
      if (b.index === 14) stepTab(-1);
      if (b.index === 15) stepTab(1);
      if (b.index === 0) play();
      if (b.index === 1) back();
    });
    paint();
  }
}
