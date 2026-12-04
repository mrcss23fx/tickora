// Analizador de mercados de Tickora (5-dic-2026), como el de TradingView Ultimate y algo más.
// La app manda una lista de mercados (hasta 50 por petición), un marco, las columnas y los filtros; aquí se cargan las velas
// (Dukascopy, Binance o Yahoo, con caché entre peticiones para no pedir lo mismo dos veces) y se calcula cada columna con el
// mismo motor que las alertas: los indicadores de indicadores.js (de una versión fija del repositorio, la de «ind_rev») y los
// 7 de KLineChart. Solo vuelven los valores de la última vela (o de la última cerrada), no las velas: la respuesta es pequeña.
// Además de lo de las alertas: cambio, hueco, volatilidad, volumen relativo, rendimiento (1 semana… 1 año, desde enero),
// máximo y mínimo de 52 semanas, niveles de los perfiles (POC, zona de valor, rango inicial) y los patrones automáticos.
// Se publica con index.ts, que importa este archivo del repositorio en una versión fija (como las alertas).
import { Data, engine, secrets, limited, inputs, symOk, autoDigits, IND_REV, CORS } from "../alertas/nucleo.ts";
import { evaluate, tfMs, needOf, htfOf, OPS, FIELDS, virtualPlots, type Bar, type Cond, type Engine, type Operand } from "../alertas/motor.ts";
import { LEGACY } from "../alertas/legacy.ts";
import { dukaOf, digitsFor } from "../alertas/mercados.ts";

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const MAX_SYMS = 50, MAX_COLS = 40, MAX_FILT = 10, BUDGET = 25e3, POOL = 8;
const PRICE_F = ["close", "open", "high", "low", "volume", "hl2", "hlc3", "ohlc4", "hlcc4"];
const ok = (v: unknown): v is number => typeof v === "number" && isFinite(v);
const rnd = (v: unknown) => ok(v) ? +v.toPrecision(10) : null;

/* patrones automáticos: dirección de cada tipo (la misma tabla que indicadores.js) */
const PDIR: Record<string, string> = { dt: "bear", db: "bull", tt: "bear", tb: "bull", hs: "bear", ihs: "bull", at: "bull", dtr: "bear", str: "neu", rw: "bear", fw: "bull",
  cu: "neu", cd: "neu", rect: "neu", brd: "neu", bf: "bull", bef: "bear", bp: "bull", bep: "bear", ewu: "bull", ewd: "bear" };
type Pat = { i: Record<string, unknown>; pv: string; ps: string; pn: number };
type Col = { tf: string; a?: Operand; pat?: Pat };
type Filt = Cond & { pat?: Pat };

