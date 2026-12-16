// En el backtesting, el gráfico no se mueve al ir hacia atrás; al avanzar llena el hueco y luego corre con la última vela.
const { open } = require("./harness");
(async () => {
  let ok = true; const chk = (c, m, x) => { console.log((c ? "OK  " : "NO  ") + m + (x !== undefined && !c ? " → " + JSON.stringify(x) : "")); if (!c) ok = false; };
  for (const mobile of [false, true]) {
    const tag = mobile ? "móvil" : "pc";
    const { browser, page, errors } = await open({ mobile, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-sidehint": 1 } });
    await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
    await page.waitForTimeout(1200); await page.addStyleTag({ content: "#toast{display:none!important}" });
    await page.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => /Reproducción/.test(x.textContent)); b && b.click(); });
    await page.waitForTimeout(1000);
    const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    await page.mouse.click(box.x + box.w * 0.6, box.y + box.h * 0.5); await page.waitForTimeout(1500);
    await page.evaluate(() => { const R = TkChart.current.X.R; window.__ref = R.all[R.idx - 40].timestamp; });
    const xr = () => page.evaluate(() => TkChart.current.X.ch.convertToPixel({ timestamp: __ref, value: 1 }, { paneId: "candle_pane" }).x);
    const lastX = () => page.evaluate(() => { const X = TkChart.current.X, R = X.R; return X.ch.convertToPixel({ timestamp: R.all[R.idx].timestamp, value: 1 }, { paneId: "candle_pane" }).x; });
    const edge = await page.evaluate(() => { const X = TkChart.current.X; return X.ch.getSize("candle_pane", "main").width - X.ch.getChartStore().getInitialOffsetRightDistance(); });
    const x0 = await xr(); const moves = [];
    const act = async (a, n = 1) => { for (let i = 0; i < n; i++) { await page.click(`.gx-replay [data-act="${a}"]`); await page.waitForTimeout(120); } moves.push([a, Math.round((await xr()) - x0)]); };
    await act("prev"); await act("prev", 3); await act("back10");
    if (!mobile) { await act("back10", 2);
      await page.evaluate(() => { const r = document.querySelector(".gx-replay .gx-range"); r.value = String(TkChart.current.X.R.idx - 15); r.dispatchEvent(new Event("input", { bubbles: true })); }); await page.waitForTimeout(200); moves.push(["línea del tiempo atrás", Math.round((await xr()) - x0)]);
      await page.keyboard.press("ArrowLeft"); await page.waitForTimeout(150); await page.keyboard.press("Shift+ArrowLeft"); await page.waitForTimeout(200); moves.push(["teclas ← y Mayús+←", Math.round((await xr()) - x0)]); }
    else { await page.evaluate(() => { const r = document.querySelector(".gx-replay .gx-range"); r.value = String(TkChart.current.X.R.idx - 5); r.dispatchEvent(new Event("input", { bubbles: true })); }); await page.waitForTimeout(200); moves.push(["línea del tiempo atrás", Math.round((await xr()) - x0)]); }
    chk(moves.every(m => Math.abs(m[1]) <= 1), tag + ": al ir hacia atrás (◀, «, línea del tiempo y teclas) el gráfico no se mueve", moves);
    // si vuelves tan atrás que no cabe el hueco, el gráfico se mueve lo justo para que se sigan viendo velas
    if (mobile) { await act("back10", 4); const lx = await lastX(), w = await page.evaluate(() => TkChart.current.X.ch.getSize("candle_pane", "main").width); chk(lx > 0 && lx < w, tag + ": muy atrás, la última vela sigue a la vista", { lx, w }); }
    // elegir punto hacia atrás
    await page.click('.gx-replay [data-act="pmore"]'); await page.waitForTimeout(150); await page.click('.gx-pmenu [data-act="cut"]'); await page.waitForTimeout(400);
    const cx = await page.evaluate(() => { const X = TkChart.current.X, R = X.R; return X.ch.convertToPixel({ timestamp: R.all[R.idx - 8].timestamp, value: R.all[R.idx - 8].close }, { paneId: "candle_pane" }); });
    const xc0 = await xr(); await page.mouse.click(box.x + cx.x, box.y + cx.y); await page.waitForTimeout(400);
    chk(Math.abs((await xr()) - xc0) <= 1, tag + ": con «Elegir punto» hacia atrás, el gráfico se queda donde estaba", [xc0, await xr()]);
    // avanzar mientras hay hueco: quieto
    const xf0 = await xr(); const before = await lastX();
    await page.click('.gx-replay [data-act="next"]'); await page.waitForTimeout(150); await page.click('.gx-replay [data-act="fwd10"]'); await page.waitForTimeout(200);
    chk(Math.abs((await xr()) - xf0) <= 1 && (await lastX()) > before, tag + ": al avanzar, las velas llenan el hueco sin mover el gráfico", [xf0, await xr()]);
    // seguir avanzando hasta pasar el margen: la última vela se queda en el margen derecho
    for (let i = 0; i < 8; i++) { await page.click('.gx-replay [data-act="fwd10"]'); await page.waitForTimeout(120); }
    await page.click('.gx-replay [data-act="next"]'); await page.waitForTimeout(150);
    const lx = await lastX(); chk(Math.abs(lx - edge) <= 6, tag + ": cuando llega al margen derecho, el gráfico corre con la última vela", { lx, edge });
    // con play
    await page.click('.gx-replay [data-act="play"]'); await page.waitForTimeout(1600); await page.click('.gx-replay [data-act="play"]'); await page.waitForTimeout(200);
    const lx2 = await lastX(); chk(Math.abs(lx2 - edge) <= 6, tag + ": reproduciendo, la última vela sigue en el margen derecho", { lx2, edge });
    // si te has ido a mirar velas antiguas, avanzar no te devuelve al final
    await page.evaluate(() => TkChart.current.X.ch.scrollByDistance(600, 0)); await page.waitForTimeout(200);
    const xh0 = await xr(); await page.click('.gx-replay [data-act="next"]'); await page.waitForTimeout(150); await page.click('.gx-replay [data-act="next"]'); await page.waitForTimeout(150);
    chk(Math.abs((await xr()) - xh0) <= 1, tag + ": mirando velas antiguas, avanzar no mueve el gráfico", [xh0, await xr()]);
    chk(errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).length === 0, tag + ": sin errores", errors.slice(0, 3));
    await browser.close();
  }
  console.log(ok ? "TODO BIEN" : "HAY FALLOS");
})();
