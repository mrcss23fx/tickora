const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#inicio", ls: { "tk-onb-done": 1, "tk-nav": JSON.stringify("old") } });
  await page.waitForTimeout(3500);
  console.log(await page.evaluate(() => ({ nav5: document.documentElement.classList.contains("nav5"), hbnav: !!document.querySelector(".hbnav"), sw: [...document.querySelectorAll("#main .hx-sw button")].map(b => b.dataset.home3 || b.dataset.home || b.className).join(",") })));
  await page.click("[data-navd]"); await page.waitForTimeout(500);
  console.log(await page.$eval(".nv-mode", b => b.textContent));
  await page.click(".nv-mode"); await page.waitForTimeout(3500);
  console.log("tras cambiar:", await page.evaluate(() => ({ nav5: document.documentElement.classList.contains("nav5"), hbnav: !!document.querySelector(".hbnav") })));
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 5));
  await browser.close();
})();
