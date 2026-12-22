// Mejorar, segunda parte: Salida, Entrada y Análisis. Comprueba lo que se saca de las velas, el coste «si las hubieras dejado»,
// los ejercicios de salir y de entrar, y que lo que no cuesta no se propone.
// PARTE=1 (salida y velas), 2 o 3 (los demás ejercicios) para lanzarlas a la vez; sin PARTE, todo.
// En móvil: MOB=1 node t-mejorar2.js · con SHOT=carpeta guarda capturas
const { open } = require("./harness");
const { routeAll, trades } = require("./mockcuentas");
const MOB = process.env.MOB === "1", SHOT = process.env.SHOT, PARTE = process.env.PARTE, now = Date.now(), DAY = 864e5;
const at = (d, h, m) => { const x = new Date(now - d * DAY); x.setHours(h, m, 0, 0); return x; };
let id = 0;
const add = (o, mins, r, x) => { const op = 1.08, t = Object.assign({ id: "s" + (++id), source: "mt5", account: "5012345", broker: "FTMO", symbol: "EURUSD", side: "buy", volume: 0.5, open_time: o.toISOString(), close_time: new Date(+o + mins * 6e4).toISOString(), open_price: op, close_price: op + r * .001, sl: op - .001, tp: op + .002, sl_moved: false, profit: r * 50, commission: 0, swap: 0, currency: "USD", balance_at_open: 100000, risk_money: 500, risk_pct: 0.5, r, status: "closed", review: null }, x); trades.unshift(t); return t; };
/* A las 14:40 entra (hora UTC; el navegador va en la de Madrid) y cierra con +0,5 R; una hora después el precio llega al objetivo. A las 16:30 la deja llegar */
const fill = () => { trades.length = 0; id = 0; for (let d = 22; d >= 2; d--) { if (at(d, 12, 0).getUTCDay() % 6 === 0) continue; add(at(d, 14, 40), 20, .5, { review: { strat: d % 2 ? "e1" : null, mot: ["Impulso"] } }); add(at(d, 16, 30), 40, d % 3 ? 2 : -1, { review: { strat: "e1" } }); } };
const PTS = up => [[0, 1.08], [880, 1.08], [900, 1.0805], [940, up ? 1.0825 : 1.0785], [960, 1.08], [990, 1.08], [1030, 1.0825], [1100, 1.08], [1440, 1.08]];
fill(); const N = trades.length / 2;
let UP = true, DOWN = false, asked = 0;
const price = ts => { const d = new Date(ts), m = d.getHours() * 60 + d.getMinutes(), P = PTS(UP), i = P.findIndex((p, k) => k && m <= p[0]), a = P[i - 1], b = P[i]; return a[1] + (b[1] - a[1]) * (m - a[0]) / (b[0] - a[0]); };

