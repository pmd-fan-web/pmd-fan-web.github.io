// 던전 화면: 컨트롤러와 조작 설정 창
'use strict';

(Dn => {
  // 컨트롤러 조작 안내 (처음 연결했을 때 한 번, 그 뒤로는 행동 메뉴·조작 패드 설정·조작법에서)
  const GP_GUIDE_SHORT = L('왼쪽 스틱·십자키 이동 · 오른쪽 스틱으로 방향만 · 기본 할당: LB+이동 방향만 · <b>RB를 누른 채 A·B·X·Y = 기술 1~4</b> · RT 빠른사용 · Back 지도 · Start 메뉴 · 모든 버튼은 조작에서 바꿀 수 있고, 닌텐도 버튼 배치는 컨트롤러 안내에서',
    'Left stick / D-pad move · right stick turns only · default: LB + move turns only · <b>hold RB + A·B·X·Y = moves 1–4</b> · RT quick use · Back map · Start menu · change any button in Pad; Nintendo layout in the Controller guide');
  // 컨트롤러 버튼 배치 (v0.92): 브라우저는 버튼을 위치로 알려 준다 (아래 0, 오른쪽 1, 왼쪽 2, 위 3 = Xbox의 A·B·X·Y)
  //  닌텐도 컨트롤러는 글자가 반대(오른쪽 A, 아래 B, 위 X, 왼쪽 Y)라서 닌텐도식이면 A↔B, X↔Y를 바꿔 읽는다
  //  설정 gpLayout: 'auto'(기본, 컨트롤러 이름으로 감지) / 'xbox' / 'nintendo'
  const GP_LAYOUTS = L({ auto: '자동', xbox: 'Xbox식', nintendo: '닌텐도식' }, { auto: 'Auto', xbox: 'Xbox style', nintendo: 'Nintendo style' });
  const gpConnected = () => (navigator.getGamepads ? [...navigator.getGamepads()].filter(g => g && g.connected) : []);
  const gpMain = () => { const l = gpConnected(); return l.find(g => g.mapping === 'standard') || l[0] || null; };
  const isNintendoPad = g => !!g && /nintendo|pro controller|joy-?con|057e/i.test(g.id || '');
  const gpLayoutSet = () => (Game.save && Game.save.settings.gpLayout) || 'auto';
  const gpNintendo = g => { const l = gpLayoutSet(); return l === 'nintendo' || (l === 'auto' && isNintendoPad(g)); };
  function gamepadGuide() {
    const b = Dn.vpSet().btns, nm = k => esc((Dn.VP_ACTS[b[k]] || ['?'])[0]);
    const g = gpMain(), lay = gpLayoutSet(), nin = gpNintendo(g);
    const layText = `${nin ? GP_LAYOUTS.nintendo : GP_LAYOUTS.xbox}${lay === 'auto' ? ` <span class="dim">(${L('자동 감지', 'auto-detected')}${g ? '' : L(' · 연결된 컨트롤러 없음', ' · no controller connected')})</span>` : ''}`;
    const next = { auto: 'xbox', xbox: 'nintendo', nintendo: 'auto' }[lay];
    UI.open({
      title: L('컨트롤러 조작', 'Controller'), wide: true,
      html: LANG === 'en' ? `<table class="help">
        <tr><td>Button layout</td><td><b>${layText}</b> <span class="dim">— Nintendo: A right · B bottom · X top · Y left / Xbox: A bottom · B right · X left · Y top. A·B·X·Y below are the letters printed on your controller.</span></td></tr>
        <tr><td>Left stick / D-pad</td><td>Move (hold to keep walking; the stick does diagonals too)</td></tr>
        <tr><td>Right stick</td><td>Turn toward the tilt only (uses no turn)</td></tr>
        ${gpWho('face') ? `<tr><td>${gpWho('face')} + move</td><td>Turn in place</td></tr>` : ''}
        ${gpWho('skill') ? `<tr><td><b>${gpWho('skill')} + A·B·X·Y</b></td><td><b>Moves 1·2·3·4</b> (buttons show on the move slots while held)</td></tr>` : ''}
        <tr><td>A · B · X · Y</td><td>A ${nm('a')} · B ${nm('b')} · X ${nm('x')} · Y ${nm('y')} <span class="dim">(hold the attack button to use moves in your set order)</span></td></tr>
        <tr><td>Other buttons</td><td>${GP_EXTRA.filter(([k]) => !['face', 'skill', 'none'].includes(gpExtra()[k])).map(([k, n]) => `${n} ${esc(gpActName(gpExtra()[k]))}`).join(' · ') || 'None'}</td></tr>
        <tr><td>With a window open</td><td>D-pad up/down to choose, A to confirm, B to close</td></tr></table>
        <p class="dim">Change what every button does in 'Pad' in the action menu. See this guide again from 'Controller' in the action menu or from Controls (?).</p>` : `<table class="help">
        <tr><td>버튼 배치</td><td><b>${layText}</b> <span class="dim">— 닌텐도식: 오른쪽 A·아래 B·위 X·왼쪽 Y / Xbox식: 아래 A·오른쪽 B·왼쪽 X·위 Y. 아래의 A·B·X·Y는 컨트롤러에 적힌 글자 그대로예요.</span></td></tr>
        <tr><td>왼쪽 스틱 / 십자키</td><td>이동 (누르고 있으면 계속 걷기, 스틱은 대각선도)</td></tr>
        <tr><td>오른쪽 스틱</td><td>기울인 쪽으로 방향만 바꾸기 (턴을 쓰지 않아요)</td></tr>
        ${gpWho('face') ? `<tr><td>${gpWho('face')} + 이동</td><td>제자리에서 방향만 바꾸기</td></tr>` : ''}
        ${gpWho('skill') ? `<tr><td><b>${gpWho('skill')} + A·B·X·Y</b></td><td><b>기술 1·2·3·4번</b> (누르고 있는 동안 기술 칸에 버튼이 표시됩니다)</td></tr>` : ''}
        <tr><td>A · B · X · Y</td><td>A ${nm('a')} · B ${nm('b')} · X ${nm('x')} · Y ${nm('y')} <span class="dim">(공격 버튼을 길게 누르면 정해 둔 순서로 기술)</span></td></tr>
        <tr><td>그 밖의 버튼</td><td>${GP_EXTRA.filter(([k]) => !['face', 'skill', 'none'].includes(gpExtra()[k])).map(([k, n]) => `${n} ${esc(gpActName(gpExtra()[k]))}`).join(' · ') || '없음'}</td></tr>
        <tr><td>창이 열려 있을 때</td><td>십자키 위아래로 고르기, A 확인, B 닫기</td></tr></table>
        <p class="dim">모든 버튼에 둘 행동은 행동 메뉴의 '조작'에서 바꿀 수 있어요. 이 안내는 행동 메뉴의 '컨트롤러'와 조작법(?)에서 다시 볼 수 있어요.</p>`,
      choices: [{ label: L('알겠다', 'Got it'), fn: () => {} },
        { label: `${L('버튼 배치 바꾸기', 'Change layout')} → ${GP_LAYOUTS[next]}${next === 'auto' ? L(' (컨트롤러 이름으로 감지)', ' (detect by controller name)') : ''}`, fn: () => { Game.setSetting('gpLayout', next); setTimeout(gamepadGuide, 0); } }],
    });
  }
  // 컨트롤러 전용 버튼 (v0.100): LB·RB·LT·RT·Back·Start도 자유롭게 할당. face·skill은 누르고 있는 동안 (방향만 바꾸기 / A·B·X·Y가 기술 1~4)
  const GP_EXTRA = [['lb', 'LB'], ['rb', 'RB'], ['lt', 'LT'], ['rt', 'RT'], ['back', 'Back(Select)'], ['start', 'Start']];
  const GP_EXTRA_DEFAULT = { lb: 'face', rb: 'skill', lt: 'none', rt: 'quick', back: 'map', start: 'menu' };
  const GP_HOLD_ACTS = L({ face: ['방향', '↻ 누른 채 이동: 방향만 바꾸기'], skill: ['기술', '누른 채 A·B·X·Y: 기술 1~4'], none: ['없음', '— 쓰지 않음'] },
    { face: ['Turn', '↻ Hold + move: turn only'], skill: ['Moves', 'Hold + A·B·X·Y: moves 1–4'], none: ['None', '— Unused'] });
  const gpExtra = () => ({ ...GP_EXTRA_DEFAULT, ...((Game.save && Game.save.settings.gpBtns) || {}) });
  const gpActName = k => (GP_HOLD_ACTS[k] || Dn.VP_ACTS[k] || ['?'])[0];
  const gpWho = act => GP_EXTRA.filter(([k]) => gpExtra()[k] === act).map(([, n]) => n).join('·');   // 안내 글: 그 행동을 둔 버튼 이름
  // ── 게임 컨트롤러 (Gamepad API, v0.84) ──
  //  왼쪽 스틱·십자키: 이동 (누르고 있으면 계속, 대각선 가능) / LB를 누른 채: 방향만 바꾸기
  //  A·B·X·Y: 조작 패드 설정의 버튼 할당 그대로 (기본 A 공격·길게 기술 / B 자동 / X 행동 메뉴 / Y 조사)
  //  기본 할당 (v0.100부터 조작에서 바꿀 수 있다, GP_EXTRA_DEFAULT): RB를 누른 채 A·B·X·Y 기술 1~4 / LB를 누른 채 이동 방향만 / RT 빠른사용 · Back 지도 · Start 메뉴. 창이 열려 있으면 십자키 위아래로 고르고 A 확인, B 닫기
  const GP = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
  const GP_SKILL = [GP.A, GP.B, GP.X, GP.Y];   // RB + 이 버튼 = 기술 1~4
  const GP_NAME = { [GP.A]: 'a', [GP.B]: 'b', [GP.X]: 'x', [GP.Y]: 'y' };
  // 표준 배치(standard)인 컨트롤러를 먼저 (가상 장치·다른 입력 장치가 먼저 잡히지 않게)
  const gpPad = () => { const l = [...navigator.getGamepads()].filter(g => g && g.connected); return l.find(g => g.mapping === 'standard') || l[0]; };
  // 스틱 축은 한 번이라도 가운데(0 근처)에 온 것을 본 뒤부터 쓴다 (v0.91)
  //  - 가만히 있어도 -1 등으로 치우친 축: 가운데에 오지 않으니 쓰지 않는다 (저절로 걷지 않게)
  //  - 스틱을 민 채로 연결된 경우: 예전에는 그 값을 쉬는 위치로 잘못 잡아 손을 떼면 반대쪽으로 계속 걸었다
  const gpAxis = (s, g, i) => { const k = g.index + ':' + i, v = g.axes[i] || 0; if (Math.abs(v) < 0.2) s.centered[k] = true; return s.centered[k] ? v : 0; };
  const gpUiKey = code => UI.key({ code, target: null, preventDefault() {} });
  const gpStickDir = (s, g) => {
    const b = i => !!(g.buttons[i] && g.buttons[i].pressed);
    let dx = (b(GP.RIGHT) ? 1 : 0) - (b(GP.LEFT) ? 1 : 0), dy = (b(GP.DOWN) ? 1 : 0) - (b(GP.UP) ? 1 : 0);
    if (!dx && !dy) {
      const x = gpAxis(s, g, 0), y = gpAxis(s, g, 1);
      if (Math.hypot(x, y) < 0.5) return null;
      const a = Math.round(Math.atan2(y, x) / (Math.PI / 4));   // 8방향
      dx = Math.round(Math.cos(a * Math.PI / 4)); dy = Math.round(Math.sin(a * Math.PI / 4));
    }
    return dirIndex(dx, dy);
  };
  const gpLongSkill = () => {
    const p = Dn.P(); if (!p) return;
    for (const n of Dn.vpSet().order) { const m = p.moves[n - 1]; if (m && m.pp > 0) { Dn.act({ t: 'skill', slot: n - 1 }); return; } }
    Dn.log(L('PP가 남은 기술이 없다!', 'No moves with PP left!'), Dn.now());
  };
  const gpPress = (s, name, k) => {   // 버튼을 막 눌렀을 때 (할당된 행동)
    if (k === 'attack') { s.aAt = performance.now(); s.aLong = false; return; }
    if (k === 'explore') { if (Dn.D.auto) Dn.stopAuto(); else if (!Dn.busy()) Dn.startAuto('explore'); return; }
    if (Dn.D.auto) Dn.stopAuto();
    if (k === 'vpmenu') Dn.vpMenu(true); else Dn.runAction(k);
  };
  // 던전 안에서 창도 큰 지도도 없을 때: 단추의 행동, 공격 길게 누르기, 이동, 오른쪽 스틱
  function gpField(s, g, { down, hit, dir, ex, exIdx, holdDown, skillMode, now0 }) {
    const btns = Dn.vpSet().btns;
    if (skillMode) {
      s.aAt = 0;
      GP_SKILL.forEach((i, slot) => { if (hit(i) && Dn.P().moves[slot]) { if (Dn.D.auto) Dn.stopAuto(); if (!Dn.busy()) Dn.act({ t: 'skill', slot }); } });
    } else for (const i of [GP.A, GP.B, GP.X, GP.Y]) if (hit(i)) { s.aIdx = i; gpPress(s, GP_NAME[i], btns[GP_NAME[i]]); }
    for (const [k] of GP_EXTRA) if (!GP_HOLD_ACTS[ex[k]] && hit(exIdx[k])) { s.aIdx = exIdx[k]; gpPress(s, k, ex[k]); }   // LB·RB·LT·RT·Back·Start
    // 공격을 둔 버튼: 짧게 떼면 공격, 길게 누르면 기술
    const atkBtn = s.aIdx;   // 마지막으로 누른 버튼 (공격을 눌렀을 때만 s.aAt가 잡힌다)
    if (s.aAt && atkBtn != null) {
      if (down(atkBtn) && !s.aLong && now0 - s.aAt > 420) { s.aLong = true; if (!Dn.busy()) { Dn.stopAuto(); gpLongSkill(); } }
      if (!down(atkBtn)) { if (!s.aLong && !Dn.busy()) { Dn.stopAuto(); Dn.act({ t: 'attack' }); } s.aAt = 0; }
    }
    if (dir != null) {
      if (Dn.D.auto) Dn.stopAuto();
      if (holdDown('face')) { if (dir !== s.faceDir && !Dn.busy()) { s.faceDir = dir; Dn.act({ t: 'face', dir }); } }
      else if (!Dn.busy()) Dn.act({ t: 'move', dir });
    }
    if (dir == null || !holdDown('face')) s.faceDir = null;
    // 오른쪽 스틱 (v0.92): 기울인 쪽으로 방향만 바꾼다 (새 방향일 때 한 번)
    const rx = gpAxis(s, g, 2), ry = gpAxis(s, g, 3);
    let rdir = null;
    if (Math.hypot(rx, ry) >= 0.5) { const o = Math.round(Math.atan2(ry, rx) / (Math.PI / 4)); rdir = dirIndex(Math.round(Math.cos(o * Math.PI / 4)), Math.round(Math.sin(o * Math.PI / 4))); }
    if (rdir != null && rdir !== s.rFaceDir && !Dn.busy()) { if (Dn.D.auto) Dn.stopAuto(); s.rFaceDir = rdir; Dn.act({ t: 'face', dir: rdir }); }
    if (rdir == null) s.rFaceDir = null;
  }
  // 한 프레임: 컨트롤러를 읽어 창·큰 지도·던전에 넘긴다
  function gpTick(s) {
    const g = gpPad(); if (!g) return;
    // 닌텐도식 배치: A·B·X·Y(0~3)는 위치를 바꿔 읽는다 (0↔1, 2↔3)
    const nin = gpNintendo(g), raw = i => (nin && i < 4 ? i ^ 1 : i);
    const now0 = performance.now(), down = i => !!(g.buttons[raw(i)] && g.buttons[raw(i)].pressed), hit = i => down(i) && !s.prev[raw(i)];
    const dir = gpStickDir(s, g), any = g.buttons.some(b => b.pressed) || dir != null;
    if (any && Game.poke) Game.poke();   // 자리 비움 깨우기 등
    const ex = gpExtra(), exIdx = { lb: GP.LB, rb: GP.RB, lt: GP.LT, rt: GP.RT, back: GP.BACK, start: GP.START };
    const holdDown = act => GP_EXTRA.some(([k]) => ex[k] === act && down(exIdx[k]));
    const skillMode = !UI.isOpen() && !!Dn.D && !Dn.bigMap && holdDown('skill');
    if (holdDown('face') && !UI.isOpen()) Dn.turnSrc.add('gp'); else Dn.turnSrc.delete('gp');   // 방향 전환 격자
    if (document.body.classList.contains('gp-skill') !== skillMode) document.body.classList.toggle('gp-skill', skillMode);   // 기술 칸에 A·B·X·Y 표시
    if (UI.isOpen()) {
      // 창: 위아래로 고르기 (누르고 있으면 반복), A 확인, B 닫기
      const v = dir === 4 ? 'ArrowUp' : dir === 0 ? 'ArrowDown' : null;
      if (v && (s.prevDir !== dir || now0 > s.uiRepeat)) { gpUiKey(v); s.uiRepeat = now0 + (s.prevDir !== dir ? 380 : 140); }
      if (hit(GP.A)) gpUiKey('Enter'); else if (hit(GP.B)) gpUiKey('Escape');
      s.aAt = 0;
    } else if (Dn.D && !Dn.D.dead) {
      if (Dn.bigMap) { if (hit(GP.B) || hit(GP.A) || GP_EXTRA.some(([k]) => ex[k] === 'map' && hit(exIdx[k]))) Dn.toggleMap(false); }
      else gpField(s, g, { down, hit, dir, ex, exIdx, holdDown, skillMode, now0 });
    }
    s.prev = g.buttons.map(b => b.pressed); s.prevDir = dir;
  }
  function initGamepad() {
    if (!navigator.getGamepads) return;
    const s = { raf: 0, prev: [], prevDir: null, uiRepeat: 0, aAt: 0, aIdx: null, aLong: false, faceDir: null, rFaceDir: null, centered: {} };
    const tick = () => { s.raf = requestAnimationFrame(tick); gpTick(s); };
    const start = () => { if (!s.raf && gpPad()) tick(); };
    window.addEventListener('gamepadconnected', () => {
      start();
      const st = Game.save && Game.save.settings;
      if (st && !st.gpGuided && !UI.isOpen()) { st.gpGuided = true; Game.setSetting('gpGuided', true); gamepadGuide(); }   // 처음 한 번은 안내 창
      else UI.toast(L(`컨트롤러 연결${gpWho('skill') ? `: ${gpWho('skill')}를 누른 채 A·B·X·Y로 기술 1~4` : ''} (행동 메뉴의 컨트롤러에서 전체 안내)`, `Controller connected${gpWho('skill') ? `: hold ${gpWho('skill')} + A·B·X·Y for moves 1–4` : ''} (full guide under Controller in the action menu)`));
    });
    window.addEventListener('gamepaddisconnected', () => { if (!gpPad()) { cancelAnimationFrame(s.raf); s.raf = 0; } });
    start();
  }

  // 조작 패드 설정 창
  function padSettings() {
    Dn.stopAuto();
    const s = Dn.vpSet(), mode = Game.save.settings.padMode || 'stick';
    const sel = i => `<select data-ord="${i}">${[1, 2, 3, 4].map(n => `<option value="${n}" ${s.order[i] === n ? 'selected' : ''}>${L(`${n}번`, `#${n}`)}</option>`).join('')}</select>`;
    let box = null;   // 고르기 칸을 누르면 창이 먼저 닫히므로, 열 때 잡아 둔 창에서 값을 읽는다
    const savePadForm = () => {
      if (!box) return;
      const left = box.querySelector('[data-vp=left]').checked, old = Dn.vpSet();
      const v = { ...old, js: +box.querySelector('[data-vp=js]').value, ab: +box.querySelector('[data-vp=ab]').value, vib: box.querySelector('[data-vp=vib]').checked, left,
        ...(left !== !!old.left ? { pos: {} } : {}),   // 왼손 모드를 바꾸면 직접 옮긴 위치는 처음으로
        order: [0, 1, 2, 3].map(i => +box.querySelector(`[data-ord="${i}"]`).value),
        btns: Object.fromEntries(['a', 'b', 'x', 'y'].map(k => [k, box.querySelector(`[data-btn="${k}"]`).value])) };
      Game.setSetting('gpBtns', Object.fromEntries(GP_EXTRA.map(([k]) => [k, box.querySelector(`[data-gpb="${k}"]`).value])));
      // 행동 메뉴가 어디에도 없으면 가방·설정 등에 갈 수 없으니 X에 다시 둔다
      if (!Object.values(v.btns).includes('vpmenu')) { v.btns.x = 'vpmenu'; UI.toast(L('행동 메뉴는 꼭 하나의 버튼에 있어야 해서 X에 두었어요.', 'The action menu must be on a button, so it was put on X.')); }
      Game.setSetting('vpad', v); Game.setSetting('padMode', box.querySelector('[data-vp=mode]').value);
    };
    UI.open({
      title: L('조작 패드 설정', 'Touch pad settings'), wide: true,
      html: `<div class="vp-set">
        <div class="row"><span>${L('패드 방식', 'Pad type')}</span><select data-vp="mode"><option value="stick" ${mode === 'stick' ? 'selected' : ''}>${L('조이스틱 + ABXY', 'Stick + ABXY')}</option><option value="dpad" ${mode === 'dpad' ? 'selected' : ''}>${L('방향 버튼 (화면 위)', 'Direction pad (on screen)')}</option></select></div>
        <div class="row"><span>${L('조이스틱 크기', 'Stick size')}</span><input type="range" min="60" max="150" step="5" data-vp="js" value="${s.js}"><b class="vp-js">${s.js}%</b></div>
        <div class="row"><span>${L('ABXY 크기', 'ABXY size')}</span><input type="range" min="60" max="150" step="5" data-vp="ab" value="${s.ab}"><b class="vp-ab">${s.ab}%</b></div>
        <label class="row chk"><input type="checkbox" data-vp="left" ${s.left ? 'checked' : ''}> ${L('왼손 모드 (조이스틱을 오른쪽, ABXY를 왼쪽에. 바꾸면 직접 옮긴 위치는 처음으로)', 'Left-handed (stick on the right, ABXY on the left; resets moved positions)')}</label>
        <label class="row chk"><input type="checkbox" data-vp="vib" ${s.vib ? 'checked' : ''}> ${L('누를 때 짧은 진동', 'Short vibration on press')}</label>
        <p class="dim">${L('버튼 할당', 'Button assignment')} <span class="dim">${L('(버튼에 두지 않은 행동은 행동 메뉴에 나옵니다)', '(actions not on a button appear in the action menu)')}</span></p>
        <div class="vp-btns">${['a', 'b', 'x', 'y'].map(k => `<label><b>${k.toUpperCase()}</b> <select data-btn="${k}">${Object.entries(Dn.VP_ACTS).map(([v, [, n]]) => `<option value="${v}" ${s.btns[k] === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`).join('')}</div>
        <p class="dim">${L('컨트롤러 버튼 할당', 'Controller buttons')} <span class="dim">${L('(컨트롤러에만 있는 버튼)', '(buttons only on controllers)')}</span></p>
        <div class="vp-btns">${GP_EXTRA.map(([k, n]) => `<label><b>${n}</b> <select data-gpb="${k}">${Object.entries({ ...GP_HOLD_ACTS, ...Dn.VP_ACTS }).map(([v, [, nm]]) => `<option value="${v}" ${gpExtra()[k] === v ? 'selected' : ''}>${nm}</option>`).join('')}</select></label>`).join('')}</div>
        <p class="dim">${L("'공격'을 둔 버튼을 길게 누르면 쓸 기술 순서 (PP가 없으면 다음 순서)", 'Move order when holding the Attack button (skips moves with no PP)')}</p>
        <div class="vp-order">${sel(0)} → ${sel(1)} → ${sel(2)} → ${sel(3)}</div>
        <p class="dim">${L(`기본: A 공격 · 길게 누르면 기술 / B 자동 / X 행동 메뉴(가방·계단·대기·지도·메뉴 등) / Y 조사 · 조이스틱 옆 ↻를 누르고 조이스틱을 누르고 있는 동안은 방향만 바꿉니다.<br>위치는 세로·가로 화면마다 따로 저장되고, 아래 조작 영역 안에서만 옮길 수 있습니다.`, `Default: A attack · hold for moves / B auto / X action menu (bag, stairs, wait, map, menu…) / Y look · while holding ↻ next to the stick and pushing the stick, you only turn.<br>Positions are saved separately for portrait and landscape and can only be moved inside the control area below.`)}</p></div>`,
      onOpen: b => {
        box = b.querySelector('.vp-set') || b;
        b.addEventListener('input', e => {
          const k = e.target.dataset.vp;
          if (k === 'js' || k === 'ab') { b.querySelector('.vp-' + k).textContent = e.target.value + '%'; Game.save.settings.vpad = { ...Dn.vpSet(), [k]: +e.target.value }; Dn.layoutVpad(); }
        });
      },
      choices: [
        { label: L('컨트롤러 조작 안내', 'Controller guide'), fn: () => { savePadForm(); setTimeout(gamepadGuide, 0); } },
        { label: L('패드 끌어서 배치', 'Drag to arrange the pad'), fn: () => { savePadForm(); setTimeout(() => Dn.initVpad.edit && Dn.initVpad.edit(), 0); } },
        { label: L('기본값 복원', 'Restore defaults'), fn: () => { Game.save.settings.vpad = { ...Dn.VP_DEFAULT }; Game.setSetting('gpBtns', { ...GP_EXTRA_DEFAULT }); Game.setSetting('padMode', 'stick'); UI.toast(L('조작 패드를 기본값으로 되돌렸어요.', 'Restored the pad to defaults.')); } },
        { label: L('저장·닫기', 'Save & close'), fn: savePadForm },
      ],
      cancel: savePadForm,
    });
  }

  EX.view.guide.padText = GP_GUIDE_SHORT;
  Object.assign(Dn, { gamepadGuide, initGamepad, padSettings });
})(EX.dungeon);
