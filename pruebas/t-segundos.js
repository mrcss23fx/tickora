// Velas de 15 y 30 segundos: a la vista en el menú y también en los futuros (MNQ1!). Con MOB=1, en el móvil. SHOT=carpeta guarda capturas.
const { open } = require("./harness");
(async () => {
  let ok = true; const chk = (c, m, x) => { console.log((c ? "OK  " : "NO  ") + m + (x !== undefined && !c ? " → " + JSON.stringify(x) : "")); if (!c) ok = false; };
  const mobile = !!process.env.MOB, shot = (p, n) => process.env.SHOT ? p.screenshot({ path: `${process.env.SHOT}/${n}-${mobile ? "movil" : "ordenador"}.png` }) : null;
  const { browser, page, errors } = await open({ mobile, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-sidehint": 1, "tk-hint-boleto": 1, "tk-tf": '"5m"', "tk-tfgrp": JSON.stringify({ tick: true, s: true, range: true }) } });
  await page.waitForTimeout(3000);
  await page.evaluate(() => { window.__t = []; const t0 = window.toast; window.toast = m => { __t.push(m); return t0(m); }; TkChart.current.setSymbol("MNQ1!"); }); await page.waitForTimeout(1500);
  const info = () => page.evaluate(() => { const X = TkChart.current.X, L = X.ch.getDataList(), d = L.slice(1).map((b, i) => b.timestamp - L[i].timestamp); return { tf: X.st.tf, sym: X.st.sym, n: L.length, min: Math.min(...d), mal: L.filter(b => b.timestamp % ({ "15s": 15e3, "30s": 3e4 }[X.st.tf] || 1)).length, fin: Date.now() - L[L.length - 1].timestamp, last: L[L.length - 1].close }; });
  for (const [k, ms] of [["15s", 15e3], ["30s", 3e4]]) {
    await page.click(".gx-tfdd"); await page.waitForTimeout(300);
    const b = page.locator(`[data-pick="${k}"]`); chk(await b.isVisible() && !(await b.getAttribute("aria-disabled")), `${k} se ve en el menú sin desplegar nada y se puede elegir en MNQ`);
    if (k === "15s") { await b.scrollIntoViewIfNeeded(); await shot(page, "menu"); }
    await b.click(); await page.waitForTimeout(2500);
    const i = await info(); chk(i.tf === k && i.sym === "MNQ1!" && i.n > 50 && i.min === ms && !i.mal && i.fin < ms + 5000, `MNQ1! en ${k}: velas en su sitio y hasta ahora`, i);
    if (k === "15s") await shot(page, "mnq-15s");
  }
  const T = await page.evaluate(() => __t.filter(x => /segundos/.test(x))); chk(T.length === 1 && /Nasdaq 100 de contado/.test(T[0]), "avisa una sola vez de con qué se calculan", T);
  const off = await page.evaluate(() => { const X = TkChart.current.X, a = [X.tfOff("100T")]; TkChart.current.setSymbol("ZW1!"); return a.concat(X.tfOff("15s")); }); chk(off.every(Boolean), "ticks en futuros y segundos del trigo: siguen bloqueados y lo dicen", off);
  await page.evaluate(() => TkChart.current.setSymbol("EURUSD")); await page.waitForTimeout(2000); await page.evaluate(() => TkChart.current.X.setTf("15s")); await page.waitForTimeout(2000);
  const e = await info(); chk(e.tf === "15s" && e.n > 50 && e.min === 15e3, "EURUSD en 15 s", e);
  const bad = errors.filter(x => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(x)); chk(!bad.length, "sin errores", bad.slice(0, 3));
  await browser.close(); console.log(ok ? "TODO BIEN" : "HAY FALLOS"); process.exit(ok ? 0 : 1);
})();
