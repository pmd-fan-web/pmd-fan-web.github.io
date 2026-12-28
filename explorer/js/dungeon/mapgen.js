// 던전: 층의 방과 통로를 만든다. 크기와 길은 던전의 속성 (rules/floors.js)
//  길: mixed 기존 게임 그대로 / plain 방이 넓고 통로가 곧다, 막다른 길이 없다 / maze 통로가 꺾이고 갈라지며 막다른 길이 있다
'use strict';

(Dn => {
  const STEPS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const { links: EXTRA_LINKS, branches: BRANCHES, branchLen: BRANCH_LEN } = EX.data.balance.floorPaths;

  // 칸을 나누고 방을 놓는다. 방이 없는 칸은 통로가 만나는 점
  function layCells(M, S) {
    const cw = Math.floor((S.w - 2) / S.cols), ch = Math.floor((S.h - 2) / S.rows), wide = S.path === 'plain';
    for (let r = 0; r < S.rows; r++) for (let c = 0; c < S.cols; c++) M.cells.push({ r, c, x0: 1 + c * cw, y0: 1 + r * ch });
    for (let n = Math.min(rint(S.rooms[0], S.rooms[1]), M.cells.length); n > 0; n--) pick(M.cells.filter(c => !c.isRoom)).isRoom = true;
    for (const cell of M.cells) {
      if (!cell.isRoom) { cell.x1 = cell.x2 = cell.x0 + rint(2, cw - 3); cell.y1 = cell.y2 = cell.y0 + rint(2, ch - 3); continue; }
      const w = rint(wide ? Math.ceil((cw + 1) / 2) : 4, cw - 3), h = rint(wide ? Math.ceil(ch / 2) : 3, ch - 3);
      const x = cell.x0 + rint(1, cw - w - 1), y = cell.y0 + rint(1, ch - h - 1);
      Object.assign(cell, { x1: x, x2: x + w - 1, y1: y, y2: y + h - 1 });
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) { M.tiles[yy * M.w + xx] = 1; M.room[yy * M.w + xx] = M.rooms.length; }
      M.rooms.push({ x, y, w, h });
    }
  }
  // 어느 칸끼리 이을지: 모두 이어지는 나무 하나 + 추가 연결 몇 개
  function linkCells(M, S) {
    const at = (r, c) => (r >= 0 && r < S.rows && c >= 0 && c < S.cols ? M.cells[r * S.cols + c] : null);
    const stack = [pick(M.cells)], seen = new Set(stack), links = [];
    while (stack.length) {
      const cur = stack[stack.length - 1], next = STEPS.map(([dr, dc]) => at(cur.r + dr, cur.c + dc)).filter(n => n && !seen.has(n));
      if (!next.length) { stack.pop(); continue; }
      const n = pick(next); seen.add(n); links.push([cur, n]); stack.push(n);
    }
    for (let k = 0; k < EXTRA_LINKS; k++) {
      const a = pick(M.cells), b = Math.random() < 0.5 ? at(a.r, a.c + 1) : at(a.r + 1, a.c);
      if (b && !links.some(l => l.includes(a) && l.includes(b))) links.push([a, b]);
    }
    return links;
  }
  // 방이 아닌데 길이 하나뿐인 칸(막다른 길)을 없앤다
  function pruneEnds(links) {
    for (;;) {
      const end = links.findIndex(l => l.some(c => !c.isRoom && links.filter(o => o.includes(c)).length === 1));
      if (end < 0) return links;
      links.splice(end, 1);
    }
  }
  const dig = (M, x, y) => { const i = y * M.w + x; if (!M.tiles[i]) M.tiles[i] = 1; };
  // 꺾인 점들을 차례로 잇는다
  function digThrough(M, pts) {
    for (let k = 1; k < pts.length; k++) {
      let [x, y] = pts[k - 1]; const [tx, ty] = pts[k]; dig(M, x, y);
      while (x !== tx || y !== ty) { if (x !== tx) x += Math.sign(tx - x); else y += Math.sign(ty - y); dig(M, x, y); }
    }
  }
  function carve(M, S, [a, b]) {
    const flat = a.r === b.r;   // 옆 칸. 아니면 위아래 칸이라 x·y 를 바꿔서 같은 식으로 판다
    const along = c => (flat ? [c.x1, c.x2] : [c.y1, c.y2]), across = c => (flat ? [c.y1, c.y2] : [c.x1, c.x2]);
    const pa = [rint(...along(a)), rint(...across(a))], pb = [rint(...along(b)), rint(...across(b))];
    if (S.path === 'plain') {   // 마주 보는 자리가 있으면 곧게
      const lo = Math.max(across(a)[0], across(b)[0]), hi = Math.min(across(a)[1], across(b)[1]);
      if (lo <= hi) pa[1] = pb[1] = rint(lo, hi);
    }
    const mid = Math.floor((pa[0] + pb[0]) / 2);
    let pts = [pa, [mid, pa[1]], [mid, pb[1]], pb];
    if (S.path === 'maze') {   // 두 번 더 꺾는다
      const cell = flat ? [a.y0, Math.floor((S.h - 2) / S.rows)] : [a.x0, Math.floor((S.w - 2) / S.cols)], side = cell[0] + rint(1, cell[1] - 2);
      const m1 = Math.floor((pa[0] * 2 + pb[0]) / 3), m2 = Math.floor((pa[0] + pb[0] * 2) / 3);
      pts = [pa, [m1, pa[1]], [m1, side], [m2, side], [m2, pb[1]], pb];
    }
    digThrough(M, flat ? pts : pts.map(([x, y]) => [y, x]));
  }
  // 통로에서 갈라져 나와 끝이 막힌 길
  function digBranches(M) {
    const wall = (x, y) => x > 0 && y > 0 && x < M.w - 1 && y < M.h - 1 && !M.tiles[y * M.w + x];
    let left = rint(...BRANCHES);
    for (let tries = 0; left > 0 && tries < 300; tries++) {
      const x = rint(1, M.w - 2), y = rint(1, M.h - 2), [dx, dy] = pick(STEPS);
      if (!M.tiles[y * M.w + x] || M.room[y * M.w + x] >= 0) continue;
      let n = 0;
      for (const max = rint(...BRANCH_LEN); n < max; n++) {
        const cx = x + dx * (n + 1), cy = y + dy * (n + 1);
        if (!wall(cx, cy) || !wall(cx + dy, cy + dx) || !wall(cx - dy, cy - dx) || !wall(cx + dx, cy + dy)) break;
      }
      if (n < BRANCH_LEN[0]) continue;
      digThrough(M, [[x, y], [x + dx * n, y + dy * n]]); left--;
    }
  }
  function genMap(dg) {
    const S = EX.rules.floors.layout(dg), M = { w: S.w, h: S.h, tiles: new Uint8Array(S.w * S.h), room: new Int16Array(S.w * S.h).fill(-1), rooms: [], cells: [] };
    layCells(M, S);
    const links = linkCells(M, S);
    for (const l of S.path === 'plain' ? pruneEnds(links) : links) carve(M, S, l);
    if (S.path === 'maze') digBranches(M);
    return { w: M.w, h: M.h, tiles: M.tiles, room: M.room, rooms: M.rooms };
  }

  Object.assign(Dn, { genMap });
})(EX.dungeon);
