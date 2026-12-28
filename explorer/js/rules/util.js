// 규칙 층이 함께 쓰는 작은 계산
'use strict';

// 꺾은선 표 읽기: xs 는 오름차순, 범위 밖은 끝 값
EX.rules.curve = (xs, ys, x) => {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
  return ys[ys.length - 1];
};

// 난수: rng() 는 0 이상 1 미만. 결과는 0 ~ n-1
EX.rules.randInt = (rng, n) => Math.floor(rng() * n);

// 비중대로 하나 뽑기
EX.rules.pickWeighted = (rng, list, weightOf) => {
  let roll = EX.rules.randInt(rng, list.reduce((a, v) => a + weightOf(v), 0));
  return list.find(v => (roll -= weightOf(v)) < 0);
};

// { 값: [종…] } 표를 뒤집어 { 종: 값 } 으로
EX.rules.invert = table => Object.fromEntries(Object.entries(table).flatMap(([v, ids]) => ids.map(id => [id, v])));
