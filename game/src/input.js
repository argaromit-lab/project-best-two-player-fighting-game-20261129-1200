export class InputHub {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.released = new Set();
    window.addEventListener('keydown', (event) => {
      if (!this.held.has(event.code)) this.pressed.add(event.code);
      this.held.add(event.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
      if (event.code === 'KeyM' && !event.repeat) this.onMute?.();
    }, { passive: false });
    window.addEventListener('keyup', (event) => { this.held.delete(event.code); this.released.add(event.code); });
    window.addEventListener('blur', () => this.held.clear());
  }
  down(code) { return this.held.has(code); }
  tap(code) { return this.pressed.has(code); }
  endFrame() { this.pressed.clear(); this.released.clear(); }
}
