// Tickora · el resultado («Real») de las noticias de EE. UU., leído del organismo que lo publica.
// Si algo no cuadra (no es la fecha, falta un mes, cambió la página…) devuelve null: mejor vacío que un número equivocado.
// Prueba: tests/real.test.js
export type Ev = { title: string; country: string; date: string; impact: string; forecast: string; previous: string; actual?: string };
type Rule = { src: "bls" | "dol" | "fed" | "pce" | "pib" | "censo"; get: (raw: any, d: Day) => string | null };
export type Day = { y: number; m: number; d: number };
const MES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/* el día de la noticia en Nueva York, que es el que usan los organismos */
export const nyDay = (iso: string): Day => { const [y, m, d] = new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/New_York" }).split("-").map(Number); return { y, m, d }; };
const p2 = (n: number) => String(n).padStart(2, "0"), longDay = (d: Day) => `${MES[d.m - 1]} ${d.d}, ${d.y}`;
const back = (d: Day, n: number) => { const t = d.y * 12 + d.m - 1 - n; return { y: Math.floor(t / 12), m: (t % 12) + 1 }; };
const pct = (n: number) => { const s = n.toFixed(1); return (s === "-0.0" ? "0.0" : s) + "%"; };
const text = (h: string) => String(h || "").replace(/<!\[CDATA\[|\]\]>/g, " ").replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;|&#160;/g, " ").replace(/&#8209;|&#8208;|&#8211;|&ndash;|[\u2010-\u2013\u2212]/g, "-").replace(/&#0?39;|&rsquo;|&#8217;|\u2019/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");

/* ---------- Oficina de Estadísticas Laborales (BLS) ---------- */
const at = (raw: any, id: string, w: { y: number; m: number }): number | null => {
  const s = (raw?.Results?.series || []).find((x: any) => x.seriesID === id), r = s && (s.data || []).find((x: any) => +x.year === w.y && x.period === "M" + p2(w.m));
  const n = r ? parseFloat(String(r.value).replace(/,/g, "")) : NaN; return isFinite(n) ? n : null;
};
/* n meses de diferencia, comparando con el mes que toca; lag: cuántos meses atrás queda el dato (casi siempre 1) */
const chg = (id: string, n: number): Rule => ({ src: "bls", get: (r, d) => { const a = at(r, id, back(d, 1)), b = at(r, id, back(d, 1 + n)); return a == null || !b ? null : pct((a / b - 1) * 100); } });
const BLS: Record<string, Rule> = {
  "CPI m/m": chg("CUSR0000SA0", 1), "CPI y/y": chg("CUUR0000SA0", 12), "Core CPI m/m": chg("CUSR0000SA0L1E", 1), "Core CPI y/y": chg("CUUR0000SA0L1E", 12),
  "PPI m/m": chg("WPSFD4", 1), "PPI y/y": chg("WPUFD4", 12), "Core PPI m/m": chg("WPSFD49104", 1), "Core PPI y/y": chg("WPUFD49104", 12),
  "Average Hourly Earnings m/m": chg("CES0500000003", 1), "Average Hourly Earnings y/y": chg("CES0500000003", 12),
  "Non-Farm Employment Change": { src: "bls", get: (r, d) => { const a = at(r, "CES0000000001", back(d, 1)), b = at(r, "CES0000000001", back(d, 2)); return a == null || b == null ? null : Math.round(a - b) + "K"; } },
  "Unemployment Rate": { src: "bls", get: (r, d) => { const a = at(r, "LNS14000000", back(d, 1)); return a == null ? null : pct(a); } },
  "JOLTS Job Openings": { src: "bls", get: (r, d) => { const a = at(r, "JTS000000000000000JOL", back(d, 2)); return a == null ? null : (a / 1000).toFixed(2) + "M"; } },
};
export const BLS_IDS = ["CUSR0000SA0", "CUUR0000SA0", "CUSR0000SA0L1E", "CUUR0000SA0L1E", "WPSFD4", "WPUFD4", "WPSFD49104", "WPUFD49104", "CES0500000003", "CES0000000001", "LNS14000000", "JTS000000000000000JOL"];

/* ---------- Censo: una sola lista con lo último de cada informe ---------- */
const item = (xml: string, title: string, d: Day): string | null => {
  for (const m of String(xml || "").matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    if (text((m[1].match(/<title>([\s\S]*?)<\/title>/) || [])[1]).trim() !== title) continue;
    const pub = new Date(text((m[1].match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1]).trim()); if (isNaN(+pub)) return null;
    const p = nyDay(pub.toISOString()); if (p.y !== d.y || p.m !== d.m || p.d !== d.d) return null; // aún es el informe anterior
    return text((m[1].match(/<description>([\s\S]*?)<\/description>/) || [])[1]);
  }
  return null;
};
const censo = (title: string, f: (t: string) => string | null): Rule => ({ src: "censo", get: (x, d) => { const t = item(x, title, d); return t ? f(t) : null; } });
const first = (t: string) => { const m = t.match(/[A-Z][a-z]+ \d{4}: ([+-]?\d+\.\d)[^\d%]{0,3}% Change/); return m ? pct(+m[1]) : null; };
const rate = (t: string, w: string) => { const m = t.match(new RegExp(w + "[^.]*? annual rate of ([\\d,]+)")); return m ? +m[1].replace(/,/g, "") : null; };
const homes = (n: number | null) => n == null || n < 1e5 ? null : n >= 1e6 ? (n / 1e6).toFixed(2) + "M" : Math.round(n / 1e3) + "K";

/* ---------- Reserva Federal, Trabajo (paro semanal) y Comercio (PIB y PCE): sale en su comunicado ---------- */
const frac = (s: string) => { const m = s.match(/^(?:(\d+)-)?(\d)\/(\d)$/); return m ? +(m[1] || 0) + +m[2] / +m[3] : /^\d+$/.test(s) ? +s : NaN; };
const has = (raw: string, d: Day) => { const t = text(raw); return t.includes(longDay(d)) || t.includes(`${MES[d.m - 1]} ${p2(d.d)}, ${d.y}`) ? t : null; }; // la Fed escribe «December 09»
const word = (t: string, re: RegExp) => { const m = t.match(re); return m ? pct((/^(decreas|declin|fell|down)/i.test(m[1]) ? -1 : 1) * +m[2]) : null; };
const pce = (re: RegExp, zero: RegExp): Rule => ({ src: "pce", get: (r, d) => { const t = has(r, d); return t ? word(t, re) || (zero.test(t) ? "0.0%" : null) : null; } });
const UD = "(increased|decreased|declined)", NC = "(?:was unchanged|was virtually unchanged|remained unchanged)";
const pib: Rule = { src: "pib", get: (r, d) => { const t = has(r, d); if (!t || !t.includes("Current release: " + longDay(d))) return null; return word(t, new RegExp(`Real gross domestic product \\(GDP\\) ${UD} at an annual rate of (\\d+\\.\\d) percent`)); } };

export const RULES: Record<string, Rule> = {
  ...BLS,
  "Unemployment Claims": { src: "dol", get: (r, d) => { const t = has(r, d), m = t && t.match(/advance figure for seasonally adjusted initial claims was ([\d,]+)/); return m ? Math.round(+m[1].replace(/,/g, "") / 1000) + "K" : null; } },
  "Federal Funds Rate": { src: "fed", get: (r, d) => { const t = has(r, d), m = t && t.match(/target range for the federal funds rate[^.]*? (?:at|to) ([\d\/-]+) to ([\d\/-]+) percent/); const n = m ? frac(m[2]) : NaN; return isFinite(n) ? n.toFixed(2) + "%" : null; } },
  "Advance GDP q/q": pib, "Prelim GDP q/q": pib, "Final GDP q/q": pib,
  "Core PCE Price Index m/m": pce(new RegExp(`Excluding food and energy, the PCE price index(?: for [A-Z][a-z]+)? ${UD} (\\d+\\.\\d) percent`), new RegExp(`Excluding food and energy, the PCE price index(?: for [A-Z][a-z]+)? ${NC}`)),
  "PCE Price Index m/m": pce(new RegExp(`From the preceding month, the PCE price index(?: for [A-Z][a-z]+)? ${UD} (\\d+\\.\\d) percent`), new RegExp(`From the preceding month, the PCE price index(?: for [A-Z][a-z]+)? ${NC}`)),
  "Personal Income m/m": pce(new RegExp(`Personal income ${UD} \\$[\\d.,]+ (?:billion|trillion) \\((-?\\d+\\.\\d) percent`), new RegExp(`Personal income ${NC}`)),
  "Personal Spending m/m": pce(new RegExp(`ersonal consumption expenditures \\(PCE\\) ${UD} \\$[\\d.,]+ (?:billion|trillion) \\((\\d+\\.\\d) percent`), new RegExp(`ersonal consumption expenditures \\(PCE\\) ${NC}`)),
  "Retail Sales m/m": censo("Advance Monthly Sales for Retail and Food Services", first),
  "Durable Goods Orders m/m": censo("Advance Monthly Manufacturers' Shipments, Inventories, and Orders", first),
  "New Home Sales": censo("New Home Sales", t => homes(rate(t, "single-family houses"))),
  "Housing Starts": censo("New Residential Construction", t => homes(rate(t, "housing starts"))),
  "Trade Balance": censo("U.S. International Trade in Goods and Services", t => { const m = t.match(/trade deficit in goods and services (?:increased|decreased) to \$([\d.]+) billion/); return m ? "-" + (+m[1]).toFixed(1) + "B" : null; }),
};

/* de dónde se lee cada cosa ese día */
export function where(src: Rule["src"], d: Day, blsKey?: string): { url: string; init?: RequestInit; json?: boolean; pdf?: boolean } {
  const k = `${d.y}${p2(d.m)}${p2(d.d)}`, pm = back(d, 1);
  if (src === "bls") return { url: `https://api.bls.gov/publicAPI/${blsKey ? "v2" : "v1"}/timeseries/data/`, json: true, init: { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seriesid: BLS_IDS, startyear: String(d.y - 2), endyear: String(d.y), ...(blsKey ? { registrationkey: blsKey } : {}) }) } };
  if (src === "dol") return { url: `https://oui.doleta.gov/press/${d.y}/${p2(d.m)}${p2(d.d)}${String(d.y).slice(2)}.pdf`, pdf: true };
  if (src === "fed") return { url: `https://www.federalreserve.gov/newsevents/pressreleases/monetary${k}a.htm` };
  if (src === "pce") return { url: `https://www.bea.gov/news/${d.y}/personal-income-and-outlays-${MES[pm.m - 1].toLowerCase()}-${pm.y}` };
  if (src === "pib") return { url: "https://www.bea.gov/news/glance" };
  return { url: "https://www.census.gov/economic-indicators/indicator.xml" };
}

