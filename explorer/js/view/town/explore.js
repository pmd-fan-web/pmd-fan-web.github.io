// 거점 화면: 탐험의 처음 화면. 지금 목표와 갈 곳, 팀, 가방
'use strict';

(Tw => {
  function goalScreen() {
    return `<div class="home"><section class="town-scroll">${Tw.goalCard()}${Tw.placeRows()}</section><section class="town-scroll">${teamBox()}${bagBox()}</section></div>`;
  }
  // 팀: 이름과 레벨, 지닌 물건, 기술. 누르면 그 포켓몬의 상태
  function teamBox() {
    const mates = Tw.partyList(), list = [Tw.save.current, ...mates];
    const move = m => { const d = DATA.moves[m]; return `<span><i style="background:${TYPE_COLORS[d.t - 1]}"></i>${esc(d.n)}</span>`; };
    const face = id => { const c = Tw.mon(id); return Tw.faceBtn(id, { more: `<span class="lv">Lv${c.lv}</span><span class="held">${c.held && ITEMS[c.held] ? Tw.itemLabel(c.held) : `<span class="dim">${L('지닌 물건 없음', 'No held item')}</span>`}</span><span class="mvs">${c.moves.map(move).join('')}</span>` }); };
    return `<div class="home-head"><h3>${L('팀', 'Team')} <span class="dim">${list.length}/${Tw.PARTY_MAX + 1}</span></h3><button class="btn sm" data-act="party-add">${L('편집', 'Edit')}</button><button class="btn sm ghost" data-act="teams">${L('프리셋', 'Presets')}</button></div>
      <div class="faces">${list.map(face).join('')}</div>
      ${mates.length ? '' : `<p class="dim tiny">${L(`혼자 탐험 보정: 받는 데미지 ${SOLO_DMG_MUL}배, 능력치 ${SOLO_STAT_MUL}배`, `Solo bonus: damage taken ×${SOLO_DMG_MUL}, stats ×${SOLO_STAT_MUL}`)}</p>`}`;
  }
  // 가방: 같은 물건은 한 줄. 누르면 할 수 있는 일
  function bagBox() {
    const rows = Tw.bagRows();
    return `<div class="home-head"><h3>${L('가방', 'Bag')} <span class="dim">${Tw.bagSlots()}/${bagMax()}</span></h3>${rows.length > 1 ? `<button class="btn sm ghost" data-act="sort-bag">${L('정리', 'Sort')}</button>` : ''}</div>
      <div class="bag-list">${rows.map(({ i, id, n }) => `<button class="row" data-act="bag-item" data-arg="${i}"><span class="grow">${Tw.itemLabel(id)}</span><span class="dim">${n}</span></button>`).join('') || `<p class="dim">${L('가방이 비어 있습니다.', 'The bag is empty.')}</p>`}</div>`;
  }
  function bagItemWindow(i) {
    const b = Tw.save.bag[i]; if (!b) return;
    const go = (act, arg) => () => setTimeout(() => Tw.onAction(act, arg), 0);
    UI.open({
      title: `${Tw.itemLabel(b.id)}${b.n > 1 ? ` ×${b.n}` : ''}`, html: `<p>${esc(ITEMS[b.id].d)}</p>`, cancel: () => {},
      choices: [
        ...(b.id === 'candy' ? [{ label: L('사용', 'Use'), fn: go('use-candy') }] : []),
        ...(GUMMIES[b.id] ? [{ label: L('먹이기', 'Feed'), fn: go('gummy-pick', b.id) }] : []),
        { label: L('창고로', 'To storage'), fn: go('deposit', i) }, { label: L('버리기', 'Discard'), fn: go('discard', i) },
        { label: L('닫기', 'Close'), fn: () => {}, def: true },
      ],
    });
  }

  Object.assign(Tw, { goalScreen, bagItemWindow });
})(EX.town);
