// 거점 화면: 구조 요청의 칸과 코드 창 (게시판의 친구 구조)
'use strict';

(Tw => {
  // ───────────────────────── 친구 구조 (코드) ─────────────────────────
  function codeBox(title, html, code, label, then, extra = []) {
    UI.open({
      title, wide: true,
      html: `${html}<div class="code-box"><input class="code-text" readonly value="${code}"><button class="btn sm" data-copy>${L('복사', 'Copy')}</button></div>
        <p class="dim">${L('코드는 메신저 등으로 친구에게 보내 주세요. 이 화면은 게시판에서 다시 볼 수 있습니다.', 'Send the code to a friend by messenger or similar. You can see this again on the Board.')}</p>`,
      choices: [{ label: label || L('확인', 'OK'), fn: then || (() => {}), def: true }, ...extra], cancel: then || (() => {}),
      onOpen: box => {
        const inp = box.querySelector('.code-text');
        inp.onclick = () => inp.select();
        box.querySelector('[data-copy]').onclick = async () => {
          try { await navigator.clipboard.writeText(code); UI.toast(L('복사했습니다.', 'Copied.')); }
          catch (e) { inp.select(); document.execCommand && document.execCommand('copy'); UI.toast(L('선택된 코드를 Ctrl+C로 복사하세요.', 'Copy the selected code with Ctrl+C.')); }
        };
      },
    });
  }
  function sosPostedNote(s) {
    UI.alert(L('🆘 구조 요청', '🆘 Rescue request'), L(`<p>${esc(dungeonById(s.dungeon).n)} ${s.floor}F에서 쓰러진 <b>${esc(spName(s.sp))}</b> Lv${s.lv}의 구조 요청입니다.</p>
        <p>📋 <b>구조 게시판에 올렸어요.</b> 게임 안의 다른 탐험대가 게시판에서 보고 구조하러 와요.</p>
        <p class="warn">커뮤니티 등에 따로 구조 글이나 코드를 올리지 않아도 됩니다.</p>
        <p class="dim">누군가 구조하러 출발하거나 구조하면 게시판에서 자동으로 알려 드려요.</p>`, `<p>Rescue request for <b>${esc(spName(s.sp))}</b> Lv${s.lv}, fainted on ${esc(dungeonById(s.dungeon).n)} ${s.floor}F.</p>
        <p>📋 <b>Posted to the rescue board.</b> Other teams in the game will see it and come to help.</p>
        <p class="warn">No need to post a request or code elsewhere, like in communities.</p>
        <p class="dim">You'll be notified on the Board when someone sets out or rescues you.</p>`));
  }
  // 달성 선물 진행: 설명과 횟수를 섞지 않고, 횟수는 칸(●○)과 숫자로 따로 보여 준다 (v0.94)
  const GIFT_ICONS = { rescues: '🆘', missions: '📜' };
  function giftNote() {
    const row = kind => {
      const n = Tw.giftCount(kind), every = MILESTONE_GIFT[kind], k = n % every;
      return `<div class="gift-row"><span class="gift-name">${GIFT_ICONS[kind]} ${Tw.GIFT_NAMES[kind]}</span>
        <span class="gift-pips" title="${L(`${every}번마다 선물`, `A gift every ${every}`)}">${'●'.repeat(k)}${'○'.repeat(every - k)}</span>
        <span class="gift-left">${L(`다음 선물까지 <b>${every - k}</b>번`, `<b>${every - k}</b> to the next gift`)}</span><span class="gift-total dim">${L(`누적 ${n}번`, `${n} total`)}</span></div>`;
    };
    return `<div class="gift-box"><div class="dim">${L('🎁 <b>달성 선물</b> — 영양제·무지개구미·특성패치 중 하나를 창고로 드려요', '🎁 <b>Milestone gifts</b> — a vitamin, a Wonder Gummi or Ability Patch, sent to storage')}</div>${row('rescues')}${row('missions')}</div>`;
  }
  function sosSection() {
    const s = Tw.save.sos;
    let h = `<h3>${L('🆘 친구 구조', '🆘 Friend rescues')}</h3>` + giftNote();
    if (s) {
      const dg = dungeonById(s.dungeon);
      h += `<div class="row sos-row">${portraitImg(s.sp, 'portrait sm', s.revived ? 'Happy' : 'Pain', s.shiny)}<div class="grow">
        ${s.revived ? L(`<b>구조되었습니다!</b> ${esc(dg.n)} ${s.floor}F에서 이어서 탐험할 수 있어요.`, `<b>Rescued!</b> You can continue from ${esc(dg.n)} ${s.floor}F.`) : L(`<b>구조를 기다리는 중</b> — ${esc(dg.n)} ${s.floor}F에서 쓰러진 ${esc(spName(s.sp))} Lv${s.lv}`, `<b>Waiting for rescue</b> — ${esc(spName(s.sp))} Lv${s.lv}, fainted on ${esc(dg.n)} ${s.floor}F`)}
          <div class="dim">${L(`가방 ${s.snap.bag.length}칸${s.snap.held ? ` · 지닌 물건 ${esc(ITEMS[s.snap.held].n)}` : ''}이 함께 기다리고 있습니다.`, `${s.snap.bag.length} bag items${s.snap.held ? ` and the held ${esc(ITEMS[s.snap.held].n)}` : ''} are waiting with you.`)}</div>
        ${s.online && !s.revived ? (s.takenAt && s.takenAt > Date.now() - SOS_HOLD_MS
          ? `<div class="ok">${L(`🏃 다른 탐험대가 구조하러 출발했어요! (${Math.max(1, Math.round((Date.now() - s.takenAt) / 60000))}분 전)`, `🏃 Another team set out to rescue you! (${Math.max(1, Math.round((Date.now() - s.takenAt) / 60000))} min ago)`)} <span class="dim">${L('구조하던 탐험대가 게임을 끄거나 30분 넘게 던전에 들어가지 않으면 다시 게시판에 올라가요.', 'If that team quits or stays out of the dungeon for over 30 minutes, it goes back on the board.')}</span></div>`
            : `<div class="dim">${L('📋 구조 게시판에 올라가 있어요. 누군가 구조하러 가면 여기에 표시되고, 구조하면 자동으로 알려 드려요.', "📋 It's on the rescue board. When someone sets out it shows here, and you'll be notified when rescued.")}</div>`)
          : !s.revived && s.friend && Online.enabled() ? `<div class="dim">${L('👥 친구에게만 부탁한 요청 (게시판에 없음)', '👥 Friends-only request (not on the board)')}</div>` : ''}
        ${s.revived ? '' : `<div class="dim">🦨 ${L(`${Tw.sosAutoLeft(s) > 0 ? `${Math.ceil(Tw.sosAutoLeft(s) / 60000)}분 뒤에도` : '곧'} 구조하러 온 탐험대가 없으면 ${SOS_AUTO_NAME}가 대신 구조하러 와요.`, `If no team comes ${Tw.sosAutoLeft(s) > 0 ? `within ${Math.ceil(Tw.sosAutoLeft(s) / 60000)} min` : 'soon'}, ${SOS_AUTO_NAME} will come instead.`)}</div>`}</div>
        ${s.revived ? `<button class="btn sm" data-act="sos-resume">${L('이어서 탐험', 'Continue')}</button>` : `<button class="btn sm ghost" data-act="sos-show">${s.online && !Online.serverDown() ? L('자세히', 'Details') : L('SOS 코드', 'SOS code')}</button>` + (!s.online && Online.loggedIn() && !Online.serverDown() ? ` <button class="btn sm ghost" data-act="sos-post">${L('📋 게시판에 올리기', '📋 Post to the board')}</button>` : '') + ` <button class="btn sm ghost danger" data-act="sos-giveup">${L('포기', 'Give up')}</button>`}</div>`;
    }
    if (Online.enabled()) h += Online.loggedIn()
      ? L('<div class="row"><span class="grow">📋 <b>구조 게시판</b> <span class="dim">다른 플레이어의 구조 요청을 골라서 구하러 갈 수 있어요.</span></span><button class="btn sm" data-act="sos-board">게시판 보기</button></div>', '<div class="row"><span class="grow">📋 <b>Rescue board</b> <span class="dim">Pick another player\'s rescue request and go save them.</span></span><button class="btn sm" data-act="sos-board">View board</button></div>')
      : L('<div class="row"><span class="grow dim">📋 로그인하면 구조 게시판에서 다른 플레이어를 구조하거나 구조 요청을 올릴 수 있어요.</span><button class="btn sm ghost" data-act="account">로그인</button></div>', '<div class="row"><span class="grow dim">📋 Sign in to rescue other players or post requests on the rescue board.</span><button class="btn sm ghost" data-act="account">Sign in</button></div>');
    h += `<div class="code-box"><input id="code-input" placeholder="${L('친구에게 받은 코드 입력 (SOS / A-OK 코드)', 'Enter a code from a friend (SOS / A-OK)')}" autocomplete="off"><button class="btn sm" data-act="code-enter">${L('입력', 'Enter')}</button></div>`;
    const sent = (Tw.save.aokSent || []).filter(a => a.at && a.at > Date.now() - SOS_EXPIRE_MS).slice(-3);   // 최근 48시간에 보낸 것만 (v0.99)
    if (sent.length) h += `<div class="dim">${L('보낸 A-OK 코드', 'A-OK codes sent')}: ${sent.map(a => `<button class="link" data-act="aok-show" data-arg="${a.id}">${esc(spName(a.sp))} (${a.code.slice(0, 9)}…)</button>`).join(', ')}</div>`;
    return h;
  }
  async function enterCode() {
    const inp = document.getElementById('code-input');
    const d = Codes.decode(inp ? inp.value : '');
    if (d.error) { UI.alert(L('코드 오류', 'Code error'), `<p>${esc(d.error)}</p>`); return; }
    if (d.type === 'sos') return Tw.acceptSOS(d);
    if (d.type === 'aok') return Tw.receiveAOK(d);
    if (d.type === 'thx') return Tw.receiveTHX(d);
  }

  Object.assign(Tw, { codeBox, sosPostedNote, sosSection, enterCode });
})(EX.town);
