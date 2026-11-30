import { createAttack, createFighter, STAGES } from './fighters.js';
import { emptyInput } from './input.js';
import { stepCloth } from './fighter-rig.js';

export const TICK_RATE = 60;
export const FLOOR = 615;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const priority = { light: 1, heavy: 2, special: 3, throw: 4 };

export function createMatch({ p1 = 0, p2 = 1, stage = 0, mode = 'versus', seed = 7391, costume1 = 0, costume2 = 0, weapon1 = 0, weapon2 = 0 } = {}) {
  return { fighters: [createFighter(p1, 0, costume1, weapon1), createFighter(p2, 1, costume2, weapon2)], stage: STAGES[stage], stageIndex: stage, mode, seed,
    tick: 0, fightTicks: 90 * 60, phase: 'intro', phaseAge: 0, round: 1, winner: null, roundWinner: null,
    hitstop: 0, shake: 0, effects: [], projectiles: [], events: [], callout: '', calloutLife: 0, cinematic: null, stats: { hits: 0, blocks: 0, parries: 0, throws: 0, guardBreaks: 0, wallBounces: 0, juggles: 0, superHits: 0 } };
}

function random(world) {
  let value = world.seed | 0; value ^= value << 13; value ^= value >>> 17; value ^= value << 5; world.seed = value >>> 0;
  return world.seed / 4294967296;
}

function event(world, type, data = {}) { world.events.push({ type, ...data }); }
function callout(world, text, frames = 60) { world.callout = text; world.calloutLife = frames; }
function burst(world, x, y, color, heavy = false, type = 'hit') {
  world.effects.push({ type, x, y, color, age: 0, life: heavy ? 28 : 18, radius: heavy ? 72 : 46 });
  for (let i = 0; i < (heavy ? 16 : 9); i++) {
    const angle = random(world) * Math.PI * 2; const speed = 2 + random(world) * 9;
    world.effects.push({ type: 'particle', eventKind:type, x, y, color: [color,'#fff4d8','#ffbb53','#61edff'][i%4], vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: 16 + Math.floor(random(world) * 15), radius: 1.5 + random(world) * 3 });
  }
}

function rememberCommands(world, fighter, input) {
  fighter.buffer = fighter.buffer.filter((command) => command.expires >= world.tick);
  const direction = input.down ? 'down' : input.up ? 'up' : input.axis === fighter.facing ? 'forward' : input.back || input.axis === -fighter.facing ? 'back' : 'neutral';
  for (const kind of ['light', 'heavy', 'special', 'throw', 'dash', 'jump']) {
    if (input[kind]) fighter.buffer.push({ kind, direction, axis: input.axis, tick: world.tick, expires: world.tick + 12 });
  }
  if (fighter.buffer.length > 8) fighter.buffer.splice(0, fighter.buffer.length - 8);
}

function beginAttack(world, fighter, command) {
  fighter.attack = createAttack(fighter, command); fighter.age = 0; fighter.state = 'startup'; fighter.lastMove = fighter.attack.name;
  if (fighter.attack.superMove) {
    fighter.meter = 0; world.hitstop = 16; world.shake = 9; world.cinematic = { side: fighter.side, age: 0, life: 100 }; callout(world, `${fighter.spec.name} / Bellbreak`, 90);
    burst(world, fighter.x, FLOOR - fighter.y - 104, fighter.spec.light, true, 'super'); event(world, 'super');
  }
  if (fighter.attack.lift) { fighter.vy = fighter.attack.lift; fighter.y = Math.max(1, fighter.y); fighter.invulnerable = 7; }
  if (fighter.spec.id === 'luma' && command.kind === 'special' && command.direction === 'neutral' && !fighter.y) { fighter.vy = 9; fighter.y = 1; }
  event(world, 'swing', { heavy: command.kind !== 'light', side: fighter.side });
}

function physics(fighter) {
  if (fighter.y > 0 || fighter.vy > 0) {
    fighter.y += fighter.vy; fighter.vy -= .8;
    if (fighter.y <= 0) { fighter.y = 0; fighter.vy = 0; fighter.wallBounced = false; }
  }
  const next = fighter.x + fighter.vx;
  if ((next < 120 || next > 1160) && Math.abs(fighter.vx) >= 5 && (fighter.stun || fighter.down) && !fighter.wallBounced) {
    fighter.vx = -fighter.vx * .78; fighter.vy = 10; fighter.y = Math.max(1, fighter.y); fighter.down = Math.max(24, fighter.down); fighter.wallBounced = true;
  }
  fighter.x = clamp(next, 120, 1160);
  fighter.vx *= .79;
}

