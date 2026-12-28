// 거점 화면: 상점. 사기와 팔기
'use strict';

(Tw => {
  const buyRow = (id, daily) => {
    const left = daily ? Tw.shopLeft(id) : Infinity;
    // 기술머신은 긴 설명 대신 한 줄 요약 (v0.100: 좁은 칸에서 세로로 길어지던 문제). 전체 설명은 ℹ·마우스를 올리면
    const it = ITEMS[id], m = it.tm && DATA.moves[it.mv];
    const desc = m ? `${typeName(m.t)} · ${MOVE_CLS[m.c]}${powText(m) ? ` · ${L('위력', 'Pow')} ${powText(m)}` : ''}${m.a ? ` · ${L('명중', 'Acc')} ${m.a}` : ''} · ${rangeShort(it.mv)}` : it.d;
    const sold = daily && !left ? ` <span class="warn">${L('(매진)', '(sold out)')}</span>` : '';
    const head = m ? `<div class="grow">${Tw.itemLabel(id)}${sold}<div class="dim tiny" title="${esc(m.d || it.d)}">${esc(desc)} <button class="btn sm ghost" data-dexmove="${it.mv}" title="${L('기술 정보', 'Move info')}">ℹ</button></div></div>`
      : `${Tw.itemLabel(id)}<span class="grow dim tiny">${esc(desc)}${sold}</span>`;
    return `<div class="row">${head}
      <button class="btn sm go" data-act="buy" data-arg="${id}" ${Tw.save.money < ITEMS[id].price || !left ? 'disabled' : ''}>₽${ITEMS[id].price}${ITEMS[id].stack ? L(' (5개)', ' (×5)') : ''}</button></div>`;
  };
  // 사기: 물건과 기술머신을 안의 탭으로 나눈다
  Tw.shopTab = 'goods';
  const reroll = () => `<button class="btn sm ghost" data-act="shop-reroll" ${Tw.save.money < SHOP_REROLL_COST ? 'disabled' : ''} title="${L('오늘 진열된 물건과 기술머신을 새로 뽑는다', "Reroll today's wares and TMs")}">${L('새로고침', 'Reroll')} ₽${SHOP_REROLL_COST}</button>`;
  const today = `<h3>${L('오늘의 진열', "Today's wares")} <span class="dim">${L('하나씩', 'one each')}</span></h3>`;
  // 진열 칸 수(n)가 늘어나는 다음 랭크
  const moreAt = n => {
    const size = r => n(EX.systems.loot.shelf(r)), r = RANKS.findIndex((_, i) => size(i) > size(Tw.rankLv()));
    return r < 0 ? '' : `<p class="dim">${L(`${RANKS[r][0]} 랭크부터 최대 ${size(Tw.rankLv())}개 → ${size(r)}개`, `Up to ${size(Tw.rankLv())} → ${size(r)} from ${RANKS[r][0]} rank`)}</p>`;
  };
  const always = ids => `<h3>${L('늘 파는 물건', 'Always in stock')}</h3>${ids.map(id => buyRow(id)).join('')}`;
  function goodsHtml() {
    const s = Tw.save, goods = s.shop.filter(id => !SHOP_FIXED.includes(id) && ITEMS[id]);
    return `${always(shopFixedFor(s))}${today}<div class="row"><span class="grow"></span>${reroll()}</div>${goods.map(id => buyRow(id, true)).join('')}${moreAt(k => k.slots + (EX.systems.loot.townAct(s) >= EX.data.itemGrades.groups.held[1] ? k.held : 0))}`;
  }
  function tmHtml() {
    const s = Tw.save, goods = s.shopTm.filter(id => ITEMS[id]);
    return `${always(TM_FIXED)}${today}
      <div class="row"><label class="grow">💿 <select data-tmfocus="1" title="${L('다음 진열부터 그 분류의 기술머신만', 'From the next restock, TMs of that category only')}"><option value="">${L('기술머신 전체', 'All TMs')}</option>${[['status', MOVE_CLS[1]], ['phys', MOVE_CLS[2]], ['spec', MOVE_CLS[3]]].map(([k, n]) => `<option value="${k}" ${s.tmFocus === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${reroll()}</div>
      ${goods.map(id => buyRow(id, true)).join('') + (goods.length ? moreAt(k => k.tms) : '')}`;
  }
  function shopBuy() {
    const tab = (id, n) => `<button class="${Tw.shopTab === id ? 'on' : ''}" data-act="shop-tab" data-arg="${id}">${n}</button>`;
    return `<div class="dex-tabs">${tab('goods', L('물건', 'Items'))}${tab('tm', L('기술머신', 'TMs'))}</div>${Tw.shopTab === 'tm' ? tmHtml() : goodsHtml()}`;
  }
  function shopSell() {
    const s = Tw.save, sold = s.soldLog || [];
    return `<h3>${L('팔기', 'Sell')} <span class="dim">${L('가방의 물건', 'bag items')}</span></h3>
      ${Tw.bagRows().map(({ i, id, n, b }) => `<div class="row"><span class="grow">${Tw.itemLabel(id)}${n > 1 ? ` <span class="dim">${n}</span>` : ''}</span>
        <button class="btn sm" data-act="sell" data-arg="${i}">${L(`₽${Tw.sellPrice(b)}에 팔기`, `Sell ₽${Tw.sellPrice(b)}`)}</button></div>`).join('') || `<p class="dim">${L('가방이 비어 있습니다.', 'The bag is empty.')}</p>`}
      ${sold.length ? `<h3>${L('최근에 판 물건', 'Recently sold')} <span class="dim">${sold.length}/${Tw.SOLD_LOG_MAX}</span></h3>
        ${sold.map((e, i) => `<div class="row"><span class="grow">${Tw.itemLabel(e.id)}${e.n > 1 ? ' ×' + e.n : ''} <span class="dim tiny">${e.from === 'storage' ? L('창고', 'storage') : L('가방', 'bag')}</span></span>
          <button class="btn sm" data-act="buyback" data-arg="${i}" ${s.money < e.money ? 'disabled' : ''}>${L(`₽${e.money}에 되사기`, `Buy back ₽${e.money}`)}</button></div>`).join('')}` : ''}`;
  }

  Object.assign(Tw, { shopBuy, shopSell });
})(EX.town);
