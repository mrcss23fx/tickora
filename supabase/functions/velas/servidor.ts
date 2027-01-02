// Velas públicas (respaldo cuando MT5 está cerrado). Se publica con index.ts, que importa este archivo del repositorio en una
// versión fija (así no hay que copiar todo el código en cada publicación).
// v14 (31-dic-2026): futuros también en segundos (15 s, 30 s…). Salen de su mercado de contado en Dukascopy, llevadas al nivel del
// futuro comparando los mismos minutos en las dos fuentes; más atrás de lo que guarda Yahoo, con el cierre diario.
// v13 (13-dic-2026): futuros con todos los marcos en cualquier fecha. Yahoo solo guarda 30 días de velas de 1 min, 60 días de
// 5-30 min y 2 años de 1 h. Más atrás, el futuro se reconstruye con su mercado de contado en Dukascopy (MNQ/NQ → Nasdaq 100,
// ES/MES → S&P 500, GC → oro, CL → petróleo, 6E → euro…), que tiene años de historial en todos los marcos, ajustado cada día al
// cierre diario del futuro (Yahoo guarda 30 años de diarias): mismo movimiento minuto a minuto y el precio del futuro al cierre.
// v12 (4-dic-2026): huella de volumen ({tf:"fp", bt, fromMs, toMs, step}): compras y ventas por nivel de precio dentro de cada
// vela. Con marcos de hasta 5 min, los ticks de Dukascopy (cada tick cuenta como compra si sube y como venta si baja: en divisas no
// hay volumen central); con marcos mayores, velas de 1 min, 5 min o 1 h (la que sube, compra; la que baja, venta).
// v10 (4-dic-2026): marcos de segundos (velas de 1 s y 10 s de Dukascopy, completadas con los últimos ticks), velas de ticks
// («100T»: una vela cada 100 ticks) y de rangos («100R»: cada vela recorre 100 pasos de precio), y ticks sueltos desde un
// momento ({tf:"ticks", after}) para rellenar cortes de los ticks en vivo. Las velas de ticks y rangos se arman igual que
// en el gráfico (trAgg en grafico.js), para que sigan en vivo sin saltos.
// v9 (26-nov-2026): la vela que se está formando llega hasta hace 2-3 s: Dukascopy publica la vela cerrada de 1 minuto unos
// 20 s tarde, así que lo último se completa con velas de 10 s y con los ticks. La respuesta dice hasta qué tick llega («asof»)
// para que el gráfico siga con los ticks en vivo de la función «vivo» sin contar dos veces. El precio de la lista sale del último tick.
// v8 (25-nov-2026): futuros continuos (ES1!, NQ1!, GC1!, CL1!…) con precio de Yahoo y 10 min de retraso.
// v7 (25-nov-2026): todos los mercados de Dukascopy (acciones, ETF, índices, materias primas y bonos además de divisas),
// catálogo para el buscador ({catalog:1}) y precios de muchos mercados en una sola llamada ({quotes:[…]}).
// v5 (18-nov-2026): divisas, oro, plata, petróleo e índices desde Dukascopy (precio de contado, al momento, con mechas reales
// y años de historial en todos los marcos). Yahoo Finance queda de respaldo. Uso en pruebas: sustituir por un proveedor
// con licencia antes de cobrar.
import { dukaOf, digitsFor, buildCatalog, clean, futOf } from "./mercados.ts";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};
const MAP: Record<string, string> = {
  EURUSD: "EURUSD=X", GBPUSD: "GBPUSD=X", USDJPY: "JPY=X", AUDUSD: "AUDUSD=X", USDCAD: "CAD=X", USDCHF: "CHF=X",
  NZDUSD: "NZDUSD=X", EURJPY: "EURJPY=X", GBPJPY: "GBPJPY=X", EURGBP: "EURGBP=X", EURCHF: "EURCHF=X", AUDJPY: "AUDJPY=X",
  XAUUSD: "GC=F", XAGUSD: "SI=F", USOIL: "CL=F", UKOIL: "BZ=F",
  NAS100: "NQ=F", US100: "NQ=F", USTEC: "NQ=F", US500: "ES=F", SPX500: "ES=F", US30: "YM=F", DJ30: "YM=F",
  GER40: "^GDAXI", DE40: "^GDAXI", UK100: "^FTSE", SPA35: "^IBEX", FRA40: "^FCHI", JPN225: "^N225",
};
const DELAYED = new Set(["NQ=F", "ES=F", "YM=F", "GC=F", "SI=F", "CL=F", "BZ=F", "^GDAXI", "^FTSE", "^IBEX", "^FCHI", "^N225"]);
// marco → [intervalo de Yahoo, segundos por petición, máximo hacia atrás en segundos, segundos de cada vela]
const TF: Record<string, [string, number, number, number]> = {
  "1m": ["1m", 6 * 86400, 29 * 86400, 60],
  "5m": ["5m", 20 * 86400, 59 * 86400, 300],
  "15m": ["15m", 50 * 86400, 59 * 86400, 900],
  "30m": ["30m", 59 * 86400, 59 * 86400, 1800],
  "1h": ["60m", 200 * 86400, 729 * 86400, 3600],
  "4h": ["60m", 600 * 86400, 729 * 86400, 14400],
  "1d": ["1d", 3650 * 86400, 30 * 365 * 86400, 86400],
  "1w": ["1wk", 15 * 365 * 86400, 30 * 365 * 86400, 604800],
};
function resolve(sym: string): string | null {
  const f = futOf(sym); if (f) return f; // futuros: ES1! → ES=F
  if (/\./.test(sym)) return null; // acciones y ETF: solo Dukascopy
  const c = clean(sym);
  if (MAP[c]) return MAP[c];
  for (const k of Object.keys(MAP)) if (c.startsWith(k)) return MAP[k];
  if (/^[A-Z]{6}$/.test(c)) return c + "=X";
  return null;
}
/* ---------- Dukascopy ---------- */
const DTF: Record<string, [string, number]> = { "1m": ["1MIN", 60], "5m": ["5MIN", 300], "15m": ["15MIN", 900], "30m": ["30MIN", 1800], "1h": ["1HOUR", 3600], "4h": ["4HOUR", 14400], "1d": ["1DAY", 86400], "1w": ["1WEEK", 604800] };
async function duka(inst: string, iv: string, toMs: number, limit: number): Promise<number[][]> {
  const url = `https://freeserv.dukascopy.com/2.0/index.php?path=chart%2Fjson3&instrument=${encodeURIComponent(inst)}&offer_side=B&interval=${iv}&splits=true&stocks=true&limit=${limit}&time_direction=P&timestamp=${toMs}&jsonp=_callbacks____1`;
  const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 9000);
  try {
    const r = await fetch(url, { signal: ac.signal, headers: { "User-Agent": "Mozilla/5.0 (compatible; Tickora/1.0)", "Referer": "https://freeserv.dukascopy.com/" } });
    if (!r.ok) throw new Error("dukascopy " + r.status);
    const t = await r.text(), i = t.indexOf("("), j = t.lastIndexOf(")");
    const a = JSON.parse(t.slice(i + 1, j));
    if (!Array.isArray(a)) throw new Error("dukascopy sin datos");
    return a.filter((b: number[]) => Array.isArray(b) && b.length >= 5 && b.slice(1, 5).every(v => typeof v === "number" && isFinite(v))).map((b: number[]) => [b[0], b[1], b[2], b[3], b[4], b[5] || 0]).sort((x: number[], y: number[]) => x[0] - y[0]);
  } finally { clearTimeout(tm); }
}
/* últimos ticks (precio de compra, como las velas): [hora en ms, precio, volumen en millones como las velas], del más viejo al más nuevo */
async function dukaTicks(inst: string, toMs: number, limit: number): Promise<number[][]> {
  const url = `https://freeserv.dukascopy.com/2.0/index.php?path=chart%2Fjson3&instrument=${encodeURIComponent(inst)}&offer_side=B&interval=TICK&splits=true&stocks=true&limit=${limit}&time_direction=P&timestamp=${toMs}&jsonp=_callbacks____1`;
  const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 6000 + Math.min(14000, limit / 5));
  try {
    const r = await fetch(url, { signal: ac.signal, headers: { "User-Agent": "Mozilla/5.0 (compatible; Tickora/1.0)", "Referer": "https://freeserv.dukascopy.com/" } });
    if (!r.ok) throw new Error("dukascopy " + r.status);
    const t = await r.text(), a = JSON.parse(t.slice(t.indexOf("(") + 1, t.lastIndexOf(")")));
    if (!Array.isArray(a)) return [];
    return a.filter((x: number[]) => Array.isArray(x) && x.length >= 4 && isFinite(x[0]) && isFinite(x[1]) && x[1] > 0)
      .map((x: number[]) => [x[0], x[1], (+x[3] || 0) / 1e6]).sort((x: number[], y: number[]) => x[0] - y[0]);
  } finally { clearTimeout(tm); }
}
/* ---------- segundos, ticks y rangos ---------- */
const SEC = /^(\d{1,2})s$/, TCK = /^(\d{1,6})T$/, RNG = /^(\d{1,7})R$/;
const dayB = (t: number, ms: number) => { const d = Math.floor(t / 864e5) * 864e5; return d + Math.floor((t - d) / ms) * ms; };
function trBuild(ticks: number[][], kind: string, N: number, dg: number, back: boolean, size?: number) {
  const rd = (v: number) => +(+v).toFixed(dg);
  if (kind === "T" && back) { // hacia atrás: grupos completos que acaban justo antes de lo que ya se ve
    const out: number[][] = []; let last = Infinity;
    for (let e = ticks.length; e - N >= 0; e -= N) {
      const g = ticks.slice(e - N, e); let ts = g[0][0]; if (ts >= last) ts = last - 1; last = ts;
      let h = -Infinity, l = Infinity, v = 0; for (const x of g) { h = Math.max(h, x[1]); l = Math.min(l, x[1]); v += x[2] || 0; }
      out.unshift([ts, rd(g[0][1]), rd(h), rd(l), rd(g[g.length - 1][1]), +v.toFixed(6)]);
    }
    return { bars: out, cnt: 0, size: 0 };
  }
  const R = size || rd(N * Math.pow(10, -dg));
  let cur: number[] | null = null, cnt = 0, lastTs = 0; const out: number[][] = [];
  const tsOf = (t: number) => { const v = Math.max(t, lastTs + 1); lastTs = v; return v; };
  const nb = (t: number, o: number, h: number, l: number, c: number, v: number) => [tsOf(t), o, h, l, c, v];
  for (const x of ticks) {
    const t = x[0], pr = rd(x[1]), v = x[2] || 0;
    if (!isFinite(pr)) continue;
    if (!cur) { cur = nb(t, pr, pr, pr, pr, v); cnt = 1; continue; }
    if (kind === "T") {
      if (cnt >= N) { out.push(cur); cur = nb(t, pr, pr, pr, pr, v); cnt = 1; }
      else { cur[2] = Math.max(cur[2], pr); cur[3] = Math.min(cur[3], pr); cur[4] = pr; cur[5] = +(cur[5] + v).toFixed(6); cnt++; }
      continue;
    }
    const top = rd(cur[3] + R), bot = rd(cur[2] - R);
    if (pr > top) {
      cur[2] = top; cur[4] = top; out.push(cur); let o = top;
      for (let g = 0; pr > rd(o + R) && g < 500; g++) { out.push(nb(t, o, rd(o + R), o, rd(o + R), 0)); o = rd(o + R); }
      cur = nb(t, o, pr, o, pr, v);
    } else if (pr < bot) {
      cur[3] = bot; cur[4] = bot; out.push(cur); let o = bot;
      for (let g = 0; pr < rd(o - R) && g < 500; g++) { out.push(nb(t, o, o, rd(o - R), rd(o - R), 0)); o = rd(o - R); }
      cur = nb(t, o, o, pr, pr, v);
    } else { cur[2] = Math.max(cur[2], pr); cur[3] = Math.min(cur[3], pr); cur[4] = pr; cur[5] = +(cur[5] + v).toFixed(6); }
    cnt++;
  }
  if (cur) out.push(cur);
  return { bars: out, cnt, size: R };
}
async function fromDukaFine(sym: string, tf: string, toMs: number | null, last: boolean, after: number, as?: string) { // as: el mercado de contado de un futuro
  const d: { code: string; alt: string[]; digits?: number | null } | null = as ? { code: as, alt: [] } : dukaOf(sym); if (!d) return null;
  const nowMs = Date.now(), endMs = toMs ? Math.min(toMs, nowMs) : nowMs;
  const fx = (c: string) => /^[A-Z]{3}\/[A-Z]{3}$/.test(c);
  const codes = [d.code, ...d.alt];
  if (tf === "ticks") { // ticks sueltos desde «after»
    for (const c of codes) { const T = await dukaTicks(c, nowMs, 3000).catch(() => [] as number[][]); if (T.length) return { ticks: T.filter(t => t[0] > after) }; }
    return { ticks: [] };
  }
  const ms = tf.match(SEC), mt = tf.match(TCK), mr = tf.match(RNG);
  if (ms) {
    const n = +ms[1]; if (n < 1 || n > 59) return null;
    const step = n * 1000, use10 = n % 10 === 0, iv = use10 ? "10SEC" : "1SEC";
    const lim = last ? (use10 ? 30 : 240) : use10 ? Math.min(3000, Math.ceil(70 * n)) : Math.min(8000, 700 * n);
    let code = d.code, C: number[][] = [];
    for (const c of codes) { C = await duka(c, iv, endMs, lim).catch(() => [] as number[][]); if (C.length) { code = c; break; } }
    if (!C.length && toMs) return { bars: [], more: false, digits: d.digits ?? 5 };
    for (let g = 0; !last && !use10 && C.length && C[C.length - 1][0] - C[0][0] < 400 * step && g < 2; g++) { // en los índices llegan menos de las pedidas: 15 s se quedaba en 1 hora
      const older = (await duka(code, iv, C[0][0] - 1, lim).catch(() => [] as number[][])).filter(b => b[0] < C[0][0]); if (!older.length) break; C = older.concat(C);
    }
    const out: number[][] = [];
    const add = (m: number[]) => { const k = dayB(m[0], step), L = out[out.length - 1]; if (!L || k > L[0]) out.push([k, m[1], m[2], m[3], m[4], m[5] || 0]); else if (k === L[0]) { L[2] = Math.max(L[2], m[2]); L[3] = Math.min(L[3], m[3]); L[4] = m[4]; L[5] = +(L[5] + (m[5] || 0)).toFixed(6); } };
    C.forEach(add);
    const more = C.length > 0; // Dukascopy no da velas de los segundos sin ticks: si hay alguna, hay más hacia atrás
    if (more && out.length > 1) out.shift(); // la primera puede venir a medias
    let asof = 0;
    if (!toMs) { // los últimos segundos con los ticks
      const cover = C.length ? C[C.length - 1][0] + (use10 ? 1e4 : 1e3) : 0;
      if (nowMs - cover < 15 * 6e4) {
        const T = await dukaTicks(code, nowMs, 600).catch(() => [] as number[][]), tk = T.filter(t => t[0] >= cover);
        tk.forEach(t => add([t[0], t[1], t[1], t[1], t[1], t[2]])); asof = tk.length ? tk[tk.length - 1][0] : cover ? cover - 1 : 0;
      }
    }
    const lp = out.length ? out[out.length - 1][4] : 1;
    return { bars: out, more, digits: d.digits ?? digitsFor(lp, fx(code)), asof };
  }
  if (mt || mr) {
    const kind = mt ? "T" : "R", N = +(mt || mr)![1]; if (!(N >= 1)) return null;
    const lim = kind === "T" ? Math.min(60000, Math.max(3000, N * 400)) : 40000;
    let code = d.code, T: number[][] = [];
    for (const c of codes) { T = await dukaTicks(c, endMs, lim).catch(() => [] as number[][]); if (T.length) { code = c; break; } }
    if (toMs) T = T.filter(t => t[0] < toMs);
    const lp = T.length ? T[T.length - 1][1] : 1, dg = d.digits ?? digitsFor(lp, fx(code));
    let more = T.length >= lim * 0.9, r = trBuild(T, kind, N, dg, !!toMs);
    /* con rangos grandes (o muchos ticks por vela) pocas velas: se piden más ticks hacia atrás, hasta unos 160.000 */
    for (let g = 0; more && r.bars.length < 150 && T.length < 160000 && g < 3; g++) {
      const older = (await dukaTicks(code, T[0][0] - 1, 60000).catch(() => [] as number[][])).filter(t => t[0] < T[0][0]);
      if (!older.length) { more = false; break; }
      T = older.concat(T); more = older.length >= 60000 * 0.9; r = trBuild(T, kind, N, dg, !!toMs);
    }
    return { bars: r.bars, more, digits: dg, asof: !toMs && T.length ? T[T.length - 1][0] : 0, cnt: toMs ? 0 : r.cnt, rs: kind === "R" ? r.size : undefined };
  }
  return null;
}
/* ---------- huella de volumen ---------- */
async function fromDukaFp(sym: string, bt: string, n: number, toMs: number | null, fromMs: number | null, step: number) {
  const d = dukaOf(sym); if (!d) return null;
  const m = /^(\d{1,3})(m|h)$/.exec(bt), ms = bt === "1d" ? 864e5 : m ? +m[1] * (m[2] === "m" ? 6e4 : 36e5) : 0;
  if (!ms || ms < 6e4 || !(step > 0) || !isFinite(step)) return null;
  const nowMs = Date.now(), end = toMs ? Math.min(toMs, nowMs) : nowMs, key = (t: number) => ms >= 864e5 ? Math.floor(t / 864e5) * 864e5 : dayB(t, ms);
  const start = Math.max(fromMs ? key(fromMs) : key(end - 1) - (Math.max(1, Math.min(300, n)) - 1) * ms, key(end - 1) - 600 * ms);
  const rows = new Map<number, Map<number, number[]>>();
  const add = (t: number, lo: number, hi: number, buy: number, sell: number) => {
    if (t < start || t >= end) return; const k = key(t); let mm = rows.get(k); if (!mm) { mm = new Map(); rows.set(k, mm); }
    const a = Math.floor(lo / step + 1e-9), z = Math.max(a, Math.floor(hi / step + 1e-9)); if (z - a > 2000) return; const nr = z - a + 1;
    for (let r = a; r <= z; r++) { const c = mm.get(r) || [0, 0]; c[0] += buy / nr; c[1] += sell / nr; mm.set(r, c); }
  };
  const codes = [d.code, ...d.alt]; let src = "";
  if (ms <= 5 * 6e4) { // ticks: sube → compra, baja → venta, igual → como el anterior (volumen = número de ticks)
    let T: number[][] = [], code = d.code;
    for (const c of codes) { T = await dukaTicks(c, end, 100000).catch(() => [] as number[][]); if (T.length) { code = c; break; } }
    if (T.length && T[0][0] > start) { const older = (await dukaTicks(code, T[0][0] - 1, 100000).catch(() => [] as number[][])).filter(t => t[0] < T[0][0]); T = older.concat(T); }
    let prev = NaN, dir = 1;
    for (const t of T) { const p = t[1]; if (p > prev) dir = 1; else if (p < prev) dir = -1; prev = p; add(t[0], p, p, dir > 0 ? 1 : 0, dir < 0 ? 1 : 0); }
    src = "ticks";
  } else { // velas pequeñas: la que sube cuenta como compra, la que baja como venta, repartidas entre su máximo y su mínimo
    const [lm, iv] = ms <= 30 * 6e4 ? [6e4, "1MIN"] : ms <= 4 * 36e5 ? [3e5, "5MIN"] : [36e5, "1HOUR"];
    const need = Math.ceil((end - start) / lm) + 5; let B: number[][] = [], code = d.code;
    for (const c of codes) { B = await duka(c, iv, end, Math.min(1500, need)).catch(() => [] as number[][]); if (B.length) { code = c; break; } }
    for (let g = 0; g < 2 && B.length && B[0][0] > start && need > B.length; g++) { const older = (await duka(code, iv, B[0][0] - 1, Math.min(1500, need - B.length)).catch(() => [] as number[][])).filter(b => b[0] < B[0][0]); if (!older.length) break; B = older.concat(B); }
    for (const b of B) { const v = b[5] || 0; if (!(v > 0)) continue; const u = b[4] > b[1], dn = b[4] < b[1]; add(b[0], b[3], b[2], u ? v : dn ? 0 : v / 2, dn ? v : u ? 0 : v / 2); }
    src = iv;
  }
  const r2 = (v: number) => v >= 100 ? Math.round(v) : +v.toFixed(2);
  const bars = [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([t, mm]) => {
    const ks = [...mm.keys()], r0 = Math.min(...ks), r1 = Math.max(...ks), buy: number[] = [], sell: number[] = [];
    for (let r = r0; r <= r1; r++) { const c = mm.get(r) || [0, 0]; buy.push(r2(c[0])); sell.push(r2(c[1])); }
    return [t, r0, buy, sell];
  });
  return { step, src, bars };
}
const weekOf = (t: number) => { const d = Math.floor(t / 864e5) * 864e5; return d - ((new Date(d).getUTCDay() + 6) % 7) * 864e5; };
async function fromDuka(sym: string, tf: string, toSec: number | null, last: boolean) {
  const d = dukaOf(sym), cfg = DTF[tf]; if (!d || !cfg) return null;
  const nowMs = Date.now(), toMs = toSec ? toSec * 1000 : nowMs;
  const limit = last ? 120 : tf === "1m" ? 1500 : 1000;
  let code = d.code, bars = await duka(code, cfg[0], toMs, limit);
  for (const a of d.alt) { if (bars.length) break; const b2 = await duka(a, cfg[0], toMs, limit); if (b2.length) { code = a; bars = b2; } }
  const dg = () => d.digits ?? (bars.length ? digitsFor(bars[bars.length - 1][4], /^[A-Z]{3}\/[A-Z]{3}$/.test(code)) : 5);
  if (!bars.length && toSec) return { bars: [], more: false, digits: dg() };
  if (!bars.length) throw new Error("dukascopy vacío");
  const more = bars.length >= limit * 0.9;
  /* la vela que se está formando: Dukascopy solo da velas cerradas, y la de 1 minuto llega unos 20 s tarde.
     Se completa por partes: horas (diaria y semanal), minutos, velas de 10 s y, al final, los ticks. */
  let asof = 0;
  if (!toSec) {
    const step = cfg[1] * 1000;
    const bucket = (t: number) => tf === "1w" ? weekOf(t) : tf === "1d" ? Math.floor(t / 864e5) * 864e5 : Math.floor(t / step) * step;
    const add = (m: number[]) => {
      const k = bucket(m[0]), L = bars[bars.length - 1];
      if (!L || k > L[0]) bars.push([k, m[1], m[2], m[3], m[4], m[5]]);
      else if (k === L[0]) { L[2] = Math.max(L[2], m[2]); L[3] = Math.min(L[3], m[3]); L[4] = m[4]; L[5] += m[5]; }
    };
    const lb = bars[bars.length - 1];
    let cover = lb[0] + (tf === "1w" ? 7 * 864e5 : tf === "1d" ? 864e5 : step); // hasta dónde llegan las velas cerradas
    if (tf !== "1m" && nowMs > cover) {
      if (tf === "1d" || tf === "1w") {
        const H = (await duka(code, "1HOUR", nowMs, tf === "1d" ? 30 : 180).catch(() => [] as number[][])).filter(b => b[0] >= cover);
        H.forEach(add); if (H.length) cover = H[H.length - 1][0] + 3600e3;
      }
      const Mn = (await duka(code, "1MIN", nowMs, Math.min(300, Math.ceil((nowMs - cover) / 6e4) + 5)).catch(() => [] as number[][])).filter(b => b[0] >= cover);
      Mn.forEach(add); if (Mn.length) cover = Mn[Mn.length - 1][0] + 6e4;
    }
    if (nowMs > cover && nowMs - cover < 15 * 6e4) { // mercado abierto: los últimos segundos
      const [S10, T] = await Promise.all([duka(code, "10SEC", nowMs, 12).catch(() => [] as number[][]), dukaTicks(code, nowMs, 400).catch(() => [] as number[][])]);
      const s10 = S10.filter(b => b[0] >= cover); s10.forEach(add); if (s10.length) cover = s10[s10.length - 1][0] + 1e4;
      const tk = T.filter(t => t[0] >= cover); tk.forEach(t => add([t[0], t[1], t[1], t[1], t[1], t[2]]));
      asof = tk.length ? tk[tk.length - 1][0] : s10.length ? cover - 1 : 0;
    }
  }
  if (tf !== "1d" && tf !== "1w") bars = tidy(bars, cfg[1] * 1000, true, false); // Dukascopy: cada vela abre en su primer tick
  return { bars, more, digits: dg(), asof };
}
/* ---------- futuros antiguos en minutos y horas: su mercado de contado, ajustado al cierre del futuro ---------- */
// raíz del futuro → [mercado de Dukascopy, al revés] («al revés»: el futuro cotiza la otra divisa, p. ej. 6J = 1 / USDJPY)
const FUTPX: Record<string, [string, boolean]> = {
  NQ: ["USATECH.IDX/USD", false], MNQ: ["USATECH.IDX/USD", false], ES: ["USA500.IDX/USD", false], MES: ["USA500.IDX/USD", false],
  YM: ["USA30.IDX/USD", false], MYM: ["USA30.IDX/USD", false], RTY: ["USSC2000.IDX/USD", false], M2K: ["USSC2000.IDX/USD", false],
  NKD: ["JPN.IDX/JPY", false], GC: ["XAU/USD", false], MGC: ["XAU/USD", false], SI: ["XAG/USD", false], SIL: ["XAG/USD", false],
  PL: ["XPT.CMD/USD", false], PA: ["XPD.CMD/USD", false], HG: ["COPPER.CMD/USD", false], CL: ["LIGHT.CMD/USD", false],
  MCL: ["LIGHT.CMD/USD", false], BZ: ["BRENT.CMD/USD", false], NG: ["GAS.CMD/USD", false],
  "6E": ["EUR/USD", false], "6B": ["GBP/USD", false], "6A": ["AUD/USD", false], "6N": ["NZD/USD", false],
  "6C": ["USD/CAD", true], "6S": ["USD/CHF", true], "6J": ["USD/JPY", true],
  BTC: ["BTC/USD", false], MBT: ["BTC/USD", false], ETH: ["ETH/USD", false], MET: ["ETH/USD", false],
  KC: ["COFFEE.CMD/USX", false], CC: ["COCOA.CMD/USD", false], SB: ["SUGAR.CMD/USD", false], CT: ["COTTON.CMD/USX", false],
  OJ: ["OJUICE.CMD/USX", false], ZS: ["SOYBEAN.CMD/USX", false],
};
export function futProxyOf(sym: string): [string, boolean] | null {
  const m = String(sym || "").toUpperCase().trim().match(/^([A-Z0-9]{1,4})1!$/);
  return m && futOf(sym) && FUTPX[m[1]] ? FUTPX[m[1]] : null;
}
const NYD = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
const nyDay = (ms: number) => NYD.format(new Date(ms)); // «2026-12-09»
const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
// el día de sesión de una vela de futuros: la sesión empieza a las 18:00 de Nueva York de la víspera
export const sessDay = (ms: number) => nyDay(ms + 6 * 3600e3);
async function yahooDaily(y: string, fromSec: number, toSec: number): Promise<Map<string, number>> {
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(y)}?interval=1d&period1=${fromSec}&period2=${toSec}`, { headers: { "User-Agent": "Mozilla/5.0 (compatible; Tickora/1.0)", "Accept": "application/json" } });
  if (!r.ok) throw new Error("yahoo " + r.status);
  const d = await r.json(), res = d?.chart?.result?.[0], out = new Map<string, number>();
  const ts: number[] = res?.timestamp || [], c: (number | null)[] = res?.indicators?.quote?.[0]?.close || [];
  ts.forEach((t, i) => { if (c[i] != null) out.set(nyDay(t * 1000), c[i] as number); });
  return out;
}
/* la «base» de cada día: cierre del futuro / cierre del contado; para un día sin dato, el más cercano (antes o después) */
export function basisFor(days: string[], fut: Map<string, number>, spot: Map<string, number>): Map<string, number> {
  const known: [string, number][] = [];
  for (const [d, f] of fut) { const s = spot.get(d); if (s && f && isFinite(f / s)) known.push([d, f / s]); }
  known.sort((a, b) => a[0] < b[0] ? -1 : 1);
  const out = new Map<string, number>();
  for (const d of days) {
    if (!known.length) break;
    let best = known[0]; for (const k of known) { if (k[0] <= d) best = k; else { if (best[0] > d || (Date.parse(k[0]) - Date.parse(d) < Date.parse(d) - Date.parse(best[0]))) best = k; break; } }
    out.set(d, best[1]);
  }
  return out;
}
export function applyBasis(bars: number[][], inv: boolean, basis: Map<string, number>): number[][] {
  const out: number[][] = [];
  for (const b0 of bars) {
    const b = inv ? [b0[0], 1 / b0[1], 1 / b0[3], 1 / b0[2], 1 / b0[4], b0[5]] : b0.slice();
    const k = basis.get(sessDay(b[0])); if (!k) continue;
    out.push([b[0], b[1] * k, b[2] * k, b[3] * k, b[4] * k, b[5]]);
  }
  return out;
}
async function fromFutProxy(sym: string, tf: string, toSec: number) {
  const px = futProxyOf(sym), cfg = DTF[tf], y = futOf(sym); if (!px || !cfg || !y || tf === "1d" || tf === "1w") return null;
  const [code, inv] = px, toMs = toSec * 1000, limit = tf === "1m" ? 1500 : 1000;
  const raw = await duka(code, cfg[0], toMs, limit);
  if (!raw.length) return { bars: [] as number[][], more: false, proxy: code };
  const t0 = raw[0][0], t1 = raw[raw.length - 1][0], nd = Math.ceil((t1 - t0) / 864e5) + 14;
  const [fut, spotRaw] = await Promise.all([
    yahooDaily(y, Math.floor((t0 - 8 * 864e5) / 1000), Math.floor((t1 + 3 * 864e5) / 1000)),
    duka(code, "1DAY", t1 + 3 * 864e5, nd),
  ]);
  const spot = new Map<string, number>(); spotRaw.forEach(b => spot.set(utcDay(b[0]), inv ? 1 / b[4] : b[4]));
  const days = Array.from(new Set(raw.map(b => sessDay(b[0]))));
  const bars = tidy(applyBasis(raw, inv, basisFor(days, fut, spot)), cfg[1] * 1000, true, false);
  return { bars, more: raw.length >= limit * 0.9, proxy: code };
}
/* cierre de cada vela de 1 o 5 minutos del futuro en Yahoo (sin la última, que puede estar a medias) */
async function yahooMin(y: string, min: number, fromSec: number, toSec: number): Promise<Map<number, number>> {
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(y)}?interval=${min}m&period1=${fromSec}&period2=${toSec}&includePrePost=true`, { headers: { "User-Agent": "Mozilla/5.0 (compatible; Tickora/1.0)", "Accept": "application/json" } });
  if (!r.ok) throw new Error("yahoo " + r.status);
  const res = (await r.json())?.chart?.result?.[0], out = new Map<number, number>();
  const ts: number[] = res?.timestamp || [], c: (number | null)[] = res?.indicators?.quote?.[0]?.close || [];
  ts.slice(0, -1).forEach((t, i) => { if (c[i] != null && t % (min * 60) === 0) out.set(t * 1000, c[i] as number); });
  return out;
}
/* la base de cada sesión con los minutos que tienen las dos fuentes: la mitad de las veces futuro / contado */
export function basisMin(days: string[], fut: Map<number, number>, spot: number[][], inv: boolean): Map<string, number> {
  const by = new Map<string, number[]>();
  for (const b of spot) { const f = fut.get(b[0]), s = inv ? 1 / b[4] : b[4]; if (!f || !(s > 0) || !isFinite(f / s)) continue; const k = sessDay(b[0]), L = by.get(k); if (L) L.push(f / s); else by.set(k, [f / s]); }
  const F = new Map<string, number>(), one = new Map<string, number>();
  for (const [k, L] of by) if (L.length >= 5) { L.sort((a, b) => a - b); F.set(k, L[L.length >> 1]); one.set(k, 1); }
  return basisFor(days, F, one);
}
/* nivel del futuro entre t0 y t1: comparando las mismas velas de 1 minuto en las dos fuentes; si Yahoo no las da (pasó el
   31-dic-2026 con todos los futuros), con las de 5; y si no, o más atrás de lo que guarda, con los cierres diarios */
