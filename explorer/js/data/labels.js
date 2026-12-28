// 여러 화면이 함께 쓰는 이름과 설명: 동료의 작전, 클리어 메달. 줄 = { n·en 이름, d·de 설명 }
'use strict';

// 동료 창(view/dungeon/party.js)과 가이드가 쓴다
EX.data.tactics = {
  follow: { n: '나를 따라와', en: 'Follow me', d: '리더 뒤에 줄지어 따라오고, 나나 동료 가까이 온 적을 가까운 것부터 처리하고 다시 따라온다', de: 'Follows in line behind the leader, deals with foes that come near you or allies (nearest first), then follows again' },
  free: { n: '각자 행동', en: 'Go separate ways', d: '보이는 적을 각자 쫓아가 싸우고, 적이 없으면 근처로 모인다', de: 'Chases and fights visible foes on its own, and gathers nearby when there are none' },
  wait: { n: '여기서 기다려', en: 'Wait here', d: '그 자리에서 기다린다. 옆에 온 적에게만 반격한다', de: 'Waits in place. Only fights back against foes right next to it' },
  attack: { n: '적을 공격해', en: 'Attack foes', d: '멀리 있는 적도 쫓아가 공격한다. 보스가 보이면 보스부터 (보스 방에서 유용)', de: 'Chases and attacks even distant foes. Bosses first when in sight (useful in boss rooms)' },
  passive: { n: '먼저 공격하지마', en: "Don't attack first", d: '리더가 공격한 적만 상대하고, 그 밖에는 따라오기만 한다', de: 'Only fights foes the leader attacked, and otherwise just follows' },
  flee: { n: '여기서 도망쳐', en: 'Run away', d: '싸우지 않고 보이는 적에게서 멀어진다. 적이 없으면 리더를 따라온다', de: 'Does not fight and moves away from visible foes. Follows the leader when there are none' },
};

// 던전 화면(view/town/dungeons.js)과 가이드가 쓴다
EX.data.medals = [
  { k: 'normal', icon: '🎖', n: '일반 던전 정복', en: 'Normal Conqueror', d: '일반 던전을 모두 클리어', de: 'Clear every normal dungeon' },
  { k: 'theme', icon: '👑', n: '테마 던전 정복', en: 'Themed Conqueror', d: '테마 던전을 모두 클리어', de: 'Clear every themed dungeon' },
  { k: 'rogue', icon: '🌀', n: '로그라이크 정복', en: 'Roguelike Conqueror', d: '로그라이크 던전을 모두 클리어', de: 'Clear every roguelike dungeon' },
  { k: 'all', icon: '🏆', n: '완전 정복', en: 'Total Conqueror', d: '일반·테마·로그라이크 던전을 모두 클리어', de: 'Clear every normal, themed and roguelike dungeon' },
];
