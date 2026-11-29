import assert from 'node:assert/strict';
import { createMatch, stepMatch } from '../game/src/combat.js';
import { createAttack, FIGHTERS } from '../game/src/fighters.js';
import { emptyInput } from '../game/src/input.js';

function fresh(options = {}) { const world = createMatch(options); world.phase = 'fight'; return world; }
function advance(world, ticks, one = {}, two = {}) { for (let i = 0; i < ticks; i++) stepMatch(world, [{ ...emptyInput(), ...one }, { ...emptyInput(), ...two }]); }
function press(world, side, command) { const inputs = [emptyInput(), emptyInput()]; Object.assign(inputs[side], command); stepMatch(world, inputs); }
function close(world, distance = 78) { world.fighters[0].x = 580; world.fighters[1].x = 580 + distance; }

const tests = [];
function test(name, fn) { fn(); tests.push(name); }

test('short attacks whiff across the arena', () => {
  const world = fresh(); press(world, 0, { light: true }); advance(world, 35); assert.equal(world.fighters[1].hp, 1000);
});
test('light hits exactly once inside its reach', () => {
  const world = fresh(); close(world); press(world, 0, { light: true }); advance(world, 35);
  assert.equal(world.stats.hits, 1); assert.equal(world.fighters[1].hp, 942);
});
test('a buffered heavy launches at the end of recovery', () => {
  const world = fresh(); press(world, 0, { light: true }); advance(world, 15); press(world, 0, { heavy: true }); advance(world, 7);
  assert.equal(world.fighters[0].attack?.kind, 'heavy');
});
test('light confirms can cancel into a heavy', () => {
  const world = fresh(); close(world); press(world, 0, { light: true }); advance(world, 7); press(world, 0, { heavy: true }); advance(world, 8);
  assert.equal(world.fighters[0].attack?.kind, 'heavy');
});
test('held guard blocks without losing health to a light', () => {
  const world = fresh(); close(world); advance(world, 8, {}, { guard: true }); press(world, 0, { light: true }); advance(world, 18, {}, { guard: true });
  assert.equal(world.stats.blocks, 1); assert.equal(world.fighters[1].hp, 1000); assert.ok(world.fighters[1].guard < 100);
});
test('a late guard input parries and stuns the attacker', () => {
  const world = fresh(); close(world); press(world, 0, { heavy: true }); advance(world, 11); advance(world, 3, {}, { guard: true });
  assert.equal(world.stats.parries, 1); assert.equal(world.fighters[1].hp, 1000); assert.ok(world.fighters[0].stun > 0);
});
test('low attacks defeat a standing guard and lose to a crouching guard', () => {
  const standing = fresh(); close(standing); advance(standing, 8, {}, { guard: true }); press(standing, 0, { heavy: true, down: true }); advance(standing, 26, {}, { guard: true }); assert.ok(standing.fighters[1].hp < 1000);
  const crouching = fresh(); close(crouching); advance(crouching, 8, {}, { guard: true, down: true }); press(crouching, 0, { heavy: true, down: true }); advance(crouching, 26, {}, { guard: true, down: true }); assert.equal(crouching.fighters[1].hp, 1000);
});
test('throws beat guard and cannot hit jumping targets', () => {
  const world = fresh({ p1: 2 }); close(world); advance(world, 9, {}, { guard: true }); press(world, 0, { throw: true }); advance(world, 14, {}, { guard: true }); assert.equal(world.stats.throws, 1);
  const airborne = fresh(); close(airborne); press(airborne, 1, { jump: true }); press(airborne, 0, { throw: true }); advance(airborne, 20); assert.equal(airborne.stats.hits, 0);
});
test('simultaneous attacks trade fairly', () => {
  const world = fresh({ p2: 0 }); close(world); stepMatch(world, [{ ...emptyInput(), light: true }, { ...emptyInput(), light: true }]); advance(world, 6); assert.equal(world.fighters[0].hp, world.fighters[1].hp); assert.equal(world.stats.hits, 2);
});
test('long-reach blade whiffs outside its documented distance', () => {
  const world = fresh({ p1: 1 }); close(world, 240); press(world, 0, { heavy: true }); advance(world, 60); assert.equal(world.stats.hits, 0);
});
test('Brine back-special counter stance reverses a committed strike', () => {
  const world = fresh({ p2: 2 }); close(world); press(world, 1, { special: true, axis: 1 }); advance(world, 5); press(world, 0, { light: true }); advance(world, 22); assert.ok(world.fighters[0].hp < 1000); assert.equal(world.fighters[1].hp, 1000);
});
test('meter activates a priced super and resets after spending', () => {
  const world = fresh(); const fighter = world.fighters[0]; fighter.meter = 100; press(world, 0, { special: true }); assert.equal(fighter.attack.name, 'Solar Furnace'); assert.equal(fighter.meter, 0);
});
test('two earned knockouts end the match and the next round resets cleanly', () => {
  const world = fresh(); close(world); world.fighters[1].hp = 30; press(world, 0, { light: true }); advance(world, 25); assert.equal(world.phase, 'roundEnd'); assert.equal(world.fighters[0].wins, 1);
  advance(world, 180); assert.ok(['intro', 'fight'].includes(world.phase)); assert.equal(world.fighters[1].hp, 1000); close(world); world.phase = 'fight'; world.fighters[1].hp = 30; press(world, 0, { light: true }); advance(world, 25); assert.equal(world.phase, 'matchEnd'); assert.equal(world.winner, 0);
});
test('walk and dash remain inside world bounds', () => {
  const world = fresh(); advance(world, 500, { axis: -1 }, { axis: 1 }); assert.equal(world.fighters[0].x, 120); assert.equal(world.fighters[1].x, 1160); press(world, 0, { dash: true, axis: -1 }); advance(world, 20); assert.equal(world.fighters[0].x, 120);
});
test('equal simulation inputs produce byte-identical states across render schedules', () => {
  const run = (batch) => { const world = fresh(); let i = 0; while (i < 600) for (let j = 0; j < batch && i < 600; j++, i++) stepMatch(world, [{ ...emptyInput(), axis: i < 50 ? 1 : 0, light: i % 40 === 0, special: i % 120 === 0 }, { ...emptyInput(), guard: i % 80 < 40, heavy: i % 67 === 0 }]); return JSON.stringify(world); };
  assert.equal(run(1), run(2)); assert.equal(run(1), run(4));
});
test('all four fighter attack descriptors are finite and bounded', () => {
  for (let i = 0; i < FIGHTERS.length; i++) { const fighter = fresh({ p1: i }).fighters[0]; for (const kind of ['light', 'heavy', 'special', 'throw']) { const attack = createAttack(fighter, { kind }); assert.ok(attack.total > attack.startup); assert.ok(Number.isFinite(attack.damage)); } }
});

