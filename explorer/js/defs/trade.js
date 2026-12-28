// 공통 표: 기술머신, 값, 전용 도구 강화, 물건 등급. defs.js 에서 나눈 것이라 전역 이름을 그대로 쓴다
'use strict';

// ── 기술머신: 한 번 쓰면 사라지고, 배운 기술은 그 포켓몬이 영구히 기억한다 ──
const TM_IDS = [];
// 원본 기술머신 + 새로 넣은 변화 기술의 기술머신 (js/extramoves.js)
// 되살린 기술의 기술머신은 맨 뒤에 (js/oldmoves.js, 원래 번호가 바뀌지 않게)
const TM_MOVES = [...DATA.tms, ...Object.keys(typeof EXTRA_TM !== 'undefined' ? EXTRA_TM : {}).map(Number).filter(m => !DATA.tms.includes(m)),
  ...Object.keys(typeof OLD_TM !== 'undefined' ? OLD_TM : {}).map(Number).filter(m => !DATA.tms.includes(m)),
  ...Object.keys(typeof TERRAIN_TM !== 'undefined' ? TERRAIN_TM : {}).map(Number).filter(m => !DATA.tms.includes(m)),   // 필드 기술 (v0.100, js/terrainmoves.js)
  ...(typeof PMD_TM !== 'undefined' ? PMD_TM : [])];   // 불가사의 던전 오리지널 기술 (수평베기·진공베기, 모든 포켓몬)
TM_MOVES.forEach((mid, i) => {
  const m = DATA.moves[mid], id = 'tm' + mid;
  ITEMS[id] = {
    n: `기술머신${String(i + 1).padStart(3, '0')} ${m.n}`, tm: true, mv: mid, no: i + 1, icon: '💿', use: 'tm',
    d: `${typeName(m.t)} 타입 ${['', '변화', '물리', '특수'][m.c]} 기술 「${m.n}」을 가르친다. 한 번 쓰면 사라진다.`,
    price: m.c === 1 ? 1500 : 800 + (m.p || 0) * 15,
  };
  TM_IDS.push(id);
});

