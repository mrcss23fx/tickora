// Diagnóstico: para cada herramienta, dibujarla, quitar la selección, pulsar encima (en la línea o el cuerpo) y en su texto, y borrar con la tecla.
const { open } = require("./harness");
const only = process.argv[2] ? process.argv[2].split(",") : null;
const SKIP = /tkBrush|tkHighlighter|tkPath|tkPolyline|tkImage|tkEmoji|tkMeasure/;
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-sidehint": 1 } });
  await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
  await page.waitForTimeout(1500); await page.addStyleTag({ content: "#toast{display:none!important}" });
  const tools = await page.evaluate(() => { const X = TkChart.current.X; return Object.keys(X.TOOL_NAME).filter(k => !/^cursor|^eraser$/.test(k)).map(k => { let ts = 3; try { const C = klinecharts.getOverlayClass(k); if (C) ts = new C().totalStep || 3; } catch (e) { } return [k, ts]; }); });
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const P = [[0.30, 0.65], [0.50, 0.35], [0.65, 0.55], [0.75, 0.30], [0.85, 0.60], [0.55, 0.75], [0.40, 0.45]];
  const clearAll = () => page.evaluate(() => { const X = TkChart.current.X; X.hideFloat(); X.ch.removeOverlay({ groupId: "draw" }); X.st.sel = null; });
  const draw = async (k, ts) => {
    await page.evaluate(t => { const X = TkChart.current.X; X.hideFloat(); X.closeModal(); X.setTool(t); }, k); await page.waitForTimeout(60);
    const n = Math.max(1, ts - 1);
    for (let i = 0; i < n; i++) { const [fx, fy] = P[i % P.length]; await page.mouse.move(box.x + box.w * fx, box.y + box.h * fy, { steps: 2 }); await page.mouse.click(box.x + box.w * fx, box.y + box.h * fy); await page.waitForTimeout(90); }
    await page.waitForTimeout(150);
    return page.evaluate(() => { const l = TkChart.current.X.ch.getOverlays({ groupId: "draw" }); return l.length ? l[l.length - 1].id : null; });
  };
  const deselect = async () => { await page.keyboard.press("Escape"); await page.mouse.click(box.x + box.w * 0.08, box.y + box.h * 0.08); await page.waitForTimeout(120); await page.keyboard.press("Escape"); await page.waitForTimeout(60); };
  const cands = id => page.evaluate(id => { const X = TkChart.current.X, o = X.getOv(id), ch = X.ch; const px = ch.convertToPixel(o.points.map(q => ({ timestamp: q.timestamp, value: q.value })), { paneId: "candle_pane" });
    const out = []; if (px[0] && px[1]) { out.push({ x: (px[0].x + px[1].x) / 2, y: (px[0].y + px[1].y) / 2, k: "mitad" }); out.push({ x: px[0].x * 0.75 + px[1].x * 0.25, y: px[0].y * 0.75 + px[1].y * 0.25, k: "cuarto" }); }
    if (px[0]) out.push({ x: px[0].x, y: px[0].y, k: "punto" });
    if (px.length >= 3) out.push({ x: (px[0].x + px[1].x + px[2].x) / 3, y: (px[0].y + px[1].y + px[2].y) / 3, k: "dentro" });
    if (px[0]) [[0, 12], [0, -12], [12, 0], [40, 0], [0, 20], [0, -20]].forEach(([dx, dy]) => out.push({ x: px[0].x + dx, y: px[0].y + dy, k: "cerca" }));
    return out; }, id);
  const textAt = id => page.evaluate(id => { const r = TkChart.U.D.TXR.get(id); if (!r) return null; if (r.kind === "box") return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    const H = r.size + (r.n - 1) * r.lh, u0 = r.align === "left" ? 0 : r.align === "right" ? -r.w : -r.w / 2, u = u0 + r.w / 2, v = r.bl === "bottom" ? r.dy - H / 2 : r.bl === "top" ? r.dy + H / 2 : r.dy;
    return { x: r.x + u * Math.cos(r.ang) - v * Math.sin(r.ang), y: r.y + u * Math.sin(r.ang) + v * Math.cos(r.ang) }; }, id);
  const clickAt = async (x, y) => { await page.mouse.move(x - 18, y + 12); await page.mouse.move(x, y, { steps: 4 }); await page.waitForTimeout(40); await page.mouse.down(); await page.mouse.up(); };
  const selOf = () => page.evaluate(() => TkChart.current.X.st.sel);
  const res = [];
  for (const [k, ts] of tools) {
    if (SKIP.test(k) || (only && !only.includes(k))) continue;
    await clearAll();
    const id = await draw(k, ts); if (!id) { res.push([k, "no se dibuja"]); continue; }
    const row = { k };
    // 1) pulsar en la línea o el cuerpo
    await deselect(); let how = null;
    for (const c of await cands(id)) { await clickAt(box.x + c.x, box.y + c.y); await page.waitForTimeout(150); if (await selOf() === id) { how = c.k; break; } await deselect(); }
    row.sel = how || "NO";
    // 2) borrar con Retroceso
    if (how) { await page.keyboard.press("Backspace"); await page.waitForTimeout(150); row.del = await page.evaluate(id => !TkChart.current.X.getOv(id), id) ? "ok" : "NO"; }
    // 3) con texto: pulsar el texto sin estar elegido
    await clearAll(); const id2 = await draw(k, ts);
    const hasTxt = await page.evaluate(id => { const X = TkChart.current.X, o = X.getOv(id); X.ch.overrideOverlay({ id, extendData: Object.assign({}, o.extendData || {}, { text: "Texto de prueba" }) }); return true; }, id2);
    await deselect(); await page.waitForTimeout(150);
    const tp = await textAt(id2);
    if (tp) { await clickAt(box.x + tp.x, box.y + tp.y); await page.waitForTimeout(450); const s = await selOf(); const ed = await page.evaluate(() => !!document.querySelector(".tvat-in")); row.txt = s === id2 ? (ed ? "elige+escribe" : "ok") : ed ? "solo escribe" : "NO"; if (ed) await page.keyboard.press("Escape"); }
    else row.txt = "-";
    res.push(row);
  }
  const bad = res.filter(r => r.sel === "NO" || r.del === "NO" || (r.txt && /NO|solo/.test(r.txt)));
  console.log("herramientas:", res.length, "con fallos:", bad.length);
  bad.forEach(r => console.log(JSON.stringify(r)));
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 5));
  await browser.close();
})();
