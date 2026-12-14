// 호러 레이스 캐릭터 그림 (32x32 도트). 게임 화면과 게임 방법 설명이 같이 쓴다.
(function (root) {
  const CH = ['강시', '미라', '드라큘라', '좀비', '유령'];
  const CLR = ['#5b8def', '#d8c690', '#d0385a', '#7fc15a', '#cfd8ff'];
  const ART = [
    '<rect x="8" y="2" width="16" height="6" fill="#1b1b2f"/><rect x="9" y="8" width="14" height="12" fill="#9bc6b5"/><rect x="14" y="8" width="4" height="9" fill="#f5d442"/><rect x="15" y="10" width="2" height="5" fill="#d33"/><rect x="11" y="12" width="2" height="2" fill="#111"/><rect x="19" y="12" width="2" height="2" fill="#111"/><rect x="7" y="20" width="18" height="10" fill="#2c4c8c"/><rect x="2" y="21" width="5" height="3" fill="#9bc6b5"/><rect x="25" y="21" width="5" height="3" fill="#9bc6b5"/>',
    '<rect x="9" y="4" width="14" height="16" fill="#e6d8b5"/><rect x="9" y="8" width="14" height="2" fill="#b8a56e"/><rect x="9" y="14" width="14" height="2" fill="#b8a56e"/><rect x="11" y="11" width="3" height="2" fill="#a11"/><rect x="18" y="11" width="3" height="2" fill="#a11"/><rect x="8" y="20" width="16" height="10" fill="#e6d8b5"/><rect x="8" y="23" width="16" height="2" fill="#b8a56e"/><rect x="8" y="27" width="16" height="2" fill="#b8a56e"/><rect x="3" y="21" width="5" height="3" fill="#e6d8b5"/><rect x="24" y="21" width="5" height="3" fill="#e6d8b5"/>',
    '<rect x="8" y="3" width="16" height="6" fill="#16161d"/><rect x="9" y="8" width="14" height="12" fill="#e9e4ee"/><rect x="11" y="12" width="3" height="2" fill="#d01c3c"/><rect x="18" y="12" width="3" height="2" fill="#d01c3c"/><rect x="13" y="17" width="2" height="4" fill="#fff"/><rect x="17" y="17" width="2" height="4" fill="#fff"/><rect x="4" y="20" width="24" height="10" fill="#7a1f3d"/><rect x="12" y="20" width="8" height="4" fill="#fff"/>',
    '<rect x="10" y="3" width="12" height="3" fill="#2d3b1f"/><rect x="9" y="6" width="14" height="14" fill="#7fb069"/><rect x="11" y="10" width="4" height="4" fill="#fff"/><rect x="13" y="12" width="2" height="2" fill="#111"/><rect x="19" y="11" width="3" height="3" fill="#fff"/><rect x="20" y="12" width="1" height="1" fill="#111"/><rect x="12" y="17" width="8" height="2" fill="#3a1b1b"/><rect x="8" y="20" width="16" height="10" fill="#4a6fa5"/><rect x="2" y="21" width="6" height="3" fill="#7fb069"/><rect x="24" y="21" width="6" height="3" fill="#7fb069"/>',
    '<path d="M6 30V14a10 10 0 0 1 20 0v16l-3.3-3-3.4 3-3.3-3-3.3 3-3.4-3z" fill="#eef3ff"/><rect x="11" y="12" width="3" height="5" fill="#222"/><rect x="18" y="12" width="3" height="5" fill="#222"/><rect x="14" y="20" width="4" height="3" fill="#222"/>'
  ];
  const icon = (k, s) => `<svg viewBox="0 0 32 32" width="${s || 36}" height="${s || 36}" shape-rendering="crispEdges" role="img" aria-label="${CH[k]}">${ART[k]}</svg>`;
  root.HorrorArt = { CH, CLR, ART, icon };
})(globalThis);
