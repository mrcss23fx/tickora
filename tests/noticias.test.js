const test = require("node:test"), assert = require("node:assert"), N = require("../noticias-datos.js");
const day = (d, tz = "Europe/Madrid") => N.all().filter(e => N.dayOf(e.ts, tz) === d), hm = (e, tz = "Europe/Madrid") => new Date(e.ts).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: tz });
const find = (d, k) => day(d).find(e => e.k === k);
test("cada noticia sale a su hora de Madrid", () => {
  assert.strictEqual(hm(find("2025-01-15", "cpi")), "14:30"); assert.strictEqual(hm(find("2024-03-20", "fomc")), "19:00"); // EE. UU. ya había cambiado la hora y Europa no
  assert.strictEqual(hm(find("2024-06-12", "fomc")), "20:00"); assert.strictEqual(hm(find("2024-06-12", "fomcp")), "20:30");
  assert.strictEqual(hm(find("2022-06-09", "ecb")), "13:45"); assert.strictEqual(hm(find("2022-07-21", "ecb")), "14:15"); assert.strictEqual(hm(find("2024-08-01", "boe")), "13:00");
  assert.strictEqual(hm(find("2024-11-27", "pce")), "16:00"); });
test("los retrasos por el cierre del Gobierno de EE. UU. están puestos", () => {
  assert.ok(find("2025-11-20", "nfp")); assert.ok(!find("2025-10-03", "nfp")); assert.ok(find("2025-10-24", "cpi")); assert.ok(!day("2025-10-16").some(e => e.k === "paro")); });
test("cada año está completo y sin repetidas", () => {
  const seen = new Set(); N.all().forEach(e => { const k = e.k + e.ts; assert.ok(!seen.has(k), k); seen.add(k); assert.ok(isFinite(e.ts) && e.title && e.x.length === 2); });
  for (let y = 2016; y <= 2026; y++) { const c = k => N.all().filter(e => e.k === k && new Date(e.ts).getUTCFullYear() === y).length; assert.ok(c("nfp") >= 11 && c("nfp") <= 12, y + " nfp"); assert.ok(c("cpi") >= 11, y + " cpi"); assert.ok(c("ecb") === 8, y + " bce"); assert.ok(c("fomc") >= 8, y + " fed"); assert.ok(c("min") === 8 || y === 2025, y + " actas " + c("min")); } });
test("en los días que trae el calendario de la semana manda ese", () => {
  const ts = find("2025-01-15", "cpi").ts, M = N.merge([{ ts, country: "USD", impact: "High", title: "CPI m/m" }], "Europe/Madrid").filter(e => N.dayOf(e.ts, "Europe/Madrid") === "2025-01-15");
  assert.strictEqual(M.length, 1); assert.strictEqual(M[0].title, "CPI m/m"); assert.ok(N.merge([], "Europe/Madrid").length === N.all().length); });
