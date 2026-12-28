// 던전 화면: 가방·발밑·빠른 사용 창
'use strict';

(Dn => {
  function openBag() {
    if (!Dn.D || Dn.busy()) return;
    Dn.stopAuto();
    const bag = Dn.run.bag, p = Dn.P();
    const heldHtml = p.held ? `<div class="row">${L('지닌 물건', 'Held item')}: ${ITEMS[p.held].icon} <b>${esc(ITEMS[p.held].n)}${sigTag(p.held)}</b> <span class="grow dim">${esc(ITEMS[p.held].d)}</span></div>` : `<div class="row dim">${L('지닌 물건 없음', 'No held item')}</div>`;
    const foot = Dn.footItem();
    const bagModal = UI.open({
      title: `${L('가방', 'Bag')} (${bag.length}/${bagMax()})`, wide: true, html: heldHtml,
      choices: [
        // 순서: 발밑 → 지닌 물건 넣기 → 가방 정리 → 가방 아이템 (아이템을 고르러 내려가다 '지닌 물건 넣기'를 잘못 누르지 않게 위로)
        // 처음 고른 칸(def)은 그대로: 발밑이 있으면 발밑, 없으면 가방 정리, 둘 다 없으면 첫 아이템
        ...(foot ? [{ def: true, label: `${L('발밑', 'Underfoot')}: ${ITEMS[foot.id].icon} ${esc(ITEMS[foot.id].n)}${foot.n > 1 ? ' ×' + foot.n : ''}`, sub: L('사용 · 줍기 · 교환 · 던지기', 'Use · Pick up · Swap · Throw'), fn: footMenu }] : []),
        ...(p.held ? [{ label: L(`지닌 물건을 가방에 넣는다 (${esc(ITEMS[p.held].n)})`, `Put the held item in the bag (${esc(ITEMS[p.held].n)})`), disabled: bag.length >= bagMax(), fn: () => {
        const id = Dn.stowHeld(p); Dn.log(L(`${jo(ITEMS[id].n, '을')} 가방에 넣었다.`, `Put ${ITEMS[id].n} in the bag.`), Dn.now()); Dn.formCheck(p); openBag();
      } }] : []),
        ...(bag.length > 1 ? [{ def: !foot, label: L('가방 정리 (종류별로 정렬)', 'Sort the bag (by kind)'), fn: () => {
          // 정리하면 가방 창을 새로 연다. 가방 키로 연 창이었다면 그 키가 새 창도 닫도록 넘겨 준다
          sortBag();
          const next = openBag();
          if (next && Dn.winKey?.a === 'bag' && Dn.winKey.m === bagModal) Dn.winKey.m = next;
        } }] : []),
        ...(bag.length > 1 ? [{ label: L('여러 개 내려놓기', 'Put down several'), fn: dropManyMenu }] : []),
        ...bag.map((b, i) => ({
        def: !foot && bag.length <= 1 && i === 0,
        label: `${ITEMS[b.id].icon} ${esc(ITEMS[b.id].n)}${sigTag(b.id)}${b.n > 1 ? ' ×' + b.n : ''}`, sub: esc(ITEMS[b.id].d),
        fn: () => itemMenu(i),
      }))],
    });
    return bagModal;
  }
  const ITEM_ORDER = Object.keys(ITEMS);
  function sortBag() {
    Dn.run.bag.sort((a, b) => ITEM_ORDER.indexOf(a.id) - ITEM_ORDER.indexOf(b.id));
    Dn.log(L('가방을 정리했다.', 'Sorted the bag.'), Dn.now());
  }
  function footMenu() {
    const it = Dn.footItem(); if (!it) return openBag();
    const I = ITEMS[it.id];
    UI.open({
      title: `${L('발밑', 'Underfoot')}: ${I.icon} ${esc(I.n)}${it.n > 1 ? ' ×' + it.n : ''}`, html: `<p>${esc(I.d)}</p>`,
      choices: [
        ...(I.use && I.use !== 'none' ? [{ label: L('사용한다', 'Use'), fn: () => I.use !== 'ppOne' ? Dn.act({ t: 'foot', mode: 'use' }) : UI.open({
          title: `${I.icon} ${esc(I.n)} — ${L('PP를 회복할 기술', 'Move to restore PP')}`,
          choices: [...Dn.P().moves.map((m, k) => ({ label: `${esc(DATA.moves[m.id].n)} <span class="dim">PP ${m.pp}/${m.max}</span>`, fn: () => Dn.act({ t: 'foot', mode: 'use', slot: k }) })), { label: L('돌아간다', 'Back'), fn: footMenu }] }) }] : []),
        ...(Dn.ALLY_USES.includes(I.use) && Dn.liveAllies().length ? [{ label: L('동료에게 쓴다', 'Use on a teammate'), fn: () => footAllyPick(I, footMenu) }] : []),
        ...(it.id === 'reviver' && Dn.downAllies().length ? [{ label: L('쓰러진 동료를 되살린다', 'Revive a fainted teammate'), fn: () => UI.open({ title: L('부활씨 — 누구를 되살릴까?', 'Reviver Seed — revive whom?'), choices: [...Dn.downAllies().map(a => ({ label: esc(Dn.nm(a)), fn: () => Dn.act({ t: 'foot', mode: 'revive', ally: Dn.run.party.indexOf(a) }) })), { label: L('돌아간다', 'Back'), fn: footMenu }], cancel: footMenu }) }] : []),
        { label: L('줍는다', 'Pick up'), disabled: Dn.run.bag.length >= bagMax() && !(I.stack && Dn.run.bag.some(b => b.id === it.id)), fn: () => Dn.act({ t: 'foot', mode: 'pick' }) },
        { label: L('가방의 아이템과 바꾼다', 'Swap with a bag item'), disabled: !Dn.run.bag.length, fn: () => UI.open({
          title: L(`무엇과 바꿀까? (${esc(I.n)})`, `Swap with what? (${esc(I.n)})`), wide: true,
          choices: Dn.run.bag.map((b, i) => ({ label: `${ITEMS[b.id].icon} ${esc(ITEMS[b.id].n)}${b.n > 1 ? ' ×' + b.n : ''}`, fn: () => Dn.act({ t: 'foot', mode: 'swap', slot: i }) })),
          cancel: footMenu,
        }) },
        { label: L('던진다', 'Throw'), fn: () => Dn.act({ t: 'foot', mode: 'throw' }) },
        { label: L('돌아간다', 'Back'), fn: openBag },
      ],
      cancel: openBag,
    });
  }
  // 발밑의 아이템을 동료에게 (가방의 '동료에게 쓴다'와 같다)
  function footAllyPick(I, back) {
    const go = (a, k) => Dn.act({ t: 'foot', mode: 'ally', ally: Dn.run.party.indexOf(a), slot: k });
    const pickMove = a => UI.open({ title: `${I.icon} ${esc(I.n)} — ${L(`${esc(Dn.nm(a))}의 어느 기술?`, `which of ${esc(Dn.nm(a))}'s moves?`)}`, choices: [...a.moves.map((m, k) => ({ label: `${esc(DATA.moves[m.id].n)} <span class="dim">PP ${m.pp}/${m.max}</span>`, fn: () => go(a, k) })), { label: L('돌아간다', 'Back'), fn: back }], cancel: back });
    UI.open({ title: `${I.icon} ${esc(I.n)} — ${L('누구에게?', 'on whom?')}`, choices: [...Dn.liveAllies().map(a => ({ label: `${esc(Dn.nm(a))} <span class="dim">HP ${a.hp}/${a.maxhp}${a.status ? ' · ' + STATUS_NAMES[a.status] : ''}</span>`, fn: () => (I.use === 'ppOne' ? pickMove(a) : go(a)) })), { label: L('돌아간다', 'Back'), fn: back }], cancel: back });
  }
  // 누구에게 쓸지 고른다 (기술을 고르는 아이템이면 그다음 기술)
  function pickAllyFor(slot, back) {
    const it = ITEMS[Dn.run.bag[slot].id];
    const go = (a, k) => Dn.act({ t: 'item', slot, mode: 'ally', ally: Dn.run.party.indexOf(a), move: k });
    const pickMove = a => UI.open({ title: `${it.icon} ${esc(it.n)} — ${L(`${esc(Dn.nm(a))}의 어느 기술?`, `which of ${esc(Dn.nm(a))}'s moves?`)}`, choices: [...a.moves.map((m, k) => ({ label: `${esc(DATA.moves[m.id].n)} <span class="dim">PP ${m.pp}/${m.max}</span>`, fn: () => go(a, k) })), { label: L('돌아간다', 'Back'), fn: back }] });
    UI.open({ title: `${it.icon} ${esc(it.n)} — ${L('누구에게?', 'on whom?')}`,
      choices: [...Dn.liveAllies().map(a => ({ label: `${esc(Dn.nm(a))} <span class="dim">HP ${a.hp}/${a.maxhp}${a.status ? ' · ' + STATUS_NAMES[a.status] : ''}</span>`, fn: () => (it.use === 'ppOne' ? pickMove(a) : go(a)) })), { label: L('돌아간다', 'Back'), fn: back }] });
  }
  function pickReviveFor(slot, back) {
    UI.open({ title: L('부활씨 — 누구를 되살릴까?', 'Reviver Seed — revive whom?'), choices: [...Dn.downAllies().map(a => ({ label: esc(Dn.nm(a)), fn: () => Dn.act({ t: 'item', slot, mode: 'revive', ally: Dn.run.party.indexOf(a) }) })), { label: L('돌아간다', 'Back'), fn: back }] });
  }

  // 아이템 사용: 기술 하나를 고르는 아이템(과사열매)은 먼저 기술을 고른다
  function useAct(slot) {
    const it = ITEMS[Dn.run.bag[slot].id], p = Dn.P();
    if (it.use !== 'ppOne') { Dn.act({ t: 'item', slot, mode: 'use' }); return; }
    UI.open({ title: `${it.icon} ${esc(it.n)} — ${L('PP를 회복할 기술', 'Move to restore PP')}`, html: `<p>${esc(it.d)}</p>`,
      choices: [...p.moves.map((m, k) => ({ label: `${esc(DATA.moves[m.id].n)} <span class="dim">PP ${m.pp}/${m.max}</span>`, fn: () => Dn.act({ t: 'item', slot, mode: 'use', move: k }) })),
        { label: L('그만둔다', 'Cancel'), fn: () => {} }] });
  }
  function quickUse() {
    if (!Dn.D || Dn.busy()) return;
    const id = Game.save.settings.quickItem;
    if (!id || !ITEMS[id]) { Dn.log(L('가방에서 아이템을 고른 뒤 "빠른 사용으로 등록"을 누르세요.', 'Pick an item in the bag and press "Set as quick use".'), Dn.now()); return; }
    const it = ITEMS[id], p = Dn.P();
    // 지닌 물건 (v0.92): 지금 지닌 물건과 바꾼다. 이미 지니고 있으면 바꾸기 전에 지니던 물건으로 되돌린다 (친구리본 ↔ 원래 도구)
    if (it.held && p.held === id) {
      const back = p.quickPrev && Dn.run.bag.findIndex(b => b.id === p.quickPrev);
      if (back == null || back < 0) { Dn.log(L(`이미 ${jo(it.n, '을')} 지니고 있다.`, `Already holding ${it.n}.`), Dn.now()); return; }
      equipHeld(back); return;
    }
    const slot = Dn.run.bag.findIndex(b => b.id === id);
    if (slot < 0) { Dn.log(L(`가방에 ${jo(it.n, '이')} 없다.`, `No ${it.n} in the bag.`), Dn.now()); return; }
    if (it.held) { const why = heldBlockReason(p.baseAbility ?? p.ability, id); if (why) { Dn.log(why, Dn.now()); return; } p.quickPrev = p.held; equipHeld(slot); return; }
    if (it.throw || !it.use || it.use === 'none') { Dn.autoFace(Dn.P(), { r: 'p' }); Dn.act({ t: 'item', slot, mode: 'throw' }); }
    else useAct(slot);
  }
  // 가방의 지닌 물건을 리더에게 지니게 한다 (지니던 물건은 가방으로). 턴을 쓰지 않는다
  // 지닌 물건을 리더나 동료에게 (동료는 행동을 쓰지 않는다, 동료 창의 지닌 물건 바꾸기와 같다)
  function pickHolder(i, back) {
    const id = Dn.run.bag[i].id, row = (c, lead) => {
      const why = heldBlockReason(c.baseAbility ?? c.ability, id);
      return { label: `${lead ? '👑 ' : '🤝 '}${esc(Dn.nm(c))} <span class="dim">${L('지닌 물건', 'Held')}: ${c.held ? ITEMS[c.held].icon + ' ' + esc(ITEMS[c.held].n) + EX.systems.holding.tag(c) : L('없음', 'none')}</span>`, sub: why || '', disabled: !!why,
        fn: () => { if (lead) return equipHeld(i);
          const old = Dn.giveHeld(c, i); Dn.log(L(`${jo(Dn.nm(c), '은')} ${jo(ITEMS[id].n, '을')} 지녔다.`, `${Dn.nm(c)} is now holding ${ITEMS[id].n}.`) + (old ? L(` (${jo(ITEMS[old].n, '은')} 가방으로)`, ` (${ITEMS[old].n} went to the bag)`) : ''), Dn.now()); Dn.formCheck(c); } };
    };
    UI.open({ title: `${ITEMS[id].icon} ${esc(ITEMS[id].n)} — ${L('누구에게 지니게 할까?', 'who will hold it?')}`, choices: [...(ITEMS[id].held ? [row(Dn.P(), true)] : []), ...Dn.liveAllies().map(a => row(a, false)), { label: L('돌아간다', 'Back'), fn: back }] });
  }
  function equipHeld(i) {
    const p = Dn.P(), b = Dn.run.bag[i], it = ITEMS[b.id], old = Dn.giveHeld(p, i);
    Dn.log(L(`${jo(it.n, '을')} 지니게 했다.`, `Now holding ${it.n}.`) + (old ? L(` (${jo(ITEMS[old].n, '은')} 가방으로)`, ` (${ITEMS[old].n} went to the bag)`) : ''), Dn.now());
    Dn.formCheck(p, Dn.now() + 200);   // 메가스톤·폼체인지 도구
  }

  const quickVerb = id => (ITEMS[id].held ? L('지닌 물건과 바꾸기, 한 번 더 누르면 되돌리기', 'swap with held item; press again to swap back') : ITEMS[id].throw || !ITEMS[id].use || ITEMS[id].use === 'none' ? L('던지기', 'throw') : L('사용', 'use'));
  function itemMenu(i) {
    const b = Dn.run.bag[i], it = ITEMS[b.id];
    const ch = [];
    if (it.use && it.use !== 'none') ch.push({ label: L('사용한다', 'Use'), fn: () => useAct(i) });
    if (Dn.ALLY_USES.includes(it.use) && Dn.liveAllies().length) ch.push({ label: L('동료에게 쓴다', 'Use on a teammate'), fn: () => pickAllyFor(i, () => itemMenu(i)) });
    if (b.id === 'reviver' && Dn.downAllies().length) ch.push({ label: L('쓰러진 동료를 되살린다', 'Revive a fainted teammate'), fn: () => pickReviveFor(i, () => itemMenu(i)) });
    if (it.held) {
      if (Dn.liveAllies().length) ch.push({ label: L('지니게 한다 (누구에게?)', 'Hold (who?)'), fn: () => pickHolder(i, () => itemMenu(i)) });
      else ch.push({ label: L('지니게 한다', 'Hold'), disabled: !!heldBlockReason(Dn.P().baseAbility ?? Dn.P().ability, b.id), sub: heldBlockReason(Dn.P().baseAbility ?? Dn.P().ability, b.id), fn: () => equipHeld(i) });
    } else if (Dn.liveAllies().length && EX.systems.holding.tool(b.id)) ch.push({ label: L('동료에게 지니게 한다', 'Have a teammate hold it'), sub: L('IQ 스킬 도구 쓰기로 스스로 쓰거나 던진다', 'Used or thrown with the IQ skill Item Master'), fn: () => pickHolder(i, () => itemMenu(i)) });
    ch.push({ label: L('던진다', 'Throw'), fn: () => Dn.act({ t: 'item', slot: i, mode: 'throw' }) });
    const fav = Game.save.settings.quickItem === b.id;
    ch.push({ label: fav ? L('⭐ 빠른 사용 해제', '⭐ Remove from quick use') : L(`⭐ 빠른 사용으로 등록 (T 키 / 버튼으로 바로 ${quickVerb(b.id)})`, `⭐ Set as quick use (T key / button to ${quickVerb(b.id)})`), fn: () => {
      Game.setSetting('quickItem', fav ? null : b.id); Dn.quickCache = '';
      Dn.log(fav ? L('빠른 사용을 해제했다.', 'Removed quick use.') : L(`${jo(it.n, '을')} 빠른 사용으로 등록했다.`, `Set ${it.n} as quick use.`), Dn.now()); openBag();
    } });
    ch.push({ label: L('내려놓는다', 'Put down'), fn: () => Dn.act({ t: 'item', slot: i, mode: 'drop' }) });
    ch.push({ label: L('돌아간다', 'Back'), fn: openBag });
    UI.open({ title: `${it.icon} ${esc(it.n)}`, html: `<p>${esc(it.d)}</p>`, choices: ch, cancel: openBag });
  }

  function dropManyMenu() {
    let box = null;
    UI.open({
      title: L('📤 여러 개 내려놓기', '📤 Put down several'), wide: true,
      html: `<p class="dim">${L('발밑부터 가까운 빈 바닥에 하나씩 내려놓습니다. (한 턴)', 'Puts each one on the nearest empty floor, starting underfoot. (One turn)')}</p><div class="drop-list">${Dn.run.bag.map((b, i) => `<label class="row chk"><input type="checkbox" data-ds="${i}"> ${ITEMS[b.id].icon} ${esc(ITEMS[b.id].n)}${b.n > 1 ? ' ×' + b.n : ''}</label>`).join('')}</div>`,
      onOpen: b => { box = b; },
      choices: [{ label: L('내려놓는다', 'Put down'), fn: () => { const slots = [...box.querySelectorAll('[data-ds]:checked')].map(x => +x.dataset.ds); if (slots.length) Dn.act({ t: 'dropMany', slots }); } }, { label: L('그만둔다', 'Cancel'), fn: () => {} }],
    });
  }

  Object.assign(Dn, { openBag, pickAllyFor, pickReviveFor, quickUse, quickVerb, dropManyMenu });
})(EX.dungeon);
