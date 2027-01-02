// Alertas de Tickora: se comprueban en el servidor cada minuto, aunque tengas la web cerrada.
// v5 (4-dic-2026) «alertas pro», como TradingView Ultimate y algo más:
//  - sobre el precio, el volumen, las líneas dibujadas y cualquier indicador (los mismos cálculos que el gráfico: el
//    indicadores.js de una versión fija del repositorio, más los 7 que calcula KLineChart), con los operadores de TradingView;
//  - hasta 5 condiciones («todas» o «cualquiera»), cada una en su marco;
//  - para una lista entera (la lista de seguimiento, hasta 50 mercados): salta por cada mercado;
//  - disparador: solo una vez, una vez por vela, una vez al cierre de la vela o una vez por minuto; caducidad opcional;
//  - avisos: en la app (con ventana y sonido), notificación, correo (si hay proveedor en app_secrets: email_key de Resend
//    o de Brevo y email_from) y webhook (POST con el mensaje: JSON si el mensaje es JSON, como TradingView).
// La llama pg_cron cada minuto con la cabecera x-cron (el secreto vive en la tabla privada app_secrets). La app la llama con
// la sesión del usuario para «Comprobar ahora» y para probar el webhook o el correo.
// Precios: Dukascopy (los mismos que el gráfico con el precio público), Binance (cripto) y Yahoo de respaldo (futuros).
// Este archivo no importa nada de npm: index.ts le pasa supabase-js y web-push (así se puede publicar desde el repositorio,
// con una versión fija, sin copiar todo el código en cada publicación).
import { dukaOf, binOf, clean as cleanSym, futOf, digitsFor } from "./mercados.ts";
import { loadEngine, evaluate, describe, render, tfMs, needOf, htfOf, bucketOf, weekOf, fmtEs, priceLike, OPS, type Bar, type Cond, type Engine, type Operand } from "./motor.ts";
import { LEGACY } from "./legacy.ts";
import "../../../precios-motor.js"; // qué fuente rápida tiene cada mercado y cómo llevarla al nivel de la de siempre (el mismo que usa la app)
// deno-lint-ignore no-explicit-any
const Fast = (globalThis as any).TkFast;

/* indicadores.js de esta versión del repositorio (público): así el servidor calcula igual que el gráfico de esa versión.
   Se puede cambiar sin volver a publicar la función con la clave «ind_rev» de app_secrets. */
export const IND_REV = "f1539a46d8097c5dd0aaa0a4aaf19433379e5a27";
export const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const iso = (t: number) => new Date(t).toISOString();
const MAX_LIST = 50, BUDGET = 40e3;

let ENG: Engine | null = null, ENG_REV = "";
export async function engine(rev: string): Promise<Engine> {
  if (ENG && ENG_REV === rev) return ENG;
  if (!/^[0-9a-f]{40}$/.test(rev)) throw new Error("versión de indicadores no válida");
  const r = await fetch(`https://raw.githubusercontent.com/mrcss23fx/tickora/${rev}/indicadores.js`);
  if (!r.ok) throw new Error("indicadores.js " + r.status);
  ENG = loadEngine(await r.text()); ENG_REV = rev; return ENG;
}

/* ---------- velas ---------- */
type Row = number[]; // [t, o, h, l, c, v]
const DH = { "User-Agent": "Mozilla/5.0 (compatible; Tickora/1.0)", "Referer": "https://freeserv.dukascopy.com/" };
async function dukaRows(inst: string, iv: string, toMs: number, limit: number): Promise<Row[]> {
  const url = `https://freeserv.dukascopy.com/2.0/index.php?path=chart%2Fjson3&instrument=${encodeURIComponent(inst)}&offer_side=B&interval=${iv}&splits=true&stocks=true&limit=${limit}&time_direction=P&timestamp=${toMs}&jsonp=_cb`;
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 9000);
  try {
    const r = await fetch(url, { signal: ac.signal, headers: DH }); if (!r.ok) throw new Error("dukascopy " + r.status);
    const t = await r.text(), a = JSON.parse(t.slice(t.indexOf("(") + 1, t.lastIndexOf(")")));
    if (!Array.isArray(a)) return [];
    return a.filter((b: unknown[]) => Array.isArray(b) && b.length >= 5 && b.slice(0, 5).every(v => typeof v === "number" && isFinite(v)))
      .map((b: number[]) => [b[0], b[1], b[2], b[3], b[4], b[5] || 0]).sort((x: Row, y: Row) => x[0] - y[0]);
  } finally { clearTimeout(tm); }
}
/* ---------- precio al instante (30-dic-2026) ----------
   Dukascopy llega a ir 10 minutos tarde y Yahoo da los futuros 10 minutos tarde: una alerta saltaba tarde. Los minutos que
   faltan se piden a Kraken, Binance, Hyperliquid o Gate, como en el gráfico. Si algo falla, se queda lo de siempre. */
