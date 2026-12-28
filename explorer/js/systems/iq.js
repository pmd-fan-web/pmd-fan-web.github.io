// 구미 먹이기와 IQ, 우정 수치. mon 은 동료의 개체 (js/systems/roster.js)
// 우정은 오르기만 한다: 수치를 바꾸는 곳은 befriend 하나다
'use strict';

EX.systems.iq = {
  of: mon => Math.max(EX.data.balance.iq.start, (mon && mon.iq) || 0),
  gummy: id => EX.data.gummies.find(g => g.id === id) || null,
  // IQ 그룹. 배틀 모습처럼 표에 없는 번호는 원래 모습으로 찾는다
  group(sp) { return EX.systems.roster.lookup(this.index || (this.index = EX.rules.invert(EX.data.iqTables.groups)), sp) || null; },
  // 이 구미로 오를 IQ (이미 최대에 가까우면 남은 만큼). mul: 카페의 배율
  gain(mon, id, mul = 1) { return Math.min(EX.data.balance.iq.max - this.of(mon), Math.ceil(EX.rules.iq.gain(this.gummy(id), DATA.species[mon.sp].t) * mul)); },
  belly: (sp, id) => EX.rules.iq.belly(EX.systems.iq.gummy(id), DATA.species[sp].t),
  // 구미로 올릴 수 있는 만큼: 원래 값과 영양제에 더해 maxStat 까지. who: { sp, lv }, boost: 먹은 기록
  cap(who, boost, k) {
    const b = Object.fromEntries(Object.entries(boost || {}).filter(([x]) => x !== 'off' && x !== 'g_' + k));
    return Math.max(0, Math.floor((EX.data.balance.maxStat - applyBoost(EX.systems.growth.stats(who.sp, who.lv), b)[k]) / gummyAmt(k)));
  },
  room(who, boost, k) { return Math.max(0, this.cap(who, boost, k) - ((boost || {})['g_' + k] || 0)); },
  // 구미로 아직 올릴 수 있는 능력치
  open(who, boost) { return EX.data.balance.iq.stats.filter(k => this.room(who, boost, k) > 0); },
  // 영양제로 아직 올릴 수 있는가
  vitOpen(who, boost, k) { return ((boost || {})[k] || 0) < VITAMIN_MAX && (!EX.data.balance.iq.stats.includes(k) || this.room(who, boost, k) > 0); },
  // 자뭉열매: 최대 HP 가 영구히 오른다. 상한이면 0. 오른 양을 돌려준다
  berryUp(mon, n) {
    const now = applyBoost(EX.systems.growth.stats(mon.sp, mon.lv), { ...mon.boost, off: false }).maxhp, up = Math.max(0, Math.min(n, EX.data.balance.maxHp - now));
    if (up) mon.boost = { ...(mon.boost || {}), berry: ((mon.boost || {}).berry || 0) + up };
    return up;
  },
  // 먹어서 오를 것이 남았나. who: 능력치를 셀 때의 종과 레벨 (던전에서는 탐험대원)
  useful(mon, boost, id, who = mon) { return this.gain(mon, id) > 0 || (this.open(who, boost).length > 0 && EX.rules.iq.gain(this.gummy(id), DATA.species[mon.sp].t) >= EX.data.balance.iq.statFrom); },

  // 가진 구미의 id 를 IQ 가 많이 오르는 순서로. own(id): 가진 수
  offers(mon, own, mul = 1) { return EX.data.gummies.map(g => g.id).filter(id => own(id)).sort((a, b) => this.gain(mon, b, mul) - this.gain(mon, a, mul)); },

  // 능력치: 새 기록과 오른 것 { boost, ups: [[능력치, 오른 양]] }
  raise(who, boost, id, full, rng) {
    const g = this.gummy(id), n = EX.rules.iq.statAmount(g), next = { ...(boost || {}) }, ups = [];
    for (const k of EX.rules.iq.statUps(g, DATA.species[who.sp].t, this.open(who, boost), full, rng)) {
      const now = next['g_' + k] || 0, to = now + Math.min(n, this.room(who, boost, k));
      next['g_' + k] = to; ups.push([k, to - now]);
    }
    return { boost: next, ups };
  },
  // 개체에게 먹인다: IQ 와 우정. { gain 오른 IQ, learned 새로 익힌 스킬 }
  // bond: 우정도 오르는가 (bonds)
  feed(mon, id, bond = true, mul = 1) {
    const S = EX.systems.skills, before = new Set(S.learned(mon).map(r => r.id)), gain = this.gain(mon, id, mul);
    mon.iq = this.of(mon) + gain;
    if (bond) this.befriend(mon, EX.data.balance.bond.gummy);
    return { gain, learned: S.learned(mon).filter(r => !before.has(r.id)) };
  },

  // 먹는 일 전부: 능력치, IQ, 우정. boost 는 돌려준 것을 부르는 쪽이 남긴다. stage: 새로 된 우정 단계 (없으면 0)
  eat(mon, boost, id, bond, rng, who = mon, mul = 1) {
    const full = this.of(mon) >= EX.data.balance.iq.max, before = this.stage(mon), out = { ...this.raise(who, boost, id, full, rng), ...this.feed(mon, id, bond, mul) }, stage = this.stage(mon);
    return { ...out, stage: stage > before ? stage : 0 };
  },

  // ── 우정 ── 주인공과의 사이다: 주인공에게만 없고, 리더로 나선 동료도 오른다. id 는 개체 id
  bonds: (s, id) => !!id && s.hero !== id,
  stage: mon => EX.rules.iq.bondStage(mon && mon.bond),
  next(mon) { return EX.data.balance.bond.stages[this.stage(mon)] ?? null; },
  // 올린다. 새 단계가 되면 그 단계, 아니면 0
  befriend(mon, n) {
    const before = this.stage(mon);
    mon.bond = Math.min(EX.data.balance.bond.max, (mon.bond || 0) + Math.max(0, n) * (1 + EX.systems.skills.monMod(mon, 'bond')));
    return this.stage(mon) > before ? this.stage(mon) : 0;
  },
};
