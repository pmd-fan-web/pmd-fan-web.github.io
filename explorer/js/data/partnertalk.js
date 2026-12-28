// 던전 안 파트너 한마디. 한 줄 = 시점 하나 { id, at, when, once, lines }
//   at: 언제 (moments 의 이름)
//   when: 조건. 적은 것을 모두 만족해야 한다 (없으면 언제나)
//     dungeon '던전 id' · first 첫 층 · last 마지막 층 · nearEnd 마지막 층 바로 앞 층 · floorMin 이 층부터 · cleared 이 던전을 클리어한 적이 있다 (true/false)
//     seen '장면 id' 그 이야기를 봤다 · unseen '장면 id' 아직 안 봤다 · ended 엔딩을 봤다 (true/false) · bond 우정 단계가 이 값 이상 · chance 0~1 확률
//   once: 'floor' 층마다 한 번 (적지 않으면 이것) · 'run' 탐험마다 한 번
//   lines: [[표정, 대사], …]. 여럿이면 하나를 무작위로. 대사에 {리더} {파트너} {탐험대} {보스} 와 조사 {리더|은} 을 쓸 수 있다
// 조건이 맞는 줄이 여럿이면 조건이 많은 줄이 먼저다. 대사가 없는 줄과 empty 인 대사는 나오지 않는다
// 대사는 Gemini 가 쓴다. 채운 뒤 node explorer/tools/check_scenes.mjs 로 검사한다
'use strict';

