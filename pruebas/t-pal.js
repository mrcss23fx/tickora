const { open } = require("./harness"), P = require("./pal/palettes");
(async () => {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(P);
  for (const id of ids) {
    const p = P[id], ls = { "tk-onb-done": 1, "tk-style": id === "ahora" ? { id: "aurora" } : { id: "tinta" }, "tk-pal3": 1 };
    if (p.light) ls["tk-theme"] = "light";
    const { browser, page, errors } = await open({ mobile: false, hash: "#inicio", ls });
    await page.waitForTimeout(1500);
    if (p.light) await page.evaluate(() => { document.documentElement.dataset.theme = "light"; });
    if (p.css) await page.addStyleTag({ content: p.css });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `pal/${id}-inicio.png` });
    await page.evaluate(() => { location.hash = "#rendimiento"; }); await page.waitForTimeout(2500);
    await page.screenshot({ path: `pal/${id}-progreso.png` });
    console.log(id, "ok", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 3));
    await browser.close();
  }
})();
