// 거점: 하루가 바뀔 때의 가게와 의뢰
'use strict';

(Tw => {
  // 이미 들어가 본 던전은 열리는 순서가 바뀌어도 계속 열려 있다
  // (2회차부터는 퀘스트가 다시 연다). 엔딩 던전이 여는 던전은 엔딩을 한 번 보면 회차를 넘겨도 열려 있다
  const reqDone = id => !!Tw.save.cleared[id] || (id === EX.data.story.ending && Tw.Partner.ended(Tw.save));
  const unlocked = dg => !!Tw.save.cleared[dg.id] || (!!Tw.save.best[dg.id] && EX.systems.loops.no(Tw.save) === 1) || (dg.req ? reqDone(dg.req) : EX.systems.quests.opened(Tw.save, dg.id));
  // 잠긴 던전을 열려면 클리어해야 하는 던전. 처음부터 열려 있으면 null
  const lockedBy = dg => dungeonById(dg.req || EX.systems.quests.before(dg.id)) || null;

  function refreshDay() {
    rollShop();
    const board = [];
    Tw.save.missions.board = board;   // 만드는 동안에도 게시판에 있어야 상자 보상이 하나만 붙는다
    for (let i = 0; i < boardSize(); i++) { const m = genMission(); if (m) board.push(m); }   // 탐험대 등급에 따라 의뢰 수가 다르다
  }
  // 마을 상점 진열: 하루에 한 번, 또는 돈을 내고 새로고침
  function rollShop() {
    // 늘 있는 물건(SHOP_FIXED)은 진열 위에 따로 보여준다. 여기서는 날마다 바뀌는 칸 (수는 탐험대 랭크에 따라)
    // 등급마다 바닥에 나오기 시작하는 막부터 (js/systems/loot.js)
    const G = EX.systems.loot, act = G.townAct(Tw.save), some = (list, n) => list.sort(() => Math.random() - 0.5).slice(0, n), S = G.shelf(Tw.rankLv());
    const stock = some(G.wares(act).filter(i => !SHOP_FIXED.includes(i)), S.slots), held = some(G.held(act), S.held);
    // 구미: 날마다 몇 가지 (무지개구미는 가끔)
    const gum = [...PLAIN_GUMMIES.slice().sort(() => Math.random() - 0.5).slice(0, EX.data.balance.iq.shopN), ...(Math.random() < EX.data.balance.iq.shopWonder ? [WONDER_GUMMY] : [])];
    Tw.save.shop = [...stock, ...held, ...G.specials(act, Math.random, TM_FIXED), ...gum];
    rollTms();
    Tw.save.shopBought = {};
  }
  // 기술머신 상점: 고른 분류(변화·물리·특수)가 있으면 그 분류에서만
  function rollTms() { const G = EX.systems.loot; Tw.save.shopTm = G.tmWares(SHOP_TM_CAT[Tw.save.tmFocus], G.shelf(Tw.rankLv()).tms, Math.random); }
  const SHOP_TM_CAT = { status: 1, phys: 2, spec: 3 };   // 분류 → 기술 분류 번호
  // 오늘의 진열에서 이 물건을 몇 번 더 살 수 있나 (늘 파는 물건은 제한 없음)
  const shopLeft = id => shopFixedFor(Tw.save).includes(id) || TM_FIXED.includes(id) ? Infinity : ((Tw.save.shopBought || {})[id] ? 0 : 1);

  // 게시판에서 고른 "자주 뜨는 지역": 새 의뢰의 30~50%쯤이 그 던전에서 (MISSION_FOCUS_RATE, v0.69에 50% → 40%)
  // 받을 수 있는 임무 수·게시판 의뢰 수: 탐험대 등급에 따라 (js/defs.js RANK_MISSION_MAX, RANK_BOARD, v0.91)
  const MISSION_FOCUS_RATE = 0.4;
  const missionMax = () => RANK_MISSION_MAX[Tw.rankLv()], boardSize = () => RANK_BOARD[Tw.rankLv()];
  const focusDungeon = () => { const d = Tw.save.missionFocus && dungeonById(Tw.save.missionFocus); return d && d.mode === 'normal' && unlocked(d) ? d : null; };
  function genMission() {
    const dgs = DUNGEONS.filter(d => d.mode === 'normal' && !d.endless && unlocked(d));
    const fd = focusDungeon();
    const dg = fd && Math.random() < MISSION_FOCUS_RATE ? fd : pick(dgs);
    const tier = dungeonTier(dg);
    let floor = rint(Math.min(2, dg.floors - 1), Math.max(1, dg.floors - 1));
    while (floor > 1 && isBossFloor(dg, floor)) floor--;
    const kind = pick(['rescue', 'outlaw', 'find']);
    const ids = SPECIES_IDS.filter(id => !DATA.species[id].lg);
    const client = +pick(ids);
    const prog = (floor - 1) / Math.max(1, dg.floors - 1);
    const lvl = Math.round(dg.lv[0] + (dg.lv[1] - dg.lv[0]) * prog);
    const rk = Tw.rankLv();
    const reward = Math.round((80 + floor * 35) * (1 + tier * 0.8) * MISSION_MONEY_MUL * (1 + 0.05 * rk) / 20) * 10;   // 탐험대 등급마다 +5%
    const m = { id: Date.now() + '' + rand(1e6), dungeon: dg.id, floor, kind, client, reward, lv: Math.min(MAX_LEVEL, lvl + 3) };
    const G = EX.systems.loot;
    if (kind === 'outlaw') m.reward = Math.round(m.reward * G.T().outlaw.money / 10) * 10;
    if (Math.random() < rankStarRate(rk)) { m.star = true; m.reward *= 2; }   // ★우대 의뢰 (골드 랭크부터): 돈 2배, 보물 하나, 포인트 2배
    const item = G.mission(kind, m.star, G.dungeonAct(dg), Math.random); if (item) m.item = item;
    const box = EX.systems.chests.mail(Tw.save, dg, Math.random); if (box) m.box = box;   // 보물 상자 보상
    const mat = EX.systems.talents.drop(Tw.save, m.star ? 'star' : 'mail', lvl, Math.random); if (mat) m.mat = mat;   // 특훈 재료
    if (kind === 'outlaw') {
      // 그 층에 실제로 나오는 포켓몬 중에서 (컨셉 포켓몬 + 타입에 맞는 포켓몬)
      const fc = Dungeon.floorCandidates(dg, floor);
      const cand = [...new Set([...fc.concept, ...fc.cand.map(o => o.id)])].filter(id => !DATA.species[id].lg);
      m.target = +pick(cand.length ? cand : ids);
    }
    return m;
  }
  // 임무 정렬: 받은 순서(그대로) / 층수 (던전 → 층 순서)
  const dgOrder = id => DUNGEONS.findIndex(d => d.id === id);
  const sortMissions = list => Tw.save.missionSort === 'floor' ? list.slice().sort((a, b) => dgOrder(a.dungeon) - dgOrder(b.dungeon) || a.floor - b.floor) : list;
  const rewardText = m => m.kind === 'sos' ? L(`₽${m.reward} + 구조 보답(무작위 아이템·돈)${m.online ? '' : ' + A-OK 코드'}`, `₽${m.reward} + rescue reward (random items/money)${m.online ? '' : ' + A-OK code'}`) : `₽${m.reward}${m.item ? ` + ${ITEMS[m.item].icon}${ITEMS[m.item].n}` : ''}${m.box ? ` + ${ITEMS[m.box].icon}${ITEMS[m.box].n}` : ''}${m.mat ? ` + ${ITEMS[m.mat.id].icon}${ITEMS[m.mat.id].n} ×${m.mat.n}` : ''}`;

  Object.assign(Tw, { genMission, unlocked, lockedBy, refreshDay, rollShop, rollTms, shopLeft, missionMax, dgOrder, sortMissions, rewardText });
})(EX.town);
