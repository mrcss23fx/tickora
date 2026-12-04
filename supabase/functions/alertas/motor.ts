// Motor de las alertas pro de Tickora (4-dic-2026). Sin red ni base de datos: recibe velas y devuelve si se cumple.
// Una alerta tiene de 1 a 5 condiciones («todas» o «cualquiera»). Cada condición: [origen] [operador] [destino] en un marco:
//   origen y destino: precio (cierre, apertura, máximo, mínimo, volumen…), un número, una línea dibujada o la línea de
//   cualquier indicador (los de indicadores.js, con las mismas entradas que en el gráfico, y los 7 que calcula KLineChart).
//   operadores como TradingView: cruza, cruza al alza, cruza a la baja, mayor que, menor que, entra en el canal, sale del
//   canal, dentro del canal, fuera del canal, sube, baja, sube % y baja % (en N velas).
// Igual que ta.crossover de Pine: «cruza al alza» = ahora por encima y en la vela anterior por debajo o igual.
import { LEGACY } from "./legacy.ts";

export type Bar = { timestamp: number; open: number; high: number; low: number; close: number; volume: number };
export type Operand =
  | { k: "price"; f?: string; l?: string }
  | { k: "num"; v: number; l?: string }
  | { k: "ind"; n: string; i?: Record<string, unknown>; lp?: number[]; p: string; l?: string; pr?: boolean }
  | { k: "line"; t1: number; v1: number; t2: number; v2: number; l?: string }
  | { k: "fld"; f: string; l?: string }; // datos del analizador de mercados (cambio, rendimiento, volumen relativo…)
export type Cond = { tf?: string; a: Operand; op: string; b?: Operand; b2?: Operand; n?: number };
export type Engine = { SPECS: Record<string, any>; inputsOf: (S: any, x: any) => Record<string, any> };
export type CondOut = { ok: boolean; a: number | null; b: number | null; b2?: number | null; t: number | null; tf: string };

const ok = (v: unknown): v is number => typeof v === "number" && isFinite(v);
export const OPS = ["cross", "up", "down", "above", "below", "enter", "exit", "inside", "outside", "mup", "mdn", "mupp", "mdnp"];
const CHAN = new Set(["enter", "exit", "inside", "outside"]), MOVE = new Set(["mup", "mdn", "mupp", "mdnp"]);

/* marcos: minutos (hasta 12 h), horas (hasta 24), 1 día y 1 semana */
export function tfMs(tf: string): number {
  const m = /^(\d{1,3})(m|h|d|w)$/.exec(String(tf || "")); if (!m) return 0; const n = +m[1];
  if (m[2] === "m") return n >= 1 && n <= 720 ? n * 6e4 : 0;
  if (m[2] === "h") return n >= 1 && n <= 24 ? n * 36e5 : 0;
  return n === 1 ? (m[2] === "d" ? 864e5 : 6048e5) : 0;
}
export const bucketOf = (ts: number, ms: number) => { const d = Math.floor(ts / 864e5) * 864e5; return d + Math.floor((ts - d) / ms) * ms; };
export const weekOf = (ts: number) => { const d = Math.floor(ts / 864e5) * 864e5; return d - ((new Date(d).getUTCDay() + 6) % 7) * 864e5; };

/* indicadores.js se carga tal cual (sin pantalla): solo hace falta su catálogo (SPECS) y sus entradas (inputsOf) */
export function loadEngine(code: string): Engine {
  const TF: Record<string, number> = {}; ["1m", "3m", "5m", "15m", "30m", "45m", "1h", "2h", "3h", "4h", "1d", "1w"].forEach(k => { TF[k] = tfMs(k); });
  const TF_MS = new Proxy(TF, { get: (o, k) => typeof k === "string" ? (o[k] ?? (tfMs(k) || undefined)) : undefined });
  const U = { TF_MS, TFS: Object.keys(TF).map(k => [k, k]), TF_SHORT: {}, IND: [] as unknown[], IND_BY: {}, tfKind: () => "time" };
  const win: Record<string, any> = { TkChart: { U }, klinecharts: { registerIndicator() { /* sin gráfico */ } } };
  const ls = { getItem: () => null, setItem() { /* nada */ }, removeItem() { /* nada */ } };
  new Function("window", "localStorage", "document", "navigator", "TkChart", "klinecharts", code)(win, ls, undefined, undefined, win.TkChart, win.klinecharts);
  if (!win.TkInd || !win.TkInd.SPECS) throw new Error("indicadores.js no se cargó");
  return win.TkInd as Engine;
}

