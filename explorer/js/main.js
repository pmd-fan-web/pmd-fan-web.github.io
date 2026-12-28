// 게임 상태, 저장, 마을 UI
'use strict';

const SAVE_KEY = 'pmdex_save_v1';
// 창고 사용량: 겹치는 아이템은 종류당 1칸, 나머지는 개수만큼
// 창고 칸: 겹치는 물건은 한 칸, 아니면 개수만큼. 기술머신은 따로 보관해서 칸을 차지하지 않는다 (v0.67)
const storageUsedOf = st => Object.entries(st).reduce((s, [id, n]) => s + (n > 0 && !ITEMS[id]?.tm ? (ITEMS[id]?.stack ? 1 : n) : 0), 0);

const Game = (() => {
  const Tw = EX.town;   // 나눈 파일(js/town/, js/view/town/)이 함께 쓰는 칸
  // 개발용 (로컬에서만, 브라우저 콘솔에서 Game.dev): 같은 종을 한 마리 더 넣어 보거나 작별한다
  const dev = ENV !== 'dev' ? undefined : {
    list: () => Tw.Roster.all(Tw.save).map(c => `${c.id} ${spName(c.sp)} Lv${c.lv} ${c.nick || ''}`),
    add(sp, lv = RESET_LEVEL, extra = {}) { const id = Tw.Roster.add(Tw.save, Tw.Roster.make(sp, lv, extra)).id; Tw.persist(); Tw.renderTown(); return id; },
    recruitAlways(on = true) { EX.systems.recruit.always = on; return on; },   // 쓰러뜨리면 늘 영입 제안
    gauge(on = true) { const r = Dungeon.run; if (!r) return '던전 안에서'; EX.systems.gimmicks.fill(r, on); return EX.systems.gimmicks.pct(r); },   // 배틀 기믹 게이지를 채운다
    hold(item, id = Tw.save.current) { const c = Tw.mon(id), r = Dungeon.run, d = r && [r.p, ...(r.party || [])].find(x => x.mon === id); EX.systems.holding.set(c, item); if (d) EX.systems.holding.set(d, item); Tw.persist(); return ITEMS[item] && ITEMS[item].n; },
    farewell(id) { const why = Tw.Roster.farewellBlock(Tw.save, id); if (!why) { Tw.Roster.farewell(Tw.save, id); Tw.persist(); Tw.renderTown(); } return why || 'ok'; },
  };
  return { dev, endlessAlly: Tw.endlessAlly, missionText: Tw.missionText, eventList: Tw.eventList, playEvent: Tw.playEvent, persist: Tw.persist, restCtx: Tw.restCtx, storeDeposit: Tw.storeDeposit, rescueNow: Tw.rescueNow, rescueDialog: Tw.rescueDialog, poke: () => { Tw.lastInput = Date.now(); if (Tw.idle) Tw.wakeIdle(); }, missionAlert: Tw.missionAlert, logSale: Tw.logSale, setTmFocus: Tw.setTmFocus, shinyOk: Tw.shinyOk, setMissionFocus: Tw.setMissionFocus, hasClears: Tw.hasClears, medalSection: Tw.medalSection, legacyHtml: Tw.legacyHtml, legacyBuy: Tw.legacyBuy, dexMedals: Tw.dexMedals, askUpdate: Tw.askUpdate, recruit: Tw.recruit, loseRecruit: Tw.loseRecruit, partyMax: Tw.PARTY_MAX, unlockShiny: Tw.unlockShiny, showMissions: Tw.showMissions, importSave: Tw.importSave, noteShiny: Tw.noteShiny, boot: Tw.boot, endRun: Tw.endRun, saveRunSnapshot: Tw.saveRunSnapshot, dungeonMenu: Tw.dungeonMenu, setSetting: Tw.setSetting, renderTown: Tw.renderTown, wireTown: Tw.wireTown, townKey: Tw.townKey, get save() { return Tw.save; }, setTab(t, sub) { Tw.goTo(t, sub); Tw.renderTown(); } };
})();

