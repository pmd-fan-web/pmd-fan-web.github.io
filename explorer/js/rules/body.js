// 포켓몬이 차지하는 칸. 가운데 칸(x, y)에서 big 칸까지 (없으면 한 칸, 1이면 3×3)
'use strict';

EX.rules.body = {
  r: c => c.big || 0,
  covers: (c, x, y) => Math.max(Math.abs(c.x - x), Math.abs(c.y - y)) <= (c.big || 0),
  // a 에서 b 까지 비어 있는 칸 수를 축마다 [dx, dy]. 한 칸끼리면 좌표의 차와 같다
  vec(a, b) {
    const r = (a.big || 0) + (b.big || 0), cut = d => Math.sign(d) * Math.max(0, Math.abs(d) - r);
    return [cut(b.x - a.x), cut(b.y - a.y)];
  },
  // 사거리 n 칸이 [dx, dy] 쪽으로는 몇 칸인가: 대각선은 짧다 (balance.js 의 range.diagCut)
  reach(n, dx, dy) { return dx && dy ? Math.max(1, n - EX.data.balance.range.diagCut) : n; },
  // [dx, dy] 만큼 떨어진 곳이 일직선 n 칸 안인가 (가로·세로·정확한 대각선)
  inLine(dx, dy, n) { const ax = Math.abs(dx), ay = Math.abs(dy); return (!ax || !ay || ax === ay) && Math.max(ax, ay) <= this.reach(n, dx, dy); },
  // [dx, dy] 만큼 떨어진 곳이 둘레 n 칸 안인가 (n 을 주지 않으면 둘레 기술의 칸 수): 정확히 대각선인 칸은 짧게 잰다 (네모의 모서리가 빠진다)
  around(dx, dy, n = EX.data.balance.range.around) { const ax = Math.abs(dx), ay = Math.abs(dy); return Math.max(ax, ay) <= (ax === ay ? this.reach(n, 1, 1) : n); },
  // 사이의 거리 (1 = 붙어 있다)
  gap(a, b) { const [x, y] = this.vec(a, b); return Math.max(Math.abs(x), Math.abs(y)); },
  // a 의 칸 가운데 b 에 가장 가까운 칸
  near(a, b) {
    const r = a.big || 0, cut = (v, c) => Math.max(c - r, Math.min(c + r, v));
    return { x: cut(b.x, a.x), y: cut(b.y, a.y) };
  },
  // (x, y) 를 가운데로 섰을 때의 칸들
  tiles(c, x = c.x, y = c.y) {
    const r = c.big || 0, out = [];
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) out.push([x + dx, y + dy]);
    return out;
  },
  // [dx, dy] 쪽 앞면의 칸들, 가운데 줄부터. 대각선은 모서리 한 칸
  front(c, dx, dy) {
    const r = c.big || 0;
    if (!r || (dx && dy)) return [[c.x + dx * r, c.y + dy * r]];
    const out = [[c.x + dx * r, c.y + dy * r]];
    for (let k = 1; k <= r; k++) for (const s of [-k, k]) out.push([c.x + dx * r + dy * s, c.y + dy * r + dx * s]);
    return out;
  },
  // (x, y) 를 가운데로 서면 몸이 겹치는 포켓몬들
  overlaps(c, x, y, all) { const me = { x, y, big: c.big }; return all.filter(o => o !== c && this.gap(me, o) === 0); },
  // 모든 칸에 설 수 있는가
  fits(c, x, y, passable) { return this.tiles(c, x, y).every(([tx, ty]) => passable(c, tx, ty)); },
  // 커질 때 비켜날 자리: [{ who, x, y }]. 자리가 없으면 null. can(o): 밀어낼 수 있는가, all: 층의 모든 포켓몬
  makeRoom(c, big, all, passable, can) {
    const after = { x: c.x, y: c.y, big };
    if (!this.fits(after, c.x, c.y, (_, x, y) => passable(c, x, y))) return null;
    const out = [], stay = all.filter(o => o !== c && this.gap(after, o) > 0);
    for (const who of all) {
      if (who === c || stay.includes(who)) continue;
      if (!can(who) || who.big) return null;
      const spot = this._spot(who, after, stay, out, passable); if (!spot) return null;
      out.push({ who, ...spot });
    }
    return out;
  },
  _spot(who, body, stay, taken, passable) {
    for (let d = 1; d <= body.big + EX.data.balance.gimmick.dmax.push; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue;
      const p = { x: who.x + dx, y: who.y + dy };
      if (passable(who, p.x, p.y) && !this.covers(body, p.x, p.y) && !stay.some(o => this.covers(o, p.x, p.y)) && !taken.some(o => o.x === p.x && o.y === p.y) && this._open(who, p, passable)) return p;
    }
    return null;
  },
  // 벽 너머로 밀려나지 않게: 두 칸을 잇는 곧은 길이 모두 설 수 있는 칸인가
  _open(who, p, passable) {
    const n = Math.max(Math.abs(p.x - who.x), Math.abs(p.y - who.y));
    for (let k = 1; k < n; k++) if (!passable(who, Math.round(who.x + (p.x - who.x) * k / n), Math.round(who.y + (p.y - who.y) * k / n))) return false;
    return true;
  },
};
