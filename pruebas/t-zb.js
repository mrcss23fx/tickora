const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  // rectángulo y línea gruesa encima de las velas, dibujados con el ratón (como el usuario)
  const P = await page.evaluate(() => { const X = TkChart.current.X, ch = X.ch, L = ch.getDataList(), vr = ch.getVisibleRange();
    const i0 = vr.to - 60, i1 = vr.to - 20; let hi = -1e9, lo = 1e9; for (let i = i0; i <= i1; i++) { hi = Math.max(hi, L[i].high); lo = Math.min(lo, L[i].low); }
    return ch.convertToPixel([{ timestamp: L[i0].timestamp, value: hi }, { timestamp: L[i1].timestamp, value: lo }, { timestamp: L[i0 - 30].timestamp, value: lo }], { paneId: "candle_pane" }); });
  const draw = async (tool, a, b2) => { await page.evaluate(t => TkChart.current.X.setTool(t), tool); await page.mouse.move(box.x + a.x, box.y + a.y); await page.mouse.click(box.x + a.x, box.y + a.y); await page.mouse.move(box.x + b2.x, box.y + b2.y, { steps: 5 }); await page.mouse.click(box.x + b2.x, box.y + b2.y); await page.waitForTimeout(300); await page.mouse.click(box.x + 30, box.y + box.h - 30); await page.waitForTimeout(200); };
  await draw("tkRect", P[0], P[1]); await draw("segment", P[2], P[0]);
  const r = await page.evaluate(() => { const X = TkChart.current.X, ch = X.ch, l = ch.getOverlays({ groupId: "draw" }); const R = l.find(o => o.name === "tkRect"), S = l.find(o => o.name === "segment");
    ch.overrideOverlay({ id: R.id, extendData: Object.assign({}, R.extendData, { color: "#e0a33a", fill: true, fopSet: true, fop: 55, fc: "#e0a33a", width: 2, text: "Zona", tv: "m" }) });
    ch.overrideOverlay({ id: S.id, extendData: Object.assign({}, S.extendData, { color: "#4fbf8f", width: 4 }) });
    return { rid: R.id, lid: S.id }; });
  await page.mouse.click(box.x + 30, box.y + box.h - 30); await page.waitForTimeout(400);
  const px = async id => page.evaluate(id => { const X = TkChart.current.X, o = X.ch.getOverlays({ id })[0]; return X.ch.convertToPixel(o.points.map(q => ({ timestamp: q.timestamp, value: q.value })), { paneId: "candle_pane" }); }, id);
  let c = await px(r.rid); const clip = { x: box.x + Math.min(c[0].x, c[1].x) - 160, y: box.y + Math.min(c[0].y, c[1].y) - 40, width: Math.abs(c[1].x - c[0].x) + 200, height: Math.abs(c[1].y - c[0].y) + 80 };
  await page.screenshot({ path: "zb-1.png", clip });
  // menú del botón derecho del rectángulo → «Detrás de las velas»
  const ctr = { x: box.x + (c[0].x + c[1].x) / 2 + 30, y: box.y + (c[0].y + c[1].y) / 2 + 20 };
  await page.mouse.click(ctr.x, ctr.y, { button: "right" }); await page.waitForTimeout(300);
  const items = await page.evaluate(() => [...document.querySelectorAll("[role=menuitem], [role=menuitemcheckbox]")].map(b => b.textContent.trim()).filter(Boolean));
  console.log("menú:", items.slice(0, 14).join(" | "));
  const ok = await page.evaluate(() => { const b = [...document.querySelectorAll("[role=menuitem], [role=menuitemcheckbox], button")].find(x => /Detrás de las velas/.test(x.textContent)); if (!b) return false; b.click(); return true; });
  console.log("pulsado:", ok); await page.waitForTimeout(500);
  // la línea, desde la ventana de configuración (pestaña Visibilidad)
  await page.evaluate(id => TkChart.current.X.HK.drawSettings(id, "vi"), r.lid); await page.waitForTimeout(300);
  await page.check('.tvd [data-k="zb"]'); await page.waitForTimeout(150); await page.click(".tvd [data-tvok]"); await page.waitForTimeout(300);
  console.log("zb:", await page.evaluate(ids => ids.map(id => TkChart.current.X.ch.getOverlays({ id })[0].extendData.zb), [r.rid, r.lid]));
  await page.mouse.click(box.x + 30, box.y + box.h - 30); await page.waitForTimeout(500);
  await page.screenshot({ path: "zb-2.png", clip });
  // sigue pudiéndose elegir y arrastrar
  await page.mouse.click(ctr.x, ctr.y); await page.waitForTimeout(300);
  console.log("elegido:", await page.evaluate(id => TkChart.__sel === id || TkChart.current.X.st.sel === id, r.rid));
  await page.mouse.move(ctr.x, ctr.y); await page.mouse.down(); for (let k = 1; k <= 6; k++) { await page.mouse.move(ctr.x - k * 15, ctr.y + k * 4); await page.waitForTimeout(30); } await page.mouse.up(); await page.waitForTimeout(400);
  const c2 = await px(r.rid); console.log("movido:", Math.round(c2[0].x - c[0].x), Math.round(c2[0].y - c[0].y));
  await page.mouse.click(box.x + 30, box.y + box.h - 30); await page.waitForTimeout(500);
  await page.screenshot({ path: "zb-3.png", clip });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 5));
  await browser.close();
})();
