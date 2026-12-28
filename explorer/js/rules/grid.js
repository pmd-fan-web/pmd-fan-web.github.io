// 칸과 방향의 계산. 방향 0~7: 아래부터 시계 반대 방향 (스프라이트 줄 순서와 같다) (게임은 아직 부르지 않는다. 원작 규칙의 참고와 테스트용)
'use strict';

EX.rules.grid = {
  DIRS: [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]],
  CARDINALS: [0, 2, 4, 6],
  turn(dir, n) { return (dir + n + 8) % 8; },
  // a 에서 b 쪽으로 가는 방향. 같은 칸이면 -1
  toward(a, b) {
    const sx = Math.sign(b.x - a.x), sy = Math.sign(b.y - a.y);
    return this.DIRS.findIndex(d => d[0] === sx && d[1] === sy);
  },
  dist(a, b) { return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)); },
  step(p, dir, n = 1) { const d = this.DIRS[dir]; return { x: p.x + d[0] * n, y: p.y + d[1] * n }; },
};
