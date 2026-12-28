// 게임 가이드의 창: 묶음 → 항목 → 내용, 그리고 찾기. 항목의 표와 내용은 view/guide/ (묶음마다 파일 하나)
'use strict';

const Guide = (() => {
  const G = EX.view.guide;
  const shut = () => ({ label: L('닫기', 'Close'), fn: () => {} });

  // id: 묶음이나 항목
  function open(id) {
    if (G.groups.some(g => g.id === id)) return group(id);
    const x = G.find(id); if (x) item(x);
  }
  // 첫 창: 찾기 칸과 묶음 일곱
  function menu() {
    UI.open({
      title: L('게임 가이드', 'Game guide'), wide: true,
      html: `<input class="guide-q" placeholder="${L('찾기: 구미, 급소, 메가진화', 'Search: Gummi, critical, Mega')}" autocomplete="off"><div class="guide-hits"></div>`,
      choices: [...G.groups.map(g => ({ label: G.title(g), sub: G.of(g.id).map(x => esc(G.title(x))).join(' · '), fn: () => group(g.id) })), shut()],
      onOpen: wireSearch,
    });
  }
  function wireSearch(box, m) {
    const q = box.querySelector('.guide-q'), out = box.querySelector('.guide-hits'), texts = new Map();
    const go = id => { UI.close(m); open(id); };
    q.oninput = () => {
      const on = !!q.value.trim(), hits = on ? G.search(q.value, texts) : [];
      box.classList.toggle('searching', on);
      out.innerHTML = !on ? '' : hits.map(({ x, line }) => `<button class="guide-hit" data-guide="${x.id}"><b>${esc(G.title(x))}</b> <span class="dim">${esc(G.title(G.groups.find(g => g.id === x.group)))}</span><span class="dim tiny">${esc(line.slice(0, 90))}</span></button>`).join('')
        || `<p class="dim">${L('맞는 항목이 없습니다.', 'Nothing found.')}</p>`;
    };
    q.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { const b = out.querySelector('[data-guide]'); if (b) { e.preventDefault(); e.stopPropagation(); go(b.dataset.guide); } } };
    out.onclick = e => { const b = e.target.closest('[data-guide]'); if (b) go(b.dataset.guide); };
  }
  function group(id) {
    const g = G.groups.find(x => x.id === id);
    UI.open({ title: G.title(g), choices: [...G.of(id).map(x => ({ label: esc(G.title(x)), fn: () => item(x) })), { label: L('← 가이드', '← Guide'), fn: menu }, shut()] });
  }
  function item(x) {
    const list = G.of(x.group), next = list[list.indexOf(x) + 1], g = G.groups.find(k => k.id === x.group);
    const html = x.html(), folds = () => [...(UI.top().box.querySelectorAll('.guide details') || [])];
    UI.open({
      title: `${esc(G.title(x))} <span class="guide-at">${G.title(g)}</span>`, wide: true, scroll: true, html: `<div class="guide">${html}</div>`,
      choices: [...(next ? [{ label: `${L('다음', 'Next')}: ${esc(G.title(next))}`, fn: () => item(next) }] : []),
        // 접어 둔 칸: 글쇠와 패드로도 펼칠 수 있게
        ...(html.includes('<details') ? [{ label: L('접은 칸 펼치기 / 접기', 'Expand / collapse'), keep: true, fn: () => { const all = folds(), on = all.some(d => !d.open); all.forEach(d => { d.open = on; }); } }] : []),
        { label: `← ${G.title(g)}`, fn: () => group(g.id) }, shut()],
      onOpen: box => { if (x.wire) x.wire(box); },
    });
  }
  // 던전 메뉴의 단추: 묶음마다 하나
  const buttons = () => G.groups.map(g => `<button class="btn ghost" data-act="guide" data-arg="${g.id}">${G.title(g)}</button>`).join(' ');
  return { open, menu, buttons };
})();
