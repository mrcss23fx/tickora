// Dibuja cada herramienta en un gráfico limpio y guarda una captura de cada una.
const { open } = require("./harness");
const fs = require("fs");
(async () => {
  const only = process.argv[2] ? process.argv[2].split(",") : null;
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-notools": false } });
  await page.waitForTimeout(4500);
  const tools = await page.evaluate(() => { const X = TkChart.current.X; return Object.keys(X.TOOL_NAME).filter(k => !/^cursor|^eraser$/.test(k)).map(k => { let ts = 3; try { const C = klinecharts.getOverlayClass(k); if (C) ts = new C().totalStep || 3; } catch (e) { } return [k, X.TOOL_NAME[k], ts]; }); });
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  fs.mkdirSync("audit", { recursive: true });
  const P = [[0.30, 0.65], [0.50, 0.35], [0.65, 0.55], [0.75, 0.30], [0.85, 0.60], [0.55, 0.75], [0.40, 0.45]];
  const out = [];
  for (const [k, name, ts] of tools) {
    if (only && !only.includes(k)) continue;
    if (/tkBrush|tkHighlighter|tkPath|tkPolyline|tkImage|tkEmoji/.test(k)) { out.push([k, name, ts, "libre"]); continue; }
    await page.evaluate(() => { const X = TkChart.current.X; X.ch.removeOverlay({ groupId: "draw" }); X.hideFloat(); });
    await page.evaluate(t => TkChart.current.X.setTool(t), k); await page.waitForTimeout(80);
    const n = Math.max(1, ts - 1);
    for (let i = 0; i < n; i++) { const [fx, fy] = P[i % P.length]; await page.mouse.move(box.x + box.w * fx, box.y + box.h * fy, { steps: 3 }); await page.waitForTimeout(40); await page.mouse.click(box.x + box.w * fx, box.y + box.h * fy); await page.waitForTimeout(90); }
    await page.waitForTimeout(250);
    await page.keyboard.press("Escape");
    const info = await page.evaluate(() => { const X = TkChart.current.X; const l = X.ch.getOverlays({ groupId: "draw" }); return l.map(o => o.name + ":" + o.points.length).join(","); });
    await page.screenshot({ path: `audit/${k}.png`, clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
    out.push([k, name, ts, info]);
  }
  fs.writeFileSync("audit/list.json", JSON.stringify(out, null, 1));
  console.log(out.map(x => x.join(" | ")).join("\n"));
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 6));
  await browser.close();
})();
