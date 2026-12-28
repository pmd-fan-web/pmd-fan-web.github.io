// 배틀 기믹 공통 틀 (표: data/gimmicks.js): 게이지, 쓸 수 있는가, 발동, 남은 턴, 해제. 기믹마다 다른 일은 gimmickfx.js
// c 는 던전의 포켓몬. 쓰는 동안 c.gim = { id, left 남은 턴, … }. 게이지는 탐험대에 하나 run.gauge. g: 던전이 내주는 일 (dungeon.js 의 gimGame)
'use strict';

EX.systems.gimmicks = {
  get: id => EX.data.gimmicks.find(r => r.id === id) || null,
  name: row => L(row.n, row.en),
  num: row => EX.data.balance.gimmick[row.num],
  base: sp => { const f = DATA.species[sp] && DATA.species[sp].f; return f ? f[0] : sp; },

  // 이 포켓몬이 쓸 수 있는 기믹 (지닌 물건, 보스 레쿠쟈는 화룡점정). 없으면 null. worn 인 물건은 보스만 기믹으로 쓰고, 늘 메가진화한 모습인 탐험대원은 다른 기믹도 쓰지 못한다
  of(c) {
    if (alwaysForm(c)) return null;
    const it = c && c.held && ITEMS[c.held];
    const row = it && it.gimmick ? this.get(it.gimmick) : c && c.boss && MEGA_NO_STONE[c.sp] && !c.fixForm && c.moves.some(m => m.id === MEGA_NO_STONE[c.sp]) ? this.get('mega') : null;
    if (!row || (it && it.worn && !c.boss) || (row.bar || []).includes(this.base(c.sp))) return null;
    return EX.systems.gimmickFx[row.effect].has(c, it) ? row : null;
  },
  active: c => (c && c.gim ? EX.systems.gimmicks.get(c.gim.id) : null),

  // ── 게이지 ──
  pct: run => Math.floor((run.gauge || 0) / EX.data.balance.gimmick.gauge.max * 100),
  full: run => (run.gauge || 0) >= EX.data.balance.gimmick.gauge.max,
  fill(run, on = true) { run.gauge = on ? EX.data.balance.gimmick.gauge.max : 0; },
  // 데미지가 오갔다. team: 탐험대의 포켓몬들. 기믹을 쓰는 동안은 차지 않는다
  hurt(run, team, src, c, amt) {
    const kind = team.includes(src) && !team.includes(c) ? 'deal' : team.includes(c) && !team.includes(src) ? 'take' : null;
    if (!kind || !(amt > 0) || team.some(m => m.gim)) return;
    run.gauge = EX.rules.gimmick.add(run.gauge, EX.rules.gimmick.gain(kind, amt / c.maxhp, c.boss) * (1 + EX.systems.skills.mod(kind === 'deal' ? src : c, 'gauge')));
  },

  // ── 발동 ──
  // 쓸 수 없는 까닭: none 기믹이 없다, on 이미 쓰는 중, gauge 게이지가 모자란다, busy 움직일 수 없거나 변신 중, 그 밖은 기믹의 can 이 정한다. 쓸 수 있으면 null
  // 보스는 게이지를 쓰지 않는다
  why(c, g) {
    const row = this.of(c);
    if (!row) return 'none';
    if (c.gim) return 'on';
    if (!c.boss && !this.full(g.run())) return 'gauge';
    if (c.hp <= 0 || c.tf || c.charging || c.rampage || c.recharge || ['slp', 'frz'].includes(c.status)) return 'busy';
    return EX.systems.gimmickFx[row.effect].can(c, g);
  },
  start(c, g, at) {
    if (this.why(c, g)) return false;
    const row = this.of(c);
    if (!c.boss) this.fill(g.run(), false);
    c.gim = { id: row.id, left: this.num(row).turns, at };
    g.show(c, row, at);
    EX.systems.gimmickFx[row.effect].on(c, g, at, row);
    return true;
  },
  // 표의 once: 이어지지 않고 use() 한 번으로 끝난다. shot: 쓸 기술 { move, rule }
  once(c, g, at, shot, use) {
    if (this.why(c, g)) return false;
    const row = this.of(c);
    if (!c.boss) this.fill(g.run(), false);
    c.gim = { id: row.id, at, shot };
    g.show(c, row, at);
    use();
    c.gim = null;
    return true;
  },
  // quiet: 층을 넘어가거나 쓰러질 때처럼 알리지 않는다
  stop(c, g, at, quiet) {
    const row = this.active(c); if (!row) return;
    EX.systems.gimmickFx[row.effect].off(c, g, at, quiet);
  },
  // 한 턴이 지났다. 물건을 바꾸거나 설 수 없는 곳으로 옮겨졌으면 바로 풀린다
  tick(c, g, at) {
    const row = this.active(c); if (!row || c.hp <= 0) return;
    if (this.of(c) !== row || !EX.systems.gimmickFx[row.effect].holds(c, g) || --c.gim.left <= 0) this.stop(c, g, at);
  },

  // ── AI ──
  // 동료: 적이 보이고 (보스이거나, 적이 여럿이거나, 다친 같은 편이 있을 때). 리더가 쓸 기믹이 있으면 양보한다 (바탕 기술이 없는 Z크리스탈은 빼고). 시켜 둔 동료(gimOrder)가 있어도
  allyWants(c, foes, team, g) {
    if (this.why(c, g) || !foes.length || team.some(m => m.gimOrder) || team.some(m => m.player && this.of(m) && this.why(m, g) !== 'move')) return false;
    const A = EX.data.balance.gimmick.ally;
    return foes.some(f => f.boss) || foes.length >= A.foes || team.some(m => m.hp <= m.maxhp * A.hp);
  },
  // 보스: HP 가 정해진 만큼 줄면 한 번. 예고했으면(gimReady) 그 뒤에 회복해도 쓴다
  bossWants(c, g) { return !!c.boss && !c.gimUsed && (c.gimReady != null || c.hp <= c.maxhp * EX.data.balance.gimmick.boss.at) && !this.why(c, g); },

  // ── 데미지와 기술 ──
  mults(att, def) {
    const a = this.active(att), d = this.active(def);
    return [(a && this.num(a).deal) || 1, (d && this.num(d).take) || 1];
  },
  // 자속 배율. 테라스탈하지 않았으면 null
  stab: (c, type, adapt) => (c.gim && c.gim.type ? EX.rules.gimmick.teraStab(type, c.gim.type, c.gim.own, adapt) : null),
  // 쓰는 동안 달라지는 기술: { move, rule } 또는 null (rule 은 MOVE_RULES 대신 쓸 규칙)
  move(c, move, id) { const row = this.active(c), f = row && EX.systems.gimmickFx[row.effect].move; return f ? f.call(EX.systems.gimmickFx[row.effect], c, move, id) : null; },
  // 기록에 남길 HP: 커져 있는 동안의 HP 를 원래 크기로
  ownHp: c => (c.gim && c.gim.hp ? Math.max(1, Math.ceil(c.hp / c.gim.hp)) : c.hp),

  // ── 테라 타입 ──
  // c: 던전의 포켓몬이나 동료의 개체, mon: 던전의 포켓몬이면 그 개체 기록
  teraOf: (c, mon) => c.tera || (mon && mon.tera) || DATA.species[c.sp].t[0],
  // 합류할 때 정해진다. 옛 동료(rng 없음)는 자기 첫 타입
  settle(mon, rng) { if (!mon.tera && DATA.species[mon.sp]) mon.tera = rng ? EX.rules.gimmick.rollTera(DATA.species[mon.sp].t, rng) : DATA.species[mon.sp].t[0]; return mon; },
  teraCost: () => EX.data.balance.gimmick.tera.cost,
  pieces(s) { return EX.systems.stock.count(s, this.get('tera').item); },
  // 창고나 가방의 테라피스를 쓰고 타입을 바꾼다. 바꾸지 못하면 false
  changeTera(s, id, type) {
    const mon = EX.systems.roster.find(s, id), item = this.get('tera').item, cost = this.teraCost();
    if (!mon || mon.tera === type || !DATA.types[type - 1] || this.pieces(s) < cost) return false;
    EX.systems.stock.spend(s, item, cost);
    mon.tera = type;
    return true;
  },
};
