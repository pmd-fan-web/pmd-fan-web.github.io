// 게임 가이드: 처음 읽기 (조작법, 던전에서 하는 일, 마을에서 하는 일, 동료와 작전)
'use strict';

// 조작법은 던전의 조작법 창(view/dungeon/info.js 의 showHelp)도 쓴다
EX.view.guide.controls = function () {
  return this.table([
    [L('이동', 'Move'), L('방향키(두 개 동시에 누르면 대각선) / 숫자패드 / WASD + QEZC / 마우스 클릭', 'Arrow keys (two at once for diagonals) / Numpad / WASD + QEZC / mouse click')],
    [L('휴대폰', 'Phone'), L('오른쪽 아래 방향 버튼: 누르고 있으면 계속 걷는다 (누른 채 옆 버튼으로 밀면 방향 전환). 가운데 ↻를 누른 뒤 방향을 누르면 제자리에서 방향만 바꾼다. 화면의 가 본 곳을 누르면 그곳까지 이동. 창은 ✕나 바깥을 눌러 닫는다.', 'Direction pad at the bottom right: hold to keep walking (slide to a neighboring button to turn). Tap ↻ in the middle, then a direction, to turn in place. Tap an explored spot on screen to walk there. Close windows with ✕ or by tapping outside.')],
    [L('공격', 'Attack'), L('Space / Enter, 적 쪽으로 이동해도 공격', 'Space / Enter, or move into an enemy')],
    [L('기술', 'Moves'), L('1 ~ 4 (가까운 적에게 자동으로 방향을 맞춤)', '1 – 4 (automatically faces the nearest enemy)')],
    [L('자동 (O)', 'Auto (O)'), L('적이 없으면 자동 이동: 아이템을 줍고 탐색이 끝나면 계단으로. 적을 만나면 멈춘다.<br>적이 보이면 자동 전투: 가장 가까운 적에게 최적의 기술 (누를 때마다 1턴, Tab / F도 같음)', 'No enemies: auto-move, picking up items and heading to the stairs when done. Stops when it meets an enemy.<br>Enemies in sight: auto battle with the best move on the nearest enemy (one turn per press; Tab / F too)')],
    [L('계단', 'Stairs'), L('G: 계단 위라면 내려가고, 아니면 계단까지 이동', 'G: go down if on the stairs, otherwise walk to them')],
    [L('휴식', 'Rest'), L('R: HP가 찰 때까지 쉬기', 'R: rest until HP is full')],
    [L('대기', 'Wait'), L('X / 숫자패드 5 / .', 'X / Numpad 5 / .')],
    [L('가방', 'Bag'), L('I / B', 'I / B')],
    [L('큰 지도', 'Big map'), L('N 또는 미니맵 클릭. 큰 지도에서 가 본 곳을 누르면 그곳까지 이동한다. 아무 키나 누르면 닫힌다.', 'N or click the minimap. Tap an explored spot on the big map to walk there. Any key closes it.')],
    [L('메뉴', 'Menu'), L('Esc / M', 'Esc / M')],
    [L('컨트롤러', 'Controller'), this.padText],
  ]) + this.more(L('그 밖의 조작', 'More controls'), this.table([
    [L('방향만 바꾸기', 'Turn only'), L('Shift + 방향 (방향키 / 숫자패드 / WASD) · 키 설정에서 Shift 대신 다른 키로 바꿀 수 있음', 'Shift + direction (arrows / numpad / WASD) · you can use another key instead of Shift in key settings')],
    [L('임무 확인', 'Missions'), L('J: 받은 임무와 이 층의 임무 대상', 'J: accepted missions and mission targets on this floor')],
    [L('조사', 'Look'), L('K 또는 조사 버튼 → 살펴볼 칸을 누른다 (컴퓨터는 칸을 우클릭). 적의 HP·상태·가진 아이템, 떨어진 아이템, 발견한 함정을 볼 수 있다.', 'K or the Look button → tap a tile (right-click on a computer). Shows enemy HP, status and carried items, items on the floor and found traps.')],
    [L('메시지 기록 / 탐험대 상태', 'Message log / Team status'), L('U 또는 메시지 창을 누르면 지난 메시지, P 또는 위쪽 상태 표시줄을 누르면 리더와 동료의 능력치·능력 변화·기술.', 'U or tap the message box for past messages; P or tap the top status bar for stats, stat changes and moves of the leader and team.')],
    [L('빠른 사용', 'Quick use'), L('가방에서 아이템 → "빠른 사용으로 등록". 그 뒤 T 키나 ⭐ 버튼으로 바로 쓴다. 돌·가시 같은 던지는 아이템은 보이는 적 쪽으로 방향을 맞춰 던진다.', 'Pick an item in the bag → "Set as quick use". Then use it right away with T or the ⭐ button. Thrown items like rocks and thorns are aimed at a visible enemy.')],
    [L('발밑의 아이템', 'Items underfoot'), L('가방을 열면 맨 위의 "발밑"에서 조사·줍기·가방 아이템과 교환·던지기. 가방 정리 버튼으로 종류별 정렬.', 'Open the bag and use "Underfoot" at the top to look, pick up, swap with a bag item or throw. Sort the bag by kind with the sort button.')],
    [L('기술 정보', 'Move info'), L('Shift + 1 ~ 4, 기술 버튼의 ? 또는 우클릭', 'Shift + 1 – 4, the ? on a move button, or right-click')],
    [L('동료', 'Team'), L('V 또는 동료 버튼: 동료의 HP·PP·상태 확인, 작전 바꾸기', 'V or the Team button: check teammates\' HP, PP and status, change tactics')],
    [L('던전 정보', 'Dungeon info'), L('Y', 'Y')],
  ]));
};

