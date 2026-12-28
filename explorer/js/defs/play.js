// 공통 표: 층의 시설과 함정, 조작 키, 진화 계열, 능력·상태 이름. defs.js 에서 나눈 것이라 전역 이름을 그대로 쓴다
'use strict';

// 층의 적 레벨이 이 값 이상일 때만 등장 (초반 던전에서는 나오지 않음)
const FEATURE_LV = { trap: EX.systems.growth.dungeonLevel(14), shop: EX.systems.growth.dungeonLevel(14), house: EX.data.balance.houseLevel };
const SHOP_CHANCE = 0.1, HOUSE_CHANCE = 0.25;
const KECLEON = 352;
// 상점 켈리몬은 Lv KEEPER_LV. 도둑질하거나 공격하면 화를 낸다: 원작 켈리몬의 능력치 (EX.systems.growth.keeper), 이동은 한 턴에 두 칸 (공격은 한 번). 다음 층까지 새로 나오는 적은 모두 화난 켈리몬
const KEEPER_LV = 100;
const TRAPS = {
  psn:    { n: '독가시 함정', icon: '☠', d: '독 상태가 된다.' },
  slp:    { n: '수면 함정',   icon: '💤', d: '잠들어 버린다.' },
  par:    { n: '마비 함정',   icon: '⚡', d: '마비 상태가 된다.' },
  warp:   { n: '워프 함정',   icon: '🌀', d: '층 어딘가로 날아간다.' },
  blast:  { n: '폭발 함정',   icon: '💥', d: `주변 1칸의 모두가 휘말린다. 적은 ${EX.data.balance.trapBlast.damage} 데미지, 탐험대는 지금 HP의 절반. 불꽃타입은 그 절반.` },
  hunger: { n: '배고픔 함정', icon: '🍽', d: '배고픔이 20 줄어든다.' },
  summon: { n: '소환 함정',   icon: '📣', d: '주변에 적이 나타난다. (한 번만 작동)' },
  reset:  { n: '능력 리셋 함정', icon: '🔄', d: '오르거나 내려간 능력(랭크)이 모두 원래대로 돌아간다.' },
};
// 함정을 밟았을 때 작동할 확률: 모르는 함정 / 이미 발견한 함정
const TRAP_RATE = { hidden: 0.8, seen: 0.4 };
const TRAP_ALWAYS = ['reset'];
// 함정 종류 가중치 (v0.102 보강): 능력 리셋은 3배 잘 나오고, 함정이 없는 낮은 층에도 층마다 RESET_EXTRA 확률로 하나 더
const TRAP_W = { reset: 3 }, RESET_EXTRA = 0.35;
const TRAP_VISIBLE = ['reset'];   // 처음부터 보이는 함정 (능력 리셋: 떨어진 능력을 되돌리러 일부러 찾아가게)   // 늘 작동하는 함정 (능력 리셋: 일부러 밟아서 떨어진 능력을 되돌릴 수 있게)
// 열매·씨앗은 먹으면 배가 조금 찬다
const BERRY_BELLY = 5;
// 흡수 기술(흡수·기가드레인·드레인펀치 등)은 실제로 깎은 HP의 이만큼(%)을 회복한다
const DRAIN_PCT = 30;
const isEdible = it => /(열매|씨)$/.test(it.nKo || it.n) && !!it.use && it.use !== 'none';   // nKo: 영어로 바꾸기 전 이름 (js/lang.js)
// 모든 탐험대에게 주는 선물 (운영 보상): 서버 없이 게임 코드에 넣어 두고, 마을에 들어올 때 탐험대마다 한 번 창고로
// id: 한 번만 받게 하는 이름 (바꾸지 않는다) / until: 이 날(포함)까지만 / items: [아이템, 개수] / money: 돈
// 한 번이라도 탐험을 다녀온(2일째 이상) 탐험대만 받는다
const GLOBAL_GIFTS = [
  { id: 'v074-boss-recruit', until: '2026-10-06', note: '보스 영입 확률이 설명보다 낮게 계산되던 문제 보상', items: [['rainbowgummy', 5]], money: 0 },
];
const RESET_LEVEL = 5;   // 퇴화·초기화하면 돌아가는 레벨
// 진화 전 모습들 (가까운 순)
function preEvos(sp) {
  const out = [];
  let cur = sp;
  for (let i = 0; i < 4; i++) {
    const pre = Object.keys(DATA.species).map(Number).find(k => DATA.species[k].v.some(v => v[0] === cur));
    if (!pre || out.includes(pre)) break;
    out.push(pre); cur = pre;
  }
  return out;
}
// ── 던전 조작 키: 동작마다 기본 키, 설정의 정보에서 동작마다 키 하나를 바꿀 수 있다 (settings.keys) ──
const KEY_ACTIONS = [
  ['up', '위로 이동', ['ArrowUp', 'KeyW', 'Numpad8']], ['down', '아래로 이동', ['ArrowDown', 'KeyS', 'Numpad2']],
  ['left', '왼쪽으로 이동', ['ArrowLeft', 'KeyA', 'Numpad4']], ['right', '오른쪽으로 이동', ['ArrowRight', 'KeyD', 'Numpad6']],
  ['upleft', '왼쪽 위로 이동', ['KeyQ', 'Numpad7', 'Home']], ['upright', '오른쪽 위로 이동', ['KeyE', 'Numpad9', 'PageUp']],
  ['downleft', '왼쪽 아래로 이동', ['KeyZ', 'Numpad1', 'End']], ['downright', '오른쪽 아래로 이동', ['KeyC', 'Numpad3', 'PageDown']],
  ['turn', '방향만 바꾸기 (누른 채로 방향 키)', ['ShiftLeft', 'ShiftRight']],
  ['attack', '공격', ['Space', 'Enter', 'NumpadEnter']],
  ['skill1', '기술 1', ['Digit1']], ['skill2', '기술 2', ['Digit2']], ['skill3', '기술 3', ['Digit3']], ['skill4', '기술 4', ['Digit4']],
  ['auto', '자동 (이동 / 전투 한 턴)', ['KeyO']], ['fight', '자동 전투 한 턴', ['Tab', 'KeyF']], ['rest', '휴식', ['KeyR']],
  ['wait', '대기', ['KeyX', 'Numpad5', 'Period']], ['stairs', '계단', ['KeyG']], ['bag', '가방', ['KeyI', 'KeyB']],
  ['party', '동료', ['KeyV']], ['quick', '빠른 사용', ['KeyT']], ['gimmick', L('배틀 기믹', 'Battle gimmick'), ['Digit5']], ['map', '지도', ['KeyN']], ['look', '조사', ['KeyK']],
  ['missions', '임무', ['KeyJ', 'KeyL']], ['status', '탐험대 상태', ['KeyP']], ['log', '메시지 기록', ['Semicolon', 'KeyU']],
  ['dginfo', '던전 정보', ['KeyY']], ['help', '도움말', ['KeyH', 'Slash']], ['menu', '메뉴', ['KeyM']],
];
const MOVE_ACTION_DIR = { down: 0, downright: 1, right: 2, upright: 3, up: 4, upleft: 5, left: 6, downleft: 7 };
// 키 → 동작 (바꾼 동작은 기본 키 대신 바꾼 키, 다른 동작에 같은 키가 있으면 바꾼 쪽이 이긴다). Escape는 늘 메뉴
function keyActionMap(custom = {}) {
  const map = {};
  for (const [a, , def] of KEY_ACTIONS) for (const c of (custom[a] ? [] : def)) map[c] = a;
  for (const [a, c] of Object.entries(custom)) if (c) map[c] = a;
  map.Escape = 'menu';
  return map;
}
// 그 동작에 실제로 쓰이는 키 (다른 동작이 가져간 기본 키는 뺀다)
function keysOf(action, custom = {}) {
  const map = keyActionMap(custom);
  return Object.keys(map).filter(c => map[c] === action && c !== 'Escape');
}
const KEY_NAMES = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', Enter: 'Enter', NumpadEnter: L('숫자패드 Enter', 'Numpad Enter'), Semicolon: ';', Slash: '/', Period: '.', Comma: ',', Tab: 'Tab', Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Quote: "'", Backslash: '\\', ShiftLeft: 'Shift', ShiftRight: 'Shift' };
const keyLabel = code => KEY_NAMES[code] || code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, L('숫자패드 ', 'Numpad '));
// 교배기술: 그 포켓몬과 진화 전 모습들의 교배기술 (js/eggmoves.js). 모습(폼)은 원래 포켓몬 기준
function eggMovesOf(sp) {
  const base = DATA.species[sp]?.f ? DATA.species[sp].f[0] : sp;
  const ids = [base, ...preEvos(base)];
  const champ = typeof CHAMP_EGG !== 'undefined' ? [...(CHAMP_EGG[sp] || []), ...(CHAMP_EGG[base] || [])] : [];   // 포켓몬 챔피언스 기준으로 더한 기술 (js/champmoves.js)
  return [...new Set([...ids.flatMap(x => (typeof EGG_MOVES !== 'undefined' && EGG_MOVES[x]) || []), ...champ])].filter(m => DATA.moves[m]);
}
// 진화 계열 전체 (가장 처음 모습부터 모든 진화형까지, 갈래 진화 포함)
const familyCache = {};
function evoFamily(sp) {
  sp = +sp;
  if (familyCache[sp]) return familyCache[sp];
  const pre = preEvos(sp), root = pre.length ? pre[pre.length - 1] : sp, out = [], todo = [root];
  while (todo.length) { const x = todo.shift(); if (out.includes(x) || !DATA.species[x]) continue; out.push(x); todo.push(...DATA.species[x].v.map(v => v[0])); }
  for (const x of out) familyCache[x] = out;
  return out;
}
// 이로치: 적이 이 확률로 색이 다른 모습으로 등장 (스프라이트가 있는 경우)
// 던전 컨셉·추가 목록에 든 전설(코스모그·코스모움·타입:널)이 그 층의 적 후보로 남을 확률 (뽑힌 뒤 이 확률로만 남긴다)
const LEGEND_CONCEPT_RATE = 0.2;
const SHINY_CHANCE = 1 / 80;
// 빛나는부적 (v0.100~): 도감 완성 업적을 이루면 지니지 않아도 늘 이로치 확률 2배. 예전에 상점에서 산 부적은 이 값으로 돌려준다
const SHINY_CHARM_MUL = 2, SHINY_CHARM_PRICE = 50000;
const hasShinyCharm = s => !!(s && s.ach && s.ach.dexAll);
// 보스가 부하 없이 혼자, 레벨 보정(+3) 없이 나오는 던전 (첫 던전: 작은 숲, 하드 제외)
const BOSS_SOLO = new Set(['forest']);
// 바람: 한 층에 오래 머물면 경고 후 던전 밖으로 날려간다 (쓰러진 것과 같은 패널티)
const WIND = { warn: [700, 850, 950], limit: 1000 };
// 던전마다 바람 시간 (dg.wind: 날려가는 턴. 경고도 같은 비율로 늦게. 청정의 탑 2000턴)
const windOf = dg => dg && dg.wind ? { warn: WIND.warn.map(w => Math.round(w * dg.wind / WIND.limit)), limit: dg.wind } : WIND;
// 보스: 일반 던전은 마지막 층, 로그라이크는 10층마다와 마지막 층
const BOSSES = { forest: 12, beach: 99, crystal: 302, plains: 807, swamp: 89, volcano: 244, desert: 330, frost: 144, storm: 245,
  dark: 491, mine: 379, sky: 384, canyon: 445, summit: 483, trial: 68, twilight: 487, mystery: 493, eternal: 1157 };
