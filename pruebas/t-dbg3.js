const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar" });
  await page.waitForSelector(".gx-top", { timeout: 20000 }); await page.waitForTimeout(2500);
  console.log(await page.evaluate(() => ({ slot: document.querySelectorAll("#tvcard .gx-layslot").length, inSlot: document.querySelector(".gx-layslot").innerHTML.slice(0, 80), rail: !!document.querySelector(".rail .rail-lay"), narrow: innerWidth, lt: typeof layToTop })));
  console.log(errors.slice(0, 5));
  await browser.close();
})();
