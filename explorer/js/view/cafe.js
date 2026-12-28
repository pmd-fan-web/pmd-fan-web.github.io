// 얼루기 카페 화면 (성장의 탭): 왼쪽은 마실 동료와 결과, 오른쪽은 가진 구미. 어디서 열렸는지에 기대지 않는다. ctx 는 monlist.js 와 같다
'use strict';

EX.view.cafe = {
  at: null,              // 마실 동료의 개체 id (없으면 리더)
  last: null,            // 방금 마신 것 { who 개체 id, id 구미, …cafe.drink 의 결과 }
  MANY: 10,

  open(id) { this.at = id; this.last = null; },
  mon(ctx) { const R = EX.systems.roster; return R.find(ctx.save, this.at) || R.leader(ctx.save); },
  sides(ctx) {
    const mon = this.mon(ctx), V = EX.view.skills, bond = EX.systems.iq.bonds(ctx.save, mon.id);
    return [`${EX.view.monList.chooser(ctx, mon, 'cafe')}${V.iqLine(mon)}${bond ? V.bondLine(mon) : ''}${this.last && this.last.who === mon.id ? this.result(this.last) : ''}`, this.menu(ctx, mon)];
  },
  result(r) {
    const line = [`IQ +${r.gain}`, ...Object.entries(r.ups).map(([k, v]) => `${STAT_KO[k]} +${v}`), r.stage ? L(`우정 ${r.stage}단계`, `Bond stage ${r.stage}`) : ''].filter(Boolean).join(' · ');
    const great = r.great ? `<b class="cafe-great">${L('대성공!', 'Great success!')}${r.n > 1 ? ` ×${r.great}` : ''}</b> ` : '';
    return `<div class="cafe-result"><div>${great}${line}</div><div class="dim">${esc(ITEMS[r.id].n)} ×${r.n}</div>${r.learned.map(k => `<div>${L('익힌 스킬', 'Learned')}: ${esc(EX.systems.skills.name(k))}</div>`).join('')}</div>`;
  },
  menu(ctx, mon) {
    const C = EX.systems.cafe, B = C.B(), s = ctx.save, btn = (id, n, off, label) => `<button class="btn sm" data-act="cafe-drink" data-arg="${id}:${n}"${off ? ' disabled' : ''}>${label}</button>`;
    const row = id => { const own = C.own(s, id), off = !C.can(s, mon, id); return `<div class="row"><span class="grow">${ITEMS[id].icon} ${esc(ITEMS[id].n)} <span class="dim">×${own}</span></span><span>IQ +${C.gain(mon, id)}</span>${btn(id, 1, off, L('1잔', '1 cup'))}${btn(id, this.MANY, off || own < 2, L(`${Math.min(this.MANY, Math.max(own, 2))}잔`, `${Math.min(this.MANY, Math.max(own, 2))} cups`))}</div>`; };
    return `<h3>${L('구미 스무디', 'Gummi smoothies')}</h3><p class="dim">${L(`IQ ${B.mul}배 · 대성공 ${B.great * 100}%: ${B.greatMul}배`, `IQ ×${B.mul} · ${B.great * 100}% great success: ×${B.greatMul}`)}</p>
      <div class="store-list">${C.offers(s, mon).map(row).join('') || `<p class="dim">${L('가진 구미가 없습니다.', 'No Gummis.')}</p>`}</div>`;
  },

  // ── 단추 ── 화면을 다시 그릴 것이면 true, 이 화면의 단추가 아니면 undefined
  ACTS: {
    'cafe-mon'(ctx, id) { this.open(id); return true; },
    'cafe-pick'(ctx) { EX.view.monList.choose(ctx, L('스무디를 마실 포켓몬', 'Who drinks?'), 'cafe', c => `IQ ${EX.systems.iq.of(c)}`); return false; },
    'cafe-drink'(ctx, arg) {
      const [id, n] = String(arg).split(':'), mon = this.mon(ctx), got = EX.systems.cafe.drink(ctx.save, mon.id, id, +n); if (!got) return false;
      ctx.save_();   // 마시는 순간 저장한다
      this.last = { who: mon.id, id, ...got }; Sound.play(got.great || got.learned.length ? 'levelup' : 'item');
      return true;
    },
  },
  act(ctx, name, arg) { return Object.hasOwn(this.ACTS, name) ? this.ACTS[name].call(this, ctx, arg) : undefined; },
};
