const { open } = require("./harness");
const init = () => { window.TK_TICKS = { subs: [], subscribe(sym, fn) { const o = { sym, fn, off: false }; this.subs.push(o); return () => { o.off = true; }; } }; };
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", init, ls: { "tk-onb-done": 1, "tk-hint-boleto": 1, "tk-tf": '"100T"' } });
  await page.waitForSelector(".g3-bot", { timeout: 15000 }); await page.waitForTimeout(2500);
  const r = await page.evaluate(async () => {
    const X = TkChart.current.X, L0 = X.ch.getDataList(), last = L0[L0.length - 1], subs = TK_TICKS.subs.filter(s => !s.off && s.sym === X.st.sym);
    const seen = []; const orig = X.ch.getDataList;
    let t = Date.now() + 1000, p = last.close; const batch = []; for (let i = 0; i < 250; i++) { t += 30; p = +(p + (i % 7 - 3) * 0.00001).toFixed(5); batch.push([t, p, 0.1]); }
    subs.forEach(s => s.fn(batch)); await new Promise(r => setTimeout(r, 3500));
    const L = X.ch.getDataList(); return { tf: X.st.tf, prov: X.st.prov.id, subs: subs.length, antes: L0.length, despues: L.length, last0: last.timestamp, lastNow: L[L.length - 1].timestamp, t0: batch[0][0], tail: L.slice(-4).map(b => [b.timestamp, b.close]) };
  });
  console.log(JSON.stringify(r));
  console.log("errores:", errors.slice(0, 5));
  await browser.close();
})();
