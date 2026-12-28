// 기술 효과음: 이펙트 그림의 이름마다 소리 하나를 정하고, js/audio.js의 합성기로 낸다
// 순서: js/audio.js → 이 파일 → js/movefx.js. MoveFx가 이펙트를 넣는 자리에서 소리도 같은 목록(D.fx)에 같은 때(at)로 넣는다
//       → 화면에 그 그림이 처음 나오는 프레임에 소리가 난다 (빠른 모드·층 이동에서도 어긋나지 않는다)
// 타격 소리는 실제로 맞았을 때만 난다: 던전이 struck()으로 알려 준다. 그때 던전의 기본 타격음은 대신하거나 줄인다
'use strict';

const MoveSfx = (() => {
  // ── 소리 재료: 이름 → 겹치는 음들 ──
  // n(시작, 길이, 음량, 필터, 주파수, 끝 주파수, 커지는 시간, Q): 잡음 / o(시작, 길이, 음량, 파형, 주파수, 끝 배율, 커지는 시간): 음
  const n = (at, dur, vol, filter, freq, sweep, att, q) => ({ noise: true, at, dur, vol, filter, freq, sweep, att, q });
  const o = (at, dur, vol, type, freq, slide, att) => ({ at, dur, vol, type, freq, slide, att });
  const rep = (times, gap, f) => Array.from({ length: times }, (_, i) => f(i * gap, i)).flat();
  const SOUNDS = {
    // 몸으로 치는 것
    slash: [n(0, 0.14, 0.42, 'highpass', 6000, 1800, 0.02), o(0, 0.09, 0.07, 'sawtooth', 1500, 0.3)],
    claw: rep(3, 0.04, at => [n(at, 0.07, 0.36, 'highpass', 5000, 2200), o(at, 0.05, 0.06, 'sawtooth', 1100, 0.4)]),
    stab: [o(0, 0.07, 0.24, 'triangle', 1900, 0.2), n(0, 0.03, 0.4, 'highpass', 4500), o(0.02, 0.08, 0.2, 'sine', 240, 0.5)],
    bite: [n(0, 0.04, 0.4, 'bandpass', 1500, 900, 0, 2), o(0, 0.05, 0.12, 'square', 340, 0.5), n(0.075, 0.07, 0.6, 'bandpass', 1000, 400, 0, 2), o(0.075, 0.09, 0.18, 'square', 220, 0.4)],
    punch: [o(0, 0.17, 0.55, 'sine', 190, 0.3), n(0, 0.07, 0.42, 'lowpass', 1700, 500)],
    kick: [n(0, 0.05, 0.6, 'bandpass', 2600, 1200, 0, 1.5), o(0, 0.13, 0.45, 'sine', 300, 0.25)],
    press: [o(0, 0.32, 0.6, 'sine', 105, 0.4), n(0, 0.24, 0.5, 'lowpass', 600, 160)],
    body: [o(0, 0.13, 0.2, 'square', 150, 0.45), n(0, 0.12, 0.5, 'lowpass', 1100, 300), o(0, 0.12, 0.35, 'sine', 140, 0.5)],
    flurry: rep(4, 0.065, (at, i) => [o(at, 0.07, 0.4, 'sine', 230 - i * 15, 0.4), n(at, 0.04, 0.38, 'lowpass', 1900 - i * 200)]),
    bind: [n(0, 0.3, 0.4, 'bandpass', 450, 1500, 0.18, 2), o(0, 0.3, 0.09, 'sawtooth', 130, 1.8, 0.15), o(0.26, 0.08, 0.3, 'sine', 170, 0.5)],
    wing: rep(2, 0.12, at => n(at, 0.13, 0.75, 'bandpass', 900, 280, 0.035, 1.2)),
    lick: [o(0, 0.2, 0.22, 'sine', 260, 2.8, 0.05), n(0.05, 0.14, 0.14, 'bandpass', 900, 2400, 0.05, 2)],
    grab: [n(0, 0.1, 0.4, 'bandpass', 800, 2600, 0.03, 1.5), o(0.09, 0.07, 0.2, 'triangle', 700, 1.4)],
    throw: [n(0, 0.12, 0.35, 'bandpass', 600, 1600, 0.06), o(0.1, 0.22, 0.5, 'sine', 130, 0.4), n(0.1, 0.12, 0.4, 'lowpass', 900, 300)],
    scare: [o(0, 0.08, 0.14, 'square', 520, 1.9), n(0.02, 0.06, 0.3, 'highpass', 2500)],
    dig: rep(3, 0.05, at => [n(at, 0.09, 0.5, 'lowpass', 900, 250), o(at, 0.07, 0.25, 'sine', 120, 1.6)]),
    // 타입의 기운
    pop: [n(0, 0.15, 0.42, 'lowpass', 3200, 500), o(0, 0.13, 0.22, 'triangle', 520, 0.35)],
    fire: [n(0, 0.38, 0.5, 'lowpass', 500, 1900, 0.09), n(0, 0.34, 0.25, 'bandpass', 260, 420, 0.05), ...rep(4, 0.07, at => n(0.06 + at, 0.02, 0.3, 'highpass', 3500))],
    water: [n(0, 0.3, 0.45, 'bandpass', 2000, 500, 0.02, 0.9), o(0.03, 0.07, 0.2, 'sine', 480, 2.1), o(0.11, 0.07, 0.18, 'sine', 620, 2), o(0.19, 0.06, 0.12, 'sine', 780, 1.9)],
    zap: rep(5, 0.045, (at, i) => [o(at, 0.035, 0.15, 'sawtooth', i % 2 ? 1500 : 2300, 0.45), n(at, 0.03, 0.26, 'highpass', 5200)]),
    ice: [n(0, 0.07, 0.3, 'highpass', 7500), ...[2637, 3520, 3136, 4186].map((f, i) => o(i * 0.04, 0.2, 0.12, 'sine', f, 0.98))],
    gust: [n(0, 0.42, 0.75, 'bandpass', 350, 1700, 0.16, 1.6), n(0.1, 0.34, 0.3, 'bandpass', 900, 500, 0.1, 3)],
    leaf: rep(4, 0.05, (at, i) => n(at, 0.06, 0.4, 'bandpass', 3800 + (i % 2) * 1400, 2600, 0.012, 1.8)),
    goo: [o(0, 0.1, 0.32, 'sine', 170, 2.4), o(0.1, 0.12, 0.28, 'sine', 130, 2.8), n(0, 0.2, 0.3, 'lowpass', 650, 250)],
    rock: [...rep(3, 0.075, (at, i) => [n(at, 0.1, 0.55 - i * 0.13, 'lowpass', 950 - i * 180, 250), o(at, 0.07, 0.22, 'triangle', 210 - i * 30, 0.5)])],
    quake: [n(0, 0.95, 0.9, 'lowpass', 260, 90, 0.08), o(0, 0.9, 0.4, 'sine', 58, 0.7, 0.05), ...rep(5, 0.14, at => n(0.05 + at, 0.11, 0.45, 'lowpass', 520, 160))],
    psy: [o(0, 0.36, 0.17, 'sine', 560, 1.6, 0.1), o(0, 0.36, 0.17, 'sine', 577, 1.6, 0.1), o(0.12, 0.26, 0.1, 'triangle', 1130, 0.6, 0.08)],
    ghost: [o(0, 0.45, 0.22, 'triangle', 330, 0.55, 0.12), o(0, 0.45, 0.2, 'triangle', 349, 0.52, 0.12), n(0, 0.4, 0.18, 'bandpass', 700, 260, 0.15, 4)],
    dark: [o(0, 0.3, 0.13, 'sawtooth', 165, 0.45, 0.03), o(0, 0.3, 0.13, 'sawtooth', 175, 0.42, 0.03), n(0, 0.22, 0.4, 'lowpass', 800, 150)],
    dragon: [o(0, 0.36, 0.14, 'sawtooth', 98, 1.5, 0.05), o(0, 0.36, 0.13, 'square', 147, 1.4, 0.05), n(0, 0.36, 0.4, 'bandpass', 500, 1300, 0.06, 1)],
    metal: [o(0, 0.24, 0.12, 'square', 1245, 0.99), o(0, 0.32, 0.17, 'triangle', 1870, 0.99), o(0, 0.2, 0.1, 'sine', 3010, 0.99), n(0, 0.03, 0.4, 'highpass', 3500)],
    buzz: rep(2, 0.1, at => [o(at, 0.09, 0.13, 'sawtooth', 233, 1.1), o(at, 0.09, 0.12, 'sawtooth', 247, 1.05), n(at, 0.05, 0.2, 'bandpass', 2600, 1600, 0, 3)]),
    chime: [1319, 1760, 2217].map((f, i) => o(i * 0.05, 0.24, 0.17, 'sine', f)),
    note: [784, 988, 1175].map((f, i) => o(i * 0.08, 0.14, 0.2, 'triangle', f)),
    voice: rep(3, 0.09, (at, i) => o(at, 0.09, 0.13, 'square', 420 + i * 60, 1.35, 0.02)),
    coin: [o(0, 0.05, 0.11, 'square', 1319), o(0.05, 0.16, 0.11, 'square', 1976)],
    bubble: rep(4, 0.07, (at, i) => o(at, 0.06, 0.22, 'sine', [620, 840, 700, 980][i], 1.9)),
    // 쏘기·광선·큰 것
    shot: [o(0, 0.14, 0.13, 'square', 980, 0.35), o(0, 0.14, 0.18, 'triangle', 760, 0.4)],
    needle: rep(2, 0.045, at => [n(at, 0.06, 0.32, 'highpass', 5500, 3200), o(at, 0.05, 0.1, 'triangle', 2300, 0.55)]),
    spin: rep(3, 0.075, at => n(at, 0.075, 0.55, 'bandpass', 700, 1500, 0.03, 2)),
    bone: rep(2, 0.09, (at, i) => o(at, 0.05, 0.3, 'triangle', 720 - i * 140, 0.7)),
    beam: [o(0, 0.36, 0.13, 'sawtooth', 1250, 0.45), o(0, 0.36, 0.13, 'sawtooth', 1268, 0.44), o(0, 0.36, 0.1, 'square', 420, 0.6), n(0, 0.3, 0.14, 'highpass', 4500, 2500)],
    charge: [o(0, 0.3, 0.2, 'sine', 210, 3, 0.22), o(0, 0.3, 0.13, 'triangle', 316, 3, 0.22), n(0, 0.3, 0.15, 'bandpass', 500, 2600, 0.24, 2)],
    boom: [n(0, 0.75, 0.95, 'lowpass', 2000, 80), o(0, 0.55, 0.6, 'sine', 115, 0.25), n(0.12, 0.5, 0.35, 'lowpass', 700, 100)],
    nova: [n(0, 0.4, 0.5, 'bandpass', 300, 3200, 0.05, 1.2), o(0, 0.35, 0.3, 'sine', 130, 2.6, 0.04), o(0, 0.35, 0.1, 'triangle', 524, 2, 0.05)],
    bolt: [n(0, 0.05, 0.8, 'highpass', 2500), ...rep(3, 0.04, at => o(at, 0.04, 0.16, 'sawtooth', 2600, 0.3)), n(0.05, 0.55, 0.85, 'lowpass', 1500, 100), o(0.05, 0.4, 0.4, 'sine', 90, 0.5)],
    light: [1047, 1568, 2093, 2637].map((f, i) => o(i * 0.025, 0.5, 0.13, 'sine', f)).concat(n(0, 0.35, 0.18, 'highpass', 6000, 9000, 0.05)),
    whistle: [o(0, 0.17, 0.2, 'sine', 1900, 0.3, 0.03)],
    portal: [o(0, 0.45, 0.24, 'sine', 700, 0.15, 0.05), o(0, 0.45, 0.13, 'triangle', 720, 0.16, 0.05), n(0, 0.4, 0.3, 'bandpass', 2200, 200, 0.2, 3)],
    clock: rep(4, 0.13, (at, i) => [o(at, 0.03, 0.24, 'square', i % 2 ? 1500 : 2000), n(at, 0.02, 0.3, 'highpass', 5000)]).concat(o(0.52, 0.5, 0.2, 'triangle', 660, 0.5)),
    // 변화 기술
    ripple: rep(2, 0.12, (at, i) => o(at, 0.2, 0.2 - i * 0.07, 'sine', 392, 1.5, 0.05)),
    puff: rep(2, 0.09, at => n(at, 0.2, 0.4, 'bandpass', 1500, 600, 0.07, 1)),
    up: [523, 659, 784].map((f, i) => o(i * 0.055, 0.12, 0.2, 'triangle', f, 1.12)),
    down: [587, 466, 370].map((f, i) => o(i * 0.065, 0.13, 0.2, 'triangle', f, 0.86)),
    sleep: [o(0, 0.28, 0.22, 'sine', 494, 0.75, 0.08), o(0.26, 0.4, 0.2, 'sine', 370, 0.7, 0.1)],
    confuse: rep(4, 0.085, (at, i) => o(at, 0.085, 0.2, 'sine', i % 2 ? 620 : 440, i % 2 ? 0.7 : 1.45)),
    heal: [523, 659, 784, 988, 1319].map((f, i) => o(i * 0.05, 0.2, 0.19, 'sine', f)),
  };

  // 재료마다의 음량 보정: 합성해 잰 크기가 작은 것(좁은 잡음·짧은 음)을 다른 소리와 비슷하게 올린다
  const GAIN = { spin: 3.2, leaf: 2.6, wing: 2.4, fire: 1.7, zap: 1.8, gust: 1.8, rock: 1.9, buzz: 1.9, grab: 1.7, coin: 1.6, voice: 1.7, bubble: 1.6, bone: 1.6, note: 1.4, up: 1.4, down: 1.4, confuse: 1.4, dark: 1.6, dig: 1.4, bite: 1.5, bind: 1.3, puff: 1.6, boom: 0.8 };

  // ── 소리 표: 그림 이름 → [재료, 음높이, 길이, 음량] ──
  // '@hit'·'@shot': 어느 타입이나 쓰는 그림이라, 그림을 물들인 타입의 소리를 낸다 (아래 두 표)
  const HIT_OF = ['slash', 'pop', 'punch', 'gust', 'goo', 'rock', 'rock', 'buzz', 'ghost', 'metal', 'fire', 'water', 'leaf', 'zap', 'psy', 'ice', 'dragon', 'dark', 'chime'];
  // HIT_OF[0]: 타입 없는 기술 (진공베기)
  const SHOT_OF = { 3: 'gust', 8: 'ghost', 10: 'fire', 13: 'zap', 14: 'psy', 15: 'ice' };   // 없으면 shot
  const FX = {
    h_slash: ['slash'], h_claw: ['claw'], h_stab: ['stab'], h_bite: ['bite'], h_punch: ['punch'], h_kick: ['kick'], h_press: ['press'], h_dash: ['body'],
    h_bind: ['bind'], h_wing: ['wing'], h_flurry: ['flurry'], h_lick: ['lick'], h_grab: ['grab'], h_throw: ['throw'], h_scare: ['scare'], h_dig: ['dig'],
    h_pinch: ['bite', 1.25, 0.9], h_chop: ['punch', 1.4, 0.8], h_hit1: ['body', 1.25], h_hit2: ['body'], h_hit3: ['body', 0.85, 1.2],
    h_zap: ['zap'], h_psy: ['psy'], h_splat: ['goo'], h_heart: ['chime', 0.9], h_petal: ['leaf', 0.85, 1.3], h_bloom: ['chime', 0.75, 1.3], h_portal: ['portal'], h_cage: ['zap', 0.7, 1.5],
    h_pop1: ['@hit', 1.1, 0.85], h_pop2: ['@hit'], h_pop3: ['@hit', 0.9, 1.2],
    h_charge: ['charge'],
    s_orb: ['@shot', 1, 0.8, 0.7], s_drop: ['water', 1.3, 0.7, 0.7], s_rock: ['throw', 1.2, 0.7, 0.6], s_blob: ['goo', 1.3, 0.8, 0.7], s_gust: ['gust', 1, 0.8, 0.8], s_sound: ['voice'],
    s_needle: ['needle'], s_crescent: ['slash', 0.8, 1.1, 0.7], s_star: ['chime', 1.3, 0.7, 0.8], s_leaf: ['leaf', 1.15, 0.8, 0.8], s_coin: ['coin'], s_bone: ['bone'], s_note: ['note'],
    s_wisp: ['ghost', 1.4, 0.7, 0.8], s_shuriken: ['spin', 1.5], s_flower: ['chime', 1.1, 0.8, 0.7],
    b_30: ['beam'], f_30: ['fire', 1.15, 1.2], w_30: ['water', 0.9, 1.3], v_30: ['zap', 1.1, 1.2],   // 줄기는 길이별 그림의 첫 이름으로
    t_water: ['water', 0.75, 1.8], t_ice: ['ice', 0.9, 1.6], t_volt: ['zap', 0.95, 1.7], t_fire: ['fire', 0.95, 1.5], t_leaf: ['leaf', 0.95, 1.8], t_gust: ['gust', 1, 1.5], t_goo: ['goo', 0.85, 1.6],
    t_pulse: ['@hit', 1, 1.3, 0.8], t_blast: ['boom'], t_bubble: ['bubble', 1, 1.3], t_note: ['note', 1, 1.4], t_coin: ['coin', 1.1, 1.4],
    quake1: ['quake'], quake_core: ['press', 0.8, 1.2],
    x_boom: ['boom'], x_nova: ['nova'], x_bolt: ['bolt'], x_light: ['light'], x_pillar: ['fire', 0.75, 1.7], x_geyser: ['water', 0.7, 1.6], x_tornado: ['gust', 0.7, 2], x_roots: ['dig', 0.8, 1.8],
    x_tendrils: ['ghost', 0.7, 1.2], x_fall: ['press', 1.1], x_cut2: ['slash', 0.65, 2, 1.3], x_timestop: ['clock'],
    x_cry: ['voice', 1.3, 0.9, 0.8], x_wave: ['ripple'], x_powder: ['puff'],
    st_up1: ['up'], st_up2: ['up', 1.25, 1.35], st_down1: ['down'], st_down2: ['down', 0.8, 1.35], st_par: ['zap', 1.2, 0.8, 0.8], st_slp: ['sleep'], st_brn: ['fire', 1.2, 0.9, 0.8], st_psn: ['goo', 0.9, 1.1], st_cnf: ['confuse'], st_heal: ['heal'],
  };
  const PRE = { x_fall: 'whistle' };                 // 그림이 나오기 시작할 때(맞기 전)의 소리
  const TYPED_BODY = [4, 8, 9, 10, 11, 12, 13, 14, 15, 18];   // 몸으로 치는 기술도 이 타입이면 타입 소리를 작게 섞는다 (불꽃펀치 = 주먹 + 불)
  const WEIGHT = [null, [1.12, 0.88, 0.8], [1, 1, 1], [0.84, 1.2, 1.15]];   // 위력 단계 → 음높이·길이·음량
  const OVER = { up: ['up'], down: ['down2'], heal: ['heal'] };             // 변화 기술의 소리가 대신하는 던전의 소리 (그 밖은 상태 이상)
  // 타격 소리가 있을 때 던전의 타격음: 급소·효과 굉장·내가 맞음만 짧게 덧붙이고, 나머지는 내지 않는다
  const ACCENT = { crit: 'crit2', super: 'super2', hurt: 'hurt2', hit: null, weak: null };
  const ENABLED = false;   // 기술 효과음은 나중에 넣기로 해서 꺼 둔다 (2026-12-25). true로 바꾸면 다시 난다. 꺼져 있으면 던전의 예전 소리 그대로
  const LIFE = 300;    // 이 시간(ms) 안에 화면이 그려지지 않으면 소리를 버린다 (창을 가렸을 때 몰아서 나지 않게)

  // 그림 하나의 소리 → { name, pitch, len, vol }. tint: 그림을 물들인 타입 (0이면 기술의 타입)
  function soundOf(slot, d) {
    const pic = [].concat(slot.name)[0], e = FX[pic]; if (!e) return null;
    const type = slot.tint || d.tint, name = e[0] === '@hit' ? HIT_OF[type] : e[0] === '@shot' ? SHOT_OF[type] || 'shot' : e[0];
    return { name, pitch: e[1] || 1, len: e[2] || 1, vol: e[3] || 1 };
  }
  function item(s, d, at, sp, more) {
    const [p, l, v] = WEIGHT[d.tier || 2];
    return { kind: 'sound', at, dur: LIFE, name: s.name, key: s.name + ':' + (s.slot || 'shot'), pitch: s.pitch * p, len: s.len * l * (0.5 + 0.5 * sp), vol: s.vol * v, ...more };
  }

  // 쏘는 소리: 그림이 나오는 때 그대로. times: { charge, proj, jet }
  function shoot(list, d, times, sp) {
    if (!ENABLED) return;
    for (const k of ['charge', 'proj', 'jet']) { const s = d[k] && soundOf(d[k], d); if (s) list.push(item(s, d, times[k], sp)); }
  }
  // 맞을 때의 소리들: 자리마다 하나, 같은 재료는 한 번만. 칸·자기 발밑 소리(wait 없음)는 타격과 재료가 같아도 남긴다 (아무도 못 맞혀도 나야 한다)
  function hitSounds(d, withTile) {
    const out = [], add = (slot, wait) => { const s = d[slot] && soundOf(d[slot], d); if (s && !out.some(x => x.name === s.name && x.wait === wait)) out.push({ ...s, slot, wait }); };
    for (const k of ['hit', 'hit2', 'ground']) add(k, true);
    if (withTile) add('tile', false);
    add('self', false);
    const body = HIT_OF[d.tint], own = d.hit && FX[[].concat(d.hit.name)[0]];
    if (own && own[0][0] !== '@' && TYPED_BODY.includes(d.tint) && !d.status && !out.some(x => x.name === body)) out.push({ name: body, pitch: 1.1, len: 0.8, vol: 0.5, slot: 'hit', wait: true });
    return out;
  }
  // times: { hit, hit2, tile, fall } 그림이 나오는 때. tile: 칸마다의 그림 가운데 가장 먼저 나오는 때 (범위 기술은 칸마다 울리지 않고 한 번만) / fall: 떨어지는 그림이 나오기 시작하는 때
  function hit(list, d, targets, times, sp) {
    if (!ENABLED) return;
    const all = hitSounds(d, times.tile != null).filter(s => !s.wait || targets.length), k = 1 / Math.sqrt(all.length || 1);   // 한꺼번에 여럿이면 하나하나를 줄인다
    for (const s of all) {
      const over = !s.wait ? null : d.status ? OVER[s.name] || ['status'] : Object.keys(ACCENT);
      list.push(item({ ...s, vol: s.vol * k }, d, s.slot === 'tile' ? times.tile : s.slot === 'hit2' ? times.hit2 : times.hit, sp, s.wait ? { of: targets, hitAt: times.hit, over, wait: true, landed: 0, soft: 0 } : null));
    }
    const pre = d.ground && targets.length && PRE[d.ground.name];
    if (pre) list.push(item({ name: pre, pitch: 1, len: 1, vol: 1 }, d, times.fall, sp));
  }
  function aura(list, d, c, at, sp) {
    if (!ENABLED) return;
    const s = soundOf(d.aura, d);
    if (s) list.push(item(s, d, at, sp, { of: [c], hitAt: at, over: OVER[s.name] || ['status'] }));
  }

  // 던전이 tgt에게 name 소리를 내려 할 때: 기술의 소리가 대신하면 그 소리를 살리고, 던전이 덧붙일 소리 이름(또는 null)을 돌려준다
  function struck(list, tgt, name, at) {
    const mine = list.filter(f => f.kind === 'sound' && f.of && !f.copy && f.hitAt === at && f.of.includes(tgt) && f.over.includes(name));
    if (!mine.length) return name;
    for (const f of mine) if (f.wait) { f.landed++; if (name === 'weak') f.soft++; }
    return name in ACCENT ? ACCENT[name] : null;
  }
  // 연속기: 맞은 횟수만큼 되풀이한다. 여럿이 맞으면 가장 많이 맞은 쪽에 맞춘다
  // use: MoveFx.begin 의 번호. 주면 그 기술의 소리만
  function again(list, tgt, times, gap, use) {
    if (!ENABLED) return;
    for (const f of list.filter(f => f.kind === 'sound' && f.wait && !f.copy && f.of.includes(tgt) && (use == null || f.use === use))) {
      const from = f.times || 1; if (from >= times) continue;
      if (from === 1) f.len *= 0.75;   // 다음 대와 뭉치지 않게 짧게
      for (let i = from; i < times; i++) list.push({ ...f, copy: true, src: f, at: f.at + i * gap, pitch: f.pitch * (i % 2 ? 1.07 : 0.96), vol: f.vol * 0.9 });
      f.times = times;
    }
  }

  // 그 프레임에 소리를 낸다 (한 번만). force: 맞았는지 따지지 않는다 (이펙트 도감)
  function fire(f, force) {
    if (f.done) return; f.done = true;
    const hit = f.src || f;
    if (f.wait && !hit.landed && !force) return;
    const soft = hit.landed && hit.soft === hit.landed;   // 모두 효과가 별로: 작고 둔하게
    Sound.layers(f.key, SOUNDS[f.name], { pitch: f.pitch * (soft ? 0.85 : 1), len: f.len, vol: f.vol * (GAIN[f.name] || 1) * (soft ? 0.55 : 1) });
  }
  // 기술 하나에 정해진 소리 이름들 (이펙트 도감·점검용)
  function names(d) {
    const out = [];
    for (const k of ['aura', 'charge', 'proj', 'jet']) { const s = d[k] && soundOf(d[k], d); if (s) out.push(s.name); }
    if (d.ground && PRE[d.ground.name]) out.push(PRE[d.ground.name]);
    return [...new Set([...out, ...hitSounds(d, true).map(s => s.name)])];
  }
  return { ENABLED, FX, SOUNDS, GAIN, shoot, hit, aura, struck, again, fire, names };
})();
