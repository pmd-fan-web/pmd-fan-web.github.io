// 전투 / 성장 메커니즘
'use strict';

const NORMAL_ATTACK = { n: '공격', t: 0, p: 40, a: 100, pp: 0, c: 2, r: 'f', fg: [1], basic: true };
// 불가사의부적(껍질몬)도 그냥 공격은 이 확률로 맞는다
const WONDER_GUARD_BASIC = 0.3;
const MAX_LEVEL = 100;

const ENDLESS_MAX_LEVEL = 999;   // 끝없는 던전에서만: 레벨 한계 없음 (v1.05, 표시용 최대)
const expFor = lv => lv > ENDLESS_MAX_LEVEL ? Infinity : Math.pow(lv, 3);   // Lv100까지 오를 수 있다 (예전엔 Lv99→100 필요 경험치가 무한대였다)
// 레벨업 속도: 얻는 경험치를 이 수로 나눈다 (= 필요 경험치 배수). 경험치 표 자체는 모두 같아서 기존 세이브가 흐트러지지 않는다
//  전설·준전설·환상 2배, 울트라비스트·패러독스 1.6배 (종족값이 높아 레벨이 빨리 오르는 것 보정)
//  그 밖에는 원작의 성장 그룹을 절반쯤만 반영: 느림 1.15 · 보통-느림 1.05 · 보통 1 · 빠름 0.9 · 불규칙 0.85 · 변동 1.2
const LEGEND_EXP_DIV = 2, STRONG_EXP_DIV = 1.6;
// 모든 포켓몬 공통: 적을 쓰러뜨려 얻는 경험치 배율, 보스·수배범 배율 (v0.29에서 1 → 0.5, 3 → 2 / v0.30에서 0.5 → 0.3)
const EXP_RATE = 0.3, BOSS_EXP_MUL = 2;
const GROWTH_EXP_DIV = { 1: 1.15, 2: 1, 3: 0.9, 4: 1.05, 5: 0.85, 6: 1.2 };
function expDiv(sp) {
  const d = DATA.species[sp]; if (!d) return 1;
  if (d.lg) return LEGEND_EXP_DIV;
  const base = d.f ? d.f[0] : +sp;
  if ((typeof PARADOX !== 'undefined' && PARADOX.includes(base)) || (typeof ULTRA_BEASTS !== 'undefined' && ULTRA_BEASTS.includes(base))) return STRONG_EXP_DIV;
  return GROWTH_EXP_DIV[d.gr || 2] || 1;
}

function calcStats(sp, lv, iv) {
  const b = DATA.species[sp].b;
  const f = B => Math.floor((2 * B + iv) * lv / 100);
  return {
    maxhp: f(b[0]) + lv + 10,
    atk: f(b[1]) + 5, def: f(b[2]) + 5, spa: f(b[3]) + 5, spd: f(b[4]) + 5, spe: f(b[5]) + 5,
  };
}

// 종족값이 모두 B인 개체의 능력치 (화난 상점 켈리몬)
function statsFromBase(B, lv, iv) {
  const f = Math.floor((2 * B + iv) * lv / 100);
  return { maxhp: f + lv + 10, atk: f + 5, def: f + 5, spa: f + 5, spd: f + 5, spe: f + 5 };
}

function isDamaging(mid) { const m = DATA.moves[mid]; return m && m.c !== 1; }

function defaultMoves(sp, lv) {
  const list = [];
  for (const [l, m] of DATA.species[sp].l) if (l <= lv && !list.includes(m)) list.push(m);
  let moves = list.slice(-4);
  if (!moves.some(isDamaging)) {
    const dmg = list.filter(isDamaging).pop();
    if (dmg) moves = [dmg, ...moves.slice(-3)];
  }
  return moves;
}
const learnableUpTo = (sp, lv) => [...new Set(DATA.species[sp].l.filter(([l]) => l <= lv).map(x => x[1]))];
const learnedAt = (sp, lv) => DATA.species[sp].l.filter(([l]) => l === lv).map(x => x[1]);
// 레벨업 알림용: 진화 전 모습이 그 레벨에 배우는 기술도 (예: 버섯꼬의 Lv40 버섯포자를 먼저 진화한 버섯모도)
//  더 낮은 레벨에서 이미 나온 기술은 빼서 다시 묻지 않는다 (v1.13: 진화 뒤 진화 전 모습의 레벨에서 같은 기술을 또 물었다)
//  form: 캐릭터 탭에서 골라 둔 모습 (버드렉스 백마 탄 모습 등은 기술 목록이 따로다)
//  from: 이 포켓몬이 시작한 레벨. 그보다 낮은 레벨은 지나온 적이 없어서 물어본 적도 없다 (v1.14 보강: 진화형으로 시작하는 로그라이크에서 기술을 못 배웠다)
const learnedAtAll = (sp, lv, form, from = START_LEVEL) => {
  const line = [sp, ...(form && form !== sp && DATA.species[form] ? [form] : []), ...preEvos(sp)];
  const earlier = new Set(line.flatMap(s => DATA.species[s].l.filter(([l]) => l > from && l < lv).map(x => x[1])));
  return [...new Set(line.flatMap(s => learnedAt(s, lv)))].filter(m => !earlier.has(m));
};

