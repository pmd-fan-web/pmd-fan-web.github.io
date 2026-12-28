// 거점 화면: 설정과 키 설정, 세이브 파일
'use strict';

(Tw => {
  function exportSave() {
    const data = JSON.stringify({ game: 'pmd-ex', version: GAME_VERSION, exported: new Date().toISOString(), save: Tw.save }, null, 1);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    const d = new Date(), p2 = n => String(n).padStart(2, '0');
    a.download = `pmd-ex-save-${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    UI.toast(L('세이브 파일을 저장했습니다.', 'Saved the save file.'));
  }
  async function importSave(file) {
    let obj = null;
    try { obj = JSON.parse(await file.text()); } catch (e) { obj = null; }
    const s = obj && obj.game === 'pmd-ex' ? obj.save : obj;
    if (!s || typeof s !== 'object' || !DATA.species[EX.systems.savemigrate.leader(s)?.sp]) { UI.alert(L('불러오기 실패', 'Load failed'), L('<p>이 게임의 세이브 파일이 아닙니다.</p>', "<p>This isn't a save file for this game.</p>")); return; }
    if (s.gameVersion && cmpVer(s.gameVersion, GAME_VERSION) > 0) { UI.alert(L('불러오기 실패', 'Load failed'), L(`<p>이 세이브는 더 새 버전(v${esc(s.gameVersion)})에서 저장됐어요. 새로고침해서 최신 버전으로 불러와 주세요.</p>`, `<p>This save is from a newer version (v${esc(s.gameVersion)}). Reload to load it in the latest version.</p>`)); return; }
    const ch = EX.systems.savemigrate.leader(s);
    const ok = await UI.confirm(L('세이브 불러오기', 'Load save'), `<div class="center">${portraitImg(townLook(ch), 'portrait big', 'Normal', ch.shiny)}</div>
      <p class="center"><b>${esc(spName(ch.sp))}</b> Lv${ch.lv} · ${L(`${s.day || 1}일째`, `Day ${s.day || 1}`)} · ₽${s.money || 0}${obj.exported ? `<br><span class="dim">${L('내보낸 시각', 'Exported')} ${esc(new Date(obj.exported).toLocaleString(L(undefined, 'en-US')))}${obj.version ? ` · ${L('버전', 'version')} v${esc(obj.version)}` : ''}</span>` : ''}</p>
      ${obj.version && obj.version !== GAME_VERSION ? `<p class="dim">${L(`지금 게임은 v${GAME_VERSION}입니다. 다른 버전의 세이브도 불러올 수 있어요.`, `This game is v${GAME_VERSION}. Saves from other versions can be loaded too.`)}</p>` : ''}
      <p class="warn">${L('지금 진행 중인 세이브는 이 파일로 바뀝니다.', 'Your current save will be replaced by this file.')}</p>`, L('불러온다', 'Load'), L('그만둔다', 'Cancel'));
    if (!ok) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { UI.alert(L('불러오기 실패', 'Load failed'), L('<p>브라우저에 저장할 수 없습니다.</p>', "<p>Can't save to the browser.</p>")); return; }
    Tw.reloadAfterReplace();
  }

  // 음량: 0~VOL_MAX%. 100%를 넘으면 빨간색
  const VOL_MAX = 200;
  const volInput = (k, def, title) => { const v = Tw.save.settings[k] ?? def, hot = v > 100 ? ' loud' : ''; return `<input type="range" class="vol${hot}" min="0" max="${VOL_MAX}" step="5" data-setnum="${k}" value="${v}" title="${title}"><span class="vol-num${hot}">${v}%</span>`; };
  const soundSettings = s => `<div class="sound-set">
        <label class="chk"><input type="checkbox" data-set="sfx" ${s.sfx !== false ? 'checked' : ''}> ${L('효과음', 'Sound effects')}</label> ${volInput('sfxVol', 60, L('효과음 음량', 'Sound effect volume'))}
        <label class="chk"><input type="checkbox" data-set="bgm" ${s.bgm !== false ? 'checked' : ''}> ${L('배경음', 'Music')}</label> ${volInput('bgmVol', 40, L('배경음 음량', 'Music volume'))}</div>`;
  const VIEW_SCALES = L([['', '자동'], ['1', '1배 (아주 작게)'], ['1.5', '1.5배'], ['2', '2배'], ['2.5', '2.5배'], ['3', '3배'], ['4', '4배 (크게)']], [['', 'Auto'], ['1', '1× (very small)'], ['1.5', '1.5×'], ['2', '2×'], ['2.5', '2.5×'], ['3', '3×'], ['4', '4× (large)']]);

  // ── 설정 창 (v0.92): 마을의 정보·던전 메뉴에 흩어져 있던 설정을 한 창에 분류별로 모은다 ──
  const SET_CATS = L([['screen', '화면'], ['sound', '소리'], ['control', '조작'], ['play', '플레이'], ['town', '마을'], ['info', '정보']], [['screen', 'Display'], ['sound', 'Sound'], ['control', 'Controls'], ['play', 'Play'], ['town', 'Town'], ['info', 'Info']]);
  // 마을 풍경·음악 수집 (v0.102 보강): 던전을 클리어하면 그 던전의 풍경(색)과 음악이 열려 마을에서 쓸 수 있다
  const townUnlocked = () => DUNGEONS.filter(d => !d.daily && (Tw.save.cleared[d.id] || (Tw.save.everCleared || {})[d.id] || (d.mode === 'rogue' && (Tw.save.best[d.id] || 0) >= d.floors)));
  let setCat = 'screen';
  function settingsBody(c, s) {
    const sel = (k, opts, cur) => `<select data-setsel="${k}">${opts.map(([v, n]) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    if (c === 'info') return Tw.infoHtml();
    if (c === 'town') {
      const un = townUnlocked(), all = DUNGEONS.filter(d => !d.daily).length, opts = [['', L('기본 (탐험대 마을)', 'Default (team town)')], ...un.map(d => [d.id, d.n])];
      return `<p class="dim">${L(`던전을 클리어하면 그 던전의 풍경과 음악이 열려요. 모은 것 <b>${un.length}</b>/${all}`, `Clearing a dungeon unlocks its scenery and music. Collected <b>${un.length}</b>/${all}`)}</p>
        <div class="row"><span class="grow">${L('마을 풍경', 'Town scenery')}</span>${sel('townBg', [['', L('지금 목표', 'Current goal')], ...opts.slice(1)], s.townBg || '')}</div>
        <div class="row"><span class="grow">${L('마을 음악', 'Town music')} <span class="dim">${L('(그 던전의 음악. 음악 파일이 없는 던전은 마을 음악)', "(that dungeon's music; town music if it has none)")}</span></span>${sel('townBgm', opts, s.townBgm || '')}</div>`;
    }
    if (c === 'sound') return `${soundSettings(s)}<p class="dim tiny">${L('브라우저 정책상 화면을 한 번 눌러야 소리가 나기 시작합니다.', 'Due to browser policy, sound starts after you tap the screen once.')}</p>`;
    if (c === 'control') return `<div class="btns"><button class="btn ghost" data-sact="keys">${L('키 설정 (PC)', 'Key settings (PC)')}</button> <button class="btn ghost" data-sact="help">${L('조작법', 'Controls')}</button></div>
        <h3>${L('터치 (휴대폰·태블릿)', 'Touch (phone/tablet)')}</h3>
      <div class="row"><span class="grow">${L('화면 방향 고정', 'Lock orientation')} <span class="dim">${L('(안드로이드. 바로 고정되지 않으면 전체 화면으로 바꿔 고정합니다. 아이폰은 기기의 화면 회전 잠금을 쓰세요)', "(Android. If it doesn't lock right away, it switches to full screen to lock. On iPhone, use the device's rotation lock)")}</span></span>${sel('orient', [['auto', L('고정하지 않음', 'Off')], ['portrait', L('세로로 고정', 'Portrait')], ['landscape', L('가로로 고정', 'Landscape')]], s.orient || 'auto')}</div>
      <div class="row"><span class="grow">${L('터치 조작 방식', 'Touch control style')}</span>${sel('padMode', [['stick', L('조이스틱 + ABXY', 'Stick + ABXY')], ['dpad', L('방향 버튼 + 아래 버튼 (예전 방식)', 'Direction pad + bottom buttons (classic)')]], s.padMode || 'stick')}</div>
      <div class="row"><span class="grow">${L('터치 조작', 'Touch controls')} <span class="dim">${L("(조작 버튼이 안 보이면 '항상 켜기', 키보드로만 하려면 '끄기')", "('Always on' if buttons don't show, 'Off' for keyboard only)")}</span></span>${sel('touchCtl', [['auto', L('터치 기기에서만 켜기', 'On for touch devices')], ['on', L('항상 켜기', 'Always on')], ['off', L('끄기', 'Off')]], Tw.touchCtl())}</div>
        <div class="btns"><button class="btn ghost" data-sact="pad">${L('조작 패드 크기·버튼 할당·배치', 'Pad size, buttons and layout')}</button></div>
        <h3>${L('컨트롤러', 'Controller')}</h3>
        <div class="row"><span class="grow">${L('버튼 배치', 'Button layout')} <span class="dim">${L('(자동: 닌텐도 컨트롤러면 닌텐도식)', '(auto: Nintendo layout for Nintendo controllers)')}</span></span>${sel('gpLayout', [['auto', L('자동', 'Auto')], ['xbox', L('Xbox식 (아래 A·오른쪽 B)', 'Xbox (A bottom, B right)')], ['nintendo', L('닌텐도식 (오른쪽 A·아래 B)', 'Nintendo (A right, B bottom)')]], s.gpLayout || 'auto')}</div>
        <div class="btns"><button class="btn ghost" data-sact="gp">${L('컨트롤러 조작 안내', 'Controller guide')}</button></div>`;
    if (c === 'play') return `<label class="chk"><input type="checkbox" data-set="autoDescend" ${s.autoDescend ? 'checked' : ''}> ${L('자동 탐색·계단(G)으로 계단에 도착하면 바로 내려가기', 'Go down right away when auto-explore or Stairs (G) reaches the stairs')}</label>
      <label class="chk"><input type="checkbox" data-set="noDangerBlink" ${s.noDangerBlink ? 'checked' : ''}> ${L('위험 신호 끄기', 'Turn off danger flash')} <span class="dim">${L('(HP가 1/4 이하거나 배고픔이 0일 때 화면이 깜빡이는 신호)', '(the screen flash when HP is 1/4 or less or the belly is 0)')}</span></label>
      <label class="chk"><input type="checkbox" data-set="noAllyGimmick" ${s.noAllyGimmick ? 'checked' : ''}> ${L('동료가 스스로 배틀 기믹을 쓰지 않기', "Teammates don't use battle gimmicks on their own")}</label>
      <label class="chk"><input type="checkbox" data-set="noBumpAttack" ${s.noBumpAttack ? 'checked' : ''}> ${L('이동키로 공격하지 않기', "Don't attack with move keys")} <span class="dim">${L('(적이 있는 쪽으로 움직이면 공격하지 않고 그쪽을 바라보기만 해요. 공격은 공격 키·버튼으로)', '(moving toward an enemy only faces it; attack with the attack key/button)')}</span></label>
      <label class="chk"><input type="checkbox" data-set="autoShiny" ${s.autoShiny ? 'checked' : ''}> ${L('이로치 자동 적용', 'Auto-apply shiny')} <span class="dim">${L('(이로치를 얻으면 그 진화 계열의 영입한 포켓몬을 바로 이로치 모습으로 바꿔요. 동료 화면에서 언제든 다시 바꿀 수 있어요)', '(when you unlock a shiny, recruited Pokémon of that line switch to it right away; change back any time on the Team screen)')}</span></label>
      ${Online.enabled() ? `<label class="chk"><input type="checkbox" data-set="noGift" ${s.noGift ? 'checked' : ''}> ${L('감사 선물 받지 않기', "Don't accept thank-you gifts")} <span class="dim">${L('(구조 게시판으로 구조하면 요청자에게 선물 고르는 창이 뜨지 않아요. 그래도 선물이 오면 판매 값만큼 돈으로 받아요. 구조 보답은 그대로)', "(requesters you rescue via the board won't see a gift picker; any gift that still comes is paid as its sale value. Rescue rewards are unchanged)")}</span></label>` : ''}
        <p class="dim">${L('자동 판매는 창고, 빠른 사용은 던전의 가방에서 정할 수 있어요.', 'Set auto-sell on Storage and quick use from the bag in dungeons.')}</p>`;
    return `<div class="row"><span class="grow">${L('화면 색', 'Colors')}</span><select data-skin>${EX.view.skin.options().map(([v, n]) => `<option value="${v}"${EX.view.skin.get() === v ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
      <label class="chk"><input type="checkbox" data-set="moveFx" ${s.moveFx !== false ? 'checked' : ''}> ${L('기술 이펙트', 'Move effects')} <span class="dim">${L('(끄면 단순한 점·고리)', '(off: simple dots and rings)')}</span></label>
      <label class="chk"><input type="checkbox" data-set="origTiles" ${s.origTiles !== false ? 'checked' : ''}> ${L('원작 던전 그림 (끄면 게임이 직접 그린 단순한 타일)', 'Original dungeon tiles (off: simple tiles drawn by the game)')}</label>
      <div class="row"><span class="grow">${L('던전 화면 크기', 'Dungeon zoom')} <span class="dim">${L('(작을수록 넓게 보여요. 자동: 넓은 화면 3배, 그 밖 2배)', '(smaller shows more; auto: 3× on wide screens, otherwise 2×)')}</span></span>${sel('viewScale', VIEW_SCALES, String(s.viewScale || ''))}</div>
      <label class="chk"><input type="checkbox" data-set="hideUnexplored" ${s.hideUnexplored ? 'checked' : ''}> ${L('안 가 본 곳 완전히 가리기', 'Fully hide unexplored areas')} <span class="dim">${L('(끄면 지형만 어둡게 비쳐 보여요. 적·아이템·계단은 가 보기 전에는 안 보여요)', '(off: terrain shows dimly; enemies, items and stairs stay hidden until explored)')}</span></label>
      <label class="chk"><input type="checkbox" data-set="fast" ${s.fast ? 'checked' : ''}> ${L('빠른 연출', 'Fast animations')}</label>
      <div class="row"><span class="grow">언어 / Language <span class="dim">${L('(바꾸면 새로고침)', '(reloads the page)')}</span></span>
        <select onchange="setLang(this.value)"><option value="ko"${LANG === 'ko' ? ' selected' : ''}>한국어</option><option value="en"${LANG === 'en' ? ' selected' : ''}>English</option></select></div>`;
  }
  function openSettings(cat, back) {
    if (cat) setCat = cat;
    const s = Tw.save.settings, cats = SET_CATS.filter(([k]) => k !== 'info' || Tw.inTown());   // 세이브 관리는 마을에서만
    if (!cats.some(([k]) => k === setCat)) setCat = 'screen';
    const head = `<div class="dex-tabs set-tabs">${cats.map(([k, n]) => `<button class="${setCat === k ? 'on' : ''}" data-scat="${k}">${n}</button>`).join('')}</div>`;
    UI.open({
      title: L('설정', 'Settings'), wide: true, html: head + `<div class="set-body">${settingsBody(setCat, s)}</div>`,
      onOpen: (box, m) => {
        box.querySelectorAll('[data-scat]').forEach(b => b.onclick = () => { if (b.dataset.scat !== setCat) { UI.close(m); openSettings(b.dataset.scat, back); } });
        box.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) { UI.close(m); Tw.onAction(b.dataset.act, b.dataset.arg); } });   // 정보의 단추
        box.addEventListener('change', e => {
          if (e.target.dataset.set) Tw.setSetting(e.target.dataset.set, e.target.checked);
          if (e.target.dataset.skin !== undefined) EX.view.skin.set(e.target.value);
          if (e.target.dataset.setsel) Tw.setSetting(e.target.dataset.setsel, e.target.value);
          if (e.target.dataset.setnum) { Tw.setSetting(e.target.dataset.setnum, +e.target.value); Sound.play('menu'); }
        });
        box.addEventListener('input', e => { if (e.target.dataset.setnum) { const n = e.target.nextElementSibling; if (n) n.textContent = e.target.value + '%'; } });
        box.querySelectorAll('[data-sact]').forEach(b => b.onclick = () => {
          const a = b.dataset.sact; UI.close(m);
          setTimeout(() => ({ keys: keySettings, help: Dungeon.showHelp, pad: Dungeon.padSettings, gp: Dungeon.gamepadGuide })[a](), 0);
        });
      },
      choices: [...(back ? [{ label: L('← 메뉴로', '← Menu'), fn: () => setTimeout(back, 0) }] : []), ...(Tw.inTown() ? [{ label: L('게임 가이드', 'Game guide'), fn: () => setTimeout(() => Guide.menu(), 0) }] : []), { label: L('닫기', 'Close'), fn: () => {}, def: Tw.inTown() }],
    });
  }

  // ── 키 설정: 동작마다 키 하나로 바꾸기 (바꾸지 않은 동작은 기본 키 그대로) ──
  function keySettings() {
    const custom = Tw.save.settings.keys || {};
    Dungeon.updateKeyHints();   // 던전 아래 버튼의 키 표시도 바로 맞춘다
    const row = ([a, n]) => `<div class="row"><span class="grow">${esc(n)}</span>
      <span class="keycaps">${keysOf(a, custom).map(c => `<kbd>${esc(keyLabel(c))}</kbd>`).join(' ') || `<span class="warn">${L('없음', 'none')}</span>`}</span>
        <button class="btn sm ghost" data-key="${a}">${L('바꾸기', 'Change')}</button>${custom[a] ? ` <button class="btn sm ghost" data-keyreset="${a}" title="${L('기본 키로', 'Reset to default')}">↺</button>` : ''}</div>`;
    UI.open({
      title: L('키 설정', 'Key settings'), wide: true,
      html: `<p class="dim">${L(`바꾸기를 누른 뒤 쓸 키를 누르세요. 그 동작은 그 키 하나로 바뀌고, 다른 동작에 같은 키가 있었다면 그 동작에서는 빠져요. Esc는 늘 메뉴예요.
        상하좌우 이동 키 두 개를 함께 누르면 대각선으로 움직여요.`, `Press Change, then the key to use. The action uses only that key, and it's removed from any other action that had it. Esc is always the menu.
        Press two direction keys together to move diagonally.`)}</p><div class="key-list">${KEY_ACTIONS.map(row).join('')}</div>`,
      choices: [{ label: L('모두 기본 키로', 'Reset all to default'), fn: () => { Tw.save.settings.keys = {}; Tw.persist(); keySettings(); } }, { label: L('닫기', 'Close'), fn: () => {} }],
      onOpen: (box, m) => {
        box.querySelectorAll('[data-keyreset]').forEach(b => b.onclick = () => { delete Tw.save.settings.keys[b.dataset.keyreset]; Tw.persist(); UI.close(m); keySettings(); });
        box.querySelectorAll('[data-key]').forEach(b => b.onclick = () => {
          const a = b.dataset.key;
          b.textContent = L('키를 누르세요…', 'Press a key…'); b.classList.remove('ghost');
          const grab = e => {
            e.preventDefault(); e.stopPropagation();
            window.removeEventListener('keydown', grab, true);
            if (e.code === 'Escape') { UI.close(m); keySettings(); return; }
            if (['ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'].includes(e.code)) { UI.toast(L('Ctrl·Alt는 쓸 수 없어요.', "Ctrl and Alt can't be used.")); UI.close(m); keySettings(); return; }
            const keys = { ...(Tw.save.settings.keys || {}) };
            for (const [k, c] of Object.entries(keys)) if (c === e.code) delete keys[k];   // 다른 동작이 쓰던 같은 키는 뺀다
            keys[a] = e.code; Tw.save.settings.keys = keys; Tw.persist();
            UI.toast(`${KEY_ACTIONS.find(x => x[0] === a)[1]}: ${keyLabel(e.code)}`);
            UI.close(m); keySettings();
          };
          window.addEventListener('keydown', grab, true);
        });
      },
    });
  }

  // 닫히지 않는 창 (v1.11): 다른 창이 이 창을 덮으며 닫아서 (구조받고 다시 들어갈 때 등) 저장되지 않는 채로 계속 진행하던 문제
  function staleWindow() {
    UI.open({ title: L('다른 창에서 진행 중', 'Playing in another window'), cancel: false, sticky: true,
      html: L('<p>이 게임이 다른 창(탭)에서 더 나중에 저장됐습니다. 세이브가 덮이지 않도록 이 창은 저장을 멈췄습니다.</p>', '<p>The game was saved more recently in another window (tab). This window stopped saving so it does not overwrite that save.</p>'),
      choices: [{ label: L('새로고침', 'Reload'), fn: () => location.reload() }] });
  }
  async function restoreBackup(i) {
    const b = Tw.backups()[i]; if (!b) return;
    const ok = await UI.confirm(L('백업에서 복원', 'Restore from backup'), L(`<p>v${esc(b.ver)} 세이브 (${esc(new Date(b.at).toLocaleString())})로 되돌립니다.</p><p class="warn">지금 세이브는 이 백업으로 바뀝니다. (지금 세이브도 백업 목록에 남겨 둡니다)</p>`, `<p>Go back to the v${esc(b.ver)} save (${esc(new Date(b.at).toLocaleString('en-US'))}).</p><p class="warn">Your current save will be replaced by this backup. (The current save is also kept in the backup list)</p>`), L('복원한다', 'Restore'), L('그만둔다', 'Cancel'));
    if (!ok) return;
    if (!Tw.restoreFrom(b)) UI.alert(L('복원 실패', 'Restore failed'), L('<p>브라우저에 저장할 수 없습니다.</p>', "<p>Can't save to the browser.</p>"));
  }

  Tw.hear('stale', staleWindow);
  Object.assign(Tw, { exportSave, importSave, openSettings, keySettings, restoreBackup });
})(EX.town);
