const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-tf": "5m", "tk-anside": false } });
  await page.waitForSelector(".gx-qo .gx-qb", { timeout: 20000 }); await page.waitForTimeout(2500);
  const side = () => page.evaluate(() => { const a = document.getElementById("anSide"); return a && !a.hidden ? "abierto" : "cerrado"; });
  // 1) dibujar una posición larga con la herramienta: el panel no se abre
  await page.evaluate(() => { const X = TkChart.current.X, L = X.ch.getDataList(), b = L[L.length - 30], e = b.close;
    const id = X.ch.createOverlay({ name: "tkPos", groupId: "draw", extendData: { side: "buy" }, points: [{ timestamp: b.timestamp, value: e }, { timestamp: L[L.length - 5].timestamp, value: e * 0.998 }, { timestamp: L[L.length - 5].timestamp, value: e * 1.004 }] }); });
  await page.waitForTimeout(300);
  console.log("panel tras dibujar:", await side());
  // 2) comprar: el panel se abre y salen tres líneas
  await page.click(".gx-qo .gx-qb"); await page.waitForTimeout(700); await page.click('[data-en="ok"]'); await page.waitForTimeout(600);
  const ln = () => page.evaluate(() => { const X = TkChart.current.X, o = X.ch.getOverlays({ name: "tkPosLn" })[0], p = X.HK.P.list[0]; return { n: X.ch.getOverlays({ name: "tkPosLn" }).length, cajas: X.ch.getOverlays({ name: "tkPos", groupId: "sim" }).length, pts: o && o.points.map(q => +q.value.toFixed(5)), pos: p && [p.entry, p.stop, p.tp] }; });
  console.log("panel tras comprar:", await side(), JSON.stringify(await ln()));
  await page.screenshot({ path: "lines-1.png" });
  // 3) arrastrar el stop hacia abajo: solo cambia el stop
  const yOf = v => page.evaluate(v => { const X = TkChart.current.X, r = X.ch.getDom().getBoundingClientRect(), c = X.ch.convertToPixel({ value: v }, { paneId: "candle_pane", absolute: true }); return { x: r.left + r.width * 0.35, y: r.top + c.y }; }, v);
  const before = await ln(); const sl = await yOf(before.pos[1]);
  await page.mouse.move(sl.x, sl.y); await page.mouse.down(); await page.mouse.move(sl.x, sl.y + 15, { steps: 5 }); await page.mouse.move(sl.x, sl.y + 30, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(400);
  console.log("tras mover el stop:", JSON.stringify(await ln()));
  // 4) arrastrar la entrada (abierta): no se mueve nada
  const en = await yOf(before.pos[0]); await page.mouse.move(en.x, en.y); await page.mouse.down(); await page.mouse.move(en.x, en.y - 30, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(400);
  console.log("tras mover la entrada:", JSON.stringify(await ln()));
  // 5) la × cierra
  const xb = await page.evaluate(() => { const X = TkChart.current.X, p = X.HK.P.list[0], r = X.ch.getDom().getBoundingClientRect(), W = X.ch.getSize("candle_pane", "main").width, c = X.ch.convertToPixel({ value: p.entry }, { paneId: "candle_pane", absolute: true }); return { x: r.left + W - 72, y: r.top + c.y }; });
  await page.click('.en-en [data-en="close"]'); await page.waitForTimeout(500);
  console.log("tras la ×:", JSON.stringify(await ln()), await page.evaluate(() => TkChart.current.X.HK.P.hist.map(h => h.x.why)));
  await page.screenshot({ path: "lines-2.png" });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
  await browser.close();
})();
