// 마을에서 가진 물건: 창고와 가방을 함께 세고 쓴다. 가방의 겹친 묶음은 개수(b.n)로 센다. 첫 인자 s 는 세이브
'use strict';

EX.systems.stock = {
  count: (s, id) => (s.storage[id] || 0) + s.bag.filter(b => b.id === id).reduce((n, b) => n + (b.n || 1), 0),
  // 창고에서 가방으로 (묶음 물건은 모두). bag 은 마을의 가방이나 탐험의 가방. 자리가 없으면 false
  withdraw(s, bag, id) {
    const have = s.storage[id] || 0, stack = ITEMS[id] && ITEMS[id].stack, pile = stack && bag.find(b => b.id === id); if (!have || !ITEMS[id] || (!pile && bag.length >= bagMax())) return false;
    const n = stack ? have : 1;
    if (pile) pile.n += n; else bag.push({ id, n });
    if (!(s.storage[id] = have - n)) delete s.storage[id];
    return true;
  },
  // 창고에서 먼저 쓰고, 모자라면 가방에서. 모자라면 아무것도 쓰지 않고 false
  spend(s, id, n) {
    if (this.count(s, id) < n) return false;
    let left = n - Math.min(n, s.storage[id] || 0);
    if (s.storage[id] && !(s.storage[id] -= n - left)) delete s.storage[id];
    while (left > 0) {
      const b = s.bag.find(x => x.id === id), take = Math.min(left, b.n || 1);
      left -= take; b.n = (b.n || 1) - take;
      if (!b.n) s.bag.splice(s.bag.indexOf(b), 1);
    }
    return true;
  },
};
