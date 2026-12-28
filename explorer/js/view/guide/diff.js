// 게임 가이드: 달라진 점. 원작 = 불가사의 던전 탐험대, 본가 = 본편 4·5세대. 이 게임의 숫자는 표에서 읽고, 저쪽의 숫자는 그 게임의 사실이라 여기에 적는다
'use strict';

EX.view.guide.oldName = () => L('기존', 'Earlier game');
// 기존 미궁 탐험대와 견주는 줄 [무엇, 기존, 이 게임, 첫 시작 안내에도 쓰는 줄이면 1]. 첫 시작 안내(view/town/intro.js)가 고른 줄을 함께 쓴다
EX.view.guide.oldRows = () => {
  const G = EX.view.guide, B = EX.data.balance, S = EX.data.statuses, V = VITAMINS, X = B.exp, hp = B.boss.hp;
  const story = DUNGEONS.filter(d => d.mode === 'normal'), span = k => `Lv${Math.min(...story.map(d => d[k][0]))}~${Math.max(...story.map(d => d[k][1]))}`;
  return [
    [L('능력치와 데미지', 'Stats and damage'), L('본가의 식', 'Main series formulas'), L('원작 탐험대의 식', 'Explorers formulas'), 1],
    [L('능력 단계', 'Stat stages'), '±6', `±${B.change.max}`],
    [L('스피드의 명중 보정', 'Speed and accuracy'), '±20%', `±${G.pct(B.speed.max)}`],
    [L('독', 'Poison'), L('2턴마다 최대 HP의 1/14, 15턴', '1/14 max HP every 2 turns, 15 turns'), L(`${S.psn.every}턴마다 ${S.psn.damage}, 층을 옮길 때까지`, `${S.psn.damage} every ${S.psn.every} turns, until the next floor`)],
    [L('던전이 열리는 순서', 'Opening dungeons'), L('앞 던전을 클리어', 'Clear the one before'), L('메인퀘스트', 'Main quests'), 1],
    [L('바로 영입', 'Recruit now'), L('없음', 'None'), L('기존 게임에서 영입했던 종은 도감에서', 'From the Dex, if recruited in the earlier game')],
    [L('파트너', 'Partner'), L('없음', 'None'), L('엔딩 전에는 늘 함께', 'Always along until the ending'), 1],
    [L('영입한 레벨', 'Recruit level'), 'Lv5', L(`쓰러뜨린 레벨, 리더까지`, "The level defeated at, up to the leader's")],
    [L('영입 확률', 'Recruit chance'), L('리더의 레벨과 등급', "Leader's level and team rank"), L('종마다 다름, 리더의 레벨', "Species and leader's level")],
    [L('영입한 뒤', 'After recruiting'), L('마을로', 'To town'), L('자리가 있으면 그 자리에서 함께', 'Comes along if there is room')],
    [L('구미', 'Gummis'), L('능력치', 'Stats'), L('IQ, 우정, 가끔 능력치', 'IQ, bond, sometimes stats'), 1],
    [L('영양제', 'Vitamins'), L('HP +4, 나머지 +2', 'HP +4, others +2'), L(`HP·공격·방어 등 +${V.protein[3]}, 스피드 +${V.carbos[3]}`, `+${V.protein[3]}, Speed +${V.carbos[3]}`)],
    [L('기술 숙련도', 'Move mastery'), 'PP', L('PP, 위력, 명중', 'PP, power, accuracy')],
    [L('IQ 스킬·재능·우정', 'IQ skills, talents, bond'), L('없음', 'None'), L('있음', 'Yes'), 1],
    [L('메가진화', 'Mega Evolution'), L('층에 들어설 때', 'On entering a floor'), L('마을에서도 늘', 'Always, in town too')],
    [L('Z기술·다이맥스·테라스탈', 'Z-Moves, Dynamax, Tera'), L('없음', 'None'), L('있음', 'Yes'), 1],
    [L('보스', 'Bosses'), L('HP 3.5배, 부하 둘', 'HP ×3.5, two minions'), L(`HP ${hp[0][1]}~${hp.at(-1)[1]}배, ${B.boss.guards ? `부하 ${B.boss.guards}` : '부하 없음'}`, `HP ×${hp[0][1]}–${hp.at(-1)[1]}, ${B.boss.guards || 'no'} minions`)],
    [L('일반·테마 던전의 적', 'Foes in normal and themed dungeons'), span('tableLv'), span('lv')],
    [L('레벨이 낮은 적의 경험치', 'EXP from weaker foes'), L('5세대식, 6레벨부터 크게 줄어듦', 'Gen 5 style, far less from 6 levels down'), L(`한 레벨에 ${G.pct(X.gap.step)}씩, 하한 ${G.pct(X.gap.min)}`, `${G.pct(X.gap.step)} less a level, at least ${G.pct(X.gap.min)}`)],
    [L('혼자일 때 받는 데미지', 'Damage taken solo'), '×0.85', `×${SOLO_DMG_MUL}`],
    [L('긴 던전', 'Long dungeons'), L('쉼터 없음', 'No rest stop'), L(`${B.rest.from}층부터 쉼터`, `Rest stop from ${B.rest.from} floors`)],
    [L('전용 도구', 'Signature items'), L('티켓, 던전 바닥, 상점', 'Tickets, dungeon floors, shop'), L('보물 상자, 트레이드', 'Treasure boxes, trades'), 1],
    [L('기술머신', 'TMs'), L('상점의 진열에 섞임', 'Among the shop wares'), L('기술머신 상점', 'Their own shop')],
    [L('하드모드', 'Hard Mode'), L('정해진 레벨, 경험치 없음', 'Fixed level, no EXP'), L('자기 레벨, 경험치 있음', 'Your own level, with EXP')],
    [L('회차', 'Playthroughs'), L('없음', 'None'), L('있음', 'Yes')],
    [L('랭킹·구조 게시판·클라우드 세이브', 'Rankings, rescue board, cloud saves'), L('있음', 'Yes'), L('없음', 'None'), 1],
  ];
};

