// 공통 표: 물건 (소모품·구미·영양제·지닌 물건·전용 도구). defs.js 에서 나눈 것이라 전역 이름을 그대로 쓴다
'use strict';

// use: 사용 효과 / throw: 던지기 효과 / stack: 여러 개를 한 칸에
const ITEMS = {
  oran:     { n: '오랭열매',     d: `HP를 ${EX.data.balance.heal.oran} 회복한다.`, price: 60, use: 'heal', v: EX.data.balance.heal.oran, icon: '🫐' },
  sitrus:   { n: '자뭉열매',     d: `HP를 ${EX.data.balance.heal.sitrus} 회복한다. HP가 가득할 때 먹으면 최대 HP가 영구히 ${EX.data.balance.heal.sitrusMax} 오른다.`, price: 180, use: 'heal', v: EX.data.balance.heal.sitrus, fullUp: EX.data.balance.heal.sitrusMax, icon: '🍋' },
  apple:    { n: '사과',         d: '배고픔을 50 채운다.', price: 50, use: 'food', v: 50, icon: '🍎' },
  bigapple: { n: '큰사과',       d: '배고픔을 가득 채운다.', price: 150, use: 'food', v: 200, icon: '🍏' },
  heal:     { n: '치료씨',       d: '모든 상태이상을 회복한다.', price: 80, use: 'cure', icon: '🌱' },
  elixir:   { n: '맥스엘릭서',   d: '모든 기술의 PP를 회복한다.', price: 300, use: 'pp', icon: '🧪' },
  reviver:  { n: '부활씨',       d: '쓰러졌을 때 자동으로 부활한다 (HP·PP 모두 회복). 가방에서 골라 쓰러진 동료를 되살릴 수도 있다.', price: 800, use: 'none', revive: true, icon: '🌰' },
  blast:    { n: '폭발씨',       d: `앞의 적에게 불꽃 피해 (고정 ${EX.data.balance.fixed.blastSeed}).`, price: 120, use: 'blast', v: EX.data.balance.fixed.blastSeed, icon: '💥' },
  sleep:    { n: '수면씨',       d: '던지면 맞은 적이 잠든다.', price: 100, throw: 'sleep', icon: '💤' },
  warp:     { n: '워프씨',       d: '먹으면 층 어딘가로 순간이동한다.', price: 70, use: 'warp', icon: '🌀' },
  stun:     { n: '마비씨',       d: '던지면 맞은 적이 마비된다.', price: 90, throw: 'par', icon: '⚡' },
  thorn:    { n: '쇠가시',       d: `던지면 적에게 위력 ${EX.data.balance.fixed.throwPower.thorn}의 물리 피해.`, price: 10, throw: 'dmg', pow: EX.data.balance.fixed.throwPower.thorn, stack: true, icon: '📌' },
  gravel:   { n: '자갈',         d: `던지면 적에게 고정 ${EX.data.balance.fixed.gravel} 피해.`, price: 4, throw: 'dmg', v: EX.data.balance.fixed.gravel, stack: true, icon: '🪨' },
  escape:   { n: '탈출구슬',     d: '던전에서 탈출한다. 가방은 유지된다.', price: 250, use: 'escape', icon: '🔮' },
  lumi:     { n: '빛의구슬',     d: '이 층의 지도를 전부 밝힌다.', price: 200, use: 'map', icon: '💡' },
  foesleep: { n: '수면구슬',     d: '보이는 모든 적을 잠재운다.', price: 300, use: 'allsleep', icon: '🌙' },
  candy:    { n: '이상한사탕',   d: '레벨이 1 오른다. 마을의 가방·창고에서도 쓸 수 있다.', price: 0, dgPrice: 12000, sell: 400, use: 'levelup', icon: '🍬' },   // dgPrice: 던전 켈리몬 상점 값 (v0.95, 전에는 1200)
  stone:    { n: '진화의돌',     d: '아이템으로 진화하는 포켓몬에게 필요하다. (마을에서 사용)', price: 1500, use: 'none', icon: '💎' },
  link:     { n: '연결의끈',     d: '통신교환으로 진화하는 포켓몬에게 필요하다. (마을에서 사용)', price: 1500, use: 'none', icon: '🧵' },
  quest:    { n: '의뢰품',       d: '임무 대상 아이템.', price: 0, use: 'none', icon: '📦' },
};

// ── 추가 소모품 ──
Object.assign(ITEMS, {
  superpotion: { n: '좋은상처약', d: `HP를 ${EX.data.balance.heal.superpotion} 회복한다.`, price: 300, use: 'heal', v: EX.data.balance.heal.superpotion, icon: '💊' },
  fullrestore: { n: '회복약',     d: 'HP를 전부 회복하고 상태이상도 낫는다.', price: 1200, use: 'fullheal', icon: '🩹' },
  xattack:  { n: '플러스파워',   d: '공격이 2단계 오른다.', price: 150, use: 'stat', st: 2, v: 2, icon: '🔺' },
  xdefense: { n: '디펜드업',     d: '방어가 2단계 오른다.', price: 150, use: 'stat', st: 3, v: 2, icon: '🛡' },
  xspatk:   { n: '스페셜업',     d: '특수공격이 2단계 오른다.', price: 150, use: 'stat', st: 4, v: 2, icon: '🔷' },
  xspeed:   { n: '스피드업',     d: '스피드가 2단계 오른다. (명중·회피에 영향)', price: 150, use: 'stat', st: 6, v: 2, icon: '💨' },
  xaccuracy:{ n: '잘-맞히기',    d: '명중률이 2단계 오른다.', price: 150, use: 'stat', st: 7, v: 2, icon: '🎯' },
  poisonseed: { n: '독씨',       d: '던지면 맞은 적이 독 상태가 된다.', price: 80, throw: 'psn', icon: '🟣' },
  confuseseed:{ n: '혼란씨',     d: '던지면 맞은 적이 혼란에 빠진다.', price: 80, throw: 'cnf', icon: '💫' },
  goldthorn: { n: '금바늘',      d: `던지면 적에게 위력 ${EX.data.balance.fixed.throwPower.goldthorn}의 물리 피해.`, price: 30, throw: 'dmg', pow: EX.data.balance.fixed.throwPower.goldthorn, stack: true, icon: '📍' },
  radar:    { n: '탐지구슬',     d: '이 층의 적과 아이템 위치를 미니맵에 표시한다.', price: 250, use: 'radar', icon: '📡' },
  trapbust: { n: '함정파괴구슬', d: '이 층의 함정을 모두 없앤다.', price: 200, use: 'trapbust', icon: '🧹' },
  paraorb:  { n: '마비구슬',     d: '보이는 모든 적을 마비시킨다.', price: 300, use: 'allpar', icon: '🔶' },
  sloworb:  { n: '슬로우구슬',   d: '보이는 모든 적의 스피드를 2단계 낮춘다.', price: 200, use: 'allslow', icon: '🐌' },
});

