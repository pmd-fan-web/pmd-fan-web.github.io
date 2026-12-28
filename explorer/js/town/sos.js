// 거점: 구조 요청(SOS·A-OK·감사 코드)
'use strict';

(Tw => {
  function sosCode(s) { return Codes.encode('sos', { id: s.id, dg: DUNGEONS.findIndex(d => d.id === s.dungeon), fl: s.floor, sp: s.sp, lv: s.lv, sh: s.shiny ? 1 : 0 }); }

  async function createSOS(r, board) {
    const p = r.p;
    const s = {
      id: Codes.newId(), dungeon: r.dungeon, floor: r.floor, mon: p.mon, sp: p.sp, lv: p.lv, shiny: !!p.shiny, day: Tw.save.day, created: Date.now(),
      snap: { bag: r.bag, money: r.money, done: r.done, held: p.held || null, ...(p.heldN ? { heldN: p.heldN } : {}), stats: r.stats || null },
      ...(board ? {} : { friend: true }),   // 친구에게만 (v1.08): 게시판에 올리지 않은 요청
    };
    Tw.save.sos = s;
    Tw.save.mySOS = [...(Tw.save.mySOS || []), s.id].slice(-50);   // 내가 보낸 구조 요청 (포기한 뒤에도 내 코드로 구조하러 가지 못하게)
    Tw.saveParty(r);
    s.snap.joined = EX.systems.recruit.stash(Tw.save);   // 그 탐험에서 합류한 새 동료도 함께 기다린다
    // 레벨은 그대로 남고, 가방과 지닌 물건은 쓰러진 곳에 남아 구조를 기다린다
    Tw.Roster.keep(Tw.save, { ...p, held: null }, true);
    Tw.save.bag = [];   // 가방은 쓰러진 곳에서 구조를 기다린다 (s.snap.bag)
    Tw.save.best[r.dungeon] = Math.max(Tw.save.best[r.dungeon] || 0, r.floor);
    Tw.save.run = null; Tw.save.day++; Tw.refreshDay(); Tw.persist();
    Tw.goTo('board'); Tw.renderTown();
    const posted = board && Online.loggedIn() ? await postMySOS(s) : false;
    // 게시판에 올라갔으면 코드를 보여 주지 않는다 (코드를 커뮤니티에 따로 올리는 일이 많았다. 게시판에서 사라지면 다시 코드가 나온다)
    if (posted) { Tw.sosPostedNote(s); return; }
    Tw.codeBox(L('🆘 SOS 코드', '🆘 SOS code'), L(`<p>${esc(dungeonById(s.dungeon).n)} ${s.floor}F에서 쓰러진 <b>${esc(spName(s.sp))}</b> Lv${s.lv}의 구조 요청입니다.</p>
      <p>친구가 이 코드로 구조해 주면 <b>A-OK 코드</b>를 받게 됩니다. 그 코드를 게시판에 입력하면 쓰러진 층부터 이어서 탐험할 수 있어요.</p>`, `<p>Rescue request for <b>${esc(spName(s.sp))}</b> Lv${s.lv}, fainted on ${esc(dungeonById(s.dungeon).n)} ${s.floor}F.</p>
      <p>When a friend rescues you with this code, you get an <b>A-OK code</b>. Enter it on the Board to continue from the floor where you fainted.</p>`), sosCode(s));
  }
  // 내 구조 요청을 게시판에 올린다: 쓰러졌을 때, 또는 친구에게만 부탁한 요청을 게시판에서 나중에 올릴 때 (v1.08)
  async function postMySOS(s) {
    let posted = false;
    // 서버가 대답하지 않으면 (연결이 끊기면 쓰기가 실패하지 않고 계속 기다린다) SOS_POST_WAIT 뒤 코드를 먼저 보여 준다 (v0.95)
    //  늦게라도 올라가면 그때 게시판 요청으로 이어 둔다 (코드와 게시판 둘 다 쓸 수 있다)
    const post = Online.postSOS(s);
    try {
      const id = await Promise.race([post, new Promise(res => setTimeout(() => res(null), SOS_POST_WAIT))]);
      if (id) { s.docId = id; s.online = true; posted = true; Tw.persist(); Tw.renderTown(); }
      else {
        UI.toast(L('구조 게시판 서버가 대답하지 않아요. 코드로 친구에게 부탁해 주세요.', "The rescue board server isn't responding. Ask a friend with the code."));
        post.then(late => { if (late && Tw.save.sos === s && !s.revived) { s.docId = late; s.online = true; delete s.friend; Tw.persist(); Tw.renderTown(); } }).catch(() => {});
      }
    } catch (e) { console.warn(e); UI.toast(L('구조 게시판에 올리지 못했어요. 코드로 친구에게 부탁해 주세요.', "Couldn't post to the rescue board. Ask a friend with the code.")); }
    // 쓰기는 됐어도 읽기 한도를 넘었으면 아무도 게시판을 못 본다: 읽어 보고 막혔으면 코드를 보여 준다
    if (posted) { try { await Promise.race([Online.probeSOS(s.docId), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), SOS_POST_WAIT))]); } catch (e) { posted = false; UI.toast(L('구조 게시판을 지금 읽을 수 없어요. 코드로 친구에게 부탁해 주세요.', "Can't read the rescue board right now. Ask a friend with the code.")); } }
    return posted;
  }

  // 달성 선물: 친구 구조 / 임무 완료 횟수가 정해진 수에 닿을 때마다 창고로 (두 횟수는 따로 센다)
  const GIFT_NAMES = L({ rescues: '친구 구조', missions: '임무 완료' }, { rescues: 'Friend rescues', missions: 'Missions completed' });
  // 임무 횟수는 친구 구조를 뺀 게시판 임무만 (기록의 '임무'에는 친구 구조도 들어 있다)
  const giftCount = kind => kind === 'missions' ? Math.max(0, Progress.stat('missions') - Progress.stat('rescues')) : Progress.stat(kind);
  function milestoneGift(kind, lines) {
    const n = giftCount(kind), every = MILESTONE_GIFT[kind];
    if (n <= 0 || n % every) return;
    const id = pick(milestoneGiftPool());
    Tw.storeAdd(id);
    lines.push(L(`🎁 ${GIFT_NAMES[kind]} ${n}번 달성 선물: ${ITEMS[id].icon} <b>${esc(ITEMS[id].n)}</b> (창고로)`, `🎁 Gift for ${n} ${GIFT_NAMES[kind].toLowerCase()}: ${ITEMS[id].icon} <b>${esc(ITEMS[id].n)}</b> (to storage)`));
  }

  // 친구의 SOS → 구조 임무
  async function acceptSOS(d, from, docId) {
    const dg = DUNGEONS[d.dg];
    // v0.87에 30층 → 25층으로 줄인 던전의 예전 코드도 받는다 (마지막 층으로)
    if (!dg || dg.mode !== 'normal' || d.fl < 1 || d.fl > Math.max(dg.floors, 30) || !DATA.species[d.sp]) { UI.alert(L('코드 오류', 'Code error'), L('<p>이 게임에서 쓸 수 없는 SOS 코드입니다.</p>', "<p>This SOS code can't be used in this game.</p>")); return; }
    const selfMsg = () => UI.alert(L('구조 불가', "Can't rescue"), L('<p>자기 자신의 구조 요청은 받을 수 없어요. 친구에게 보내 주세요.</p>', "<p>You can't take your own rescue request. Send it to a friend.</p>"));
    if ((Tw.save.sos && Tw.save.sos.id === d.id) || (Tw.save.mySOS || []).includes(d.id)) { selfMsg(); return; }
    // 로그인했으면 서버에서도 확인: 같은 계정이 다른 기기·세이브에서 올린 요청
    if (!docId && Online.loggedIn()) { try { if (await Online.findMySOS(d.id)) { selfMsg(); return; } } catch (e) { /* 확인 실패: 그대로 진행 */ } }
    if ((Tw.save.rescued || {})[d.id] || Tw.save.missions.accepted.some(m => m.sosId === d.id)) { UI.alert(L('구조 불가', "Can't rescue"), L('<p>이미 받았거나 구조를 마친 요청입니다.</p>', '<p>You already took or finished this request.</p>')); return; }
    // 코드로 들어왔어도 게시판에 올라간 요청이면 서버의 상태를 본다: 이미 구조됐거나 끝난 요청은 받지 않고, 기다리는 중이면 게시판 구조로 받는다
    if (!docId && Online.loggedIn()) {
      let doc = null;
      try { doc = await Online.findSOSById(d.id); } catch (e) { /* 확인 실패: 코드 구조로 그대로 진행 */ }
      if (doc) {
        if (doc.status !== 'open') { UI.alert(L('구조 불가', "Can't rescue"), L('<p>이미 다른 탐험대가 구조한 요청이에요.</p>', '<p>Another team already rescued them.</p>')); return; }
        if (doc.created && doc.created < Date.now() - SOS_EXPIRE_MS) { UI.alert(L('구조 불가', "Can't rescue"), L('<p>48시간이 지나 끝난 구조 요청이에요.</p>', '<p>This request expired after 48 hours.</p>')); return; }
        docId = doc.docId; from = Online.cleanName(doc.name);
      }
    }
    if (!Tw.unlocked(dg)) { UI.alert(L('구조 불가', "Can't rescue"), L(`<p>${esc(jo(dg.n, '은'))} 아직 열리지 않은 던전이라 구조하러 갈 수 없어요.</p><p class="dim">${esc(jo(Tw.lockedBy(dg).n, '을'))} 클리어하면 열립니다.</p>`, `<p>${esc(dg.n)} isn't unlocked yet, so you can't go there.</p><p class="dim">It opens after you clear ${esc(Tw.lockedBy(dg).n)}.</p>`)); return; }
    if (Tw.save.missions.accepted.length >= Tw.missionMax()) { UI.alert(L('구조 불가', "Can't rescue"), L(`<p>진행 중인 임무가 ${Tw.missionMax()}개입니다. 하나를 끝내거나 취소한 뒤 받아 주세요.</p>`, `<p>You have ${Tw.missionMax()} active missions. Finish or cancel one first.</p>`)); return; }
    if (docId && Tw.save.missions.accepted.filter(m => m.online).length >= Tw.ONLINE_RESCUE_MAX) { UI.alert(L('구조 불가', "Can't rescue"), L(`<p>게시판 구조 임무는 한 번에 ${Tw.ONLINE_RESCUE_MAX}개까지 받을 수 있어요. 먼저 받은 구조를 끝내 주세요.</p>`, `<p>You can take up to ${Tw.ONLINE_RESCUE_MAX} board rescues at once. Finish one first.</p>`)); return; }
    const reward = Tw.rescueMoney(dg, d.fl), rsc = Tw.rescueScale(dg, d.fl);
    const ok = await UI.confirm(L('🆘 구조 요청', '🆘 Rescue request'), `<div class="center">${portraitImg(d.sp, 'portrait big', 'Pain', !!d.sh)}</div>` + L(`
      <p class="center"><b>${esc(dg.n)} ${d.fl}F</b>에서 ${from ? `<b>${esc(from)}</b> 님` : '친구'}의 Lv${d.lv} <b>${esc(jo(spName(d.sp), '이'))}</b> 쓰러져 있습니다.</p>
      <p class="center dim">그 층까지 내려가서 말을 걸면 구조 성공. 보상 ₽${reward} + 구조 보답(아이템 ${rsc.items}개) + ${from ? '마을로 돌아오면 구조 완료가 자동으로 전해져요' : 'A-OK 코드'}</p>
      ${from ? '<p class="center dim">구조를 마치면 구조 보답(무작위 아이템과 돈)도 받아요. 30분 동안은 이 요청이 다른 사람에게 보이지 않아요. 그 던전에 들어가 있는 동안은 자동으로 연장돼요.</p>' : ''}`, `
      <p class="center">${from ? `<b>${esc(from)}</b>'s` : "Your friend's"} Lv${d.lv} <b>${esc(spName(d.sp))}</b> fainted on <b>${esc(dg.n)} ${d.fl}F</b>.</p>
      <p class="center dim">Reach that floor and talk to it to rescue. Reward ₽${reward} + rescue reward (${rsc.items} items) + ${from ? 'the rescue is reported automatically when you return to town' : 'an A-OK code'}</p>
      ${from ? '<p class="center dim">Finishing also gives a rescue reward (random items and money). For 30 minutes this request is hidden from others, extended automatically while you are in that dungeon.</p>' : ''}`), L('구조하러 간다', 'Go rescue'), L('그만둔다', 'Cancel'));
    if (!ok) return;
    if (docId) {   // 게시판 요청: 먼저 맡는다 (이미 누가 맡았으면 받을 수 없음)
      let got = false;
      try { got = await Online.takeSOS(docId); } catch (e) { UI.alert(L('구조 불가', "Can't rescue"), `<p>${esc(Online.why(e))}</p>`); return; }
      if (!got) { UI.alert(L('구조 불가', "Can't rescue"), L('<p>방금 다른 탐험대가 구조하러 갔거나, 이미 구조된 요청이에요.</p>', '<p>Another team just set out, or they were already rescued.</p>')); return; }
    }
    Tw.save.missions.accepted.push({ id: 'sos' + d.id, kind: 'sos', sosId: d.id, dungeon: dg.id, floor: Math.min(d.fl, dg.floors), client: d.sp, lv: d.lv, shiny: !!d.sh, reward, ...(from ? { online: true, from, docId, heldAt: Date.now() } : {}) });
    const ci = document.getElementById('code-input'); if (ci) ci.value = '';
    Tw.persist(); Tw.renderTown(); UI.toast(L('구조 임무를 받았습니다!', 'Took the rescue mission!'));
  }

  // 내 SOS에 대한 A-OK → 부활
  async function receiveAOK(d, from) {
    const s = Tw.save.sos;
    if (!s || s.id !== d.id) { UI.alert(L('코드 오류', 'Code error'), L('<p>지금 기다리고 있는 구조 요청에 대한 A-OK 코드가 아닙니다.</p>', "<p>This A-OK code isn't for your current rescue request.</p>")); return; }
    if (s.revived) { UI.alert(L('이미 구조됨', 'Already rescued'), L('<p>이미 구조되었어요. 게시판에서 이어서 탐험할 수 있습니다.</p>', '<p>You were already rescued. Continue from the Board.</p>')); return; }
    s.revived = { sp: d.sp, lv: d.lv, sh: !!d.sh, ...(from ? { from } : {}), ...(d.noGift ? { noGift: true } : {}) };
    const ci = document.getElementById('code-input'); if (ci) ci.value = '';
    if (s.online && !from) { s.online = false; Online.deleteSOS(s.docId || s.id).catch(() => {}); }   // 코드로 구조됨: 게시판에서 내린다
    if (!s.online) s.thx = 'code';   // 코드 구조 (v0.99): 감사 코드 없이 바로 이어서 탐험 (창을 닫아도 게시판에서 이어진다)
    Tw.persist(); Tw.renderTown();
    await UI.alert(L('구조되었다!', 'Rescued!'), `<div class="center">${portraitImg(d.sp, 'portrait big', 'Happy', !!d.sh)} ${portraitImg(s.sp, 'portrait big', 'Joyous', s.shiny)}</div>
      <p class="center">${L(`${from ? `<b>${esc(from)}</b> 님` : '친구'}의 <b>${esc(spName(d.sp))}</b> Lv${d.lv} 덕분에 ${esc(jo(spName(s.sp), '이'))} 되살아났다!`, `${esc(spName(s.sp))} was revived thanks to ${from ? `<b>${esc(from)}</b>'s` : "your friend's"} <b>${esc(spName(d.sp))}</b> Lv${d.lv}!`)}</p>`);
    // 코드로 구조됨 (v0.99): 감사 코드를 주고받지 않는다. 구조한 친구는 구조 보답을 이미 받았다
    if (!s.online) {
      UI.open({ title: L('구조되었다!', 'Rescued!'), html: L('<p class="dim">구조해 준 친구는 구조 보답을 이미 받았어요.</p>', '<p class="dim">Your friend already got their rescue reward.</p>'),
        choices: [{ label: L('쓰러진 층부터 이어서 탐험한다', 'Continue from the floor where you fainted'), fn: resumeSOS, def: true }, { label: L('나중에 (게시판에서 이어서 탐험)', 'Later (continue from the Board)'), fn: () => {} }] });
      return;
    }
    // 감사 선물 (선택). 선물을 받지 않는 탐험대면 감사 편지만
    if (s.revived.noGift) {
      UI.open({ title: L('💌 감사 편지', '💌 Thank-you letter'), html: L(`<p><b>${esc(from || '구조해 준 탐험대')}</b> 님은 감사 선물을 받지 않아요. 감사 편지만 보낼게요.</p>`, `<p><b>${esc(from || 'The team that rescued you')}</b> doesn't accept gifts. Only a thank-you letter will be sent.</p>`),
        choices: [{ label: L('감사 편지를 보낸다', 'Send a thank-you letter'), fn: () => sendThanks(s, null) }], cancel: false });
      return;
    }
    const gifts = [...Tw.save.bag.map((b, i) => ({ id: b.id, from: 'bag', i })), ...Object.keys(Tw.save.storage).filter(id => Tw.save.storage[id] > 0).map(id => ({ id, from: 'storage' }))]
      .filter(g => ITEMS[g.id] && g.id !== 'quest');
    UI.open({
      title: L('💌 감사 선물', '💌 Thank-you gift'), wide: true,
      html: s.online ? L('<p>구조해 준 탐험대에게 감사 편지와 함께 아이템 하나를 선물할 수 있어요. 상대의 창고로 들어갑니다.</p>', '<p>You can send the team that rescued you an item with your thank-you letter. It goes to their storage.</p>')
        : L('<p>구조해 준 친구에게 아이템 하나를 선물할 수 있어요. 감사 코드를 보내면 친구의 창고로 들어갑니다.</p>', '<p>You can give the friend who rescued you an item. Send the thank-you code and it goes to their storage.</p>'),
      choices: [{ label: s.online ? L('선물 없이 감사 편지만 보낸다', 'Send only a letter, no gift') : L('선물 없이 감사 코드만 보낸다', 'Send only a code, no gift'), fn: () => sendThanks(s, null) },
        ...gifts.slice(0, 40).map(g => ({ label: `${ITEMS[g.id].icon} ${esc(ITEMS[g.id].n)} <span class="dim">(${g.from === 'bag' ? L('가방', 'bag') : L('창고', 'storage')})</span>`, fn: () => {
          if (g.from === 'bag') Tw.save.bag.splice(g.i, 1); else { Tw.save.storage[g.id]--; if (Tw.save.storage[g.id] <= 0) delete Tw.save.storage[g.id]; }
          sendThanks(s, g.id);
        } }))],
      cancel: false,
    });
  }
  function receiveAOKAgain() {
    const s = Tw.save.sos; if (!s || !s.revived) return;
    if (!s.online) { s.thx = 'code'; Tw.persist(); return resumeSOS(); }   // 예전 코드 구조: 감사 코드 없이 바로
    UI.confirm(L('이어서 탐험', 'Continue'), L(`<p>구조해 준 ${s.online ? '탐험대에게 감사 편지를' : '친구에게 감사 코드를'} 보내지 않았어요. 선물 없이 감사 ${s.online ? '편지를 보내고' : '코드를 만들고'} 이어서 탐험할까요?</p>`, `<p>You haven't sent a thank-you ${s.online ? 'letter to the team' : 'code to your friend'} yet. ${s.online ? 'Send a letter' : 'Make a code'} without a gift and continue?</p>`), L('그렇게 한다', 'Do it'), L('그만둔다', 'Cancel'))
      .then(ok => { if (ok) sendThanks(s, null); });
  }
  function sendThanks(s, itemId) {
    if (s.online) {
      Tw.save.thxQueue = [...(Tw.save.thxQueue || []), { id: s.docId || s.id, item: itemId }];
      s.thx = 'online'; Tw.persist(); Tw.renderTown();
      Tw.flushThanks().catch(e => console.warn('감사 편지는 다음에 다시 보냅니다', e));
      UI.open({ title: L('💌 감사 편지', '💌 Thank-you letter'), html: `<p>${L(`${s.revived && s.revived.from ? `<b>${esc(s.revived.from)}</b> 님에게` : '구조해 준 탐험대에게'} 감사 편지를 보냈어요.`, `Sent a thank-you letter to ${s.revived && s.revived.from ? `<b>${esc(s.revived.from)}</b>` : 'the team that rescued you'}.`)}${itemId ? ` ${L('선물', 'Gift')}: ${ITEMS[itemId].icon} ${esc(ITEMS[itemId].n)}` : ''}</p>`,
      choices: [{ label: L('쓰러진 층부터 이어서 탐험한다', 'Continue from the floor where you fainted'), fn: resumeSOS }], cancel: () => Tw.renderTown() });
      return;
    }
    const code = Codes.encode('thx', { id: s.id, item: Codes.itemToNum(itemId) });
    s.thx = code; Tw.persist(); Tw.renderTown();
    Tw.codeBox(L('💌 감사 코드', '💌 Thank-you code'), `<p>${L('구조해 준 친구에게 보내 주세요.', 'Send this to the friend who rescued you.')}${itemId ? ` ${L('선물', 'Gift')}: ${ITEMS[itemId].icon} ${esc(ITEMS[itemId].n)}` : ''}</p>`, code, L('쓰러진 층부터 이어서 탐험한다', 'Continue from the floor where you fainted'), resumeSOS);
  }

  // 구조된 뒤 이어서 탐험
  function resumeSOS() {
    const s = Tw.save.sos; if (!s || !s.revived) return;
    const ch = Tw.mon(s.mon) || Tw.Roster.add(Tw.save, Tw.Roster.make(s.sp, START_LEVEL)), sp = ch.sp;
    const p = makeCreature(sp, ch.lv, { player: true, mon: ch.id, exp: ch.exp, moves: ch.moves.length ? ch.moves : undefined, ability: Tw.entryAbility(sp, ch), boost: ch.boost });
    Progress.add('rescued');
    // 지닌 물건: 쓰러진 곳에 있던 물건을 돌려받는다. 기다리는 동안 새로 지니게 한 물건이 있으면 창고로 (v0.102 보강: 예전에는 덮어써서 사라졌다)
    if (s.snap.held && ch.held) { Tw.storeKeep(ch.held, EX.systems.holding.count(ch)); UI.toast(L(`기다리는 동안 지니게 한 ${jo(ITEMS[ch.held].n, '은')} 창고에 넣었습니다.`, `The ${ITEMS[ch.held].n} held while waiting was put in storage.`)); }
    EX.systems.holding.copy(p, s.snap.held ? s.snap : ch); p.tms = (ch.tms || []).slice(); p.shiny = !!ch.shiny; p.belly = 100; p.selForm = ch.form || undefined;
    // 기다리는 동안 모은 가방은 창고로 (구조된 가방을 돌려받기 위해)
    if (Tw.save.bag.length) { Tw.save.bag.forEach(b => Tw.storeAdd(b.id, b.n)); UI.toast(L('지금 가방의 아이템은 창고에 넣었습니다.', 'Your current bag items were put in storage.')); Tw.save.bag = []; }
    Tw.save.current = ch.id;
    // 동료도 다시 함께 (구조되어 모두 기운을 되찾았다)
    const joined = EX.systems.recruit.unstash(Tw.save, s.snap.joined).map(m => m.id), old = Tw.Partner.party(Tw.save, Tw.PARTY_MAX - joined.length);
    const run = { dungeon: s.dungeon, floor: s.floor, mode: 'normal', p, bag: s.snap.bag, money: s.snap.money, done: s.snap.done || [], party: [...old, ...joined].map(Tw.makePartner), stats: s.snap.stats || null };
    Tw.save.sos = null; Tw.persist();
    UI.closeAll();
    Tw.show('dungeon-screen');
    Dungeon.enter(run);
  }

  // 구조를 포기: 그때 쓰러진 것으로 처리
  async function giveUpSOS() {
    const s = Tw.save.sos; if (!s) return;
    if (!(await UI.confirm(L('구조 포기', 'Give up rescue'), L('<p>구조를 포기하면 쓰러졌을 때의 패널티(가방 아이템 절반, 지닌 물건 50%, 주웠던 돈)를 받습니다. 남은 아이템은 창고로 갑니다.</p>', '<p>Giving up applies the faint penalty (half your bag items, 50% chance for the held item, and the money you found). Remaining items go to storage.</p>'), L('포기한다', 'Give up'), L('계속 기다린다', 'Keep waiting')))) return;
    UI.alert(L('구조를 포기했다', 'You gave up on rescue'), endSOS(s));
  }
  // 구조 요청을 끝낸다 (포기·구조 실패): 쓰러졌을 때의 패널티, 게시판에서 내림. 결과 문구를 돌려준다
  function endSOS(s) {
    const bag = s.snap.bag.slice(), lost = [];
    const loseN = Math.floor(bag.length / 2) + (bag.length % 2 && Math.random() < 0.5 ? 1 : 0);
    for (let i = 0; i < loseN; i++) lost.push(bag.splice(rand(bag.length), 1)[0]);
    bag.forEach(b => Tw.storeAdd(b.id, b.n));
    if (s.snap.held) { if (Math.random() < 0.5) lost.push({ id: s.snap.held, n: EX.systems.holding.count(s.snap) }); else Tw.storeAdd(s.snap.held, EX.systems.holding.count(s.snap)); }
    Tw.save.money = Math.max(0, Tw.save.money - (s.snap.money || 0));
    const left = EX.systems.recruit.dropStash(Tw.save, s.snap.joined).map(mon => mon.nick || spName(mon.sp));   // 함께 가던 새 동료는 영입 취소
    if (s.online) Online.deleteSOS(s.docId || s.id).catch(() => {});
    Tw.save.sos = null; Tw.persist(); Tw.renderTown();
    return `<p>${lost.length ? `${L('잃어버린 아이템', 'Lost items')}: ${lost.map(b => ITEMS[b.id].icon + esc(ITEMS[b.id].n)).join(', ')}` : L('잃어버린 아이템은 없다.', 'No items were lost.')}</p>
      ${s.snap.money ? `<p>${L(`주웠던 돈 ₽${jo(s.snap.money, '을')} 잃었다.`, `Lost the ₽${s.snap.money} you found.`)}</p>` : ''}${left.map(n => `<p>${L(`${esc(jo(n, '은'))} 떠나갔다...`, `${esc(n)} left...`)}</p>`).join('')}<p class="dim">${L('남은 아이템은 창고로 옮겼습니다.', 'Remaining items were moved to storage.')}</p>`;
  }
  // 구조 요청을 올린 시각 (예전 세이브: 게시판 문서 이름의 시각, 그것도 없으면 지금부터 센다)
  function sosCreated(s) {
    if (!s.created) { s.created = (s.docId && +String(s.docId).split('_')[0]) || Date.now(); Tw.persist(); }
    return s.created;
  }
  // 게시판 확인이 안 되는 요청 (코드로만 부탁했거나 로그인하지 않음): 구린내 탐험대를 기다린다
  //  (v0.99: 48시간 구조 실패는 없앴다. 30분 뒤 구린내 탐험대가 대신 구조한다)
  function checkSOSExpiry() {
    const s = Tw.save && Tw.save.sos;
    // 게시판 요청은 서버에서 아무도 구조하지 않은 것을 확인한 뒤(checkOnline)에. 서버가 막혔으면 기다리지 않는다
    if (s && !s.revived && (!(s.online && Online.loggedIn()) || Online.serverDown())) autoRescue(s);
  }

  function skunkScene(who, place) {
    const [SKUNK, ZUBAT] = SOS_AUTO_TEAM;
    return [
      ...(LANG === 'en' ? [[null, null, `${place || 'Deep in the dungeon'}… The fainted ${who} waited and waited for a rescue team that never came.`],
      [ZUBAT, 'Surprised', 'Boss! Somebody\'s passed out over here!'],
      [SKUNK, 'Normal', `…Well, if it isn't that ${who} from the guild. Serves you right, kekeke.`],
      [ZUBAT, 'Worried', "What do we do, boss? Just leave 'em?"],
      [SKUNK, 'Normal', '…If they\'re sprawled out here, they block our way. Zubat, carry them.'],
      [ZUBAT, 'Happy', 'Yes, boss! You\'re so big-hearted!'],
      [SKUNK, 'Angry', 'Don\'t get the wrong idea! I\'m just putting you in my debt. Pay me back double later!'],
      [null, null, `Thanks to ${SOS_AUTO_NAME}, ${who} got back on their feet!`]] : [[null, null, `${place || '던전 깊은 곳'}… 쓰러진 ${jo(who, '은')} 오지 않는 구조대를 하염없이 기다리고 있었다.`],
      [ZUBAT, 'Surprised', '형님! 여기 누가 쓰러져 있는뎁쇼!'],
      [SKUNK, 'Normal', `…뭐야, 길드의 그 ${who} 아니냐. 꼴 좋구나, 크크크.`],
      [ZUBAT, 'Worried', '어떡할까요, 형님? 그냥 두고 갈깝쇼?'],
      [SKUNK, 'Normal', '…여기서 뻗어 있으면 우리 앞길이 막히잖아. 주뱃, 업어라.'],
      [ZUBAT, 'Happy', '넵, 형님! 역시 형님은 마음이 넓으셔요!'],
      [SKUNK, 'Angry', '착각하지 마라! 빚을 하나 지워 두는 것뿐이다. 나중에 두 배로 갚아라!'],
      [null, null, `${SOS_AUTO_NAME} 덕분에 ${jo(who, '이')} 기운을 되찾았다!`]]),
    ];
  }
  // 구조 요청을 올린 뒤 SOS_AUTO_MS(30분) 동안 아무도 구조하지 않으면 구린내 탐험대가 대신 구조한다 (v0.92: 사람이 적은 시간에도 이어서 할 수 있게)
  //  다른 탐험대가 구조하러 가 있는 동안은 기다린다. 게시판 요청은 내린다. 감사 선물은 없다
  const sosAutoLeft = s => sosCreated(s) + SOS_AUTO_MS - Date.now();
  let sosAutoBusy = false;
  async function autoRescue(s) {
    if (sosAutoBusy || !s || s.revived || Tw.save.sos !== s || sosAutoLeft(s) > 0) return;
    if (s.takenAt && s.takenAt > Date.now() - SOS_HOLD_MS) return;
    if (!Tw.inTown() || UI.isOpen() || Story.busy()) return;   // 마을에서 창이 없을 때 (1분마다 다시 본다)
    sosAutoBusy = true;
    s.revived = { sp: SOS_AUTO_TEAM[0], lv: clamp(s.lv + 5, 20, MAX_LEVEL), sh: 0, from: SOS_AUTO_NAME, auto: true };
    s.thx = 'auto';   // 감사 편지 없이 바로 이어서 탐험
    if (s.online) { s.online = false; if (Online.loggedIn()) Online.deleteSOS(s.docId || s.id).catch(() => {}); }
    Tw.persist(); Tw.renderTown();
    const [SKUNK, ZUBAT] = SOS_AUTO_TEAM, dg = dungeonById(s.dungeon);
    Tw.markEvent('skunk');
    await Story.play(skunkScene(spName(s.sp), `${dg ? dg.n + ' ' : ''}${s.floor}F`), { bgm: 'teamskull' });
    sosAutoBusy = false;
    if (Tw.save.sos !== s) return;
    UI.open({
      title: L('구조되었다!', 'Rescued!'),
      html: `<div class="center">${portraitImg(SKUNK, 'portrait big', 'Happy')} ${portraitImg(ZUBAT, 'portrait big', 'Happy')} ${portraitImg(s.sp, 'portrait big', 'Joyous', s.shiny)}</div>
        <p class="center">${L(`<b>${SOS_AUTO_NAME}</b>가 ${esc(jo(spName(s.sp), '을'))} 구조해 주었다!`, `<b>${SOS_AUTO_NAME}</b> rescued ${esc(spName(s.sp))}!`)}</p>
        <p class="center dim">${L('30분 동안 구조하러 온 탐험대가 없어서 대신 와 주었어요. 가방도 그대로 돌려받습니다.', 'No team came within 30 minutes, so they came instead. You get your bag back as it was.')}</p>`,
      choices: [{ label: L('쓰러진 층부터 이어서 탐험한다', 'Continue from the floor where you fainted'), fn: resumeSOS, def: true }, { label: L('나중에 (게시판에서 이어서 탐험)', 'Later (continue from the Board)'), fn: () => {} }],
    });
  }
  // 마을에 있는 동안 1분마다: 게시판 요청은 서버 확인(checkOnline이 1분 30초 간격을 지킨다), 아니면 시간만 본다
  setInterval(() => {
    const s = Tw.save && Tw.save.sos;
    if (!s || s.revived || Tw.idle || !Tw.inTown() || sosAutoLeft(s) > 0) return;
    if (s.online && Online.loggedIn() && !Online.serverDown()) Tw.checkOnline(); else checkSOSExpiry();
  }, 60 * 1000);

  // 구조해 준 친구에게서 온 감사 코드
  function receiveTHX(d) {
    const r = (Tw.save.rescued || {})[d.id];
    if (!r) { UI.alert(L('코드 오류', 'Code error'), L('<p>내가 구조한 친구에게서 온 감사 코드가 아닙니다.</p>', "<p>This thank-you code isn't from a friend you rescued.</p>")); return; }
    if (r.thanked) { UI.alert(L('이미 받음', 'Already received'), L('<p>이미 받은 감사 코드입니다.</p>', '<p>You already received this thank-you code.</p>')); return; }
    const ci = document.getElementById('code-input'); if (ci) ci.value = '';
    return gotThanks(r, Codes.numToItem(d.item));
  }
  function gotThanks(r, item, from) {
    r.thanked = true;
    // 설정에서 '감사 선물 받지 않기'를 켰으면 창고에 넣지 않고 판매 값만큼 돈으로
    const cash = item && Tw.save.settings.noGift ? Math.max(1, Math.floor(sellOf(item))) : 0;
    if (cash) Tw.save.money += cash; else if (item) Tw.storeAdd(item);
    Tw.persist(); Tw.renderTown();
    return UI.alert(L('💌 감사 편지', '💌 Thank-you letter'), `<div class="center">${portraitImg(r.sp, 'portrait big', 'Joyous', r.shiny)}</div>
      <p class="center">${L(`구조해 준 ${esc(spName(r.sp))}의 ${from ? `탐험대 <b>${esc(from)}</b> 님` : '친구'}에게서 감사 편지가 왔다!`, `A thank-you letter came from ${from ? `team <b>${esc(from)}</b>` : 'your friend'}, whose ${esc(spName(r.sp))} you rescued!`)}</p>
      ${cash ? `<p class="center">${L(`선물로 온 ${ITEMS[item].icon} <b>${esc(jo(ITEMS[item].n, '은'))}</b> 받지 않고 ₽${cash}로 바꿨다. <span class="dim">(설정: 감사 선물 받지 않기)</span>`, `The gift ${ITEMS[item].icon} <b>${esc(ITEMS[item].n)}</b> was turned into ₽${cash} instead. <span class="dim">(Setting: don't accept gifts)</span>`)}</p>`
        : item ? `<p class="center">${L(`선물로 ${ITEMS[item].icon} <b>${esc(jo(ITEMS[item].n, '을'))}</b> 받았다! (창고로)`, `Received ${ITEMS[item].icon} <b>${esc(ITEMS[item].n)}</b> as a gift! (to storage)`)}</p>` : ''}`);
  }

  // ── 친구 구조는 구조한 그 자리에서 바로 완료 (v0.85): 보상·횟수를 확정하고, 게시판 구조는 서버에 바로 알린다 (뒤에 쓰러져도 그대로) ──
  function rescueNow(mid) {
    const r = Dungeon.run, m = Tw.save.missions.accepted.find(x => x.id === mid);
    if (!r || !m || m.kind !== 'sos') return null;
    const p = r.p, lines = [];
    let code = null;
    Tw.save.rescued = Tw.save.rescued || {};
    if (m.online) Tw.save.rescued[m.sosId] = { sp: m.client, shiny: m.shiny, thanked: false, online: true, claimed: false, docId: m.docId, dungeon: m.dungeon, floor: m.floor, me: { sp: p.sp, lv: p.lv, shiny: !!p.shiny } };
    else {
      code = Codes.encode('aok', { id: m.sosId, sp: p.sp, lv: p.lv, sh: p.shiny ? 1 : 0 });
      Tw.save.rescued[m.sosId] = { sp: m.client, shiny: m.shiny, thanked: false };
      Tw.save.aokSent = [...(Tw.save.aokSent || []), { id: m.sosId, sp: m.client, code, at: Date.now() }].slice(-10);
      Tw.codeRescueBonus(m, lines);
    }
    Progress.add('rescues'); Tw.noteFirst('rescue', { dungeon: m.dungeon, floor: m.floor }); milestoneGift('rescues', lines);
    Progress.add('missions');
    Tw.save.money += m.reward;
    if (m.item) Tw.storeAdd(m.item);
    lines.push(`${L('임무 완료 보상', 'Mission reward')}: ${Tw.rewardText(m)}${m.item ? L(' (창고로)', ' (to storage)') : ''}`);
    Tw.addRankPts(m, lines);
    Tw.save.missions.accepted = Tw.save.missions.accepted.filter(x => x.id !== mid);
    Tw.persist();
    return { m, lines, code };
  }
  function rescueDialog(res) {
    if (!res) return;
    const { m, lines, code } = res;
    // 다른 임무처럼 탐험을 계속할지 마을로 돌아갈지 고른다 (계속하기가 기본, 이 던전에 남은 임무도 보여 준다)
    const r = Dungeon.run, KIND = L({ rescue: '구조', outlaw: '수배', find: '탐색', sos: '친구 구조' }, { rescue: 'Rescue', outlaw: 'Outlaw', find: 'Search', sos: 'Friend rescue' });
    const left = r ? Tw.save.missions.accepted.filter(x => x.dungeon === r.dungeon && !r.done.includes(x.id)).sort((a, b) => a.floor - b.floor) : [];
    const leftHtml = left.length ? `<p>${L('이 던전에 남은 임무', 'Missions left in this dungeon')}: ${left.map(x => `<b>${x.floor}F</b> ${KIND[x.kind] || ''}`).join(' · ')}</p>` : `<p class="dim">${L('이 던전에 남은 임무는 없습니다.', 'No missions left in this dungeon.')}</p>`;
    const back = [{ label: L('마을로 돌아간다', 'Return to town'), fn: () => Tw.endRun('escape') }];
    const head = `<div class="center">${portraitImg(m.client, 'portrait big', 'Joyous', !!m.shiny)}</div>
      <p class="center">${L(`<b>${esc(spName(m.client))}</b> 구조 완료!`, `<b>${esc(spName(m.client))}</b> rescued!`)}</p><ul>${lines.map(l => `<li>${l}</li>`).join('')}</ul>`;
    if (code) { Tw.codeBox(L('✅ A-OK 코드', '✅ A-OK code'), head + L('<p>이 코드를 친구에게 보내면 친구가 되살아납니다.</p>', '<p>Send this code to your friend to revive them.</p>') + leftHtml, code, L('탐험을 계속한다', 'Keep exploring'), null, back); return; }
    // 게시판 구조: 창 하나에서 서버에 전하고, 결과(구조 보답)를 같은 창에 덧붙인다
    Sound.fanfare('reward', 'mission');   // 구조 완료 = 임무 완료 팡파르
    UI.open({ title: L('✅ 구조 완료', '✅ Rescue complete'), html: head + `<p class="center rescue-claim">${L('📡 구조 완료를 요청자에게 전하는 중…', '📡 Reporting the rescue to the requester…')}</p>
      ${leftHtml}<p class="dim">${L('이 뒤에 쓰러져도 구조는 그대로입니다.', 'The rescue stands even if you faint after this.')}</p>`, choices: [{ label: L('탐험을 계속한다', 'Keep exploring'), fn: () => {}, def: true }, ...back], cancel: () => {} });
    const sid = m.sosId, rec = Tw.save.rescued && Tw.save.rescued[sid];
    const show = h => { const el = document.querySelector('.rescue-claim'); if (el) el.innerHTML = h; };
    if (!rec || !Tw.bound || !Online.loggedIn()) { show(L('📡 지금은 서버에 연결되어 있지 않아요. 마을에서 다시 전할게요.', "📡 Not connected to the server now. It'll be reported again in town.")); return; }
    Tw.claimRescueOne(sid, rec).then(c => show(c.ok ? L(`요청자에게 전했어요! ${c.html}`, `Reported to the requester! ${c.html}`)
      : c.lost ? L('다른 탐험대가 먼저 구조했거나 요청이 취소됐어요.', 'Another team rescued them first, or the request was canceled.')
      : c.denied ? L(`전하지 못했어요: ${esc(c.msg)}`, `Couldn't report: ${esc(c.msg)}`) : L('📡 지금은 전하지 못했어요. 마을에서 다시 전할게요.', "📡 Couldn't report now. It'll be reported again in town.")));
  }

  Object.assign(Tw, {
    sosCode, createSOS, postMySOS, milestoneGift, acceptSOS, receiveAOK, receiveAOKAgain, resumeSOS, giveUpSOS, checkSOSExpiry, skunkScene, autoRescue,
    gotThanks, rescueNow, rescueDialog, GIFT_NAMES, giftCount, sosAutoLeft, receiveTHX,
  });
})(EX.town);
