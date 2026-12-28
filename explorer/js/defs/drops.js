// 공통 표: 던전 목록. (바닥과 적이 남기는 물건은 data/itemgrades.js) defs.js 에서 나눈 것이라 전역 이름을 그대로 쓴다
'use strict';

// 타입 ID: 1노말 2격투 3비행 4독 5땅 6바위 7벌레 8고스트 9강철 10불꽃 11물 12풀 13전기 14에스퍼 15얼음 16드래곤 17악 18페어리
// 목록 순서는 바꾸지 않는다 (SOS 코드가 던전을 목록 번호로 적는다). 화면에는 적 레벨 순으로 보여준다
// 일반·테마 던전이 열리는 때는 퀘스트 표(js/data/quests.js)가 정한다. req: 퀘스트가 없는 던전(끝없는 던전)을 여는 던전. legend: 최종 보스가 전설 포켓몬 중 무작위 하나 (js/dungeon.js에서 후보를 정한다)
const DUNGEONS = [
  { id: 'forest',  n: '작은 숲',        floors: 5,  lv: [3, 7],   types: [12, 7, 1],   mode: 'normal', wx: [['rain', 0.1]], pal: ['#2f5d34', '#4f8a3d', '#8fcf6a', '#6aa84f'] },
  { id: 'beach',   n: '해변 동굴',      floors: 8,  lv: [6, 13],  types: [11, 1, 3],   mode: 'normal', wx: [['rain', 0.3]], pal: ['#3a4f6b', '#5a7fa8', '#e8d9a8', '#d2c08a'] },
  { id: 'crystal', n: '수정 동굴',      floors: 9,  lv: [10, 17], types: [6, 14, 18],  mode: 'normal', wx: [['fog', 0.15]], pal: ['#2c2a4a', '#5b4f9a', '#c9c1f0', '#b0a6e0'] },
  { id: 'plains',  n: '번개 초원',      floors: 10, lv: [12, 20], types: [13, 3, 1, 2], mode: 'normal', wx: [['rain', 0.35], ['sun', 0.15]], pal: ['#5a5a2a', '#8c8a3c', '#d8d27a', '#b9b45e'] },
  { id: 'swamp',   n: '독안개 늪',      floors: 11, lv: [15, 24], types: [4, 12, 11, 7], mode: 'normal', wx: [['rain', 0.3], ['fog', 0.25]], pal: ['#2b3a24', '#4a5e33', '#7d8a52', '#6b7845'] },
  { id: 'volcano', n: '불꽃 화산',      floors: 12, lv: [18, 28], types: [10, 6, 5],   mode: 'normal', wx: [['sun', 0.5], ['sand', 0.15]], pal: ['#4a1f1a', '#8c3a24', '#b9876a', '#9c6c52'] },
  { id: 'desert',  n: '유사 사막',      floors: 12, lv: [22, 32], types: [5, 6, 7],    mode: 'normal', wx: [['sand', 0.65], ['sun', 0.25]], pal: ['#6b4f2a', '#a67c46', '#e8cf96', '#dcbf82'] },
  { id: 'frost',   n: '얼음 산',        floors: 14, lv: [26, 36], types: [15, 11, 9],  mode: 'normal', wx: [['snow', 0.7], ['fog', 0.1]], pal: ['#3b4f63', '#7a99b8', '#dbe8f2', '#bcd0e0'] },
  { id: 'storm',   n: '폭풍의 바다',    floors: 14, lv: [30, 40], types: [11, 13, 3],  mode: 'normal', wx: [['rain', 0.75]], pal: ['#1f2f45', '#3f5f86', '#8fa8c2', '#7c96b2'] },
  { id: 'dark',    n: '어둠의 숲',      floors: 16, lv: [34, 46], types: [8, 17, 4, 14], mode: 'normal', wx: [['fog', 0.5], ['rain', 0.15]], pal: ['#241c33', '#473a63', '#7d6f94', '#655a7c'] },
  { id: 'mine',    n: '강철 광산',      floors: 16, lv: [38, 53], types: [9, 6, 13, 5], mode: 'normal', wx: [['sand', 0.2]], pal: ['#2d2f33', '#5a5f66', '#9ca3ab', '#8a9199'] },
  { id: 'sky',     n: '하늘의 탑',      floors: 20, lv: [52, 66], types: [16, 18, 14, 9, 3], mode: 'normal', mid: { floors: [10], pool: [149, 373] }, wx: [['sun', 0.2], ['rain', 0.2], ['fog', 0.1]], pal: ['#3a3f5c', '#6c74a8', '#e7e2f4', '#c8c2e0'] },
  { id: 'canyon',  n: '용의 협곡',      floors: 18, lv: [44, 62], types: [16, 10, 3, 2], mode: 'normal', wx: [['sun', 0.3], ['sand', 0.2]], pal: ['#4a2323', '#8a3f2f', '#d09a70', '#be8860'] },
  { id: 'summit',  n: '별의 정상',      floors: 25, lv: [62, 80], types: null, mode: 'normal', bosses: [493], mid: { floors: [13], pool: [486] }, wx: [['snow', 0.2], ['fog', 0.2], ['sun', 0.1]], pal: ['#161a33', '#3c3f7a', '#a9a6d8', '#9491c7'] },
  { id: 'trial',   n: '시련의 동굴',    floors: 15, lv: [3, 22],  types: null, mode: 'rogue', wx: [['sand', 0.3]], pal: ['#3b3530', '#6b5f55', '#a99a8a', '#8e7f70'] },
  { id: 'twilight', n: '황혼의 미궁',   floors: 30, lv: [4, 45],  types: null, mode: 'rogue', wx: [['fog', 0.3], ['rain', 0.1]], pal: ['#3a2438', '#6e4468', '#c79ab8', '#b387a6'] },
  { id: 'mystery', n: '불가사의 던전',  floors: 50, lv: [3, 70],  types: null, mode: 'rogue', wx: [['sun', 0.08], ['rain', 0.08], ['sand', 0.08], ['snow', 0.08], ['fog', 0.08]], pal: ['#26324a', '#44597e', '#9fb0cc', '#8395b3'] },
  { id: 'eternal', n: '무한의 회랑',    floors: 100, lv: [3, 100], types: null, mode: 'rogue', wx: [['fog', 0.1], ['sand', 0.05], ['snow', 0.05]], pal: ['#1d0f24', '#4a1f4f', '#d45a8a', '#a8406c'] },
  // 청정의 탑 (v0.102, 원작의 청정숲처럼): 99층, Lv1로 혼자, 가방·지닌 물건 없이 들어간다. 보스 없음. 목록 맨 뒤 (SOS 코드의 던전 번호)
  { id: 'purity', n: '청정의 탑',      floors: 99, lv: [2, 95], types: null, mode: 'rogue', pure: true, startLv: 1, noBoss: true, noMedal: true, wind: 2000, wx: [['fog', 0.08], ['rain', 0.06], ['sun', 0.06], ['snow', 0.04], ['sand', 0.04]], pal: ['#16302a', '#2f6152', '#a8dcc4', '#86c2a8'] },
];
