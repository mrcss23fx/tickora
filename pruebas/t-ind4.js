const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-ind2": [{ n: "PIVOT", p: [], c: null }, { n: "ZIGZAG", p: [], c: null, i: {}, s: {} }, { n: "LRC", p: [], c: null }, { n: "RSI", p: [], c: null }, { n: "RSI", p: [], c: null, i: { __tf: "1h" } }, { n: "CHOPZONE", p: [], c: null }] } });
  await page.waitForTimeout(6000);
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const r = await page.evaluate(() => { const X = TkChart.current.X, a = X.activeInd(), L = X.ch.getDataList();
    return a.map(x => { const o = X.ch.getIndicators({ id: "tvi_" + x.id })[0]; if (!o) return x.n + ": no"; const res = o.result || [], k = Object.keys(res[L.length - 3] || {}); return x.n + (x.i && x.i.__tf ? "(" + x.i.__tf + ")" : "") + ": " + k.length + " valores · " + TkInd.label(x); }); });
  console.log(r.join("\n"));
  await page.screenshot({ path: "ind4.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  // RSI de 1 h: ¿tiene valores (solo al cierre de cada hora)?
  const h = await page.evaluate(() => { const X = TkChart.current.X, a = X.activeInd(), x = a[4], o = X.ch.getIndicators({ id: "tvi_" + x.id })[0], L = X.ch.getDataList(); let n = 0, last = null; (o.result || []).forEach((z, i) => { if (z.rsi != null) { n++; last = i; } }); return { n, of: L.length, lastAt: last }; });
  console.log("RSI de 1 h en el gráfico de 5 min:", JSON.stringify(h));
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 8));
  await browser.close();
})();
