// 게임 추가 방법: 1) games/<폴더>/index.html 로 게임을 만들고, 같은 폴더에 thumb.svg(미리보기 그림)를 둔다
//               2) 아래 목록에 한 줄 추가한다. 끝.
// 각 게임 페이지에는 허브로 돌아가는 링크 <a href="../../index.html"> 를 넣는다.
const GAMES = [
  { title: '나인 멘즈 모리스', desc: '말 3개를 한 줄로 만들어 상대 말을 없애요. 2명, 컴퓨터, 방 코드 온라인 대결.', path: 'games/nine-mens-morris/index.html', thumb: 'games/nine-mens-morris/thumb.svg' },
  { title: '블라인드 오목', desc: '돌이 전부 같은 색! 내 돌이 어느 것인지 기억해서 5개를 이어 보세요.', path: 'games/blind-gomoku/index.html', thumb: 'games/blind-gomoku/thumb.svg' },
  { title: '그림 전화', desc: '그림을 보고 글로 맞히고, 글을 보고 다시 그려요. 태블릿으로 모둠·전체 대결.', path: 'games/picture-telephone/index.html', thumb: 'games/picture-telephone/thumb.svg' },
  { title: '저울 연산 (혼자)', desc: '추를 올려 양쪽 저울의 무게를 같게! 정해진 개수를 모두 써서 균형을 맞춰요.', path: 'games/scale-solo/index.html', thumb: 'games/scale-solo/thumb.svg' },
  { title: '저울 연산 (함께)', desc: '차례대로 추를 한 개씩 올리거나 빼서, 모두 함께 저울을 맞춰요. 방 코드 온라인.', path: 'games/scale-team/index.html', thumb: 'games/scale-team/thumb.svg' },
  { title: '컬러 코드', desc: '카드 속 2×2 색 칸이 판의 어디에서 왔는지 찾아요. 혼자, 돌아가며, 온라인(차례제·경쟁·협업).', path: 'games/color-code/index.html', thumb: 'games/color-code/thumb.svg' },
];