// ── 열매: 상태이상 회복 / 능력 상승 ──
Object.assign(ITEMS, {
  cheri:   { n: '버치열매', d: '마비를 고친다.', price: 40, use: 'cureOne', st: 'par', icon: '🍒' },
  chesto:  { n: '유루열매', d: '잠에서 깨고, 이 층에서는 잠들지 않는다.', price: 60, use: 'chesto', icon: '🫒' },
  pecha:   { n: '복슝열매', d: '독을 고친다.', price: 40, use: 'cureOne', st: 'psn', icon: '🍑' },
  rawst:   { n: '복분열매', d: '화상을 고친다.', price: 40, use: 'cureOne', st: 'brn', icon: '🍓' },
  persim:  { n: '시마열매', d: '혼란을 고친다.', price: 40, use: 'cureOne', st: 'cnf', icon: '🍊' },
  lum:     { n: '리샘열매', d: '모든 상태이상과 떨어진 능력을 고친다.', price: 150, use: 'cure', clearDrops: true, icon: '🍈' },
  leppa:   { n: '과사열매', d: '고른 기술 하나의 PP를 10 회복한다.', price: 120, use: 'ppOne', v: 10, icon: '🍐' },
  liechi:  { n: '치리열매', d: '공격이 1단계 오른다.', price: 100, use: 'stat', st: 2, v: 1, icon: '🔴' },
  ganlon:  { n: '용아열매', d: '방어가 1단계 오른다.', price: 100, use: 'stat', st: 3, v: 1, icon: '🟠' },
  petaya:  { n: '야타비열매', d: '특수공격이 1단계 오른다.', price: 100, use: 'stat', st: 4, v: 1, icon: '🟣' },
  apicot:  { n: '규살열매', d: '특수방어가 1단계 오른다.', price: 100, use: 'stat', st: 5, v: 1, icon: '🔵' },
  salac:   { n: '캄라열매', d: '스피드가 1단계 오른다.', price: 100, use: 'stat', st: 6, v: 1, icon: '🟢' },
  starf:   { n: '스타열매', d: '무작위 능력 하나가 2단계 오른다.', price: 250, use: 'statRandom', icon: '⭐' },
  lansat:  { n: '랑사열매', d: '급소에 맞히기 아주 쉬워진다 (급소율 2단계).', price: 250, use: 'critUp', icon: '🎯' },
});

// ── 구미: 먹으면 IQ 와 우정이 오르고 배가 찬다. 가끔 능력치도 영구히 조금 오른다 (표: js/data/gummies.js, 규칙: js/systems/iq.js) ──
const GUMMIES = Object.fromEntries(EX.data.gummies.map(g => [g.id, { n: g.n, stats: g.run, icon: g.icon }]));   // stats: 끝없는 던전에서 그 탐험 동안 오르는 것
const PLAIN_GUMMIES = EX.data.gummies.filter(g => g.t).map(g => g.id), WONDER_GUMMY = EX.data.gummies.find(g => !g.t).id;   // 타입이 있는 구미, 모두가 좋아하는 구미
const gummyKind = id => EX.data.balance.gummy[PLAIN_GUMMIES.includes(id) ? 'plain' : 'wonder'];   // 값·나오는 정도
const STAT_KO = L({ maxhp: 'HP', atk: '공격', def: '방어', spa: '특수공격', spd: '특수방어', spe: '스피드' }, { maxhp: 'HP', atk: 'Attack', def: 'Defense', spa: 'Sp. Atk', spd: 'Sp. Def', spe: 'Speed' });
const gummyAmt = k => EX.data.balance.boost.gummy[k];
for (const g of EX.data.gummies) {
  const T = EX.data.iqTables, B = EX.data.balance.iq, up = EX.rules.iq.statAmount(g);
  ITEMS[g.id] = { n: g.n, icon: g.icon, use: 'gummy', gummy: g.run, price: gummyKind(g.id).price,
    d: g.t ? `먹으면 타입에 따라 IQ가 1~5 오르고 배가 ${T.belly[1]}~${T.belly[5]} 찬다. ${DATA.types[g.t - 1]} 타입이 가장 좋아한다. IQ가 ${B.statFrom} 이상 오르면 ${B.statChance}% 확률로 공격·특수공격·방어·특수방어 중 하나가 영구히 ${up} 오른다. 동료의 우정도 오른다.`
      : `먹으면 IQ가 ${B.wonder.iq} 오르고 배가 ${B.wonder.belly} 찬다. ${B.statChance}% 확률로 공격·특수공격·방어·특수방어 중 하나가 영구히 ${up} 오른다. 동료의 우정도 오른다.` };
}

// ── 특성 변경 아이템: 마을의 동료 화면에서 특성을 바꿀 때 소모된다 ──
Object.assign(ITEMS, {
  abcapsule: { n: '특성캡슐', d: '특성을 다른 일반 특성으로 바꿀 때 필요하다. (마을의 동료 화면에서 사용)', price: 2000, use: 'none', icon: '⚗' },
  masterbook: { n: '숙련맥스', d: '기술 하나의 숙련도를 바로 ★10(최대)으로 만든다. (마을의 동료 화면에서 사용)', price: 20000, use: 'none', icon: '💊' },
  eggtm:     { n: '교배기술머신', d: '쓰면 그 포켓몬의 교배기술 중 하나를 골라 배운다. (마을의 동료 화면에서 사용)', price: 10000, use: 'none', icon: '🧬' },
  purecrystal: { n: '청정의 결정', d: '+3까지 강화한 전용 도구 하나를 +4로 강화한다. (성장의 🔨 강화에서 사용) 청정의 탑 99층을 오르면 받는다.', price: 20000, use: 'none', icon: '💎' },
  abpatch:   { n: '특성패치', d: '특성을 숨겨진 특성으로 바꿀 때 필요하다. (마을의 동료 화면에서 사용)', price: 6000, use: 'none', icon: '🧩' },
});

// 특훈 재료 (표: js/data/talents.js)
for (const { id, n, d, sell, icon } of EX.data.talentMats) ITEMS[id] = { n, d, price: 0, sell, stack: true, use: 'none', icon };

// 보물 상자 (js/systems/chests.js): 마을에서만 연다
for (const [id, n, en, icon] of [['boxbronze', '동 상자', 'Bronze Box', '🟫'], ['boxsilver', '은 상자', 'Silver Box', '⬜'], ['boxgold', '금 상자', 'Gold Box', '🟨']])
  ITEMS[id] = { n: L(n, en), d: L('증표나 전용 도구가 하나 들어 있다. 마을의 삐딱구리에게서 연다.', "Holds one token or signature item. Open it at Sableye's in town."), price: 0, use: 'none', icon, chest: true };

// ── 영양제: 캐릭터의 능력치를 영구히 올린다 (마을의 동료 화면이나 던전에서 사용, v1.06) ──
const VITAMIN_MAX = 10;   // 능력치 하나에 먹일 수 있는 횟수
const VITAMINS = L({ hpup: ['맥스업', 'maxhp', 'HP', EX.data.balance.boost.vitamin.maxhp], protein: ['타우린', 'atk', '공격', EX.data.balance.boost.vitamin.atk], iron: ['사포닌', 'def', '방어', EX.data.balance.boost.vitamin.def],
  calcium: ['리보플라빈', 'spa', '특수공격', EX.data.balance.boost.vitamin.spa], zinc: ['키토산', 'spd', '특수방어', EX.data.balance.boost.vitamin.spd], carbos: ['알칼로이드', 'spe', '스피드', EX.data.balance.boost.vitamin.spe] },
  { hpup: ['HP Up', 'maxhp', 'HP', EX.data.balance.boost.vitamin.maxhp], protein: ['Protein', 'atk', 'Attack', EX.data.balance.boost.vitamin.atk], iron: ['Iron', 'def', 'Defense', EX.data.balance.boost.vitamin.def],
  calcium: ['Calcium', 'spa', 'Sp. Atk', EX.data.balance.boost.vitamin.spa], zinc: ['Zinc', 'spd', 'Sp. Def', EX.data.balance.boost.vitamin.spd], carbos: ['Carbos', 'spe', 'Speed', EX.data.balance.boost.vitamin.spe] });
