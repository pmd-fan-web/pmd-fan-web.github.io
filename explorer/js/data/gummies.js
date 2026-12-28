// 구미 한 줄 = { id, t 타입 번호 (0 이면 모든 타입이 똑같이 좋아한다), n, en, run 끝없는 던전에서 그 탐험 동안 오르는 능력치, icon }
// 오르는 IQ 와 차는 배는 iqtables.js, 능력치가 오르는 확률과 양은 balance.js 의 iq
// 한국어 이름은 원작의 영어 이름을 옮긴 것이다 (정식 이름 미확보). 페어리는 원작에 없어 새로 만들었다. 무지개구미는 원작의 원더구미(Wonder Gummi) 자리
'use strict';

EX.data.gummies = [
  { id: 'whitegummy', t: 1, n: '하양구미', en: 'White Gummi', run: ['maxhp'], icon: '⚪' },
  { id: 'redgummy', t: 10, n: '빨강구미', en: 'Red Gummi', run: ['atk'], icon: '🔴' },
  { id: 'bluegummy', t: 11, n: '파랑구미', en: 'Blue Gummi', run: ['spa'], icon: '🔵' },
  { id: 'grassgummy', t: 12, n: '풀빛구미', en: 'Grass Gummi', run: ['spd'], icon: '🌿' },
  { id: 'yellowgummy', t: 13, n: '노랑구미', en: 'Yellow Gummi', run: ['def'], icon: '🟡' },
  { id: 'cleargummy', t: 15, n: '투명구미', en: 'Clear Gummi', run: ['spd'], icon: '🧊' },
  { id: 'orangegummy', t: 2, n: '주황구미', en: 'Orange Gummi', run: ['atk'], icon: '🟠' },
  { id: 'pinkgummy', t: 4, n: '분홍구미', en: 'Pink Gummi', run: ['spe'], icon: '🩷' },
  { id: 'browngummy', t: 5, n: '갈색구미', en: 'Brown Gummi', run: ['atk'], icon: '🟤' },
  { id: 'skygummy', t: 3, n: '하늘구미', en: 'Sky Gummi', run: ['spe'], icon: '🩵' },
  { id: 'goldgummy', t: 14, n: '금빛구미', en: 'Gold Gummi', run: ['spa'], icon: '🏵️' },
  { id: 'greengummy', t: 7, n: '초록구미', en: 'Green Gummi', run: ['spd'], icon: '🟢' },
  { id: 'graygummy', t: 6, n: '회색구미', en: 'Gray Gummi', run: ['def'], icon: '🩶' },
  { id: 'purplegummy', t: 8, n: '보라구미', en: 'Purple Gummi', run: ['spa'], icon: '🟣' },
  { id: 'royalgummy', t: 16, n: '남색구미', en: 'Royal Gummi', run: ['maxhp'], icon: '🟦' },
  { id: 'blackgummy', t: 17, n: '검정구미', en: 'Black Gummi', run: ['atk'], icon: '⚫' },
  { id: 'silvergummy', t: 9, n: '은빛구미', en: 'Silver Gummi', run: ['def'], icon: '🔘' },
  { id: 'fairygummy', t: 18, n: '벚꽃구미', en: 'Fairy Gummi', run: ['maxhp'], icon: '🌸' },
  { id: 'rainbowgummy', t: 0, n: '무지개구미', en: 'Wonder Gummi', run: ['maxhp', 'atk', 'def', 'spa', 'spd', 'spe'], icon: '🌈' },
];