// 영입할 수 없는 포켓몬 (특별한 보스 모습)
const NO_RECRUIT = [1157];
const isBossFloor = (dg, f) => dg.endless ? f % ENDLESS.bossEvery === 0 : !dg.noBoss && (f === dg.floors || (dg.mode === 'rogue' && f % 10 === 0) || !!(dg.mid && dg.mid.floors.includes(f) && midPool(dg).length));   // 청정의 탑: 보스 없음
// 초상화 표정 (SpriteCollab 파일 이름 ↔ 데이터 글자)
const EMOTIONS = { Normal: 'N', Happy: 'H', Pain: 'P', Determined: 'D', Joyous: 'J', Sad: 'S', Angry: 'A', Dizzy: 'Z', Surprised: 'U', Crying: 'C', Worried: 'W' };

const shopPrice = id => ITEMS[id].price || ITEMS[id].dgPrice || (ITEMS[id].sell || 100) * 3;
// 임무 보상 돈 배율 (v0.29에서 1 → 1.5)
const MISSION_MONEY_MUL = 1.5;
// 구조 게시판: 누가 구조하러 가면 이 시간 동안 맡은 것으로 본다 (다른 사람에게 안 보이고, 요청자에게는 "출발했어요")
// 구조 게시판에는 올린 지 48시간까지만 보인다 (v0.99: 구조 실패는 없앴다. 30분 뒤 구린내 탐험대가 대신 구조. 코드 구조도 48시간까지)
const SOS_EXPIRE_MS = 48 * 3600 * 1000;
const SOS_TTL_MS = 7 * 24 * 3600 * 1000;   // 게시판 문서는 올린 지 7일 뒤 서버에서 자동으로 지운다 (Firestore TTL: sos 컬렉션의 exp 필드)
// 구조 요청을 게시판에 올릴 때 서버 대답을 기다리는 시간. 넘으면 코드를 먼저 보여 준다 (v0.95)
const SOS_POST_WAIT = 8000;
// 게시판 구조: 누가 구조하러 가면 SOS_HOLD_MS 동안 다른 사람에게 안 보인다 (2시간 → 30분, v0.63).
// 구조하러 그 던전에 들어가 있는 동안은 SOS_RENEW_MS마다 다시 맡아서 연장한다 (게임을 끄면 연장이 멈춰 30분 뒤 다시 게시판으로)
const SOS_HOLD_MS = 30 * 60 * 1000, SOS_RENEW_MS = 20 * 60 * 1000;
// 구조 요청 뒤 이 시간 동안 아무도 구조하지 않으면 구린내 탐험대(스컹탱크·주뱃)가 대신 구조한다 (v0.92)
const SOS_AUTO_MS = 30 * 60 * 1000, SOS_AUTO_NAME = L('구린내 탐험대', 'Team Stench'), SOS_AUTO_TEAM = [435, 41];
// 달성 선물: 친구 구조 3번마다 (v0.94, 전에는 5번), 임무 완료 20번마다 영양제·구미(무지개구미 포함)·특성패치 중 하나 (두 횟수는 따로 센다)
const MILESTONE_GIFT = { rescues: 3, missions: 20 };
const milestoneGiftPool = () => [...Object.keys(VITAMINS), 'rainbowgummy', 'abpatch'];
// 마을 상점 새로고침 (그날 진열을 다시 뽑는다)
const SHOP_REROLL_COST = 3000;
// 파는 값: 사는 값의 1/4 (상점에 없는 물건은 정해진 값). 겹치는 물건은 5개 기준 값
const SELL_RATE = 0.25;
const sellOf = id => { const it = ITEMS[id]; return it.sellAt ?? (it.price ? it.price * SELL_RATE : (it.sell || 0)); };
const sellValue = b => Math.floor(sellOf(b.id) * (ITEMS[b.id].stack ? b.n / 5 : 1)) || 1;

