/* Convierte una copia (AAAA-MM-DD.jsonl.gz) en un archivo SQL que devuelve lo que falte, sin tocar lo que ya hay.
   node copias/recuperar.js copia.jsonl.gz [--persona ID] [--tablas public.trades,public.docs] > recuperar.sql */
"use strict";
const fs = require("node:fs"), zlib = require("node:zlib"), crypto = require("node:crypto");
const id = s => '"' + String(s).replace(/"/g, '""') + '"';
const DE = { "auth.users": "id", "public.groups": "created_by", "public.comments": "author" };   // en las demás es user_id
function sql(buf, o) {
  o = o || {}; const L = zlib.gunzipSync(buf).toString("utf8").trimEnd().split("\n"), last = JSON.parse(L.pop() || "{}"); if (!last.fin) throw new Error("La copia está cortada: usa otra");
  if (o.persona && !/^[0-9a-f-]{36}$/i.test(o.persona)) throw new Error("Ese identificador de persona no vale");
  const out = ["begin;", "set local session_replication_role = replica; -- sin avisos ni topes mientras se recupera"], n = {}; let h = null, rows = [];
  const flush = () => {
    if (!h || !rows.length) { rows = []; return; }
    const [s, t] = h.t.split("."), T = id(s) + "." + id(t), c = h.c.map(id).join(", "), tag = "$c" + crypto.randomBytes(8).toString("hex") + "$", col = DE[h.t] || "user_id";
    const who = o.persona ? (h.c.includes(col) ? ` where ${id(col)} = '${o.persona}'` : " where false") : "";
    out.push(`insert into ${T} (${c}) overriding system value select ${c} from jsonb_populate_recordset(null::${T}, ${tag}[${rows.join(",")}]${tag}::jsonb)${who} on conflict do nothing;`); rows = [];
  };
  for (const l of L) {
    const head = l.startsWith('{"t":') && l.includes('"c":[') ? JSON.parse(l) : null;
    if (head && Object.keys(head).join() === "t,c" && head.t in last.fin) { flush(); h = head; n[h.t] = 0; continue; }
    n[h.t]++; if (o.tablas && !o.tablas.includes(h.t)) continue; rows.push(l); if (rows.length >= 200) flush();
  }
  flush(); for (const k in last.fin) if (n[k] !== last.fin[k]) throw new Error("No cuadran las filas de " + k);
  // los números automáticos siguen por donde iban
  out.push("do $seq$ declare r record; begin for r in select c.table_schema s, c.table_name t, c.column_name k, pg_get_serial_sequence(format('%I.%I', c.table_schema, c.table_name), c.column_name) q from information_schema.columns c where c.table_schema = 'public' and (c.column_default like 'nextval%' or c.is_identity = 'YES') loop if r.q is not null then execute format('select setval(%L, greatest((select coalesce(max(%I), 1) from %I.%I), (select last_value from %s)))', r.q, r.k, r.s, r.t, r.q); end if; end loop; end $seq$;", "commit;");
  return out.join("\n") + "\n";
}
module.exports = { sql };
if (require.main === module) {
  const a = process.argv.slice(2), v = k => { const i = a.indexOf(k); return i < 0 ? null : a[i + 1]; };
  process.stdout.write(sql(fs.readFileSync(a[0]), { persona: v("--persona"), tablas: v("--tablas") && v("--tablas").split(",") }));
}
