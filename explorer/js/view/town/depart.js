// 거점 화면: 던전에 들어가기 전에 묻는 창 (규칙 안내, 가져갈 물건, 로그라이크 기술, 오늘의 도전)
'use strict';

(Tw => {
  async function prepareRun(id) {
    const dg = dungeonById(id);
    if (Tw.sosLocked(id) && Tw.save.sos.revived) return Tw.save.sos.thx ? Tw.resumeSOS() : Tw.receiveAOKAgain();
    if (Tw.sosLocked(id)) { UI.alert(L('🆘 구조 대기 중', '🆘 Awaiting rescue'), L(`<p>${esc(dg.n)}에서 구조를 기다리고 있어요. 구조를 받아 이어서 탐험하거나, 게시판에서 구조 요청을 포기하면 다시 들어갈 수 있어요.</p>`, `<p>You are waiting for rescue in ${esc(dg.n)}. Get rescued and continue, or give up the request on the Board to enter again.</p>`)); return; }
    const ch = Tw.mon(Tw.save.current);
    let from = 'start', carry = null;   // 끝없는 던전: 가방에서 가져갈 아이템
    if (dg.pure && Tw.pureBlocked(ch.sp)) { UI.alert(esc(dg.n), L(`<p>${esc(jo(Tw.monName(Tw.save.current), "은"))} 전설·환상 포켓몬이라 ${esc(dg.n)}에 들어갈 수 없어요.</p><p class="dim">리더를 다른 포켓몬으로 바꿔서 도전해 주세요.</p>`, `<p>${esc(Tw.monName(Tw.save.current))} is Legendary/Mythical and can't enter ${esc(dg.n)}.</p><p class="dim">Switch your leader to another Pokémon.</p>`)); return; }
    if (dg.pure) {
      const ok = await UI.confirm(esc(dg.n), L(`<ul>
        <li>Lv${rogueLv(dg)}로 혼자, 가방·지닌 물건 없이 입장${ch.held ? ` (${ITEMS[ch.held].icon}${esc(ITEMS[ch.held].n)}은 마을에 둠)` : ''}</li>
        <li>전설·환상 불가 · 보스 없음 · ${dg.floors}층</li>
        <li>클리어 보상: ${EX.systems.chests.pureText()} + ${ITEMS.purecrystal.icon}${ITEMS.purecrystal.n}</li>
        <li>보정: 받는 데미지 ${SOLO_DMG_MUL}배 · 과사열매 ${ROGUE_DROP_MUL.leppa}배·맥스엘릭서 ${ROGUE_DROP_MUL.elixir}배</li>
        <li>나오면 레벨·가방은 원래대로. 클리어·탈출하면 주운 것은 창고로, 쓰러지면 모두 잃음</li></ul>`, `<ul>
        <li>Enter alone at Lv${rogueLv(dg)} with no bag or held item${ch.held ? ` (${ITEMS[ch.held].icon}${esc(ITEMS[ch.held].n)} stays in town)` : ''}</li>
        <li>No Legendary/Mythical · no bosses · ${dg.floors} floors</li>
        <li>Clear reward: ${EX.systems.chests.pureText()} + ${ITEMS.purecrystal.icon}${ITEMS.purecrystal.n}</li>
        <li>Modifiers: damage taken ×${SOLO_DMG_MUL} · Leppa ×${ROGUE_DROP_MUL.leppa}, Max Elixir ×${ROGUE_DROP_MUL.elixir}</li>
        <li>Level and bag return to normal when you leave. Clear or escape to send finds to storage; faint and you lose everything</li></ul>`), L('들어간다', 'Enter'), L('그만둔다', 'Cancel'));
      if (!ok) return;
    } else if (dg.endless) {
      carry = await endlessCarryDialog(dg, ch);
      if (!carry) return;
    } else if (dg.mode === 'rogue') {
      const ok = await UI.confirm(esc(dg.n), L(`<p><b>로그라이크 던전</b>입니다.</p><ul>
        <li>레벨이 <b>${jo(ROGUE_LEVEL, '으로')}</b>, 가방이 초기화된 상태로 들어갑니다. (오랭열매 2개, 사과 1개 지급)</li>
        <li>지닌 물건은 그대로 지니고 들어갑니다${EX.systems.holding.worn(ch) ? ` (${ITEMS[ch.held].icon}${esc(ITEMS[ch.held].n)})` : ''}. 쓰러져도 잃지 않아요.</li>
        <li>던전에서 나오면 레벨과 가방이 원래대로 돌아옵니다.</li>
        <li>클리어하거나 탈출하면 주운 돈과 아이템(창고로)을 가져올 수 있습니다. 쓰러지면 아무것도 가져오지 못합니다.</li></ul>`, `<p>This is a <b>roguelike dungeon</b>.</p><ul>
        <li>You enter at <b>Lv${ROGUE_LEVEL}</b> with a fresh bag. (2 Oran Berries and 1 Apple provided)</li>
        <li>Your held item comes along${EX.systems.holding.worn(ch) ? ` (${ITEMS[ch.held].icon}${esc(ITEMS[ch.held].n)})` : ''}. You won't lose it even if you faint.</li>
        <li>Level and bag return to normal when you leave.</li>
        <li>Clear or escape to keep the money and items you found (items go to storage). Faint and you bring back nothing.</li></ul>`), L('들어간다', 'Enter'), L('그만둔다', 'Cancel'));
      if (!ok) return;
    } else {
      const ms = Tw.save.missions.accepted.filter(m => m.dungeon === id);
      const ok = await UI.confirm(esc(dg.n), `<p>${L(`${dg.floors}층짜리 던전입니다. (적 Lv ${dg.lv[0]}~${dg.lv[1]}, 내 레벨 ${ch.lv})`, `A ${dg.floors}-floor dungeon. (Enemies Lv ${dg.lv[0]}–${dg.lv[1]}, your level ${ch.lv})`)}</p>
      <p>${L('가방', 'Bag')}: ${Tw.save.bag.length}/${bagMax()}${Tw.save.bag.length ? '' : ` <span class="warn">${L('(비어 있음!)', '(empty!)')}</span>`}</p>
      ${ms.length ? `<p>${L('이 던전의 임무', 'Missions here')}: ${ms.map(m => m.floor + 'F').join(', ')}</p>` : ''}
      ${Tw.partyList().length ? `<p>${L('🤝 동료', '🤝 Team')}: ${Tw.partyList().map(id => `${esc(Tw.monName(id))} Lv${Tw.mon(id).lv}`).join(', ')}</p>` : `<p class="dim">${L(`혼자 갑니다. 혼자 탐험 보정으로 적에게 받는 데미지가 ${SOLO_DMG_MUL}배, HP를 뺀 능력치가 ${SOLO_STAT_MUL}배예요. (동료 화면에서 동료를 고를 수 있어요)`, `Going alone. The solo bonus makes damage taken ×${SOLO_DMG_MUL} and stats except HP ×${SOLO_STAT_MUL}. (Choose teammates on the Team screen)`)}</p>`}
        ${dg.megaMul ? megaFocusHtml() : ''}
        <p class="dim">${L('쓰러지면 가방 아이템의 절반(무작위)과 이번 탐험에서 주운 돈을 잃습니다. 레벨은 유지됩니다.', 'If you faint, you lose half your bag items (random) and the money found this run. Your level stays.')}</p>`, L('출발한다', 'Depart'), L('그만둔다', 'Cancel'), [],
        box => { const s = box.querySelector('[data-megafocus]'); if (s) s.onchange = () => { Tw.setMegaFocus(s.value || null); }; });
      if (!ok) return;
    }
    if (dg.mode === 'normal' && !(from = await EX.view.rest.pickStart(Tw.save, dg))) return;
    if (dg.mode === 'normal') await Story.inDungeon(dg.id, 'depart');   // 이야기: 출발하기 직전의 대사 (아직 클리어하지 않은 던전)
    startRun(dg, false, carry, from);
  }
  // 끝없는 던전 입장 (v1.05): 규칙 안내 + 가방에서 가져갈 아이템 고르기 (모두 합쳐 ENDLESS.carry개까지). 고르면 그 목록, 그만두면 null
  function endlessCarryDialog(dg, ch) {
    const bag = Tw.save.bag.map(b => ({ id: b.id, n: b.n })).filter(b => ITEMS[b.id]);
    const pick = bag.map(() => 0), total = () => pick.reduce((a, n) => a + n, 0);
    const rows = () => bag.map((b, i) => `<div class="row"><span class="grow">${Tw.itemLabel(b.id)} <span class="dim">×${b.n}</span></span>
      <button class="btn sm ghost" data-c="${i}" data-d="-1" ${pick[i] ? '' : 'disabled'}>−</button><b class="carry-n">${pick[i]}</b><button class="btn sm ghost" data-c="${i}" data-d="1" ${pick[i] < b.n && total() < ENDLESS.carry ? '' : 'disabled'}>＋</button></div>`).join('') || `<p class="dim">${L('가방이 비어 있어요.', 'The bag is empty.')}</p>`;
    const pl = Tw.partyList();
    return new Promise(res => UI.open({
      title: '♾ ' + dg.n, wide: true,
      html: LANG === 'en' ? `<p>An <b>endless roguelike dungeon</b>.</p><ul>
        <li>You enter alone at <b>Lv${rogueLv(dg)}</b>. Your held item${EX.systems.holding.worn(ch) ? ` (${ITEMS[ch.held].icon}${esc(ITEMS[ch.held].n)}${sigLv(ch.held) ? ' +' + sigLv(ch.held) : ''})` : ''} and stats raised with vitamins and Gummis come along. Stats scale with level (full at Lv100).</li>
        <li>Enemies start at Lv${endlessLv(1)} on floor 1, reach Lv${MAX_LEVEL} at floor ${ENDLESS.maxFloor}, and keep rising by ${ENDLESS.afterStep} per floor after. There is <b>no level cap</b> here, so your team can grow past Lv100 (back to normal when you leave).</li>
        <li>A legendary boss every 10 floors. Defeat it and you can return to town from the stairs.</li>
        <li>Every ${ENDLESS.allyEvery} floors, beating the boss brings in a teammate at the leader's level (up to ${ENDLESS.allyMax}${pl.length ? `: ${pl.slice(0, ENDLESS.allyMax).map(id => esc(Tw.monName(id))).join(' → ')}` : '; your team list is empty now'}).</li>
        <li>From floor 11, a special rule is added every 10 floors. Gummis appear often, and Gummis eaten here give +${endlessGummyAmt('atk')} per stat, up to +${endlessGummyCap('atk')}, <b>for this run only</b>.</li>
        <li>Return to bring everything you found to storage. If you faint, you lose the items and money found this run, and only the remaining items you brought return to storage.</li></ul>
        <h4>Items to bring <span class="dim">(<b class="carry-t">${total()}</b>/${ENDLESS.carry})</span></h4><div class="carry-list">${rows()}</div>${Tw.save.best[dg.id] ? `<p class="dim">Best record: floor ${Tw.save.best[dg.id]}</p>` : ''}` : `<p><b>끝이 없는 로그라이크 던전</b>입니다.</p><ul>
        <li><b>Lv${rogueLv(dg)}</b>로 혼자 들어갑니다. 지닌 물건${EX.systems.holding.worn(ch) ? ` (${ITEMS[ch.held].icon}${esc(ITEMS[ch.held].n)}${sigLv(ch.held) ? ' +' + sigLv(ch.held) : ''})` : ''}과 영양제·구미로 올린 능력치는 가져가요. 능력치는 레벨에 비례해서 붙어요 (Lv100에서 전부).</li>
        <li>적은 1층 Lv${endlessLv(1)}부터 ${ENDLESS.maxFloor}층에 Lv${MAX_LEVEL}, 그 뒤로도 층마다 ${ENDLESS.afterStep}씩 끝없이 오릅니다. 이 던전에서는 <b>레벨 한계가 없어서</b> 탐험대도 Lv100을 넘어 자라요 (나오면 원래대로).</li>
        <li>10층마다 전설 보스. 쓰러뜨리면 계단에서 마을로 돌아갈 수 있어요.</li>
        <li>${ENDLESS.allyEvery}층마다 보스를 쓰러뜨리면 동료가 한 명씩 리더와 같은 레벨로 합류해요 (최대 ${ENDLESS.allyMax}명${pl.length ? `: ${pl.slice(0, ENDLESS.allyMax).map(id => esc(Tw.monName(id))).join(' → ')}` : ', 지금은 동료 목록이 비어 있어요'}).</li>
        <li>11층부터 10층마다 특수 규칙이 하나 붙어요. 구미가 자주 나오고, 던전에서 먹은 구미는 +${endlessGummyAmt('atk')}씩 능력치마다 +${endlessGummyCap('atk')}까지 <b>이번 탐험 동안만</b> 올라요.</li>
        <li>돌아오면 주운 것을 모두 창고로 가져와요. 쓰러지면 이번에 주운 아이템·돈은 잃고, 들고 간 아이템 중 남은 것만 창고로 돌아와요.</li></ul>
        <h4>가져갈 아이템 <span class="dim">(<b class="carry-t">${total()}</b>/${ENDLESS.carry}개)</span></h4><div class="carry-list">${rows()}</div>${Tw.save.best[dg.id] ? `<p class="dim">최고 기록 ${Tw.save.best[dg.id]}층</p>` : ''}`,
      choices: [{ label: L('들어간다', 'Enter'), fn: () => res(bag.map((b, i) => ({ id: b.id, n: pick[i] })).filter(b => b.n > 0)) }, { label: L('그만둔다', 'Cancel'), fn: () => res(null) }], cancel: () => res(null),
      onOpen: box => box.addEventListener('click', e => {
        const b = e.target.closest('[data-c]'); if (!b) return;
        const i = +b.dataset.c, d = +b.dataset.d;
        pick[i] = Math.max(0, Math.min(bag[i].n, pick[i] + d, pick[i] + (ENDLESS.carry - total())));
        box.querySelector('.carry-list').innerHTML = rows(); box.querySelector('.carry-t').textContent = total();
      }),
    }));
  }
  // 메가 진화의 탑: 노릴 메가스톤 (나오는 메가스톤의 MEGA_FOCUS_RATE만큼이 이 스톤)
  function megaFocusHtml() {
    const list = MEGA_STONES.map(id => [id, ITEMS[id].n]).sort((a, b) => a[1].localeCompare(b[1], 'ko'));
    return `<p>${L('♾️ 노릴 메가스톤', '♾️ Target Mega Stone')} <select data-megafocus="1"><option value="">${L('고르지 않음', 'None')}</option>${list.map(([id, n]) => `<option value="${id}" ${Tw.save.megaFocus === id ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
      <br><span class="dim">${L(`고르면 이 탑에서 나오는 메가스톤의 ${Math.round(MEGA_FOCUS_RATE * 100)}%가 그 스톤이 돼요.`, `If chosen, ${Math.round(MEGA_FOCUS_RATE * 100)}% of the Mega Stones from this tower will be that stone.`)}</span></p>`;
  }
  // 로그라이크 기술 고르기 (v0.95): Lv5까지 배우는 기술이 4개를 넘으면 입장할 때 4개를 고른다
  //  처음에는 자동으로 들어가던 4개(마지막 4개)를 골라 두고, 고른 조합은 포켓몬마다 기억한다 (ch.rogueMoves)
  //  결과: 고른 기술 배열 / null (고를 필요 없음) / false (그만둔다)
  function pickRogueMoves(id, lv = ROGUE_LEVEL) {
    const ch = Tw.mon(id), sp = ch.sp;
    // 골라 둔 모습(버드렉스 기수 모습 등)이 있으면 그 모습이 배우는 기술로 (v0.100: 예전에는 원래 모습의 기술만 가져갔다)
    const lsp = ch.form && DATA.species[ch.form]?.f?.[0] === sp ? ch.form : sp;
    const pool = learnableUpTo(lsp, lv).filter(m => DATA.moves[m]);
    if (pool.length <= 4) return Promise.resolve(lsp !== sp ? pool : null);
    const saved = (ch.rogueMoves || []).filter(m => pool.includes(m));
    let sel = saved.length ? saved : defaultMoves(lsp, lv).filter(m => pool.includes(m));
    return new Promise(res => {
      const show = focus => UI.open({ title: L(`📘 ${esc(Tw.monName(id))} Lv${lv} — 가져갈 기술 4개`, `📘 ${esc(Tw.monName(id))} Lv${lv} — choose 4 moves`), wide: true,
      html: `<p class="dim">${L(`이 레벨까지 배우는 기술이 ${pool.length}개라 4개만 가져갈 수 있어요. 눌러서 넣고 빼세요. (고른 조합은 다음 로그라이크에도 기억해요)`, `It learns ${pool.length} moves by this level, but you can bring only 4. Tap to add or remove. (Your choice is remembered for the next roguelike)`)}</p>`,
        choices: [
          ...pool.map((m, i) => ({ def: focus === i, label: `${sel.includes(m) ? '✅' : '⬜'} ${moveLine(m)}`, disabled: !sel.includes(m) && sel.length >= 4,
            sub: !sel.includes(m) && sel.length >= 4 ? L('4개를 골랐어요. 다른 기술을 빼면 넣을 수 있어요', '4 chosen. Remove one to add this') : '',
            fn: () => { sel = sel.includes(m) ? sel.filter(x => x !== m) : [...sel, m]; setTimeout(() => show(i), 0); } })),
          { def: focus == null, label: L(`▶ 이 기술로 출발한다 (${sel.length}/4)`, `▶ Depart with these moves (${sel.length}/4)`), disabled: !sel.length,
            fn: () => { res(Tw.keepRogueMoves(ch, pool.filter(m => sel.includes(m)))); } },
          { label: L('그만둔다', 'Cancel'), fn: () => res(false) }],
        cancel: () => res(false) });
      show(null);
    });
  }
  async function startRun(dg, hard, carry = null, from = 'start') {
    const lead = Tw.save.current;
    const rogueMoves = !hard && dg.mode === 'rogue' ? await pickRogueMoves(lead, rogueLv(dg)) : null;
    if (rogueMoves === false) return;
    const run = Tw.makeRun(dg, hard, carry, from, rogueMoves);
    Tw.show('dungeon-screen');
    Dungeon.enter(run);
  }
  // 오늘의 도전: 그날 정해진 포켓몬으로, 하루 한 번
  async function prepareDaily(practice) {
    if (!practice && Progress.dailyRecord()) return;
    if (practice && !Progress.dailyRecord()) return;   // 연습은 공식 도전을 한 뒤에
    const dg = Progress.setupDaily();
    const ok = practice ? await UI.confirm('🔁 ' + esc(dg.n) + L(' 연습', ' practice'), L('<p>오늘과 같은 포켓몬·같은 맵으로 다시 도전합니다. 기록·보상이 없고, 주운 것도 가져오지 않습니다.</p>', "<p>Try again with today's Pokémon and map. No record or reward, and you don't keep what you find.</p>"), L('연습한다', 'Practice'), L('그만둔다', 'Cancel')) : await UI.confirm(esc(dg.n), `<div class="center">${portraitImg(dg.hero, 'portrait big')}</div>` + L(`
      <p class="center">오늘의 주인공 <b>${esc(spName(dg.hero))}</b> Lv${ROGUE_LEVEL}</p><ul>
        <li>${dg.floors}층짜리 로그라이크 던전입니다. 오늘은 누구나 같은 포켓몬, 같은 맵으로 도전합니다.</li>
        <li>기록·보상은 <b>하루 한 번</b>입니다 (그 뒤로는 연습할 수 있어요). 도중에 창을 닫으면 그 층의 처음부터 이어집니다.</li>
        <li>가방은 오랭열매 2개, 사과 1개, 자갈 5개로 시작합니다. 내 캐릭터와 가방은 그대로 보존됩니다.</li>
        <li>보상: 도달한 층 × ₽${Progress.DAILY_REWARD.floor} (완주하면 ₽${Progress.DAILY_REWARD.clear} 추가). 쓰러져도 받을 수 있어요.</li></ul>`, `
      <p class="center">Today's hero: <b>${esc(spName(dg.hero))}</b> Lv${ROGUE_LEVEL}</p><ul>
        <li>A ${dg.floors}-floor roguelike dungeon. Everyone plays the same Pokémon and the same map today.</li>
        <li>Records and rewards are <b>once a day</b> (practice after that). If you close the window midway, you resume from the start of that floor.</li>
        <li>The bag starts with 2 Oran Berries, 1 Apple and 5 Gravelerocks. Your own character and bag are kept as they are.</li>
        <li>Reward: floor reached × ₽${Progress.DAILY_REWARD.floor} (+₽${Progress.DAILY_REWARD.clear} for finishing). You get it even if you faint.</li></ul>`), L('도전한다', 'Challenge'), L('그만둔다', 'Cancel'));
    if (!ok) return;
    const run = Tw.makeDaily(dg, practice);
    Tw.show('dungeon-screen');
    Dungeon.enter(run);
  }

  function resumeRun() {
    const run = Tw.savedRun();
    Tw.show('dungeon-screen');
    Dungeon.enter(run);
  }

  Object.assign(Tw, { prepareRun, pickRogueMoves, startRun, prepareDaily, resumeRun });
})(EX.town);
