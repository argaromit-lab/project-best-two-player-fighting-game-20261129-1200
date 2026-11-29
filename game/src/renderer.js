import { FLOOR, attackBox } from './combat.js';
import { StageArt } from './stage-art.js';
import { paintFighter } from './fighter-rig.js';

const TAU = Math.PI * 2;
const INK = '#172a36';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (v) => 1 - Math.pow(1 - clamp(v, 0, 1), 3);

function polygon(ctx, points, fill, stroke = null, width = 2) {
  ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}
function line(ctx, points, color, width = 2) {
  ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}
function ellipse(ctx, x, y, rx, ry, fill, stroke = null, width = 2) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}
function label(ctx, text, x, y, size = 16, color = '#fff0cc', align = 'left', family = '"Barlow", Arial') {
  ctx.font = `600 ${size}px ${family}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(text, x, y); ctx.textAlign = 'left';
}

export class ArenaRenderer {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d', { alpha: false }); this.motion = true; this.debug = false; this.scale = 1;
    this.stages = new StageArt(); this.resize();
  }
  resize() {
    const rect = this.canvas.getBoundingClientRect(); const dpr = Math.min(2, devicePixelRatio || 1);
    this.canvas.width = Math.round(rect.width * dpr); this.canvas.height = Math.round(rect.height * dpr);
  }
  render(world) {
    const ctx = this.ctx; const scale = Math.min(this.canvas.width / 1280, this.canvas.height / 720);
    const x = (this.canvas.width - 1280 * scale) / 2; const y = (this.canvas.height - 720 * scale) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#152833'; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(scale, 0, 0, scale, x, y); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const t = world.tick / 60; const [a, b] = world.fighters;
    const target = (a.x + b.x) / 2; const distance = Math.abs(a.x - b.x);
    const zoom = this.motion ? clamp(1.075 - distance / 10500, 1, 1.07) : 1;
    ctx.save();
    const shake = this.motion ? world.shake : 0;
    ctx.translate(Math.sin(world.tick * 2.8) * shake * .45, Math.cos(world.tick * 3.7) * shake * .25);
    ctx.translate(640, 450); ctx.scale(zoom, zoom); ctx.translate(-640 - clamp(target - 640, -100, 100) * .12, -450);
    this.drawStage(world, t, target);
    for (const fighter of world.fighters) this.drawShadow(fighter);
    for (const fighter of [...world.fighters].sort((l, r) => r.y - l.y)) {
      if (this.motion) for (let i = fighter.trail.length - 1; i >= 0; i--) this.drawFighter({ ...fighter, x: fighter.trail[i].x, y: fighter.trail[i].y }, t, .07 + (3 - i) * .025);
      this.drawFighter(fighter, t);
    }
    this.drawProjectiles(world); this.drawEffects(world);
    if (this.debug) this.drawHitboxes(world);
    this.drawForeground(world, t); ctx.restore();
    this.drawHud(world); this.drawCallouts(world);
    if (world.cinematic) this.drawSuper(world);
    if (world.phase === 'intro') this.drawRoundIntro(world);
    if (world.phase === 'roundEnd' || world.phase === 'matchEnd') this.drawResult(world);
  }
  drawStage(world, t, target) { this.stages.draw(this.ctx, world, t, target); }
  drawLegacyStage(world, t, target) {
    const ctx = this.ctx; const stage = world.stage;
    const sky = ctx.createLinearGradient(0, 0, 0, 580); stage.sky.forEach((c, i) => sky.addColorStop(i / 2, c)); ctx.fillStyle = sky; ctx.fillRect(-100, -50, 1480, 850);
    const parallax = (target - 640) * .025;
    // The sun and drifting cloud shelves live behind the entire industrial skyline.
    ellipse(ctx, stage.id === 'skyrail' ? 1010 : 945, 237, 81, 81, stage.id === 'skyrail' ? '#d8d7c7' : '#f5cf98');
    ellipse(ctx, stage.id === 'skyrail' ? 995 : 931, 222, 80, 80, stage.id === 'skyrail' ? stage.sky[0] : '#f5cf9810');
    ctx.save(); ctx.globalAlpha = .18;
    for (let i = 0; i < 9; i++) ellipse(ctx, (i * 189 + t * (i % 2 ? 2 : -2)) % 1500 - 100, 200 + (i * 37) % 160, 135, 14 + i % 4 * 6, '#fff1d5');
    ctx.restore();
    // Atmospheric foreground haze separates the distant roofline from the elevated action plane.
    ctx.save(); ctx.globalAlpha = .065;
    for (let i = 0; i < 3; i++) polygon(ctx, [[870 + i * 60, 180], [930 + i * 40, 180], [310 + i * 310, 640], [130 + i * 300, 640]], '#fffbeb');
    ctx.restore();
    polygon(ctx, [[-100, 450], [90, 410], [245, 438], [420, 398], [590, 440], [780, 421], [965, 394], [1160, 431], [1400, 399], [1400, 560], [-100, 560]], `${stage.sky[2]}45`);
    ctx.save(); ctx.translate(-parallax, 0);
    for (let i = 0; i < 18; i++) {
      const x = i * 83 - 70; const h = 65 + (i * 47) % 139; const y = 469 - h;
      ctx.fillStyle = stage.mid; ctx.globalAlpha = .62; ctx.fillRect(x, y, 65, h);
      polygon(ctx, [[x - 6, y], [x + 33, y - 29], [x + 71, y]], stage.mid);
      if (i % 3 === 0) { ctx.fillRect(x + 26, y - 63, 11, 45); line(ctx, [[x + 32, y - 63], [x + 32, y - 81]], stage.mid, 2); }
      ctx.globalAlpha = .58; ctx.fillStyle = '#f9c786';
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) if ((row + col + i) % 3) ctx.fillRect(x + 10 + col * 17, y + 17 + row * 25, 5, 10);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // An elevated train moves continuously and remains well behind the fight plane.
    line(ctx, [[-100, 377], [1400, 280]], stage.mid, 5); line(ctx, [[-100, 387], [1400, 290]], stage.mid, 2);
    for (let i = 0; i < 7; i++) line(ctx, [[i * 225, 380 - i * 15], [i * 225 - 40, 550]], `${stage.mid}cc`, 5);
    const trainX = ((t * 33) % 1900) - 450;
    ctx.save(); ctx.translate(trainX, 350 - trainX * .065); ctx.rotate(-.065);
    for (let i = 0; i < 3; i++) {
      polygon(ctx, [[i * 105, -39], [i * 105 + 87, -39], [i * 105 + 98, -20], [i * 105 + 98, 0], [i * 105, 0]], stage.dark, '#8f9391', 1);
      ctx.fillStyle = stage.accent; for (let j = 0; j < 4; j++) ctx.fillRect(i * 105 + 10 + j * 19, -29, 11, 15);
    }
    ctx.restore();
    this.drawMachinery(world, t);
    // All decoration near the floor sits below the fighters' action silhouettes.
    ctx.fillStyle = '#20353d'; ctx.fillRect(-100, FLOOR, 1480, 120);
    polygon(ctx, [[-80, FLOOR], [1360, FLOOR], [1325, FLOOR + 24], [-45, FLOOR + 24]], '#8e8271', '#222f34', 3);
    ctx.fillStyle = '#b8a787'; ctx.fillRect(-100, FLOOR, 1480, 4);
    for (let i = 0; i < 22; i++) {
      line(ctx, [[i * 64, FLOOR + 5], [i * 64 - 20, FLOOR + 20]], '#615f58', 1);
      ellipse(ctx, i * 64 + 24, FLOOR + 12, 2, 2, '#394a4b');
    }
    line(ctx, [[0, FLOOR + 36], [1280, FLOOR + 36]], '#b0a37d', 3);
    for (let i = 0; i < 11; i++) {
      polygon(ctx, [[i * 130 - 55, FLOOR + 39], [i * 130 + 64, 735], [i * 130 + 88, 735], [i * 130 - 31, FLOOR + 39]], '#182c33');
      line(ctx, [[i * 130 + 60, FLOOR + 38], [i * 130 - 29, 735]], '#445651', 5);
    }
    if (stage.id === 'skyrail') {
      ctx.save(); ctx.globalAlpha = .16; ctx.strokeStyle = '#d6ede9'; ctx.lineWidth = 1;
      for (let i = 0; i < 64; i++) { const rx = (i * 71 + t * 90) % 1400 - 60; const ry = (i * 43 + t * 300) % 620; line(ctx, [[rx, ry], [rx - 7, ry + 21]], '#cce2e8', 1); }
      ctx.restore();
    } else {
      ctx.save(); ctx.globalAlpha = .7;
      for (let i = 0; i < 27; i++) { const px = (i * 79 + t * 13) % 1420 - 70; const py = 190 + (i * 83 - t * 21) % 410; ellipse(ctx, px, py, i % 3 ? 1.5 : 2.5, i % 3 ? 1.5 : 2.5, stage.accent); }
      ctx.restore();
    }
  }
  drawMachinery(world, t) {
    const ctx = this.ctx; const stage = world.stage;
    // Giant bells are the visual signature of Bellforge, hung outside the central combat lane.
    for (const [x, y, size] of [[172, 258, .9], [1106, 277, .72]]) {
      ctx.save(); ctx.translate(x, y); ctx.scale(size, size); ctx.rotate(Math.sin(t * .7 + x) * .025);
      line(ctx, [[0, -245], [0, -28]], '#263b40', 7); ellipse(ctx, 0, -27, 15, 12, '#aa8e5e', '#263b40', 4);
      polygon(ctx, [[-38, -15], [38, -15], [46, 60], [65, 80], [-65, 80], [-46, 60]], '#b99559', '#263b40', 4);
      polygon(ctx, [[-27, -10], [-8, -10], [-14, 62], [-39, 70]], '#e0be7c');
      line(ctx, [[-50, 62], [49, 62]], '#6b644e', 4); ellipse(ctx, 0, 81, 65, 10, '#514f43', '#263b40', 3); ellipse(ctx, 0, 91, 9, 12, '#d2b47a', '#263b40', 2);
      ctx.restore();
    }
    // Masonry, pipes and the glowing furnace add architecture rather than flat skyline rectangles.
    for (const side of [0, 1]) {
      ctx.save(); ctx.translate(side ? 1280 : 0, 0); ctx.scale(side ? -1 : 1, 1);
      polygon(ctx, [[-60, 288], [56, 288], [105, 333], [105, 535], [-60, 535]], stage.dark, '#172b34', 3);
      ctx.fillStyle = '#526166'; ctx.fillRect(32, 337, 15, 175); ctx.fillStyle = '#b59e75'; ctx.fillRect(37, 346, 4, 153);
      for (let i = 0; i < 4; i++) { ctx.fillStyle = '#334852'; ctx.fillRect(-15, 360 + i * 36, 108, 2); }
      ctx.beginPath(); ctx.roundRect(-45, 407, 100, 135, [40, 40, 0, 0]); ctx.fillStyle = '#101f2c'; ctx.fill();
      ctx.beginPath(); ctx.roundRect(-30, 428, 69, 110, [31, 31, 0, 0]); ctx.fillStyle = stage.id === 'foundry' ? '#ec9959' : stage.id === 'moss' ? '#779b67' : '#67b8b5'; ctx.fill();
      for (let i = 0; i < 4; i++) line(ctx, [[-22 + i * 17, 433], [-22 + i * 17, 539]], stage.dark, 6);
      ctx.restore();
    }
    for (const [x, h] of [[287, 182], [984, 154]]) {
      line(ctx, [[x, FLOOR - 36], [x, FLOOR - h]], '#364c50', 8); line(ctx, [[x, FLOOR - h], [x + 31, FLOOR - h]], '#364c50', 7);
      ellipse(ctx, x + 31, FLOOR - h + 5, 13, 7, '#dbc083', '#263940', 3);
      if (stage.id === 'moss') for (let j = 0; j < 9; j++) ellipse(ctx, x + Math.sin(j) * 13, FLOOR - h + j * 17, 13, 5, j % 2 ? '#31ce70' : '#087b54');
    }
    if (stage.id === 'foundry') {
      ctx.save(); ctx.globalAlpha = .13; const glow = ctx.createRadialGradient(640, 620, 30, 640, 620, 370); glow.addColorStop(0, '#ffcb8d'); glow.addColorStop(1, '#ffcb8d00'); ctx.fillStyle = glow; ctx.fillRect(240, 290, 800, 450); ctx.restore();
    }
  }
  drawForeground(world, t) {
    const ctx = this.ctx;
    line(ctx, [[-40, 647], [88, 647], [120, 663]], '#152b35', 12); line(ctx, [[1162, 658], [1190, 643], [1320, 643]], '#152b35', 12);
    for (const x of [24, 1256]) { ellipse(ctx, x, 650, 12, 12, '#b69b63', '#142a35', 5); line(ctx, [[x, 650], [x + 20, 629]], '#172b35', 3); }
  }
  drawShadow(fighter) {
    const ctx = this.ctx; const squash = 1 - Math.min(fighter.y / 400, .65);
    ellipse(ctx, fighter.x, FLOOR + 4, (fighter.spec.width + 31) * squash, 9 * squash, '#122a3b80');
  }
  drawFighter(fighter,time,opacity=1){paintFighter(this.ctx,fighter,time,{opacity,motion:this.motion});}
  drawLegacyFighter(fighter, time, opacity = 1) {
    const ctx = this.ctx; const s = fighter.spec; const a = fighter.attack;
    const motion = this.motion ? time : 0; const walk = fighter.state === 'walk';
    const stride = walk ? Math.sin(time * 15) : 0;
    const progress = a ? clamp((a.frame - a.startup + 4) / (a.active + 4), 0, 1) : 0;
    const strike = a ? Math.sin(progress * Math.PI) : 0;
    const windup = a && a.frame < a.startup ? -Math.sin(a.frame / a.startup * Math.PI / 2) * .28 : 0;
    const crouch = fighter.low || fighter.state === 'crouch' ? 34 : 0;
    const hurt = ['hit', 'break'].includes(fighter.state);
    const blocking = ['guard', 'block', 'counter'].includes(fighter.state);
    const down = fighter.state === 'down' || fighter.state === 'ko';
    const victory = fighter.state === 'victory';
    ctx.save(); ctx.globalAlpha = opacity;
    ctx.translate(fighter.x, FLOOR - fighter.y); ctx.scale(fighter.facing * 1.3, 1.3);
    if (down) { ctx.translate(0, -16); ctx.rotate(1.4 * (fighter.x > 640 ? -1 : 1) * fighter.facing); }
    const bob = walk ? Math.abs(stride) * 3 : Math.sin(motion * 3.3 + fighter.side) * 1.8;
    ctx.translate(0, bob + crouch);
    const airborne = fighter.y > 2;
    const tuck = airborne ? Math.min(1, fighter.y / 130) * 19 : 0;
    if (airborne && !down) { ctx.rotate(-.08 + fighter.vx * .008); ctx.scale(.97, 1.025); }
    if (hurt) ctx.rotate(-.13);
    else ctx.rotate(windup + strike * (a?.kind === 'throw' ? -.06 : .11));
    if (fighter.state === 'dash') ctx.rotate(.16);
    const armX = blocking ? 34 : a ? 33 + strike * (Math.min(a.reach, 210) * .48) : 31;
    const armY = victory ? -178 : blocking ? -132 : a?.level === 'low' ? -55 : -107 - strike * (a?.lift ? 70 : 0);
    // Rear legs and cloth give each figure a grounded articulated stance.
    const stance = s.id === 'brine' ? 37 : 27;
    line(ctx, [[-12, -64], [-stance - stride * 14, -31 - tuck], [-stance - 7 - stride * 18, -3 - tuck]], INK, s.id === 'brine' ? 26 : 19);
    line(ctx, [[-12, -64], [-stance - stride * 14, -31 - tuck], [-stance - 7 - stride * 18, -3 - tuck]], s.shade, s.id === 'brine' ? 19 : 12);
    const sweep = a?.level === 'low' ? strike * 70 : 0;
    line(ctx, [[15, -64], [stance + stride * 11 + sweep * .5, -29 + sweep * .08], [stance + 6 + stride * 17 + sweep, -3 - sweep * .2]], INK, s.id === 'brine' ? 28 : 20);
    line(ctx, [[15, -64], [stance + stride * 11 + sweep * .5, -29 + sweep * .08], [stance + 6 + stride * 17 + sweep, -3 - sweep * .2]], s.color, s.id === 'brine' ? 20 : 13);
    polygon(ctx, [[-stance - 21 - stride * 18, -10], [-stance - stride * 18, -10], [-stance + 6 - stride * 18, 2], [-stance - 23 - stride * 18, 2]], '#223742', INK, 2);
    polygon(ctx, [[stance - 4 + stride * 17, -10], [stance + 17 + stride * 17, -8], [stance + 22 + stride * 17, 2], [stance - 6 + stride * 17, 2]], '#253a43', INK, 2);
    if (s.id === 'luma') {
      polygon(ctx, [[-18, -145], [-54, -130], [-77 - Math.sin(time * 4) * 7, -71], [-43, -95], [-45, -61], [-13, -107]], s.shade, INK, 3);
      line(ctx, [[-21, -137], [-46, -119], [-65, -80]], s.light, 3);
    }
    if (s.id === 'coil') polygon(ctx, [[-22, -138], [22, -137], [32, -54], [8, -37], [-1, -56], [-34, -34]], s.shade, INK, 3);
    if (s.id === 'ember') polygon(ctx, [[-29, -132], [20, -135], [26, -67], [9, -57], [-25, -69]], s.shade, INK, 3);
    else if (s.id === 'brine') polygon(ctx, [[-40, -139], [36, -139], [46, -81], [22, -58], [-29, -63], [-46, -91]], '#48595c', INK, 4);
    else if (s.id === 'luma') polygon(ctx, [[-19, -140], [22, -142], [25, -72], [-23, -65]], s.color, INK, 3);
    if (s.id === 'brine') {
      polygon(ctx, [[-35, -125], [32, -126], [25, -88], [-22, -82]], s.color, INK, 3);
      for (let i = 0; i < 3; i++) line(ctx, [[-20, -115 + i * 11], [20, -116 + i * 11]], '#aa7d45', 3);
      ellipse(ctx, -37, -137, 22, 19, s.color, INK, 4); ellipse(ctx, 36, -137, 25, 21, s.color, INK, 4);
      polygon(ctx, [[-48, -149], [-42, -162], [-31, -150], [-14, -149]], '#e0c18a', INK, 2);
    } else {
      polygon(ctx, [[-19, -134], [16, -133], [12, -85], [-12, -83]], s.color, INK, 2);
      line(ctx, [[-8, -126], [-6, -91]], s.light, 3);
    }
    // Belts, brass clasps, tools and stitched cuffs are authored from the same local shapes.
    line(ctx, [[-26, -69], [25, -72]], '#dcc48c', 10); ellipse(ctx, 0, -70, 7, 7, '#e8d7a4', INK, 2);
    line(ctx, [[-18, -127], [-38 - stride * 4, -99], [-27, -78]], INK, s.id === 'brine' ? 23 : 15);
    line(ctx, [[-18, -127], [-38 - stride * 4, -99], [-27, -78]], s.shade, s.id === 'brine' ? 16 : 9);
    line(ctx, [[19, -128], [blocking ? 33 : 36 + strike * 20, blocking ? -108 : -101], [armX, armY]], INK, s.id === 'brine' ? 25 : 17);
    line(ctx, [[19, -128], [blocking ? 33 : 36 + strike * 20, blocking ? -108 : -101], [armX, armY]], s.color, s.id === 'brine' ? 18 : 11);
    ellipse(ctx, armX, armY, s.id === 'brine' ? 20 : 11, s.id === 'brine' ? 17 : 10, s.id === 'brine' ? '#a7b7b1' : '#dac69e', INK, 3);
    if (s.id === 'ember') {
      polygon(ctx, [[armX - 15, armY - 13], [armX + 15, armY - 16], [armX + 21, armY + 9], [armX - 9, armY + 15]], '#c06545', INK, 3);
      line(ctx, [[armX - 7, armY - 7], [armX + 14, armY - 9]], s.light, 4);
    }
    if (s.id === 'coil') {
      ctx.save(); ctx.translate(armX, armY); ctx.rotate(a ? -.55 + strike * 1.6 : -.5);
      line(ctx, [[-15, 77], [15, -115]], INK, 10); line(ctx, [[-15, 77], [15, -115]], '#cbb788', 5);
      polygon(ctx, [[14, -126], [43, -116], [58, -88], [42, -99], [20, -102], [3, -86]], s.light, INK, 3);
      line(ctx, [[-3, -12], [8, -44]], s.color, 8); ctx.restore();
    }
    if (s.id === 'brine') {
      ctx.save(); ctx.translate(-46, -93); ctx.rotate(-.25);
      line(ctx, [[0, -40], [0, 46]], '#a7b8ae', 11); line(ctx, [[-26, 20], [0, 50], [29, 20]], '#b3bca2', 12); line(ctx, [[-14, -14], [14, -14]], '#b7bb9a', 8); ctx.restore();
    }
    if (s.id === 'luma') {
      polygon(ctx, [[armX - 4, armY - 9], [armX + 42, armY - 31], [armX + 25, armY + 5], [armX + 6, armY + 9]], s.light, INK, 3);
      line(ctx, [[-20, -137], [-53 - Math.sin(time * 5) * 8, -151], [-72, -133]], s.light, 9);
    }
    // Neck, face, hair and equipment remain distinct at contact-sheet size.
    line(ctx, [[-3, -141], [-3, -157]], s.skin, 14);
    ellipse(ctx, -3, -165, s.id === 'brine' ? 23 : 18, s.id === 'brine' ? 22 : 22, s.skin, INK, 3);
    if (s.id === 'ember') {
      polygon(ctx, [[-23, -163], [-25, -181], [-17, -196], [-9, -186], [3, -199], [11, -184], [21, -179], [14, -164], [9, -175], [-10, -174]], '#3a3540', INK, 2);
      line(ctx, [[-22, -181], [9, -181]], s.light, 5); line(ctx, [[-19, -179], [-49 - Math.sin(time * 6) * 7, -165], [-64, -175]], s.color, 8);
    } else if (s.id === 'coil') {
      polygon(ctx, [[-25, -166], [-27, -185], [-9, -203], [19, -191], [25, -166], [14, -174], [-13, -175]], s.shade, INK, 3);
      polygon(ctx, [[-29, -177], [-5, -214], [4, -200], [23, -176]], '#94bdba', INK, 2);
    } else if (s.id === 'brine') {
      ellipse(ctx, -3, -178, 25, 14, '#667b79', INK, 3); line(ctx, [[-18, -176], [17, -176]], s.light, 4); ellipse(ctx, -14, -156, 5, 7, '#d7b76b', INK, 2);
    } else {
      polygon(ctx, [[-22, -158], [-29, -177], [-20, -196], [-6, -193], [10, -206], [22, -183], [12, -173], [-8, -181]], s.shade, INK, 3);
      polygon(ctx, [[-19, -188], [-42, -211], [-33, -179]], s.light, INK, 2);
    }
    ellipse(ctx, 5, -165, 10, 7, '#253d44', INK, 2); line(ctx, [[1, -166], [11, -167]], '#def0dc', 3);
    line(ctx, [[7, -150], [15, -151]], '#613f39', 2);
    line(ctx, [[-16, -180], [-9, -184], [6, -181]], '#fffbeb', 2);
    line(ctx, [[-25, -129], [-18, -134], [-11, -133]], '#fffbeb', 2);
    if (fighter.flash > 0) { line(ctx, [[-23, -127], [15, -131], [23, -79]], '#fff4cf', 3); }
    if (a && a.frame >= a.startup - 2 && a.frame < a.startup + a.active + 3 && !a.counter && !a.projectile) this.drawSlash(fighter, strike);
    if (blocking) {
      ctx.save(); ctx.globalAlpha *= fighter.state === 'counter' ? .8 : .55; ctx.strokeStyle = fighter.parry ? '#f0fff3' : s.light; ctx.lineWidth = fighter.parry ? 5 : 3;
      ctx.beginPath(); ctx.ellipse(27, -104, 53, 75, .05, -1.6, 1.6); ctx.stroke();
      if (fighter.state === 'counter') polygon(ctx, [[29, -153], [51, -121], [27, -86], [9, -122]], '#e5c17b66', s.light, 2);
      ctx.restore();
    }
    ctx.restore();
  }
  drawSlash(fighter, strike) {
    const ctx = this.ctx; const a = fighter.attack; const s = fighter.spec; const reach = a.reach / 1.3;
    const y = a.level === 'low' ? -43 : -103;
    ctx.save(); ctx.globalAlpha *= a.frame < a.startup ? .3 : .9;
    ctx.translate(20, y); ctx.rotate(a.lift ? -1.05 : -.2);
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = i === 0 ? s.light : i === 1 ? s.color : `${s.color}66`; ctx.lineWidth = i === 0 ? 4 : 13 - i * 3;
      ctx.beginPath(); ctx.ellipse(reach * .15, 0, reach * .72 + i * 7, 57 + i * 7, 0, -1.35, 1.05); ctx.stroke();
    }
    ctx.restore();
  }
  drawProjectiles(world) {
    const ctx = this.ctx;
    for (const shot of world.projectiles) {
      const y = FLOOR - shot.y; ctx.save(); ctx.translate(shot.x, y); ctx.rotate(world.tick * .2);
      ellipse(ctx, 0, 0, 24, 13, `${shot.color}40`, shot.color, 3); line(ctx, [[-28, 0], [28, 0]], '#d8fff0', 3); line(ctx, [[0, -18], [0, 18]], '#d8fff0', 2); ctx.restore();
      line(ctx, [[shot.x - Math.sign(shot.vx) * 20, y], [shot.x - Math.sign(shot.vx) * 62, y]], `${shot.color}66`, 7);
    }
  }
  drawEffects(world) {
    const ctx = this.ctx;
    if (world.cinematic) {
      const fighter = world.fighters[world.cinematic.side]; const attack = fighter.attack;
      if (attack?.superMove && attack.frame >= attack.startup && attack.frame < attack.startup + attack.active) {
        const rival = world.fighters[1 - fighter.side]; const y = FLOOR - fighter.y - 112; const x = fighter.x + fighter.facing * 94;
        line(ctx, [[x, y], [(x + rival.x) / 2, y - 9], [rival.x, FLOOR - rival.y - 112]], `${fighter.spec.color}77`, 21);
        line(ctx, [[x, y], [(x + rival.x) / 2, y - 9], [rival.x, FLOOR - rival.y - 112]], fighter.spec.light, 4);
        for (const offset of [-22, 22]) line(ctx, [[x, y], [(x + rival.x) / 2, y + offset], [rival.x, FLOOR - rival.y - 112]], `${fighter.spec.color}bb`, 2);
      }
    }
    for (const effect of world.effects) {
      const p = effect.age / effect.life; ctx.save(); ctx.globalAlpha = 1 - p;
      if (effect.type === 'particle') {
        line(ctx, [[effect.x, effect.y], [effect.x - effect.vx * .7, effect.y - effect.vy * .7]], effect.color, effect.radius);
      } else if (effect.type === 'dust') ellipse(ctx, effect.x, effect.y, effect.radius * ease(p) * 1.7, 11 * ease(p), '#e1cfac66');
      else if (effect.type === 'guard' || effect.type === 'parry' || effect.type === 'super' || effect.type === 'shockwave') {
        const radius = effect.radius * ease(p); ctx.strokeStyle = effect.color; ctx.lineWidth = effect.type === 'parry' ? 5 : 3;
        ctx.beginPath(); ctx.ellipse(effect.x, effect.y, radius, effect.type === 'shockwave' ? radius * .25 : radius, 0, 0, TAU); ctx.stroke();
        if (effect.type === 'parry') line(ctx, [[effect.x - radius, effect.y], [effect.x + radius, effect.y]], effect.color, 3);
      } else {
        const radius = effect.radius * (1 - p * .6);
        for (let i = 0; i < 9; i++) {
          const angle = i / 9 * TAU; const inner = radius * .2; const outer = radius * (i % 2 ? .66 : .9);
          line(ctx, [[effect.x + Math.cos(angle) * inner, effect.y + Math.sin(angle) * inner * .7], [effect.x + Math.cos(angle) * outer, effect.y + Math.sin(angle) * outer * .7]], effect.color, 3.5);
        }
        ellipse(ctx, effect.x, effect.y, 6 * (1 - p), 6 * (1 - p), '#fff8df');
      }
      ctx.restore();
    }
  }
  drawHitboxes(world) {
    const ctx = this.ctx; ctx.save(); ctx.lineWidth = 1;
    for (const fighter of world.fighters) {
      ctx.strokeStyle = '#7dffb2'; ctx.strokeRect(fighter.x - fighter.spec.width, FLOOR - fighter.y - fighter.spec.height, fighter.spec.width * 2, fighter.spec.height);
      const box = attackBox(fighter); if (box) { ctx.strokeStyle = '#ff7c6f'; ctx.strokeRect(box.x, box.y, box.w, box.h); }
    }
    ctx.restore();
  }
  drawHud(world) {
    const ctx = this.ctx; const [a, b] = world.fighters;
    this.health(a, 43, false); this.health(b, 1237, true);
    polygon(ctx, [[579, 21], [701, 21], [711, 90], [640, 112], [569, 90]], '#1a303ce8', '#c6b28a', 2);
    label(ctx, String(Math.ceil(world.fightTicks / 60)).padStart(2, '0'), 640, 73, 45, '#fff2cd', 'center', '"Forge", Georgia');
    label(ctx, `ROUND ${world.round}`, 640, 94, 11, '#e7d7b6', 'center');
    label(ctx, world.stage.name, 640, 139, 17, '#fff1d3', 'center');
    label(ctx, world.mode === 'versus' ? 'LOCAL TWO PLAYER' : 'TRAINING / CPU', 640, 157, 10, '#e0d7c2', 'center');
    for (let side = 0; side < 2; side++) {
      const fighter = world.fighters[side]; const left = side ? 962 : 42;
      ctx.fillStyle = '#152c36df'; ctx.fillRect(left - 8, 659, 286, 39);
      label(ctx, fighter.meter >= 100 ? 'BELLBREAK READY / SPECIAL' : 'OVERDRIVE', side ? 1234 : 47, 675, 11, fighter.meter >= 100 ? '#ffe2a1' : '#dfdfcb', side ? 'right' : 'left');
      ctx.fillStyle = '#405458'; ctx.fillRect(left + 5, 683, 250, 6); ctx.fillStyle = fighter.meter >= 100 ? '#ffe3a6' : fighter.spec.color; ctx.fillRect(side ? left + 255 - 250 * fighter.meter / 100 : left + 5, 683, 250 * fighter.meter / 100, 6);
      for (let i = 1; i < 4; i++) { ctx.fillStyle = '#182d37'; ctx.fillRect(left + 5 + i * 62.5, 683, 2, 6); }
    }
    label(ctx, 'Hold back to block. Tap guard to parry.', 640, 687, 13, '#d9dfca', 'center');
  }
  health(fighter, x, mirror) {
    const ctx = this.ctx; const width = 468; const left = mirror ? x - width : x;
    polygon(ctx, [[left, 46], [left + width, 46], [left + width - 9, 78], [left + 9, 78]], '#18313b', '#c2ae86', 2);
    const hpWidth = 452 * clamp(fighter.hp / 1000, 0, 1);
    ctx.save(); ctx.beginPath(); ctx.rect(left + 8, 51, 452, 22); ctx.clip(); ctx.fillStyle = fighter.hp < 250 ? '#f19a68' : fighter.spec.color; ctx.fillRect(mirror ? left + 460 - hpWidth : left + 8, 51, hpWidth, 22); ctx.fillStyle = '#fff0cf5c'; ctx.fillRect(left, 51, width, 3); ctx.restore();
    label(ctx, fighter.spec.name.toUpperCase(), mirror ? x : x, 35, 25, '#fff2d2', mirror ? 'right' : 'left', '"Forge", Georgia');
    label(ctx, fighter.side ? 'PLAYER 2' : 'PLAYER 1', mirror ? left : left + width, 34, 11, '#e9d8ba', mirror ? 'left' : 'right');
    ctx.fillStyle = '#1c333dbb'; ctx.fillRect(left + 9, 85, 450, 5); ctx.fillStyle = fighter.guard > 30 ? '#e9d6aa' : '#f2865d'; const gw = 450 * fighter.guard / 100; ctx.fillRect(mirror ? left + 459 - gw : left + 9, 85, gw, 5);
    label(ctx, 'GUARD', mirror ? x - 10 : x + 10, 106, 10, '#dfd6bd', mirror ? 'right' : 'left');
    for (let i = 0; i < 2; i++) {
      const cx = mirror ? left + 12 + i * 24 : left + width - 12 - i * 24;
      polygon(ctx, [[cx, 96], [cx + 7, 103], [cx, 110], [cx - 7, 103]], i < fighter.wins ? '#ffe2a0' : '#314a51', '#b6ae8c', 1);
    }
  }
  drawCallouts(world) {
    const ctx = this.ctx;
    if (world.calloutLife > 0) label(ctx, world.callout.toUpperCase(), 640, 214, 22, '#fff2cb', 'center', '"Forge", Georgia');
    for (const fighter of world.fighters) if (fighter.combo > 1 && fighter.comboAge > 0) {
      const x = fighter.side ? 1178 : 102; const align = fighter.side ? 'right' : 'left';
      ctx.fillStyle = '#19313bd4'; ctx.fillRect(fighter.side ? x - 112 : x - 8, 241, 127, 98);
      label(ctx, `${fighter.combo}`, x, 286, 52, '#fff0c8', align, '"Forge", Georgia');
      label(ctx, 'HIT CHAIN', x, 309, 14, '#fff0c8', align); label(ctx, `${fighter.comboDamage} DAMAGE`, x, 329, 12, '#e3d4ba', align);
    }
    for (const fighter of world.fighters) if (fighter.attack) {
      const y = FLOOR - fighter.y - 264; ctx.font = '600 14px "Barlow", Arial'; const width = ctx.measureText(fighter.attack.name).width + 18;
      ctx.fillStyle = '#1a303cdb'; ctx.fillRect(fighter.x - width / 2, y - 19, width, 25);
      label(ctx, fighter.attack.name, fighter.x, y, 14, '#fff0cd', 'center');
    }
  }
  drawRoundIntro(world) {
    const ctx = this.ctx; ctx.save(); ctx.globalAlpha = clamp((45 - world.phaseAge) / 12, 0, 1);
    label(ctx, `ROUND ${world.round}`, 640, 309, 61, '#fff0cc', 'center', '"Forge", Georgia'); label(ctx, 'Make the bell ring.', 640, 341, 18, '#fff0cc', 'center'); ctx.restore();
  }
  drawSuper(world) {
    const ctx = this.ctx; const cinematic = world.cinematic; const fighter = world.fighters[cinematic.side];
    ctx.save();
    if (cinematic.age < 9) { ctx.fillStyle = `rgba(255,251,235,${(9 - cinematic.age) / 18})`; ctx.fillRect(0, 0, 1280, 720); }
    ctx.fillStyle = '#0c2034dd'; ctx.fillRect(0, 173, 1280, 54);
    for (let i = 0; i < 9; i++) { const x = (i * 177 + cinematic.age * 35) % 1400 - 100; line(ctx, [[x, 182], [x + 85, 182]], `${fighter.spec.color}99`, 2); }
    label(ctx, `${fighter.spec.name.toUpperCase()} / BELLBREAK`, 640, 210, 28, fighter.spec.light, 'center', '"Forge", Georgia');
    ctx.restore();
  }
  drawResult(world) {
    const ctx = this.ctx; const winner = world.roundWinner >= 0 ? world.fighters[world.roundWinner] : null;
    const match = world.phase === 'matchEnd'; const title = winner ? `${winner.spec.name.toUpperCase()} WINS` : 'DOUBLE KNOCKOUT';
    ctx.fillStyle = '#142b37e8'; ctx.fillRect(319, 225, 642, match ? 167 : 137);
    line(ctx, [[344, 225], [936, 225]], '#dfc58e', 2); line(ctx, [[344, match ? 392 : 362], [936, match ? 392 : 362]], '#dfc58e', 2);
    label(ctx, title, 640, 286, 53, '#fff0c7', 'center', '"Forge", Georgia');
    label(ctx, match ? 'THE BELL IS YOURS' : 'ROUND COMPLETE', 640, 316, 17, '#e2c48e', 'center');
    label(ctx, match ? 'R  Rematch     Enter  Fighter select' : 'Next round begins in a moment', 640, 350, 17, '#e6e1d0', 'center');
    if (match) label(ctx, `${world.fighters[0].wins} : ${world.fighters[1].wins}    /    FIRST TO TWO`, 640, 375, 12, '#b9cac4', 'center');
  }
  portrait(canvas, spec, side = 0) {
    const previous = this.ctx; const ctx = canvas.getContext('2d'); this.ctx = ctx;
    ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.save(); ctx.translate(canvas.width / 2 - 8, canvas.height - 8); ctx.scale(.6, .6);
    this.drawFighter({ spec, x: 0, y: FLOOR, facing: side ? -1 : 1, side, state: 'idle', age: 0, low: false, attack: null, flash: 0, trail: [] }, 0);
    ctx.restore(); this.ctx = previous;
  }
}
