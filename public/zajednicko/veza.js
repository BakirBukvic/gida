export function veza({ naOtvoreno, naPoruku, naPrekid }) {
  let prikaz, ws, ugaseno = false, cekanje = 500, tajmer;
  const spoji = () => {
    clearTimeout(tajmer);
    if (ugaseno || (ws && ws.readyState < 2)) return;
    ws = new WebSocket(`ws://${location.host}`);
    ws.onopen = () => { cekanje = 500; naOtvoreno(); };
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.tip === 'stanje') prikaz = m.prikaz ??= prikaz; // server izostavi prikaz koji se nije promijenio
      naPoruku(m);
    };
    ws.onclose = () => { if (ugaseno) return; naPrekid(); tajmer = setTimeout(spoji, cekanje); cekanje = Math.min(cekanje * 1.6, 4000); };
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) spoji(); });
  spoji();
  return { posalji: (o) => { if (ws?.readyState !== 1) return false; ws.send(JSON.stringify(o)); return true; }, ugasi: () => { ugaseno = true; ws?.close(); } };
}
