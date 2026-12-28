// 공유하는 영어 사전(js/lang.js, lang_en.js)은 기존 게임의 수치라, 수치가 달라진 설명만 덮어쓴다
'use strict';

EX.systems.english = {
  apply() {
    if (LANG !== 'en') return;
    const B = EX.data.balance, F = B.fixed, H = B.heal;
    const item = {
      oran: `Restores ${H.oran} HP.`, sitrus: `Restores ${H.sitrus} HP. At full HP, raises max HP by ${H.sitrusMax} permanently.`, superpotion: `Restores ${H.superpotion} HP.`,
      blast: `Deals ${F.blastSeed} fire damage to the enemy in front.`, gravel: `Throw it to deal ${F.gravel} damage to an enemy.`,
      thorn: `Throw it at an enemy: a physical hit with ${F.throwPower.thorn} power.`, goldthorn: `Throw it at an enemy: a physical hit with ${F.throwPower.goldthorn} power.`,
    };
    for (const [id, v] of Object.entries(VITAMINS)) item[id] = `Raises ${v[2]} by ${v[3]} permanently. Up to ${VITAMIN_MAX} times per stat for each Pokémon.`;
    item.friendbow = `Foes you defeat are ${B.recruit.bow / 10}%p more likely to want to join. (Leader only)`;
    const Q = B.iq, belly = EX.data.iqTables.belly;
    for (const g of EX.data.gummies) {
      ITEMS[g.id].n = GUMMIES[g.id].n = g.en;
      item[g.id] = `${g.t ? `Raises IQ by 1 to 5 depending on type and fills the belly by ${belly[1]} to ${belly[5]}. ${DATA.types[g.t - 1]} types like it best. If IQ rises by ${Q.statFrom} or more,` : `Raises IQ by ${Q.wonder.iq} and fills the belly by ${Q.wonder.belly}.`} ${Q.statChance}% chance to raise one of Attack, Sp. Atk, Defense or Sp. Def by ${EX.rules.iq.statAmount(g)} permanently. Also raises a teammate's bond.`;
    }
    // 배틀 기믹
    ITEMS.dynaband.n = 'Dynamax Band'; item.dynaband = 'Lets the holder Dynamax with the gauge.';
    ITEMS.terapiece.n = 'Tera Shard'; item.terapiece = 'Lets the holder Terastallize with the gauge. Use it from the status window in town to change a Tera Type.';
    for (const z of EX.data.zCrystals) { ITEMS[z.id].n = z.en; item[z.id] = `Lets the holder use one ${typeName(z.t)}-type attack as a Z-Move with the gauge.`; }
    for (const it of Object.values(ITEMS)) if (it.gimmick && it.formTo) Object.defineProperty(it, 'd', { value: `${it.worn ? `${spName(DATA.species[it.formTo].f[0])} is always ${spName(it.formTo)} while holding it` : `Lets ${spName(DATA.species[it.formTo].f[0])} become ${spName(it.formTo)} with the gauge`}. No effect on other Pokémon.`, writable: true, enumerable: true, configurable: true });
    for (const m of EX.data.talentMats) { ITEMS[m.id].n = m.en; item[m.id] = m.de; }
    for (const d of DUNGEONS) if (d.en) d.n = d.en;
    Object.assign(STATIC_EN, { '동료': 'Team', '빠른사용': 'Quick use', '기믹': 'Gimmick', '조작': 'Pad', '5: Z기술·다이맥스·테라스탈': '5: Z-Move, Dynamax, Terastallize' });   // 던전 아래의 단추
    Object.assign(STATIC_EN, { '베타 버전 · 업데이트로 세이브가 바뀔 수 있음': 'Beta version · Updates may change saves', '기존 미궁 탐험대로': 'Back to Labyrinth Explorers' });   // 처음 화면
    STATIC_EN['🥋 도장'] = '🥋 Dojo';
    STATIC_EN['🔺 기믹'] = '🔺 Gimmick';
    for (const [id, d] of Object.entries(item)) ITEMS[id].d = d;
    for (const it of Object.values(ITEMS)) if (['stat', 'statRandom', 'critUp'].includes(it.use)) it.d = it.d.replace(' for 300 turns', '');   // 능력 변화는 층을 옮기면 풀린다
    for (const [id, fx] of Object.entries(EX.data.effectMoves)) if (EX.data.effectKinds[fx.kind]) DATA.moves[id].d = EX.systems.moveTable.effectText(fx.kind);   // 정해진 효과만 내는 기술
    if (DATA.moves[389]) DATA.moves[389].d = 'This move enables the user to attack first.';   // 기습: 실패 조건을 없앴다
    WEATHERS.sand.d = `Non-Rock/Ground/Steel types take ${F.weather} damage every ${SAND_EVERY} turns. Rock types get Sp. Def +2 stages.`;
    WEATHERS.hail.d = `Snow effects, and non-Ice types take ${F.weather} damage every ${SAND_EVERY} turns.`;
    TRAPS.blast.d = `Everyone within 1 tile is hit: foes take ${B.trapBlast.damage} damage, your team loses half its current HP. Fire types take half.`;
    ENDLESS_RULES.trap.d = 'Twice the traps, and they always trigger (80% if found). Paralysis +10 turns, explosions ×2 against foes, hunger 30';
  },
};
