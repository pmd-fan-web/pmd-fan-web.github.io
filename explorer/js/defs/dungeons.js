// 공통 표: 테마 던전과 분류, 등급, 하드모드, 날씨·필드·웅덩이, 끝없는 던전. defs.js 에서 나눈 것이라 전역 이름을 그대로 쓴다
'use strict';

// ── 테마 던전: 같은 시리즈로 묶이는 전설·패러독스 포켓몬이 보스로 나온다 ──
// theme: 카드에 표시할 테마 / bosses: 최종 보스 후보 (무작위 하나) / mid: 중간 보스 층과 후보 / extra: 일반 적으로 섞이는 포켓몬
// (스프라이트가 없는 포켓몬은 자동으로 빠진다. 기존 코드 호환을 위해 항상 목록 끝에 추가)
const PARADOX_PAST = [984, 985, 986, 987, 988, 989, 1005, 1009, 1020, 1021];
const PARADOX_FUTURE = [990, 991, 992, 993, 994, 995, 1006, 1010, 1022, 1023];
// ── 포켓몬 분류 (도감·캐릭터 고르기 검색용, v0.90): 초전설 · 준전설 · 환상 · 울트라비스트 · 패러독스 ──
const ULTRA_LEGEND_IDS = new Set([150, 249, 250, 382, 383, 384, 483, 484, 487, 643, 644, 646, 716, 717, 718, 789, 790, 791, 792, 800, 888, 889, 890, 898, 1007, 1008, 1024]);
const MYTHICAL_IDS = new Set([151, 251, 385, 386, 489, 490, 491, 492, 493, 494, 647, 648, 649, 719, 720, 721, 801, 802, 807, 808, 809, 893, 1025]);
const SUB_LEGEND_IDS = new Set([144, 145, 146, 243, 244, 245, 377, 378, 379, 380, 381, 480, 481, 482, 485, 486, 488, 638, 639, 640, 641, 642, 645, 772, 773, 785, 786, 787, 788,
  891, 892, 894, 895, 896, 897, 905, 1001, 1002, 1003, 1004, 1014, 1015, 1016, 1017, 1134, 1135, 1136]);
