// 폼체인지 · 메가진화
// 모습(species.fc)은 원래 포켓몬이 던전에서 잠깐 바뀌는 모습이다. c.sp(원래 포켓몬)는 그대로 두고 c.fsp에 보이는 모습을 둔다.
//   item   : 정해진 도구를 지니면 (백금옥 → 기라티나 오리진폼, 녹슨검 → 자시안 검왕 등)
//   mega   : 메가스톤을 지니고 있는 동안 늘, 마을에서도 (원시회귀 구슬도 같다). 레쿠쟈는 메가스톤 대신 화룡점정을 배우고 있으면
//   select : 마을의 동료 화면에서 골라 둔 모습 (로토무, 테오키스, 쉐이미 등). 적으로 나올 때는 가끔 다른 모습
//   battle : 특성·기술로 던전 안에서 바뀐다 (캐스퐁, 킬가르도, 불비달마, 약어리, 메테노 등)
// 모습이 바뀌면 능력치·타입·특성이 그 모습의 것이 되고, 기술은 그대로다.
'use strict';

const FORMS_OF = {};        // 원래 포켓몬 번호 → 모습 번호들
const FORM_ID = {};         // 포켓API 이름(예: giratina-origin) → 모습 번호
for (const id of Object.keys(DATA.species)) {
  const s = DATA.species[id];
  if (!s.fc) continue;
  (FORMS_OF[s.f[0]] = FORMS_OF[s.f[0]] || []).push(+id);
  FORM_ID[s.fi] = +id;
}
const formsOfKind = (sp, kind) => (FORMS_OF[sp] || []).filter(id => DATA.species[id].fc === kind);

// ── 도구로 바뀌는 모습 ──
const FORM_ITEMS = {
  griseousorb: 'giratina-origin', adamantorb: 'dialga-origin', lustrousorb: 'palkia-origin',
  rustedsword: 'zacian-crowned', rustedshield: 'zamazenta-crowned',
  wellspringmask: 'ogerpon-wellspring-mask', hearthflamemask: 'ogerpon-hearthflame-mask', cornerstonemask: 'ogerpon-cornerstone-mask',
  blueorb: 'kyogre-primal', redorb: 'groudon-primal', ultranecroziumz: 'necrozma-ultra', stellarcrystal: 'terapagos-stellar',
};
for (const [item, fi] of Object.entries(FORM_ITEMS)) if (ITEMS[item] && FORM_ID[fi]) { ITEMS[item].formTo = FORM_ID[fi]; if (EX.data.gimmickForms[fi]) ITEMS[item].gimmick = EX.data.gimmickForms[fi]; }   // gimmick: 배틀 기믹 표의 id. 표에 worn 이 없으면 지니고 있는 것만으로는 바뀌지 않고 게이지로 발동한다

