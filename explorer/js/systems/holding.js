// 지닌 물건 칸. 스카프·메가스톤처럼 지니는 것(ITEMS 의 held)과, IQ 스킬 '도구 쓰기'로 스스로 쓰거나 던지는 도구(열매·씨앗·가시)가 같은 칸을 쓴다 (원작)
// c 는 개체나 던전의 탐험대원: c.held 물건 id, c.heldN 겹쳐 지닌 수 (둘 이상일 때만 적는다). 쓰는 때와 확률은 data/balance.js 의 itemUse
'use strict';

EX.systems.holding = {
  // 도구의 쓰임: 던지는 것이면 'throw', 쓰러질 때 듣는 것이면 'revive', 나머지는 물건 표의 use. 규칙(rules)에 없으면 null
  use(id, rules) {
    const it = ITEMS[id]; if (!it || it.held) return null;
    if (it.throw) return it.throw in rules.throw ? 'throw' : null;
    if (it.revive) return rules.revive ? 'revive' : null;
    return it.use in rules.eat ? it.use : null;
  },
  tool: id => EX.systems.holding.use(id, EX.data.balance.itemUse.party) !== null,   // 동료가 지니고 스스로 쓸 수 있는 도구인가
  worn: c => (c && c.held && ITEMS[c.held] && ITEMS[c.held].held ? c.held : null),   // 스카프처럼 지니는 물건만
  count: c => (c && c.held ? c.heldN || 1 : 0),
  most: id => (ITEMS[id].stack ? EX.data.balance.itemUse.stack : 1),   // 한 번에 지니는 수
  tag: c => (EX.systems.holding.count(c) > 1 ? ` ×${c.heldN}` : ''),

  set(c, id, n = 1) { c.held = id || null; if (id && n > 1) c.heldN = n; else delete c.heldN; },
  copy(to, from) { this.set(to, from && from.held, from && from.heldN); return to; },
  // 칸을 비우고 지니던 것을 돌려준다 { id, n }. 없으면 null
  take(c) { const was = c.held ? { id: c.held, n: this.count(c) } : null; this.set(c, null); return was; },
  spend(c) { this.set(c, this.count(c) > 1 ? c.held : null, this.count(c) - 1); },

  // ── 지금 쓸 확률(%) ── near: 바로 옆에 상대가 있는가. 확률은 [옆에 있을 때, 없을 때]
  eatChance(c, id, rules, { near, foeAt }) {
    const it = ITEMS[id], R = rules.eat[it.use], i = near ? 0 : 1; if (!R) return 0;
    if (R.hp && c.hp < c.maxhp && c.hp <= c.maxhp * R.hp) return R.chance[i];
    if (R.cures) return c.status && (!it.st || it.st === c.status) ? (R.cures[c.status] || R.cures.any || [0, 0])[i] : 0;
    if (R.hp) return 0;
    if (R.pp) { const s = c.moves.reduce((t, m) => t + (m.pp <= 0 ? R.pp.empty : 0) + (m.pp < m.max ? R.pp.used : 0), 0); return Math.min(R.pp.max, s); }
    if (R.within && !(foeAt <= R.within)) return 0;
    if (it.st && c.stages[it.st] > 0) return 0;
    if (R.flag && c[R.flag]) return 0;
    return R.chance[i];
  },
  // 상대 하나에게 던질 확률. near: 그 상대의 옆에 던지는 쪽이 있는가
  throwChance(foe, id, rules, near) {
    const kind = ITEMS[id].throw, ail = kind === 'sleep' ? 'slp' : kind;
    if (rules.fresh && kind !== 'dmg' && foe.status === ail) return 0;
    return rules.throw[kind][near ? 0 : 1];
  },
};
