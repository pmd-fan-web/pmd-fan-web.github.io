// 던전: 날씨·필드, 층에 들어설 때와 바뀔 때의 특성, 변신
'use strict';

(Dn => {
  // 매 턴 특성 처리 (슬로스타트, 변덕쟁이)
  function abilityTick(c) {
    const A = abilityOf(c);
    if (A.speedBoost) { c.sbT = (c.sbT || 0) + 1; if (c.sbT % 5 === 0 && (c.stages[6] || 0) < EX.data.balance.change.max) Dn.statChange(c, 6, 1, Math.max(Dn.T.cursor, Dn.T.moveEnd), c); }
    if (A.slowStart && c.slowT > 0) c.slowT--;
    if (A.moody) {
      c.moodyT = (c.moodyT || 0) + 1;
      if (c.moodyT % 10 === 0) {
        const stats = [2, 3, 4, 5, 7, 8], up = pick(stats), down = pick(stats.filter(s => s !== up));
        const at = Math.max(Dn.T.cursor, Dn.T.moveEnd);
        Dn.statChange(c, up, 2, at, c); Dn.statChange(c, down, -1, at, c);
      }
    }
  }
  // 필드 깔기 (v0.100): 기술(그래스필드 등) 또는 메이커 특성. 그 층이 끝날 때까지
  function setTerrain(t, src, at, byMove) {
    if (Dn.D.terrain === t) { Dn.D.terrainT = TERRAIN_TURNS; return; }   // 같은 필드: 턴만 처음부터
    Dn.D.terrain = t; CUR_TERRAIN = t; Dn.D.terrainT = TERRAIN_TURNS; Dn.D.terrainParty = !!(src && Dn.party(src));
    const msg = L(`발밑이 ${TERRAINS[t].icon} ${jo(TERRAINS[t].n, '으로')} 바뀌었다!`, `The ground became ${TERRAINS[t].icon} ${TERRAINS[t].n}!`);
    if (byMove) { if (src.player || Dn.seen(src)) Dn.log(msg, at); } else Dn.abLog(src, msg, at);
  }
  // 개발용 (로컬에서만 메뉴에 나온다): 날씨나 필드를 다음 것으로 바꾼다. 마지막 다음은 없음. 화면 연출을 눈으로 보려는 것
  function devField(what) {
    if (!Dn.D || ENV !== 'dev') return;
    const table = what === 'weather' ? WEATHERS : TERRAINS, keys = [null, ...Object.keys(table)], now = what === 'weather' ? Dn.D.weather : Dn.D.terrain;
    const next = keys[(keys.indexOf(now || null) + 1) % keys.length];
    if (what === 'weather') { Dn.D.weather = next; CUR_WEATHER = next; applyForecast(Dn.D.player); Dn.D.mons.forEach(applyForecast); }
    else if (next) setTerrain(next, Dn.D.player, Dn.now(), true);
    else { Dn.D.terrain = null; CUR_TERRAIN = null; }
    Dn.log(`${what === 'weather' ? '날씨' : '필드'}: ${next ? table[next].icon + ' ' + table[next].n : '없음'}`, Dn.now());
  }
  // 제로포밍 (v0.100): 날씨와 필드를 모두 없앤다 (전용 날씨도. 그 층의 원래 날씨도 없앤다)
  function clearField(src, at) {
    if (!Dn.D.weather && !Dn.D.terrain) return;
    Dn.D.weather = null; CUR_WEATHER = null; Dn.D.baseWeather = null; Dn.D.wxLock = null; Dn.D.terrain = null; CUR_TERRAIN = null;
    Dn.abLog(src, L(`${jo(Dn.nm(src), '은')} 날씨와 필드의 영향을 모두 없앴다!`, `${Dn.nm(src)} cleared all weather and terrain!`), at);
    applyForecast(Dn.D.player); Dn.D.mons.forEach(applyForecast);
  }
  // byMove: 기술(비바라기 등)로 바꿨으면 특성 이름 없이 알린다
  function setWeather(w, src, at, byMove) {
    if (Dn.D.weather === w) return;
    // 전용 날씨(아주 강한 햇살 등)는 부른 포켓몬이 쓰러지기 전에는 보통 날씨로 바뀌지 않는다 (다른 전용 날씨로는 바뀜)
    const lock = Dn.D.wxLock;
    if (lock && lock.hp > 0 && !lock.dead && !EXTREME_WX.includes(w)) {
      if (byMove ? (src.player || Dn.seen(src)) : true) Dn.log(L(`그러나 ${WEATHERS[Dn.D.weather].n} 때문에 날씨가 바뀌지 않았다!`, `But the weather didn't change because of the ${WEATHERS[Dn.D.weather].n}!`), at);
      return;
    }
    Dn.D.wxLock = EXTREME_WX.includes(w) ? src : null;
    Dn.D.weather = w; CUR_WEATHER = w;
    const msg = L(`날씨가 ${WEATHERS[w].icon} ${jo(WEATHERS[w].n, '으로')} 바뀌었다!`, `The weather became ${WEATHERS[w].icon} ${WEATHERS[w].n}!`);
    if (byMove) { if (src.player || Dn.seen(src)) Dn.log(msg, at); } else Dn.abLog(src, msg, at);
    applyForecast(Dn.D.player); Dn.D.mons.forEach(applyForecast);
  }
  function applyForecast(c) {
    if (c.sp === 421) { if (Dn.D && Dn.D.player) formCheck(c); return; }   // 체리꼬: 쾌청이면 포지폼 (플라워기프트, v0.99)
    if (!abilityOf(c).forecast) return;
    setTypes(c, [{ sun: 10, rain: 11, snow: 15 }[wxFor(c)] || 1]);
    if (Dn.D && Dn.D.player) formCheck(c);
  }
  // 폼체인지·메가진화 (js/forms.js): 모습이 바뀌었으면 알림과 효과. quiet면 알림 없이 (모르페코처럼 자주 바뀌는 경우)
  const MORPEKO_TURNS = 5;   // 모르페코: 배부른 모양 ↔ 배고픈 모양 (v0.99: 매 턴 → 5턴마다)
  function formCheck(c, at, quiet) {
    if (abilityOf(c).forecast) setTypes(c, [{ sun: 10, rain: 11, snow: 15 }[wxFor(c)] || 1]);   // 캐스퐁: 날씨 고정 도구를 지니거나 뺄 때도
    const r = updateForm(c); if (!r) return;
    at = at || Dn.now();
    Dn.gimGame.weather(c, at);   // 원시회귀 구슬을 빼면 그 특성이 부른 전용 날씨도 그친다
    if (quiet || !(c.player || Dn.seen(c))) return;
    // "로토무 (워시로토무)" → "워시로토무"
    const who = spName(r.from), to = spName(r.to), fi = DATA.species[r.to]?.fi || '', short = (/\(([^)]+)\)/.exec(to) || [, to])[1];
    Dn.log(r.kind === 'back' ? L(`${jo(who, '은')} 원래 모습으로 돌아왔다!`, `${who} returned to its original form!`)
      : r.kind === 'mega' ? L(`${jo(who, '은')} ${jo(to, '으로')} 메가진화했다!`, `${who} Mega Evolved into ${to}!`)
      : fi.endsWith('-primal') ? L(`${jo(who, '은')} 원시회귀했다! ${to}!`, `${who} underwent Primal Reversion! ${to}!`)
      : L(`${jo(who, '은')} ${jo(short, '으로')} 바뀌었다!`, `${who} changed to ${short}!`), at);
    Dn.D.fx.push({ kind: 'ring', x: c.x, y: c.y, at, dur: 700 * Dn.spd(), color: r.kind === 'mega' ? '#ff9cf0' : '#bfe8ff' });
    if (r.kind === 'mega' || fi.endsWith('-primal')) { Sound.play('shiny', at); if (c.player) Dn.setFace('Determined', 2000); }
  }
  // 층에 들어설 때 발동하는 특성 (리더와 동료. 줍기·꿀모으기는 리더만)
  // floorStart: [능력, 단계] 하나 또는 [[능력, 단계], …] 여럿 (편승: 공격·특수공격)
  const floorStats = f => (Array.isArray(f[0]) ? f : [f]);
  // 지난 층의 씨앗(심은 적은 이 층에 없다)·하품·싸우던 모습을 지운다
  function shedFloor(p) { p.seeded = null; p.yawnT = 0; p.protecting = false; resetBattleForm(p, Dn.D.weather); }
  function floorStartAbility(p) {
    shedFloor(p);
    if (Dn.run.floor > 1 || Dn.run.sos) p.hero = true;   // 돌핀맨: 계단을 내려간 뒤로는 마이티폼
    if (Dn.run.floor === 1 && (p.player || p.ally)) { const sf = START_FORMS[p.sp], ch = Dn.monOf(p); if (sf && ch && ch.startForm) p[sf.flag] = true; }   // 시작 모습 (메로엣타 스텝폼 등)
    formCheck(p, Dn.now() + 500);
    const A = abilityOf(p), at = Dn.now() + 600;
    if (!p.player) {
      if (A.slowStart) p.slowT = 10;
      // 날씨 특성: 리더 → 동료 순서로 먼저 바꾼 쪽이 이긴다 (여럿이 서로 덮어쓰지 않게)
      // 단, 전용 날씨(원시회귀·델타스트림)는 보통 날씨보다 앞선다 (리더가 가뭄이어도 동료 원시가이오가의 강한 비)
      const extreme = EXTREME_WX.includes(A.setWeather) && !EXTREME_WX.includes(Dn.D.weather);
      if (A.setWeather && (!Dn.D.wxByParty || extreme)) { setWeather(A.setWeather, p, at); Dn.D.wxByParty = true; }
      if (A.setTerrain && !Dn.D.terByParty) { setTerrain(A.setTerrain, p, at); Dn.D.terByParty = true; }
      if (A.clearField) clearField(p, at);
      applyForecast(p);
      if (A.download) Dn.statChange(p, p.atk >= p.spa ? 2 : 4, 1, at, p);
      if (A.floorStart) floorStats(A.floorStart).forEach(([st, n], k) => Dn.statChange(p, st, n, at + k * 150, p));
      if (A.floorRandom) Dn.statChange(p, pick([2, 3, 4, 5, 7, 8]), 1, at, p);
      if (A.pickup && Math.random() < A.pickup) { const id = weighted(EX.systems.loot.table(Dn.D.act, Dn.D.dg)); if (Dn.addToBag(id)) Dn.abLog(p, L(`${jo(Dn.nm(p), '이')} ${jo(ITEMS[id].n, '을')} 주워 왔다!`, `${Dn.nm(p)} picked up ${ITEMS[id].n}!`), at); }
      if (A.honey && Math.random() < 0.2 && Dn.addToBag('apple')) Dn.abLog(p, L(`${jo(Dn.nm(p), '이')} 사과를 발견했다!`, `${Dn.nm(p)} found an Apple!`), at);
      return;
    }
    if (A.slowStart) p.slowT = 10;
    if (A.setWeather) { setWeather(A.setWeather, p, at); Dn.D.wxByParty = true; }
    if (A.setTerrain) { setTerrain(A.setTerrain, p, at); Dn.D.terByParty = true; }
    if (A.clearField) clearField(p, at);
    applyForecast(p);
    if (A.download) Dn.statChange(p, p.atk >= p.spa ? 2 : 4, 1, at, p);
    if (A.floorStart) floorStats(A.floorStart).forEach(([st, n], k) => Dn.statChange(p, st, n, at + k * 150, p));
    if (A.floorRandom) Dn.statChange(p, pick([2, 3, 4, 5, 7, 8]), 1, at, p);
    if (A.pickup && Math.random() < A.pickup) { const id = weighted(EX.systems.loot.table(Dn.D.act, Dn.D.dg)); if (Dn.addToBag(id)) Dn.abLog(p, L(`${jo(ITEMS[id].n, '을')} 주워 왔다!`, `Picked up ${ITEMS[id].n}!`), at); }
    if (A.honey && Math.random() < 0.2 && Dn.addToBag('apple')) Dn.abLog(p, L('사과를 발견했다!', 'Found an Apple!'), at);
  }
  // 층에 들어설 때 발동하는 특성을 같은 층에서 ABILITY_RENEW턴마다 다시 (v0.102 보강)
  //  날씨(가뭄·잔비 등)·필드(메이커)는 다른 날씨·필드로 바뀌어 있으면 다시 바꾸고, 탈은 다시 씌운다. 다운로드 등 능력 올리기는 층에 들어설 때 한 번뿐이다 (능력 변화가 층 끝까지 이어지므로). 주워 오기·꿀모으기도 층마다 한 번
  const ABILITY_RENEW = 100;
  function renewAbilities() {
    const at = Math.max(Dn.T.cursor, Dn.T.moveEnd) + 200;
    const team = [Dn.P(), ...Dn.D.mons.filter(a => a.ally && a.hp > 0)], foes = Dn.D.mons.filter(e => e.hp > 0 && !e.ally && !e.npc && Dn.seen(e));
    for (const c of [...team, ...foes]) {
      const A = abilityOf(c);
      if (A.disguise && c.disguiseBroken) { c.disguiseBroken = false; formCheck(c, at); Dn.abLog(c, L(`${Dn.nm(c)}의 탈이 다시 원래대로 돌아왔다!`, `${Dn.nm(c)}'s disguise is back to normal!`), at); }
      if (A.setWeather && weatherRaw() !== A.setWeather) setWeather(A.setWeather, c, at);
      if (A.setTerrain && CUR_TERRAIN !== A.setTerrain) setTerrain(A.setTerrain, c, at);
    }
  }
  // ── 괴짜(메타몽): 처음 마주친 상대로 변신 ──
  // 모습·타입·능력치(내 레벨 기준, TF_STAT_MUL배)·능력 변화·특성·기술(PP TF_PP)을 따라 한다. HP는 그대로, 다음 층에 들어설 때 원래대로
  // 변신 기술(144)도 같은 방식 (앞에 있는 포켓몬으로)
  function transformInto(c, t, at, byMove) {
    if (!c || c.tf || c.gim || !t || t.hp <= 0 || c.hp <= 0) return false;
    const look = looksOf(t), who = Dn.nm(c);
    c.tf = { moves: c.moves, types: c.types, ability: c.ability, fsp: c.fsp || null, stages: c.stages };
    if (c.baseAbility == null) c.baseAbility = c.ability;
    const hp = c.hp;
    c.fsp = look; recalc(c); c.hp = Math.min(hp, c.maxhp);
    c.types = t.types.slice(); c.ability = t.ability;
    c.stages = { ...(t.stages || {}) };
    c.moves = t.moves.map(m => ({ id: m.id, pp: TF_PP, max: TF_PP }));
    Sprites.load(look, c.shiny);
    if (c.player || Dn.seen(c)) {
      Dn.log(L(`${byMove ? '' : '[괴짜] '}${jo(who, '은')} ${jo(spName(look), '으로')} 변신했다!`, `${byMove ? '' : '[Imposter] '}${who} transformed into ${spName(look)}!`), at);
      Dn.D.fx.push({ kind: 'ring', x: c.x, y: c.y, at, dur: 600 * Dn.spd(), color: '#d6a6ff' });
    }
    return true;
  }
  function untransform(c) {
    if (!c || !c.tf) return;
    const o = c.tf; c.tf = null;
    const hp = c.hp;
    c.moves = o.moves; c.types = o.types; c.ability = o.ability; c.fsp = o.fsp; c.stages = o.stages || {};
    recalc(c); c.hp = Math.min(hp, c.maxhp);
  }
  // 위협: 처음 마주쳤을 때
  // 탐험대: 리더·동료 중 위협(위압감)을 가진 포켓몬이 있으면 그 능력을 한 번만 낮춘다 (여럿이어도 겹치지 않음, 리더 우선)
  // 적의 위협은 리더와 동료 모두에게
  function intimidateCheck() {
    const p = Dn.P(), at = Math.max(Dn.T.cursor, Dn.T.moveEnd, Dn.now());
    const team = [p, ...Dn.allies()], byStat = new Map();
    for (const m of team) { const st = abilityOf(m).intimidate; if (st && !byStat.has(st)) byStat.set(st, m); }
    for (const e of Dn.D.mons) {
      if (e.npc || e.ally || e.metPlayer || !Dn.seen(e)) continue;
      e.metPlayer = true;
      Progress.seen(e.sp);
      if (e.outlaw) setTimeout(Dn.floorMusic, 0);   // 수배범을 발견하면 수배범 곡
      if (e.shiny) { Sound.play('shiny', at); Dn.log(L(`✨ 색이 다른 ${jo(spName(e.sp), '이')} 나타났다!`, `✨ A shiny ${spName(e.sp)} appeared!`), at); Dn.setFace('Surprised', 2000); Dn.D.fx.push({ kind: 'ring', x: e.x, y: e.y, at, dur: 700, color: '#fff6a0' }); Game.noteShiny(e.sp); }
      for (const [st, m] of byStat) intimidate(m, e, st, at);
      const ea = abilityOf(e);
      // 괴짜: 이 층에서 처음 마주친 적으로. 등장 후 변신하는 보스가 있는 층에서는 보스가 변신할 때까지 기다렸다가 변신 후 모습으로 (bossTransform)
      const bossWait = Dn.D.boss && Dn.D.boss.introForm && Dn.D.boss.hp > 0;
      if (!bossWait) for (const m of team) if (abilityOf(m).imposter && !m.tf) transformInto(m, e, at);
      if (ea.imposter && !e.tf) transformInto(e, p, at);   // 적 메타몽: 리더로
      if (ea.intimidate) for (const m of team) intimidate(e, m, ea.intimidate, at);
      if (ea.setWeather) setWeather(ea.setWeather, e, at);
      if (ea.setTerrain) setTerrain(ea.setTerrain, e, at);
      if (ea.clearField) clearField(e, at);
    }
  }
  function intimidate(src, tgt, st, at) {
    if (defAbility(src, tgt).noIntimidate) { Dn.abLog(tgt, L(`${jo(Dn.nm(tgt), '은')} 위협에 넘어가지 않았다!`, `${Dn.nm(tgt)} wasn't intimidated!`), at); return; }
    Dn.abLog(src, L(`${jo(Dn.nm(tgt), '을')} 위협했다!`, `Intimidated ${Dn.nm(tgt)}!`), at);
    Dn.statChange(tgt, st, -1, at, src);
  }

  Object.assign(Dn, {
    abilityTick, setTerrain, clearField, setWeather, applyForecast, MORPEKO_TURNS, formCheck, shedFloor, floorStartAbility, ABILITY_RENEW, renewAbilities, transformInto, untransform,
    intimidateCheck, intimidate, devField,
  });
})(EX.dungeon);
