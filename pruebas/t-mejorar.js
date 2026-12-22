// Mejorar: encontrar el fallo que más cuesta, entrenarlo, elegir la regla, el aviso del guardián, la comprobación y las tarjetas de Hoy.
// En móvil: MOB=1 node t-mejorar.js · con SHOT=carpeta guarda capturas
const { open } = require("./harness");
const { routeAll, trades, PATCHES } = require("./mockcuentas");
const MOB = process.env.MOB === "1", SHOT = process.env.SHOT, now = Date.now(), DAY = 864e5;
/* 10 días: pierde, vuelve a entrar a los 4 minutos (7 de los 10 días) y luego una dentro del plan */
trades.length = 0; let id = 0;
const add = (o, mins, r, x) => { const d = new Date(o), op = 1.08; const t = Object.assign({ id: "m" + (++id), source: "mt5", account: "5012345", broker: "FTMO", symbol: "EURUSD", side: "buy", volume: 0.5, open_time: d.toISOString(), close_time: new Date(+d + mins * 6e4).toISOString(), open_price: op, close_price: op + r * .001, sl: op - .001, tp: op + .002, sl_moved: false, profit: r * 50, commission: 0, swap: 0, currency: "USD", balance_at_open: 100000, risk_money: 500, risk_pct: 0.5, r, status: "closed", review: null }, x); trades.unshift(t); return t; };
const at = (d, h, m) => { const x = new Date(now - d * DAY); x.setHours(h, m, 0, 0); return x; };
for (let d = 12; d >= 3; d--) { add(at(d, 15, 40), 10, -1); add(at(d, 15, d > 5 ? 54 : 59), d > 5 ? 10 : 6, d > 5 ? -1 : 1.5, d > 5 ? {} : { open_time: at(d, 16, 10).toISOString(), close_time: at(d, 16, 30).toISOString() }); add(at(d, 16, 25), 20, 1.5, d > 10 ? { sl_moved: true } : {}); }

