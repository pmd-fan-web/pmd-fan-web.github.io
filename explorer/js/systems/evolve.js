// 진화와 퇴화: 같은 개체가 종만 바뀐다. id 가 그대로라서 팀·프리셋·숙련도·즐겨찾기는 손대지 않는다
'use strict';

EX.systems.evolve = {
  // 진화 계열의 처음 모습
  root(sp) { const pre = preEvos(sp); return pre.length ? pre[pre.length - 1] : +sp; },
  // 종마다의 던전 클리어 기록 (메달). 진화 전 모습의 기록도 합친다. apart(종): 그 모습을 따로 데리고 있어 합치지 않는가
  clearsOf: (clears, sp, apart) => Object.assign({}, ...preEvos(+sp).filter(k => !apart(k)).map(k => clears[k]), clears[sp]),
  // 특성은 같은 칸의 것으로, 골라 둔 모습은 지운다
  change(s, mon, to) {
    const from = mon.sp, slot = DATA.species[from].ab.findIndex(a => a[0] === mon.ability), ab = DATA.species[to].ab;
    mon.ability = (ab[slot] || ab[0] || [0])[0];
    delete mon.form;
    mon.sp = +to;
    if (s.sos && s.sos.mon === mon.id) s.sos.sp = +to;
    this.moveClears(s, from, to);
  },
  // 클리어 기록은 종마다 있다: 바뀐 종으로 옮기고, 바뀌기 전 종이 더 있으면 그쪽에도 남긴다
  moveClears(s, from, to) {
    const book = s.clears;
    if (!book || !book[from]) return;
    book[to] = { ...book[to], ...book[from] };
    if (!EX.systems.roster.owns(s, from)) delete book[from];
  },
  // 돌려주는 값: 진화해야 배울 수 있는 기술 가운데 { added 기술 칸에 넣은 것, wait 칸이 차서 못 넣은 것 }
  evolve(s, id, to) {
    const mon = EX.systems.roster.find(s, id), from = mon.sp, lv = mon.lv;
    const before = new Set([from, ...preEvos(from)].flatMap(x => learnableUpTo(x, MAX_LEVEL)));
    const fresh = learnableUpTo(to, lv).filter(m => DATA.moves[m] && !before.has(m));
    for (const m of learnedAt(to, lv).concat(learnedAt(to, 1))) if (mon.moves.length < EX.rules.moveset.SLOTS && !mon.moves.includes(m)) mon.moves.push(m);
    this.change(s, mon, to);
    mon.exp = EX.rules.exp.carry(from, to, lv, mon.exp);   // 종마다 경험치 곡선이 다르다
    return { from, added: fresh.filter(m => mon.moves.includes(m)), wait: fresh.filter(m => !mon.moves.includes(m)) };
  },
  // 처음 모습, 처음 레벨로
  devolve(s, id, lv) {
    const mon = EX.systems.roster.find(s, id), root = this.root(mon.sp);
    if (root !== mon.sp) this.change(s, mon, root);
    Object.assign(mon, { lv, exp: expFor(root, lv), moves: defaultMoves(root, lv) });
  },
};
