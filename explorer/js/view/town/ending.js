// 거점 화면: 엔딩과 기록
'use strict';

(Tw => {

  // 🌍 엔딩 통계: 엔딩을 본 탐험대들의 기록 (하루에 한 번 갱신)
  async function showEndingStats() {
    let r;
    try { r = await Online.endingStats(); } catch (e) { UI.alert(L('엔딩 통계', 'Ending stats'), `<p>${esc(Online.why(e))}</p>`); return; }
    const d = r.d || {}, n = d.n || 0, me = Tw.save.endingRec || null, sum = d.sum || {};
    if (!n) { UI.alert(L('엔딩 통계', 'Ending stats'), L('<p>아직 엔딩을 본 탐험대가 없어요. 에리어 제로 최심부를 처음 완주한 탐험대가 첫 기록을 남겨요.</p><p class="dim">로그인한 탐험대만 집계돼요.</p>', '<p>No team has seen the ending yet. The first team to clear the Area Zero Depths sets the first record.</p><p class="dim">Only signed-in teams are counted.</p>')); return; }
    // ok: 보여 줄 값만 (첫 파트너는 처음에 고를 수 있는 포켓몬만, v1.11)
    const rank = (cat, name, mine, ok = () => true) => {
      const list = Object.entries(d[cat] || {}).filter(([k, c]) => c > 0 && ok(k)).sort((a, b) => b[1] - a[1]);
      const tot = list.reduce((t, [, c]) => t + c, 0);
      if (!tot) return `<p class="dim">${L('아직 기록이 없어요', 'No records yet')}</p>`;
      const row = ([k, c], i) => `<div class="row${String(mine) === k ? ' end-mine' : ''}"><b class="num">${i + 1}</b> ${name(k)}<span class="grow"></span><span>${c}${L('명', '')} <span class="dim">(${Math.round(c * 100 / tot)}%)</span></span></div>`;
      const mi = list.findIndex(([k]) => String(mine) === k);
      return list.slice(0, 5).map(row).join('') + (mi >= 5 ? `<div class="dim tiny">…</div>${row(list[mi], mi)}` : '');
    };
    const pk = k => DATA.species[k] ? `${portraitImg(+k, 'portrait xs')} ${esc(spName(+k))}` : `#${esc(k)}`;
    const dgn = k => esc(dungeonById(k)?.n || k);
    const avg = k => (sum[k] || 0) / n;
    const cmp = (label, k, fmt = x => Math.round(x).toLocaleString()) => `<div class="end-stat"><span>${label}</span><b>${fmt(avg(k))}</b>${me ? `<span class="dim">${L('나', 'you')} ${fmt(me[k] || 0)}</span>` : ''}</div>`;
    UI.open({ title: L('엔딩 통계', 'Ending stats'), wide: true, html: `<div class="ending end-global">
      <p class="center">${L(`엔딩을 본 탐험대 <b>${n}명</b>`, `Teams that saw the ending: <b>${n}</b>`)}${d.minDays != null ? L(` · 가장 빠른 탐험대 <b>${d.minDays}일째</b>`, ` · fastest team <b>day ${d.minDays}</b>`) : ''}</p>
      <h3>${L('평균 기록', 'Averages')} <span class="dim">${L('(엔딩을 본 순간)', '(when seeing the ending)')}</span></h3><div class="end-stats">
        ${cmp(L('엔딩까지 걸린 날', 'Days to the ending'), 'days', x => L(`${Math.round(x)}일`, `${Math.round(x)}`))}${cmp(L('플레이 시간', 'Play time'), 'sec', playText)}
        ${cmp(L('쓰러뜨린 적', 'Enemies defeated'), 'kills')}${cmp(L('내려간 계단', 'Stairs taken'), 'floors')}${cmp(L('쓰러뜨린 보스', 'Bosses defeated'), 'bosses')}${cmp(L('클리어한 던전', 'Dungeons cleared'), 'clears')}
        ${cmp(L('완료한 임무', 'Missions completed'), 'missions')}${cmp(L('친구 구조', 'Friend rescues'), 'rescues')}${cmp(L('쓰러진 횟수', 'Faints'), 'faints')}</div>
      <h3>${L('가장 많이 고른 첫 파트너', 'Most chosen first partners')}</h3>${rank('starter', pk, me && me.starter, k => starterIds().includes(+k))}
      <h3>${L('가장 오래 함께한 리더', 'Longest-serving leaders')}</h3>${rank('lead', pk, me && me.lead)}
      <h3>${L('처음 만난 이로치', 'First shiny encounters')}</h3>${rank('shiny', pk, me && me.shiny)}
      <h3>${L('👑 처음 함께한 초전설', '👑 First Box Legendaries')}</h3>${rank('ultra', pk, me && me.ultra)}
      <h3>${L('👑 처음 함께한 전설', '👑 First Legendaries')}</h3>${rank('legend', pk, me && me.legend)}
      <h3>${L('처음 쓰러진 던전', 'First faint dungeons')}</h3>${rank('faint', dgn, me && me.faint)}
      <h3>${L('가장 많이 도전한 던전', 'Most challenged dungeons')}</h3>${rank('most', dgn, me && me.most)}
      <p class="dim tiny center">${L(`로그인한 탐험대가 엔딩을 처음 본 순간의 기록만 세요 (계정마다 한 번, 누구의 기록인지는 남지 않음) · ${esc(r.day)} 기준, 하루에 한 번 갱신 · '처음' 기록은 v0.69부터 쌓인 것만`, `Counts only the record of the moment signed-in teams first saw the ending (once per account, anonymous) · as of ${esc(r.day)}, updated daily · 'first' records only from v0.69`)}</p></div>`,
      choices: [{ label: L('닫기', 'Close'), fn: () => {} }] });
  }
  const playText = sec => { const m = Math.floor((sec || 0) / 60); return m >= 60 ? L(`${Math.floor(m / 60)}시간 ${m % 60}분`, `${Math.floor(m / 60)}h ${m % 60}m`) : L(`${m}분`, `${m}m`); };
  // 엔딩 화면의 재료: 기록에서 뽑은 값과 칸을 만드는 함수
  function endingKit(first) {
    const s = Tw.save, st = s.stats || {}, f = s.firsts || {}, at = s.endingAt;
    const top = o => Object.entries(o || {}).sort((a, b) => b[1] - a[1])[0];
    const lead = top(s.usage && s.usage.lead), mate = top(s.usage && s.usage.party), most = top(s.usage && s.usage.dungeon);
    const shinyOf = sp => Tw.Roster.of(s, sp).some(c => c.shiny);
    const card = (sp, sub, face = 'Joyous', shiny = shinyOf(sp)) => DATA.species[sp] ? `<div class="end-card">${portraitImg(sp, 'portrait big', face, shiny)}<b>${esc(spName(sp))}</b><span class="dim">${sub}</span></div>` : '';
    const monCard = (id, sub) => { const c = Tw.mon(id); return c ? card(c.sp, sub, 'Joyous', c.shiny) : ''; };
    const none = `<p class="dim">${L('기록 없음 (v0.69부터 기록돼요)', 'No record (recorded from v0.69)')}</p>`;
    const dn = id => esc(dungeonById(id)?.n || id);
    const dexC = Progress.dexCounts();
    const ownN = Tw.Roster.dexOwned(s).size;
    const shinyN = SPECIES_IDS.filter(id => DATA.species[id].sh && Tw.shinyOk(+id)).length;
    const achN = Progress.ACH.filter(a => s.ach[a.id]).length;
    const legends = [...Tw.Roster.species(s)].filter(id => DATA.species[id]?.lg);
    const ultra = legends.filter(Tw.isUltra), legend = legends.filter(id => !Tw.isUltra(id));
    const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;
    const stat = (k, n) => `<div class="end-stat"><span>${k}</span><b>${n}</b></div>`;
    const sec = (i, title, body) => `<section class="end-sec" style="animation-delay:${i * 0.6}s"><h3>${title}</h3>${body}</section>`;
    return { first, s, st, f, at, lead, mate, most, card, monCard, none, dn, dexC, ownN, shinyN, achN, legends, ultra, legend, pct, stat, sec };
  }
  function endingEn({ first, s, st, f, at, lead, mate, most, card, monCard, none, dn, dexC, ownN, shinyN, achN, legends, ultra, legend, pct, stat, sec }) {
    let i = 0;
    return `<div class="ending">
      ${sec(i++, '', `<p class="end-title">Beyond the Depths of Area Zero</p><p class="center">${first ? 'After a long expedition, you reached the deepest part of the labyrinth.' : 'Your exploration record so far'}</p>
        ${at ? `<p class="center end-when">Reached the Area Zero Depths on <b>day ${at.day}</b>${at.sec ? ` · play time <b>${playText(at.sec)}</b>` : ''}</p>` : ''}<div class="end-cards">${monCard(s.current, 'Current leader')}</div>`)}
      ${sec(i++, 'Where it all began', `<div class="end-cards">${s.starter ? card(s.starter, 'Your first partner', 'Happy') : ''}</div>`)}
      ${sec(i++, 'Longest companions', lead || mate ? `<div class="end-cards">${lead ? monCard(lead[0], `${lead[1]} runs as leader`) : ''}${mate ? monCard(mate[0], `${mate[1]} runs as teammate`) : ''}</div>` : none)}
      ${sec(i++, 'First evolution', f.evolve ? `<div class="end-cards">${card(f.evolve.from, 'Before', 'Normal')}<span class="end-arrow">→</span>${card(f.evolve.to, `Day ${f.evolve.day}`)}</div>` : none)}
      ${sec(i++, 'First shiny encounter', f.shiny && DATA.species[f.shiny.sp] ? `<div class="end-cards"><div class="end-card">${portraitImg(f.shiny.sp, 'portrait big', 'Normal', true)}<b>${esc(spName(f.shiny.sp))}</b><span class="dim">Day ${f.shiny.day}</span></div></div>`
        : Object.keys(s.shinySeen || {}).length ? `<p class="dim center">Met shinies ${Object.values(s.shinySeen).reduce((a, b) => a + b, 0)} times (first shiny is recorded from v0.70)</p>` : '<p class="dim center">No shinies met yet</p>')}
      ${sec(i++, '👑 First legends on the team', `<div class="end-cards">${f.ultra ? card(f.ultra.sp, `Box Legendary · Day ${f.ultra.day}`, 'Determined') : ''}${f.legend ? card(f.legend.sp, `Legendary · Day ${f.legend.day}`, 'Determined') : ''}</div>
        ${!f.ultra && !f.legend ? (legends.length ? '' : none) : ''}
        <p class="dim center">Box Legendaries ${ultra.length} · Legendary/Mythical ${legend.length}</p>`)}
      ${sec(i++, 'Unforgettable moments', `<div class="end-stats">
        ${stat('First faint', f.faint ? `${dn(f.faint.dungeon)} ${f.faint.floor}F <span class="dim">(Day ${f.faint.day})</span>` : '<span class="dim">No record</span>')}
        ${stat('First rescue', f.rescue ? `${dn(f.rescue.dungeon)} ${f.rescue.floor || ''}F <span class="dim">(Day ${f.rescue.day})</span>` : '<span class="dim">No record</span>')}
        ${stat('Most challenged dungeon', most && dungeonById(most[0]) ? `${dn(most[0])} <span class="dim">(${most[1]} times)</span>` : '<span class="dim">No record</span>')}
        ${stat('First cleared dungeon', f.clear ? `${dn(f.clear.dungeon)} <span class="dim">(Day ${f.clear.day})</span>` : '<span class="dim">No record</span>')}</div>`)}
      ${sec(i++, 'Dex', `<div class="end-stats">
        ${stat('Pokémon met', `${dexC.seen} / ${dexC.total} (${pct(dexC.seen, dexC.total)}%)`)}
        ${stat('Pokémon defeated', `${dexC.beaten} / ${dexC.total} (${pct(dexC.beaten, dexC.total)}%)`)}
        ${stat('Pokémon recruited', `${ownN} / ${dexC.total} (${pct(ownN, dexC.total)}%)`)}
        ${stat('Shinies unlocked', `${shinyN}`)}</div>`)}
      ${sec(i++, 'Records', `<div class="end-stats">${stat('Records completed', `${achN} / ${Progress.ACH.length} (${pct(achN, Progress.ACH.length)}%)`)}</div>`)}
      ${sec(i++, 'Exploration log', `<div class="end-stats">
        ${stat('Days explored', `${s.day}`)}
        ${stat('Play time', s.playSec ? playText(s.playSec) : '<span class="dim">No record</span>')}
        ${stat('Enemies defeated', `${st.kills || 0}`)}
        ${stat('Stairs taken', `${st.floors || 0}`)}
        ${stat('Bosses defeated', `${st.bosses || 0}`)}
        ${stat('Dungeons cleared', `${Object.keys(s.cleared || {}).length}`)}
        ${stat('Missions completed', `${st.missions || 0}`)}
        ${stat('Friend rescues', `${st.rescues || 0}`)}
        ${stat('Evolutions', `${st.evolves || 0}`)}
        ${stat('Faints', `${st.faints || 0}`)}
        ${stat('Highest level', `Lv${st.maxLv || 0}`)}</div>`)}
      ${sec(i++, '', `<p class="end-title small">And the exploration goes on…</p><p class="center dim">Thank you for playing.</p>${Online.enabled() ? '<div class="btns center"><button class="btn" data-end-global>How did other teams do?</button></div>' : ''}`)}
    </div>`;
  }
  function endingKo({ first, s, st, f, at, lead, mate, most, card, monCard, none, dn, dexC, ownN, shinyN, achN, legends, ultra, legend, pct, stat, sec }) {
    let i = 0;
    return `<div class="ending">
      ${sec(i++, '', `<p class="end-title">에리어 제로 최심부를 넘어서</p><p class="center">${first ? '긴 탐험 끝에, 미궁의 가장 깊은 곳에 닿았다.' : '지금까지의 탐험 기록'}</p>
        ${at ? `<p class="center end-when"><b>${at.day}일째</b>${at.sec ? ` · 플레이 시간 <b>${playText(at.sec)}</b>` : ''}에 에리어 제로 최심부 도착</p>` : ''}<div class="end-cards">${monCard(s.current, '지금의 리더')}</div>`)}
      ${sec(i++, '모든 것의 시작', `<div class="end-cards">${s.starter ? card(s.starter, '처음 고른 파트너', 'Happy') : ''}</div>`)}
      ${sec(i++, '가장 오래 함께한 포켓몬', lead || mate ? `<div class="end-cards">${lead ? monCard(lead[0], `리더로 ${lead[1]}번 탐험`) : ''}${mate ? monCard(mate[0], `동료로 ${mate[1]}번 탐험`) : ''}</div>` : none)}
      ${sec(i++, '처음 진화시킨 포켓몬', f.evolve ? `<div class="end-cards">${card(f.evolve.from, '진화 전', 'Normal')}<span class="end-arrow">→</span>${card(f.evolve.to, `${f.evolve.day}일째`)}</div>` : none)}
      ${sec(i++, '처음 만난 이로치', f.shiny && DATA.species[f.shiny.sp] ? `<div class="end-cards"><div class="end-card">${portraitImg(f.shiny.sp, 'portrait big', 'Normal', true)}<b>${esc(spName(f.shiny.sp))}</b><span class="dim">${f.shiny.day}일째</span></div></div>`
        : Object.keys(s.shinySeen || {}).length ? `<p class="dim center">이로치를 ${Object.values(s.shinySeen).reduce((a, b) => a + b, 0)}번 만났어요 (처음 만난 이로치는 v0.70부터 기록돼요)</p>` : '<p class="dim center">아직 이로치를 만나지 못했어요</p>')}
      ${sec(i++, '👑 처음 함께한 전설', `<div class="end-cards">${f.ultra ? card(f.ultra.sp, `초전설 · ${f.ultra.day}일째`, 'Determined') : ''}${f.legend ? card(f.legend.sp, `전설 · ${f.legend.day}일째`, 'Determined') : ''}</div>
        ${!f.ultra && !f.legend ? (legends.length ? '' : none) : ''}
        <p class="dim center">함께하는 초전설 ${ultra.length}마리 · 전설·환상 ${legend.length}마리</p>`)}
      ${sec(i++, '잊지 못할 순간', `<div class="end-stats">
        ${stat('처음 쓰러진 곳', f.faint ? `${dn(f.faint.dungeon)} ${f.faint.floor}층 <span class="dim">(${f.faint.day}일째)</span>` : '<span class="dim">기록 없음</span>')}
        ${stat('처음 구조한 곳', f.rescue ? `${dn(f.rescue.dungeon)} ${f.rescue.floor || ''}층 <span class="dim">(${f.rescue.day}일째)</span>` : '<span class="dim">기록 없음</span>')}
        ${stat('가장 많이 도전한 던전', most && dungeonById(most[0]) ? `${dn(most[0])} <span class="dim">(${most[1]}번)</span>` : '<span class="dim">기록 없음</span>')}
        ${stat('처음 클리어한 던전', f.clear ? `${dn(f.clear.dungeon)} <span class="dim">(${f.clear.day}일째)</span>` : '<span class="dim">기록 없음</span>')}</div>`)}
      ${sec(i++, '도감', `<div class="end-stats">
        ${stat('만난 포켓몬', `${dexC.seen} / ${dexC.total} (${pct(dexC.seen, dexC.total)}%)`)}
        ${stat('쓰러뜨린 포켓몬', `${dexC.beaten} / ${dexC.total} (${pct(dexC.beaten, dexC.total)}%)`)}
        ${stat('영입한 포켓몬', `${ownN} / ${dexC.total} (${pct(ownN, dexC.total)}%)`)}
        ${stat('얻은 이로치', `${shinyN}종`)}</div>`)}
      ${sec(i++, '업적', `<div class="end-stats">${stat('달성한 업적', `${achN} / ${Progress.ACH.length} (${pct(achN, Progress.ACH.length)}%)`)}</div>`)}
      ${sec(i++, '탐험 기록', `<div class="end-stats">
        ${stat('탐험한 날', `${s.day}일`)}
        ${stat('플레이 시간', s.playSec ? playText(s.playSec) : '<span class="dim">기록 없음</span>')}
        ${stat('쓰러뜨린 적', `${st.kills || 0}마리`)}
        ${stat('내려간 계단', `${st.floors || 0}번`)}
        ${stat('쓰러뜨린 보스', `${st.bosses || 0}마리`)}
        ${stat('클리어한 던전', `${Object.keys(s.cleared || {}).length}곳`)}
        ${stat('완료한 임무', `${st.missions || 0}번`)}
        ${stat('친구 구조', `${st.rescues || 0}번`)}
        ${stat('진화', `${st.evolves || 0}번`)}
        ${stat('쓰러진 횟수', `${st.faints || 0}번`)}
        ${stat('최고 레벨', `Lv${st.maxLv || 0}`)}</div>`)}
      ${sec(i++, '', `<p class="end-title small">그리고 탐험은 계속된다…</p><p class="center dim">플레이해 주셔서 고맙습니다.</p>${Online.enabled() ? '<div class="btns center"><button class="btn" data-end-global>다른 탐험대는?</button></div>' : ''}`)}
    </div>`;
  }
  function showEnding(first, done = () => {}) {
    const kit = endingKit(first), html = LANG === 'en' ? endingEn(kit) : endingKo(kit);
    Sound.play('clear');
    UI.open({ title: first ? L('엔딩', 'Ending') : L('탐험 기록', 'Exploration log'), wide: true, html, choices: [{ label: L('마을로 돌아간다', 'Return to town'), fn: done }], cancel: done,
      onOpen: box => { const b = box.querySelector('[data-end-global]'); if (b) b.onclick = () => showEndingStats(); } });
  }

  Object.assign(Tw, { showEndingStats, showEnding });
})(EX.town);
