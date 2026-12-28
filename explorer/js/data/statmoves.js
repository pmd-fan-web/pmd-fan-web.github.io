// 능력을 올리고 내리는 기술의 원작 효과 (탐험대 하늘). 게임에 있는 기술만
// 출처: https://github.com/pret/pmd-sky/tree/0952645cc9ef21b19945f9c1fd36499704dabd81 의 DoMove… 함수 (src/overlay_29_0232*.c, asm/overlay_29_0232*.s)
//   확률: asm/overlay_10*.s 의 …_CHANCE
//   함수와 기술의 짝: https://github.com/UsernameFodder/pmdsky-debug 의 symbols/overlay29/move_effects.yml
// stage: 단계. mul: 단계와 따로 쌓이는 배율 (damage.calc 의 atkMul·defMul). 빈 줄은 능력 변화가 아닌 다른 효과
// 공격 기술: chance 일어날 확률 % (없으면 100), self 기술을 쓴 포켓몬이 바뀐다 (없으면 맞은 상대). 데미지를 준 뒤에 굴린다
// atk 공격, def 방어, spa 특수공격, spd 특수방어, spe 이동 속도, acc 명중, eva 회피
'use strict';

EX.data.statMoves = {
  14: { stage: { atk: 2 } },            // 칼춤
  28: { stage: { acc: -1 } },           // 모래뿌리기
  39: { stage: { def: -1 } },           // 꼬리흔들기
  43: { stage: { def: -1 } },           // 째려보기
  45: { stage: { atk: -1 } },           // 울음소리
  74: { stage: { spa: 1 } },            // 성장
  81: { stage: { spe: -1 } },           // 실뿜기
  96: { stage: { atk: 1 } },            // 요가포즈
  97: { stage: { spe: 1 } },            // 고속이동
  103: { mul: { def: 1 / 4 } },         // 싫은소리
  104: { stage: { eva: 1 } },           // 그림자분신
  106: { stage: { def: 1 } },           // 단단해지기
  107: { stage: { eva: 1 } },           // 작아지기
  108: {},                              // 연막: 기술이 빗나가는 상태를 건다
  110: { stage: { def: 1 } },           // 껍질에숨기
  111: { stage: { def: 1 } },           // 웅크리기
  112: { stage: { def: 2 } },           // 배리어
  133: { stage: { spd: 2 } },           // 망각술
  134: { stage: { acc: -1 } },          // 숟가락휘기
  148: { stage: { acc: -1 } },          // 플래시
  151: { stage: { def: 2 } },           // 녹기
  159: { stage: { atk: 1 } },           // 각지기
  178: { stage: { spe: -1 } },          // 목화포자
  184: { stage: { spe: -1 } },          // 겁나는얼굴
  204: { mul: { atk: 1 / 2 } },         // 애교부리기
  230: { stage: { eva: -1 } },          // 달콤한향기
  254: { stage: { def: 1, spd: 1 } },   // 비축하기
  268: { stage: { spd: 1 } },           // 충전
  294: { stage: { spa: 2 } },           // 반딧불
  297: { stage: { atk: -2 } },          // 깃털댄스
  313: { stage: { spd: -2 } },          // 거짓울음
  319: { stage: { spd: -3 } },          // 금속음
  321: { stage: { atk: -1, def: -1 } }, // 간지르기
  322: { stage: { def: 1, spd: 1 } },   // 코스믹파워
  334: { stage: { def: 2 } },           // 철벽
  336: { stage: { atk: 1 } },           // 멀리짖음
  339: { stage: { atk: 1, def: 1 } },   // 벌크업
  347: { stage: { spa: 1, spd: 1 } },   // 명상
  349: { stage: { atk: 1, spe: 1 } },   // 용의춤
  397: { stage: { spe: 2 } },           // 록커트
  417: { stage: { spa: 2 } },           // 나쁜음모
  445: { stage: { spa: -2 } },          // 유혹
  455: { stage: { def: 1, spd: 1 } },   // 방어지령

  // 공격 기술: 상대의 능력을 내린다
  51: { stage: { spd: -1 }, chance: 20 },   // 용해액
  61: { stage: { spe: -1 }, chance: 20 },   // 거품광선
  62: { mul: { atk: 1 / 2 }, chance: 60 },  // 오로라빔
  94: { stage: { spd: -1 }, chance: 20 },   // 사이코키네시스
  132: { stage: { spe: -1 }, chance: 20 },  // 휘감기
  145: { stage: { spe: -1 }, chance: 10 },  // 거품
  189: { stage: { acc: -1 } },              // 진흙뿌리기
  190: { stage: { acc: -1 }, chance: 60 },  // 대포무노포
  196: { stage: { spe: -1 } },              // 얼어붙은바람
  231: { stage: { def: -1 }, chance: 30 },  // 아이언테일
  242: { stage: { def: -1 }, chance: 20 },  // 깨물어부수기
  247: { stage: { spd: -1 }, chance: 20 },  // 섀도볼
  249: {},                                  // 바위깨기: 벽을 부술 뿐이다
  295: { stage: { spd: -1 }, chance: 50 },  // 러스터퍼지
  296: { stage: { spa: -1 }, chance: 50 },  // 미스트볼
  306: { stage: { def: -1 }, chance: 50 },  // 브레이크클로
  317: { stage: { spe: -1 } },              // 암석봉인
  330: { stage: { acc: -1 }, chance: 40 },  // 탁류
  341: { stage: { spe: -1 } },              // 머드샷
  405: { stage: { spd: -1 }, chance: 20 },  // 벌레의야단법석
  411: { stage: { spd: -1 }, chance: 50 },  // 기합구슬
  412: { stage: { spd: -1 }, chance: 50 },  // 에너지볼
  414: { stage: { spd: -1 }, chance: 20 },  // 대지의힘
  426: { stage: { acc: -1 }, chance: 40 },  // 진흙폭탄
  429: { stage: { acc: -1 }, chance: 40 },  // 미러샷
  430: { stage: { spd: -1 }, chance: 20 },  // 러스터캐논
  465: { stage: { spd: -2 }, chance: 20 },  // 시드플레어

  // 공격 기술: 쓴 포켓몬의 능력이 바뀐다
  211: { stage: { def: 1 }, chance: 20, self: true },   // 강철날개
  229: {},                                              // 고속스핀: 묶인 상태를 풀 뿐 빨라지지 않는다
  232: { stage: { atk: 1 }, chance: 20, self: true },   // 메탈클로
  246: { stage: { atk: 1, def: 1, spa: 1, spd: 1, spe: 1 }, chance: 20, self: true },   // 원시의힘
  276: { stage: { atk: -1, def: -1 }, self: true },     // 엄청난힘
  309: { stage: { atk: 1 }, chance: 20, self: true },   // 코멧펀치
  315: { stage: { spa: -2 }, self: true },              // 오버히트
  318: { stage: { atk: 1, def: 1, spa: 1, spd: 1, spe: 1 }, chance: 20, self: true },   // 은빛바람
  354: { stage: { spa: -2 }, self: true },              // 사이코부스트
  359: { stage: { spe: -1 }, self: true },              // 암해머
  370: { stage: { def: -1, spd: -1 }, self: true },     // 인파이트
  434: { stage: { spa: -2 }, self: true },              // 용성군
  437: { stage: { spa: -2 }, self: true },              // 리프스톰
  451: { stage: { spa: 1 }, chance: 40, self: true },   // 차지빔
  466: { stage: { atk: 1, def: 1, spa: 1, spd: 1, spe: 1 }, chance: 20, self: true },   // 괴상한바람
};