(async () => {
  fill();
  const { browser, ctx, page, errors } = await open({ mobile: MOB, hash: "#inicio", ls: { "tk-tipseen": 1, "tk-onb-done": 1 } });
  let doc = null;
  await page.addLocatorHandler(page.locator(".dj-sheet.in"), () => page.evaluate(() => document.querySelectorAll(".dj-sheet").forEach(x => x.remove())), { noWaitAfter: true });
  await routeAll(ctx);
  await ctx.route(/rest\/v1\/docs/, async r => {
    const q = r.request(), u = new URL(q.url()), col = u.searchParams.get("col");
    if (q.method() !== "GET") { const b = [].concat(JSON.parse(q.postData() || "null"))[0]; if (b && b.col === "mejorar") { doc = b.data; return r.fulfill({ status: 201, body: "" }); } return r.fallback(); }
    if (col === "eq.mejorar") return r.fulfill({ json: doc ? { data: doc } : [] });
    if (/strat/.test(col || "")) return r.fulfill({ json: [{ id: "e1", data: { name: "Ruptura de prueba", created: 1 } }] });
    return r.fallback();
  });
  await ctx.route(/functions\/v1\/velas/, r => {
    const b = JSON.parse(r.request().postData() || "{}"); if (b.tf !== "5m" || !b.to) return r.fallback(); asked++;
    if (DOWN) return r.fulfill({ status: 500, json: { error: "x" } });
    const e = Math.floor(b.to * 1000 / 3e5), L = []; for (let i = e - 999; i <= e; i++) { const o = price(i * 3e5), c = price(i * 3e5 + 299e3); L.push([i * 3e5, o, Math.max(o, c) + .00005, Math.min(o, c) - .00005, c, 1]); }
    return r.fulfill({ json: { bars: L, more: true, delayed: false, deep: true } });
  });
  const res = [], ok = (c, m, x) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m + (c || x == null ? "" : " → " + JSON.stringify(x))); };
  const ready = () => page.waitForFunction(() => window.TKAPP && TKAPP.S.loaded && window.tkMejorarHoy, null, { timeout: 15000 });
  const to = async (h, ms) => { await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(ms || 500); };
  const txt = s => page.locator(s).first().innerText(), ox = () => page.evaluate(() => { const w = document.documentElement.clientWidth; return [document.documentElement.scrollWidth - w, [...document.querySelectorAll(".mj *")].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > w + 1; }).length]; });
  const shot = async n => { if (SHOT) await page.screenshot({ path: `${SHOT}/s${n}${MOB ? "-m" : ""}.png`, fullPage: true }); };
  const seen = () => page.waitForFunction(() => !document.getElementById("mjVel") && Object.keys(JSON.parse(localStorage.getItem("tk-mjv") || "{}")).length > 0, null, { timeout: 20000 });
  if (!PARTE || PARTE === "1") {
  await page.reload(); await ready(); await to("mejorar", 100); await seen(); await page.waitForTimeout(500);
  const h = await txt(".mj-hero"); ok(/Cierras las ganadoras antes de tu objetivo/.test(h), "propone dejar de cortar las ganadoras", h);
  ok(h.includes(`+${String(N * .5).replace(".", ",")}${N % 2 ? "" : ",0"} R`) && h.includes(`+${N * 2},0 R`) && h.includes(`${N} de las ${N}`), "compara lo que sacó con lo que habría pasado dejándolas", h);
  const A = await txt(".mj"); ok(!/En camino|Mirando velas/.test(A) && /Entrada/.test(A) && /Análisis/.test(A) && /Salida/.test(A), "las cinco partes están abiertas", A);
  const n0 = asked; await to("inicio", 300); await to("mejorar", 700); ok(asked === n0, "las velas no se piden dos veces", [n0, asked]);
  ok((await ox()).join() === "0,0", "nada se sale de la pantalla", await ox()); await shot("1");
  await page.click(".mj-hero [data-mjstart]"); await page.waitForTimeout(500); ok(doc && doc.cur.k === "cortas" && doc.cur.base.known === N, "se guarda", doc && doc.cur.base); await shot("2");

  await page.click('[data-mjstep="entrenar"]'); await page.waitForTimeout(1200); ok(await page.locator(".mj-lv").count() === 3, "el gráfico de salir enseña objetivo, entrada y stop", await page.locator(".mj-lv").count()); await shot("3");
  let bien = 0, llega = 0;
  for (let i = 0; i < 5; i++) {
    const c = await txt(".mj-chips"), fin = /llega a tu/.test(c); if (fin) llega++;
    await page.click(`[data-mjans="${fin ? 0 : 1}"]`); await page.waitForTimeout(200); if (/^Bien/.test(await txt(".mj-res h2"))) bien++;
    const e = await txt(".mj-ea"); if (!fin && i < 4) { ok(/Después el precio llegó a tu objetivo: habrían sido \+2/.test(e), "y dice qué hizo el precio después", e); await shot("4"); }
    await page.click("[data-mjnext]"); await page.waitForTimeout(600);
  }
  ok(bien === 5 && llega >= 1 && llega <= 3, "acierta quien deja que decidan el objetivo o el stop", [bien, llega]);
  await page.click("[data-mjrule]"); await page.waitForTimeout(400); ok(/dejo hasta mi objetivo/.test(doc.cur.rule.txt), "elige la regla", doc.cur.rule); await shot("5");
  /* hoy cierra otra antes de tiempo */
  doc.cur.start = now - 2 * 36e5; add(new Date(now - 40 * 6e4), 30, .4); await page.reload(); await ready(); await page.waitForTimeout(500);
  if (new Date(now - 41 * 6e4).getDate() === new Date().getDate()) { const c = await page.evaluate(() => tkMejorarHoy("cierre").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")); ok(/cerraste antes de tu objetivo/.test(c) && /EURUSD/.test(c) && !/Entraste en/.test(c), "Hoy › Al cerrar habla de la salida", c); }

  /* si dejarlas no habría ido mejor, no es un fallo */
  UP = false; fill(); doc = null; await to("inicio", 200); await page.waitForTimeout(1500); await page.evaluate(() => localStorage.removeItem("tk-mjv")); await page.reload(); await ready(); await to("mejorar", 100); await seen(); await page.waitForTimeout(500);
  const g = await txt(".mj"); ok(!/antes de tu objetivo/.test(await txt(".mj-hero")) && /Cierras las ganadoras pronto, pero no te cuesta/.test(g), "si cerrar pronto le salió bien, lo dice y no lo propone", g); await shot("6");
  }
  /* los demás ejercicios se abren y se entienden */
  const err = id => ({ review: { strat: "e1", err: { id } } });
  for (let d = 12, n = 0; n < 4; d--) { if (at(d, 12, 0).getUTCDay() % 6 === 0) continue; n++; add(at(d, 10, 0), 20, -2); add(at(d, 10, 30), 20, -.4); add(at(d, 11, 0), 20, -1, err("chase")); add(at(d, 11, 30), 20, -1, err("trend")); add(at(d, 12, 0), 20, -1, err("noconf")); add(at(d, 12, 30), 20, 2, err("htf")); }
  for (const k of { 1: [], 2: ["sinestr", "persigues", "contra", "noconf"], 3: ["aguantas", "miedo", "htf"] }[PARTE] || ["sinestr", "persigues", "contra", "aguantas", "miedo", "noconf", "htf"]) {
    doc = { cur: { k, acct: "", ts: now, gap: 10, base: { n: 20, bad: 4, cost: -4, ops: 4, tot: 40, restN: 36, restR: 5, got: -1, known: 4 }, ids: [], ex: [], tries: [], rule: null, start: null }, done: [], apart: {}, hist: [] };
    await to("inicio", 50); await page.reload(); await ready(); await to("mejorar", 500); const w = await txt(".mj"); await page.click(".mj-hero [data-mjgo]"); await page.waitForTimeout(700);
    if (!await page.locator("[data-mjans]").count()) { ok(false, "ejercicio " + k, await txt(".mj")); continue; }
    let g = 0; const L = []; for (let i = 0; i < 5; i++) { const c = await txt(".mj-chips"); await page.click('[data-mjans="1"]'); await page.waitForTimeout(80); if (/^Bien/.test(await txt(".mj-res h2"))) g++; L.push(c + " → " + await txt(".mj-res")); if (!i) await shot("7-" + k); await page.click("[data-mjnext]"); await page.waitForTimeout(80); }
    ok(g >= 1 && g <= 4 && !/undefined|null|NaN/.test(L.join() + w), `ejercicio ${k}: mezcla momentos malos y buenos (${g} de 5)`, L); if (process.env.VER) console.log(L.join("\n").replace(/\n+/g, " "));
  }
  ok((await ox()).join() === "0,0", "nada se sale", await ox());
  if (!PARTE || PARTE === "1") { /* sin velas no se inventa nada */
  DOWN = true; UP = true; asked = 0; await page.evaluate(() => localStorage.removeItem("tk-mjv")); await page.reload(); await ready(); await to("mejorar", 4000);
  const s = await txt(".mj"); ok(!/antes de tu objetivo/.test(await txt(".mj-hero")) && !/Mirando qué hizo/.test(s) && asked < 30, "si fallan las velas, para de pedirlas y no propone a ciegas", [asked, s]); await shot("8"); }
  const e = errors.filter(x => !/TUNNEL|WebSocket|ERR_|50\d|frankfurter|Failed to load resource/.test(x)); ok(!e.length, "sin errores", e.slice(0, 3));
  await browser.close(); console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS"); process.exit(res.every(Boolean) ? 0 : 1);
})();
