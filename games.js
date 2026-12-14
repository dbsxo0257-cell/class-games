// 게임 추가 방법: 1) games/<폴더>/index.html 로 게임을 만들고, 같은 폴더에 thumb.svg(미리보기 그림)를 둔다
//               2) 아래 목록에 한 줄 추가한다. 끝.
// 각 게임 페이지에는 허브로 돌아가는 링크 <a href="../../index.html"> 를 넣는다.
const GAMES = [
  { title: '나인 멘즈 모리스', desc: '말 3개를 한 줄로 만들어 상대 말을 없애요. 테스트(2명·컴퓨터) 또는 학생 개인전(QR, 짝짓기·리그전·토너먼트).', path: 'games/nine-mens-morris/index.html', thumb: 'games/nine-mens-morris/thumb.svg' },
  { title: '블라인드 오목', desc: '돌이 전부 같은 색! 내 돌이 어느 것인지 기억해서 5개를 이어 보세요. 테스트(컴퓨터·2명) 또는 학생 개인전(QR, 짝짓기·리그전·토너먼트).', path: 'games/blind-gomoku/index.html', thumb: 'games/blind-gomoku/thumb.svg' },
  { title: '일반 오목', desc: '정식 렌주룰 오목. 흑은 삼삼·사사·장목 금수! 테스트(컴퓨터·2명) 또는 학생 개인전(QR).', path: 'games/gomoku/index.html', thumb: 'games/gomoku/thumb.svg' },
  { title: '그림 전화', desc: '그림을 보고 글로 맞히고, 글을 보고 다시 그려요. 태블릿으로 모둠전·단체전(QR).', path: 'games/picture-telephone/index.html', thumb: 'games/picture-telephone/thumb.svg' },
  { title: '저울 연산', desc: '추를 올려 양쪽 저울을 맞춰요. 학생이 QR로 각자 풀기(개인전), 모둠 평균 순위(모둠전).', path: 'games/scale/index.html', thumb: 'games/scale/thumb.svg' },
  { title: '컬러 코드', desc: '카드 속 2×2 색 칸이 판의 어디에서 왔는지 찾아요. 학생이 QR로 각자 풀기·동시 경쟁(개인전), 모둠 평균 순위(모둠전).', path: 'games/color-code/index.html', thumb: 'games/color-code/thumb.svg' },
  { title: '충신과 역적', desc: '숫자 카드로 거짓말도 섞어 수를 등록하고, 역적을 찾아내요. 학생 QR 입장 단체 게임(감옥 투표·마지막 지목). 테스트는 숫자 만들기 연습.', path: 'games/loyal-traitor/index.html', thumb: 'games/loyal-traitor/thumb.svg' },
  { title: '포인트 경매', desc: '비밀로 포인트를 써서 땅을 얻어요. 한 줄 빙고나 가장 많은 땅이 승리! 학생 QR 입장 모둠전. 테스트는 컴퓨터 팀과 연습.', path: 'games/point-auction/index.html', thumb: 'games/point-auction/thumb.svg' },
  { title: '숫자야구', desc: '서로 다른 숫자 3개(4개도 가능)를 스트라이크·볼로 추리해요. 테스트(혼자 풀기·컴퓨터 대결), 학생 대결전(1대1 대회)·개인전·모둠전(QR).', path: 'games/number-baseball/index.html', thumb: 'games/number-baseball/thumb.svg' },
];
