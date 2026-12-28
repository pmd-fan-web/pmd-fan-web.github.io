// 레벨로 정해지는 기술 네 개 (게임은 아직 부르지 않는다. 원작 규칙의 참고와 테스트용)
'use strict';

EX.rules.moveset = {
  SLOTS: 4,
  // 배우는 순서대로 채우고, 자리가 없으면 아무 자리나 바꾼다 (원작 InitEnemyStatsAndMoves). 그래서 가장 최근 기술은 늘 있다
  wild(sp, level, rng) {
    const out = [];
    for (const [lv, id] of DATA.species[sp].l) {
      if (lv > level || out.includes(id)) continue;
      if (out.length < this.SLOTS) out.push(id); else out[EX.rules.randInt(rng, this.SLOTS)] = id;
    }
    return out;
  },
};