// ── 메가스톤: 메가진화 모습마다 하나 (던전에서만, 드롭 확률은 MEGA_RATE) ──
const MEGA_STONE_PRICE = 30000;
// 메가스톤 드롭: 일반 드롭 테이블과 따로 굴린다. 정한 막(data/itemgrades.js 의 megaFrom)부터 보스·이로치·층에서만, 던전 타입에 맞는 메가스톤만
// (확률은 MEGA_RATE, MEGA_ACT 막부터)
const MEGA_RATE = { boss: 0.01, shiny: 0.01, rescue: 0.001, floor: 0.001 };   // v0.52: 2배
const MEGA_ACT = EX.data.itemGrades.megaFrom;
// 청정의 탑: 들어간 포켓몬(ROGUE_LEARNER)과 그 진화형의 메가스톤만
const evoLine = sp => { const out = new Set([sp]), q = [sp]; while (q.length) for (const [to] of (DATA.species[q.shift()].v || [])) if (DATA.species[to] && !out.has(to)) { out.add(to); q.push(to); } return out; };
const megaPool = dg => { if (dg && dg.pure) { const line = ROGUE_LEARNER ? evoLine(ROGUE_LEARNER) : new Set(); return MEGA_STONES.filter(id => ITEMS[id].hold.only.some(sp => line.has(sp))); } return MEGA_STONES.filter(id => typeFits(dg, id)); };
// 메가 진화의 탑에서는 출발할 때 고른 메가스톤(save.megaFocus)이 MEGA_FOCUS_RATE 확률로 나온다
const MEGA_FOCUS_RATE = 0.25;
function rollMega(kind, act, dg) {
  if (act < MEGA_ACT || Math.random() >= MEGA_RATE[kind] * ((dg && dg.megaMul) || 1)) return null;
  const pool = megaPool(dg), focus = typeof Game !== 'undefined' && Game.save && Game.save.megaFocus;
  if (dg && dg.megaMul && focus && pool.includes(focus) && Math.random() < MEGA_FOCUS_RATE) return focus;
  return pool.length ? pick(pool) : null;
}
const MEGA_NO_STONE = { 384: 620 };   // 레쿠쟈: 메가스톤 대신 화룡점정을 알고 있으면
const MEGA_STONES = [];
for (const [fi, fid] of Object.entries(FORM_ID)) {
  const s = DATA.species[fid];
  if (s.fc !== 'mega' || MEGA_NO_STONE[s.f[0]]) continue;
  const base = s.f[0], xy = /-mega-([xyz])$/.exec(fi), id = 'ms_' + fi.replace(/-/g, '_');
  ITEMS[id] = {
    n: `${spName(base)}나이트${xy ? xy[1].toUpperCase() : ''}`, icon: '♾️', price: MEGA_STONE_PRICE, use: 'none', held: true, mega: fid,
    d: `[메가스톤] ${spName(base)}에게 지니게 하면 늘 ${s.n}${jo(s.n, '으로').slice(s.n.length)} 메가진화한 모습이다. 다른 포켓몬에게는 효과가 없다.`,
    hold: { only: [base] }, formTo: fid, gimmick: 'mega',
  };
  MEGA_STONES.push(id);
}
// worn: 지니고 있는 동안 늘 그 모습인 물건 (배틀 기믹 표의 worn)
for (const it of Object.values(ITEMS)) if (it.formTo && it.gimmick) it.worn = !!EX.data.gimmicks.find(r => r.id === it.gimmick).worn;

// ── 전투 중 바뀌는 모습: 원래 포켓몬 번호 → 지금 되어야 할 모습의 포켓API 이름 (없으면 원래 모습) ──
const hpRate = c => c.hp / c.maxhp;
const BATTLE_FORMS = {
  351: c => ({ sun: 'castform-sunny', rain: 'castform-rainy', snow: 'castform-snowy' })[wxFor(c)],   // 캐스퐁: 날씨 (뜨거운바위 등을 지니면 그 날씨로 고정)
  778: c => (c.disguiseBroken ? 'mimikyu-busted' : null),                           // 따라큐: 탈이 벗겨지면 (층마다 다시, v0.99)
  421: c => (wxFor(c) === 'sun' ? 'cherrim-sunshine' : null),                       // 체리꼬: 쾌청이면 포지폼 (v0.99, 햇살꽃잎을 지니면 늘)
  681: c => (c.blade ? 'aegislash-blade' : null),                                    // 킬가르도: 공격 기술을 쓰면 블레이드폼, 변화 기술·대기면 실드폼
  555: c => (hpRate(c) <= 0.5 ? 'darmanitan-zen' : null),                            // 불비달마: HP 절반 이하
  746: c => (c.lv >= 20 && hpRate(c) > 0.25 ? 'wishiwashi-school' : null),          // 약어리: Lv20 이상, HP 1/4 초과
  774: c => {                                                                         // 메테노: HP 절반 이하면 코어 (색은 개체마다)
    if (hpRate(c) > 0.5) return null;
    if (c.coreColor == null) c.coreColor = rand(7);
    return 'minior-' + ['red', 'orange', 'yellow', 'green', 'blue', 'indigo', 'violet'][c.coreColor];
  },
  875: c => (c.noice ? 'eiscue-noice' : null),                                       // 빙큐보: 물리 공격을 한 번 막으면 나이스페이스 (설경인 층에서 되돌아옴)
  877: c => (c.hangry ? 'morpeko-hangry' : null),                                    // 모르페코: 5턴마다 바뀜 (js/dungeon.js MORPEKO_TURNS)
  964: c => (c.hero ? 'palafin-hero' : null),                                        // 돌핀맨: 계단을 한 번 내려가면 마이티폼
  648: c => (c.pirouette ? 'meloetta-pirouette' : null),                             // 메로엣타: 옛노래를 쓸 때마다 바뀜
  718: c => (c.complete || hpRate(c) <= 0.5 ? (c.complete = true, 'zygarde-complete') : null),   // 지가르데: HP 절반 이하면 그 층 동안 퍼펙트폼
  1024: c => 'terapagos-terastal',                                                   // 테라파고스: 던전에서는 늘 테라스탈폼
};
// 시작 모습 (v0.102 보강): 동료 화면에서 켜 두면 탐험 첫 층을 이 모습으로 시작한다 (ch.startForm). 그 뒤로는 원래 규칙대로 바뀐다
const START_FORMS = { 648: { flag: 'pirouette', fi: 'meloetta-pirouette' }, 964: { flag: 'hero', fi: 'palafin-hero' } };
// 전투 중 모습은 그 특성이 있을 때만 (캐스퐁은 날씨 특성, 나머지는 원래 특성)
const BATTLE_ABILITY = { 778: 209, 421: 122, 351: 59, 681: 176, 555: 161, 746: 208, 774: 197, 875: 248, 877: 258, 964: 278 };