EX.view.guide.add('first', [
  { id: 'controls', n: '조작법', en: 'Controls', html: () => EX.view.guide.controls() },
  { id: 'indungeon', n: '던전에서 하는 일', en: 'In a dungeon', html() {
    const G = EX.view.guide, B = EX.data.balance;
    return G.table(
      [L('계단', 'Stairs'), L('밟으면 다음 층으로 갈지 묻는다. 마지막 층에서는 보스를 쓰러뜨리면 나타나고, 밟으면 탐험 성공.', 'Stepping on them asks whether to go down. On the last floor they appear once the boss is defeated, and lead out.')],
      [L('턴', 'Turns'), L('리더가 한 번 움직이거나 행동하면 동료와 적도 한 번 행동한다.', 'Each time the leader moves or acts, teammates and foes act once.')],
      [L('배고픔', 'Belly'), L(`턴마다 ${B.hunger} 줄어든다. 설경에서는 1.5배, 얼음 타입은 그대로. 0이 되면 턴마다 HP가 1 준다.`, `Drops by ${B.hunger} a turn, ×1.5 in snow unless Ice type. At 0 you lose 1 HP a turn.`)],
      [L('자연 회복', 'Healing'), L(`배가 0이 아니면 턴마다 최대 HP ${B.regen}에 1씩 찬다. 독이면 차지 않는다. 동료도 같은 속도. 재생력과 먹다남은음식은 더 빠르다.`, `While your belly isn't empty you regain 1 HP per ${B.regen} max HP each turn, not while poisoned. Teammates heal at the same pace. Regenerator and Leftovers speed it up.`)],
      [L('적', 'Foes'), L('처음부터 있던 적의 일부는 잠들어 있다. 공격받으면 깨고, 바로 옆에 가면 가끔 깬다. 30~45턴마다 보이지 않는 곳에 새 적이 나타난다.', 'Some starting foes sleep. They wake when hit, and sometimes when you stand next to them. A new foe appears out of sight every 30–45 turns.')],
      [L('바람', 'Wind'), L(`한 층에서 ${WIND.warn[0]}턴이 지나면 불기 시작하고, ${WIND.limit}턴이면 던전 밖으로 날려간다. 쓰러진 것과 같다.`, `Starts after ${WIND.warn[0]} turns on a floor. At ${WIND.limit} you are blown out, the same as fainting.`)],
      [L('저장', 'Saving'), L('층마다 저장된다.', 'Saved on every floor.')],
      [L('탈출', 'Escape'), L('탈출구슬을 쓰거나 임무를 완료하면 마을로 돌아갈 수 있다.', 'Use an Escape Orb, or complete a mission, to return to town.')],
      [L('리더가 쓰러지면', 'Leader faints'), L('탐험이 끝난다. 레벨은 남고, 가방 물건의 절반과 주운 돈을 잃고, 지닌 물건은 50%로 잃는다. 점착 특성이면 둘 다 1/4.', 'The run ends. You keep your level, lose half the bag, the money found, and your held item 50% of the time. With Sticky Hold both are 1/4.')],
      [L('동료가 쓰러지면', 'Teammate faints'), L('그 탐험에서만 빠진다. 부활씨로 일으킨다.', 'Out for that run only. A Reviver Seed brings it back.')]);
  } },
  { id: 'intown', n: '마을에서 하는 일', en: 'In town', html() {
    const G = EX.view.guide;
    return G.table(
      [L('탐험', 'Explore'), L("'지금 목표'가 다음에 갈 곳. 던전 목록, 팀, 가방도 여기 있다.", "'Current goal' is where to go next. The dungeon list, team and bag are here too.")],
      [L('게시판', 'Board'), L('의뢰를 받는다. 던전에서 완료하고 돌아오면 보상.', 'Take missions. Complete them in dungeons and return for the reward.')],
      [L('상점', 'Shop'), L('물건과 기술머신을 사고, 필요 없는 것을 판다. 진열은 날마다 바뀐다.', 'Buy items and TMs, sell what you don\'t need. The wares change daily.')],
      [L('창고', 'Storage'), L(`가방 ${BAG_BASE}칸, 창고 ${STORAGE_BASE}칸에서 시작해 돈으로 넓힌다. 가방 최대 ${BAG_LIMIT}, 창고 최대 ${STORAGE_LIMIT}.`, `Start with ${BAG_BASE} bag and ${STORAGE_BASE} storage slots, and expand with money up to ${BAG_LIMIT} and ${STORAGE_LIMIT}.`)],
      [L('동료', 'Team'), L('팀 짜기, 리더와 파트너 바꾸기, 지닌 물건, 기술 설정, 진화.', 'Set your team, leader and partner, held items and moves, and evolve.')],
      [L('성장', 'Growth'), L('도장: 특훈과 돈 훈련. 얼루기 카페: 구미. 삐딱구리: 보물 상자, 트레이드, 전용 도구 강화.', "Dojo: training. Spinda's Café: Gummis. Sableye: treasure boxes, trades, signature item upgrades.")],
      [L('기록', 'Records'), L('도감, 업적, 이야기 다시 보기.', 'Dex, records and story replays.')]);
  } },
  { id: 'mates', n: '동료와 작전', en: 'Teammates and tactics', html() {
    const G = EX.view.guide, U = EX.data.balance.itemUse.party;
    return G.table(
      [L('팀', 'Team'), L(`리더와 동료 최대 3마리. 일반·테마·하드 던전에 함께 간다. 로그라이크와 오늘의 도전은 혼자.`, `A leader and up to 3 teammates, in normal, themed and Hard Mode dungeons. Roguelikes and the Daily are solo.`)],
      [L('파트너', 'Partner'), L('새 게임에서 고르고 동료 화면에서 바꾼다. 주인공은 파트너가 될 수 없다. 엔딩 전에는 늘 함께 가고 쓰러지면 탐험이 끝난다. 가방에 부활씨가 있으면 바로 일어난다.', 'Chosen in a new game; change it on the Team screen. Your own Pokémon can\'t be the partner. Until the ending it always comes along, and the run ends if it faints. A Reviver Seed in the bag revives it at once.')],
      [L('작전', 'Tactics'), Object.values(EX.data.tactics).map(t => `<b>${L(t.n, t.en)}</b>: ${L(t.d, t.de)}`).join('<br>')],
      [L('동료 창', 'Team window'), L('동료 단추나 V. HP·PP·상태 확인, 작전 바꾸기, 아이템 쓰기, 되살리기. 작전은 탐험마다 나를 따라와로 시작하고, 한 마리씩 따로 정할 수도 있다.', 'The Team button or V. Check HP, PP and status, change tactics, use items, revive. Each run starts with Follow me; you can also set each one separately.')],
      [L('움직임', 'Movement'), L('리더가 동료 쪽으로 움직이면 자리를 바꾼다. 벌어지면 한 턴에 두 칸까지 따라붙는다. 동료 둘레도 지도에 보인다.', 'Moving into a teammate swaps places. Those who fall behind move up to 2 tiles a turn. Their surroundings show on the map too.')],
      [L('싸움', 'Fighting'), L('직선 기술과 던진 도구는 같은 편을 지나간다. 적의 범위 기술은 동료도 맞는다. 잠든 적은 적을 공격해 작전에서만 공격한다.', 'Straight-line moves and thrown items pass through allies. Foes\' area moves hit teammates. Sleeping foes are left alone except with Attack foes.')],
      [L('동료에게 쓰기', 'Using items'), L('가방의 물건을 골라 동료에게 쓴다. HP·상태이상·PP 회복. 한 턴을 쓴다.', 'Pick a bag item and use it on a teammate to restore HP, status or PP. Takes a turn.')],
      [L('동료의 도구', 'Their items'), L(`IQ 스킬 도구 쓰기가 켜져 있으면 지닌 열매·씨앗·던지는 물건을 스스로 쓴다. 회복은 HP ${G.pct(U.eat.heal.hp)} 이하, 던지기는 일직선 ${U.range[1]}칸(대각선 ${EX.rules.body.reach(U.range[1], 1, 1)}칸) 안. 부활씨는 쓰러질 때.`, `With the IQ skill Item Master on, they use held berries, seeds and throwing items. Healing at ${G.pct(U.eat.heal.hp)} HP or less, throwing within ${U.range[1]} tiles in line (${EX.rules.body.reach(U.range[1], 1, 1)} diagonally), Reviver Seeds on fainting.`)]);
  } },
]);
