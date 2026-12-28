// 던전 화면의 말풍선: 작은 초상화와 짧은 대사
'use strict';

EX.view.bubble = {
  MS: 3200, WIDTH: 120, LINE: 11, PAD: 5, FACE: 24,
  make(c, text, emo, at) {
    const face = new Image();
    face.src = Sprites.portrait(looksOf(c), emo, c.shiny);
    return { c, text, face, at };
  },
  wrap(ctx, text) {
    const rows = [''];
    for (const word of text.split(/(?<= )/)) for (const part of ctx.measureText(word).width > this.WIDTH ? [...word] : [word]) {
      if (ctx.measureText(rows.at(-1) + part).width > this.WIDTH && rows.at(-1)) rows.push('');
      rows[rows.length - 1] += part;
    }
    return rows;
  },
  // b: make 의 값, ox·oy: 카메라, W: 화면 폭, hero: 가리지 않을 주인공. 끝났으면 false
  draw(ctx, b, t, ox, oy, W, hero) {
    if (t < b.at) return true;
    if (t > b.at + this.MS || b.c.dead) return false;
    ctx.save();
    const dots = ctx.getTransform().a, label = EX.view.label; ctx.font = label.pick(dots, label.SIZE.talk, false, dots).font; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    b.rows = b.rows || this.wrap(ctx, b.text);
    const hasFace = b.face.complete && b.face.naturalWidth > 0, k = dots, size = b.face.naturalWidth;
    const face = hasFace ? size * Math.max(1, Math.round(this.FACE * k / size)) / k : 0, left = this.PAD + (hasFace ? face + 4 : 0);   // 초상화는 화면 픽셀의 정수배로
    const w = left + Math.max(...b.rows.map(r => ctx.measureText(r).width)) + this.PAD, h = this.PAD * 2 + Math.max(b.rows.length * this.LINE, face);
    const down = hero.y < b.c.y;   // 주인공이 위쪽에 있으면 아래에 띄운다
    const cx = b.c.x * TILE + TILE / 2 - ox, tip = (b.c.y + (down ? 1 : 0)) * TILE - oy + (down ? 8 : -6);
    const x = Math.round(clamp(cx - w / 2, 2, Math.max(2, W - w - 2))), y = Math.round(down ? tip + 5 : Math.max(2, tip - h - 5)), edge = down ? y + 1 : y + h;
    ctx.globalAlpha = clamp((b.at + this.MS - t) / 300, 0, 1);
    ctx.fillStyle = '#fffbea'; ctx.strokeStyle = '#4a3a22'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.rect(x + 0.5, y + 0.5, w, h); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 4, edge); ctx.lineTo(cx, edge + (down ? -6 : 5)); ctx.lineTo(cx + 4, edge); ctx.fill();
    if (hasFace) ctx.drawImage(b.face, x + this.PAD, y + this.PAD, face, face);
    ctx.fillStyle = '#2a2016';
    b.rows.forEach((r, i) => ctx.fillText(r, x + left, y + this.PAD + i * this.LINE));
    ctx.restore();
    return true;
  },
};
