// 종 고르기 창: 새 게임의 주인공과 파트너. 이미 있는 동료는 동료 화면의 목록에서 고른다 (monlist.js)
'use strict';

EX.view.speciesPicker = {
  // done(종 번호), ids 고를 수 있는 종, back 뒤로 가기 (없으면 단추도 없다)
  // opts: { title, ok 확인 단추, back 뒤로 단추, note 위 설명, badge(종) 칸에 붙일 표시, detail(종) 확인 창에 붙일 글 }
  open(done, ids, back, opts = {}) {
    const list = ids.map(Number).sort(byDex);
    UI.open({
      title: opts.title || L('주인공이 될 포켓몬을 고르세요', 'Choose your Pokémon'), wide: true, cancel: false,
      html: this.html(list, back, opts), onOpen: (box, m) => this.wire(box, m, done, back, opts),
    });
  },
  html(list, back, opts) {
    const S = DATA.species, gens = [...new Set(list.map(sp => S[sp].g))].sort((a, b) => a - b);
    const cell = sp => `<button class="pk" data-id="${sp}" data-s="${esc(`${S[sp].n} ${S[sp].e} ${dexNo(sp)} ${sp}`.toLowerCase())}" data-g="${S[sp].g}" data-t="${S[sp].t.join(',')}">
      ${portraitImg(sp, 'portrait sm')}<span>${esc(S[sp].n)}</span>${opts.badge ? opts.badge(sp) : ''}</button>`;
    return `${opts.note ? `<p class="dim">${esc(opts.note)}</p>` : ''}<div class="picker-bar"><input id="pk-q" placeholder="${L('이름 / 영어 / 번호 검색', 'Search name / number')}" autocomplete="off">
      <select id="pk-g"><option value="">${L('전체 세대', 'All generations')}</option>${gens.map(g => `<option value="${g}">${L(`${g}세대`, `Gen ${g}`)}</option>`).join('')}</select>
      <select id="pk-t"><option value="">${L('전체 타입', 'All types')}</option>${DATA.types.map((t, i) => `<option value="${i + 1}">${t}</option>`).join('')}</select>
      <button class="btn sm ghost" id="pk-r">${L('무작위', 'Random')}</button>${back ? ` <button class="btn sm ghost" id="pk-back">${opts.back || L('← 방법 다시 고르기', '← Choose another way')}</button>` : ''}</div>
      <div class="picker" id="pk-grid">${list.map(cell).join('')}</div>`;
  },
  wire(box, m, done, back, opts) {
    const at = id => box.querySelector(id), q = at('#pk-q'), g = at('#pk-g'), t = at('#pk-t'), cells = () => [...box.querySelectorAll('.pk')];
    const filter = () => {
      const s = q.value.trim().toLowerCase();
      for (const b of cells()) b.style.display = (!s || b.dataset.s.includes(s)) && (!g.value || b.dataset.g === g.value) && (!t.value || b.dataset.t.split(',').includes(t.value)) ? '' : 'none';
    };
    q.oninput = g.onchange = t.onchange = filter;
    const ask = async sp => { if (await this.confirm(sp, opts)) { UI.close(m); done(sp); } };
    if (back) at('#pk-back').onclick = () => { UI.close(m); setTimeout(back, 0); };
    at('#pk-r').onclick = () => { const vis = cells().filter(b => b.style.display !== 'none'); if (vis.length) ask(+pick(vis).dataset.id); };
    at('#pk-grid').onclick = e => { const b = e.target.closest('.pk'); if (b) ask(+b.dataset.id); };
    setTimeout(() => q.focus(), 50);
  },
  // 고르기 전에 보이는 것: 타입, 특성, 처음 기술. 능력치 숫자는 보이지 않는다
  traits(sp) {
    return `<p class="center">${typeBadges(DATA.species[sp].t)}</p>
      <p class="center"><span class="dim">${L('특성', 'Ability')}</span> ${esc(abilityName(defaultAbility(sp)))}</p>
      <p class="center"><span class="dim">${L('기술', 'Moves')}</span> ${defaultMoves(sp, START_LEVEL).map(m => esc(DATA.moves[m].n)).join(' · ')}</p>`;
  },
  confirm(sp, opts) {
    return UI.confirm(esc(DATA.species[sp].n), `<div class="center">${portraitImg(sp, 'portrait big')}</div>${this.traits(sp)}
      ${opts.detail ? opts.detail(sp) : ''}`, opts.ok || L('이 포켓몬으로 한다', 'Choose this Pokémon'), L('다시 고른다', 'Choose again'));
  },
};