async function fastJson(u: string, o: RequestInit = {}): Promise<any> { const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 3500); try { const r = await fetch(u, { ...o, signal: ac.signal }); if (!r.ok) { await r.body?.cancel(); throw new Error(u.split("/")[2] + " " + r.status); } return await r.json(); } finally { clearTimeout(tm); } }
const LEGS = new Map<string, { exp: number; p: Promise<Row[]> }>();
function legRows(k: string, code: string, now: number, end = 0): Promise<Row[]> {
  const id = k + code + (end || ""), c = LEGS.get(id); if (c && c.exp > now) return c.p;
  const lim = end ? 60 : 150, to = end || now, row = (x: unknown[]) => x.slice(0, 6).map(v => +(v as number) || 0), e = end ? "&endTime=" + end : "";
  const p = (async () => {
    if (k === "bt" || k === "bi") return (await fastJson(`https://fapi.binance.com/fapi/v1/${k === "bt" ? "klines?symbol" : "indexPriceKlines?pair"}=${code}&interval=1m&limit=${lim}${e}`)).map((x: unknown[]) => row(k === "bt" ? x : x.slice(0, 5)));
    if (k === "gt") return (await fastJson(`https://api.gateio.ws/api/v4/futures/usdt/candlesticks?contract=index_${code}&interval=1m&from=${Math.floor(to / 1000) - lim * 60}&to=${Math.floor(to / 1000)}`)).map((x: any) => row([x.t * 1000, x.o, x.h, x.l, x.c, 0]));
    if (k === "hl") return (await fastJson("https://api.hyperliquid.xyz/info", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "candleSnapshot", req: { coin: code, interval: "1m", startTime: to - lim * 6e4, endTime: to } }) })).map((x: any) => row([x.t, x.o, x.h, x.l, x.c, x.v]));
    const d = await fastJson(`https://api.kraken.com/0/public/OHLC?pair=${code.replace("/", "")}&interval=1`), a = Object.entries(d.result || {}).find(([z]) => z !== "last"); if (!a) throw new Error("kraken");
    return (a[1] as unknown[][]).map(x => row([+(x[0] as number) * 1000, x[1], x[2], x[3], x[4], x[6]]));
  })();
  LEGS.set(id, { exp: now + 15e3, p }); p.catch(() => LEGS.delete(id)); trim(LEGS, 400); return p;
}
type Lv = { lv: unknown; fast: Row[]; end: number; F: any; label: string };
async function fastLevel(sym: string, ref: Row[], now: number): Promise<Lv | null> {
  const F = Fast.feedOf(sym); if (!F || ref.length < 12 || !Fast.isOpen(F.cat, now)) return null;
  const end = ref[ref.length - 1][0]; if (Fast.openMin(F.cat, end, now, 60) > 45) return null; // fiesta o algo falla: no se inventa nada
  for (const legs of F.alts) {
    try {
      const fast = Fast.combine(await Promise.all(legs.map((l: string[]) => legRows(l[0], l[1], now))), legs) as Row[]; let lv = Fast.level(ref.slice(0, -1), fast);
      if (!lv && now - end > 36e5) lv = Fast.level(ref, Fast.combine(await Promise.all(legs.map((l: string[]) => legRows(l[0], l[1], now, end))), legs));
      if (lv && fast.length && now - fast[fast.length - 1][0] < 5 * 6e4) return { lv, fast, end, F, label: Fast.labelOf(legs) };
    } catch (_e) { /* la de reserva */ }
  }
  return null;
}
const keyFn = (ms: number) => ms >= 6048e5 ? weekOf : ms >= 864e5 ? (t: number) => Math.floor(t / 864e5) * 864e5 : (t: number) => bucketOf(t, ms);
function group(rows: Row[], ms: number): Bar[] {
  const key = keyFn(ms), out: Bar[] = [];
  for (const r of rows) {
    const k = key(r[0]), L = out[out.length - 1];
    if (L && L.timestamp === k) { L.high = Math.max(L.high, r[2]); L.low = Math.min(L.low, r[3]); L.close = r[4]; L.volume += r[5] || 0; }
    else if (!L || k > L.timestamp) out.push({ timestamp: k, open: r[1], high: r[2], low: r[3], close: r[4], volume: r[5] || 0 });
  }
  return out;
}
const DUKA_NAT: Record<string, string> = { "1m": "1MIN", "5m": "5MIN", "15m": "15MIN", "30m": "30MIN", "1h": "1HOUR", "4h": "4HOUR", "1d": "1DAY", "1w": "1WEEK" };
const DUKA_BASE: [number, string][] = [[144e5, "4HOUR"], [36e5, "1HOUR"], [18e5, "30MIN"], [9e5, "15MIN"], [6e5, "10MIN"], [3e5, "5MIN"], [6e4, "1MIN"]];
const BIN_NAT = new Set(["1m", "3m", "5m", "15m", "30m", "1h", "2h", "4h", "6h", "8h", "12h", "1d", "1w"]);
const BIN_BASE: [number, string][] = [[144e5, "4h"], [72e5, "2h"], [36e5, "1h"], [18e5, "30m"], [9e5, "15m"], [3e5, "5m"], [18e4, "3m"], [6e4, "1m"]];
const Y_NAT: Record<string, [string, string]> = { "1m": ["1m", "5d"], "5m": ["5m", "1mo"], "15m": ["15m", "1mo"], "30m": ["30m", "1mo"], "1h": ["60m", "6mo"], "1d": ["1d", "5y"], "1w": ["1wk", "10y"] };
const Y_BASE: [number, string, string][] = [[36e5, "60m", "6mo"], [18e5, "30m", "1mo"], [9e5, "15m", "1mo"], [3e5, "5m", "1mo"], [6e4, "1m", "5d"]];
const YMAP: Record<string, string> = {
  EURUSD: "EURUSD=X", GBPUSD: "GBPUSD=X", USDJPY: "JPY=X", AUDUSD: "AUDUSD=X", USDCAD: "CAD=X", USDCHF: "CHF=X", NZDUSD: "NZDUSD=X",
  XAUUSD: "GC=F", XAGUSD: "SI=F", USOIL: "CL=F", UKOIL: "BZ=F", NAS100: "NQ=F", US100: "NQ=F", USTEC: "NQ=F", US500: "ES=F", SPX500: "ES=F",
  US30: "YM=F", DJ30: "YM=F", GER40: "^GDAXI", DE40: "^GDAXI", UK100: "^FTSE", SPA35: "^IBEX", FRA40: "^FCHI", JPN225: "^N225",
};
function yahooSym(sym: string): string | null {
  const f = futOf(sym); if (f) return f; if (/\./.test(sym)) return null; const c = cleanSym(sym);
  if (YMAP[c]) return YMAP[c]; for (const k of Object.keys(YMAP)) if (c.startsWith(k)) return YMAP[k];
  return /^[A-Z]{6}$/.test(c) ? c + "=X" : null;
}
/* caché entre peticiones (solo el analizador de mercados, «shared»): una serie de velas cerradas vale hasta que cierra la vela
   siguiente (más 45 s, lo que tarda Dukascopy en publicarla); las de 1 minuto, 30 s; lo ya agrupado, 15 s. Lo que falla no se guarda. */
