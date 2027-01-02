// La copia de seguridad: lo que entra, lo que se borra y que recuperar devuelve lo mismo.
// Con COPIA_PG=postgres://… (una base VACÍA de pruebas y el paquete «postgres» instalado) hace el viaje completo.
const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), zlib = require("node:zlib");
const { sql } = require("../copias/recuperar.js");
// Node quita los tipos del archivo del servidor
const load = async () => { const { stripTypeScriptTypes } = require("node:module"), f = path.join(os.tmpdir(), "copia-nucleo-" + process.pid + ".mjs"); fs.writeFileSync(f, stripTypeScriptTypes(fs.readFileSync(path.join(__dirname, "../supabase/functions/copia/nucleo.ts"), "utf8"))); return import(f); };
const U = "11111111-1111-4111-8111-111111111111", V = "22222222-2222-4222-8222-222222222222";
const gz = l => zlib.gzipSync(l.map(x => JSON.stringify(x)).join("\n") + "\n");

test("se borran las de más de 14 días y siempre quedan 7", async () => {
  const { viejas } = await load(), day = n => new Date(Date.UTC(2027, 0, 31) - n * 864e5).toISOString().slice(0, 10) + ".jsonl.gz", now = Date.UTC(2027, 0, 31, 4);
  const l = Array.from({ length: 20 }, (_, i) => day(i)); assert.deepStrictEqual(viejas(l, now), [19, 18, 17, 16, 15].map(day));
  assert.deepStrictEqual(viejas(Array.from({ length: 9 }, (_, i) => day(i + 60)), now), [day(68), day(67)]); assert.deepStrictEqual(viejas(["otra-cosa.txt"], now), []);
});
test("una copia cortada o que no cuadra no se usa", () => {
  assert.throws(() => sql(gz([{ t: "public.docs", c: ["user_id"] }, { user_id: U }])), /cortada/);
  assert.throws(() => sql(gz([{ t: "public.docs", c: ["user_id"] }, { user_id: U }, { fin: { "public.docs": 2 } }])), /cuadran/);
  assert.throws(() => sql(gz([{ fin: {} }]), { persona: "x' or 1=1" }), /no vale/);
});
test("la copia no lleva claves del servidor", async () => { const { FUERA } = await load(); assert.ok(FUERA.includes("app_secrets")); });
test("quien no trae la clave del servidor no entra", async () => {
  const { handle } = await load(), q = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: { v: "buena" } }) }, deps = { createClient: () => ({ from: () => q }), postgres: () => { throw new Error("no debía llegar"); }, env: () => "x" };
  assert.strictEqual((await handle(new Request("http://x", { headers: { "x-cron": "mala" } }), deps)).status, 401); assert.strictEqual((await handle(new Request("http://x"), deps)).status, 401);
});
test("viaje completo: copiar, borrar y recuperar deja lo mismo", { skip: !process.env.COPIA_PG }, async () => {
  const { handle } = await load(), lib = require(process.env.COPIA_PGLIB || "postgres"), postgres = lib.default || lib, db = postgres(process.env.COPIA_PG, { max: 1, onnotice() {} });
  await db.unsafe(`create schema auth; create table auth.users(id uuid primary key, email text, encrypted_password text, phone text, confirmed_at timestamptz generated always as (null::timestamptz) stored);
    create table auth.identities(id uuid primary key, user_id uuid references auth.users(id) on delete cascade, identity_data jsonb, email text generated always as (lower(identity_data->>'email')) stored);
    create table public.app_secrets(k text primary key, v text); create table public.trades(user_id uuid references auth.users(id) on delete cascade, id text, profit numeric, open_time timestamptz, review jsonb not null default '{}', primary key(user_id, id));
    create table public.docs(user_id uuid references auth.users(id) on delete cascade, col text, id text, data jsonb, primary key(user_id, col, id));
    create table public.alerts(id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade, syms text[]);
    create table public.agent_events(id bigserial primary key, user_id uuid references auth.users(id) on delete cascade, msg text);
    create function public.nope() returns trigger language plpgsql as $$ begin raise exception 'tope'; end $$;`);
  for (const u of [U, V]) { await db`insert into auth.users(id, email, encrypted_password) values (${u}, ${u.slice(0, 3) + "@x.es"}, 'hash$1$')`; await db`insert into auth.identities values (gen_random_uuid(), ${u}, ${db.json({ email: "A@x.es" })})`;
    await db.unsafe(`insert into public.trades select '${u}', 'mt5:' || g, 0.1 + g * 1.00000000000000000001, now() - g * interval '1 hour 0.000123 s', '{"n":"a ''b'' $$ \\\\ \\n ñ € \\u2028 😀"}' from generate_series(1, 1203) g`);
    await db`insert into public.docs values (${u}, 'page', '1', ${db.json({ t: "public.docs", c: ["truco"], html: "<b>x</b>" })})`; await db`insert into public.alerts(user_id, syms) values (${u}, ${["EURUSD", 'a"b,c']})`; await db`insert into public.agent_events(user_id, msg) values (${u}, null), (${u}, 'x')`; }
  await db`insert into public.app_secrets values ('cron', 'secreto')`;
  const T = ["auth.users", "auth.identities", "public.trades", "public.docs", "public.alerts", "public.agent_events"], sum = async () => { const o = {}; for (const t of T) o[t] = (await db.unsafe(`select md5(string_agg(x::text, '|' order by x::text)) m from ${t} x`))[0].m; return o; };
  const was = await sum(), files = {}, q = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: { v: "secreto" } }) };
  const deps = { createClient: () => ({ from: () => q, storage: { from: () => ({ upload: async (n, d) => { files[n] = d; return {}; }, list: async () => ({ data: Object.keys(files).map(name => ({ name })) }), remove: async () => ({}) }) } }), postgres, env: k => k === "SUPABASE_DB_URL" ? process.env.COPIA_PG : "x" };
  const r = await (await handle(new Request("http://x", { headers: { "x-cron": "secreto" } }), deps)).json(); assert.ok(r.ok); assert.strictEqual(r.filas["public.trades"], 2406);
  const buf = Buffer.from(Object.values(files)[0]); assert.ok(!zlib.gunzipSync(buf).includes("secreto"));
  await db.unsafe("create trigger tope before insert on public.trades for each row execute function public.nope()");   // como los topes por persona de verdad
  await db`delete from auth.users where id = ${U}`; assert.notDeepStrictEqual(await sum(), was);
  await db.unsafe(sql(buf, { persona: U })); assert.deepStrictEqual(await sum(), was, "recuperar a una persona");
  await db.unsafe("truncate auth.users cascade"); await db.unsafe("alter sequence public.agent_events_id_seq restart"); await db.unsafe(sql(buf)); assert.deepStrictEqual(await sum(), was, "recuperarlo todo");
  await db`insert into public.agent_events(user_id, msg) values (${U}, 'nueva')`;   // el número automático no choca
  await db`update public.docs set data = '{"hoy":1}' where user_id = ${U}`; await db.unsafe(sql(buf)); assert.deepStrictEqual((await db`select data from public.docs where user_id = ${U}`)[0].data, { hoy: 1 }, "lo que ya existe no se pisa");
  await db.end();
});
