// 거점: 기존 게임의 기록 이어받기 (창은 view/town/legacy.js). 새 게임을 시작할 때 한 번 묻고, 가져온다고 했을 때만 기존 세이브를 읽는다
// 기존 게임의 저장 키를 만지는 곳은 이 파일 하나뿐이고, 읽기만 한다 (test/separation.mjs 가 지킨다)
'use strict';

(Tw => {
  const OLD_KEY = 'pmdweb_save_v1';
  // 기존 세이브가 있는가 (이름만 본다). 저장소를 못 쓰는 브라우저면 없는 것으로
  function hasOld() { try { for (let i = 0; i < localStorage.length; i++) if (localStorage.key(i) === OLD_KEY) return true; } catch (e) { /* 없는 것으로 */ } return false; }
  // 읽어서 옮긴다. 깨졌으면 null 이고 새 세이브 s 는 그대로다
  function takeOld(s) {
    const was = JSON.stringify(s);
    try { return EX.systems.legacy.take(s, JSON.parse(localStorage.getItem(OLD_KEY)), Tw.medalGroups()); }
    catch (e) { for (const k of Object.keys(s)) delete s[k]; Object.assign(s, JSON.parse(was)); return null; }
  }
  // 도감의 바로 영입: 값을 내고 동료로. 살 수 없으면 false
  function legacyJoin(sp) {
    const c = Dungeon.run ? null : EX.systems.legacy.buy(Tw.save, sp); if (!c) return false;
    Tw.recruit(c); return true;
  }

  Object.assign(Tw, { hasOld, takeOld, legacyJoin });
})(EX.town);
