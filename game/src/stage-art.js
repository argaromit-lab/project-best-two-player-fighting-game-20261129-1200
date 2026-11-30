// Bellforge's hand-painted architecture: three cached depth planes, live weather.
// Coordinates stay in the renderer's 1280 x 720 world; the fighting surface is y=615.
const TAU = Math.PI * 2;
const FLOOR = 615;
const BLEED = 80;
const WIDTH = 1440;
const HEIGHT = 720;

function poly(c, points, fill, stroke, width = 1) {
  c.beginPath();
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.closePath(); c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
function line(c, points, color, width = 1) {
  c.beginPath();
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
}
function oval(c, x, y, rx, ry, color) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = color; c.fill();
}
function gradient(c, y0, y1, colors) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
function seeded(seed) {
  let value = seed >>> 0;
  return () => { value = (Math.imul(value, 1664525) + 1013904223) >>> 0; return value / 4294967296; };
}
function surface() {
  const canvas = document.createElement('canvas'); canvas.width = WIDTH; canvas.height = HEIGHT;
  const c = canvas.getContext('2d'); c.translate(BLEED, 0); c.lineJoin = 'round'; c.lineCap = 'round';
  return { canvas, c };
}
function grain(c, x, y, w, h, seed, count, light = '#ffebbd16', dark = '#171e3920') {
  const random = seeded(seed);
  for (let i = 0; i < count; i++) {
    c.fillStyle = i % 3 ? dark : light;
    c.fillRect(x + random() * w, y + random() * h, .4 + random() * 2.1, .4 + random() * 1.1);
  }
}
function masonry(c, x, y, w, h, palette, seed, rowHeight = 24, blockWidth = 46) {
  const random = seeded(seed);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = palette[0]; c.fillRect(x, y, w, h);
  for (let row = 0; row < Math.ceil(h / rowHeight); row++) {
    const by = y + row * rowHeight;
    for (let bx = x - (row % 2) * blockWidth / 2; bx < x + w; bx += blockWidth) {
      c.fillStyle = palette[1 + Math.floor(random() * (palette.length - 1))];
      c.fillRect(bx + 1, by + 1, blockWidth - 2, rowHeight - 2);
      line(c, [[bx + 2, by + rowHeight - 2], [bx + blockWidth - 2, by + rowHeight - 2]], '#0d17302b', 1);
      line(c, [[bx + 2, by + 1.5], [bx + blockWidth - 3, by + 1.5]], '#ffe7b520', .8);
      if (random() > .73) line(c, [[bx + 10, by + 2], [bx + 14, by + 7], [bx + 12, by + 11]], '#12203938', .65);
    }
  }
  grain(c, x, y, w, h, seed + 11, Math.ceil(w * h / 65));
  c.restore();
}
function archPath(c, x, y, w, h, pointed = false) {
  const spring = y - h + w / 2;
  c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w / 2, spring);
  if (pointed) {
    c.quadraticCurveTo(x - w / 2, y - h + 14, x, y - h);
    c.quadraticCurveTo(x + w / 2, y - h + 14, x + w / 2, spring);
  } else c.arc(x, spring, w / 2, Math.PI, TAU);
  c.lineTo(x + w / 2, y); c.closePath();
}
function arch(c, x, y, w, h, fill, stroke, pointed = false) {
  archPath(c, x, y, w, h, pointed); c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); }
}
function stoneArch(c, x, y, w, h, stone, inner) {
  arch(c, x, y, w + 25, h + 13, stone, '#d4d4ce35');
  arch(c, x, y + 1, w, h, inner, '#0f203e80');
  const cy = y - h + w / 2;
  for (let i = 0; i <= 9; i++) {
    const a = Math.PI + i / 9 * Math.PI;
    line(c, [[x + Math.cos(a) * w / 2, cy + Math.sin(a) * w / 2],
      [x + Math.cos(a) * (w / 2 + 12), cy + Math.sin(a) * (w / 2 + 12)]], '#13213970', 1);
  }
  for (let py = cy + 18; py < y; py += 24) {
    line(c, [[x - w / 2 - 12, py], [x - w / 2, py]], '#13213955');
    line(c, [[x + w / 2, py], [x + w / 2 + 12, py]], '#13213955');
  }
}
function rivet(c, x, y, r = 2) {
  oval(c, x, y, r + .6, r + .6, '#14213d99');
  oval(c, x - .4, y - .5, r, r, '#c69b75');
  oval(c, x - .7, y - 1, r * .35, r * .3, '#ffe1a7');
}
function gear(c, x, y, r, angle, color, detail = true) {
  c.save(); c.translate(x, y); c.rotate(angle);
  const points = [];
  for (let i = 0; i < 96; i++) {
    const a = i / 96 * TAU, radius = r * (i % 4 < 2 ? 1 : .925);
    points.push([Math.cos(a) * radius, Math.sin(a) * radius]);
  }
  poly(c, points, color, '#e5af714d', 1.1);
  oval(c, 0, 0, r * .77, r * .77, '#273347');
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU;
    line(c, [[Math.cos(a) * r * .18, Math.sin(a) * r * .18],
      [Math.cos(a) * r * .82, Math.sin(a) * r * .82]], color, r * .1);
    if (detail) rivet(c, Math.cos(a) * r * .86, Math.sin(a) * r * .86, 1.6);
  }
  c.beginPath(); c.arc(0, 0, r * .82, 0, TAU); c.strokeStyle = '#ffc68840'; c.lineWidth = 1.4; c.stroke();
  oval(c, 0, 0, r * .23, r * .23, '#ad784b');
  oval(c, 0, 0, r * .13, r * .13, '#2b3348');
  line(c, [[-r * .07, -r * .04], [r * .07, -r * .04]], '#f2bc79', 2);
  c.restore();
}
function bell(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  line(c, [[0, -108], [0, -21]], '#1c3044', 5);
  line(c, [[-1, -108], [-1, -22]], '#a4a68c', 1);
  for (let py = -99; py < -26; py += 13) {
    c.beginPath(); c.ellipse(0, py, 3, 5, 0, 0, TAU); c.strokeStyle = '#b7a179'; c.lineWidth = 1.1; c.stroke();
  }
  oval(c, 0, -16, 10, 9, '#b78749'); oval(c, 0, -16, 5, 5, '#273641');
  const metal = c.createLinearGradient(-43, 0, 43, 0);
  [['#673f2e', 0], ['#bf8847', .18], ['#ffe0a1', .35], ['#bb8441', .56], ['#657b65', .76], ['#59432f', 1]]
    .forEach(([color, offset]) => metal.addColorStop(offset, color));
  c.beginPath(); c.moveTo(-20, -8); c.bezierCurveTo(-31, 8, -22, 28, -45, 42);
  c.quadraticCurveTo(0, 55, 45, 42); c.bezierCurveTo(22, 28, 31, 8, 20, -8); c.closePath();
  c.fillStyle = metal; c.fill(); c.save(); c.clip();
  grain(c, -45, -8, 90, 63, 76, 170, '#fff0be42', '#283e3538'); c.restore();
  for (const py of [0, 5, 29, 34]) line(c, [[-21 - py * .38, py], [21 + py * .38, py]], '#6f532d88', 1);
  line(c, [[-40, 39], [40, 39]], '#ffe4ac', 1.7);
  oval(c, 0, 45, 43, 7, '#3b3939'); oval(c, 0, 44, 32, 3, '#785a38');
  line(c, [[0, 44], [0, 54]], '#b68c50', 4); oval(c, 0, 56, 6, 7, '#efc476');
  c.restore();
}
function cloudBank(c, x, y, sx, sy, seed, shade, rim) {
  const random = seeded(seed);
  c.save(); c.translate(x, y); c.scale(sx, sy);
  for (let i = 0; i < 16; i++) {
    const px = -180 + i * 25, py = Math.sin(i * .7) * 10 + random() * 12;
    const g = c.createRadialGradient(px, py, 3, px, py, 66);
    g.addColorStop(0, shade); g.addColorStop(.62, shade); g.addColorStop(1, shade.slice(0, 7) + '00');
    c.fillStyle = g; c.fillRect(px - 66, py - 66, 132, 132);
    oval(c, px + 4, py - 21, 30 + random() * 23, 4 + random() * 6, rim);
  }
  c.restore();
}
function haze(c, color, y = 520, depth = 150) {
  // A soft bank, rather than a hard horizon at the fighters' shoulders.
  c.fillStyle = gradient(c, y - depth, y + depth, [color + '00', color + '9c', color + '00']);
  c.fillRect(-80, y - depth, WIDTH, depth * 2);
}
function clockTower(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  poly(c, [[36, 16], [58, 3], [56, -207], [36, -214]], '#4b3f59');
  masonry(c, -39, -211, 77, 231, ['#543e54', '#885a61', '#795362', '#986264'], 141, 19, 29);
  for (const px of [-41, 32]) {
    c.fillStyle = '#ae7970'; c.fillRect(px, -211, 8, 230);
    line(c, [[px + 1, -208], [px + 1, 15]], '#ffd0a14a', 1.2);
  }
  for (const py of [-213, -129, 4]) poly(c, [[-49, py], [45, py], [55, py + 8], [-52, py + 8]], '#bb8973', '#3d3b523b');
  poly(c, [[-53, -216], [0, -271], [53, -216]], '#3d5564');
  poly(c, [[0, -271], [53, -216], [13, -223]], '#254355');
  for (let i = -3; i <= 3; i++) line(c, [[i * 12, -218], [i * 4, -255]], '#95b1a244', .8);
  line(c, [[-52, -215], [0, -270], [53, -215]], '#f5be82', 1.5);
  line(c, [[0, -269], [0, -290]], '#354254', 2); oval(c, 0, -291, 3, 3, '#e2ba80');
  oval(c, 0, -171, 31, 31, '#353948'); oval(c, 0, -172, 28, 28, '#bd8a52');
  oval(c, 0, -173, 24, 24, '#ffe0a0');
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU;
    line(c, [[Math.cos(a) * 19, -173 + Math.sin(a) * 19], [Math.cos(a) * 22, -173 + Math.sin(a) * 22]], '#66544b', 1.5);
  }
  line(c, [[0, -190], [0, -173], [13, -165]], '#4d4850', 2); oval(c, 0, -173, 2.3, 2.3, '#99703b');
  for (const py of [-76, -25]) {
    stoneArch(c, 0, py, 24, 38, '#aa7564', '#353747');
    line(c, [[0, py - 28], [0, py - 3]], '#edba7e', 2);
  }
  c.restore();
}
function factory(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  masonry(c, -117, -133, 233, 133, ['#63475a', '#91585c', '#83515b', '#a36863'], 191, 17, 38);
  poly(c, [[116, 0], [151, -24], [151, -139], [116, -132]], '#503f54');
  // A solid brick gable closes the roof; the rear pitch recedes in perspective.
  poly(c, [[-117, -132], [-22, -198], [116, -136]], '#9b6968');
  poly(c, [[-22, -204], [12, -226], [162, -161], [129, -139]], '#3d5564', '#d9b68c5c');
  c.save(); c.clip();
  for (let i = 0; i < 16; i++) line(c, [[-21 + i * 10, -204 + i * 4.35], [13 + i * 10, -226 + i * 4.35]], '#a2b1a76b', .8);
  grain(c, -22, -226, 186, 90, 185, 180); c.restore();
  line(c, [[-131, -134], [-22, -204], [129, -139]], '#364557', 7);
  line(c, [[-130, -137], [-22, -207], [130, -142]], '#d4ab857a', 1.3);
  arch(c, -22, -140, 23, 34, '#d3a577', '#5d4b59');
  line(c, [[-22, -170], [-22, -141]], '#554756', 2);
  for (const px of [-85, -24, 37, 94]) {
    arch(c, px, -34, 31, 64, '#473c50', '#e6b48666');
    arch(c, px, -39, 22, 52, gradient(c, -96, -38, ['#be8155', '#ffd38c']), '#3d3a4d');
    line(c, [[px, -89], [px, -39]], '#4c4551', 2.5);
    line(c, [[px - 12, -62], [px + 12, -62]], '#4c4551', 2);
  }
  masonry(c, 65, -247, 23, 103, ['#553e53', '#8c5860', '#a66a65'], 81, 13, 23);
  poly(c, [[61, -249], [92, -249], [92, -242], [61, -242]], '#bd8c78');
  line(c, [[-116, -18], [115, -18]], '#d49d7655', 2);
  c.restore();
}
function tiledRoof(c, span, y, rise, seed) {
  c.beginPath(); c.moveTo(-span, y + 3);
  c.quadraticCurveTo(-span * .7, y + 18, 0, y - rise);
  c.quadraticCurveTo(span * .7, y + 18, span, y + 3);
  c.quadraticCurveTo(span * .82, y + 27, span * .64, y + 22);
  c.quadraticCurveTo(0, y + 12, -span * .64, y + 22);
  c.quadraticCurveTo(-span * .82, y + 27, -span, y + 3); c.closePath();
  c.fillStyle = gradient(c, y - rise, y + 25, ['#67c9a1', '#167f76', '#125366']); c.fill();
  c.save(); c.clip();
  for (let i = -14; i <= 14; i++) {
    const end = i / 14 * span;
    c.beginPath(); c.moveTo(end * .27, y - rise + Math.abs(i) * 1.3);
    c.quadraticCurveTo(end * .7, y - 2, end, y + 23);
    c.strokeStyle = i % 3 ? '#a5e6ba46' : '#082f4c70'; c.lineWidth = 1.5; c.stroke();
  }
  for (let row = 0; row < 7; row++) {
    const py = y - rise + row * (rise + 26) / 7;
    c.beginPath(); c.moveTo(-span, py + 7); c.quadraticCurveTo(0, py - 10, span, py + 7);
    c.strokeStyle = '#0e43565e'; c.lineWidth = 1; c.stroke();
  }
  grain(c, -span, y - rise, span * 2, rise + 27, seed, 210, '#dbefb830', '#13384538');
  c.restore();
  c.beginPath(); c.moveTo(-span, y + 4); c.quadraticCurveTo(-span * .8, y + 25, -span * .64, y + 22);
  c.quadraticCurveTo(0, y + 12, span * .64, y + 22); c.quadraticCurveTo(span * .8, y + 25, span, y + 4);
  c.strokeStyle = '#e8c67a'; c.lineWidth = 2; c.stroke();
}
function temple(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  poly(c, [[-121, 0], [119, 0], [137, 18], [-139, 18]], '#43867f', '#b7d0aa80');
  for (let i = 0; i < 3; i++) {
    c.fillStyle = i % 2 ? '#75ae9d' : '#548f87'; c.fillRect(-135 - i * 5, 16 + i * 5, 270 + i * 10, 5);
    line(c, [[-133 - i * 5, 16 + i * 5], [133 + i * 5, 16 + i * 5]], '#dbdeb17a', 1);
  }
  masonry(c, -104, -120, 208, 120, ['#12536a', '#2b7677', '#3e8380', '#357a77'], 51, 18, 37);
  c.fillStyle = '#183e50'; c.fillRect(-97, -117, 194, 28);
  for (const px of [-76, -38, 38, 76]) {
    c.fillStyle = '#c29b65'; c.fillRect(px - 8, -103, 16, 98);
    c.fillStyle = '#eed0a0'; c.fillRect(px - 6, -101, 3, 94);
    c.fillStyle = '#5c6e58'; c.fillRect(px + 4, -101, 4, 94);
    poly(c, [[px - 12, -9], [px + 12, -9], [px + 15, 0], [px - 15, 0]], '#a3b495');
    line(c, [[px - 13, -103], [px, -89], [px + 13, -103]], '#ceaa69', 3);
  }
  arch(c, 0, -4, 43, 86, '#173d52', '#759c83');
  for (const px of [-56, 56]) {
    c.fillStyle = '#194e5e'; c.fillRect(px - 10, -82, 20, 56);
    for (let j = -1; j <= 1; j++) line(c, [[px + j * 6, -82], [px + j * 6, -26]], '#b4ba8180', 1);
    for (let py = -75; py < -25; py += 10) line(c, [[px - 10, py], [px + 10, py]], '#b4ba8180', 1);
  }
  tiledRoof(c, 139, -126, 59, 203);
  c.fillStyle = '#194f5d'; c.fillRect(-46, -192, 92, 44);
  for (const px of [-40, 40]) { c.fillStyle = '#ccad75'; c.fillRect(px - 4, -194, 8, 45); }
  bell(c, 0, -178, .38);
  tiledRoof(c, 85, -202, 45, 225);
  line(c, [[0, -247], [0, -260]], '#bda96f', 2); oval(c, 0, -261, 3, 3, '#f0d98c');
  c.restore();
}
function rock(c, x, y, s, seed, storm = false) {
  const random = seeded(seed);
  c.save(); c.translate(x, y); c.scale(s, s);
  const points = [[-110, 160], [-128, 42], [-105, -45], [-78, -59], [-55, -151],
    [-30, -179], [3, -173], [25, -114], [54, -91], [68, -32], [107, 10], [121, 160]]
    .map(([px, py]) => [px + (random() - .5) * 19, py + (random() - .5) * 15]);
  poly(c, points, gradient(c, -175, 160, storm ? ['#6578a1', '#43547d', '#30446b'] : ['#529a9c', '#2b8586', '#277583']));
  c.save(); c.clip();
  poly(c, [[-31, -180], [3, -175], [-15, -58], [21, -20], [-4, 132], [-53, 160], [-45, -36]], storm ? '#9aadd05c' : '#b6d0b85c');
  for (let i = 0; i < 27; i++) {
    const py = -149 + i * 12, px = -120 + random() * 30;
    line(c, [[px, py], [-38 + random() * 40, py + 9], [91, py + 5]], storm ? '#253d6250' : '#154f5a42', .8 + random());
  }
  grain(c, -130, -180, 260, 345, seed, 500, '#d8e4d52b', '#153e573b');
  c.restore();
  if (!storm) for (let i = 0; i < 10; i++) {
    const px = -90 + random() * 157, py = -40 + random() * 95;
    oval(c, px, py, 8 + random() * 10, 2 + random() * 4, i % 2 ? '#167a65' : '#3b9b73');
  }
  c.restore();
}
function cliff(c, x, y, s, seed, storm = false) {
  const random = seeded(seed);
  c.save(); c.translate(x, y); c.scale(s, s);
  const edge = [[-144, 0], [144, 0], [135, 19], [110, 31], [107, 75], [88, 92],
    [69, 139], [42, 180], [6, 212], [-31, 197], [-56, 158], [-79, 137], [-94, 86], [-119, 64], [-124, 27]];
  poly(c, edge, gradient(c, 0, 217, storm ? ['#647996', '#3d557c', '#293e63'] : ['#71aa9c', '#367e7c', '#215f72']));
  c.save(); c.clip();
  for (let i = 0; i < 14; i++) {
    const py = i * 16;
    poly(c, [[-151, py], [152, py - 5], [149, py + 4 + random() * 5], [-150, py + 8]],
      i % 3 ? '#162f4e2b' : '#dbe3cc2d');
  }
  for (let i = 0; i < 11; i++) {
    const px = -129 + i * 25 + random() * 9;
    line(c, [[px, 11], [px + 5, 35], [px - 3, 51], [px + 12, 89 + random() * 80]], '#172f4c4f', .7 + random());
    line(c, [[px + 2, 12], [px + 8, 36]], '#e0ecd637', 1);
  }
  grain(c, -147, 0, 294, 216, seed, 850, '#dfe4d02e', '#163d553d');
  c.restore();
  poly(c, [[-151, -3], [-125, -11], [114, -11], [151, -3], [144, 4], [-144, 4]], storm ? '#7891aa' : '#88b39a', '#d6e7ca57');
  if (!storm) for (let i = 0; i < 18; i++) {
    const px = -143 + random() * 286;
    oval(c, px, 2 + random() * 5, 4 + random() * 7, 1.5 + random() * 2, i % 2 ? '#318a69' : '#64ab7a');
  }
  c.restore();
}
function pine(c, x, y, s, seed) {
  const random = seeded(seed);
  c.save(); c.translate(x, y); c.scale(s, s);
  line(c, [[0, 6], [5, -37], [-1, -78]], '#345956', 4);
  for (let i = 0; i < 7; i++) {
    const py = -72 + i * 9, span = 9 + i * 3;
    line(c, [[3, py + 12], [-span, py], [span * .8, py + 2]], '#346957', 2);
    for (let j = 0; j < 8; j++) {
      const px = -span + random() * span * 1.8;
      oval(c, px, py + random() * 4, 5 + random() * 6, 2.3, i % 2 ? '#327c60' : '#62aa75');
    }
  }
  c.restore();
}
function citadel(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s);
  masonry(c, -98, -95, 196, 109, ['#353f66', '#536083', '#49577b', '#5b648c'], 351, 16, 32);
  poly(c, [[-108, -95], [0, -159], [108, -95]], '#344b70', '#9bafd15c');
  for (const px of [-68, 0, 68]) {
    const top = px === 0 ? -183 : -153;
    poly(c, [[px + 20, 12], [px + 34, -1], [px + 32, top], [px + 20, top - 2]], '#303d61');
    masonry(c, px - 22, top, 44, -top + 12, ['#344365', '#62708f', '#536487', '#46587b'], 355 + px, 18, 23);
    poly(c, [[px - 33, top], [px, top - 77], [px + 33, top]], '#3a4b72', '#a3a6d678');
    poly(c, [[px, top - 77], [px + 33, top], [px + 8, top - 8]], '#253e60');
    for (let j = 1; j < 5; j++) line(c, [[px - j * 5, top - 3], [px - j, top - 65]], '#acb8c32e', .8);
    line(c, [[px, top - 78], [px, top - 96]], '#b2b8cf', 1.3);
    for (const py of [top + 53, -30]) {
      arch(c, px, py, 15, 35, '#182f52', '#95bad34d', true);
      arch(c, px, py - 3, 7, 25, gradient(c, py - 25, py, ['#8fe9ed', '#3a7c9c']), null, true);
    }
    for (const offset of [-25, 25]) poly(c, [[px + offset - 5, 11], [px + offset - 3, top + 72],
      [px + offset + 3, top + 72], [px + offset + 11, 11]], '#424f72', '#a0aac034', .6);
  }
  arch(c, 0, 17, 39, 70, '#203858', '#86a7c577', true);
  poly(c, [[-117, 19], [116, 19], [133, 31], [-133, 31]], '#495a7d', '#99bbd43d');
  c.restore();
}

