// 공용 UI: 모달, 선택지 메뉴, 토스트
'use strict';

const UI = (() => {
  const root = () => document.getElementById('modal-root');
  const stack = [], SCROLL_STEP = 80;
  // 마우스가 정말 움직였나: 창이 가만히 있는 마우스 밑에 뜨거나 목록이 굴러가도 브라우저는 같은 자리의 마우스 신호를 보낸다. 그것만으로 선택을 옮기지 않는다
  let mouse = null, moved = false;
  const track = e => { moved = e.type === 'mousemove' && !!mouse && (e.clientX !== mouse.x || e.clientY !== mouse.y); mouse = { x: e.clientX, y: e.clientY }; };
  for (const type of ['mousemove', 'mousedown']) window.addEventListener(type, track, true);

  // opts: { title, html, choices:[{label, fn, disabled, sub}], cancel:fn|false, wide, sticky, scroll }
  //  scroll: 읽는 창. 위아래 키(패드도)가 긴 내용을 먼저 굴리고, 끝에 닿으면 선택지를 옮긴다
  //  sticky (v1.11): 닫히지 않고 늘 맨 위에 있는 창 ('다른 창에서 진행 중'). 나중에 연 창은 그 아래에 들어가고, close·closeAll로도 닫히지 않는다
  function open(opts) {
    const el = document.createElement('div');
    el.className = 'modal-back';
    const box = document.createElement('div');
    box.className = 'modal pmd-box' + (opts.wide ? ' wide' : '');
    box.innerHTML = (opts.title ? `<div class="modal-title">${opts.title}</div>` : '') + (opts.html ? `<div class="modal-body">${opts.html}</div>` : '');
    const m = { el, box, opts, sel: 0, items: [], t0: performance.now() };
    // 닫을 수 있는 창에는 ✕ 버튼 (휴대폰에는 Esc 키가 없다)
    if (opts.cancel !== false) {
      const x = document.createElement('button');
      x.className = 'modal-x'; x.textContent = '✕'; x.title = L('닫기 (Esc)', 'Close (Esc)');
      x.onclick = () => { if (performance.now() - m.t0 > 300) cancel(m); };
      box.prepend(x);
    }
    if (opts.choices && opts.choices.length) {
      const list = document.createElement('div');
      list.className = 'choice-list';
      opts.choices.forEach((c, i) => {
        const b = document.createElement('button');
        b.className = 'choice';
        b.disabled = !!c.disabled;
        b.innerHTML = `<span class="cursor">▶</span><span class="lbl">${c.label}</span>` + (c.sub ? `<span class="sub">${c.sub}</span>` : '');
        b.onclick = () => { if (performance.now() - m.t0 > 300) choose(m, i); };   // 앞 창을 누른 클릭이 새 창까지 누르지 않게
        b.onmousemove = () => { if (moved && m.sel !== i) setSel(m, i); };
        list.appendChild(b);
        m.items.push(b);
      });
      box.appendChild(list);
      const di = opts.choices.findIndex(c => c.def && !c.disabled);   // def: 처음 고를 칸 (없으면 맨 위의 고를 수 있는 칸)
      m.sel = di >= 0 ? di : opts.choices.findIndex(c => !c.disabled);
      if (m.sel < 0) m.sel = 0;
      setSel(m, m.sel);
    }
    el.appendChild(box);
    el.addEventListener('mousedown', e => { if (e.target === el && opts.cancel !== false) cancel(m); });
    const si = opts.sticky ? -1 : stack.findIndex(x => x.opts.sticky);
    if (si >= 0) { root().insertBefore(el, stack[si].el); stack.splice(si, 0, m); }
    else { root().appendChild(el); stack.push(m); }
    if (opts.onOpen) opts.onOpen(box, m);
    return m;
  }
  function setSel(m, i) {
    m.sel = i;
    m.items.forEach((b, k) => b.classList.toggle('sel', k === i));
    m.items[i]?.scrollIntoView({ block: 'nearest' });
  }
  function close(m) {
    if (m.opts.sticky) return;
    const i = stack.indexOf(m);
    if (i >= 0) stack.splice(i, 1);
    m.el.remove();
  }
  function choose(m, i) {
    const c = m.opts.choices[i];
    if (!c || c.disabled) return;
    if (!c.keep) close(m);
    c.fn && c.fn();
  }
  function cancel(m) {
    close(m);
    if (typeof m.opts.cancel === 'function') m.opts.cancel();
  }
  // 모달이 열려 있으면 키 입력을 처리하고 true 반환
  function key(e) {
    const m = stack[stack.length - 1];
    if (!m) return false;
    if (e.target && e.target.tagName === 'INPUT') {
      if (e.code === 'Escape') { e.preventDefault(); if (m.opts.cancel !== false) cancel(m); }
      return true;
    }
    const n = m.items.length;
    const move = d => { if (!n) return; let i = m.sel; for (let k = 0; k < n; k++) { i = (i + d + n) % n; if (!m.items[i].disabled) break; } setSel(m, i); };
    const body = m.opts.scroll && m.box.querySelector('.modal-body'), rest = body ? body.scrollHeight - body.clientHeight : 0;
    const roll = d => { if (!(rest > 1) || (d > 0 ? body.scrollTop >= rest - 1 : body.scrollTop <= 0)) return false; body.scrollTop += d * SCROLL_STEP; return true; };
    switch (e.code) {
      case 'ArrowUp': case 'KeyW': case 'Numpad8': if (m.sel > 0 || !roll(-1)) move(-1); break;
      case 'ArrowDown': case 'KeyS': case 'Numpad2': if (!roll(1)) move(1); break;
      case 'Enter': case 'Space': case 'NumpadEnter': case 'KeyZ':
        if (performance.now() - m.t0 < 300) break;   // 앞 창(이야기 대사 등)을 넘기던 키가 새 창까지 바로 넘기지 않게 (클릭과 같은 0.3초)
        if (n) choose(m, m.sel); else if (m.opts.cancel !== false) cancel(m);
        break;
      case 'Escape': case 'KeyX': case 'Backspace':
        if (m.opts.cancel !== false) cancel(m);
        break;
      default:
        if (/^Digit[1-9]$/.test(e.code)) { const i = +e.code.slice(5) - 1; if (i < n && performance.now() - m.t0 >= 300) choose(m, i); }
        else return true;
    }
    e.preventDefault();
    return true;
  }
  const isOpen = () => stack.length > 0;
  const closeAll = () => { for (const m of stack.slice().reverse()) close(m); };

  // extra: 예/아니요 사이에 넣을 선택지 [{ label, value }] (고르면 그 value로 끝난다)
  function confirm(title, html, yesLabel = L('예', 'Yes'), noLabel = L('아니요', 'No'), extra = [], onOpen) {
    return new Promise(res => open({ title, html, onOpen, choices: [{ label: yesLabel, fn: () => res(true) }, ...extra.map(x => ({ label: x.label, fn: () => res(x.value) })), { label: noLabel, fn: () => res(false) }], cancel: () => res(false) }));
  }
  function alert(title, html, label = L('확인', 'OK')) {
    return new Promise(res => open({ title, html, choices: [{ label, fn: () => res() }], cancel: () => res() }));
  }
  function toast(text) {
    const t = document.createElement('div');
    t.className = 'toast pmd-box';
    t.textContent = text;
    document.body.appendChild(t);
    setTimeout(() => t.classList.add('out'), 1600);
    setTimeout(() => t.remove(), 2100);
  }
  return { open, close, key, isOpen, confirm, alert, toast, closeAll, top: () => stack[stack.length - 1] };
})();