const ULTRA_BEAST_IDS = new Set([793, 794, 795, 796, 797, 798, 799, 803, 804, 805, 806]);
const POKE_CLASSES = [['legend', '전설·환상 전체'], ['ultra', '초전설'], ['sub', '준전설'], ['myth', '환상'], ['ub', '울트라비스트'], ['paradox', '패러독스'], ['plain', '일반 포켓몬']];
function pokeClass(id) {
  id = +id;
  const t = ULTRA_LEGEND_IDS.has(id) ? 'ultra' : SUB_LEGEND_IDS.has(id) ? 'sub' : MYTHICAL_IDS.has(id) ? 'myth' : null;
  const out = t ? ['legend', t] : [];
  if (ULTRA_BEAST_IDS.has(id)) out.push('ub');
  if (PARADOX_PAST.includes(id) || PARADOX_FUTURE.includes(id)) out.push('paradox');
  return out.length ? out.join(',') : 'plain';
}
const pokeClassSelect = cls => `<select class="${cls}" title="${L('분류', 'Class')}"><option value="">${L('전체 분류', 'All classes')}</option>${POKE_CLASSES.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select>`;
const PARADOX_RATE = 0.2;   // 일반 던전에서 패러독스 포켓몬이 뽑혔을 때 실제로 나올 확률 (테마 던전은 그대로)
DUNGEONS.push(
  { id: 'burned',   n: '불탄 탑',       floors: 12, lv: [30, 52], types: [10, 13, 11, 8, 1], mode: 'normal', theme: '전설의 세 마리 개',
    bosses: [250], mid: { floors: [8], pool: [243, 244, 245] }, wx: [['sun', 0.2], ['rain', 0.2]], pal: ['#3a2418', '#6e4028', '#c79a70', '#b0845c'] },
  { id: 'whirl',    n: '소용돌이 섬',   floors: 25, lv: [38, 52], types: [11, 3, 15, 13, 10], mode: 'normal', theme: '전설의 새',
    bosses: [249], mid: { floors: [20], pool: [144, 145, 146] }, wx: [['rain', 0.4], ['snow', 0.1]], pal: ['#1c3040', '#355a78', '#9cc2da', '#86aec8'] },
  { id: 'seafloor', n: '해저 동굴',     floors: 25, lv: [42, 74], types: [11, 5, 16, 6], mode: 'normal', theme: '대지와 바다',
    bosses: [382, 383], mid: { floors: [20], pool: [380, 381] }, wx: [['rain', 0.35], ['sun', 0.35]], pal: ['#132436', '#27496b', '#7d9fbf', '#6a8cad'] },
  { id: 'ruins',    n: '고대 유적',     floors: 14, lv: [40, 64], types: [6, 15, 9, 13, 16], mode: 'normal', theme: '레지 시리즈',
    bosses: [486], mid: { floors: [9], pool: [377, 378, 379, 894, 895] }, wx: [['sand', 0.3], ['snow', 0.15]], pal: ['#3a3326', '#6b5d42', '#c2b08a', '#ad9b76'] },
  { id: 'shrine',   n: '재앙의 사당',   floors: 25, lv: [48, 64], types: [17, 12, 10, 15, 5, 4], mode: 'normal', theme: '재앙의 보물과 충신',
    bosses: [1001, 1002, 1003, 1004], mid: { floors: [20], pool: [1014, 1015, 1016, 1017, 1025] }, wx: [['fog', 0.3], ['sand', 0.15]], pal: ['#2a1f2a', '#553a4a', '#a88898', '#937485'] },
  { id: 'altar',    n: '해와 달의 제단', floors: 25, lv: [52, 68], types: [18, 14, 13, 12, 11, 9], mode: 'normal', theme: '수호신 카푸',
    bosses: [791, 792], mid: { floors: [20], pool: [785, 786, 787, 788] }, wx: [['sun', 0.3], ['fog', 0.2]], pal: ['#2c2a44', '#56508a', '#d8c98e', '#c4b47a'] },
  { id: 'coronet',  n: '천관산',        floors: 14, lv: [55, 72], types: [6, 9, 11, 8, 16, 14], mode: 'normal', theme: '창조의 신',
    bosses: [483, 484, 487], mid: { floors: [9], pool: [480, 481, 482] }, wx: [['snow', 0.3], ['fog', 0.2]], pal: ['#2a2d3a', '#4f5670', '#b2b8cc', '#9ca3ba'] },
  { id: 'spiral',   n: '용의 나선탑',   floors: 15, lv: [58, 74], types: [16, 10, 13, 15, 2], mode: 'normal', theme: '이상과 진실',
    bosses: [643, 644, 646], mid: { floors: [10], pool: [638, 639, 640, 647] }, wx: [['sun', 0.2], ['rain', 0.2], ['snow', 0.2]], pal: ['#262a33', '#4a5262', '#a8b0bf', '#929aab'] },
  { id: 'areazero', n: '에리어 제로',   floors: 30, lv: [65, 95], types: null, mode: 'normal',
    bosses: [1007, 1008], mid: { floors: [20], pool: [...PARADOX_PAST, ...PARADOX_FUTURE] }, extra: [...PARADOX_PAST, ...PARADOX_FUTURE],
    wx: [['fog', 0.25], ['sun', 0.1]], pal: ['#1a2a2a', '#2f5452', '#8cc7bf', '#76b2aa'] },
);
// ── 2부 테마 던전: 어디에도 나오지 않던 전설·환상 포켓몬 (목록 끝에 추가: SOS 코드가 목록 번호를 쓴다) ──
DUNGEONS.push(
  { id: 'skyplain', n: '풍요의 하늘길', floors: 25, lv: [54, 70], types: [3, 13, 5, 18], mode: 'normal', theme: '풍요의 신',
    bosses: [905], mid: { floors: [20], pool: [641, 642, 645] }, extra: [641, 642, 645], wx: [['rain', 0.3], ['sand', 0.15], ['sun', 0.15]], pal: ['#24364a', '#4b6f95', '#d8e6c0', '#c2d4a8'] },
  { id: 'twofist', n: '쌍권의 탑',     floors: 25, lv: [45, 60], types: [2, 17, 11, 8], mode: 'normal', theme: '무도의 길',
    bosses: [892, 1250], mid: { floors: [20], pool: [891, 802, 494] }, extra: [891], wx: [['rain', 0.2], ['fog', 0.15]], pal: ['#2e2622', '#5e4a3e', '#d6b98c', '#c2a477'] },
  { id: 'crown',    n: '왕관의 설원',   floors: 25, lv: [58, 74], types: [15, 14, 8, 3, 17], mode: 'normal', theme: '풍요의 왕',
    bosses: [898], mid: { floors: [20], pool: [896, 897, 1134, 1135, 1136] }, extra: [896, 897, 1134, 1135, 1136], wx: [['snow', 0.6], ['fog', 0.15]], pal: ['#26303f', '#56688a', '#e6eef7', '#cfdbea'] },
  { id: 'ultra',    n: '울트라 차원의 틈', floors: 30, lv: [60, 90], types: [14, 9, 1, 17, 8], mode: 'normal',
    bosses: [800], mid: { floors: [20], pool: [773, 791, 792] }, extra: [789, 790, 772, 773, 803], wx: [['fog', 0.3]], pal: ['#1b1530', '#3d2f6b', '#f2d77a', '#e0c35e'] },
);
// ── 2부·3부 메인 줄기 (일반), 새 테마, 숨은 던전 (hidden: 열리기 전에는 던전 목록에 보이지 않고, 테마 메달에 들어가지 않는다) ──
DUNGEONS.push(
  { id: 'meteor',   n: '운석 낙하지점', floors: 25, lv: [70, 86], types: [6, 14, 18, 9], mode: 'normal',
    bosses: [385], mid: { floors: [13], pool: [386] }, wx: [['fog', 0.2], ['sun', 0.1]], pal: ['#1d1a2e', '#3f3a66', '#c9b9f0', '#b3a2e0'] },
  { id: 'zerodeep', n: '에리어 제로 최심부', floors: 30, lv: [90, 100], types: null, mode: 'normal',
    bosses: [1024], mid: { floors: [20], pool: [1005, 1006, 1009, 1010] }, wx: [['fog', 0.2]], pal: ['#10201f', '#25453f', '#9fe0d0', '#86cbbb'] },
  // 끝없는 던전 (v1.05): 로그라이크. Lv1로 혼자 들어가 끝없이 내려간다 (지닌 물건·가방 5개·영양제와 구미는 가져간다, 동료는 20층마다 합류)
  //  floors는 적이 Lv100이 되는 층 (도감·던전 정보용, 실제로는 끝이 없다)
  { id: 'endless', n: '끝없는 던전', floors: 50, lv: [3, 100], types: null, mode: 'rogue', startLv: 1, req: 'zerodeep', endless: true, noMedal: true, smartAI: true,
    wx: [['fog', 0.08], ['rain', 0.06], ['sand', 0.06], ['snow', 0.06]], pal: ['#1a1430', '#3a2c62', '#c7b6ff', '#a996ee'] },
  { id: 'watercity', n: '물의 도시',    floors: 25, lv: [40, 52], types: [11, 16, 14, 3], mode: 'normal', theme: '물의 도시의 수호신',
    bosses: [381], mid: { floors: [20], pool: [380, 648] }, extra: [380, 381], wx: [['rain', 0.35]], pal: ['#1a3346', '#2f6087', '#cfe3ef', '#b6d0e0'] },
  { id: 'genelab',  n: '유전자 연구소', floors: 25, lv: [55, 70], types: [14, 1, 13, 9, 6], mode: 'normal', theme: '만들어진 포켓몬',
    bosses: [150], mid: { floors: [20], pool: [151] }, wx: [['fog', 0.1]], pal: ['#202a33', '#47596b', '#c7d3dd', '#b2bfcb'] },
  { id: 'kalos',    n: '생명과 파괴의 숲', floors: 25, lv: [60, 74], types: [18, 17, 16, 5, 12], mode: 'normal', theme: '칼로스의 질서',
    bosses: [718], mid: { floors: [20], pool: [716, 717] }, wx: [['fog', 0.2], ['rain', 0.15]], pal: ['#1f2a20', '#3f5c3e', '#cfe0b8', '#b8cca0'] },
  { id: 'hero',     n: '영웅의 숲',     floors: 25, lv: [72, 88], types: [18, 2, 9, 16, 17], mode: 'normal', theme: '가라르의 영웅',
    bosses: [890], mid: { floors: [20], pool: [888, 889] }, wx: [['fog', 0.3]], pal: ['#1c2230', '#3b4766', '#d6c8a0', '#c2b48a'] },
  { id: 'flower',   n: '꽃의 낙원',     floors: 10, lv: [15, 28], types: [12, 18, 7], mode: 'normal', theme: '숨은 던전', hidden: true,
    bosses: [492], mid: { floors: [6], pool: [251] }, wx: [['sun', 0.3]], pal: ['#2a3d24', '#5c8a45', '#f2dce8', '#e6c4d6'] },
  { id: 'crescent', n: '초승달 섬',     floors: 12, lv: [40, 54], types: [14, 17, 8, 18], mode: 'normal', theme: '숨은 던전', hidden: true,
    bosses: [488], mid: { floors: [8], pool: [491] }, wx: [['fog', 0.35]], pal: ['#1b1d33', '#3c3f6e', '#e6e1b0', '#d0ca95'] },
  { id: 'crystaldeep', n: '수정 동굴 심층', floors: 20, lv: [56, 72], types: [6, 18, 14, 8], mode: 'normal', theme: '숨은 던전', hidden: true,
    bosses: [719], mid: { floors: [12], pool: [720] }, wx: [['fog', 0.2]], pal: ['#24203a', '#4f4785', '#e3dcf7', '#ccc2ef'] },
  { id: 'factory',  n: '고대 공장',     floors: 20, lv: [56, 72], types: [9, 13, 7, 1], mode: 'normal', theme: '숨은 던전', hidden: true,
    bosses: [801, 809], mid: { floors: [12], pool: [808, 649] }, wx: [], pal: ['#2a2622', '#5a5148', '#d2c4ae', '#bfb098'] },
  { id: 'seatemple', n: '바다의 신전',  floors: 20, lv: [66, 82], types: [11, 6, 16], mode: 'normal', theme: '숨은 던전', hidden: true,
    bosses: [490], mid: { floors: [12], pool: [489] }, wx: [['rain', 0.4]], pal: ['#0f2433', '#1f4f6e', '#9fd0e6', '#86bcd4'] },
  { id: 'magma',    n: '불꽃 산 심층',  floors: 20, lv: [64, 80], types: [10, 9, 6, 5], mode: 'normal', theme: '숨은 던전', hidden: true,
    bosses: [485], mid: { floors: [12], pool: [721] }, wx: [['sun', 0.5], ['sand', 0.15]], pal: ['#3a1612', '#7a2e1c', '#e0a070', '#cc8a5a'] },
);
// ── 메가 진화의 탑: 일반 적이 모두 메가진화한 모습 (megaAll), 메가스톤이 megaMul배 잘 나온다 (목록 끝에 추가) ──
DUNGEONS.push(
  { id: 'mega', n: '메가 진화의 탑', floors: 15, lv: [80, 90], types: null, mode: 'normal', theme: '메가진화',
    megaAll: true, megaMul: 3, bosses: [384], mid: { floors: [10], pool: [150, 380, 381, 491, 719, 807] },
    wx: [['sun', 0.1], ['rain', 0.1], ['sand', 0.1], ['snow', 0.1]], pal: ['#24183a', '#4d3478', '#f0c8f0', '#dcb0dc'] },
);
// ── 이야기의 짧은 새 던전 (1부의 기믹 장 넷, 2부의 새 장 셋): 보스가 그 기믹을 쓴다 (js/data/gimmicks.js bossGimmicks). 목록 끝에 추가 ──
//  noMedal: 메달의 조건에 들어가지 않는다 (이미 받은 메달이 풀리지 않게)
DUNGEONS.push(
  { id: 'resonance', n: '울림의 계곡', en: 'Resonance Valley', floors: 6, lv: [20, 28], types: [2, 6, 9], mode: 'normal', noMedal: true, bosses: [448], wx: [['sand', 0.2]], pal: ['#4a2a22', '#8a4a36', '#d8a582', '#c49070'] },
  { id: 'sunruins', n: '햇살의 유적', en: 'Sunlit Ruins', floors: 6, lv: [26, 36], types: [16, 2, 14], mode: 'normal', noMedal: true, bosses: [784], wx: [['sun', 0.6]], pal: ['#5a4a26', '#9a8244', '#f0dfa8', '#dcc88c'] },
  { id: 'giantfield', n: '거인의 들판', en: "Giant's Field", floors: 7, lv: [36, 50], types: [9, 1, 5], mode: 'normal', noMedal: true, bosses: [884], wx: [['sand', 0.2], ['sun', 0.15]], pal: ['#4a2430', '#7c4a4e', '#c8b48a', '#b29e76'] },
  { id: 'prism', n: '결정의 틈새', en: 'Crystal Fissure', floors: 8, lv: [48, 57], types: [4, 6, 18], mode: 'normal', noMedal: true, bosses: [970], wx: [], pal: ['#22283e', '#4c5a8c', '#cfe4f0', '#b4cde0'] },
  { id: 'rift', n: '틈새의 회랑', en: 'Rift Corridor', floors: 7, lv: [70, 88], types: [8, 14, 17], mode: 'normal', noMedal: true, bosses: [94], wx: [['fog', 0.5]], pal: ['#1c1430', '#43306e', '#a48cc8', '#8f78b4'] },
  { id: 'cliff', n: '기억의 절벽', en: 'Cliff of Memories', floors: 8, lv: [72, 92], types: [6, 5, 16], mode: 'normal', noMedal: true, bosses: [248], wx: [['fog', 0.2], ['sand', 0.3]], pal: ['#33302c', '#6b6154', '#cbbfa6', '#b5a88e'] },
  { id: 'abyss', n: '빛의 심연', en: 'Abyss of Light', floors: 9, lv: [80, 98], types: [18, 14, 9], mode: 'normal', noMedal: true, bosses: [376], wx: [], pal: ['#1a2a3a', '#3f6480', '#d4eef0', '#b8d8dc'] },
);
const dungeonById = id => DUNGEONS.find(d => d.id === id);
// 탐험대 등급 (v0.91): 임무를 완료하면 탐험대 포인트가 쌓이고, 정해진 포인트에 닿으면 승급 (승급식 장면 + 선물)
// [이름, 아이콘, 필요 포인트, 승급 선물(창고로)]
const RANKS = [
  ['노멀', '🔰', 0, null],
  ['브론즈', '🥉', 25, { items: [['reviver', 2], ['elixir', 1]], money: 1000 }],
  ['실버', '🥈', 100, { items: [['hpup', 2], ['abcapsule', 1]], money: 3000 }],
  ['골드', '🥇', 250, { items: [['rainbowgummy', 1], ['abpatch', 1]], money: 5000 }],
  ['다이아', '💎', 600, { items: [['eggtm', 1], ['protein', 1], ['iron', 1], ['calcium', 1], ['zinc', 1], ['carbos', 1]], money: 8000 }],
  ['슈퍼', '⭐', 1250, { items: [['rainbowgummy', 2], ['amuletcoin', 1]], money: 12000 }],
  ['울트라', '🌟', 2250, { items: [['abpatch', 2], ['eggtm', 1]], money: 16000 }],
  ['하이퍼', '👑', 3750, { items: [['rainbowgummy', 3], ['hpup', 2], ['protein', 2], ['iron', 2], ['calcium', 2], ['zinc', 2], ['carbos', 2]], money: 20000 }],
  ['마스터', '🏆', 5000, { items: [['goldribbon', 1], ['abpatch', 3], ['rainbowgummy', 3]], money: 30000 }],
];
const rankOf = pts => { let r = 0; while (r + 1 < RANKS.length && pts >= RANKS[r + 1][2]) r++; return r; };
// 마스터 별 (v0.99): 마스터 랭크 뒤로 MASTER_STAR_PTS점마다 ★ 하나 (끝없이). 별이 오를 때마다 MASTER_STAR_GIFT
const MASTER_STAR_PTS = 2000, MASTER_STAR_GIFT = [['rainbowgummy', 1]];
const masterStars = pts => { const base = RANKS[RANKS.length - 1][2]; return pts >= base ? Math.floor((pts - base) / MASTER_STAR_PTS) : 0; };
// 등급 혜택: 게시판 의뢰 수·진행 중인 임무 수·상점 진열 칸 수(itemgrades.js 의 shop) (등급별, 울트라부터 최대), 임무 보상 돈 +5%씩, 골드부터 ★우대 의뢰 (보상 2배 + 좋은 물건, 포인트 2배)
// 노멀 브론즈 실버 골드 다이아 슈퍼 울트라 하이퍼 마스터
const RANK_BOARD = [3, 5, 7, 9, 11, 13, 15, 15, 15];
const RANK_MISSION_MAX = [3, 4, 5, 6, 6, 7, 8, 8, 8];
const RANK_STAR_FROM = 3;
const rankStarRate = r => (r < RANK_STAR_FROM ? 0 : 0.08 + 0.03 * (r - RANK_STAR_FROM));
// ── 하드모드: 엔딩을 보면 열린다. 엔딩 뒤의 레벨링 수단 ──
// 탐험대는 자기 레벨과 모습 그대로 경험치를 받는다. 적의 레벨은 던전마다 정해져 있고 (balance.js 의 hardLevels), 똑똑해지고 기술을 골라서 들고 나온다
// 물건은 마지막 막의 표, 돈·보물 상자·특훈 재료는 하드모드의 적 레벨에 맞춘다
// 하드 던전은 하드 탭에 따로 (balance.js 의 hardLevels 에 있는 던전만). 가방과 지닌 물건은 일반 던전처럼 가져간다 (v0.99, 예전에는 기본 아이템으로 시작)
const HARD_LIST = Object.keys(EX.data.balance.hardLevels);
const hardLv = id => EX.data.balance.hardLevels[id];
// 하드모드: 적이 더 빨리 다시 나타나고 (HARD_SPAWN 턴마다, 보통 30~45), 몬스터하우스가 2층부터 더 자주·한 층에 여럿
const HARD_SPAWN = [15, 25], HARD_HOUSE = { first: 0.4, more: 0.3, max: 3 };
// 보스의 HP·능력치 배율은 EX.data.balance.boss
// 하드모드 일반 적 (v0.99): HP 1.5배·능력치 1.1배 / 배고픔이 1.5배 빨리 닳는다 / 보스방에서 보스와 2칸 가까이 시작
const HARD_FOE = { hp: 1.5, stat: 1.1 }, HARD_BELLY_MUL = 1.5, HARD_BOSS_NEAR = 2;
// 클리어 보상은 테스트 중이라 아직 없음
const hardUnlocked = s => EX.systems.partner.ended(s);   // 한 번 열리면 회차를 넘겨도 열려 있다
// 진화 방법 바로잡기: 원본 데이터(PokeAPI)의 첫 줄만 읽어서, 특정 장소에서 레벨업하던 옛 방식이 'Lv25'로 들어가 있던 것
// 8세대부터 바뀐 원작대로 진화의 돌로 (천둥의돌: 자포코일·대코파스·투구뿌논 / 리프의돌: 리피아 / 얼음의돌: 글레이시아·모단단게)
// 밀로틱은 고운비늘을 지니고 통신교환 → 연결의끈. [진화 전, 진화 후, 레벨, 아이템(1 진화의돌 · 2 연결의끈)]
const EVO_FIX = [[82, 462, 0, 1], [299, 476, 0, 1], [737, 738, 0, 1], [739, 740, 0, 1], [133, 470, 0, 1], [133, 471, 0, 1], [349, 350, 0, 2]];
for (const [from, to, lv, item] of EVO_FIX) { const e = DATA.species[from] && DATA.species[from].v.find(v => v[0] === to); if (e) { e[1] = lv; e[2] = item; } }
// 일반·테마 던전의 적 레벨은 balance.js 의 dungeonLv. 표에 적힌 lv 는 기존 게임의 값이고 최종 보스가 메가진화하는 던전을 가르는 데만 쓴다 (tableLv, js/dungeon/boss.js)
for (const dg of DUNGEONS) if (dg.mode === 'normal') { dg.tableLv = dg.lv; dg.lv = EX.data.balance.dungeonLv[dg.id].slice(); }
// 던전 등급 (의뢰·구조 보상에 쓴다): 메인 스토리 던전을 레벨 순으로 0, 1, 2… 테마·숨은 던전은 최고 레벨이 같거나 바로 위인 메인 던전의 등급
const MAIN_LINE = DUNGEONS.filter(d => d.mode === 'normal' && !d.theme && !d.endless && !d.noMedal).sort((a, b) => a.lv[1] - b.lv[1]);
function dungeonTier(dg) {
  const i = MAIN_LINE.findIndex(d => d.lv[1] >= dg.lv[1]);
  return i < 0 ? MAIN_LINE.length - 1 : i;
}
const hasSprite = id => !!DATA.species[id];
// 최종·중간 보스 후보 (스프라이트가 있는 포켓몬만)
const bossPool = dg => (dg.bosses || []).filter(hasSprite);
const midPool = dg => (dg.mid ? dg.mid.pool : []).filter(hasSprite);
// 테마 시리즈로 일반 적에 섞이는 포켓몬: 최종·중간 보스 후보는 빼고 (보스가 잡몹으로 나오지 않게)
const extraPool = dg => (dg.extra || []).filter(id => hasSprite(id) && !bossPool(dg).includes(id) && !midPool(dg).includes(id));

