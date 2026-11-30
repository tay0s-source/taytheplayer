import type Phaser from 'phaser';
import type { Level } from '../systems/detection';
import type { PropKind } from '../systems/socialStealth';
import { propNames } from '../systems/socialStealth';
import { detectionColor } from './detectionPalette';
import { setIconImage } from './icons';
import { colors, hex } from './theme';

const propIcons: Record<PropKind, string> = {
  apron: 'wardrobe', toolbox: 'basket', gymBag: 'weights', clipboard: 'talk',
  pizza: 'pizza', brush: 'spark', headset: 'speaker', flowers: 'heart', rose: 'heart', mask: 'eye', pumpkin: 'spark',
};

export interface TouchStatus {
  charm: number;
  charmName: string;
  detection: number;
  level: Level;
  threat: boolean;
  patience: number;
  maxPatience: number;
  phase: string;
  phaseIcon: string;
  prop?: PropKind;
  prompt: string;
  notice: string;
  social?: string;
  moodIcon?: string;
  twist?: string;
}

export class TouchHud {
  readonly root = document.createElement('div');
  private readonly charm = this.meter();
  private readonly detection = this.meter();
  private readonly patience = document.createElement('div');
  private readonly pips = Array.from({ length: 5 }, () => document.createElement('i'));
  private readonly phase = document.createElement('div');
  private readonly phaseIcon = this.image();
  private readonly phaseText = document.createElement('span');
  private readonly prop = this.image();
  private readonly prompt = document.createElement('div');
  private readonly notice = document.createElement('div');
  private readonly social = document.createElement('div');
  private readonly socialIcon = this.image();
  private readonly socialText = document.createElement('span');
  private readonly twist = document.createElement('small');

  constructor(private scene: Phaser.Scene, parent: HTMLElement) {
    this.root.className = 'room-touch-status';
    this.root.hidden = true;
    this.patience.className = 'room-patience';
    this.patience.setAttribute('role', 'meter');
    this.patience.append(...this.pips);
    this.charm.box.append(this.patience);
    this.phase.className = 'room-glass room-phase';
    this.phase.append(this.phaseIcon, this.phaseText);
    this.prop.className = 'room-glass room-prop';
    this.prompt.className = 'room-touch-prompt room-glass';
    this.notice.className = 'room-touch-notice room-glass';
    this.notice.setAttribute('role', 'status');
    this.social.className = 'room-social room-glass';
    this.social.append(this.socialIcon, this.socialText, this.twist);
    this.root.append(this.charm.box, this.detection.box, this.phase, this.prop, this.prompt, this.notice, this.social);
    parent.append(this.root);
    setIconImage(scene, this.charm.icon, 'heart', colors.magenta);
  }

  private image() {
    const image = document.createElement('img');
    image.alt = '';
    return image;
  }

  private meter() {
    const box = document.createElement('div');
    const icon = this.image();
    const bar = document.createElement('div');
    const fill = document.createElement('i');
    box.className = 'room-glass room-meter';
    bar.className = 'room-meter-track';
    bar.setAttribute('role', 'meter');
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', '100');
    bar.append(fill);
    box.append(icon, bar);
    return { box, icon, bar, fill };
  }

  update(info: TouchStatus) {
    const label = (element: HTMLElement, value: string) => { if (element.textContent !== value) element.textContent = value; };
    const paint = ({ fill, bar }: typeof this.charm, name: string, value: number, color: number) => {
      bar.setAttribute('aria-label', name);
      bar.setAttribute('aria-valuenow', String(Math.floor(value)));
      fill.style.width = `${value}%`;
      fill.style.setProperty('--meter-color', hex(color));
    };
    paint(this.charm, info.charmName, info.charm, colors.magenta);
    const color = detectionColor(info.level, info.level === 'alert' ? colors.red : info.level === 'suspicious' ? colors.gold : colors.teal);
    paint(this.detection, 'Detection', info.detection, color);
    setIconImage(this.scene, this.detection.icon, 'eye', color);
    this.detection.box.hidden = !info.threat;
    this.patience.hidden = !info.maxPatience;
    this.patience.setAttribute('aria-label', 'Patience');
    this.patience.setAttribute('aria-valuemin', '0');
    this.patience.setAttribute('aria-valuemax', String(info.maxPatience));
    this.patience.setAttribute('aria-valuenow', String(info.patience));
    this.pips.forEach((pip, index) => pip.style.setProperty('--pip', String(Math.min(1, Math.max(0, 5 * info.patience / (info.maxPatience || 1) - index)))));
    setIconImage(this.scene, this.phaseIcon, info.phaseIcon, colors.gold);
    label(this.phaseText, info.phase.split('  →  ')[0]);
    this.prop.hidden = !info.prop;
    if (info.prop) {
      this.prop.alt = `Disguise: ${propNames[info.prop]}`;
      setIconImage(this.scene, this.prop, propIcons[info.prop], colors.lavender);
    }
    label(this.prompt, info.prompt);
    this.prompt.hidden = !info.prompt;
    label(this.notice, info.notice);
    this.notice.hidden = !info.notice;
    this.social.hidden = !info.social && !info.twist;
    this.twist.hidden = !info.twist;
    label(this.socialText, info.social ?? '');
    label(this.twist, info.twist ?? '');
    if (info.moodIcon) setIconImage(this.scene, this.socialIcon, info.moodIcon, colors.gold);
  }
}
