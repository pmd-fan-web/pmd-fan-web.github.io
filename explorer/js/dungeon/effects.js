// 던전: 원작에서 데미지 대신 정해진 효과로 처리하는 기술 (data/effectmoves.js 의 effectKinds). 종류 하나 = USE 의 함수 하나
// 탐험대원에게 붙는 상태: counterT 반격, vitalT 받아던지기, rageT 분노 (남은 턴), bide { left 남은 행동, sum 받은 데미지 }, noSleep 잠들지 않음
'use strict';

(Dn => {
  const K = () => EX.data.effectKinds, H = EX.systems.holding;
  const now = () => Math.max(Dn.T.cursor, Dn.T.moveEnd);
  const shown = (...cs) => cs.some(c => c && (c.player || Dn.seen(c)));
  const say = (cs, ko, en, at) => { if (shown(...cs)) Dn.log(L(ko, en), at); };
  const turns = kind => rint(...K()[kind].turns);

  // ── 던지기 ── t 를 by 의 적 옆으로 던져 둘 다 정해진 데미지. 보이는 적이 없으면 by 의 같은 편 옆 빈칸, 그것도 없으면 by 의 방 안 빈칸으로 (데미지 없음)
  const free = (t, x, y) => Dn.passable(t, x, y) && !Dn.creatureAt(x, y);
  const beside = (t, m) => DIRS.map(([dx, dy]) => ({ x: m.x + dx, y: m.y + dy })).filter(s => free(t, s.x, s.y));
  // 효과가 주는 정해진 데미지. 탐험대가 준 것이면 기술로 친 것으로 센다 (경험치). 실제로 깎인 HP 를 돌려준다 (되살아나 HP 가 찬 경우에도 맞게, damage 가 세는 took 의 늘어난 만큼)
  function strike(by, c, amt, at) { if (Dn.party(by) && !Dn.party(c)) c.hitByMove = true; const was = c.took || 0; Dn.damage(c, amt, by, at); return (c.took || 0) - was; }
  function roomSpot(by, t) {
    const R = Dn.D.rooms[Dn.D.room[Dn.idx(by.x, by.y)]], far = EX.data.balance.range.around;
    const box = R ? [R.x, R.y, R.w, R.h] : [by.x - far, by.y - far, far * 2 + 1, far * 2 + 1];
    for (let k = 0; k < K().hurl.tries; k++) { const x = box[0] + rand(box[2]), y = box[1] + rand(box[3]); if (free(t, x, y)) return { x, y }; }
    return null;
  }
  function hurl(by, t, at) {
    if (t === by || t.hp <= 0) return false;
    if (t.boss) { say([by, t], `${jo(Dn.nm(t), '은')} 꿈쩍도 하지 않는다!`, `${Dn.nm(t)} won't budge!`, at); return false; }   // 보스는 던져지지 않는다 (2026-12-28 사용자 결정)
    if (t.big || by.big) { say([by, t], `${jo(Dn.nm(t.big ? t : by), '은')} 너무 커서 던질 수 없다!`, `${Dn.nm(t.big ? t : by)} is too big for a throw!`, at); return false; }
    if (abilityOf(t).anchored && !abilityOf(by).moldBreaker) { say([t], `${jo(Dn.nm(t), '은')} 흡반으로 버텼다!`, `${Dn.nm(t)} held on with its Suction Cups!`, at); return false; }
    const others = [Dn.D.player, ...Dn.D.mons].filter(m => m && m.hp > 0 && !m.npc && !m.big && m !== by && m !== t && Dn.losBody(by, m));
    const foes = others.filter(m => Dn.hostileTo(by, m) && beside(t, m).length), hit = foes.length ? pick(foes) : null;
    const near = hit ? beside(t, hit) : others.filter(m => !Dn.hostileTo(by, m)).flatMap(m => beside(t, m));
    const to = near.length ? pick(near) : roomSpot(by, t);
    if (!to) { say([by, t], '그러나 던질 곳이 없었다!', 'But there was nowhere to throw it!', at); return false; }
    const fx = t.x, fy = t.y, dur = 180 * Dn.spd();
    t.x = to.x; t.y = to.y; t.tween = { fx, fy, start: at, dur }; t.boundT = 0; t.boundBy = null; t.charging = null;
    say([by, t], `${jo(Dn.nm(by), '은')} ${jo(Dn.nm(t), '을')} 던졌다!`, `${Dn.nm(by)} hurled ${Dn.nm(t)}!`, at);
    if (Dn.party(t)) Dn.markMoved(t, fx, fy);   // 따라오는 동료가 밟을 자취
    if (hit) for (const c of [hit, t]) if (c.hp > 0) strike(by, c, K().hurl.damage, at + dur);
    if (t.player && t.hp > 0) Dn.onStep();
    return true;
  }

  // ── 기술을 썼을 때 ── x: { t 앞의 상대, dir, at }. 실패하면 false
  // 남은 턴을 세는 상태 (표의 state): [걸릴 때, 풀릴 때] 의 글
  const TIMED = {
    rage: [['분노에 몸을 떨고 있다!', 'is shaking with rage!'], ['분노가 가라앉았다.', 'calmed down.']],
    counter: [['반격할 태세를 갖췄다!', 'is ready to counter!'], ['반격 태세를 풀었다.', 'is no longer ready to counter.']],
    vitalThrow: [['받아 던질 태세를 갖췄다!', 'is ready to throw attackers!'], ['받아 던질 태세를 풀었다.', 'is no longer ready to throw.']],
  };
  function timed(kind, user, at) {
    const key = K()[kind].state, [ko, en] = TIMED[kind][0];
    if (user[key]) return again(user, at);
    user[key] = turns(kind); say([user], `${jo(Dn.nm(user), '은')} ${ko}`, `${Dn.nm(user)} ${en}`, at); return true;
  }
  const again = (user, at) => { say([user], '그러나 이미 그 상태다!', "But it's already in that state!", at); return false; };
  const USE = {
    hurl: (user, x) => hurl(user, x.t, x.at),
    rage: (user, x) => timed('rage', user, x.at), counter: (user, x) => timed('counter', user, x.at), vitalThrow: (user, x) => timed('vitalThrow', user, x.at),
    sleepless(user, x) {
      if (user.noSleep) return again(user, x.at);
      user.noSleep = 'awake'; user.yawnT = 0; if (user.status === 'slp') user.status = null;
      say([user], `${jo(Dn.nm(user), '은')} 이 층에서 잠들지 않게 되었다!`, `${Dn.nm(user)} won't fall asleep on this floor!`, x.at); return true;
    },
    bide(user, x) {
      user.bide = { left: turns('bide'), sum: 0 }; say([user], `${jo(Dn.nm(user), '은')} 참기 시작했다!`, `${Dn.nm(user)} began to bide its time!`, x.at); return true;
    },
    breakWall(user, x) {
      const [dx, dy] = DIRS[x.dir];
      if (dx && dy) { say([user], '대각선으로는 벽을 부술 수 없다!', "Walls can't be smashed diagonally!", x.at); return false; }
      if (!Dn.skillGame.openWall(user.x + dx, user.y + dy)) { say([user], '그러나 부술 수 있는 벽이 없었다!', 'But there was no wall to smash!', x.at); return false; }
      say([user], `${jo(Dn.nm(user), '은')} 벽을 부쉈다!`, `${Dn.nm(user)} smashed the wall!`, x.at); return true;
    },
    dropItem(user, x) {
      const t = x.t;
      const id = carried(t);
      if (abilityOf(t).stickyHold) { say([t], `${jo(Dn.nm(t), '은')} 점착 특성으로 물건을 놓치지 않았다!`, `${Dn.nm(t)}'s Sticky Hold kept its item!`, x.at); return false; }
      if (!id) { say([user, t], `${jo(Dn.nm(t), '은')} 떨어뜨릴 물건이 없다!`, `${Dn.nm(t)} has nothing to drop!`, x.at); return false; }
      const [dx, dy] = DIRS[x.dir];
      if (!Dn.landSpot(t.x + dx, t.y + dy)) { say([user, t], '그러나 떨어뜨릴 자리가 없었다!', 'But there was no room to drop it!', x.at); return false; }   // 놓을 자리가 없으면 물건이 사라지므로 떨어뜨리지 않는다 (적의 것도 같다)
      const n = Dn.party(t) ? H.take(t).n : 1;
      if (!Dn.party(t)) t.item = null; else { Dn.formCheck(t, x.at); recalc(t); Dn.tell('party'); }   // 모습을 바꾸던 물건이면 원래 모습으로
      say([user, t], `${jo(Dn.nm(t), '은')} ${jo(ITEMS[id].n, '을')} 떨어뜨렸다!`, `${Dn.nm(t)} dropped its ${ITEMS[id].n}!`, x.at);
      Dn.landItem(t.x + dx, t.y + dy, id, n, x.at, false); return true;
    },
  };
  // 떨어뜨릴 수 있는 물건: 탐험대원은 지닌 물건, 적은 주워 든 물건. 배틀 기믹의 물건(메가스톤 등)과 보스가 지닌 것은 떨어지지 않는다
  const carried = t => (Dn.party(t) ? (t.held && !ITEMS[t.held].gimmick ? t.held : null) : t.item || null);

  // 상대에게 쓰는 종류(표의 foe)는 보통 기술처럼 방어, 숨은 상대, 명중 판정을 거친다 (원작 ExecuteMoveEffect: 방어 상태, TwoTurnMoveForcedMiss, MoveHitCheck 를 효과보다 먼저 본다)
  function reaches(user, t, move, at) {
    const shield = Dn.shielded(user, t, move);
    if (shield === 'protect') { Dn.log(L(`${jo(Dn.nm(t), '은')} 공격으로부터 몸을 지켰다!`, `${Dn.nm(t)} protected itself!`), at); Dn.popup(t, L('방어', 'Protect'), '#9fd8ff', at); return false; }
    if (shield) { Dn.log(L(`${Dn.nm(t)}에게 공격이 닿지 않았다!`, `The attack couldn't reach ${Dn.nm(t)}!`), at); return false; }
    if (Math.random() >= EX.systems.combat.hitRate(user, t, move)) { Sound.play('miss', at); Dn.popup(t, 'MISS', '#ddd', at); Dn.log(L(`${jo(Dn.nm(t), '은')} 공격을 피했다!`, `${Dn.nm(t)} avoided the attack!`), at); return false; }
    return true;
  }
  // landMove(moves.js)가 부른다. targets: 앞의 상대들 (자신에게 쓰는 종류는 쓰지 않는다)
  function moveEffect(kind, user, dir, targets, at, move) {
    const t = targets[0];
    if (K()[kind].foe && !t) { say([user], '그러나 아무도 맞지 않았다...', 'But it hit no one...', at); return false; }
    if (K()[kind].foe && move && !reaches(user, t, move, at)) return false;
    return !!USE[kind](user, { t, dir, at });
  }
  // 앞의 상대가 아니라 앞 칸에 쓰는 기술인가 (리더가 옆의 적 쪽으로 저절로 돌아서지 않는다: turn.js 의 autoFace)
  const aimsTile = mid => !!(K()[(MOVE_RULES[mid] || {}).effect] || {}).tile;

  // ── 맞았을 때 ──
  // 데미지를 받을 때마다 (status.js 의 damage): 참기는 받은 데미지를 쌓는다. took 는 이번 공격으로 실제로 깎인 HP (hit.js 가 0 으로 되돌린다)
  function effectHurt(c, src, real) {
    c.took = (c.took || 0) + real;
    if (c.bide) c.bide.sum = Math.min(K().bide.cap, c.bide.sum + real);
  }
  // 공격을 받은 뒤 (hit.js 의 resolveHit). dmg: 실제로 깎인 HP. slip: 상대가 반격을 피했다
  //   분노: 상대의 공격에 맞고 버티면 공격이 오른다 (같은 편의 공격이나 가두기·날씨의 데미지로는 오르지 않는다)
  //   반격·받아던지기: 바로 옆에서 온 물리 공격이면 데미지를 돌려주고, 상대를 던진다
  const ready = c => !c.rageT && !c.bide && !(c.boundT > 0) && !c.flinch && !['slp', 'frz', 'par'].includes(c.status);
  function effectAnswer(c, foe, dmg, physical, at, slip) {
    if (c.hp <= 0 || !(dmg > 0) || foe === c || !Dn.hostileTo(c, foe)) return;
    if (c.rageT) { Dn.statChange(c, 2, K().rage.stage, at, c); return; }
    if (!(c.counterT || c.vitalT) || !physical || slip || foe.hp <= 0 || Dn.cheb(foe, c) > 1 || !ready(c)) return;
    if (c.counterT) {
      const n = Math.max(1, Math.floor(dmg * K().counter.ratio));
      say([c, foe], `${jo(Dn.nm(c), '은')} ${Dn.nm(foe)}에게 ${n}의 데미지를 돌려주었다!`, `${Dn.nm(c)} returned ${n} damage to ${Dn.nm(foe)}!`, at); strike(c, foe, n, at);
    }
    if (c.vitalT && foe.hp > 0) hurl(c, foe, at + 100);
  }

  // ── 턴 ──
  function effectTurn(c, at) {
    for (const [kind, texts] of Object.entries(TIMED)) { const key = K()[kind].state; if (c[key] && --c[key] <= 0) { c[key] = 0; say([c], `${jo(Dn.nm(c), '은')} ${texts[1][0]}`, `${Dn.nm(c)} ${texts[1][1]}`, at); } }
  }
  // 참는 동안에는 행동하지 않는다 (status.js 의 canAct). 턴이 다 되면 받은 데미지의 배를 앞의 상대(없으면 옆의 상대)에게 돌려준다
  function bideStep(c) {
    const at = now(), B = K().bide;
    if (--c.bide.left > 0) { say([c], `${jo(Dn.nm(c), '은')} 참고 있다...`, `${Dn.nm(c)} is biding its time...`, at); return; }
    const sum = c.bide.sum, [dx, dy] = DIRS[c.dir], front = Dn.creatureAt(c.x + dx, c.y + dy); c.bide = null;
    const t = front && Dn.hostileTo(c, front) ? front : [Dn.D.player, ...Dn.D.mons].find(m => m && m.hp > 0 && Dn.hostileTo(c, m) && Dn.touching(c, m));
    if (!sum || !t) { say([c], `${jo(Dn.nm(c), '은')} 참기를 풀었다.`, `${Dn.nm(c)} stopped biding.`, at); return; }
    const amt = Math.min(sum * B.mul, B.cap), t0 = Dn.schedAction(c, 'Attack', 280 * Dn.spd());
    c.dir = dirIndex(...Dn.BD.vec(c, t).map(Math.sign));
    say([c, t], `${jo(Dn.nm(c), '은')} 참았던 힘을 터뜨렸다!`, `${Dn.nm(c)} unleashed its energy!`, t0);
    const name = Dn.nm(t), dealt = strike(c, t, amt, t0 + 150);
    say([c, t], `${jo(name, '은')} ${dealt}의 데미지를 입었다.`, `${name} took ${dealt} damage.`, t0 + 150);
  }
  // 쓰러졌다가 되살아나면 반격·받아던지기·분노·참기가 풀린다 (잠들지 않음은 남는다). 층을 옮기면 모두 풀린다
  function effectClear(c) { for (const k of Object.values(K())) if (k.state) c[k.state] = 0; c.bide = null; }
  function effectReset(c) { effectClear(c); c.noSleep = false; }

  // ── AI: 지금 쓸 만한가 (e 가 p 에게) ──
  const WORTH = {
    hurl: (e, p) => !p.boss && !p.big && !e.big && !abilityOf(p).anchored, dropItem: (e, p) => !!carried(p) && !abilityOf(p).stickyHold, breakWall: () => false,
    rage: e => !e.rageT, counter: e => !e.counterT, vitalThrow: e => !e.vitalT, sleepless: e => !e.noSleep, bide: e => !e.bide,
  };
  const effectWorth = (kind, e, p) => WORTH[kind](e, p);

  Object.assign(Dn, { moveEffect, aimsTile, effectHurt, effectAnswer, effectTurn, bideStep, effectClear, effectReset, effectWorth });
})(EX.dungeon);
