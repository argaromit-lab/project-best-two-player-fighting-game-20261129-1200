// Frame data is measured in simulation ticks at 60 Hz. Reach is measured from the fighter's core.
export const FIGHTERS = [
  { id: 'ember', name: 'Ember', title: 'The kiln runner', role: 'Rushdown', color: '#ff5b3a', light: '#ffedba', shade: '#9a2547', skin: '#e5ac84', speed: 4.5, weight: 1, width: 25, height: 170,
    special: 'Kiln Rush', description: 'Close the gap. Confirm a quick strike into a heavy, then rush through the opening.',
    lightMove: [100, 58, 5, 4, 13], heavyMove: [143, 100, 13, 5, 23], specialMove: [126, 127, 11, 8, 29] },
  { id: 'coil', name: 'Coil', title: 'The arc keeper', role: 'Reach & zoning', color: '#16d6dd', light: '#d8fff0', shade: '#165c9b', skin: '#ba9277', speed: 3.8, weight: 1, width: 23, height: 182,
    special: 'Arc Spindle', description: 'Own the middle distance with a crescent polearm and a slow, jumpable energy spindle.',
    lightMove: [119, 56, 6, 4, 16], heavyMove: [203, 105, 16, 6, 28], specialMove: [100, 105, 18, 4, 31] },
  { id: 'brine', name: 'Brine', title: 'The salvage giant', role: 'Grappler & counter', color: '#ffbf47', light: '#fff1bc', shade: '#82512b', skin: '#a5c6c3', speed: 3.05, weight: 1.45, width: 37, height: 179,
    special: 'Iron Reversal', description: 'Absorb a committed strike with a counter stance. Read a guard and land the anchor throw.',
    lightMove: [105, 68, 7, 5, 17], heavyMove: [151, 145, 18, 6, 32], specialMove: [160, 190, 24, 5, 29] },
  { id: 'luma', name: 'Luma', title: 'The signal thief', role: 'Air & misdirection', color: '#c188ff', light: '#f7e1ff', shade: '#59378e', skin: '#d7a582', speed: 5, weight: .85, width: 23, height: 164,
    special: 'Feather Circuit', description: 'Slip into the air, cross over a grounded guard and turn a rising special into a knockdown.',
    lightMove: [99, 49, 4, 4, 12], heavyMove: [153, 88, 11, 5, 22], specialMove: [159, 115, 10, 8, 28] }
];

export const STAGES = [
  { id: 'foundry', name: 'The Cinder Lift', place: 'Bellforge upper foundry', description: 'Golden hour. Hanging bells. A city still at work.', sky: ['#34204f', '#ff5e3a', '#ffbd42'], dark: '#14284b', mid: '#9d3851', accent: '#ffe08b', weather: 'embers' },
  { id: 'skyrail', name: 'Skyrail Meridian', place: 'Midnight signal exchange', description: 'Rain on brass. The last train crosses the skyline.', sky: ['#071b4d', '#164d9c', '#0da9b7'], dark: '#10204b', mid: '#245192', accent: '#4ef3e2', weather: 'rain' },
  { id: 'moss', name: 'Moss Relay', place: 'The abandoned west line', description: 'An old relay blooms again in the evening light.', sky: ['#082b43', '#05664d', '#1bbd87'], dark: '#0b3047', mid: '#147a62', accent: '#d3ff7c', weather: 'pollen' }
];

export function createFighter(index, side) {
  const spec = FIGHTERS[index];
  return { spec, index, side, x: side ? 870 : 410, y: 0, vx: 0, vy: 0, facing: side ? -1 : 1,
    hp: 1000, guard: 100, meter: 0, wins: 0, state: 'idle', age: 0, attack: null, stun: 0,
    down: 0, invulnerable: 0, flash: 0, dash: 0, dashDir: 1, parry: 0, parryLock: 0,
    lastGuard: false, low: false, buffer: [], combo: 0, comboDamage: 0, comboAge: 0,
    receivedChain: 0, recoverGuard: 0, trail: [], lastMove: '', damageTaken: 0, wallBounced: false };
}

export function createAttack(fighter, command) {
  const kind = command.kind;
  const airborne = fighter.y > 12;
  const direction = command.direction ?? 'neutral';
  const superMove = kind === 'special' && fighter.meter >= 100;
  const frameData = kind === 'light' ? fighter.spec.lightMove : kind === 'heavy' ? fighter.spec.heavyMove : kind === 'throw' ? [80, fighter.spec.id === 'brine' ? 205 : 145, 7, 3, 31] : fighter.spec.specialMove;
  let [reach, damage, startup, active, recovery] = frameData;
  let name = kind === 'light' ? 'Quick strike' : kind === 'heavy' ? 'Overhead' : kind === 'throw' ? 'Anchor throw' : fighter.spec.special;
  let level = kind === 'heavy' || airborne ? 'high' : 'mid';
  let knockdown = kind === 'throw' ? 34 : 0;
  let lift = 0;
  let projectile = kind === 'special' && fighter.spec.id === 'coil';
  let counter = kind === 'special' && fighter.spec.id === 'brine' && direction === 'neutral' && !airborne;
  if (direction === 'down' && !airborne && kind !== 'throw') {
    level = 'low'; name = kind === 'special' ? 'Rail sweep' : kind === 'heavy' ? 'Low sweep' : 'Low strike';
    reach += 14; damage *= .88; startup += 2; knockdown = kind === 'light' ? 0 : 30; projectile = false; counter = false;
  }
  if (direction === 'up' && kind === 'special') {
    name = 'Rising forge'; level = 'mid'; reach = 108; damage = 112; startup = 7; active = 10; recovery = 32; lift = 15; knockdown = 32; projectile = false; counter = false;
  }
  if (airborne) { name = kind === 'heavy' ? 'Falling strike' : kind === 'special' ? 'Air circuit' : name; projectile = false; counter = false; level = 'high'; }
  if (superMove) { name = 'Bellbreak'; damage = 105; reach = 1280; startup = 10; active = 22; recovery = 35; knockdown = 40; projectile = false; counter = false; }
  return { kind, direction, name, reach, damage, startup, active, recovery, total: startup + active + recovery,
    level, knockdown, lift, projectile, counter, superMove, airborne, frame: 0, connected: false, spent: false, nextHitFrame: 0, hits: 0 };
}
