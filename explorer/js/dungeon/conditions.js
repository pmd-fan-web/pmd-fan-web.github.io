// 던전: 상태이상이 아닌 상태를 걸고 없애기 (가두기, 씨뿌리기, 도발, 하품, 벽, 급소, PP). 턴마다 줄어드는 일은 status.js 의 effectTick
// loud: 걸리지 않았을 때도 알린다 (변화 기술). 공격에 딸려 온 것은 조용히 넘어간다
'use strict';

(Dn => {
  const fail = at => Dn.log(L('그러나 실패했다!', 'But it failed!'), at);
  const SCREEN_NAME = L({ phys: '리플렉터', spec: '빛의장막', both: '오로라베일' }, { phys: 'Reflect', spec: 'Light Screen', both: 'Aurora Veil' });

  // 바로 옆 칸에서 맞을 때만 (원거리로 쏴도 멀리서는 갇히지 않는다). 보스는 절반 턴
  function bindTo(c, by, at, name) {
    if (c.boundT > 0 || Dn.cheb(by, c) > 1) return;
    const F = EX.data.balance.fixed; c.boundT = c.boss ? F.bindBoss : rint(...F.bindTurns); c.boundBy = by;
    if (c.player || Dn.seen(c)) Dn.log(L(`${jo(Dn.nm(c), '은')} ${name}에 갇혔다! (${c.boundT}턴)`, `${Dn.nm(c)} was trapped by ${name}! (${c.boundT} turns)`), at);
  }
  function sow(c, by, at, loud) {
    if (c.types.includes(12)) { if (loud) Dn.log(L(`${Dn.nm(c)}에게는 효과가 없는 것 같다...`, `It doesn't affect ${Dn.nm(c)}...`), at, 'weak'); return; }
    if (c.seeded) { if (loud) fail(at); return; }
    c.seeded = { by, t: SEED_TURNS, k: 0 }; Dn.log(L(`${Dn.nm(c)}에게 씨앗을 심었다!`, `${Dn.nm(c)} was seeded!`), at);
  }
  function provoke(c, by, at, loud) {
    if (c.tauntT) { if (loud) fail(at); return; }
    c.tauntT = TAUNT_TURNS; Dn.log(L(`${jo(Dn.nm(c), '은')} 도발에 넘어가 버렸다! (${TAUNT_TURNS}턴 동안 공격 기술만)`, `${Dn.nm(c)} fell for the taunt! (Only attacking moves for ${TAUNT_TURNS} turns)`), at);
  }
  function drowse(c, by, at, loud) {
    if (c.status || c.yawnT) { if (loud) fail(at); return; }
    c.yawnT = EX.data.balance.fixed.yawn; Dn.log(L(`${jo(Dn.nm(c), '은')} 졸음이 쏟아지기 시작했다...`, `${Dn.nm(c)} grew drowsy...`), at);
  }
  function cureOf(c, at) {
    if (!c.status) return;
    c.status = null; c.statusT = 0; Dn.log(L(`${Dn.nm(c)}의 상태 이상이 나았다!`, `${Dn.nm(c)}'s status condition was cured!`), at);
  }
  // kind: phys 리플렉터, spec 빛의장막, both 둘 다
  function raiseScreen(c, kind, at) {
    for (const k of Dn.screenKeys({ screen: kind })) c[k] = SCREEN_TURNS;
    Dn.log(L(`${Dn.nm(c)}에게 ${jo(SCREEN_NAME[kind], '이')} 생겼다! (${SCREEN_TURNS}턴)`, `${SCREEN_NAME[kind]} protects ${Dn.nm(c)}! (${SCREEN_TURNS} turns)`), at);
  }
  function dropScreens(c, by, at) {
    if (!c.reflectT && !c.screenT) return;
    c.reflectT = c.screenT = 0; Dn.log(L(`${Dn.nm(c)}의 벽이 사라졌다!`, `${Dn.nm(c)}'s screens were blown away!`), at);
  }
  function dropTerrain(at) {
    if (!Dn.D.terrain) return;
    Dn.D.terrain = null; CUR_TERRAIN = null; Dn.log(L('필드가 사라졌다!', 'The terrain was blown away!'), at);
  }
  // 급소에 맞히기 쉬워진다. 층을 옮기면 풀린다
  function focus(c, n, at) {
    c.critBoost = Math.max(c.critBoost || 0, n);
    Dn.log(L(`${jo(Dn.nm(c), '은')} 급소에 맞히기 쉬워졌다!`, `${Dn.nm(c)} is getting pumped for critical hits!`), at);
  }
  // 마지막으로 쓴 기술의 PP 를 줄인다
  function drainPP(c, n, at) {
    const m = c.lastUse && c.moves.find(x => x.id === c.lastUse.id), cut = m ? Math.min(n, m.pp) : 0; if (!cut) return;
    m.pp -= cut; Dn.log(L(`${Dn.nm(c)}의 ${DATA.moves[m.id].n} PP가 ${cut} 줄었다!`, `${Dn.nm(c)}'s ${DATA.moves[m.id].n} lost ${cut} PP!`), at);
  }

  const moveOff = (c, id) => offList(c).includes(id);

  // 상태 창: 리더와 동료 (위쪽 버튼으로 바꿔 본다)
  // 자동으로 쓰지 않을 기술 (v1.04 보강): 탐험대 상태 창에서 끈 기술은 자동 전투·동료 AI가 빼고 고른다 (직접 누르면 쓸 수 있다). 캐릭터 기록에 남는다
  const offList = c => (c && (c.player || c.ally) && !c.tf && Dn.monOf(c)?.moveOff) || [];

  Object.assign(Dn, { bindTo, sow, provoke, drowse, cureOf, raiseScreen, dropScreens, dropTerrain, focus, drainPP, moveOff, offList });
})(EX.dungeon);
