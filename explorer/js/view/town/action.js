// 거점 화면: 단추(data-act)마다 하는 일
'use strict';

(Tw => {
  // 단추마다 하는 일. 끝나면 저장하고 다시 그릴 것은 REDRAW, 이 묶음에 없는 단추는 NEXT 를 돌려준다
  const REDRAW = {}, NEXT = {};
  // 출발, 임무, 가게, 창고에서 꺼내기
  async function buyAct(act, arg, who) {
    switch (act) {
      case 'go': return Tw.prepareRun(arg);
      case 'go-hard': return Tw.prepareHard(arg);
      case 'take-mission': {
        const i = Tw.save.missions.board.findIndex(m => m.id === arg);
        if (i >= 0 && Tw.save.missions.accepted.length < Tw.missionMax()) Tw.save.missions.accepted.push(Tw.save.missions.board.splice(i, 1)[0]);
        break;
      }
      case 'drop-mission': {
        if (!(await UI.confirm(L('임무 취소', 'Cancel mission'), L('<p>이 임무를 취소하시겠습니까?</p>', '<p>Cancel this mission?</p>')))) return;
        const dm = Tw.save.missions.accepted.find(m => m.id === arg);
        if (dm && dm.online && dm.docId) Online.releaseSOS(dm.docId).catch(() => {});   // 게시판 구조: 다른 사람이 받을 수 있게
        Tw.save.missions.accepted = Tw.save.missions.accepted.filter(m => m.id !== arg);
        break;
      }
      case 'buy': {
        const it = ITEMS[arg];
        if (Tw.save.money < it.price || !Tw.shopLeft(arg)) return;
        const n = it.stack ? 5 : 1;
        // 늘 파는 물건은 수량을 정해서 (v0.102 보강): 묶음 개수를 고른다 (겹치는 물건은 한 묶음 5개)
        let k = 1;
        if (Tw.shopLeft(arg) === Infinity) {
          const most = Math.min(99, Math.floor(Tw.save.money / it.price));
          if (most > 1) { k = await Tw.askCount(it.n, L(`<p>${it.icon} ${esc(jo(it.n, '을'))} 몇 ${n > 1 ? '묶음' : '개'} 살까요? <span class="dim">(${n > 1 ? `한 묶음 ${n}개, ` : ''}하나에 ₽${it.price})</span></p>`, `<p>How many ${n > 1 ? 'bundles of ' : ''}${it.icon} ${esc(it.n)} to buy? <span class="dim">(${n > 1 ? `${n} per bundle, ` : ''}₽${it.price} each)</span></p>`), most, c => `₽${c * it.price}${n > 1 ? ` · ${c * n}` : ''}`); if (!k) return; }
        }
        let toStore = 0, got = 0;
        for (let i = 0; i < k; i++) {
          if (!Tw.bagAdd(arg, n)) { if (!Tw.storageRoom(arg, n)) break; Tw.storeKeep(arg, n); toStore++; }
          Tw.save.money -= it.price; got++;
        }
        if (!got) { UI.toast(L('가방과 창고가 모두 가득 찼습니다.', 'Both the bag and storage are full.')); return; }
        UI.toast(L(`${jo(it.n, '을')} ${got * n}개 샀습니다.${toStore ? ` (가방이 가득 차서 ${toStore * n}개는 창고로)` : ''}${got < k ? ' 자리가 모자라 일부만 샀어요.' : ''}`, `Bought ${got * n} ${it.n}.${toStore ? ` (${toStore * n} went to storage since the bag is full)` : ''}${got < k ? ' Not enough room, so only some were bought.' : ''}`));
        if (Tw.shopLeft(arg) !== Infinity) (Tw.save.shopBought = Tw.save.shopBought || {})[arg] = 1;
        break;
      }
      case 'shop-reroll': {
        if (Tw.save.money < SHOP_REROLL_COST) return;
        if (!(await UI.confirm(L('상점 새로고침', 'Reroll shop'), L(`<p>₽${SHOP_REROLL_COST}을 내고 오늘 진열된 물건과 기술머신을 새로 뽑습니다.</p><p class="dim">지금 진열된 물건은 사라집니다.</p>`, `<p>Pay ₽${SHOP_REROLL_COST} to reroll today's wares and TMs.</p><p class="dim">The current wares will be gone.</p>`), L('새로고침', 'Reroll'), L('그만둔다', 'Cancel')))) return;
        Tw.save.money -= SHOP_REROLL_COST; Tw.rollShop(); UI.toast(L('상점 진열이 바뀌었습니다!', 'The wares changed!'));
        break;
      }
      case 'sell': {
        const b = Tw.save.bag[+arg]; if (!b) return;
        const v = Tw.sellPrice(b);
        Tw.save.money += v; Tw.save.bag.splice(+arg, 1); Tw.logSale(b.id, b.n, v, 'bag');
        UI.toast(L(`${jo(ITEMS[b.id].n, '을')} ₽${v}에 팔았습니다. (상점에서 되살 수 있어요)`, `Sold ${ITEMS[b.id].n} for ₽${v}. (Buy back on the Shop)`));
        break;
      }
      case 'sell-store': {   // 창고에서 바로 팔기: 하나씩 (겹치는 물건은 5개 묶음)
        const id = arg, have = Tw.save.storage[id] || 0; if (!have || !ITEMS[id] || id === 'quest') return;
        const n = ITEMS[id].stack ? Math.min(5, have) : 1, v = sellValue({ id, n });
        Tw.save.storage[id] -= n; if (Tw.save.storage[id] <= 0) delete Tw.save.storage[id];
        Tw.save.money += v; Tw.logSale(id, n, v, 'storage');
        UI.toast(L(`${jo(ITEMS[id].n, '을')} ${n > 1 ? n + '개 ' : ''}₽${v}에 팔았습니다. (상점에서 되살 수 있어요)`, `Sold ${n > 1 ? n + ' ' : ''}${ITEMS[id].n} for ₽${v}. (Buy back on the Shop)`));
        break;
      }
      case 'buyback': {   // 최근에 판 물건을 판 값 그대로 되사기
        const e = (Tw.save.soldLog || [])[+arg]; if (!e || Tw.save.money < e.money) return;
        if (e.from === 'bag' && Tw.bagAdd(e.id, e.n)) { /* 가방으로 */ }
        else if (Tw.storageRoom(e.id, e.n)) Tw.storeKeep(e.id, e.n);
        else if (Tw.bagAdd(e.id, e.n)) { /* 창고가 가득 차면 가방으로 */ }
        else { UI.toast(L('가방과 창고가 모두 가득 찼습니다.', 'Both the bag and storage are full.')); return; }
        Tw.save.money -= e.money; Tw.save.soldLog.splice(+arg, 1);
        UI.toast(L(`${jo(ITEMS[e.id].n, '을')} 되샀습니다.`, `Bought back ${ITEMS[e.id].n}.`));
        break;
      }
      case 'withdraw': {
        if (!EX.systems.stock.withdraw(Tw.save, Tw.save.bag, arg)) { UI.toast(L('가방이 가득 찼습니다.', 'The bag is full.')); return; }
        break;
      }
      default: return NEXT;
    }
    return REDRAW;
  }
  // 프리셋, 자동 판매, 전용 도구 강화, 맡기기, 확장
  async function storeAct(act, arg, who) {
    switch (act) {
      case 'preset-save': Tw.presetSave(+arg); break;
      case 'preset-load': Tw.presetLoad(+arg); break;
      case 'preset-name': return Tw.presetName(+arg);
      case 'auto-sell': return Tw.toggleAutoSell(arg);
      case 'teams': return Tw.teamDialog();
      case 'nick': return Tw.nickDialog(who);
      case 'ex-up': {
        const lv = sigLv(arg), to = lv + 1;
        if (!sigUpgradable(arg) || to > SIG_UP_TOP) return;
        const c = sigUpCost(arg, to); if (!Tw.sigUpOk(c)) return;
        Tw.save.money -= c.money; Tw.takeItems(c.item, c.n);
        Tw.save.sigLv = { ...(Tw.save.sigLv || {}), [arg]: to };
        Sound.fanfare('reward', 'achieve'); UI.toast(L(`🔨 ${ITEMS[arg].n}이(가) +${to}로 강화됐어요!`, `🔨 ${ITEMS[arg].n} upgraded to +${to}!`)); break;
      }
      case 'dlg-tms': return Tw.tmStoreDialog();
      case 'dlg-sigs': return Tw.sigStoreDialog();
      case 'dlg-autosell': return Tw.autoSellDialog();
      case 'deposit': {
        const b = Tw.save.bag[+arg]; if (!b) return;
        if (!Tw.autoSells(b.id) && !Tw.storageRoom(b.id, b.n)) { UI.toast(L('창고가 가득 찼습니다. 창고를 확장하세요.', 'Storage is full. Expand it.')); return; }
        Tw.save.bag.splice(+arg, 1); Tw.storeDeposit(b.id, b.n); break;
      }
      case 'deposit-all': {
        const keep = [];
        for (const b of Tw.save.bag) { if (Tw.autoSells(b.id) || Tw.storageRoom(b.id, b.n)) Tw.storeDeposit(b.id, b.n); else keep.push(b); }
        if (keep.length) UI.toast(L('창고가 가득 차서 일부를 맡기지 못했습니다.', "Storage is full, so some couldn't be deposited."));
        Tw.save.bag = keep; break;
      }
      case 'store-sort': if (Tw.STORE_SORTS[arg]) Tw.save.storageSort = arg; break;
      case 'sort-bag': Tw.save.bag.sort((a, b) => Tw.byKind(a.id, b.id)); break;
      case 'up-bag': {
        const cost = bagUpgradeCost(Tw.save.bagMax);
        if (Tw.save.bagMax >= BAG_LIMIT || Tw.save.money < cost) return;
        Tw.save.money -= cost; Tw.save.bagMax = Math.min(BAG_LIMIT, bagNext(Tw.save.bagMax)); UI.toast(L(`가방이 ${Tw.save.bagMax}칸이 되었습니다!`, `The bag now has ${Tw.save.bagMax} slots!`));
        break;
      }
      case 'up-storage': {
        const cost = storageUpgradeCost(Tw.save.storageMax);
        if (Tw.save.storageMax >= STORAGE_LIMIT || Tw.save.money < cost) return;
        Tw.save.money -= cost; Tw.save.storageMax = Math.min(STORAGE_LIMIT, storageNext(Tw.save.storageMax)); UI.toast(L(`창고가 ${Tw.save.storageMax}칸이 되었습니다!`, `Storage now has ${Tw.save.storageMax} slots!`));
        break;
      }
      case 'discard': {
        if (!(await UI.confirm(L('버리기', 'Discard'), L(`<p>${esc(jo(ITEMS[Tw.save.bag[+arg].id].n, '을'))} 버리시겠습니까?</p>`, `<p>Discard ${esc(ITEMS[Tw.save.bag[+arg].id].n)}?</p>`)))) return;
        Tw.save.bag.splice(+arg, 1); break;
      }
      default: return NEXT;
    }
    return REDRAW;
  }
  // 리더와 동료, 던전 정보, 도전, 구조 요청
  async function teamAct(act, arg, who) {
    switch (act) {
      case 'sub': Tw.goTo(Tw.tab, arg); Tw.renderTown(); return;   // 안의 탭
      case 'member': Tw.tmTarget = arg; Tw.goTo('team', 'team'); Tw.renderTown(); return;
      case 'bag-item': return Tw.bagItemWindow(+arg);
      case 'change-char': return Tw.leaderDialog();
      case 'switch': return Tw.switchChar(arg);
      case 'pair': return Tw.switchPartner(arg);
      case 'start-form': { const ch = Tw.mon(arg), sf = ch && START_FORMS[ch.sp]; if (sf) { ch.startForm = !ch.startForm; UI.toast(ch.startForm ? L(`탐험 첫 층을 ${spName(FORM_ID[sf.fi])}으로 시작해요.`, `Each run's first floor starts as ${spName(FORM_ID[sf.fi])}.`) : L('원래 모습으로 시작해요.', 'Starts in the original form.')); } break; }
      case 'shop-tab': Tw.shopTab = arg; Tw.renderTown(); return;   // 상점의 물건 / 기술머신
      case 'host-next': Tw.hostTurn++; Tw.renderTown(); return;
      case 'party-add': Tw.goTo('team', 'all'); break;
      case 'party-remove': Tw.save.party = Tw.partyList().filter(id => id !== arg); break;
      case 'party-move': {   // 동료 순서 바꾸기 (v1.03): 빼고 다시 넣지 않아도 되게
        const [id, d] = arg.split(':'), pl = Tw.partyList(), k = pl.indexOf(id), j = k + +d;
        if (k < 0 || j < 0 || j >= pl.length) return;
        [pl[k], pl[j]] = [pl[j], pl[k]]; Tw.save.party = pl; break;
      }
      case 'set-moves': return Tw.setMoves(who);
      case 'code-enter': return Tw.enterCode();
      case 'account': return Tw.accountDialog();
      case 'sos-board': return Tw.sosBoard();
      case 'starter-rank': return Tw.starterRank();
      case 'update': return Tw.askUpdate();
      case 'restore-backup': return Tw.restoreBackup(+arg);
      case 'dg-info': return Tw.showDungeonInfo(arg);
      case 'endless-rank': return Tw.endlessRankDialog();
      case 'dg-info-hard': return Tw.showDungeonInfo(arg, true);
      case 'ending': return Tw.showEnding(false);
      case 'loop-next': return Tw.loopDialog();
      case 'ending-stats': return Tw.showEndingStats();
      case 'version-notes': UI.alert(L('변경 내역', 'Patch notes (Korean)'), VERSION_NOTES.map(([v, list]) => `<h3>v${v}${v === GAME_VERSION ? ` <span class="tag">${L('지금 버전', 'current')}</span>` : ''}</h3><ul>${list.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')); return;
      case 'vitamin': { const [id, m] = arg.split(':'); Tw.useVitamin(id, Tw.mon(m) ? m : Tw.save.current); break; }
      case 'sitrus': Tw.useSitrus(Tw.mon(arg) ? arg : Tw.save.current); break;
      case 'use-candy': return Tw.useCandy(Tw.mon(arg) ? arg : null);
      case 'gummy-pick': return EX.view.skills.pick(Tw.save, Tw.PARTY_MAX, arg, (id, m) => { Tw.useGummy(id, m); Tw.persist(); Tw.renderTown(); });
      case 'skill': EX.view.skills.toggle(arg); break;
      case 'cafe': EX.view.cafe.open(arg); Tw.goTo('grow', 'cafe'); break;
      case 'dojo': EX.view.dojo.open(arg); Tw.goTo('grow', 'dojo'); break;
      case 'tera': return EX.view.gimmick.pickTera(Tw.save, arg, () => { Tw.persist(); Tw.renderTown(); });
      case 'gummy': { const [id, m] = arg.split(':'); Tw.useGummy(id, Tw.mon(m) ? m : Tw.save.current); break; }
      case 'boost-toggle': { const ch = Tw.mon(who); ch.boost = { ...(ch.boost || {}) }; if (ch.boost.off) delete ch.boost.off; else ch.boost.off = true; UI.toast(ch.boost.off ? L('영양제·구미 효과를 껐습니다.', 'Turned off vitamin and Gummi effects.') : L('영양제·구미 효과를 켰습니다.', 'Turned on vitamin and Gummi effects.')); break; }
      case 'devolve': return Tw.devolve();
      case 'daily-go': return Tw.prepareDaily();
      case 'daily-practice': return Tw.prepareDaily(true);
      case 'daily-share': { const rec = Progress.dailyRecord(); if (rec) Tw.codeBox(L('오늘의 도전 기록', 'Daily record'), L('<p>친구에게 보내서 기록을 비교해 보세요.</p>', '<p>Send it to a friend to compare records.</p>'), esc(Progress.shareText(rec).replace(/\n/g, ' · ')), L('확인', 'OK')); return; }
      case 'sos-show': if (Tw.save.sos && Tw.save.sos.online && !Tw.save.sos.revived && !Online.serverDown()) {
        const s = Tw.save.sos, ok = await Promise.race([Online.probeSOS(s.docId || s.id).then(() => true, () => false), new Promise(res => setTimeout(() => res(false), SOS_POST_WAIT))]);
        if (ok) { Tw.sosPostedNote(s); return; }
        Tw.renderTown();
      } if (Tw.save.sos) Tw.codeBox(L('🆘 SOS 코드', '🆘 SOS code'), `<p>${esc(dungeonById(Tw.save.sos.dungeon).n)} ${Tw.save.sos.floor}F — ${esc(spName(Tw.save.sos.sp))} Lv${Tw.save.sos.lv}</p>${Tw.save.sos.online ? L('<p class="warn">지금 서버가 막혀 있어서 구조 게시판이 동작하지 않아요. 서버가 돌아올 때까지는 이 코드로 친구에게 구조를 부탁할 수 있어요.</p>', "<p class=\"warn\">The server is down, so the rescue board isn't working. Until it's back, ask a friend to rescue you with this code.</p>") : ''}`, Tw.sosCode(Tw.save.sos)); return;
      case 'sos-post': { const s = Tw.save.sos; if (!s || s.online || s.revived || !Online.loggedIn()) return;
        if (!await UI.confirm(L('구조 게시판에 올리기', 'Post to the rescue board'), L('<p>이 구조 요청을 구조 게시판에 올립니다. 다른 탐험대도 구하러 올 수 있고, 친구는 지금 코드 그대로 구조할 수 있어요.</p>', '<p>Post this rescue request to the rescue board. Other teams can come to help, and friends can still rescue you with the current code.</p>'), L('올린다', 'Post'), L('그만둔다', 'Cancel'))) return;
        if (await Tw.postMySOS(s)) { delete s.friend; Tw.persist(); Tw.renderTown(); Tw.sosPostedNote(s); } return; }
      case 'sos-giveup': return Tw.giveUpSOS();
      case 'sos-resume': return Tw.save.sos && Tw.save.sos.thx ? Tw.resumeSOS() : Tw.receiveAOKAgain();
      case 'aok-show': { const a = (Tw.save.aokSent || []).find(x => String(x.id) === arg); if (a) Tw.codeBox(L('A-OK 코드', 'A-OK code'), L(`<p>친구의 ${esc(spName(a.sp))} 구조 완료 코드입니다.</p>`, `<p>The rescue-complete code for your friend's ${esc(spName(a.sp))}.</p>`), a.code); return; }
      default: return NEXT;
    }
    return REDRAW;
  }
  // 모습, 지닌 물건, 기술, 설정, 정보
  async function charAct(act, arg, who) {
    switch (act) {
      case 'set-form': {
        const ch = Tw.mon(Tw.tmWho()), sp = ch.sp, id = +arg;
        if (id === sp) { delete ch.form; UI.toast(L('기본 모습으로 탐험합니다.', 'Exploring in the base form.')); break; }
        if (!(FORMS_OF[sp] || []).includes(id) || DATA.species[id].fc !== 'select') return;
        if (FORM_NEEDS[id] && !Tw.Roster.owns(Tw.save, FORM_NEEDS[id])) { UI.toast(L(`${jo(spName(FORM_NEEDS[id]), '을')} 동료로 영입하면 고를 수 있어요.`, `Recruit ${spName(FORM_NEEDS[id])} to unlock this.`)); return; }
        ch.form = id;
        // 모습 전용기: 기술 칸이 비어 있으면 바로 넣고, 꽉 차 있으면 기술 설정에서 넣도록 안내
        const sig = FORM_SIG[id];
        if (sig && !ch.moves.includes(sig) && ch.moves.length < 4) { ch.moves = [...ch.moves, sig]; UI.toast(L(`${spName(id)}의 모습으로 탐험합니다. 전용기 ${jo(DATA.moves[sig].n, '을')} 넣었어요.`, `Exploring as ${spName(id)}. Added its signature move ${DATA.moves[sig].n}.`)); break; }
        UI.toast(L(`${spName(id)}의 모습으로 탐험합니다.${sig && !ch.moves.includes(sig) ? ` 전용기 ${jo(DATA.moves[sig].n, '은')} 기술 설정에서 넣을 수 있어요.` : ''}`, `Exploring as ${spName(id)}.${sig && !ch.moves.includes(sig) ? ` Set its signature move ${DATA.moves[sig].n} in move settings.` : ''}`)); break;
      }
      case 'toggle-shiny': { const ch = Tw.mon(Tw.tmWho()); if (!Tw.shinyOk(ch.sp)) return; ch.shiny = !ch.shiny; UI.toast(ch.shiny ? L('이로치로 바꿨습니다.', 'Switched to shiny.') : L('보통 모습으로 바꿨습니다.', 'Switched to normal colors.')); break; }
      case 'save-export': Tw.exportSave(); return;
      case 'save-import': document.getElementById('save-file').click(); return;
      case 'unhold': { const ch = Tw.mon(who); if (ch.held) { const was = EX.systems.holding.take(ch); Tw.storeKeep(was.id, was.n); UI.toast(L('지닌 물건을 창고에 넣었습니다.', 'Put the held item in storage.')); } break; }
      case 'hold': return Tw.chooseHeld(who);
      case 'use-tm': return Tw.useTM(arg);
      case 'forget-sketch': return Tw.forgetSketch(+arg);
      case 'learn-egg': return Tw.learnEgg(+arg);
      case 'set-ability': return Tw.changeAbility(+arg);
      case 'master-book': return Tw.useMasterBook(+arg);
      case 'evolve': return Tw.evolve(+arg, Tw.tmWho());
      case 'help': Dungeon.showHelp(); return;
      case 'key-settings': Tw.keySettings(); return;
      case 'dev-account': return Tw.devAccount();
      case 'story-list': return Story.openList();
      case 'team-name': return Story.askTeamName().then(Tw.renderTown);
      case 'guide': Guide.open(arg); return;
      case 'guide-menu': Guide.menu(); return;
      case 'music-loop': return Tw.musicLoopDialog(arg);
      case 'music-del': await Sound.removeMusic(arg); UI.toast('음악 파일을 삭제했습니다.'); break;
      case 'tileset-del': Tiles.setUploaded(arg, null); UI.toast('타일셋을 삭제했습니다.'); break;
      case 'reset': {
        if (!(await UI.confirm(L('초기화', 'Reset'), L(`<p>모든 진행 상황을 지우고 처음부터 시작합니다. 계속하시겠습니까?</p>${Online.loggedIn() ? '<p class="warn">로그인 중이라 클라우드 세이브도 함께 지웁니다.</p>' : ''}`, `<p>Erase all progress and start over. Continue?</p>${Online.loggedIn() ? '<p class="warn">You are signed in, so the cloud save will be erased too.</p>' : ''}`)))) return;
        if (Online.loggedIn()) {
          try { Tw.bound = false; clearTimeout(Tw.upTimer); await Online.clearCloud(); Tw.setSyncMeta(null); }
          catch (e) { UI.alert(L('초기화 실패', 'Reset failed'), `<p>${L('클라우드 세이브를 지우지 못했어요.', "Couldn't erase the cloud save.")} ${esc(Online.why(e))}</p>`); return; }
        }
        try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* 무시 */ }
        Tw.reloadAfterReplace(); return;
      }
      default: return NEXT;
    }
    return REDRAW;
  }
  async function onAction(act, arg) {
    const who = Tw.mon(arg) ? arg : Tw.save.current;   // 단추가 가리키는 동료 (없으면 리더)
    const redraw = await EX.view.monList.act(Tw.monCtx(), act, arg);   // 동료 목록의 단추
    for (const v of [EX.view.dojo, EX.view.cafe, EX.view.sigShop]) if (await v.act(Tw.monCtx(), act, arg)) { Tw.persist(); Tw.renderTown(); return; }   // 도장, 카페, 삐딱구리의 단추
    if (redraw !== undefined) { if (redraw) { Tw.persist(); Tw.renderTown(); } return; }
    for (const group of [buyAct, storeAct, teamAct, charAct]) {
      const done = await group(act, arg, who);
      if (done === REDRAW) break;
      if (done !== NEXT) return;
    }
    Tw.persist(); Tw.renderTown();
  }

  Object.assign(Tw, { onAction });
})(EX.town);