for (const [id, [n, st, sn, v]] of Object.entries(VITAMINS)) {
  ITEMS[id] = { n, d: `${jo(sn, "이")} 영구히 ${v} 오른다. 포켓몬마다 능력치당 ${VITAMIN_MAX}번까지.`, price: 3000, use: 'vit', vit: st, v, icon: '🥤' };
}
// 영양제 효과를 능력치에 더한다 (boost: { maxhp, atk, ... } 먹은 횟수)
// boost.off: 동료 화면에서 영양제·구미 효과를 꺼 둔 경우 (먹은 횟수는 그대로 남는다)
// 공격·방어는 합쳐서 balance.js 의 maxStat 까지 (끝없는 던전의 Lv100 너머처럼 원래 값이 더 크면 그대로)
function applyBoost(st, boost) {
  if (!boost || boost.off) return st;
  const was = { ...st };
  for (const [id, [, k, , v]] of Object.entries(VITAMINS)) if (boost[k]) st[k] += boost[k] * v;
  for (const k of Object.keys(STAT_KO)) if (boost['g_' + k]) st[k] += boost['g_' + k] * gummyAmt(k);   // 구미
  if (boost.berry) st.maxhp = Math.max(was.maxhp, Math.min(EX.data.balance.maxHp, st.maxhp + boost.berry));   // 자뭉열매로 오른 최대 HP
  for (const k of EX.data.balance.iq.stats) st[k] = Math.max(was[k], Math.min(EX.data.balance.maxStat, st[k]));
  return st;
}

// ── 지닌 물건: 마을의 동료 화면이나 던전 가방에서 지니게 한다 (한 번에 하나) ──
const HELD_ITEMS = {
  leftovers:   { n: '먹다남은음식', d: '자연 회복 속도가 2배가 된다.', price: 1500, icon: '🍗', hold: { regen: 2 } },
  blacksludge: { n: '검은오물',     d: '독 타입이면 자연 회복 속도가 2.5배. 그 외에는 효과 없음.', price: 800, icon: '🟤', hold: { sludge: true } },
  shellbell:   { n: '조개껍질방울', d: '준 데미지의 1/8만큼 HP를 회복한다.', price: 1200, icon: '🐚', hold: { shellBell: 8 } },
  lifeorb:     { n: '생명의구슬',   d: '기술의 위력이 1.3배가 되지만, 공격할 때마다 최대 HP의 1/10을 잃는다.', price: 2000, icon: '🔴', hold: { lifeOrb: true } },
  muscleband:  { n: '힘의머리띠',   d: '물리 기술의 위력이 1.1배.', price: 700, icon: '🎗', hold: { physMul: 1.1 } },
  wiseglasses: { n: '박식안경',     d: '특수 기술의 위력이 1.1배.', price: 700, icon: '👓', hold: { specMul: 1.1 } },
  expertbelt:  { n: '달인의띠',     d: '효과가 굉장한 기술의 위력이 1.2배.', price: 1200, icon: '🥋', hold: { seBoost: 1.2 } },
  scopelens:   { n: '초점렌즈',     d: '급소에 맞히기 쉬워진다.', price: 900, icon: '🔍', hold: { critStage: 1 } },
  widelens:    { n: '광각렌즈',     d: '명중률이 1.1배.', price: 700, icon: '🔎', hold: { accMul: 1.1 } },
  brightpowder:{ n: '반짝가루',     d: '적의 명중률이 0.9배.', price: 900, icon: '✨', hold: { foeAcc: 0.9 } },
  focussash:   { n: '기합의띠',     d: 'HP가 가득 찬 상태에서는 한 번에 쓰러지지 않는다. (여러 번 맞는 연속기는 버티지 못한다)', price: 1500, icon: '🎀', hold: { sash: true } },
  focusband:   { n: '기합의머리띠', d: '쓰러질 공격을 받아도 10% 확률로 HP 1로 버틴다.', price: 800, icon: '🩵', hold: { band: 0.1 } },
  assaultvest: { n: '돌격조끼',     d: '특수방어가 1.4배. (던전에서는 변화 기술 제한 없음)', price: 1200, icon: '🦺', hold: { spdMul: 1.4 } },
  eviolite:    { n: '진화의휘석',   d: '아직 진화할 수 있는 포켓몬이면 방어와 특수방어가 1.5배.', price: 1500, icon: '💠', hold: { eviolite: true } },
  rockyhelmet: { n: '울퉁불퉁멧',   d: '접촉 공격을 한 적이 최대 HP의 1/6 데미지를 입는다. (까칠한피부·철가시처럼 접촉한 적에게 데미지를 주는 특성이면 지닐 수 없다)', price: 1200, icon: '⛑', hold: { helmet: 6 } },
  loadeddice:  { n: '속임수주사위', d: '여러 번 연속으로 맞히는 기술(2~5회)이 4회 이상 맞는다. 10회까지 치는 기술도 4회 이상.', price: 1200, icon: '🎲', hold: { loadedDice: true } },
  quickclaw:   { n: '선제공격손톱', d: '행동 후 10% 확률로 한 턴 더 행동한다.', price: 1200, icon: '🦴', hold: { speedy: 0.1 } },
  choicescarf: { n: '구애스카프',   d: '스피드가 1.5배. (던전에서는 기술 고정 없음)', price: 1200, icon: '🧣', hold: { speedMul: 1.5 } },
  powerband:   { n: '파워밴드',     d: '공격이 1.2배.', price: 1000, icon: '💪', hold: { atkMul: 1.2 } },
  defscarf:    { n: '방어스카프',   d: '방어가 1.2배.', price: 1000, icon: '🟫', hold: { defMul: 1.2 } },
  specialband: { n: '스페셜밴드',   d: '특수공격이 1.2배.', price: 1000, icon: '🔵', hold: { spaMul: 1.2 } },
  zincband:    { n: '아연밴드',     d: '특수방어가 1.2배.', price: 1000, icon: '⚪', hold: { spdMul: 1.2 } },
  xrayspecs:   { n: '투시안경',     d: '층의 적과 아이템 위치가 항상 미니맵에 보인다. (리더가 지닐 때만)', price: 1500, icon: '🥽', hold: { xray: true } },
  staminaband: { n: '스태미나밴드', d: '배가 고파지는 속도가 절반이 된다. (리더가 지닐 때만)', price: 1000, icon: '🍙', hold: { bellyMul: 0.5 } },
  pechascarf:  { n: '복슝스카프',   d: '독 상태가 되지 않는다.', price: 600, icon: '🍑', hold: { noStatus: ['psn'] } },
  insomniscope:{ n: '불면고글',     d: '잠듦 상태가 되지 않는다.', price: 600, icon: '😳', hold: { noStatus: ['slp'] } },
  persimband:  { n: '시마밴드',     d: '혼란에 빠지지 않는다.', price: 600, icon: '🌀', hold: { noStatus: ['cnf'] } },
  flameorb:    { n: '화염구슬',     d: '5턴마다 (상태이상이 없으면) 화상 상태가 된다. 지니고 있는 동안은 화상 데미지를 받지 않는다. (근성과 함께 쓰면 좋다)', price: 500, icon: '🔥', hold: { orb: 'brn' } },
  toxicorb:    { n: '맹독구슬',     d: '5턴마다 (상태이상이 없으면) 독 상태가 된다. 지니고 있는 동안은 독 데미지를 받지 않는다. (포이즌힐·근성과 함께)', price: 500, icon: '☣', hold: { orb: 'psn' } },
  luckyegg:    { n: '행복의알',     d: '얻는 경험치가 1.5배.', price: 2000, icon: '🥚', hold: { expMul: 1.5 } },
  amuletcoin:  { n: '부적금화',     d: '줍는 돈이 1.5배. (리더가 지닐 때만)', price: 2000, icon: '🪙', hold: { moneyMul: 1.5 } },
};
// 타입 강화 도구 (해당 타입 기술 1.2배). TYPE_BOOST_ITEM: 타입 → 도구 (전용 도구 강화 재료)
const TYPE_BOOST_ITEM = {};
[['silkscarf', '실크스카프', 1], ['blackbelt', '검은띠', 2], ['sharpbeak', '예리한부리', 3], ['poisonbarb', '독바늘', 4], ['softsand', '부드러운모래', 5],
 ['hardstone', '딱딱한돌', 6], ['silverpowder', '은빛가루', 7], ['spelltag', '저주의부적', 8], ['metalcoat', '금속코트', 9], ['charcoal', '목탄', 10],
 ['mysticwater', '신비의물방울', 11], ['miracleseed', '기적의씨', 12], ['magnet', '자석', 13], ['twistedspoon', '휘어진스푼', 14], ['nevermeltice', '녹지않는얼음', 15],
 ['dragonfang', '용의이빨', 16], ['blackglasses', '검은안경', 17], ['fairyfeather', '요정의깃털', 18]]
  .forEach(([id, n, t]) => { TYPE_BOOST_ITEM[t] = id; HELD_ITEMS[id] = { n, d: `${DATA.types[t - 1]} 타입 기술의 위력이 1.2배.`, price: 600, icon: '🔸', hold: { typeMul: { [t]: 1.2 } } }; });
