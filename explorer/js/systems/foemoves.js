// 적이 들고 나오는 기술 고르기: 하드모드·끝없는 던전의 적과 모든 보스. c 는 던전의 포켓몬 (레벨과 능력치가 정해진 뒤에 부른다). 같은 포켓몬과 레벨이면 늘 같다
'use strict';

EX.systems.foeMoves = {
  // 변화 기술은 하나만, 앞의 것부터
  STATUS: [14, 417, 349, 97, 86, 261, 281, 73, 182, 115, 113, 269, 77, 79, 92],
  // 쓰기 어려운 기술은 뺀다: 자폭·반동 휴식·모으기·미래예지·잠꼬대류·첫 공격 전용·웨더볼·힘껏펀치
  HARD_TO_USE: ['selfKO', 'recharge', 'charge', 'delay', 'needSleepSelf', 'needSleepTarget', 'first', 'weatherBall', 'focus'],

  // 쓸모: 위력 × 명중 × 자속 × 잘하는 쪽(물리·특수)
  rate(c, id, power) {
    const mv = DATA.moves[id], R = MOVE_RULES[id] || {}, phys = c.atk >= c.spa;
    if (!mv.p || mv.c === 1 || this.HARD_TO_USE.some(k => R[k])) return 0;
    return power * ((mv.a || 100) / 100) * (DATA.species[looksOf(c)].t.includes(mv.t) ? 1.5 : 1) * ((mv.c === 2) === phys ? 1 : 0.6);
  },
  hits: mv => (mv.hits ? Math.min(3, (mv.hits[0] + mv.hits[1]) / 2) : 1),   // 연속기는 3번까지만 쳐서 계산 (씨기관총이 너무 높게 나오지 않게)
  // 레벨업(진화 전 포함)으로 배우는 기술과 기술머신으로만 배우는 기술
  pools(c) {
    const lv = [...new Set([...learnableUpTo(c.sp, c.lv), ...preEvos(c.sp).flatMap(x => learnableUpTo(x, c.lv))])].filter(m => DATA.moves[m]);
    return { lv, tm: tmMovesOf(c.sp).filter(m => DATA.moves[m] && !lv.includes(m)) };
  },
  sorted(c, list, power) { return list.map(m => [m, this.rate(c, m, power(m))]).filter(r => r[1] > 0).sort((a, b) => b[1] - a[1]).map(r => r[0]); },

  // 하드모드와 끝없는 던전의 적: 레벨업 기술이 중심. 기술머신은 다른 타입 견제기에만, 레벨에 맞는 위력까지 (위력 40 + 레벨×2)
  hard(c) {
    const own = DATA.species[looksOf(c)].t, { lv, tm } = this.pools(c), power = m => DATA.moves[m].p * this.hits(DATA.moves[m]);
    const lvDmg = this.sorted(c, lv, power), allDmg = this.sorted(c, [...lv, ...tm.filter(m => (DATA.moves[m].p || 0) <= 40 + c.lv * 2)], power);
    if (!allDmg.length) return c.moves;   // 공격 기술이 하나도 없으면 원래 기술 그대로
    const picks = [], typed = (list, t) => list.find(x => DATA.moves[x].t === t);
    for (const t of own) { const m = typed(lvDmg, t) || typed(allDmg, t); if (m) picks.push(m); }   // 타입마다 자속 기술 (레벨업 우선)
    const cover = allDmg.find(x => !picks.some(p => DATA.moves[p].t === DATA.moves[x].t)); if (cover && picks.length < 3) picks.push(cover);   // 다른 타입 견제기 (기술머신 가능)
    const st = this.STATUS.find(m => lv.includes(m)); if (st) picks.push(st);   // 변화 기술은 레벨업으로 배우는 것만
    return this.fill(c, picks, [...lvDmg, ...allDmg]);
  },

  // 실제로 들어가는 위력 (여러 번 때리기·2배)
  real(m) { return DATA.moves[m].p * this.hits(DATA.moves[m]) * (DATA.moves[m].mul || 1); },
  // 보스가 대표 기술을 쓸 때의 기술: 위력이 상한을 넘으면 줄인다. 그 밖에는 move 그대로
  capped(c, id, move) {
    const own = c.boss && move.p && c.moves.find(x => x.id === id && x.sig); if (!own) return move;
    const B = EX.data.balance.boss, R = MOVE_RULES[id] || {}, cap = (B.sigPower[0] + c.lv * B.sigPower[1]) * (R.charge || R.recharge || R.delay ? B.sigSlow : 1), now = this.real(id);
    return now > cap ? { ...move, p: Math.max(1, Math.round(move.p * cap / now)) } : move;
  },

  // 보스: 대표 기술(data/bossmoves.js)이 먼저. 남은 자리는 자기 타입마다 하나, 다른 타입 하나, 변화 기술 하나, 나머지는 아직 없는 타입부터. 실제로 들어가는 위력으로 고르고,
  // 기술머신은 레벨에 맞는 위력까지 (balance.js 의 boss.tmPower). 쓰러뜨리지 못하는 기술과 타입이 없는 기술은 뺀다
  boss(c) {
    const [base, step] = EX.data.balance.boss.tmPower, { lv, tm } = this.pools(c), power = m => this.real(m), sig = (EX.data.bossMoves[c.sp] || []).filter(m => DATA.moves[m]);
    const ok = m => !(MOVE_RULES[m] || {}).falseSwipe && !!DATA.types[DATA.moves[m].t - 1];
    const list = this.sorted(c, [...lv, ...tm.filter(m => power(m) <= base + c.lv * step)].filter(ok), power);
    if (!list.length && !sig.length) return c.moves;
    const picks = sig.slice(), fresh = x => !picks.some(p => DATA.moves[p].t === DATA.moves[x].t);
    for (const t of DATA.species[looksOf(c)].t) { const m = list.find(x => DATA.moves[x].t === t && fresh(x)); if (m) picks.push(m); }
    const cover = list.find(fresh); if (cover) picks.push(cover);
    const st = picks.some(m => DATA.moves[m].c === 1) ? null : this.STATUS.find(m => m !== 182 && lv.includes(m)); if (st) picks.push(st);   // 방어(182)로 시간을 끌지 않는다
    while (picks.length < 4 && list.some(fresh)) picks.push(list.find(fresh));
    return this.fill(c, picks, list).map(m => (sig.includes(m.id) ? { ...m, sig: true } : m));
  },
  fill(c, picks, list) {
    for (const m of list) { if (picks.length >= 4) break; if (!picks.includes(m)) picks.push(m); }
    return picks.slice(0, 4).map(m => newMove(c, m));
  },
};
