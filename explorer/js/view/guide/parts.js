// 게임 가이드의 표와 조각. 항목은 한 줄 = 항목 하나 { id, group 묶음, n·en 제목, html 내용, wire 그린 뒤의 연결 }.
// 항목을 더할 때는 그 묶음의 파일(view/guide/)에 한 줄만 더한다. 창과 찾기는 guide.js. 숫자는 게임의 표에서 읽는다
'use strict';

EX.view.guide = {
  groups: [
    { id: 'first', n: '처음 읽기', en: 'Start here' },
    { id: 'battle', n: '전투', en: 'Battle' },
    { id: 'growth', n: '육성', en: 'Raising' },
    { id: 'gimmick', n: '배틀 기믹', en: 'Battle gimmicks' },
    { id: 'explore', n: '탐험과 수집', en: 'Exploring and collecting' },
    { id: 'after', n: '엔딩 뒤', en: 'After the ending' },
    { id: 'diff', n: '달라진 점', en: "What's different" },
  ],
  items: [],
  add(group, rows) { for (const r of rows) this.items.push({ group, ...r }); },
  padText: '',   // 컨트롤러 줄의 글 (view/dungeon/gamepad.js 가 넣는다)

  title: x => L(x.n, x.en),
  of(group) { return this.items.filter(x => x.group === group); },
  find(id) { return this.items.find(x => x.id === id) || null; },

  // ── 조각 ──
  // 줄은 [무엇, 내용] 이나 <tr> 글. 줄의 목록도 받는다. 비면 건너뛴다
  table: (...rows) => `<table class="rules">${rows.flatMap(r => (Array.isArray(r) && (Array.isArray(r[0]) || !r.length) ? r : [r])).filter(Boolean).map(r => (Array.isArray(r) ? `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>` : r)).join('')}</table>`,
  // 두 칸 견주기: rows = [무엇, 저쪽, 이 게임]
  versus: (other, rows) => `<table class="rules versus"><tr><th></th><th>${other}</th><th>${L('이 게임', 'This game')}</th></tr>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table>`,
  // 여러 칸 표
  grid: (head, rows) => `<div class="chart-wrap"><table class="rules cells"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`,
  more: (title, html) => `<details><summary>${title}</summary>${html}</details>`,
  h: text => `<h3>${text}</h3>`,
  num: (v, d = 2) => `${+v.toFixed(d)}`,
  pct(v, d = 1) { return `${this.num(v * 100, d)}%`; },
  times: v => L(`${v}배`, `×${v}`),
  item: id => `${ITEMS[id].icon} ${esc(ITEMS[id].n)}`,

  // ── 찾기 ── 줄마다 나눈 글. 태그를 빼고 칸 사이는 띄운다
  lines(x) {
    return x.html().replace(/<select[^]*?<\/select>/g, '').replace(/<\/(tr|h3|p|li|summary|details)>|<br>/g, '\n').replace(/<\/(td|th|div|span)>/g, ' ').replace(/<[^>]*>/g, '')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
  },
  // 모든 낱말이 든 항목: [{ x 항목, line 처음 맞은 줄 }]. 제목에 맞은 것이 먼저, 한 줄에 모두 있는 것이 그다음
  search(q, texts = new Map()) {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean), has = (s, ws = words) => ws.every(w => s.includes(w)); if (!words.length) return [];
    return this.items.map(x => {
      if (!texts.has(x.id)) texts.set(x.id, this.lines(x));
      const name = this.title(x).toLowerCase(), all = texts.get(x.id), line = all.find(l => has(l.toLowerCase())), rank = has(name) ? 0 : line ? 1 : has(`${name} ${all.join(' ').toLowerCase()}`) ? 2 : 9;
      return { x, rank, line: line || all.find(l => words.some(w => l.toLowerCase().includes(w))) || all[0] || '' };
    }).filter(r => r.rank < 9).sort((a, b) => a.rank - b.rank);
  },
};
