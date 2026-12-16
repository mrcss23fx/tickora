const { open } = require("./harness");
(async () => {
  for (const mobile of [false, true]) {
    const tag = mobile ? "m" : "pc";
    const { browser, page, errors } = await open({ mobile, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-ind2": JSON.stringify([{ n: "RSI", id: "r1", i: {}, s: {} }, { n: "EMA", id: "e1", i: { len: 50 }, s: {} }]) } });
    await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
    await page.addStyleTag({ content: "#toast{display:none!important}" });
    await page.waitForTimeout(1200);
    await page.evaluate(() => { const b = document.querySelector('.gx-lgr [data-lgi="alr"]'); b.click(); });
    await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector("[data-cadd]").click()); await page.waitForTimeout(200);
    await page.focus('[data-c="op"][data-k="1"]'); await page.selectOption('[data-c="op"][data-k="1"]', "outside"); await page.waitForTimeout(200);
    await page.evaluate(() => { document.querySelector(".tvd-b").scrollTop = 0; });
    await page.screenshot({ path: `alrv-${tag}.png` });
    console.log(tag, "foco tras cambiar el operador:", await page.evaluate(() => { const a = document.activeElement; return a ? a.tagName + " " + JSON.stringify(a.dataset) : ""; }));
    console.log(tag, "errores:", errors.filter(e => !/favicon|ERR_|Failed to load resource|WebSocket/.test(e)).slice(0, 5));
    await browser.close();
  }
})();
