// 거점 화면: 성장의 삐딱구리 트레이드 샵 (상자 열기·트레이드는 view/sigshop.js, 전용 도구 강화)
'use strict';

(Tw => {
  const search = hint => `<input class="sig-q" placeholder="${hint}" autocomplete="off" oninput="const v=this.value.trim().toLowerCase();this.nextElementSibling.querySelectorAll('[data-s]').forEach(r=>r.hidden=!!v&&!r.dataset.s.includes(v))">`;
  // 왼쪽은 상자와 강화, 오른쪽은 트레이드
  const sigSides = () => { const V = EX.view.sigShop, ctx = Tw.monCtx(); return [V.boxes(ctx) + upBox(), V.trades(ctx, search(L('포켓몬·도구 이름으로 찾기', 'Search by Pokémon or item name')))]; };
  function upBox() {
    const own = sigOwned();
    return Tw.fold('up', `${L('전용 도구 강화', 'Signature item upgrades')} <span class="dim">${own.length}</span>`, `<p class="dim">${L(`최대 +${SIG_UP_MAX}, 청정의 결정으로 +${SIG_UP_TOP}`, `up to +${SIG_UP_MAX}, +${SIG_UP_TOP} with a Purity Crystal`)}</p>
        ${own.length > 6 ? search(L('포켓몬·도구 이름으로 찾기', 'Search by Pokémon or item name')) : ''}<div class="store-list">${own.map(upRow).join('') || `<p class="dim">${L('강화할 전용 도구가 없습니다.', 'No signature items to upgrade.')}</p>`}</div>`);
  }
  function upRow(id) {
    const lv = sigLv(id), to = lv + 1, c = to <= SIG_UP_TOP ? sigUpCost(id, to) : null, ok = c && sigUpOk(c);
    return `<div class="row" data-s="${esc(sigSearch(id))}"><div class="grow">${Tw.itemLabel(id)}<div class="dim tiny">${L('지금', 'Now')}: ${esc(sigUpText(id, lv))}${c ? `<br>+${to}: ${esc(sigUpText(id, to))}<br>${L('재료', 'Needs')}: ${ITEMS[c.item].icon}${esc(ITEMS[c.item].n)} ×${c.n} <span class="${Tw.haveCount(c.item) >= c.n ? '' : 'warn'}">(${L('가진 것', 'have')} ${Tw.haveCount(c.item)})</span>${c.money ? ` · ₽${c.money}` : ` <span class="dim">${L('(청정의 탑 99층 보상)', '(Purity Tower floor 99 reward)')}</span>`}` : `<br>${L('최대로 강화했어요.', 'Fully upgraded.')}`}</div></div>
            ${c ? `<button class="btn sm" data-act="ex-up" data-arg="${id}" ${ok ? '' : 'disabled'}>🔨 +${to}</button>` : ''}</div>`;
  }
  // 전용 도구 검색어: 도구 이름 + 쓸 수 있는 모든 포켓몬 이름 (히스이 조로아크 같은 다른 모습도)
  const sigSearch = id => [ITEMS[id].n, ITEMS[id].who || '', ...(ITEMS[id].hold.only || []).filter(sp => DATA.species[sp]).map(sp => DATA.species[sp].n)].join(' ').toLowerCase();
  // 전용 도구 강화: 가진 도구 (창고·가방·지닌 물건), 재료 개수 (창고 + 가방), 재료 쓰기 (창고 먼저)
  const sigOwned = () => SIG_ITEMS.filter(id => ITEMS[id] && (Tw.ownedCount(id) || Tw.Roster.all(Tw.save).some(c => c.held === id)));
  const sigUpOk = c => Tw.save.money >= c.money && Tw.haveCount(c.item) >= c.n;
  Object.assign(Tw, {
    sigSides, sigSearch, sigUpOk,
  });
})(EX.town);
