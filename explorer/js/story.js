// 이야기 대화 장면 (v0.91): 원작처럼 초상화 + 이름 + 대사를 한 줄씩. 탭·클릭·Enter로 넘기고, 건너뛰기(Esc)로 끝낸다
// 대사 한 줄: [말하는 포켓몬, 표정, 대사]
//   말하는 포켓몬: 도감 번호 / 'L' (리더: 지금 캐릭터) / 'P' (파트너: 플레이어가 고른 포켓몬. js/systems/partner.js) / 'B' (지금 나타난 보스: 후보가 여럿인 중간 보스 등) / null (해설: 초상화 없이)
//   대사는 { 도감 번호: 대사, default: 대사 }로 쓰면 'B'가 누구냐에 따라 고른다. {보스}는 그 보스 이름
//   표정: EMOTIONS의 이름 (Normal, Happy, Joyous, Surprised, Worried, Sad, Angry, Determined, Pain, Dizzy, Crying). 그 포켓몬에 없으면 Normal
// 대사 줄 사이의 표시 { bgm: 곡 이름, hush: true, hero: true }: 거기서부터 곡이 바뀐다. hush 는 곡을 멈춘다 (다음 bgm 이나 장면의 끝까지). hero 는 자리를 비웠던 주인공이 마을 화면에 다시 보인다 (장면의 finale)
//   무대 표시 { stage, cast, time, do, fx, wait, sfx, go }: 대화 창 위의 무대에서 배우가 움직인다 (표는 js/data/stage.js, 화면은 js/view/stage.js). 움직임이 끝난 뒤에 다음 대사가 나온다
//   대사 안의 {리더}는 리더 이름, {파트너}는 파트너 이름 (별명이 있으면 별명), {리더|은}처럼 쓰면 조사까지 맞춘다. {값}은 play(…, { vars: { 값: … } })로 넘긴 것
'use strict';

