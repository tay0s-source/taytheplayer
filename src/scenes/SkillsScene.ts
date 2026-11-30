import Phaser from 'phaser';
import { drawCity } from '../ui/backdrop';
import { colors, fonts, hex } from '../ui/theme';
import { sceneButton } from '../ui/sceneButton';
import { menuFocus } from '../ui/menuFocus';
import { returnTo } from '../ui/menuParent';
import { loadSave, writeSave } from '../systems/SaveSystem';
import { branches, buySkill, defaultRanks, earnedSkillPoints, skillTree, spentSkillPoints } from '../systems/skills';
import { mobileControl, mobilePanel } from '../ui/mobileMenus';

export class SkillsScene extends Phaser.Scene {
  constructor() { super('Skills'); }

  create(data?: { parent?: string }) {
    const save = loadSave();
    const { width: W } = this.scale;
    drawCity(this, 'skills', { moon: true });
    this.add.rectangle(W / 2, 360, W, 720, 0x0e1026, 0.94);
    this.add.text(70, 42, 'CHARM SKILLS', { fontFamily: fonts.display, fontSize: '42px', color: '#fff0e2' });
    const balance = this.add.text(W - 70, 53, '', {
      fontFamily: fonts.family, fontSize: '27px', color: hex(colors.gold),
    }).setOrigin(1, 0);
    this.add.text(72, 100, 'Earn 1 skill point for every 150 lifetime STYLE. Train each branch in order. Skills apply on your next attempt.', {
      fontFamily: fonts.family, fontSize: '20px', color: '#d6c7ed',
    });
    const swatches = [colors.magenta, 0x76efd5, colors.gold];
    const rankCards = branches.map((branch, col) => {
      const x = 250 + col * 390;
      const group = skillTree[branch];
      this.add.text(x - 174, 163, group.label.toUpperCase(), {
        fontFamily: fonts.display, fontSize: '25px', color: hex(swatches[col]),
      });
      this.add.rectangle(x, 206, 346, 2, swatches[col], 0.65);
      return group.tiers.map((tier, i) => {
        const y = 241 + i * 89;
        const run = () => {
          if (i !== save.skills[branch]) return;
          const ranks = buySkill(save.skills, save.lifetimeStyle, branch);
          if (ranks === save.skills) return;
          save.skills = ranks;
          writeSave(save);
          paint();
        };
        const card = sceneButton(this, x, y, 346, '', run, 39);
        mobileControl(this, card.group, () => `${card.text.text}\n${tier.detail}`, run);
        this.add.text(x - 171, y + 25, tier.detail, {
          fontFamily: fonts.family, fontSize: '16px', color: '#ded0ed', wordWrap: { width: 344 },
        });
        return { card, run, branch, tier, i };
      });
    });
    const respec = () => {
      if (!spentSkillPoints(save.skills)) return;
      save.skills = defaultRanks();
      writeSave(save);
      paint();
    };
    const back = () => returnTo(this, data?.parent, 'StageSelect');
    const reset = sceneButton(this, 1044, 658, 231, 'Respec all skills', respec, 44);
    const close = sceneButton(this, 156, 658, 171, 'Back · Esc', back, 44);
    const paint = () => {
      const available = earnedSkillPoints(save.lifetimeStyle) - spentSkillPoints(save.skills);
      balance.setText(`${available} SP available`);
      rankCards.flat().forEach(({ card, tier, branch, i }) => {
        const rank = save.skills[branch];
        const state = i < rank ? 'Learned' : i === rank && tier.cost <= available ? tier.cost + ' SP' : tier.cost + ' SP · Locked';
        card.text.setText(`${tier.name}  ·  ${state}`).setFontSize(16);
        card.group.setAlpha(i > rank ? 0.68 : 1);
      });
      reset.group.setAlpha(spentSkillPoints(save.skills) ? 1 : 0.62);
    };
    const navigable = rankCards[0].flatMap((_, row) => rankCards.map((column) => column[row]));
    menuFocus(this, [...navigable, { card: close, run: back }, { card: reset, run: respec }], 3, back);
    mobilePanel(this, () => `Charm Skills · ${balance.text}\nEarn 1 skill point per 150 lifetime STYLE.`);
    paint();
  }
}
