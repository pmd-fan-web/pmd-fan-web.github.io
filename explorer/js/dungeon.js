// 던전: 맵 생성, 턴 진행, AI, 자동 탐색, 렌더링
'use strict';

const Dungeon = (() => {
  const Dn = EX.dungeon;   // 나눈 파일(js/dungeon/, js/view/dungeon/)이 함께 쓰는 칸
  // ───────────────────────── 시작 / 종료 ─────────────────────────
  function init() {
    Dn.canvas = document.getElementById('view'); Dn.ctx = Dn.canvas.getContext('2d');
    Dn.mini = document.getElementById('minimap'); Dn.mctx = Dn.mini.getContext('2d');
    window.addEventListener('keydown', Dn.onKeyDown);
    window.addEventListener('keyup', Dn.onKeyUp);
    window.addEventListener('blur', () => { Dn.heldMove.clear(); Dn.turnHeld.clear(); Dn.turnSrc.delete('gp'); });
    Dn.canvas.addEventListener('click', Dn.onClick);
    Dn.canvas.addEventListener('contextmenu', e => { if (!Dn.D || UI.isOpen()) return; e.preventDefault(); Dn.lookAt(e); });   // 우클릭: 조사
    document.getElementById('log').addEventListener('click', () => { if (Dn.D && !UI.isOpen()) { Dn.stopAuto(); Dn.showLog(); } });
    // 메시지 창은 게임 화면 아래쪽에 겹쳐 띄운다 (원작처럼, 휴대폰도 v0.83부터 같게)
    document.getElementById('view-wrap').appendChild(document.getElementById('log'));
    // PC(넓은 화면): 조이스틱 패드는 아래 띠의 기술 오른쪽(버튼 줄 자리)에 둔다. 휴대폰은 맨 아래 그대로
    const vpEl = document.getElementById('vpad'), vpHome = vpEl.parentElement, wideMQ = matchMedia('(min-width: 801px)');
    // 휴대폰 가로 화면(body.phone-land)은 폭이 넓어도 패드를 화면 위에 겹쳐 둔다 (아래 띠에 넣으면 게임 화면이 얇아진다)
    const placeVpad = () => {
      const to = wideMQ.matches && !document.body.classList.contains('phone-land') ? document.getElementById('controls') : vpHome;
      if (vpEl.parentElement !== to) to.appendChild(vpEl);
    };
    Dn.placeVpadFn = placeVpad;
    wideMQ.addEventListener ? wideMQ.addEventListener('change', Dn.layoutVpad) : wideMQ.addListener(Dn.layoutVpad);
    placeVpad();
    document.getElementById('hud').addEventListener('click', e => { if (Dn.D && !UI.isOpen() && !e.target.closest('[title]')) { Dn.stopAuto(); Dn.showStatus(); } });
    Dn.mini.addEventListener('click', Dn.onMiniClick);
    Dn.initPad(); Dn.initVpad(); Dn.initGamepad();
    document.getElementById('moves').addEventListener('contextmenu', e => {
      const b = e.target.closest('.mv'); if (!b || !Dn.D) return;
      e.preventDefault();
      const m = Dn.P().moves[+b.dataset.slot]; if (m) showMoveInfo(m.id, m.pp, m.max, Dn.P().mon);
    });
    document.getElementById('moves').addEventListener('click', e => {
      const b = e.target.closest('.mv'); if (b && !Dn.busy()) { Dn.stopAuto(); Dn.act({ t: 'skill', slot: +b.dataset.slot }); }
    });
    document.getElementById('actions').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !Dn.D) return;
      Dn.runAction(b.dataset.k);
    });
  }

  // 아래 버튼의 키 표시를 키 설정에 맞춘다
  const BTN_ACTION = { explore: 'auto', tactic: 'party', rest: 'rest', stairs: 'stairs', mission: 'missions', map: 'map', bag: 'bag', look: 'look', quick: 'quick', gimmick: 'gimmick', attack: 'attack', wait: 'wait' };
  function updateKeyHints() {
    const custom = (Game.save && Game.save.settings && Game.save.settings.keys) || {};
    for (const [k, a] of Object.entries(BTN_ACTION)) {
      const b = document.querySelector(`#actions [data-k=${k}]`); if (!b) continue;
      const keys = keysOf(a, custom), kb = b.querySelector('kbd');
      if (kb) kb.textContent = keys.length ? keyLabel(keys[0]) : '';
      b.title = b.title.replace(/^[^:]*?(?=:|$)/, keys.map(keyLabel).join(' / ') || L('키 없음', 'no key'));
    }
  }
  function enter(r) {
    ROGUE_LEARNER = r.mode === 'rogue' ? r.p.sp : null;   // 로그라이크: 들어간 포켓몬이 배울 수 있는 기술머신만 나온다
    updateKeyHints();
    Dn.run = r; Dn.LOG.length = 0; Dn.hudCache = Dn.logCache = Dn.moveCache = Dn.quickCache = '';
    Gfx.preload(); EX.view.bigFx.load(); MoveFx.preload();
    for (const c of [r.p, ...(r.party || [])]) wearForm(c);
    Sprites.load(looksOf(r.p), r.p.shiny);
    Dn.newFloor();
    if (!Dn.rafId) Dn.render();
    if (!Dn.logicTimer) Dn.logicTimer = setInterval(Dn.logicTick, 16);
  }
  function leave() {
    Progress.unseed();
    Dn.toggleMap(false);
    Dn.D = null; Dn.run = null; CUR_WEATHER = null; CUR_TERRAIN = null; document.getElementById('dungeon-screen')?.classList.remove('danger'); Dn.faceTemp = null; Dn.faceShown = '';
    cancelAnimationFrame(Dn.rafId); Dn.rafId = 0;
    clearInterval(Dn.logicTimer); Dn.logicTimer = 0;
    Dn.pendingKey = null;
  }
  return { devJump: Dn.devJump, devField: Dn.devField, rebuildMap: () => { if (Dn.D) Dn.buildMapCanvas(); }, moveOrder: Dn.moveOrder, layoutVpad: Dn.layoutVpad, padSettings: Dn.padSettings, gamepadGuide: Dn.gamepadGuide, showLog: Dn.showLog, showStatus: Dn.showStatus, partyMenu: Dn.partyMenu, floorCandidates: Dn.floorCandidates, updateKeyHints, init, enter, leave, get run() { return Dn.run; }, get floor() { return Dn.D; }, stopAuto: Dn.stopAuto, showHelp: Dn.showHelp, addToBag: Dn.addToBag, _log: Dn.LOG };
})();
