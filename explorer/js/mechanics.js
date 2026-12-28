// 전투 / 성장 메커니즘
'use strict';

// 그냥 공격: 원작 표의 REGULAR_ATTACK
const NORMAL_ATTACK = { n: '공격', t: 0, p: EX.data.balance.basicAttack.power, a: 93, acc: EX.data.balance.basicAttack.acc, crit: EX.data.balance.basicAttack.crit, pp: 0, c: 2, r: 'f', fg: [1], basic: true };
// 불가사의부적(껍질몬)도 그냥 공격은 이 확률로 맞는다
const WONDER_GUARD_BASIC = 0.3;
const MAX_LEVEL = EX.data.balance.maxLevel;

const ENDLESS_MAX_LEVEL = 999;   // 끝없는 던전에서만: 레벨 한계 없음 (v1.05, 표시용 최대)
// 능력치·경험치·데미지·명중·상성은 원작 공식 (explorer/js/rules/, systems/). 여기에는 기존 이름의 연결과 특성·도구·날씨 배율만 둔다
const expFor = (sp, lv, plain) => lv > ENDLESS_MAX_LEVEL ? Infinity : EX.rules.stats.expFor(sp, lv, plain);

const calcStats = (sp, lv) => EX.systems.growth.stats(sp, lv);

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
//  form: 동료 화면에서 골라 둔 모습 (버드렉스 백마 탄 모습 등은 기술 목록이 따로다)
//  from: 이 포켓몬이 시작한 레벨. 그보다 낮은 레벨은 지나온 적이 없어서 물어본 적도 없다 (v1.14 보강: 진화형으로 시작하는 로그라이크에서 기술을 못 배웠다)
const learnedAtAll = (sp, lv, form, from = START_LEVEL) => {
  const line = [sp, ...(form && form !== sp && DATA.species[form] ? [form] : []), ...preEvos(sp)];
  const earlier = new Set(line.flatMap(s => DATA.species[s].l.filter(([l]) => l > from && l < lv).map(x => x[1])));
  return [...new Set(line.flatMap(s => learnedAt(s, lv)))].filter(m => !earlier.has(m));
};

// 던전 안에서 쓰는 개체
// ── 기술 숙련도: 동료 한 마리마다·기술마다 쓴 횟수 (save.mastery[개체 id][mid], 기술을 빼도 남고 로그라이크에서도 쌓인다) ──
// ★n까지 필요한 사용 횟수 = 기본 PP의 절반 × (1 + 2 + … + n). ★마다 PP 최대치 +10%, PP를 안 쓸 확률 +3%, 위력 +2%, 명중 +1 (★10: +100%, 30%, +20%, +10)
const MASTERY_MAX = 10, MASTERY_PP = 0.1, MASTERY_FREE = 0.03, MASTERY_POW = 0.02, MASTERY_ACC = 1;
const masteryUses = (mon, mid) => ((typeof Game !== 'undefined' && Game.save && Game.save.mastery && Game.save.mastery[mon]) || {})[mid] || 0;
const masteryNeed = (mid, n) => Math.ceil(DATA.moves[mid].pp / 2 * n * (n + 1) / 2);   // ★n까지의 누적 횟수
function masteryLevel(mon, mid) {
  const u = masteryUses(mon, mid);
  let n = 0;
  while (n < MASTERY_MAX && u >= masteryNeed(mid, n + 1)) n++;
  return n;
}
const masteryMaxPP = (mon, mid) => Math.round(DATA.moves[mid].pp * (1 + MASTERY_PP * masteryLevel(mon, mid)));
const masteryFree = (mon, mid) => MASTERY_FREE * masteryLevel(mon, mid);
// ★n 이 이 기술에 주는 것: pow 데미지에 더하는 비율, acc 명중에 더하는 값. 변화 기술과 고정 데미지는 pow 0, 반드시 맞는 기술과 자신에게 쓰는 기술은 acc 0
const masteryGain = (move, n) => ({ pow: move.c !== 1 && !move.fixed && move.p > 0 ? n * MASTERY_POW : 0, acc: move.a && move.r !== 's' ? n * MASTERY_ACC : 0 });
// 지금 이 기술을 쓰는 쪽이 받는 것. 탐험대만. 기본 공격, 던진 물건(id 없음), 배틀 기믹으로 바뀐 기술(big: Z기술·다이맥스 기술)에는 없다
const masteryOn = (c, move) => masteryGain(move, (c.player || c.ally) && move.id && !move.basic && !move.big ? masteryLevel(c.mon, move.id) : 0);
// 기술 하나 (탐험대는 숙련도만큼 PP 최대치가 늘어난다)
function newMove(c, mid) {
  const max = (c && (c.player || c.ally) ? masteryMaxPP(c.mon, mid) : DATA.moves[mid].pp) + EX.systems.skills.mod(c, 'pp');
  return { id: mid, pp: max, max };
}

