// Cursores al estirar y mover, «+ Añadir texto» que no bloquea, pulsar el texto elige el dibujo y Supr siempre borra.
const { open } = require("./harness");
(async () => {
  let ok = true; const chk = (c, m, x) => { console.log((c ? "OK  " : "NO  ") + m + (x !== undefined && !c ? " → " + JSON.stringify(x) : "")); if (!c) ok = false; };
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-sidehint": 1 } });
  await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
  await page.waitForTimeout(1500); await page.addStyleTag({ content: "#toast{display:none!important}" });
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const A = (x, y) => [box.x + x, box.y + y];
  const mv = async (x, y) => { await page.mouse.move(box.x + x, box.y + y, { steps: 4 }); await page.waitForTimeout(60); };
  const cur = (x, y) => page.evaluate(([x, y]) => getComputedStyle(document.elementFromPoint(x, y)).cursor, A(x, y));
  const draw = async (k, pts) => { await page.evaluate(t => { const X = TkChart.current.X; X.hideFloat(); X.setTool(t); }, k); for (const [x, y] of pts) { await mv(x, y); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(90); } await page.waitForTimeout(200); return page.evaluate(() => { const l = TkChart.current.X.ch.getOverlays({ groupId: "draw" }); return l[l.length - 1].id; }); };
  const px = id => page.evaluate(id => { const X = TkChart.current.X, o = X.getOv(id); return X.ch.convertToPixel(o.points.map(q => ({ timestamp: q.timestamp, value: q.value })), { paneId: "candle_pane" }); }, id);
  const clear = () => page.evaluate(() => { const X = TkChart.current.X; X.hideFloat(); X.ch.removeOverlay({ groupId: "draw" }); });
  // 1) rectángulo grande elegido: asas y cuerpo
  const r = await draw("tkRect", [[300, 420], [620, 220]]); const p = await px(r);
  const x0 = Math.min(p[0].x, p[1].x), x1 = Math.max(p[0].x, p[1].x), y0 = Math.min(p[0].y, p[1].y), y1 = Math.max(p[0].y, p[1].y);
  await mv(p[0].x, p[0].y); const c0 = await cur(p[0].x, p[0].y);
  await mv(x1, (y0 + y1) / 2); const cR = await cur(x1, (y0 + y1) / 2);
  await mv((x0 + x1) / 2, y0); const cT = await cur((x0 + x1) / 2, y0);
  await mv(x0 + 30, y0 + 30); const cB = await cur(x0 + 30, y0 + 30);
  chk(/resize/.test(c0) && /nesw|nwse/.test(c0), "esquina del rectángulo: flechas en diagonal", c0);
  chk(cR === "ew-resize", "lado derecho: flechas a lo ancho", cR);
  chk(cT === "ns-resize", "lado de arriba: flechas a lo alto", cT);
  chk(cB === "pointer", "encima del rectángulo: la mano", cB);
  await page.mouse.down(); await mv(x0 + 60, y0 + 50); const cG = await cur(x0 + 60, y0 + 50); await page.mouse.up(); await page.waitForTimeout(120);
  chk(cG === "grabbing", "al arrastrarlo: la mano cerrada", cG);
  const p2 = await px(r); chk(Math.abs(p2[0].x - p[0].x - 30) < 3, "y se ha movido", [p[0], p2[0]]);
  // estirar desde el lado derecho
  const q = await px(r), qx1 = Math.max(q[0].x, q[1].x), qym = (q[0].y + q[1].y) / 2;
  await mv(qx1, qym); await page.mouse.down(); await mv(qx1 + 80, qym + 40); const cD = await cur(qx1 + 80, qym + 40); await page.mouse.up(); await page.waitForTimeout(150);
  const q2 = await px(r); chk(cD === "ew-resize" && Math.abs(Math.max(q2[0].x, q2[1].x) - qx1 - 80) < 4 && Math.abs(q2[0].y - q[0].y) < 2, "estirar a lo ancho: el cursor se queda y solo cambia el ancho", { cD, q, q2 });
  // 2) «+ Añadir texto» en uno grande: un clic quieto escribe; arrastrar mueve
  const c = await px(r), cx = (c[0].x + c[1].x) / 2, cy = (c[0].y + c[1].y) / 2;
  await mv(cx - 40, cy + 30); await mv(cx, cy); const hintOn = await page.evaluate(() => !document.querySelector(".tvat").hidden);
  chk(hintOn, "rectángulo grande: sale «+ Añadir texto»");
  chk(await cur(cx, cy) === "text", "y encima de él, el cursor de escribir", await cur(cx, cy));
  await page.mouse.down(); await mv(cx + 50, cy + 20); await page.mouse.up(); await page.waitForTimeout(400);
  const c2 = await px(r); chk(Math.abs((c2[0].x + c2[1].x) / 2 - cx - 50) < 4 && !(await page.evaluate(() => !!document.querySelector(".tvat-in"))), "arrastrar desde «+ Añadir texto» mueve el rectángulo (no se pone a escribir)", { c2 });
  const nx = (c2[0].x + c2[1].x) / 2, ny = (c2[0].y + c2[1].y) / 2; await mv(nx - 30, ny + 20); await mv(nx, ny); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(300);
  chk(await page.evaluate(() => !!document.querySelector(".tvat-in")), "un clic en «+ Añadir texto» abre la escritura");
  await page.keyboard.type("Zona"); await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  chk(await page.evaluate(id => (TkChart.current.X.getOv(id).extendData || {}).text === "Zona", r), "y guarda lo escrito");
  // 3) rectángulo pequeño: sin «Añadir texto», se mueve y se estira
  await clear(); const s = await draw("tkRect", [[400, 300], [455, 325]]); const sp = await px(s), sx = (sp[0].x + sp[1].x) / 2, sy = (sp[0].y + sp[1].y) / 2;
  await mv(sx - 20, sy + 30); await mv(sx, sy);
  chk(await page.evaluate(() => document.querySelector(".tvat").hidden), "rectángulo pequeño: no sale «+ Añadir texto»");
  await page.mouse.down(); await mv(sx + 40, sy + 30); await page.mouse.up(); await page.waitForTimeout(300);
  const sp2 = await px(s); chk(Math.abs(sp2[0].x - sp[0].x - 40) < 3 && !(await page.evaluate(() => !!document.querySelector(".tvat-in"))), "se mueve sin ponerse a escribir", [sp[0], sp2[0]]);
  // 4) línea horizontal y línea de tendencia: cursores de sus puntos
  await clear(); const h = await draw("horizontalStraightLine", [[500, 260]]); const hp = await px(h); await mv(hp[0].x - 30, hp[0].y); await mv(hp[0].x, hp[0].y);
  chk(await cur(hp[0].x, hp[0].y) === "ns-resize", "punto de la línea horizontal: flechas arriba y abajo", await cur(hp[0].x, hp[0].y));
  await clear(); const sg = await draw("segment", [[300, 420], [600, 250]]); const gp = await px(sg); await mv(gp[1].x - 20, gp[1].y + 20); await mv(gp[1].x, gp[1].y);
  chk(await cur(gp[1].x, gp[1].y) === "move", "extremo de la línea de tendencia: flechas en cruz", await cur(gp[1].x, gp[1].y));
  // 5) pulsar el texto elige el dibujo; Esc y pulsar fuera del lienzo; volver a pulsar y borrar
  await page.evaluate(id => { const X = TkChart.current.X, o = X.getOv(id); X.ch.overrideOverlay({ id, extendData: Object.assign({}, o.extendData, { text: "Soporte clave" }) }); }, sg);
  await page.keyboard.press("Escape"); await page.waitForTimeout(150);
  chk(await page.evaluate(() => !TkChart.current.X.ch.getChartStore().getClickOverlayInfo().overlay), "Esc quita también los puntos (ya no parece elegido)");
  await page.mouse.click(box.x + 30, box.y + 12); await page.waitForTimeout(100); // en la leyenda (fuera del lienzo)
  const tp = await page.evaluate(id => { const r = TkChart.U.D.TXR.get(id); const H = r.size, u = 0, v = r.bl === "bottom" ? r.dy - H / 2 : r.bl === "top" ? r.dy + H / 2 : r.dy; return { x: r.x - v * Math.sin(r.ang), y: r.y + v * Math.cos(r.ang) }; }, sg);
  await mv(tp.x - 30, tp.y - 20); await mv(tp.x, tp.y); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(200);
  chk(await page.evaluate(id => TkChart.current.X.st.sel === id, sg), "pulsar el texto elige la línea");
  await page.keyboard.press("Backspace"); await page.waitForTimeout(150);
  chk(await page.evaluate(id => !TkChart.current.X.getOv(id), sg), "y Retroceso la borra");
  // 6) muchas veces seguidas: elegir, Esc, volver a elegir y Supr
  await clear(); let fails = 0;
  for (let i = 0; i < 6; i++) { const id = await draw("segment", [[300 + i * 20, 420], [600 + i * 20, 250]]); await page.keyboard.press("Escape"); if (i % 2) await page.mouse.click(box.x + 30, box.y + 12); else await page.mouse.click(box.x + 60, box.y + box.h - 60); await page.waitForTimeout(100);
    const g = await px(id), mx = (g[0].x + g[1].x) / 2, my = (g[0].y + g[1].y) / 2; await mv(mx - 20, my + 20); await mv(mx, my); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(120);
    await page.keyboard.press(i % 2 ? "Delete" : "Backspace"); await page.waitForTimeout(120); if (await page.evaluate(id => !!TkChart.current.X.getOv(id), id)) fails++; }
  chk(fails === 0, "6 veces seguidas: pulsar y borrar con Supr o Retroceso funciona siempre", fails);
  // 7) de un dibujo a otro directamente
  await clear(); const a1 = await draw("segment", [[300, 420], [560, 260]]); const b1 = await draw("segment", [[620, 450], [860, 300]]);
  const ga = await px(a1), gb = await px(b1);
  await mv((ga[0].x + ga[1].x) / 2 - 15, (ga[0].y + ga[1].y) / 2 + 15); await mv((ga[0].x + ga[1].x) / 2, (ga[0].y + ga[1].y) / 2); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(120);
  await mv((gb[0].x + gb[1].x) / 2 - 15, (gb[0].y + gb[1].y) / 2 + 15); await mv((gb[0].x + gb[1].x) / 2, (gb[0].y + gb[1].y) / 2); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(120);
  const sw = await page.evaluate(() => { const X = TkChart.current.X, c = X.ch.getChartStore().getClickOverlayInfo(); return { sel: X.st.sel, lib: c.overlay && c.overlay.id }; });
  chk(sw.sel === b1 && sw.lib === b1, "pasar de un dibujo a otro: queda elegido el segundo (también para la librería)", sw);
  await page.keyboard.press("Delete"); await page.waitForTimeout(120);
  chk(await page.evaluate(([a, b]) => !!TkChart.current.X.getOv(a) && !TkChart.current.X.getOv(b), [a1, b1]), "y Supr borra el segundo, no el primero");
  chk(errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).length === 0, "sin errores", errors.slice(0, 3));
  console.log(ok ? "TODO BIEN" : "HAY FALLOS");
  await browser.close();
})();
