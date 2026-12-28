// 거점: 화면 바꾸기, 게임 띄우기, 마을에 들어설 때의 일
'use strict';

(Tw => {

  // 세이브를 읽어 들인다
  function loadGame() {
    Tw.save = Tw.load();
    if (Tw.save) Tw.fitFloors(Tw.save);
    if (Tiles.CUSTOM && Tw.save && Tw.save.settings.useTileset === true) Tiles.probe();   // 타일셋을 켠 경우만 미리 확인 (끄면 tiles/ 요청도 하지 않는다)
    if (Tw.save && !Tw.newerSave) Tw.persist();
  }
  // 플레이 시간을 더한다 (창이 보이는 동안만 부른다)
  function tickPlay(dt) { if (Tw.save) Tw.save.playSec = (Tw.save.playSec || 0) + dt; }
  // 새 세이브로 시작한다
  function startGame(s) { Tw.save = s; Tw.refreshDay(); Tw.persist(); }

  // ───────────────────────── 마을 ─────────────────────────
  // 창고에 남아 있는 자동 판매 아이템을 한 번 판다 (v0.72 이전에 '남겨 둔다'를 골랐거나 다른 길로 들어온 것. 그 뒤로 직접 산 물건은 남긴다)
  function sweepAutoSell() {
    if (Tw.save.autoSellV72) return;
    Tw.save.autoSellV72 = true;
    for (const id of Tw.save.autoSell || []) { const n = Tw.save.storage[id] || 0; if (n > 0 && ITEMS[id]) { delete Tw.save.storage[id]; Tw.storeDeposit(id, n); } }
  }
  // 모든 탐험대에게 주는 선물 (js/defs.js GLOBAL_GIFTS)
  // 받지 않은 선물을 창고와 지갑에 넣고, 받은 선물의 줄을 돌려준다
  function takeGlobalGifts() {
    const got = Tw.save.giftsGot = Tw.save.giftsGot || [], today = Progress.today();
    const list = GLOBAL_GIFTS.filter(g => !got.includes(g.id) && today <= g.until);
    if (!list.length) return list;
    for (const g of list) {
      got.push(g.id);
      for (const [id, n] of g.items) if (ITEMS[id]) Tw.storeKeep(id, n);
      if (g.money) Tw.save.money += g.money;
    }
    Tw.persist();
    return list;
  }
  // 고른 종을 파트너로: 이미 데리고 있으면 그 동료가, 아니면 리더와 같은 레벨로 새로
  function takePartner(sp) { const hero = Tw.Partner.hero(Tw.save), own = Tw.Roster.best(Tw.save, sp); if (own) Tw.Partner.pair(Tw.save, own.id, Tw.PARTY_MAX); else Tw.Partner.join(Tw.save, sp, hero.lv); Tw.persist(); }
  // 마을에 들어설 때: 밀린 기록을 저장하고, 비어 있는 가게와 게시판을 채운다
  function settleTown() {
    if (Progress.check().length) Tw.persist();
    if (!Tw.save.shop.length || !Tw.save.missions.board.length) Tw.refreshDay();
    else if (!Tw.save.shopTm.length) Tw.rollTms();   // 3막 전이라 비어 있던 옛 진열
  }

  Object.assign(Tw, { loadGame, tickPlay, startGame, sweepAutoSell, takeGlobalGifts, takePartner, settleTown });
})(EX.town);
