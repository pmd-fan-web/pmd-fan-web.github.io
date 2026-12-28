// 던전 화면: 지도·포켓몬·이펙트 그리기
'use strict';

(Dn => {
  Dn.canvas = Dn.ctx = Dn.mini = Dn.mctx = undefined; Dn.rafId = 0; Dn.logicTimer = 0; Dn.pendingKey = null;
  const T = EX.view.label;
  Dn.view = { w: 0, h: 0, k: 1 };   // 그리는 좌표의 폭과 높이(도트 단위), 한 도트가 차지하는 화면 픽셀 수

  // ───────────────────────── 렌더링 ─────────────────────────
  function buildMapCanvas() {
    const floor = Dn.D;
    // 타일셋 이미지(기본·변형)가 아직 로딩 중이면 있는 것으로 먼저 그리고, 하나씩 로딩될 때마다 다시 그린다
    const rebuild = () => { if (Dn.D === floor) Dn.D.mapCanvas = Tiles.build(Dn.D, rebuild); };
    Dn.D.mapCanvas = Tiles.build(Dn.D, rebuild);
  }

  function vpos(c, t) {
    const tw = c.tween;
    if (tw && t < tw.start + tw.dur) {
      const k = clamp((t - tw.start) / tw.dur, 0, 1);
      return { x: tw.fx + (c.x - tw.fx) * k, y: tw.fy + (c.y - tw.fy) * k, walking: t >= tw.start };
    }
    return { x: c.x, y: c.y, walking: false };
  }

  // 발밑의 체력바. 화면 픽셀에 맞춰 놓아 테두리가 번지지 않게 한다
  const HP_W = 20, HP_H = 2.67, HP_EDGE = 0.67;
  function hpBar(cx, y, r) {
    const g = Dn.ctx, q = v => Math.round(v * Dn.view.k) / Dn.view.k, x = q(cx - HP_W / 2), top = q(y), h = q(HP_H), e = q(HP_EDGE), w = q(HP_W * clamp(r, 0, 1));
    g.fillStyle = '#0a1020'; g.fillRect(x - e, top - e, HP_W + e * 2, h + e * 2);
    g.fillStyle = '#3a4258'; g.fillRect(x, top, HP_W, h);
    g.fillStyle = r > 0.5 ? '#4fe05a' : r > 0.2 ? '#ffd23f' : '#ff5555'; g.fillRect(x, top, w, h);
    g.fillStyle = '#ffffff66'; g.fillRect(x, top, w, q(h / 3));
  }

  function drawCreature(c, t, ox, oy) {
    const v = vpos(c, t);
    let cx = v.x * TILE + TILE / 2 - ox, cy = v.y * TILE + TILE / 2 - oy;
    let anim = 'Idle', at = t + c.id * 5000, loop = true;
    if (c.act && t >= c.act.start && t < c.act.start + c.act.dur) {
      anim = c.act.name; at = (t - c.act.start) * 1.3 / Dn.spd(); loop = false;
      if (anim === 'Attack') { const k = Math.sin(Math.PI * (t - c.act.start) / c.act.dur) * 7; cx += DIRS[c.dir][0] * k; cy += DIRS[c.dir][1] * k; }
    } else if (c.hurtAt && t >= c.hurtAt && t < c.hurtAt + 260) { anim = 'Hurt'; at = t - c.hurtAt; loop = false; }
    else if (v.walking) { anim = 'Walk'; }
    else if (c.status === 'slp') { anim = 'Sleep'; }
    let alpha = 1;
    if (c.dead) alpha = clamp(1 - (t - c.deadAt) / 350, 0, 1);
    else if (c.charging && c.charging.invuln) alpha = 0.3;   // 구멍파기·다이빙·공중날기 등으로 숨은 동안 (v1.10): 흐리게
    const flash = c.hurtAt && t >= c.hurtAt && t < c.hurtAt + 120;
    // 새 그림(모습 바꾸기·이로치·메가진화)을 받는 동안은 회색 공 대신: 직전에 그리던 그림 → 같은 모습의 보통 색 → 원래 모습
    let look = looksOf(c), sh = !!c.shiny;
    if (Sprites.ready(look, sh)) c.drawnLook = [look, sh];
    else [look, sh] = (c.drawnLook && Sprites.ready(...c.drawnLook) && c.drawnLook) || (sh && Sprites.ready(look, false) && [look, false])
      || (look !== c.sp && Sprites.ready(c.sp, sh) && [c.sp, sh]) || [look, sh];
    const G = EX.view.gimmick, up = G.lift(c, t);   // up: 커진 만큼 머리 위 표시를 올린다
    G.under(Dn.ctx, c, t, cx, cy);
    G.scaled(Dn.ctx, c, t, cx, cy, (x, y) => Sprites.draw(Dn.ctx, look, anim, c.dir, at, loop, x, y, alpha, flash, sh));
    G.over(Dn.ctx, c, t, cx, cy - up);
    if (c.shiny && !c.dead && Math.floor(t / 180 + c.id * 10) % 6 === 0) T.dots(Dn.ctx, T.STAR, cx - 10, cy - 12, '#fff6a0');
    if (c.ally && !c.dead) T.dots(Dn.ctx, T.ALLY, cx, cy - 18 - up, '#66ccff');
    if (!c.dead && !c.boss && (c.player || c.ally || c.hp < c.maxhp)) {   // 리더·동료는 늘, 적은 다쳤을 때만. 보스는 보여 주지 않는다 (원작)
      hpBar(cx, cy + up + 10, Dn.shownHp(c, t) / c.maxhp);
    }
    if (c.npc && c.mission) T.text(Dn.ctx, 'SOS', cx, cy - 18, { color: '#ffe066' });
    if (c.shopkeeper) T.text(Dn.ctx, L('상점', 'Shop'), cx, cy - 20, { color: '#ffe066' });
    if (c.storeman) T.text(Dn.ctx, L('창고', 'Storage'), cx, cy - 36, { color: '#ffe066' });
    if (c.outlaw) T.text(Dn.ctx, 'WANTED', cx, cy - 20, { color: '#ff6a6a' });
    // 머리 위 표시: 상태 이상 · 랭크 업(칼) · 랭크 다운(화살표) · 벽(방패) · HP 적음(느낌표, 우리 편만). 여러 개면 원작처럼 번갈아 (얼음은 늘 덮는다)
    if (!c.dead) {
      const marks = []; cy -= up;
      if (c.status === 'frz') Gfx.drawStatus(Dn.ctx, 'frz', cx, cy, t, c.id); else if (c.status) marks.push(c.status);
      const st = Object.values(c.stages || {});
      if (st.some(v => v > 0)) marks.push('up');
      if (st.some(v => v < 0) || Object.keys(c.statMuls || {}).length) marks.push('down');
      if (c.reflectT || c.screenT) marks.push('wall');
      if ((c.player || c.ally) && c.hp > 0 && c.hp <= c.maxhp / 4) marks.push('low');
      const mk = marks.length ? marks[Math.floor((t + (c.id || 0) * 97) / 1400) % marks.length] : null;
      if (mk && !Gfx.drawStatus(Dn.ctx, mk, cx, cy, t, c.id)) {   // 그림이 없으면 (마비 등) 글자로
        const ic = { psn: '☠', brn: '🔥', par: '⚡', slp: 'z', cnf: '?', up: '▲', down: '▼', wall: '🛡', low: '!' }[mk];
        if (ic) { Dn.ctx.font = '9px sans-serif'; Dn.ctx.textAlign = 'center'; Dn.ctx.fillStyle = '#fff'; Dn.ctx.fillText(ic, cx + 9, cy - 10); }
      }
    }
  }

  // 화면 세로 중심 (캔버스 좌표). 휴대폰은 위의 상태 창과 아래 메시지 창이 화면을 가리므로, 그 사이 보이는 곳의 가운데에 캐릭터를 둔다
  const narrowMQ = matchMedia('(max-width: 800px)');
  let camCYv = null, camCYat = -1e9;
  function camCY(H) {
    // 휴대폰 가로 화면: 아래쪽에 기술·메시지·패드가 겹치므로 캐릭터를 조금 위에 둔다
    if (document.body.classList.contains('phone-land')) { if (Dn.mini.style.top) Dn.mini.style.top = ''; return Math.round(H * 0.42); }
    if (!narrowMQ.matches) { if (Dn.mini.style.top) Dn.mini.style.top = ''; return H / 2; }
    const n = performance.now();
    if (n - camCYat > 250) {
      camCYat = n; camCYv = null;
      const cr = Dn.canvas.getBoundingClientRect(), hud = document.getElementById('hud').getBoundingClientRect(), lg = document.getElementById('log').getBoundingClientRect();
      if (cr.height > 0) {
        const top = Math.max(0, hud.bottom - cr.top), bot = Math.min(cr.height, lg.top - cr.top);
        if (bot - top > 60) camCYv = (top + bot) / 2 * H / cr.height;
        Dn.mini.style.top = Math.max(8, Math.round(hud.bottom - cr.top + 6)) + 'px';   // 미니맵은 상태 창 바로 아래 오른쪽
      }
    }
    return camCYv ?? H / 2;
  }

  // 바닥에 있는 것: 계단, 가게 카펫, 함정, 물건
  function drawGround(ox, oy) {
    // 계단
    const s = Dn.D.stairs;
    if (!Dn.D.stairsHidden && Dn.D.explored[Dn.idx(s.x, s.y)]) {
      const sx = s.x * TILE - ox, sy = s.y * TILE - oy;
      if (!Gfx.drawStairs(Dn.ctx, Dn.STAIRS_UP.has(Dn.D.dg.id), sx, sy)) {   // 원작 계단 그림 (탑·산은 올라가는 계단). 못 받았으면 직접 그린 계단
        Dn.ctx.fillStyle = '#1b1b2a'; Dn.ctx.fillRect(sx + 2, sy + 2, TILE - 4, TILE - 4);
        Dn.ctx.fillStyle = '#e8e2c8';
        for (let k = 0; k < 4; k++) Dn.ctx.fillRect(sx + 4 + k * 2, sy + 5 + k * 4, TILE - 8 - k * 4, 2);
      }
    }
    Dn.ctx.textAlign = 'center'; Dn.ctx.textBaseline = 'middle';
    // 상점 카펫
    if (Dn.D.shop) for (const i of Dn.D.shop.tiles) {
      if (!Dn.D.explored[i]) continue;
      const x = (i % Dn.D.w) * TILE - ox, y = ((i / Dn.D.w) | 0) * TILE - oy;
      Dn.ctx.fillStyle = 'rgba(150,40,60,0.55)'; Dn.ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
      Dn.ctx.strokeStyle = 'rgba(255,215,120,0.6)'; Dn.ctx.strokeRect(x + 3.5, y + 3.5, TILE - 7, TILE - 7);
    }
    // 함정
    for (const tr of Dn.D.traps) {
      if (!tr.seen || !Dn.D.explored[Dn.idx(tr.x, tr.y)]) continue;
      const x = tr.x * TILE - ox, y = tr.y * TILE - oy;
      if (Gfx.drawTrap(Dn.ctx, tr.kind, x, y)) continue;   // 원작 함정 그림 (없으면 아래 이모지)
      Dn.ctx.fillStyle = 'rgba(20,10,30,0.7)'; Dn.ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 6);
      Dn.ctx.font = '11px sans-serif'; Dn.ctx.fillStyle = '#fff'; Dn.ctx.fillText(TRAPS[tr.kind].icon, x + TILE / 2, y + TILE / 2 + 1);
    }
    // 아이템
    for (const it of Dn.D.items) {
      if (!Dn.D.explored[Dn.idx(it.x, it.y)]) continue;
      const cx = it.x * TILE + TILE / 2 - ox, cy = it.y * TILE + TILE / 2 - oy;
      if (Gfx.drawItem(Dn.ctx, it, cx, cy)) {}   // 원작 아이템 그림 (없는 아이템·못 불러왔으면 아래 이모지)
      else if (it.money) {
        Dn.ctx.fillStyle = '#f5c542'; Dn.ctx.beginPath(); Dn.ctx.arc(cx, cy, 5, 0, 7); Dn.ctx.fill();
        Dn.ctx.fillStyle = '#b8860b'; Dn.ctx.beginPath(); Dn.ctx.arc(cx + 3, cy + 3, 4, 0, 7); Dn.ctx.fill();
      } else { Dn.ctx.font = '13px sans-serif'; Dn.ctx.fillText(ITEMS[it.id].icon, cx, cy + 1); }
      if (it.price) T.text(Dn.ctx, '₽' + it.price, cx, cy + 9, { color: '#ffe066', bold: false });
    }
  }
  // 캔버스는 화면의 실제 픽셀 수만큼 만들고, 좌표만 도트 단위로 쓴다: 도트 그림은 정수배로, 글자·체력바·이펙트는 화면 해상도 그대로
  function fitView(scale) {
    const wrap = Dn.canvas.parentElement, dpr = window.devicePixelRatio || 1, k = Math.max(1, Math.round(scale * dpr));
    const w = Math.ceil(wrap.clientWidth * dpr / k), h = Math.ceil(wrap.clientHeight * dpr / k);
    if (Dn.canvas.width !== w * k || Dn.canvas.height !== h * k || Dn.view.k !== k || Dn.view.dpr !== dpr) {
      Dn.canvas.width = w * k; Dn.canvas.height = h * k;
      Dn.canvas.style.width = `${w * k / dpr}px`; Dn.canvas.style.height = `${h * k / dpr}px`;
      Dn.view = { w, h, k, dpr };
    }
    Dn.ctx.setTransform(k, 0, 0, k, 0, 0); Dn.ctx.imageSmoothingEnabled = false;
    return Dn.view;
  }
  function render() {
    Dn.rafId = requestAnimationFrame(render);
    if (!Dn.D) return;
    const t = Dn.now();
    const wrap = Dn.canvas.parentElement;
    // 게임 화면 확대 배율: 설정에서 고를 수 있다 (v0.89, 자동은 넓은 화면 3배·그 밖 2배)
    const vs = +Game.save.settings.viewScale || 0;
    const scale = vs || (wrap.clientWidth >= 1000 && wrap.clientHeight >= 620 ? 3 : 2);
    const { w: W, h: H } = fitView(scale);
    const p = Dn.P(), pv = vpos(p, t);
    const ox = Math.round(pv.x * TILE + TILE / 2 - W / 2), oy = Math.round(pv.y * TILE + TILE / 2 - camCY(H));
    Dn.ctx.fillStyle = '#000'; Dn.ctx.fillRect(0, 0, W, H);
    Dn.ctx.drawImage(Dn.D.mapCanvas, -ox, -oy);
    drawTerrain(t, pv, ox, oy, W, H);
    // 안개: 지금 안 보이는 곳은 어둡게, 안 가 본 곳은 더 어둡게 (적·아이템·계단은 가 보기 전에는 그리지 않는다)
    const unseenFog = Game.save.settings.hideUnexplored ? '#000' : 'rgba(0,0,0,0.72)';
    const x0 = Math.max(0, Math.floor(ox / TILE)), y0 = Math.max(0, Math.floor(oy / TILE));
    const x1 = Math.min(Dn.D.w - 1, Math.ceil((ox + W) / TILE)), y1 = Math.min(Dn.D.h - 1, Math.ceil((oy + H) / TILE));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = Dn.idx(x, y);
      if (!Dn.D.explored[i]) { Dn.ctx.fillStyle = unseenFog; Dn.ctx.fillRect(x * TILE - ox, y * TILE - oy, TILE, TILE); }   // 안 가 본 곳: 반투명 (v0.100, 설정에서 완전히 가릴 수 있다)
      else if (!Dn.D.visible[i]) { Dn.ctx.fillStyle = 'rgba(0,0,0,0.45)'; Dn.ctx.fillRect(x * TILE - ox, y * TILE - oy, TILE, TILE); }
    }
    // 바깥 영역
    if (ox < 0) { Dn.ctx.fillStyle = '#000'; Dn.ctx.fillRect(0, 0, -ox, H); }
    if (oy < 0) { Dn.ctx.fillStyle = '#000'; Dn.ctx.fillRect(0, 0, W, -oy); }
    drawGround(ox, oy);
    // 방향 전환 중 (v0.101): 리더 둘레에 격자를 깔고 바라보는 칸을 표시 (키보드 Shift·컨트롤러·터치 ↻)
    const turning = Dn.turnHeld.size || Dn.turnSrc.size;
    if (turning) drawTurnGrid(p, t, ox, oy);
    // 포켓몬
    const list = [...Dn.D.mons.filter(m => Dn.seen(m) || (m.tween && t < m.tween.start + m.tween.dur && Dn.D.visible[Dn.idx(m.tween.fx, m.tween.fy)])), ...Dn.D.corpses, p];
    list.sort((a, b) => vpos(a, t).y - vpos(b, t).y);
    for (const c of list) if (c.hp > 0 || c.dead || c.player) drawCreature(c, t, ox, oy);
    Dn.D.corpses = Dn.D.corpses.filter(c => t < c.deadAt + 400);
    // 이펙트
    for (const f of Dn.D.fx) {
      if (t < f.at) continue;
      const k = (t - f.at) / f.dur; if (k > 1) continue;
      if (f.kind === 'proj') {
        const x = (f.x0 + (f.x1 - f.x0) * k) * TILE + TILE / 2 - ox, y = (f.y0 + (f.y1 - f.y0) * k) * TILE + TILE / 2 - oy;
        if (f.icon) { Dn.ctx.font = '12px sans-serif'; Dn.ctx.fillText(f.icon, x, y); }
        else { Dn.ctx.fillStyle = f.color; Dn.ctx.beginPath(); Dn.ctx.arc(x, y - 4, 4, 0, 7); Dn.ctx.fill(); Dn.ctx.fillStyle = '#fff'; Dn.ctx.beginPath(); Dn.ctx.arc(x, y - 4, 2, 0, 7); Dn.ctx.fill(); }
      } else if (f.kind === 'ring') {
        Dn.ctx.strokeStyle = f.color; Dn.ctx.globalAlpha = 1 - k; Dn.ctx.lineWidth = 3;
        Dn.ctx.beginPath(); Dn.ctx.arc(f.x * TILE + TILE / 2 - ox, f.y * TILE + TILE / 2 - oy, 6 + k * 60, 0, 7); Dn.ctx.stroke(); Dn.ctx.globalAlpha = 1;
      } else if (f.kind !== 'levelup') MoveFx.draw(Dn.ctx, f, t, k, ox, oy);   // 기술 이펙트 (그림 시트·번쩍임)
    }
    EX.view.weatherFx.sky(Dn.ctx, weatherRaw(), t, W, H);
    EX.view.levelUp.draw(Dn.ctx, Dn.D.fx, t, c => { const v = vpos(c, t); return { x: v.x * TILE + TILE / 2 - ox, y: v.y * TILE + TILE / 2 - oy, up: EX.view.gimmick.lift(c, t), size: 1 + Dn.BD.r(c) }; });
    Dn.D.fx = Dn.D.fx.filter(f => t < f.at + f.dur);
    // 데미지 숫자
    for (const pp of Dn.D.popups) {
      if (t < pp.at) continue;
      const k = (t - pp.at) / 750;
      const x = pp.x * TILE + TILE / 2 - ox, y = pp.y * TILE - oy - k * 14;
      Dn.ctx.globalAlpha = clamp((1 - k) * 4, 0, 1);   // 끝에서만 옅어진다
      T.text(Dn.ctx, pp.text, x, y, { size: { big: 'big', small: 'mark' }[pp.size] || 'hit', color: pp.color });
      Dn.ctx.globalAlpha = 1;
    }
    Dn.D.popups = Dn.D.popups.filter(pp => t < pp.at + 750);
    if (Dn.D.say && !EX.view.bubble.draw(Dn.ctx, Dn.D.say, t, ox, oy, W, Dn.P())) Dn.D.say = null;
    Dn.drawMini();
    Dn.updateHud(t);
  }

  // 필드와 날씨의 바닥 그림: 지도 바로 위에 깐다 (안개·물건·포켓몬은 그 위에 그려진다). 필드가 퍼지기 시작하는 곳은 리더의 자리
  const terrainState = { tile: TILE, ground: (x, y) => Dn.floorAt(x, y) };
  function drawTerrain(t, pv, ox, oy, W, H) {
    const s = terrainState;
    s.key = Dn.D; s.kind = Dn.D.terrain; s.w = Dn.D.w; s.h = Dn.D.h; s.cx = pv.x * TILE + TILE / 2; s.cy = pv.y * TILE + TILE / 2;
    EX.view.terrainFx.draw(Dn.ctx, s, t, ox, oy, W, H);
    EX.view.weatherFx.ground(Dn.ctx, s, weatherRaw(), t, ox, oy, W, H);
  }
  function showFloorBanner(text) {
    const b = document.getElementById('floor-banner');
    b.textContent = text; b.classList.add('show');
    clearTimeout(Dn.bannerTimer);
    Dn.bannerTimer = setTimeout(() => b.classList.remove('show'), 1100);
    Dn.T.busyUntil = Dn.now() + 500;
  }
  const TURN_GRID_R = 2;        // 격자 반경 (칸)
  function drawTurnGrid(p, t, ox, oy) {
    const v = vpos(p, t), [dx, dy] = DIRS[p.dir].map(k => k * (1 + Dn.BD.r(p))), reach = TURN_GRID_R + Dn.BD.r(p);
    Dn.ctx.save();
    for (let yy = -reach; yy <= reach; yy++) for (let xx = -reach; xx <= reach; xx++) {
      const gx = p.x + xx, gy = p.y + yy, front = xx === dx && yy === dy;
      if (!Dn.openAt(gx, gy) && !front) continue;   // 바라보는 칸은 벽이어도 표시 (어느 쪽을 보는지 알 수 있게)
      const sx = Math.round((v.x + xx) * TILE - ox), sy = Math.round((v.y + yy) * TILE - oy);
      if (front) { Dn.ctx.fillStyle = 'rgba(255,70,40,0.38)'; Dn.ctx.fillRect(sx, sy, TILE, TILE); }
      Dn.ctx.strokeStyle = front ? '#ffffff' : 'rgba(255,255,255,0.4)'; Dn.ctx.lineWidth = front ? 2 : 1;
      Dn.ctx.strokeRect(sx + (front ? 1 : 0.5), sy + (front ? 1 : 0.5), TILE - (front ? 2 : 1), TILE - (front ? 2 : 1));
    }
    Dn.ctx.restore();
  }

  Dn.hear('map', buildMapCanvas); Dn.hear('floor', showFloorBanner);
  Object.assign(Dn, { buildMapCanvas, vpos, camCY, render });
})(EX.dungeon);
