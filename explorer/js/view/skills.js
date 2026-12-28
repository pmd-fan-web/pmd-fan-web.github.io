// IQ·우정과 스킬: 상태 창과 동료 화면에 들어가는 조각, 구미 먹이기 창. 어디서 열렸는지에 기대지 않는다
// 켜고 끄는 단추는 data-act="skill" data-arg="개체 id:스킬 id"
'use strict';

EX.view.skills = {
  // bond: 우정을 보일 것인가 (주인공에게는 없다)
  html(mon, bond = EX.systems.iq.bonds(Game.save, mon.id)) {
    const S = EX.systems.skills, all = S.all(mon).filter(r => !S.SOURCES[r.from].panel && (bond || !S.SOURCES[r.from].mate)), known = all.filter(r => S.knows(mon, r));
    return `${EX.view.talents.html(mon)}<div class="sk-box">${this.iqLine(mon)}${bond ? this.bondLine(mon) : ''}
      <div class="sk-list">${known.map(r => this.row(mon, r, true)).join('')}</div>
      <details class="sk-rest"><summary>${L('아직 익히지 않은 스킬', 'Skills not learned yet')} ${all.length - known.length}</summary>${all.filter(r => !known.includes(r)).map(r => this.row(mon, r, false)).join('')}</details></div>`;
  },
  bar: (now, from, to) => `<span class="bar small"><i style="width:${to ? Math.min(100, Math.round((now - from) / (to - from) * 100)) : 100}%"></i></span>`,
  iqLine(mon) {
    const S = EX.systems.skills, iq = EX.systems.iq.of(mon), next = S.next(mon, 'iq'), had = S.learned(mon).filter(r => r.from === 'iq').at(-1);
    return `<div class="row sk-line"><b>IQ ${iq}</b>${this.bar(iq, had ? S.need(had) : 0, next && S.need(next))}<span class="dim">${next ? L(`다음 ${esc(S.name(next))} ${S.need(next)}`, `Next: ${esc(S.name(next))} ${S.need(next)}`) : L('모두 익힘', 'All learned')}</span></div>`;
  },
  bondLine(mon) {
    const Q = EX.systems.iq, st = Q.stage(mon), T = EX.data.balance.bond.stages, next = Q.next(mon);
    return `<div class="row sk-line"><b>💛 ${L(`우정 ${st}단계`, `Bond stage ${st}`)}</b>${this.bar(Math.floor(mon.bond || 0), T[st - 1], next)}<span class="dim">${next ? `${mon.bond || 0}/${next}` : L('최고 단계', 'Max stage')}</span></div>`;
  },
  row(mon, r, known) {
    const S = EX.systems.skills, on = known && S.on(mon, r), fixed = r.state === 'soon' ? L('준비 중', 'Coming soon') : L('늘 적용', 'Always on');
    const end = !known ? (r.state === 'soon' ? `<span class="tag">${fixed}</span>` : '') : S.switchable(r) ? `<button class="btn sm${on ? '' : ' ghost'}" data-act="skill" data-arg="${mon.id}:${r.id}">${on ? L('켜짐', 'On') : L('꺼짐', 'Off')}</button>` : `<span class="tag">${fixed}</span>`;
    return `<div class="row sk-row${known ? '' : ' off'}"><div class="grow"><b>${S.SOURCES[r.from].icon}${esc(S.name(r))}</b> <span class="dim tiny">${S.SOURCES[r.from].text(S.need(r))}</span><div class="dim">${esc(S.desc(r))}</div></div>${end}</div>`;
  },
  toggle(arg) { const [id, skill] = String(arg).split(':'), mon = EX.systems.roster.find(Game.save, id); return !!mon && EX.systems.skills.toggle(mon, skill); },
  // 창 안의 누름: 이 조각의 단추였으면 true. 바뀌었으면 done()
  click(e, done) {
    const b = e.target.closest('[data-act="skill"]'); if (!b) return false;
    if (this.toggle(b.dataset.arg)) done();
    return true;
  },

  // ── 구미 ──
  // 가진 구미를 IQ 가 많이 오르는 순서로: [{ id, label, ok 먹을 수 있는가 }]. own(id): 가진 수
  offers(mon, own) {
    const Q = EX.systems.iq;
    return Q.offers(mon, own).map(id => ({ id, ok: Q.useful(mon, mon.boost, id), label: `${ITEMS[id].icon} ${esc(ITEMS[id].n)} ×${own(id)} <span class="dim">IQ +${Q.gain(mon, id)}</span>` }));
  },
  // 이 동료에게 줄 수 있는 구미 단추
  gummies(mon, own) {
    const b = mon.boost || {};
    const ups = EX.data.balance.iq.stats.filter(k => b['g_' + k]).map(k => `${STAT_KO[k]} +${Math.min(b['g_' + k], EX.systems.iq.cap(mon, b, k)) * gummyAmt(k)}`).join(' · ');
    return `<div class="dim">${ups ? `${L('구미로 오른 능력치', 'Raised by Gummis')}: ${ups}` : ''}</div><div class="btns">${this.offers(mon, own).map(g => `<button class="btn sm" data-act="gummy" data-arg="${g.id}:${mon.id}" title="${esc(ITEMS[g.id].d)}" ${g.ok ? '' : 'disabled'}>${g.label}</button>`).join(' ') || `<span class="dim">${L('가진 구미가 없습니다.', 'No Gummis.')}</span>`}</div>`;
  },
  // 누구에게 줄지 고르는 창. feed(구미, 개체 id)
  pick(s, max, id, feed) {
    const Q = EX.systems.iq, P = EX.systems.partner, R = EX.systems.roster, team = [s.current, ...P.party(s, max)], rest = R.ids(s).filter(x => !team.includes(x)).sort((a, b) => Q.gain(R.find(s, b), id) - Q.gain(R.find(s, a), id));
    UI.open({
      title: `${ITEMS[id].icon} ${esc(ITEMS[id].n)}`, wide: true, html: `<p class="dim">${esc(ITEMS[id].d)}</p>`,
      choices: [...[...team, ...rest].map(x => { const c = R.find(s, x); return { label: `${portraitImg(townLook(c), 'portrait xs', 'Normal', c.shiny)} ${esc(P.nameOf(c))} <span class="dim">IQ ${Q.of(c)} +${Q.gain(c, id)}</span>`, disabled: !Q.useful(c, c.boost, id), fn: () => feed(id, x) }; }), { label: L('그만둔다', 'Cancel'), fn: () => {} }],
      cancel: () => {},
    });
  },
};
