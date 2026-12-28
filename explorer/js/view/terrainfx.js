// 필드의 바닥 연출: 깔려 있는 동안 바닥 색 위로 그 필드의 기술 이펙트 그림이 드문드문 피어난다 (표: data/terrainfx.js)
// 깔릴 때는 한가운데에서 바닥 색이 퍼져 나가고, 사라질 때는 옅어진다. 그림은 기술 이펙트(MoveFx)가 그린다
// 바닥 색 그림은 필드가 바뀔 때 한 번만 만든다. 매 프레임에는 그 그림 한 장과, 화면에 보이는 칸 가운데 지금 피어 있는 칸의 그림만 그린다
// 던전 화면이 지도 바로 위(안개·물건·포켓몬 아래)에 draw 를 부른다. 상태는 부르는 쪽이 넘긴다:
//   { key 층(바뀌면 새로 만든다), kind 필드 이름 또는 null, w·h 칸 수, tile 한 칸의 도트, ground(x, y) 필드가 깔리는 칸인가, cx·cy 퍼지기 시작하는 곳(도트) }
'use strict';

EX.view.terrainFx = (() => {
  const T = EX.data.terrainFx;
  let cur = null, old = null, key = null;   // cur 깔려 있는 필드, old 사라지는 중인 필드
  const spr = { kind: 'sheet', at: 0 };     // MoveFx.draw 에 넘기는 그림 한 장 (매번 새로 만들지 않는다)

  // 층 전체의 바닥 색: 필드가 깔리는 칸만 칠한다
  function layer(st, k) {
    const tile = st.tile, c = document.createElement('canvas'); c.width = st.w * tile; c.height = st.h * tile;
    const g = c.getContext('2d'); g.globalAlpha = k.fill; g.fillStyle = k.tint;
    for (let y = 0; y < st.h; y++) for (let x = 0; x < st.w; x++) if (st.ground(x, y)) g.fillRect(x * tile, y * tile, tile, tile);
    return c;
  }
  // 그림마다 한 번 피는 데 걸리는 시간과 한 장의 시간 (표의 줄마다 한 번만 셈한다)
  const timings = new Map();
  const timing = k => { if (!timings.has(k)) timings.set(k, k.sheets.map(([name]) => { const m = FX_SHEETS[name], ms = m.ms * k.slow; return { ms, dur: m.n * ms }; })); return timings.get(k); };
  // 필드가 바뀌었는지 본다. 바뀌었으면 앞의 것은 사라지게 두고 새것을 깐다
  function sync(st, t) {
    if (st.key !== key) { key = st.key; cur = old = null; }
    const kind = st.kind && T.kinds[st.kind] ? st.kind : null;
    if ((cur && cur.kind) === kind) return;
    if (cur) old = { ...cur, at: t };
    if (!kind) { cur = null; return; }
    const k = T.kinds[kind];
    cur = { kind, k, img: layer(st, k), at: t, cx: st.cx, cy: st.cy };
  }
  // 화면에 보이는 칸 가운데 지금 피어 있는 칸에 그림을 그린다. 칸마다 때를 달리해 돌아가며 핀다 (자리와 때는 칸 번호로 정한다: 게임의 난수를 쓰지 않는다)
  // k: 표의 한 줄 { sheets, rest, slow, show } (날씨의 바닥 그림도 이 틀을 쓴다)
  function scatter(ctx, st, k, t, ox, oy, W, H, alpha) {
    const tile = st.tile, n = k.sheets.length, times = timing(k);
    ctx.globalAlpha = alpha * k.show;
    const x0 = Math.max(0, Math.floor(ox / tile) - 1), y0 = Math.max(0, Math.floor(oy / tile) - 1);
    const x1 = Math.min(st.w - 1, Math.ceil((ox + W) / tile) + 1), y1 = Math.min(st.h - 1, Math.ceil((oy + H) / tile) + 2);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!st.ground(x, y)) continue;
      const h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0, pick = (h >>> 9) % n, tm = times[pick];
      const local = (t + h % 100000) % (tm.dur + k.rest);
      if (local >= tm.dur) continue;
      const s = k.sheets[pick];
      spr.name = s[0]; spr.tint = s[1]; spr.scale = s[2]; spr.dy = s[3]; spr.x = x; spr.y = y; spr.ms = tm.ms;
      MoveFx.draw(ctx, spr, local, 0, ox, oy);
    }
  }
  function draw(ctx, st, t, ox, oy, W, H) {
    sync(st, t);
    if (!cur && !old) return;
    ctx.save();
    if (old) {
      const k = (t - old.at) / T.OUT_MS;
      if (k >= 1) old = null;
      else { ctx.globalAlpha = 1 - k; ctx.drawImage(old.img, -ox, -oy); scatter(ctx, st, old.k, t, ox, oy, W, H, 1 - k); }
    }
    if (cur) {
      const k = Math.min(1, (t - cur.at) / T.IN_MS), r = k * T.REACH * st.tile, x = cur.cx - ox, y = cur.cy - oy;
      if (k < 1) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip(); }
      ctx.globalAlpha = 1 - T.PULSE * (0.5 + 0.5 * Math.sin(t / T.PULSE_MS * Math.PI * 2)); ctx.drawImage(cur.img, -ox, -oy);
      scatter(ctx, st, cur.k, t, ox, oy, W, H, 1);
      if (k < 1) {
        ctx.restore();   // 퍼져 나가는 가장자리의 고리
        ctx.globalAlpha = 1 - k; ctx.strokeStyle = cur.k.ring; ctx.lineWidth = T.RING;
        ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
      }
    }
    ctx.restore();
  }
  return { draw, scatter, kinds: () => Object.keys(T.kinds), peek: () => ({ cur: cur && cur.kind, old: old && old.kind }) };
})();
