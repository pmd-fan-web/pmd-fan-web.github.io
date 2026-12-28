// 영입 확률 (천분율)
'use strict';

EX.rules.recruit = {
  // 원작 표: 그 레벨 이하에서 가장 가까운 줄
  levelBoost(lv) { return EX.data.balance.recruit.level.reduce((v, [from, add]) => (lv >= from ? add : v), 0); },
  // base 종별 영입률, owned 이미 같은 종이 있나, level 리더 레벨, item 지닌 도구
  chance({ base, owned, level, item = 0 }) {
    const B = EX.data.balance.recruit, own = owned && base > 0 ? Math.floor(base / B.owned) : base;
    return this.clamp(own + item + this.levelBoost(level));
  },
  // rank 탐험대 등급, miss 이기고도 영입하지 못한 횟수
  legendChance({ level, rank = 0, item = 0, miss = 0, owned = false }) {
    const G = EX.data.balance.recruit.legend;
    return this.clamp(((EX.rules.curve(G.level.map(p => p[0]), G.level.map(p => p[1]), level) + rank * G.rank) * G.mul + item + miss * G.miss) / (owned ? EX.data.balance.recruit.owned : 1));
  },
  clamp: v => Math.max(0, Math.min(1000, v)),
};
