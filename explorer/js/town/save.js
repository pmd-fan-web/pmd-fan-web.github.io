// 거점: 세이브 (만들기·저장·불러오기·옮기기·백업)와 함께 쓰는 상태
'use strict';

(Tw => {
  Tw.save = null;
  Tw.tab = 'explore';   // 마을의 어느 자리를 보고 있는가 (표는 view/town/places.js)
  Tw.subs = {};         // 자리마다 마지막에 보던 안의 탭 (없으면 첫 탭)
  // 자리를 연다. sub 를 주지 않으면 그 자리에서 마지막에 보던 탭, 이미 열린 자리면 첫 탭. 그리기는 renderTown
  function goTo(id, sub) { if (sub || id === Tw.tab) Tw.subs[id] = sub || null; Tw.tab = id; }
  const goHome = () => goTo('explore', 'goal');

  // ───────────────────────── 저장 ─────────────────────────
  // partnerSp: 파트너의 종 (없으면 파트너 없이, 테스트용)
  function newSave(sp, partnerSp) {
    const s = {
      v: SAVE_SCHEMA, gameVersion: GAME_VERSION, money: EX.data.balance.start.money, day: 1, current: null, starter: sp, roster: {}, monSeq: 0,
      bag: EX.data.balance.start.kit.map(([id, n]) => ({ id, n })),   // 처음 탐험용 던질 것 (v0.91)
      storage: {}, cleared: {}, best: {},
      missions: { board: [], accepted: [] }, shop: [], shopTm: [], run: null,
      settings: { fast: false, autoDescend: false }, bagMax: BAG_BASE, storageMax: STORAGE_BASE, storageV44: true,
      intro: true,   // 첫 시작 안내를 아직 보지 않았다 (view/town/intro.js)
    };
    s.current = s.hero = Roster.add(s, Roster.make(sp, START_LEVEL)).id;
    s.talentSeed = EX.systems.talents.newSeed();
    s.quests = EX.systems.quests.blank();
    if (partnerSp) Partner.join(s, partnerSp, START_LEVEL);
    return s;
  }
  // 동료는 개체 id 로 가리킨다 (js/systems/roster.js). 이 파일에서 id 는 개체, sp 는 종
  const Partner = EX.systems.partner;   // 주인공과 파트너 (js/systems/partner.js)
  const Roster = EX.systems.roster, mon = id => Roster.find(Tw.save, id), spOf = id => mon(id)?.sp;
  // 저장된 특성이 그 포켓몬의 것이 아니면 기본 특성으로
  // ── 동료: 영입한 포켓몬 중 최대 PARTY_MAX마리를 데리고 일반·테마 던전에 간다 (각자 레벨) ──
  const PARTY_MAX = 3;
  // 별명 (v0.100): 영입한 포켓몬마다 이름을 붙일 수 있다 (개체의 nick, 진화해도 그대로). 없으면 포켓몬 이름
  const NICK_MAX = 10;
  const monName = id => mon(id)?.nick || spName(spOf(id));
  const partyList = () => Partner.party(Tw.save, PARTY_MAX);
  function makePartner(id) {
    const ch = mon(id), sp = ch.sp;
    const a = makeCreature(sp, ch.lv, { ally: true, mon: id, exp: ch.exp, moves: ch.moves.length ? ch.moves : undefined, ability: entryAbility(sp, ch), boost: ch.boost });
    EX.systems.holding.copy(a, ch); a.shiny = !!ch.shiny; a.tms = (ch.tms || []).slice(); a.selForm = ch.form || undefined;
    return a;
  }
  // 끝없는 던전 (v1.05): 20층 보스마다 동료 목록 순서대로 한 명씩, 리더와 같은 레벨로 합류 (기술은 그 레벨에 맞게, 지닌 물건은 그대로)
  function endlessAlly(r) {
    const have = new Set([r.p.mon, ...(r.party || []).map(a => a.mon)]);
    const id = partyList().find(x => !have.has(x)); if (!id) return null;
    const ch = mon(id), sp = ch.sp, lv = r.p.lv;
    const a = makeCreature(sp, lv, { ally: true, mon: id, ability: entryAbility(sp, ch) }); a.exp = expFor(sp, lv, true);
    EX.systems.holding.copy(a, ch); a.shiny = !!ch.shiny; a.tms = []; a.selForm = ch.form || undefined;
    a.boost = ch.boost || null; a.scaleBoost = true; recalc(a); wearForm(a); a.hp = a.maxhp;
    if (a.held && r.startBag) r.startBag.push({ id: a.held, n: EX.systems.holding.count(a) });   // 들고 온 것에 넣는다: 가방으로 옮긴 채 쓰러져도 창고로 돌아온다
    return a;
  }
  // 동료의 진행(레벨·경험치·기술)을 캐릭터 기록에 남긴다. 던전에서 바꾼 지닌 물건도 남는다
  function saveParty(r) {
    if (r.mode !== 'normal') {   // 끝없는 던전에서 합류한 동료: 지닌 물건만 남긴다 (가방으로 뺀 물건이 마을에도 남아 복사되지 않게)
      for (const a of r.party || []) { const ch = mon(a.mon); if (ch) EX.systems.holding.copy(ch, a); }
      return;
    }
    for (const a of r.party || []) Roster.keep(Tw.save, a, false);
  }
  const entryAbility = (sp, ch) => (ch && DATA.species[sp].ab.some(a => a[0] === ch.ability) ? ch.ability : defaultAbility(sp));
  Tw.newerSave = null;   // 세이브가 이 화면보다 새 버전에서 저장됐으면 그 버전 (덮어쓰지 않는다)
  Tw.lastBody = null;   // 저장 시각을 뺀 세이브 내용 (내용이 바뀌었을 때만 저장 시각을 갱신한다)
  const bodyOf = s => JSON.stringify({ ...s, savedAt: 0, playSec: 0 });   // 플레이 시간만 늘어난 것은 '바뀜'으로 치지 않는다 (클라우드 저장을 아끼려고)
  // 세이브를 통째로 바꾸고 새로고침하는 중 (불러오기·백업 복원·초기화): 새로고침하면서 창이 숨겨질 때
  // 지금 메모리의 옛 세이브를 다시 저장하면 바꾼 세이브가 덮여 버린다 (v0.78 전까지 불러오기·초기화가 안 되던 원인)
  Tw.leaving = false;
  function reloadAfterReplace() { Tw.leaving = true; clearTimeout(Tw.upTimer); location.reload(); }
  // ── 창이 여러 개 (v1.09): 같은 브라우저에 게임 창(탭)이 둘 이상 열려 있으면, 다른 창이 더 나중에 저장한 순간 이 창은 멈춘다 ──
  //  예전에는 구조 요청 때 열어 둔 옛 창이 구조 소식에 반응해 자기 옛 세이브를 저장하면서, 다른 창에서 한 진행을 통째로 덮었다
  //  저장할 때마다 이 창의 표시(STAMP_KEY: 창 번호:횟수:저장 시각)를 남기고, 저장 직전에 남의 표시로 바뀌었으면 저장 시각을 견준다
  //  남이 내 세이브보다 더 나중 내용을 저장했을 때만 멈춘다. 새로고침할 때 닫히는 이전 페이지가 새 페이지가 열린 뒤에
  //  마지막 저장을 하는 경우가 있는데 (v1.09 문제: 혼자 열린 창이 멈춤), 그건 내용이 같아서 저장 시각이 같다
  const STAMP_KEY = 'pmdex_save_stamp', WIN_ID = Math.random().toString(36).slice(2, 8);
  Tw.staleWin = false; let myStamp = '', stampNo = 0;
  const readStamp = () => { try { return localStorage.getItem(STAMP_KEY) || ''; } catch (e) { return ''; } };
  const writeStamp = () => { myStamp = WIN_ID + ':' + (++stampNo) + ':' + ((Tw.save && Tw.save.savedAt) || 0); try { localStorage.setItem(STAMP_KEY, myStamp); } catch (e) { myStamp = readStamp(); } };   // 못 썼으면 (저장 공간 부족) 남아 있는 표시를 내 것으로 (혼자인데 멈추지 않게)
  // 남의 표시를 봤을 때: 저장 시각이 같으면 (같은 내용) 그 표시를 받아들이고, 다르면 멈춘다
  //  더 나중이면 그쪽이 진행한 것, 더 옛것이면 그쪽에서 세이브를 불러오기·백업 복원한 것이라 어느 쪽이든 이 창이 덮으면 안 된다
  //  저장 시각이 없는 표시(v1.09)는 받아들인다
  function seeStamp(st) {
    if (Tw.staleWin || st === myStamp) return;
    const parts = String(st).split(':');
    if (parts.length >= 3 && +parts[2] !== ((Tw.save && Tw.save.savedAt) || 0)) markStale(); else myStamp = st;
  }
  function isStale() { seeStamp(readStamp()); return Tw.staleWin; }
  function markStale() {
    if (Tw.staleWin) return;
    Tw.staleWin = true;
    clearTimeout(Tw.upTimer); Tw.upTimer = null;
    if (Tw.sosWatch) { Tw.sosWatch(); Tw.sosWatch = null; Tw.sosWatchId = null; }
    Tw.tell('stale');
  }
  window.addEventListener('storage', e => { if (e.key === STAMP_KEY) seeStamp(e.newValue || ''); else if (e.key === SAVE_KEY && e.newValue === null && Tw.save) markStale(); });   // 다른 창에서 세이브를 지움 (초기화)
  function persist() {
    if (Tw.newerSave || Tw.leaving || !Tw.save || isStale()) return;
    EX.systems.floorGot.sync(Tw.save, Dungeon.run);
    const body = bodyOf(Tw.save);
    if (body !== Tw.lastBody) { Tw.save.savedAt = Date.now(); Tw.lastBody = body; }
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(Tw.save)); } catch (e) { /* 저장 불가 환경 */ }
    writeStamp();
    Tw.scheduleUpload();
  }
  function load() {
    myStamp = readStamp();
    try { const s = localStorage.getItem(SAVE_KEY); const v = s ? migrateSave(JSON.parse(s), s) : null; if (v) Tw.lastBody = bodyOf(v); return v; }
    catch (e) { return null; }
  }

  // ── 세이브 변환: 버전이 바뀌면 먼저 백업하고, 새 버전에 맞게 고친다 ──
  const BACKUP_KEY = 'pmdex_save_backups';
  const SAVE_SCHEMA = 14;
  // 세이브 구조가 바뀔 때 여기에 변환을 추가한다 (to: 바뀐 뒤 번호)
  const MIGRATIONS = [
    { to: 2, fn: s => { s.settings = s.settings || {}; } },
    { to: 3, fn: s => EX.systems.savemigrate.toIndividuals(s) },   // 종마다 한 마리 → 개체 목록
    { to: 4, fn: s => EX.systems.savemigrate.toQuests(s) },
    { to: 5, fn: s => EX.systems.savemigrate.hardRun(s) },
    { to: 6, fn: s => EX.systems.savemigrate.lateExp(s, 1, 6.5) },   // Lv55 부터 필요 경험치 6.5배
    { to: 7, fn: s => EX.systems.savemigrate.lateExp(s, 6.5, 2) },   // 6.5배 → 2배
    { to: 8, fn: s => EX.systems.savemigrate.lateExp(s, 2, 1) },   // 2배 → 1배
    { to: 9, fn: s => EX.systems.savemigrate.dropAreas(s) },   // 친구 에리어 없앰
    { to: 10, fn: s => EX.systems.savemigrate.tmShop(s) },   // 기술머신 상점을 따로
    { to: 11, fn: s => EX.systems.savemigrate.dropTickets(s) },   // 티켓 없앰
    // 12~14: 방치 던전(실험)이 쓰던 번호. 방치 던전은 브랜치 explorer-idle 에 떼어 두었다 (2026-12-27). 그때 저장한 세이브가 그대로 열리게 번호만 남긴다.
    // 세이브의 idle 칸과 동료의 방치 던전 표시는 읽지도 지우지도 않는다 (다시 넣을 때 이어 쓴다)
    { to: 12, fn: () => {} }, { to: 13, fn: () => {} }, { to: 14, fn: () => {} },
  ];
  function backups() { try { return JSON.parse(localStorage.getItem(BACKUP_KEY) || '[]'); } catch (e) { return []; } }
  function backupSave(raw, ver) {
    const list = backups().filter(b => b.data !== raw);
    list.unshift({ ver, at: new Date().toISOString(), data: raw });
    try { localStorage.setItem(BACKUP_KEY, JSON.stringify(list.slice(0, 3))); } catch (e) { /* 공간 부족: 백업 생략 */ }
  }
  // 새 기능이 추가되며 생긴 항목들: 없으면 기본값
  function ensureDefaults(s) {
    s.settings = { fast: false, autoDescend: false, ...(s.settings || {}) };
    s.bag = s.bag || []; s.storage = s.storage || {}; s.cleared = s.cleared || {}; s.best = s.best || {};
    s.missions = s.missions || { board: [], accepted: [] }; s.missions.board = s.missions.board || []; s.missions.accepted = s.missions.accepted || [];
    s.shop = s.shop || []; s.shopTm = s.shopTm || []; s.day = s.day || 1; s.clears = s.clears || {};
    s.money = Math.max(0, Math.floor(+s.money || 0));   // 소수점이 된 돈은 내림 (v0.99: 단계 사이 칸 수의 확장 비용)
    s.bagMax = s.bagMax || Math.max(BAG_BASE, s.bag.length);
    // v0.44: 창고 기본 40 → 300칸. 확장한 단계는 그대로 이어진다 (예: 120칸 = 4단계 → 380칸)
    if (!s.storageV44) { if (s.storageMax > OLD_STORAGE_BASE) s.storageMax += STORAGE_BASE - OLD_STORAGE_BASE; s.storageV44 = true; }
    s.storageMax = Math.max(s.storageMax || 0, STORAGE_BASE, storageUsedOf(s.storage));
    for (const ch of Roster.all(s)) {
      if (!DATA.species[ch.sp]) { Roster.remove(s, ch.id); continue; }
      ch.lv = ch.lv || START_LEVEL; ch.exp = EX.systems.growth.fixExp(ch.sp, ch.lv, ch.exp || 0); ch.moves = (ch.moves || []).filter(m => DATA.moves[m]);
      if (!ch.moves.length) ch.moves = defaultMoves(ch.sp, ch.lv);
      EX.systems.gimmicks.settle(ch);   // 테라 타입이 없던 때의 동료
    }
    Roster.fixForms(s);
    EX.systems.talents.fix(s);   // 재능이 없던 때의 동료
    // v0.100: 빛나는부적은 도감 완성 업적만 있으면 늘 적용 (지니지 않아도). 가지고 있던 부적은 거두고, 업적 보상 1개 말고 상점에서 산 것은 값을 돌려준다
    if (!s.charmV0100) {
      s.soldLog = (s.soldLog || []).filter(e => e.id !== 'shinycharm');
      let n = (s.storage.shinycharm || 0) + s.bag.filter(b => b.id === 'shinycharm').reduce((a, b) => a + (b.n || 1), 0);
      delete s.storage.shinycharm; s.bag = s.bag.filter(b => b.id !== 'shinycharm');
      for (const ch of Roster.all(s)) if (ch.held === 'shinycharm') { ch.held = null; n++; }
      if (n > 1) s.money += (n - 1) * SHINY_CHARM_PRICE;
      s.charmV0100 = true;
    }
    // 영입할 수 없는 포켓몬(무한다이맥스)은 캐릭터 목록에서 뺀다 (v0.101: 세이브를 고쳐 넣은 경우). 지닌 물건은 창고로, 리더였으면 다른 포켓몬으로
    // 도감: 캐릭터 목록에 있는 포켓몬은 만난 것으로 기록해 둔다 (퇴화하거나 진화해서 목록에서 빠져도 남게, v0.102 보강)
    s.dex = s.dex || { seen: {}, beaten: {} }; s.dex.seen = s.dex.seen || {};
    for (const k of Roster.species(s)) if (!s.dex.seen[k]) s.dex.seen[k] = 1;
    for (const ch of Roster.all(s).filter(c => NO_RECRUIT.includes(c.sp))) {
      const { id, held, form, ...rest } = ch;
      Roster.remove(s, id);
      if (s.current === id && !Roster.ids(s).length) s.current = Roster.add(s, { ...rest, sp: DATA.species[ch.sp].f[0] }).id;   // 하나뿐이었으면 원래 모습으로
    }
    if (!Roster.leader(s)) s.current = (Roster.all(s).sort((a, b) => b.lv - a.lv)[0] || Roster.add(s, Roster.make(DATA.species[s.starter] ? s.starter : 25, START_LEVEL))).id;
    Partner.fix(s);
    EX.systems.quests.fix(s);
    EX.systems.recruit.fix(s);
    s.bag = s.bag.filter(b => ITEMS[b.id]);
    if (s.run && Array.isArray(s.run.bag)) s.run.bag = s.run.bag.filter(b => b && ITEMS[b.id]);   // 이어 하던 탐험의 가방도 (없어진 물건: 빛나는부적 등)
    for (const id of Object.keys(s.storage)) if (!ITEMS[id]) delete s.storage[id];
  }
  function migrateSave(s, raw) {
    if (!s || !s.roster) return s;
    const from = s.gameVersion || '0';
    if (cmpVer(from, GAME_VERSION) > 0) { Tw.newerSave = from; return s; }   // 옛 화면: 읽기만
    let v = s.v || 1;
    if (v > SAVE_SCHEMA) { Tw.newerSave = from; return s; }
    if (from !== GAME_VERSION || v < SAVE_SCHEMA) backupSave(raw, from);
    for (const m of MIGRATIONS) if (v < m.to) { m.fn(s); v = m.to; }
    s.v = Math.max(v, SAVE_SCHEMA);
    ensureDefaults(s);
    s.gameVersion = GAME_VERSION;
    return s;
  }
  // 백업으로 되돌리고 다시 띄운다 (지금 세이브도 백업에 남긴다). 저장하지 못하면 false
  function restoreFrom(b) {
    backupSave(JSON.stringify(Tw.save), GAME_VERSION);
    try { localStorage.setItem(SAVE_KEY, b.data); } catch (e) { return false; }
    reloadAfterReplace();
    return true;
  }
  const ownedCount = id => (Tw.save.storage[id] || 0) + Tw.save.bag.filter(b => b.id === id).length;

  // 화면에 알리기 (던전의 Dn.tell 과 같은 틀): 진행은 일어난 일만 말하고, 띄우는 일은 화면 쪽(view/town)이 듣고 한다
  //   stale 다른 창이 더 나중에 저장했다 · autoSold 자동 판매로 돈을 받았다(금액)
  const heard = {};
  const hear = (what, fn) => { heard[what] = fn; };
  const tell = (what, ...a) => { if (heard[what]) heard[what](...a); };

  function noteFirst(k, v) { Tw.save.firsts = Tw.save.firsts || {}; if (!Tw.save.firsts[k]) Tw.save.firsts[k] = { ...v, day: Tw.save.day }; }
  function noteUse(k, kind) { Tw.save.usage = Tw.save.usage || {}; Tw.save.usage[kind] = Tw.save.usage[kind] || {}; Tw.save.usage[kind][k] = (Tw.save.usage[kind][k] || 0) + 1; }
  // ── 엔딩: 에리어 제로 최심부를 처음 완주하면 (기록의 이야기에서 다시 보기) ──
  const ENDING_DUNGEON = EX.data.story.ending;
  // 엔딩 통계에 보낼 내 기록 (엔딩을 본 순간 고정)
  function endingRecord() {
    const s = Tw.save, f = s.firsts || {}, st = s.stats || {};
    const top = o => { const e = Object.entries(o || {}).sort((a, b) => b[1] - a[1])[0]; return e ? e[0] : null; };
    const spv = x => (x != null && DATA.species[x] ? +x : null), int = x => Math.max(0, Math.round(+x || 0));
    return {
      starter: starterIds().includes(+s.starter) ? +s.starter : null, shiny: spv(f.shiny && f.shiny.sp), ultra: spv(f.ultra && f.ultra.sp), legend: spv(f.legend && f.legend.sp),
      lead: spv(spOf(top(s.usage && s.usage.lead))), faint: (f.faint && f.faint.dungeon) || null, most: top(s.usage && s.usage.dungeon),
      days: int(s.day), sec: int(s.playSec), kills: int(st.kills), floors: int(st.floors), bosses: int(st.bosses),
      clears: Object.keys(s.cleared || {}).length, missions: int(st.missions), rescues: int(st.rescues), faints: int(st.faints),
    };
  }

  Object.assign(Tw, {
    hear, tell, goTo, goHome, newSave, Partner, Roster, mon, spOf, PARTY_MAX, NICK_MAX, monName, partyList, makePartner, endlessAlly, saveParty,
    entryAbility, bodyOf, reloadAfterReplace, writeStamp, isStale, persist, load, backups, backupSave, migrateSave, ownedCount, restoreFrom, noteFirst,
    noteUse, ENDING_DUNGEON, endingRecord,
  });
})(EX.town);
