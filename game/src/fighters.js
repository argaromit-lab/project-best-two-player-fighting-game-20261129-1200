export const FIGHTERS = [
  { id: 'ember', name: 'Ember Warden', epithet: 'Rushdown striker', color: '#f2545b', accent: '#ffcf67', dark: '#652b43', shape: 'ember', speed: 5.2, weight: 1, attacks: { light: [76, 6, 4, 4, 10], heavy: [104, 14, 8, 5, 18], special: [132, 18, 12, 7, 24], throw: [58, 21, 6, 4, 24] } },
  { id: 'coil', name: 'Coil Saint', epithet: 'Long-reach blade', color: '#55d5c2', accent: '#e4fae6', dark: '#155b6f', shape: 'coil', speed: 4.5, weight: 1, attacks: { light: [92, 7, 5, 4, 12], heavy: [142, 16, 10, 6, 20], special: [190, 13, 14, 8, 28], throw: [58, 18, 7, 4, 25] } },
  { id: 'brine', name: 'Brine Titan', epithet: 'Counter bruiser', color: '#e19a57', accent: '#f4e2a7', dark: '#493b59', shape: 'brine', speed: 3.4, weight: 1.35, attacks: { light: [72, 8, 6, 4, 13], heavy: [96, 22, 13, 6, 26], special: [108, 27, 15, 8, 32], throw: [64, 28, 8, 5, 30] } },
  { id: 'luma', name: 'Luma Finch', epithet: 'Aerial trickster', color: '#c39bff', accent: '#e8c8ff', dark: '#3a3c83', shape: 'luma', speed: 5.8, weight: .82, attacks: { light: [80, 5, 3, 4, 9], heavy: [112, 11, 7, 6, 16], special: [124, 15, 8, 7, 22], throw: [55, 17, 5, 4, 22] } }
];

export const STAGES = [
  { id: 'foundry', name: 'The Cinder Lift', line: 'A furnace city, one rail above the clouds', sky: ['#21152f', '#6c3043'], ground: '#352738', accent: '#ff995a', weather: 'ash' },
  { id: 'skyrail', name: 'Skyrail Meridian', line: 'A midnight transit line with no last stop', sky: ['#081d3d', '#174f70'], ground: '#182c4c', accent: '#66e6d2', weather: 'rain' },
  { id: 'moss', name: 'Moss Relay', line: 'An overgrown signal yard still humming', sky: ['#102a2a', '#356c59'], ground: '#243a36', accent: '#e7d66d', weather: 'firefly' }
];

export function makeFighter(rosterIndex, side) {
  const spec = FIGHTERS[rosterIndex % FIGHTERS.length];
  return { spec, rosterIndex, side, x: side === 0 ? 430 : 850, y: 0, vy: 0, vx: 0, facing: side === 0 ? 1 : -1, health: 100, meter: 20, rounds: 0, state: 'idle', stateFrames: 0, attack: null, attackFrame: 0, hitDone: false, hitstun: 0, blockstun: 0, dashFrames: 0, jumpFrames: 0, blockStart: 0, lastHit: -1, combo: 0, comboTimer: 0, flash: 0, overdrive: false };
}

export function attackFor(fighter, kind, direction = 'neutral') {
  const raw = fighter.spec.attacks[kind];
  const [range, damage, startup, active, recovery] = raw;
  return { kind, direction, range, damage, startup, active, recovery, total: startup + active + recovery, frame: 0, hasHit: false, projectile: kind === 'special' && fighter.spec.id === 'coil', heavy: kind === 'heavy' || kind === 'special' };
}

export function resetFighter(fighter, side) {
  fighter.x = side === 0 ? 430 : 850; fighter.y = 0; fighter.vx = 0; fighter.vy = 0; fighter.facing = side === 0 ? 1 : -1; fighter.health = 100; fighter.meter = 20; fighter.state = 'idle'; fighter.stateFrames = 0; fighter.attack = null; fighter.attackFrame = 0; fighter.hitDone = false; fighter.hitstun = 0; fighter.blockstun = 0; fighter.dashFrames = 0; fighter.jumpFrames = 0; fighter.combo = 0; fighter.comboTimer = 0; fighter.flash = 0; fighter.overdrive = false;
}
