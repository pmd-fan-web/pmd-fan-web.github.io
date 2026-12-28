// 재능의 조각: 등급 표시, 칸 하나, 네 칸. 상태 창·동료 화면·영입 창·도장이 함께 쓴다
'use strict';

EX.view.talents = {
  grade: g => `<b class="tal-grade g${g}">${EX.data.talentGrades[g]}</b>`,
  // 칸 하나. row 가 없으면 빈 칸, end: 오른쪽에 붙일 것
  slot(row, end = '', cls = '') {
    const S = EX.systems.skills;
    if (!row) return `<div class="tal empty ${cls}"><div class="grow dim">${L('빈 칸', 'Empty slot')}</div>${end}</div>`;
    return `<div class="tal ${cls}">${this.grade(row.grade)}<div class="grow"><b>${esc(S.name(row))}</b><div class="dim tiny">${esc(S.desc(row))}</div></div>${end}</div>`;
  },
  // mon 의 모든 칸. end(칸 번호): 오른쪽에 붙일 것, cls(칸 번호)
  slots(mon, end = () => '', cls = () => '') {
    const T = EX.systems.talents, list = mon.talents || [];
    return `<div class="tal-list">${Array.from({ length: T.B().slots }, (_, i) => this.slot(list[i] && T.get(list[i].id), end(i), cls(i))).join('')}</div>`;
  },
  html: mon => `<div class="tal-box"><b>${L('재능', 'Talents')}</b>${EX.view.talents.slots(mon)}</div>`,

  // ── 가이드의 줄 ──
  guideRows() {
    const T = EX.systems.talents, B = T.B(), D = B.drop, pc = ([d]) => Math.round(d.chance * 100), mats = T.materials().map(id => esc(ITEMS[id].n)).join('·');
    return `<tr><td>🌟 ${L('재능', 'Talents')}</td><td>${L(`포켓몬마다 최대 ${B.slots}칸. 합류할 때 무작위로 붙고, 레벨이 높은 적일수록 칸이 많고 등급이 높다. 등급은 ${EX.data.talentGrades.join('·')} 순으로 높다. 같은 재능은 한 칸만. 오늘의 도전과 청정의 탑에서는 듣지 않는다.`, `Up to ${B.slots} slots per Pokémon. Rolled when it joins; higher-level foes have more slots and better grades. Grades from low to high: ${EX.data.talentGrades.join(', ')}. No duplicates. They don't work in the Daily or the Purity Tower.`)}</td></tr>
      <tr><td>🥋 ${L('특훈', 'Training')}</td><td>${L(`도장에서 재료를 내고 고른 칸을 다시 뽑는다. 빈 칸도 골라서 채운다. 재료는 빈 칸 ${B.cost[0]}개, 등급 ${EX.data.talentGrades.join('·')}인 칸 ${B.cost.slice(1).join('·')}개. 등급 고정은 재능만 다시 뽑고 재료 ${B.lockCost}배. 재료(${mats})는 엔딩 뒤 적 레벨 ${D.minLv} 이상인 층의 바닥(층마다 ${pc(D.floor)}%)·보스와, 그런 곳의 의뢰 보상(${pc(D.mail)}%)에서 나온다.`, `At the dojo, spend materials to reroll the slot you choose, or fill an empty one. Costs ${B.cost[0]} for an empty slot and ${B.cost.slice(1).join(', ')} for a slot at grade ${EX.data.talentGrades.join(', ')}. Keep grade rerolls only the talent for ${B.lockCost}× materials. Materials (${mats}) come from floors with foes at Lv${D.minLv} or higher after the ending (${pc(D.floor)}% per floor), their bosses, and mission rewards there (${pc(D.mail)}%).`)}</td></tr>`;
  },
};
