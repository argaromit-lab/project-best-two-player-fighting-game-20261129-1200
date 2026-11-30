import { InputHub, emptyInput } from './input.js';
import { FIGHTERS, STAGES } from './fighters.js';
import { createMatch, stepMatch, TICK_RATE } from './combat.js';
import { sparringInput } from './cpu.js';
import { CombatAudio } from './audio.js';
import { ArenaRenderer } from './renderer.js';
import { COSTUMES, WEAPONS } from './loadouts.js';

const canvas = document.querySelector('#game');
const renderer = new ArenaRenderer(canvas);
const input = new InputHub();
const audio = new CombatAudio();
const selectDialog = document.querySelector('#select-dialog');
const guideDialog = document.querySelector('#guide-dialog');
const status = document.querySelector('#status');
const pauseLayer = document.querySelector('#pause-layer');
const launchHint = document.querySelector('#launch-hint');
const settings = { p1: 0, p2: 1, stage: 0, mode: 'versus', costume1: 0, costume2: 0, weapon1: 0, weapon2: 0 };
let world = createMatch(settings);
let ready = false;
let paused = false;
let lastAnnouncement = '';
let accumulator = 0;
let lastTime = performance.now();
const STEP = 1 / TICK_RATE;
const qa = new URLSearchParams(location.search).get('qa') === '1';

function announce(text) { if (lastAnnouncement !== text) { status.textContent = text; lastAnnouncement = text; } }
function startFight() {
  audio.start(); world = createMatch(settings); ready = true; paused = false; accumulator = 0;
  launchHint.hidden = true; pauseLayer.hidden = true; selectDialog.close(); guideDialog.close();
  input.clear(); audio.menu(); announce('Fight ready. Player one uses WASD and FGH. Player two uses arrows and JKL.');
  canvas.focus();
}
function setPause(value) {
  if (!ready || world.phase === 'matchEnd') return;
  paused = value; pauseLayer.hidden = !paused; input.clear();
  document.querySelector('#pause-button').textContent = paused ? 'Resume' : 'Pause';
  announce(paused ? 'Fight paused.' : 'Fight resumed.');
}
function openSelect() { input.clear(); selectDialog.showModal(); }
function openGuide() { input.clear(); guideDialog.showModal(); }

function buildFighterDesk() {
  const grid = document.querySelector('#fighter-grid');
  FIGHTERS.forEach((fighter, index) => {
    const card = document.createElement('article'); card.className = 'fighter-card';
    const portrait = document.createElement('canvas'); portrait.width = 210; portrait.height = 205; portrait.setAttribute('aria-label', `${fighter.name}, ${fighter.role}`);
    const name = document.createElement('h2'); name.textContent = fighter.name; name.style.color = fighter.color;
    const role = document.createElement('p'); role.className = 'role'; role.textContent = fighter.role;
    const description = document.createElement('p'); description.textContent = fighter.description;
    card.append(portrait, name, role, description); grid.append(card); renderer.portrait(portrait, fighter);
    for (const id of ['p1-select', 'p2-select']) { const option = document.createElement('option'); option.value = String(index); option.textContent = `${fighter.name} / ${fighter.role}`; document.getElementById(id).append(option); }
  });
  STAGES.forEach((stage, index) => { const option = document.createElement('option'); option.value = String(index); option.textContent = stage.name; document.querySelector('#stage-select').append(option); });
  document.querySelector('#p2-select').value = '1';
  for(const side of [1,2]){
    const fighterSelect=document.getElementById(`p${side}-select`);
    const costumeSelect=document.getElementById(`costume${side}-select`),weaponSelect=document.getElementById(`weapon${side}-select`);
    const preview=()=>renderer.portrait(document.getElementById(`p${side}-preview`),FIGHTERS[Number(fighterSelect.value)],side-1,{costume:Number(costumeSelect.value),weapon:Number(weaponSelect.value)});
    const refresh=()=>{const id=FIGHTERS[Number(fighterSelect.value)].id;for(const [select,entries] of [[costumeSelect,COSTUMES[id]],[weaponSelect,WEAPONS[id]]]){const previous=select.value;select.replaceChildren(...entries.map((entry,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent=entry.name;return option;}));select.value=previous&&Number(previous)<entries.length?previous:'0';}preview();};
    fighterSelect.addEventListener('change',refresh);costumeSelect.addEventListener('change',preview);weaponSelect.addEventListener('change',preview);refresh();
  }
}

