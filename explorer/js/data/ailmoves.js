// 상태이상을 거는 기술의 원작 확률 % (탐험대 하늘). 게임에 있는 기술만
// 출처: https://github.com/pret/pmd-sky/tree/0952645cc9ef21b19945f9c1fd36499704dabd81 의 DoMove… 함수와 확률 상수 (asm/overlay_10*.s 의 …_CHANCE)
//   함수와 기술의 짝은 ExecuteMoveEffect (asm/overlay_29_0232E864.s)
// 공격 기술은 데미지를 준 뒤 한 대마다 굴린다. any: 그 가운데 하나를 고른다
// brn 화상, frz 얼음, par 마비, psn 독, tox 맹독, slp 잠듦, cnf 혼란, flinch 풀죽음, trap 조이기, yawn 하품, seed 씨뿌리기
'use strict';

EX.data.ailMoves = {
  // 변화 기술: 맞으면 반드시 걸린다
  47: [{ kind: 'slp', chance: 100 }],   // 노래하기
  79: [{ kind: 'slp', chance: 100 }],   // 수면가루
  95: [{ kind: 'slp', chance: 100 }],   // 최면술
  142: [{ kind: 'slp', chance: 100 }],   // 악마의키스
  147: [{ kind: 'slp', chance: 100 }],   // 버섯포자
  320: [{ kind: 'slp', chance: 100 }],   // 풀피리
  464: [{ kind: 'slp', chance: 100 }],   // 다크홀 (게임에서는 balance.js 의 ailFix 가 덮는다)
  48: [{ kind: 'cnf', chance: 100 }],   // 초음파
  109: [{ kind: 'cnf', chance: 100 }],   // 이상한빛
  186: [{ kind: 'cnf', chance: 100 }],   // 천사의키스
  298: [{ kind: 'cnf', chance: 100 }],   // 흔들흔들댄스
  78: [{ kind: 'par', chance: 100 }],   // 저리가루
  86: [{ kind: 'par', chance: 100 }],   // 전기자석파
  137: [{ kind: 'par', chance: 100 }],   // 뱀눈초리
  77: [{ kind: 'psn', chance: 100 }],   // 독가루
  139: [{ kind: 'psn', chance: 100 }],   // 독가스
  92: [{ kind: 'tox', chance: 100 }],   // 맹독
  261: [{ kind: 'brn', chance: 100 }],   // 도깨비불
  281: [{ kind: 'yawn', chance: 100 }],   // 하품
  73: [{ kind: 'seed', chance: 100 }],   // 씨뿌리기
  // 공격 기술
  7: [{ kind: 'brn', chance: 10 }],   // 불꽃펀치
  52: [{ kind: 'brn', chance: 10 }],   // 불꽃세례
  53: [{ kind: 'brn', chance: 10 }],   // 화염방사
  126: [{ kind: 'brn', chance: 10 }],   // 불대문자
  172: [{ kind: 'brn', chance: 10 }],   // 화염바퀴
  257: [{ kind: 'brn', chance: 10 }],   // 열풍
  299: [{ kind: 'brn', chance: 10 }],   // 블레이즈킥
  436: [{ kind: 'brn', chance: 10 }],   // 분연
  394: [{ kind: 'brn', chance: 25 }],   // 플레어드라이브
  221: [{ kind: 'brn', chance: 50 }],   // 성스러운불꽃
  8: [{ kind: 'frz', chance: 15 }],   // 냉동펀치
  58: [{ kind: 'frz', chance: 15 }],   // 냉동빔
  59: [{ kind: 'frz', chance: 15 }],   // 눈보라
  181: [{ kind: 'frz', chance: 15 }],   // 눈싸라기
  84: [{ kind: 'par', chance: 10 }],   // 전기쇼크
  34: [{ kind: 'par', chance: 15 }],   // 누르기
  85: [{ kind: 'par', chance: 15 }],   // 10만볼트
  122: [{ kind: 'par', chance: 15 }],   // 핥기
  209: [{ kind: 'par', chance: 15 }],   // 스파크
  225: [{ kind: 'par', chance: 15 }],   // 용의숨결
  9: [{ kind: 'par', chance: 20 }],   // 번개펀치
  87: [{ kind: 'par', chance: 20 }],   // 번개
  395: [{ kind: 'par', chance: 20 }],   // 발경
  435: [{ kind: 'par', chance: 20 }],   // 방전
  340: [{ kind: 'par', chance: 30 }],   // 뛰어오르기
  192: [{ kind: 'par', chance: 100 }],   // 전자포
  342: [{ kind: 'psn', chance: 10 }],   // 포이즌테일
  40: [{ kind: 'psn', chance: 18 }],   // 독침
  124: [{ kind: 'psn', chance: 18 }],   // 오물공격
  188: [{ kind: 'psn', chance: 18 }],   // 오물폭탄
  41: [{ kind: 'psn', chance: 20 }],   // 더블니들
  123: [{ kind: 'psn', chance: 40 }],   // 스모그
  398: [{ kind: 'psn', chance: 40 }],   // 독찌르기
  440: [{ kind: 'psn', chance: 40 }],   // 크로스포이즌
  441: [{ kind: 'psn', chance: 40 }],   // 더스트슈트
  305: [{ kind: 'tox', chance: 30 }],   // 맹독엄니
  60: [{ kind: 'cnf', chance: 10 }],   // 환상빔
  93: [{ kind: 'cnf', chance: 10 }],   // 염동력
  324: [{ kind: 'cnf', chance: 10 }],   // 시그널빔
  431: [{ kind: 'cnf', chance: 10 }],   // 록클라임
  448: [{ kind: 'cnf', chance: 10 }],   // 수다
  146: [{ kind: 'cnf', chance: 30 }],   // 잼잼펀치
  352: [{ kind: 'cnf', chance: 30 }],   // 물의파동
  223: [{ kind: 'cnf', chance: 100 }],   // 폭발펀치
  125: [{ kind: 'flinch', chance: 15 }],   // 뼈다귀치기
  158: [{ kind: 'flinch', chance: 15 }],   // 필살앞니
  239: [{ kind: 'flinch', chance: 15 }],   // 회오리
  326: [{ kind: 'flinch', chance: 15 }],   // 신통력
  23: [{ kind: 'flinch', chance: 20 }],   // 짓밟기
  27: [{ kind: 'flinch', chance: 20 }],   // 돌려차기
  44: [{ kind: 'flinch', chance: 20 }],   // 물기
  302: [{ kind: 'flinch', chance: 20 }],   // 바늘팔
  29: [{ kind: 'flinch', chance: 25 }],   // 박치기
  143: [{ kind: 'flinch', chance: 25 }],   // 불새
  127: [{ kind: 'flinch', chance: 30 }],   // 폭포오르기
  157: [{ kind: 'flinch', chance: 30 }],   // 스톤샤워
  173: [{ kind: 'flinch', chance: 30 }],   // 코골기
  310: [{ kind: 'flinch', chance: 30 }],   // 놀래키기
  399: [{ kind: 'flinch', chance: 30 }],   // 악의파동
  403: [{ kind: 'flinch', chance: 30 }],   // 에어슬래시
  407: [{ kind: 'flinch', chance: 30 }],   // 드래곤다이브
  428: [{ kind: 'flinch', chance: 30 }],   // 사념의박치기
  442: [{ kind: 'flinch', chance: 30 }],   // 아이언헤드
  252: [{ kind: 'flinch', chance: 35 }],   // 속이기
  20: [{ kind: 'trap', chance: 10 }],   // 조이기
  83: [{ kind: 'trap', chance: 10 }],   // 회오리불꽃
  128: [{ kind: 'trap', chance: 10 }],   // 껍질끼우기
  250: [{ kind: 'trap', chance: 10 }],   // 바다회오리
  328: [{ kind: 'trap', chance: 10 }],   // 모래지옥
  463: [{ kind: 'trap', chance: 10 }],   // 마그마스톰
  // 두 가지를 따로 굴린다
  422: [{ kind: 'par', chance: 10 }, { kind: 'flinch', chance: 25 }],   // 번개엄니
  423: [{ kind: 'frz', chance: 15 }, { kind: 'flinch', chance: 25 }],   // 얼음엄니
  424: [{ kind: 'brn', chance: 25 }, { kind: 'flinch', chance: 25 }],   // 불꽃엄니
  // 셋 가운데 하나
  161: [{ any: ['par', 'brn', 'frz'], chance: 20 }],   // 트라이어택
  // 본가와 달리 원작에서는 상태이상이 없다
  344: [],   // 볼트태클
};