/* ---------- lo que llega de la app se comprueba antes de usarlo ---------- */
function operand(o: any, eng: Engine): Operand {
  if (!o || typeof o !== "object") throw new Error("falta un dato");
  if (o.k === "num") { const v = Number(o.v); if (!ok(v)) throw new Error("falta el valor"); return { k: "num", v }; }
  if (o.k === "price") return { k: "price", f: PRICE_F.includes(o.f) ? o.f : "close" };
  if (o.k === "fld") { if (!FIELDS.includes(String(o.f))) throw new Error("dato no válido: " + o.f); return { k: "fld", f: String(o.f) }; }
  if (o.k === "ind") {
    const n = String(o.n || "").slice(0, 24), p = String(o.p || "").slice(0, 24);
    if (Array.isArray(o.lp)) {
      const L = LEGACY[n]; if (!L) throw new Error("indicador desconocido: " + n);
      const lp = (o.lp.length ? o.lp : L.params).slice(0, 8).map(Number); if (!lp.every((v: number) => Number.isInteger(v) && v >= 1 && v <= 1000)) throw new Error("entradas no válidas en " + n);
      if (!L.keys(lp).some(k => k[0] === p)) throw new Error("línea no válida en " + n);
      return { k: "ind", n, lp, p };
    }
    const S = eng.SPECS[n]; if (!S) throw new Error("indicador desconocido: " + n);
    const real = (S.plots || []).some((q: any) => q.id === p), virt = (virtualPlots(n) || []).includes(p);
    if (!real && !virt) throw new Error("línea no válida en " + n);
    return { k: "ind", n, i: inputs(S, o.i, eng, 0), p };
  }
  throw new Error("dato no válido");
}
const tfOf = (x: unknown, def: string) => x && tfMs(String(x)) ? String(x) : def;
function pat(x: any, eng: Engine): Pat {
  const S = eng.SPECS.AUTOPAT; if (!S) throw new Error("patrones no disponibles");
  const pv = String(x?.pv || "any"), ps = String(x?.ps || "any");
  return { i: inputs(S, x?.i, eng, 0), pv: pv === "any" || pv === "bull" || pv === "bear" || pv === "neu" || PDIR[pv] ? pv : "any", ps: ps === "f" || ps === "b" ? ps : "any", pn: Math.max(0, Math.min(200, Math.round(+x?.pn || 0))) };
}
function cleanCols(x: unknown, eng: Engine, tf: string): Col[] {
  if (!Array.isArray(x) || x.length > MAX_COLS) throw new Error("columnas no válidas");
  return x.map((c: any) => c && c.pat ? { tf: tfOf(c.tf, tf), pat: pat(c.pat, eng) } : { tf: tfOf(c?.tf, tf), a: operand(c?.a, eng) });
}
function cleanFilt(x: unknown, eng: Engine, tf: string): Filt[] {
  if (x == null) return [];
  if (!Array.isArray(x) || x.length > MAX_FILT) throw new Error("filtros no válidos");
  return x.map((c: any) => {
    if (!c || typeof c !== "object") throw new Error("filtro no válido");
    if (c.op === "pat") return { tf: tfOf(c.tf, tf), op: "pat", a: { k: "num", v: 0 }, pat: pat(c.pat, eng) };
    if (!OPS.includes(c.op)) throw new Error("operador no válido");
    const out: Filt = { tf: tfOf(c.tf, tf), op: c.op, a: operand(c.a, eng), b: operand(c.b, eng) };
    if (["enter", "exit", "inside", "outside"].includes(c.op)) out.b2 = operand(c.b2, eng);
    if (["mup", "mdn", "mupp", "mdnp"].includes(c.op)) { if (out.b!.k !== "num") throw new Error("falta la cantidad"); out.n = Math.max(1, Math.min(500, Math.round(+c.n || 1))); }
    return out;
  });
}

/* ---------- patrones: el más reciente que encaja (tipo, formándose o roto, y hace cuántas velas) ---------- */
function patterns(B: Bar[], q: Pat, eng: Engine, mode: string, now: number, tf: string) {
  let n = B.length; const ms = tfMs(tf); if (mode === "close") while (n > 0 && B[n - 1].timestamp + ms > now) n--;
  if (n < 30) return [];
  const S = eng.SPECS.AUTOPAT, I = { ...eng.inputsOf(S, { i: q.i }), last: false, forming: true };
  let R: any = {}; try { R = S.calc(n === B.length ? B : B.slice(0, n), I, { tf }) || {}; } catch (_e) { return []; }
  return ((R.$pat || []) as any[]).map(p => { const brk = +p.brk > 0 ? +p.brk : -1; return { t: String(p.t), d: PDIR[p.t] || "neu", s: brk > 0 || p.ew ? "b" : "f", a: (n - 1) - (brk > 0 ? brk : +p.end) }; }) // el impulso de Elliott cuenta como terminado
    .filter(p => p.a >= 0 && (q.pv === "any" || q.pv === p.d || q.pv === p.t) && (q.ps === "any" || q.ps === p.s) && (!q.pn || p.a <= q.pn))
    .sort((x, y) => x.a - y.a);
}

