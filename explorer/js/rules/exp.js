// 경험치와 레벨업
'use strict';

EX.rules.exp = {
  // 누적 경험치로 오르는 레벨. from 아래로는 내려가지 않는다
  levelFor(sp, exp, from = 1) {
    let lv = from;
    while (lv < EX.data.balance.maxLevel && EX.rules.stats.expFor(sp, lv + 1) <= exp) lv++;
    return lv;
  },
  // 경험치 곡선이 다른 종으로 바뀌거나 저장된 값이 레벨과 맞지 않을 때: 레벨은 그대로, 다음 레벨까지의 진행 비율도 그대로
  carry(from, to, level, exp) {
    const S = EX.rules.stats, a = S.expFor(from, level), b = S.expFor(from, level + 1);
    const done = b > a ? Math.max(0, Math.min(0.99, (exp - a) / (b - a))) : 0;
    return Math.floor(S.expFor(to, level) + (S.expFor(to, level + 1) - S.expFor(to, level)) * done);
  },
  // 필요 경험치의 배수가 was 였을 때의 값 → now 일 때의 값. 레벨과 다음 레벨까지의 진행 비율은 그대로 (세이브 변환)
  rescale(sp, level, exp, was, now) {
    const at = (lv, mul) => EX.rules.stats.lateExp(sp, lv, mul), a = at(level, was), done = Math.max(0, Math.min(0.99, (exp - a) / (at(level + 1, was) - a)));
    return Math.floor(at(level, now) + (at(level + 1, now) - at(level, now)) * done);
  },
  // 쓰러뜨린 상대가 주는 경험치. byMove: 기술을 쓴 적이 있는가, fixed: 보스처럼 던전 표가 정한 값
  reward({ sp, level, byMove = true, fixed = null }) {
    if (fixed !== null) return fixed;
    const X = EX.data.balance.exp, y = EX.rules.stats.expYield(sp);
    const v = y + Math.floor(y * (level - 1) / X.perLevel);
    return Math.max(1, byMove ? v : Math.floor(v * X.noMove));
  },
  // 레벨 차: 받는 쪽(level)이 적(foe)보다 높은 만큼 덜 받는 비율
  gap(level, foe) { const G = EX.data.balance.exp.gap; return Math.max(G.min, 1 - G.step * Math.max(0, level - foe)); },
  // 한 마리가 받는다: mon { sp, level, exp } → { gained, exp, level }. boosts: 더 받는 비율(%) 목록, 각각 바탕 값에서 계산한다
  gain(mon, amount, boosts = []) {
    const B = EX.data.balance;
    if (mon.level >= B.maxLevel) return { gained: 0, exp: mon.exp, level: mon.level };
    const more = boosts.reduce((a, p) => a + Math.floor(amount * Math.floor(p * 256 / 100) / 256), 0);
    const exp = Math.min(B.exp.max, mon.exp + amount + more);
    return { gained: exp - mon.exp, exp, level: this.levelFor(mon.sp, exp, mon.level) };
  },
  // 팀 분배: 나누지 않는다. 층에 있는 팀원 모두가 같은 양을 받는다 (boostsOf 는 팀원마다의 boosts)
  share(team, amount, boostsOf = () => []) {
    return team.map(m => this.gain(m, amount, boostsOf(m)));
  },
};
