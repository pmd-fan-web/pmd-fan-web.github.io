// 게임이 읽는 기술 표(DATA.moves)를 원작 탐험대 수치로 바꾼다. 본가 수치는 raw 에 남긴다
// 범위(r)와 특수 규칙(MOVE_RULES)은 기존 게임 것을 그대로 쓴다
'use strict';

EX.systems.moveTable = {
  // 이름 → DATA 의 번호 (rules/moves.js 의 표를 뒤집은 것. 맹독은 독과 같은 번호)
  AIL_NO: { ...Object.fromEntries(Object.entries(EX.rules.moves.AIL).map(([no, k]) => [k, +no])), tox: 5 },
  STAT_NO: Object.fromEntries(Object.entries(EX.rules.moves.STAT).map(([no, k]) => [k, +no])),

  // moves: DATA.moves, rules: MOVE_RULES (구르기처럼 원작 방식으로 바꾸는 규칙은 여기서 고친다)
  apply(moves, rules) {
    const M = EX.rules.moves, ids = Object.keys(moves).map(Number);
    const rows = ids.map(id => [id, M.get(id), M.statChange(id), M.ailments(id)]);
    for (const [id, base, change, ails] of rows) {
      const d = moves[id];
      d.raw = { ...d };
      this._numbers(d, id, base, rules[id] || {});
      this._change(d, change);
      this._ailments(d, ails);
      if (base.effect && EX.data.effectKinds[base.effect.kind]) this._effect(d, id, base.effect.kind, rules);
    }
    const roll = EX.data.moveFix.rollout, most = roll.mul.length, more = Math.round((roll.mul[1] - 1) * 100);
    for (const id of roll.moves) {
      rules[id] = { ...rules[id], rollout: true, text: L(`${most}번 이어서 맞히고, 맞을 때마다 데미지가 ${more}%씩 커진다.`, `Hits ${most} times in a row; each hit deals ${more}% more damage.`) };
    }
  },
  // 정해진 효과만 내는 기술: 데미지가 없는 변화 기술로 바꾸고 기존 게임의 규칙과 본가의 딸린 효과(능력 변화, 상태이상, 풀죽음, 회복·흡수·반동)를 뗀다. 설명은 실제 동작으로
  EXTRAS: ['hits', 'crit', 'mul', 'fixed', 'sc', 'scc', 'scMul', 'ss', 'ail', 'ac', 'tox', 'ailPick', 'fl', 'h', 'dr', 'rc'],
  _effect(d, id, kind, rules) {
    for (const k of this.EXTRAS) delete d[k];
    d.c = 1; d.p = 0; d.r = EX.data.effectKinds[kind].self ? 's' : 'f'; d.d = this.effectText(kind);
    rules[id] = { effect: kind };
  },
  effectText(kind) {
    const K = EX.data.effectKinds, T = k => K[k].turns.join('~'), off = L('잠듦·얼음·마비·풀죽음·갇힘이거나 분노·참기 중이면 듣지 않는다.', "Doesn't work while asleep, frozen, paralyzed, flinching, bound, enraged or biding."), hurl = L(`보이는 다른 적이 있으면 그 옆으로 던져 둘 다 ${K.hurl.damage}의 데미지를 입고, 없으면 근처의 빈칸으로 옮긴다. 보스와 다이맥스한 포켓몬은 던지지 못한다.`, `If another foe is in sight, the target lands beside it and both take ${K.hurl.damage} damage; otherwise it is moved to a free tile nearby. Bosses and Dynamaxed Pokémon can't be hurled.`);
    return {
      hurl: L(`앞의 상대를 던진다. ${hurl}`, `Hurls the target in front. ${hurl}`),
      dropItem: L('앞의 상대가 지닌 물건을 바닥에 떨어뜨린다. 데미지는 없다.', "Knocks the target's held item to the floor. Deals no damage."),
      breakWall: L('앞의 벽을 부순다. 대각선으로는 부술 수 없다. 데미지는 없다.', "Smashes the wall in front. Doesn't work diagonally. Deals no damage."),
      rage: L(`${T('rage')}턴 동안 분노 상태가 된다. 상대의 공격에 맞을 때마다 공격 +${K.rage.stage}단계.`, `Enraged for ${T('rage')} turns: Attack +${K.rage.stage} each time a foe's attack hits it.`),
      counter: L(`${T('counter')}턴 동안 반격 상태가 된다. 바로 옆에서 물리 공격을 받으면 받은 데미지를 그대로 돌려준다. ${off}`, `Ready to counter for ${T('counter')} turns: returns all damage from adjacent physical attacks. ${off}`),
      vitalThrow: L(`${T('vitalThrow')}턴 동안, 바로 옆에서 물리 공격을 해 온 상대를 던진다. ${hurl} ${off}`, `For ${T('vitalThrow')} turns, hurls any adjacent foe that hits it with a physical attack. ${hurl} ${off}`),
      sleepless: L('이 층에서 잠들지 않게 된다.', "The user won't fall asleep on this floor."),
      bide: L(`${T('bide')}턴 동안 움직이지 않고 참은 뒤, 그동안 받은 데미지의 ${K.bide.mul}배를 앞의 상대(없으면 옆의 상대)에게 돌려준다. ${K.bide.cap}까지.`, `Bides for ${T('bide')} turns without acting, then deals ${K.bide.mul}× the damage taken to the foe in front (or an adjacent foe), up to ${K.bide.cap}.`),
    }[kind];
  },
  _numbers(d, id, base, rule) {
    const F = EX.data.moveFix, fixed = base.effect && F.fixedKinds.includes(base.effect.kind);
    d.acc = base.acc;
    d.a = base.acc.every(a => a > EX.data.balance.sureHit) ? 0 : Math.round(base.acc.reduce((m, a) => m * Math.min(100, a) / 100, 100));
    d.pp = d.raw.pp === 1 ? 1 : base.pp;   // 스케치
    if (d.c === 1) return;
    d.p = fixed ? base.effect.damage : base.power || EX.rules.moves.scalePower(d.raw.p) || 1;
    d.fixed = fixed ? base.effect.kind : undefined;
    d.crit = fixed ? 0 : base.crit;
    if (F.double.includes(id)) d.mul = F.doubleMul;
    // 난동은 여러 턴에 걸쳐 때리므로 한 턴에는 한 대
    if (base.hits[1] > 1 && !rule.rampage) d.hits = [...base.hits]; else delete d.hits;
  },
  _change(d, change) {
    const sc = Object.entries(change.stage).map(([k, n]) => [this.STAT_NO[k], n]);
    const mul = Object.entries(change.mul).map(([k, m]) => [this.STAT_NO[k], m]);
    if (!sc.length && !mul.length) { if (d.c !== 1) delete d.sc; return; }
    if (sc.length) d.sc = sc; else delete d.sc;
    if (mul.length) d.scMul = mul;
    d.scc = change.chance;
    if (d.c !== 1) d.ss = change.self ? 1 : 0;
  },
  _ailments(d, ails) {
    const own = ails.find(a => a.any || this.AIL_NO[a.kind]), flinch = ails.find(a => a.kind === 'flinch');
    if (flinch) d.fl = flinch.chance; else delete d.fl;
    if (!own) { delete d.ail; return; }
    const kinds = (own.any || [own.kind]).filter(k => this.AIL_NO[k]);
    if (!kinds.length) return;
    d.ail = this.AIL_NO[kinds[0]]; d.ac = own.chance; d.tox = own.kind === 'tox';
    if (own.any) d.ailPick = kinds;
  },
};
