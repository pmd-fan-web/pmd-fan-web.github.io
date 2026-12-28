// 퀘스트 진행 (표: data/quests.js). 끝냈는가는 던전 클리어 기록(s.cleared) 하나로 본다. 첫 인자 s 는 세이브
// s.quests = { open 옛 규칙으로 열려 있던 던전, paid 보상을 준 퀘스트, gift 고른 물건 { 퀘스트: 물건 } }
'use strict';

EX.systems.quests = {
  blank: () => ({ open: {}, paid: {}, gift: {} }),
  fix(s) { s.quests = { ...this.blank(), ...s.quests }; },
  get: id => EX.data.quests.find(q => q.id === id) || null,
  of: dg => EX.data.quests.find(q => q.dg === dg) || null,
  line: q => !!EX.data.questKinds[q.kind].line,
  kindName: q => L(EX.data.questKinds[q.kind].n, EX.data.questKinds[q.kind].en),
  // 던전 목록과 다시 보기의 순서: 줄기의 순서, 서브퀘스트는 여는 퀘스트의 바로 뒤. 퀘스트가 없는 던전은 맨 뒤
  order(dg) { const q = this.of(dg); return q ? this.rank(q) : EX.data.quests.length; },
  rank(q) { const i = EX.data.quests.indexOf(q); return this.line(q) ? i : this.rank(this.get(q.after)) + (i + 1) / 1000; },

  // ── 진행 ──
  done: (s, q) => !!(q.dg && s.cleared && s.cleared[q.dg]),
  // 다음으로 넘어갈 수 있는가. 던전이 아직 없는 자리는 닿기만 하면 넘어간다
  passed(s, q) { return q.dg ? this.done(s, q) : this.reached(s, q); },
  reached(s, q) { return !q.after || this.passed(s, this.get(q.after)); },
  // 던전에 들어갈 수 있는가
  opened(s, dg) { const q = this.of(dg); return !q || this.reached(s, q) || !!(s.quests && s.quests.open[dg]); },
  // 이 던전을 열려면 끝내야 하는 바로 앞 던전의 id. 없으면 null
  before(dg) {
    let q = this.of(dg);
    do q = q && q.after ? this.get(q.after) : null; while (q && !q.dg);
    return q ? q.dg : null;
  },
  can(s, q) { return !!q.dg && !this.done(s, q) && this.reached(s, q); },
  // 지금 목표: 줄기에서 아직 끝내지 않은 첫 퀘스트
  goal(s) { return EX.data.quests.find(q => this.line(q) && this.can(s, q)) || null; },
  subs(s) { return EX.data.quests.filter(q => !this.line(q) && this.can(s, q)); },

  // ── 보상 ──
  // 지금 끝내면 받을 것 { pts, money, items, pick }
  reward(s, q) {
    const r = q.reward || {}, B = EX.data.balance.quest, g = r.grade ? B.grades[r.grade - 1] : {};
    return { pts: g.pts || 0, money: g.money || 0, items: [...(g.items || []), ...(r.items || [])], pick: r.pick || null };
  },
  // 끝냈는데 아직 보상을 주지 않은 퀘스트 (고르는 보상은 아래 gifts)
  unpaid(s) { return EX.data.quests.filter(q => q.reward && !q.reward.pick && !s.quests.paid[q.id] && this.done(s, q)); },

  // ── 고르는 보상 ──
  CHOICES: {
    mega: () => MEGA_STONES.slice(),
    zown: s => EX.data.zCrystals.filter(z => DATA.species[EX.systems.partner.hero(s).sp].t.includes(z.t)).map(z => z.id),   // 주인공의 타입
    zother: s => EX.data.zCrystals.filter(z => z.id !== s.quests.gift.gim_z).map(z => z.id),                                 // 이야기에서 받은 것과 다른 타입
    dmax: () => ['dynaband'],
    tera: () => ['terapiece'],
  },
  choices(s, q) { return q.reward.pick.flatMap(k => this.CHOICES[k](s)).filter(id => ITEMS[id]); },
  // 끝냈고 아직 고르지 않은 퀘스트
  gifts(s) { return EX.data.quests.filter(q => q.reward && q.reward.pick && !s.quests.gift[q.id] && this.done(s, q)); },
  // 고른다. 이미 골랐거나 없는 것이면 false
  choose(s, q, id) {
    if (s.quests.gift[q.id] || !this.done(s, q) || !this.choices(s, q).includes(id)) return false;
    s.quests.gift[q.id] = id;
    s.storage[id] = (s.storage[id] || 0) + 1;
    return true;
  },
};
