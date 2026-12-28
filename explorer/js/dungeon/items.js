// 던전: 물건 줍기·던지기·쓰기
'use strict';

(Dn => {
  // ───────────────────────── 가방 ─────────────────────────
  // own: 내려놓거나 던진 내 물건을 다시 넣는다 (이 층에서 얻은 것으로 세지 않는다. js/systems/floorgot.js)
  function addToBag(id, n = 1, own = false) {
    const bag = Dn.run.bag;
    if (!ITEMS[id].stack && bag.length >= bagMax()) return false;
    if (ITEMS[id].stack && !bag.some(b => b.id === id) && bag.length >= bagMax()) return false;
    if (!own) EX.systems.floorGot.item(Game.save, id, n);
    if (ITEMS[id].stack) { const e = bag.find(b => b.id === id); if (e) { e.n += n; return true; } }
    bag.push({ id, n: ITEMS[id].stack ? n : 1 });
    if (!ITEMS[id].stack) for (let k = 1; k < n; k++) { if (bag.length >= bagMax()) return true; bag.push({ id, n: 1 }); }
    return true;
  }
  function takeFromBag(i) { const b = Dn.run.bag[i]; if (b.n > 1) b.n--; else Dn.run.bag.splice(i, 1); }

  // 놓을 칸 { x, y, r 튕긴 거리 }. 없으면 null
  function landSpot(x, y) {
    const free = (tx, ty) => Dn.floorAt(tx, ty) && !Dn.itemAt(tx, ty) && !(Dn.D.stairs.x === tx && Dn.D.stairs.y === ty) && !(Dn.D.shop && Dn.D.shop.tiles.has(Dn.idx(tx, ty)));
    for (let r = 0; r <= 3; r++) {
      const ring = [];
      for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++) {
        if (Math.max(Math.abs(xx - x), Math.abs(yy - y)) === r && free(xx, yy)) ring.push([xx, yy]);
      }
      if (ring.length) { const [tx, ty] = pick(ring); return { x: tx, y: ty, r }; }
    }
    return null;
  }
  // 떨어진 아이템을 놓는다: 그 칸이 막혀 있으면 가장 가까운 빈 바닥으로 튕겨 나간다 (3칸 안에 없으면 사라진다)
  // ignore: 자동 탐색이 주우러 가지 않을 물건 (탐험대가 던진 것). 쓰러진 적이 떨어뜨린 것은 false
  function landItem(x, y, id, n, at, ignore = true) {
    const to = landSpot(x, y);
    if (to) {
      const tx = to.x, ty = to.y, r = to.r;
      Dn.D.items.push({ x: tx, y: ty, id, n, ...(ignore ? { own: true } : {}) }); if (ignore) Dn.D.ignore.add(Dn.idx(tx, ty));   // ignore: 던진 내 물건 (own)
      if (r && Dn.D.visible[Dn.idx(x, y)]) Dn.log(L(`${jo(ITEMS[id].n, '은')} 옆으로 튕겨 나갔다.`, `The ${ITEMS[id].n} bounced to the side.`), at);
      return true;
    }
    if (Dn.D.visible[Dn.idx(x, y)]) Dn.log(L(`${jo(ITEMS[id].n, '은')} 어딘가로 사라져 버렸다...`, `The ${ITEMS[id].n} disappeared somewhere...`), at);
    return false;
  }
  // 아이템 던지기 (플레이어·적 공통): 앞으로 10칸 날아가 처음 맞은 포켓몬에게 효과, 안 맞으면 떨어진다
  function throwItem(user, id, dir) {
    const it = ITEMS[id], [dx, dy] = DIRS[dir];
    const lanes = Dn.BD.front(user, dx, dy);   // 큰 포켓몬은 앞면에서 던진다: 맞을 상대가 있는 줄로
    let [x, y] = lanes.find(([lx, ly]) => Dn.pathFrom(user, lx, ly, dir).targets.length) || lanes[0], tx = x, ty = y;
    const hits = [], pierce = Dn.sm(user, 'pierce');
    for (let i = 0, n = Dn.BD.reach(EX.data.balance.range.thrown, dx, dy); i < n; i++) {   // 대각선은 한 칸 짧다. 직선 기술처럼 벽 모서리는 지나간다. 꿰뚫어 던지기는 벽과 포켓몬을 뚫는다
      if (!Dn.inb(tx + dx, ty + dy) || (!pierce && !Dn.openAt(tx + dx, ty + dy))) break;
      tx += dx; ty += dy;
      if (Dn.openAt(tx, ty)) { x = tx; y = ty; }
      const c = Dn.creatureAt(tx, ty);
      if (!c || c === user || hits.includes(c) || (Dn.party(user) && Dn.party(c)) || (pierce && c.npc)) continue;   // 탐험대가 던진 것은 동료를 지나간다
      hits.push(c); if (!pierce) break;
    }
    user.dir = dir;
    const t0 = Dn.schedAction(user, 'Attack', 260 * Dn.spd());
    Dn.D.fx.push({ kind: 'proj', x0: user.x, y0: user.y, x1: x, y1: y, at: t0 + 60, dur: 200 * Dn.spd(), color: '#ddd', icon: it.icon });
    Dn.log(L(`${jo(Dn.nm(user), '은')} ${jo(it.n, '을')} 던졌다!`, `${Dn.nm(user)} threw ${it.n}!`), t0);
    const ht = t0 + 260 * Dn.spd();
    if (hits.some(h => !h.npc)) for (const h of hits) thrownAt(user, it, id, h, ht);
    if (pierce ? !it.throw || !hits.length : !hits.some(h => !h.npc)) landItem(x, y, id, 1, ht);
  }
  // 던진 물건에 맞았다 (빗나가지 않는다)
  function thrownAt(user, it, id, hit, ht) {
    if (Dn.hostileTo(user, hit) && Dn.skillAt('thrown', hit, { id, at: ht }).stop) return;
    if (it.throw === 'dmg') {
        let v = Math.floor((it.pow ? EX.systems.combat.thrown(user, hit, it.pow) : it.v) * (abilityOf(user).klutz ? 1.5 : 1) * (1 + Dn.sm(user, 'pitch')));
        if (!user.player) v = Math.min(v, Math.ceil(hit.maxhp * 0.3));   // 적이 던진 건 최대 HP의 30%까지 (초반에 한 방에 쓰러지지 않게)
        Dn.log(L(`${jo(Dn.nm(hit), '은')} ${v}의 데미지를 입었다.`, `${Dn.nm(hit)} took ${v} damage.`), ht); Dn.damage(hit, v, user, ht); }
    else if (it.throw) Dn.inflict(hit, it.throw === 'sleep' ? 'slp' : it.throw, ht, true, user);
    else if (!it.stack && !Dn.sm(user, 'pierce')) landItem(hit.x, hit.y, id, 1, ht);
  }

  // 구미·영양제를 먹어서 오를 능력치가 남았는지 (v1.06: 최대인데도 먹어서 없어지던 문제)
  function gummyCanRise(c, it) {
    if (Dn.D.dg.endless) { const eb = (Dn.run.eb && Dn.run.eb[c.mon || c.sp]) || {}; return it.gummy.some(k => (eb[k] || 0) < endlessGummyCap(k)); }
    return EX.systems.iq.useful(eater(c), c.boost, gummyId(it), c);
  }
  const gummyId = it => Object.keys(GUMMIES).find(id => ITEMS[id] === it);
  const eater = c => (!Dn.D.dg.daily && Dn.monOf(c)) || { sp: c.sp, iq: EX.data.balance.iq.max };   // 기록에 남지 않는 곳(오늘의 도전)에서는 능력치만
  const fill = (p, v) => v * (1 + Dn.sm(p, 'belly'));   // 생존 전문가
  // 구미 (js/systems/iq.js): IQ 와 우정은 캐릭터 기록에 남는다. 능력치는 일반 던전이면 영구, 로그라이크면 그 탐험 동안만
  function eatGummy(c, it, at) {
    const Q = EX.systems.iq, id = gummyId(it), who = eater(c), keep = Dn.run.mode === 'normal' && who === Dn.monOf(c);
    const { boost, ups, gain, learned, stage } = Q.eat(who, c.boost, id, Q.bonds(Game.save, who.id), Math.random, c);
    c.boost = boost; if (keep) who.boost = { ...boost };
    Dn.loadSkills(c); recalc(c);
    if (gain) Dn.log(L(`${Dn.nm(c)}의 IQ +${gain} (${Q.of(who)})`, `${Dn.nm(c)}'s IQ +${gain} (${Q.of(who)})`), at);
    if (ups.length) Dn.log(`${Dn.nm(c)}: ${ups.map(([k, n]) => `${STAT_KO[k]} +${n}`).join(', ')} ${keep ? L('(영구)', '(permanent)') : L('(이번 탐험 동안)', '(for this run)')}`, at);
    if (stage) Dn.log(L(`💛 ${jo(Dn.nm(c), '과')}의 우정이 ${stage}단계가 되었다!`, `💛 Your bond with ${Dn.nm(c)} reached stage ${stage}!`), at);
    for (const r of learned) Dn.log(L(`💡 ${jo(Dn.nm(c), '은')} ${jo(Dn.SK.name(r), '을')} 익혔다!`, `💡 ${Dn.nm(c)} learned ${Dn.SK.name(r)}!`), at);
    if (ups.length || learned.length) Sound.play('levelup', at);
    keepRunBoost(c); Game.persist();
  }
  // 이어하기 기록에도 바로 남긴다 (새로고침하면 먹은 것만 사라지지 않게)
  function keepRunBoost(c) { const sr = Game.save.run; if (c.player && sr && sr.p && sr.dungeon === Dn.run.dungeon) sr.p.boost = c.boost; }
  const vitCanRise = (c, it) => { const ch = Dn.monOf(c); return !!ch && EX.systems.iq.vitOpen(ch, ch.boost, it.vit); };
  // 영양제 (v1.06): 던전에서도 먹을 수 있다. 마을에서 먹은 것과 같이 캐릭터 기록에 영구히 남는다
  function useVitamin(c, it, at) {
    const ch = Dn.monOf(c); if (!ch) return;
    ch.boost = { ...(ch.boost || {}), [it.vit]: ((ch.boost || {})[it.vit] || 0) + 1 };
    if (Dn.run.mode === 'normal' || Dn.D.dg.endless) { c.boost = { ...(c.boost || {}), [it.vit]: ch.boost[it.vit] }; recalc(c); keepRunBoost(c); }   // 일반 던전·끝없는 던전은 바로 반영 (다른 로그라이크는 나온 뒤에)
    Game.persist();
    Dn.log(L(`${Dn.nm(c)}의 ${STAT_KO[it.vit]}이 영구히 올랐다! (${ch.boost[it.vit]}/${VITAMIN_MAX})`, `${Dn.nm(c)}'s ${STAT_KO[it.vit]} rose permanently! (${ch.boost[it.vit]}/${VITAMIN_MAX})`), at); Sound.play('levelup', at);
  }
  // 자뭉열매: HP 가 가득할 때 먹으면 최대 HP 가 오른다. 영양제와 같은 곳에 남고 같은 던전에서 바로 듣는다. 올랐으면 true
  function fullUp(c, it, at) {
    const ch = c.hp >= c.maxhp && !c.tf && !Dn.D.dg.daily && Dn.monOf(c), up = ch ? EX.systems.iq.berryUp(ch, it.fullUp) : 0; if (!up) return false;
    if (Dn.run.mode === 'normal' || Dn.D.dg.endless) { c.boost = { ...(c.boost || {}), berry: ch.boost.berry }; recalc(c); c.hp = c.maxhp; keepRunBoost(c); }
    Game.persist();
    Dn.log(L(`${Dn.nm(c)}의 최대 HP가 영구히 ${up} 올랐다!`, `${Dn.nm(c)}'s max HP rose by ${up} permanently!`), at); Sound.play('levelup', at);
    return true;
  }
  // 여러 개 내려놓기 (v1.10 보강): 발밑부터 가까운 빈 바닥(3칸 안, 계단·함정·아이템 없는 곳)에 하나씩. 한 턴
  function dropSpots(n) {
    const p = Dn.P(), out = [], seen = new Set([Dn.idx(p.x, p.y)]), q = [[p.x, p.y]];
    while (q.length && out.length < n) {
      const [x, y] = q.shift();
      if (Dn.floorAt(x, y) && !Dn.itemAt(x, y) && !(x === Dn.D.stairs.x && y === Dn.D.stairs.y) && !Dn.D.traps.some(t => t.x === x && t.y === y)) out.push({ x, y });
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy;
        if (Math.max(Math.abs(nx - p.x), Math.abs(ny - p.y)) > 3 || seen.has(Dn.idx(nx, ny)) || !Dn.floorAt(nx, ny)) continue;
        seen.add(Dn.idx(nx, ny)); q.push([nx, ny]);
      }
    }
    return out;
  }
  function dropMany(slots) {
    const pick = [...new Set(slots)].filter(i => Dn.run.bag[i]).sort((a, b) => a - b);
    const spots = dropSpots(pick.length);
    if (!pick.length || !spots.length) { Dn.log(L('여기에는 내려놓을 수 없다.', "You can't put it down here."), Dn.now()); return false; }
    const done = pick.slice(0, spots.length);
    done.forEach((i, k) => { const b = Dn.run.bag[i]; Dn.D.items.push({ x: spots[k].x, y: spots[k].y, id: b.id, n: b.n, own: true }); Dn.D.ignore.add(Dn.idx(spots[k].x, spots[k].y)); });
    [...done].reverse().forEach(i => Dn.run.bag.splice(i, 1));
    Dn.log(L(`아이템 ${done.length}개를 내려놓았다.${done.length < pick.length ? ` (자리가 없어 ${pick.length - done.length}개는 가방에 남았다)` : ''}`, `Put down ${done.length} items.${done.length < pick.length ? ` (${pick.length - done.length} stayed in the bag for lack of space)` : ''}`), Dn.T.base);
    return true;
  }
  function useItem(slot, mode, moveIdx, allyIdx) {
    const p = Dn.P(), b = Dn.run.bag[slot]; if (!b) return false;
    const it = ITEMS[b.id];
    const at = Dn.T.base;
    if (mode === 'ally' || mode === 'revive') return useOnAlly(slot, mode, (Dn.run.party || [])[allyIdx], moveIdx);
    if (mode === 'drop') {
      if (Dn.itemAt(p.x, p.y) || (Dn.D.stairs.x === p.x && Dn.D.stairs.y === p.y)) { Dn.log(L('여기에는 내려놓을 수 없다.', "You can't put it down here."), Dn.now()); return false; }
      Dn.D.items.push({ x: p.x, y: p.y, id: b.id, n: b.n, own: true }); Dn.run.bag.splice(slot, 1);
      Dn.D.ignore.add(Dn.idx(p.x, p.y));
      Dn.log(L(`${jo(it.n, '을')} 내려놓았다.`, `Put down ${it.n}.`), at); return true;
    }
    if (mode === 'throw') {
      takeFromBag(slot);
      throwItem(p, b.id, p.dir);
      return true;
    }
    // 사용
    if (!it.use || it.use === 'none') { Dn.log(L('지금은 사용할 수 없다.', "Can't use that now."), Dn.now()); return false; }
    if (it.use === 'gummy' && !gummyCanRise(p, it)) { Dn.log(L(`${jo(Dn.nm(p), '은')} 더 이상 능력이 오르지 않는다.`, `${Dn.nm(p)}'s stats can't go any higher.`), Dn.now()); return false; }
    if (it.use === 'vit' && !vitCanRise(p, it)) { Dn.log(L(`${Dn.nm(p)}의 ${STAT_KO[it.vit]}은 더 이상 오르지 않는다.`, `${Dn.nm(p)}'s ${STAT_KO[it.vit]} can't go any higher.`), Dn.now()); return false; }
    if (it.use === 'tm') {
      const mv = DATA.moves[it.mv];
      if (p.tf) { Dn.log(L(`${jo(Dn.nm(p), '은')} 변신 중이라 기술을 배울 수 없다.`, `${Dn.nm(p)} is transformed and can't learn moves.`), Dn.now()); return false; }
      if (!canLearnTM(p.sp, it.mv)) { Dn.log(L(`${jo(Dn.nm(p), '은')} ${jo(mv.n, '을')} 배울 수 없다.`, `${Dn.nm(p)} can't learn ${mv.n}.`), Dn.now()); return false; }
      if (p.moves.some(m => m.id === it.mv)) { Dn.log(L(`이미 ${jo(mv.n, '을')} 알고 있다.`, `Already knows ${mv.n}.`), Dn.now()); return false; }
      takeFromBag(slot);
      p.tms = [...new Set([...(p.tms || []), it.mv])];
      Progress.add('tms'); Dn.checkLater();
      Sound.play('item', at);
      Dn.log(L(`${jo(it.n, '을')} 사용했다!`, `Used ${it.n}!`), at);
      if (p.moves.length < 4) { p.moves.push(newMove(p, it.mv)); Dn.log(L(`${jo(Dn.nm(p), '은')} ${jo(mv.n, '을')} 배웠다!`, `${Dn.nm(p)} learned ${mv.n}!`), at); }
      else { Dn.D.learnQueue.push(it.mv); Dn.log(L(`(지금 배우지 않아도 마을의 기술 설정에서 언제든 넣을 수 있다)`, '(Even if you skip it now, you can set it any time in town\'s move settings)'), at); }
      return true;
    }
    takeFromBag(slot);
    if (!['heal', 'healPct', 'fullheal', 'gummy'].includes(it.use)) Sound.play('item', at);
    Dn.log(L(`${jo(it.n, '을')} ${isEdible(it) ? '먹었다' : '사용했다'}.`, `${isEdible(it) ? 'Ate' : 'Used'} ${it.n}.`), at);
    if (isEdible(it)) { const b0 = p.belly; p.belly = Math.min(100, p.belly + fill(p, BERRY_BELLY)); if (p.belly > b0) Dn.log(L(`배가 조금 찼다. (+${Math.round(p.belly - b0)})`, `Your belly filled a little. (+${Math.round(p.belly - b0)})`), at); }
    if (USES[it.use]) USES[it.use](p, it, { at, id: b.id, moveIdx });
    if (isEdible(it) && SHARED_USES.includes(it.use)) Dn.skillAt('ate', p, { id: b.id });
    return true;
  }

  // ── 물건의 효과 (ITEMS 의 use 하나 = 함수 하나). c 쓰는 포켓몬(리더나 동료), x { at, id 물건, moveIdx 고른 기술, shared 자연의 나눔으로 받았다 } ──
  const USES = {
    vit(c, it, x) { useVitamin(c, it, x.at); },
    // 볼주머니·수확: 먹는 쪽의 특성. 자연의 나눔으로 나눠 받은 것은 다시 열리지 않는다
    heal(c, it, x) {
      if (it.fullUp && !x.shared && Dn.party(c) && fullUp(c, it, x.at)) return;
      const A = abilityOf(c);
      let amt = it.use === 'heal' ? it.v : Math.floor(c.maxhp * it.v / 100);
      if (A.cheekPouch) amt = Math.floor(amt * 1.5);
      amt = Math.floor(amt * (1 + Dn.sm(c, 'gut')));
      Dn.heal(c, amt, x.at);
      if (A.harvest && !x.shared && Dn.party(c) && Math.random() < 0.5) { addToBag(x.id); Dn.abLog(c, L(`${jo(it.n, '이')} 다시 열렸다!`, `${it.n} grew back!`), x.at); }
    },
    healPct(c, it, x) { this.heal(c, it, x); },
    fullheal(c, it, x) {
      if (c.player) { Dn.heal(c, c.maxhp, x.at); c.status = null; Dn.log(L('몸 상태가 완전히 좋아졌다!', 'Fully restored!'), x.at); }
      else { c.status = null; Dn.heal(c, c.maxhp, x.at); }
    },
    // 떨어진 능력은 리샘열매만 (치료씨는 상태이상만)
    cure(c, it, x) {
      c.status = null;
      if (it.clearDrops) { EX.systems.change.clear(c); c.stages = Object.fromEntries(Object.entries(c.stages).filter(([, v]) => v > 0)); }
      if (Dn.party(c) || Dn.seen(c)) Dn.log(c.player ? L('몸 상태가 좋아졌다!', 'You feel better!') : L(`${Dn.nm(c)}의 몸 상태가 좋아졌다!`, `${Dn.nm(c)} feels better!`), x.at);
    },
    cureOne(c, it, x) {
      if (c.status !== it.st) { Dn.log(L('하지만 효과가 없었다...', 'But it had no effect...'), x.at); return; }
      c.status = null;
      if (Dn.party(c) || Dn.seen(c)) Dn.log(c.player ? L(`${STATUS_NAMES[it.st]} 상태가 나았다!`, `${STATUS_NAMES[it.st]} was cured!`) : L(`${Dn.nm(c)}의 ${STATUS_NAMES[it.st]} 상태가 나았다!`, `${Dn.nm(c)}'s ${STATUS_NAMES[it.st]} was cured!`), x.at);
    },
    pp(c, it, x) {
      c.moves.forEach(m => m.pp = m.max);
      Dn.log(c.player ? L('모든 기술의 PP가 회복되었다!', 'Restored the PP of every move!') : L(`${Dn.nm(c)}의 모든 기술의 PP가 회복되었다!`, `Restored the PP of all of ${Dn.nm(c)}'s moves!`), x.at);
    },
    ppSome(c, it, x) {
      c.moves.forEach(m => m.pp = Math.min(m.max, m.pp + it.v));
      Dn.log(c.player ? L(`모든 기술의 PP가 ${it.v}씩 회복되었다!`, `Restored ${it.v} PP to every move!`) : L(`${Dn.nm(c)}의 모든 기술의 PP가 ${it.v}씩 회복되었다!`, `Restored ${it.v} PP to each of ${Dn.nm(c)}'s moves!`), x.at);
    },
    // 고른 기술 하나 (고르지 않았으면 PP가 가장 많이 빈 기술)
    ppOne(c, it, x) {
      const m = c.moves[x.moveIdx] || [...c.moves].sort((a, b) => (b.max - b.pp) - (a.max - a.pp))[0]; if (!m) return;
      m.pp = Math.min(m.max, m.pp + it.v);
      Dn.log(c.player ? L(`${DATA.moves[m.id].n}의 PP가 ${it.v} 회복되었다!`, `Restored ${it.v} PP to ${DATA.moves[m.id].n}!`) : L(`${Dn.nm(c)}의 ${DATA.moves[m.id].n} PP가 ${it.v} 회복되었다!`, `Restored ${it.v} PP to ${Dn.nm(c)}'s ${DATA.moves[m.id].n}!`), x.at);
    },
    // 동료의 구미도 바로 기록에 남는다. 끝없는 던전에서는 그 탐험 동안만 크게
    gummy(c, it, x) {
      if (c.player) { Dn.setFace('Happy', 1500); c.belly = Math.min(100, c.belly + fill(c, EX.systems.iq.belly(c.sp, x.id))); Dn.log(L('배가 조금 불러졌다!', 'Your belly filled a bit!'), x.at); }
      if (Dn.D.dg.endless) Dn.endlessGummy(c, it, x.at); else eatGummy(c, it, x.at);
    },
    levelup(c, it, x) {
      const need = Math.max(0, Dn.expNeed(c.sp, c.lv + 1) - c.exp);
      if (c.player) Dn.gainExp(need, x.at); else Dn.allyExp(c, need, x.at);
    },
    // 아래는 리더만 쓴다
    food(c, it, x) { Dn.setFace('Happy', 1500); c.belly = Math.min(100, c.belly + fill(c, it.v) * (abilityOf(c).gluttony ? 1.5 : 1)); Dn.log(L('배가 불러졌다!', 'Your belly is full!'), x.at); },
    chesto(c, it, x) { if (c.status === 'slp') c.status = null; c.noSleep = true; Dn.log(L('눈이 번쩍 뜨였다! 이 층에서는 잠들지 않는다.', "Wide awake! You won't fall asleep on this floor."), x.at); },
    statRandom(c, it, x) { Dn.statChange(c, pick([2, 3, 4, 5, 6]), 2, x.at, c); },
    critUp(c, it, x) { Dn.focus(c, 2, x.at); },
    blast(c, it, x) {
      const [dx, dy] = DIRS[c.dir]; const t = c.big ? Dn.frontFoes(c, c.dir)[0] : Dn.creatureAt(c.x + dx, c.y + dy);
      Dn.D.fx.push({ kind: 'ring', x: c.x + dx * (1 + Dn.BD.r(c)), y: c.y + dy * (1 + Dn.BD.r(c)), at: x.at, dur: 400, color: '#ff7a2a' });
      if (t && Dn.hostileTo(c, t) && abilityOf(t).blastImmune) Dn.abLog(t, L(`${jo(Dn.nm(t), '은')} 폭발을 막아냈다!`, `${Dn.nm(t)} withstood the blast!`), x.at);
      else if (t && Dn.hostileTo(c, t)) { Dn.log(L(`불꽃을 내뿜었다! ${jo(Dn.nm(t), '은')} ${it.v}의 데미지를 입었다.`, `${c.player ? 'You' : Dn.nm(c)} breathed fire! ${Dn.nm(t)} took ${it.v} damage.`), x.at); Dn.damage(t, it.v, c, x.at + 150); }
      else Dn.log(L('불꽃을 내뿜었지만 아무도 없었다.', 'You breathed fire, but no one was there.'), x.at);
    },
    warp(c, it, x) {
      const t = Dn.randomRoomTile({ far: 6 });
      if (t) { c.x = t.x; c.y = t.y; c.tween = null; Dn.log(L('어딘가로 순간이동했다!', 'Warped somewhere!'), x.at); Dn.onStep(); }
    },
    escape(c, it, x) { Dn.D.prompts.push(() => Game.endRun('escape')); },
    map(c, it, x) { Dn.D.explored.fill(1); Dn.D.traps.forEach(t => t.seen = true); Dn.log(L('층의 구조와 함정이 밝혀졌다!', 'The floor layout and traps were revealed!'), x.at); },
    allsleep(c, it, x) { Dn.hostilesVisible().forEach(e => Dn.inflict(e, 'slp', x.at, true)); },
    stat(c, it, x) { Dn.statChange(c, it.st, it.v, x.at, c); },
    radar(c, it, x) { Dn.D.radar = true; Dn.log(L('층의 적과 아이템 위치를 알게 되었다!', 'You now know where the enemies and items on this floor are!'), x.at); },
    trapbust(c, it, x) { Dn.D.traps = []; Dn.log(L('층의 함정이 모두 사라졌다!', 'All traps on this floor disappeared!'), x.at); },
    allpar(c, it, x) { Dn.hostilesVisible().forEach(e => Dn.inflict(e, 'par', x.at, true, c)); },
    allslow(c, it, x) { Dn.hostilesVisible().forEach(e => Dn.statChange(e, 6, -2, x.at, c)); },
  };

  // ── 동료에게 아이템 쓰기: 회복·상태이상·PP 아이템, 부활씨는 쓰러진 동료를 되살린다 ──
  const SHARED_USES = ['heal', 'healPct', 'fullheal', 'cure', 'cureOne', 'pp', 'ppSome', 'ppOne'];   // 자연의 나눔으로 동료도 받는 효과
  const ALLY_USES = ['heal', 'healPct', 'fullheal', 'cure', 'cureOne', 'pp', 'ppSome', 'ppOne', 'gummy', 'vit', 'levelup', 'tm'];
  // shared: 리더가 먹은 것의 효과만 나눈다 (자연의 나눔)
  function useOnAlly(slot, mode, a, moveIdx, shared) {
    const itemId = Dn.run.bag[slot].id, it = ITEMS[itemId], at = Dn.T.base;
    if (!a) return false;
    if (mode === 'revive') {
      if (!a.fainted || Dn.run.bag[slot].id !== 'reviver') return false;
      const p = Dn.P(), spot = Dn.bfs(p.x, p.y, (x, y) => !Dn.creatureAt(x, y), { max: 400 });
      if (!spot) { Dn.log(L('되살릴 자리가 없다.', 'No room to revive.'), Dn.now()); return false; }
      takeFromBag(slot);
      Object.assign(a, { fainted: false, dead: false, deadAt: 0, hp: a.maxhp, status: null, statusT: 0, stages: {}, statMuls: {}, critBoost: 0, x: spot.x, y: spot.y, tween: null, act: null, charging: null, rampage: null, recharge: false, struck: new Set(), target: null });
      Dn.refillPP(a);
      Dn.D.corpses = Dn.D.corpses.filter(c => c !== a); Dn.D.mons.push(a);
      Sound.play('item', at); Dn.log(L(`부활씨의 힘으로 ${jo(Dn.nm(a), '이')} 되살아났다! (PP도 모두 회복)`, `${Dn.nm(a)} was revived by the Reviver Seed! (PP fully restored too)`), at); Dn.popup(a, 'REVIVE', '#ffe066', at + 150);
      Dn.tell('party'); return true;
    }
    if (a.fainted || !Dn.D.mons.includes(a) || !ALLY_USES.includes(it.use)) return false;
    if (it.use === 'gummy' && !gummyCanRise(a, it)) { Dn.log(L(`${jo(Dn.nm(a), '은')} 더 이상 능력이 오르지 않는다.`, `${Dn.nm(a)}'s stats can't go any higher.`), Dn.now()); return false; }
    if (it.use === 'vit' && !vitCanRise(a, it)) { Dn.log(L(`${Dn.nm(a)}의 ${STAT_KO[it.vit]}은 더 이상 오르지 않는다.`, `${Dn.nm(a)}'s ${STAT_KO[it.vit]} can't go any higher.`), Dn.now()); return false; }
    if (it.use === 'tm') {   // 동료 기술머신: 배운 기술은 캐릭터 기록에도 남는다 (동료 창의 기술 바꾸기·마을 기술 설정에서 넣고 뺄 수 있다)
      const mv = DATA.moves[it.mv], ch = Dn.monOf(a);
      if (a.tf) { Dn.log(L(`${jo(Dn.nm(a), '은')} 변신 중이라 기술을 배울 수 없다.`, `${Dn.nm(a)} is transformed and can't learn moves.`), Dn.now()); return false; }
      if (!canLearnTM(a.sp, it.mv)) { Dn.log(L(`${jo(Dn.nm(a), '은')} ${jo(mv.n, '을')} 배울 수 없다.`, `${Dn.nm(a)} can't learn ${mv.n}.`), Dn.now()); return false; }
      if (a.moves.some(m => m.id === it.mv) || (ch && (ch.tms || []).includes(it.mv))) { Dn.log(L(`${jo(Dn.nm(a), '은')} 이미 ${jo(mv.n, '을')} 알고 있다.`, `${Dn.nm(a)} already knows ${mv.n}.`), Dn.now()); return false; }
      takeFromBag(slot);
      a.tms = [...new Set([...(a.tms || []), it.mv])];
      if (ch) ch.tms = [...new Set([...(ch.tms || []), it.mv])];
      Progress.add('tms'); Dn.checkLater();
      Sound.play('item', at);
      Dn.log(L(`${Dn.nm(a)}에게 ${jo(it.n, '을')} 사용했다!`, `Used ${it.n} on ${Dn.nm(a)}!`), at);
      if (a.moves.length < 4) { a.moves.push(newMove(a, it.mv)); if (ch) ch.moves = a.moves.map(m => m.id); Dn.log(L(`${jo(Dn.nm(a), '은')} ${jo(mv.n, '을')} 배웠다!`, `${Dn.nm(a)} learned ${mv.n}!`), at); }
      else Dn.log(L(`${jo(Dn.nm(a), '은')} ${jo(mv.n, '을')} 배울 수 있게 됐다! (동료 창의 기술 바꾸기에서 넣을 수 있다)`, `${Dn.nm(a)} can now use ${mv.n}! (Set it from Change moves in the team window)`), at);
      return true;
    }
    takeFromBag(slot);
    Sound.play('item', at);
    Dn.log(L(`${Dn.nm(a)}에게 ${jo(it.n, '을')} 주었다.`, `Gave ${it.n} to ${Dn.nm(a)}.`), at);
    USES[it.use](a, it, { at, id: itemId, moveIdx, shared });
    return true;
  }

  // 발밑의 아이템 (돈·의뢰품·상점 물건 제외)
  function footItem() {
    const p = Dn.P(), it = Dn.itemAt(p.x, p.y);
    return it && !it.money && it.id !== 'quest' && !it.price && ITEMS[it.id] ? it : null;
  }
  function footAction(mode, slot, ally) {
    const p = Dn.P(), it = footItem(); if (!it) return false;
    const I = ITEMS[it.id];
    if (mode === 'pick') {
      if (!addToBag(it.id, it.n, it.own)) { Dn.log(L('가방이 가득 찼다.', 'The bag is full.'), Dn.now()); return false; }
      Dn.D.items = Dn.D.items.filter(i => i !== it);
      Sound.play('pickup', Dn.T.base); Dn.log(L(`${jo(I.n, '을')} 주웠다.`, `Picked up ${I.n}.`) + (it.n > 1 ? ` (${it.n})` : ''), Dn.T.base);
      return true;
    }
    if (mode === 'swap') {
      const b = Dn.run.bag[slot]; if (!b) return false;
      Dn.run.bag.splice(slot, 1);
      Dn.D.items = Dn.D.items.filter(i => i !== it);
      addToBag(it.id, it.n, it.own);
      Dn.D.items.push({ x: p.x, y: p.y, id: b.id, n: b.n, own: true }); Dn.D.ignore.add(Dn.idx(p.x, p.y));
      Dn.log(L(`${jo(ITEMS[b.id].n, '을')} 내려놓고 ${jo(I.n, '을')} 주웠다.`, `Put down ${ITEMS[b.id].n} and picked up ${I.n}.`), Dn.T.base);
      return true;
    }
    if (mode === 'throw') {
      if (it.n > 1) it.n--; else Dn.D.items = Dn.D.items.filter(i => i !== it);
      throwItem(p, it.id, p.dir);
      return true;
    }
    if (mode === 'use' || mode === 'ally' || mode === 'revive') {
      // 발밑의 아이템을 잠깐 가방 끝에 넣고 그대로 쓴다 (가방이 가득 차 있어도). 못 쓰면 다시 바닥에 둔다. ally·revive: 동료에게 (v0.102 보강)
      const one = { id: it.id, n: 1 };
      Dn.run.bag.push(one);
      const ok = mode === 'use' ? useItem(Dn.run.bag.length - 1, 'use', slot) : useItem(Dn.run.bag.length - 1, mode, slot, ally);
      const k = Dn.run.bag.indexOf(one); if (k >= 0) Dn.run.bag.splice(k, 1);
      if (!ok) return false;
      if (it.n > 1) it.n--; else Dn.D.items = Dn.D.items.filter(i => i !== it);
      return true;
    }
    return false;
  }

  Object.assign(Dn, { addToBag, takeFromBag, landSpot, landItem, throwItem, dropMany, useItem, USES, ALLY_USES, useOnAlly, footItem, footAction });
})(EX.dungeon);