// 던전 안에서 쓰는 개체
// ── 기술 숙련도: 포켓몬마다·기술마다 쓴 횟수 (save.mastery[sp][mid], 기술을 빼도 남고 로그라이크에서도 쌓인다) ──
// ★n까지 필요한 사용 횟수 = 기본 PP의 절반 × (1 + 2 + … + n). ★마다 PP 최대치 +10%, PP를 안 쓸 확률 +3% (★10: +100%, 30%)
const MASTERY_MAX = 10, MASTERY_PP = 0.1, MASTERY_FREE = 0.03;
const masteryUses = (sp, mid) => ((typeof Game !== 'undefined' && Game.save && Game.save.mastery && Game.save.mastery[sp]) || {})[mid] || 0;
const masteryNeed = (mid, n) => Math.ceil(DATA.moves[mid].pp / 2 * n * (n + 1) / 2);   // ★n까지의 누적 횟수
function masteryLevel(sp, mid) {
  const u = masteryUses(sp, mid);
  let n = 0;
  while (n < MASTERY_MAX && u >= masteryNeed(mid, n + 1)) n++;
  return n;
}
const masteryMaxPP = (sp, mid) => Math.round(DATA.moves[mid].pp * (1 + MASTERY_PP * masteryLevel(sp, mid)));
const masteryFree = (sp, mid) => MASTERY_FREE * masteryLevel(sp, mid);
// 기술 하나 (탐험대는 숙련도만큼 PP 최대치가 늘어난다)
function newMove(c, mid) {
  const max = c && (c.player || c.ally) ? masteryMaxPP(c.sp, mid) : DATA.moves[mid].pp;
  return { id: mid, pp: max, max };
}

function makeCreature(sp, lv, opts = {}) {
  const d = DATA.species[sp];
  const iv = opts.player || opts.ally ? 31 : 8;   // 플레이어와 동료는 개체값 최고
  const c = {
    sp, lv, exp: opts.exp || expFor(lv), types: d.t.slice(), player: !!opts.player, ally: !!opts.ally,
    iv, stages: {}, status: null, statusT: 0, flinch: false, dir: 0, x: 0, y: 0, id: Math.random(),
    ...applyBoost(calcStats(sp, lv, iv), opts.boost),
  };
  if (opts.boost) c.boost = { ...opts.boost };
  c.ability = opts.ability != null ? opts.ability : (opts.player || opts.ally ? defaultAbility(sp) : randomAbility(sp));
  c.hp = c.maxhp;
  const ml = opts.moves || defaultMoves(sp, lv);
  c.moves = ml.map(id => newMove(c, id));
  if (opts.pp) c.moves.forEach((m, i) => { if (opts.pp[i] != null) m.pp = Math.min(m.max, opts.pp[i]); });
  return c;
}

// 영양제·구미로 올린 능력치. 끝없는 던전(c.scaleBoost)은 레벨에 비례해서 (Lv100에서 전부, Lv50이면 절반, v1.05)
function boostedStats(c, st) {
  if (!c.scaleBoost || !c.boost) return applyBoost(st, c.boost);
  const full = applyBoost({ ...st }, c.boost), f = Math.min(1, c.lv / MAX_LEVEL);
  for (const k of Object.keys(STAT_KO)) st[k] += Math.floor((full[k] - st[k]) * f);
  return st;
}
function recalc(c) {
  const old = c.maxhp;
  Object.assign(c, c.baseAll ? statsFromBase(c.baseAll, c.lv, c.iv) : boostedStats(c, calcStats(looksOf(c), c.lv, c.iv)));   // 모습이 바뀌면 그 모습의 능력치
  if (c.eBoost) for (const [k, v] of Object.entries(c.eBoost)) if (k in STAT_KO) c[k] += v;   // 끝없는 던전에서 먹은 구미 (그 탐험 동안만, v1.05)
  if (c.hpMul) c.maxhp = Math.floor(c.maxhp * c.hpMul);   // 보스·수배범의 HP 배율 (모습이 바뀌어도 유지)
  if (c.statMul) for (const k of ['atk', 'def', 'spa', 'spd']) c[k] = Math.floor(c[k] * c.statMul);
  if (c.tf) {   // 변신한 동안: HP는 원래 포켓몬 기준, 나머지 능력치는 TF_STAT_MUL배
    c.maxhp = boostedStats(c, calcStats(c.sp, c.lv, c.iv)).maxhp + ((c.eBoost && c.eBoost.maxhp) || 0);
    for (const k of ['atk', 'def', 'spa', 'spd', 'spe']) c[k] = Math.floor(c[k] * TF_STAT_MUL);
  }
  c.hp = clamp(c.hp + (c.maxhp - old), 1, c.maxhp);
}

// 능력 단계 (공격·방어·특공·특방): +1마다 +25%, 최대 +6에 2.5배 / −6에 0.4배 (v0.50 너프, 원래는 +6에 4배)
const stageMul = s => s >= 0 ? (4 + s) / 4 : 4 / (4 - s);
// 스피드 단계: 기본 스피드 차이 보정(최대 ±20%)과 따로, 단계 차이 1마다 명중 ×(1+SPEED_STAGE_ACC) 곱연산 (+6이면 내 명중 ×1.34, 나를 노리는 공격 ÷1.34)
const SPEED_STAGE_ACC = 0.05;
const accMul = s => s >= 0 ? (3 + s) / 3 : 3 / (3 - s);

