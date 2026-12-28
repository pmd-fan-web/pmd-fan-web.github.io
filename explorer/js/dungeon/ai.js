// 던전: 동료와 적의 행동
'use strict';

(Dn => {
  // ───────────────────────── 적 AI ─────────────────────────
  // 적이 노릴 상대: 보이는 탐험대(플레이어·동료) 중 가장 가까운 쪽. 아무도 안 보이면 플레이어 (기억해 둔 곳으로 간다)
  // 동료가 노릴 상대: 리더 근처에서 보이는 가장 가까운 적. 없으면 null (리더를 따라간다)
  function aiTarget(e) {
    if (e.ally) {
      const lead = Dn.P(), t = Dn.tacticOf(e);
      // 따라와: 리더나 동료(자기 포함) 가까이 온 적을 가까운 것부터 처리한 뒤 다시 따라간다
      const near = m => Dn.cheb(m, lead) <= 3 || Dn.allies().some(a => Dn.cheb(m, a) <= 2);
      const ok = {
        follow: m => Dn.cheb(m, e) <= ALLY_SIGHT && (near(m) || (m.hitParty != null && Dn.D.turn - m.hitParty <= 5)),   // 가까이 온 적 + 최근에 탐험대를 공격한 적 (멀리서 쏘는 적, 물러나는 리더를 쫓는 적)
        free: m => Dn.cheb(m, e) <= ALLY_SIGHT,
        wait: m => Dn.cheb(m, e) <= 1, quiet: m => Dn.cheb(m, e) <= 1,
        attack: m => Dn.cheb(m, e) <= ALLY_SIGHT_FAR,
        passive: m => m.provoked && Dn.cheb(m, e) <= ALLY_SIGHT,
      }[Dn.sm(e, 'quiet') && t !== 'passive' ? 'quiet' : t] || (() => false);
      const foes = Dn.D.mons.filter(m => !m.npc && !m.ally && m.hp > 0 && (!m.napping || t === 'attack') && ok(m) && Dn.losBody(e, m));
      if (t === 'attack') { const boss = foes.find(m => m.boss); if (boss) return { p: boss, sees: true }; }
      const aim = EX.systems.skillFx.aim(e);
      foes.sort((a, b) => Dn.cheb(a, e) - Dn.cheb(b, e) || aim(a, b));
      return foes.length ? { p: foes[0], sees: true } : null;
    }
    const p = Dn.P();
    let best = p.hp > 0 && Dn.seen(e) ? p : null;
    // 하드모드: 가까운 상대 중 HP가 적은 쪽을 노린다 (거리 + HP 비율 × 3)
    const key = m => Dn.cheb(m, e) + (Dn.smartFoes() ? 3 * m.hp / m.maxhp : 0);
    for (const a of Dn.allies()) {
      if (Dn.cheb(a, e) > ALLY_SIGHT || !Dn.losBody(e, a)) continue;
      if (!best || key(a) < key(best)) best = a;
    }
    return best ? { p: best, sees: true } : { p, sees: false };
  }
  const ALLY_SIGHT = 6, ALLY_SIGHT_FAR = 12;
  const ALLY_DETOUR = 4;   // 동료가 상대에게 가는 길이 직선거리보다 이만큼 넘게 길면 돌아가지 않는다
  // 이번 턴 행동 순서: 동료가 먼저 (리더에게 가까운 동료부터, 줄의 앞사람이 먼저 움직이게), 그다음 적
  function turnOrder() {
    const lead = Dn.P();
    // 줄 순서: 리더에게 가까운 순서지만, 지난 턴 순서를 크게 우선한다 (코너에서 뒷사람이 대각선으로 한 칸 가까워졌다고 앞뒤가 바뀌며 서로 자리를 바꾸지 않게)
    // 뒷사람이 앞사람보다 (줄에서 떨어진 칸 수 + 1)칸 넘게 리더에게 가까워야 순서가 바뀐다
    const prevOrder = (Dn.D.allyOrder || []).filter(m => m.hp > 0);
    const rank = m => { const i = prevOrder.indexOf(m); return i < 0 ? prevOrder.length + Dn.run.party.indexOf(m) : i; };
    Dn.D.allyOrder = Dn.allies().sort((a, b) => (Dn.cheb(a, lead) + rank(a) * 1.5) - (Dn.cheb(b, lead) + rank(b) * 1.5) || Dn.run.party.indexOf(a) - Dn.run.party.indexOf(b));
    return [...Dn.D.allyOrder, ...Dn.D.mons.filter(m => !m.ally)];
  }
  // 리더와 자리를 바꾼 동료는 리더 바로 뒤라서 줄의 맨 앞이 된다 (막다른 길에서 되돌아 나올 때 줄이 거꾸로 서도록. 아니면 뒤에 남은 동료가 이 동료와 또 자리를 바꿔 한 칸 벌어진다)
  function lineFirst(a) { Dn.D.allyOrder = [a, ...(Dn.D.allyOrder || []).filter(m => m !== a)]; }
  // 이번 턴에 움직인 자리 (뒤따르는 동료가 그 자리로 들어간다)
  function markMoved(c, fx, fy) {
    c.trail = { x: fx, y: fy, turn: Dn.D.turn };
    if (c.ally && c.hp > 0) {   // 동료도 함정을 밟는다 (리더처럼 모르는 함정·발견한 함정 확률)
      const tr = Dn.trapAt(c.x, c.y);
      if (tr && !seeTrap(tr, c) && (TRAP_ALWAYS.includes(tr.kind) || Math.random() < (Dn.D.rule === 'trap' ? (tr.seen ? 0.8 : 1) : tr.seen ? TRAP_RATE.seen : TRAP_RATE.hidden))) Dn.triggerTrap(tr, 0, c);
    }
  }
  // 함정 꿰뚫기: 숨은 함정을 밟으면 작동하지 않고 드러난다
  function seeTrap(tr, c) {
    if (tr.seen || !Dn.sm(c, 'seer')) return false;
    tr.seen = true; Dn.log(L(`[${Dn.SK.name(Dn.SK.get('trapSeer'))}] ${jo(TRAPS[tr.kind].n, '을')} 알아챘다!`, `[${Dn.SK.name(Dn.SK.get('trapSeer'))}] Spotted a ${TRAPS[tr.kind].n}!`), Dn.T.base + 60);
    return true;
  }
  // 여기서 도망쳐 (v1.02): 보이는 적에게서 가장 멀어지는 칸으로 (같으면 리더 쪽). 적이 없으면 리더를 따라온다
  function fleeStep(a) {
    if (a.charging) a.charging = null;
    const foes = Dn.D.mons.filter(m => !m.npc && !m.ally && m.hp > 0 && Dn.cheb(m, a) <= ALLY_SIGHT && Dn.losBody(a, m));
    if (!foes.length) { followLeader(a); return; }
    const lead = Dn.P(), score = (x, y) => Math.min(...foes.map(m => Math.max(Math.abs(m.x - x), Math.abs(m.y - y)))) * 10 - Math.max(Math.abs(lead.x - x), Math.abs(lead.y - y));
    let best = null, bs = score(a.x, a.y);
    for (let d = 0; d < 8; d++) { const [dx, dy] = DIRS[d]; if (!Dn.canStep(a, dx, dy)) continue; const s = score(a.x + dx, a.y + dy); if (s > bs) { bs = s; best = [dx, dy]; } }
    if (!best) return;
    const fx = a.x, fy = a.y; a.x += best[0]; a.y += best[1]; a.dir = dirIndex(best[0], best[1]); Dn.schedMove(a, fx, fy); markMoved(a, fx, fy);
  }
  // 동료가 싸울 상대가 없으면 앞사람을 따라간다: 리더 → 동료1 → 동료2 … 줄지어 (한 칸이라도 벌어졌으면 한 턴에 두 칸까지 가서 따라붙는다)
  function followLeader(a) {
    if (a.swapped === Dn.D.turn) return;   // 방금 리더와 자리를 바꿨다
    const tc = Dn.tacticOf(a);
    if (tc === 'wait') return;   // 여기서 기다려
    const order = (Dn.D.allyOrder || Dn.allies()).filter(m => m.hp > 0 && Dn.D.mons.includes(m));
    const k = order.indexOf(a), prev = k > 0 ? order[k - 1] : Dn.P();
    const free = tc === 'free' || tc === 'attack', fx = a.x, fy = a.y;
    const d = Dn.cheb(a, prev);
    if (free && d <= 3) return;   // 각자 행동: 너무 멀어지지만 않게
    // 앞사람이 이번 턴에 비운 칸으로 바로 들어간다
    const tr = prev.trail;
    if (!free && !a.big && tr && tr.turn === Dn.D.turn && Dn.cheb(a, tr) === 1 && !Dn.creatureAt(tr.x, tr.y) && Dn.diagOK(a.x, a.y, tr.x - a.x, tr.y - a.y) && !Dn.D.traps.some(t => t.seen && t.x === tr.x && t.y === tr.y)) {   // 발견한 함정은 밟지 않는다 (v1.06)
      const mx = tr.x - a.x, my = tr.y - a.y;
      a.x = tr.x; a.y = tr.y; a.dir = dirIndex(mx, my);
      Dn.schedMove(a, fx, fy); markMoved(a, fx, fy); return;
    }
    if (d <= 1) return;
    for (let step = d > 2 ? 2 : 1; step > 0; step--) {
      if (Dn.cheb(a, prev) <= 1) break;
      const near = (x, y) => Dn.cheb({ x, y, big: a.big }, prev) === 1;
      const path = Dn.bfs(a.x, a.y, near, { blockMons: true, self: a, avoidTraps: true }) || Dn.bfs(a.x, a.y, near, { self: a, avoidTraps: true }) || Dn.bfs(a.x, a.y, near, { self: a });   // 발견한 함정은 돌아가고, 막혀 있으면 다른 포켓몬을 무시하고 길을 찾는다 (함정을 피할 길이 없으면 그냥 지나간다)
      if (!path) break;
      const mx = path.fx - a.x, my = path.fy - a.y;
      const b = Dn.creatureAt(a.x + mx, a.y + my);
      if (b && b !== a && !a.big && !b.big && b.ally && b.swapped !== Dn.D.turn && Dn.diagOK(a.x, a.y, mx, my) && Dn.passable(b, a.x, a.y)) {   // 길을 막은 동료와 자리를 바꾼다 (막다른 길에서 되돌아갈 때). 그 동료가 내 자리(물·용암)에 설 수 있을 때만
        b.x = a.x; b.y = a.y; Dn.schedMove(b, a.x + mx, a.y + my); b.swapped = Dn.D.turn;
        a.x += mx; a.y += my; a.dir = dirIndex(mx, my);
        continue;
      }
      if (!Dn.canStep(a, mx, my)) break;
      a.x += mx; a.y += my; a.dir = dirIndex(mx, my);
    }
    if (a.x !== fx || a.y !== fy) { Dn.schedMove(a, fx, fy); markMoved(a, fx, fy); }
  }

  // ── 동료의 보조 기술: 회복(생명의물방울·HP회복 등), 능력 올리기(코칭·칼춤 등), 리플렉터·빛의장막 ──
  // 회복은 HP가 낮을 때 꼭, 능력 올리기·벽은 싸우는 중에 (보스전이면 더 자주, 더 높게까지). 쓸 게 없으면 null
  // 날씨가 탐험대(곁에 있는 같은 편)에게 얼마나 좋은지: 강해지는 공격 기술·날씨 특성·모래바람/설경에 강한 타입은 +, 약해지거나 다치면 −
  const WX_UP = { sun: 10, rain: 11 }, WX_DOWN = { sun: 11, rain: 10 };
  function wxValue(w, team) {
    let v = 0;
    for (const m of team) {
      const A = abilityOf(m), atk = m.moves.map(x => DATA.moves[x.id]).filter(x => x && x.c !== 1 && x.p > 0);
      if ((A.wx && A.wx.w === w) || A.setWeather === w) v += 2;
      if (WX_UP[w] && atk.some(x => x.t === WX_UP[w])) v += 1;
      if (WX_DOWN[w] && atk.some(x => x.t === WX_DOWN[w])) v -= 1;
      if (w === 'sand') v += m.types.some(t => t === 5 || t === 6 || t === 9) || A.chipImmune ? (m.types.includes(6) ? 1 : 0) : -1;
      if (w === 'snow') v += m.types.includes(15) ? 1 : -0.5;
    }
    return v;
  }
  // 지원 위주 동료 (v0.93): 동료마다 켜는 역할. 캐릭터 기록(roster)에 남아 다음 탐험에도 이어진다
  //  벽은 끊기기 전에 다시 깔고, 능력 올리기는 +6까지 확률 없이, 회복은 HP 60%부터, 날씨는 유리하면 바로
  const isSupport = a => !!(a && a.ally && Dn.monOf(a)?.support);
  const supportMoveOf = m => m && m.c === 1 && m.r === 's' && (m.h > 0 || (MOVE_RULES[m.id] || {}).setWx || (MOVE_RULES[m.id] || {}).setTerrain || (MOVE_RULES[m.id] || {}).screen || (m.sc && m.sc.some(([, ch]) => ch > 0) && !m.ss));
  const hasSupportMove = a => a.moves.some(mv => supportMoveOf({ ...DATA.moves[mv.id], id: mv.id }));
  function allySupport(e, foe) {
    const sup = isSupport(e);
    const boss = !!(foe && foe.boss) || !!(Dn.D.boss && Dn.D.boss.hp > 0 && Dn.seen(Dn.D.boss));
    const team = [Dn.P(), ...Dn.allies()].filter(m => m.hp > 0 && Dn.cheb(m, e) <= TEAM_RANGE && Dn.losBody(e, m));
    const moves = e.moves.map((m, i) => ({ m: DATA.moves[m.id], i, id: m.id, pp: m.pp })).filter(o => o.pp > 0 && !Dn.moveOff(e, o.id) && o.m && o.m.c === 1 && o.m.r === 's' && !(e.tauntT));
    let best = null;
    for (const o of moves) {
      const R = MOVE_RULES[o.id] || {}, who = R.team ? team : R.allyHeal ? team.filter(m => m !== e) : [e];   // 치유파동: 자신 말고 같은 편
      let s = 0;
      if (o.m.h > 0) {   // 회복: 가장 다친 대상 기준
        const low = Math.min(...who.map(m => m.hp / m.maxhp));
        if (low < 0.35) s = 100; else if (low < (boss || sup ? 0.6 : 0.5)) s = sup ? 90 : 60;
      } else if (R.setWx) {   // 날씨: 싸우는 중이고, 지금 날씨보다 탐험대에 확실히 좋으면 (전용 날씨가 버티고 있으면 안 바뀌니 쓰지 않는다)
        const cur = wxBase(Dn.D.weather), lock = Dn.D.wxLock && Dn.D.wxLock.hp > 0 && !Dn.D.wxLock.dead;
        if (foe && !lock && cur !== R.setWx) {
          const gain = wxValue(R.setWx, team) - (cur ? wxValue(cur, team) : 0);
          if (wxValue(R.setWx, team) > 0 && gain >= 1) s = sup ? 80 : Math.min(boss ? 80 : 60, (boss ? 45 : 30) + gain * 10);
        }
      } else if (R.setTerrain) {   // 필드: 싸우는 중이고 아직 아니면, 그 타입 공격 기술을 가진 같은 편이 있으면 (미스트필드는 상태이상을 막으니 늘)
        const T = TERRAINS[R.setTerrain];
        // 필드는 모두에게 걸리니 같은 편 전체를 본다 (v1.04 보강: 자기만 봐서, 공격 기술이 없는 브리무음은 사이코필드를 끝내 쓰지 않았다)
        const useful = R.setTerrain === 'misty' || team.some(m => m.moves.some(x => DATA.moves[x.id] && DATA.moves[x.id].p > 0 && DATA.moves[x.id].t === T.type));
        const allyField = Dn.D.terrain && Dn.D.terrain !== R.setTerrain && Dn.D.terrainParty && Dn.D.terrainT > TERRAIN_TURNS / 3;   // 같은 편이 깐 다른 필드는 끝나 갈 때까지 덮어쓰지 않는다 (마휘핑·브리무음이 번갈아 바꾸지 않게)
        if (foe && !allyField && (Dn.D.terrain !== R.setTerrain || Dn.D.terrainT <= TERRAIN_TURNS / 3) && useful) s = sup ? 90 : boss ? 65 : 45;   // 끝나 가면 다시 깐다. 모두에게 걸리니 능력 올리기보다 먼저 (v1.03: 지원 위주 포켓몬이 랭크업을 다 쌓은 뒤에야 깔던 문제)
      } else if (R.screen) {   // 벽: 싸우는 중이고 아직 없으면 (오로라베일은 설경일 때만)
        if (foe && (!R.needWx || weatherNow() === R.needWx) && who.some(m => Dn.screenKeys(R).some(k => (m[k] || 0) <= (sup ? 2 : 0)))) s = sup ? 85 : boss ? 50 : 15;   // 지원 위주: 2턴 남으면 미리 다시
      } else if (o.m.sc && o.m.sc.some(([, ch]) => ch > 0) && !o.m.ss) {   // 능력 올리기: 아직 덜 오른 대상이 있으면
        // 얼마나 오르는지와 쓸모 (v0.102 보강): 그 포켓몬이 쓰는 공격 쪽(물리면 공격, 특수면 특수공격)이 오르면 더 높게.
        //  예전에는 오를 대상 수만 세어서 아로마미스트와 데코레이션이 같은 점수였고, 먼저 있는 아로마미스트만 썼다
        const cap = sup ? EX.data.balance.supportStage : boss ? 4 : Dn.AI_STAGE_LIMIT;
        const uses = (m, c) => m.moves.some(x => DATA.moves[x.id] && DATA.moves[x.id].p > 0 && DATA.moves[x.id].c === c);
        let val = 0;
        for (const m of who) for (const [st, ch] of o.m.sc) {
          const g = ch > 0 ? Math.min(ch, cap - (m.stages[st] || 0)) : 0; if (g <= 0) continue;
          val += g * (st === 2 ? (uses(m, 2) ? 1.5 : 0.3) : st === 4 ? (uses(m, 3) ? 1.5 : 0.3) : 1);
        }
        if (foe && val > 0) s = Math.min(95, sup ? 65 + val * 3 : (boss ? 35 : 8) + val * 3);
      }
      if (s && (!best || s > best.s)) best = { ...o, s };
    }
    if (!best) return null;
    // 급한 회복은 늘, 나머지는 확률로 (매 턴 쓰지 않게). 지원 위주는 할 일이 있으면 늘
    return sup || best.s >= 100 || Math.random() < best.s / 100 ? best : null;
  }

  // 쫓아가거나 돌아다닌다
  function stepToGoal(e) {
    let goal = e.target;
    if (goal && goal.x === e.x && goal.y === e.y) { e.target = null; goal = null; }
    if (!goal) {
      if (!e.wander || Dn.cheb(e, e.wander) <= (e.big ? 1 : 0) || Math.random() < 0.02) {
        const R = pick(Dn.D.rooms); e.wander = { x: rint(R.x, R.x + R.w - 1), y: rint(R.y, R.y + R.h - 1) };
      }
      goal = e.wander;
    }
    const goalAt = (x, y) => Dn.cheb({ x, y, big: e.big }, goal) <= (e.big ? 1 : 0);   // 큰 포켓몬은 붙기만 하면 된다
    const path = (e.ally && Dn.bfs(e.x, e.y, goalAt, { blockMons: true, self: e, max: 900, avoidTraps: true })) || Dn.bfs(e.x, e.y, goalAt, { blockMons: true, self: e, max: 900 });   // 동료는 발견한 함정을 돌아간다
    let sx, sy;
    if (path) { sx = path.fx - e.x; sy = path.fy - e.y; }
    else { sx = Math.sign(goal.x - e.x); sy = Math.sign(goal.y - e.y); }
    const d0 = Dn.confuse(e, dirIndex(sx, sy));
    if (d0 < 0) return;
    let [mx, my] = DIRS[d0];
    if (!Dn.canStep(e, mx, my)) {
      // 막혔으면 비슷한 방향 시도
      const alts = [d0 + 1, d0 - 1].map(d => (d + 8) % 8).filter(d => Dn.canStep(e, DIRS[d][0], DIRS[d][1]));
      if (!alts.length) { if (!path) e.wander = null; return; }
      [mx, my] = DIRS[pick(alts)];
    }
    const fx = e.x, fy = e.y;
    e.x += mx; e.y += my; e.dir = dirIndex(mx, my);
    Dn.schedMove(e, fx, fy);
    if (e.ally) markMoved(e, fx, fy); else enemyPickup(e);
  }
  // 공격할 수 있으면 공격하고, 아니면 걷는다
  function attackOrStep(e, p, dx, dy, sees, usable, worthUsing, nerve, dist) {
    // 동료는 상대에게 가장 효과적인 공격을 고른다 (면역·흡수되는 기술은 쓰지 않는다). 적은 지금처럼 무작위
    const score = o => moveScore(e, p, o.m) * (MOVE_RULES[o.id]?.pierce && (dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy)) ? pierceN(e, dirIndex(dx, dy)) : 1);   // 관통기: 한 줄의 적 수만큼
    const best = list => list.map(o => ({ o, s: score(o) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s)[0]?.o;
    if ((e.ally || Dn.smartFoes()) && sees && Dn.touching(e, p)) {
      const dir = Dn.confuse(e, dirIndex(dx, dy));
      const status = usable.filter(o => o.m.c === 1 && worthUsing(e, p, o.m));
      if (status.length && Math.random() < 0.15 * nerve) { Dn.useMove(e, pick(status).i, dir); return; }
      const atk = best(usable.filter(o => o.m.c !== 1 && o.m.r !== 's'));
      Dn.useMove(e, atk && (Dn.sm(e, 'movesOnly') ? score(atk) > 0 : score(atk) > moveScore(e, p, NORMAL_ATTACK)) ? atk.i : -1, dir);
      return;
    }
    if (sees && Dn.touching(e, p)) {
      const dir = Dn.confuse(e, dirIndex(dx, dy));
      const opts = usable.filter(o => worthUsing(e, p, o.m));
      if (opts.length && Math.random() < 0.4 * nerve) Dn.useMove(e, pick(opts).i, dir);
      else Dn.useMove(e, -1, dir);
      return;
    }
    // 동료: 상대 옆까지 갈 길이 다른 동료에게 막혔거나 한참 돌아가야 하면 (좁은 통로에 동료가 줄지어 있을 때) '막힘'
    // 막혔으면 원거리·범위 기술을 아끼지 않고 쓰고, 쓸 게 없으면 멀리 돌아가지 않고 줄을 지킨다
    let stuck = false;
    if (e.ally && sees && dist > 1) {
      const near = Dn.bfs(e.x, e.y, (x, y) => Dn.cheb({ x, y, big: e.big }, p) <= 1, { blockMons: true, self: e, max: 400 });
      stuck = !near || near.len > dist + ALLY_DETOUR;
    }
    if (sees && !e.moveOnly && Dn.BD.inLine(dx, dy, PROJ_RANGE)) {
      const proj = usable.filter(o => o.m.c !== 1 && (o.m.r === 'p' || (o.m.r === 'f' && !e.big && (MOVE_RULES[o.id] || {}).reach >= dist)));
      const pc = e.ally || Dn.smartFoes() ? best(proj) : pick(proj);
      const rate = e.ally ? (stuck ? 1 : 0.6) : Dn.smartFoes() ? 0.8 : 0.45;
      if (pc && Math.random() < rate * nerve && (lineClear(e, dirIndex(dx, dy), dist) || MOVE_RULES[pc.id]?.pierce)) { Dn.useMove(e, pc.i, dirIndex(dx, dy)); return; }
    }
    if (sees && !e.moveOnly && Dn.BD.around(dx, dy)) {
      const area = usable.filter(o => o.m.r === 'r' && o.m.c !== 1);
      const ac = e.ally || Dn.smartFoes() ? best(area) : pick(area);
      if (ac && Math.random() < (stuck ? 1 : 0.25) * nerve && Dn.losBody(e, p)) { Dn.useMove(e, ac.i, dirIndex(dx, dy) || 0); return; }
    }
    if (e.ally && Dn.tacticOf(e) === 'wait') return;   // 기다리는 동료는 쫓아가지 않는다
    if (stuck) { followLeader(e); return; }   // 막힌 동료: 다른 길로 크게 돌지 않고 줄을 지킨다
    stepToGoal(e);
  }
  // 능력 변화 기술은 이미 충분히 바뀌었으면 쓰지 않는다 (작아지기·칼춤을 끝없이 쌓거나 상대 능력을 계속 깎지 않게)
  const worthUsing = (e, p, m) => {
    const R = MOVE_RULES[m.id] || {};   // 새 변화 기술: 소용없을 때는 쓰지 않는다
    if (R.effect) return Dn.effectWorth(R.effect, e, p);
    if (R.rest) return e.hp < e.maxhp * 0.5 || !!e.status;
    if (R.allyHeal) return [Dn.D.player, ...Dn.D.mons].some(c => c && c !== e && c.hp > 0 && c.hp < c.maxhp * 0.7 && !c.npc && !Dn.hostileTo(e, c) && Dn.cheb(c, e) <= TEAM_RANGE);   // 치유파동: 다친 같은 편이 곁에 있을 때만
    if (R.setWx) return weatherNow() !== R.setWx;
    if (R.setTerrain) return Dn.D.terrain !== R.setTerrain || Dn.D.terrainT <= TERRAIN_TURNS / 3;
    if (R.screen) return (!R.needWx || weatherNow() === R.needWx) && Dn.screenKeys(R).some(k => !e[k]);
    if (R.seed) return !p.seeded && !p.types.includes(12);
    if (R.taunt) return !p.tauntT;
    if (R.transform) return !e.tf;
    if (R.sketch) return false;   // 스케치는 리더가 직접
    if (R.yawn) return !p.status && !p.yawnT;
    if (R.protect) return !e.protectPrev;
    if (m.c === 1 && m.ail) { const k = AILMENT_MAP[m.ail]; return !p.status && !(k === 'slp' && p.noSleep) && !p.types.some(t => ((EX.data.statuses[k] || {}).noTypes || []).includes(t)); }   // 상태 이상 기술: 이미 걸렸거나 안 통하는 상대에게는 쓰지 않는다
    if (m.c !== 1 || !(m.sc || m.scMul)) return true;
    const self = m.r === 's' || m.ss;
    if (!self) return EX.systems.change.canLower(m, p, Dn.AI_STAGE_LIMIT);
    return m.sc.some(([st, ch]) => ch > 0 && (e.stages[st] || 0) < Dn.AI_STAGE_LIMIT);
  };
  function enemyAct(e) {
    if (e.skipTurn) { e.skipTurn--; return; }
    if (e.hp <= 0 || e.npc) return;
    e.protectPrev = e.protecting; e.protecting = false;
    if (e.napping && [Dn.P(), ...Dn.allies()].some(m => Dn.cheb(m, e) <= 1) && Math.random() < Dn.NAP_WAKE) Dn.wakeNap(e, Math.max(Dn.T.cursor, Dn.T.moveEnd), true);
    if (e.napping) return;
    if (!Dn.canAct(e)) return;
    if (e.moveOnly && (e.charging || e.rampage)) return;
    if (e.gimOrder && !e.moveOnly && Dn.orderedShot(e)) return;   // 시킨 Z기술
    if (e.ally && Dn.tacticOf(e) === 'flee') { fleeStep(e); return; }   // 여기서 도망쳐: 싸우지 않는다
    if (e.ally && !e.moveOnly && !e.charging && !e.rampage && Dn.allyUseHeld(e)) return;   // 도구 쓰기 (IQ 스킬)
    const tg = aiTarget(e);
    if (!tg) {
      if (e.charging || e.rampage) { if (e.rampage) { if (!Dn.rampageStep(e)) return; } else Dn.useMove(e, e.charging.slot, e.dir, { release: true, free: true }); return; }
      const sup = e.ally && !e.moveOnly && allySupport(e, null);   // 싸움이 없을 때도 다친 같은 편은 회복
      if (sup) { Dn.useMove(e, sup.i, e.dir); return; }
      followLeader(e); return;
    }
    const p = tg.p;
    if (!e.moveOnly && tg.sees) {   // 배틀 기믹: 보스는 HP 가 줄면 한 번, 동료는 게이지가 차면
      if (e.boss ? Dn.GM.bossWants(e, Dn.gimGame) : e.ally && !e.gimOrder && !Game.save.settings.noAllyGimmick && Dn.GM.allyWants(e, Dn.hostilesVisible(), Dn.teamNow(), Dn.gimGame)) { if (Dn.gimStart(e) === 'acted') return; }
    }
    if (e.charging) {
      const [ddx, ddy] = Dn.BD.vec(e, p);
      const aligned = ddx === 0 || ddy === 0 || Math.abs(ddx) === Math.abs(ddy);
      Dn.useMove(e, e.charging.slot, aligned && (ddx || ddy) ? dirIndex(ddx, ddy) : e.dir, { release: true, free: true });
      return;
    }
    if (e.rampage && Dn.rampageStep(e)) return;
    const nerve = abilityOf(p).unnerve ? 0.5 : 1;
    const sees = tg.sees && p.hp > 0;
    if (sees) e.target = Dn.BD.near(p, e);
    if (e.thief) e.target = { x: Dn.P().x, y: Dn.P().y };   // 화난 켈리몬: 어디 있든 쫓아온다
    const [dx, dy] = Dn.BD.vec(e, p), dist = Math.max(Math.abs(dx), Math.abs(dy));
    const usable = e.moves.map((m, i) => ({ m: Dn.liveMove(e, m.id), i, pp: m.pp, id: m.id })).filter(o => o.pp > 0 && !Dn.moveOff(e, o.id) && !selfKOBlocked(e, o.id) && !repeatBlocked(e, o.id, Dn.D.turn) && !((e.tauntT || e.big) && o.m.c === 1));   // 다이맥스한 동안 변화 기술은 다이월이 되므로 쓰지 않는다
    if (e.moveOnly && sees && dist <= 1) return;   // 화난 켈리몬의 두 번째 이동: 붙었으면 멈춘다 (공격은 한 턴에 한 번)
    if (!e.ally && e.item && !e.moveOnly && Dn.foeUseItem(e, p, sees)) return;
    if (e.ally && !e.big && !e.moveOnly && sees && dist <= 6) { const sup = allySupport(e, p); if (sup) { Dn.useMove(e, sup.i, e.dir); return; } }   // 동료: 회복·능력 올리기·벽
    // 적의 날씨·필드 기술 (v0.101): 예전에는 붙어 있을 때 다른 변화 기술과 섞여 가끔만 썼다. 상대가 보이면 떨어져 있어도, 자기에게 득이 될 때 쓴다
    if (!e.ally && !e.moveOnly && sees && dist <= 5) {
      const lock = Dn.D.wxLock && Dn.D.wxLock.hp > 0 && !Dn.D.wxLock.dead;
      const fx = usable.filter(o => {
        const R = MOVE_RULES[o.id] || {};
        if (R.setWx) return !lock && worthUsing(e, p, o.m) && wxValue(R.setWx, [e]) > 0;
        if (R.setTerrain) return worthUsing(e, p, o.m) && (R.setTerrain === 'misty' || e.moves.some(x => DATA.moves[x.id] && DATA.moves[x.id].p > 0 && DATA.moves[x.id].t === TERRAINS[R.setTerrain].type));
        return false;
      });
      if (fx.length && Math.random() < (e.boss ? 0.5 : 0.3) * nerve) { Dn.useMove(e, pick(fx).i, e.dir); return; }
    }
    // 상태 이상 기술 (최면술·다크홀·전기자석파·맹독 등): 아직 상태 이상이 아닌 상대가 닿는 곳에 있으면 먼저 건다 (보스에게는 동료가 더 자주)
    if (sees && !e.moveOnly && !p.status) {
      const reach = o => o.m.r === 'f' ? Dn.touching(e, p)
        : o.m.r === 'p' ? Dn.BD.inLine(dx, dy, PROJ_RANGE) && lineClear(e, dirIndex(dx, dy), dist)
        : o.m.r === 'r' ? Dn.BD.around(dx, dy) && Dn.losBody(e, p) : false;
      const dis = usable.filter(o => o.m.c === 1 && o.m.ail && worthUsing(e, p, o.m) && reach(o));
      const rate = e.ally ? (p.boss ? 0.5 : 0.3) : Dn.smartFoes() || e.boss ? 0.35 : 0.2;
      if (dis.length && Math.random() < rate * nerve) { const o = pick(dis); Dn.useMove(e, o.i, o.m.r === 'r' ? e.dir : Dn.confuse(e, dirIndex(dx, dy))); return; }
    }
    attackOrStep(e, p, dx, dy, sees, usable, worthUsing, nerve, dist);
  }
  // 적이 밟은 아이템을 줍는다 (하나까지)
  function enemyPickup(e) {
    if (e.item || e.boss) return;
    const it = Dn.itemAt(e.x, e.y);
    if (!it || it.money || it.id === 'quest' || it.price || !ITEMS[it.id]) return;
    if (it.n > 1) it.n--; else Dn.D.items = Dn.D.items.filter(i => i !== it);
    e.item = it.id;
    if (Dn.seen(e)) Dn.log(L(`${jo(Dn.nm(e), '은')} ${jo(ITEMS[it.id].n, '을')} 주웠다!`, `${Dn.nm(e)} picked up ${ITEMS[it.id].n}!`), Dn.T.moveEnd || Dn.T.base);
  }
  // 관통 기술이 이 방향으로 맞힐 적 수 (AI 점수용, 최소 1)
  function pierceN(c, dir) { return Math.max(1, Dn.projectilePath(c, dir, true).targets.length); }
  // 직선 기술·던지기가 닿는지 (벽 모서리는 지나간다)
  function lineClear(c, dir, dist) {
    if (c.big) return Dn.projectilePath(c, dir).targets.length > 0;
    let x = c.x, y = c.y;
    for (let i = 1; i < dist; i++) {
      x += DIRS[dir][0]; y += DIRS[dir][1];
      const b = Dn.creatureAt(x, y);
      if (!Dn.openAt(x, y) || (b && !(Dn.party(c) && Dn.party(b)))) return false;
    }
    return true;
  }

  Object.assign(Dn, { turnOrder, lineFirst, markMoved, seeTrap, isSupport, hasSupportMove, enemyAct, lineClear });
})(EX.dungeon);
