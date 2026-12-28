// 거점: 새 버전 확인, 클라우드 세이브 올리기와 맞추기 (새 게임에서는 꺼져 있다)
'use strict';

(Tw => {
  // ── 새 버전 알림: 사이트에 새 버전이 올라오면 마을에서 새로고침을 안내한다 (던전 중에는 방해하지 않음) ──
  Tw.updateVer = null;
  async function checkUpdate() {
    if (!/^https?:/.test(location.protocol)) return;
    try {
      const t = await (await fetch('explorer/js/defs.js?check=' + Date.now(), { cache: 'no-store' })).text();
      const v = (t.match(/GAME_VERSION = '([^']+)'/) || [])[1];
      if (v && cmpVer(v, GAME_VERSION) > 0 && v !== Tw.updateVer) { Tw.updateVer = v; if (!Dungeon.floor && Tw.save) { Tw.renderTown(); UI.toast(L(`새 버전 v${v}이 나왔어요. 마을 위쪽의 알림을 눌러 새로고침하세요.`, `Version v${v} is out. Tap the notice at the top of town to reload.`)); } }
    } catch (e) { /* 오프라인 등 */ }
  }
  // 캐시를 피해서 새로 불러온다 (진행 상황은 이미 저장되어 있다)
  const reloadFresh = () => { location.href = location.pathname + '?r=' + Date.now(); };
  async function askUpdate() {
    if (!Tw.updateVer) return;
    if (Dungeon.floor) { UI.toast(L('던전에서 나온 뒤에 새로고침하세요.', 'Reload after leaving the dungeon.')); return; }
    const ok = await UI.confirm(L('새 버전', 'New version'), L(`<p>새 버전 <b>v${esc(Tw.updateVer)}</b>이 나왔어요. (지금 v${GAME_VERSION})</p><p>새로고침하면 적용됩니다. 진행 상황은 저장되어 있고, 업데이트 전 세이브는 자동으로 백업돼요.</p>`, `<p>Version <b>v${esc(Tw.updateVer)}</b> is out. (You have v${GAME_VERSION})</p><p>Reload to apply it. Your progress is saved, and the pre-update save is backed up automatically.</p>`), L('새로고침', 'Reload'), L('나중에', 'Later'));
    if (ok) { Tw.persist(); reloadFresh(); }
  }

  // ── 클라우드 세이브: 로그인하면 세이브를 서버에도 올려서 다른 기기에서 이어한다 ──
  // 서버가 막혀도 이 브라우저의 세이브로 계속 플레이할 수 있다. 덮어쓰기 전에는 항상 백업을 남긴다.
  const SYNC_KEY = 'pmdex_sync';   // 마지막으로 맞춘 클라우드 세이브 { uid, at }
  const syncMeta = () => { try { return JSON.parse(localStorage.getItem(SYNC_KEY) || 'null'); } catch (e) { return null; } };
  const setSyncMeta = m => { try { if (m) localStorage.setItem(SYNC_KEY, JSON.stringify(m)); else localStorage.removeItem(SYNC_KEY); } catch (e) { /* 무시 */ } };
  // 클라우드 저장 (다른 기기에서 이어하기용. 브라우저 세이브는 매번 바로 저장된다)
  //  마을: 바뀐 게 있으면 30분에 한 번까지 / 던전 안: 올리지 않는다 (층마다 바뀌어서)
  //  던전을 마치고 마을에 돌아올 때, 창을 닫거나 다른 탭으로 갈 때는 바로 올린다 (던전 도중이어도)
  //  서버 규칙은 20초에 한 번까지만 받아 준다. 탭을 자주 오가도 FLUSH_GAP 안에는 다시 올리지 않는다
  // 클라우드 세이브 최대 크기 (보안 규칙과 같게. 문서 한도 1MB 안, v0.64에 40만 → 90만 자)
  const CLOUD_SAVE_MAX = 900000;
  const UPLOAD_GAP = 30 * 60 * 1000, FLUSH_GAP = 10 * 60 * 1000;   // 창을 숨길 때: 2분 → 10분 (v0.96, 쓰기 한도 아끼기. 휴대폰은 앱을 자주 오간다)
  const RETURN_GAP = 10 * 60 * 1000;   // 던전에서 돌아올 때 (v0.76: 2분 → 10분. 짧은 탐험을 자주 돌면 돌아올 때마다 쓰기가 나갔다)   // 무료 한도(쓰기)를 아끼려고 10분 → 20분(v0.47) → 30분(v0.51), 창을 숨길 때 30초 → 2분
  // 마지막 클라우드 저장 시각도 브라우저에 남긴다 (새로고침 직후 다시 올리다 20초 제한에 걸리지 않게)
  const UP_KEY = 'pmdex_lastup';
  Tw.bound = false; Tw.upTimer = null; Tw.lastUp = (() => { try { return +localStorage.getItem(UP_KEY) || 0; } catch (e) { return 0; } })(); Tw.syncing = null; Tw.cloudErr = null; Tw.onlineBoot = null; let upPending = false;
  const inDungeon = () => typeof Dungeon !== 'undefined' && !!Dungeon.run;
  function scheduleUpload() {
    if (!Tw.bound || !Online.loggedIn()) return;
    upPending = true;
    if (Tw.upTimer || inDungeon()) return;
    Tw.upTimer = setTimeout(() => { Tw.upTimer = null; if (!inDungeon()) uploadNow(); }, Math.max(0, Tw.lastUp + UPLOAD_GAP - Date.now()));
  }
  // 서버가 한도를 넘으면 쓰기는 실패로 끝나지 않고 계속 다시 시도한다 (Firestore가 resource-exhausted를 재시도함).
  //  기다리는 쪽이 멈추지 않게 CLOUD_WAIT 뒤에는 실패로 보고, 하나가 끝나기 전에는 새로 올리지 않는다 (v0.96)
  const CLOUD_WAIT = 10 * 1000;
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: 'deadline-exceeded', message: 'timeout' }), ms))]);
  let upFlight = null;
  async function uploadNow() {
    if (!Tw.bound || !Online.loggedIn() || !Tw.save || Tw.newerSave || Tw.leaving || Tw.isStale()) return false;
    if (upFlight) { scheduleUpload(); return false; }
    const m = syncMeta();
    if (m && m.uid === Online.uid() && m.at === Tw.save.savedAt) { upPending = false; return true; }   // 바뀐 것 없음
    Tw.lastUp = Date.now(); try { localStorage.setItem(UP_KEY, String(Tw.lastUp)); } catch (e) { /* 무시 */ }
    const raw = JSON.stringify(Tw.save);
    if (raw.length > CLOUD_SAVE_MAX) { Tw.cloudErr = L('세이브가 너무 커서 클라우드에 올릴 수 없어요. 이 브라우저에는 그대로 저장됩니다.', 'The save is too large to upload to the cloud. It is still saved in this browser.'); upPending = false; return false; }
    // 올리는 동안 세이브가 또 바뀔 수 있다: 올린 그 시점의 값으로 기록해야 바뀐 부분이 다음에 다시 올라간다
    // (예전에는 올린 뒤의 savedAt을 적어서, 그 사이 바뀐 내용이 클라우드에 안 올라가고 다음 접속 때 옛 클라우드 세이브로 덮였다)
    const at = Tw.save.savedAt || 0, base = m && m.uid === Online.uid() ? m.at : null;
    try {
      const push = Online.pushCloud(raw, at, base);
      upFlight = push; push.then(() => {}, () => {}).finally(() => { if (upFlight === push) upFlight = null; });
      await withTimeout(push, CLOUD_WAIT); setSyncMeta({ uid: Online.uid(), at }); Tw.cloudErr = null;
      upPending = (Tw.save.savedAt || 0) !== at; if (upPending) scheduleUpload();
      return true;
    }
    catch (e) {
      Tw.cloudErr = Online.why(e); console.warn(e);
      // 거절 (v1.11): 다른 기기가 그 사이 더 새 세이브를 올렸다 (아니면 20초 제한). 덮어쓰지 않고 다시 맞춘다: 고르는 창 또는 클라우드 불러오기
      if (base != null && /permission/.test(String((e && e.code) || '')) && Date.now() - cloudClashAt > 5 * 60 * 1000) { cloudClashAt = Date.now(); syncSave(true); return false; }
      scheduleUpload(); return false;   // 실패하면 다음 주기에 다시
    }
  }
  let cloudClashAt = 0;
  // 올릴 게 남아 있으면 바로 올린다 (창을 닫거나 숨길 때, 던전에서 돌아왔을 때)
  // gap: 지난 저장 뒤 이만큼 지났으면 바로 올린다. 안 지났으면 (던전에서 돌아왔을 때) 그 시각에 올리도록 예약
  function flushUpload(gap = FLUSH_GAP) {
    if (!upPending) return;
    const wait = Tw.lastUp + gap - Date.now();
    if (wait > 0) {
      if (gap !== FLUSH_GAP && Tw.bound && Online.loggedIn()) { clearTimeout(Tw.upTimer); Tw.upTimer = setTimeout(() => { Tw.upTimer = null; if (!inDungeon()) uploadNow(); }, wait); }
      return;
    }
    clearTimeout(Tw.upTimer); Tw.upTimer = null; uploadNow();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushUpload(); });
  window.addEventListener('pagehide', flushUpload);

  function saveSummary(raw, at) {
    let s; try { s = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return `<p class="warn">${L('읽을 수 없는 세이브', 'Unreadable save')}</p>`; }
    const ch = EX.systems.savemigrate.leader(s), ok = ch && DATA.species[ch.sp];
    return `<div class="row">${ok ? portraitImg(townLook(ch), 'portrait sm', 'Normal', ch.shiny) : ''}<div class="grow">
      <b>${ok ? esc(spName(ch.sp)) : '?'}</b> Lv${ch ? ch.lv : '?'} · ${L(`${s.day || 1}일째`, `Day ${s.day || 1}`)} · ₽${s.money || 0} · ${L('동료', 'Team')} ${Object.keys(s.roster || {}).length} · ${L('도감', 'Dex')} ${Object.keys((s.dex || {}).seen || {}).length}
      <div class="dim">${L('마지막 저장', 'Last saved')} ${at ? esc(new Date(at).toLocaleString(L(undefined, 'en-US'))) : L('알 수 없음', 'unknown')}${s.gameVersion ? ` · v${esc(s.gameVersion)}` : ''}</div></div></div>`;
  }
  function chooseSave(c) {
    return new Promise(res => UI.open({
              title: L('☁ 어느 세이브로 할까요?', '☁ Which save?'), wide: true, cancel: false,
        html: `<p>${L('이 브라우저의 세이브와 계정의 클라우드 세이브가 다릅니다.', "This browser's save and your account's cloud save differ.")}</p>
          <h3>☁ ${L('클라우드 세이브', 'Cloud save')}</h3>${saveSummary(c.raw, c.savedAt)}
          <h3>💻 ${L('이 브라우저의 세이브', "This browser's save")}</h3>${saveSummary(Tw.save, Tw.save.savedAt)}
          <p class="dim">${L('고르지 않은 쪽은 설정의 정보의 백업 목록에 남겨 둡니다.', "The one you don't pick is kept in the backup list on Settings > Info.")}</p>`,
        choices: [{ label: L('☁ 클라우드 세이브로 이어한다', '☁ Continue with the cloud save'), fn: () => res('cloud') }, { label: L('💻 이 브라우저의 세이브를 클라우드에 올린다', "💻 Upload this browser's save to the cloud"), fn: () => res('local') }],
    }));
  }
  function useCloud(c) {
    let s; try { s = JSON.parse(c.raw); } catch (e) { UI.alert(L('클라우드 세이브', 'Cloud save'), L('<p>클라우드 세이브를 읽을 수 없어서 이 브라우저의 세이브를 씁니다.</p>', "<p>Couldn't read the cloud save, so this browser's save is used.</p>")); return false; }
    if (Tw.save) Tw.backupSave(JSON.stringify(Tw.save), (Tw.save.gameVersion || GAME_VERSION) + L(' 이 브라우저', ' this browser'));
    Tw.newerSave = null;
    Tw.save = Tw.migrateSave(s, c.raw);
    if (Tw.newerSave) return false;
    Tw.lastBody = Tw.bodyOf(Tw.save);
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(Tw.save)); } catch (e) { /* 무시 */ }
    Tw.writeStamp();
    setSyncMeta({ uid: Online.uid(), at: c.savedAt });
    return true;
  }
  // 로그인 직후 / 게임을 열 때: 클라우드와 이 브라우저의 세이브를 맞춘다
  function syncSave(fresh) {
    if (Tw.syncing) return Tw.syncing;
    Tw.syncing = (async () => {
      Tw.bound = false;
      if (!Online.loggedIn() || Tw.newerSave) return;   // 옛 화면에서는 세이브를 건드리지 않는다
      let c;
      try { c = await withTimeout(Online.fetchCloud(fresh), CLOUD_WAIT); } catch (e) { Tw.cloudErr = Online.why(e); UI.toast(L('클라우드 세이브를 확인하지 못했어요. 이 브라우저의 세이브로 계속합니다.', "Couldn't check the cloud save. Continuing with this browser's save.")); return; }
      const uid = Online.uid(), m = syncMeta();
      if (c && cmpVer(c.ver, GAME_VERSION) > 0) {
        await new Promise(res => UI.open({ title: L('새 버전이 필요해요', 'A newer version is needed'), cancel: false,
          html: L(`<p>클라우드 세이브는 <b>v${esc(c.ver)}</b>에서 저장됐는데, 지금 열린 게임은 옛 버전 <b>v${GAME_VERSION}</b>이에요. 새로고침해서 최신 버전으로 열어 주세요.</p>`, `<p>The cloud save was made in <b>v${esc(c.ver)}</b>, but this game is the older <b>v${GAME_VERSION}</b>. Reload to open the latest version.</p>`),
          choices: [{ label: L('새로고침', 'Reload'), fn: reloadFresh }, { label: L('이번에는 클라우드 없이 한다', 'Play without the cloud this time'), fn: res }] }));
        return;
      }
      let changed = false;
      if (!c) { Tw.bound = true; setSyncMeta(null); if (Tw.save && !Tw.newerSave) await uploadNow(); return; }   // 클라우드에 세이브 없음: 맞출 base 없이 올린다
      if (!Tw.save) changed = useCloud(c);
      else if ((Tw.save.savedAt || 0) === c.savedAt) setSyncMeta({ uid, at: c.savedAt });
      else if (m && m.uid === uid && m.at === c.savedAt) { Tw.bound = true; await uploadNow(); }   // 클라우드는 그대로이고 여기서만 진행
      else if (m && m.uid === uid && m.at === Tw.save.savedAt) { changed = useCloud(c); if (changed) UI.toast(L('다른 기기에서 진행한 세이브를 불러왔어요.', 'Loaded the save from another device.')); }
      else if ((await chooseSave(c)) === 'cloud') changed = useCloud(c);
      else { Tw.backupSave(c.raw, c.ver + L(' 클라우드', ' cloud')); Tw.bound = true; setSyncMeta(null); await uploadNow(); }
      Tw.bound = true;
      if (changed) afterSaveReplaced();
    })().finally(() => { Tw.syncing = null; });
    return Tw.syncing;
  }
  function afterSaveReplaced() {
    refreshTitle();
    if (document.getElementById('town-screen').classList.contains('active')) { UI.closeAll(); Tw.enterTown(); }
  }
  function refreshTitle() {
    document.getElementById('btn-start').textContent = Tw.save ? L('이어하기', 'Continue') : L('새로 시작', 'New game');
    Tw.renderAcct();
  }

  // 엔딩 통계에 보내기 (로그인했을 때 한 번. 안 했으면 다음에 로그인할 때)
  async function voteEnding() {
    if (!Tw.save || !Tw.save.endingRec || Tw.save.endingVoted || !Online.loggedIn()) return;
    try { await Online.voteEnding(Tw.save.endingRec); }
    catch (e) { if (!/permission/.test(e.code || '')) { console.warn(e); return; } }   // 거절 = 이미 냈음
    Tw.save.endingVoted = true; Tw.persist();
  }

  Object.assign(Tw, {
    checkUpdate, reloadFresh, askUpdate, syncMeta, setSyncMeta, FLUSH_GAP, RETURN_GAP, scheduleUpload, CLOUD_WAIT, uploadNow, flushUpload, syncSave,
    refreshTitle, voteEnding,
  });
})(EX.town);
