// 거점 화면: 던전 목록과 던전 정보, 메달
'use strict';

(Tw => {
  // 던전의 갈래: n 안의 탭 이름, has 이 갈래의 던전인가
  const DG_TABS = [{ id: 'normal', n: L('일반', 'Normal'), has: d => d.mode === 'normal' && !d.theme }, { id: 'theme', n: L('테마', 'Themed'), has: d => !!d.theme },
    { id: 'rogue', n: L('로그라이크', 'Roguelike'), has: d => d.mode === 'rogue' && !d.daily }, { id: 'daily', n: L('오늘의 도전', 'Daily'), has: d => false }, { id: 'hard', n: L('하드', 'Hard'), has: d => false }];
  // ── 포켓몬별 클리어 기록과 메달 (오늘의 도전 제외) ──
  const MEDALS = EX.data.medals.map(m => ({ k: m.k, icon: m.icon, n: L(m.n, m.en), d: L(m.d, m.de) }));
  const medalDungeons = k => DUNGEONS.filter(d => DG_TABS.find(t => t.id === k).has(d) && !d.hidden && !d.noMedal);   // 청정의 탑은 메달에 들어가지 않는다 (도전 과제)   // 숨은 던전은 메달에 들어가지 않는다
  // 진화 전 모습의 기록도 합친다 (그 모습을 따로 데리고 있지 않을 때: 예전 세이브는 진화할 때 기록을 옮기지 않았다)
  const clearsOf = sp => EX.systems.evolve.clearsOf(Tw.save.clears || {}, sp, k => Tw.Roster.owns(Tw.save, k) || EX.systems.legacy.apart(Tw.save, k));
  function medalsOf(sp) {
    const c = clearsOf(sp), got = {};
    for (const k of ['normal', 'theme', 'rogue']) { const list = medalDungeons(k); got[k] = list.length > 0 && list.every(d => c[d.id]); }
    got.all = got.normal && got.theme && got.rogue;
    return MEDALS.filter(m => got[m.k]);
  }
  const medalGroups = () => ['normal', 'theme', 'rogue'].map(k => medalDungeons(k).map(d => d.id));   // 메달마다 깨야 하는 던전 (이어받기)
  const medalIcons = sp => medalsOf(sp).map(m => `<span class="medal" title="${esc(m.n)}: ${esc(m.d)}">${m.icon}</span>`).join('');
  // 던전 클리어를 기록하고, 새로 받은 메달을 돌려준다
  function recordClear(sp, dg) {
    if (dg.daily || !DG_TABS.some(t => t.id !== 'daily' && t.has(dg))) return [];
    const before = medalsOf(sp).map(m => m.k);
    Tw.save.clears = Tw.save.clears || {};
    Tw.save.clears[sp] = { ...(Tw.save.clears[sp] || {}), [dg.id]: 1 };
    Tw.noteFirst('clear', { dungeon: dg.id });   // 엔딩: 처음 클리어한 던전 (v0.69부터)
    return medalsOf(sp).filter(m => !before.includes(m.k));
  }
  function medalSection(sp) {
    const c = clearsOf(sp), got = medalsOf(sp).map(m => m.k);
    return `<div class="medal-list">${MEDALS.map(m => {
      const list = m.k === 'all' ? DUNGEONS.filter(d => ['normal', 'theme', 'rogue'].some(k => DG_TABS.find(t => t.id === k).has(d))) : medalDungeons(m.k);
      const n = list.filter(d => c[d.id]).length;
      return `<div class="medal-row${got.includes(m.k) ? ' got' : ''}"><span class="medal">${m.icon}</span><b>${esc(m.n)}</b> <span class="dim">${esc(m.d)} · ${n}/${list.length}</span></div>`;
    }).join('')}</div>`;
  }

  // 던전의 출발 단추: 출발, 잠김, 구조 대기 중이면 이어서 탐험
  function goBtn(dg, label = L('출발', 'Go'), cls = '') {
    const sos = Tw.save.sos, ok = Tw.unlocked(dg);
    if (Tw.sosLocked(dg.id)) return sos.revived ? `<button class="btn ${cls}" data-act="sos-resume">${L(`🆘 ${sos.floor}F부터 이어서 탐험`, `🆘 Continue from ${sos.floor}F`)}</button>`
      : `<button class="btn ${cls}" disabled title="${L('구조를 받거나 포기하면 다시 들어갈 수 있어요', 'You can enter again after being rescued or giving up')}">${L('🆘 구조 대기 중', '🆘 Awaiting rescue')}</button>`;
    return `<button class="btn ${cls}" data-act="go" data-arg="${dg.id}" ${ok ? '' : 'disabled'}>${ok ? label : L(`🔒 ${esc(Tw.lockedBy(dg).n)} 클리어 필요`, `🔒 Clear ${esc(Tw.lockedBy(dg).n)} first`)}</button>`;
  }
  function dungeonList(tab) {
    if (tab === 'daily') return `<div class="cards">${Progress.dailyCard()}</div>`;
    if (tab === 'hard') return hardTabHtml();
    const lead = Tw.mon(Tw.save.current), cur = DG_TABS.find(t => t.id === tab);
    // 일반·테마 던전은 퀘스트 순서대로. 목록 자체의 순서는 SOS 코드 때문에 그대로 둔다
    const byQuest = (a, b) => a.mode === 'rogue' || b.mode === 'rogue' ? 0 : EX.systems.quests.order(a.id) - EX.systems.quests.order(b.id);
    // 숨은 던전은 열린 것만 보인다 (메달 진행도에는 들어가지 않는다)
    const allHere = DUNGEONS.filter(cur.has).sort(byQuest), hiddenLeft = allHere.filter(d => d.hidden && !Tw.unlocked(d)).length;
    const mine = clearsOf(lead.sp), curList = allHere.filter(d => !d.hidden && !d.noMedal);
    const shown = allHere.filter(d => !d.hidden || Tw.unlocked(d));
    const medal = MEDALS.find(m => m.k === tab);
    const progress = `<div class="dg-progress">${portraitImg(townLook(lead), 'portrait xs', 'Normal', lead.shiny)} <span>${L(`<b>${esc(spName(lead.sp))}</b>${jo(spName(lead.sp), '으로').slice(spName(lead.sp).length)} 클리어`, `Cleared with <b>${esc(spName(lead.sp))}</b>`)} <b>${curList.filter(d => mine[d.id]).length}</b>/${curList.length}</span>
      ${medal ? (medalsOf(lead.sp).some(m => m.k === medal.k) ? `<span class="medal-got">${medal.icon} ${esc(medal.n)}!</span>` : `<span class="dim">· ${L(`모두 클리어하면 ${medal.icon} ${esc(medal.n)} 메달`, `clear all for the ${medal.icon} ${esc(medal.n)} medal`)}</span>`) : ''}</div>`;
    return progress + (hiddenLeft ? `<p class="dim">${L(`🔒 아직 찾지 못한 숨은 던전이 ${hiddenLeft}곳 있어요. 퀘스트를 나아가다 보면 열려요.`, `🔒 ${hiddenLeft} hidden dungeons not found yet. They open as you progress through quests.`)}</p>` : '') + `<div class="cards">${shown.map(dg => {
      const ok = Tw.unlocked(dg);
      const ms = Tw.save.missions.accepted.filter(m => m.dungeon === dg.id).length;
      const types = dg.types ? typeBadges(dg.types) : `<span class="type" style="background:#777">${L('모든 타입', 'All types')}</span>`;
      return `<div class="card dg ${dg.mode} ${ok ? '' : 'locked'}" style="--c1:${dg.pal[1]};--c2:${dg.pal[2]}">
        <div class="dg-head"><b>${esc(dg.n)}</b> ${dg.mode === 'rogue' ? `<i class="rogue">${L('로그라이크', 'Roguelike')}</i>` : ''}${Tw.save.cleared[dg.id] ? `<i class="clear">${L('클리어', 'Cleared')}</i>` : ''}${mine[dg.id] ? `<i class="clear me" title="${L(`${esc(jo(spName(lead.sp), '으로'))} 클리어했다`, `Cleared with ${esc(spName(lead.sp))}`)}">✔ ${esc(spName(lead.sp))}</i>` : ''}</div>
        <div class="dim">${dg.endless ? L(`끝없음 · 적 Lv${endlessLv(1)}부터 (${ENDLESS.maxFloor}층 Lv${MAX_LEVEL}, 그 뒤로 층마다 +${ENDLESS.afterStep}) · 레벨 한계 없음`, `Endless · enemies from Lv${endlessLv(1)} (Lv${MAX_LEVEL} at floor ${ENDLESS.maxFloor}, +${ENDLESS.afterStep} per floor after) · no level cap`) : L(`${dg.floors}층 · 적 Lv ${dg.lv[0]}~${dg.lv[1]}`, `${dg.floors} floors · enemies Lv ${dg.lv[0]}–${dg.lv[1]}`)}${Tw.save.best[dg.id] ? L(` · 최고 ${Tw.save.best[dg.id]}F`, ` · best ${Tw.save.best[dg.id]}F`) : ''}</div>
        ${dg.endless ? `<div class="note theme">${L(`Lv1로 혼자 입장 · 지닌 물건·가방 ${ENDLESS.carry}개 · ${ENDLESS.allyEvery}층마다 동료 합류 · 10층마다 전설 보스 · 11층부터 특수 규칙`, `Enter alone at Lv1 · held item + ${ENDLESS.carry} bag items · a teammate joins every ${ENDLESS.allyEvery} floors · legendary boss every 10 floors · special rules from floor 11`)}</div>` : ''}
        <div>${types}</div>
        ${dg.wx && dg.wx.length ? `<div class="note">${L('날씨', 'Weather')}: ${dg.wx.map(([w, p]) => `${WEATHERS[w].icon}${WEATHERS[w].n} ${Math.round(p * 100)}%`).join(' · ')}</div>` : ''}
        ${EX.rules.floors.restAt(dg) ? `<div class="note">${EX.view.rest.note(dg, Tw.save)}</div>` : ''}
        ${dg.hidden ? `<div class="note theme">${L('숨은 던전', 'Hidden dungeon')}</div>` : ''}
        ${dg.pure ? `<div class="note theme">${L(`Lv${rogueLv(dg)}·빈손·혼자 · 전설·환상 불가 · 보스 없음 · 클리어 보상 ${EX.systems.chests.pureText()} + 💎${ITEMS.purecrystal.n}`, `Lv${rogueLv(dg)} · empty-handed · alone · no Legendary/Mythical · no bosses · clear reward ${EX.systems.chests.pureText()} + 💎${ITEMS.purecrystal.n}`)}</div>` : dg.mode === 'rogue' && !dg.endless ? `<div class="note">${L(`입장 시 Lv${ROGUE_LEVEL}, 가방 초기화 (지닌 물건은 그대로). 나오면 원래대로 돌아갑니다.`, `Enter at Lv${ROGUE_LEVEL} with an empty bag (held item stays). Everything returns to normal when you leave.`)}</div>` : ''}
        ${ms ? `<div class="note ms">${L(`진행 중인 임무 ${ms}개`, `${ms} active missions`)}</div>` : ''}
        <div class="dg-btns">${goBtn(dg)}
          <button class="btn ghost" data-act="dg-info" data-arg="${dg.id}" title="${L('나오는 적과 아이템', 'Enemies and items')}">${L('정보', 'Info')}</button>${dg.endless && Online.enabled() ? ` <button class="btn ghost" data-act="endless-rank">${L('랭킹', 'Ranking')}</button>` : ''}</div></div>`;
    }).join('')}</div>`;
  }

  // ── ☠ 하드 탭 ──
  function hardTabHtml() {
    if (!hardUnlocked(Tw.save)) return L(`<p>🔒 <b>하드모드</b>는 엔딩을 보면 열려요.</p>`, `<p>🔒 <b>Hard Mode</b> opens after you see the ending.</p>`);
    const hc = Object.assign({}, ...Object.values(Tw.save.hardClears || {}), Tw.save.hardCleared || {}), hn = HARD_LIST.filter(id => hc[id]).length;   // 예전 캐릭터별 기록도 합친다
    return `${L(`<p><b>☠ 하드 클리어 ${hn}/${HARD_LIST.length}</b> <span class="dim">(계정 기록: 어느 포켓몬으로 깨도 같이 쌓여요)</span></p><p class="dim">적의 레벨이 던전마다 Lv${hardLv(HARD_LIST[0])}부터 Lv${hardLv(HARD_LIST.at(-1))}까지 정해져 있어요. 경험치를 받고, 적이 똑똑해지고 좋은 기술을 들고 나와요.</p>`, `<p><b>☠ Hard clears ${hn}/${HARD_LIST.length}</b> <span class="dim">(account record: clears with any Pokémon count)</span></p><p class="dim">Each dungeon has a set enemy level, from Lv${hardLv(HARD_LIST[0])} to Lv${hardLv(HARD_LIST.at(-1))}. You gain EXP; enemies are smarter and bring good moves.</p>`)}
      <div class="cards">${HARD_LIST.map(dungeonById).filter(Boolean).map(dg => `<div class="card dg normal" style="--c1:${dg.pal[1]};--c2:${dg.pal[2]}">
        <div class="dg-head"><b>☠ ${esc(dg.n)}</b> ${hc[dg.id] ? `<i class="clear">${L('클리어', 'Cleared')}</i>` : ''}</div>
          <div class="dim">${L(`${dg.floors}층 · 적 Lv${hardLv(dg.id)}`, `${dg.floors} floors · enemies Lv${hardLv(dg.id)}`)}</div>
          <div class="dg-btns"><button class="btn" data-act="go-hard" data-arg="${dg.id}">${L('출발', 'Go')}</button> <button class="btn ghost" data-act="dg-info-hard" data-arg="${dg.id}">${L('정보', 'Info')}</button></div></div>`).join('')}</div>`;
  }
  function prepareHard(id) {
    const dg = dungeonById(id); if (!dg || !hardUnlocked(Tw.save) || !HARD_LIST.includes(id)) return;
    const lv = hardLv(id);
    const team = [Tw.save.current, ...Tw.partyList()].map(x => {
      const c = Tw.mon(x), h = c.held;
      return `<div class="row">${portraitImg(townLook(c), 'portrait xs', 'Normal', c.shiny)} <b>${esc(Tw.monName(x))}</b> Lv${c.lv} <span class="dim">· ${L('특성', 'Ability')} ${esc(abilityName(townAbility(c, Tw.entryAbility(c.sp, c))))}</span> · ${L('지닌 물건', 'Held')} ${h ? `${ITEMS[h].icon}${esc(ITEMS[h].n)}` : `<span class="dim">${L('없음', 'none')}</span>`}</div>`;
    });
    UI.open({ title: `☠ ${esc(dg.n)} ${L('(하드)', '(Hard)')}`, wide: true, html: `${team.join('')}${L(`<ul>
        <li>${dg.floors}층 · 적 <b>Lv${lv}</b>, 보스 Lv${Math.min(MAX_LEVEL, lv + 3)}. 경험치와 숙련도는 일반 던전처럼 올라요.</li>
        <li>클리어하면 하드 클리어 기록(☠)이 남아요. 구조 요청·임무·쉼터는 없어요.</li>
        <li class="warn">쓰러지면 일반 던전처럼 가방 아이템 절반과 주운 돈을 잃고, 지닌 물건도 잃을 수 있어요. 레벨은 유지돼요.</li></ul>`, `<ul>
        <li>${dg.floors} floors · enemies <b>Lv${lv}</b>, boss Lv${Math.min(MAX_LEVEL, lv + 3)}. EXP and mastery grow as in normal dungeons.</li>
        <li>Clearing leaves a Hard clear record (☠). No rescue requests, missions or rest stops.</li>
        <li class="warn">If you faint, you lose half your bag items and the money you found, as in normal dungeons, and may lose held items. Your level stays.</li></ul>`)}`,
      choices: [{ label: L('출발한다', 'Depart'), fn: () => Tw.startRun(dg, true) }, { label: L('그만둔다', 'Cancel'), fn: () => {} }] });
  }

  // ── 던전 정보: 나오는 적, 보스, 아이템, 특징 ──
  // ── 끝없는 던전 랭킹 (v1.06) ──
  // 내 최고 기록(save.endlessRec)이 서버에 올린 것(save.endlessPosted)보다 높으면 올린다. 로그인·닉네임이 없으면 다음에
  async function postEndlessRank() {
    const rec = Tw.save.endlessRec;
    if (!rec || rec.floor <= (Tw.save.endlessPosted || 0) || !Online.loggedIn()) return false;
    try { await Online.submitEndless(rec); Tw.save.endlessPosted = rec.floor; Tw.persist(); UI.toast(L(`끝없는 던전 ${rec.floor}층 기록을 랭킹에 올렸어요.`, `Posted your Endless Dungeon floor ${rec.floor} record to the ranking.`)); return true; }
    catch (e) { console.warn(e); return false; }
  }
  async function endlessRankDialog(force) {
    if (!Online.loggedIn()) { UI.alert(L('끝없는 던전 랭킹', 'Endless Dungeon ranking'), L('<p>랭킹은 로그인하면 볼 수 있어요. 기록도 로그인한 상태에서 올라가요.</p>', '<p>Sign in to see the ranking. Records are posted only while signed in.</p>')); return; }
    await postEndlessRank();
    let list;
    try { list = await Online.endlessRanks(force); }
    catch (e) { UI.alert(L('끝없는 던전 랭킹', 'Endless Dungeon ranking'), `<p>${L('랭킹을 불러오지 못했어요.', "Couldn't load the ranking.")}</p><p class="dim">${esc(Online.why(e))}</p>`); return; }
    const me = Online.uid(), mine = list.findIndex(x => x.uid === me), rec = Tw.save.endlessRec;
    let my = null;   // 10위 밖이면 상위 몇 %인지만 (개수 집계)
    if (mine < 0 && rec && (Tw.save.endlessPosted || 0) >= rec.floor) { try { my = await Online.endlessMyRank(rec.floor); } catch (e) { console.warn(e); } }
    const admin = await Online.isAdmin().catch(() => false);
    // 눌러서 펼치는 요약 (레벨·쓰러뜨림·구미·10층마다 턴): 말이 안 되는 기록을 눈으로 알아볼 수 있게
    const sum = x => `<div class="rank-sum dim">Lv${x.lv || '?'} · ${L('쓰러뜨림', 'KOs')} ${(x.kills || 0).toLocaleString()} · ${L(`구미 ${x.gum || 0}개`, `${x.gum || 0} Gummis`)} · ${L(`층당 ${x.floor ? Math.round((x.turns || 0) / x.floor) : 0}턴`, `${x.floor ? Math.round((x.turns || 0) / x.floor) : 0} turns/floor`)}${(x.ft || []).length ? `<br>${L('10층마다 턴', 'Turns per 10 floors')}: ${x.ft.map((t, k) => `${(k + 1) * 10}F ${t.toLocaleString()}`).join(' · ')}` : ''}${admin ? `<br><button class="btn sm ghost danger" data-rank-del="${esc(x.uid)}">이 기록 지우기 (운영자)</button>` : ''}</div>`;
    const row = (x, i) => `<details class="rank-d"><summary class="row rank-row${x.uid === me ? ' me' : ''}"><b class="rank-n">${i + 1}</b>
      <span class="grow"><b>${esc(Online.cleanName(x.name || ''))}</b><br>${[x.lead, ...(x.party || [])].filter(id => DATA.species[id]).map((id, k) => portraitImg(id, 'portrait xs', 'Normal', !k && x.sh)).join('')}</span>
      <span class="rank-f"><b>${L(`${x.floor}층`, `${x.floor}F`)}</b><br><span class="dim">${(x.turns || 0).toLocaleString()}${L('턴', ' turns')}</span></span></summary>${sum(x)}</details>`;
    UI.open({
      title: L('끝없는 던전 랭킹', 'Endless Dungeon ranking'), wide: true,
        html: `${list.length ? list.map(row).join('') : `<p class="dim">${L('아직 기록이 없어요.', 'No records yet.')}</p>`}
        ${mine < 0 && rec ? `<p class="rank-me">${L('내 기록', 'Your record')}: <b>${L(`${rec.floor}층`, `${rec.floor}F`)}</b> · ${(rec.turns || 0).toLocaleString()}${L('턴', ' turns')}${my ? ` · <b>${L(`상위 ${Math.max(1, Math.ceil(my.rank / my.total * 100))}%`, `top ${Math.max(1, Math.ceil(my.rank / my.total * 100))}%`)}</b> <span class="dim">${L(`(${my.total.toLocaleString()}명 중 ${my.rank.toLocaleString()}위)`, `(#${my.rank.toLocaleString()} of ${my.total.toLocaleString()})`)}</span>` : (Tw.save.endlessPosted || 0) < rec.floor ? ` <span class="dim">${L('(아직 올리지 못함)', '(not posted yet)')}</span>` : ''}</p>` : ''}`,
      choices: [{ label: L('새로고침', 'Refresh'), fn: () => endlessRankDialog(true) }, { label: L('닫기', 'Close'), fn: () => {} }],
      onOpen: (box, m) => box.addEventListener('click', async e => {
        const b = e.target.closest('[data-rank-del]'); if (!b) return;
        if (!await UI.confirm('기록 지우기', '<p>이 랭킹 기록을 지울까요? 되돌릴 수 없어요.</p>', '지운다', '그만둔다')) return;
        try { await Online.deleteEndlessRank(b.dataset.rankDel); UI.toast('기록을 지웠어요.'); UI.close(m); endlessRankDialog(true); }
        catch (err) { UI.alert('지우지 못했어요', `<p>${esc(Online.why(err))}</p>`); }
      }),
    });
  }
  function showDungeonInfo(id, hard) {
    const dg = id === 'daily' ? Progress.setupDaily() : dungeonById(id);
    if (!dg) return;
    UI.open({ title: `${hard ? '☠ ' : ''}${esc(dg.n)} ${hard ? L('(하드) ', '(Hard) ') : ''}${L('정보', 'info')}`, wide: true, html: dungeonInfoHtml(dg, hard), choices: [{ label: L('닫기', 'Close'), fn: () => {} }] });
  }
  // 나오는 물건과 확률
  function dropInfo(dg, hard) {
    // 마지막 층 기준의 확률
    const G = EX.systems.loot, table = G.table(G.act(dg, dg.floors, hard), dg);
    const total = table.reduce((a, d) => a + d[1], 0) / (1 - (dg.pure ? 0 : (table.money || 0)));   // 청정의 탑은 돈으로 바뀌는 몫이 없다 (다시 뽑는다)   // 돈 무더기로 바뀌는 몫까지 포함한 전체
    const groups = Object.fromEntries(EX.data.itemGroups.map(g => [g.id, [L(g.n, g.en), []]]));
    const merged = {};
    for (const [iid, w] of table) merged[iid] = (merged[iid] || 0) + w;
    const tierNote = EX.view.loot.note(dg, hard);
    for (const [iid, w] of Object.entries(merged)) groups[itemGroup(iid)][1].push([iid, w]);
    const pctT = w => { const p = w / total * 100; return p >= 1 ? p.toFixed(1) + '%' : p >= 0.1 ? p.toFixed(2) + '%' : p.toFixed(3) + '%'; };
    const itemHtml = Object.values(groups).filter(g => g[1].length).map(([name, list]) => {
      list.sort((a, b) => b[1] - a[1]);
      const sum = list.reduce((a, x) => a + x[1], 0);
      const many = list.length > 14;
      return `<details${many ? '' : ' open'}><summary><b>${name}</b> <span class="dim">${L('합계', 'total')} ${pctT(sum)} · ${list.length}${L('종', ' kinds')}${many ? L(' (눌러서 펼치기)', ' (tap to expand)') : ''}</span></summary>
        <div class="dg-items">${list.map(([iid, w]) => `<span class="dg-item" data-dexitem="${iid}">${ITEMS[iid].icon} ${esc(ITEMS[iid].n)} <i class="dim">${pctT(w)}</i></span>`).join('')}</div></details>`;
    }).join('');
    return { tierNote, itemHtml, table, pctT, total };
  }
  // hard: 하드모드 규칙으로 (적 레벨·적 보정·보스 배율)
  // here: 던전 안에서 볼 때 지금 층에 나오는 포켓몬 { floor, ids } (테두리로 표시하고 맨 위에 따로 보여 준다, v0.102 보강)
  function dungeonInfoHtml(dg, hard, here) {
    const hereSet = new Set(((here && here.ids) || []).map(Number));
    const normLv = f => Math.round(dg.lv[0] + (dg.lv[1] - dg.lv[0]) * (dg.floors > 1 ? (f - 1) / (dg.floors - 1) : 0));
    const floorLv = f => (hard ? hardLv(dg.id) : normLv(f));
    // 출현 포켓몬: 층 구간마다 후보를 모은다
    const band = dg.floors <= 10 ? Math.ceil(dg.floors / 2) : 5;
    const bands = [];
    if (dg.endless) {   // 끝없는 던전 (v1.06): 층으로 나누지 않는다. 50층까지 모두 / 그 뒤로는 최종 진화만 (실제로는 층마다 빌린 던전의 타입에서 12종)
      const base = dungeonById(dg.id), ids = f => Dungeon.floorCandidates(base, f).cand.map(o => o.id).sort((x, y) => x - y);
      bands.push({ a: 1, b: ENDLESS.maxFloor, ids: ids(1) }, { a: ENDLESS.maxFloor + 1, b: '', ids: ids(ENDLESS.maxFloor + 1) });
    }
    else for (let a = 1; a <= dg.floors; a += band) {
      const b = Math.min(dg.floors, a + band - 1), set = new Set();
      for (let f = a; f <= b; f++) if (!isBossFloor(dg, f) || f !== dg.floors) { const fc = Dungeon.floorCandidates(dg, f); fc.concept.forEach(id => set.add(id)); fc.cand.forEach(o => set.add(o.id)); }
      bands.push({ a, b, ids: [...set].sort((x, y) => x - y) });
    }
    // 도감처럼: 🤝 영입한 포켓몬(영입한 포켓몬의 진화 전 모습 포함) / ✨ 이로치를 얻은 포켓몬
    const ownSet = Tw.Roster.dexOwned(Tw.save);
    const mon = ids => `<div class="roster dg-mons">${ids.map(k => `<button class="rcard${Progress.isSeen(k) ? '' : ' unseen'}${hereSet.has(+k) ? ' here' : ''}" data-dexpoke="${k}">${portraitImg(k, 'portrait sm')}<span>${esc(spName(k))}</span>${ownSet.has(+k) ? `<i class="dex-own" title="${L('영입한 포켓몬', 'Recruited')}">🤝</i>` : ''}${DATA.species[k].sh && Tw.shinyOk(+k) ? `<i class="dex-shiny" title="${L('이로치를 얻었어요', 'Shiny unlocked')}">✨</i>` : ''}</button>`).join('')}</div>`;
    const seenIn = ids => ids.filter(k => Progress.isSeen(k)).length;
    // 보스
    const finals = bossPool(dg).length ? bossPool(dg) : BOSSES[dg.id] && DATA.species[BOSSES[dg.id]] ? [BOSSES[dg.id]] : [];
    const bossHtml = dg.endless ? L(`<h3>보스</h3><div class="row"><span class="grow"><b>${ENDLESS.bossEvery}층마다</b> 전설·환상 중 하나 (한 탐험에서 겹치지 않음) · 그 층 Lv+3</span></div>
      <p class="dim">보스는 하드모드와 같은 강함. 쓰러뜨리면 구미를 주고, 계단에서 돌아갈 수 있다. ${ENDLESS.allyEvery}층마다 동료가 합류한다.</p>`, `<h3>Bosses</h3><div class="row"><span class="grow"><b>Every ${ENDLESS.bossEvery} floors</b> one Legendary/Mythical (no repeats in a run) · that floor's Lv+3</span></div>
      <p class="dim">Bosses are as strong as in Hard Mode. Defeat one for Gummis; you can return from the stairs. A teammate joins every ${ENDLESS.allyEvery} floors.</p>`) : `<h3>${L('보스', 'Bosses')}</h3>
      <div class="row"><span class="grow"><b>${L(`${dg.floors}층 (최종)`, `Floor ${dg.floors} (final)`)}</b> ${finals.length ? (finals.length > 1 ? L('', 'one of ') : '') + finals.map(spName).join(' / ') + (finals.length > 1 ? L(' 중 하나', '') : '') : L('그 층 후보 중 가장 강한 포켓몬', "the strongest Pokémon in that floor's pool")} · Lv${Math.min(MAX_LEVEL, floorLv(dg.floors) + (BOSS_SOLO.has(dg.id) ? 0 : 3))}${EX.data.balance.boss.guards && BOSS_SOLO.has(dg.id) ? L(' · 부하 없이 혼자', ' · alone, no minions') : ''}</span></div>
      ${finals.length ? mon(finals) : ''}
      ${midPool(dg).length ? `<div class="row"><span class="grow"><b>${L(`중간 보스 ${dg.mid.floors.join(', ')}층`, `Mid-boss floor ${dg.mid.floors.join(', ')}`)}</b> ${L('아래 중 하나씩 (한 탐험에서 겹치지 않음)', 'one of these (no repeats in a run)')}</span></div>${mon(midPool(dg))}` : ''}
      ${dg.mode === 'rogue' && !dg.noBoss ? `<p class="dim">${L('10층마다 그 층 후보 중 가장 강한 포켓몬이 중간 보스로 나온다.', "Every 10 floors, the strongest Pokémon in that floor's pool appears as a mid-boss.")}</p>` : ''}
      <p class="dim">${L(`보스는 레벨 +3${hard ? ` (최고 Lv${MAX_LEVEL})` : ''}. 쓰러뜨리면 계단이 나타나고 돈과 좋은 아이템을 준다.${hard ? ` 보스방에서는 보스와 ${HARD_BOSS_NEAR}칸 더 가까이에서 시작한다.` : ''}`, `Bosses are level +3${hard ? ` (max Lv${MAX_LEVEL})` : ''}. Defeat one to reveal the stairs and get money and a good item.${hard ? ` In boss rooms you start ${HARD_BOSS_NEAR} tiles closer to the boss.` : ''}`)}</p>`;
    // 특징
    const firstAt = lv => { for (let f = 1; f <= dg.floors; f++) if (floorLv(f) >= lv) return f; return 0; };
    const trapF = firstAt(FEATURE_LV.trap), shopF = firstAt(FEATURE_LV.shop), houseF = firstAt(FEATURE_LV.house);
    const feat = [
      ...(hard ? [
        L(`<b>적 Lv${hardLv(dg.id)}</b> (모든 층)`, `<b>Enemies Lv${hardLv(dg.id)}</b> (every floor)`),
        L(`일반 적: HP ${HARD_FOE.hp}배, 공격·방어·특공·특방 ${HARD_FOE.stat}배. 똑똑해지고 좋은 기술을 골라 들고 나온다`, `Regular enemies: HP ×${HARD_FOE.hp}, Atk/Def/SpA/SpD ×${HARD_FOE.stat}. Smarter, with well-chosen moves`),
        L(`적이 더 빨리 다시 나타난다 (${HARD_SPAWN[0]}~${HARD_SPAWN[1]}턴마다, 보통 30~45)`, `Enemies respawn faster (every ${HARD_SPAWN[0]}–${HARD_SPAWN[1]} turns, normally 30–45)`),
        L(`몬스터하우스: 2층부터 ${Math.round(HARD_HOUSE.first * 100)}%, 한 층에 여럿 (최대 ${HARD_HOUSE.max}개)`, `Monster Houses: ${Math.round(HARD_HOUSE.first * 100)}% from floor 2, several per floor (up to ${HARD_HOUSE.max})`),
        L(`배고픔이 ${HARD_BELLY_MUL}배 빨리 닳는다`, `Belly drains ${HARD_BELLY_MUL}× faster`),
        L(`물건은 ${EX.systems.loot.stageName(3)}의 표`, `Items use the ${EX.systems.loot.stageName(3)} table`),
        L('가방과 지닌 물건은 일반 던전처럼 가져간다. 구조 요청·임무·쉼터는 없다', 'Bag and held items come along as usual. No rescue requests, missions or rest stops'),
      ] : [L(`적 레벨 ${dg.lv[0]} ~ ${dg.lv[1]} (층마다 점점 강해짐)`, `Enemy level ${dg.lv[0]} – ${dg.lv[1]} (stronger each floor)`)]),
      EX.view.floors.note(dg),
      hard ? '' : EX.view.rest.note(dg),
      dg.wx && dg.wx.length ? `${L('날씨', 'Weather')}: ${dg.wx.map(([w, p]) => `${WEATHERS[w].icon}${WEATHERS[w].n} ${Math.round(p * 100)}%`).join(' · ')} ${L('(층마다 결정)', '(rolled per floor)')}` : L('날씨 없음', 'No weather'),
      trapF ? L(`함정: ${trapF}층부터`, `Traps: from floor ${trapF}`) : L('함정 없음', 'No traps'),
      shopF ? L(`켈리몬 상점: ${shopF}층부터 층마다 ${Math.round(SHOP_CHANCE * 100)}%`, `Kecleon Shop: ${Math.round(SHOP_CHANCE * 100)}% per floor from floor ${shopF}`) : L('켈리몬 상점 없음', 'No Kecleon Shop'),
      hard ? '' : houseF ? L(`몬스터하우스: ${houseF}층부터 층마다 ${Math.round(HOUSE_CHANCE * 100)}%`, `Monster House: ${Math.round(HOUSE_CHANCE * 100)}% per floor from floor ${houseF}`) : L('몬스터하우스 없음', 'No Monster House'),
      dg.hidden ? L('숨은 던전 (메달 진행도에는 들어가지 않는다)', "Hidden dungeon (doesn't count toward medals)") : dg.noMedal && dg.mode === 'normal' ? L('메달 진행도에는 들어가지 않는다', "Doesn't count toward medals") : '',
      dg.extra ? (dg.theme ? L(`${dg.theme} 시리즈가 일반 적으로도 섞여 나온다`, `The ${dg.theme} series also appear as regular enemies`) : L(`${dg.extra.filter(id => DATA.species[id]).map(spName).join('·')}도 일반 적으로 섞여 나온다`, `${dg.extra.filter(id => DATA.species[id]).map(spName).join(', ')} also appear as regular enemies`)) : '',
      L(`한 층에 머물 수 있는 시간: ${windOf(dg).limit}턴 (넘으면 바람에 날려감)`, `Time per floor: ${windOf(dg).limit} turns (then the wind blows you out)`),
      dg.pure ? L(`청정의 탑: Lv${rogueLv(dg)}, 가방·지닌 물건 없이 혼자 입장. 전설·환상 불가. 보스 없음`, `Purity Tower: enter alone at Lv${rogueLv(dg)} with no bag or held item. No Legendary/Mythical. No bosses`) : dg.endless ? L(`끝없는 던전: Lv${rogueLv(dg)}, 지닌 물건과 가방 ${ENDLESS.carry}개로 혼자 입장. ${ENDLESS.allyEvery}층마다 동료 합류. 레벨 한계 없음`, `Endless Dungeon: enter alone at Lv${rogueLv(dg)} with your held item and ${ENDLESS.carry} bag items. A teammate joins every ${ENDLESS.allyEvery} floors. No level cap`) : dg.mode === 'rogue' ? L(`로그라이크: Lv${ROGUE_LEVEL}, 기본 가방으로 입장 (지닌 물건은 그대로)`, `Roguelike: enter at Lv${ROGUE_LEVEL} with a basic bag (held item stays)`) : '',
      dg.pure ? L(`적용되는 보정: 받는 데미지 ${SOLO_DMG_MUL}배 · 과사열매 ${ROGUE_DROP_MUL.leppa}배·맥스엘릭서 ${ROGUE_DROP_MUL.elixir}배 · 돈 대신 아이템 · 기술머신·메가스톤은 들어간 포켓몬 것만`, `Modifiers: damage taken ×${SOLO_DMG_MUL} · Leppa ×${ROGUE_DROP_MUL.leppa}, Max Elixir ×${ROGUE_DROP_MUL.elixir} · items instead of money · TMs and Mega Stones only for the Pokémon that entered`)
        : dg.endless ? L(`적용되는 보정: 과사열매 ${ROGUE_DROP_MUL.leppa}배·맥스엘릭서 ${ROGUE_DROP_MUL.elixir}배·구미 ${ENDLESS.gummyW}배 · 혼자일 때 혼자 탐험 보정 · 기술머신 없음`, `Modifiers: Leppa ×${ROGUE_DROP_MUL.leppa}, Max Elixir ×${ROGUE_DROP_MUL.elixir}, Gummis ×${ENDLESS.gummyW} · solo bonus when alone · no TMs`)
        : dg.mode === 'rogue' ? L(`적용되는 보정: 과사열매 ${ROGUE_DROP_MUL.leppa}배·맥스엘릭서 ${ROGUE_DROP_MUL.elixir}배·영양제 ${ROGUE_RARE_MUL}배 · 혼자 탐험 보정(받는 데미지 ${SOLO_DMG_MUL}배·능력치 ${SOLO_STAT_MUL}배) · 기술머신은 들어간 포켓몬이 배울 수 있는 것만`, `Modifiers: Leppa ×${ROGUE_DROP_MUL.leppa}, Max Elixir ×${ROGUE_DROP_MUL.elixir}, vitamins ×${ROGUE_RARE_MUL} · solo bonus (damage taken ×${SOLO_DMG_MUL}, stats ×${SOLO_STAT_MUL}) · only TMs the entering Pokémon can learn`) : '',
    ].filter(Boolean);
    const { tierNote, itemHtml, table, pctT, total } = dropInfo(dg, hard);
    const allIds = new Set(bands.flatMap(b => b.ids));
    const sigHere = sigItemsFor([...finals, ...midPool(dg)]);
    const megaHere = EX.systems.loot.act(dg, dg.floors, hard) >= MEGA_ACT ? megaPool(dg) : [];
    return `<div class="dg-info">
        <p>${dg.endless ? L(`끝없음 (${ENDLESS.maxFloor}층 적 Lv${MAX_LEVEL}, 그 뒤로 층마다 +${ENDLESS.afterStep}, 레벨 한계 없음)`, `Endless (enemies Lv${MAX_LEVEL} at floor ${ENDLESS.maxFloor}, +${ENDLESS.afterStep} per floor after, no level cap)`) : dg.floors + L('층', ' floors')} · ${L(`${dg.mode === 'rogue' ? '로그라이크' : dg.endless ? '끝없는' : '일반'} 던전`, `${dg.mode === 'rogue' ? 'Roguelike' : dg.endless ? 'Endless' : 'Normal'} dungeon`)}${dg.theme ? ` · 👑 ${esc(dg.theme)}` : ''} · ${dg.types ? typeBadges(dg.types) : `<span class="type" style="background:#777">${L('모든 타입', 'All types')}</span>`}
          ${Tw.lockedBy(dg) ? `<br><span class="dim">${L(`${esc(jo(Tw.lockedBy(dg).n, '을'))} 클리어하면 열림`, `Opens after clearing ${esc(Tw.lockedBy(dg).n)}`)}</span>` : ''}</p>
        <ul class="dg-feat">${feat.map(x => `<li>${x}</li>`).join('')}</ul>
        ${dg.noBoss ? "" : bossHtml}
        ${hereSet.size ? `<h3>${L(`지금 ${here.floor}층에 나오는 포켓몬`, `Pokémon on floor ${here.floor} now`)} <span class="dim">${L(`${hereSet.size}종 · 아래 목록에서도 테두리로 표시`, `${hereSet.size} · outlined in the list below`)}</span></h3>${mon([...hereSet].sort((a, b) => a - b))}` : ''}
        <h3>${L('나오는 포켓몬', 'Pokémon')} <span class="dim">${L(`${seenIn([...allIds])}/${allIds.size}종 만남 · 층마다 이 중 ${dg.endless ? `${ENDLESS.poolN}종 (그 층이 빌린 던전의 타입, ${ENDLESS.maxFloor}층부터는 최종 진화·울트라비스트)` : '6종'}이 무작위로 등장${!dg.extra && [...PARADOX_PAST, ...PARADOX_FUTURE].some(id => allIds.has(id)) ? ' (패러독스 포켓몬은 드물게)' : ''} · 어두운 것은 아직 못 만난 포켓몬`, `${seenIn([...allIds])}/${allIds.size} met · each floor shows ${dg.endless ? `${ENDLESS.poolN} of them (the types of the dungeon that floor borrows; final evolutions and Ultra Beasts from floor ${ENDLESS.maxFloor})` : '6 of them'} at random${!dg.extra && [...PARADOX_PAST, ...PARADOX_FUTURE].some(id => allIds.has(id)) ? ' (Paradox Pokémon rarely)' : ''} · dark ones are not met yet`)}</span></h3>
        ${bands.map((b, i) => `<details${i === 0 ? ' open' : ''}><summary><b>${b.a === b.b ? b.a : `${b.a}~${b.b}`}${L('층', 'F')}</b> <span class="dim">${hard ? `Lv${hardLv(dg.id)}` : dg.endless ? `Lv${endlessLv(b.a)}~${b.b ? endlessLv(b.b) : ''}${b.b ? '' : L(' · 최종 진화·울트라비스트, 패러독스도 자주', ' · final evolutions, Ultra Beasts, and often Paradox')}` : `Lv${floorLv(b.a)}~${floorLv(b.b)}`} · ${L(`${b.ids.length}종 (만남 ${seenIn(b.ids)})`, `${b.ids.length} (met ${seenIn(b.ids)})`)}</span></summary>${mon(b.ids)}</details>`).join('')}
        <h3>${L('나오는 아이템', 'Items')} <span class="dim">${L('마지막 층 기준 확률', 'odds on the last floor')} · ${dg.pure ? L(`한 층에 아이템 ${ITEMS_PER_FLOOR[0] + 2}~${ITEMS_PER_FLOOR[1] + 4}개, 돈 무더기 없음 (적이 떨어뜨리는 것도 아이템)`, `${ITEMS_PER_FLOOR[0] + 2}–${ITEMS_PER_FLOOR[1] + 4} items per floor, no money piles (enemy drops are items too)`) : EX.view.floors.finds(dg)} · ${tierNote}</span></h3>
        ${itemHtml}
        ${table.money && !dg.pure ? `<p>💰 <b>${L('돈 무더기', 'Money piles')}</b> <span class="dim">${pctT(total * table.money)} · ${L('아이템 자리에 대신 놓이는 돈', 'money placed instead of an item')}</span></p>` : ''}
        ${megaHere.length ? `<p><b>${L('메가스톤', 'Mega Stones')}</b> <span class="dim">${L(`보스·이로치 ${+(MEGA_RATE.boss * (dg.megaMul || 1) * 100).toFixed(2)}%, 바닥 아이템·적이 떨어뜨리는 아이템 ${+(MEGA_RATE.floor * (dg.megaMul || 1) * 100).toFixed(2)}%${dg.megaMul ? ` (이 던전은 ${dg.megaMul}배)` : ''} · 던전 타입에 맞는 ${megaHere.length}종`, `bosses and shinies ${+(MEGA_RATE.boss * (dg.megaMul || 1) * 100).toFixed(2)}%, floor items and enemy drops ${+(MEGA_RATE.floor * (dg.megaMul || 1) * 100).toFixed(2)}%${dg.megaMul ? ` (×${dg.megaMul} in this dungeon)` : ''} · ${megaHere.length} matching the dungeon's types`)}</span>
        <details><summary class="dim">${L('눌러서 펼치기', 'Tap to expand')}</summary><div class="dg-items">${megaHere.map(iid => `<span class="dg-item" data-dexitem="${iid}">${ITEMS[iid].icon} ${esc(ITEMS[iid].n)}</span>`).join('')}</div></details></p>` : ''}
        ${sigHere.length ? `<p><b>${L('전용 도구', 'Signature items')}</b> <span class="dim">${L('보스가 주인이면 떨어뜨린다', 'Dropped by a boss that owns it')}</span><br>${sigHere.map(iid => `<span class="dg-item" data-dexitem="${iid}">${ITEMS[iid].icon} ${esc(ITEMS[iid].n)}</span>`).join(' ')}</p>` : ''}
      </div>`;
  }

  Object.assign(Tw, {
    DG_TABS, clearsOf, medalGroups, medalIcons, recordClear, medalSection, goBtn, dungeonList, prepareHard, postEndlessRank, endlessRankDialog, showDungeonInfo, dungeonInfoHtml,
  });
})(EX.town);
