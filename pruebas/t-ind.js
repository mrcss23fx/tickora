const { open } = require("./harness");
(async () => {
  // indicadores de antes guardados: deben pasar solos al formato nuevo
  const old = [{ n: "EMA", p: [20, 50, 200], c: null }, { n: "RSI", p: [14], c: "#ff0000" }, { n: "MACD", p: [12, 26, 9], c: null }, { n: "KDJ", p: [9, 3, 3], c: null }];
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-ind2": old } });
  await page.waitForTimeout(5000);
  const info = await page.evaluate(() => { const X = TkChart.current.X, a = X.activeInd(); return { list: a.map(x => x.n + (x.id ? "#" : "") + JSON.stringify(x.i || x.p)), inds: X.ch.getIndicators().map(o => o.name + "@" + o.paneId) }; });
  console.log("tras pasar:", info.list.join(" | ")); console.log("en el gráfico:", info.inds.join(" | "));
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  await page.screenshot({ path: "ind-1.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  console.log("leyenda:", await page.evaluate(() => [...document.querySelectorAll(".gx-lgr")].map(r => r.textContent.replace(/\s+/g, " ").trim()).join(" || ")));
  // añadir todos los indicadores nuevos de uno en uno y comprobar que se calculan sin errores
  const ids = await page.evaluate(() => Object.keys(TkInd.SPECS));
  const bad = [];
  for (const id of ids) {
    await page.evaluate(id => TkChart.current.X.saveInd([{ n: id, p: [], c: null }]), id);
    await page.waitForTimeout(150);
    const r = await page.evaluate(id => { const X = TkChart.current.X, a = X.activeInd(), o = X.ch.getIndicators({ id: "tvi_" + a[0].id })[0]; if (!o) return "no se creó";
      const S = TkInd.SPECS[id], L = X.ch.getDataList(), last = o.result[L.length - 2] || {}; const vals = S.plots.map(p => last[p.id]).filter(v => v != null); return { n: vals.length, plots: S.plots.length, v: vals.slice(0, 3).map(v => +(+v).toFixed(5)) }; }, id);
    if (typeof r === "string" || (r.plots && !r.n && !["FRACTALS"].includes(id))) bad.push(id + ":" + JSON.stringify(r));
    else if (process.env.V) console.log(id, JSON.stringify(r.v));
  }
  console.log("indicadores:", ids.length, "· sin valores o con fallo:", bad.join(" ") || "ninguno");
  // RSI con divergencias y ventana
  await page.evaluate(() => { const X = TkChart.current.X; X.saveInd([{ n: "RSI", p: [], c: null }, { n: "MACD", p: [], c: null }, { n: "BOLL", p: [], c: null }, { n: "ICHIMOKU", p: [], c: null }, { n: "VOL", p: [], c: null }]); });
  await page.waitForTimeout(600);
  await page.screenshot({ path: "ind-2.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  await page.evaluate(() => TkChart.current.X.HK.indDialog(0)); await page.waitForTimeout(300);
  await page.screenshot({ path: "ind-dlg-in.png" });
  await page.check('.tvd [data-in="div"]'); await page.waitForTimeout(300);
  await page.click('.tvd [data-tab="st"]'); await page.waitForTimeout(200);
  await page.screenshot({ path: "ind-dlg-st.png" });
  await page.click('.tvd [data-tab="vi"]'); await page.waitForTimeout(200);
  await page.screenshot({ path: "ind-dlg-vi.png" });
  await page.click(".tvd [data-ok]"); await page.waitForTimeout(400);
  await page.screenshot({ path: "ind-3.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 8));
  await browser.close();
})();