test('full-screen super spends meter and produces three earned impacts', () => {
  const world = fresh(); world.fighters[0].meter = 100; press(world, 0, { special: true }); advance(world, 135);
  assert.equal(world.stats.superHits, 3); assert.ok(world.fighters[1].hp < 800); assert.equal(world.fighters[0].meter, 42);
});
test('a strong edge hit produces a wall bounce', () => {
  const world = fresh(); world.fighters[0].x = 1040; world.fighters[1].x = 1154; press(world, 0, { heavy: true }); advance(world, 50);
  assert.ok(world.stats.wallBounces >= 1);
});
test('an airborne target can be juggled by a normal attack', () => {
  const world = fresh(); close(world); world.fighters[1].y = 70; world.fighters[1].vy = 0;
  press(world, 0, { light: true }); advance(world, 9); assert.ok(world.stats.juggles >= 1); assert.ok(world.fighters[1].y > 0);
});
test('light, heavy and forward special form a three-hit cancel string', () => {
  const world = fresh(); close(world); press(world, 0, { light: true });
  for (let i = 0; i < 30 && world.stats.hits < 1; i++) advance(world, 1);
  press(world, 0, { heavy: true });
  for (let i = 0; i < 40 && world.stats.hits < 2; i++) advance(world, 1);
  press(world, 0, { special: true, axis: 1 });
  for (let i = 0; i < 50 && world.stats.hits < 3; i++) advance(world, 1);
  assert.equal(world.fighters[0].combo, 3);
});

console.log(`${tests.length} combat checks passed: ${tests.join('; ')}`);
