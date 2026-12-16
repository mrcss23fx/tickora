const { open } = require("./harness");
(async () => {
  for (const theme of ["dark", "light"]) {
    const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", theme });
    await page.waitForSelector(".gx-top", { timeout: 20000 }); await page.waitForTimeout(2000);
    await page.screenshot({ path: `ic-${theme}-bar.png`, clip: { x: 0, y: 0, width: 1440, height: 52 } });
    await page.screenshot({ path: `ic-${theme}-side.png`, clip: { x: 0, y: 40, width: 60, height: 820 } });
    for (const g of ["lines", "fib", "patterns", "measure", "shapes", "text"]) { await page.click(`[data-more="${g}"]`); await page.waitForTimeout(250); const b = await page.$eval(".gx-pop", e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, Math.min(r.height, 850)]; }); await page.screenshot({ path: `ic-${theme}-${g}.png`, clip: { x: b[0], y: b[1], width: Math.min(b[2], 420), height: b[3] } }); await page.keyboard.press("Escape"); await page.waitForTimeout(150); }
    console.log(theme, errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 3));
    await browser.close();
  }
})();
