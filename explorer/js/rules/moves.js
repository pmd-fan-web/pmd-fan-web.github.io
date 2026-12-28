// 기술 수치: 원작 표(skymoves.js)가 있으면 그대로, 없으면 본가 수치에서 환산한다
'use strict';

EX.rules.moves = {
  // { power, acc: [명중1, 명중2], pp, crit(%), hits: [최소, 최대], type, cat(1 변화, 2 물리, 3 특수), original, effect }
  // effect: 데미지 식 대신 쓰는 정해진 효과 (effectmoves.js), 없으면 null
  get(id) {
    const d = this.mainline(id), s = EX.data.skyMoves[id], more = { type: d.t, cat: d.c, original: this.isOriginal(id), effect: EX.data.effectMoves[id] || null };
    if (!s) return { ...this.convert(d), ...more };
    return { power: s[0], acc: [s[1], s[2]], pp: s[3], crit: s[4], hits: s[5] ? [s[5], s[5]] : [...EX.data.balance.randomHits], ...more };
  },
  // 본가 수치. 게임이 DATA 를 원작 값으로 바꾼 뒤에는 raw 에 남겨 둔 것 (systems/movetable.js)
  mainline(id) { const d = DATA.moves[id]; return d.raw || d; },
  // 본가 위력 → 원작 자릿수의 위력
  scalePower(p, multi = false) { const P = EX.data.balance.convert.power; return p > 1 ? Math.max(1, Math.round(P.a * p ** P.b * (multi ? P.multi : 1))) : p; },
  // 원작 자릿수의 위력 → 본가 자릿수 (scalePower 를 거꾸로, 5 단위)
  unscale(p) { const P = EX.data.balance.convert.power; return p > 1 ? Math.max(5, Math.round((p / P.a) ** (1 / P.b) / 5) * 5) : p; },
  // 화면에 적는 위력: 본가 값. 계산은 원작 자릿수(m.p)로 한다. 고정 데미지는 그 데미지, 본가 수치가 없는 것(일반 공격, Z기술·다이맥스 기술)은 거꾸로 환산한 값
  shown(m) { return !m.p ? 0 : m.fixed ? m.p : m.raw && !m.big ? (m.raw.p > 1 ? m.raw.p : 0) : this.unscale(m.p); },
  isOriginal(id) { return !!EX.data.skyMoves[id]; },
  // 기술의 능력 변화 { stage, mul, chance(%), self }. self: 공격 기술이 쓴 포켓몬 자신을 바꾸는가
  // 원작에 없는 기술은 본가 단계를 따르되 속도·명중·회피는 slowStage 까지, 공격 기술의 확률은 원작 자릿수로 옮긴다
  statChange(id) {
    const own = EX.data.statMoves[id], d = this.mainline(id), C = EX.data.balance.convert, stage = {};
    if (own) return { stage: { ...own.stage }, mul: { ...own.mul }, chance: own.chance || 100, self: !!own.self };
    const side = C.sideStat[id] || d, attack = d.c !== 1;
    for (const [k, n] of side.sc || []) {
      const name = this.STAT[k], max = C.slowStage[name] || Infinity;
      stage[name] = Math.sign(n) * Math.min(max, Math.abs(n));
    }
    const chance = attack && side.sc ? Math.round(EX.rules.curve(C.sideChance.map(r => r[0]), C.sideChance.map(r => r[1]), d.scc)) : 100;
    // 공격 기술이 올리는 능력은 언제나 자신의 것이다
    return { stage, mul: {}, chance, self: attack && (!!side.ss || Object.values(stage).some(n => n > 0)) };
  },
  // 자신의 능력을 내리는 공격 기술(용성군 등)은 연달아 써도 그 기술이 내리는 만큼에서 멈춘다. 이미 더 낮으면 그대로
  // now: 지금 단계, n: statChange 의 단계 → 새 단계
  selfStage(now, n) { return n < 0 ? Math.min(now, Math.max(n, now + n)) : now + n; },
  // 거는 상태이상 [{ kind 또는 any, chance(%) }]. 공격 기술은 데미지를 준 뒤 한 대마다 굴린다
  ailments(id) {
    const own = EX.data.ailMoves[id], d = this.mainline(id);
    if (own) return own.map(a => ({ ...a, chance: EX.data.balance.ailFix[id] || a.chance }));
    const C = EX.data.balance.convert.ailChance, out = [];
    const rate = v => (d.c === 1 ? 100 : Math.round(EX.rules.curve(C.map(r => r[0]), C.map(r => r[1]), v)));
    if (d.ail) out.push({ kind: this.AIL[d.ail], chance: rate(d.ac) });
    if (d.fl) out.push({ kind: 'flinch', chance: rate(d.fl) });
    return out;
  },
  avgHits: hits => (hits ? (hits[0] + hits[1]) / 2 : 1),   // 여러 번 때리는 기술의 평균 타수
  AIL: { 1: 'par', 2: 'slp', 3: 'frz', 4: 'brn', 5: 'psn', 6: 'cnf' },   // DATA 의 상태이상 번호
  STAT: { 2: 'atk', 3: 'def', 4: 'spa', 5: 'spd', 6: 'spe', 7: 'acc', 8: 'eva' },   // DATA 의 능력 번호
  // 본가 수치 d { p, a, pp, c, hits, cr } → 원작 자릿수
  convert(d) {
    const B = EX.data.balance, C = B.convert, kind = d.c === 1 ? 'status' : 'attack';
    const read = (t, x) => Math.round(EX.rules.curve(t.map(r => r[0]), t.map(r => r[1]), x));
    const sure = B.sureAcc;
    const cr = d.cr || 0, total = d.p * this.avgHits(d.hits);
    const acc = Math.min(read(C.acc[kind], d.a), kind === 'attack' ? read(C.accByPower, total) : B.sureHit);
    return {
      // 본가 위력 0·1 은 효과가 따로 있는 기술이라 그대로 둔다
      power: this.scalePower(d.p, !!d.hits),
      acc: d.a ? [C.acc1, acc] : [sure, sure],
      pp: read(C.pp[kind], d.pp),
      crit: d.c === 1 ? 0 : cr >= C.crit.alwaysFrom ? C.crit.always : cr ? C.crit.high : C.crit.base,
      hits: d.hits ? [...d.hits] : [1, 1],
    };
  },
  rollHits(move, rng) { return EX.rules.randInt(rng, move.hits[1] - move.hits[0] + 1) + move.hits[0]; },
};
