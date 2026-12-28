// 거점: 접속 표시와 자리 비움 (새 게임에서는 꺼져 있다)
'use strict';

(Tw => {
  // ── 접속자 수 (로그인한 탐험대 기준) ──
  //  "접속 중" 표시는 30분마다 남기고 (던전 안에서도), 수는 마을 화면을 보고 있을 때만 30분마다 센다. 창을 숨기면 쉰다
  // 마지막 접속 표시·접속자 수 확인 시각은 브라우저에 남겨서 새로고침해도 이어서 센다 (v0.70: 새로고침마다 쓰기·읽기가 나가고, 1분 안이면 서버가 거절하던 문제)
  const PRES_KEY = 'pmdex_presence';
  const presLoad = () => { try { const o = JSON.parse(localStorage.getItem(PRES_KEY)); return o && o.uid === Online.uid() ? o : null; } catch (e) { return null; } };
  const presSave = () => { try { localStorage.setItem(PRES_KEY, JSON.stringify({ uid: Online.uid(), at: Tw.presenceAt, countAt, n: onlineN })); } catch (e) { /* 무시 */ } };
  Tw.presenceAt = 0; let onlineN = null, countAt = 0, presenceTimer = null, presUid = null;
  const PRESENCE_MS = () => Online.PRESENCE_MIN * 60 * 1000 - 5000;
  const inTown = () => document.getElementById('town-screen')?.classList.contains('active');
  async function presenceTick() {
    if (!Online.loggedIn() || document.hidden || Tw.idle) return;
    if (presUid !== Online.uid()) { presUid = Online.uid(); const o = presLoad(); Tw.presenceAt = o ? o.at || 0 : 0; countAt = o ? o.countAt || 0 : 0; if (o && o.n != null) onlineN = o.n; }
    if (Date.now() - Tw.presenceAt >= PRESENCE_MS()) {
      Tw.presenceAt = Date.now(); presSave();
      try { await Online.touchPresence(); } catch (e) { console.warn(e); }   // 방금 남겼으면 서버가 거절한다 (괜찮음)
    }
    renewSOSHolds();
    Online.noteMinute(); Online.flushDiag().catch(() => {});
    if (inTown() && Date.now() - countAt >= PRESENCE_MS()) {
      countAt = Date.now(); presSave();
      try { onlineN = await Online.onlineCount(); presSave(); } catch (e) { console.warn(e); }
    }
    showOnline();
  }
  function showOnline() {
    const el = document.getElementById('town-online'); if (!el) return;
    el.hidden = onlineN == null || !Online.loggedIn();
    el.textContent = L(`🟢 접속 ${onlineN}명`, `🟢 ${onlineN} online`);
    el.title = L(`최근 약 ${Online.ONLINE_WINDOW - 1}분 안에 접속한 탐험대 (로그인한 사람 기준, ${Online.PRESENCE_MIN}분마다 갱신)`, `Teams online in about the last ${Online.ONLINE_WINDOW - 1} minutes (signed-in players, updated every ${Online.PRESENCE_MIN} minutes)`);
  }
  // 게시판 구조: 그 던전에 들어가 있는 동안 SOS_RENEW_MS마다 다시 맡는다 (맡은 시간 연장)
  async function renewSOSHolds() {
    const run = Dungeon.run; if (!run || !Dungeon.floor) return;
    for (const m of Tw.save.missions.accepted) {
      if (m.kind !== 'sos' || !m.online || !m.docId || m.dungeon !== run.dungeon || run.done.includes(m.id)) continue;
      if (Date.now() - (m.heldAt || 0) < SOS_RENEW_MS) continue;
      m.heldAt = Date.now();
      try { await Online.takeSOS(m.docId); } catch (e) { console.warn(e); }   // 이미 구조됐거나 다른 사람이 맡았으면 그냥 둔다
    }
  }
  // ── 마을 자리 비움 (v0.83): 마을에서 10분 동안 아무 조작이 없으면 서버 연결(접속 표시·구조 게시판 지켜보기)을 쉰다 ──
  //  들어갈 때 남은 클라우드 저장은 먼저 올린다. 누르거나 키를 누르면 돌아온다
  const IDLE_MS = 10 * 60 * 1000;
  Tw.idle = false; Tw.lastInput = Date.now();
  function goIdle() {
    Tw.idle = true;
    Tw.flushUpload(0);
    if (Tw.sosWatch) { Tw.sosWatch(); Tw.sosWatch = null; } Tw.sosWatchId = null; Tw.sosLast = undefined;
    let el = document.getElementById('idle-cover');
    if (!el) {
      el = document.createElement('div'); el.id = 'idle-cover';
      el.innerHTML = L('<div class="box"><div class="z">💤</div><p><b>자리 비움</b></p><p class="dim">마을에서 10분 동안 조작이 없어서 서버 연결을 쉬고 있어요.<br>아무 곳이나 누르거나 키를 누르면 돌아옵니다.</p></div>', '<div class="box"><div class="z">💤</div><p><b>Away</b></p><p class="dim">No input in town for 10 minutes, so the server connection is resting.<br>Tap anywhere or press a key to come back.</p></div>');
      el.addEventListener('click', e => { e.stopPropagation(); wakeIdle(); });
      document.body.appendChild(el);
    }
    el.hidden = false;
  }
  function wakeIdle() {
    if (!Tw.idle) return;
    Tw.idle = false; Tw.lastInput = Date.now();
    const el = document.getElementById('idle-cover'); if (el) el.hidden = true;
    if (Tw.bound) Tw.watchMySOS();
    presenceTick(); Tw.checkOnline();
  }
  for (const t of ['pointerdown', 'keydown', 'wheel', 'touchstart']) document.addEventListener(t, e => {
    Tw.lastInput = Date.now();
    if (Tw.idle && t === 'keydown') { e.preventDefault(); e.stopPropagation(); wakeIdle(); }
  }, { capture: true, passive: t !== 'keydown' });
  if (Online.enabled()) setInterval(() => { if (!Tw.idle && Tw.save && inTown() && !document.hidden && Date.now() - Tw.lastInput >= IDLE_MS) goIdle(); }, 20 * 1000);

  function startPresence() {
    if (presenceTimer) return;
    presenceTimer = setInterval(presenceTick, 60 * 1000);
    document.addEventListener('visibilitychange', presenceTick);
    presenceTick();
  }

  Object.assign(Tw, { inTown, presenceTick, showOnline, wakeIdle, startPresence });
})(EX.town);
