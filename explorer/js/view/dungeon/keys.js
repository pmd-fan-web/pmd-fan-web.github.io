// 던전 화면: 키보드와 누르기, 조사
'use strict';

(Dn => {
  // 대기 중인 프롬프트 / 자동 행동 (렌더와 분리해서 탭이 가려져도 진행)
  function logicTick() {
    if (!Dn.D || Dn.busy() || UI.isOpen()) return;
    if (Dn.D.prompts.length) Dn.D.prompts.shift()();
    else if (Dn.D.auto) Dn.autoTick();
    else if (Dn.pendingKey) { const k = Dn.pendingKey; Dn.pendingKey = null; handleKey(k); }
    else if (heldMove.size && !turnHeld.size && !moveTimer && performance.now() - moveHeldAt >= HOLD_WALK_MS) { const d = heldDir(); if (d != null) handleKey({ dir: d }); }   // 방향 키를 누르고 있으면 걷기가 끝나는 대로 다음 칸 (OS 키 반복을 기다리지 않는다)
  }

  // ───────────────────────── 입력 ─────────────────────────
  // 상하좌우 키를 누르면 잠깐(DIAG_WAIT) 기다렸다가 움직인다: 그 사이 다른 방향 키가 눌리면 대각선 (두 키를 동시에 누르기 쉽게)
  const DIAG_WAIT = 50;
  // 키보드 이동 (v0.102 보강): 누르고 있으면 HOLD_WALK_MS 뒤부터는 걷는 연출이 끝나는 대로 바로 다음 칸 (예전에는 OS 키 반복 지연(약 0.5초)만큼 멈칫했다)
  const HOLD_WALK_MS = 180;
  let moveHeldAt = 0;
  const heldMove = new Map();   // 눌려 있는 상하좌우 키 → 방향
  const turnHeld = new Set();   // 눌려 있는 '방향만 바꾸기' 키 (기본 Shift)
  const turnSrc = new Set();    // 방향 전환 중인 다른 조작 (dpad·vp: 터치 ↻, gp: 컨트롤러) — 격자를 보여 준다
  let moveTimer = null, moveFallback = null;
  const keyAct = code => keyActionMap((Game.save && Game.save.settings && Game.save.settings.keys) || {})[code];
  function heldDir() {
    let dx = 0, dy = 0;
    for (const d of heldMove.values()) { dx += DIRS[d][0]; dy += DIRS[d][1]; }
    dx = Math.sign(dx); dy = Math.sign(dy);
    return dx || dy ? dirIndex(dx, dy) : null;
  }
  function sendKey(k) { if (!Dn.D) return; if (Dn.busy()) Dn.pendingKey = k; else handleKey(k); }
  function onKeyDown(e) {
    if (!Dn.D) return;
    // 키로 연 창은 같은 키를 다시 누르면 닫는다 (v1.10). 그 창에서 더 연 창(가방의 아이템 메뉴 등)도 함께
    if (Dn.winKey && Dn.winKey.m && !Dn.winKey.m.el.isConnected) Dn.winKey = null;   // 그 키로 연 창이 이미 닫혔다 (Esc·✕ 등)
    if (Dn.winKey && UI.isOpen() && UI.top() !== Dn.winKey.before && keyAct(e.code) === Dn.winKey.a && !e.ctrlKey && !e.metaKey && !e.altKey) {
      while (UI.isOpen() && UI.top() !== Dn.winKey.before && !UI.top().opts.sticky) UI.close(UI.top());
      Dn.winKey = null; e.preventDefault(); return;
    }
    if (UI.key(e)) return;
    // Ctrl·Alt 조합은 브라우저 단축키로 둔다 (Ctrl+W 등)
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (Dn.bigMap) { Dn.toggleMap(false); e.preventDefault(); return; }
    if (Dn.D.auto) { Dn.stopAuto(); e.preventDefault(); return; }
    const a = keyAct(e.code);
    if (a === 'turn') { turnHeld.add(e.code); e.preventDefault(); return; }
    // 방향만 바꾸기 키를 누른 채로: 눌려 있는 방향 키를 합쳐 바로 돌아본다 (두 키면 대각선, 돌아보기는 턴을 쓰지 않는다)
    if (['up', 'down', 'left', 'right'].includes(a) && turnHeld.size) {
      e.preventDefault();
      heldMove.set(e.code, MOVE_ACTION_DIR[a]);
      sendKey({ dir: heldDir() ?? MOVE_ACTION_DIR[a], turn: true });
      return;
    }
    if (['up', 'down', 'left', 'right'].includes(a)) {
      e.preventDefault();
      if (e.repeat) return;   // 누르고 있는 동안은 logicTick이 걷는다
      if (!heldMove.size) moveHeldAt = performance.now();
      heldMove.set(e.code, MOVE_ACTION_DIR[a]);
      if (heldMove.size >= 2) { clearTimeout(moveTimer); moveTimer = null; sendKey({ dir: heldDir() ?? MOVE_ACTION_DIR[a] }); return; }
      clearTimeout(moveTimer); moveFallback = MOVE_ACTION_DIR[a];
      moveTimer = setTimeout(() => { moveTimer = null; sendKey({ dir: heldDir() ?? moveFallback }); }, DIAG_WAIT);
      return;
    }
    // 대각선 키(Q·E·Z·C·숫자패드 등, v0.102 보강): 상하좌우처럼 누르고 있으면 바로 이어서 걷는다 (기다리지 않고 바로 첫 칸)
    if (['upleft', 'upright', 'downleft', 'downright'].includes(a) && !turnHeld.size) {
      e.preventDefault();
      if (e.repeat) return;
      if (!heldMove.size) moveHeldAt = performance.now();
      heldMove.set(e.code, MOVE_ACTION_DIR[a]);
      clearTimeout(moveTimer); moveTimer = null;
      sendKey({ dir: heldDir() ?? MOVE_ACTION_DIR[a] }); return;
    }
    const k = { code: e.code, shift: e.shiftKey, turn: turnHeld.size > 0, key: e.key };
    if (Dn.busy()) { Dn.pendingKey = k; e.preventDefault(); return; }
    if (handleKey(k)) e.preventDefault();
  }
  function onKeyUp(e) { heldMove.delete(e.code); turnHeld.delete(e.code); }
  // 창을 여는 키: 다시 누르면 닫는다 (onKeyDown). before = 그 키를 누르기 전 맨 위의 창
  const WIN_KEY_ACTS = new Set(['bag', 'party', 'missions', 'status', 'log', 'help', 'menu', 'dginfo', 'quick']);
  Dn.winKey = null;
  function handleKey(k) {
    if (!Dn.D || Dn.D.dead) return false;
    const a = k.dir != null ? null : keyAct(k.code);
    if (WIN_KEY_ACTS.has(a)) {   // m: 그 키로 열린 창 (열리고 나서 적어 둔다)
      const w = Dn.winKey = { a, before: UI.top() };
      setTimeout(() => { if (Dn.winKey === w && UI.top() !== w.before) w.m = UI.top(); }, 0);
    }
    const dir = k.dir != null ? k.dir : MOVE_ACTION_DIR[a];
    if (dir != null) {
      // 방향만 바꾸기 키(기본 Shift)+방향: 제자리에서 방향만 바꾼다
      if (k.turn) Dn.act({ t: 'face', dir });
      else Dn.act({ t: 'move', dir });
      return true;
    }
    if (k.key === '>') { tryStairs(); return true; }
    switch (a) {
      case 'attack': Dn.act({ t: 'attack' }); return true;
      case 'skill1': case 'skill2': case 'skill3': case 'skill4': {
        const slot = +a.slice(5) - 1;
        if (k.shift) { const m = Dn.P().moves[slot]; if (m) showMoveInfo(m.id, m.pp, m.max, Dn.P().mon); }
        else Dn.act({ t: 'skill', slot });
        return true;
      }
      case 'auto': Dn.startAuto('explore'); return true;
      case 'party': Dn.partyMenu(); return true;
      case 'fight': Dn.startAuto('fight'); return true;
      case 'rest': Dn.startAuto('rest'); return true;
      case 'wait': Dn.act({ t: 'wait' }); return true;
      case 'stairs': tryStairs(); return true;
      case 'bag': Dn.openBag(); return true;
      case 'menu': Game.dungeonMenu(); return true;
      case 'dginfo': Game.dungeonMenu('info'); return true;
      case 'help': Dn.showHelp(); return true;
      case 'missions': Game.showMissions(); return true;
      case 'map': Dn.toggleMap(true); return true;
      case 'look': toggleLook(); return true;
      case 'quick': Dn.quickUse(); return true;
      case 'gimmick': Dn.useGimmick(); return true;
      case 'status': Dn.showStatus(); return true;
      case 'log': Dn.showLog(); return true;
    }
    return false;
  }
  function tryStairs() {
    const p = Dn.P();
    if (Dn.D.stairsHidden) Dn.log(L('보스를 쓰러뜨려야 계단이 나타난다!', 'Defeat the boss to reveal the stairs!'), Dn.now());
    else if (Dn.onStairs(p)) Dn.stairsPrompt();
    else if (Dn.D.explored[Dn.idx(Dn.D.stairs.x, Dn.D.stairs.y)]) Dn.startAuto('travel', { x: Dn.D.stairs.x, y: Dn.D.stairs.y, toStairs: true });
    else Dn.log(L('아직 계단을 찾지 못했다.', "You haven't found the stairs yet."), Dn.now());
  }
  function onClick(e) {
    if (!Dn.D || UI.isOpen() || Dn.D.dead) return;
    if (Dn.D.lookNext) { Dn.D.lookNext = false; updateLookBtn(); lookAt(e); return; }
    if (Dn.D.auto) { Dn.stopAuto(); return; }
    const rect = Dn.canvas.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * Dn.view.w / rect.width, sy = (e.clientY - rect.top) * Dn.view.h / rect.height;
    const t = Dn.now(), p = Dn.P(), pv = Dn.vpos(p, t);
    const ox = Math.round(pv.x * TILE + TILE / 2 - Dn.view.w / 2), oy = Math.round(pv.y * TILE + TILE / 2 - Dn.camCY(Dn.view.h));
    const tx = Math.floor((sx + ox) / TILE), ty = Math.floor((sy + oy) / TILE);
    if (!Dn.inb(tx, ty)) return;
    const [dx, dy] = Dn.BD.vec(p, { x: tx, y: ty });
    if (dx === 0 && dy === 0) { if (!Dn.D.stairsHidden && Dn.onStairs(p)) Dn.stairsPrompt(); else Dn.act({ t: 'wait' }); return; }
    if (Math.max(Math.abs(dx), Math.abs(dy)) === 1) { Dn.act({ t: 'move', dir: dirIndex(dx, dy) }); return; }
    if (!Dn.D.explored[Dn.idx(tx, ty)] || !Dn.floorAt(tx, ty)) return;
    Dn.startAuto('travel', { x: tx, y: ty });
  }
  // 화면 좌표 → 칸
  function tileFromEvent(e) {
    const rect = Dn.canvas.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * Dn.view.w / rect.width, sy = (e.clientY - rect.top) * Dn.view.h / rect.height;
    const p = Dn.P(), pv = Dn.vpos(p, Dn.now());
    const ox = Math.round(pv.x * TILE + TILE / 2 - Dn.view.w / 2), oy = Math.round(pv.y * TILE + TILE / 2 - Dn.camCY(Dn.view.h));
    return { x: Math.floor((sx + ox) / TILE), y: Math.floor((sy + oy) / TILE) };
  }
  // 조사: 지금 보이는 포켓몬 목록 (화면 밖이라도 보이는 곳이면. 보스방의 보스 등) + 칸을 눌러 조사하기
  function toggleLook() {
    if (!Dn.D) return;
    if (Dn.D.lookNext) { Dn.D.lookNext = false; updateLookBtn(); return; }
    const p = Dn.P(), dist = c => Math.max(Math.abs(c.x - p.x), Math.abs(c.y - p.y));
    const foes = Dn.D.mons.filter(c => c.hp > 0 && !c.dead && !c.ally && Dn.seen(c)).sort((a, b) => !!b.boss - !!a.boss || dist(a) - dist(b));
    const mine = [p, ...Dn.allies()];
    UI.open({
      title: L('조사', 'Look'), wide: true,
      html: `<h3>${L('보이는 포켓몬', 'Pokémon in sight')} <span class="dim">(${foes.length})</span></h3>${foes.map(Dn.creatureInfo).join('') || `<p class="dim">${L('지금 보이는 포켓몬이 없다.', 'No Pokémon in sight.')}</p>`}
        <h3>${L('탐험대', 'Your team')}</h3>${mine.map(Dn.creatureInfo).join('')}
        <p class="dim">${L('아이템·함정·바닥은 "칸 고르기"를 누른 뒤 화면의 칸을 누르면 조사할 수 있어요. (우클릭으로도 조사)', 'To look at items, traps or the floor, press "Pick a tile" and tap a tile on screen. (Right-click works too)')}</p>`,
      choices: [{ label: L('칸 고르기 (화면의 칸을 눌러 조사)', 'Pick a tile (tap a tile to look)'), fn: () => { Dn.D.lookNext = true; updateLookBtn(); Dn.log(L('조사할 칸을 누르세요.', 'Tap a tile to look at.'), Dn.now()); } }, { label: L('닫기', 'Close'), fn: () => {} }],
    });
  }
  function updateLookBtn() { document.querySelector('#actions [data-k=look]')?.classList.toggle('on', !!(Dn.D && Dn.D.lookNext)); }
  function lookAt(e) {
    const { x, y } = tileFromEvent(e);
    if (!Dn.inb(x, y) || !Dn.D.explored[Dn.idx(x, y)]) { UI.alert(L('조사', 'Look'), L('<p>아직 가 보지 않은 곳이라 알 수 없다.</p>', "<p>You haven't been there, so you can't tell.</p>")); return; }
    const vis = Dn.D.visible[Dn.idx(x, y)], rows = [];
    const c = vis ? Dn.creatureAt(x, y) : null;
    if (c) rows.push(Dn.creatureInfo(c));
    const it = Dn.itemAt(x, y);
    if (it && (vis || Dn.D.radar)) rows.push(it.money ? `<p>💰 ${it.money} ${L('포켓', 'Poké')}</p>` : it.id === 'quest' ? `<p>${L('의뢰품', 'Requested item')}</p>` : `<p>${ITEMS[it.id].icon} <b>${esc(ITEMS[it.id].n)}</b>${it.n > 1 ? ' ×' + it.n : ''}${it.price ? ` <span class="dim">(${L('상품', 'for sale')} ₽${it.price})</span>` : ''}<br><span class="dim">${esc(ITEMS[it.id].d)}</span></p>`);
    const tr = Dn.trapAt(x, y);
    if (tr && tr.seen) rows.push(`<p>${TRAPS[tr.kind].icon} <b>${esc(TRAPS[tr.kind].n)}</b><br><span class="dim">${esc(TRAPS[tr.kind].d)}</span></p>`);
    if (!Dn.D.stairsHidden && Dn.D.stairs.x === x && Dn.D.stairs.y === y) rows.push(L('<p>다음 층으로 가는 계단</p>', '<p>Stairs to the next floor</p>'));
    if (Dn.liquidAt(x, y)) rows.push(L(`<p>${LIQUIDS[Dn.liquidAt(x, y)].icon} ${LIQUIDS[Dn.liquidAt(x, y)].n} 웅덩이다. (${Dn.liquidAt(x, y) === 2 ? '물' : '불꽃'} 타입·비행 타입·부유 특성만 들어갈 수 있다)</p>`, `<p>${LIQUIDS[Dn.liquidAt(x, y)].icon} A pool of ${LIQUIDS[Dn.liquidAt(x, y)].n}. (Only ${Dn.liquidAt(x, y) === 2 ? 'Water' : 'Fire'} types, Flying types and Levitate can enter)</p>`));
    else if (!Dn.floorAt(x, y)) rows.push(L('<p>벽이다.</p>', "<p>It's a wall.</p>"));
    UI.alert(L('조사', 'Look'), rows.join('') || `<p>${L('아무것도 없다.', 'Nothing here.')}${vis ? '' : ` <span class="dim">${L('(지금은 보이지 않는 곳)', '(not in sight now)')}</span>`}</p>`);
  }

  Object.assign(Dn, { logicTick, heldMove, turnHeld, turnSrc, onKeyDown, onKeyUp, tryStairs, onClick, toggleLook, lookAt });
})(EX.dungeon);
