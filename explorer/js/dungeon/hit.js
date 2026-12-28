// 던전: 기술에 맞은 뒤의 일, 자신에게 거는 효과
'use strict';

(Dn => {
  // 기술에 붙은 능력 변화
  function hitStats(move, secondary, serene, user, tgt, at) {
    if ((move.sc || move.scMul) && secondary && Math.random() * 100 < move.scc * serene) {
      // 자신의 능력 변화는 한 번 쓸 때 한 번만 (주변 기술로 여럿을 맞혀도 겹치지 않게)
      const selfOk = user.hp > 0 && !user.selfScDone;
      if (tgt.hp > 0) for (const [st, m] of move.scMul || []) Dn.statCut(tgt, st, m, at, user);
      for (const [st, ch] of move.sc || []) {
        if (move.ss) { if (selfOk) Dn.statChange(user, st, ch, at, user); continue; }
        if (ch < 0 && tgt.hp > 0) Dn.statChange(tgt, st, ch, at, user);
        if (ch > 0 && selfOk) Dn.statChange(user, st, ch, at, user);
      }
      if (move.ss || (move.sc || []).some(([, ch]) => ch > 0)) user.selfScDone = true;
    }
  }
  // 데미지를 알리고 준다
  function showHit(r, at, tgt, total, hits, blocked, parts, R, user, move) {
    if (r.crit) Dn.log(L('급소에 맞았다!', 'A critical hit!'), at, 'crit');
    // 급소는 분홍, 효과가 굉장하면 주황, 별로면 회청 (급소 + 굉장함은 둘 다 표시)
    const ec = r.crit ? (r.eff > 1 ? 'crit super' : 'crit') : r.eff > 1 ? 'super' : r.eff < 1 ? 'weak' : undefined;
    const et = effText(r.eff); if (et) Dn.log(et, at, r.eff > 1 ? 'super' : 'weak');
    Dn.log(L(`${jo(Dn.nm(tgt), '은')} ${total}의 데미지를 입었다.`, `${Dn.nm(tgt)} took ${total} damage.`) + (hits - blocked > 1 ? L(` (${hits - blocked}회)`, ` (${hits - blocked} hits)`) : ''), at, ec);
    const snd = tgt.player ? 'hurt' : r.crit ? 'crit' : r.eff > 1 ? 'super' : r.eff < 1 ? 'weak' : 'hit';
    const own = total > 0 ? MoveSfx.struck(Dn.D.fx, tgt, snd, at) : snd;   // 기술의 소리가 있으면 기본 타격음 대신 그것이 난다 (js/movesfx.js)
    if (total > 0) Sound.play(own, at);
    const hpBefore = tgt.hp;
    const perHit = parts.length > 1 && !R.falseSwipe && !R.comeuppance;
    if (parts.length > 1) MoveFx.again(Dn.D.fx, tgt, parts.length, user.fxUse);   // 연속기: 맞은 횟수만큼 타격 이펙트를 되풀이한다
    if (perHit) parts.forEach((d, i) => { if (i && own === snd) Sound.play('hit', at + i * MoveFx.AGAIN); Dn.popup(tgt, String(d), r.eff > 1 ? '#ffb02e' : r.eff < 1 ? '#8ea6c8' : tgt.player ? '#ff8a8a' : '#fff', at + i * MoveFx.AGAIN, r.eff < 1 ? 'small' : undefined); });
    if (total > 0) Dn.damage(tgt, total, user, at, r.eff, r.crit, hits > 1, perHit, breaksAbility(user, move));
    const dealt = Math.max(0, hpBefore - Math.max(0, tgt.hp));   // 실제로 깎인 HP
    return dealt;
  }
  // 데미지를 준 뒤: 상태이상, 가두기, 맞은 쪽 특성, 도구
  function afterDamage(tgt, secondary, move, serene, at, user, R, A, r, total, mt) {
    if (tgt.hp > 0 && secondary) {
      if (move.ail && Math.random() * 100 < move.ac * serene) Dn.inflict(tgt, move.ailPick ? pick(move.ailPick) : AILMENT_MAP[move.ail], at, false, user, move.tox);
      if (move.fl && Math.random() * 100 < move.fl * serene) setFlinch(tgt, at);
    }
    // 가두는 기술 (v0.102 보강): 4~5턴 동안 걷지 못하고 정해진 데미지 (보스는 절반 턴). 바로 옆 칸에서 맞을 때만 (원거리로 쏴도 멀리서는 갇히지 않는다)
    if (tgt.hp > 0 && R.bind) Dn.bindTo(tgt, user, at, move.n);
    if (tgt.hp > 0 && A.stench && Math.random() < 0.1 * serene) setFlinch(tgt, at);
    if (tgt.hp > 0 && A.poisonTouch && Math.random() < 0.3) Dn.inflict(tgt, 'psn', at, false, user);
    // 모래뿜기·넘치는씨 (v0.102 보강): 공격을 받으면 모래바람 / 그래스필드 (원작처럼)
    if (tgt !== user && r.dmg > 0) { const TA = abilityOf(tgt); if (TA.hitWeather && weatherRaw() !== TA.hitWeather) Dn.setWeather(TA.hitWeather, tgt, at + 100); if (TA.hitTerrain && CUR_TERRAIN !== TA.hitTerrain) Dn.setTerrain(TA.hitTerrain, tgt, at + 100); }
    if (tgt.hp > 0 && r.crit && abilityOf(tgt).angerPoint) { tgt.stages[2] = EX.data.balance.change.max; Dn.abLog(tgt, L(`${Dn.nm(tgt)}의 공격이 최대로 올라갔다!`, `${Dn.nm(tgt)} maxed its Attack!`), at); }
    if (tgt.hp > 0 && total > 0) onHitAbility(tgt, user, move, mt, at);
    if (total > 0 && user.hp > 0 && abilityOf(tgt).spicySpray && !user.status) { Dn.abLog(tgt, L(`${jo(Dn.nm(user), '은')} 하바네로분출에 데었다!`, `${Dn.nm(user)} was burned by the Spicy Spray!`), at); Dn.inflict(user, 'brn', at, false, tgt); }
    if (total > 0 && tgt !== user) Dn.skillAt('struck', tgt, { foe: user, dmg: total, physical: move.c === 2, at });
    const slip = Dn.sm(user, 'slip') > 0 && Math.random() < Dn.sm(user, 'slip');   // 치고 빠지기: 반격을 피한다
    if (tgt !== user) Dn.effectAnswer(tgt, user, tgt.took || 0, move.c === 2, at, slip);   // 분노·반격·받아던지기: 실제로 깎인 HP 로 (effects.js)
    if (isContact(move) && total > 0 && !A.noContact && !slip) contactAbility(user, tgt, at);
    const Hu = heldOf(user);
    // 울퉁불퉁멧은 접촉 반격 특성(까칠한피부 등)과 겹치지 않는다
    if (Hu.shellBell && total > 0 && user.hp > 0) Dn.heal(user, Math.max(1, Math.floor(total / Hu.shellBell)), at);
    if (Hu.lifeOrb && total > 0 && user.hp > 0 && !user.lifeOrbHit) { user.lifeOrbHit = true; Dn.log(L(`${jo(Dn.nm(user), '은')} 생명이 조금 깎였다!`, `${Dn.nm(user)} lost some of its HP!`), at); Dn.damage(user, Dn.pctDmg(user, 1 / 10), null, at); }
    if (heldOf(tgt).helmet && !abilityOf(tgt).contact?.dmg && isContact(move) && total > 0 && !slip && user.hp > 0) { Dn.log(L(`${jo(Dn.nm(user), '은')} ${jo(ITEMS[tgt.held].n, '으로')} 데미지를 입었다!`, `${Dn.nm(user)} was hurt by the ${ITEMS[tgt.held].n}!`), at); Dn.damage(user, Dn.pctDmg(user, 1 / heldOf(tgt).helmet), tgt, at); }
    if (tgt.hp > 0 && total > 0 && abilityOf(tgt).colorChange && mt && !(tgt.gim && tgt.gim.type) && !(tgt.types.length === 1 && tgt.types[0] === mt)) { tgt.types = [mt]; Dn.abLog(tgt, L(`${jo(Dn.nm(tgt), '은')} ${typeName(mt)} 타입이 되었다!`, `${Dn.nm(tgt)} became the ${typeName(mt)} type!`), at); }
  }
  // 공격이 닿지 않는 까닭: protect 방어 중, hidden 숨었다, terrain 사이코필드가 선제기를 막는다. 닿으면 null
  function shielded(user, tgt, move) {
    if (tgt.protecting && tgt !== user && !move.through) return 'protect';
    if (tgt.charging && tgt.charging.invuln) return 'hidden';
    return terrainOn(tgt, 'psychic') && tgt !== user && Dn.hostileTo(user, tgt) && PRIORITY_MOVES.includes(move.id) ? 'terrain' : null;
  }
  // 첫 대를 대신 맞는 것: disguise 탈, ice 아이스페이스(물리만). 없으면 null
  function maskOf(user, tgt, move) {
    if (defAbility(user, tgt, move).disguise && !tgt.disguiseBroken) return 'disguise';
    return move.c === 2 && tgt.sp === 875 && !tgt.noice && (tgt.baseAbility ?? tgt.ability) === 248 && !breaksAbility(user, move) ? 'ice' : null;
  }
  // 기술 이펙트(공유 js/movefx.js): 쓸 때마다 번호를 받는다. 턴 번호를 주면 화면 번쩍임이 한 턴에 한 번까지다. 공유 파일이 옛것이면 번호 없이 전처럼 돈다
  const fxBegin = () => (MoveFx.begin ? MoveFx.begin(Dn.D.turn) : undefined);
  const fxMiss = (user, t) => { if (MoveFx.miss) MoveFx.miss(Dn.D.fx, t, user.fxUse); };
  // 맞히기를 굴리고, 맞지 않았으면(빗나감·방어·면역) 그 과녁에 미리 넣어 둔 타격 그림을 거둔다. 맞았으면 true
  function hitOrClear(user, tgt, move, at, R) {
    const was = user.landed; user.landed = false;
    resolveHit(user, tgt, move, at, R);
    const ok = user.landed; if (!ok) fxMiss(user, tgt);
    user.landed = was || ok;
    return ok;
  }
  // 지연 공격(미래예지)이 떨어진다. 타격 그림은 쓸 때가 아니라 이때 넣는다 (쓸 때의 것은 moves.js 가 거둔다. 공유 파일이 옛것이면 거두지 못하므로 여기서 다시 넣지 않는다)
  function delayedHit(dl, at) {
    dl.user.fxUse = fxBegin();
    if (MoveFx.miss && (dl.t.player || Dn.seen(dl.t))) MoveFx.hit(Dn.D.fx, dl.move.id, dl.user, [dl.t], at, Dn.spd());
    hitOrClear(dl.user, dl.t, { ...dl.move, a: 0 }, at);
  }
  function resolveHit(user, tgt, move, at, R = {}) {
    if (tgt.hp <= 0) return;
    const bh = Dn.beforeHit(user, tgt, move, R, at); if (bh.stop) return;
    tgt = bh.tgt; tgt.took = 0;   // 이번 공격으로 깎인 HP 를 다시 센다 (status.js 의 damage 가 더한다)
    const shield = shielded(user, tgt, move);
    if (shield === 'protect') { Dn.log(L(`${jo(Dn.nm(tgt), '은')} 공격으로부터 몸을 지켰다!`, `${Dn.nm(tgt)} protected itself!`), at); Dn.popup(tgt, L('방어', 'Protect'), '#9fd8ff', at); user.lastMissed = true; return; }
    if (shield === 'hidden') { Dn.log(L(`${Dn.nm(tgt)}에게 공격이 닿지 않았다!`, `The attack couldn't reach ${Dn.nm(tgt)}!`), at); user.lastMissed = true; return; }
    tgt.lastHitContact = isContact(move) && !abilityOf(user).longReach;   // 유폭: 마지막으로 맞은 기술이 접촉 기술인지
    if (shield === 'terrain') { Dn.log(L(`${jo(Dn.nm(tgt), '은')} 사이코필드에 지켜지고 있다!`, `${Dn.nm(tgt)} is protected by the Psychic Terrain!`), at); user.lastMissed = true; return; }   // 사이코필드: 선제기를 막는다
    const A = abilityOf(user), Dd = defAbility(user, tgt, move), mt = moveType(user, move);
    // 흡수·무효 특성
    if (Dd.absorb && Dd.absorb.t === mt && tgt !== user) {
      const ab = Dd.absorb;
      if (ab.heal) { Dn.abLog(tgt, L(`${jo(Dn.nm(tgt), '은')} 공격을 흡수했다!`, `${Dn.nm(tgt)} absorbed the attack!`), at); Dn.heal(tgt, Math.floor(tgt.maxhp * ab.heal / 100), at); }
      else if (ab.flash) { Dn.abLog(tgt, L(`${Dn.nm(tgt)}의 불꽃 위력이 올라갔다!`, `${Dn.nm(tgt)}'s Fire power rose!`), at); tgt.flashFire = true; }
      else { Dn.abLog(tgt, L(`${jo(Dn.nm(tgt), '은')} 공격을 받아냈다!`, `${Dn.nm(tgt)} took in the attack!`), at); Dn.statChange(tgt, ab.st, ab.ch, at, tgt); }
      return;
    }
    if (move.c === 1 && Dd.magicBounce && (move.ail || EX.systems.change.lowers(move))) { Dn.abLog(tgt, L(`${jo(Dn.nm(tgt), '은')} 변화 기술을 튕겨냈다!`, `${Dn.nm(tgt)} bounced the status move back!`), at); return; }
    const r = calcHit(user, tgt, move);
    if (r.miss) { Sound.play('miss', at); Dn.popup(tgt, 'MISS', '#ddd', at); Dn.log(L(`${jo(Dn.nm(tgt), '은')} 공격을 피했다!`, `${Dn.nm(tgt)} avoided the attack!`), at); user.lastMissed = true; return; }
    if (!(move.c !== 1 && r.eff === 0)) user.landed = true;   // 숙련도: 효과가 없는 상대에게 맞은 것은 빼고
    const serene = (A.serene ? 2 : 1) * (1 + Dn.sm(user, 'wicked'));
    const secondary = !(A.sheer && move.c !== 1) && !(Dd.shieldDust && move.c !== 1);
    if (move.c !== 1) {
      if (r.eff === 0) { Dn.log(L(`${Dn.nm(tgt)}에게는 효과가 없는 것 같다...`, `It doesn't affect ${Dn.nm(tgt)}...`), at, 'weak'); return; }
      let hits = move.hits ? (A.skillLink ? move.hits[1] : rint(move.hits[0], move.hits[1])) : 1;
      if (R.popBomb && !A.skillLink) { hits = 1; while (hits < move.hits[1] && Math.random() < 0.9) hits++; }
      if (heldOf(user).loadedDice && move.hits && move.hits[1] > move.hits[0] && hits < 4) hits = Math.min(move.hits[1], move.hits[1] === 5 ? rint(4, 5) : 4);   // 속임수주사위: 4회 이상
      if (move.basic) hits += EX.systems.skillFx.strikes(user, Math.random);
      // 탈·아이스페이스는 첫 대만 막는다 (v0.93): 연속기는 남은 대가 그대로 들어간다 (원작처럼)
      let blocked = false; const mask = maskOf(user, tgt, move);
      if (mask === 'disguise' && r.dmg > 0) {   // 탈: 층마다 첫 공격을 탈이 대신 맞는다
        tgt.disguiseBroken = true; Dn.abLog(tgt, L(`${Dn.nm(tgt)}의 탈이 대신 공격을 받았다! 탈이 벗겨졌다!`, `${Dn.nm(tgt)}'s disguise took the hit! Its disguise was busted!`), at); Dn.formCheck(tgt, at, true);
        Dn.damage(tgt, Dn.pctDmg(tgt, 1 / 8), null, at); blocked = true;
      } else if (mask === 'ice') {
        Dn.abLog(tgt, L(`${jo(Dn.nm(tgt), '은')} 얼음 얼굴로 공격을 막아냈다!`, `${Dn.nm(tgt)}'s Ice Face blocked the attack!`), at); tgt.noice = true; Dn.formCheck(tgt, at); blocked = true;
      }
      if (blocked && hits <= 1) return;
      if (user.hurtNow) user.hurtNow.add(tgt);
      const parts = blocked ? [] : [r.dmg];   // 연속기: 한 대씩 (맞을 때마다 숫자를 띄운다)
      for (let i = 1; i < hits; i++) parts.push(calcHit(user, tgt, { ...move, a: 0, mul: (move.mul || 1) * (R.escalate ? i + 1 : R.rollout ? EX.data.moveFix.rollout.mul[i] : 1) }).dmg || 0);
      let total = parts.reduce((a, b) => a + b, 0);
      if (R.falseSwipe) total = Math.max(0, Math.min(total, tgt.hp - 1));
      // 앙갚음: 지난 턴 이후 공격으로 받은 데미지의 1.5배 (받은 적이 없으면 실패)
      if (R.comeuppance) {
        if (!(user.lastHurt > 0 && user.lastHurtTurn >= Dn.D.turn - 1)) { Dn.log(L('그러나 갚아 줄 데미지가 없었다!', 'But there was no damage to pay back!'), at); return; }
        total = Math.floor(user.lastHurt * 1.5);
      }
      if (Dn.party(user) && !move.basic && total > 0) tgt.hitByMove = true;   // 기술 없이 쓰러뜨리면 경험치 절반 (원작)
      const dealt = showHit(r, at, tgt, total, hits, blocked, parts, R, user, move);
      if (dealt > 0 && user.hp > 0 && Dn.sm(user, 'leech')) Dn.heal(user, Math.max(1, Math.floor(dealt * Dn.sm(user, 'leech'))), at);
      if (move.dr && dealt > 0) {
        const amt = Math.max(1, Math.floor(dealt * (move.dr > 0 ? DRAIN_PCT : -move.dr * RECOIL_MUL) / 100));
        if (move.dr > 0) {
          if (abilityOf(tgt).liquidOoze) { Dn.abLog(tgt, L(`${jo(Dn.nm(user), '은')} 해감액을 흡수했다!`, `${Dn.nm(user)} sucked up the liquid ooze!`), at); Dn.damage(user, amt, tgt, at); }
          else Dn.heal(user, amt, at);
        } else if (!A.rockHead) { Dn.log(L(`${jo(Dn.nm(user), '은')} 반동으로 데미지를 입었다.`, `${Dn.nm(user)} was hurt by recoil.`), at); Dn.damage(user, amt, null, at); }
      }
      afterDamage(tgt, secondary, move, serene, at, user, R, A, r, total, mt);
    } else if (R.seed) {
      Dn.sow(tgt, user, at, true);
    } else if (R.transform) {
      if (!Dn.transformInto(user, tgt, at, true)) Dn.log(L('그러나 실패했다!', 'But it failed!'), at);
    } else if (R.sketch) {
      sketchFrom(user, tgt, at);
    } else if (R.taunt) {
      Dn.provoke(tgt, user, at, true);
    } else if (R.yawn) {
      Dn.drowse(tgt, user, at, true);
    } else if (move.ail) {
      if (Math.random() * 100 < (move.ac || 100)) Dn.inflict(tgt, AILMENT_MAP[move.ail], at, true, user, move.tox);
      else Dn.log(L(`${Dn.nm(tgt)}에게는 통하지 않았다!`, `It didn't work on ${Dn.nm(tgt)}!`), at);
    }
    hitStats(move, secondary, serene, user, tgt, at);
  }
  // 스케치 (v0.99): 리더는 상대 기술 중 골라서, 동료는 아무거나 하나. 적이 쓰면 아무 일도 없다
  function sketchFrom(user, tgt, at) {
    if (!(user.player || user.ally) || user.tf) { Dn.log(L('그러나 아무 일도 일어나지 않았다!', 'But nothing happened!'), at); return; }
    const left = sketchLeft(user);
    if (left <= 0) { Dn.log(L('스케치할 수 있는 횟수를 다 썼다! (Lv11·21…91이 될 때마다 한 번씩 늘어난다)', 'No Sketch uses left! (One more at each of Lv11, 21 … 91)'), at); return; }
    const have = new Set([...user.moves.map(m => m.id), ...(user.tms || [])]);
    const cands = [...new Set((tgt.moves || []).map(m => m.id))].filter(m => DATA.moves[m] && m !== SKETCH && m !== 165 && !have.has(m));
    if (!cands.length) { Dn.log(L(`${Dn.nm(tgt)}에게서 새로 배울 수 있는 기술이 없다!`, `There's no new move to learn from ${Dn.nm(tgt)}!`), at); return; }
    if (!user.player) { learnSketch(user, pick(cands), at); return; }
    Dn.D.prompts.push(() => Dn.tell('sketch', user, tgt, cands, left));
  }
  function learnSketch(user, mid, at) {
    const S = Game.save, ch = Dn.monOf(user), i = user.moves.findIndex(m => m.id === SKETCH), mv = newMove(user, mid);
    if (i >= 0) user.moves[i] = mv; else if (user.moves.length < 4) user.moves.push(mv);
    user.tms = [...new Set([...(user.tms || []), mid])];
    if (ch) { S.sketched = S.sketched || {}; S.sketched[ch.id] = [...(S.sketched[ch.id] || []), mid]; ch.tms = [...new Set([...(ch.tms || []), mid])]; }
    Sound.play('levelup', at);
    Dn.log(L(`✏️ ${jo(Dn.nm(user), '은')} ${jo(DATA.moves[mid].n, '을')} 스케치했다! (마을의 기술 설정에서도 언제든 넣을 수 있다)`, `✏️ ${Dn.nm(user)} sketched ${DATA.moves[mid].n}! (You can also set it any time in town's move settings)`), at);
    Game.persist();
  }
  function setFlinch(c, at) {
    if (c.big) return;   // 다이맥스한 포켓몬은 풀죽지 않는다
    if (abilityOf(c).noFlinch) { Dn.abLog(c, L(`${jo(Dn.nm(c), '은')} 풀죽지 않는다!`, `${Dn.nm(c)} won't flinch!`), at); return; }
    c.flinch = true;
  }
  // 맞았을 때 발동하는 특성 (주눅, 정의의마음, 지구력, 깨어진갑옷, 열교환)
  function onHitAbility(tgt, user, move, mt, at) {
    const o = abilityOf(tgt).onHitBy; if (!o) return;
    if (o.types && !o.types.includes(mt)) return;
    if (o.t && o.t !== mt) return;
    if (o.phys && move.c !== 2) return;
    Dn.statChange(tgt, o.st, o.ch, at, tgt);
    if (o.st2) Dn.statChange(tgt, o.st2, o.ch2, at, tgt);
  }
  // 접촉 공격에 반응하는 특성
  function contactAbility(user, tgt, at) {
    const D_ = abilityOf(tgt), A = abilityOf(user);
    const c = D_.contact;
    if (c && user.hp > 0) {
      if (c.ail && Math.random() * 100 < c.c) Dn.inflict(user, c.ail === 'spore' ? pick(['psn', 'par', 'slp']) : c.ail, at, false, tgt);
      if (c.dmg) { const amt = Dn.pctDmg(user, 1 / c.dmg); Dn.abLog(tgt, L(`${jo(Dn.nm(user), '은')} 상처를 입었다!`, `${Dn.nm(user)} was hurt!`), at); Dn.damage(user, amt, tgt, at); }
      if (c.st) Dn.statChange(user, c.st, c.ch, at, tgt);
      if (c.flinch && Math.random() * 100 < c.flinch) setFlinch(user, at);
      if (c.item && tgt.player && Math.random() * 100 < c.item) { const id = weighted(EX.systems.loot.table(Dn.D.act, Dn.D.dg)); if (Dn.addToBag(id)) Dn.abLog(tgt, L(`${jo(ITEMS[id].n, '을')} 빼앗았다!`, `Stole ${ITEMS[id].n}!`), at); }
    }
    if (A.magician && Dn.party(user) && Math.random() < 0.1) { const id = weighted(EX.systems.loot.table(Dn.D.act, Dn.D.dg)); if (Dn.addToBag(id)) Dn.abLog(user, L(`${jo(ITEMS[id].n, '을')} 손에 넣었다!`, `Got ${ITEMS[id].n}!`), at); }
  }
  function applySelf(user, move, at, R = {}, mid = 0) {
    if (R.setTerrain) {
      if (Dn.D.terrain === R.setTerrain && Dn.D.terrainT > TERRAIN_TURNS / 2) Dn.log(L(`그러나 이미 ${TERRAINS[R.setTerrain].n}이다!`, `But it's already ${TERRAINS[R.setTerrain].n}!`), at);
      else Dn.setTerrain(R.setTerrain, user, at, true);   // 절반 넘게 지났으면 다시 깔아 턴을 늘린다
      return;
    }
    if (R.setWx) {
      if (weatherNow() === R.setWx) Dn.log(L(`그러나 날씨는 이미 ${WEATHERS[R.setWx].n}이다!`, `But the weather is already ${WEATHERS[R.setWx].n}!`), at);
      else Dn.setWeather(R.setWx, user, at, true);
      return;
    }
    if (R.protect) {
      const chain = user.protectPrev ? (user.protectChain || 0) : 0;
      if (Math.random() < 1 / 2 ** chain) { user.protecting = true; user.protectChain = chain + 1; Dn.log(L(`${jo(Dn.nm(user), '은')} 방어 태세에 들어갔다!`, `${Dn.nm(user)} braced itself!`), at); Dn.D.fx.push({ kind: 'ring', x: user.x, y: user.y, at, dur: 400 * Dn.spd(), color: '#9fd8ff' }); }
      else { user.protectChain = 0; Dn.log(L('그러나 실패했다! (연속으로 쓰면 실패하기 쉽다)', 'But it failed! (More likely to fail in a row)'), at); }
      return;
    }
    if (R.rest) {
      if (user.hp >= user.maxhp && !user.status) { Dn.log(L('그러나 실패했다!', 'But it failed!'), at); return; }
      Dn.heal(user, user.maxhp, at);
      user.status = 'slp'; user.statusT = EX.systems.ailments.turns('slp', REST_TURNS, 0, Dn.shakeCut(user)); user.yawnT = 0;
      Dn.log(L(`${jo(Dn.nm(user), '은')} 잠들어서 건강해졌다!`, `${Dn.nm(user)} slept and became healthy!`), at);
      return;
    }
    // 날씨가 맞아야 하는 기술 (오로라베일: 설경일 때만)
    if (R.needWx && weatherNow() !== R.needWx) { Dn.log(L(`${WX_NEED_MSG[R.needWx] || '날씨가 맞지 않아서'} 실패했다!`, `It failed because ${WX_NEED_MSG[R.needWx] || 'the weather is wrong'}!`), at); return; }
    // 같은 편 전체 기술(생명의물방울 등)은 주변의 같은 편에게도
    const who = R.team ? [Dn.D.player, ...Dn.D.mons].filter(t => t && t.hp > 0 && !t.npc && (t === user || (!Dn.hostileTo(user, t)
      && Dn.cheb(t, user) <= TEAM_RANGE && Dn.losBody(user, t)))) : [user];
    for (const t of who) {
      if (!MoveFx.aura(Dn.D.fx, mid, t, at, Dn.spd(), t.player || Dn.seen(t))) Dn.D.fx.push({ kind: 'ring', x: t.x, y: t.y, at, dur: 300 * Dn.spd(), color: '#fff6a0' });
      if (move.h > 0) {
        // 날씨에 따라 회복량이 바뀌는 기술 (js/moverules.js)
        const w = abilityOf(user).megaSol ? 'sun' : weatherNow();   // 메가솔라: 늘 쾌청처럼
        const mul = R.sunHeal ? (w === 'sun' ? WEATHER_HEAL_MUL : w ? WEATHER_HEAL_LOW : 1) : R.sandHeal && w === 'sand' ? WEATHER_HEAL_MUL : 1;
        const h = user.boss ? Math.min(move.h, BOSS_HEAL_MAX) : move.h;   // 보스는 회복량을 줄인다
        Dn.heal(t, Math.floor(t.maxhp * h * mul / 100), at);
      }
      const scMul = R.sunSc && (abilityOf(user).megaSol || weatherNow() === 'sun') ? 2 : 1;   // 성장: 쾌청이면 2랭크씩
      if (move.sc) for (const [st, ch] of move.sc) {
        if (ch > 0) Dn.statChange(t, st, ch * scMul, at, t);
        else if (move.ss && t === user) Dn.statChange(t, st, ch, at, t);   // 껍질깨기: 자신의 방어·특방도 떨어진다 (v0.98)
      }
      if (R.cure) Dn.cureOf(t, at);
      if (R.screen) Dn.raiseScreen(t, R.screen, at);
    }
  }
  const WX_NEED_MSG = L({ snow: '설경이 아니라서' }, { snow: "it isn't snowing" });

  Object.assign(Dn, { shielded, maskOf, fxBegin, fxMiss, hitOrClear, delayedHit, resolveHit, applySelf, learnSketch });
})(EX.dungeon);