// 가격 올리기: 값이 CHEAP_LIMIT 이하인 물건은 CHEAP_MUL배, 그보다 비싼 물건은 PRICEY_MUL배
// (지닌 물건 배율을 곱한 뒤 기준, 파는 값도 따라 오른다)
const CHEAP_LIMIT = 3000, CHEAP_MUL = 2, PRICEY_MUL = 1.5;
for (const it of Object.values(ITEMS)) if (it.price > 0) it.price = Math.round(it.price * (it.price <= CHEAP_LIMIT ? CHEAP_MUL : PRICEY_MUL) / 10) * 10;
Object.assign(ITEMS.masterbook, { price: 20000, sellAt: 2500 });   // 숙련맥스: 마을 상점 ₽20000 고정 (가격 올리기와 따로, v0.98). 파는 값은 살 때 ₽10000 이던 때 그대로
// 상점에 늘 있는 기본 물건은 값을 따로 더 올린다 (오랭열매·사과·과사열매 2배), 탈출구슬은 비싸게
for (const id of ['oran', 'apple', 'leppa']) ITEMS[id].price *= 2;
ITEMS.escape.price = 3000;
// 켈리몬 상점(하늘의 탐험대) 값을 기준으로 다시 맞춘다: 원작 값 × KECLEON_MUL, 지금 값보다 싸지면 지금 값 그대로 (올리기만)
// 겹치는 물건은 원작의 1개 값 (상점은 5개씩 판다). 원작에 없는 물건은 비슷한 물건의 값
// 파는 값은 올리기 전 값 기준 그대로 (던전에서 주운 물건을 팔아 버는 돈은 변하지 않게)
const KECLEON_MUL = 4;
const KECLEON_PRICE = {
  oran: 50, apple: 25, bigapple: 150, heal: 250, reviver: 800, elixir: 250,
  blast: 30, sleep: 70, warp: 20, stun: 70, poisonseed: 70, confuseseed: 70,
  cheri: 80, chesto: 80, pecha: 60, rawst: 90, persim: 80, sitrus: 100, lum: 150,
  lumi: 150, foesleep: 150, radar: 150, trapbust: 150, paraorb: 150, sloworb: 150,
  thorn: 4, goldthorn: 10, gravel: 2,
};
// 기술머신은 원작 6000~9000 (변화 기술·약한 기술 6000, 위력 120 이상 9000)
for (const id of TM_IDS) { const m = DATA.moves[ITEMS[id].mv]; KECLEON_PRICE[id] = m.c === 1 ? 6000 : 6000 + Math.min(1, Math.max(0, ((m.p || 0) - 60) / 60)) * 3000; }
// 지닌 물건은 원작 리본·밴드·스카프 2500~4500 근처 (원래 정한 값이 높을수록 비싸게)
for (const [id, h] of Object.entries(HELD_ITEMS)) KECLEON_PRICE[id] = 2000 + h.price * 0.7;
for (const [id, p] of Object.entries(KECLEON_PRICE)) {
  const it = ITEMS[id], raw = p * KECLEON_MUL * (it.stack ? 5 : 1), unit = raw >= 1000 ? 100 : 10, v = Math.round(raw / unit) * unit;
  if (v > it.price) { it.sellAt = it.price * SELL_RATE; it.price = v; }
}
// 기술머신은 위 값에서 ₽10000 내린다 (₽14000~26000, v0.56 5000 → v0.60 10000). 파는 값은 그대로
const TM_DISCOUNT = 10000;
for (const id of TM_IDS) ITEMS[id].price -= TM_DISCOUNT;
// 늘 파는 기본 물건(오랭열매·사과·과사열매)은 절반 값 (v0.52). 파는 값은 그대로
for (const id of ['oran', 'apple', 'leppa']) { const it = ITEMS[id]; it.sellAt = sellOf(id); it.price = Math.round(it.price / 2 / 10) * 10; }
const PMD_TM_IDS = (typeof PMD_TM !== 'undefined' ? PMD_TM : []).map(mid => 'tm' + mid), PRICE_GROUPS = { vitamin: Object.keys(VITAMINS), pmdTm: PMD_TM_IDS };
// 보물과 부활씨는 비싸게, 무속성 기술머신은 싸게 (docs/design.md "마을 상점"). 파는 값은 그대로
for (const [id, p] of Object.entries(EX.data.itemGrades.prices)) for (const k of PRICE_GROUPS[id] || [id]) { ITEMS[k].sellAt = sellOf(k); ITEMS[k].price = p; }
// 상점에 늘 있는 물건 (맨 위에 고정). 나머지 진열은 날마다 바뀐다
const SHOP_FIXED = ['oran', 'apple', 'leppa', 'stone', 'link', 'masterbook'];   // 숙련맥스 (v0.98): 새로 키울 때 숙련도 올리는 수고를 덜도록
// 기술머신 상점에 늘 있는 것: 교배기술머신과 무속성 기술머신 (불가사의 던전 오리지널 기술, 모든 포켓몬)
const TM_FIXED = ['eggtm', ...PMD_TM_IDS];
// 업적을 달성하면 늘 진열되는 물건: 물건 → 업적 id (빛나는부적: 도감 완성. 처음 한 번은 업적 보상으로 받고, 잃어버리면 여기서 산다)
const SHOP_UNLOCK = {};   // 업적을 이루면 상점에 늘 진열되는 물건 (v0.100: 빛나는부적은 늘 적용으로 바뀌어 빠짐)
const shopFixedFor = s => [...SHOP_FIXED, ...Object.keys(SHOP_UNLOCK).filter(id => s && s.ach && s.ach[SHOP_UNLOCK[id]])];

