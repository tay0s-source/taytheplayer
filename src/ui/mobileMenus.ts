import type Phaser from 'phaser';

type InteractiveObject = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Visible;
type Target = {
  object: InteractiveObject;
  label(): string;
  run(): void;
  immediate: boolean;
  slider?: Slider;
};
export interface Slider { value(): number; set(value: number): void; min?: number; max?: number; step?: number }
type Panel = { targets: Target[]; copy?: () => string; layout?: string | (() => string) };
const panels = new WeakMap<Phaser.Scene, Panel>();

function panelFor(scene: Phaser.Scene) {
  let panel = panels.get(scene);
  if (!panel) {
    panel = { targets: [] };
    panels.set(scene, panel);
    scene.events.once('shutdown', () => panels.delete(scene));
  }
  return panel;
}

function register(scene: Phaser.Scene, target: Target) {
  const { targets } = panelFor(scene);
  const index = targets.findIndex(({ object }) => object === target.object);
  if (index < 0) targets.push(target);
  else targets[index] = target;
}

export function mobileControl(scene: Phaser.Scene, object: InteractiveObject,
  label: () => string, run: () => void = () => { object.emit('pointerup'); }, immediate = false) {
  register(scene, { object, label, run, immediate });
}

export function mobileSlider(scene: Phaser.Scene, object: InteractiveObject, label: string,
  value: () => number, set: (value: number) => void, range?: Pick<Slider, "min" | "max" | "step">) {
  register(scene, { object, label: () => label, run: () => {}, immediate: false, slider: { value, set, ...range } });
}

export function mobilePanel(scene: Phaser.Scene, copy: () => string, layout?: Panel['layout']) {
  Object.assign(panelFor(scene), { copy, layout });
}

function visible(object: InteractiveObject): boolean {
  return !!object.scene && object.visible
    && object.input?.enabled === true
    && (!object.parentContainer || visibleContainer(object.parentContainer));
}

function visibleContainer(container: Phaser.GameObjects.Container): boolean {
  return container.visible && (!container.parentContainer || visibleContainer(container.parentContainer));
}

const labelText = (label: string) => label.replace(/\s*·\s*(Enter|Esc|[A-Z]|Tab|Space)(?=\s*$)/, '').trim();
export const hasNativeTouch = () => navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches;

export function mountMobileMenus(game: Phaser.Game) {
  if (!hasNativeTouch()) return;
  const panel = document.createElement('aside');
  panel.className = 'mobile-menu';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Game menu');
  const copy = document.createElement('div');
  copy.className = 'mobile-copy';
  const actions = document.createElement('div');
  actions.className = 'mobile-actions';
  panel.append(copy, actions);
  for (const name of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
    panel.addEventListener(name, (event) => event.stopPropagation(), { passive: true });
  }
  document.querySelector('#game')!.append(panel);
  const buttons = new Map<Target, HTMLElement>();
  const update = () => {
    const scene = game.scene.getScenes(true).at(-1);
    const data = scene && panels.get(scene);
    const rotate = !document.querySelector('#rotate-phone')?.hasAttribute('hidden');
    if (data) data.targets = data.targets.filter(({ object }) => object.scene);
    const targets = rotate ? [] : data?.targets.filter(({ object, label }) => visible(object)
      && !object.data?.get('mobileHidden') && !!labelText(label())) ?? [];
    const copyText = data?.copy?.() ?? '';
    panel.hidden = (!targets.length && !copyText) || rotate;
    if (panel.hidden) return;
    const layout = data?.layout;
    panel.dataset.layout = (typeof layout === 'function' ? layout() : layout) ?? 'side';
    if (copy.textContent !== copyText) copy.textContent = copyText;
    copy.hidden = !copyText;
    actions.hidden = !targets.length;
    const available = new Set(targets);
    for (const [target, button] of buttons) {
      if (available.has(target)) continue;
      button.remove();
      buttons.delete(target);
    }
    for (const target of targets) {
      const label = labelText(target.label());
      const { slider } = target;
      if (slider) {
        let row = buttons.get(target);
        if (!row) {
          row = document.createElement('label');
          row.className = 'mobile-slider';
          const input = document.createElement('input');
          Object.assign(input, { type: 'range', min: slider.min ?? 0, max: slider.max ?? 100, step: slider.step ?? 5 });
          input.setAttribute('aria-label', label);
          input.addEventListener('input', () => slider.set(Number(input.value) / (slider.min === undefined ? 100 : 1)));
          row.append(document.createElement('span'), input);
          buttons.set(target, row);
          actions.append(row);
        }
        const value = slider.min === undefined ? String(Math.round(slider.value() * 100)) : slider.value().toFixed(2);
        (row.lastElementChild as HTMLInputElement).value = value;
        const caption = `${label} · ${value}${slider.min === undefined ? "%" : "×"}`;
        if (row.firstElementChild!.textContent !== caption) row.firstElementChild!.textContent = caption;
        continue;
      }
      let button = buttons.get(target);
      if (!button) {
        const control = document.createElement('button');
        control.type = 'button';
        button = control;
        if (target.immediate) {
          button.addEventListener('pointerdown', (event) => {
            event.preventDefault();
            target.run();
          });
          button.addEventListener('click', (event) => { if (!event.detail) target.run(); });
        } else button.addEventListener('click', () => {
          if (target.object.data?.get('mobileInactive') !== true) target.run();
        });
        buttons.set(target, button);
        actions.append(button);
      }
      if (button.textContent !== label) button.textContent = label;
      if (target.object.data?.get('mobileInactive') === true) button.setAttribute('aria-disabled', 'true');
      else if (button.hasAttribute('aria-disabled')) button.removeAttribute('aria-disabled');
    }
  };
  // Refresh scene actions after transitions and during live dialogue and QTEs.
  let last = 0;
  game.events.on('poststep', (time: number) => {
    if (time - last < 45) return;
    last = time;
    update();
  });
}