/* cuántas velas hacen falta para que los indicadores salgan como en el gráfico (las medias necesitan calentar) */
export function needOf(c: Cond): number {
  let mx = 0, fix = 0;
  const look = (o?: Operand) => {
    if (o && o.k === "fld") { fix = Math.max(fix, ["p1y", "pytd", "h52", "l52"].includes(o.f) ? 400 : 0); return; } // un año de velas diarias
    if (!o || o.k !== "ind") return;
    if (o.lp) o.lp.forEach(v => { if (ok(+v)) mx = Math.max(mx, +v); });
    if (o.i) Object.entries(o.i).forEach(([k, v]) => { if (k !== "off" && typeof v === "number" && v > 0 && v <= 1000 && Number.isInteger(v)) mx = Math.max(mx, v); });
  };
  look(c.a); look(c.b); look(c.b2);
  return Math.max(300, fix, Math.min(1500, mx * 4 + 60 + (MOVE.has(c.op) ? (c.n || 1) : 0)));
}
/* marco mayor que pide algún indicador («Marco temporal» de sus entradas) */
export function htfOf(o: Operand | undefined, tf: string): string | null {
  if (!o || o.k !== "ind" || !o.i) return null; const t = String(o.i.__tf || "");
  return t && tfMs(t) > tfMs(tf) ? t : null;
}

type Ctx = { eng: Engine | null; tf: string; bars: Bar[]; other: (tf: string) => Bar[] | undefined; memo: Map<string, unknown>; depth?: number };
const field = (b: Bar, f: string) => f === "open" ? b.open : f === "high" ? b.high : f === "low" ? b.low : f === "volume" ? b.volume
  : f === "hl2" ? (b.high + b.low) / 2 : f === "hlc3" ? (b.high + b.low + b.close) / 3 : f === "ohlc4" ? (b.open + b.high + b.low + b.close) / 4
  : f === "hlcc4" ? (b.high + b.low + 2 * b.close) / 4 : b.close;

/* posición (con decimales) de una hora en las velas: así una línea de tendencia sigue las velas como en el gráfico (sin contar fines de semana) */
function posOf(bars: Bar[], t: number, ms: number): number {
  const n = bars.length; if (!n) return 0;
  if (t >= bars[n - 1].timestamp) return n - 1 + (t - bars[n - 1].timestamp) / ms;
  if (t <= bars[0].timestamp) return (t - bars[0].timestamp) / ms;
  let lo = 0, hi = n - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (bars[m].timestamp <= t) lo = m; else hi = m - 1; }
  const a = bars[lo].timestamp, b = bars[lo + 1] ? bars[lo + 1].timestamp : a; return lo + (b > a ? (t - a) / (b - a) : 0);
}
/* lo calculado en un marco mayor, vela a vela en el marco de la condición. «Esperar al cierre»: el último valor cerrado */
function mapHTF(H: Bar[], h: (number | null)[], B: Bar[], mh: number, mb: number, wait: boolean): (number | null)[] {
  let k = -1;
  return B.map(b => {
    while (k + 1 < H.length && H[k + 1].timestamp <= b.timestamp) k++;
    let j = k; if (j >= 0 && wait && b.timestamp + mb < H[j].timestamp + mh) j--;
    return j >= 0 && ok(h[j]) ? h[j] : null;
  });
}
/* datos del analizador de mercados, vela a vela (como las columnas de TradingView: cambio, hueco, volatilidad, volumen relativo,
   rendimiento y máximos y mínimos de 52 semanas). El rendimiento y las 52 semanas se miden en el tiempo de cada vela. */