// 불가사의 던전식 상성: 효과가 굉장함 1.4배, 별로 0.7배, 원래 무효인 상성은 0.5배 (이중이면 곱해짐)
// 특성에 의한 무효(부유, 저수 등)는 calcHit/resolveHit에서 따로 처리한다
const TYPE_MUL = { 2: 1.4, 0.5: 0.7, 0: 0.5, 1: 1 };
// mid: 상성이 특별한 기술 (프리즈드라이: 물에게 굉장함 / 플라잉프레스: 격투+비행 상성 / 사우전드애로: 비행에게도 보통)
const FREEZE_DRY = 573, FLYING_PRESS = 560, THOUSAND_ARROWS = 614;
function typeEff(moveType, types, mid) {
  if (!moveType) return 1;
  // 굉장함과 별로가 겹치면 서로 지워서 보통(1배)이 된다 (1.4 × 0.7 = 0.98로 '별로'가 되지 않게)
  let n = 0, e = 1;
  for (const a of mid === FLYING_PRESS ? [moveType, 3] : [moveType]) for (const t of types) {
    let c = DATA.chart[a - 1][t - 1];
    if (mid === FREEZE_DRY && t === 11) c = 2;
    if (mid === THOUSAND_ARROWS && a === 5 && t === 3) c = 1;
    if (c === 2) n++; else if (c === 0.5) n--; else if (c === 0) e *= TYPE_MUL[0];
  }
  return e * (n > 0 ? TYPE_MUL[2] ** n : n < 0 ? TYPE_MUL[0.5] ** -n : 1);
}

// 현재 날씨 (플레이어가 날씨부정/에어록이면 무효)
// 실제 날씨 이름 (아주 강한 햇살 등 전용 날씨 그대로). 효과 계산은 weatherNow (전용 날씨는 쾌청·비로 본다)
function weatherRaw() {
  if (!CUR_WEATHER) return null;
  if (typeof Dungeon !== 'undefined' && Dungeon.floor && abilityOf(Dungeon.floor.player).cloudNine) return null;
  return CUR_WEATHER;
}
// 필드 (v0.100, js/defs.js TERRAINS): 땅에 있는 포켓몬만 (비행 타입·부유 특성은 떠 있다)
const grounded = c => !!c && !(c.types || []).includes(3) && !abilityOf(c).levitate;
const terrainNow = () => CUR_TERRAIN;
const terrainOn = (c, t) => CUR_TERRAIN === t && grounded(c);
const TERRAIN_PULSE = 805, EXPANDING_FORCE = 797, MISTY_EXPLOSION = 802, RISING_VOLTAGE = 804, QUAKE_MOVES = [89, 523, 222];
function weatherNow() {
  if (!CUR_WEATHER) return null;
  if (WEATHERS[CUR_WEATHER] && WEATHERS[CUR_WEATHER].base) return weatherRaw() && WEATHERS[CUR_WEATHER].base;
  if (typeof Dungeon !== 'undefined' && Dungeon.floor && abilityOf(Dungeon.floor.player).cloudNine) return null;
  return CUR_WEATHER;
}
// 스피드: 명중률·회피율 보정에 쓰인다
function speedOf(c) {
  let s = c.spe * (abVal(c, 'speedMul') || 1) * (heldOf(c).speedMul || 1) * (c.player && c.partners === 0 ? SOLO_STAT_MUL : 1);
  if (abilityOf(c).quickFeet && c.status) s *= 1.5;
  else if (c.status === 'par') s *= 0.5;
  return s;
}
// 스피드 차이 → 명중 배율: 스피드(특성·물건·마비 포함) 2배 빠르면 +20%, 절반이면 −20% (최대 ±20%) × 1.05^(스피드 단계 차이)
function speedAccMul(att, def) {
  const st = ((att.stages && att.stages[6]) || 0) - ((def.stages && def.stages[6]) || 0);
  return clamp(1 + 0.2 * Math.log2(speedOf(att) / speedOf(def)), 0.8, 1.2) * (1 + SPEED_STAGE_ACC) ** st;
}

// 기술 분류
const hasFlag = (m, f) => !!(m.fg && m.fg.includes(f));
const isContact = m => hasFlag(m, 1);
const isSlicing = m => SLICING_MOVES.has(m.id);   // 원작 목록 (js/moverules.js)
// 특성이 바꾸는 기술 타입: 노말스킨(모든 기술 → 노말), 촉촉보이스(소리 기술 → 물), 페어리스킨 등(노말 기술 → 그 타입). 타입 없는 기본 공격은 그대로
// 덩굴방망이(오거폰): 쓰고 있는 가면의 타입 (풀 말고 다른 타입). 가면이 없으면 풀
function ivyType(att, move) {
  if (!move.ivy) return move.t;
  const s = DATA.species[looksOf(att)];
  return (s && s.f && s.f[0] === 1017 && s.t.find(t => t !== 12)) || move.t;
}
function moveType(att, move) { const A = abilityOf(att), t = move.id === TERRAIN_PULSE && CUR_TERRAIN && grounded(att) ? TERRAINS[CUR_TERRAIN].type : ivyType(att, move); return A.normalize && t ? 1 : A.soundType && hasFlag(move, 9) ? A.soundType : A.skin && t === 1 ? A.skin : t; }
function bestStatKey(c) { return ['atk', 'def', 'spa', 'spd'].reduce((b, k) => (c[k] > c[b] ? k : b), 'atk'); }

