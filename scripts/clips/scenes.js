/* Original cartoon scenes, drawn frame by frame on a 1280x720 canvas.
   Loaded by build-clips.mjs in headless Chrome. Plain script, no imports. */
const W = 1280;
const H = 720;
const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
document.body.appendChild(canvas);
const c = canvas.getContext('2d');

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (v) => {
  const x = clamp(v);
  return x * x * (3 - 2 * x);
};
const lerp = (a, b, v) => a + (b - a) * v;

function ell(x, y, rx, ry, fill, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}
function rr(x, y, w, h, r, fill) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
}
function poly(points, fill) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
function path(d, fill, stroke, width = 6) {
  const p = new Path2D(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke(p);
  }
}
function at(x, y, scale, fn, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(scale, scale);
  fn();
  c.restore();
}
function label(text, x, y, size, color, align = 'center') {
  c.fillStyle = color;
  c.font = `800 ${size}px "Arial Rounded MT Bold", Arial, sans-serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(text, x, y);
}

/* How far a role's mouth is open at t (ms): flaps only inside its own cues. */
function talk(clip, role, t) {
  const cue = clip.cues.find(
    (q) => q.role === role && t >= q.inMs && t <= q.outMs
  );
  if (!cue) return 0;
  const s = t / 1000;
  const edge = Math.min(1, (t - cue.inMs) / 90, (cue.outMs - t) / 90);
  return (
    edge * (0.25 + 0.75 * Math.abs(Math.sin(s * 11) * Math.cos(s * 4.7 + 0.6)))
  );
}
const blinking = (t, seed) => (t + seed) % 2900 < 130;

function eye(x, y, r, look, blink, iris = '#1b2733') {
  if (blink) {
    path(`M${x - r} ${y} Q${x} ${y + r * 0.5} ${x + r} ${y}`, null, iris, 6);
    return;
  }
  ell(x, y, r, r * 1.1, '#fffaf0');
  ell(x + look * r * 0.4, y + r * 0.08, r * 0.52, r * 0.6, iris);
  ell(x + look * r * 0.4 - r * 0.16, y - r * 0.16, r * 0.16, r * 0.16, '#fff');
}
function mouth(x, y, w, open, lip = '#5a2430') {
  if (open < 0.08) {
    path(`M${x - w} ${y} Q${x} ${y + w * 0.28} ${x + w} ${y}`, null, lip, 6);
    return;
  }
  const h = 8 + open * w * 0.95;
  c.save();
  c.beginPath();
  c.ellipse(x, y + h * 0.35, w * (0.95 - open * 0.2), h, 0, 0, TAU);
  c.fillStyle = lip;
  c.fill();
  c.clip();
  ell(x, y + h * 1.15, w * 0.65, h * 0.6, '#ee6c4d');
  c.restore();
}

/* Camera cut: fill the frame around (x, y) at a zoom, with a slow push. */
function camera(x, y, zoom, push, fn) {
  const z = zoom * (1 + push * 0.035);
  c.save();
  c.translate(W / 2, H / 2);
  c.scale(z, z);
  c.translate(-x, -y);
  fn();
  c.restore();
}

/* ---------------------------------------------------------------- 1. Pizza */
function detective(open, t, look, point) {
  const bob = Math.sin(t / 420) * 3;
  path(
    'M-175 330 C-170 120 -130 40 -60 22 L60 22 C130 40 170 120 175 330 Z',
    '#b98548'
  );
  path('M-60 22 L-8 130 L-64 150 L-104 50 Z', '#d6a566');
  path('M60 22 L8 130 L64 150 L104 50 Z', '#d6a566');
  poly(
    [
      [-30, 24],
      [30, 24],
      [0, 120],
    ],
    '#f6ead2'
  );
  poly(
    [
      [-13, 46],
      [13, 46],
      [18, 112],
      [0, 136],
      [-18, 112],
    ],
    '#d9503f'
  );
  if (point) {
    path('M118 128 C136 196 150 190 166 130', null, '#a97740', 58);
    ell(168, 116, 28, 26, '#e9b690');
    path('M176 108 L208 92', null, '#e9b690', 19);
  }
  c.save();
  c.translate(0, bob);
  rr(-32, -22, 64, 60, 20, '#d99f78');
  ell(-76, -72, 16, 23, '#d99f78');
  ell(76, -72, 16, 23, '#d99f78');
  ell(0, -74, 77, 88, '#e9b690');
  path(
    'M-74 -62 C-70 12 -38 26 0 26 C38 26 70 12 74 -62 C50 -20 -50 -20 -74 -62',
    '#c98f68'
  );
  ell(0, -38, 56, 48, '#e9b690');
  eye(-29, -92, 17, look, blinking(t, 400));
  eye(29, -92, 17, look, blinking(t, 400));
  const b = open * 9;
  path(`M-54 ${-120 - b} L-14 ${-112 - b * 0.4}`, null, '#3c2a22', 11);
  path(`M54 ${-122 - b} L14 ${-112 - b * 0.4}`, null, '#3c2a22', 11);
  ell(6 * look, -62, 19, 23, '#dc9d75');
  mouth(0, -16, 25, open);
  path(
    'M0 -42 C-22 -50 -54 -36 -60 -18 C-36 -18 -12 -22 0 -32 C12 -22 36 -18 60 -18 C54 -36 22 -50 0 -42',
    '#3c2a22'
  );
  ell(0, -142, 132, 23, '#7b5a35');
  path(
    'M-82 -142 C-82 -236 -48 -240 0 -222 C48 -240 82 -236 82 -142 Z',
    '#96703f'
  );
  path('M-83 -164 Q0 -146 83 -164 L84 -141 Q0 -124 -84 -141 Z', '#2a3a49');
  c.restore();
}

function cat(open, t, chew, look) {
  const jaw = chew ? Math.abs(Math.sin(t / 110)) : 0;
  path('M112 250 C250 260 250 90 190 70', null, '#e5862f', 42);
  ell(190, 70, 21, 21, '#fbe4c0');
  ell(0, 210, 145, 170, '#f09a3e');
  ell(0, 250, 80, 118, '#fbe4c0');
  for (const s of [-1, 1]) {
    path(`M${s * 142} 150 Q${s * 112} 158 ${s * 92} 150`, null, '#cf6f20', 15);
    path(`M${s * 148} 195 Q${s * 116} 204 ${s * 96} 195`, null, '#cf6f20', 15);
    ell(s * 56, 352, 47, 27, '#fbe4c0');
  }
  c.save();
  c.translate(0, Math.sin(t / 360) * 3 + jaw * 4);
  for (const s of [-1, 1]) {
    poly(
      [
        [s * 132, -40],
        [s * 124, -178],
        [s * 30, -108],
      ],
      '#f09a3e'
    );
    poly(
      [
        [s * 112, -72],
        [s * 108, -144],
        [s * 54, -104],
      ],
      '#f6b3a0'
    );
  }
  ell(0, -20, 148, 118, '#f09a3e');
  path('M0 -134 L0 -94', null, '#cf6f20', 16);
  path('M-36 -130 L-30 -98', null, '#cf6f20', 14);
  path('M36 -130 L30 -98', null, '#cf6f20', 14);
  const puff = chew ? 1 + jaw * 0.14 : 1;
  ell(-44, 30, 62 * puff, 48, '#fbe4c0');
  ell(44, 30, 62 * puff, 48, '#fbe4c0');
  ell(0, 52, 46, 38, '#fbe4c0');
  const sly = !blinking(t, 1200);
  eye(-58, -36, 32, look, !sly, '#22423a');
  eye(58, -36, 32, look, !sly, '#22423a');
  if (sly) {
    path('M-96 -70 L-20 -56 L-20 -86 L-96 -92 Z', '#f09a3e');
    path('M96 -70 L20 -56 L20 -86 L96 -92 Z', '#f09a3e');
  }
  for (const s of [-1, 1]) {
    path(`M${s * 82} 24 L${s * 182} 6`, null, '#fffaf0', 5);
    path(`M${s * 84} 40 L${s * 186} 42`, null, '#fffaf0', 5);
    path(`M${s * 80} 54 L${s * 176} 76`, null, '#fffaf0', 5);
  }
  // The evidence: melted cheese hanging off the whiskers.
  const sway = Math.sin(t / 300) * 4;
  path(
    `M118 38 Q${128 + sway} 82 ${122 + sway} 102 Q${140 + sway} 96 142 40 Z`,
    '#ffd24a'
  );
  path(
    `M-150 40 Q${-144 + sway} 66 ${-150 + sway} 80 Q${-128 + sway} 74 -126 40 Z`,
    '#ffd24a'
  );
  ell(84, 78, 13, 9, '#d9503f', 0.4);
  ell(-70, 74, 6, 5, '#b5652a');
  path('M-16 4 L16 4 L0 22 Z', '#d9655c');
  mouth(0, 48 + jaw * 5, 29, Math.max(open, chew ? jaw * 0.2 : 0));
  c.restore();
}

function pizzaRoom(t) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#22384a');
  g.addColorStop(1, '#34546a');
  c.fillStyle = g;
  c.fillRect(-400, -300, W + 800, H + 600);
  for (let x = -380; x < W + 400; x += 92) {
    c.fillStyle = 'rgba(255,255,255,0.025)';
    c.fillRect(x, -300, 46, 1000);
  }
  rr(500, 46, 290, 250, 10, '#14222f');
  rr(516, 62, 258, 218, 4, '#0f2a44');
  ell(700, 128, 42, 42, '#fbeec2');
  ell(684, 118, 36, 36, '#0f2a44');
  for (const [x, y] of [
    [545, 92],
    [590, 180],
    [628, 110],
    [740, 222],
    [566, 244],
  ]) {
    ell(x, y, 2.6, 2.6, '#cfe4ee');
  }
  c.fillStyle = '#14222f';
  c.fillRect(641, 62, 9, 218);
  c.fillRect(516, 168, 258, 9);
  rr(482, 292, 326, 18, 5, '#0e1a25');
  // wall frame
  rr(960, 70, 170, 130, 6, '#b98548');
  rr(974, 84, 142, 102, 3, '#f6ead2');
  path('M995 170 L1030 120 L1055 150 L1072 132 L1098 170 Z', '#7fbfa5');
  // lamp light
  const lg = c.createRadialGradient(640, 560, 60, 640, 560, 620);
  lg.addColorStop(0, 'rgba(255,214,130,0.34)');
  lg.addColorStop(1, 'rgba(255,214,130,0)');
  c.fillStyle = lg;
  c.fillRect(-400, -300, W + 800, H + 600);
}
function pizzaTable() {
  c.fillStyle = '#6f4528';
  c.fillRect(-400, 590, W + 800, 420);
  c.fillStyle = '#8b5933';
  c.fillRect(-400, 574, W + 800, 30);
  // open empty box
  poly(
    [
      [500, 590],
      [800, 590],
      [776, 420],
      [524, 420],
    ],
    '#d8b27c'
  );
  poly(
    [
      [516, 580],
      [784, 580],
      [764, 434],
      [536, 434],
    ],
    '#efd4a5'
  );
  label('PIZZA', 650, 506, 50, '#d9503f');
  poly(
    [
      [470, 654],
      [830, 654],
      [800, 588],
      [500, 588],
    ],
    '#f4deb6'
  );
  poly(
    [
      [470, 654],
      [830, 654],
      [830, 682],
      [470, 682],
    ],
    '#c99e66'
  );
  ell(650, 621, 118, 20, '#e6c68f');
  ell(604, 618, 12, 4, '#b5652a');
  ell(700, 626, 9, 3, '#b5652a');
  ell(656, 612, 6, 2.5, '#d9503f');
  ell(735, 617, 5, 2, '#b5652a');
}
function drawPizza(clip, t) {
  const a = talk(clip, 'A', t);
  const b = talk(clip, 'B', t);
  const all = (point) => {
    pizzaRoom(t);
    at(300, 360, 1.08, () => detective(a, t, 0.9, point));
    at(985, 372, 0.92, () =>
      cat(b, t, (t > 6900 && t < 10700) || t > 14050, -0.7)
    );
    pizzaTable();
  };
  if (t < 3850) camera(640, 372, 1.04, t / 3850, () => all(true));
  else if (t < 7150)
    camera(960, 385, 1.72, (t - 3850) / 3300, () => all(false));
  else if (t < 10350)
    camera(345, 335, 1.72, (t - 7150) / 3200, () => all(false));
  else
    camera(
      975,
      382,
      lerp(1.72, 2.05, ease((t - 14000) / 900)),
      (t - 10350) / 4650,
      () => all(false)
    );
}

/* ----------------------------------------------------------------- 2. Mute */
function coworker(open, t, signUp) {
  const bob = Math.sin(t / 400) * 3;
  path(
    'M-170 320 C-165 130 -120 70 -50 56 L50 56 C120 70 165 130 170 320 Z',
    '#3f9c86'
  );
  path('M-50 56 Q0 108 50 56 L36 44 L-36 44 Z', '#f6ead2');
  c.save();
  c.translate(0, bob);
  ell(0, -52, 112, 128, '#2b2330');
  path('M-108 -50 C-122 50 -98 90 -70 92 L-60 0 Z', '#2b2330');
  path('M108 -50 C122 50 98 90 70 92 L60 0 Z', '#2b2330');
  rr(-28, 10, 56, 62, 20, '#a8683f');
  ell(0, -36, 75, 88, '#c98352');
  path(
    'M-78 -52 C-70 -140 50 -150 80 -58 C40 -70 10 -92 -10 -112 C-20 -84 -50 -62 -78 -52',
    '#2b2330'
  );
  eye(-28, -42, 16, 0.1, blinking(t, 900));
  eye(28, -42, 16, 0.1, blinking(t, 900));
  for (const s of [-1, 1]) {
    c.beginPath();
    c.arc(s * 29, -42, 27, 0, TAU);
    c.strokeStyle = '#f2c14e';
    c.lineWidth = 6;
    c.stroke();
    path(
      `M${s * 46} ${-84 - open * 8} L${s * 14} ${-78 - open * 10}`,
      null,
      '#2b2330',
      8
    );
  }
  path('M-3 -42 L3 -42', null, '#f2c14e', 6);
  ell(0, -16, 11, 9, '#b3703f');
  mouth(0, 16, 21, open);
  path(
    'M-84 -58 C-104 -130 -60 -182 0 -182 C60 -182 104 -130 84 -58',
    null,
    '#dfe7ea',
    11
  );
  rr(-98, -72, 26, 52, 12, '#dfe7ea');
  rr(72, -72, 26, 52, 12, '#dfe7ea');
  c.restore();
  const y = lerp(300, 152, ease(signUp)) + Math.sin(t / 170) * 4 * signUp;
  at(
    0,
    y,
    1,
    () => {
      rr(-162, -60, 324, 122, 10, '#fffaf0');
      label("YOU'RE", 0, -24, 38, '#1b2733');
      label('ON MUTE!', 0, 24, 46, '#d9503f');
      ell(-164, 16, 21, 27, '#c98352');
      ell(164, 16, 21, 27, '#c98352');
    },
    Math.sin(t / 340) * 0.035
  );
}
function boss(open, t) {
  const bob = Math.sin(t / 500) * 3;
  path(
    'M-195 320 C-190 130 -130 60 -56 46 L56 46 C130 60 190 130 195 320 Z',
    '#34465c'
  );
  poly(
    [
      [-46, 44],
      [46, 44],
      [0, 190],
    ],
    '#f6ead2'
  );
  poly(
    [
      [-15, 70],
      [15, 70],
      [22, 170],
      [0, 200],
      [-22, 170],
    ],
    '#f2a541'
  );
  c.save();
  c.translate(0, bob);
  rr(-36, -8, 72, 66, 22, '#dca07c');
  ell(0, -58, 92, 98, '#f0bd98');
  ell(-92, -52, 17, 25, '#dca07c');
  ell(92, -52, 17, 25, '#dca07c');
  ell(-92, -84, 16, 34, '#b9c4ca');
  ell(92, -84, 16, 34, '#b9c4ca');
  eye(-22, -74, 16, 1, blinking(t, 2000));
  eye(42, -74, 16, 1, blinking(t, 2000));
  path(
    `M-44 ${-106 - open * 8} Q-22 ${-118 - open * 8} -2 ${-104 - open * 6}`,
    null,
    '#b9c4ca',
    11
  );
  path(
    `M22 ${-106 - open * 6} Q44 ${-120 - open * 8} 64 ${-106 - open * 8}`,
    null,
    '#b9c4ca',
    11
  );
  ell(22, -46, 21, 18, '#e39f78');
  mouth(16, -8, 30, open);
  c.restore();
}
function lamp(t) {
  const on = 0.75 + Math.sin(t / 260) * 0.06;
  const g = c.createRadialGradient(0, -60, 10, 0, -60, 220);
  g.addColorStop(0, `rgba(255,224,140,${0.65 * on})`);
  g.addColorStop(1, 'rgba(255,224,140,0)');
  c.fillStyle = g;
  c.fillRect(-240, -300, 480, 480);
  rr(-8, -40, 16, 230, 8, '#8d6a3c');
  ell(0, 192, 62, 15, '#8d6a3c');
  poly(
    [
      [-46, -150],
      [46, -150],
      [86, -30],
      [-86, -30],
    ],
    '#ffe08a'
  );
  poly(
    [
      [-86, -30],
      [86, -30],
      [82, -42],
      [-82, -42],
    ],
    '#f2a541'
  );
}
function micOff(x, y, s) {
  at(x, y, s, () => {
    ell(0, 0, 27, 27, '#d9503f');
    rr(-7, -16, 14, 21, 7, '#fff');
    path('M-12 -1 Q-12 12 0 12 Q12 12 12 -1 M0 12 L0 18', null, '#fff', 4);
    path('M-15 -15 L15 15', null, '#d9503f', 9);
    path('M-15 -15 L15 15', null, '#fff', 4);
  });
}
function drawMute(clip, t) {
  const a = talk(clip, 'A', t);
  const b = talk(clip, 'B', t);
  c.fillStyle = '#15212c';
  c.fillRect(0, 0, W, H);
  // whoever speaks next owns the bigger tile
  const k =
    ease((t - 3050) / 350) - ease((t - 6150) / 350) + ease((t - 8800) / 350);
  const wa = lerp(770, 430, k);
  const gap = 24;
  const wb = W - gap * 3 - wa;
  const tile = (x, w, bg, active, fn) => {
    const y = 42;
    const h = 556;
    c.save();
    c.beginPath();
    c.roundRect(x, y, w, h, 22);
    c.fillStyle = bg;
    c.fill();
    c.clip();
    c.translate(x + w / 2, y);
    fn(w);
    c.restore();
    if (active) {
      c.beginPath();
      c.roundRect(x, y, w, h, 22);
      c.strokeStyle = '#7fe0bd';
      c.lineWidth = 8;
      c.stroke();
    }
  };
  tile(gap, wa, '#6a8fa3', a > 0, () => {
    c.fillStyle = '#58798c';
    c.fillRect(-400, 380, 800, 200);
    for (const [x, hh, col] of [
      [-330, 120, '#d9503f'],
      [-290, 150, '#f2c14e'],
      [-252, 128, '#f6ead2'],
      [240, 140, '#3f9c86'],
      [280, 112, '#f2a541'],
    ])
      rr(x, 250 - hh, 32, hh, 4, col);
    rr(-400, 250, 190, 13, 3, '#3d5666');
    rr(214, 250, 190, 13, 3, '#3d5666');
    at(0, 300, 1.08, () => coworker(a, t, ease((t - 200) / 500)));
  });
  tile(gap * 2 + wa, wb, '#8a6f86', b > 0, (w) => {
    c.fillStyle = '#755b72';
    c.fillRect(-400, 400, 800, 200);
    rr(-340, 70, 170, 130, 6, '#f2a541');
    rr(-326, 84, 142, 102, 4, '#f6ead2');
    path('M-310 170 L-280 130 L-250 150 L-205 100', null, '#3f9c86', 9);
    const wide = clamp((w - 420) / 340);
    at(lerp(-62, -120, wide), 322, 1.05, () => boss(b, t));
    at(lerp(150, 205, wide), 320, lerp(0.92, 1.15, wide), () => lamp(t));
    c.fillStyle = '#4a3a4c';
    c.fillRect(-400, 536, 800, 60);
    micOff(w / 2 - 46, 46, 1);
  });
  // call bar
  rr(W / 2 - 190, 622, 380, 70, 35, '#26384a');
  const red = Math.sin(t / 240) > 0;
  ell(W / 2 - 128, 657, 23, 23, '#3b5266');
  ell(W / 2 - 64, 657, 23, 23, '#3b5266');
  rr(W / 2 - 76, 648, 24, 18, 4, '#dfe7ea');
  ell(W / 2, 657, 23, 23, '#3b5266');
  label('?', W / 2, 658, 27, '#dfe7ea');
  ell(W / 2 + 64, 657, 23, 23, '#3b5266');
  ell(W / 2 + 64, 657, 8, 8, red ? '#ee6c4d' : '#8e4a3e');
  rr(W / 2 + 98, 634, 66, 46, 23, '#d9503f');
  path(
    `M${W / 2 - 128} 648 v9 M${W / 2 - 137} 657 q9 12 18 0`,
    null,
    '#dfe7ea',
    5
  );
}

/* --------------------------------------------------------------- 3. Planet */
function astronaut(open, t, upset) {
  const bob = Math.sin(t / 430) * 3;
  rr(-138, 30, 276, 250, 46, '#9fb2bf');
  path(
    'M-132 460 C-140 130 -100 66 -50 54 L50 54 C100 66 140 130 132 460 Z',
    '#eef3f4'
  );
  rr(-58, 150, 116, 78, 12, '#cfdbe0');
  ell(-30, 176, 11, 11, '#ee6c4d');
  ell(0, 176, 11, 11, '#f2c14e');
  ell(30, 176, 11, 11, '#5cc2a0');
  rr(-40, 200, 80, 12, 6, '#7d93a0');
  const lift = upset ? 80 : 0;
  path(
    `M-112 110 C-176 130 -190 ${190 - lift} -182 ${236 - lift * 2}`,
    null,
    '#dde6e9',
    54
  );
  path(
    `M112 110 C176 130 190 ${190 - lift} 182 ${236 - lift * 2}`,
    null,
    '#dde6e9',
    54
  );
  ell(-182, 246 - lift * 2, 31, 29, '#ee8b4d');
  ell(182, 246 - lift * 2, 31, 29, '#ee8b4d');
  c.save();
  c.translate(0, bob);
  ell(0, -56, 138, 130, '#eef3f4');
  ell(0, -52, 112, 100, '#223a52');
  c.save();
  c.beginPath();
  c.ellipse(0, -52, 112, 100, 0, 0, TAU);
  c.clip();
  ell(0, -40, 74, 84, '#8f5a3c');
  ell(0, -118, 76, 36, '#2a1c1a');
  eye(-28, -56, 18, 0.7, blinking(t, 700));
  eye(28, -56, 18, 0.7, blinking(t, 700));
  path(`M-46 ${-88 - open * 8} L-14 ${-86 - open * 11}`, null, '#2a1c1a', 8);
  path(`M46 ${-88 - open * 8} L14 ${-86 - open * 11}`, null, '#2a1c1a', 8);
  ell(3, -32, 12, 10, '#7a4a30');
  mouth(0, -6, 23, open);
  c.restore();
  path('M-84 -88 Q-68 -128 -28 -138', null, 'rgba(255,255,255,0.65)', 11);
  rr(-154, -84, 30, 62, 14, '#ee8b4d');
  rr(124, -84, 30, 62, 14, '#ee8b4d');
  c.restore();
}
function alien(open, t, give) {
  const bob = Math.sin(t / 380) * 4;
  path(
    'M-116 460 C-120 170 -84 96 -38 84 L38 84 C84 96 120 170 116 460 Z',
    '#2f5f8a'
  );
  rr(-52, 138, 54, 42, 6, '#f2c14e');
  label('P', -25, 160, 30, '#1f3f5e');
  path('M-38 84 L0 122 L38 84', null, '#f2c14e', 9);
  c.save();
  c.translate(0, bob);
  const wig = Math.sin(t / 250) * 8;
  path(`M-52 -126 Q-70 -186 ${-88 + wig} -204`, null, '#62b892', 13);
  path(`M52 -126 Q70 -186 ${88 + wig} -204`, null, '#62b892', 13);
  ell(-88 + wig, -208, 18, 18, '#f2c14e');
  ell(88 + wig, -208, 18, 18, '#f2c14e');
  path(
    'M-140 -62 C-140 -160 140 -160 140 -62 C140 20 70 98 0 98 C-70 98 -140 20 -140 -62',
    '#7fe0bd'
  );
  ell(-92, -4, 17, 11, '#62c6a0');
  ell(96, 2, 13, 9, '#62c6a0');
  ell(-106, -30, 8, 6, '#62c6a0');
  const bl = blinking(t, 1700);
  eye(-62, -54, 30, -0.75, bl, '#27233f');
  eye(62, -54, 30, -0.75, bl, '#27233f');
  eye(0, -84, 32, -0.75, blinking(t, 100), '#27233f');
  path('M-96 -84 L-34 -76', null, '#3f9c79', 12);
  path('M96 -84 L34 -76', null, '#3f9c79', 12);
  mouth(0, 24, 33, open, '#1f4a4a');
  // peaked cap: definitely an official
  path('M-92 -122 C-86 -182 86 -182 92 -122 Q0 -142 -92 -122', '#2f5f8a');
  path('M-102 -116 Q0 -144 102 -116 Q0 -96 -102 -116', '#173550');
  ell(0, -148, 14, 14, '#f2c14e');
  c.restore();
  const x = lerp(-130, -212, ease(give));
  const y = lerp(210, 120, ease(give)) + Math.sin(t / 200) * 3;
  path(`M-88 150 Q-130 200 ${x} ${y}`, null, '#62c6a0', 34);
  at(
    x - 20,
    y - 46,
    1,
    () => {
      rr(-54, -72, 108, 144, 6, '#fffaf0');
      rr(-54, -72, 108, 33, 6, '#d9503f');
      label('TICKET', 0, -55, 21, '#fff');
      for (let i = 0; i < 4; i++)
        rr(-38, -24 + i * 17, 76 - (i % 2) * 22, 7, 3, '#9fb2bf');
      path('M-34 56 L34 56', null, '#1b2733', 4);
    },
    -0.12
  );
  ell(x + 14, y + 8, 23, 21, '#7fe0bd');
}
function planetBg(t) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1b2344');
  g.addColorStop(0.7, '#5b4673');
  g.addColorStop(1, '#a8607a');
  c.fillStyle = g;
  c.fillRect(-400, -300, W + 800, H + 600);
  for (let i = 0; i < 90; i++) {
    const x = ((i * 197) % 1900) - 300;
    const y = ((i * 113) % 560) - 160;
    const s = 1.4 + (i % 3) + Math.sin(t / 300 + i) * 0.6;
    ell(x, y, Math.max(0.6, s), Math.max(0.6, s), 'rgba(255,246,220,0.85)');
  }
  ell(1085, 110, 92, 92, '#f2a541');
  ell(1060, 92, 20, 15, '#dd8b2c');
  ell(1112, 140, 26, 17, '#dd8b2c');
  c.beginPath();
  c.ellipse(1085, 112, 158, 31, -0.3, 0, TAU);
  c.strokeStyle = '#f6dfa8';
  c.lineWidth = 11;
  c.stroke();
  path(
    'M-400 520 Q-100 400 220 500 T820 470 T1700 510 L1700 1100 L-400 1100 Z',
    '#8a4b68'
  );
  path(
    'M-400 590 Q100 520 640 580 T1700 570 L1700 1100 L-400 1100 Z',
    '#c5705f'
  );
  ell(300, 668, 92, 19, '#a95a50');
  ell(1040, 648, 130, 22, '#a95a50');
  ell(680, 704, 72, 13, '#a95a50');
  // the badly parked rocket
  at(
    122,
    372,
    1,
    () => {
      path(
        'M0 -228 C70 -150 74 20 50 152 L-50 152 C-74 20 -70 -150 0 -228',
        '#eef3f4'
      );
      path(
        'M0 -228 C34 -192 50 -150 58 -104 L-58 -104 C-50 -150 -34 -192 0 -228',
        '#d9503f'
      );
      ell(0, -36, 29, 29, '#31506a');
      ell(0, -36, 19, 19, '#8fd0e0');
      poly(
        [
          [-52, 60],
          [-112, 172],
          [-46, 152],
        ],
        '#d9503f'
      );
      poly(
        [
          [52, 60],
          [112, 172],
          [46, 152],
        ],
        '#d9503f'
      );
    },
    -0.13
  );
  // no parking sign
  rr(634, 306, 13, 290, 4, '#dfe7ea');
  ell(640, 282, 72, 72, '#fffaf0');
  label('P', 640, 286, 86, '#2f5f8a');
  c.beginPath();
  c.arc(640, 282, 66, 0, TAU);
  c.strokeStyle = '#d9503f';
  c.lineWidth = 15;
  c.stroke();
  path('M594 236 L686 328', null, '#d9503f', 14);
}
function drawPlanet(clip, t) {
  const a = talk(clip, 'A', t);
  const b = talk(clip, 'B', t);
  const all = () => {
    planetBg(t);
    at(372, 380, 1, () => astronaut(a, t, t > 7600 && t < 10900));
    at(938, 378, 1, () => alien(b, t, (t - 11000) / 500));
  };
  if (t < 3800) camera(640, 372, 1.03, t / 3800, all);
  else if (t < 7400) camera(880, 345, 1.5, (t - 3800) / 3600, all);
  else if (t < 10900) camera(395, 372, 1.5, (t - 7400) / 3500, all);
  else
    camera(
      lerp(850, 640, ease((t - 14800) / 700)),
      360,
      lerp(1.45, 1.03, ease((t - 14800) / 700)),
      (t - 10900) / 5100,
      all
    );
}

const SCENES = {
  'missing-pizza': drawPizza,
  'still-on-mute': drawMute,
  'wrong-planet': drawPlanet,
};

window.renderFrame = (clip, t, type = 'image/jpeg', quality = 0.95) => {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);
  SCENES[clip.id](clip, t);
  return canvas.toDataURL(type, quality).split(',')[1];
};

window.ready = true;