EX.data.partnerTalk = {
  on: false,   // 던전에서 말하는가. 2026-12-25 사용자 결정으로 끔 (말풍선도 기록도 나오지 않는다). 대사는 남겨 둔다
  empty: '(대사 없음)',
  moments: {
    floor: '층에 도착했다 (보스 층은 빼고)',
    boss: '보스와 싸우기 직전',
    bossWon: '보스를 쓰러뜨렸다',
    heroDanger: '주인공의 HP 가 4분의 1 아래로 떨어졌다',
    selfDanger: '파트너의 HP 가 4분의 1 아래로 떨어졌다',
    heroLevel: '주인공의 레벨이 올랐다',
    selfLevel: '파트너의 레벨이 올랐다',
    house: '몬스터하우스에 들어섰다',
  },
  danger: 0.25,   // 위기로 보는 HP 비율
  rows: [
    { id: 'floor_first', at: 'floor', when: { first: true }, once: 'run', lines: [
      ['Joyous', '오늘 탐험도 신나게 출발하자고!'],
      ['Determined', '{리더}, 오늘도 끝까지 가 보자!'],
      ['Happy', '새로운 길에 들어서니까 두근거리네!'],
      ['Joyous', '오늘은 어떤 보물이 기다리고 있을까!'],
      ['Determined', '우리 {탐험대}의 실력을 보여 주자고!'],
      ['Happy', '준비 끝났으니 기운차게 나아가자!'],
      ['Joyous', '기분 좋은 예감이 드는 하루야!'],
      ['Determined', '{리더|과} 함께라면 어디든 문제없어!'],
    ] },
    { id: 'floor', at: 'floor', when: { chance: 0.2 }, lines: [
      ['Normal', '다음 층으로 가는 계단이 어디 있을까!'],
      ['Happy', '구석구석 살피면 좋은 게 나올지도 몰라!'],
      ['Joyous', '{리더}, 나 아직 기운이 펄펄 넘쳐!'],
      ['Normal', '슬슬 배가 고파지는데 돌아가서 많이 먹자!'],
      ['Happy', '파치리스가 길드에서 기다리고 있겠지!'],
      ['Normal', '페라페한테 자랑할 거리가 늘었으면 좋겠다!'],
      ['Joyous', '길드장님은 지금쯤 간식 드시고 계실 거야!'],
      ['Happy', '오늘 탐험 일지도 멋지게 써 두고 싶어!'],
      ['Determined', '방심하지 말고 주변을 잘 살피면서 가자!'],
      ['Happy', '{리더}, 혹시 힘든 데는 없지?'],
      ['Normal', '가방에 챙겨 온 도구들은 아직 넉넉해!'],
      ['Joyous', '이렇게 탐험하는 시간이 제일 즐거워!'],
      ['Normal', '저쪽 갈림길 너머가 왠지 수상한걸!'],
      ['Happy', '{리더|과} 같이 다니면 시간 가는 줄 몰라!'],
    ] },
    { id: 'floor_nearEnd', at: 'floor', when: { nearEnd: true }, lines: [
      ['Surprised', '저 너머에서 엄청 강한 기운이 느껴져!'],
      ['Determined', '{리더}, 거의 다 왔으니 정신 바짝 차리자!'],
      ['Normal', '다음 층으로 가기 전에 채비부터 점검하자!'],
      ['Determined', '{리더}, 다음 층이 마지막인 것 같아!'],
      ['Normal', '공기가 묵직해진 걸 보니 끝이 코앞이야!'],
      ['Determined', '지금까지 잘 왔으니 마지막까지 힘내자고!'],
    ] },
    { id: 'floor_again', at: 'floor', when: { cleared: true, chance: 0.15 }, lines: [
      ['Happy', '전에 와 본 곳이라서 마음이 한결 편해!'],
      ['Joyous', '이번엔 지난번보다 훨씬 매끄럽게 뚫어 보자!'],
      ['Happy', '익숙한 분위기니까 여유롭게 둘러보자고!'],
      ['Joyous', '우리 실력이 얼마나 늘었는지 시험해 볼까!'],
      ['Happy', '{리더}, 여기 다시 오니까 왠지 반갑지 않아?'],
      ['Determined', '한 번 넘었던 곳인 만큼 이번엔 더 자신 있어!'],
    ] },
    { id: 'floor_ended', at: 'floor', when: { ended: true, chance: 0.15 }, lines: [
      ['Joyous', '큰일을 끝냈어도 탐험은 여전히 두근거려!'],
      ['Happy', '우리 모험은 앞으로도 계속 이어지는 거야!'],
      ['Happy', '{리더|과} 이렇게 나란히 다니니 참 좋다!'],
      ['Joyous', '여기를 끝내면 다음엔 또 어디로 갈까!'],
      ['Happy', '돌아갈 길드가 있으니까 어디든 즐거워!'],
      ['Joyous', '{리더|이} 늘 곁에 있어 줘서 든든해!'],
    ] },
    { id: 'boss', at: 'boss', lines: [
      ['Determined', '{보스|이} 나타났으니 전력으로 부딪히자!'],
      ['Determined', '강해 보이지만 절대 기죽지 않을 거야!'],
      ['Joyous', '{보스} 정도는 우리 호흡으로 넘겨 보자고!'],
      ['Determined', '{리더}, 서로 호흡 맞춰서 정면 승부야!'],
      ['Surprised', '엄청난 기세지만 피할 생각은 없어!'],
      ['Determined', '{보스|을} 상대로 우리 실력을 증명하자!'],
      ['Determined', '한 치도 물러서지 말고 밀어붙이자고!'],
      ['Joyous', '{보스}한테도 우리 기세를 확실히 보여 주자!'],
    ] },
    { id: 'boss_last', at: 'boss', when: { last: true }, lines: [
      ['Determined', '드디어 마지막 승부니까 전부 쏟아붓자고!'],
      ['Determined', '여기까지 온 보람을 제대로 보여 주자!'],
      ['Joyous', '{리더}, 마지막까지 우리답게 싸워 보자!'],
      ['Determined', '이 싸움만 이기면 오늘 탐험도 성공이야!'],
      ['Determined', '{리더}, 숨겨 둔 기운까지 다 꺼내자고!'],
      ['Determined', '끝까지 물러서지 말고 승리를 챙기자!'],
    ] },
    { id: 'bossWon', at: 'bossWon', lines: [
      ['Joyous', '해냈다, 우리가 끝까지 이겨 냈다고!'],
      ['Joyous', '{리더}, 방금 우리 호흡 진짜 최고였어!'],
      ['Happy', '역시 우리 {탐험대}의 힘은 대단하다니까!'],
      ['Joyous', '멋진 승부였으니까 기분 최고로 상쾌해!'],
      ['Happy', '{리더|과} 끝까지 버텨 낸 덕분이야!'],
      ['Joyous', '돌아가서 파치리스한테 어서 자랑하고 싶어!'],
      ['Happy', '{리더|이} 앞장서 줘서 아주 수월했어!'],
      ['Joyous', '이 기세면 다음 의뢰도 문제없겠는걸!'],
    ] },
    { id: 'heroDanger', at: 'heroDanger', lines: [
      ['Worried', '{리더}, 위험하니까 얼른 회복부터 하자!'],
      ['Determined', '잠깐 내 뒤로 물러나 있으면 내가 막을게!'],
      ['Worried', '무리하지 말고 지금 바로 체력을 챙기자고!'],
      ['Determined', '{리더|은} 잠깐 쉬고 여기는 나한테 맡겨!'],
      ['Worried', '아슬아슬하니까 서둘러 회복하는 게 좋겠어!'],
      ['Determined', '내가 앞을 지킬 테니 잠시 물러나 있어!'],
      ['Worried', '{리더}, 여기서 쓰러지면 안 되니까 조심해!'],
    ] },
    { id: 'heroDanger_bond3', at: 'heroDanger', when: { bond: 3, chance: 0.5 }, lines: [
      ['Determined', '{리더|은} 절대 안 무너질 거라고 믿어!'],
      ['Determined', '내가 바로 곁에 있으니까 걱정하지 마!'],
      ['Happy', '이 정도 위기는 우리 호흡으로 넘길 수 있어!'],
      ['Determined', '{리더}, 네가 버텨 줄 걸 누구보다 잘 알아!'],
      ['Determined', '언제든 내가 받쳐 줄 테니 끝까지 힘내자!'],
      ['Happy', '지금까지 수많은 위기도 함께 넘겼잖아!'],
    ] },
    { id: 'heroDanger_ended', at: 'heroDanger', when: { ended: true, bond: 3, chance: 0.35 }, lines: [
      ['Determined', '{리더}, 혼자 버티게 두지 않을 거니까!'],
      ['Determined', '무슨 일이 있어도 내가 곁에서 같이 받아 내!'],
      ['Worried', '혼자 감당하려 하지 말고 나한테도 기대 줘!'],
      ['Determined', '{리더|이} 힘들 땐 내가 대신 앞장설게!'],
      ['Determined', '끝까지 함께하기로 했으니 절대 안 놓칠 거야!'],
    ] },
    { id: 'selfDanger', at: 'selfDanger', lines: [
      ['Pain', '으윽, 좀 따끔하지만 아직 멀쩡해!'],
      ['Determined', '이 정도로 쓰러질 내가 아니라고!'],
      ['Determined', '{리더}, 걱정 마, 조금만 더 힘낼게!'],
      ['Pain', '아야야, 방심했다가 제대로 맞았네!'],
      ['Determined', '{리더}, 나는 괜찮으니까 밀리지 말자고!'],
      ['Worried', '잠깐 틈이 나면 나도 회복해야겠어!'],
      ['Determined', '우리 {탐험대}의 기세는 절대 안 꺾여!'],
    ] },
    { id: 'heroLevel', at: 'heroLevel', once: 'run', lines: [
      ['Joyous', '{리더}, 더 강해진 걸 진심으로 축하해!'],
      ['Happy', '역시 {리더|은} 갈수록 든든해지는걸!'],
      ['Determined', '우와, 나도 질 수 없으니까 더 분발할래!'],
      ['Joyous', '기세가 한층 더 단단해진 게 느껴져!'],
      ['Happy', '{리더|이} 강해지니까 앞길이 더 든든해!'],
      ['Joyous', '이대로 쭉쭉 성장해서 최고가 되자고!'],
    ] },
    { id: 'selfLevel', at: 'selfLevel', once: 'run', lines: [
      ['Joyous', '해냈어, 나도 한 단계 더 강해졌다고!'],
      ['Joyous', '{리더}, 방금 나 엄청 멋지지 않았어?'],
      ['Happy', '기운이 펄펄 넘쳐서 뭐든 할 수 있겠어!'],
      ['Joyous', '열심히 탐험한 보람이 확실히 느껴져!'],
      ['Determined', '이제 {리더|을} 더 든든하게 지켜 줄게!'],
      ['Joyous', '어때, 나도 제법 믿음직스러워졌지?'],
    ] },
    { id: 'house', at: 'house', lines: [
      ['Surprised', '으악, 방 안이 적으로 잔뜩 가득 찼어!'],
      ['Determined', '여럿이 한꺼번에 덤벼도 절대 안 물러서!'],
      ['Surprised', '{리더}, 함정이니까 침착하게 대응하자!'],
      ['Determined', '포위당하지 않게 자리부터 잘 잡자고!'],
      ['Joyous', '오히려 잘됐어, 한 번에 다 상대해 주지!'],
      ['Determined', '{리더|과} 함께면 아무리 많아도 뚫어!'],
    ] },
  ],
};
