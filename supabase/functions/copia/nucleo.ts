// La copia de seguridad diaria de Tickora. La llama pg_cron una vez al día con la cabecera x-cron.
// Guarda en el almacén privado «copias» un archivo comprimido por día con todo lo de las personas (cuentas, operaciones, diario…)
// y borra los de hace más de 14 días. Una tabla nueva entra sola. Para recuperar: copias/LEEME.md.
// No entran: lo que se rehace solo (FUERA), las claves del servidor (app_secrets) ni las fotos del almacén «media».
export const FUERA = ["app_secrets", "bridge_live", "bridge_hist", "bridge_watch", "bridge_acct", "bridge_accts", "bridge_orders", "bridge_inbox", "bridge_pairings", "bridge_pair_attempts", "live_relay", "live_watch", "news_real"];
export const DIAS = 14;
// deno-lint-ignore no-explicit-any
type Q = (sql: string, args?: unknown[]) => Promise<any[]>;
const id = (s: string) => '"' + s.replace(/"/g, '""') + '"';

/* Una línea por fila: {"t":"public.trades","c":[columnas]} y debajo sus filas. Los números van como texto de Postgres: no pierden decimales. */
export async function volcar(q: Q, out: (line: string) => void | Promise<void>): Promise<Record<string, number>> {
  const tabs = await q(`select c.table_schema s, c.table_name t, array_agg(c.column_name::text order by c.ordinal_position) cols
    from information_schema.columns c join information_schema.tables b on b.table_schema = c.table_schema and b.table_name = c.table_name and b.table_type = 'BASE TABLE'
    where c.is_generated = 'NEVER' and ((c.table_schema = 'public' and c.table_name <> all($1::text[])) or (c.table_schema = 'auth' and c.table_name in ('users', 'identities')))
    group by 1, 2 order by (c.table_schema = 'auth') desc, (c.table_name in ('users', 'groups')) desc, 2`, [FUERA]);
  if (!tabs.some(x => x.s === "auth" && x.t === "users") || !tabs.some(x => x.s === "public" && x.t === "trades")) throw new Error("faltan tablas: no se guarda una copia a medias");
  const n: Record<string, number> = {};
  for (const x of tabs) {
    const name = x.s + "." + x.t; n[name] = 0; await out(JSON.stringify({ t: name, c: x.cols }));
    for (let off = 0; ; off += 500) {
      const rows = await q(`select to_jsonb(r)::text j from (select ${x.cols.map(id).join(",")} from ${id(x.s)}.${id(x.t)} order by ctid limit 500 offset ${off}) r`);
      for (const r of rows) { await out(r.j); n[name]++; }
      if (rows.length < 500) break;
    }
  }
  await out(JSON.stringify({ fin: n })); // si falta esta línea, el archivo está cortado
  return n;
}

export async function comprimir(q: Q): Promise<{ data: Uint8Array; n: Record<string, number> }> {
  const z = new CompressionStream("gzip"), w = z.writable.getWriter(), enc = new TextEncoder(), res = new Response(z.readable).arrayBuffer();
  const n = await volcar(q, l => w.write(enc.encode(l + "\n"))); await w.close();
  return { data: new Uint8Array(await res), n };
}

/* los archivos que ya sobran. Nunca se queda con menos de 7, aunque la copia lleve semanas fallando */
export function viejas(names: string[], now: number): string[] {
  const l = names.filter(x => /^\d{4}-\d{2}-\d{2}\.jsonl\.gz$/.test(x)).sort(), min = new Date(now - DIAS * 864e5).toISOString().slice(0, 10);
  return l.slice(0, Math.max(0, l.length - 7)).filter(x => x.slice(0, 10) < min);
}

// deno-lint-ignore no-explicit-any
export async function handle(req: Request, deps: { createClient: any; postgres: any; env: (k: string) => string | undefined }): Promise<Response> {
  const sb = deps.createClient(deps.env("SUPABASE_URL")!, deps.env("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: sec } = await sb.from("app_secrets").select("v").eq("k", "cron").maybeSingle();
  if (!sec?.v || req.headers.get("x-cron") !== sec.v) return new Response("no", { status: 401 });
  const db = deps.postgres(deps.env("SUPABASE_DB_URL")!, { max: 1, prepare: false });
  try {
    // todo de una misma foto: nada cambia a mitad de la copia
    // deno-lint-ignore no-explicit-any
    const { data, n } = await db.begin("isolation level repeatable read read only", (t: any) => comprimir((s, a) => t.unsafe(s, a || [])));
    const now = Date.now(), box = sb.storage.from("copias"), name = new Date(now).toISOString().slice(0, 10) + ".jsonl.gz";
    const up = await box.upload(name, data, { contentType: "application/gzip", upsert: true }); if (up.error) throw up.error;
    const ls = await box.list("", { limit: 1000 }), old = viejas((ls.data || []).map((x: { name: string }) => x.name), now); if (old.length) await box.remove(old);
    return Response.json({ ok: true, archivo: name, bytes: data.length, filas: n, borradas: old.length });
  } catch (e) { console.error("copia", e); return Response.json({ ok: false }, { status: 500 }); } finally { await db.end({ timeout: 5 }); }
}