// 플라워기프트: 쾌청이면 같은 편(탐험대끼리, 적끼리)에 플라워기프트를 가진 포켓몬이 있으면 공격·특수방어 1.5배 (v0.99)
function flowerGiftAlly(c) {
  if (typeof Dungeon === 'undefined' || !Dungeon.floor) return false;
  const F = Dungeon.floor, mine = !!(c.player || c.ally);
  return [F.player, ...F.mons].some(o => o && o !== c && o.hp > 0 && !o.npc && !!(o.player || o.ally) === mine && abilityOf(o).flowerGift && wxFor(o) === 'sun');   // 햇살꽃잎을 지닌 체리꼬는 늘
}
// 특성에 의한 능력치 배율 (brk: 틀깨기 등으로 공격받는 쪽이면 방어 특성 배율을 무시한다, v0.99)
function statMul(c, key, brk) {
  const A = brk ? {} : abilityOf(c);
  let m = 1;
  if (key === 'atk') {
    const am = abVal(c, 'atkMul'); if (am) m *= am;
    if (A.guts && c.status) m *= 1.5;
    if (A.toxicBoost && c.status === 'psn') m *= 1.5;
    if (A.slowStart && c.slowT > 0) m *= 0.5;
    if (A.defeatist && c.hp * 2 <= c.maxhp) m *= 0.5;
  } else if (key === 'spa') {
    const sm = abVal(c, 'spaMul'); if (sm) m *= sm;
    if (A.flareBoost && c.status === 'brn') m *= 1.5;
    if (A.defeatist && c.hp * 2 <= c.maxhp) m *= 0.5;
  } else if (key === 'def') {
    if (A.marvel && c.status) m *= 1.5;
    const dfm = abVal(c, 'defMul'); if (dfm) m *= dfm;   // 풀모피 (그래스필드) 등
  } else if (key === 'spd') {
    const dm = !brk && abVal(c, 'spdMul'); if (dm) m *= dm;
  }
  if ((key === 'atk' || key === 'spd') && !brk && !A.flowerGift && flowerGiftAlly(c)) m *= 1.5;   // 같은 편의 플라워기프트 (쾌청)
  const bm = abVal(c, 'bestStatMul');   // 쿼크차지 / 고대활성(쾌청)
  if (bm && key === bestStatKey(c)) m *= bm;
  const H = heldOf(c);
  if (H[key + 'Mul']) m *= H[key + 'Mul'];
  if (H.eviolite && (key === 'def' || key === 'spd') && DATA.species[c.sp].v.length) m *= 1.5;
  if (c.player && c.partners === 0) m *= SOLO_STAT_MUL;   // 혼자 탐험 보정
  return m;
}
function evasionMul(c, A) {
  let m = (A === abilityOf(c) ? abVal(c, 'evasion') : A.evasion) || 1;
  if (A.runAway && c.hp * 4 <= c.maxhp) m *= 1.5;
  if (A.tangled && c.status === 'cnf') m *= 1.5;
  m *= heldOf(c).evaMul || 1;
  return m;
}
// 공격 측 위력 배율
function powerMul(att, def, move, mt, A) {
  let m = 1;
  if (A.pinch === mt && att.hp * 3 <= att.maxhp) m *= 1.5;
  if (A.typeMul && A.typeMul[mt]) m *= A.typeMul[mt];
  if (A.technician && move.p <= 60) m *= 1.5;
  if (A.flagMul && hasFlag(move, A.flagMul[0])) m *= A.flagMul[1];
  if (A.slicing && isSlicing(move)) m *= A.slicing;
  if (A.sheer && (move.ail || move.fl || (move.sc && !move.ss))) m *= 1.3;
  if (A.reckless && move.dr < 0) m *= 1.2;
  if ((A.skin && move.t === 1) || (A.normalize && move.t)) m *= 1.2;
  if (A.rival && def.types.some(t => att.types.includes(t))) m *= 1.25;
  if (A.vsTypeMul) for (const t of def.types) if (A.vsTypeMul[t]) m *= A.vsTypeMul[t];
  if (att.flashFire && mt === 10) m *= 1.5;
  // 필드: 땅에 있는 쪽이 그 타입 기술 1.3배 (그래스·일렉트릭·사이코), 미스트필드는 땅에 있는 상대가 받는 드래곤 기술 절반, 그래스필드는 지진 등 절반
  if (CUR_TERRAIN) {
    const T = TERRAINS[CUR_TERRAIN];
    if (CUR_TERRAIN !== 'misty' && mt === T.type && grounded(att)) m *= 1.3;
    if (CUR_TERRAIN === 'misty' && mt === 16 && def && grounded(def)) m *= 0.5;
    if (CUR_TERRAIN === 'grassy' && QUAKE_MOVES.includes(move.id) && def && grounded(def)) m *= 0.5;
    if (move.id === TERRAIN_PULSE && grounded(att)) m *= 2;   // 대지의파동: 필드가 있으면 위력 2배 (타입도 필드 타입, moveType)
    if (move.id === EXPANDING_FORCE && CUR_TERRAIN === 'psychic' && grounded(att)) m *= 1.5;
    if (move.id === MISTY_EXPLOSION && CUR_TERRAIN === 'misty' && grounded(att)) m *= 1.5;
    if (move.id === RISING_VOLTAGE && CUR_TERRAIN === 'electric' && def && grounded(def)) m *= 2;   // 라이징볼트 (v0.101): 쓰는 쪽이 아니라 맞는 상대가 땅에 있으면 위력 2배
  }
  return m;
}
// 방어 측 데미지 배율
function guardMul(def, Dd, move, mt, eff) {
  let m = 1;
  if (Dd.resist && Dd.resist[mt]) m *= Dd.resist[mt];
  if (Dd.seMul && eff > 1) m *= Dd.seMul;
  if (Dd.fullHpHalf && def.hp >= def.maxhp) m *= 0.5;
  if (Dd.contactResist && isContact(move)) m *= Dd.contactResist;
  if (Dd.specialResist && move.c === 3) m *= Dd.specialResist;
  if (Dd.physResist && move.c === 2) m *= Dd.physResist;
  if (Dd.flagResist && hasFlag(move, Dd.flagResist[0])) m *= Dd.flagResist[1];
  if (Dd.dmgTaken) m *= Dd.dmgTaken;
  if (Dd.areaResist && move.r === 'r') m *= Dd.areaResist;
  return m;
}

