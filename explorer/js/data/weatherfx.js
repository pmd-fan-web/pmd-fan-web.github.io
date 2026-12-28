// 날씨의 화면 연출 (표만. 그리기는 view/weatherfx.js). 날씨 종류는 defs/dungeons.js 의 WEATHERS 와 같은 이름을 쓴다
// 새 날씨 = kinds 에 한 줄: 화면에 덧입히는 색, 떨어지거나 흐르는 알갱이, 바닥에 드문드문 피는 기술 이펙트 그림
'use strict';

EX.data.weatherFx = {
  FADE_MS: 600,   // 날씨가 바뀔 때 앞의 것이 옅어지고 새것이 짙어지는 시간
  kinds: {
    // wash: [화면에 덧입히는 색, 세기]
    // drops: n 개수, color 색, w·h 크기(도트), vx·vy 빠르기(도트/ms), sway 옆으로 흔들리는 폭, slant 빗줄기처럼 기울여 긋는 길이(없으면 네모), puff 둥글고 가장자리가 옅은 덩이
    // ground: 바닥에 피는 그림 (필드와 같은 틀: rest 쉬는 시간, slow 느리기, show 세기, sheets [시트, 색(타입 번호), 크기, 아래로 내리는 도트])
    sun:   { wash: ['#ffbe46', 0.1],  drops: { n: 12, color: 'rgba(255,250,215,0.8)', w: 2, h: 2, vx: 0.004, vy: -0.006, sway: 4 },
             ground: { rest: 12000, slow: 2, show: 0.7, sheets: [['st_cnf', 13, 0.6, 18]] } },
    hsun:  { wash: ['#ff9a2e', 0.17], drops: { n: 20, color: 'rgba(255,246,200,0.85)', w: 2, h: 2, vx: 0.006, vy: -0.012, sway: 5 },
             ground: { rest: 12000, slow: 1.6, show: 0.6, sheets: [['t_fire', 10, 0.6, 6]] } },
    rain:  { wash: ['#5a78b4', 0.08], drops: { n: 60, color: 'rgba(170,200,255,0.55)', w: 1, h: 1, vx: -0.15, vy: 0.45, sway: 0, slant: 9 },
             ground: { rest: 10000, slow: 0.8, show: 0.6, sheets: [['t_water', 11, 0.55, 6]] } },
    hrain: { wash: ['#3c5aa0', 0.16], drops: { n: 120, color: 'rgba(170,200,255,0.6)', w: 1, h: 1, vx: -0.24, vy: 0.6, sway: 0, slant: 12 },
             ground: { rest: 5000, slow: 0.8, show: 0.65, sheets: [['t_water', 11, 0.6, 6]] } },
    sand:  { wash: ['#be9650', 0.16], drops: { n: 45, color: 'rgba(250,225,170,0.6)', w: 6, h: 1, vx: 0.2, vy: 0.01, sway: 5 } },
    hsand: { wash: ['#b4823c', 0.24], drops: { n: 80, color: 'rgba(250,220,160,0.7)', w: 9, h: 1, vx: 0.32, vy: 0.02, sway: 6 },
             ground: { rest: 9000, slow: 1.2, show: 0.5, sheets: [['t_gust', 5, 0.7, 6]] } },
    snow:  { wash: ['#dcebff', 0.08], drops: { n: 55, color: 'rgba(255,255,255,0.85)', w: 2, h: 2, vx: 0.01, vy: 0.03, sway: 8 } },
    hail:  { wash: ['#c8dcff', 0.12], drops: { n: 70, color: 'rgba(235,245,255,0.9)', w: 2, h: 3, vx: -0.03, vy: 0.16, sway: 2 },
             ground: { rest: 9000, slow: 1, show: 0.6, sheets: [['t_ice', 15, 0.6, 6]] } },
    fog:   { wash: ['#c8cdd7', 0.2],  drops: { n: 12, color: 'rgba(240,243,250,0.07)', w: 110, h: 26, vx: 0.008, vy: 0, sway: 6, puff: 1 } },
    hfog:  { wash: ['#c8cdd7', 0.32], drops: { n: 18, color: 'rgba(240,243,250,0.09)', w: 120, h: 30, vx: 0.01, vy: 0, sway: 6, puff: 1 } },
    wind:  { wash: ['#7fa0c8', 0.08], drops: { n: 26, color: 'rgba(225,240,255,0.5)', w: 10, h: 1, vx: 0.42, vy: -0.03, sway: 3 },
             ground: { rest: 9000, slow: 1.2, show: 0.5, sheets: [['t_gust', 3, 0.7, 6]] } },
  },
};
