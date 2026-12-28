// 거점: 온라인 구조 확인과 구조 게시판 (새 게임에서는 꺼져 있다)
'use strict';

(Tw => {
  // 게시판에 올린 내 구조 요청을 실시간으로 지켜본다: 구조되거나 누가 구조하러 가면 바로 확인 (던전 안이면 마을에 돌아왔을 때)
  Tw.sosWatch = null; Tw.sosWatchId = null; Tw.sosPending = false;
  Tw.sosLast = undefined;   // 지켜보기로 받은 내 요청의 마지막 값 (undefined: 아직 못 받음). 있으면 checkOnline이 따로 읽지 않는다 (v0.96)
  function watchMySOS() {
    if (Tw.idle || Tw.staleWin) return;
    const s = Tw.save && Tw.save.sos, id = s && s.online && !s.revived && Online.loggedIn() ? (s.docId || s.id) : null;
    if (id === Tw.sosWatchId) return;
    if (Tw.sosWatch) { Tw.sosWatch(); Tw.sosWatch = null; }
    Tw.sosWatchId = id; Tw.sosLast = undefined;
    if (!id) return;
    let first = true;
    Tw.sosWatch = Online.watchSOS(id, d => {
      if (Tw.sosWatchId === id) Tw.sosLast = d;
      if (first) { first = false; return; }   // 처음 읽은 값은 checkOnline이 이미 본다
      const s2 = Tw.save && Tw.save.sos;
      const changed = !d || d.status !== 'open' || (d.takenBy && !s2?.takenAt) || (!d.takenBy && s2?.takenAt);
      if (!changed) return;
      if (Tw.inTown()) checkOnline(true); else Tw.sosPending = true;
    });
  }

  // 구조 게시판 확인: 내 요청이 구조됐는지, 내가 구조한 친구가 감사 편지를 보냈는지 (자주 읽지 않게 1분 30초 간격)
  // 게시판 구조 완료를 서버에 전하고 구조 보답을 준다. { ok, html } / { lost } / { denied, msg } / { error } (error면 다음에 다시)
  const claimingNow = new Set();
  async function claimRescueOne(id, r) {
    const doc = r.docId || id;
    claimingNow.add(doc);
    try {
      let ok;
      try { ok = await Online.claimRescue(doc, r.me, !!Tw.save.settings.noGift); }
      catch (e) {
        if (!/permission|name-taken/.test((e && e.code) || '')) return { error: true };
        claimFailed.add(doc);
        return { denied: true, msg: e.msg || L('서버가 구조 완료를 받아 주지 않았어요.', "The server didn't accept the rescue.") };
      }
      if (!ok) { r.thanked = true; r.lost = true; Tw.persist(); return { lost: true }; }
      // 구조 보답: 요청자가 게임을 그만둬도 받을 수 있게 바로 준다 (감사 편지는 따로)
      r.claimed = true;
      const html = giveRescueBonus(dungeonById(r.dungeon), r.floor || 5); Tw.persist();
      return { ok: true, html };
    } catch (e) { console.warn(e); return { error: true }; }
    finally { claimingNow.delete(doc); }
  }
  // 코드 구조 보답 (v0.99): 게시판 구조처럼 구조한 그 자리에서 무작위 아이템과 돈 (감사 코드를 주고받지 않아도 되게)
  function codeRescueBonus(m, lines) { lines.push(giveRescueBonus(dungeonById(m.dungeon), m.floor || 5)); }
  // 구조 보상 (v0.102 보강: 전체적으로 올리고, 20층 이상·후반 던전이면 더): 보답 아이템 1~3개 + 돈
  function rescueScale(dg, fl) {
    const tier = dg ? dungeonTier(dg) : 0, deep = fl >= 20, late = tier >= MAIN_LINE.length - 3;
    return { tier, deep, late, mul: (deep ? 1.5 : 1) * (late ? 1.3 : 1), items: 1 + (deep ? 1 : 0) + (late ? 1 : 0) };
  }
  const rescueMoney = (dg, fl) => { const sc = rescueScale(dg, fl); return Math.round((300 + fl * 80) * (1 + sc.tier * 0.4) * MISSION_MONEY_MUL * sc.mul / 10) * 10; };
  function giveRescueBonus(rdg, fl) {
    const sc = rescueScale(rdg, fl), ract = EX.systems.loot.dungeonAct(rdg);
    const got = [];
    for (let i = 0; i < sc.items; i++) { const item = rollMega('rescue', ract, rdg) || weighted(EX.systems.loot.reward(ract, rdg)); Tw.storeAdd(item); got.push(item); }
    const money = Math.round((200 + fl * 50) * (1 + sc.tier * 0.15) * sc.mul / 10) * 10;
    Tw.save.money += money;
    return `${L('구조 보답', 'Rescue reward')}: ${got.map(id => `${ITEMS[id].icon} <b>${esc(ITEMS[id].n)}</b>`).join(', ')} ${L('(창고로)', '(to storage)')} · ₽${money}${sc.deep || sc.late ? ` <span class="dim">(${[sc.deep ? L('깊은 층', 'deep floor') : '', sc.late ? L('후반 던전', 'late dungeon') : ''].filter(Boolean).join('·')} ${L('보너스', 'bonus')})</span>` : ''}`;
  }
  let lastCheck = 0, checking = false;
  let sosRelinked = false;
  const claimFailed = new Set();
  const thxChecked = new Map(), THX_CHECK_MS = 15 * 60 * 1000;   // 감사 편지를 마지막으로 확인한 시각 (이번 접속 동안)   // 구조 완료를 서버가 거절한 요청 (이번 접속 동안은 다시 보내지 않는다)
  async function checkOnline(force) {
    if (Tw.idle || !Tw.save || !Tw.bound || !Online.loggedIn() || checking || (!force && Date.now() - lastCheck < 90 * 1000) || Tw.isStale()) return;
    checking = true; lastCheck = Date.now();
    try {
      await flushThanks();
      const s = Tw.save.sos;
      // 게시판에 올린 표시가 세이브에서 빠진 요청 (예전 클라우드 동기화 버그): 서버에서 내 요청을 찾아 다시 잇는다 (접속마다 한 번)
      if (s && !s.online && !s.revived && !s.friend && !sosRelinked) {   // 친구에게만 부탁한 요청은 서버에 없다
        sosRelinked = true;
        const docId = await Online.findMySOS(s.id);
        if (docId) { s.docId = docId; s.online = true; Tw.persist(); }
      }
      if (s && s.online && !s.revived) {
        const myId = s.docId || s.id;
        const d = Tw.sosWatch && Tw.sosWatchId === myId && Tw.sosLast !== undefined ? Tw.sosLast : await Online.getSOS(myId);   // 지켜보는 중이면 따로 읽지 않는다
        // 서버의 값은 다른 사람이 쓴 것이라 숫자·이름을 다시 확인한다 (조작된 값이 화면에 그대로 들어가지 않게)
        // 구조한 사람의 포켓몬이 이 버전에 없어도 (더 새 버전에서 구조) 부활은 시킨다. 그림만 내 포켓몬으로
        const rs = d && d.rescuer;
        if (d && d.status === 'rescued' && rs) {
          const known = hasKey(DATA.species, rs.sp);
          await Tw.receiveAOK({ id: s.id, sp: known ? +rs.sp : s.sp, lv: clamp(Math.floor(+rs.lv) || 1, 1, MAX_LEVEL), sh: known && rs.shiny ? 1 : 0, noGift: rs.noGift === true }, Online.cleanName(rs.name));
        } else if (d && d.status === 'open') {
          // 다른 탐험대가 구조하러 갔는지 (맡은 지 30분이 지나면 다시 게시판으로, 구조 중이면 연장됨)
          const at = d.takenBy && d.takenAt && d.takenAt.toMillis ? d.takenAt.toMillis() : 0;
          const taken = at && at > Date.now() - SOS_HOLD_MS ? at : null;
          if (taken && !s.takenAt) UI.toast(L('🏃 다른 탐험대가 구조하러 출발했어요!', '🏃 Another team set out to rescue you!'));
          if ((s.takenAt || null) !== taken) { s.takenAt = taken; Tw.persist(); }
          setTimeout(() => Tw.autoRescue(s), 0);
        } else if (!d) {   // 요청이 서버에서 사라짐: 게시판으로는 더 기다릴 수 없다 (코드로 구조받거나 포기)
          s.online = false; Tw.persist();
          UI.alert(L('🆘 구조 요청', '🆘 Rescue request'), L('<p>구조 게시판에서 내 구조 요청을 찾을 수 없어요. 게시판에서 SOS 코드를 친구에게 보내거나, 포기하고 돌아갈 수 있어요.</p>', "<p>Can't find your request on the rescue board. Send your SOS code to a friend from the Board, or give up and return.</p>"));
        }
      }
      const thxDue = [];
      for (const [id, r] of Object.entries(Tw.save.rescued || {})) {
        if (!r.online || r.thanked) continue;
        const doc = r.docId || id;
        if (!r.claimed) {
          if (claimFailed.has(doc) || claimingNow.has(doc)) continue;   // 이번 접속에서 서버가 거절함 / 던전에서 지금 전하는 중
          const c = await claimRescueOne(id, r);
          if (c.ok) UI.alert(L('✅ 구조 완료', '✅ Rescue complete'), `<div class="center">${portraitImg(r.sp, 'portrait big', 'Joyous', r.shiny)}</div>
          <p class="center">${L(`${esc(spName(r.sp))}의 구조 완료를 요청자에게 전했어요!`, `Told the requester that ${esc(spName(r.sp))} was rescued!`)}</p>
          <p class="center">${c.html}</p><p class="center dim">${L('요청자가 감사 편지를 보내면 선물이 더 올 수도 있어요.', 'If the requester sends a thank-you letter, a gift may come too.')}</p>`);
          else if (c.lost) UI.toast(L(`${spName(r.sp)}: 다른 탐험대가 먼저 구조했거나 요청이 취소됐어요.`, `${spName(r.sp)}: another team rescued it first, or the request was canceled.`));
          else if (c.denied) UI.alert(L('구조 완료를 전하지 못했어요', "Couldn't report the rescue"), `<p>${esc(c.msg)}</p><p class="dim">${L('닉네임 문제라면 계정 창에서 닉네임을 바꾼 뒤 새로고침하면 다시 전해요.', 'If it is a nickname problem, change your nickname in the account window and reload to send it again.')}</p>`);
          continue;
        }
        if (Date.now() - (thxChecked.get(doc) || 0) < THX_CHECK_MS) continue;   // 감사 편지 확인: 접속마다 한 번, 그 뒤 15분마다 (v0.96)
        thxChecked.set(doc, Date.now());
        thxDue.push([doc, r]);
      }
      // 감사 편지 (v1.11): 감사 편지가 온 내 구조를 한 번에 묻는다 (예전에는 구조한 요청마다 읽기 1번). 묻지 못하면 예전처럼 하나씩
      let thx = null;
      if (thxDue.length) try { thx = new Map((await Online.myThanked()).map(d => [d.id, d])); } catch (e) { console.warn(e); }
      for (const [doc, r] of thxDue) {
        const d = thx ? thx.get(doc) || (+String(doc).split('_')[0] + SOS_TTL_MS < Date.now() ? null : { status: 'rescued' }) : await Online.getSOS(doc);
        if (!d) { r.thanked = true; Tw.persist(); continue; }   // 서버에서 지워진 (7일이 지난) 요청
        if (d.status === 'thanked') {
          await Tw.gotThanks(r, hasKey(ITEMS, d.thx) && d.thx !== 'quest' ? d.thx : null, Online.cleanName(d.name));
          Online.deleteSOS(doc).catch(() => {});   // 다 쓴 요청은 지운다
        }
      }
    } catch (e) { console.warn('구조 게시판 확인 실패', e); }
    finally { checking = false; }
    if (Tw.tab === 'board' && document.getElementById('town-screen').classList.contains('active') && !UI.isOpen()) Tw.renderTown();
  }
  // 감사 편지는 보낼 때 실패해도 다음에 다시 보낸다
  async function flushThanks() {
    const q = Tw.save.thxQueue || [];
    while (q.length) {
      try { await Online.thankSOS(q[0].id, q[0].item); } catch (e) { if (!/not-found|permission/.test(e.code || '')) throw e; }
      q.shift(); Tw.persist();
    }
  }

  const ONLINE_RESCUE_MAX = 2;   // 게시판 구조 임무는 한 번에 이만큼 (한 사람이 요청을 다 가져가지 않게)
  async function starterRank() {
    let r;
    try { r = await Online.starterRanks(); } catch (e) { UI.alert(L('🏆 스타팅 순위', '🏆 Starter ranking'), `<p>${esc(Online.why(e))}</p>`); return; }
    // 처음에 고를 수 없는 포켓몬 (세이브를 고쳐 넣은 표)은 빼고 보여 준다 (v1.11)
    const list = Object.entries(r.c).map(([sp, n]) => [+sp, +n || 0]).filter(([sp, n]) => n > 0 && starterIds().includes(sp)).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    const total = list.reduce((t, [, n]) => t + n, 0);
    let rank = 0, prev = -1;
    const rows = list.map(([sp, n], i) => { if (n !== prev) { rank = i + 1; prev = n; }
      return `<div class="row">${rank <= 3 ? ['🥇', '🥈', '🥉'][rank - 1] : `<b class="num">${rank}</b>`} ${portraitImg(sp, 'portrait sm')}<span class="grow"><b>${esc(spName(sp))}</b></span><span>${n}${L('명', '')} <span class="dim">(${Math.round(n * 100 / total)}%)</span></span></div>`; }).join('');
    UI.alert(L('🏆 스타팅 순위', '🏆 Starter ranking'), `${total ? `<p class="dim">${L(`전체 ${list.length}종`, `${list.length} species`)}</p><div class="rank-list">${rows}</div>` : `<p>${L('아직 집계된 탐험대가 없어요.', 'No teams counted yet.')}</p>`}
        <p class="dim tiny">${L(`총 ${total}명 · ${esc(r.day)} 기준 (하루에 한 번 갱신) · 로그인한 탐험대가 처음 고른 포켓몬만 세요 (v0.33부터 시작한 탐험대).`, `${total} total · as of ${esc(r.day)} (updated daily) · counts only the first Pokémon chosen by signed-in teams (teams started from v0.33).`)}</p>`);
  }

  async function sosBoard(force) {
    if (!Online.loggedIn()) return Tw.accountDialog();
    let list;
    try { list = await Online.listSOS(force === true); } catch (e) { UI.alert(L('📋 구조 게시판', '📋 Rescue board'), `<p>${esc(Online.why(e))}</p>`); return; }
    list = list.filter(s => dungeonById(s.dungeon) && hasKey(DATA.species, s.sp) && Number.isInteger(s.floor) && Number.isInteger(s.lv) && s.lv >= 1 && s.lv <= MAX_LEVEL)
      .map(s => ({ ...s, sp: +s.sp, name: Online.cleanName(s.name), created: +s.created || Date.now(), floor: Math.min(+s.floor || 1, dungeonById(s.dungeon)?.floors || 99) }));   // 층수가 줄어든 던전의 예전 요청은 마지막 층으로 보인다
    const taken = sid => !!((Tw.save.rescued || {})[sid] || Tw.save.missions.accepted.some(m => m.sosId === sid));
    const ago = t => { const mnt = Math.max(1, Math.round((Date.now() - t) / 60000)); return mnt < 60 ? L(`${mnt}분 전`, `${mnt}m ago`) : mnt < 1440 ? L(`${Math.round(mnt / 60)}시간 전`, `${Math.round(mnt / 60)}h ago`) : L(`${Math.round(mnt / 1440)}일 전`, `${Math.round(mnt / 1440)}d ago`); };
    const rows = list.map(s => {
      const dg = dungeonById(s.dungeon), ok = Tw.unlocked(dg), got = taken(s.sid);
      const secret = dg.hidden && !ok;   // 아직 못 찾은 숨은 던전은 이름과 여는 법을 가린다
      return `<div class="row">${portraitImg(s.sp, 'portrait sm', 'Pain', s.shiny)}<div class="grow"><b>${secret ? L('✨ 숨은 던전', '✨ Hidden dungeon') : esc(dg.n)} ${s.floor}F</b> · ${L(`${esc(s.name)} 님의 ${esc(spName(s.sp))}`, `${esc(s.name)}'s ${esc(spName(s.sp))}`)} Lv${s.lv}
        <div class="dim">${ago(s.created)}${ok ? '' : secret ? L(' · 🔒 아직 찾지 못한 던전', " · 🔒 a dungeon you haven't found") : L(` · 🔒 ${esc(Tw.lockedBy(dg).n)} 클리어 필요`, ` · 🔒 clear ${esc(Tw.lockedBy(dg).n)} first`)}</div></div>
        <button class="btn sm" data-sos="${esc(s.id)}" ${!ok || got ? 'disabled' : ''}>${got ? L('받음', 'Taken') : L('구조하러 간다', 'Go rescue')}</button></div>`;
    });
    UI.open({
              title: L('📋 구조 게시판', '📋 Rescue board'), wide: true,
        html: `<p class="dim">${L(`최근 30분 안의 구조 요청 중 가장 오래 기다린 ${list.length || ''}건 (30분이 지나면 구린내 탐험대가 구조해요). 누가 구조하러 가면 30분 동안 다른 사람에게는 보이지 않아요 (구조하러 던전에 들어가 있는 동안은 연장).
          구조 임무는 한 번에 ${ONLINE_RESCUE_MAX}개까지 받을 수 있어요.`, `The ${list.length || ''} longest-waiting rescue requests from the last 30 minutes (after 30 minutes, Team Stench rescues them). Once someone goes to rescue, it is hidden from others for 30 minutes (extended while they are in the dungeon).
          You can take up to ${ONLINE_RESCUE_MAX} rescue missions at once.`)}</p>${rows.join('') || `<p>${L('지금은 구조를 기다리는 탐험대가 없어요.', 'No teams are waiting for rescue right now.')}</p>`}`,
        choices: [{ label: L('🔄 새로고침', '🔄 Refresh'), fn: () => sosBoard(true) }, { label: L('닫기', 'Close'), fn: () => {} }],
      onOpen: (box, m) => box.querySelectorAll('[data-sos]').forEach(b => { b.onclick = () => {
        const s = list.find(x => x.id === b.dataset.sos); if (!s) return;
        UI.close(m);
        Tw.acceptSOS({ id: s.sid, dg: DUNGEONS.findIndex(d => d.id === s.dungeon), fl: s.floor, sp: s.sp, lv: s.lv, sh: s.shiny ? 1 : 0 }, s.name, s.id);
      }; }),
    });
  }

  Object.assign(Tw, { watchMySOS, claimRescueOne, codeRescueBonus, rescueScale, rescueMoney, checkOnline, flushThanks, ONLINE_RESCUE_MAX, starterRank, sosBoard });
})(EX.town);