// 메가스톤·원시회귀 구슬을 지니고 있거나, 레쿠쟈가 화룡점정을 배우고 있으면 늘 그 모습. c: 개체(moves 가 번호)나 던전의 탐험대원. 적은 아니다: 보스는 싸우다가 기믹으로 바뀐다
function alwaysForm(c) {
  if (!c || c.boss || c.enemy) return null;
  const it = ITEMS[c.held], need = MEGA_NO_STONE[c.sp];
  if (need && (c.moves || []).some(m => (m.id || m) === need)) return formsOfKind(c.sp, 'mega')[0];
  return it && it.worn && DATA.species[it.formTo].f[0] === c.sp ? it.formTo : null;
}
// 마을에서 보이는 모습과 특성
const townLook = mon => alwaysForm(mon) || mon.sp;
const townAbility = (mon, ability = mon.ability) => formAbility(mon.sp, alwaysForm(mon), ability);
// 던전에 나서거나 이어할 때: 알림 없이 그 모습으로 맞춘다
function wearForm(c) { const f = alwaysForm(c); if (f) setForm(c, f); return c; }

// 지금 되어야 할 모습 (우선순위: 도구·메가 > 전투 > 골라 둔 모습)
function wantedForm(c) {
  const sp = c.sp;
  if (!FORMS_OF[sp]) return null;
  if (c.gim && c.gim.form) return c.gim.form;   // 배틀 기믹을 쓰는 동안
  if (c.fixForm) return c.fixForm;              // 메가 진화의 탑의 적: 처음부터 끝까지 메가진화한 모습
  const h = c.held && ITEMS[c.held], always = alwaysForm(c);
  if (always) return always;
  if (h && h.formTo && !h.gimmick && DATA.species[h.formTo].f[0] === sp) return h.formTo;
  const rule = BATTLE_FORMS[sp];
  if (rule && (!BATTLE_ABILITY[sp] || (c.baseAbility ?? c.ability) === BATTLE_ABILITY[sp])) {
    const fi = rule(c);
    if (fi && FORM_ID[fi]) return FORM_ID[fi];
  }
  if (c.selForm && DATA.species[c.selForm]?.f?.[0] === sp) return c.selForm;
  return null;
}

// 타입 바꾸기. 테라스탈하는 동안은 원래 타입만 바뀌고 겉은 테라 타입 그대로
function setTypes(c, types) { if (c.gim && c.gim.type) c.gim.own = types; else c.types = types; }

