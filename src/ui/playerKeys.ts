import Phaser from 'phaser';
import { defaultBindings, settings, type Action } from '../systems/settings';

const numbers = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];
const keyCodes = Phaser.Input.Keyboard.KeyCodes as Record<string, number>;
export const keyCode = (key: string) => keyCodes[numbers[Number(key)] ?? key];
const alternates: Partial<Record<Action, string>> = { up: 'UP', left: 'LEFT', down: 'DOWN', right: 'RIGHT', sneak: 'CTRL' };

export const bindingFromEvent = (event: KeyboardEvent) => {
  const key = event.key.toUpperCase();
  return ({
    ARROWUP: 'UP', ARROWLEFT: 'LEFT', ARROWDOWN: 'DOWN', ARROWRIGHT: 'RIGHT',
    ESCAPE: 'ESC', CONTROL: 'CTRL', ' ': 'SPACE',
  } as Record<string, string>)[key] ?? key;
};

export const ownKey = (action: () => void) => (event?: KeyboardEvent) => {
  event?.stopPropagation();
  if (!event?.repeat) action();
};

export class PlayerKeys {
  private bindings?: typeof settings.bindings;
  private keys = new Map<Action, Phaser.Input.Keyboard.Key[]>();

  constructor(private keyboard: Phaser.Input.Keyboard.KeyboardPlugin) {}

  refresh() {
    if (this.bindings === settings.bindings) return;
    this.bindings = settings.bindings;
    const used = Object.values(this.bindings);
    for (const action of Object.keys(this.bindings) as Action[]) {
      const key = this.bindings[action];
      const alt = key === defaultBindings[action] ? alternates[action] : undefined;
      const codes = alt && !used.includes(alt) ? [keyCode(key), keyCode(alt)] : [keyCode(key)];
      this.keys.set(action, codes.map((code) => this.keyboard.addKey(code, false)));
    }
  }

  down(action: Action) { return this.keys.get(action)?.some((key) => key.isDown); }
}
