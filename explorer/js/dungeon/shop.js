// 던전: 켈리몬 가게와 말 걸기
'use strict';

(Dn => {
  function talkNpc(npc) {
    if (npc.shopkeeper) { Dn.tell('keeper'); return; }
    if (npc.storeman) { Dn.restMenu(); return; }
    if (!npc.mission) return;
    Dn.D.mons = Dn.D.mons.filter(m => m !== npc);
    npc.dead = true; npc.deadAt = Dn.now() + 600; Dn.D.corpses.push(npc);
    if (npc.friend) {   // 친구 구조: 그 자리에서 바로 완료 (보상 확정, 게시판 구조는 서버에 바로 알림)
      Dn.log(L(`쓰러져 있던 친구의 ${jo(spName(npc.sp), '을')} 구조했다!`, `Rescued your friend's fainted ${spName(npc.sp)}!`), Dn.now());
      if (!Dn.run.done.includes(npc.mission)) Dn.run.done.push(npc.mission);
      Dn.setFace('Happy', 3000);
      const res = Game.rescueNow(npc.mission);
      Dn.D.prompts.push(() => { Dn.stopAuto(); Game.rescueDialog(res); });
      return;
    }
    Dn.log(L(`${jo(spName(npc.sp), '을')} 구조했다! 의뢰인이 탈출 배지로 마을에 돌아갔다.`, `Rescued ${spName(npc.sp)}! The client returned to town with an escape badge.`), Dn.now());
    Dn.missionDone(npc.mission, L(`${spName(npc.sp)} 구조 완료!`, `${spName(npc.sp)} rescued!`));
  }

  function makeShop(freeRooms) {
    const cand = freeRooms.filter(i => Dn.D.rooms[i].w >= 4 && Dn.D.rooms[i].h >= 4);
    if (!cand.length) return;
    const ri = cand[rand(cand.length)];
    freeRooms.splice(freeRooms.indexOf(ri), 1);
    const R = Dn.D.rooms[ri];
    const aw = Math.min(3, R.w - 1), ah = Math.min(2, R.h - 1);
    const ax = R.x + rint(0, R.w - aw), ay = R.y + rint(0, R.h - ah);
    const tiles = new Set();
    for (let y = ay; y < ay + ah; y++) for (let x = ax; x < ax + aw; x++) tiles.add(Dn.idx(x, y));
    // 상인은 진열대 바로 옆. 방 입구(통로와 맞닿은 칸) 앞은 피한다 (길을 막아 갇히지 않게)
    const inRoom = (x, y) => x >= R.x && x < R.x + R.w && y >= R.y && y < R.y + R.h;
    const atDoor = (x, y) => DIRS.some(([dx, dy]) => !inRoom(x + dx, y + dy) && Dn.inb(x + dx, y + dy) && Dn.floorAt(x + dx, y + dy));
    let keeperPos = null;
    for (let y = ay - 1; y <= ay + ah && !keeperPos; y++) for (let x = ax - 1; x <= ax + aw; x++) {
      if (inRoom(x, y) && !tiles.has(Dn.idx(x, y)) && !atDoor(x, y)) { keeperPos = { x, y }; break; }
    }
    if (!keeperPos) return;
    Dn.D.shop = { tiles, room: ri };
    // 마을 상점과 같은 등급. 보물·부활씨는 가끔 한 칸
    const G = EX.systems.loot, act = Dn.D.act, stock = G.wares(act).concat(G.held(act).filter(() => Math.random() < G.T().shop.kecleon.held), G.tms(act).filter(() => Math.random() < G.T().shop.kecleon.tm)), special = G.specials(act, Math.random);
    for (const i of tiles) {
      const id = special.shift() || pick(stock);
      Dn.D.items.push({ x: i % Dn.D.w, y: (i / Dn.D.w) | 0, id, n: ITEMS[id].stack ? 5 : 1, price: shopPrice(id) });
    }
    const k = makeCreature(KECLEON, keeperLv());
    k.npc = true; k.shopkeeper = true; k.x = keeperPos.x; k.y = keeperPos.y;
    Sprites.load(KECLEON);
    Dn.D.mons.push(k);
  }

  const keeperLv = () => Math.min(KEEPER_LV, MAX_LEVEL);
  // ── 도둑질: 상점 켈리몬이 화를 낸다 ──
  function makeAngry(k) {
    Object.assign(k, { npc: false, shopkeeper: false, letPass: false, enemy: true, thief: true, keeper: EX.systems.growth.boss(k.lv, false).hp, napping: false });
    recalc(k); k.hp = k.maxhp;
    k.target = { x: Dn.P().x, y: Dn.P().y };
  }
  function spawnAngryKecleon(pos) {
    const c = makeCreature(KECLEON, keeperLv());
    c.x = pos.x; c.y = pos.y; c.dir = rand(8);
    makeAngry(c);
    Dn.D.mons.push(c);
    return c;
  }
  function becomeThief(how) {
    if (Dn.D.thief) return;
    Dn.D.thief = true;
    Dn.stopAuto();
    const k = Dn.D.mons.find(m => m.shopkeeper);
    if (k) makeAngry(k);
    // 남은 진열품은 이제 공짜로 주울 수 있다
    for (const it of Dn.D.items) if (it.price) delete it.price;
    Dn.setFace('Surprised', 2500);
    Dn.log(how === 'attack' ? L('켈리몬에게 덤벼들었다!', 'You attacked Kecleon!') : L('물건을 훔쳤다!', 'You stole an item!'), Dn.now());
    Dn.log(L('켈리몬: "도둑이야!! 놓치지 않겠다!"', 'Kecleon: "Thief!! You won\'t get away!"'), Dn.now() + 300);
    Dn.log(L('다음 층으로 갈 때까지 켈리몬들이 쫓아온다!', 'Kecleon will chase you until you reach the next floor!'), Dn.now() + 600);
    Dn.floorMusic();
    return k;
  }
  // 상점 켈리몬을 공격한다: 그 턴에 켈리몬은 움직이지 못한다
  function attackKeeper() {
    const k = becomeThief('attack');
    if (k) k.skipTurn = (k.skipTurn || 0) + 1;
    Dn.act({ t: 'attack' });
  }

  const haggle = (v, up) => Math.max(1, Math.floor(v * (1 + (up ? 1 : -1) * Dn.sm(Dn.P(), 'deal'))));   // 흥정하기
  const dungeonSell = b => haggle(sellValue(b), true);
  // 진열품을 산다
  function buyWare(it, cost) {
    const info = ITEMS[it.id];
    Game.save.money -= cost; EX.systems.floorGot.money(Game.save, -cost);
    Dn.run.money = Math.max(0, Dn.run.money - cost);   // 이번 탐험에서 주운 돈부터 쓴다 (쓰러졌을 때 원래 가진 돈을 잃지 않게)
    Dn.D.items = Dn.D.items.filter(i => i !== it);
    Dn.addToBag(it.id, it.n);
    Dn.log(L(`${jo(info.n, '을')} ₽${cost}에 샀다. "감사합니다!"`, `Bought ${info.n} for ₽${cost}. "Thank you!"`), Dn.now());
  }
  // 진열품을 훔친다
  function stealWare(it) {
    const info = ITEMS[it.id];
    Dn.D.items = Dn.D.items.filter(i => i !== it);
    Dn.addToBag(it.id, it.n);
    becomeThief('steal');
    Dn.log(L(`${jo(info.n, '을')} 손에 넣었다.`, `Got ${info.n}.`), Dn.now());
  }

  // 켈리몬과 자리를 바꾼다 (좁은 곳에서 길을 막고 있을 때)
  function swapKeeper() {
    const k = Dn.D.mons.find(m => m.shopkeeper); if (!k) return;
    k.letPass = true; Dn.act({ t: 'move', dir: Dn.P().dir }); k.letPass = false;   // 방금 말을 건 방향으로 한 칸 (켈리몬과 자리를 바꾼다)
  }
  // 가방의 고른 칸을 판다
  function sellItems(idx, sum) {
    for (const i of idx.slice().sort((a, b) => b - a)) {
      const b = Dn.run.bag[i], v = dungeonSell(b);
      Dn.run.bag.splice(i, 1); Game.save.money += v; EX.systems.floorGot.money(Game.save, v); EX.systems.floorGot.sold(Game.save, b.id, b.n);
      Game.logSale(b.id, b.n, v, 'bag');
    }
    Sound.play('money');
    Dn.log(L(`${idx.length}개를 ₽${sum}에 팔았다.`, `Sold ${idx.length} for ₽${sum}.`), Dn.now());
  }

  Object.assign(Dn, { talkNpc, makeShop, spawnAngryKecleon, keeperLv, attackKeeper, haggle, dungeonSell, buyWare, stealWare, swapKeeper, sellItems });
})(EX.dungeon);
