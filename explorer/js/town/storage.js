// 거점: 가방·창고에 넣기와 자동 판매
'use strict';

(Tw => {
  const bagSlots = () => Tw.save.bag.length;
  function bagAdd(id, n = 1) {
    if (ITEMS[id].stack) { const e = Tw.save.bag.find(b => b.id === id); if (e) { e.n += n; return true; } if (bagSlots() >= bagMax()) return false; Tw.save.bag.push({ id, n }); return true; }
    if (bagSlots() >= bagMax()) return false;
    Tw.save.bag.push({ id, n: 1 }); return true;
  }
  // 창고에 넣기: 자동 판매 아이템은 어떤 길로 들어와도 (의뢰 보상·구조 보답·맡기기 등) 넣지 않고 판다 (v0.72)
  // 직접 사거나 되사거나 지닌 물건을 뺀 것은 storeKeep (팔지 않고 그대로 넣는다)
  const storeKeep = (id, n = 1) => { Tw.save.storage[id] = (Tw.save.storage[id] || 0) + n; };
  const storeAdd = (id, n = 1) => { storeDeposit(id, n); };
  // 최근에 판 물건 (되사기용, SOLD_LOG_MAX개까지)
  const SOLD_LOG_MAX = 10;
  function logSale(id, n, money, from) { Tw.save.soldLog = [{ id, n, money, from }, ...(Tw.save.soldLog || [])].slice(0, SOLD_LOG_MAX); }
  const storageUsed = () => storageUsedOf(Tw.save.storage);
  const storageRoom = (id, n) => !!ITEMS[id].tm || storageUsed() + (ITEMS[id].stack ? (Tw.save.storage[id] ? 0 : 1) : n) <= Tw.save.storageMax;
  const haveCount = id => (Tw.save.storage[id] || 0) + Tw.save.bag.filter(b => b.id === id).length;
  function takeItems(id, n) {
    const s = Math.min(n, Tw.save.storage[id] || 0);
    if (s) { Tw.save.storage[id] -= s; if (Tw.save.storage[id] <= 0) delete Tw.save.storage[id]; n -= s; }
    while (n > 0) { const i = Tw.save.bag.findIndex(b => b.id === id); if (i < 0) break; Tw.save.bag.splice(i, 1); n--; }
  }
  const sellPrice = sellValue;

  // 창고 정렬 (보기만 바뀐다)
  const ITEM_ORDER = Object.keys(ITEMS);
  const STORE_SORTS = L({ kind: '종류순', name: '이름순', count: '많은 순', new: '넣은 순' }, { kind: 'By kind', name: 'By name', count: 'By count', new: 'By added' });
  const byKind = (a, b) => ITEM_ORDER.indexOf(a) - ITEM_ORDER.indexOf(b);
  function storageIds() {
    const ids = Object.keys(Tw.save.storage).filter(k => Tw.save.storage[k] > 0 && ITEMS[k]);
    const mode = Tw.save.storageSort || 'kind';
    if (mode === 'kind') ids.sort(byKind);
    else if (mode === 'name') ids.sort((a, b) => ITEMS[a].n.localeCompare(ITEMS[b].n, 'ko'));
    else if (mode === 'count') ids.sort((a, b) => Tw.save.storage[b] - Tw.save.storage[a] || byKind(a, b));
    return ids;
  }
  // 창고 필터 (도감 아이템 필터와 같은 분류): 1 도구 · 2 지닌 물건 · 3 기술머신 · 4 전용 도구 · 5 메가스톤
  const itemKindNo = id => { const it = ITEMS[id]; return it.tm ? 3 : it.mega ? 5 : it.sig ? 4 : it.held ? 2 : 1; };
  const STORE_FILTERS = [['', L('전체', 'All')], ['1', L('도구', 'Tools')], ['2', L('지닌 물건', 'Held items')]];   // 기술머신·전용 도구·메가스톤은 따로 보관함에 (v0.102 보강)
  const bagCount = id => Tw.save.bag.filter(b => b.id === id).reduce((s, b) => s + b.n, 0);

  // ── 자동 판매: 고른 아이템은 창고에 맡길 때 (맡기기·모두 맡기기·하드모드/로그라이크에서 가져온 아이템) 창고에 넣지 않고 바로 판다 ──
  const autoSells = id => !!(Tw.save.autoSell && Tw.save.autoSell.includes(id));
  // 자동 판매하면서 창고에 남겨 둘 개수 (v0.90): 이만큼까지는 창고에 넣고 넘치는 것만 판다. 기본 0 (모두 판다)
  const AUTO_SELL_KEEP_DEFAULT = 0;
  const autoSellKeep = id => { const v = (Tw.save.autoSellKeep || {})[id]; return v == null ? AUTO_SELL_KEEP_DEFAULT : Math.max(0, Math.floor(+v) || 0); };
  // 지금 맡기면 팔리는지 (가방의 버튼 이름용)
  const autoSellsNow = id => autoSells(id) && (Tw.save.storage[id] || 0) >= autoSellKeep(id);
  // 🐸 전용 도구 보관함 (v0.102 보강): 증표가 많아져서 전용 도구·메가스톤은 창고 목록에서 따로 (창고 칸은 그대로 차지한다)
  //  영입한 포켓몬이 쓸 수 있는 것을 위에, 포켓몬 이름으로도 찾는다
  const isSigBox = id => !!(ITEMS[id] && (ITEMS[id].sig || ITEMS[id].mega));
  function sellStoredAutoSell() {
    for (const id of (Tw.save.autoSell || []).filter(x => ITEMS[x])) {
      const have = Tw.save.storage[id] || 0, keep = autoSellKeep(id);
      if (have > keep) { if (keep) Tw.save.storage[id] = keep; else delete Tw.save.storage[id]; storeDeposit(id, have - keep); }
    }
    Tw.persist();
  }
  let autoSoldMoney = 0, autoSoldTimer = null;
  // 창고에 맡긴다. 자동 판매 아이템이면 대신 판다 (true: 팔았음)
  function storeDeposit(id, n = 1) {
    if (!autoSells(id) || id === 'quest') { storeKeep(id, n); return false; }
    const keepN = Math.min(n, Math.max(0, autoSellKeep(id) - (Tw.save.storage[id] || 0)));   // 남길 개수까지는 창고로
    if (keepN) { storeKeep(id, keepN); n -= keepN; if (!n) return false; }
    const v = sellValue({ id, n });
    Tw.save.money += v; logSale(id, n, v, 'storage');
    autoSoldMoney += v; clearTimeout(autoSoldTimer);
    autoSoldTimer = setTimeout(() => { Tw.tell('autoSold', autoSoldMoney); autoSoldMoney = 0; }, 50);
    return true;
  }
  // 자동 판매 목록에 넣거나 뺀다. 넣었으면 true (저장은 부른 쪽이)
  function flipAutoSell(id) {
    Tw.save.autoSell = (Tw.save.autoSell || []).filter(x => ITEMS[x]);
    if (autoSells(id)) { Tw.save.autoSell = Tw.save.autoSell.filter(x => x !== id); return false; }
    Tw.save.autoSell.push(id);
    return true;
  }

  // 남길 개수를 바꾸면 창고에 넘치는 것은 바로 판다
  function keepAutoSell(id, v) {
    const n = Math.max(0, Math.min(999, Math.floor(+v) || 0));
    Tw.save.autoSellKeep = { ...(Tw.save.autoSellKeep || {}) };
    Tw.save.autoSellKeep[id] = n;
    return n;
  }

  // 특성 바꾸기: 일반 특성은 특성캡슐, 숨겨진 특성은 특성패치를 하나 쓴다
  function takeItem(id) {
    const bi = Tw.save.bag.findIndex(b => b.id === id);
    if (bi >= 0) Tw.save.bag.splice(bi, 1); else { Tw.save.storage[id]--; if (Tw.save.storage[id] <= 0) delete Tw.save.storage[id]; }
  }

  Object.assign(Tw, {
    bagSlots, bagAdd, storeKeep, storeAdd, SOLD_LOG_MAX, logSale, storageUsed, storageRoom, haveCount, takeItems, sellPrice, STORE_SORTS, byKind,
    storageIds, itemKindNo, STORE_FILTERS, bagCount, autoSells, autoSellKeep, autoSellsNow, isSigBox, sellStoredAutoSell, storeDeposit, takeItem,
    flipAutoSell, keepAutoSell,
  });
})(EX.town);
