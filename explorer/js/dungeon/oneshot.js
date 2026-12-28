// 던전: 한 번 쓰고 끝나는 배틀 기믹 (표의 once. 지금은 Z기술). 바탕 기술 고르기, 겨누기, 쓰기, 동료와 보스
// 게이지는 실제로 쓸 때 줄어든다. 통하는 상대가 닿는 곳에 없으면 쓰지 않는다
'use strict';

(Dn => {
  const fx = c => EX.systems.gimmickFx[Dn.GM.of(c).effect];
  // 지금 맞힐 수 있는가: 방어·숨기·사이코필드나, 한 번을 통째로 막는 탈에 헛되이 쓰지 않는다
  const open = (c, t, move) => t.hp > 0 && !Dn.shielded(c, t, move) && !Dn.maskOf(c, t, move);
  // 바탕 기술마다 { slot, id, shot 쓸 기술, dir 겨눌 방향, targets 통하는 상대, value 예상 데미지의 합 }. 쓸 만한 것부터
  // keep: 바라보는 쪽에 통하는 상대가 있으면 그쪽을 지킨다
  function shots(c, keep) {
    return fx(c).slots(c).filter(i => !repeatBlocked(c, c.moves[i].id, Dn.D.turn)).map(slot => {
      const id = c.moves[slot].id, shot = fx(c).shot(c, Dn.liveMove(c, id), id);
      const at = dir => {
        const list = Dn.targetsAt(c, dir, shot.move, shot.rule).filter(t => open(c, t, shot.move)).map(t => [t, moveScore(c, t, shot.move)]).filter(([, s]) => s > 0);
        return { slot, id, shot, dir, targets: list.map(([t]) => t), value: list.reduce((n, [, s]) => n + s, 0) };
      };
      const now = at(c.dir);
      if (now.value && keep) return now;
      return DIRS.map((_, dir) => at(dir)).reduce((a, b) => (b.value > a.value ? b : a), now);
    }).sort((a, b) => b.value - a.value);
  }
  // 쓴다. 게이지를 비우고, 바탕 기술의 PP 를 하나 쓰고, 이펙트를 키운다. 혼란해도 방향은 빗나가지 않는다
  function fire(c, s) {
    const at = Math.max(Dn.T.cursor, Dn.T.moveEnd), from = Dn.D.fx.length;
    if (!Dn.GM.once(c, Dn.gimGame, at, s.shot, () => { if (c.player || Dn.seen(c)) Dn.T.cursor = at + 500 * Dn.spd(); Dn.useMove(c, s.slot, s.dir); })) return false;
    c.gimOrder = null;
    if (c.boss) c.gimUsed = true;
    if (c.player || Dn.seen(c)) EX.view.gimmick.grow(Dn.D.fx, from, c);
    return true;
  }

  // ── 플레이어 ── 리더는 바로 쓰고 (한 턴), 동료는 자기 차례에 쓴다
  function askShot(c) {
    const none = () => Dn.log(EX.view.gimmick.why('aim', Dn.run), Dn.now());
    if (!Dn.hostilesVisible().length) { none(); return; }
    const list = shots(c, true);
    if (c.player && !list.some(s => s.value)) { none(); return; }
    EX.view.gimmick.chooseMove(c, list, Dn.nm, s => {
      if (c.player) { Dn.act({ t: 'gimmick', slot: s.slot }); return; }
      c.gimOrder = { id: s.id };
      Dn.log(L(`${jo(Dn.nm(c), '은')} 상대가 닿으면 ${jo(s.shot.move.n, '을')} 쓴다.`, `${Dn.nm(c)} will use ${s.shot.move.n} once a foe is in reach.`), Dn.now());
    }, c.gimOrder && (() => { c.gimOrder = null; }));
  }
  // 고른 바탕 기술로 쓴다. 그사이 쓸 수 없게 되었으면 false (게이지는 그대로)
  function fireSlot(c, slot) {
    const row = Dn.GM.of(c); if (!row || !row.once || Dn.GM.why(c, Dn.gimGame)) return false;
    const s = shots(c, true).find(o => o.slot === slot);
    return !!(s && s.value) && fire(c, s);
  }
  // 시킨 동료의 차례. 적이 사라지거나 쓸 수 없게 되면 잊는다
  function orderedShot(c) {
    const slot = c.moves.findIndex(m => m.id === c.gimOrder.id), why = Dn.GM.why(c, Dn.gimGame);
    if (slot >= 0 && fireSlot(c, slot)) return true;
    if (slot < 0 || (why && why !== 'busy') || !Dn.hostilesVisible().length) c.gimOrder = null;
    return false;
  }

  // ── AI ── 그 턴의 행동을 했으면 true
  function aiShot(c) {
    if (c.boss && c.gimReady == null) {   // 보스는 한 턴 앞서 알린다
      const at = Math.max(Dn.T.cursor, Dn.T.moveEnd), row = Dn.GM.of(c);
      c.gimReady = Dn.D.turn; Dn.gimGame.show(c, row, at);
      Dn.gimGame.say(c, L(`${jo(Dn.nm(c), '이')} ${row.warn[0]}`, `${Dn.nm(c)} ${row.warn[1]}`), at);
      return true;
    }
    if (c.boss && Dn.D.turn <= c.gimReady) return false;
    const best = shots(c).find(s => s.value && !Dn.moveOff(c, s.id));
    return !!best && fire(c, best);
  }

  Object.assign(Dn, { shots, askShot, fireSlot, orderedShot, aiShot });
})(EX.dungeon);
