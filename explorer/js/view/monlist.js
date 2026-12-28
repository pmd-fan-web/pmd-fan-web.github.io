// 동료 목록: 모든 동료의 목록. 찾기·거르기·정렬, 팀에 넣기·빼기, 상태 창, 작별
// 단추는 data-act 로 일을 알린다 (ctx.act 가 받는다). ctx: { save, max 팀의 동료 수, act(이름, 값), medals(종), note(id), own(물건) 가진 수, save_() 저장, stat(능력치, 이름, 종, 지닌 물건) 칸의 글, refresh() }
'use strict';

EX.view.monList = {
  find: { q: '', type: '', kind: '', fav: false },   // 다시 그려도 남는 거르기
  SORTS: {
    dex: (a, b) => byDex(a.sp, b.sp) || EX.systems.roster.order(a, b),
    lv: (a, b) => b.lv - a.lv || EX.view.monList.SORTS.dex(a, b),
  },
  used: s => c => ['lead', 'party'].reduce((n, k) => n + (((s.usage || {})[k] || {})[c.id] || 0), 0),
  isFav: (s, id) => (s.favs || []).includes(id),
  team: ctx => [ctx.save.current, ...EX.systems.partner.party(ctx.save, ctx.max)],
  // 팀 → 즐겨찾기 → 고른 순서
  sorted(ctx, mons) {
    const s = ctx.save, used = this.used(s), dex = this.SORTS.dex, team = this.team(ctx), spot = c => (team.includes(c.id) ? team.indexOf(c.id) : team.length);
    const by = s.settings.pkSort === 'used' ? (a, b) => used(b) - used(a) || dex(a, b) : this.SORTS[s.settings.pkSort] || dex;
    return mons.slice().sort((a, b) => spot(a) - spot(b) || this.isFav(s, b.id) - this.isFav(s, a.id) || by(a, b));
  },
  html(ctx, mons) {
    return `${this.bar(ctx)}<div class="store-list mons-list">${this.sorted(ctx, mons).map(c => this.row(ctx, c)).join('')}</div>`;
  },
  bar(ctx) {
    const F = this.find, sort = ctx.save.settings.pkSort, opt = (v, n, on) => `<option value="${v}"${on ? ' selected' : ''}>${n}</option>`;
    return `<div class="picker-bar mons-bar"><input data-ml="q" value="${esc(F.q)}" placeholder="${L('포켓몬·도구 이름으로 찾기', 'Search by Pokémon or item name')}" autocomplete="off">
      <select data-ml="type">${opt('', L('전체 타입', 'All types'))}${DATA.types.map((t, i) => opt(i + 1, t, +F.type === i + 1)).join('')}</select>
      <select data-ml="kind">${opt('', L('전체 분류', 'All classes'))}${POKE_CLASSES.map(([v, n]) => opt(v, n, F.kind === String(v))).join('')}</select>
      <select data-ml="sort">${opt('dex', L('도감 번호순', 'By Dex number'))}${opt('lv', L('레벨순', 'By level'), sort === 'lv')}${opt('used', L('많이 데려간 순', 'Most used'), sort === 'used')}</select>
      <label class="pk-favonly"><input type="checkbox" data-ml="fav"${F.fav ? ' checked' : ''}> ${L('⭐ 즐겨찾기만', '⭐ Favorites only')}</label></div>`;
  },
  row(ctx, c) {
    const s = ctx.save, P = EX.systems.partner, id = c.id, held = c.held && ITEMS[c.held] ? ITEMS[c.held] : null, lead = id === s.current, team = this.team(ctx), mate = !lead && team.includes(id), fav = this.isFav(s, id);
    const btn = (act, label, more = '') => `<button class="btn sm ghost" data-act="${act}" data-arg="${id}" ${more}>${label}</button>`;
    const teamBtn = lead ? '' : mate ? (P.mustJoin(s, id) ? '' : btn('party-remove', L('팀에서 빼기', 'Leave team'))) : `<button class="btn sm" data-act="party-put" data-arg="${id}"${team.length > ctx.max ? ' disabled' : ''}>${L('팀에 넣기', 'Join team')}</button>`;
    return `<div class="row mons-row" data-s="${esc(`${c.nick || ''} ${DATA.species[c.sp].n} ${DATA.species[c.sp].e} ${townLook(c) === c.sp ? '' : DATA.species[townLook(c)].n} ${dexNo(c.sp)} ${held ? held.n : ''}`.toLowerCase())}" data-t="${DATA.species[townLook(c)].t.join()}" data-k="${pokeClass(c.sp)}" data-f="${fav ? 1 : ''}">
      <button class="mons-fav${fav ? ' on' : ''}" data-act="fav" data-arg="${id}" title="${L('즐겨찾기', 'Favorite')}">${fav ? '★' : '☆'}</button>${portraitImg(townLook(c), 'portrait sm', 'Normal', c.shiny)}
      <div class="grow"><b>${lead ? '👑 ' : mate ? '🤝 ' : ''}${esc(P.nameOf(c))}</b> <span class="dim">Lv${c.lv}</span>${P.is(s, id) ? ` <span class="tag">${L('파트너', 'Partner')}</span>` : ''} ${ctx.medals(c.sp)}${EX.systems.loops.hasMedal(c) ? `<span class="medal" title="${L('하드모드 클리어 메달', 'Hard Mode clear medal')}">🎖</span>` : ''}
        <div class="dim tiny">${held ? `${held.icon} ${esc(held.n)}` : L('지닌 물건 없음', 'No held item')}${ctx.note(id)}</div></div>
      ${teamBtn}${lead ? '' : btn('switch', '👑', `title="${L('이 포켓몬을 리더로', 'Make this Pokémon the leader')}"`)}${btn('mon-status', L('상태', 'Status'))}${btn('hold', L('지닌 물건', 'Held item'))}</div>`;
  },
  // 거르기는 줄을 숨기기만 해서 입력이 끊기지 않는다
  filter(el) {
    const F = this.find, q = F.q.trim().toLowerCase();
    for (const r of el.querySelectorAll('.mons-row')) r.hidden = !((!q || r.dataset.s.includes(q)) && (!F.type || r.dataset.t.split(',').includes(F.type)) && (!F.kind || r.dataset.k.split(',').includes(F.kind)) && (!F.fav || r.dataset.f));
  },
  wire(el, ctx) {
    const bar = el.querySelector('.mons-bar'); if (!bar) return;
    bar.oninput = bar.onchange = e => {
      const k = e.target.dataset.ml; if (!k) return;
      if (k === 'sort') { if (e.type === 'change') { ctx.save.settings.pkSort = e.target.value; ctx.refresh(); } return; }
      this.find[k] = k === 'fav' ? e.target.checked : e.target.value;
      this.filter(el);
    };
    this.filter(el);
  },

  // ── 한 마리 고르기 (도장, 카페) ── 단추의 이름은 '<act>-mon'(개체 id)과 '<act>-pick'
  chooser(ctx, mon, act) {
    const R = EX.systems.roster, name = c => esc(EX.systems.partner.nameOf(c)), team = this.team(ctx);
    return `<div class="row mon-pick">${team.includes(mon.id) ? '' : portraitImg(townLook(mon), 'portrait sm', 'Normal', mon.shiny)}<div class="grow"><b>${name(mon)}</b> <span class="dim">Lv${mon.lv}</span>
        <div>${team.map(id => R.find(ctx.save, id)).map(c => `<button class="mon-pick-face${c === mon ? ' on' : ''}" data-act="${act}-mon" data-arg="${c.id}" title="${name(c)}">${portraitImg(townLook(c), 'portrait xs', 'Normal', c.shiny)}</button>`).join('')}</div></div>
      <button class="btn sm ghost" data-act="${act}-pick">${L('다른 포켓몬', 'Another Pokémon')}</button></div>`;
  },
  // more(개체): 이름 뒤의 글
  choose(ctx, title, act, more) {
    UI.open({ title, wide: true, cancel: () => {}, choices: [
      ...this.sorted(ctx, EX.systems.roster.all(ctx.save)).map(c => ({ label: `${portraitImg(townLook(c), 'portrait xs', 'Normal', c.shiny)} ${esc(EX.systems.partner.nameOf(c))} <span class="dim">Lv${c.lv}</span> ${more(c)}`, fn: () => ctx.act(`${act}-mon`, c.id) })),
      { label: L('그만둔다', 'Cancel'), fn: () => {} }] });
  },

  // ── 상태 창 ──
  status(ctx, id) {
    const s = ctx.save, R = EX.systems.roster, c = R.find(s, id), look = townLook(c), d = DATA.species[look], st = applyBoost(calcStats(look, c.lv), c.boost), ab = townAbility(c), hp = st.maxhp + EX.systems.skills.monMod(c, 'hp'), why = R.farewellBlock(s, id);
    const need = expFor(c.sp, c.lv + 1) - c.exp, val = k => ctx.stat(st, k, c.sp, c.held), go = act => () => setTimeout(() => ctx.act(act, id), 0);
    UI.open({
      title: esc(EX.systems.partner.nameOf(c)), wide: true,
      html: `<div class="row">${portraitImg(townLook(c), 'portrait big', 'Normal', c.shiny)}<div class="grow"><b>${esc(d.n)}</b> Lv${c.lv} ${typeBadges(d.t)}
          <div class="dim">${L('다음 레벨까지', 'To next level')} ${c.lv >= MAX_LEVEL ? '-' : need} EXP</div>
          <div>${L('특성', 'Ability')} <span class="ab-link" data-ability="${ab}">${esc(abilityName(ab))}</span></div>
          <div>${L('지닌 물건', 'Held item')} ${c.held && ITEMS[c.held] ? `${ITEMS[c.held].icon} ${esc(ITEMS[c.held].n)}${EX.systems.holding.tag(c)}` : L('없음', 'None')}</div></div></div>
        <table class="stats"><tr><td>HP</td><td>${hp}</td><td>${STAT_NAMES[2]}</td><td>${val('atk')}</td><td>${STAT_NAMES[3]}</td><td>${val('def')}</td></tr>
          <tr><td>${STAT_SHORT[4]}</td><td>${val('spa')}</td><td>${STAT_SHORT[5]}</td><td>${val('spd')}</td><td>${STAT_NAMES[6]}</td><td>${val('spe')}</td></tr></table>
        <div class="cc-moves">${c.moves.map(m => `<div class="move-row clickable" data-move="${m}" data-mon="${id}">${esc(DATA.moves[m].n)}</div>`).join('')}</div>
        <div>${EX.view.gimmick.teraRow(s, c, true)}</div>
        <div class="sk-wrap">${EX.view.skills.html(c)}</div>`,
      onOpen: box => box.addEventListener('click', e => EX.view.skills.click(e, () => { ctx.save_(); box.querySelector('.sk-wrap').innerHTML = EX.view.skills.html(c); })),
      choices: [
        { label: L('구미 먹이기', 'Feed a Gummi'), disabled: !EX.data.gummies.some(g => ctx.own(g.id)), fn: () => setTimeout(() => this.feed(ctx, id), 0) },
        { label: L('얼루기 카페', "Spinda's Café"), fn: go('cafe') },
        { label: L('테라 타입 바꾸기', 'Change Tera Type'), disabled: EX.systems.gimmicks.pieces(s) < EX.systems.gimmicks.teraCost(), fn: () => setTimeout(() => EX.view.gimmick.pickTera(s, id, () => { ctx.save_(); this.status(ctx, id); }), 0) },
        { label: L('특훈', 'Train'), fn: go('dojo') },
        { label: L('기술', 'Moves'), fn: go('set-moves') },
        { label: L('별명', 'Nickname'), fn: go('nick') },
        ...(EX.systems.partner.canPair(s, id) ? [{ label: L('파트너로', 'Make partner'), fn: go('pair') }] : []),
        { label: L('작별', 'Farewell'), sub: why ? this.why(why) : '', disabled: !!why, fn: go('farewell') },
        { label: L('닫기', 'Close'), fn: () => {}, def: true },
      ],
    });
  },
  // 구미를 골라 먹이고 상태 창으로 돌아온다
  feed(ctx, id) {
    const Q = EX.systems.iq, c = EX.systems.roster.find(ctx.save, id), back = () => setTimeout(() => this.status(ctx, id), 0);
    UI.open({ title: `${esc(EX.systems.partner.nameOf(c))} · IQ ${Q.of(c)}`, choices: [...EX.view.skills.offers(c, id => ctx.own(id)).map(g => ({ label: g.label, disabled: !g.ok, fn: async () => { await ctx.act('gummy', `${g.id}:${id}`); back(); } })), { label: L('돌아간다', 'Back'), fn: back }], cancel: back });
  },
  why: k => ({ leader: L('리더', 'Leader'), hero: L('주인공', 'Hero'), partner: L('파트너', 'Partner'), sos: L('구조 대기 중', 'Awaiting rescue'), run: L('탐험 중', 'Exploring') })[k] || '',
  // 작별했으면 true
  async farewell(ctx, id) {
    const s = ctx.save, R = EX.systems.roster, c = R.find(s, id);
    if (!c || R.farewellBlock(s, id)) return false;
    const n = esc(EX.systems.partner.nameOf(c)), held = c.held && ITEMS[c.held];
    if (!await UI.confirm(L('작별', 'Farewell'), `<div class="center">${portraitImg(townLook(c), 'portrait big', 'Sad', c.shiny)}</div><p>${L(`${jo(n, '과')} 작별합니다. 되돌릴 수 없습니다.`, `Say farewell to ${n}. This cannot be undone.`)}</p>${held ? `<p class="dim">${L(`지닌 물건은 창고로 갑니다: ${esc(held.n)}`, `Held item goes to storage: ${esc(held.n)}`)}</p>` : ''}`, L('작별한다', 'Farewell'), L('그만둔다', 'Cancel'))) return false;
    if (!R.farewell(s, id)) return false;
    UI.toast(L(`${jo(n, '과')} 작별했습니다.`, `Said farewell to ${n}.`));
    return true;
  },

  // ── 모든 동료 화면 ── 맨 위에 지금 팀
  page(ctx) {
    const R = EX.systems.roster, ids = this.team(ctx);
    return `<div class="row mon-team"><span class="dim">${L('팀', 'Team')} ${ids.length}/${ctx.max + 1}</span>${ids.map((id, i) => { const c = R.find(ctx.save, id); return `<span class="team-mon${i ? '' : ' lead'}" title="${esc(EX.systems.partner.nameOf(c))}">${portraitImg(townLook(c), 'portrait xs', 'Normal', c.shiny)}${i ? '' : '<i>★</i>'}</span>`; }).join('')}
      <span class="grow"></span><button class="btn sm ghost" data-act="teams">${L('팀 프리셋', 'Team presets')}</button></div>${this.html(ctx, R.all(ctx.save))}`;
  },
  // 화면을 다시 그릴 것이면 true, 이 화면의 단추가 아니면 undefined
  ACTS: {
    'party-put': (ctx, id) => EX.systems.partner.put(ctx.save, id, ctx.max),
    'mon-status'(ctx, id) { this.status(ctx, id); return false; },
    fav(ctx, id) { EX.systems.roster.toggleFav(ctx.save, id); return true; },
    farewell(ctx, id) { return this.farewell(ctx, id); },
  },
  act(ctx, name, arg) { return Object.hasOwn(this.ACTS, name) ? this.ACTS[name].call(this, ctx, arg) : undefined; },
};
