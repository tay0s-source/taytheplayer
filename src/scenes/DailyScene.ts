import Phaser from 'phaser';
import { loadSave } from '../systems/SaveSystem';
import { roomStages } from '../systems/campaign';
import { dailyDate, generateDaily, modifiers, recentDays, type DailyBest } from '../systems/daily';
import { roomEvents } from '../systems/events';
import { drawCity } from '../ui/backdrop';
import { glass } from '../ui/menuArt';
import { sceneButton } from '../ui/sceneButton';
import { menuFocus } from '../ui/menuFocus';
import { colors, fonts, hex } from '../ui/theme';
import { mobilePanel } from '../ui/mobileMenus';

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export class DailyScene extends Phaser.Scene {
  constructor() { super('Daily'); }

  create(data?: { day?: string; run?: DailyBest }) {
    const day = data?.day ?? dailyDate();
    const daily = generateDaily(day, roomStages);
    const save = loadSave();
    const layout = roomStages.find(({ id }) => id === daily.layout)!;
    const husband = roomStages.find(({ id }) => id === daily.personality)!.husband;
    drawCity(this, 'daily', { moon: true });
    this.add.rectangle(640, 360, 1280, 720, 0x0f1027, 0.78);
    this.add.text(75, 53, 'DAILY CHALLENGE', { fontFamily: fonts.display, fontSize: '49px', color: '#fff0e2' });
    const label = (x: number, y: number, text: string, size = 20, color = '#e3d1f3') =>
      this.add.text(x, y, text, { fontFamily: fonts.family, fontSize: size, color, wordWrap: { width: 500 } });
    glass(this, 355, 361, 555, 435, colors.magenta, 20);
    label(113, 169, day + '  ·  Normal', 18, hex(colors.gold));
    label(113, 206, layout.name, 34, '#fff2ea');
    label(113, 259, `${husband.name} · ${husband.personality}`);
    label(113, 324, modifiers[daily.modifier], 24, hex(colors.gold));
    label(113, 371, daily.events.map((event) => roomEvents[event].title).join('\n'));
    if (data?.run) label(113, 450, `Clear! ${data.run.style} STYLE in ${clock(data.run.timeSec)}`, 25, hex(colors.green));
    const start = () => this.scene.start('Room', { daily });
    const back = () => this.scene.start('Title');
    const play = sceneButton(this, 355, 524, 388, data?.run ? 'Try again · Enter' : 'Play today’s room · Enter', start);
    const close = sceneButton(this, 155, 640, 160, 'Title · Esc', back, 45);
    label(705, 156, 'LAST 7 DAYS', 27, '#fff0e2');
    ['Date', 'Best STYLE', 'Best time'].forEach((column, i) => label(705 + i * 162, 209, column, 16, hex(colors.gold)));
    recentDays(day).forEach((date, i) => {
      const y = 249 + i * 43;
      const best = save.daily[date];
      this.add.rectangle(948, y + 11, 496, 36, i % 2 ? 0x17172d : 0x272046, 0.84);
      label(705, y, date);
      label(867, y, best ? String(best.style) : '—');
      label(1029, y, best ? clock(best.timeSec) : '—');
    });
    menuFocus(this, [{ card: play, run: start }, { card: close, run: back }], 1, back);
    mobilePanel(this, () => [layout.name, day, modifiers[daily.modifier],
      data?.run && `Clear! ${data.run.style} STYLE in ${clock(data.run.timeSec)}`,
      ...recentDays(day).flatMap((date) => save.daily[date] ? [`${date} · ${save.daily[date].style} STYLE · ${clock(save.daily[date].timeSec)}`] : []),
    ].filter(Boolean).join('\n'));
  }
}