function makeCreature(sp, lv, opts = {}) {
  const d = DATA.species[sp];
  const c = {
    sp, lv, exp: EX.systems.growth.fixExp(sp, lv, opts.exp || 0), types: d.t.slice(), player: !!opts.player, ally: !!opts.ally,
    stages: {}, statMuls: {}, status: null, statusT: 0, flinch: false, dir: 0, x: 0, y: 0, id: Math.random(),
    ...applyBoost(calcStats(sp, lv), opts.boost),
  };
  if (opts.mon) c.mon = opts.mon;   // 동료 목록의 개체 id (js/systems/roster.js)
  if (opts.boost) c.boost = { ...opts.boost };
  if (c.mon && !opts.noSkill) { EX.systems.skills.load(c, EX.systems.roster.find(Game.save, c.mon)); c.maxhp += EX.systems.skills.mod(c, 'hp'); }   // IQ·우정 스킬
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
  Object.assign(c, c.keeper ? EX.systems.growth.keeper(c.keeper) : boostedStats(c, calcStats(looksOf(c), c.lv)));   // 모습이 바뀌면 그 모습의 능력치
  if (c.tf) c.maxhp = boostedStats(c, calcStats(c.sp, c.lv)).maxhp;   // 변신한 동안: HP는 원래 포켓몬 기준. 아래의 배율은 그대로 듣는다
  if (c.eBoost) for (const [k, v] of Object.entries(c.eBoost)) if (k in STAT_KO) c[k] += v;   // 끝없는 던전에서 먹은 구미 (그 탐험 동안만, v1.05)
  c.maxhp += EX.systems.skills.mod(c, 'hp');
  if (c.hpMul) c.maxhp = Math.floor(c.maxhp * c.hpMul);   // 보스·수배범의 HP 배율 (모습이 바뀌어도 유지)
  if (c.statMul) for (const k of ['atk', 'def', 'spa', 'spd']) c[k] = Math.floor(c[k] * c.statMul);
  if (c.loopMul && c.enemy) { c.maxhp = Math.floor(c.maxhp * c.loopMul.hp); for (const k of ['atk', 'def', 'spa', 'spd']) c[k] = Math.floor(c[k] * c.loopMul.stat); }   // 회차 배율 (systems/loops.js)
  if (c.gim && c.gim.hp) c.maxhp = Math.floor(c.maxhp * c.gim.hp);   // 다이맥스
  if (c.tf) for (const k of ['atk', 'def', 'spa', 'spd', 'spe']) c[k] = Math.floor(c[k] * TF_STAT_MUL);   // 변신한 동안: HP 말고는 TF_STAT_MUL배
  c.hp = clamp(c.hp + (c.maxhp - old), 1, c.maxhp);
}

// 스피드 단계: 스피드 차이 보정과 따로, 단계 차이 1마다 명중 ×(1+SPEED_STAGE_ACC) 곱연산
const SPEED_STAGE_ACC = EX.data.balance.speed.perStage;

// 상성 배율 (원작): 굉장 1.4, 별로 0.7, 무효 0.5. mid: 상성이 특별한 기술 (data/movefix.js)
// 특성에 의한 무효(부유, 저수 등)는 systems/combat.js 와 resolveHit 에서 따로 처리한다
const THOUSAND_ARROWS = 614;
const typeEff = (type, types, mid) => EX.rules.types.multiplier(type, types, false, EX.data.moveFix.matchup[mid]);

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
// 스피드 차이 → 명중 배율: 스피드(특성·물건·마비 포함) 2배 빠르면 +perDouble, 절반이면 −perDouble (한도 max) × (1+perStage)^(스피드 단계 차이)
function speedAccMul(att, def) {
  const st = ((att.stages && att.stages[6]) || 0) - ((def.stages && def.stages[6]) || 0);
  const S = EX.data.balance.speed;
  return clamp(1 + S.perDouble * Math.log2(speedOf(att) / speedOf(def)), 1 - S.max, 1 + S.max) * (1 + SPEED_STAGE_ACC) ** st;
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
function moveType(att, move) { if (move.keepType) return move.t; const A = abilityOf(att), t = move.id === TERRAIN_PULSE && CUR_TERRAIN && grounded(att) ? TERRAINS[CUR_TERRAIN].type : ivyType(att, move); return A.normalize && t ? 1 : A.soundType && hasFlag(move, 9) ? A.soundType : A.skin && t === 1 ? A.skin : t; }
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
    const dfm = !brk && abVal(c, 'defMul'); if (dfm) m *= dfm;   // 풀모피 (그래스필드) 등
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
// 공격 측 데미지 배율
function powerMul(att, def, move, mt, A) {
  let m = 1;
  if (A.pinch === mt && att.hp * 3 <= att.maxhp) m *= 1.5;
  if (A.typeMul && A.typeMul[mt]) m *= A.typeMul[mt];
  if (A.technician && !move.basic && move.p <= EX.data.balance.technician) m *= 1.5;
  if (A.flagMul && hasFlag(move, A.flagMul[0])) m *= A.flagMul[1];
  if (A.slicing && isSlicing(move)) m *= A.slicing;
  if (A.sheer && (move.ail || move.fl || ((move.sc || move.scMul) && !move.ss))) m *= 1.3;
  if (A.reckless && move.dr < 0) m *= 1.2;
  if (!move.keepType && ((A.skin && move.t === 1) || (A.normalize && move.t))) m *= 1.2;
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

// 실제 피해 계산 (명중 판정 포함), 자동 전투·동료 AI용 예상 점수
const calcHit = (att, def, move) => EX.systems.combat.hit(att, def, move);
const moveScore = (att, def, move) => EX.systems.combat.score(att, def, move);

function effText(eff) {
  if (eff === 0) return L('효과가 없는 것 같다...', 'It had no effect...');
  if (eff > 1) return L('효과가 굉장했다!', "It's super effective!");
  if (eff < 1) return L('효과가 별로인 것 같다...', "It's not very effective...");
  return '';
}

// 혼자 탐험 보정: 적에게 받는 데미지 배율, 능력치(HP 제외) 배율
const { damage: SOLO_DMG_MUL, stat: SOLO_STAT_MUL } = EX.data.balance.solo;
