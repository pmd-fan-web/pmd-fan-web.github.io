// 던전: 리더의 행동과 한 턴의 진행
'use strict';

(Dn => {
  // ───────────────────────── 플레이어 행동 ─────────────────────────
  function act(action) {
    if (!Dn.D || Dn.D.dead || Dn.busy() || UI.isOpen()) return false;
    const p = Dn.P();
    Dn.beginTurn();
    const hpBefore = p.hp;
    let used = false;
    if (action.t === 'face') { p.dir = action.dir; return false; }
    // 방어는 자신의 다음 행동 전까지 (연속으로 썼는지 보려고 직전 상태를 남긴다)
    p.protectPrev = p.protecting; p.protecting = false;
    const snore = action.t === 'skill' && p.status === 'slp' && p.moves[action.slot] && MOVE_RULES[p.moves[action.slot].id]?.needSleepSelf;
    if (action.t !== 'skill') p.chain = null;
    if (!snore && !Dn.canAct(p)) used = true;
    else if (p.charging) {
      const mv = DATA.moves[p.moves[p.charging.slot].id];
      autoFace(p, mv);
      Dn.useMove(p, p.charging.slot, Dn.confuse(p, p.dir), { release: true, free: true }); used = true;
    } else if (p.rampage && Dn.rampageStep(p)) { used = true; }
    else switch (action.t) {
      case 'move': used = doMove(Dn.confuse(p, action.dir)); break;
      case 'attack': Dn.useMove(p, -1, Dn.confuse(p, p.dir)); used = true; break;
      case 'skill': {
        const m = p.moves[action.slot];
        if (!m) return false;
        if (m.pp <= 0) { Dn.log(L('PP가 남아있지 않다!', 'No PP left!'), Dn.now()); return false; }
        if (p.tauntT && DATA.moves[m.id].c === 1) { Dn.log(L(`${jo(Dn.nm(p), '은')} 도발당해서 ${jo(DATA.moves[m.id].n, '을')} 쓸 수 없다! (${p.tauntT}턴 남음)`, `${Dn.nm(p)} can't use ${DATA.moves[m.id].n} after the taunt! (${p.tauntT} turns left)`), Dn.now()); return false; }
        if (selfKOBlocked(p, m.id)) { Dn.log(L(`HP가 절반보다 적어서 ${jo(DATA.moves[m.id].n, '을')} 쓸 수 없다!`, `Can't use ${DATA.moves[m.id].n} below half HP!`), Dn.now()); return false; }
        if (repeatBlocked(p, m.id, Dn.D.turn)) { Dn.log(L(`${jo(DATA.moves[m.id].n, '은')} 연속으로 쓸 수 없다! (한 턴 다른 행동을 한 뒤에)`, `${DATA.moves[m.id].n} can't be used twice in a row! (Do something else for a turn first)`), Dn.now()); return false; }
        const mv = DATA.moves[m.id];
        if (action.autoFace !== false && !Dn.aimsTile(m.id)) autoFace(p, mv, m.id);   // 앞 칸에 쓰는 기술(벽 부수기)은 바라보는 쪽 그대로
        Dn.useMove(p, action.slot, Dn.confuse(p, p.dir)); used = true; break;
      }
      case 'wait': used = true; break;
      case 'gimmick': used = Dn.fireSlot(p, action.slot); break;   // 한 번 쓰고 끝나는 기믹
      case 'item': used = Dn.useItem(action.slot, action.mode, action.move, action.ally); break;
      case 'dropMany': used = Dn.dropMany(action.slots); break;
      case 'foot': used = Dn.footAction(action.mode, action.slot, action.ally); break;
    }
    if (!used) return false;
    afterPlayer();
    return { hpLost: p.hp < hpBefore };
  }

  // 기술을 쓸 때 돌아보기: 바로 앞에 적이 없으면 근접 기술은 옆에 붙은 적 쪽으로, 원거리 기술·도구 던지기는 직선 위 가장 가까운 적 쪽으로
  // (v0.52에서 바라보는 방향으로 바꿨다가 v0.53에서 되돌림)
  function autoFace(p, mv, mid) {
    const [dx, dy] = DIRS[p.dir];
    const front = p.big ? Dn.frontFoes(p, p.dir)[0] : Dn.creatureAt(p.x + dx, p.y + dy);
    if (front && Dn.hostileTo(p, front)) return;
    const vis = Dn.hostilesVisible();
    if (mv.r === 'f') {
      const reach = !p.big && MOVE_RULES[mid]?.reach >= 2, adj = vis.find(e => Dn.touching(p, e) || (reach && Dn.cheb(e, p) === 1));
      if (adj) p.dir = dirIndex(...Dn.BD.vec(p, adj));
      else if (reach) {   // 선공기: 직선 2칸의 적 (사이 칸이 비어 있을 때)
        const far = vis.find(e => { const [dx, dy] = Dn.BD.vec(p, e); return Math.max(Math.abs(dx), Math.abs(dy)) === 2 && (dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy)) && Dn.lineClear(p, dirIndex(dx, dy), 2); });
        if (far) p.dir = dirIndex(...Dn.BD.vec(p, far));
      }
    } else if (mv.r === 'p') {
      const al = vis.filter(e => { const [dx, dy] = Dn.BD.vec(p, e); return Dn.BD.inLine(dx, dy, PROJ_RANGE) && Dn.lineClear(p, dirIndex(dx, dy), Math.max(Math.abs(dx), Math.abs(dy))); })
        .sort((a, b) => Dn.cheb(a, p) - Dn.cheb(b, p));
      if (al[0]) p.dir = dirIndex(...Dn.BD.vec(p, al[0]));
    }
  }

  // 다이맥스한 리더가 한 칸 간다. 길목의 동료는 지나온 자리로 비켜선다
  function bigMove(p, dir) {
    const [dx, dy] = DIRS[dir], x = p.x + dx, y = p.y + dy;
    const met = Dn.BD.overlaps(p, x, y, Dn.everyone()), foe = Dn.frontFoes(p, dir)[0] || met.find(m => Dn.hostileTo(p, m) && Dn.touching(p, m)), npc = met.find(m => m.npc);
    if (foe) {
      if (Game.save.settings.noBumpAttack) { bumpNote(p, foe); return false; }
      Dn.useMove(p, -1, dirIndex(...Dn.BD.vec(p, foe))); return true;
    }
    if (npc) { Dn.talkNpc(npc); return false; }
    if (p.boundT > 0) { boundNote(p); return false; }
    if (!(dx && dy)) for (const [fx, fy] of Dn.BD.front(p, dx, dy)) if (!Dn.openAt(fx + dx, fy + dy)) Dn.skillAt('wall', p, { x: fx + dx, y: fy + dy });
    if (!Dn.BD.fits(p, x, y, Dn.passable) || !Dn.bigDiagOK(p, dx, dy) || met.some(m => m.big || !m.ally)) return false;
    const left = Dn.BD.tiles(p).filter(([tx, ty]) => !Dn.BD.covers({ x, y, big: p.big }, tx, ty)), moves = [];
    for (const m of met) { const k = left.findIndex(([tx, ty]) => Dn.passable(m, tx, ty)); if (k < 0) return false; moves.push([m, ...left.splice(k, 1)[0]]); }
    for (const [m, tx, ty] of moves) { const fx = m.x, fy = m.y; m.x = tx; m.y = ty; Dn.schedMove(m, fx, fy); m.swapped = Dn.D.turn; }
    const fx = p.x, fy = p.y;
    p.x = x; p.y = y; Dn.schedMove(p, fx, fy); Dn.markMoved(p, fx, fy);
    Dn.onStep(); return true;
  }
  const boundNote = p => Dn.log(L(`${jo(Dn.nm(p), '은')} 갇혀 있어서 움직일 수 없다! (${p.boundT}턴 남음)`, `${Dn.nm(p)} is trapped and can't move! (${p.boundT} turns left)`), Dn.now());
  function bumpNote(p, t) { if (p.bumpWarn !== Dn.D.turn) { p.bumpWarn = Dn.D.turn; Dn.log(L(`앞에 ${jo(Dn.nm(t), '이')} 있다! (공격은 공격 키로)`, `${Dn.nm(t)} is in the way! (Use the attack key to attack)`), Dn.now()); } }
  function doMove(dir) {
    const p = Dn.P(); const [dx, dy] = DIRS[dir];
    p.dir = dir;
    if (p.big) return bigMove(p, dir);
    const t = Dn.creatureAt(p.x + dx, p.y + dy);
    if (t && t.npc && !t.letPass) { if (Dn.diagOK(p.x, p.y, dx, dy)) { Dn.talkNpc(t); } return false; }
    if (p.boundT > 0 && !(t && Dn.hostileTo(p, t))) { boundNote(p); return false; }
    if (t && Dn.hostileTo(p, t)) {
      if (!Dn.diagOK(p.x, p.y, dx, dy)) return false;
      if (Game.save.settings.noBumpAttack) {   // 설정: 이동키로 공격하지 않기 (v0.100) — 방향만 돌리고 턴은 쓰지 않는다
        bumpNote(p, t); return false;
      }
      Dn.useMove(p, -1, dir); return true;
    }
    if (t && t.big && t.ally) { Dn.log(L(`${jo(Dn.nm(t), '이')} 커져 있어서 지나갈 수 없다.`, `${Dn.nm(t)} is too big to pass.`), Dn.now()); return false; }
    if (t && (t.ally || t.letPass) && Dn.diagOK(p.x, p.y, dx, dy) && Dn.passable(p, p.x + dx, p.y + dy) && Dn.passable(t, p.x, p.y)) {   // 동료(또는 비켜 주는 켈리몬)와 자리를 바꾼다
      const fx = p.x, fy = p.y;
      t.x = fx; t.y = fy; Dn.schedMove(t, p.x + dx, p.y + dy); t.swapped = Dn.D.turn;
      if (t.ally) Dn.lineFirst(t);
      p.x += dx; p.y += dy; Dn.schedMove(p, fx, fy); Dn.markMoved(p, fx, fy);
      Dn.onStep(); return true;
    }
    // 물·용암 위의 리더가 땅의 동료 쪽으로 나올 때: 동료는 리더 자리(물)에 설 수 없으니 옆 빈칸으로 비켜 준다 (v0.102)
    //  (예전에는 자리를 바꾸지 못해 물 타입·부유 리더가 웅덩이에서 나오지 못했다)
    if (t && t.ally && Dn.diagOK(p.x, p.y, dx, dy) && Dn.passable(p, p.x + dx, p.y + dy) && !Dn.passable(t, p.x, p.y)) {
      const spot = Dn.allyStepAside(t, p);
      if (spot) {
        const ox = t.x, oy = t.y;
        t.x = spot.x; t.y = spot.y; Dn.schedMove(t, ox, oy); t.swapped = Dn.D.turn; Dn.lineFirst(t);
        const fx = p.x, fy = p.y;
        p.x += dx; p.y += dy; Dn.schedMove(p, fx, fy); Dn.markMoved(p, fx, fy);
        Dn.onStep(); return true;
      }
    }
    if (!Dn.openAt(p.x + dx, p.y + dy) && !(dx && dy) && !(p.boundT > 0)) Dn.skillAt('wall', p, { x: p.x + dx, y: p.y + dy });
    if (!Dn.canStep(p, dx, dy)) return false;
    const fx = p.x, fy = p.y;
    p.x += dx; p.y += dy;
    Dn.schedMove(p, fx, fy); Dn.markMoved(p, fx, fy);
    Dn.onStep();
    return true;
  }

  // 배고픔과 HP 회복
  function hungerTurn(p) {
    // 배고픔 / 회복
    const b0 = p.belly;
    p.belly = Math.max(0, p.belly - EX.data.balance.hunger * ((weatherNow() === 'snow' && !p.types.includes(15)) || (weatherRaw() === 'hsand' && !p.types.some(t => t === 5 || t === 6 || t === 9)) ? 1.5 : 1) * (heldOf(p).bellyMul || 1) * (1 + Dn.sm(p, 'hunger')) * (Dn.run.hard ? HARD_BELLY_MUL : 1));
    // 맹독구슬·화염구슬: 지닌 포켓몬(동료 포함)에게 5턴마다 (상태이상이 없을 때)
    if (Dn.run.turnsOnFloor % 5 === 0) for (const c of [p, ...Dn.allies()]) if (heldOf(c).orb && !c.status && c.hp > 0) { Dn.log(L(`${Dn.nm(c)}의 ${jo(ITEMS[c.held].n, '이')} 반응했다!`, `${Dn.nm(c)}'s ${ITEMS[c.held].n} activated!`), Dn.T.base); Dn.inflict(c, heldOf(c).orb, Dn.T.base, true); }
    if (p.belly > 0) {
      Dn.D.regen += Dn.naturalHeal(p);
      if (Dn.D.regen >= 1 && p.hp < p.maxhp && p.hp > 0) { const a = Math.floor(Dn.D.regen); p.hp = Math.min(p.maxhp, p.hp + a); Dn.D.regen -= a; }
      if (Dn.D.regen >= 1) Dn.D.regen = 0;
    } else if (p.hp > 0) {
      if (p.hp <= 1) Dn.log(L('배가 고파서 더는 버틸 수 없었다...', "Too hungry to keep going..."), Dn.T.base);   // 쓰러진 이유가 기록에 남게
      Dn.damage(p, 1, null, Dn.T.base);
    }
    if (b0 > 20 && p.belly <= 20) { Dn.log(L('배가 고파졌다...', 'Getting hungry...'), Dn.T.base); Dn.stopAuto(L('배가 고프다!', "You're hungry!")); }
    if (b0 > 10 && p.belly <= 10) Dn.log(L('배가 너무 고프다! 빨리 뭔가 먹어야 한다!', 'So hungry! Need to eat something fast!'), Dn.T.base);
    if (b0 > 0 && p.belly <= 0) { Dn.log(L('배가 고파서 기운이 없다! HP가 줄어든다!', 'Weak from hunger! HP is dropping!'), Dn.T.base); Dn.stopAuto(); }
  }
  // 필드와 날씨가 턴마다 하는 일
  function fieldTurn(p) {
    if (Dn.D.terrain && --Dn.D.terrainT <= 0) {   // 필드가 끝났다
      Dn.log(L(`발밑의 ${TERRAINS[Dn.D.terrain].icon} ${jo(TERRAINS[Dn.D.terrain].n, '이')} 사라졌다.`, `The ${TERRAINS[Dn.D.terrain].icon} ${TERRAINS[Dn.D.terrain].n} faded.`), Math.max(Dn.T.cursor, Dn.T.moveEnd));
      Dn.D.terrain = null; CUR_TERRAIN = null;
    }
    if (Dn.D.terrain === 'grassy' && Dn.D.turn % SAND_EVERY === 0) {   // 그래스필드: 땅에 있는 포켓몬이 조금씩 회복
      const at = Math.max(Dn.T.cursor, Dn.T.moveEnd);
      for (const c of [p, ...Dn.D.mons]) if (!c.npc && c.hp > 0 && c.hp < c.maxhp && grounded(c)) Dn.heal(c, Math.max(1, Math.floor(c.maxhp / 16)), at);
    }
    if (weatherRaw() === 'hail' && Dn.D.turn % SAND_EVERY === 0) {   // 싸라기눈 (끝없는 던전 규칙): 얼음 타입이 아니면 데미지
      const at = Math.max(Dn.T.cursor, Dn.T.moveEnd);
      for (const c of [p, ...Dn.D.mons]) {
        if (c.npc || c.hp <= 0 || c.types.includes(15) || abilityOf(c).chipImmune) continue;
        if (c.player || Dn.seen(c)) Dn.log(L(`싸라기눈이 ${jo(Dn.nm(c), '을')} 덮쳤다!`, `${Dn.nm(c)} is buffeted by the hail!`), at);
        const hp0 = c.hp;
        Dn.damage(c, EX.data.balance.fixed.weather, null, at);
        if (c === p) Dn.D.wxChip = (Dn.D.wxChip || 0) + Math.max(0, hp0 - c.hp);
      }
    }
    if (weatherNow() === 'sand' && Dn.D.turn % SAND_EVERY === 0) {
      const at = Math.max(Dn.T.cursor, Dn.T.moveEnd);
      for (const c of [p, ...Dn.D.mons]) {
        if (c.npc || c.hp <= 0 || c.types.some(t => t === 5 || t === 6 || t === 9) || abilityOf(c).chipImmune) continue;
        if (c.player || Dn.seen(c)) Dn.log(L(`모래바람이 ${jo(Dn.nm(c), '을')} 덮쳤다!`, `${Dn.nm(c)} is buffeted by the sandstorm!`), at);
        const hp0 = c.hp;
        Dn.damage(c, EX.data.balance.fixed.weather, null, at);
        if (c === p) Dn.D.wxChip = (Dn.D.wxChip || 0) + Math.max(0, hp0 - c.hp);   // 자동 이동은 모래바람 데미지로 멈추지 않는다 (autoTick)
      }
    }
  }
  // 함정 발견
  function findTraps(p) {
    // 함정 발견: 리더 옆 칸은 기본 20%. 날카로운눈·위험예지는 그 특성을 가진 포켓몬(동료 포함) 근처에서
    const finders = [p, ...Dn.allies()];
    const findChance = (m, tr) => {
      const dist = Dn.cheb(m, tr) || (tr.x === m.x && tr.y === m.y ? 0 : 1), A = abilityOf(m);   // 큰 몸 아래의 함정은 옆 칸처럼 본다
      if (dist === 0) return 0;
      if (dist === 1) return A.keenEye ? 1 : A.anticipation ? 0.6 : m === p ? 0.2 : 0;
      return dist === 2 && A.anticipation ? 0.5 : 0;
    };
    for (const tr of Dn.D.traps) {
      const chance = Math.max(...finders.map(m => findChance(m, tr)));
      if (!tr.seen && chance > 0 && Math.random() < chance) {
        tr.seen = true; Dn.log(L(`${jo(TRAPS[tr.kind].n, '을')} 발견했다!`, `Found a ${TRAPS[tr.kind].n}!`), Dn.T.base);
      }
    }
  }
  function afterPlayer() {
    const p = Dn.P();
    Dn.statusTick(p);
    const pSpeedy = (abVal(p, 'speedy') || 0) + (heldOf(p).speedy || 0);
    const trip = Dn.sm(p, 'hasteLead') && Math.random() < Dn.sm(p, 'hasteLead') && Dn.hostilesVisible().length;   // 시간을 넘는 발걸음: 적만 쉰다
    if (pSpeedy && Math.random() < pSpeedy && Dn.hostilesVisible().length) { Dn.abLog(p, L(`${jo(Dn.nm(p), '은')} 재빠르게 움직였다!`, `${Dn.nm(p)} moved quickly!`), Dn.T.base); Dn.D.mons.forEach(e => { if (!e.npc) Dn.abilityTick(e); }); }
    else for (const e of Dn.turnOrder()) {
      if (Dn.D.dead) break;
      if (e.dead) continue;
      if (trip && !e.ally) { if (!e.npc) Dn.abilityTick(e); continue; }
      const ex = e.x, ey = e.y;
      Dn.enemyAct(e);
      // 화난 켈리몬: 이동만 한 번 더 (한 턴에 두 칸)
      if (e.thief && !Dn.D.dead && e.hp > 0 && (e.x !== ex || e.y !== ey)) { e.moveOnly = true; Dn.enemyAct(e); e.moveOnly = false; }
      Dn.statusTick(e);
      const es = (abVal(e, 'speedy') || 0) + (heldOf(e).speedy || 0) + Dn.sm(e, 'haste');   // 선제공격손톱: 동료(지닌 포켓몬)도
      if (es && !e.npc && !Dn.D.dead && e.hp > 0 && Math.random() < es) Dn.enemyAct(e);
    }
    // 동료: 배가 고프지 않은 동안 조금씩 회복 (플레이어와 같은 속도)
    for (const a of Dn.allies()) {
      a.regen = (a.regen || 0) + Dn.naturalHeal(a);
      if (a.regen >= 1) { const n = Math.floor(a.regen); if (p.belly > 0 && a.hp < a.maxhp) a.hp = Math.min(a.maxhp, a.hp + n); a.regen -= n; }
    }
    p.partners = dungeonById(Dn.run.dungeon).pure ? -1 : (Dn.run.party || []).length;   // 혼자 탐험 보정 (청정의 탑은 없음): 동료 없이 들어왔을 때만 (동료가 모두 쓰러져도 생기지 않음)
    Dn.D.turn++; Dn.run.turnsOnFloor++; Dn.run.turns = (Dn.run.turns || 0) + 1;
    if (Dn.run.turnsOnFloor % Dn.ABILITY_RENEW === 0) Dn.renewAbilities();
    if (Dn.run.turnsOnFloor % 20 === 0) Dn.ensureMissionTargets();   // 임무 대상이 사라졌으면 다시 (v1.03 보강)   // 층에 들어설 때 발동하는 특성: 같은 층에서 100턴마다 다시
    if (Dn.run.rest) Dn.run.turnsOnFloor = 0;   // 쉼터에는 바람이 불지 않는다
    const WD = windOf(Dn.D.dg), wi = WD.warn.indexOf(Dn.run.turnsOnFloor);
    if (wi >= 0) {
      Sound.play('wind');
      Dn.log(L(['어디선가 바람이 불어오기 시작했다...', '바람이 강해졌다... 서두르자!', '바람이 매우 강해졌다! 곧 날려갈 것 같다!'], ['Something is stirring... A wind started blowing...', 'The wind is getting stronger... Hurry!', "The wind is very strong! You're about to be blown away!"])[wi], Dn.T.base);
      Dn.setFace(wi === 2 ? 'Worried' : 'Surprised', 2000); Dn.stopAuto();
    }
    if (Dn.run.turnsOnFloor >= WD.limit && !Dn.D.dead) {
      Dn.log(L('거센 바람에 날려 던전 밖으로 쫓겨났다!', 'The fierce wind blew you out of the dungeon!'), Dn.T.base);
      Dn.D.dead = true; Dn.stopAuto();
      Dn.D.prompts = [() => Game.endRun('wind')];
    }
    for (const dl of Dn.D.delayed.filter(x => Dn.D.turn >= x.at)) {
      if (dl.t.hp > 0 && (dl.t.player || Dn.D.mons.includes(dl.t))) {
        const at = Math.max(Dn.T.cursor, Dn.T.moveEnd);
        Dn.log(L(`${dl.move.n}의 공격이 ${Dn.nm(dl.t)}에게 떨어졌다!`, `${Dn.nm(dl.t)} took the ${dl.move.n} attack!`), at);
        Dn.D.fx.push({ kind: 'ring', x: dl.t.x, y: dl.t.y, at, dur: 400 * Dn.spd(), color: '#f95587' });
        Dn.delayedHit(dl, at);
        Dn.T.cursor = at + 250;
      }
    }
    Dn.D.delayed = Dn.D.delayed.filter(x => Dn.D.turn < x.at);
    hungerTurn(p);
    // 나이트메어: 주변의 잠든 적이 악몽에 시달린다
    for (const c of [p, ...Dn.D.mons]) {
      if (c.hp <= 0 || !abilityOf(c).badDreams) continue;
      for (const e of [p, ...Dn.D.mons]) if (e.hp > 0 && e.status === 'slp' && Dn.hostileTo(c, e) && Dn.cheb(c, e) <= 4) {
        if (e.player || Dn.seen(e)) Dn.log(L(`${jo(Dn.nm(e), '은')} 악몽에 시달리고 있다!`, `${Dn.nm(e)} is tormented by nightmares!`), Dn.T.base);
        Dn.damage(e, Dn.pctDmg(e, 1 / 8), null, Dn.T.base);
      }
    }
    for (const c of [p, ...Dn.D.mons]) if (c.hp > 0 && !Dn.passable(c, c.x, c.y)) Dn.unstick(c);
    fieldTurn(p);
    findTraps(p);
    // 적 추가 등장
    if (!Dn.D.noSpawn && --Dn.D.spawnT <= 0) {
      Dn.D.spawnT = Dn.run.hard ? rint(...HARD_SPAWN) : Dn.D.rule === 'many' ? rint(15, 25) : rint(30, 45);   // 하드모드: 더 빨리 다시 나타난다
      if (Dn.D.mons.filter(m => !m.npc && !m.ally).length < EX.rules.floors.filled(12, Dn.D.dg)) { const t = Dn.randomRoomTile({ hidden: true, far: 7 }); if (t) Dn.spawnEnemy(t); }
    }
    for (const c of [p, ...Dn.D.mons]) if (c.gim) Dn.GM.tick(c, Dn.gimGame, Math.max(Dn.T.cursor, Dn.T.moveEnd));   // 배틀 기믹의 남은 턴
    // 모습 확인 (HP·날씨에 따라 바뀌는 포켓몬, 모르페코는 MORPEKO_TURNS턴마다)
    for (const c of [p, ...Dn.D.mons]) {
      if (c.hp <= 0 || !FORMS_OF[c.sp]) continue;
      if (c.sp === 877 && Dn.D.turn % Dn.MORPEKO_TURNS === 0) c.hangry = !c.hangry;
      Dn.formCheck(c, Dn.T.base);
    }
    Dn.computeVis();
    for (const c of Dn.teamAll()) Dn.skillAt('turn', c);
    Dn.endTurnTiming();
    if (Dn.D.learnQueue.length) Dn.D.prompts.push(learnPrompt);
  }

  function learnPrompt() {
    const mid = Dn.D.learnQueue.shift(); if (mid == null) return;
    Dn.stopAuto();
    const p = Dn.P();
    if (p.moves.some(m => m.id === mid)) { if (Dn.D.learnQueue.length) Dn.D.prompts.push(learnPrompt); return; }
    Dn.tell('learn', mid);
    if (Dn.D.learnQueue.length) Dn.D.prompts.push(learnPrompt);
  }
  // 고른 자리의 기술을 잊고 새 기술을 배운다
  function learnOver(p, i, mid) {
    const m = p.moves[i], mv = DATA.moves[mid];
    Dn.log(L(`${jo(DATA.moves[m.id].n, '을')} 잊고 ${jo(mv.n, '을')} 배웠다!`, `Forgot ${DATA.moves[m.id].n} and learned ${mv.n}!`), Dn.now());
    p.moves[i] = newMove(p, mid);
  }

  Object.assign(Dn, { act, autoFace, learnOver });
})(EX.dungeon);
