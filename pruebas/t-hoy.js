// «Mi día»: los tres momentos, las direcciones antiguas, otros días y tu cierre. Y que Inicio conserve sus diseños de siempre.
// En móvil: MOB=1 node t-hoy.js
// Los datos de ejemplo se calculan con el reloj de Node: se fija el mismo día que en el navegador, o la prueba falla según cuándo se ejecute.
{ const D0 = Date, off = D0.parse("2026-12-22T11:28:00Z") - D0.now(); global.Date = class extends D0 { constructor(...a) { if (!a.length) super(D0.now() + off); else super(...a); } static now() { return D0.now() + off; } }; }
const { open } = require("./harness");
const { routeAll } = require("./mockcuentas");
const MOB = process.env.MOB === "1", T0 = Date.parse("2026-12-22T15:00:00+01:00");
const shim = `(() => { let off = ${T0} - Date.now(); const D0 = Date; class FD extends D0 { constructor(...a) { if (!a.length) super(D0.now() + off); else super(...a); } static now() { return D0.now() + off; } } window.Date = FD; window.__at = h => { off = D0.parse("2026-12-22T" + h + ":00+01:00") - D0.now(); }; })()`;
(async () => {
  const { browser, ctx, page, errors } = await open({ mobile: MOB, hash: "#hoy", ls: { "tk-tipseen": 1, "tk-onb-done": 1 }, init: shim });
  await routeAll(ctx);
  /* el cierre guardado vive aquí: lo que se lee es lo que se escribió */
  const DB = { d2026_x: 0 }; let fail = false;
  await ctx.route(/\/rest\/v1\/docs/, async r => {
    const q = r.request(), u = decodeURIComponent(q.url());
    if (q.method() === "POST") { const b = [].concat(JSON.parse(q.postData()))[0]; if (b.col === "dlog") { if (fail) return r.fulfill({ status: 500, json: { message: "no" } }); DB[b.id] = b.data; return r.fulfill({ status: 201, body: "" }); } return r.fallback(); }
    if (/col=eq\.dlog/.test(u)) { const m = u.match(/id=eq\.([^&]+)/); const L = Object.entries(DB).filter(([k]) => /^d\d{4}-/.test(k) && (!m || m[1] === k)).map(([id, data]) => ({ id, data })); return r.fulfill({ status: 200, json: /pgrst\.object/.test(q.headers().accept || "") ? L[0] || null : L }); }
    return r.fallback();
  });
  await page.reload(); await page.waitForFunction(() => window.TKAPP && TKAPP.S.loaded && document.querySelector(".hw"), null, { timeout: 15000 }); await page.waitForTimeout(1500);
  const res = [], ok = (c, m, x) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m + (c || x == null ? "" : " → " + JSON.stringify(x))); };
  const wait = ms => page.waitForTimeout(ms), at = async h => { await page.evaluate(h => { __at(h); TKAPP.S.lastView = null; TKAPP.render(); }, h); await wait(250); };
  const to = async (h, ms) => { await page.evaluate(h => { location.hash = h; }, h); await wait(ms || 500); };
  const st = () => page.evaluate(() => { const w = document.querySelector(".hw"); return w && { m: w.dataset.m, day: w.dataset.day, h1: document.querySelector(".hw-top h1").textContent, n: document.querySelectorAll("#main h1").length, ox: document.documentElement.scrollWidth - innerWidth, txt: w.innerText, tabs: !!document.querySelector(".hw-tabs") }; });
  const has = (s, L) => L.filter(x => !s.txt.toLowerCase().includes(x.toLowerCase()));
  const setOps = n => page.evaluate(n => { const S = TKAPP.S, b = S.allTrades.find(t => t.status === "closed" && !/^z/.test(t.id)), at = h => new Date("2026-12-22T" + h + ":00+01:00").toISOString();
    const mk = (i, h, h2, s, side, r, x) => Object.assign({}, b, { id: "z" + i, symbol: s, side, open_time: at(h), close_time: at(h2), r, status: "closed", sl: 1, tp: 2, sl_moved: false, risk_pct: .5, review: { feel: "Con prisa" } }, x);
    S.allTrades = [mk(0, "15:32", "15:54", "NAS100", "buy", 1.8), mk(1, "16:04", "16:15", "EURUSD", "sell", -1), mk(2, "16:52", "17:02", "NAS100", "sell", -.4, { sl_moved: true })].slice(0, n).concat(S.allTrades.filter(t => !/^z/.test(t.id)));
    S.news = { events: [{ ts: Date.parse(at("17:00")), impact: "High", country: "USD", title: "Confianza del consumidor" }] }; TKAPP.applyAcct(); S.lastView = null; TKAPP.render(); }, n);

  const nav = await page.evaluate(() => TKAPP.NAV_APPS.find(a => a[0] === "hoy")[2].map(x => x[1]).join()); ok(nav === "Inicio,Mi día,Noticias", "el menú de Hoy tiene Inicio, Mi día y Noticias", nav);
  await setOps(0); await wait(300); let s = await st();
  ok(s.m === "antes" && s.n === 1 && /15:30/.test(s.h1), "a las 15:00 se abre en «Antes de operar»", [s.m, s.h1]); ok(s.ox <= 0, "Antes: nada se sale de la pantalla", s.ox);
  let f = has(s, ["¿Cómo llegas hoy?", "Lo que hay hoy", "Confianza del consumidor", "Ayer hiciste", "Tu regla y tu compromiso", "Tu recordatorio", "Tu sesión", "Tu mejor hora", "Semáforo", "que antes perdías", "Tus normas de hoy", "Lejos de noticias"]); ok(!f.length, "Antes: está todo lo de Inicio y lo de prepararse", f);
  await page.click("[data-hyseen]"); await wait(200); await page.click(".hw-st [data-pcommit]"); await wait(400); s = await st(); ok(/2 de 3 listos/.test(s.txt) && /Te comprometiste/.test(s.txt), "ver las noticias y comprometerse marcan su paso", s.txt.slice(0, 200));

  await setOps(2); await at("16:20"); s = await st(); ok(s.m === "mientras" && /1 h 10 min/.test(s.h1), "a las 16:20 pasa sola a «Mientras operas»", [s.m, s.h1]); ok(s.ox <= 0, "Mientras: nada se sale", s.ox);
  f = has(s, ["2 de 3", "Aún puedes perder", "Semáforo", "Calentón", "Resultado de hoy", "Te queda 1 operación", "Pausa", "Registrar emoción", "Abrir el gráfico", "Operaciones de hoy", "EURUSD", "Tu regla de hoy", "Próximas noticias"]); ok(!f.length, "Mientras: está todo lo de Mi día", f);
  await page.click("[data-hypause]"); await wait(250); ok(/Estás en pausa/.test((await st()).txt), "la pausa se ve y se puede terminar"); if (await page.locator("[data-hypause]").count()) await page.click("[data-hypause]"); await wait(200); ok(!/Estás en pausa/.test((await st()).txt), "terminar la pausa");
  await page.click('[data-hym="antes"]'); await wait(200); await page.evaluate(() => { TKAPP.S.lastView = null; TKAPP.render(); }); ok((await st()).m === "antes", "puedes mirar otro momento y no se cambia solo");
  await at("16:50"); s = await st(); await page.click('[data-hym="mientras"]'); await wait(200); ok(/Noticia fuerte a las 17:00/.test((await st()).txt), "cerca de una noticia fuerte, avisa");
  await page.click('[data-hym="antes"]');

  await setOps(3); await at("19:00"); s = await st(); ok(s.m === "cerrar" && /2 de 3 dentro del plan/.test(s.h1), "al acabar el horario pasa a «Al cerrar»", [s.m, s.h1]); ok(s.ox <= 0, "Al cerrar: nada se sale", s.ox);
  f = has(s, ["moviste el stop", "La próxima vez", "Resultado del día", "Caída máxima", "Esperanza", "Dentro del plan", "Tu cierre", "Operaciones de hoy", "Con prisa", "22 min", "Emociones del día", "Resultado por símbolo", "Notas del día", "Escribir revisión"]); ok(!f.length, "Al cerrar: está todo el Informe diario", f);
  ok(!/escap|partida ganada/i.test(s.txt), "sin frases vacías");
  await page.click("[data-hyuse]"); ok(/comprueba que el stop/.test(await page.inputValue('[data-hyc="manana"]')), "el consejo se puede usar para mañana");
  await page.fill('[data-hyc="bien"]', "Esperé mi entrada"); await page.evaluate(() => { document.activeElement.blur(); TKAPP.S.lastView = null; TKAPP.render(); }); await wait(200); ok(await page.inputValue('[data-hyc="bien"]') === "Esperé mi entrada", "lo escrito no se pierde si la página se repinta");
  fail = true; await page.click("[data-hysave]"); await wait(700); ok(await page.inputValue('[data-hyc="bien"]') === "Esperé mi entrada" && !(await page.locator(".hw-ok").count()), "si no se puede guardar, no dice que está guardado y no borra lo escrito");
  fail = false; DB["d2026-12-22"] = { pre: { txt: "antes" }, close: { mejor: "lo de otro aparato" } }; await page.click("[data-hysave]"); await wait(700); const d = DB["d2026-12-22"];
  ok(d.close.bien === "Esperé mi entrada" && d.pre && d.close.mejor === "lo de otro aparato", "guardar el cierre no borra lo que ya había", d); ok(/cierre guardado/i.test((await st()).txt), "y se ve guardado");

  /* los huecos de «Mejorar»: sin la función no se ve nada; con ella, cada uno en su momento, y si falla no rompe la página */
  const hz = {}; await page.evaluate(() => { window.__mej = window.tkMejorarHoy; window.tkMejorarHoy = m => `<section class="hw-c" id="mejT">${m}</section>`; });
  for (const m of ["antes", "mientras", "cerrar"]) { await page.click(`[data-hym="${m}"]`); await wait(150); hz[m] = await page.evaluate(() => [...document.querySelectorAll("#mejT")].map(x => x.textContent).join() + (document.querySelector(".hw-les") ? "+les" : "")); }
  ok(hz.antes === "antes" && hz.mientras === "mientras" && hz.cerrar === "cierre", "los tres huecos de «Mejorar»", hz);
  await page.evaluate(() => { window.tkMejorarHoy = () => { throw 1; }; TKAPP.S.lastView = null; TKAPP.render(); }); ok(await page.locator(".hw-les").count() === 1, "si «Mejorar» falla, sigue el aprendizaje del día"); await page.evaluate(() => { window.tkMejorarHoy = window.__mej; });
  await page.click('[data-hyday="-1"]'); await wait(500); s = await st(); ok(s.day === "2026-12-21" && !s.tabs && await page.evaluate(() => location.hash) === "#informe/2026-12-21", "la flecha abre el día anterior, con su dirección", [s.day, s.tabs]); ok(s.ox <= 0 && /ese día/.test(s.txt), "otro día: su cierre y su informe", s.ox);
  await page.reload(); await page.waitForFunction(() => window.TKAPP && TKAPP.S.loaded && document.querySelector(".hw"), null, { timeout: 15000 }); await wait(500); ok((await st()).day === "2026-12-21", "al recargar sigue en ese día");
  await page.click(".hw-days a"); await wait(400); ok((await st()).day === "2026-12-22", "«Volver a hoy»");
  await to("noticias"); await to("hoy"); s = await st(); ok(s && s.day === "2026-12-22" && s.tabs, "la dirección antigua #hoy abre la página"); await to("noticias"); await page.evaluate(() => { TKAPP.S.repDay = "2026-12-21"; location.hash = "#informe"; }); await wait(400); s = await st(); ok(s && s.day === "2026-12-21" && s.m === "cerrar", "el día tocado en el Calendario se abre aquí", s && s.day);
  await to("hoy"); s = await st(); ok(s.day === "2026-12-22", "y #hoy siempre es hoy");

  await to("inicio"); const ini = await page.evaluate(() => ({ hw: !!document.querySelector(".hw"), home: !!document.querySelector(".f9, .hb-grid"), sw: document.querySelectorAll(".hx-sw button").length, ox: document.documentElement.scrollWidth - innerWidth }));
  ok(!ini.hw && ini.home && ini.sw >= 3 && ini.ox <= 0, "Inicio tiene su diseño de siempre y el botón para cambiarlo", ini);
  await page.evaluate(() => document.querySelector('.hx-sw [data-home3="grid"], .hx-sw [data-home="grid"]').click()); await wait(500); ok(await page.evaluate(() => !!document.querySelector('.hb-grid .hb-t[data-hc="hoy"]')), "los cuadros de Inicio, con el de Hoy");
  const e = errors.filter(x => !/TUNNEL|WebSocket|ERR_|50[03]|frankfurter|Failed to load resource/.test(x)); ok(!e.length, "sin errores", e.slice(0, 3));
  await browser.close(); console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS");
})().catch(e => { console.log("Error " + e.message.slice(0, 300) + "\nHAY FALLOS"); process.exit(1); });
