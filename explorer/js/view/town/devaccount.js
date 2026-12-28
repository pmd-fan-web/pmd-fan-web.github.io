// 거점 화면: 개발자 계정 (로컬에서만). 지금 세이브를 모든 것이 열린 테스트용 세이브로 바꾼다. 바꾸기 전 세이브는 백업에 남긴다
// 세이브가 커서(약 400KB) 이 상태로 로그인하면 클라우드 저장이 막힌다. 로그인하지 않고 쓴다
'use strict';

(Tw => {
  const ON = ENV === 'dev';
  // 모든 포켓몬: Lv 최대, 영양제·구미·IQ·우정 최대, 배울 수 있는 기술 전부
  function fillRoster(s) {
    const B = EX.data.balance, boost = {}; for (const [, [, k]] of Object.entries(VITAMINS)) boost[k] = VITAMIN_MAX;
    for (const id of SPECIES_IDS.map(Number)) {
      const learn = [...new Set([...learnableUpTo(id, MAX_LEVEL), ...preEvos(id).flatMap(p => learnableUpTo(p, MAX_LEVEL)), ...tmMovesOf(id), ...eggMovesOf(id)])].filter(m => DATA.moves[m]);
      const ch = Tw.Roster.best(s, id) || Tw.Roster.add(s, Tw.Roster.make(id, MAX_LEVEL));
      Object.assign(ch, { lv: MAX_LEVEL, exp: expFor(id, MAX_LEVEL), boost: { ...boost, ...Object.fromEntries(B.iq.stats.map(k => ['g_' + k, EX.systems.iq.cap({ sp: id, lv: MAX_LEVEL }, boost, k)])) }, tms: learn, iq: B.iq.max, bond: B.bond.max });
      if (DATA.species[id].sh) (s.shinyOwned = s.shinyOwned || {})[id] = true;
    }
  }
  // 모든 던전·퀘스트·이야기를 마친 것으로. 보상과 장면이 한꺼번에 쏟아지지 않게 받은 것, 본 것으로 적는다
  function fillProgress(s) {
    for (const d of DUNGEONS) if (!d.daily) { s.cleared[d.id] = true; s.best[d.id] = Math.max(s.best[d.id] || 0, d.floors || 0); }
    for (const q of EX.data.quests) { s.quests.paid[q.id] = true; if (q.reward && q.reward.pick) s.quests.gift[q.id] = s.quests.gift[q.id] || 'dynaband'; }
    s.story = { ...s.story, seen: Object.fromEntries(SCENES.map(x => [x.id, true])) };
    s.endingSeen = s.endingSeen || s.day;
  }
  // 모든 아이템: 겹치는 물건은 999개, 겹치지 않는 물건(지닌 물건·메가스톤 등)은 20개씩
  function fillGoods(s) {
    s.money = 99999999; s.storageMax = 99999; s.bagMax = BAG_LIMIT;
    for (const it of Object.keys(ITEMS)) if (it !== 'quest') s.storage[it] = ITEMS[it].stack || ITEMS[it].tm ? 999 : 20;
    for (const it of ['abcapsule', 'abpatch', 'eggtm', 'candy', 'stone', 'link']) s.storage[it] = 999;
  }
  async function devAccount() {
    if (!ON) return;
    const title = L('개발자 계정', 'Developer account');
    if (Online.loggedIn()) { UI.alert(title, `<p>${L('로그아웃한 뒤에 만들 수 있습니다.', 'Sign out first.')}</p>`); return; }
    const had = Tw.save && !Tw.save.run;
    if (Tw.save && Tw.save.run) { UI.alert(title, `<p>${L('중단된 탐험을 끝낸 뒤에 만들 수 있습니다.', 'Finish the suspended exploration first.')}</p>`); return; }
    if (!(await UI.confirm(title, `<p>${L('모든 포켓몬·던전·물건이 열린 세이브로 바꿉니다.', 'Replaces the save with one where every Pokémon, dungeon and item is unlocked.')}</p>${had ? `<p class="dim">${L('지금 세이브는 설정 → 정보의 백업에 남습니다.', 'The current save is kept in the backups on Settings > Info.')}</p>` : ''}`, L('바꾼다', 'Replace'), L('그만둔다', 'Cancel')))) return;
    if (had) Tw.backupSave(JSON.stringify(Tw.save), GAME_VERSION); else Tw.save = Tw.newSave(25, 1);
    const s = Tw.save;
    fillRoster(s); fillProgress(s); fillGoods(s);
    UI.closeAll(); Tw.refreshDay(); Tw.persist(); Tw.enterTown();
    UI.toast(L('개발자 계정으로 바꿨습니다.', 'Switched to the developer account.'));
  }
  const devButton = () => (ON ? `<button class="btn ghost" data-act="dev-account">${L('개발자 계정으로 만들기', 'Make developer account')}</button>` : '');
  // 게임을 켠 처음 화면의 단추
  function titleDev() {
    const el = document.getElementById('title-dev'); if (!el) return;
    el.innerHTML = devButton(); el.onclick = e => { if (e.target.closest('[data-act]')) devAccount(); };
  }

  Object.assign(Tw, { devAccount, devButton, titleDev });
})(EX.town);
