const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4500);
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  await page.evaluate(() => TkChart.current.X.setTool("tkAvwap"));
  await page.mouse.click(box.x + box.w * 0.3, box.y + box.h * 0.6); await page.waitForTimeout(300);
  await page.evaluate(() => { const X = TkChart.current.X; const o = X.ch.getOverlays({ groupId: "draw" })[0]; X.ch.overrideOverlay({ id: o.id, extendData: Object.assign({}, o.extendData, { b1: true, b2: true, src: "close" }) }); });
  await page.waitForTimeout(300); await page.keyboard.press("Escape");
  await page.screenshot({ path: "avw.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  console.log(errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).slice(0, 3));
  await browser.close();
})();
