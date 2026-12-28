// 도장 화면 (거점의 탭 하나): 특훈. 어디서 열렸는지에 기대지 않는다. ctx 는 monlist.js 와 같다
'use strict';

EX.view.dojo = {
  at: null,              // 특훈할 동료의 개체 id (없으면 리더)
  mat: EX.data.talentMats[0].id,   // 낼 재료
  slot: null,            // 고른 칸 (없으면 첫 빈 칸, 다 찼으면 맨 앞)
  last: null,            // 방금 뽑은 것 { id 개체, i 칸, was, row }
  lock: false,           // 등급 고정: 고른 칸의 등급은 그대로 두고 재능만 다시 뽑는다

  open(id) { this.at = id; this.slot = null; },
  mon(ctx) { const R = EX.systems.roster; return R.find(ctx.save, this.at) || R.leader(ctx.save); },
  locked(mon, at) { return this.lock && EX.systems.talents.canLock(mon, at); },
  picked(mon) { const T = EX.systems.talents, n = mon.talents.length; return this.slot === null ? (n < T.B().slots ? n : 0) : T.spot(mon, this.slot); },
  html(ctx) {
    const mon = this.mon(ctx), at = this.picked(mon), last = this.last && this.last.id === mon.id ? this.last : null;
    if (!EX.systems.talents.canLock(mon, at)) this.lock = false;   // 빈 칸을 고르면 등급 고정이 꺼진다 (채운 뒤에 켜진 채 남지 않게)
    return `${EX.view.monList.chooser(ctx, mon, 'dojo')}
      ${EX.view.talents.slots(mon, i => this.slotBtn(mon, i, at), i => [last && last.i === i ? 'new' : '', i === at ? 'on' : ''].join(' '))}
      ${last ? this.result(last) : ''}${this.lockBtn(mon, at)}${this.materials(ctx, mon, at)}${this.odds(mon, at)}${this.trainBtn(ctx, mon, at)}${this.levels(ctx, mon)}`;
  },
  // 돈 훈련: 1레벨, 5레벨, 낼 수 있는 만큼
  levels(ctx, mon) {
    const T = EX.systems.training, s = ctx.save, most = T.most(s, mon), ns = [...new Set([1, 5, most])].filter(n => n > 0 && n <= T.left(mon)).sort((a, b) => a - b);
    return `<h3>${L('돈 훈련', 'Paid training')} <span class="dim">${L(`Lv${T.B().max}까지`, `Up to Lv${T.B().max}`)}</span></h3>
      <div class="dojo-mats">${ns.map(n => `<button class="btn sm" data-act="dojo-level" data-arg="${n}"${T.why(s, mon, n) ? ' disabled' : ''}>Lv${mon.lv} → ${mon.lv + n} <span class="dim">₽${T.cost(mon, n)}</span></button>`).join('') || `<span class="dim">${L(`Lv${T.B().max} 이상은 올릴 수 없다`, `Can't train past Lv${T.B().max}`)}</span>`}</div>`;
  },
  // 칸 고르기. 첫 빈 칸 뒤의 빈 칸은 고르지 않는다
  slotBtn(mon, i, at) {
    const T = EX.systems.talents; if (i > mon.talents.length) return '';
    return `<button class="btn sm${i === at ? '' : ' ghost'}" data-act="dojo-slot" data-arg="${i}">${i === at ? L('✔ 고른 칸', '✔ Chosen') : L('고르기', 'Choose')} <span class="dim">×${T.cost(mon, i, this.lock)}</span></button>`;
  },
  // 등급 고정을 켜고 끈다. 빈 칸에서는 누를 수 없다
  lockBtn(mon, at) {
    const T = EX.systems.talents, can = T.canLock(mon, at), on = this.locked(mon, at);
    return `<div class="row"><button class="btn sm${on ? '' : ' ghost'}" data-act="dojo-lock"${can ? '' : ' disabled'}>${on ? '✔ ' : ''}${L('등급 고정', 'Keep grade')}</button><span class="dim">${L(`재능만 다시 뽑는다 · 재료 ${T.B().lockCost}배`, `Rerolls only the talent · ${T.B().lockCost}× materials`)}</span></div>`;
  },
  result({ was, row }) {
    const V = EX.view.talents, n = r => `${V.grade(r.grade)} ${esc(EX.systems.skills.name(r))}`;
    return `<p class="dojo-result">${was ? `${n(was)} → ` : ''}${n(row)}</p>`;
  },
  materials(ctx, mon, at) {
    const T = EX.systems.talents, cost = T.cost(mon, at, this.locked(mon, at));
    return `<div class="dojo-mats">${T.materials().map(id => `<button class="btn${id === this.mat ? '' : ' ghost'}" data-act="dojo-mat" data-arg="${id}">${ITEMS[id].icon} ${esc(ITEMS[id].n)} <span class="${T.own(ctx.save, id) < cost ? 'lack' : 'dim'}">${T.own(ctx.save, id)}/${cost}</span></button>`).join('')}</div>`;
  },
  odds(mon, at) {
    const T = EX.systems.talents, w = this.locked(mon, at) ? EX.data.talentGrades.map((_, g) => (g === T.at(mon, at).grade ? 100 : 0)) : T.B().train[this.mat];
    return `<div class="row dojo-odds"><span class="dim">${L('등급 확률', 'Grade odds')}</span>${w.map((v, g) => `<span>${EX.view.talents.grade(g)} ${v}%</span>`).join('')}</div>`;
  },
  trainBtn(ctx, mon, at) {
    const T = EX.systems.talents, lock = this.locked(mon, at), why = T.why(ctx.save, mon, this.mat, at, lock), D = T.B().drop;
    const note = why === 'item' ? L(`재료 부족 · 엔딩 뒤 적 레벨 ${D.minLv} 이상인 층과 의뢰에서 나온다`, `Not enough materials · found after the ending on floors and missions with foes at Lv${D.minLv} or higher`)
      : lock ? L('등급은 그대로, 재능만 바뀐다', 'Same grade, new talent') : T.at(mon, at) ? L('고른 칸이 바뀐다', 'The chosen slot changes') : L('빈 칸을 채운다', 'Fills an empty slot');
    return `<div class="row"><button class="btn" data-act="dojo-train"${why ? ' disabled' : ''}>${L('특훈한다', 'Train')} <span class="dim">${ITEMS[this.mat].icon} ×${T.cost(mon, at, lock)}</span></button><span class="${why === 'item' ? 'warn' : 'dim'}">${note}</span></div>`;
  },

  // ── 단추 ── 화면을 다시 그릴 것이면 true, 이 화면의 단추가 아니면 undefined
  ACTS: {
    'dojo-mon'(ctx, id) { this.open(id); return true; },
    'dojo-mat'(ctx, id) { this.mat = id; return true; },
    'dojo-slot'(ctx, i) { this.slot = +i; return true; },
    'dojo-lock'() { this.lock = !this.lock; return true; },
    'dojo-pick'(ctx) { EX.view.monList.choose(ctx, L('특훈할 포켓몬', 'Who trains?'), 'dojo', c => EX.systems.talents.of(c).map(r => EX.view.talents.grade(r.grade)).join(' ')); return false; },
    'dojo-level'(ctx, n) {
      const T = EX.systems.training, mon = this.mon(ctx); if (T.why(ctx.save, mon, +n)) return false;
      ctx.save.money -= T.cost(mon, +n); ctx.raise(mon.id, +n);
      return false;   // raise 가 저장하고 다시 그린다
    },
    async 'dojo-train'(ctx) {
      const T = EX.systems.talents, mon = this.mon(ctx), mat = this.mat, at = this.picked(mon), row = T.at(mon, at), lock = this.locked(mon, at);
      if (T.why(ctx.save, mon, mat, at, lock)) return false;
      // 높은 등급이면 한 번 더 묻는다
      if (row && T.high(row) && !await UI.confirm(L('특훈', 'Training'), `<p>${L('이 재능이 바뀝니다.', 'This talent will change.')}</p><div class="tal-list">${EX.view.talents.slot(row)}</div>`, L('특훈한다', 'Train'), L('그만둔다', 'Cancel'))) return false;
      const got = T.train(ctx.save, mon.id, mat, at, lock); if (!got) return false;
      ctx.save_();   // 뽑는 순간 저장한다
      this.slot = got.i; this.last = { id: mon.id, ...got }; Sound.play(T.high(got.row) ? 'levelup' : 'item');
      return true;
    },
  },
  act(ctx, name, arg) { return Object.hasOwn(this.ACTS, name) ? this.ACTS[name].call(this, ctx, arg) : undefined; },
};