// ── 전용 도구 강화 (v0.100): 도구 종류마다 계정에 +1 ~ +SIG_UP_MAX (save.sigLv). 지닌 탐험대에게만 적용 ──
//  단계마다 모든 배율 +SIG_UP_STEP (타입 위력·능력치·회피 등), 자연 회복 +0.25, 한 턴 더 +2%p, 최대 단계면 급소율 +1
//  재료 (n = 올라갈 단계): 그 도구 타입의 타입 강화 도구(목탄·신비의물방울 등) n개 + 돈 (balance.js 의 chest.upgrade) × n
//  +4 (SIG_UP_TOP, v0.102): +3인 도구에 청정의 결정(청정의 탑 99층 보상) 하나를 쓴다. 강화 폭이 크다:
//   모든 도구에 PP를 쓰지 않을 확률 SIG_TOP_PPFREE (숙련도와 따로), 초전설이 아니면 올려 주는 능력치의 절반만큼 나머지 능력치(공·방·특공·특방·스피드)도 오른다
const SIG_UP_MAX = 3, SIG_UP_TOP = 4, SIG_UP_STEP = 0.05, SIG_TOP_PPFREE = 0.4, SIG_TOP_FLAT = 1.1;
const SIG_TOP_STATS = ['atkMul', 'defMul', 'spaMul', 'spdMul', 'speedMul'];
const sigUltra = id => HELD_ITEMS[id].hold.only.some(sp => ULTRA_LEGEND_IDS.has(sp) || (DATA.species[sp] && DATA.species[sp].f && ULTRA_LEGEND_IDS.has(DATA.species[sp].f[0])));
const SIG_UP_MULS = ['stabMul', 'atkMul', 'defMul', 'spaMul', 'spdMul', 'speedMul', 'evaMul', 'accMul', 'physMul', 'specMul'];
const sigUpgradable = id => SIG_ITEMS.includes(id);
const sigLv = id => (sigUpgradable(id) && typeof Game !== 'undefined' && Game.save && Game.save.sigLv && Math.min(SIG_UP_TOP, Game.save.sigLv[id] || 0)) || 0;
// 도구의 타입 순서: 주인 포켓몬의 타입을 앞에 (진흙팩은 물 → 땅). 재료는 맨 앞 타입의 타입 강화 도구
const sigTypes = id => { const h = HELD_ITEMS[id].hold, own = DATA.species[h.only[0]].t; return Object.keys(h.typeMul || {}).map(Number).sort((a, b) => (own.includes(b) - own.includes(a)) || own.indexOf(a) - own.indexOf(b)); };
const sigMatType = id => sigTypes(id)[0] || DATA.species[HELD_ITEMS[id].hold.only[0]].t[0];
const sigUpCost = (id, to) => to > SIG_UP_MAX ? { item: 'purecrystal', n: 1, money: 0 } : { item: TYPE_BOOST_ITEM[sigMatType(id)], n: to, money: EX.data.balance.chest.upgrade * to };
const sigHoldCache = {};
// 이 전용 도구의 주인들이 특수 쪽인지: 종족값 특수공격 합 > 공격 합 (가이오가·테라파고스·네크로즈마 등. 바뀐 모습도 함께 센다)
function sigSpecial(id) {
  let atk = 0, spa = 0;
  for (const sp of HELD_ITEMS[id].hold.only) { const b = DATA.species[sp]?.b; if (b) { atk += b[1]; spa += b[3]; } }
  return spa > atk;
}
function sigHoldAt(id, lv) {
  const k = id + '+' + lv;
  if (sigHoldCache[k]) return sigHoldCache[k];
  const u = { ...HELD_ITEMS[id].hold }, add = v => +(v + SIG_UP_STEP * lv).toFixed(2);
  for (const m of SIG_UP_MULS) if (u[m]) u[m] = add(u[m]);
  if (u.typeMul) u.typeMul = Object.fromEntries(Object.entries(u.typeMul).map(([ty, v]) => [ty, add(v)]));
  if (u.regen) u.regen += 0.25 * lv;
  if (u.speedy) u.speedy = +(u.speedy + 0.02 * lv).toFixed(2);
  if (u.critStage && lv >= SIG_UP_MAX && u.critStage < 2) u.critStage += 1;   // 급소율은 +2단계까지 (3단계면 늘 급소: 대파·럭키펀치 +3이 확정 급소가 되던 문제, v0.100)
  if (!SIG_UP_MULS.some(m => u[m]) && !u.typeMul && !u.regen && !u.speedy) u[sigSpecial(id) ? 'spaMul' : 'atkMul'] = add(1);   // 배율이 없는 도구(대파·럭키펀치 등)는 공격이 오른다. 특수 쪽 포켓몬(쪽빛구슬·스텔라결정 등)은 특수공격 (v1.03)
  if (lv >= SIG_UP_TOP) {
    u.ppFree = SIG_TOP_PPFREE;
    const g = Math.max(0, ...SIG_TOP_STATS.map(s => (u[s] || 1) - 1));   // 올려 주는 능력치 중 가장 큰 폭
    if (!sigUltra(id)) for (const s of SIG_TOP_STATS) u[s] = Math.max(u[s] || 1, +(g > 0 ? 1 + g / 2 : SIG_TOP_FLAT).toFixed(2));   // 능력치 배율이 없는 도구는 모두 SIG_TOP_FLAT배
  }
  return (sigHoldCache[k] = u);
}
// 강화한 효과를 글로 (성장)
const SIG_UP_NAMES = L({ stabMul: '자기 타입 기술', atkMul: '공격', defMul: '방어', spaMul: '특수공격', spdMul: '특수방어', speedMul: '스피드', evaMul: '회피율', accMul: '명중률', physMul: '물리 위력', specMul: '특수 위력' },
  { stabMul: 'Own-type moves', atkMul: 'Attack', defMul: 'Defense', spaMul: 'Sp. Atk', spdMul: 'Sp. Def', speedMul: 'Speed', evaMul: 'Evasion', accMul: 'Accuracy', physMul: 'Physical power', specMul: 'Special power' });
