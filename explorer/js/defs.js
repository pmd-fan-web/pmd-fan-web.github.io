// 게임 정의: 아이템, 던전, 상수
'use strict';

// 게임 버전: 업데이트할 때 올리고, explorer/index.html 의 explorer/ 파일에 붙은 ?v= 도 같은 값으로 바꾼다
// (친구와 구조 코드·오늘의 도전을 주고받으려면 버전이 같아야 한다)
const GAME_VERSION = '0.9';   // 새 게임의 버전 (기존 게임과 따로 센다)
// 버전 비교: '0.25' > '0.9' 처럼 숫자로 비교한다
function cmpVer(a, b) {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return Math.sign(d); }
  return 0;
}
const GAME_DATE = '2026-12-28';
const VERSION_NOTES = [   // 새 게임의 변경 내역. 비어 있으면 설정의 정보의 버튼이 숨는다
];

// 스프라이트: jsDelivr(무료 CDN)로 불러오고, 실패하면 GitHub 원래 주소로 한 번 더 (사람이 몰리면 GitHub raw는 속도 제한이 있다)
const SPRITE_RAW = 'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master';
const SPRITE_BASE = 'https://cdn.jsdelivr.net/gh/PMDCollab/SpriteCollab@master';
const spriteFallback = url => url.replace(SPRITE_BASE, SPRITE_RAW);
// 저장소에 둔 던전 그림 (SpriteCollab에 없는 모습): 번호 → { path: 폴더, dy: 그리는 높이 보정 (프레임 위아래 여백을 잘라 낸 만큼), idleOnly: 대기 동작만 있음 }
const LOCAL_SPRITES = { 1249: { path: 'sprites/1249/', dy: -28, idleOnly: true } };
const TILE = 24;
const BAG_BASE = 16, BAG_STEP = 4, BAG_LIMIT = 48;
const STORAGE_BASE = 300, STORAGE_STEP = 40, STORAGE_LIMIT = 5000;
const STORAGE_OLD_LIMIT = 1000, STORAGE_BIG_STEP = 100;   // v1.07: 1000칸부터는 100칸씩, 값은 980→1000칸 확장 값으로 고정 (최대 5000칸)   // v0.44: 기본 40 → 300. v0.100: 한 번에 20 → 40칸, 최대 660 → 1000칸 (18단계, 마지막은 980 → 1000)
const OLD_STORAGE_BASE = 40;   // v0.43까지의 기본 (옛 세이브의 확장 단계 계산용)
const bagMax = () => (typeof Game !== 'undefined' && Game.save && Game.save.bagMax) || BAG_BASE;
// 확장 비용: 가방은 확장할수록 두 배씩, 창고는 1.5배씩 (v0.100, ₽10 단위로 반올림)
// 칸 수가 단계 사이에 있으면 (창고에 칸보다 많이 들어 있던 세이브 등) 지금 단계로 센다: 비용은 늘 정수, 확장하면 다음 단계 칸 수로 (v0.99 수정)
const upStep = (cur, base, step) => Math.max(0, Math.floor((cur - base) / step));
const bagUpgradeCost = cur => 300 * 2 ** upStep(cur, BAG_BASE, BAG_STEP);
const storageUpgradeCost = cur => Math.round(200 * 1.5 ** upStep(Math.min(cur, STORAGE_OLD_LIMIT - 1), STORAGE_BASE, STORAGE_STEP) / 10) * 10;
const bagNext = cur => BAG_BASE + (upStep(cur, BAG_BASE, BAG_STEP) + 1) * BAG_STEP;
const storageNext = cur => cur >= STORAGE_OLD_LIMIT ? Math.min(STORAGE_LIMIT, cur + STORAGE_BIG_STEP) : Math.min(STORAGE_OLD_LIMIT, STORAGE_BASE + (upStep(cur, STORAGE_BASE, STORAGE_STEP) + 1) * STORAGE_STEP);
const START_LEVEL = EX.data.balance.start.level;
const ROGUE_LEVEL = 5;
const rogueLv = dg => (dg && dg.startLv) || ROGUE_LEVEL;   // 로그라이크 입장 레벨 (청정의 탑은 Lv1)

// 방향: 스프라이트 시트 행 순서와 동일 (Down, DownRight, Right, UpRight, Up, UpLeft, Left, DownLeft)
const DIRS = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
const dirIndex = (dx, dy) => DIRS.findIndex(d => d[0] === Math.sign(dx) && d[1] === Math.sign(dy));

const TYPE_COLORS = ['#A8A77A', '#C22E28', '#A98FF3', '#A33EA1', '#E2BF65', '#B6A136', '#A6B91A', '#735797', '#B7B7CE',
  '#EE8130', '#6390F0', '#7AC74C', '#F7D02C', '#F95587', '#96D9D6', '#6F35FC', '#705746', '#D685AD'];
TYPE_COLORS[-1] = '#8c8c8c';   // 무속성 (타입 0: TYPE_COLORS[t - 1])

