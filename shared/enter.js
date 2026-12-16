/* 홈에서 점 전환으로 들어오면, 전환의 마지막 화면(점 글자)을 먼저 덮어 두었다가 메뉴가 그려진 뒤에 부드럽게 걷는다.
   게임 페이지가 로드되는 동안 빈 화면·다른 화면이 비치지 않게 하는 용도. 홈이 넘겨 준 값이 없으면(직접 열기·학생 QR 등) 아무것도 안 한다. */
(function () {
  var img, t;
  try { img = sessionStorage.getItem('enterFx'); t = +sessionStorage.getItem('enterFxT'); sessionStorage.removeItem('enterFx'); sessionStorage.removeItem('enterFxT'); } catch (e) {}
  if (!img || Date.now() - t > 10000) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;z-index:99999;pointer-events:none;background:#0A0A0A url(' + img + ') center/100% 100% no-repeat' + (reduce ? '' : ';transition:opacity .3s ease-out');
  document.documentElement.appendChild(d);
  var gone = false;
  function out() {
    if (gone) return; gone = true;
    setTimeout(function () { d.style.opacity = 0; setTimeout(function () { d.remove(); }, reduce ? 0 : 350); }, 60); // 메뉴가 한 번 그려진 뒤에 걷는다(프레임이 멈춰도 걷히도록 타이머로)
  }
  var mo = new MutationObserver(function () { if (document.querySelector('.st-wrap')) { mo.disconnect(); out(); } });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(out, 3000); // 메뉴가 안 떠도 3초 뒤엔 걷는다
})();
