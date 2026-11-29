import { emptyInput } from './input.js';

// A deterministic sparring partner. It reads startup after a reaction delay, never raw keys.
export function sparringInput(world, side = 1) {
  const self = world.fighters[side]; const opponent = world.fighters[1 - side]; const input = emptyInput();
  const distance = Math.abs(opponent.x - self.x); const toward = Math.sign(opponent.x - self.x); const beat = world.tick % 139;
  if (self.stun || self.down) return input;
  const desired = self.spec.id === 'coil' ? 155 : self.spec.id === 'brine' ? 76 : 105;
  input.axis = distance > desired + 25 ? toward : distance < desired - 25 ? -toward : 0;
  if (opponent.attack && opponent.attack.frame > 8 && distance < opponent.attack.reach + 45 && beat > 24 && beat < 102) {
    input.guard = true; input.down = opponent.attack.level === 'low'; input.axis = 0; input.back = true;
  }
  if (distance < 110 && beat % 31 === 0) input.light = true;
  if (distance < self.spec.heavyMove[0] && beat === 49) input.heavy = true;
  if (distance < 87 && opponent.state === 'guard' && beat === 118) input.throw = true;
  if (beat === 87 && (self.spec.id === 'coil' || distance < 260)) input.special = true;
  if (beat === 10 && distance > 360) input.dash = true;
  if (beat === 128 && world.projectiles.some((shot) => shot.owner !== side)) input.jump = true;
  if (self.attack?.connected && self.attack.kind === 'light') input.heavy = true;
  if (self.attack?.connected && self.attack.kind === 'heavy') { input.special = true; input.axis = toward; }
  return input;
}
