// 던전: 층에 나올 포켓몬 고르기, 적 만들기, 끝없는 던전의 규칙
'use strict';

(Dn => {
  // 층 적 구성
  // 그 층에 나올 수 있는 포켓몬 후보 (층마다 이 중 6종이 무작위로 뽑힌다)
  // ── 던전 컨셉 (js/concepts.js): 이름 → 진화 계열. 계열마다 그 층의 강함에 가장 가까운 모습이 나온다 ──
  const UB_IDS = new Set([793, 794, 795, 796, 797, 798, 799, 803, 804, 805, 806]);   // 울트라비스트: 울트라 차원의 틈 컨셉에서만
  let conceptCache = null;
  function concepts() {
    if (conceptCache) return conceptCache;
    const byName = {}, parent = {};
    for (const id of SPECIES_IDS) { byName[DATA.species[id].n] = +id; for (const v of DATA.species[id].v) parent[v[0]] = +id; }
    const family = id => {   // 전설·환상이 아니면 진화 계열 전체, 전설·환상은 그 포켓몬만
      if (DATA.species[id].lg) return [id];
      let root = id; while (parent[root]) root = parent[root];
      const out = [], q = [root];
      while (q.length) { const c = q.shift(); if (hasSprite(c) && !DATA.species[c].lg) out.push(c); for (const v of DATA.species[c].v) q.push(v[0]); }
      return out.length ? out : [id];
    };
    conceptCache = {};
    for (const [dg, names] of Object.entries(CONCEPT_NAMES)) conceptCache[dg] = [...new Set(names)].map(n => (n[0] === '=' ? [byName[n.slice(1)]] : byName[n] && family(byName[n]))).filter(f => f && f[0]);
    return conceptCache;
  }
  // 그 층에 나올 수 있는 포켓몬: concept(컨셉 계열마다 그 층에 맞는 모습) + cand(던전 타입에 맞는 나머지)
  const CAND_FALLBACK = 30;   // 강함이 맞는 후보가 8종도 안 될 때 고르는 가장 가까운 포켓몬 수
  function floorCandidates(dg, floor) {
    const prog = dg.floors > 1 ? (floor - 1) / (dg.floors - 1) : 0;
    const lvl = dg.endless ? endlessLv(floor) : Math.round(dg.lv[0] + (dg.lv[1] - dg.lv[0]) * prog);   // 끝없는 던전: 층마다 +1, Lv100까지
    const target = 230 + lvl * 6.5;
    const fams = concepts()[dg.id] || [];
    // 계열마다 강함이 가장 가까운 모습. 같은 강함의 갈래 진화(시라소몬·홍수몬·카포에라, 이브이의 진화형 등)는 모두 (v0.92)
    const concept = [...new Set(fams.flatMap(f => { const gap = id => Math.abs(Dn.bstOf(id) - target), m = Math.min(...f.map(gap)); return f.filter(id => gap(id) === m); }))]
      .sort((a, b) => Math.abs(Dn.bstOf(a) - target) - Math.abs(Dn.bstOf(b) - target));
    // 메가 진화의 탑: 메가진화하는 포켓몬(전설 제외)만
    if (dg.megaAll) return { lvl, target, concept: [], cand: megaBases().filter(id => hasSprite(id) && !DATA.species[id].lg).map(id => ({ id, s: DATA.species[id], bst: Dn.bstOf(id) })) };
    const all = SPECIES_IDS.map(id => ({ id: +id, s: DATA.species[id], bst: Dn.bstOf(id) }))
      .filter(o => !o.s.lg && !UB_IDS.has(o.id) && !concept.includes(o.id) && (!dg.types || o.s.t.some(t => dg.types.includes(t))));
    // 끝없는 던전 (v1.06): 강함으로 거르지 않고 그 층 타입의 포켓몬 모두. 50층부터는 더 진화하지 않는 포켓몬만
    if (dg.endless) {
      if (floor <= ENDLESS.maxFloor) return { lvl, target, concept: [], cand: all };
      // 51층부터: 최종 진화만 + 울트라비스트도 (패러독스는 makePool에서 드물게 하지 않는다)
      const ub = [...UB_IDS].filter(id => hasSprite(id) && !concept.includes(id) && (!dg.types || DATA.species[id].t.some(t => dg.types.includes(t)))).map(id => ({ id, s: DATA.species[id], bst: Dn.bstOf(id) }));
      return { lvl, target, concept: [], cand: [...all.filter(o => !o.s.v.length), ...ub] };
    }
    let cand = [];
    for (const w of [70, 110, 170, 260]) { cand = all.filter(o => Math.abs(o.bst - target) <= w); if (cand.length >= 8) break; }
    // 그래도 모자라면 (적 레벨이 아주 높은 층: 목표 강함보다 센 포켓몬이 거의 없다) 강함이 가장 가까운 CAND_FALLBACK종
    // (예전에는 모든 포켓몬이 후보가 되어 에리어 제로 최심부 14층부터 미진화체까지 나왔다)
    if (cand.length < 8) cand = all.slice().sort((a, b) => Math.abs(a.bst - target) - Math.abs(b.bst - target)).slice(0, CAND_FALLBACK);
    return { lvl, target, cand, concept };
  }
  // 아직 못 얻은 포켓몬이 더 잘 나온다: 영입하지 않은 포켓몬(영입한 포켓몬의 진화 전 모습은 영입한 것으로 본다),
  // 그 층에 그런 포켓몬이 없으면 이로치를 아직 못 얻은 포켓몬이 WANT_W배 잘 나온다 (이로치 확률은 그대로)
  const WANT_W = 2;
  function ownedSet() { const s = Game.save; return s ? EX.systems.roster.dexOwned(s) : new Set(); }
  const shinyMissing = id => !!DATA.species[id].sh && !Game.shinyOk(+id);
  function wantSet(ids) {
    if (Dn.run.daily || Dn.run.mode === 'rogue') return new Set();   // 오늘의 도전은 모두 같은 층이어야 하므로, 로그라이크는 영입·이로치와 상관없는 던전이라 그대로 (v0.102 보강)
    const own = ownedSet();
    const nw = ids.filter(id => !own.has(+id));
    return new Set(nw.length ? nw : ids.filter(shinyMissing));
  }
  // 목록에서 하나를 꺼낸다 (원하는 포켓몬은 WANT_W배)
  const takeWanted = (arr, want, key = x => x) => { const i = weighted(arr.map((x, j) => [j, want.has(+key(x)) ? WANT_W : 1])); return arr.splice(i, 1)[0]; };
  function makePool(dg, floor) {
    const { lvl, target, cand, concept } = floorCandidates(dg, floor);
    const want = wantSet([...concept, ...cand.map(o => o.id)]);
    const pool = [];
    // 컨셉 포켓몬을 먼저 (CONCEPT_SHARE종), 나머지는 던전 타입에서
    const cc = concept.slice();
    // 컨셉 목록의 전설(코스모그·타입:널: 진화형이 보스)은 드물게: 뽑혀도 LEGEND_CONCEPT_RATE 확률로만 남긴다
    while (pool.length < CONCEPT_SHARE && cc.length) { const id = takeWanted(cc, want); if (!DATA.species[id].lg || Math.random() < LEGEND_CONCEPT_RATE) pool.push(id); }
    // 패러독스 포켓몬은 테마 던전이 아니면 드물게: 뽑혀도 PARADOX_RATE 확률로만 남기고 아니면 다시 뽑는다
    const para = new Set(dg.extra || (dg.endless && floor > ENDLESS.maxFloor) ? [] : [...PARADOX_PAST, ...PARADOX_FUTURE]);   // 끝없는 던전 51층부터는 패러독스도 보통 확률
    const poolN = dg.endless ? ENDLESS.poolN : 6;   // 끝없는 던전은 층마다 12종
    while (pool.length < poolN && cand.length) {
      const id = takeWanted(cand, want, o => o.id).id;
      if (!para.has(id) || Math.random() < PARADOX_RATE) pool.push(id);
    }
    // 테마 던전: 시리즈 포켓몬을 일반 적으로 섞는다 (강함이 비슷한 쪽 우선)
    if (dg.extra) {
      const ex = extraPool(dg).filter(id => !pool.includes(id)).sort((a, b) => Math.abs(DATA.species[a].b.reduce((s, v) => s + v, 0) - target) - Math.abs(DATA.species[b].b.reduce((s, v) => s + v, 0) - target));
      for (const id of ex.slice(0, 6).sort(() => Math.random() - 0.5).slice(0, 3)) if (!DATA.species[id].lg || Math.random() < LEGEND_CONCEPT_RATE) pool.push(id);   // 전설(코스모그 등)은 드물게
    }
    Dn.D.want = wantSet(pool);
    return { pool, lvl };
  }
  // 전설 던전(별의 정상): 최종 보스는 전설 포켓몬 중 무작위 하나. 후보는 층마다 강함이 가까운 25종을 모은 것
  for (const dg of DUNGEONS) if (dg.legend && !dg.bosses) {
    const lg = SPECIES_IDS.filter(id => DATA.species[id].lg).map(id => ({ id: +id, bst: DATA.species[id].b.reduce((a, b) => a + b, 0) }));
    const set = new Set();
    for (let f = 1; f <= dg.floors; f++) {
      const { target } = floorCandidates(dg, f);
      lg.slice().sort((a, b) => Math.abs(a.bst - target) - Math.abs(b.bst - target)).slice(0, 25).forEach(o => set.add(o.id));
    }
    dg.bosses = [...set].sort((a, b) => a - b);
  }

  // 층에 처음 있는 적 중 이 확률로 잠들어 있다. 공격받거나, 탐험대가 옆에 오면 가끔 깬다
  const NAP_CHANCE = 0.2, NAP_WAKE = 0.3;
  function wakeNap(c, at, msg) {
    if (!c.napping) return;
    c.napping = false; if (c.status === 'slp') { c.status = null; c.statusT = 0; }
    if (msg && Dn.seen(c)) Dn.log(L(`${jo(Dn.nm(c), '이')} 눈을 떴다!`, `${Dn.nm(c)} woke up!`), at);
  }
  // ── 끝없는 던전 (v1.05) ──
  // 적: 규칙 '단단한 적'·'사나운 적' (보스는 보스 배율 위에 곱한다). Lv100 뒤로는 레벨 자체가 계속 오른다
  function endlessScale(c) {
    if (Dn.D.rule !== 'hp' && Dn.D.rule !== 'stat') return;
    if (Dn.D.rule === 'hp') c.hpMul = (c.hpMul || 1) * 1.5;
    if (Dn.D.rule === 'stat') c.statMul = (c.statMul || 1) * 1.2;
    recalc(c); c.hp = c.maxhp;
  }
  // 층마다 다른 던전 하나를 빌린다 (v1.05): 그 던전의 타일셋·적 타입·날씨·웅덩이. 바로 전 층과 같은 던전은 피한다
  let endlessLooks = null;
  function endlessFloorDg(dg) {
    if (!dg.endless) return dg;
    endlessLooks = endlessLooks || DUNGEONS.filter(d => d.mode === 'normal' && !d.endless && !d.daily && d.types && d.types.length);
    const td = pick(endlessLooks.filter(d => d.id !== Dn.run.eLook) );
    Dn.run.eLook = td.id;
    return { ...dg, look: td.id, lookN: td.n, types: td.types, pal: td.pal, wx: td.wx || [] };
  }
  // 보스: 전설·환상 중에서 (이번 탐험에서 아직 안 나온 쪽, 아직 영입하지 않은 쪽이 잘 나온다)
  let endlessBossCache = null;
  function endlessBosses() {
    endlessBossCache = endlessBossCache || SPECIES_IDS.map(Number).filter(id => DATA.species[id].lg && hasSprite(id) && !DATA.species[id].fc && !NO_RECRUIT.includes(id) && !UB_IDS.has(id));
    Dn.run.eBossUsed = Dn.run.eBossUsed || [];
    const left = endlessBossCache.filter(id => !Dn.run.eBossUsed.includes(id));
    return left.length ? left : endlessBossCache;
  }
  // 구미 (그 탐험 동안만): 하나에 +5 (HP +10), 능력치마다 +255 (HP +510)까지. 캐릭터 기록에는 남지 않는다
  function endlessGummy(c, it, at) {
    const key = c.mon || c.sp; Dn.run.eb = Dn.run.eb || {};
    const eb = Dn.run.eb[key] = Dn.run.eb[key] || {};
    const up = it.gummy.filter(k => (eb[k] || 0) < endlessGummyCap(k));
    const got = up.map(k => { const v = Math.min(endlessGummyCap(k) - (eb[k] || 0), endlessGummyAmt(k)); eb[k] = (eb[k] || 0) + v; return `${STAT_KO[k]} +${v}`; });
    c.eBoost = eb; recalc(c);
    if (up.length) Dn.run.eGum = (Dn.run.eGum || 0) + 1;   // 랭킹 요약: 먹은 구미 수
    Dn.log(up.length ? L(`${Dn.nm(c)}의 ${got.join(', ')} (이번 탐험 동안)`, `${Dn.nm(c)}: ${got.join(', ')} (for this run)`) : L(`${jo(Dn.nm(c), '은')} 더 이상 능력이 오르지 않는다. (능력치마다 +${endlessGummyCap('atk')}까지)`, `${Dn.nm(c)}'s stats can't go any higher. (Up to +${endlessGummyCap('atk')} per stat)`), at);
    if (up.length) Sound.play('levelup', at);
  }
  function spawnEnemy(pos, sp, lv) {
    if (Dn.D.thief) return Dn.spawnAngryKecleon(pos);
    // 이로치를 못 얻은 포켓몬은 WANT_W배, 리더 특성(타오르는불꽃·마중물·자력 등)의 타입은 LURE_W배
    const lure = leadField(Dn.run.p).lure;
    sp = sp || ((Dn.D.want && Dn.D.want.size) || lure ? weighted(Dn.D.pool.map(id => [id, (Dn.D.want && Dn.D.want.has(+id) ? WANT_W : 1) * (lure && DATA.species[id].t.includes(lure) ? LURE_W : 1)])) : pick(Dn.D.pool));
    const c = makeCreature(sp, Dn.run.hard ? Dn.run.hardLv : clamp((lv || Dn.D.lvl) + rint(-1, 1), 1, Dn.lvCap()));   // 하드모드: 레벨 고정
    c.enemy = true; c.x = pos.x; c.y = pos.y; c.dir = rand(8);
    c.loopMul = EX.systems.loops.foe(Game.save, Dn.run); if (c.loopMul) { recalc(c); c.hp = c.maxhp; }
    c.shiny = !!DATA.species[sp].sh && Dn.shinyRand() < SHINY_CHANCE * (hasShinyCharm(Game.save) ? SHINY_CHARM_MUL : 1);   // 빛나는부적: 도감 완성 업적이 있으면 늘 2배
    Sprites.load(sp, c.shiny);
    rollEnemyForm(c);
    if (Dn.run.hard) { c.moves = EX.systems.foeMoves.hard(c); c.hpMul = HARD_FOE.hp; c.statMul = HARD_FOE.stat; recalc(c); c.hp = c.maxhp; }
    else if (Dn.D.dg && Dn.D.dg.endless) c.moves = EX.systems.foeMoves.hard(c);   // 끝없는 던전 (v1.06): 기술 구성은 하드모드처럼
    if (Dn.D.dg && Dn.D.dg.endless) endlessScale(c);
    if (Dn.D.dg && Dn.D.dg.megaAll) { const st = megaStoneOf(sp); if (st) { c.held = st; c.fixForm = ITEMS[st].formTo; } }   // 메가 진화의 탑: 메가스톤을 지니고, 처음부터 메가진화한 모습 (배틀 기믹이 아니라 이 탑의 특징)
    Dn.applyForecast(c);
    Dn.D.mons.push(c);
    updateForm(c);
    return c;
  }

  Object.assign(Dn, { floorCandidates, WANT_W, wantSet, makePool, NAP_CHANCE, NAP_WAKE, wakeNap, endlessScale, endlessFloorDg, endlessBosses, endlessGummy, spawnEnemy });
})(EX.dungeon);
