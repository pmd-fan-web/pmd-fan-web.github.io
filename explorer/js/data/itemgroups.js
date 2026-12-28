// 물건의 갈래. 물건이 어느 갈래인지는 defs/trade.js 의 itemGroup. 던전 정보와 창고가 이 순서로 보인다
'use strict';

EX.data.itemGroups = [
  { id: 'heal', n: '회복·음식', en: 'Healing & food' }, { id: 'berry', n: '열매', en: 'Berries' }, { id: 'throw', n: '던지는 도구', en: 'Thrown items' },
  { id: 'misc', n: '씨앗·구슬·기타', en: 'Seeds, orbs & more' }, { id: 'gummy', n: '구미', en: 'Gummis' }, { id: 'rare', n: '희귀', en: 'Rare' },
  { id: 'held', n: '지닌 물건', en: 'Held items' }, { id: 'tm', n: '기술머신', en: 'TMs' },
];
