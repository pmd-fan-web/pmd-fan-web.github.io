// 스킬 표. 한 줄 = 스킬 하나. IQ 스킬도 우정 스킬도 여기에 적는다 (재능은 talents.js)
//   id, n·en 이름, d·de 설명 (원작의 영어 이름을 옮긴 것, 정식 한국어 이름 미확보)
//   from 얻는 곳: systems/skills.js 의 SOURCES 이름. need 필요한 수치 (적지 않으면 그 얻는 곳의 표에서: IQ 는 iqtables.js)
//   mod  켜져 있는 동안 늘 듣는 값 { 이름: 수 }. 쓰는 쪽이 EX.systems.skills.mod(c, 이름) 으로 읽는다
//   at   발동 시점, run 효과 (systems/skillfx.js 의 이름), p 효과에 넘기는 값. 확률은 %
//   lock 끌 수 없다, off 처음에는 꺼져 있다 (잃는 것도 있는 스킬)
//   state: 'base' 이 게임의 포켓몬이 처음부터 그렇게 움직인다, 'soon' 아직 효과가 없다. 적지 않으면 효과가 있다
// 발동 시점: floor 층에 들어섰다, descend 계단을 내려왔다, turn 턴 끝, trap 함정을 밟았다, wall 벽으로 걸었다, target 공격받기 전, guard 옆의 같은 편이 공격받기 전,
//   struck 공격받은 뒤, missed 공격이 빗나갔다, thrown 던진 물건에 맞기 전, ate 열매·씨앗을 먹었다, mateLowHp 다른 쪽의 HP 가 4분의 1 아래로 떨어졌다,
//   fatal 쓰러질 데미지를 받기 전, leadHit 리더의 공격이 옆의 적에게 맞았다
// IQ 스킬의 수치 출처 (pret/pmd-sky 0952645): asm/overlay_10_022C4394.s·overlay_10_rodata_*.s 의 상수, src/overlay_29_0230BBAC.c, overlay_29_02308FBC.c, type_effectiveness.c, dungeon_logic_4.c,
//   asm/overlay_29_0232145C.s·022EDCBC.s·0232E864.s·0232393C.s·022F62CC.s. 우정 스킬의 수치는 balance.js 의 bond
// 수집가: src/overlay_29_0230F8AC.c (TrySpawnEnemyItemDrop), asm/overlay_29_02345AD8.s (ov29_023460DC), asm/overlay_10_rodata_022C48E4.s (ov10_022C48EC = 0, 100, 30, 30), files/BALANCE/monster.md 0x3C.
//   원작은 종마다의 비중 [안 남김, 상자 셋]에 0 이 아닌 칸마다 100·30·30 을 더한다. 가장 흔한 종(348종)이 800·15·30·10 이라 6.4% → 21.2%, 3.29배다 (상자를 남기는 512종의 가운데값도 3.29배).
//   이 게임은 상자가 나올 확률이 따로 있어(balance.js 의 chest.drop) 그 배율만 옮겼다
'use strict';

