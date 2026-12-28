// 상태이상의 데미지: 간격과 양은 원작 표(data/statuses.js)
'use strict';

EX.systems.ailments = {
  LASTING: 9999,   // 원작은 나을 때까지 이어진다
  // 걸렸을 때의 남은 턴. halves: 절반으로 줄이는 것의 수 (보스, 치유리본, 자연회복), cut: 줄이는 비율 (재능 '금방 낫는 몸'). 끝이 없는 독·화상은 줄이는 것이 있을 때만 끝난다
  turns(kind, normal, halves, cut = 0) {
    const B = EX.data.balance, t = normal !== undefined ? normal : halves ? B.shortAilment : cut ? B.longAilment : this.LASTING;
    const left = Math.ceil(t / 2 ** (normal !== undefined ? halves : Math.max(0, halves - 1)));
    return Math.max(1, cut ? Math.round(left * (1 - Math.min(B.talent.maxShake, cut))) : left);   // 재능의 몫은 반올림 (올리면 짧은 잠듦·얼음에는 듣지 않는다)
  },
  row(c) { return EX.data.statuses[c.status === 'psn' && c.tox ? 'tox' : c.status]; },
  // 이 턴에 받는 데미지. 걸린 바로 다음부터 every 턴마다
  tick(c) {
    const r = this.row(c);
    if (!r || !r.damage) return 0;
    c.stTick = c.stTick || 0;
    return c.stTick++ % r.every === 0 ? r.damage : 0;
  },
  // 독이면 HP 가 저절로 차지 않는다. 포이즌힐·맹독구슬처럼 독 데미지를 받지 않으면 찬다
  noRegen(c) { const r = this.row(c); return !!(r && r.noRegen) && !abilityOf(c).poisonHeal && heldOf(c).orb !== c.status; },
};
