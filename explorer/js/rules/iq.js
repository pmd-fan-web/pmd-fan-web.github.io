// 구미 하나의 효과 (원작 ApplyGummiBoostsDungeonMode). gummy 는 표 한 줄, types 는 먹는 포켓몬의 타입
'use strict';

EX.rules.iq = {
  // 오르는 IQ: 타입이 둘이면 더 많이 오르는 쪽
  gain(gummy, types) {
    if (!gummy.t) return EX.data.balance.iq.wonder.iq;
    return Math.max(...types.map(t => +EX.data.iqTables.gain[t - 1][gummy.t - 1]));
  },
  belly(gummy, types) { return gummy.t ? EX.data.iqTables.belly[this.gain(gummy, types)] : EX.data.balance.iq.wonder.belly; },
  // 이번에 오르는 능력치 목록. open: 아직 올릴 수 있는 능력치, full: IQ 가 이미 최대인가 (넷이 함께 오르지 않는다)
  statUps(gummy, types, open, full, rng) {
    const B = EX.data.balance.iq;
    if (!open.length || this.gain(gummy, types) < B.statFrom || EX.rules.randInt(rng, 100) >= B.statChance) return [];
    if (!full && rng() < B.statAll) return open;
    return [open[EX.rules.randInt(rng, open.length)]];
  },
  statAmount: gummy => (gummy.t ? EX.data.balance.iq.statUp : EX.data.balance.iq.statUpWonder),
  // 우정 수치 → 단계 1~5
  bondStage: bond => EX.data.balance.bond.stages.filter(v => (bond || 0) >= v).length,
};
