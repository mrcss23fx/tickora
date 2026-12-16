const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  // larga por clic, como el usuario, y luego «detrás de las velas»
  await page.evaluate(() => TkChart.current.X.setTool("tkLong"));
  const px = box.x + box.w * 0.35, py = await page.evaluate(([bx, by, x]) => { const X = TkChart.current.X, ch = X.ch, L = ch.getDataList(); const p = ch.convertFromPixel([{ x: x - bx, y: 10 }], { paneId: "candle_pane" })[0]; const b = L[p.dataIndex]; return by + ch.convertToPixel([{ dataIndex: p.dataIndex, value: b.close }], { paneId: "candle_pane" })[0].y; }, [box.x, box.y, px]);
  await page.mouse.move(px, py); await page.mouse.click(px, py); await page.waitForTimeout(400);
  const id = await page.evaluate(() => TkChart.current.X.ch.getOverlays({ name: "tkPos" })[0].id);
  console.log("estado al ponerla:", await page.evaluate(id => { const X = TkChart.current.X, g = TkChart.U.D.posShade(X.ch.getOverlays({ id })[0], X.ch); return g.state + " " + (g.r != null ? g.r.toFixed(2) : ""); }, id));
  await page.screenshot({ path: "pos4-a.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  await page.evaluate(id => { const X = TkChart.current.X, o = X.ch.getOverlays({ id })[0]; X.ch.overrideOverlay({ id, extendData: Object.assign({}, o.extendData, { shadeZ: "back" }) }); }, id);
  await page.waitForTimeout(300);
  // arrastrar la caja entera 160 px a la derecha (desde dentro de la zona del objetivo)
  const c = await page.evaluate(id => { const X = TkChart.current.X, o = X.ch.getOverlays({ id })[0]; const p = X.ch.convertToPixel(o.points.map(q => ({ timestamp: q.timestamp, value: q.value })), { paneId: "candle_pane" }); return p; }, id);
  const gx = box.x + (c[0].x + c[3].x) / 2, gy = box.y + (c[0].y + c[2].y) / 2;
  await page.mouse.click(gx, gy); await page.waitForTimeout(200);
  await page.mouse.move(gx, gy); await page.mouse.down(); for (let k = 1; k <= 8; k++) { await page.mouse.move(gx + k * 20, gy, { steps: 2 }); await page.waitForTimeout(30); } await page.mouse.up();
  await page.waitForTimeout(400);
  await page.mouse.click(box.x + 40, box.y + box.h - 40); await page.waitForTimeout(300);
  console.log("estado tras moverla:", await page.evaluate(id => { const X = TkChart.current.X, g = TkChart.U.D.posShade(X.ch.getOverlays({ id })[0], X.ch); return g.state + " " + (g.r != null ? g.r.toFixed(2) : ""); }, id));
  await page.screenshot({ path: "pos4-b.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 5));
  await browser.close();
})();
