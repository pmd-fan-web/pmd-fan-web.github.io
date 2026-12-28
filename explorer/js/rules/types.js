// 타입 상성 (원작 배율). 타입 번호는 1부터, 0은 타입 없음
'use strict';

EX.rules.types = {
  // 방어 타입 하나에 대한 칸: 0 무효, 1 별로, 2 보통, 3 굉장. exposed: 고스트의 노말·격투 무효가 풀린 상태
  matchup(atk, def, exposed = false) {
    if (!atk || !def) return 2;
    const W = EX.data.balance.ghostWall;
    if (!exposed && def === W.ghost && W.attacks.includes(atk)) return 0;
    return +EX.data.matchups[atk - 1][def - 1];
  },
  // 방어 타입 전체: { cells, sum(표시용 판정), mults(곱할 배율, 256 = 1배) }
  // table: 칸의 배율 표
  // special: 기술·날씨가 바꾸는 상성 { cells: { 방어 타입: 칸 }, also: 함께 계산하는 공격 타입 }
  against(atk, defTypes, exposed = false, special = {}, table = EX.data.balance.matchup) {
    const B = EX.data.balance, fix = special.cells || {}, cells = [];
    for (const a of special.also ? [atk, special.also] : [atk]) for (const i of [0, 1]) cells.push(atk && fix[defTypes[i]] !== undefined ? fix[defTypes[i]] : this.matchup(a, defTypes[i], exposed));
    return { cells, sum: cells.slice(1).reduce((s, c) => +B.matchupSum[s][c], cells[0]), mults: cells.filter(c => c !== 2).map(c => table[c]) };
  },
  // 배율 하나로 (표시·AI 용). 굉장과 별로가 겹쳐 보통이 되면 1
  multiplier(atk, defTypes, exposed = false, special = {}) {
    const t = this.against(atk, defTypes, exposed, special);
    return t.sum === 2 ? 1 : t.mults.reduce((a, m) => a * m / 256, 1);
  },
};
