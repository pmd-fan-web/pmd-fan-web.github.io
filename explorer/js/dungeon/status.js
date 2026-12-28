// 던전: 회복·데미지·능력 변화·상태이상
'use strict';

(Dn => {
  function heal(c, amt, at) {
    if (Dn.D.rule === 'heal' && Dn.party(c) && amt > 0) amt = Math.ceil(amt / 2);   // 끝없는 던전 규칙: 회복 절반
    amt = Math.floor(amt * (1 + Dn.sm(c, 'heal')));
    const before = c.hp; c.hp = Math.min(c.maxhp, c.hp + amt);
    if (c.hp !== before) Dn.noteHp(c, at, before);
    if (Dn.party(c) && c.hp > before) runStat(c).heal += c.hp - before;
    if (c.hp > before) { if (c.player) Sound.play(MoveSfx.struck(Dn.D.fx, c, 'heal', at), at); Dn.popup(c, c.boss ? '+' : '+' + (c.hp - before), '#7f7', at); Dn.log(c.boss ? L(`${jo(Dn.nm(c), '은')} HP를 회복했다.`, `${Dn.nm(c)} recovered HP.`) : L(`${jo(Dn.nm(c), '은')} HP를 ${c.hp - before} 회복했다.`, `${Dn.nm(c)} recovered ${c.hp - before} HP.`), at); }
  }
  // 적이 떨어뜨리는 것을 특성·도구가 막는가
  function dropBlocked(c, st, at) {
    const nd = abilityOf(c).noDrop;
    if (nd && (nd === 'all' || nd.includes(st))) { Dn.abLog(c, L(`${Dn.nm(c)}의 ${jo(STAT_NAMES[st], '은')} 떨어지지 않는다!`, `${Dn.nm(c)}'s ${STAT_NAMES[st]} won't drop!`), at); return true; }
    if (heldOf(c).noDrop) { Dn.log(L(`${ITEMS[c.held].n}의 힘으로 ${Dn.nm(c)}의 ${jo(STAT_NAMES[st], '은')} 떨어지지 않았다!`, `The ${ITEMS[c.held].n} kept ${Dn.nm(c)}'s ${STAT_NAMES[st]} from dropping!`), at); return true; }
    return false;
  }
  // 능력치에 곱하는 배율 (싫은소리: 방어 1/4). 단계와 따로 쌓인다
  function statCut(c, st, m, at, src) {
    if (src !== c && dropBlocked(c, st, at)) return;
    const more = EX.systems.change.apply(c, st, m), pct = Math.round(EX.systems.change.mul(c, st) * 100);
    Dn.log(more ? L(`${Dn.nm(c)}의 ${jo(STAT_NAMES[st], '이')} ${pct}%로 떨어졌다!`, `${Dn.nm(c)}'s ${STAT_NAMES[st]} fell to ${pct}%!`) : L(`${Dn.nm(c)}의 ${jo(STAT_NAMES[st], '은')} 더 떨어지지 않는다!`, `${Dn.nm(c)}'s ${STAT_NAMES[st]} won't go any lower!`), at);
    if (c.player || Dn.seen(c)) Sound.play(MoveSfx.struck(Dn.D.fx, c, 'down2', at), at);
  }
  // src: 능력 변화를 일으킨 쪽 (상대가 떨어뜨렸는지 판정)
  function statChange(c, st, ch, at, src) {
    const A = abilityOf(c), byFoe = src && src !== c;
    if (A.contrary) ch = -ch;
    if (A.simple) ch *= 2;
    if (ch < 0 && byFoe && dropBlocked(c, st, at)) return;
    const cur = c.stages[st] || 0;
    const own = ch < 0 && src === c, nv = EX.systems.change.stage(cur, ch, own);
    if (own && nv === cur) { Dn.log(L(`${Dn.nm(c)}의 ${jo(STAT_NAMES[st], '은')} 반동으로는 더 떨어지지 않는다.`, `${Dn.nm(c)}'s ${STAT_NAMES[st]} won't drop further from its own move.`), at); return; }
    if (nv === cur) {
      Dn.log(L(`${Dn.nm(c)}의 ${jo(STAT_NAMES[st], '은')} 더 이상 ${ch > 0 ? '오르지' : '떨어지지'} 않는다!`, `${Dn.nm(c)}'s ${STAT_NAMES[st]} won't go any ${ch > 0 ? 'higher' : 'lower'}!`), at); return;
    }
    c.stages[st] = nv;
    if (c.player || Dn.seen(c)) Sound.play(MoveSfx.struck(Dn.D.fx, c, ch > 0 ? 'up' : 'down2', at), at);
    Dn.log(L(`${Dn.nm(c)}의 ${jo(STAT_NAMES[st], '이')}${Math.abs(ch) > 1 ? ' 크게' : ''} ${ch > 0 ? '올라갔다!' : '떨어졌다!'}`, `${Dn.nm(c)}'s ${STAT_NAMES[st]} ${ch > 0 ? 'rose' : 'fell'}${Math.abs(ch) > 1 ? ' sharply' : ''}!`), at);
    if (ch < 0 && byFoe && A.defiant) { Dn.abLog(c, L('능력이 떨어져서 오기가 생겼다!', 'Its lowered stats fired it up!'), at); statChange(c, A.defiant, 2, at, c); }
  }
  // 재능 '금방 낫는 몸'이 줄이는 비율 (탐험대만)
  const shakeCut = c => (Dn.party(c) ? Dn.sm(c, 'shake') : 0);
  function inflict(c, kind, at, verbose, src, tox) {
    if (c.status) { if (verbose) Dn.log(L(`${Dn.nm(c)}에게는 효과가 없었다.`, `It had no effect on ${Dn.nm(c)}.`), at); return; }
    const row = EX.data.statuses[kind] || {}, imm = row.noTypes || [];   // 표: js/data/statuses.js
    if (c.types.some(t => imm.includes(t)) && !(kind === 'psn' && src && abilityOf(src).corrosion)) { if (verbose) Dn.log(L(`${Dn.nm(c)}에게는 효과가 없었다.`, `It had no effect on ${Dn.nm(c)}.`), at); return; }
    const A = src && src !== c ? defAbility(src, c) : abilityOf(c);
    if (terrainOn(c, 'misty')) { if (verbose || c.player || Dn.seen(c)) Dn.log(L(`${jo(Dn.nm(c), '은')} 미스트필드에 지켜지고 있다!`, `${Dn.nm(c)} is protected by the Misty Terrain!`), at); return; }   // 미스트필드: 상태이상·혼란을 막는다
    if (kind === 'slp' && terrainOn(c, 'electric')) { if (verbose || c.player || Dn.seen(c)) Dn.log(L(`${jo(Dn.nm(c), '은')} 일렉트릭필드 때문에 잠들지 않는다!`, `${Dn.nm(c)} can't fall asleep on the Electric Terrain!`), at); return; }
    if (kind === 'slp' && Dn.sm(c, 'awake')) { Dn.log(L(`[${Dn.SK.name(Dn.SK.get('nonsleeper'))}] ${jo(Dn.nm(c), '은')} 잠들지 않는다!`, `[${Dn.SK.name(Dn.SK.get('nonsleeper'))}] ${Dn.nm(c)} won't fall asleep!`), at); return; }
    if (kind === 'slp' && c.noSleep) { Dn.log(c.noSleep === true ? L(`${jo(Dn.nm(c), '은')} 유루열매 덕분에 잠들지 않았다!`, `The Chesto Berry kept ${Dn.nm(c)} awake!`) : L(`${jo(Dn.nm(c), '은')} 잠들지 않는다!`, `${Dn.nm(c)} won't fall asleep!`), at); return; }
    if (heldOf(c).noStatus && heldOf(c).noStatus.includes(kind)) { Dn.log(L(`${jo(Dn.nm(c), '은')} ${ITEMS[c.held].n}의 힘으로 ${STATUS_NAMES[kind]} 상태를 막았다!`, `The ${ITEMS[c.held].n} protected ${Dn.nm(c)} from ${STATUS_NAMES[kind]}!`), at); return; }
    if (A.noStatus && A.noStatus.includes(kind)) { Dn.abLog(c, L(`${jo(Dn.nm(c), '은')} ${STATUS_NAMES[kind]} 상태가 되지 않는다!`, `${Dn.nm(c)} can't be afflicted with ${STATUS_NAMES[kind]}!`), at); return; }
    // 스위트베일·아로마베일 (v0.90): 같은 층의 같은 편 모두를 지킨다 (공격한 쪽이 틀깨기 등이면 무시)
    const guard = !(src && src !== c && abilityOf(src).moldBreaker) && [Dn.D.player, ...Dn.D.mons].find(x => x && x !== c && x.hp > 0 && !x.npc && !x.dead && !!(x.player || x.ally) === !!(c.player || c.ally) && (abilityOf(x).veil || []).includes(kind));
    if (guard) { Dn.abLog(guard, L(`${Dn.nm(guard)}의 ${abilityName(guard.ability)} 덕분에 ${jo(Dn.nm(c), '은')} ${STATUS_NAMES[kind]} 상태가 되지 않는다!`, `${Dn.nm(guard)}'s ${abilityName(guard.ability)} protects ${Dn.nm(c)} from ${STATUS_NAMES[kind]}!`), at); return; }
    const sr = Object.keys(A).length ? abVal(c, 'statusResist') : 0;
    if (kind === 'frz' && weatherNow() === 'sun') { if (verbose) Dn.log(L(`${Dn.nm(c)}에게는 효과가 없었다.`, `It had no effect on ${Dn.nm(c)}.`), at); return; }
    if (sr && Math.random() < sr) { Dn.abLog(c, L(`${jo(Dn.nm(c), '은')} 상태이상을 막아냈다!`, `${Dn.nm(c)} warded off the status condition!`), at); return; }
    if (Dn.party(c) && Dn.sm(c, 'ward') && Math.random() < Dn.sm(c, 'ward')) { Dn.log(L(`[${Dn.SK.giver(c, 'ward')}] ${jo(Dn.nm(c), '은')} ${STATUS_NAMES[kind]} 상태를 막았다!`, `[${Dn.SK.giver(c, 'ward')}] ${Dn.nm(c)} blocked ${STATUS_NAMES[kind]}!`), at); return; }
    c.status = kind;
    const halves = [c.boss, heldOf(c).statusShort, (A.earlyBird && kind === 'slp') || A.naturalCure, Dn.sm(c, 'cure')].filter(Boolean).length;
    c.statusT = EX.systems.ailments.turns(kind, Array.isArray(row.turns) ? rint(...row.turns) : row.turns, halves, shakeCut(c));
    c.stTick = 0; c.tox = kind === 'psn' && !!tox;
    const msg = L({ psn: '독에 걸렸다!', brn: '화상을 입었다!', par: '마비되었다!', slp: '잠들어 버렸다!', frz: '얼어붙었다!', cnf: '혼란에 빠졌다!' }, { psn: 'was poisoned!', brn: 'was burned!', par: 'is paralyzed!', slp: 'fell asleep!', frz: 'was frozen solid!', cnf: 'became confused!' })[kind];
    Dn.log(L(`${jo(Dn.nm(c), '은')} ${msg}`, `${Dn.nm(c)} ${msg}`), at, 'st-' + kind);
    Dn.popup(c, STATUS_NAMES[kind], STATUS_COLORS[kind], at + 120, 'small');
    if (c.player || Dn.seen(c)) Sound.play(MoveSfx.struck(Dn.D.fx, c, 'status', at), at);
    if (abilityOf(c).synchronize && src && src !== c && ['psn', 'brn', 'par'].includes(kind) && !src.status) {
      Dn.abLog(c, L('상태이상을 되돌려 보냈다!', 'Passed the status condition back!'), at); inflict(src, kind, at, false, null);
    }
  }
  // eff: 타입 상성 배율 (데미지 숫자 색과 크기를 바꾼다)
  // 최대 HP에 비례하는 데미지 (독·화상·모래바람·까칠한피부·울퉁불퉁멧·함정 등): 보스는 HP가 많아서 절반만
  const BOSS_PCT_MUL = 0.5;
  const pctDmg = (c, frac) => Math.max(1, Math.floor(c.maxhp * frac * (c.boss ? BOSS_PCT_MUL : 1)));
  // multi: 연속기(2회 이상)로 한꺼번에 받은 데미지. 옹골참·기합의띠는 첫 대만 버티고 다음 대에 쓰러지므로 버티지 못한다 (원작과 같게, v0.91)
  function damage(c, amt, src, at, eff = 1, crit = false, multi = false, noPop = false, breaks = !!(src && abilityOf(src).moldBreaker)) {
    if (c.hp <= 0) return;
    if (src && Dn.party(src) && !Dn.party(c)) { Dn.wakeNap(c, at, true); if (src.player) c.provoked = true; }
    if (src && !Dn.party(src) && Dn.party(c)) src.hitParty = Dn.D.turn;   // 탐험대를 공격한 적 (동료가 멀리서 쏘는 적도 상대하게, v1.02)
    if (src && src !== c) { c.lastHurt = amt; c.lastHurtTurn = Dn.D.turn; }   // 앙갚음용: 공격으로 받은 데미지   // 잠든 적은 맞으면 깬다 / 리더가 공격한 적 (먼저 공격하지마 작전)
    const A = abilityOf(c);
    if (!src && A.magicGuard) return;
    const brk = !!src && src !== c && breaks;   // 틀깨기·터보블레이즈·테라볼티지 등: 옹골참을 무시한다 (v0.100 수정)
    if (A.sturdy && !brk && !multi && c.hp >= c.maxhp && amt >= c.hp && c.maxhp > 1) { amt = c.hp - 1; Dn.abLog(c, L(`${jo(Dn.nm(c), '은')} 공격을 버텼다!`, `${Dn.nm(c)} endured the hit!`), at); }
    const H = heldOf(c);
    if (amt >= c.hp && c.hp > 1 && ((H.sash && !multi && c.hp >= c.maxhp) || (H.band && Math.random() < H.band))) {
      amt = c.hp - 1; Dn.log(L(`${jo(Dn.nm(c), '은')} ${jo(ITEMS[c.held].n, '으로')} 버텼다!`, `${Dn.nm(c)} hung on using its ${ITEMS[c.held].n}!`), at);
    }
    if (src && src !== c && amt >= c.hp) amt = Dn.skillAt('fatal', c, { amt, at }).amt;
    const wasAboveHalf = c.hp > c.maxhp / 2;
    // 탐험대 기록: 준 데미지·받은 데미지 (쓰러뜨릴 때 넘친 만큼은 빼고)
    const real = Math.max(0, Math.min(amt, c.hp));
    if (src && Dn.party(src) && !Dn.party(c)) runStat(src).dealt += real;
    if (Dn.party(c)) runStat(c).taken += real;
    const danger = c.maxhp * EX.data.partnerTalk.danger, crossed = c.hp > danger && c.hp - amt <= danger && c.hp > amt;
    if (src && src !== c) Dn.GM.hurt(Dn.run, Dn.teamNow(), src, c, real);   // 배틀 기믹의 게이지
    Dn.noteHp(c, at, c.hp); c.hp -= amt; c.hurtAt = at;
    if (crossed && (c.player || EX.systems.partner.is(Game.save, c.mon))) Dn.partnerSay(c.player ? 'heroDanger' : 'selfDanger', at + 300);
    const lowAt = c.maxhp * EX.data.balance.bond.lowHp;
    if (Dn.party(c) && c.hp > 0 && c.hp <= lowAt && c.hp + amt > lowAt) for (const a of Dn.allies()) Dn.skillAt('mateLowHp', a, { low: c, at: at + 150 });
    if (A.berserk && wasAboveHalf && c.hp > 0 && c.hp <= c.maxhp / 2 && !c.berserkUsed) { c.berserkUsed = true; Dn.abLog(c, L(`${jo(Dn.nm(c), '은')} 발끈했다!`, `${Dn.nm(c)} went berserk!`), at); statChange(c, 4, 1, at, c); }
    if (c.player && amt >= c.maxhp * 0.2) Dn.setFace('Pain', 1200);
    c.lastHurtSeq = ++Dn.D.seq; c.lastHurtBy = src ? src.id : null;
    Dn.effectHurt(c, src, real);   // 참기, 이번 공격으로 깎인 HP (effects.js)
    if (noPop) { if (crit) Dn.popup(c, L('급소!', 'Crit!'), '#ff5ce1', at, 'small'); }   // 연속기: 한 대씩 따로 띄웠다
    else if (crit) Dn.popup(c, amt + (eff > 1 ? '!!' : '!'), '#ff5ce1', at, 'big');
    else if (eff > 1) Dn.popup(c, amt + '!', '#ffb02e', at, 'big');
    else if (eff < 1) Dn.popup(c, String(amt), '#8ea6c8', at, 'small');
    else Dn.popup(c, String(amt), c.player ? '#ff8a8a' : '#fff', at);
    if (c.status === 'frz' && src && amt > 0 && Math.random() < 0.3) { c.status = null; Dn.log(L(`${Dn.nm(c)}의 얼음이 녹았다!`, `${Dn.nm(c)} thawed out!`), at); }
    if (c.hp <= 0) { if (src && Dn.party(src) && !Dn.party(c)) runStat(src).kills++; c.hp = 0; Dn.faint(c, src, at); }
  }
  // 리플렉터·빛의장막·도발·하품·씨뿌리기: 턴마다 줄어든다
  function effectTick(c) {
    if (c.hp <= 0) return;
    const at = Math.max(Dn.T.cursor, Dn.T.moveEnd), show = c.player || Dn.seen(c);
    if (c.reflectT && --c.reflectT <= 0) { c.reflectT = 0; if (show) Dn.log(L(`${Dn.nm(c)}의 리플렉터가 사라졌다.`, `${Dn.nm(c)}'s Reflect wore off.`), at); }
    if (c.screenT && --c.screenT <= 0) { c.screenT = 0; if (show) Dn.log(L(`${Dn.nm(c)}의 빛의장막이 사라졌다.`, `${Dn.nm(c)}'s Light Screen wore off.`), at); }
    if (c.tauntT && --c.tauntT <= 0) { c.tauntT = 0; if (show) Dn.log(L(`${Dn.nm(c)}의 도발이 풀렸다.`, `${Dn.nm(c)} shook off the taunt.`), at); }
    if (c.boundT > 0) {   // 가두는 기술: 정해진 턴마다 데미지, 가둔 쪽이 쓰러지거나 바로 옆 칸에서 멀어지면 풀린다
      const by = c.boundBy;
      if (!by || by.hp <= 0 || Dn.cheb(by, c) > 1) c.boundT = 0;
      else { const F = EX.data.balance.fixed; if (c.boundT % F.bindEvery === 0) { damage(c, F.bind, by, at); if (show) Dn.log(L(`${jo(Dn.nm(c), '은')} 갇혀서 데미지를 입고 있다.`, `${Dn.nm(c)} is hurt by the trap.`), at); } if (--c.boundT <= 0 && c.hp > 0 && show) Dn.log(L(`${jo(Dn.nm(c), '은')} 풀려났다!`, `${Dn.nm(c)} broke free!`), at); }
      if (c.boundT <= 0) c.boundBy = null;
    }
    Dn.effectTurn(c, at);   // 반격·받아던지기·분노의 남은 턴
    if (c.yawnT && --c.yawnT <= 0) { c.yawnT = 0; if (!c.status) inflict(c, 'slp', at, true); }
    const sd = c.seeded;
    if (sd) {
      if (--sd.t <= 0) { c.seeded = null; if (show) Dn.log(L(`${Dn.nm(c)}의 씨앗이 시들었다.`, `The seed on ${Dn.nm(c)} withered.`), at); return; }
      if (++sd.k % EX.data.balance.fixed.seedEvery) return;
      const amt = EX.data.balance.fixed.seedDrain, by = sd.by;
      if (show) Dn.log(L(`씨앗이 ${Dn.nm(c)}의 체력을 빼앗는다!`, `${Dn.nm(c)}'s health is sapped by Leech Seed!`), at);
      damage(c, amt, null, at);
      if (by && by.hp > 0 && (by.player || Dn.D.mons.includes(by))) heal(by, amt, at);
    }
  }

  // 이번 탐험의 탐험대 기록 (포켓몬마다): run.stats[개체 id] = { sp, dealt, taken, kills, heal }
  function runStat(c) {
    Dn.run.stats = Dn.run.stats || {};
    const k = c.mon || c.sp;
    return Dn.run.stats[k] = Dn.run.stats[k] || { sp: c.sp, dealt: 0, taken: 0, kills: 0, heal: 0, leader: !!c.player };
  }
  // 전용 날씨를 부른 포켓몬이 쓰러지면: 층의 원래 날씨로
  function endExtremeWeather(at) {
    const old = Dn.D.weather; Dn.D.wxLock = null;
    Dn.D.weather = Dn.D.baseWeather || null; CUR_WEATHER = Dn.D.weather;
    Dn.log(L(`${WEATHERS[old].icon} ${jo(WEATHERS[old].n, '이')} 그쳤다.`, `${WEATHERS[old].icon} The ${WEATHERS[old].n} ended.`), at);
    Dn.applyForecast(Dn.D.player); Dn.D.mons.forEach(Dn.applyForecast);
  }
  // 부활씨 (v0.102 보강): 되살아나면 PP도 모두 채운다 (변신 중이면 원래 기술도)
  function refillPP(c) { for (const m of [...(c.moves || []), ...((c.tf && c.tf.moves) || [])]) if (m && m.max) m.pp = m.max; }

  function canAct(c) {
    if (c.recharge) { c.recharge = false; if (c.player || Dn.seen(c)) Dn.log(L(`${jo(Dn.nm(c), '은')} 반동으로 움직일 수 없다!`, `${Dn.nm(c)} must recharge!`)); return false; }
    if (c.flinch) {
      c.flinch = false; if (c.player || Dn.seen(c)) Dn.log(L(`${jo(Dn.nm(c), '은')} 풀이 죽어 움직일 수 없다!`, `${Dn.nm(c)} flinched and couldn't move!`));
      if (abilityOf(c).steadfast) statChange(c, 6, 1, Dn.now(), c);
      return false;
    }
    if (abilityOf(c).truant && Math.random() < abilityOf(c).truant) { Dn.abLog(c, L(`${jo(Dn.nm(c), '은')} 게으름을 피우고 있다...`, `${Dn.nm(c)} is loafing around...`)); return false; }
    if (c.status === 'slp' || c.status === 'frz') { c.charging = null; c.rampage = null; }
    if (c.status === 'slp') { if (c.player) Dn.log(L(`${jo(Dn.nm(c), '은')} 잠들어 있다...`, `${Dn.nm(c)} is fast asleep...`), undefined, 'st-slp'); return false; }
    if (c.status === 'frz') { if (c.player) Dn.log(L(`${jo(Dn.nm(c), '은')} 얼어서 움직일 수 없다!`, `${Dn.nm(c)} is frozen solid!`), undefined, 'st-frz'); return false; }
    if (c.status === 'par' && Math.random() < 0.25) { if (c.player || Dn.seen(c)) Dn.log(L(`${jo(Dn.nm(c), '은')} 몸이 저려서 움직일 수 없다!`, `${Dn.nm(c)} is paralyzed and can't move!`), undefined, 'st-par'); return false; }
    if (c.bide) { if (!c.moveOnly) Dn.bideStep(c); return false; }   // 참는 동안에는 행동하지 않는다 (effects.js). 한 턴에 두 번 움직이는 적의 두 번째 차례에는 세지 않는다
    return true;
  }
  // 능력 변화(단계와 배율)와 급소 집중은 턴으로 풀리지 않는다. 층을 옮기거나(floor.js) 능력 리셋 함정을 밟으면 풀린다
  const AI_STAGE_LIMIT = 2;   // 적은 능력 변화를 ±2단계까지만 노린다
  function statusTick(c) {
    Dn.abilityTick(c);
    effectTick(c);
    // 치유의마음: 옆 칸 같은 편의 상태이상을 고쳐 준다
    const hl = c.hp > 0 && abilityOf(c).healer;
    if (hl) for (const t of [Dn.D.player, ...Dn.D.mons]) {
      if (!t || t === c || t.hp <= 0 || !t.status || t.npc || Dn.hostileTo(c, t) || Dn.cheb(t, c) > 1) continue;
      if (Math.random() < hl) { Dn.abLog(c, L(`${Dn.nm(c)} 덕분에 ${Dn.nm(t)}의 ${STATUS_NAMES[t.status]} 상태가 나았다!`, `Thanks to ${Dn.nm(c)}, ${Dn.nm(t)}'s ${STATUS_NAMES[t.status]} was cured!`), Math.max(Dn.T.cursor, Dn.T.moveEnd)); t.status = null; }
    }
    if (!c.status || c.hp <= 0) return;
    const A = abilityOf(c);
    const cc = abVal(c, 'cureChance');
    if (cc && Math.random() < cc) {
      Dn.abLog(c, L(`${Dn.nm(c)}의 ${STATUS_NAMES[c.status]} 상태가 나았다!`, `${Dn.nm(c)}'s ${STATUS_NAMES[c.status]} was cured!`), Math.max(Dn.T.cursor, Dn.T.moveEnd));
      c.status = null; return;
    }
    // 독·화상: 정해진 턴마다 정해진 데미지 (systems/ailments.js). 화염구슬·맹독구슬을 지니고 있으면 그 상태이상의 데미지는 ORB_STATUS_DMG배
    const hurt = EX.systems.ailments.tick(c);
    if (hurt) {
      const at = Math.max(Dn.T.cursor, Dn.T.moveEnd), orb = heldOf(c).orb === c.status ? ORB_STATUS_DMG : 1;
      if (c.status === 'psn' && A.poisonHeal) { if (c.hp < c.maxhp) heal(c, Math.max(1, Math.floor(c.maxhp / 12)), at); }
      else if (hurt * orb) {
        if (c.player || Dn.seen(c)) Dn.log(L(`${jo(Dn.nm(c), '은')} ${c.status === 'psn' ? '독' : '화상'} 데미지를 입었다.`, `${Dn.nm(c)} is hurt by its ${c.status === 'psn' ? 'poison' : 'burn'}.`), at, 'st-' + c.status);
        damage(c, Math.max(1, Math.floor(hurt * orb)), null, at);
      }
    }
    if (--c.statusT <= 0 && c.hp > 0) {
      const msg = L({ psn: '독이 나았다.', brn: '화상이 나았다.', par: '마비가 풀렸다.', slp: '눈을 떴다!', frz: '얼음이 녹았다!', cnf: '혼란이 풀렸다!' }, { psn: 'poison wore off.', brn: 'burn healed.', par: 'paralysis wore off.', slp: 'woke up!', frz: 'thawed out!', cnf: 'snapped out of confusion!' })[c.status];
      c.status = null;
      if (c.player || Dn.seen(c)) Dn.log(L(`${Dn.nm(c)}의 ${msg}`, `${Dn.nm(c)} ${msg}`));
    }
  }

  Object.assign(Dn, {
    heal, statCut, statChange, inflict, pctDmg, damage, endExtremeWeather, refillPP, canAct, AI_STAGE_LIMIT, shakeCut,
    statusTick,
  });
})(EX.dungeon);
