// 파트너 고르기 창
'use strict';

EX.view.partnerPick = {
  // 표정 그림이 모자라면 붙이는 표시
  badge(sp) {
    const P = EX.systems.partner, f = P.faces(sp);
    return P.fewFaces(sp) ? `<i class="dim few-faces">${L('표정', 'Faces')} ${f.have}/${f.all}</i>` : '';
  },
  // heroSp: 주인공의 종, done(종), back: 주인공을 다시 고르기 (없으면 단추도 없다)
  open(heroSp, done, back) {
    const P = EX.systems.partner;
    EX.view.speciesPicker.open(done, P.candidates(heroSp, starterIds()), back, {
      title: L('파트너를 고르세요', 'Choose your partner'),
      ok: L('이 포켓몬과 함께 간다', 'Go with this Pokémon'),
      back: L('← 주인공 다시 고르기', '← Choose your Pokémon again'),
      note: L('이야기가 끝날 때까지 늘 함께 탐험합니다. 표정 숫자가 붙은 포켓몬은 없는 표정이 보통 얼굴로 나옵니다.', 'Your partner joins every expedition until the story ends. Pokémon with a face count show a normal face for missing expressions.'),
      badge: this.badge,
      detail: sp => (P.fewFaces(sp) ? `<p class="center warn">${L('표정 그림', 'Face portraits')} ${P.faces(sp).have}/${P.faces(sp).all}</p>` : ''),
    });
  },
};
