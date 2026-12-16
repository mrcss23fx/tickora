// Gráficos de spread: buscador, fórmula, velas combinadas, sin operar ni alertas, errores claros.
const { open, bars } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-tf": '"1h"' } });
  await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
  await page.addStyleTag({ content: "#toast{display:none!important}" }); await page.waitForTimeout(1500);
  // buscador
  await page.evaluate(() => TkChart.current.X.$('[data-act="symbol"]').click()); await page.waitForTimeout(400);
  await page.keyboard.type("eurusd/gbpusd"); await page.waitForTimeout(500);
  console.log("buscador:", (await page.evaluate(() => { const s = [...document.querySelectorAll(".mk-sec")].map(x => x.textContent); const r = document.querySelector(".mk-row"); return s.slice(0, 2).join(" | ") + " → " + (r ? r.dataset.s + " · " + r.innerText.replace(/\s+/g, " ") : ""); })).slice(0, 200));
  await page.keyboard.press("Enter"); await page.waitForTimeout(3000);
  const r = await page.evaluate(() => { const X = TkChart.current.X, L = X.ch.getDataList(), b = L[L.length - 1]; return { sym: X.st.sym, prov: X.st.prov && X.st.prov.id, n: L.length, ultima: b && [b.open, b.high, b.low, b.close].map(v => +v.toFixed(5)), dec: X.ch.getSymbol().pricePrecision, qo: (document.querySelector(".gx-qo") || {}).innerText }; });
  console.log("spread:", JSON.stringify(r));
  const E = bars("EURUSD", "1h", null, 1000), G = bars("GBPUSD", "1h", null, 1000), gm = new Map(G.map(x => [x[0], x])), last = E.filter(x => gm.has(x[0])).pop();
  console.log("cierre esperado:", +(last[4] / gm.get(last[0])[4]).toFixed(5), "· misma hora:", last[0] === (await page.evaluate(() => { const L = TkChart.current.X.ch.getDataList(); return L[L.length - 1].timestamp; })));
  await page.evaluate(() => TkChart.current.hk.alertDialog()); await page.waitForTimeout(200);
  console.log("alerta:", await page.evaluate(() => document.querySelector(".gx-modal").hidden ? "sin ventana (bien)" : "ventana abierta"));
  for (const f of ["(XAUUSD-XAGUSD*50)/10", "-EURUSD+2", "EURUSD/(GBPUSD", "EURUSD/0"]) {
    await page.evaluate(s => TkChart.current.X.opts.onSymbol(s), f); await page.waitForTimeout(2500);
    console.log(f, "→", JSON.stringify(await page.evaluate(() => { const X = TkChart.current.X, L = X.ch.getDataList(), b = L[L.length - 1]; return { sym: X.st.sym, n: L.length, c: b ? +b.close.toFixed(4) : null, msg: [...TkChart.current.el.querySelectorAll(".gx-msg,.gx-load,.gx-err")].map(e => e.textContent).join(" ").slice(0, 120) }; })));
  }
  await page.evaluate(s => TkChart.current.X.opts.onSymbol(s), "EURUSD/GBPUSD"); await page.waitForTimeout(2500);
  await page.screenshot({ path: "spread.png" });
  console.log("errores:", errors.filter(e => !/favicon|ERR_|Failed to load resource|WebSocket|503/.test(e)).slice(0, 5));
  await browser.close();
})();
