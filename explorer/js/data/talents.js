// 재능 표. 한 줄 = 재능 하나. 등급마다의 수치는 balance.js 의 talent.values[id] (null 이면 그 등급에는 없다)
// 원작에 없는 것이라 이름과 내용은 새로 정한 것이다. 스킬 공통 틀의 한 줄(from: 'talent')로 바꾸는 것은 systems/talents.js
//   n·en 이름, d·de 설명 ({v} 는 그 등급의 수치, {hp} 는 balance.js 의 pinchHp)
//   mod  늘 듣는 값의 이름, unit 수치 1 이 그 값으로 얼마인가. 쓰는 쪽이 EX.systems.skills.mod(c, 이름) 으로 읽는다
//   at·run  발동 시점과 효과 (systems/skillfx.js). 수치는 확률 %
'use strict';

EX.data.talentGrades = ['C', 'B', 'A', 'S'];   // 낮은 등급부터

// 특훈 재료. 등급의 확률과 나오는 곳은 balance.js 의 talent.train·drop. 앞의 것이 도장에서 처음 골라져 있다
EX.data.talentMats = [
  { id: 'talentshard', n: '재능의 조각', en: 'Talent Shard', d: '도장의 특훈에 쓴다.', de: 'Used for training at the dojo.', sell: 1000, icon: '🔹' },
  { id: 'talentstar', n: '재능의 결정', en: 'Talent Crystal', d: '도장의 특훈에 쓴다. 재능의 조각보다 높은 등급이 잘 나온다.', de: 'Used for training at the dojo. High grades are more likely than with a Talent Shard.', sell: 5000, icon: '🌟' },
];

