// 온라인 대역: 새 게임은 온라인을 쓰지 않는다 (로그인·클라우드 세이브·접속 표시·구조 게시판·랭킹·통계)
// 기존 게임의 js/online.js 와 이름이 같은 함수를 두되 서버에 연결하지도, 브라우저에 적지도 않는다.
//  - enabled·loggedIn 이 늘 false 라서 main.js 가 온라인 화면을 숨기고 서버 일을 건너뛴다
//  - 그래도 불리면 '꺼져 있음' 오류로 끝난다 (부르는 쪽은 서버가 막힌 것으로 처리한다)
'use strict';

const Online = (() => {
  const off = async () => { throw { code: 'online-off', message: 'online is off' }; };
  const nothing = async () => {};
  return {
    PRESENCE_MIN: 30, ONLINE_WINDOW: 61, RANK_TOP: 10,
    enabled: () => false, loggedIn: () => false, serverDown: () => true, nameTaken: () => false,
    uid: () => null, userId: () => '', name: () => '',
    why: () => L('온라인 기능은 아직 없어요.', 'Online features are not available yet.'),
    cleanName: n => String(n || '').slice(0, 16) || L('익명의 탐험대', 'Anonymous Team'),
    init: async () => false, isAdmin: async () => false, onChange() {}, watchSOS: () => () => {},
    touchPresence: nothing, noteMinute() {}, flushDiag: nothing, signOut: nothing, releaseSOS: nothing, deleteSOS: nothing,
    onlineCount: off, signUp: off, signIn: off, setName: off, deleteAccount: off,
    fetchCloud: off, pushCloud: off, clearCloud: off,
    postSOS: off, listSOS: off, takeSOS: off, getSOS: off, findMySOS: off, findSOSById: off, probeSOS: off, myThanked: off, claimRescue: off, thankSOS: off,
    voteStarter: off, starterRanks: off, voteEnding: off, endingStats: off,
    submitEndless: off, endlessRanks: off, endlessMyRank: off, deleteEndlessRank: off,
  };
})();