// 포켓몬 표시용 작은 HTML 조각
function typeBadges(types) {
  return types.map(t => `<span class="type" style="background:${TYPE_COLORS[t - 1]}">${typeName(t)}</span>`).join('');
}
const portraitImg = (sp, cls = 'portrait', emotion = 'Normal', shiny = false) => portraitTag(Sprites.portrait(sp, emotion, shiny), cls);
function portraitTag(src, cls = 'portrait') {
  // 못 불러오면 GitHub 원래 주소로 한 번 더, 그래도 안 되면 숨긴다
  return `<img class="${cls}" loading="lazy" src="${src}" alt="" onerror="if(!this.dataset.r){this.dataset.r=1;this.src=spriteFallback(this.src)}else this.style.visibility='hidden'">`;
}
// 기술 상세 설명 (게임 내 실제 효과 기준)
const MOVE_CLS = L(['', '변화', '물리', '특수'], ['', 'Status', 'Physical', 'Special']);
const RANGE_DESC = L({ f: '바로 앞 1칸의 적', p: '바라보는 방향 직선 {N}칸(대각선 {M}칸) 안의 첫 번째 적', r: '주변 {R}칸(대각선 {A}칸) 안의 모든 적', s: '자기 자신' },
  { f: 'The foe on the tile in front', p: 'The first foe within {N} tiles in a straight line ahead ({M} diagonally)', r: 'All foes within {R} tiles ({A} diagonally)', s: 'Self' });
