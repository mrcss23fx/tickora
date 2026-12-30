// Tickora · calendario económico de la semana (y la siguiente si está publicada).
// Lee el calendario semanal público en JSON y lo devuelve limpio, con caché de 20 minutos.
// El resultado («Real») de las de EE. UU. lo añade real.ts desde los organismos oficiales y se guarda en public.news_real.
import { createClient } from "npm:@supabase/supabase-js@2";
import { extractText, getDocumentProxy } from "npm:unpdf@1";
import { addReal, type Ev, type Store } from "./real.ts";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};
const FEEDS = [
  "https://nfs.faireconomy.media/ff_calendar_thisweek.json",
  "https://nfs.faireconomy.media/ff_calendar_nextweek.json",
];
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const store: Store = {
  read: async (ids) => { const { data, error } = await sb.from("news_real").select("id,val").in("id", ids); if (error) throw error; return Object.fromEntries((data || []).map((r) => [r.id, r.val])); },
  save: async (rows) => { await sb.from("news_real").upsert(rows.map((r) => ({ ...r, at: new Date().toISOString() }))); },
  // solo uno de los que preguntan a la vez se lleva el turno
  claim: async (id, ms) => {
    const at = new Date().toISOString();
    const { data } = await sb.from("news_real").update({ at }).eq("id", id).lt("at", new Date(Date.now() - ms).toISOString()).select("id");
    if (data && data.length) return true;
    const { data: ins } = await sb.from("news_real").upsert({ id, at }, { onConflict: "id", ignoreDuplicates: true }).select("id");
    return !!(ins && ins.length);
  },
};
const pdf = async (b: ArrayBuffer) => (await extractText(await getDocumentProxy(new Uint8Array(b)), { mergePages: true })).text; // el paro semanal sale en PDF
let blsKey: string | undefined, keyRead = false; // clave gratuita de BLS, opcional: app_secrets, k = "bls"
async function withReal(events: Ev[]): Promise<Ev[]> {
  try {
    if (!keyRead) { const { data } = await sb.from("app_secrets").select("v").eq("k", "bls").maybeSingle(); blsKey = data?.v || undefined; keyRead = true; }
    return await addReal(events, store, { blsKey, pdf, log: (s) => console.log(s) });
  } catch (e) { console.log("real: " + String(e)); return events; } // sin resultado, pero el calendario sale igual
}
let cache: { t: number; events: Ev[] } | null = null;

async function load(): Promise<Ev[]> {
  if (cache && Date.now() - cache.t < 20 * 60 * 1000) return cache.events;
  const out: Ev[] = [];
  for (const url of FEEDS) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": "Tickora/1.0 (calendario)" } });
      if (!r.ok) continue;
      const j = await r.json();
      if (Array.isArray(j)) for (const e of j) {
        if (!e || !e.title || !e.date) continue;
        out.push({ title: String(e.title), country: String(e.country || ""), date: String(e.date), impact: String(e.impact || ""), forecast: String(e.forecast || ""), previous: String(e.previous || ""), actual: e.actual ? String(e.actual) : "" });
      }
    } catch (_) { /* seguimos con la otra semana */ }
  }
  const seen = new Set<string>();
  const events = out.filter((e) => { const k = e.date + "|" + e.country + "|" + e.title; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  if (events.length) cache = { t: Date.now(), events };
  return events.length ? events : (cache ? cache.events : []);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  // comprobar la lectura de los organismos con noticias ya pasadas (solo con el secreto del servidor; no guarda nada)
  const cron = req.headers.get("x-cron");
  if (cron) {
    const { data } = await sb.from("app_secrets").select("v").eq("k", "cron").maybeSingle(); if (!data?.v || cron !== data.v) return new Response("no", { status: 401 });
    const log: string[] = [], { prueba } = await req.json();
    const r = await addReal(prueba, { read: async () => ({}), save: async () => {}, claim: async () => true }, { pdf, log: (s) => log.push(s) });
    return new Response(JSON.stringify({ r: r.map((e) => [e.title, e.actual || null]), log }), { headers: { "Content-Type": "application/json" } });
  }
  try {
    const events = await withReal(await load());
    return new Response(JSON.stringify({ events, at: cache ? cache.t : Date.now() }), { headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "max-age=60" } });
  } catch (e) {
    return new Response(JSON.stringify({ events: [], error: String(e) }), { status: 200, headers: { ...CORS, "Content-Type": "application/json" } });
  }
});
