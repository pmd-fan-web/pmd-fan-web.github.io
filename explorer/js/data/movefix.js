// 기술 표를 게임에 넣을 때 따로 다루는 기술
'use strict';

EX.data.moveFix = {
  // 상성이 특별한 기술: cells 방어 타입의 칸(0 무효 ~ 3 굉장)을 바꾼다, also 이 타입의 상성도 함께 (본가 규칙)
  matchup: {
    573: { cells: { 11: 3 } },   // 프리즈드라이: 물타입에게 굉장
    560: { also: 3 },            // 플라잉프레스: 격투와 비행
    614: { cells: { 3: 2 } },    // 사우전드애로: 비행타입에게 보통
  },
  // 모았다가 쓰는 기술과 힘껏펀치는 데미지가 2배. 출처: pret/pmd-sky asm/overlay_10_rodata_022C464C.s·022C48E4.s 의 …_DAMAGE_MULTIPLIER
  doubleMul: 2,
  double: [13, 19, 76, 91, 130, 143, 264, 291, 340, 467],
  // 구르기·아이스볼: 한 번에 여러 대, 맞을 때마다 배율이 오른다 (ROLLOUT_DAMAGE_MULT_TABLE)
  rollout: { moves: [205, 301], mul: [1, 1.1, 1.2, 1.3, 1.4] },
  // effectmoves.js 의 효과 가운데 정해진 데미지로 처리하는 것. 나머지(effectmoves.js 의 effectKinds)는 데미지 없이 효과만 낸다
  fixedKinds: ['explode', 'delayed', 'fixed', 'bind'],
};
