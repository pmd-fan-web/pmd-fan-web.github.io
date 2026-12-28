// 던전 화면: 상태 창, 지난 기록, 쓰러진 까닭, 도움말
'use strict';

(Dn => {
  // 능력치 (v1.02): 지닌 물건·증표·특성·혼자 탐험 보정까지 반영한 값 (원래 값은 괄호에). 능력 변화(랭크)는 따로
  function effStat(c, key) {
    const m = key === 'spe' ? (abVal(c, 'speedMul') || 1) * (heldOf(c).speedMul || 1) * (c.player && c.partners === 0 ? SOLO_STAT_MUL : 1) : statMul(c, key);
    return Math.abs(m - 1) < 0.001 ? `${c[key]}` : `${Math.floor(c[key] * m)} <span class="dim tiny">(${c[key]})</span>`;
  }
  const stageText = c => [...Object.entries(c.stages).filter(([, v]) => v).map(([k, v]) => `${STAT_NAMES[k] || k} ${v > 0 ? '+' : ''}${v}`), ...Object.entries(c.statMuls || {}).map(([k, e]) => `${STAT_NAMES[k]} ${Math.round(e.m * 100)}%`)].join(', ');
  function creatureInfo(c) {
    const st = stageText(c);
    return `<div class="row">${portraitImg(looksOf(c), 'portrait sm', 'Normal', c.shiny)}<div class="grow"><b>${esc(Dn.nm(c))}</b> Lv${c.lv} ${typeBadges(c.types)}
      <div>${c.boss ? 'HP ???' : `HP ${Math.max(0, c.hp)}/${c.maxhp}`}${c.status ? ` · <span class="warn">${STATUS_NAMES[c.status]}</span>` : ''}${c.boss ? L(' · 👑 보스', ' · 👑 Boss') : ''}${c.ally ? L(' · 🤝 동료', ' · 🤝 Teammate') : ''}</div>
      <div class="dim">${L('특성', 'Ability')} ${esc(abilityName(c.ability))}${c.item ? ` · ${L('가진 아이템', 'Carrying')} ${ITEMS[c.item].icon}${esc(ITEMS[c.item].n)}` : ''}${c.held ? ` · ${L('지닌 물건', 'Held')} ${esc(ITEMS[c.held].n)}` : ''}${st ? ` · ${L('능력 변화', 'Stat changes')} ${esc(st)}` : ''}</div></div></div>`;
  }
  // ── 2. 메시지 기록 / 내 상태
  // 쓰러졌을 때: 바로 끝내지 않고 마지막 메시지를 보여준다 (무엇에 맞고 쓰러졌는지)
  function faintReport(c) {
    const rows = Dn.LOG.slice(-25), end = () => Game.endRun('faint');
    UI.open({
      title: c.player ? L('쓰러지고 말았다...', 'You fainted...') : L(`${esc(jo(Dn.nm(c), '이'))} 쓰러지고 말았다...`, `${esc(Dn.nm(c))} fainted...`), wide: true,
      html: `<p class="dim">${L('쓰러지기 직전의 메시지', 'Messages just before fainting')}</p><div class="log-history">${rows.map(l => `<div${l.cls ? ` class="${l.cls}"` : ''}>${esc(l.text)}</div>`).join('')}</div>`,
      choices: [{ label: L('확인', 'OK'), fn: end }], cancel: end,
      onOpen: box => { const h = box.querySelector('.log-history'); if (h) h.scrollTop = h.scrollHeight; },
    });
  }
  // 메시지 기록 필터 (v0.92): 글로 분류한다 (먼저 맞는 쪽). 나머지는 전투
  const LOG_CATS = [['all', L('전체', 'All')], ['battle', L('전투', 'Battle')], ['item', L('아이템', 'Items')], ['grow', L('⭐ 성장', '⭐ Growth')], ['ally', L('동료·영입', 'Team')], ['floor', L('층·임무', 'Floor')]];
  const LOG_RULES = [
    ['grow', /레벨|배웠다|잊고|경험치|숙련도|진화|이로치|level|learned|Forgot|EXP|mastery|Evolv|shiny/i],
    ['ally', /동료|영입|아쉬운 듯 떠나|작전|탐험대에서 빠졌다|자리를 바꿨다|teammate|joined|recruit|left, looking|tactic|left the team|swapped places/i],
    ['item', /주웠다|주울 수|지니게|지녔다|가방|포켓|사용했다|던졌다|내려놓|손에 넣|샀다|팔았다|먹었다|배가|PP가|부활씨|열매|구슬|상점|켈리몬|의뢰품|[Pp]icked up|pick up|holding|bag|Poké[ .]|^Used |threw|Put down|^Got |Bought|Sold|^Ate |[Bb]elly|PP to|Reviver|Berry|Orb|Shop|Kecleon|[Rr]equested/],
    ['floor', /^— |임무|구조|의뢰|수배|계단|날씨|함정|탈출|층|[Mm]ission|[Rr]escue|[Oo]utlaw|[Ss]tairs|[Ww]eather|[Tt]rap|escape|[Ff]loor/],
  ];
  const logCat = text => (LOG_RULES.find(([, re]) => re.test(text)) || ['battle'])[0];
  let logFilter = 'all';
  function showLog() {
    if (!Dn.D) return;
    const t = Dn.now(), rows = Dn.LOG.filter(l => l.at <= t).slice(-300);
    UI.open({
      title: L('메시지 기록', 'Message log'), wide: true,
      html: `<div class="dex-tabs log-tabs">${LOG_CATS.map(([k, n]) => `<button class="${logFilter === k ? 'on' : ''}" data-lf="${k}">${n}</button>`).join('')}</div>
        <input class="log-q" placeholder="${L('글자로 찾기 (예: 이상해꽃, 효과가 굉장)', 'Search text (e.g. Venusaur, super effective)')}" autocomplete="off">
        <div class="log-history">${rows.map(l => `<div data-c="${logCat(l.text)}"${l.cls ? ` class="${l.cls}"` : ''}>${esc(l.text)}</div>`).join('')}</div>
        <p class="dim log-none" hidden>${L('조건에 맞는 메시지가 없다.', 'No matching messages.')}</p>`,
      choices: [{ label: L('닫기', 'Close'), fn: () => {} }],
      onOpen: box => {
        const h = box.querySelector('.log-history'), q = box.querySelector('.log-q'), none = box.querySelector('.log-none');
        const apply = () => {
          const w = q.value.trim();
          let n = 0;
          for (const el of h.children) { const ok = (logFilter === 'all' || el.dataset.c === logFilter) && (!w || el.textContent.includes(w)); el.hidden = !ok; if (ok) n++; }
          none.hidden = n > 0;
          box.querySelectorAll('[data-lf]').forEach(b => b.classList.toggle('on', b.dataset.lf === logFilter));
          h.scrollTop = h.scrollHeight;
        };
        box.querySelectorAll('[data-lf]').forEach(b => b.onclick = () => { logFilter = b.dataset.lf; apply(); });
        q.addEventListener('input', apply);
        q.addEventListener('keydown', e => e.stopPropagation());   // 글자 입력이 던전 조작키로 가지 않게
        apply();
      },
    });
  }
  function toggleMoveOff(c, id) {
    const ch = Dn.monOf(c); if (!ch) return;
    const s = new Set(ch.moveOff || []); s.has(id) ? s.delete(id) : s.add(id);
    ch.moveOff = [...s]; if (!ch.moveOff.length) delete ch.moveOff;
    Game.persist(); Dn.moveCache = '';
  }
  function showStatus() {
    if (!Dn.D) return;
    const team = [Dn.P(), ...Dn.allies().filter(a => a.hp > 0)];
    const row = (k, a, b) => `<tr><td>${k}</td><td><b>${a}</b></td><td class="dim">${b || ''}</td></tr>`;
    const stg = (p, i) => p.stages[i] ? `(${p.stages[i] > 0 ? '+' : ''}${p.stages[i]}${L('단계', '')})` : '';
    const body = p => {
      const st = stageText(p), lead = p === Dn.P();
      const need = Dn.expNeed(p.sp, p.lv + 1) - Dn.expNeed(p.sp, p.lv), have = (p.exp || 0) - Dn.expNeed(p.sp, p.lv);
      return `<div class="row">${portraitImg(looksOf(p), 'portrait', 'Normal', p.shiny)}<div class="grow"><b>${esc(Dn.nm(p))}</b> Lv${p.lv} ${typeBadges(p.types)}
          <div>HP ${p.hp}/${p.maxhp}${lead ? ` · ${L('배', 'Belly')} ${Math.floor(p.belly)}/100` : ''}${p.status ? ` · <span class="warn">${STATUS_NAMES[p.status]}</span>` : ''}</div>
          <div class="dim">${p.lv >= Dn.lvCap() ? `EXP ${L('최대', 'MAX')}` : `${L('다음 레벨까지', 'To next level')} ${need - have} EXP`} · ${lead ? `₽ ${Game.save.money}${Dn.run.money ? ` (${L('이번 탐험', 'this run')} +${Dn.run.money})` : ''} · ` : ''}${L('특성', 'Ability')} ${esc(abilityName(p.ability))} · ${L('지닌 물건', 'Held')} ${p.held ? `${ITEMS[p.held].icon}${esc(ITEMS[p.held].n)}` : L('없음', 'none')}</div></div></div>
        <table class="md-tbl">${row(STAT_NAMES[2], effStat(p, 'atk'), stg(p, 2))}${row(STAT_NAMES[3], effStat(p, 'def'), stg(p, 3))}
          ${row(STAT_NAMES[4], effStat(p, 'spa'), stg(p, 4))}${row(STAT_NAMES[5], effStat(p, 'spd'), stg(p, 5))}
          ${row(STAT_NAMES[6], effStat(p, 'spe'), stg(p, 6))}</table>
        ${st ? `<p>${L('능력 변화', 'Stat changes')}: ${esc(st)}</p>` : ''}
        ${Dn.timedEffects(p).length ? `<p>${L('효과', 'Effects')}: ${Dn.timedEffects(p).map(([i, n, tl]) => (tl == null ? L(`${i} ${n} (이 층에서)`, `${i} ${n} (this floor)`) : L(`${i} ${n} <b>${tl}</b>턴 남음`, `${i} ${n} <b>${tl}</b> turns left`))).join(' · ')}</p>` : ''}
        <div class="cc-moves">${p.moves.map(m => `<div class="move-row st-mv${Dn.moveOff(p, m.id) ? ' off' : ''}"><span class="grow">${moveLine(m.id, m.pp, m.max, p.mon)}${masteryStar(p.mon, m.id)}</span>${p.tf ? '' : `<button class="btn sm ${Dn.moveOff(p, m.id) ? 'ghost' : ''} mv-auto" data-off="${m.id}" title="${L('자동 전투·동료가 이 기술을 쓸지', 'Whether auto battle and teammates use this move')}">${Dn.moveOff(p, m.id) ? L('자동 OFF', 'Auto OFF') : L('자동 ON', 'Auto ON')}</button>`}</div>`).join('')}</div>
        <p class="dim tiny">${L(`자동 OFF인 기술은 자동 전투${lead ? '' : '와 동료'}가 쓰지 않아요${lead ? ' (직접 누르면 쓸 수 있어요)' : ''}. 캐릭터마다 기억해요.`, `Auto battle${lead ? '' : ' and teammates'} won't use moves set to Auto OFF${lead ? ' (you can still press them yourself)' : ''}. Remembered per character.`)}</p>
        ${Dn.monOf(p) && !Dn.D.dg.daily && !Dn.D.dg.pure ? EX.view.skills.html(Dn.monOf(p), !lead) : ''}
        ${lead && p.moves.length > 1 ? `<div class="btns"><button class="btn sm ghost" data-moveorder>${L('기술 순서 바꾸기', 'Reorder moves')}</button></div>` : ''}`;
    };
    const tabs = cur => team.length > 1 ? `<div class="btns st-tabs">${team.map((c, i) => `<button class="btn sm${c === cur ? '' : ' ghost'}" data-st="${i}">${i ? '' : '👑 '}${esc(Dn.nm(c))}</button>`).join(' ')}</div>` : '';
    UI.open({
      title: L('탐험대 상태', 'Team status'), wide: true,
      html: `<div class="st-wrap">${tabs(team[0])}${body(team[0])}</div>`,
      onOpen: (box, m) => box.addEventListener('click', e => {
        if (e.target.closest('[data-moveorder]')) { UI.close(m); setTimeout(() => moveOrder(showStatus), 0); return; }
        const cur = () => team[+(box.querySelector('.st-tabs .btn:not(.ghost)')?.dataset.st || 0)];
        if (EX.view.skills.click(e, id => { const c = cur(); Dn.loadAllSkills(); Game.persist(); box.querySelector('.st-wrap').innerHTML = tabs(c) + body(c); })) return;
        const off = e.target.closest('[data-off]');
        if (off) { const c = team[+(box.querySelector('.st-tabs .btn:not(.ghost)')?.dataset.st || 0)]; toggleMoveOff(c, +off.dataset.off); box.querySelector('.st-wrap').innerHTML = tabs(c) + body(c); return; }
        const b = e.target.closest('[data-st]'); if (!b) return;
        const c = team[+b.dataset.st]; box.querySelector('.st-wrap').innerHTML = tabs(c) + body(c);
      }),
      choices: [{ label: L('닫기', 'Close'), fn: () => {} }],
    });
  }

  // 던전 안에서 리더의 기술 순서 바꾸기 (v0.87): 위아래로 옮긴다. PP는 그대로, 마을의 캐릭터 기록과 이어하기 기록에도 바로 반영
  function moveOrder(back) {
    if (!Dn.D) return;
    Dn.stopAuto();
    const p = Dn.P();
    if (p.tf) { UI.alert(L('기술 순서', 'Move order'), L('<p>변신한 동안에는 기술 순서를 바꿀 수 없어요.</p>', "<p>You can't reorder moves while transformed.</p>")); return; }
    const list = () => p.moves.map((m, i) => { const d = DATA.moves[m.id]; return `<div class="row mo-row"><b class="mo-k">${i + 1}</b>
      <span class="grow"><span class="type" style="background:${TYPE_COLORS[d.t - 1]}">${typeName(d.t)}</span> ${esc(d.n)} <span class="dim">${m.pp}/${m.max}</span></span>
      <button class="btn sm ghost" data-mo="${i}" data-d="-1" ${i ? '' : 'disabled'}>▲</button><button class="btn sm ghost" data-mo="${i}" data-d="1" ${i < p.moves.length - 1 ? '' : 'disabled'}>▼</button></div>`; }).join('');
    const keep = () => {
      Dn.moveCache = '';
      const ids = p.moves.map(m => m.id), sv = Game.save;
      if (Dn.run.mode === 'normal' && Dn.monOf(p)) Dn.monOf(p).moves = ids;
      if (sv.run && sv.run.p) { const old = sv.run.p; const pp = ids.map(id => (p.moves.find(m => m.id === id) || {}).pp); sv.run.p = { ...old, moves: ids, pp }; }
      Game.persist();
    };
    UI.open({
      title: L('기술 순서 바꾸기', 'Reorder moves'), html: `<p class="dim">${L('▲▼로 순서를 바꿔요. 숫자키·기술 칸의 번호가 이 순서를 따릅니다.', 'Use ▲▼ to reorder. Number keys and move slots follow this order.')}</p><div class="mo-list">${list()}</div>`,
      onOpen: box => box.addEventListener('click', e => {
        const b = e.target.closest('[data-mo]'); if (!b || b.disabled) return;
        const i = +b.dataset.mo, j = i + +b.dataset.d;
        [p.moves[i], p.moves[j]] = [p.moves[j], p.moves[i]];
        box.querySelector('.mo-list').innerHTML = list(); keep();
      }),
      choices: [...(typeof back === 'function' ? [{ label: L('← 탐험대 상태', '← Team status'), fn: () => setTimeout(back, 0) }] : []), { label: L('닫기', 'Close'), fn: () => {} }],
    });
  }

  function showHelp() { UI.alert(L('조작법', 'Controls'), EX.view.guide.controls()); }

  Dn.hear('fainted', faintReport);
  Object.assign(Dn, { creatureInfo, showLog, showStatus, moveOrder, showHelp });
})(EX.dungeon);
