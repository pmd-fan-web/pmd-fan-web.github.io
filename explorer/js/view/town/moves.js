// 거점 화면: 기술머신·스케치·교배기술·숙련맥스의 칸, 기술 설정 창
'use strict';

(Tw => {
  function tmSection(ch) {
    const sp = ch.sp;
    const own = Tw.ownedTMs(), knownSet = new Set(Tw.knownMoves(sp, ch));   // 레벨로 이미 배운 기술은 기술머신을 쓸 필요가 없다 (예전에는 '배울 수 있음'으로 떴다)
    const learned = (ch.tms || []).filter(m => DATA.moves[m]);
    let h = learned.length ? `<div class="dim">${L('배운 기술', 'Learned')}: ${learned.map(m => `<span class="ab-link" data-move="${m}">${esc(DATA.moves[m].n)}</span>`).join(', ')}</div>` : '';
    if (!own.length) return h + `<p class="dim">${L('가진 기술머신이 없습니다. 상점의 기술머신 탭에서 팔고, 던전에서 드물게 주울 수 있어요.', 'No TMs. The shop sells them in its TMs tab, and they are rarely found in dungeons.')}</p>`;
    const rows = own.map(id => {
      const it = ITEMS[id], ok = canLearnTM(sp, it.mv), known = knownSet.has(it.mv);
      return { id, it, usable: ok && !known, ok, known };
    }).sort((a, b) => b.usable - a.usable || a.it.no - b.it.no);
    const usable = rows.filter(r => r.usable).length;
    const cnt = id => (Tw.save.storage[id] || 0) + Tw.save.bag.filter(b => b.id === id).length;
    return h + `<div class="tm-bar"><span>${L(`가진 기술머신 <b>${own.length}</b>종 · 지금 배울 수 있는 것 <b>${usable}</b>종`, `TMs owned <b>${own.length}</b> · learnable now <b>${usable}</b>`)}</span>
        <input class="tm-q" placeholder="${L('기술 이름 검색', 'Search move name')}" autocomplete="off">
        <label class="chk inline"><input type="checkbox" class="tm-only" checked> ${L('배울 수 있는 것만', 'Learnable only')}</label></div>
      <div class="tm-box">${rows.map(r => `<div class="row tm-item" data-s="${esc(r.it.n.toLowerCase())}" data-u="${r.usable ? 1 : 0}"${r.usable ? '' : ' style="display:none"'}>
        <span class="grow">💿 <span class="ab-link" data-move="${r.it.mv}">${esc(r.it.n)}</span>${cnt(r.id) > 1 ? ` <span class="dim">×${cnt(r.id)}</span>` : ''}
        <span class="${r.ok ? 'dim' : 'warn'}">${r.known ? L('이미 배움 (기술 설정에서 고를 수 있음)', 'Already learned (choose in move settings)') : r.ok ? '' : L('배울 수 없음', "Can't learn")}</span></span>
        <button class="btn sm" data-act="use-tm" data-arg="${r.id}" ${r.usable ? '' : 'disabled'}>${L('사용', 'Use')}</button></div>`).join('')}
        <p class="dim tm-empty"${usable ? ' style="display:none"' : ''}>${L('조건에 맞는 기술머신이 없습니다.', 'No matching TMs.')}</p></div>`;
  }
  // 루브도 스케치로 배운 기술 지우기: 지우면 스케치 횟수가 하나 돌아온다
  function sketchSection(id) {
    const list = ((Tw.save.sketched || {})[id] || []).filter(m => DATA.moves[m]);
    if (!list.length) return '';
    return `<h3>${L('✏️ 스케치한 기술', '✏️ Sketched moves')} <span class="dim">${L('(지우면 스케치 횟수가 하나 돌아옵니다)', '(forgetting one gives back a Sketch use)')}</span></h3>
      ${list.map(m => `<div class="row"><span class="grow"><span class="ab-link" data-move="${m}">${esc(DATA.moves[m].n)}</span></span>
        <button class="btn sm ghost" data-act="forget-sketch" data-arg="${m}">${L('지우기', 'Forget')}</button></div>`).join('')}`;
  }
  async function forgetSketch(mid) {
    const id = Tw.tmWho(), ch = Tw.mon(id), list = (Tw.save.sketched || {})[id] || [];
    if (!list.includes(mid) || !DATA.moves[mid]) return;
    if (!(await UI.confirm(L('스케치한 기술 지우기', 'Forget a sketched move'), L(`<p>${esc(Tw.monName(id))}의 ${esc(jo(DATA.moves[mid].n, '을'))} 지웁니다.</p><p class="dim">스케치 횟수가 하나 돌아옵니다.</p>`, `<p>${esc(Tw.monName(id))} forgets ${esc(DATA.moves[mid].n)}.</p><p class="dim">You get one Sketch use back.</p>`), L('지운다', 'Forget'), L('그만둔다', 'Cancel')))) return;
    Tw.dropSketch(id, ch, list, mid);
    Tw.renderTown(); UI.toast(L(`${jo(DATA.moves[mid].n, '을')} 지웠습니다.`, `Forgot ${DATA.moves[mid].n}.`));
  }
  async function useTM(id) {
    const who = Tw.tmWho(), ch = Tw.mon(who), it = ITEMS[id], mv = DATA.moves[it.mv];
    if (!canLearnTM(ch.sp, it.mv)) return;
    if (!(await UI.confirm(L('기술머신', 'TM'), L(`<p>${esc(jo(it.n, '을'))} 사용해서 ${esc(Tw.monName(who))}에게 ${esc(jo(mv.n, '을'))} 가르칩니다.</p><p class="dim">기술머신은 사라집니다.</p>`, `<p>Use ${esc(it.n)} to teach ${esc(mv.n)} to ${esc(Tw.monName(who))}.</p><p class="dim">The TM will be used up.</p>`), L('사용한다', 'Use'), L('그만둔다', 'Cancel')))) return;
    if (Tw.spendTM(id, ch)) { Tw.renderTown(); UI.toast(L(`${jo(mv.n, '을')} 배웠습니다!`, `Learned ${mv.n}!`)); return; }
    Tw.renderTown();
    UI.open({
      title: L(`${esc(mv.n)} — 잊을 기술 선택`, `${esc(mv.n)} — choose a move to replace`), html: `${moveDetailHtml(it.mv)}<p>${L('기술을 4개 알고 있습니다. 지금 바꿀 기술을 고르세요.', 'You know 4 moves. Pick one to replace now.')}</p>`,
      choices: [...ch.moves.map((m, i) => ({ label: moveLine(m), fn: () => { Tw.swapMove(ch, i, it.mv); Tw.renderTown(); UI.toast(L(`${jo(mv.n, '을')} 배웠습니다!`, `Learned ${mv.n}!`)); } })),
        { label: L('지금은 바꾸지 않는다 (나중에 기술 설정에서 넣을 수 있음)', "Don't replace now (set it later in move settings)"), fn: () => {} }],
    });
  }
  // 교배기술: 교배기술머신 하나로 그 포켓몬(진화 전 모습 포함)의 교배기술 하나를 배운다. 배운 기술은 기술머신으로 배운 기술과 같이 ch.tms에 남는다
  function eggSection(ch) {
    const sp = ch.sp;
    const eggs = eggMovesOf(sp), knownSet = new Set(Tw.knownMoves(sp, ch));
    if (!eggs.length) return `<p class="dim">${L('이 포켓몬은 교배기술이 없습니다.', 'This Pokémon has no Egg Moves.')}</p>`;
    const have = Tw.ownedCount('eggtm');
    return `<div class="tm-box">${eggs.map(m => { const known = knownSet.has(m); return `<div class="row">
      <span class="grow">🥚 <span class="ab-link" data-move="${m}">${esc(DATA.moves[m].n)}</span> <span class="dim">${known ? L('배움', 'learned') : ''}</span></span>
        <button class="btn sm" data-act="learn-egg" data-arg="${m}" ${known || !have ? 'disabled' : ''}>${L('배우기', 'Learn')}</button></div>`; }).join('')}</div>
      ${have ? '' : `<p class="dim">${L('교배기술머신이 없습니다. 상점의 기술머신 탭에서 늘 팔고, 던전에서 드물게 주울 수 있어요.', 'No Egg Move TMs. Always sold in the shop TMs tab and rarely found in dungeons.')}</p>`}`;
  }
  // 숙련맥스 (v0.98): 지금 쓰는 기술 중 하나를 골라 숙련도를 ★10까지 채운다 (save.mastery[개체][기술] = ★10에 필요한 횟수)
  function masterSection(ch) {
    const have = Tw.ownedCount('masterbook'), mv = ch.moves.length ? ch.moves : defaultMoves(ch.sp, ch.lv);
    return `<div class="tm-box">${mv.filter(m => DATA.moves[m]).map(m => { const lv = masteryLevel(ch.id, m), full = lv >= MASTERY_MAX; return `<div class="row">
      <span class="grow"><span class="ab-link" data-move="${m}">${esc(DATA.moves[m].n)}</span> <span class="dim">★${lv}</span></span>
      <button class="btn sm" data-act="master-book" data-arg="${m}" ${full || !have ? 'disabled' : ''}>${full ? L('최대', 'Max') : L(`★${MASTERY_MAX}으로`, `To ★${MASTERY_MAX}`)}</button></div>`; }).join('')}</div>
      ${have ? `<p class="dim tiny">${L('지금 기술 칸에 넣은 기술만 고를 수 있어요. 다른 기술은 기술 설정에서 넣은 뒤에 쓰세요.', 'Only moves currently set can be chosen. Set others in move settings first.')}</p>` : ''}`;
  }
  async function useMasterBook(mid) {
    const id = Tw.tmWho(), it = ITEMS.masterbook, mv = DATA.moves[mid];
    if (!mv || !Tw.ownedCount('masterbook') || masteryLevel(id, mid) >= MASTERY_MAX) return;
    if (!(await UI.confirm(it.n, L(`<p>${it.icon} ${esc(jo(it.n, '을'))} 써서 ${esc(Tw.monName(id))}의 <b>${esc(mv.n)}</b> 숙련도를 ★${masteryLevel(id, mid)} → <b>★${MASTERY_MAX}</b>으로 올립니다.</p>
      <p class="dim">${masteryText(mid, MASTERY_MAX)}</p>`, `<p>Use ${it.icon} ${esc(it.n)} to raise ${esc(Tw.monName(id))}'s <b>${esc(mv.n)}</b> mastery ★${masteryLevel(id, mid)} → <b>★${MASTERY_MAX}</b>.</p>
      <p class="dim">${masteryText(mid, MASTERY_MAX)}</p>`), L('쓴다', 'Use'), L('그만둔다', 'Cancel')))) return;
    Tw.fillMastery(id, mid);
    Tw.renderTown();
    UI.toast(L(`${Tw.monName(id)}의 ${mv.n} 숙련도가 ★${MASTERY_MAX}이 되었다!`, `${Tw.monName(id)}'s ${mv.n} mastery reached ★${MASTERY_MAX}!`));
  }
  async function learnEgg(mid) {
    const id = Tw.tmWho(), ch = Tw.mon(id), it = ITEMS.eggtm, mv = DATA.moves[mid];
    if (!eggMovesOf(ch.sp).includes(mid) || (ch.tms || []).includes(mid) || !Tw.ownedCount('eggtm')) return;
    if (!(await UI.confirm(L('교배기술', 'Egg Move'), `<p>${L(`${it.icon} ${esc(jo(it.n, '을'))} 사용해서 ${esc(Tw.monName(id))}에게 ${esc(jo(mv.n, '을'))} 가르칩니다.`, `Use ${it.icon} ${esc(it.n)} to teach ${esc(mv.n)} to ${esc(Tw.monName(id))}.`)}</p>${moveDetailHtml(mid)}<p class="dim">${L(`교배기술머신 1개가 사라집니다. (가진 개수 ${Tw.ownedCount('eggtm')})`, `Uses 1 ${it.n}. (have ${Tw.ownedCount('eggtm')})`)}</p>`, L('배운다', 'Learn'), L('그만둔다', 'Cancel')))) return;
    if (Tw.spendEggTM(ch, mid)) { Tw.renderTown(); UI.toast(L(`${jo(mv.n, '을')} 배웠습니다!`, `Learned ${mv.n}!`)); return; }
    Tw.renderTown();
    UI.open({
      title: L(`${esc(mv.n)} — 잊을 기술 선택`, `${esc(mv.n)} — choose a move to replace`), html: L('<p>기술을 4개 알고 있습니다. 지금 바꿀 기술을 고르세요.</p>', '<p>You know 4 moves. Pick one to replace now.</p>'),
      choices: [...ch.moves.map((m, i) => ({ label: moveLine(m), fn: () => { Tw.swapMove(ch, i, mid); Tw.renderTown(); UI.toast(L(`${jo(mv.n, '을')} 배웠습니다!`, `Learned ${mv.n}!`)); } })),
        { label: L('지금은 바꾸지 않는다 (나중에 기술 설정에서 넣을 수 있음)', "Don't replace now (set it later in move settings)"), fn: () => {} }],
    });
  }
  // 기술 설정의 거르기 (v0.102 보강): 타입 · 물리/특수/변화 · 앞/원거리/주변/자신. 고른 기술은 걸러져도 그대로 남는다
  function moveFilterBar(ids) {
    const types = [...new Set(ids.map(id => DATA.moves[id].t))].sort((a, b) => a - b);
    const sel = (k, opts) => `<select data-mf="${k}"><option value="">${L({ t: '모든 타입', c: '물리·특수·변화', r: '모든 범위' }, { t: 'All types', c: 'All categories', r: 'All ranges' })[k]}</option>${opts.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select>`;
    return `<div class="row move-filter">${sel('t', types.map(t => [t, typeName(t)]))} ${sel('c', [[2, MOVE_CLS[2]], [3, MOVE_CLS[3]], [1, MOVE_CLS[1]]])} ${sel('r', Object.entries(RANGE_SHORT_N))}
      <label class="chk inline"><input type="checkbox" data-mf="on"> ${L('고른 기술만', 'Selected only')}</label></div>`;
  }
  function wireMoveFilter(box) {
    const apply = () => {
      const f = k => box.querySelector(`[data-mf="${k}"]`)?.value || '', on = box.querySelector('[data-mf="on"]')?.checked;
      box.querySelectorAll('.move-pick .move-row').forEach(r => { r.hidden = (f('t') && r.dataset.mt !== f('t')) || (f('c') && r.dataset.mc !== f('c')) || (f('r') && r.dataset.mr !== f('r')) || (on && !r.querySelector('input').checked); });
    };
    box.querySelectorAll('[data-mf]').forEach(e => e.onchange = apply);
  }
  function setMoves(who = Tw.save.current) {
    const ch = Tw.mon(who), sp = ch.sp;
    // 진화 전 모습이 이 레벨까지 배우는 기술과 지금 쓰고 있는 기술도 고를 수 있다 (진화해도 잊지 않는다)
    const egg = new Set(eggMovesOf(sp));
    const all = Tw.knownMoves(sp, ch);
    if (!all.length) { UI.alert(L('기술 설정', 'Move settings'), L('<p>배울 수 있는 기술이 없습니다.</p>', '<p>No moves to learn.</p>')); return; }
    const sel = new Set(ch.moves);
    UI.open({
      title: L(`${esc(Tw.monName(who))} 기술 설정 (최대 4개)`, `${esc(Tw.monName(who))}'s moves (up to 4)`), wide: true,
      html: `<p class="dim">${L('현재 레벨까지 배울 수 있는 기술(진화 전 모습과 지금 고른 모습의 기술 포함), 기술머신·🧬교배기술머신으로 배운 기술 중에서 자유롭게 고르세요. <b>?</b>를 누르면 기술 설명을 볼 수 있습니다.', 'Freely choose from moves learnable up to the current level (including pre-evolutions and the chosen form) and moves learned by TM or 🧬 Egg Move TM. Tap <b>?</b> for move details.')}</p>${moveFilterBar(all)}<div class="move-pick">${all.map(id => `<label class="move-row" data-mt="${DATA.moves[id].t}" data-mc="${DATA.moves[id].c}" data-mr="${DATA.moves[id].r}"><input type="checkbox" value="${id}" ${sel.has(id) ? 'checked' : ''}> ${moveLine(id)}${egg.has(id) && !learnableUpTo(sp, MAX_LEVEL).includes(id) ? ` <span class="tag" title="${L('교배기술', 'Egg Move')}">🥚</span>` : ''}${masteryStar(who, id)}<span class="info" data-move="${id}" data-mon="${who}" title="${L('기술 정보', 'Move info')}">?</span></label>`).join('')}</div>`,
      choices: [{ label: L('저장', 'Save'), fn: () => { Tw.saveMoves(ch, [...sel]); Tw.renderTown(); } }, { label: L('취소', 'Cancel'), fn: () => {} }],
      onOpen: box => {
        wireMoveFilter(box);
        box.querySelectorAll('.move-pick input[type=checkbox]').forEach(cb => cb.onchange = () => {
          const id = +cb.value;
          if (cb.checked) { if (sel.size >= 4) { cb.checked = false; UI.toast(L('기술은 4개까지 고를 수 있습니다.', 'You can choose up to 4 moves.')); return; } sel.add(id); }
          else sel.delete(id);
        });
      },
    });
  }

  Object.assign(Tw, { tmSection, sketchSection, forgetSketch, useTM, eggSection, masterSection, useMasterBook, learnEgg, setMoves });
})(EX.town);
