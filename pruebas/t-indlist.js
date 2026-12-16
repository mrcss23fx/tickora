const { open } = require("./harness");
(async () => {
  const { browser, page } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(3500);
  console.log(await page.evaluate(() => { const U = TkChart.U; const by = {}; U.IND.forEach(m => { by[m[3]] = (by[m[3]] || 0) + 1; }); return JSON.stringify({ n: U.IND.length, CATS: U.CATS, by, sample: U.IND.slice(0, 3), tv: U.IND.filter(m => TkInd.has(m[0])).length, last: U.IND.slice(-3) }); }));
  await browser.close();
})();
