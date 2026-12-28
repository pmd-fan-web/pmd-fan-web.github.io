// 회차: 하드모드의 마지막 던전을 깨면 이야기를 처음부터 다시 할 수 있다 (docs/design.md "회차 넘기기"). 화면은 view/town/loops.js
// s.loop 지금 회차 (없으면 1). 동료의 hardMedals = [메달을 받은 회차들]. 첫 인자 s 는 세이브
'use strict';

EX.systems.loops = {
  no: s => (s && s.loop) || 1,
  last: () => HARD_LIST.at(-1),
  ready(s) { return !!(s.hardCleared || {})[this.last()]; },
  // 지금 넘길 수 없는 까닭: locked 하드모드를 아직 못 깸, run 탐험 중, sos 구조를 기다림, story 아직 볼 이야기와 결과가 남음, gift 받지 않은 퀘스트 보상이 있음. 넘길 수 있으면 null
  block(s) { return !this.ready(s) ? 'locked' : s.run ? 'run' : s.sos ? 'sos' : s.finale ? 'story' : EX.systems.quests.gifts(s).length || EX.systems.quests.unpaid(s).length ? 'gift' : null; },

  // ── 하드모드 클리어 메달: 한 마리가 회차마다 하나 ──
  hasMedal: mon => !!(mon.hardMedals && mon.hardMedals.length),
  medals: s => EX.systems.roster.all(s).reduce((n, c) => n + (c.hardMedals || []).length, 0),
  // 함께 깬 동료들(개체 id)에게 준다. 이번에 새로 받은 동료를 돌려준다
  award(s, ids) {
    const now = this.no(s), got = [...new Set(ids)].map(id => EX.systems.roster.find(s, id)).filter(c => c && !(c.hardMedals || []).includes(now));
    for (const c of got) c.hardMedals = [...(c.hardMedals || []), now];
    return got;
  },

  // ── 넘기기 ──
  // 탐험 소모품인가: 바닥 아이템 표의 물건 가운데 보물이 아닌 것
  consumable(id) { const row = EX.data.itemGrades.rows[id]; return !!row && row[0] !== 'treasure'; },
  next(s) {
    if (this.block(s)) return false;
    const L0 = EX.data.balance.start, isStory = id => (dungeonById(id) || {}).mode === 'normal';
    s.endingSeen = s.endingSeen || s.day;   // 엔딩 뒤 콘텐츠와 파트너의 자유는 이것으로 열려 있다
    s.loop = this.no(s) + 1;
    s.everCleared = { ...s.everCleared, ...s.cleared };   // 마을 풍경·음악은 한 번 깨면 남는다
    s.cleared = Object.fromEntries(Object.entries(s.cleared).filter(([id]) => !isStory(id)));
    s.hardCleared = {}; s.hardClears = {}; s.rests = {};
    s.quests = EX.systems.quests.blank();
    const was = s.story || {}; s.story = { seen: {}, past: { ...was.past, ...was.seen } };   // past: 다시 보기에 남는 장면
    s.missions = { board: [], accepted: [] }; s.missionFocus = null;
    for (const c of EX.systems.roster.all(s)) if (!this.hasMedal(c)) { c.lv = Math.min(c.lv, L0.level); c.exp = expFor(c.sp, c.lv); }
    s.money = L0.money; s.soldLog = [];
    s.bag = s.bag.filter(b => !this.consumable(b.id));
    for (const id of Object.keys(s.storage)) if (this.consumable(id)) delete s.storage[id];
    for (const [id, n] of L0.kit) this.give(s, id, n);
    return true;
  },
  // 새 게임의 첫 가방과 같은 물건. 가방에 자리가 없으면 창고로
  give(s, id, n) {
    if (s.bag.length < (s.bagMax || BAG_BASE)) s.bag.push({ id, n }); else s.storage[id] = (s.storage[id] || 0) + n;
  },

  // 이 던전의 적에게 곱하는 배율 { hp, stat }. 1회차이거나 혼자 처음부터 하는 던전이면 null
  foe(s, run) {
    const B = EX.data.balance.loop.foe, k = this.no(s) - 1;
    return k > 0 && run.mode === 'normal' ? { hp: B.hp ** k, stat: B.stat ** k } : null;
  },
};
