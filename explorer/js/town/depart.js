// 거점: 던전에 들어가기 전의 확인과 출발, 이어하기
'use strict';

(Tw => {
  // 동료가 지닌 물건 (카드에 표시)
  const heldOfRoster = id => { const h = Tw.mon(id)?.held; return h && ITEMS[h] ? h : null; };

  // ───────────────────────── 던전 출입 ─────────────────────────
  // 구조를 기다리는 던전에는 들어갈 수 없다 (구조받거나 포기하면 풀린다)
  const sosLocked = id => !!(Tw.save.sos && Tw.save.sos.dungeon === id);

  // 청정의 탑: 전설·환상(준전설·초전설 포함)은 들어갈 수 없다 (v0.102)
  const pureBlocked = sp => { const S = DATA.species, b = S[sp] && S[sp].f ? S[sp].f[0] : sp; return !!(S[sp]?.lg || S[b]?.lg || ULTRA_LEGEND_IDS.has(b) || SUB_LEGEND_IDS.has(b) || MYTHICAL_IDS.has(b)); };
  function setMegaFocus(v) { Tw.save.megaFocus = v; Tw.persist(); }

  // ── 엔딩용 기록 (v0.69부터): 처음 있었던 일, 많이 함께한 포켓몬 ──
  // 초전설 (그 밖의 전설·환상은 '전설'). 모습(폼)은 원래 포켓몬 번호로
  const ULTRA_LEGENDS = ULTRA_LEGEND_IDS;   // js/defs.js
  const baseSp = sp => (DATA.species[sp]?.f ? DATA.species[sp].f[0] : +sp);
  const isUltra = sp => ULTRA_LEGENDS.has(baseSp(sp));

  // 고른 로그라이크 기술을 그 포켓몬에 기억해 둔다
  function keepRogueMoves(ch, ids) { ch.rogueMoves = ids; Tw.persist(); return ch.rogueMoves.slice(); }
  // 탐험을 만든다: 리더와 가방, 함께 갈 동료. rogueMoves: 로그라이크에서 고른 기술
  function makeRun(dg, hard, carry, from, rogueMoves) {
    const lead = Tw.save.current, ch = Tw.mon(lead), sp = ch.sp;
    Tw.noteUse(lead, 'lead'); if (dg.mode === 'normal') for (const id of Tw.partyList()) Tw.noteUse(id, 'party');   // 엔딩: 가장 많이 함께한 포켓몬
    Tw.noteUse(dg.id, 'dungeon');   // 엔딩: 가장 많이 도전한 던전
    let p, bag;
    if (dg.mode === 'rogue') {
      p = makeCreature(sp, rogueLv(dg), { player: true, mon: lead, ability: Tw.entryAbility(sp, ch), moves: rogueMoves || undefined });
      p.shiny = !!ch.shiny;
      p.held = dg.pure ? null : EX.systems.holding.worn(ch);   // 청정의 탑: 지닌 물건도 두고 간다   // 지닌 물건 하나는 들고 간다 (메가스톤·전용 도구·모습 바꾸는 도구). 캐릭터 기록에서는 빠지지 않는다
      bag = dg.pure ? [] : [{ id: 'oran', n: 1 }, { id: 'oran', n: 1 }, { id: 'apple', n: 1 }];   // 청정의 탑: 빈 가방
      if (dg.endless) {   // 끝없는 던전: 고른 아이템만 가방에서 꺼내 간다
        bag = (carry || []).map(b => ({ ...b }));
        for (const b of bag) { let n = b.n; for (const x of Tw.save.bag) if (x.id === b.id && n > 0) { const t = Math.min(n, x.n); x.n -= t; n -= t; } }
        Tw.save.bag = Tw.save.bag.filter(x => x.n > 0);
      }
    } else {
      p = makeCreature(sp, ch.lv, { player: true, mon: lead, exp: ch.exp, moves: ch.moves.length ? ch.moves : undefined, ability: Tw.entryAbility(sp, ch), boost: ch.boost });
      EX.systems.holding.copy(p, ch);
      p.shiny = !!ch.shiny;
      p.tms = (ch.tms || []).slice();
      bag = JSON.parse(JSON.stringify(Tw.save.bag));
    }
    p.selForm = ch.form || undefined;   // 동료 화면에서 골라 둔 모습 (로토무 등)
    p.belly = 100;
    const run = { dungeon: dg.id, floor: 1, mode: dg.mode, p, bag, money: 0, done: [], party: dg.mode === 'normal' ? Tw.partyList().map(Tw.makePartner) : [], carried: dg.mode === 'rogue' && !dg.pure ? EX.systems.holding.worn(ch) : null };
    if (hard) Object.assign(run, { hard: true, hardLv: hardLv(dg.id) });
    if (from === 'rest') Object.assign(run, { floor: EX.rules.floors.restAt(dg), rest: true });   // 쉼터부터
    if (dg.endless) run.startBag = JSON.parse(JSON.stringify(bag));   // 끝없는 던전: 쓰러지면 들고 온 것만 남긴다
    return run;
  }
  // 오늘의 도전의 탐험을 만든다. 연습이 아니면 시작하자마자 기록을 남긴다
  function makeDaily(dg, practice) {
    const p = makeCreature(dg.hero, ROGUE_LEVEL, { player: true, mon: Tw.Roster.best(Tw.save, dg.hero)?.id });   // 그 종을 데리고 있으면 별명과 숙련도를 쓴다
    p.belly = 100;
    const run = { dungeon: 'daily', daily: dg.date, floor: 1, mode: 'rogue', p, bag: EX.data.balance.start.kit.map(([id, n]) => ({ id, n })), money: 0, done: [], turns: 0, kills: 0, ...(practice ? { practice: true } : {}) };
    // 시작하자마자 기록을 남겨서 다시 도전하지 못하게 한다 (연습은 남기지 않는다)
    if (!practice) Tw.save.daily = { date: dg.date, sp: dg.hero, floor: 1, clear: false, turns: 0, lv: ROGUE_LEVEL, kills: 0 };
    Tw.persist();
    return run;
  }

  // 던전 층수가 줄었을 때(v0.87 테마 던전 30 → 25층): 진행 중인 탐험·임무·구조 요청의 층을 마지막 층까지로 맞춘다
  function fitFloors(s) {
    const fit = o => { const dg = o && dungeonById(o.dungeon); if (dg && !dg.endless && o.floor > dg.floors) o.floor = dg.floors; };   // 끝없는 던전은 floors가 '적이 Lv100이 되는 층'일 뿐이라 맞추지 않는다 (v1.06 보강: 51층 이상에서 이어하면 50층으로 돌아가던 문제)
    if (s.run) { const was = s.run.floor; fit(s.run); if (s.run.floor !== was) { s.run.bossDone = null; s.run.bossPick = null; } }
    (s.missions && s.missions.accepted || []).forEach(fit); (s.missions && s.missions.board || []).forEach(fit);
    fit(s.sos);
    for (const [id, f] of Object.entries(s.best || {})) { const dg = dungeonById(id); if (dg && !dg.endless && f > dg.floors) s.best[id] = dg.floors; }   // 최고 기록도 (예: 25층 던전에 '최고 28F'가 나오지 않게)
  }
  // 끝없는 던전: 지금 층의 특수 규칙 (던전 정보에 보여 준다)
  const D2rule = r => { const k = r && r.eRules && r.floor > 10 ? r.eRules[Math.floor((r.floor - 1) / 10)] : null; return k ? ` · ${ENDLESS_RULES[k].icon} ${ENDLESS_RULES[k].n}: ${ENDLESS_RULES[k].d}` : ''; };
  function saveRunSnapshot(r) {
    const p = r.p;
    Tw.save.run = { mon: p.mon || null, dungeon: r.dungeon, floor: r.floor, ...(r.rest ? { rest: true } : {}), bossDone: r.bossDone === r.floor ? r.floor : null, bossPick: r.bossPick && r.bossPick.floor === r.floor ? r.bossPick : null, mode: r.mode, gauge: r.gauge || 0, bag: r.bag, money: r.money, done: r.done, daily: r.daily || null, practice: r.practice || undefined, turns: r.turns || 0, kills: r.kills || 0, carried: r.carried || null, stats: r.stats || null,
      ...(r.hard ? { hard: true, hardLv: r.hardLv, kit: r.kit } : {}),
      p: { sp: p.sp, lv: p.lv, exp: p.exp, hp: EX.systems.gimmicks.ownHp(p), belly: p.belly, status: p.status, statusT: p.statusT, moves: ownMoves(p).map(m => m.id), pp: ownMoves(p).map(m => m.pp), ability: p.baseAbility ?? p.ability, held: p.held || null, ...(p.heldN ? { heldN: p.heldN } : {}), tms: p.tms || [], shiny: !!p.shiny, boost: p.boost || null, form: p.selForm || null } };
    Tw.save.run.shinySeed = r.shinySeed && r.shinySeed.floor === r.floor ? r.shinySeed : null;
    if (r.startBag) Object.assign(Tw.save.run, { startBag: r.startBag, eb: r.eb || null, eRules: r.eRules || null, eBossUsed: r.eBossUsed || null, eGum: r.eGum || 0, eFt: r.eFt || null });   // 끝없는 던전 (v1.05)
    Tw.save.run.tactic = r.tactic || null; Tw.save.run.tactics = r.tactics || null;   // 동료 작전 (모두·동료별, v1.02)   // 이로치 씨앗: 새로고침해도 같은 층은 같은 결과
    Tw.save.run.party = (r.party || []).map(partySnap);
    Tw.save.run.said = r.said || {};   // 파트너가 이미 한 말
    Tw.saveParty(r); EX.systems.floorGot.start(Tw.save);
    // 일반 던전은 층마다 레벨도 저장
    if (r.mode === 'normal') Tw.Roster.keep(Tw.save, p, true);
    Tw.persist();
  }
  // 이어하기에 남기는 탐험대원 하나
  const partySnap = a => ({ mon: a.mon, sp: a.sp, lv: a.lv, exp: a.exp, hp: EX.systems.gimmicks.ownHp(a), moves: ownMoves(a).map(m => m.id), pp: ownMoves(a).map(m => m.pp), ability: a.baseAbility ?? a.ability, fainted: !!a.fainted, status: a.status, statusT: a.statusT });

  // 멈춘 탐험을 세이브에서 되살린다
  function savedRun() {
    const s = Tw.save.run;
    EX.systems.floorGot.settle(Tw.save);   // 층은 처음부터 다시 만들어진다: 그 층에서 얻은 돈과 물건을 되돌린다
    if (s.daily) Progress.setupDaily(s.daily);
    const noSkill = !EX.systems.skills.allowed(dungeonById(s.dungeon));
    const p = makeCreature(s.p.sp, s.p.lv, { player: true, noSkill, mon: s.mon || undefined, exp: s.p.exp, moves: s.p.moves, pp: s.p.pp, ability: s.p.ability ?? Tw.entryAbility(s.p.sp, Tw.mon(s.mon)), boost: s.p.boost || undefined });
    EX.systems.holding.copy(p, s.p); wearForm(p); p.hp = clamp(s.p.hp, 1, p.maxhp); p.belly = s.p.belly; p.tms = s.p.tms || []; p.shiny = !!s.p.shiny; p.status = s.p.status; p.statusT = s.p.statusT; p.selForm = s.p.form || undefined;
    if (s.mode === 'rogue') p.exp = s.p.exp;   // 로그라이크의 경험치는 늘리지 않은 표라 마을의 표로 고치지 않는다
    const party = (s.party || []).filter(x => Tw.mon(x.mon)).map(x => {
      const a = Tw.makePartner(x.mon);
      Object.assign(a, makeCreature(x.sp, x.lv, { ally: true, noSkill, mon: x.mon, exp: x.exp, moves: x.moves, pp: x.pp, ability: x.ability, boost: Tw.mon(x.mon).boost }), { held: a.held, ...(a.heldN ? { heldN: a.heldN } : {}), shiny: a.shiny, tms: a.tms, selForm: a.selForm });
      wearForm(a); a.hp = clamp(x.hp, 1, a.maxhp); a.fainted = Tw.Partner.staysDown(Tw.save, s, x); if (s.mode === 'rogue') a.exp = x.exp; a.status = x.status; a.statusT = x.statusT;
      return a;
    });
    const run = { dungeon: s.dungeon, floor: s.floor, bossDone: s.bossDone || null, bossPick: s.bossPick || null, shinySeed: s.shinySeed || null, rest: !!s.rest, ...(s.hard ? { hard: true, hardLv: s.hardLv, kit: s.kit || [] } : {}), tactic: s.tactic || undefined, tactics: s.tactics || undefined, mode: s.mode, p, gauge: s.gauge || 0, bag: s.bag, money: s.money, done: s.done, daily: s.daily || null, practice: s.practice || undefined, turns: s.turns || 0, kills: s.kills || 0, said: s.said || {}, party, carried: s.carried || null, stats: s.stats || null };
    if (s.startBag) Object.assign(run, { startBag: s.startBag, eb: s.eb || undefined, eRules: s.eRules || undefined, eBossUsed: s.eBossUsed || undefined, eGum: s.eGum || 0, eFt: s.eFt || undefined });
    return run;
  }
  // 멈춘 탐험을 포기한다: 쓰러진 것으로 끝낼 탐험을 만든다
  function abandonedRun() {
    const s = Tw.save.run;
    EX.systems.floorGot.settle(Tw.save);
    if (s.daily) Progress.setupDaily(s.daily);
    const fake = { dungeon: s.dungeon, floor: s.floor, mode: s.mode, bag: s.bag, money: s.money, done: [], daily: s.daily || null, practice: s.practice || undefined, turns: s.turns || 0, kills: s.kills || 0, hard: !!s.hard, startBag: s.startBag || undefined,
      kit: s.kit || [], p: { sp: s.p.sp, mon: s.mon, lv: s.p.lv, exp: s.p.exp, ability: s.p.ability, held: s.p.held, heldN: s.p.heldN, moves: s.p.moves.map(id => ({ id })) } };
    if (s.startBag) Object.assign(fake, { carried: s.carried, party: (s.party || []).filter(x => Tw.mon(x.mon)).map(x => EX.systems.holding.copy({ mon: x.mon, sp: x.sp }, Tw.mon(x.mon))) });   // 끝없는 던전에서 합류한 동료
    return fake;
  }

  Object.assign(Tw, {
    heldOfRoster, sosLocked, isUltra, fitFloors, D2rule, saveRunSnapshot, partySnap, pureBlocked, setMegaFocus, keepRogueMoves, makeRun, makeDaily,
    abandonedRun, savedRun,
  });
})(EX.town);
