// 원작 위력이 0 인 공격 기술의 효과: 데미지 식을 쓰지 않고 정해진 효과로 처리한다 (효과를 일으키는 코드는 던전 단계)
// 출처: https://github.com/pret/pmd-sky/tree/0952645cc9ef21b19945f9c1fd36499704dabd81 의 DoMove… 함수, src/overlay_29_02320764.c (CalcExplosionDamage), asm/overlay_10*.s
//   함수와 기술의 짝: https://github.com/UsernameFodder/pmdsky-debug 의 symbols/overlay29/move_effects.yml
// explode: 맞은 적은 damage 고정, 맞은 팀원은 지금 HP 의 절반(최소 1). 불꽃타입은 그 절반. 쓴 포켓몬도 맞는다. radius 는 원작의 범위이고 쓰지 않는다: 닿는 범위는 기존 게임 기준(rangekinds.js)
'use strict';

EX.data.effectMoves = {
  35: { kind: 'bind', damage: 6 },                          // 김밥말이: 휘감은 상태를 걸고 조금씩 고정 데미지
  70: { kind: 'hurl' },                                     // 괴력: 상대를 던진다 (DoMoveHurl)
  99: { kind: 'rage' },                                     // 분노: 분노 상태가 된다
  120: { kind: 'explode', radius: 1, damage: 40 },          // 자폭
  153: { kind: 'explode', radius: 2, damage: 80 },          // 대폭발
  228: { kind: 'counter' },                                 // 따라가때리기: 반격 상태가 된다
  233: { kind: 'vitalThrow' },                              // 받아던지기: 다가온 상대를 던지는 상태가 된다
  248: { kind: 'delayed', damage: 30, turns: [2, 3] },      // 미래예지: 몇 턴 뒤 고정 데미지
  249: { kind: 'breakWall' },                               // 바위깨기: 앞의 벽을 부순다
  253: { kind: 'sleepless' },                               // 소란피기: 잠들지 않는 상태를 건다
  279: { kind: 'bide' },                                    // 리벤지: 참았다가 돌려준다
  282: { kind: 'dropItem' },                                // 탁쳐서떨구기: 지닌 도구를 떨어뜨린다
  353: { kind: 'delayed', damage: 30, turns: [2, 3] },      // 파멸의소원
  371: { kind: 'counter' },                                 // 보복
  2002: { kind: 'fixed', damage: 18 },                      // 진공베기: 고정 데미지
};

// 데미지가 아닌 효과의 종류와 수치. 일으키는 코드는 dungeon/effects.js 의 같은 이름. self: 자신에게 건다 (그 밖은 앞의 상대나 앞 칸), foe: 앞의 상대에게 쓴다 (방어·숨기·명중 판정을 거친다), tile: 앞 칸에 쓴다, state: 남은 턴을 세는 탐험대원의 칸 (턴이 다 되면 풀린다)
// 출처 (pret/pmd-sky 0952645): 턴 수는 asm/overlay_10_rodata_022C464C.s (반격 SET_REFLECT_STATUS_TURN_RANGE 6~11, 받아던지기 VITAL_THROW_TURN_RANGE 15~19, 분노 ov10_022C475C 4~9, 참기 ov10_022C4754 3~4,
//   잠들지 않음 SLEEPLESSNESS_TURN_RANGE 127 = 끝없음), 던지기는 src/overlay_29_0231EDD8.c (TryHurl) 와 HURL_DAMAGE 10 (asm/overlay_10_022C4394.s), 반격·받아던지기·분노가 듣는 때는 src/overlay_29_02308FBC.c (ApplyDamageAndEffects:
//   반격은 받은 데미지 × 4/4), 참기는 asm/overlay_29_02326EB8.s (DoMoveBideUnleash: 쌓인 데미지 × 2, 999 까지), 벽은 asm/overlay_29_0232BF88.s (DoMoveRockSmash), 물건은 asm/overlay_29_0232A524.s (DoMoveKnockOff)
// 원작과 다르게 둔 것: 잠들지 않음은 그 층에서만 (원작에서 층을 옮길 때 풀리는지 확인하지 못함), 소란피기의 대상은 자신 (원작의 대상 표를 읽지 못함), 참은 힘은 앞의 상대 하나에게 (원작의 범위를 읽지 못함),
//   배틀 기믹의 물건과 보스가 지닌 물건은 떨어뜨리지 않는다, 다이맥스한 포켓몬과 보스는 던지지 않는다 (보스는 2026-12-28 사용자 결정)
EX.data.effectKinds = {
  hurl: { foe: true, damage: 10, tries: 100 },
  dropItem: { foe: true },
  breakWall: { tile: true },
  rage: { self: true, state: 'rageT', turns: [4, 9], stage: 1 },
  counter: { self: true, state: 'counterT', turns: [6, 11], ratio: 1 },
  vitalThrow: { self: true, state: 'vitalT', turns: [15, 19] },
  sleepless: { self: true },
  bide: { self: true, turns: [3, 4], mul: 2, cap: 999 },
};
