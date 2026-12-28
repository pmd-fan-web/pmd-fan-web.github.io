// 게임 가이드: 엔딩 뒤
'use strict';

EX.view.guide.add('after', [
  { id: 'hard', n: '하드모드', en: 'Hard Mode', html() {
    const G = EX.view.guide, B = EX.data.balance.boss, H = HARD_HOUSE;
    return G.table(
      [L('열리는 때', 'Opens'), L('엔딩을 보면.', 'After the ending.')],
      [L('들어가기', 'Entering'), L('자기 레벨과 모습 그대로. 경험치와 숙련도가 오른다.', 'At your own level and form. EXP and mastery rise.')],
      [L('적', 'Foes'), L(`HP ${HARD_FOE.hp}배, 능력치 ${HARD_FOE.stat}배. 좋은 기술을 골라 들고, ${HARD_SPAWN.join('~')}턴마다 다시 나타난다.`, `HP ×${HARD_FOE.hp}, stats ×${HARD_FOE.stat}. Well-chosen moves; a new one every ${HARD_SPAWN.join('–')} turns.`)],
      [L('보스', 'Bosses'), L(`HP ${B.hardHp}배, 능력치 ${B.hardStat}배.`, `HP ×${B.hardHp}, stats ×${B.hardStat}.`)],
      [L('층', 'Floors'), L(`몬스터하우스는 2층부터 ${G.pct(H.first)}, 한 층에 최대 ${H.max}개. 배고픔 ${HARD_BELLY_MUL}배.`, `Monster Houses ${G.pct(H.first)} from floor 2, up to ${H.max} a floor. Belly drains ×${HARD_BELLY_MUL}.`)],
      [L('없는 것', 'Not here'), L('구조 요청, 임무, 쉼터.', 'Rescue requests, missions, rest stops.')])
      + G.h(L('적의 레벨', 'Enemy levels')) + `<p>${HARD_LIST.map(id => `${esc(dungeonById(id).n)} <b>${hardLv(id)}</b>`).join(' · ')}</p>`;
  } },
  { id: 'medals', n: '클리어 메달', en: 'Clear medals', html() {
    const G = EX.view.guide;
    return G.table(
      EX.data.medals.map(m => [`${m.icon} ${L(m.n, m.en)}`, `${L(m.d, m.de)}.`]),
      [L('세는 법', 'Counting'), L('포켓몬마다. 진화하기 전의 기록도 합친다. 숨은 던전, 기믹 던전, 청정의 탑은 들어가지 않는다.', 'Per Pokémon, counting clears from before it evolved. Hidden and gimmick dungeons and the Purity Tower are left out.')],
      [L('하드모드 메달', 'Hard Mode medal'), L(`하드모드의 ${esc(jo(dungeonById(EX.systems.loops.last()).n, '을'))} 함께 깬 리더와 동료가 받는다. 회차마다 하나. 회차를 넘겨도 레벨이 그대로다.`, `For the leader and teammates who clear ${esc(dungeonById(EX.systems.loops.last()).n)} on Hard Mode, once per playthrough. They keep their level in the next one.`)]);
  } },
  { id: 'loops', n: '회차', en: 'Playthroughs', html() {
    const G = EX.view.guide, S = EX.data.balance.start;
    return G.table(
      [L('넘기기', 'Starting'), L(`하드모드의 ${esc(jo(dungeonById(EX.systems.loops.last()).n, '을'))} 깨면 기록 → 이야기에서. 되돌릴 수 없다.`, `After clearing ${esc(dungeonById(EX.systems.loops.last()).n)} on Hard Mode, from Records → Story. It can't be undone.`)])
      + G.grid([L('처음으로', 'Starts over'), L('남는 것', 'Kept')], [
        [L('이야기, 퀘스트, 던전 클리어 기록', 'Story, quests, dungeon clears'), L('동료, 재능, IQ, 우정, 능력치', 'Teammates, talents, IQ, bond, stats')],
        [L(`동료의 레벨 → Lv${S.level}`, `Teammates' levels → Lv${S.level}`), L('하드모드 메달을 받은 포켓몬의 레벨', 'Levels of those with a Hard Mode medal')],
        [L(`돈 → ₽${S.money}, 탐험 소모품`, `Money → ₽${S.money}, consumables`), L('지닌 물건, 전용 도구, 보물, 구미, 상자', 'Held and signature items, treasures, Gummis, boxes')],
        [L('하드모드 클리어 기록', 'Hard Mode clears'), L('도감, 업적, 메달, 이로치, 탐험대 등급', 'Dex, records, medals, shinies, team rank')]])
      + `<p class="dim">${L('퀘스트 보상을 다시 받는다. 엔딩 뒤에 열린 곳은 열려 있다.', 'Quest rewards can be earned again. Places opened after the ending stay open.')}</p>`;
  } },
  { id: 'endless', n: '끝없는 던전', en: 'Endless Dungeon', html() {
    const G = EX.view.guide, E = ENDLESS;
    return G.table(
      [L('열리는 때', 'Opens'), L(`${esc(jo(dungeonById(dungeonById('endless').req).n, '을'))} 클리어하면.`, `After clearing ${esc(dungeonById(dungeonById('endless').req).n)}.`)],
      [L('들어가기', 'Entering'), L(`Lv${rogueLv(dungeonById('endless'))}로 혼자. 지닌 물건과 가방 물건 ${E.carry}개. 영양제와 구미의 능력치는 레벨에 비례한다.`, `Alone at Lv${rogueLv(dungeonById('endless'))}, with your held item and ${E.carry} bag items. Vitamin and Gummi stats scale with level.`)],
      [L('적', 'Foes'), L(`1층 Lv${endlessLv(1)}, ${E.maxFloor}층 Lv${endlessLv(E.maxFloor)}, 그 뒤 층마다 +${E.afterStep}. 이 던전에서는 레벨이 Lv${ENDLESS_MAX_LEVEL}까지 오른다. 하드모드처럼 좋은 기술을 골라 든다.`, `Lv${endlessLv(1)} on floor 1, Lv${endlessLv(E.maxFloor)} on ${E.maxFloor}, then +${E.afterStep} a floor. Levels go up to Lv${ENDLESS_MAX_LEVEL} here. Well-chosen moves, as in Hard Mode.`)],
      [L('보스', 'Bosses'), L(`${E.bossEvery}층마다 전설·환상, 하드모드의 배율. 주인인 보스는 ${G.pct(EX.data.balance.chest.boss.chance)}로 전용 도구를 떨어뜨린다. 이기면 돌아갈 수 있다. ${E.allyEvery}층마다 동료가 합류한다. 최대 ${E.allyMax}마리.`, `A Legendary every ${E.bossEvery} floors with Hard Mode stats. An owner drops its signature item ${G.pct(EX.data.balance.chest.boss.chance)} of the time. Beat it and you may go home. A teammate joins every ${E.allyEvery} floors, up to ${E.allyMax}.`)],
      [L('도달 보상', 'Depth reward'), [20, 50, 100].map(f => L(`${f}층 ₽${endlessPay(f)}`, `floor ${f}: ₽${endlessPay(f)}`)).join(' · ')],
      [L('구미', 'Gummis'), L(`능력치 +${endlessGummyAmt('atk')}, 최대 +${endlessGummyCap('atk')}. 그 탐험 동안만.`, `Stats +${endlessGummyAmt('atk')}, up to +${endlessGummyCap('atk')}, for that run.`)],
      [L('쓰러지면', 'Fainting'), L('주운 것을 잃고, 들고 간 것 중 남은 것만 돌아온다.', "You lose what you found; what's left of what you brought returns.")])
      + G.h(L('11층부터 10층마다 바뀌는 규칙', 'Rules that change every 10 floors from 11')) + G.table(Object.values(ENDLESS_RULES).map(r => [`${r.icon} ${esc(r.n)}`, esc(r.d)]));
  } },
  { id: 'rogue', n: '로그라이크', en: 'Roguelikes', html() {
    const G = EX.view.guide, P = dungeonById('purity');
    return G.table(
      [L('들어가기', 'Entering'), L(`Lv${ROGUE_LEVEL}, 오랭열매 2개와 사과 1개로 혼자. 지닌 물건은 그대로 지니고 잃지 않는다.`, `Alone at Lv${ROGUE_LEVEL} with 2 Oran Berries and 1 Apple. Your held item comes along and is never lost.`)],
      [L('나오면', 'Leaving'), L('레벨과 가방이 원래대로. 클리어하거나 탈출하면 주운 돈과 물건을 가져오고, 쓰러지면 잃는다.', 'Level and bag return to normal. Clear or escape to keep the money and items found; faint and you lose them.')],
      [esc(P.n), L(`Lv${rogueLv(P)}, 가방과 지닌 물건 없이 ${P.floors}층. 보스가 없고 전설·환상은 들어가지 못한다. 클리어할 때마다 ${EX.systems.chests.pureText()}, ${G.item('purecrystal')}.`, `Lv${rogueLv(P)}, no bag or held item, ${P.floors} floors. No bosses, no Legendaries. Each clear gives ${EX.systems.chests.pureText()} and a ${G.item('purecrystal')}.`)])
      + G.h(L('던전', 'Dungeons')) + G.grid(['', L('층', 'Floors'), L('적 레벨', 'Enemy Lv')], DUNGEONS.filter(d => d.mode === 'rogue' && !d.daily && !d.endless).map(d => [esc(d.n), d.floors, d.lv.join('~')]));
  } },
  { id: 'daily', n: '오늘의 도전', en: 'Daily Challenge', html() {
    const G = EX.view.guide, D = Progress.DAILY, R = Progress.DAILY_REWARD;
    return G.table(
      [L('던전', 'Dungeon'), L(`날마다 바뀌는 ${D.floors}층 로그라이크. 같은 날이면 누구나 같은 포켓몬과 같은 맵.`, `A ${D.floors}-floor roguelike that changes daily. The same Pokémon and map for everyone that day.`)],
      [L('들어가기', 'Entering'), L(`그날의 포켓몬, Lv${ROGUE_LEVEL}. 하루 한 번, 그 뒤로는 연습.`, `That day's Pokémon at Lv${ROGUE_LEVEL}. Once a day, then practice.`)],
      [L('물건', 'Items'), L('돈 무더기 대신 물건이 떨어진다.', 'Items instead of money piles.')],
      [L('보상', 'Reward'), L(`도달한 층 × ₽${R.floor}, 완주하면 +₽${R.clear}.`, `Floors reached × ₽${R.floor}, +₽${R.clear} for finishing.`)],
      [L('기록', 'Record'), L('탐험의 오늘의 도전에서 복사해 견줄 수 있다.', 'Copy it from Daily under Explore to compare.')]);
  } },
]);
