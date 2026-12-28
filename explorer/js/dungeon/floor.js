// 던전: 새 층에 들어서기
'use strict';

(Dn => {
  // 이로치 판정 (v0.102 보강): 층마다 정해 둔 씨앗으로 n번째로 나오는 적의 이로치 여부가 정해진다.
  //  씨앗은 이어하기 기록(save.run)에 남아서, 새로고침해 층을 다시 시작해도 같은 순서의 적은 같은 결과 (보스방 등에서 새로고침으로 이로치를 다시 뽑지 못하게)
  function shinyRand() {
    const sd = Dn.run.shinySeed; if (!sd) return Math.random();
    let t = (sd.seed + 0x6D2B79F5 * (++Dn.run.shinyN)) | 0;
    t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  const filled = n => EX.rules.floors.filled(n, Dn.D.dg);   // 작은 층에는 적·물건·함정이 적다
  // 보통 층: 리더의 자리, 계단, 가게, 몬스터하우스, 함정, 물건, 처음 적
  function layRooms(p, lvl, pool, dg) {
    const startRoom = rand(Dn.D.rooms.length);
    const sp = Dn.randomRoomTile({ room: startRoom });
    settle(p); p.x = sp.x; p.y = sp.y; p.dir = 0;
    // 계단
    // 계단은 원작처럼 어느 방에나 (처음 들어선 방도, v0.102 보강: 예전에는 첫 방에는 절대 없었다). 발밑에는 두지 않는다
    const sroom = rand(Dn.D.rooms.length);
    for (let k = 0; k < 20; k++) { Dn.D.stairs = Dn.randomRoomTile({ room: sroom, noItem: true }); if (!(Dn.D.stairs.x === p.x && Dn.D.stairs.y === p.y)) break; }
    const freeRooms = Dn.D.rooms.map((_, i) => i).filter(i => i !== startRoom && i !== sroom);
    if (lvl >= FEATURE_LV.shop && Math.random() < SHOP_CHANCE) Dn.makeShop(freeRooms);
    // 몬스터하우스: 보통은 한 층에 하나까지. 하드모드는 2층부터 더 자주, 여러 개
    const houseN = () => {
      if (Dn.D.rule === 'house') return 1;   // 끝없는 던전 규칙: 몬스터하우스
      if (!Dn.run.hard) return lvl >= FEATURE_LV.house && Math.random() < HOUSE_CHANCE ? 1 : 0;
      if (Dn.run.floor < 2 || Math.random() >= HARD_HOUSE.first) return 0;
      let n = 1; while (n < HARD_HOUSE.max && Math.random() < HARD_HOUSE.more) n++;
      return n;
    };
    for (let h = houseN(); h > 0 && freeRooms.length; h--) {
      const room = freeRooms.splice(rand(freeRooms.length), 1)[0];
      Dn.D.houses.push({ room, triggered: false });
      for (let i = rint(3, 6); i > 0; i--) { const t = Dn.randomRoomTile({ room, noItem: true }); if (t) { const id = Dn.floorDrop(true); Dn.D.items.push(id ? { ...t, id, n: 1 } : { ...t, money: moneyPile(lvl) }); } }   // 몬스터 하우스도 청정의 탑·오늘의 도전에서는 돈 대신 아이템 (v1.13)
    }
    if (lvl >= FEATURE_LV.trap) {
      const kinds = Object.keys(TRAPS);
      for (let i = filled((rint(2, 4) + Math.floor(lvl / 25)) * (Dn.D.rule === 'trap' ? 2 : 1)); i > 0; i--) {   // 끝없는 던전 규칙 '함정 지대': 2배
        const t = Dn.randomRoomTile({ noItem: true, far: 3 });
        // 복도와 붙은 칸(방 출입구 옆)에는 만들지 않는다
        if (t && !Dn.nearCorridor(t.x, t.y, 2)) { const kind = weighted(kinds.map(k => [k, TRAP_W[k] || 1])); Dn.D.traps.push({ ...t, kind, seen: TRAP_VISIBLE.includes(kind) }); }
      }
    }
    if (Math.random() < RESET_EXTRA) {   // 능력 리셋 발판 하나 더 (떨어진 능력을 되돌리러 찾아갈 수 있게)
      const t = Dn.randomRoomTile({ noItem: true, far: 3 });
      if (t && !Dn.nearCorridor(t.x, t.y, 2)) Dn.D.traps.push({ ...t, kind: 'reset', seen: true });
    }
    // 아이템 / 돈
    // 청정의 탑·오늘의 도전 (v0.102 보강): 돈 무더기 대신 아이템 (아이템 2~4 + 돈 무더기 2~4 → 아이템 4~8), 돈으로 바뀌는 몫도 아이템으로
    const pureDg = Dn.itemDg(), nMoney = pureDg ? 0 : filled(rint(...EX.data.balance.floorMoney));
    const nItems = filled(rint(ITEMS_PER_FLOOR[0], ITEMS_PER_FLOOR[1]) + (pureDg ? rint(2, 4) : 0));
    for (let i = 0; i < nItems; i++) { const t = Dn.randomRoomTile({ noItem: true }); if (t) { const id = Dn.floorDrop(); Dn.D.items.push(id ? { ...t, id, n: 1 } : { ...t, money: moneyPile(lvl) }); } }
    if (dg.endless) for (let i = Dn.D.rule === 'gummy' ? 3 : 1; i > 0; i--) { const t = Dn.randomRoomTile({ noItem: true }); if (t) Dn.D.items.push({ ...t, id: pick(PLAIN_GUMMIES), n: 1 }); }   // 끝없는 던전: 층마다 구미 (규칙 '구미 풍년'이면 3개)
    Dn.D.items.forEach(it => { if (it.id && ITEMS[it.id].stack) it.n = rint(3, 9); });
    const piece = !pureDg && EX.systems.talents.drop(Game.save, 'floor', lvl, Math.random), spot = piece && Dn.randomRoomTile({ noItem: true }); if (spot) Dn.D.items.push({ ...spot, ...piece });   // 특훈 재료
    for (let i = 0; i < nMoney; i++) { const t = Dn.randomRoomTile({ noItem: true }); if (t) Dn.D.items.push({ ...t, money: moneyPile(lvl) }); }
    // 적
    Dn.computeVis();
    const nEn = Dn.D.rule === 'many' ? Math.min(15, Math.round((rint(4, 6) + Math.floor(Dn.run.floor / 3)) * 1.5)) : Math.min(10, rint(4, 6) + Math.floor(Dn.run.floor / 3));   // 끝없는 던전 규칙: 적 1.5배
    for (let i = filled(nEn); i > 0; i--) {
      const t = Dn.randomRoomTile({ far: 5 }); if (!t) continue;
      const e = Dn.spawnEnemy(t);
      if (Math.random() < Dn.NAP_CHANCE) { e.napping = true; e.status = 'slp'; e.statusT = 99999; }   // 가끔 제자리에서 자고 있다
    }
  }
  // 아무것도 놓이지 않은 층
  const blankFloor = (m, dg) => ({ ...m, explored: new Uint8Array(m.w * m.h), visible: new Uint8Array(m.w * m.h), items: [], mons: [], corpses: [], popups: [], fx: [],
    prompts: [], learnQueue: [], delayed: [], traps: [], shop: null, houses: [], seq: 0, turn: 0, spawnT: Dn.run.hard ? 20 : 40, auto: null, ignore: new Set(), regen: 0, dg, learnFrom: (Dn.run.learnFrom = Dn.run.learnFrom ?? Math.min(START_LEVEL, Dn.run.p.lv)) });   // learnFrom: 처음 층의 레벨 (끝없는 던전은 Lv1부터)
  // 새 층에 들어서는 리더의 움직임과 능력 변화를 비운다
  function settle(p) {
    p.dir = 4; p.tween = null; p.act = null; p.stages = p.stages || {};
    Dn.effectReset(p); p.charging = null; p.rampage = null; p.recharge = false; p.boundT = 0; p.chain = null; p.struck = new Set(); p.lastActSeq = p.lastHurtSeq = 0;
  }
  function newFloor() {
    for (const c of [Dn.run.p, ...(Dn.run.party || [])]) if (c.gim) { if (Dn.D) Dn.GM.stop(c, Dn.gimGame, Dn.now(), true); else { c.gim = null; c.big = 0; } }   // 배틀 기믹은 층을 넘어가면 풀린다
    Dn.untransform(Dn.run.p); (Dn.run.party || []).forEach(Dn.untransform);   // 괴짜: 지난 층의 변신을 푼다 (이 층에서 처음 만나는 적으로 다시)
    for (const c of [Dn.run.p, ...(Dn.run.party || [])]) EX.systems.change.reset(c);   // 능력 변화와 급소 집중은 층을 옮기면 풀린다 (원작)
    if (Dn.run.rest) { Dn.restFloor(); return; }
    if (!Dn.run.shinySeed || Dn.run.shinySeed.floor !== Dn.run.floor) Dn.run.shinySeed = { floor: Dn.run.floor, seed: (Math.random() * 4294967296) >>> 0 };
    Dn.run.shinyN = 0;
    Dn.run.p.partners = dungeonById(Dn.run.dungeon).pure ? -1 : (Dn.run.party || []).length;   // 혼자 탐험 보정 (afterPlayer와 같게). 청정의 탑은 보정 없음
    const dg = Dn.endlessFloorDg(dungeonById(Dn.run.dungeon));   // 끝없는 던전: 층마다 다른 던전의 풍경·타입
    const bossFloor = isBossFloor(dg, Dn.run.floor) && Dn.run.bossDone !== Dn.run.floor;   // 이미 쓰러뜨린 보스 층을 이어서 하면 보스 없이 (새로고침으로 보스를 다시 잡지 못하게)
    if (bossFloor) Sound.boss(); else Sound.dungeon(dg);
    Progress.seedFloor(Dn.run);   // 오늘의 도전: 날짜+층으로 맵 고정
    const m = bossFloor ? Dn.genBossMap() : Dn.genMap(dg);
    Dn.D = blankFloor(m, dg);
    const { pool, lvl } = Dn.makePool(dg, Dn.run.floor);
    Dn.D.pool = pool; Dn.D.lvl = Dn.run.hard ? Dn.run.hardLv : lvl;
    Dn.D.act = EX.systems.loot.act(dg, Dn.run.floor, Dn.run.hard);   // 물건의 등급을 정하는 막
    Dn.D.weather = rollWeather(dg); CUR_WEATHER = Dn.D.weather; Dn.D.baseWeather = Dn.D.weather; Dn.D.wxLock = null;
    Dn.D.rule = dg.endless ? endlessRule(Dn.run, Dn.run.floor) : null;   // 끝없는 던전: 10층마다 바뀌는 특수 규칙
    if (Dn.D.rule === 'storm') { Dn.D.weather = pick(['hsand', 'hail', 'hfog']); CUR_WEATHER = Dn.D.weather; Dn.D.baseWeather = Dn.D.weather; }   // 거친 날씨
    // 끝없는 던전: 영양제·구미로 올린 능력치는 레벨에 비례, 던전에서 먹은 구미는 그 탐험 동안만 (v1.05)
    for (const c of [Dn.run.p, ...(Dn.run.party || [])]) if (c) {
      if (dg.endless) { const k = c.mon || c.sp, ch = Dn.monOf(c); c.boost = (ch && ch.boost) || null; c.scaleBoost = true; c.eBoost = (Dn.run.eb && Dn.run.eb[k]) || null; recalc(c); }
      else if (c.eBoost || c.scaleBoost) { c.eBoost = null; c.scaleBoost = false; recalc(c); }
    }
    Dn.D.terrain = null; CUR_TERRAIN = null; Dn.D.terByParty = false;   // 필드는 층마다 처음엔 없다
    pool.forEach(id => Sprites.load(id));
    // 탐험대가 바뀔 수 있는 모습(메가진화·폼체인지)의 그림도 미리 받아 둔다
    for (const c of [Dn.run.p, ...(Dn.run.party || [])]) if (c && FORMS_OF[c.sp]) for (const f of FORMS_OF[c.sp]) if (!formsOfKind(c.sp, 'select').includes(f) || f === c.selForm) Sprites.load(f, c.shiny);
    // 플레이어
    const p = Dn.run.p;
    Dn.D.player = p;
    p.noSleep = false;   // 유루열매는 그 층에서만 (랑사열매도)
    Dn.loadAllSkills();   // 시야를 처음 재기 전에: 스킬·재능이 듣지 않는 던전(오늘의 도전, 청정의 탑)에서 넓은 시야가 새지 않게
    if (bossFloor) {
      settle(p);
      Dn.setupBossFloor(dg, p);
      Dn.computeVis();
    } else {
    layRooms(p, Dn.D.lvl, pool, dg);
    }
    if (!bossFloor) Dn.placeLiquid(dg);
    placeAllies(p);
    // 임무 대상 (하드모드는 임무 없음)
    if (dg.mode === 'normal' && !Dn.run.hard) {
      Dn.ensureMissionTargets();
    }
    Dn.tell('map');
    Dn.computeVis();
    const fname = `${dg.n} ${Dn.run.floor}F`;
    Dn.log(`— ${fname} —`, Dn.now());
    Dn.loadAllSkills(); const fx = {}; for (const c of Dn.teamAll()) Dn.skillAt('floor', c, fx);
    const here = dg.mode === 'normal' && !Dn.run.hard ? Game.save.missions.accepted.filter(ms => ms.dungeon === dg.id && ms.floor === Dn.run.floor && !Dn.run.done.includes(ms.id)) : [];
    if (here.length) { Dn.log(L(`📜 이 층에 임무 대상이 있다! (${here.length}개, J로 확인)`, `📜 A mission target is on this floor! (${here.length}, check with J)`), Dn.now()); Sound.play('mission', Dn.now() + 500); Dn.D.prompts.push(() => { Dn.stopAuto(); Dn.tell('missions', here); }); }   // 메시지만으로는 놓치기 쉬워서 알림 창도 (v0.84)
    if (Dn.D.weather) Dn.log(`${L('날씨', 'Weather')}: ${WEATHERS[Dn.D.weather].icon} ${WEATHERS[Dn.D.weather].n}`, Dn.now());   // 설명은 가이드·던전 정보에
    if (dg.look) Dn.log(`🗺 ${dg.lookN}`, Dn.now());
    if (Dn.D.rule) Dn.log(`♾ ${L('규칙', 'Rule')}: ${ENDLESS_RULES[Dn.D.rule].icon} ${ENDLESS_RULES[Dn.D.rule].n}`, Dn.now());
    Dn.tell('floor', fname + (Dn.D.weather ? `\n${WEATHERS[Dn.D.weather].icon} ${WEATHERS[Dn.D.weather].n}` : '') + (Dn.D.rule ? `\n${ENDLESS_RULES[Dn.D.rule].icon} ${ENDLESS_RULES[Dn.D.rule].n}` : ''));
    Dn.run.turnsOnFloor = 0;
    Dn.floorStartAbility(p);
    // 동료도 층마다 전투 모습을 초기화하고, 돌핀맨은 계단을 내려간 뒤로 마이티폼
    for (const a of Dn.D.mons) if (a.ally && a.hp > 0) Dn.floorStartAbility(a);   // 동료도 날씨 특성·다운로드 등
    Dn.setFace('Determined', 1800);
    if (Dn.run.bossDone === Dn.run.floor && Dn.finaleHere()) Dn.D.prompts.push(Dn.finale);   // 이긴 뒤 장면을 보다가 새로고침했다
    else if (Dn.D.boss) Dn.D.prompts.push(Dn.bossIntro); else Dn.partnerSay('floor', Dn.now() + 1500);   // 층 이름이 걷힌 뒤
    Game.saveRunSnapshot(Dn.run);
    Dn.tell('party');
  }

  // 동료를 리더 근처 빈 칸에 세운다 (층에 들어설 때)
  function placeAllies(p) {
    for (const a of Dn.run.party || []) {
      if (a.fainted || a.hp <= 0) continue;
      const spot = Dn.bfs(p.x, p.y, (x, y) => (x !== p.x || y !== p.y) && !Dn.creatureAt(x, y), { max: 400 });
      if (!spot) continue;
      standAlly(a, spot, p.dir);
    }
  }
  function standAlly(a, spot, dir) {
    a.x = spot.x; a.y = spot.y; a.dir = dir; a.tween = null; a.act = null; a.dead = false;
    a.stages = a.stages || {};
    Dn.effectReset(a); a.charging = null; a.rampage = null; a.recharge = false; a.boundT = 0; a.struck = new Set(); a.target = null;
    Dn.D.mons.push(a); Sprites.load(looksOf(a), a.shiny);
  }
  // 새 동료가 층 도중에 합류한다: 쓰러졌던 자리에, 막혔으면 리더에게서 가장 가까운 빈 칸에
  function joinTeam(a, c) {
    const p = Dn.P(), free = Dn.passable(a, c.x, c.y) && !Dn.creatureAt(c.x, c.y), spot = free ? c : Dn.bfs(p.x, p.y, (x, y) => (x !== p.x || y !== p.y) && !Dn.creatureAt(x, y), { max: 400 });
    Dn.run.party = [...(Dn.run.party || []), a];
    Dn.loadSkills(a);
    if (spot) { standAlly(a, spot, c.dir); Dn.floorStartAbility(a); }
    Dn.tell('party');
  }

  Object.assign(Dn, { blankFloor, settle, placeAllies, shinyRand, newFloor, joinTeam });
})(EX.dungeon);
