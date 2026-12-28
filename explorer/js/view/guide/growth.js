// 게임 가이드: 육성
'use strict';

EX.view.guide.add('growth', [
  { id: 'exp', n: '레벨과 경험치', en: 'Levels and EXP', html() {
    const G = EX.view.guide, B = EX.data.balance, X = B.exp, T = B.training;
    return G.table(
      [L('경험치', 'EXP'), L('층에 있는 팀원 모두가 나누지 않고 받는다. 누가 쓰러뜨려도 같다. 레벨업에 드는 양은 종마다 다르다.', 'Every team member on the floor gets the full amount, whoever defeats the foe. The amount needed to level up differs by species.')],
      [L('레벨 차', 'Level gap'), L(`자기보다 낮은 적은 한 레벨에 ${G.pct(X.gap.step)}씩 덜 준다. 하한 ${G.pct(X.gap.min)}. 팀원마다 따로 센다.`, `A lower-level foe gives ${G.pct(X.gap.step)} less per level, never under ${G.pct(X.gap.min)}. Counted for each member.`)],
      X.rate !== 1 && [L('주는 양', 'Amount given'), L(`원작의 ${G.num(X.rate)}배. 어느 던전에서나 같다.`, `×${G.num(X.rate)} of Explorers, in every dungeon.`)],
      [L('배율', 'Multipliers'), L(`이로치 2배, ${esc(ITEMS.luckyegg.n)} ${ITEMS.luckyegg.hold.expMul}배, 로그라이크 ${X.rogue}배. 기술을 한 번도 맞히지 않고 쓰러뜨리면 ${G.num(X.noMove)}배.`, `Shiny ×2, ${esc(ITEMS.luckyegg.n)} ×${ITEMS.luckyegg.hold.expMul}, roguelikes ×${X.rogue}. ×${G.num(X.noMove)} if no move ever hit the foe.`)],
      X.late.mul !== 1 && [L(`Lv${X.late.from}부터`, `From Lv${X.late.from}`), L(`한 레벨에 드는 경험치 ${X.late.mul}배. 로그라이크 안에서는 그대로.`, `Each level takes ×${X.late.mul} EXP, except in roguelikes.`)],
      [L('최고 레벨', 'Max level'), `Lv${B.maxLevel}`],
      [L('레벨업', 'Level up'), L('새 기술은 빈 칸에만 들어간다. 나머지는 마을의 기술 설정에서 고른다.', 'New moves only fill empty slots. Choose the rest in move settings in town.')],
      [G.item('candy'), L('레벨 +1.', 'Level +1.')],
      [L('돈 훈련', 'Paid training'), L(`도장에서 Lv${T.max}까지. 한 레벨의 값은 올릴 레벨 × ₽${T.price}.`, `At the Dojo, up to Lv${T.max}. One level costs the level it reaches × ₽${T.price}.`)]);
  } },
  { id: 'evolve', n: '진화와 모습', en: 'Evolution and forms', html() {
    const G = EX.view.guide;
    return G.table(
      [L('진화', 'Evolution'), L('마을의 동료 화면에서. 되돌리는 것도 같은 곳에서 한다.', 'On the Team screen in town. Devolving is there too.')],
      [L('레벨', 'By level'), L('정해진 레벨이면 된다.', 'Needs only the level.')],
      [L('아이템', 'By item'), G.item('stone')], [L('통신 교환', 'By trade'), G.item('link')],
      [L('친밀도 등', 'Friendship etc.'), 'Lv25'],
      [L('모습 고르기', 'Choosing a form'), L('로토무·테오키스·쉐이미·큐레무 등은 동료 화면에서 고른다.', 'Rotom, Deoxys, Shaymin, Kyurem and others: on the Team screen.')],
      [L('도구로', 'By item held'), L('백금옥·녹슨검·가면 등을 지니면 그 모습.', 'Griseous Orb, Rusted Sword, masks and so on.')],
      [L('던전에서', 'In dungeons'), L('캐스퐁·킬가르도·약어리·메테노 등은 특성에 따라 바뀐다.', 'Castform, Aegislash, Wishiwashi, Minior and others change by Ability.')],
      [L('바뀌는 것', 'What changes'), L('능력치·타입·특성. 기술은 그대로다. 포켓몬마다의 모습은 도감에 있다.', "Stats, types and Ability. Moves stay. See each Pokémon's forms in the Dex.")]);
  } },
  { id: 'moves', n: '기술과 특성', en: 'Moves and Abilities', html() {
    const G = EX.view.guide;
    return G.table(
      [L('기술 설정', 'Move settings'), L('배운 기술 중 4개를 마을에서 자유롭게 고른다. 진화 전에 배우던 기술도 남는다.', 'Choose any 4 learned moves in town. Moves from before evolving stay available.')],
      [L('기술머신', 'TMs'), L('한 번 쓰면 사라지고, 배운 기술은 계속 남는다. 던전에서는 그 던전 타입의 기술만 나온다.', 'Used up once; the move is remembered. Dungeons only drop TMs of their own types.')],
      [G.item('eggtm'), L('그 포켓몬과 진화 전 모습의 교배기술 중 하나를 배운다.', 'Teaches one Egg Move of that Pokémon or its earlier forms.')],
      [G.item('abcapsule'), L('다른 일반 특성으로 바꾼다.', 'Changes to another normal Ability.')], [G.item('abpatch'), L('숨겨진 특성으로 바꾼다.', 'Changes to the Hidden Ability.')],
      [L('얻는 곳', 'Found'), L('교배기술머신은 기술머신 상점에서 늘 판다. 특성캡슐과 특성패치는 상점의 진열과 던전에서 드물게.', 'The Egg Move TM is always in the TM shop. Ability Capsules and Patches are rare in shop wares and dungeons.')],
      [L('지닌 물건', 'Held item'), L('한 마리에 하나.', 'One each.')]);
  } },
  { id: 'mastery', n: '기술 숙련도', en: 'Move mastery', html() {
    const G = EX.view.guide, M = MASTERY_MAX, step = n => [`★${n}`, `+${G.pct(n * MASTERY_PP)}`, G.pct(n * MASTERY_FREE), `+${G.pct(n * MASTERY_POW)}`, `+${n * MASTERY_ACC}`];
    return G.grid(['', L('PP 최대', 'Max PP'), L('PP를 안 쓸 확률', 'Free use'), L('위력', 'Power'), L('명중', 'Accuracy')], [step(1), step(M / 2), step(M)])
      + G.table(
        [L('오르는 때', 'Rises when'), L('탐험대의 기술이 적에게 맞을 때마다. 자신에게 쓰는 기술은 쓸 때마다. 빗나가면 오르지 않는다.', "Your team's move hits a foe; for self moves, each use. Misses don't count.")],
        [L('다음 ★까지', 'Next ★'), L('기본 PP의 절반 × 단계만큼.', 'Half the base PP × stage.')],
        [L('안 붙는 것', 'Exceptions'), L('변화 기술과 고정 데미지 기술은 위력, 반드시 맞는 기술과 자신에게 쓰는 기술은 명중이 오르지 않는다. Z기술과 다이맥스 기술에는 둘 다 붙지 않는다.', 'No power for status and fixed-damage moves; no accuracy for sure-hit and self moves; neither for Z-Moves and Max Moves.')],
        [L('남는 곳', 'Kept'), L('포켓몬의 기술마다. 기술을 빼도 남고 로그라이크에서도 쌓인다. 기술 정보 창에서 본다.', 'Per move, per Pokémon. Stays when the move is removed; builds in roguelikes too. Shown in move info.')],
        [G.item('masterbook'), L(`기술 하나를 바로 ★${M}로.`, `Takes one move straight to ★${M}.`)]);
  } },
  { id: 'iq', n: 'IQ와 구미', en: 'IQ and Gummis', html() {
    const G = EX.view.guide, Q = EX.data.balance.iq, belly = EX.data.iqTables.belly, C = Q.cafe;
    return G.table(
      [L('구미', 'Gummis'), L(`타입에 따라 IQ +1~5, 배 +${belly[1]}~${belly[5]}. 자기 타입의 구미가 가장 좋다.`, `IQ +1–5 and Belly +${belly[1]}–${belly[5]} by type. A Pokémon's own type is best.`)],
      [G.item('rainbowgummy'), L(`누구나 IQ +${Q.wonder.iq}, 배 +${Q.wonder.belly}.`, `IQ +${Q.wonder.iq} and Belly +${Q.wonder.belly} for anyone.`)],
      [L('능력치', 'Stats'), L(`IQ가 ${Q.statFrom} 이상 오르면 ${Q.statChance}%로 공격·특수공격·방어·특수방어 중 하나가 영구히 +${Q.statUp}, 무지개구미는 +${Q.statUpWonder}. 원래 값과 영양제를 합쳐 ${EX.data.balance.maxStat}까지.`, `If IQ rises ${Q.statFrom}+, ${Q.statChance}% to raise Attack, Sp. Atk, Defense or Sp. Def by ${Q.statUp} for good (Wonder Gummi ${Q.statUpWonder}), up to a total of ${EX.data.balance.maxStat} with base value and vitamins.`)],
      [L('얼루기 카페', "Spinda's Café"), L(`스무디로 먹이면 IQ ${C.mul}배, ${G.pct(C.great)}로 ${C.greatMul}배.`, `As a smoothie, IQ ×${C.mul}, or ×${C.greatMul} ${G.pct(C.great)} of the time.`)],
      ['IQ', L(`최대 ${Q.max}. 오르면 IQ 스킬을 익힌다. 배우는 스킬은 포켓몬마다 다르고, 상태 창과 동료 화면에서 켜고 끈다.`, `Up to ${Q.max}. Raising it teaches IQ skills, which differ by Pokémon. Toggle them in the status window or Team screen.`)],
      [L('로그라이크', 'Roguelikes'), L('IQ와 우정은 남고, 능력치는 그 탐험 동안만. 끝없는 던전에서는 능력치만 오른다.', 'IQ and bond stay; stats last for the run. In the Endless Dungeon only stats rise.')],
      [L('듣지 않는 곳', 'No effect in'), L('오늘의 도전과 청정의 탑에서는 IQ·우정 스킬이 듣지 않는다.', "IQ and bond skills don't work in the Daily or the Purity Tower.")]);
  } },
  { id: 'talents', n: '재능과 특훈', en: 'Talents and training', html() {
    const G = EX.view.guide, B = EX.data.balance.talent, names = EX.data.talentGrades;
    return G.table(EX.view.talents.guideRows()) + G.h(L('특훈의 등급 확률', 'Training odds by grade')) + G.grid(['', ...names], Object.entries(B.train).map(([id, w]) => [G.item(id), ...w.map(v => `${v}%`)]));
  } },
  { id: 'bond', n: '우정', en: 'Bond', html() {
    const G = EX.view.guide, B = EX.data.balance.bond, skill = n => EX.data.skills.filter(s => s.from === 'bond' && s.need === n).map(s => L(s.n, s.en)).join(', ');
    return G.grid([L('단계', 'Stage'), L('수치', 'Points'), L('익히는 스킬', 'Skill')], B.stages.map((v, i) => [i + 1, v, skill(i + 1)]))
      + G.table(
        [L('오르는 때', 'Rises by'), L(`함께 계단을 내려감 +${B.floor}, 보스 격파 +${B.boss}, 구미 +${B.gummy}, 이야기 한 편 +${B.story}(파트너). 내려가지 않는다.`, `Stairs together +${B.floor}, boss defeated +${B.boss}, Gummi +${B.gummy}, story scene +${B.story} (partner). It never drops.`)],
        [L('누구에게', 'Who'), L('주인공을 뺀 모두. 리더로 나선 동료도 오른다.', 'Everyone but your own Pokémon, including a teammate who leads.')]);
  } },
  { id: 'vitamins', n: '영양제', en: 'Vitamins', html() {
    const G = EX.view.guide, H = EX.data.balance.heal;
    return G.grid(['', L('능력치', 'Stat'), L('한 번에', 'Each'), L('최대', 'Max')], Object.entries(VITAMINS).map(([id, [, , stat, v]]) => [G.item(id), stat, `+${v}`, L(`${VITAMIN_MAX}번`, `${VITAMIN_MAX} times`)]))
      + G.table(
        [G.item('sitrus'), L(`HP가 가득할 때 먹으면 최대 HP가 영구히 +${H.sitrusMax}.`, `At full HP, max HP +${H.sitrusMax} for good.`)],
        [L('상한', 'Limit'), L(`공격·특수공격·방어·특수방어는 구미까지 합쳐 ${EX.data.balance.maxStat}.`, `Attack, Sp. Atk, Defense and Sp. Def: ${EX.data.balance.maxStat} in total, Gummis included.`)],
        [L('듣는 곳', 'Works in'), L('일반·테마·하드 던전. 끝없는 던전에서는 레벨에 비례한다.', 'Normal, themed and Hard Mode dungeons. Scales with level in the Endless Dungeon.')],
        [L('얻는 곳', 'Found'), L('상점의 진열, 던전 바닥, 몬스터하우스, 의뢰, 업적과 등급 보상.', 'Shop wares, dungeon floors, Monster Houses, missions, records and rank rewards.')]);
  } },
  { id: 'signature', n: '전용 도구', en: 'Signature items', html() {
    const G = EX.view.guide, C = EX.data.balance.chest, up = [1, 2, 3].filter(n => n <= SIG_UP_MAX);
    return G.table(
      [L('전용 도구', 'Signature items'), L('정해진 포켓몬에게만 효과가 있는 도구. 도감의 아이템에서 주인을 볼 수 있다.', 'Only work for certain Pokémon. The Dex item pages show the owners.')],
      [L('얻는 곳', 'Found'), L(`보물 상자와 삐딱구리의 트레이드. 주인이 보스면 ${G.pct(C.boss.chance)}로 보물 상자, 로그라이크와 끝없는 던전에서는 그 도구.`, `Treasure boxes and Sableye's trades. A boss that owns one drops a treasure box ${G.pct(C.boss.chance)} of the time, or the item itself in roguelikes and the Endless Dungeon.`)])
      + G.h(L('강화', 'Upgrades')) + G.grid(['', L('재료', 'Materials'), L('돈', 'Money')], [...up.map(n => [`+${n}`, L(`그 타입의 강화 도구 ${n}개`, `${n} type-boosting item${n > 1 ? 's' : ''}`), `₽${(C.upgrade * n).toLocaleString()}`]), [`+${SIG_UP_TOP}`, `${G.item('purecrystal')} 1`, '–']])
      + G.more(L('주인이 정해진 도구의 보기', 'Some items and owners'), `<p>${SIG_ITEMS.filter(id => ITEMS[id] && EX.systems.chests.kind(id) !== 'token').slice(0, 24).map(id => `${esc(ITEMS[id].n)} <span class="dim">${esc(ITEMS[id].hold.only.filter(sp => DATA.species[sp] && !DATA.species[sp].f).slice(0, 3).map(spName).join('·'))}</span>`).join('<br>')}</p>`);
  } },
]);
