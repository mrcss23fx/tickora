// Arnés de pruebas: sirve la app local con Supabase simulado (sesión falsa, tablas vacías, velas sintéticas).
// Uso: const { open } = require("./harness"); const { page, browser } = await open({ mobile:false, hash:"#analizar" });
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");

const NM = path.join(__dirname, "node_modules");
let EXTRA_REST = null;
const CALLS = [];
/* catálogo de prueba con la forma real de la función «velas» {catalog:1} */
const CATALOG = [
  ["EURUSD","fx","may","","Euro vs US Dollar",5],["GBPUSD","fx","may","","Pound vs US Dollar",5],["USDJPY","fx","may","","US Dollar vs Yen",3],["AUDUSD","fx","may","","AUD vs USD",5],["USDCAD","fx","may","","USD vs CAD",5],["USDCHF","fx","may","","USD vs CHF",5],["NZDUSD","fx","may","","NZD vs USD",5],
  ["EURJPY","fx","cru","","",3],["GBPJPY","fx","cru","","",3],["EURGBP","fx","cru","","",5],["EURCHF","fx","cru","","",5],["AUDJPY","fx","cru","","",3],["USDMXN","fx","cru","","",5],["EURHUF","fx","cru","","",3],["USDTRY","fx","cru","","",5],["AEDJPY","fx","cru","","",3],
  ["XAUUSD","com","met","","Gold",2],["XAGUSD","com","met","","Silver",3],["XAUEUR","com","met","","Gold vs Euro",2],["XPTUSD","com","met","","Platinum",2],["USOIL","com","ene","","US Light Crude Oil",2],["UKOIL","com","ene","","US Brent Crude Oil",2],["NATGAS","com","ene","","Natural Gas",3],["COCOA","com","agr","","NY Cocoa",2],["COFFEE","com","agr","","Coffee Arabica",2],
  ["US30","idx","am","US","USA 30 Index",1],["US500","idx","am","US","USA 500 Index",1],["NAS100","idx","am","US","USA 100 Technical Index",1],["US2000","idx","am","US","US Small Cap 2000",2],["DXY","idx","am","US","US Dollar Index",3],["VIX","idx","am","US","Volatility Index",2],
  ["GER40","idx","eu","DE","Germany 40 Index",1],["UK100","idx","eu","GB","UK 100 Index",1],["SPA35","idx","eu","ES","Spain 35 Index",1],["FRA40","idx","eu","FR","France 40 Index",1],["EU50","idx","eu","EU","Europe 50 Index",1],["JPN225","idx","as","JP","Japan 225",0],["HK50","idx","as","HK","Hong Kong 40 Index",1],
  ["AAPL.US","stk","US","US","APPLE INC",2],["MSFT.US","stk","US","US","MICROSOFT CORP",2],["NVDA.US","stk","US","US","NVIDIA CORP",2],["TSLA.US","stk","US","US","TESLA INC",2],["AMZN.US","stk","US","US","AMAZON.COM INC",2],["GOOGL.US","stk","US","US","ALPHABET INC-CL A",2],["META.US","stk","US","US","META PLATFORMS INC",2],["SOL.US","stk","US","US","EMEREN GROUP LTD",2],
  ["SAN.ES","stk","ES","ES","Banco Santander",2],["BBVA.ES","stk","ES","ES","Banco Bilbao Vizcaya Argentaria",2],["ITX.ES","stk","ES","ES","Industria de Diseno Textil",2],["IBE.ES","stk","ES","ES","Iberdrola",2],["TEF.ES","stk","ES","ES","Telefonica",2],["REP.ES","stk","ES","ES","Repsol",2],
  ["SAP.DE","stk","DE","DE","SAP SE",2],["BMW.DE","stk","DE","DE","Bayerische Motoren Werke AG",2],["SAN.FR","stk","FR","FR","Sanofi",2],["BARC.GB","stk","GB","GB","Barclays PLC",2],["7203.JP","stk","JP","JP","Toyota Motor",0],
  ["SPY.US","etf","US","US","SPDR S&P 500 ETF",2],["QQQ.US","etf","US","US","Invesco QQQ Trust",2],["GLD.US","etf","US","US","SPDR Gold Shares",2],["AIAI.GB","etf","GB","GB","L&G Artificial Intelligence UCITS ETF",2],
  ["BUND","bnd","DE","DE","Euro Bund",2],["UKGILT","bnd","GB","GB","UK Long Gilt",2],["USTBOND","bnd","US","US","US T-Bond",2]
];
const BIN = [["BTCUSDT",96512.3],["ETHUSDT",3412.55],["SOLUSDT",238.41],["XRPUSDT",1.4321],["BNBUSDT",655.2],["DOGEUSDT",0.38412],["ADAUSDT",0.9812],["PEPEUSDT",0.00002034],["SUIUSDT",3.61],["LINKUSDT",22.4]];
const SUPA = "https://xsvezicjksfrklwjskfv.supabase.co";
const now = Math.floor(Date.now() / 1000);
const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
const USER = { id: "00000000-0000-0000-0000-000000000001", aud: "authenticated", role: "authenticated", email: "demo@tickora.app", user_metadata: { name: "Marcos" }, app_metadata: { provider: "email" }, created_at: "2026-01-01T00:00:00Z" };
const JWT = b64({ alg: "HS256", typ: "JWT" }) + "." + b64({ sub: USER.id, exp: now + 86400, iat: now, role: "authenticated", aud: "authenticated", email: USER.email, session_id: "s1" }) + ".sig";
const SESSION = { access_token: JWT, token_type: "bearer", expires_in: 86400, expires_at: now + 86400, refresh_token: "r1", user: USER };

