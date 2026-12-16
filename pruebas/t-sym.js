const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  console.log("al abrir:", await page.evaluate(() => TkChart.current.sym + " / guardado " + localStorage.getItem("tk-ansym")));
  const other = await page.evaluate(() => { const cur = TkChart.current.sym, s = cur === "GBPUSD" ? "USDJPY" : "GBPUSD"; TkChart.current.X.opts.onSymbol(s); return s; });
  await page.waitForTimeout(1500);
  console.log("cambiado a", other, "→", await page.evaluate(() => TkChart.current.sym));
  await page.reload({ waitUntil: "domcontentloaded" }); await page.waitForTimeout(5000);
  console.log("tras recargar:", await page.evaluate(() => TkChart.current.sym + " / guardado " + localStorage.getItem("tk-ansym")));
  // por los botones de mercado del boleto
  const b = await page.$("[data-mkt]"); if (b) { const m = await b.getAttribute("data-mkt"); await page.evaluate(m => { const x = document.querySelector(`[data-mkt="${m}"]`); x.click(); }, m); await page.waitForTimeout(2000); await page.reload({ waitUntil: "domcontentloaded" }); await page.waitForTimeout(5000); console.log("botón", m, "→ tras recargar:", await page.evaluate(() => TkChart.current.sym)); }
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 5));
  await browser.close();
})();
