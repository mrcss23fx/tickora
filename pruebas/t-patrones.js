const { open } = require("./harness");
(async () => {
  for (const tf of ['"1h"', '"15m"']) {
    const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-tf": tf, "tk-ind2": JSON.stringify([{ n: "AUTOPAT", id: "p1", i: { len: 4 }, s: {} }]) } });
    await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
    await page.addStyleTag({ content: "#toast{display:none!important}" }); await page.waitForTimeout(2500);
    const r = await page.evaluate(() => { const X = TkChart.current.X, L = X.ch.getDataList(), S = TkInd.SPECS.AUTOPAT, x = X.activeInd()[0]; const R = S.calc(L, TkInd.inputsOf(S, x), { tf: X.st.tf }); return { n: L.length, pat: R.$pat.map(p => p.t + (p.brk > 0 ? "✓" : "") + "@" + p.beg + "-" + p.end).join(" "), lg: document.querySelector(".gx-lgr .n").textContent }; });
    console.log(tf, JSON.stringify(r));
    await page.screenshot({ path: "patrones-" + tf.replace(/"/g, "") + ".png" });
    console.log("errores:", errors.filter(e => !/favicon|ERR_|Failed to load resource|WebSocket|503/.test(e)).slice(0, 5));
    await browser.close();
  }
})();