const STAT_NAMES = { 2: '공격', 3: '방어', 4: '특수공격', 5: '특수방어', 6: '스피드', 7: '명중률', 8: '회피율' };
const STAT_SHORT = { 2: '공', 3: '방', 4: '특공', 5: '특방', 6: '스', 7: '명', 8: '회' };   // 휴대폰 상태창용
const STATUS_NAMES = { psn: '독', brn: '화상', par: '마비', slp: '잠듦', frz: '얼음', cnf: '혼란' };
const STATUS_COLORS = { psn: '#c77dff', brn: '#ff7a3c', par: '#ffd84a', slp: '#9fb4ff', frz: '#7fe3ff', cnf: '#8ff0b0' };
// 화염구슬·맹독구슬을 지닌 포켓몬이 받는 화상·독 데미지 배율 (0이면 받지 않음)
const ORB_STATUS_DMG = 0;
const AILMENT_MAP = EX.rules.moves.AIL;
// 의뢰의 종류. 한 줄 = 종류 하나: who 얼굴을 보일 쪽(의뢰를 낸 client, 쫓는 target), face 표정, rank 탐험대 포인트 배율, place 그 층에 놓는 것(npc 기다리는 포켓몬, foe 수배범, item 찾을 물건)
const MISSION_KINDS = {
  rescue: { who: 'client', face: 'Normal', rank: 1, place: 'npc' },
  find: { who: 'client', face: 'Normal', rank: 1, place: 'item' },
  outlaw: { who: 'target', face: 'Normal', rank: 1.5, place: 'foe' },
  sos: { who: 'client', face: 'Pain', rank: 3, place: 'npc' },
};
const missionKind = m => MISSION_KINDS[m.kind] || { who: 'client', face: 'Normal', rank: 1, place: null };   // 모르는 종류는 아무것도 놓지 않는다
const missionPortrait = m => { const K = missionKind(m); return portraitImg(m[K.who], 'portrait sm', K.face, !!m.shiny); };

// 공유하는 js/lang.js 가 영어로 바꿀 때 찾는 이름. 새 게임은 막과 등급(data/itemgrades.js)을 쓰므로 비어 있다. 없으면 영어로 바꾸는 일이 통째로 멈춘다
const TIER_NAMES = {}, DROP_STAGE_NAMES = [];
