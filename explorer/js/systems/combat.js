// 때리기 한 번: 특성·도구·날씨·필드(기존 게임)를 원작 데미지·명중 공식(EX.rules.damage)의 인자로 옮긴다
'use strict';

EX.systems.combat = {
  rng: () => Math.random(),   // 오늘의 도전은 Math.random 을 갈아 끼우므로 그때그때 부른다
  team: c => !!(c.player || c.ally),

  // 기술의 상성이 특별한가: 프리즈드라이 등, 난기류(비행의 약점이 사라진다)
  special(type, moveId) {
    const own = EX.data.moveFix.matchup[moveId] || {};
    if (weatherRaw() !== 'wind' || !type || EX.rules.types.matchup(type, 3) !== 3) return own;
    return { ...own, cells: { 3: 2, ...own.cells } };
  },

  // 맞을 확률 0~1: 원작의 명중 두 개 × 기존 게임의 배율 (특성, 도구, 안개, 스피드)
  hitRate(att, def, move) {
    const A = abilityOf(att), Dd = defAbility(att, def, move), rule = (typeof MOVE_RULES !== 'undefined' && MOVE_RULES[move.id]) || {};
    const wx = rule.wxAcc && rule.wxAcc[weatherNow()];   // 번개·눈보라 등
    if (move.basic && EX.systems.skills.mod(att, 'sure')) return 1;
    if (wx === 'sure' || !move.a || A.noGuard || Dd.noGuard || (A.prankster && move.c === 1)) return 1;
    const own = move.acc || [100, move.a], acc = wx ? [own[0], wx] : own;
    const X = EX.systems.skillFx, drop = EX.systems.skills.mod(def, 'dodge');
    const accStage = (Dd.unaware ? 0 : (att.stages[7] || 0)) + X.accStage(att), eva = (def.stages[8] || 0) + X.evaStage(def), evaStage = A.unaware || A.ignoreEvasion ? Math.min(0, eva) : eva;
    const base = acc.reduce((m, a, i) => m * EX.rules.damage.hitChance(a, { accStage, evaStage, drop: i === acc.length - 1 ? drop : 0 }) / 100, 1);   // drop 은 한 번만 뺀다
    const own100 = acc.reduce((m, a) => m * Math.min(100, a) / 100, 100), more = masteryOn(att, move).acc;   // 숙련도: 화면에 보이는 명중(두 값의 곱)에 더한다
    return Math.min(1, base * (1 + more / own100) * this._accMul(att, def, move, A, Dd));
  },
  _accMul(att, def, move, A, Dd) {
    let k = (A.accMul || 1) / (A.ignoreEvasion ? 1 : evasionMul(def, Dd)) * speedAccMul(att, def) * (heldOf(att).accMul || 1) * (heldOf(def).foeAcc || 1) * (1 + EX.systems.skills.mod(att, 'hit'));
    if (A.hustle && move.c === 2) k *= 0.8;
    if (Dd.miracle && move.c === 1) k *= 0.5;
    if (Dd.foeAcc) k *= Dd.foeAcc;
    if (weatherNow() === 'fog') k *= weatherRaw() === 'hfog' ? 0.8 : 0.9;   // 짙은 안개 (끝없는 던전 규칙)
    return k;
  },

  // 특성이 막는가 (부유, 방음, 불가사의부적). 막지 않으면 0보다 크다: 불가사의부적에 그냥 공격이 통할 확률
  _through(Dd, move, type, eff) {
    if ((Dd.levitate && type === 5 && move.id !== THOUSAND_ARROWS) || (Dd.immuneFlag && hasFlag(move, Dd.immuneFlag))) return 0;
    if (move.fixed === 'explode' && Dd.blastImmune) return 0;
    if (Dd.wonderGuard && eff <= 1) return move.basic ? WONDER_GUARD_BASIC : 0;
    return 1;
  },
  // 정해진 데미지. 자폭·대폭발은 탐험대에게 지금 HP 의 절반, 불꽃타입은 그 절반 (원작)
  fixedDamage(def, move) {
    if (move.fixed !== 'explode') return move.p;
    const X = EX.data.balance.explode, v = this.team(def) ? Math.ceil(def.hp / X.team) : move.p;
    return Math.max(1, Math.floor(def.types.includes(X.fireType) ? v / X.fire : v));
  },

  // 데미지 식에 넘길 값 { q, eff }. 난수를 쓰지 않는다
  _query(att, def, move) {
    const A = abilityOf(att), Dd = defAbility(att, def, move), type = moveType(att, move), phys = move.c === 2;
    const exposed = !!A.scrappy, special = this.special(type, move.id), eff = EX.rules.types.multiplier(type, def.types, exposed, special);
    const Ha = heldOf(att), tera = EX.systems.gimmicks.stab(att, type, A.adapt), stab = type && (tera || (tera === null && att.types.includes(type)) || A.protean);
    const def0 = def.stages[phys ? 3 : 5] || 0, W = weatherNow();
    const crits = (A.critStage || 0) + (Ha.critStage || 0) + (att.critBoost || 0);
    const q = {
      level: att.lv, atk: phys ? att.atk : att.spa, def: phys ? def.def : def.spd, power: move.p,
      type, atkTypes: stab ? [type] : [], defTypes: def.types, exposed, special, enemy: !this.team(att),
      atkStage: Dd.unaware ? 0 : (att.stages[phys ? 2 : 4] || 0),
      defStage: (A.unaware ? 0 : A.infiltrate ? Math.min(0, def0) : def0) + (W === 'sand' && !phys && def.types.includes(6) ? 2 : 0),
      atkMul: EX.systems.change.mul(att, phys ? 2 : 4), defMul: EX.systems.change.mul(def, phys ? 3 : 5),
      atkRatio: statMul(att, phys ? 'atk' : 'spa'),
      defRatio: statMul(def, phys ? 'def' : 'spd', breaksAbility(att, move)) * (W === 'snow' && phys && def.types.includes(15) ? 1.5 : 1),
      crit: move.crit || 0, critAdd: crits * EX.data.balance.critStage, critMul: A.sniper ? 2.25 : undefined,
      noCrit: !!Dd.noCrit, sureCrit: !!(A.merciless && def.status === 'psn') || move.crit >= 100,
      stabMul: (tera || (A.adapt ? 2 : EX.data.balance.damage.stab)) * (att.types.includes(type) && Ha.stabMul || 1),
      burned: att.status === 'brn' && !A.guts, moveMul: move.mul || 1,
      mults: this._mults(att, def, move, type, eff, A, Dd, Ha),
    };
    return { q: EX.systems.skillFx.tune(q, att, def, move, eff), eff };
  },
  _mults(att, def, move, type, eff, A, Dd, Ha) {
    const phys = move.c === 2, W = A.megaSol ? 'sun' : weatherNow();   // 메가솔라: 자기 기술은 늘 쾌청처럼
    const m = [powerMul(att, def, move, type, A), guardMul(def, Dd, move, type, eff), (phys ? Ha.physMul : Ha.specMul) || 1, (Ha.typeMul && Ha.typeMul[type]) || 1];
    m.push(1 + masteryOn(att, move).pow);   // 숙련도
    if (Ha.lifeOrb) m.push(1.3);
    if (Ha.seBoost && eff > 1) m.push(Ha.seBoost);
    if (A.neuroforce && eff > 1) m.push(1.25);   // 브레인포스
    if (A.tinted && eff < 1) m.push(2);
    if (W === 'sun' && (type === 10 || type === 11)) m.push(type === 10 || move.id === 876 ? 1.5 : 0.5);   // 하이드로스팀은 쾌청에서 오히려 세다
    if (W === 'rain' && (type === 10 || type === 11)) m.push(type === 11 ? 1.5 : 0.5);
    if (phys ? def.reflectT : def.screenT) m.push(0.5);
    m.push(...EX.systems.gimmicks.mults(att, def));   // 배틀 기믹
    if (!att.player && def.player && (def.partners === 0 || def.partners === -1)) m.push(SOLO_DMG_MUL);   // 혼자 탐험 보정. -1: 청정의 탑
    return m.filter(v => v !== 1);
  },

  // 실제 한 대 (명중 판정 포함) { miss } 또는 { hit, dmg, eff, crit }. eff 0 은 통하지 않음
  hit(att, def, move) {
    const rng = this.rng;
    if (rng() >= this.hitRate(att, def, move)) return { miss: true };
    if (move.c === 1) return { hit: true, dmg: 0, eff: 1 };
    const { q, eff } = this._query(att, def, move);
    if (rng() >= this._through(defAbility(att, def, move), move, q.type, move.fixed ? 1 : eff)) return { hit: true, dmg: 0, eff: 0 };
    if (move.fixed) return { hit: true, dmg: this.fixedDamage(def, move), eff: 1, crit: false };
    const r = EX.rules.damage.calc(q, rng);
    return { hit: true, dmg: Math.max(1, r.dmg), eff, crit: r.crit };
  },

  // 자동 전투와 동료·적 AI 가 기술을 견주는 점수: 예상 데미지 (명중률과 타수 포함). 통하지 않으면 0
  score(att, def, move) {
    if (!move || move.c === 1) return 0;
    const Dd = defAbility(att, def, move), { q, eff } = this._query(att, def, move);
    if (WX_BLOCK[weatherRaw()] === q.type && q.type) return 0;   // 아주 강한 햇살의 물 기술, 강한 비의 불꽃 기술은 실패한다
    if (Dd.absorb && Dd.absorb.t === q.type) return 0;
    const through = this._through(Dd, move, q.type, move.fixed ? 1 : eff), rate = through * this.hitRate(att, def, move);
    if (!rate) return 0;
    if (move.fixed) return this.fixedDamage(def, move) * rate;
    const hits = move.hits && abilityOf(att).skillLink ? move.hits[1] : EX.rules.moves.avgHits(move.hits);
    return EX.rules.damage.calc({ ...q, noCrit: true }, () => 0.5).dmg * hits * rate;
  },

  // 던지는 가시: 위력이 있는 타입 없는 물리 공격
  thrown(user, target, power) {
    return this.hit(user, target, { t: 0, p: power, a: 0, c: 2, crit: 0 }).dmg;
  },
};