function sigUpText(id, lv) {
  const h = sigHoldAt(id, lv), N = SIG_UP_NAMES;
  return [...(h.typeMul ? [L(`${sigTypes(id).map(ty => typeName(ty)).join('·')} 기술 ${Object.values(h.typeMul)[0]}배`, `${sigTypes(id).map(ty => typeName(ty)).join('/')} moves ×${Object.values(h.typeMul)[0]}`)] : []),
    ...SIG_UP_MULS.filter(m => h[m]).map(m => L(`${N[m]} ${h[m]}배`, `${N[m]} ×${h[m]}`)), ...(h.regen ? [L(`자연 회복 ${h.regen}배`, `Natural HP recovery ×${h.regen}`)] : []),
    ...(h.speedy ? [L(`한 턴 더 ${Math.round(h.speedy * 100)}%`, `Extra turn ${Math.round(h.speedy * 100)}%`)] : []), ...(h.critStage ? [L(`급소율 +${h.critStage}단계`, `Crit ratio +${h.critStage}`)] : []), ...(h.ppFree ? [L(`PP를 안 쓸 확률 ${Math.round(h.ppFree * 100)}%`, `${Math.round(h.ppFree * 100)}% chance to use no PP`)] : [])].join(' · ');
}
// 강화 전 → 강화 후 수치와 새로 붙은 효과 (설명 끝에 붙인다). 예) [+4: 물·땅 기술 1.2→1.4배 · 자연 회복 2→3배 / 추가: 공격·방어·특수공격·특수방어·스피드 1.1배 · PP를 안 쓸 확률 40%]
function sigUpDiff(id, lv) {
  const b = HELD_ITEMS[id].hold, h = sigHoldAt(id, lv);
  const N = SIG_UP_NAMES;
  const up = [], add = [], newMul = {};
  if (h.typeMul) up.push(L(`${sigTypes(id).map(t => typeName(t)).join('·')} 기술 ${Object.values(b.typeMul || {})[0] || 1}→${Object.values(h.typeMul)[0]}배`, `${sigTypes(id).map(t => typeName(t)).join('/')} moves ×${Object.values(b.typeMul || {})[0] || 1}→${Object.values(h.typeMul)[0]}`));
  for (const m of SIG_UP_MULS) if (h[m]) { if (b[m]) up.push(L(`${N[m]} ${b[m]}→${h[m]}배`, `${N[m]} ×${b[m]}→${h[m]}`)); else (newMul[h[m]] = newMul[h[m]] || []).push(N[m]); }
  for (const [v, names] of Object.entries(newMul)) add.push(L(`${names.join('·')} ${v}배`, `${names.join('/')} ×${v}`));
  if (h.regen) up.push(L(`자연 회복 ${b.regen || 1}→${h.regen}배`, `Natural HP recovery ×${b.regen || 1}→${h.regen}`));
  if (h.speedy) up.push(L(`한 턴 더 ${Math.round((b.speedy || 0) * 100)}→${Math.round(h.speedy * 100)}%`, `Extra turn ${Math.round((b.speedy || 0) * 100)}→${Math.round(h.speedy * 100)}%`));
  if (h.critStage && h.critStage !== b.critStage) (b.critStage ? up : add).push(b.critStage ? L(`급소율 +${b.critStage}→+${h.critStage}단계`, `Crit ratio +${b.critStage}→+${h.critStage}`) : L(`급소율 +${h.critStage}단계`, `Crit ratio +${h.critStage}`));
  if (h.ppFree) add.push(L(`PP를 안 쓸 확률 ${Math.round(h.ppFree * 100)}%`, `${Math.round(h.ppFree * 100)}% chance to use no PP`));
  return `[+${lv}: ${[up.join(' · '), add.length ? `${L('추가', 'New')}: ${add.join(' · ')}` : ''].filter(Boolean).join(' / ')}]`;
}
// 강화한 전용 도구의 설명: 어디서 보든(가방·창고·지닌 물건) 지금 강화 단계의 효과를 붙인다 (v0.102 보강: 지닌 물건을 빼면 가방에서 강화 전 효과로 보였다)
// 자동으로 만든 증표: 던전에서 타입이 다른 모습이 되면 그 모습의 타입을 따른다는 설명 (버드렉스 백마·흑마 등. 모습은 나중 파일에서도 더해지므로 처음 볼 때 계산)
const adaptNoteCache = {};
function adaptNote(id) {
  if (adaptNoteCache[id] != null) return adaptNoteCache[id];
  const h = HELD_ITEMS[id].hold; let note = '';
  if ((h.adapt || (ITEMS[id] || HELD_ITEMS[id]).badge) && h.typeMul) {
    const bt = Object.keys(h.typeMul).map(Number);
    const fs = Object.keys(DATA.species).map(Number).filter(k => { const s = DATA.species[k]; return (h.only.includes(k) || (s.fc && s.f && h.only.includes(s.f[0]))) && !sameTypes(s.t, bt); });
    if (fs.length) note = ' 진화형이나 모습마다 그 포켓몬의 타입 기술을 올린다.';
  }
  if (typeof Game !== 'undefined') adaptNoteCache[id] = note;   // 모든 파일을 읽은 뒤에만 기억한다
  return note;
}
for (const id of SIG_ITEMS) { const d0 = ITEMS[id].d; Object.defineProperty(ITEMS[id], 'd', { get: () => { const lv = sigLv(id), d1 = d0 + adaptNote(id) + (ITEMS[id].badge ? ' 가방에 있어도 효과가 있다.' : ''); return lv ? `${d1} ${sigUpDiff(id, lv)}` : d1; }, enumerable: true, configurable: true }); }
const sigTag = id => { const lv = sigLv(id); return lv ? ` +${lv}` : ''; };   // 이름 뒤에 붙이는 강화 단계