document.querySelector('#quick-fight').addEventListener('click', startFight);
document.querySelector('#open-select').addEventListener('click', openSelect);
document.querySelector('#select-button').addEventListener('click', openSelect);
document.querySelector('#brand').addEventListener('click', (event) => { event.preventDefault(); openSelect(); });
document.querySelector('#guide-button').addEventListener('click', openGuide);
document.querySelector('#close-guide').addEventListener('click', () => guideDialog.close());
document.querySelector('#pause-button').addEventListener('click', () => setPause(!paused));
document.querySelector('#resume-button').addEventListener('click', () => setPause(false));
document.querySelector('#rematch-button').addEventListener('click', startFight);
document.querySelector('#mute-button').addEventListener('click', toggleMute);
document.querySelector('#motion-checkbox').addEventListener('change', (event) => { renderer.motion = event.target.checked; });
document.querySelector('#start-selected').addEventListener('click', () => {
  settings.p1 = Number(document.querySelector('#p1-select').value); settings.p2 = Number(document.querySelector('#p2-select').value);
  for(const key of ['costume1','costume2','weapon1','weapon2'])settings[key]=Number(document.getElementById(`${key}-select`).value);
  settings.stage = Number(document.querySelector('#stage-select').value); settings.mode = document.querySelector('#mode-select').value; startFight();
});

function toggleMute() {
  audio.start(); audio.toggle(); const button = document.querySelector('#mute-button'); button.textContent = audio.muted ? 'Sound off' : 'Sound on'; button.setAttribute('aria-pressed', String(audio.muted));
}
window.addEventListener('keydown', (event) => {
  if (event.repeat || selectDialog.open || guideDialog.open) return;
  if (event.code === 'KeyM') toggleMute();
  if (event.code === 'Escape') setPause(!paused);
  if (event.code === 'KeyR' && ready && world.phase === 'matchEnd') startFight();
  if (event.code === 'Enter') { event.preventDefault(); if (!ready) startFight(); else if (world.phase === 'matchEnd') openSelect(); }
  if (event.key === '?') openGuide();
});
window.addEventListener('blur', () => { if (ready) setPause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && ready) setPause(true); });
window.addEventListener('resize', () => renderer.resize());

function consumeEvents() {
  for (const event of world.events) {
    if (event.type === 'hit') audio.hit(event.heavy);
    if (event.type === 'block') audio.block();
    if (event.type === 'parry' || event.type === 'counter') audio.parry();
    if (event.type === 'super' || event.type === 'round') audio.round();
    if (event.type === 'round') announce(event.winner < 0 ? 'Double knockout.' : `${world.fighters[event.winner].spec.name} wins ${event.match ? 'the match' : 'the round'}.`);
  }
}

function tick() {
  if (!ready || paused || selectDialog.open || guideDialog.open) { input.endTick(); return; }
  const inputs = world.fighters.map((fighter, side) => settings.mode === 'training' && side === 1 ? sparringInput(world, side) : input.read(side, fighter.facing));
  stepMatch(world, inputs); input.endTick(); consumeEvents();
  if (world.phase === 'fight') audio.pulse(world.tick, 1 - Math.min(world.fighters[0].hp, world.fighters[1].hp) / 1000);
}
function frame(now) {
  accumulator += Math.min(.1, Math.max(0, (now - lastTime) / 1000)); lastTime = now;
  while (accumulator >= STEP) { tick(); accumulator -= STEP; }
  renderer.render(world); requestAnimationFrame(frame);
}
buildFighterDesk();
renderer.motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelector('#motion-checkbox').checked = renderer.motion;
document.fonts.ready.then(() => renderer.render(world));
requestAnimationFrame(frame);

// Explicit opt-in QA surface. It advances the real simulation and never paints an alternate screenshot.
if (qa) {
  window.bellforgeQA = {
    start(options = {}) { Object.assign(settings, options); startFight(); },
    step(frames, commands = {}) { for (let i = 0; i < frames; i++) { stepMatch(world, [Object.assign(emptyInput(), commands.p1), Object.assign(emptyInput(), commands.p2)]); } renderer.render(world); },
    snapshot() { return JSON.parse(JSON.stringify(world)); },
    pause(value = true) { paused = value; pauseLayer.hidden = true; },
    render() { renderer.render(world); },
    options() { return { ...settings }; }
  };
}
