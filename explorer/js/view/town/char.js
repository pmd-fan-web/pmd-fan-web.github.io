// 거점 화면: 동료의 팀(한 마리의 상태와 바꿀 수 있는 것)과 팀 프리셋
'use strict';

(Tw => {
  function evoOptions(id) {
    const ch = Tw.mon(id);
    return DATA.species[ch.sp].v.map(([to, lv, item]) => {
      const itemId = item === 1 ? 'stone' : item === 2 ? 'link' : null;
      const hasItem = !itemId || Tw.save.bag.some(b => b.id === itemId) || Tw.save.storage[itemId] > 0;
      const req = [lv ? L(`Lv ${lv} 이상`, `Lv ${lv}+`) : '', itemId ? L(ITEMS[itemId].n + ' 필요', 'needs ' + ITEMS[itemId].n) : ''].filter(Boolean).join(', ');
      return { to, lv, itemId, ok: ch.lv >= lv && hasItem, req };
    });
  }

  // 능력치 칸 (v1.02): 지닌 물건(전용 도구 강화 포함·진화의휘석)으로 바뀐 값을 보여 주고, 원래 값은 괄호에
  const HELD_STAT_KEY = { atk: 'atkMul', def: 'defMul', spa: 'spaMul', spd: 'spdMul', spe: 'speedMul' };
  function heldStat(st, key, sp, held) {
    const base = st[key], h = held ? holdEffect({ sp: +sp, player: true }, held) : null;
    let m = (h && h[HELD_STAT_KEY[key]]) || 1;
    if (h && h.eviolite && (key === 'def' || key === 'spd') && DATA.species[sp].v.length) m *= 1.5;
    return m === 1 ? `${base}` : `<b class="up" title="${L('지닌 물건', 'Held item')} ×${+m.toFixed(2)}">${Math.floor(base * m)}</b> <span class="dim tiny">(${base})</span>`;
  }
  // 팀에서 한 마리를 골라 본다. 자주 보는 것은 카드에, 가끔 바꾸는 것은 접어 둔다
  function memberScreen() {
    const w = Tw.tmWho(), ch = Tw.mon(w);
    return `<div class="who">${[Tw.save.current, ...Tw.partyList()].map(id => Tw.faceBtn(id, { size: 'sm', on: id === w })).join('')}
        ${Tw.partyList().length < Tw.PARTY_MAX ? Tw.emptyFace() : ''}<button class="btn sm" data-act="party-add">${L('편집', 'Edit')}</button><button class="btn sm ghost" data-act="teams">${L('프리셋', 'Presets')}</button></div>
      <div class="cols member"><div>${memberCard(w, ch)}${teamBtns(w)}</div><div>${moveBox(w, ch)}<div class="folds">${memberFolds(w, ch)}</div></div></div>`;
  }
  // 다음 레벨까지 모은 경험치
  function expBar(ch) {
    const base = expFor(ch.sp, ch.lv), pct = ch.lv >= MAX_LEVEL ? 100 : clamp((ch.exp - base) / (expFor(ch.sp, ch.lv + 1) - base) * 100, 0, 100);
    return `<i class="xp" title="${L('경험치', 'EXP')} ${Math.floor(pct)}%"><i style="width:${pct}%"></i></i>`;
  }
  function memberCard(w, ch) {
    const sp = ch.sp, look = townLook(ch), d = DATA.species[look], st = applyBoost(calcStats(look, ch.lv), ch.boost), val = k => heldStat(st, k, sp, ch.held);
    const hp = st.maxhp + EX.systems.skills.monMod(ch, 'hp'), top = Math.max(hp, st.atk, st.def, st.spa, st.spd, st.spe), ab = townAbility(ch, Tw.entryAbility(sp, ch));
    const stat = (name, text, v) => `<div><span class="dim">${name}</span><span class="num">${text}</span><i class="sbar"><i style="width:${Math.round(v / top * 100)}%"></i></i></div>`;
    return `<div class="cc-top">${Tw.sceneHtml(w)}
        <div class="grow"><div class="cc-name">${esc(Tw.monName(w))} ${Tw.medalIcons(sp)}</div><div class="dim">${ch.nick || look !== sp ? `${esc(d.n)} · ` : ''}No.${dexNo(sp)}${Tw.Partner.is(Tw.save, w) ? ` <span class="tag">${L('파트너', 'Partner')}</span>` : ''}</div><div>${typeBadges(d.t)}</div>
        <div class="cc-lv">Lv <b>${ch.lv}</b></div>${expBar(ch)}</div></div>
      <div class="stat-bars">${stat('HP', hp, hp)}${stat(STAT_NAMES[2], val('atk'), st.atk)}${stat(STAT_NAMES[3], val('def'), st.def)}${stat(STAT_SHORT[4], val('spa'), st.spa)}${stat(STAT_SHORT[5], val('spd'), st.spd)}${stat(STAT_NAMES[6], val('spe'), st.spe)}</div>
      <div class="cc-ability">${L('특성', 'Ability')} <span class="ab-link" data-ability="${ab}">${esc(abilityName(ab))}</span></div>
      <div class="row"><span class="grow">${ch.held ? `${Tw.itemLabel(ch.held)}${EX.systems.holding.tag(ch)}<div class="dim tiny">${esc(ITEMS[ch.held].d)}</div>` : `<span class="dim">${L('지닌 물건 없음', 'No held item')}</span>`}${Tw.sosHeldNote(w)}</span>
        ${ch.held ? `<button class="btn sm ghost" data-act="unhold" data-arg="${w}">${L('빼기', 'Remove')}</button>` : ''}<button class="btn sm" data-act="hold" data-arg="${w}">${ch.held ? L('바꾸기', 'Change') : L('지니게 하기', 'Hold')}</button></div>`;
  }
  const moveBox = (w, ch) => `<div class="home-head"><h3>${L('기술', 'Moves')}</h3><button class="btn sm" data-act="set-moves" data-arg="${w}">${L('기술 설정', 'Set moves')}</button></div>
      <div class="cc-moves">${ch.moves.map(m => `<div class="move-row clickable" data-move="${m}" data-mon="${w}">${moveLine(m, undefined, undefined, w)}${masteryStar(w, m)}</div>`).join('') || `<div class="dim">${L('배운 기술이 없습니다', 'No moves learned')}</div>`}</div>`;
  // 이름, 리더와 파트너, 동료면 순서와 빼기
  function teamBtns(w) {
    const P = Tw.Partner, s = Tw.save, pl = Tw.partyList(), k = pl.indexOf(w), btn = (act, label, arg, off = false, cls = 'ghost') => `<button class="btn sm ${cls}" data-act="${act}" data-arg="${arg}"${off ? ' disabled' : ''}>${label}</button>`;
    return `<div class="btns member-btns">${btn('nick', L('이름', 'Name'), w)}${k < 0 ? btn('change-char', L('리더 변경', 'Change leader'), '') : btn('switch', L('리더로', 'Make leader'), w)}${P.canPair(s, w) ? btn('pair', L('파트너로', 'Make partner'), w) : ''}
      ${k >= 0 && pl.length > 1 ? btn('party-move', L('◀ 앞으로', '◀ Up'), `${w}:-1`, !k) + btn('party-move', L('뒤로 ▶', 'Down ▶'), `${w}:1`, k === pl.length - 1) : ''}${k < 0 || P.mustJoin(s, w) ? '' : btn('party-remove', L('팀에서 빼기', 'Leave team'), w, false, 'ghost danger')}</div>`;
  }
  // 리더 고르기: 팀에서 바로 고르거나, 모든 동료의 목록으로
  function leaderDialog() {
    const all = () => { Tw.goTo('team', 'all'); Tw.renderTown(); }, mates = Tw.partyList(); if (!mates.length) return all();
    UI.open({ title: L('리더 변경', 'Change leader'), cancel: () => {}, choices: [
      ...mates.map(id => ({ label: `${portraitImg(townLook(Tw.mon(id)), 'portrait xs', 'Normal', Tw.mon(id).shiny)} ${esc(Tw.monName(id))} <span class="dim">Lv${Tw.mon(id).lv}</span>`, fn: () => Tw.switchChar(id) })),
      { label: L('모든 동료에서 고르기', 'Choose from everyone'), fn: all }, { label: L('그만둔다', 'Cancel'), fn: () => {} }] });
  }
  // 접어 둔 칸: [이름, 제목, 내용, 처음부터 펼치는가]. 내용이 비면 나오지 않는다
  function memberFolds(w, wc) {
    const ch = wc, evos = evoOptions(w);
    return [
      ['evo', L('진화', 'Evolution'), evoFold(evos, ch), evos.some(e => e.ok)],
      ['raise', L('구미 · 영양제 · 사탕', 'Gummis · vitamins · candy'), raiseFold(w, wc)],
      ['skills', !EX.systems.iq.bonds(Tw.save, w) ? L('재능 · IQ 스킬', 'Talents · IQ skills') : L('재능 · IQ · 우정 스킬', 'Talents · IQ · bond skills'), EX.view.skills.html(wc)],
      ['learn', L('기술 배우기', 'Learn moves'), learnFold(w, wc)],
      ['ability', L('특성 바꾸기', 'Change Ability'), abilityFold(ch)],
      ['look', L('모습', 'Look'), lookFold(ch)],
      ['tera', L('배틀 기믹', 'Battle gimmicks'), EX.view.gimmick.teraRow(Tw.save, wc)],
      ['medal', L('메달', 'Medals'), Tw.medalSection(ch.sp)],
    ].filter(f => f[2].trim()).map(f => Tw.fold(...f)).join('');
  }
  const learnFold = (w, wc) => `<h4>${L('기술머신', 'TMs')} <span class="dim">${L('한 번 쓰면 사라진다', 'single use')}</span></h4>${Tw.tmSection(wc)}${Tw.sketchSection(w)}
      <h4>${L('교배기술', 'Egg Moves')} <span class="dim">${ITEMS.eggtm.icon}${ITEMS.eggtm.n} ×${Tw.ownedCount('eggtm')}</span></h4>${Tw.eggSection(wc)}
      <h4>${L('★ 숙련', '★ Mastery')} <span class="dim">${ITEMS.masterbook.icon}${ITEMS.masterbook.n} ×${Tw.ownedCount('masterbook')}</span></h4>${Tw.masterSection(wc)}`;
  const raiseFold = (w, wc) => `<div class="home-head"><h4>${L('구미', 'Gummis')}</h4><button class="btn sm" data-act="cafe" data-arg="${w}">${L('얼루기 카페에서', "At Spinda's Café")} IQ ×${EX.systems.cafe.B().mul}</button></div>${EX.view.skills.gummies(wc, Tw.ownedCount)}
      <h4>${L('영양제', 'Vitamins')}</h4>${vitaminSection(wc, w)}
      <div class="row"><span class="grow">${wc.boost && wc.boost.off ? L('영양제·구미 효과를 <b>꺼 두었습니다</b> (먹은 기록은 남아 있어요)', 'Vitamin and Gummi effects are <b>off</b> (what you ate is still recorded)') : L('영양제·구미 효과가 켜져 있습니다.', 'Vitamin and Gummi effects are on.')}</span>
        <button class="btn sm ghost" data-act="boost-toggle" data-arg="${w}">${wc.boost && wc.boost.off ? L('효과 켜기', 'Turn on') : L('효과 끄기', 'Turn off')}</button></div>
      <h4>${ITEMS.candy.icon} ${ITEMS.candy.n}</h4><div class="row"><span class="grow">${esc(Tw.monName(w))} <b>Lv${wc.lv}</b> · ${ITEMS.candy.n} ×${Tw.ownedCount('candy')}</span>
        <button class="btn sm" data-act="use-candy" data-arg="${w}" ${Tw.ownedCount('candy') && wc.lv < MAX_LEVEL ? '' : 'disabled'}>${L('먹이기', 'Feed')}</button></div>`;
  function abilityFold(ch) {
    const sp = ch.sp;
    return `<div class="dim">${ITEMS.abcapsule.icon}${ITEMS.abcapsule.n} ×${Tw.ownedCount('abcapsule')} · ${L('숨겨진 특성', 'Hidden Ability')} ${ITEMS.abpatch.icon}${ITEMS.abpatch.n} ×${Tw.ownedCount('abpatch')}</div>
      ${DATA.species[sp].ab.map(([aid, hid]) => { const cur = Tw.entryAbility(sp, ch) === aid, x = abilityDesc(aid); return `<div class="row">
        <div class="grow"><span class="ab-link" data-ability="${aid}">${esc(x.n)}</span>${hid ? ` <span class="dim">${L('(숨겨진 특성)', '(Hidden Ability)')}</span>` : ''}
        <div class="dim">${esc(x.dungeon || x.exact || x.d)}${x.none ? ` <span class="warn">${L('— 던전에서는 효과 없음', '— no effect in dungeons')}</span>` : ''}</div></div>
        <button class="btn sm${cur ? '' : ' ghost'}" data-act="set-ability" data-arg="${aid}" ${cur || !Tw.ownedCount(hid ? 'abpatch' : 'abcapsule') ? 'disabled' : ''}>${cur ? L('사용 중', 'In use') : `${ITEMS[hid ? 'abpatch' : 'abcapsule'].icon} ${L('바꾸기', 'Change')}`}</button></div>`; }).join('')}`;
  }
  function lookFold(ch) {
    const sp = ch.sp;
    return `${DATA.species[sp].sh ? `<div class="row">${portraitImg(sp, 'portrait sm', 'Normal', false)} ${portraitImg(sp, 'portrait sm', 'Normal', true)}
        <span class="grow">${ch.shiny ? L('이로치(색이 다른 모습)로 탐험합니다.', 'Exploring in its shiny colors.') : L('보통 모습으로 탐험합니다.', 'Exploring in its normal colors.')} <span class="dim">${L('(겉모습만 바뀝니다)', '(looks only)')}</span>${Tw.shinyOk(sp) ? '' : `<div class="dim tiny">${L('🔒 이 포켓몬이나 같은 진화 계열의 이로치를 쓰러뜨리거나 영입하면 고를 수 있어요', '🔒 Defeat or recruit a shiny of this Pokémon or its evolution line to unlock')}</div>`}</span>
        ${Tw.shinyOk(sp) ? `<button class="btn sm" data-act="toggle-shiny">${ch.shiny ? L('보통 모습으로', 'Normal colors') : L('이로치로', 'Shiny')}</button>` : ''}</div>` : ''}${formSection(ch)}`;
  }
  const evoFold = (evos, ch) => `${evos.length ? evos.map(e => `<div class="row">${portraitImg(e.to, 'portrait sm')}<div class="grow"><b>${esc(spName(e.to))}</b> ${typeBadges(DATA.species[e.to].t)}<div class="dim">${e.req}</div>${borrowNote(e.to) ? `<div class="dim tiny">${esc(borrowNote(e.to))}</div>` : ''}</div>
        <button class="btn sm" data-act="evolve" data-arg="${e.to}" ${e.ok ? '' : 'disabled'}>${L('진화', 'Evolve')}</button></div>`).join('') : `<p class="dim">${L('더 이상 진화하지 않습니다.', 'Does not evolve further.')}</p>`}${Tw.devolveSection(ch)}`;
  // ── 팀 프리셋 (v0.100): 리더 + 동료 구성을 TEAM_SLOTS개까지 저장 (애정몬 팀·하드 돌파 팀·이로치 팀 등). 지닌 물건·기술은 포켓몬마다 그대로 따라온다 ──
  const TEAM_SLOTS = 8;
  const teams = () => {
    Tw.save.teams = Tw.save.teams || [];
    while (Tw.save.teams.length < TEAM_SLOTS) Tw.save.teams.push({ name: L(`팀 ${Tw.save.teams.length + 1}`, `Team ${Tw.save.teams.length + 1}`), lead: null, party: [] });
    Tw.save.teams.forEach(t => { t.name = Tw.slotName(t.name); });
    return Tw.save.teams;
  };
  function nickDialog(id) {
    const ch = Tw.mon(id), sp = ch?.sp; if (!ch) return;
    let inp = null, did = false;
    const done = () => { if (did) return; did = true; const v = (inp ? inp.value : '').replace(/[<>&"']/g, '').trim().slice(0, Tw.NICK_MAX); if (v && v !== spName(sp)) ch.nick = v; else delete ch.nick; Tw.persist(); Tw.renderTown(); UI.toast(v && v !== spName(sp) ? L(`이제 ${josa(v, '이라고', '라고')} 불러요.`, `Now called ${v}.`) : L(`${spName(sp)}의 별명을 지웠어요.`, `Cleared ${spName(sp)}'s nickname.`)); };
    UI.open({ title: L(`✏ ${esc(spName(sp))}의 이름`, `✏ ${esc(spName(sp))}'s name`), html: `<p class="dim">${L(`${Tw.NICK_MAX}자까지. 비우면 원래 이름으로 돌아가요. 진화해도 별명은 그대로예요.`, `Up to ${Tw.NICK_MAX} characters. Leave blank for the original name. The nickname stays after evolving.`)}</p><input id="nick-in" maxlength="${Tw.NICK_MAX}" value="${esc(ch.nick || '')}" placeholder="${esc(spName(sp))}" autocomplete="off" style="width:100%">`,
      choices: [{ label: L('바꾸기', 'Change'), fn: done }, { label: L('그만둔다', 'Cancel'), fn: () => { did = true; } }],
      onOpen: (box, m) => { inp = box.querySelector('#nick-in'); inp.onkeydown = e => { if (e.key === 'Enter') { e.stopPropagation(); UI.close(m); done(); } }; setTimeout(() => { inp.focus(); inp.select(); }, 50); } });
  }
  function teamDialog() {
    const face = (id, lead) => Tw.mon(id) ? `<span class="team-mon${lead ? ' lead' : ''}" title="${esc(Tw.monName(id))}${lead ? L(' (리더)', ' (leader)') : ''}">${portraitImg(townLook(Tw.mon(id)), 'portrait xs', 'Normal', Tw.mon(id).shiny)}${lead ? '<i>★</i>' : ''}</span>` : '';
    const cur = [Tw.save.current, ...Tw.partyList()];
    UI.open({
      title: L('팀 프리셋', 'Team presets'), wide: true,
      html: `<p class="dim">${L('지금 리더와 동료를 저장해 두고, 버튼 하나로 다시 불러와요. 지닌 물건과 기술은 포켓몬마다 그대로예요.', 'Save your current leader and teammates and load them back with one button. Held items and moves stay with each Pokémon.')}</p>
        <div class="row"><span class="grow">${L('지금 팀', 'Current team')}: ${cur.map((id, i) => face(id, !i)).join('')}</span></div>
        ${teams().map((tm, i) => { const ok = tm.lead && Tw.mon(tm.lead), same = ok && tm.lead === Tw.save.current && tm.party.join() === Tw.partyList().join(); return `<div class="row preset"><div class="grow"><b>${esc(tm.name)}</b> <button class="btn sm ghost" data-team-name="${i}" title="${L('이름 바꾸기', 'Rename')}">✏</button>
          <div>${ok ? [tm.lead, ...tm.party].map((id, j) => face(id, !j)).join('') : `<span class="dim tiny">${L('비어 있음', 'empty')}</span>`}</div></div>
            <button class="btn sm" data-team-load="${i}" ${ok && !same ? '' : 'disabled'}>${same ? L('사용 중', 'In use') : L('불러오기', 'Load')}</button>
            <button class="btn sm ghost" data-team-save="${i}" title="${L('지금 리더와 동료를 이 칸에 저장', 'Save the current leader and teammates here')}">${L('저장', 'Save')}</button></div>`; }).join('')}`,
      choices: [{ label: L('닫기', 'Close'), fn: () => {} }],
      onOpen: (box, m) => box.addEventListener('click', e => {
        const b = e.target.closest('[data-team-load],[data-team-save],[data-team-name]'); if (!b || b.disabled) return;
        const i = +(b.dataset.teamLoad ?? b.dataset.teamSave ?? b.dataset.teamName), tm = teams()[i];
        if (b.dataset.teamSave != null) { tm.lead = Tw.save.current; tm.party = Tw.partyList().slice(); UI.toast(L(`${tm.name}에 지금 팀을 저장했어요.`, `Saved the current team to ${tm.name}.`)); }
        else if (b.dataset.teamLoad != null) {
          if (!Tw.mon(tm.lead)) return;
          Tw.Partner.setTeam(Tw.save, tm.lead, tm.party, Tw.PARTY_MAX);
          const lost = tm.party.filter(id => !Tw.mon(id)).length;
          UI.toast(L(`${tm.name}을(를) 불러왔어요.${lost ? ` (없는 포켓몬 ${lost}마리는 뺐어요)` : ''}`, `Loaded ${tm.name}.${lost ? ` (Removed ${lost} missing Pokémon)` : ''}`));
        } else {
          UI.close(m);
          let inp = null, did = false;
          const done = () => { if (did) return; did = true; const v = inp && inp.value.trim(); if (v) tm.name = v.slice(0, 12); Tw.persist(); setTimeout(teamDialog, 0); };
          return UI.open({ title: L('팀 이름', 'Team name'), html: `<input id="team-name" maxlength="12" value="${esc(tm.name)}" autocomplete="off" style="width:100%">`,
            choices: [{ label: L('바꾸기', 'Change'), fn: done }],
            onOpen: (bx, m2) => {
              inp = bx.querySelector('#team-name');
              inp.onkeydown = ev => { if (ev.key === 'Enter') { ev.stopPropagation(); UI.close(m2); done(); } };
              setTimeout(() => { inp.focus(); inp.select(); }, 50);
            }, cancel: () => { if (!did) { did = true; setTimeout(teamDialog, 0); } } });
        }
        Tw.persist(); Tw.renderTown(); UI.close(m); setTimeout(teamDialog, 0);
      }),
    });
  }
  // 폼체인지·메가진화 (js/forms.js): 고를 수 있는 모습은 여기서 고르고, 나머지는 던전에서 바뀌는 방법을 보여준다
  function formSection(ch) {
    const sp = ch.sp;
    const forms = FORMS_OF[sp] || [];
    if (!forms.length) return '';
    const sel = forms.filter(id => DATA.species[id].fc === 'select'), other = forms.filter(id => DATA.species[id].fc !== 'select');
    const need = id => FORM_NEEDS[id] && !Tw.Roster.owns(Tw.save, FORM_NEEDS[id]) ? FORM_NEEDS[id] : null;   // 먼저 영입해야 하는 포켓몬
    const card = (id, on, act) => `<button class="rcard ${on ? 'on' : ''}" ${act ? `data-act="set-form" data-arg="${id}"` : `data-dexpoke="${id}"`} ${need(id) ? `disabled title="${L(`${esc(jo(spName(need(id)), '을'))} 동료로 영입하면 고를 수 있어요`, `Recruit ${esc(spName(need(id)))} to unlock`)}"` : ''}>${portraitImg(id, 'portrait sm', 'Normal', ch.shiny)}<span>${esc(id === sp ? L('기본 모습', 'Base form') : spName(id))}</span>${id !== sp ? `<span class="dim">${typeBadges(DATA.species[id].t)}</span>` : ''}${need(id) ? `<span class="dim">🔒 ${L(`${esc(spName(need(id)))} 영입 필요`, `Needs ${esc(spName(need(id)))}`)}</span>` : ''}</button>`;
    const sf = START_FORMS[sp] && FORM_ID[START_FORMS[sp].fi];
    const startRow = sf ? `<div class="row">${portraitImg(sf, 'portrait sm', 'Normal', ch.shiny)}<div class="grow"><b>${L('시작 모습', 'Starting form')}</b> <span class="dim">${L(`탐험 첫 층을 ${esc(spName(sf))}${ch.startForm ? '으로 시작해요' : '으로 시작하지 않아요'}. 그 뒤로는 원래대로 바뀌어요.`, `${ch.startForm ? 'Starts' : "Doesn't start"} each run's first floor as ${esc(spName(sf))}. It changes back after that.`)}</span></div><button class="btn sm${ch.startForm ? '' : ' ghost'}" data-act="start-form" data-arg="${ch.id}">${ch.startForm ? L('켜짐', 'On') : L('켜기', 'Turn on')}</button></div>` : '';
    return `<h3>${L('다른 모습', 'Other forms')} <span class="dim">${L('(능력치·타입·특성이 바뀌고 기술은 그대로)', '(stats, types and Ability change; moves stay)')}</span></h3>${startRow}
      ${sel.length ? `<p class="dim">${L('던전에 들고 갈 모습을 고르세요.', 'Choose the form to take into dungeons.')}${sel.some(id => FORM_SIG[id]) ? L(` 모습마다 전용기가 있어요: ${sel.filter(id => FORM_SIG[id]).map(id => esc(DATA.moves[FORM_SIG[id]].n)).join(' · ')} (기술 설정에서)`, ` Each form has a signature move: ${sel.filter(id => FORM_SIG[id]).map(id => esc(DATA.moves[FORM_SIG[id]].n)).join(' · ')} (in move settings)`) : ''}${sel.some(id => DATA.species[id].sb) ? L(' 던전 그림은 아직 없어서 기본 모습으로 보여요.', ' No dungeon sprite yet, so it appears in its base form.') : ''}</p><div class="roster">${card(sp, !ch.form, true)}${sel.map(id => card(id, ch.form === id, true)).join('')}</div>` : ''}
      ${other.map(id => `<div class="row">${portraitImg(id, 'portrait sm', 'Normal', ch.shiny)}<div class="grow"><b>${esc(spName(id))}</b> ${typeBadges(DATA.species[id].t)}<div class="dim">${esc(formHowText(id))}</div></div></div>`).join('')}`;
  }
  function vitaminSection(ch, sp) {
    const b = ch.boost || {};
    return `<div class="vit-grid">${Object.entries(VITAMINS).map(([id, [n, k, sn, v]]) => {
      const cnt = b[k] || 0, own = Tw.ownedCount(id), full = !EX.systems.iq.vitOpen(ch, b, k);
      return `<div class="vit"><div><b>${sn}</b> <span class="dim">+${cnt * v}</span></div>
        <span class="pips">${'●'.repeat(cnt)}${'○'.repeat(VITAMIN_MAX - cnt)}</span>
        <button class="btn sm${own ? '' : ' ghost'}" data-act="vitamin" data-arg="${id}:${sp}" ${own && !full ? '' : 'disabled'} title="${esc(ITEMS[id].d)}">🥤 ${esc(n)} ×${own}</button></div>`;
    }).join('')}<div class="vit"><div><b>${L('최대 HP', 'Max HP')}</b> <span class="dim">+${b.berry || 0}</span></div>
        <button class="btn sm${Tw.ownedCount('sitrus') ? '' : ' ghost'}" data-act="sitrus" data-arg="${sp}" ${Tw.ownedCount('sitrus') ? '' : 'disabled'} title="${esc(ITEMS.sitrus.d)}">${ITEMS.sitrus.icon} ${esc(ITEMS.sitrus.n)} ×${Tw.ownedCount('sitrus')}</button></div></div>`;
  }

  Object.assign(Tw, { evoOptions, heldStat, expBar, formSection, memberScreen, leaderDialog, nickDialog, teamDialog });
})(EX.town);
