// Página Noticias: semana, mes, filtros, buscar, detalle, años pasados y salto al gráfico. MOB=1, THEME=light, SHOT=carpeta.
const { open } = require("./harness"), MOB = !!process.env.MOB, SHOT = process.env.SHOT, TH = process.env.THEME;
const ok = (n, c, x) => { console.log((c ? "OK  " : "MAL ") + n + (c || x === undefined ? "" : " → " + JSON.stringify(x).slice(0, 400))); if (!c) process.exitCode = 1; };
(async () => {
  const { browser, page, errors } = await open({ mobile: MOB, h: MOB ? undefined : 1000, hash: "#hoy", ls: Object.assign({ "tk-onb-done": 1 }, TH ? { "tk-theme": TH } : {}) });
  await page.waitForFunction(() => window.TKAPP && TKAPP.S && window.TK_NWS, null, { timeout: 20000 }); await page.waitForTimeout(1500);
  if (TH) await page.evaluate(t => { document.documentElement.dataset.theme = t; }, TH);
  await page.evaluate(() => { // semana inventada con la forma real del calendario
    const S = TKAPP.S, now = new Date(), mon = new Date(now); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7); const at = (d, h, m) => +mon + d * 864e5 + (h * 60 + m) * 6e4, wd = (now.getDay() + 6) % 7;
    S.trades = [{ id: "x1", symbol: "XAUUSD", open_time: new Date(Date.now() - 864e5).toISOString(), status: "closed", r: 1 }]; S.plan = Object.assign({}, S.plan || {}, { wins: [{ start: "00:05", end: "23:55" }], start: "00:05", end: "23:55" });
    const E = (d, h, m, c, i, t, f, p) => ({ ts: at(d, h, m), date: "", country: c, impact: i, title: t, forecast: f || "", previous: p || "" });
    S.news = { got: Date.now(), err: false, events: [E(0, 0, 50, "JPY", "Low", "Retail Sales y/y", "1.4%", "1.1%"), E(0, 16, 0, "USD", "Medium", "Pending Home Sales m/m", "0.9%", "1.9%"), E(1, 15, 0, "USD", "Low", "HPI m/m", "0.1%", "0.0%"), E(1, 16, 0, "USD", "High", "CB Consumer Confidence", "91.7", "88.7"),
      E(2, 9, 0, "CHF", "Low", "KOF Economic Barometer", "101.5", "101.7"), E(2, 14, 30, "USD", "High", "Unemployment Claims", "219K", "214K"), E(2, 14, 30, "USD", "High", "Non-Farm Employment Change", "55K", "64K"), E(2, 14, 30, "USD", "High", "Unemployment Rate", "4.5%", "4.6%"), E(2, 20, 0, "USD", "High", "FOMC Meeting Minutes"), E(wd, 23, 50, "USD", "High", "FOMC Statement"),
      E(3, 0, 0, "EUR", "Holiday", "Bank Holiday"), E(3, 2, 30, "CNY", "Medium", "Manufacturing PMI", "49.2", "49.2"), E(3, 15, 45, "USD", "Medium", "Chicago PMI", "39.8", "36.3"), E(4, 0, 0, "USD", "Holiday", "Bank Holiday")].sort((a, b) => a.ts - b.ts) };
    location.hash = "#noticias"; }); await page.waitForTimeout(1200);
  const T = s => page.evaluate(q => { const e = document.querySelector(q); return e ? e.innerText : ""; }, s), shot = n => SHOT && page.screenshot({ path: `${SHOT}/${n}-${MOB ? "movil" : "ordenador"}${TH ? "-" + TH : ""}.png`, fullPage: MOB });
  const cal = async () => { if (MOB && !await page.evaluate(() => document.querySelector(".nx-as").classList.contains("op"))) await page.click("[data-cal]"); };
  let t = await T("#nxB"); ok("abre en esta semana", /Esta semana/.test(t) && /Empleo \(NFP\)/.test(t) && /Non-Farm Employment Change/.test(t), t); ok("previsión y anterior", /55K/.test(t) && /64K/.test(t)); ok("dice cuándo no entrar", /No entres de/.test(t)); await shot("pagina");
  ok("no se sale por los lados", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll("#nxB .nx-main,#nxB .nx-r,#nxB .nx-cal")].every(e => !e.offsetParent || e.scrollWidth <= e.clientWidth + 1)), await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
  await page.click('[data-op*="Non-Farm"]'); ok("al tocar una noticia se explica", /empleos nuevos/i.test(await T(".nx-dt"))); await shot("detalle");
  await page.click("[data-fil]"); await page.click('[data-im="Low"]'); await page.click('[data-cu="CNY"]'); t = await T(".nx-lst"); ok("filtros de impacto y divisa", !/KOF/.test(t) && !/CNY/.test(t) && /USD/.test(t)); await shot("filtros"); ok("los filtros se guardan", await page.evaluate(() => { const v = JSON.parse(localStorage.getItem("tk-nfil")); return !v.imp.includes("Low") && !v.cur.includes("CNY"); })); await page.click("[data-frs]"); await page.click("[data-fil]");
  await page.fill(".nx-se input", "chicago"); t = await T(".nx-lst"); ok("buscar", /Chicago/.test(t) && !/NFP/.test(t)); await page.fill(".nx-se input", "");
  await cal(); await page.click('[data-qk="5"]'); t = await T("#nxB"); ok("semana pasada", !/Non-Farm/.test(await T(".nx-lst")) && /Semana:/.test(t), t.slice(0, 200));
  for (const k of ["-12", "-1"]) { await cal(); await page.click(`[data-cm="${k}"]`); } await cal(); if (MOB) await shot("fechas"); await page.click(".nx-cm"); t = await T(".nx-lst"); ok("un mes de otro año, con las fuertes oficiales", /Empleo de EE\. UU\. \(NFP\)/.test(t) && !/Previsión/.test(t), t.slice(0, 200)); await shot("pasado");
  const ts = +await page.getAttribute(".nx-g:not(:disabled)", "data-gr"); await page.click(".nx-g:not(:disabled)"); await page.waitForTimeout(5000);
  ok("«ver en el gráfico» abre el gráfico en esa fecha", await page.evaluate(t => { const v = TK_NWVIS(); return location.hash.startsWith("#analizar") && v && v[0] <= t && v[1] >= t - 864e5; }, ts), [ts, await page.evaluate(() => TK_NWVIS())]); await shot("grafico");
  const er = errors.filter(e => !/favicon|ERR_|Failed to load resource|WebSocket|503/.test(e)); ok("sin errores", !er.length, er); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
