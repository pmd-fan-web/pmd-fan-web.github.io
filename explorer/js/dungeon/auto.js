// 던전: 자동 이동과 자동 전투
'use strict';

(Dn => {
  // ───────────────────────── 자동 행동 (돌죽 스타일) ─────────────────────────
  function startAuto(kind, extra = {}) {
    if (!Dn.D || Dn.D.dead) return;
    // O: 적이 보이면 자동 전투 한 턴 (예전 Tab), 아니면 자동 이동 (적을 만나면 멈춘다)
    if (kind === 'explore' && engageable().length) { autoFight(); return; }   // 닿지 않는 적(웅덩이 위 등)만 보이면 그냥 자동 이동
    if (kind !== 'fight' && (kind === 'rest' ? Dn.hostilesVisible() : engageable()).length) { Dn.log(L('근처에 적이 있어서 할 수 없다!', "Can't do that with enemies nearby!"), Dn.now()); return; }
    if (kind === 'rest' && Dn.P().hp >= Dn.P().maxhp && !Dn.P().status) { Dn.log(L('휴식할 필요가 없다.', 'No need to rest.'), Dn.now()); return; }
    Dn.D.auto = { kind, hp: Dn.P().hp, n: 0, ...extra };
  }
  function stopAuto(msg) {
    if (!Dn.D || !Dn.D.auto) return;
    Dn.D.auto = null;
    if (msg) Dn.log(msg, Dn.now());
  }
  const AUTO_ITEM_REACH = 12;
  const bagFits = id => Dn.run.bag.length < bagMax() || (ITEMS[id] && ITEMS[id].stack && Dn.run.bag.some(b => b.id === id));
  function isFrontier(x, y) {
    if (!Dn.D.explored[Dn.idx(x, y)] || !Dn.floorAt(x, y)) return false;
    for (const [dx, dy] of DIRS) if (Dn.inb(x + dx, y + dy) && !Dn.D.explored[Dn.idx(x + dx, y + dy)]) return true;
    return false;
  }
  function autoTick() {
    const a = Dn.D.auto, p = Dn.P();
    if (!a) return;
    const chip = Dn.D.wxChip || 0; Dn.D.wxChip = 0;   // 모래바람 데미지는 '공격을 받았다'로 치지 않는다 (HP가 위험해지면 멈춘다)
    if ((p.hp + chip < a.hp || (chip && p.hp <= p.maxhp * DANGER_HP)) && a.kind !== 'fight') { stopAuto(p.belly <= 0 ? L('배가 고파서 HP가 줄고 있다! 무언가 먹어야 한다.', 'Hunger is draining HP! Eat something.') : L('공격을 받았다!', 'You were attacked!')); return; }
    a.hp = p.hp;
    if (++a.n > 800) { stopAuto(); return; }
    if (a.kind === 'fight') { autoFight(); Dn.D.auto = null; return; }
    if ((a.kind === 'rest' ? Dn.hostilesVisible() : engageable()).length) { stopAuto(L('적이 나타났다! (O: 자동 전투 한 턴)', 'An enemy appeared! (O: one turn of auto battle)')); return; }
    if (a.kind === 'rest') {
      if (p.hp >= p.maxhp && !p.status) { stopAuto(L('HP가 가득 찼다.', 'HP is full.')); return; }
      if (p.belly <= 0) { stopAuto(); return; }
      Dn.act({ t: 'wait' }); return;
    }
    let step = null;
    const AO = { known: true, blockMons: true, seenOnly: true, self: p, avoidTraps: true, passAllies: true, straight: { dir: p.dir } };
    if (a.kind === 'travel') {
      if (Dn.BD.covers(p, a.x, a.y)) { stopAuto(); return; }
      step = Dn.bfs(p.x, p.y, (x, y) => Dn.BD.covers({ x, y, big: p.big }, a.x, a.y), AO);
      if (!step) { stopAuto(L('그곳까지 갈 수 없다.', "Can't get there.")); return; }
    } else {
      // 자동 탐색은 계단 칸을 밟고 지나가지 않는다 (계단으로 갈 때만 밟는다, v0.99)
      if (Dn.D.stairs) AO.avoid = (x, y) => Dn.BD.covers({ x, y, big: p.big }, Dn.D.stairs.x, Dn.D.stairs.y);
      // 구조 의뢰 대상이 보이면 옆까지 가서 멈춘다 (한 번 멈춘 뒤에는 다시 O를 누르면 그냥 지나간다)
      const sos = Dn.D.mons.find(m => m.npc && m.mission && Dn.seen(m) && !(Dn.D.npcSeen && Dn.D.npcSeen.has(m)));
      if (sos) {
        if (Dn.cheb(sos, p) <= 1) {
          (Dn.D.npcSeen = Dn.D.npcSeen || new Set()).add(sos);
          stopAuto(L(`구조할 ${jo(spName(sos.sp), '이')} 바로 옆에 있다! (그쪽으로 움직이면 구조)`, `${spName(sos.sp)}, who needs rescue, is right next to you! (Move toward it to rescue)`)); return;
        }
        step = Dn.bfs(p.x, p.y, (x, y) => Dn.cheb(sos, { x, y, big: p.big }) <= 1, AO);
        if (!a.toSos) { a.toSos = true; Dn.log(L(`구조할 ${jo(spName(sos.sp), '을')} 발견했다!`, `Found ${spName(sos.sp)}, who needs rescue!`), Dn.now()); }
      }
      // 켈리몬 상점: 상인이 처음 보이면 옆까지 가서 멈춘다 (v0.99)
      const shop = !step && Dn.D.mons.find(m => m.shopkeeper && m.npc && m.hp > 0 && Dn.seen(m));
      if (shop && !Dn.D.shopNoted) {
        if (Dn.cheb(shop, p) <= 1) { Dn.D.shopNoted = true; stopAuto(L('켈리몬 상점이 바로 앞에 있다! (켈리몬 쪽으로 움직이면 상점 · O: 계속 탐색)', 'A Kecleon Shop is right ahead! (Move toward Kecleon to shop · O: keep exploring)')); return; }
        step = Dn.bfs(p.x, p.y, (x, y) => Dn.cheb(shop, { x, y, big: p.big }) <= 1, AO);
        if (step && !a.toShop) { a.toShop = true; Dn.log(L('켈리몬 상점을 발견했다!', 'Found a Kecleon Shop!'), Dn.now()); }
      }
      // 계단이 처음 보이면 앞까지 가서 멈춘다 (구조 대상처럼. 다시 O를 누르면 남은 곳을 계속 탐색, v0.99)
      const st = Dn.D.stairs;
      if (!step && st && !Dn.D.stairsNoted && !Dn.D.stairsHidden && Dn.D.explored[Dn.idx(st.x, st.y)]) {
        const d = Dn.cheb(st, p);
        if (d <= 1) { Dn.D.stairsNoted = true; stopAuto(d ? L(`계단이 바로 앞에 있다! (계단으로 움직이면 ${Dn.goWord()}간다 · O: 계속 탐색)`, `The stairs are right ahead! (Move onto them to go ${Dn.goWord()} · O: keep exploring)`) : L('계단 위에 있다! (O: 계속 탐색)', "You're on the stairs! (O: keep exploring)")); return; }
        step = Dn.bfs(p.x, p.y, (x, y) => Dn.cheb(st, { x, y, big: p.big }) === 1, AO);
        if (step && !a.toStairsSeen) { a.toStairsSeen = true; Dn.log(L('계단을 발견했다!', 'Found the stairs!'), Dn.now()); }
      }
      // 아이템: 이미 본 바닥의 아이템 (일부러 내려놓거나 던진 것은 빼고, 가방이 가득 차 못 주운 것은 지금 들어갈 자리가 있으면)
      const wantItem = (x, y) => {
        const it = Dn.itemAt(x, y), k = Dn.idx(x, y);
        if (!it || it.price || !Dn.D.explored[k] || Dn.D.ignore.has(k)) return false;
        return !(Dn.D.fullSkip && Dn.D.fullSkip.has(k)) || it.money || it.id === 'quest' || bagFits(it.id);
      };
      // 가까운(AUTO_ITEM_REACH걸음 안) 아이템은 안 가 본 곳보다 먼저 줍는다. 그보다 멀면 가까운 쪽부터
      if (!step) { const s = Dn.bfs(p.x, p.y, wantItem, AO); if (s && s.len <= AUTO_ITEM_REACH) step = s; }
      if (!step) step = Dn.bfs(p.x, p.y, (x, y) => wantItem(x, y) || isFrontier(x, y), AO);
      if (!step && p.big && (Dn.D.stairsHidden || !Dn.D.explored[Dn.idx(Dn.D.stairs.x, Dn.D.stairs.y)] || (!Dn.onStairs(p) && !Dn.bfs(p.x, p.y, (x, y) => Dn.BD.covers({ x, y, big: p.big }, Dn.D.stairs.x, Dn.D.stairs.y), { ...AO, avoid: null })))) { stopAuto(L('몸이 커서 더 갈 수 있는 곳이 없다.', 'Too big to go any further.')); return; }
      if (!step) {
        const s = Dn.D.stairs;
        if (!Dn.D.stairsHidden && Dn.D.explored[Dn.idx(s.x, s.y)]) {
          if (Dn.onStairs(p)) { stopAuto(); Dn.D.prompts.push(Game.save.settings.autoDescend ? Dn.descend : Dn.stairsPrompt); return; }
          step = Dn.bfs(p.x, p.y, (x, y) => Dn.BD.covers({ x, y, big: p.big }, s.x, s.y), AO);
          if (!step) { stopAuto(L('계단까지 갈 수 없다.', "Can't reach the stairs.")); return; }
          if (!a.toStairs) { a.toStairs = true; Dn.log(L('탐색 완료. 계단으로 향한다.', 'Exploration done. Heading to the stairs.'), Dn.now()); }
        } else { stopAuto(L('더 이상 탐색할 곳이 없다.', 'Nowhere left to explore.')); return; }
      }
    }
    const r = Dn.act({ t: 'move', dir: dirIndex(step.fx - p.x, step.fy - p.y) });
    if (!r) stopAuto();
  }
  const AUTO_STOP_HP = 0.3;   // 자동 전투는 HP가 이보다 낮으면 멈춘다
  // 자동으로 상대할 수 있는 적 (v0.100): 지금 공격이 닿거나(옆·직선 기술·주변 기술), 바닥으로 걸어가 옆에 설 수 있는 적.
  //  물·용암 웅덩이 한가운데처럼 닿지 않는 적은 무시하고 자동 이동을 이어 간다 (가까워져서 닿게 되면 그때 싸운다)
  // 선공기(앞 2칸)로 지금 칠 수 있는지: 바로 옆(벽 모서리 너머 대각선 포함), 또는 직선 2칸 (사이 칸이 비었거나 동료)
  const reachSlots = p => (p.big ? [] : p.moves).map((m, i) => i).filter(i => { const m = p.moves[i]; return m.pp > 0 && DATA.moves[m.id] && DATA.moves[m.id].r === 'f' && MOVE_RULES[m.id]?.reach >= 2 && !repeatBlocked(p, m.id, Dn.D.turn); });
  function reachHit(p, f) {
    const [dx, dy] = Dn.BD.vec(p, f), dist = Math.max(Math.abs(dx), Math.abs(dy));
    if (dist === 1) return true;
    if (dist !== 2 || !(dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy))) return false;
    const sx = Math.sign(dx), sy = Math.sign(dy), mx = p.x + sx, my = p.y + sy, mid = Dn.creatureAt(mx, my);
    return Dn.openAt(mx, my) && (!mid || (Dn.party(p) && Dn.party(mid))) && Dn.diagOK(p.x, p.y, sx, sy) && Dn.diagOK(mx, my, sx, sy);
  }
  // 지금 실제로 쓰일 기술 (자동 전투·AI가 사거리를 판단할 때, v1.06): 와이드포스는 사이코필드에서 땅에 있으면 주변 범위
  // 자동 전투·AI가 고를 때 보는 기술: 와이드포스(사이코필드), 웨더볼(날씨에 따른 타입, 데미지 2배)
  // 어시스트파워·기어오르기: 탐험대(리더·동료)는 실제로 칠 때와 같은 위력으로 본다
  const liveMove = (c, id) => { const m = plainMove(c, id), g = m && Dn.GM.move(c, m, id); return g ? g.move : m; };   // 배틀 기믹을 쓰는 동안 달라진 기술
  const plainMove = (c, id) => {
    const m = DATA.moves[id] && EX.systems.foeMoves.capped(c, id, DATA.moves[id]); if (!m) return m;
    const R = MOVE_RULES[id];
    if (R?.pow === 'stored' && Dn.party(c)) return Dn.powered(c, null, m, R);
    if (id === EXPANDING_FORCE && CUR_TERRAIN === 'psychic' && grounded(c)) return { ...m, r: 'r' };
    const wbT = R?.weatherBall && { sun: 10, rain: 11, sand: 6, snow: 15 }[abilityOf(c).megaSol ? 'sun' : weatherNow()];
    return wbT ? { ...m, t: wbT, mul: 2 } : m;
  };
  // 목표를 고를 때와 점수를 매길 때 같은 사용 조건을 확인한다 (코골기·꿈먹기 포함).
  function autoMove(p, tgt, m) {
    if (m.pp <= 0 || Dn.moveOff(p, m.id) || selfKOBlocked(p, m.id) || repeatBlocked(p, m.id, Dn.D.turn)) return null;
    const R = MOVE_RULES[m.id];
    if ((p.status === 'slp') !== !!R?.needSleepSelf || (R?.needSleepTarget && tgt.status !== 'slp')) return null;
    const mv = liveMove(p, m.id);
    return p.tauntT && mv?.c === 1 ? null : mv;
  }
  function canHitNow(p, f) {
    const [dx, dy] = Dn.BD.vec(p, f), dist = Math.max(Math.abs(dx), Math.abs(dy)), dir = dist ? dirIndex(dx, dy) : 0;
    if (dist <= 2 && reachSlots(p).some(i => autoMove(p, f, p.moves[i])) && reachHit(p, f)) return true;
    if (Dn.touching(p, f)) return true;
    const inLine = Dn.BD.inLine(dx, dy, PROJ_RANGE);
    if (!inLine && dist > EX.data.balance.range.around) return false;
    return p.moves.some(m => {
      const mv = autoMove(p, f, m);
      if (!mv || mv.c === 1) return false;
      if (mv.r === 'p' && inLine) return Dn.projectilePath(p, dir, MOVE_RULES[m.id]?.pierce).targets.includes(f);
      return mv.r === 'r' && Dn.BD.around(dx, dy) && Dn.losBody(p, f);
    });
  }
  const approachPath = (p, f) => Dn.bfs(p.x, p.y, (x, y) => Dn.touching({ x, y, big: p.big }, f), { blockMons: true, self: p, avoidTraps: true, passAllies: true, max: 1500 });
  const engageable = () => { const p = Dn.P(); return Dn.hostilesVisible().filter(f => canHitNow(p, f) || approachPath(p, f)); };
  function autoFight() {
    const p = Dn.P();
    if (!Dn.hostilesVisible().length) { Dn.log(L('주변에 적이 없다.', 'No enemies nearby.'), Dn.now()); return; }
    const foes = engageable();
    if (!foes.length) { Dn.log(L('닿지 않는 곳에 있는 적뿐이다.', 'Only enemies you cannot reach.'), Dn.now()); return; }
    if (p.hp < p.maxhp * AUTO_STOP_HP) { Dn.log(L('HP가 너무 낮다! 직접 조작하세요.', 'HP is too low! Take control yourself.'), Dn.now()); return; }
    // 지금 칠 수 있는 적 → 아니면 걸어서 가장 가까이 갈 수 있는 적
    let tgt = foes.filter(f => canHitNow(p, f)).sort((a, b) => Dn.cheb(a, p) - Dn.cheb(b, p))[0], path = null;
    if (!tgt) { for (const f of foes) { const ph = approachPath(p, f); if (ph && (!path || ph.len < path.len)) { path = ph; tgt = f; } } }
    const [dx, dy] = Dn.BD.vec(p, tgt), dist = Math.max(Math.abs(dx), Math.abs(dy));
    const dir = dirIndex(dx, dy);
    // 여러 적을 맞히는 기술은 각 상대의 상성·방어 등을 따로 반영해 더한다.
    let area;
    const cands = [{ slot: -1, s: moveScore(p, tgt, NORMAL_ATTACK) }];
    p.moves.forEach((m, i) => {
      const mv = autoMove(p, tgt, m); if (!mv) return;
      const R = MOVE_RULES[m.id];
      let targets;
      if (mv.r === 'r') {
        if (!area) area = Dn.areaTargets(p);
        targets = area;
      } else if (mv.r === 'p') {
        if (!Dn.BD.inLine(dx, dy, PROJ_RANGE)) return;
        targets = Dn.projectilePath(p, dir, R?.pierce).targets;
      } else if (mv.r === 'f' && R?.wide && dist === 1) targets = Dn.wideTargets(p, dir);
      if (targets && !targets.includes(tgt)) return;
      const s = targets ? targets.reduce((sum, t) => sum + moveScore(p, t, mv), 0) : moveScore(p, tgt, mv);
      cands.push({ slot: i, mv, s });
    });
    if (Dn.touching(p, tgt)) {
      const best = cands.filter(c => c.slot < 0 || c.mv.r !== 's').sort((a, b) => b.s - a.s)[0];
      p.dir = dir;
      Dn.act(best.slot < 0 ? { t: 'attack' } : { t: 'skill', slot: best.slot, autoFace: false });
      return;
    }
    // 선공기 (v0.102 보강): 2칸 앞이면 다가가지 않고 바로, 벽 모서리 너머 바로 옆 대각선도
    if (dist <= 2 && reachHit(p, tgt)) {
      const rs = new Set(reachSlots(p)), best = cands.filter(c => c.slot >= 0 && rs.has(c.slot)).sort((a, b) => b.s - a.s)[0];
      if (best && best.s > 0) { p.dir = dir; Dn.act({ t: 'skill', slot: best.slot, autoFace: false }); return; }
    }
    // 직선·범위 기술이 동점이면 남은 PP가 많은 쪽, 그다음 앞 칸의 기술을 고른다.
    const ranged = cands.filter(c => c.s > 0 && (c.mv?.r === 'p' || c.mv?.r === 'r'))
      .sort((a, b) => b.s - a.s || p.moves[b.slot].pp - p.moves[a.slot].pp || a.slot - b.slot)[0];
    if (!ranged || ranged.s < cands[0].s) {   // 일반 공격보다 약하면 다가간다. 길이 없으면 닿는 기술이라도 쓴다.
      const go = path || approachPath(p, tgt);
      if (go) { Dn.act({ t: 'move', dir: dirIndex(go.fx - p.x, go.fy - p.y) }); return; }
    }
    if (ranged) {
      if (ranged.mv.r === 'p') p.dir = dir;
      Dn.act({ t: 'skill', slot: ranged.slot, autoFace: false });
    }
  }

  const DANGER_HP = 0.25;   // 위험 신호: 최대 HP의 이 비율 이하

  Object.assign(Dn, { startAuto, stopAuto, autoTick, liveMove, autoFight, DANGER_HP });
})(EX.dungeon);
