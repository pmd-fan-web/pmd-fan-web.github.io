// 도장의 돈 훈련: 뒤처진 동료의 레벨을 돈으로 올린다. 정한 레벨까지만. 레벨을 실제로 올리는 일은 거점(town/care.js 의 raiseLevel)이 한다
'use strict';

EX.systems.training = {
  B: () => EX.data.balance.training,
  // 지금 레벨에서 n 레벨 올리는 값: 올릴 레벨마다 레벨 × price
  cost(mon, n = 1) { const { price } = this.B(); return price * (n * mon.lv + n * (n + 1) / 2); },
  left(mon) { return Math.max(0, this.B().max - mon.lv); },
  // 가진 돈으로 올릴 수 있는 만큼
  most(s, mon) { let n = 0; while (n < this.left(mon) && this.cost(mon, n + 1) <= s.money) n++; return n; },
  // 할 수 없는 까닭: max 더 올릴 수 없는 레벨, money 돈이 모자란다. 할 수 있으면 null
  why(s, mon, n = 1) { return n < 1 || n > this.left(mon) ? 'max' : this.cost(mon, n) > s.money ? 'money' : null; },
};
