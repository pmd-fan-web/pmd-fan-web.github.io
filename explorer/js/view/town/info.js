// 거점 화면: 설정의 '정보'(버전·가이드·세이브·크레딧)와 기록의 '이야기', 음악의 반복 구간
'use strict';

(Tw => {
  // 사용자 타일셋(DTEF) 설정 화면. 지금은 꺼져 있다 (tiles.js의 CUSTOM_TILESETS)
  // 사용자 타일셋·음악 파일 불러오기 (v0.92부터 설정의 정보에서 숨김: 원작 그림·음악이 기본으로 들어 있어서. 다시 보이려면 tabInfo에서 부르면 된다)
  function tilesetSection(s) {
    return `<h3>던전 타일셋 <span class="dim">(선택 사항)</span></h3>
      <p class="dim">기본은 게임이 직접 그린 타일입니다. 직접 구한 <b>DTEF 형식</b> 타일셋 PNG(가로:세로 18:8, 예: 432×192)를 불러오면 그 던전의 벽·바닥이 바뀝니다.
        변형 타일(<code>tileset_1.png</code>, <code>tileset_2.png</code>)도 함께 선택하면 섞어서 그립니다.
        불러온 파일은 이 브라우저에만 저장되고, 게임 파일에는 포함되지 않습니다. 게임 폴더의 <code>tiles/던전ID.png</code>(변형은 <code>던전ID_1.png</code>, <code>던전ID_2.png</code> / 공통은 <code>default.png</code>)에 넣어도 됩니다.</p>
      <label class="chk"><input type="checkbox" data-set="useTileset" ${s.useTileset === true ? 'checked' : ''}> 불러온 타일셋 사용 (끄면 기본 타일)</label>
      ${s.useTileset !== true ? '' : `<div class="tileset-list">${[{ id: '*', n: '모든 던전 공통' }, ...DUNGEONS].map(d => {
        const st = d.id === '*' ? (Tiles.uploaded['*'] ? '불러옴' : '') : Tiles.status(d.id);
        return `<div class="row"><span class="grow">${esc(d.n)} <span class="dim">${d.id === '*' ? '' : d.id}</span> ${st ? `<span class="tag">${st}</span>` : ''}</span>
          <label class="btn sm ghost">PNG 불러오기<input type="file" accept="image/png" multiple data-tileset="${d.id}" hidden></label>
          ${Tiles.uploaded[d.id] ? `<button class="btn sm ghost danger" data-act="tileset-del" data-arg="${d.id}">삭제</button>` : ''}</div>`;
      }).join('')}</div>`}`;
  }

  // 배경음악 파일 설정: music/ 폴더에 넣거나 여기서 불러온다 (불러온 파일은 이 브라우저에만 저장)
  function musicSection() {
    const rows = [{ id: 'title', n: '타이틀 (없으면 마을 곡)' }, { id: 'town', n: '마을' }, { id: 'boss', n: '보스전' }, { id: 'dungeon', n: '던전 공통 (던전별 파일이 없을 때)' },
      ...DUNGEONS.filter(d => !d.daily && (!d.hidden || Tw.unlocked(d))).map(d => ({ id: d.id, n: d.n }))];   // 오늘의 도전은 날마다 던전 곡 중 하나 (못 찾은 숨은 던전은 뺀다)
    return `<h3>배경음악 파일 <span class="dim">(선택 사항)</span></h3>
      <p class="dim">기본은 게임이 직접 합성한 배경음입니다. 음악 파일(ogg / mp3 / m4a / wav)을 불러오거나 게임 폴더의 <code>music/이름.ogg</code>에 넣으면 그 곡을 반복 재생합니다.
        파일이 없는 곳은 합성 배경음이 나옵니다. 불러온 파일은 이 브라우저에만 저장되고 게임 파일에는 포함되지 않습니다.</p>
      <div class="tileset-list">${rows.map(r => `<div class="row"><span class="grow">${esc(r.n)} <span class="dim">music/${r.id}.ogg</span> ${Sound.uploaded.has(r.id) ? '<span class="tag">불러옴</span>' : ''}</span>
        <button class="btn sm ghost" data-act="music-loop" data-arg="${r.id}" title="인트로 뒤 반복 구간 설정">루프</button>
        <label class="btn sm ghost">파일 불러오기<input type="file" accept="audio/*,.ogg,.mp3,.m4a,.wav" data-music="${r.id}" hidden></label>
        ${Sound.uploaded.has(r.id) ? `<button class="btn sm ghost danger" data-act="music-del" data-arg="${r.id}">삭제</button>` : ''}</div>`).join('')}</div>`;
  }

  // 곡의 루프 구간 설정
  async function musicLoopDialog(key) {
    const info = await Sound.loopInfo(key);
    if (!info) { UI.alert('루프 설정', `<p>이 곡의 음악 파일이 없습니다. <code>music/${esc(key)}.ogg</code>에 넣거나 파일을 불러오세요.</p>`); return; }
    const f = v => (v == null ? '' : (+v).toFixed(3));
    const src = info.user ? '설정의 정보에서 설정한 값' : info.cfg ? 'music/loops.js' : info.tags ? '파일 안의 루프 정보' : '없음 (곡 전체 반복)';
    const m = UI.open({
      title: `루프 구간 — ${esc(key)}`, wide: true,
      html: `<p>곡 길이 <b>${info.dur.toFixed(2)}초</b> · 지금 쓰는 루프: <b>${info.use ? `${f(info.use.start)}초 ~ ${f(info.use.end)}초` : '곡 전체'}</b> <span class="dim">(${src})</span></p>
        ${info.tags ? `<p class="dim">파일 안의 루프 정보: ${f(info.tags.start)}초 ~ ${info.tags.end ? f(info.tags.end) + '초' : '끝'}</p>` : ''}
        ${info.cfg ? `<p class="dim">music/loops.js: ${f(info.cfg.start)}초 ~ ${info.cfg.end ? f(info.cfg.end) + '초' : '끝'}</p>` : ''}
        <div class="loop-form"><label>루프 시작 <input type="number" step="0.001" min="0" id="lp-s" value="${f(info.use ? info.use.start : 0)}">초</label>
          <label>루프 끝 <input type="number" step="0.001" min="0" id="lp-e" value="${f(info.use ? info.use.end : info.dur)}">초</label></div>
        <p class="dim">곡이 루프 끝에 닿으면 루프 시작으로 돌아갑니다. 끝을 비우면 곡 끝까지.
          ${info.exact ? '' : '<br>⚠ 게임을 파일로 직접 열면(file://) 브라우저 제한 때문에 연결 부분에서 아주 짧게 끊길 수 있어요. 파일 안의 루프 정보도 읽지 못해서, 여기서 설정하거나 music/loops.js에 적어야 합니다.'}</p>`,
      choices: [
        { label: '저장', fn: () => { Sound.endPreview(); const s0 = +document.getElementById('lp-s').value || 0, e0 = +document.getElementById('lp-e').value || 0; Sound.setLoop(key, { start: s0, end: e0 }); UI.toast('루프 구간을 저장했습니다.'); Tw.renderTown(); } },
        { label: '연결 부분 들어 보기 (저장된 값 기준, 끝나기 3초 전부터)', fn: async () => { const ok = await Sound.previewLoop(key); if (!ok) UI.toast('들을 수 없습니다.'); setTimeout(() => musicLoopDialogKeep(key), 0); } },
        { label: '설정 지우기 (파일 정보·loops.js 사용)', fn: () => { Sound.endPreview(); Sound.setLoop(key, null); UI.toast('설정을 지웠습니다.'); } },
        { label: '닫기', fn: () => Sound.endPreview() },
      ],
    });
    return m;
  }
  // 미리 듣기 중에는 같은 창을 다시 띄운다
  function musicLoopDialogKeep(key) { musicLoopDialog(key); }

  function storyScreen() {
    const more = [Tw.Partner.ended(Tw.save) ? `<button class="btn sm ghost" data-act="ending">${L('엔딩 다시 보기', 'Watch the ending again')}</button>` : '', Online.enabled() ? `<button class="btn sm ghost" data-act="ending-stats">${L('엔딩 통계', 'Ending stats')}</button>` : ''].join('');
    return `${Story.replayHtml()}${Tw.loopHtml()}${more ? `<div class="btns">${more}</div>` : ''}`;
  }
  function infoHtml() {
    const cr = DATA.species[townLook(Tw.mon(Tw.save.current))].cr || ['?', '?'];
    const s = Tw.save.settings;
    return LANG === 'en' ? `<h3>Version</h3>
      <div class="row"><span class="grow">Labyrinth Explorers EX <b>v${GAME_VERSION} Beta</b> <span class="dim">(${GAME_DATE})</span>${ENV === 'dev' ? ' <span class="tag">dev</span>' : ''}${Tw.updateVer ? ` <button class="link" data-act="update">New v${esc(Tw.updateVer)}</button>` : ''}
        <div class="dim">When trading rescue codes or Daily records with friends, make sure you're on the same version.</div></span>
        ${VERSION_NOTES.length ? '<button class="btn sm ghost" data-act="version-notes">Patch notes</button>' : ''}</div>
      <div class="btns">${Tw.devButton()}</div>
      <h3>Game guide</h3><div class="row"><span class="grow">Type matchups · battle rules · status · weather · controls and more</span><button class="btn sm" data-act="guide-menu">View guide</button></div>
      ${Online.enabled() ? `<h3>Account</h3><div class="row"><span class="grow">${Online.loggedIn() ? `Signed in as <b>${esc(Online.name())}</b> · your save is also stored in the cloud${Tw.cloudErr ? ` <span class="warn">(${esc(Tw.cloudErr)})</span>` : ''}` : 'Not signed in. Sign in to continue on other devices and use the rescue board.'}</span>
        <button class="btn sm${Online.loggedIn() ? ' ghost' : ''}" data-act="account">${Online.loggedIn() ? 'Account' : 'Sign in / Sign up'}</button></div>` : ''}
      ${Online.enabled() ? `<h3>Starter ranking</h3><div class="row"><span class="grow">The Pokémon teams chose first <span class="dim">(signed-in teams · updated daily)</span></span>
        <button class="btn sm ghost" data-act="starter-rank">View</button></div>` : ''}
      <h3>Save data</h3>
      <p class="dim">${Online.loggedIn() ? 'Your save is stored in this browser and in the cloud. Export it to a file now and then, just in case.' : 'Your save is stored only in this browser. Export it to a file before clearing browser data or moving to another computer.'}</p>
      <div class="btns"><button class="btn" data-act="save-export">Export save</button> <button class="btn ghost" data-act="save-import">Load save</button> <button class="btn ghost danger" data-act="reset">Reset save data</button></div>
      ${Tw.backups().length ? `<p class="dim">Backups made automatically on updates (last 3)</p>${Tw.backups().map((b, i) => `<div class="row"><span class="grow">v${esc(b.ver)} save <span class="dim">${esc(new Date(b.at).toLocaleString('en-US'))}</span></span>
        <button class="btn sm ghost" data-act="restore-backup" data-arg="${i}">Restore this backup</button></div>`).join('')}` : ''}
      <h3>Credits</h3>
      <p>Pokémon sprites and portraits: <a href="https://sprites.pmdcollab.org/" target="_blank" rel="noopener">PMD Sprite Repository (SpriteCollab)</a>, CC BY-NC 4.0.<br>
      Current character ${esc(spName(townLook(Tw.mon(Tw.save.current))))}: sprite by ${esc(cr[0])} / portrait by ${esc(cr[1] || '?')}</p>
      <p>Pokémon data (names, stats, moves): <a href="https://pokeapi.co/" target="_blank" rel="noopener">PokeAPI</a></p>
      <p>Original dungeon tilesets and music (if present in the game's tiles/ and music/ folders): Pokémon Mystery Dungeon series © Nintendo / Spike Chunsoft</p>
      <p>Item, trap and status pixel art in dungeons: Pokémon Mystery Dungeon: Red Rescue Team © Nintendo / Spike Chunsoft (The Spriters Resource)</p>
      <p>This game's source code: GNU AGPL-3.0 (LICENSE file in the game folder)</p>
      <p>Bug reports · questions · deletion requests: <a href="https://github.com/pmd-fan-web/pmd-fan-web.github.io/issues" target="_blank" rel="noopener">GitHub Issues</a></p>
      <h3>Privacy</h3>
      <p class="dim">Everything stays in this browser and nothing is sent to a server.</p>
      <p class="dim">Non-commercial fan game. Pokémon © Nintendo / Creatures Inc. / GAME FREAK inc. Pokémon Mystery Dungeon © Spike Chunsoft.</p>`
      : `<h3>버전</h3>
      <div class="row"><span class="grow">미궁 탐험대 EX <b>v${GAME_VERSION} 베타</b> <span class="dim">(${GAME_DATE})</span>${ENV === 'dev' ? ' <span class="tag">개발 환경</span>' : ''}${Tw.updateVer ? ` <button class="link" data-act="update">새 버전 v${esc(Tw.updateVer)}</button>` : ''}
        <div class="dim">친구와 구조 코드나 오늘의 도전 기록을 주고받을 때는 서로 같은 버전인지 확인하세요.</div></span>
        ${VERSION_NOTES.length ? '<button class="btn sm ghost" data-act="version-notes">변경 내역</button>' : ''}</div>
      <div class="btns">${Tw.devButton()}</div>
      <h3>게임 가이드</h3><div class="row"><span class="grow">타입 상성 · 전투 규칙 · 상태이상 · 날씨 · 조작법 등</span><button class="btn sm" data-act="guide-menu">가이드 보기</button></div>
      ${Online.enabled() ? `<h3>계정</h3><div class="row"><span class="grow">${Online.loggedIn() ? `<b>${esc(Online.name())}</b> 님으로 로그인 · 세이브가 클라우드에도 저장됩니다${Tw.cloudErr ? ` <span class="warn">(${esc(Tw.cloudErr)})</span>` : ''}` : '로그인하지 않았어요. 로그인하면 다른 기기에서 이어하고 구조 게시판을 쓸 수 있어요.'}</span>
        <button class="btn sm${Online.loggedIn() ? ' ghost' : ''}" data-act="account">${Online.loggedIn() ? '계정' : '로그인 / 가입'}</button></div>` : ''}
      ${Online.enabled() ? `<h3>스타팅 순위</h3><div class="row"><span class="grow">탐험대가 처음 고른 포켓몬 순위 <span class="dim">(로그인한 탐험대 기준 · 하루에 한 번 갱신)</span></span>
        <button class="btn sm ghost" data-act="starter-rank">보기</button></div>` : ''}
      <h3>세이브 관리</h3>
      <p class="dim">${Online.loggedIn() ? '세이브는 이 브라우저와 클라우드에 저장됩니다. 만일을 위해 가끔 파일로도 내보내 두세요.' : '세이브는 이 브라우저에만 저장됩니다. 브라우저 데이터를 지우거나 다른 컴퓨터로 옮기기 전에 파일로 내보내 두세요.'}</p>
      <div class="btns"><button class="btn" data-act="save-export">세이브 내보내기</button> <button class="btn ghost" data-act="save-import">세이브 불러오기</button> <button class="btn ghost danger" data-act="reset">저장 데이터 초기화</button></div>
      ${Tw.backups().length ? `<p class="dim">업데이트할 때 자동으로 만든 백업 (최근 3개)</p>${Tw.backups().map((b, i) => `<div class="row"><span class="grow">v${esc(b.ver)} 세이브 <span class="dim">${esc(new Date(b.at).toLocaleString())}</span></span>
        <button class="btn sm ghost" data-act="restore-backup" data-arg="${i}">이 백업으로 복원</button></div>`).join('')}` : ''}
      <h3>크레딧</h3>
      <p>포켓몬 스프라이트와 초상화: <a href="https://sprites.pmdcollab.org/" target="_blank" rel="noopener">PMD Sprite Repository (SpriteCollab)</a>, CC BY-NC 4.0.<br>
      현재 캐릭터 ${esc(spName(townLook(Tw.mon(Tw.save.current))))}: 스프라이트 by ${esc(cr[0])} / 초상화 by ${esc(cr[1] || '?')}</p>
      <p>포켓몬 데이터(이름, 능력치, 기술): <a href="https://pokeapi.co/" target="_blank" rel="noopener">PokeAPI</a></p>
      <p>원작 던전 타일셋·음악 (게임 폴더의 tiles/, music/에 들어 있는 경우): Pokémon Mystery Dungeon 시리즈 © Nintendo / Spike Chunsoft</p>
      <p>던전의 아이템·함정·상태 이상 도트 그림: Pokémon Mystery Dungeon: Red Rescue Team © Nintendo / Spike Chunsoft (The Spriters Resource)</p>
      <p>이 게임의 소스 코드: GNU AGPL-3.0 (게임 폴더의 LICENSE 파일)</p>
      <p>버그 제보 · 문의 · 삭제 요청: <a href="https://github.com/pmd-fan-web/pmd-fan-web.github.io/issues" target="_blank" rel="noopener">GitHub Issues</a></p>
      <h3>개인정보</h3>
      <p class="dim">모든 기록은 이 브라우저에만 저장되고, 서버로 보내지 않습니다.</p>
      <p class="dim">비상업적 팬 게임입니다. Pokémon © Nintendo / Creatures Inc. / GAME FREAK inc. Pokémon Mystery Dungeon © Spike Chunsoft.</p>`;
  }

  Object.assign(Tw, { musicLoopDialog, infoHtml, storyScreen });
})(EX.town);