window.addEventListener('DOMContentLoaded', () => {
  // 음량 슬라이더: 움직이는 동안 숫자와 색(100% 넘으면 빨강)
  document.addEventListener('input', e => {
    const t = e.target; if (!t.classList || !t.classList.contains('vol')) return;
    const v = +t.value, n = t.nextElementSibling;
    t.classList.toggle('loud', v > 100);
    if (n && n.classList.contains('vol-num')) { n.textContent = v + '%'; n.classList.toggle('loud', v > 100); }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ability]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (Dex && b.closest('#tab-content') && b.dataset.dex) Dex.showAbility(+b.dataset.ability); else showAbilityInfo(+b.dataset.ability);
  }, true);
  // 어디서든 data-move 요소를 누르면 기술 설명
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-move]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    showMoveInfo(+b.dataset.move, b.dataset.pp != null ? +b.dataset.pp : undefined, b.dataset.max != null ? +b.dataset.max : undefined, b.dataset.mon);
  }, true);
  document.getElementById('update-note').onclick = () => Game.askUpdate();
  Game.wireTown();
  document.getElementById('town-screen').addEventListener('change', async e => {
    if (e.target.dataset.set) { Game.setSetting(e.target.dataset.set, e.target.checked); if (e.target.dataset.set === 'useTileset') Game.renderTown(); }   // 타일셋: 켜면 불러오기 목록이 나온다
    if (e.target.dataset.setsel) Game.setSetting(e.target.dataset.setsel, e.target.value);
    if (e.target.dataset.setnum) { Game.setSetting(e.target.dataset.setnum, +e.target.value); Sound.play('menu'); }
    if (e.target.dataset.mfocus) { Game.setMissionFocus(e.target.value); }
    if (e.target.dataset.tmfocus) Game.setTmFocus(e.target.value);
    if (e.target.classList.contains('tm-only')) filterTMs();
    if (e.target.classList.contains('mission-sort')) { Game.save.missionSort = e.target.value || null; Game.renderTown(); }
    if (e.target.classList.contains('store-filter')) { Game.save.storageFilter = e.target.value; Game.renderTown(); }
    if (e.target.id === 'save-file' && e.target.files[0]) { Game.importSave(e.target.files[0]); e.target.value = ''; }
    if (e.target.dataset.music && e.target.files[0]) {
      const ok = await Sound.importMusic(e.target.dataset.music, e.target.files[0]);
      if (ok) { UI.toast('음악 파일을 불러왔습니다. 그 장소에 가면 재생됩니다.'); Game.renderTown(); }
      else UI.alert('불러오기 실패', '<p>음악 파일(ogg / mp3 / m4a / wav)이 아니거나 브라우저에 저장할 수 없습니다.</p>');
      e.target.value = '';
    }
    if (e.target.dataset.tileset && e.target.files[0]) {
      const r = await Tiles.importFiles(e.target.dataset.tileset, e.target.files);
      if (r.ok) { UI.toast(`타일셋을 불러왔습니다${r.vars ? ` (변형 ${r.vars}개 포함)` : ''}. 다음 층부터 적용됩니다.`); Game.renderTown(); }
      else UI.alert('타일셋 불러오기 실패', `<p>${esc(r.msg)}</p>`);
    }
  });
  // 기술머신 목록 검색 (다시 그리지 않고 숨기기만 해서 입력이 끊기지 않게)
  function filterTMs() {
    const q = (document.querySelector('.tm-q')?.value || '').trim().toLowerCase(), only = document.querySelector('.tm-only')?.checked;
    let n = 0;
    document.querySelectorAll('.tm-item').forEach(r => { const ok = (!q || r.dataset.s.includes(q)) && (!only || r.dataset.u === '1'); r.style.display = ok ? '' : 'none'; if (ok) n++; });
    const em = document.querySelector('.tm-empty'); if (em) em.style.display = n ? 'none' : '';
  }
  document.getElementById('town-screen').addEventListener('input', e => { if (e.target.classList.contains('tm-q')) filterTMs(); });
  window.addEventListener('keydown', e => { if (Dungeon.floor) return; if (UI.isOpen()) UI.key(e); else Game.townKey(e); });
  Game.boot();
});
