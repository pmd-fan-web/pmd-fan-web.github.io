// 게임 가이드: 탐험과 수집
'use strict';

EX.view.guide.add('explore', [
  { id: 'recruit', n: '영입', en: 'Recruiting', html() {
    const G = EX.view.guide, R = EX.data.balance.recruit, Lg = R.legend, legend = lv => G.pct(EX.rules.recruit.legendChance({ level: lv }) / 1000);
    return G.table(
      [L('때', 'When'), L(`리더가 둘레 ${R.reach}칸 안에서 쓰러뜨린 적이 가끔 동료가 되고 싶어 한다. 보스도 된다. 수배범은 안 된다.`, `Foes the leader defeats within ${R.reach} tile sometimes want to join, bosses included. Outlaws never do.`)],
      [L('확률', 'Chance'), L(`종마다 다르다. 진화하지 않은 포켓몬은 대개 ${G.pct(EX.systems.recruit.base(1) / 1000)}. 리더 ${R.level.map(([lv, add]) => `Lv${lv}부터 +${add / 10}%p`).join(', ')}. ${G.item('friendbow')} +${R.bow / 10}%p.`, `Differs by species, usually ${G.pct(EX.systems.recruit.base(1) / 1000)} for unevolved ones. Leader ${R.level.map(([lv, add]) => `Lv${lv}+ adds ${add / 10}%p`).join(', ')}. ${G.item('friendbow')} +${R.bow / 10}%p.`)],
      [L('레벨', 'Level'), L(`쓰러뜨렸을 때의 레벨. 최소 Lv${R.minLevel}, 최대 리더의 레벨.`, `The level it was defeated at, from Lv${R.minLevel} up to the leader's.`)],
      [L('종마다 한 마리', 'One of each'), L(`이미 있는 종은 그 타입의 구미 하나를 주고 떠난다. 확률은 ${R.owned}분의 1.`, `One you already have leaves a Gummi of its type instead, at 1/${R.owned} the chance.`)],
      [L('팀에 자리가 있으면', 'With room'), L('함께 가거나 마을로 보낸다. 함께 가다 쓰러지거나 탐험이 실패하면 취소된다. 마을로 간 동료는 남는다. 팀이 넷이면 마을로 간다.', 'It comes along or goes to town. If it faints or the run fails while along, it is lost. Those in town stay. With a full team it goes to town.')],
      [L('전설·환상', 'Legendaries'), L(`한 계열에 한 마리. ${[30, 50, 70, 100].map(lv => `Lv${lv} ${legend(lv)}`).join(' · ')}, 탐험대 등급마다 +${Lg.rank * Lg.mul / 10}%p. 영입하지 못할 때마다 그 계열이 +${Lg.miss / 10}%p, 영입하면 처음으로. ${G.item('friendbow')} +${R.bow / 10}%p.`, `One per evolution line. ${[30, 50, 70, 100].map(lv => `Lv${lv} ${legend(lv)}`).join(' · ')}, +${Lg.rank * Lg.mul / 10}%p per team rank. Each miss adds +${Lg.miss / 10}%p for that line, reset on success. ${G.item('friendbow')} +${R.bow / 10}%p.`)],
      [L('바로 영입', 'Recruit now'), L(`기존 미궁 탐험대에서 영입했던 포켓몬은 도감에서 ₽${EX.data.balance.legacy.price.toLocaleString()}에 Lv${EX.data.balance.start.level}로.`, `Pokémon recruited in the earlier Labyrinth Team: ₽${EX.data.balance.legacy.price.toLocaleString()} from the Dex, at Lv${EX.data.balance.start.level}.`)]);
  } },
  { id: 'shiny', n: '이로치와 리더 특성', en: 'Shinies and leader Abilities', html() {
    const G = EX.view.guide;
    return G.table(
      [L('이로치', 'Shiny'), L(`적이 ${Math.round(1 / SHINY_CHANCE)}분의 1로 색이 다르다. 보스도. 경험치 2배와 좋은 아이템.`, `1 in ${Math.round(1 / SHINY_CHANCE)} foes, bosses too. ×2 EXP and a good item.`)],
      [L('모습 얻기', 'Unlocking'), L('쓰러뜨리거나 영입하면 그 진화 계열의 이로치 모습을 동료 화면에서 고를 수 있다.', 'Defeat or recruit one to choose the shiny look for its whole evolution line on the Team screen.')],
      [L('빛나는부적', 'Shiny Charm'), L(`도감 완성 업적으로 얻고, 지니지 않아도 확률 ${SHINY_CHARM_MUL}배.`, `From the Dex completion record. The chance is ×${SHINY_CHARM_MUL} without holding it.`)],
      [L('리더 특성', 'Leader Ability'), L(`타오르는불꽃은 불꽃, 마중물은 물, 정전기·피뢰침은 전기, 자력은 강철, 수확은 풀 타입이 ${LURE_W}배 잘 나온다.`, `×${LURE_W} as often: Fire with Flash Fire, Water with Storm Drain, Electric with Static or Lightning Rod, Steel with Magnet Pull, Grass with Harvest.`)],
      [L('복안·대운', 'Compound Eyes, Super Luck'), L('적이 물건을 떨어뜨릴 확률 2배.', 'Foes drop items twice as often.')]);
  } },
  { id: 'quests', n: '의뢰와 퀘스트', en: 'Missions and quests', html() {
    const G = EX.view.guide, Q = EX.data.quests, line = Q.filter(q => EX.systems.quests.line(q)), main = line.filter(q => q.dg), gim = Q.filter(q => q.gimmick).map(q => dungeonById(q.dg));
    return G.table(
      [L('메인퀘스트', 'Main quests'), L(`모두 ${main.length}곳. 하나를 클리어하면 다음 던전이 열린다. 클리어한 곳은 언제든 다시 간다.`, `${main.length} in all. Clearing one opens the next dungeon. You can return to cleared ones any time.`)],
      [L('서브퀘스트', 'Side quests'), L(`모두 ${Q.length - line.length}곳. 처음 클리어하면 보물 상자, 탐험대 포인트, 돈, 물건.`, `${Q.length - line.length} in all. The first clear gives a treasure box, team points, money and items.`)],
      [L('기믹 던전', 'Gimmick dungeons'), L(`${gim.map(d => esc(d.n)).join(', ')}. 처음 클리어하면 메가스톤, Z크리스탈, 다이맥스밴드, 테라피스를 하나씩 받는다. ${esc(dungeonById('meteor').n)}에서 하나를 더 고른다.`, `${gim.map(d => esc(d.n)).join(', ')}. First clears give a Mega Stone, a Z-Crystal, a Dynamax Band and a Tera Shard. Choose one more at ${esc(dungeonById('meteor').n)}.`)],
      [L('의뢰', 'Missions'), L('구조는 의뢰인에게 말 걸기, 탐색은 의뢰품 줍기, 수배는 강한 적 쓰러뜨리기. 마을로 돌아오면 보상.', 'Rescue: talk to the client. Search: pick up the item. Outlaw: defeat a strong foe. Rewards come back in town.')],
      [L('★우대 의뢰', '★Special missions'), L(`${esc(RANKS[RANK_STAR_FROM][0])} 랭크부터. 돈 2배, 보물 하나, 탐험대 포인트 2배.`, `From ${esc(RANKS[RANK_STAR_FROM][0])} rank. Money ×2, one treasure, double team points.`)])
      + G.h(L('탐험대 등급', 'Team rank')) + G.grid(['', L('포인트', 'Points'), L('게시판', 'Board'), L('받기', 'Accept')], RANKS.map((r, i) => [`${r[1]} ${esc(r[0])}`, r[2], RANK_BOARD[i], RANK_MISSION_MAX[i]]));
  } },
  { id: 'rescue', n: '친구 구조', en: 'Friend rescue', html() {
    const G = EX.view.guide;
    return G.table(
      [L('SOS 코드', 'SOS code'), L('일반·테마 던전에서 쓰러지면 받는다. 한 번에 하나. 기다리는 동안 다른 던전을 탐험할 수 있다.', 'You get one when you faint in a normal or themed dungeon, one at a time. You can explore elsewhere while waiting.')],
      [L('구하는 친구', 'The rescuer'), L('게시판에 SOS 코드를 넣으면 구조 임무가 생긴다. 그 던전이 열려 있어야 한다. 그 층에서 말을 걸면 A-OK 코드와 보답을 받는다.', 'Enter the SOS code on the Board for a rescue mission. The dungeon must be open. Talk to them on that floor for an A-OK code and a reward.')],
      [L('이어 하기', 'Continuing'), L('A-OK 코드를 넣으면 쓰러진 층부터 동료와 함께 이어진다.', 'Enter the A-OK code to go on from that floor with your team.')],
      [L('구린내 탐험대', 'Team Stench'), L(`${SOS_AUTO_MS / 60000}분 동안 아무도 오지 않으면 대신 구해 준다.`, `Rescues you if nobody comes within ${SOS_AUTO_MS / 60000} minutes.`)]);
  } },
  { id: 'chests', n: '보물 상자', en: 'Treasure boxes', html() {
    const G = EX.view.guide, C = EX.data.balance.chest, kind = k => EX.systems.chests.kindName(k), T = C.trade;
    return G.grid(['', L('여는 값', 'Fee'), ...Object.keys(C.names).map(kind)], Object.entries(C.kinds).map(([id, k]) => [G.item(id), `₽${k.fee.toLocaleString()}`, ...Object.keys(C.names).map(n => `${k.mix[n]}%`)]))
      + G.table(EX.view.sigShop.guideRow()) + G.h(L('트레이드', 'Trades'))
      + G.grid([L('받는 것', 'Get'), L('내는 것', 'Give')], Object.entries(T).map(([k, t]) => [kind(k), `${kind(k)} ${t.same}${t.lower ? ` ${L('또는', 'or')} ${kind(t.lower)} ${t.n}` : ''}`]))
      + `<p class="dim">${L('지니고 있는 것과 강화한 것은 내지 못한다.', "Held and upgraded ones can't be given.")}</p>`;
  } },
  { id: 'shops', n: '상점과 기술머신 상점', en: 'Shops and the TM shop', html() {
    const G = EX.view.guide, S = EX.data.itemGrades.shop, Q = EX.data.balance.iq, names = ids => ids.map(id => esc(ITEMS[id].n)).join(', ');
    return G.table(
      [L('늘 파는 것', 'Always sold'), L(`상점 ${names(SHOP_FIXED)}. 기술머신 상점 ${names(TM_FIXED)}.`, `Shop: ${names(SHOP_FIXED)}. TM shop: ${names(TM_FIXED)}.`)],
      [L('진열', 'Wares'), L(`날마다 바뀌고 하나씩만 판다. ₽${SHOP_REROLL_COST.toLocaleString()}에 다시 뽑는다.`, `Change daily, one of each. Reroll for ₽${SHOP_REROLL_COST.toLocaleString()}.`)],
      [L('가끔', 'Sometimes'), L(`${esc(ITEMS.reviver.n)} ${G.pct(S.reviver)}, 보물 ${G.pct(S.treasure)}. 구미는 날마다 ${Q.shopN}가지, 무지개구미는 ${G.pct(Q.shopWonder)}.`, `${esc(ITEMS.reviver.n)} ${G.pct(S.reviver)}, a treasure ${G.pct(S.treasure)}. ${Q.shopN} Gummis daily, a Wonder Gummi ${G.pct(Q.shopWonder)}.`)])
      + G.h(L('등급마다의 진열 칸', 'Wares by team rank')) + G.grid(['', L('물건', 'Items'), L('지닌 물건', 'Held items'), L('기술머신', 'TMs')], RANKS.map((r, i) => [`${r[1]} ${esc(r[0])}`, S.slots[i], S.held[i], S.tms[i]]))
      + G.table([L('던전의 켈리몬 상점', "Kecleon's shop in dungeons"), L(`적 레벨 ${FEATURE_LV.shop} 이상인 층에서 ${G.pct(SHOP_CHANCE)}. 물건 위에 서면 사고, 켈리몬에게 말을 걸면 판다.`, `${G.pct(SHOP_CHANCE)} of floors with foes at Lv${FEATURE_LV.shop}+. Stand on an item to buy, talk to Kecleon to sell.`)]);
  } },
  { id: 'rest', n: '쉼터', en: 'Rest stops', html() {
    const G = EX.view.guide, B = EX.data.balance.rest;
    return G.table(
      [L('있는 곳', 'Where'), L(`${B.from}층 이상인 일반·테마 던전에 하나, 전체의 ${G.pct(B.at, 0)}를 지난 곳. 하드모드에는 없다.`, `One in each normal or themed dungeon with ${B.from}+ floors, ${G.pct(B.at, 0)} of the way down. None in Hard Mode.`)],
      [L('회복', 'Healing'), L('HP·PP·배가 가득 차고, 상태이상이 낫고, 쓰러진 동료가 일어난다.', 'Fills HP, PP and Belly, cures status and revives teammates.')],
      [L('캥카', 'Kangaskhan'), L('말을 걸면 창고를 쓴다. 팀은 바꾸지 못한다.', "Talk to use storage. You can't change your team.")],
      [L('다시 갈 때', 'Coming back'), L('한 번 닿으면 클리어할 때까지 쉼터부터 들어갈 수 있다.', 'Once reached, you can start there until you clear the dungeon.')])
      + G.more(L('쉼터가 있는 던전', 'Dungeons with a rest stop'), `<p>${DUNGEONS.filter(d => d.mode === 'normal' && EX.rules.floors.restAt(d)).map(d => esc(L(`${d.n} ${EX.rules.floors.restAt(d)}층 뒤`, `${d.n}: after floor ${EX.rules.floors.restAt(d)}`))).join('<br>')}</p>`);
  } },
  { id: 'items', n: '아이템 단계표', en: 'Item stages', html: () => EX.view.loot.guide() },
  { id: 'boss', n: '보스', en: 'Bosses', html() {
    const G = EX.view.guide, B = EX.data.balance, K = B.boss;
    return G.table(
      [L('나오는 곳', 'Where'), L('일반·테마 던전의 마지막 층. 로그라이크는 10층마다와 마지막 층. 테마 던전에는 중간 보스도 있다.', 'The last floor of normal and themed dungeons; in roguelikes every 10th floor and the last. Themed dungeons have mid-bosses too.')],
      [L('레벨', 'Level'), L(`그 층의 적 +3. ${esc(jo(dungeonById('forest').n, '은'))} 그대로.`, `The floor's foes +3. ${esc(dungeonById('forest').n)}: no bonus.`)],
      K.guards ? [L('부하', 'Minions'), K.guards] : null,
      [L('기술', 'Moves'), L('그 포켓몬의 대표 기술. 위력은 보스의 레벨에 맞는 만큼까지만.', "Its signature moves, with power limited by the boss's level.")],
      [L('상태이상', 'Status'), L(`절반만 이어진다. 독·화상은 ${B.shortAilment}턴. 최대 HP에 비례하는 데미지도 절반만 받는다.`, `Lasts half as long; poison and burn ${B.shortAilment} turns. Damage based on max HP is halved too.`)],
      [L('던지기', 'Hurling'), L(`${esc(DATA.moves[70].n)}·${esc(DATA.moves[233].n)}로 던져지지 않는다.`, `Can't be hurled by ${esc(DATA.moves[70].n)} or ${esc(DATA.moves[233].n)}.`)],
      [L('이기면', 'Reward'), L('계단이 나타나고 돈과 좋은 아이템을 준다. HP는 보이지 않는다.', 'The stairs appear, with money and a good item. Its HP is hidden.')])
      + G.h(L('레벨마다의 HP', 'HP by level')) + G.grid(['Lv', L('배율', 'Multiplier')], K.hp.map(r => [r[0], `×${r[1]}`]));
  } },
  { id: 'floor', n: '층에서 만나는 것', en: 'On the floors', html() {
    const G = EX.view.guide;
    return G.table(
      [L('함정', 'Traps'), L(`적 레벨 ${FEATURE_LV.trap} 이상. 밟거나 옆에서 20%로 발견하면 보인다. 자동 이동은 발견한 함정을 피한다.`, `From foes at Lv${FEATURE_LV.trap}. Seen once stepped on, or 20% from next to them. Auto-move avoids found traps.`)],
      [L('몬스터하우스', 'Monster House'), L(`적 레벨 ${FEATURE_LV.house} 이상에서 ${G.pct(HOUSE_CHANCE)}. 물건이 많은 방에 들어가면 적 6~9마리가 나타난다. 나타난 턴에는 행동하지 않는다.`, `${G.pct(HOUSE_CHANCE)} from foes at Lv${FEATURE_LV.house}. Entering a room full of items brings 6–9 foes. They don't act that turn.`)],
      [L('물과 용암', 'Water and lava'), L('물은 물 타입, 용암은 불꽃 타입, 비행 타입과 부유는 둘 다 들어간다. 기술과 던진 물건은 지나간다. 자동 이동은 들어가지 않는다.', 'Water types enter water, Fire types lava, Flying types and Levitate both. Moves and thrown items pass over. Auto-move stays out.')],
      [L('나오는 포켓몬', 'Pokémon'), L(`한 층에 6종, 그중 ${CONCEPT_SHARE}종은 던전에 어울리는 포켓몬. ${esc(jo(dungeonById('endless').n, '은'))} 한 층에 ${ENDLESS.poolN}종. 깊을수록 진화한 모습. 울트라비스트는 ${esc(dungeonById('ultra').n)}에서만. 도감에 나오는 곳이 있다.`, `6 species a floor, ${CONCEPT_SHARE} of them fitting the dungeon; ${ENDLESS.poolN} in the ${esc(dungeonById('endless').n)}. Deeper floors have evolved forms. Ultra Beasts only in ${esc(dungeonById('ultra').n)}. The Dex shows where each appears.`)])
      + G.more(L('함정의 종류', 'Kinds of traps'), G.table(Object.values(TRAPS).map(t => [`${t.icon} ${esc(t.n)}`, esc(t.d)])));
  } },
  { id: 'dungeons', n: '던전의 종류와 이야기', en: 'Dungeon types and story', html() {
    const G = EX.view.guide, themed = DUNGEONS.filter(d => d.theme);
    return G.table(
      [L('일반', 'Normal'), L('이야기를 따라 열린다.', 'Open with the story.')],
      [L('테마', 'Themed'), L('한 시리즈의 포켓몬이 보스. 중간 보스는 한 탐험에서 겹치지 않고, 마지막은 후보 중 하나.', 'Bosses from one series. Mid-bosses never repeat in a run; the last is one of several.')],
      [L('숨은 던전', 'Hidden'), L(`${DUNGEONS.filter(d => d.hidden).length}곳. 퀘스트를 나아가면 열리고 환상의 포켓몬이 보스. 열리기 전에는 목록에 없다.`, `${DUNGEONS.filter(d => d.hidden).length} of them. They open through quests, with Mythical bosses, and aren't listed before that.`)],
      [L('1부', 'Part 1'), L('보물마을 둘레에 생긴 미궁을 쫓아 별의 정상에서 아르세우스를 만난다.', 'Following the labyrinths around Treasure Town to Arceus on the Star Summit.')],
      [L('2부', 'Part 2'), L('떨어진 운석을 따라 하늘의 틈에 닿고, 빛을 삼킨 네크로즈마와 마주한다.', 'From a fallen meteor to a crack in the sky, and Necrozma, which swallowed the light.')],
      [L('3부', 'Part 3'), L('시간이 뒤틀려 열린 에리어 제로의 바닥에서 테라파고스를 만난다.', 'Time twists, Area Zero opens, and Terapagos waits at its bottom.')])
      + G.more(L('테마 던전', 'Themed dungeons'), G.table(themed.map(d => [esc(d.n), esc(d.theme)])));
  } },
  { id: 'records', n: '업적과 도감', en: 'Records and Dex', html() {
    const G = EX.view.guide;
    return G.table(
      [L('업적', 'Records'), L('달성하면 돈과 물건을 받는다. 물건은 창고로.', 'Give money and items, sent to storage.')],
      [L('도감', 'Dex'), L('만난 포켓몬, 쓰러뜨린 포켓몬, 영입한 포켓몬. 나오는 던전과 모습도 보인다.', 'Pokémon met, defeated and recruited, with where they appear and their forms.')]);
  } },
]);
