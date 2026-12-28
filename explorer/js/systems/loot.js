// 물건 뽑기: 막과 등급 (표: data/itemgrades.js). 바닥·적·몬스터하우스·의뢰·상점이 함께 쓴다
// act 는 막 1~6. 던전의 막은 그 던전의 퀘스트, 로그라이크는 층의 진행, 하드모드는 엔딩 뒤로 본다
'use strict';

EX.systems.loot = {
  T: () => EX.data.itemGrades,
  LAST: 6,
  dungeonAct(dg) { const q = dg && EX.systems.quests.of(dg.id); return q ? q.act : this.LAST; },
  act(dg, floor, hard = false) {
    if (hard) return this.LAST;
    if (!dg || dg.mode !== 'rogue') return this.dungeonAct(dg);
    const A = this.T().rogueActs; return A[Math.min(A.length - 1, Math.floor((floor - 1) / dg.floors * A.length))];
  },
  // 마을에서 보는 막: 지금 목표의 막. 이야기를 다 봤으면 마지막 막
  townAct(s) { const q = EX.systems.quests.goal(s); return q ? q.act : this.LAST; },
  // 표의 단계 (0~3)
  stage(act) { return Math.min(act, this.T().late) - 1; },

  // ── 표 ──
  row(id) {
    const T = this.T(), it = ITEMS[id]; if (!it) return null;
    if (Object.hasOwn(T.rows, id)) return T.rows[id];
    if (it.vit) return T.groups.vitamin;
    if (it.tm) return T.groups.tm;
    return HELD_SHOP_POOL.includes(id) ? T.groups.held : null;
  },
  grade(id) { const r = this.row(id); return r ? r[0] : null; },
  // 그 막에 나오는가
  open(id, act) { const r = this.row(id); return !!r && act >= Math.max(r[1], this.T().heldFrom[id] || 0) && act <= (r[4] || this.LAST); },
  weight([, from, first, last, until], act) {
    const { late } = this.T(), at = Math.min(act, late); if (act < from || act > (until || this.LAST)) return 0;
    return from >= late ? last : first + (last - first) * (at - from) / (late - from);
  },
  // 그 막의 표 [[물건, %]]. dg: 기술머신은 던전 타입에 맞는 것만. learner: 로그라이크에 들어간 포켓몬이 배울 수 있는 것만
  table(act, dg = null) {
    const rogue = !!(dg && dg.mode === 'rogue'), learner = rogue ? ROGUE_LEARNER : null, endless = !!(dg && dg.endless);
    const key = [act, dg && dg.types ? dg.types.join() : '*', rogue && (learner || 'r'), endless, dg && dg.pure].join('|'), C = this._cache || (this._cache = {});
    return C[key] || (C[key] = this._build(act, dg, { rogue, learner, endless }));
  },
  _build(act, dg, { rogue, learner, endless }) {
    const T = this.T(), out = [], mul = id => (!rogue ? 1 : ROGUE_DROP_MUL[id] || (endless ? (GUMMIES[id] ? ENDLESS.gummyW : 1) : ITEMS[id].vit && !dg.pure ? ROGUE_RARE_MUL : 1));
    const add = (id, w) => { if (w > 0 && ITEMS[id]) out.push([id, w * mul(id)]); };
    const share = (row, kinds) => { for (const l of kinds) for (const id of l) add(id, this.weight(row, act) / kinds.length / l.length); };
    for (const [id, r] of Object.entries(T.rows)) add(id, this.weight(r, act));
    share(T.groups.vitamin, Object.keys(VITAMINS).map(id => [id]));
    share(T.groups.held, heldPicks(HELD_SHOP_POOL.filter(id => this.open(id, act)), l => l).map(l => [].concat(l)));   // 묶음(Z크리스탈)은 통틀어 물건 하나 몫
    if (!endless) share(T.groups.tm, TM_IDS.filter(id => typeFits(dg, id) && (!learner || canLearnTM(learner, ITEMS[id].mv))).map(id => [id]));   // 끝없는 던전: 기술머신 없음
    for (const id of Object.keys(GUMMIES)) add(id, gummyKind(id).drop[this.stage(act)]);
    // 남는 몫은 일반 등급이 나눠 갖는다
    const sum = f => out.reduce((n, [id, w]) => n + (f(id) ? w : 0), 0), fill = id => !!(T.grades[this.grade(id)] || {}).fill, k = (100 - sum(id => !fill(id))) / sum(fill);
    for (const d of out) if (fill(d[0])) d[1] *= Math.max(0, k);
    out.money = T.money[this.stage(act)];
    return out;
  },
  // 바닥에 놓일 아이템 하나. 돈 무더기면 null
  drop(act, dg) { const t = this.table(act, dg); return Math.random() < t.money ? null : weighted(t); },

  // ── 등급을 먼저 고르기 ── weights { 등급: 비중 }. 아직 안 열린 등급의 몫은 한 등급 아래로 내린다
  graded(weights, act, dg = null) {
    const T = this.T(); let g = weighted(Object.entries(weights));
    const pool = () => this.table(act, dg).filter(([id]) => this.grade(id) === g);
    while (T.grades[g].lower && (act < T.grades[g].from || !pool().length)) g = T.grades[g].lower;
    return weighted(pool());
  },
  // 보스·이로치·구조의 좋은 물건: 한 막 뒤의 표에서 지닌 물건·기술머신(아직이면 고급), 보물, 부활씨
  reward(act, dg) {
    const T = this.T(), at = Math.min(this.LAST, act + 1), rare = at >= T.grades.rare.from;
    return this.table(at, dg).filter(([id]) => ['treasure', 'reviver'].includes(this.grade(id)) || (rare ? ITEMS[id].held || ITEMS[id].tm : this.grade(id) === 'fine'));
  },
  // 이 물건이 바닥에서 나오는 단계들 (도감)
  stagesOf(id) {
    const acts = this.T().stages.map((_, i) => i);
    if (GUMMIES[id]) return acts.filter(i => gummyKind(id).drop[i] > 0);
    return acts.filter(i => (i === acts.length - 1 ? [4, 5, 6] : [i + 1]).some(a => this.open(id, a)));
  },
  stageName(i) { const s = this.T().stages[i]; return L(s.n, s.en); },

  // ── 의뢰 ── kind 의뢰의 종류, star 우대. 물건이 없으면 null
  mission(kind, star, act, rng) {
    const T = this.T();
    if (star) return this.graded(T.star.item, act);
    if (kind === 'outlaw') return this.graded(T.outlaw.item, act);
    return rng() < T.mail.chance ? this.graded(act >= T.mail.lateFrom ? T.mail.late : T.mail.early, act) : null;
  },

  // ── 상점 ──
  // 진열할 수 있는 보통 물건 (지닌 물건·기술머신·보물·부활씨는 따로)
  wares(act) { return Object.keys(this.T().rows).filter(id => this.open(id, act) && ['common', 'fine', 'rare'].includes(this.grade(id))); },
  held(act) { return heldPicks(HELD_SHOP_POOL.filter(id => this.open(id, act)), pick); },
  tms(act) { return act >= this.T().groups.tm[1] ? TM_IDS.slice() : []; },
  // 오늘 진열의 칸 수: 탐험대 랭크 r 에 따라
  shelf(r) { const S = this.T().shop; return { slots: S.slots[r], held: S.held[r], tms: S.tms[r] }; },
  // 기술머신 상점의 오늘 진열 n개 (막과 상관없이 처음부터). cls: 기술 분류 번호(1 변화 2 물리 3 특수), 없으면 모두. have: 이미 진열된 것
  tmWares(cls, n, rng, have = []) {
    const pool = TM_IDS.filter(id => !TM_FIXED.includes(id) && !have.includes(id) && (!cls || DATA.moves[ITEMS[id].mv].c === cls)), out = have.slice();
    while (out.length < n && pool.length) out.push(pool.splice(EX.rules.randInt(rng, pool.length), 1)[0]);
    return out;
  },
  // 가끔 나오는 한 칸씩. skip: 넣지 않을 보물 (마을 상점은 기술머신 탭에서 늘 파는 것을 뺀다)
  specials(act, rng, skip = []) { const S = this.T().shop; return [rng() < S.treasure && weighted(this.table(act).filter(([id]) => this.grade(id) === 'treasure' && !skip.includes(id))), rng() < S.reviver && 'reviver'].filter(Boolean); },
};
