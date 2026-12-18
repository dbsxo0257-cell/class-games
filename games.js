// 게임 추가 방법: 1) games/<폴더>/index.html 로 게임을 만들고, 같은 폴더에 thumb.svg(미리보기 그림)를 둔다
//               2) 아래 목록에 한 줄 추가한다. 끝.
// desc는 한 줄(30자 안팎), modes는 할 수 있는 방식을 ' · '로 이어 쓴다.
// 각 게임 페이지에는 허브로 돌아가는 링크 <a href="../../index.html"> 를 넣는다.
const GAMES = [
  { title: '나인 멘즈 모리스', desc: '말 3개를 한 줄로 만들어 상대 말을 없애요.', modes: '컴퓨터 · 2명 · 개인전', path: 'games/nine-mens-morris/index.html', thumb: 'games/nine-mens-morris/thumb.svg' },
  { title: '블라인드 오목', desc: '돌이 전부 같은 색, 내 돌을 기억해 5개를 이어요.', modes: '컴퓨터 · 2명 · 개인전', path: 'games/blind-gomoku/index.html', thumb: 'games/blind-gomoku/thumb.svg' },
  { title: '일반 오목', desc: '정식 렌주룰 오목, 흑은 삼삼·사사·장목 금수.', modes: '컴퓨터 · 2명 · 개인전', path: 'games/gomoku/index.html', thumb: 'games/gomoku/thumb.svg' },
  { title: '텔레스트레이션', desc: '그림을 글로 맞히고, 글을 다시 그려요.', modes: '모둠전 · 단체전', path: 'games/picture-telephone/index.html', thumb: 'games/picture-telephone/thumb.svg' },
  { title: '양팔 저울', desc: '추를 올려 양쪽 저울을 맞춰요. 도전모드는 광물 무게를 추리해요.', modes: '혼자 풀기 · 개인전 · 모둠전 · 도전모드', path: 'games/scale/index.html', thumb: 'games/scale/thumb.svg' },
  { title: '컬러 코드', desc: '카드 속 2×2 색 칸이 판의 어디에서 왔는지 찾아요.', modes: '혼자 풀기 · 개인전 · 모둠전', path: 'games/color-code/index.html', thumb: 'games/color-code/thumb.svg' },
  { title: '충신과 역적', desc: '거짓말을 섞어 수를 등록하고 역적을 찾아내요.', modes: '단체전 · 숫자 만들기 연습', path: 'games/loyal-traitor/index.html', thumb: 'games/loyal-traitor/thumb.svg' },
  { title: '투자와 기부', desc: '지폐를 투자와 기부로 나눠 비밀로 내요. 대주주는 모으고 구두쇠는 피해요.', modes: '개인전 · 컴퓨터 연습', path: 'games/invest-donate/index.html', thumb: 'games/invest-donate/thumb.svg' },
  { title: '포인트 경매', desc: '비밀로 포인트를 써서 땅을 얻어요.', modes: '모둠전 · 컴퓨터 연습', path: 'games/point-auction/index.html', thumb: 'games/point-auction/thumb.svg' },
  { title: '숫자야구', desc: '숫자 3개를 스트라이크·볼로 추리해요.', modes: '혼자 풀기 · 대결전 · 개인전 · 모둠전', path: 'games/number-baseball/index.html', thumb: 'games/number-baseball/thumb.svg' },
  { title: '기억의 조각', desc: '그림을 잠깐 보고, 기억으로 문제를 맞혀요.', modes: '모둠전 · 혼자 연습', path: 'games/memory-pieces/index.html', thumb: 'games/memory-pieces/thumb.svg' },
  { title: '호러 레이스', desc: '응원 캐릭터를 몰래 정하고, 코인으로 12칸 레이스를 움직여요.', modes: '개인전 · 컴퓨터 연습', path: 'games/horror-race/index.html', thumb: 'games/horror-race/thumb.svg' },
  { title: '오델로', desc: '상대 돌을 끼워서 뒤집고, 판 위의 돌을 더 많이 차지해요.', modes: '컴퓨터·같은 화면 · 학생 대회', path: 'games/othello/index.html', thumb: 'games/othello/thumb.svg' },
  { title: '체스', desc: '기물을 움직여 상대 킹을 체크메이트로 몰아요. 시계도 쓸 수 있어요.', modes: '컴퓨터·같은 화면 · 학생 대회', path: 'games/chess/index.html', thumb: 'games/chess/thumb.svg' },
  { title: '헥사곤', desc: '숫자 19칸을 외우고, 뒤집힌 판에서 합이 맞는 일직선 세 칸을 찾아요.', modes: '혼자 연습 · 개인전', path: 'games/hexagon/index.html', thumb: 'games/hexagon/thumb.svg' },
  { title: '시크릿 넘버', desc: '내 번호는 나도 몰라요. 친구와 티켓을 내서 단서를 모으고, 반 전체가 모두의 번호를 알아내요.', modes: '학생 협동 · 연습', path: 'games/secret-number/index.html', thumb: 'games/secret-number/thumb.svg' },
  { title: '수식 하이로우', desc: '카드 숫자로 수식을 만들어 하이는 20, 로우는 1에 가깝게! 칩을 걸고 겨루는 모둠 게임이에요.', modes: '학생 모둠 · 연습 · 도전모드', path: 'games/equation-hilo/index.html', thumb: 'games/equation-hilo/thumb.svg' },
  { title: '하나 빼기', desc: '카드 2장을 내고 1장만 써요. 겹치지 않은 가장 낮은 숫자가 이겨요.', modes: '학생 모둠 · 연습', path: 'games/one-out/index.html', thumb: 'games/one-out/thumb.svg' },
];
