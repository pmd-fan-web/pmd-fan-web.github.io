// 기술이 닿는 범위(기존 게임 기준)와 AI 가 기술을 고르는 값(원작 기준) (게임은 아직 부르지 않는다. 원작 규칙의 참고와 테스트용)
'use strict';

EX.rules.ranges = {
  _special: null,
  // { kind 범위, ai: { when, weight, chance } }
  get(id) {
    const own = this._special || (this._special = Object.fromEntries(Object.entries(EX.data.moveRanges).flatMap(([k, ids]) => ids.map(i => [i, k]))));
    const d = DATA.moves[id], [when, weight, chance] = EX.data.moveAi[id] || [0, EX.data.balance.convert.aiWeight[d.c === 1 ? 'status' : 'attack'], 100];
    return { kind: EX.data.rangeKinds[own[id] || d.r], ai: { when: EX.data.moveAiWhen[when], weight, chance } };
  },
  basic() { return { kind: EX.data.rangeKinds.f }; },
};
