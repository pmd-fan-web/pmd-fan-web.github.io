// 던전 화면: 동료 창 (작전·정보·지닌 물건·기술)
'use strict';

(Dn => {
  const tactics = f => Object.fromEntries(Object.entries(EX.data.tactics).map(([k, t]) => [k, f(t)])), TACTIC_NAMES = tactics(t => L(t.n, t.en)), TACTIC_DESC = tactics(t => L(t.d, t.de));
  // 동료 창: 동료의 HP·상태·지닌 물건·기술 PP·능력 변화, 작전
  function partyMenu() {
    if (!Dn.run || !(Dn.run.party || []).length) { Dn.log(L('함께 온 동료가 없다.', 'You have no teammates with you.'), Dn.now()); return; }
    // 동료 창: 작전과 동료 관리 (능력치·기술·능력 변화는 탐험대 상태 창에서). 여기서는 한 줄 요약만
    const row = a => {
      const pc = a.fainted ? 0 : a.hp / a.maxhp * 100;
      return `<div class="row pm-row${a.fainted ? ' out' : ''}">${portraitImg(looksOf(a), 'portrait xs', a.fainted ? 'Pain' : 'Normal', a.shiny)}
        <span class="grow"><b>${esc(Dn.nm(a))}</b> Lv${a.lv} <span class="tag">${TACTIC_NAMES[Dn.tacticOf(a)]}</span>${Dn.isSupport(a) ? ` <span class="dim">${L('지원', 'Support')}</span>` : ''} ${a.fainted ? `<span class="warn">${L('쓰러짐', 'Fainted')}</span>` : `HP ${a.hp}/${a.maxhp} <span class="bar small"><i style="width:${pc}%;background:${pc > 50 ? '#4de36b' : pc > 20 ? '#f5d142' : '#f55'}"></i></span>${a.status ? ` <span class="warn">${STATUS_NAMES[a.status]}</span>` : ''}${Dn.D.mons.includes(a) ? ` <span class="dim">· ${L(`${Dn.cheb(a, Dn.P())}칸 떨어짐`, `${Dn.cheb(a, Dn.P())} tiles away`)}</span>` : ''}`}</span></div>`;
    };
    UI.open({ title: L('동료 · 작전', 'Team · Tactics'), wide: true,
      html: `<div class="row"><span class="grow">${L('모두의 작전', 'Team tactic')}: <b>${TACTIC_NAMES[Dn.tactic()]}</b> <span class="dim">${TACTIC_DESC[Dn.tactic()]}</span></span></div>
        ${Dn.run.party.map(row).join('')}`,
      choices: [{ label: L('탐험대 상태 보기 (능력치·기술)', 'Team status (stats and moves)'), fn: () => setTimeout(Dn.showStatus, 0) },
        ...Object.entries(TACTIC_NAMES).map(([k, n]) => ({ label: `${k === Dn.tactic() && !Object.keys(Dn.run.tactics || {}).length ? '✔ ' : ''}${L('모두', 'Everyone')}: ${n}`, sub: TACTIC_DESC[k], fn: () => { Dn.run.tactic = k; Dn.run.tactics = {}; saveTactics(); Dn.log(`${L('모두의 작전', 'Team tactic')}: ${n}`, Dn.now()); partyMenu(); } })),
        ...Dn.liveAllies().map(a => ({ label: L(`${esc(Dn.nm(a))}의 작전: ${TACTIC_NAMES[Dn.tacticOf(a)]} <span class="dim">(눌러서 바꾸기)</span>`, `${esc(Dn.nm(a))}'s tactic: ${TACTIC_NAMES[Dn.tacticOf(a)]} <span class="dim">(tap to change)</span>`), fn: () => allyTacticMenu(a) })),
        ...Dn.run.party.filter(Dn.monOf).map(a => ({ label: L(`${Dn.isSupport(a) ? '지원 위주' : '공격 위주'} · ${esc(Dn.nm(a))} <span class="dim">(눌러서 ${Dn.isSupport(a) ? '공격 위주로' : '지원 위주로'})</span>`, `${Dn.isSupport(a) ? 'Support focus' : 'Attack focus'} · ${esc(Dn.nm(a))} <span class="dim">(tap for ${Dn.isSupport(a) ? 'attack' : 'support'} focus)</span>`),
          sub: Dn.hasSupportMove(a) ? L('지원 위주: 벽은 끊기기 전에 다시 깔고, 능력 올리기는 +6까지, 회복은 HP 60%부터, 유리한 날씨는 바로. 할 일이 없으면 공격', 'Support focus: renews screens before they end, boosts stats up to +6, heals from 60% HP, sets favorable weather right away. Attacks when there is nothing else to do') : L('⚠ 회복·벽·능력 올리기·날씨 기술이 없어서 지원 위주로 바꿔도 달라지지 않아요', '⚠ No healing, screen, stat-boost or weather moves, so support focus changes nothing'),
          fn: () => { const ch = Dn.monOf(a); if (ch.support) delete ch.support; else ch.support = true; Game.persist(); Dn.log(L(`${jo(Dn.nm(a), '은')} ${ch.support ? '지원 위주로' : '공격 위주로'} 싸운다.`, `${Dn.nm(a)} will focus on ${ch.support ? 'support' : 'attacking'}.`), Dn.now()); partyMenu(); } })),
        ...(Dn.liveAllies().length && Dn.run.bag.some(b => Dn.ALLY_USES.includes(ITEMS[b.id].use)) ? [{ label: L('동료에게 아이템 쓰기', 'Use an item on a teammate'), fn: allyBag }] : []),
        ...(Dn.downAllies().length && Dn.run.bag.some(b => b.id === 'reviver') ? [{ label: L(`쓰러진 동료 되살리기 (부활씨 ${Dn.run.bag.filter(b => b.id === 'reviver').length}개)`, `Revive a fainted teammate (${Dn.run.bag.filter(b => b.id === 'reviver').length} Reviver Seeds)`), fn: () => Dn.pickReviveFor(Dn.run.bag.findIndex(b => b.id === 'reviver'), partyMenu) }] : []),
        ...(Dn.liveAllies().length ? [{ label: L('동료 지닌 물건 바꾸기', "Change a teammate's held item"), fn: () => pickAlly(L('누구의 지닌 물건을 바꿀까?', "Whose held item?"), allyHeld) },
          { label: L('동료 기술 바꾸기', "Change a teammate's moves"), fn: () => pickAlly(L('누구의 기술을 바꿀까?', 'Whose moves?'), allyMoves) }] : []),
        { label: L('닫기', 'Close'), fn: () => {} }] });
  }
  // 바꾼 작전을 이어하기 기록에 바로 남긴다 (새로고침해도 그대로)
  function saveTactics() { const sr = Game.save.run; if (sr && sr.dungeon === Dn.run.dungeon) { sr.tactic = Dn.run.tactic || null; sr.tactics = Dn.run.tactics || null; Game.persist(); } }
  // 동료 한 마리의 작전 (v1.02)
  function allyTacticMenu(a) {
    const key = a.mon, cur = (Dn.run.tactics || {})[key];
    UI.open({ title: L(`${esc(Dn.nm(a))}의 작전`, `${esc(Dn.nm(a))}'s tactic`), wide: true,
      choices: [{ label: `${!cur ? '✔ ' : ''}${L('모두의 작전을 따른다', 'Follow the team tactic')} (${TACTIC_NAMES[Dn.tactic()]})`, fn: () => { if (Dn.run.tactics) delete Dn.run.tactics[key]; saveTactics(); Dn.log(L(`${jo(Dn.nm(a), '은')} 모두의 작전을 따른다.`, `${Dn.nm(a)} follows the team tactic.`), Dn.now()); partyMenu(); } },
        ...Object.entries(TACTIC_NAMES).map(([k, n]) => ({ label: `${cur === k ? '✔ ' : ''}${n}`, sub: TACTIC_DESC[k], fn: () => { (Dn.run.tactics = Dn.run.tactics || {})[key] = k; saveTactics(); Dn.log(L(`${Dn.nm(a)}의 작전: ${n}`, `${Dn.nm(a)}'s tactic: ${n}`), Dn.now()); partyMenu(); } })),
        { label: L('돌아간다', 'Back'), fn: partyMenu }], cancel: partyMenu });
  }
  function pickAlly(title, then) {
    const list = Dn.liveAllies();
    if (list.length === 1) return then(list[0]);
    UI.open({ title, choices: [...list.map(a => ({ label: `${esc(Dn.nm(a))} Lv${a.lv}`, fn: () => then(a) })), { label: L('돌아간다', 'Back'), fn: partyMenu }] });
  }
  // 동료 지닌 물건: 가방의 지닌 물건과 바꾸거나 빼서 가방에 넣는다 (행동을 쓰지 않는다)
  function allyHeld(a) {
    const ab = a.baseAbility ?? a.ability;
    const list = Dn.run.bag.map((b, i) => ({ b, i })).filter(({ b }) => ITEMS[b.id].held || EX.systems.holding.tool(b.id));
    const swap = i => {
      const id = Dn.run.bag[i].id; Dn.giveHeld(a, i);
      Dn.log(L(`${jo(Dn.nm(a), '은')} ${jo(ITEMS[id].n, '을')} 지녔다.`, `${Dn.nm(a)} is now holding ${ITEMS[id].n}.`), Dn.now()); Dn.formCheck(a); allyHeld(a);
    };
    const own = id => !!(ITEMS[id].hold && ITEMS[id].hold.only && ITEMS[id].hold.only.includes(a.sp));
    list.sort((x, y) => own(y.b.id) - own(x.b.id) || !!ITEMS[y.b.id].held - !!ITEMS[x.b.id].held);   // 이 동료의 전용 도구를 맨 위에, 스스로 쓰는 도구는 아래에
    UI.open({ title: `${L(`${esc(Dn.nm(a))}의 지닌 물건`, `${esc(Dn.nm(a))}'s held item`)}: ${a.held ? ITEMS[a.held].icon + ' ' + esc(ITEMS[a.held].n) + EX.systems.holding.tag(a) : L('없음', 'None')}`, wide: true,
      html: list.length > 5 ? `<input class="held-q" placeholder="${L('도구 이름·효과로 찾기', 'Search by name or effect')}" autocomplete="off" style="width:100%;margin-bottom:6px">` : '',
      onOpen: (box, m) => { const q = box.querySelector('.held-q'); if (q) q.oninput = () => { const v = q.value.trim().toLowerCase(); m.items.forEach(b => { b.hidden = !!v && !b.textContent.toLowerCase().includes(v) && !/돌아간다|빼서|^Back$|Take off/.test(b.textContent.trim()); }); }; },
      choices: [...list.map(({ b, i }) => ({ label: `${ITEMS[b.id].icon} ${esc(ITEMS[b.id].n)}${sigTag(b.id)}${b.n > 1 ? ' ×' + b.n : ''}`, sub: esc(heldBlockReason(ab, b.id) || ITEMS[b.id].d), disabled: !!heldBlockReason(ab, b.id), fn: () => swap(i) })),
        ...(a.held ? [{ label: L('지닌 물건을 빼서 가방에 넣는다', 'Take off the held item and put it in the bag'), disabled: Dn.run.bag.length >= bagMax(), sub: Dn.run.bag.length >= bagMax() ? L('가방이 가득 찼다', 'The bag is full') : '', fn: () => { const id = Dn.stowHeld(a); Dn.log(L(`${Dn.nm(a)}의 ${jo(ITEMS[id].n, '을')} 가방에 넣었다.`, `Put ${Dn.nm(a)}'s ${ITEMS[id].n} in the bag.`), Dn.now()); Dn.formCheck(a); allyHeld(a); } }] : []),
        { label: L('돌아간다', 'Back'), fn: partyMenu }] });
  }
  // 동료 기술: 지금 레벨까지 배우는 기술(진화 전 포함)·기술머신으로 배운 기술 중에서 한 칸씩 바꾼다
  // 뺐던 기술을 다시 넣으면 남아 있던 PP 그대로 (기술을 바꿔 PP를 채울 수 없게)
  function allyMoves(a) {
    if (a.tf) { UI.alert(L('기술 바꾸기', 'Change moves'), L(`<p>${esc(jo(Dn.nm(a), '은'))} 변신 중이라 기술을 바꿀 수 없어요. 다음 층에서 원래대로 돌아와요.</p>`, `<p>${esc(Dn.nm(a))} is transformed and can't change moves. It returns to normal on the next floor.</p>`)); return; }
    const tms = Dn.monOf(a)?.tms || [];
    const pool = [...new Set([...learnableUpTo(a.sp, a.lv), ...(a.selForm && DATA.species[a.selForm] ? learnableUpTo(a.selForm, a.lv) : []), ...preEvos(a.sp).flatMap(x => learnableUpTo(x, a.lv)), ...tms])].filter(m => DATA.moves[m] && !a.moves.some(x => x.id === m));
    const slotRow = (m, k) => ({ label: m ? `${k + 1}. ${esc(DATA.moves[m.id].n)} <span class="dim">PP ${m.pp}/${m.max}</span>` : `${k + 1}. ${L('(빈 칸)', '(empty)')}`, fn: () => pickNew(k) });
    const pickNew = k => UI.open({ title: L(`${esc(Dn.nm(a))} — ${k + 1}번째 칸에 넣을 기술`, `${esc(Dn.nm(a))} — move for slot ${k + 1}`), wide: true,
      choices: [...pool.map(mid => ({ label: moveLine(mid), fn: () => {
        a.ppKept = a.ppKept || {};
        const old = a.moves[k]; if (old) a.ppKept[old.id] = old.pp;
        const nm2 = newMove(a, mid); if (a.ppKept[mid] != null) nm2.pp = Math.min(a.ppKept[mid], nm2.max);
        a.moves[k] = nm2; Dn.log(L(`${jo(Dn.nm(a), '은')} ${jo(DATA.moves[mid].n, '을')} 쓰도록 했다.`, `${Dn.nm(a)} will use ${DATA.moves[mid].n}.`), Dn.now()); allyMoves(a);
      } })), { label: L('돌아간다', 'Back'), fn: () => allyMoves(a) }] });
    UI.open({ title: L(`${esc(Dn.nm(a))} 기술 바꾸기`, `Change ${esc(Dn.nm(a))}'s moves`), html: L('<p class="dim">바꿀 칸을 고르세요. 뺐다가 다시 넣은 기술은 남아 있던 PP 그대로예요.</p>', '<p class="dim">Pick a slot. A move taken out and put back keeps its remaining PP.</p>'),
      choices: [...[0, 1, 2, 3].filter(k => k < Math.max(a.moves.length + 1, 1) && k < 4).map(k => slotRow(a.moves[k], k)), { label: L('돌아간다', 'Back'), fn: partyMenu }] });
  }
  // 동료 창에서: 동료에게 쓸 수 있는 가방 아이템 고르기
  function allyBag() {
    const list = Dn.run.bag.map((b, i) => ({ b, i })).filter(({ b }) => Dn.ALLY_USES.includes(ITEMS[b.id].use));
    UI.open({ title: L('동료에게 쓸 아이템', 'Item for a teammate'), choices: [...list.map(({ b, i }) => ({ label: `${ITEMS[b.id].icon} ${esc(ITEMS[b.id].n)}${b.n > 1 ? ' ×' + b.n : ''} <span class="dim">${esc(ITEMS[b.id].d)}</span>`, fn: () => Dn.pickAllyFor(i, allyBag) })), { label: L('돌아간다', 'Back'), fn: partyMenu }] });
  }
  function updateTacticBtn() {
    // 동료 버튼은 늘 보인다 (예전에는 동료와 함께일 때만 보여서 버튼이 사라진 것처럼 보였다). 혼자면 누르면 '함께 온 동료가 없다'
    const b = document.querySelector('#actions [data-k=tactic]'); if (b) b.hidden = false;
  }

  Dn.hear('party', updateTacticBtn);
  Object.assign(Dn, { partyMenu });
})(EX.dungeon);
