// 능력치와 레벨: 원작 표가 있는 종은 표 그대로, 없는 종·모습은 balance.js 의 convert 로 환산한다
'use strict';

EX.rules.stats = {
  KEYS: ['hp', 'atk', 'def', 'spa', 'spd'],

  // 레벨의 능력치 { hp, atk, def, spa, spd } (상한 적용)
  at(sp, level) {
    const B = EX.data.balance;
    if (level > B.maxLevel) return this._beyond(sp, level);
    const row = this._table(sp)[level], out = {};
    this.KEYS.forEach((k, i) => { out[k] = Math.min(k === 'hp' ? B.maxHp : B.maxStat, row[i]); });
    return out;
  },
  // 끝없는 던전의 Lv100 너머
  _beyond(sp, level) {
    const B = EX.data.balance, Y = B.beyond, from = this._table(sp)[Y.from], top = this._table(sp)[B.maxLevel], out = {};
    this.KEYS.forEach((k, i) => { out[k] = Math.min(k === 'hp' ? Y.maxHp : Y.maxStat, Math.floor(top[i] + (top[i] - from[i]) * (level - B.maxLevel) / (B.maxLevel - Y.from))); });
    return out;
  },
  // 그 레벨이 되는 데 필요한 누적 경험치. balance.js 의 exp.late 부터는 한 레벨에 드는 양이 늘어난다
  // plain: 늘리지 않은 원작의 표 (로그라이크·끝없는 던전. 그 안의 레벨은 밖으로 남지 않는다)
  expFor(sp, level, plain = false) {
    return this.lateExp(sp, level, plain ? 1 : EX.data.balance.exp.late.mul);
  },
  // exp.late 의 레벨부터 mul 배로 늘린 누적 경험치
  lateExp(sp, level, mul) {
    const v = this._plainExp(sp, level), from = EX.data.balance.exp.late.from; if (level <= from) return v;
    const base = this._plainExp(sp, from);
    return base + Math.round((v - base) * mul);
  },
  // 원작의 표. Lv100 너머는 마지막 레벨만큼씩
  _plainExp(sp, level) {
    const t = this._exp(sp), top = EX.data.balance.maxLevel;
    return level <= top ? t[level] : t[top] + (t[top] - t[top - 1]) * (level - top);
  },
  // 쓰러뜨렸을 때 주는 경험치의 바탕 값
  expYield(sp) {
    const own = EX.data.growth.species[sp];
    if (own) return own[0];
    const C = EX.data.balance.convert, Y = C.expYield, s = DATA.species[sp], base = this._baseOf(sp);
    if (base) return Math.max(1, Math.round(this.expYield(base) + (s.x - DATA.species[base].x) * Y.spread / Y.mainSpread));
    return this.convertYield(sp);
  },
  convertYield(sp) {
    const Y = EX.data.balance.convert.expYield, s = DATA.species[sp], g = s.lg ? 1 : 0;
    return Math.max(1, Math.round(Y.mean[g] + this._z(s.x, Y.mainMean[g], Y.mainSpread) * Y.spread));
  },
  isOriginal(sp) { return !!EX.data.growth.species[sp]; },

  _cache: { stat: {}, exp: {} },
  // 메가·지역 모습 등은 원래 종에 얹어 계산한다
  _baseOf(sp) { const f = DATA.species[sp].f; return f ? f[0] : 0; },
  _z(v, mean, spread) {
    const z = (v - mean) / spread, max = EX.data.balance.convert.maxSpread;
    return Math.max(-max, Math.min(max, z));
  },
  // 레벨 1~100 의 능력치 배열 [hp, atk, def, spa, spd] (0번은 빈칸)
  _table(sp) {
    const c = this._cache.stat;
    return c[sp] || (c[sp] = EX.data.growth.species[sp] ? this._original(sp) : this.convert(sp));
  },
  _original(sp) {
    const { species, curves } = EX.data.growth, r = species[sp], out = [null, r.slice(1, 6)];
    for (let lv = 2; lv <= EX.data.balance.maxLevel; lv++) out.push(out[lv - 1].map((v, i) => v + parseInt(curves[r[7 + i]][lv - 2], 36)));
    return out;
  },
  // 환산: 원작 평균 + (본가 종족값이 평균에서 떨어진 정도 × 원작에서 흩어진 폭 × influence). 모습은 원래 종 + 종족값 차이 × 폭
  convert(sp, asForm = true) {
    const B = EX.data.balance, C = B.convert, s = DATA.species[sp], g = s.lg ? 1 : 0;
    const base = asForm ? this._baseOf(sp) : 0, from = base && this._table(base), out = [null];
    for (let lv = 1; lv <= B.maxLevel; lv++) {
      out.push(this.KEYS.map((_, i) => {
        const wide = EX.rules.curve(C.levels, C.spread.map(r => r[i]), lv) * C.influence;
        const v = from ? from[lv][i] + (s.b[i] - DATA.species[base].b[i]) / C.mainSpread[i] * wide
          : EX.rules.curve(C.levels, C.mean[g].map(r => r[i]), lv) + this._z(s.b[i], C.mainMean[g][i], C.mainSpread[i]) * wide;
        return Math.max(1, out[lv - 1] ? out[lv - 1][i] : 0, Math.round(v));   // 레벨이 올라 줄어드는 일은 없게
      }));
    }
    return out;
  },
  _exp(sp) {
    const c = this._cache.exp;
    if (c[sp]) return c[sp];
    const { species, curves } = EX.data.growth, base = this._baseOf(sp);
    if (species[sp]) {
      const out = [0, 0];
      for (const d of curves[species[sp][6]].split(' ')) out.push(out[out.length - 1] + parseInt(d, 36));
      return c[sp] = out;
    }
    if (base) return c[sp] = this._exp(base);   // 모습이 바뀌어도 레벨이 흔들리지 않게 원래 종과 같다
    return c[sp] = this.convertExp(sp);
  },
  convertExp(sp) {
    const C = EX.data.balance.convert, k = C.expScale[DATA.species[sp].lg ? 1 : 0];
    return this._exp(C.expShape).map(v => Math.round(v * k));
  },
};
