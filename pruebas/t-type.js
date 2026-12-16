const { open } = require("./harness");
(async () => {
  const { browser, page } = await open({ mobile: false, hash: "#analizar" });
  await page.waitForTimeout(3000);
  await page.click(".gx-sym"); await page.waitForTimeout(300);
  await page.keyboard.type("us30", { delay: 40 });
  console.log("buscador:", await page.$eval(".gx-dlg input", i => i.value));
  await page.keyboard.press("Escape");
  const f = await page.$("#anEntry");
  if (f) { await f.scrollIntoViewIfNeeded(); await f.click(); await page.keyboard.type("1.105", { delay: 40 }); console.log("boleto:", await f.inputValue()); }
  console.log("tfbox visible:", await page.$eval(".gx-tfbox", b => !b.hidden).catch(() => "n/a"));
  await browser.close();
})();
