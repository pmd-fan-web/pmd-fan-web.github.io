// 얼루기 카페: 구미를 스무디로 만들어 먹인다. 그냥 먹일 때보다 IQ 가 더 오르고, 가끔 대성공으로 더 많이 오른다. 능력치와 우정은 그냥 먹일 때와 같다
// 난수는 세이브의 씨앗(s.talentSeed)과 포켓몬·구미마다 센 잔 수(s.cafeUses)로 정해진다: 다시 불러와 먹여도 같은 결과가 나온다. 첫 인자 s 는 세이브
'use strict';

EX.systems.cafe = {
  B: () => EX.data.balance.iq.cafe,
  gain: (mon, id, great = false) => EX.systems.iq.gain(mon, id, EX.systems.cafe.B()[great ? 'greatMul' : 'mul']),
  own: (s, id) => EX.systems.stock.count(s, id),
  can: (s, mon, id) => EX.systems.cafe.own(s, id) > 0 && EX.systems.iq.useful(mon, mon.boost, id),
  offers: (s, mon) => EX.systems.iq.offers(mon, id => EX.systems.cafe.own(s, id), EX.systems.cafe.B().mul),
  // 많아야 n 잔. 더 오를 것이 없으면 멈춘다. { n 먹은 잔, gain 오른 IQ, great 대성공, ups { 능력치: 오른 양 }, learned 익힌 스킬, stage 새 우정 단계 }, 못 먹으면 null
  drink(s, who, id, n = 1) {
    const Q = EX.systems.iq, mon = EX.systems.roster.find(s, who), out = { n: 0, gain: 0, great: 0, ups: {}, learned: [], stage: 0 };
    while (mon && out.n < n && this.can(s, mon, id)) {
      const uses = s.cafeUses || (s.cafeUses = {}), key = `${mon.id}|${id}`, rng = EX.rules.talent.stream(EX.rules.talent.hash([s.talentSeed, 'cafe', key, uses[key] || 0].join())).rng;
      EX.systems.stock.spend(s, id, 1); uses[key] = (uses[key] || 0) + 1;
      const great = rng() < this.B().great, got = Q.eat(mon, mon.boost, id, Q.bonds(s, mon.id), rng, mon, this.B()[great ? 'greatMul' : 'mul']);
      mon.boost = got.boost; out.n++; out.gain += got.gain; out.great += great; out.stage = got.stage || out.stage;
      out.learned.push(...got.learned); for (const [k, v] of got.ups) out.ups[k] = (out.ups[k] || 0) + v;
    }
    return out.n ? out : null;
  },
};
