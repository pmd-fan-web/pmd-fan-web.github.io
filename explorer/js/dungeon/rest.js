// 던전: 쉼터 (긴 던전의 3분의 2 지점). 적 없는 고정 방에서 회복하고, 캥카에게 말을 걸면 창고를 쓴다. run.rest 가 켜져 있는 동안이 쉼터이고, 층의 번호는 막 지나온 층
'use strict';

(Dn => {
  const KEEPER = 115;   // 캥카 (원작 거점의 창고지기)

  function restFloor() {
    const run = Dn.run, dg = dungeonById(run.dungeon), p = run.p, S = Game.save;
    Sound.dungeon(dg);
    Dn.D = Dn.blankFloor(Dn.oneRoom(25, 19, { x: 7, y: 5, w: 11, h: 9 }), dg); Dn.D.noSpawn = true; Dn.D.pool = []; Dn.D.lvl = 1; Dn.D.act = EX.systems.loot.act(dg, run.floor, false);
    CUR_WEATHER = Dn.D.weather = Dn.D.baseWeather = null; CUR_TERRAIN = null;
    const R = Dn.D.rooms[0], cx = R.x + Math.floor(R.w / 2);
    for (const c of [p, ...(run.party || [])]) Dn.shedFloor(c);
    EX.systems.rest.heal(run); EX.systems.rest.mark(S, dg.id);
    Dn.D.player = p; Dn.settle(p); p.x = cx; p.y = R.y + R.h - 2; p.dir = 4;
    Dn.D.stairs = { x: cx, y: R.y };
    const k = makeCreature(KEEPER, 1); Object.assign(k, { npc: true, storeman: true, x: cx + 3, y: R.y + 3, dir: 0 }); Sprites.load(KEEPER, false); Dn.D.mons.push(k);
    Dn.placeAllies(p); Dn.tell('map'); Dn.computeVis(); Dn.loadAllSkills();
    run.turnsOnFloor = 0;
    const name = EX.view.floors.label(run);
    Dn.log(`— ${dg.n} ${name} —`, Dn.now()); Dn.log(L('모두 회복했다. 여기까지 저장했다.', 'Everyone recovered. Progress saved.'), Dn.now());
    Dn.tell('floor', `${dg.n} ${name}`); Dn.setFace('Happy', 1800);
    Game.saveRunSnapshot(run); Dn.tell('party');
  }
  const restMenu = () => { Dn.stopAuto(); EX.view.rest.storage(Game.restCtx(Dn.run)); };

  Object.assign(Dn, { restFloor, restMenu });
})(EX.dungeon);
