// 배틀 기믹의 화면: 게이지, 버튼, 고르는 창, 커진 그림과 결정, 테라 타입 바꾸기. 어디서 열렸는지에 기대지 않는다
'use strict';

EX.view.gimmick = {
  // ── 던전: 글과 창 ──
  why(k, run) {
    return ({
      none: L('쓸 수 있는 배틀 기믹이 없다.', 'No battle gimmick to use.'),
      gauge: L(`기믹 게이지가 모자란다! ${EX.systems.gimmicks.pct(run)}%`, `The gimmick gauge isn't full! (${EX.systems.gimmicks.pct(run)}%)`),
      busy: L('지금은 쓸 수 없다!', "Can't use it now!"),
      room: L('둘레 3×3칸에 벽과 적이 없어야 한다!', 'The 3×3 area around must have no walls or foes!'),
      on: L('이미 쓰고 있다!', 'Already in use!'),
      move: L('바탕이 될 기술이 없다! (같은 타입의 공격 기술)', 'No attack of that type to use it with!'),
      aim: L('통하는 적이 닿는 곳에 없다!', 'No foe in reach that it would affect!'),
    })[k];
  },
  // 여럿 중 하나를 고르거나, 쓰는 중인 기믹을 푼다
  choose(list, run, nm, pick) {
    const G = EX.systems.gimmicks, full = G.full(run);
    UI.open({
      title: L(`배틀 기믹 · 게이지 ${G.pct(run)}%`, `Battle gimmick · gauge ${G.pct(run)}%`),
      choices: [...list.map(c => {
        const row = G.active(c) || G.of(c), face = portraitImg(looksOf(c), 'portrait xs', 'Normal', c.shiny);
        return { label: `${face} ${esc(nm(c))} ${row.icon} ${G.name(row)}${c.gim ? ` <span class="dim">${L(`${c.gim.left}턴 남음 · 푼다`, `${c.gim.left} turns left · end it`)}</span>` : ''}`, disabled: !c.gim && !full, fn: () => setTimeout(() => pick(c), 0) };
      }), { label: L('그만둔다', 'Cancel'), fn: () => {} }],
      cancel: () => {},
    });
  },

  // Z기술의 바탕 기술을 고른다. list: 던전의 shots, forget: 동료에게 시켜 둔 것을 거두는 일
  chooseMove(c, list, nm, pick, forget) {
    const row = EX.systems.gimmicks.of(c);
    UI.open({
      title: `${row.icon} ${esc(nm(c))} · ${EX.systems.gimmicks.name(row)}`,
      choices: [...list.map(s => {
        const m = s.shot.move, foes = s.targets.length ? `${L('상대', 'Target')} ${esc(nm(s.targets[0]))}${s.targets.length > 1 ? L(` 외 ${s.targets.length - 1}`, ` +${s.targets.length - 1}`) : ''}` : L('지금은 닿는 적이 없다', 'No foe in reach now');
        return { label: `${typeBadges([m.t])} ${esc(DATA.moves[s.id].n)} → ${esc(m.n)}`, sub: `${L('위력', 'Pow')} ${powText(m)} · ${rangeShort(s.id)} · PP ${c.moves[s.slot].pp} · ${foes}`, disabled: c.player && !s.value, fn: () => setTimeout(() => pick(s), 0) };
      }), ...(forget ? [{ label: L('시킨 것을 거둔다', 'Call it off'), fn: forget }] : []), { label: L('그만둔다', 'Cancel'), fn: () => {} }],
      cancel: () => {},
    });
  },
  // Z기술의 연출: 새로 붙은 바탕 기술의 이펙트를 키운다 (번쩍임과 Z기술만의 큰 이펙트는 view/bigfx.js 가 넣는다)
  grow(list, from, c) {
    const G = EX.systems.gimmicks, Z = G.num(G.of(c));
    for (const f of list.slice(from)) if (f.kind === 'sheet' && !f.big) f.scale = (f.scale || 1) * Z.grow;
  },

  // ── 던전: 상태 창과 버튼 ──
  key: (run, team) => `${EX.systems.gimmicks.pct(run)}:${team.map(c => (c.gim ? c.gim.id + c.gim.left : c.held)).join()}`,
  hud(run, team, nm) {
    const G = EX.systems.gimmicks, on = team.filter(c => c.gim), pct = G.pct(run);
    const now = on.map(c => { const r = G.active(c); return `<span class="eff good" title="${esc(nm(c))}">${r.icon}${c.gim.type ? typeName(c.gim.type) : G.name(r)} ${c.gim.left}</span>`; }).join(' ');
    return `<span class="gimmick${pct >= 100 ? ' full' : ''}" title="${L('기믹 게이지: 데미지를 주고받으면 찬다', 'Gimmick gauge: fills as damage is dealt and taken')}">${L('기믹', 'Gimmick')} <b>${pct}</b>%<span class="bar"><i style="width:${pct}%"></i></span>${now}</span>`;
  },
  button(b, run, team) {
    if (!b) return;
    const G = EX.systems.gimmicks, can = team.filter(c => c.gim || G.of(c)), on = can.some(c => c.gim);
    b.hidden = !can.length;
    b.classList.toggle('on', !on && G.full(run)); b.classList.toggle('empty', !on && !G.full(run));
  },

  // ── 던전: 그림 ──
  GROW: 400,
  // 지금 몇 배로 그리는가
  scale(c, t) { return c.big ? 1 + EX.data.balance.gimmick.dmax.draw * Math.max(0, Math.min(1, (t - c.gim.at) / this.GROW)) : 1; },
  lift(c, t) { return Math.round((this.scale(c, t) - 1) * 14); },
  scaled(ctx, c, t, cx, cy, draw) {
    const k = this.scale(c, t); if (k === 1) return draw(cx, cy);
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(cx, cy); ctx.scale(k, k); draw(0, 0); ctx.restore();
  },
  under(ctx, c, t, cx, cy) {
    if (!c.big || c.dead) return;
    const r = TILE * (c.big + 0.45) * (0.96 + 0.04 * Math.sin(t / 220));
    ctx.save(); ctx.fillStyle = '#ff2f6440'; ctx.strokeStyle = '#ff6f94b0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy + 6, r, r * 0.8, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
  },
  // 테라스탈: 머리 위의 결정, 그 밖의 기믹: 도는 빛
  over(ctx, c, t, cx, cy) {
    const ready = c.gimReady != null && !c.gimUsed;   // Z기술을 예고한 보스
    if ((!c.gim && !ready) || c.dead) return;
    const G = EX.systems.gimmicks, row = G.active(c) || G.of(c); if (!row) return;
    ctx.save();
    if (c.gim && c.gim.type) this._crystal(ctx, cx, cy - 21 + Math.sin(t / 300) * 1.5, TYPE_COLORS[c.gim.type - 1]);
    else for (let k = 0; k < 3; k++) { const a = t / 420 + k * 2.094; ctx.fillStyle = row.color; ctx.fillRect(Math.round(cx + Math.cos(a) * 13), Math.round(cy - 4 + Math.sin(a) * 8), 2, 2); }
    ctx.restore();
  },
  _crystal(ctx, x, y, color) {
    ctx.fillStyle = color; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x + 6, y - 1); ctx.lineTo(x, y + 5); ctx.lineTo(x - 6, y - 1); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff90'; ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x + 2, y - 1); ctx.lineTo(x, y + 5); ctx.lineTo(x - 6, y - 1); ctx.closePath(); ctx.fill();
  },

  // ── 마을: 테라 타입 ──
  // plain 이면 단추 없이
  teraRow(s, mon, plain) {
    const G = EX.systems.gimmicks, n = G.pieces(s);
    return `<div class="row"><span class="grow">${L('테라 타입', 'Tera Type')} ${typeBadges([G.teraOf(mon)])}</span>${plain ? '' : `<button class="btn sm" data-act="tera" data-arg="${mon.id}" ${n >= G.teraCost() ? '' : 'disabled'}>${L('바꾸기', 'Change')} <span class="dim">${esc(ITEMS.terapiece.n)} ${G.teraCost()}/${n}</span></button>`}</div>`;
  },
  // 바꿀 타입을 고르는 창. 바뀌었으면 done()
  pickTera(s, id, done) {
    const G = EX.systems.gimmicks, mon = EX.systems.roster.find(s, id); if (!mon) return;
    const now = G.teraOf(mon), n = G.pieces(s), cost = G.teraCost();
    UI.open({
      title: `${esc(EX.systems.partner.nameOf(mon))} · ${L('테라 타입', 'Tera Type')}`, wide: true,
      html: `<p>${L('지금', 'Now')} ${typeBadges([now])} · ${esc(ITEMS.terapiece.n)} ${L(`${cost}개를 쓴다`, `costs ${cost}`)} <span class="dim">(${L('가진 수', 'owned')} ${n})</span></p>
        <div class="tera-grid">${DATA.types.map((t, i) => `<button class="btn sm" data-tera="${i + 1}" style="--tc:${TYPE_COLORS[i]}" ${i + 1 === now || n < cost ? 'disabled' : ''}>${esc(t)}</button>`).join('')}</div>`,
      onOpen: (box, m) => box.addEventListener('click', e => {
        const b = e.target.closest('[data-tera]'); if (!b) return;
        const type = +b.dataset.tera;
        UI.close(m);
        if (!G.changeTera(s, id, type)) return;
        UI.toast(L(`테라 타입이 ${jo(typeName(type), '으로')} 바뀌었습니다.`, `Tera Type changed to ${typeName(type)}.`)); done();
      }),
      choices: [{ label: L('그만둔다', 'Cancel'), fn: () => {} }], cancel: () => {},
    });
  },
};
