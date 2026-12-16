const { open } = require("./harness");
(async () => {
  const mobile = process.argv[2] === "m";
  const { browser, page, errors } = await open({ mobile, hash: "#inicio", ls: { "tk-onb-done": 1, "tk-bgmove": "false" } });
  await page.waitForTimeout(3000);
  for (const s of [0, 120, 240]) { await page.evaluate(s => tkBgAt(s), s); await page.waitForTimeout(200); await page.screenshot({ path: `m3-${mobile ? "m" : "pc"}-${s}.png` }); }
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
  await browser.close();
})();
