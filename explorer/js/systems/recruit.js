// 영입: 리더가 가까이에서 쓰러뜨린 적이 확률로 동료가 되고 싶어 한다. 종마다 한 마리이고, 이미 데리고 있는 종은 그 타입의 구미를 주고 떠난다
// 전설·환상은 확률의 식이 다르고 한 계열(진화 전·후)에 한 마리다. 첫 인자 s 는 세이브
// 그 자리에서 함께 가는 새 동료는 mon.trial 이 붙는다: 탐험이 끝나야 확정되고, 쓰러지거나 탐험이 실패하면 영입하기 전으로 되돌린다
'use strict';

EX.systems.recruit = {
  always: false,   // 개발용: 늘 영입 제안 (Game.dev.recruitAlways)
  legend: sp => !!DATA.species[sp].lg,
  rate(sp) { return EX.systems.roster.lookup(this.index || (this.index = EX.rules.invert(EX.data.recruitRates)), sp); },   // 표에 없으면 undefined
  base(sp) { return +(this.rate(sp) ?? 0); },
  // 천분율. lead: 리더의 개체나 던전의 리더
  chance(s, lead, sp) {
    const at = { level: lead.lv, rank: rankOf((s.rank || {}).pts || 0), item: (heldOf(lead).recruit || 0) + EX.systems.skills.mod(lead, 'recruit') };
    const owned = this.has(s, sp);
    if (this.legend(sp)) return EX.rules.recruit.legendChance({ ...at, miss: this.missed(s, sp), owned });
    return EX.rules.recruit.chance({ ...at, base: this.base(sp), owned });
  },
  // 전설의 계열 (맨 처음 모습의 번호). 이기고도 영입하지 못한 횟수를 계열마다 센다: s.legendMiss { 계열: 횟수 }. 영입이 확정되면 지운다
  lineOf: sp => EX.systems.evolve.root(sp),
  missed(s, sp) { return (s.legendMiss || {})[this.lineOf(sp)] || 0; },
  miss(s, sp) { const k = this.lineOf(sp); s.legendMiss = { ...s.legendMiss, [k]: this.missed(s, sp) + 1 }; EX.systems.floorGot.missed(s, k); },
  forget(s, sp) { if (s.legendMiss) delete s.legendMiss[this.lineOf(sp)]; },
  // 이 종을 데리고 있는가 (구조를 기다리는 새 동료도)
  has(s, sp) { return EX.systems.roster.owns(s, sp) || this.waiting(s).some(m => m.sp === +sp); },
  // 이 종이나 그 진화 계열(진화 전·후)을 데리고 있는가. 전설은 계열에 한 마리 (코스모그 → 솔가레오)
  ownsLine(s, sp) { const line = evoLine(this.lineOf(sp)); return [...line].some(x => EX.systems.roster.owns(s, x)) || this.waiting(s).some(m => line.has(m.sp)); },
  // 이 종을 받을 수 없는 까닭: never 영입할 수 없는 모습, owned 이미 있는 종 (전설은 그 계열) (받을 수 있으면 null)
  block(s, sp) {
    if (NO_RECRUIT.includes(+sp) || (!this.legend(sp) && this.rate(sp) === undefined)) return 'never';
    return (this.legend(sp) ? this.ownsLine(s, sp) : this.has(s, sp)) ? 'owned' : null;
  },
  // 쓰러뜨린 적 c 가 제안하는가. lead 는 리더, src 는 쓰러뜨린 쪽. 돌려주는 값: null 제안 없음, { gift } 이미 있는 종이면 주고 떠날 구미의 id, 아니면 null
  offer(s, run, lead, src, c, rng) {
    if (run.mode !== 'normal' || c.outlaw || src !== lead) return null;
    if (EX.rules.body.gap(lead, c) > EX.data.balance.recruit.reach) return null;
    const why = this.block(s, c.sp), gift = why === 'owned' && this.has(s, c.sp);   // 전설의 다른 진화 단계는 구미도 주지 않는다
    if (why && !gift) return null;
    if (!this.always && rng() * 1000 >= this.chance(s, lead, c.sp)) { if (!gift && this.legend(c.sp)) this.miss(s, c.sp); return null; }
    if (!gift) c.talents = EX.systems.talents.roll(c.lv, rng);   // 영입 창에서 재능을 보고 고른다
    return { gift: gift ? this.gift(c.sp, rng) : null };
  },
  // 이미 있는 종이 주는 구미: 그 종의 타입 하나. 둘이면 고르게
  gift(sp, rng) { const types = DATA.species[sp].t, t = types[EX.rules.randInt(rng, types.length)]; return EX.data.gummies.find(g => g.t === t).id; },
  // 합류하는 레벨: 쓰러뜨렸을 때의 레벨 (원작). 리더의 저장된 레벨을 넘지 않는다
  joinLevel(s, c) {
    const lead = EX.systems.roster.leader(s);
    return Math.max(EX.data.balance.recruit.minLevel, Math.min(c.lv, lead ? lead.lv : MAX_LEVEL, MAX_LEVEL));
  },
  // 동료로 더한다. 숨겨진 특성인 적이면 그 특성 그대로. along: 그 자리에서 합류해 함께 간다. 받을 수 없으면 null
  join(s, c, along = false) {
    if (this.block(s, c.sp)) return null;
    const R = EX.systems.roster, ab = c.baseAbility ?? c.ability;
    const ability = DATA.species[c.sp].ab.some(a => a[0] === ab) ? ab : defaultAbility(c.sp);
    const mon = R.add(s, R.make(c.sp, this.joinLevel(s, c), { ability, shiny: !!c.shiny, talents: c.talents || [] }));
    if (along) mon.trial = { shiny: !!(s.shinyOwned || {})[c.sp] };   // 되돌릴 때 쓴다: 이로치 기록이 이미 있었나
    else this.forget(s, c.sp);
    return { mon };
  },

  // ── 함께 가는 새 동료 ──
  trials: s => EX.systems.roster.all(s).filter(m => m.trial),
  // 영입 취소. 지닌 물건은 창고로
  cancel(s, id) {
    const R = EX.systems.roster, mon = R.find(s, id), { shiny } = mon.trial;
    R.remove(s, id);
    if (!shiny && s.shinyOwned) delete s.shinyOwned[mon.sp];
  },
  // 탐험이 끝났다: 성공이면 확정하고 아니면 되돌린다. 해당하는 동료들을 돌려준다
  settle(s, ok) {
    const list = this.trials(s);
    for (const m of list) if (ok) { delete m.trial; this.forget(s, m.sp); } else this.cancel(s, m.id);
    return list;
  },
  // 구조를 기다리는 동안: 목록에서 빼서 요청과 함께 두었다가(s.sos.snap.joined), 구조되면 되돌리고 포기하면 버린다
  // 기다리는 동안에도 그 종은 데리고 있는 것으로 친다
  waiting: s => ((s.sos && s.sos.snap && s.sos.snap.joined) || []).map(k => k.mon),
  stash(s) {
    return this.trials(s).map(m => {
      const kept = { mon: { ...m, trial: { ...m.trial } }, mastery: (s.mastery || {})[m.id], sketched: (s.sketched || {})[m.id] };
      EX.systems.holding.set(m, null); this.cancel(s, m.id);
      return kept;
    });
  },
  unstash(s, list) {
    return (list || []).map(({ mon, ...books }) => {
      s.roster[mon.id] = mon;
      for (const [k, v] of Object.entries(books)) if (v) (s[k] = s[k] || {})[mon.id] = v;
      return mon;
    });
  },
  // 맡겨 둔 동료를 버린다: 지닌 물건은 창고로. 떠난 동료들을 돌려준다
  dropStash(s, list) {
    return (list || []).map(({ mon }) => { if (mon.held) s.storage[mon.held] = (s.storage[mon.held] || 0) + EX.systems.holding.count(mon); return mon; });
  },
  // 하던 탐험이 없는데 남아 있으면 확정한다
  fix(s) { if (!s.run) this.settle(s, true); },
};