const TFMS = { "1m": 6e4, "3m": 18e4, "5m": 3e5, "15m": 9e5, "30m": 18e5, "45m": 27e5, "1h": 36e5, "2h": 72e5, "4h": 144e5, "1d": 864e5, "1w": 6048e5 };
const BASE = { EURUSD: [1.0842, 5], GBPUSD: [1.2715, 5], USDJPY: [151.32, 3], XAUUSD: [2651.4, 2], NAS100: [20915, 1], US500: [5960, 1], BTCUSD: [96500, 1], GER40: [19310, 1], "MNQ1!": [21000, 2] };
function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function bars(sym, tf, toSec, n) {
  const ms = TFMS[tf] || 3e5, [p0, dg] = BASE[sym] || [1.1, 5];
  let end = toSec ? toSec * 1000 : Date.now(); end = Math.floor(end / ms) * ms;
  const r = rnd([...sym + tf].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) ^ Math.floor(end / ms));
  const vol = p0 * 0.0009 * Math.sqrt(ms / 3e5), out = [];
  let p = p0;
  for (let i = n - 1; i >= 0; i--) {
    const t = end - i * ms; if (ms < 864e5 && new Date(end).getUTCDay() !== 6) { const d = new Date(t).getUTCDay(); if (d === 6) continue; } // si hoy es sábado, hay velas igual: las pruebas no pueden depender del día
    const o = p, drift = Math.sin(i / 37) * vol * 0.35, c = o + drift + (r() - 0.5) * vol * 2;
    const h = Math.max(o, c) + r() * vol * 0.9, l = Math.min(o, c) - r() * vol * 0.9;
    const f = v => +v.toFixed(dg); out.push([t, f(o), f(h), f(l), f(c), Math.round(200 + r() * 1800)]); p = c;
  }
  return out;
}

