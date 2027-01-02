// Punto y figura que se vea, 16 gráficos y dibujos sincronizados (o no) entre gráficos del mismo mercado.
const { open } = require("./harness");
(async () => {
  let { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-cfg": { type: "pnf" } } });
  await page.waitForSelector(".g3-bot", { timeout: 15000 }); await page.waitForTimeout(2500);
  await page.screenshot({ path: "t1b-pnf.png" });
  console.log("P&F:", await page.evaluate(() => { const L = TkChart.current.X.ch.getDataList(); return L.length + " columnas · espacio " + Math.round(TkChart.current.X.ch.getBarSpace().bar); }));
  await browser.close();
  ({ browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-lay": { k: "16", syms: ["EURUSD", "XAUUSD", "NAS100", "EURUSD", "GBPUSD", "US500", "USDJPY", "GER40", "AUDUSD", "USDCAD", "XAGUSD", "US30", "ETHUSD", "EURJPY", "USOIL", "UK100"], sync: {} } } }));
  await page.waitForFunction(() => window.TkChart && TkChart.all.length >= 16, null, { timeout: 20000 }); await page.waitForTimeout(5000);
  console.log("16 gráficos:", await page.evaluate(() => ({ paneles: document.querySelectorAll(".tkpane").length, graficos: TkChart.all.length, conVelas: TkChart.all.filter(x => x.X && x.X.ch.getDataList().length > 50).length })));
  await page.screenshot({ path: "t1b-16.png" });
  // dibujos: una línea en el gráfico principal (EURUSD) sale en el panel 4 (también EURUSD)
  const draw = async () => page.evaluate(async () => { const m = TkChart.all.find(x => x.key === "main"), X = m.X, L = X.ch.getDataList(), a = L[L.length - 40], b = L[L.length - 5];
    X.ch.createOverlay({ name: "segment", groupId: "draw", points: [{ timestamp: a.timestamp, value: a.close }, { timestamp: b.timestamp, value: b.close }] }); X.save(); await new Promise(r => setTimeout(r, 400));
    const p3 = TkChart.all.find(x => x.key === "p3"); return { principal: X.ch.getOverlays({ groupId: "draw" }).length, panel4: p3.X.ch.getOverlays({ groupId: "draw" }).length }; });
  console.log("con «Dibujos» sincronizados:", JSON.stringify(await draw()));
  await page.evaluate(() => { const L = JSON.parse(localStorage.getItem("tk-lay")); L.sync.draw = 0; localStorage.setItem("tk-lay", JSON.stringify(L)); });
  await page.evaluate(() => document.querySelector('#layBtn').click()); await page.waitForTimeout(200);
  await page.evaluate(() => { const c = document.querySelector('[data-sync="draw"]'); c.checked = false; c.dispatchEvent(new Event("change")); }); await page.waitForTimeout(1200);
  console.log("sin sincronizar (el panel 4 tiene los suyos):", JSON.stringify(await page.evaluate(() => { const p3 = TkChart.all.find(x => x.key === "p3"); return { panel4: p3.X.ch.getOverlays({ groupId: "draw" }).length, clave: p3.drawKey }; })));
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_|503/.test(e)).slice(0, 5));
  await browser.close();
})();
