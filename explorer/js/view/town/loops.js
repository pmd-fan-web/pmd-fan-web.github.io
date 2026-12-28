// 거점 화면: 회차 넘기기 (기록의 이야기 탭). 규칙은 systems/loops.js
'use strict';

(Tw => {
  const Lo = EX.systems.loops;
  const names = list => list.map(c => `${portraitImg(townLook(c), 'portrait xs', 'Normal', c.shiny)} ${esc(EX.systems.partner.nameOf(c))} <span class="dim">Lv${c.lv}</span>`).join(' · ');
  // 기록 화면의 칸: 지금 회차와 메달 수. 넘길 수 있을 때만 단추
  function loopHtml() {
    const s = Tw.save, last = esc(dungeonById(Lo.last()).n);
    return `<h3>${L('회차', 'Playthrough')}</h3><div class="row"><span class="grow"><b>${L(`${Lo.no(s)}회차`, `Playthrough ${Lo.no(s)}`)}</b> <span class="dim">· ${L(`하드모드 클리어 메달 ${Lo.medals(s)}개`, `Hard Mode clear medals: ${Lo.medals(s)}`)}</span>
      ${Lo.ready(s) ? '' : `<div class="dim">${L(`하드모드의 ${last} 클리어 시 다음 회차가 열립니다.`, `Clear ${last} on Hard Mode to open the next playthrough.`)}</div>`}</span>
      ${Lo.ready(s) ? `<button class="btn sm" data-act="loop-next">${L('다음 회차', 'Next playthrough')}</button>` : ''}</div>`;
  }
  const WHY = L({ run: '탐험 중에는 넘길 수 없습니다.', sos: '구조를 기다리는 동안에는 넘길 수 없습니다.', story: '아직 보지 않은 이야기가 있습니다.', gift: '받지 않은 퀘스트 보상이 있습니다.' },
    { run: "You can't start it during an exploration.", sos: "You can't start it while waiting for a rescue.", story: 'There is a story scene you have not seen yet.', gift: 'You have unclaimed quest rewards.' });
  // 사라지는 것과 남는 것을 나란히
  function sides() {
    const all = EX.systems.roster.all(Tw.save), kept = all.filter(Lo.hasMedal), B = EX.data.balance.start, ul = list => `<ul>${list.map(x => `<li>${x}</li>`).join('')}</ul>`;
    const gone = L(['이야기 진행과 퀘스트', '던전 클리어 기록 (일반·테마·하드모드)', `하드모드 클리어 메달이 없는 동료의 레벨 (Lv${B.level}로, ${all.length - kept.length}마리)`, '탐험 소모품: 회복약, 열매, 씨앗, 구슬, 던지는 도구, 부활씨 (가방과 창고)', `돈 (₽${B.money}로)`, '받은 임무'],
      ['Story progress and quests', 'Dungeon clear records (normal, theme, Hard Mode)', `Levels of teammates without a Hard Mode clear medal (to Lv${B.level}, ${all.length - kept.length} Pokémon)`, 'Consumables: medicine, berries, seeds, orbs, throwing items, Reviver Seeds (Bag and storage)', `Money (to ₽${B.money})`, 'Accepted missions']);
    const stay = L([`메달이 있는 동료의 레벨${kept.length ? `: ${names(kept)}` : ' (없음)'}`, '동료, 기술, 재능, IQ, 우정, 영양제로 올린 능력치', '전용 도구와 지닌 물건, 기술머신', '보물, 구미, 상자, 특훈 재료', '하드모드, 끝없는 던전, 청정의 탑', '도감, 업적, 탐험대 등급, 이로치, 기록, 마을 풍경과 음악'],
      [`Levels of teammates with a medal${kept.length ? `: ${names(kept)}` : ' (none)'}`, 'Teammates, moves, talents, IQ, friendship, vitamin boosts', 'Signature items, held items, TMs', 'Treasures, Gummis, boxes, training materials', 'Hard Mode, Endless Dungeon, Purity Tower', 'Dex, feats, team rank, shinies, records, town scenery and music']);
    return `<div class="duo pair"><section><h3>${L('사라지는 것', 'Lost')}</h3>${ul(gone)}</section><section><h3>${L('남는 것', 'Kept')}</h3>${ul(stay)}</section></div>`;
  }
  // 하드모드의 마지막 던전을 깬 결과에 더하는 줄. got: 메달을 새로 받은 동료들
  const medalLines = got => [...(got.length ? [`🎖 <b>${L('하드모드 클리어 메달', 'Hard Mode clear medal')}</b>: ${got.map(c => esc(Tw.monName(c.id))).join(', ')}`] : []),
    L('🔁 기록 → 이야기에서 다음 회차로 넘길 수 있다.', '🔁 You can start the next playthrough from Records → Story.')];
  async function loopDialog() {
    const s = Tw.save, why = Lo.block(s) || (Story.busy() || Story.pending() ? 'story' : null), to = Lo.no(s) + 1, title = L(`${to}회차로`, `To playthrough ${to}`);
    if (why === 'locked') return;
    if (why) { await UI.alert(title, `<p>${WHY[why]}</p>`); if (why === 'gift') Tw.checkQuests(); return; }
    if (!await UI.confirm(title, sides(), L('다음으로', 'Continue'), L('그만둔다', 'Cancel'))) return;
    if (!await UI.confirm(title, `<p class="warn">${L('되돌릴 수 없습니다. 넘길까요?', "This can't be undone. Start the next playthrough?")}</p>`, L('넘긴다', 'Start'), L('그만둔다', 'Cancel'))) return;
    if (Tw.save !== s || !Lo.next(s)) return;
    Tw.refreshDay(); Tw.persist(); Tw.goHome(); Tw.renderTown(); Story.check();
  }

  Object.assign(Tw, { loopHtml, loopDialog, medalLines });
})(EX.town);
