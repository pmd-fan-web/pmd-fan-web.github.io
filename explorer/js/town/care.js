// 거점: 구미·영양제·사탕·특성 바꾸기
'use strict';

(Tw => {
  // 구미 (js/systems/iq.js): IQ·우정이 오르고 가끔 능력치도 오른다
  function eatGummy(id, who) {
    const Q = EX.systems.iq, ch = Tw.mon(who); if (!Tw.ownedCount(id) || !Q.useful(ch, ch.boost, id)) return null;
    Tw.takeItem(id);
    const { boost, ups, gain, learned, stage } = Q.eat(ch, ch.boost, id, Q.bonds(Tw.save, who), Math.random);
    ch.boost = boost; Sound.play('levelup');
    return { ups, gain, learned, stage };
  }
  function takeVitamin(id, who) {
    const k = VITAMINS[id][1], ch = Tw.mon(who);
    ch.boost = ch.boost || {};
    if (!EX.systems.iq.vitOpen(ch, ch.boost, k) || !Tw.ownedCount(id)) return false;
    const bi = Tw.save.bag.findIndex(b => b.id === id);
    if (bi >= 0) Tw.save.bag.splice(bi, 1); else { Tw.save.storage[id]--; if (Tw.save.storage[id] <= 0) delete Tw.save.storage[id]; }
    ch.boost[k] = (ch.boost[k] || 0) + 1;
    Sound.play('levelup');
    return true;
  }

  // 자뭉열매: 마을에서는 늘 HP 가 가득하므로 최대 HP 가 오른다
  function eatSitrus(who) {
    if (!Tw.ownedCount('sitrus')) return 0;
    const up = EX.systems.iq.berryUp(Tw.mon(who), ITEMS.sitrus.fullUp); if (!up) return 0;
    Tw.takeItem('sitrus'); Sound.play('levelup');
    return up;
  }

  // 레벨을 n 올린다 (이상한사탕, 도장의 돈 훈련). 새 기술은 빈 칸에만. 저장하고, 배울 수 있게 된 기술과 넣은 기술을 돌려준다
  function gainLevels(who, n) {
    const ch = Tw.mon(who), sp = ch.sp, learned = [];
    for (let i = 0; i < n; i++) { ch.lv++; learned.push(...learnedAtAll(sp, ch.lv, ch.form).filter(mid => !ch.moves.includes(mid) && !learned.includes(mid))); }
    ch.exp = expFor(sp, ch.lv);   // 그 레벨의 시작 경험치
    const added = learned.filter(mid => ch.moves.length < 4 && ch.moves.push(mid));
    Progress.max('maxLv', ch.lv); Progress.check();
    Sound.play('levelup'); Tw.persist();
    return { learned, added };
  }
  // 특성을 바꾼다 (캡슐·패치 하나를 쓴다)
  function setAbility(ch, need, aid) { Tw.takeItem(need); ch.ability = aid; Sound.play('item'); Tw.persist(); }

  Object.assign(Tw, { eatGummy, takeVitamin, eatSitrus, gainLevels, setAbility });
})(EX.town);
