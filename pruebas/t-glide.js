// El movimiento suave: entre dos precios, el cierre pasa por valores intermedios y acaba en el precio exacto; vela nueva al momento.
const { open } = require("./harness");
const init = () => { window.TK_TICKS = { subs: [], subscribe(sym, fn) { const o = { sym, fn, off: false }; this.subs.push(o); return () => { o.off = true; }; } }; };
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", init, ls: { "tk-tf": "5m", "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  const r = await page.evaluate(async () => {
    TkChart.U.CFG.glide = true; const X = TkChart.current.X, L0 = X.ch.getDataList(), b = L0[L0.length - 1], T0 = b.timestamp + 60000, P0 = b.close, send = t => TK_TICKS.subs.filter(s => !s.off).forEach(s => s.fn(t));
    const seen = []; let stop = false; const look = () => { const L = X.ch.getDataList(); seen.push(L[L.length - 1].close); if (!stop) requestAnimationFrame(look); }; requestAnimationFrame(look);
    send([[T0, +(P0 + 0.0010).toFixed(5), 1]]); await new Promise(r => setTimeout(r, 700));
    send([[T0 + 2000, +(P0 - 0.0010).toFixed(5), 1]]); await new Promise(r => setTimeout(r, 700));
    stop = true; const L = X.ch.getDataList();
    const uniq = [...new Set(seen.map(v => +v.toFixed(7)))];
    return { distintos: uniq.length, final: L[L.length - 1].close, objetivo: +(P0 - 0.0010).toFixed(5), alto: L[L.length - 1].high, hiObj: Math.max(b.high, +(P0 + 0.0010).toFixed(5)) };
  });
  console.log("cierres distintos pintados para 2 precios:", r.distintos, "· final", r.final, "=", r.objetivo, r.final === r.objetivo ? "bien" : "MAL", "· máximo", r.alto, "=", r.hiObj, r.alto === r.hiObj ? "bien" : "MAL");
  // como viene de serie (apagado): salta al momento
  const r2 = await page.evaluate(async () => { const X = TkChart.current.X; X.st && 0; const C = TkChart.U.CFG; C.glide = false; const L0 = X.ch.getDataList(), b = L0[L0.length - 1], send = t => TK_TICKS.subs.filter(s => !s.off).forEach(s => s.fn(t));
    send([[b.timestamp + 120000, +(b.close + 0.002).toFixed(5), 1]]); await new Promise(r => setTimeout(r, 80)); const L = X.ch.getDataList(); return { c: L[L.length - 1].close, t: +(b.close + 0.002).toFixed(5) }; });
  console.log("sin movimiento suave, al momento:", r2.c === r2.t ? "sí" : "NO " + JSON.stringify(r2));
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|ERR_|503/.test(e)).slice(0, 8));
  await browser.close();
})();