export class StageArt {
  constructor() { this.cache = new Map(); this.layers = new Map(); }
  prepare(stage) {
    if (this.cache.has(stage.id)) return this.cache.get(stage.id);
    const planes = [surface(), surface(), surface()];
    planes.forEach(({ c }, depth) => {
      if (stage.id === 'foundry') this.foundry(c, depth);
      else if (stage.id === 'skyrail') this.sanctuary(c, depth);
      else this.storm(c, depth);
      if (depth === 2) this.floor(c, stage);
    });
    // Keep prepare()'s complete-canvas return value for existing callers and previews.
    const { canvas, c } = surface();
    planes.forEach(plane => c.drawImage(plane.canvas, -BLEED, 0));
    this.layers.set(stage.id, planes.map(plane => plane.canvas));
    this.cache.set(stage.id, canvas); return canvas;
  }
  foundry(c, depth = 0) {
    if (depth === 0) {
      c.fillStyle = gradient(c, 0, 650, ['#253f79', '#c94861', '#f29176', '#ffda99']);
      c.fillRect(-80, 0, WIDTH, HEIGHT);
      glow(c, 1016, 260, 257, '#ffd88b91'); oval(c, 1016, 260, 77, 77, '#ffe8ae');
      cloudBank(c, 220, 173, 1.8, .27, 1, '#65709375', '#ffd0a442');
      cloudBank(c, 1021, 305, 1.45, .18, 2, '#d78b8a73', '#ffe3b362');
      cloudBank(c, 591, 245, 1.5, .14, 3, '#ab648071', '#ffd6ad38');
      const random = seeded(104);
      for (let i = 0; i < 31; i++) {
        const x = i * 49 - 105, h = 24 + random() * 81;
        const y = 521 - h;
        poly(c, [[x, 546], [x + 43, 546], [x + 43, y], [x + 28, y - 15], [x + 1, y]], i % 2 ? '#95728a' : '#a0788a');
        poly(c, [[x + 28, y - 15], [x + 43, y], [x + 2, y]], '#a98c97');
        for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
          if (random() > .48) { c.fillStyle = '#ffd29a64'; c.fillRect(x + 7 + col * 11, y + 10 + row * 15, 3, 5); }
        }
        if (i % 5 === 1) { c.fillStyle = '#9a7b90'; c.fillRect(x + 9, y - 27, 7, 33); }
      }
      clockTower(c, 839, 497, .37); clockTower(c, 1221, 491, .52);
      haze(c, '#f7bd9a', 513, 151);
      return;
    }
    if (depth === 1) {
      factory(c, 241, 554, .94); factory(c, 1072, 564, .93);
      clockTower(c, 302, 500, .88);
      cloudBank(c, 1140, 314, .45, .75, 6, '#79708237', '#e3b8aa17');
      // A low receding aqueduct conveys scale without a shoulder-height rail.
      poly(c, [[365, 550], [913, 561], [913, 608], [365, 608]], '#987b895c');
      for (let i = 0; i < 10; i++) arch(c, 390 + i * 55, 608, 38, 44 - i * .8, '#e5b09968');
      line(c, [[365, 549], [913, 560]], '#f7c89b60', 2);
      gear(c, 1104, 528, 110, .2, '#91624f'); gear(c, 162, 539, 79, -.2, '#a16a4d');
      haze(c, '#d6a19b', 513, 143);
      return;
    }
    for (const side of [0, 1]) {
      c.save(); c.translate(side ? 1280 : 0, 0); c.scale(side ? -1 : 1, 1);
      poly(c, [[43, 279], [82, 302], [83, 615], [43, 615]], '#293b55');
      masonry(c, -80, 281, 128, 334, ['#3f4057', '#665063', '#745968', '#5c4c60'], 21 + side, 27, 47);
      poly(c, [[-80, 279], [-20, 235], [63, 265], [82, 286], [40, 299]], '#54636c', '#d3ad8280');
      poly(c, [[-20, 235], [63, 265], [40, 280]], '#7f8580');
      for (let i = 0; i < 7; i++) line(c, [[-68 + i * 20, 275], [-25 + i * 10, 246]], '#e9c29a3f', 1);
      poly(c, [[-80, 287], [49, 287], [56, 298], [-80, 298]], '#9f7b74', '#e1b4934a');
      stoneArch(c, -5, 610, 68, 135, '#9b786b', gradient(c, 476, 612, ['#693e3a', '#ffb44e', '#fce3a1']));
      for (let i = -2; i <= 2; i++) line(c, [[-5 + i * 12, 497], [-5 + i * 12, 612]], '#343344', 5);
      line(c, [[-38, 560], [28, 560]], '#433644', 5);
      const pipe = c.createLinearGradient(55, 0, 75, 0);
      pipe.addColorStop(0, '#354958'); pipe.addColorStop(.35, '#c09b75'); pipe.addColorStop(.5, '#e5bf89'); pipe.addColorStop(1, '#426369');
      c.fillStyle = pipe; c.fillRect(55, 354, 19, 261);
      for (const py of [365, 469, 585]) {
        c.fillStyle = '#645e61'; c.fillRect(51, py, 27, 9);
        rivet(c, 55, py + 4, 1.3); rivet(c, 74, py + 4, 1.3);
      }
      line(c, [[38, 283], [126, 286], [126, 232]], '#26384a', 8);
      line(c, [[44, 279], [126, 282]], '#d1ad78', 1.3);
      line(c, [[40, 332], [126, 286]], '#384656', 5);
      bell(c, 125, 339, .93);
      c.restore();
    }
  }
  sanctuary(c, depth = 0) {
    if (depth === 0) {
      c.fillStyle = gradient(c, 0, 670, ['#1475af', '#70c9df', '#c1e5dc', '#bce0ce']);
      c.fillRect(-80, 0, WIDTH, HEIGHT);
      glow(c, 1037, 178, 210, '#fff4c48c'); oval(c, 1037, 178, 50, 50, '#fff5cf');
      cloudBank(c, 233, 179, 1.1, .36, 8, '#e3f4e2aa', '#fffcda3d');
      cloudBank(c, 826, 257, 1.8, .22, 9, '#f0f5dbb5', '#ffffe351');
      for (const [x, y, s] of [[-8, 442, 1.1], [376, 432, .85], [633, 427, .62], [847, 442, .87], [1195, 429, 1.24]]) {
        c.save(); c.globalAlpha = .42; rock(c, x, y, s, x + 807); c.restore();
      }
      temple(c, 647, 479, .29);
      haze(c, '#d4ead5', 490, 146);
      return;
    }
    if (depth === 1) {
      cliff(c, 272, 518, .95, 118); cliff(c, 1040, 534, .78, 81);
      temple(c, 272, 490, .91); temple(c, 1040, 511, .72);
      pine(c, 146, 513, 1, 71); pine(c, 1191, 534, 1.1, 72);
      pine(c, 373, 511, .52, 73); pine(c, 945, 533, .54, 74);
      for (const [x, y, h] of [[329, 526, 107], [1104, 541, 90]]) {
        c.fillStyle = gradient(c, y, y + h, ['#d8f6e2bb', '#9bdfdb54', '#d7eee000']);
        c.fillRect(x, y, 8, h); line(c, [[x + 2, y], [x + 2, y + h - 16]], '#edffe980', 1.2);
      }
      // The old mountain skyrail now has depth, with its deck below the action lane.
      poly(c, [[368, 552], [904, 564], [904, 591], [368, 585]], '#699e9d75');
      for (let i = 0; i < 8; i++) arch(c, 401 + i * 65, 608, 46, 45, '#cae5d184');
      line(c, [[365, 550], [905, 562]], '#e9eac17a', 2);
      haze(c, '#c4e3cd', 553, 131);
      return;
    }
    for (const side of [0, 1]) {
      c.save(); c.translate(side ? 1280 : 0, 0); c.scale(side ? -1 : 1, 1);
      poly(c, [[40, 258], [75, 279], [78, 615], [40, 615]], '#245e68');
      masonry(c, -80, 258, 126, 357, ['#316d71', '#4a9187', '#559d8f', '#438078'], 41 + side, 32, 56);
      for (const px of [-52, 29]) {
        c.fillStyle = gradient(c, 259, 610, ['#d5d7aa', '#a8b68a', '#4f8d7b']); c.fillRect(px, 270, 11, 342);
        line(c, [[px + 1, 272], [px + 1, 608]], '#f0ebbf88', 1);
      }
      for (let i = 0; i < 5; i++) {
        const py = 313 + i * 55;
        poly(c, [[-8, py - 15], [8, py], [-8, py + 15], [-24, py]], '#245e68', '#d0d9a45a');
        oval(c, -8, py, 4, 5, '#8cb797');
      }
      c.save(); c.translate(-8, 247); tiledRoof(c, 101, 0, 40, 703 + side); c.restore();
      for (const py of [282, 597]) poly(c, [[-80, py], [49, py], [57, py + 9], [-80, py + 9]], '#7baa91', '#dfdfad66');
      line(c, [[40, 266], [126, 272], [126, 238]], '#2c6264', 6);
      line(c, [[44, 263], [126, 269]], '#e0ce91', 1.4);
      c.beginPath(); c.moveTo(53, 263); c.quadraticCurveTo(139, 302, 220, 263);
      c.strokeStyle = '#355b639c'; c.lineWidth = 1; c.stroke();
      bell(c, 123, 332, .87);
      pine(c, -48, 281, 1.5, 82 + side);
      c.restore();
    }
  }
  storm(c, depth = 0) {
    if (depth === 0) {
      c.fillStyle = gradient(c, 0, 650, ['#293567', '#6554a6', '#777cb8', '#9acbd7']);
      c.fillRect(-80, 0, WIDTH, HEIGHT);
      glow(c, 853, 257, 268, '#88e3ed59');
      cloudBank(c, 191, 142, 1.5, .9, 15, '#263b657e', '#99acdb24');
      cloudBank(c, 715, 127, 1.3, .78, 16, '#393969a6', '#b0bbe52a');
      cloudBank(c, 1199, 212, 1.55, .8, 17, '#303e707b', '#b1d9e82f');
      cloudBank(c, 518, 282, 1.3, .24, 18, '#929bc957', '#c5e3ed21');
      for (const [x, y, s] of [[-49, 527, .98], [171, 540, .77], [567, 545, .68], [869, 537, .83], [1254, 536, 1.1]]) {
        c.save(); c.globalAlpha = .56; rock(c, x, y, s, x + 991, true); c.restore();
      }
      citadel(c, 688, 529, .4);
      haze(c, '#a0bfd2', 535, 151);
      return;
    }
    if (depth === 1) {
      cliff(c, 298, 551, .94, 49, true); cliff(c, 1033, 562, .78, 50, true);
      citadel(c, 298, 522, .94); citadel(c, 1033, 537, .78);
      poly(c, [[408, 559], [903, 567], [903, 612], [408, 612]], '#647ca35e');
      for (let i = 0; i < 7; i++) arch(c, 443 + i * 70, 613, 49, 46, '#9ebdcd7a', null, true);
      line(c, [[405, 558], [905, 566]], '#bad9df55', 1.5);
      haze(c, '#8faec8', 543, 137);
      return;
    }
    for (const side of [0, 1]) {
      c.save(); c.translate(side ? 1280 : 0, 0); c.scale(side ? -1 : 1, 1);
      poly(c, [[44, 257], [78, 279], [80, 615], [44, 615]], '#283b60');
      masonry(c, -80, 259, 128, 356, ['#303f66', '#4f5d83', '#455579', '#59668d'], 63 + side, 29, 51);
      for (const px of [-61, 36]) {
        poly(c, [[px - 13, 615], [px - 5, 314], [px + 4, 294], [px + 13, 615]], '#384c72', '#afbed339');
        line(c, [[px - 4, 323], [px - 11, 611]], '#bdc8da4a', 1);
      }
      stoneArch(c, -9, 603, 53, 152, '#7282a0', gradient(c, 452, 604, ['#283c63', '#325778', '#47738a']));
      for (const px of [-23, -9, 5]) line(c, [[px, 488], [px, 605]], '#243956', 3);
      poly(c, [[-80, 265], [-80, 223], [-53, 223], [-53, 246], [-24, 246], [-24, 223],
        [4, 223], [4, 246], [33, 246], [33, 223], [61, 223], [70, 266]], '#566182', '#b7c9dc7a');
      line(c, [[-80, 275], [52, 275]], '#a7b5c756', 3);
      line(c, [[35, 268], [123, 276], [123, 241]], '#2b3a58', 7);
      line(c, [[38, 264], [123, 272]], '#9cb4ce', 1.2);
      bell(c, 120, 337, .88);
      c.restore();
    }
  }
  floor(c, stage) {
    const storm = stage.id === 'moss', jade = stage.id === 'skyrail';
    const dark = storm ? '#243451' : jade ? '#235666' : '#30364b';
    const top = storm ? ['#718ca8', '#4d638d', '#354b72'] : jade ? ['#a4c8ab', '#6ca798', '#478781'] : ['#b29686', '#856a72', '#59536b'];
    const edge = storm ? '#b3dfe6' : jade ? '#f1dfad' : '#f5c28b';
    // The ground plane is locked to world space; only distant layers parallax.
    c.fillStyle = gradient(c, FLOOR, 658, top); c.fillRect(-80, FLOOR, WIDTH, 43);
    c.save(); c.beginPath(); c.rect(-80, FLOOR, WIDTH, 43); c.clip();
    const random = seeded(jade ? 501 : storm ? 502 : 503);
    for (let i = -2; i <= 21; i++) {
      const x = i * 75;
      const fx = 640 + (x - 640) * 1.35;
      poly(c, [[x, FLOOR], [x + 73, FLOOR], [fx + 98, 658], [fx, 658]], i % 3 ? '#d9d4ad09' : '#172e4b17');
      line(c, [[x, FLOOR], [fx, 658]], dark + 'b0', 1);
      line(c, [[x + 2, FLOOR], [fx + 2, 658]], edge + '38', .8);
    }
    for (const py of [625, 641, 656]) line(c, [[-80, py], [1360, py]], dark + 'b0', 1);
    grain(c, -80, FLOOR, WIDTH, 43, 508, 1500, '#ffe6b82b', '#162c4b30');
    for (let i = 0; i < 26; i++) {
      const x = random() * WIDTH - 80, y = 619 + random() * 32;
      if (storm) {
        oval(c, x, y, 10 + random() * 28, .7 + random() * 1.3, '#b2e9e733');
        line(c, [[x - 7, y], [x + 9, y]], '#defaf142', .65);
      } else if (jade) line(c, [[x, y], [x + 6, y + 2], [x + 11, y]], '#275b694f', .65);
      else {
        line(c, [[x, y], [x + 6 + random() * 16, y - .4]], '#e7bda238', .7);
        if (i % 2 === 0) rivet(c, x, y, 1.3);
      }
    }
    c.restore();
    line(c, [[-80, FLOOR + .5], [1360, FLOOR + .5]], edge + 'c4', 1.5);
    c.fillStyle = gradient(c, 658, 720, [dark, storm ? '#1a2d4b' : jade ? '#174759' : '#202d44']);
    c.fillRect(-80, 658, WIDTH, 62);
    poly(c, [[-80, 657], [1360, 657], [1360, 667], [-80, 667]], jade ? '#59988b' : storm ? '#5d7295' : '#8a7376');
    line(c, [[-80, 658], [1360, 658]], edge + 'a6', 1.2);
    line(c, [[-80, 668], [1360, 668]], '#11294399', 2);
    for (let i = -1; i < 12; i++) {
      const x = i * 128;
      if (jade || storm) {
        masonry(c, x, 670, 125, 50, storm ? ['#263c5a', '#3a5170', '#344966'] : ['#245266', '#35766e', '#3d7e73'], 600 + i, 24, 52);
        poly(c, [[x + 53, 669], [x + 74, 669], [x + 82, 720], [x + 45, 720]], jade ? '#538f80' : '#536a87', edge + '32');
      } else {
        poly(c, [[x, 673], [x + 112, 673], [x + 80, 720], [x + 31, 720]], '#1e2c43');
        for (const [a, b] of [[x + 5, x + 41], [x + 108, x + 77]]) {
          line(c, [[a, 674], [b, 720]], '#9c7b77', 8);
          line(c, [[a, 674], [b, 720]], '#d4a08477', 1);
        }
        rivet(c, x + 6, 676, 2); rivet(c, x + 107, 676, 2);
      }
    }
  }
  draw(c, world, t, target = 640) {
    this.prepare(world.stage);
    const delta = Math.max(-640, Math.min(640, target - 640));
    const planes = this.layers.get(world.stage.id), id = world.stage.id;
    c.save();
    c.drawImage(planes[0], -BLEED - delta * .009, 0);
    c.drawImage(planes[1], -BLEED - delta * .032, 0);
    if (id === 'foundry') {
      // This small exposed gear belongs to the middle architecture, not the ground.
      c.save(); c.globalAlpha = .7; gear(c, 1169 - delta * .032, 554, 45, t * .08, '#a87856', false); c.restore();
    }
    c.drawImage(planes[2], -BLEED, 0);
    // Restrained edge falloff preserves bright skies and usable midtone silhouettes.
    const focus = c.createRadialGradient(640, 458, 340, 640, 458, 805);
    focus.addColorStop(0, '#13234200'); focus.addColorStop(1, '#13234237');
    c.fillStyle = focus; c.fillRect(-80, 0, WIDTH, HEIGHT);
    if (id === 'foundry') {
      for (let i = 0; i < 32; i++) {
        const side = i % 2, rise = (i * 53 + t * (18 + i % 5 * 6)) % 330;
        const x = (side ? 1181 : 63) + Math.sin(t * .5 + i * 4) * (19 + rise * .1);
        c.save(); c.globalAlpha = (.2 + i % 4 * .12) * (1 - rise / 380);
        c.fillStyle = i % 3 ? '#ffe09b' : '#ff873e';
        c.translate(x, 610 - rise); c.rotate(t + i); c.fillRect(-.8, -1, 1.6, i % 5 ? 3 : 5); c.restore();
      }
      glow(c, 22, 567, 96, '#ff9d4045'); glow(c, 1258, 567, 96, '#ff9d4045');
    } else if (id === 'skyrail') {
      for (const [x, y] of [[172, 309], [1108, 309]]) {
        c.save(); c.translate(x, y - 29); c.rotate(Math.sin(t * 1.4 + x) * .035);
        line(c, [[0, 0], [0, 18]], '#455c60', 1);
        glow(c, 0, 42, 34, '#ffae4e26');
        oval(c, 0, 40, 13, 20, '#c94b40'); oval(c, -3, 38, 8, 18, '#ee8156');
        for (let i = -1; i <= 1; i++) line(c, [[i * 6, 22], [i * 8, 58]], '#943b3d8c', 1);
        line(c, [[-10, 21], [10, 21]], '#e9c783', 3); line(c, [[-9, 60], [9, 60]], '#e9c783', 2);
        line(c, [[0, 61], [0, 75]], '#d8b561', 2); c.restore();
      }
      for (let i = 0; i < 12; i++) {
        const x = (i * 119 + t * 12) % 1420 - 70;
        oval(c, x, 478 + (i * 41) % 119 + Math.sin(t + i) * 6, 1.8, .8, '#fff0b27a');
      }
    } else {
      const flash = world.tick % 311;
      if (flash < 7) {
        c.save(); c.globalAlpha = (7 - flash) * .017;
        c.fillStyle = '#c2f3ff'; c.fillRect(-80, 0, WIDTH, FLOOR); c.restore();
        c.save(); c.shadowColor = '#79e5ff'; c.shadowBlur = 15;
        const path = [[841, 122], [809, 188], [837, 181], [794, 256], [811, 250], [765, 343]];
        line(c, path, '#79dcef9c', 5); line(c, path, '#e7ffff', 1.3);
        line(c, [[807, 231], [771, 241], [745, 284]], '#b8ecf5a6', 1); c.restore();
      }
      for (const x of [91, 1189]) {
        line(c, [[x, 605], [x, 490]], '#304361', 7);
        line(c, [[x - 1, 603], [x - 1, 494]], '#91a3b25e', 1);
        poly(c, [[x - 18, 478], [x + 18, 478], [x + 11, 496], [x - 11, 496]], '#a57468', '#e8bf9577');
        glow(c, x, 462, 78, '#ff9c4a4a');
        for (let i = 0; i < 3; i++) {
          c.fillStyle = i % 2 ? '#ffd16e' : '#ed7845';
          c.beginPath(); c.moveTo(x - 13 + i * 6, 479);
          c.quadraticCurveTo(x - 24 + Math.sin(t * 11 + i) * 8, 451, x + Math.sin(t * 8 + i) * 10, 433 - i * 3);
          c.quadraticCurveTo(x + 18, 452, x + 10, 479); c.fill();
        }
        oval(c, x, 472, 5, 10, '#fff2b5');
      }
      c.save(); c.globalAlpha = .2;
      for (let i = 0; i < 52; i++) {
        const x = ((i * 97 - t * 83) % 1440 + 1440) % 1440 - 80;
        const y = (i * 59 + t * 307) % 657;
        line(c, [[x, y], [x - 8, y + 18]], '#cef3f9', .65);
      }
      for (let i = 0; i < 7; i++) {
        const phase = (t * 1.3 + i * .29) % 1;
        c.beginPath(); c.ellipse(84 + i * 181, 623 + i % 3 * 10, 2 + phase * 6, .5 + phase, 0, 0, TAU);
        c.strokeStyle = `rgba(192, 233, 240, ${(1 - phase) * .4})`; c.lineWidth = .6; c.stroke();
      }
      c.restore();
    }
    c.restore();
  }
}
