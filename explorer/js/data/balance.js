// 밸런스 수치 전부. 원작 값의 출처는 docs/architecture.md "원작 수치의 출처"
// 원작이 256분의 몇으로 적은 배율은 그 분자 그대로 둔다 (256 = 1배)
'use strict';

EX.data.balance = {
  maxLevel: 100,
  maxHp: 999,
  maxStat: 255,                 // 원작처럼 영양제·구미로 올린 것까지 합쳐서

  // 데미지 = ((공격+위력)×at + 방어×def + ln((레벨 + (공격-방어)÷gap + shift)×lnArg)×ln + base) × 배율들 × 흔들림
  damage: {
    at: 153, def: -128, ln: 50 * 256, base: -311 * 256,
    gap: 8, shift: 50, lnArg: 10, lnMax: 2047,
    enemy: 340,                 // 적이 때릴 때 나누는 값
    min: 1, max: 999, maxAtk: 999,
    stab: 1.5, crit: 1.5,
    burn: 204,                  // 화상: 물리·특수 모두
    spread: [57344, 16384],     // 흔들림 0.875~1.125 (65536 = 1배): 최소, 폭
  },
  crit: { notFemale: 1.5 },     // 원작은 암컷이 아니면 급소율이 1.5배

  // 상성 칸(무효·별로·보통·굉장)의 배율. 타입이 둘이면 곱한다
  matchup: [128, 181, 256, 358],
  matchupErratic: [64, 128, 256, 435],   // IQ 스킬 변덕쟁이 (원작 …_MULTIPLIER_ERRATIC_PLAYER)
  // 두 칸을 합친 표시용 판정 [첫 타입][둘째 타입]
  matchupSum: ['0001', '0112', '0123', '1233'],
  ghostWall: { attacks: [1, 2], ghost: 8 },   // 노말·격투는 고스트에게 무효 (꿰뚫어보기 등으로 풀린다)

  // 능력 변화 -10 ~ +10
  stage: {
    zero: 10,
    atk: [128, 133, 138, 143, 148, 153, 161, 171, 179, 204, 256, 307, 332, 358, 384, 409, 422, 435, 448, 460, 473],
    def: [7, 12, 25, 38, 51, 64, 76, 102, 128, 179, 256, 332, 409, 486, 537, 588, 640, 691, 742, 793, 844],
    // 명중·회피는 원작이 암컷과 나머지의 표를 따로 둔다
    acc: [84, 89, 94, 102, 110, 115, 140, 153, 179, 204, 256, 320, 384, 409, 422, 435, 448, 460, 473, 486, 512],
    accFemale: [84, 89, 94, 102, 110, 115, 140, 153, 179, 204, 268, 320, 384, 409, 422, 435, 448, 460, 473, 486, 512],
    eva: [512, 486, 473, 460, 448, 435, 422, 409, 384, 345, 263, 204, 179, 153, 128, 102, 89, 76, 64, 51, 38],
    evaFemale: [512, 486, 473, 460, 448, 435, 422, 409, 384, 345, 256, 204, 179, 153, 128, 102, 89, 76, 64, 51, 38],
  },
  sureHit: 100,                 // 기술 명중이 이보다 크면 반드시 맞는다
  sureAcc: 125,                 // 원작 표가 필중 기술에 적은 값
  randomHits: [2, 5],
  ailFix: { 464: 50 },          // 원작 표와 다르게 두는 상태이상 확률 %: 다크홀 (주변을 모두 재워서. 원작 100)

  // 기술이 아닌 기본 공격 (원작 표의 REGULAR_ATTACK): 타입 없음, 물리, 급소 없음
  basicAttack: { power: 1, acc: [125, 93], pp: 0, crit: 0, hits: [1, 1], type: 0, cat: 2 },

  explode: { team: 2, fire: 2, fireType: 10, minHp: 0.5 },   // 폭발: 탐험대는 지금 HP 를, 불꽃타입은 데미지를 이 수로 나눈다. 자폭·대폭발은 HP 가 최대 HP 의 minHp 보다 적으면 쓸 수 없다 (기존 게임)
  regen: 100,                   // 최대 HP 를 턴마다 쌓아 이 값마다 HP 1 회복. 적은 회복하지 않는다

  exp: {
    perLevel: 10,               // 주는 경험치 = 바탕 + 바탕×(레벨-1)÷10
    noMove: 1 / 2,              // 기술을 한 번도 쓰지 않고 쓰러뜨림
    max: 99999999,
    rate: 0.5,                  // 얻는 경험치 전체 배율. 로그라이크·끝없는 던전·하드모드에도 걸린다 (2026-12-27 사용자 결정. 원작은 1)
    late: { from: 55, mul: 1 },   // 이 레벨부터 한 레벨에 드는 경험치 배율. 우선 1 (원작 그대로), 나중에 다시 정한다. 바꾸면 town/save.js 의 MIGRATIONS 에 변환을 더한다 (docs/design.md "엔딩 뒤 레벨링")
    gap: { step: 0.1, min: 0.1 },   // 받는 쪽의 레벨이 적보다 높으면 한 레벨에 step 씩 덜 받는다. 아무리 낮아도 min 은 받는다. 팀원마다 따로
    boss: 1,                    // 보스·수배범 (원작)
    rogue: 1.3,                 // 로그라이크 (사용자 결정. 1배로는 적 레벨을 따라가지 못했다)
  },

  // 끝없는 던전의 Lv100 너머: 75~100 의 오르는 폭을 그대로 이어 간다. 상한도 따로
  beyond: { from: 75, maxHp: 9999, maxStat: 999 },

  // 원작에 없는 스피드 능력치: 종(모습)의 본가 스피드 종족값 그대로이고 레벨로 변하지 않는다. 도구·특성·마비·영양제는 그 위에 더한다 (2026-12-25 사용자 결정)
  // perDouble: 상대의 2배일 때 명중에 더하는 비율 (절반이면 뺀다), max: 그 한도, perStage: 능력 변화 한 단계
  speed: { perDouble: 0.1, max: 0.1, perStage: 0.05 },

  // 사거리. around: 둘레 기술의 칸 수, thrown: 던진 물건이 날아가는 칸 수, diagCut: 대각선으로는 직선·둘레 기술과 던지기가 이만큼 짧다
  // (직선 기술의 칸 수는 moverules.js 의 PROJ_RANGE. 판정은 rules/body.js 의 inLine·around 한 곳)
  range: { around: 3, thrown: 10, diagCut: 1 },
  // 능력 변화: 단계 상한, 단계와 따로 쌓이는 배율의 하한. 턴으로 풀리지 않고 층을 옮기면 풀린다 (원작)
  change: { max: 10, minMul: 0.25 },
  critStage: 15,                // 도구·특성의 급소 단계 하나 = 급소율 +15% (원작 초점렌즈)
  technician: 4,                // 테크니션이 듣는 위력 상한 (원작)

  // 데미지를 정해진 수로 주는 것
  fixed: {
    blastSeed: 35,              // 폭발씨 (원작 EATEN_BLAST_SEED_DAMAGE)
    throwPower: { thorn: 4, goldthorn: 20 },   // 쇠가시·금바늘: 위력 (원작 IRON_THORN·GOLD_THORN_POWER)
    gravel: 10,                 // 자갈 (원작 GEO_PEBBLE_DAMAGE)
    weather: 3,                 // 모래바람·싸라기눈 (원작 BAD_WEATHER_DAMAGE)
    seedDrain: 10, seedEvery: 2, seedTurns: 11,   // 씨뿌리기 (원작 LEECH_SEED)
    bindTurns: [4, 5], bindBoss: 2, yawn: 2,   // 가두는 턴, 보스를 가두는 턴, 하품 뒤 잠들 때까지
    bind: 5, bindEvery: 2,      // 가두는 기술 (원작 CONSTRICTION_DAMAGE)
  },
  trapBlast: { damage: 40, ruled: 80 },   // 폭발 함정: 적에게 고정 데미지, 탐험대는 지금 HP 의 절반 (원작 자폭·대폭발 함정). ruled: 함정 지대

  // 지닌 도구를 스스로 쓰는 확률(%) [바로 옆에 상대가 있을 때, 없을 때]. party: 동료의 IQ 스킬 '도구 쓰기', foe: 적이 바닥에서 주운 물건 (기존 게임 값)
  // party 는 원작 (pret/pmd-sky 0952645 src/dungeon_ai_items.c, dungeon_ai_item_weight.c). 추정: 원작에 없는 물건 (healPct·fullheal·cnf 의 열매·psn 의 씨앗·ppSome·ppOne, 능력 열매는 스피드의 씨앗 값)
  // hp: HP 가 이 비율 이하일 때. pp: 빈 기술 하나, 덜 찬 기술 하나마다 더하고 max 까지. flag: 이미 걸려 있으면 쓰지 않는다. within: 상대가 이 칸 안일 때
  // throw: 던지는 효과마다, 그 상대의 옆에 탐험대가 있을 때와 없을 때. range: 던지는 거리. fresh: 이미 그 상태인 상대에게는 던지지 않는다
  itemUse: {
    stack: 99,   // 겹치는 물건을 한 번에 지니는 수
    party: {
      revive: true, fresh: true, range: [1, 10],
      eat: {
        heal: { hp: 0.25, chance: [100, 50] }, healPct: { hp: 0.25, chance: [100, 50] }, fullheal: { hp: 0.25, chance: [100, 50] },
        cure: { cures: { any: [80, 80] } }, cureOne: { cures: { psn: [100, 50], par: [80, 30], brn: [50, 50], cnf: [80, 30] } },
        chesto: { flag: 'noSleep', chance: [5, 5] }, pp: { pp: { empty: 30, used: 6, max: 99 } }, ppSome: { pp: { empty: 30, used: 6, max: 99 } }, ppOne: { pp: { empty: 30, used: 6, max: 99 } },
        stat: { chance: [80, 5] }, statRandom: { chance: [80, 5] }, critUp: { flag: 'critBoost', chance: [80, 5] }, blast: { chance: [80, 0] },
      },
      throw: { dmg: [70, 70], sleep: [80, 5], par: [80, 5], cnf: [80, 15], psn: [80, 5] },
    },
    foe: {
      range: [2, 8],
      eat: {
        heal: { hp: 0.4, chance: [100, 100] }, healPct: { hp: 0.4, chance: [100, 100] }, fullheal: { hp: 0.4, chance: [100, 100], cures: { any: [100, 100] } },
        cure: { cures: { any: [100, 100] } }, cureOne: { cures: { any: [100, 100] } }, stat: { within: 3, chance: [100, 100] },
      },
      throw: { dmg: [50, 50], sleep: [50, 50], par: [50, 50], cnf: [50, 50], psn: [50, 50] },
    },
  },
  heal: { oran: 100, sitrus: 100, superpotion: 200, sitrusMax: 2 },   // 오랭열매·자뭉열매는 원작 값, 좋은상처약은 기존 게임의 차이를 옮긴 것. sitrusMax: HP 가 가득할 때 자뭉열매를 먹으면 영구히 오르는 최대 HP (원작 SITRUS_BERRY_FULL_HP_BOOST, 최대 HP 의 상한까지)
  training: { max: 90, price: 50 },   // 도장의 돈 훈련 (사용자 결정): 이 레벨까지. 한 레벨의 값 = 올릴 레벨 × price
  trapZoneTurns: { slp: 2, psn: 10, par: 10 },   // 끝없는 던전의 '함정 지대': 함정으로 걸린 상태이상에 더하는 턴 (기존 게임 값)
  longAilment: 100,             // 재능 '금방 낫는 몸'이 있을 때 끝이 없는 독·화상을 이 턴으로 보고 줄인다 (임시값)
  shortAilment: 50,             // 보스·치유리본·자연회복처럼 상태이상을 절반만 앓는 쪽의 독·화상 턴 (임시값, 원작은 끝이 없다)
  supportStage: 6,              // 지원 위주 동료가 능력을 올리는 한도
  hunger: 0.1,                  // 턴마다 줄어드는 배 (원작)

  // 먹어서 영구히 오르는 능력치: 영양제는 원작 값 (맥스업은 라이프시드). 구미는 원작 값이고, HP·스피드는 전에 먹은 구미의 몫 (기존 게임 값)
  boost: { vitamin: { maxhp: 3, atk: 3, def: 3, spa: 3, spd: 3, spe: 1 }, gummy: { maxhp: 2, atk: 1, def: 1, spa: 1, spd: 1, spe: 1 } },
  // 구미와 IQ (원작 ApplyGummiBoostsDungeonMode, WONDER_GUMMI_*, GUMMI_STAT_BOOST*)
  iq: {
    start: 1, max: 999,
    wonder: { iq: 15, belly: 50 },                 // 무지개구미
    cafe: { mul: 1.5, great: 0.1, greatMul: 2 },   // 얼루기 카페: 오르는 IQ 의 배율(올림), 대성공의 확률과 배율. 확률은 임시값
    stats: ['atk', 'spa', 'def', 'spd'],           // 구미로 오르는 능력치
    statChance: 25, statAll: 1 / 16,               // 능력치가 오를 확률 %, 그때 넷이 함께 오를 확률 (나머지는 하나)
    statUp: 1, statUpWonder: 3,
    statFrom: 3,                                   // 이보다 적게 오르는 구미는 능력치를 올리지 않는다
    lowHp: 0.25,                                   // IQ 스킬의 위기: HP 가 이 비율 이하 (대신 맞기, 위기의 순간)
    shopN: 2, shopWonder: 0.1,                     // 마을 상점의 오늘 진열: 구미 수, 무지개구미가 나올 확률 (임시값)
  },
  // 구미의 값, 바닥에 나오는 무게 (던전 단계 1~4). 18가지를 합쳐 바닥 아이템의 5~7% (원작 탐험대의 던전 목록에서 읽은 것이 1~10%)
  gummy: {
    plain: { price: 800, drop: [0.35, 0.4, 0.4, 0.4] },
    wonder: { price: 3500, drop: [0.02, 0.05, 0.08, 0.12] },
  },
  // 우정 (2026-12-25 사용자 결정). 내려가지 않는다
  bond: {
    stages: [0, 80, 240, 500, 900],                // 단계 1~5 가 되는 수치
    max: 999,
    floor: 1, boss: 15, gummy: 5, story: 15,       // 함께 계단을 내려감, 보스 격파, 구미를 줌, 이야기 한 편 (파트너)
    lowHp: 0.25,                                   // 응원이 나오는 HP
    cheer: { stats: [2, 3, 4, 5], up: 1 },
    endure: 30, combo: 30,                         // 버티기, 협동 공격의 확률 %
  },
  // 배틀 기믹 (2026-12-25 사용자 결정. 따로 적은 것만 임시값)
  gimmick: {
    // 게이지: 상대의 최대 HP 만큼 데미지를 주면 deal (보스는 boss 배), 받으면 take 가 찬다. 데미지가 그보다 적으면 그 비율만큼
    gauge: { max: 100, deal: 10, take: 25, boss: 4 },
    mega: { turns: 20 },                           // 보스의 메가진화·원시회귀. 탐험대는 물건을 지니고 있으면 늘 그 모습이고 데미지 배율은 없다
    form: { turns: 20, deal: 1.2, take: 0.9 },     // 울트라버스트·스텔라폼: 능력치는 조금만 오르므로 (convert.influence) 주고받는 데미지로 강함을 준다
    // 테라스탈. same: 원래 타입과 테라 타입이 같을 때의 자속, sameAdapt: 적응력이면 (본가 값). floor: 테라 타입 기술의 가장 낮은 위력 (본가 위력), blast 테라버스트
    // other: 자기 타입이 아닌 테라 타입으로 합류할 확률, cost: 타입을 바꾸는 데 드는 테라피스
    tera: { turns: 20, same: 2, sameAdapt: 2.25, floor: 60, blast: 851, other: 0.05, cost: 1 },
    // 다이맥스. size: 가운데에서 몇 칸까지 차지하는가, draw: 그림이 커지는 만큼, hp: HP 배율 (본가 1.5~2배의 낮은 쪽), guard 다이월로 쓸 기술(방어)
    // push: 커질 때 옆의 포켓몬이 밀려날 자리를 몸 밖 몇 칸까지 찾는가
    // atLeast: 다이맥스 기술의 위력은 원래 기술이 한 번에 내는 위력의 이 배율보다 낮아지지 않는다 (연속기·2배 기술이 약해지지 않게, 임시값)
    // power: [본가 위력이 이 값 이하, 다이맥스 기술의 본가 위력, 격투·독의 위력] (본가 표). 위력이 정해지지 않은 기술은 끝에서 두 번째 줄
    dmax: { turns: 10, size: 1, draw: 1.6, hp: 1.5, guard: 182, atLeast: 1.1, push: 3, power: [[40, 90, 70], [50, 100, 75], [60, 110, 80], [70, 120, 85], [100, 130, 90], [140, 140, 95], [Infinity, 150, 100]] },
    // Z기술. power: [본가 위력이 이 값 이하, Z기술의 본가 위력] (본가 표, 시작값). 표를 따르지 않는 기술은 data/gimmicks.js 의 zPower
    // multi: 2~5번 때리는 기술은 본가 위력을 이 배로 본다 (본가), atLeast 는 다이맥스와 같다. grow: 이펙트를 키우는 배율
    z: { atLeast: 1.1, multi: 3, grow: 1.7, power: [[59, 100], [69, 120], [79, 140], [89, 160], [99, 175], [109, 180], [119, 185], [129, 190], [139, 195], [Infinity, 200]] },
    boss: { at: 0.5 },                             // 보스는 HP 가 이 비율이 되면 한 번 쓴다
    ally: { foes: 2, hp: 0.5 },                    // 동료 AI: 보스가 있거나, 보이는 적이 이만큼이거나, 같은 편의 HP 가 이 비율 아래
  },
  // 재능과 특훈 (수치는 사용자 확정, docs/design.md "재능 표". 표는 data/talents.js)
  talent: {
    slots: 4,
    // 등급 C·B·A·S 의 수치. 모든 등급에 재능이 다섯 가지 이상 있어야 한다: 다른 칸의 셋과 지금 것을 빼도 남아서, 화면의 확률이 늘 맞는다
    values: {
      power: [5, 8, 12, null], mind: [5, 8, 12, null], hide: [5, 8, 12, null], calm: [5, 8, 12, null], body: [10, 20, null, null],
      aim: [null, 8, null, null], sharp: [null, 6, 12, null], hunter: [null, null, 15, null],
      might: [null, null, null, 15], guard: [null, null, null, 15], pinch: [null, null, null, 25], grit: [null, null, null, 20], ward: [null, null, null, 25],
      hunger: [10, 15, null, null], money: [15, null, null, null], exp: [8, 12, null, null],
      mend: [25, 50, 100, null], shake: [20, 35, 50, null], sight: [null, 1, 2, null], step: [null, 40, 70, null], find: [null, null, 25, null], thrift: [null, null, 15, null],
      vigor: [null, null, null, 25], weak: [null, null, null, 20], leech: [null, null, null, 8], gimmick: [null, null, null, 25], chase: [null, null, null, 10], iron: [null, null, null, 25], chain: [null, null, null, 30], opener: [null, null, null, 100],
      own: [4, 6, 10, null], vanguard: [null, 6, 10, null], escort: [null, 6, 10, null], buffer: [null, 10, 15, null], nimble: [3, 5, 8, null], pack: [null, null, 6, null], lone: [null, null, 15, null], weather: [null, 8, 12, null], wicked: [null, 20, 35, null],
      gut: [10, 20, null, null], breath: [2, 4, null, null], pitch: [10, 20, null, null], recruit: [null, 2, 4, null], boxes: [null, null, 25, null], bond: [20, 40, null, null],
    },
    maxShake: 0.9,              // '금방 낫는 몸'으로 줄이는 상태이상 턴의 상한
    maxCut: 0.5,                // 재능으로 줄이는 데미지의 합의 상한 (임시값)
    // 합류할 때: 적의 레벨(깊은 던전일수록 높다)에 따른 칸 수 1~3 의 비중(임시값)과 등급의 비중. 사이는 꺾은선
    joinFrom: 1,
    joinCount: [[1, [50, 35, 15]], [50, [30, 40, 30]], [100, [10, 35, 55]]],
    joinGrade: [[1, [75, 23, 2, 0]], [30, [60, 32, 7.5, 0.5]], [60, [42, 40, 16, 2]], [100, [28, 42, 25, 5]]],
    // 특훈: 재료마다 등급의 확률 %, 고른 칸의 지금 등급에 따라 드는 재료 수 [빈 칸, C, B, A, S]
    train: { talentshard: [45, 40, 13, 2], talentstar: [0, 50, 40, 10] },
    cost: [1, 1, 1, 2, 3],
    lockCost: 2,                // 등급 고정 특훈: 등급은 그대로 두고 재능만 다시 뽑는다. 재료가 이만큼 배로 든다 (임시값)
    high: 2,                    // 이 등급(0부터)부터는 바뀌기 전에 한 번 더 묻는다
    pinchHp: 0.25,              // '뒷심'이 듣는 HP
    // 재료가 나오는 곳: 엔딩 뒤, 적 레벨이 minLv 이상인 층. chance 가 있으면 그 확률로, 없으면 반드시. 위에서부터 하나만
    drop: {
      minLv: 40,                // 던전 레벨을 낮추기 전의 60 과 같은 곳 (하늘의 탑 꼭대기부터)
      floor: [{ id: 'talentshard', n: 1, chance: 0.25 }],                                  // 층마다 바닥에
      boss: [{ id: 'talentshard', n: 1 }],                                                 // 중간 보스
      last: [{ id: 'talentstar', n: 1, chance: 0.3 }, { id: 'talentshard', n: 3 }],        // 최종 보스
      mail: [{ id: 'talentshard', n: 2, chance: 0.35 }],                                   // 의뢰 보상
      star: [{ id: 'talentstar', n: 1, chance: 0.35 }],                                    // 우대 의뢰의 보상
    },
  },
  endlessGummy: { stat: 3, hp: 5, capStat: 140, capHp: 240 },   // 끝없는 던전: 능력치 규모가 준 만큼 줄임

  // [기존 게임의 레벨, 새 레벨]. 메인 던전의 최고 레벨이 원작 이야기 던전의 진행을 따르게 한 꺾은선. 던전의 적 레벨은 아래 dungeonLv 이고, 이 선은 함정·상점이 시작되는 레벨을 옮기는 데만 쓴다
  // 원작 (pret/pmd-sky files/BALANCE/mappa_s.bin): 1~2, 3~5, 5~9, 9~12, 10~15, 13~19, 20~23, 23~30, 28~33, 30~39, 36~45, 엔딩 뒤 45~53
  dungeonLevel: [[1, 1], [3, 2], [7, 4], [13, 6], [17, 8], [20, 11], [24, 14], [28, 20], [32, 24], [36, 24], [40, 25], [46, 30], [53, 37], [62, 40], [66, 40], [80, 41], [86, 42], [90, 43], [95, 44], [100, 45]],

  // 일반·테마 던전의 적 레벨 [첫 층, 마지막 층]. 보스는 +3. 원작 이야기 던전의 진행(위 dungeonLevel 의 자료)에 맞춘 값이라 이야기에서 가장 높은 적은 Lv45 다. 권장 레벨(quests.js)과는 따로 정한다. 잰 값은 docs/design.md "난이도 실측"
  dungeonLv: {
    // 줄기
    forest: [2, 4], beach: [3, 6], crystal: [5, 8], plains: [7, 11], flower: [9, 12], swamp: [10, 14],
    volcano: [13, 18], resonance: [18, 21], desert: [18, 22], frost: [20, 23], sunruins: [23, 26], storm: [21, 24], burned: [23, 27],
    dark: [24, 29], crescent: [25, 29], giantfield: [30, 34], mine: [29, 35], ruins: [32, 36],
    canyon: [33, 38], coronet: [35, 39], prism: [38, 41], sky: [39, 42], spiral: [40, 43], summit: [38, 42],
    meteor: [38, 42], mega: [41, 45], rift: [40, 43], ultra: [40, 43], cliff: [41, 43], areazero: [41, 43], abyss: [41, 44], zerodeep: [41, 44],
    // 서브퀘스트: 열리는 때의 줄기 던전과 나란히
    whirl: [17, 22], watercity: [17, 22], twofist: [31, 36], crystaldeep: [28, 34], factory: [29, 35],
    altar: [31, 36], genelab: [30, 35], magma: [32, 37], shrine: [34, 38], skyplain: [33, 37],
    seafloor: [33, 38], crown: [33, 37], kalos: [34, 38], seatemple: [39, 42], hero: [39, 43],
  },
  // 퀘스트 보상 (임시값). grades: 서브퀘스트의 보상 네 단계
  quest: {
    grades: [
      { pts: 60, money: 2000, items: [['boxsilver', 1], ['reviver', 2], ['elixir', 2]] },
      { pts: 90, money: 3500, items: [['boxsilver', 1], ['reviver', 2], ['rainbowgummy', 1]] },
      { pts: 120, money: 5000, items: [['boxsilver', 1], ['rainbowgummy', 2], ['candy', 1]] },
      { pts: 180, money: 8000, items: [['boxgold', 1], ['rainbowgummy', 3], ['candy', 2]] },
    ],
  },


  // 영입 (천분율). 종별 영입률은 recruitrates.js. 원작 (pret/pmd-sky src/dungeon_recruitment.c RecruitCheck, asm/overlay_10_rodata_022C490C.s RECRUITMENT_LEVEL_BOOST_TABLE)
  recruit: {
    level: [[30, 50], [40, 75], [50, 125], [99, 245]],   // 리더 레벨이 이 이상이면 더하는 값
    owned: 2,                   // 이미 있는 종은 영입률을 이 수로 나눈다 (0 보다 클 때만)
    reach: 1,                   // 리더와 이 칸 안에서 쓰러져야 한다
    bow: 50,                    // 친구리본 (원작 FRIEND_BOW_FAST_FRIEND_BOOST)
    // 전설·환상은 기존 게임의 식: 리더 레벨의 꺾은선에 탐험대 등급마다 rank 를 더하고 mul 배. 한 계열에 한 마리
    legend: { level: [[1, 11], [30, 40], [100, 341]], rank: 10, mul: 0.5, miss: 20 },   // miss: 이기고도 영입하지 못할 때마다 그 계열에 더하는 값 (천분율. 영입하면 0 으로)
    minLevel: 5,                // 합류하는 레벨의 하한. 상한은 리더의 레벨
  },

  // 보물 상자와 트레이드 (docs/design.md "보물 상자", 사용자 확정). drop: 쓰러뜨린 적마다의 확률. 던전 세 번에 하나가 되게 tools/balance.mjs 의 쓰러뜨린 수로 맞췄다
  chest: {
    drop: 0.0042,               // 던전 한 번에 평균 79마리 (줄기 14곳 × 5번, 쓰러진 탐험도 함께)
    mail: 1 / 5,                // 새 의뢰의 보상에 상자가 붙을 확률. 한 번에 하나만 붙는다 (전에는 친구 에리어가 붙던 자리)
    names: { token: ['증표', 'Token'], named: ['이름 있는 전용 도구', 'Named signature item'], legend: ['전설·환상의 전용 도구', 'Legendary signature item'] },
    kinds: {
      boxbronze: { fee: 300, mix: { token: 90, named: 9, legend: 1 } },
      boxsilver: { fee: 1000, mix: { token: 60, named: 35, legend: 5 } },
      boxgold: { fee: 3000, mix: { token: 30, named: 45, legend: 25 } },
    },
    // 나오는 상자: [이 막부터, 비중], 하드모드는 [이 적 레벨부터, 비중]
    from: { act: [[1, { boxbronze: 100 }], [3, { boxbronze: 70, boxsilver: 30 }]], hard: [[0, { boxsilver: 80, boxgold: 20 }], [75, { boxsilver: 50, boxgold: 50 }]] },
    boss: { chance: 0.25, act: [[1, 'boxbronze'], [3, 'boxsilver'], [5, 'boxgold']] },   // 전용 도구의 주인인 보스가 떨어뜨릴 확률과 등급 [이 막부터, 상자] (등급의 경계는 임시값). 하드모드는 마지막 막으로 본다
    trade: { token: { same: 5 }, named: { same: 5, lower: 'token', n: 15 }, legend: { same: 10, lower: 'named', n: 30 } },
    pure: ['boxgold', 20],      // 청정의 탑을 클리어할 때마다 받는 상자
    upgrade: 11000,             // 전용 도구를 n 단계로 강화하는 돈 = n × 이 값
  },
  // 끝없는 던전의 도달 보상: 몫 하나에 돈 (몫의 수는 defs/dungeons.js 의 endlessShares)
  endlessPay: 1000,
  // 옛 세이브에 남은 티켓 한 장을 바꿔 주는 돈 (티켓이 있던 때 사던 값)
  oldTicket: 3000,
  // 층의 크기: 칸, 나누는 칸 수(가로×세로. 한 칸에 방 하나), 방 수, fill = 처음 놓이는 적·물건·함정의 수 배율과 한 번에 있을 수 있는 적의 배율 (임시값: 방 수에 맞춘 것)
  floor: {
    small: { w: 32, h: 20, cols: 3, rows: 2, rooms: [3, 5], fill: 0.6 },
    mid: { w: 44, h: 26, cols: 3, rows: 3, rooms: [5, 8], fill: 0.8 },
    large: { w: 54, h: 32, cols: 4, rows: 3, rooms: [8, 12], fill: 1 },
  },
  // 하드모드 던전과 그 적 레벨. 하드 탭에도 이 순서로 나온다. Lv55 에서 100 까지 고르게 (2026-12-27 사용자 확정)
  hardLevels: {
    forest: 55, beach: 58, crystal: 60, plains: 63, swamp: 66, volcano: 68, desert: 71, frost: 74, storm: 76,
    dark: 79, mine: 81, canyon: 84, sky: 87, summit: 89, meteor: 92, ultra: 95, areazero: 97, zerodeep: 100,
  },
  start: { level: 5, money: 500, kit: [['oran', 1], ['oran', 1], ['apple', 1], ['gravel', 5]] },   // 새 게임의 레벨, 돈, 가방. 회차를 넘기면 여기로 돌아간다
  // 회차 넘기기: 회차가 하나 오를 때마다 일반·테마·하드 던전의 적에게 곱하는 배율 (값은 재 본 뒤 정한다)
  loop: { foe: { hp: 1, stat: 1 } },
  legacy: { price: 3000 },   // 도감의 바로 영입 (기존 게임에서 영입했던 종): 값은 어느 포켓몬이든 같다. 레벨은 start
  rest: { from: 20, at: 2 / 3 },   // 쉼터: 이 층 수 이상인 일반·테마 던전에서, 전체의 이만큼 지난 층 뒤에
  floorPaths: { links: 3, branches: [2, 4], branchLen: [3, 6] },   // 추가로 잇는 통로 수, 복잡한 길의 막다른 갈래 수와 길이
  floorMoney: [2, 4],           // 한 층의 돈 무더기 수 (층의 크기만큼 줄어든다)
  houseLevel: 16,               // 몬스터하우스가 나오기 시작하는 적 레벨: 초반 여섯 던전(최고 Lv14)에는 나오지 않게 (임시값)

  keeper: { hp: 200, stat: 120, speed: 200 },   // 화난 켈리몬 (원작 FIXED_ROOM_MONSTER_SPAWN_STATS_TABLE 97번). HP 는 보스 배율을 더 곱한다
  solo: { damage: 0.75, stat: 1.1 },   // 혼자 탐험 보정 (원작은 늘 둘 이상). 기존 게임은 0.85·1.1

  // 보스의 HP 배율 (레벨 → 배율): 원작 고정 방의 보스 HP 를 같은 레벨 포켓몬의 평균 HP 로 나눈 값
  // (FIXED_ROOM_MONSTER_SPAWN_STATS_TABLE: Lv10 66, Lv12 100·51, Lv15 55, Lv25 180, Lv33 470·250, Lv37 400, Lv45 550, Lv48 700, Lv53 800). 원작 그대로다 (한때 Lv33 부터 2.8배로 낮췄다가 2026-12-26 사용자가 원작대로 올려 보기로 했다). 여기 보스는 원작과 달리 전설이 많다
  boss: {
    hp: [[5, 1.2], [10, 1.3], [17, 1.5], [25, 2.4], [33, 4], [42, 4.4], [50, 6.3]],
    tmPower: [6, 0.4],          // 보스가 기술머신으로만 배우는 기술의 위력 상한: 앞의 값 + 레벨 × 뒤의 값 (Lv10 10, Lv30 18, Lv55 28. 임시값)
    sigPower: [8, 0.5], sigSlow: 1.5,   // 보스의 대표 기술(data/bossmoves.js)이 실제로 내는 위력의 상한: 앞의 값 + 레벨 × 뒤의 값 (Lv20 18, Lv55 35.5). sigSlow: 한 턴 준비하거나 쉬는 기술은 이 배까지. 임시값
    guards: 2,                  // 보스 옆에 함께 나오는 부하의 수, 0~2 (2026-12-26 에 0 으로 했다가 2026-12-28 사용자: 다시 2마리)
    megaFrom: 66,               // 최종 보스가 메가진화하는 던전: 던전 표에 적힌 레벨(옮기기 전)이 이 값 이상
    stat: 1, hardHp: 2, hardStat: 1.25,   // hardHp 는 위 배율에 더 곱한다
  },

  // 원작에 없는 종·기술의 환산. 계수는 tools/fit.mjs 가 원작에 있는 종·기술에서 구한 값
  // [일반, 전설] 두 무리로 나누고, 능력치 순서는 HP·공격·방어·특수공격·특수방어
  convert: {
    influence: 0.2,             // 종족값이 능력치를 움직이는 힘 (1 = 원작에서 흩어진 폭 전부). 원작에서 잰 상관의 평균
    maxSpread: 2.5,             // 평균에서 이 폭(표준편차)보다 멀면 여기서 멈춘다
    mainMean: [[65.9, 71.4, 67.7, 65, 66.1], [93.8, 101.8, 102.7, 109.2, 108.8]],
    mainSpread: [26.6, 28.1, 29.3, 26.2, 25.5],
    levels: [1, 10, 25, 50, 75, 100],
    mean: [
      [[29.3, 11.6, 8.2, 11.4, 8.3], [45.2, 21.2, 16.3, 20.9, 16.1], [74.6, 38.6, 30.5, 38.2, 30.4],
        [114.5, 62.4, 52.4, 61.5, 51.9], [138.1, 85.3, 74.3, 83.5, 73.5], [163.4, 110.5, 99.4, 108.6, 98.6]],
      [[42.9, 15.4, 12.6, 16.9, 12.8], [58.7, 26.7, 22.1, 28.1, 22.2], [87.6, 45.4, 38.1, 46.9, 37.8],
        [130.9, 73.6, 65.9, 77.1, 65.2], [166.5, 104.4, 94.9, 110.3, 94.3], [194.6, 130.3, 120.3, 138.6, 119.4]],
    ],
    spread: [[9.9, 5.8, 4.9, 5.6, 4.9], [11.8, 5.3, 5.3, 5.2, 5.5], [16.2, 7.2, 8.3, 7.4, 8.4],
      [19.5, 9.5, 10.3, 10, 10.2], [21.4, 11.2, 11.2, 11.5, 11.3], [22.5, 12.3, 11.9, 12.5, 11.8]],
    expShape: 1,                // 이 종(이상해씨)의 경험치 곡선에
    expScale: [0.922, 1.109],   // 이 배율을 곱한다
    expYield: { mainMean: [131.3, 275.5], mainSpread: 64.6, mean: [72.6, 141.3], spread: 19.9 },

    slowStage: { spe: 1, acc: 1, eva: 1 },   // 이동 속도·명중·회피는 한 번에 이만큼까지만 변한다
    sideChance: [[10, 20], [20, 20], [30, 30], [50, 50], [100, 100]],   // 공격 기술에 붙는 능력 변화의 확률: 본가 → 원작
    ailChance: [[10, 10], [20, 20], [30, 20], [40, 40], [100, 100]],    // 공격 기술에 붙는 상태이상의 확률: 본가 → 원작
    // DATA 에 누구의 능력인지 빠진 기술: 휠스핀·골드러시·아머캐논은 자신, 테라버스트는 평소에 능력 변화가 없다
    sideStat: { 859: { sc: [[6, -2]], ss: 1 }, 874: { sc: [[4, -1]], ss: 1 }, 890: { sc: [[3, -1], [5, -1]], ss: 1 }, 851: {} },
    power: { a: 0.0408, b: 1.348, multi: 1.49 },   // 위력 = a × 본가 위력^b, 여러 번 때리는 기술은 한 대마다 × multi
    // 본가 명중·PP → 원작 값 (꺾은선). fit.mjs 가 낸 가운데값을 바탕으로, 표본이 적은 곳은 오르내리지 않게 손으로 다듬었다
    acc: { attack: [[50, 72], [70, 76], [75, 79], [80, 80], [85, 84], [90, 84], [95, 88]], status: [[50, 78], [80, 84], [85, 88], [100, 100]] },
    acc1: 100,
    // 공격 기술의 명중 상한: [본가 위력 (여러 번 때리면 평균 타수를 곱한 값), 명중]. 센 기술일수록 덜 맞게 사용자가 정한 것 (원작은 거의 이어지지 않는다)
    accByPower: [[60, 88], [80, 84], [100, 80], [120, 74], [150, 68]],
    pp: { attack: [[5, 7], [10, 12], [15, 12], [20, 13], [30, 16], [35, 22]], status: [[5, 12], [10, 14], [15, 16], [20, 19]] },
    crit: { base: 8, high: 30, always: 100, alwaysFrom: 3 },   // 본가 급소 단계 cr: 없음 / 1~2 / alwaysFrom 이상
    // AI 가 기술을 고르는 비중: 원작에 있는 기술의 가운데값
    aiWeight: { attack: 20, status: 15 },
  },
};
