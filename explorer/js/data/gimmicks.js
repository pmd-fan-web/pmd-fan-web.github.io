// 배틀 기믹 표. 한 줄 = 기믹 하나. 게이지·발동·남은 턴·해제는 공통(systems/gimmicks.js), 다른 것은 effect 의 함수만(systems/gimmickfx.js)
//   n, en, icon, color   이름과 화면의 색
//   effect               하는 일: form 모습이 바뀐다 · tera 타입이 바뀐다 · dmax 커진다 · z 기술 하나가 Z기술이 된다
//   once                 이어지지 않고 기술 하나를 쓰고 끝난다. 바탕 기술을 고르고 그 턴을 쓴다 (js/dungeon/oneshot.js). warn: 보스가 한 턴 앞서 알리는 말
//   num                  balance.js 의 gimmick 에서 읽을 수치의 이름 { turns, deal 주는 데미지, take 받는 데미지 }
//   item                 이 물건을 지니면 쓸 수 있다. 없으면 모습을 정하는 물건(formTo)의 gimmick 표시로 찾는다 (js/forms.js)
//   worn                 탐험대는 기믹으로 쓰지 않는다: 그 물건을 지니고 있으면 (레쿠쟈는 화룡점정을 배우고 있으면) 마을과 던전에서 늘 그 모습이다 (js/forms.js alwaysForm). 보스만 기믹으로 쓴다
//   bar                  쓸 수 없는 종 (모습은 원래 종으로 본다)
'use strict';

EX.data.gimmicks = [
  { id: 'mega', n: '메가진화', en: 'Mega Evolution', icon: '♾️', color: '#ff9cf0', effect: 'form', num: 'mega', worn: true },
  { id: 'primal', n: '원시회귀', en: 'Primal Reversion', icon: '🌋', color: '#ffb36b', effect: 'form', num: 'mega', worn: true },
  { id: 'ultra', n: '울트라버스트', en: 'Ultra Burst', icon: '💠', color: '#fff1a0', effect: 'form', num: 'form' },
  { id: 'stellar', n: '스텔라폼', en: 'Stellar Form', icon: '🌈', color: '#bfe8ff', effect: 'form', num: 'form' },
  { id: 'tera', n: '테라스탈', en: 'Terastallization', icon: '💎', color: '#9fe8ff', effect: 'tera', num: 'tera', item: 'terapiece', bar: [1024] },
  { id: 'dmax', n: '다이맥스', en: 'Dynamax', icon: '🔺', color: '#ff4f7b', effect: 'dmax', num: 'dmax', item: 'dynaband', bar: [888, 889, 890] },
  { id: 'z', n: 'Z기술', en: 'Z-Move', icon: '🔷', color: '#7fd0ff', effect: 'z', num: 'z', once: true, warn: ['Z파워를 끌어올리고 있다! 곧 Z기술이 온다!', 'is gathering Z-Power! A Z-Move is coming!'] },
];

// 모습을 바꾸는 물건 가운데 기믹인 것 (PokeAPI 이름 → 기믹). 메가스톤은 모두 mega. 표에 worn 이 있으면 지닌 동안 늘 그 모습, 없으면 게이지로 발동한다.
// 여기 없는 것(백금옥·녹슨검·가면 등)은 힘을 끌어내는 것이 아니라 다른 모습이라 지니고 있으면 늘 그 모습이다
EX.data.gimmickForms = { 'kyogre-primal': 'primal', 'groudon-primal': 'primal', 'necrozma-ultra': 'ultra', 'terapagos-stellar': 'stellar' };

