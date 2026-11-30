import { clampZoom, defaultRoomZoom } from '../systems/cameraFraming';
import Phaser from 'phaser';
import { sfx } from '../systems/audio';
import { loadSave, resetProgress } from '../systems/SaveSystem';
import { actionLabels, bindableKeys, graphicsModes, keyLabel, remap, saveSetting, settings, type Action } from '../systems/settings';
import { DIFFICULTIES } from '../systems/difficulty';
import { overlayMenu } from '../ui/OverlayMenu';
import { bindingFromEvent } from '../ui/playerKeys';
import { glass } from '../ui/menuArt';
import { sceneButton } from '../ui/sceneButton';
import { colors, fonts } from '../ui/theme';
import { unlockedSystems, type Unlock } from '../systems/unlocks';
import type { RoomScene } from './RoomScene';

const bindingUnlocks: Partial<Record<Action, Unlock>> = { phone: 'phone', hub: 'phone', ally: 'ally', drop: 'disguise', throw: 'combo' };

export class SettingsScene extends Phaser.Scene {
  constructor() { super('Settings'); }

  create(data?: { parent?: string; confirming?: boolean; bindings?: boolean; binding?: Action; touchAccess?: boolean; roomPrefs?: boolean }) {
    if (data?.touchAccess) {
      const back = () => this.scene.restart({ parent: data.parent });
      overlayMenu(this, 'Touch accessibility', [
        { label: () => 'One-thumb movement  ' + (settings.oneThumb ? 'On' : 'Off'), choose: () => saveSetting('oneThumb', !settings.oneThumb) },
        { label: () => 'Auto-sneak  ' + (settings.autoSneak ? 'On' : 'Off'), choose: () => saveSetting('autoSneak', !settings.autoSneak) },
        { label: () => 'Touch buttons  ' + (settings.largeTouch ? 'Large' : 'Standard'), choose: () => saveSetting('largeTouch', !settings.largeTouch) },
        { label: () => 'Back', choose: back },
      ], back, 'In one-thumb mode, tap the floor to walk and use the action button on that side.');
      return;
    }
    if (data?.confirming) {
      const cancel = () => this.scene.restart({ parent: data.parent });
      const confirm = () => {
        resetProgress();
        this.registry.remove('ryanna');
        if (data.parent === 'Pause' || data.parent === 'Phone') {
          this.scene.stop('Room');
          this.scene.stop('Pause');
          this.scene.stop('Phone');
          this.scene.stop('StageSelect');
        }
        this.scene.stop('Title');
        this.scene.start('Title', { progressReset: true });
      };
      overlayMenu(this, 'Reset progress', [
        { label: () => 'Cancel', choose: cancel, enterOnly: true },
        { label: () => 'Confirm', choose: confirm, enterOnly: true },
      ], cancel, 'Erase this slot’s progress, skills, and photos?');
      return;
    }
    const back = () => {
      if (data?.parent) this.scene.resume(data.parent);
      this.scene.stop();
    };
    const parent = data?.parent;
    const available = this.scene.isPaused('Room')
      ? (this.scene.get('Room') as RoomScene).available : unlockedSystems(loadSave());
    if (data?.binding) {
      this.pickBinding(data.binding, parent);
      return;
    }
    if (data?.bindings) {
      const done = () => this.scene.restart({ parent });
      overlayMenu(this, 'Key bindings', [
        ...(Object.keys(actionLabels) as Action[]).filter((action) => {
          const required = bindingUnlocks[action];
          return !required || available.has(required);
        }).map((action) => ({
          label: () => `${actionLabels[action]}  ·  ${keyLabel(settings.bindings[action])}`,
          choose: () => this.scene.restart({ parent, binding: action }), enterOnly: true,
        })),
        { label: () => 'Back', choose: done, enterOnly: true },
      ], done);
      return;
    }
    const change = (value: number, direction: number) => {
      const next = Math.round(value * 10) + direction;
      return ((next + 11) % 11) / 10;
    };
    const zoom = () => settings.zoom ?? defaultRoomZoom(window.innerWidth, window.innerHeight, this.sys.game.device.input.touch);
    if (data?.roomPrefs) {
      const done = () => this.scene.restart({ parent });
      overlayMenu(this, 'Room preferences', [
      { label: () => `Room zoom  ‹ ${zoom().toFixed(2)}× ›`,
        choose: (direction) => saveSetting('zoom', clampZoom(zoom() + direction * 0.05)),
        slider: { label: 'Room zoom', value: zoom, min: 1, max: 1.9, step: 0.05, set: (value) => saveSetting('zoom', clampZoom(value)) } },
      ...(available.has('events') ? [
        { label: () => `Seasonal events  ${settings.seasonal ? 'On' : 'Off'}`, choose: () => saveSetting('seasonal', !settings.seasonal) },
      ] : []),
      { label: () => `Mobile haptics  ${settings.haptics ? 'On' : 'Off'}`, choose: () => saveSetting('haptics', !settings.haptics) },
      { label: () => `First-time tips  ${settings.contextualTips ? 'On' : 'Off'}`, choose: () => saveSetting('contextualTips', !settings.contextualTips) },
        { label: () => 'Reset adaptive zoom', choose: () => saveSetting('zoom', null) },
        { label: () => 'Back', choose: done, enterOnly: true },
      ], done);
      return;
    }
    overlayMenu(this, 'Settings', [
      { label: () => `Music volume  ‹ ${Math.round(settings.music * 100)}% ›`,
        choose: (direction) => sfx.setMusicVolume(change(settings.music, direction)),
        slider: { label: 'Music volume', value: () => settings.music, set: (value) => sfx.setMusicVolume(value) } },
      { label: () => `SFX volume  ‹ ${Math.round(settings.sfx * 100)}% ›`,
        choose: (direction) => sfx.setSfxVolume(change(settings.sfx, direction)),
        slider: { label: 'SFX volume', value: () => settings.sfx, set: (value) => sfx.setSfxVolume(value) } },
      { label: () => `Screen shake  ${settings.shake ? 'On' : 'Off'}`, choose: () => saveSetting('shake', !settings.shake) },
      { label: () => 'Reset progress', choose: () => this.scene.restart({ parent: data?.parent, confirming: true }), enterOnly: true },
      { label: () => `Difficulty  ‹ ${settings.difficulty} ›`, choose: (direction) => {
        const index = DIFFICULTIES.indexOf(settings.difficulty);
        saveSetting('difficulty', DIFFICULTIES[(index + direction + DIFFICULTIES.length) % DIFFICULTIES.length]);
      } },
      { label: () => `Touch controls  ${settings.touch ? 'Always on' : 'Automatic'}`, choose: () => saveSetting('touch', !settings.touch) },
      { label: () => `Detection palette  ${settings.colorblind ? 'Colorblind-safe' : 'Standard'}`,
        choose: () => saveSetting('colorblind', !settings.colorblind) },
      { label: () => `Text size  ${settings.largeText ? 'Large' : 'Normal'}`, choose: () => saveSetting('largeText', !settings.largeText) },
      { label: () => `Reduced motion  ${settings.reducedMotion ? 'On' : 'Off'}`,
        choose: () => saveSetting('reducedMotion', !settings.reducedMotion) },
      { label: () => `Graphics  ‹ ${settings.graphics} ›`, choose: (direction) => {
        const index = graphicsModes.indexOf(settings.graphics);
        saveSetting('graphics', graphicsModes[(index + direction + graphicsModes.length) % graphicsModes.length]);
      } },
      { label: () => 'Room preferences', choose: () => this.scene.restart({ parent, roomPrefs: true }), enterOnly: true },
      { label: () => 'Key bindings', choose: () => this.scene.restart({ parent, bindings: true }), enterOnly: true },
      { label: () => 'Touch accessibility', choose: () => this.scene.restart({ parent, touchAccess: true }), enterOnly: true },
      { label: () => 'Back', choose: back },
    ], back);
  }

