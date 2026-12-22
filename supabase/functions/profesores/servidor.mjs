// Tickora · los profesores en el servidor (22-dic-2026). Etapa 1: leer y decidir. No guarda, no envía y no está publicado.
// Prepara los datos de UNA persona igual que los ve ella en la app (mismo plan por cuenta, misma hora local, todas sus operaciones)
// y se los pasa al cerebro (profesores-motor.js). Si algo no se puede cargar, no se dice nada: mejor callar que decir un dato malo.
import "../../../mejorar-motor.js";
import "../../../reglas.js";
import "../../../profesores-voz.js";
import "../../../profesores-motor.js";
const R = globalThis.TkRules, P = globalThis.TkProfes;

export const LEGAL_VERSION = "2026-10-30"; // la misma que index.html (hay un test)
export const DEFAULT_PLAN = { riskPct: 0.5, maxTrades: 3, dayLimitR: 2, start: "15:30", end: "17:30" };
const COLS = "id,user_id,account,symbol,side,volume,open_time,close_time,open_price,sl,tp,sl_moved,r,status,risk_pct,review";

/* el plan que vale hoy, y el de cada cuenta (como effectivePlan y planWith de index.html) */
export function effPlan(d, today) { d = d || {}; const p = Object.assign({}, DEFAULT_PLAN, d.current || {}); if (d.pending && d.pendingFrom && d.pendingFrom <= today) Object.assign(p, d.pending); return p; }
export function planWith(base, a) {
  const p = Object.assign({}, base); if (!a) return p;
  const n = v => { const x = parseFloat(String(v ?? "").replace(",", ".")); return isFinite(x) && x > 0 ? x : null; }, rp = n(a.risk), mt = n(a.maxTradesDay), dd = n(a.dailyDD);
  if (rp) p.riskPct = rp; if (mt) p.maxTrades = mt; if (dd) { const r = a.dailyU === "R" ? dd : dd / p.riskPct; if (r < p.dayLimitR) p.dayLimitR = r; }
  return p;
}
/* días que llegó mal: descanso bajo o nota por debajo de 45 (como «Mejorar») */
const tiredOf = docs => docs.filter(x => x.col === "mente" && /^d\d{4}-\d\d-\d\d$/.test(x.id)).filter(({ data: m }) => m && ["r", "c", "f"].every(k => m[k] >= 1) && (m.r <= 2 || Math.round(((m.r + m.c + m.f) / 3 - 1) / 4 * 100) < 45)).map(x => x.id.slice(1));

/* de las filas de la base de datos a lo que entiende el cerebro */
export function toCtx({ user, docs, trades, complete, consents, channel, now }) {
  const D = (c, i) => (docs.find(x => x.col === c && x.id === i) || {}).data || {}, G = D("guardian", "cfg"), tz = G.tz || "Europe/Madrid", pr = D("profes", "cfg");
  const base = effPlan(D("v1", "plan"), R.parts(now, tz).day), accts = docs.filter(x => x.col === "acct").map(x => Object.assign({ id: x.id }, x.data)).sort((a, b) => (a.created || 0) - (b.created || 0)), plans = new Map();
  const planOf = t => { const k = String((t && t.account) || ""); if (!plans.has(k)) plans.set(k, planWith(base, k ? accts.find(a => String(a.number || "") === k) : null)); return plans.get(k); };
  const last = (consents || []).filter(c => c.kind === "health" && c.version === LEGAL_VERSION).pop();
  return { user, trades, complete, now, tz, planOf, accts, channel, gap: +((G.cfg || {}).revengeMin) || R.DEF.revengeMin, tired: channel !== "whatsapp" && last && last.granted ? tiredOf(docs) : [], mejorar: D("mejorar", "ahora"), strats: docs.filter(x => x.col === "strat").length, cfg: pr, log: D("profes", "log").sent || [] };
}

/* todas las filas, por páginas: la base de datos entrega como mucho unas 1.000 cada vez */
async function all(q) {
  const out = [];
  for (;;) {
    const { data, error, count } = await q().range(out.length, out.length + 999);
    if (error || !data) return { data: out, ok: false }; out.push(...data);
    if (!data.length || (count != null ? out.length >= count : data.length < 1000)) return { data: out, ok: count == null || out.length >= count };
  }
}
export async function load(sb, user, now, channel) {
  /* por WhatsApp ni siquiera se leen los datos de descanso y ánimo */
  const cols = ["v1", "guardian", "acct", "mejorar", "profes", "strat"].concat(channel === "whatsapp" ? [] : ["mente"]);
  const [d, t, c] = await Promise.all([
    all(() => sb.from("docs").select("col,id,data", { count: "exact" }).eq("user_id", user).in("col", cols).order("col").order("id")),
    all(() => sb.from("trades").select(COLS, { count: "exact" }).eq("user_id", user).order("open_time", { ascending: false }).order("id")),
    sb.from("consents").select("kind,version,granted,created_at").eq("user_id", user).order("created_at"),
  ]);
  return toCtx({ user, docs: d.data, trades: t.data, complete: d.ok && t.ok && !c.error, consents: c.data, channel, now });
}
/* qué le diría un profesor a esta persona ahora mismo: { msg, why } */
export async function mirar(sb, user, now, channel) { return P.decide(await load(sb, user, now || Date.now(), channel || "tickora")); }
