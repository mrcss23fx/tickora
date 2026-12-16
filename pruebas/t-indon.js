// Indicador sobre indicador: botón de la leyenda, «Sobre» en la ventana, panel del RSI, valores, ajustes, alerta y borrar la fuente.
const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-ind2": JSON.stringify([{ n: "RSI", id: "r1", i: {}, s: {} }]) } });
  await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
  await page.addStyleTag({ content: "#toast{display:none!important}" }); await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelector('.gx-lgr [data-lgi="on"]').click()); await page.waitForTimeout(400);
  console.log("ventana «Sobre»:", await page.evaluate(() => { const s = document.querySelector("[data-on]"); return s ? s.options[s.selectedIndex].textContent + " (" + s.options.length + " opciones)" : "sin selector"; }));
  await page.fill(".gxi-search input", "exponencial"); await page.waitForTimeout(200);
  await page.evaluate(() => document.querySelector('.gxi-add[data-add="EMA"]').click()); await page.waitForTimeout(800);
  console.log("mensaje:", await page.evaluate(() => (document.querySelector(".gxi-msg") || {}).textContent));
  await page.evaluate(() => document.querySelector("[data-close]").click()); await page.waitForTimeout(1200);
  const r = await page.evaluate(() => { const X = TkChart.current.X, a = X.activeInd(), ch = X.ch, ids = ch.getIndicators().filter(i => /^tvi_/.test(i.id)).map(i => i.id + "@" + i.paneId), L = ch.getDataList().length;
    const ema = a.find(x => x.n === "EMA"), s = TkInd.series(ch, ema)[0], rs = TkInd.series(ch, a.find(x => x.n === "RSI"))[0];
    return { lista: a.map(x => x.n + (x.i && x.i.src ? "(" + x.i.src + ")" : "")), paneles: ids, ema: s && +s.a[L - 1].toFixed(4), rsi: rs && +rs.a[L - 1].toFixed(4), leyenda: [...document.querySelectorAll(".gx-lgr .n")].map(e => e.textContent).join(" | ") }; });
  console.log(JSON.stringify(r));
  // la EMA del RSI, a mano con la serie del RSI
  console.log("EMA 9 del RSI correcta:", await page.evaluate(() => { const X = TkChart.current.X, a = X.activeInd(), ch = X.ch, rs = TkInd.series(ch, a.find(x => x.n === "RSI"))[0].a, e = TkInd.M.ema(rs, 9), s = TkInd.series(ch, a.find(x => x.n === "EMA"))[0].a; return Math.abs(e[e.length - 1] - s[s.length - 1]) < 1e-9; }));
  // ajustes de la EMA: la fuente lista el RSI
  await page.evaluate(() => TkInd.dialog(TkChart.current.X, 1, () => {})); await page.waitForTimeout(300);
  console.log("ajustes, fuente:", await page.evaluate(() => { const s = document.querySelector('[data-in="src"]'); return s ? s.options[s.selectedIndex].textContent + " · opciones: " + [...s.options].map(o => o.textContent).join(", ") : "—"; }));
  await page.evaluate(() => { const b = document.querySelector(".tvd-x,[data-x]"); b && b.click(); }); await page.waitForTimeout(200);
  // alerta sobre la EMA del RSI: lleva la fuente
  await page.evaluate(() => TkChart.current.hk.alertDialog({ ind: 1 })); await page.waitForTimeout(300);
  console.log("alerta, origen:", await page.evaluate(() => { const s = document.querySelector('[data-c="a"][data-k="0"]'); return s.options[s.selectedIndex].textContent; }));
  await page.evaluate(() => document.querySelector(".tvd-x").click()); await page.waitForTimeout(200);
  // borrar el RSI: la EMA vuelve al cierre
  await page.evaluate(() => { const X = TkChart.current.X, a = X.activeInd(); a.splice(0, 1); X.saveInd(a); }); await page.waitForTimeout(1200);
  console.log("sin la fuente:", await page.evaluate(() => { const X = TkChart.current.X, a = X.activeInd(), ch = X.ch, L = ch.getDataList(), s = TkInd.series(ch, a[0])[0].a; return { ema: +s[s.length - 1].toFixed(5), cierre: L[L.length - 1].close, panel: ch.getIndicators().find(i => i.id === "tvi_" + a[0].id).paneId }; }));
  console.log("errores:", errors.filter(e => !/favicon|ERR_|Failed to load resource|WebSocket|503/.test(e)).slice(0, 5));
  await browser.close();
})();
