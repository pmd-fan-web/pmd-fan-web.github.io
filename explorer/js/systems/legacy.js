// 기존 게임에서 이어받은 기록 (docs/design.md "기존 세이브 이어받기"). 세이브를 읽는 일은 town/legacy.js, 여기는 기록을 옮기는 규칙과 '바로 영입'
// s.legacy = { seen 만난 종, recruited 영입했던 종, slots 바로 영입한 종의 재능 칸 수, times 산 횟수, apart 데리고 있던 종 }. 이로치와 메달은 이 게임의 기록(shinyOwned, clears)에 더한다
// 업적은 처음부터 다시 달성하므로 이어받은 seen 은 세지 않는다 (progress.js). 첫 인자 s 는 이 게임의 세이브
'use strict';

EX.systems.legacy = {
  seen: (s, sp) => !!(s.legacy && s.legacy.seen[sp]),
  recruited: (s, sp) => !!(s.legacy && s.legacy.recruited[sp]),
  // 기존 세이브 old 에서 기록만 옮긴다. groups: 메달마다 던전 id 의 목록. 옮긴 수를 돌려준다. 읽을 수 없는 세이브면 null (아무것도 바꾸지 않는다)
  take(s, old, groups) {
    const obj = x => (x && typeof x === 'object' ? x : {}); if (!old || !old.roster || typeof old.roster !== 'object') return null;
    const known = o => Object.keys(obj(o)).filter(k => obj(o)[k] && DATA.species[k]).map(Number), book = list => Object.fromEntries(list.map(k => [k, 1]));
    const roster = known(old.roster), got = [...new Set(roster.flatMap(k => [k, ...preEvos(k)]))].filter(k => !DATA.species[k].fc && !NO_RECRUIT.includes(k));   // 진화 전 모습도 영입한 것으로 (도감과 같다)
    const seen = [...new Set([...known(obj(old.dex).seen).filter(k => !DATA.species[k].fc), ...got])], shiny = [...known(old.shinyOwned), ...roster.filter(k => old.roster[k].shiny)].filter(k => DATA.species[k].sh);
    s.legacy = { seen: book(seen), recruited: book(got), slots: {}, times: {}, apart: book(roster) };
    if (shiny.length) s.shinyOwned = { ...s.shinyOwned, ...Object.fromEntries(shiny.map(k => [k, true])) };
    return { seen: seen.length, recruited: got.length, shiny: new Set(shiny).size, medals: this.medals(s, obj(old.clears), old.roster, groups) };
  },
  // 메달: 다 채운 묶음의 클리어 기록만 옮긴다. 셋을 다 채우면 완전 정복까지 넷으로 센다
  medals(s, clears, roster, groups) {
    let n = 0;
    for (const sp of new Set([...Object.keys(clears), ...Object.keys(roster)].filter(k => DATA.species[k]))) {
      const all = EX.systems.evolve.clearsOf(clears, sp, k => !!roster[k]), done = groups.filter(ids => ids.length && ids.every(id => all[id]));
      if (!done.length) continue;
      n += done.length + (done.length === groups.length ? 1 : 0);
      s.clears = { ...s.clears, [sp]: { ...(s.clears || {})[sp], ...Object.fromEntries(done.flat().map(id => [id, 1])) } };
    }
    return n;
  },
  // 기존 게임에서 진화한 모습과 따로 데리고 있던 종: 그 메달은 진화한 모습에 합치지 않는다
  apart: (s, sp) => !!(s.legacy && (s.legacy.apart || {})[sp]),

  // ── 바로 영입 ──
  price: () => EX.data.balance.legacy.price,
  // 지금 살 수 없는 까닭: none 영입했던 기록이 없음, owned·never 받을 수 없음 (recruit.block), run 탐험 중, money 돈이 모자람. 살 수 있으면 null
  why(s, sp) { return !this.recruited(s, sp) ? 'none' : EX.systems.recruit.block(s, sp) || (s.run ? 'run' : s.money < this.price() ? 'money' : null); },
  // 값을 내고, 합류할 포켓몬 { sp, lv, talents } 을 만든다 (목록에 더하는 일은 부른 쪽). 재능 칸 수는 그 종을 처음 샀을 때의 것
  // 재능은 세이브의 씨앗과 산 횟수로 정해져서, 옛 세이브를 다시 불러와도 바뀌지 않는다
  buy(s, sp) {
    if (this.why(s, sp)) return null;
    const R = EX.rules.talent, B = s.legacy, times = (B.times || {})[sp] || 0, { rng } = R.stream(R.hash([s.talentSeed, 'legacy', sp, times].join('|')));
    const lv = EX.data.balance.start.level, talents = EX.systems.talents.roll(lv, rng, B.slots[sp]);
    s.money -= this.price(); B.slots[sp] = talents.length; B.times = { ...B.times, [sp]: times + 1 };
    return { sp: +sp, lv, ability: defaultAbility(+sp), talents };
  },
};
