// 레벨업 이펙트: 발밑에서 빛줄기가 솟고 머리 위에 LEVEL UP. 던전의 이펙트 목록(fx)에 { kind: 'levelup', c, n, at, dur } 로 들어 있다
'use strict';

EX.view.levelUp = {
  MS: 900, MIN: 600,          // 길이. 빠른 진행에서도 MIN 보다 짧아지지 않는다
  TALL: 38, ROW: 11, WIDE: 56, SHORT: 24,   // 도트 단위: 빛줄기의 높이, 글자 한 줄의 높이, 긴 글자와 짧은 글자의 폭
  COLORS: ['#7fd4ff', '#fff0a0', '#ffffff', '#fff0a0', '#7fd4ff'],   // 어느 바닥에서도 보이게: 가운데 흰빛, 바깥 하늘빛
  // 목록에 넣는다. 아직 빛나고 있는 포켓몬이면 오른 수만 더한다. 새로 넣었으면 true
  add(fx, c, at, spd) {
    const on = fx.find(f => f.kind === 'levelup' && f.c === c && at < f.at + f.dur);
    if (on) { on.n += 1; return false; }
    fx.push({ kind: 'levelup', c, n: 1, at, dur: Math.max(this.MIN, this.MS * spd) });
    return true;
  },
  // 빛. (x, y) 포켓몬의 가운데, size 몸의 칸 수
  light(ctx, k, x, y, size) {
    const foot = y + 9 * size, wide = 11 * size, out = 1 - clamp((k - 0.6) / 0.4, 0, 1), rise = 44 * size * Math.max(0, (k - 0.45) / 0.55) ** 2;
    ctx.save();
    // 발밑의 고리
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 0.9 * out * clamp(k * 8, 0, 1);
    ctx.beginPath(); ctx.ellipse(x, foot, wide * (0.5 + 0.7 * Math.min(1, k * 2.5)), 4 * size, 0, 0, 7); ctx.stroke();
    // 빛줄기: 가운데가 먼저, 높이. 위로 갈수록 옅다
    for (let i = 0; i < 5; i++) {
      const side = i - 2, p = clamp((k - Math.abs(side) * 0.05) / 0.3, 0, 1), tall = this.TALL * size * (1 - Math.abs(side) * 0.13) * (1 - (1 - p) ** 3), w = (side ? 3 : 5) * size;
      ctx.fillStyle = this.COLORS[i];
      for (let h = 0; h < tall; h += 4) { ctx.globalAlpha = 0.72 * out * (1 - h / (this.TALL * size * 1.05)); ctx.fillRect(Math.round(x + side * wide / 2.4 - w / 2), Math.round(foot - rise - h - 4), w, Math.min(4, tall - h)); }
    }
    // 떠오르는 빛 알갱이 (자리는 번호로 정한다: 게임의 난수를 쓰지 않는다)
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 8; i++) {
      const p = k * 1.5 - (i * 5 % 8) * 0.07; if (p <= 0 || p >= 1) continue;
      ctx.globalAlpha = Math.min(1, (1 - p) * 2); ctx.fillRect(Math.round(x + ((i * 7 % 9) - 4) * 2.9 * size), Math.round(foot - p * 42 * size), 2, 2);
    }
    ctx.restore();
  },
  // 이번 화면의 레벨업을 모두 그린다. where(c): { x, y 가운데, up 커진 만큼, size 몸의 칸 수 }
  // 새로 오른 것의 글자 자리를 정한다. 가까이서 함께 오르면 하나만 LEVEL UP 이고 나머지는 자기 머리 위에 짧게(Lv8). 겹치면 한 줄 위로
  place(at) {
    const fresh = at.filter(a => a.f.row === undefined); if (!fresh.length) return;
    const y = (a, row) => a.y - a.up - row * this.ROW, wide = a => (a.f.short ? this.SHORT : this.WIDE), set = a => a.f.row !== undefined;
    const near = (a, b, gap) => a !== b && Math.abs(a.x - b.x) < gap && Math.abs(a.y - b.y) < this.ROW * 3;
    for (const a of fresh) a.f.short = at.some(b => near(a, b, this.WIDE) && !b.f.short && (set(b) || fresh.indexOf(b) < fresh.indexOf(a)));
    for (const a of fresh.sort((b, c) => c.f.short - b.f.short)) {
      let row = 0; while (at.some(b => b !== a && set(b) && Math.abs(b.x - a.x) < (wide(a) + wide(b)) / 2 && Math.abs(y(b, b.f.row) - y(a, row)) < this.ROW)) row += 1;
      a.f.row = row;
    }
  },
  // 글자는 모두 빛 위에
  draw(ctx, fx, t, where) {
    const on = fx.filter(f => f.kind === 'levelup' && t >= f.at && t < f.at + f.dur && !f.c.dead); if (!on.length) return;
    const at = on.map(f => ({ f, k: (t - f.at) / f.dur, ...where(f.c) }));
    for (const a of at) this.light(ctx, a.k, a.x, a.y, a.size);
    this.place(at);
    for (const a of at) {
      ctx.globalAlpha = clamp((1 - a.k) * 5, 0, 1);
      EX.view.label.text(ctx, a.f.short ? `Lv${a.f.c.lv}` : a.f.n > 1 ? `LEVEL UP ×${a.f.n}` : 'LEVEL UP', a.x, a.y - 26 - a.up - a.f.row * this.ROW - 8 * (1 - (1 - Math.min(1, a.k * 2.5)) ** 2), { size: a.f.short ? 'mark' : 'hit', color: a.k < 0.12 ? '#ffffff' : '#ffe066' });
      ctx.globalAlpha = 1;
    }
  },
};
