// 보물 상자와 삐딱구리 트레이드: 증표·전용 도구를 얻는 길. 수치는 data/balance.js 의 chest. 첫 인자 s 는 세이브
// 상자의 내용은 세이브의 씨앗(s.talentSeed)과 등급마다 연 횟수(s.chestUses)로 정해진다: 다시 불러와 열어도 같은 것이 나온다
'use strict';

EX.systems.chests = {
  B: () => EX.data.balance.chest,
  ids: () => Object.keys(EX.data.balance.chest.kinds),
  // 전용 도구의 부류: legend 전설·환상의 것, token 증표, named 이름 있는 것
  kind: id => (sigLegend(id) ? 'legend' : HELD_ITEMS[id].badge ? 'token' : 'named'),
  of(kind) { const C = this._kinds || (this._kinds = {}); return C[kind] || (C[kind] = SIG_ITEMS.filter(id => this.kind(id) === kind)); },
  kindName(kind) { const [n, en] = this.B().names[kind]; return L(n, en); },

  text(id, n = 1) { return `${ITEMS[id].icon} ${ITEMS[id].n}${n > 1 ? L(` ${n}개`, ` ×${n}`) : ''}`; },
  pureText() { return this.text(...this.B().pure); },   // 청정의 탑 클리어 보상

  // ── 떨어지는 상자 ── 일반·테마 던전에서만. 하드모드는 적 레벨, 그 밖은 막으로 등급을 정한다
  odds(act, hardLv = 0) { const T = this.B().from; return hardLv ? T.hard.findLast(r => hardLv >= r[0])[1] : T.act.findLast(r => act >= r[0])[1]; },
  drop(dg, act, hardLv, rng, mul = 1) {
    if (dg.mode !== 'normal' || dg.daily || rng() >= this.B().drop * mul) return null;
    return this.pickBox(this.odds(act, hardLv), rng);
  },

  // 새 의뢰의 보상에 붙을 상자. 등급은 그 던전에서 적이 떨어뜨리는 것과 같다. 이미 붙은 의뢰가 있으면 없다
  mail(s, dg, rng) {
    const M = s.missions || {}; if ([...(M.board || []), ...(M.accepted || [])].some(m => m.box) || rng() >= this.B().mail) return null;
    return this.pickBox(this.odds(EX.systems.loot.dungeonAct(dg)), rng);
  },
  pickBox(odds, rng) { const w = Object.entries(odds); return w[EX.rules.talent.index(w.map(x => x[1]), rng)][0]; },
  // 전용 도구의 주인인 보스: 일반·테마 던전은 상자. 로그라이크·끝없는 던전에는 상자가 나오지 않아 그 도구. 떨어지지 않으면 null
  bossDrop(dg, sp, act, rng) {
    const { chance, act: rows } = this.B().boss, own = sigItemsFor([sp]); if (!own.length || rng() >= chance) return null;
    return dg.mode === 'normal' ? rows.findLast(r => act >= r[0])[1] : own[EX.rules.randInt(rng, own.length)];
  },

  // ── 열기 ──
  why(s, id) { return EX.systems.stock.count(s, id) < 1 ? 'item' : s.money < this.B().kinds[id].fee ? 'money' : null; },
  // 값을 내고 연다. 나온 도구의 id, 못 열면 null
  open(s, id) {
    if (this.why(s, id)) return null;
    const R = EX.rules.talent, { fee, mix } = this.B().kinds[id], uses = s.chestUses || (s.chestUses = {}), n = uses[id] || 0, { rng } = R.stream(R.hash([s.talentSeed, 'chest', id, n].join()));
    s.money -= fee; EX.systems.stock.spend(s, id, 1); uses[id] = n + 1;
    const kinds = Object.keys(mix), list = this.of(kinds[R.index(Object.values(mix), rng)]);
    return list[EX.rules.randInt(rng, list.length)];
  },

  // ── 트레이드 ── 같은 부류 몇 개, 또는 바로 아래 부류 몇 개
  offers(id) { const k = this.kind(id), T = this.B().trade[k]; return [{ kind: k, n: T.same }, ...(T.lower ? [{ kind: T.lower, n: T.n }] : [])]; },
  // 낼 수 있는 수: 창고와 가방의 것만. 지니고 있는 것, 강화한 것, 받을 것과 같은 것은 내지 않는다
  spare(s, id, target) { return id === target || sigLv(id) ? 0 : EX.systems.stock.count(s, id); },
  spares(s, kind, target) { return this.of(kind).map(id => [id, this.spare(s, id, target)]).filter(([, n]) => n > 0); },
  total(s, kind, target) { return this.spares(s, kind, target).reduce((t, [, n]) => t + n, 0); },
  can(s, target) { return this.offers(target).some(o => this.total(s, o.kind, target) >= o.n); },
  // pay { 물건: 수 }. 모두 한 부류이고 수가 꼭 맞아야 한다. 냈으면 true (받는 물건을 넣는 것은 부르는 쪽)
  trade(s, target, pay) {
    const ids = Object.keys(pay).filter(id => pay[id] > 0), n = ids.reduce((t, id) => t + pay[id], 0);
    const ok = this.offers(target).some(o => o.n === n && ids.every(id => SIG_ITEMS.includes(id) && this.kind(id) === o.kind && Number.isInteger(pay[id]) && pay[id] <= this.spare(s, id, target)));
    if (!ok) return false;
    for (const id of ids) EX.systems.stock.spend(s, id, pay[id]);
    return true;
  },
};
