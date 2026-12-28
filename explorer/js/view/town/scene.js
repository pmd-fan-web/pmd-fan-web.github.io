// 거점 화면: 큰 그림. 던전 방 하나에 우리 포켓몬이 서 있다 (동료 화면)
// 방은 한 번만 그려 두고 매 프레임에는 포켓몬만 다시 그린다. 그림이 화면에서 사라지면 멈춘다
'use strict';

(Tw => {
  const W = 21, H = 17, ROOM = { x: 7, y: 6, w: 7, h: 5 }, PATH = { x: 11, w: 2 };   // 칸 단위
  let raf = 0, now = null, room = null, roomOf = '';

  function tiles() {
    const t = new Uint8Array(W * H), inside = (x, y) => x >= ROOM.x && x < ROOM.x + ROOM.w && y >= ROOM.y && y < ROOM.y + ROOM.h;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inside(x, y) || (y < ROOM.y && x >= PATH.x && x < PATH.x + PATH.w)) t[y * W + x] = 1;
    return t;
  }
  function roomFor(dg) {
    const set = Tw.save.settings, key = `${dg.id}:${set.origTiles}:${set.useTileset}`;
    if (key === roomOf && room) return room;
    const D = { w: W, h: H, tiles: tiles(), dg }, draw = () => { if (roomOf === key) room = Tiles.build(D, draw); };
    roomOf = key; draw();
    return room;
  }
  // 어느 던전의 방인가: 설정에서 고른 곳, 없으면 지금 목표, 목표도 없으면 첫 던전
  function sceneDungeon() {
    const goal = EX.systems.quests.goal(Tw.save);
    return dungeonById(Tw.save.settings.townBg) || (goal && dungeonById(goal.dg)) || DUNGEONS[0];
  }
  // 도트 한 칸을 화면 몇 칸으로: 늘 정수라 번지지 않는다
  const zoom = cw => (cw >= 200 ? 4 : 3);

  function frame(t) {
    raf = 0;
    if (!now || !now.el.isConnected || !now.el.offsetParent) return;
    raf = requestAnimationFrame(frame);
    const { el, mon, dg } = now, cw = el.parentNode.clientWidth, ch = el.parentNode.clientHeight; if (!cw || !ch || document.hidden) return;
    const k = zoom(cw), w = Math.ceil(cw / k), h = Math.ceil(ch / k), g = el.getContext('2d');
    if (el.width !== w || el.height !== h) { el.width = w; el.height = h; el.style.width = `${w * k}px`; el.style.height = `${h * k}px`; g.imageSmoothingEnabled = false; }
    const mx = Math.round(w / 2), my = Math.round(h * 0.6);
    g.fillStyle = dg.pal[0]; g.fillRect(0, 0, w, h);
    g.drawImage(roomFor(dg), mx - (ROOM.x + ROOM.w / 2) * TILE, my - (ROOM.y + ROOM.h / 2) * TILE);
    Sprites.draw(g, alwaysForm(mon) || mon.form || mon.sp, 'Idle', 0, t, true, mx, my + 4, 1, false, !!mon.shiny);
  }
  // 화면을 다시 그린 뒤에 부른다. canvas.scene 의 data-mon 에 적힌 개체를 세운다
  function showScene(box) {
    const el = box.querySelector('canvas.scene'), mon = el && Tw.mon(el.dataset.mon);
    now = mon ? { el, mon, dg: sceneDungeon() } : null;
    if (now && !raf) raf = requestAnimationFrame(frame);
  }
  const sceneHtml = id => `<div class="art"><canvas class="scene" data-mon="${id}" aria-hidden="true"></canvas></div>`;

  // 게임을 켠 처음 화면: 아무 포켓몬의 초상화
  const TITLE_FACES = 7;
  function titleFaces() { document.getElementById('title-deco').innerHTML = Array.from({ length: TITLE_FACES }, () => portraitImg(pick(SPECIES_IDS), 'deco')).join(''); }

  Object.assign(Tw, { titleFaces, showScene, sceneHtml });
})(EX.town);
