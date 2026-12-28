// 이야기 무대: 대화 창 위의 띠에 배우를 세우고 대본의 표시(data/stage.js)대로 움직인다
// 움직임은 시각이 정해진 일(job)의 줄이다. 표시끼리는 차례로, 한 표시 안에서는 함께 돈다. rush 는 남은 일을 끝 상태로 바로 옮긴다 (빨리 넘기기)
// 무대의 상태는 세이브에 넣지 않는다: 장면을 처음부터 다시 틀면 같은 무대가 된다
'use strict';

EX.view.stage = (() => {
  const T = EX.data.stage, Bg = EX.view.stagebg;
  let S = null;
  const now = () => performance.now();
  const X = x => x * T.W;
  const real = k => (/^\d+$/.test(k) ? +k : k);   // 표의 열쇠 글자 → 화자
  const toward = (a, x) => (x >= a.x ? T.DIR.right : T.DIR.left);

  // host: 장면 창의 바탕, box: 대화 창, opts: { who(화자) → { id, shiny }, pal: 던전 색, onTap }
  function open(host, box, opts) {
    close();
    if (!host || !host.insertBefore) return;   // 창이 화면에 없으면 무대도 없다
    S = { host, box, opts, canvas: null, g: null, bg: null, actors: new Map(), plan: new Map(), jobs: [], end: 0, raf: 0, talk: null, last: null, rushing: false,
      fx: { dark: 1, flash: 0, quake: 0, tint: null, tintA: 0, star: 0, beam: 0, beamX: 0, beamA: 0 } };
  }
  function close() {
    if (!S) return;
    cancelAnimationFrame(S.raf);
    if (S.canvas) { S.canvas.remove(); S.host.classList.remove('staged'); }
    S = null;
  }
  // 무대를 걷고 대화 창만 남긴다. 다음 stage 표시에서 다시 차린다
  function strike() {
    if (!S.canvas) return;
    cancelAnimationFrame(S.raf); S.canvas.remove(); S.host.classList.remove('staged');
    Object.assign(S, { canvas: null, g: null, bg: null, jobs: [], end: 0, talk: null, last: null }); S.actors.clear(); S.plan.clear(); S.fx.dark = 1;
  }
  function mount() {
    const c = S.canvas = document.createElement('canvas');
    c.className = 'story-stage'; c.width = T.W; c.height = T.H;
    S.g = c.getContext('2d'); S.g.imageSmoothingEnabled = false;
    c.addEventListener('click', () => { if (S && S.opts.onTap) S.opts.onTap(); });
    S.host.insertBefore(c, S.box); S.host.classList.add('staged');
    const loop = () => { if (!S || S.canvas !== c) return; S.raf = requestAnimationFrame(loop); frame(now()); };
    S.raf = requestAnimationFrame(loop);
  }

  // ── 일의 줄 ──
  const job = (at, ms, fns) => { S.jobs.push({ at, ms, ...fns }); return ms; };
  function run(j, t) {
    if (!j.on) { j.on = true; if (j.begin) j.begin(); }
    const p = j.ms ? Math.min(1, (t - j.at) / j.ms) : 1;
    if (j.tick) j.tick(p);
    if (p < 1) return false;
    if (j.end) j.end();
    return true;
  }
  function advance(t) { S.jobs.sort((a, b) => a.at - b.at); S.jobs = S.jobs.filter(j => j.at > t || !run(j, t)); }
  function rush() {
    if (!S || !S.jobs.length) return;
    S.rushing = true; S.jobs.sort((a, b) => a.at - b.at);
    for (const j of S.jobs) run(j, Infinity);
    S.jobs = []; S.end = now(); S.rushing = false;
  }
  const settle = () => { if (S && S.canvas) advance(now()); };   // 지금까지의 일을 마저 한다 (화면이 쉬는 동안에도 대사와 어긋나지 않게)
  const pending = () => (S && S.canvas ? Math.max(0, S.end - now()) : 0);

  // ── 배우 ──
  function put(key, x, dir, z) {
    const w = S.opts.who(real(key)); if (!w || !w.id) return null;
    const a = { key, id: w.id, shiny: !!w.shiny, x, dir: T.DIR[dir] ?? T.DIR.front, z: z || 0, lift: 0, dx: 0, alpha: 1, scale: 1, anim: 'stand', t0: now(), emote: null, top: 0, glow: 0, sing: false };
    S.actors.set(key, a); return a;
  }
  // 배우 하나의 값을 시간에 따라 바꾸는 일. set(a, p), 끝나면 done(a)
  const tween = (key, at, ms, set, done) => { let a; return job(at, ms, { begin: () => { a = S.actors.get(key); }, tick: p => { if (a) set(a, p); }, end: () => { if (a && done) done(a); } }); };
  function move(key, at, to, speed, done) {
    const pl = S.plan.get(key); if (!pl) return 0;
    const ms = Math.abs(to - pl.x) / speed * 1000; let a, from;
    pl.x = to;
    return job(at, ms, {
      begin: () => { a = S.actors.get(key); if (!a) return; from = a.x; if (to !== from) a.dir = toward(a, to); a.anim = 'walk'; a.t0 = now(); },
      tick: p => { if (a) a.x = from + (to - from) * p; },
      end: () => { if (!a) return; a.x = to; a.anim = 'stand'; if (done) done(a); },
    });
  }
  // 몸집 (그림자 크기 0~2 → 반지름). 아직 받지 못한 그림은 가운데 값
  const SHADOW = [6, 9, 13];
  const look = key => { const w = S.opts.who(real(key)); return w && w.id ? Sprites.load(w.id, w.shiny) : null; };
  const girth = key => { const s = look(key); return SHADOW[s ? Math.max(0, Math.min(2, s.shadow)) : 1]; };
  const offstage = side => (side === 'left' ? -T.EDGE : T.W + T.EDGE);
  const bounce = (r, sign) => (a, p) => { a.lift = sign * Math.sin(Math.PI * ((p * (r.times || 1)) % 1)) * (r.up || r.down); };
  // 동작마다: (배우, 값, 시작 시각, 표의 줄) → 걸리는 시간
  const ACTS = {
    enter(key, [x, side = x < 0.5 ? 'left' : 'right'], at, r) {
      S.plan.set(key, { x: offstage(side) });
      job(at, 0, { begin: () => put(key, offstage(side), side === 'left' ? 'right' : 'left') });
      return move(key, at, X(x), r.speed);
    },
    exit(key, [side], at, r) {
      const pl = S.plan.get(key); if (!pl) return 0;
      const ms = move(key, at, offstage(side || (pl.x < T.W / 2 ? 'left' : 'right')), r.speed, a => S.actors.delete(a.key));
      S.plan.delete(key); return ms;
    },
    show(key, [x], at, r) {
      S.plan.set(key, { x: X(x) });
      job(at, 0, { begin: () => { const a = put(key, X(x), x < 0.5 ? 'right' : 'left'); if (a) a.alpha = 0; } });
      return tween(key, at, r.ms, (a, p) => { a.alpha = p; });
    },
    hide(key, v, at, r) { S.plan.delete(key); return tween(key, at, r.ms, (a, p) => { a.alpha = 1 - p; }, a => S.actors.delete(a.key)); },
    walk: (key, [x], at, r) => move(key, at, X(x), r.speed),
    run: (key, [x], at, r) => move(key, at, X(x), r.speed),
    face: (key, [dir], at) => tween(key, at, 0, a => { const o = S.actors.get(String(dir)); a.dir = dir in T.DIR ? T.DIR[dir] : o ? toward(a, o.x) : a.dir; }),
    hop: (key, v, at, r) => tween(key, at, r.ms, bounce(r, 1), a => { a.lift = 0; }),
    hop2: (key, v, at, r) => tween(key, at, r.ms, bounce(r, 1), a => { a.lift = 0; }),
    nod: (key, v, at, r) => tween(key, at, r.ms, bounce(r, -1), a => { a.lift = 0; }),
    shake: (key, v, at, r) => tween(key, at, r.ms, (a, p) => { a.dx = Math.sin(p * Math.PI * 8) * r.wide * (1 - p); }, a => { a.dx = 0; }),
    // 달려와 부딪힌다: 둘 다 흔들리고, 온 쪽이 조금 물러난다
    bump(key, [who], at, r) {
      const pl = S.plan.get(key), tp = S.plan.get(String(who)); if (!pl || !tp) return 0;
      const side = pl.x <= tp.x ? -1 : 1, hit = tp.x + side * (r.gap + girth(key) + girth(String(who))), t1 = at + move(key, at, hit, r.speed);
      job(t1, 0, { begin: () => { const o = S.actors.get(String(who)), a = S.actors.get(key); if (o && a) o.dir = toward(o, a.x); if (!S.rushing && typeof Sound !== 'undefined') Sound.play(r.sfx); } });
      for (const k of [key, String(who)]) ACTS.shake(k, [], t1, T.acts.shake);
      pl.x = hit + side * r.far;
      tween(key, t1, r.ms, (a, p) => { a.x = hit + side * r.far * Math.sin(p * Math.PI / 2); a.lift = Math.sin(p * Math.PI) * r.up; }, a => { a.lift = 0; });
      return t1 - at + r.ms;
    },
    emote: (key, [sym], at, r) => tween(key, at, 0, a => { a.emote = { sym, t0: now(), until: now() + r.stay }; }) || r.ms,
    fade(key, [inout], at, r) { let from; return tween(key, at, r.ms, (a, p) => { from = from ?? a.alpha; a.alpha = from + ((inout === 'in' ? 1 : 0) - from) * p; }); },
    grow(key, [num], at, r) { let from; return tween(key, at, r.ms, (a, p) => { from = from ?? a.scale; a.scale = from + (num - from) * p; }); },
    pose: (key, [name], at) => tween(key, at, 0, a => { a.anim = name; a.t0 = now(); }),
    sway: (key, v, at, r) => tween(key, at, r.ms, (a, p) => { a.dx = Math.sin(p * Math.PI * 2) * r.wide * (1 - p * 0.5); }, a => { a.dx = 0; }),
    glint: (key, v, at, r) => tween(key, at, r.ms, (a, p) => { a.glow = Math.sin(p * Math.PI) * r.peak; }, a => { a.glow = 0; }),
    aura(key, [inout], at, r) { let from; return tween(key, at, r.ms, (a, p) => { from = from ?? a.glow; a.glow = from + ((inout === 'in' ? r.peak : 0) - from) * p; }); },
    dim(key, [num], at, r) { let from; return tween(key, at, r.ms, (a, p) => { from = from ?? a.alpha; a.alpha = from + (num - from) * p; }); },
    sing: (key, [inout], at) => tween(key, at, 0, a => { a.sing = inout === 'in'; }),
  };

  // ── 화면 연출 ──
  const dark = (at, ms, to) => { let from; return job(at, ms, { begin: () => { from = S.fx.dark; }, tick: p => { S.fx.dark = from + (to - from) * p; } }); };
  const FX = {
    dark: (at, r) => dark(at, r.ms, 1),
    clear: (at, r) => dark(at, r.ms, 0),
    flash: (at, r) => job(at, r.ms, { tick: p => { S.fx.flash = 1 - p; } }),
    quake: (at, r) => job(at, r.ms, { tick: p => { S.fx.quake = r.wide * (1 - p); } }),
    tint(at, r, v) {
      const c = T.tints[v]; let from;
      return job(at, r.ms, { begin: () => { from = S.fx.tintA; if (c) S.fx.tint = c; }, tick: p => { S.fx.tintA = from + ((c ? 1 : 0) - from) * p; }, end: () => { if (!c) S.fx.tint = null; } });
    },
    star: (at, r) => job(at, r.ms, { tick: p => { S.fx.star = p < 1 ? p : 0; } }),
    beam: (at, r, x) => job(at, r.ms, { begin: () => { S.fx.beamX = X(x); }, tick: p => { S.fx.beam = p; S.fx.beamA = 1; } }),
    unbeam: (at, r) => job(at, r.ms, { tick: p => { S.fx.beamA = 1 - p; }, end: () => { S.fx.beam = 0; } }),
  };
  // 장소를 바꾼다: 어두워졌다가 새 무대가 밝아진다 (처음이면 밝아지기만)
  function setPlace(c, at) {
    const first = !S.canvas, cast = Object.entries(c.cast || {});
    if (first) mount();
    const t1 = first ? at : at + dark(at, T.SWAP_MS, 1);
    S.plan = new Map(cast.map(([k, v]) => [k, { x: X(v[0]) }]));
    job(t1, 0, { begin: () => {
      S.bg = Bg.paint(c.stage, c.time, S.opts.pal);
      S.actors.clear(); S.talk = S.last = null; Object.assign(S.fx, { tint: null, tintA: 0, quake: 0, flash: 0, star: 0, beam: 0, beamA: 0 });
      for (const [k, v] of cast) put(k, X(v[0]), v[1] || (v[0] < 0.5 ? 'right' : 'left'), v[2]);
    } });
    return t1 - at + dark(t1, T.SWAP_MS, 0);
  }
  // 대본의 표시 하나. 앞의 표시가 끝난 뒤에 시작한다
  function cue(c) {
    if (!S) return;
    if (c.stage === 'none') { strike(); return; }   // 무대를 걷는다 (재생기가 무대 없는 조각 앞에 넣는다)
    const at = Math.max(now(), S.end); let ms = 0;
    if (c.stage) ms = setPlace(c, at);
    if (!S.canvas) return;   // 무대를 차리지 않은 장면
    for (const k of [...Object.keys(c.cast || {}), ...(c.do || []).map(a => String(a[0]))]) look(k);   // 그림을 미리 받는다
    for (const [k, name, ...args] of c.do || []) ms = Math.max(ms, ACTS[name](String(k), args, at, T.acts[name]) || 0);
    if (c.fx) { const [name, v] = [].concat(c.fx); ms = Math.max(ms, FX[name](at, T.fx[name], v)); }
    if (c.sfx) job(at, 0, { begin: () => { if (!S.rushing && typeof Sound !== 'undefined') Sound.play(c.sfx); } });
    if (c.wait) ms = Math.max(ms, c.wait);
    if (!c.go) S.end = at + ms;
  }
  // 대사 한 줄이 나올 때: 말하는 배우를 표시하고, 앞서 말한 배우를 보고, 표정에 맞는 동작을 한다 (해설은 null)
  function speak(k, emo) {
    if (!S || !S.canvas) return;
    const key = k === null ? null : String(k), a = key && S.actors.get(key);
    S.talk = a ? key : null; if (!a) return;
    const other = S.last !== key && S.actors.get(S.last);
    if (other && other.x !== a.x) a.dir = toward(a, other.x);
    S.last = key;
    const [act, sym] = T.moods[emo] || [], at = now();
    if (act) ACTS[act](key, [], at, T.acts[act]);
    if (sym) ACTS.emote(key, [sym], at, T.acts.emote);
  }

  // ── 그리기 ──
  function pick(s, name) { for (const n of T.anims[name] || T.anims.stand) { const an = s.anims[n]; if (an && an.ok) return [an, n]; } return []; }
  function drawActor(g, a, t) {
    const s = Sprites.load(a.id, a.shiny), [an, n] = pick(s, a.anim), gy = T.GROUND + a.z, x = Math.round(a.x + a.dx);
    const sw = SHADOW[Math.max(0, Math.min(2, s.shadow))] * a.scale;
    g.globalAlpha = 0.35 * a.alpha; g.fillStyle = '#000'; g.beginPath(); g.ellipse(x, gy, sw, sw * 0.45, 0, 0, Math.PI * 2); g.fill();
    if (a.glow > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = '#fff6d0'; for (const [r, k] of [[22, 0.25], [15, 0.4], [9, 0.6]]) { g.globalAlpha = a.glow * k * a.scale; g.beginPath(); g.ellipse(x, gy - 12 * a.scale - a.lift, r * a.scale, r * 0.9 * a.scale, 0, 0, Math.PI * 2); g.fill(); } g.globalCompositeOperation = 'source-over'; }
    g.globalAlpha = a.alpha; a.top = gy - 26 * a.scale - a.lift;
    if (!an) { g.fillStyle = s.failed ? '#c55' : '#aab'; g.beginPath(); g.arc(x, gy - 10 - a.lift, 7, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; return; }
    let ft = (t - a.t0) * 60 / 1000, f = 0;
    ft = T.ONCE.includes(n) ? Math.min(ft, an.total - 0.01) : ft % an.total;
    for (let acc = 0; f < an.dur.length; f++) { acc += an.dur[f]; if (ft < acc) break; }
    f = Math.min(f, an.dur.length - 1);
    const w = an.fw * a.scale, h = an.fh * a.scale, row = Math.min(a.dir, an.rows - 1);
    g.drawImage(an.img, f * an.fw, row * an.fh, an.fw, an.fh, Math.round(x - w / 2), Math.round(gy - (6 - (s.dy || 0)) * a.scale - h / 2 - a.lift), w, h);
    g.globalAlpha = 1;
    a.top = gy - (7 + Math.max(11, Math.min(30, an.fh * 0.32))) * a.scale - a.lift;   // 머리 위 (그림 칸의 빈 곳을 어림한다)
  }
  // 머리 위: 감정 표시, 없으면 말하는 배우의 화살표
  function drawMark(g, a, t) {
    if (a.alpha < 0.05) return;
    const x = Math.round(a.x + a.dx), e = a.emote && t < a.emote.until ? a.emote : a.sing ? { sym: 'note', t0: 0, bob: Math.sin(t / 260 + a.x) } : null;
    if (e) {
      const row = T.emotes[e.sym], y = Math.round(a.top - 13 - Math.min(1, (t - e.t0) / 120) * 2 + (e.bob || 0));
      g.fillStyle = '#4a3a22'; g.fillRect(x - 5, y, 11, 11); g.fillRect(x - 1, y + 11, 3, 2);
      g.fillStyle = '#fffbea'; g.fillRect(x - 4, y + 1, 9, 9); g.fillRect(x, y + 10, 1, 2);
      g.fillStyle = row.color;
      row.dots.forEach((line, j) => { for (let i = 0; i < line.length; i++) if (line[i] === '#') g.fillRect(x - 2 + i, y + 2 + j, 1, 1); });
    } else if (S.talk === a.key) {
      const y = Math.round(a.top - 6 + Math.sin(t / 180));
      g.fillStyle = '#4a3a22'; g.fillRect(x - 3, y - 1, 7, 2); g.fillRect(x - 2, y + 1, 5, 2); g.fillRect(x - 1, y + 3, 3, 1);
      g.fillStyle = '#ffd84a'; g.fillRect(x - 2, y, 5, 1); g.fillRect(x - 1, y + 1, 3, 1); g.fillRect(x, y + 2, 1, 1);
    }
  }
  // 빛줄기: 위에서 발밑까지 내려와 머문다
  function drawBeam(g, f) {
    const h = (T.GROUND + 4) * Math.min(1, f.beam * 1.4), x = Math.round(f.beamX);
    g.globalCompositeOperation = 'lighter';
    for (const [w, c, k] of [[30, '#ffd0f0', 0.16], [20, '#d0f0ff', 0.22], [10, '#fffbe0', 0.4]]) { g.globalAlpha = k * f.beamA; g.fillStyle = c; g.fillRect(x - w / 2, 0, w, h); }
    if (f.beam >= 0.7) { g.globalAlpha = 0.45 * f.beamA; g.fillStyle = '#fffbe0'; g.beginPath(); g.ellipse(x, T.GROUND + 2, 22, 6, 0, 0, Math.PI * 2); g.fill(); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  // 별똥별: 꼬리를 끌며 오른쪽 아래로
  function drawStar(g, p) {
    const x = T.W * (0.2 + 0.62 * p), y = 6 + 44 * p * p;
    for (let i = 0; i < 16; i++) { g.globalAlpha = (1 - i / 16) * Math.min(1, (1 - p) * 4); g.fillStyle = i < 2 ? '#ffffff' : '#fff2b0'; g.fillRect(Math.round(x - i * 2.2), Math.round(y - i * (0.6 + p)), i < 2 ? 2 : 1, i < 2 ? 2 : 1); }
    g.globalAlpha = 1;
  }
  function frame(t) {
    advance(t);
    const g = S.g, f = S.fx, cover = (c, alpha) => { g.globalAlpha = alpha; g.fillStyle = c; g.fillRect(0, 0, T.W, T.H); g.globalAlpha = 1; };
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (!S.bg) { cover('#000', 1); return; }
    const q = f.quake ? Math.round(Math.sin(t / 16) * f.quake) : 0;
    g.drawImage(S.bg.img, q, 0);
    g.setTransform(1, 0, 0, 1, q, 0);
    const list = [...S.actors.values()].sort((a, b) => a.z - b.z || a.x - b.x);
    for (const a of list) drawActor(g, a, t);
    for (const a of list) drawMark(g, a, t);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (f.beam > 0 && f.beamA > 0) drawBeam(g, f);
    if (f.star > 0) drawStar(g, f.star);
    if (S.bg.dim) cover(S.bg.dim, 1);
    if (f.tint && f.tintA > 0) cover(f.tint, f.tintA);
    if (f.dark > 0) cover('#000', f.dark);
    if (f.flash > 0) cover('#fff', f.flash);
  }
  // 테스트·측정용: 지금 무대의 모습
  const peek = () => (S && S.canvas ? { actors: [...S.actors.values()].map(a => ({ key: a.key, x: Math.round(a.x), dir: a.dir, alpha: a.alpha, scale: a.scale, lift: a.lift, anim: a.anim })), jobs: S.jobs.length, dark: S.fx.dark } : null);
  return { open, close, cue, speak, rush, settle, pending, peek, acts: Object.keys(ACTS), fx: Object.keys(FX) };
})();
