// 이 층에서 얻은 것. 층 도중 새로고침하면 층은 처음부터 다시 만들어지므로, 이어할 때 그 층에서 얻은 돈과 물건을 되돌린다
// 저장된 탐험(s.run)에 got = { money 주운 돈 - 상점에서 쓴 돈 + 판 값, items 주운·산 물건, sold 판 물건, misses 영입하지 못한 전설의 계열들 } 을 적는다. 첫 인자 s 는 세이브
// 가방은 하던 탐험의 것이 그대로 저장되므로, 저장할 때마다 지닌 물건도 지금 것으로 맞춘다 (한쪽만 새 값이면 물건이 늘어난다). s.run.held0 은 층에 들어설 때 지닌 것
'use strict';

EX.systems.floorGot = {
  of(s) { return s.run ? (s.run.got || (s.run.got = { money: 0, items: [], sold: [], misses: [] })) : null; },
  money(s, n) { const g = this.of(s); if (g) g.money += n; },
  item(s, id, n = 1) { const g = this.of(s); if (g) g.items.push({ id, n }); },
  sold(s, id, n = 1) { const g = this.of(s); if (g) g.sold.push({ id, n }); },
  missed(s, line) { const g = this.of(s); if (g) (g.misses = g.misses || []).push(line); },   // 새로고침을 되풀이해 전설의 확률을 쌓지 못하게
  // 지닌 물건이 적힌 곳: 리더는 저장된 탐험, 동료는 그 개체
  _holders(s) { return [['lead', s.run.p], ...(s.run.party || []).map(a => [a.mon, EX.systems.roster.find(s, a.mon)])].filter(([, c]) => c); },
  // 층에 들어서 저장할 때
  start(s) { s.run.held0 = Object.fromEntries(this._holders(s).filter(([, c]) => c.held).map(([k, c]) => [k, { id: c.held, n: EX.systems.holding.count(c) }])); },
  // 층 도중에 저장할 때. run 은 지금 던전의 탐험
  sync(s, run) {
    if (!s.run || !run || !run.p || s.run.dungeon !== run.dungeon) return;
    const H = EX.systems.holding; H.copy(s.run.p, run.p);
    for (const a of run.party || []) { const mon = EX.systems.roster.find(s, a.mon); if (mon) H.copy(mon, a); }
  },
  // 이 층에서 얻어 지니게 한 몫을 뺀다. 들어설 때부터 지니던 수는 남긴다
  _fromHeld(s, id, left) {
    const H = EX.systems.holding;
    for (const [k, c] of this._holders(s)) {
      if (!left || c.held !== id) continue;
      const was = (s.run.held0 || {})[k], keep = was && was.id === id ? was.n : 0, take = Math.min(left, Math.max(0, H.count(c) - keep)), rest = H.count(c) - take;
      left -= take; H.set(c, rest ? id : null, rest);
    }
  },
  // 이어하거나 포기할 때: 층에 들어선 때로 되돌린다. 이미 쓴 물건은 되돌릴 것이 없다
  settle(s) {
    const g = s.run && s.run.got; if (!g) return;
    s.money = Math.max(0, s.money - g.money);
    const bag = s.run.bag;
    for (const it of g.items) {
      let left = it.n;
      for (let i = bag.length - 1; i >= 0 && left > 0; i--) {
        if (bag[i].id !== it.id) continue;
        const take = Math.min(left, bag[i].n || 1);
        left -= take; bag[i].n = (bag[i].n || 1) - take;
        if (!bag[i].n) bag.splice(i, 1);
      }
      this._fromHeld(s, it.id, left);
    }
    for (const it of g.sold) bag.push({ id: it.id, n: it.n });
    for (const line of g.misses || []) if ((s.legendMiss || {})[line]) s.legendMiss[line]--;
    delete s.run.got;
  },
};
