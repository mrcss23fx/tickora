// Backtesting en el móvil con toques de verdad (page.mouse no sirve: la librería del gráfico se queda el toque y no llega «click»)
const { open } = require("./harness");
(async () => {
  let ok = true; const chk = (c, m, x) => { console.log((c ? "OK  " : "NO  ") + m + (x !== undefined && !c ? " → " + JSON.stringify(x) : "")); if (!c) ok = false; };
  const { browser, page, ctx, errors } = await open({ mobile: true, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-sidehint": 1 } });
  await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
  await page.waitForTimeout(1200);
  const st = () => page.evaluate(() => { const R = TkChart.current.X.R; return { pick: R.picking, cut: !!R.cut, idx: R.idx, ts: R.all[R.idx] && R.all[R.idx].timestamp }; });
  await page.evaluate(() => [...document.querySelectorAll("button")].find(x => /Reproducción/.test(x.textContent)).click()); await page.waitForTimeout(900);
  const b = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const at = (fx, fy) => [b.x + b.w * fx, b.y + b.h * fy], tsAt = x => page.evaluate(x => { const X = TkChart.current.X; let r = X.ch.convertFromPixel([{ x, y: 100 }], { paneId: "candle_pane" }); r = Array.isArray(r) ? r[0] : r; return X.ch.getDataList()[r.dataIndex].timestamp; }, x);
  // arrastrar no elige
  const cdp = await ctx.newCDPSession(page), T = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const [x0, y0] = at(.5, .5); await T("touchStart", x0, y0); for (let i = 1; i <= 6; i++) await T("touchMove", x0 + i * 10, y0); await T("touchEnd"); await page.waitForTimeout(500);
  chk((await st()).pick, "desplazar el gráfico con el dedo no empieza el backtesting");
  const want = await tsAt(b.w * .5); await page.touchscreen.tap(...at(.5, .5)); await page.waitForTimeout(1200);
  let s = await st(); chk(!s.pick && s.ts === want, "tocar una vela empieza el backtesting en esa vela", { s, want });
  await page.tap('.gx-replay [data-act="pmore"]'); await page.waitForTimeout(250); await page.tap('.gx-pmenu [data-act="cut"]'); await page.waitForTimeout(500);
  const w2 = await tsAt(b.w * .3); await page.touchscreen.tap(...at(.3, .5)); await page.waitForTimeout(900);
  s = await st(); chk(!s.cut && s.ts === w2, "«Elegir punto» con el dedo va a esa vela", { s, w2 });
  const i0 = s.idx; await page.touchscreen.tap(...at(.2, .4)); await page.waitForTimeout(500); chk((await st()).idx === i0, "después, tocar el gráfico ya no cambia de vela");
  const er = errors.filter(e => !/WebSocket|ERR_/.test(e)); chk(!er.length, "sin errores", er);
  await browser.close(); console.log(ok ? "TODO BIEN" : "HAY FALLOS"); process.exit(ok ? 0 : 1);
})();
