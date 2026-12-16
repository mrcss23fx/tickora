const { open } = require("./harness"), V = require("./pal/fondos");
(async () => {
  for (const id of Object.keys(V)) for (const mobile of [false, true]) {
    const { browser, page, errors } = await open({ mobile, hash: "#inicio", ls: { "tk-onb-done": 1, "tk-style": { id: "tinta" }, "tk-pal3": 1, "tk-pal4": 1 } });
    await page.waitForTimeout(1500); await page.addStyleTag({ content: V[id].css }); await page.waitForTimeout(2500);
    await page.screenshot({ path: `pal/f-${id}-${mobile ? "movil" : "inicio"}.png` });
    if (!mobile) { await page.evaluate(() => { location.hash = "#rendimiento"; }); await page.waitForTimeout(2500); await page.screenshot({ path: `pal/f-${id}-progreso.png` }); }
    console.log(id, mobile ? "móvil" : "pc", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 3));
    await browser.close();
  }
})();
