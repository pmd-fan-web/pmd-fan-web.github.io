// 게임 가이드: 전투 (타입 상성표와 계산기, 데미지와 명중, 기술 범위, 상태이상, 날씨, 필드)
'use strict';

EX.view.guide.chart = {
  mul: m => (Math.round(m * 100) / 100).toString(),
  cls: m => (m >= 1.9 ? 'x4' : m > 1 ? 'x2' : m === 1 ? '' : m >= 0.69 ? 'xh' : m >= 0.49 ? 'xq' : 'x0'),
  head: (t, text) => `<th style="background:${TYPE_COLORS[t - 1]}" title="${typeName(t)}">${text}</th>`,
  html() {
    const T = DATA.types.map((_, i) => i + 1), [none, weak, , good] = EX.data.balance.matchup.map(v => this.mul(v / 256)), short = t => typeName(t).slice(0, L(2, 3));
    const cell = (a, d) => { const m = typeEff(a, [d]); return `<td class="${this.cls(m)}" title="${typeName(a)} → ${typeName(d)}: ×${this.mul(m)}">${m === 1 ? '' : this.mul(m)}</td>`; };
    const pick = (id, first) => `<select id="${id}">${first}${T.map(t => `<option value="${t}">${typeName(t)}</option>`).join('')}</select>`;
    return `<div class="picker-bar">${pick('gc-a', '')}${pick('gc-b', `<option value="">${L('단일 타입', 'Single type')}</option>`)}</div><div id="gc-out"></div>
      <div class="legend"><span class="x2">${good} ${L('효과가 굉장함', 'super effective')}</span><span class="xh">${weak} ${L('효과가 별로', 'not very effective')}</span><span class="xq">${none} ${L('본가에서 무효인 상성', 'immune in the main series')}</span></div>
      <div class="chart-wrap"><table class="type-chart"><tr><th class="corner">${L('공격 ↓ / 방어 →', 'Atk ↓ / Def →')}</th>${T.map(t => this.head(t, short(t))).join('')}</tr>${T.map(a => `<tr>${this.head(a, typeName(a))}${T.map(d => cell(a, d)).join('')}</tr>`).join('')}</table></div>
      <p class="dim">${L('타입이 둘이면 곱한다. 부유·저수 같은 특성은 따로 막는다.', 'Two types multiply. Abilities such as Levitate and Water Absorb block separately.')}</p>`;
  },
  // 고른 타입의 약점과 저항
  wire(box) {
    const a = box.querySelector('#gc-a'), b = box.querySelector('#gc-b'), badge = t => `<span class="type" style="background:${TYPE_COLORS[t - 1]}">${typeName(t)}</span>`;
    const show = () => {
      const types = [...new Set([+a.value, +b.value].filter(Boolean))], groups = {};
      DATA.types.forEach((_, i) => { const m = this.mul(typeEff(i + 1, types)); (groups[m] = groups[m] || []).push(i + 1); });
      box.querySelector('#gc-out').innerHTML = `<table class="combo">${Object.keys(groups).filter(k => k !== '1').sort((x, y) => y - x).map(k => `<tr><td class="${this.cls(+k)}">×${k}</td><td>${groups[k].map(badge).join(' ')}</td></tr>`).join('')}</table>`;
    };
    a.onchange = b.onchange = show; show();
  },
};

