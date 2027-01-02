// Datos de ejemplo: cuentas de verdad, práctica en directo, un reto en directo, un reto con datos pasados y backtesting
const now = Date.now(), DAY = 864e5;
const syms = ["EURUSD", "XAUUSD", "NAS100"];
const trades = [];
for (let i = 0; i < 20; i++) { const d = new Date(now - (i + 1) * DAY); d.setHours(15 + (i % 3), 10, 0, 0); const r = [1.8, -1, 2.1, -1, -0.5][i % 5], sym = syms[i % 3], op = sym === "EURUSD" ? 1.08 : sym === "XAUUSD" ? 2650 : 20500;
  trades.push({ id: "t" + i, source: "mt5", account: i % 4 ? "5012345" : "70001234", broker: "FTMO", symbol: sym, side: i % 2 ? "buy" : "sell", volume: 0.5, open_time: d.toISOString(), close_time: new Date(+d + 36e5).toISOString(), open_price: op, close_price: op * (1 + r / 500), sl: op * 0.998, tp: op * 1.004, sl_moved: false, profit: r * 50, commission: -3, swap: 0, currency: "USD", balance_at_open: 100000, risk_money: 50, risk_pct: 0.5, r, status: "closed", review: {}, updated_at: d.toISOString() }); }
const sim = [];
const mk = (id, sid, mode, daysAgo, r, ch) => { const d = new Date(now - daysAgo * DAY); d.setHours(16, 5, 0, 0); return { id: "sim:" + id, session_id: sid, symbol: "EURUSD", tf: "5m", side: "buy", entry_time: d.toISOString(), entry: 1.08, stop: 1.079, tp: 1.082, exit_time: new Date(+d + 18e5).toISOString(), exit: 1.08 + r * 0.001, r, created_at: d.toISOString(), x: Object.assign({ mode, money: r * 50, risk_money: 50, risk_pct: 0.5, bal_before: 10000 }, ch ? { ch } : {}) }; };
for (let i = 0; i < 6; i++) sim.push(mk("live" + i, null, "live", i + 1, [1, -1, 2][i % 3]));
for (let i = 0; i < 4; i++) sim.push(mk("rl" + i, null, "live", i + 0.5, [1.5, -1][i % 2], { sid: "rlive", att: 1, ph: 0 }));
for (let i = 0; i < 5; i++) sim.push(mk("bt" + i, "b2", "replay", 300 + i, [2, -1][i % 2]));
for (let i = 0; i < 3; i++) sim.push(mk("rp" + i, "b1", "replay", 40 + i, -1));
const DOCS = {
  acct: [{ id: "a1", data: { type: "fondeo", name: "FTMO 100k", broker: "FTMO", number: "5012345", size: 100000, currency: "USD", status: "activa", phase: "f1", orders: "1", created: now - 9e8 } },
         { id: "a2", data: { type: "demo", name: "Demo MetaQuotes", broker: "MetaQuotes", number: "70001234", size: 10000, currency: "USD", status: "activa", created: now - 8e8 } }],
  paper: [{ id: "acct", data: { n: 6, bal: 10150, com: 0, cur: "USD", slip: 0.2, start: 10000, riskPct: 0.5 } }],
  bts: [{ id: "b1", data: { name: "Estrategia TJR", mode: "fondeo", size: 25000, balance: 25000, from: "2026-11-01", to: "2026-11-30", syms: ["EURUSD"], created: now - 5e8, updated: now - 4e8, risk: 0.5, target: 6, daily: 5, max: 10 } },
        { id: "b2", data: { name: "nas100", mode: "clasico", size: 100000, balance: 10000, from: "2025-02-03", to: "2025-02-28", syms: ["NAS100"], created: now - 3e8, updated: now - 2e8, risk: 1 } },
        { id: "rlive", data: { name: "FTMO 2-Step 10K", mode: "fondeo", firm: "ftmo", prog: "2s", when: "live", size: 10000, syms: ["EURUSD"], created: now - 2e8, updated: now - 1e8, ch: { v: 1, ph: 0, st: "run", att: 1, bal: 10150, t0: now - 2e8, day: { k: "x", eq0: 10000, bal0: 10000 }, hwm: 10150, log: [], days: {}, size: 10000, eodHi: 10000, minEq: 9900 } } }]
};
const PATCHES = [];
async function routeAll(ctx) {
  await ctx.route(/xsvezicjksfrklwjskfv\.supabase\.co\/rest\/v1\/(docs|bridge_keys|trades|sim_trades)/, async r => {
    const u = new URL(r.request().url()), m = r.request().method();
    if (m !== "GET") { PATCHES.push({ m, path: u.pathname, q: u.search, body: r.request().postData() }); return r.fulfill({ status: m === "PATCH" ? 204 : 201, body: "" }); }
    if (u.pathname.endsWith("bridge_keys")) return r.fulfill({ json: [{ key_hash: "k1", created_at: "2026-10-30T10:00:00Z", last_seen: new Date(now - 6e4).toISOString(), last_info: { version: "2.21", account: "5012345", broker: "FTMO", currency: "USD", balance: 100240 } }] });
    if (u.pathname.endsWith("/trades")) return r.fulfill({ json: trades });
    if (u.pathname.endsWith("sim_trades")) return r.fulfill({ json: sim });
    const col = (u.searchParams.get("col") || "").replace("eq.", ""), id = (u.searchParams.get("id") || "").replace("eq.", "");
    const rows = (DOCS[col] || []).filter(x => !id || x.id === id).map(x => Object.assign({ updated_at: new Date().toISOString(), col }, x));
    if ((r.request().headers().accept || "").includes("vnd.pgrst.object")) return rows.length ? r.fulfill({ json: rows[0] }) : r.fulfill({ status: 406, json: { code: "PGRST116" } });
    r.fulfill({ json: rows });
  });
}
module.exports = { routeAll, PATCHES, trades, sim };
