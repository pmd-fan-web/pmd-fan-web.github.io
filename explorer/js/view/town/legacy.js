// 거점 화면: 기존 기록을 가져올지 묻는 창과 도감의 바로 영입 칸. 읽고 옮기는 일은 town/legacy.js 와 systems/legacy.js
'use strict';

(Tw => {
  const Le = EX.systems.legacy;
  // 새 게임 s 를 시작하기 전에 묻는다. 어떤 경우에도 새 게임은 이어서 시작된다
  async function askLegacy(s) {
    if (!Tw.hasOld()) return;
    const title = L('기존 기록 가져오기', 'Bring over old records');
    if (!await UI.confirm(title, L(`<p>기존 기록을 가져올까요?</p><ul><li>가져오는 것: 만난 포켓몬, 영입했던 기록, 이로치, 던전 메달</li><li>영입했던 포켓몬은 도감에서 ₽${Le.price().toLocaleString()}에 바로 영입할 수 있습니다.</li><li>레벨, 동료, 물건, 돈, 이야기, 업적은 가져오지 않습니다.</li><li>기존 게임의 세이브는 바뀌지 않습니다.</li><li>새 게임을 시작할 때만 가져올 수 있습니다.</li></ul>`,
      `<p>Bring over your old records?</p><ul><li>Brought over: Pokémon met, recruit records, shinies, dungeon medals</li><li>Pokémon you had recruited can be recruited from the Dex for ₽${Le.price().toLocaleString()}.</li><li>Levels, teammates, items, money, story and feats are not brought over.</li><li>Your save in the original game does not change.</li><li>You can only do this when starting a new game.</li></ul>`), L('가져온다', 'Bring over'), L('가져오지 않는다', "Don't bring over"))) return;
    const n = Tw.takeOld(s);
    await UI.alert(title, n ? L(`<ul><li>만난 포켓몬 ${n.seen}종</li><li>영입했던 포켓몬 ${n.recruited}종</li><li>이로치 ${n.shiny}종</li><li>던전 메달 ${n.medals}개</li></ul>`, `<ul><li>Pokémon met: ${n.seen}</li><li>Pokémon recruited: ${n.recruited}</li><li>Shinies: ${n.shiny}</li><li>Dungeon medals: ${n.medals}</li></ul>`)
      : L('<p>기존 세이브를 읽을 수 없어 가져오지 않았습니다. 새 게임은 그대로 시작합니다.</p>', "<p>The old save couldn't be read, so nothing was brought over. Your new game starts as usual.</p>"));
  }

  // ── 도감의 바로 영입 ──
  // 도감 상세의 칸. 영입했던 기록이 없으면 빈 글
  const WHY = L({ owned: '이미 있는 포켓몬 (전설·환상은 같은 계열 포함)', money: '돈이 모자랍니다', run: '탐험 중' }, { owned: 'Already on your team (Legendaries: any of its line)', money: 'Not enough money', run: 'Exploring' });
  function legacyHtml(sp) {
    if (!Tw.save || !Le.recruited(Tw.save, sp)) return '';
    const why = Le.why(Tw.save, sp) || (Dungeon.run ? 'run' : null);
    return `<div class="row"><span class="grow"><b>${L('바로 영입', 'Recruit now')}</b> <span class="dim">Lv${EX.data.balance.start.level} · ₽${Le.price().toLocaleString()}${why ? ` · ${WHY[why] || ''}` : ''}</span></span><button class="btn sm" data-legacy="${sp}"${why ? ' disabled' : ''}>${L('영입', 'Recruit')}</button></div>`;
  }
  async function legacyBuy(sp) {
    if (Dungeon.run || !await UI.confirm(L('바로 영입', 'Recruit now'), `<div class="center">${portraitImg(sp, 'portrait big')}</div><p>${L(`₽${Le.price().toLocaleString()}을 내고 ${esc(jo(spName(sp), '을'))} 영입할까요? (가진 돈 ₽${Tw.save.money.toLocaleString()})`, `Recruit ${esc(spName(sp))} for ₽${Le.price().toLocaleString()}? (You have ₽${Tw.save.money.toLocaleString()})`)}</p>`, L('영입한다', 'Recruit'), L('그만둔다', 'Cancel'))) return;
    if (!Tw.legacyJoin(sp)) return;
    Tw.renderTown();
    UI.toast(L(`${jo(spName(sp), '이')} 동료가 되었습니다.`, `${spName(sp)} joined your team.`));
  }

  Object.assign(Tw, { askLegacy, legacyHtml, legacyBuy });
})(EX.town);
