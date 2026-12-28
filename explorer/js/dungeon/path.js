// 던전: 시야, 걸을 수 있는 칸, 길찾기, 기술이 닿는 칸
'use strict';

(Dn => {
  // ───────────────────────── 시야 ─────────────────────────
  function los(x0, y0, x1, y1) {
    let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
    let x = x0, y = y0;
    while (!(x === x1 && y === y1)) {
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
      if (x === x1 && y === y1) return true;
      if (!Dn.openAt(x, y)) return false;
    }
    return true;
  }
  // 시야: 리더와 동료가 보는 곳을 합친다 (있는 방 전체 + 주변 몇 칸)
  function computeVis() {
    Dn.D.visible.fill(0);
    const rs = new Set();
    const viewers = [Dn.P(), ...(Dn.D.mons || []).filter(m => m.ally && m.hp > 0)];
    for (const v of viewers) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!Dn.inb(v.x + dx, v.y + dy)) continue;
        const r = Dn.D.room[Dn.idx(v.x + dx, v.y + dy)];
        if (r >= 0 && (dx === 0 || dy === 0 || Dn.openAt(v.x + dx, v.y) || Dn.openAt(v.x, v.y + dy))) rs.add(r);
      }
      const vr = (abilityOf(v).illuminate ? 3 : 2) + Dn.sm(v, 'sight') - (weatherNow() === 'fog' ? 1 : 0);   // 넓은 시야(재능)만큼 넓다
      for (let dy = -vr; dy <= vr; dy++) for (let dx = -vr; dx <= vr; dx++) {
        const x = v.x + dx, y = v.y + dy;
        if (Dn.inb(x, y) && los(v.x, v.y, x, y)) Dn.D.visible[Dn.idx(x, y)] = 1;
      }
    }
    for (const r of rs) {
      const R = Dn.D.rooms[r];
      for (let y = R.y - 1; y <= R.y + R.h; y++) for (let x = R.x - 1; x <= R.x + R.w; x++) if (Dn.inb(x, y)) Dn.D.visible[Dn.idx(x, y)] = 1;
    }
    for (let i = 0; i < Dn.D.visible.length; i++) if (Dn.D.visible[i]) Dn.D.explored[i] = 1;
    if (Dn.D.mons) Dn.intimidateCheck();
  }
  // 큰 포켓몬의 앞면에 닿은 상대 (가운데 줄부터)
  function frontFoes(c, dir) {
    const [dx, dy] = DIRS[dir], out = [];
    for (const [x, y] of Dn.BD.front(c, dx, dy)) { const t = Dn.creatureAt(x + dx, y + dy); if (t && Dn.hostileTo(c, t) && Dn.diagOK(x, y, dx, dy) && !out.includes(t)) out.push(t); }
    return out;
  }
  // 큰 몸이 벽 모서리를 끼고 대각선으로 가지 못하게: 가로로만, 세로로만 간 자리도 벽에 닿지 않아야 한다
  function bigDiagOK(c, dx, dy) { const open = (_, tx, ty) => Dn.openAt(tx, ty); return !(dx && dy) || (Dn.BD.fits(c, c.x + dx, c.y, open) && Dn.BD.fits(c, c.x, c.y + dy, open)); }
  function canStep(c, dx, dy) {
    const x = c.x + dx, y = c.y + dy;
    if (c.big) return !(c.boundT > 0) && Dn.BD.fits(c, x, y, Dn.passable) && bigDiagOK(c, dx, dy) && !Dn.BD.overlaps(c, x, y, Dn.everyone()).length;
    if (c.boundT > 0) return false;   // 김밥말이·회오리불꽃 등에 갇혀 있으면 걷지 못한다 (공격은 된다)
    if (c.ally && Dn.sm(c, 'wary') && Dn.D.traps.some(t => t.seen && t.x === x && t.y === y)) return false;
    return Dn.passable(c, x, y) && Dn.diagOK(c.x, c.y, dx, dy) && !Dn.creatureAt(x, y);
  }
  function bfs(sx, sy, isGoal, opts = {}) {
    const N = Dn.D.w * Dn.D.h, prev = new Int32Array(N).fill(-1);
    const start = Dn.idx(sx, sy); prev[start] = start;
    const body = opts.self && opts.self.big ? opts.self : null, all = body && opts.blockMons ? Dn.everyone().filter(c => !(opts.passAllies && c.ally) && (opts.seenOnly ? Dn.seen(c) : true)) : null;   // 큰 포켓몬: 몸이 다 들어가는 곳만
    const walker = opts.self && !opts.self.player ? opts.self : null;   // 적·동료는 자기가 들어갈 수 있는 웅덩이도 지나간다 (리더의 자동 이동은 바닥만)
    const q = [start];
    for (let qi = 0; qi < q.length; qi++) {
      const cur = q[qi], x = cur % Dn.D.w, y = (cur / Dn.D.w) | 0;
      if (cur !== start && isGoal(x, y)) {
        let s = cur, len = 0;
        while (prev[s] !== start) { s = prev[s]; len++; }
        return { x, y, fx: s % Dn.D.w, fy: (s / Dn.D.w) | 0, len: len + 1 };
      }
      if (opts.max && qi > opts.max) break;
      for (const d of cur === start && opts.straight ? Dn.straightOrder(opts.straight.dir) : Dn.DIR_ORDER) {
        const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
        if (walker ? !Dn.passable(walker, nx, ny) : !Dn.floorAt(nx, ny)) continue;
        const ni = Dn.idx(nx, ny);
        if (prev[ni] !== -1) continue;
        if (body && (!Dn.BD.fits(body, nx, ny, Dn.passable) || (all && Dn.BD.overlaps(body, nx, ny, all).length))) continue;
        if (opts.known && !Dn.D.explored[ni]) continue;
        if (!Dn.diagOK(x, y, DIRS[d][0], DIRS[d][1])) continue;
        if (opts.avoid && !isGoal(nx, ny) && opts.avoid(nx, ny)) continue;
        if (opts.avoidTraps && !isGoal(nx, ny) && Dn.D.traps.some(t => t.seen && t.x === nx && t.y === ny)) continue;
        if (!body && opts.blockMons && !isGoal(nx, ny)) { const c = Dn.creatureAt(nx, ny); if (c && c !== opts.self && !(opts.passAllies && c.ally) && (opts.seenOnly ? Dn.seen(c) : true)) continue; }
        prev[ni] = cur; q.push(ni);
      }
    }
    return null;
  }
  // 실제 타격과 자동 전투 점수에 같은 범위 판정을 쓴다.
  function areaTargets(user) {
    return [Dn.D.player, ...Dn.D.mons].filter(t => t && t.hp > 0 && Dn.hostileTo(user, t) && Dn.BD.around(...Dn.BD.vec(user, t)) && losBody(user, t));
  }
  const losBody = (a, b) => { const p = Dn.BD.near(a, b), q = Dn.BD.near(b, a); return los(p.x, p.y, q.x, q.y); };
  function wideTargets(user, dir) {
    if (user.big) return frontFoes(user, dir);
    const targets = [];
    for (const k of [-1, 0, 1]) {
      const [dx, dy] = DIRS[(dir + k + 8) % 8], t = Dn.creatureAt(user.x + dx, user.y + dy);
      if (t && Dn.hostileTo(user, t) && Dn.diagOK(user.x, user.y, dx, dy) && !targets.includes(t)) targets.push(t);
    }
    return targets;
  }
  // 직선 기술이 맞는 상대. 큰 포켓몬은 앞면의 줄마다 쏘고, 꿰뚫지 않으면 가장 가까운 하나
  function projectilePath(user, dir, pierce) {
    if (!user.big) return pathFrom(user, user.x, user.y, dir, pierce);
    const [dx, dy] = DIRS[dir], lanes = Dn.BD.front(user, dx, dy).map(([x, y]) => pathFrom(user, x, y, dir, pierce));
    if (pierce) { const targets = [...new Set(lanes.flatMap(l => l.targets))]; return { targets, x: lanes[0].x, y: lanes[0].y }; }
    return lanes.filter(l => l.targets.length).sort((a, b) => Dn.cheb(user, a.targets[0]) - Dn.cheb(user, b.targets[0]))[0] || lanes[0];
  }
  function pathFrom(user, x0, y0, dir, pierce) {
    const [dx, dy] = DIRS[dir], targets = [];
    let x = x0, y = y0;
    for (let i = 0, n = Dn.BD.reach(PROJ_RANGE, dx, dy); i < n; i++) {   // 직선 기술은 대각선 벽 모서리를 스쳐 지나간다
      x += dx; y += dy;
      if (!Dn.openAt(x, y)) break;   // 웅덩이 위로는 날아간다 (벽에서만 멈춘다)
      const t = Dn.creatureAt(x, y);
      if (!t || (Dn.party(user) && Dn.party(t))) continue;
      if (Dn.hostileTo(user, t) && !targets.includes(t)) targets.push(t);
      if (!pierce) break;
    }
    const last = targets[targets.length - 1];
    return { targets, x: last?.x ?? x, y: last?.y ?? y };
  }

  Object.assign(Dn, { computeVis, frontFoes, canStep, bigDiagOK, bfs, areaTargets, losBody, wideTargets, projectilePath, pathFrom });
})(EX.dungeon);
