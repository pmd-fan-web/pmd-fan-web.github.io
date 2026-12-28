// 던전 화면: 표정, 미니맵, 상태 창과 기록
'use strict';

(Dn => {
  Dn.hudCache = ''; Dn.logCache = ''; Dn.moveCache = ''; Dn.quickCache = '';

  // ── 표정 초상화 ──
  Dn.faceShown = '';
  function updateFace(t) {
    const p = Dn.P(); if (!p) return;
    let e = 'Normal';
    if (Dn.D.dead) e = 'Crying';
    else if (Dn.faceTemp && t < Dn.faceTemp.until) e = Dn.faceTemp.emotion;
    else if (p.hp <= p.maxhp * 0.25) e = 'Pain';
    else if (p.status === 'slp') e = 'Sad';
    else if (p.status) e = 'Dizzy';
    else if (p.belly <= 10) e = 'Worried';
    const src = Sprites.portrait(looksOf(p), e, p.shiny);
    if (src !== Dn.faceShown) {
      Dn.faceShown = src;
      const f = document.getElementById('face');
      f.onerror = () => { if (f.src.startsWith(SPRITE_BASE)) f.src = spriteFallback(f.src); };   // CDN이 안 되면 원래 주소
      f.src = src;
    }
  }

  // 큰 지도: N 키 / 미니맵 클릭. 큰 지도에서 가 본 곳을 누르면 그곳으로 이동
  Dn.bigMap = false;
  function toggleMap(on = !Dn.bigMap) {
    if (!Dn.D) return;
    Dn.bigMap = on;
    if (on) Dn.stopAuto();
    Dn.mini.classList.toggle('big', on);
    document.getElementById('map-legend').classList.toggle('on', on);
  }
  function onMiniClick(e) {
    if (!Dn.D) return;
    if (!Dn.bigMap) { toggleMap(true); return; }
    const r = Dn.mini.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / r.width * Dn.D.w), y = Math.floor((e.clientY - r.top) / r.height * Dn.D.h);
    toggleMap(false);
    const p = Dn.P();
    if (Dn.inb(x, y) && Dn.D.explored[Dn.idx(x, y)] && Dn.floorAt(x, y) && !(x === p.x && y === p.y) && !Dn.busy()) Dn.startAuto('travel', { x, y });
  }
  function drawMini() {
    const S = Dn.bigMap ? 9 : 3;
    const mw = Dn.D.w * S, mh = Dn.D.h * S, k = Math.min(6, Math.max(1, Math.ceil(Dn.mini.clientWidth * (window.devicePixelRatio || 1) / mw - 0.01)));   // k: 화면 해상도에 맞춘 배율
    if (Dn.mini.width !== mw * k || Dn.mini.height !== mh * k) { Dn.mini.width = mw * k; Dn.mini.height = mh * k; }
    Dn.mctx.setTransform(k, 0, 0, k, 0, 0);
    Dn.mctx.clearRect(0, 0, mw, mh);
    if (Dn.bigMap) { Dn.mctx.fillStyle = '#1a1a1c'; Dn.mctx.fillRect(0, 0, mw, mh); }
    // 가 본 바닥 둘레의 벽을 어둡게 칠하고, 바닥과 벽 사이에 밝은 선을 그어 길 모양이 잘 보이게 한다
    const seenFloor = (x, y) => Dn.inb(x, y) && (Dn.D.explored[Dn.idx(x, y)] || Dn.D.layout) && Dn.openAt(x, y);   // 웅덩이도 길처럼 (색만 다르게)
    Dn.mctx.fillStyle = Dn.bigMap ? '#2c2b2f' : 'rgba(20,20,22,0.75)';
    for (let y = 0; y < Dn.D.h; y++) for (let x = 0; x < Dn.D.w; x++) {
      if (Dn.openAt(x, y)) continue;
      let near = false; for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (seenFloor(x + dx, y + dy)) { near = true; break; }
      if (near) Dn.mctx.fillRect(x * S, y * S, S, S);
    }
    Dn.mctx.fillStyle = Dn.bigMap ? '#6b6a70' : 'rgba(150,147,140,0.6)';
    for (let y = 0; y < Dn.D.h; y++) for (let x = 0; x < Dn.D.w; x++) if (seenFloor(x, y)) { const lq = Dn.liquidAt(x, y); Dn.mctx.fillStyle = lq === 3 ? 'rgba(255,120,60,0.85)' : lq === 2 ? 'rgba(60,140,255,0.9)' : Dn.bigMap ? '#6b6a70' : 'rgba(150,147,140,0.6)'; Dn.mctx.fillRect(x * S, y * S, S, S); }
    Dn.mctx.fillStyle = Dn.bigMap ? '#f5f2ea' : 'rgba(245,242,234,0.95)';
    const L = Dn.bigMap ? 2 : 1;
    for (let y = 0; y < Dn.D.h; y++) for (let x = 0; x < Dn.D.w; x++) {
      if (!seenFloor(x, y)) continue;
      if (!Dn.openAt(x, y - 1)) Dn.mctx.fillRect(x * S, y * S, S, L);
      if (!Dn.openAt(x, y + 1)) Dn.mctx.fillRect(x * S, y * S + S - L, S, L);
      if (!Dn.openAt(x - 1, y)) Dn.mctx.fillRect(x * S, y * S, L, S);
      if (!Dn.openAt(x + 1, y)) Dn.mctx.fillRect(x * S + S - L, y * S, L, S);
    }
    const s = Dn.D.stairs;
    if (!Dn.D.stairsHidden && Dn.D.explored[Dn.idx(s.x, s.y)]) { Dn.mctx.fillStyle = '#fff'; Dn.mctx.fillRect(s.x * S - 1, s.y * S - 1, S + 2, S + 2); Dn.mctx.fillStyle = '#39f'; Dn.mctx.fillRect(s.x * S, s.y * S, S, S); }
    const team = [Dn.P(), ...Dn.allies()], pa = { frisk: team.some(m => abilityOf(m).frisk), forewarn: team.some(m => abilityOf(m).forewarn) };   // 통찰·예지몽: 탐험대 누구든
    if (heldOf(Dn.P()).xray || Dn.D.radar) { pa.frisk = true; pa.forewarn = true; }
    for (const it of Dn.D.items) if (Dn.D.explored[Dn.idx(it.x, it.y)] || pa.frisk) { Dn.mctx.fillStyle = it.id === 'quest' ? '#f0f' : it.money ? '#fc3' : '#3fc'; Dn.mctx.fillRect(it.x * S, it.y * S, S, S); }
    for (const tr of Dn.D.traps) if (tr.seen) { Dn.mctx.fillStyle = tr.kind === 'reset' ? '#5f5' : '#f80'; Dn.mctx.fillRect(tr.x * S, tr.y * S, S, S); }
    for (const m of Dn.D.mons) if (Dn.seen(m) || (pa.forewarn && !m.npc)) { Dn.mctx.fillStyle = m.npc ? '#ff0' : m.ally ? '#6cf' : '#f44'; Dn.mctx.fillRect(m.x * S - 0.5, m.y * S - 0.5, S + 1, S + 1); }
    const p = Dn.P(); Dn.mctx.fillStyle = '#ff0'; Dn.mctx.fillRect(p.x * S - 1, p.y * S - 1, S + 2, S + 2);
    if (Dn.bigMap) { Dn.mctx.strokeStyle = '#000'; Dn.mctx.lineWidth = 2; Dn.mctx.strokeRect(p.x * S - 1, p.y * S - 1, S + 2, S + 2); }
  }

  // 턴이 정해진 효과 (상태 창에 아이콘과 남은 턴으로): 리플렉터·빛의장막은 좋은 것, 도발·하품·씨뿌리기는 나쁜 것
  const timedEffects = c => [c.reflectT && ['🛡', L('리플렉터', 'Reflect'), c.reflectT, 'good'], c.screenT && ['✨', L('빛의장막', 'Light Screen'), c.screenT, 'good'],
    c.tauntT && ['💢', L('도발', 'Taunt'), c.tauntT, 'bad'], c.yawnT && ['🥱', L('하품', 'Yawn'), c.yawnT, 'bad'], c.seeded && ['🌱', L('씨뿌리기', 'Leech Seed'), c.seeded.t, 'bad'],
    c.counterT && ['↩', L('반격', 'Counter'), c.counterT, 'good'], c.vitalT && ['🤼', L('받아던지기', 'Vital Throw'), c.vitalT, 'good'], c.rageT && ['😡', L('분노', 'Enraged'), c.rageT, 'good'], c.bide && ['⏳', L('참기', 'Bide'), c.bide.left, 'good'],
    c.noSleep && ['👁', L('잠들지 않음', 'Sleepless'), null, 'good']].filter(Boolean);   // 남은 턴이 null: 이 층이 끝날 때까지
  const effKey = c => timedEffects(c).map(e => e[0] + e[2]).join('');
  function updateHud(t) {
    const p = Dn.P(), dg = Dn.D.dg;
    const php = Dn.shownHp(p, t), ahp = a => (a.fainted ? 0 : Dn.shownHp(a, t));
    const pt = (Dn.run.party || []).map(a => `${a.sp}:${a.lv}:${a.exp}:${ahp(a)}:${a.maxhp}:${a.fainted ? 1 : 0}:${a.status}:${a.fainted ? '' : effKey(a)}`).join(',');
    const hud = `${pt}|${p.held}|${weatherRaw()}|${Dn.D.terrain}${Dn.D.terrainT}|${dg.n}|${Dn.run.floor}${Dn.run.rest}|${p.lv}|${php}|${p.maxhp}|${Math.ceil(p.belly)}|${Game.save.money}|${Dn.run.money}|${p.status}|${p.exp}|${JSON.stringify(p.stages)}|${effKey(p)}|${EX.view.gimmick.key(Dn.run, Dn.teamNow())}`;
    if (hud !== Dn.hudCache) {
      Dn.hudCache = hud;
      const hpPct = php / p.maxhp * 100;
      // 위험 신호 (v0.100): HP DANGER_HP 이하·배고픔 0이면 HUD 칸과 던전 화면 UI 상자들의 테두리가 빨갛게 깜빡인다 (설정에서 끌 수 있다)
      const blink = !Game.save.settings.noDangerBlink, lowHp = blink && php > 0 && hpPct <= Dn.DANGER_HP * 100, starving = blink && p.belly <= 0;
      document.getElementById('dungeon-screen').classList.toggle('danger', lowHp || starving);
      const need = Dn.expNeed(p.sp, p.lv + 1) - Dn.expNeed(p.sp, p.lv), have = p.exp - Dn.expNeed(p.sp, p.lv);
      // 랭크 변화: 넓은 화면은 이름 그대로, 휴대폰은 줄임말 (css .sl / .ss)
      const effs = timedEffects(p).map(([i, n, tl, k]) => `<span class="eff ${k}" title="${tl == null ? L(`${n}: 이 층에서`, `${n}: this floor`) : L(`${n} ${tl}턴 남음`, `${n}: ${tl} turns left`)}">${i}${n}${tl == null ? '' : ' ' + tl}</span>`).join(' ');
      const stg = Object.entries(p.stages).filter(([, v]) => v).map(([k, v]) => `<span class="${v > 0 ? 'up' : 'down'}" title="${STAT_NAMES[k]}"><i class="sl">${STAT_NAMES[k]}</i><i class="ss">${STAT_SHORT[k]}</i>${v > 0 ? '+' : ''}${v}</span>`).join(' ');
      document.getElementById('hud').innerHTML = `
        <span class="floor">${Dn.run.hard ? '☠ ' : ''}${esc(dg.n)} <b>${EX.view.floors.label(Dn.run)}</b>${weatherRaw() ? ` <span class="wx" title="${esc(WEATHERS[weatherRaw()].d)}">${WEATHERS[weatherRaw()].icon} ${WEATHERS[weatherRaw()].n}</span>` : ''}${Dn.D.terrain ? ` <span class="wx" title="${esc(TERRAINS[Dn.D.terrain].d)}">${TERRAINS[Dn.D.terrain].icon} ${TERRAINS[Dn.D.terrain].n} <small>${Dn.D.terrainT}</small></span>` : ''}${dg.mode === 'rogue' ? ` <i class="rogue">${L('로그라이크', 'Roguelike')}</i>` : ''}</span>
        <span class="lvl">Lv <b>${p.lv}</b> <span class="exp" title="${L('다음 레벨까지 경험치', 'EXP to next level')}"><span class="bar small"><i style="width:${p.lv >= Dn.lvCap() ? 100 : clamp(have / need * 100, 0, 100)}%;background:#59b7f0"></i></span></span></span>
        <span class="hpwrap${lowHp ? ' danger' : ''}">HP <b>${php}</b>/${p.maxhp}<span class="bar"><i style="width:${hpPct}%;background:${hpPct > 50 ? '#4de36b' : hpPct > 20 ? '#f5d142' : '#f55'}"></i></span></span>
        <span class="belly${starving ? ' danger' : ''}">${L('배', 'Belly')} <b class="${p.belly <= 20 ? 'warn' : ''}">${Math.ceil(p.belly)}</b>/100</span>
        ${p.held ? `<span class="held" title="${esc(ITEMS[p.held].d)}">${ITEMS[p.held].icon} ${esc(ITEMS[p.held].n)}${sigTag(p.held)}</span>` : ''}
        ${EX.view.gimmick.hud(Dn.run, Dn.teamNow(), Dn.nm)}
        ${p.status || stg ? `<span class="stgs">${p.status ? `<span class="st">${STATUS_NAMES[p.status]}</span> ` : ''}${stg ? `<span class="sgrid">${stg}</span>` : ''}</span>` : ''}
        ${effs ? `<span class="effs">${effs}</span>` : ''}
        ${(Dn.run.party || []).length ? `<span class="party">${Dn.run.party.map(a => { const pc = ahp(a) / a.maxhp * 100, x0 = Dn.expNeed(a.sp, a.lv), xp = a.lv >= Dn.lvCap() ? 100 : clamp(((a.exp || 0) - x0) / (Dn.expNeed(a.sp, a.lv + 1) - x0) * 100, 0, 100); return `<span class="pm${a.fainted ? ' out' : ''}" title="${esc(Dn.nm(a))} Lv${a.lv} HP ${ahp(a)}/${a.maxhp}${a.status ? ' · ' + STATUS_NAMES[a.status] : ''}"><span class="pmn">${esc(Dn.nm(a))}</span>${a.fainted ? '' : timedEffects(a).map(([i, n, tl]) => `<i class="peff" title="${n} ${tl}${L('턴', ' turns')}">${i}</i>`).join('')} <span class="pbars"><span class="bar small"><i style="width:${pc}%;background:${pc > 50 ? '#4de36b' : pc > 20 ? '#f5d142' : '#f55'}"></i></span><span class="bar small xp" title="${L('다음 레벨까지 경험치', 'EXP to next level')}"><i style="width:${xp}%"></i></span></span></span>`; }).join('')}</span>` : ''}
        <span class="money" title="${L('쓰러지면 이번 탐험에서 주운 돈(괄호 안)을 잃습니다', 'If you faint, you lose the money found this run (in brackets)')}">₽ <b>${Game.save.money}</b>${Dn.run.money ? ` <span class="run-money">(${L('이번 탐험', 'this run')} +${Dn.run.money})</span>` : ''}</span>`;
    }
    EX.view.gimmick.button(document.querySelector('#actions [data-k=gimmick]'), Dn.run, Dn.teamNow());
    const mv = p.moves.map(m => m.id + ':' + m.pp + ':' + m.max).join(',') + (p.gim ? p.gim.id : '');
    if (mv !== Dn.moveCache) {
      Dn.moveCache = mv;
      document.getElementById('moves').innerHTML = p.moves.map((m, i) => {
        const d = p.gim ? Dn.liveMove(p, m.id) : DATA.moves[m.id];
        return `<button class="mv${m.pp <= 0 ? ' empty' : ''}${Dn.moveOff(Dn.P(), m.id) ? ' auto-off' : ''}" data-slot="${i}" style="--tc:${TYPE_COLORS[d.t - 1]}" title="${esc(d.n)} (${typeName(d.t)} · ${MOVE_CLS[d.c]}${powText(d) ? L(' · 위력 ', ' · Pow ') + powText(d) : ''})${d.max && d.max.sp ? ` ${esc(EX.view.gmax.text(d.max))}` : ''}">
          <span class="k">${i + 1}</span><span class="n">${esc(d.n)}${masteryLevel(p.mon, m.id) ? `<i class="mastery">★${masteryLevel(p.mon, m.id)}</i>` : ''}</span><span class="p">${m.pp}/${m.max}</span><span class="info" data-move="${m.id}" data-pp="${m.pp}" data-max="${m.max}" data-mon="${p.mon || ''}" title="${L('기술 정보', 'Move info')}">?</span></button>`;
      }).join('');
    }
    const qid = Game.save.settings.quickItem, qn = qid ? Dn.run.bag.filter(b => b.id === qid).reduce((s, b) => s + b.n, 0) + (p.held === qid ? 1 : 0) : 0;
    const qk = (qid || '') + ':' + qn + ':' + (p.held === qid);
    if (qk !== Dn.quickCache) {
      Dn.quickCache = qk;
      const qb = document.querySelector('#actions [data-k=quick]');
      if (qb) { qb.innerHTML = qid && ITEMS[qid] ? `${ITEMS[qid].icon}×${qn} <kbd>T</kbd>` : L('빠른사용 <kbd>T</kbd>', 'Quick use <kbd>T</kbd>'); qb.title = qid && ITEMS[qid] ? L(`${ITEMS[qid].n} 바로 ${Dn.quickVerb(qid)} (T)`, `${ITEMS[qid].n}: ${Dn.quickVerb(qid)} (T)`) : L('가방에서 아이템을 골라 "빠른 사용"으로 등록하세요', 'Pick an item in the bag and set it as "Quick use"'); qb.classList.toggle('empty', !!qid && !qn); }
    }
    const shown = Dn.LOG.filter(l => l.at <= t).slice(-5);
    const lg = shown.map(l => l.text + (l.cls || '')).join('\n') + shown.length;
    if (lg !== Dn.logCache) {
      Dn.logCache = lg;
      const el = document.getElementById('log');
      el.innerHTML = shown.map(l => `<div${l.cls ? ` class="${l.cls}"` : ''}>${esc(l.text)}</div>`).join('');
      // 긴 메시지가 줄바꿈되어 넘치면 위쪽(오래된) 줄을 통째로 뺀다 (반쯤 잘린 줄이 보이지 않게)
      const cs = getComputedStyle(el), avail = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      while (el.children.length > 1 && [...el.children].reduce((h, c) => h + c.offsetHeight, 0) > avail + 1) el.firstElementChild.remove();
    }
    updateFace(t);
    const WD = windOf(Dn.D.dg), wl = Dn.run.turnsOnFloor >= WD.warn[0] ? WD.warn.filter(w => Dn.run.turnsOnFloor >= w).length : 0;
    const wind = document.getElementById('wind-ind');
    const wtxt = wl ? L(['', '🌬 바람', '🌬🌬 강한 바람', '🌬🌬🌬 거센 바람'], ['', '🌬 Wind', '🌬🌬 Strong wind', '🌬🌬🌬 Fierce wind'])[wl] : '';
    if (wind.textContent !== wtxt) { wind.textContent = wtxt; wind.className = 'wl' + wl; }
    document.getElementById('auto-ind').textContent = Dn.D.auto ? (L({ explore: '자동 탐색 중…', travel: '이동 중…', rest: '휴식 중…', fight: '' }, { explore: 'Auto-exploring…', travel: 'Moving…', rest: 'Resting…', fight: '' })[Dn.D.auto.kind]) : '';
  }

  Dn.bannerTimer = 0;

  Object.assign(Dn, { toggleMap, onMiniClick, drawMini, timedEffects, updateHud });
})(EX.dungeon);