// 기술의 상성 배율 (상성이 특별한 기술, 배짱: 노말·격투 기술이 고스트를 무시)
function moveEff(att, def, move, mt, A) {
  const types = A.scrappy && (mt === 1 || mt === 2) ? def.types.filter(t => t !== 8) : def.types;
  return typeEff(mt, types, move.id);
}

// 명중률(%). null이면 판정 자체를 건너뛴다 (보정 후 100%인 기술은 난수를 뽑는다).
function hitAccuracy(att, def, move, A, Dd) {
  const wxa = typeof MOVE_RULES !== 'undefined' && MOVE_RULES[move.id] && MOVE_RULES[move.id].wxAcc, wxw = wxa && wxa[weatherNow()];   // 번개·눈보라 등
  if (wxw === 'sure' || !move.a || A.noGuard || Dd.noGuard || (A.prankster && move.c === 1)) return null;
  const aSt = Dd.unaware ? 0 : (att.stages[7] || 0), eSt = A.unaware || A.ignoreEvasion ? Math.min(0, def.stages[8] || 0) : (def.stages[8] || 0);
  let acc = (wxw || move.a) * accMul(aSt) / accMul(eSt) * (A.accMul || 1) / (A.ignoreEvasion ? 1 : evasionMul(def, Dd));
  if (A.hustle && move.c === 2) acc *= 0.8;
  if (Dd.miracle && move.c === 1) acc *= 0.5;
  if (Dd.foeAcc) acc *= Dd.foeAcc;
  acc *= (heldOf(att).accMul || 1) * (heldOf(def).foeAcc || 1);
  acc *= speedAccMul(att, def);
  if (weatherNow() === 'fog') acc *= weatherRaw() === 'hfog' ? 0.8 : 0.9;   // 짙은 안개 (끝없는 던전 규칙)
  return acc;
}

// 미리 볼 때는 급소 확률을 돌려준다. 실제 전투에서는 급소 단계로 확정이어도 기존처럼 난수를 뽑는다.
function criticalHit(att, def, move, A, Dd, preview = false) {
  if (Dd.noCrit) return preview ? 0 : false;
  if (A.merciless && def.status === 'psn') return preview ? 1 : true;
  const stage = (move.cr || 0) + (A.critStage || 0) + (heldOf(att).critStage || 0) + (att.critBoost || 0);
  const chance = [1 / 16, 1 / 8, 1 / 2, 1][clamp(stage, 0, 3)];
  return preview ? chance : Math.random() < chance;
}

// 실제 피해 계산 (명중 판정 포함)
function calcHit(att, def, move) {
  const A = abilityOf(att), Dd = defAbility(att, def);
  const acc = hitAccuracy(att, def, move, A, Dd);
  if (acc !== null && Math.random() * 100 >= acc) return { miss: true };
  if (move.c === 1) return { hit: true, dmg: 0, eff: 1 };
  const mt = moveType(att, move);
  let eff = moveEff(att, def, move, mt, A);
  if (weatherRaw() === 'wind' && mt && def.types.includes(3) && typeEff(mt, [3]) > 1) eff /= TYPE_MUL[2];   // 난기류: 비행의 약점을 지운다
  if (Dd.levitate && mt === 5 && move.id !== THOUSAND_ARROWS) eff = 0;
  if (Dd.immuneFlag && hasFlag(move, Dd.immuneFlag)) eff = 0;
  if (Dd.wonderGuard && eff <= 1 && !(move.basic && Math.random() < WONDER_GUARD_BASIC)) eff = 0;
  if (eff === 0) return { hit: true, dmg: 0, eff: 0 };
  const crit = criticalHit(att, def, move, A, Dd);
  const dmg = hitDamage(att, def, move, mt, eff, crit, MIN_DMG_ROLL + Math.random() * 0.15);
  return { hit: true, dmg: Math.max(1, Math.floor(dmg)), eff, crit };
}

