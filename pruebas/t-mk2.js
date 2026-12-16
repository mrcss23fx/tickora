const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#noticias", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: "mk2-noticias.png", clip: { x: 1000, y: 190, width: 440, height: 90 } });
  const n = await page.evaluate(() => { const s = document.querySelector("select"); const c = s && getComputedStyle(s); return c && { ap: c.appearance || c.webkitAppearance, bg: c.backgroundImage.slice(0, 40), pr: c.paddingRight }; });
  console.log(JSON.stringify(n), "errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
  await browser.close();
})();
