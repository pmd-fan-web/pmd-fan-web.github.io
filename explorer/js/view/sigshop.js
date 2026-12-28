// 삐딱구리 화면의 상자 열기와 트레이드 (성장의 탭). 어디서 열렸는지에 기대지 않는다. ctx 는 monlist.js 와 같다
'use strict';

EX.view.sigShop = {
  last: null,   // 방금 연 것 { box, id }

  boxes(ctx) {
    const C = EX.systems.chests, s = ctx.save, pct = m => Object.entries(m).map(([k, v]) => `${C.kindName(k)} ${v}%`).join(' · ');
    return `<h3>${L('보물 상자', 'Treasure boxes')}</h3>${C.ids().map(id => {
      const K = C.B().kinds[id], own = EX.systems.stock.count(s, id);
      return `<div class="row"><div class="grow">${ITEMS[id].icon} <b>${esc(ITEMS[id].n)}</b> <span class="dim">×${own}</span><div class="dim tiny">${pct(K.mix)}</div></div><button class="btn sm" data-act="chest-open" data-arg="${id}"${C.why(s, id) ? ' disabled' : ''}>${L('열기', 'Open')} ₽${K.fee}</button></div>`;
    }).join('')}${this.last ? `<p class="center">${ITEMS[this.last.box].icon} → ${this.name(this.last.id)}</p><p class="dim tiny center">${esc(ITEMS[this.last.id].d)}</p>` : ''}`;
  },
  name: id => `${Gfx.iconHtml(id)} <b>${esc(ITEMS[id].n)}</b>${sigTag(id)}`,
  // 원하는 도구 목록. 우리 포켓몬의 것이 먼저
  trades(ctx, search) {
    const C = EX.systems.chests, s = ctx.save, mine = EX.systems.roster.species(s), fits = id => ITEMS[id].hold.only.some(x => mine.has(x));
    const list = SIG_ITEMS.filter(id => ITEMS[id]).sort((a, b) => fits(b) - fits(a)), T = C.B().trade;
    const rule = Object.entries(T).map(([k, t]) => `${C.kindName(k)}: ${C.kindName(k)} ${t.same}${t.lower ? ` ${L('또는', 'or')} ${C.kindName(t.lower)} ${t.n}` : ''}`).join(' · ');
    return `<h3>${L('트레이드', 'Trades')}</h3><p class="dim tiny">${rule}</p>${search}<div class="store-list">${list.map(id => `<div class="row" data-s="${esc(ctx.sigWords(id))}"><div class="grow">${this.name(id)}${fits(id) ? ' 🤝' : ''}<div class="dim tiny">${C.kindName(C.kind(id))} · ${esc(ITEMS[id].d)}${ctx.own(id) ? ` · ${L('가지고 있음', 'owned')} ${ctx.own(id)}` : ''}</div></div>
      <button class="btn sm" data-act="chest-trade" data-arg="${id}"${C.can(s, id) ? '' : ' disabled'}>${L('바꾸기', 'Trade')}</button></div>`).join('')}</div>`;
  },
  // 낼 것을 고르는 창. 고른 { 물건: 수 }, 그만두면 null
  choose(ctx, target, offer) {
    const C = EX.systems.chests, list = C.spares(ctx.save, offer.kind, target), pay = {};
    return new Promise(res => {
      const sum = () => Object.values(pay).reduce((a, b) => a + b, 0), row = ([id, n]) => `<div class="row"><span class="grow">${this.name(id)} <span class="dim">×${n}</span></span><button class="btn sm ghost" data-pay="${id}" data-d="-1">−</button><b class="pay-n">${pay[id] || 0}</b><button class="btn sm ghost" data-pay="${id}" data-d="1">＋</button></div>`;
      const body = () => `<p class="center">${this.name(target)}</p><p class="center">${C.kindName(offer.kind)} <b>${sum()}/${offer.n}</b></p><div class="store-list">${list.map(row).join('')}</div><p class="dim tiny">${L('지니고 있는 것과 강화한 것은 나오지 않는다.', 'Held and upgraded items are not listed.')}</p>`;
      UI.open({ title: L('낼 도구 고르기', 'Choose what to trade'), wide: true, html: `<div class="pay-box">${body()}</div>`, onOpen: box => box.addEventListener('click', e => {
        const b = e.target.closest('[data-pay]'); if (!b) return;
        const id = b.dataset.pay, max = list.find(x => x[0] === id)[1], d = +b.dataset.d; if (d > 0 && sum() >= offer.n) return;
        pay[id] = Math.max(0, Math.min(max, (pay[id] || 0) + d)); box.querySelector('.pay-box').innerHTML = body();
      }), choices: [{ label: L('바꾼다', 'Trade'), fn: () => res(sum() === offer.n ? pay : null) }, { label: L('그만둔다', 'Cancel'), fn: () => res(null) }], cancel: () => res(null) });
    });
  },

  // ── 단추 ── 화면을 다시 그릴 것이면 true, 이 화면의 단추가 아니면 undefined
  ACTS: {
    'chest-open'(ctx, box) {
      const id = EX.systems.chests.open(ctx.save, box); if (!id) return false;
      ctx.keep(id); ctx.save_(); this.last = { box, id }; Sound.fanfare('reward', 'achieve');
      return true;
    },
    async 'chest-trade'(ctx, id) {
      const C = EX.systems.chests, open = C.offers(id).filter(o => C.total(ctx.save, o.kind, id) >= o.n); if (!open.length) return false;
      const offer = open.length === 1 ? open[0] : await new Promise(res => UI.open({ title: L('무엇으로 바꿀까요?', 'Trade with what?'), choices: [...open.map(o => ({ label: `${C.kindName(o.kind)} ${o.n}`, fn: () => res(o) })), { label: L('그만둔다', 'Cancel'), fn: () => res(null) }], cancel: () => res(null) }));
      const pay = offer && await this.choose(ctx, id, offer); if (!pay) return false;
      if (!C.trade(ctx.save, id, pay)) return false;
      ctx.keep(id); ctx.save_(); Sound.play('achieve'); UI.toast(L(`${jo(ITEMS[id].n, '을')} 받았습니다. (창고로)`, `Got ${ITEMS[id].n}. (to storage)`));
      return true;
    },
  },
  act(ctx, name, arg) { return Object.hasOwn(this.ACTS, name) ? this.ACTS[name].call(this, ctx, arg) : undefined; },
  guideRow() {
    const C = EX.systems.chests, B = C.B(), T = B.from, box = o => Object.entries(o).map(([id, v]) => `${ITEMS[id].n} ${v}%`).join('·');
    return `<tr><td>🎁 ${L('보물 상자', 'Treasure boxes')}</td><td>${L(`일반·테마 던전에서 쓰러뜨린 적이 ${+(B.drop * 100).toFixed(2)}% 확률로 남긴다. ${T.act.map(([a, o]) => `${a}막부터 ${box(o)}`).join(', ')}. 전용 도구의 주인인 보스는 ${B.boss.chance * 100}% 확률로: ${B.boss.act.map(([a, id]) => `${a}막부터 ${ITEMS[id].n}`).join(', ')}. 의뢰의 보상에도 가끔 붙는다. 성장의 삐딱구리에게서 돈을 내고 연다. 증표나 전용 도구가 하나 나온다.`, `Defeated foes in normal and theme dungeons leave one ${+(B.drop * 100).toFixed(2)}% of the time. ${T.act.map(([a, o]) => `from act ${a} ${box(o)}`).join(', ')}. Bosses that own a signature item ${B.boss.chance * 100}% of the time: ${B.boss.act.map(([a, id]) => `from act ${a} ${ITEMS[id].n}`).join(', ')}. Mission rewards sometimes include one. Pay to open them at Sableye's under Growth. Each holds one token or signature item.`)}</td></tr>`;
  },
};