// 한 대의 피해 (난수 없음, 내림 전). calcHit과 moveScore가 같이 쓴다. roll: 피해 난수 (MIN_DMG_ROLL ~ 1)
const MIN_DMG_ROLL = 0.85;
function hitDamage(att, def, move, mt, eff, crit, roll) {
  const A = abilityOf(att), Dd = defAbility(att, def);
  const phys = move.c === 2;
  let aSt = Dd.unaware ? 0 : (att.stages[phys ? 2 : 4] || 0);
  let dSt = def.stages[phys ? 3 : 5] || 0;
  if (A.unaware) dSt = 0; else if (A.infiltrate) dSt = Math.min(0, dSt);
  let Atk = (phys ? att.atk : att.spa) * statMul(att, phys ? 'atk' : 'spa') * stageMul(aSt);
  let Def = (phys ? def.def : def.spd) * statMul(def, phys ? 'def' : 'spd', !!A.moldBreaker) * stageMul(dSt);   // 틀깨기: 상대의 이상한비늘·플라워기프트 무시
  const W = weatherNow();
  if (W === 'sand' && !phys && def.types.includes(6)) Def *= 1.5;
  if (W === 'snow' && phys && def.types.includes(15)) Def *= 1.5;
  if (phys && att.status === 'brn' && !A.guts) Atk *= 0.5;
  const Ha = heldOf(att);
  const power = move.p * powerMul(att, def, move, mt, A) * (phys ? Ha.physMul || 1 : Ha.specMul || 1) * ((Ha.typeMul && Ha.typeMul[mt]) || 1) * (Ha.lifeOrb ? 1.3 : 1);
  let dmg = Math.floor(Math.floor(Math.floor(2 * att.lv / 5 + 2) * power * Atk / Def) / 50) + 2;
  if (mt && (att.types.includes(mt) || A.protean)) dmg *= A.adapt ? 2 : 1.5;
  if (Ha.stabMul && mt && att.types.includes(mt)) dmg *= Ha.stabMul;   // 전용 도구(진화의리본 등): 자기 타입 기술 강화
  dmg *= eff;
  if (Ha.seBoost && eff > 1) dmg *= Ha.seBoost;
  if (A.neuroforce && eff > 1) dmg *= 1.25;   // 브레인포스
  const Wa = A.megaSol ? 'sun' : W;   // 메가솔라: 자기 기술은 늘 쾌청처럼
  if (Wa === 'sun') dmg *= mt === 10 ? 1.5 : mt === 11 ? (move.id === 876 ? 1.5 : 0.5) : 1;   // 하이드로스팀은 쾌청에서 오히려 1.5배
  if (Wa === 'rain') dmg *= mt === 11 ? 1.5 : mt === 10 ? 0.5 : 1;
  if (A.tinted && eff < 1) dmg *= 2;
  dmg *= (crit ? (A.sniper ? 2.25 : 1.5) : 1) * roll;
  dmg *= guardMul(def, Dd, move, mt, eff);
  if (phys ? def.reflectT : def.screenT) dmg *= 0.5;   // 리플렉터·빛의장막
  if (!att.player && def.player && (def.partners === 0 || def.partners === -1)) dmg *= SOLO_DMG_MUL;   // -1: 청정의 탑 (받는 데미지 보정만, 능력치 보정은 없음)
  // 위: 혼자 탐험 보정 (동료와 함께 들어왔으면 모두 쓰러져도 없음)
  return dmg;
}

// 실제 공격은 행동 직전의 기록을 보관하고, 점수를 매길 때는 기록을 바꾸지 않고 읽는다.
const hurtSinceAction = user => (user.lastHurtSeq || 0) > (user.lastActSeq || 0);
function attackHistory(user) {
  return { hurtSince: hurtSinceAction(user), prevAct: user.lastActSeq || 0, lastMissed: !!user.lastMissed };
}

function powerFor(user, t, move, R, ctx, struck) {
  let p = move.p;
  switch (R.pow) {
    case 'guts': if (['psn', 'par', 'brn'].includes(user.status)) p *= 2; break;
    case 'venom': if (t.status === 'psn') p *= 2; break;
    case 'brine': if (t.hp * 2 <= t.maxhp) p *= 2; break;
    case 'eruption': p = Math.max(1, Math.floor(p * user.hp / user.maxhp)); break;
    case 'stored': p = 20 + 20 * Object.values(user.stages).reduce((s, v) => s + Math.max(0, v), 0); break;
    case 'revenge':
    case 'payback': if (ctx.hurtSince) p *= 2; break;
    case 'assurance': if ((t.lastHurtSeq || 0) > ctx.prevAct) p *= 2; break;
    case 'firstStrike': if (!struck) p *= 2; break;
    case 'stomp': if (ctx.lastMissed) p *= 2; break;
    case 'hex': if (t.status) p *= 2; break;
    case 'crush': p = Math.max(1, Math.floor(120 * t.hp / t.maxhp)); break;
  }
  if (R.chain && user.chain && user.chain.mid === move.id) {
    const n = Math.min(user.chain.n, R.chain);
    p = R.chainAdd ? p + 40 * n : p * Math.pow(2, n);
  }
  return p;
}

function needsCharge(user, R) {
  return R.charge && !(R.sunNoCharge && (weatherNow() === 'sun' || abilityOf(user).megaSol)) && !(R.rainNoCharge && weatherNow() === 'rain');
}

// 찍찍베기: (i + 1)번째까지 맞을 확률은 0.9^i. 속임수주사위로 보장된 횟수까지는 항상 센다.
function meanHits(min, max, popBomb) {
  if (!popBomb) return (min + max) / 2;
  let hits = min;
  for (let i = min; i < max; i++) hits += 0.9 ** i;
  return hits;
}

// 최대 HP에 비례하는 데미지 (독·화상·탈 등): 보스는 HP가 많아서 절반만
const BOSS_PCT_MUL = 0.5;
const pctDmg = (c, frac) => Math.max(1, Math.floor(c.maxhp * frac * (c.boss ? BOSS_PCT_MUL : 1)));

function intactIceFace(def) {
  return def.sp === 875 && !def.noice && (def.baseAbility ?? def.ability) === 248;
}
// 명중·면역 판정을 통과한 첫 타격만 대신 받는 특성. 틀깨기는 탈과 아이스페이스 모두 무시한다.
function firstHitShield(def, move, A, Dd) {
  if (Dd.disguise && !def.disguiseBroken) return 'disguise';
  if (move.c === 2 && intactIceFace(def) && !A.moldBreaker) return 'ice';
  return null;
}

