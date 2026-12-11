// Firebase 웹 앱 설정. 비밀번호가 아니다(웹 앱에는 원래 그대로 노출되는 값). 접근 제한은 database.rules.json 규칙이 맡는다.
// null 로 바꾸면 "연습 모드"(같은 컴퓨터의 브라우저 탭끼리만 연결)로 동작한다.
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyA_ZtsHzdXWWiVNfpum1FIjtVWC9vcDz2U",
  authDomain: "games-tele.firebaseapp.com",
  databaseURL: "https://games-tele-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "games-tele",
  appId: "1:998147721754:web:5f1c2710813c23a38fdfa3"
};