function updateFighter(world, fighter, opponent, input) {
  stepCloth(fighter,world.tick);
  fighter.age++;
  for (const key of ['flash', 'parry', 'parryLock', 'invulnerable', 'recoverGuard']) fighter[key] = Math.max(0, fighter[key] - 1);
  fighter.comboAge = Math.max(0, fighter.comboAge - 1); if (!fighter.comboAge) { fighter.combo = 0; fighter.comboDamage = 0; }
  if (!fighter.recoverGuard && fighter.guard < 100) fighter.guard = Math.min(100, fighter.guard + .2);
  if (input.guard && !fighter.lastGuard && !fighter.parryLock && !fighter.stun && !fighter.down && !fighter.attack) { fighter.parry = 5; fighter.parryLock = 25; }
  fighter.lastGuard = input.guard;
  fighter.low = input.down && fighter.y < 1;
  if (fighter.hp <= 0) { fighter.state = 'ko'; physics(fighter); return; }
  if (fighter.down > 0) { fighter.down--; fighter.state = 'down'; if (!fighter.down) { fighter.invulnerable = 12; fighter.state = 'idle'; } physics(fighter); return; }
  if (fighter.stun > 0) {
    fighter.stun--; physics(fighter);
    if (!fighter.stun) { fighter.state = 'idle'; fighter.receivedChain = 0; }
    return;
  }
  const bufferedAttack = [...fighter.buffer].reverse().find((command) => priority[command.kind]);
  if (fighter.attack) {
    const attack = fighter.attack;
    const lightChain=attack.kind==='light'&&bufferedAttack?.kind==='light'&&attack.chainIndex<3;
    if (attack.connected && attack.kind !== 'throw' && bufferedAttack && (priority[bufferedAttack.kind] > priority[attack.kind] || lightChain) && bufferedAttack.kind !== 'throw' && attack.frame >= attack.startup) {
      fighter.buffer = fighter.buffer.filter((command) => command !== bufferedAttack); beginAttack(world, fighter, {...bufferedAttack,chainIndex:lightChain?attack.chainIndex+1:1}); physics(fighter); return;
    }
    attack.frame++;
    fighter.state = attack.frame < attack.startup ? 'startup' : attack.frame < attack.startup + attack.active ? 'active' : 'recovery';
    if (attack.counter && attack.frame >= 5 && attack.frame < attack.startup) fighter.state = 'counter';
    if (attack.pose==='sweep'&&attack.kind!=='light'&&attack.frame>=attack.startup-3&&attack.frame<attack.startup+attack.active) fighter.vx+=fighter.facing*1.8;
    if (attack.kind === 'special' && !attack.projectile && !attack.counter && !attack.lift && attack.direction !== 'down' && attack.frame >= attack.startup - 3 && attack.frame < attack.startup + attack.active) fighter.vx += fighter.facing * (attack.superMove ? 4 : fighter.spec.id === 'ember' ? 2.7 : 1.5);
    if(attack.kind==='heavy'&&attack.frame===attack.startup)burst(world,fighter.x+fighter.facing*70,FLOOR,fighter.spec.color,true,'shockwave');
    if (attack.projectile && attack.frame >= attack.startup && !attack.spent) {
      attack.spent = true; world.projectiles.push({ owner: fighter.side, x: fighter.x + fighter.facing * 84, y: fighter.y + 117, vx: fighter.facing * fighter.spec.waveSpeed, life: 95, damage: attack.damage, color: fighter.spec.color,archetype:fighter.spec.id });
    }
    if (attack.frame >= attack.total) { fighter.attack = null; fighter.state = 'idle'; fighter.age = 0; }
    physics(fighter); return;
  }
  if (fighter.dash > 0) {
    fighter.dash--; fighter.state = 'dash'; fighter.x = clamp(fighter.x + fighter.dashDir * 11, 120, 1160); physics(fighter); return;
  }
  if (fighter.y < 1) fighter.facing = opponent.x < fighter.x ? -1 : 1;
  if (bufferedAttack) {
    fighter.buffer = fighter.buffer.filter((command) => command !== bufferedAttack); beginAttack(world, fighter, bufferedAttack); physics(fighter); return;
  }
  const jump = fighter.buffer.find((command) => command.kind === 'jump');
  const dash = fighter.buffer.find((command) => command.kind === 'dash');
  if (jump && fighter.y < 1) { fighter.buffer = fighter.buffer.filter((command) => command !== jump); fighter.vy = fighter.spec.id === 'luma' ? 16 : 14.6; fighter.y = 1; event(world, 'jump'); }
  if (dash && fighter.y < 1 && fighter.guard >= 12) {
    fighter.buffer = fighter.buffer.filter((command) => command !== dash); fighter.dash = 10; fighter.dashDir = dash.axis || fighter.facing; fighter.guard -= 12;
    if (fighter.dashDir === -fighter.facing) fighter.invulnerable = 5;
    burst(world, fighter.x, FLOOR + 2, '#c5b597', false, 'dust'); event(world, 'dash'); physics(fighter); return;
  }
  const blocking = input.guard || (input.back && fighter.y < 1);
  if (blocking && fighter.y < 1) { fighter.state = 'guard'; fighter.vx = input.guard ? 0 : input.axis * fighter.spec.speed * .32; }
  else { fighter.state = fighter.y > 0 ? 'jump' : input.down ? 'crouch' : input.axis ? 'walk' : 'idle'; fighter.vx = input.axis * fighter.spec.speed * (fighter.y > 0 ? .86 : input.down ? .25 : 1); }
  physics(fighter);
}

