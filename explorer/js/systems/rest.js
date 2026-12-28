// 쉼터: 긴 던전의 중간에 있는 방. 회복과 창고, 닿은 기록 (save.rests = { 던전: true }). 어느 층 뒤인지는 rules/floors.js
'use strict';

EX.systems.rest = {
  reached: (s, dg) => !!((s.rests || {})[dg.id] && EX.rules.floors.restAt(dg)),
  mark(s, id) { s.rests = { ...(s.rests || {}), [id]: true }; },
  clear(s, id) { if (s.rests) delete s.rests[id]; },

  // HP·PP·배가 가득 차고, 상태이상이 낫고, 쓰러진 동료가 일어난다
  heal(run) {
    for (const c of [run.p, ...(run.party || [])]) {
      c.hp = c.maxhp; c.status = null; c.statusT = 0; c.fainted = false; c.dead = false;
      for (const m of c.moves) m.pp = m.max;
    }
    run.p.belly = 100;
  },
  // 탐험 가방의 i 번째 칸을 맡긴다. put(id, n) 은 마을과 같은 맡기기 (자동 판매 포함), room(id, n) 은 맡길 수 있는지
  deposit(run, i, room, put) {
    const b = run.bag[i]; if (!b || !ITEMS[b.id] || b.id === 'quest' || b.mission || !room(b.id, b.n || 1)) return false;
    run.bag.splice(i, 1); put(b.id, b.n || 1);
    return true;
  },
};