// 정해진 데미지를 주는 기술은 '고정 40'
// 위력의 표기는 본가 값이다 (EX.rules.moves.shown). 계산은 원작 자릿수
const powText = m => (m.fixed ? L('고정 ', 'fixed ') : '') + (EX.rules.moves.shown(m) || '');
function moveEffects(mid) {
  const m = DATA.moves[mid], out = [];
  if (m.hits) out.push(m.hits[0] === m.hits[1] ? L(`${m.hits[0]}회 연속으로 공격한다.`, `Hits ${m.hits[0]} times in a row.`) : L(`${m.hits[0]}~${m.hits[1]}회 연속으로 공격한다.`, `Hits ${m.hits[0]}–${m.hits[1]} times in a row.`));
  if (m.ail) out.push(L(`${m.c === 1 || m.ac >= 100 ? '' : m.ac + '% 확률로 '}상대를 ${m.ailPick ? m.ailPick.map(k => STATUS_NAMES[k]).join('·') + ' 중 하나의' : STATUS_NAMES[AILMENT_MAP[m.ail]]} 상태로 만든다.`,
    `${m.c === 1 || m.ac >= 100 ? 'Inflicts' : m.ac + '% chance to inflict'} ${m.ailPick ? 'one of ' + m.ailPick.map(k => STATUS_NAMES[k]).join('/') : STATUS_NAMES[AILMENT_MAP[m.ail]]} on the foe.`));
  if (m.sc) for (const [st, ch] of m.sc) {
    const self = m.ss || ch > 0, who = self ? '자신' : '상대';
    out.push(L(`${m.scc < 100 ? m.scc + '% 확률로 ' : ''}${who}의 ${jo(STAT_NAMES[st], '을')} ${Math.abs(ch)}단계 ${ch > 0 ? '올린다' : '내린다'}.`,
      `${m.scc < 100 ? m.scc + '% chance to ' + (ch > 0 ? 'raise' : 'lower') : (ch > 0 ? 'Raises' : 'Lowers')} ${self ? "the user's" : "the foe's"} ${STAT_NAMES[st]} by ${Math.abs(ch)} stage${Math.abs(ch) > 1 ? 's' : ''}.`));
  }
  if (m.h > 0) out.push(L(`최대 HP의 ${m.h}%를 회복한다.${m.h > BOSS_HEAL_MAX ? ` (보스가 쓰면 ${BOSS_HEAL_MAX}%)` : ''}`, `Restores ${m.h}% of max HP.${m.h > BOSS_HEAL_MAX ? ` (${BOSS_HEAL_MAX}% when a boss uses it)` : ''}`));
  if (m.dr > 0) out.push(L(`준 데미지의 ${DRAIN_PCT}%만큼 HP를 회복한다. (본가 ${m.dr}%에서 완화)`, `Restores HP equal to ${DRAIN_PCT}% of the damage dealt. (${m.dr}% in the original games)`));
  if (m.dr < 0) out.push(L(`준 데미지의 ${Math.round(-m.dr * RECOIL_MUL)}%만큼 반동 데미지를 받는다. (본가 ${-m.dr}%에서 완화)`, `Takes recoil equal to ${Math.round(-m.dr * RECOIL_MUL)}% of the damage dealt. (${-m.dr}% in the original games)`));
  if (m.fl) out.push(L(`${m.fl}% 확률로 상대를 풀죽게 한다 (1턴 행동 불가).`, `${m.fl}% chance to make the foe flinch (loses 1 turn).`));
  for (const [st, k] of m.scMul || []) out.push(L(`${m.scc < 100 ? m.scc + '% 확률로 ' : ''}상대의 ${jo(STAT_NAMES[st], '을')} ${k * 100}%로 떨어뜨린다.`, `${m.scc < 100 ? m.scc + '% chance to cut' : 'Cuts'} the foe's ${STAT_NAMES[st]} to ${k * 100}%.`));
  if (m.tox) out.push(L(`맹독: ${EX.data.statuses.tox.every}턴마다 ${EX.data.statuses.tox.damage} 데미지.`, `Badly poisoned: ${EX.data.statuses.tox.damage} damage every ${EX.data.statuses.tox.every} turns.`));
  if (m.mul === 2) out.push(L('데미지가 2배.', 'Damage is doubled.'));
  if (m.cr) out.push(L('급소에 맞기 쉽다.', 'High critical-hit ratio.'));
  return out;
}
// 숙련도가 이 기술에 주는 것: 위력·명중 (듣는 것만) / PP 까지 모두 한 줄로
const masteryHits = (mid, n) => { const g = masteryGain(DATA.moves[mid], n), p = Math.round(g.pow * 100); return [p && L(`위력 +${p}%`, `Power +${p}%`), g.acc && L(`명중 +${g.acc}`, `Acc. +${g.acc}`)].filter(Boolean); };
const masteryText = (mid, n) => [...masteryHits(mid, n), L(`PP 최대 +${Math.round(n * MASTERY_PP * 100)}%`, `Max PP +${Math.round(n * MASTERY_PP * 100)}%`), L(`${Math.round(n * MASTERY_FREE * 100)}% 확률로 PP를 쓰지 않음`, `${Math.round(n * MASTERY_FREE * 100)}% chance to use no PP`)].join(' · ');
// 위력·명중 숫자 옆에 붙는 숙련도의 몫: { p: ' +6%', a: ' +3' } (없으면 빈 글)
function masteryNums(mon, mid) {
  const g = masteryGain(DATA.moves[mid], mon ? masteryLevel(mon, mid) : 0), tag = s => ` <span class="mastery">+${s}</span>`;
  return { p: g.pow ? tag(Math.round(g.pow * 100) + '%') : '', a: g.acc ? tag(g.acc) : '' };
}
// 숙련도 표시: ★n (★0이면 비움) / 상세: 단계·효과·다음 단계까지
const masteryStar = (mon, mid) => { const n = mon ? masteryLevel(mon, mid) : 0; return n ? ` <span class="mastery" title="${L(`숙련도 ★${n}: `, `Mastery ★${n}: `)}${masteryText(mid, n)}">★${n}</span>` : ''; };
function masteryHtml(mon, mid) {
  const n = masteryLevel(mon, mid), u = masteryUses(mon, mid), ch = EX.systems.roster.find(Game.save, mon), name = ch.nick || spName(ch.sp);
  const next = n < MASTERY_MAX ? L(`다음 ★${n + 1}까지 ${masteryNeed(mid, n + 1) - u}번`, `${masteryNeed(mid, n + 1) - u} more to ★${n + 1}`) : L('최고 단계', 'max level');
  return `<div class="md-mastery">⭐ ${L(`${esc(name)}의 숙련도`, `${esc(name)}'s mastery`)} <b>★${n}</b> <span class="dim">(${L(`사용 ${u}번`, `used ${u} times`)} · ${next})</span><br><span class="dim">${masteryText(mid, n)}</span></div>`;
}
function moveDetailHtml(mid, pp, max, mon) {
  const m = DATA.moves[mid];
  const cls = MOVE_CLS[m.c], up = masteryNums(mon, mid);
  return `<div class="move-detail">
    <div class="md-head"><span class="type" style="background:${TYPE_COLORS[m.t - 1]}">${typeName(m.t)}</span> <b>${esc(m.n)}</b> <span class="dim">${cls}</span></div>
    <table class="md-tbl"><tr><td>${L('위력', 'Power')}</td><td>${powText(m) || '—'}${up.p}</td><td>${L('명중', 'Acc.')}</td><td>${m.a || L('반드시 명중', 'Never misses')}${up.a}</td><td>PP</td><td>${pp != null ? pp + '/' + max : m.pp}</td></tr></table>
    <div><span class="dim">${L('범위', 'Range')}</span> ${MOVE_RULES[mid]?.allyHeal ? L('같은 편 하나 (바로 앞, 없으면 주변 3칸에서 HP가 가장 적은 쪽)', 'One ally (in front, or the one with the least HP within 3 tiles)') : MOVE_RULES[mid]?.reach ? L(`앞 ${MOVE_RULES[mid].reach}칸 안의 첫 번째 적 (선공기)`, `The first foe within ${MOVE_RULES[mid].reach} tiles ahead (strikes first)`) : RANGE_DESC[m.r].replace('{N}', PROJ_RANGE).replace('{M}', EX.rules.body.reach(PROJ_RANGE, 1, 1)).replace('{R}', EX.data.balance.range.around).replace('{A}', EX.rules.body.reach(EX.data.balance.range.around, 1, 1))}</div>
    ${mon ? masteryHtml(mon, mid) : ''}
    ${moveRuleText(mid) ? `<div class="md-rule">⚑ ${L('던전 규칙', 'Dungeon rule')}: ${esc(moveRuleText(mid))}</div>` : ''}
    ${m.d ? `<p class="md-flavor">${esc(m.d)}</p>` : ''}
    ${moveEffects(mid).map(e => `<div class="md-eff">• ${esc(e)}</div>`).join('')}
    ${mon ? EX.view.gmax.moveLine((EX.systems.roster.find(Game.save, mon) || {}).sp, m) : ''}
  </div>`;
}
function showMoveInfo(mid, pp, max, mon) { UI.alert(L('기술 정보', 'Move info'), moveDetailHtml(mid, pp, max, mon)); }

// mon: 그 개체의 숙련도가 더하는 위력·명중도 보인다
function moveLine(mid, pp, max, mon) {
  const m = DATA.moves[mid];
  const rng = rangeShort(mid);
  const cls = MOVE_CLS[m.c], up = masteryNums(mon, mid);
  return `<span class="type" style="background:${TYPE_COLORS[m.t - 1]}">${typeName(m.t)}</span> <b>${esc(m.n)}</b>
    <span class="dim">${cls}${powText(m) ? L(' 위력 ', ' Pow ') + powText(m) + up.p : ''}${m.a ? L(' 명중 ', ' Acc ') + m.a + up.a : ''} · ${rng}</span>
    ${pp != null ? `<span class="pp">${pp}/${max}</span>` : `<span class="pp">PP ${m.pp}</span>`}`;
}
