import type Phaser from 'phaser';
import { practiceLessons, practiceProgress, type PracticeAction } from '../systems/practice';
import { keyLabel, settings } from '../systems/settings';
import { glass } from './menuArt';
import { sceneButton } from './sceneButton';
import { colors, fonts } from './theme';

export class PracticeGuide {
  private completed = 0;
  private readonly prompt: Phaser.GameObjects.Text;
  private readonly detail: Phaser.GameObjects.Text;
  private readonly checks: Phaser.GameObjects.Text;
  private readonly nextCard: ReturnType<typeof sceneButton>;
  private readonly current;
  private lastDevice = -1;

  constructor(private scene: Phaser.Scene, readonly lesson: number, retry: () => void,
    private next: () => void, skip: () => void) {
    this.current = practiceLessons[lesson];
    const panel = glass(scene, 640, 163, 678, 127, colors.teal, 18);
    panel.setDepth(35);
    this.prompt = scene.add.text(327, 107, 'Stage 0 · Practice Night', {
      fontFamily: fonts.display, fontSize: '21px', color: '#fbdeb1',
    }).setDepth(36);
    this.detail = scene.add.text(327, 151, '', {
      fontFamily: fonts.family, fontSize: '18px', color: '#f9eaff', wordWrap: { width: 620 },
    }).setDepth(36);
    this.checks = scene.add.text(327, 201, '', {
      fontFamily: fonts.family, fontSize: '15px', color: '#aaffe4',
    }).setDepth(36);
    const retryCard = sceneButton(scene, 1050, 124, 140, 'Retry lesson', retry, 40);
    const skipCard = sceneButton(scene, 1050, 172, 140, 'Skip tutorial', skip, 40);
    this.nextCard = sceneButton(scene, 1050, 220, 155, lesson + 1 === practiceLessons.length ? 'Results' : 'Next lesson', () => this.advance(), 40);
    [this.nextCard, retryCard, skipCard].forEach((card) => card.group.setDepth(38));
    this.update();
  }

  get done() { return this.completed === this.current.goals.length; }
  get mobileCopy() { return this.prompt.text + '\n' + this.detail.text + '\n' + this.checks.text; }

  record(action: PracticeAction) {
    const count = practiceProgress(this.lesson, this.completed, action);
    if (count === this.completed) return;
    this.completed = count;
    this.lastDevice = -1;
    this.update();
  }

  advance() { if (this.done) this.next(); }

  update() {
    const touch = this.scene.sys.game.device.input.touch || settings.touch;
    const device = touch ? 2 : this.scene.input.gamepad?.pad1?.connected ? 1 : 0;
    if (device === this.lastDevice) return;
    this.lastDevice = device;
    this.prompt.setText(`${this.lesson + 1}/10 · ${this.current.name}`);
    const goal = this.current.goals[this.completed];
    const text = goal?.[2 + device]?.replace('{use}', keyLabel(settings.bindings.use)).replace('{ally}', keyLabel(settings.bindings.ally));
    this.detail.setText(text ? `Dre: ${this.current.line}\n${text}` : 'Dre: “You got it. Ready for the next one?”');
    this.checks.setText(this.current.goals.map((item, i) => `${i < this.completed ? '✓' : '○'} ${item[1]}`).join('     '));
    this.nextCard.group.setVisible(this.done);
  }
}
