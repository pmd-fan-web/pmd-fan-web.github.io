// 던전 화면: 켈리몬 가게의 창 (사기, 말 걸기, 팔기)
'use strict';

(Dn => {
  function shopBuyPrompt(it) {
    const p = Dn.P(), cost = Dn.haggle(it.price);
    if (Dn.itemAt(p.x, p.y) !== it) return;
    const info = ITEMS[it.id];
    const full = Dn.run.bag.length >= bagMax() && !(info.stack && Dn.run.bag.some(b => b.id === it.id));
    UI.open({
      title: L('켈리몬 상점', 'Kecleon Shop'),
      html: `<p>${portraitImg(KECLEON, 'portrait sm')} ${L('어서 오세요!', 'Welcome!')}</p>
        <p>${info.icon} <b>${esc(info.n)}</b>${it.n > 1 ? ' ×' + it.n : ''} — <b>₽${cost}</b>${L('입니다.', '')}</p><p class="dim">${esc(info.d)}</p>
        <p class="dim">${L('가진 돈', 'Your money')} ₽${Game.save.money}</p>`,
      choices: [
        { label: L(`산다 (₽${cost})`, `Buy (₽${cost})`), disabled: Game.save.money < cost || full, sub: full ? L('가방이 가득 찼다', 'The bag is full') : Game.save.money < cost ? L('돈이 부족하다', 'Not enough money') : '', fn: () => Dn.buyWare(it, cost) },
        { label: L('훔친다', 'Steal'), sub: L('켈리몬이 화를 낸다!', 'Kecleon will get angry!'), disabled: full, fn: () => Dn.stealWare(it) },
        { label: L('그만둔다', 'Cancel'), fn: () => {} },
      ],
      cancel: () => {},
    });
  }
  function shopMenu() {
    Dn.stopAuto();
    UI.open({
      title: L('켈리몬 상점', 'Kecleon Shop'),
      html: L(`<p>${portraitImg(KECLEON, 'portrait sm')} 어서 오세요! 켈리몬 상점입니다.</p><p class="dim">진열된 물건 위에 올라서면 살 수 있어요. 물건도 사들이고 있답니다.</p>`, `<p>${portraitImg(KECLEON, 'portrait sm')} Welcome to the Kecleon Shop!</p><p class="dim">Step on an item on display to buy it. We also buy items.</p>`),
      choices: [{ label: L('물건을 판다', 'Sell items'), fn: sellMenu }, { label: L('자리를 바꿔 지나간다', 'Swap places and pass'), fn: Dn.swapKeeper },
        { label: L('공격한다', 'Attack'), sub: L('켈리몬이 화를 낸다! (이번 턴에는 반격하지 못함)', "Kecleon will get angry! (It can't strike back this turn)"), fn: () => setTimeout(async () => {
          const ok = await UI.confirm(L('켈리몬 공격', 'Attack Kecleon'), L(`<p>${portraitImg(KECLEON, 'portrait sm')} 정말 켈리몬을 공격할까요?</p>
            <p class="warn">화가 난 켈리몬은 Lv${Dn.keeperLv()}이고 매우 강하고, 한 턴에 두 칸씩 쫓아와요. 다음 층으로 갈 때까지 새로 나오는 적도 모두 화난 켈리몬이 돼요.</p>
            <p class="dim">남은 진열품은 공짜로 주울 수 있어요. 쓰러뜨려 영입하면 보통 켈리몬이 동료가 돼요.</p>`, `<p>${portraitImg(KECLEON, 'portrait sm')} Really attack Kecleon?</p>
            <p class="warn">An angry Kecleon is Lv${Dn.keeperLv()}, very strong, and moves two tiles a turn. Until the next floor, every new enemy is an angry Kecleon too.</p>
            <p class="dim">The remaining wares are free to pick up. Defeat and recruit it to get a normal Kecleon.</p>`), L('공격한다', 'Attack'), L('그만둔다', 'Cancel'));
          if (ok) Dn.attackKeeper();
        }, 0) },
        { label: L('그만둔다', 'Cancel'), fn: () => {} }],
    });
  }
  // 물건 팔기: 여러 개를 골라 한 번에 판다 (자동 판매 목록·전부 고르기, 합계 표시). 판 물건은 마을 상점에서 되살 수 있다
  const SELL_CONFIRM_PRICE = 1000;   // 이보다 비싼 물건이나 지닌 물건이 섞여 있으면 한 번 더 묻는다
  function sellMenu() {
    if (!Dn.run.bag.length) { UI.alert(L('켈리몬 상점', 'Kecleon Shop'), L('<p>팔 물건이 없다.</p>', '<p>Nothing to sell.</p>')); return; }
    const auto = new Set(Game.save.autoSell || []);
    let box = null;
    const picked = () => box ? [...box.querySelectorAll('input[data-sell]:checked')].map(x => +x.dataset.sell) : [];
    const refresh = () => {
      const idx = picked(), sum = idx.reduce((s, i) => s + Dn.dungeonSell(Dn.run.bag[i]), 0);
      box.querySelector('.sell-sum').textContent = idx.length ? L(`${idx.length}개 고름 · 합계 ₽${sum}`, `${idx.length} picked · total ₽${sum}`) : L('고른 물건이 없어요', 'Nothing picked');
    };
    UI.open({
      title: L(`물건 팔기 (가진 돈 ₽${Game.save.money})`, `Sell items (you have ₽${Game.save.money})`), wide: true,
      html: `<div class="btns"><button class="btn sm ghost" data-pick="auto" ${Dn.run.bag.some(b => auto.has(b.id)) ? '' : 'disabled'}>${L('자동 판매 목록 고르기', 'Pick auto-sell items')}</button>
          <button class="btn sm ghost" data-pick="all">${L('전부 고르기', 'Pick all')}</button> <button class="btn sm ghost" data-pick="none">${L('모두 해제', 'Clear')}</button></div>
        <div class="sell-list">${Dn.run.bag.map((b, i) => `<label class="row chk"><input type="checkbox" data-sell="${i}">${Gfx.iconHtml(b.id)} <b>${esc(ITEMS[b.id].n)}</b>${b.n > 1 ? ' ×' + b.n : ''}
          <span class="grow"></span>${auto.has(b.id) ? `<span class="tag">${L('자동 판매', 'Auto-sell')}</span> ` : ''}<span>₽${Dn.dungeonSell(b)}</span></label>`).join('')}</div>
        <p class="center"><b class="sell-sum"></b></p>`,
      onOpen: b => {
        box = b;
        b.querySelectorAll('[data-pick]').forEach(btn => btn.onclick = () => {
          const k = btn.dataset.pick;
          b.querySelectorAll('input[data-sell]').forEach(x => { x.checked = k === 'all' || (k === 'auto' && auto.has(Dn.run.bag[+x.dataset.sell].id)); });
          refresh();
        });
        b.addEventListener('change', refresh);
        refresh();
      },
      choices: [
        { label: L('고른 물건을 판다', 'Sell picked items'), fn: () => { const idx = picked(); setTimeout(() => sellPicked(idx), 0); } },
        { label: L('그만둔다', 'Cancel'), fn: () => setTimeout(shopMenu, 0) },
      ],
      cancel: () => setTimeout(shopMenu, 0),
    });
  }
  async function sellPicked(idx) {
    if (!idx.length) { sellMenu(); return; }
    const items = idx.map(i => Dn.run.bag[i]), sum = items.reduce((s, b) => s + Dn.dungeonSell(b), 0);
    const risky = items.filter(b => Dn.dungeonSell(b) >= SELL_CONFIRM_PRICE || ITEMS[b.id].held);
    if (risky.length && !(await UI.confirm(L('물건 팔기', 'Sell items'), `<p>${L('아래 물건도 함께 팝니다. 괜찮을까요?', 'These items will be sold too. Is that OK?')}</p>
        <p>${risky.map(b => `${Gfx.iconHtml(b.id)} ${esc(ITEMS[b.id].n)}${b.n > 1 ? ' ×' + b.n : ''} (₽${Dn.dungeonSell(b)})`).join('<br>')}</p>
        <p class="dim">${L("판 물건은 마을 상점의 '최근에 판 물건'에서 판 값 그대로 되살 수 있어요.", "You can buy sold items back at the same price under 'Recently sold' in the town shop.")}</p>`, L(`${items.length}개를 ₽${sum}에 판다`, `Sell ${items.length} for ₽${sum}`), L('다시 고른다', 'Pick again')))) { sellMenu(); return; }
    Dn.sellItems(idx, sum);
    if (Dn.run.bag.length) sellMenu(); else shopMenu();
  }

  Dn.hear('keeper', shopMenu); Dn.hear('wares', shopBuyPrompt);
})(EX.dungeon);
