const { open } = require("./harness");
(async () => {
  for (const [mobile, sym] of [[false, "EURUSD"], [false, "XAUUSD"], [true, "EURUSD"]]) {
  const { browser, page, errors } = await open({ mobile, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-fx": JSON.stringify({ t: Date.now(), rates: { EUR: 1, USD: 1.08, GBP: 0.85, JPY: 162 } }) } });
  await page.waitForTimeout(4500);
  if (sym !== "EURUSD") { await page.evaluate(s => TkChart.current.setSymbol(s), sym); await page.waitForTimeout(3000); }
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  await page.evaluate(() => TkChart.current.X.setTool("tkLong"));
  await page.mouse.click(box.x + box.w * 0.4, box.y + box.h * 0.5); await page.waitForTimeout(500);
  const id = await page.evaluate(() => TkChart.current.X.ch.getOverlays({ groupId: "draw" }).find(o => o.name === "tkPos").id);
  const info = await page.evaluate(id => { const X = TkChart.current.X, o = X.getOv(id), P = o.points, I = X.posInfo(o.extendData, X.ch, P[0].value, P[1].value, P[2].value); return { sym: I.sym, cur: I.cur, acc: I.acc, risk: I.riskAmt, lots: I.lots, per: I.L && I.L.per, src: I.L && I.L.src, loss: I.loss, gain: I.gain, d: Math.abs(P[0].value - P[1].value) }; }, id);
  console.log(mobile ? "móvil" : "pc", JSON.stringify(info));
  await page.evaluate(id => TkChart.current.X.HK.drawSettings(id), id); await page.waitForTimeout(300);
  console.log(" resumen:", await page.$eval(".tvd-psum", e => e.innerText.replace(/\s+/g, " ")));
  await page.selectOption('.tvd [data-k="accCur"]', "EUR"); await page.waitForTimeout(150);
  console.log(" en EUR:", await page.$eval(".tvd-psum", e => e.innerText.replace(/\s+/g, " ")));
  await page.fill('.tvd [data-k="risk"]', "2"); await page.dispatchEvent('.tvd [data-k="risk"]', "input"); await page.waitForTimeout(150);
  console.log(" riesgo 2 %:", await page.$eval(".tvd-psum", e => e.innerText.replace(/\s+/g, " ")));
  if (!mobile) await page.screenshot({ path: `poslot-dlg-${sym}.png` });
  await page.click(".tvd [data-tvok]"); await page.waitForTimeout(300);
  await page.screenshot({ path: `poslot-${mobile ? "m" : sym}.png`, clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  console.log(" errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 5));
  await browser.close();
  }
})();
