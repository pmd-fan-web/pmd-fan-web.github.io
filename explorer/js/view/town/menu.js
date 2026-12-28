// 거점 화면: 던전 안의 임무 창과 메뉴
'use strict';

(Tw => {
  // 던전 안에서 받은 임무 보기
  function showMissions() {
    const r = Dungeon.run; if (!r || UI.isOpen()) return;
    Dungeon.stopAuto();
    const dg = dungeonById(r.dungeon), acc = Tw.save.missions.accepted;
    const mine = acc.filter(m => m.dungeon === dg.id).sort((a, b) => a.floor - b.floor), other = Tw.sortMissions(acc.filter(m => m.dungeon !== dg.id));
    const state = m => r.done.includes(m.id) ? `<span class="tag ok">${L('완료 · 마을로 돌아가면 보상', 'Done · reward when you return to town')}</span>`
      : m.floor === r.floor && !r.rest ? `<span class="tag here">${L('이 층', 'This floor')}</span>`
      : m.floor > r.floor ? `<span class="tag">${m.floor}F · ${L(`${m.floor - r.floor}층 아래`, `${m.floor - r.floor} floors down`)}</span>` : `<span class="tag dim">${m.floor}F · ${L('이미 지나침', 'already passed')}</span>`;
    const row = (m, st) => `<div class="row">${missionPortrait(m)}
      <div class="grow">${Tw.missionText(m)}<div class="dim">${L('보상', 'Reward')} ${Tw.rewardText(m)}</div>${st ? `<div>${st}</div>` : ''}</div></div>`;
    let html;
    if (r.mode !== 'normal') html = L('<p>로그라이크 던전에서는 임무를 진행할 수 없습니다.</p>', "<p>Missions can't be done in roguelike dungeons.</p>") + (acc.length ? `<p class="dim">${L(`받아 둔 임무 ${acc.length}개는 일반 던전에서 진행하세요.`, `Do your ${acc.length} accepted missions in normal dungeons.`)}</p>` : '');
    else {
      html = `<h3>${L(`${esc(dg.n)}의 임무`, `Missions in ${esc(dg.n)}`)} <span class="dim">(${L('지금', 'now')} ${EX.view.floors.label(r)})</span></h3>
        ${mine.length ? mine.map(m => row(m, state(m))).join('') : `<p class="dim">${L('이 던전에서 받은 임무가 없습니다.', 'No missions accepted for this dungeon.')}</p>`}
        ${other.length ? `<h3>${L('다른 던전의 임무', 'Missions in other dungeons')}</h3>${other.map(m => row(m)).join('')}` : ''}
        ${r.done.length ? `<p class="dim">${L('완료한 임무의 보상은 계단으로 나가거나 탈출하면 받습니다. 쓰러지면 받을 수 없어요.', "Rewards for completed missions come when you leave by the stairs or escape. You don't get them if you faint.")}</p>` : ''}`;
    }
    UI.open({ title: L('임무 확인', 'Missions'), wide: true, html, choices: [{ label: L('닫기', 'Close'), fn: () => {} }] });
  }

  // 던전 메뉴: 탭 (메뉴 / 던전 정보 / 설정 / 조작·가이드)
  function dungeonMenu(tabKey) {
    if (UI.isOpen() && !tabKey) return;
    Dungeon.stopAuto();
    const s = Tw.save.settings, t = tabKey || 'menu', D = Dungeon.floor, run = Dungeon.run;
    const tabs = [['menu', L('메뉴', 'Menu')], ['info', L('던전 정보', 'Dungeon info')], ['set', L('설정', 'Settings')], ['help', L('조작·가이드', 'Controls & guide')]];
    const head = `<div class="dex-tabs dm-tabs">${tabs.map(([k, n]) => `<button class="${t === k ? 'on' : ''}" data-dmtab="${k}">${n}</button>`).join('')}</div>`;
    const close = [{ label: L('닫기', 'Close'), fn: () => {} }];
    const onOpen = (box, m) => {
      box.querySelectorAll('[data-dmtab]').forEach(b => b.onclick = () => { if (b.dataset.dmtab !== t) { UI.close(m); dungeonMenu(b.dataset.dmtab); } });
      box.addEventListener('change', e => {
        if (e.target.dataset.set) Tw.setSetting(e.target.dataset.set, e.target.checked);
        if (e.target.dataset.setsel) Tw.setSetting(e.target.dataset.setsel, e.target.value);
        if (e.target.dataset.setnum) { Tw.setSetting(e.target.dataset.setnum, +e.target.value); Sound.play('menu'); }
      });
      box.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
        const a = b.dataset.act;
        if (a === 'key-settings') Tw.keySettings(); else if (a === 'help') Dungeon.showHelp(); else if (a === 'guide') Guide.open(b.dataset.arg);
      });
    };
    if (t === 'info' && D && D.dg) {
      const dg = D.dg, w = D.weather;
      const here = `<p><b>${run.rest ? EX.view.floors.label(run) : L(`지금 ${run.floor}층`, `Now floor ${run.floor}`)}</b> / ${dg.endless ? `♾ (${L('최고', 'best')} ${Tw.save.best[dg.id] || 0})${Tw.D2rule(run)}` : dg.floors + L('층', ' floors')} · ${L('날씨', 'Weather')} ${w ? `${WEATHERS[w].icon} ${WEATHERS[w].n}` : L('없음', 'none')}${run.rest ? '' : ` · ${L(`이 층에서 ${run.turnsOnFloor || 0} / ${windOf(dg).limit}턴`, `${run.turnsOnFloor || 0} / ${windOf(dg).limit} turns on this floor`)}`}</p>`;
      UI.open({ title: esc(dg.n), wide: true, html: head + here + Tw.dungeonInfoHtml(dg, run.hard, { floor: run.floor, ids: D.pool || [] }), choices: close, onOpen });
      return;
    }
    if (t === 'set') { Tw.openSettings(null, () => dungeonMenu()); return; }
    if (t === 'help') {
      UI.open({ title: L('조작·가이드', 'Controls & guide'), wide: true, html: head + `<div class="btns"><button class="btn ghost" data-act="key-settings">${L('키 설정', 'Key settings')}</button></div>
        <h3>${L('게임 가이드 · 조작법', 'Game guide · Controls')}</h3><div class="btns">${Guide.buttons()}</div>`, choices: close, onOpen });
      return;
    }
    UI.open({
      title: L('메뉴', 'Menu'), html: head, onOpen,
      choices: [
        { label: L('돌아가기', 'Back'), fn: () => {} },
        { label: L('가방', 'Bag'), fn: () => Dungeon.floor && document.querySelector('#actions [data-k=bag]').click() },
        { label: L('임무 확인 (J)', 'Missions (J)'), fn: () => setTimeout(showMissions, 0) },
        { label: L('메시지 기록 (U)', 'Message log (U)'), fn: () => setTimeout(Dungeon.showLog, 0) },
        { label: L('탐험대 상태 (P)', 'Team status (P)'), fn: () => setTimeout(Dungeon.showStatus, 0) },
        ...((Dungeon.run?.party || []).length ? [{ label: L('동료 (V) — 상태·작전', 'Team (V) — status & tactics'), fn: () => setTimeout(Dungeon.partyMenu, 0) }] : []),
        { label: L('던전 정보', 'Dungeon info'), fn: () => setTimeout(() => dungeonMenu('info'), 0) },
        { label: L('설정 (음량·키 설정 등)', 'Settings (volume, keys…)'), fn: () => setTimeout(() => dungeonMenu('set'), 0) },
        { label: L('조작법·게임 가이드', 'Controls & game guide'), fn: () => setTimeout(() => dungeonMenu('help'), 0) },
        ...(ENV === 'dev' ? [{ label: '최종 보스 층으로 (개발용)', fn: () => setTimeout(() => Dungeon.devJump('boss'), 0) },
          { label: '기믹 게이지 채우기 (개발용)', fn: () => EX.systems.gimmicks.fill(Dungeon.run) },
          { label: '날씨 바꾸기 (개발용)', fn: () => Dungeon.devField('weather') },
          { label: '필드 바꾸기 (개발용)', fn: () => Dungeon.devField('terrain') },
          { label: '중간 보스 층으로 (개발용)', fn: () => setTimeout(() => Dungeon.devJump('mid'), 0) }] : []),
        { label: L('포기하고 돌아간다', 'Give up and return'), fn: async () => {
          const ok = await UI.confirm(L('포기', 'Give up'), L('<p>탐험을 포기합니다. 쓰러진 것과 같이 처리됩니다.</p>', '<p>Give up the exploration. It counts as fainting.</p>'), L('포기한다', 'Give up'), L('계속한다', 'Continue'));
          if (ok) Tw.endRun('quit');
        } },
      ],
    });
  }

  Object.assign(Tw, { showMissions, dungeonMenu });
})(EX.town);