/* segundos, ticks y rangos de prueba: ticks sintéticos (unos 2 por segundo) y el mismo armado que la función «velas» */
function synthTicks(sym, endMs, n) {
  const [p0, dg] = BASE[sym] || [1.1, 5], r = rnd([...sym].reduce((a, c) => a * 31 + c.charCodeAt(0), 11) ^ Math.floor(endMs / 36e5)), step = Math.pow(10, -dg), out = [];
  let t = endMs - n * 500, p = p0;
  for (let i = 0; i < n; i++) { t += 100 + Math.floor(r() * 800); p += (r() - 0.5) * step * 12; out.push([t, +p.toFixed(dg), +(r() * 2).toFixed(2)]); }
  const sh = endMs - out[out.length - 1][0]; out.forEach(x => { x[0] += sh; }); return out;
}
function trBuildH(ticks, kind, N, dg, back) {
  const rd = v => +(+v).toFixed(dg);
  if (kind === "T" && back) { const out = []; let last = Infinity; for (let e = ticks.length; e - N >= 0; e -= N) { const g = ticks.slice(e - N, e); let ts = g[0][0]; if (ts >= last) ts = last - 1; last = ts; out.unshift([ts, rd(g[0][1]), rd(Math.max(...g.map(x => x[1]))), rd(Math.min(...g.map(x => x[1]))), rd(g[g.length - 1][1]), 1]); } return { bars: out, cnt: 0 }; }
  const R = rd(N * Math.pow(10, -dg)); let cur = null, cnt = 0, lastTs = 0; const out = [];
  const nb = (t, o, h, l, c, v) => { const ts = Math.max(t, lastTs + 1); lastTs = ts; return [ts, o, h, l, c, v]; };
  for (const x of ticks) { const t = x[0], pr = rd(x[1]), v = x[2] || 0;
    if (!cur) { cur = nb(t, pr, pr, pr, pr, v); cnt = 1; continue; }
    if (kind === "T") { if (cnt >= N) { out.push(cur); cur = nb(t, pr, pr, pr, pr, v); cnt = 1; } else { cur[2] = Math.max(cur[2], pr); cur[3] = Math.min(cur[3], pr); cur[4] = pr; cur[5] = +(cur[5] + v).toFixed(6); cnt++; } continue; }
    const top = rd(cur[3] + R), bot = rd(cur[2] - R);
    if (pr > top) { cur[2] = top; cur[4] = top; out.push(cur); let o = top; for (let g = 0; pr > rd(o + R) && g < 500; g++) { out.push(nb(t, o, rd(o + R), o, rd(o + R), 0)); o = rd(o + R); } cur = nb(t, o, pr, o, pr, v); }
    else if (pr < bot) { cur[3] = bot; cur[4] = bot; out.push(cur); let o = bot; for (let g = 0; pr < rd(o - R) && g < 500; g++) { out.push(nb(t, o, o, rd(o - R), rd(o - R), 0)); o = rd(o - R); } cur = nb(t, o, o, pr, pr, v); }
    else { cur[2] = Math.max(cur[2], pr); cur[3] = Math.min(cur[3], pr); cur[4] = pr; cur[5] = +(cur[5] + v).toFixed(6); }
    cnt++; }
  if (cur) out.push(cur); return { bars: out, cnt, size: R };
}
function fineBars(b) {
  const tf = String(b.tf || ""), sym = b.sym || "EURUSD", [, dg] = BASE[sym] || [1.1, 5];
  const now0 = Math.floor(Date.now() / 1000) * 1000, end = b.toMs ? +b.toMs : b.to ? b.to * 1000 + 999 : now0;
  if (tf === "ticks") return { ticks: synthTicks(sym, now0, 400).filter(x => x[0] > (+b.after || 0)) };
  let m = tf.match(/^(\d+)s$/);
  if (m) { const ms = +m[1] * 1000, T = synthTicks(sym, end, b.last ? 300 : 4000), out = [];
    for (const x of T) { const k = Math.floor(x[0] / ms) * ms, L = out[out.length - 1]; if (!L || k > L[0]) out.push([k, x[1], x[1], x[1], x[1], x[2]]); else { L[2] = Math.max(L[2], x[1]); L[3] = Math.min(L[3], x[1]); L[4] = x[1]; L[5] += x[2]; } }
    return { bars: out, more: true, digits: dg, asof: b.to ? 0 : T[T.length - 1][0], deep: true }; }
  m = tf.match(/^(\d+)(T|R)$/);
  if (m) { const T = synthTicks(sym, end, 6000).filter(x => !b.toMs || x[0] < b.toMs), r = trBuildH(T, m[2], +m[1], dg, !!b.toMs);
    return { bars: r.bars, more: true, digits: dg, asof: b.toMs ? 0 : T[T.length - 1][0], cnt: b.toMs ? 0 : r.cnt, rs: m[2] === "R" ? r.size : undefined, deep: true }; }
  return null;
}
function fontCss() {
  const u = (pk, f) => `http://fonts.local/${pk}/files/${f}`;
  return `@font-face{font-family:"Inter";font-style:normal;font-weight:100 900;font-display:swap;src:url(${u("@fontsource-variable/inter", "inter-latin-wght-normal.woff2")}) format("woff2")}
@font-face{font-family:"Inter Tight";font-style:normal;font-weight:100 900;font-display:swap;src:url(${u("@fontsource-variable/inter-tight", "inter-tight-latin-wght-normal.woff2")}) format("woff2")}
@font-face{font-family:"Instrument Serif";font-style:normal;font-weight:400;src:url(${u("@fontsource/instrument-serif", "instrument-serif-latin-400-normal.woff2")}) format("woff2")}
@font-face{font-family:"Instrument Serif";font-style:italic;font-weight:400;src:url(${u("@fontsource/instrument-serif", "instrument-serif-latin-400-italic.woff2")}) format("woff2")}`;
}