  private pickBinding(action: Action, parent?: string) {
    const { width: W, height: H } = this.scale;
    const back = () => this.scene.restart({ parent, bindings: true });
    const pick = (key: string) => {
      if (!(bindableKeys as readonly string[]).includes(key)) return;
      remap(action, key);
      back();
    };
    this.add.rectangle(W / 2, H / 2, W, H, 0x050518, 0.65).setInteractive();
    glass(this, W / 2, H / 2, 910, 638, colors.magenta, 18, true);
    this.add.text(W / 2, 99, actionLabels[action].toUpperCase(), {
      fontFamily: fonts.display, fontSize: '34px', color: '#ffe4d3',
    }).setOrigin(0.5);
    this.add.text(W / 2, 151, `Current key  ${keyLabel(settings.bindings[action])}   ·   Press a key or tap below`, {
      fontFamily: fonts.family, fontSize: '21px', color: '#f4e9ff',
    }).setOrigin(0.5);
    bindableKeys.forEach((key, i) => {
      sceneButton(this, 304 + (i % 8) * 96, 215 + Math.floor(i / 8) * 63, 84, keyLabel(key), () => pick(key));
    });
    sceneButton(this, W / 2, 620, 205, 'Cancel', back);
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      event.stopPropagation();
      if (event.repeat) return;
      if (event.key === 'Backspace' || event.key === 'Enter') back();
      else pick(bindingFromEvent(event));
    });
    this.input.gamepad?.on('down', (_pad: unknown, b: Phaser.Input.Gamepad.Button) => { if (b.index === 1) back(); });
  }
}
