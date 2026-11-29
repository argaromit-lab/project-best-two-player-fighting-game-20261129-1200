import { InputHub } from './input.js';
import { FIGHTERS, STAGES, attackFor, makeFighter, resetFighter } from './fighters.js';
import { CombatAudio } from './audio.js';
import { ArenaRenderer } from './renderer.js';

const STEP = 1 / 60;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const dist = (a, b) => Math.abs(a.x - b.x);
const query = new URLSearchParams(location.search);
const canvas = document.querySelector('#game'); const status = document.querySelector('#status');
const input = new InputHub(); const audio = new CombatAudio(); const renderer = new ArenaRenderer(canvas);
const game = { screen: 'menu', phase: 'menu', clock: 0, timer: 99, stageIndex: 1, p1Index: 0, p2Index: 1, cpu: false, audio, stage: STAGES[1], p1: makeFighter(0, 0), p2: makeFighter(1, 1), effects: [], hitstop: 0, shake: 0, winner: 0, roundMessage: '', demo: query.get('shot') === 'play' };
game.p1.spec = FIGHTERS[game.p1Index]; game.p2.spec = FIGHTERS[game.p2Index];

input.onMute = () => { audio.start(); audio.toggle(); announce(`Sound ${audio.muted ? 'muted' : 'on'}`); };
window.addEventListener('resize', () => renderer.resize()); renderer.resize();
canvas.addEventListener('pointerdown', (event) => { audio.start(); const rect = canvas.getBoundingClientRect(); const y = (event.clientY - rect.top) / rect.height * 720; if (game.screen === 'menu' && y > 285 && y < 530) startMatch(); });

function announce(text) { status.textContent = text; }
function startMatch() { audio.start(); audio.menu(); game.screen = 'match'; game.phase = 'fight'; game.timer = 99; game.stage = STAGES[game.stageIndex]; game.p1 = makeFighter(game.p1Index, 0); game.p2 = makeFighter(game.p2Index, 1); game.effects.length = 0; game.winner = 0; game.clock = 0; game.hitstop = 0; announce('Fight started. Read the distance and make the bell ring.'); if (game.demo) { game.p1.x = 510; game.p2.x = 710; } }
function returnToMenu() { game.screen = 'menu'; game.phase = 'menu'; game.demo = false; announce('Fighter desk open. Press Enter for Quick Fight.'); }
function rematch() { startMatch(); }

