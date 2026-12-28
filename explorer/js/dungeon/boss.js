// 던전: 보스 층, 보스의 모습·등장·격파
'use strict';

(Dn => {
  // 보스 후보 중 하나: 아직 영입하지 않은 포켓몬이 WANT_W배 잘 나온다 (모두 영입했으면 이로치를 못 얻은 쪽, v0.93)
  //  리더 특성(마중물·피뢰침 등)의 타입도 LURE_W배 (v1.04 보강: 예전에는 일반 적에만 적용돼서 용의 나선탑 중간 보스 케르디오에는 마중물이 듣지 않았다)
  const pickBoss = list => {
    const want = Dn.wantSet(list), lure = Dn.run.mode === 'normal' ? leadField(Dn.run.p).lure : 0;
    return want.size || lure ? weighted(list.map(id => [id, (want.has(+id) ? Dn.WANT_W : 1) * (lure && DATA.species[id].t.includes(lure) ? LURE_W : 1)])) : pick(list);
  };
  function bossSpecies(dg) {
    if (dg.endless) { const id = pickBoss(Dn.endlessBosses()); Dn.run.eBossUsed.push(id); return id; }
    if (Dn.run.floor === dg.floors) {
      const list = bossPool(dg);
      if (list.length) return pickBoss(list);   // 테마 던전: 후보 중 하나
      const fixed = BOSSES[dg.id];
      if (fixed && DATA.species[fixed]) return fixed;
    } else if (dg.mid && dg.mid.floors.includes(Dn.run.floor)) {
      // 중간 보스: 이번 탐험에서 아직 안 나온 후보 중에서
      Dn.run.midUsed = Dn.run.midUsed || [];
      let list = midPool(dg).filter(id => !Dn.run.midUsed.includes(id));
      if (!list.length) list = midPool(dg);
      if (list.length) { const id = pickBoss(list); Dn.run.midUsed.push(id); return id; }
    }
    // 로그라이크 중간 보스: 이 층 후보 중 가장 강한 포켓몬
    return Dn.D.pool.slice().sort((a, b) => DATA.species[b].b.reduce((s, v) => s + v, 0) - DATA.species[a].b.reduce((s, v) => s + v, 0))[0];
  }
  function setupBossFloor(dg, p) {
    const R = Dn.D.rooms[0], cx = R.x + Math.floor(R.w / 2);
    p.x = cx; p.y = R.y + R.h - 2 - (Dn.run.hard ? HARD_BOSS_NEAR : 0);   // 하드: 보스와 2칸 더 가까이
    Dn.D.stairs = { x: cx, y: R.y + 1 }; Dn.D.stairsHidden = true; Dn.D.noSpawn = true;
    // 이 층에서 이미 정해진 보스가 있으면 (새로고침해서 이어 한 경우) 같은 보스로: 새로고침으로 이로치·전설 보스를 다시 뽑지 못하게 (v0.89)
    const keep = Dn.run.bossPick && Dn.run.bossPick.floor === Dn.run.floor && DATA.species[Dn.run.bossPick.sp] ? Dn.run.bossPick : null;
    const sp = keep ? keep.sp : bossSpecies(dg);
    const solo = !Dn.run.hard && BOSS_SOLO.has(dg.id);   // 작은 숲: 부하 없이, 레벨 보정 없이
    const blv = Math.min(Dn.lvCap(), Dn.D.lvl + (solo ? 0 : 3));   // 보스는 +3 (최고 레벨은 넘지 않는다)
    const b = Dn.spawnEnemy({ x: cx, y: R.y + 3 }, sp, blv);
    if (keep) { b.shiny = !!keep.shiny && !!DATA.species[sp].sh; if (keep.ability != null && DATA.species[sp].ab.some(a => a[0] === keep.ability)) { b.ability = keep.ability; b.baseAbility = keep.ability; } }
    b.lv = blv; recalc(b); b.moves = EX.systems.foeMoves.boss(b);
    const hardBoss = Dn.run.hard || !!dg.endless;   // 끝없는 던전 (v1.06): 보스도 하드모드 배율
    const big = EX.systems.growth.boss(blv, hardBoss);
    b.boss = true; b.hpMul = big.hp; b.statMul = big.stat; recalc(b); b.hp = b.maxhp;
    if (dg.endless) Dn.endlessScale(b);   // 끝없는 던전: 보스 배율 위에 층 배율
    // 특별한 모습이 있는 보스는 원래 모습으로 나타났다가, 등장 알림 뒤에 눈앞에서 바뀐다
    bossForm(b, Dn.run.floor === dg.floors || !!dg.endless);
    if (keep) { if (keep.held !== undefined) b.held = keep.held; if (keep.selForm) b.selForm = keep.selForm; }
    Dn.run.bossPick = { floor: Dn.run.floor, sp, shiny: !!b.shiny, ability: b.baseAbility ?? b.ability, held: b.held || null, selForm: b.selForm || null };
    setForm(b, null); b.hp = b.maxhp;
    if (wantedForm(b)) { b.introForm = true; Sprites.load(wantedForm(b), b.shiny); }   // 바뀔 모습의 그림도 미리 받아 둔다
    if (startsBig(b)) b.gimUsed = Dn.GM.start(b, Dn.gimGame, Dn.now());
    b.dir = 0; b.target = { x: p.x, y: p.y };
    Dn.D.boss = b;
    if (!solo) for (const dx of [-3, 3].slice(0, EX.data.balance.boss.guards)) { const m = Dn.spawnEnemy({ x: cx + dx, y: R.y + 4 }); m.dir = 0; }
    Sprites.load(sp);
  }
  // 표의 start: 처음부터 기믹을 쓴 채로 나오는 최종 보스
  const startsBig = b => Dn.run.floor === Dn.D.dg.floors && !!(EX.data.bossGimmicks[Dn.D.dg.id] || {}).start && !!Dn.GM.of(b);
  // 배틀 기믹을 쓰는 보스 (표: js/data/gimmicks.js bossGimmicks). HP 가 절반이 되면 한 번 쓴다
  // 보스의 모습: 모습을 바꾸는 도구(원시회귀 구슬·금강옥 등·가면·녹슨검/방패)를 지니고, 고르는 모습(테오키스·큐레무·쉐이미·후파)은 하나를 고른다.
  // 던전 표의 레벨(기존 게임의 레벨)이 balance.js 의 boss.megaFrom 이상인 던전의 최종 보스는 메가진화 (레쿠쟈는 화룡점정). 싸우는 도중 바뀌는 포켓몬(지가르데·메로엣타 등)은 그 규칙대로
  const BOSS_NO_MEGA = new Set(['sky']);   // 메가진화하지 않는 보스 (하늘의 탑 레쿠쟈는 원래 모습으로, v0.86)
  function bossForm(b, final) {
    const sp = b.sp, own = final && EX.data.bossGimmicks[Dn.D.dg.id];
    if (own) { b.held = own.item; b.tera = own.tera; pickForm(b); if (own.move && EX.systems.gimmickFx[Dn.GM.of(b).effect].can(b, Dn.gimGame) === 'move') b.moves[0] = newMove(b, own.move); return; }
    if (Dn.D.dg.megaAll && final) { b.fixForm = formsOfKind(sp, 'mega')[0]; return; }   // 메가 진화의 탑: 보스도 메가진화한 모습
    if (BATTLE_FORMS[sp]) return;
    if (BOSS_NO_MEGA.has(Dn.D.dg.id)) {   // 화룡점정을 알면 메가진화하므로 다른 기술로 바꿔 둔다
      const mv = MEGA_NO_STONE[sp], i = mv ? b.moves.findIndex(m => m.id === mv) : -1;
      if (i >= 0) { const alt = [406, 242, 349, 245].find(id => !b.moves.some(m => m.id === id)); b.moves[i] = newMove(b, alt); }
      return;
    }
    const items = Object.keys(ITEMS).filter(k => ITEMS[k].formTo && DATA.species[ITEMS[k].formTo].f[0] === sp);
    const formItems = items.filter(k => !ITEMS[k].mega), megas = items.filter(k => ITEMS[k].mega);
    if (formItems.length) { b.held = pick(formItems); return; }
    if (final && (Dn.D.dg.tableLv || Dn.D.dg.lv)[1] >= EX.data.balance.boss.megaFrom) {
      if (megas.length) { b.held = pick(megas); return; }
      const mv = MEGA_NO_STONE[sp];
      if (mv && FORM_KINDS_MEGA(sp)) { if (!b.moves.some(m => m.id === mv)) b.moves[0] = newMove(b, mv); return; }
    }
    pickForm(b);
  }
  // 고르는 모습(큐레무·버드렉스 등)은 하나를 고르고 그 모습의 전용기를 준다
  function pickForm(b) { const sel = formsOfKind(b.sp, 'select'); if (sel.length) { b.selForm = pick(sel); giveFormSig(b); } }
  const FORM_KINDS_MEGA = sp => formsOfKind(sp, 'mega').length > 0;
  function bossIntro() {
    const b = Dn.D.boss; if (!b) return;
    Dn.stopAuto();
    // 이야기 (js/scenes.js): 아직 클리어하지 않은 던전이면 보스가 나타날 때의 대사를 먼저
    const part = Dn.run.floor === Dn.D.dg.floors ? 'intro' : 'mid';
    if (!Dn.run.hard && Story.hasPart(Dn.D.dg.id, part)) { Story.inDungeon(Dn.D.dg.id, part, { sp: b.sp, shiny: b.shiny }).then(() => { if (Dn.D && Dn.D.boss === b) bossIntroWindow(b); }); return; }
    bossIntroWindow(b);
  }
  function bossIntroWindow(b) {
    Sound.play('boss');
    Dn.setFace('Determined', 3000);
    Dn.tell('boss', b);
  }
  function bossStart(b) {
    if (b.gim) b.gim.left = Dn.GM.num(Dn.GM.active(b)).turns;   // 처음부터 쓴 기믹의 턴은 싸움이 시작될 때부터 센다
    Dn.partnerSay('boss'); bossTransform(b);
  }
  function bossTransform(b) {
    if (!b.introForm || b.hp <= 0) return;
    b.introForm = false;
    const full = b.hp >= b.maxhp;
    Dn.formCheck(b);
    const wx = abilityOf(b).setWeather; if (wx && EXTREME_WX.includes(wx)) Dn.setWeather(wx, b, Dn.now() + 300);   // 원시회귀한 보스: 전용 날씨
    for (const m of [Dn.P(), ...Dn.allies()]) if (abilityOf(m).imposter && !m.tf) Dn.transformInto(m, b, Dn.now() + 500);   // 괴짜: 변신한 보스로
    if (full) b.hp = b.maxhp;
    if (b.fsp) Sound.play('shiny', Dn.now());
  }
  // 쓰러진 자리나 그 둘레의 빈 칸에 물건을 놓는다. far: 두 칸 떨어진 곳까지
  function dropNear(b, item, far) {
    for (const [dx, dy] of [[0, 0], ...DIRS, ...(far ? [[0, 2], [2, 0], [0, -2], [-2, 0]] : [])]) {
      const x = b.x + dx, y = b.y + dy;
      if (Dn.floorAt(x, y) && !Dn.itemAt(x, y) && !(x === Dn.D.stairs.x && y === Dn.D.stairs.y)) { Dn.D.items.push({ x, y, ...item }); return; }
    }
  }
  function bossDefeated(b, at) {
    Dn.D.stairsHidden = false;
    Dn.run.bossDone = Dn.run.floor;
    // 이야기: 최종 보스를 쓰러뜨린 직후의 대사 (계단·영입 창보다 먼저)
    if (Dn.finaleHere()) Dn.D.prompts.push(Dn.finale);
    else if (Dn.run.floor === Dn.D.dg.floors && !Dn.run.hard && Story.hasPart(Dn.D.dg.id, 'won')) { const id = Dn.D.dg.id; Dn.D.prompts.unshift(() => { Dn.stopAuto(); Story.inDungeon(id, 'won', { sp: b.sp, shiny: b.shiny }); }); }
    Progress.add('bosses'); checkLater();
    setTimeout(() => { if (Dn.D) Sound.dungeon(Dn.D.dg); }, Math.max(0, at - Dn.now()) + 800);
    Dn.D.explored[Dn.idx(Dn.D.stairs.x, Dn.D.stairs.y)] = 1;
    Dn.log(L(`${jo(spName(b.sp), '을')} 쓰러뜨렸다! 계단이 나타났다!`, `Defeated ${spName(b.sp)}! The stairs appeared!`), at + 200);
    Dn.partnerSay('bossWon', at + 600); Dn.teamBond(EX.data.balance.bond.boss, at + 500);
    Dn.setFace('Joyous', 3500);
    const bonus = Dn.D.lvl * 15;
    Game.save.money += bonus; Dn.run.money += bonus;
    Dn.log(L(`보스 보상으로 ${bonus} 포켓을 받았다.`, `Received ${bonus} Poké as a boss reward.`), at + 300);
    if (Dn.D.dg.endless) {   // 끝없는 던전: 구미를 떨어뜨리고, 계단에서 돌아갈 수 있다
      const S = Game.save; S.best.endless = Math.max(S.best.endless || 0, Dn.run.floor);
      Dn.run.eFt = [...(Dn.run.eFt || []), Dn.run.turns || 0].slice(0, 100);   // 랭킹 요약: 10층마다 그때까지의 턴
      Dn.log(L('계단에서 마을로 돌아갈 수도 있다.', 'You can also return to town from the stairs.'), at + 400);
      // 동료 합류: 20층 보스마다 동료 목록 순서대로 한 명씩, 리더와 같은 레벨로 (다음 층부터 함께)
      if (Dn.run.floor % ENDLESS.allyEvery === 0 && (Dn.run.party || []).length < ENDLESS.allyMax) {
        const a = Game.endlessAlly(Dn.run);
        if (a) { Dn.run.party = [...(Dn.run.party || []), a]; Dn.log(L(`🤝 ${jo(spName(a.sp), '이')} 탐험대에 합류했다! (Lv${a.lv}, 다음 층부터 함께 간다)`, `🤝 ${spName(a.sp)} joined the team! (Lv${a.lv}, from the next floor)`), at + 500); Sound.play('levelup', at + 500); }
      }
      const gs = [WONDER_GUMMY, ...Array.from({ length: 2 }, () => pick(PLAIN_GUMMIES))];
      for (const gid of gs) for (const [dx, dy] of DIRS) { const x = b.x + dx, y = b.y + dy; if (Dn.floorAt(x, y) && !Dn.itemAt(x, y) && !(x === Dn.D.stairs.x && y === Dn.D.stairs.y)) { Dn.D.items.push({ x, y, id: gid, n: 1 }); break; } }
    }
    Game.saveRunSnapshot(Dn.run);   // 쓰러뜨린 순간 저장: 새로고침해도 보스가 다시 나오지 않고, 보상 돈·합류한 동료가 남는다
    // 좋은 아이템 하나 (이상한사탕, 지닌 물건, 기술머신 중)
    // 전용 도구의 주인이 보스면 가끔 보물 상자를 떨어뜨린다 (js/systems/chests.js bossDrop)
    // 한 막 뒤의 표에서 (js/systems/loot.js reward)
    const id = EX.systems.chests.bossDrop(Dn.D.dg, b.sp, Dn.D.act, Math.random) || rollMega('boss', Dn.D.act, Dn.D.dg) || weighted(EX.systems.loot.reward(Dn.D.act, Dn.D.dg));
    dropNear(b, { id, n: 1 });
    const piece = !Dn.itemDg() && EX.systems.talents.drop(Game.save, Dn.run.floor === Dn.D.dg.floors ? 'last' : 'boss', Dn.D.lvl, Math.random); if (piece) dropNear(b, piece, true);   // 특훈 재료
    // 로그라이크 중간 보스: 큰사과·맥스엘릭서를 하나씩 꼭 떨어뜨린다 (v0.86)
    if (Dn.D.dg.mode === 'rogue' && Dn.run.floor !== Dn.D.dg.floors) {
      for (const fid of ['bigapple', 'elixir']) dropNear(b, { id: fid, n: 1 }, true);
      Dn.log(L('중간 보스가 큰사과와 맥스엘릭서를 떨어뜨렸다!', 'The mid-boss dropped a Big Apple and a Max Elixir!'), at + 400);
    }
  }

  // 업적 확인은 한 턴에 한 번만
  let checkPending = false;
  function checkLater() { if (checkPending) return; checkPending = true; setTimeout(() => { checkPending = false; Progress.check(); }, 300); }

  Object.assign(Dn, { setupBossFloor, bossForm, bossIntro, bossDefeated, checkLater, bossStart });
})(EX.dungeon);
