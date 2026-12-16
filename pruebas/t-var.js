const { open } = require("./harness"), V = require("./pal/variants");
(async () => {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(V);
  for (const id of ids) {
    const { browser, page, errors } = await open({ mobile: false, hash: "#inicio", ls: { "tk-onb-done": 1, "tk-style": { id: "tinta" }, "tk-pal3": 1 } });
    await page.waitForTimeout(1500); await page.addStyleTag({ content: V[id].css }); await page.waitForTimeout(3000);
    await page.screenshot({ path: `pal/v-${id}-inicio.png` });
    await page.evaluate(() => { location.hash = "#rendimiento"; }); await page.waitForTimeout(2500);
    await page.screenshot({ path: `pal/v-${id}-progreso.png` });
    console.log(id, "ok", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 3));
    await browser.close();
  }
})();