/* ---------- un mercado ---------- */
async function one(D: Data, sym: string, tf: string, cols: Col[], filt: Filt[], logic: string, mode: string, eng: Engine, now: number) {
  const need = new Map<string, number>(), add = (t: string, n: number) => need.set(t, Math.max(need.get(t) || 0, n)), z: Operand = { k: "num", v: 0 };
  add(tf, 60);
  const look = (c: Cond) => { const n = needOf(c), t = c.tf || tf; add(t, n); for (const o of [c.a, c.b, c.b2]) { const h = htfOf(o, t); if (h) add(h, n); } };
  for (const c of cols) { if (c.pat) add(c.tf, 500); else look({ tf: c.tf, a: c.a!, op: "above", b: z }); }
  for (const c of filt) { if (c.pat) add(c.tf || tf, 500); else look(c); }
  const data = new Map<string, Bar[]>();
  await Promise.all([...need].map(async ([t, n]) => { data.set(t, await D.get(sym, t, n)); }));
  const main = data.get(tf) || [];
  if (!main.length) return { s: sym, e: "Sin datos" };
  const memo = D.memo(sym), get = (t: string) => data.get(t);
  const patMemo = new Map<string, ReturnType<typeof patterns>>();
  const pats = (q: Pat, t: string) => { const k = t + "|" + JSON.stringify(q); let r = patMemo.get(k); if (!r) { r = patterns(data.get(t) || [], q, eng, mode, now, t); patMemo.set(k, r); } return r; };
  const v = cols.map(c => {
    if (c.pat) { const p = pats(c.pat, c.tf)[0]; return p ? [p.t, p.s, p.a] : null; }
    return rnd(evaluate([{ tf: c.tf, a: c.a!, op: "above", b: z }], "all", get, eng, { mode, now, tf: c.tf, memo }).items[0].a);
  });
  const f = filt.map(c => c.pat ? pats(c.pat, c.tf || tf).length > 0 : evaluate([c], "all", get, eng, { mode, now, tf, memo }).items[0].ok);
  const okAll = !filt.length || (logic === "any" ? f.some(Boolean) : f.every(Boolean));
  const ms = tfMs(tf); let i = main.length - 1; if (mode === "close") while (i > 0 && main[i].timestamp + ms > now) i--;
  const last = main[main.length - 1], k = dukaOf(sym);
  const d = k && k.digits != null ? k.digits : k && /^[A-Z]{3}\/[A-Z]{3}$/.test(k.code) ? digitsFor(last.close, true) : autoDigits(last.close);
  return { s: sym, ok: okAll, v, f, src: D.src.get(sym) || "", t: main[i].timestamp, d };
}

/* ---------- petición ---------- */
const USERS = new Map<string, { id: string; exp: number }>();
let SEC: { t: number; v: Record<string, string> } | null = null;
// deno-lint-ignore no-explicit-any
export type Deps = { createClient: (url: string, key: string, o: Record<string, unknown>) => any };
export async function handle(req: Request, deps: Deps): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const t0 = Date.now();
  const sb = deps.createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  if (!SEC || t0 - SEC.t > 6e4) SEC = { t: t0, v: await secrets(sb) };
  const S = SEC.v;
  let body: any = {}; try { body = await req.json(); } catch (_e) { /* vacío */ }
  const cron = !!S.cron && req.headers.get("x-cron") === S.cron; // pruebas internas
  let uid = "cron";
  if (!cron) {
    const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const c = USERS.get(jwt);
    if (c && c.exp > t0) uid = c.id;
    else {
      const { data: u } = jwt ? await sb.auth.getUser(jwt) : { data: null as any }; const user = u?.user;
      if (!user) return json({ error: "Inicia sesión para usar el analizador" }, 401);
      uid = user.id; USERS.set(jwt, { id: uid, exp: t0 + 6e4 }); if (USERS.size > 2000) USERS.clear();
    }
    if (limited("s" + uid, 40, 6e4)) return json({ error: "Demasiadas peticiones seguidas. Espera un minuto." }, 429);
  }
  const q = body.scan; if (!q || typeof q !== "object") return json({ error: "Petición no válida" }, 400);
  let eng: Engine;
  try { eng = await engine(S.ind_rev || IND_REV); } catch (_e) { return json({ error: "No se pudieron cargar los indicadores. Prueba en un momento." }, 503); }
  let tf: string, cols: Col[], filt: Filt[], syms: string[];
  try {
    tf = tfOf(q.tf, ""); if (!tf) throw new Error("marco no válido");
    syms = Array.from(new Set((Array.isArray(q.syms) ? q.syms : []).filter(symOk) as string[])).slice(0, MAX_SYMS);
    if (!syms.length) throw new Error("faltan los mercados");
    cols = cleanCols(q.cols || [], eng, tf); filt = cleanFilt(q.filt, eng, tf);
  } catch (e) { return json({ error: (e as Error).message }, 400); }
  const logic = q.logic === "any" ? "any" : "all", mode = q.mode === "close" ? "close" : "live", D = new Data(true), now = Date.now();
  const res: unknown[] = [], left: string[] = [];
  let k = 0;
  await Promise.all(Array.from({ length: Math.min(POOL, syms.length) }, async () => {
    while (k < syms.length) {
      const sym = syms[k++];
      if (Date.now() - t0 > BUDGET) { left.push(sym); continue; }
      try { res.push(await one(D, sym, tf, cols, filt, logic, mode, eng, now)); }
      catch (e) { res.push({ s: sym, e: String((e as Error).message || e).slice(0, 120) }); }
    }
  }));
  return json({ res, left, ms: Date.now() - t0, ind: (S.ind_rev || IND_REV).slice(0, 7) });
}
