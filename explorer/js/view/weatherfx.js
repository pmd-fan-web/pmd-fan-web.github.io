// 날씨의 화면 연출: 화면에 덧입히는 색, 떨어지거나 흐르는 알갱이, 바닥에 드문드문 피는 그림 (표: data/weatherfx.js)
// 날씨가 바뀌면 앞의 것이 옅어지고 새것이 짙어진다. 알갱이의 자리는 번호와 시간으로 정한다 (게임의 난수를 쓰지 않는다)
// 던전 화면이 두 번 부른다: ground 는 지도 바로 위(물건·포켓몬 아래), sky 는 이펙트 위
'use strict';

EX.view.weatherFx = (() => {
  const T = EX.data.weatherFx;
  let cur = null, old = null, since = 0;   // cur 지금 날씨의 이름, old 옅어지는 중인 날씨의 이름

  function sync(kind, t) {
    const k = kind && T.kinds[kind] ? kind : null;
    if (k === cur) return;
    old = cur; cur = k; since = t;
  }
  const wrap = (v, size) => ((v % size) + size) % size;
  function drops(ctx, d, t, W, H) {
    const slant = d.slant || 0, sx = slant && d.vx / d.vy * slant;
    ctx.fillStyle = ctx.strokeStyle = d.color; ctx.lineWidth = 1;
    if (slant) ctx.beginPath();
    for (let i = 0; i < d.n; i++) {
      const s1 = (i * 7919) % 1000 / 1000, s2 = (i * 104729) % 1000 / 1000;
      const x = wrap(s1 * (W + d.w) + d.vx * t + Math.sin(t / 900 + i) * d.sway, W + d.w) - d.w, y = wrap(s2 * (H + d.h) + d.vy * t, H + d.h) - d.h;
      if (slant) { ctx.moveTo(x, y); ctx.lineTo(x + sx, y + slant); }
      else if (d.puff) for (let r = 1; r > 0.3; r -= 0.3) { ctx.beginPath(); ctx.ellipse(x + d.w / 2, y + d.h / 2, d.w / 2 * r, d.h / 2 * r, 0, 0, 7); ctx.fill(); }   // 겹칠수록 가운데가 짙다
      else ctx.fillRect(x, y, d.w, d.h);
    }
    if (slant) ctx.stroke();
  }
  // 날씨 하나를 세기 a 로 그린다. part: 그릴 것을 고르는 함수
  const each = (t, fn) => {
    const k = Math.min(1, (t - since) / T.FADE_MS);
    if (old && k < 1) fn(T.kinds[old], 1 - k); else old = null;
    if (cur) fn(T.kinds[cur], k);
  };
  function ground(ctx, st, kind, t, ox, oy, W, H) {
    sync(kind, t);
    each(t, (w, a) => { if (w.ground) EX.view.terrainFx.scatter(ctx, st, w.ground, t, ox, oy, W, H, a); });
    ctx.globalAlpha = 1;
  }
  function sky(ctx, kind, t, W, H) {
    sync(kind, t);
    if (!cur && !old) return;
    ctx.save();
    each(t, (w, a) => {
      ctx.globalAlpha = a * w.wash[1]; ctx.fillStyle = w.wash[0]; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = a; drops(ctx, w.drops, t, W, H);
    });
    ctx.restore();
  }
  return { ground, sky, kinds: () => Object.keys(T.kinds), peek: () => ({ cur, old }) };
})();
