const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-tf": "5m" } });
  await page.waitForSelector(".gx-qo .gx-qb", { timeout: 20000 }); await page.waitForTimeout(2500);
  await page.click(".gx-qo .gx-qb"); await page.waitForTimeout(600);
  await page.evaluate(() => { window.__ev = []; const X = TkChart.current.X, id = X.HK.P.ov[X.HK.P.list[0].id];
    ["onClick", "onSelected", "onDeselected", "onPressedMoveStart", "onPressedMoveEnd", "onMouseEnter"].forEach(k => { const o = X.ch.getOverlays({ id })[0]; const f = o[k]; X.ch.overrideOverlay({ id, [k]: ev => { window.__ev.push(k + ":" + (ev && ev.figure && ev.figure.key)); return f ? f(ev) : false; } }); }); });
  const xy = await page.evaluate(() => { const X = TkChart.current.X, p = X.HK.P.list[0], r = X.ch.getDom().getBoundingClientRect(), c = X.ch.convertToPixel({ value: p.entry }, { paneId: "candle_pane", absolute: true }); return { x: r.left + r.width * 0.35, y: r.top + c.y }; });
  console.log("antes:", await page.evaluate(() => { const X = TkChart.current.X, s = X.ch.getChartStore ? X.ch.getChartStore() : X.ch._chartStore; const i = s.getClickOverlayInfo(); return [i.overlay && i.overlay.id, i.overlay && i.overlay.name, X.HK.P.ov[X.HK.P.list[0].id]]; }));
  await page.mouse.move(xy.x, xy.y); await page.waitForTimeout(200); await page.mouse.down(); await page.waitForTimeout(80); await page.mouse.up(); await page.waitForTimeout(300);
  console.log(await page.evaluate(() => { const X = TkChart.current.X, o = X.ch.getOverlays({ id: X.HK.P.ov[X.HK.P.list[0].id] })[0]; return String(o.onSelected).slice(0, 120); }));
  console.log(await page.evaluate(() => window.__ev), await page.evaluate(() => TkChart.current.X.HK.P.sel), await page.evaluate(() => { const i = TkChart.current.X.ch.getChartStore().getClickOverlayInfo(); return [i.overlay && i.overlay.id, i.figureType, i.figure && i.figure.key]; }));
  await browser.close();
})();
