const BINDINGS = [
  { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], light: ['KeyF'], heavy: ['KeyG'], special: ['KeyH'], throw: ['KeyV'], dash: ['KeyQ'], guard: ['KeyE'] },
  { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], light: ['KeyJ', 'Numpad1'], heavy: ['KeyK', 'Numpad2'], special: ['KeyL', 'Numpad3'], throw: ['KeyN', 'Numpad0'], dash: ['KeyO', 'NumpadDecimal'], guard: ['KeyP', 'Slash'] }
];
const GAME_KEYS = new Set(Object.values(BINDINGS[0]).flat().concat(Object.values(BINDINGS[1]).flat()));

export class InputHub {
  constructor() {
    this.held = new Set(); this.pressed = new Set();
    window.addEventListener('keydown', (event) => {
      if (event.target instanceof HTMLElement && event.target.closest('dialog, input, select')) return;
      if (GAME_KEYS.has(event.code) || ['Space', 'Escape'].includes(event.code)) event.preventDefault();
      if (!this.held.has(event.code)) this.pressed.add(event.code);
      this.held.add(event.code);
    }, { passive: false });
    window.addEventListener('keyup', (event) => this.held.delete(event.code));
    window.addEventListener('blur', () => this.clear());
  }
  tap(code) { return this.pressed.has(code); }
  read(side, facing) {
    const mapping = BINDINGS[side];
    const held = (action) => mapping[action].some((code) => this.held.has(code));
    const tapped = (action) => mapping[action].some((code) => this.pressed.has(code));
    const axis = Number(held('right')) - Number(held('left'));
    return { axis, down: held('down'), up: held('up'), guard: held('guard'), back: axis === -facing,
      jump: tapped('up'), dash: tapped('dash'), light: tapped('light'), heavy: tapped('heavy'), special: tapped('special'), throw: tapped('throw') };
  }
  endTick() { this.pressed.clear(); }
  clear() { this.held.clear(); this.pressed.clear(); }
}

export function emptyInput() {
  return { axis: 0, down: false, up: false, guard: false, back: false, jump: false, dash: false, light: false, heavy: false, special: false, throw: false };
}
