// 거점: 기술머신·교배기술·숙련·기술 설정
'use strict';

(Tw => {
  // 동료의 팀에서 보고 있는 포켓몬: 리더 또는 동료 (v0.91 기술머신, v0.93 캐릭터 화면 전체). 동료에서 빠지면 리더로 돌아간다
  Tw.tmTarget = null;
  const tmWho = () => (Tw.tmTarget != null && Tw.partyList().includes(Tw.tmTarget) ? Tw.tmTarget : Tw.save.current);
  // 가진 기술머신 목록 (가방 + 창고)
  function ownedTMs() {
    const ids = new Set([...Tw.save.bag.filter(b => ITEMS[b.id]?.tm).map(b => b.id), ...Object.keys(Tw.save.storage).filter(id => ITEMS[id]?.tm && Tw.save.storage[id] > 0)]);
    return [...ids].sort((a, b) => ITEMS[a].no - ITEMS[b].no);
  }
  // 기술 설정에서 고를 수 있는 기술: 지금 기술·지금 레벨까지 배우는 기술(진화 전·고른 모습 포함)·기술머신/교배기술로 배운 기술
  const knownMoves = (sp, ch) => [...new Set([...ch.moves, ...learnableUpTo(sp, ch.lv), ...(ch.form && DATA.species[ch.form] ? learnableUpTo(ch.form, ch.lv) : []), ...preEvos(sp).flatMap(p => learnableUpTo(p, ch.lv)), ...(ch.tms || [])])].filter(m => DATA.moves[m]);
  // 스케치한 기술을 지운다 (스케치 횟수가 하나 돌아온다)
  function dropSketch(id, ch, list, mid) {
    Tw.save.sketched[id] = list.filter(m => m !== mid);
    if (!Tw.save.sketched[id].length) delete Tw.save.sketched[id];
    ch.tms = (ch.tms || []).filter(m => m !== mid);
    const i = ch.moves.indexOf(mid);
    if (i >= 0) { if (ch.moves.includes(SKETCH)) ch.moves.splice(i, 1); else ch.moves[i] = SKETCH; }
    Tw.persist();
  }
  // 기술머신을 하나 써서 배운다. 기술 칸에 자리가 있으면 바로 넣고 true
  function spendTM(id, ch) {
    const it = ITEMS[id];
    const bi = Tw.save.bag.findIndex(b => b.id === id);
    if (bi >= 0) Tw.save.bag.splice(bi, 1); else { Tw.save.storage[id]--; if (Tw.save.storage[id] <= 0) delete Tw.save.storage[id]; }
    ch.tms = [...new Set([...(ch.tms || []), it.mv])];
    Progress.add('tms'); Progress.check();
    const room = ch.moves.length < 4;
    if (room) ch.moves.push(it.mv);
    Tw.persist();
    return room;
  }
  // 기술 칸 하나를 바꾼다
  function swapMove(ch, i, mid) { ch.moves[i] = mid; Tw.persist(); }

  // 숙련맥스를 써서 그 기술의 숙련도를 끝까지 채운다
  function fillMastery(id, mid) {
    Tw.takeItem('masterbook');
    Tw.save.mastery = Tw.save.mastery || {};
    const book = Tw.save.mastery[id] = Tw.save.mastery[id] || {};
    book[mid] = Math.max(book[mid] || 0, masteryNeed(mid, MASTERY_MAX));
    Sound.play('levelup'); Tw.persist();
  }
  // 교배기술머신을 하나 써서 배운다. 기술 칸에 자리가 있으면 바로 넣고 true
  function spendEggTM(ch, mid) {
    Tw.takeItem('eggtm');
    ch.tms = [...new Set([...(ch.tms || []), mid])];
    Sound.play('item');
    const room = ch.moves.length < 4;
    if (room) ch.moves.push(mid);
    Tw.persist();
    return room;
  }

  function saveMoves(ch, ids) { ch.moves = ids; Tw.persist(); }

  Object.assign(Tw, { tmWho, ownedTMs, knownMoves, dropSketch, spendTM, swapMove, fillMastery, spendEggTM, saveMoves });
})(EX.town);
