// 거점: 탐험이 끝났을 때
'use strict';

(Tw => {
  // 쓰러졌을 때 (일반·하드 던전): 가방 아이템 절반 (점착 1/4), 지닌 물건 50% (점착 25%), 주운 돈을 잃는다. 결과 문구를 돌려준다
  function faintLoss(p, r) {
    const lines = [], bag = r.bag.slice();
    const half = abilityOf(p).stickyHold ? bag.length / 4 : bag.length / 2;
    const loseN = Math.floor(half) + (Math.random() < half % 1 ? 1 : 0);
    if (abilityOf(p).stickyHold) lines.push(L(`[${abilityName(p.ability)}] 아이템을 꽉 붙잡고 있었다!`, `[${abilityName(p.ability)}] It held on tight to its items!`));
    const lost = [];
    for (let i = 0; i < loseN; i++) lost.push(bag.splice(rand(bag.length), 1)[0]);
    Tw.save.bag = bag;
    if (p.held && Math.random() < (abilityOf(p).stickyHold ? 0.25 : 0.5)) { lost.push(EX.systems.holding.take(p)); if (Tw.mon(p.mon)) EX.systems.holding.set(Tw.mon(p.mon), null); }
    Tw.save.money = Math.max(0, Tw.save.money - r.money);
    if (lost.length) lines.push(L(`가방의 아이템 ${lost.length}개를 잃어버렸다: `, `Lost ${lost.length} bag items: `) + `${lost.map(b => ITEMS[b.id].icon + esc(ITEMS[b.id].n) + (b.n > 1 ? '×' + b.n : '')).join(', ')}`);
    else lines.push(L('가방의 아이템은 무사했다.', 'The bag items were safe.'));
    if (r.money) lines.push(L(`주웠던 돈 ₽${jo(r.money, '을')} 잃어버렸다...`, `Lost the ₽${r.money} you found...`));
    return lines;
  }

  // 예전 하드모드(기본 아이템으로 들어감)의 탐험: 주운 것만 창고로, 쓰러지면 모두 잃는다
  function finishKit(r, success, lines) {
    if (!success) { Tw.save.money = Math.max(0, Tw.save.money - r.money); lines.push(L('쓰러져서 주운 아이템과 돈을 모두 잃었다...', 'You fainted and lost all the items and money you found...')); return; }
    const left = {}; for (const b of r.kit) left[b.id] = (left[b.id] || 0) + b.n;
    const got = [];
    for (const b of r.bag) { const take = Math.min(b.n, left[b.id] || 0); if (take) left[b.id] -= take; if (b.n - take > 0) got.push({ id: b.id, n: b.n - take }); }
    got.forEach(b => Tw.storeDeposit(b.id, b.n));
    lines.push(got.length ? L(`주운 아이템 ${got.length}종을 창고에 넣었다.`, `Put ${got.length} kinds of found items in storage.`) : L('주운 아이템은 없다.', 'No items found.'));
  }
  // 일반 던전의 클리어: 보너스, 처음이면 새로 열리는 것
  function clearNormal(dg, lines) {
    const bonus = dg.floors * (5 + dg.lv[1]);
    Tw.save.money += bonus;
    lines.push(`${L('던전 클리어 보너스', 'Dungeon clear bonus')} ₽${bonus}`);
    if (Tw.save.cleared[dg.id]) return;
    const shut = DUNGEONS.filter(d => !Tw.unlocked(d));
    Tw.save.cleared[dg.id] = true;
    for (const next of shut.filter(Tw.unlocked)) lines.push(L(`새 던전 <b>${esc(jo(next.n, '이'))}</b> 열렸다!`, `New dungeon <b>${esc(next.n)}</b> unlocked!`));
    Tw.payQuests(lines);
    const goal = EX.systems.quests.goal(Tw.save), to = goal && dungeonById(goal.dg);
    if (to) lines.push(L(`🧭 다음 목표: <b>${esc(to.n)}</b>`, `🧭 Next goal: <b>${esc(to.n)}</b>`));
  }
  // 일반·테마 던전과 하드모드를 마친 뒤. 하드모드에는 클리어 보너스와 임무가 없다
  function finishNormal(r, outcome, success, p, lines, aoks, dg) {
    Tw.Roster.keep(Tw.save, p, true);
    if (r.kit && r.kit.length) { finishKit(r, success, lines); return; }
    if (!success) { lines.push(...faintLoss(p, r), L(`레벨은 유지된다. (Lv${p.lv})`, `Your level stays. (Lv${p.lv})`)); return; }
    Tw.save.bag = r.bag;
    if (r.swept && r.swept.length) lines.push(L(`🎒 보스 층에 남은 물건을 챙겼다: ${r.swept.join(', ')}`, `🎒 Picked up what was left on the boss floor: ${r.swept.join(', ')}`));
    if (r.hard) { if (r.money) lines.push(`${L('주운 돈', 'Money found')} ₽${r.money}`); return; }
    if (outcome === 'clear') clearNormal(dg, lines);
    payMissions(r, p, lines, aoks);
  }
  // 끝낸 임무의 보상
  function payMissions(r, p, lines, aoks) {
    for (const m of Tw.save.missions.accepted.filter(m => r.done.includes(m.id))) {
      if (m.kind === 'sos' && m.online) {
        Tw.save.rescued = Tw.save.rescued || {};
        Tw.save.rescued[m.sosId] = { sp: m.client, shiny: m.shiny, thanked: false, online: true, claimed: false, docId: m.docId, dungeon: m.dungeon, floor: m.floor, me: { sp: p.sp, lv: p.lv, shiny: !!p.shiny } };
        Progress.add('rescues'); Tw.noteFirst('rescue', { dungeon: m.dungeon, floor: m.floor }); Tw.milestoneGift('rescues', lines);
      } else if (m.kind === 'sos') {
        const code = Codes.encode('aok', { id: m.sosId, sp: p.sp, lv: p.lv, sh: p.shiny ? 1 : 0 });
        Tw.save.rescued = Tw.save.rescued || {}; Tw.save.rescued[m.sosId] = { sp: m.client, shiny: m.shiny, thanked: false };
        Tw.save.aokSent = [...(Tw.save.aokSent || []), { id: m.sosId, sp: m.client, code, at: Date.now() }].slice(-10);
        aoks.push({ m, code }); Tw.codeRescueBonus(m, lines);
        Progress.add('rescues'); Tw.noteFirst('rescue', { dungeon: m.dungeon, floor: m.floor }); Tw.milestoneGift('rescues', lines);
      }
      Progress.add('missions');
      if (m.kind !== 'sos') Tw.milestoneGift('missions', lines);
      Tw.save.money += m.reward;
      if (m.item) Tw.storeAdd(m.item);
      if (m.box) Tw.storeAdd(m.box);
      if (m.mat) Tw.storeAdd(m.mat.id, m.mat.n);
      lines.push(`${L('임무 완료 보상', 'Mission reward')}: ${Tw.rewardText(m)}${m.item || m.box ? L(' (창고로)', ' (to storage)') : ''}`);
      Tw.addRankPts(m, lines);
    }
    Tw.save.missions.accepted = Tw.save.missions.accepted.filter(m => !r.done.includes(m.id));
  }
  const heldOne = c => (c.held ? [{ id: c.held, n: EX.systems.holding.count(c) }] : []);
  const tally = list => list.reduce((t, b) => { t[b.id] = (t[b.id] || 0) + b.n; return t; }, {});
  // 끝없는 던전: 리더가 들고 간 지닌 물건을 합류한 동료에게 넘겼으면 이제 그 동료의 것이다 (둘 다 지녀 늘어나지 않게)
  function handedOver(r, p) {
    const id = r.carried, lead = Tw.mon(p.mon); if (!id || !lead || p.held === id || r.bag.some(b => b.id === id)) return;
    if ((tally((r.party || []).flatMap(heldOne))[id] || 0) > (tally(r.startBag || [])[id] || 0)) EX.systems.holding.set(lead, null);
  }
  // 끝없는 던전에서 쓰러졌다: 동료가 지닌 것 가운데 들고 들어온 수를 넘는 것(주운 것)은 가방의 물건처럼 잃는다
  function dropFound(r, p) {
    const H = EX.systems.holding, lead = Tw.mon(p.mon), own = tally(r.startBag);
    if (r.carried && lead && !lead.held) own[r.carried] = (own[r.carried] || 0) + 1;   // 리더가 들고 온 것을 넘겨받았다 (handedOver)
    for (const a of r.party || []) {
      const n = H.count(a), keep = Math.min(n, own[a.held] || 0); if (!n) continue;
      own[a.held] -= keep; if (keep === n) continue;
      H.set(a, keep ? a.held : null, keep); if (Tw.mon(a.mon)) H.copy(Tw.mon(a.mon), a);
    }
  }
  // 로그라이크·오늘의 도전을 마친 뒤의 물건과 기록
  function finishRogue(r, success, p, lines, outcome, dg, reached) {
    handedOver(r, p);
    if (r.practice) {   // 오늘의 도전 연습 (v1.07): 주운 것·돈은 가져오지 않는다
      Tw.save.money = Math.max(0, Tw.save.money - r.money);
    } else if (success) {
      const items = r.bag.filter(b => ITEMS[b.id]).concat(heldOne(p));
      // 들고 들어간 지닌 물건은 캐릭터가 계속 지니고 있으므로 하나 빼고 가져온다 (복사되지 않게)
      if (r.carried) { const k = items.findIndex(b => b.id === r.carried); if (k >= 0) { if (items[k].n > 1) items[k] = { ...items[k], n: items[k].n - 1 }; else items.splice(k, 1); } }
      items.forEach(b => Tw.storeDeposit(b.id, b.n));
      if (items.length) lines.push(L(`가져온 아이템 ${items.length}종을 창고에 넣었다.`, `Put ${items.length} kinds of items you brought back in storage.`));
      if (r.money) lines.push(`${L('주운 돈', 'Money found')} ₽${r.money}`);
      if (outcome === 'clear') { const bonus = dg.floors * 60; Tw.save.money += bonus; lines.push(`${L('완주 보너스', 'Completion bonus')} ₽${bonus}`); }
      if (outcome === 'clear' && dg.pure) { Tw.storeKeep(...EX.data.balance.chest.pure); lines.push(L(`${EX.systems.chests.pureText()}를 받았다! (창고로)`, `Got ${EX.systems.chests.pureText()}! (to storage)`)); Tw.storeKeep('purecrystal'); lines.push(L(`${ITEMS.purecrystal.icon} <b>${ITEMS.purecrystal.n}</b>을 받았다! (창고로) 성장의 🔨 강화에서 +3 전용 도구를 +4로 만들 수 있다.`, `Got ${ITEMS.purecrystal.icon} <b>${ITEMS.purecrystal.n}</b>! (to storage) Use it in 🔨 Upgrade on Growth to make a +3 signature item +4.`)); }   // 청정의 탑 99층 보상
    } else if (dg.endless && r.startBag) {   // 끝없는 던전: 주운 것은 잃고, 들고 간 아이템 중 남은 것만 창고로 돌아온다
      dropFound(r, p);
      const left = tally(r.bag.concat(heldOne(p))), kept = tally((r.party || []).flatMap(heldOne));
      if (r.carried && left[r.carried]) left[r.carried]--;   // 리더가 계속 지니고 있는 것
      let back = 0;
      for (const b of r.startBag) { const own = Math.min(b.n, kept[b.id] || 0), n = Math.min(b.n - own, left[b.id] || 0); if (own) kept[b.id] -= own; if (n > 0) { Tw.storeDeposit(b.id, n); left[b.id] -= n; back += n; } }
      Tw.save.money = Math.max(0, Tw.save.money - r.money);
      lines.push(L(`쓰러져서 이번에 주운 아이템과 돈을 잃었다.${back ? ` 들고 간 아이템 ${back}개는 창고로 돌아왔다.` : ''}`, `You fainted and lost the items and money found this run.${back ? ` ${back} items you brought went back to storage.` : ''}`));
    } else {
      Tw.save.money = Math.max(0, Tw.save.money - r.money);
      lines.push(L('쓰러져서 아무것도 가져오지 못했다...', 'You fainted and brought back nothing...'));
    }
    if (dg.daily && r.practice) {   // 연습: 공식 기록·보상 없이 오늘의 연습 최고만
      const pb = Tw.save.dailyPractice && Tw.save.dailyPractice.date === r.daily ? Tw.save.dailyPractice : null, clear = outcome === 'clear';
      if (!pb || reached > pb.floor || (reached === pb.floor && (r.turns || 0) < pb.turns)) Tw.save.dailyPractice = { date: r.daily, floor: reached, turns: r.turns || 0, clear };
      lines.push(L(`🔁 연습: <b>${reached}F</b>${clear ? ' 완주!' : ''} · ${r.turns || 0}턴 (오늘 연습 최고 ${Tw.save.dailyPractice.floor}F · ${Tw.save.dailyPractice.turns}턴)`, `🔁 Practice: <b>${reached}F</b>${clear ? ' cleared!' : ''} · ${r.turns || 0} turns (today's practice best ${Tw.save.dailyPractice.floor}F · ${Tw.save.dailyPractice.turns} turns)`));
    } else if (dg.daily) {
      const { rec, reward } = Progress.recordDaily(r, outcome, reached);
      lines.push(L(`오늘의 도전 기록: <b>${rec.floor}F</b>${rec.clear ? ' 완주!' : ''} · ${rec.turns}턴 · ${rec.kills}마리 쓰러뜨림`, `Daily record: <b>${rec.floor}F</b>${rec.clear ? ' cleared!' : ''} · ${rec.turns} turns · ${rec.kills} KOs`));
      lines.push(`${L('도전 보상', 'Challenge reward')} ₽${reward}`);
      lines.push(L('기록은 탐험에서 친구에게 공유할 수 있습니다.', 'Share your record with friends from Explore.'));
    } else if (dg.endless) {   // 끝없는 던전: 도달한 층에 비례한 돈 (쓰러져도)
      const pay = endlessPay(r.floor); Tw.save.money += pay;
      lines.push(L(`♾ 도달한 층: <b>${r.floor}층</b> (최고 ${Tw.save.best[dg.id]}층)`, `♾ Floor reached: <b>${r.floor}</b> (best ${Tw.save.best[dg.id]})`));
      if (pay) lines.push(`${L('도달 보상', 'Depth reward')} ₽${pay}`);
      if (r.floor > ((Tw.save.endlessRec && Tw.save.endlessRec.floor) || 0)) Tw.save.endlessRec = { floor: r.floor, turns: r.turns || 0, lead: p.sp, party: (r.party || []).map(a => a.rsp || a.sp).slice(0, 3), sh: !!p.shiny, lv: p.lv, kills: r.kills || 0, gum: r.eGum || 0, ft: (r.eFt || []).slice(0, 100) };   // 랭킹에 올릴 내 최고 기록
      setTimeout(Tw.postEndlessRank, 0);
    } else lines.push(dg.endless ? '' : L(`레벨과 가방이 원래대로 돌아왔다. (최고 기록 ${Tw.save.best[dg.id]}F)`, `Level and bag returned to normal. (Best ${Tw.save.best[dg.id]}F)`));
  }
  // 탐험을 끝낸다: 기록·보상·잃는 것을 정하고 저장한다. 돌려주는 값: 결과 창에 쓸 것, 먼저 볼 이야기, 엔딩인지, 보여 줄 A-OK 코드
  function settleRun(r, outcome) {
    const dg = dungeonById(r.dungeon);
    const firstClear = !(Tw.save.cleared && Tw.save.cleared[dg.id]);   // 엔딩: 이번이 처음 완주인지 (아래에서 클리어 기록을 남기기 전에)
    const finale = outcome === 'clear' && !r.hard ? Story.finaleOf(dg.id) : null;   // 결과보다 먼저 볼 이야기 (처음 깰 때만)
    const p = r.p;
    const success = outcome === 'clear' || outcome === 'escape';
    const lines = [], aoks = [];
    const reached = outcome === 'clear' ? dg.floors : r.floor;
    if (!success) Progress.add('faints');
    if (outcome === 'faint') Tw.noteFirst('faint', { dungeon: dg.id, floor: r.floor });   // 엔딩: 처음 쓰러진 곳
    if (outcome === 'clear' && !r.hard) EX.systems.rest.clear(Tw.save, dg.id);   // 다음에는 처음부터
    if (!dg.daily) Tw.save.best[dg.id] = Math.max(Tw.save.best[dg.id] || 0, reached);
    if (outcome === 'clear' && r.hard) {   // 하드모드 클리어: 계정 기준 기록 (v0.99, save.hardCleared). 어느 포켓몬으로 깼는지도 남겨 둔다 (hardClears)
      const k = p.sp; Tw.save.hardClears = Tw.save.hardClears || {}; Tw.save.hardClears[k] = { ...(Tw.save.hardClears[k] || {}), [dg.id]: true };
      const was = (Tw.save.hardCleared || {})[dg.id];
      Tw.save.hardCleared = { ...(Tw.save.hardCleared || {}), [dg.id]: true };
      if (!was) lines.push(L(`☠ ${esc(jo(dg.n, '을'))} 하드모드로 처음 클리어했다!`, `☠ First Hard Mode clear of ${esc(dg.n)}!`) + ` <span class="dim">(${L('하드 클리어', 'Hard clears')} ${HARD_LIST.filter(id => Tw.save.hardCleared[id]).length}/${HARD_LIST.length})</span>`);
      if (dg.id === EX.systems.loops.last()) lines.push(...Tw.medalLines(EX.systems.loops.award(Tw.save, [p.mon, ...(r.party || []).map(a => a.mon)])));
    } else if (outcome === 'clear' && !dg.daily) {
      const was = Tw.clearsOf(p.sp)[dg.id];
      const got = Tw.recordClear(p.sp, dg);
      if (dg.mode === 'rogue') Tw.save.cleared[dg.id] = true;
      if (!was) lines.push(L(`✔ ${esc(jo(spName(p.sp), '으로'))} ${esc(jo(dg.n, '을'))} 처음 클리어했다!`, `✔ First clear of ${esc(dg.n)} with ${esc(spName(p.sp))}!`));
      for (const m of got) lines.push(`${m.icon} <b>${L('메달 획득', 'Medal earned')}: ${esc(m.n)}</b> — ${L(`${esc(jo(spName(p.sp), '으로'))} ${esc(m.d.replace('모두 클리어', '모두 클리어했다!'))}`, `${esc(m.d)} with ${esc(spName(p.sp))}!`)}`);
    }
    Tw.saveParty(r);
    lines.push(...Tw.settleRecruits(success));
    if (dg.mode === 'normal') finishNormal(r, outcome, success, p, lines, aoks, dg);
    else finishRogue(r, success, p, lines, outcome, dg, reached);
    Tw.save.run = null;
    Tw.save.day++;
    Tw.refreshDay();
    const got = Progress.check();
    if (got.length) lines.push(...got.map(a => `🏆 ${L('업적 달성', 'Record completed')}: <b>${esc(a.n)}</b>`));
    Tw.persist();
    Tw.flushUpload(Tw.RETURN_GAP);   // 던전을 마치면 클라우드에 올린다 (지난 저장 뒤 10분이 안 됐으면 10분이 될 때)
    // 엔딩: 에리어 제로 최심부를 처음 완주하면 결과 창 뒤에
    const ending = outcome === 'clear' && dg.id === Tw.ENDING_DUNGEON && !r.hard && firstClear && (!Tw.save.endingSeen || EX.systems.loops.no(Tw.save) > 1);
    if (ending && !Tw.save.endingSeen) { Tw.save.endingSeen = Tw.save.day; Tw.save.endingAt = { day: Tw.save.day, sec: Math.round(Tw.save.playSec || 0) }; Tw.save.endingRec = Tw.endingRecord(); Tw.voteEnding(); }
    const result = { outcome, dg: dg.id, reached, lines, sp: townLook(p), shiny: !!Tw.mon(p.mon)?.shiny, stats: runStatsHtml(r) };
    if (finale) Tw.save.finale = { scene: finale, result, ending };   // 이야기를 먼저 보여 주고 결과는 나중에 (finale.js)
    if (ending || finale) Tw.persist();
    return { result, finale, ending, aoks };
  }

  // 탐험대 기록: 포켓몬마다 준 데미지·받은 데미지 막대 그래프 (쓰러뜨린 수·회복량)
  function runStatsHtml(r) {
    const st = Object.entries(r.stats || {}).map(([id, v]) => ({ id, ...v })).filter(v => v.dealt || v.taken || v.kills);
    if (!st.length) return '';
    st.sort((a, b) => b.leader - a.leader || b.dealt - a.dealt);
    const max = Math.max(1, ...st.map(v => Math.max(v.dealt, v.taken)));
    const total = st.reduce((s, v) => s + v.dealt, 0) || 1;
    const bar = (n, cls) => `<span class="rs-bar"><i class="${cls}" style="width:${(n / max * 100).toFixed(1)}%"></i></span><b>${n.toLocaleString()}</b>`;
    return `<h3>${L('📊 탐험대 기록', '📊 Team stats')}</h3><div class="rs">${st.map(v => `<div class="rs-row">
      ${portraitImg(Tw.mon(v.id) ? townLook(Tw.mon(v.id)) : v.sp, 'portrait sm', 'Normal', Tw.mon(v.id)?.shiny)}
      <div class="rs-main"><div class="rs-name">${v.leader ? '👑 ' : ''}${esc(Tw.mon(v.id) ? Tw.monName(v.id) : spName(v.sp))} <span class="dim">· ${L('쓰러뜨림', 'KOs')} ${v.kills} · ${L('딜 비중', 'damage share')} ${Math.round(v.dealt / total * 100)}%${v.heal ? ` · ${L('회복', 'healed')} ${v.heal.toLocaleString()}` : ''}</span></div>
          <div class="rs-line"><span class="rs-k">${L('준 피해', 'Dealt')}</span>${bar(v.dealt, 'dealt')}</div>
          <div class="rs-line"><span class="rs-k">${L('받은 피해', 'Taken')}</span>${bar(v.taken, 'taken')}</div></div></div>`).join('')}</div>`;
  }

  // 마지막 던전의 결과 창까지 다 봤다
  function endFinale() { delete Tw.save.finale; Tw.persist(); }

  Object.assign(Tw, { settleRun, endFinale });
})(EX.town);
