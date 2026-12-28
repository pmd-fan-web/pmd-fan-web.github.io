// 화면 색: 어둡게(기본), 밝게, 기기 설정에 맞춤. 세이브가 아니라 이 기기에 남긴다. 색은 css/parts.css(어두운)와 css/light.css(밝은)
// 화면이 그려지기 전에 정해져야 하므로 index.html 의 머리에서 읽는다. 다른 파일의 함수는 함수 안에서만 쓴다
'use strict';

EX.view.skin = {
  BAR: { light: '#f3f3f6', dark: '#1a1a1c' },   // 휴대폰 브라우저의 위쪽 띠
  options: () => L([['dark', '어둡게'], ['light', '밝게'], ['auto', '기기 설정에 맞춤']], [['dark', 'Dark'], ['light', 'Light'], ['auto', 'Match device']]),
  get() { try { const v = localStorage.getItem('pmdex_skin'); return ['light', 'auto'].includes(v) ? v : 'dark'; } catch (e) { return 'dark'; } },
  set(v) { try { localStorage.setItem('pmdex_skin', v); } catch (e) { /* 저장하지 못해도 이번에는 바뀐다 */ } this.apply(v); },
  apply(v = this.get()) {
    const light = v === 'light' || (v === 'auto' && matchMedia('(prefers-color-scheme: light)').matches), bar = document.querySelector('meta[name=theme-color]');
    document.documentElement.classList.toggle('light', light);
    if (bar) bar.content = this.BAR[light ? 'light' : 'dark'];
  },
};
EX.view.skin.apply();
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => EX.view.skin.apply());
