// 거점 화면: 구미·영양제·사탕을 먹이고 특성을 바꾸는 창과 알림
'use strict';

(Tw => {
  function useGummy(id, who = Tw.save.current) {
    const got = Tw.eatGummy(id, who); if (!got) return;
    const { ups, gain, learned, stage } = got;
    const news = [gain ? `IQ +${gain}` : '', ...ups.map(([k, n]) => `${STAT_KO[k]} +${n}`), ...learned.map(r => `💡 ${EX.systems.skills.name(r)}`), stage ? L(`💛 우정 ${stage}단계`, `💛 Bond stage ${stage}`) : ''].filter(Boolean);
    UI.toast(L(`${jo(Tw.monName(who), '은')} ${jo(ITEMS[id].n, '을')} 먹었다! `, `${Tw.monName(who)} ate ${ITEMS[id].n}! `) + news.join(', '));
  }
  function useVitamin(id, who = Tw.save.current) {
    if (!Tw.takeVitamin(id, who)) return;
    const [n, , sn, v] = VITAMINS[id];
    UI.toast(L(`${jo(Tw.monName(who), '은')} ${jo(n, '을')} 먹었다! ${jo(sn, '이')} ${v} 올랐다!`, `${Tw.monName(who)} took ${n}! ${sn} rose by ${v}!`));
    Progress.check();
  }
  function useSitrus(who) {
    const up = Tw.eatSitrus(who); if (!up) return;
    UI.toast(L(`${jo(Tw.monName(who), '은')} ${jo(ITEMS.sitrus.n, '을')} 먹었다! 최대 HP가 ${up} 올랐다!`, `${Tw.monName(who)} ate ${ITEMS.sitrus.n}! Max HP rose by ${up}!`));
  }
  // 이상한사탕: 마을에서도 리더나 동료의 레벨을 1 올린다 (새로 배우는 기술은 빈 칸에, 나머지는 기술 설정에서)
  // 개수 고르기 창: 1~most, 결과 문구 (sum(c)). 그만두면 0
  function askCount(title, html, most, sum, ok = L('확인', 'OK')) {
    let inp = null;
    return new Promise(res => UI.open({ title: esc(title), html: html + `<div class="row"><input type="number" class="cnt-n" min="1" max="${most}" value="1" style="width:6em"> ${most >= 10 ? '<button class="btn sm ghost" data-cn="10">10</button> ' : ''}<button class="btn sm ghost" data-cn="${most}">${L('최대', 'Max')} ${most}</button> <span class="grow dim cnt-sum">${sum(1)}</span></div>`,
      onOpen: box => { inp = box.querySelector('.cnt-n'); const out = box.querySelector('.cnt-sum'), val = () => clamp(Math.floor(+inp.value) || 1, 1, most), upd = () => { out.textContent = sum(val()); };
        inp.oninput = upd; box.querySelectorAll('[data-cn]').forEach(b => b.onclick = () => { inp.value = Math.min(most, +b.dataset.cn); upd(); }); setTimeout(() => inp.select(), 50); },
      choices: [{ label: ok, fn: () => res(clamp(Math.floor(+inp.value) || 1, 1, most)) }, { label: L('그만둔다', 'Cancel'), fn: () => res(0) }], cancel: () => res(0) }));
  }
  async function useCandy(who = null) {
    if (!Tw.ownedCount('candy')) return;
    if (who == null) {
      const list = [Tw.save.current, ...Tw.partyList()];
      if (list.length > 1) {
        UI.open({ title: L('누구에게 먹일까요?', 'Feed whom?'), choices: list.map(id => ({ label: `${id === Tw.save.current ? '👑 ' : '🤝 '}${esc(Tw.monName(id))} <span class="dim">Lv${Tw.mon(id).lv}</span>`, disabled: Tw.mon(id).lv >= MAX_LEVEL, fn: () => setTimeout(() => useCandy(id), 0) })) });
        return;
      }
      who = Tw.save.current;
    }
    const ch = Tw.mon(who), sp = ch.sp;
    if (ch.lv >= MAX_LEVEL) { UI.toast(L('이미 최고 레벨입니다.', 'Already at max level.')); return; }
    // 여러 개를 한 번에 (v0.102 보강): 먹일 개수를 고른다 (가진 개수·최고 레벨까지)
    const most = Math.min(Tw.ownedCount('candy'), MAX_LEVEL - ch.lv);
    const n = await askCount(ITEMS.candy.n, `<p>${L(`${esc(Tw.monName(who))}에게 이상한사탕을 몇 개 먹일까요?`, `How many Rare Candies for ${esc(Tw.monName(who))}?`)} <span class="dim">(${L('가진 것', 'have')} ${Tw.ownedCount('candy')})</span></p>`, most, v => `Lv${ch.lv} → Lv${ch.lv + v}`, L('먹인다', 'Feed'));
    if (!n) return;
    for (let i = 0; i < n; i++) Tw.takeItem('candy');
    raiseLevel(who, n);
  }
  function raiseLevel(who, n) {
    const ch = Tw.mon(who), { learned, added } = Tw.gainLevels(who, n);
    Tw.renderTown();
    const rest = learned.filter(mid => !added.includes(mid));
    UI.alert(L('레벨 업!', 'Level up!'), `<div class="center">${portraitImg(townLook(ch), 'portrait big', 'Joyous', ch.shiny)}</div><p class="center">${L(`${esc(Tw.monName(who))}의 레벨이 올랐다!`, `${esc(Tw.monName(who))} leveled up!`)} <b>Lv${ch.lv}</b></p>
      ${added.length ? `<p class="center">${L('새 기술', 'New moves')}: ${added.map(mid => esc(DATA.moves[mid].n)).join(', ')}</p>` : ''}
      ${rest.length ? `<p class="center dim">${L('새로 배울 수 있는 기술', 'Moves you can now learn')}: ${rest.map(mid => esc(DATA.moves[mid].n)).join(', ')} ${L('(기술 설정에서 고르세요)', '(choose in move settings)')}</p>` : ''}
      ${Tw.evoOptions(who).some(e => e.ok) ? `<p class="center">${L('✨ 진화할 수 있어요! 동료 화면에서 진화하세요.', '✨ It can evolve! Evolve it on the Team screen.')}</p>` : ''}`);
  }
  async function changeAbility(aid) {
    const id = Tw.tmWho(), ch = Tw.mon(id), sp = ch.sp;
    const slot = DATA.species[sp].ab.find(a => a[0] === aid); if (!slot) return;
    const need = slot[1] ? 'abpatch' : 'abcapsule', it = ITEMS[need];
    if (!Tw.ownedCount(need)) { UI.alert(L('특성 바꾸기', 'Change Ability'), L(`<p>${it.icon} <b>${esc(jo(it.n, '이'))}</b> 필요합니다.</p><p class="dim">마을 상점에 가끔 진열되고, 던전에서 드물게 주울 수 있어요.</p>`, `<p>You need ${it.icon} <b>${esc(it.n)}</b>.</p><p class="dim">Sometimes sold at the town shop, and rarely found in dungeons.</p>`)); return; }
    const ok = await UI.confirm(L('특성 바꾸기', 'Change Ability'), L(`<p>${esc(Tw.monName(id))}의 특성을 <b>${esc(abilityName(Tw.entryAbility(sp, ch)))}</b> → <b>${esc(jo(abilityName(aid), '으로'))}</b> 바꿉니다.${slot[1] ? ' <span class="dim">(숨겨진 특성)</span>' : ''}</p>
      <p>${it.icon} ${esc(it.n)} 1개를 사용합니다. <span class="dim">(가진 개수 ${Tw.ownedCount(need)})</span></p>`, `<p>Change ${esc(Tw.monName(id))}'s Ability <b>${esc(abilityName(Tw.entryAbility(sp, ch)))}</b> → <b>${esc(abilityName(aid))}</b>.${slot[1] ? ' <span class="dim">(Hidden Ability)</span>' : ''}</p>
      <p>Uses 1 ${it.icon} ${esc(it.n)}. <span class="dim">(have ${Tw.ownedCount(need)})</span></p>`), L('바꾼다', 'Change'), L('그만둔다', 'Cancel'));
    if (!ok) return;
    Tw.setAbility(ch, need, aid);
    Tw.renderTown();
    UI.toast(L(`특성을 ${jo(abilityName(aid), '으로')} 바꿨습니다.`, `Changed the Ability to ${abilityName(aid)}.`));
  }

  Object.assign(Tw, { useGummy, useVitamin, useSitrus, askCount, useCandy, raiseLevel, changeAbility });
})(EX.town);
