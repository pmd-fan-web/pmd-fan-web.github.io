// 게임 가이드: 배틀 기믹
'use strict';

EX.view.guide.add('gimmick', [
  { id: 'gauge', n: '기믹 게이지', en: 'The gimmick gauge', html() {
    const G = EX.view.guide, B = EX.data.balance.gimmick, g = B.gauge, starts = Object.entries(EX.data.bossGimmicks).filter(([, b]) => b.start).map(([id]) => id);
    return G.table(
      [L('게이지', 'Gauge'), L(`탐험대에 하나. ${g.max}%가 되면 지닌 물건의 기믹을 쓰고 0이 된다.`, `One per team. At ${g.max}%, use the gimmick of a held item; it then drops to 0.`)],
      [L('차는 양', 'Filling'), L(`적의 최대 HP만큼 데미지를 주면 ${g.deal}%, 자기 최대 HP만큼 맞으면 ${g.take}%. 보스에게 준 데미지는 ${g.boss}배.`, `Dealing a foe's full HP: ${g.deal}%. Taking your own full HP: ${g.take}%. Damage to bosses counts ×${g.boss}.`)],
      [L('물건', 'Items'), L(`Z크리스탈은 Z기술, ${G.item('dynaband')}는 다이맥스, ${G.item('terapiece')}는 테라스탈.`, `Z-Crystals: Z-Moves. ${G.item('dynaband')}: Dynamax. ${G.item('terapiece')}: Terastallization.`)],
      [L('턴', 'Turn'), L('Z기술만 한 턴을 쓴다. 층을 넘어가면 풀린다.', 'Only Z-Moves take a turn. Effects end when you change floors.')],
      [L('동료', 'Teammates'), L('스스로 쓴다. 설정의 플레이에서 끌 수 있다.', 'Use them on their own. Turn this off under Play in settings.')],
      [L('보스', 'Bosses'), L(`일부만, HP ${G.pct(B.boss.at)} 이하에서 한 번. ${starts.map(id => esc(dungeonById(id).n)).join('·')}의 보스는 다이맥스한 채로 시작한다.`, `Only some, once, at ${G.pct(B.boss.at)} HP or less. The bosses of ${starts.map(id => esc(dungeonById(id).n)).join(' and ')} start out Dynamaxed.`)],
      [L('울트라버스트·스텔라폼', 'Ultra Burst, Stellar Form'), L(`${B.form.turns}턴. 그 모습이 되고 주는 데미지 ${B.form.deal}배, 받는 데미지 ${B.form.take}배.`, `${B.form.turns} turns in that form, dealing ×${B.form.deal} and taking ×${B.form.take} damage.`)]);
  } },
  { id: 'mega', n: '메가진화·원시회귀', en: 'Mega Evolution, Primal Reversion', html() {
    const G = EX.view.guide, R = MEGA_RATE;
    return G.table(
      [L('조건', 'How'), L('자기 메가스톤이나 쪽빛구슬·주홍구슬을 지니면 마을과 던전에서 늘 그 모습. 게이지와 턴 제한이 없다.', 'Hold its Mega Stone, Blue Orb or Red Orb: always in that form, in town and dungeons. No gauge, no turn limit.')],
      [L('바뀌는 것', 'Changes'), L('능력치·타입·특성.', 'Stats, types and Ability.')],
      [esc(spName(384)), L('물건 없이 화룡점정을 배우고 있으면 된다. 그동안 배틀 기믹은 쓰지 못한다.', "Needs no item, only to know Dragon Ascent. Can't use battle gimmicks meanwhile.")],
      [L('보스', 'Bosses'), L(`HP ${G.pct(EX.data.balance.gimmick.boss.at)} 이하에서 한 번.`, `Once, at ${G.pct(EX.data.balance.gimmick.boss.at)} HP or less.`)],
      [L('메가스톤', 'Mega Stones'), L(`${MEGA_ACT}막부터, 던전 타입에 맞는 것만. 보스와 이로치 ${G.pct(R.boss, 2)}, 바닥과 적 ${G.pct(R.floor, 2)}. ${esc(jo(dungeonById('resonance').n, '을'))} 처음 클리어하면 하나를 고른다.`, `From act ${MEGA_ACT}, matching the dungeon's types. Bosses and shinies ${G.pct(R.boss, 2)}, floors and foes ${G.pct(R.floor, 2)}. Choose one on first clearing ${esc(dungeonById('resonance').n)}.`)]);
  } },
  { id: 'zmove', n: 'Z기술', en: 'Z-Moves', html() {
    const G = EX.view.guide;
    return G.table(
      [L('조건', 'How'), L('지닌 Z크리스탈과 같은 타입의 공격 기술 하나를 골라 한 번 쓴다.', "Pick one attack of the held Z-Crystal's type and use it once.")],
      [L('드는 것', 'Cost'), L('게이지 전부, 그 기술의 PP 1, 한 턴.', 'The whole gauge, 1 PP of that move, one turn.')],
      [L('위력', 'Power'), L('바탕 기술이 셀수록 세다. 추가 효과와 기술 숙련도는 붙지 않는다.', 'Rises with the base move. No added effects or mastery.')],
      [L('범위', 'Range'), L('바탕 기술과 같고 반드시 맞는다. 통하는 적이 닿지 않으면 쓸 수 없다.', "The base move's, and it never misses. Can't be used with no foe in reach that it affects.")],
      [L('보스', 'Bosses'), L('쓰기 한 턴 앞에 알린다.', 'Announced one turn ahead.')],
      [L('Z크리스탈', 'Z-Crystals'), L(`타입마다 하나, ${EX.data.zCrystals.length}개. 이야기에서 주인공 타입의 것을 받고, 상점의 진열과 던전 바닥에서도 나온다.`, `${EX.data.zCrystals.length}, one per type. The story gives one of the hero's type; others come from shop wares and dungeon floors.`)]);
  } },
  { id: 'dynamax', n: '다이맥스와 거다이맥스', en: 'Dynamax and G-Max', html() {
    const G = EX.view.guide, D = EX.data.balance.gimmick.dmax, w = D.size * 2 + 1;
    return G.table(
      [L('이어지는 턴', 'Lasts'), L(`${D.turns}턴`, `${D.turns} turns`)], ['HP', G.times(D.hp)],
      [L('기술', 'Moves'), L(`공격 기술은 다이맥스 기술, 변화 기술은 다이월이 된다. 효과는 데미지를 받은 상대에게만.`, 'Attacks become Max Moves, status moves Max Guard. Effects only apply to foes that take damage.')],
      [L('크기', 'Size'), L(`${w}×${w}칸. 둘레에 벽과 적이 없어야 쓸 수 있고, 좁은 통로에는 들어가지 못한다.`, `${w}×${w} tiles. Needs no walls or foes in that area, and can't enter narrow halls.`)],
      EX.view.gmax.guideRow());
  } },
  { id: 'tera', n: '테라스탈', en: 'Terastallization', html() {
    const G = EX.view.guide, T = EX.data.balance.gimmick.tera;
    return G.table(
      [L('이어지는 턴', 'Lasts'), L(`${T.turns}턴`, `${T.turns} turns`)],
      [L('효과', 'Effect'), L(`테라 타입 하나가 된다. 테라 타입의 기술은 자기 타입 배율을 받고, 원래 타입과 같으면 ${T.same}배.`, `Becomes its Tera Type alone. Moves of that type get the own-type bonus, ×${T.same} if it was already its type.`)],
      [L('테라 타입', 'Tera Type'), L(`합류할 때 정해진다. ${G.pct(1 - T.other)}는 자기 타입, ${G.pct(T.other)}는 다른 타입.`, `Set when it joins: ${G.pct(1 - T.other)} one of its own types, ${G.pct(T.other)} another.`)],
      [L('바꾸기', 'Changing'), L(`마을의 상태 창에서 ${G.item('terapiece')} ${T.cost}개로.`, `${T.cost} ${G.item('terapiece')} in the status window in town.`)]);
  } },
]);
