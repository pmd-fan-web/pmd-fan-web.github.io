// 재능 뽑기의 식과, 세이브에 남기는 난수
'use strict';

EX.rules.talent = {
  // [레벨, [비중…]] 표를 레벨로 읽는다
  weights(table, lv) { const xs = table.map(r => r[0]); return table[0][1].map((_, k) => EX.rules.curve(xs, table.map(r => r[1][k]), lv)); },
  // 비중대로 자리 번호 하나 (비중은 소수여도 된다)
  index(weights, rng) {
    let r = rng() * weights.reduce((a, b) => a + b, 0);
    const i = weights.findIndex(w => (r -= w) < 0);
    return i >= 0 ? i : weights.findLastIndex(w => w > 0);
  },
  // 글 → 32비트 수 (FNV-1a)
  hash(text) { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return h >>> 0; },
  // 씨앗에서 이어지는 난수 (mulberry32). seed 를 세이브에 남기면 다시 불러와도 같은 값이 나온다
  stream(seed) {
    const out = { seed: seed >>> 0 };
    out.rng = () => {
      out.seed = (out.seed + 0x6D2B79F5) >>> 0;
      let t = out.seed;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return out;
  },
};
