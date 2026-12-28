// 기술 이펙트 (시험): 기술마다 연출을 정해 던전 화면에 그린다
// 그림: pixelfx (https://github.com/patch-gg/pixelfx, MIT, Copyright (c) 2026 Patch · Hugo Duprez). tools/build_fx.mjs가 시트로 뽑는다
// 시트는 처음 쓰일 때 받는다. 아직 못 받았으면 false를 돌려주고, 부르는 쪽이 예전 이펙트(점·고리)를 그린다
//
// 연출은 세 겹으로 정해진다 (뒤의 것이 앞의 것을 덮는다):
//   1. 자동: 범위(앞·원거리·주변) × 위력 단계(1 약 · 2 중 · 3 강) × 타입 색
//   2. 이름: 기술 이름에 든 말로 모양을 고른다 (클로 → 발톱 자국, 빔 → 광선 …)
//   3. 전용: SPECIAL 표에 적은 기술은 그 연출을 쓴다
'use strict';

const MoveFx = (() => {
  // ── 타입 색 (어두운 색 → 밝은 색). 그림의 밝기를 이 색으로 물들인다 ──
  const RAMP = [
    ['#2a2a30', '#6f7480', '#b4b9c4', '#e6e9ef', '#ffffff'],   // 노말
    ['#3a0c08', '#8a2414', '#d2502a', '#f59a5a', '#fff0dc'],   // 격투
    ['#1c2452', '#4a5cb0', '#8fa4ee', '#cfdcff', '#ffffff'],   // 비행
    ['#1a0624', '#5a1672', '#a03cc0', '#dc94f0', '#fbe6ff'],   // 독
    ['#2e1c08', '#7a4e18', '#c08c3a', '#ecc87a', '#fff4d6'],   // 땅
    ['#241c10', '#62502c', '#a08a52', '#d6c690', '#fbf4dc'],   // 바위
    ['#16240a', '#4a6a12', '#8fb41e', '#cfe868', '#f8ffd2'],   // 벌레
    ['#0d0618', '#3d1c6e', '#7a44c0', '#b98af0', '#f0e2ff'],   // 고스트
    ['#161c26', '#4a5870', '#8c9cb6', '#cbd6e6', '#ffffff'],   // 강철
    ['#3a0e08', '#a8200f', '#f2561d', '#ffb43a', '#fff3a6'],   // 불꽃
    ['#0a1630', '#1b4f96', '#3c98e0', '#8ed6f8', '#eafaff'],   // 물
    ['#0c2410', '#24682a', '#52a83e', '#a4e06a', '#f0ffd0'],   // 풀
    ['#3a2400', '#a06400', '#f0b000', '#ffe45a', '#fffbd2'],   // 전기
    ['#2e0822', '#901c6a', '#e84c9c', '#ff9cc8', '#ffe8f4'],   // 에스퍼
    ['#102040', '#2a64a8', '#62c0ee', '#b4f0ff', '#ffffff'],   // 얼음
    ['#0e0c3c', '#2c24a0', '#5a56f0', '#9ea8ff', '#e6ecff'],   // 드래곤
    ['#0a080c', '#2c2030', '#5c4a5a', '#9a8490', '#e2d6dc'],   // 악
    ['#3a1028', '#a03c70', '#e87cae', '#ffbcd8', '#fff0f8'],   // 페어리
  ];
  const T = { NORMAL: 1, FLYING: 3, POISON: 4, DARK: 17, GROUND: 5, ROCK: 6, GHOST: 8, FIRE: 10, WATER: 11, GRASS: 12, ELEC: 13, PSY: 14, ICE: 15, DRAGON: 16, FAIRY: 18 };

  // ── 연출 표 ──
  // 자리: charge 쓰는 쪽(쏘기 전) / proj 날아가는 덩어리 / jet 쓰는 쪽에서 과녁까지 뻗는 줄기 / hit·hit2 맞는 쪽 몸 / ground 맞는 쪽 발밑
  //       tile 범위 안의 칸마다(가까운 칸부터 퍼진다) / tileLine 쓰는 쪽에서 과녁까지의 칸마다 / self 쓰는 쪽 발밑
  //       back 맞는 쪽에서 쓰는 쪽으로 돌아오는 덩어리 (흡수 기술)
  // 값: ['시트', 크기, 색]. 색은 타입 번호(없으면 그 기술의 타입) 또는 'raw'(그림의 원래 색)
  //     tile은 시트 이름을 여러 개 적을 수 있다 (칸마다 하나씩 골라 쓴다). jet도 여러 개 적을 수 있다 (길이가 가장 가까운 것을 쓴다)
  // turn: 맞는 쪽 그림을 공격 방향으로 돌린다 / flash: 화면 번쩍임 / extra: 쓰는 동작을 늘리는 시간(ms)

  // 위력 단계별 기본 (1: 60 미만 · 2: 100 미만 · 3: 100 이상)
  const HIT = [null, ['h_pop1'], ['h_pop2'], ['h_pop3']];   // 날아온 기운이 터진다
  const TIER3 = { flash: 1 };
  const FLASH_PER_TURN = 1;   // 화면 전체 번쩍임은 한 턴에 이만큼까지 (던전이 begin 에 턴 번호를 줄 때)
  // 주변 기술이 칸마다 일으키는 것 (타입별. 없으면 퍼지는 고리). 던전 시점으로 직접 만든 한 칸짜리 그림들
  const QUAKE = [['quake1', 'quake2', 'quake3', 'quake4', 'quake5'], 1, 'raw'];   // 갈라지고 들썩이는 바닥
  const TILE_FX = { [T.GROUND]: QUAKE, [T.ROCK]: QUAKE, [T.WATER]: ['t_water'], [T.ICE]: ['t_ice'], [T.ELEC]: ['t_volt'], [T.FIRE]: ['t_fire'], [T.GRASS]: ['t_leaf'], [T.FLYING]: ['t_gust'], [T.POISON]: ['t_goo'] };
  // 날아가는 덩어리의 그림 (타입별. 없으면 기운 구슬)
  const SHOT = { [T.WATER]: 's_drop', [T.ROCK]: 's_rock', [T.GROUND]: 's_rock', [T.POISON]: 's_blob' };   // 풀은 이름에 잎·씨가 든 것만 잎으로 (에너지볼·흡수는 구슬)
  // 광선: 길이별 그림들. 과녁까지의 거리에 가장 가까운 것을 골라 쓴다
  const BEAM = ['b_30', 'b_60', 'b_100', 'b_150'];
  // 뿜는 줄기의 그림 (타입별. 없으면 광선): 불길과 물줄기. 광선처럼 길이별
  const FLAME = ['f_30', 'f_60', 'f_100', 'f_150'], WJET = ['w_30', 'w_60', 'w_100', 'w_150'], VOLT = ['v_30', 'v_60', 'v_100', 'v_150'];
  const JET = { [T.FIRE]: FLAME, [T.WATER]: WJET };

  // 이름에 든 말 → 모양. 앞에서부터 처음 맞는 것. only: 그 범위의 기술에만
  const WORDS = [
    { only: 'f', has: ['조이기', '김밥말이', '엉겨붙기', '휘감', '감기', '묶기'], hit: 'h_bind', size: [0.9, 1.05, 1.25] },                // 띠가 감겨 조인다
    { only: 'f', has: ['누르기', '짓밟기', '프레스', '발구르기', '해머', '봄버', '내려찍'], hit: 'h_press', size: [0.9, 1.05, 1.25] },   // 위에서 내리누른다
    { only: 'f', has: ['날개', '윙', '브레이브버드', '공중날기', '제비반환', '애크러뱃'], hit: 'h_wing', size: [0.9, 1.05, 1.25] },      // 날개로 휩쓴다
    { only: 'f', has: ['쪼기', '쪼아', '회전부리', '전격부리'], hit: 'h_stab', size: [0.7, 0.85, 1], turn: 1 },                                         // 부리로 쫀다
    { only: 'f', has: ['채찍', '휩', '테일', '꼬리'], hit: 'h_slash', size: [0.85, 1, 1.25] },                                           // 휘둘러 친다
    { only: 'f', has: ['할퀴', '클로', '손톱', '발톱'], hit: 'h_claw', size: [0.85, 1, 1.25] },
    { only: 'f', has: ['베어', '베기', '가르기', '자르기', '슬래시', '커터', '블레이드', '칼', '크로스포이즌', '시저'], hit: 'h_slash', size: [0.85, 1, 1.25] },
    { only: 'f', has: ['찌르기', '드릴', '뿔', '혼', '니들', '창', '일침'], hit: 'h_stab', size: [0.85, 1, 1.25], turn: 1 },
    { only: 'f', has: ['물기', '깨물', '엄니', '이빨', '송곳니', '앞니', '팽', '벌레먹기'], hit: 'h_bite', size: [0.9, 1, 1.25] },
    { only: 'f', has: ['펀치', '주먹', '촙', '손바닥', '뺨치기', '래리어트', '피스트'], hit: 'h_punch', size: [0.9, 1.05, 1.25], turn: 1 },   // 주먹
    { only: 'f', has: ['킥', '차기', '무릎', '발꿈치'], hit: 'h_kick', size: [0.9, 1.05, 1.25], turn: 1 },                                  // 발차기
    { only: 'f', has: ['핥'], hit: 'h_lick', size: [1, 1.1, 1.25] },                                                                       // 혀
    { only: 'f', has: ['눈사태'], fall: 1 },                                                                                                // 위에서 쏟아진다
    { only: 'f', has: ['전광석화', '신속', '돌진', '태클', '박치기', '제트', '마하', '불릿', '차지', '드라이브', '볼트', '임팩트', '러시', '다이브', '스파크', '바퀴', '구르기', '스핀', '기습', '야습', '턴', '헤드', '슬라이더', '액셀', '악셀', '덤벼들기', '달려들기'], hit: 'h_dash', size: [0.9, 1.05, 1.3], turn: 1 },   // 달려와 들이받는다
    { only: 'p', has: ['떨구기', '떨어뜨리기', '성군', '운석', '유성', '소원'], fall: 1 },
    { only: 'r', has: ['성군', '운석', '유성'], fall: 1 },                                                                                   // 과녁마다 하나씩 떨어진다                                                   // 하늘에서 떨어진다
    { only: 'p', has: ['빔', '광선', '레이저', '캐논', '포효'], beam: 'beam' },
    { only: 'p', has: ['방사', '펌프', '대포', '숨결', '브레스', '분사'], beam: 'jet' },
    { only: 'p', has: ['바람', '폭풍', '에어로', '회오리', '선풍'], proj: 's_gust' },                                                    // 바람이 굴러간다
    { only: 'p', has: ['보이스', '노래', '소란', '수다', '코골기', '송', '음파', '바크', '노이즈', '에코'], proj: 's_sound' },           // 소리가 퍼져 간다
    { only: 'p', has: ['침', '니들', '바늘', '가시', '화살', '애로', '수리검'], proj: 's_needle' },
    { only: 'p', has: ['스톤', '바위', '암석', '록', '돌떨', '뼈', '본', '젬', '에지'], proj: 's_rock' },
    { only: 'p', has: ['자르기', '슬래시', '커터', '에어', '칼', '블레이드', '참'], proj: 's_crescent' },
    { only: 'p', has: ['스타', '별', '샤인'], proj: 's_star' },
    { only: 'p', has: ['잎', '리프', '씨기관총', '씨폭탄', '시드플레어'], proj: 's_leaf' },
    { only: 'r', has: ['바람', '회오리', '폭풍'], tile: 't_gust' },
    { only: 'r', has: ['잎'], tile: 't_leaf' },
  ];

  // 이름으로는 가를 수 없는 앞 기술: 기술 번호 → 타격 그림 (설명을 보고 하나씩 정했다). 크기는 위력 단계를 따른다
  // 값이 객체면 hit2(겹쳐 나오는 두 번째 타격)·ground(발밑)도 준다
  const ONE = {
    1: 'h_slash', 21: 'h_slash', 458: 'h_slash', 869: 'h_slash',                                    // 막치기·힘껏치기·더블어택(꼬리·손으로 후려친다), 도각참
    11: 'h_pinch', 252: 'h_pinch', 544: 'h_pinch',                                                   // 찝기, 속이기(손뼉), 기어소서(양쪽에서 문다)
    37: 'h_flurry', 200: 'h_flurry', 263: 'h_flurry', 370: 'h_flurry', 387: 'h_flurry', 583: 'h_flurry', 681: 'h_flurry', 808: 'h_flurry', 915: 'h_flurry',   // 난동부리기·역린·객기·인파이트·비장의무기·치근거리기·기어오르기·분풀이·열불내기: 마구 때린다
    80: 'h_petal',                                                                                   // 꽃잎댄스
    91: 'h_dig',                                                                                     // 구멍파기: 발밑에서 솟는다
    291: { hit: 'h_hit2', ground: ['x_geyser', 0.8] },                                               // 다이빙: 물속에서 솟구친다
    127: { hit: 'h_dash', ground: ['x_geyser', 0.7] }, 710: { hit: 'h_dash', ground: ['x_geyser', 0.55] },   // 폭포오르기, 아쿠아브레이크
    168: 'h_grab', 282: 'h_grab', 343: 'h_grab',                                                     // 도둑질, 탁쳐서떨구기, 탐내다
    233: 'h_throw', 480: 'h_throw', 492: 'h_throw', 509: 'h_throw',                                  // 받아던지기, 업어후리기, 속임수, 배대뒤치기
    249: 'h_chop', 280: 'h_chop', 372: 'h_chop',                                                     // 바위깨기, 깨뜨리다, 승부굳히기
    310: 'h_scare',                                                                                  // 놀래키기
    577: 'h_heart',                                                                                  // 드레인키스
    609: 'h_zap', 716: { hit: 'h_dash', hit2: 'h_zap' }, 892: { hit: 'h_dash', hit2: 'h_zap' },      // 볼부비부비, 찌리리따끔따끔, 전광쌍격
    70: 'h_punch', 228: 'h_punch', 276: 'h_punch', 279: 'h_punch', 371: 'h_punch', 514: 'h_punch', 894: 'h_punch', 918: 'h_punch',   // 괴력·따라가때리기·엄청난힘·리벤지·보복·원수갚기·앙갚음·기선제압
    340: 'h_press',                                                                                  // 뛰어오르기: 위에서 내리찍는다
    141: 'h_bite', 746: 'h_bite',                                                                    // 흡혈, 물고버티기
    677: 'h_bind',                                                                                   // 앵커샷
    395: 'h_psy', 789: 'h_psy',                                                                      // 발경(충격파), 소울크래시
    872: 'h_kick',                                                                                   // 아쿠아스텝
    431: 'h_dash', 660: 'h_dash', 667: 'h_dash', 806: 'h_dash', 838: 'h_dash', 862: 'h_dash', 873: 'h_dash', 885: 'h_dash',   // 록클라임·만나자마자·10만마력·엄습하는일격·들이받기·대검돌격·레이징불·개척하기
  };
  const TURN = new Set(['h_dash', 'h_punch', 'h_kick', 'h_stab']);   // 공격 방향으로 돌려 그리는 타격

  // 전용 연출 (기술 번호 → 자동으로 정한 것 위에 덮어쓴다. null은 그 자리를 비운다)
  const NOVA = ['x_nova'], LIGHT = ['x_light'];   // 몸에서 터져 나오는 기운 · 하늘에서 내리꽂히는 빛기둥
  const SPECIAL = {
    87: { proj: null, jet: null, charge: null, hit: null, ground: ['x_bolt'], flash: 1, extra: 0 },   // 번개: 하늘에서 떨어진다
    89: { self: ['quake_core', 1, 'raw'], tile: QUAKE, hit: ['h_pop1'] },   // 지진 (직접 만든 그림): 발밑에서 충격파가 퍼지고, 가까운 칸부터 바닥이 갈라지며 들썩인다
    63: { charge: ['h_charge', 1.0], jet: [BEAM, 1.5], hit: ['h_pop3', 1.2], flash: 1, extra: 240 },   // 파괴광선: 힘을 모아 굵은 광선
    126: { charge: null, extra: 0, proj: ['s_orb', 1.4], hit: null, ground: ['x_pillar', 1, 'raw'] }, // 불대문자: 맞은 자리에 불기둥
    56: { charge: null, extra: 0, jet: [WJET, 1.5], hit: null, ground: ['x_geyser'] },                    // 하이드로펌프: 굵은 물줄기, 맞은 자리에서 물이 솟는다
    153: { tile: ['t_blast', 1, 'raw'], self: ['x_boom', 1.3, 'raw'], hit: ['h_pop2', 1, T.FIRE], flash: 1 },   // 대폭발
    120: { tile: ['t_blast', 1, 'raw'], self: ['x_boom', 1.1, 'raw'], hit: ['h_pop2', 1, T.FIRE], flash: 1 }, // 자폭
    // ── 전용기 ──
    459: { charge: ['h_charge', 1.2], jet: [BEAM, 1.6], hit: ['x_timestop', 1.2], flash: 1, extra: 260 },   // 시간의포효 (디아루가): 맞은 자리에서 시계가 멈춘다
    460: { proj: null, jet: null, charge: null, extra: 0, hit: ['x_cut2', 1, T.PSY], hit2: null, flash: 1 },   // 공간절단 (펄기아): 공간을 두 번 가른다
    463: { charge: null, extra: 0, proj: ['s_orb', 1.2], hit: null, ground: ['x_tornado', 1, 'raw'] },            // 마그마스톰 (히드런): 불 소용돌이에 가둔다
    467: { hit: ['h_pop2'], ground: ['x_tendrils', 1.4] },                                  // 섀도다이브 (기라티나): 그림자가 솟아 덮친다
    338: { proj: null, jet: null, charge: null, extra: 0, hit: ['h_pop2'], ground: ['x_roots', 1.6], tileLine: ['x_roots', 1] },   // 하드플랜트: 뿌리가 땅을 따라 뻗어 간다
    307: { charge: ['h_charge', 1.0], proj: ['s_orb', 1.5], hit: ['h_pop3', 1.2], ground: ['x_pillar', 1.2, 'raw'], flash: 1, extra: 220 },   // 블라스트번
    // ── 한두 포켓몬만 배우는 기술들 (설명을 보고 하나씩 정했다) ──
    // 전설의 범위기: 몸에서 기운이 터져 나오고(x_nova) 범위에 타입에 맞는 것이 깔린다
    177: { self: NOVA, tile: ['t_gust'] },                                                    // 에어로블라스트 (루기아)
    221: { self: NOVA, tile: ['t_fire'], ground: ['x_pillar', 0.8, 'raw'] },                  // 성스러운불꽃 (칠색조)
    295: { self: NOVA, hit: ['h_psy', 1.2] }, 296: { self: NOVA, tile: ['t_bubble'], hit: ['h_psy', 1.2] },   // 러스터퍼지, 미스트볼
    353: { tile: null, hit: null, ground: LIGHT },                                            // 파멸의소원 (지라치): 빛의 다발이 내리꽂힌다
    449: { self: NOVA, hit: null, ground: LIGHT },                                            // 심판의뭉치 (아르세우스)
    462: { tile: null, hit: ['h_pinch', 1.6] },                                               // 묵사발 (레지기가스): 꽉 쥔다
    465: { self: NOVA, tile: ['t_leaf'], hit: ['h_bloom', 1.2] },                             // 시드플레어 (쉐이미)
    540: { self: NOVA, hit: ['h_psy', 1.4] },                                                 // 사이코브레이크 (뮤츠)
    545: { self: ['x_boom', 1, 'raw'], tile: ['t_fire'] },                                    // 화염탄 (비크티니)
    546: { self: NOVA, hit: null, ground: LIGHT },                                            // 테크노버스터 (게노세크트)
    547: { tile: ['t_note'] }, 691: { self: NOVA, tile: ['t_note'] },                         // 옛노래 (메로엣타), 스케일노이즈 (짜랑고우거)
    548: { tile: null, hit: ['x_cut2', 0.8] }, 781: { tile: null, hit: ['x_cut2', 1.1] }, 845: { tile: null, hit: ['x_cut2', 0.9] },   // 신비의칼, 거수참, 비검천중파: 크게 가른다
    549: { self: NOVA, tile: ['t_ice'] },                                                     // 얼어붙은세계 (큐레무)
    550: { self: NOVA, tile: ['t_volt'], hit: null, ground: ['x_bolt'] },                     // 뇌격 (제크로무)
    551: { self: [NOVA[0], 1, T.ICE], tile: ['t_fire', 1, T.ICE], hit: null, ground: ['x_pillar', 0.9, T.ICE] },   // 푸른불꽃 (레시라무): 파란 불
    557: { self: ['x_boom', 1.2, 'raw'], tile: ['t_fire'], hit: ['h_dash', 1.4], turn: 1 },   // V제너레이트 (비크티니)
    558: { tile: ['t_fire'], hit: null, ground: ['x_pillar', 1.1, 'raw'] },                   // 크로스플레임
    559: { tile: ['t_volt'], hit: null, ground: ['x_bolt'] },                                 // 크로스썬더
    591: { self: NOVA, tile: ['t_ice', 1, T.FAIRY] },                                         // 다이아스톰 (디안시)
    592: { self: NOVA, tile: ['t_bubble'], hit: null, ground: ['x_geyser', 0.8] },            // 스팀버스트 (볼케니온)
    593: { tile: null, hit: ['h_portal', 1.3] },                                              // 이차원홀 (후파)
    613: { self: [NOVA[0], 1, T.DARK], tile: null, hit: ['h_wing', 1.4, T.DARK] },            // 데스윙 (이벨타르)
    618: { self: NOVA, tile: ['t_water'], hit: null, ground: LIGHT },                         // 근원의파동 (가이오가)
    619: { tile: QUAKE, hit: null, ground: ['x_pillar', 0.9, T.GROUND] },                     // 단애의칼 (그란돈): 대지에서 칼날 같은 기둥이 솟는다
    620: { self: NOVA, tile: null, hit: null, ground: ['x_fall', 1.3] },                      // 화룡점정 (레쿠쟈): 하늘에서 내리꽂힌다
    713: { self: NOVA, tile: null, hit: null, ground: ['x_fall', 1.3] },                      // 메테오드라이브 (솔가레오)
    664: { tile: ['t_bubble'] },                                                              // 물거품아리아 (누리레느): 비눗방울
    704: { self: ['x_boom', 1.1, 'raw'], tile: ['t_blast', 1, 'raw'] }, 720: { self: ['x_boom', 1.2, 'raw'], tile: ['t_blast', 1, 'raw'] },   // 트랩셸, 깜짝헤드
    705: { self: NOVA, hit: ['h_bloom', 1.2], ground: LIGHT },                                // 플뢰르캐논 (마기아나)
    711: { self: NOVA, hit: null, ground: LIGHT }, 714: { self: NOVA, hit: null, ground: LIGHT }, 722: { self: NOVA, hit: null, ground: LIGHT }, 744: { self: NOVA, hit: null, ground: LIGHT }, 795: { self: NOVA, hit: null, ground: ['x_light', 1.3] },   // 프리즘레이저, 섀도레이, 포톤가이저, 다이맥스포, 무한다이빔
    712: { tile: null, hit: ['h_grab', 1.2], ground: ['x_tendrils', 1.2] },                   // 섀도스틸 (마샤도)
    718: { self: NOVA, tile: null, hit: ['h_claw', 1.5] },                                    // 멀티어택 (실버디)
    721: { tile: ['t_volt'], hit: ['h_punch', 1.4], turn: 1 }, 742: { tile: null, hit: ['h_punch', 1.4], turn: 1 }, 817: { tile: null, hit: ['h_punch', 1.5], turn: 1 },   // 플라스마피스트, 더블펀처, 암흑강타
    782: { tile: null, hit: ['h_dash', 1.6], turn: 1 }, 859: { tile: null, hit: ['h_dash', 1.5], turn: 1 }, 878: { tile: null, hit: ['h_dash', 1.6], turn: 1 },   // 거수탄, 휠스핀, 엑셀브레이크
    786: { tile: ['t_note'], hit: ['h_zap', 1.2] },                                           // 오버드라이브 (스트린더)
    818: { tile: null, hit: ['h_punch', 1], turn: 1, ground: ['x_geyser', 0.5] },             // 수류연타 (우라오스)
    819: { tile: null, hit: ['h_cage', 1.2], hit2: ['h_zap', 1] },                            // 썬더프리즌 (레지에레키): 전기 우리
    820: { self: [NOVA[0], 1.2] }, 832: { self: NOVA, hit: ['h_psy', 1.1] }, 877: { self: NOVA, hit: null, ground: ['x_tendrils', 1.3] },   // 드래곤에너지, 신비의힘, 카타스트로피
    821: { tile: null, hit: ['h_psy', 1.2], ground: ['t_ice'] },                              // 얼어붙는시선 (가라르 프리져)
    822: { tile: ['t_fire', 1, T.DARK] },                                                     // 타오르는분노 (가라르 파이어): 검은 불
    823: { tile: null, hit: ['h_kick', 1.4], turn: 1, hit2: ['h_zap', 1] },                   // 천둥차기 (가라르 썬더)
    824: { tile: ['t_ice'], hit: null, ground: ['x_fall', 1.1] },                             // 블리자드랜스
    825: { tile: ['t_pulse'], hit: null, ground: ['x_tendrils', 1.2] },                       // 아스트랄비트
    830: { tile: QUAKE, hit: ['h_chop', 1.2] },                                               // 암석액스 (사마자르)
    831: { tile: ['t_gust'], hit: ['h_heart', 1.1] },                                         // 봄의폭풍 (러브로스)
    847: { tile: ['t_gust'], hit: null, ground: ['x_bolt', 0.8] },                            // 번개폭풍 (볼트로스)
    874: { tile: ['t_coin'] },                                                                // 골드러시 (타부자고): 동전이 쏟아진다
    906: { self: NOVA, tile: ['t_ice', 1, T.NORMAL], hit: null, ground: LIGHT },              // 테라클러스터 (테라파고스)
    // 날아가는 것이 따로 있는 기술
    6: { proj: ['s_coin'] },                                                                  // 고양이돈받기
    155: { proj: ['s_bone', 1.1], back: ['s_bone', 1.1] }, 708: { proj: ['s_bone', 1.2] },    // 뼈다귀부메랑(돌아온다), 섀도본
    190: { jet: null, proj: ['s_blob', 1, T.DARK], hit: ['h_splat', 1, T.DARK] },             // 대포무노포: 먹물
    439: { proj: ['s_rock', 2.2] },                                                           // 암석포: 거대한 바위
    448: { proj: ['s_note', 1.1] }, 871: { proj: ['s_note', 1.2] },                           // 수다, 플레어송
    454: { proj: ['s_needle', 1.1] },                                                         // 공격지령: 부하들이 쏜다
    536: { proj: ['s_leaf', 1.1], hit: ['h_petal', 1.1] },                                    // 그래스믹서
    552: { proj: null, hit: ['h_petal', 1.3] }, 686: { proj: null, hit: ['h_petal', 1.3] },   // 불꽃춤, 잠재댄스: 춤추듯 휘돈다
    553: { proj: ['s_orb', 1.7], hit2: ['h_zap', 1.2] },                                      // 프리즈볼트
    554: { proj: null, jet: [FLAME, 1.3, T.ICE] },                                            // 콜드플레어: 얼어붙는 불길
    594: { proj: ['s_shuriken', 0.9] }, 783: { jet: null, proj: ['s_shuriken', 1.5] },        // 물수리검, 오라휠
    662: { proj: ['s_needle', 1.2], ground: ['x_tendrils', 0.9] },                            // 그림자꿰매기
    682: { proj: null, self: ['x_boom', 0.9, 'raw'], hit: null, ground: ['x_pillar', 1, 'raw'] },   // 불사르기
    745: { proj: ['s_needle', 1.2] },                                                         // 노려맞히기
    778: { proj: null, hit: ['h_pop2'], ground: ['x_roots', 1.4], tileLine: ['x_roots', 0.9] },     // 드럼어택: 뿌리가 뻗어 간다
    780: { proj: ['s_orb', 1.8] },                                                            // 화염볼
    787: { proj: ['s_blob'], hit: ['h_splat', 1.1] }, 903: { proj: ['s_blob', 1, T.GROUND], hit: ['h_splat', 1.1, T.GROUND] },   // 사과산, 시럽봄
    788: { proj: null, charge: null, hit: null, ground: ['x_fall', 1] },                      // G의힘: 사과가 떨어진다
    790: { proj: ['s_gust', 1.1] },                                                           // 원더스팀
    835: { proj: null, jet: [BEAM, 1.6] },                                                    // 클로로블라스트
    836: { proj: null, charge: null, extra: 0, hit: null, ground: ['x_fall', 1.3] },          // 빙산바람: 얼음덩이가 떨어진다
    841: { proj: ['s_wisp', 1.1] }, 844: { proj: ['s_wisp', 1.2] }, 854: { proj: ['s_wisp', 1] },   // 천추지한, 백귀야행, 성묘: 도깨비불
    864: { proj: ['s_rock', 0.9, T.ICE] },                                                    // 소금절이
    870: { proj: ['s_flower', 1.1], hit: ['h_bloom', 1.1] },                                  // 트릭플라워 (마스카나): 꽃다발
    876: { proj: null, jet: [WJET, 1.2] }, 902: { proj: null, jet: [WJET, 1, T.GRASS] },      // 하이드로스팀, 휘적휘적포
    893: { proj: null, charge: null, extra: 0, hit: ['h_press', 1.7] },      // 거대해머 (두드리짱)
    901: { proj: ['s_orb', 2.2, T.FIRE], hit: ['h_pop3', 1.3, T.FIRE] },                      // 블러드문: 붉은 달
    // 앞 기술
    754: { hit: ['h_stab', 1], turn: 1, hit2: ['h_zap', 1] },                                 // 전격부리
    857: { hit: ['h_punch', 1], turn: 1, ground: ['x_geyser', 0.5] },                         // 제트펀치
    860: { hit: ['h_flurry', 1] },                                                            // 찍찍베기
    308: { charge: ['h_charge', 1.0], proj: null, jet: [WJET, 1.8], hit: ['h_pop3', 1.2], ground: ['x_geyser', 1.2], flash: 1, extra: 220 },   // 하이드로캐논
  };

  // ── 변화 기술: 효과(능력 오르내림·상태 이상·회복)로 연출을 정한다 ──
  const STAT_TINT = { 2: T.FIRE, 3: T.WATER, 4: T.PSY, 5: T.GRASS, 6: T.ELEC };   // 공격 빨강, 방어 파랑, 특공 보라, 특방 초록, 스피드 노랑 (명중·회피는 흰색)
  const AIL_FX = { 1: ['st_par', 1, T.ELEC], 2: ['st_slp', 1, T.NORMAL], 4: ['st_brn', 1, 'raw'], 5: ['st_psn', 1, T.POISON], 6: ['st_cnf', 1, T.ELEC] };
  // 주변에 거는 변화 기술: 쓰는 쪽에서 범위 끝까지 퍼진다. 소리는 물결과 음표, 가루·가스·실은 알갱이, 그 밖은 기운의 고리
  const CRY = ['소리', '울음', '노래', '짖', '음파', '보이스'], POWDER = new Set([T.POISON, T.GRASS, 7]);
  function status(mv) {
    const d = { status: 1 }, sc = mv.sc && mv.sc[0];
    const arrow = sc && [(sc[1] > 0 ? 'st_up' : 'st_down') + (Math.abs(sc[1]) > 1 ? 2 : 1), 1, STAT_TINT[sc[0]] || T.NORMAL];
    if (mv.r === 's' || (sc && sc[1] > 0)) d.aura = sc && sc[1] > 0 ? arrow : mv.h ? ['st_heal', 1, T.GRASS] : null;   // 자신(과 같은 편)에게
    else d.ground = mv.ail ? AIL_FX[mv.ail] : arrow;                                                                 // 상대의 몸에
    if (mv.r === 'r') d.self = [CRY.some(s => mv.n.includes(s)) ? 'x_cry' : POWDER.has(mv.t) ? 'x_powder' : 'x_wave'];
    return d.aura || d.ground ? d : null;
  }

  // ── 기술 하나의 연출을 정한다 ──
  const SLOTS = ['aura', 'charge', 'proj', 'jet', 'hit', 'hit2', 'ground', 'tile', 'tileLine', 'self', 'back'];
  const plans = {};
  function plan(mid) {
    if (mid in plans) return plans[mid];
    const mv = typeof DATA !== 'undefined' && DATA.moves[mid], sp = SPECIAL[mid];
    let d = null;
    if (mv && mv.p) {
      const tier = sp || mv.p >= 100 ? 3 : mv.p < 60 ? 1 : 2,   // 전용 연출이 있는 기술은 위력이 낮아도 고위력기처럼 크게
        w = WORDS.find(w => w.only === mv.r && w.has.some(s => mv.n.includes(s)));
      d = { tier, ...(tier === 3 ? TIER3 : {}) };
      if (mv.r === 'f') {
        d.hit = w && w.hit ? [w.hit, w.size[tier - 1]] : ['h_hit' + tier, [1.15, 1.1, 1.1][tier - 1]];   // 몸으로 치는 타격: 세기별 그림
        if (w && w.turn) d.turn = 1;
      } else if (mv.r === 'p') {
        const beam = w && w.beam ? (w.beam === 'jet' && JET[mv.t]) || BEAM : !w && mv.t === T.ELEC ? VOLT : null;   // 이름으로 못 가른 전기 기술: 전격이 과녁까지 이어진다
        d.hit = HIT[tier];
        if (beam) d.jet = [beam, (beam === WJET ? [0.95, 1.1, 1.3] : [0.7, 0.9, 1.2])[tier - 1]];
        else if (!w && mv.t === T.PSY) d.hit = ['h_psy', [0.85, 1, 1.25][tier - 1]];                                   // 이름으로 못 가른 에스퍼 기술: 날아가는 것 없이 과녁을 직접 조인다
        else d.proj = [w && w.proj || SHOT[mv.t] || 's_orb', [0.8, 1, 1.35][tier - 1]];
        if (d.proj && d.proj[0] === 's_blob') d.hit = ['h_splat', [0.9, 1.05, 1.25][tier - 1]];                         // 끈적한 덩어리는 터져 흘러내린다
        if (tier === 3) { d.charge = ['h_charge', 0.9]; d.extra = 180; }
      } else if (mv.r === 'r') {
        d.tile = w && w.tile ? [w.tile] : TILE_FX[mv.t] || ['t_pulse'];
        d.hit = HIT[tier];
      } else d = null;
      const one = d && mv.r === 'f' && ONE[mid];
      if (one) {
        const o = typeof one === 'string' ? { hit: one } : one;
        d.hit = [o.hit, /^h_hit/.test(o.hit) ? 1.1 : [0.9, 1.05, 1.25][tier - 1]]; d.turn = TURN.has(o.hit) ? 1 : 0;
        if (o.hit2) d.hit2 = [o.hit2, 1];
        if (o.ground) d.ground = o.ground;
      }
      if (d && w && w.fall) { d.proj = d.jet = d.charge = d.hit = d.tile = null; d.extra = 0; d.ground = ['x_fall', [0.85, 1, 1.2][tier - 1]]; }   // 떨어지는 기술: 날아가는 것 없이 과녁 위로 떨어진다
      if (d && mv.dr > 0) d.back = ['s_orb', 0.6];   // 흡수 기술: 빼앗은 기운이 돌아온다
    }
    else if (mv) d = status(mv);
    if (sp) {
      d = { ...(d || {}), ...sp, special: 1 };
      const up = mv && mv.p ? (mv.p < 60 ? 1.3 : mv.p < 100 ? 1.15 : 1) : 1;   // 표에 적은 크기도 위력이 낮은 만큼 키운다
      if (up > 1) for (const k of ['proj', 'hit', 'hit2', 'ground']) if (sp[k]) d[k] = [sp[k][0], (sp[k][1] ?? 1) * up, sp[k][2]];
    }
    if (d) {
      d.tint = mv ? mv.t : 1;
      for (const k of SLOTS) d[k] = d[k] ? { name: d[k][0], scale: d[k][1] ?? 1, tint: d[k][2] === 'raw' ? 0 : d[k][2] || d.tint } : null;
    }
    return plans[mid] = d;
  }

  // ── 시트: 받아 오기와 물들이기 ──
  const sheets = {};
  function sheet(name) {
    if (!sheets[name]) {
      const img = new Image(), s = sheets[name] = { img, ok: false, tinted: {} };
      img.onload = () => { s.ok = true; };
      img.src = GFX_BASE + 'fx/' + name + '.png';
    }
    return sheets[name];
  }
  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const LUT = RAMP.map(r => {   // 밝기 0~255 → 그 타입의 색
    const c = r.map(rgb), out = new Uint8Array(256 * 3);
    for (let i = 0; i < 256; i++) { const p = i / 255 * (c.length - 1), a = Math.min(c.length - 2, p | 0), k = p - a; for (let j = 0; j < 3; j++) out[i * 3 + j] = c[a][j] + (c[a + 1][j] - c[a][j]) * k; }
    return out;
  });
  // 타입 색으로 물들인 시트 (한 번 만들어 두고 다시 쓴다). tint 0: 원래 그림
  function image(name, tint) {
    const s = sheet(name); if (!tint) return s.img;
    if (!s.tinted[tint]) {
      const cv = document.createElement('canvas'); cv.width = s.img.width; cv.height = s.img.height;
      const g = cv.getContext('2d'); g.drawImage(s.img, 0, 0);
      try {
        const im = g.getImageData(0, 0, cv.width, cv.height), d = im.data, lut = LUT[tint - 1];
        for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const l = Math.max(d[i], d[i + 1], d[i + 2]) * 3; d[i] = lut[l]; d[i + 1] = lut[l + 1]; d[i + 2] = lut[l + 2]; }
        g.putImageData(im, 0, 0);
      } catch (e) { /* 그림을 읽을 수 없으면 원래 색 그대로 */ }
      s.tinted[tint] = cv;
    }
    return s.tinted[tint];
  }
  // 그 기술의 그림을 모두 받았으면 연출, 아니면 null (받기는 시작해 둔다)
  // 설정 → 화면의 '기술 이펙트'를 끄면 예전의 점·고리만 나온다
  const on = () => typeof Game === 'undefined' || !Game.save || Game.save.settings.moveFx !== false;
  // 던전에 들어갈 때 그림을 미리 받아 둔다 (처음 쓰는 기술도 바로 연출이 나오게). 한꺼번에 몰리지 않게 조금씩
  let preloaded = false;
  function preload() {
    if (preloaded || !on() || typeof FX_SHEETS === 'undefined') return;
    preloaded = true;
    const names = Object.keys(FX_SHEETS);
    (function next(i) { for (const n of names.slice(i, i + 8)) sheet(n); if (i + 8 < names.length) setTimeout(next, 120, i + 8); })(0);
  }
  function ready(mid) {
    const d = on() && plan(mid); if (!d || typeof FX_SHEETS === 'undefined') return null;
    let ok = true;
    for (const k of SLOTS) if (d[k]) for (const n of [].concat(d[k].name)) if (!FX_SHEETS[n] || !sheet(n).ok) ok = false;
    return ok ? d : null;
  }
  // 쓰는 동작을 늘리는 시간 (ms): 힘을 모으는 기술
  const extra = mid => { const d = ready(mid); return d && d.extra || 0; };

  const BODY = -4, FEET = 6;   // 칸 가운데에서 몸·발밑까지 (px)
  const FLAT = new Set(['x_cry', 'x_wave', 'x_powder']);   // 위에서 본 그림: 발밑이 아니라 칸 가운데에 놓는다
  const RISE = 10;            // 범위 기술의 그림이 범위 위쪽으로 넘어가도 되는 높이 (px)
  const MOUTH = 0.35;         // 줄기가 나오는 자리: 쓰는 쪽에서 이만큼 앞 (칸)
  // 맞는 순간이 그림의 처음이 아닌 것들: 그만큼 일찍 시작해 맞는 순간을 맞춘다 (ms)
  const LEAD = { x_fall: 160, h_dash: 80, h_punch: 70, h_kick: 90, h_press: 100, h_bite: 100, h_pinch: 80, h_throw: 160, h_chop: 50, h_dig: 30, h_scare: 60 };
  const HIT2 = 60;   // 겹쳐 나오는 두 번째 타격이 늦게 나오는 시간 (ms)
  const one = (p, x, y, dy, at, sp, more) => {
    const m = FX_SHEETS[p.name];
    return { kind: 'sheet', name: p.name, tint: p.tint, scale: p.scale, x, y, dy, at: at - (LEAD[p.name] || 0) * sp, dur: m.n * m.ms * sp, ms: m.ms * sp, ...more };
  };

  // 쏘는 연출 (직선 기술): 덩어리가 실제로 닿는 칸까지 날아가거나 줄기가 거기까지 뻗는다. 연출이 있으면 true
  // at: 쓰는 동작이 시작하는 때, dur: 거기서 맞을 때까지. 덩어리는 그동안 날아가고, 줄기는 맞기 조금 전부터 맞은 뒤까지 뻗어 있다
  // heard: 쓰는 쪽이 화면에 보이는가 (안 보이면 소리를 넣지 않는다. js/movesfx.js)
  // 기술을 한 번 쓸 때마다의 번호. 던전이 기술을 쓰기 시작할 때 begin 으로 받고, 그 뒤 shoot·hit 이 넣는 이펙트에 붙는다 (again 이 그 기술의 것만 되풀이하게)
  // turn: 던전의 턴 번호. 주면 번쩍임을 한 턴에 FLASH_PER_TURN 번까지로 묶는다 (주지 않으면 전처럼 쓸 때마다)
  let useNo = 0, turnNo, flashed = { list: null, turn: null, n: 0 };
  const begin = turn => { turnNo = turn; return ++useNo; };
  function mayFlash(list) {
    if (turnNo == null) return true;
    if (flashed.list !== list || flashed.turn !== turnNo) flashed = { list, turn: turnNo, n: 0 };
    if (flashed.n >= FLASH_PER_TURN) return false;
    flashed.n++; return true;
  }
  const stamp = (list, from) => { for (let i = from; i < list.length; i++) list[i].use = useNo; };
  function shoot(list, mid, user, ex, ey, at, dur, sp, heard = true) {
    const d = ready(mid); if (!d) return false;
    const n0 = list.length;
    const rot = Math.atan2(ey - user.y, ex - user.x), dist = Math.hypot(ex - user.x, ey - user.y) * TILE;
    if (d.charge) { const m = FX_SHEETS[d.charge.name]; list.push({ kind: 'sheet', name: d.charge.name, tint: d.charge.tint, scale: d.charge.scale, x: user.x, y: user.y, dy: BODY, at, dur: dur * 0.75, ms: m.ms * sp, loop: true, fade: true }); }
    const late = d.charge ? 0.6 : 0, from = Math.max(0.4, late);   // 힘을 모으는 기술은 모은 뒤에 쏜다. from: 줄기가 나오는 때
    if (heard) MoveSfx.shoot(list, d, { charge: at, proj: at + dur * late, jet: at + dur * from }, sp);
    if (d.proj) list.push({ kind: 'sheet', name: d.proj.name, tint: d.proj.tint, scale: d.proj.scale, x: user.x, y: user.y, x1: ex, y1: ey, dy: BODY, at: at + dur * late, dur: dur * (1 - late), rot, ms: FX_SHEETS[d.proj.name].ms * sp, loop: true, shot: true });
    if (d.jet) {
      const len = Math.max(8, dist - MOUTH * TILE);   // 과녁까지의 거리 그대로 뻗는다
      const name = [].concat(d.jet.name).reduce((a, b) => Math.abs(FX_SHEETS[b].w - FX_SHEETS[b].ax - len) < Math.abs(FX_SHEETS[a].w - FX_SHEETS[a].ax - len) ? b : a), m = FX_SHEETS[name];   // 길이가 가장 가까운 그림
      list.push({ kind: 'sheet', name, tint: d.jet.tint, scale: d.jet.scale, sx: len / (m.w - m.ax), x: user.x + Math.cos(rot) * MOUTH, y: user.y + Math.sin(rot) * MOUTH, dy: BODY, at: at + dur * from, dur: dur * (1 - from) + 260 * sp, rot, ms: m.ms * sp, loop: true, fade: true });
    }
    stamp(list, n0);
    return true;
  }
  // 맞는 연출: 과녁마다 몸·발밑에. 주변 기술은 tiles(범위 안의 칸 [x, y, 거리])마다 가까운 칸부터. 연출이 있으면 true
  function hit(list, mid, user, targets, at, sp, tiles) {
    const d = ready(mid); if (!d) return false;
    const n0 = list.length;
    const clip = tiles ? [...tiles, [user.x, user.y, 0]] : null;   // 잘라 낼 범위: 닿는 칸들과 쓰는 쪽의 칸
    let tileAt = null;
    if (d.self) list.push(one(d.self, user.x, user.y, FLAT.has(d.self.name) ? 0 : FEET, at, sp, clip ? { clip } : null));
    if (d.tile && tiles) for (const [x, y, n] of tiles) {   // 가까운 칸부터 퍼진다. 칸마다 때·좌우(여러 그림이면 그림도)를 달리해 줄 맞춘 느낌을 없앤다
      const h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0;
      const names = [].concat(d.tile.name);
      // 칸 안에서 자리도 조금 흩뜨린다. 범위 밖으로 삐져나가는 부분은 그릴 때 잘라 낸다 (clip)
      list.push(one({ ...d.tile, name: names[(h >>> 12) % names.length] }, x + ((h >> 16 & 15) - 7.5) / 60, y + ((h >> 20 & 15) - 7.5) / 60, FEET, at + ((n - 3) * 100 + (h >> 1 & 63) - 60) * sp, sp, { flip: !!(h & 1), clip }));   // 가장 먼 칸이 맞는 순간에 터진다
      tileAt = Math.min(tileAt ?? Infinity, list[list.length - 1].at);
    }
    for (const t of targets) {
      const flip = t.x < user.x, rot = Math.atan2(t.y - user.y, t.x - user.x), t0 = list.length;
      if (d.tileLine) {   // 쓰는 쪽에서 과녁까지 칸마다 차례로
        const n = Math.max(Math.abs(t.x - user.x), Math.abs(t.y - user.y));
        for (let i = 1; i < n; i++) list.push(one(d.tileLine, user.x + (t.x - user.x) * i / n, user.y + (t.y - user.y) * i / n, FEET, at - (n - i) * 60 * sp, sp));
      }
      if (d.hit) list.push(one(d.hit, t.x, t.y, BODY, at, sp, d.turn ? { rot, hitOf: t } : { flip, hitOf: t }));
      if (d.back) for (let i = 0; i < 3; i++) list.push({ kind: 'sheet', name: d.back.name, tint: d.back.tint, scale: d.back.scale, x: t.x, y: t.y, x1: user.x, y1: user.y, dy: BODY + (i - 1) * 4, at: at + (80 + i * 80) * sp, dur: 260 * sp, rot: rot + Math.PI, ms: FX_SHEETS[d.back.name].ms * sp, loop: true });
      if (d.hit2) list.push(one(d.hit2, t.x, t.y, BODY, at + HIT2 * sp, sp, { flip: !flip }));
      if (d.ground) list.push(one(d.ground, t.x, t.y, FEET, at, sp));
      for (let i = t0; i < list.length; i++) list[i].tgt = t;   // 이 과녁의 그림 (빗나가면 miss 가 거둔다)
    }
    MoveSfx.hit(list, d, targets, { hit: at, hit2: at + HIT2 * sp, tile: tileAt, fall: at - LEAD.x_fall * sp }, sp);
    if (d.flash && targets.length && mayFlash(list)) list.push({ kind: 'flash', at, dur: 140 * sp, color: (RAMP[d.tint - 1] || RAMP[0])[3] });   // 타입이 없는 기술은 노말의 색
    stamp(list, n0);
    return true;
  }
  // 변화 기술이 걸린 쪽(자신·같은 편)의 몸에. 연출이 있으면 true
  function aura(list, mid, c, at, sp, heard = true) {
    const d = ready(mid); if (!d || !d.aura) return false;
    list.push(one(d.aura, c.x, c.y, FEET, at, sp));
    if (heard) MoveSfx.aura(list, d, c, at, sp);
    return true;
  }
  // 빗나감·방어·면역: 그 과녁의 타격 그림과 발밑 그림을 거둔다 (던전이 맞히기를 굴린 뒤에 부른다). 날아가는 덩어리와 범위 칸의 그림은 남는다
  // use: begin 으로 받은 번호 (주지 않으면 그 과녁의 것 모두). 그 기술이 아무에게도 맞지 않았으면 번쩍임도 거둔다
  function miss(list, tgt, use) {
    const mine = f => use == null || f.use === use;
    for (let i = list.length - 1; i >= 0; i--) if (list[i].tgt === tgt && mine(list[i])) list.splice(i, 1);
    if (use != null && !list.some(f => f.tgt && f.use === use)) for (let i = list.length - 1; i >= 0; i--) if (list[i].kind === 'flash' && list[i].use === use) { list.splice(i, 1); if (flashed.list === list && flashed.n > 0) flashed.n--; }
  }
  // 연속기: 그 과녁의 타격을 n번째까지 되풀이한다 (던전이 실제로 몇 번 맞았는지 정한 뒤에 부른다). 번갈아 뒤집고 자리를 조금 옮긴다
  // use: begin 으로 받은 번호. 주면 그 기술의 이펙트만 되풀이한다 (앞서 쓴 다른 기술의 것이 아직 목록에 남아 있어도). 주지 않으면 전처럼 목록의 것 모두
  const AGAIN = 140;   // 한 대와 다음 대 사이 (ms). 던전의 데미지 숫자 간격과 같다
  function again(list, tgt, n, use) {
    const all = list; if (use != null) list = all.filter(f => f.use === use);
    // 한 대 한 대가 따로 보이게 조금 빠르게 돌린다 (다음 대가 나오기 전에 거의 끝난다)
    // 빠른 모드처럼 이미 짧으면 덜 줄인다
    for (const f of list.filter(f => f.hitOf === tgt && !f.copy && !f.quick)) { const k = Math.min(1, Math.max(0.6, AGAIN * 1.5 / f.dur)); f.quick = true; f.ms *= k; f.dur *= k; }
    for (const f of list.filter(f => f.hitOf === tgt && !f.copy)) for (let i = 1; i < n; i++)
      all.push({ ...f, copy: true, at: f.at + i * AGAIN, x: f.x + (i % 2 ? 0.14 : -0.1), dy: f.dy + (i * 5) % 7 - 3, ...(f.rot == null ? { flip: i % 2 ? !f.flip : f.flip } : null) });
    MoveSfx.again(all, tgt, n, AGAIN, use);
    // 날아가는 덩어리도 그 횟수만큼 잇달아 쏜다 (한 번만)
    for (const f of list.filter(f => f.shot && !f.copy && !f.multi)) { f.multi = true; for (let i = 1; i < n; i++) all.push({ ...f, copy: true, at: f.at + i * AGAIN, dy: f.dy + (i % 2 ? 3 : -3) }); }
  }
  // 이펙트 하나를 그린다 (k: 진행 0~1)
  function draw(ctx, f, t, k, ox, oy) {
    if (f.kind === 'flash') { ctx.save(); ctx.globalAlpha = 0.28 * (1 - k); ctx.fillStyle = f.color; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); return; }
    if (f.kind === 'sound') { MoveSfx.fire(f); return; }   // 그림이 나오는 바로 그 프레임에 소리
    if (f.kind !== 'sheet') return;
    const m = FX_SHEETS[f.name], s = sheet(f.name); if (!m || !s.ok) return;
    let i = Math.floor((t - f.at) / f.ms); i = f.loop ? i % m.n : Math.min(m.n - 1, i);
    const x = f.x1 == null ? f.x : f.x + (f.x1 - f.x) * k, y = f.y1 == null ? f.y : f.y + (f.y1 - f.y) * k;
    const sx = f.sx || f.scale, back = f.rot != null && Math.cos(f.rot) < -0.01;   // 왼쪽을 향하면 위아래가 뒤집히지 않게
    ctx.save();
    if (f.clip) {   // 범위 기술: 실제로 닿는 칸들 안에만 그린다 (위로 솟는 것은 조금 봐준다)
      if (!f.clip.path) { const P = f.clip.path = new Path2D(); for (const [cx, cy] of f.clip) P.rect(cx * TILE - 1, cy * TILE - RISE, TILE + 2, TILE + RISE + 1); }
      ctx.translate(-ox, -oy); ctx.clip(f.clip.path); ctx.translate(ox, oy);
    }
    ctx.translate(Math.round(x * TILE + TILE / 2 - ox), Math.round(y * TILE + TILE / 2 - oy + f.dy));
    if (f.rot != null) ctx.rotate(f.rot);
    ctx.scale(f.flip ? -sx : sx, back ? -f.scale : f.scale);
    if (f.fade && k > 0.7) ctx.globalAlpha = (1 - k) / 0.3;
    ctx.drawImage(image(f.name, f.tint), (i % m.cols) * m.w, ((i / m.cols) | 0) * m.h, m.w, m.h, -m.ax, -m.ay, m.w, m.h);
    ctx.restore();
  }
  return { plan, preload, ready, extra, begin, shoot, hit, miss, aura, again, AGAIN, draw };
})();
