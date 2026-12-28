// 던전 정보의 층에 대한 글: 크기와 길
'use strict';

EX.view.floors = {
  SIZES: { small: ['작음', 'Small'], mid: ['보통', 'Medium'], large: ['큼', 'Large'] },
  PATHS: { plain: ['단순', 'Simple'], maze: ['복잡', 'Winding'] },

  note(dg) {
    const S = EX.rules.floors.layout(dg), size = this.SIZES[S.size], path = this.PATHS[S.path], [a, b] = S.rooms;
    return L(`층의 크기: ${size[0]} (방 ${a}~${b}개)${path ? ` · 길: ${path[0]}` : ''}`, `Floor size: ${size[1]} (${a}–${b} rooms)${path ? ` · Paths: ${path[1]}` : ''}`);
  },
  // 지금 있는 곳: 13F, 쉼터
  label: run => (run.rest ? L(`${run.floor}F 뒤 쉼터`, `Rest stop after ${run.floor}F`) : `${run.floor}F`),
  // 한 층에 놓이는 물건과 돈의 수
  finds(dg) {
    const F = EX.rules.floors, r = (a, b) => { const x = F.filled(a, dg), y = F.filled(b, dg); return x === y ? `${x}` : `${x}~${y}`; }, [a, b] = ITEMS_PER_FLOOR;
    return L(`한 층에 아이템 ${r(a, b)}개, 돈 ${r(...EX.data.balance.floorMoney)}무더기`, `${r(a, b)} items and ${r(...EX.data.balance.floorMoney)} money piles per floor`);
  },
};