async function open({ mobile = false, hash = "#analizar", root = "http://localhost:8123/", ls = {}, w, h, init, precios } = {}) {
  const browser = await chromium.launch({ executablePath: fs.existsSync("/usr/bin/google-chrome") ? "/usr/bin/google-chrome" : undefined, args: ["--no-sandbox"] });
  const ctx = await browser.newContext(mobile
    ? { viewport: { width: w || 390, height: h || 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "es-ES", timezoneId: "Europe/Madrid" }
    : { viewport: { width: w || 1440, height: h || 900 }, deviceScaleFactor: 1, locale: "es-ES", timezoneId: "Europe/Madrid" });
  await ctx.addInitScript(([s, extra]) => {
    try { localStorage.setItem("sb-xsvezicjksfrklwjskfv-auth-token", JSON.stringify(s)); Object.entries(extra || {}).forEach(([k, v]) => localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v))); } catch (e) { /* nada */ }
  }, [SESSION, ls]);
  if (init) await ctx.addInitScript(init); // código de prueba antes de que cargue la app (p. ej. ticks o WebSocket falsos)
  await ctx.route("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@*/dist/umd/supabase.js", r => r.fulfill({ path: path.join(NM, "@supabase/supabase-js/dist/umd/supabase.js"), contentType: "application/javascript" }));
  await ctx.route("https://cdn.jsdelivr.net/npm/klinecharts@*/dist/umd/klinecharts.min.js", r => r.fulfill({ path: path.join(NM, "klinecharts/dist/umd/klinecharts.min.js"), contentType: "application/javascript" }));
  if (!precios) await ctx.route(/\/precios\.js(\?|$)/, r => r.fulfill({ body: "", contentType: "application/javascript" })); // sin fuentes rápidas, salvo en t-precios.js
  await ctx.route(/^https:\/\/[^/]*(kraken\.com|hyperliquid\.xyz|gateio\.ws)\//, r => r.fulfill({ status: 503, body: "{}" }));
  await ctx.route("https://fonts.googleapis.com/**", r => r.fulfill({ body: fontCss(), contentType: "text/css" }));
  await ctx.route("http://fonts.local/**", r => { const p = new URL(r.request().url()).pathname.slice(1); r.fulfill({ path: path.join(NM, decodeURIComponent(p)), contentType: "font/woff2" }); });
  await ctx.route(/^https:\/\/(?!localhost)[^/]*(binance|yahoo|dukascopy|forexfactory|nfs\.faireconomy)[^/]*\//, r => r.fulfill({ status: 503, body: "{}" }));
  await ctx.route(/^https:\/\/data-api\.binance\.vision\/api\/v3\/ticker\/24hr/, r => {
    const u = new URL(r.request().url()), want = u.searchParams.get("symbols");
    const all = BIN.map(([s, p], i) => ({ symbol: s, openPrice: String(p * 0.98), lastPrice: String(p), quoteVolume: String(1e9 / (i + 1)) }));
    r.fulfill({ json: want ? all.filter(x => JSON.parse(want).includes(x.symbol)) : all.concat([{ symbol: "USDCUSDT", openPrice: "1", lastPrice: "1", quoteVolume: "9e9" }]) });
  });
  await ctx.route(SUPA + "/**", async r => {
    const req = r.request(), url = new URL(req.url()), p = url.pathname, m = req.method();
    if (p.startsWith("/auth/v1/token")) return r.fulfill({ json: SESSION });
    if (p.startsWith("/auth/v1/user")) return r.fulfill({ json: USER });
    if (p.startsWith("/auth/v1/")) return r.fulfill({ json: {} });
    if (p.startsWith("/functions/v1/velas")) {
      let b = {}; try { b = JSON.parse(req.postData() || "{}"); } catch (e) { /* vacío */ }
      CALLS.push(b);
      if (b.catalog) return r.fulfill({ json: { v: 1, t: Date.now(), list: CATALOG } });
      if (b.quotes) { const q = {}; b.quotes.forEach((s, i) => { const bb = bars(s, "1d", null, 2); const l = bb[bb.length - 1]; q[s] = { last: l[4], chg: ((i * 37) % 9 - 4) / 3, t: Date.now(), digits: /\./.test(s) ? 2 : 5 }; }); return r.fulfill({ json: { q } }); }
      const dg = /\.[A-Z]{2}$/.test(b.sym || "") ? 2 : undefined;
      if (/!$/.test(b.sym || "") && /^(\d+(T|R)|ticks)$/.test(b.tf || "")) return r.fulfill({ status: 400, json: { error: "Mercado o marco no disponible: los futuros de la fuente pública no tienen ticks" } });
      const fine = fineBars(b); if (fine) return r.fulfill({ json: /!$/.test(b.sym || "") ? Object.assign(fine, { digits: undefined, src: "dukascopy-futuro", proxy: "USATECH.IDX/USD" }) : fine });
      return r.fulfill({ json: { bars: bars(b.sym || "EURUSD", b.tf || "5m", b.to, b.last ? 3 : 1000), more: !b.last, delayed: false, deep: true, digits: dg } });
    }
    if (p.startsWith("/functions/v1/")) return r.fulfill({ json: {} });
    if (p.startsWith("/rest/v1/")) {
      const acc = req.headers()["accept"] || "";
      if (m === "GET" || m === "HEAD") {
        if (acc.includes("vnd.pgrst.object")) return r.fulfill({ status: 406, json: { code: "PGRST116", details: "The result contains 0 rows", hint: null, message: "JSON object requested, multiple (or no) rows returned" } });
        if (p === "/rest/v1/consents") return r.fulfill({ json: ["adult", "risk", "privacy", "health"].map(kind => ({ kind, version: "2026-10-30", granted: true, created_at: "2026-11-01T10:00:00Z" })) });
        if (EXTRA_REST && EXTRA_REST[p]) return r.fulfill({ json: EXTRA_REST[p] });
        return r.fulfill({ json: [], headers: { "content-range": "*/0" } });
      }
      if (p.startsWith("/rest/v1/rpc/")) return r.fulfill({ json: null });
      return r.fulfill({ status: 201, json: [] });
    }
    if (p.startsWith("/storage/v1/")) return r.fulfill({ json: [] });
    return r.fulfill({ status: 404, json: {} });
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(String(e && e.message || e)));
  page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });
  if (!mobile) await page.mouse.move(700, 300); // en la esquina (0, 0) el ratón toca el borde izquierdo del gráfico y abre el menú encima
  await page.goto(root + hash, { waitUntil: "domcontentloaded" });
  return { browser, ctx, page, errors };
}
module.exports = { open, bars, CALLS, setRest: r => { EXTRA_REST = r; } };
