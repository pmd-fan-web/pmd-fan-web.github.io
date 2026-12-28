// 거점 화면: 이야기를 먼저 보여 주고 결과를 나중에 띄우는 마지막 던전 (장면의 finale). 보상·기록은 finish.js 에서 이미 끝났고, 여기서는 창의 순서만 다룬다
// s.finale = { scene 먼저 볼 장면, result 결과 창에 쓸 것, ending 엔딩 창도 띄울 것인가 }. 창을 다 닫을 때까지 남아 있어서, 새로고침하면 장면부터 다시 나온다
'use strict';

(Tw => {
  let timer = null, closed = [];
  // 결과 창. o: { outcome, dg 던전 id, reached 층, lines, sp, shiny, stats 기록의 html }
  function resultWindow(o) {
    const title = L({ clear: '던전 클리어!', escape: '무사히 돌아왔다', faint: '눈앞이 캄캄해졌다...', wind: '바람에 날려 쫓겨났다...', quit: '탐험을 포기했다' }, { clear: 'Dungeon cleared!', escape: 'Returned safely', faint: 'Everything went dark...', wind: 'Blown out by the wind...', quit: 'Gave up the exploration' })[o.outcome] || L('귀환', 'Returned');
    const face = { clear: 'Joyous', escape: 'Happy', faint: 'Crying', wind: 'Sad' }[o.outcome] || 'Normal';
    return UI.alert(title, `<div class="center">${portraitImg(o.sp, 'portrait big', face, o.shiny)}</div><p>${esc(dungeonById(o.dg).n)} ${o.reached}F${o.outcome === 'clear' ? L(' 완주', ' cleared') : ''}</p><ul>${o.lines.map(l => `<li>${l}</li>`).join('')}</ul>${o.stats}`);
  }
  // 결과 창이 닫힐 때까지 기다린다 (이번에 들어온 동안만)
  const finaleClosed = () => new Promise(ok => closed.push(ok));
  // 이야기가 끝났으면 결과 창, 엔딩 창을 차례로
  function checkFinale() {
    clearTimeout(timer);
    const f = Tw.save && Tw.save.finale;
    if (!f || Dungeon.run) return;
    if (UI.isOpen() || Story.busy() || Story.pending()) { timer = setTimeout(checkFinale, 300); return; }
    const done = () => Tw.endFinale();
    resultWindow(f.result).then(() => {
      closed.splice(0).forEach(ok => ok());
      if (f.ending) setTimeout(() => Tw.showEnding(true, done), 0); else done();
    });
  }

  Object.assign(Tw, { resultWindow, finaleClosed, checkFinale });
})(EX.town);
