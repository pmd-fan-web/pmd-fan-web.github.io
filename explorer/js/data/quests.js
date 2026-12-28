// 퀘스트 표. 한 줄 = 퀘스트 하나. 줄기(main, theme)는 적힌 순서가 나아가는 순서다 (docs/story-outline.md 5·6절)
//   id       세이브와 문서에 남는 이름 (바꾸지 말 것). 이야기 장면(js/scenes.js)의 id 이기도 하다
//   kind     종류 (아래 questKinds)
//   act      막 1~6
//   after    앞선 퀘스트. 끝내면 이 퀘스트가 열리고 던전에 들어갈 수 있다
//   dg       던전. 없으면 아직 만들지 않은 자리라서 건너뛰어 다음 퀘스트로 이어진다
//   lv       권장 레벨. 화면에는 보이지 않고 막지도 않는다. 모자라면 서브퀘스트를 권하는 한마디(questHints)의 기준으로만 쓴다
//   by       의뢰: 도감 번호 (null 은 게시판이나 소문). via 는 어디서 들어왔는가
//   reward   처음 끝냈을 때 한 번. grade: balance.js 의 quest.grades (탐험대 포인트·돈·물건). 보물 상자의 등급도 거기에 있다,
//            items: [[물건, 개수]], pick: 고르는 물건의 종류 (systems/quests.js 의 CHOICES). pick 은 다른 보상과 함께 적지 않는다
'use strict';

// 종류. line: 줄기 (끝내야 이야기가 이어진다)
EX.data.questKinds = {
  main: { line: true, n: '메인퀘스트', en: 'Main quest' },
  theme: { line: true, n: '외전', en: 'Side story' },   // 줄기에 끼는 테마 던전
  side: { n: '서브퀘스트', en: 'Side quest' },
};

EX.data.quests = [
  // 제1막
  { id: 'ch1', kind: 'main', act: 1, after: null, dg: 'forest', lv: 5, by: 441, reward: { items: [['boxbronze', 1]] } },
  { id: 'ch2', kind: 'main', act: 1, after: 'ch1', dg: 'beach', lv: 8, by: 441 },
  { id: 'ch3', kind: 'main', act: 1, after: 'ch2', dg: 'crystal', lv: 11, by: 441, reward: { items: [['boxbronze', 1]] } },
  { id: 'ch4', kind: 'main', act: 1, after: 'ch3', dg: 'plains', lv: 13, by: 441 },
  { id: 'side_flower', kind: 'theme', act: 1, after: 'ch4', dg: 'flower', lv: 15, by: 441 },
  { id: 'ch5', kind: 'main', act: 1, after: 'side_flower', dg: 'swamp', lv: 16, by: 441, reward: { items: [['boxbronze', 1]] } },
  // 제2막
  { id: 'ch6', kind: 'main', act: 2, after: 'ch5', dg: 'volcano', lv: 18, by: 441 },
  { id: 'gim_mega', kind: 'main', gimmick: true, act: 2, after: 'ch6', dg: 'resonance', lv: 20, by: 441, reward: { pick: ['mega'] } },
  { id: 'ch7', kind: 'main', act: 2, after: 'gim_mega', dg: 'desert', lv: 21, by: 441 },
  { id: 'ch8', kind: 'main', act: 2, after: 'ch7', dg: 'frost', lv: 23, by: 441 },
  { id: 'gim_z', kind: 'main', gimmick: true, act: 2, after: 'ch8', dg: 'sunruins', lv: 25, by: 441, reward: { pick: ['zown'] } },
  { id: 'ch9', kind: 'main', act: 2, after: 'gim_z', dg: 'storm', lv: 26, by: 441 },
  { id: 'side_burned', kind: 'theme', act: 2, after: 'ch9', dg: 'burned', lv: 28, by: 40 },
  // 제3막
  { id: 'ch10', kind: 'main', act: 3, after: 'side_burned', dg: 'dark', lv: 30, by: 441 },
  { id: 'side_crescent', kind: 'theme', act: 3, after: 'ch10', dg: 'crescent', lv: 31, by: 441 },
  { id: 'gim_dmax', kind: 'main', gimmick: true, act: 3, after: 'side_crescent', dg: 'giantfield', lv: 33, by: 441, reward: { items: [['dynaband', 1]] } },
  { id: 'ch11', kind: 'main', act: 3, after: 'gim_dmax', dg: 'mine', lv: 34, by: 441 },
  { id: 'side_ruins', kind: 'theme', act: 3, after: 'ch11', dg: 'ruins', lv: 35, by: 441 },
  // 제4막
  { id: 'ch12', kind: 'main', act: 4, after: 'side_ruins', dg: 'canyon', lv: 37, by: 441 },
  { id: 'side_coronet', kind: 'theme', act: 4, after: 'ch12', dg: 'coronet', lv: 38, by: 441 },
  { id: 'gim_tera', kind: 'main', gimmick: true, act: 4, after: 'side_coronet', dg: 'prism', lv: 39, by: 441, reward: { items: [['terapiece', 1]] } },
  { id: 'ch13', kind: 'main', act: 4, after: 'gim_tera', dg: 'sky', lv: 41, by: 441 },
  { id: 'side_spiral', kind: 'theme', act: 4, after: 'ch13', dg: 'spiral', lv: 42, by: 441 },
  { id: 'ch14', kind: 'main', act: 4, after: 'side_spiral', dg: 'summit', lv: 44, by: 40 },
  // 제5막
  { id: 'p2ch1', kind: 'main', act: 5, after: 'ch14', dg: 'meteor', lv: 46, by: 441, reward: { pick: ['mega', 'zother', 'dmax', 'tera'] } },
  { id: 'side_mega', kind: 'theme', act: 5, after: 'p2ch1', dg: 'mega', lv: 48, by: 441 },
  { id: 'p2rift', kind: 'main', act: 5, after: 'side_mega', dg: 'rift', lv: 49, by: 441 },
  { id: 'p2ch2', kind: 'main', act: 5, after: 'p2rift', dg: 'ultra', lv: 50, by: 441 },
  // 제6막
  { id: 'p2cliff', kind: 'main', act: 6, after: 'p2ch2', dg: 'cliff', lv: 51, by: 441 },
  { id: 'p2ch3', kind: 'main', act: 6, after: 'p2cliff', dg: 'areazero', lv: 52, by: 441 },
  { id: 'p2abyss', kind: 'main', act: 6, after: 'p2ch3', dg: 'abyss', lv: 53, by: 441 },
  { id: 'p2ch4', kind: 'main', act: 6, after: 'p2abyss', dg: 'zerodeep', lv: 54, by: 441 },
  // 서브퀘스트 (열리는 순서)
  { id: 'side_whirl', kind: 'side', act: 2, after: 'ch9', dg: 'whirl', lv: 28, by: null, via: 'board', reward: { grade: 1 } },
  { id: 'side_watercity', kind: 'side', act: 2, after: 'ch9', dg: 'watercity', lv: 28, by: 417, via: 'rumor', reward: { grade: 1 } },
  { id: 'side_twofist', kind: 'side', act: 3, after: 'ch11', dg: 'twofist', lv: 36, by: 435, via: 'rumor', reward: { grade: 2 } },
  { id: 'side_crystaldeep', kind: 'side', act: 3, after: 'side_ruins', dg: 'crystaldeep', lv: 37, by: null, via: 'board', reward: { grade: 2 } },
  { id: 'side_factory', kind: 'side', act: 3, after: 'side_ruins', dg: 'factory', lv: 37, by: 441, via: 'ask', reward: { grade: 2 } },
  { id: 'side_altar', kind: 'side', act: 4, after: 'ch12', dg: 'altar', lv: 38, by: null, via: 'rumor', reward: { grade: 3 } },
  { id: 'side_genelab', kind: 'side', act: 4, after: 'ch12', dg: 'genelab', lv: 38, by: null, via: 'board', reward: { grade: 3 } },
  { id: 'side_magma', kind: 'side', act: 4, after: 'side_coronet', dg: 'magma', lv: 39, by: null, via: 'board', reward: { grade: 3 } },
  { id: 'side_shrine', kind: 'side', act: 4, after: 'gim_tera', dg: 'shrine', lv: 41, by: null, via: 'board', reward: { grade: 3 } },
  { id: 'side_skyplain', kind: 'side', act: 4, after: 'gim_tera', dg: 'skyplain', lv: 41, by: 40, via: 'ask', reward: { grade: 3 } },
  { id: 'side_seafloor', kind: 'side', act: 4, after: 'ch13', dg: 'seafloor', lv: 42, by: null, via: 'rumor', reward: { grade: 3 } },
  { id: 'side_crown', kind: 'side', act: 4, after: 'ch13', dg: 'crown', lv: 42, by: null, via: 'board', reward: { grade: 3 } },
  { id: 'side_kalos', kind: 'side', act: 4, after: 'ch13', dg: 'kalos', lv: 42, by: 441, via: 'ask', reward: { grade: 3 } },
  { id: 'side_seatemple', kind: 'side', act: 4, after: 'side_seafloor', dg: 'seatemple', lv: 43, by: 41, via: 'rumor', reward: { grade: 3 } },
  { id: 'side_hero', kind: 'side', act: 4, after: 'ch14', dg: 'hero', lv: 46, by: null, via: 'board', reward: { grade: 4 } },
];

