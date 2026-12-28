// 던전: 층의 물과 물건 놓을 자리 (방과 통로는 mapgen.js)
'use strict';

(Dn => {
  // 물·용암 웅덩이 (v0.100): 원작처럼 벽 자리를 대신한다 (바닥은 그대로라 길을 막지 않는다)
  //  방·복도 둘레의 벽에 듬성듬성 작은 웅덩이 여러 개 + 벽 속의 커다란 호수 (양은 던전 테마마다). 맵 가장자리 한 칸은 늘 벽
  function placeLiquid(dg) {
    const tile = liquidTileOf(dg), th = liquidTheme(dg);   // 던전 테마별 양 (js/defs.js LIQUID_THEMES)
    if (!tile || Math.random() >= th.chance) return;
    const inner = (x, y) => x >= 1 && y >= 1 && x < Dn.D.w - 1 && y < Dn.D.h - 1;
    const wallAt = (x, y) => inner(x, y) && Dn.D.tiles[Dn.idx(x, y)] === 0;
    const nearOpen = (x, y, r) => { for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++) if (Dn.floorAt(xx, yy)) return true; return false; };
    const grow = (sx, sy, size) => {   // 벽 칸을 따라 번져 나가는 웅덩이 (모양이 너무 반듯하지 않게 이웃 칸을 무작위로)
      if (!wallAt(sx, sy)) return 0;
      const blob = [Dn.idx(sx, sy)]; Dn.D.tiles[blob[0]] = tile;
      for (let tries = 0; blob.length < size && tries < size * 10; tries++) {
        const b = pick(blob), [dx, dy] = DIRS[pick([0, 2, 4, 6])], x = b % Dn.D.w + dx, y = ((b / Dn.D.w) | 0) + dy;
        if (!wallAt(x, y)) continue;
        Dn.D.tiles[Dn.idx(x, y)] = tile; blob.push(Dn.idx(x, y));
      }
      return blob.length;
    };
    const walls = [];
    for (let y = 1; y < Dn.D.h - 1; y++) for (let x = 1; x < Dn.D.w - 1; x++) if (wallAt(x, y)) walls.push([x, y]);
    const edge = walls.filter(([x, y]) => nearOpen(x, y, 1));   // 방·복도에 붙은 벽
    // 작은 웅덩이: 방·복도 둘레에 듬성듬성
    for (let k = rint(th.small[0], th.small[1]); k > 0 && edge.length; k--) { const [x, y] = pick(edge); grow(x, y, rint(th.smallSize[0], th.smallSize[1])); }
    // 큰 호수: 벽 속 깊은 곳에서 시작해 방 가장자리까지 번진다
    for (let k = rint(th.lakes[0], th.lakes[1]); k > 0; k--) { const deep = walls.filter(([x, y]) => wallAt(x, y) && !nearOpen(x, y, 2)); if (!deep.length) break; const [x, y] = pick(deep); grow(x, y, rint(th.lakeSize[0], th.lakeSize[1])); }
  }
  // 복도(방이 아닌 바닥)가 r칸 안에 있는지: 방 입구 근처에는 함정을 만들지 않는다
  function nearCorridor(x, y, r) {
    for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++) if (Dn.floorAt(xx, yy) && Dn.D.room[Dn.idx(xx, yy)] < 0) return true;
    return false;
  }
  // 바닥·적이 떨어뜨리는 것 하나: 메가스톤 → 드롭 표 (null이면 돈 무더기). 청정의 탑·오늘의 도전은 돈 대신 다시 뽑는다
  const FLASH_R = 10;   // 플래시로 밝히는 지도 범위 (칸)
  // 자연 회복 배율 (v0.102 보강): 특성과 지닌 물건(·증표)의 늘어나는 몫을 더한다. 예) 재생력 2배 + 먹다남은음식 2배 = 3배 (예전에는 곱해서 4배)
  const regenMul = (c, H) => 1 + Math.max(0, (abVal(c, 'regen') || 1) - 1) + Math.max(0, (H.regen || 1) - 1) + Dn.sm(c, 'regen');
  // 한 턴에 저절로 차는 HP: 최대 HP 100 에 1 (원작). 독이면 차지 않는다. 검은오물은 독 타입이면 2.5배
  const naturalHeal = c => EX.systems.ailments.noRegen(c) ? 0 : c.maxhp / EX.data.balance.regen * regenMul(c, heldOf(c)) * (heldOf(c).sludge && c.types.includes(4) ? 2.5 : 1);
  // 이 층의 임무 대상 (v1.03 보강): 아직 끝나지 않았는데 층에 없으면 놓는다. 층을 만들 때와 몇 턴마다 다시 확인해서, 자리를 못 찾았거나 어떤 이유로 사라진 대상도 되살린다
  function ensureMissionTargets() {
    if (!Dn.D || !Dn.run || Dn.D.dg.mode !== 'normal' || Dn.run.hard || Dn.run.rest) return;
    for (const ms of Game.save.missions.accepted) {
      if (ms.dungeon !== Dn.D.dg.id || ms.floor !== Dn.run.floor || Dn.run.done.includes(ms.id)) continue;
      if (ms.kind === 'find' ? Dn.D.items.some(it => it.mission === ms.id) || [Dn.P(), ...Dn.D.mons].some(c => c && c.item === 'quest') || (Dn.run.bag || []).some(b => b.mission === ms.id)
        : Dn.D.mons.some(m => m.mission === ms.id && m.hp > 0)) continue;
      if (ms.kind === 'outlaw' && Dn.D.corpses.some(m => m.mission === ms.id)) continue;   // 쓰러뜨렸으면 그걸로 끝 (missionDone)
      const t = randomRoomTile({ noItem: true, far: 4 }) || randomRoomTile({ noItem: true }) || randomRoomTile({});
      if (!t) continue;
      const place = missionKind(ms).place;
      if (place === 'npc') {
        const c = makeCreature(ms.client, ms.kind === 'sos' ? ms.lv : 5); c.npc = true; c.mission = ms.id; c.x = t.x; c.y = t.y;
        if (ms.kind === 'sos') { c.shiny = !!ms.shiny; c.friend = true; c.status = 'slp'; c.statusT = 99999; }
        Sprites.load(ms.client, c.shiny); Dn.D.mons.push(c);
      } else if (place === 'foe') {
        const c = Dn.spawnEnemy(t, ms.target, ms.lv); c.lv = ms.lv; c.hpMul = 1.6; recalc(c); c.hp = c.maxhp;
        c.outlaw = true; c.mission = ms.id;
      } else if (place === 'item') {
        Dn.D.items.push({ ...t, id: 'quest', n: 1, mission: ms.id });
      }
    }
  }
  // house: 몬스터하우스의 물건은 등급을 먼저 고른다
  function floorDrop(house) {
    for (let k = 0; k < 8; k++) { const G = EX.systems.loot, id = rollMega('floor', Dn.D.act, Dn.D.dg) || (house && Math.random() >= G.table(Dn.D.act, Dn.D.dg).money ? G.graded(G.T().house, Dn.D.act, Dn.D.dg) : house ? null : G.drop(Dn.D.act, Dn.D.dg)); if (id || !itemDg()) return id; }
    return 'oran';
  }
  const itemDg = () => !!(Dn.D.dg.pure || Dn.D.dg.daily);   // 돈 대신 아이템이 떨어지는 던전 (v1.02)
  function randomRoomTile(opts = {}) {
    for (let tries = 0; tries < 400; tries++) {
      const r = opts.room != null ? Dn.D.rooms[opts.room] : pick(Dn.D.rooms);
      const x = rint(r.x, r.x + r.w - 1), y = rint(r.y, r.y + r.h - 1);
      if (!Dn.floorAt(x, y) || Dn.creatureAt(x, y)) continue;
      if (opts.noItem && (Dn.itemAt(x, y) || (Dn.D.stairs && Dn.D.stairs.x === x && Dn.D.stairs.y === y) || Dn.trapAt(x, y) || (Dn.D.shop && Dn.D.shop.tiles.has(Dn.idx(x, y))))) continue;
      if (opts.hidden && Dn.D.visible[Dn.idx(x, y)]) continue;
      if (opts.far && Dn.D.player && Math.max(Math.abs(x - Dn.D.player.x), Math.abs(y - Dn.D.player.y)) < opts.far) continue;
      return { x, y };
    }
    return null;
  }

  const bstOf = id => DATA.species[id].b.reduce((a, b) => a + b, 0);

  // ── 보스 층: 큰 방 하나, 보스(와 부하: balance.js 의 boss.guards), 보스를 쓰러뜨리면 계단이 나타난다 ──
  function genBossMap() {
    return oneRoom(48, 28, { x: 13, y: 7, w: 22, h: 14 });   // 보스방 바닥 (v0.90: 28×18 → 22×14)
  }
  // 방 R 하나뿐인 층 (보스 층, 쉼터)
  function oneRoom(w, h, R) {
    const tiles = new Uint8Array(w * h), room = new Int16Array(w * h).fill(-1);
    for (let y = R.y; y < R.y + R.h; y++) for (let x = R.x; x < R.x + R.w; x++) { tiles[y * w + x] = 1; room[y * w + x] = 0; }
    return { w, h, tiles, room, rooms: [R] };
  }

  Object.assign(Dn, { placeLiquid, nearCorridor, FLASH_R, naturalHeal, ensureMissionTargets, floorDrop, itemDg, randomRoomTile, bstOf, genBossMap, oneRoom });
})(EX.dungeon);
