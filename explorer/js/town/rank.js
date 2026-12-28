// 거점: 탐험대 등급과 승급식
'use strict';

(Tw => {
  // ── 탐험대 등급 (v0.91, 등급표·혜택은 js/defs.js RANKS) ──
  function rankState() {
    if (!Tw.save.rank) {   // 처음 한 번: 지금까지 완료한 임무로 시작 포인트 (게시판 임무 20점, 친구 구조 60점). 승급식은 마을에서 한꺼번에
      const resc = Progress.stat('rescues'), board = Math.max(0, Progress.stat('missions') - resc);
      Tw.save.rank = { pts: board * 20 + resc * 60, seen: 0 };
    }
    return Tw.save.rank;
  }
  const rankLv = () => rankOf(rankState().pts);
  // 등급 혜택 한 줄. 진열 수는 막이 열리기 전에는 덜 차므로 최대로 적는다. more: 우대 의뢰의 확률과 열리는 등급까지
  function perks(r, more = false) {
    const k = EX.systems.loot.shelf(r), n = k.slots + k.held, open = r >= RANK_STAR_FROM, pct = Math.round(rankStarRate(r) * 100), at = RANKS[RANK_STAR_FROM][0];
    const star = open ? L(` · ★우대 의뢰${more ? ` ${pct}%쯤` : ''}`, ` · ★special requests${more ? ` about ${pct}%` : ''}`) : more ? L(` · ${at} 랭크부터 ★우대 의뢰`, ` · ★special requests from ${at} rank`) : '';
    return L(`혜택: 게시판 의뢰 ${RANK_BOARD[r]}개 · 진행 임무 ${RANK_MISSION_MAX[r]}개 · 상점 진열 최대 ${n}개 · 기술머신 진열 최대 ${k.tms}개 · 임무 보상 돈 +${r * 5}% · 영입 확률 +${r}%p`,
      `Perks: ${RANK_BOARD[r]} board requests · ${RANK_MISSION_MAX[r]} active missions · up to ${n} shop wares · up to ${k.tms} TMs · mission money +${r * 5}% · recruit rate +${r}%p`) + star;
  }
  // 임무 하나의 포인트: 깊은 층·어려운 던전일수록 많이. 종류마다의 배율은 MISSION_KINDS 의 rank, ★우대 2배
  function missionRankPts(m) {
    const dg = dungeonById(m.dungeon), tier = dg ? dungeonTier(dg) : 0;
    let p = (5 + (m.floor || 1) / 2) * (1 + tier * 0.3);
    p *= missionKind(m).rank;
    if (m.star) p *= 2;
    return Math.max(1, Math.round(p));
  }
  function addRankPts(m, lines) { const p = missionRankPts(m); rankState().pts += p; lines.push(L(`🏅 탐험대 포인트 +${p}`, `🏅 Team points +${p}`)); }
  const gainRankPts = n => { rankState().pts += n; };   // 퀘스트 보상
  // 승급: 본 등급을 적고 그 사이 등급들의 선물을 넣는다. 돌려주는 값: 앞의 등급, 받은 물건 [id, 개수], 받은 돈
  function promote(st, r) {
    const from = st.seen, got = [];
    st.seen = r;
    for (const g of RANKS.slice(from + 1, r + 1).map(x => x[3]).filter(Boolean)) {
      for (const [id, n] of g.items) if (ITEMS[id]) { Tw.storeKeep(id, n); got.push([id, n]); }
      if (g.money) Tw.save.money += g.money;
    }
    const money = RANKS.slice(from + 1, r + 1).reduce((a, x) => a + ((x[3] && x[3].money) || 0), 0);
    Tw.persist();
    return { from, got, money };
  }
  // 마스터 별: 본 별 수를 적고 오른 만큼 선물을 넣는다
  function starUp(st, stars) {
    const from = st.seenStar, n = stars - from;
    st.seenStar = stars;
    const got = [];
    for (const [id, k] of MASTER_STAR_GIFT) if (ITEMS[id]) { Tw.storeKeep(id, k * n); got.push([id, k * n]); }
    Tw.persist();
    return { n, got };
  }
  const masterStarScene = (n, stars) => [
    [40, 'Joyous', L('친구친구~! 다들 모여 봐~!', 'Friendly friends~! Everyone gather round~!')],
    [441, 'Normal', L('{탐험대|가} 의뢰를 열심히 해낸 덕분에 탐험대 포인트가 {포인트}점이 되었다!', 'Thanks to all the jobs {탐험대} has done, its team points have reached {포인트}!')],
    [40, 'Happy', n > 1 ? L(`마스터 랭크에 별이 ${n}개나 더~! 이제 마스터 ★${stars}야~!`, `${n} more stars on your Master Rank~! Now you're Master ★${stars}~!`) : L(`마스터 랭크에 별이 하나 더~! 이제 마스터 ★${stars}야~!`, `One more star on your Master Rank~! Now you're Master ★${stars}~!`)],
    [441, 'Happy', L('선물은 창고에 넣어 두었다! 다음 별까지 {다음}점, 방심하지 말도록!', 'Your gift is in storage! {다음} points to the next star. Stay sharp!')],
    [40, 'Joyous', L('앞으로도 잘 부탁해~! 야아앗~!!', 'Keep up the good work~! Yoom-TAH~!!')],
  ];
  // ── 짧은 이벤트 다시 보기 (v0.99, 기록 → 이야기 다시 보기): 본 것만 열리고, 본편 엔딩을 보면 모두 열린다 ──
  const EVENTS = [['rankup', L('🏅 탐험대 승급식', '🏅 Team promotion ceremony')], ['masterstar', L('🏆 마스터 별 승급식', '🏆 Master star ceremony')], ['skunk', L('🦨 구린내 탐험대의 구조', '🦨 Rescue by Team Stench')]];
  function markEvent(id) { Tw.save.eventsSeen = { ...(Tw.save.eventsSeen || {}), [id]: true }; }
  function eventSeen(id) {
    const r = Tw.save.rank || {};   // 이 기능 전에 본 승급식도 열어 둔다
    return !!(Tw.save.eventsSeen || {})[id] || (id === 'rankup' && r.seen > 0) || (id === 'masterstar' && r.seenStar > 0);
  }
  const eventList = () => { const all = !!Tw.save.endingSeen || Story.mainDone(); return EVENTS.map(([id, title]) => ({ id, title, open: all || eventSeen(id) })); };   // 엔딩을 봤거나 본편을 모두 봤으면 전부
  async function playEvent(id) {
    const st = rankState(), vars = { 탐험대: Story.teamLabel(), 포인트: st.pts };
    if (id === 'rankup') { const r = Math.max(1, rankOf(st.pts)), nx = RANKS[r + 1]; return Story.play(rankScene(r - 1, r), { bgm: 'wigglytuff', vars: { ...vars, 랭크: RANKS[r][0], 다음: nx ? nx[2] - st.pts : 0 } }); }
    if (id === 'masterstar') { const s = Math.max(1, masterStars(st.pts)); return Story.play(masterStarScene(1, s), { bgm: 'wigglytuff', vars: { ...vars, 다음: MASTER_STAR_PTS } }); }
    if (id === 'skunk') return Story.play(Tw.skunkScene(spName(Tw.spOf(Tw.save.current)), ''), { bgm: 'teamskull' });
  }
  // 승급식 대사 (푸크린 길드: 길드장 푸크린, 조수 페라페)
  function rankScene(from, r) {
    const last = r === RANKS.length - 1;
    return [
      [40, 'Joyous', L('친구친구~! 다들 모여 봐~!', 'Friendly friends~! Everyone gather round~!')],
      [441, 'Normal', L('에헴! 지금부터 탐험대 승급식을 시작하겠다!', 'Ahem! The team promotion ceremony will now begin!')],
      r - from > 1 ? [441, 'Surprised', L('그동안 {리더|이} 해낸 의뢰를 세어 봤더니… 이, 이렇게나 많았단 말인가?!', 'I counted the jobs {리더} has done… W-were there really this many?!')]
        : [441, 'Normal', L('{탐험대|가} 의뢰를 열심히 해낸 덕분에 탐험대 포인트가 {포인트}점이 되었다!', 'Thanks to all the jobs {탐험대} has done, its team points have reached {포인트}!')],
      [40, 'Happy', L('그래서~ 오늘부터 {랭크} 랭크야~! 축하해 친구친구~!', "So~ from today you're {랭크} Rank~! Congrats, friendly friends~!")],
      last ? [441, 'Crying', L('마, 마스터 랭크라니… 우리 길드의 자랑이다! 흐윽… 승급 선물은 창고에 넣어 두었다!', 'M-Master Rank… You are the pride of our guild! *sob*… Your promotion gift is in storage!')]
        : [441, 'Happy', L('승급 선물은 창고에 넣어 두었다! 다음 랭크까지 {다음}점, 방심하지 말도록!', 'Your promotion gift is in storage! {다음} points to the next rank. Stay sharp!')],
      [40, 'Joyous', L('앞으로도 잘 부탁해~! 야아앗~!!', 'Keep up the good work~! Yoom-TAH~!!')],
    ];
  }

  Object.assign(Tw, { rankLv, addRankPts, gainRankPts, markEvent, eventList, playEvent, rankState, perks, promote, starUp, masterStarScene, rankScene });
})(EX.town);
