// 거점 화면: 계정 창 (새 게임에서는 꺼져 있다)
'use strict';

(Tw => {
  // 타이틀 화면의 계정 표시
  const standaloneApp = () => !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));
  function renderAcct() {
    const el = document.getElementById('title-acct'); if (!el) return;
    if (!Online.enabled()) { el.innerHTML = ''; return; }
    el.innerHTML = Online.loggedIn()
      ? L(`<span><b>${esc(Online.name())}</b> 님 · 클라우드 세이브 사용 중</span> <button class="btn sm ghost" data-acct>계정</button>`, `<span><b>${esc(Online.name())}</b> · using cloud save</span> <button class="btn sm ghost" data-acct>Account</button>`)
      : L(`<button class="btn sm" data-acct>로그인 / 계정 만들기</button><div class="dim tiny">로그인 없이도 플레이할 수 있어요. 로그인하면 다른 기기에서 이어하고 구조 게시판을 쓸 수 있어요.</div>`, `<button class="btn sm" data-acct>Sign in / Create account</button><div class="dim tiny">You can play without signing in. Signing in lets you continue on other devices and use the rescue board.</div>`)
        // 홈 화면에 추가한 웹앱은 (특히 아이폰) 브라우저와 저장 공간이 따로라 세이브가 보이지 않는다: 옮겨 오는 방법 안내
        + (standaloneApp() && !Tw.save ? L('<div class="warn tiny">홈 화면 앱은 브라우저와 저장 공간이 따로예요. 브라우저에서 하던 세이브는 로그인(클라우드 세이브)하거나, 브라우저에서 세이브 내보내기 → 여기서 불러오기로 옮겨 올 수 있어요.</div>', '<div class="warn tiny">The home-screen app has storage separate from the browser. Bring your browser save over by signing in (cloud save), or export it in the browser and load it here.</div>') : '');
    el.querySelector('[data-acct]').onclick = () => accountDialog();
    // 세이브가 없을 때: 처음 화면에서 바로 세이브 파일을 불러올 수 있게 (홈 화면 앱으로 옮겨 올 때 등)
    if (!Tw.save) {
      el.insertAdjacentHTML('beforeend', `<div><label class="btn sm ghost">${L('세이브 파일 불러오기', 'Load save file')}<input type="file" accept=".json,application/json" hidden id="title-import"></label></div>`);
      el.querySelector('#title-import').onchange = e => { if (e.target.files[0]) Tw.importSave(e.target.files[0]); e.target.value = ''; };
    }
  }
  // 처음 고른 포켓몬을 스타팅 순위에 한 번 넣는다 (로그인한 사람만, 계정마다 한 번)
  async function voteStarter() {
    if (!Online.loggedIn() || !Tw.save || !Tw.save.starter || Tw.save.starterVoted || !starterIds().includes(+Tw.save.starter)) return;   // 고를 수 없는 포켓몬 (세이브를 고친 경우)은 넣지 않는다
    try { await Online.voteStarter(Tw.save.starter); }
    catch (e) { if (!/permission/.test(e.code || '')) { console.warn(e); return; } }   // 거절 = 이미 넣었음
    Tw.save.starterVoted = true; Tw.persist();
  }
  async function afterLogin() {
    renderAcct();
    await Tw.syncSave();
    voteStarter(); Tw.voteEnding();
    renderAcct();
    if (Tw.save && document.getElementById('town-screen').classList.contains('active')) { Tw.renderTown(); Tw.checkOnline(true); }
  }
  function accountDialog(mode = 'login') {
    if (!Online.enabled()) return;
    if (Online.loggedIn()) return accountInfo();
    const su = mode === 'signup';
    let busy = false;
    const m = UI.open({
      title: su ? L('계정 만들기', 'Create account') : L('로그인', 'Sign in'),
      html: LANG === 'en' ? `<div class="acct-form">
        <label>ID <input id="ac-id" autocomplete="username" maxlength="16" placeholder="lowercase letters, digits, _ (3–16)" autocapitalize="off" spellcheck="false"></label>
        <label>Password <input id="ac-pw" type="password" autocomplete="${su ? 'new-password' : 'current-password'}" placeholder="6 or more characters"></label>
        ${su ? `<label>Confirm password <input id="ac-pw2" type="password" autocomplete="new-password"></label>
        <label>Nickname <input id="ac-nick" maxlength="10" placeholder="Name shown on the rescue board (blank = ID)"></label>
        <p class="dim tiny">IDs and nicknames must be unique.</p>` : ''}
        <p id="ac-msg" class="warn"></p></div>
        ${su ? `<p class="warn">⚠ <b>There is no password recovery.</b> No email is collected, so a forgotten password means a lost account. Write it down.</p>
          <p class="dim tiny">Sign up with just an ID and password. No email or other personal data. Don't reuse a password from another site.<br>
          Offensive or impersonating nicknames are not allowed and are hidden from others.</p>`
          : '<p class="dim tiny">Signing in also saves to the cloud so you can continue on other devices, and lets you use the rescue board.<br>There is no password recovery (no email is collected).</p>'}` : `<div class="acct-form">
        <label>아이디 <input id="ac-id" autocomplete="username" maxlength="16" placeholder="영어 소문자·숫자·_ 3~16자" autocapitalize="off" spellcheck="false"></label>
        <label>비밀번호 <input id="ac-pw" type="password" autocomplete="${su ? 'new-password' : 'current-password'}" placeholder="6자 이상"></label>
        ${su ? `<label>비밀번호 확인 <input id="ac-pw2" type="password" autocomplete="new-password"></label>
        <label>닉네임 <input id="ac-nick" maxlength="10" placeholder="구조 게시판에 보이는 이름 (한글 가능, 비우면 아이디)"></label>
        <p class="dim tiny">아이디와 닉네임은 다른 사람과 겹칠 수 없어요.</p>` : ''}
        <p id="ac-msg" class="warn"></p></div>
        ${su ? `<p class="warn">⚠ <b>비밀번호 찾기가 없어요.</b> 이메일을 받지 않아서, 비밀번호를 잊으면 계정을 되찾을 수 없어요. 꼭 적어 두세요.</p>
          <p class="dim tiny">아이디와 비밀번호만으로 가입해요. 이메일 같은 개인정보는 받지 않아요. 다른 사이트에서 쓰는 비밀번호는 쓰지 마세요.<br>
          욕설·비하·운영자 사칭 닉네임은 쓸 수 없고, 다른 사람에게 가려져 보여요.</p>`
          : '<p class="dim tiny">로그인하면 세이브가 클라우드에도 저장되어 다른 기기에서 이어할 수 있고, 구조 게시판을 쓸 수 있어요.<br>비밀번호 찾기는 없어요 (이메일을 받지 않기 때문).</p>'}`,
      choices: [
        { label: su ? L('가입하기', 'Sign up') : L('로그인', 'Sign in'), keep: true, fn: () => submit() },
        { label: su ? L('이미 계정이 있어요 (로그인)', 'I already have an account (sign in)') : L('계정 만들기', 'Create account'), fn: () => accountDialog(su ? 'login' : 'signup') },
        { label: L('닫기', 'Close'), fn: () => {} },
      ],
      onOpen: box => {
        box.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); submit(); } });
        setTimeout(() => box.querySelector('#ac-id').focus(), 0);
      },
    });
    async function submit() {
      if (busy) return;
      const v = id => (m.box.querySelector('#' + id) || {}).value || '';
      const msg = m.box.querySelector('#ac-msg');
      if (su && v('ac-pw') !== v('ac-pw2')) { msg.textContent = L('비밀번호 확인이 다릅니다.', "Passwords don't match."); return; }
      busy = true; msg.textContent = L('처리 중…', 'Working…');
      try {
        if (su) await Online.signUp(v('ac-id'), v('ac-pw'), v('ac-nick'));
        else await Online.signIn(v('ac-id'), v('ac-pw'));
      } catch (e) {
        if (e.joined) { UI.close(m); UI.alert(L('가입', 'Sign up'), `<p>${esc(e.msg)}</p>`); afterLogin(); return; }
        msg.textContent = e.msg || Online.why(e); busy = false; return;
      }
      UI.close(m);
      UI.toast(su ? L(`가입했어요. ${Online.name()} 님, 환영합니다!`, `Signed up. Welcome, ${Online.name()}!`) : L(`${Online.name()} 님, 어서 오세요!`, `Welcome back, ${Online.name()}!`));
      afterLogin();
    }
  }
  function accountInfo() {
    const m = Tw.syncMeta();
    UI.open({
      title: L('계정', 'Account'), wide: true,
      html: LANG === 'en' ? `<p>ID <b>${esc(Online.userId())}</b> · Nickname <b>${esc(Online.name())}</b></p>
        <p>Cloud save: ${m && m.uid === Online.uid() ? `in sync with the save from ${esc(new Date(m.at).toLocaleString('en-US'))}.` : 'not uploaded yet.'}</p>
        ${Online.nameTaken() ? '<p class="warn">Someone else already uses this nickname. Change it to use the rescue board.</p>' : ''}
        ${Tw.cloudErr ? `<p class="warn">Last error: ${esc(Tw.cloudErr)}</p>` : ''}
        <p class="dim">Progress is saved to this browser right away. It uploads to the cloud when you return from a dungeon, when you close the window or switch tabs, and every 30 minutes in town.</p>` : `<p>아이디 <b>${esc(Online.userId())}</b> · 닉네임 <b>${esc(Online.name())}</b></p>
        <p>클라우드 세이브: ${m && m.uid === Online.uid() ? `${esc(new Date(m.at).toLocaleString())}에 저장한 세이브와 맞춰져 있어요.` : '아직 올리지 않았어요.'}</p>
        ${Online.nameTaken() ? '<p class="warn">이 닉네임은 다른 사람이 먼저 쓰고 있어요. 구조 게시판을 쓰려면 닉네임을 바꿔 주세요.</p>' : ''}
        ${Tw.cloudErr ? `<p class="warn">마지막 오류: ${esc(Tw.cloudErr)}</p>` : ''}
        <p class="dim">진행 상황은 이 브라우저에는 바로 저장됩니다. 클라우드에는 던전을 마치고 돌아올 때, 창을 닫거나 다른 탭으로 갈 때, 마을에서는 30분마다 자동으로 올라갑니다.</p>`,
      choices: [
        { label: L('지금 클라우드에 저장', 'Save to the cloud now'), fn: async () => {
          if (Date.now() - Tw.lastUp < Tw.FLUSH_GAP) { UI.toast(L('방금 저장했어요. 잠시 뒤에 다시 눌러 주세요.', 'Just saved. Try again in a moment.')); return; }
          Tw.persist(); const ok = await Tw.uploadNow(); UI.toast(ok ? L('클라우드에 저장했어요.', 'Saved to the cloud.') : L(`저장하지 못했어요. ${Tw.cloudErr || ''}`, `Couldn't save. ${Tw.cloudErr || ''}`));
        } },
        { label: L('닉네임 바꾸기', 'Change nickname'), fn: renameDialog },
        { label: L('로그아웃', 'Sign out'), fn: logoutDialog },
        { label: L('계정 삭제', 'Delete account'), fn: deleteAccountDialog },
        { label: L('닫기', 'Close'), fn: () => {} },
      ],
    });
  }
  // 계정 삭제: 서버에 남은 내 기록을 모두 지운다. 이 브라우저의 세이브는 남는다 (로그인 없이 계속 플레이)
  function deleteAccountDialog() {
    let busy = false;
    const m = UI.open({
      title: L('계정 삭제', 'Delete account'),
      html: `<p>${L(`계정 <b>${esc(Online.userId())}</b>와(과) 서버에 있는 기록을 모두 지웁니다.`, `Deletes the account <b>${esc(Online.userId())}</b> and all its records on the server.`)}</p>
        <ul><li>${L('클라우드 세이브, 닉네임, 접속 기록', 'Cloud save, nickname, sign-in records')}</li><li>${L('아직 아무도 구조하지 않은 내 구조 요청', 'Your rescue requests nobody has answered yet')}</li></ul>
        <p class="warn">${L('되돌릴 수 없어요.', 'This cannot be undone.')}</p>
        <div class="acct-form"><label>${L('비밀번호 확인', 'Confirm password')} <input id="del-pw" type="password" autocomplete="current-password"></label>
        <label class="check"><input id="del-local" type="checkbox"> ${L('이 브라우저의 세이브도 지우기', "Also delete this browser's save")} <span class="dim">${L('(체크하지 않으면 로그인 없이 계속 플레이할 수 있어요)', '(leave unchecked to keep playing without signing in)')}</span></label>
        <p id="del-msg" class="warn"></p></div>`,
      choices: [{ label: L('계정을 삭제한다', 'Delete the account'), keep: true, fn: async () => {
        if (busy) return; busy = true;
        const msg = m.box.querySelector('#del-msg'); msg.textContent = L('지우는 중…', 'Deleting…');
        if (Tw.upTimer) { clearTimeout(Tw.upTimer); Tw.upTimer = null; }
        try { await Online.deleteAccount(m.box.querySelector('#del-pw').value); }
        catch (e) { msg.textContent = e.msg || Online.why(e); busy = false; return; }
        Tw.bound = false; Tw.setSyncMeta(null);
        if (m.box.querySelector('#del-local').checked) {   // 브라우저의 세이브와 백업까지 지우고 처음 화면으로
          try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem('pmdex_save_backups'); } catch (e) { /* 무시 */ }
          Tw.save = null; Tw.leaving = true; location.href = location.pathname; return;
        }
        if (Tw.save) delete Tw.save.sos?.online;
        UI.close(m); renderAcct(); Tw.refreshTitle();
        if (Tw.save && document.getElementById('town-screen').classList.contains('active')) Tw.renderTown();
        UI.alert(L('계정 삭제', 'Delete account'), L('<p>계정과 서버의 기록을 지웠어요. 이 브라우저의 세이브로 계속 플레이할 수 있어요.</p>', "<p>The account and its server records were deleted. You can keep playing with this browser's save.</p>"));
      } }, { label: L('그만둔다', 'Cancel'), fn: () => {} }],
    });
  }
  function renameDialog() {
    const m = UI.open({
      title: L('닉네임 바꾸기', 'Change nickname'), html: `<div class="acct-form"><label>${L('새 닉네임', 'New nickname')} <input id="ac-nick" maxlength="10" value="${esc(Online.name())}"></label><p id="ac-msg" class="warn"></p></div>`,
      choices: [{ label: L('바꾸기', 'Change'), keep: true, fn: async () => {
        try { await Online.setName(m.box.querySelector('#ac-nick').value); } catch (e) { m.box.querySelector('#ac-msg').textContent = e.msg || Online.why(e); return; }
        UI.close(m); UI.toast(L('닉네임을 바꿨어요.', 'Changed your nickname.')); renderAcct();
      } }, { label: L('그만둔다', 'Cancel'), fn: () => {} }],
    });
  }
  async function logoutDialog() {
    if (Tw.upTimer) { clearTimeout(Tw.upTimer); Tw.upTimer = null; }
    await Tw.uploadNow();
    UI.open({
      title: L('로그아웃', 'Sign out'), html: L('<p>로그아웃해도 이 브라우저의 세이브는 남아서 로그인 없이 계속할 수 있어요.</p><p class="dim">여럿이 쓰는 컴퓨터라면 이 브라우저의 세이브를 지워 두세요. 클라우드 세이브는 남아 있어서 다시 로그인하면 이어할 수 있어요.</p>', "<p>After signing out, this browser's save stays, so you can keep playing without signing in.</p><p class=\"dim\">On a shared computer, delete this browser's save. The cloud save remains, so you can continue after signing in again.</p>"),
      choices: [
        { label: L('로그아웃', 'Sign out'), fn: async () => { await Online.signOut(); Tw.bound = false; Tw.setSyncMeta(null); UI.toast(L('로그아웃했어요.', 'Signed out.')); renderAcct(); if (Tw.save && document.getElementById('town-screen').classList.contains('active')) Tw.renderTown(); } },
        { label: L('로그아웃하고 이 브라우저의 세이브도 지운다', "Sign out and delete this browser's save"), fn: async () => {
          await Online.signOut(); Tw.bound = false; Tw.setSyncMeta(null);
          try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem('pmdex_save_backups'); } catch (e) { /* 무시 */ }
          Tw.leaving = true; location.href = location.pathname;   // 떠나면서 옛 세이브를 다시 저장하지 않게
        } },
        { label: L('그만둔다', 'Cancel'), fn: () => {} },
      ],
    });
  }

  Object.assign(Tw, { renderAcct, voteStarter, accountDialog });
})(EX.town);
