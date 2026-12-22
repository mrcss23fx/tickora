// Historiales inventados para probar los profesores (sin datos de nadie). Los usan tests/profesores.test.js y pruebas/t-profes.js.
const DAY = 864e5, MIN = 6e4;
const rng = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/* un trader al azar: cada uno con sus vicios (entrar con prisa, pasarse de operaciones, subir el tamaño, no poner stop…) */
function trader(seed, end, days) {
  const r = rng(seed), user = "u" + seed, p = k => r() < k, v = { prisa: r(), demas: r() * .6, sube: r() * .7, sinstop: r() * .4, mueve: r() * .4, pasa: r() * .4, tarde: r() * .4 }, trades = []; let id = 0;
  const accts = [{ id: "a1", number: "1001", created: 1, risk: "0,5", maxTradesDay: p(.5) ? "2" : "" }, { id: "a2", number: "1002", created: 2, risk: "1", dailyDD: "2", dailyU: "%" }].slice(0, p(.4) ? 2 : 1);
  const syms = ["EURUSD", "XAUUSD", "MNQ", "GER40"];
  for (let d = days; d >= 0; d--) {
    if (p(.35)) continue; const a = accts[Math.floor(r() * accts.length)], base = +String(a.risk).replace(",", ".");
    let t = end - d * DAY - (3 + Math.floor(r() * 5)) * 60 * MIN, prev = null; const n = 1 + Math.floor(r() * (p(v.demas) ? 6 : 3));
    for (let i = 0; i < n; i++) {
      t += (prev != null && prev < 0 && p(v.prisa) ? 1 + r() * 8 : 15 + r() * 60) * MIN + (p(v.tarde) ? 90 * MIN : 0); const dur = (2 + r() * 40) * MIN; if (t + dur > end) break;
      const R1 = p(.48) ? +(r() * 2.5).toFixed(2) : -1, up = prev != null && prev < 0 && p(v.sube) ? 2 : 1, stop = !p(v.sinstop);
      trades.push({ id: `${user}-${++id}`, user_id: user, account: a.number, symbol: syms[Math.floor(r() * (p(.7) ? 1 : 4))], side: "buy", volume: .5 * up, open_time: new Date(t).toISOString(), close_time: new Date(t + dur).toISOString(), open_price: 1.1, sl: stop ? 1.09 : null, tp: 1.12, sl_moved: stop && p(v.mueve), r: R1, status: "closed", risk_pct: p(.9) ? +(base * up * (p(v.pasa) ? 1.6 : 1)).toFixed(2) : null });
      prev = R1; t += dur;
    }
  }
  const plan = { riskPct: .5, maxTrades: 3, dayLimitR: 2, start: "14:00", end: "18:00" }, mente = [];
  for (let d = days; d >= 0; d--) if (p(.4)) { const k = new Date(end - d * DAY).toISOString().slice(0, 10), m = () => 1 + Math.floor(r() * 5); mente.push({ col: "mente", id: "d" + k, data: { r: m(), c: m(), f: m() } }); }
  const docs = [{ col: "v1", id: "plan", data: { current: plan } }, ...accts.map(({ id, ...x }) => ({ col: "acct", id, data: x })), ...mente];
  return { user, trades: trades.reverse(), docs, consents: [{ kind: "health", version: "2026-10-30", granted: true, created_at: "2026-11-01" }] };
}
/* lo mismo, con lo que hace falta para Entrada, Salida y Análisis: salidas a medias, lo anotado en el diario y lo que dirían las velas */
function conDiario(u, seed) {
  const r = rng(seed + 9e5), p = k => r() < k, v = { corta: r(), miedo: r(), aguanta: r() * .7, tarde: r() * .6, contra: r() * .6, sin: r() * .6, marca: r() * .4 }, F = {}, E = ["chase", "trend", "notsetup", "noconf", "news", "fakesig", "htf"], fav = E[Math.floor(r() * E.length)];
  const trades = u.trades.map(t => {
    const x = Object.assign({}, t, { r: t.r > 0 ? (p(v.corta) ? .6 : 2) : p(v.miedo) ? -.4 : p(v.aguanta) ? -1.7 : -1 });
    x.review = p(.3) ? null : Object.assign({ mot: ["Impulso"] }, p(v.sin) ? null : { strat: "e1" }, p(v.marca) ? { err: { id: p(.8) ? fav : E[Math.floor(r() * E.length)] } } : null);
    if (p(.8)) F[t.id] = { run: p(v.tarde) ? 1.5 + r() * 2 : r(), trend: p(v.contra) ? -2 - r() * 3 : r() * 4 - 1, alt: p(.5) ? 2 : -1 }; return x;
  });
  return Object.assign({}, u, { trades, docs: u.docs.concat([{ col: "strat", id: "e1", data: { name: "La mía" } }]), facts: t => F[t.id] || null });
}
module.exports = { trader, conDiario, rng, DAY, MIN };
