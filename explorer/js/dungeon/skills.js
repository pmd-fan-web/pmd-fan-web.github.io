// 던전: 파트너의 한마디, IQ·우정 스킬과 배틀 기믹에게 던전이 내주는 일
'use strict';

(Dn => {
  // 파트너의 한마디 (표: js/data/partnertalk.js): 기록과 말풍선
  function partnerSay(moment, at = Dn.now()) {
    if (!EX.data.partnerTalk.on) return;
    const S = Game.save, a = Dn.allies().find(m => m.hp > 0 && EX.systems.partner.is(S, m.mon)); if (!a) return;
    const line = EX.systems.partnerTalk.pick(moment, { save: S, dungeon: Dn.run.dungeon, floor: Dn.run.floor, floors: Dn.D.dg.floors, rng: Math.random }, Dn.run.said = Dn.run.said || {});
    if (!line) return;
    const text = Story.fill(line.text, { 탐험대: Story.teamLabel(), 보스: Dn.D.boss ? spName(Dn.D.boss.sp) : '' });
    Dn.log(`${Dn.nm(a)}: ${text}`, at);
    Dn.D.say = EX.view.bubble.make(a, text, line.emo, at);
  }

  // ── IQ·우정 스킬 (표: js/data/skills.js, 효과: js/systems/skillfx.js). 던전이 스킬에게 내주는 일 ──
  const SK = EX.systems.skills, sm = SK.mod;
  const skillGame = {
    rng: () => Math.random(), log: Dn.log, nm: c => Dn.nm(c), statChange: (...a) => Dn.statChange(...a), damage: (...a) => Dn.damage(...a), addToBag: id => Dn.addToBag(id), stopAuto: () => Dn.stopAuto(),
    leader: () => Dn.P(), houses: () => (Dn.D.houses || []).filter(h => !h.triggered), itemCount: () => Dn.D.items.filter(i => !i.price).length,
    showStairs() { if (Dn.D.stairsHidden || !Dn.D.stairs || Dn.D.explored[Dn.idx(Dn.D.stairs.x, Dn.D.stairs.y)]) return false; return !!(Dn.D.explored[Dn.idx(Dn.D.stairs.x, Dn.D.stairs.y)] = 1); },
    showLayout: () => !Dn.D.layout && !Dn.D.boss && (Dn.D.layout = true),
    nearRoom(c, i) { const R = Dn.D.rooms[i]; return c.x >= R.x - 1 && c.x <= R.x + R.w && c.y >= R.y - 1 && c.y <= R.y + R.h; },
    removeTrap(tr) { Dn.D.traps = Dn.D.traps.filter(t => t !== tr); },
    canMove: c => !['slp', 'frz'].includes(c.status) && !c.charging && !c.recharge,
    canReach: (c, t) => Dn.touching(c, t),
    strike(c, t) { Dn.useMove(c, -1, dirIndex(...Dn.BD.vec(c, t))); },
    step(c, dx, dy) { if ((!dx && !dy) || !Dn.canStep(c, dx, dy)) return; const fx = c.x, fy = c.y; c.x += dx; c.y += dy; Dn.schedMove(c, fx, fy); if (c.player) Dn.onStep(); else if (c.ally) Dn.markMoved(c, fx, fy); },
    openWall(x, y) { if (Dn.D.boss || x < 1 || y < 1 || x >= Dn.D.w - 1 || y >= Dn.D.h - 1 || Dn.D.tiles[Dn.idx(x, y)] !== 0) return false; Dn.D.tiles[Dn.idx(x, y)] = 1; Dn.D.room[Dn.idx(x, y)] = -1; Dn.tell('map'); return true; },
    shareItem(id) { for (const a of Dn.liveAllies()) { const one = { id, n: 1 }; Dn.run.bag.push(one); Dn.useOnAlly(Dn.run.bag.length - 1, 'ally', a, null, true); const k = Dn.run.bag.indexOf(one); if (k >= 0) Dn.run.bag.splice(k, 1); } },
  };
  const skillAt = (at, c, x = {}) => SK.fire(at, c, x, skillGame);
  SK.team = c => (Dn.D && (c.player || c.ally) ? Dn.teamAll() : []);
  // 스킬을 다시 싣는다 (층에 들어설 때, 구미를 먹었을 때, 켜고 끌 때). 모두에게 같아야 하는 오늘의 도전과 맨몸으로 오르는 청정의 탑에서는 쓰지 않는다
  function loadSkills(c) { const hp = sm(c, 'hp'); SK.load(c, SK.allowed(Dn.D.dg) ? Dn.monOf(c) : null); if (sm(c, 'hp') !== hp) recalc(c); }
  const loadAllSkills = () => { for (const c of [Dn.run.p, ...(Dn.run.party || [])]) loadSkills(c); };
  // 우정: 주인공을 뺀 탐험대 모두, 리더로 나선 동료도 (떨어지는 일은 없다)
  function teamBond(n, at = Dn.now()) { if (Dn.D.dg.daily) return; for (const c of Dn.teamAll()) if (EX.systems.iq.bonds(Game.save, c.mon)) bondUp(c, n, at); }
  function bondUp(a, n, at) { const mon = Dn.monOf(a), st = mon && EX.systems.iq.befriend(mon, n); if (!st) return; loadSkills(a); Dn.log(L(`💛 ${jo(Dn.nm(a), '과')}의 우정이 ${st}단계가 되었다!`, `💛 Your bond with ${Dn.nm(a)} reached stage ${st}!`), at); }
  const gimGame = {
    run: () => Dn.run, mon: c => Dn.monOf(c), nm: c => Dn.nm(c), say(c, text, at) { if (c.player || Dn.seen(c)) Dn.log(text, at); },
    show(c, row, at) {
      if (!(c.player || Dn.seen(c))) return;
      Dn.D.fx.push({ kind: 'ring', x: c.x, y: c.y, at, dur: 700 * Dn.spd(), color: row.color }); Sound.play('shiny', at); if (c.player) Dn.setFace('Determined', 2000);
    },
    form: (c, at) => Dn.formCheck(c, at),
    // 새 모습의 특성: 날씨, 필드, 위협
    enter(c, at) {
      const A = abilityOf(c);
      if (A.setWeather) Dn.setWeather(A.setWeather, c, at);
      if (A.setTerrain) Dn.setTerrain(A.setTerrain, c, at);
      if (A.clearField) Dn.clearField(c, at);
      if (A.intimidate) for (const t of Dn.everyone()) if (Dn.hostileTo(c, t) && Dn.seen(t)) Dn.intimidate(c, t, A.intimidate, at);
    },
    weather(c, at) { if (Dn.D.wxLock === c && !EXTREME_WX.includes(abilityOf(c).setWeather)) Dn.endExtremeWeather(at); },   // 전용 날씨를 부른 모습이 풀렸다
    // 커질 자리: 같은 편은 비켜서고, 보스는 상대도 밀어낸다
    room: (c, big) => Dn.BD.makeRoom(c, big, Dn.everyone(), Dn.passable, o => !o.npc && (!!c.boss || Dn.party(o) === Dn.party(c))),
    push(c, list, at) { for (const { who, x, y } of list) { const fx = who.x, fy = who.y; who.x = x; who.y = y; who.tween = { fx, fy, start: at, dur: 200 * Dn.spd() }; } },
    fits: c => Dn.BD.fits(c, c.x, c.y, Dn.passable) && !Dn.BD.overlaps(c, c.x, c.y, Dn.everyone()).length,
    setWeather: (w, c, at) => Dn.setWeather(w, c, at, true), setTerrain: (t, c, at) => Dn.setTerrain(t, c, at, true), statChange: (...a) => Dn.statChange(...a),
    side: c => Dn.everyone().filter(m => !m.npc && Dn.party(m) === Dn.party(c)),
    // 거다이맥스 기술의 일 (표의 이름과 같다)
    inflict: (...a) => Dn.inflict(...a), cure: (c, at) => Dn.cureOf(c, at), screen: (c, kind, at) => Dn.raiseScreen(c, kind, at), focus: (c, n, at) => Dn.focus(c, n, at),
    heal: (c, k, at) => Dn.heal(c, Math.floor(c.maxhp * Math.min(k, c.boss ? BOSS_HEAL_MAX / 100 : 1)), at), calm: at => Dn.dropTerrain(at), drainPP: (c, n, at) => Dn.drainPP(c, n, at),
    bind: (c, by, at, name) => Dn.bindTo(c, by, at, name), seed: (c, by, at) => Dn.sow(c, by, at), yawn: (c, by, at) => Dn.drowse(c, by, at), taunt: (c, by, at) => Dn.provoke(c, by, at), unwall: (c, by, at) => Dn.dropScreens(c, by, at),
  };
  // 발동. AI 는 이어서 그 턴의 행동을 한다
  function gimStart(c) {
    if (Dn.GM.of(c).once) return Dn.aiShot(c) && 'acted';   // 그 턴의 행동이 된다
    const at = Math.max(Dn.T.cursor, Dn.T.moveEnd);
    if (!Dn.GM.start(c, gimGame, at)) return false;
    if (c.boss) c.gimUsed = true;
    if (c.player || Dn.seen(c)) Dn.T.cursor = at + 500 * Dn.spd();
    return true;
  }
  const teamNow = () => [Dn.P(), ...(Dn.run.party || []).filter(a => !a.fainted && Dn.D.mons.includes(a))];
  // 버튼·키: 리더의 기믹을 바로 쓴다. 쓸 수 있는 포켓몬이 여럿이거나 쓰는 중이면 고른다. 턴은 지나지 않는다 (표의 once 는 기술을 고르고 한 턴)
  function useGimmick() {
    if (!Dn.D || Dn.D.dead || Dn.busy() || UI.isOpen()) return;
    Dn.stopAuto();
    const use = c => {
      const why = Dn.GM.why(c, gimGame);
      if (why) { Dn.log(EX.view.gimmick.why(why, Dn.run), Dn.now()); return; }
      if (Dn.GM.of(c).once) { Dn.askShot(c); return; }
      Dn.beginTurn(); gimStart(c); Dn.computeVis(); Dn.endTurnTiming();
    };
    const off = c => { Dn.beginTurn(); Dn.GM.stop(c, gimGame, Dn.T.base); Dn.endTurnTiming(); };
    const list = teamNow().filter(c => c.gim || Dn.GM.of(c));
    if (!list.length) Dn.log(EX.view.gimmick.why('none', Dn.run), Dn.now());
    else if (list.length === 1 && !list[0].gim) use(list[0]);
    else EX.view.gimmick.choose(list, Dn.run, Dn.nm, c => (c.gim ? off(c) : use(c)));
  }

  // 공격받기 전: 노려보기로 막거나 옆의 동료가 대신 맞는다. 층을 덮는 기술은 막지 못한다
  function beforeHit(user, tgt, move, R, at) {
    const x = { foe: user, tgt, at, wide: move.r === 'r' || move.r === 's' || !!R.wide };
    if (!Dn.party(tgt) || !Dn.hostileTo(user, tgt)) return x;
    skillAt('target', tgt, x);
    if (!x.stop) for (const c of Dn.teamAll()) if (c !== tgt && Dn.cheb(c, tgt) <= 1) skillAt('guard', c, x);
    return x;
  }

  Object.assign(Dn, { partnerSay, SK, sm, skillGame, skillAt, loadSkills, loadAllSkills, teamBond, gimGame, gimStart, teamNow, useGimmick, beforeHit });
})(EX.dungeon);
