// 거점 화면: 창고(창고와 가방을 나란히)와 그 창
'use strict';

(Tw => {
  // 종류순일 때 갈래마다 작은 제목을 붙인다: [[제목, [id…]]…]. 다른 순서면 제목 없이 하나
  function shelves(ids) {
    if ((Tw.save.storageSort || 'kind') !== 'kind') return [['', ids]];
    return EX.data.itemGroups.map(g => [L(g.n, g.en), ids.filter(id => itemGroup(id) === g.id)]).filter(g => g[1].length);
  }
  // 가방의 같은 물건을 한 줄로: [{ i 가방의 첫 칸, id, n 개수, b }]. 묶음 물건(자갈 등)은 칸마다
  function bagRows() {
    const rows = [];
    Tw.save.bag.forEach((b, i) => { const had = !ITEMS[b.id].stack && b.id !== 'quest' && rows.find(r => r.id === b.id); if (had) had.n += b.n; else rows.push({ i, id: b.id, n: b.n, b }); });
    return rows;
  }
  function storeSide() {
    const every = Tw.storageIds(), all = every.filter(id => !ITEMS[id].tm && !Tw.isSigBox(id)), tms = every.filter(id => ITEMS[id].tm).sort((a, b) => ITEMS[a].n.localeCompare(ITEMS[b].n, 'ko'));
    const sigN = every.filter(Tw.isSigBox).reduce((s, id) => s + Tw.save.storage[id], 0);
    if (['3', '4', '5', '2,4,5'].includes(Tw.save.storageFilter)) Tw.save.storageFilter = Tw.save.storageFilter === '2,4,5' ? '2' : '';
    const f = Tw.save.storageFilter || '';
    const ids = f ? all.filter(id => f.split(',').includes(String(Tw.itemKindNo(id)))) : all;
    const filter = all.length > 1 ? `<select class="store-filter" title="${L('종류별로 보기', 'Filter by kind')}">${Tw.STORE_FILTERS.map(([v, n]) => `<option value="${v}" ${v === f ? 'selected' : ''}>${v ? n : L('모든 종류', 'All kinds')}</option>`).join('')}</select>` : '';
    const sorts = Object.entries(Tw.STORE_SORTS).map(([k, n]) => `<button class="btn sm${(Tw.save.storageSort || 'kind') === k ? '' : ' ghost'}" data-act="store-sort" data-arg="${k}">${n}</button>`).join('');
    const tmN = tms.reduce((s, id) => s + Tw.save.storage[id], 0), asN = (Tw.save.autoSell || []).filter(id => ITEMS[id]).length;
    return `<div class="home-head"><h3>${L('창고', 'Storage')} <span class="dim">${Tw.storageUsed()}/${Tw.save.storageMax}</span></h3>${upBtn('up-storage', Tw.save.storageMax >= STORAGE_LIMIT, storageUpgradeCost(Tw.save.storageMax), Math.min(STORAGE_LIMIT, storageNext(Tw.save.storageMax)))}</div>
      <div class="btns store-dlgs"><button class="btn sm ghost" data-act="dlg-tms">${L('기술머신', 'TMs')} ${tmN}</button> <button class="btn sm ghost" data-act="dlg-sigs">${L('전용 도구', 'Signature')} ${sigN}</button> <button class="btn sm ghost" data-act="dlg-autosell">${L('자동 판매', 'Auto-sell')} ${asN}</button></div>
      ${Tw.storageUsed() > Tw.save.storageMax ? `<p class="warn">${L('창고가 넘쳤습니다. 정리하기 전까지는 맡길 수 없습니다.', "Storage is over capacity. You can't deposit until you clear some space.")}</p>` : ''}
      ${all.length > 1 ? `<div class="row sort-row">${sorts} ${filter}</div>` : ''}
      <div class="store-list">${ids.length ? shelves(ids).map(([name, list]) => (name ? `<h4>${name}</h4>` : '') + list.map(id => `<div class="row"><span class="grow store-name clickable" data-dexitem="${id}" title="${L('아이템 정보', 'Item info')}">${itemLabel(id)} <span class="dim">${Tw.save.storage[id]}</span></span>${id === 'candy' ? ` <button class="btn sm" data-act="use-candy">${L('사용', 'Use')}</button>` : ''}${GUMMIES[id] ? ` <button class="btn sm" data-act="gummy-pick" data-arg="${id}">${L('먹이기', 'Feed')}</button>` : ''}
        ${id !== 'quest' ? `<button class="btn sm ghost" data-act="sell-store" data-arg="${id}" title="${L(`${ITEMS[id].stack ? '5개씩' : '하나'} 판다 (상점에서 되살 수 있음)`, `Sell ${ITEMS[id].stack ? '5 at a time' : 'one'} (buy back on the Shop)`)}">${L(`₽${sellValue({ id, n: ITEMS[id].stack ? Math.min(5, Tw.save.storage[id]) : 1 })} 팔기`, `Sell ₽${sellValue({ id, n: ITEMS[id].stack ? Math.min(5, Tw.save.storage[id]) : 1 })}`)}</button>` : ''}
        <button class="btn sm go" data-act="withdraw" data-arg="${id}" ${Tw.bagSlots() >= bagMax() && !ITEMS[id].stack ? 'disabled' : ''}>${L('꺼내기', 'Withdraw')}</button></div>`).join('')).join('') : `<p class="dim">${all.length ? L('이 종류의 아이템이 없습니다.', 'No items of this kind.') : L('창고가 비어 있습니다.', 'Storage is empty.')}</p>`}</div>`;
  }
  function bagSide() {
    return `<div class="home-head"><h3>${L('가방', 'Bag')} <span class="dim">${Tw.bagSlots()}/${bagMax()}</span></h3>${upBtn('up-bag', Tw.save.bagMax >= BAG_LIMIT, bagUpgradeCost(Tw.save.bagMax), Math.min(BAG_LIMIT, bagNext(Tw.save.bagMax)))}</div>
      ${Tw.save.bag.length ? `<div class="row sort-row"><button class="btn sm" data-act="deposit-all">${L('모두 맡기기', 'Deposit all')}</button>${Tw.save.bag.length > 1 ? ` <button class="btn sm ghost" data-act="sort-bag">${L('정리', 'Sort')}</button>` : ''}</div>` : ''}
      ${bagRows().map(({ i, id, n }) => `<div class="row">${itemLabel(id)}${n > 1 ? ` <span class="dim">${n}</span>` : ''}<span class="grow"></span>
        <button class="btn sm" data-act="deposit" data-arg="${i}">${Tw.autoSellsNow(id) ? L('팔기', 'Sell') : L('맡기기', 'Deposit')}</button></div>`).join('') || `<p class="dim">${L('가방이 비어 있습니다.', 'The bag is empty.')}</p>`}
      ${Tw.fold('presets', L('꺼내기 프리셋', 'Bag presets'), presetBox())}`;
  }

  // ── 꺼내기 프리셋: 지금 가방 구성을 저장해 두고, 창고에서 그대로 다시 채운다 (PRESET_N개, 이름 바꾸기 가능) ──
  const PRESET_N = 3;
  // 기본 이름(프리셋 1·팀 1)은 고른 언어로 (v1.14). 직접 바꾼 이름은 그대로
  const slotName = n => (LANG === 'en' ? n.replace(/^프리셋 (\d+)$/, 'Preset $1').replace(/^팀 (\d+)$/, 'Team $1') : n.replace(/^Preset (\d+)$/, '프리셋 $1').replace(/^Team (\d+)$/, '팀 $1'));
  function presets() {
    Tw.save.presets = Tw.save.presets || [];
    for (let i = 0; i < PRESET_N; i++) if (!Tw.save.presets[i]) Tw.save.presets[i] = { name: L(`프리셋 ${i + 1}`, `Preset ${i + 1}`), items: [] };
    Tw.save.presets.forEach(p => { p.name = slotName(p.name); });
    return Tw.save.presets;
  }
  function presetBox() {
    return `${presets().map((p, i) => `<div class="row preset"><div class="grow"><b>${esc(p.name)}</b> <button class="btn sm ghost" data-act="preset-name" data-arg="${i}" title="${L('이름 바꾸기', 'Rename')}">✏</button>
        <div class="dim tiny">${p.items.length ? p.items.map(x => `${ITEMS[x.id] ? ITEMS[x.id].icon + esc(ITEMS[x.id].n) : '?'}${x.n > 1 ? '×' + x.n : ''}`).join(' ') : L('비어 있음', 'empty')}</div></div>
        <button class="btn sm" data-act="preset-load" data-arg="${i}" ${p.items.length ? '' : 'disabled'} title="${L('가방에 모자란 만큼 창고에서 꺼낸다', 'Withdraw what the bag is missing from storage')}">${L('꺼내기', 'Load')}</button>
        <button class="btn sm ghost" data-act="preset-save" data-arg="${i}" title="${L('지금 가방 구성을 이 프리셋에 저장', 'Save the current bag to this preset')}">${L('저장', 'Save')}</button></div>`).join('')}`;
  }
  function presetSave(i) {
    const items = {};
    for (const b of Tw.save.bag) if (ITEMS[b.id] && b.id !== 'quest') items[b.id] = (items[b.id] || 0) + b.n;
    presets()[i].items = Object.entries(items).map(([id, n]) => ({ id, n }));
    UI.toast(L(`${presets()[i].name}에 지금 가방을 저장했어요.`, `Saved the current bag to ${presets()[i].name}.`));
  }
  // 가방에 이미 있는 만큼은 빼고, 모자란 만큼만 창고에서 꺼낸다
  function presetLoad(i) {
    const p = presets()[i]; let short = false, full = false;
    for (const { id, n } of p.items) {
      if (!ITEMS[id]) continue;
      let need = n - Tw.bagCount(id);
      const take = Math.min(Math.max(0, need), Tw.save.storage[id] || 0);
      if (take < need) short = true;
      if (take <= 0) continue;
      let got = 0;
      if (ITEMS[id].stack) { if (Tw.bagAdd(id, take)) got = take; }
      else while (got < take && Tw.bagAdd(id, 1)) got++;
      if (got < take) full = true;
      Tw.save.storage[id] -= got; if (Tw.save.storage[id] <= 0) delete Tw.save.storage[id];
    }
    UI.toast(full ? L('가방이 가득 차서 일부만 꺼냈어요.', 'The bag filled up, so only some were withdrawn.') : short ? L('창고에 모자란 아이템이 있어서 있는 만큼만 꺼냈어요.', 'Some items were short in storage, so only what was there was withdrawn.') : L(`${p.name}대로 꺼냈어요.`, `Loaded ${p.name}.`));
  }
  function presetName(i) {
    const p = presets()[i];
    UI.open({ title: L('프리셋 이름', 'Preset name'), html: `<input id="preset-name" maxlength="12" value="${esc(p.name)}" autocomplete="off" style="width:100%">`,
      choices: [{ label: L('바꾸기', 'Change'), fn: box => {} }, { label: L('그만둔다', 'Cancel'), fn: () => {} }],
      onOpen: (box, m) => {
        const inp = box.querySelector('#preset-name'), ok = () => { const v = inp.value.trim(); if (v) { p.name = v.slice(0, 12); Tw.persist(); Tw.renderTown(); } };
        const btn = [...box.querySelectorAll('button')].find(b => b.textContent.includes(L('바꾸기', 'Change')));
        if (btn) btn.addEventListener('click', ok, true);
        inp.onkeydown = e => { if (e.key === 'Enter') { ok(); UI.close(m); } };
        setTimeout(() => { inp.focus(); inp.select(); }, 50);
      } });
  }
  // 창고 화면의 버튼으로 여는 창 (창고 목록이 아래로 밀리지 않게): 고치면 창 내용만 다시 그린다
  function storeDialog(title, body, bind, onClose) {
    const done = onClose || (() => {});
    UI.open({ title, wide: true, html: `<div class="dlg-body">${body()}</div>`, choices: [{ label: L('닫기', 'Close'), fn: done }], cancel: done,
      onOpen: box => {
        const el = box.querySelector('.dlg-body');
        const refresh = () => { Tw.persist(); Tw.renderTown(); el.innerHTML = body(); };
        bind(el, refresh);
      } });
  }
  // 창 안의 검색 칸: 글자를 칠 때마다 검색 결과(data-sres)만 다시 그린다
  //  (예전에는 검색 칸까지 새로 만들어서 한글을 조합하던 글자가 끊겨 이상하게 들어갔다)
  function searchInput(el, sel, set, body) {
    el.addEventListener('input', e => {
      if (!e.target.matches(sel)) return;
      set(e.target.value.trim().toLowerCase());
      const tmp = document.createElement('div'); tmp.innerHTML = body();
      const from = tmp.querySelector('[data-sres]'), to = el.querySelector('[data-sres]');
      if (from && to) to.replaceWith(from);
    });
  }
  // 💿 기술머신 보관함: 이름 검색, 꺼내기·팔기
  function tmStoreDialog() {
    let q = '';
    const body = () => {
      const tms = Tw.storageIds().filter(id => ITEMS[id].tm).sort((a, b) => ITEMS[a].n.localeCompare(ITEMS[b].n, 'ko'));
      const shown = tms.filter(id => !q || ITEMS[id].n.toLowerCase().includes(q));
      return `<p class="dim">${L(`기술머신은 창고 칸을 차지하지 않아요. 가방 ${Tw.bagSlots()}/${bagMax()}칸`, `TMs don't take storage space. Bag ${Tw.bagSlots()}/${bagMax()}`)}</p>
      <input data-tmq="1" placeholder="${L('기술 이름 검색', 'Search move name')}" value="${esc(q)}" autocomplete="off" style="width:100%;margin-bottom:6px">
        <div data-sres>${shown.map(id => `<div class="row">${itemLabel(id)} ×${Tw.save.storage[id]}<span class="grow"></span>
          <button class="btn sm ghost" data-dexmove="${ITEMS[id].mv}" title="${L('기술 정보와 배우는 포켓몬', 'Move info and learners')}">ℹ</button>
          <button class="btn sm" data-tmw="${id}" ${Tw.bagSlots() >= bagMax() ? 'disabled' : ''}>${L('꺼내기', 'Withdraw')}</button>
          <button class="btn sm ghost" data-tms="${id}" title="${L('하나 판다 (상점에서 되살 수 있음)', 'Sell one (buy back on the Shop)')}">${L(`₽${sellValue({ id, n: 1 })} 팔기`, `Sell ₽${sellValue({ id, n: 1 })}`)}</button></div>`).join('') || `<p class="dim">${tms.length ? L('찾는 기술머신이 없습니다.', 'No matching TMs.') : L('보관한 기술머신이 없습니다.', 'No TMs stored.')}</p>`}</div>`;
    };
    storeDialog(L('기술머신 보관함', 'TM case'), body, (el, refresh) => {
      el.addEventListener('click', async e => {
        const w = e.target.closest('[data-tmw]'), s = e.target.closest('[data-tms]');
        if (w) { await Tw.onAction('withdraw', w.dataset.tmw); refresh(); }
        if (s) { await Tw.onAction('sell-store', s.dataset.tms); refresh(); }
      });
      searchInput(el, '[data-tmq]', v => { q = v; }, body);
    });
  }
  function sigStoreDialog() {
    let q = '', kind = 'all';
    const body = () => {
      const mine = Tw.Roster.species(Tw.save), usable = id => ITEMS[id].hold.only.some(s => mine.has(s) || (DATA.species[s]?.f && mine.has(DATA.species[s].f[0])));
      const list = Tw.storageIds().filter(Tw.isSigBox).filter(id => kind === 'all' || (kind === 'mega' ? ITEMS[id].mega : kind === 'up' ? sigLv(id) : ITEMS[id].sig))
        .sort((a, b) => usable(b) - usable(a) || sigLv(b) - sigLv(a) || ITEMS[a].n.localeCompare(ITEMS[b].n, 'ko'));
      const shown = list.filter(id => !q || (ITEMS[id].sig ? Tw.sigSearch(id) : ITEMS[id].n.toLowerCase()).includes(q));
      const tab = (k, n) => `<button class="btn sm${kind === k ? '' : ' ghost'}" data-sgk="${k}">${n}</button>`;
      return `<p class="dim">${L(`전용 도구·증표·메가스톤 (창고 칸은 그대로 차지해요). 🤝는 영입한 포켓몬이 쓸 수 있는 도구예요. 가방 ${Tw.bagSlots()}/${bagMax()}칸`, `Signature items, Emblems and Mega Stones (they still take storage space). 🤝 marks items your recruits can use. Bag ${Tw.bagSlots()}/${bagMax()}`)}</p>
        <div class="btns">${tab('all', L('전체', 'All'))} ${tab('sig', L('⭐ 전용 도구', '⭐ Signature'))} ${tab('mega', L('메가스톤', 'Mega Stones'))} ${tab('up', L('강화한 것', 'Upgraded'))}</div>
        <input data-sgq="1" placeholder="${L('포켓몬·도구 이름 검색', 'Search Pokémon or item')}" value="${esc(q)}" autocomplete="off" style="width:100%;margin:6px 0">
        <div data-sres>${shown.map(id => `<div class="row"><span class="grow store-name">${itemLabel(id)} ×${Tw.save.storage[id]}${usable(id) ? ' 🤝' : ''}</span>
          <button class="btn sm ghost" data-dexitem="${id}" title="${L('아이템 정보', 'Item info')}">ℹ</button>
          <button class="btn sm" data-sgw="${id}" ${Tw.bagSlots() >= bagMax() ? 'disabled' : ''}>${L('꺼내기', 'Withdraw')}</button>
          <button class="btn sm ghost" data-sgs="${id}" title="${L('하나 판다 (상점에서 되살 수 있음)', 'Sell one (buy back on the Shop)')}">${L(`₽${sellValue({ id, n: 1 })} 팔기`, `Sell ₽${sellValue({ id, n: 1 })}`)}</button></div>`).join('') || `<p class="dim">${list.length ? L('찾는 도구가 없어요.', 'No matching items.') : L('창고에 전용 도구가 없어요.', 'No signature items in storage.')}</p>`}</div>`;
    };
    storeDialog(L('전용 도구 보관함', 'Signature item case'), body, (el, refresh) => {
      el.addEventListener('click', async e => {
        const w = e.target.closest('[data-sgw]'), s = e.target.closest('[data-sgs]'), k = e.target.closest('[data-sgk]');
        if (w) { await Tw.onAction('withdraw', w.dataset.sgw); refresh(); }
        if (s) { await Tw.onAction('sell-store', s.dataset.sgs); refresh(); }
        if (k) { kind = k.dataset.sgk; el.innerHTML = body(); }
      });
      searchInput(el, '[data-sgq]', v => { q = v; }, body);
    });
  }
  // 🔁 자동 판매 창 (v0.99): 분류 탭(일반·지닌 물건·기술머신·전용·메가스톤) + 이름 검색으로 찾아서 켠다. 켜 둔 목록도 같은 분류로 거른다
  const AS_CATS = [['all', L('전체', 'All')], [1, L('일반', 'General')], [2, L('지닌 물건', 'Held')], [3, L('기술머신', 'TMs')], [4, L('⭐ 전용 도구', '⭐ Signature')], [5, L('메가스톤', 'Mega Stones')]];
  const AS_SHOW = 60;   // 후보는 한 번에 이만큼만 (검색으로 좁힌다)
  let asCat = 'all', asQ = '';
  function autoSellDialog() {
    storeDialog(L('자동 판매', 'Auto-sell'), autoSellBox, (el, refresh) => {
      el.addEventListener('click', async e => {
        const off = e.target.closest('[data-asoff]'), on = e.target.closest('[data-ason]'), cat = e.target.closest('[data-ascat]'), allOn = e.target.closest('[data-asallon]');
        if (off) { await toggleAutoSell(off.dataset.asoff); refresh(); }
        if (on) { await toggleAutoSell(on.dataset.ason); refresh(); }
        if (cat) { asCat = cat.dataset.ascat === 'all' ? 'all' : +cat.dataset.ascat; el.innerHTML = autoSellBox(); }
        if (allOn) {   // 창고에 있는 이 분류의 것을 한 번에 켠다
          const ids = asCands().filter(id => (Tw.save.storage[id] || 0) > 0);
          if (ids.length && await UI.confirm(L('자동 판매', 'Auto-sell'), L(`<p>창고에 있는 ${ids.length}종을 모두 자동 판매로 등록할까요? (창을 닫을 때 남길 개수를 넘는 것은 팔아요)</p>`, `<p>Set all ${ids.length} kinds in storage to auto-sell? (Anything over the keep amount is sold when you close this window)</p>`), L('등록한다', 'Set'), L('그만둔다', 'Cancel'))) {
            Tw.save.autoSell = [...new Set([...(Tw.save.autoSell || []), ...ids])]; refresh();
          }
        }
      });
      el.addEventListener('change', e => { if (e.target.dataset.askeep) { setAutoSellKeep(e.target.dataset.askeep, e.target.value); refresh(); } });
      searchInput(el, '[data-asq]', v => { asQ = v; }, autoSellBox);
    }, () => { Tw.sellStoredAutoSell(); Tw.renderTown(); });   // 창을 닫을 때 창고에 있던 것 중 남길 개수를 넘는 것을 판다
  }
  const asFits = id => (asCat === 'all' || Tw.itemKindNo(id) === asCat) && (!asQ || ITEMS[id].n.toLowerCase().includes(asQ));
  // 아직 켜지 않은 후보: 창고·가방에 있는 것 먼저, 그다음 종류 순서
  function asCands() {
    const list = new Set(Tw.save.autoSell || []);
    const have = new Set([...Object.keys(Tw.save.storage).filter(k => Tw.save.storage[k] > 0), ...Tw.save.bag.map(b => b.id)]);
    return Object.keys(ITEMS).filter(id => id !== 'quest' && !list.has(id) && ITEMS[id].price && asFits(id))
      .sort((a, b) => (have.has(b) - have.has(a)) || Tw.byKind(a, b));
  }
  function autoSellBox() {
    const list = (Tw.save.autoSell || []).filter(id => ITEMS[id]), shownOn = list.filter(asFits);
    const cands = asCands(), haveN = cands.filter(id => (Tw.save.storage[id] || 0) > 0).length;
    const tabs = `<div class="dex-tabs dg-tabs">${AS_CATS.map(([k, n]) => {
      const c = list.filter(id => k === 'all' || Tw.itemKindNo(id) === k).length;
      return `<button class="${asCat === k ? 'on' : ''}" data-ascat="${k}">${n}${c ? ` <span class="dim">${c}</span>` : ''}</button>`; }).join('')}</div>`;
    const sellTxt = id => `${ITEMS[id].stack ? L('5개에', '5 for') : L('하나에', 'one for')} ₽${sellValue({ id, n: ITEMS[id].stack ? 5 : 1 })}`;
    return `<div class="autosell"><p class="dim">${L('고른 아이템은 창고에 들어올 때(맡기기·의뢰 보상 등) 넣지 않고 바로 팔아요. <b>남길 개수</b>만큼은 창고에 넣고 넘치는 것만 팔아요 (0이면 모두 판매). 창고에 이미 있던 것은 이 창을 닫을 때 팔아요. 직접 사거나 되산 물건은 팔지 않아요. 판 물건은 상점에서 되살 수 있어요.', "Chosen items are sold instead of entering storage (deposits, mission rewards…). The <b>keep</b> amount goes to storage and only the excess is sold (0 sells all). Items already in storage are sold when you close this window. Items you bought or bought back are not sold. Buy sold items back on the Shop.")}</p>
      ${tabs}
      <input data-asq="1" placeholder="${L('아이템 이름 검색', 'Search item name')}" value="${esc(asQ)}" autocomplete="off" style="width:100%;margin:6px 0">
      <div data-sres><h3>${L('자동 판매 중', 'Auto-selling')} <span class="dim">${shownOn.length}${shownOn.length !== list.length ? ` / ${L('전체', 'total')} ${list.length}` : ''}</span></h3>
      ${shownOn.map(id => `<div class="row">${itemLabel(id)}<span class="grow dim">${L('창고', 'Storage')} ${Tw.save.storage[id] || 0} · ${sellTxt(id)}</span>
        <label class="dim tiny">${L('남길 개수', 'Keep')} <input type="number" min="0" max="999" step="1" data-askeep="${id}" value="${Tw.autoSellKeep(id)}" style="width:4.2em"></label>
        <button class="btn sm ghost" data-asoff="${id}">${L('끄기', 'Off')}</button></div>`).join('') || `<p class="dim">${L('이 분류에 켜 둔 아이템이 없어요.', 'No items set in this category.')}</p>`}
      <h3>${L('＋ 켜기', '＋ Turn on')} <span class="dim">${cands.length}${cands.length > AS_SHOW ? L(`종 중 ${AS_SHOW}종 (검색으로 좁혀 보세요)`, ` (showing ${AS_SHOW}; search to narrow)`) : L('종', '')}</span>
        ${haveN ? `<button class="btn sm ghost" data-asallon="1">${L(`창고에 있는 ${haveN}종 모두 켜기`, `Turn on all ${haveN} in storage`)}</button>` : ''}</h3>
      ${cands.slice(0, AS_SHOW).map(id => `<div class="row">${itemLabel(id)}<span class="grow dim">${(Tw.save.storage[id] || 0) ? `${L('창고', 'Storage')} ${Tw.save.storage[id]} · ` : ''}${sellTxt(id)}</span>
        <button class="btn sm" data-ason="${id}">${L('켜기', 'On')}</button></div>`).join('') || `<p class="dim">${L('찾는 아이템이 없어요.', 'No matching items.')}</p>`}</div></div>`;
  }

  const upBtn = (act, full, cost, next) => `<button class="btn sm ghost" data-act="${act}" ${full || Tw.save.money < cost ? 'disabled' : ''}>${full ? L('최대', 'Max') : L(`${next}칸으로 확장 ₽${cost}`, `Expand to ${next} ₽${cost}`)}</button>`;

  Tw.hear('autoSold', money => UI.toast(L(`🔁 자동 판매로 ₽${money}을 받았습니다. (상점에서 되살 수 있어요)`, `🔁 Auto-sell earned ₽${money}. (Buy back on the Shop)`)));

  async function toggleAutoSell(id) {
    if (!ITEMS[id] || id === 'quest') return;
    if (!Tw.flipAutoSell(id)) { UI.toast(L(`${ITEMS[id].n} 자동 판매를 껐습니다.`, `Turned off auto-sell for ${ITEMS[id].n}.`)); Tw.persist(); Tw.renderTown(); return; }
    UI.toast(L(`${ITEMS[id].n} 자동 판매를 켰습니다.${Tw.save.storage[id] ? ' 창고에 있는 것은 이 창을 닫을 때 팔아요.' : ''}`, `Turned on auto-sell for ${ITEMS[id].n}.${Tw.save.storage[id] ? ' Those in storage are sold when you close this window.' : ''}`));   // 창고에 있던 것은 창을 닫을 때 (sellStoredAutoSell)
    Tw.persist(); Tw.renderTown();
  }
  function setAutoSellKeep(id, v) {
    if (!ITEMS[id]) return;
    const n = Tw.keepAutoSell(id, v);
    UI.toast(n ? L(`${ITEMS[id].n}: 창고에 ${n}개까지 남기고 넘치는 것만 팝니다.`, `${ITEMS[id].n}: keeps up to ${n} in storage and sells the rest.`) : L(`${ITEMS[id].n}: 모두 자동 판매합니다.`, `${ITEMS[id].n}: sells all.`));
    Tw.persist(); Tw.renderTown();
  }

  const itemLabel = id => `${Gfx.iconHtml(id)} <b>${esc(ITEMS[id].n)}</b>${sigLv(id) ? ` <b class="sig-lv">+${sigLv(id)}</b>` : ''}`;   // 강화한 전용 도구는 강화 단계를 따로 눈에 띄게   // 원작 아이콘이 있으면 그림 (js/gfx.js)

  // 쉼터의 창고 창이 쓰는 것 (js/view/rest.js). 옮길 때마다 저장한다
  const restCtx = run => ({ s: Tw.save, run, label: itemLabel, ids: Tw.storageIds, room: (id, n) => Tw.autoSellsNow(id) || Tw.storageRoom(id, n), put: Tw.storeDeposit, sells: Tw.autoSellsNow, save: () => Tw.saveRunSnapshot(run) });

  Object.assign(Tw, { storeSide, bagSide, bagRows, slotName, presetSave, presetLoad, presetName, tmStoreDialog, sigStoreDialog, autoSellDialog, toggleAutoSell, setAutoSellKeep, itemLabel, restCtx });
})(EX.town);
