const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-lay": { k: "2v", syms: ["EURUSD", "XAUUSD"], sync: {} } } });
  await page.waitForTimeout(4000);
  console.log("paneles:", await page.$$eval(".tkpane", p => p.length));
  await page.click(".gx-sym"); await page.waitForSelector(".mk-root");
  console.log("pie:", await page.$eval(".mk-keys", e => e.textContent));
  await page.fill(".mk-s input", "ibex"); await page.waitForTimeout(400);
  console.log("ibex:", await page.$$eval(".mk-sec", s => s.map(x => x.textContent).join(" | ")), "→", await page.$$eval(".mk-row", r => r.map(x => x.dataset.s).join(", ")));
  await page.fill(".mk-s input", "dax"); await page.waitForTimeout(300);
  await page.keyboard.press("Shift+Enter"); await page.waitForTimeout(1500);
  console.log("mercados de los paneles:", await page.$$eval(".gx-symname", e => e.map(x => x.textContent).join(" / ")));
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|ERR_|503/.test(e)).slice(0, 5));
  await browser.close();
})();
