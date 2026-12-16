const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-ind2": [{ n: "AUTOFIB", p: [], c: null, i: { dev: 0.3 } }, { n: "SEB", p: [], c: null }, { n: "BBTREND", p: [], c: null }, { n: "TRSI", p: [], c: null }] } });
  await page.waitForTimeout(6000);
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const r = await page.evaluate(() => { const X = TkChart.current.X, a = X.activeInd(), L = X.ch.getDataList();
    return a.map(x => { const o = X.ch.getIndicators({ id: "tvi_" + x.id })[0]; if (!o) return x.n + ": no"; const res = o.result || [], k = Object.keys(res[L.length - 3] || {}); return x.n + (x.i && x.i.__tf ? "(" + x.i.__tf + ")" : "") + ": " + k.length + " valores · " + TkInd.label(x); }); });
  console.log(r.join("\n"));
  await page.screenshot({ path: "ind5.png", clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
  await browser.close();
})();
