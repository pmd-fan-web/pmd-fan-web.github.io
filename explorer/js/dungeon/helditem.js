// 던전: 지닌 도구를 스스로 쓰고 던지기 (동료의 '도구 쓰기', 적이 주운 물건). 규칙은 systems/holding.js, 효과는 dungeon/items.js
'use strict';

(Dn => {
  const H = EX.systems.holding;
  const roll = pct => pct >= 100 || (pct > 0 && Math.random() * 100 < pct);
  const whenNow = () => Math.max(Dn.T.cursor, Dn.T.moveEnd, Dn.T.base);
  // 도구 id 를 쓰거나 던진다. foes: 던질 수 있는 상대, spend: 하나 줄인다. 행동했으면 true
  function useTool(c, id, rules, foes, spend) {
    const use = H.use(id, rules); if (!use || use === 'revive') return false;
    const it = ITEMS[id], gap = foes.length ? Math.min(...foes.map(f => Dn.cheb(f, c))) : Infinity;
    if (use !== 'throw') {
      const foe = it.use === 'blast' && foes.find(f => Dn.touching(c, f)); if (it.use === 'blast' && !foe) return false;
      if (!roll(H.eatChance(c, id, rules, { near: gap <= 1, foeAt: gap }))) return false;
      const at = whenNow(); spend();
      if (foe) c.dir = dirIndex(...Dn.BD.vec(c, foe).map(Math.sign));
      if (Dn.party(c) || Dn.seen(c)) Dn.log(L(`${jo(Dn.nm(c), '은')} ${jo(it.n, '을')} ${isEdible(it) ? '먹었다' : '사용했다'}!`, `${Dn.nm(c)} ${isEdible(it) ? 'ate' : 'used'} ${it.n}!`), at);
      Dn.USES[it.use](c, it, { at, id }); return true;
    }
    const [min, max] = rules.range, tried = new Set();
    for (const f of foes) {
      const [dx, dy] = Dn.BD.vec(c, f), dist = Math.max(Math.abs(dx), Math.abs(dy)), dir = dirIndex(Math.sign(dx), Math.sign(dy));
      if (dist < min || !Dn.BD.inLine(dx, dy, max) || tried.has(dir) || !Dn.lineClear(c, dir, dist)) continue;
      tried.add(dir);
      const near = Dn.teamAll().some(m => m.hp > 0 && Dn.cheb(m, f) <= 1);
      if (roll(H.throwChance(f, id, rules, near))) { spend(); Dn.throwItem(c, id, dir); return true; }
    }
    return false;
  }
  // 동료의 차례 (IQ 스킬 도구 쓰기). 자는 적과, 먼저 공격하지 않는 작전이면 가만히 있는 적에게는 던지지 않는다
  function allyUseHeld(a) {
    if (!a.held || !Dn.sm(a, 'useHeld') || !H.tool(a.held)) return false;
    const calm = Dn.tacticOf(a) === 'passive';
    const foes = Dn.D.mons.filter(m => !m.npc && !m.ally && m.hp > 0 && !m.napping && (!calm || m.provoked) && Dn.losBody(a, m));
    return useTool(a, a.held, EX.data.balance.itemUse.party, foes, () => H.spend(a));
  }
  // 적의 차례: 바닥에서 주운 물건
  const foeUseItem = (e, p, sees) => useTool(e, e.item, EX.data.balance.itemUse.foe, sees ? [p] : [], () => { e.item = null; });
  // 쓰러질 때: 지닌 부활씨. 썼으면 true
  function spendReviver(c) {
    if (!c.held || !ITEMS[c.held].revive || !Dn.sm(c, 'useHeld')) return false;
    H.spend(c); return true;
  }

  // ── 지니게 하기 ──
  // 지닌 것을 가방으로 (자리가 없어도 잃지 않는다). 옮긴 물건의 id
  function stowHeld(c) {
    const was = H.take(c); if (!was) return null;
    if (!Dn.addToBag(was.id, was.n, true)) Dn.run.bag.push(was);
    return was.id;
  }
  // 가방 i 번째 물건을 지니게 한다. 지니던 것은 가방으로. 턴을 쓰지 않는다
  function giveHeld(c, i) {
    const b = Dn.run.bag[i], n = Math.min(b.n, H.most(b.id));
    if (b.n > n) b.n -= n; else Dn.run.bag.splice(i, 1);
    const old = stowHeld(c); H.set(c, b.id, n);
    return old;
  }

  Object.assign(Dn, { allyUseHeld, foeUseItem, spendReviver, stowHeld, giveHeld });
})(EX.dungeon);
