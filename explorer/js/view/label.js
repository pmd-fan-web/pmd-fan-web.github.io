// 던전 화면 위의 글자와 작은 표시. 도트 글꼴은 자기 도트 수의 배수 크기로, 화면 픽셀에 맞춰 그려야 번지지 않는다
'use strict';

EX.view.label = {
  EDGE: '#0a1020',
  SIZE: { mark: 7, hit: 9, big: 12.5, talk: 9 },   // 도트 단위: 머리 위 글자·상태·값, 데미지 숫자, 큰 데미지, 말풍선
  // [글꼴, 한 글자 높이의 도트 수, 굵은 글꼴이 있는가]. 거리가 같으면 앞의 것
  FONTS: [['Galmuri11', 12, true], ['Galmuri9', 10, false], ['Galmuri7', 8, false]],
  // 한 도트가 k 픽셀인 화면에서 size 도트에 가장 가까운 글꼴: { font, px 화면 픽셀, u 글꼴의 한 도트 }. 너무 가는 1픽셀 도트는 쓰지 않는다
  pick(k, size, bold, scale = 1) {
    let best = null; const min = Math.min(2, k);
    for (const [name, dots, heavy] of this.FONTS) for (let u = min; u <= size * k / 4 + min; u++) {
      const off = Math.abs(dots * u - size * k);
      if (!best || off < best.off) best = { off, px: dots * u, u, font: `${bold && heavy ? 'bold ' : ''}${dots * u / scale}px "${name}", "Noto Sans KR", sans-serif` };
    }
    return best;
  },
  // (x, y) 가 글자의 한가운데. 좌표는 ctx 의 지금 좌표(도트), 둘레에 글꼴의 한 도트만큼 테두리
  text(ctx, text, x, y, { size = 'mark', color = '#fff', bold = true } = {}) {
    const m = ctx.getTransform(), { font, px, u } = this.pick(m.a, this.SIZE[size], bold);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.font = font; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const X = Math.round(m.a * x + m.e - ctx.measureText(text).width / 2), Y = Math.round(m.d * y + m.f + px * 0.36);
    ctx.fillStyle = this.EDGE;
    for (let dy = -u; dy <= u; dy += u) for (let dx = -u; dx <= u; dx += u) if (dx || dy) ctx.fillText(text, X + dx, Y + dy);
    ctx.fillStyle = color; ctx.fillText(text, X, Y);
    ctx.restore();
  },
  // 도트로 찍은 표시: 줄마다 '#' 이 찍힌 곳. (x, y) 가 한가운데
  dots(ctx, rows, x, y, color) {
    const k = ctx.getTransform().a, q = v => Math.round(v * k) / k, X = q(x - rows[0].length / 2), Y = q(y - rows.length / 2);
    const each = f => rows.forEach((r, j) => [...r].forEach((c, i) => c === '#' && f(X + i, Y + j)));
    ctx.fillStyle = this.EDGE; each((a, b) => ctx.fillRect(a - 1, b - 1, 3, 3));
    ctx.fillStyle = color; each((a, b) => ctx.fillRect(a, b, 1, 1));
  },
  ALLY: ['#######', '.#####.', '..###..', '...#...'],
  STAR: ['..#..', '..#..', '#####', '..#..', '..#..'],
};
