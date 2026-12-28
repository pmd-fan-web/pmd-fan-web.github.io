// 주인공과 파트너. s.hero, s.partner 는 개체 id (첫 인자 s 는 세이브)
// 리더와 파트너는 언제나 바꿀 수 있다. 주인공은 바뀌지 않고, 파트너가 되지 못한다
// 엔딩 전: 파트너는 늘 동행, 파트너가 쓰러지면 탐험 실패. 엔딩 뒤에는 풀린다
// 혼자 들어가는 던전(로그라이크·끝없는 던전·오늘의 도전)은 엔딩 전에도 혼자 들어간다
'use strict';

EX.systems.partner = {
  hero: s => EX.systems.roster.find(s, s && s.hero),
  mon: s => EX.systems.roster.find(s, s && s.partner),
  ended: s => !!(s && (s.endingSeen || (s.cleared && s.cleared[EX.data.story.ending]))),
  is: (s, id) => !!id && !!s && s.partner === id,
  mustJoin(s, id) { return this.is(s, id) && !this.ended(s) && !!this.mon(s); },
  // 이 포켓몬이 쓰러지면 탐험이 끝나는가 (c: 던전의 탐험대원)
  vital(s, run, c) { return !!c && !!c.ally && run.mode === 'normal' && this.mustJoin(s, c.mon); },
  // 이어 할 때 쓰러진 채로 둘 것인가 (x: 저장된 탐험대원). 엔딩 전의 파트너는 리더처럼 HP 1 로 일어선다
  staysDown(s, run, x) { return !!x.fainted && !this.vital(s, run, { ally: true, mon: x.mon }); },

  // 데려갈 동료: 엔딩 전의 파트너가 빠져 있으면 맨 앞에 넣는다
  party(s, max) {
    const ids = [...new Set(s.party || [])].filter(id => EX.systems.roster.find(s, id) && id !== s.current);
    const p = s.partner !== s.current && this.mustJoin(s, s.partner) ? s.partner : null;
    return (p && !ids.slice(0, max).includes(p) ? [p, ...ids.filter(id => id !== p)] : ids).slice(0, max);
  },
  // 동료 하나를 팀에 넣는다. 자리가 없으면 false
  put(s, id, max) {
    const now = this.party(s, max);
    if (now.length >= max || now.includes(id) || id === s.current || !EX.systems.roster.find(s, id)) return false;
    s.party = [...now, id];
    return true;
  },
  // 리더를 바꾼다. 팀에 있던 동료면 전의 리더와 자리를 맞바꾸고, 팀 밖의 동료면 전의 리더가 빠진다
  lead(s, id, max) {
    if (id === s.current || !EX.systems.roster.find(s, id)) return false;
    s.party = (s.party || []).map(x => (x === id ? s.current : x));
    s.current = id;
    s.party = this.party(s, max);
    return true;
  },
  canPair(s, id) { return s.partner !== id && s.hero !== id && !!EX.systems.roster.find(s, id); },
  // 파트너를 바꾼다. 새 파트너가 팀 밖에 있으면 들어온다: 빈자리에, 없으면 전의 파트너 자리에, 그것도 없으면 맨 끝 자리에
  pair(s, id, max) {
    if (!this.canPair(s, id)) return false;
    const now = this.party(s, max), old = now.indexOf(s.partner);
    if (id !== s.current && !now.includes(id)) now[now.length < max ? now.length : old >= 0 ? old : max - 1] = id;
    s.partner = id; s.party = now;
    return true;
  },
  // 팀을 통째로 바꾼다 (팀 프리셋)
  setTeam(s, lead, party, max) {
    s.current = lead;
    s.party = party.slice();
    s.party = this.party(s, max);
  },

  // ── 고르기 ──
  candidates: (heroSp, all) => all.filter(sp => +sp !== +heroSp),
  // 표정 그림의 수 { have, all }
  faces: sp => ({ have: Object.values(EMOTIONS).filter(k => (DATA.species[sp].em || '').includes(k)).length, all: Object.keys(EMOTIONS).length }),
  fewFaces(sp) { const f = this.faces(sp); return f.have < f.all; },
  join(s, sp, lv) {
    const mon = EX.systems.roster.add(s, EX.systems.roster.make(sp, lv));
    s.partner = mon.id;
    s.party = [mon.id, ...(s.party || [])];
    return mon;
  },
  // 불러온 세이브를 맞춘다. 주인공이 없던 세이브는 지금 리더가 주인공이다
  fix(s) {
    const has = id => !!EX.systems.roster.find(s, id);
    if (!has(s.hero)) s.hero = s.current;
    if (!has(s.partner) || s.partner === s.hero) s.partner = null;
  },

  // ── 이야기 ──
  // 화자 'L': 지금 리더. 파트너가 리더이면 주인공 (혼자 묻고 답하지 않게)
  speakerL(s) { const c = EX.systems.roster.leader(s); return c && this.is(s, c.id) && this.hero(s) ? this.hero(s) : c; },
  nameOf: mon => mon.nick || spName(mon.sp),
  // 우정 단계 1~5
  bondStage: mon => EX.systems.iq.stage(mon),
};
