const { open } = require("./harness");
const init = require("fs").readFileSync("t-mt5.js", "utf8").match(/const init = \(\) => \{[\s\S]*?\n\};/)[0];
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", init: new Function(init.replace("const init = () => {", "").replace(/\};$/, "")) , ls: { "tk-tf": "5m" } });
  await page.waitForSelector(".gx-qo .gx-qb", { timeout: 20000 }); await page.waitForTimeout(2000);
  await page.click(".gx-acslot [data-qo=mode]"); await page.click('.gx-pop [data-pick="a1"]'); await page.waitForTimeout(500);
  console.log(await page.evaluate(() => { const H = TkChart.current.X.HK; try { return { on: H.qoReal.on(), html: (H.qoReal.html() || "null").slice(0, 200), hasPaint: !!H.paintQo }; } catch (e) { return "ERR " + e.message + e.stack.slice(0, 300); } }));
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
  await browser.close();
})();
