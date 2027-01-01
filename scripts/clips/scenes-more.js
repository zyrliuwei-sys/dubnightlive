/* More original cartoon scenes. Loaded after scenes.js and built from the same
   helpers (ell, rr, poly, path, at, talk, eye, mouth, camera). Every figure is
   drawn around its own neck at (0, 0), facing us. */

/* --------------------------------------------------------------- shared kit */
function backdrop(top, bottom) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  c.fillStyle = g;
  c.fillRect(-400, -300, W + 800, H + 600);
}
function slab(y, color, edge) {
  c.fillStyle = color;
  c.fillRect(-400, y, W + 800, 900);
  if (edge) {
    c.fillStyle = edge;
    c.fillRect(-400, y - 14, W + 800, 20);
  }
}
function glow(x, y, r, rgb, strength) {
  const g = c.createRadialGradient(x, y, 8, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${strength})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function starfield(t, count, bottom) {
  for (let i = 0; i < count; i++) {
    const x = ((i * 197) % 1900) - 300;
    const y = ((i * 113) % (bottom + 200)) - 200;
    const s = 1.3 + (i % 3) * 0.8 + Math.sin(t / 300 + i) * 0.5;
    ell(x, y, s, s, 'rgba(255,246,220,0.85)');
  }
}
function ring(x, y, rx, ry, color, width) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

/** Cut on the lines: wide, B, A, B, then pull back out for the last beat. */
function direct(clip, t, close, draw) {
  const cues = clip.cues;
  let shot = 0;
  for (let i = 1; i < cues.length; i++) if (t >= cues[i].inMs - 330) shot = i;
  const from = shot ? cues[shot].inMs - 330 : 0;
  const to = shot < 3 ? cues[shot + 1].inMs - 330 : clip.durationMs;
  const push = (t - from) / (to - from);
  if (!shot) return camera(640, 366, 1.04, push, draw);
  const [x, y, z] = close[cues[shot].role];
  const out = shot === 3 ? ease((t - cues[3].outMs - 150) / 600) : 0;
  camera(
    lerp(x, 640, out),
    lerp(y, 366, out),
    lerp(z, 1.04, out),
    out ? 1 - out : push,
    draw
  );
}

/** A person. `o.behind`, `o.face` and `o.front` add whatever makes them them. */
function person(open, t, o) {
  const {
    skin,
    shade,
    hair,
    top,
    shirt = '#f6ead2',
    look = 0.6,
    seed = 0,
    brow = 0,
    lip,
  } = o;
  o.behind?.();
  path(
    'M-172 340 C-168 130 -124 62 -52 44 L52 44 C124 62 168 130 172 340 Z',
    top
  );
  path('M-46 42 Q0 112 46 42 L34 30 L-34 30 Z', shirt);
  o.chest?.();
  c.save();
  c.translate(0, Math.sin((t + seed) / 420) * 3);
  o.hairBack?.();
  rr(-29, -14, 58, 66, 20, shade);
  ell(-77, -56, 15, 21, shade);
  ell(77, -56, 15, 21, shade);
  ell(0, -62, 78, 90, skin);
  eye(-29, -68, 17, look, blinking(t, seed));
  eye(29, -68, 17, look, blinking(t, seed));
  const up = open * 9;
  path(`M-50 ${-98 - up - brow} L-14 ${-98 - up + brow}`, null, hair, 10);
  path(`M50 ${-98 - up - brow} L14 ${-98 - up + brow}`, null, hair, 10);
  ell(5 * look, -42, 13, 12, shade);
  mouth(0, -8, 24, open, lip);
  o.face?.();
  c.restore();
  o.front?.();
}
/** Sleeve and hand from the shoulder on one side to a point. */
function arm(side, x, y, sleeve, skin) {
  path(
    `M${side * 122} 130 Q${side * 176} ${Math.max(200, y + 30)} ${x} ${y}`,
    null,
    sleeve,
    50
  );
  ell(x, y, 27, 25, skin);
}
/** A round, upright animal. */
function beast(open, t, o) {
  const { fur, dark, belly, look = -0.6, seed = 0, ear = 34 } = o;
  ell(0, 220, 158, 190, fur);
  ell(0, 262, 98, 130, belly);
  o.chest?.();
  c.save();
  c.translate(0, Math.sin((t + seed) / 390) * 3);
  for (const s of [-1, 1]) {
    ell(s * 92, -112, ear, ear, fur);
    ell(s * 92, -110, ear * 0.55, ear * 0.55, dark);
  }
  ell(0, -28, 136, 116, fur);
  ell(0, 16, 66, 50, belly);
  eye(-50, -50, 22, look, blinking(t, seed));
  eye(50, -50, 22, look, blinking(t, seed));
  path(`M-76 ${-88 - open * 8} L-32 ${-84 - open * 8}`, null, dark, 11);
  path(`M76 ${-88 - open * 8} L32 ${-84 - open * 8}`, null, dark, 11);
  ell(0, -8, 23, 15, '#2b2330');
  ell(-7, -12, 6, 4, 'rgba(255,255,255,0.5)');
  mouth(0, 22, 27, open);
  o.face?.();
  c.restore();
  o.front?.();
}
const TIE = (color) =>
  poly(
    [
      [-12, 66],
      [12, 66],
      [18, 158],
      [0, 184],
      [-18, 158],
    ],
    color
  );

/* ------------------------------------------------------------ haunted house */
function drawHaunted(clip, t) {
  const a = talk(clip, 'A', t);
  const b = talk(clip, 'B', t);
  direct(clip, t, { A: [330, 330, 1.7], B: [940, 330, 1.6] }, () => {
    backdrop('#3b3557', '#6d5a80');
    for (let x = -380; x < W + 400; x += 84)
      for (let y = -260; y < 560; y += 96)
        ell(x + ((y / 96) % 2) * 42, y, 7, 11, 'rgba(255,255,255,0.06)');
    rr(520, 60, 210, 250, 8, '#2a2440');
    rr(534, 74, 182, 222, 4, '#54789a');
    ell(668, 128, 32, 32, '#fbeec2');
    path('M625 74 V296 M534 185 H716', null, '#2a2440', 9);
    path('M505 50 C530 160 520 250 498 330 L470 330 L470 50 Z', '#a8455a');
    path('M745 50 C720 160 730 250 752 330 L780 330 L780 50 Z', '#a8455a');
    slab(560, '#4a3a4c', '#5d4a5f');
    // the bed he never left
    rr(770, 330, 420, 250, 26, '#7c5a3a');
    rr(800, 440, 380, 220, 26, '#e6dcc8');
    path('M800 520 Q990 480 1180 520 L1180 700 L800 700 Z', '#6a8fa3');
    at(940, 350, 1, () => {
      const float = Math.sin(t / 420) * 12;
      glow(0, 40, 300, '190,235,240', 0.3);
      c.save();
      c.translate(0, float);
      c.globalAlpha = 0.94;
      const w = (i) => 236 + Math.sin(t / 200 + i * 1.5) * 12;
      path(
        `M-122 40 C-130 -190 130 -190 122 40 L134 ${w(0)} Q100 ${w(1) + 34} 67 ${w(2) - 8} Q34 ${w(3) + 34} 0 ${w(4) - 8} Q-34 ${w(5) + 34} -67 ${w(6) - 8} Q-100 ${w(7) + 34} -134 ${w(8)} Z`,
        '#e9f6f4'
      );
      path('M-112 60 Q-176 84 -188 40', null, '#e9f6f4', 40);
      path('M112 60 Q176 84 188 40', null, '#e9f6f4', 40);
      c.globalAlpha = 1;
      for (const s of [-1, 1]) {
        ell(s * 42, -50, 24, blinking(t, 800) ? 4 : 32, '#2b2344');
        ell(s * 42 - 14, -62, 7, 9, '#fff');
        ell(s * 74, -6, 17, 10, '#f3b9b4');
      }
      path(`M-66 -98 L-28 -108 M66 -98 L28 -108`, null, '#7fa3ab', 9);
      mouth(0, 14, 26, Math.max(b, 0.1), '#2b2344');
      c.restore();
    });
    at(330, 366, 1.06, () =>
      person(a, t, {
        skin: '#c98352',
        shade: '#a8683f',
        hair: '#2b1d22',
        top: '#d9503f',
        look: 0.8,
        hairBack: () => {
          ell(0, -168, 42, 38, '#2b1d22');
          ell(0, -76, 92, 98, '#2b1d22');
        },
        face: () =>
          path(
            'M-80 -62 C-84 -156 84 -156 80 -62 C60 -112 30 -124 -6 -126 C-44 -122 -66 -100 -80 -62',
            '#2b1d22'
          ),
        chest: () => {
          path('M-46 42 L-8 150 L-76 120 Z', '#b53d30');
          path('M46 42 L8 150 L76 120 Z', '#b53d30');
          rr(6, 168, 66, 32, 5, '#fffaf0');
          label('SOLD', 39, 185, 19, '#d9503f');
        },
        front: () => {
          arm(1, 190, 150 - a * 18, '#c4473a', '#c98352');
          at(
            -96,
            232,
            1,
            () => {
              rr(-58, -78, 116, 150, 8, '#8d6a3c');
              rr(-48, -62, 96, 126, 3, '#fffaf0');
              rr(-20, -88, 40, 20, 5, '#dfe7ea');
              for (let i = 0; i < 4; i++)
                rr(-36, -40 + i * 22, 72 - (i % 2) * 20, 7, 3, '#9fb2bf');
              ell(-58, 24, 23, 25, '#c98352');
            },
            -0.1
          );
        },
      })
    );
  });
}

/* ----------------------------------------------------------- vampire dentist */
function drawDentist(clip, t) {
  const a = talk(clip, 'A', t);
  const b = talk(clip, 'B', t);
  direct(clip, t, { A: [320, 320, 1.7], B: [950, 330, 1.68] }, () => {
    backdrop('#bfe3dd', '#8cc7c0');
    c.fillStyle = 'rgba(255,255,255,0.25)';
    for (let x = -380; x < W + 400; x += 80) c.fillRect(x, -300, 4, 1000);
    for (let y = -280; y < 600; y += 80) c.fillRect(-400, y, W + 800, 4);
    rr(530, 70, 220, 160, 10, '#fffaf0');
    at(640, 142, 1, () => {
      path(
        'M-44 -42 C-20 -56 20 -56 44 -42 C62 -14 34 20 26 56 C14 60 12 22 0 20 C-12 22 -14 60 -26 56 C-34 20 -62 -14 -44 -42',
        '#dfeef0',
        '#3b9c93',
        6
      );
      eye(-14, -16, 8, 0, false);
      eye(14, -16, 8, 0, false);
      mouth(0, 4, 9, 0);
    });
    slab(600, '#5f8f95', '#78a9ae');
    // chair
    rr(800, 110, 300, 520, 60, '#3d6f86');
    rr(826, 136, 248, 480, 46, '#4f88a0');
    path('M690 20 L760 90 L700 170', null, '#9fb2bf', 15);
    at(700, 186, 1, () => {
      glow(20, 40, 260, '255,244,200', 0.5);
      ell(0, 0, 64, 30, '#eef3f4', 0.25);
      ell(4, 10, 46, 17, '#ffe9a3', 0.25);
    });
    at(950, 372, 1.05, () =>
      person(b, t, {
        skin: '#dfe3ea',
        shade: '#b9c0d0',
        hair: '#1d1a2b',
        top: '#1f1b2e',
        shirt: '#fffaf0',
        look: -0.7,
        seed: 900,
        brow: 7,
        lip: '#6a1f35',
        behind: () => {
          path(
            'M-60 40 L-170 -60 L-196 340 L196 340 L170 -60 L60 40 Z',
            '#1f1b2e'
          );
          path('M-62 44 L-150 -38 L-130 150 Z', '#a8293e');
          path('M62 44 L150 -38 L130 150 Z', '#a8293e');
        },
        chest: () => {
          ell(0, 66, 17, 17, '#d9503f');
          path('M-34 52 L-4 66 L-34 82 Z M34 52 L4 66 L34 82 Z', '#a8293e');
        },
        face: () => {
          path(
            'M-82 -54 C-92 -168 92 -168 82 -54 C74 -92 54 -116 30 -122 L0 -92 L-30 -122 C-54 -116 -74 -92 -82 -54',
            '#1d1a2b'
          );
          for (const s of [-1, 1])
            poly(
              [
                [s * 20, -4],
                [s * 8, -4],
                [s * 13, 15],
              ],
              '#fff'
            );
        },
        front: () => {
          // paper bib
          path('M-62 92 L62 92 L74 232 L-74 232 Z', '#cfeaf2');
          path('M-62 92 L-48 46 M62 92 L48 46', null, '#9fb2bf', 5);
        },
      })
    );
    at(320, 370, 1.06, () =>
      person(a, t, {
        skin: '#8f5a3c',
        shade: '#734630',
        hair: '#1f1715',
        top: '#eef3f4',
        shirt: '#3b9c93',
        look: 0.8,
        seed: 300,
        face: () => {
          path(
            'M-80 -74 C-86 -160 86 -160 80 -74 C60 -116 -60 -116 -80 -74',
            '#1f1715'
          );
          for (const s of [-1, 1]) ring(s * 29, -68, 26, 24, '#31506a', 6);
          path('M-3 -68 H3', null, '#31506a', 6);
          path('M-79 -116 Q0 -138 79 -116', null, '#31506a', 11);
          ell(0, -134, 24, 24, '#dfe7ea');
          ell(0, -134, 15, 15, '#ffe9a3');
          path('M-50 22 Q0 60 50 22 L44 52 Q0 76 -44 52 Z', '#a8dcd6');
        },
        chest: () => {
          rr(50, 140, 68, 54, 6, '#dbe4e6');
          path('M66 142 V118 M84 142 V112', null, '#3b9c93', 6);
        },
        front: () => {
          const y = 120 + Math.sin(t / 230) * 6;
          arm(1, 186, y, '#dbe4e6', '#a8dcd6');
          path(`M186 ${y - 10} L214 ${y - 92}`, null, '#9fb2bf', 7);
          ring(219, y - 106, 15, 15, '#9fb2bf', 7);
        },
      })
    );
  });
}

/* ----------------------------------------------------------- dragon delivery */
function drawDragon(clip, t) {
  const a = talk(clip, 'A', t);
  const b = talk(clip, 'B', t);
  direct(clip, t, { A: [310, 340, 1.65], B: [935, 310, 1.45] }, () => {
    backdrop('#f6b26b', '#f7dca0');
    ell(560, 210, 74, 74, '#fff2c4');
    path(
      'M-400 480 L60 200 L300 420 L520 250 L820 500 L1700 300 V900 H-400 Z',
      '#d98a5c'
    );
    path('M-400 560 Q200 430 760 560 T1700 520 V1000 H-400 Z', '#8fae5d');
    // castle door and wall
    rr(700, -120, 760, 760, 10, '#8b8799');
    for (let y = -100; y < 620; y += 62)
      for (let x = 0; x < 9; x++)
        rr(
          708 + x * 92 - ((y / 62) % 2 ? 40 : 0),
          y,
          82,
          52,
          6,
          'rgba(255,255,255,0.07)'
        );
    path('M745 640 V180 C745 20 1125 20 1125 180 V640 Z', '#4a3a4c');
    path('M765 640 V186 C765 46 1105 46 1105 186 V640 Z', '#2b2233');
    slab(606, '#a98a5a', '#c2a26e');
    at(935, 330, 1.02, () => {
      const flap = Math.sin(t / 330) * 14;
      for (const s of [-1, 1])
        path(
          `M${s * 90} 110 L${s * 268} ${-40 + flap} L${s * 240} 70 L${s * 262} 150 L${s * 190} 150 L${s * 150} 220 Z`,
          '#3c7d62'
        );
      ell(0, 236, 156, 196, '#4fa37c');
      ell(0, 262, 98, 158, '#f4deb6');
      for (let i = 0; i < 5; i++)
        path(
          `M${-78 + i * 3} ${170 + i * 36} Q0 ${188 + i * 36} ${78 - i * 3} ${170 + i * 36}`,
          null,
          '#dcbf8a',
          6
        );
      c.save();
      c.translate(0, Math.sin(t / 400) * 4);
      for (const s of [-1, 1]) {
        path(
          `M${s * 52} -108 C${s * 64} -170 ${s * 110} -180 ${s * 122} -206 C${s * 130} -150 ${s * 112} -106 ${s * 92} -82 Z`,
          '#f4deb6'
        );
        path(`M${s * 104} -50 L${s * 166} -78 L${s * 150} -20 Z`, '#3c7d62');
      }
      ell(0, -42, 124, 104, '#4fa37c');
      for (let i = -1; i < 2; i++)
        poly(
          [
            [i * 30 - 16, -136],
            [i * 30 + 16, -136],
            [i * 30, -174 + Math.abs(i) * 10],
          ],
          '#ee8b4d'
        );
      eye(-48, -70, 25, -0.8, blinking(t, 1500), '#3a2a12');
      eye(48, -70, 25, -0.8, blinking(t, 1500), '#3a2a12');
      path(
        `M-82 ${-104 - b * 8} L-24 ${-98 - b * 8} M82 ${-104 - b * 8} L24 ${-98 - b * 8}`,
        null,
        '#2f6650',
        13
      );
      ell(0, 18, 104, 62, '#64b88e');
      ell(-34, -10, 12, 9, '#2f6650');
      ell(34, -10, 12, 9, '#2f6650');
      const puff = (t % 1700) / 1700;
      if (!b)
        for (const s of [-1, 1])
          ell(
            s * (40 + puff * 46),
            -20 - puff * 74,
            7 + puff * 17,
            7 + puff * 15,
            `rgba(238,243,244,${0.55 * (1 - puff)})`
          );
      mouth(0, 36, 44, b);
      for (const s of [-1, 1])
        poly(
          [
            [s * 38, 38],
            [s * 22, 38],
            [s * 30, 58],
          ],
          '#fffaf0'
        );
      c.restore();
      path('M-118 190 Q-170 240 -150 292', null, '#4fa37c', 44);
      path('M118 190 Q170 240 150 292', null, '#4fa37c', 44);
    });
    at(310, 384, 1.05, () =>
      person(a, t, {
        skin: '#f0bd98',
        shade: '#dca07c',
        hair: '#b5552a',
        top: '#3f6fa8',
        shirt: '#2f5f8a',
        look: 0.9,
        seed: 500,
        hairBack: () => ell(0, -66, 90, 86, '#b5552a'),
        face: () => {
          path('M-84 -92 C-84 -178 84 -178 84 -92 Q0 -116 -84 -92', '#2f5f8a');
          path('M-84 -94 Q10 -126 118 -88 Q40 -84 -84 -84 Z', '#244b6e');
          label('RUSH', 0, -132, 25, '#f2c14e');
          for (const [x, y] of [
            [-46, -36],
            [-54, -28],
            [46, -36],
            [54, -28],
          ])
            ell(x, y, 3.4, 3.4, '#c98a62');
        },
        front: () => {
          // the parcel: one knight, slightly dented
          at(
            112,
            212,
            1,
            () => {
              rr(-92, -76, 190, 156, 8, '#c99e66');
              rr(-14, -76, 32, 156, 0, '#e6c68f');
              label('FRAGILE', 2, 44, 29, '#8b5933');
              path('M-44 -76 C-46 -152 46 -152 44 -76 Z', '#b9c4ca');
              rr(-34, -116, 68, 15, 6, '#31424f');
              path(
                'M0 -132 C10 -176 44 -168 48 -150 C34 -152 18 -146 0 -132',
                '#d9503f'
              );
              path('M-9 -94 V-82 M9 -94 V-82', null, '#8a99a3', 5);
            },
            Math.sin(t / 140) * 0.02
          );
          ell(22, 246, 26, 25, '#f0bd98');
          ell(206, 246, 26, 25, '#f0bd98');
        },
      })
    );
  });
}

/* --------------------------------------------------------------- fish therapy */
function drawFish(clip, t) {
  const a = talk(clip, 'A', t);
  const b = talk(clip, 'B', t);
  direct(clip, t, { A: [330, 390, 1.65], B: [940, 340, 1.5] }, () => {
    backdrop('#1f6d86', '#0f4560');
    for (let i = 0; i < 5; i++)
      path(
        `M${60 + i * 290} -300 L${190 + i * 290} -300 L${60 + i * 290} 720 L${-170 + i * 290} 720 Z`,
        'rgba(190,240,240,0.055)'
      );
    for (const [x, h, k] of [
      [30, 260, 0],
      [90, 180, 1],
      [620, 210, 2],
      [680, 150, 3],
      [1220, 290, 4],
    ]) {
      const w = Math.sin(t / 600 + k) * 24;
      path(
        `M${x} 640 C${x - 34} ${640 - h * 0.4} ${x + 34 + w} ${640 - h * 0.7} ${x + w} ${640 - h}`,
        null,
        k % 2 ? '#3f9c86' : '#2f8a6c',
        24
      );
    }
    // framed diploma
    rr(560, 96, 176, 128, 6, '#b98548');
    rr(572, 108, 152, 104, 3, '#f6ead2');
    label('PhD', 648, 146, 34, '#31506a');
    rr(600, 174, 96, 7, 3, '#9fb2bf');
    rr(618, 190, 60, 7, 3, '#9fb2bf');
    slab(604, '#d8b27c', '#e9cf9f');
    // couch
    rr(70, 400, 520, 190, 50, '#8a4b68');
    rr(40, 480, 580, 150, 44, '#a85f7e');
    at(330, 372, 1.05, () => {
      c.save();
      c.translate(0, Math.sin(t / 430) * 8);
      const tail = Math.sin(t / 150) * 22;
      path(
        `M-96 40 C-180 ${-60 + tail} -232 ${-40 + tail} -214 ${40 + tail} C-236 ${110 + tail} -180 ${130 + tail} -96 50 Z`,
        '#f6b45a'
      );
      path('M-60 -60 C-40 -150 50 -150 66 -66 Z', '#f6b45a');
      ell(10, 36, 142, 116, '#f08a34');
      ell(30, 78, 96, 62, '#fbd9a0');
      for (const x of [-68, -30])
        path(`M${x} -14 Q${x - 18} 32 ${x} 78`, null, '#d9731f', 8);
      const fin = Math.sin(t / 190) * 0.3;
      at(
        -16,
        92,
        1,
        () => path('M0 0 C-10 54 -70 62 -84 34 C-60 22 -40 4 0 0', '#f6b45a'),
        fin
      );
      eye(28, 0, 32, 0.8, blinking(t, 200));
      eye(106, 0, 27, 0.8, blinking(t, 200));
      path(
        `M0 ${-46 - a * 9} L44 ${-54 - a * 9} M88 ${-52 - a * 9} L128 ${-42 - a * 9}`,
        null,
        '#b5581a',
        9
      );
      mouth(76, 52, 23, a);
      c.restore();
      for (let i = 0; i < 4; i++) {
        const k = (t / 2600 + i / 4) % 1;
        ring(
          150 + Math.sin(k * 9 + i) * 16,
          20 - k * 320,
          5 + i * 2,
          5 + i * 2,
          'rgba(220,250,250,0.6)',
          3
        );
      }
    });
    at(940, 372, 1.05, () => {
      for (let i = 0; i < 6; i++) {
        const s = i < 3 ? -1 : 1;
        const n = i % 3;
        const w = Math.sin(t / 360 + i) * 16;
        path(
          `M${s * (30 + n * 28)} 110 C${s * (60 + n * 60)} ${200 + n * 6} ${s * (70 + n * 70) + w} 270 ${s * (110 + n * 56) + w} ${276 - n * 30}`,
          null,
          n % 2 ? '#7a5aa8' : '#8c6bbd',
          44 - n * 4
        );
      }
      c.save();
      c.translate(0, Math.sin(t / 420) * 4);
      path(
        'M-128 60 C-176 -200 176 -200 128 60 C110 150 -110 150 -128 60',
        '#9a7acb'
      );
      ell(-74, -96, 18, 12, '#b79be0', -0.5);
      ell(-46, -122, 9, 7, '#b79be0', -0.5);
      eye(-42, -14, 27, -0.8, blinking(t, 1100));
      eye(42, -14, 27, -0.8, blinking(t, 1100));
      for (const s of [-1, 1]) ring(s * 42, -14, 38, 36, '#2b2344', 7);
      path(
        'M-4 -16 H4 M-80 -18 L-122 -28 M80 -18 L122 -28',
        null,
        '#2b2344',
        7
      );
      path(
        `M-66 ${-66 - b * 9} L-22 ${-62 - b * 9} M66 ${-66 - b * 9} L22 ${-62 - b * 9}`,
        null,
        '#5d4290',
        10
      );
      mouth(0, 50, 28, b);
      path('M-44 102 L0 118 L-44 138 Z M44 102 L0 118 L44 138 Z', '#d9503f');
      ell(0, 119, 12, 12, '#b53d30');
      c.restore();
      // notes, kept in two arms
      at(
        -120,
        214,
        1,
        () => {
          rr(-52, -64, 104, 128, 6, '#fffaf0');
          for (let i = 0; i < 5; i++)
            rr(-36, -42 + i * 19, 70 - (i % 3) * 14, 6, 3, '#9fb2bf');
        },
        -0.15
      );
      path('M-60 150 Q-84 232 -126 246', null, '#8c6bbd', 30);
      const jot = Math.sin(t / 90) * 7;
      path(`M70 150 Q20 240 ${-66 + jot} 220`, null, '#8c6bbd', 28);
      path(`M${-66 + jot} 220 L${-98 + jot} 196`, null, '#f2c14e', 9);
    });
  });
}

/* ------------------------------------------------------------ not a robot */
function drawRobot(clip, t) {
  const a = talk(clip, 'A', t);
  const b = talk(clip, 'B', t);
  direct(clip, t, { A: [310, 320, 1.7], B: [950, 320, 1.6] }, () => {
    backdrop('#e8d9b8', '#cdbb93');
    rr(480, 50, 330, 250, 8, '#8c9fae');
    rr(492, 62, 306, 226, 4, '#a9d3e6');
    for (const [x, h] of [
      [510, 110],
      [566, 160],
      [630, 90],
      [690, 142],
      [748, 118],
    ])
      rr(x, 288 - h, 48, h, 2, '#7296ab');
    for (let y = 72; y < 288; y += 24)
      rr(492, y, 306, 5, 0, 'rgba(255,255,255,0.5)');
    rr(-10, 140, 120, 90, 6, '#3f9c86');
    label('TEAM', 50, 186, 30, '#f6ead2');
    // plant
    for (let i = -2; i < 3; i++)
      path(
        `M1205 430 Q${1205 + i * 40} 330 ${1205 + i * 62} ${270 + Math.abs(i) * 34}`,
        null,
        '#3f8a5c',
        20
      );
    rr(1160, 420, 90, 110, 12, '#d9734f');
    at(310, 372, 1.06, () =>
      person(a, t, {
        skin: '#e9b690',
        shade: '#d99f78',
        hair: '#6b6470',
        top: '#4a5d86',
        shirt: '#fffaf0',
        look: 0.8,
        seed: 1300,
        brow: -3,
        face: () => {
          path(
            'M-82 -58 C-98 -172 60 -176 82 -98 C88 -86 84 -66 80 -58 C72 -92 52 -112 20 -112 C-30 -112 -66 -100 -82 -58',
            '#6b6470'
          );
          path(
            'M-44 -6 C-54 44 54 44 44 -6 C30 16 -30 16 -44 -6',
            'rgba(107,100,112,0.25)'
          );
        },
        chest: () => TIE('#f2a541'),
        front: () => {
          at(
            70,
            196,
            1,
            () => {
              rr(-62, -78, 124, 150, 5, '#fffaf0');
              label('C.V.', 0, -52, 25, '#31506a');
              for (let i = 0; i < 5; i++)
                rr(-44, -28 + i * 19, 88 - (i % 2) * 26, 6, 3, '#b9c4ca');
            },
            0.06
          );
          ell(8, 232, 26, 24, '#e9b690');
          ell(134, 222, 26, 24, '#e9b690');
        },
      })
    );
    at(950, 372, 1.04, () => {
      rr(-136, 64, 272, 290, 34, '#8fa6b5');
      path('M-60 64 L0 150 L60 64 Z', '#fffaf0');
      TIE('#d9503f');
      rr(50, 150, 62, 44, 6, '#31424f');
      for (let i = 0; i < 3; i++)
        ell(
          65 + i * 16,
          172,
          5,
          5,
          ['#ee6c4d', '#f2c14e', '#7fe0bd'][(i + Math.floor(t / 300)) % 3]
        );
      rr(-26, 24, 52, 50, 6, '#6d8494');
      for (let i = 0; i < 3; i++) rr(-30, 30 + i * 13, 60, 5, 2, '#566b79');
      const jerk = Math.round(Math.sin(t / 500) * 2) * 0.022;
      c.save();
      c.rotate(jerk);
      path('M0 -152 V-196', null, '#6d8494', 9);
      ell(0, -206, 15, 15, Math.sin(t / 200) > 0 ? '#ee6c4d' : '#8e4a3e');
      rr(-148, -86, 30, 62, 8, '#6d8494');
      rr(118, -86, 30, 62, 8, '#6d8494');
      rr(-124, -152, 248, 184, 30, '#b4c7d3');
      rr(-102, -130, 204, 104, 22, '#22384a');
      // a wig and a moustache: a perfect disguise
      path(
        'M-130 -124 C-138 -222 40 -232 128 -150 L132 -112 C90 -146 30 -138 -20 -152 C-60 -140 -100 -140 -130 -124',
        '#7b4a2a'
      );
      const shut = blinking(t, 600);
      for (const s of [-1, 1]) {
        rr(s * 46 - 21, shut ? -82 : -102, 42, shut ? 7 : 46, 9, '#7fe0bd');
        if (!shut) rr(s * 46 - 20, -88, 14, 20, 4, '#22384a');
      }
      path(
        'M0 -24 C-20 -34 -54 -24 -62 -2 C-36 -2 -12 -6 0 -14 C12 -6 36 -2 62 -2 C54 -24 20 -34 0 -24',
        '#7b4a2a'
      );
      rr(-50, 2, 100, 22, 8, '#31424f');
      for (let i = 0; i < 8; i++) {
        const h = b ? 4 + b * 15 * Math.abs(Math.sin(t / 60 + i * 1.7)) : 3;
        rr(-43 + i * 11.4, 13 - h / 2, 7, h, 2, '#7fe0bd');
      }
      c.restore();
    });
    slab(604, '#8b5933', '#a9713f');
    rr(560, 548, 110, 44, 8, '#31424f');
    ell(770, 578, 32, 9, '#6f4528');
    rr(744, 522, 52, 58, 8, '#fffaf0');
    ring(800, 548, 14, 16, '#fffaf0', 8);
    label('OIL', 770, 552, 20, '#31424f');
  });
}

/* ---------------------------------------------------------------- fridge */
function drawFridge(clip, t) {
  const a = talk(clip, 'A', t);
  const b = talk(clip, 'B', t);
  direct(clip, t, { A: [330, 400, 1.7], B: [935, 320, 1.5] }, () => {
    backdrop('#dff1f5', '#a9d3e0');
    rr(-400, -300, 480, 1400, 0, '#c4e2ea');
    rr(1200, -300, 480, 1400, 0, '#c4e2ea');
    glow(640, 40, 560, '255,248,214', 0.8);
    rr(560, -20, 160, 40, 14, '#fff6d0');
    const shelf = (y) => {
      rr(80, y, 1120, 12, 4, '#8fc0cf');
      rr(80, y + 12, 1120, 6, 3, 'rgba(255,255,255,0.7)');
    };
    shelf(188);
    // milk, jam, leftovers and something blue
    rr(470, 78, 76, 110, 6, '#fffaf0');
    poly(
      [
        [470, 80],
        [546, 80],
        [530, 46],
        [486, 46],
      ],
      '#6fa8d6'
    );
    label('MILK', 508, 132, 24, '#2f5f8a');
    rr(580, 116, 62, 72, 12, '#d9503f');
    rr(576, 102, 70, 18, 5, '#f6ead2');
    rr(674, 138, 120, 50, 10, '#f2c14e');
    rr(668, 128, 132, 16, 6, '#3f9c86');
    ell(120, 150, 34, 38, '#7fbf5f');
    ell(1130, 156, 40, 32, '#ee8b4d');
    slab(620, '#8fc0cf', '#eef8fa');
    for (const [x, s] of [
      [560, 1],
      [640, 0.7],
      [1150, 0.9],
    ])
      at(
        x,
        620,
        s,
        () => {
          rr(-34, -58, 68, 62, 10, 'rgba(255,255,255,0.75)');
          path('M-20 -44 L-6 -30', null, '#fff', 6);
        },
        0.06
      );
    at(935, 380, 1.06, () =>
      beast(b, t, {
        fur: '#f7f5ec',
        dark: '#b7bfc9',
        belly: '#e7e6dc',
        seed: 1000,
        front: () => {
          path('M-112 150 Q-176 220 -128 268', null, '#eeecdf', 58);
          path('M112 150 Q180 190 160 110', null, '#eeecdf', 58);
          // caught with a chicken leg
          at(
            162,
            84,
            1,
            () => {
              ell(0, -40, 36, 46, '#c9793a', 0.3);
              path('M-10 2 L-20 42', null, '#fffaf0', 15);
              ell(-26, 48, 11, 9, '#fffaf0');
            },
            0.25
          );
          path('M-60 66 Q0 104 60 66', null, '#d9503f', 24);
          rr(26, 74, 32, 92, 8, '#d9503f');
        },
      })
    );
    at(330, 440, 1.1, () => {
      const wave = Math.sin(t / 180) * 0.25;
      ell(-44, 176, 46, 18, '#f2a541');
      ell(44, 176, 46, 18, '#f2a541');
      ell(0, 40, 122, 150, '#26384a');
      ell(0, 64, 86, 122, '#fffaf0');
      at(-106, -4, 1, () => ell(-16, 54, 24, 74, '#1c2c3b', 0.3));
      at(104, -4, 1, () => ell(34, 24, 24, 78, '#1c2c3b', -1 - wave));
      // small fan
      at(
        190,
        -14 - wave * 30,
        1,
        () => {
          rr(-5, 10, 10, 60, 4, '#8d6a3c');
          ell(0, -12, 44, 40, '#f2c14e');
          label('ICE', 0, -11, 24, '#d9503f');
        },
        0.2
      );
      c.save();
      c.translate(0, Math.sin(t / 380) * 3);
      ell(0, -94, 98, 90, '#26384a');
      ell(-34, -82, 46, 52, '#fffaf0');
      ell(34, -82, 46, 52, '#fffaf0');
      ell(0, -56, 62, 40, '#fffaf0');
      eye(-31, -92, 19, 0.7, blinking(t, 300));
      eye(31, -92, 19, 0.7, blinking(t, 300));
      path(
        `M-52 ${-126 - a * 8} L-16 ${-130 - a * 6} M52 ${-126 - a * 8} L16 ${-130 - a * 6}`,
        null,
        '#26384a',
        8
      );
      const h = a * 26;
      if (h > 2) path(`M-30 -58 L30 -58 L0 ${-40 + h} Z`, '#a8452a');
      path(
        `M-34 ${-60 + h * 0.5} Q0 ${-30 + h * 1.4} 34 ${-60 + h * 0.5} L0 ${-44 + h} Z`,
        '#dd8b2c'
      );
      path('M-36 -60 Q0 -84 36 -60 Q0 -42 -36 -60', '#f2a541');
      const drip = (t % 1400) / 1400;
      path(`M84 ${-130 + drip * 60} q10 16 0 22 q-10 -6 0 -22`, '#6fc4e0');
      c.restore();
    });
  });
}

/* ------------------------------------------------------------- pigeon lift */
function drawLift(clip, t) {
  const a = talk(clip, 'A', t);
  const b = talk(clip, 'B', t);
  direct(clip, t, { A: [310, 320, 1.7], B: [940, 400, 1.75] }, () => {
    backdrop('#a7a3b5', '#7d788f');
    for (const x of [-60, 440, 830, 1330]) {
      rr(x - 10, -300, 20, 1200, 0, '#6a657d');
      rr(x + 10, -300, 5, 1200, 0, 'rgba(255,255,255,0.25)');
    }
    rr(-400, 400, 2100, 20, 8, '#d8b27c');
    rr(-400, 420, 2100, 7, 3, '#8d6a3c');
    rr(536, 40, 208, 92, 12, '#1f1b2e');
    const floor = Math.min(38, 12 + Math.floor(t / 620));
    label(String(floor), 672, 88, 58, '#ee6c4d');
    const bounce = Math.sin(t / 200) * 5;
    poly(
      [
        [570, 100 - bounce],
        [614, 100 - bounce],
        [592, 64 - bounce],
      ],
      '#f2a541'
    );
    rr(566, 180, 148, 190, 12, '#dfe7ea');
    for (let i = 0; i < 9; i++)
      ell(
        600 + (i % 3) * 40,
        214 + Math.floor(i / 3) * 44,
        14,
        14,
        i === 2 ? '#f2c14e' : '#9fb2bf'
      );
    slab(630, '#4a3a4c', '#5d4a5f');
    at(310, 372, 1.06, () =>
      person(a, t, {
        skin: '#f0bd98',
        shade: '#dca07c',
        hair: '#3a2430',
        top: '#2f5f8a',
        shirt: '#fffaf0',
        look: 0.9,
        seed: 700,
        hairBack: () =>
          path(
            'M-92 -70 C-96 -180 96 -180 92 -70 L104 30 Q60 50 50 0 L-50 0 Q-60 50 -104 30 Z',
            '#3a2430'
          ),
        face: () =>
          path(
            'M-80 -60 C-80 -150 30 -160 80 -66 C50 -84 8 -100 -12 -124 C-26 -92 -54 -80 -80 -60',
            '#3a2430'
          ),
        chest: () => {
          path(
            'M-46 42 L-10 156 L-80 124 Z M46 42 L10 156 L80 124 Z',
            '#244b6e'
          );
          ell(60, 118, 9, 9, '#f2c14e');
        },
        front: () => {
          arm(1, 120, 214, '#2b567d', '#f0bd98');
          rr(92, 148, 58, 76, 8, '#fffaf0');
          rr(86, 138, 70, 18, 6, '#8b5933');
          rr(92, 176, 58, 24, 0, '#c99e66');
          ell(94, 208, 20, 22, '#f0bd98');
        },
      })
    );
    at(940, 430, 1.16, () => {
      path('M-14 190 V232 M30 190 V232', null, '#ee8b4d', 13);
      path('M-40 236 H8 M6 236 H58', null, '#ee8b4d', 11);
      path('M70 40 C190 60 214 130 226 196 L120 190 Z', '#5f6e83');
      ell(0, 76, 116, 124, '#8694a8');
      ell(-14, 104, 78, 92, '#b9c4d2');
      at(66, 70, 1, () => {
        ell(0, 30, 52, 88, '#6d7c92', -0.35);
        path('M-20 66 Q12 92 42 62 M-10 92 Q12 110 36 88', null, '#4f5d72', 8);
      });
      c.save();
      const bob = Math.sin(t / 260) * 7;
      c.translate(bob, Math.abs(bob) * 0.4);
      path('M-62 -10 C-64 30 60 30 58 -10 L60 20 Q0 60 -66 22 Z', '#5aa68c');
      ell(0, -62, 80, 78, '#8694a8');
      path('M-76 -22 Q0 24 76 -22 L68 14 Q0 48 -70 14 Z', '#7a62a8');
      eye(-34, -74, 24, -0.8, blinking(t, 1600), '#3a1c12');
      eye(32, -74, 24, -0.8, blinking(t, 1600), '#3a1c12');
      for (const s of [-1, 1]) ring(s * 33, -74, 27, 28, '#ee8b4d', 5);
      const h = b * 30;
      path(`M-30 -42 L22 -42 L-10 ${-18 + h} Z`, '#a8742a');
      path('M-36 -44 Q-4 -72 28 -44 L-10 -14 Z', '#f2c14e');
      ell(-4, -52, 15, 8, '#fffaf0');
      // commuter's hat
      ell(0, -128, 92, 15, '#31424f');
      path('M-56 -130 C-56 -206 56 -206 56 -130 Z', '#3d5260');
      rr(-57, -148, 114, 18, 3, '#d9503f');
      c.restore();
      at(-136, 178, 1, () => {
        rr(-58, -34, 116, 84, 9, '#8b5933');
        rr(-58, -4, 116, 9, 0, '#6f4528');
        rr(-9, -10, 18, 22, 4, '#f2c14e');
        path('M-22 -34 V-52 H22 V-34', null, '#6f4528', 9);
      });
      path('M-92 74 Q-144 90 -136 124', null, '#6d7c92', 30);
    });
  });
}

/* ---------------------------------------------------------------- campfire */
function drawCampfire(clip, t) {
  const a = talk(clip, 'A', t);
  const b = talk(clip, 'B', t);
  direct(clip, t, { A: [310, 330, 1.65], B: [950, 320, 1.5] }, () => {
    backdrop('#141d3a', '#2f3f63');
    starfield(t, 80, 330);
    ell(1120, 70, 52, 52, '#fbeec2');
    ell(1142, 56, 46, 46, '#17213f');
    for (let i = 0; i < 15; i++) {
      const x = -330 + i * 142;
      const h = 250 + ((i * 67) % 130);
      for (let k = 0; k < 3; k++)
        poly(
          [
            [x - 92 + k * 16, 560 - k * h * 0.27],
            [x + 92 - k * 16, 560 - k * h * 0.27],
            [x, 560 - h * 0.5 - k * h * 0.27],
          ],
          i % 2 ? '#1b3540' : '#21424a'
        );
    }
    slab(548, '#2c3b33', '#374a3d');
    // tent
    poly(
      [
        [-120, 560],
        [200, 560],
        [40, 280],
      ],
      '#c4622f'
    );
    poly(
      [
        [-10, 560],
        [92, 560],
        [40, 300],
      ],
      '#5c2a1c'
    );
    glow(640, 560, 560, '255,160,70', 0.42 + Math.sin(t / 90) * 0.04);
    at(310, 384, 1.05, () =>
      person(a, t, {
        skin: '#dca07c',
        shade: '#c48760',
        hair: '#4a2c1c',
        top: '#3f7d5c',
        shirt: '#f2c14e',
        look: 0.8,
        seed: 200,
        face: () => {
          path('M-84 -88 C-84 -184 84 -184 84 -88 Q0 -108 -84 -88', '#d9503f');
          rr(-90, -104, 180, 28, 13, '#f6ead2');
          ell(0, -168, 20, 19, '#f6ead2');
        },
        chest: () =>
          path('M-60 60 L-40 330 M60 60 L40 330', null, '#2f6048', 17),
        front: () => {
          // torch under the chin, as tradition demands
          const y = 128 - a * 8;
          arm(-1, -60, y + 70, '#366b4f', '#dca07c');
          at(
            -46,
            y,
            1,
            () => {
              poly(
                [
                  [-30, -34],
                  [30, -34],
                  [68, -210],
                  [-54, -210],
                ],
                'rgba(255,240,170,0.16)'
              );
              rr(-15, -12, 30, 96, 8, '#31424f');
              rr(-23, -34, 46, 28, 6, '#f2a541');
            },
            0.16
          );
          ell(-58, y + 62, 27, 23, '#dca07c');
          path(`M130 150 Q190 220 214 190`, null, '#366b4f', 48);
          ell(216, 184, 26, 24, '#dca07c');
          path('M216 184 L318 112', null, '#8d6a3c', 8);
          rr(302, 82, 40, 36, 12, '#fffaf0');
        },
      })
    );
    at(950, 384, 1.06, () =>
      beast(b, t, {
        fur: '#8a5a3a',
        dark: '#5b3822',
        belly: '#c99a6b',
        seed: 1400,
        face: () => {
          ell(-44, 50, 11, 8, '#fffaf0');
          ell(50, 46, 9, 7, '#fffaf0');
          ell(28, 62, 7, 5, '#fffaf0');
        },
        front: () => {
          path('M-118 150 Q-176 210 -120 250', null, '#7c4f31', 58);
          path('M118 150 Q176 210 120 250', null, '#7c4f31', 58);
          at(
            0,
            226,
            1,
            () => {
              rr(-72, -54, 144, 116, 16, '#7fb7d6');
              label('MALLOWS', 0, -12, 25, '#fffaf0');
              ell(0, 28, 20, 16, '#fffaf0');
              path(
                'M-72 -46 L-50 -62 L-30 -46 L-8 -62 L14 -46 L36 -62 L72 -46',
                null,
                '#a9d3e6',
                9
              );
            },
            0.05
          );
          ell(-76, 238, 29, 27, '#8a5a3a');
          ell(76, 238, 29, 27, '#8a5a3a');
        },
      })
    );
    // fire
    path('M566 656 L714 606 M566 606 L714 656', null, '#6f4528', 26);
    for (const [w, h, col, k] of [
      [64, 160, '#ee6c4d', 0],
      [44, 116, '#f2a541', 1],
      [24, 72, '#ffe9a3', 2],
    ]) {
      const s = Math.sin(t / 95 + k * 2) * 10;
      path(
        `M${640 - w} 610 C${640 - w} ${590 - h * 0.4} ${630 + s} ${610 - h * 0.6} ${640 + s * 1.6} ${610 - h} C${660 - s} ${610 - h * 0.5} ${640 + w} ${590 - h * 0.35} ${640 + w} 610 Q640 642 ${640 - w} 610`,
        col
      );
    }
    for (let i = 0; i < 7; i++) {
      const k = (t / 1900 + i / 7) % 1;
      ell(
        640 + Math.sin(i * 5 + k * 6) * 52,
        520 - k * 330,
        4 * (1 - k),
        4 * (1 - k),
        '#ffcf7a'
      );
    }
  });
}

/* ------------------------------------------------------------- grandma's pc */
function drawGrandma(clip, t) {
  const a = talk(clip, 'A', t);
  const b = talk(clip, 'B', t);
  direct(clip, t, { A: [300, 320, 1.7], B: [960, 330, 1.7] }, () => {
    backdrop('#e9b9a6', '#d99a86');
    for (let x = -380; x < W + 400; x += 76) {
      c.fillStyle = 'rgba(255,255,255,0.13)';
      c.fillRect(x, -300, 30, 900);
    }
    rr(70, 40, 120, 100, 50, '#b98548');
    ell(130, 90, 46, 38, '#f6ead2');
    ell(130, 86, 15, 17, '#6a8fa3');
    rr(1080, 30, 130, 110, 8, '#b98548');
    rr(1092, 42, 106, 86, 3, '#a9d3e6');
    ell(1145, 92, 24, 24, '#f09a3e');
    poly(
      [
        [1125, 78],
        [1122, 56],
        [1140, 70],
      ],
      '#f09a3e'
    );
    poly(
      [
        [1165, 78],
        [1168, 56],
        [1150, 70],
      ],
      '#f09a3e'
    );
    // lamp
    glow(640, 130, 320, '255,236,180', 0.5);
    path('M640 -300 V60', null, '#8d6a3c', 7);
    path('M560 126 C570 40 710 40 720 126 Z', '#3f9c86');
    at(300, 376, 1.06, () =>
      person(a, t, {
        skin: '#a8683f',
        shade: '#8b5230',
        hair: '#1f1715',
        top: '#f2a541',
        shirt: '#d98a2b',
        look: 0.8,
        seed: 100,
        brow: -4,
        hairBack: () => {
          for (let i = 0; i < 9; i++)
            ell(
              -84 + i * 21,
              -126 - Math.sin((i / 8) * Math.PI) * 40,
              30,
              30,
              '#1f1715'
            );
        },
        face: () => {
          for (let i = 0; i < 7; i++)
            ell(
              -66 + i * 22,
              -122 - Math.sin((i / 6) * Math.PI) * 12,
              21,
              19,
              '#1f1715'
            );
        },
        chest: () => {
          path('M-58 46 Q0 136 58 46', null, '#d98a2b', 22);
          path('M-20 96 V168 M20 96 V160', null, '#fffaf0', 6);
        },
        front: () => arm(1, 196, 176 - a * 14, '#dd9233', '#a8683f'),
      })
    );
    at(960, 384, 1.04, () =>
      person(b, t, {
        skin: '#f3c9a8',
        shade: '#e0ac88',
        hair: '#dcdde4',
        top: '#8c6bbd',
        shirt: '#fffaf0',
        look: -0.8,
        seed: 1900,
        brow: -2,
        hairBack: () => {
          ell(0, -176, 50, 42, '#dcdde4');
          ell(0, -78, 98, 98, '#dcdde4');
          path('M-34 -206 L38 -150', null, '#d9503f', 8);
        },
        face: () => {
          path(
            'M-82 -62 C-88 -156 88 -156 82 -62 C66 -108 30 -116 0 -116 C-30 -116 -66 -108 -82 -62',
            '#dcdde4'
          );
          for (const s of [-1, 1]) {
            ring(s * 30, -66, 28, 26, '#d9503f', 6);
            ell(s * 50, -24, 16, 10, '#f0a58e');
          }
          path('M-3 -66 H3', null, '#d9503f', 6);
        },
        chest: () => {
          for (let i = -3; i < 4; i++)
            ell(i * 17, 68 - Math.abs(i) * 7, 9, 9, '#fffaf0');
          path('M0 120 V330', null, '#7658a6', 6);
          for (let i = 0; i < 3; i++) ell(0, 140 + i * 50, 8, 8, '#f2c14e');
        },
      })
    );
    slab(590, '#8b5933', '#a9713f');
    // the crime scene, seen from behind
    rr(500, 380, 280, 196, 20, '#e6dcc8');
    rr(516, 396, 248, 150, 12, '#cbbfa6');
    for (let i = 0; i < 6; i++) rr(560, 418 + i * 17, 160, 7, 3, '#a99c80');
    rr(590, 570, 100, 26, 4, '#cbbfa6');
    rr(548, 592, 184, 18, 8, '#e6dcc8');
    at(
      700,
      440,
      1,
      () => {
        rr(-46, -46, 92, 84, 2, '#ffe98a');
        label('PASS:', 0, -22, 20, '#31424f');
        label('1234', 0, 8, 30, '#d9503f');
      },
      0.08
    );
    at(835, 592, 1, () => {
      rr(-26, -48, 52, 56, 8, '#fffaf0');
      ring(30, -22, 13, 15, '#fffaf0', 7);
      ell(0, -20, 11, 10, '#d9503f');
      const s = Math.sin(t / 300) * 6;
      path(
        `M-8 -60 q${s} -16 0 -32 M10 -60 q${-s} -16 0 -32`,
        null,
        'rgba(255,255,255,0.6)',
        5
      );
    });
  });
}

/* ------------------------------------------------------------- pod bay door */
function drawAirlock(clip, t) {
  const a = talk(clip, 'A', t);
  const b = talk(clip, 'B', t);
  direct(clip, t, { A: [320, 320, 1.68], B: [945, 300, 1.55] }, () => {
    backdrop('#2c3a52', '#1b2538');
    for (let x = -380; x < W + 400; x += 210) {
      rr(x, -300, 196, 560, 18, '#34455f');
      rr(x, 280, 196, 330, 18, '#34455f');
      for (const [dx, dy] of [
        [16, 300],
        [180, 300],
        [16, 240],
        [180, 240],
      ])
        ell(x + dx, dy, 5, 5, '#1f2b40');
    }
    // porthole
    ell(590, 170, 118, 118, '#8fa6b5');
    ell(590, 170, 96, 96, '#0c1226');
    c.save();
    c.beginPath();
    c.arc(590, 170, 96, 0, TAU);
    c.clip();
    for (let i = 0; i < 24; i++)
      ell(
        500 + ((i * 47 + t / 70) % 190),
        80 + ((i * 71) % 180),
        2,
        2,
        '#fff6dc'
      );
    ell(632, 222, 58, 58, '#5cc2a0');
    ell(616, 208, 22, 12, '#7fe0bd');
    c.restore();
    slab(624, '#26334a', '#f2c14e');
    for (let x = -400; x < 1700; x += 60)
      poly(
        [
          [x, 610],
          [x + 30, 610],
          [x + 14, 630],
          [x - 16, 630],
        ],
        '#1b2538'
      );
    // the computer
    at(945, 330, 1, () => {
      const mood = b > 0;
      glow(0, -20, 380, mood ? '238,108,77' : '127,224,189', 0.26);
      rr(-210, -230, 420, 440, 40, '#8fa6b5');
      rr(-184, -204, 368, 330, 26, '#101a2c');
      for (let y = -196; y < 120; y += 12)
        rr(-184, y, 368, 3, 0, 'rgba(255,255,255,0.03)');
      const col = '#7fe0bd';
      const shut = blinking(t, 700);
      for (const s of [-1, 1]) {
        rr(s * 76 - 38, shut ? -72 : -106, 76, shut ? 9 : 78, 20, col);
        if (!shut) rr(s * 76 - 38, -106, 76, 26 - b * 8, 0, '#101a2c'); // bored lids
        if (!shut) ell(s * 76 - 14, -58, 13, 15, '#101a2c');
      }
      c.strokeStyle = col;
      c.lineWidth = 11;
      c.lineCap = 'round';
      c.beginPath();
      for (let i = 0; i <= 24; i++) {
        const x = -96 + i * 8;
        const env = Math.sin((i / 24) * Math.PI);
        const y = 40 + Math.sin(i * 0.9 + t / 55) * 42 * b * env;
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke();
      rr(-184, 144, 368, 44, 12, '#6d8494');
      for (let i = 0; i < 6; i++)
        ell(
          -150 + i * 42,
          166,
          12,
          12,
          (i + Math.floor(t / 400)) % 3
            ? '#3d5260'
            : ['#ee6c4d', '#f2c14e', '#7fe0bd'][i % 3]
        );
      rr(110, 152, 58, 28, 6, '#1f2b40');
      rr(-90, 210, 180, 200, 10, '#6d8494');
    });
    at(320, 376, 1.06, () =>
      person(a, t, {
        skin: '#c98352',
        shade: '#a8683f',
        hair: '#2a1c1a',
        top: '#ee8b4d',
        shirt: '#31424f',
        look: 0.9,
        seed: 1000,
        brow: 5,
        behind: () => ell(0, 30, 112, 46, '#dfe7ea'),
        face: () => {
          path(
            'M-80 -66 C-92 -166 92 -166 80 -66 C74 -98 58 -116 40 -118 L-40 -118 C-58 -116 -74 -98 -80 -66',
            '#2a1c1a'
          );
          path(
            'M-56 -16 C-50 46 50 46 56 -16 C40 6 30 -24 0 -24 C-30 -24 -40 6 -56 -16',
            '#2a1c1a'
          );
          mouth(0, -4, 20, a);
        },
        chest: () => {
          ring(0, 44, 92, 24, '#b9c4ca', 15);
          rr(2, 130, 78, 46, 7, '#fffaf0');
          label('CAPT.', 41, 154, 23, '#31424f');
          ell(-70, 150, 24, 24, '#2f5f8a');
          path('M-84 160 L-70 132 L-56 160 Z', '#f2c14e');
        },
        front: () => {
          const k = a * 16;
          arm(1, 188, 130 - k, '#dd7d40', '#dfe7ea');
          rr(172, 76 - k, 15, 44, 7, '#dfe7ea');
        },
      })
    );
  });
}

/* -------------------------------------------------------------- pirate map */
function drawPirate(clip, t) {
  const a = talk(clip, 'A', t);
  const b = talk(clip, 'B', t);
  direct(clip, t, { A: [320, 310, 1.6], B: [950, 320, 1.7] }, () => {
    backdrop('#7cc6e6', '#d6f0ea');
    ell(180, 80, 60, 60, '#fff2c4');
    for (const [x, y, s] of [
      [460, 90, 1],
      [1080, 60, 1.2],
      [760, 170, 0.7],
    ])
      at(x + t / 260, y, s, () => {
        ell(0, 0, 70, 24, '#fffaf0');
        ell(-22, -18, 34, 28, '#fffaf0');
        ell(22, -14, 30, 24, '#fffaf0');
      });
    rr(-400, 372, 2100, 260, 0, '#2f8ba8');
    for (let i = 0; i < 26; i++)
      path(
        `M${-360 + i * 74} ${404 + (i % 4) * 30} q18 ${10 + Math.sin(t / 300 + i) * 5} 36 0`,
        null,
        'rgba(255,255,255,0.45)',
        5
      );
    path('M-400 600 Q300 500 760 560 T1700 520 V1100 H-400 Z', '#f0d59a');
    path('M-400 660 Q400 600 900 640 T1700 620 V1100 H-400 Z', '#e2c17e');
    // palm
    path('M1188 620 C1160 470 1200 330 1236 240', null, '#9a6b3f', 30);
    for (let i = 0; i < 6; i++) {
      const q = -2.9 + i * 0.52 + Math.sin(t / 700) * 0.03;
      path(
        `M1236 240 Q${1236 + Math.cos(q) * 90} ${200 + Math.sin(q) * 90} ${1236 + Math.cos(q) * 176} ${270 + Math.sin(q) * 130}`,
        null,
        i % 2 ? '#3f9c5f' : '#2f8a52',
        26
      );
    }
    ell(1226, 258, 16, 16, '#7b4a2a');
    // skull rock: you can't miss it, he did
    at(640, 560, 1, () => {
      ell(0, 0, 96, 82, '#b7b3a8');
      rr(-50, 44, 100, 54, 16, '#b7b3a8');
      ell(-34, 2, 24, 27, '#4d4a52');
      ell(34, 2, 24, 27, '#4d4a52');
      poly(
        [
          [-12, 46],
          [12, 46],
          [0, 24],
        ],
        '#4d4a52'
      );
      path('M-22 76 V98 M0 76 V98 M22 76 V98', null, '#8d897f', 6);
    });
    at(320, 380, 1.06, () =>
      person(a, t, {
        skin: '#dca07c',
        shade: '#c48760',
        hair: '#3a2018',
        top: '#a8293e',
        shirt: '#f6ead2',
        look: 0.8,
        seed: 800,
        brow: 6,
        hairBack: () => ell(0, -44, 98, 104, '#3a2018'),
        face: () => {
          path(
            'M-78 -42 C-84 64 -26 108 0 112 C26 108 84 64 78 -42 C60 -4 30 -28 0 -28 C-30 -28 -60 -4 -78 -42',
            '#3a2018'
          );
          mouth(0, -4, 22, a);
          path('M-82 -108 L62 -46', null, '#1f1b2e', 8);
          ell(29, -66, 25, 22, '#1f1b2e');
          path(
            'M-156 -104 C-120 -230 120 -230 156 -104 C90 -140 -90 -140 -156 -104',
            '#1f1b2e'
          );
          path('M-156 -104 C-90 -140 90 -140 156 -104', null, '#f2c14e', 8);
          ell(0, -164, 19, 18, '#fffaf0');
          rr(-10, -152, 20, 15, 4, '#fffaf0');
          ell(-7, -165, 5, 6, '#1f1b2e');
          ell(7, -165, 5, 6, '#1f1b2e');
          ell(-80, -30, 8, 9, '#f2c14e');
        },
        chest: () => path('M-110 92 L96 330', null, '#6f4528', 24),
        front: () => {
          at(
            70,
            210,
            1,
            () => {
              path(
                'M-112 -70 Q-56 -88 0 -70 T112 -70 L106 72 Q56 56 0 72 T-106 72 Z',
                '#efd4a5'
              );
              c.setLineDash([13, 12]);
              path('M-76 40 Q-60 -30 -8 0 T62 -30', null, '#8b5933', 7);
              c.setLineDash([]);
              path('M52 -46 L78 -18 M78 -46 L52 -18', null, '#d9503f', 9);
              ell(-112, 10, 24, 25, '#dca07c');
              ell(110, 10, 24, 25, '#dca07c');
            },
            -0.05 + Math.sin(t / 300) * 0.02
          );
        },
      })
    );
    at(950, 392, 1.12, () => {
      // perch
      path('M0 180 V420', null, '#8b5933', 26);
      path('M-130 186 H130', null, '#a9713f', 24);
      path(
        'M-20 120 C-30 240 -60 290 -84 330 L-30 320 L10 340 L24 130 Z',
        '#2f6fb0'
      );
      ell(0, 60, 102, 130, '#d9402f');
      ell(0, 86, 62, 90, '#f2a541');
      const flap = b * 0.25 + Math.sin(t / 500) * 0.04;
      for (const s of [-1, 1])
        at(
          s * 88,
          0,
          1,
          () => {
            ell(s * 10, 62, 36, 92, '#2f6fb0');
            ell(s * 10, 30, 36, 58, '#f2c14e');
            ell(s * 8, 6, 36, 44, '#d9402f');
          },
          s * -flap
        );
      path(
        'M-30 170 v22 M-14 170 v22 M20 170 v22 M36 170 v22',
        null,
        '#31424f',
        11
      );
      c.save();
      c.translate(0, Math.sin(t / 330) * 4);
      c.rotate(Math.sin(t / 800) * 0.07);
      for (const q of [-0.5, 0, 0.5])
        at(0, -132, 1, () => ell(0, -34, 13, 40, '#f2c14e'), q);
      ell(0, -62, 94, 88, '#d9402f');
      ell(-44, -58, 38, 42, '#fffaf0');
      ell(44, -58, 38, 42, '#fffaf0');
      eye(-42, -64, 21, -0.7, blinking(t, 1300));
      eye(42, -64, 21, -0.7, blinking(t, 1300));
      path(
        `M-70 ${-106 - b * 7} L-20 ${-100 - b * 7} M70 ${-106 - b * 7} L20 ${-100 - b * 7}`,
        null,
        '#8e241a',
        9
      );
      const h = b * 34;
      path(`M-26 -18 L26 -18 L0 ${14 + h} Z`, '#1f1b2e');
      path(
        'M-34 -46 Q0 -74 34 -46 C34 -12 14 4 0 18 C-14 4 -34 -12 -34 -46',
        '#31424f'
      );
      path('M-14 -48 Q0 -58 14 -48', null, '#5d7382', 6);
      c.restore();
    });
  });
}

/* ------------------------------------------------------------- snail stop */
function drawSnail(clip, t) {
  const a = talk(clip, 'A', t);
  const b = talk(clip, 'B', t);
  direct(clip, t, { A: [310, 320, 1.68], B: [930, 410, 1.5] }, () => {
    backdrop('#8fd0e6', '#dff1d8');
    path(
      'M-400 420 Q0 300 420 400 T1100 370 T1700 400 V900 H-400 Z',
      '#8fc27a'
    );
    path('M-400 480 Q200 400 700 470 T1700 440 V900 H-400 Z', '#6fae62');
    for (const [x, y, s] of [
      [60, 380, 1],
      [560, 400, 0.8],
      [1200, 372, 1.1],
    ])
      at(x, y, s, () => {
        rr(-9, 0, 18, 70, 4, '#8b5933');
        ell(0, -30, 52, 58, '#3f8a5c');
        ell(-20, -46, 20, 20, '#57a272');
      });
    slab(560, '#4d5563', '#dfe7ea');
    for (let x = -380; x < 1700; x += 190) rr(x, 664, 110, 16, 3, '#f6ead2');
    // speed limit, in feet per hour
    rr(634, 250, 13, 330, 4, '#b9c4ca');
    rr(586, 160, 110, 136, 10, '#fffaf0');
    path('M600 174 H682 V282 H600 Z', null, '#31424f', 5);
    label('LIMIT', 641, 196, 23, '#31424f');
    label('2', 641, 246, 62, '#31424f');
    at(310, 376, 1.06, () =>
      person(a, t, {
        skin: '#e9b690',
        shade: '#d99f78',
        hair: '#5b3822',
        top: '#31506a',
        shirt: '#244055',
        look: 0.8,
        seed: 1200,
        brow: 5,
        face: () => {
          path(
            'M-86 -100 C-116 -172 -60 -196 0 -196 C60 -196 116 -172 86 -100 Q0 -124 -86 -100',
            '#244055'
          );
          path('M-88 -100 Q0 -128 88 -100 Q0 -76 -88 -100', '#16283a');
          path('M0 -176 L17 -164 L12 -140 L-12 -140 L-17 -164 Z', '#f2c14e');
          for (const s of [-1, 1]) rr(s * 30 - 26, -84, 52, 34, 14, '#1b2733');
          path('M-6 -74 H6', null, '#1b2733', 7);
          path(
            'M-46 -76 L-26 -60 M14 -76 L34 -60',
            null,
            'rgba(255,255,255,0.5)',
            5
          );
          path(
            'M0 -30 C-14 -38 -38 -30 -44 -18 C-24 -16 -8 -18 0 -22 C8 -18 24 -16 44 -18 C38 -30 14 -38 0 -30',
            '#5b3822'
          );
        },
        chest: () => {
          path('M70 104 L92 112 L88 142 L70 156 L52 142 L48 112 Z', '#f2c14e');
          TIE('#16283a');
        },
        front: () => {
          const j = Math.sin(t / 80) * 5;
          at(
            40,
            214,
            1,
            () => {
              rr(-50, -62, 100, 128, 6, '#fffaf0');
              rr(-50, -62, 100, 27, 5, '#d9503f');
              label('TICKET', 0, -48, 19, '#fff');
              for (let i = 0; i < 4; i++)
                rr(-36, -20 + i * 20, 72 - (i % 2) * 20, 6, 3, '#9fb2bf');
            },
            0.06
          );
          ell(-10, 240, 25, 24, '#e9b690');
          arm(1, 108 + j, 196, '#2b475e', '#e9b690');
          path(`M${100 + j} 190 L${66 + j} 206`, null, '#31424f', 9);
        },
      })
    );
    at(930, 470, 1.1, () => {
      // body: one long streak of speed
      path(
        'M-190 130 C-220 70 -176 40 -150 20 L-90 30 C-70 90 40 74 190 96 Q268 110 262 134 Z',
        '#e6c27a'
      );
      path('M-190 130 H262', null, '#cfa455', 12);
      at(66, -8, 1, () => {
        ell(0, 0, 128, 122, '#c4622f');
        ell(6, 6, 94, 90, '#dd8048');
        ell(12, 12, 60, 57, '#c4622f');
        ell(16, 16, 28, 27, '#dd8048');
        path('M-112 -64 C-70 -120 60 -130 106 -66', null, '#d9503f', 18);
        ell(-34, -86, 22, 22, '#fffaf0');
        label('1', -34, -85, 30, '#1b2733');
      });
      c.save();
      c.translate(-146, -6 + Math.sin(t / 420) * 3);
      for (const s of [-1, 1]) {
        const w = Math.sin(t / 340 + s) * 6;
        path(
          `M${s * 24} -40 Q${s * 30} -94 ${s * 40 + w} -130`,
          null,
          '#e6c27a',
          20
        );
        eye(s * 40 + w, -140, 30, -0.7, blinking(t, 400));
      }
      ell(0, 6, 72, 70, '#e6c27a');
      // headband
      path('M-70 -18 Q0 -42 70 -18 L68 4 Q0 -18 -70 4 Z', '#d9503f');
      ell(-34, 24, 14, 9, '#eda17c');
      ell(34, 24, 14, 9, '#eda17c');
      mouth(0, 26, 24, b);
      c.restore();
    });
    // dust from Tuesday
    for (let i = 0; i < 4; i++) {
      const k = (t / 2400 + i / 4) % 1;
      ell(
        1216 + k * 80,
        606 - k * 26,
        12 + k * 16,
        9 + k * 12,
        `rgba(223,231,234,${0.5 * (1 - k)})`
      );
    }
  });
}

Object.assign(SCENES, {
  'haunted-rental': drawHaunted,
  'vampire-dentist': drawDentist,
  'dragon-delivery': drawDragon,
  'fish-therapy': drawFish,
  'not-a-robot': drawRobot,
  'fridge-heatwave': drawFridge,
  'pigeon-elevator': drawLift,
  'campfire-bear': drawCampfire,
  'grandma-password': drawGrandma,
  'rude-computer': drawAirlock,
  'pirate-parrot': drawPirate,
  'speeding-snail': drawSnail,
});