// 명중한 뒤 피해 난수(0.85 이상 1 미만)와 급소로 남은 HP를 깎을 확률.
function koOnHit(hp, critChance, peak, minHits, maxHits, popBomb, endure, firstDamage) {
  // 탈의 고정 피해 또는 아이스페이스의 0을 먼저 반영한다. 연속기의 횟수 확률은 원래 순서 그대로.
  if (firstDamage != null) {
    hp -= firstDamage;
    if (hp <= 0) return 1;
    if (maxHits === 1) return 0;
  }
  const reaches = (high, need) => need <= 1 ? 1 : clamp((1 - need / high) / (1 - MIN_DMG_ROLL), 0, 1);
  if (maxHits === 1) {
    if (endure) return 0;
    return (critChance < 1 ? (1 - critChance) * reaches(peak(1, false), hp) : 0)
      + (critChance > 0 ? critChance * reaches(peak(1, true), hp) : 0);
  }
  // 연속기는 한 대씩 내림한 피해의 분포를 합친다. 쓰러진 경우는 hp에 모은다.
  let totals = new Map([[0, 1]]), chance = 0;
  for (let i = firstDamage == null ? 1 : 2; i <= maxHits; i++) {
    const next = new Map();
    for (const crit of [false, true]) {
      const weight = crit ? critChance : 1 - critChance;
      if (!weight) continue;
      const high = peak(i, crit);
      const start = Math.min(hp, Math.max(1, Math.floor(high * MIN_DMG_ROLL)));
      for (let d = start; d <= Math.min(hp, Math.max(1, Math.ceil(high) - 1)); d++) {
        const prob = weight * (reaches(high, d) - (d === hp ? 0 : reaches(high, d + 1)));
        for (const [sum, p] of totals) {
          const total = Math.min(hp, sum + d);
          next.set(total, (next.get(total) || 0) + p * prob);
        }
      }
    }
    totals = next;
    if (i < minHits || (i === 1 && endure)) continue;
    // 일반 연속기는 균등 분포, 찍찍베기는 90%씩 계속한다. 속임수주사위는 최소 횟수를 올린다.
    const countChance = popBomb
      ? (i === minHits ? 1 : 0.9 ** (i - 1)) - (i === maxHits ? 0 : 0.9 ** i)
      : 1 / (maxHits - minHits + 1);
    chance += countChance * (totals.get(hp) || 0);
  }
  return chance;
}