export const FIELDS = ["chg", "chga", "chgo", "gap", "rng", "rvol", "avgv", "p1w", "p1m", "p3m", "p6m", "pytd", "p1y", "h52", "l52"];
function fieldSeries(f: string, B: Bar[]): (number | null)[] {
  const n = B.length, C = B.map(b => b.close), pct = (a: number, b: number) => b ? (a - b) / Math.abs(b) * 100 : null;
  if (f === "chg") return B.map((b, i) => i ? pct(b.close, C[i - 1]) : null);
  if (f === "chga") return B.map((b, i) => i ? b.close - C[i - 1] : null);
  if (f === "chgo") return B.map(b => pct(b.close, b.open));
  if (f === "gap") return B.map((b, i) => i ? pct(b.open, C[i - 1]) : null);
  if (f === "rng") return B.map(b => b.low > 0 ? (b.high - b.low) / b.low * 100 : null);
  if (f === "rvol" || f === "avgv") return B.map((b, i) => { if (i < 10) return null; let s = 0; for (let j = i - 10; j < i; j++) s += B[j].volume || 0; const m = s / 10; return f === "avgv" ? m : m > 0 ? (b.volume || 0) / m : null; });
  /* la última vela con hora <= t (búsqueda binaria) */
  const idx = (t: number) => { let lo = 0, hi = n - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (B[m].timestamp <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; };
  const back = (t: number, months: number, days: number) => { const d = new Date(t); if (months) d.setUTCMonth(d.getUTCMonth() - months); return d.getTime() - days * 864e5; };
  if (f === "p1w" || f === "p1m" || f === "p3m" || f === "p6m" || f === "p1y" || f === "pytd") {
    const first = n ? B[0].timestamp : 0;
    return B.map((b, i) => {
      const t = f === "p1w" ? back(b.timestamp, 0, 7) : f === "p1m" ? back(b.timestamp, 1, 0) : f === "p3m" ? back(b.timestamp, 3, 0) : f === "p6m" ? back(b.timestamp, 6, 0)
        : f === "p1y" ? back(b.timestamp, 12, 0) : Date.UTC(new Date(b.timestamp).getUTCFullYear(), 0, 1) - 1;
      if (t < first) return null; // no hay historial para tanto tiempo
      const j = idx(t); return j >= 0 && j < i ? pct(b.close, C[j]) : null;
    });
  }
  if (f === "h52" || f === "l52") {
    const out: (number | null)[] = []; const first = n ? B[0].timestamp : 0;
    for (let i = 0; i < n; i++) { const t0 = B[i].timestamp - 365 * 864e5; if (t0 < first - 7 * 864e5) { out.push(null); continue; } let v = f === "h52" ? -Infinity : Infinity; for (let j = i; j >= 0 && B[j].timestamp > t0; j--) v = f === "h52" ? Math.max(v, B[j].high) : Math.min(v, B[j].low); out.push(isFinite(v) ? v : null); }
    return out;
  }
  return new Array(n).fill(null);
}
/* niveles de los perfiles (volumen de sesión o periódico y TPO): POC, zona de valor y rango inicial de cada sesión, vela a vela */
const VIRT: Record<string, string[]> = { SVP: ["poc", "vah", "val"], PVP: ["poc", "vah", "val"], TPO: ["poc", "vah", "val", "ibh", "ibl"] };
export const virtualPlots = (n: string) => VIRT[n] || null;
function virtSeries(R: any, p: string, n: number): (number | null)[] {
  const out: (number | null)[] = new Array(n).fill(null), L = (R && (R.$vp || R.$tpo)) || [];
  for (const g of L) {
    if (!g || !isFinite(g.lo) || !isFinite(g.step)) continue;
    const v = p === "poc" ? g.lo + (g.poc + .5) * g.step : p === "vah" ? g.lo + (g.va1 + 1) * g.step : p === "val" ? g.lo + g.va0 * g.step : p === "ibh" ? g.ibHi : p === "ibl" ? g.ibLo : NaN;
    if (!isFinite(v)) continue; for (let i = Math.max(0, g.i0); i <= Math.min(n - 1, g.i1); i++) out[i] = v;
  }
  return out;
}
function series(o: Operand | undefined, c: Ctx): (number | null)[] {
  const n = c.bars.length;
  if (!o) return new Array(n).fill(null);
  if (o.k === "num") return new Array(n).fill(ok(+o.v) ? +o.v : null);
  if (o.k === "fld") return fieldSeries(o.f, c.bars);
  if (o.k === "price") return c.bars.map(b => field(b, o.f || "close"));
  if (o.k === "line") {
    const ms = tfMs(c.tf) || 6e4, t1 = +o.t1, t2 = +o.t2, v1 = +o.v1, v2 = +o.v2;
    if (!ok(v1)) return new Array(n).fill(null);
    if (!ok(t1) || !ok(t2) || t1 === t2 || !ok(v2) || v1 === v2) return new Array(n).fill(v1);
    const x1 = posOf(c.bars, t1, ms), x2 = posOf(c.bars, t2, ms); if (x1 === x2) return new Array(n).fill(v1);
    const sl = (v2 - v1) / (x2 - x1); return c.bars.map((_, i) => v1 + sl * (i - x1));
  }
  // indicador
  const S = c.eng && c.eng.SPECS[o.n];
  if (!S || o.lp) {
    const L = LEGACY[o.n]; if (!L) throw new Error("Indicador desconocido: " + o.n);
    const p = (o.lp && o.lp.length ? o.lp : L.params).map(Number), key = "L|" + o.n + "|" + p.join(",") + "|" + c.tf + "|" + n + "|" + (n ? c.bars[n - 1].timestamp : 0);
    let rows = c.memo.get(key) as Record<string, number>[] | undefined; if (!rows) { rows = L.calc(c.bars, p); c.memo.set(key, rows); }
    return rows.map(r => ok(r[o.p]) ? r[o.p] : null);
  }
  const I0 = c.eng!.inputsOf(S, { i: o.i || {} }), I: Record<string, any> = { ...I0 };
  /* indicador sobre indicador: una «Fuente» que es la línea de otro indicador ({n, i, p}) se calcula antes, vela a vela */
  let onInd = false;
  for (const q of S.inputs || []) { const r = I[q.id]; if (q.t === "src" && r && typeof r === "object" && !Array.isArray(r)) { onInd = true; I[q.id] = (c.depth || 0) > 4 ? "close" : series({ k: "ind", n: String(r.n), i: r.i || {}, p: String(r.p) }, { ...c, depth: (c.depth || 0) + 1 }); } }
  const htf = onInd ? null : htfOf(o, c.tf), B = htf ? c.other(htf) : c.bars;
  if (!B) throw new Error("Faltan las velas de " + htf);
  const key = "I|" + o.n + "|" + JSON.stringify(I0) + "|" + (htf || c.tf) + "|" + B.length + "|" + (B.length ? B[B.length - 1].timestamp : 0);
  let R = c.memo.get(key) as Record<string, (number | null)[]> | undefined;
  if (!R) { R = (S.calc(B, I, { tf: htf || c.tf }) || {}) as Record<string, (number | null)[]>; c.memo.set(key, R); }
  let a = R[o.p]; if (!Array.isArray(a) && VIRT[o.n] && VIRT[o.n].includes(o.p)) { a = virtSeries(R, o.p, B.length); R[o.p] = a; }
  if (!Array.isArray(a)) return new Array(n).fill(null);
  if (htf) return mapHTF(B, a, c.bars, tfMs(htf), tfMs(c.tf), !!I.__wait);
  const P = (S.plots || []).find((q: any) => q.id === o.p), off = !P ? 0 : P.offFn ? +P.offFn(I) || 0 : P.offKey ? (+I[P.offKey] || 0) : 0;
  return c.bars.map((_, i) => { const j = i - off; return j >= 0 && j < a.length && ok(a[j]) ? a[j] : null; });
}
const at = (S: (number | null)[], j: number) => j >= 0 && j < S.length && ok(S[j]) ? S[j] as number : null;

/* una condición en la vela i. «touch»: para el precio contra un nivel o una línea, también salta si el precio tocó el nivel
   entre dos comprobaciones (máximo y mínimo de las velas de 1 minuto desde la anterior), aunque haya vuelto */
export function evalCond(c: Cond, A: (number | null)[], B: (number | null)[], B2: (number | null)[], i: number, touch?: { prev: number | null; hi: number; lo: number } | null) {
  const a1 = at(A, i), a0 = at(A, i - 1), b1 = at(B, i), b0 = at(B, i - 1);
  let r = false, b2v: number | null = null;
  if (MOVE.has(c.op)) {
    const n = Math.max(1, Math.min(500, Math.round(+(c.n || 1)))), an = at(A, i - n);
    if (a1 != null && an != null && b1 != null) {
      if (c.op === "mup") r = a1 - an >= b1; else if (c.op === "mdn") r = an - a1 >= b1;
      else if (an !== 0) { const pc = (a1 - an) / Math.abs(an) * 100; r = c.op === "mupp" ? pc >= b1 : -pc >= b1; }
    }
  } else if (CHAN.has(c.op)) {
    const c1 = at(B2, i), c0 = at(B2, i - 1); b2v = c1;
    const inside = (a: number | null, x: number | null, y: number | null) => a != null && x != null && y != null && a >= Math.min(x, y) && a <= Math.max(x, y);
    const in1 = inside(a1, b1, c1), in0 = inside(a0, b0, c0), known1 = a1 != null && b1 != null && c1 != null, known0 = a0 != null && b0 != null && c0 != null;
    r = c.op === "inside" ? in1 : c.op === "outside" ? known1 && !in1 : c.op === "enter" ? in1 && known0 && !in0 : known1 && !in1 && in0;
  } else if (a1 != null && b1 != null) {
    const up = a0 != null && b0 != null && a1 > b1 && a0 <= b0, dn = a0 != null && b0 != null && a1 < b1 && a0 >= b0;
    const tu = !!touch && touch.prev != null && touch.prev < b1 && touch.hi >= b1, td = !!touch && touch.prev != null && touch.prev > b1 && touch.lo <= b1;
    r = c.op === "above" ? a1 > b1 : c.op === "below" ? a1 < b1 : c.op === "up" ? up || tu : c.op === "down" ? dn || td : up || dn || tu || td;
  }
  return { ok: r, a: a1, b: b1, b2: b2v };
}

/* todas las condiciones de una alerta para un mercado. data(tf): velas de ese marco (la última puede estar formándose).
   mode «close»: solo velas cerradas (como «Una vez al cierre de la vela»). */
export function evaluate(conds: Cond[], logic: string, data: (tf: string) => Bar[] | undefined, eng: Engine | null,
  o: { mode: string; now: number; tf: string; touch?: { prev: number | null; hi: number; lo: number } | null; memo?: Map<string, unknown> }) {
  const memo = o.memo || new Map<string, unknown>(), out: CondOut[] = []; // memo: lo ya calculado de este mercado (la clave lleva el marco y la última vela)
  for (const c of conds) {
    const tf = c.tf || o.tf, ms = tfMs(tf), bars = data(tf);
    if (!bars || !bars.length || !ms) { out.push({ ok: false, a: null, b: null, t: null, tf }); continue; }
    let i = bars.length - 1; if (o.mode === "close") while (i >= 0 && bars[i].timestamp + ms > o.now) i--;
    if (i < 1) { out.push({ ok: false, a: null, b: null, t: null, tf }); continue; }
    const ctx: Ctx = { eng, tf, bars, other: data, memo };
    const A = series(c.a, ctx), B = series(c.b, ctx), B2 = CHAN.has(c.op) ? series(c.b2, ctx) : [];
    const pt = c.a.k === "price" && (c.a.f || "close") === "close" && (c.b?.k === "num" || c.b?.k === "line") && ["cross", "up", "down"].includes(c.op) && o.mode !== "close";
    const r = evalCond(c, A, B, B2, i, pt && i === bars.length - 1 ? o.touch : null);
    out.push({ ...r, t: bars[i].timestamp, tf });
  }
  const ok2 = out.length > 0 && (logic === "any" ? out.some(x => x.ok) : out.every(x => x.ok));
  return { ok: ok2, items: out };
}

/* ---------- textos ---------- */
export const OP_TXT: Record<string, string> = { cross: "cruza", up: "cruza al alza", down: "cruza a la baja", above: "es mayor que", below: "es menor que",
  enter: "entra en el canal", exit: "sale del canal", inside: "está dentro del canal", outside: "está fuera del canal", mup: "sube", mdn: "baja", mupp: "sube", mdnp: "baja" };
const PRICE_TXT: Record<string, string> = { close: "Precio", open: "Apertura", high: "Máximo", low: "Mínimo", volume: "Volumen", hl2: "(Máx + mín) / 2", hlc3: "(Máx + mín + cierre) / 3", ohlc4: "(A + M + m + C) / 4", hlcc4: "(M + m + 2C) / 4" };
export const fmtEs = (v: number | null | undefined, d: number) => v == null || !isFinite(v) ? "—" : Number(v).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
/* decimales de cada lado: los que van en precio (precio, líneas, medias…) con los del mercado; el resto con 2 */
export const priceLike = (o?: Operand) => !!o && (o.k === "price" ? o.f !== "volume" : o.k === "line" || (o.k === "ind" && !!o.pr));
export function opText(o: Operand | undefined, digits: number, pl: boolean): string {
  if (!o) return "";
  if (o.l) return o.l;
  if (o.k === "price") return PRICE_TXT[o.f || "close"] || "Precio";
  if (o.k === "num") return fmtEs(+o.v, pl ? digits : (Number.isInteger(+o.v) ? 0 : 2));
  if (o.k === "line") return "tu línea";
  if (o.k === "fld") return o.f;
  return o.n + " · " + o.p;
}
export function describe(c: Cond, digits: number): string {
  const pa = priceLike(c.a), pl = pa || priceLike(c.b), A = opText(c.a, digits, pa), Bt = opText(c.b, digits, pl), tf = c.tf ? " (" + c.tf + ")" : "";
  if (CHAN.has(c.op)) return `${A}${tf} ${OP_TXT[c.op]} ${Bt} – ${opText(c.b2, digits, pl)}`;
  if (MOVE.has(c.op)) { const n = Math.max(1, Math.round(+(c.n || 1))); return `${A}${tf} ${OP_TXT[c.op]} ${c.op === "mupp" || c.op === "mdnp" ? fmtEs(+(c.b as any)?.v, 2) + " %" : opText(c.b, digits, pa)} en ${n} ${n === 1 ? "vela" : "velas"}`; }
  return `${A}${tf} ${OP_TXT[c.op] || c.op} ${Bt}`;
}

/* mensaje con marcadores como TradingView: {{ticker}} {{close}} {{interval}} {{time}} {{timenow}} {{plot_0}} {{plot("RSI")}}… */
export function render(tpl: string, v: Record<string, string>, plots: [string, number | null][]): string {
  return String(tpl || "")
    .replace(/\{\{\s*plot\(\s*["']([^"']{1,80})["']\s*\)\s*\}\}/g, (_m, t) => { const p = plots.find(x => x[0].toLowerCase() === String(t).toLowerCase()); return p && p[1] != null ? String(p[1]) : ""; })
    .replace(/\{\{\s*plot_(\d{1,2})\s*\}\}/g, (_m, k) => { const p = plots[+k]; return p && p[1] != null ? String(p[1]) : ""; })
    .replace(/\{\{\s*([a-z_]{2,20})\s*\}\}/gi, (m, k) => { const x = v[String(k).toLowerCase()]; return x != null ? x : m; });
}
