// 도트 아이콘 한 장을 svg 글로. 그림은 data/icons.js, 색은 css 의 .pix .l(테두리) .f(채움) .s(그늘)
'use strict';

EX.view.pixIcon = id => {
  const rows = EX.data.icons[id].split('|'), cls = { '#': 'l', o: 'f', '-': 's' };
  const dot = (c, x, y) => (cls[c] ? `<rect x="${x}" y="${y}" width="1" height="1" class="${cls[c]}"/>` : '');
  return `<svg class="pix" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${rows.map((r, y) => [...r].map((c, x) => dot(c, x, y)).join('')).join('')}</svg>`;
};
