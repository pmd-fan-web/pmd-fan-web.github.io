// 던전의 층: 크기와 길 (data/layouts.js, 숫자는 balance.js 의 floor)
'use strict';

EX.rules.floors = {
  // { size, path, w, h, cols, rows, rooms, fill }
  layout(dg) {
    const [size, path] = EX.data.layouts[dg.id] || EX.data.layouts.other;
    return { size, path, ...EX.data.balance.floor[size] };
  },
  // 쉼터가 있는 던전이면 몇 층 뒤인지, 없으면 0. 하드모드·로그라이크에는 없다
  restAt(dg, hard) {
    const R = EX.data.balance.rest;
    return !hard && dg.mode === 'normal' && dg.floors >= R.from ? Math.round(dg.floors * R.at) : 0;
  },
  // 층의 크기에 맞춘 수: 작은 층에는 적·물건·함정이 적다
  filled(n, dg) { return Math.max(1, Math.round(n * this.layout(dg).fill)); },
};
