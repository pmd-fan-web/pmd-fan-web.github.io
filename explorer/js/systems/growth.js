// 능력치·경험치·보스의 규모: 기존 게임의 모양(maxhp, spe …)으로 옮긴다
'use strict';

EX.systems.growth = {
  // 모습 sp 의 레벨 능력치. 스피드는 본가 종족값 그대로
  stats(sp, lv) {
    const { hp, ...rest } = EX.rules.stats.at(sp, lv);
    return { maxhp: hp, ...rest, spe: DATA.species[sp].b[5] };
  },
  // 화난 상점 켈리몬
  keeper(mul) {
    const { hp, stat, speed } = EX.data.balance.keeper;
    return { maxhp: Math.round(hp * mul), atk: stat, def: stat, spa: stat, spd: stat, spe: speed };
  },
  // 기존 게임의 던전 레벨 → 새 레벨 (balance.js 의 dungeonLevel)
  dungeonLevel(lv) {
    const T = EX.data.balance.dungeonLevel;
    return Number.isFinite(lv) ? Math.round(EX.rules.curve(T.map(r => r[0]), T.map(r => r[1]), lv)) : lv;
  },
  boss(lv, hard) {
    const B = EX.data.balance.boss, hp = EX.rules.curve(B.hp.map(r => r[0]), B.hp.map(r => r[1]), lv);
    return { hp: hp * (hard ? B.hardHp : 1), stat: hard ? B.hardStat : B.stat };
  },
  // 쓰러뜨린 적이 주는 경험치 (팀원 모두 같은 양). 기술을 한 번도 맞히지 않았으면 절반
  reward(foe) {
    const v = EX.rules.exp.reward({ sp: foe.sp, level: foe.lv, byMove: !!foe.hitByMove });
    return Math.max(1, Math.floor(v * EX.data.balance.exp.rate));
  },
  // 저장된 경험치가 그 종의 곡선에 맞는가 확인하고 고친다
  fixExp(sp, lv, exp) {
    const S = EX.rules.stats, lo = S.expFor(sp, lv);
    return exp >= lo && (lv >= EX.data.balance.maxLevel || exp < S.expFor(sp, lv + 1)) ? exp : lo;
  },
};
