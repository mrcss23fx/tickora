// los ajustes guardados con la primera versión pasan a los valores nuevos una vez; los nuevos se respetan
const { open } = require("./harness");
const ok = (n, c, x) => { console.log((c ? "OK  " : "MAL ") + n + (c || x === undefined ? "" : " → " + JSON.stringify(x))); if (!c) process.exitCode = 1; };
(async () => {
  for (const [lsv, want, name] of [
    [{ nwColM: "#e0a33a", nwLow: false, nwLine: true, nwColL: "#8a93a8", up: "#123456" }, { nwColM: "#f2994a", nwLow: false, nwLine: false, nwColL: "#30a46c", up: "#123456", nwV: 2 }, "primera versión → nuevos valores"],
    [{ nwColM: "#ff00ff", nwLow: false, nwV: 2 }, { nwColM: "#ff00ff", nwLow: false }, "los cambios nuevos se respetan"],
    [{ showNews: false }, { nwOn: false }, "quien quitó las noticias no las vuelve a ver"]]) {
    const { browser, page } = await open({ hash: "#analizar", ls: { "tk-onb-done": 1, "tk-cfg": lsv } });
    await page.waitForFunction(() => window.TkChart && TkChart.U && TkChart.U.CFG, null, { timeout: 20000 });
    const c = await page.evaluate(k => { const C = TkChart.U.CFG, o = {}; k.forEach(x => o[x] = C[x]); return o; }, Object.keys(want));
    ok(name, JSON.stringify(c) === JSON.stringify(want), c);
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
