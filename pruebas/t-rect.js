const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  await page.evaluate(() => TkChart.current.X.setTool("tkRect"));
  const A = { x: box.x + box.w * 0.30, y: box.y + box.h * 0.35 }, B = { x: box.x + box.w * 0.50, y: box.y + box.h * 0.60 };
  await page.mouse.move(A.x, A.y); await page.mouse.click(A.x, A.y); await page.mouse.move(B.x, B.y, { steps: 5 }); await page.mouse.click(B.x, B.y); await page.waitForTimeout(400);
  const pts = () => page.evaluate(() => { const o = TkChart.current.X.ch.getOverlays({ name: "tkRect" })[0]; const c = TkChart.current.X.ch.convertToPixel(o.points.map(q => ({ timestamp: q.timestamp, value: q.value })), { paneId: "candle_pane" }); return c.map(q => [Math.round(q.x), Math.round(q.y)]); });
  console.log("dibujado:", JSON.stringify(await pts()));
  // elegirlo
  await page.mouse.click(B.x - 30, A.y + 1); await page.waitForTimeout(300);
  await page.screenshot({ path: "rect-1.png", clip: { x: A.x - 60, y: A.y - 60, width: B.x - A.x + 120, height: B.y - A.y + 120 } });
  const drag = async (x, y, dx, dy) => { await page.mouse.move(x, y); await page.mouse.down(); for (let k = 1; k <= 6; k++) { await page.mouse.move(x + dx * k / 6, y + dy * k / 6); await page.waitForTimeout(25); } await page.mouse.up(); await page.waitForTimeout(250); };
  let c = await pts(); const ym = box.y + (c[0][1] + c[1][1]) / 2, xm = box.x + (c[0][0] + c[1][0]) / 2;
  await drag(box.x + Math.max(c[0][0], c[1][0]), ym, 90, 25); console.log("lado derecho +90 (y +25 sin efecto):", JSON.stringify(await pts()));
  c = await pts(); await drag(box.x + Math.min(c[0][0], c[1][0]), box.y + (c[0][1] + c[1][1]) / 2, 40, -30); console.log("lado izquierdo +40:", JSON.stringify(await pts()));
  c = await pts(); await drag(box.x + (c[0][0] + c[1][0]) / 2, box.y + Math.min(c[0][1], c[1][1]), 30, -50); console.log("lado de arriba −50:", JSON.stringify(await pts()));
  c = await pts(); await drag(box.x + (c[0][0] + c[1][0]) / 2, box.y + Math.max(c[0][1], c[1][1]), 0, 40); console.log("lado de abajo +40:", JSON.stringify(await pts()));
  c = await pts(); await drag(box.x + Math.max(c[0][0], c[1][0]), box.y + Math.min(c[0][1], c[1][1]), 30, -20); console.log("esquina arriba-derecha +30 −20:", JSON.stringify(await pts()));
  c = await pts(); await drag(box.x + Math.min(c[0][0], c[1][0]), box.y + Math.max(c[0][1], c[1][1]), -20, 20); console.log("esquina abajo-izquierda −20 +20:", JSON.stringify(await pts()));
  c = await pts(); await drag(box.x + (c[0][0] + c[1][0]) / 2 + 20, box.y + (c[0][1] + c[1][1]) / 2 + 10, 50, 0); console.log("arrastrar el centro (mueve todo):", JSON.stringify(await pts()));
  // sin borde desde la ventana
  const id = await page.evaluate(() => TkChart.current.X.ch.getOverlays({ name: "tkRect" })[0].id);
  await page.evaluate(id => TkChart.current.X.HK.drawSettings(id, "st"), id); await page.waitForTimeout(300);
  await page.screenshot({ path: "rect-dlg.png" });
  await page.uncheck('.tvd [data-k="bd"]'); await page.waitForTimeout(150); await page.click(".tvd [data-tvok]"); await page.waitForTimeout(300);
  console.log("bd:", await page.evaluate(id => TkChart.current.X.ch.getOverlays({ id })[0].extendData.bd, id));
  await page.mouse.click(box.x + 40, box.y + box.h - 40); await page.waitForTimeout(300);
  c = await pts();
  await page.screenshot({ path: "rect-2.png", clip: { x: box.x + Math.min(c[0][0], c[1][0]) - 40, y: box.y + Math.min(c[0][1], c[1][1]) - 40, width: Math.abs(c[1][0] - c[0][0]) + 80, height: Math.abs(c[1][1] - c[0][1]) + 80 } });
  // sigue pudiéndose elegir sin borde (clic dentro)
  await page.mouse.click(box.x + (c[0][0] + c[1][0]) / 2, box.y + (c[0][1] + c[1][1]) / 2); await page.waitForTimeout(300);
  console.log("elegido sin borde:", await page.evaluate(() => TkChart.__sel != null));
  // las demás figuras sin borde
  await page.evaluate(() => { const X = TkChart.current.X; X.ch.getOverlays({ name: "tkRect" }).forEach(o => X.ch.removeOverlay({ id: o.id })); });
  const others = await page.evaluate(([bw, bh]) => { const X = TkChart.current.X, ch = X.ch, r = {};
    const P = (x, y) => { const q = ch.convertFromPixel([{ x, y }], { paneId: "candle_pane" })[0]; return { timestamp: q.timestamp, value: q.value }; };
    ["tkCircle", "tkEllipse", "tkTriangle", "tkRotRect", "tkSector", "tkPolyline"].forEach((nm, i) => { const cx = bw * (0.12 + 0.15 * i), cy = bh * 0.25;
      [false, true].forEach((bd, j) => { const y = cy + j * bh * 0.35; try { const id = ch.createOverlay({ name: nm, groupId: "draw", points: [P(cx - 40, y - 30), P(cx + 40, y + 30), P(cx + 10, y + 50), P(cx - 30, y + 40)], extendData: { bd, fill: true, fopSet: true, fop: 30 } }); r[nm + (bd ? "+borde" : "")] = typeof id === "string"; } catch (e) { r[nm] = String(e).slice(0, 80); } }); });
    return r; }, [box.w, box.h]);
  console.log("otras sin borde:", JSON.stringify(others));
  await page.waitForTimeout(300); await page.screenshot({ path: "rect-3.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h * 0.85 } });
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 5));
  await browser.close();
})();
