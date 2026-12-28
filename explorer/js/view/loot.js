// 물건 등급의 글: 가이드의 '던전 아이템 단계' 표, 던전 정보와 도감의 한 줄
'use strict';

EX.view.loot = {
  // 가이드의 표 (한국어·영어 함께)
  guide() {
    const G = EX.systems.loot, T = G.T(), chip = (id, w) => `<span class="dg-item" data-dexitem="${id}">${ITEMS[id].icon} ${esc(ITEMS[id].n)} <i class="dim">${w}%</i></span>`;
    const rows = T.stages.map((_, st) => {
      const t = G.table(st + 1), pct = w => +(w * (1 - t.money)).toFixed(w >= 1 ? 1 : 2), sum = f => pct(t.reduce((n, [id, w]) => n + (f(ITEMS[id], id) ? w : 0), 0));
      const lines = Object.entries(T.grades).map(([g, d]) => {
        const list = t.filter(([id]) => G.grade(id) === g && !ITEMS[id].tm && !ITEMS[id].held && !ITEMS[id].vit).sort((a, b) => b[1] - a[1]);
        return list.length ? `<div><b>${L(d.n, d.en)}</b> <span class="dg-items">${list.map(([id, w]) => chip(id, pct(w))).join('')}</span></div>` : '';
      }).join('');
      return `<details><summary>${G.stageName(st)}</summary>${lines}<div class="dim">${L('영양제', 'Vitamins')} ${sum(i => i.vit)}% · ${L('구미', 'Gummis')} ${sum((i, id) => GUMMIES[id])}% · ${L('지닌 물건', 'Held items')} ${sum(i => i.held)}% · ${L('기술머신', 'TMs')} ${sum(i => i.tm)}% · ${L('돈', 'Money')} ${Math.round(t.money * 100)}%</div></details>`;
    }).join('');
    const row = (n, v) => `<tr><td><b>${n}</b></td><td>${v}</td></tr>`, mix = w => Object.entries(w).map(([g, v]) => `${L(T.grades[g].n, T.grades[g].en)} ${v}%`).join(' · ');
    return `<p>${L('던전 바닥과 적이 떨어뜨리는 물건은 그 던전의 막과 물건의 등급으로 정해진다. 던전마다의 확률은 던전 카드의 ℹ 정보에 있다.', "Items on floors and from foes depend on the dungeon's act and the item's grade. Odds for each dungeon are under ℹ on its card.")}</p>
      ${rows}
      <table class="rules">${row(L('로그라이크', 'Roguelike'), L(`전체 층을 넷으로 나눠 ${T.stages.map(s => s.n).join(' → ')}. 과사열매 ${ROGUE_DROP_MUL.leppa}배, 맥스엘릭서 ${ROGUE_DROP_MUL.elixir}배, 영양제 ${ROGUE_RARE_MUL}배.`, `The floors are split into four: ${T.stages.map(s => s.en).join(' → ')}. Leppa Berries ×${ROGUE_DROP_MUL.leppa}, Max Elixirs ×${ROGUE_DROP_MUL.elixir}, vitamins ×${ROGUE_RARE_MUL}.`))}
      ${row(L('몬스터하우스', 'Monster House'), mix(T.house))}
      ${row(L('구조·탐색 의뢰', 'Rescue and search missions'), L(`${T.mail.chance * 100}% 확률로 물건 하나: ${mix(T.mail.early)}. ${T.mail.lateFrom}막부터 ${mix(T.mail.late)}`, `${T.mail.chance * 100}% chance of an item: ${mix(T.mail.early)}. From act ${T.mail.lateFrom}: ${mix(T.mail.late)}`))}
      ${row(L('수배 의뢰', 'Outlaw missions'), L(`돈 ${T.outlaw.money}배, 물건 하나: ${mix(T.outlaw.item)}`, `Money ×${T.outlaw.money}, one item: ${mix(T.outlaw.item)}`))}
      ${row(L('★우대 의뢰', '★Special missions'), L('돈 2배, 보물 하나, 탐험대 포인트 2배', 'Money ×2, one treasure, double team points'))}
      ${row(L('메가스톤', 'Mega Stones'), L(`${T.megaFrom}막부터, 던전 타입에 맞는 것. 보스·이로치 ${MEGA_RATE.boss * 100}%, 바닥·적·구조 보답 ${MEGA_RATE.floor * 100}%`, `From act ${T.megaFrom}, matching the dungeon's types. Bosses and shinies ${MEGA_RATE.boss * 100}%, floors, foes and rescue rewards ${MEGA_RATE.floor * 100}%`))}
      ${row(L('전용 도구', 'Signature items'), L(`보물 상자와 트레이드. 주인이 보스면 ${EX.data.balance.chest.boss.chance * 100}%로 보물 상자 (로그라이크는 그 도구)`, `Treasure boxes and trades. ${EX.data.balance.chest.boss.chance * 100}% for a treasure box if the boss is the owner (the item itself in roguelikes)`))}
      </table>`;
  },
  // 도감: 바닥에서 나오는 단계
  where(id) {
    if (ITEMS[id].mega) return L(`${MEGA_ACT}막부터 던전에서 아주 드물게 (보스·이로치 ${MEGA_RATE.boss * 100}%)`, `Very rarely in dungeons from act ${MEGA_ACT} (bosses and shinies ${MEGA_RATE.boss * 100}%)`);
    const G = EX.systems.loot, names = G.stagesOf(id).map(i => G.stageName(i)), g = G.grade(id), n = g ? ` · ${L(G.T().grades[g].n, G.T().grades[g].en)}` : '';
    return L(`던전 바닥에서 발견 (${names.join('·')}${n})`, `Found on dungeon floors (${names.join(', ')}${n})`);
  },
  // 던전 정보: 층마다의 단계
  note(dg, hard) {
    const G = EX.systems.loot, out = [];
    for (let f = 1; f <= dg.floors; f++) { const st = G.stage(G.act(dg, f, hard)); if (!out.length || out.at(-1)[0] !== st) out.push([st, f]); }
    return out.length === 1 ? L(`${G.stageName(out[0][0])}의 물건`, `${G.stageName(out[0][0])} items`) : `${L('물건의 단계', 'Item stages')}: ${out.map(([st, f]) => L(`${G.stageName(st)} ${f}층~`, `${G.stageName(st)} from ${f}F`)).join(', ')}`;
  },
};
