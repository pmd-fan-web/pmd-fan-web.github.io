// 거점 화면: 탐험대 등급의 칸과 승급식
'use strict';

(Tw => {
  // 마스터는 별 수까지 (★0은 붙이지 않는다). stars를 안 주면 지금 포인트로
  const rankBadge = (r = Tw.rankLv(), stars = r === RANKS.length - 1 ? masterStars(Tw.rankState().pts) : 0) => `<span class="rank-badge r${r}" title="${L('탐험대 등급', 'Team rank')}"><span class="rank-ico">${RANKS[r][1]} </span>${RANKS[r][0]}${stars ? ` ★${stars}` : ''} ${L('랭크', 'Rank')}</span>`;
  function rankSection() {
    const st = Tw.rankState(), r = rankOf(st.pts), nx = RANKS[r + 1];
    const stars = masterStars(st.pts), starBase = RANKS[r][2] + stars * MASTER_STAR_PTS;   // 마스터: 다음 별까지
    const pct = nx ? clamp((st.pts - RANKS[r][2]) / (nx[2] - RANKS[r][2]) * 100, 0, 100) : clamp((st.pts - starBase) / MASTER_STAR_PTS * 100, 0, 100);
    return `<h3>${L('🏅 탐험대 등급', '🏅 Team rank')}</h3><div class="row rank-row"><span class="grow">${rankBadge(r)} <b>${st.pts}</b>${L('점', ' pts')}
      ${nx ? `<span class="dim">· ${L(`다음 ${nx[1]} ${nx[0]}까지 ${nx[2] - st.pts}점`, `${nx[2] - st.pts} pts to ${nx[1]} ${nx[0]}`)}</span>` : `<span class="dim">· ${L(`다음 ★${stars + 1}까지 ${starBase + MASTER_STAR_PTS - st.pts}점 (별마다 무지개구미)`, `${starBase + MASTER_STAR_PTS - st.pts} pts to ★${stars + 1} (a Wonder Gummi per star)`)}</span>`}
      <span class="bar rank-bar"><i style="width:${pct}%"></i></span>
      <span class="dim">${Tw.perks(r, true)}</span>
      <span class="dim">${L('임무와 서브퀘스트를 완료하면 포인트가 쌓여요. 깊은 층·어려운 던전일수록, 수배는 1.5배, 친구 구조는 3배!', 'Complete missions and side quests to earn points. More for deeper floors and harder dungeons; outlaws ×1.5, friend rescues ×3!')}</span></span></div>`;
  }
  // 승급식: 마을에서 (창이 열려 있으면 닫힌 뒤). 선물은 장면 전에 먼저 넣고 저장한다 (중간에 새로고침해도 두 번 받지 않게)
  async function checkRankUp() {
    if (!Tw.save || Dungeon.run) return;
    const st = Tw.rankState(), r = rankOf(st.pts);
    const last = RANKS.length - 1, stars = masterStars(st.pts);
    if (st.seenStar == null) st.seenStar = 0;
    if (r <= st.seen && !(r === last && st.seen === last && stars > st.seenStar)) return;
    if (UI.isOpen() || Story.busy() || Tw.save.finale) { setTimeout(checkRankUp, 1500); return; }
    if (Story.pending()) { Story.check(); setTimeout(checkRankUp, 1500); return; }   // 볼 이야기가 남았으면 이야기 먼저
    if (r <= st.seen) return masterStarUp(st, stars);   // 마스터 별만 올랐다
    const { from, got, money } = Tw.promote(st, r), parts = got.map(([id, n]) => `${ITEMS[id].icon} <b>${esc(ITEMS[id].n)}</b>${n > 1 ? ' ×' + n : ''}`);
    Tw.renderTown();
    const nx = RANKS[r + 1];
    Tw.markEvent('rankup');
    await Story.play(Tw.rankScene(from, r), { bgm: 'wigglytuff', vars: { 탐험대: Story.teamLabel(), 랭크: RANKS[r][0], 포인트: st.pts, 다음: nx ? nx[2] - st.pts : 0 } });
    // 승급 창 (music/rankup) → 승급 선물 창 (music/bigreward)
    Sound.fanfare('rankup', 'achieve');
    await UI.alert(L(`${RANKS[r][1]} ${RANKS[r][0]} 랭크로 승급!`, `Promoted to ${RANKS[r][1]} ${RANKS[r][0]} Rank!`), `<p class="center">${rankBadge(r, 0)}</p>
      <p class="center">${Tw.perks(r)}</p>`, L('승급 선물 받기', 'Get the promotion gift'));
    Sound.fanfare('bigreward', 'achieve');
    await UI.alert(L('🎁 승급 선물', '🎁 Promotion gift'), `<p>${parts.join(' · ')}${money ? ` · ₽${money}` : ''}</p><p class="dim">${L('물건은 창고에 넣어 두었어요.', 'Items were put in storage.')}</p>`);
    if (r === last && masterStars(st.pts) > st.seenStar) setTimeout(checkRankUp, 500);   // 마스터가 되면서 별도 이미 쌓였으면 이어서
  }
  // 마스터 별 승급 (v0.99): 별이 오를 때마다 무지개구미. 여러 개 한꺼번에 올랐으면 그만큼
  async function masterStarUp(st, stars) {
    const { n, got } = Tw.starUp(st, stars), parts = got.map(([id, q]) => `${ITEMS[id].icon} <b>${esc(ITEMS[id].n)}</b>${q > 1 ? ' ×' + q : ''}`);
    Tw.renderTown();
    const r = RANKS.length - 1, next = RANKS[r][2] + (stars + 1) * MASTER_STAR_PTS - st.pts;
    Tw.markEvent('masterstar');
    await Story.play(Tw.masterStarScene(n, stars), { bgm: 'wigglytuff', vars: { 탐험대: Story.teamLabel(), 포인트: st.pts, 다음: next } });
    Sound.fanfare('rankup', 'achieve');
    await UI.alert(L(`${RANKS[r][1]} 마스터 ★${stars} 랭크!`, `${RANKS[r][1]} Master ★${stars} Rank!`), `<p class="center">${rankBadge(r, stars)}</p><p class="center">🎁 ${parts.join(' · ')} <span class="dim">${L('(창고로)', '(to storage)')}</span></p>`);
  }

  Object.assign(Tw, { rankBadge, rankSection, checkRankUp });
})(EX.town);