EX.view.guide.add('diff', [
  { id: 'vs-pmd', n: '원작과 다른 점', en: 'From Mystery Dungeon', html() {
    const G = EX.view.guide, B = EX.data.balance, gimmick = L('없음', 'None'), T = B.talent;
    return G.versus(L('원작 (탐험대)', 'Explorers'), [
      [L('포켓몬', 'Pokémon'), L('4세대까지', 'Up to Gen 4'), L(`모든 세대, ${SPECIES_IDS.length}종`, `Every generation, ${SPECIES_IDS.length}`)],
      [L('보스 영입', 'Recruiting bosses'), L('안 됨', 'No'), L('조건이 맞으면 됨', 'Yes, like other foes')],
      [L('같은 포켓몬', 'Duplicates'), L('여러 마리', 'Allowed'), L('종마다 한 마리, 대신 구미', 'One of each; a Gummi instead')],
      [L('친구 에리어', 'Friend Areas'), L('구조대에는 있음', 'In Rescue Team'), L('없음', 'None')],
      [L('적이 주는 경험치', 'EXP from foes'), '×1', `×${G.num(B.exp.rate)}`],
      [L('보스의 부하', 'Boss minions'), L('있음', 'Yes'), B.boss.guards ? B.boss.guards : L('없음', 'None')],
      [L('이야기 중 리더', 'Leader during the story'), L('주인공', 'Your own Pokémon'), L('누구나', 'Anyone on the team')],
      [L('주인공과 파트너의 진화', 'Evolving the hero and partner'), L('이야기를 끝낸 뒤', 'After the story'), L('처음부터', 'From the start')],
      [L('마을', 'Town'), L('걸어 다님', 'You walk around'), L('메뉴에서 고름', 'Menus')],
      [L('스피드 능력치', 'Speed stat'), L('없음', 'None'), L(`본가 종족값, 명중에 최대 ±${G.pct(B.speed.max)}`, `Main series base Speed, up to ±${G.pct(B.speed.max)} accuracy`)],
      [L('페어리 타입', 'Fairy type'), L('없음', 'None'), L('있음', 'Yes')],
      [L('기술 숙련도', 'Move mastery'), L('없음', 'None'), L(`★${MASTERY_MAX}까지`, `Up to ★${MASTERY_MAX}`)],
      [L('메가진화·원시회귀', 'Mega, Primal'), gimmick, L('물건을 지니면 늘 그 모습', 'Always, while holding the item')],
      [L('Z기술·다이맥스·테라스탈', 'Z-Moves, Dynamax, Tera'), gimmick, L('게이지를 채워 쓴다', 'Used with a gauge')],
      [L('재능', 'Talents'), L('없음', 'None'), L(`최대 ${T.slots}칸, 특훈으로 다시 뽑음`, `Up to ${T.slots}, rerolled by training`)],
      [L('우정', 'Bond'), L('없음', 'None'), L(`${B.bond.stages.length}단계`, `${B.bond.stages.length} stages`)],
      [L('도장', 'Dojo'), L('연습 던전', 'Training dungeons'), L(`특훈, 돈으로 Lv${B.training.max}까지`, `Talent training, paid levels up to Lv${B.training.max}`)],
      [L('쉼터', 'Rest stops'), L('일부 던전', 'Some dungeons'), L(`${B.rest.from}층 이상인 던전`, `Dungeons with ${B.rest.from}+ floors`)],
      [L('보물 상자', 'Treasure boxes'), L('감정하면 물건', 'Appraised for an item'), L('증표나 전용 도구', 'A token or signature item')],
      [L('구미 스무디', 'Gummi smoothies'), L('얼루기 카페의 음료', "Drinks at Spinda's Café"), L(`IQ ${B.iq.cafe.mul}배, 가끔 ${B.iq.cafe.greatMul}배`, `IQ ×${B.iq.cafe.mul}, sometimes ×${B.iq.cafe.greatMul}`)],
      [L('하드모드·회차', 'Hard Mode, playthroughs'), L('없음', 'None'), L('엔딩 뒤에', 'After the ending')],
    ]);
  } },
  { id: 'vs-main', n: '본가와 다른 점', en: 'From the main series', html() {
    const G = EX.view.guide, B = EX.data.balance, S = EX.data.statuses, M = B.matchup.map(v => EX.view.guide.chart.mul(v / 256)), D = B.gimmick.dmax;
    return G.versus(L('본가 (4·5세대)', 'Main series (Gen 4–5)'), [
      [L('상성: 굉장 / 별로 / 무효', 'Matchups: super / weak / immune'), '×2 / ×0.5 / ×0', `×${M[3]} / ×${M[1]} / ×${M[0]}`],
      [L('급소', 'Critical hits'), L('×2, 보통 6.25%', '×2, usually 6.25%'), L(`×${B.damage.crit}, 보통 ${B.convert.crit.base * B.crit.notFemale}%`, `×${B.damage.crit}, usually ${B.convert.crit.base * B.crit.notFemale}%`)],
      [L('기술의 위력', 'Move power'), `${esc(DATA.moves[84].n)} 40, ${esc(DATA.moves[434].n)} 140`, L(`표기는 같다. 계산은 ${esc(DATA.moves[84].n)} ${DATA.moves[84].p}, ${esc(DATA.moves[434].n)} ${DATA.moves[434].p}`, `Shown the same. Calculated as ${esc(DATA.moves[84].n)} ${DATA.moves[84].p}, ${esc(DATA.moves[434].n)} ${DATA.moves[434].p}`)],
      [L('명중 100의 기술', 'Moves with 100 accuracy'), '100%', `${DATA.moves[84].a}%`],
      [L('자기 능력을 내리는 기술', 'Moves that lower your own stats'), L('쓸 때마다 내려감', 'Lower them every time'), L('처음 한 번만', 'Only the first time')],
      [L('능력 단계', 'Stat stages'), '±6', `±${B.change.max}`],
      [L('스피드', 'Speed'), L('행동 순서', 'Turn order'), L('명중과 회피', 'Accuracy and evasion')],
      [L('화상', 'Burn'), L('물리 데미지 절반', 'Physical damage halved'), L(`모든 데미지 ×${G.num(B.damage.burn / 256, 1)}`, `All damage ×${G.num(B.damage.burn / 256, 1)}`)],
      [L('독', 'Poison'), L('턴마다 최대 HP의 1/8', '1/8 max HP a turn'), L(`${S.psn.every}턴마다 ${S.psn.damage}, 자연 회복 없음`, `${S.psn.damage} every ${S.psn.every} turns, no natural healing`)],
      [L('마비의 스피드', 'Paralyzed Speed'), '×1/4', '×1/2'],
      [L('얼음', 'Freeze'), L('턴마다 20%로 녹음', '20% to thaw each turn'), L(`${S.frz.turns.join('~')}턴`, `${S.frz.turns.join('–')} turns`)],
      [L('자폭·대폭발', 'Self-Destruct, Explosion'), L('쓰면 쓰러짐', 'The user faints'), L(`지금 HP의 1/${B.explode.team}을 잃음`, `Loses 1/${B.explode.team} of its current HP`)],
      [L('반동 기술', 'Recoil'), L('그대로', 'Full'), L('절반', 'Half')],
      [L('동료 얻기', 'Getting Pokémon'), L('몬스터볼', 'Poké Balls'), L('쓰러뜨리면 가끔 합류', 'Defeated foes sometimes join')],
      [L('경험치', 'EXP'), L('싸운 포켓몬끼리 나눔', 'Split among those that fought'), L('팀 모두가 같은 양', 'The full amount for everyone')],
      [L('통신 진화', 'Trade evolution'), L('통신 교환', 'Trading'), G.item('link')],
      [L('친밀도 진화', 'Friendship evolution'), L('친밀도', 'Friendship'), 'Lv25'],
      [L('교배기술', 'Egg Moves'), L('교배', 'Breeding'), G.item('eggtm')],
      [L('기술머신', 'TMs'), L('4세대 한 번, 5세대 여러 번', 'Gen 4 once, Gen 5 reusable'), L('한 번, 배운 기술은 남음', 'Once; the move is remembered')],
      [L('메가진화', 'Mega Evolution'), L('6세대부터, 배틀마다 한 번', 'From Gen 6, once a battle'), L('메가스톤을 지니면 늘', 'Always, with the Mega Stone')],
      [L('Z기술', 'Z-Moves'), L('7세대, 배틀마다 한 번', 'Gen 7, once a battle'), L('게이지가 찰 때마다', 'Whenever the gauge fills')],
      [L('다이맥스', 'Dynamax'), L('8세대, 3턴', 'Gen 8, 3 turns'), L(`${D.turns}턴`, `${D.turns} turns`)],
      [L('테라스탈', 'Terastallization'), L('9세대, 배틀이 끝날 때까지', 'Gen 9, until the battle ends'), L(`${B.gimmick.tera.turns}턴`, `${B.gimmick.tera.turns} turns`)],
    ]);
  } },
  { id: 'vs-old', n: '기존 미궁 탐험대와 다른 점', en: 'From the earlier game', html() {
    const G = EX.view.guide;
    return G.versus(G.oldName(), G.oldRows());
  } },
]);