function controlsFor(fighter) {
  return fighter.side === 0 ? { left: 'KeyA', right: 'KeyD', up: 'KeyW', light: 'KeyJ', heavy: 'KeyK', special: 'KeyL', throw: 'KeyU', dash: 'KeyI', guard: 'KeyO' } : { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', light: 'Numpad1', heavy: 'Numpad2', special: 'Numpad3', throw: 'Numpad0', dash: 'Period', guard: 'Slash' };
}
function inputFor(fighter) { const c = controlsFor(fighter); const forward = fighter.facing > 0 ? c.right : c.left; const back = fighter.facing > 0 ? c.left : c.right; return { left: input.down(c.left), right: input.down(c.right), jump: input.tap(c.up), light: input.tap(c.light), heavy: input.tap(c.heavy), special: input.tap(c.special), throw: input.tap(c.throw), dash: input.tap(c.dash), guard: input.down(c.guard), forward: input.down(forward), back: input.down(back) }; }
function updateFighter(fighter, opponent, controls) {
  if (fighter.flash > 0) fighter.flash--;
  if (fighter.comboTimer > 0) fighter.comboTimer--; else fighter.combo = 0;
  if (fighter.y > 0 || fighter.vy !== 0) { fighter.vy -= .8; fighter.y += fighter.vy; if (fighter.y <= 0) { fighter.y = 0; fighter.vy = 0; fighter.jumpFrames = 0; if (fighter.state === 'jump') fighter.state = 'idle'; } }
  if (fighter.hitstun > 0) { fighter.hitstun--; fighter.state = 'hitstun'; fighter.vx *= .88; if (fighter.hitstun === 0) fighter.state = 'idle'; return; }
  if (fighter.blockstun > 0) { fighter.blockstun--; fighter.state = 'block'; if (fighter.blockstun === 0) fighter.state = 'idle'; return; }
  if (fighter.attack) { fighter.attack.frame++; fighter.attackFrame = fighter.attack.frame; if (fighter.attack.frame >= fighter.attack.total) { fighter.attack = null; fighter.state = 'idle'; fighter.stateFrames = 0; } else { fighter.state = fighter.attack.frame < fighter.attack.startup ? 'startup' : fighter.attack.frame < fighter.attack.startup + fighter.attack.active ? 'active' : 'recovery'; } return; }
  if (fighter.dashFrames > 0) { fighter.dashFrames--; fighter.state = 'dash'; fighter.x += fighter.facing * 10; if (fighter.dashFrames === 0) fighter.state = 'idle'; return; }
  if (controls.guard && fighter.y === 0) { if (fighter.state !== 'block') fighter.blockStart = 0; fighter.blockStart++; fighter.state = 'block'; fighter.vx = 0; return; }
  fighter.state = 'idle'; fighter.stateFrames++;
  if (controls.jump && fighter.y === 0) { fighter.vy = 14; fighter.y = 1; fighter.state = 'jump'; fighter.jumpFrames = 1; return; }
  const move = (controls.right ? 1 : 0) - (controls.left ? 1 : 0); fighter.vx = move * fighter.spec.speed; fighter.x += fighter.vx;
  if (controls.dash && fighter.meter >= 8) { fighter.meter -= 8; fighter.dashFrames = 8; fighter.state = 'dash'; return; }
  let kind = null; if (controls.throw) kind = 'throw'; else if (controls.special) kind = 'special'; else if (controls.heavy) kind = 'heavy'; else if (controls.light) kind = 'light';
  if (kind) { fighter.attack = attackFor(fighter, kind, controls.forward ? 'forward' : controls.back ? 'back' : 'neutral'); fighter.attackFrame = 0; fighter.state = 'startup'; if (kind === 'special' && fighter.meter >= 45) { fighter.meter -= 45; fighter.overdrive = true; fighter.attack.damage += 12; fighter.attack.range += 18; } }
  fighter.x = clamp(fighter.x, 140, 1140); if (dist(fighter, opponent) < 65) { fighter.x += fighter.x < opponent.x ? -1 : 1; }
}
function updateCpu() { const f = game.p2; const o = game.p1; const d = dist(f, o); if (f.attack || f.hitstun || f.blockstun) return inputFor(f); const pseudo = { left: o.x > f.x + 90, right: o.x < f.x - 90, jump: false, light: false, heavy: false, special: false, throw: false, dash: false, guard: false, forward: true, back: false }; const tick = Math.floor(game.clock * 60); if (d < 155 && tick % 48 === 0) pseudo.heavy = true; else if (d < 260 && tick % 72 === 0) pseudo.special = true; else if (d > 290 && tick % 90 === 0) pseudo.dash = true; else if (d < 145 && game.p1.attack && tick % 20 < 10) pseudo.guard = true; return pseudo; }
function attackHit(attacker, defender) {
  const a = attacker.attack; if (!a || a.hasHit || a.frame < a.startup || a.frame >= a.startup + a.active) return;
  const reach = a.range + (attacker.facing === 1 ? defender.x - attacker.x : attacker.x - defender.x); const facingTarget = attacker.facing === 1 ? defender.x > attacker.x - 8 : defender.x < attacker.x + 8; if (reach < 0 || !facingTarget || Math.abs(defender.y - attacker.y) > 120) return;
  a.hasHit = true; const guarding = defender.state === 'block' && a.kind !== 'throw'; const perfect = guarding && defender.blockStart <= 8; const x = (attacker.x + defender.x) / 2; const y = 580 - Math.max(attacker.y, defender.y) - 96;
  if (perfect) { attacker.hitstun = 24; attacker.attack = null; attacker.state = 'hitstun'; defender.meter = clamp(defender.meter + 12, 0, 100); addEffect({ type: 'ring', x, y, size: 36, life: 22, max: 22, color: '#e7f5ff' }); audio.parry(); game.hitstop = 12; game.shake = 15; announce(`${defender.spec.name} parries the strike`); return; }
  if (guarding) { defender.health = clamp(defender.health - a.damage * .12, 0, 100); defender.blockstun = a.heavy ? 14 : 9; defender.meter = clamp(defender.meter + 2, 0, 100); attacker.meter = clamp(attacker.meter + 1, 0, 100); addEffect({ type: 'spark', x, y, life: 15, max: 15, color: '#8ce6e8' }); audio.block(); game.hitstop = 4; game.shake = 5; announce('Guard impact'); return; }
  const scale = clamp(1 - attacker.combo * .055, .58, 1); const damage = a.damage * scale; defender.health = clamp(defender.health - damage, 0, 100); defender.hitstun = a.heavy ? 22 : 13; defender.vx = attacker.facing * (a.heavy ? 8 : 4); defender.flash = 8; attacker.combo++; attacker.comboTimer = 70; attacker.meter = clamp(attacker.meter + (a.heavy ? 7 : 4), 0, 100); defender.meter = clamp(defender.meter + 2, 0, 100); addEffect({ type: 'spark', x, y, life: 20, max: 20, color: a.heavy ? '#ffcf67' : attacker.spec.accent }); addEffect({ type: a.heavy ? 'slash' : 'dust', x, y: 580 - defender.y, size: a.heavy ? a.range * .62 : 22, life: a.heavy ? 18 : 14, max: a.heavy ? 18 : 14, color: attacker.spec.color }); audio.hit(a.heavy); game.hitstop = a.heavy ? 10 : 5; game.shake = a.heavy ? 13 : 7; announce(`${attacker.spec.name}: ${a.kind} connects`);
  if (defender.health <= 0) finishRound(attacker.side);
}
function addEffect(effect) { game.effects.push(effect); }
function finishRound(side) { if (game.phase !== 'fight') return; game.phase = 'roundEnd'; game.winner = side; game[side === 0 ? 'p1' : 'p2'].rounds++; audio.round(); if (game[side === 0 ? 'p1' : 'p2'].rounds >= 2) { game.phase = 'results'; game.screen = 'match'; announce(`${side === 0 ? game.p1.spec.name : game.p2.spec.name} wins the Bellforge`); } }
function nextRound() { game.phase = 'fight'; game.timer = 99; resetFighter(game.p1, 0); resetFighter(game.p2, 1); announce('New round. Find the opening.'); }
function update(dt) {
  game.clock += dt; if (game.screen === 'menu') { if (input.tap('Enter') || input.tap('NumpadEnter')) startMatch(); if (input.tap('KeyC')) game.cpu = !game.cpu; if (input.tap('KeyS')) { game.stageIndex = (game.stageIndex + 1) % STAGES.length; game.stage = STAGES[game.stageIndex]; } if (input.tap('KeyQ')) { game.p1Index = (game.p1Index + FIGHTERS.length - 1) % FIGHTERS.length; game.p1 = makeFighter(game.p1Index, 0); } if (input.tap('KeyE')) { game.p1Index = (game.p1Index + 1) % FIGHTERS.length; game.p1 = makeFighter(game.p1Index, 0); } if (input.tap('KeyZ')) { game.p2Index = (game.p2Index + FIGHTERS.length - 1) % FIGHTERS.length; game.p2 = makeFighter(game.p2Index, 1); } if (input.tap('KeyX')) { game.p2Index = (game.p2Index + 1) % FIGHTERS.length; game.p2 = makeFighter(game.p2Index, 1); } input.endFrame(); return; }
  if (game.phase === 'results') { if (input.tap('KeyR')) rematch(); if (input.tap('Enter')) returnToMenu(); input.endFrame(); return; }
  if (game.phase === 'roundEnd') { if (game.clock % 1 < dt || input.tap('Enter')) { if (game.p1.rounds >= 2 || game.p2.rounds >= 2) game.phase = 'results'; else nextRound(); } input.endFrame(); return; }
  if (game.hitstop > 0) { game.hitstop--; game.effects.forEach((e) => e.life--); input.endFrame(); return; }
  game.timer = Math.max(0, game.timer - dt); const c1 = inputFor(game.p1); const c2 = game.cpu ? updateCpu() : inputFor(game.p2); updateFighter(game.p1, game.p2, c1); updateFighter(game.p2, game.p1, c2); if (game.p1.x > game.p2.x) { game.p1.facing = -1; game.p2.facing = 1; } else { game.p1.facing = 1; game.p2.facing = -1; } attackHit(game.p1, game.p2); attackHit(game.p2, game.p1); if (game.timer <= 0) finishRound(game.p1.health >= game.p2.health ? 0 : 1); game.effects.forEach((e) => e.life--); game.effects = game.effects.filter((e) => e.life > 0); game.shake *= .85; input.endFrame();
}
function render() { if (game.demo && game.phase === 'fight' && game.clock > 1.1 && game.p1.state === 'idle') { game.p1.attack = attackFor(game.p1, 'heavy'); game.p2.attack = attackFor(game.p2, 'special'); } renderer.frame(game); }
let previous = performance.now(); let accumulator = 0;
function loop(now) { const delta = Math.min(.1, (now - previous) / 1000); previous = now; accumulator += delta; while (accumulator >= STEP) { update(STEP); accumulator -= STEP; } render(); requestAnimationFrame(loop); }
if (query.get('shot') === 'play' || query.get('shot') === 'end') { startMatch(); if (query.get('shot') === 'end') { game.p1.health = 18; game.p2.health = 0; game.p1.rounds = 2; game.winner = 0; game.phase = 'results'; } }
requestAnimationFrame(loop);