// 자동 전투·동료·똑똑한 적 AI용 예상 점수 (실제 계산의 상성·면역·방어 특성·날씨를 반영. 효과가 없으면 0)
// 남은 HP를 넘는 피해는 세지 않는다. checks에는 유효한 대상별로 이번 턴의 효과와 동점일 때 쓸 기절 확률 계산을 모은다.
// capped = false: 남은 HP와 상관없이 기술의 세기만 비교할 때
function moveScore(att, def, move, capped = true, checks) {
  if (!move || move.c === 1) return 0;
  if (att.sp === 681 && !att.blade) att = previewForm(att, { blade: true });   // 배틀스위치: 일반 공격·접근 판단도 블레이드폼 기준
  const R = MOVE_RULES[move.id] || {};
  // 미래예지나 모으기 첫 턴은 지금의 방어 상태로 적중 여부를 알 수 없다.
  const charge = capped && !att.charging && needsCharge(att, R);
  const immediate = capped && !R.delay && !charge;
  if (immediate && (def.protecting || def.charging?.invuln || (PRIORITY_MOVES.includes(move.id) && terrainOn(def, 'psychic')))) return 0;
  // 접근 판단에는 기존대로 어시스트파워·기어오르기와 눈사태·리벤지만 보정한다.
  if (R.pow === 'stored' || R.pow === 'revenge' || (immediate && (R.pow || R.chain))) {
    const p = powerFor(att, def, move, R, attackHistory(att), att.struck?.has(def.id));
    if (p !== move.p) move = { ...move, p };
  }
  const Ab = abilityOf(att), Dd = defAbility(att, def), mt = moveType(att, move);
  const maxHits = move.hits?.[1] ?? 1;
  let minHits = Ab.skillLink ? maxHits : move.hits?.[0] ?? 1;
  let eff = moveEff(att, def, move, mt, Ab);
  if (WX_BLOCK[weatherRaw()] === mt) return 0;   // 아주 강한 햇살의 물 기술, 강한 비의 불꽃 기술은 실패한다
  if (weatherRaw() === 'wind' && mt && def.types.includes(3) && typeEff(mt, [3]) > 1) eff /= TYPE_MUL[2];
  // 면역: 부유(땅), 흡수 특성(저수·건조한피부·축전 등), 방음·방탄 같은 기술 종류 면역
  if ((Dd.levitate && mt === 5 && move.id !== THOUSAND_ARROWS) || (Dd.absorb && Dd.absorb.t === mt) || (Dd.immuneFlag && hasFlag(move, Dd.immuneFlag))) return 0;
  const guard = Dd.wonderGuard && eff <= 1 ? (move.basic ? WONDER_GUARD_BASIC : 0) : 1;
  if (!eff || !guard) return 0;
  if (capped) {
    const chance = Math.min(100, hitAccuracy(att, def, move, Ab, Dd) ?? 100) / 100 * guard;
    const shield = immediate && firstHitShield(def, move, Ab, Dd);
    const firstDamage = shield === 'disguise' ? pctDmg(def, 1 / 8) : shield === 'ice' ? 0 : null;
    const skipped = shield ? 1 : 0;
    // 연속기의 두 번째 타격부터는 바뀐 모습으로 계산한다. 명중 판정은 첫 모습으로 한 번뿐이다.
    let exposed = def;
    if (maxHits > 1 && shield === 'ice') exposed = previewForm(def, { noice: true });
    if (maxHits > 1 && shield === 'disguise' && def.sp === 778) exposed = previewForm(def, { disguiseBroken: true, hp: def.hp - firstDamage });
    const critChance = immediate ? criticalHit(att, exposed, move, Ab, Dd, true) : 0;
    const crit = critChance === 1;
    if (immediate && minHits < maxHits && heldOf(att).loadedDice) minHits = Math.min(4, maxHits);
    // 트리플킥·트리플악셀은 매 타격의 위력과 내림을 따로 계산한다. 같은 위력은 한 번만 계산한다.
    const escalate = immediate && R.escalate;
    let minimum = 0, estimate = 0;
    for (let i = skipped + 1; i <= maxHits; i++) {
      const part = escalate && i > 1 ? { ...move, p: move.p * i } : move;
      const low = hitDamage(att, exposed, part, mt, eff, crit, MIN_DMG_ROLL);
      minimum += Math.max(1, Math.floor(low));
      const high = immediate && move.hits ? Math.floor(hitDamage(att, exposed, part, mt, eff, crit, 1)) : low / MIN_DMG_ROLL;
      estimate += Math.max(1, high);
      if (!escalate) break;
    }
    if (!escalate) {
      minimum *= minHits - skipped;
      estimate *= meanHits(minHits, maxHits, immediate && R.popBomb) - skipped;
    }
    minimum += firstDamage ?? 0;
    estimate += firstDamage ?? 0;
    const endure = immediate && !shield && minHits === 1 && def.hp >= def.maxhp && def.hp > 1 && (Dd.sturdy || heldOf(def).sash);
    const nonlethal = R.falseSwipe && (firstDamage ?? 0) < def.hp;
    const unsure = nonlethal || R.delay || charge || R.pow === 'eruption' || R.pow === 'crush';
    // 최저 피해로도 이번 턴에 쓰러뜨리면 남은 HP 전부, 그 외에는 같은 피해식으로 계산한 위력을 99%까지만 센다.
    const ko = !unsure && !endure && minimum >= def.hp;
    if (immediate && (nonlethal || (endure && maxHits === 1))) estimate = Math.max(0, Math.min(estimate, def.hp - 1));
    const damage = ko ? def.hp : Math.min(def.hp * 0.99, estimate);
    // 다음 턴을 쉬는 기술은 점수를 매길 때 계산해 동점 비교에도 쓰고, 나머지는 동점일 때만 계산한다.
    let cachedKO;
    const koGivenHit = () => {
      if (!immediate || nonlethal || R.comeuppance) return 0;
      if (ko) return 1;
      if (cachedKO === undefined) {
        const peak = (i, critical) => hitDamage(att, exposed, escalate && i > 1 ? { ...move, p: move.p * i } : move, mt, eff, critical, 1);
        cachedKO = koOnHit(def.hp, critChance, peak, minHits, maxHits, R.popBomb, endure, firstDamage);
      }
      return cachedKO;
    };
    if (checks && (damage > 0 || shield === 'ice')) {
      const odds = () => chance * koGivenHit();
      checks.push({ target: def, immediate, sure: ko && !R.comeuppance, ice: shield === 'ice', odds });
    }
    // 모으는 동안 공격에 노출되는 기술만 준비 턴을 포함한 두 행동으로 나눈다.
    const turns = charge && !R.invuln ? 2 : 1;
    const score = damage * 50 / Math.floor(2 * att.lv / 5 + 2) * chance / turns;
    // 반동으로 다음 턴을 쉬면 대상마다 명중 후 쓰러뜨릴 때는 전부, 살아남을 때는 절반만 센다.
    return R.recharge ? score * (1 + koGivenHit()) / 2 : score;
  }
  // 다가갈지 정할 때는 기존 위력과 기본 명중률로 비교한다.
  const hits = (minHits + maxHits) / 2;
  const phys = move.c === 2;
  const A = phys ? att.atk : att.spa, D = phys ? def.def : def.spd;
  const stab = mt && (att.types.includes(mt) || Ab.protean) ? (Ab.adapt ? 2 : 1.5) : 1;
  const chance = (move.a || 100) / 100 * guard;
  const W = Ab.megaSol ? 'sun' : weatherNow();
  const wx = W === 'sun' ? (mt === 10 ? 1.5 : mt === 11 ? (move.id === 876 ? 1.5 : 0.5) : 1) : W === 'rain' ? (mt === 11 ? 1.5 : mt === 10 ? 0.5 : 1) : 1;
  const tinted = Ab.tinted && eff < 1 ? 2 : 1;
  const wall = (phys ? def.reflectT : def.screenT) ? 0.5 : 1;
  const score = move.p * powerMul(att, def, move, mt, Ab) * hits * stab * eff * wx * tinted * wall * guardMul(def, Dd, move, mt, eff) * (A / D);
  return score * chance;
}

function effText(eff) {
  if (eff === 0) return L('효과가 없는 것 같다...', 'It had no effect...');
  if (eff > 1) return L('효과가 굉장했다!', "It's super effective!");
  if (eff < 1) return L('효과가 별로인 것 같다...', "It's not very effective...");
  return '';
}

// 5세대식: 상대보다 레벨이 높을수록 경험치 감소
// 내 레벨보다 LOW_LV_GAP 이상 낮은 적은 전체 배율 EXP_RATE 대신 LOW_LV_MUL배
const LOW_LV_GAP = 6, LOW_LV_MUL = 0.1;
// 혼자 탐험할 때 적에게 받는 데미지 배율
const SOLO_DMG_MUL = 0.85, SOLO_STAT_MUL = 1.1;   // 혼자 탐험 보정: 받는 데미지 배율, 능력치(HP 제외) 배율
function expGain(enemy, plv) {
  const e = enemy.lv, scale = Math.pow((2 * e + 10) / (e + plv + 10), 2.5);
  return Math.max(1, Math.floor(DATA.species[enemy.sp].x * e / 7 * scale * (plv - e >= LOW_LV_GAP ? LOW_LV_MUL : EXP_RATE)));
}
