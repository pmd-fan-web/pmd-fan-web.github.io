// 던전의 영입 창과 안내
'use strict';

EX.view.recruitPrompt = {
  // room: 팀에 자리가 있다. yes(함께 가는가), no() 는 고른 뒤에 부른다
  open(s, c, room, yes, no) {
    const n = spName(c.sp), lv = EX.systems.recruit.joinLevel(s, c);
    UI.open({
      title: L('동료가 되고 싶어 한다!', 'It wants to join you!'),
      html: `<div class="center">${portraitImg(c.sp, 'portrait big', 'Happy', c.shiny)}</div>
        <p class="center">${c.shiny ? '✨ ' : ''}${L(`${esc(jo(n, '이'))} 일어나서 동료가 되고 싶은 듯 이쪽을 보고 있다!`, `${esc(n)} got up and is looking at you, wanting to join!`)}</p>
        <p class="center dim">Lv${lv}</p>
        ${c.talents ? EX.view.talents.html(c) : ''}
        <p class="center dim">${room ? L('함께 가다 쓰러지거나 탐험이 실패하면 떠난다.', 'If it comes along, it leaves if it faints or the exploration fails.') : L('팀이 가득 차서 마을로 간다.', 'Your team is full, so it goes to town.')}</p>`,
      choices: [...(room ? [{ label: L('함께 간다', 'Come along'), fn: () => yes(true) }] : []), { label: L('마을로 보낸다', 'Send to town'), fn: () => yes(false) }, { label: L('거절한다', 'Decline'), fn: no }],
      cancel: false,
    });
  },
};
