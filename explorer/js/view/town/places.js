// 거점 화면: 마을의 목록 일곱. 이름·아이콘·안의 탭·그리기·맞아 주는 포켓몬·할 일(점)을 표 하나에 둔다. 고르기와 단축키
'use strict';

(Tw => {
  const dex = (id, n, en) => ({ id, n: L(n, en), html: () => Dex.render(id), wire: Dex.wire });
  // 맞아 주는 포켓몬: [종, 말들, 초상화]. 초상화는 도감에 없는 모습일 때만 (초상화 모음의 자리). 날마다 바뀌고, 누르면 다음 말
  const HOSTS = {
    board: [441, L(['에헴! 의뢰 게시판이다. 오늘도 새 의뢰가 잔뜩 붙어 있다!', '임무를 받아 두면 그 층에서 대상을 만날 수 있다. 받은 임무는 끝까지 해내도록!', '의뢰를 해내면 탐험대 포인트가 쌓인다. 랭크가 오르면 받을 수 있는 임무도 늘지!', '구조를 기다리는 탐험대도 있다! 길드의 이름을 걸고 구하러 가도록!', '수배범은 만만치 않다. 방심하지 말도록! …길드장님처럼 사과만 생각하면 곤란하다.'], ["Ahem! This is the job bulletin board. Lots of new requests today!", "Accept a mission and you'll find its target on that floor. See your missions through to the end!", "Completing requests earns team points. Rank up and you can take more missions!", "Some teams are waiting for rescue! Go save them for the guild's honor!", "Outlaws are no pushovers. Don't let your guard down! …And don't think only about apples like the Guildmaster."])],
    shop: [352, L(['어서 오세요! 켈리몬 상점입니다~', '진열은 날이 바뀌면 새로 바뀌어요~', '필요 없는 물건은 팔아도 괜찮아요~'], ["Welcome! This is the Kecleon Shop~", "The wares change every day~", "Feel free to sell things you don't need~"])],
    tms: [352, L(['어서 오세요! 기술머신이라면 저한테 맡겨 주세요~', '형님은 물건, 저는 기술머신! 사이좋게 나눠서 장사하고 있답니다~', '교배기술머신이랑 수평베기, 진공베기는 언제 오셔도 있어요~', '기술머신은 한 번 쓰면 사라져요. 누구한테 가르칠지 잘 생각해 보세요~', '탐험대 랭크가 오르면 기술머신을 더 많이 들여놓을게요~'], ["Welcome! Leave the TMs to me~", 'My big brother sells items, and I sell TMs! We split the shop nicely~', 'Egg Move TMs, Horizontal Slash and Vacuum Slash are always here~', 'A TM is gone after one use, so think about who should learn it~', "When your team rank goes up, I'll stock more TMs~"]), '0352/0001/Happy.png'],   // 보라색 켈리몬
    storage: [115, L(['맡길 물건이 있나요? 소중히 보관해 둘게요.', '가방이 가득 차면 여기에 맡겨 두세요.', '자동 판매를 켜 두면 필요 없는 물건은 바로 팔아 드려요.'], ["Anything to store? I'll keep it safe.", "Leave items here when your bag is full.", "Turn on auto-sell and I'll sell unwanted items right away."])],
    cafe: [327, L(['빙글빙글~ 얼루기 카페에 어서 와요! 구미를 주면 스무디로 만들어 줄게요~', '비틀비틀 흔들어서 섞는 게 맛의 비결이에요~', '좋아하는 구미로 만들면 머리가 더 반짝반짝해져요~', '가끔 엄청 잘 섞일 때가 있어요! 나도 왜 그런지는 몰라요~'], ["Spin, spin~ Welcome to Spinda's Café! Bring me Gummis and I'll make you a smoothie~", 'The secret is in the wobble. I shake it all up as I sway~', 'Use a Gummi you love and your mind will sparkle even more~', "Sometimes it blends amazingly well! Even I don't know why~"])],
    sig: [453, L(['크크크… 상자를 가져오면 열어 주지. 안 쓰는 증표는 다른 것과 바꿔 주고.', '크크크… 재료만 가져오면 전용 도구를 단단하게 손봐 주지.'], ['Kekeke… Bring me boxes and I will open them. Spare tokens I will trade for others.', "Kekeke… Bring the materials and I'll toughen up your signature item."])],
  };
  // 안의 탭: { id, n 이름, html 그리기, pair 두 칸으로 그리기(세로에서는 위아래로), count 옆의 수, wire 그린 뒤의 연결, host 맞아 주는 포켓몬(또는 그것을 고르는 함수) }
  // duo: 넓은 화면에서는 안의 탭 둘을 나란히 놓는다 (모바일 세로만 탭으로). todo: 할 일의 이름들. 아직 보지 않은 이름이 있으면 점이 붙는다
  const PLACES = [
    { id: 'explore', n: L('탐험', 'Explore'), subs: [{ id: 'goal', n: L('목표', 'Goal'), html: () => Tw.goalScreen() },
      ...Tw.DG_TABS.map(({ id, n }) => ({ id, n, html: () => Tw.dungeonList(id) }))] },
    { id: 'board', n: L('게시판', 'Board'), duo: true, host: HOSTS.board, wire: () => Tw.checkOnline(), todo: () => [...boardTodo(), ...sosTodo()],
      subs: [{ id: 'open', n: L('게시판', 'Board'), html: () => Tw.boardOpen() }, { id: 'mine', n: L('진행 중', 'Active'), count: () => `${Tw.save.missions.accepted.length}/${Tw.missionMax()}`, html: () => Tw.boardMine() }] },
    { id: 'shop', n: L('상점', 'Shop'), duo: true, host: () => (Tw.shopTab === 'tm' ? HOSTS.tms : HOSTS.shop),
      subs: [{ id: 'buy', n: L('사기', 'Buy'), html: () => Tw.shopBuy() }, { id: 'sell', n: L('팔기', 'Sell'), html: () => Tw.shopSell() }] },
    { id: 'storage', n: L('창고', 'Storage'), duo: true, host: HOSTS.storage, todo: () => storageTodo(),
      subs: [{ id: 'store', n: L('창고', 'Storage'), count: () => `${Tw.storageUsed()}/${Tw.save.storageMax}`, html: () => Tw.storeSide() }, { id: 'bag', n: L('가방', 'Bag'), count: () => `${Tw.bagSlots()}/${bagMax()}`, html: () => Tw.bagSide() }] },
    { id: 'team', n: L('동료', 'Team'), todo: () => teamTodo(), wire: el => EX.view.monList.wire(el, Tw.monCtx()),
      subs: [{ id: 'team', n: L('팀', 'Team'), html: () => Tw.memberScreen() }, { id: 'all', n: L('모든 동료', 'Everyone'), count: () => EX.systems.roster.ids(Tw.save).length, html: () => EX.view.monList.page(Tw.monCtx()) }] },
    { id: 'grow', n: L('성장', 'Growth'), todo: () => growTodo(),
      subs: [{ id: 'dojo', n: L('도장', 'Dojo'), html: () => EX.view.dojo.html(Tw.monCtx()) }, { id: 'cafe', n: L('얼루기 카페', "Spinda's Café"), host: HOSTS.cafe, pair: () => EX.view.cafe.sides(Tw.monCtx()) },
        { id: 'sig', n: L('삐딱구리 트레이드 샵', 'Sableye Trade Shop'), host: HOSTS.sig, pair: () => Tw.sigSides() }] },
    { id: 'record', n: L('기록', 'Records'),
      subs: [dex('pokemon', '포켓몬', 'Pokémon'), dex('move', '기술', 'Moves'), dex('ability', '특성', 'Abilities'), dex('item', '아이템', 'Items'), { id: 'ach', n: L('업적', 'Feats'), html: Progress.renderAch }, { id: 'story', n: L('이야기', 'Story'), html: () => Tw.storyScreen() }] },
  ];

  // ── 할 일 ──
  const team = () => [Tw.save.current, ...Tw.partyList()];
  const boardTodo = () => (Tw.save.missions.accepted.length < Tw.missionMax() ? Tw.save.missions.board.map(m => `mission${m.id}`) : []);
  const sosTodo = () => (Tw.save.sos && Tw.save.sos.revived ? [`sos${Tw.save.sos.id}`] : []);
  const storageTodo = () => [Tw.storageUsed() > Tw.save.storageMax && `over${Tw.save.day}`, Tw.bagSlots() >= bagMax() && `bag${Tw.save.day}`].filter(Boolean);
  const evolves = id => Tw.evoOptions(id).filter(e => e.ok);
  const teamTodo = () => team().flatMap(id => evolves(id).map(e => `evolve${id}:${e.to}`));
  const faceDot = id => (evolves(id).length ? `<em class="dot" title="${L('진화할 수 있습니다', 'Can evolve')}"></em>` : '');
  // 팀의 얼굴 단추. 누르면 그 포켓몬의 상태. size: 그림의 묶음 이름, more: 이름 아래의 글
  const faceBtn = (id, { size = '', more = '', on = false } = {}) => `<button class="face${on ? ' on' : ''}" data-act="member" data-arg="${id}" title="${L('상태 보기', 'Status')}">${portraitImg(townLook(Tw.mon(id)), `portrait ${size}`, 'Normal', Tw.mon(id).shiny)}<b>${esc(Tw.monName(id))}</b>${more}${faceDot(id)}</button>`;
  const emptyFace = () => `<button class="face empty" data-act="party-add" title="${L('동료 추가', 'Add teammate')}"><span class="plus">＋</span></button>`;
  function growTodo() {
    const T = EX.systems.talents, free = team().map(Tw.mon).filter(c => c.talents.length < T.B().slots && T.materials().some(m => !T.why(Tw.save, c, m, c.talents.length)));
    return [...free.map(c => `talent${c.id}:${c.talents.length}`), ...EX.systems.chests.ids().filter(id => EX.systems.stock.count(Tw.save, id)).map(id => `box:${id}:${EX.systems.stock.count(Tw.save, id)}`)];
  }
  const seen = new Set();   // 본 할 일. 세이브에는 적지 않는다
  const hasDot = p => p.id !== Tw.tab && !!p.todo && p.todo().some(k => !seen.has(k));

  // ── 고르기 ──
  const placeOf = (id = Tw.tab) => PLACES.find(p => p.id === id);
  const subOf = p => p.subs.find(x => x.id === Tw.subs[p.id]) || p.subs[0];
  // 숫자 단추로 고르고 Esc 로 처음 화면에. 글자를 치는 중이거나 이야기 중이면 받지 않는다
  function townKey(e) {
    if (!Tw.save || !Tw.inTown() || Story.busy() || Story.heroAway() || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName)) return;
    const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code), p = m && PLACES[m[1] - 1];
    if (p) Tw.goTo(p.id); else if (e.code === 'Escape') Tw.goHome(); else return;
    e.preventDefault(); Tw.renderTown();
  }

  // ── 그리기 ──
  Tw.hostTurn = 0;
  function hostBar(who) {
    const host = typeof who === 'function' ? who() : who;
    if (!host || !DATA.species[host[0]]) return '';
    const [sp, lines, face] = host, line = lines[(Tw.save.day + Tw.hostTurn) % lines.length];
    return `<button class="town-host" data-act="host-next" title="${esc(line)}">${face ? portraitTag(`${SPRITE_BASE}/portrait/${face}`, 'portrait xs') : portraitImg(sp, 'portrait xs', 'Happy')}<span>${esc(line)}</span></button>`;
  }
  const navHtml = () => PLACES.map((p, i) => `<button data-tab="${p.id}"${p.id === Tw.tab ? ' class="on"' : ''} title="${i + 1}">${EX.view.pixIcon(p.id)}<span>${p.n}</span>${hasDot(p) ? `<em class="dot" title="${L('할 일이 있습니다', 'Something to do')}"></em>` : ''}</button>`).join('');
  function placeHtml() {
    const p = placeOf(), at = subOf(p), host = hostBar(at.host || p.host);
    if (p.todo) for (const k of p.todo()) seen.add(k);
    const tabs = p.subs.map(x => `<button class="${x === at ? 'on' : ''}" data-act="sub" data-arg="${x.id}">${x.n}${x.count ? ` <span class="dim">${x.count()}</span>` : ''}</button>`).join('');
    return `<div class="town-subs${p.duo ? ' duo-subs' : ''}"><div class="dex-tabs">${tabs}</div>${host}</div>${p.duo
      ? `<div class="duo">${p.subs.map(x => `<section class="town-scroll${x === at ? ' on' : ''}">${x.html()}</section>`).join('')}</div>`
      : at.pair ? `<div class="duo pair town-scroll">${at.pair().map(h => `<section class="town-scroll">${h}</section>`).join('')}</div>` : `<div class="town-body town-scroll">${at.html()}</div>`}`;
  }
  function wirePlace(el) { const p = placeOf(), at = subOf(p); for (const x of [p, at]) if (x.wire) x.wire(el); }
  const placeKey = () => { const p = placeOf(); return p.duo ? p.id : `${p.id}/${subOf(p).id}`; };

  // 접어 두는 칸. 펼친 것은 다시 그려도 남는다
  const folds = {};
  const fold = (key, title, html, open = false) => `<details class="fold" data-fold="${key}"${folds[key] ?? open ? ' open' : ''}><summary>${title}</summary>${html}</details>`;
  document.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.fold; if (k) folds[k] = e.target.open; }, true);

  Object.assign(Tw, { PLACES, townKey, navHtml, placeHtml, wirePlace, placeKey, fold, faceBtn, emptyFace });
})(EX.town);
