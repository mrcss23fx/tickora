// El «Real» de las noticias: con respuestas inventadas que tienen la forma de las de cada organismo.
const test = require("node:test"), assert = require("node:assert");
let R; test.before(async () => { R = await import("../supabase/functions/noticias/real.ts"); });
const ev = (title, date) => ({ title, country: "USD", date, impact: "High", forecast: "", previous: "" });
const serie = (id, o) => ({ seriesID: id, data: Object.entries(o).map(([k, value]) => ({ year: k.slice(0, 4), period: "M" + k.slice(5), value })) });
const bls = { status: "REQUEST_SUCCEEDED", Results: { series: [serie("CUSR0000SA0", { "2026-11": "330.660", "2026-10": "330.000" }), serie("CUUR0000SA0", { "2026-11": "330.0", "2025-11": "-" }), serie("CES0000000001", { "2026-11": "159055", "2026-10": "159000" }), serie("LNS14000000", { "2026-11": "4.5" }), serie("JTS000000000000000JOL", { "2026-10": "7654" })] } };
const D = { y: 2026, m: 12, d: 10 }, get = (t, raw, d = D) => R.RULES[t].get(raw, d);
const xml = `<rss><item><title>Advance Monthly Sales for Retail and Food Services</title><description><![CDATA[Sales were virtually unchanged (+/-0.4 percent)*.<p><br>November 2026: 0.0* % Change<br>October 2026 (r): +0.3 % Change<br></p>]]></description><pubDate>Wed, 16 Dec 2026 08:30:00 -0500</pubDate></item>
<item><title>New Residential Construction</title><description><![CDATA[Privately-owned housing starts in November 2026 were at a seasonally adjusted annual rate of 1,191,000.  This is 7.1 percent below]]></description><pubDate>Thu, 17 Dec 2026 08:30:00 -0500</pubDate></item>
<item><title>U.S. International Trade in Goods and Services</title><description><![CDATA[The nation's international trade deficit in goods and services increased to $120.3 billion in October from $104.5 billion]]></description><pubDate>Tue, 08 Dec 2026 08:30:00 -0500</pubDate></item></rss>`;
test("BLS: el mes que toca, y vacío si falta", () => {
  assert.strictEqual(get("CPI m/m", bls), "0.2%"); assert.strictEqual(get("CPI y/y", bls), null); assert.strictEqual(get("Non-Farm Employment Change", bls), "55K"); assert.strictEqual(get("Unemployment Rate", bls), "4.5%");
  assert.strictEqual(get("JOLTS Job Openings", bls), "7.65M"); assert.strictEqual(get("CPI m/m", bls, { y: 2027, m: 1, d: 13 }), null, "si aún no está el mes nuevo no enseña el viejo"); });
test("Censo: solo si el informe es el de ese día", () => {
  assert.strictEqual(get("Retail Sales m/m", xml, { y: 2026, m: 12, d: 16 }), "0.0%"); assert.strictEqual(get("Retail Sales m/m", xml, { y: 2027, m: 1, d: 15 }), null);
  assert.strictEqual(get("Housing Starts", xml, { y: 2026, m: 12, d: 17 }), "1.19M"); assert.strictEqual(get("Trade Balance", xml, { y: 2026, m: 12, d: 8 }), "-120.3B"); });
test("comunicados: Fed, paro semanal, PCE y PIB", () => {
  const fed = s => `<p>December 09, 2026</p><p>December 9, 2026</p><p>the Committee decided to ${s}.</p>`, d = { y: 2026, m: 12, d: 9 };
  assert.strictEqual(get("Federal Funds Rate", fed("raise the target range for the federal funds rate by 1/4 percentage point to 4 to 4&#8209;1/4 percent"), d), "4.25%");
  assert.strictEqual(get("Federal Funds Rate", fed("maintain the target range for the federal funds rate at 3‑1/2 to 3‑3/4 percent"), d), "3.75%");
  assert.strictEqual(get("Federal Funds Rate", "<p>December 09, 2026</p>the Committee decided to maintain the target range for the federal funds rate at 0 to 1/4 percent", d), "0.25%");
  assert.strictEqual(get("Unemployment Claims", "Thursday, October 29, 2026 In the week ending October 24, the advance figure for seasonally adjusted initial claims was 194,000, a decrease", { y: 2026, m: 10, d: 29 }), "194K");
  const p = "Wednesday, December 23, 2026 Personal income increased $94.3 billion (0.3 percent at a monthly rate) in November. Personal consumption expenditures (PCE) decreased $89.2 billion (0.4 percent). From the preceding month, the PCE price index for November increased 0.1 percent. Excluding food and energy, the PCE price index was unchanged.", q = { y: 2026, m: 12, d: 23 };
  assert.deepStrictEqual(["Personal Income m/m", "Personal Spending m/m", "PCE Price Index m/m", "Core PCE Price Index m/m"].map(t => get(t, p, q)), ["0.3%", "-0.4%", "0.1%", "0.0%"]); assert.strictEqual(get("Core PCE Price Index m/m", p, D), null);
  const g = "Real gross domestic product (GDP) increased at an annual rate of 4.3 percent in the third quarter <b>Current release:</b> December 23, 2026"; assert.strictEqual(get("Final GDP q/q", g, q), "4.3%"); assert.strictEqual(get("Final GDP q/q", g, D), null); });
test("pregunta una vez por organismo, guarda y no repite", async () => {
  const mem = {}, turn = {}, now = Date.parse("2026-12-10T13:32:00Z"); let n = 0;
  const store = { read: async ids => Object.fromEntries(ids.filter(i => mem[i]).map(i => [i, mem[i]])), save: async r => r.forEach(x => mem[x.id] = x.val), claim: async (id, ms) => { if (turn[id] && now - turn[id] < ms) return false; turn[id] = now; return true; } };
  const f = async () => { n++; return new Response(JSON.stringify(bls)); }, E = [ev("CPI m/m", "2026-12-10T08:30:00-05:00"), ev("CPI y/y", "2026-12-10T08:30:00-05:00"), ev("Core CPI m/m", "2027-01-13T08:30:00-05:00"), ev("ISM Services PMI", "2026-12-10T08:30:00-05:00")];
  const a = await R.addReal(E, store, { now, fetch: f }); assert.strictEqual(a[0].actual, "0.2%"); assert.ok(!a[1].actual && !a[2].actual && !a[3].actual); assert.strictEqual(n, 1);
  const b = await R.addReal(E, store, { now, fetch: f }); assert.strictEqual(b[0].actual, "0.2%"); assert.strictEqual(n, 1);
  const c = await R.addReal([ev("Unemployment Claims", "2026-12-10T08:30:00-05:00")], store, { now, fetch: async () => { throw new Error("caído"); } }); assert.ok(!c[0].actual); });
test("el paro semanal se lee del PDF de ese día", async () => {
  let u; const st = { read: async () => ({}), save: async () => {}, claim: async () => true }, a = await R.addReal([ev("Unemployment Claims", "2026-12-10T08:30:00-05:00")], st, { now: Date.parse("2026-12-10T13:31:00Z"), fetch: async x => { u = x; return new Response("%PDF"); }, pdf: async () => "Thursday, December 10, 2026 the advance figure for seasonally adjusted initial claims was 193,000, an" });
  assert.strictEqual(a[0].actual, "193K"); assert.strictEqual(u, "https://oui.doleta.gov/press/2026/121026.pdf"); });
test("no pasa de las 25 preguntas al día de BLS", () => { let t = 0, n = 0; while (t < 864e5) { n++; t += R.every("bls", t); } assert.ok(n <= 20, n); });
