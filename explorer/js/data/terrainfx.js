// 필드의 바닥 연출 (표만. 그리기는 view/terrainfx.js). 필드 종류는 defs/dungeons.js 의 TERRAINS 와 같은 이름을 쓴다
// 그림은 기술 이펙트 시트(js/fxsheets.js, js/movefx.js)를 그대로 쓴다: 바닥 칸에 드문드문 그 그림이 피어난다
// 새 필드 = kinds 에 한 줄: 바닥 색과, 피어나는 그림들
'use strict';

EX.data.terrainFx = {
  IN_MS: 650, OUT_MS: 550,     // 깔릴 때 퍼지는 시간, 사라질 때 옅어지는 시간
  REACH: 15,                   // 깔릴 때 퍼지는 반지름 (칸)
  PULSE_MS: 2800, PULSE: 0.14, // 깔려 있는 동안 바닥 색이 숨 쉬는 주기와 폭
  RING: 2,                     // 퍼지는 고리의 굵기 (도트)
  kinds: {
    // tint 바닥 색, fill 바닥 색의 세기, ring 퍼지는 고리의 색, rest 한 칸에서 그림이 한 번 피고 쉬는 시간(ms), slow 그림의 느리기(1 = 기술과 같은 빠르기), show 그림의 세기
    // sheets: [시트 이름, 색(타입 번호: movefx.js 의 타입 색), 크기, 칸 가운데에서 아래로 내리는 도트]. 칸마다 하나를 골라 쓴다
    // 눈에 거슬리지 않게: 작은 그림 하나를 드문드문, 천천히, 옅게
    grassy:   { tint: '#1f9d35', fill: 0.3,  ring: '#d6ff9a', rest: 9000, slow: 2,   show: 0.7,  sheets: [['t_leaf', 12, 0.8, 6]] },
    electric: { tint: '#ffe600', fill: 0.26, ring: '#ffffff', rest: 8000, slow: 1.2, show: 0.75, sheets: [['t_volt', 13, 0.8, 4]] },
    misty:    { tint: '#ff9ad6', fill: 0.3,  ring: '#ffffff', rest: 8000, slow: 2.4, show: 0.8,  sheets: [['st_cnf', 18, 0.7, 20]] },
    psychic:  { tint: '#7a2be0', fill: 0.34, ring: '#f3d0ff', rest: 9000, slow: 2.2, show: 0.7,  sheets: [['t_pulse', 8, 0.8, 6]] },
  },
};
