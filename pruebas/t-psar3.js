const { open } = require("./harness");
(async () => {
  const { browser, page } = await open({ hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-ind2": [] } });
  await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
  await page.evaluate(() => TkChart.current.X.modalInd()); await page.waitForTimeout(300);
  let bad = 0;
  for (const q of ["sar", "parabolic", "psar", "SAR parab"]) {
    await page.fill(".gxi-search input", q); await page.waitForTimeout(250);
    const rows = await page.$$eval(".gxi-add", b => b.map(x => x.dataset.add));
    console.log(q, rows.join(","));
    if (rows[0] !== "PSAR" && q !== "SAR parab") bad = 1;
  }
  console.log(bad ? "MAL orden" : "OK  PSAR primero");
  await browser.close();
})();