const Story = (() => {
  const TYPE_MS = 22;   // 한 글자가 나오는 시간
  const Partner = EX.systems.partner, Stage = EX.view.stage;
  const NO_PARTNER = L('파트너', 'Partner');   // 파트너가 없는 세이브
  // 대본의 화자 글자 → 개체
  const CAST = { L: () => Partner.speakerL(Game.save), P: () => Partner.mon(Game.save) };
  const castName = k => { const c = CAST[k](); return c ? Partner.nameOf(c) : NO_PARTNER; };
  const NAMES = { 리더: 'L', 파트너: 'P' };   // 치환 이름 → 화자 글자
  // 조사: 받침에 맞춰 (와·가·를·는·로처럼 받침 없는 쪽으로 써도 된다). 이라/라도
  const JO = { 은: '은', 는: '은', 이: '이', 가: '이', 을: '을', 를: '을', 과: '과', 와: '과', 으로: '으로', 로: '으로' };
  function particle(w, p) {
    if (p === '이라' || p === '라') { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? '이라' : '라'); }
    return JO[p] ? jo(w, JO[p]) : w + p;
  }
  function fill(text, vars = {}) {
    if (typeof SCENE_EN !== 'undefined' && SCENE_EN[text]) text = SCENE_EN[text];
    return text.replace(/\{([^}|]+)(?:\|([^}]+))?\}/g, (all, k, p) => {
      const v = NAMES[k] ? castName(NAMES[k]) : vars[k];
      if (v === undefined) return all;
      return p ? particle(String(v), p) : String(v);
    });
  }
  function who(sp, boss) {
    if (sp === null) return { name: '', pt: '' };
    if (sp === 'B' && boss) return { name: spName(boss.sp), id: boss.sp, shiny: !!boss.shiny };
    if (CAST[sp]) { const c = CAST[sp](); return { name: castName(sp), id: c ? c.sp : '', shiny: !!(c && c.shiny) }; }
    return { name: spName(sp), id: sp, shiny: false };
  }
  // lines를 차례로 보여 주고, 다 보거나 건너뛰면 끝난다 (Promise)
  function play(lines, opts = {}) {
    const vars = opts.vars || {};
    return new Promise(res => {
      let i = -1, full = '', shown = 0, timer = null, done = false, m = null;
      let watch = null, hold = null;   // hold: 무대의 움직임이 끝나기를 기다리는 중
      // 장면 곡 (music/<이름>): 끝나면 원래 곡으로
      const undo = [];   // 곡을 되돌리는 일. 나중에 바꾼 것부터
      let tune = Promise.resolve();
      const setTune = key => { if (key && typeof Sound !== 'undefined' && Sound.scene) tune = tune.then(() => (done ? null : Sound.scene(key))).then(r => { if (r) undo.push(r); }); };
      const setHush = () => { if (typeof Sound !== 'undefined' && Sound.hush) tune = tune.then(() => { if (!done) undo.push(Sound.hush()); }); };
      setTune(opts.bgm);
      const end = () => { if (done) return; done = true; clearInterval(timer); clearInterval(watch); clearTimeout(hold); hold = null; Stage.close(); if (m) UI.close(m); tune.then(() => { while (undo.length) undo.pop()(); }); res(); };
      const finishTyping = () => { clearInterval(timer); timer = null; shown = full.length; m.box.querySelector('.story-say').textContent = full; m.box.classList.add('typed'); };
      const show = () => {
        const [sp, emo, raw] = lines[i], w = who(sp, opts.boss), box = m.box;
        const text = typeof raw === 'string' ? raw : (opts.boss && raw[opts.boss.sp]) || raw.default;
        box.classList.toggle('narration', sp === null);
        box.querySelector('.story-pt').innerHTML = w.id ? portraitImg(w.id, 'portrait story-portrait', emo || 'Normal', w.shiny) : '';
        box.querySelector('.story-name').textContent = w.name;
        full = fill(text, vars); shown = 0; box.classList.remove('typed');
        Stage.speak(sp, emo);
        const say = box.querySelector('.story-say'); say.textContent = '';
        clearInterval(timer);
        timer = setInterval(() => { shown += 1; say.textContent = full.slice(0, shown); if (shown >= full.length) finishTyping(); }, TYPE_MS);
      };
      const next = () => {
        if (done) return;
        if (hold) { clearTimeout(hold); Stage.rush(); reveal(); return; }   // 움직이는 중에 누르면 끝 모습으로 건너간다
        if (timer) { finishTyping(); return; }   // 글자가 나오는 중이면 먼저 다 보여 준다
        Stage.rush();
        i += 1;
        for (; lines[i] && !Array.isArray(lines[i]); i++) { if (lines[i].hush) setHush(); setTune(lines[i].bgm); if (opts.onCue) opts.onCue(lines[i]); Stage.cue(lines[i]); }
        if (i >= lines.length) { end(); return; }
        const ms = Stage.pending();
        if (!ms) { show(); return; }
        m.box.classList.add('hold');
        const id = hold = setTimeout(() => { if (hold === id && !done) reveal(); }, ms);
      };
      const reveal = () => { hold = null; Stage.settle(); m.box.classList.remove('hold'); show(); };
      m = UI.open({
        html: `<div class="story-line"><div class="story-pt"></div><div class="story-txt"><div class="story-name"></div><div class="story-say"></div><span class="story-more">▼</span></div></div>`,
        choices: [{ label: L('다음', 'Next'), keep: true, fn: next }, { label: L('⏭ 스킵', '⏭ Skip'), fn: end }],
        cancel: false,   // ✕·바깥 클릭으로 사라지지 않게 (끝내기는 스킵 버튼으로만)
        onOpen: (box, mm) => {
          mm.el.classList.add('story-back'); box.classList.add('story-box');
          // 대사 칸 아무 데나 눌러도 넘어간다 (버튼은 버튼대로)
          box.querySelector('.story-line').addEventListener('click', () => { if (performance.now() - mm.t0 > 250) next(); });
        },
      });
      Stage.open(m.el, m.box, { who: k => who(k, opts.boss), pal: opts.pal, onTap: () => { if (performance.now() - m.t0 > 250) next(); } });   // 장면마다 무대를 새로 차린다
      next();
      watch = setInterval(() => { if (!m.el.isConnected) end(); }, 400);   // 다른 곳에서 창을 모두 닫아도 (UI.closeAll) 장면이 끝난 것으로
    });
  }
  // ── 이야기 진행 (장면 목록: js/scenes.js) ──
  // save.story = { seen: { 장면 id: true }, offer: 처음 한 번 '지난 이야기를 볼까요?' }
  const TEAM_DEFAULT = L('새내기', 'Rookie');
  const teamLabel = () => L(`${(Game.save && Game.save.teamName) || TEAM_DEFAULT} 탐험대`, `Team ${(Game.save && Game.save.teamName) || TEAM_DEFAULT}`);
  const baseVars = () => ({ 탐험대: teamLabel() });
  let running = false, heroBack = false;   // heroBack: 자리를 비웠던 주인공이 장면에서 돌아왔는가
  // 대본이 있는 장면. todo 는 대본을 기다리는 빈 자리라 나오지 않고 본 것으로도 적지 않는다 (대본이 들어오면 그때 나온다)
  const live = () => SCENES.filter(sc => !sc.todo);
  const busy = () => running;
  // 결과 창보다 먼저 볼 장면이 남았으면 그 id (세이브의 finale, js/town/finale.js)
  const waiting = () => { const f = Game.save && Game.save.finale; return f && !state().seen[f.scene] ? f.scene : null; };
  const heroAway = () => !!waiting() && !heroBack;
  const showHero = on => { if (heroBack !== on) { heroBack = on; Game.renderTown(); } };
  function state() {
    const s = Game.save;
    if (!s.story) {
      // 이야기가 생기기 전부터 하던 탐험대: 지금 조건에 맞는 장면은 본 것으로 두고 (밀려서 한꺼번에 나오지 않게), 처음 한 번 볼지 묻는다
      const old = Object.keys(s.cleared || {}).length > 0;
      s.story = { seen: {} };
      if (old) { for (const sc of live()) if (whenOf(sc)(s)) s.story.seen[sc.id] = true; s.story.offer = true; }
    }
    return s.story;
  }
  // 마을 부분이 나올 조건: 따로 없으면 '그 던전을 클리어했다'
  const whenOf = sc => sc.when || (s => !!(sc.dg && s.cleared && s.cleared[sc.dg]));
  const DUNGEON_PARTS = ['mid', 'intro', 'won'], CURTAIN = { stage: 'none' };
  // 처음부터 끝까지 (다시 보기·한꺼번에 볼 때): 출발 전 → 중간 보스 → 보스 → 쓰러뜨린 뒤 → 길드로 돌아와서
  // shown: 이미 실제 그 순간에 본 조각 { depart: true, … }
  const fullLines = (sc, shown = {}) => {
    // 무대를 차리지 않는 조각 앞에서는 앞 조각의 무대를 걷는다
    const part = l => (l.length && !(l[0] && l[0].stage) ? [CURTAIN, ...l] : l), left = k => part(shown[k] ? [] : sc[k] || []), inDg = DUNGEON_PARTS.flatMap(left);
    return [...left('depart'), ...inDg, ...(inDg.length ? [CURTAIN, [null, '', L('— 길드로 돌아와서 —', '— Back at the guild —')]] : []), ...part(sc.lines || [])];
  };
  // full: 던전 안 대사까지 이어서 / 아니면 마을 부분만
  // 장면 곡: 마을·출발 전은 길드 곡, 보스 앞은 전설 곡 (장면마다 bgm·departBgm·introBgm으로 바꿀 수 있다)
  const BGM = { town: 'guild', depart: 'guild', mid: 'legend', intro: 'legend', won: null };
  const bgmOf = (sc, part) => (part === 'depart' ? sc.departBgm : part === 'intro' || part === 'mid' ? sc.introBgm : part === 'town' ? sc.bgm : null) || BGM[part];
  // 'B' 대사의 보스: 던전에서는 실제로 나타난 보스, 다시 보기에서는 그 던전의 첫 중간 보스 후보 (중간 보스가 없으면 보스)
  const palOf = sc => { const d = sc && sc.dg && dungeonById(sc.dg); return d && d.pal; };   // 무대에 칠할 그 던전의 색
  const bossOpts = (boss, sc) => {
    const dg = !boss && sc && sc.dg && dungeonById(sc.dg), sp = boss ? boss.sp : dg && (midPool(dg)[0] || bossPool(dg)[0]);
    return sp ? { boss: { sp, shiny: !!(boss && boss.shiny) }, vars: { ...baseVars(), 보스: spName(sp) } } : { vars: baseVars() };
  };
  async function runScene(sc, { again = false, full = false, shown, onCue } = {}) {
    const api = { play: lines => play(lines, { ...bossOpts(null, sc), bgm: bgmOf(sc, 'town'), onCue, pal: palOf(sc) }), askTeamName: again && Game.save.teamName ? async () => {} : askTeamName };   // 다시 보기에서는 이름을 다시 묻지 않는다
    if (sc.run) await sc.run(api); else await api.play(full ? fullLines(sc, shown) : sc.lines);
  }
  // 던전 안: 아직 클리어하지 않은 던전의 다음 장면 조각 (출발 전 depart · 중간 보스 mid · 보스 intro · 쓰러뜨린 뒤 won)
  function pendingIn(dgId) {
    const save = Game.save; if (!save || !dgId || (save.cleared && save.cleared[dgId])) return null;
    const st = state();
    return live().find(sc => sc.dg === dgId && !st.seen[sc.id] && (!sc.after || st.seen[sc.after])) || null;
  }
  // 이 던전을 지금 처음 깨면 결과보다 먼저 이야기를 보여 주는가 (장면의 finale). 장면의 id 나 null
  const finaleOf = dgId => { const sc = pendingIn(dgId); return sc && sc.finale ? sc.id : null; };
  const hasPart = (dgId, part) => { const sc = pendingIn(dgId); return !!(sc && sc[part] && sc[part].length); };
  async function inDungeon(dgId, part, boss) {
    const sc = pendingIn(dgId); if (!sc || !sc[part] || !sc[part].length || running) return;
    // 본 조각을 적는다: 출발 장면은 다시 도전할 때 되풀이하지 않고, 마을에서는 보지 못한 조각만 이어서 보여 준다
    const st = state(), was = (st.shownIn = st.shownIn || {})[sc.id], seen = st.shownIn[sc.id] = was === true ? { won: true } : was || {};
    if (part === 'depart' && seen.depart) return;
    if (part === 'won') for (const k of ['depart', ...DUNGEON_PARTS]) seen[k] = true;   // 이겼으면 앞의 조각도 지났다
    seen[part] = true; Game.persist();
    running = true;
    try { await play(sc[part], { ...bossOpts(boss, sc), bgm: bgmOf(sc, part), pal: palOf(sc) }); } finally { running = false; }
  }
  // 마을에서: 볼 장면이 있으면 차례로 (창이 열려 있으면 닫힌 뒤)
  // 마을에서 아직 볼 이야기가 남았는지 (승급식은 이야기가 모두 끝난 뒤에, v0.95)
  function pending() {
    const save = Game.save; if (!save) return false;
    const st = state();
    return !!st.offer || live().some(x => !st.seen[x.id] && (!x.after || st.seen[x.after]) && whenOf(x)(save));
  }
  async function check() {
    const save = Game.save;
    if (!save || running || (typeof Dungeon !== 'undefined' && Dungeon.run)) return;
    if (UI.isOpen()) { setTimeout(check, 1500); return; }
    const st = state();
    if (st.offer) {
      st.offer = false; Game.persist();
      const seen = live().filter(sc => st.seen[sc.id]);
      const ok = await UI.confirm(L('📖 이야기가 생겼어요!', '📖 A story is here!'), L(`<p>푸크린 길드의 신입 탐험대 이야기가 추가됐어요. 지금까지 진행한 곳까지의 이야기 <b>${seen.length}편</b>을 처음부터 볼까요?</p>
      <p class="dim">나중에 정보 탭의 '📖 이야기 다시 보기'에서 언제든 볼 수 있어요. 탐험대 이름도 거기서 정할 수 있어요.</p>`, `<p>The story of a rookie team at Wigglytuff's Guild has been added. Watch the <b>${seen.length}</b> chapters up to your progress from the start?</p>
      <p class="dim">You can watch them any time from '📖 Story replay' on the Info tab. You can name your team there too.</p>`), L('처음부터 본다', 'Watch from the start'), L('나중에 볼게요', 'Later'));
      if (ok) { running = true; try { for (const sc of seen) await runScene(sc, { full: true }); } finally { running = false; } }
    }
    // 볼 장면을 차례대로 모은다 (새 장이 추가되면 이미 깬 던전의 장면이 여럿 한꺼번에 생길 수 있다)
    const queue = [], tmp = { ...st.seen };
    for (;;) {
      const sc = live().find(x => !tmp[x.id] && (!x.after || tmp[x.after]) && whenOf(x)(save));
      if (!sc) break;
      queue.push(sc); tmp[sc.id] = true;
    }
    if (!queue.length) return;
    const last = waiting();   // 결과 창이 뒤에 남은 장면은 다 본 뒤에 적는다: 도중에 새로고침하면 처음부터 다시 나온다
    const mark = list => {
      const pt = EX.systems.partner.mon(save); if (pt) EX.systems.iq.befriend(pt, EX.data.balance.bond.story * list.length);   // 이야기를 볼 때마다 파트너의 우정이 오른다
      for (const sc of list) { st.seen[sc.id] = true; if (sc.id === last && st.shownIn) delete st.shownIn[sc.id]; }
      Game.persist();
    };
    const lateOnes = queue.filter(sc => sc.id === last);
    mark(queue.filter(sc => sc.id !== last));   // 먼저 기록 (보는 도중 새로고침해도 다시 나오지 않게, 다시 보기는 언제든)
    if (queue.length > 1 && !await UI.confirm(L('📖 새 이야기', '📖 New story'), L(`<p>새 이야기 <b>${queue.length}편</b>이 생겼어요. (${esc(queue[0].title)} ~ ${esc(queue[queue.length - 1].title)})</p><p>지금 이어서 볼까요?</p>
      <p class="dim">나중에 정보 탭의 '📖 이야기'에서 언제든 볼 수 있어요.</p>`, `<p><b>${queue.length}</b> new chapters are here. (${esc(queue[0].title)} ~ ${esc(queue[queue.length - 1].title)})</p><p>Watch them now?</p>
      <p class="dim">You can watch them any time from '📖 Story' on the Info tab.</p>`), L('이어서 본다', 'Watch now'), L('나중에 볼게요', 'Later'))) { if (last) { mark(lateOnes); Game.renderTown(); } return; }
    running = true;
    try {
      for (const sc of queue) {
        const shown = st.shownIn && st.shownIn[sc.id], full = shown !== true;   // 던전 안 대사를 못 봤으면 (하드 모드 등) 이어서 보여 준다
        if (st.shownIn && sc.id !== last) delete st.shownIn[sc.id];
        await runScene(sc, { full, shown, onCue: sc.id === last ? c => { if (c.hero) showHero(true); } : undefined });
      }
      Game.persist();
    } finally { running = false; if (last) { mark(lateOnes); heroBack = false; Game.renderTown(); } }
  }
  // 탐험대 이름 정하기 (8글자까지, 뒤에 '탐험대'가 붙는다)
  function askTeamName() {
    return new Promise(res => {
      let inp = null, done = false;
      const finish = () => {
        if (done) return; done = true;
        const v = (inp && inp.value || '').replace(/\s+/g, ' ').trim().replace(/\s*탐험대$/, '').replace(/^Team\s+/i, '').slice(0, 8);
        Game.save.teamName = v || Game.save.teamName || TEAM_DEFAULT; Game.persist(); res();
      };
      const m = UI.open({
        title: L('🏷 탐험대 이름', '🏷 Team name'), cancel: false,
        html: `<p>${L("탐험대 이름을 정해 주세요. <span class=\"dim\">(8글자까지 · 뒤에 '탐험대'가 붙어요)</span>", "Name your team. <span class=\"dim\">(up to 8 characters · 'Team' is added in front)</span>")}</p>
        <p>${L('', 'Team ')}<input class="team-name-input" maxlength="8" value="${esc((Game.save && Game.save.teamName) || '')}" placeholder="${TEAM_DEFAULT}">${L(' 탐험대', '')}</p>`,
        choices: [{ label: L('이 이름으로 정한다', 'Use this name'), fn: finish }],
        onOpen: box => {
          inp = box.querySelector('input');
          setTimeout(() => inp.focus(), 50);
          // 한글 조합 중의 Enter는 글자 확정이라 넘긴다
          inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); UI.close(m); finish(); } });
        },
      });
    });
  }
  // 정보 탭: 이야기 다시 보기
  // 정보 탭: 한 줄 요약 (목록은 팝업)
  // 본 장면: 지난 회차에서 본 것(past)도 다시 볼 수 있다
  const watched = () => { const st = state(); return live().filter(sc => st.seen[sc.id] || (st.past || {})[sc.id]); };
  function replayHtml() {
    const seen = watched();
    const main = seen.filter(sc => !sc.side).length, side = seen.filter(sc => sc.side).length;
    return `<h3>${L('📖 이야기', '📖 Story')}</h3><div class="row"><span class="grow">🏷 <b>${esc(teamLabel())}</b>${EX.systems.loops.no(Game.save) > 1 ? ` <span class="tag">${L(`${EX.systems.loops.no(Game.save)}회차`, `Playthrough ${EX.systems.loops.no(Game.save)}`)}</span>` : ''} <span class="dim">· ${L('본편', 'Main')} ${main}/${live().filter(sc => !sc.side).length}${L('편', '')} · ${L('외전', 'Side')} ${side}/${live().filter(sc => sc.side).length}${L('편', '')}</span></span>
      <button class="btn sm" data-act="story-list">${L('이야기 다시 보기', 'Story replay')}</button> <button class="btn sm ghost" data-act="team-name">${L('이름 바꾸기', 'Rename')}</button></div>`;
  }
  function openList() {
    const seen = watched();
    const list = arr => `<div class="btns">${arr.map(sc => `<button class="btn sm ghost" data-replay="${sc.id}">${esc(sc.title)}</button>`).join(' ')}</div>`;
    const main = seen.filter(sc => !sc.side), side = seen.filter(sc => sc.side), sideAll = live().filter(sc => sc.side).length;
    const ev = typeof Game !== 'undefined' && Game.eventList ? Game.eventList() : [];   // 짧은 이벤트 (v0.99): 승급식·구린내 탐험대 등
    const m = UI.open({
      title: L('📖 이야기 다시 보기', '📖 Story replay'), wide: true,
      html: `<h3>${L('본편', 'Main story')} <span class="dim">(${main.length}/${live().length - sideAll})</span></h3>${main.length ? list(main) : `<p class="dim">${L('아직 본 이야기가 없어요.', 'No chapters watched yet.')}</p>`}
        <h3>${L('외전', 'Side stories')} <span class="dim">(${side.length}/${sideAll})</span></h3>${side.length ? list(side) : `<p class="dim">${L('아직 본 외전이 없어요.', 'No side stories watched yet.')}</p>`}
        <h3>${L('짧은 이벤트', 'Short events')} <span class="dim">(${ev.filter(e => e.open).length}/${ev.length})</span></h3><div class="btns">${ev.map(e => e.open
          ? `<button class="btn sm ghost" data-event="${e.id}">${esc(e.title)}</button>` : '<button class="btn sm ghost" disabled>🔒 ???</button>').join(' ')}</div>
        <p class="dim">${L('일반 던전을 처음 클리어하고 마을에 돌아오면 본편이, 테마 던전을 처음 클리어하면 그 던전의 외전이 나와요. 짧은 이벤트는 본 것만 열리고, 본편 엔딩을 보면 모두 열려요.', "Main chapters play when you return to town after first clearing a normal dungeon; a themed dungeon's side story plays on its first clear. Short events unlock once seen, and all unlock after the main ending.")}</p>`,
      choices: [{ label: L('닫기', 'Close'), fn: () => {} }],
      onOpen: box => box.addEventListener('click', e => {
        const v = e.target.closest('[data-event]');
        if (v && !running) { UI.close(m); running = true; Promise.resolve(Game.playEvent(v.dataset.event)).finally(() => { running = false; openList(); }); return; }
        const b = e.target.closest('[data-replay]'); if (!b) return;
        UI.close(m); replay(b.dataset.replay).then(openList);   // 다 보면 목록으로 돌아온다
      }),
    });
  }
  async function replay(id) {
    const sc = live().find(x => x.id === id); if (!sc || running) return;
    running = true; try { await runScene(sc, { again: true, full: true }); } finally { running = false; }
  }
  const mainDone = () => { const st = state(); return live().filter(sc => !sc.side).every(sc => st.seen[sc.id]); };   // 본편을 모두 봤는지
  return { play, fill, check, busy, askTeamName, replayHtml, replay, openList, teamLabel, inDungeon, hasPart, finaleOf, heroAway, pending, mainDone };
})();
