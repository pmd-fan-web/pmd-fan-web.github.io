// 스킬의 효과. RUN 은 표(data/skills.js)의 run 이름마다 함수 하나 (g 던전이 내주는 일, c 스킬을 가진 쪽, x 그 일의 값, p 표의 값, row 표의 줄)
// 나머지는 늘 듣는 값(mod)을 데미지·명중 식과 동료의 행동에 옮긴다
'use strict';

EX.systems.skillFx = {
  roll: (g, percent) => g.rng() * 100 < percent,
  low: c => c.hp > 0 && c.hp <= c.maxhp * EX.data.balance.iq.lowHp,   // IQ 스킬의 위기 (대신 맞기, 위기의 순간)
  near: (a, b, r = 1) => EX.rules.body.gap(a, b) <= r,
  say: (g, c, row, ko, en, at) => g.log(`[${EX.systems.skills.name(row)}] ${L(ko, en)}`, at),
  // 쓰러질 데미지를 확률로 HP 1 로 버틴다 (x.amt 를 고친다)
  hangOn(g, c, x, chance, row) {
    if (c.hp <= 1 || x.amt < c.hp || !this.roll(g, chance)) return;
    x.amt = c.hp - 1; this.say(g, c, row, `${jo(g.nm(c), '은')} 쓰러지지 않고 버텼다!`, `${g.nm(c)} hung on!`, x.at);
  },

  RUN: {
    // ── 층에 들어섰다
    stairs(g, c, x, p, row) { if (g.showStairs()) EX.systems.skillFx.say(g, c, row, '계단의 위치를 알았다!', 'The stairs were located!'); },
    layout(g, c, x, p, row) { if (g.showLayout()) EX.systems.skillFx.say(g, c, row, '층의 길을 모두 알았다!', 'The floor layout was revealed!'); },
    sniff(g, c, x, p, row) { if (x.sniffed) return; x.sniffed = true; EX.systems.skillFx.say(g, c, row, `이 층에 떨어진 물건: ${g.itemCount()}개`, `Items on this floor: ${g.itemCount()}`); },
    breathe(g, c, x, p) {
      const list = c.moves.filter(m => m.pp < m.max); if (!list.length) return;
      const m = list[Math.floor(g.rng() * list.length)]; m.pp = Math.min(m.max, m.pp + p.pp);
    },
    // ── 걸었다
    houseSense(g, c, x, p, row) {
      const h = g.houses().find(k => !k.sensed && g.nearRoom(c, k.room)); if (!h) return;
      h.sensed = true; EX.systems.skillFx.say(g, c, row, '몬스터하우스가 가까이 있다!', 'A Monster House is close!'); g.stopAuto();
    },
    dig(g, c, x) { x.done = c.player && g.openWall(x.x, x.y); },
    bust(g, c, x, p, row) {
      if (!EX.systems.skillFx.roll(g, p.chance)) return;
      x.stop = true; g.removeTrap(x.trap); EX.systems.skillFx.say(g, c, row, `${jo(g.nm(c), '이')} 함정을 부쉈다!`, `${g.nm(c)} broke the trap!`, x.at);
    },
    sidestep(g, c, x, p, row) {
      if (x.stop || !EX.systems.skillFx.roll(g, p.chance)) return;
      x.stop = true; EX.systems.skillFx.say(g, c, row, `${jo(g.nm(c), '은')} 함정을 피했다!`, `${g.nm(c)} avoided the trap!`, x.at);
    },
    // ── 공격받았다
    glare(g, c, x, p, row) {
      if (x.wide || !EX.systems.skillFx.near(c, x.foe) || !EX.systems.skillFx.roll(g, p.chance)) return;
      x.stop = true; EX.systems.skillFx.say(g, c, row, `${jo(g.nm(x.foe), '은')} 움츠러들어 공격하지 못했다!`, `${g.nm(x.foe)} cringed and couldn't attack!`, x.at);
    },
    cover(g, c, x, p, row) {
      if (c.player || x.wide || x.covered || !EX.systems.skillFx.low(x.tgt) || !g.canMove(c)) return;   // 리더는 감싸지 않는다 (쓰러지면 탐험이 끝난다)
      x.covered = true; EX.systems.skillFx.say(g, c, row, `${jo(g.nm(c), '이')} ${jo(g.nm(x.tgt), '을')} 감쌌다!`, `${g.nm(c)} shielded ${g.nm(x.tgt)}!`, x.at); x.tgt = c;
    },
    counter(g, c, x, p, row) {
      if (!x.physical || c.hp <= 0 || x.foe.hp <= 0 || !EX.systems.skillFx.near(c, x.foe) || !EX.systems.skillFx.roll(g, p.chance)) return;
      const n = Math.max(1, Math.floor(x.dmg * p.part));
      EX.systems.skillFx.say(g, c, row, `${g.nm(x.foe)}에게 ${n}의 데미지를 돌려주었다!`, `Returned ${n} damage to ${g.nm(x.foe)}!`, x.at); g.damage(x.foe, n, c, x.at);
    },
    catchItem(g, c, x, p, row) { if (g.addToBag(x.id)) { x.stop = true; EX.systems.skillFx.say(g, c, row, `${jo(g.nm(c), '이')} ${jo(ITEMS[x.id].n, '을')} 받았다!`, `${g.nm(c)} caught ${ITEMS[x.id].n}!`, x.at); } },
    stepBack(g, c, x) { if (x.foe && EX.systems.skillFx.near(c, x.foe) && !c.charging && !c.rampage) g.step(c, ...EX.rules.body.vec(x.foe, c).map(Math.sign)); },
    share(g, c, x) { if (c.player) g.shareItem(x.id); },
    grit(g, c, x, p, row) { EX.systems.skillFx.hangOn(g, c, x, p.chance, row); },
    // ── 우정
    encourage(g, c, x, p, row) {
      const B = EX.data.balance.bond.cheer, to = x.low === c ? g.leader() : c;
      if (!to || to === x.low || to.hp <= 0 || !(x.low.player || x.low === c)) return;
      EX.systems.skillFx.say(g, c, row, `${jo(g.nm(x.low), '을')} 지키려고 ${jo(g.nm(to), '이')} 힘을 낸다!`, `${g.nm(to)} fights harder to protect ${g.nm(x.low)}!`, x.at);
      for (const st of B.stats) g.statChange(to, st, B.up, x.at, to);
    },
    endure(g, c, x, p, row) { if (c.ally) EX.systems.skillFx.hangOn(g, c, x, EX.data.balance.bond.endure, row); },
    followUp(g, c, x, p, row) {
      if (!c.ally || x.foe.hp <= 0 || !g.canMove(c) || !g.canReach(c, x.foe) || !EX.systems.skillFx.roll(g, EX.data.balance.bond.combo)) return;
      EX.systems.skillFx.say(g, c, row, `${jo(g.nm(c), '이')} 이어서 공격한다!`, `${g.nm(c)} follows up!`, x.at); g.strike(c, x.foe);
    },
  },

  // ── 데미지·명중 식 (systems/combat.js 가 부른다) ──
  // 옆에 있는 같은 편의 응원단장
  cheered: att => (EX.systems.skills.team(att).some(c => c !== att && c.hp > 0 && EX.systems.skills.mod(c, 'cheer') && EX.systems.skillFx.near(c, att)) ? 1 : 0),
  // 넘길 값 q 를 고친다
  tune(q, att, def, move, eff) {
    const M = EX.systems.skills.mod, phys = move.c === 2;
    q.atkStage += M(att, 'off') + (att.swung ? M(att, 'swing') : 0) + this.cheered(att);
    q.defStage += M(def, 'def') + (phys ? M(def, 'physDef') : 0);
    q.critAdd += M(att, 'crit');
    if (M(def, 'noCrit')) q.noCrit = true;
    if (eff > 1 && M(att, 'seCrit')) q.critMin = M(att, 'seCrit');
    if (M(att, 'erratic') || M(def, 'erratic')) q.matchup = EX.data.balance.matchupErratic;
    if (att.opening && M(att, 'opener')) q.sureCrit = true;
    q.mults.push(...this.talentMults(att, def, phys, eff, q.type));
    return q;
  },
  // 재능: 주는 데미지와 받는 데미지의 배율. 같은 쪽의 재능끼리는 더한다. 줄이는 쪽의 합에는 상한이 있다
  talentMults(att, def, phys, eff = 1, type = 0) {
    const M = EX.systems.skills.mod, B = EX.data.balance.talent, on = (c, key, ok) => { const v = M(c, key); return v && ok() ? v : 0; };
    const mate = () => EX.systems.skills.team(att).some(c => c !== att && c.hp > 0 && this.near(c, att));
    const deal = 1 + M(att, phys ? 'phys' : 'spec') + M(att, 'might') + on(att, 'bossDmg', () => def.boss) + on(att, 'pinch', () => att.hp <= att.maxhp * B.pinchHp) + on(att, 'vigor', () => att.hp >= att.maxhp)
      + on(att, 'weak', () => eff > 1) + on(att, 'own', () => type && att.types.includes(type)) + on(att, 'vanguard', () => att.player) + on(att, 'pack', mate) + on(att, 'lone', () => !mate())
      + on(att, 'wxDmg', () => weatherNow()) + on(att, 'chain', () => att.chained);
    const cut = M(def, phys ? 'physCut' : 'specCut') + M(def, 'cut') + on(def, 'iron', () => def.hp >= def.maxhp) + on(def, 'escort', () => def.ally) + on(def, 'buffer', () => eff > 1);
    return [deal, 1 - Math.min(B.maxCut, cut)].filter(v => v !== 1);
  },
  // 공격 하나의 앞뒤 (moves.js 가 부른다). 선제: 이 층의 첫 공격. 연쇄: 적을 쓰러뜨린 다음 공격 하나
  attackStart(c, floor) { c.opening = c.openedAt !== floor; c.openedAt = floor; c.chained = !!c.koLast; c.koLast = false; },
  attackEnd(c) { c.opening = c.chained = false; },
  accStage: att => EX.systems.skills.mod(att, 'acc'),
  evaStage: def => EX.systems.skills.mod(def, 'eva') + (EX.systems.skillFx.low(def) ? EX.systems.skills.mod(def, 'clutch') : 0),
  // 기본 공격이 한 번 더 맞는가
  strikes(c, rng) { const v = EX.systems.skills.mod(c, 'strike'); return v && rng() < v ? 1 : 0; },

  // ── 동료의 행동 ──
  // 같은 거리의 적을 견주는 값 (작을수록 먼저)
  AIM: {
    exp: (e, m) => -EX.systems.growth.reward(m),
    hp: (e, m) => m.hp,
    type: (e, m) => -Math.max(...e.types.map(t => EX.rules.types.multiplier(t, m.types))),
  },
  aim(e) { const f = this.AIM[EX.systems.skills.mod(e, 'aim')]; return f ? (a, b) => f(e, a) - f(e, b) : () => 0; },
};