// 권장 레벨에 모자라고 받을 수 있는 서브퀘스트가 있을 때의 한마디. [화자, 표정, 대사], 대사가 비면 나오지 않는다 (날마다 다음 것). 대사는 Gemini 가 쓴다
EX.data.questHints = [
  ['P', 'Joyous', '다음 곳 가기 전에 게시판의 의뢰로 기세부터 올려 보자고!'],
  ['P', 'Happy', '부탁받은 일부터 하나 해결하면 훨씬 든든해질 것 같아!'],
  ['P', 'Determined', '곁가지 의뢰로 실력을 더 다지고 가면 멋지게 이길 거야!'],
  ['P', 'Joyous', '게시판에 재밌어 보이는 의뢰가 떴던데, 먼저 들러 볼까?'],
  ['P', 'Happy', '조금 돌아가더라도 의뢰를 하나 챙기면 더 신날 것 같아!'],
  ['P', 'Determined', '마을 의뢰로 호흡부터 맞춰 두고 당당하게 도전하자고!'],
  [441, 'Normal', '에헴. {탐험대}, 게시판의 의뢰부터 살펴보는 것도 좋다.'],
  [441, 'Normal', '에헴. 신입들, 서두르기보다 곁가지 의뢰로 실력을 쌓아 두도록.'],
  [441, 'Worried', '에헴. {탐험대}, 다음 곳은 험하니 의뢰부터 해 보도록.'],
  [441, 'Normal', '에헴. 신입들, 게시판에 아직 남아 있는 의뢰가 제법 있군.'],
  [441, 'Happy', '에헴. {탐험대}, 마을 의뢰로 힘을 기르면 일석이조군.'],
  [441, 'Normal', '에헴. 신입들, 여유가 있다면 곁가지 의뢰에 들러 보고 출발하도록.'],
];
