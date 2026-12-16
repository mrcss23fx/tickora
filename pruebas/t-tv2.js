const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  await page.evaluate(() => TkChart.current.X.setTool("segment"));
  const P = [[0.35, 0.6], [0.6, 0.35]];
  for (const [fx, fy] of P) { await page.mouse.move(box.x + box.w * fx, box.y + box.h * fy); await page.mouse.click(box.x + box.w * fx, box.y + box.h * fy); await page.waitForTimeout(150); }
  await page.waitForTimeout(300);
  await page.mouse.click(box.x + 60, box.y + box.h - 80); await page.waitForTimeout(300);
  const mx = box.x + box.w * 0.475, my = box.y + box.h * 0.475;
  await page.mouse.dblclick(mx, my); await page.waitForTimeout(500);
  console.log("doble clic:", await page.evaluate(() => { const d = document.querySelector(".gx-dlg.tvdlg .tvd-t span"); return d ? d.textContent : null; }));
  await page.click(".tvd [data-tvcancel]"); await page.waitForTimeout(200);
  await page.mouse.click(mx, my, { button: "right" }); await page.waitForTimeout(400);
  const items = await page.evaluate(() => [...document.querySelectorAll("[role=menu] [role=menuitem], .g3-menu button")].map(b => b.textContent.trim()).filter(Boolean).slice(0, 20));
  console.log("menú:", JSON.stringify(items));
  const cfg = await page.$('text=Configuración…'); if (cfg) { await cfg.click(); await page.waitForTimeout(300); }
  console.log("desde menú:", await page.evaluate(() => !!document.querySelector(".gx-dlg.tvdlg")));
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 6));
  await browser.close();
})();