EX.data.skills = [
  // ── 이동과 동료의 행동
  { id: 'allTerrainHiker', from: 'iq', n: '전천후 발걸음', en: 'All-Terrain Hiker', d: '물과 용암을 건넌다.', de: 'Crosses water and lava.', mod: { cross: 1 } },
  { id: 'absoluteMover', from: 'iq', n: '거침없는 발걸음', en: 'Absolute Mover', d: '물과 용암을 건넌다. 리더이면 벽을 파고 나아간다.', de: 'Crosses water and lava. As the leader, digs through walls.', mod: { cross: 1 }, at: 'wall', run: 'dig' },
  { id: 'trapAvoider', from: 'iq', n: '함정 피하기', en: 'Trap Avoider', d: '동료일 때 보이는 함정을 밟지 않는다.', de: 'As a teammate, never steps on visible traps.', mod: { wary: 1 } },
  { id: 'trapSeer', from: 'iq', n: '함정 꿰뚫기', en: 'Trap Seer', d: '숨은 함정을 밟아도 작동하지 않고 드러난다.', de: 'Hidden traps it steps on are revealed without going off.', mod: { seer: 1 } },
  { id: 'trapBuster', from: 'iq', n: '함정 부수기', en: 'Trap Buster', d: '밟은 함정을 50% 확률로 없앤다.', de: '50% chance to remove a trap it steps on.', at: 'trap', run: 'bust', p: { chance: 50 } },
  { id: 'houseAvoider', from: 'iq', n: '몬스터하우스 감지', en: 'House Avoider', d: '몬스터하우스의 1칸 앞에서 알려 준다.', de: 'Warns you 1 tile before a Monster House.', at: 'turn', run: 'houseSense' },
  { id: 'lavaEvader', from: 'iq', n: '용암 피하기', en: 'Lava Evader', d: '동료일 때 용암으로 들어가지 않는다.', de: 'As a teammate, stays off lava.', mod: { noLava: 1 }, off: true },
  { id: 'stairSensor', from: 'iq', n: '계단 감지', en: 'Stair Sensor', d: '층에 들어서면 계단의 위치를 안다.', de: 'Knows where the stairs are on each floor.', at: 'floor', run: 'stairs' },
  { id: 'mapSurveyor', from: 'iq', n: '지형 감지', en: 'Map Surveyor', d: '층에 들어서면 지도에 길이 모두 보인다.', de: 'Shows the whole layout on the map.', at: 'floor', run: 'layout' },
  { id: 'acuteSniffer', from: 'iq', n: '예민한 코', en: 'Acute Sniffer', d: '층에 들어서면 떨어진 물건의 수를 안다.', de: 'Knows how many items lie on the floor.', at: 'floor', run: 'sniff' },
  { id: 'timeTripper', from: 'iq', n: '시간을 넘는 발걸음', en: 'Time Tripper', d: '동료일 때 두 배로 움직인다. 리더일 때 보이는 적이 50% 확률로 한 턴 쉰다.', de: 'As a teammate, moves twice as fast. As the leader, foes in sight skip a turn 50% of the time.', mod: { haste: 1, hasteLead: 0.5 } },
  { id: 'expGoGetter', from: 'iq', n: '경험치 노리기', en: 'Exp. Go-Getter', d: '동료일 때 같은 거리의 적 가운데 경험치를 많이 주는 쪽을 노린다.', de: 'As a teammate, targets the foe worth the most EXP among those equally near.', mod: { aim: 'exp' } },
  { id: 'efficiencyExpert', from: 'iq', n: '약한 적 노리기', en: 'Efficiency Expert', d: '동료일 때 같은 거리의 적 가운데 HP가 적은 쪽을 노린다.', de: 'As a teammate, targets the foe with the least HP among those equally near.', mod: { aim: 'hp' } },
  { id: 'weakTypePicker', from: 'iq', n: '약점 노리기', en: 'Weak-Type Picker', d: '동료일 때 같은 거리의 적 가운데 상성이 좋은 쪽을 노린다.', de: 'As a teammate, targets the foe weakest to its types among those equally near.', mod: { aim: 'type' } },
  { id: 'dedicatedTraveler', from: 'iq', n: '이동 우선', en: 'Dedicated Traveler', d: '동료일 때 옆에 온 적하고만 싸운다.', de: 'As a teammate, only fights adjacent foes.', mod: { quiet: 1 }, off: true },
  { id: 'exclusiveMoveUser', from: 'iq', n: '기술만 쓰기', en: 'Exclusive Move-User', d: '동료일 때 통하는 기술이 있으면 기본 공격을 쓰지 않는다.', de: 'As a teammate, skips regular attacks while a move works.', mod: { movesOnly: 1 }, off: true },
  { id: 'itemMaster', from: 'iq', n: '도구 쓰기', en: 'Item Master', d: '지닌 도구를 쓰거나 던진다.', de: 'Uses or throws its held item.', mod: { useHeld: 1 } },
  { id: 'itemCatcher', from: 'iq', n: '물건 받기', en: 'Item Catcher', d: '적이 던진 물건을 받아 가방에 넣는다.', de: 'Catches items foes throw and puts them in the bag.', at: 'thrown', run: 'catchItem' },
  { id: 'courseChecker', from: 'iq', n: '길 살피기', en: 'Course Checker', d: '동료일 때 막힌 길로는 쏘지 않는다.', de: 'As a teammate, does not shoot when the path is blocked.', state: 'base' },
  { id: 'statusChecker', from: 'iq', n: '상태 살피기', en: 'Status Checker', d: '동료일 때 이미 상태이상인 적에게 상태이상 기술을 쓰지 않는다.', de: 'As a teammate, does not inflict a status on a foe that already has one.', state: 'base' },
  { id: 'nontraitor', from: 'iq', n: '같은 편 지키기', en: 'Nontraitor', d: '혼란해도 공격이 같은 편에게 맞지 않는다.', de: 'Its attacks never hit allies, even when confused.', state: 'base' },
  { id: 'gapProber', from: 'iq', n: '틈새 노리기', en: 'Gap Prober', d: '기술과 던진 물건이 같은 편을 지나간다.', de: 'Moves and thrown items pass through allies.', state: 'base' },
  { id: 'escapist', from: 'iq', n: '탈출의 힘', en: 'Escapist', d: '구조한 포켓몬을 마을로 보낸다.', de: 'Sends rescued Pokémon back to town.', state: 'base', lock: true },

  // ── 공격
  { id: 'typeAdvantageMaster', from: 'iq', n: '상성의 달인', en: 'Type-Advantage Master', d: '효과가 굉장한 공격의 급소율이 40%가 된다.', de: 'Super-effective attacks have a 40% critical-hit rate.', mod: { seCrit: 40 } },
  { id: 'sureHitAttacker', from: 'iq', n: '빗나가지 않는 공격', en: 'Sure-Hit Attacker', d: '기본 공격이 반드시 맞는다.', de: 'Regular attacks never miss.', mod: { sure: 1 } },
  { id: 'sharpshooter', from: 'iq', n: '급소 노리기', en: 'Sharpshooter', d: '급소율 +15%.', de: 'Critical-hit rate +15%.', mod: { crit: 15 } },
  { id: 'extraStriker', from: 'iq', n: '한 번 더 치기', en: 'Extra Striker', d: '기본 공격이 30% 확률로 두 번 맞는다.', de: 'Regular attacks have a 30% chance to strike twice.', mod: { strike: 0.3 } },
  { id: 'quickStriker', from: 'iq', n: '연달아 치기', en: 'Quick Striker', d: '기본 공격이 늘 두 번 맞는다.', de: 'Regular attacks always strike twice.', mod: { strike: 1 } },
  { id: 'aggressor', from: 'iq', n: '공격적인 자세', en: 'Aggressor', d: '공격과 특수공격 +1단계, 방어와 특수방어 -1단계.', de: 'Attack and Sp. Atk +1, Defense and Sp. Def -1.', mod: { off: 1, def: -1 }, off: true },
  { id: 'defender', from: 'iq', n: '방어적인 자세', en: 'Defender', d: '방어와 특수방어 +1단계, 공격과 특수공격 -1단계.', de: 'Defense and Sp. Def +1, Attack and Sp. Atk -1.', mod: { off: -1, def: 1 }, off: true },
  { id: 'concentrator', from: 'iq', n: '집중하기', en: 'Concentrator', d: '명중 +1단계, 회피 -1단계.', de: 'Accuracy +1, evasion -1.', mod: { acc: 1, eva: -1 }, off: true },
  { id: 'practiceSwinger', from: 'iq', n: '연습 공격', en: 'Practice Swinger', d: '공격이 빗나가면 다음 공격은 공격과 특수공격 +1단계.', de: 'After a miss, Attack and Sp. Atk +1 for the next attack.', mod: { swing: 1 } },
  { id: 'cheerleader', from: 'iq', n: '응원단장', en: 'Cheerleader', d: '옆에 있는 같은 편의 공격과 특수공격 +1단계.', de: 'Adjacent allies get Attack and Sp. Atk +1.', mod: { cheer: 1 } },
  { id: 'erraticPlayer', from: 'iq', n: '변덕쟁이', en: 'Erratic Player', d: '기술의 상성이 커진다: 굉장 1.7배, 별로 0.5배, 무효 0.25배. 맞을 때도 같다.', de: 'Type matchups hit harder: ×1.7, ×0.5, ×0.25. Applies when hit too.', mod: { erratic: 1 }, off: true },
  { id: 'noCharger', from: 'iq', n: '모으지 않기', en: 'No-Charger', d: '한 턴 모으는 기술을 PP 2를 쓰고 바로 쓴다.', de: 'Uses charge-up moves at once for 2 PP.', mod: { noCharge: 1 } },
  { id: 'powerPitcher', from: 'iq', n: '강속구', en: 'Power Pitcher', d: '던진 물건의 데미지 1.5배.', de: 'Thrown items deal ×1.5 damage.', mod: { pitch: 0.5 } },
  { id: 'pierceHurler', from: 'iq', n: '꿰뚫어 던지기', en: 'Pierce Hurler', d: '던진 물건이 벽과 포켓몬을 뚫고 10칸(대각선 9칸)을 날아간다.', de: 'Thrown items fly 10 tiles (9 diagonally) through walls and Pokémon.', mod: { pierce: 1 } },
  { id: 'waryFighter', from: 'iq', n: '조심스러운 싸움', en: 'Wary Fighter', d: '옆의 적에게 공격이 빗나가면 한 칸 물러선다.', de: 'Steps back a tile after missing an adjacent foe.', at: 'missed', run: 'stepBack', off: true },

  // ── 방어
  { id: 'quickDodger', from: 'iq', n: '잽싼 회피', en: 'Quick Dodger', d: '상대 공격의 명중 -10.', de: 'Foes\' accuracy -10.', mod: { dodge: 10 } },
  { id: 'criticalDodger', from: 'iq', n: '급소 피하기', en: 'Critical Dodger', d: '급소에 맞지 않는다.', de: 'Never takes critical hits.', mod: { noCrit: 1 } },
  { id: 'clutchPerformer', from: 'iq', n: '위기의 순간', en: 'Clutch Performer', d: 'HP가 4분의 1 이하이면 회피 +2단계.', de: 'Evasion +2 at 1/4 HP or less.', mod: { clutch: 2 } },
  { id: 'intimidator', from: 'iq', n: '노려보기', en: 'Intimidator', d: '옆에서 공격하는 적을 32% 확률로 움츠리게 해 공격을 막는다.', de: '32% chance to make an adjacent attacker cringe and lose its attack.', at: 'target', run: 'glare', p: { chance: 32 } },
  { id: 'bodyguard', from: 'iq', n: '대신 맞기', en: 'Bodyguard', d: '동료일 때 옆에 있는 같은 편의 HP가 4분의 1 이하이면 공격을 대신 받는다.', de: 'As a teammate, takes attacks for an adjacent ally at 1/4 HP or less.', at: 'guard', run: 'cover' },
  { id: 'counterHitter', from: 'iq', n: '되받아치기', en: 'Counter Hitter', d: '옆에서 물리 공격을 받으면 24% 확률로 데미지의 4분의 1을 돌려준다.', de: '24% chance to return 1/4 of adjacent physical damage.', at: 'struck', run: 'counter', p: { chance: 24, part: 0.25 } },
  { id: 'counterBasher', from: 'iq', n: '맞받아치기', en: 'Counter Basher', d: '옆에서 물리 공격을 받으면 10% 확률로 데미지를 그대로 돌려준다. 방어 -1단계.', de: '10% chance to return all adjacent physical damage. Defense -1.', mod: { physDef: -1 }, at: 'struck', run: 'counter', p: { chance: 10, part: 1 }, off: true },
  { id: 'hitAndRunner', from: 'iq', n: '치고 빠지기', en: 'Hit-and-Runner', d: '공격한 뒤의 반격을 33% 확률로 피한다.', de: '33% chance to avoid counterattacks after hitting.', mod: { slip: 0.33 } },
  { id: 'nonsleeper', from: 'iq', n: '잠들지 않기', en: 'Nonsleeper', d: '잠들지 않는다.', de: 'Never falls asleep.', mod: { awake: 1 } },
  { id: 'selfCurer', from: 'iq', n: '빠른 회복력', en: 'Self-Curer', d: '상태이상이 절반의 턴에 낫는다.', de: 'Status conditions last half as long.', mod: { cure: 1 } },

  // ── 회복과 살림
  { id: 'brickTough', from: 'iq', n: '벽돌 같은 몸', en: 'Brick-Tough', d: '최대 HP +10.', de: 'Max HP +10.', mod: { hp: 10 }, lock: true },
  { id: 'multitalent', from: 'iq', n: '다재다능', en: 'Multitalent', d: '모든 기술의 최대 PP +5.', de: 'Max PP +5 for all moves.', mod: { pp: 5 }, lock: true },
  { id: 'quickHealer', from: 'iq', n: '빠른 자연 회복', en: 'Quick Healer', d: 'HP가 저절로 차는 속도 3.3배.', de: 'Natural HP recovery ×3.3.', mod: { regen: 2.33 } },
  { id: 'wiseHealer', from: 'iq', n: '슬기로운 회복', en: 'Wise Healer', d: 'HP 회복량 +15%.', de: 'HP recovered +15%.', mod: { heal: 0.15 } },
  { id: 'deepBreather', from: 'iq', n: '깊은 숨', en: 'Deep Breather', d: '계단을 내려가면 기술 하나의 PP +1.', de: 'Restores 1 PP to one move after taking the stairs.', at: 'descend', run: 'breathe', p: { pp: 1 } },
  { id: 'ppSaver', from: 'iq', n: 'PP 아끼기', en: 'PP Saver', d: '10% 확률로 PP를 쓰지 않는다.', de: '10% chance to use no PP.', mod: { ppSave: 0.1 } },
  { id: 'energySaver', from: 'iq', n: '기운 아끼기', en: 'Energy Saver', d: '리더일 때 배가 10% 천천히 고파진다.', de: 'As the leader, the belly empties 10% slower.', mod: { hunger: -0.1 } },
  { id: 'survivalist', from: 'iq', n: '생존 전문가', en: 'Survivalist', d: '리더일 때 먹어서 차는 배 +10%.', de: 'As the leader, food fills the belly 10% more.', mod: { belly: 0.1 } },
  { id: 'natureGifter', from: 'iq', n: '자연의 나눔', en: 'Nature Gifter', d: '리더일 때 먹은 열매와 씨앗의 회복 효과를 동료도 받는다.', de: 'As the leader, healing Berries and Seeds it eats also heal teammates.', at: 'ate', run: 'share' },
  { id: 'coinWatcher', from: 'iq', n: '돈 찾기', en: 'Coin Watcher', d: '리더일 때 줍는 돈 1.2배.', de: 'As the leader, picks up ×1.2 money.', mod: { money: 0.2 } },
  { id: 'haggler', from: 'iq', n: '흥정하기', en: 'Haggler', d: '리더일 때 던전 상점에서 20% 싸게 사고 20% 비싸게 판다.', de: 'As the leader, dungeon shops sell 20% cheaper and buy 20% higher.', mod: { deal: 0.2 } },
  { id: 'expElite', from: 'iq', n: '경험치 엘리트', en: 'Exp. Elite', d: '적을 쓰러뜨려 얻는 경험치 +10%.', de: 'EXP from defeated foes +10%.', mod: { exp: 0.1 } },
  { id: 'fastFriend', from: 'iq', n: '친화력', en: 'Fast Friend', d: '리더일 때 영입 확률 +5%.', de: 'As the leader, recruit rate +5%.', mod: { recruit: 50 } },
  { id: 'collector', from: 'iq', n: '수집가', en: 'Collector', d: '이 포켓몬이 쓰러뜨린 적이 보물 상자를 남길 확률 3.3배.', de: 'Foes it defeats are ×3.3 as likely to leave a treasure box.', mod: { collect: 2.29 } },

  // ── 우정 (수치는 balance.js 의 bond). need 는 우정 단계. 설명의 {low} {up} {endure} {combo} 는 그 수치로 바뀐다 (systems/skills.js desc)
  { id: 'bondCheer', from: 'bond', need: 2, n: '응원', en: 'Encourage', d: '리더와 이 동료 가운데 한쪽의 HP가 {low}% 아래로 떨어지면 다른 쪽의 공격·방어·특수공격·특수방어 +{up}단계.', de: 'When the leader or this teammate drops below {low}% HP, the other gets Attack, Defense, Sp. Atk and Sp. Def +{up}.', at: 'mateLowHp', run: 'encourage' },
  { id: 'bondEndure', from: 'bond', need: 3, n: '버티기', en: 'Hang On', d: '동료일 때 쓰러질 공격을 {endure}% 확률로 HP 1로 버틴다.', de: 'As a teammate, {endure}% chance to survive a knockout attack with 1 HP.', at: 'fatal', run: 'endure' },
  { id: 'bondCombo', from: 'bond', need: 4, n: '협동 공격', en: 'Team Attack', d: '리더가 공격한 적 옆에 있으면 {combo}% 확률로 이어서 공격한다.', de: '{combo}% chance to follow up on a foe the leader hit while next to it.', at: 'leadHit', run: 'followUp' },
];