EX.data.talents = [
  // ── 전투
  { id: 'power', n: '굳센 힘', en: 'Strong Arm', d: '물리 공격의 데미지 +{v}%.', de: 'Physical damage +{v}%.', mod: 'phys', unit: 0.01 },
  { id: 'mind', n: '맑은 정신', en: 'Clear Mind', d: '특수 공격의 데미지 +{v}%.', de: 'Special damage +{v}%.', mod: 'spec', unit: 0.01 },
  { id: 'hide', n: '두꺼운 가죽', en: 'Thick Hide', d: '받는 물리 데미지 -{v}%.', de: 'Physical damage taken -{v}%.', mod: 'physCut', unit: 0.01 },
  { id: 'calm', n: '단단한 마음', en: 'Steady Heart', d: '받는 특수 데미지 -{v}%.', de: 'Special damage taken -{v}%.', mod: 'specCut', unit: 0.01 },
  { id: 'body', n: '튼튼한 몸', en: 'Sturdy Body', d: '최대 HP +{v}.', de: 'Max HP +{v}.', mod: 'hp', unit: 1 },
  { id: 'aim', n: '정확한 눈', en: 'Keen Aim', d: '명중률 +{v}%.', de: 'Accuracy +{v}%.', mod: 'hit', unit: 0.01 },
  { id: 'sharp', n: '날카로운 감', en: 'Sharp Sense', d: '급소율 +{v}%.', de: 'Critical-hit rate +{v}%.', mod: 'crit', unit: 1 },
  { id: 'hunter', n: '거물 사냥꾼', en: 'Giant Hunter', d: '보스에게 주는 데미지 +{v}%.', de: 'Damage to bosses +{v}%.', mod: 'bossDmg', unit: 0.01 },
  { id: 'might', n: '타고난 힘', en: 'Born Fighter', d: '주는 데미지 +{v}%.', de: 'Damage dealt +{v}%.', mod: 'might', unit: 0.01 },
  { id: 'guard', n: '타고난 몸', en: 'Born Guardian', d: '받는 데미지 -{v}%.', de: 'Damage taken -{v}%.', mod: 'cut', unit: 0.01 },
  { id: 'pinch', n: '뒷심', en: 'Last Push', d: 'HP가 {hp}% 이하이면 주는 데미지 +{v}%.', de: 'Damage dealt +{v}% at {hp}% HP or less.', mod: 'pinch', unit: 0.01 },
  { id: 'grit', n: '끈기', en: 'Grit', d: '쓰러질 공격을 {v}% 확률로 HP 1로 버틴다.', de: '{v}% chance to survive a knockout attack with 1 HP.', at: 'fatal', run: 'grit' },
  { id: 'ward', n: '강한 체질', en: 'Tough Constitution', d: '상태이상을 {v}% 확률로 막는다.', de: '{v}% chance to block a status condition.', mod: 'ward', unit: 0.01 },
  { id: 'vigor', n: '기세', en: 'Momentum', d: 'HP가 가득하면 주는 데미지 +{v}%.', de: 'Damage dealt +{v}% at full HP.', mod: 'vigor', unit: 0.01 },
  { id: 'weak', n: '약점 찌르기', en: 'Weak-Point Strike', d: '효과가 굉장한 공격의 데미지 +{v}%.', de: 'Super-effective damage +{v}%.', mod: 'weak', unit: 0.01 },
  { id: 'own', n: '타입 달인', en: 'Type Master', d: '자기 타입 기술의 데미지 +{v}%.', de: 'Own-type move damage +{v}%.', mod: 'own', unit: 0.01 },
  { id: 'vanguard', n: '선봉', en: 'Vanguard', d: '리더일 때 주는 데미지 +{v}%.', de: 'Damage dealt +{v}% as the leader.', mod: 'vanguard', unit: 0.01 },
  { id: 'escort', n: '호위', en: 'Escort', d: '동료일 때 받는 데미지 -{v}%.', de: 'Damage taken -{v}% as a teammate.', mod: 'escort', unit: 0.01 },
  { id: 'iron', n: '철벽', en: 'Iron Wall', d: 'HP가 가득하면 받는 데미지 -{v}%.', de: 'Damage taken -{v}% at full HP.', mod: 'iron', unit: 0.01 },
  { id: 'buffer', n: '상성 방패', en: 'Type Shield', d: '효과가 굉장한 공격을 받을 때 데미지 -{v}%.', de: 'Super-effective damage taken -{v}%.', mod: 'buffer', unit: 0.01 },
  { id: 'pack', n: '무리 사냥', en: 'Pack Hunter', d: '옆에 같은 편이 있으면 주는 데미지 +{v}%.', de: 'Damage dealt +{v}% next to an ally.', mod: 'pack', unit: 0.01 },
  { id: 'lone', n: '외로운 늑대', en: 'Lone Wolf', d: '옆에 같은 편이 없으면 주는 데미지 +{v}%.', de: 'Damage dealt +{v}% with no ally next to it.', mod: 'lone', unit: 0.01 },
  { id: 'weather', n: '날씨 타기', en: 'Weather Rider', d: '날씨가 있으면 주는 데미지 +{v}%.', de: 'Damage dealt +{v}% in any weather.', mod: 'wxDmg', unit: 0.01 },
  { id: 'chain', n: '연쇄', en: 'Chain Reaction', d: '적을 쓰러뜨린 다음 공격의 데미지 +{v}%.', de: 'After defeating a foe, the next attack deals +{v}% damage.', mod: 'chain', unit: 0.01 },
  { id: 'opener', n: '선제', en: 'First Strike', d: '층에서 처음 하는 공격이 반드시 급소에 맞는다.', de: 'The first attack on each floor is always a critical hit.', mod: 'opener', unit: 0.01 },
  { id: 'chase', n: '추격', en: 'Pursuit', d: '공격 기술이 {v}% 확률로 한 번 더 나간다.', de: 'Attack moves go off a second time {v}% of the time.', mod: 'chase', unit: 0.01 },
  { id: 'leech', n: '흡수', en: 'Absorption', d: '준 데미지의 {v}%만큼 HP를 회복한다.', de: 'Restores HP equal to {v}% of the damage dealt.', mod: 'leech', unit: 0.01 },
  { id: 'nimble', n: '재빠른 발', en: 'Quick Feet', d: '받는 공격의 명중 -{v}.', de: 'Accuracy of attacks against it -{v}.', mod: 'dodge', unit: 1 },
  { id: 'wicked', n: '독한 손', en: 'Wicked Touch', d: '기술에 붙은 상태이상과 능력 변화의 확률이 {v}% 커진다.', de: "Moves' added effects are {v}% more likely.", mod: 'wicked', unit: 0.01 },
  { id: 'gimmick', n: '기믹의 달인', en: 'Gimmick Master', d: '자기 데미지로 차는 기믹 게이지 +{v}%.', de: 'Gimmick gauge filled by its own battles +{v}%.', mod: 'gauge', unit: 0.01 },
  // ── 탐험
  { id: 'gut', n: '든든한 위', en: 'Hearty Stomach', d: '먹은 회복 물건의 회복량 +{v}%.', de: 'HP restored by healing items +{v}%.', mod: 'gut', unit: 0.01 },
  { id: 'breath', n: '긴 호흡', en: 'Long Breath', d: '모든 기술의 최대 PP +{v}.', de: 'Max PP of all moves +{v}.', mod: 'pp', unit: 1 },
  { id: 'pitch', n: '멀리 던지기', en: 'Strong Throw', d: '던진 물건의 데미지 +{v}%.', de: 'Thrown item damage +{v}%.', mod: 'pitch', unit: 0.01 },
  { id: 'recruit', n: '영입의 손', en: 'Welcoming Hand', d: '리더일 때 영입 확률 +{v}%p.', de: 'As the leader, recruit rate +{v}%p.', mod: 'recruit', unit: 10 },
  { id: 'boxes', n: '상자 냄새', en: 'Box Sniffer', d: '리더일 때 쓰러뜨린 적이 보물 상자를 남길 확률이 {v}% 커진다.', de: 'As the leader, defeated foes are {v}% more likely to leave a treasure box.', mod: 'chest', unit: 0.01 },
  { id: 'bond', n: '우정의 끈', en: 'Bond Thread', d: '우정이 {v}% 더 오른다.', de: 'Bond rises {v}% more.', mod: 'bond', unit: 0.01 },
  { id: 'hunger', n: '작은 위장', en: 'Small Stomach', d: '리더일 때 배가 {v}% 천천히 고파진다.', de: 'As the leader, the belly empties {v}% slower.', mod: 'hunger', unit: -0.01 },
  { id: 'money', n: '반짝이는 눈', en: 'Sparkling Eyes', d: '리더일 때 줍는 돈 +{v}%.', de: 'As the leader, picks up {v}% more money.', mod: 'money', unit: 0.01 },
  { id: 'exp', n: '빠른 배움', en: 'Fast Learner', d: '적을 쓰러뜨려 얻는 경험치 +{v}%.', de: 'EXP from defeated foes +{v}%.', mod: 'exp', unit: 0.01 },
  { id: 'mend', n: '타고난 회복력', en: 'Natural Recovery', d: '저절로 차는 HP +{v}%.', de: 'Natural HP recovery +{v}%.', mod: 'regen', unit: 0.01 },
  { id: 'shake', n: '금방 낫는 몸', en: 'Quick Recovery', d: '상태이상이 {v}% 빨리 낫는다.', de: 'Status conditions wear off {v}% sooner.', mod: 'shake', unit: 0.01 },
  { id: 'sight', n: '넓은 시야', en: 'Wide View', d: '통로의 시야 +{v}칸.', de: 'Sight range in corridors +{v} tiles.', mod: 'sight', unit: 1 },
  { id: 'step', n: '가벼운 발', en: 'Light Step', d: '밟은 함정을 {v}% 확률로 피한다.', de: '{v}% chance to avoid a trap it steps on.', at: 'trap', run: 'sidestep' },
  { id: 'find', n: '좋은 코', en: 'Good Nose', d: '리더일 때 쓰러뜨린 적이 물건이나 돈을 남길 확률이 {v}% 커진다.', de: 'As the leader, defeated foes are {v}% more likely to leave an item or money.', mod: 'find', unit: 0.01 },
  { id: 'thrift', n: '아끼는 버릇', en: 'Thrifty', d: '{v}% 확률로 PP를 쓰지 않는다.', de: '{v}% chance to use no PP.', mod: 'ppSave', unit: 0.01 },
];
