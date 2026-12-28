// 던전마다 층의 크기와 길 [크기, 길]. 크기의 칸·방 수는 balance.js 의 floor. 표에 없는 던전(로그라이크·끝없는 던전·오늘의 도전)은 other
'use strict';

EX.data.layouts = {
  other: ['large', 'mixed'],
  forest: ['small', 'plain'], beach: ['small', 'plain'], crystal: ['small', 'maze'], plains: ['mid', 'plain'], flower: ['small', 'plain'], swamp: ['mid', 'maze'],
  volcano: ['mid', 'plain'], resonance: ['small', 'plain'], desert: ['large', 'plain'], frost: ['mid', 'plain'], sunruins: ['mid', 'maze'], storm: ['mid', 'plain'],
  burned: ['small', 'maze'], dark: ['large', 'maze'], crescent: ['small', 'plain'], giantfield: ['large', 'plain'], mine: ['mid', 'maze'], ruins: ['mid', 'maze'],
  canyon: ['large', 'plain'], coronet: ['mid', 'plain'], prism: ['small', 'maze'], sky: ['small', 'plain'], spiral: ['small', 'maze'], summit: ['mid', 'plain'],
  meteor: ['mid', 'plain'], mega: ['small', 'plain'], rift: ['small', 'maze'], ultra: ['large', 'plain'], cliff: ['mid', 'plain'], areazero: ['large', 'plain'],
  abyss: ['mid', 'maze'], zerodeep: ['large', 'maze'],
  // 서브퀘스트와 그 밖의 테마 던전: 탑·연구소·공장·사당·신전은 작고 복잡, 섬·도시·산·동굴은 보통, 숲·설원·하늘길·해저는 큼
  twofist: ['small', 'maze'], genelab: ['small', 'maze'], factory: ['small', 'maze'], shrine: ['small', 'maze'], altar: ['small', 'maze'], seatemple: ['small', 'maze'],
  whirl: ['mid', 'plain'], watercity: ['mid', 'plain'], crystaldeep: ['mid', 'plain'], magma: ['mid', 'plain'],
  seafloor: ['large', 'plain'], skyplain: ['large', 'plain'], crown: ['large', 'plain'], kalos: ['large', 'plain'], hero: ['large', 'plain'],
};
