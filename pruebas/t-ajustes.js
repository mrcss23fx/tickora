// Los ajustes viajan con la cuenta: se eligen en una dirección y aparecen en otra. Un navegador ya usado no se pisa.
const { open } = require("./harness"), { routeAll } = require("./mockcuentas");
const A = "http://localhost:8123/", B = "http://127.0.0.1:8123/", DB = {}; let puts = 0, off = false;
const res = [], ok = (c, m, x) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m + (c || x == null ? "" : " → " + JSON.stringify(x))); };
async function nav(root, o) {
  const h = await open(Object.assign({ hash: "#inicio", root }, o)); await routeAll(h.ctx);
  await h.ctx.route(/rest\/v1\/docs/, async r => { const q = r.request(), u = new URL(q.url());
    if (q.method() === "GET" && u.searchParams.get("col") === "eq.prefs" && /web-pc/.test(u.search)) return off ? r.fulfill({ status: 500, body: "" }) : r.fulfill({ json: Object.entries(DB).map(([id, data]) => ({ id, data })) });
    if (q.method() === "POST") { const b = [].concat(JSON.parse(q.postData() || "[]"))[0]; if (b && /^web-/.test(b.id || "")) { puts++; DB[b.id] = JSON.parse(JSON.stringify(b.data)); return r.fulfill({ status: 201, body: "" }); } } return r.fallback(); });
  h.go = async () => { await h.page.reload(); await h.page.waitForFunction(() => window.TKAPP && TKAPP.S.loaded, null, { timeout: 15000 }); await h.page.waitForTimeout(8000); };
  h.ls = k => h.page.evaluate(k => localStorage.getItem(k), k); return h;
}
const BG = '{"d":"niebla","n":"ondas"}';
(async () => {
  /* el navegador de siempre, con su fondo */
  const a = await nav(A, { ls: {}, init: `try{if(!localStorage.getItem("ya")){localStorage.setItem("ya","1");localStorage.removeItem("tk-ajnube");localStorage.setItem("bt-tema2","dark");localStorage.setItem("tk-bg5","1");localStorage.setItem("tk-bg",'${BG}');localStorage.setItem("tk-bgint",'"marcada"');localStorage.setItem("tk-home5",'"grid"')}}catch(e){}` });
  await a.go(); const v = (DB["web-pc"] || {}).v || {}; ok(v["tk-bg"] === BG && v["tk-bgint"] === '"marcada"' && v["tk-home5"] === '"grid"', "lo de siempre se copia a la cuenta", DB);
  const n = puts; await a.page.waitForTimeout(3500); ok(puts === n, "si no cambia nada, no se guarda otra vez", puts - n);
  await a.page.evaluate(() => { localStorage.setItem("tk-bgmove", "false"); localStorage.setItem("tk-fav", '["rect"]'); localStorage.setItem("tk-tf", '"1h"'); }); await a.page.waitForTimeout(3800); ok(DB["web-pc"].v["tk-bgmove"] === "false", "un cambio se guarda solo");
  const fondoA = await a.page.evaluate(() => document.documentElement.dataset.bgn);
  /* la web en otra dirección: navegador vacío */
  const b = await nav(B, {}); await b.go(); await b.page.waitForFunction(() => window.TKAPP && TKAPP.S.loaded); await b.page.waitForTimeout(1500);
  ok(await b.ls("tk-bg") === BG && await b.ls("tk-bgint") === '"marcada"' && await b.ls("tk-bgmove") === "false" && await b.ls("tk-home5") === '"grid"', "en otra dirección aparece todo", [await b.ls("tk-bg"), await b.ls("tk-ajnube")]);
  ok(await b.ls("tk-fav") === '["rect"]' && await b.ls("tk-tf") === '"1h"', "y el gráfico como lo tenías", [await b.ls("tk-fav"), await b.ls("tk-tf")]);
  ok(await b.page.evaluate(() => document.documentElement.dataset.bgn) === fondoA, "y el fondo se ve"); ok(DB["web-pc"].v["tk-bg"] === BG, "la copia de la cuenta sigue bien");
  /* otro navegador que ya se usaba, con otro fondo: se respeta */
  const c = await nav(B, { init: `try{if(!localStorage.getItem("ya")){localStorage.setItem("ya","1");localStorage.removeItem("tk-ajnube");localStorage.setItem("bt-tema2","light");localStorage.setItem("tk-bg5","1");localStorage.setItem("tk-bg",'{"n":"otro"}')}}catch(e){}` });
  await c.go(); ok(await c.ls("tk-bg") === '{"n":"otro"}' && await c.ls("bt-tema2") === "light", "un navegador ya usado no se pisa");
  /* cuenta sin nada guardado y navegador nuevo: no sube los valores de fábrica */
  Object.keys(DB).forEach(k => delete DB[k]); const d = await nav(B, {}); await d.go(); ok(!DB["web-pc"], "sin elegir nada no se guardan los de fábrica", DB);
  await d.page.evaluate(() => localStorage.setItem("tk-home5", '"fase"')); await d.page.waitForTimeout(3800); ok(DB["web-pc"] && DB["web-pc"].v["tk-home5"] === '"fase"', "al elegir algo, sí");
  /* si la cuenta no contesta, no se toca nada */
  off = true; const p0 = puts, e = await nav(B, {}); await e.go(); ok(puts === p0 && await e.ls("tk-ajnube") === "n", "sin conexión no guarda encima y lo intenta luego", [puts - p0, await e.ls("tk-ajnube")]);
  const er = [a, b, c, d, e].flatMap(x => x.errors).filter(x => !/TUNNEL|WebSocket|ERR_|50\d|frankfurter|Failed to load resource/.test(x)); ok(!er.length, "sin errores", er.slice(0, 3));
  for (const x of [a, b, c, d, e]) await x.browser.close(); console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS");
})().catch(e => { console.log("Error " + e.message.slice(0, 300) + "\nHAY FALLOS"); process.exit(1); });