// 기믹을 쓰는 최종 보스 (던전 → 지니는 물건, tera 는 테라 타입. 없으면 자기 타입. start 는 HP 와 상관없이 처음부터 쓴 채로 나온다. move 는 바탕으로 쓸 기술이 없을 때 배우고 나오는 기술).
// 메가스톤이 있는 보스는 여기 적지 않아도 던전 표의 레벨이 66 이상인 던전에서 메가스톤을 지닌다 (js/dungeon/boss.js bossForm). 그 기믹의 장보다 먼저 열리는 던전은 넣지 않는다 (테스트가 검사한다)
EX.data.bossGimmicks = {
  resonance: { item: 'ms_lucario_mega' }, sunruins: { item: 'dragoniumz', move: 337 }, giantfield: { item: 'dynaband', start: true }, prism: { item: 'terapiece' },   // 기믹 장의 보스
  rift: { item: 'ms_gengar_mega' }, cliff: { item: 'dynaband', start: true }, abyss: { item: 'terapiece' },                    // 2부 새 장의 보스
  ruins: { item: 'dynaband' }, twofist: { item: 'dynaband' }, crown: { item: 'dynaband' },
  shrine: { item: 'terapiece', tera: 17 }, spiral: { item: 'terapiece', tera: 16 }, skyplain: { item: 'terapiece', tera: 3 }, areazero: { item: 'terapiece' },
  zerodeep: { item: 'stellarcrystal' },
  altar: { item: 'psychiumz', move: 94 }, ultra: { item: 'psychiumz', move: 94 },
};

// 다이맥스 기술: 타입 → 이름과 맞힌 뒤의 일. wx 날씨, field 필드, up 같은 편의 능력 +1, down 상대의 능력 -1 (본가 규칙)
EX.data.maxMoves = {
  1: { n: '다이어택', en: 'Max Strike', down: 6 }, 2: { n: '다이너클', en: 'Max Knuckle', up: 2, weak: true }, 3: { n: '다이제트', en: 'Max Airstream', up: 6 },
  4: { n: '다이애시드', en: 'Max Ooze', up: 4, weak: true }, 5: { n: '다이어스', en: 'Max Quake', up: 5 }, 6: { n: '다이록', en: 'Max Rockfall', wx: 'sand' },
  7: { n: '다이웜', en: 'Max Flutterby', down: 4 }, 8: { n: '다이할로우', en: 'Max Phantasm', down: 3 }, 9: { n: '다이스틸', en: 'Max Steelspike', up: 3 },
  10: { n: '다이번', en: 'Max Flare', wx: 'sun' }, 11: { n: '다이스트림', en: 'Max Geyser', wx: 'rain' }, 12: { n: '다이그래스', en: 'Max Overgrowth', field: 'grassy' },
  13: { n: '다이썬더', en: 'Max Lightning', field: 'electric' }, 14: { n: '다이사이코', en: 'Max Mindstorm', field: 'psychic' }, 15: { n: '다이아이스', en: 'Max Hailstorm', wx: 'snow' },
  16: { n: '다이드라군', en: 'Max Wyrmwind', down: 2 }, 17: { n: '다이아크', en: 'Max Darkness', down: 5 }, 18: { n: '다이페어리', en: 'Max Starfall', field: 'misty' },
  guard: { n: '다이월', en: 'Max Guard' },
};

