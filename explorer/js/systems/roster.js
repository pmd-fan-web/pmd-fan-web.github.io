// 동료 목록: 영입한 포켓몬 한 마리(개체)마다 id 하나. save.roster[id] = { id, sp, lv, exp, moves, ability, … }
// id 는 'm1' 같은 글자라서 종 번호와 섞이지 않는다. 동료를 찾고 더하고 빼는 일은 모두 여기를 거친다 (첫 인자 s 는 세이브)
'use strict';

EX.systems.roster = {
  // 뒤 단계가 쓸 자리: iq 지능, bond 우정, talents 재능 [{ id }](목록에 더할 때 붙는다), tera 테라 타입(목록에 더할 때 정해진다), trial 이번 탐험에서 합류해 아직 확정되지 않음(recruit.js)
  blank: () => ({ iq: 0, bond: 0, talents: [], tera: null }),
  // 갓 합류한 모습 (id 는 add 가 붙인다)
  make: (sp, lv, extra = {}) => ({ sp: +sp, lv, exp: expFor(sp, lv), moves: defaultMoves(sp, lv), ability: defaultAbility(sp), ...EX.systems.roster.blank(), ...extra }),
  add(s, mon) {
    s.roster = s.roster || {};
    s.monSeq = (s.monSeq || 0) + 1;
    const id = 'm' + s.monSeq;
    const one = EX.systems.talents.settle(EX.systems.gimmicks.settle({ ...mon, id }, Math.random), Math.random);
    return s.roster[id] = one;   // 테라 타입과 재능이 정해진다
  },

  // 종 번호로 찾는 표에서, 배틀 모습처럼 표에 없는 번호는 원래 모습으로
  lookup(index, sp) { const f = DATA.species[sp] && DATA.species[sp].f; return index[sp] ?? (f ? index[+f[0]] : undefined); },

  // ── 찾기 ──
  find: (s, id) => (s && s.roster && s.roster[id]) || null,
  all(s) { return Object.values((s && s.roster) || {}).sort(this.order); },
  ids(s) { return this.all(s).map(c => c.id); },
  // 종 번호 순, 같은 종이면 먼저 합류한 순
  order: (a, b) => a.sp - b.sp || a.id.slice(1) - b.id.slice(1),
  leader(s) { return this.find(s, s && s.current); },
  // 그 종의 개체들 (레벨 높은 순)
  of(s, sp) { return Object.values((s && s.roster) || {}).filter(c => c.sp === +sp).sort((a, b) => b.lv - a.lv || this.order(a, b)); },
  best(s, sp) { return this.of(s, sp)[0] || null; },
  owns: (s, sp) => Object.values((s && s.roster) || {}).some(c => c.sp === +sp),
  // 영입이 확정된 종 (업적과 도감이 센다)
  species: s => new Set(Object.values((s && s.roster) || {}).filter(c => !c.trial).map(c => c.sp)),
  // 도감의 '영입': 가진 종과 그 진화 전 모습
  dexOwned: s => new Set([...EX.systems.roster.species(s)].flatMap(sp => [sp, ...preEvos(sp)])),

  // 즐겨찾기 (목록에서 앞에 나온다)
  toggleFav(s, id) {
    const list = (s.favs || []).filter(x => this.find(s, x));
    s.favs = list.includes(id) ? list.filter(x => x !== id) : [...list, id];
  },

  // ── 던전에서 나온 것을 남긴다 ──
  // 자란 것 (레벨·경험치·기술·지닌 물건). 리더는 기술머신과 능력치 상승도
  keep(s, c, leader) {
    const mon = this.find(s, c.mon); if (!mon) return;
    Object.assign(mon, { lv: c.lv, exp: c.exp, moves: ownMoves(c).map(m => m.id) }); EX.systems.holding.copy(mon, c);
    if (leader) Object.assign(mon, c.tms ? { tms: c.tms } : {}, c.boost ? { boost: c.boost } : {});
  },

  // ── 작별 ──
  // 보낼 수 없는 까닭: leader 리더, hero 주인공, partner 파트너, sos 구조를 기다림, run 탐험 중 (보낼 수 있으면 null)
  farewellBlock(s, id) {
    if (!this.find(s, id)) return 'none';
    if (s.current === id) return 'leader';
    if (s.hero === id) return 'hero';
    if (s.partner === id) return 'partner';
    if (s.sos && s.sos.mon === id) return 'sos';
    return s.run && (s.run.mon === id || (s.run.party || []).some(a => a.mon === id)) ? 'run' : null;
  },
  farewell(s, id) {
    if (this.farewellBlock(s, id)) return false;
    this.remove(s, id);
    return true;
  },
  // 그 동료가 있어야 고를 수 있는 모습(버드렉스의 기수 모습)이 조건 없이 남아 있으면 기본 모습으로. 하던 탐험의 리더도
  fixForms(s) { for (const m of [...this.all(s), ...(s.run && s.run.p ? [s.run.p] : [])]) if (FORM_NEEDS[m.form] && !this.owns(s, FORM_NEEDS[m.form])) delete m.form; },
  // 목록에서 빼고 그 개체를 가리키던 것을 모두 지운다. 지닌 물건은 창고로, 얻은 이로치는 계열에 남는다
  remove(s, id) {
    const mon = this.find(s, id); if (!mon) return;
    if (mon.held) s.storage[mon.held] = (s.storage[mon.held] || 0) + EX.systems.holding.count(mon);
    if (mon.shiny) (s.shinyOwned = s.shinyOwned || {})[mon.sp] = true;
    delete s.roster[id];
    const without = list => (list || []).filter(x => x !== id);
    s.party = without(s.party);
    for (const k of ['hero', 'partner']) if (s[k] === id) s[k] = null;
    if (s.favs) s.favs = without(s.favs);
    for (const t of s.teams || []) { if (t.lead === id) { t.lead = null; t.party = []; } else t.party = without(t.party); }
    this.fixForms(s);
    for (const book of [s.mastery, s.sketched, s.usage && s.usage.lead, s.usage && s.usage.party]) if (book) delete book[id];
  },
};