export type Store = { read: (ids: string[]) => Promise<Record<string, string>>; save: (rows: { id: string; val: string }[]) => Promise<void>; claim: (id: string, everyMs: number) => Promise<boolean> };
export const evId = (e: Ev) => new Date(e.date).toISOString().slice(0, 16) + "|" + e.country + "|" + e.title;
/* cada cuánto se vuelve a preguntar: seguido al salir la noticia y cada vez menos. BLS deja 25 preguntas al día */
export const every = (src: string, age: number) => (age < 30 * 6e4 ? (src === "bls" ? 5 : 2) : age < 6 * 36e5 ? (src === "bls" ? 60 : 20) : 360) * 6e4;

/* pone «actual» en las noticias que ya han salido */
export async function addReal(events: Ev[], store: Store, opt: { now?: number; fetch?: typeof fetch; blsKey?: string; pdf?: (b: ArrayBuffer) => Promise<string>; log?: (s: string) => void } = {}): Promise<Ev[]> {
  const now = opt.now ?? Date.now(), get = opt.fetch || fetch, log = opt.log || (() => {});
  const due = events.filter(e => e.country === "USD" && !e.actual && Object.hasOwn(RULES, e.title) && Date.parse(e.date) <= now && now - Date.parse(e.date) < 40 * 864e5);
  if (!due.length) return events;
  const val = await store.read(due.map(evId)), jobs = new Map<string, Ev[]>();
  for (const e of due) if (!val[evId(e)]) { const d = nyDay(e.date), k = RULES[e.title].src + "|" + `${d.y}-${p2(d.m)}-${p2(d.d)}`; jobs.set(k, (jobs.get(k) || []).concat(e)); }
  const neu: { id: string; val: string }[] = [], shared = new Map<string, Promise<any>>();
  await Promise.all([...jobs].map(async ([k, list]) => {
    try {
      const src = RULES[list[0].title].src, d = nyDay(list[0].date), w = where(src, d, opt.blsKey), key = w.url;
      if (!shared.has(key)) shared.set(key, (async () => {
        const age = now - Math.max(...due.filter(e => RULES[e.title].src === src && !val[evId(e)]).map(e => Date.parse(e.date)));
        if (!await store.claim("try|" + (src === "bls" || src === "censo" || src === "pib" ? src : k), every(src, age))) return null;
        const r = await get(w.url, { ...w.init, headers: { "User-Agent": "Tickora/1.0 (calendario)", ...(w.init?.headers || {}) }, signal: AbortSignal.timeout(6000) });
        if (!r.ok) { log(`${src} ${r.status}`); await r.body?.cancel(); return null; }
        return w.json ? await r.json() : w.pdf ? (opt.pdf ? await opt.pdf(await r.arrayBuffer()) : null) : await r.text();
      })());
      const raw = await shared.get(key); if (!raw) return;
      for (const e of list) { const v = RULES[e.title].get(raw, d); if (v) { val[evId(e)] = v; neu.push({ id: evId(e), val: v }); } else log(`${src}: sin dato para ${e.title}`); }
    } catch (x) { log(k + " " + String(x)); }
  }));
  if (neu.length) await store.save(neu);
  return events.map(e => val[evId(e)] && !e.actual ? { ...e, actual: val[evId(e)] } : e);
}
