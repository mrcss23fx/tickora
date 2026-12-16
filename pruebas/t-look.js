const { open } = require("./harness");
(async () => {
  const mobile = process.argv[2] === "m";
  const { browser, page } = await open({ mobile, hash: "#inicio", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4000);
  for (const h of ["#inicio", "#operaciones", "#rendimiento", "#plan"]) {
    await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(2500);
    await page.screenshot({ path: `look-${mobile ? "m" : "pc"}-${h.slice(1)}.png` });
  }
  console.log(await page.evaluate(() => ({ theme: document.documentElement.dataset.theme, nav: [...document.querySelectorAll("a,button")].filter(a => a.getAttribute("aria-current") === "page" || a.getAttribute("aria-selected") === "true").slice(0, 6).map(a => a.className + " | " + a.textContent.trim().slice(0, 20)) })));
  await browser.close();
})();
