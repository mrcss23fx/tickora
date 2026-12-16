const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  // una larga en el pasado, para que el precio haya recorrido la caja
  await page.evaluate(() => TkChart.current.X.setTool("tkLong"));
  await page.mouse.move(box.x + box.w * 0.30, box.y + box.h * 0.62); await page.mouse.click(box.x + box.w * 0.30, box.y + box.h * 0.62); await page.waitForTimeout(400);
  await page.evaluate(() => TkChart.current.X.setTool("tkShort"));
  await page.mouse.move(box.x + box.w * 0.62, box.y + box.h * 0.35); await page.mouse.click(box.x + box.w * 0.62, box.y + box.h * 0.35); await page.waitForTimeout(400);
  await page.mouse.click(box.x + 40, box.y + box.h - 40); await page.waitForTimeout(300);
  await page.screenshot({ path: "pos2-1.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  const id = await page.evaluate(() => TkChart.current.X.ch.getOverlays({ groupId: "draw" }).find(o => o.name === "tkPos").id);
  await page.evaluate(id => TkChart.current.X.HK.drawSettings(id, "st"), id); await page.waitForTimeout(300);
  await page.uncheck('.tvd [data-k="lbAmt"]'); await page.uncheck('.tvd [data-k="lbQty"]'); await page.uncheck('.tvd [data-k="labSl"]'); await page.waitForTimeout(200);
  await page.screenshot({ path: "pos2-2.png" });
  await page.click(".tvd [data-tvok]"); await page.waitForTimeout(300);
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 5));
  await browser.close();
})();