// 스카프·리본
Object.assign(HELD_ITEMS, {
  friendbow:   { n: '친구리본',   d: `쓰러뜨린 적이 동료가 되고 싶어 할 확률이 ${EX.data.balance.recruit.bow / 10}%p 오른다. (리더가 지닐 때만)`, price: 2500, icon: '🎀', hold: { recruit: EX.data.balance.recruit.bow } },
  healribbon:  { n: '치유리본',   d: '상태이상이 절반의 시간에 낫는다.', price: 900, icon: '💗', hold: { statusShort: true } },
  goldribbon:  { n: '황금리본',   d: '공격·방어·특공·특방·스피드가 모두 1.1배.', price: 4000, icon: '🏅', hold: { atkMul: 1.1, defMul: 1.1, spaMul: 1.1, spdMul: 1.1, speedMul: 1.1 } },
  twistband:   { n: '비틀밴드',   d: '적이 능력을 떨어뜨리지 못한다.', price: 1000, icon: '🌀', hold: { noDrop: true } },
  trapscarf:   { n: '함정스카프', d: '함정을 밟아도 발동하지 않는다. (리더가 지닐 때만)', price: 900, icon: '🧣', hold: { trapImmune: true } },
  // 배틀 기믹 (표: js/data/gimmicks.js)
  dynaband:    { n: '다이맥스밴드', d: '지닌 포켓몬이 게이지로 다이맥스할 수 있다.', price: 4000, icon: '🔺', gimmick: 'dmax', hold: {} },
  terapiece:   { n: '테라피스',   d: '지닌 포켓몬이 게이지로 테라스탈할 수 있다. 마을의 상태 창에서 쓰면 테라 타입을 바꾼다.', price: 4000, icon: '💎', gimmick: 'tera', hold: {} },
  detectband:  { n: '탐지밴드',   d: '회피율이 1.1배.', price: 900, icon: '🟪', hold: { evaMul: 1.1 } },
});
// 전용 도구: 정해진 포켓몬이 지닐 때만 효과
// 다른 모습(리전폼 등): 타입이 같으면 원래 포켓몬의 증표를 같이 쓰고, 타입이 다르면 따로 증표를 만든다 (히스이 조로아크 등, v0.102). 원작 도구(대파·굵은뼈 등)는 원작처럼 모든 모습에
const sameTypes = (a, b) => a.length === b.length && a.every(t => b.includes(t));
const SIG_OWN_FORMS = new Set([1251]);   // 타입이 같아도 따로 증표: 다투곰 (붉은달) (전용기·특성이 다른 포켓몬)
const sigForms = (base, all) => Object.keys(DATA.species).map(Number).filter(k => { const s = DATA.species[k]; return s.f && base.includes(s.f[0]) && (all || (sameTypes(s.t, DATA.species[s.f[0]].t) && !SIG_OWN_FORMS.has(k))); });
[['thickclub', '굵은뼈', '🦴', [104, 105], { atkMul: 2 }, '공격이 2배'],
 ['lightball', '전기구슬', '💛', [25], { atkMul: 2, spaMul: 2 }, '공격과 특수공격이 2배'],
 ['deepseatooth', '심해의이빨', '🦷', [366], { spaMul: 2 }, '특수공격이 2배'],
 ['deepseascale', '심해의비늘', '🐟', [366], { spdMul: 2 }, '특수방어가 2배'],
 ['metalpowder', '금속파우더', '🔩', [132], { defMul: 2 }, '방어가 2배'],
 ['quickpowder', '스피드파우더', '💨', [132], { speedMul: 2 }, '스피드가 2배'],
 ['luckypunch', '럭키펀치', '🥊', [113], { critStage: 2 }, '급소율이 2단계 오른다'],
 ['leek', '대파', '🥬', [83, 865], { critStage: 2 }, '급소율이 2단계 오른다'],
 ['souldew', '마음의물방울', '💧', [380, 381], { typeMul: { 16: 1.2, 14: 1.2 } }, '드래곤·에스퍼 기술의 위력이 1.2배'],
 ['adamantorb', '금강옥', '💎', [483], { typeMul: { 16: 1.2, 9: 1.2 } }, '오리진폼이 되고, 드래곤·강철 기술의 위력이 1.2배'],
 ['lustrousorb', '백옥', '🪩', [484], { typeMul: { 16: 1.2, 11: 1.2 } }, '오리진폼이 되고, 드래곤·물 기술의 위력이 1.2배'],
 ['griseousorb', '백금옥', '🌑', [487], { typeMul: { 16: 1.2, 8: 1.2 } }, '오리진폼이 되고, 드래곤·고스트 기술의 위력이 1.2배'],
 // 폼체인지 도구 (js/forms.js의 FORM_ITEMS): 지니고 있으면 던전에서 그 모습이 된다 (기존 번호 뒤에 추가)
 ['rustedsword', '녹슨검', '🗡', [888], {}, '검왕의 모습이 된다'],
 ['rustedshield', '녹슨방패', '🛡', [889], {}, '방패왕의 모습이 된다'],
 ['wellspringmask', '우물의가면', '💧', [1017], { physMul: 1.2, specMul: 1.2 }, '우물의가면 모습(풀·물)이 되고, 기술의 위력이 1.2배'],
 ['hearthflamemask', '화덕의가면', '🔥', [1017], { physMul: 1.2, specMul: 1.2 }, '화덕의가면 모습(풀·불꽃)이 되고, 기술의 위력이 1.2배'],
 ['cornerstonemask', '주춧돌의가면', '🪨', [1017], { physMul: 1.2, specMul: 1.2 }, '주춧돌의가면 모습(풀·바위)이 되고, 기술의 위력이 1.2배'],
 ['blueorb', '쪽빛구슬', '🔵', [382], {}, '늘 원시가이오가로 원시회귀한 모습이다'],
 ['redorb', '주홍구슬', '🔴', [383], {}, '늘 원시그란돈으로 원시회귀한 모습이다'],
 ['ultranecroziumz', '울트라네크로Z', '💠', [800], {}, '게이지로 울트라네크로즈마로 울트라버스트할 수 있다'],   // v0.99
 ['stellarcrystal', '스텔라결정', '🌈', [1024], {}, '게이지로 스텔라폼이 되고, 그때 날씨와 필드를 모두 없앤다 (제로포밍)'],   // v0.100
].forEach(([id, n, icon, only0, eff, text]) => {
  const who = only0.filter(sp => DATA.species[sp]).map(sp => DATA.species[sp].n).join('·');
  const only = [...only0, ...sigForms(only0, true)];   // 다른 모습도 (가라르 파오리·알로라 텅구리·메가라티아스 등, v0.102)
  HELD_ITEMS[id] = { n, icon, price: 2000, sig: true, who, d: `[전용] ${who}에게 지니게 하면 ${text}. 다른 포켓몬에게는 효과가 없다.`, hold: { only, ...eff } };
});
// 스타팅 포켓몬 전용 도구 (v0.100, 불가사의 던전의 전용 도구처럼): 그 진화 계열(다른 모습·메가진화 포함)이 지니면 효과
//  [id, 이름, 아이콘, 진화 계열, 효과, 설명]. 자기 타입 기술 강화 + 계열마다 하나씩 특징
const STARTER_SIG = [
  ['bulbpetal', '@', '🌸', [1, 2, 3], { typeMul: { 12: 1.3 }, regen: 1.5 }, '풀 기술의 위력이 1.3배, 자연 회복이 1.5배'],
  ['tailflame', '@', '🔥', [4, 5, 6], { typeMul: { 10: 1.3 }, critStage: 1 }, '불꽃 기술의 위력이 1.3배, 급소율이 1단계 오른다'],
  ['shellshard', '@', '🐢', [7, 8, 9], { typeMul: { 11: 1.3 }, defMul: 1.2 }, '물 기술의 위력이 1.3배, 방어가 1.2배'],
  ['aromaleaf', '@', '🍃', [152, 153, 154], { typeMul: { 12: 1.3 }, statusShort: true }, '풀 기술의 위력이 1.3배, 상태이상이 절반의 시간에 낫는다'],
  ['backflame', '@', '🧣', [155, 156, 157], { typeMul: { 10: 1.3 }, speedMul: 1.2 }, '불꽃 기술의 위력이 1.3배, 스피드가 1.2배'],
  ['bigjaw', '@', '🦷', [158, 159, 160], { typeMul: { 11: 1.3 }, atkMul: 1.2 }, '물 기술의 위력이 1.3배, 공격이 1.2배'],
  ['forestseed', '@', '🌱', [252, 253, 254], { typeMul: { 12: 1.3 }, speedMul: 1.2 }, '풀 기술의 위력이 1.3배, 스피드가 1.2배'],
  ['blazefeather', '@', '🪶', [255, 256, 257], { typeMul: { 10: 1.2, 2: 1.2 }, atkMul: 1.1 }, '불꽃·격투 기술의 위력이 1.2배, 공격이 1.1배'],
  ['mudpack', '@', '🟤', [258, 259, 260], { typeMul: { 11: 1.2, 5: 1.2 }, regen: 2 }, '물·땅 기술의 위력이 1.2배, 자연 회복이 2배'],
  ['earthsprout', '@', '🌿', [387, 388, 389], { typeMul: { 12: 1.2, 5: 1.2 }, defMul: 1.2 }, '풀·땅 기술의 위력이 1.2배, 방어가 1.2배'],
  ['flamesash', '@', '🎐', [390, 391, 392], { typeMul: { 10: 1.2, 2: 1.2 }, speedMul: 1.2 }, '불꽃·격투 기술의 위력이 1.2배, 스피드가 1.2배'],
  ['steelfin', '@', '🐧', [393, 394, 395], { typeMul: { 11: 1.2, 9: 1.2 }, spdMul: 1.2 }, '물·강철 기술의 위력이 1.2배, 특수방어가 1.2배'],
  ['sleekscale', '@', '🐍', [495, 496, 497], { typeMul: { 12: 1.3 }, evaMul: 1.15 }, '풀 기술의 위력이 1.3배, 회피율이 1.15배'],
  ['emberbell', '@', '🔔', [498, 499, 500], { typeMul: { 10: 1.2, 2: 1.2 }, defMul: 1.2 }, '불꽃·격투 기술의 위력이 1.2배, 방어가 1.2배'],
  ['scalchop', '@', '🐚', [501, 502, 503], { typeMul: { 11: 1.3 }, critStage: 1 }, '물 기술의 위력이 1.3배, 급소율이 1단계 오른다'],
  ['spikeshell', '@', '🌰', [650, 651, 652], { typeMul: { 12: 1.3 }, defMul: 1.3 }, '풀 기술의 위력이 1.3배, 방어가 1.3배'],
  ['magicstick', '@', '🪄', [653, 654, 655], { typeMul: { 10: 1.2, 14: 1.2 }, spaMul: 1.1 }, '불꽃·에스퍼 기술의 위력이 1.2배, 특수공격이 1.1배'],
  ['froakiescarf', '@', '💧', [656, 657, 658], { typeMul: { 11: 1.2, 17: 1.2 }, speedy: 0.1 }, '물·악 기술의 위력이 1.2배, 행동 후 10% 확률로 한 턴 더 행동한다'],
  ['featherarrow', '@', '🏹', [722, 723, 724], { typeMul: { 12: 1.2, 8: 1.2, 2: 1.2 }, critStage: 1 }, '풀·고스트·격투 기술의 위력이 1.2배, 급소율이 1단계 오른다'],
  ['champbelt', '@', '🥇', [725, 726, 727], { typeMul: { 10: 1.2, 17: 1.2 }, atkMul: 1.1, defMul: 1.1 }, '불꽃·악 기술의 위력이 1.2배, 공격과 방어가 1.1배'],
  ['bubbleribbon', '@', '🎀', [728, 729, 730], { typeMul: { 11: 1.2, 18: 1.2 }, spaMul: 1.1 }, '물·페어리 기술의 위력이 1.2배, 특수공격이 1.1배'],
  ['rhythmstick', '@', '🥁', [810, 811, 812], { typeMul: { 12: 1.3 }, atkMul: 1.2 }, '풀 기술의 위력이 1.3배, 공격이 1.2배'],
  ['flameball', '@', '⚽', [813, 814, 815], { typeMul: { 10: 1.3 }, speedMul: 1.2 }, '불꽃 기술의 위력이 1.3배, 스피드가 1.2배'],
  ['tearlens', '@', '💦', [816, 817, 818], { typeMul: { 11: 1.3 }, critStage: 1 }, '물 기술의 위력이 1.3배, 급소율이 1단계 오른다'],
  ['petalcape', '@', '🌺', [906, 907, 908], { typeMul: { 12: 1.2, 17: 1.2 }, speedMul: 1.2 }, '풀·악 기술의 위력이 1.2배, 스피드가 1.2배'],
  ['singmic', '@', '🎤', [909, 910, 911], { typeMul: { 10: 1.2, 8: 1.2 }, spaMul: 1.1 }, '불꽃·고스트 기술의 위력이 1.2배, 특수공격이 1.1배'],
  ['dancecrest', '@', '🦆', [912, 913, 914], { typeMul: { 11: 1.2, 2: 1.2 }, atkMul: 1.1 }, '물·격투 기술의 위력이 1.2배, 공격이 1.1배'],
];
// 날씨로 모습이 바뀌는 포켓몬의 전용 도구 (v0.100): fixWx = 날씨와 상관없이 그 날씨일 때의 모습 (체리꼬 포지폼은 플라워기프트도 쾌청일 때처럼)
const WEATHER_SIG = [
  ['sunpetal', '@', '🌞', [420, 421], { fixWx: 'sun', typeMul: { 12: 1.2 } }, '날씨와 상관없이 포지폼이 되고 플라워기프트도 쾌청일 때처럼 발동한다 (체리꼬만). 풀 기술의 위력이 1.2배'],
  ['heatrock', '뜨거운바위', '🪨', [351], { fixWx: 'sun', typeMul: { 10: 1.2 } }, '날씨와 상관없이 태양의 모습(불꽃 타입)이 되고, 불꽃 기술의 위력이 1.2배'],
  ['damprock', '축축한바위', '🌧', [351], { fixWx: 'rain', typeMul: { 11: 1.2 } }, '날씨와 상관없이 빗방울의 모습(물 타입)이 되고, 물 기술의 위력이 1.2배'],
  ['icyrock', '차가운바위', '🧊', [351], { fixWx: 'snow', typeMul: { 15: 1.2 } }, '날씨와 상관없이 설운의 모습(얼음 타입)이 되고, 얼음 기술의 위력이 1.2배'],
];
// 인기 포켓몬 전용 도구 (v0.100, 전설·환상 제외). stabMul: 자기 타입 기술 위력 (진화형마다 타입이 다른 이브이 계열 등)
const POPULAR_SIG = [
  ['evoribbon', '@', '🎀', [133, 134, 135, 136, 196, 197, 470, 471, 700], { stabMul: 1.25, speedMul: 1.1 }, '자기 타입 기술의 위력이 1.25배, 스피드가 1.1배'],
  ['bolttail', '@', '⚡', [172, 25, 26], { typeMul: { 13: 1.3 }, speedMul: 1.2 }, '전기 기술의 위력이 1.3배, 스피드가 1.2배'],
  ['cozypillow', '@', '💤', [446, 143], { typeMul: { 1: 1.2 }, regen: 2, bellyMul: 0.5 }, '노말 기술의 위력이 1.2배, 자연 회복이 2배, 배가 고파지는 속도가 절반 (리더일 때)'],
  ['auraband', '@', '🔷', [447, 448], { typeMul: { 2: 1.2, 9: 1.2 }, atkMul: 1.1, spaMul: 1.1 }, '격투·강철 기술의 위력이 1.2배, 공격과 특수공격이 1.1배'],
  ['dragonplume', '@', '🐉', [147, 148, 149], { typeMul: { 16: 1.3 }, atkMul: 1.1 }, '드래곤 기술의 위력이 1.3배, 공격이 1.1배'],
  ['ragescale', '@', '🌊', [129, 130], { typeMul: { 11: 1.2, 16: 1.2 }, atkMul: 1.2 }, '물·드래곤 기술의 위력이 1.2배, 공격이 1.2배'],
  ['shadowcharm', '@', '👻', [92, 93, 94], { typeMul: { 8: 1.3 }, evaMul: 1.1 }, '고스트 기술의 위력이 1.3배, 회피율이 1.1배'],
  ['sandarmor', '@', '🪨', [246, 247, 248], { typeMul: { 6: 1.2, 17: 1.2 }, defMul: 1.2 }, '바위·악 기술의 위력이 1.2배, 방어가 1.2배'],
  ['dreamwing', '@', '🪽', [371, 372, 373], { typeMul: { 16: 1.2, 3: 1.2 }, speedMul: 1.1, atkMul: 1.1 }, '드래곤·비행 기술의 위력이 1.2배, 공격과 스피드가 1.1배'],
  ['steelbrain', '@', '🧠', [374, 375, 376], { typeMul: { 9: 1.2, 14: 1.2 }, defMul: 1.2 }, '강철·에스퍼 기술의 위력이 1.2배, 방어가 1.2배'],
  ['sharkfin', '@', '🦈', [443, 444, 445], { typeMul: { 16: 1.2, 5: 1.2 }, speedMul: 1.2 }, '드래곤·땅 기술의 위력이 1.2배, 스피드가 1.2배'],
  ['guardbrooch', '@', '💚', [280, 281, 282, 475], { typeMul: { 14: 1.2, 18: 1.2, 2: 1.2 }, spdMul: 1.2 }, '에스퍼·페어리·격투 기술의 위력이 1.2배, 특수방어가 1.2배'],
  ['dewslime', '@', '💜', [704, 705, 706], { typeMul: { 16: 1.3 }, spdMul: 1.2 }, '드래곤 기술의 위력이 1.3배, 특수방어가 1.2배'],
  ['duskmane', '@', '🐺', [744, 745], { typeMul: { 6: 1.3 }, critStage: 1 }, '바위 기술의 위력이 1.3배, 급소율이 1단계 오른다'],
  ['raggedcloth', '@', '🎭', [778], { typeMul: { 8: 1.2, 18: 1.2 }, evaMul: 1.15 }, '고스트·페어리 기술의 위력이 1.2배, 회피율이 1.15배'],
  ['dreepylauncher', '@', '🚀', [885, 886, 887], { typeMul: { 16: 1.2, 8: 1.2 }, speedMul: 1.2 }, '드래곤·고스트 기술의 위력이 1.2배, 스피드가 1.2배'],
  ['lullabyribbon', '@', '🎶', [174, 39, 40], { typeMul: { 1: 1.2, 18: 1.2 }, regen: 1.5 }, '노말·페어리 기술의 위력이 1.2배, 자연 회복이 1.5배'],
  ['headachepill', '@', '💊', [54, 55], { typeMul: { 11: 1.2, 14: 1.2 }, spaMul: 1.1 }, '물·에스퍼 기술의 위력이 1.2배, 특수공격이 1.1배'],
  ['coinnecklace', '@', '🪙', [52, 53], { typeMul: { 1: 1.2 }, critStage: 1, moneyMul: 1.5 }, '노말 기술의 위력이 1.2배, 급소율이 1단계 오르고, 줍는 돈이 1.5배 (리더일 때)'],
  ['magnetscrew', '@', '🔩', [81, 82, 462], { typeMul: { 13: 1.2, 9: 1.2 }, spaMul: 1.1 }, '전기·강철 기술의 위력이 1.2배, 특수공격이 1.1배'],
  ['legendmane', '@', '🦁', [58, 59], { typeMul: { 10: 1.3 }, speedMul: 1.2 }, '불꽃 기술의 위력이 1.3배, 스피드가 1.2배'],
  ['seasong', '@', '🎵', [131], { typeMul: { 11: 1.2, 15: 1.2 }, spdMul: 1.2 }, '물·얼음 기술의 위력이 1.2배, 특수방어가 1.2배'],
  ['steelscythe', '@', '🗡', [123, 212, 900], { typeMul: { 7: 1.3 }, critStage: 1 }, '벌레 기술의 위력이 1.3배, 급소율이 1단계 오른다'],
  ['hornpin', '@', '🪲', [214], { typeMul: { 7: 1.2, 2: 1.2 }, atkMul: 1.1 }, '벌레·격투 기술의 위력이 1.2배, 공격이 1.1배'],
  ['bubbletail', '@', '🫧', [298, 183, 184], { typeMul: { 11: 1.2, 18: 1.2 }, atkMul: 1.2 }, '물·페어리 기술의 위력이 1.2배, 공격이 1.2배'],
  ['luckshell', '@', '🥚', [175, 176, 468], { typeMul: { 18: 1.3 }, statusShort: true }, '페어리 기술의 위력이 1.3배, 상태이상이 절반의 시간에 낫는다'],
  ['disasterhorn', '@', '🌙', [359], { typeMul: { 17: 1.3 }, critStage: 1 }, '악 기술의 위력이 1.3배, 급소율이 1단계 오른다'],
  ['steeljoint', '@', '⛓', [95, 208], { typeMul: { 6: 1.2, 9: 1.2 }, defMul: 1.3 }, '바위·강철 기술의 위력이 1.2배, 방어가 1.3배'],
  ['illusionfur', '@', '🦊', [570, 571], { typeMul: { 17: 1.3 }, evaMul: 1.15 }, '악 기술의 위력이 1.3배, 회피율이 1.15배'],
  ['ghostcandle', '@', '🕯', [607, 608, 609], { typeMul: { 8: 1.2, 10: 1.2 }, spaMul: 1.1 }, '고스트·불꽃 기술의 위력이 1.2배, 특수공격이 1.1배'],
  ['steelquill', '@', '🐦', [821, 822, 823], { typeMul: { 3: 1.2, 9: 1.2 }, defMul: 1.2 }, '비행·강철 기술의 위력이 1.2배, 방어가 1.2배'],
  ['cloudcotton', '@', '☁', [333, 334], { typeMul: { 3: 1.2, 16: 1.2 }, spdMul: 1.2 }, '비행·드래곤 기술의 위력이 1.2배, 특수방어가 1.2배'],
  ['flowercrown', '@', '💐', [669, 670, 671], { typeMul: { 18: 1.3 }, spdMul: 1.2 }, '페어리 기술의 위력이 1.3배, 특수방어가 1.2배'],
  ['joyribbon', '@', '💗', [440, 113, 242], { typeMul: { 1: 1.2 }, regen: 2, spdMul: 1.2 }, '노말 기술의 위력이 1.2배, 자연 회복이 2배, 특수방어가 1.2배'],
];
for (const [id, n0, icon, fam, eff, text] of [...STARTER_SIG, ...WEATHER_SIG, ...POPULAR_SIG]) {
  const base = fam.filter(sp => DATA.species[sp]);
  const n = n0 === '@' ? `${DATA.species[base[0]].n}의 증표` : n0;   // v0.102: 직접 만든 전용 도구는 '첫 포켓몬의 증표'로 (원작 도구 이름은 그대로)
  const only = [...base, ...sigForms(base)];   // 타입이 같은 다른 모습도 (타입이 다른 리전폼은 아래에서 따로)
  const who = base.map(sp => DATA.species[sp].n).join('·');
  HELD_ITEMS[id] = { n, icon, price: 2000, sig: true, tradeOnly: true, badge: n0 === '@', who, d: `[전용] ${who}에게 지니게 하면 ${text}. 다른 포켓몬에게는 효과가 없다.`, hold: { only, ...eff } };
}
// 나머지 진화 계열의 전용 도구 (v0.101, 전설·환상 포함): 위에서 전용 도구가 없는 계열마다 하나씩 '○○의 증표'를 만든다
//  최종 진화(종족값 합이 가장 큰 것)의 타입 기술 강화 (한 타입 1.3배, 두 타입 1.2배씩) + 가장 높은 능력치 1.15배 (HP면 자연 회복 1.5배)
//  손으로 만든 전용 도구보다 조금 약하다. 보물 상자와 트레이드에서만 (tradeOnly)
const FAMILY_SIG_PREFIX = 'sigf';
{
  const S = DATA.species, pre = {};
  for (const [k, sp] of Object.entries(S)) for (const [to] of (sp.v || [])) if (S[to]) pre[to] = +k;
  const root = sp => { const seen = new Set(); while (pre[sp] && !seen.has(sp)) { seen.add(sp); sp = pre[sp]; } return sp; };
  const fams = {};
  for (const k of Object.keys(S).map(Number)) if (!S[k].f) (fams[root(k)] = fams[root(k)] || []).push(k);
  const covered = new Set(Object.values(HELD_ITEMS).filter(h => h.sig).flatMap(h => h.hold.only));
  const ICON = { 1: '⚪', 2: '🥊', 3: '🪶', 4: '☠', 5: '🟫', 6: '🪨', 7: '🐛', 8: '👻', 9: '⚙', 10: '🔥', 11: '💧', 12: '🍀', 13: '⚡', 14: '🔮', 15: '❄', 16: '🐲', 17: '🌑', 18: '✨' };
  const STAT = [['regen', 1.5, '자연 회복이 1.5배'], ['atkMul', 1.15, '공격이 1.15배'], ['defMul', 1.15, '방어가 1.15배'], ['spaMul', 1.15, '특수공격이 1.15배'], ['spdMul', 1.15, '특수방어가 1.15배'], ['speedMul', 1.15, '스피드가 1.15배']];
  const bst = sp => S[sp].b.reduce((x, y) => x + y, 0);
  for (let [r0, mem] of Object.entries(fams)) {
    const all = mem; mem = mem.filter(x => !covered.has(x));   // 계열 일부만 전용 도구가 있으면 나머지 포켓몬에게 따로 (진주몽 → 헌테일·분홍장이, v0.102)
    if (!mem.length) continue;
    const r = mem.length === all.length ? r0 : mem[0];   // 계열 전체면 예전처럼 뿌리 번호 (id가 바뀌지 않게)
    const fin = mem.slice().sort((a, b) => bst(b) - bst(a))[0], types = S[fin].t, b = S[fin].b;
    const st = STAT[b.indexOf(Math.max(...b))];
    const m = types.length > 1 ? 1.2 : 1.3, typeMul = Object.fromEntries(types.map(t => [t, m]));
    const text = `${types.map(t => DATA.types[t - 1]).join('·')} 기술의 위력이 ${m}배, ${st[2]}`;
    const only = [...mem, ...sigForms(mem)];
    const who = mem.map(sp => S[sp].n).join('·');
    HELD_ITEMS[`${FAMILY_SIG_PREFIX}${r}`] = { n: `${S[r].n}의 증표`, icon: ICON[types[0]] || '🔰', price: 2000, sig: true, tradeOnly: true, badge: true, who,
      d: `[전용] ${who}에게 지니게 하면 ${text}. 다른 포켓몬에게는 효과가 없다.`, hold: { only, typeMul, [st[0]]: st[1], adapt: true } };
  }
  // 타입이 다른 다른 모습(리전폼): 진화 계열마다 '○○의 증표' (예: 히스이 조로아·히스이 조로아크)
  const cov2 = new Set(Object.values(HELD_ITEMS).filter(h => h.sig).flatMap(h => h.hold.only));
  const left = Object.keys(S).map(Number).filter(k => S[k].f && !S[k].fc && k !== 1157 && !cov2.has(k)), rfam = {};   // 리전폼만 (메가·배틀폼 등은 던전에서도 원래 번호라서 원래 도구로). 1157 무한다이맥스는 영입 불가 (NO_RECRUIT)
  for (const k of left) { let r = k; while (pre[r] && left.includes(pre[r])) r = pre[r]; (rfam[r] = rfam[r] || []).push(k); }
  for (const [r, mem] of Object.entries(rfam)) {
    const had = HELD_ITEMS[`${FAMILY_SIG_PREFIX}${r}`];   // 리전폼이 새 포켓몬으로 진화하면(가라르 나옹 → 나이킹) 그 증표에 합친다
    if (had) { had.hold.only = [...mem, ...had.hold.only]; const w0 = had.who; had.who = [...mem.map(sp => S[sp].n), w0].join('·'); had.d = had.d.replace(`[전용] ${w0}에게`, `[전용] ${had.who}에게`); continue; }
    const fin = mem.slice().sort((a, b) => bst(b) - bst(a))[0], types = S[fin].t, b = S[fin].b;
    const st = STAT[b.indexOf(Math.max(...b))];
    const m = types.length > 1 ? 1.2 : 1.3, typeMul = Object.fromEntries(types.map(t => [t, m]));
    const text = `${types.map(t => DATA.types[t - 1]).join('·')} 기술의 위력이 ${m}배, ${st[2]}`;
    const who = mem.map(sp => S[sp].n).join('·');
    HELD_ITEMS[`${FAMILY_SIG_PREFIX}${r}`] = { n: `${S[r].n}의 증표`, icon: ICON[types[0]] || '🔰', price: 2000, sig: true, tradeOnly: true, badge: true, who,
      d: `[전용] ${who}에게 지니게 하면 ${text}. 다른 포켓몬에게는 효과가 없다.`, hold: { only: mem, typeMul, [st[0]]: st[1] } };
  }
}
// 지닌 물건은 오래 쓰는 물건이라 비싸게 (위 가격의 HELD_PRICE_MUL배)
const HELD_PRICE_MUL = 2;
// Z크리스탈 (표: js/data/gimmicks.js). 값은 다이맥스밴드와 같다. group: 뽑을 때 열여덟 개를 하나로 친다 (heldPicks)
for (const z of EX.data.zCrystals) HELD_ITEMS[z.id] = { n: z.n, d: `지닌 포켓몬이 게이지로 ${DATA.types[z.t - 1]} 타입 공격 기술을 Z기술로 한 번 쓸 수 있다.`, price: HELD_ITEMS.dynaband.price, icon: '🔷', gimmick: 'z', z, group: 'z', hold: {} };
for (const [id, it] of Object.entries(HELD_ITEMS)) ITEMS[id] = { ...it, price: it.price * HELD_PRICE_MUL, use: 'none', held: true };
// 지닐 수 없는 조합: 울퉁불퉁멧 + 접촉 반격 특성(까칠한피부·철가시 등). 지닐 수 없으면 그 이유
const heldBlockReason = (ability, id) => ITEMS[id]?.hold?.helmet && typeof ABIL !== 'undefined' && ABIL[ability]?.contact?.dmg
  ? L(`${abilityName(ability)} 특성이 있어서 ${jo(ITEMS[id].n, '을')} 지닐 수 없다.`, `Can't hold ${ITEMS[id].n} with the Ability ${abilityName(ability)}.`) : '';
