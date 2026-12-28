// 거점 화면: 지닌 물건 고르기, 리더·파트너 바꾸기, 퇴화와 진화의 창
'use strict';

(Tw => {
  function chooseHeld(who = Tw.save.current) {
    const ch = Tw.mon(who), sp = ch.sp, H = EX.systems.holding;
    const opts = [], fits = id => ITEMS[id] && (ITEMS[id].held || (who !== Tw.save.current && H.tool(id)));   // 스스로 쓰는 도구는 리더가 아닌 동료만
    Tw.save.bag.forEach((b, i) => { if (fits(b.id)) opts.push({ id: b.id, from: 'bag', i }); });
    Object.keys(Tw.save.storage).forEach(id => { if (fits(id) && Tw.save.storage[id] > 0) opts.push({ id, from: 'storage' }); });
    // 다른 포켓몬이 지닌 것도 가져올 수 있다 (리더를 바꾸면 지닌 물건은 원래 포켓몬에게 남아 있어서 사라진 것처럼 보였다)
    Tw.Roster.ids(Tw.save).filter(x => x !== who && Tw.mon(x).held && fits(Tw.mon(x).held))
      .sort((a, b) => (b === Tw.save.current) - (a === Tw.save.current) || Tw.partyList().includes(b) - Tw.partyList().includes(a))
      .forEach(x => opts.push({ id: Tw.mon(x).held, from: 'mon', who: x }));
    if (!opts.length) { UI.alert(L('지닌 물건', 'Held item'), L('<p>가방이나 창고에 지닐 수 있는 물건이 없습니다.</p><p class="dim">상점에서 매일 지닌 물건 몇 개를 팔고, 던전에서도 가끔 주울 수 있어요.</p>', '<p>No holdable items in the bag or storage.</p><p class="dim">The shop sells a few held items daily, and they are sometimes found in dungeons.</p>')); return; }
    // 이 포켓몬의 전용 도구·메가스톤·모습 바꾸는 도구를 맨 위에 (v0.102 보강), 검색 칸
    const own = id => !!(ITEMS[id].hold && ITEMS[id].hold.only && ITEMS[id].hold.only.includes(sp));
    opts.sort((a, b) => own(b.id) - own(a.id) || !!ITEMS[b.id].held - !!ITEMS[a.id].held);
    UI.open({
      title: L(`${esc(Tw.monName(who))}에게 지니게 할 물건`, `Item for ${esc(Tw.monName(who))} to hold`), wide: true,
      html: `<input class="held-q" placeholder="${L('도구 이름·효과로 찾기', 'Search by name or effect')}" autocomplete="off" style="width:100%;margin-bottom:6px">`,
      onOpen: (box, m) => { const q = box.querySelector('.held-q'); q.oninput = () => { const v = q.value.trim().toLowerCase(); m.items.forEach(b => { b.hidden = !!v && !b.textContent.toLowerCase().includes(v); }); }; },
      choices: opts.map(o => ({ label: `${own(o.id) ? '⭐ ' : ''}${ITEMS[o.id].icon} ${esc(ITEMS[o.id].n)}${sigTag(o.id)} <span class="dim">(${o.from === 'bag' ? L('가방', 'bag') : o.from === 'mon' ? L(`${o.who === Tw.save.current ? '리더 ' : ''}${esc(jo(Tw.monName(o.who), '이'))} 지닌 것 — 가져온다`, `held by ${o.who === Tw.save.current ? 'leader ' : ''}${esc(Tw.monName(o.who))} — take it`) : L('창고', 'storage')})</span>`, sub: esc(heldBlockReason(Tw.entryAbility(sp, ch), o.id) || ITEMS[o.id].d), disabled: !!heldBlockReason(Tw.entryAbility(sp, ch), o.id), fn: () => {
        Tw.holdFrom(ch, o); Tw.renderTown(); UI.toast(L(`${jo(ITEMS[o.id].n, '을')} 지니게 했습니다.`, `Now holding ${ITEMS[o.id].n}.`));
      } })),
    });
  }
  function switchChar(id) {
    if (!Tw.setLeader(id)) return;
    Tw.renderTown();
    UI.toast(L(`리더: ${Tw.monName(id)}`, `Leader: ${Tw.monName(id)}`));
  }
  function switchPartner(id) {
    if (!Tw.setPartner(id)) return;
    Tw.renderTown();
    UI.toast(L(`파트너: ${Tw.monName(id)}`, `Partner: ${Tw.monName(id)}`));
  }
  function devolveSection(ch) {
    const root = Tw.devolveRoot(ch.sp), why = Tw.devolveBlock(ch);
    return `<h3>${L('퇴화 · 초기화', 'Devolve · Reset')}</h3><div class="row">${portraitImg(root, 'portrait sm', 'Normal', ch.shiny)}<div class="grow">${L(`<b>${esc(spName(root))}</b> Lv${RESET_LEVEL}로 되돌리기`, `Return to <b>${esc(spName(root))}</b> Lv${RESET_LEVEL}`)}
        <div class="dim">${why ? esc(why) : L('기술은 Lv' + RESET_LEVEL + ' 기술로 바뀌고, 숙련도·특성·이로치·지닌 물건·기술머신·영양제·구미 기록은 남습니다.', 'Moves become its Lv' + RESET_LEVEL + ' moves; mastery, Ability, shiny, held item, TMs, vitamins and Gummis stay.')}</div></div>
        <button class="btn sm ghost danger" data-act="devolve" ${why ? 'disabled' : ''}>${L('퇴화', 'Devolve')}</button></div>`;
  }
  async function devolve() {
    const id = Tw.tmWho(), ch = Tw.mon(id), sp = ch.sp, root = Tw.devolveRoot(sp);
    if (Tw.devolveBlock(ch)) return;
    const ok = await UI.confirm(L('퇴화 · 초기화', 'Devolve · Reset'), `<div class="center">${portraitImg(sp, 'portrait big', 'Normal', ch.shiny)} → ${portraitImg(root, 'portrait big', 'Normal', ch.shiny)}</div>` + L(`
      <p>${esc(spName(sp))} Lv${ch.lv}을(를) <b>${esc(spName(root))} Lv${RESET_LEVEL}</b>로 되돌립니다.</p>
      <ul><li>레벨과 경험치가 처음으로 돌아가고, 기술은 Lv${RESET_LEVEL}에 배우는 기술로 바뀝니다. (기술머신·교배기술로 배운 기술은 기술 설정에서 다시 넣을 수 있어요)</li>
        <li>숙련도·특성·이로치·지닌 물건·클리어 기록은 남습니다.</li>
        <li>영양제·구미로 올린 능력치도 남습니다. 동료 화면에서 효과를 끄고 켤 수 있어요.</li></ul>
      <p class="warn">레벨은 되돌릴 수 없습니다.</p>`, `
      <p>Return ${esc(spName(sp))} Lv${ch.lv} to <b>${esc(spName(root))} Lv${RESET_LEVEL}</b>.</p>
      <ul><li>Level and EXP reset, and moves become those learned by Lv${RESET_LEVEL}. (Moves learned by TM or Egg Move TM can be set again in move settings)</li>
        <li>Mastery, Ability, shiny, held item and clear records stay.</li>
        <li>Stats raised with vitamins and Gummis stay too. Toggle their effect on the Team screen.</li></ul>
      <p class="warn">Levels can't be restored.</p>`), L('퇴화한다', 'Devolve'), L('그만둔다', 'Cancel'));
    if (!ok) return;
    Tw.devolveNow(id);
    Tw.renderTown();
    UI.toast(L(`${spName(root)} Lv${RESET_LEVEL}로 되돌렸습니다.`, `Returned to ${spName(root)} Lv${RESET_LEVEL}.`));
  }
  // id: 진화할 포켓몬 (없으면 리더). 동료도 마을의 동료 카드에서 진화할 수 있다 (v0.90)
  async function evolve(to, id = Tw.save.current) {
    const ch = Tw.mon(id), e = ch && Tw.evoOptions(id).find(o => o.to === to);
    if (!e || !e.ok) return;
    const sp = ch.sp;
    let msg = L(`<p>${esc(jo(spName(sp), '이'))} ${esc(jo(spName(to), '으로'))} 진화합니다.</p>`, `<p>${esc(spName(sp))} will evolve into ${esc(spName(to))}.</p>`);
    if (borrowNote(to)) msg += `<p class="dim">${esc(borrowNote(to))}</p>`;
    if (!(await UI.confirm(L('진화', 'Evolution'), msg, L('진화한다', 'Evolve'), L('그만둔다', 'Cancel')))) return;
    const { added, wait } = Tw.evolveNow(id, to, e);
    Tw.renderTown();
    // 진화로 새로 배울 수 있게 된 기술: 넣었으면 알리고, 기술 칸이 꽉 차서 못 넣었으면 기술 설정에서 넣으라고 알린다
    const mvList = ids => { const t = ids.map(m => DATA.moves[m].n).join(', '); return `<b>${esc(t)}</b>${L(jo(t, '을').slice(t.length), '')}`; };   // '물거품아리아를'
    UI.alert(L('축하합니다!', 'Congratulations!'), `<div class="center">${portraitImg(to, 'portrait big', 'Joyous', ch.shiny)}</div><p>${L(`${esc(jo(spName(sp), '은'))} ${esc(jo(spName(to), '으로'))} 진화했다!`, `${esc(spName(sp))} evolved into ${esc(spName(to))}!`)}</p>
      ${added.length ? `<p>${L(`새 기술 ${mvList(added)} 배웠다!`, `Learned the new move ${mvList(added)}!`)}</p>` : ''}
      ${wait.length ? `<p>${L(`진화해서 ${mvList(wait)} 배울 수 있게 됐어요. 기술 칸이 꽉 차 있어서, 동료 화면의 <b>기술 설정</b>에서 바꿔 넣을 수 있어요.`, `Evolving made ${mvList(wait)} learnable. The move slots are full, so swap it in from <b>move settings</b> on the Team screen.`)}</p>` : ''}`);
  }

  Object.assign(Tw, { chooseHeld, switchChar, switchPartner, devolveSection, devolve, evolve });
})(EX.town);
