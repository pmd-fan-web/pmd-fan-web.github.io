// 옛 세이브 옮기기: 종 번호로 찾던 동료(종마다 한 마리)를 개체 목록으로 (세이브 구조 2 → 3)
'use strict';

EX.systems.savemigrate = {
  // 세이브 요약에 쓸 리더 { sp, lv, shiny }. 옮기기 전 세이브도 읽는다
  leader(s) {
    const mon = s && s.roster && s.roster[s.current];
    return mon ? { sp: mon.sp || +s.current, lv: mon.lv, shiny: !!mon.shiny } : null;
  },
  toIndividuals(s) {
    const old = s.roster, R = EX.systems.roster;
    this.preMastery(s);
    s.roster = {}; s.monSeq = 0;
    const idOf = {};
    for (const [sp, c] of Object.entries(old)) if (DATA.species[sp]) idOf[sp] = R.add(s, EX.systems.talents.settleOld(EX.systems.gimmicks.settle({ sp: +sp, ...R.blank(), ...c }))).id;
    const last = sp => idOf[sp] || this.evolved(s, sp);   // 그 종이 없으면 진화한 모습
    s.current = idOf[s.current] || null;   // 없으면 ensureDefaults(main.js)가 리더를 고른다
    const list = a => [...new Set((a || []).map(sp => idOf[sp]).filter(Boolean))];
    s.party = list(s.party);
    if (s.favs) s.favs = list(s.favs);
    for (const t of s.teams || []) { t.lead = idOf[t.lead] || null; t.party = t.lead ? list(t.party) : []; }
    if (s.mastery) s.mastery = this.rekey(s.mastery, idOf);
    if (s.sketched) s.sketched = this.rekey(s.sketched, idOf);
    for (const k of ['lead', 'party']) if (s.usage && s.usage[k]) s.usage[k] = this.sums(s.usage[k], last);
    if (s.sos) {
      s.sos.mon = last(s.sos.sp);
      if (s.sos.snap && s.sos.snap.stats) s.sos.snap.stats = this.stats(s.sos.snap.stats, last);
    }
    if (s.run) this.run(s.run, idOf);
  },
  // 세이브 구조 3 → 4: 퀘스트. 끝낸 퀘스트는 클리어 기록에서 읽으므로, 옛 규칙(앞 던전 클리어)으로 열려 있던 던전과 이미 고른 메가스톤만 옮긴다
  OLD_REQ: {
    beach: 'forest', crystal: 'beach', plains: 'crystal', swamp: 'plains', volcano: 'swamp', desert: 'volcano', frost: 'desert', storm: 'frost', dark: 'storm', mine: 'dark', canyon: 'mine', sky: 'canyon', summit: 'sky',
    burned: 'storm', whirl: 'storm', watercity: 'storm', ruins: 'mine', shrine: 'mine', twofist: 'mine', altar: 'canyon', coronet: 'canyon', skyplain: 'canyon', genelab: 'canyon',
    seafloor: 'sky', spiral: 'sky', crown: 'sky', kalos: 'sky', meteor: 'summit', hero: 'summit', ultra: 'meteor', mega: 'meteor', areazero: 'ultra', zerodeep: 'areazero',
    flower: 'plains', crescent: 'dark', crystaldeep: 'ruins', factory: 'ruins', seatemple: 'seafloor', magma: 'coronet',
  },
  toQuests(s) {
    const Q = EX.systems.quests, clear = s.cleared = s.cleared || {}, seen = (s.story && s.story.seen) || {};
    Q.fix(s);
    for (const q of EX.data.quests) if (q.dg && seen[q.id]) clear[q.dg] = clear[q.dg] || true;   // 마을 장면은 클리어해야 나온다
    for (const [dg, req] of Object.entries(this.OLD_REQ)) if (clear[req]) s.quests.open[dg] = true;
    if (s.megaGift) s.quests.gift.p2ch1 = s.megaGift;
    delete s.megaGift;
  },
  // 진화 전 모습에 남아 있던 숙련도를 지금 모습으로 (그 모습을 따로 데리고 있으면 그대로)
  preMastery(s) {
    if (s.masteryV50) return;
    for (const sp of Object.keys(s.roster)) for (const pre of DATA.species[sp] ? preEvos(+sp) : []) {
      if (s.roster[pre] || !s.mastery || !s.mastery[pre]) continue;
      const to = s.mastery[sp] = s.mastery[sp] || {};
      for (const [m, n] of Object.entries(s.mastery[pre])) to[m] = (to[m] || 0) + n;
      delete s.mastery[pre];
    }
    s.masteryV50 = true;
  },
  evolved(s, sp) {
    const line = DATA.species[sp] ? evoLine(+sp) : new Set();
    const got = EX.systems.roster.all(s).filter(c => line.has(c.sp)).sort((a, b) => b.lv - a.lv)[0];
    return got ? got.id : null;
  },
  rekey: (book, idOf) => Object.fromEntries(Object.entries(book).filter(([sp]) => idOf[sp]).map(([sp, v]) => [idOf[sp], v])),
  sums(book, to) {
    const out = {};
    for (const [sp, n] of Object.entries(book)) { const id = to(sp); if (id) out[id] = (out[id] || 0) + n; }
    return out;
  },
  // 이어 하던 탐험
  run(r, idOf) {
    r.mon = idOf[r.rsp || (r.p && r.p.sp)] || null;
    for (const a of r.party || []) a.mon = idOf[a.rsp || a.sp] || null;
    for (const k of ['tactics', 'eb']) if (r[k]) r[k] = this.rekey(r[k], idOf);
    // 기록은 던전에서의 모습(하드모드는 진화 전 모습)으로 적혀 있었다
    const team = [{ sp: r.p && r.p.sp, mon: r.mon }, ...(r.party || [])];
    if (r.stats) r.stats = this.stats(r.stats, sp => (team.find(x => x.sp === +sp) || {}).mon);
  },
  // 이어 하던 하드모드 탐험 (고정 레벨·진화 전 모습이던 때): 자기 레벨과 모습으로 바꾼다. HP 는 이어할 때 최대 HP 안으로 맞춘다
  hardRun(s) {
    const r = s.run; if (!r || !r.hard) return;
    const own = (x, id) => { const m = EX.systems.roster.find(s, id); if (m) Object.assign(x, { sp: m.sp, lv: m.lv, exp: m.exp, moves: m.moves.slice(), pp: undefined, ability: m.ability, boost: m.boost, form: m.form }); };
    own(r.p, r.mon); for (const a of r.party || []) own(a, a.mon);
    r.hardLv = hardLv(r.dungeon) || r.hardLv;
  },
  // Lv55 부터의 필요 경험치 배수가 was 에서 now 로 바뀌었다: 레벨과 진행 비율을 그대로 둔다. 로그라이크 안의 경험치는 늘리지 않은 표 그대로
  lateExp(s, was, now) {
    const B = EX.data.balance, go = c => { if (c && c.lv >= B.exp.late.from && c.lv < B.maxLevel) c.exp = EX.rules.exp.rescale(c.sp, c.lv, c.exp || 0, was, now); };
    Object.values(s.roster || {}).forEach(go);
    if (s.run && s.run.mode === 'normal') [s.run.p, ...(s.run.party || [])].forEach(go);
  },
  // 세이브 구조 8 → 9: 친구 에리어를 없앴다. 가진 에리어는 버리고, 의뢰에 붙어 있던 에리어는 보물 상자로
  dropAreas(s) {
    delete s.areas;
    const waiting = ((s.sos && s.sos.snap && s.sos.snap.joined) || []).map(k => k.mon);
    for (const m of [...Object.values(s.roster || {}), ...waiting]) { delete m.area; if (m.trial) delete m.trial.gained; }
    for (const m of [...((s.missions || {}).board || []), ...((s.missions || {}).accepted || [])]) if (m.area) { delete m.area; if (dungeonById(m.dungeon)) m.box = Object.keys(EX.systems.chests.odds(EX.systems.loot.dungeonAct(dungeonById(m.dungeon))))[0]; }
  },
  // 세이브 구조 9 → 10: 보통 상점의 오늘 진열에 있던 기술머신을 기술머신 상점으로 옮기고, 모자란 만큼 채운다. 난수는 세이브에서 정해져 다시 불러와도 같다
  tmShop(s) {
    const G = EX.systems.loot, R = EX.rules.talent, { rng } = R.stream(R.hash(['tmshop', s.talentSeed || 0, s.day || 1].join('|'))), old = s.shop || [];
    s.shop = old.filter(id => !ITEMS[id]?.tm && !TM_FIXED.includes(id));
    if (old.length) s.shopTm = G.tmWares(0, G.shelf(rankOf((s.rank || {}).pts || 0)).tms, rng, old.filter(id => ITEMS[id]?.tm && !TM_FIXED.includes(id)));
  },
  // 세이브 구조 10 → 11: 티켓을 없앴다. 남은 티켓과 모아 둔 잡동사니의 값은 돈으로, 뽑기에서 나와 고르지 않은 메가스톤은 상점 값으로
  dropTickets(s) {
    const n = k => Math.max(0, Math.floor(+s[k] || 0)), stone = MEGA_STONES.find(id => ITEMS[id]);
    s.money = Math.floor(+s.money || 0) + n('tickets') * EX.data.balance.oldTicket + n('junkPts') + n('megaPending') * (stone ? ITEMS[stone].price : 0);
    for (const k of ['tickets', 'junkPts', 'junkLeave', 'junkKeep', 'gachaMega', 'megaPending']) delete s[k];
    if (s.run) delete s.run.eTickets;
  },
  // 탐험대 기록: 종 번호 → 개체 id (못 찾으면 종 번호 그대로)
  stats: (book, to) => Object.fromEntries(Object.entries(book).map(([sp, v]) => [to(sp) || sp, { ...v, sp: +sp }])),
};
