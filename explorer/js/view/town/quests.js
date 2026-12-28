// 거점 화면: 지금 목표 칸과 퀘스트 창, 고르는 선물 창
'use strict';

(Tw => {
  const Q = EX.systems.quests;
  const PICKS = L({ mega: '메가스톤', zown: 'Z크리스탈', zother: 'Z크리스탈', dmax: '다이맥스밴드', tera: '테라피스' }, { mega: 'Mega Stone', zown: 'Z-Crystal', zother: 'Z-Crystal', dmax: 'Dynamax Band', tera: 'Tera Shard' });
  const VIA = L({ board: '게시판', rumor: '마을 소문', ask: '부탁' }, { board: 'Board', rumor: 'Rumor', ask: 'Request' });
  // 보상을 한 줄로 (systems/quests.js 의 reward 결과)
  const questRewardText = r => [
    ...r.items.map(([id, n]) => `${ITEMS[id].icon}${esc(ITEMS[id].n)}${n > 1 ? ` ×${n}` : ''}`),
    r.pick ? `🎁 ${r.pick.map(k => PICKS[k]).join(' / ')} ${L('하나', '(one)')}` : '',
    r.pts ? L(`탐험대 포인트 +${r.pts}`, `Team points +${r.pts}`) : '',
    r.money ? `₽${r.money}` : '',
  ].filter(Boolean).join(' · ');
  // 보상을 준 뒤의 한 줄과 창
  const questPaidLine = (q, r) => `${Q.line(q) ? '🧭' : '📋'} ${Q.kindName(q)} ${L('완료', 'complete')} · ${esc(dungeonById(q.dg).n)}: ${questRewardText(r)}`;
  const questPaidWindow = lines => UI.alert(L('퀘스트 보상', 'Quest rewards'), `<ul>${lines.map(l => `<li>${l}</li>`).join('')}</ul>`);
  function questGiftWindow(id) {
    Sound.fanfare('reward', 'achieve');
    return UI.alert(L('퀘스트 보상', 'Quest reward'), `<p>${L(`${Gfx.iconHtml(id)} <b>${esc(jo(ITEMS[id].n, '을'))}</b> 받았어요!`, `Got ${Gfx.iconHtml(id)} <b>${esc(ITEMS[id].n)}</b>!`)} <span class="dim">${L('(창고로)', '(to storage)')}</span></p><p class="dim">${esc(ITEMS[id].d)}</p>`);
  }
  const heroLv = () => Tw.mon(Tw.save.current).lv;
  function row(q, main) {
    const dg = dungeonById(q.dg), reward = questRewardText(Q.reward(Tw.save, q)), from = [q.by ? esc(spName(q.by)) : '', q.via ? VIA[q.via] : ''].filter(Boolean).join(' · ');
    return `<div class="row quest">${q.by ? portraitImg(q.by, 'portrait sm') : ''}<div class="grow"><b>${esc(dg.n)}</b>
      <div class="dim">${from ? `${L('의뢰', 'From')} ${from} · ` : ''}${L(`${dg.floors}층 · 적 Lv ${dg.lv[0]}~${dg.lv[1]}`, `${dg.floors} floors · enemies Lv ${dg.lv[0]}–${dg.lv[1]}`)}</div>${reward ? `<div class="dim">${L('보상', 'Reward')} ${reward}</div>` : ''}</div>
      <button class="btn${main === true ? '' : ' sm'}" data-act="go" data-arg="${q.dg}" ${Tw.sosLocked(q.dg) ? 'disabled' : ''}>${L('출발', 'Go')}</button></div>`;
  }
  // 권장 레벨에 모자랄 때 서브퀘스트를 권하는 한마디 (EX.data.questHints 의 대사가 비어 있으면 없다)
  function hint(goal, subs) {
    const list = goal && subs.length && heroLv() < goal.lv ? EX.data.questHints.filter(h => h[2] && (h[0] !== 'P' || Tw.Partner.mon(Tw.save))) : [];
    if (!list.length) return '';
    const [who, emo, text] = list[Tw.save.day % list.length], mate = who === 'P' && Tw.Partner.mon(Tw.save);
    return `<div class="host">${portraitImg(mate ? townLook(mate) : who, 'portrait sm', emo)}<div class="host-bubble"><b>${esc(mate ? Tw.Partner.nameOf(mate) : spName(who))}</b><span>${esc(Story.fill(text, { 탐험대: Story.teamLabel() }))}</span></div></div>`;
  }
  // ── 처음 화면: 지금 목표와 갈 곳 ──
  const jobsAt = dg => Tw.save.missions.accepted.filter(m => m.dungeon === dg).map(m => m.floor).sort((a, b) => a - b);
  const PLACES_SHOWN = 5;   // 세로 화면에서 처음부터 보이는 갈 곳의 수. 나머지는 접어 둔다
  // 갈 곳의 줄에는 받을 물건의 이름만. 포인트와 돈은 퀘스트 창에
  const rewardShort = r => [...(r.pick || []).map(k => PICKS[k]), ...r.items.map(([id, n]) => `${ITEMS[id].n}${n > 1 ? ` ×${n}` : ''}`)].filter(Boolean).map(esc).join(' · ');
  const jobText = floors => (floors.length ? L(`임무 ${floors.join('·')}층`, `Missions ${floors.join(', ')}F`) : '');
  // 처음 화면의 목표 칸. 구조를 기다리는 던전이면 출발 대신 구조 상태
  function goalCard() {
    const goal = Q.goal(Tw.save), main = EX.data.quests.filter(q => Q.line(q) && q.dg);
    const card = (top, name, line, btn, more = '') => `<div class="goal"><div class="dim">${top}</div><div class="goal-name">${name}</div>${line ? `<div class="goal-line">${line}</div>` : ''}${btn}</div>${more}`;
    if (!goal) return card(`${L('메인퀘스트', 'Main quests')} ${main.length}/${main.length}`, L('완료', 'Complete'), '', `<button class="btn big" data-act="sub" data-arg="normal">${L('던전 고르기', 'Choose a dungeon')}</button>`);
    const dg = dungeonById(goal.dg), reward = questRewardText(Q.reward(Tw.save, goal)), jobs = jobText(jobsAt(goal.dg));
    return card(`${L('메인퀘스트', 'Main quest')} · ${L(`제${goal.act}막`, `Act ${goal.act}`)}`, esc(dg.n), `<span>${L(`${dg.floors}층`, `${dg.floors} floors`)}</span>${jobs ? `<span>${jobs}</span>` : ''}${reward ? `<span>${L('보상', 'Reward')} ${reward}</span>` : ''}`,
      Tw.goBtn(dg, L('탐험 출발', 'Set out'), 'big'), hint(goal, Q.subs(Tw.save)));
  }
  // 목표 말고 갈 곳: 받은 임무가 있는 던전, 그다음 서브퀘스트. 던전 하나가 한 줄
  function placeRows() {
    const goal = Q.goal(Tw.save), subs = Q.subs(Tw.save), rows = [], had = new Set(goal ? [goal.dg] : []);
    const add = (dg, tag, cls, lv, note) => { had.add(dg.id); rows.push(`<div class="row place"><span class="tag ${cls}">${tag}</span><div class="grow"><b>${esc(dg.n)}</b>${note ? `<div class="dim tiny" title="${note}">${note}</div>` : ''}</div>${lv}<button class="btn sm" data-act="go" data-arg="${dg.id}" ${Tw.unlocked(dg) && !Tw.sosLocked(dg.id) ? '' : 'disabled'}>${L('출발', 'Go')}</button></div>`); };
    for (const id of new Set(Tw.save.missions.accepted.map(m => m.dungeon))) {
      const dg = dungeonById(id); if (!dg || had.has(id) || subs.some(q => q.dg === id)) continue;
      add(dg, L('임무', 'Job'), 'job', `<span class="dim">Lv${dg.lv[0]}~${dg.lv[1]}</span>`, L(`${jobsAt(id).join('·')}층`, `${jobsAt(id).join(', ')}F`));
    }
    for (const q of subs) add(dungeonById(q.dg), L('서브', 'Side'), '', '', [jobText(jobsAt(q.dg)), rewardShort(Q.reward(Tw.save, q))].filter(Boolean).join(' · '));
    return `<h3>${L('갈 곳', 'Where to go')} <span class="dim">${rows.length}</span></h3>${rows.slice(0, PLACES_SHOWN).join('')}${rows.length > PLACES_SHOWN ? Tw.fold('places', L(`나머지 ${rows.length - PLACES_SHOWN}곳`, `${rows.length - PLACES_SHOWN} more`), rows.slice(PLACES_SHOWN).join(''), window.innerWidth > window.innerHeight) : ''}${rows.length ? '' : `<p class="dim">${L('받은 임무와 서브퀘스트가 없습니다.', 'No accepted missions or side quests.')}</p>`}`;
  }
  // 위 한 줄의 목표
  function goalLine() {
    const goal = Q.goal(Tw.save), n = Q.subs(Tw.save).length;
    return `${L('목표', 'Goal')} <b>${goal ? esc(dungeonById(goal.dg).n) : L('퀘스트', 'Quests')}</b>${n ? ` <span class="goal-subs" title="${L('서브퀘스트', 'Side quests')}">${L(`서브 ${n}`, `Side ${n}`)}</span>` : ''}`;
  }
  // 퀘스트 창: 메인퀘스트와 서브퀘스트
  function questWindow() {
    const goal = Q.goal(Tw.save), subs = Q.subs(Tw.save), main = EX.data.quests.filter(q => Q.line(q) && q.dg);
    const m = UI.open({
      title: L('퀘스트', 'Quests'), wide: true, choices: [{ label: L('닫기', 'Close'), fn: () => {} }],
      html: `<h3>${L('메인퀘스트', 'Main quests')} <span class="dim">${main.filter(q => Q.done(Tw.save, q)).length}/${main.length}${goal ? ` · ${L(`제${goal.act}막`, `Act ${goal.act}`)} · ${Q.kindName(goal)}` : ''}</span></h3>
        ${goal ? row(goal, true) : `<p class="dim">${L('메인퀘스트를 모두 마쳤습니다.', 'All main quests are complete.')}</p>`}
        <h3>${L('서브퀘스트', 'Side quests')} <span class="dim">${subs.length}</span></h3>${subs.map(q => row(q)).join('') || `<p class="dim">${L('지금은 없습니다.', 'None right now.')}</p>`}`,
      onOpen: box => box.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) { UI.close(m); Tw.onAction(b.dataset.act, b.dataset.arg); } }),
    });
    return m;
  }

  // 고르는 선물. 우리 포켓몬이 쓸 수 있는 메가스톤을 위에 둔다
  // later: 고르지 않고 닫았을 때
  function questGiftDialog(q, ids, later) {
    const lines = new Set(Tw.Roster.all(Tw.save).flatMap(c => [...evoLine(c.sp)].map(Number))), base = id => ITEMS[id].formTo && DATA.species[ITEMS[id].formTo].f[0];
    const list = ids.map(id => ({ id, n: ITEMS[id].n, to: ITEMS[id].formTo, mine: lines.has(+base(id)) })).sort((a, b) => b.mine - a.mine || !!a.to - !!b.to || a.n.localeCompare(b.n, 'ko'));
    const have = id => EX.systems.stock.count(Tw.save, id) + Tw.Roster.all(Tw.save).filter(c => c.held === id).length;
    const face = o => (o.to ? portraitImg(o.to, 'portrait xs') : Gfx.iconHtml(o.id)), note = o => [o.to ? esc(spName(o.to)) : '', o.mine ? L('우리 포켓몬', 'your Pokémon') : '', have(o.id) ? `${L('가지고 있음', 'owned')} ${have(o.id)}` : ''].filter(Boolean).join(' · ');
    Sound.fanfare('bigreward', 'achieve');
    const m = UI.open({
      title: L('퀘스트 보상 고르기', 'Choose your quest reward'), wide: true,
      html: `<p>${L(`<b>${esc(dungeonById(q.dg).n)}</b> 클리어 보상: 하나를 고릅니다. <span class="dim">고르면 바꿀 수 없습니다.</span>`, `Reward for clearing <b>${esc(dungeonById(q.dg).n)}</b>: choose one. <span class="dim">You can't change it afterwards.</span>`)}</p>
        <p><input class="mg-search" placeholder="${L('포켓몬·물건 이름으로 찾기', 'Search by Pokémon or item name')}" autocomplete="off"></p>
        <div class="mg-list">${list.map(o => `<button class="btn ghost mg-item" data-mg="${o.id}" data-s="${esc((o.n + ' ' + (o.to ? spName(o.to) : '')).toLowerCase())}">${face(o)}<span><b>${esc(o.n)}</b><span class="dim">${note(o)}</span></span></button>`).join('')}</div>`,
      choices: [{ label: L('나중에 고르기 (다음에 마을에 오면 다시 묻습니다)', "Choose later (you'll be asked next time in town)"), fn: later }], cancel: later,
      onOpen: box => {
        const find = box.querySelector('.mg-search');
        find.addEventListener('input', () => { const v = find.value.trim().toLowerCase(); box.querySelectorAll('.mg-item').forEach(b => { b.hidden = !!v && !b.dataset.s.includes(v); }); });
        box.querySelector('.mg-list').addEventListener('click', async e => {
          const b = e.target.closest('[data-mg]'); if (!b) return;
          const id = b.dataset.mg;
          if (!(await UI.confirm(L('보상 고르기', 'Choose a reward'), L(`<p>${Gfx.iconHtml(id)} <b>${esc(jo(ITEMS[id].n, '으로'))}</b> 할까요?</p><p class="dim">한 번만 고를 수 있습니다.</p>`, `<p>Take ${Gfx.iconHtml(id)} <b>${esc(ITEMS[id].n)}</b>?</p><p class="dim">You can only choose once.</p>`), L('이걸로 한다', 'Take this'), L('다시 고른다', 'Choose again')))) return;
          UI.close(m); takeGift(q, id);
        });
      },
    });
  }

  // 마을에서: 밀린 보상(옛 세이브)과 아직 고르지 않은 선물을 차례로. 이야기와 다른 창이 끝날 때까지 기다린다
  const later = new Set();   // 이번에는 미룬 선물
  let timer = null;
  function checkQuests() { later.clear(); next(); }
  function next() {
    clearTimeout(timer);
    if (!Tw.save || Dungeon.run) return;
    const owed = EX.systems.quests.unpaid(Tw.save).length, gifts = EX.systems.quests.gifts(Tw.save).filter(q => !later.has(q.id));
    if (!owed && !gifts.length) return;
    if (UI.isOpen() || Story.busy() || Story.pending() || Tw.save.finale) { timer = setTimeout(next, 1500); return; }
    if (owed) {
      const lines = Tw.payQuests([]); Tw.persist(); Tw.renderTown();
      questPaidWindow(lines).then(() => { timer = setTimeout(next, 300); setTimeout(Tw.checkRankUp, 600); });
      return;
    }
    const sure = gifts.find(q => EX.systems.quests.choices(Tw.save, q).length === 1);   // 고를 것이 하나뿐이면 바로 준다
    if (sure) takeGift(sure, EX.systems.quests.choices(Tw.save, sure)[0]);
    else questGiftDialog(gifts[0], EX.systems.quests.choices(Tw.save, gifts[0]), () => { later.add(gifts[0].id); timer = setTimeout(next, 300); });
  }
  // 고른 물건을 창고에 넣는다. 이미 받았으면 false
  function takeGift(q, id) {
    if (!EX.systems.quests.choose(Tw.save, q, id)) return false;
    Tw.persist(); Tw.renderTown();
    questGiftWindow(id).then(() => { timer = setTimeout(next, 300); });
    return true;
  }

  Object.assign(Tw, { questPaidLine, questPaidWindow, questGiftWindow, goalCard, placeRows, goalLine, questWindow, questGiftDialog, checkQuests, takeGift });
})(EX.town);
