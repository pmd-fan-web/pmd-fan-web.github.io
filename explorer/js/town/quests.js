// 거점: 퀘스트의 보상 주기와 고르는 선물. 진행은 systems/quests.js, 화면은 view/town/quests.js
'use strict';

(Tw => {
  const Q = EX.systems.quests;
  // 끝냈는데 아직 주지 않은 보상을 모두 준다. 준 것을 적으므로 두 번 주지 않는다. 결과 글을 lines 에 더한다
  function payQuests(lines) {
    for (const q of Q.unpaid(Tw.save)) {
      const r = Q.reward(Tw.save, q);
      Tw.save.quests.paid[q.id] = true;
      Tw.save.money += r.money;
      if (r.pts) Tw.gainRankPts(r.pts);
      for (const [id, n] of r.items) Tw.storeKeep(id, n);
      lines.push(Tw.questPaidLine(q, r));
    }
    return lines;
  }

  Object.assign(Tw, { payQuests });
})(EX.town);
