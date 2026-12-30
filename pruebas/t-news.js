// Noticias: Hoy, Noticias y el gráfico usan la misma regla (las que mueven tus mercados)
const { open } = require("./harness");
const ok = (n, c, x) => { console.log((c ? "OK  " : "MAL ") + n + (c || x === undefined ? "" : " → " + JSON.stringify(x).slice(0, 400))); if (!c) process.exitCode = 1; };
(async () => {
  const { browser, page, errors } = await open({ hash: "#hoy", ls: { "tk-onb-done": 1 } });
  await page.waitForFunction(() => window.TKAPP && TKAPP.S, null, { timeout: 20000 }); await page.waitForTimeout(1500);
  const r = await page.evaluate(async () => {
    const A = TKAPP, S = A.S, d = new Date(); d.setHours(0, 0, 0, 0); const at = (h, m) => d.getTime() + (h * 60 + m) * 6e4;
    S.plan = Object.assign({}, S.plan || {}, { wins: [{ start: "00:05", end: "23:55" }], start: "00:05", end: "23:55" });
    S.trades = [{ id: "x1", symbol: "XAUUSD", open_time: new Date(Date.now() - 864e5).toISOString(), status: "closed", r: 1 }];
    S.news = { got: Date.now(), err: false, events: [
      { ts: at(23, 40), country: "CAD", impact: "High", title: "BOC Rate Statement" },
      { ts: at(23, 45), country: "USD", impact: "High", title: "FOMC Statement" },
      { ts: at(23, 45), country: "USD", impact: "High", title: "Federal Funds Rate" }] };
    const aff = ["XAUUSD|USD", "XAUUSD|CAD", "EURUSD|EUR", "MNQ1!|USD", "GER40|EUR", "XAUUSD|AUD", "GBPAUD|AUD"].map(k => { const [s, c] = k.split("|"); return k + "=" + A.newsAffects(s, c); });
    location.hash = "#noticias"; await new Promise(r => setTimeout(r, 900));
    const nt = (document.querySelector(".nx-pl>div") || {}).innerText || "";
    location.hash = "#hoy"; await new Promise(r => setTimeout(r, 900));
    const ht = document.querySelector("main").innerText;
    return { aff, my: A.myMarkets(), nt, nCad: /CAD|BOC|Canad/.test(nt), nUsd: /USD|FOMC|Fed/.test(nt), hCad: /CAD BOC/.test(ht), hUsd: /FOMC/.test(ht) };
  });
  ok("regla de divisas", r.aff.join() === "XAUUSD|USD=true,XAUUSD|CAD=false,EURUSD|EUR=true,MNQ1!|USD=true,GER40|EUR=true,XAUUSD|AUD=false,GBPAUD|AUD=true", r.aff);
  ok("Noticias: «La próxima fuerte» es la de USD y no la de CAD para quien opera oro", !r.nCad && r.nUsd, r);
  ok("Hoy: sin la noticia de CAD, con la de USD", !r.hCad && r.hUsd, r);
  ok("sin errores", !errors.filter(e => !/favicon|ERR_|Failed to load resource|WebSocket|503/.test(e)).length, errors);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
