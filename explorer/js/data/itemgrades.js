// 물건의 등급과 바닥에 나오는 정도 (docs/design.md "바닥 아이템 표"·"몬스터하우스와 의뢰의 보상", 2026-12-25 확정). 막은 퀘스트의 막 1~6
// row: [등급, 나오기 시작하는 막, 그때의 %, 4막부터의 %, 마지막 막(없으면 끝까지)]. 사이는 고르게 잇는다. 4막(late)보다 뒤는 4막의 값 그대로다
// % 는 바닥 아이템 한 자리가 그 물건일 확률. 다 더해 100 이 안 되는 몫은 일반 등급(fill)이 나눠 갖는다
'use strict';

EX.data.itemGrades = {
  late: 4,
  stages: [{ n: '1막', en: 'Act 1' }, { n: '2막', en: 'Act 2' }, { n: '3막', en: 'Act 3' }, { n: '4막부터', en: 'Act 4+' }],
  // from: 등급이 열리는 막. lower: 아직 안 열렸으면 그 몫을 받는 등급
  grades: {
    common: { n: '일반', en: 'Common', from: 1, fill: true },
    fine: { n: '고급', en: 'Fine', from: 2, lower: 'common' },
    rare: { n: '희귀', en: 'Rare', from: 3, lower: 'fine' },
    treasure: { n: '보물', en: 'Treasure', from: 1 },
    reviver: { n: '부활씨', en: 'Reviver Seed', from: 1 },
  },
  rows: {
    apple: ['common', 1, 12, 3], oran: ['common', 1, 18, 6], heal: ['common', 1, 5, 2],
    cheri: ['common', 1, 2, 1], chesto: ['common', 1, 2, 1], pecha: ['common', 1, 2, 1], rawst: ['common', 1, 2, 1], persim: ['common', 1, 2, 1],
    leppa: ['common', 1, 3, 2], sleep: ['common', 1, 4, 2], warp: ['common', 1, 4, 2], stun: ['common', 1, 4, 2],
    poisonseed: ['common', 1, 2.5, 1], confuseseed: ['common', 1, 2.5, 1], blast: ['common', 1, 2, 3], gravel: ['common', 1, 5, 5, 3],

    bigapple: ['fine', 2, 3, 6], superpotion: ['fine', 2, 1, 2], elixir: ['fine', 2, 0.5, 1.5], thorn: ['fine', 2, 4, 4, 4],
    escape: ['fine', 2, 1, 1], lumi: ['fine', 2, 0.8, 0.8], foesleep: ['fine', 2, 0.8, 0.8],
    radar: ['fine', 2, 0.5, 0.5], trapbust: ['fine', 2, 0.5, 0.5], paraorb: ['fine', 2, 0.5, 0.5], sloworb: ['fine', 2, 0.5, 0.5],
    xattack: ['fine', 2, 0.6, 0.6], xdefense: ['fine', 2, 0.6, 0.6], xspatk: ['fine', 2, 0.6, 0.6], xspeed: ['fine', 2, 0.6, 0.6], xaccuracy: ['fine', 2, 0.6, 0.6],

    fullrestore: ['rare', 3, 0.5, 1.5], lum: ['rare', 3, 0.5, 1.5], goldthorn: ['rare', 4, 1.5, 1.5],
    liechi: ['rare', 3, 0.3, 0.3], ganlon: ['rare', 3, 0.3, 0.3], petaya: ['rare', 3, 0.3, 0.3], apicot: ['rare', 3, 0.3, 0.3], salac: ['rare', 3, 0.3, 0.3],
    starf: ['rare', 3, 0.1, 0.1], lansat: ['rare', 3, 0.1, 0.1],

    sitrus: ['treasure', 1, 0.05, 0.15], candy: ['treasure', 1, 0.05, 0.15], abcapsule: ['treasure', 1, 0.05, 0.15], eggtm: ['treasure', 1, 0.05, 0.15], abpatch: ['treasure', 1, 0.03, 0.03],
    reviver: ['reviver', 1, 0.5, 1.5],
  },
  // 종류가 많은 것은 묶음 전체의 몫을 종류끼리 나눈다
  groups: { vitamin: ['treasure', 1, 0.05, 0.15], held: ['rare', 3, 2, 3], tm: ['rare', 3, 1, 2] },
  // 지닌 물건 가운데 늦게 나오는 것: 강한 것은 4막부터, 기믹 물건은 이야기에서 받은 뒤부터 (Z크리스탈은 3막)
  heldFrom: { lifeorb: 4, luckyegg: 4, amuletcoin: 4, goldribbon: 4, focussash: 4, choicescarf: 4, assaultvest: 4, leftovers: 4, expertbelt: 4, friendbow: 4, dynaband: 4, terapiece: 5 },
  megaFrom: 3,                              // 메가스톤 (js/forms.js 의 rollMega)
  money: [0.08, 0.14, 0.16, 0.16],          // 아이템 대신 돈 무더기가 놓일 비율 (단계마다)
  rogueActs: [1, 2, 3, 5],                  // 로그라이크·끝없는 던전: 전체 층을 넷으로 나눈 구간마다의 막

  // 등급을 먼저 고르는 곳의 비중 (%)
  house: { common: 40, fine: 35, rare: 20, treasure: 3, reviver: 2 },
  mail: { chance: 0.5, early: { common: 60, fine: 40 }, late: { common: 40, fine: 45, rare: 15 }, lateFrom: 3 },   // 구조·물건 찾기
  outlaw: { money: 1.5, item: { fine: 55, rare: 35, treasure: 10 } },                                              // 수배범: 물건을 반드시
  star: { item: { treasure: 100 } },                                                                              // ★우대

  // 마을 상점의 오늘 진열과 켈리몬 상점: 보물·부활씨가 한 칸 나올 확률, 그 값. kecleon 은 켈리몬 상점의 후보에 지닌 물건·기술머신이 하나씩 들어갈 확률
  // 오늘 진열의 칸 수는 탐험대 랭크마다 (노멀 → 마스터, 짝수로. 게시판 의뢰 수처럼 울트라부터 최대): slots 보통 물건, held 지닌 물건, tms 기술머신 상점
  shop: {
    slots: [4, 6, 8, 10, 10, 12, 14, 14, 14], held: [2, 2, 2, 2, 4, 4, 6, 6, 6], tms: [2, 4, 6, 8, 10, 12, 14, 16, 16],
    treasure: 0.1, reviver: 0.2, kecleon: { held: 0.15, tm: 0.02 } },
  // 사는 값. vitamin 은 영양제 전부, pmdTm 은 무속성 기술머신(수평베기·진공베기)
  prices: { reviver: 5000, sitrus: 6000, candy: 12000, vitamin: 6000, abcapsule: 4000, eggtm: 20000, abpatch: 12000, pmdTm: 3000 },
};
