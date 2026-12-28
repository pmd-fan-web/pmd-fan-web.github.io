// 거다이맥스 기술의 글: 효과 한 줄, 기술 정보의 줄, 도감과 가이드의 줄 (표: data/gimmicks.js 의 gmaxMoves)
'use strict';

EX.view.gmax = {
  name: r => L(r.n, r.en),
  // 표의 한 줄 → 효과. 사실과 숫자만
  text(r) {
    const F = EX.data.balance.fixed, st = STAT_NAMES[r.down], ail = (r.ail || []).map(k => STATUS_NAMES[k]), pct = v => Math.round(v * 100), out = [
      r.power && L(`위력 ${r.power} 이상`, `Power ${r.power} or more`),
      r.breaks && L('상대의 특성 무시', "ignores the foe's Ability"),
      r.through && L('방어를 뚫는다', 'hits through protection'),
      r.ail && L(`맞은 상대 ${ail.join('·')}${ail.length > 1 ? ' 중 하나' : ''}`, `inflicts ${ail.join(' or ')}`),
      r.down && L(`맞은 상대의 ${st} -${r.by || 1}`, `foe's ${st} -${r.by || 1}`),
      r.bind && L(`바로 옆의 맞은 상대를 ${F.bindTurns.join('~')}턴 가둔다 (보스 ${F.bindBoss}턴)`, `traps an adjacent foe for ${F.bindTurns.join('–')} turns (bosses ${F.bindBoss})`),
      r.seed && L(`맞은 상대에게 씨뿌리기 (${SEED_TURNS}턴)`, `Leech Seed on the foe (${SEED_TURNS} turns)`),
      r.yawn && L('맞은 상대 하품', 'makes the foe drowsy'),
      r.taunt && L(`맞은 상대 도발 (${TAUNT_TURNS}턴)`, `taunts the foe (${TAUNT_TURNS} turns)`),
      r.pp && L(`맞은 상대의 마지막 기술 PP -${r.pp}`, `foe's last move PP -${r.pp}`),
      r.unwall && L('맞은 상대의 벽을 없앤다', "removes the foe's screens"),
      r.calm && L('필드를 없앤다', 'clears terrain'),
      r.heal && L(`탐험대의 HP ${pct(r.heal)}% 회복${pct(r.heal) > BOSS_HEAL_MAX ? ` (보스 ${BOSS_HEAL_MAX}%)` : ''}`, `team recovers ${pct(r.heal)}% HP${pct(r.heal) > BOSS_HEAL_MAX ? ` (bosses ${BOSS_HEAL_MAX}%)` : ''}`),
      r.cure && L('탐험대의 상태이상 회복', "cures the team's status"),
      r.screen && L(`탐험대에 오로라베일 (${SCREEN_TURNS}턴)`, `Aurora Veil for the team (${SCREEN_TURNS} turns)`),
      r.crit && L(`탐험대의 급소 +${r.crit}`, `team critical hits +${r.crit}`),
    ].filter(Boolean).join(', ');
    return r.chance ? `${r.chance}%: ${out}` : out;
  },
  of: sp => EX.data.gmaxMoves.filter(r => r.sp === +sp),
  // 이 종이 다이맥스해서 이 기술을 쓰면 되는 거다이맥스 기술 (기술 정보). 없으면 빈 글
  moveLine(sp, move) {
    const r = move.c === 1 ? null : EX.systems.gimmickFx.dmax.gmax(sp, move.t);
    return r ? `<div class="md-eff">🔺 ${L('거다이맥스', 'Gigantamax')}: <b>${esc(this.name(r))}</b> · ${esc(this.text(r))}</div>` : '';
  },
  // 도감: 그 종의 줄
  dexHtml(sp) {
    return this.of(sp).map(r => `<h3>${L('거다이맥스 기술', 'G-Max Move')}</h3><p>${typeBadges([r.t])} <b>${esc(this.name(r))}</b> · ${esc(this.text(r))}</p>`).join('');
  },
  // 가이드: 규칙 한 줄과 모든 종의 목록
  guideRow() {
    return `<tr><td>${L('거다이맥스 기술', 'G-Max Moves')}</td><td>${L('아래 포켓몬이 다이맥스하면 그 타입의 공격 기술이 거다이맥스 기술이 된다. 모습·HP·턴 수는 다이맥스와 같다. 효과는 기술이 맞았을 때 나온다.', 'When these Pokémon Dynamax, their attacks of the listed type become G-Max Moves. Appearance, HP and turns are the same as Dynamax. Effects apply when the move hits.')}
      <details><summary>${L('목록', 'List')} (${EX.data.gmaxMoves.length})</summary>${EX.data.gmaxMoves.map(r => `<div><b>${esc(spName(r.sp))}</b> ${typeName(r.t)} · ${esc(this.name(r))}: ${esc(this.text(r))}</div>`).join('')}</details></td></tr>`;
  },
};