EX.view.guide.add('battle', [
  { id: 'types', n: '타입 상성표와 계산기', en: 'Type chart and calculator', html: () => EX.view.guide.chart.html(), wire: box => EX.view.guide.chart.wire(box) },
  { id: 'damage', n: '데미지와 명중', en: 'Damage and accuracy', html() {
    const G = EX.view.guide, B = EX.data.balance, D = B.damage, C = B.convert.crit, at = (k, n) => G.times(G.num(B.stage[k][B.stage.zero + n] / 256, 1)), spread = [D.spread[0], D.spread[0] + D.spread[1]].map(v => v / 65536), sp = G.pct(B.speed.max);
    const line = (k, ns) => ns.map(n => `${n > 0 ? '+' : '−'}${Math.abs(n)} ${at(k, n)}`).join(' · ');
    return G.table(
      [L('데미지', 'Damage'), L(`레벨·위력·공격·방어로 계산한다. 자기 타입 기술 ${D.stab}배, 적응력 2배. ${spread[0]}~${spread[1]}배로 흔들린다. 적이 주는 데미지는 ${G.num(256 / D.enemy)}배.`, `From level, power, Attack and Defense. Own-type moves ×${D.stab}, ×2 with Adaptability. Varies ×${spread[0]}–${spread[1]}. Foes deal ×${G.num(256 / D.enemy)}.`)],
      [L('일반 공격', 'Basic attack'), L(`타입 없는 물리 공격, 위력 ${powText(NORMAL_ATTACK)}. PP를 쓰지 않는다.`, `Typeless physical attack, power ${powText(NORMAL_ATTACK)}. Uses no PP.`)],
      [L('급소', 'Critical'), L(`보통 ${C.base * B.crit.notFemale}%, 잘 맞는 기술 ${C.high * B.crit.notFemale}%, 급소율 한 단계마다 +${B.critStage}%. 데미지 ${D.crit}배, 스나이퍼 2.25배.`, `${C.base * B.crit.notFemale}%, or ${C.high * B.crit.notFemale}% for high-crit moves, +${B.critStage}% per crit stage. Damage ×${D.crit}, ×2.25 with Sniper.`)],
      [L('스피드', 'Speed'), L(`본가의 종족값 그대로, 레벨로 변하지 않는다. 상대의 2배면 명중 +${sp}, 절반이면 −${sp}. 도구·특성·알칼로이드로 바뀌고, 마비는 절반. 반드시 맞는 기술에는 상관없다.`, `The main series base stat, the same at every level. Twice the foe's: accuracy +${sp}; half: −${sp}. Items, Abilities and Carbos change it; paralysis halves it. Sure-hit moves ignore it.`)],
      [L('능력 단계', 'Stat stages'), `−${B.change.max} ~ +${B.change.max}<br>${L('공격', 'Attack')} ${line('atk', [2, 4, -1])}<br>${L('방어', 'Defense')} ${line('def', [1, 4, -1])}<br>${L('명중', 'Accuracy')} ${line('acc', [1, 2, -1])}<br>${L('회피', 'Evasion')} ${L('상대의 명중', "foe's accuracy")} +1 ${at('eva', 1)}<br>${L('스피드', 'Speed')} ${L(`한 단계 차이마다 명중 ${B.speed.perStage * 100}%`, `${B.speed.perStage * 100}% accuracy per stage of difference`)}`],
      [L('풀리는 때', 'Reset'), L(`층을 옮기거나 능력 리셋 함정을 밟으면 풀린다. 턴으로는 풀리지 않는다. 싫은소리처럼 배율로 내리는 기술은 따로 곱한다. 최저 ${B.change.minMul * 100}%.`, `Lasts until the next floor or a stat-reset trap, not by turns. Moves like Screech multiply separately, down to ${B.change.minMul * 100}%.`)],
      [L('혼자일 때', 'Solo'), L(`동료 없이 들어가면 받는 데미지 ${SOLO_DMG_MUL}배, HP를 뺀 능력치 ${SOLO_STAT_MUL}배.`, `Entering without teammates: damage taken ×${SOLO_DMG_MUL}, stats other than HP ×${SOLO_STAT_MUL}.`)]);
  } },
  { id: 'ranges', n: '기술 범위', en: 'Move ranges', html() {
    const G = EX.view.guide, M = DATA.moves, E = EX.data.balance.explode, K = EX.data.rangeKinds, diag = n => EX.rules.body.reach(n, 1, 1);
    return G.table(
      [L('앞', 'Front'), L(`앞 ${K.f.reach}칸. 선공기는 앞 ${K.quick.reach}칸.`, `${K.f.reach} tile ahead. Priority moves: ${K.quick.reach}.`)],
      [L('원거리', 'Ranged'), L(`직선 ${K.p.reach}칸, 대각선 ${diag(K.p.reach)}칸의 첫 적. 같은 편은 지나간다. 관통 기술은 그 줄의 적 모두.`, `The first foe within ${K.p.reach} tiles in a line (${diag(K.p.reach)} diagonally), passing allies. Piercing moves hit every foe in the line.`)],
      [L('주변', 'Around'), L(`둘레 ${K.r.reach}칸, 대각선 ${diag(K.r.reach)}칸의 모든 적.`, `Every foe within ${K.r.reach} tiles (${diag(K.r.reach)} diagonally).`)],
      [L('자신', 'Self'), L('자신이나 팀. 기술 정보에 적혀 있다.', 'The user or the team, as its info says.')],
      [esc(M[120].n), L(`고정 데미지 ${M[120].p}, ${esc(jo(M[153].n, '은'))} ${M[153].p}. 자신과 같은 편은 지금 HP의 1/${E.team}을 잃는다. HP가 ${E.minHp * 100}%보다 적으면 쓸 수 없다.`, `Fixed ${M[120].p} damage; ${esc(M[153].n)} ${M[153].p}. The user and its team lose 1/${E.team} of their current HP. Can't be used below ${E.minHp * 100}% HP.`)],
      [L('반동', 'Recoil'), L('본가의 절반.', 'Half of the main series.')],
      [L('⚑ 던전 규칙', '⚑ Dungeon rule'), L('모으기·난동처럼 던전에서 다르게 움직이는 기술과 특성의 설명에 붙는다. 특성이 발동하면 메시지에 [특성 이름]이 나온다.', 'Marks moves and Abilities that work differently in dungeons, such as charging or rampage. When an Ability triggers, the log shows [Ability name].')]);
  } },
  { id: 'status', n: '상태이상', en: 'Status conditions', html() {
    const G = EX.view.guide, S = EX.data.statuses, no = k => S[k].noTypes.map(typeName).join('·'), span = k => S[k].turns.join('~'), B = EX.data.balance, TV = B.talent.values.shake.filter(v => v !== null), shake = v => Math.round(B.longAilment * (1 - v / 100));
    const lasting = L(`고치거나 층을 옮길 때까지. 치유리본·자연회복·보스는 ${B.shortAilment}턴, 재능 금방 낫는 몸은 ${shake(TV[0])}~${shake(TV.at(-1))}턴`, `Until cured or the next floor. ${B.shortAilment} turns with a Heal Ribbon, Natural Cure or for bosses; ${shake(TV[0])}–${shake(TV.at(-1))} with the talent Quick Recovery`);
    // 줄: 상태, 효과, 이어지는 때, 안 걸리는 타입
    return G.table([
      ['☠ ' + L('독', 'Poison'), L(`${S.psn.every}턴마다 ${S.psn.damage}, 맹독은 ${S.tox.every}턴마다 ${S.tox.damage} 데미지. 자연 회복 없음`, `${S.psn.damage} damage every ${S.psn.every} turns, toxic ${S.tox.damage} every ${S.tox.every}. No natural healing`), lasting, no('psn')],
      ['🔥 ' + L('화상', 'Burn'), L(`${S.brn.every}턴마다 ${S.brn.damage} 데미지, 주는 데미지 ${G.num(EX.data.balance.damage.burn / 256, 1)}배`, `${S.brn.damage} damage every ${S.brn.every} turns, damage dealt ×${G.num(EX.data.balance.damage.burn / 256, 1)}`), lasting, no('brn')],
      ['⚡ ' + L('마비', 'Paralysis'), L('25% 확률로 행동 불가, 스피드 절반', '25% chance to lose a turn, Speed halved'), L(`${S.par.turns}턴`, `${S.par.turns} turns`), no('par')],
      ['💤 ' + L('잠듦', 'Sleep'), L('행동 불가', "Can't act"), L(`${span('slp')}턴`, `${span('slp')} turns`), ''],
      ['❄ ' + L('얼음', 'Freeze'), L('행동 불가. 공격받으면 30%로 녹는다. 쾌청이면 걸리지 않는다', "Can't act. 30% to thaw when hit. Never in harsh sun"), L(`${span('frz')}턴`, `${span('frz')} turns`), no('frz')],
      ['? ' + L('혼란', 'Confusion'), L('50% 확률로 엉뚱한 쪽으로 움직이고 공격한다', '50% chance to move or attack in a random direction'), L(`${span('cnf')}턴`, `${span('cnf')} turns`), ''],
      [L('풀죽음', 'Flinch'), L('다음 행동을 못 한다', 'Loses its next action'), L('1번', 'Once'), ''],
    ].map(([name, does, lasts, types]) => [name, `${does}<br><span class="dim">${lasts}${types ? ` · ${L('안 걸리는 타입', 'Immune')}: ${types}` : ''}</span>`])) + `<p class="dim">${L('치료씨와 회복약은 바로 고친다. 보스는 절반만 앓는다. 재능 금방 낫는 몸은 모든 상태이상의 턴을 줄인다.', 'Heal Seeds and Full Heals cure at once. Bosses suffer for half as long. The talent Quick Recovery shortens every condition.')}</p>`;
  } },
  { id: 'weather', n: '날씨', en: 'Weather', html() {
    const G = EX.view.guide, at = DUNGEONS.filter(d => !d.daily && d.wx && d.wx.length);
    return G.table(Object.values(WEATHERS).map(w => [`${w.icon} ${esc(w.n)}`, esc(w.d)]))
      + `<p class="dim">${L('가뭄·잔비·모래날림·눈퍼뜨리기는 날씨를 바꾸고, 날씨부정과 에어록은 효과를 없앤다.', 'Drought, Drizzle, Sand Stream and Snow Warning change it; Cloud Nine and Air Lock cancel its effects.')}</p>`
      + G.more(L('던전마다의 날씨', 'Weather by dungeon'), G.table(at.map(d => [esc(d.n), d.wx.map(([w, p]) => `${WEATHERS[w].icon} ${esc(WEATHERS[w].n)} ${G.pct(p, 0)}`).join(' · ')])));
  } },
  { id: 'terrain', n: '필드', en: 'Terrain', html() {
    const G = EX.view.guide;
    return G.table(Object.values(TERRAINS).map(w => [`${w.icon} ${esc(w.n)}`, esc(w.d)]),
      [[L('깔리는 때', 'Set by'), L(`필드 기술이나 그래스메이커 같은 특성. ${TERRAIN_TURNS}턴 이어지고 층을 옮기면 사라진다. 날씨와 함께 있을 수 있다.`, `Terrain moves, or Abilities such as Grassy Surge. Lasts ${TERRAIN_TURNS} turns or until the next floor. Can coexist with weather.`)],
        [L('떠 있으면', 'Airborne'), L('비행 타입과 부유 특성은 필드의 효과를 받지 않는다.', 'Flying types and Levitate are unaffected.')],
        [L('대지의파동', 'Terrain Pulse'), L('필드의 타입이 되고 위력 2배.', "Takes the terrain's type, power ×2.")]]);
  } },
]);
