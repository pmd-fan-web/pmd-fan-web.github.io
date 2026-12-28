// 재능과 특훈. 개체의 mon.talents = [{ id 재능과 등급 ('power2') }], 칸은 최대 네 개
// 효과는 스킬 공통 틀(skills.js)이 처리한다: 표(data/talents.js)의 한 줄을 등급마다 스킬 한 줄로 바꾸어 넘긴다
// 특훈의 난수는 세이브의 씨앗(s.talentSeed)과 포켓몬·재료·칸·등급 고정 여부마다 센 횟수(s.talentUses)로 정해진다: 다시 불러와 뽑아도 같은 결과가 나오고, 다른 재료·다른 포켓몬·다른 칸으로 미리 볼 수 없다. 첫 인자 s 는 세이브
'use strict';

EX.systems.talents = {
  B: () => EX.data.balance.talent,
  // 스킬 한 줄: kind 표의 id, grade 0~3
  rows() {
    const fill = (t, v) => t.replace('{v}', v).replace('{hp}', this.B().pinchHp * 100);
    return this._rows || (this._rows = EX.data.talents.flatMap(t => this.B().values[t.id].flatMap((v, grade) => (v === null ? [] : [{
      id: t.id + (grade + 1), from: 'talent', kind: t.id, grade, n: t.n, en: t.en, d: fill(t.d, v), de: fill(t.de, v), lock: true,
      ...(t.mod ? { mod: { [t.mod]: v * t.unit } } : { at: t.at, run: t.run, p: { chance: v } }),
    }]))));
  },
  get(id) { return this.rows().find(r => r.id === id) || null; },
  of: mon => ((mon && mon.talents) || []).map(t => EX.systems.talents.get(t.id)).filter(Boolean),
  has: (mon, row) => ((mon && mon.talents) || []).some(t => t.id === row.id),

  // ── 뽑기 ──
  // 등급 비중대로 하나. kinds: 다른 칸에 있는 재능(같은 재능은 한 칸만), not: 지금 그 칸의 id
  pick(weights, kinds, not, rng) { return this.pickIn(EX.rules.talent.index(weights, rng), kinds, not, rng); },
  // 정해진 등급에서 하나
  pickIn(grade, kinds, not, rng) {
    const list = this.rows().filter(r => r.grade === grade && !kinds.includes(r.kind) && r.id !== not);
    return list[EX.rules.randInt(rng, list.length)];
  },
  // 레벨 lv 에서 합류하는 포켓몬의 재능. count: 칸 수가 정해져 있으면
  roll(lv, rng, count) {
    const B = this.B(), R = EX.rules.talent, n = count || B.joinFrom + R.index(R.weights(B.joinCount, lv), rng), weights = R.weights(B.joinGrade, lv), out = [];
    for (let k = 0; k < n; k++) out.push(this.pick(weights, out.map(r => r.kind), null, rng));
    return out.map(r => ({ id: r.id }));
  },
  // 재능이 없으면 붙인다
  settle(mon, rng) {
    mon.talents = (mon.talents || []).filter(t => this.get(t.id)).map(t => ({ id: t.id }));
    if (!mon.talents.length) mon.talents = this.roll(mon.lv, rng);
    return mon;
  },
  // 옛 세이브의 동료: 그 동료의 기록에서 난수를 만들어, 저장하기 전에 몇 번을 불러와도 같은 재능이 붙는다
  settleOld(mon) { return this.settle(mon, EX.rules.talent.stream(EX.rules.talent.hash([mon.sp, mon.lv, mon.exp, mon.ability].join())).rng); },
  // 불러온 세이브를 맞춘다
  fix(s) {
    for (const mon of EX.systems.roster.all(s)) this.settleOld(mon);
    if (!Number.isInteger(s.talentSeed)) s.talentSeed = EX.rules.talent.hash(['seed', s.starter, s.monSeq, s.savedAt || 0].join());
  },
  newSeed: () => Math.floor(Math.random() * 4294967296),

  high: row => row.grade >= EX.data.balance.talent.high,

  // ── 특훈 ──
  materials: () => EX.data.talentMats.map(m => m.id),
  own: (s, id) => EX.systems.stock.count(s, id),
  // 빈 칸은 앞에서부터 찬다: 어느 빈 칸을 골라도 첫 빈 칸이다 (칸을 바꾸어 결과를 고를 수 없게)
  spot: (mon, i) => Math.min(i, mon.talents.length),
  // 고른 칸의 지금 줄 (빈 칸이면 null)
  at(mon, i) { const t = mon.talents[this.spot(mon, i)]; return t ? this.get(t.id) : null; },
  // 비용은 고른 칸의 지금 등급이 높을수록 비싸다. lock: 등급 고정 (재능만 다시 뽑는다)이면 lockCost 배
  cost(mon, i, lock) { const row = this.at(mon, i); return this.B().cost[row ? row.grade + 1 : 0] * (lock && row ? this.B().lockCost : 1); },
  // 등급을 고정할 수 있는가: 재능이 있는 칸만
  canLock(mon, i) { return !!this.at(mon, i); },
  // 할 수 없는 까닭: slot 없는 칸, empty 빈 칸은 등급을 고정할 수 없다, item 재료가 모자란다. 할 수 있으면 null
  why(s, mon, mat, i, lock) {
    if (!Number.isInteger(i) || i < 0 || i >= this.B().slots) return 'slot';
    if (lock && !this.canLock(mon, i)) return 'empty';
    return this.own(s, mat) < this.cost(mon, i, lock) ? 'item' : null;
  },
  // 재료를 내고 고른 칸을 채우거나 다시 뽑는다. lock: 지금 등급 그대로 재능만. { i 칸, was 전의 줄, row 새 줄 }, 못 하면 null
  train(s, id, mat, slot, lock) {
    const mon = EX.systems.roster.find(s, id), weights = this.B().train[mat]; if (!mon || !weights || this.why(s, mon, mat, slot, lock)) return null;
    EX.systems.stock.spend(s, mat, this.cost(mon, slot, lock));
    const i = this.spot(mon, slot), was = this.at(mon, i), uses = s.talentUses || (s.talentUses = {}), key = `${mon.id}|${mat}|${i}${lock ? '|lock' : ''}`, n = uses[key] || 0;
    const dice = EX.rules.talent.stream(EX.rules.talent.hash([s.talentSeed, key, n].join())), others = mon.talents.filter((_, k) => k !== i).map(t => this.get(t.id).kind);
    const row = lock ? this.pickIn(was.grade, others, was.id, dice.rng) : this.pick(weights, others, was && was.id, dice.rng);
    mon.talents[i] = { id: row.id };
    uses[key] = n + 1;
    return { i, was, row };
  },

  // ── 재료가 나오는 곳 ──
  deep: (s, lv) => EX.systems.partner.ended(s) && lv >= EX.data.balance.talent.drop.minLv,
  // where: balance.js 의 talent.drop 의 이름 (floor 바닥, boss 중간 보스, last 최종 보스, mail 의뢰, star 우대 의뢰). { id, n } 또는 null
  drop(s, where, lv, rng) {
    const got = this.deep(s, lv) && this.B().drop[where].find(d => d.chance === undefined || rng() < d.chance);
    return got ? { id: got.id, n: got.n } : null;
  },
};
