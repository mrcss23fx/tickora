// Perfiles: SVP, PVP y TPO pintados; TPO en 1 h avisa; ajustes y leyenda.
const { open } = require("./harness");
(async () => {
  const cases = [
    ["svp", '"15m"', [{ n: "SVP", id: "s1", i: {}, s: {} }]],
    ["pvp", '"1h"', [{ n: "PVP", id: "p1", i: { per: "Week", vol: "Delta", extPoc: true, vals: true }, s: {} }]],
    ["tpo", '"5m"', [{ n: "TPO", id: "t1", i: {}, s: {} }]],
    ["tpo1h", '"1h"', [{ n: "TPO", id: "t1", i: {}, s: {} }]],
  ];
  for (const [tag, tf, inds] of cases) {
    const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-tf": tf, "tk-ind2": JSON.stringify(inds) } });
    await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
    await page.addStyleTag({ content: "#toast{display:none!important}" });
    await page.waitForTimeout(2500);
    const info = await page.evaluate(() => { const X = TkChart.current.X, ch = X.ch, ind = ch.getIndicators().find(i => /^TV_(SVP|PVP|TPO)$/.test(i.name));
      return { tf: X.st.tf, ind: ind && ind.name, bars: ch.getDataList().length, lg: [...document.querySelectorAll(".gx-lgr .n")].map(e => e.textContent).join(" | ") }; });
    console.log(tag, JSON.stringify(info));
    await page.screenshot({ path: `perf-${tag}.png` });
    if (tag === "tpo") { // acercar para ver las letras
      await page.evaluate(() => { const ch = TkChart.current.X.ch; ch.setBarSpace(14); ch.scrollToRealTime(); });
      await page.waitForTimeout(600); await page.screenshot({ path: `perf-tpo-zoom.png` });
    }
    console.log(tag, "errores:", errors.filter(e => !/favicon|ERR_|Failed to load resource|WebSocket/.test(e)).slice(0, 5));
    await browser.close();
  }
})();
