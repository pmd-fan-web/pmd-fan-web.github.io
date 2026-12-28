// 던전 안 파트너 한마디 고르기 (표: data/partnertalk.js)
'use strict';

EX.systems.partnerTalk = {
  // 조건 이름마다 판정. c: { save, dungeon, floor, floors, rng }
  TESTS: {
    dungeon: (v, c) => c.dungeon === v,
    first: (v, c) => (c.floor === 1) === v,
    last: (v, c) => (c.floor === c.floors) === v,
    nearEnd: (v, c) => (c.floor === c.floors - 1) === v,
    floorMin: (v, c) => c.floor >= v,
    cleared: (v, c) => !!(c.save.cleared && c.save.cleared[c.dungeon]) === v,
    seen: (v, c) => !!(c.save.story && c.save.story.seen[v]),
    unseen: (v, c) => !(c.save.story && c.save.story.seen[v]),
    ended: (v, c) => EX.systems.partner.ended(c.save) === v,
    bond: (v, c) => EX.systems.partner.bondStage(EX.systems.partner.mon(c.save)) >= v,
    chance: (v, c) => c.rng() < v,
  },
  // 이 시점에 할 말 { id, emo, text }, 없으면 null. said 는 탐험이 들고 다니는 기록이고 고른 줄을 적는다
  pick(at, c, said) {
    const T = EX.data.partnerTalk;
    const size = r => Object.keys(r.when || {}).length;
    const rows = T.rows.filter(r => r.at === at && r.lines.some(l => l[1] !== T.empty)
      && !(r.once === 'run' ? r.id in said : said[r.id] === c.floor)
      && Object.entries(r.when || {}).every(([k, v]) => this.TESTS[k](v, c)));
    if (!rows.length) return null;
    const most = Math.max(...rows.map(size)), best = rows.filter(r => size(r) === most);
    const row = best[Math.floor(c.rng() * best.length)], lines = row.lines.filter(l => l[1] !== T.empty);
    const [emo, text] = lines[Math.floor(c.rng() * lines.length)];
    said[row.id] = c.floor;
    return { id: row.id, emo, text };
  },
};
