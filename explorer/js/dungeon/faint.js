// 던전: 쓰러짐, 경험치
'use strict';

(Dn => {
  function faint(c, src, at) {
    const vital = EX.systems.partner.vital(Game.save, Dn.run, c);   // 엔딩 전의 파트너: 리더처럼 부활씨를 쓰고, 쓰러지면 탐험이 끝난다
    const held = Dn.spendReviver(c);   // 도구 쓰기: 지닌 부활씨가 먼저 (원작)
    if (held || c.player || vital) {
      const bi = held ? -1 : Dn.run.bag.findIndex(b => b.id === 'reviver');
      if (held || bi >= 0) {
        if (!held) Dn.takeFromBag(bi);
        Dn.GM.stop(c, Dn.gimGame, at);   // 쓰러지면 배틀 기믹이 풀린다
        c.hp = c.maxhp; c.status = null; EX.systems.change.reset(c); Dn.refillPP(c); Dn.effectClear(c);   // 반격·받아던지기·분노·참기도 풀린다
        Dn.log(!c.player ? L(`${jo(Dn.nm(c), '은')} 쓰러졌지만 부활씨의 힘으로 되살아났다! (PP도 모두 회복)`, `${Dn.nm(c)} fainted, but revived thanks to the Reviver Seed! (PP fully restored too)`)
          : L(`쓰러졌지만 부활씨의 힘으로 되살아났다! (PP도 모두 회복)`, `Fainted, but revived thanks to the Reviver Seed! (PP fully restored too)`), at);
        Dn.popup(c, 'REVIVE', '#ffe066', at + 150);
        return;
      }
      Dn.log(L(`${jo(Dn.nm(c), '은')} 쓰러지고 말았다...`, `${Dn.nm(c)} fainted...`), at);
      Sound.play('down', at);
      Dn.D.dead = true;
      if (vital) { Object.assign(c, { dead: true, deadAt: at, fainted: true }); Dn.D.mons = Dn.D.mons.filter(m => m !== c); Dn.D.corpses.push(c); }
      Dn.D.prompts = [() => Dn.tell('fainted', c)];   // 같은 턴에 쌓인 계단·영입 창보다 먼저 (계단을 밟으며 쓰러져도 탐험이 끝나게)
      return;
    }
    if (Dn.D.wxLock === c) Dn.endExtremeWeather(at);
    if (c.ally) {   // 동료: 이번 탐험에서 빠진다 (마을로 돌아감)
      Dn.GM.stop(c, Dn.gimGame, at, true); c.hp = 0;   // 해제하며 능력치를 다시 셀 때 HP 가 1 로 올라가지 않게
      c.dead = true; c.deadAt = at; c.fainted = true;
      Dn.D.mons = Dn.D.mons.filter(m => m !== c); Dn.D.corpses.push(c);
      Sound.play('faint', at);
      const mon = Dn.monOf(c);
      if (mon && mon.trial) loseRecruit(c, mon, at);
      else Dn.log(L(`${jo(Dn.nm(c), '은')} 쓰러져서 탐험대에서 빠졌다...`, `${Dn.nm(c)} fainted and left the team...`), at);
      Dn.tell('party');
      return;
    }
    c.dead = true; c.deadAt = at;
    if (Dn.seen(c) || src === Dn.P()) Sound.play('faint', at);
    const byParty = !!(src && (src.player || src.ally));
    if (byParty) { Progress.add('kills'); Progress.beaten(c.sp); Dn.run.kills = (Dn.run.kills || 0) + 1; Dn.checkLater(); }
    Dn.D.mons = Dn.D.mons.filter(m => m !== c);
    Dn.D.corpses.push(c);
    if (c.item) { Dn.landItem(c.x, c.y, c.item, 1, at, false); c.item = null; }   // 쓰러진 적이 들고 있던 물건: 자동 탐색이 주우러 간다
    if (Dn.seen(c) || src === Dn.P()) Dn.log(L(`${jo(Dn.nm(c), '을')} 쓰러뜨렸다!`, `Defeated ${Dn.nm(c)}!`), at);
    if (src) src.koLast = true;   // 재능 연쇄
    if (src && src.hp > 0) {
      const sa = abilityOf(src);
      if (sa.onKO) Dn.statChange(src, sa.onKO === 'best' ? (src.atk >= src.spa ? 2 : 4) : sa.onKO === 'spa' ? 4 : 2, 1, at, src);
    }
    if (src && abilityOf(c).aftermath && src.hp > 0 && (abilityOf(c).aftermath !== 'contact' || c.lastHitContact)) { Dn.abLog(c, L(`${jo(Dn.nm(src), '은')} 폭발에 휘말렸다!`, `${Dn.nm(src)} was caught in the blast!`), at); Dn.damage(src, Dn.pctDmg(src, 1 / 4), c, at); }   // 유폭은 접촉 기술로 쓰러졌을 때만, 내용물분출은 어떤 공격이든 (v0.100)
    if (byParty) {
      const X = EX.data.balance.exp, base = EX.systems.growth.reward(c) * (c.outlaw || c.boss ? X.boss : 1) * (c.shiny ? 2 : 1) * (Dn.run.mode === 'rogue' && !Dn.D.dg.endless ? X.rogue : 1);
      const expOf = m => Math.max(1, Math.floor(base * EX.rules.exp.gap(m.lv, c.lv) * (heldOf(m).expMul || 1) * (1 + Dn.sm(m, 'exp')) + 1e-6));
      gainExp(expOf(Dn.P()), at);
      for (const a of Dn.allies()) allyExp(a, expOf(a), at);   // 동료도 같은 방식으로 경험치를 받는다
      const free = Dn.floorAt(c.x, c.y) && !Dn.itemAt(c.x, c.y) && !(Dn.D.stairs.x === c.x && Dn.D.stairs.y === c.y);   // 웅덩이 위에서 쓰러지면 떨어뜨리지 않는다
      const box = EX.systems.chests.drop(Dn.D.dg, Dn.D.act, Dn.run.hard ? Dn.run.hardLv : 0, Math.random, 1 + Dn.sm(Dn.P(), 'chest') + Dn.sm(src, 'collect')); if (box) Dn.landItem(c.x, c.y, box, 1, at, false);   // chest 리더의 재능, collect 쓰러뜨린 쪽의 스킬(수집가)
      if (c.shiny && free) Dn.D.items.push({ x: c.x, y: c.y, id: rollMega('shiny', Dn.D.act, Dn.D.dg) || weighted(EX.systems.loot.reward(Dn.D.act, Dn.D.dg)), n: 1 });   // 이로치: 보스 보상과 같은 등급
      else if (Math.random() < ENEMY_DROP_CHANCE * (leadField(Dn.run.p).drop || 1) * (1 + Dn.sm(Dn.P(), 'find')) && free) { const id = Dn.floorDrop(); Dn.D.items.push(id ? { x: c.x, y: c.y, id, n: 1 } : { x: c.x, y: c.y, money: moneyPile(Dn.D.lvl) }); }
      if (c.shiny && Game.unlockShiny(c.sp)) Dn.log(Game.save.settings.autoShiny ? L(`✨ ${jo(spName(c.sp), '과')} 그 진화 계열의 이로치를 얻었다! 영입한 포켓몬은 다음 탐험부터 이로치 모습이 된다 (이로치 자동 적용)`, `✨ Unlocked the shiny form of ${spName(c.sp)} and its evolution line! Recruited ones look shiny from the next run (auto shiny)`) : L(`✨ 이제 캐릭터 탭에서 ${jo(spName(c.sp), '과')} 그 진화 계열의 이로치 모습을 고를 수 있다!`, `✨ You can now choose the shiny look for ${spName(c.sp)} and its evolution line in the Character tab!`), at + 300);
      const offer = EX.systems.recruit.offer(Game.save, Dn.run, Dn.P(), src, c, Math.random);   // 영입 (js/systems/recruit.js)
      if (offer && offer.gift) Dn.recruitGift(c, offer.gift, at);
      else if (offer) Dn.D.prompts.push(() => Dn.recruitPrompt(c));
    }
    if (c.boss) Dn.bossDefeated(c, at);
    if (c.outlaw) Dn.missionDone(c.mission, L(`수배범 ${jo(spName(c.sp), '을')} 붙잡았다!`, `Caught the outlaw ${spName(c.sp)}!`));
    if (c.outlaw || c.house || c.thief) setTimeout(floorMusic, Math.max(0, at - Dn.now()) + 400);   // 다 쓰러뜨리면 원래 곡으로
  }
  // 이번 탐험에서 합류한 동료가 쓰러졌다: 영입이 취소된다. 지닌 물건은 가방으로 (자리가 없어도)
  function loseRecruit(c, mon, at) {
    Dn.log(L(`${jo(Dn.nm(c), '은')} 쓰러져서 떠나갔다...`, `${Dn.nm(c)} fainted and went away...`), at);
    const had = Dn.stowHeld(c); if (had) Dn.log(L(`지니고 있던 ${jo(ITEMS[had].n, '은')} 가방에 넣었다.`, `Its ${ITEMS[had].n} went into the bag.`), at);
    EX.systems.holding.set(mon, null); Dn.run.party = Dn.run.party.filter(a => a !== c);
    Game.loseRecruit(mon.id);
  }
  // 층의 곡: 도둑질·수배범(발견)이 있으면 수배범 곡, 몬스터하우스가 남아 있으면 그 곡, 아니면 보스·던전 곡 (music/outlaw, music/monsterhouse 파일이 있을 때)
  function floorMusic() {
    if (!Dn.D) return;
    const base = () => { if (Dn.D) { if (Dn.D.boss && Dn.D.boss.hp > 0) Sound.boss(); else Sound.dungeon(Dn.D.dg); } };
    const alive = f => Dn.D.mons.some(m => m.hp > 0 && !m.dead && f(m));
    if (Dn.D.thief || alive(m => m.outlaw && m.metPlayer)) Sound.special('outlaw', base);
    else if (alive(m => m.house)) Sound.special('monsterhouse', base);
    else base();
  }
  // 레벨업 이펙트와 소리. 여럿이 함께 오르면 소리는 한 번. 턴을 붙잡지 않는다
  function levelUp(c, at) {
    if (!c.player && !Dn.seen(c)) return;
    const alone = !Dn.D.fx.some(f => f.kind === 'levelup' && Math.abs(f.at - at) < 300);
    if (EX.view.levelUp.add(Dn.D.fx, c, at, Dn.spd()) && alone) Sound.play('levelup', at);
  }
  // 동료의 경험치: 레벨이 오르면 새 기술은 빈 칸에만 (나머지는 마을의 기술 설정에서)
  function allyExp(a, amt, at) {
    if (a.lv >= Dn.lvCap()) return;
    a.exp += amt;
    while (a.lv < Dn.lvCap() && a.exp >= Dn.expNeed(a.sp, a.lv + 1)) {
      a.lv++; recalc(a);
      Dn.log(L(`${jo(Dn.nm(a), '은')} 레벨 ${jo(a.lv, '으로')} 올랐다!`, `${Dn.nm(a)} grew to level ${a.lv}!`), at);
      if (EX.systems.partner.is(Game.save, a.mon)) Dn.partnerSay('selfLevel', at + 600);
      levelUp(a, at + 200);
      for (const mid of learnedAtAll(a.sp, a.lv, a.selForm, Dn.D.learnFrom)) if (!a.moves.some(m => m.id === mid) && a.moves.length < 4) { a.moves.push(newMove(a, mid)); Dn.log(L(`${jo(Dn.nm(a), '은')} ${jo(DATA.moves[mid].n, '을')} 배웠다!`, `${Dn.nm(a)} learned ${DATA.moves[mid].n}!`), at); }
    }
  }
  function gainExp(amt, at) {
    const p = Dn.P();
    if (p.lv >= Dn.lvCap()) return;
    p.exp += amt;
    Dn.log(L(`경험치를 ${amt} 얻었다.`, `Gained ${amt} EXP.`), at);
    while (p.lv < Dn.lvCap() && p.exp >= Dn.expNeed(p.sp, p.lv + 1)) {
      p.lv++; recalc(p);
      Dn.log(L(`${jo(Dn.nm(p), '은')} 레벨 ${jo(p.lv, '으로')} 올랐다!`, `${Dn.nm(p)} grew to level ${p.lv}!`), at);
      levelUp(p, at + 200); Dn.partnerSay('heroLevel', at + 600);
      Progress.max('maxLv', p.lv); Dn.checkLater();
      Dn.setFace('Joyous', 2500);
      for (const mid of learnedAtAll(p.sp, p.lv, p.selForm, Dn.D.learnFrom)) {
        if (p.moves.some(m => m.id === mid)) continue;
        if (p.moves.length < 4) { p.moves.push(newMove(p, mid)); Dn.log(L(`${jo(DATA.moves[mid].n, '을')} 배웠다!`, `Learned ${DATA.moves[mid].n}!`), at); }
        else Dn.D.learnQueue.push(mid);
      }
    }
  }

  Object.assign(Dn, { faint, floorMusic, allyExp, gainExp });
})(EX.dungeon);
