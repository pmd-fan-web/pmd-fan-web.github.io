// 던전: 함께 쓰는 상태(층 D, 탐험 run, 시계 T)와 자리·이름·편·기록
'use strict';

(Dn => {
  Dn.D = null;       // 현재 층
  Dn.run = null;     // 현재 탐험
  const T = { base: 0, cursor: 0, moveEnd: 0, busyUntil: 0 };
  const LOG = [];

  const now = () => performance.now();
  const spd = () => (Game.save.settings.fast ? 0.55 : 1);
  const busy = () => now() < T.busyUntil;
  const P = () => Dn.D.player;
  const idx = (x, y) => y * Dn.D.w + x;
  const inb = (x, y) => x >= 0 && y >= 0 && x < Dn.D.w && y < Dn.D.h;
  const floorAt = (x, y) => inb(x, y) && Dn.D.tiles[idx(x, y)] === 1;
  // 물·용암 (v0.100): openAt = 벽이 아님 (기술·시야·던지기는 웅덩이를 지나간다), passable = 이 포켓몬이 설 수 있는 칸
  const openAt = (x, y) => inb(x, y) && Dn.D.tiles[idx(x, y)] !== 0;
  const liquidAt = (x, y) => (inb(x, y) && LIQUIDS[Dn.D.tiles[idx(x, y)]] ? Dn.D.tiles[idx(x, y)] : 0);
  const passable = (c, x, y) => floorAt(x, y) || (!!liquidAt(x, y) && canCross(c, liquidAt(x, y)));
  // 탐험대원의 개체 기록 (js/systems/roster.js). 오늘의 도전처럼 데리고 있지 않은 포켓몬이면 null
  const monOf = c => EX.systems.roster.find(Game.save, c && c.mon);
  // 탐험대(리더·동료)는 별명이 있으면 별명으로 (변신·일루전으로 겉모습이 바뀐 동안은 그 포켓몬 이름. 메가스톤처럼 늘 그 모습이면 별명 그대로)
  const nickOf = c => (c && (c.player || c.ally) && (!c.fsp || (!c.tf && c.fsp === alwaysForm(c))) && monOf(c)?.nick) || '';
  const nm = c => (c.outlaw ? L('수배범 ', 'Outlaw ') : '') + (nickOf(c) || spName(looksOf(c)));

  // cls: 로그 색 구분 (super 효과가 굉장함 / weak 효과가 별로)
  function log(text, at, cls) {
    LOG.push({ text, at: at ?? Math.max(T.cursor, now()), cls });
    if (LOG.length > 300) LOG.shift();
  }
  const teamAll = () => [P(), ...allies()];
  // ── 배틀 기믹 (표: js/data/gimmicks.js, 공통 틀: js/systems/gimmicks.js). 던전이 기믹에게 내주는 일 ──
  const GM = EX.systems.gimmicks, BD = EX.rules.body;
  const everyone = () => [P(), ...Dn.D.mons].filter(m => m.hp > 0);
  // 레벨 한계: 끝없는 던전에서만 없다 (ENDLESS_MAX_LEVEL)
  const lvCap = () => (Dn.D && Dn.D.dg && Dn.D.dg.endless ? ENDLESS_MAX_LEVEL : MAX_LEVEL);
  const seen = c => (c.big ? BD.tiles(c).some(([x, y]) => Dn.D.visible[idx(x, y)] === 1) : Dn.D.visible[idx(c.x, c.y)] === 1);
  const hostilesVisible = () => Dn.D.mons.filter(m => !m.npc && !m.ally && seen(m));

  // ───────────────────────── 조회 ─────────────────────────
  function creatureAt(x, y) {
    if (Dn.D.player && Dn.D.player.hp > 0 && BD.covers(Dn.D.player, x, y)) return Dn.D.player;
    return Dn.D.mons.find(m => BD.covers(m, x, y));
  }
  const itemAt = (x, y) => Dn.D.items.find(i => i.x === x && i.y === y);
  function diagOK(x, y, dx, dy) { return !(dx && dy) || (openAt(x + dx, y) && openAt(x, y + dy)); }
  // 붙어 있고, 벽 모서리에 막히지 않았다 (a 에서 b 로 손이 닿는다)
  function touching(a, b) { const [dx, dy] = BD.vec(a, b), n = BD.near(a, b); return Math.max(Math.abs(dx), Math.abs(dy)) === 1 && diagOK(n.x, n.y, dx, dy); }
  // 계단 위에 있다 (큰 포켓몬은 몸의 어느 칸이든)
  const onStairs = p => BD.covers(p, Dn.D.stairs.x, Dn.D.stairs.y);
  // 편: 플레이어와 동료(ally)가 한 편, 나머지 적이 한 편
  const party = c => !!(c && (c.player || c.ally));
  const hostileTo = (a, b) => !!b && !b.npc && b !== a && party(a) !== party(b);
  const allies = () => Dn.D.mons.filter(m => m.ally && m.hp > 0);

  // BFS: 목표를 만족하는 가장 가까운 칸과 그 첫 걸음
  // 첫 걸음 순서: 기본은 DIRS 순서. straight: 길이가 같은 길이 여럿이면 지금 보는 방향 → 곧은 방향 → 대각선 순으로 고른다
  // (자동 탐색이 두 칸 너비 복도에서 대각선으로 지그재그 걷지 않게)
  const DIR_ORDER = [0, 1, 2, 3, 4, 5, 6, 7];
  const straightOrder = dir => [...new Set([...(dir % 2 === 0 ? [dir] : []), 0, 2, 4, 6, 1, 3, 5, 7])];

  // ───────────────────────── 연출 스케줄 ─────────────────────────
  function beginTurn() {
    const n = now();
    T.base = Math.max(n, T.busyUntil); T.cursor = T.base; T.moveEnd = T.base;
  }
  function endTurnTiming() { T.busyUntil = Math.max(T.cursor, T.moveEnd); }
  function schedMove(c, fx, fy) {
    const dur = (Dn.D.auto ? 70 : 125) * spd();
    c.tween = { fx, fy, start: T.base, dur };
    if (seen(c) || c.player) T.moveEnd = Math.max(T.moveEnd, T.base + dur);
  }
  function schedAction(c, name, dur) {
    const visible = c.player || seen(c);
    const start = Math.max(T.cursor, T.moveEnd);
    c.act = { name, start, dur };
    if (visible) T.cursor = start + dur;
    return start;
  }
  // 주변 기술의 범위: c 둘레 r칸 안에서 닿는 칸들 [x, y, 거리] (이펙트용)
  function areaTiles(c, r) {
    const out = [];
    const R = r + BD.r(c);
    for (let y = c.y - R; y <= c.y + R; y++) for (let x = c.x - R; x <= c.x + R; x++) if (!BD.covers(c, x, y) && BD.around(...BD.vec(c, { x, y }), r) && openAt(x, y) && Dn.losBody(c, { x, y })) out.push([x, y, cheb(c, { x, y })]);
    return out;
  }
  function popup(c, text, color, at, size) { Dn.D.popups.push({ x: c.x, y: c.y, text, color, at, size }); }
  // 체력바는 데미지 숫자가 뜨는 순간에 맞춰 줄인다 (v0.93): HP는 계산할 때 바로 바뀌지만, 연출은 차례로 나오므로
  //  바뀐 시각(at)과 바뀌기 전 HP를 남겨 두고, 아직 그 시각이 안 됐으면 바뀌기 전 HP를 보여 준다
  function noteHp(c, at, before) { if (at > now()) (c.hpq = c.hpq || []).push({ at, before }); }
  function shownHp(c, t = now()) {
    const q = c.hpq; if (!q || !q.length) return c.hp;
    let first = null;
    for (let i = q.length - 1; i >= 0; i--) { if (q[i].at <= t) q.splice(i, 1); else if (!first || q[i].at < first.at) first = q[i]; }
    return first ? Math.max(0, first.before) : Math.max(0, c.hp);
  }

  const abLog = (c, text, at) => { if (c.player || seen(c)) log(`[${abilityName(c.ability)}] ${text}`, at); };
  // 벽 기술이 거는 효과: phys 리플렉터 / spec 빛의장막 / both 오로라베일 (둘 다)
  const screenKeys = R => (R.screen === 'both' ? ['reflectT', 'screenT'] : [R.screen === 'phys' ? 'reflectT' : 'screenT']);
  const confuse = (c, dir) => (c.status === 'cnf' && Math.random() < 0.5 ? rand(8) : dir);

  const cheb = (a, b) => BD.gap(a, b);   // 큰 포켓몬은 몸의 가장자리에서 잰다
  // 동료 작전 (탐험마다 '나를 따라와'로 시작, 던전 안에서 바꾼다)
  //   follow 나를 따라와: 리더 뒤에 줄지어 따라오고, 나나 동료 가까이 온 적을 가까운 것부터 처리한다
  //   free 각자 행동: 보이는 적을 각자 쫓아가 싸우고, 없으면 근처로 모인다
  //   wait 여기서 기다려: 그 자리에서 기다린다. 옆에 온 적에게만 반격한다
  //   attack 적을 공격해: 멀리 있는 적도 쫓아가 공격한다 (보스가 보이면 보스부터)
  //   passive 먼저 공격하지마: 리더가 공격한 적만 상대하고, 그 밖에는 따라오기만 한다
  const tactic = () => (Dn.run && Dn.run.tactic) || 'follow';
  // 동료별 작전 (v1.02): run.tactics[개체 id]가 있으면 그것, 없으면 모두의 작전
  const tacticOf = a => (Dn.run && Dn.run.tactics && a && Dn.run.tactics[a.mon]) || tactic();
  // 똑똑한 적: 모든 하드모드와, 던전 표에 smartAI 가 있는 던전(끝없는 던전). 상성·면역을 따져 가장 효과적인 기술을 쓰고, HP가 낮은 탐험대를 노리고, 원거리 기술을 자주 쓴다
  const smartFoes = () => !!(Dn.run && (Dn.run.hard || (Dn.D && Dn.D.dg && Dn.D.dg.smartAI)));

  // ───────────────────────── 함정 / 몬스터 하우스 / 상점 ─────────────────────────
  const trapAt = (x, y) => Dn.D.traps.find(t => t.x === x && t.y === y);
  // 올라가는 계단을 쓰는 던전 (탑·산·하늘): 원작처럼
  const STAIRS_UP = new Set(['purity', 'sky', 'summit', 'burned', 'spiral', 'twofist', 'mega', 'coronet', 'frost', 'volcano', 'skyplain', 'canyon', 'magma']);
  const goWord = () => (Dn.D && STAIRS_UP.has(Dn.D.dg.id) ? L('올라', 'up') : L('내려', 'down'));   // 계단 창: 탑·산은 '올라간다'
  const liveAllies = () => (Dn.run.party || []).filter(a => !a.fainted && Dn.D.mons.includes(a));
  // 팀에 자리가 있다 (리더까지 넷). 쓰러진 동료의 자리는 빈 자리다
  const teamRoom = () => liveAllies().length < Game.partyMax;
  const downAllies = () => (teamRoom() ? (Dn.run.party || []).filter(a => a.fainted) : []);   // 되살릴 수 있는 동료

  // 이 탐험에서 그 레벨이 되는 데 필요한 경험치: 로그라이크는 늘리지 않은 표
  const expNeed = (sp, lv) => expFor(sp, lv, Dn.run.mode === 'rogue');

  Object.assign(Dn, {
    expNeed, T, LOG, now, spd, busy, P, idx, inb, floorAt, openAt, liquidAt, passable, monOf, nm, log, teamAll, GM, BD, everyone, lvCap, seen, hostilesVisible, creatureAt, itemAt, diagOK,
    touching, onStairs, party, hostileTo, allies, DIR_ORDER, straightOrder, beginTurn, endTurnTiming, schedMove, schedAction, areaTiles, popup, noteHp, shownHp, abLog, screenKeys,
    confuse, cheb, tactic, tacticOf, smartFoes, trapAt, STAIRS_UP, goWord, liveAllies, downAllies, teamRoom,
  });
  // 리더가 잠깐 짓는 표정: 값만 적는다. 그리는 것은 화면(view/dungeon/hud.js)
  Dn.faceTemp = null;
  function setFace(emotion, ms) { Dn.faceTemp = { emotion, until: now() + ms }; }
  // 화면에 알리기: 진행은 일어난 일만 말하고(tell), 그리거나 묻는 일은 화면 쪽(view/dungeon)이 듣고(hear) 한다
  //   map 지도의 칸이 바뀌었다 · party 함께 있는 동료가 바뀌었다 · floor 층에 들어섰다(이름) · fainted 리더가 쓰러졌다
  //   boss 보스가 나타났다 · sketch 스케치할 기술을 고를 차례 · learn 기술 칸이 찼다 · missionDone 임무를 끝냈다 · stairs 계단에 섰다
  //   keeper 가게 주인에게 말을 걸었다 · wares 진열품 위에 섰다 · missions 임무 대상이 있는 층에 들어섰다(임무들)
  const heard = {};
  const hear = (what, fn) => { heard[what] = fn; };
  const tell = (what, ...a) => { if (heard[what]) heard[what](...a); };
  Object.assign(Dn, { setFace, hear, tell });
})(EX.dungeon);
