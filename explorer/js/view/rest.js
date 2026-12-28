// 쉼터의 창: 창고와 가방, 들어갈 때 고르는 곳, 던전 카드의 한 줄
'use strict';

EX.view.rest = {
  // 던전 카드와 정보의 한 줄. s 를 주면 쉼터부터 갈 수 있는지도
  note(dg, s) {
    const at = EX.rules.floors.restAt(dg); if (!at) return '';
    return L(`쉼터: ${at}층 뒤${s && EX.systems.rest.reached(s, dg) ? ' · 쉼터부터 갈 수 있음' : ''}`, `Rest stop: after ${at}F${s && EX.systems.rest.reached(s, dg) ? ' · can start there' : ''}`);
  },
  // 어디서부터 갈지: 'start' | 'rest' | null (그만둔다). 쉼터에 닿은 적이 없으면 묻지 않는다
  pickStart(s, dg) {
    if (!EX.systems.rest.reached(s, dg)) return Promise.resolve('start');
    const at = EX.rules.floors.restAt(dg), skip = s.missions.accepted.filter(m => m.dungeon === dg.id && m.floor <= at);
    return new Promise(res => UI.open({
      title: esc(dg.n), html: skip.length ? `<p class="warn">${L(`쉼터부터 가면 할 수 없는 임무: ${skip.map(m => m.floor + 'F').join(', ')}`, `Missions you will skip from the rest stop: ${skip.map(m => m.floor + 'F').join(', ')}`)}</p>` : '',
      choices: [{ label: L(`쉼터부터 (${at}층 뒤)`, `From the rest stop (after ${at}F)`), fn: () => res('rest') }, { label: L('처음부터 (1층)', 'From the start (1F)'), fn: () => res('start') }, { label: L('그만둔다', 'Cancel'), fn: () => res(null) }], cancel: () => res(null),
    }));
  },
  _rows(ctx) {
    const { s, run } = ctx, name = id => ctx.label(id), left = ctx.room, ids = ctx.ids();
    const bag = run.bag.map((b, i) => (!ITEMS[b.id] ? '' : `<div class="row">${name(b.id)}${b.n > 1 ? ` <span class="dim">${b.n}</span>` : ''}<span class="grow"></span><button class="btn sm" data-put="${i}" ${b.id === 'quest' || b.mission || !left(b.id, b.n || 1) ? 'disabled' : ''}>${ctx.sells(b.id) ? L('팔기', 'Sell') : L('맡기기', 'Deposit')}</button></div>`)).join('');
    const store = ids.map(id => `<div class="row">${name(id)} <span class="dim">${s.storage[id]}</span><span class="grow"></span><button class="btn sm go" data-get="${id}" ${run.bag.length >= bagMax() && !(ITEMS[id].stack && run.bag.some(b => b.id === id)) ? 'disabled' : ''}>${L('꺼내기', 'Withdraw')}</button></div>`).join('');
    const none = t => `<p class="dim">${t}</p>`;
    return `<h3>${L('가방', 'Bag')} <span class="dim">${run.bag.length}/${bagMax()}</span></h3><div class="store-list">${bag || none(L('가방이 비어 있습니다.', 'The bag is empty.'))}</div>
      <h3>${L('창고', 'Storage')} <span class="dim">${storageUsedOf(s.storage)}/${s.storageMax}</span></h3><div class="store-list">${store || none(L('창고가 비어 있습니다.', 'Storage is empty.'))}</div>`;
  },
  // ctx = { s 세이브, run 탐험, label(id), ids() 창고의 물건, room(id, n) 맡길 수 있는지, put(id, n) 맡기기, sells(id) 맡기면 팔리는지, save() }
  storage(ctx) {
    const R = EX.systems.rest;
    UI.open({
      title: L('쉼터의 창고', 'Rest stop storage'), wide: true, html: `<div class="rest-store">${this._rows(ctx)}</div>`, choices: [{ label: L('닫기', 'Close'), fn: () => {} }], cancel: () => {},
      onOpen: box => box.addEventListener('click', e => {
        const b = e.target.closest('[data-put],[data-get]'); if (!b || b.disabled) return;
        const ok = b.dataset.put != null ? R.deposit(ctx.run, +b.dataset.put, ctx.room, ctx.put) : EX.systems.stock.withdraw(ctx.s, ctx.run.bag, b.dataset.get); if (!ok) return;
        ctx.save(); box.querySelector('.rest-store').innerHTML = this._rows(ctx);
      }),
    });
  },
};