// 기술머신과 메가스톤은 던전 타입에 맞는 것만 나온다 (기술머신은 기술 타입, 메가스톤은 메가진화한 모습의 타입). 타입이 정해지지 않은 던전은 전부
function typeFits(dg, id) {
  const it = ITEMS[id], ts = dg && dg.types;
  if (!ts || !it) return true;
  if (it.tm) return ts.includes(DATA.moves[it.mv].t);
  if (it.mega) return DATA.species[it.formTo].t.some(t => ts.includes(t));
  return true;
}
// 아이템 분류 (던전 정보의 묶음과 드롭 상한에 쓴다)
function itemGroup(id) {
  const it = ITEMS[id];
  if (it.tm) return 'tm';
  if (it.held) return 'held';
  if (VITAMINS[id] || ['candy', 'abcapsule', 'eggtm', 'abpatch', 'reviver'].includes(id)) return 'rare';
  if (it.use === 'cureOne' || it.use === 'chesto' || ['lum', 'leppa', 'liechi', 'ganlon', 'petaya', 'apicot', 'salac', 'starf', 'lansat', 'oran', 'sitrus'].includes(id)) return 'berry';
  if (it.use === 'food' || it.use === 'heal' || it.use === 'healPct' || it.use === 'fullheal' || it.use === 'cure' || it.use === 'pp') return 'heal';
  if (GUMMIES[id]) return 'gummy';
  if (it.throw) return 'throw';
  return 'misc';
}
// 로그라이크(긴 던전)는 PP가 모자라기 쉬워서 PP 회복 아이템이 더 잘 나온다. 영양제도 ROGUE_RARE_MUL배 (파밍할 수 있게)
const ROGUE_DROP_MUL = { leppa: 4, elixir: 2 }, ROGUE_RARE_MUL = 4;
const moneyPile = lvl => Math.round(rint(4, 12) * (1 + lvl / 6));
// 로그라이크에 들어간 포켓몬 (js/dungeon.js enter): 그 포켓몬이 배울 수 있는 기술머신만 나온다
let ROGUE_LEARNER = null;
const tmBits = {};
// 이 포켓몬은 다음 포켓몬이 배우는 기술머신도 배울 수 있다 (버드렉스: 블리자포스·레이스포스를 영입했으면, 기수 모습으로 쓰도록)
const TM_ALSO = { 898: [896, 897] };
function canLearnTM(sp, mid) {
  if (canLearnTM1(sp, mid)) return true;
  const also = TM_ALSO[sp]; if (!also) return false;
  return typeof Game !== 'undefined' && also.some(x => EX.systems.roster.owns(Game.save, x) && canLearnTM1(x, mid));
}
function canLearnTM1(sp, mid) {
  if (typeof CHAMP_TM !== 'undefined' && CHAMP_TM[sp] && CHAMP_TM[sp].includes(mid)) return true;   // 포켓몬 챔피언스 기준으로 더한 기술 (js/champmoves.js)
  if (typeof EXTRA_TM !== 'undefined' && EXTRA_TM[mid] && !DATA.tms.includes(mid)) return EXTRA_TM[mid].includes(+sp);
  if (typeof OLD_TM !== 'undefined' && OLD_TM[mid] && !DATA.tms.includes(mid)) return OLD_TM[mid].includes(+sp);
  if (typeof TERRAIN_TM !== 'undefined' && TERRAIN_TM[mid]) return TERRAIN_TM[mid].includes(+sp);
  if (typeof PMD_TM !== 'undefined' && PMD_TM.includes(mid)) return true;   // 수평베기·진공베기: 모든 포켓몬
  const i = DATA.tms.indexOf(mid);
  if (i < 0) return false;
  if (!(sp in tmBits)) tmBits[sp] = BigInt('0x' + (DATA.species[sp].tm || '0'));
  return ((tmBits[sp] >> BigInt(i)) & 1n) === 1n;
}
const tmMovesOf = sp => TM_MOVES.filter(mid => canLearnTM(sp, mid));
