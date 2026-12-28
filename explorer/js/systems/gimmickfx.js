// 배틀 기믹마다 다른 일 (표의 effect 이름 하나 = 묶음 하나)
//   has 이 물건으로 쓸 수 있는 종인가 · can 지금 쓸 수 없는 까닭 (없으면 null) · on 발동 · off 해제 · holds 계속 쓸 수 있는가 · move 달라지는 기술
'use strict';

EX.systems.gimmickFx = {
  form: {
    target: (c, it) => (it && it.gimmick ? it.formTo : formsOfKind(c.sp, 'mega')[0]),
    has(c, it) { const to = this.target(c, it); return !!to && DATA.species[to].f[0] === c.sp; },
    can: () => null,
    holds: () => true,
    on(c, g, at) { c.gim.form = this.target(c, ITEMS[c.held]); g.form(c, at); g.enter(c, at); },
    off(c, g, at, quiet) { c.gim = null; if (quiet) setForm(c, wantedForm(c)); else g.form(c, at); g.weather(c, at); },
  },

  tera: {
    has: () => true, can: () => null, holds: () => true,
    on(c, g, at) {
      Object.assign(c.gim, { type: EX.systems.gimmicks.teraOf(c, g.mon(c)), own: c.types.slice() });
      c.types = [c.gim.type];
      g.say(c, L(`${jo(g.nm(c), '은')} ${typeName(c.gim.type)} 타입으로 테라스탈했다!`, `${g.nm(c)} Terastallized into the ${typeName(c.gim.type)} type!`), at);
    },
    off(c, g, at, quiet) {
      c.types = c.gim.own; c.gim = null;
      if (!quiet) g.say(c, L(`${g.nm(c)}의 테라스탈이 풀렸다.`, `${g.nm(c)} is no longer Terastallized.`), at);
    },
    // 테라 타입의 약한 기술은 위력이 올라가고, 테라버스트는 테라 타입이 된다 (본가 규칙)
    move(c, move, id) {
      const T = EX.data.balance.gimmick.tera, floor = EX.rules.moves.scalePower(T.floor);
      let m = move;
      if (id === T.blast) m = { ...m, t: c.gim.type, c: c.atk > c.spa ? 2 : 3 };
      if (!m.basic && m.c !== 1 && !m.fixed && !m.hits && m.p > 0 && m.p < floor && moveType(c, m) === c.gim.type) m = { ...m, p: floor };
      return m === move ? null : { move: m, rule: null };
    },
  },

  dmax: {
    has: () => true,
    can: (c, g) => (g.room(c, EX.data.balance.gimmick.dmax.size) ? null : 'room'),
    holds: (c, g) => g.fits(c),
    on(c, g, at) {
      const D = EX.data.balance.gimmick.dmax;
      g.push(c, g.room(c, D.size), at);
      c.big = D.size; this._hp(c, D.hp);
      g.say(c, L(`${jo(g.nm(c), '은')} 다이맥스했다!`, `${g.nm(c)} Dynamaxed!`), at);
    },
    off(c, g, at, quiet) {
      this._hp(c, 0); c.big = 0; c.gim = null;
      if (!quiet) g.say(c, L(`${jo(g.nm(c), '은')} 원래 크기로 돌아왔다.`, `${g.nm(c)} returned to its original size.`), at);
    },
    // 최대 HP 와 함께 지금 HP 도 같은 비율로
    _hp(c, mul) { const r = c.hp / c.maxhp; c.gim.hp = mul; recalc(c); if (c.hp > 0) c.hp = Math.max(1, Math.min(c.maxhp, Math.ceil(c.maxhp * r))); },
    // 공격 기술은 타입마다 정해진 다이맥스 기술, 변화 기술은 다이월. 범위는 원래 기술 그대로
    move(c, move, id) {
      if (move.basic) return null;
      const T = EX.data.maxMoves, G = EX.data.balance.gimmick.dmax, name = r => L(r.n, r.en);
      if (move.c === 1) return { move: { ...move, n: name(T.guard), r: 's', p: 0, a: 0, h: 0, ail: undefined, sc: undefined, scMul: undefined }, rule: MOVE_RULES[G.guard] };
      const t = moveType(c, move), plain = T[t] || T[1], row = this.gmax(c.sp, t) || plain, raw = EX.rules.moves.mainline(id);
      const p = Math.max(row.power ? EX.rules.moves.scalePower(row.power) : EX.rules.gimmick.maxPower(raw.p * EX.rules.moves.avgHits(raw.hits), plain.weak), Math.ceil(EX.systems.gimmickFx.ownPower(move, id) * G.atLeast));
      return EX.systems.gimmickFx.big(move, id, { n: name(row), t, p, max: row, fx: row.fx, breaks: row.breaks, through: row.through });
    },
    // 그 종의 거다이맥스 기술 (타입이 다르거나 대상이 아니면 undefined)
    gmax: (sp, t) => EX.data.gmaxMoves.find(r => r.sp === +sp && r.t === t),
  },

  // Z기술. 바탕 기술을 골라 한 번 쓴다 (js/dungeon/oneshot.js). 지닌 크리스탈의 줄은 ITEMS 의 z
  z: {
    has: (c, it) => !it.z.sp || it.z.sp.includes(EX.systems.gimmicks.base(c.sp)),
    can(c) { return this.slots(c).length ? null : 'move'; },
    off(c) { c.gim = null; },
    // 바탕이 될 수 있는 기술 칸: 크리스탈의 타입인 공격 기술, PP 가 남은 것
    slots(c) {
      const z = ITEMS[c.held].z;
      return c.moves.map((m, i) => i).filter(i => { const { id, pp } = c.moves[i], m = DATA.moves[id]; return pp > 0 && m && m.c !== 1 && (z.base ? id === z.base : m.t === z.t); });
    },
    // 바탕 기술 → 쓸 기술. 범위는 그대로, 반드시 맞고, 접촉하지 않고, 추가 효과는 없다. 타입은 특성으로 바뀌지 않는다 (본가 규칙)
    shot(c, move, id) {
      const z = ITEMS[c.held].z, raw = EX.rules.moves.mainline(id), own = move.fixed ? 0 : EX.systems.gimmickFx.ownPower(move, id);
      const p = Math.max(EX.rules.gimmick.zPower(id, raw.p, raw.hits), Math.ceil(own * EX.data.balance.gimmick.z.atLeast)), out = EX.systems.gimmickFx.big(move, id, { n: L(...z.move), t: z.t, p, keepType: true });
      return { ...out, rule: { ...out.rule, reach: (MOVE_RULES[id] || {}).reach } };
    },
    move: c => c.gim.shot,
  },

  // 원래 기술이 한 턴에 내는 위력 (연속기, 2배 기술. 모으는 기술의 2배는 두 턴 몫이라 뺀다)
  ownPower: (move, id) => (move.p || 0) * EX.rules.moves.avgHits(move.hits) * ((MOVE_RULES[id] || {}).charge ? 1 : move.mul || 1),
  // 기믹으로 커진 기술: 반드시 맞는 한 번, 접촉과 추가 효과가 없고, 바탕 기술의 숙련도가 데미지에 붙지 않는다 (big). 범위와 분류는 원래 기술 그대로
  big(move, id, own) {
    const was = MOVE_RULES[id] || {}, sure = EX.data.balance.sureAcc;
    return {
      move: { ...move, big: true, fg: undefined, acc: [sure, sure], a: 0, mul: 1, fixed: undefined, hits: undefined, dr: 0, ail: undefined, fl: 0, sc: undefined, scMul: undefined, ...own },
      rule: { pierce: was.pierce, wide: was.wide },
    };
  },

  // 다이맥스·거다이맥스 기술이 맞은 뒤 (줄의 뜻: data/gimmicks.js)
  afterMax(c, row, hit, g, at, rng = Math.random) {
    if (row.chance && rng() * 100 >= row.chance) return;
    if (row.wx) g.setWeather(row.wx, c, at);
    if (row.field) g.setTerrain(row.field, c, at);
    if (row.up) for (const m of g.side(c)) g.statChange(m, row.up, 1, at, c);
    if (row.calm) g.calm(at);
    if (row.heal || row.cure || row.screen || row.crit) for (const m of g.side(c)) {
      if (row.heal) g.heal(m, row.heal, at);
      if (row.cure) g.cure(m, at);
      if (row.screen) g.screen(m, row.screen, at);
      if (row.crit) g.focus(m, row.crit, at);
    }
    for (const t of hit) if (t.hp > 0) {
      if (row.down) g.statChange(t, row.down, -(row.by || 1), at, c);
      if (row.ail) g.inflict(t, row.ail[EX.rules.randInt(rng, row.ail.length)], at, false, c);
      for (const k of ['bind', 'seed', 'yawn', 'taunt', 'unwall']) if (row[k]) g[k](t, c, at, L(row.n, row.en));
      if (row.pp) g.drainPP(t, row.pp, at);
    }
  },
};