export function attackBox(fighter) {
  const attack = fighter.attack; if (!attack) return null;
  const low = attack.level === 'low'; const up = attack.lift > 0;
  const width = attack.reach;
  return { x: fighter.facing > 0 ? fighter.x : fighter.x - width, y: FLOOR - fighter.y - (low ? 65 : up ? 210 : 149), w: width, h: low ? 62 : up ? 198 : 117 };
}

function bodyBox(fighter) {
  const height = fighter.low ? 110 : fighter.spec.height;
  return { x: fighter.x - fighter.spec.width, y: FLOOR - fighter.y - height, w: fighter.spec.width * 2, h: height };
}

function overlaps(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

function pendingHit(attacker, defender) {
  const attack = attacker.attack;
  if (!attack || attack.spent || attack.frame < attack.nextHitFrame || attack.projectile || attack.frame < attack.startup || attack.frame >= attack.startup + attack.active || defender.hp <= 0 || (defender.down > 0 && defender.y <= 0) || defender.invulnerable) return null;
  if (attack.kind === 'throw' && (defender.y > 8 || attacker.y > 8 || defender.stun > 0)) return null;
  if (!attack.superMove && !overlaps(attackBox(attacker), bodyBox(defender))) return null;
  return { attacker, defender, attack, projectile: null };
}

function landHit(world, hit) {
  const { attacker, defender, attack, projectile } = hit;
  attack.spent = true;
  attack.hits = (attack.hits || 0) + 1;
  if (attack.superMove && attack.hits < 3) { attack.spent = false; attack.nextHitFrame = attack.frame + 7; }
  const x = projectile ? projectile.x : defender.x - attacker.facing * 18;
  const y = FLOOR - defender.y - (attack.level === 'low' ? 40 : 154);
  const heavy = attack.kind !== 'light';
  if (attack.kind === 'throw' && defender.buffer.some((command) => command.kind === 'throw' && world.tick - command.tick <= 9)) {
    attacker.stun = 12; defender.stun = 12; attacker.attack = null; defender.attack = null; attacker.vx = -attacker.facing * 8; defender.vx = attacker.facing * 8;
    callout(world, 'Throw escape'); burst(world, x, y, '#d4ece8', false, 'guard'); event(world, 'tech'); return;
  }
  if (defender.state === 'counter' && !projectile && attack.kind !== 'throw') {
    defender.attack = null; defender.state = 'idle'; defender.stun = 0;
    attacker.attack = null; attacker.state = 'hit'; attacker.stun = 35; attacker.hp = Math.max(0, attacker.hp - 170); attacker.vx = -attacker.facing * 18; attacker.flash = 8;
    defender.meter = clamp(defender.meter + 20, 0, 100); world.stats.hits++; callout(world, 'Iron reversal'); burst(world, x, y, '#ffe1a1', true); world.hitstop = 12; world.shake = 12; event(world, 'counter'); return;
  }
  const guarding = (defender.state === 'guard' || defender.state === 'block') && attack.kind !== 'throw' && (attack.level === 'mid' || (attack.level === 'low' ? defender.low : !defender.low));
  if (guarding && defender.parry > 0) {
    if (!projectile) { attacker.stun = 29; attacker.state = 'hit'; attacker.attack = null; }
    defender.parry = 0; defender.meter = clamp(defender.meter + 18, 0, 100); defender.guard = Math.min(100, defender.guard + 12);
    world.hitstop = 10; world.shake = 5; world.stats.parries++; callout(world, 'Perfect parry'); burst(world, x, y, '#d7ffff', true, 'parry'); event(world, 'parry'); return;
  }
  if (guarding) {
    defender.guard = Math.max(0, defender.guard - (heavy ? 20 : 11)); defender.recoverGuard = 75; defender.vx = attacker.facing * (heavy ? 7 : 4); defender.state = 'block'; defender.stun = heavy ? 17 : 10;
    if (defender.guard > 0) {
      // Chip can never finish a round: the last opening must be earned.
      defender.hp = Math.max(1, defender.hp - (attack.kind === 'special' ? 7 : 0));
      world.stats.blocks++; burst(world, x, y, '#92e8ed', false, 'guard'); world.hitstop = 4; event(world, 'block'); return;
    }
    defender.stun = 52; defender.state = 'break'; world.stats.guardBreaks++; callout(world, 'Guard broken');
  }
  const counter = defender.attack && defender.attack.frame < defender.attack.startup;
  const punish = defender.state === 'recovery';
  const chain = defender.receivedChain;
  const airborneHit = defender.y > 5;
  const damage = Math.round(attack.damage * Math.max(.48, 1 - chain * .12) * (counter ? 1.12 : 1));
  defender.hp = Math.max(0, defender.hp - damage); defender.damageTaken += damage; defender.receivedChain++;
  defender.stun = Math.max(defender.stun, attack.kind === 'light' ? 21 : attack.kind === 'throw' ? 10 : 29);
  defender.state = 'hit'; defender.attack = null; defender.dash = 0; defender.flash = 9; defender.vx = attacker.facing * (heavy ? 12 : 6) / defender.spec.weight;
  if (attack.knockdown && (!attack.superMove || attack.hits >= 3)) { defender.down = attack.knockdown; defender.vy = 7; defender.y = Math.max(1, defender.y); }
  if (airborneHit || attack.lift) { defender.down = Math.max(defender.down, 24); defender.vy = attack.lift ? 13 : 8; defender.y = Math.max(1, defender.y); if (airborneHit) world.stats.juggles++; }
  if (attack.superMove) world.stats.superHits++;
  attack.connected = true; attacker.combo = chain + 1; attacker.comboDamage = (chain ? attacker.comboDamage : 0) + damage; attacker.comboAge = 110;
  attacker.meter = clamp(attacker.meter + (heavy ? 14 : 9), 0, 100); defender.meter = clamp(defender.meter + 5, 0, 100);
  world.stats.hits++; if (attack.kind === 'throw') world.stats.throws++;
  if (counter) callout(world, 'Counter hit'); else if (punish) callout(world, 'Recovery punish');
   burst(world, x, y, attacker.spec.color, heavy);
  if (attack.kind === 'heavy') burst(world, x, FLOOR, attacker.spec.color, true, 'shockwave');
  world.hitstop = attack.superMove ? 8 : 3.6; world.shake = heavy ? 11 : 5; event(world, 'hit', { heavy, counter, side: attacker.side });
}

function separateFighters(world) {
  const [a, b] = world.fighters;
  if (Math.abs(a.y - b.y) > 105 || a.down || b.down || a.hp <= 0 || b.hp <= 0) return;
  const min = a.spec.width + b.spec.width + 13; const distance = Math.abs(a.x - b.x);
  if (distance < min) {
    const direction = a.x < b.x ? 1 : -1; const overlap = (min - distance) / 2;
    a.x = clamp(a.x - direction * overlap, 120, 1160); b.x = clamp(b.x + direction * overlap, 120, 1160);
  }
}

function finishRound(world) {
  const [a, b] = world.fighters;
  if (a.hp > 0 && b.hp > 0 && world.fightTicks > 0) return;
  const winner = a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1;
  world.roundWinner = winner; world.phaseAge = 0;
  if (winner >= 0) world.fighters[winner].wins++;
  world.phase = winner >= 0 && world.fighters[winner].wins >= 2 ? 'matchEnd' : 'roundEnd';
  if (world.phase === 'matchEnd') world.winner = winner;
  for (const fighter of world.fighters) { fighter.attack = null; fighter.buffer = []; fighter.age = 0; fighter.state = fighter.hp <= 0 ? 'ko' : fighter.side === winner ? 'victory' : 'idle'; }
  world.projectiles = []; event(world, 'round', { winner, match: world.phase === 'matchEnd' });
}

function nextRound(world) {
  world.fighters = world.fighters.map((old) => { const fighter = createFighter(old.index, old.side, old.costume, old.weapon); fighter.wins = old.wins; fighter.meter = Math.min(100, old.meter + 10); return fighter; });
  world.round++; world.phase = 'intro'; world.phaseAge = 0; world.fightTicks = 90 * 60; world.effects = []; world.projectiles = []; world.calloutLife = 0;
}

export function stepMatch(world, inputs = [emptyInput(), emptyInput()]) {
  world.events = []; world.tick++; world.phaseAge++;
  if (world.cinematic && ++world.cinematic.age >= world.cinematic.life) world.cinematic = null;
  if (world.calloutLife > 0) world.calloutLife--;
  world.shake *= .83;
  for (const effect of world.effects) { effect.age++; if (effect.vx !== undefined) { effect.x += effect.vx; effect.y += effect.vy; effect.vy += .25; effect.vx *= .96; } }
  world.effects = world.effects.filter((effect) => effect.age < effect.life);
  if (world.phase === 'roundEnd' || world.phase === 'matchEnd') {
    for (const fighter of world.fighters) { fighter.age++; physics(fighter); }
    if (world.phase === 'roundEnd' && world.phaseAge >= 165) nextRound(world);
    return;
  }
  world.fighters.forEach((fighter, side) => rememberCommands(world, fighter, inputs[side]));
  if (world.phase === 'intro') {
    if (world.phaseAge >= 45 || inputs.some((input) => input.axis || input.light || input.heavy || input.special)) { world.phase = 'fight'; world.phaseAge = 0; event(world, 'start'); }
    else return;
  }
  if (world.hitstop > 0) { world.hitstop--; return; }
  if(world.cinematic&&world.cinematic.age<75&&world.tick%2)return;
  world.fightTicks = Math.max(0, world.fightTicks - 1);
  const [a, b] = world.fighters;
  const bouncedBefore = [a.wallBounced, b.wallBounced];
  updateFighter(world, a, b, inputs[0]); updateFighter(world, b, a, inputs[1]); separateFighters(world);
  world.fighters.forEach((fighter, side) => {
    if (fighter.wallBounced && !bouncedBefore[side]) { world.stats.wallBounces++; callout(world, 'Wall bounce'); burst(world, fighter.x, FLOOR - fighter.y - 80, fighter.spec.light, true); }
  });
  const hits = [pendingHit(a, b), pendingHit(b, a)].filter(Boolean);
  // Gather both intents before damage so same-frame trades never favor player one.
  for (const hit of hits) landHit(world, hit);
  for (const projectile of world.projectiles) {
    projectile.x += projectile.vx; projectile.life--;
    const defender = world.fighters[1 - projectile.owner];
    const box = { x: projectile.x - 16, y: FLOOR - projectile.y - 17, w: 32, h: 34 };
    if (projectile.life > 0 && !defender.invulnerable && (!defender.down || defender.y>0) && overlaps(box, bodyBox(defender))) {
      const attack = { kind: 'special', level: 'mid', damage: projectile.damage, connected: false, spent: false, knockdown: 0 };
      landHit(world, { attacker: world.fighters[projectile.owner], defender, attack, projectile }); projectile.life = 0;
    }
  }
  world.projectiles = world.projectiles.filter((projectile) => projectile.life > 0 && projectile.x > 50 && projectile.x < 1230);
  for (const fighter of world.fighters) {
    if (fighter.state === 'dash' || fighter.state === 'active') fighter.trail.unshift({ x: fighter.x, y: fighter.y });
    else fighter.trail.pop();
    fighter.trail = fighter.trail.slice(0, 4);
  }
  finishRound(world);
}
