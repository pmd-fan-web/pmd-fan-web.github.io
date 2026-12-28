// 던전 화면: 진행이 알려 오면 띄우는 창 (보스, 스케치, 새 기술, 임무 완료, 계단)
'use strict';

(Dn => {
  function bossWindow(b) {
    UI.open({
      title: Dn.run.floor === Dn.D.dg.floors || Dn.D.dg.endless ? L('⚠ 보스 층', '⚠ Boss floor') : L('⚠ 중간 보스', '⚠ Mid-boss'),
      html: `<div class="boss-intro">${portraitImg(looksOf(b), 'portrait big', 'Angry', b.shiny)}<div>
        <p><b>${esc(spName(looksOf(b)))}</b> Lv${b.lv}</p><p>${L(`${esc(jo(spName(b.sp), '이'))} 앞을 가로막고 있다!`, `${esc(spName(b.sp))} blocks the way!`)}</p>
        <p class="dim">${L('쓰러뜨리면 계단이 나타난다. 보스는 상태이상이 절반만 지속된다.', 'Defeat it to reveal the stairs. Status conditions last half as long on bosses.')}</p></div></div>`,
      choices: [{ label: L('싸운다!', 'Fight!'), fn: () => Dn.bossStart(b) }], cancel: () => Dn.bossStart(b),
    });
  }

  function sketchWindow(user, tgt, cands, left) {
    const mvLabel = m => { const d = DATA.moves[m]; return `${esc(d.n)} <span class="dim">${typeName(d.t)} · ${MOVE_CLS[d.c]}${powText(d) ? L(' · 위력 ', ' · Pow ') + powText(d) : ''}</span>`; };
    UI.open({
      title: L(`✏️ 스케치 — ${esc(Dn.nm(tgt))}의 기술`, `✏️ Sketch — ${esc(Dn.nm(tgt))}'s moves`),
      html: L(`<p>하나를 골라 영구히 배웁니다. 스케치 칸이 그 기술로 바뀌어요. <span class="dim">(남은 스케치 ${left}번)</span></p>`, `<p>Pick one to learn permanently. Sketch's slot becomes that move. <span class="dim">(${left} Sketch uses left)</span></p>`),
      choices: [...cands.map(m => ({ label: mvLabel(m), sub: DATA.moves[m].d || '', fn: () => Dn.learnSketch(user, m, Dn.now()) })), { label: L('그만둔다 (횟수는 줄지 않는다)', "Cancel (doesn't use it up)"), fn: () => {} }],
      cancel: () => {},
    });
  }

  function learnWindow(mid) {
    const p = Dn.P(), mv = DATA.moves[mid];
    UI.open({
      title: `${L('새 기술', 'New move')}: ${esc(mv.n)}`,
      html: `${moveDetailHtml(mid)}<p>${L('기술을 4개 알고 있다. 잊을 기술을 고르세요.', 'You already know 4 moves. Pick one to forget.')}</p>`,
      choices: [...p.moves.map((m, i) => ({ label: moveLine(m.id, m.pp, m.max), sub: esc(DATA.moves[m.id].d || moveEffects(m.id).join(' ')), fn: () => Dn.learnOver(p, i, mid) })),
        { label: L(`${esc(jo(mv.n, '을'))} 배우지 않는다`, `Don't learn ${esc(mv.n)}`), fn: () => {} }],
      cancel: false,
    });
  }

  function missionDoneWindow(msg) {
    // 연타하다 실수로 나가지 않게: '계속한다'를 위에, 처음부터 골라 둔다. 이 던전에 남은 임무도 보여 준다
    const left = Game.save.missions.accepted.filter(m => m.dungeon === Dn.run.dungeon && !Dn.run.done.includes(m.id)).sort((a, b) => a.floor - b.floor);
    const KIND = L({ rescue: '구조', outlaw: '수배', find: '탐색', sos: '친구 구조' }, { rescue: 'Rescue', outlaw: 'Outlaw', find: 'Search', sos: 'Friend rescue' });
    UI.open({
      title: L('임무 완료', 'Mission complete'), html: `<p>${esc(msg)}</p>${left.length ? `<p>${L('이 던전에 남은 임무', 'Missions left in this dungeon')}: ${left.map(m => `<b>${m.floor}F</b> ${KIND[m.kind] || ''}`).join(' · ')}</p>` : `<p class="dim">${L('이 던전에 남은 임무는 없습니다.', 'No missions left in this dungeon.')}</p>`}
          <p class="dim">${L('보상은 계단으로 나가거나 탈출해도 받을 수 있어요.', 'You get the reward whether you leave by the stairs or escape.')}</p>`,
      choices: [{ label: L('탐험을 계속한다', 'Keep exploring'), fn: () => {}, def: true }, { label: L('마을로 돌아가 보상 받기', 'Return to town for the reward'), fn: () => Game.endRun('escape') }],
      cancel: () => {},
    });
  }
  function stairsWindow() {
    const edg = dungeonById(Dn.run.dungeon);
    if (edg.endless && Dn.run.bossDone === Dn.run.floor) {
      UI.open({ title: L('♾ 끝없는 던전', '♾ Endless Dungeon'), html: L(`<p><b>${Dn.run.floor}층</b>까지 왔다! 더 내려갈까요, 마을로 돌아갈까요?</p><p class="dim">돌아가면 주운 아이템·돈을 모두 가져가요. 계속 가다 쓰러지면 이번에 주운 것은 잃어요 (들고 온 가방은 남아요). 구미로 올린 능력은 돌아가면 사라져요.</p>`, `<p>You made it to <b>floor ${Dn.run.floor}</b>! Go deeper, or return to town?</p><p class="dim">If you return, you keep all items and money you found. If you faint going on, you lose what you found this run (the bag you brought stays). Stats raised with Gummis disappear when you return.</p>`),
        choices: [{ label: L(`${Dn.goWord()}간다 (${Dn.run.floor + 1}층)`, `Go ${Dn.goWord()} (floor ${Dn.run.floor + 1})`), fn: () => Dn.descend(true) }, { label: L('마을로 돌아간다', 'Return to town'), fn: () => Game.endRun('escape') }, { label: L('그만둔다', 'Cancel'), fn: () => {} }], cancel: () => {} });
      return;
    }
    const last = Dn.run.floor >= edg.floors && !edg.endless, left = Dn.missionsLeftHere();
    const warn = left.length ? `<p class="warn">${L(`⚠ 이 층에 아직 끝내지 않은 임무가 있어요! 이대로 ${last ? '나가면' : Dn.goWord() + '가면'} 이번 탐험에서는 다시 할 수 없어요.`, `⚠ There are unfinished missions on this floor! If you ${last ? 'leave' : 'go ' + Dn.goWord()} now, you can't do them this run.`)}</p>${left.map(m => `<div class="row"><div class="grow">${Game.missionText(m)}</div></div>`).join('')}` : '';
    UI.open({
      title: left.length ? L('⚠ 임무가 남아 있어요', '⚠ Missions remain') : L('계단', 'Stairs'), html: warn + (last ? L('<p>출구가 보인다! 던전을 빠져나가시겠습니까?</p>', "<p>It's the exit! Leave the dungeon?</p>") : L(`<p>다음 층으로 가는 계단이 있다. ${Dn.goWord()}가시겠습니까?</p>`, `<p>Stairs to the next floor. Go ${Dn.goWord()}?</p>`)),
      choices: [{ label: left.length ? (last ? L('그래도 나간다', 'Leave anyway') : L(`그래도 ${Dn.goWord()}간다`, `Go ${Dn.goWord()} anyway`)) : (last ? L('나간다', 'Leave') : L(`${Dn.goWord()}간다`, `Go ${Dn.goWord()}`)), fn: () => Dn.descend(true) }, { label: L('그만둔다', 'Cancel'), fn: () => {} }], cancel: () => {},
    });
  }

  Dn.hear('missions', list => Game.missionAlert(list));
  Dn.hear('boss', bossWindow); Dn.hear('sketch', sketchWindow); Dn.hear('learn', learnWindow); Dn.hear('missionDone', missionDoneWindow); Dn.hear('stairs', stairsWindow);
})(EX.dungeon);
