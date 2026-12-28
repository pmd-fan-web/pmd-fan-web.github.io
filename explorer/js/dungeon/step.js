// 던전: 밟은 칸의 일 (함정·몬스터하우스·의뢰·계단), 다음 층으로
'use strict';

(Dn => {
  // who: 밟은 포켓몬 (리더 또는 동료, v1.05 보강: 예전에는 동료가 밟아도 아무 일이 없었다)
  function triggerTrap(tr, depth, who) {
    const lead = Dn.P(), p = who || lead, at = Dn.T.base + 130 * Dn.spd(), info = TRAPS[tr.kind];
    tr.seen = true;
    Dn.stopAuto();
    Dn.log(p === lead ? L(`${jo(info.n, '을')} 밟았다!`, `Stepped on a ${info.n}!`) : L(`${jo(Dn.nm(p), '이')} ${jo(info.n, '을')} 밟았다!`, `${Dn.nm(p)} stepped on a ${info.n}!`), at);
    Sound.play('trap', at);
    Dn.D.fx.push({ kind: 'ring', x: tr.x, y: tr.y, at, dur: 350 * Dn.spd(), color: '#ff9a3c' });
    if (Dn.skillAt('trap', p, { trap: tr, at }).stop) return;
    const pa = abilityOf(p);
    if (pa.trapImmune && pa.trapImmune.includes(tr.kind)) { Dn.abLog(p, L('하지만 아무 일도 일어나지 않았다!', 'But nothing happened!'), at); return; }
    if (heldOf(p).trapImmune) { Dn.log(L(`${jo(ITEMS[p.held].n, '이')} 함정을 막아 주었다!`, `The ${ITEMS[p.held].n} blocked the trap!`), at); return; }
    switch (tr.kind) {
      case 'psn': case 'slp': case 'par': Dn.inflict(p, tr.kind, at, true); if (Dn.D.rule === 'trap' && p.status === tr.kind) p.statusT += EX.systems.ailments.turns(tr.kind, EX.data.balance.trapZoneTurns[tr.kind], 0, Dn.shakeCut(p)); break;   // 함정 지대: 더 오래 (재능 '금방 낫는 몸'은 이 몫도 줄인다)
      case 'warp': {
        const t = Dn.randomRoomTile({ far: 6 });
        if (t) { const fx = p.x, fy = p.y; p.x = t.x; p.y = t.y; p.tween = null; Dn.log(p === lead ? L('어딘가로 날아갔다!', 'Warped somewhere!') : L(`${jo(Dn.nm(p), '은')} 어딘가로 날아갔다!`, `${Dn.nm(p)} warped somewhere!`), at); if (p === lead) { Dn.computeVis(); onStep(depth + 1); } else Dn.markMoved(p, fx, fy); }
        break;
      }
      case 'blast': {
        const hit = [lead, ...Dn.D.mons].filter(m => m && !m.npc && m.hp > 0 && Dn.cheb(m, tr) <= 1);
        for (const c of hit) { const amt = EX.systems.combat.fixedDamage(c, { fixed: 'explode', p: EX.data.balance.trapBlast[Dn.D.rule === 'trap' ? 'ruled' : 'damage'] }); Dn.log(L(`${jo(Dn.nm(c), '은')} ${amt}의 데미지를 입었다.`, `${Dn.nm(c)} took ${amt} damage.`), at); Dn.damage(c, amt, null, at); }
        break;
      }
      case 'hunger': lead.belly = Math.max(0, lead.belly - (Dn.D.rule === 'trap' ? 30 : 20)); Dn.log(L('배가 급격히 고파졌다!', 'Your belly suddenly emptied!'), at); break;   // 배고픔은 탐험대가 함께 (리더의 배)
      case 'reset': {
        const any = EX.systems.change.any(p);
        EX.systems.change.reset(p);
        Dn.log(any ? L(`${p === lead ? '' : Dn.nm(p) + '의 '}능력 변화가 모두 원래대로 돌아갔다!`, `${p === lead ? 'All' : Dn.nm(p) + "'s"} stat changes returned to normal!`) : L('하지만 아무 일도 일어나지 않았다.', 'But nothing happened.'), at);
        break;
      }
      case 'summon': {
        let n = rint(2, 3);
        for (const [dx, dy] of DIRS) {
          if (!n) break;
          const x = p.x + dx * (1 + Dn.BD.r(p)), y = p.y + dy * (1 + Dn.BD.r(p));
          if (Dn.floorAt(x, y) && !Dn.creatureAt(x, y)) { const e = Dn.spawnEnemy({ x, y }); e.target = { x: p.x, y: p.y }; n--; }
        }
        Dn.D.traps = Dn.D.traps.filter(t => t !== tr);
        Dn.log(L('적들이 나타났다!', 'Enemies appeared!'), at);
        break;
      }
    }
  }

  function triggerHouse(house) {
    const p = Dn.P(), room = house.room;
    house.triggered = true;
    Progress.add('houses'); Dn.checkLater(); Sound.play('trap');
    Dn.stopAuto();
    let n = rint(6, 9);
    for (let tries = 0; n > 0 && tries < 60; tries++) {
      const t = Dn.randomRoomTile({ room });
      if (!t || Math.max(Math.abs(t.x - p.x), Math.abs(t.y - p.y)) < 2) continue;
      const e = Dn.spawnEnemy(t); e.target = { x: p.x, y: p.y }; e.skipTurn = 1; e.house = true; n--;   // 떨어진 턴에는 행동하지 않는다
    }
    Dn.computeVis();
    Dn.log(L('몬스터 하우스다!!', "It's a Monster House!!"), Dn.T.base);
    Dn.floorMusic();
    Dn.popup(p, 'MONSTER HOUSE!', '#ff5a5a', Dn.T.base + 100);
    Dn.partnerSay('house', Dn.T.base + 900);
    Dn.D.fx.push({ kind: 'ring', x: p.x, y: p.y, at: Dn.T.base, dur: 600, color: '#ff5a5a' });
  }

  // 영입: 쓰러진 적이 동료가 되고 싶어 한다
  function recruitPrompt(c) {
    if (EX.systems.recruit.block(Game.save, c.sp)) { if (EX.systems.recruit.has(Game.save, c.sp)) recruitGift(c, EX.systems.recruit.gift(c.sp, Math.random), Dn.now()); return; }   // 같은 턴에 같은 종 둘을 쓰러뜨려 창이 쌓인 사이에 하나가 동료가 되었다
    Dn.stopAuto();
    Dn.setFace('Surprised', 2500);
    Sound.play('shiny');
    EX.view.recruitPrompt.open(Game.save, c, Dn.teamRoom(), along => {
      const got = Game.recruit(c, along ? Dn.run : null); if (!got.mon) return;
      Dn.log(along ? L(`${jo(spName(c.sp), '이')} 동료가 되었다!`, `${spName(c.sp)} joined the team!`) : L(`${jo(spName(c.sp), '이')} 동료가 되어 마을로 갔다!`, `${spName(c.sp)} joined you and went to town!`), Dn.now());
      if (got.mate) Dn.joinTeam(got.mate, c);
      Dn.setFace('Joyous', 2500); Sound.play('levelup');
    }, () => Dn.log(L(`${jo(spName(c.sp), '은')} 아쉬운 듯 떠나갔다...`, `${spName(c.sp)} left, looking disappointed...`), Dn.now()));
  }

  // 이미 데리고 있는 종: 구미를 주고 떠난다. 가방이 가득하면 그 자리에 놓인다
  function recruitGift(c, id, at) {
    Dn.log(L(`${jo(spName(c.sp), '은')} ${jo(ITEMS[id].n, '을')} 주고 떠났다!`, `${spName(c.sp)} left you a ${ITEMS[id].n} and went away!`), at);
    if (!Dn.addToBag(id)) Dn.landItem(c.x, c.y, id, 1, at, false);
  }

  function missionDone(mid, msg) {
    if (Dn.run.done.includes(mid)) return;
    Dn.run.done.push(mid);
    Dn.setFace('Happy', 3000);
    Dn.D.prompts.push(() => {
      Dn.stopAuto();
      Sound.fanfare('reward', 'mission');   // 임무 완료 팡파르 (music/reward)
      Dn.tell('missionDone', msg);
    });
  }

  function onStep(depth = 0) {
    const p = Dn.P();
    const it = Dn.itemAt(p.x, p.y);
    if (it && it.price) {
      if (!Dn.D.auto) Dn.D.prompts.push(() => Dn.tell('wares', it));
    } else if (it) {
      if (it.money) {
        it.money = Math.floor(it.money * (heldOf(p).moneyMul || 1) * (1 + Dn.sm(p, 'money')));
        Game.save.money += it.money; Dn.run.money += it.money; EX.systems.floorGot.money(Game.save, it.money);
        Sound.play('money', Dn.T.base + 60);
        Dn.D.items = Dn.D.items.filter(i => i !== it);
        Dn.log(L(`${it.money} 포켓을 주웠다.`, `Picked up ${it.money} Poké.`), Dn.T.base + 60);
      } else if (it.id === 'quest') {
        Dn.D.items = Dn.D.items.filter(i => i !== it);
        Dn.log(L(`의뢰품을 찾았다!`, 'Found the requested item!'), Dn.T.base + 60);
        missionDone(it.mission, L('의뢰품을 찾았다!', 'Found the requested item!'));
      } else if (Dn.addToBag(it.id, it.n, it.own)) {
        Sound.play('pickup', Dn.T.base + 60);
        Dn.D.items = Dn.D.items.filter(i => i !== it);
        Dn.log(L(`${jo(ITEMS[it.id].n, '을')} 주웠다.`, `Picked up ${ITEMS[it.id].n}.`) + (it.n > 1 ? ` (${it.n})` : ''), Dn.T.base + 60);
      } else if (!(Dn.D.fullSkip = Dn.D.fullSkip || new Set()).has(Dn.idx(p.x, p.y))) {
        Dn.D.fullSkip.add(Dn.idx(p.x, p.y));   // 가방이 가득 차서 못 주운 곳: 가방에 자리가 나면 자동 탐색이 다시 주우러 간다
        Dn.log(L(`가방이 가득 차서 ${jo(ITEMS[it.id].n, '을')} 주울 수 없다.`, `The bag is full, so you can't pick up ${ITEMS[it.id].n}.`), Dn.T.base + 60);
      }
    }
    const tr = Dn.trapAt(p.x, p.y);
    if (tr && depth < 2 && !abilityOf(p).levitate && !Dn.seeTrap(tr, p)) {
      // 모르는 함정은 80%, 알고 있는 함정은 40% 확률로 작동한다 (능력 리셋 함정은 늘)
      if (TRAP_ALWAYS.includes(tr.kind) || Math.random() < (Dn.D.rule === 'trap' ? (tr.seen ? 0.8 : 1) : tr.seen ? TRAP_RATE.seen : TRAP_RATE.hidden)) triggerTrap(tr, depth);
      else { const was = tr.seen; tr.seen = true; Dn.log(was ? L(`${jo(TRAPS[tr.kind].n, '을')} 밟았지만 작동하지 않았다.`, `Stepped on the ${TRAPS[tr.kind].n}, but it didn't go off.`) : L(`${jo(TRAPS[tr.kind].n, '을')} 밟았지만 다행히 작동하지 않았다!`, `Stepped on a ${TRAPS[tr.kind].n}, but luckily it didn't go off!`), Dn.T.base + 60); }
    }
    const house = Dn.D.houses.find(h => !h.triggered && Dn.D.room[Dn.idx(p.x, p.y)] === h.room);
    if (house) triggerHouse(house);
    if (!Dn.D.stairsHidden && Dn.onStairs(p)) {
      // 자동 탐색이 다른 곳(아이템·안 가 본 곳)으로 가다 계단을 지나가는 중이면 그냥 지나간다
      if (Dn.D.auto && Dn.D.auto.kind === 'explore' && !Dn.D.auto.toStairs) {}
      // 계단으로 가던 중(자동 탐색을 마치고 계단으로, 또는 계단 버튼 G): 설정이 켜져 있으면 바로 내려간다
      else if (Dn.D.auto && Dn.D.auto.toStairs && Game.save.settings.autoDescend) Dn.D.prompts.push(() => descend());
      else Dn.D.prompts.push(stairsPrompt);
    }
  }

  function stairsPrompt() {
    if (Dn.D.dead || Dn.P().hp <= 0) return;
    Dn.stopAuto();
    Dn.tell('stairs');
  }
  // 이 층에서 아직 끝내지 않은 임무 (구조·수배범·의뢰품): 그대로 계단을 쓰려 하면 한 번 더 묻는다
  function missionsLeftHere() {
    const dg = dungeonById(Dn.run.dungeon);
    if (dg.mode !== 'normal' || Dn.run.hard || Dn.run.rest) return [];
    return Game.save.missions.accepted.filter(ms => ms.dungeon === dg.id && ms.floor === Dn.run.floor && !Dn.run.done.includes(ms.id));
  }
  // 개발용 (로컬에서만 메뉴에 나온다): 보스·중간 보스 층으로 바로 내려간다
  function devJump(kind) {
    if (!Dn.D || ENV !== 'dev') return;
    const dg = Dn.D.dg, target = kind === 'boss' ? dg.floors : (dg.mid && dg.mid.floors[0]) || (dg.mode === 'rogue' ? 10 : 0);
    if (!target || target <= Dn.run.floor) { Dn.log(L('이 던전에는 그 층이 없거나 이미 지나왔다.', "This dungeon has no such floor, or you're already past it."), Dn.now()); return; }
    Dn.run.floor = target - 1; Dn.run.bossDone = null; Dn.run.bossPick = null;
    const p = Dn.P(); Dn.D.stairs = { x: p.x, y: p.y }; Dn.D.stairsHidden = false;
    descend(true);
  }
  // 이긴 뒤 장면이 끝나면 그대로 마을 장면으로 이어지는 던전 (장면의 finale)의 마지막 층인가
  const finaleHere = () => Dn.run.floor === Dn.D.dg.floors && !Dn.run.hard && !!Story.finaleOf(Dn.D.dg.id);
  // 이긴 뒤 장면 → 던전 클리어. 영입·기술 배우기 창이 남았으면 그 뒤에, 이 층에 임무가 남았으면 계단으로 나갈 때 (leave)
  function finale(leave) {
    if (Dn.D.dead || Dn.P().hp <= 0) return;
    if (Dn.D.prompts.length) { Dn.D.prompts.push(() => finale(leave)); return; }
    if (leave !== true && missionsLeftHere().length) return;
    Dn.stopAuto();
    const run = Dn.run, b = Dn.D.boss;
    if (b) sweepFloor();
    run.bossDone = run.floor; Game.saveRunSnapshot(run);   // 챙긴 것까지 저장: 장면 도중에 새로고침해도 잃지 않는다
    Story.inDungeon(Dn.D.dg.id, 'won', b && { sp: b.sp, shiny: b.shiny }).then(() => { if (Dn.run === run) { Progress.add('floors'); Game.endRun('clear'); } });
  }
  // 보스 층에 떨어져 있는 돈과 물건을 모두 챙긴다. 가방에 자리가 없으면 창고로
  function sweepFloor() {
    const got = Dn.run.swept = [];
    for (const it of Dn.D.items.filter(it => !it.price && it.id !== 'quest')) {
      if (it.money) { const n = Math.floor(it.money * (heldOf(Dn.P()).moneyMul || 1) * (1 + Dn.sm(Dn.P(), 'money'))); Game.save.money += n; Dn.run.money += n; got.push(`₽${n}`); continue; }
      if (!Dn.addToBag(it.id, it.n, it.own)) Game.storeDeposit(it.id, it.n);
      got.push(`${ITEMS[it.id].icon}${esc(ITEMS[it.id].n)}${it.n > 1 ? ` ×${it.n}` : ''}`);
    }
    Dn.D.items = Dn.D.items.filter(it => it.price || it.id === 'quest');
  }
  function descend(force) {
    const p = Dn.P();
    if (Dn.D.dead || p.hp <= 0) return;   // 쓰러졌으면 내려가지 않는다
    if (!Dn.onStairs(p)) return;
    Dn.stopAuto();
    if (force !== true && missionsLeftHere().length) { stairsPrompt(); return; }   // 임무가 남은 층: 자동으로 내려가기를 켜 두었어도 묻는다
    const dg = dungeonById(Dn.run.dungeon);
    if (dg.endless && Dn.run.bossDone === Dn.run.floor && force !== true) { stairsPrompt(); return; }   // 끝없는 던전 보스 층: 계속할지 돌아갈지 묻는다
    if (finaleHere()) { finale(true); return; }
    const leaving = !!Dn.run.rest;   // 쉼터에서 나가는 중: 층을 하나 지난 것으로 세지 않는다
    if (!leaving) Progress.add('floors');
    if (Dn.run.floor >= dg.floors && !dg.endless) { Sound.play('clear'); Game.endRun('clear'); return; }
    Sound.play('stairs');
    Dn.run.rest = !leaving && Dn.run.floor === EX.rules.floors.restAt(dg, Dn.run.hard);
    if (!Dn.run.rest) Dn.run.floor++;
    if (leaving) { Dn.newFloor(); return; }
    for (const c of [p, ...(Dn.run.party || [])]) if (['cnf', 'psn', 'brn'].includes(c.status)) c.status = null;   // 저절로 낫지 않는 독·화상은 층을 옮기면 낫는다
    for (const c of Dn.teamAll()) Dn.skillAt('descend', c);
    Dn.teamBond(EX.data.balance.bond.floor);
    Dn.newFloor();
  }

  Object.assign(Dn, { triggerTrap, recruitPrompt, recruitGift, missionDone, onStep, stairsPrompt, devJump, descend, finaleHere, finale, missionsLeftHere });
})(EX.dungeon);