const adaptCache = {};
// 지닌 물건 하나의 효과 (전용 도구 강화 단계, 모습에 따른 증표 타입)
function holdEffect(c, id) {
  const h = ITEMS[id] && ITEMS[id].hold;
  if (!h || (h.only && !h.only.includes(c.sp))) return null;
  const lv = h.only && !c.enemy ? sigLv(id) : 0;   // 전용 도구 강화: 탐험대만 (적이 지닌 것은 그대로)
  const r = lv ? sigHoldAt(id, lv) : h;
  // 증표 (v0.102 보강, v1.03: 모든 증표): 지닌 포켓몬의 지금 타입 기술을 올린다. 진화형마다(스라크 벌레·비행 → 핫삼 벌레·강철)·
  //  던전에서 모습이 바뀌면(메가진화, 버드렉스 백마·흑마 등) 그 모습의 타입으로
  const cur = c.fsp && DATA.species[c.fsp] ? c.fsp : c.sp;
  if ((h.adapt || ITEMS[id].badge) && r.typeMul && DATA.species[cur]) {
    const ft = DATA.species[cur].t, bt = Object.keys(r.typeMul).map(Number);
    if (!sameTypes(ft, bt)) {
      const k = id + '|' + lv + '|' + ft.join(), hit = adaptCache[k];
      if (hit) return hit;
      const v = Object.values(r.typeMul)[0] + (bt.length > 1 ? 0.1 : 0) - (ft.length > 1 ? 0.1 : 0);   // 한 타입 1.3 / 두 타입 1.2씩 (강화분은 그대로)
      return (adaptCache[k] = { ...r, typeMul: Object.fromEntries(ft.map(t => [t, +v.toFixed(2)])) });
    }
  }
  return r;
}
// 증표는 가방에 넣어 두기만 해도 효과 (v0.102 보강: 메가스톤 등과 함께 쓰게). 탐험대(리더·동료)만, 던전 안의 가방
//  전용 도구는 하나만: 전용 도구(전기구슬·증표 등)를 지니고 있으면 가방의 증표는 쓰지 않는다
function badgeOf(c) {
  if (!c || c.enemy || !(c.player || c.ally) || typeof Dungeon === 'undefined' || !Dungeon.floor || !Dungeon.run) return null;
  if (c.held && ITEMS[c.held] && ITEMS[c.held].sig && ITEMS[c.held].hold.only.includes(c.sp)) return null;   // 자기 전용 도구를 지니고 있으면 그것만
  const b = Dungeon.run.bag.find(x => ITEMS[x.id] && ITEMS[x.id].badge && ITEMS[x.id].hold.only.includes(c.sp));
  return b ? b.id : null;
}
// 두 효과 합치기: 배율(○○Mul·typeMul)은 곱하고, 자연 회복(regen)은 늘어나는 몫을 더하고, 단계·확률(급소·한 턴 더 등)은 더하고, 나머지는 지닌 물건 쪽
function mergeHold(a, b) {
  const o = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (k === 'only') continue;
    if (k === 'typeMul') { o.typeMul = { ...(a.typeMul || {}) }; for (const [t, m] of Object.entries(v)) o.typeMul[t] = +((o.typeMul[t] || 1) * m).toFixed(3); }
    else if (typeof v === 'number' && typeof a[k] === 'number') o[k] = k === 'regen' ? +(a[k] + v - 1).toFixed(3) : /Mul$/.test(k) ? +(a[k] * v).toFixed(3) : a[k] + v;   // 자연 회복은 늘어나는 몫을 더한다 (2배 + 1.5배 = 2.5배)
    else o[k] = v;
  }
  return o;
}
const mergeCache = {};
// 지닌 물건 효과 (전용 도구는 정해진 포켓몬만) + 가방의 증표
const heldOf = c => {
  const own = c && c.held ? holdEffect(c, c.held) : null, bd = badgeOf(c);
  if (!bd) return own || {};
  const be = holdEffect(c, bd); if (!be) return own || {};
  if (!own) return be;
  const k = c.held + '|' + bd + '|' + sigLv(c.held) + '|' + sigLv(bd) + '|' + (c.fsp || '');
  return mergeCache[k] || (mergeCache[k] = mergeHold(be, own));
};
// 이 포켓몬에게 적용되는 날씨: 날씨 고정 전용 도구(뜨거운바위·햇살꽃잎 등)를 지니면 그 날씨 (모습·특성만, 층의 날씨는 그대로)
const wxFor = c => heldOf(c).fixWx || weatherNow();