const SH_ROWS = new Map<string, { n: number; p: Promise<Row[]>; exp: number }>(), SH_BARS = new Map<string, { n: number; p: Promise<Bar[]>; exp: number; src?: string }>();
const IV_MS: Record<string, number> = { "1MIN": 6e4, "5MIN": 3e5, "10MIN": 6e5, "15MIN": 9e5, "30MIN": 18e5, "1HOUR": 36e5, "4HOUR": 144e5, "1DAY": 864e5, "1WEEK": 6048e5 };
const ttlOf = (iv: string, now: number) => { const ms = IV_MS[iv] || 6e4; if (ms <= 6e4) return 30e3; return Math.min(30 * 6e4, Math.max(30e3, (Math.floor(now / ms) + 1) * ms - now + 45e3)); };
const trim = (m: Map<string, unknown>, max: number) => { if (m.size <= max) return; let k = m.size - Math.floor(max * 0.8); for (const key of m.keys()) { if (k-- <= 0) break; m.delete(key); } };
/* lo que se descarga en una pasada se reutiliza (varias alertas del mismo mercado y marco) */
export class Data {
  rows = new Map<string, { n: number; p: Promise<Row[]> }>(); bars = new Map<string, { n: number; p: Promise<Bar[]> }>(); src = new Map<string, string>(); memos = new Map<string, Map<string, unknown>>();
  constructor(readonly shared = false) { }
  raw(code: string, iv: string, lim: number, now: number): Promise<Row[]> {
    const k = code + "|" + iv, c = this.rows.get(k);
    if (c && c.n >= lim) return c.p.then(r => r.slice(-lim));
    if (this.shared) { const s = SH_ROWS.get(k); if (s && s.n >= lim && s.exp > now) { this.rows.set(k, s); return s.p.then(r => r.slice(-lim)); } }
    const p = dukaRows(code, iv, now, lim).catch(() => { if (this.shared) SH_ROWS.delete(k); return [] as Row[]; }); this.rows.set(k, { n: lim, p });
    if (this.shared) { SH_ROWS.set(k, { n: lim, p, exp: now + ttlOf(iv, now) }); trim(SH_ROWS, 4000); }
    return p;
  }
  lvs = new Map<string, Promise<Lv | null>>(); at = new Map<string, number>(); // hasta qué momento llegan los precios de cada mercado
  async fresh(sym: string, rows: Row[], base: number, now: number, ref: () => Promise<Row[]>, src: string): Promise<Row[]> {
    this.src.set(sym, src);
    try {
      if (!this.shared && rows.length && Fast.feedOf(sym) && base < 6048e5) { // el analizador mira cientos de mercados a la vez: ahí no
        let p = this.lvs.get(sym); if (!p) { p = ref().then(r => fastLevel(sym, r, now)).catch(() => null); this.lvs.set(sym, p); }
        const L = await p; if (L) { const day = L.F.fut && base === 864e5, last = rows[rows.length - 1][0], G = day ? rows : group(rows, base).map(b => [b.timestamp, b.open, b.high, b.low, b.close, b.volume]), out = Fast.complete(G, L.fast, L.lv, Math.max(L.end, last), now, L.F.cat, keyFn(base), day); this.at.set(sym, now); this.src.set(sym, (L.F.fut ? "Calculado con " : "") + L.label); return out; }
      }
    } catch (e) { console.error("al instante", sym, String(e)); }
    const end = rows.length ? Math.min(now, rows[rows.length - 1][0] + 6e4) : 0; if (end > (this.at.get(sym) || 0)) this.at.set(sym, end);
    return rows;
  }
  memo(sym: string) { let m = this.memos.get(sym); if (!m) { m = new Map(); this.memos.set(sym, m); } return m; }
  get(sym: string, tf: string, need: number): Promise<Bar[]> {
    const nb = need <= 300 ? 300 : need <= 800 ? 800 : 1500, k = sym + "|" + tf, c = this.bars.get(k);
    if (c && c.n >= nb) return c.p;
    const now = Date.now();
    if (this.shared) { const s = SH_BARS.get(k); if (s && s.n >= nb && s.exp > now) { this.bars.set(k, s); if (s.src) this.src.set(sym, s.src); return s.p; } }
    const p = this.load(sym, tf, nb).catch(() => [] as Bar[]); this.bars.set(k, { n: nb, p });
    if (this.shared) { const e = { n: nb, p, exp: now + 15e3, src: undefined as string | undefined }; SH_BARS.set(k, e); trim(SH_BARS, 2000); p.then(b => { e.src = this.src.get(sym); if (!b.length) SH_BARS.delete(k); }); }
    return p;
  }
  async load(sym: string, tf: string, need: number): Promise<Bar[]> {
    const ms = tfMs(tf); if (!ms) return [];
    const now = Date.now(), bs = binOf(sym);
    if (bs) {
      const base = BIN_NAT.has(tf) ? [ms, tf] as [number, string] : BIN_BASE.find(([b]) => ms % b === 0 && ms < 864e5); if (!base) return [];
      const lim = Math.min(1000, Math.ceil(need * ms / base[0]) + 2);
      for (const host of ["api.binance.com", "data-api.binance.vision"]) {
        try {
          const r = await fetch(`https://${host}/api/v3/klines?symbol=${bs}&interval=${base[1]}&limit=${lim}`); if (!r.ok) continue;
          const j = await r.json(); if (!Array.isArray(j)) continue;
          this.src.set(sym, "Binance"); return group(j.map((k: unknown[]) => [+(k[0] as number), +(k[1] as string), +(k[2] as string), +(k[3] as string), +(k[4] as string), +(k[5] as string)]), ms);
        } catch (_e) { /* el otro servidor */ }
      }
      return [];
    }
    const d = dukaOf(sym);
    if (d) {
      const nat = DUKA_NAT[tf], base = nat ? [ms, nat] as [number, string] : ms < 864e5 ? DUKA_BASE.find(([b]) => ms % b === 0) : undefined;
      if (base) {
        const lim = Math.min(1500, Math.ceil(need * ms / base[0]) + 5);
        let code = d.code, rows: Row[] = [];
        for (const c of [d.code, ...d.alt]) { rows = (await this.raw(c, base[1], lim, now)).slice(); if (rows.length) { code = c; break; } }
        if (rows.length) {
          /* Dukascopy solo da velas cerradas (la de 1 minuto, unos 20 s tarde): la que se está formando se completa con horas y minutos */
          let cover = rows[rows.length - 1][0] + base[0];
          if (now > cover && now - cover < 8 * 864e5) {
            if (base[0] >= 864e5) { const H = (await this.raw(code, "1HOUR", 180, now)).filter(r => r[0] >= cover); rows.push(...H); if (H.length) cover = H[H.length - 1][0] + 36e5; }
            if (base[0] > 6e4 && now - cover < 5 * 36e5) rows.push(...(await this.raw(code, "1MIN", 305, now)).filter(r => r[0] >= cover));
          }
          return group(await this.fresh(sym, rows, base[0], now, () => this.raw(code, "1MIN", 305, now), "Dukascopy"), ms);
        }
      }
    }
    const y = yahooSym(sym); if (!y) return [];
    const nat = Y_NAT[tf], yb = nat ? [ms, nat[0], nat[1]] as [number, string, string] : ms < 864e5 ? Y_BASE.find(([b]) => ms % b === 0) : undefined; if (!yb) return [];
    const yahoo = async (iv: string, range: string): Promise<Row[]> => {
    const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(y)}?interval=${iv}&range=${range}`, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!r.ok) { await r.body?.cancel(); return []; } const res = (await r.json())?.chart?.result?.[0]; if (!res) return [];
    const t = res.timestamp || [], q = res.indicators?.quote?.[0] || {}, rows: Row[] = [];
    for (let i = 0; i < t.length; i++) { const o = q.open?.[i], h = q.high?.[i], l = q.low?.[i], c = q.close?.[i]; if ([o, h, l, c].some(v => v == null || !isFinite(v))) continue; rows.push([t[i] * 1000, o, Math.max(h, o, c), Math.min(l, o, c), c, q.volume?.[i] || 0]); }
    return rows; };
    const rows = await yahoo(yb[1], yb[2]);
    /* Yahoo acaba con un punto con la hora exacta: se junta con su minuto */
    const ref = async () => { const a = yb[1] === "1m" ? rows : await yahoo("1m", "1d"), o: Row[] = []; for (const x of a) { const k = Math.floor(x[0] / 6e4) * 6e4, L = o[o.length - 1]; if (L && L[0] === k) { L[2] = Math.max(L[2], x[2]); L[3] = Math.min(L[3], x[3]); L[4] = x[4]; } else o.push([k, ...x.slice(1)]); } return o; };
    return group(await this.fresh(sym, rows.slice(-Math.ceil(need * ms / yb[0]) - 5), yb[0], now, ref, futOf(sym) ? "Yahoo (10 min de retraso)" : "Yahoo"), ms);
  }
  /* velas de 1 minuto recientes (para ver si el precio tocó un nivel entre dos comprobaciones) */
  async oneMin(sym: string): Promise<Bar[]> { return (await this.get(sym, "1m", 300)).slice(-30); }
}
async function loadFor(D: Data, sym: string, conds: Cond[], mainTf: string) {
  const need = new Map<string, number>(), add = (tf: string, n: number) => need.set(tf, Math.max(need.get(tf) || 0, n));
  add(mainTf, 60);
  for (const c of conds) { const tf = c.tf || mainTf, n = needOf(c); add(tf, n); for (const o of [c.a, c.b, c.b2]) { const h = htfOf(o, tf); if (h) add(h, n); } }
  const out = new Map<string, Bar[]>();
  await Promise.all([...need].map(async ([tf, n]) => { out.set(tf, await D.get(sym, tf, n)); }));
  return out;
}

/* ---------- condiciones: lo que llega de la app se comprueba antes de usarlo ---------- */
class Later extends Error { } // falta algo que no depende de la alerta (p. ej. no se pudo cargar indicadores.js): se intenta en la siguiente pasada
const PRICE_F = ["close", "open", "high", "low", "volume", "hl2", "hlc3", "ohlc4", "hlcc4"];
function operand(o: any, eng: Engine | null): Operand {
  if (!o || typeof o !== "object") throw new Error("falta un lado de la condición");
  const l = typeof o.l === "string" && o.l ? o.l.slice(0, 80) : undefined;
  if (o.k === "num") { const v = Number(o.v); if (!isFinite(v)) throw new Error("falta el valor"); return { k: "num", v, l }; }
  if (o.k === "price") return { k: "price", f: PRICE_F.includes(o.f) ? o.f : "close", l };
  if (o.k === "line") { const v = [o.t1, o.v1, o.t2, o.v2].map(Number); if (!v.every(isFinite)) throw new Error("línea no válida"); return { k: "line", t1: v[0], v1: v[1], t2: v[2], v2: v[3], l }; }
  if (o.k === "ind") {
    const n = String(o.n || "").slice(0, 24), p = String(o.p || "").slice(0, 24);
    if (Array.isArray(o.lp)) {
      const L = LEGACY[n]; if (!L) throw new Error("el indicador " + n + " no admite alertas");
      const lp = (o.lp.length ? o.lp : L.params).slice(0, 8).map(Number); if (!lp.every((v: number) => Number.isInteger(v) && v >= 1 && v <= 1000)) throw new Error("entradas no válidas en " + n);
      if (!L.keys(lp).some(k => k[0] === p)) throw new Error("línea no válida en " + n);
      return { k: "ind", n, lp, p, l, pr: !!o.pr };
    }
    if (!eng) throw new Later("indicadores sin cargar");
    const S = eng.SPECS[n]; if (!S || S.noScale) throw new Error("el indicador " + n + " no admite alertas");
    if (!(S.plots || []).some((q: any) => q.id === p)) throw new Error("línea no válida en " + n);
    return { k: "ind", n, i: inputs(S, o.i, eng, 0), p, l, pr: !!o.pr };
  }
  throw new Error("tipo de valor no válido");
}
/* entradas de un indicador: números dentro de sus límites, textos cortos, sí/no y, en «Fuente», la línea de otro indicador {n, i, p} */
export function inputs(S: any, raw: any, eng: Engine, depth: number): Record<string, unknown> {
  const i: Record<string, unknown> = {};
  if (raw && typeof raw === "object") for (const q of S.inputs || []) {
    if (!q.id || raw[q.id] == null) continue; let v = raw[q.id];
    if (typeof v === "number") { if (!isFinite(v)) continue; v = Math.max(q.min ?? -5000, Math.min(q.max ?? 5000, v)); if (q.t === "int") v = Math.round(v as number); }
    else if (typeof v === "string") { if (v.length > 40) continue; }
    else if (q.t === "src" && typeof v === "object" && !Array.isArray(v) && depth < 4) {
      const SN = eng.SPECS[String(v.n || "")]; if (!SN || SN.noScale || !(SN.plots || []).some((p: any) => p.id === String(v.p))) continue;
      v = { n: String(v.n), i: inputs(SN, v.i, eng, depth + 1), p: String(v.p) };
    } else if (typeof v !== "boolean") continue;
    i[q.id] = v;
  }
  if (i.__tf && !tfMs(String(i.__tf))) delete i.__tf;
  return i;
}
function cleanConds(x: unknown, eng: Engine | null): Cond[] {
  if (!Array.isArray(x) || !x.length || x.length > 5) throw new Error("hacen falta de 1 a 5 condiciones");
  return x.map((c: any) => {
    if (!c || typeof c !== "object" || !OPS.includes(c.op)) throw new Error("operador no válido");
    const tf = c.tf ? String(c.tf) : ""; if (tf && !tfMs(tf)) throw new Error("marco no válido: " + tf);
    const out: Cond = { op: c.op, a: operand(c.a, eng), b: operand(c.b, eng) }; if (tf) out.tf = tf;
    if (["enter", "exit", "inside", "outside"].includes(c.op)) out.b2 = operand(c.b2, eng);
    if (["mup", "mdn", "mupp", "mdnp"].includes(c.op)) { if (out.b!.k !== "num") throw new Error("falta la cantidad"); out.n = Math.max(1, Math.min(500, Math.round(+c.n || 1))); }
    return out;
  });
}
/* las alertas de antes (precio, línea y RSI) se comprueban con el mismo motor */
function condsOf(a: any, eng: Engine | null): Cond[] {
  if (a.kind === "pro") return cleanConds(a.conds, eng);
  const pr: Operand = { k: "price", f: "close" }, op = OPS.includes(a.cond) ? a.cond : "cross";
  if (a.kind === "ind") return [{ tf: a.tf || "15m", a: { k: "ind", n: "RSI", i: { len: +(a.p1?.len || 14) }, p: "rsi", l: "RSI " + (a.p1?.len || 14) }, op, b: { k: "num", v: +a.value } }];
  if (a.kind === "line" && a.p1 && a.p1.t1 && a.p1.t2) return [{ tf: "1m", a: pr, op, b: { k: "line", t1: +a.p1.t1, v1: +a.p1.v1, t2: +a.p1.t2, v2: +a.p1.v2, l: "tu línea" } }];
  return [{ tf: "1m", a: pr, op, b: { k: "num", v: +a.value } }];
}
const usesTk = (a: any) => a.kind === "ind" || (a.kind === "pro" && Array.isArray(a.conds) && a.conds.some((c: any) => [c?.a, c?.b, c?.b2].some((o: any) => o && o.k === "ind" && !Array.isArray(o.lp))));
export const symOk = (s: unknown) => typeof s === "string" && /^[A-Za-z0-9._!\/-]{1,24}$/.test(s);

/* ---------- avisos ---------- */
async function sendEmail(S: Record<string, string>, to: string, subject: string, text: string): Promise<string> {
  const key = S.email_key; if (!key) return "sin configurar"; if (!to) return "sin correo";
  const from = S.email_from || "Tickstride <avisos@tickstride.com>";
  try {
    if (key.startsWith("xkeysib-")) { // Brevo
      const m = from.match(/^(.*)<(.+)>$/), sender = m ? { name: m[1].trim().replace(/^"|"$/g, ""), email: m[2].trim() } : { email: from.trim() };
      const r = await fetch("https://api.brevo.com/v3/smtp/email", { method: "POST", headers: { "api-key": key, "content-type": "application/json", accept: "application/json" }, body: JSON.stringify({ sender, to: [{ email: to }], subject, textContent: text }) });
      return r.ok ? "ok" : "error " + r.status;
    }
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: "Bearer " + key, "content-type": "application/json" }, body: JSON.stringify({ from, to: [to], subject, text }) }); // Resend
    return r.ok ? "ok" : "error " + r.status;
  } catch (_e) { return "sin respuesta"; }
}
/* webhook: solo direcciones públicas (http o https, puertos normales), como TradingView */
const PRIV4 = [[0, 8], [10, 8], [100.64, 10], [127, 8], [169.254, 16], [172.16, 12], [192.0, 24], [192.168, 16], [198.18, 15], [224, 4], [240, 4]];
function privIp(ip: string): boolean {
  if (/^\d+\.\d+\.\d+\.\d+$/.test(ip)) {
    const n = ip.split(".").reduce((s, x) => s * 256 + (+x), 0);
    return PRIV4.some(([a, bits]) => { const p = String(a).split("."), base = [0, 1, 2, 3].reduce((s, k) => s * 256 + (+(p[k] || 0)), 0), mask = bits === 0 ? 0 : 2 ** 32 - 2 ** (32 - bits); return (n & mask) >>> 0 === (base & mask) >>> 0; });
  }
  const s = ip.toLowerCase().replace(/^\[|\]$/g, "");
  return s === "::" || s === "::1" || /^(fc|fd|fe8|fe9|fea|feb)/.test(s) || s.startsWith("::ffff:");
}
async function badUrl(u: string): Promise<string | null> {
  let x: URL; try { x = new URL(u); } catch (_e) { return "dirección no válida"; }
  if (!["https:", "http:"].includes(x.protocol)) return "solo http o https";
  if (x.username || x.password) return "sin usuario ni contraseña en la dirección";
  if (x.port && !["80", "443"].includes(x.port)) return "solo los puertos 80 y 443";
  const h = x.hostname.toLowerCase();
  if (!h.includes(".") || /(^|\.)(localhost|local|internal|lan|home|corp)$/.test(h) || privIp(h) || h.endsWith(".supabase.co") && h.startsWith("xsvezicjksfrklwjskfv")) return "dirección privada";
  try { for (const t of ["A", "AAAA"] as const) { const ips = await Deno.resolveDns(h, t).catch(() => [] as string[]); if (ips.some(privIp)) return "dirección privada"; } } catch (_e) { /* sin DNS: se intenta igual */ }
  return null;
}
async function sendHook(url: string, body: string): Promise<string> {
  const why = await badUrl(url); if (why) return why;
  let isJson = false; try { JSON.parse(body); isJson = true; } catch (_e) { /* texto */ }
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 5000);
  try {
    const r = await fetch(url, { method: "POST", redirect: "manual", signal: ac.signal, body, headers: { "content-type": isJson ? "application/json" : "text/plain; charset=utf-8", "user-agent": "Tickora-Alertas/1.0" } });
    try { await r.body?.cancel(); } catch (_e) { /* nada */ }
    return String(r.status);
  } catch (_e) { return "sin respuesta"; } finally { clearTimeout(tm); }
}

/* ---------- una alerta ---------- */
type Ctx = { sb: any; S: Record<string, string>; D: Data; eng: Engine | null; dry: boolean; out: unknown[]; hooks: Map<string, number>; mails: Map<string, string> };
export const autoDigits = (v: number) => { const x = Math.abs(v || 0); return x >= 1000 ? 2 : x >= 1 ? 4 : x >= 0.01 ? 5 : 8; };
/* decimales del precio: los del gráfico en que se creó (alertas de un mercado) o los del mercado (listas) */
const digitsOf = (a: any, sym: string, price: number) => {
  const k = dukaOf(sym), d = Number(a.p1?.d), mine = Number.isInteger(d) && d >= 0 && d <= 8;
  if (mine && !(Array.isArray(a.syms) && a.syms.length)) return d;
  return k && k.digits != null ? k.digits : k && /^[A-Z]{3}\/[A-Z]{3}$/.test(k.code) ? digitsFor(price, true) : mine && !binOf(sym) ? d : autoDigits(price);
};
const plain = (v: number | null | undefined, d: number) => v == null || !isFinite(v) ? "" : String(+v.toFixed(Math.min(10, d)));
async function one(a: any, X: Ctx) {
  const now = Date.now(), single = !(Array.isArray(a.syms) && a.syms.length), sb = X.sb;
  const syms: string[] = single ? [a.sym] : Array.from(new Set((a.syms as unknown[]).filter(symOk) as string[])).slice(0, MAX_LIST);
  const upd: Record<string, unknown> = { last_check: iso(now) };
  const event = async (sym: string, msg: string, price: number | null, info: Record<string, unknown>) => {
    if (X.dry) { X.out.push({ sym, msg, info }); return null; }
    const { data } = await sb.from("alert_events").insert({ user_id: a.user_id, alert_id: a.id, sym, msg: msg.slice(0, 1000), price, info }).select("id").single();
    return data ? data.id : null;
  };
  const save = async () => { if (X.dry) { X.out.push({ update: upd }); return; } await sb.from("alerts").update(upd).eq("id", a.id); };
  if (a.expires && Date.parse(a.expires) <= now) { // caducada
    upd.active = false; await event(a.sym, `Ha caducado la alerta «${a.name || a.sym}»`, null, { kind: "expired", toast: false }); await save(); return { checked: 0, fired: 0 };
  }
  let conds: Cond[];
  try { conds = condsOf(a, X.eng); }
  catch (e) {
    if (e instanceof Later) return { checked: 0, fired: 0 };
    upd.active = false; await event(a.sym, `No se puede comprobar la alerta «${a.name || a.sym}»: ${(e as Error).message}. La he parado.`, null, { kind: "error", toast: true }); await save(); return { checked: 0, fired: 0 };
  }
  const mainTf = a.tf && tfMs(a.tf) ? a.tf : conds[0].tf || "15m", ms = tfMs(mainTf), mode = a.freq === "close" ? "close" : "live";
  const st: Record<string, any> = a.state && typeof a.state === "object" ? { ...a.state } : {};
  const touchy = mode === "live" && conds.some(c => c.a.k === "price" && (c.a.f || "close") === "close" && (c.b?.k === "num" || c.b?.k === "line") && ["cross", "up", "down"].includes(c.op));
  let fired = 0, checked = 0, lastPrice: number | null = null;
  for (const sym of syms) {
    const s = { ...(st[sym] || {}) }; st[sym] = s;
    if (a.freq === "once" && s.d) continue;
    if (mode === "close") { const exp = keyFn(ms)(now) - ms; if ((s.c && exp <= s.c) || (s.z && now - s.z < 15 * 6e4)) continue; } // aún no ha cerrado otra vela
    if (mode === "live" && s.q && now - s.q > 30 * 6e4 && now - (s.r || 0) < 5 * 6e4) continue; // sin precios nuevos hace rato (mercado cerrado): se mira cada 5 min
    const data = await loadFor(X.D, sym, conds, mainTf), mb = data.get(mainTf) || [];
    if (!mb.length) { s.e = "sin datos"; continue; }
    /* precios más viejos que los de la pasada anterior (la fuente rápida ha fallado un momento): se espera, para no ver cruces que no han pasado */
    const at = X.D.at.get(sym) || 0; if (at) { if (s.at && at < s.at - 18e4) continue; s.at = at; }
    const L = mb[mb.length - 1]; lastPrice = L.close; s.r = now;
    if (mode === "live") {
      if (s.lt === L.timestamp && s.lc === L.close && s.lv === L.volume) { if (!s.q) s.q = now; continue; } // nada nuevo desde la última vez
      delete s.q;
    }
    let ci = mb.length - 1; while (ci >= 0 && mb[ci].timestamp + ms > now) ci--;
    if (mode === "close") {
      const ct = ci >= 0 ? mb[ci].timestamp : 0;
      if (!ct || (s.c && ct <= s.c)) { if (ct && now - (ct + ms) > 3 * 36e5) s.z = now; continue; } // aún no ha llegado la vela cerrada, o mercado cerrado
      delete s.z;
      if (s.c == null) { s.c = ct; s.p = L.close; continue; } // como TradingView: cuenta desde la primera vela que cierra después de crear la alerta
    }
    const m1 = touchy ? await X.D.oneMin(sym) : [], since = a.last_check ? Date.parse(a.last_check) - 6e4 : now - 12e4, rec = m1.filter(b => b.timestamp >= since);
    const touch = { prev: typeof s.p === "number" ? s.p : null, hi: rec.length ? Math.max(...rec.map(b => b.high)) : L.close, lo: rec.length ? Math.min(...rec.map(b => b.low)) : L.close };
    const r = evaluate(conds, a.logic === "any" ? "any" : "all", tf => data.get(tf), X.eng, { mode, now, tf: mainTf, touch, memo: X.D.memo(sym) });
    checked++;
    s.p = L.close; s.lt = L.timestamp; s.lc = L.close; s.lv = L.volume; delete s.e;
    const bar = mode === "close" ? mb[ci] : L; if (mode === "close") s.c = bar.timestamp;
    if (!r.ok) continue;
    const can = a.freq === "once" ? !s.d : a.freq === "bar" ? s.b !== bar.timestamp : a.freq === "close" ? true : now - (s.f || 0) >= 55e3;
    if (!can) continue;
    s.f = now; s.b = bar.timestamp; if (a.freq === "once") s.d = 1; fired++;
    await fire(a, X, sym, conds, r, bar, mainTf, data, now);
  }
  if (!single) for (const k of Object.keys(st)) if (!syms.includes(k)) delete st[k];
  upd.state = st; if (single) upd.last_price = lastPrice ?? a.last_price;
  if (fired) { upd.last_fired = iso(now); upd.fired = (a.fired || 0) + fired; }
  if (a.freq === "once" && syms.every(x => st[x] && st[x].d)) upd.active = false;
  await save();
  return { checked, fired };
}
async function fire(a: any, X: Ctx, sym: string, conds: Cond[], r: ReturnType<typeof evaluate>, bar: Bar, mainTf: string, data: Map<string, Bar[]>, now: number) {
  const N = a.notify && typeof a.notify === "object" ? a.notify : {}, dg = digitsOf(a, sym, bar.close);
  /* texto: el mercado, la condición y sus valores de ahora */
  const cv = r.items[0] && r.items[0].a, ct = conds.map(c => describe(c, dg)).join(a.logic === "any" ? " o " : " y ");
  const text = sym + ": " + ct + " · ahora " + (conds.length === 1 && cv != null && !priceLike(conds[0].a) && !(conds[0].a.k === "price") ? fmtEs(cv, 2) + " (precio " + fmtEs(bar.close, dg) + ")" : fmtEs(bar.close, dg));
  /* marcadores como TradingView: {{plot_0}}… son las líneas del primer indicador de la alerta */
  const io = conds.map(c => [c.a, c.b, c.b2]).flat().find(o => o && o.k === "ind") as Extract<Operand, { k: "ind" }> | undefined;
  let plots: [string, number | null][] = [];
  if (io) {
    const cc = conds.find(c => [c.a, c.b, c.b2].includes(io))!, tf = cc.tf || mainTf, memo = X.D.memo(sym);
    try {
      const names: [string, string][] = io.lp ? LEGACY[io.n].keys(io.lp) : (X.eng?.SPECS[io.n]?.plots || []).map((q: any) => [q.id, q.t]);
      plots = names.map(([id, t]) => { const e = evaluate([{ tf, a: { ...io, p: id }, op: "above", b: { k: "num", v: 0 } }], "all", x => data.get(x), X.eng, { mode: a.freq === "close" ? "close" : "live", now, tf, memo }); return [t, e.items[0].a]; });
    } catch (_e) { /* sin líneas */ }
  }
  const vars: Record<string, string> = { ticker: sym, exchange: X.D.src.get(sym) || "", interval: mainTf, open: plain(bar.open, dg), high: plain(bar.high, dg), low: plain(bar.low, dg), close: plain(bar.close, dg), volume: plain(bar.volume, 2), time: iso(bar.timestamp), timenow: iso(now) };
  /* el mensaje propio va a todos los avisos; si es JSON (para un bot), el webhook lo recibe tal cual y la app, la notificación y el correo llevan el texto normal */
  const custom = N.msg ? render(String(N.msg), vars, plots).slice(0, 4000) : "";
  let isJson = false; if (custom) { try { JSON.parse(custom); isJson = true; } catch (_e) { /* texto */ } }
  const msg = custom || text, appMsg = (custom && !isJson ? custom : text) + (a.note ? " · " + a.note : "");
  const info: Record<string, unknown> = { toast: N.toast !== false, sound: !!N.sound };
  const id = await (async () => { if (X.dry) { X.out.push({ sym, msg: appMsg, hookBody: N.webhook ? msg : undefined, info }); return null; }
    const { data: e } = await X.sb.from("alert_events").insert({ user_id: a.user_id, alert_id: a.id, sym, msg: appMsg.slice(0, 1000), price: bar.close, info }).select("id").single(); return e ? e.id : null; })();
  if (X.dry) return;
  const jobs: Promise<unknown>[] = [];
  if (N.push !== false && X.S.vapid_public && X.S.vapid_private) jobs.push((async () => {
    const { data: subs } = await X.sb.from("push_subs").select("endpoint,sub").eq("user_id", a.user_id); let n = 0;
    for (const s of subs || []) {
      try { await webpush.sendNotification(s.sub, JSON.stringify({ title: "Alerta · " + (a.name || sym), body: appMsg.slice(0, 240), url: "./#analizar" }), { TTL: 600 }); n++; }
      catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await X.sb.from("push_subs").delete().eq("endpoint", s.endpoint); }
    }
    info.push = n;
  })());
  if (N.email) jobs.push((async () => {
    if (!X.S.email_key) { info.email = "sin configurar"; return; }
    const { count } = await X.sb.from("alert_events").select("id", { count: "exact", head: true }).eq("user_id", a.user_id).gte("created_at", iso(now - 864e5)).eq("info->>email", "ok");
    if ((count || 0) >= 100) { info.email = "límite diario"; return; }
    let to = X.mails.get(a.user_id) ?? null; if (to == null) { const { data } = await X.sb.auth.admin.getUserById(a.user_id); to = String(data?.user?.email || ""); X.mails.set(a.user_id, to); }
    info.email = await sendEmail(X.S, to, "Alerta de Tickstride · " + (a.name || sym), appMsg + `\n\n${sym} · ${mainTf} · ${new Date(now).toUTCString()}\n\nRecibes este correo porque activaste «Correo» en esta alerta de Tickstride. Para dejar de recibirlo, quítalo en la alerta.`);
  })());
  if (N.webhook) jobs.push((async () => {
    const n = (X.hooks.get(a.user_id) || 0) + 1; X.hooks.set(a.user_id, n);
    info.webhook = n > 30 ? "límite por minuto" : await sendHook(String(N.webhook), msg);
  })());
  await Promise.all(jobs.map(j => j.catch(() => null)));
  if (id && (info.push != null || info.email || info.webhook)) await X.sb.from("alert_events").update({ info }).eq("id", id);
}

/* ---------- peticiones de la app ---------- */
const RL = new Map<string, number[]>();
export function limited(k: string, n: number, per: number) { const t = Date.now(), a = (RL.get(k) || []).filter(x => t - x < per); if (a.length >= n) return true; a.push(t); RL.set(k, a); if (RL.size > 5000) RL.clear(); return false; }
async function probe(p: any, eng: Engine | null) {
  const conds = cleanConds(p.conds, eng), tf = p.tf && tfMs(p.tf) ? String(p.tf) : conds[0].tf || "15m", D = new Data(), now = Date.now();
  const syms = (Array.isArray(p.syms) && p.syms.length ? p.syms : [p.sym]).filter(symOk).slice(0, 10) as string[], res = [];
  for (const sym of syms) {
    const data = await loadFor(D, sym, conds, tf), r = evaluate(conds, p.logic === "any" ? "any" : "all", x => data.get(x), eng, { mode: p.freq === "close" ? "close" : "live", now, tf, memo: D.memo(sym) });
    res.push({ sym, ok: r.ok, items: r.items, src: D.src.get(sym) || "", bars: (data.get(tf) || []).length, last: (data.get(tf) || []).at(-1) || null });
  }
  return res;
}
export async function secrets(sb: any): Promise<Record<string, string>> { const { data } = await sb.from("app_secrets").select("k,v"); return Object.fromEntries((data || []).map((x: any) => [x.k, x.v])); }

// deno-lint-ignore no-explicit-any
let webpush: any = null;
// deno-lint-ignore no-explicit-any
export type Deps = { createClient: (url: string, key: string, o: Record<string, unknown>) => any; webpush: any };
export async function handle(req: Request, deps: Deps): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  webpush = deps.webpush;
  const sb = deps.createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const S = await secrets(sb);
  let body: any = {}; try { body = await req.json(); } catch (_e) { /* vacío */ }
  const cron = !!S.cron && req.headers.get("x-cron") === S.cron, rev = S.ind_rev || IND_REV;
  const eng = async (need: boolean) => { if (!need) return null; try { return await engine(rev); } catch (e) { console.error("indicadores", String(e)); return null; } };
  if (!cron) { // la app, con la sesión del usuario
    const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = jwt ? await sb.auth.getUser(jwt) : { data: null as any }; const user = u?.user;
    if (!user) return json({ error: "Inicia sesión para usar las alertas" }, 401);
    try {
      if (body.probe) {
        if (limited("p" + user.id, 15, 6e4)) return json({ error: "Demasiadas comprobaciones seguidas. Espera un minuto." }, 429);
        return json({ res: await probe(body.probe, await eng(usesTk({ kind: "pro", conds: body.probe.conds }))) });
      }
      if (body.test === "webhook") {
        if (limited("w" + user.id, 5, 6e4)) return json({ error: "Demasiadas pruebas seguidas. Espera un minuto." }, 429);
        const sym = symOk(body.sym) ? body.sym : "EURUSD", D = new Data(), b = (await D.get(sym, "1m", 60)).at(-1), d = Number.isInteger(+body.d) ? +body.d : 5;
        const vars = { ticker: sym, exchange: D.src.get(sym) || "", interval: String(body.tf || "1m"), open: plain(b?.open, d), high: plain(b?.high, d), low: plain(b?.low, d), close: plain(b?.close, d), volume: plain(b?.volume, 2), time: iso(b?.timestamp || Date.now()), timenow: iso(Date.now()) };
        const msg = render(String(body.msg || "Prueba del webhook de Tickstride · {{ticker}} {{close}}").slice(0, 2000), vars, []);
        return json({ status: await sendHook(String(body.url || ""), msg), sent: msg });
      }
      if (body.test === "email") {
        if (limited("e" + user.id, 2, 6e4)) return json({ error: "Demasiadas pruebas seguidas. Espera un minuto." }, 429);
        return json({ status: await sendEmail(S, user.email || "", "Correo de prueba de Tickstride", "Así te llegarán las alertas que tengan activado «Correo».\n\nTickstride") });
      }
    } catch (e) { return json({ error: (e as Error).message }, 400); }
    return json({ error: "Petición no válida" }, 400);
  }
  /* pruebas internas (solo con el secreto del cron): comprobar, probar el webhook y repasar una alerta sin escribir nada */
  if (body.probe) { try { return json({ res: await probe(body.probe, await eng(usesTk({ kind: "pro", conds: body.probe.conds }))) }); } catch (e) { return json({ error: (e as Error).message }, 400); } }
  if (body.hook) return json({ status: await sendHook(String(body.hook.url || ""), String(body.hook.msg || "prueba")) });
  if (body.dry) {
    const a = body.dry, X: Ctx = { sb, S, D: new Data(), eng: await eng(usesTk(a)), dry: true, out: [], hooks: new Map(), mails: new Map() };
    try { const r = await one(a, X); return json({ ...r, out: X.out }); } catch (e) { return json({ error: (e as Error).message, out: X.out }, 400); }
  }
  /* la pasada de cada minuto */
  const t0 = Date.now();
  if (S.vapid_public && S.vapid_private) webpush.setVapidDetails("https://mrcss23fx.github.io/tickora/", S.vapid_public, S.vapid_private);
  const q = sb.from("alerts").select("*").eq("active", true);
  const { data: alerts, error } = body.only ? await q.eq("id", body.only) : await q.order("last_check", { ascending: true, nullsFirst: true }).limit(2000);
  if (error) return json({ error: error.message }, 500);
  const X: Ctx = { sb, S, D: new Data(), eng: await eng((alerts || []).some(usesTk)), dry: false, out: [], hooks: new Map(), mails: new Map() };
  let checked = 0, fired = 0, left = 0;
  for (const a of alerts || []) {
    if (Date.now() - t0 > BUDGET) { left++; continue; }
    try { const r = await one(a, X); checked += r.checked; fired += r.fired; } catch (e) { console.error("alerta", a.id, String(e)); }
  }
  return json({ alerts: (alerts || []).length, checked, fired, left, ms: Date.now() - t0, ind: X.eng ? ENG_REV.slice(0, 7) : null });
}
