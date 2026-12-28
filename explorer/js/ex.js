// 새 게임의 이름공간. 층마다 칸 하나, 아래층부터. 아래층은 위층을 부르지 않는다
'use strict';

// dungeon 과 town 은 복사한 dungeon.js·main.js 에서 나눈 파일들이 함께 쓰는 칸이다. 상태와, 다른 파일이 쓰는 함수가 들어 있다
window.EX = { data: {}, rules: {}, systems: {}, view: {}, dungeon: {}, town: {} };
