// 던전 화면: 터치 조이스틱·단추와 그 행동
'use strict';

(Dn => {
  // 아래 버튼·조이스틱 행동 메뉴가 함께 쓰는 행동
  function runAction(k) {
    if (!Dn.D) return;
    if (Dn.D.auto) Dn.stopAuto();
    if (Dn.busy() && k !== 'menu') return;
    ({ attack: () => Dn.act({ t: 'attack' }), explore: () => Dn.startAuto('explore'), fight: () => Dn.startAuto('fight'), tactic: Dn.partyMenu, rest: () => Dn.startAuto('rest'),
      wait: () => Dn.act({ t: 'wait' }), stairs: Dn.tryStairs, bag: Dn.openBag, menu: () => Game.dungeonMenu(), dginfo: () => Game.dungeonMenu('info'), help: Dn.showHelp,
      mission: () => Game.showMissions(), map: () => Dn.toggleMap(), look: Dn.toggleLook, quick: Dn.quickUse, gimmick: Dn.useGimmick, padset: Dn.padSettings, gpguide: Dn.gamepadGuide, moveorder: Dn.moveOrder })[k]?.();
  }
  // 조이스틱 모드의 X: 아래 버튼들을 모은 행동 메뉴 (조이스틱 모드에서는 아래 버튼 줄을 숨긴다)
  const VP_MENU = L([['explore', '자동 탐색'], ['look', '조사'], ['bag', '가방'], ['quick', '⭐ 빠른사용'], ['gimmick', '배틀 기믹'], ['stairs', '계단'], ['wait', '⏳ 대기'], ['rest', '휴식'], ['map', '지도'],
    ['mission', '임무'], ['dginfo', '던전 정보'], ['tactic', '동료'], ['moveorder', '기술 순서'], ['padset', '조작'], ['gpguide', '컨트롤러'], ['menu', '메뉴']],
    [['explore', 'Auto-explore'], ['look', 'Look'], ['bag', 'Bag'], ['quick', '⭐ Quick use'], ['gimmick', 'Battle gimmick'], ['stairs', 'Stairs'], ['wait', '⏳ Wait'], ['rest', 'Rest'], ['map', 'Map'],
    ['mission', 'Missions'], ['dginfo', 'Dungeon info'], ['tactic', 'Team'], ['moveorder', 'Move order'], ['padset', 'Pad'], ['gpguide', 'Controller'], ['menu', 'Menu']]);
  function vpMenu(viaPad) {
    Dn.stopAuto();
    const onBtn = Object.values(vpSet().btns);   // ABXY에 둔 행동은 빼고 보여 준다 (조작·메뉴는 늘)
    const hasPad = navigator.getGamepads && [...navigator.getGamepads()].some(g => g && g.connected);
    const items = VP_MENU.filter(([k]) => k === 'gpguide' ? hasPad : k === 'padset' || k === 'menu' || !onBtn.includes(k));
    // 컨트롤러: 십자키로 고를 수 있게 목록으로
    if (viaPad) return UI.open({ title: L('행동', 'Actions'), choices: [...items.map(([k, n]) => ({ label: n, fn: () => setTimeout(() => runAction(k), 0) })), { label: L('닫기', 'Close'), fn: () => {} }] });
    UI.open({
      title: L('행동', 'Actions'), html: `<div class="vp-menu">${items.map(([k, n]) => `<button class="btn" data-vk="${k}">${n}</button>`).join('')}</div>`,
      onOpen: (box, m) => box.querySelectorAll('[data-vk]').forEach(b => b.onclick = () => { UI.close(m); setTimeout(() => runAction(b.dataset.vk), 0); }),
      choices: [{ label: L('닫기', 'Close'), fn: () => {} }],
    });
  }

  // 터치 화면용 방향 버튼: 누르고 있으면 계속 걷는다. 가운데 ↻를 누른 뒤 방향을 누르면 방향만 바꾼다
  function initPad() {
    const pad = document.getElementById('dpad'); if (!pad) return;
    let timer = null, dir = null, face = false;
    const faceBtn = pad.querySelector('[data-face]');
    const setFace = v => { face = v; faceBtn.classList.toggle('on', v); if (v) Dn.turnSrc.add('dpad'); else Dn.turnSrc.delete('dpad'); };
    const fire = () => {
      if (!Dn.D || Dn.D.dead || UI.isOpen() || Dn.bigMap || dir == null || Dn.busy()) return;
      if (face) { setFace(false); Dn.act({ t: 'face', dir }); stop(); return; }
      Dn.act({ t: 'move', dir });
    };
    const stop = () => { clearInterval(timer); timer = null; dir = null; pad.querySelectorAll('.held').forEach(b => b.classList.remove('held')); };
    pad.addEventListener('pointerdown', e => {
      const b = e.target.closest('button'); if (!b || !Dn.D) return;
      e.preventDefault();
      if (b.dataset.face != null) { setFace(!face); return; }
      if (Dn.D.auto) { Dn.stopAuto(); return; }
      if (Dn.bigMap) { Dn.toggleMap(false); return; }
      stop();
      dir = dirIndex(+b.dataset.dx, +b.dataset.dy);
      b.classList.add('held');
      fire();
      if (dir != null) timer = setInterval(fire, 40);   // 걷는 연출이 끝나는 대로 다음 칸
    });
    // 누른 채로 손가락을 옆 버튼으로 옮기면 방향이 바뀐다
    pad.addEventListener('pointermove', e => {
      if (dir == null) return;
      const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('#dpad button[data-dx]'); if (!b) return;
      const d = dirIndex(+b.dataset.dx, +b.dataset.dy);
      if (d !== dir) { pad.querySelectorAll('.held').forEach(x => x.classList.remove('held')); b.classList.add('held'); dir = d; }
    });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) pad.addEventListener(ev, stop);
    pad.addEventListener('contextmenu', e => e.preventDefault());
  }

  // ── 터치 화면 조이스틱·ABXY ──
  // 조이스틱: 끌면 8방향으로 걷는다 (누르고 있는 동안 계속). ↻를 누른 뒤 끌면 방향만 바꾼다
  // A 공격 (길게 누르면 정해 둔 순서대로 PP가 남은 기술) · B 자동 · X 메뉴 · Y 조사
  // 설정(⚙ 조작): 크기, 진동, A 길게 누르기 기술 순서, 끌어서 배치 (위치는 세로·가로 화면마다 따로)
  // ABXY에 둘 수 있는 행동: [버튼에 쓰는 짧은 이름, 설정 창의 이름]
  const VP_ACTS = L({ attack: ['공격', '공격 (길게 누르면 기술)'], explore: ['자동', '자동 탐색 (다시 누르면 멈춤)'], vpmenu: ['행동', '행동 메뉴'], look: ['조사', '조사'],
    stairs: ['계단', '계단'], quick: ['빠른', '⭐ 빠른사용'], gimmick: ['기믹', '배틀 기믹'], bag: ['가방', '가방'], wait: ['대기', '⏳ 대기'], rest: ['휴식', '휴식'],
    map: ['지도', '지도'], mission: ['임무', '임무'], dginfo: ['정보', '던전 정보'], tactic: ['동료', '동료'], menu: ['메뉴', '메뉴'] },
    { attack: ['Attack', 'Attack (hold for moves)'], explore: ['Auto', 'Auto-explore (press again to stop)'], vpmenu: ['Act', 'Action menu'], look: ['Look', 'Look'],
    stairs: ['Stairs', 'Stairs'], quick: ['Quick', '⭐ Quick use'], gimmick: ['Gimmick', 'Battle gimmick'], bag: ['Bag', 'Bag'], wait: ['Wait', '⏳ Wait'], rest: ['Rest', 'Rest'],
    map: ['Map', 'Map'], mission: ['Missions', 'Missions'], dginfo: ['Info', 'Dungeon info'], tactic: ['Team', 'Team'], menu: ['Menu', 'Menu'] });
  const VP_BTNS = { a: 'attack', b: 'explore', x: 'vpmenu', y: 'look' };
  const VP_DEFAULT = { js: 100, ab: 85, vib: true, order: [1, 2, 3, 4], btns: VP_BTNS };
  const VP_POS = { portrait: { js: [27, 52], abxy: [76, 52] }, landscape: { js: [16, 52], abxy: [84, 52] } };   // ↻(face)는 옮긴 적이 없으면 조이스틱 왼쪽 위에 따로 둔다
  const vpSet = () => { const v = { ...VP_DEFAULT, ...((Game.save && Game.save.settings.vpad) || {}) }; v.btns = { ...VP_BTNS, ...(v.btns || {}) }; return v; };
  // ABXY 아래 작은 이름을 할당에 맞춘다
  function vpLabels() {
    const btns = vpSet().btns;
    for (const b of document.querySelectorAll('#vpad .vp-abxy button[data-b]')) { const sm = b.querySelector('small'), n = (VP_ACTS[btns[b.dataset.b]] || [''])[0]; if (sm && sm.textContent !== n) sm.textContent = n; }
  }
  const vpOrient = () => (matchMedia('(orientation: portrait)').matches ? 'portrait' : 'landscape');
  const vibe = () => { if (vpSet().vib && navigator.vibrate) try { navigator.vibrate(12); } catch (e) { /* 무시 */ } };
  // 화면이 좁으면 조이스틱과 ABXY가 겹치지 않게 함께 줄이고, 옮겨 둔 위치에서 겹치면 양 끝으로 붙인다
  const VP_GAP = 10;
  Dn.placeVpadFn = null;
  function layoutVpad() {
    const vp = document.getElementById('vpad'); if (!vp || !Game.save) return;
    if (Dn.placeVpadFn) Dn.placeVpadFn();
    vpLabels();
    // 왼손 모드 (v0.102 보강): 기본 위치를 좌우로 뒤집는다 (조이스틱 오른쪽, ABXY 왼쪽). 직접 옮긴 위치가 있으면 그 위치
    const s = vpSet(), base = VP_POS[vpOrient()], mir = ([x, y]) => [100 - x, y];
    const pos = { ...(s.left ? { js: mir(base.js), abxy: mir(base.abxy) } : base), ...((s.pos || {})[vpOrient()] || {}) };
    let js = 140 * s.js / 100, ab = 64 * s.ab / 100;
    const W = vp.clientWidth;
    if (W > 0) {
      const room = W - VP_GAP * 3, need = js + ab * 2.6;   // 양 끝과 가운데 틈을 빼고 남는 너비에 두 묶음이 들어가게
      if (need > room) { const f = room / need; js *= f; ab *= f; }
    }
    const abW = ab * 2.6, H = Math.max(js, abW) + 20;
    vp.style.setProperty('--js', Math.floor(js) + 'px');
    vp.style.setProperty('--ab', Math.floor(ab) + 'px');
    vp.style.height = Math.ceil(H) + 'px';
    let [jx, jy] = pos.js, [ax, ay] = pos.abxy;
    if (W > 0) {
      // 위치(%)를 픽셀로 바꿔 영역 안에 두고, 두 묶음이 겹치면 왼쪽 끝·오른쪽 끝으로
      const clampX = (x, half) => Math.min(W - half - 2, Math.max(half + 2, x / 100 * W)), clampY = (y, half) => Math.min(H - half - 2, Math.max(half + 2, y / 100 * H));
      let jcx = clampX(jx, js / 2), jcy = clampY(jy, js / 2), acx = clampX(ax, abW / 2), acy = clampY(ay, abW / 2);
      const overlap = Math.abs(jcx - acx) < (js + abW) / 2 + VP_GAP && Math.abs(jcy - acy) < (js + abW) / 2 + VP_GAP;
      if (overlap) { jcx = VP_GAP + js / 2; acx = W - VP_GAP - abW / 2; jcy = acy = H / 2; if (s.left) { jcx = W - jcx; acx = W - acx; } }
      jx = jcx / W * 100; jy = jcy / H * 100; ax = acx / W * 100; ay = acy / H * 100;
    }
    // ↻ 방향만 바꾸기 버튼: 따로 옮길 수 있다. 기본은 조이스틱 왼쪽 위에서 조금 떨어진 곳
    let fx, fy;
    if (W > 0) {
      const half = 20, jcx = jx / 100 * W, jcy = jy / 100 * H;
      const [px, py] = pos.face ? [pos.face[0] / 100 * W, pos.face[1] / 100 * H] : [jcx + (s.left ? 1 : -1) * js * 0.62, jcy - js * 0.62];   // 왼손 모드: 조이스틱 오른쪽 위
      fx = Math.min(W - half, Math.max(half, px)) / W * 100; fy = Math.min(H - half, Math.max(half, py)) / H * 100;
    } else [fx, fy] = pos.face || [jx - 8, jy - 30];
    const at = { js: [jx, jy], abxy: [ax, ay], face: [fx, fy] };
    for (const g of vp.querySelectorAll('.vp-grp')) { const [x, y] = at[g.dataset.grp]; g.style.left = x + '%'; g.style.top = y + '%'; }
  }
  // 조이스틱과 ↻. 손을 뗀 모습으로 돌리는 함수를 돌려준다 (st.editing: 끌어서 배치하는 중)
  function vpStick(vp, st) {
    const stick = vp.querySelector('.vp-stick'), base = vp.querySelector('.vp-base'), thumb = vp.querySelector('.vp-thumb'), faceBtn = vp.querySelector('.vp-face');
    let pid = null, dir = null, timer = null, face = false;
    const setFace = v => { face = v; faceBtn.classList.toggle('on', v); if (v) Dn.turnSrc.add('vp'); else Dn.turnSrc.delete('vp'); };
    // ↻ 방향만 바꾸기: 조이스틱을 누르고 있는 동안 계속 (방향을 돌리면 그쪽으로 돌아서기만), 손을 떼면 풀린다
    let faceHeld = false;
    const fire = (changed) => {
      if (!Dn.D || Dn.D.dead || UI.isOpen() || Dn.bigMap || dir == null || Dn.busy()) return;
      if (face) { if (changed) Dn.act({ t: 'face', dir }); faceHeld = true; return; }
      Dn.act({ t: 'move', dir });
    };
    const release = () => { pid = null; dir = null; clearInterval(timer); timer = null; thumb.style.transform = 'translate(-50%, -50%)'; stick.classList.remove('on'); if (faceHeld) { faceHeld = false; setFace(false); } };
    const track = e => {
      const r = base.getBoundingClientRect(), R = r.width / 2;
      const dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R);
      const len = Math.hypot(dx, dy), k = len > R * 0.6 ? R * 0.6 / len : 1;
      thumb.style.transform = `translate(calc(-50% + ${dx * k}px), calc(-50% + ${dy * k}px))`;
      // 가운데(반지름의 30%) 안은 멈춤. 바깥은 45도씩 8방향
      let d = null;
      if (len > R * 0.3) { const o = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)); d = dirIndex(Math.round(Math.cos(o * Math.PI / 4)), Math.round(Math.sin(o * Math.PI / 4))); }
      if (d !== dir) { dir = d; if (d != null) { vibe(); fire(true); } }
      stick.classList.toggle('on', d != null);
    };
    base.addEventListener('pointerdown', e => {
      if (st.editing || !Dn.D) return;
      e.preventDefault();
      if (Dn.D.auto) { Dn.stopAuto(); return; }
      if (Dn.bigMap) { Dn.toggleMap(false); return; }
      pid = e.pointerId; try { base.setPointerCapture(pid); } catch (x) { /* 무시 */ } track(e);
      clearInterval(timer); timer = setInterval(fire, 40);   // 누르고 있으면 걷는 연출이 끝나는 대로 다음 칸
    });
    base.addEventListener('pointermove', e => { if (e.pointerId === pid) track(e); });
    for (const ev of ['pointerup', 'pointercancel']) base.addEventListener(ev, e => { if (e.pointerId === pid) release(); });
    faceBtn.addEventListener('pointerdown', e => { e.preventDefault(); if (!st.editing) { vibe(); setFace(!face); } });
    return release;
  }
  // ABXY
  function vpButtons(vp, st) {
    let aTimer = null, aLong = false;
    const longSkill = () => {
      const p = Dn.P(); if (!p) return false;
      for (const n of vpSet().order) { const m = p.moves[n - 1]; if (m && m.pp > 0) { Dn.act({ t: 'skill', slot: n - 1 }); return true; } }
      Dn.log(L('PP가 남은 기술이 없다!', 'No moves with PP left!'), Dn.now()); return false;
    };
    const abxy = vp.querySelector('.vp-abxy');
    abxy.addEventListener('pointerdown', e => {
      const b = e.target.closest('button[data-b]'); if (!b || st.editing || !Dn.D) return;
      e.preventDefault(); vibe(); b.classList.add('held');
      const k = vpSet().btns[b.dataset.b];   // 버튼에 둔 행동
      if (k === 'attack') { aLong = false; clearTimeout(aTimer); aTimer = setTimeout(() => { aLong = true; vibe(); if (!Dn.busy() && !UI.isOpen()) { Dn.stopAuto(); longSkill(); } }, 420); return; }
      if (UI.isOpen() && k !== 'vpmenu') return;
      if (k === 'explore') { if (Dn.D.auto) Dn.stopAuto(); else if (!Dn.busy()) Dn.startAuto('explore'); return; }
      if (Dn.D.auto) Dn.stopAuto();
      if (k === 'vpmenu') { vpMenu(); return; }
      runAction(k);
    });
    const clearHeld = () => vp.querySelectorAll('.vp-abxy .held').forEach(x => x.classList.remove('held'));
    abxy.addEventListener('pointerup', e => {
      const b = e.target.closest && e.target.closest('button[data-b]');
      clearHeld();
      if (b && vpSet().btns[b.dataset.b] === 'attack' && aTimer) { clearTimeout(aTimer); aTimer = null; if (!aLong && Dn.D && !Dn.busy() && !UI.isOpen()) { Dn.stopAuto(); Dn.act({ t: 'attack' }); } }
    });
    abxy.addEventListener('pointercancel', () => { clearTimeout(aTimer); aTimer = null; clearHeld(); });
    vp.addEventListener('contextmenu', e => e.preventDefault());
  }
  // 끌어서 배치 (조작 영역 안에서만)
  function vpArrange(vp, st, release) {
    let drag = null;
    vp.addEventListener('pointerdown', e => {
      if (!st.editing) return;
      const g = e.target.closest('.vp-grp'); if (!g) return;
      e.preventDefault(); drag = { g, id: e.pointerId }; try { vp.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ }
    });
    vp.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const r = vp.getBoundingClientRect(), gr = drag.g.getBoundingClientRect();
      const hx = gr.width / 2 / r.width * 100, hy = gr.height / 2 / r.height * 100;
      const x = Math.min(100 - hx, Math.max(hx, (e.clientX - r.left) / r.width * 100)), y = Math.min(100 - hy, Math.max(hy, (e.clientY - r.top) / r.height * 100));
      drag.g.style.left = x + '%'; drag.g.style.top = y + '%';
    });
    vp.addEventListener('pointerup', () => { drag = null; });
    vp.querySelector('[data-vpdone]').addEventListener('click', () => {
      const s = vpSet(), pos = { ...(s.pos || {}) }, o = {};
      for (const g of vp.querySelectorAll('.vp-grp')) o[g.dataset.grp] = [parseFloat(g.style.left), parseFloat(g.style.top)];
      pos[vpOrient()] = o;
      st.editing = false; vp.classList.remove('editing');
      Game.setSetting('vpad', { ...s, pos }); UI.toast(L('패드 위치를 저장했어요. (' + (vpOrient() === 'portrait' ? '세로' : '가로') + ' 화면)', 'Saved the pad position. (' + (vpOrient() === 'portrait' ? 'portrait' : 'landscape') + ')'));
    });
    initVpad.edit = () => { st.editing = true; release(); vp.classList.add('editing'); };
  }
  function initVpad() {
    const vp = document.getElementById('vpad'); if (!vp) return;
    const st = { editing: false }, release = vpStick(vp, st);
    vpButtons(vp, st); vpArrange(vp, st, release);
    window.addEventListener('resize', layoutVpad);
    if (window.ResizeObserver) new ResizeObserver(() => layoutVpad()).observe(vp);   // 던전 화면이 보일 때 (숨어 있을 때는 너비가 0)
    layoutVpad();
  }

  Object.assign(Dn, { runAction, vpMenu, initPad, VP_ACTS, VP_DEFAULT, vpSet, layoutVpad, initVpad });
})(EX.dungeon);
