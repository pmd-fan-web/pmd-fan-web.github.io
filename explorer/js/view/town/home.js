// 거점 화면: 마을의 틀. 위 한 줄(돈·등급·지금 목표·설정), 목록, 가운데 화면. 목록의 표는 places.js
'use strict';

(Tw => {
  const at = id => document.getElementById(id);
  // 이야기에서 주인공이 자리를 비운 동안: 파트너만 보인다. 목록과 위 한 줄은 css 가 감춘다
  function awayHtml() {
    const c = Tw.Partner.mon(Tw.save);
    return c ? `<div class="away">${portraitImg(townLook(c), 'portrait big', 'Sad', c.shiny)}<div class="cc-name">${esc(Tw.Partner.nameOf(c))}</div><div class="cc-lv">Lv <b>${c.lv}</b></div></div>` : '';
  }
  function renderTop(away) {
    at('town-money').textContent = `₽ ${Tw.save.money.toLocaleString()}`;
    at('town-rank').innerHTML = Tw.rankBadge();
    at('town-goal').innerHTML = Tw.goalLine();
    at('town-screen').classList.toggle('hero-away', away);
    const un = at('update-note');
    un.hidden = !Tw.updateVer; un.textContent = Tw.updateVer ? L(`새 버전 v${Tw.updateVer} — 눌러서 새로고침`, `v${Tw.updateVer} is out — tap to reload`) : '';
  }
  let rendered = null;   // 지금 그려져 있는 화면
  function renderTown() {
    if (Tw.onlineBoot) Tw.presenceTick();   // 마을에 오면 접속자 수가 오래됐을 때만 다시 센다
    if (Tw.bound) Tw.watchMySOS();
    if (Tw.sosPending) { Tw.sosPending = false; Tw.checkOnline(true); }
    setTimeout(Tw.checkSOSExpiry, 0);
    const away = Story.heroAway(), el = at('tab-content');
    renderTop(away);
    if (away) { el.innerHTML = awayHtml(); rendered = null; return; }
    // 같은 화면을 다시 그릴 때(팔기·꺼내기 등)는 스크롤 위치를 지킨다
    const same = rendered === Tw.placeKey(), keep = same ? [...el.querySelectorAll('.town-scroll')].map(e => e.scrollTop) : [];
    el.innerHTML = Tw.placeHtml();
    at('town-tabs').innerHTML = Tw.navHtml();   // 가운데를 그린 뒤에: 본 할 일의 점이 지워진다
    Tw.wirePlace(el); Tw.showScene(el);
    el.querySelectorAll('.town-scroll').forEach((e, i) => { if (keep[i]) e.scrollTop = keep[i]; });
    rendered = Tw.placeKey();
    el.onclick = e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) Tw.onAction(b.dataset.act, b.dataset.arg); };
  }
  const rankWindow = () => UI.alert(L(`탐험대 등급 · ${Tw.save.day}일째`, `Team rank · Day ${Tw.save.day}`), Tw.rankSection(), L('닫기', 'Close'));
  // 마을 화면이 뜬 뒤 한 번 (main.js)
  function wireTown() {
    at('town-tabs').onclick = e => { const b = e.target.closest('button'); if (b) { Tw.goTo(b.dataset.tab); renderTown(); } };
    for (const [id, t] of [['town-rank', L('탐험대 등급', 'Team rank')], ['town-goal', L('퀘스트', 'Quests')], ['town-set', L('설정', 'Settings')]]) at(id).title = t;
    at('town-set').innerHTML = EX.view.pixIcon('settings');
    at('town-rank').onclick = rankWindow;
    at('town-goal').onclick = () => Tw.questWindow();
    at('town-set').onclick = () => Tw.openSettings();
  }
  // 구조를 기다리는 포켓몬의 지닌 물건은 쓰러진 곳에 남아 있다 (구조받으면 돌려받는다)
  const sosHeldNote = id => Tw.save.sos && Tw.save.sos.mon === id && Tw.save.sos.snap && Tw.save.sos.snap.held && ITEMS[Tw.save.sos.snap.held] ? ` <span class="dim tiny">🆘 ${ITEMS[Tw.save.sos.snap.held].icon}${esc(ITEMS[Tw.save.sos.snap.held].n)}${L('은(는) 쓰러진 곳에서 구조를 기다리는 중', ' is waiting for rescue where you fainted')}</span>` : '';
  // 동료 목록과 도장의 화면(js/view/)에 넘기는 것
  const monCtx = () => ({ save: Tw.save, max: Tw.PARTY_MAX, act: Tw.onAction, medals: Tw.medalIcons, note: sosHeldNote, stat: Tw.heldStat, own: Tw.ownedCount, raise: Tw.raiseLevel, keep: Tw.storeKeep, sigWords: Tw.sigSearch, save_: Tw.persist, refresh: () => { Tw.persist(); renderTown(); } });

  Object.assign(Tw, { renderTown, wireTown, monCtx, sosHeldNote });
})(EX.town);