// 거다이맥스 기술: 한 줄 = 종 하나. sp 가 다이맥스하면 타입 t 의 공격 기술이 위 표 대신 이 줄이 된다 (모습·크기·HP·턴은 다이맥스 그대로). fx 는 이펙트의 이름 (data/bigfx.js 의 own, 그림은 tools/fx/gmax.js)
//   맞은 상대: down 능력 -by(없으면 1), ail 상태이상(여럿이면 하나를 고른다), bind 가둔다(바로 옆), seed 씨뿌리기, yawn 하품, taunt 도발, pp 마지막 기술의 PP, unwall 벽을 없앤다
//   같은 편: heal 최대 HP 의 이만큼, cure 상태이상, screen 벽, crit 급소. calm 필드를 없앤다. chance 효과가 나올 확률(%). power 위력(본가), breaks 상대 특성 무시, through 방어를 뚫는다
//   본가에 없는 규칙으로 옮긴 줄은 끝에 적었다 (docs/architecture.md "거다이맥스")
EX.data.gmaxMoves = [
  { sp: 3, t: 12, n: '거다이편달', en: 'G-Max Vine Lash', fx: 'vinelash', seed: true },                       // 4턴 동안 풀 타입이 아니면 1/6 데미지
  { sp: 6, t: 10, n: '거다이옥염', en: 'G-Max Wildfire', fx: 'wildfire', ail: ['brn'] },                      // 4턴 동안 불꽃 타입이 아니면 1/6 데미지
  { sp: 9, t: 11, n: '거다이포격', en: 'G-Max Cannonade', fx: 'cannonade', bind: true },                       // 4턴 동안 물 타입이 아니면 1/6 데미지
  { sp: 12, t: 7, n: '거다이고혹', en: 'G-Max Befuddle', fx: 'befuddle', ail: ['psn', 'par', 'slp'] },
  { sp: 25, t: 13, n: '거다이만뢰', en: 'G-Max Volt Crash', fx: 'voltcrash', ail: ['par'] },
  { sp: 52, t: 1, n: '거다이금화', en: 'G-Max Gold Rush', fx: 'goldrush', ail: ['cnf'] },                     // 돈은 받지 않는다
  { sp: 68, t: 2, n: '거다이회심격', en: 'G-Max Chi Strike', fx: 'chistrike', crit: 1 },
  { sp: 94, t: 8, n: '거다이환영', en: 'G-Max Terror', fx: 'terror', bind: true },                          // 도망칠 수 없다
  { sp: 99, t: 11, n: '거다이포말', en: 'G-Max Foam Burst', fx: 'foamburst', down: 6, by: 2 },
  { sp: 131, t: 15, n: '거다이선율', en: 'G-Max Resonance', fx: 'resonance', screen: 'both' },
  { sp: 133, t: 1, n: '거다이포옹', en: 'G-Max Cuddle', fx: 'cuddle', ail: ['cnf'] },                       // 헤롱헤롱
  { sp: 143, t: 1, n: '거다이재생', en: 'G-Max Replenish', fx: 'replenish', heal: 1 / 4, chance: 50 },         // 먹은 열매가 돌아온다
  { sp: 569, t: 4, n: '거다이악취', en: 'G-Max Malodor', fx: 'malodor', ail: ['psn'] },
  { sp: 809, t: 9, n: '거다이융격', en: 'G-Max Meltdown', fx: 'meltdown', taunt: true },                      // 같은 기술을 연달아 못 쓴다
  { sp: 812, t: 12, n: '거다이난타', en: 'G-Max Drum Solo', fx: 'drumsolo', power: 160, breaks: true },
  { sp: 815, t: 10, n: '거다이화염구', en: 'G-Max Fireball', fx: 'fireball', power: 160, breaks: true },
  { sp: 818, t: 11, n: '거다이저격', en: 'G-Max Hydrosnipe', fx: 'hydrosnipe', power: 160, breaks: true },
  { sp: 823, t: 3, n: '거다이풍격', en: 'G-Max Wind Rage', fx: 'windrage', unwall: true, calm: true },
  { sp: 826, t: 14, n: '거다이천도', en: 'G-Max Gravitas', fx: 'gravitas', down: 8, by: 2 },                  // 중력
  { sp: 834, t: 11, n: '거다이암진', en: 'G-Max Stonesurge', fx: 'stonesurge', bind: true },                    // 스텔스록
  { sp: 841, t: 12, n: '거다이산격', en: 'G-Max Tartness', fx: 'tartness', down: 8 },
  { sp: 842, t: 12, n: '거다이감로', en: 'G-Max Sweetness', fx: 'sweetness', cure: true },
  { sp: 844, t: 5, n: '거다이사진', en: 'G-Max Sandblast', fx: 'sandblast', bind: true },
  { sp: 849, t: 13, n: '거다이감전', en: 'G-Max Stun Shock', fx: 'stunshock', ail: ['psn', 'par'] },
  { sp: 851, t: 10, n: '거다이백화', en: 'G-Max Centiferno', fx: 'centiferno', bind: true },
  { sp: 858, t: 18, n: '거다이천벌', en: 'G-Max Smite', fx: 'smite', ail: ['cnf'] },
  { sp: 861, t: 17, n: '거다이수마', en: 'G-Max Snooze', fx: 'snooze', yawn: true, chance: 50 },
  { sp: 869, t: 18, n: '거다이단원', en: 'G-Max Finale', fx: 'finale', heal: 1 / 6 },
  { sp: 879, t: 9, n: '거다이강철진', en: 'G-Max Steelsurge', fx: 'steelsurge', bind: true },                   // 강철 스텔스록
  { sp: 884, t: 16, n: '거다이감쇠', en: 'G-Max Depletion', fx: 'depletion', pp: 2 },
  { sp: 892, t: 17, n: '거다이일격', en: 'G-Max One Blow', fx: 'oneblow', through: true },
  { sp: 1250, t: 11, n: '거다이연격', en: 'G-Max Rapid Flow', fx: 'rapidflow', through: true },                // 우라오스 (연격의 자세)
];

