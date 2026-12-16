const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  await page.evaluate(() => TkChart.current.X.setTool("tkLong"));
  await page.mouse.move(box.x + box.w * 0.45, box.y + box.h * 0.5); await page.mouse.click(box.x + box.w * 0.45, box.y + box.h * 0.5); await page.waitForTimeout(500);
  const info = () => page.evaluate(() => { const X = TkChart.current.X, o = X.ch.getOverlays({ groupId: "draw" }).find(o => o.name === "tkPos"); return o && { n: o.points.length, pts: o.points.map(p => [p.timestamp, +p.value.toFixed(5)]) }; });
  const i1 = await info(); console.log("tras un clic:", JSON.stringify(i1));
  await page.screenshot({ path: "pos-1.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  // arrastrar el borde derecho (punto 4) más a la derecha
  const px = await page.evaluate(() => { const X = TkChart.current.X, o = X.ch.getOverlays({ groupId: "draw" }).find(o => o.name === "tkPos"); return X.ch.convertToPixel(o.points, { paneId: "candle_pane" }); });
  const r = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y }; });
  const P3 = px[3], P1 = px[1];
  await page.mouse.move(r.x + P3.x, r.y + P3.y); await page.mouse.down(); await page.mouse.move(r.x + P3.x + 150, r.y + P3.y + 40, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(300);
  await page.mouse.move(r.x + P1.x, r.y + P1.y); await page.mouse.down(); await page.mouse.move(r.x + P1.x + 60, r.y + P1.y + 50, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(300);
  const i2 = await info(); console.log("tras arrastrar:", JSON.stringify(i2));
  await page.screenshot({ path: "pos-2.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  const id = await page.evaluate(() => TkChart.current.X.ch.getOverlays({ groupId: "draw" }).find(o => o.name === "tkPos").id);
  await page.evaluate(id => TkChart.current.X.HK.drawSettings(id), id); await page.waitForTimeout(300);
  await page.screenshot({ path: "pos-3.png" });
  await page.fill('.tvd [data-tk="2"]', "300"); await page.dispatchEvent('.tvd [data-tk="2"]', "input"); await page.waitForTimeout(200);
  await page.click('.tvd [data-tab="st"]'); await page.waitForTimeout(200);
  await page.screenshot({ path: "pos-4.png" });
  await page.click(".tvd [data-tvok]"); await page.waitForTimeout(300);
  console.log("tras ajustes:", JSON.stringify(await info()));
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 5));
  await browser.close();
})();
