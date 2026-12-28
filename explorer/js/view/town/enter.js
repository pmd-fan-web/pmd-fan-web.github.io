// 거점 화면: 화면 바꾸기, 처음 화면, 마을에 들어설 때 띄우는 창
'use strict';

(Tw => {
  function show(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  }
  // ───────────────────────── 시작 화면 ─────────────────────────
  function boot() {
    document.title = GAME_TITLE + ' EX';
    Dungeon.init();
    Tw.loadGame();
    if (Tw.save) { Tw.applyPad(); Tw.applyOrient(); }   // 마을을 거치지 않고 이어하던 던전으로 바로 들어가도 터치 조작이 켜지게
    setTimeout(Tw.checkUpdate, 3000); setInterval(Tw.checkUpdate, 10 * 60 * 1000);
    // 플레이 시간 (v0.69부터): 창이 보이는 동안만 센다. 메모리에서 늘리고 다른 저장 때·창을 닫을 때 함께 저장된다
    let playTick = performance.now();
    setInterval(() => { const t = performance.now(), dt = Math.min(60, (t - playTick) / 1000); playTick = t; if (!document.hidden) Tw.tickPlay(dt); }, 15000);
    document.addEventListener('visibilitychange', () => { playTick = performance.now(); if (document.hidden) Tw.persist(); });
    // 다른 탭에 있다가 돌아오면 바로 확인 (1분에 한 번까지). 파일 하나를 읽을 뿐이라 서버(Firebase) 사용량과는 상관없다
    let lastCheckUpd = Date.now();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastCheckUpd > 60 * 1000) { lastCheckUpd = Date.now(); Tw.checkUpdate(); } });
    if (Online.enabled()) {
      document.getElementById('title-acct').innerHTML = `<span class="dim tiny">${L('☁ 온라인 연결 중…', '☁ Connecting…')}</span>`;
      Tw.onlineBoot = Online.init().then(async ok => {
        if (!ok) { document.getElementById('title-acct').innerHTML = `<span class="dim tiny">${L('☁ 서버에 연결하지 못했어요. 로그인 없이 플레이할 수 있어요.', "☁ Couldn't connect to the server. You can play without signing in.")}</span>`; return; }
        Tw.renderAcct();
        if (Online.loggedIn()) { await Tw.syncSave(); Tw.refreshTitle(); Tw.voteStarter(); Tw.voteEnding(); }
        Tw.startPresence();
      });
      Online.onChange(() => { Tw.renderAcct(); Tw.presenceAt = 0; Tw.presenceTick(); Tw.showOnline(); });
    }
    let starting = false;
    document.getElementById('btn-start').onclick = async () => {
      if (starting) return;
      starting = true;
      if (Tw.onlineBoot) await Promise.race([Tw.onlineBoot, new Promise(r => setTimeout(r, 5000))]);
      if (Tw.syncing) await Promise.race([Tw.syncing, new Promise(r => setTimeout(r, Tw.CLOUD_WAIT + 2000))]);   // 서버가 대답하지 않아도 들어간다 (v0.96: 한도 초과 날 이어하기가 멈추던 문제)
      starting = false;
      if (Tw.newerSave) {
        UI.open({ title: L('새 버전이 필요해요', 'A newer version is needed'), cancel: false,
          html: L(`<p>이 세이브는 <b>v${esc(Tw.newerSave)}</b>에서 저장됐는데, 지금 열린 게임은 옛 버전 <b>v${GAME_VERSION}</b>이에요.</p><p>세이브가 망가지지 않도록 새로고침해서 최신 버전으로 열어 주세요.</p>`, `<p>This save was made in <b>v${esc(Tw.newerSave)}</b>, but this game is the older <b>v${GAME_VERSION}</b>.</p><p>Reload to open the latest version so the save doesn't break.</p>`),
          choices: [{ label: L('새로고침', 'Reload'), fn: Tw.reloadFresh }] });
        return;
      }
      if (Tw.save) enterTown();
      else chooseTeam();
    };
    // 새 게임: 주인공 → 파트너
    const chooseTeam = () => Starter.begin(sp => { UI.closeAll(); EX.view.partnerPick.open(sp, mate => begin(sp, mate), chooseTeam); }, (cb, back) => EX.view.speciesPicker.open(cb, starterIds(), back));
    const begin = async (sp, mate) => { UI.closeAll(); const s = Tw.newSave(sp, mate); await Tw.askLegacy(s); Tw.startGame(s); enterTown(); Tw.voteStarter(); UI.alert(L('환영합니다!', 'Welcome!'), L(`<p>${esc(jo(spName(sp), '과'))} ${esc(jo(spName(mate), '으로'))} 모험을 시작합니다. 파트너 ${esc(jo(spName(mate), '은'))} 이야기가 끝날 때까지 늘 함께 탐험합니다.</p><p>마을에서 임무를 받고, 상점에서 준비한 뒤 던전으로 떠나 보세요.<br>던전 안에서 <b>O</b> 키로 자동 탐색, <b>Tab</b> 키로 자동 전투를 할 수 있습니다.<br>던전에서 쓰러뜨린 적이 가끔 동료가 되고 싶어 해요.</p>`, `<p>Your adventure begins with ${esc(spName(sp))} and ${esc(spName(mate))}. Your partner ${esc(spName(mate))} joins every expedition until the story ends.</p><p>Take missions in town, get ready at the shop, then head into a dungeon.<br>In dungeons, press <b>O</b> to auto-explore and <b>Tab</b> for auto battle.<br>Defeated enemies sometimes want to join you.</p>`)); };
    Tw.refreshTitle();
    const n = SPECIES_IDS.length;
    document.getElementById('title-sub').textContent = L(`v${GAME_VERSION} 베타 · 등장 포켓몬 ${n}종 · 스프라이트 PMD SpriteCollab`, `v${GAME_VERSION} Beta · ${n} Pokémon · Sprites: PMD SpriteCollab`);
    show('title-screen');
    Tw.titleFaces(); Tw.titleDev();
    Sound.title();
  }
  function claimGlobalGifts() {
    if (!Tw.save || Tw.save.day < 2 || UI.isOpen()) return;
    const list = Tw.takeGlobalGifts();
    if (!list.length) return;
    const lines = [];
    for (const g of list) {
      const parts = g.items.filter(([id]) => ITEMS[id]).map(([id, n]) => `${ITEMS[id].icon} <b>${esc(ITEMS[id].n)}</b>${n > 1 ? ' ×' + n : ''}`);
      if (g.money) parts.push(`₽${g.money}`);
      lines.push(`<p>${esc(g.note)}</p><p>${parts.join(' · ')} <span class="dim">${L('(창고로)', '(to storage)')}</span></p>`);
    }
    Tw.renderTown(); Sound.fanfare('reward', 'achieve');   // 팡파르 곡: music/reward (없으면 합성 효과음)
    UI.alert(L('🎁 선물이 도착했어요', '🎁 A gift arrived'), lines.join('<hr>'));
  }
  // 터치 기기에서 처음 한 번: 조작 방식을 고른다 (조이스틱이 생긴 것을 모를 수 있어서, v0.83)
  function askPadMode() {
    if (!Tw.save || Tw.save.settings.padModeAsked || !Tw.touchDevice() || Tw.touchCtl() === 'off') return;
    if (UI.isOpen()) { setTimeout(askPadMode, 1500); return; }   // 다른 창(탐험 재개 등)이 닫히면 묻는다
    Tw.save.settings.padModeAsked = true; Tw.persist();
    const pick = m => { Tw.setSetting('padMode', m); UI.toast(m === 'stick' ? L('조이스틱 + ABXY로 조작합니다.', 'Using the stick + ABXY.') : L('방향 버튼 + 아래 버튼(예전 방식)으로 조작합니다.', 'Using the direction pad + bottom buttons (classic).')); };
    UI.open({
      title: L('📱 터치 조작 방식', '📱 Touch controls'), cancel: false,
      html: L(`<p>던전에서 쓸 조작 방식을 골라 주세요. <span class="dim">(나중에 설정에서 언제든 바꿀 수 있어요)</span></p>
        <div class="row"><b class="grow">🕹 조이스틱 + ABXY <span class="tag">새로 나옴</span></b></div>
        <p class="dim">아래 조작 영역의 조이스틱을 끌어 8방향으로 걷고, A 공격(길게 누르면 기술) · B 자동 · X 행동 메뉴 · Y 조사. 크기·위치를 바꿀 수 있어요.</p>
        <div class="row"><b class="grow">✛ 방향 버튼 + 아래 버튼 <span class="tag">예전 방식</span></b></div>
        <p class="dim">게임 화면 위의 3×3 방향 버튼과 아래의 공격·자동·가방 등 버튼으로 조작해요.</p>`, `<p>Choose the controls to use in dungeons. <span class="dim">(You can change this any time in settings)</span></p>
        <div class="row"><b class="grow">🕹 Stick + ABXY <span class="tag">New</span></b></div>
        <p class="dim">Drag the stick in the control area to walk in 8 directions; A attack (hold for moves) · B auto · X action menu · Y look. Size and position are adjustable.</p>
        <div class="row"><b class="grow">✛ Direction pad + bottom buttons <span class="tag">Classic</span></b></div>
        <p class="dim">Use the 3×3 direction pad on the game screen and the attack, auto, bag and other buttons below.</p>`),
      choices: [{ label: L('🕹 조이스틱 + ABXY', '🕹 Stick + ABXY'), fn: () => pick('stick') }, { label: L('✛ 방향 버튼 (예전 방식)', '✛ Direction pad (classic)'), fn: () => pick('dpad') },
        { label: L('⌨ 터치 조작 끄기', '⌨ Turn off touch controls'), fn: () => { Tw.setSetting('touchCtl', 'off'); UI.toast(L('터치 조작을 껐습니다. 설정에서 다시 켤 수 있어요.', 'Touch controls are off. You can turn them back on in settings.')); } }],
    });
  }
  // 파트너가 없는 세이브: 마을에서 한 번 고른다. 레벨은 리더와 같다. 이미 데리고 있는 종이면 그 동료가 파트너가 된다
  function askPartner() {
    if (!Tw.save || Tw.Partner.mon(Tw.save)) return;
    if (UI.isOpen() || !Tw.inTown() || Story.busy()) { setTimeout(askPartner, 1500); return; }
    const hero = Tw.Partner.hero(Tw.save);
    EX.view.partnerPick.open(hero.sp, sp => { Tw.takePartner(sp); Tw.renderTown(); });
  }
  function enterTown() {
    if (Tw.save) setTimeout(askPartner, 700);
    Tw.applyPad();
    if (Tw.save) Tw.sweepAutoSell();
    if (Tw.save) setTimeout(claimGlobalGifts, 400);
    if (Tw.save) setTimeout(() => Story.check(), 1000);   // 이야기 (js/story.js, js/scenes.js)
    if (Tw.save) setTimeout(Tw.checkFinale, 1100);
    if (Tw.save) setTimeout(Tw.checkRankUp, 1300);
    if (Tw.save) setTimeout(Tw.checkQuests, 1600);
    Gfx.preload(() => { if (!Dungeon.run) Tw.renderTown(); });
    if (Tw.save) setTimeout(askPadMode, 900);   // 원작 아이템 아이콘: 처음 불러오면 마을 화면을 다시 그린다
    show('town-screen');
    Tw.checkUpdate();
    Sound.town();
    Tw.settleTown();
    Tw.renderTown();
    Tw.checkOnline();
    Tw.showIntro();   // 새 게임에서 한 번. 이야기와 다른 창은 이 창이 닫힌 뒤에 뜬다
    if (Tw.save.run) askResume(Tw.save.run);
  }
  // 멈춘 탐험을 이어할지. 포기는 한 번 더 묻고, 그만두면 이 창으로 돌아온다
  function askResume(r) {
    const giveUp = () => UI.open({
      title: L('포기', 'Give up'), html: L('<p>탐험을 포기합니다. 쓰러진 것과 같이 처리됩니다.</p>', '<p>Give up the exploration. It counts as fainting.</p>'),
      choices: [{ label: L('포기한다', 'Give up'), fn: () => Tw.abandonSavedRun() }, { label: L('돌아간다', 'Back'), def: true, fn: () => askResume(r) }], cancel: () => askResume(r),
    });
    UI.open({
      title: L('탐험 재개', 'Resume exploration'), html: L(`<p>${esc(dungeonById(r.dungeon).n)} ${EX.view.floors.label(r)} 탐험이 중단되어 있습니다.</p><p>이어서 하면 해당 층의 처음부터 다시 시작합니다.</p>`, `<p>Your exploration of ${esc(dungeonById(r.dungeon).n)} ${EX.view.floors.label(r)} was interrupted.</p><p>Resuming restarts from the beginning of that floor.</p>`),
      choices: [{ label: L('이어서 탐험한다', 'Resume'), fn: Tw.resumeRun }, { label: L('포기한다 (쓰러진 것으로 처리)', 'Give up (counts as fainting)'), fn: giveUp }],
      cancel: false,
    });
  }

  Object.assign(Tw, { show, boot, enterTown });
})(EX.town);
