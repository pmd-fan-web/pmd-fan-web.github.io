// 거점 화면: 탐험이 끝났을 때 (쓰러졌을 때의 구조 요청 창, 결과 창과 그 뒤에 이어지는 창)
'use strict';

(Tw => {
  function endRun(outcome) {
    const r = Dungeon.run;
    if (!r) return;
    Dungeon.leave();
    UI.closeAll();
    // 일반 던전에서 쓰러졌을 때: 친구에게 구조를 요청할 수 있다 (요청은 한 번에 하나)
    if (outcome === 'faint' && r.mode === 'normal' && !r.hard && !dungeonById(r.dungeon).endless) {   // 끝없는 던전은 구조 요청 없음
      Tw.show('town-screen'); Tw.renderTown(); Sound.town();   // 구조 요청 창도 마을에서 띄운다 (던전 음악이 남지 않게)
      if (Tw.save.sos) {
        UI.alert(L('구조 요청 불가', "Can't request rescue"), L('<p>이미 기다리고 있는 구조 요청이 있어서 새로 요청할 수 없습니다.</p>', "<p>You already have a pending rescue request, so you can't make a new one.</p>")).then(() => finishRun(r, 'faint'));
        return;
      }
      UI.open({
        title: L('눈앞이 캄캄해졌다...', 'Everything went dark...'),
        html: `<div class="center">${portraitImg(townLook(r.p), 'portrait big', 'Pain', r.p.shiny)}</div>
          <p>${L(`<b>구조를 요청</b>할 수 있습니다. ${Online.loggedIn() ? '<b>구조 게시판</b>에 올리면 다른 탐험대가 구하러 오고, <b>친구에게만</b> 부탁하면 SOS 코드가 나옵니다' : '요청하면 SOS 코드가 나오고'}. 구조될 때까지 아이템과 돈을 잃지 않고 기다립니다.
          기다리는 동안에도 다른 던전은 탐험할 수 있어요.`, `You can <b>request a rescue</b>. ${Online.loggedIn() ? 'Post to the <b>rescue board</b> and other teams come to help, or ask <b>friends only</b> to get an SOS code' : 'Requesting gives you an SOS code'}. You wait without losing items or money until rescued.
          You can explore other dungeons while waiting.`)}</p>`,
        // 게시판 / 친구에게만 (v1.08): 친구끼리 코드로 구하려는 사람은 게시판에 올리지 않는다
        choices: [...(Online.loggedIn() ? [{ label: L('📋 구조 게시판에 올리기', '📋 Post to the rescue board'), fn: () => Tw.createSOS(r, true) }, { label: L('👥 친구에게만 부탁하기 (SOS 코드)', '👥 Ask friends only (SOS code)'), fn: () => Tw.createSOS(r, false) }]
          : [{ label: L('🆘 구조를 요청한다 (SOS 코드 만들기)', '🆘 Request a rescue (make an SOS code)'), fn: () => Tw.createSOS(r, false) }]), { label: L('포기하고 돌아간다', 'Give up and return'), fn: () => finishRun(r, 'faint') }],
        cancel: false,
      });
      return;
    }
    finishRun(r, outcome === 'quit' ? 'faint' : outcome);
  }
  function finishRun(r, outcome) {
    const { result, finale, ending, aoks } = Tw.settleRun(r, outcome);
    Sound.town();
    Tw.show('town-screen');
    Tw.goHome();
    Tw.renderTown();
    const res = finale ? Tw.finaleClosed() : Tw.resultWindow(result);
    if (Object.values(Tw.save.rescued || {}).some(x => x.online && !x.claimed && !x.thanked)) res.then(() => Tw.checkOnline(true));
    // 이야기·승급식: 던전에서 돌아온 뒤 (결과·엔딩 창이 모두 닫히면 차례로)
    if (finale) { Story.check(); Tw.checkFinale(); } else setTimeout(() => Story.check(), 600);
    setTimeout(Tw.checkRankUp, 900); setTimeout(Tw.checkQuests, 1200);
    if (ending && !finale) res.then(() => setTimeout(() => Tw.showEnding(true), 0));
    // 친구 구조 완료 → A-OK 코드 보여주기
    aoks.reduce((pr, a) => pr.then(() => new Promise(done => Tw.codeBox(L('✅ A-OK 코드', '✅ A-OK code'), L(`<p>친구의 <b>${esc(jo(spName(a.m.client), '을'))}</b> 구조했다! 이 코드를 친구에게 보내면 친구가 되살아납니다.</p>`, `<p>You rescued your friend's <b>${esc(spName(a.m.client))}</b>! Send them this code to revive them.</p>`), a.code, L('확인', 'OK'), done))), res);
  }

  function abandonSavedRun() {
    finishRun(Tw.abandonedRun(), 'faint');
  }

  Object.assign(Tw, { endRun, finishRun, abandonSavedRun });
})(EX.town);
