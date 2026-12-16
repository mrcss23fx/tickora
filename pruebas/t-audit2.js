// Dibuja cada herramienta, abre su configuración y guarda capturas del dibujo y de la ventana.
const { open } = require("./harness");
const fs = require("fs");
(async () => {
  const only = process.argv[2] ? process.argv[2].split(",") : null;
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  const tools = await page.evaluate(() => { const X = TkChart.current.X; return Object.keys(X.TOOL_NAME).filter(k => !/^cursor|^eraser$/.test(k)).map(k => { let ts = 3; try { const C = klinecharts.getOverlayClass(k); if (C) ts = new C().totalStep || 3; } catch (e) { } return [k, X.TOOL_NAME[k], ts]; }); });
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  fs.mkdirSync("audit2", { recursive: true });
  const P = [[0.30, 0.65], [0.50, 0.35], [0.65, 0.55], [0.75, 0.30], [0.85, 0.60], [0.55, 0.75], [0.40, 0.45]];
  const out = [];
  for (const [k, name, ts] of tools) {
    if (only && !only.includes(k)) continue;
    if (/tkBrush|tkHighlighter|tkPath|tkPolyline|tkImage|tkEmoji|tkLong|tkShort/.test(k)) continue;
    const e0 = errors.length;
    await page.evaluate(() => { const X = TkChart.current.X; X.ch.removeOverlay({ groupId: "draw" }); X.hideFloat(); X.closeModal(); });
    await page.evaluate(t => TkChart.current.X.setTool(t), k); await page.waitForTimeout(60);
    const n = Math.max(1, ts - 1);
    for (let i = 0; i < n; i++) { const [fx, fy] = P[i % P.length]; await page.mouse.move(box.x + box.w * fx, box.y + box.h * fy, { steps: 2 }); await page.mouse.click(box.x + box.w * fx, box.y + box.h * fy); await page.waitForTimeout(80); }
    await page.waitForTimeout(200);
    await page.screenshot({ path: `audit2/${k}.png`, clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
    const id = await page.evaluate(() => { const X = TkChart.current.X; const l = X.ch.getOverlays({ groupId: "draw" }); return l[0] && l[0].id; });
    let dlg = null;
    if (id) {
      await page.evaluate(id => TkChart.current.X.HK.drawSettings(id), id); await page.waitForTimeout(250);
      dlg = await page.evaluate(() => { const d = document.querySelector(".gx-dlg.tvdlg"); if (!d) return null; return { t: d.querySelector(".tvd-t span").textContent, tabs: [...d.querySelectorAll("[data-tab]")].map(b => b.textContent).join("/"), rows: d.querySelectorAll(".tvd-row,.tvd-lvr").length }; });
      await page.screenshot({ path: `audit2/${k}-dlg.png` });
      await page.evaluate(() => { const b = document.querySelector(".tvd [data-tvcancel]"); b && b.click(); });
    }
    out.push([k, name, dlg ? `${dlg.tabs} · ${dlg.rows} filas` : "SIN VENTANA", errors.slice(e0).filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).join(" | ").slice(0, 160)]);
  }
  console.log(out.map(x => x.join(" | ")).join("\n"));
  await browser.close();
})();