async function futLevel(y: string, code: string, inv: boolean, days: string[], t0: number, t1: number): Promise<Map<string, number>> {
  for (const [min, iv, keep, back] of [[1, "1MIN", 28, 6], [5, "5MIN", 58, 20]] as [number, string, number, number][]) {
    if (Date.now() - t0 > keep * 864e5) continue;
    try {
      const S = await duka(code, iv, t1 + min * 6e4, Math.min(1500, Math.ceil((t1 - t0) / (min * 6e4)) + 90)); if (!S.length) continue; // 90 de más: Yahoo llega tarde
      const B = basisMin(days, await yahooMin(y, min, Math.floor(t1 / 1000) - back * 86400, Math.floor(t1 / 1000) + min * 120), S, inv); if (B.size) return B;
    } catch (_e) { /* la siguiente */ }
  }
  const [fut, S] = await Promise.all([yahooDaily(y, Math.floor((t0 - 8 * 864e5) / 1000), Math.floor((t1 + 3 * 864e5) / 1000)), duka(code, "1DAY", t1 + 3 * 864e5, Math.ceil((t1 - t0) / 864e5) + 14)]);
  const spot = new Map<string, number>(); S.forEach(b => spot.set(utcDay(b[0]), inv ? 1 / b[4] : b[4])); return basisFor(days, fut, spot);
}
const spanOf = (raw: number[][]): [string[], number, number] => [Array.from(new Set(raw.map(b => sessDay(b[0])))), raw[0][0], raw[raw.length - 1][0]];
/* futuros en segundos */
async function fromFutFine(sym: string, tf: string, toMs: number | null, last: boolean) {
  const px = futProxyOf(sym), y = futOf(sym); if (!px || !y) return null;
  const [code, inv] = px, D = await fromDukaFine(sym, tf, toMs, last, 0, code); if (!D || !("bars" in D) || !D.bars) return null;
  const raw = D.bars; if (!raw.length) return { bars: raw, more: false, proxy: code };
  const B = await futLevel(y, code, inv, ...spanOf(raw));
  if (!B.size) throw new Error("sin nivel"); // antes que enseñar el precio del contado como si fuera el del futuro
  return { bars: applyBasis(raw, inv, B), more: !!D.more, proxy: code, asof: D.asof };
}
/* futuros recientes en minutos cuando Yahoo contesta sin velas: las del contado, al nivel del futuro */
async function fromFutNow(sym: string, tf: string, toMs: number, last: boolean) {
  const px = futProxyOf(sym), y = futOf(sym), cfg = DTF[tf]; if (!px || !y || !cfg || cfg[1] >= 86400) return null;
  const [code, inv] = px, lim = last ? 120 : tf === "1m" ? 1500 : 1000, raw = await duka(code, cfg[0], toMs, lim); if (!raw.length) return null;
  const B = await futLevel(y, code, inv, ...spanOf(raw)); if (!B.size) return null;
  return { bars: tidy(applyBasis(raw, inv, B), cfg[1] * 1000, true, false), more: true, proxy: code };
}
function json(body: unknown, status = 200, maxAge = 15) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "max-age=" + maxAge } });
}
/* ---------- catálogo del buscador (se guarda en memoria 12 h) ---------- */
let CAT: { t: number; list: (string | number)[][] } | null = null;
async function catalog() {
  if (CAT && Date.now() - CAT.t < 12 * 3600e3) return CAT.list;
  const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 20000);
  try {
    const r = await fetch("https://freeserv.dukascopy.com/2.0/index.php?path=common%2Finstruments&jsonp=_callbacks____1", { signal: ac.signal, headers: { "User-Agent": "Mozilla/5.0 (compatible; Tickora/1.0)", "Referer": "https://freeserv.dukascopy.com/" } });
    if (!r.ok) throw new Error("dukascopy " + r.status);
    const t = await r.text();
    const list = buildCatalog(JSON.parse(t.slice(t.indexOf("(") + 1, t.lastIndexOf(")"))));
    if (list.length < 10) throw new Error("lista incompleta");
    CAT = { t: Date.now(), list };
    return list;
  } finally { clearTimeout(tm); }
}
/* ---------- precio y cambio del día de muchos mercados en una llamada (se guarda 20 s) ---------- */
type Quote = { last: number; chg: number | null; t: number; digits: number };
const QC = new Map<string, { t: number; v: Quote | null }>();
async function yahooQuote(sym: string, y: string): Promise<Quote | null> {
  const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(y)}?interval=5m&range=1d`, { headers: { "User-Agent": "Mozilla/5.0 (compatible; Tickora/1.0)", "Accept": "application/json" } });
  if (!r.ok) return null;
  const m = (await r.json())?.chart?.result?.[0]?.meta; if (!m || m.regularMarketPrice == null) return null;
  const last = +m.regularMarketPrice, prev = m.chartPreviousClose != null ? +m.chartPreviousClose : (m.previousClose != null ? +m.previousClose : null);
  return { last, chg: prev ? (last - prev) / prev * 100 : null, t: (m.regularMarketTime || 0) * 1000 || Date.now(), digits: m.priceHint ?? digitsFor(last, false) };
}
async function quoteOf(sym: string): Promise<Quote | null> {
  const hit = QC.get(sym); if (hit && Date.now() - hit.t < 20000) return hit.v;
  const fy = futOf(sym);
  if (fy) { const v = await yahooQuote(sym, fy).catch(() => null); QC.set(sym, { t: Date.now(), v }); return v; }
  const d = dukaOf(sym); if (!d) return null;
  const now = Date.now();
  let code = d.code, D = await duka(code, "1DAY", now, 3);
  for (const a of d.alt) { if (D.length) break; const d2 = await duka(a, "1DAY", now, 3); if (d2.length) { code = a; D = d2; } }
  if (!D.length) { QC.set(sym, { t: now, v: null }); return null; }
  const T = await dukaTicks(code, now, 1).catch(() => [] as number[][]);
  const M = T.length ? T.map(t => [t[0], t[1], t[1], t[1], t[1], 0]) : await duka(code, "1MIN", now, 1).catch(() => [] as number[][]);
  const L = D[D.length - 1], P = D[D.length - 2], m = M[M.length - 1];
  let last: number, prev: number | null;
  if (m && m[0] >= L[0] + 864e5) { last = m[4]; prev = L[4]; } // el día de hoy se está moviendo
  else { last = L[4]; prev = P ? P[4] : L[1]; } // mercado cerrado: el cambio de su último día
  const v: Quote = { last, chg: prev ? (last - prev) / prev * 100 : null, t: m ? m[0] : L[0], digits: d.digits ?? digitsFor(last, /^[A-Z]{3}\/[A-Z]{3}$/.test(code)) };
  if (QC.size > 3000) QC.clear();
  QC.set(sym, { t: now, v });
  return v;
}
async function pool<T>(items: T[], n: number, fn: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) await fn(items[i++]); }));
}
/* Yahoo añade al final un punto con la hora exacta de ahora (p. ej. 19:32:45) en vez de la hora de la vela (19:30).
   El gráfico lo tomaba como una vela nueva y cada 15 s aparecía otra vela pequeña. Aquí cada punto se junta con su vela. */
function tidy(bars: number[][], step: number, intraday: boolean, fixFlat = true) {
  bars.sort((a, b) => a[0] - b[0]);
  const out: number[][] = [];
  for (const b0 of bars) {
    const b = b0.slice();
    if (intraday) b[0] = Math.floor(b[0] / step) * step;
    const last = out[out.length - 1];
    if (last && (b[0] === last[0] || (!intraday && b[0] - last[0] < step * 0.9))) {
      last[2] = Math.max(last[2], b[2]); last[3] = Math.min(last[3], b[3]); last[4] = b[4]; last[5] = Math.max(last[5], b[5]);
    } else out.push(b);
  }
  // Velas imposibles o sin forma: el máximo y el mínimo siempre abarcan apertura y cierre, y si Yahoo
  // solo da un precio por vela (divisas en 1 minuto) la vela abre donde cerró la anterior.
  for (let i = 0; i < out.length; i++) {
    const b = out[i], p = out[i - 1];
    if (fixFlat && p && b[2] === b[3] && b[1] === b[4] && (!intraday || b[0] - p[0] <= step * 3)) b[1] = p[4];
    b[2] = Math.max(b[2], b[1], b[4]); b[3] = Math.min(b[3], b[1], b[4]);
  }
  return out;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  let q: Record<string, unknown> = {};
  try { q = req.method === "POST" ? await req.json() : Object.fromEntries(new URL(req.url).searchParams); } catch { /* vacío */ }
  if (q.catalog) {
    try { return json({ v: 1, t: Date.now(), list: await catalog() }, 200, 3600); }
    catch (_e) { return json({ error: "No se pudo cargar la lista de mercados" }, 502); }
  }
  if (Array.isArray(q.quotes)) {
    const list = Array.from(new Set((q.quotes as unknown[]).map(String).filter(s => /^[A-Za-z0-9._!-]{1,24}$/.test(s)))).slice(0, 40);
    const out: Record<string, Quote> = {};
    await pool(list, 8, async s => { try { const v = await quoteOf(s); if (v) out[s] = v; } catch (_e) { /* sin precio */ } });
    return json({ q: out });
  }
  const sym = String(q.sym || "").slice(0, 32), tf = String(q.tf || "5m");
  if (tf === "fp") { // huella de volumen
    if (futOf(sym)) return json({ error: "La huella no está disponible en los futuros de la fuente pública", sym }, 400);
    try {
      const D = await fromDukaFp(sym, String(q.bt || ""), Number(q.n) || 60, Number(q.toMs) > 0 ? Number(q.toMs) : null, Number(q.fromMs) > 0 ? Number(q.fromMs) : null, Number(q.step));
      if (!D) return json({ error: "Mercado o marco no disponible", sym }, 400);
      return json({ sym, ...D }, 200, 0);
    } catch (_e) { return json({ error: "La fuente pública no respondió" }, 502); }
  }
  if (tf === "ticks" || SEC.test(tf) || TCK.test(tf) || RNG.test(tf)) { // segundos, ticks y rangos: solo con los ticks de Dukascopy
    if (futOf(sym) && !(SEC.test(tf) && futProxyOf(sym))) return json({ error: "Mercado o marco no disponible: los futuros de la fuente pública no tienen ticks", sym, tf }, 400);
    try {
      const toMs = Number(q.toMs) > 0 ? Number(q.toMs) : Number(q.to) > 0 ? Number(q.to) * 1000 + 999 : null;
      if (futOf(sym)) {
        const F = await fromFutFine(sym, tf, toMs, !!q.last);
        if (!F) return json({ error: "Mercado o marco no disponible", sym, tf }, 400);
        return json({ sym, src: "dukascopy-futuro", tf, ...F, delayed: false, deep: true }, 200, toMs ? 60 : 2);
      }
      const D = await fromDukaFine(sym, tf, toMs, !!q.last, Number(q.after) || 0);
      if (!D) return json({ error: "Mercado o marco no disponible", sym, tf }, 400);
      if ("ticks" in D) return json({ sym, src: "dukascopy", ticks: D.ticks }, 200, 0);
      return json({ sym, src: "dukascopy", tf, ...D, delayed: false, deep: true }, 200, toMs ? 60 : 2);
    } catch (_e) { return json({ error: "La fuente pública no respondió" }, 502); }
  }
  if (q.src !== "yahoo") {
    try {
      const D = await fromDuka(sym, tf, Number(q.to) > 0 ? Math.min(Number(q.to), Math.floor(Date.now() / 1000)) : null, !!q.last);
      if (D) return json({ sym, src: "dukascopy", tf, bars: D.bars, more: D.more, delayed: false, deep: true, digits: D.digits, asof: D.asof || undefined });
    } catch (_e) { /* si Dukascopy falla, se usa Yahoo */ }
  }
  const y = resolve(sym), cfg = TF[tf];
  if (!y || !cfg) return json({ error: "Mercado o marco no disponible", sym, tf }, 400);
  const now = Math.floor(Date.now() / 1000);
  const to = Number(q.to) > 0 ? Math.min(Number(q.to), now) : now;
  const oldest = now - cfg[2];
  const px = cfg[3] < 86400 ? futProxyOf(sym) : null; // futuro con su contado para ir más atrás de lo que guarda Yahoo
  if (px && to - oldest < cfg[3] * 60) { // ya casi no quedan velas de Yahoo: toda la página, del contado (sin huecos ni bucles)
    try {
      const P = await fromFutProxy(sym, tf, to);
      if (P) return json({ sym, src: "dukascopy-futuro", proxy: P.proxy, yahoo: y, tf, bars: P.bars, more: P.more, delayed: false, deep: true }, 200, 300);
    } catch (_e) { return json({ error: "La fuente pública no respondió" }, 502); }
  }
  if (to <= oldest) return json({ sym, yahoo: y, tf, bars: [], more: false, delayed: DELAYED.has(y) || /=F$/.test(y) });
  // «last»: solo las últimas velas (para actualizar el gráfico cada 15 s sin descargar días enteros)
  const span = q.last ? Math.min(cfg[1], Math.max(cfg[3] * 120, 6 * 3600)) : cfg[1];
  const from = Math.max(oldest, to - span);
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(y)}?interval=${cfg[0]}&period1=${from}&period2=${to}&includePrePost=true`;
  const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; Tickora/1.0)", "Accept": "application/json" } });
  if (!r.ok) return json({ error: "La fuente pública no respondió (" + r.status + ")" }, 502);
  const d = await r.json();
  const res = d?.chart?.result?.[0];
  if (!res?.timestamp?.length && px) {
    try { const P = await fromFutNow(sym, tf, to * 1000, !!q.last); if (P) return json({ sym, src: "dukascopy-futuro", yahoo: y, tf, ...P, delayed: false, deep: true }); } catch (_e) { /* vacío, como antes */ }
  }
  if (!res || !res.timestamp) return json({ sym, yahoo: y, tf, bars: [], more: from > oldest || !!px, delayed: DELAYED.has(y) || /=F$/.test(y), deep: !!px });
  const qq = res.indicators?.quote?.[0] || {};
  let bars: number[][] = [];
  for (let i = 0; i < res.timestamp.length; i++) {
    const o = qq.open?.[i], h = qq.high?.[i], l = qq.low?.[i], c = qq.close?.[i];
    if (o == null || h == null || l == null || c == null) continue;
    bars.push([res.timestamp[i] * 1000, o, h, l, c, qq.volume?.[i] || 0]);
  }
  const intraday = cfg[3] < 86400;
  bars = tidy(bars, (tf === "4h" ? 3600 : cfg[3]) * 1000, intraday);
  if (tf === "4h") {
    const out: number[][] = []; const H4 = 4 * 3600 * 1000;
    for (const b of bars) {
      const k = Math.floor(b[0] / H4) * H4, last = out[out.length - 1];
      if (last && last[0] === k) { last[2] = Math.max(last[2], b[2]); last[3] = Math.min(last[3], b[3]); last[4] = b[4]; last[5] += b[5]; }
      else out.push([k, b[1], b[2], b[3], b[4], b[5]]);
    }
    bars = out;
  }
  return json({ sym, src: "yahoo", yahoo: y, tf, bars, more: from > oldest || !!px, deep: !!px || cfg[3] >= 86400, delayed: DELAYED.has(y) || /=F$/.test(y), digits: futOf(sym) ? null : (res.meta?.priceHint ?? null) }); // futuros: decimales del buscador
});
