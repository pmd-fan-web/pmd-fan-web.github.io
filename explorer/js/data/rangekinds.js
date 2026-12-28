// 기술 범위의 종류. 기존 게임과 같은 기준이다 (js/dungeon.js 의 useMove·projectilePath·areaTargets·wideTargets)
'use strict';

// shape: ray 앞으로 reach 칸 (처음 만난 적 하나), fan 보는 방향에서 turns 만큼 돌린 옆 칸들, around 둘레 reach 칸 안에서 벽에 가리지 않은 적 모두, self 자신
// aimed: 방향을 맞춰 쓴다. self: 자신에게 쓴다. crew: 적이 아니라 자신과 같은 편에게 닿는다
// reach 는 가로세로의 칸 수다. 대각선으로는 rules/body.js 의 reach·around 가 balance.js 의 range.diagCut 만큼 줄인다 (앞 한 칸과 선공기는 그대로)
// cut: 여기까지의 칸은 벽 모서리를 스쳐 대각선으로 닿는다. past: 같은 편을 지나간다. pierce: 적도 지나가며 모두 맞힌다. thrown: 쏘는 연출
EX.data.rangeKinds = {
  // DATA 의 범위 글자
  f: { shape: 'ray', aimed: true, reach: 1, cut: 0 },
  p: { shape: 'ray', aimed: true, reach: 5, cut: 5, past: true, thrown: true },
  r: { shape: 'around', reach: 3 },
  s: { shape: 'self', self: true },
  // 글자와 다르게 닿는 기술 (어느 기술인지는 moveranges.js)
  quick: { shape: 'ray', aimed: true, reach: 2, cut: 1, past: true },
  pierce: { shape: 'ray', aimed: true, reach: 5, cut: 5, past: true, pierce: true, thrown: true },
  wide: { shape: 'fan', aimed: true, turns: [-1, 0, 1] },
  crew: { shape: 'around', reach: 3, crew: true },
};
// AI 가 기술을 쓰는 조건 (원작 번호, moveranges.js 의 moveAi). 표에 없는 조건(HP 가 적을 때, 상태이상일 때 등)은 IQ 스킬이 있어야 판단한다
EX.data.moveAiWhen = { 0: { always: true }, 1: { chance: true } };
