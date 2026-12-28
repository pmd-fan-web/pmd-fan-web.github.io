// 배틀 기믹의 식
'use strict';

EX.rules.gimmick = {
  // 게이지에 더할 양. ratio: 오간 데미지 ÷ 맞은 쪽의 최대 HP
  gain(kind, ratio, boss) {
    const G = EX.data.balance.gimmick.gauge;
    return G[kind] * Math.max(0, Math.min(1, ratio)) * (kind === 'deal' && boss ? G.boss : 1);
  },
  add: (now, n) => Math.min(EX.data.balance.gimmick.gauge.max, (now || 0) + n),

  // 테라스탈한 쪽의 자속 배율. 자속이 아니면 0. own: 원래 타입들
  teraStab(type, tera, own, adapt) {
    const T = EX.data.balance.gimmick.tera, base = EX.data.balance.damage.stab, was = own.includes(type);
    if (type !== tera) return was ? base : 0;
    return was ? (adapt ? T.sameAdapt : T.same) : (adapt ? T.same : base);
  },
  // 다이맥스 기술의 위력: 본가 위력 p (여러 번 때리면 평균 타수를 곱한 값) → 본가의 표 → 원작 자릿수
  maxPower(p, weak) {
    const T = EX.data.balance.gimmick.dmax.power, row = T.find(r => (p > 1 ? p : T.at(-2)[0]) <= r[0]) || T.at(-1);
    return EX.rules.moves.scalePower(row[weak ? 2 : 1]);
  },
  // Z기술의 위력. p·hits: 바탕 기술의 본가 위력과 타수 → 원작 자릿수
  zPower(id, p, hits) {
    const Z = EX.data.balance.gimmick.z, total = p * (hits && hits[0] !== hits[1] ? Z.multi : 1);
    return EX.rules.moves.scalePower(EX.data.zPower[id] || Z.power.find(r => total <= r[0])[1]);
  },
  // 테라 타입 정하기: 대개 자기 타입 중 하나, 드물게 다른 타입
  rollTera(types, rng) {
    const all = DATA.types.map((_, i) => i + 1).filter(t => !types.includes(t)), from = rng() < EX.data.balance.gimmick.tera.other ? all : types;
    return from[EX.rules.randInt(rng, from.length)];
  },
};