// 특성: 원래 모습에서 몇 번째 특성이었는지에 맞춰 그 모습의 특성을 고른다
function formAbility(sp, fid, base) {
  if (!fid) return base;
  const ab = DATA.species[fid].ab;
  return (ab[Math.max(0, DATA.species[sp].ab.findIndex(a => a[0] === base))] || ab[0] || [base])[0];
}
// 모습 바꾸기. 바뀌었으면 true
function setForm(c, fid) {
  const target = fid && fid !== c.sp ? fid : null;
  if ((c.fsp || null) === target) return false;
  if (c.baseAbility == null) c.baseAbility = c.ability;
  c.fsp = target || undefined;
  setTypes(c, DATA.species[looksOf(c)].t.slice());
  c.ability = formAbility(c.sp, target, c.baseAbility);
  recalc(c);
  if (typeof Sprites !== 'undefined') Sprites.load(looksOf(c), c.shiny);
  return true;
}
// 되어야 할 모습으로 맞춘다. 바뀌었으면 { from, to, kind }
function updateForm(c) {
  if (!c || c.hp <= 0 || !FORMS_OF[c.sp]) return null;
  const from = looksOf(c), want = wantedForm(c);
  if (!setForm(c, want)) return null;
  return { from, to: looksOf(c), kind: want ? DATA.species[want].fc : 'back' };
}
// 층에 들어설 때 초기화할 전투 상태
function resetBattleForm(c, weather) {
  c.blade = false; c.complete = false; c.hangry = false; c.disguiseBroken = false; c.berserkUsed = false;   // 탈·발끈도 층마다 다시
  if (c.noice && weather === 'snow') c.noice = false;
}
// 적으로 나올 때: 골라 둘 수 있는 모습이 있으면 가끔 그 모습
function rollEnemyForm(c) {
  const sel = formsOfKind(c.sp, 'select');
  if (sel.length && Math.random() < 0.5) { c.selForm = pick(sel); giveFormSig(c); }
}
// 이 모습을 고르려면 영입해 둬야 하는 포켓몬 (버드렉스 백마·흑마: 블리자포스·레이스포스)
const FORM_NEEDS = { 1244: 896, 1245: 897 };
// 모습 전용기: 적이 그 모습으로 나오면 이 기술을 쓴다 (플레이어는 동료 화면의 기술 설정에서)
const FORM_SIG = { 1244: 824, 1245: 825 };
function giveFormSig(c) {
  const mv = FORM_SIG[c.selForm];
  if (mv && DATA.moves[mv] && !c.moves.some(m => m.id === mv)) c.moves[0] = newMove(c, mv);
}
// 도감·설명용
const FORM_KIND_NAMES = L({ item: '도구', mega: '메가진화', select: '모습 고르기', battle: '던전에서 변신' }, { item: 'Item', mega: 'Mega Evolution', select: 'Form choice', battle: 'Changes in dungeons' });
const formKindName = id => FORM_KIND_NAMES[DATA.species[id]?.fc] || '';
function formHowText(id) {
  const s = DATA.species[id]; if (!s || !s.fc) return '';
  const base = spName(s.f[0]);
  if (s.fc === 'item' || s.fc === 'mega') {
    if (MEGA_NO_STONE[s.f[0]]) return L(`${jo(base, '이')} 화룡점정을 배우고 있으면 마을과 던전에서 늘 이 모습이다. 이 모습일 때는 배틀 기믹을 쓸 수 없다.`, `${base} is always in this form, in town and dungeons, while it knows Dragon Ascent. It can't use battle gimmicks in this form.`);
    const item = Object.keys(ITEMS).find(k => ITEMS[k].formTo === id), it = item && ITEMS[item];
    const how = it && it.gimmick ? (it.worn ? L('마을과 던전에서 늘 이 모습이다.', 'is always in this form, in town and dungeons,') : L('게이지로 이 모습이 될 수 있다.', 'can take this form with the gauge')) : L('던전에서 이 모습이 된다.', 'takes this form in dungeons');
    return L(`${base}에게 ${jo(it ? it.n : '정해진 도구', '을')} 지니게 하면 ${how}${s.fc === 'mega' ? ` 메가스톤은 ${MEGA_ACT}막부터 던전에서 아주 드물게 나온다.` : ''}`, `${base} ${how} while holding ${it ? it.n : 'its item'}.${s.fc === 'mega' ? ` Mega Stones drop very rarely in dungeons from act ${MEGA_ACT}.` : ''}`);
  }
  if (s.fc === 'select') return L(`마을의 동료 화면에서 ${base}의 모습을 고를 수 있다.`, `Choose ${base}'s form on the Team screen in town.`);
  return (LANG === 'en' ? BATTLE_FORM_TEXT_EN : BATTLE_FORM_TEXT)[s.f[0]] || L(`${jo(base, '이')} 던전에서 특성으로 변신한 모습.`, `The form ${base} takes in dungeons through its Ability.`);
}
const BATTLE_FORM_TEXT_EN = {
  351: 'Castform (Forecast) changes form and type with harsh sun, rain or snow.',
  681: 'Aegislash (Stance Change) becomes Blade Forme when it uses an attack, and Shield Forme when it uses a status move or waits.',
  555: 'Darmanitan (Zen Mode) enters Zen Mode at half HP or less.',
  746: 'Wishiwashi (Schooling) takes School Form at Lv20+ while HP is above 1/4.',
  774: "Minior (Shields Down) breaks its shell at half HP or less, showing its core (color varies).",
  875: 'Eiscue (Ice Face) blocks one physical attack, then becomes Noice Face. It returns on snowy floors.',
  877: 'Morpeko (Hunger Switch) switches between Full Belly and Hangry each turn.',
  964: 'Palafin (Zero to Hero) becomes Hero Form for the rest of the run after going down the stairs once.',
  648: 'Meloetta switches between Aria and Pirouette Forme each time it uses Relic Song.',
  718: 'Zygarde becomes Complete Forme for that floor at half HP or less.',
  1024: 'Terapagos is always in Terastal Form in dungeons.',
};
const BATTLE_FORM_TEXT = {
  351: '캐스퐁(날씨 특성)은 쾌청·비·설경에 따라 모습과 타입이 바뀐다.',
  681: '킬가르도(배틀스위치)는 공격 기술을 쓰면 블레이드폼, 변화 기술을 쓰거나 기다리면 실드폼이 된다.',
  555: '불비달마(달마모드)는 HP가 절반 이하가 되면 달마모드가 된다.',
  746: '약어리(어군)는 Lv20 이상이고 HP가 1/4보다 많으면 군집의 모습이 된다.',
  774: '메테노(리밋실드)는 HP가 절반 이하가 되면 껍질이 깨져 코어가 드러난다 (색은 개체마다).',
  875: '빙큐보(아이스페이스)는 물리 공격을 한 번 막아 주고 나이스페이스가 된다. 설경인 층에 들어서면 되돌아온다.',
  877: '모르페코(꼬르륵스위치)는 턴마다 배부른 모양과 배고픈 모양이 바뀐다.',
  964: '돌핀맨(마이티체인지)은 계단을 한 번 내려가면 그 탐험 동안 마이티폼이 된다.',
  648: '메로엣타는 옛노래를 쓸 때마다 보이스폼과 스텝폼이 바뀐다.',
  718: '지가르데는 HP가 절반 이하가 되면 그 층 동안 퍼펙트폼이 된다.',
  1024: '테라파고스는 던전에서 늘 테라스탈폼이다.',
};

// 메가진화하는 포켓몬 (원래 모습) / 그 포켓몬의 메가스톤 (리자몽·뮤츠처럼 둘이면 무작위)
const megaBases = () => [...new Set(MEGA_STONES.map(id => DATA.species[ITEMS[id].formTo].f[0]))];
const megaStoneOf = sp => { const l = MEGA_STONES.filter(id => DATA.species[ITEMS[id].formTo].f[0] === sp); return l.length ? pick(l) : null; };