// 유틸 (아래 표들이 읽히면서 바로 쓰므로 여기에 둔다)
const rand = n => Math.floor(Math.random() * n);
const rint = (a, b) => a + rand(b - a + 1);
const pick = arr => arr[rand(arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function weighted(list) {
  const total = list.reduce((s, x) => s + x[1], 0);
  let r = Math.random() * total;
  for (const x of list) { if ((r -= x[1]) <= 0) return x[0]; }
  return list[list.length - 1][0];
}
const pad4 = n => String(n).padStart(4, '0');
// 객체에 그 키가 직접 있는지 ('constructor' 같은 이름으로 속이지 못하게: 서버·코드에서 온 값을 확인할 때)
const hasKey = (obj, k) => (typeof k === 'string' || typeof k === 'number') && Object.prototype.hasOwnProperty.call(obj, k);
// 리전폼(알로라·가라르·히스이·팔데아): 번호는 1101부터, species.f = [원래 번호, 스프라이트 폼 폴더]
const formOf = id => DATA.species[id] && DATA.species[id].f;
// 도감 번호: 0026 / 리전폼은 0026-1
const dexNo = id => { const f = formOf(id); return f ? `${pad4(f[0])}-${+f[1]}` : pad4(id); };
// 도감 순서: 리전폼은 원래 포켓몬 바로 뒤
const dexKey = id => { const f = formOf(id); return f ? f[0] + (+f[1]) / 100 : +id; };
const byDex = (a, b) => dexKey(a) - dexKey(b);
// SpriteCollab 폴더: 0026/ (이로치 0026/0000/0001/), 리전폼 0026/0001/ (이로치 0026/0001/0001/)
// 던전 그림이 없어 진화 전 포켓몬의 그림을 빌려 쓰는 포켓몬 안내 (species.sb)
// 초상화: 다른 모습(메가진화 등)은 Normal 초상화가 없으면 원래 모습의 것을 쓴다 (js/sprites.js portrait와 같은 조건)
const portraitNote = id => { const d = DATA.species[id] || {}; return d.fc && !(d.em || '').includes('N') && d.f ? L(`(초상화도 아직 없어서 ${spName(d.f[0])}의 것을 써요)`, `(No portrait yet either, so it uses ${spName(d.f[0])}'s)`) : L(`(초상화는 ${spName(id)}의 것)`, `(The portrait is ${spName(id)}'s own)`); };
const borrowNote = id => { const b = DATA.species[id]?.sb, d = DATA.species[id] || {}, rel = b && d.fc && d.f?.[0] === b ? L('원래 모습인', 'its base form') : b && d.f && DATA.species[b]?.f?.[0] === d.f[0] ? L('다른 모습인', 'its other form') : L('진화 전 모습인', 'its pre-evolution'); return b ? L(`🖼 아직 ${spName(id)}의 던전 그림이 없어서, 던전에서는 ${rel} ${spName(b)}의 그림으로 보여요. 종족값·타입·특성·기술은 ${spName(id)}의 것이 그대로 적용돼요. ${portraitNote(id)}`, `🖼 ${spName(id)} has no dungeon sprite yet, so in dungeons it looks like ${rel}, ${spName(b)}. Its own base stats, types, Abilities and moves still apply. ${portraitNote(id)}`) : ''; };
const spritePath = (id, shiny) => { const f = formOf(id); return f ? `${pad4(f[0])}/${f[1]}/${shiny ? '0001/' : ''}` : `${pad4(id)}/${shiny ? '0000/0001/' : ''}`; };
const spName = id => DATA.species[id]?.n || ('#' + id);
// 폼체인지·메가진화 모습(species.fc)은 따로 나오는 포켓몬이 아니다: 목록을 돌 때는 원래 포켓몬만 (js/forms.js)
const SPECIES_IDS = Object.keys(DATA.species).filter(id => !DATA.species[id].fc);
// 보이는 모습: 던전에서 모습이 바뀌면 c.fsp (그림·능력치·타입·이름), 원래 포켓몬 번호 c.sp는 저장·영입용으로 그대로
const looksOf = c => (c && c.fsp) || (c && c.sp);
// 원래 기술 (괴짜로 변신한 동안은 변신 전 기술. 세이브에는 이것을 남긴다)
const ownMoves = c => (c.tf ? c.tf.moves : c.moves);
// 변신(괴짜·변신 기술): 따라 한 능력치(HP 제외)에 이 배율, 빌린 기술의 PP는 TF_PP
const TF_STAT_MUL = 1.1, TF_PP = 10;
const typeName = t => (t ? DATA.types[t - 1] : L('무속성', 'Typeless'));   // 0: 무속성 (수평베기·진공베기)
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 한국어 조사
function josa(word, a, b) {
  const c = String(word).charCodeAt(String(word).length - 1);
  if (c < 0xac00 || c > 0xd7a3) return word + a;
  return word + (((c - 0xac00) % 28) ? a : b);
}
// 조사 자동 선택: jo('피카츄','을') → '피카츄를', jo('파이리','으로') → '파이리로'
function jo(word, t) {
  const w = String(word), c = w.charCodeAt(w.length - 1);
  let fin = 0;
  if (c >= 0xac00 && c <= 0xd7a3) fin = (c - 0xac00) % 28;
  else if (/[0-9]$/.test(w)) fin = [21, 8, 0, 16, 0, 0, 1, 8, 8, 0][+w.slice(-1)];
  const pairs = { '을': ['을', '를'], '이': ['이', '가'], '은': ['은', '는'], '과': ['과', '와'] };
  if (t === '으로') return w + (fin && fin !== 8 ? '으로' : '로');
  return w + (fin ? pairs[t][0] : pairs[t][1]);
}
