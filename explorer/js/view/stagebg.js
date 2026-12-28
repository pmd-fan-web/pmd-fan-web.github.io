// 이야기 무대의 배경: 장소 표(data/stage.js)의 한 줄을 코드로 그린다 (마을 풍경 띠와 같은 화풍). 장소가 바뀔 때 한 번만 그린다
'use strict';

EX.view.stagebg = (() => {
  const T = EX.data.stage;
  const shade = (hex, f) => { const n = parseInt(hex.slice(1, 7), 16); return '#' + [16, 8, 0].map(s => Math.min(255, Math.round(((n >> s) & 255) * f)).toString(16).padStart(2, '0')).join(''); };
  const rnd = seed => () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };   // 늘 같은 모양
  const X = x => Math.round(x * T.W);
  const HORIZON = T.GROUND - 16;   // 땅이 시작하는 높이
  const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const disc = (g, c, x, y, r, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); g.fill(); };

  // 하늘 (안이면 천막 벽)
  function sky(g, s, pal) {
    const top = s.pal ? shade(pal[0], 0.55) : s.top, low = s.pal ? pal[0] : s.low;
    const grad = g.createLinearGradient(0, 0, 0, HORIZON); grad.addColorStop(0, top); grad.addColorStop(1, low);
    g.fillStyle = grad; g.fillRect(0, 0, T.W, T.H);
    const R = rnd(11);
    if (s.stars) { for (let i = 0; i < s.stars; i++) box(g, i % 7 ? '#ffffffcc' : '#fff6c8', R() * T.W, R() * (HORIZON - 14), 1, 1); }
    if (s.moon) disc(g, '#fff6c8', T.W * 0.84, 16, 7);
    if (s.open && !s.stars) for (const [x, y, w] of [[0.1, 14, 22], [0.44, 9, 30], [0.76, 19, 20]]) { box(g, '#ffffffbb', X(x), y, w, 4); box(g, '#ffffffbb', X(x) + 4, y - 3, w - 8, 3); }
  }
  // 땅
  const GROUNDS = {
    grass(g, s) { box(g, s.grass, 0, HORIZON, T.W, T.H); box(g, shade(s.grass, 0.9), 0, HORIZON, T.W, 2); box(g, s.path, 0, T.GROUND - 5, T.W, 12); for (let x = 0; x < T.W; x += 9) box(g, '#00000018', x, T.GROUND - 2 + (x % 2) * 4, 3, 1); },
    wood(g) { box(g, '#8a5a34', 0, HORIZON, T.W, T.H); for (let y = HORIZON; y < T.H; y += 7) box(g, '#00000026', 0, y, T.W, 1); for (let x = 0, k = 0; x < T.W; x += 23, k++) box(g, '#00000020', x + (k % 2) * 9, HORIZON, 1, T.H); },
    rug(g) { GROUNDS.wood(g); box(g, '#b03a55', X(0.16), T.GROUND - 9, X(0.68), 20); box(g, '#f2c94c', X(0.16) + 2, T.GROUND - 7, X(0.68) - 4, 1); box(g, '#f2c94c', X(0.16) + 2, T.GROUND + 8, X(0.68) - 4, 1); },
    pal(g, s, pal) { box(g, pal[2], 0, HORIZON, T.W, T.H); for (let y = HORIZON, k = 0; y < T.H; y += 8, k++) for (let x = (k % 2) * 8; x < T.W; x += 16) box(g, pal[3], x, y, 8, 8); box(g, shade(pal[1], 0.8), 0, HORIZON, T.W, 2); },
    light(g) { const grad = g.createLinearGradient(0, HORIZON, 0, T.H); grad.addColorStop(0, '#e8f7ff'); grad.addColorStop(1, '#7fc4ff'); g.fillStyle = grad; g.fillRect(0, HORIZON, T.W, T.H); },
  };
  // 소품: (g, 가로 px, 하늘 줄, 던전 색, 값)
  const PROPS = {
    sea(g, x, s) { box(g, s.sea, 0, HORIZON - 12, T.W, 12); for (let i = 0; i < T.W; i += 14) box(g, '#ffffff40', i + (i % 28 ? 3 : 0), HORIZON - 9 + (i % 3) * 3, 6, 1); },
    // 푸크린 모양 천막
    tent(g, x) {
      const y = HORIZON + 4;
      for (const k of [-1, 1]) { g.fillStyle = '#f6a6c1'; g.beginPath(); g.moveTo(x + k * 10, y - 40); g.lineTo(x + k * 24, y - 62); g.lineTo(x + k * 27, y - 36); g.fill(); g.fillStyle = '#5a3d4a'; g.beginPath(); g.moveTo(x + k * 15, y - 42); g.lineTo(x + k * 23, y - 55); g.lineTo(x + k * 24, y - 40); g.fill(); }
      g.fillStyle = '#f6a6c1'; g.beginPath(); g.ellipse(x, y, 34, 46, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#fff3f6'; g.beginPath(); g.ellipse(x, y, 22, 20, 0, Math.PI, 0); g.fill();
      disc(g, '#fff', x - 12, y - 28, 6); disc(g, '#fff', x + 12, y - 28, 6); disc(g, '#3aa0a0', x - 11, y - 28, 3.5); disc(g, '#3aa0a0', x + 13, y - 28, 3.5);
      disc(g, '#ffd0de', x, y - 42, 5, 3);
      g.fillStyle = '#3b2a1e'; g.beginPath(); g.ellipse(x, y, 10, 15, 0, Math.PI, 0); g.fill();
      for (let i = -8; i <= 8; i += 4) box(g, '#7a5a3a', x + i, y - 13, 1, 13);
    },
    torch(g, x, s) { const y = s.open ? HORIZON + 3 : HORIZON - 2; box(g, '#6b4a2b', x - 1, y - 16, 2, 16); disc(g, '#ff9a3a', x, y - 19, 3, 4); disc(g, '#ffe27a', x, y - 18, 1.5, 2.5); disc(g, '#ffb04022', x, y - 18, 11); },
    bush(g, x, s) { const c = shade(s.grass || '#78c25a', 0.78); disc(g, c, x, HORIZON + 2, 9, 6); disc(g, c, x + 7, HORIZON + 3, 6, 4); },
    seam(g) { for (let x = 20; x < T.W; x += 40) box(g, '#00000014', x, 0, 1, HORIZON); box(g, '#5a3a20', 0, HORIZON - 3, T.W, 3); },
    board(g, x) { box(g, '#6b4a2b', x - 19, HORIZON - 34, 38, 26); box(g, '#b98a54', x - 17, HORIZON - 32, 34, 22); for (const [dx, dy] of [[-14, -29], [-4, -30], [6, -28], [-12, -19], [1, -20]]) box(g, '#fff8e0', x + dx, HORIZON + dy, 8, 7); box(g, '#6b4a2b', x - 14, HORIZON - 8, 2, 8); box(g, '#6b4a2b', x + 12, HORIZON - 8, 2, 8); },
    lamp(g, x) { box(g, '#5a3a20', x, 0, 1, 14); disc(g, '#ffe27a', x, 17, 4); disc(g, '#ffd86022', x, 17, 16); },
    ladder(g, x) { box(g, '#7a5433', x - 7, 4, 2, HORIZON - 2); box(g, '#7a5433', x + 6, 4, 2, HORIZON - 2); for (let y = 10; y < HORIZON; y += 9) box(g, '#7a5433', x - 7, y, 15, 2); },
    apples(g, x) { for (const [dx, dy] of [[-7, 0], [0, 0], [7, 0], [-3, -6], [4, -6], [0, -12]]) { disc(g, '#d8382f', x + dx, HORIZON - 4 + dy, 4); box(g, '#3f7a35', x + dx, HORIZON - 9 + dy, 1, 2); } },
    flag(g, x) { box(g, '#c94f6d', x - 16, 8, 32, 22); box(g, '#f2c94c', x - 16, 8, 32, 2); disc(g, '#fff3f6', x, 20, 6); g.fillStyle = '#c94f6d'; g.beginPath(); g.moveTo(x - 16, 30); g.lineTo(x, 38); g.lineTo(x + 16, 30); g.fill(); },
    window(g, x) { disc(g, '#5a3a20', x, 30, 15); disc(g, '#101c44', x, 30, 12); disc(g, '#fff6c8', x + 4, 26, 4); for (const [dx, dy] of [[-7, -4], [-3, 5], [6, 6]]) box(g, '#fff', x + dx, 30 + dy, 1, 1); box(g, '#5a3a20', x - 12, 30, 24, 1); box(g, '#5a3a20', x, 18, 1, 24); },
    bed(g, x) { disc(g, '#b89a4a', x, T.GROUND + 6, 20, 6); disc(g, '#d8bd62', x, T.GROUND + 5, 16, 4); },
    trees(g, x, s, pal) { const R = rnd(5); for (let i = 0; i < 9; i++) { const tx = R() * T.W * 0.7, h = 22 + R() * 16; box(g, shade(pal[0], 1.2), tx - 2, HORIZON - h * 0.5, 4, h * 0.5 + 2); disc(g, i % 2 ? pal[1] : shade(pal[1], 0.82), tx, HORIZON - h * 0.6, 11 + R() * 5, 10 + R() * 4); } },
    cave(g, x, s, pal) {
      const y = HORIZON + 3, arch = (c, dx, rx, ry) => { g.fillStyle = c; g.beginPath(); g.ellipse(x + dx, y, rx, ry, 0, Math.PI, 0); g.fill(); };
      arch(shade(pal[0], 1.1), 0, 42, 46); arch(pal[1], -4, 35, 39); arch('#0a0a10', 0, 21, 27);
    },
    pillar(g, x, s, pal) { box(g, shade(pal[1], 0.7), x - 7, 0, 14, HORIZON + 4); box(g, shade(pal[1], 0.95), x - 7, 0, 4, HORIZON + 4); box(g, pal[1], x - 10, HORIZON, 20, 5); },
    glow(g, x) { for (const [r, a] of [[60, '10'], [40, '14'], [22, '1c']]) disc(g, '#ffffff' + a, x, HORIZON - 14, r, r * 0.7); },
  };

  // place: 장소 이름, time: 하늘을 바꿀 때, pal: 던전 색. { img, dim } 을 돌려준다
  function paint(place, time, pal) {
    const row = T.places[place], s = T.skies[(T.skies[row.sky].open && time) || row.sky], colors = pal && pal.length >= 4 ? pal : T.PAL;
    const c = document.createElement('canvas'); c.width = T.W; c.height = T.H;
    const g = c.getContext('2d');
    sky(g, s, colors);
    const back = row.props.filter(p => T.BACK.includes(p[0]));
    for (const [kind, x, v] of back) PROPS[kind](g, X(x || 0), s, colors, v);
    GROUNDS[row.ground](g, s, colors);
    for (const [kind, x, v] of row.props.filter(p => !back.includes(p))) PROPS[kind](g, X(x || 0), s, colors, v);
    return { img: c, dim: s.dim || null };
  }
  return { paint, props: Object.keys(PROPS), grounds: Object.keys(GROUNDS) };
})();
