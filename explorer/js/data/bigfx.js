// Z기술·다이맥스 기술·거다이맥스 기술의 이펙트 (표만. 넣기는 view/bigfx.js, 그리기는 기술 이펙트 MoveFx.draw)
// 그림은 기술마다 따로 그린 전용 시트다 (explorer/tools/fx/ 의 zmove·maxmove·gmax, 굽기는 explorer/tools/build_bigfx.mjs, 칸 크기는 data/bigsheets.js). 바탕 기술의 이펙트 위에 덧그린다
// 한 줄 = 기술 하나. 줄 안의 한 칸 = [자리, 시트, 크기, 색('raw' 그린 색 그대로 · 타입 번호 · 비우면 그 기술의 타입), 맞는 순간부터의 때(ms)]
'use strict';

EX.data.bigFx = {
  // 자리: [누구의 칸인가, 칸 가운데에서 아래로 내리는 도트]
  on: { feet: ['user', 6], ground: ['target', 6] },
  FLASH: 220,
  CLIP: 6,   // 맞는 자리에서 이 칸 수까지 벽을 살펴 그림을 가린다 (가장 큰 시트의 반보다 넓게)
  // 모든 줄 앞에 붙는 것: 쓰는 쪽이 Z파워를 끌어올린다 / 큰 몸에서 붉은 기운이 퍼진다
  lead: {
    z: [['feet', 'z_lead', 1, 'raw', -420]],
    max: [['feet', 'm_lead', 1, 'raw', -300]],
  },
  // Z기술: Z크리스탈의 타입 (data/gimmicks.js 의 zCrystals)
  z: {
    1: [['ground', 'z_1', 1, 'raw', -200]],   // 울트라대시어택: 빠른 줄이 스치고 크게 터진다
    2: [['ground', 'z_2', 1, 'raw', -200]],   // 전력무쌍격렬권: 주먹이 빗발치다 마지막 한 방
    3: [['ground', 'z_3', 1, 'raw', -200]],   // 파이널다이브클래시: 하늘에서 내리꽂는다
    4: [['ground', 'z_4', 1, 'raw', -100]],   // 애시드포이즌딜리트: 독의 비와 넘치는 늪
    5: [['ground', 'z_5', 1, 'raw', -200]],   // 라이징랜드오버: 땅이 갈라지며 솟구친다
    6: [['ground', 'z_6', 1, 'raw', -200]],   // 월즈엔드폴: 산만 한 바위가 떨어진다
    7: [['ground', 'z_7', 1, 'raw', -200]],   // 절대포식회전참: 실로 감아 고치를 만들고 벤다
    8: [['ground', 'z_8', 1, 'raw', -150]],   // 무한암야로의유인: 어둠의 늪에서 손들이 뻗는다
    9: [['ground', 'z_9', 1, 'raw', -200]],   // 초월나선연격: 드릴처럼 돌며 뚫는다
    10: [['ground', 'z_10', 1, 'raw', -200]], // 다이내믹풀플레임: 불덩이가 날아와 불기둥으로
    11: [['ground', 'z_11', 1, 'raw', -100]], // 슈퍼아쿠아토네이도: 커다란 소용돌이
    12: [['ground', 'z_12', 1, 'raw', -100]], // 블룸샤인엑스트라: 꽃이 피고 빛이 터진다
    13: [['ground', 'z_13', 1, 'raw', -180]], // 스파킹기가볼트: 번개의 창과 사방의 벼락
    14: [['ground', 'z_14', 1, 'raw', -200]], // 맥시멈사이브레이커: 공간이 유리처럼 깨진다
    15: [['ground', 'z_15', 1, 'raw', -100]], // 레이징지오프리즈: 얼음 기둥이 솟아 깨진다
    16: [['ground', 'z_16', 1, 'raw', -200]], // 얼티메이트드래곤번: 용의 모습으로 솟구쳐 덮친다
    17: [['ground', 'z_17', 1, 'raw', -200]], // 블랙홀이클립스: 검은 구멍이 빨아들이고 터진다
    18: [['ground', 'z_18', 1, 'raw', -200]], // 러블리스타임팩트: 별이 모여 큰 별로 터진다
  },
  // 다이맥스 기술: 기술의 타입 (data/gimmicks.js 의 maxMoves). 맞는 자리와 둘레(가로세로 3칸)를 덮는다. guard 는 다이월
  max: {
    1: [['ground', 'm_1', 1, 'raw', -160]],    // 다이어택: 흰 충격이 부풀어 터진다
    2: [['ground', 'm_2', 1, 'raw', -200]],   // 다이너클: 커다란 주먹이 내리찍는다
    3: [['ground', 'm_3', 1, 'raw', -160]],    // 다이제트: 회오리바람
    4: [['ground', 'm_4', 1, 'raw', -160]],    // 다이애시드: 독이 솟구쳐 늪을 이룬다
    5: [['ground', 'm_5', 1, 'raw', -160]],    // 다이어스: 땅이 판째로 들고일어난다
    6: [['ground', 'm_6', 1, 'raw', -200]],   // 다이록: 바위가 떨어져 덮는다
    7: [['ground', 'm_7', 1, 'raw', -160]],    // 다이웜: 나비 떼와 가루
    8: [['ground', 'm_8', 1, 'raw', -150]],   // 다이할로우: 도깨비불이 몰려들어 터진다
    9: [['ground', 'm_9', 1, 'raw', -160]],    // 다이스틸: 강철 가시가 줄지어 솟는다
    10: [['ground', 'm_10', 1, 'raw', -160]],  // 다이번: 불의 바다
    11: [['ground', 'm_11', 1, 'raw', -160]],  // 다이스트림: 물기둥이 줄지어 뿜는다
    12: [['ground', 'm_12', 1, 'raw', -160]],  // 다이그래스: 커다란 풀과 버섯
    13: [['ground', 'm_13', 1, 'raw', -120]], // 다이썬더: 먹구름의 벼락
    14: [['ground', 'm_14', 1, 'raw', -160]],  // 다이사이코: 정신의 물결
    15: [['ground', 'm_15', 1, 'raw', -150]], // 다이아이스: 우박이 쏟아진다
    16: [['ground', 'm_16', 1, 'raw', -160]],  // 다이드라군: 용의 회오리
    17: [['ground', 'm_17', 1, 'raw', -150]], // 다이아크: 어둠의 물결이 덮친다
    18: [['ground', 'm_18', 1, 'raw', -150]], // 다이페어리: 별이 쏟아진다
    guard: [['feet', 'm_guard', 1, 'raw']],   // 다이월: 붉은 벽이 몸을 감싼다
  },
  // 거다이맥스 기술: 기술의 fx 이름 (data/gimmicks.js 의 gmaxMoves). 타입의 줄 대신 이 줄을 쓴다
  own: {
    vinelash: [['ground', 'g_vinelash', 1, 'raw', -160]],  // 거다이편달
    wildfire: [['ground', 'g_wildfire', 1, 'raw', -160]],  // 거다이옥염
    cannonade: [['ground', 'g_cannonade', 1, 'raw', -100]],// 거다이포격
    befuddle: [['ground', 'g_befuddle', 1, 'raw', -160]],  // 거다이고혹
    voltcrash: [['ground', 'g_voltcrash', 1, 'raw', -160]],// 거다이만뢰
    goldrush: [['ground', 'g_goldrush', 1, 'raw', -150]], // 거다이금화
    chistrike: [['ground', 'g_chistrike', 1, 'raw', -200]],// 거다이회심격
    terror: [['ground', 'g_terror', 1, 'raw', -160]],      // 거다이환영
    foamburst: [['ground', 'g_foamburst', 1, 'raw', -160]],// 거다이포말
    resonance: [['ground', 'g_resonance', 1, 'raw', -160]],// 거다이선율
    cuddle: [['ground', 'g_cuddle', 1, 'raw', -160]],      // 거다이포옹
    replenish: [['ground', 'g_replenish', 1, 'raw', -200]],// 거다이재생
    malodor: [['ground', 'g_malodor', 1, 'raw', -160]],    // 거다이악취
    meltdown: [['ground', 'g_meltdown', 1, 'raw', -160]],  // 거다이융격
    drumsolo: [['ground', 'g_drumsolo', 1, 'raw', -160]],  // 거다이난타
    fireball: [['ground', 'g_fireball', 1, 'raw', -200]], // 거다이화염구
    hydrosnipe: [['ground', 'g_hydrosnipe', 1, 'raw', -150]],// 거다이저격
    windrage: [['ground', 'g_windrage', 1, 'raw', -160]],  // 거다이풍격
    gravitas: [['ground', 'g_gravitas', 1, 'raw', -160]],  // 거다이천도
    stonesurge: [['ground', 'g_stonesurge', 1, 'raw', -160]],// 거다이암진
    tartness: [['ground', 'g_tartness', 1, 'raw', -200]], // 거다이산격
    sweetness: [['ground', 'g_sweetness', 1, 'raw', -160]],// 거다이감로
    sandblast: [['ground', 'g_sandblast', 1, 'raw', -160]],// 거다이사진
    stunshock: [['ground', 'g_stunshock', 1, 'raw', -160]],// 거다이감전
    centiferno: [['ground', 'g_centiferno', 1, 'raw', -160]],// 거다이백화
    smite: [['ground', 'g_smite', 1, 'raw', -160]],        // 거다이천벌
    snooze: [['ground', 'g_snooze', 1, 'raw', -160]],      // 거다이수마
    finale: [['ground', 'g_finale', 1, 'raw', -160]],      // 거다이단원
    steelsurge: [['ground', 'g_steelsurge', 1, 'raw', -160]],// 거다이강철진
    depletion: [['ground', 'g_depletion', 1, 'raw', -160]],// 거다이감쇠
    oneblow: [['ground', 'g_oneblow', 1, 'raw', -200]],   // 거다이일격
    rapidflow: [['ground', 'g_rapidflow', 1, 'raw', -160]],// 거다이연격
  },
};