// Z크리스탈: 한 줄 = 지닌 물건 하나. t 이 타입의 공격 기술이 move 가 된다
//   전용 Z기술의 자리 (아직 없다): sp [이 종만], base 이 기술만 바탕이 된다
EX.data.zCrystals = [
  { id: 'normaliumz', t: 1, n: '노말Z', en: 'Normalium Z', move: ['울트라대시어택', 'Breakneck Blitz'] },
  { id: 'fightiniumz', t: 2, n: '격투Z', en: 'Fightinium Z', move: ['전력무쌍격렬권', 'All-Out Pummeling'] },
  { id: 'flyiniumz', t: 3, n: '비행Z', en: 'Flyinium Z', move: ['파이널다이브클래시', 'Supersonic Skystrike'] },
  { id: 'poisoniumz', t: 4, n: '독Z', en: 'Poisonium Z', move: ['애시드포이즌딜리트', 'Acid Downpour'] },
  { id: 'groundiumz', t: 5, n: '땅Z', en: 'Groundium Z', move: ['라이징랜드오버', 'Tectonic Rage'] },
  { id: 'rockiumz', t: 6, n: '바위Z', en: 'Rockium Z', move: ['월즈엔드폴', 'Continental Crush'] },
  { id: 'buginiumz', t: 7, n: '벌레Z', en: 'Buginium Z', move: ['절대포식회전참', 'Savage Spin-Out'] },
  { id: 'ghostiumz', t: 8, n: '고스트Z', en: 'Ghostium Z', move: ['무한암야로의유인', 'Never-Ending Nightmare'] },
  { id: 'steeliumz', t: 9, n: '강철Z', en: 'Steelium Z', move: ['초월나선연격', 'Corkscrew Crash'] },
  { id: 'firiumz', t: 10, n: '불꽃Z', en: 'Firium Z', move: ['다이내믹풀플레임', 'Inferno Overdrive'] },
  { id: 'wateriumz', t: 11, n: '물Z', en: 'Waterium Z', move: ['슈퍼아쿠아토네이도', 'Hydro Vortex'] },
  { id: 'grassiumz', t: 12, n: '풀Z', en: 'Grassium Z', move: ['블룸샤인엑스트라', 'Bloom Doom'] },
  { id: 'electriumz', t: 13, n: '전기Z', en: 'Electrium Z', move: ['스파킹기가볼트', 'Gigavolt Havoc'] },
  { id: 'psychiumz', t: 14, n: '에스퍼Z', en: 'Psychium Z', move: ['맥시멈사이브레이커', 'Shattered Psyche'] },
  { id: 'iciumz', t: 15, n: '얼음Z', en: 'Icium Z', move: ['레이징지오프리즈', 'Subzero Slammer'] },
  { id: 'dragoniumz', t: 16, n: '드래곤Z', en: 'Dragonium Z', move: ['얼티메이트드래곤번', 'Devastating Drake'] },
  { id: 'darkiniumz', t: 17, n: '악Z', en: 'Darkinium Z', move: ['블랙홀이클립스', 'Black Hole Eclipse'] },
  { id: 'fairiumz', t: 18, n: '페어리Z', en: 'Fairium Z', move: ['러블리스타임팩트', 'Twinkle Tackle'] },
];

// 위력 표(balance.js 의 gimmick.z.power)를 따르지 않는 바탕 기술: 기술 번호 → Z기술의 본가 위력. 출처는 docs/architecture.md
EX.data.zPower = {
  12: 180, 32: 180, 42: 140, 67: 160, 72: 120, 90: 180, 167: 120, 175: 160, 179: 160, 198: 140, 216: 160, 218: 160, 222: 140, 283: 160, 311: 160, 329: 180, 331: 140, 333: 140, 350: 140,
  360: 160, 363: 160, 376: 160, 378: 190, 386: 160, 447: 160, 458: 140, 462: 190, 484: 160, 486: 160, 500: 160, 506: 160, 515: 180, 535: 160, 541: 140, 544: 180, 557: 220, 560: 170,
  614: 180, 616: 185, 681: 160, 687: 140, 718: 185, 742: 180, 799: 140, 805: 160, 813: 120, 818: 140, 911: 180,
};
