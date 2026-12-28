// 거점 화면: 새 게임에서 한 번 띄우는 안내. 줄은 가이드의 '기존 미궁 탐험대와 다른 점'에서 고른 것이다 (view/guide/diff.js 의 oldRows)
// 세이브의 intro: 새 게임에만 붙고(town/save.js 의 newSave), 창을 닫으면 지운다. 닫지 않고 새로고침하면 다시 뜬다
'use strict';

(Tw => {
  function showIntro() {
    const s = Tw.save;
    if (!s || !s.intro) return;
    const G = EX.view.guide, x = G.find('vs-old');
    const done = () => { delete s.intro; Tw.persist(); };
    UI.open({
      title: esc(G.title(x)), wide: true, scroll: true,
      html: `<div class="guide">${G.versus(G.oldName(), G.oldRows().filter(r => r[3]))}<p class="dim">${L('베타 버전입니다. 업데이트로 세이브가 바뀔 수 있습니다.<br>세이브는 이 기기에만 남습니다.<br>이 표는 게임 가이드의 달라진 점에 있습니다.', 'This is a beta. Updates may change saves.<br>Saves stay on this device only.<br>This table is in the game guide under What\'s different.')}</p></div>`,
      choices: [{ label: L('시작한다', 'Start'), fn: done }, { label: L('자세히 보기', 'See all'), fn: () => { done(); Guide.open(x.id); } }],
      cancel: done,
    });
  }

  Object.assign(Tw, { showIntro });
})(EX.town);
