// 거점: 지닌 물건, 이로치, 영입, 리더 바꾸기, 진화와 퇴화
'use strict';

(Tw => {
  // 가방/창고의 지닌 물건 중에서 고르기 (원래 지니던 것은 창고로)
  // 고른 물건을 지니게 한다: 가방·창고·다른 포켓몬에게서 가져오고, 원래 지니던 것은 창고로
  function holdFrom(ch, o) {
    const H = EX.systems.holding;
    let n = 1;
    if (o.from === 'bag') { const b = Tw.save.bag[o.i]; n = Math.min(b.n, H.most(o.id)); if (b.n > n) b.n -= n; else Tw.save.bag.splice(o.i, 1); }
    else if (o.from === 'mon') n = H.take(Tw.mon(o.who)).n;
    else { n = Math.min(Tw.save.storage[o.id], H.most(o.id)); Tw.save.storage[o.id] -= n; if (Tw.save.storage[o.id] <= 0) delete Tw.save.storage[o.id]; }
    const old = H.take(ch); if (old) Tw.storeKeep(old.id, old.n);
    H.set(ch, o.id, n); Tw.persist();
  }
  function noteShiny(sp) { Tw.save.shinySeen = Tw.save.shinySeen || {}; Tw.save.shinySeen[sp] = (Tw.save.shinySeen[sp] || 0) + 1; Tw.noteFirst('shiny', { sp }); }   // 엔딩: 처음 만난 이로치
  // 이로치 모습: 그 포켓몬의 이로치를 쓰러뜨리거나 영입하면 해금 (이미 이로치로 쓰던 캐릭터는 그대로 인정)
  // 진화 계열 전체가 함께 풀린다 (미진화체의 이로치를 만나도 진화체에서 쓸 수 있게)
  const shinyOk = sp => evoFamily(sp).some(x => (Tw.save.shinyOwned && Tw.save.shinyOwned[x]) || Tw.Roster.of(Tw.save, x).some(c => c.shiny));
  function unlockShiny(sp) {
    if (!DATA.species[sp]?.sh || shinyOk(sp)) return false;
    Tw.save.shinyOwned = Tw.save.shinyOwned || {}; Tw.save.shinyOwned[sp] = true;
    autoShiny(sp);
    Tw.persist(); return true;
  }
  // 이로치 자동 적용 (설정, v1.03): 이로치를 얻으면 그 진화 계열의 영입한 포켓몬을 이로치 모습으로 바꾼다
  function autoShiny(sp) {
    if (!Tw.save.settings.autoShiny) return;
    for (const x of evoFamily(sp)) if (DATA.species[x]?.sh) for (const ch of Tw.Roster.of(Tw.save, x)) ch.shiny = true;
  }
  // 영입 (js/systems/recruit.js). 이로치면 진화 전 모습의 이로치도 해금. 돌려주는 값: { mon, mate 함께 가는 탐험대원 }
  // run: 그 자리에서 합류해 함께 갈 탐험 (없으면 마을로 보낸다)
  function recruit(c, run = null) {
    const got = EX.systems.recruit.join(Tw.save, c, !!run); if (!got) return {};
    if (c.shiny) unlockShiny(c.sp);
    else if (Tw.save.settings.autoShiny && shinyOk(c.sp) && DATA.species[c.sp].sh) got.mon.shiny = true;   // 이로치를 이미 얻은 계열이면 새로 영입해도 이로치로
    if (run) {
      got.mate = Tw.makePartner(got.mon.id);
      if (Tw.save.run) Tw.save.run.party = [...(Tw.save.run.party || []), Tw.partySnap(got.mate)];   // 층 도중에 새로고침해도 함께 있다
    } else noteRecruit(got.mon);
    Tw.persist();
    return got;
  }
  // 확정된 영입의 기록: 엔딩의 처음 함께한 전설, 영입한 수, 업적
  function noteRecruit(mon) {
    if (DATA.species[mon.sp].lg) Tw.noteFirst(Tw.isUltra(mon.sp) ? 'ultra' : 'legend', { sp: mon.sp });
    Tw.save.recruited = (Tw.save.recruited || 0) + 1;
    Progress.check();
  }
  // 함께 가던 새 동료가 쓰러졌다: 영입 취소
  function loseRecruit(id) {
    EX.systems.recruit.cancel(Tw.save, id);
    if (Tw.save.run) Tw.save.run.party = (Tw.save.run.party || []).filter(x => x.mon !== id);
    Tw.persist();
  }
  // 탐험이 끝났다: 함께 온 새 동료를 확정하거나 되돌리고, 결과 문구를 돌려준다
  function settleRecruits(ok) {
    const list = EX.systems.recruit.settle(Tw.save, ok); if (ok) list.forEach(noteRecruit);
    return list.map(m => { const n = esc(m.nick || spName(m.sp)); return ok ? L(`🤝 ${jo(n, '이')} 동료가 되었다!`, `🤝 ${n} joined you!`) : L(`${jo(n, '은')} 떠나갔다...`, `${n} left...`); });
  }

  // 리더·파트너를 바꾼다. 바뀌었으면 true
  function setLeader(id) { if (!Tw.Partner.lead(Tw.save, id, Tw.PARTY_MAX)) return false; Tw.persist(); return true; }
  function setPartner(id) { if (!Tw.Partner.pair(Tw.save, id, Tw.PARTY_MAX)) return false; Tw.persist(); return true; }

  // ── 퇴화(초기화): 진화 계열의 가장 처음 모습, Lv5로 되돌린다 ──
  // 기술은 Lv5에 배우는 기술로. 숙련도·특성(같은 칸)·이로치·지닌 물건·기술머신·영양제·구미 기록은 남는다 (영양제·구미는 동료 화면에서 켜고 끌 수 있다)
  const devolveRoot = sp => EX.systems.evolve.root(sp);
  function devolveBlock(ch) {
    if (devolveRoot(ch.sp) === ch.sp && ch.lv <= RESET_LEVEL) return L('이미 처음 모습, 처음 레벨입니다.', 'Already in its first form at its first level.');
    if (Tw.save.sos && Tw.save.sos.mon === ch.id) return L('구조를 기다리는 중에는 퇴화할 수 없어요.', "Can't devolve while waiting for rescue.");
    return '';
  }
  function devolveNow(id) { EX.systems.evolve.devolve(Tw.save, id, RESET_LEVEL); Tw.persist(); }

  // 진화시킨다: 재료를 쓰고, 이로치·도감·기록을 적는다. 돌려주는 값: 새로 넣은 기술과 칸이 없어 못 넣은 기술
  function evolveNow(id, to, e) {
    const sp = Tw.mon(id).sp;
    if (e.itemId) {
      const bi = Tw.save.bag.findIndex(b => b.id === e.itemId);
      if (bi >= 0) Tw.save.bag.splice(bi, 1); else { Tw.save.storage[e.itemId]--; if (Tw.save.storage[e.itemId] <= 0) delete Tw.save.storage[e.itemId]; }
    }
    if (shinyOk(sp)) { Tw.save.shinyOwned = Tw.save.shinyOwned || {}; Tw.save.shinyOwned[to] = true; }
    const { added, wait } = EX.systems.evolve.evolve(Tw.save, id, to);
    Progress.seen(to); Progress.seen(sp);   // 도감: 진화한 모습을 만난 것으로 (v0.102 보강: 퇴화하면 진화형이 도감에서 빠졌다)
    Progress.add('evolves'); Progress.check();
    Tw.noteFirst('evolve', { from: sp, to });
    Sound.play('levelup');
    Tw.persist();
    return { added, wait };
  }

  Object.assign(Tw, { noteShiny, shinyOk, unlockShiny, autoShiny, recruit, loseRecruit, settleRecruits, holdFrom, setLeader, setPartner, devolveRoot, devolveBlock, devolveNow, evolveNow });
})(EX.town);
