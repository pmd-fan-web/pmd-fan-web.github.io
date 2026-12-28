// 상태이상 표. 한 줄 = 상태 하나. 던전(dungeon/status.js 의 inflict)과 systems/ailments.js 가 읽는다
//   turns    걸렸을 때의 남은 턴: [최소, 최대] 에서 뽑거나 정해진 수. 없으면 고치거나 층을 옮길 때까지 (기존 게임 값)
//   noTypes  걸리지 않는 타입
//   every, damage  걸린 다음 턴부터 every 턴마다 받는 데미지 (원작: pret/pmd-sky asm/overlay_10*.s 의 …_DAMAGE·…_COOLDOWN, src/overlay_29_02311010.c)
//   noRegen  HP 가 저절로 차지 않는다
// 원작의 나머지 상태 40여 개(하품, 조임, 리플렉터 등)는 기존 게임의 자리에서 따로 처리한다. 옛 표는 브랜치 explorer-rewrite 에 있다
'use strict';

EX.data.statuses = {
  slp: { turns: [3, 5] },
  frz: { turns: [2, 4], noTypes: [15] },
  par: { turns: 15, noTypes: [13] },
  cnf: { turns: [4, 7] },
  brn: { noTypes: [10], every: 50, damage: 6 },
  psn: { noTypes: [4, 9], every: 20, damage: 2, noRegen: true },
  tox: { noTypes: [4, 9], every: 5, damage: 6, noRegen: true },   // 맹독: 독(psn)에 걸린 채 c.tox
};
