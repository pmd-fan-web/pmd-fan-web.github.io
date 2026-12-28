// 거점 화면: 화면 방향·터치 조작, 설정 바꾸기
'use strict';

(Tw => {
  // 화면 방향 고정 (v0.102 보강): screen.orientation.lock은 설치한 앱이나 전체 화면에서만 된다
  //  v1.11: 홈 화면에 추가했는데도 거절되는 기기·브라우저가 있어서, 거절되면 전체 화면으로 바꿔 다시 고정한다
  //  전체 화면은 누를 때만 바꿀 수 있어서: 설정에서 고를 때는 그 자리에서, 앱을 열거나 돌아왔을 때는 다음 터치 때. tell: 결과를 알려 준다 (설정에서 고를 때)
  let orientRetry = false;
  // 전체 화면에서도 고정이 거절되면 전체 화면을 다시 푼다
  const fullscreenLock = o => document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    .then(() => screen.orientation.lock(o).catch(e => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); throw e; }));
  async function applyOrient(tell) {
    const o = Tw.save?.settings?.orient || 'auto', so = screen.orientation;
    orientRetry = false;
    if (o === 'auto') { try { so && so.unlock && so.unlock(); } catch (e) { /* 무시 */ } return; }
    if (!so || !so.lock) { if (tell) UI.toast(L('이 브라우저는 화면 방향 고정을 지원하지 않아요.', "This browser doesn't support orientation lock.")); return; }
    let err;
    try { await so.lock(o); if (tell) UI.toast(L('화면 방향을 고정했어요.', 'Locked the screen orientation.')); return; } catch (e) { err = e; }
    const canFull = !!document.documentElement.requestFullscreen && !document.fullscreenElement && touchDevice();   // PC에서는 전체 화면으로 바꾸지 않는다
    if (tell && canFull) { try { await fullscreenLock(o); UI.toast(L('전체 화면으로 바꿔 화면 방향을 고정했어요.', 'Switched to full screen and locked the orientation.')); return; } catch (e) { err = e; } }
    orientRetry = canFull;
    if (tell) UI.toast(L(`이 기기·브라우저에서는 화면 방향을 고정하지 못했어요 (${(err && err.name) || '알 수 없음'}).`, `Couldn't lock the orientation on this device/browser (${(err && err.name) || 'unknown'}).`));
  }
  document.addEventListener('pointerdown', () => {
    if (!orientRetry || !Tw.save) return;
    orientRetry = false;
    fullscreenLock(Tw.save.settings.orient).catch(() => {});
  }, { capture: true, passive: true });
  function setSetting(k, v) { Tw.save.settings[k] = v; if (k === 'autoShiny' && v) for (const sp of Tw.Roster.species(Tw.save)) if (Tw.shinyOk(sp)) Tw.autoShiny(sp); Tw.persist(); if (k === 'townBg') Tw.renderTown(); if (k === 'townBgm' && !Dungeon.floor) Sound.town(); if (k === 'orient') applyOrient(true); Sound.refresh(); applyPad(); if (k === 'origTiles' || k === 'useTileset') Dungeon.rebuildMap(); }   // 던전 그림을 바꾸면 지금 층도 바로 다시 그린다
  // 휴대폰 조작: 터치가 되는 기기면 방향 버튼을 보인다. 펜·마우스가 함께 있는 기기는 브라우저가 터치 기기로 알려주지 않기도 해서 넓게 본다
  // (설정에서 '방향 버튼 항상 표시'를 켜면 어떤 기기에서든 보인다)
  const touchDevice = () => (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window || matchMedia('(any-pointer: coarse)').matches;
  // 터치 조작 켜기: auto(터치 기기면) / on(항상) / off(끄기). v0.83 전의 '항상 표시'(dpad) 설정은 on으로 본다
  const touchCtl = () => Tw.save?.settings?.touchCtl || (Tw.save?.settings?.dpad ? 'on' : 'auto');
  // 화면을 돌리거나 크기가 바뀌면 다시 (휴대폰 가로 화면 배치)
  for (const ev of ['resize', 'orientationchange']) window.addEventListener(ev, () => { if (Tw.save) applyPad(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Tw.save) applyOrient(); });   // 앱으로 돌아오면 다시 고정
  function applyPad() {
    const tc = touchCtl();
    document.body.classList.toggle('touch', tc === 'on' || (tc === 'auto' && touchDevice()));
    document.body.classList.toggle('notouch', tc === 'off');
    document.body.classList.toggle('vpad', (Tw.save?.settings?.padMode || 'stick') === 'stick');   // 터치 조작: 조이스틱·ABXY (기본) / 방향 버튼
    // 휴대폰 가로 화면 (v0.92): 터치 조작이 켜져 있고 가로가 더 길며 높이가 낮으면, 게임 화면을 꽉 채우고 조작 버튼을 그 위에 겹친다
    const touchOn = document.body.classList.contains('touch');
    document.body.classList.toggle('phone-land', touchOn && innerWidth > innerHeight && innerHeight <= 520);
    if (typeof Dungeon !== 'undefined' && Dungeon.layoutVpad) Dungeon.layoutVpad();
  }

  // 도감용: 클리어 기록이 있는 포켓몬의 메달 (기록이 없으면 빈 값)
  const hasClears = sp => Object.keys(Tw.clearsOf(sp)).length > 0;
  const dexMedals = () => { const out = {}; for (const k of new Set([...Object.keys(Tw.save?.clears || {}), ...Tw.Roster.species(Tw.save)])) { const ic = Tw.medalIcons(+k); if (ic) out[k] = ic; } return out; };
  // 상점 기술머신 분류 (다음 진열부터)
  function setTmFocus(v) { Tw.save.tmFocus = v || null; Tw.persist(); UI.toast(v ? L('다음 진열부터 그 분류의 기술머신만 나와요. (🔄 새로고침하거나 다음 날)', 'From the next restock, only TMs of that category appear. (🔄 reroll or the next day)') : L('기술머신 분류를 고르지 않았어요.', 'No TM category chosen.')); }
  function setMissionFocus(id) { Tw.save.missionFocus = id || null; Tw.persist(); UI.toast(id ? L(`${dungeonById(id).n}의 의뢰가 더 자주 붙어요. (다음 새 의뢰부터)`, `Requests for ${dungeonById(id).n} appear more often. (from the next new requests)`) : L('자주 뜨는 지역을 해제했어요.', 'Cleared the preferred area.')); }

  Object.assign(Tw, { applyOrient, setSetting, touchDevice, touchCtl, applyPad, hasClears, dexMedals, setTmFocus, setMissionFocus });
})(EX.town);
