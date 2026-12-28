// 던전: 기술 쓰기
'use strict';

(Dn => {
  // ───────────────────────── 전투 ─────────────────────────
  // 숙련도 올리기: 탐험대의 기술이 적에게 맞았을 때 (자신에게 쓰는 기술은 쓸 때마다). 허공에 쓰면 오르지 않는다
  // 모으기 기술은 발사할 때, 난동은 처음 한 번만. 단계가 오르면 위력·명중(js/mechanics.js masteryGain)과 PP 최대치가 바로 늘어난다
  function addMastery(c, m) {
    if (!Dn.monOf(c)) return;
    const S = Game.save; S.mastery = S.mastery || {};
    const book = S.mastery[c.mon] = S.mastery[c.mon] || {};
    const before = masteryLevel(c.mon, m.id);
    book[m.id] = (book[m.id] || 0) + 1;
    const after = masteryLevel(c.mon, m.id);
    if (after > before) {
      const max = masteryMaxPP(c.mon, m.id) + Dn.sm(c, 'pp');
      m.pp += max - m.max; m.max = max;
      const more = [...masteryHits(m.id, after), L(`PP 최대 ${max}`, `Max PP ${max}`)].join(', ');
      Dn.log(L(`✨ ${Dn.nm(c)}의 ${DATA.moves[m.id].n} 숙련도가 ★${after}이 되었다! (${more})`, `✨ ${Dn.nm(c)}'s ${DATA.moves[m.id].n} mastery reached ★${after}! (${more})`), Dn.T.base);
      Sound.play('up', Dn.T.base);
    }
  }
  // 유턴·볼트체인지·퀵턴 (v0.92): 맞힌 뒤 바로 뒤에 같은 편이 있으면 그 포켓몬과 자리를 바꾼다 (원작의 교체처럼 같은 편이 앞으로)
  //  뒤가 비었거나 적이면 공격만 한다 (물러나기·적과 자리 바꾸기는 너무 세서 넣지 않았다)
  // 들어갈 수 없는 물·용암 위에 갇힌 포켓몬 (자리 바꾸기·특성이 바뀜 등): 가장 가까운 설 수 있는 빈칸으로 옮긴다 (v0.101 안전망)
  function unstick(c) {
    const seen0 = new Set([c.x + ',' + c.y]), q = [[c.x, c.y]];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
        if (seen0.has(k) || nx < 0 || ny < 0 || nx >= Dn.D.w || ny >= Dn.D.h || !Dn.openAt(nx, ny)) continue;
        seen0.add(k);
        if (Dn.passable(c, nx, ny) && !Dn.creatureAt(nx, ny)) {
          c.x = nx; c.y = ny; c.tween = null;
          if (c.player || Dn.seen(c)) Dn.log(L(`${jo(Dn.nm(c), '은')} 웅덩이에서 빠져나왔다.`, `${Dn.nm(c)} climbed out of the pool.`), Math.max(Dn.T.cursor, Dn.T.moveEnd));
          return;
        }
        q.push([nx, ny]);
      }
    }
  }
  // 동료가 비켜 설 칸: 그 동료가 설 수 있는 빈칸 중 리더에게서 먼 쪽 (가까운 칸부터 3칸 안에서 찾는다)
  function allyStepAside(t, p) {
    const seen0 = new Set([t.x + ',' + t.y]); let q = [[t.x, t.y]];
    for (let d = 0; d < 3 && q.length; d++) {
      const next = [], found = [];
      for (const [x, y] of q) for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
        if (seen0.has(k) || !Dn.passable(t, nx, ny) || !Dn.diagOK(x, y, dx, dy)) continue;
        seen0.add(k);
        if (nx === p.x && ny === p.y) continue;
        if (!Dn.creatureAt(nx, ny)) found.push({ x: nx, y: ny });
        else if (Dn.creatureAt(nx, ny).ally) next.push([nx, ny]);   // 다른 동료 너머로도
      }
      if (found.length) return found.sort((a, b) => Dn.cheb(b, p) - Dn.cheb(a, p))[0];
      q = next.length ? next : q.flatMap(([x, y]) => DIRS.map(([dx, dy]) => [x + dx, y + dy]).filter(([nx, ny]) => Dn.passable(t, nx, ny)));
    }
    return null;
  }
  function pivotSwap(user, at) {
    if (user.big) return;
    const [dx, dy] = DIRS[(user.dir + 4) % 8], bx = user.x + dx, by = user.y + dy;
    const a = Dn.creatureAt(bx, by);
    if (!a || a === user || a.big || a.hp <= 0 || a.npc || Dn.hostileTo(user, a) || !Dn.diagOK(user.x, user.y, dx, dy)) return;
    if (!Dn.passable(a, user.x, user.y) || !Dn.passable(user, bx, by)) return;   // 물·용암에 들어갈 수 없는 쪽이 있으면 바꾸지 않는다
    const fx = user.x, fy = user.y, dur = 125 * Dn.spd();
    user.x = bx; user.y = by; a.x = fx; a.y = fy;
    user.tween = { fx, fy, start: at, dur }; a.tween = { fx: bx, fy: by, start: at, dur };
    a.swapped = Dn.D.turn; if (user.player && a.ally) Dn.lineFirst(a);
    if (user.player || Dn.seen(user) || Dn.seen(a)) {
      Dn.T.cursor = Math.max(Dn.T.cursor, at + dur);
      Dn.log(L(`${jo(Dn.nm(user), '은')} ${jo(Dn.nm(a), '과')} 자리를 바꿨다!`, `${Dn.nm(user)} swapped places with ${Dn.nm(a)}!`), at);
    }
    if (user.player) { Dn.markMoved(user, fx, fy); Dn.onStep(); }
  }
  // 기술의 결과: 회복, 자신에게 거는 효과, 닿은 상대마다 맞히기, 쓴 뒤의 일
  function landMove(R, user, dx, dy, fail, move, mid, hitAt, mastery, slot, targets, visible, ctx, opts) {
    const used = user.moves[slot];   // 변신을 쓰면 맞힌 뒤에 기술 칸이 상대의 것으로 바뀐다
    // 맞은 자리 이펙트 (원작 이펙트가 있는 타입의 공격 기술)
    // 치유파동·플라워힐: 같은 편 하나를 회복
    if (R.allyHeal) {
      const front = Dn.creatureAt(user.x + dx, user.y + dy);
      const t = allyHealTarget(user, [Dn.D.player, ...Dn.D.mons], c => !c.npc && !Dn.hostileTo(user, c),
        c => Dn.cheb(c, user) <= TEAM_RANGE && Dn.losBody(user, c), front);
      if (!t) { fail(L('그러나 회복할 같은 편이 없었다!', 'But there was no ally to heal!')); afterUse(); return; }
      const h = user.boss ? Math.min(move.h, BOSS_HEAL_MAX) : move.h;
      if (!MoveFx.aura(Dn.D.fx, mid, t, hitAt, Dn.spd(), t.player || Dn.seen(t))) Dn.D.fx.push({ kind: 'ring', x: t.x, y: t.y, at: hitAt, dur: 300 * Dn.spd(), color: '#fff6a0' });
      Dn.heal(t, Math.floor(t.maxhp * h / 100), hitAt);
      if (mastery) addMastery(user, used);
      afterUse(); return;
    }
    if (R.effect) { const ok = Dn.moveEffect(R.effect, user, user.dir, targets, hitAt, move); user.lastMissed = !ok; if (!ok) for (const t of targets) Dn.fxMiss(user, t); if (ok && mastery) addMastery(user, used); afterUse(); return; }   // 정해진 효과만 내는 기술 (effects.js)
    if (move.r === 's') { Dn.applySelf(user, move, hitAt, R, mid); if (mastery) addMastery(user, used); afterUse(); return; }
    if (!targets.length) {
      if (slot >= 0 && visible) Dn.log(L('그러나 아무도 맞지 않았다...', 'But it hit no one...'), hitAt);
      user.lastMissed = true; afterUse(); return;
    }
    if (R.delay) {
      for (const t of targets) { Dn.D.delayed.push({ at: Dn.D.turn + R.delay, user, t, move }); MoveSfx.struck(Dn.D.fx, t, 'hit', hitAt); Dn.fxMiss(user, t); }   // 타격 그림은 실제로 떨어질 때 (turn.js)
      Dn.log(L(`${jo(Dn.nm(user), '은')} 미래로 공격을 보냈다!`, `${Dn.nm(user)} foresaw an attack!`), hitAt);
      if (mastery) addMastery(user, used);
      afterUse(); return;
    }
    user.lastMissed = false;
    user.landed = false;   // resolveHit에서 적에게 맞으면 true
    user.hurtNow = new Set();   // 이 공격으로 데미지를 받은 쪽
    user.selfScDone = false;
    for (const t of targets) {
      const struck = user.struck && user.struck.has(t.id);
      if (R.first && struck) { fail(L(`${Dn.nm(t)}에게는 통하지 않았다! (첫 공격이 아니다)`, `It didn't work on ${Dn.nm(t)}! (Not the first attack)`)); Dn.fxMiss(user, t); continue; }
      if (R.needSleepTarget && t.status !== 'slp') { fail(); Dn.fxMiss(user, t); continue; }
      Dn.hitOrClear(user, t, powered(user, t, move, R, ctx, struck), hitAt, R);
      (user.struck = user.struck || new Set()).add(t.id);
    }
    if (move.max && user.landed) EX.systems.gimmickFx.afterMax(user, move.max, [...user.hurtNow], Dn.gimGame, hitAt + 120);
    if (R.pivot && user.landed && user.hp > 0) pivotSwap(user, hitAt + 150);
    if (mastery && user.landed) addMastery(user, used);
    if (user.lastMissed && !user.landed && user.hp > 0) Dn.skillAt('missed', user, { foe: targets.find(t => t.hp > 0) });
    if (user.player) for (const t of user.hurtNow) for (const a of Dn.allies()) if (t.hp > 0 && Dn.hostileTo(user, t)) Dn.skillAt('leadHit', a, { foe: t, at: hitAt });
    afterUse();

    function afterUse() {
      if (R.chain && user.chain) user.chain.n++;
      if (R.recharge) user.recharge = true;
      if (R.selfKO && user.hp > 0) {   // 자폭·대폭발: 쓴 쪽도 맞은 것과 같이
        const amt = EX.systems.combat.fixedDamage(user, move);
        Dn.log(L(`${jo(Dn.nm(user), '은')} 폭발에 휘말려 ${amt}의 데미지를 입었다!`, `${Dn.nm(user)} was caught in its own blast and took ${amt} damage!`), hitAt + 100);
        Dn.damage(user, amt, null, hitAt + 100);
      }
      if (R.selfDmgPct) {
        const amt = Math.min(Math.floor(user.maxhp * R.selfDmgPct / 100), user.hp - 1);
        if (amt > 0) { Dn.noteHp(user, hitAt + 100, user.hp); user.hp -= amt; user.hurtAt = hitAt + 100; Dn.popup(user, '-' + amt, '#ff8a8a', hitAt + 100); Dn.log(L(`${jo(Dn.nm(user), '은')} 반동으로 데미지를 입었다.`, `${Dn.nm(user)} was hurt by recoil.`), hitAt + 100); }
      }
      if (R.rampage) {
        if (!opts.free) user.rampage = { slot, id: mid, left: R.rampTurns || rint(1, 2) };
        else if (user.rampage && --user.rampage.left <= 0) { user.rampage = null; Dn.log(L(`${jo(Dn.nm(user), '은')} 난동을 부린 끝에 지쳐버렸다!`, `${Dn.nm(user)} became exhausted from its rampage!`), hitAt + 150); Dn.inflict(user, 'cnf', hitAt + 150); }
      }
    }
  }
  // 이 방향으로 쓰면 닿는 상대 (때릴 때와 겨눌 때 함께 쓴다)
  function targetsAt(user, dir, move, R) {
    if (move.r === 'r') return Dn.areaTargets(user);
    if (move.r === 'p') return Dn.projectilePath(user, dir, R.pierce).targets;
    if (move.r !== 'f') return [];
    if (R.wide) return Dn.wideTargets(user, dir);   // 수평베기: 앞과 앞 양옆 대각선
    if (user.big) return Dn.frontFoes(user, dir).slice(0, 1);
    const [dx, dy] = DIRS[dir], t = Dn.creatureAt(user.x + dx, user.y + dy);
    if (t && Dn.hostileTo(user, t) && (Dn.diagOK(user.x, user.y, dx, dy) || R.reach >= 2)) return [t];   // 선공기: 원작처럼 벽 모서리 너머 바로 옆 대각선도 맞는다 (v0.102 보강)
    if ((!t || (Dn.party(user) && Dn.party(t))) && R.reach >= 2 && Dn.openAt(user.x + dx, user.y + dy) && Dn.diagOK(user.x, user.y, dx, dy)) {   // 선공기: 바로 앞이 비었으면 한 칸 너머
      const t2 = Dn.creatureAt(user.x + 2 * dx, user.y + 2 * dy);
      if (t2 && Dn.hostileTo(user, t2) && Dn.diagOK(user.x + dx, user.y + dy, dx, dy)) return [t2];
    }
    return [];
  }
  function useMove(user, slot, dir, opts = {}) {
    const mid = slot < 0 ? null : user.moves[slot].id;
    let R = (mid && MOVE_RULES[mid]) || {};
    const mastery = slot >= 0 && Dn.party(user) && (!opts.free || opts.release) && !user.tf;   // 이번 사용이 숙련도에 들어가나
    let move = slot < 0 ? NORMAL_ATTACK : EX.systems.foeMoves.capped(user, mid, DATA.moves[mid]);
    const wbT = { sun: 10, rain: 11, sand: 6, snow: 15 }[abilityOf(user).megaSol ? 'sun' : weatherNow()];   // 메가솔라: 웨더볼도 늘 쾌청처럼
    if (R.weatherBall && wbT) move = { ...move, t: wbT, mul: 2 };
    if (mid === EXPANDING_FORCE && CUR_TERRAIN === 'psychic' && grounded(user)) move = { ...move, r: 'r' };   // 와이드포스: 사이코필드에서는 주변(3칸 안)의 모든 상대에게 (위력 80 → 120은 powerMul)
    const gimMove = slot >= 0 && Dn.GM.move(user, move, mid);   // 배틀 기믹: 다이맥스 기술, 테라버스트
    if (gimMove) { move = gimMove.move; R = gimMove.rule || R; }
    if (slot >= 0 && !opts.free) {
      if (Dn.party(user) && Math.random() < masteryFree(user.mon, mid)) Dn.log(L(`${jo(Dn.nm(user), '은')} PP를 쓰지 않았다! (숙련도)`, `${Dn.nm(user)} used no PP! (Mastery)`), Dn.T.base);
      else if (Dn.party(user) && heldOf(user).ppFree && Math.random() < heldOf(user).ppFree) Dn.log(L(`${jo(Dn.nm(user), '은')} PP를 쓰지 않았다! (${ITEMS[badgeOf(user) || user.held].n} +${SIG_UP_TOP})`, `${Dn.nm(user)} used no PP! (${ITEMS[badgeOf(user) || user.held].n} +${SIG_UP_TOP})`), Dn.T.base);   // 전용 도구 +4
      else if (Dn.sm(user, 'ppSave') && Math.random() < Dn.sm(user, 'ppSave')) Dn.log(L(`${jo(Dn.nm(user), '은')} PP를 쓰지 않았다! (${Dn.SK.giver(user, 'ppSave')})`, `${Dn.nm(user)} used no PP! (${Dn.SK.giver(user, 'ppSave')})`), Dn.T.base);
      else user.moves[slot].pp--;
    }
    user.dir = dir;
    if (user.sp === 681) { user.blade = move.c !== 1; Dn.formCheck(user); }   // 킬가르도: 공격이면 블레이드폼, 변화 기술이면 실드폼
    if (user.sp === 648 && mid === 547) { user.pirouette = !user.pirouette; Dn.formCheck(user); }   // 메로엣타: 옛노래를 쓸 때마다
    if (!R.chain || !user.chain || user.chain.mid !== mid) user.chain = R.chain ? { mid, n: 0 } : null;
    // 조건 판정용: 지난 행동 이후 맞았는지
    const ctx = { hurtSince: (user.lastHurtSeq || 0) > (user.lastActSeq || 0), hurtBy: user.lastHurtBy, prevAct: user.lastActSeq || 0, lastMissed: !!user.lastMissed };
    user.lastActSeq = ++Dn.D.seq; user.lifeOrbHit = false; user.swung = ctx.lastMissed;
    const visible = user.player || Dn.seen(user);
    const color = TYPE_COLORS[(move.t || 1) - 1];
    // 모으기 1턴째
    if (R.charge && !opts.release && !(R.sunNoCharge && (weatherNow() === 'sun' || abilityOf(user).megaSol)) && !(R.rainNoCharge && weatherNow() === 'rain') && !quickCharge()) {
      const t0 = Dn.schedAction(user, 'Shoot', 280 * Dn.spd());
      user.charging = { slot, invuln: !!R.invuln };
      if (visible) Dn.log(L(`${Dn.nm(user)}의 ${move.n}! ${jo(Dn.nm(user), '은')} ${R.charge}`, `${Dn.nm(user)} used ${move.n}! ${Dn.nm(user)} ${R.charge}`), t0);
      Dn.D.fx.push({ kind: 'ring', x: user.x, y: user.y, at: t0, dur: 400 * Dn.spd(), color });
      if (R.chargeSc) for (const [st, ch] of R.chargeSc) Dn.statChange(user, st, ch, t0 + 150);
      return;
    }
    function quickCharge() { if (!Dn.sm(user, 'noCharge') || slot < 0 || user.moves[slot].pp < 1) return false; user.moves[slot].pp--; return true; }   // 모으지 않기: PP 를 하나 더 쓴다
    user.charging = null;
    const anim = slot < 0 || move.r === 'f' ? 'Attack' : 'Shoot';
    const dur = (clamp(Sprites.animLength(looksOf(user), anim, user.shiny) * 0.75, 200, 460) + (visible ? MoveFx.extra(mid) : 0)) * Dn.spd();   // 힘을 모으는 기술은 동작이 조금 길다
    const t0 = Dn.schedAction(user, anim, dur);
    const hitAt = t0 + dur * 0.55;
    user.fxUse = Dn.fxBegin();   // 이 사용의 이펙트 번호 (연속기가 이 기술의 이펙트만 되풀이하고, 빗나가면 이 기술의 타격 그림만 거둔다)
    if (slot >= 0 && visible) Dn.log(L(`${Dn.nm(user)}의 ${move.n}!`, `${Dn.nm(user)} used ${move.n}!`), t0);
    if (slot >= 0) user.lastUse = { id: mid, turn: Dn.D.turn };   // 연속으로 쓸 수 없는 기술 (repeatBlocked)
    const fail = msg => { Dn.log(msg || L('그러나 실패했다!', 'But it failed!'), hitAt); user.lastMissed = true; };
    const blk = WX_BLOCK[weatherRaw()];
    if (blk && move.c !== 1 && moveType(user, move) === blk) return fail(blk === 11 ? L('아주 강한 햇살에 물 기술이 증발해 버렸다!', 'The Water-type attack evaporated in the harsh sunlight!') : L('강한 비에 불꽃 기술이 꺼져 버렸다!', 'The Fire-type attack fizzled out in the heavy rain!'));
    if (R.focus && ctx.hurtSince) return fail(L(`${jo(Dn.nm(user), '은')} 집중이 흐트러져서 기술을 쓸 수 없었다!`, `${Dn.nm(user)} lost its focus and couldn't move!`));
    if (R.needSleepSelf && user.status !== 'slp') return fail();
    if (R.hpCostPct) {
      const cost = Math.floor(user.maxhp * R.hpCostPct / 100);
      if (user.hp <= cost) return fail();
      Dn.noteHp(user, hitAt, user.hp); user.hp -= cost; Dn.popup(user, '-' + cost, '#ff8a8a', hitAt);
      Dn.log(L(`${jo(Dn.nm(user), '은')} HP를 깎아 힘을 끌어올렸다!`, `${Dn.nm(user)} cut its HP to power up!`), hitAt);
    }
    const [dx, dy] = DIRS[dir];
    const targets = targetsAt(user, dir, move, R);
    if (move.r === 'p') {
      const path = Dn.projectilePath(user, dir, R.pierce);
      if (!MoveFx.shoot(Dn.D.fx, mid, user, path.x, path.y, t0, hitAt - t0, Dn.spd(), visible)) Dn.D.fx.push({ kind: 'proj', x0: user.x, y0: user.y, x1: path.x, y1: path.y, at: t0 + dur * 0.3, dur: dur * 0.3, color });
    } else if (move.r === 'r') {
      if (!MoveFx.ready(mid)) Dn.D.fx.push({ kind: 'ring', x: user.x, y: user.y, at: t0 + dur * 0.3, dur: 350 * Dn.spd(), color });
    }
    if (visible) MoveFx.hit(Dn.D.fx, mid, user, targets, hitAt, Dn.spd(), move.r === 'r' && MoveFx.ready(mid) ? Dn.areaTiles(user, EX.data.balance.range.around) : null);   // 기술마다의 이펙트 (js/movefx.js)
    if (visible && gimMove) EX.view.bigFx.hit(Dn.D.fx, move, user, targets, hitAt, Dn.spd(), Dn.openAt);   // Z기술·다이맥스 기술은 그 위에 큰 이펙트를 덧붙인다
    // 플래시 (v0.102 보강): 주변 FLASH_R칸 안의 지도를 밝힌다 (탐험대가 쓸 때만, 층마다 처음 한 번). 그다음 원래 효과(명중률 낮추기)
    if (R.mapAll && Dn.party(user) && !Dn.D.mapLit) { Dn.D.mapLit = true; for (let y = Math.max(0, user.y - Dn.FLASH_R); y <= Math.min(Dn.D.h - 1, user.y + Dn.FLASH_R); y++) for (let x = Math.max(0, user.x - Dn.FLASH_R); x <= Math.min(Dn.D.w - 1, user.x + Dn.FLASH_R); x++) Dn.D.explored[Dn.idx(x, y)] = 1; Dn.log(L(`번쩍! 주변이 밝아졌다! (주변 ${Dn.FLASH_R}칸의 지도를 밝혔다)`, `Flash! The area lit up! (Revealed the map within ${Dn.FLASH_R} tiles)`), hitAt); Dn.D.fx.push({ kind: 'ring', x: user.x, y: user.y, at: hitAt, dur: 600 * Dn.spd(), color: '#fff8c0' }); }
    const X = EX.systems.skillFx, attack = move.c !== 1 && targets.length > 0; if (attack) X.attackStart(user, Dn.run.floor);
    landMove(R, user, dx, dy, fail, move, mid, hitAt, mastery, slot, targets, visible, ctx, opts);
    if (attack) X.attackEnd(user);
    // 재능 추격: 공격 기술이 한 번 더. PP 를 쓰지 않는다. 여러 턴에 걸치거나 쓴 쪽이 움직이고 쓰러지는 기술, 기믹의 기술은 빼고
    if (attack && slot >= 0 && !opts.free && !move.big && !['charge', 'recharge', 'rampage', 'delay', 'selfKO', 'pivot', 'first', 'chain', 'comeuppance'].some(k => R[k]) && Dn.sm(user, 'chase') && user.hp > 0 && targets.some(t => t.hp > 0 && Dn.hostileTo(user, t)) && Math.random() < Dn.sm(user, 'chase')) {
      Dn.log(L(`[추격] ${jo(Dn.nm(user), '이')} 한 번 더 공격한다!`, `[Pursuit] ${Dn.nm(user)} attacks again!`), Dn.T.base); useMove(user, slot, dir, { free: true });
    }
  }

  // 조건에 따라 세지는 기술. 배로 세지는 것은 원작처럼 데미지에 곱하고(mul), 위력 자체가 정해지는 것만 p 를 바꾼다
  function powered(user, t, move, R, ctx, struck) {
    const twice = {
      guts: () => ['psn', 'par', 'brn'].includes(user.status), venom: () => t.status === 'psn', brine: () => t.hp * 2 <= t.maxhp,
      revenge: () => ctx.hurtSince && ctx.hurtBy === t.id, payback: () => ctx.hurtSince, assurance: () => (t.lastHurtSeq || 0) > ctx.prevAct,
      firstStrike: () => !struck, stomp: () => ctx.lastMissed, hex: () => !!t.status,
    }[R.pow];
    let p = move.p, mul = move.mul || 1;
    if (twice && twice()) mul *= 2;
    if (R.pow === 'eruption') mul *= user.hp / user.maxhp;
    if (R.pow === 'crush') mul *= t.hp / t.maxhp;
    if (R.pow === 'stored') p = EX.rules.moves.scalePower(20 + 20 * Object.values(user.stages).reduce((s, v) => s + Math.max(0, v), 0));
    if (R.chain && user.chain) {
      const n = Math.min(user.chain.n, R.chain);
      if (R.chainAdd) p = EX.rules.moves.scalePower(40 + 40 * n); else mul *= 2 ** n;
    }
    return p === move.p && mul === (move.mul || 1) ? move : { ...move, p, mul };
  }

  // 난동 중: 가까운 적을 자동으로 공격
  function rampageStep(c) {
    // 난동 중에 기술 칸을 바꿨으면 원래 기술을 따라가고, 잊었으면 난동을 멈춘다 (예전에는 바뀐 칸의 기술을 PP 없이 끝없이 썼다)
    const rid = c.rampage.id ?? c.moves[c.rampage.slot]?.id, rs = c.moves.findIndex(m => m && m.id === rid);
    if (rs < 0 || !MOVE_RULES[rid]?.rampage) { c.rampage = null; return false; }
    c.rampage.slot = rs;
    const foes = [Dn.D.player, ...Dn.D.mons].filter(m => Dn.hostileTo(c, m));
    const adj = foes.find(f => Dn.touching(c, f));
    let dir = adj ? dirIndex(...Dn.BD.vec(c, adj)) : c.dir;
    if (!adj && DATA.moves[c.moves[c.rampage.slot]?.id]?.r === 'p') {   // 소란피기 같은 원거리 난동: 직선 위의 가장 가까운 적
      const al = foes.filter(f => { const [dx, dy] = Dn.BD.vec(c, f), d = Math.max(Math.abs(dx), Math.abs(dy)); return Dn.BD.inLine(dx, dy, PROJ_RANGE) && Dn.lineClear(c, dirIndex(dx, dy), d); })
        .sort((a, b) => Dn.cheb(a, c) - Dn.cheb(b, c));
      if (al[0]) dir = dirIndex(...Dn.BD.vec(c, al[0]));
    }
    useMove(c, c.rampage.slot, Dn.confuse(c, dir), { free: true });
    return true;
  }

  Object.assign(Dn, { unstick, allyStepAside, targetsAt, useMove, powered, rampageStep });
})(EX.dungeon);
