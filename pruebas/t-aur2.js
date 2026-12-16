const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#inicio", ls: { "tk-onb-done": 1, "tk-style": { id: "tinta" } } });
  await page.waitForTimeout(4000);
  console.log("tras migrar:", await page.evaluate(() => ({ cls: document.documentElement.className, st: localStorage.getItem("tk-style") })));
  const b = await page.$('[title*="stilo"], [aria-label*="stilo"]'); console.log("botón estilo:", !!b);
  if (b) { await b.click(); await page.waitForTimeout(600); await page.screenshot({ path: "aur-estilo.png" });
    await page.click('[data-pick="tinta"]'); await page.waitForTimeout(300); await page.click("[data-save]"); await page.waitForTimeout(300);
    console.log("tras elegir Negro:", await page.evaluate(() => ({ cls: document.documentElement.className, st: localStorage.getItem("tk-style") }))); }
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
  await browser.close();
})();
