// 거점 화면: 게시판. 붙어 있는 의뢰와 진행 중인 임무, 친구 구조
'use strict';

(Tw => {
  const row = (m, btn, img) => `<div class="row">${img}<div class="grow">${missionText(m)}<div class="dim">${L('보상', 'Reward')} ${Tw.rewardText(m)}</div></div>${btn}</div>`;
  function boardOpen() {
    const s = Tw.save, full = s.missions.accepted.length >= Tw.missionMax(), order = EX.systems.quests.order.bind(EX.systems.quests);
    const list = s.missions.board.slice().sort((a, b) => Tw.dgOrder(a.dungeon) - Tw.dgOrder(b.dungeon) || a.floor - b.floor);
    return `${s.sos ? Tw.sosSection() : ''}
      <h3>${L('게시판', 'Bulletin board')} <span class="dim">${list.length}</span></h3>
      <div class="row"><span class="grow" title="${L('고른 던전의 의뢰가 새 의뢰의 30~50%', '30–50% of new requests are for the chosen dungeon')}">${L('자주 뜨는 지역', 'Preferred area')}</span>
        <select data-mfocus="1"><option value="">${L('고르지 않음', 'None')}</option>${DUNGEONS.filter(d => d.mode === 'normal' && !d.endless && Tw.unlocked(d)).sort((a, b) => order(a.id) - order(b.id)).map(d => `<option value="${d.id}" ${s.missionFocus === d.id ? 'selected' : ''}>${esc(d.n)}</option>`).join('')}</select></div>
      ${list.map(m => row(m, `<button class="btn sm go" data-act="take-mission" data-arg="${m.id}" ${full ? 'disabled' : ''}>${L('수락', 'Accept')}</button>`, portraitImg(m[missionKind(m).who], 'portrait sm'))).join('') || `<p class="dim">${L('의뢰가 없습니다.', 'No requests.')}</p>`}`;
  }
  function boardMine() {
    const s = Tw.save, acc = s.missions.accepted;
    return `<div class="home-head"><h3>${L('진행 중인 임무', 'Active missions')} <span class="dim">${acc.length}/${Tw.missionMax()}</span></h3>${acc.length > 1 ? `<select class="mission-sort" title="${L('임무 정렬', 'Sort missions')}"><option value="">${L('받은 순서', 'Accepted order')}</option><option value="floor" ${s.missionSort === 'floor' ? 'selected' : ''}>${L('던전·층수 순서', 'By dungeon and floor')}</option></select>` : ''}</div>
      ${acc.length ? Tw.sortMissions(acc).map(m => row(m, `<button class="btn sm ghost" data-act="drop-mission" data-arg="${m.id}">${L('취소', 'Cancel')}</button>`, missionPortrait(m))).join('') : `<p class="dim">${L('받은 임무가 없습니다.', 'No accepted missions.')}</p>`}
      ${s.sos ? '' : Tw.fold('sos', L('🆘 친구 구조', '🆘 Friend rescues'), Tw.sosSection())}`;
  }

  // 임무가 있는 층에 들어왔을 때 알림 창
  function missionAlert(list) {
    UI.open({
      title: L('📜 이 층에 임무가 있어요!', '📜 There are missions on this floor!'),
      html: list.map(m => `<div class="row">${missionPortrait(m)}
        <div class="grow">${missionText(m)}<div class="dim">${L('보상', 'Reward')} ${Tw.rewardText(m)}</div></div></div>`).join('')
        + `<p class="dim">${L('임무 확인(J)으로 언제든 다시 볼 수 있어요.', 'See them again any time with Missions (J).')}</p>`,
      choices: [{ label: L('알겠다', 'Got it'), fn: () => {} }],
    });
  }
  const missionText = m => (m.star ? L('<b class="star-mission" title="탐험대 등급 혜택: 보상 2배 + 좋은 물건, 탐험대 포인트 2배">★우대</b> ', '<b class="star-mission" title="Team rank perk: double reward + a good item, double team points">★Special</b> ') : '') + missionBody(m);
  function missionBody(m) {
    const dg = dungeonById(m.dungeon);
    if (m.kind === 'sos') return L(`<b>🆘 ${m.online ? '탐험대 구조' : '친구 구조'}</b> ${esc(dg.n)} ${m.floor}F에서 쓰러진 ${m.from ? esc(m.from) + ' 님' : '친구'}의 Lv${m.lv} ${esc(jo(spName(m.client), '을'))} 구해 주세요.`, `<b>🆘 ${m.online ? 'Team rescue' : 'Friend rescue'}</b> Rescue ${m.from ? esc(m.from) + "'s" : "your friend's"} Lv${m.lv} ${esc(spName(m.client))}, fainted on ${esc(dg.n)} ${m.floor}F.`);
    // 앞부분에 늘 '던전 층'이 오게 (한눈에 지역이 보이게)
    if (m.kind === 'rescue') return L(`<b>구조</b> ${esc(dg.n)} ${m.floor}F에서 길을 잃은 ${esc(jo(spName(m.client), '을'))} 구해 주세요.`, `<b>Rescue</b> Save ${esc(spName(m.client))}, lost on ${esc(dg.n)} ${m.floor}F.`);
    if (m.kind === 'outlaw') return L(`<b>수배</b> ${esc(dg.n)} ${m.floor}F에 숨은 Lv${m.lv} ${esc(jo(spName(m.target), '을'))} 쓰러뜨려 주세요.`, `<b>Outlaw</b> Defeat Lv${m.lv} ${esc(spName(m.target))}, hiding on ${esc(dg.n)} ${m.floor}F.`);
    return L(`<b>탐색</b> ${esc(dg.n)} ${m.floor}F에서 떨어뜨린 물건을 ${esc(jo(spName(m.client), '이'))} 찾고 있어요.`, `<b>Search</b> ${esc(spName(m.client))} is looking for an item dropped on ${esc(dg.n)} ${m.floor}F.`);
  }

  Object.assign(Tw, { boardOpen, boardMine, missionAlert, missionText });
})(EX.town);
