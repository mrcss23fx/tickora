const { open } = require("./harness");
(async () => {
  const mobile = process.argv[2] === "m", light = process.argv[3] === "l";
  const { browser, page, errors } = await open({ mobile, hash: "#inicio", ls: Object.assign({ "tk-onb-done": 1, "tk-pal3": null }, light ? { "tk-theme": "light" } : {}) });
  if (light) await page.evaluate(() => { document.documentElement.dataset.theme = "light"; });
  await page.waitForTimeout(4500);
  console.log(await page.evaluate(() => ({ cls: document.documentElement.className, style: localStorage.getItem("tk-style"), defs: !!document.getElementById("tkgDefs"), theme: document.documentElement.dataset.theme })));
  for (const h of ["#inicio", "#rendimiento", "#backtest"]) {
    await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(2500);
    await page.screenshot({ path: `aur-${mobile ? "m" : "pc"}${light ? "l" : ""}-${h.slice(1)}.png` });
  }
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
  await browser.close();
})();