(async () => {
  const { browser, ctx, page, errors } = await open({ mobile: MOB, hash: "#inicio", ls: { "tk-tipseen": 1, "tk-onb-done": 1 } });
  let doc = null;
  /* tras una operación recién cerrada sale «¿Por qué entraste?»: aquí se aparta */
  await page.addLocatorHandler(page.locator(".dj-sheet.in"), () => page.evaluate(() => document.querySelectorAll(".dj-sheet").forEach(x => x.remove())), { noWaitAfter: true });
  await routeAll(ctx);
  /* lo que se guarda en «mejorar» se vuelve a leer, como en Supabase */
  await ctx.route(/rest\/v1\/docs/, async r => {
    const q = r.request(), u = new URL(q.url());
    if (q.method() !== "GET") { const b = [].concat(JSON.parse(q.postData() || "null"))[0]; if (b && b.col === "mejorar") { doc = b.data; return r.fulfill({ status: 201, body: "" }); } return r.fallback(); }
    if (u.searchParams.get("col") === "eq.mejorar") return r.fulfill({ json: doc ? { data: doc } : [], headers: {} });
    return r.fallback();
  });
  const res = [], ok = (c, m, x) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m + (c || x == null ? "" : " → " + JSON.stringify(x))); };
  const ready = () => page.waitForFunction(() => window.TKAPP && TKAPP.S.loaded && window.tkMejorarHoy && TkGuardian.loaded, null, { timeout: 15000 });
  const to = async (h, ms) => { await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(ms || 500); };
  const txt = s => page.locator(s).first().innerText(), ox = () => page.evaluate(() => { const w = document.documentElement.clientWidth; return [document.documentElement.scrollWidth - w, [...document.querySelectorAll(".mj *")].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > w + 1; }).length]; });
  const shot = async n => { if (SHOT) await page.screenshot({ path: `${SHOT}/${n}${MOB ? "-m" : ""}.png`, fullPage: true }); };
  await page.reload(); await ready(); await to("mejorar", 900);
  ok(/demasiado pronto/.test(await txt(".mj-hero h2")), "propone lo que más cuesta: entrar con prisa después de perder", await txt(".mj-hero"));
  const h0 = await txt(".mj-hero"); ok(/7 entradas antes de 10 minutos/.test(h0) && /−7 R|−7,0 R/.test(h0) && /Las otras 23/.test(h0), "y dice cuánto cuesta comparado con el resto", h0);
  ok((await ox()).join() === "0,0", "nada se sale de la pantalla", await ox()); await shot("1-propuesta");
  await page.click(".mj-hero [data-mjstart]"); await page.waitForTimeout(500);
  ok(await page.locator(".mj-st").count() === 4 && doc && doc.cur.k === "prisa" && doc.cur.base.bad === 7, "al elegirlo salen los 4 pasos y se guarda", doc); await shot("2-pasos");
  await page.click('[data-mjstep="ver"]'); ok(await page.locator(".mj-tr").count() === 7, "«Entiéndelo» enseña esas 7 operaciones");

  await page.click('[data-mjstep="entrenar"]'); await page.waitForTimeout(1200);
  ok(/1 de 5/.test(await txt(".mj-eh")) && await page.locator(".mj-hid").count() === 1 && await page.locator(".mj-chart rect").count() === 37, "el ejercicio enseña las velas de antes y tapa lo que pasó después", await page.locator(".mj-chart").innerHTML().then(x => x.slice(0, 200)));
  await shot("3-ejercicio"); let bien = 0, dos = 0;
  for (let i = 0; i < 5; i++) {
    const c = await txt(".mj-chips"), m = +(c.match(/hace (\d+) minuto/) || [])[1]; if (m >= 10) dos++;
    await page.click(`[data-mjans="${m < 10 ? 1 : 0}"]`); await page.waitForTimeout(150); if (/^Bien/.test(await txt(".mj-res h2"))) bien++;
    if (!i) { ok(await page.locator(".mj-chart rect").count() === 55, "al contestar se ve lo que pasó después", await page.locator(".mj-chart rect").count()); await shot("4-respuesta"); }
    await page.click("[data-mjnext]"); await page.waitForTimeout(700);
  }
  ok(bien === 5 && dos === 2, "acierta quien hace lo que dice su plan, y en 2 de los 5 sí tocaba entrar", [bien, dos]);
  ok(/5 de 5/.test(await txt(".mj-eh")) && await page.locator("[data-mjrule]").count() >= 3 && doc.cur.ex.length === 1, "al terminar ofrece elegir la regla"); await shot("5-final");
  await page.fill("#mjOwn", "Salgo a andar 12 minutos."); await page.click("[data-mjown]"); await page.waitForTimeout(500);
  ok(doc.cur.rule.txt === "salgo a andar 12 minutos" && doc.cur.rule.min === 12 && doc.cur.start > now, "se puede escribir la propia, y entiende los minutos", doc.cur);
  await page.click('[data-mjstep="comprobar"]'); ok(/Aún no ha vuelto a pasar/.test(await txt(".mj-pan")), "empieza a contar desde ahí"); await shot("6-regla");
  ok(PATCHES.some(p => /"foco":\{"k":"prisa","min":12/.test(p.body || "")), "el guardián recibe la regla");

  /* pierde una ahora mismo */
  await page.evaluate(() => { TKAPP.S.allTrades.unshift(Object.assign({}, TKAPP.S.allTrades[0], { id: "hoy1", open_time: new Date(Date.now() - 6e5).toISOString(), close_time: new Date(Date.now() - 6e4).toISOString(), r: -1, profit: -50 })); TKAPP.applyAcct(); tkGuardianEval(); });
  await page.waitForTimeout(300); const g = await page.locator(".gd").count() ? await txt(".gd") : ""; ok(/toca tu regla/i.test(g) && /salgo a andar 12 minutos/.test(g) && /1[01]:\d\d/.test(g), "al perder una sale el aviso con su regla y la cuenta atrás", g); await shot("7-aviso");
  const hoy = p => page.evaluate(p => tkMejorarHoy(p).replace(/<[^>]+>/g, " ").replace(/\s+/g, " "), p);
  if (await page.locator(".gd [data-gdok]").count()) await page.locator(".gd [data-gdok]").last().click();
  ok(/Tu siguiente entrada, desde las/.test(await hoy("mientras")) && /1[01]:\d\d/.test(await hoy("mientras")), "Hoy › Mientras: la cuenta atrás", await hoy("mientras"));
  ok(/Si pierdo una, salgo a andar/.test(await hoy("antes")), "Hoy › Antes: tu regla", await hoy("antes"));
  for (const [m, n] of [["antes", "8"], ["mientras", "9"]]) { await to("inicio", 600); await page.click(`[data-hym="${m}"]`); await page.waitForTimeout(400); ok(await page.locator(".hw .mj-hoy").count() === 1, `la tarjeta sale en la página Hoy (${m})`); await shot(n + "-hoy-" + m); }
  /* y vuelve a entrar antes de tiempo */
  await page.evaluate(() => { const T = TKAPP.S.allTrades; T[0].open_time = new Date(Date.now() - 16 * 6e4).toISOString(); T[0].close_time = new Date(Date.now() - 12 * 6e4).toISOString(); T.unshift(Object.assign({}, T[0], { id: "hoy2", open_time: new Date(Date.now() - 9 * 6e4).toISOString(), close_time: new Date(Date.now() - 6e4).toISOString() })); TKAPP.applyAcct(); });
  const sameDay = new Date(now - 16 * 6e4).getDate() === new Date().getDate();
  if (sameDay) { await page.evaluate(() => { const w = TKAPP.S.allTrades[0]; w; }); }
  /* la regla se eligió después: se adelanta para que cuente */
  doc.cur.start = now - 3e5 - 36e5; const back = await page.evaluate(() => TKAPP.S.allTrades.slice(0, 2)); trades.unshift(...back); await page.reload(); await ready(); await page.waitForTimeout(600);
  if (sameDay) { const c = await hoy("cierre"); ok(/entraste 3 minutos después de perder/.test(c), "Hoy › Al cerrar: el momento concreto, no una frase", c);
    await to("inicio", 600); await page.click('[data-hym="cerrar"]'); await page.waitForTimeout(400); await shot("10-hoy-cerrar"); await page.click("[data-hyuse]"); ok(/salgo a andar/.test(await page.inputValue('[data-hyc="manana"]')), "«Apuntarlo para mañana» lo escribe en el cierre");
    await page.click("[data-mjrep]"); await page.waitForTimeout(900); ok(/Ese momento, otra vez/.test(await txt(".mj-eh")), "«Repetir ese momento» abre ese mismo"); }

  /* la comprobación: 3 fallos → otra regla; 8 de 10 → superado */
  const cur = JSON.parse(JSON.stringify(doc));
  doc = JSON.parse(JSON.stringify(cur)); doc.cur.start = +at(13, 0, 0); await page.reload(); await ready(); await to("mejorar", 700);
  ok(/no te está funcionando/.test(await txt(".mj-hero h2")) && await page.locator("[data-mjrule]").count() >= 3, "con 3 fallos propone otra regla", await txt(".mj-hero")); await shot("11-no");
  await page.click("[data-mjrule]"); await page.waitForTimeout(400); ok(doc.cur.tries.length === 1 && doc.cur.start > now, "al cambiarla empieza de cero y recuerda la anterior", doc.cur);
  const H0 = await page.evaluate(() => tkMejorarHist().map(x => x.st)); ok(H0.join() === "prueba,no", "la regla que no funcionó se conserva", H0);
  trades.length = 0; for (let d = 12; d >= 1; d--) { add(at(d, 15, 40), 10, -1); add(at(d, 16, 10), 10, 1.5); add(at(d, 16, 25), 10, 1, d > 6 ? { sl_moved: true } : {}); }
  doc = JSON.parse(JSON.stringify(cur)); doc.cur.start = +at(13, 0, 0); await page.reload(); await ready(); await to("mejorar", 700);
  ok(/Ya no entras con prisa/.test(await txt(".mj-hero h2")), "con 10 veces bien, superado", await txt(".mj-hero")); await shot("12-superado");
  await page.click("[data-mjfin]"); await page.waitForTimeout(600); ok(doc.done.length === 1 && doc.cur && doc.cur.k === "mueves" && /Ya no entras con prisa/.test(await txt(".mj-side")), "pasa a lo siguiente y queda en «Ya superado»", doc);
  const H = await page.evaluate(() => tkMejorarHist()); ok(H.length === 1 && H[0].st === "superada" && H[0].area === "mente" && H[0].before.bad === 7 && H[0].after.n === 10, "queda en el historial para «Tu manual»", H);
  await page.click('[data-mjstep="entrenar"]'); await page.waitForTimeout(400); await page.click('[data-mjans="1"]'); ok(/distancia es/.test(await txt(".mj-ea")), "ejercicio de alejar el stop"); await shot("13-alejar");
  await page.evaluate(() => { location.hash = "#mejorar"; }); await page.waitForTimeout(400);

  /* un solo sitio dice en qué centrarte */
  await to("progreso", 900); const pg = await txt(".pr"); ok(await page.locator(".pr .mj-mini").count() === 1 && !/Reto de esta semana|Tu misión|Acepto/i.test(pg), "Disciplina enseña lo mismo que Mejorar", await page.locator(".pr .mj-mini").count()); await shot("14-disciplina");
  /* pocas operaciones */
  trades.length = 6; doc = null; await page.reload(); await ready(); await to("mejorar", 700); ok(/conociendo/.test(await txt(".mj-hero h2")) && /6 de 15/.test(await txt(".mj-hero")), "con pocas operaciones lo dice y no inventa"); await shot("15-pocas");
  await page.click('[data-mjgo="pasas"]'); await page.waitForTimeout(500); ok(await page.locator("[data-mjans]").count() === 3 && /Stop/.test(await txt(".mj-case")), "pero ya puede practicar el tamaño"); await shot("16-tamano");
  for (let i = 0; i < 5; i++) { await page.click('[data-mjans="0"]'); await page.click("[data-mjnext]"); } ok(/6 seguidas/.test(await txt(".mj-pan")), "y ve qué le pasa a la cuenta con 6 pérdidas seguidas", await txt(".mj")); await shot("17-racha"); ok((await ox()).join() === "0,0", "nada se sale", await ox());
  /* si falla la carga no se guarda nada encima */
  await ctx.route(/rest\/v1\/docs\?.*col=eq\.mejorar/, r => r.fulfill({ status: 500, json: { message: "x" } })); await page.reload(); await ready(); await to("mejorar", 2500); ok(await page.locator("[data-mjretry]").count() === 1, "si no se puede cargar, lo dice y no pisa lo guardado", await txt(".mj"));
  const e = errors.filter(x => !/TUNNEL|WebSocket|ERR_|50\d|frankfurter|Failed to load resource/.test(x)); ok(!e.length, "sin errores", e.slice(0, 3));
  await browser.close(); console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS"); process.exit(res.every(Boolean) ? 0 : 1);
})();
