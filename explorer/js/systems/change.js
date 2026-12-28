// 능력 변화 가운데 단계와 따로 쌓이는 배율 (원작의 싫은소리·애교부리기 등). c.statMuls[능력 번호] = { m 배율 }. 단계처럼 층을 옮기면 풀린다
'use strict';

EX.systems.change = {
  // 상대의 능력을 떨어뜨리는 기술인가 / 아직 더 떨어뜨릴 수 있는가 (AI 가 묻는다. limit: 단계를 노리는 한도)
  lowers: m => !!m.scMul || (!m.ss && (m.sc || []).some(([, n]) => n < 0)),
  canLower(m, target, limit) {
    return (m.sc || []).some(([st, n]) => n < 0 && (target.stages[st] || 0) > -limit) || (m.scMul || []).some(([st]) => this.mul(target, st) > EX.data.balance.change.minMul);
  },
  mul(c, stat) { const e = c.statMuls && c.statMuls[stat]; return e ? e.m : 1; },
  // 배율을 더 곱한다. 하한에 닿아 있으면 false
  apply(c, stat, m) {
    const B = EX.data.balance.change, old = this.mul(c, stat), now = Math.max(B.minMul, old * m);
    c.statMuls = { ...(c.statMuls || {}), [stat]: { m: now } };
    return now !== old;
  },
  // 층을 옮길 때, 능력 리셋 함정, 부활: 단계, 배율, 급소 집중을 모두 지운다
  reset(c) { c.stages = {}; c.statMuls = {}; c.critBoost = 0; },
  any(c) { return Object.values(c.stages || {}).some(v => v) || Object.keys(c.statMuls || {}).length > 0 || !!c.critBoost; },
  clear(c) { c.statMuls = {}; },
  // 단계의 새 값. own: 자기 공격 기술의 반동 (그 기술이 내리는 만큼에서 멈춘다)
  stage(now, n, own) {
    const max = EX.data.balance.change.max, v = own ? EX.rules.moves.selfStage(now, n) : now + n;
    return Math.max(-max, Math.min(max, v));
  },
};
