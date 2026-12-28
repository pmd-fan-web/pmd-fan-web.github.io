// 이야기 장면의 무대: 장소, 배우의 동작, 연출의 종류, 감정 표시 (표만. 그리기는 view/stage.js, view/stagebg.js)
// 대본(js/scenes.js)의 대사 줄 사이 표시가 이 표의 이름을 부른다:
//   { stage: 장소, cast: { 배우: [가로 자리 0~1, 보는 쪽 left/right/front/back, 앞뒤 px] }, time: 하늘 }   무대를 바꾸고 배우를 세운다 (배우: 'L' 'P' 'B' 도감 번호)
//   { do: [[배우, 동작, 값…], …] }   한 표시 안의 동작은 함께, 표시끼리는 차례로
//   { fx: 이름 } · { fx: [이름, 값] } · { wait: ms } · { sfx: 효과음 }   go: true 를 붙이면 끝나기를 기다리지 않고 다음 대사가 나온다
// 새 장소·동작·연출 = 이 표에 한 줄 (+ 그리는 법이 새로우면 view 쪽에 한 칸). 종·크기·생김새에 기대는 동작은 넣지 않는다
'use strict';

EX.data.stage = {
  W: 260, H: 104, GROUND: 84,          // 논리 크기와 발밑 높이
  DIR: { right: 2, left: 6, front: 0, back: 4 },   // 보는 쪽 → 그림의 줄
  EDGE: 22,                            // 무대 밖 (등장·퇴장하는 곳)
  SWAP_MS: 260,                        // 장소가 바뀔 때 어두워지는 시간
  // 하늘. open: 바깥 (time 으로 바꿀 수 있다) · dim: 배우에게 덮는 어둠
  skies: {
    day:   { open: true, top: '#7ec8ff', low: '#d4efff', grass: '#78c25a', path: '#d9b77a', sea: '#3f8fd0' },
    dusk:  { open: true, top: '#f08a5d', low: '#ffd59a', grass: '#8f9b52', path: '#c99d6a', sea: '#c7705a', dim: '#ff7a2014' },
    night: { open: true, top: '#0b1633', low: '#24427e', grass: '#2c4a35', path: '#5d5442', sea: '#16305e', dim: '#0b163344', stars: 40, moon: true },
    stars: { open: true, top: '#060a20', low: '#1b2f66', grass: '#243f33', path: '#4b4638', sea: '#122650', dim: '#0b163344', stars: 110 },
    tent:  { top: '#a8703f', low: '#e0b57e' },
    dark:  { top: '#1d1626', low: '#3d2f44', dim: '#0b163355' },
    cave:  { pal: true },
    void:  { top: '#050818', low: '#9fd4ff' },
  },
  // 장소: 하늘, 땅, 소품 [종류, 가로 자리, 값]. pal: 그 장면의 던전 색으로 칠한다
  places: {
    guildFront: { sky: 'day', ground: 'grass', props: [['sea'], ['tent', 0.5], ['torch', 0.3], ['torch', 0.7], ['bush', 0.06], ['bush', 0.95]] },
    guildHall:  { sky: 'tent', ground: 'wood', props: [['seam'], ['board', 0.22], ['lamp', 0.5], ['ladder', 0.86]] },
    masterRoom: { sky: 'tent', ground: 'rug', props: [['seam'], ['torch', 0.14], ['torch', 0.86], ['apples', 0.9], ['flag', 0.5]] },
    room:       { sky: 'dark', ground: 'wood', props: [['seam'], ['window', 0.5], ['bed', 0.3], ['bed', 0.7]] },
    hill:       { sky: 'stars', ground: 'grass', props: [['sea']] },
    mouth:      { sky: 'day', ground: 'pal', pal: true, props: [['trees'], ['cave', 0.84]] },
    bossRoom:   { sky: 'cave', ground: 'pal', pal: true, props: [['pillar', 0.1], ['pillar', 0.9], ['glow', 0.5]] },
    abyss:      { sky: 'void', ground: 'light', props: [['glow', 0.5]] },
  },
  BACK: ['sea', 'trees', 'seam'],   // 땅보다 먼저 그리는 소품
  ONCE: ['Hurt'],                    // 되풀이하지 않고 끝 모습에서 멈추는 그림
  PAL: ['#2b3a2a', '#4f7a4a', '#a9c98a', '#93b877'],   // 던전 색이 없을 때
  // 배우의 그림: 동작 이름 → 쓸 그림 (앞에서부터, 그 종에 있는 것). 모든 종에 있는 그림만 기본으로 쓴다
  anims: { stand: ['Idle', 'Walk'], walk: ['Walk', 'Idle'], sleep: ['Sleep', 'Idle', 'Walk'], hurt: ['Hurt', 'Idle', 'Walk'] },
  // 동작: args 는 값의 종류 (x 가로 자리 · side left/right · dir 보는 쪽이나 배우 · who 배우 · emote · inout in/out · num · pose anims 의 이름), ? 는 없어도 된다
  acts: {
    enter: { args: ['x', 'side?'], speed: 70, cast: 'in' },    // cast: 무대에 오르는 동작(in), 내려가는 동작(out)
    exit:  { args: ['side?'], speed: 70, cast: 'out' },
    show:  { args: ['x'], ms: 260, cast: 'in' },      // 그 자리에 나타난다 (문에서 나올 때)
    hide:  { args: [], ms: 260, cast: 'out' },         // 그 자리에서 사라진다 (문으로 들어갈 때)
    walk:  { args: ['x'], speed: 55 },
    run:   { args: ['x'], speed: 150 },
    face:  { args: ['dir'] },
    hop:   { args: [], ms: 300, up: 8 },
    hop2:  { args: [], ms: 520, up: 7, times: 2 },
    shake: { args: [], ms: 380, wide: 1.5 },
    nod:   { args: [], ms: 460, down: 2, times: 2 },
    bump:  { args: ['who'], speed: 170, gap: 0, ms: 320, far: 8, up: 4, sfx: 'weak' },   // gap: 두 몸집에 더하는 틈
    emote: { args: ['emote'], ms: 500, stay: 1100 },
    fade:  { args: ['inout'], ms: 1100 },
    grow:  { args: ['num'], ms: 1300 },
    pose:  { args: ['pose'] },
    sway:  { args: [], ms: 380, wide: 2 },                 // 한 번 휘청였다 바로 선다
    glint: { args: [], ms: 1000, peak: 0.12 },             // 둘레에 옅은 빛이 스몄다 사라진다
    aura:  { args: ['inout'], ms: 900, peak: 0.6 },        // 빛에 감싸인다 · 빛이 걷힌다
    dim:   { args: ['num'], ms: 1800 },                    // 그 진하기(0~1)까지 옅어진다
    sing:  { args: ['inout'] },                            // 머리 위에 ♪ 이 떠 있다 · 그친다
  },
  // 화면 연출
  fx: {
    dark:  { ms: 600 },
    clear: { ms: 600 },
    flash: { ms: 380 },
    quake: { ms: 520, wide: 3 },
    tint:  { ms: 700, arg: 'tint' },
    star:  { ms: 1500 },                // 별똥별 하나가 하늘을 가로지른다
    beam:  { ms: 1800, arg: 'x' },      // 그 자리에 빛줄기가 내려앉아 머문다
    unbeam: { ms: 1300 },               // 빛줄기가 흩어진다
  },
  tints: { none: null, gold: '#ffd86055', blue: '#4a7cff44', red: '#ff3a2a44', white: '#ffffff66' },
  // 대사의 표정에 따라 말하는 배우가 스스로 하는 것 [동작, 감정 표시]
  moods: {
    Surprised: ['hop', '!'], Joyous: ['hop2', 'note'], Angry: ['shake', 'angry'], Determined: ['hop', null],
    Worried: [null, 'sweat'], Sad: [null, 'dots'], Crying: ['shake', 'sweat'], Pain: ['shake', null], Dizzy: [null, 'dots'],
  },
  // 감정 표시: 5×7 점 그림과 색
  emotes: {
    '!':   { color: '#e0392b', dots: ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'] },
    '?':   { color: '#2f6fd0', dots: ['.###.', '#...#', '...#.', '..#..', '..#..', '.....', '..#..'] },
    dots:  { color: '#555555', dots: ['.....', '.....', '.....', '.....', '.....', '#.#.#', '.....'] },
    note:  { color: '#2a9a55', dots: ['..##.', '..#.#', '..#..', '..#..', '###..', '###..', '.#...'] },
    sweat: { color: '#3aa0e0', dots: ['..#..', '..#..', '.###.', '.###.', '#####', '#####', '.###.'] },
    angry: { color: '#d03030', dots: ['.#.#.', '##.##', '.....', '##.##', '.#.#.', '.....', '.....'] },
  },
};