// 마을 상점은 매일 지닌 물건 몇 개도 진열한다 (전용 도구는 진열하지 않는다)
const HELD_SHOP_POOL = Object.keys(HELD_ITEMS).filter(id => !HELD_ITEMS[id].sig && !HELD_ITEMS[id].special);   // special: 업적 보상·전용 진열만 (빛나는부적)
// 하나씩 고르게 뽑을 후보: 같은 묶음(group)은 그중 하나만 남긴다. one: 목록에서 하나 고르기
const heldPicks = (ids, one) => { const g = id => ITEMS[id].group, kinds = [...new Set(ids.map(g).filter(Boolean))]; return [...ids.filter(id => !g(id)), ...kinds.map(k => one(ids.filter(id => g(id) === k)))]; };
const SIG_ITEMS = Object.keys(HELD_ITEMS).filter(id => HELD_ITEMS[id].sig);
// 이 도구의 주인인 보스는 보물 상자를 떨어뜨릴 수 있다 (js/systems/chests.js bossDrop). tradeOnly 는 세지 않는다
const SIG_FIELD_ITEMS = SIG_ITEMS.filter(id => !HELD_ITEMS[id].tradeOnly);
const sigLegend = id => HELD_ITEMS[id].hold.only.some(sp => DATA.species[sp] && DATA.species[sp].lg);
// 이 포켓몬들 중 누군가가 주인인 전용 도구
const sigItemsFor = sps => SIG_FIELD_ITEMS.filter(id => HELD_ITEMS[id].hold.only.some(sp => sps.includes(sp)));
// 한 층에 떨어져 있는 아이템 수, 쓰러뜨린 적이 아이템을 떨어뜨릴 확률
const ITEMS_PER_FLOOR = [2, 4];
const ENEMY_DROP_CHANCE = 0.05;
