// Z기술·다이맥스 기술·거다이맥스 기술의 이펙트: 표(data/bigfx.js)의 한 줄을 던전의 이펙트 목록에 넣는다. 그리기는 기술 이펙트(MoveFx.draw)가 한다
// 바탕 기술의 이펙트 위에 덧붙는다. 던전이 기술이 맞는 때를 정한 뒤에 부른다
'use strict';

EX.view.bigFx = (() => {
  const T = EX.data.bigFx;
  // 전용 시트(data/bigsheets.js)를 기술 이펙트의 시트 표에 더한다. 던전에 들어갈 때 부른다 (그 뒤 MoveFx.preload 가 함께 받아 둔다)
  let loaded = false;
  function load() { if (!loaded) { Object.assign(FX_SHEETS, EX.data.bigSheets); loaded = true; } }
  // 이 기술의 줄: 거다이맥스 기술(fx) → 다이맥스 기술(타입) → Z기술(타입) → 다이맥스한 채 쓰는 변화 기술(다이월)
  function rowOf(move, user) {
    if (move.fx && T.own[move.fx]) return [...T.lead.max, ...T.own[move.fx]];
    if (move.max) return [...T.lead.max, ...(T.max[move.t] || T.max[1])];
    if (move.big) return [...T.lead.z, ...(T.z[move.t] || T.z[1])];
    return user.big ? T.max.guard : null;
  }
  const sheet = (name, tint, scale, x, y, dy, at, sp, clip) => { const m = FX_SHEETS[name]; return { kind: 'sheet', big: true, clip, name, tint, scale, x, y, dy, at, dur: m.n * m.ms * sp, ms: m.ms * sp }; };
  // 맞는 자리의 큰 그림을 그릴 칸들 (MoveFx.draw 의 clip): 벽을 덮지 않는다. open(x, y): 벽이 아닌 칸
  // 맞는 칸의 윗줄보다 위는 모두 그린다 (솟는 기둥·떨어지는 것). 윗줄부터 아래는 벽이 아닌 칸만, 맞는 칸 바로 뒤의 세 칸은 벽이어도 그림이 그 앞에 선다
  function tiles(c, open) {
    const R = T.CLIP, out = [];
    for (let y = c.y - 2 * R; y <= c.y + R; y++) for (let x = c.x - R; x <= c.x + R; x++) {
      if (y < c.y - 1 || open(x, y) || (y < c.y && Math.abs(x - c.x) <= 1)) out.push([x, y]);
    }
    return out;
  }
  // list 이펙트 목록, at 맞는 때, sp 빠르기, open 벽이 아닌 칸인가 (없으면 가리지 않는다). 넣었으면 true
  function hit(list, move, user, targets, at, sp, open) {
    const row = rowOf(move, user); if (!row) return false;
    load();
    for (const [on, name, size = 1, hue, wait = 0] of row) {
      const [who, dy] = T.on[on], tint = hue === 'raw' ? 0 : hue || move.t, when = at + wait * sp;
      for (const c of who === 'user' ? [user] : targets) list.push(sheet(name, tint, size, c.x, c.y, dy, when, sp, who === 'target' && open ? tiles(c, open) : undefined));
    }
    list.push({ kind: 'flash', at, dur: T.FLASH * sp, color: TYPE_COLORS[(move.t || 1) - 1] });
    return true;
  }
  return { load, hit, rowOf, places: () => Object.keys(T.on) };
})();