// 날씨: 던전마다 어울리는 날씨만 확률적으로 등장 (층마다 결정)
const SAND_EVERY = 8;   // 모래바람 데미지 간격 (턴). WEATHERS.sand 설명과 같이 바꾼다
const WEATHERS = {
  sun:  { n: '쾌청',     icon: '☀', d: '불꽃 기술 1.5배, 물 기술 0.5배. 얼음 상태가 되지 않는다. 솔라빔을 모으지 않고 쏠 수 있다.' },
  rain: { n: '비',       icon: '🌧', d: '물 기술 1.5배, 불꽃 기술 0.5배.' },
  sand: { n: '모래바람', icon: '🌪', d: '바위·땅·강철 타입이 아니면 8턴마다 '+EX.data.balance.fixed.weather+' 데미지. 바위 타입의 특수방어 2단계 상승.' },
  snow: { n: '설경',     icon: '❄', d: '얼음 타입의 방어 1.5배. 얼음 타입이 아니면 추위로 배가 1.5배 빨리 고파진다.' },
  fog:  { n: '안개',     icon: '🌫', d: '모든 기술의 명중률 0.9배. 통로에서 시야가 1칸 좁아진다.' },
  // 원시회귀·레쿠쟈 전용 날씨: 부른 포켓몬이 쓰러지기 전에는 다른 날씨로 바뀌지 않는다 (base: 그 날씨의 효과도 함께)
  hsun: { n: '아주 강한 햇살', icon: '🔆', base: 'sun', d: '쾌청 효과에 더해 물 타입 공격 기술이 증발해서 실패한다. 부른 포켓몬이 쓰러지기 전에는 다른 날씨로 바뀌지 않는다.' },
  hrain: { n: '강한 비', icon: '⛈', base: 'rain', d: '비 효과에 더해 불꽃 타입 공격 기술이 꺼져서 실패한다. 부른 포켓몬이 쓰러지기 전에는 다른 날씨로 바뀌지 않는다.' },
  wind: { n: '난기류', icon: '🌀', d: '비행 타입이 약점(전기·얼음·바위)에 보통 데미지만 받는다. 부른 포켓몬이 쓰러지기 전에는 다른 날씨로 바뀌지 않는다.' },
  // 끝없는 던전 규칙 '거친 날씨' (v1.05): 기본 날씨보다 센 날씨 (전용 날씨와 달리 다른 날씨로 바뀐다)
  hsand: { n: '거센 모래바람', icon: '🌪', base: 'sand', d: '모래바람 효과에 더해, 바위·땅·강철 타입이 아니면 배가 1.5배 빨리 고파진다.' },
  hail:  { n: '싸라기눈', icon: '🌨', base: 'snow', d: '설경 효과에 더해, 얼음 타입이 아니면 8턴마다 '+EX.data.balance.fixed.weather+' 데미지.' },
  hfog:  { n: '짙은 안개', icon: '🌫', base: 'fog', d: '모든 기술의 명중률 0.8배. 통로에서 시야가 1칸 좁아진다.' },
};
const EXTREME_WX = ['hsun', 'hrain', 'wind'];
const WX_BLOCK = { hsun: 11, hrain: 10 };   // 그 날씨에서 실패하는 공격 기술 타입
const wxBase = w => (w && WEATHERS[w] && WEATHERS[w].base) || w;
let CUR_WEATHER = null;
// ── 필드 (v0.100): 그래스필드·미스트필드·일렉트릭필드·사이코필드. TERRAIN_TURNS턴 동안 (층을 옮기거나 다른 필드가 깔리면 끝난다)
//  땅에 있는 포켓몬(비행 타입·부유 특성이 아닌)에게만 효과
const TERRAINS = {
  grassy:   { n: '그래스필드',   icon: '🌿', type: 12, d: '땅에 있는 포켓몬은 8턴마다 최대 HP의 1/16을 회복하고, 풀 기술의 위력이 1.3배. 지진·땅고르기·매그니튜드에 받는 데미지 절반.' },
  misty:    { n: '미스트필드',   icon: '🌸', type: 18, d: '땅에 있는 포켓몬은 상태이상·혼란에 걸리지 않고, 드래곤 기술에 받는 데미지가 절반.' },
  electric: { n: '일렉트릭필드', icon: '⚡', type: 13, d: '땅에 있는 포켓몬은 잠들지 않고, 전기 기술의 위력이 1.3배.' },
  psychic:  { n: '사이코필드',   icon: '🔮', type: 14, d: '땅에 있는 포켓몬은 선제기(전광석화 등)를 맞지 않고, 에스퍼 기술의 위력이 1.3배.' },
};
let CUR_TERRAIN = null;
// ── 물·용암 웅덩이 (v0.100, 원작 던전처럼): 맵 타일 2 = 물, 3 = 용암. 벽 자리를 대신해 생겨서 길을 막지 않는다
//  들어갈 수 있는 포켓몬: 물은 물 타입, 용암은 불꽃 타입, 비행 타입·부유 특성은 둘 다. 자동 탐색은 웅덩이를 지나는 길로 가지 않는다
const LIQUIDS = { 2: { id: 'water', n: '물', types: [11], icon: '💧' }, 3: { id: 'lava', n: '용암', types: [10], icon: '🔥' } };
const LIQUID_LAVA_DG = new Set(['volcano', 'magma']);   // 용암 던전 (원작 타일셋의 두 번째 지형이 용암)
const LIQUID_NONE_DG = new Set(['rift', 'cliff', 'sky', 'ultra', 'mega', 'summit', 'twilight', 'coronet', 'crescent']);   // 웅덩이 없음 (탑·하늘·허공 지형)
// 던전 테마별 웅덩이 (v0.100): chance 층마다 생길 확률 / small 방·복도 둘레 웅덩이 수 / smallSize 하나의 칸 수 / lakes 벽 속 큰 호수 수(0이면 없는 층도) / lakeSize
const LIQUID_THEMES = {
  sea:    { chance: 0.95, small: [8, 16],  smallSize: [3, 14], lakes: [1, 3], lakeSize: [40, 120] },   // 바다·물가: 큰 호수가 많다
  marsh:  { chance: 0.9,  small: [12, 20], smallSize: [3, 12], lakes: [1, 2], lakeSize: [30, 80] },    // 늪
  field:  { chance: 0.7,  small: [6, 12],  smallSize: [3, 10], lakes: [0, 2], lakeSize: [25, 70] },    // 숲·들판·협곡 (기본)
  lava:   { chance: 0.8,  small: [6, 12],  smallSize: [3, 10], lakes: [0, 2], lakeSize: [20, 60] },    // 화산
  cave:   { chance: 0.6,  small: [4, 10],  smallSize: [2, 8],  lakes: [0, 1], lakeSize: [20, 45] },    // 동굴·유적·탑: 작은 웅덩이 위주, 호수는 드물게
  ice:    { chance: 0.5,  small: [4, 8],   smallSize: [2, 8],  lakes: [0, 1], lakeSize: [20, 40] },    // 설산
  desert: { chance: 0.4,  small: [2, 6],   smallSize: [2, 6],  lakes: [0, 1], lakeSize: [15, 30] },    // 사막: 가끔 오아시스
};
const LIQUID_THEME_OF = {
  beach: 'sea', storm: 'sea', whirl: 'sea', seafloor: 'sea', watercity: 'sea', seatemple: 'sea',
  swamp: 'marsh', volcano: 'lava', magma: 'lava', desert: 'desert', frost: 'ice', crown: 'ice',
  crystal: 'cave', mine: 'cave', trial: 'cave', mystery: 'cave', eternal: 'cave', ruins: 'cave', spiral: 'cave', zerodeep: 'cave', meteor: 'cave',
  resonance: 'cave', sunruins: 'cave', prism: 'cave', abyss: 'cave', factory: 'cave', crystaldeep: 'cave', genelab: 'cave', burned: 'cave', twofist: 'cave',
};
const liquidTheme = dg => LIQUID_THEMES[LIQUID_THEME_OF[dg && (dg.look || dg.id)] || 'field'];
const liquidTileOf = dg => (!dg || LIQUID_NONE_DG.has(dg.look || dg.id) ? 0 : LIQUID_LAVA_DG.has(dg.look || dg.id) ? 3 : 2);   // look: 끝없는 던전이 그 층에 빌린 던전
const canCross = (c, tile) => !!c && !(tile === 3 && c.ally && EX.systems.skills.mod(c, 'noLava')) && (!!EX.systems.skills.mod(c, 'cross') || c.types.includes(3) || (typeof abilityOf === 'function' && abilityOf(c).levitate) || LIQUIDS[tile].types.some(t => c.types.includes(t)));
const TERRAIN_TURNS = 100;   // 필드가 이어지는 턴 (기술·특성 모두, 다시 깔면 처음부터)
// ── 끝없는 던전 (v1.05) ──
//  적 레벨: 1층 Lv3에서 층마다 약 2씩 올라 50층에 Lv100, 그 뒤로는 층마다 +1 (레벨 한계 없음, 탐험대도 Lv100을 넘어 자란다)
//  탐험대: Lv1로 시작. 영양제·구미로 올린 능력치는 레벨에 비례 (mechanics.js boostedStats). 동료는 20층 보스마다 한 명씩 리더와 같은 레벨로
//  던전 안에서 먹은 구미는 그 탐험 동안만: EX.data.balance.endlessGummy
//  10층마다 보스(전설). 쓰러뜨리면 계단에서 돌아갈 수 있다. 11층부터 10층마다 특수 규칙 하나
const ENDLESS = { lv1: 3, maxFloor: 50, afterStep: 2, gummyW: 0.7, bossEvery: 10, allyEvery: 20, allyMax: 3, carry: 5, poolN: 12, endMinFloor: 10 };
// 끝날 때 도달 보상의 몫: 10층 미만은 없음. 1~50층은 5층마다, 51~100층은 3층마다, 101층부터는 2층마다 하나 (깊을수록 층당 효율이 좋다)
const endlessShares = f => f < ENDLESS.endMinFloor ? 0 : Math.floor(Math.min(f, 50) / 5 + Math.max(0, Math.min(f, 100) - 50) / 3 + Math.max(0, f - 100) / 2 + 1e-9);
const endlessPay = f => endlessShares(f) * EX.data.balance.endlessPay;
const endlessLv = f => f <= ENDLESS.maxFloor ? Math.round(ENDLESS.lv1 + (f - 1) * (MAX_LEVEL - ENDLESS.lv1) / (ENDLESS.maxFloor - 1)) : Math.min(ENDLESS_MAX_LEVEL, MAX_LEVEL + (f - ENDLESS.maxFloor) * ENDLESS.afterStep);
const endlessGummyAmt = k => EX.data.balance.endlessGummy[k === 'maxhp' ? 'hp' : 'stat'];
const endlessGummyCap = k => EX.data.balance.endlessGummy[k === 'maxhp' ? 'capHp' : 'capStat'];
const ENDLESS_RULES = {
  hp:    { n: '단단한 적',   icon: '🛡', d: '적의 HP가 1.5배' },
  stat:  { n: '사나운 적',   icon: '⚔', d: '적의 공격·방어·특수공격·특수방어가 1.2배' },
  many:  { n: '북적이는 층', icon: '👥', d: '적이 1.5배 많고 더 빨리 다시 나타난다' },
  house: { n: '몬스터하우스', icon: '🏚', d: '층마다 몬스터하우스가 꼭 생긴다' },
  heal:  { n: '메마른 땅',   icon: '🥀', d: '탐험대가 회복하는 HP가 절반' },
  storm: { n: '거친 날씨',   icon: '🌪', d: '층마다 거센 모래바람(배고픔 1.5배)·싸라기눈(8턴마다 데미지)·짙은 안개(명중 0.8배) 중 하나' },
  trap:  { n: '함정 지대',   icon: '🪤', d: '함정이 2배, 밟으면 꼭 작동(발견한 함정도 80%). 마비 +10턴, 적이 받는 폭발 2배, 배고픔 30' },
  gummy: { n: '구미 풍년',   icon: '🍬', d: '층마다 구미가 2개 더 놓여 있다 (좋은 규칙)' },
};
const ENDLESS_RULE_W = { hp: 3, stat: 3, many: 3, house: 2, heal: 2, storm: 2, trap: 2, gummy: 2 };
// 그 층의 규칙 (1~10층은 없음). run.eRules에 10층 구간마다 정해 둔다 (이어하기에도 같은 규칙)
function endlessRule(run, f) {
  const b = Math.floor((f - 1) / 10); if (b < 1) return null;
  run.eRules = run.eRules || {};
  if (!run.eRules[b]) { const prev = run.eRules[b - 1]; run.eRules[b] = weighted(Object.entries(ENDLESS_RULE_W).filter(([k]) => k !== prev)); }
  return run.eRules[b];
}
function rollWeather(dg) {
  let r = Math.random();
  for (const [w, p] of dg.wx || []) { if ((r -= p) < 0) return w; }
  return null;
}
