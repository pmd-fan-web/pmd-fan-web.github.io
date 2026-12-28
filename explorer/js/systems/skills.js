// 스킬 공통 틀 (표: data/skills.js). 익히기·켜고 끄기·발동은 여기, 효과는 skillfx.js
// mon 은 동료의 개체, c 는 던전의 탐험대원. 개체에는 끄고 켠 것만 남는다: mon.skills = { 스킬 id: true | false }
'use strict';

EX.systems.skills = {
  // 얻는 곳: level 지금 수치, need 필요한 수치, has 이 개체가 배우는 스킬인가, text 필요한 수치의 글, icon, mate 동료일 때만 보인다. panel 스킬 목록이 아니라 제 칸에 따로 보인다
  SOURCES: {
    iq: {
      icon: '', mate: false, text: n => `IQ ${n}`,
      level: mon => EX.systems.iq.of(mon), need: row => EX.data.iqTables.need[row.id],
      has: (mon, row) => (EX.data.iqTables.skills[EX.systems.iq.group(mon.sp)] || []).includes(row.id),
    },
    bond: { icon: '💛 ', mate: true, text: n => L(`우정 ${n}단계`, `Bond ${n}`), level: mon => EX.systems.iq.stage(mon), need: row => row.need, has: () => true },
    talent: { icon: '🌟 ', mate: false, panel: true, text: () => '', level: () => 1, need: () => 1, has: (mon, row) => EX.systems.talents.has(mon, row) },   // 재능: 있으면 늘 듣는다
  },
  // 모든 스킬: 표에 적힌 것과 재능
  rows() { return this._rows || (this._rows = [...EX.data.skills, ...EX.systems.talents.rows()]); },
  get: id => EX.systems.skills.rows().find(r => r.id === id) || null,
  need: row => Math.max(1, EX.systems.skills.SOURCES[row.from].need(row)),
  name: row => L(row.n, row.en),
  // 우정 스킬의 설명은 balance.js 의 수치를 넣어 보여 준다
  desc(row) {
    const B = EX.data.balance.bond, v = { low: B.lowHp * 100, up: B.cheer.up, endure: B.endure, combo: B.combo };
    return L(row.d, row.de).replace(/\{(\w+)\}/g, (all, k) => (row.from === 'bond' && k in v ? v[k] : all));
  },

  // ── 익히기 ──
  // 이 개체가 배우는 모든 스킬 (필요한 수치 순서)
  all(mon) { return mon ? this.rows().filter(r => this.SOURCES[r.from].has(mon, r)).sort((a, b) => (a.from === b.from ? this.need(a) - this.need(b) : 0)) : []; },
  knows(mon, row) { return this.SOURCES[row.from].has(mon, row) && this.SOURCES[row.from].level(mon) >= this.need(row); },
  learned(mon) { return this.all(mon).filter(r => this.knows(mon, r)); },
  // 다음에 익힐 스킬
  next(mon, from) { return this.all(mon).find(r => r.from === from && !this.knows(mon, r)) || null; },

  // ── 켜고 끄기 ──
  switchable: row => !row.lock && !row.state,
  wanted: (mon, row) => row.lock || ((mon.skills || {})[row.id] ?? !row.off),
  active(mon) { return this.learned(mon).filter(r => this.wanted(mon, r)); },
  on(mon, row) { return this.active(mon).includes(row); },
  // 바꿀 수 없으면 false
  toggle(mon, id) {
    const row = this.get(id);
    if (!row || !this.switchable(row) || !this.knows(mon, row)) return false;
    mon.skills = { ...(mon.skills || {}), [id]: !this.on(mon, row) };
    return true;
  },

  // ── 던전 ──
  // 모두에게 같아야 하는 오늘의 도전과 맨몸으로 오르는 청정의 탑에서는 쓰지 않는다
  allowed: dg => !(dg.daily || dg.pure),
  // 늘 듣는 값을 모은다: 수는 더하고, 글자는 하나만 있다
  mods(rows) {
    const out = {};
    for (const r of rows) for (const [k, v] of Object.entries(r.mod || {})) out[k] = typeof v === 'number' ? (out[k] || 0) + v : v;
    return out;
  },
  // 이 값을 주는 켜진 스킬의 이름 (기록에 적는다)
  giver(c, key) { const r = ((c && c.skills) || []).find(x => x.mod && x.mod[key]); return r ? this.name(r) : ''; },
  monMod(mon, key) { return this.mods(this.active(mon))[key] || 0; },
  // 탐험대원에게 켜진 스킬을 싣는다. mon 이 없으면 스킬이 없다. 최대 PP 가 달라지면 그만큼 옮긴다
  load(c, mon) {
    const was = this.mod(c, 'pp');
    c.skills = mon ? this.active(mon).filter(r => r.state !== 'soon') : [];
    c.skillMods = this.mods(c.skills);
    const d = this.mod(c, 'pp') - was;
    for (const m of d ? c.moves || [] : []) { m.max += d; m.pp = Math.max(0, Math.min(m.max, m.pp + d)); }
  },
  // 던전에 있는 탐험대원 (c 가 탐험대일 때만). 던전이 제 것으로 바꿔 놓는다 (js/dungeon.js)
  team: () => [],
  mod: (c, key) => (c && c.skillMods && c.skillMods[key]) || 0,
  // 시점 at 에 c 의 스킬을 발동한다. x 는 그 일의 값이고 효과가 고쳐 쓴다. g: 던전이 내주는 일 (dungeon.js 의 skillGame)
  fire(at, c, x, g) {
    for (const r of (c && c.skills) || []) if (r.at === at) EX.systems.skillFx.RUN[r.run](g, c, x, r.p || {}, r);
    return x;
  },
};
