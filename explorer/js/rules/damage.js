// 데미지·급소·명중 (원작 CalcDamage · CalcTypeBasedDamageEffects · MoveHitCheck 의 순서와 반올림을 따른다)
// 특성·도구·날씨·상태의 효과는 여기서 판정하지 않는다. 부르는 쪽이 배율·단계·더하기로 넘긴다
'use strict';

EX.rules.damage = {
  // 고정소수점: 능력치는 256 = 1, 데미지는 65536 = 1. 0에서 먼 쪽으로 반올림한다
  _round(v) { return Math.sign(v) * Math.floor(Math.abs(v) + 0.5); },
  _mul8(a, b) { return this._round(a * b / 256); },
  _mul16(a, b) { return this._round(a * b / 65536); },

  // 능력 변화 -10~+10 의 배율 (256 = 1배). kind: atk, def, acc, accFemale, eva, evaFemale
  stage(kind, n) {
    const S = EX.data.balance.stage, t = S[kind];
    return t[Math.max(0, Math.min(t.length - 1, n + S.zero))];
  },
  // 단계와 배율을 곱한 능력치. mul: 단계와 따로 쌓이는 배율 (1 = 그대로)
  _stat(v, kind, stage, mul) {
    return Math.floor(this._mul8(this._mul8(v * 256, this.stage(kind, stage)), Math.trunc(mul * 256)) / 256);
  },

  // 배율을 곱하기 전의 데미지 (65536 = 1). atk·def 는 단계 적용이 끝난 값, power 도 256 = 1 로 단계가 적용된 값
  _base(level, atk, def, power8, enemy) {
    const D = EX.data.balance.damage, one = 65536;
    const flv = level * one + this._round((atk - def) * one / D.gap);
    const at = power8 * 256 + atk * one;
    const arg = Math.max(1, Math.min(D.lnMax, this._round((flv + D.shift * one) * D.lnArg / one)));
    const ln = Math.floor(Math.log(arg) * 4096) * 16;
    let v = this._mul16(def * one, D.def * 256) + this._mul16(at, D.at * 256) + this._mul16(ln, D.ln * 256) + D.base * 256;
    if (enemy) v = Math.trunc(v * 256 / D.enemy);
    return Math.max(D.min * one, Math.min(D.max * one, v));
  },

  /* 데미지 한 번. 넘기는 값 (없으면 기본값)
     level, atk, def, power, type, atkTypes, defTypes   공격·방어는 물리/특수를 고른 뒤의 능력치
     enemy      때리는 쪽이 적인가 (데미지가 줄어든다)
     female     때리는 쪽이 암컷인가 (급소율)
     atkStage, defStage                  능력 변화 -10~+10
     atkMul, defMul                      단계와 따로 쌓이는 능력치 배율 (위력에는 atkMul 만 걸린다)
     atkAdd, defAdd                      도구가 더하는 능력치
     atkRatio, defRatio                  특성이 곱하는 능력치 배율 (의욕, 근성 등)
     matchup    상성 칸의 배율 표 (없으면 원작 기본)
     crit       급소율 %, critAdd 더하는 급소율, critMin 급소율의 하한, sureCrit, noCrit, critMul 급소 배율
     stabMul    자속 배율, burned 화상, exposed 고스트 무효 풀림, special 기술이 바꾸는 상성 (types.against)
     mults      특성·도구·날씨·벽이 곱하는 배율 목록, moveMul 기술 자체의 배율
     반환 { dmg, crit, sum } sum: 상성 판정 0 무효, 1 별로, 2 보통, 3 굉장 */
  calc(q, rng) {
    const D = EX.data.balance.damage;
    const { atkStage = 0, defStage = 0, atkMul = 1, defMul = 1, atkAdd = 0, defAdd = 0, atkRatio = 1, defRatio = 1 } = q;
    const atk = Math.max(0, Math.min(D.maxAtk, Math.trunc((this._stat(q.atk, 'atk', atkStage, atkMul) + atkAdd) * atkRatio)));
    const def = Math.trunc((this._stat(q.def, 'def', defStage, defMul) + defAdd) * defRatio);
    const power8 = this._mul8(this._mul8(q.power * 256, this.stage('atk', atkStage)), Math.trunc(atkMul * 256));
    const base = this._base(q.level, atk, def, power8, q.enemy);

    const m = this._multiplier(q), crit = this.rollCrit(q, rng);
    let mul = m.mul;
    if (crit) mul = this._mul16(mul, (q.critMul || D.crit) * 65536);
    let v = this._mul16(base, mul);
    v = this._mul16(v, Math.trunc((q.moveMul === undefined ? 1 : q.moveMul) * 256) * 256);
    v = this._mul16(v, D.spread[0] + EX.rules.randInt(rng, D.spread[1]));
    const dmg = this._round(v / 65536);
    return { dmg, crit: crit && dmg > 0, sum: m.sum };
  },
  // 상성·화상·자속과 넘겨받은 배율을 곱한다 (65536 = 1배)
  _multiplier(q) {
    const D = EX.data.balance.damage, t = EX.rules.types.against(q.type, q.defTypes, q.exposed, q.special, q.matchup);
    let mul = 65536;
    for (const v of t.mults) mul = this._mul16(mul, v * 256);
    if (q.burned) mul = this._mul16(mul, D.burn * 256);
    if (q.type && q.atkTypes.includes(q.type)) mul = this._mul16(mul, (q.stabMul || D.stab) * 65536);
    for (const v of q.mults || []) mul = this._mul16(mul, Math.round(v * 65536));
    return { mul, sum: t.sum };
  },
  // 급소율 %: 원작은 암컷이 아니면 기술의 급소율이 1.5배, 더하기는 그 뒤에 붙는다
  critChance({ crit = 0, female = false, critAdd = 0, critMin = 0 }) {
    return Math.max(critMin, (female ? crit : Math.floor(crit * EX.data.balance.crit.notFemale)) + critAdd);
  },
  rollCrit(q, rng) {
    if (q.noCrit) return false;
    const r = EX.rules.randInt(rng, 100);
    return q.sureCrit || r < this.critChance(q);
  },

  // 명중 % (한 번 굴릴 때). accStage·evaStage 는 -10~+10, drop 은 상대 도구·IQ 가 빼는 명중
  hitChance(acc, { accStage = 0, evaStage = 0, female = false, targetFemale = false, drop = 0 } = {}) {
    if (acc > EX.data.balance.sureHit) return 100;
    const a = Math.floor((acc - drop) * this.stage(female ? 'accFemale' : 'acc', accStage) / 256);
    return Math.max(0, Math.floor(a * this.stage(targetFemale ? 'evaFemale' : 'eva', evaStage) / 256));
  },
  // 기술이 맞는가: 명중 두 개를 따로 굴려 둘 다 넘어야 한다
  hits(move, q, rng) {
    return move.acc.every(a => {
      const r = EX.rules.randInt(rng, 100);
      return r < this.hitChance(a, q);
    });
  },
};
