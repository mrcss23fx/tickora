// Backtesting de futuros (MNQ1!) muy atrás: todos los marcos. El servidor nuevo da las velas antiguas del contado ajustado.
const { open } = require("./harness");
const DAY = 864e5;
(async () => {
  let ok = true; const chk = (c, m, x) => { console.log((c ? "OK  " : "NO  ") + m + (x !== undefined && !c ? " → " + JSON.stringify(x) : "")); if (!c) ok = false; };
  for (const server of ["nuevo", "antiguo"]) {
    const { browser, page, errors, ctx } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-sidehint": 1, "tk-sym": "MNQ1!", "tk-tf": "2h" } });
    const seen = [];
    const mk = (tf, to, n) => { const st = { "1m": 6e4, "5m": 3e5, "15m": 9e5, "30m": 18e5, "1h": 36e5, "4h": 144e5, "1d": DAY, "1w": 7 * DAY }[tf] || 3e5; const end = Math.floor((to || Date.now()) / st) * st - (to ? st : 0); const out = []; for (let i = n - 1; i >= 0; i--) { const t = end - i * st, p = 21000 + 50 * Math.sin(t / 3.6e6); out.push([t, p, p + 4, p - 4, p + 1, 10]); } return out; };
    const LIM = { "1m": 29, "5m": 59, "15m": 59, "30m": 59, "1h": 729, "4h": 729 };
    const fake = async r => {
      const b = JSON.parse(r.request().postData() || "{}"); if (b.sym !== "MNQ1!" || b.catalog || b.quotes) return r.fallback();
      const to = b.to ? b.to * 1000 : null; seen.push([b.tf, to]);
      const old = LIM[b.tf] && to && Date.now() - to > (LIM[b.tf] - 1) * DAY;
      if (server === "antiguo") { if (old) return r.fulfill({ json: { sym: b.sym, bars: [], more: false, delayed: true } }); return r.fulfill({ json: { sym: b.sym, src: "yahoo", bars: mk(b.tf, to, b.last ? 3 : 400), more: true, delayed: true } }); }
      if (old) return r.fulfill({ json: { sym: b.sym, src: "dukascopy-futuro", proxy: "USATECH.IDX/USD", bars: mk(b.tf, to, 1000), more: true, delayed: false, deep: true } });
      return r.fulfill({ json: { sym: b.sym, src: "yahoo", bars: mk(b.tf, to, b.last ? 3 : 400), more: true, deep: true, delayed: true } });
    };
    await page.route(/\/functions\/v1\/velas/, fake);
    await page.waitForTimeout(3500); await page.evaluate(() => { TkChart.current.setSymbol("MNQ1!"); TkChart.current.X.setTf("2h"); }); await page.waitForTimeout(2500);
    await page.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => /Reproducción/.test(x.textContent)); b && b.click(); }); await page.waitForTimeout(800);
    const when = new Date(Date.now() - 200 * DAY); when.setHours(15, 0, 0, 0);
    const v = `${when.getFullYear()}-${String(when.getMonth() + 1).padStart(2, "0")}-${String(when.getDate()).padStart(2, "0")}T15:00`;
    await page.fill(".gx-start input[type=datetime-local]", v); await page.click('.gx-start [data-act="godate"]'); await page.waitForTimeout(2500);
    const off = await page.evaluate(() => TkChart.current.X.tfOff ? TkChart.current.X.tfOff("3m") : null);
    if (server === "antiguo") { chk(!!off || off === null, "servidor antiguo: en 2 h, hace 200 días, 3 min sale bloqueado (lo que le pasaba a Marcos)", off); await browser.close(); continue; }
    chk(!off, "servidor nuevo: en 2 h, hace 200 días, 3 min ya no está bloqueado", off);
    await page.evaluate(() => { window.__toasts = []; const t0 = window.toast; window.toast = m => { __toasts.push(m); return t0(m); }; TkChart.current.X.setTf("3m"); }); await page.waitForTimeout(2500);
    const st = await page.evaluate(() => { const X = TkChart.current.X, R = X.R, b = R.all && R.all[R.idx]; return { tf: X.st.tf, on: R.on, n: R.all ? R.all.length : 0, at: b && b.timestamp, toast: (window.__toasts || []).join(" | ") }; });
    chk(st.tf === "3m" && st.on && st.n > 100 && Math.abs(st.at - when.getTime()) < 2 * 36e5, "cambia a 3 min y sigue en la misma fecha", st);
    chk(/Nasdaq 100 de contado/.test(st.toast), "avisa una vez de dónde salen esas velas", st.toast);
    chk(seen.some(([tf, to]) => tf === "1m" && to && Date.now() - to > 150 * DAY), "pide al servidor velas de 1 min de esa fecha (3 min se arma con ellas)", seen.slice(-4));
    for (const tf of ["1m", "5m", "15m", "45m", "1h"]) { await page.evaluate(t => TkChart.current.X.setTf(t), tf); await page.waitForTimeout(1500); const s2 = await page.evaluate(() => { const X = TkChart.current.X, R = X.R, b = R.all && R.all[R.idx]; return { tf: X.st.tf, at: b && b.timestamp, n: R.all ? R.all.length : 0 }; }); chk(s2.tf === tf && s2.n > 50 && Math.abs(s2.at - when.getTime()) < 2 * 36e5, `también ${tf} en esa fecha`, s2); }
    chk(errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)).length === 0, "sin errores", errors.slice(0, 3));
    await browser.close();
  }
  console.log(ok ? "TODO BIEN" : "HAY FALLOS");
})();
