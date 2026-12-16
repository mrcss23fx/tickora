const { open } = require("./harness");
(async () => {
  const { browser, page } = await open({ mobile: false, hash: "#inicio", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(2500);
  await page.click('text=Gráfico').catch(e => console.log("no click", e.message.slice(0, 80)));
  await page.waitForTimeout(3000);
  console.log(await page.evaluate(() => ({ gx: !!document.querySelector(".gx-top"), hash: location.hash, info: tkBgInfo() })));
  await browser.close();
})();
