// Los profesores (servidor) y «Mejorar» (la app de verdad, en el navegador) tienen que dar los mismos números.
// Mete 120 historiales inventados en la app, lee lo que enseña «Mejorar» y lo compara con lo que calcula el servidor. No envía nada.
const tz = process.env.HORA || "Europe/Madrid"; // la hora del navegador. El servidor usa la del perfil (docs › guardian › tz). Prueba también HORA=America/Bogota
const { open } = require("./harness"), { routeAll } = require("./mockcuentas"), { trader } = require("../tests/profes-datos.js");
require("../mejorar-motor.js"); require("../reglas.js"); require("../profesores-voz.js"); require("../profesores-motor.js");
(async () => {
  const S = await import("../supabase/functions/profesores/servidor.mjs"), P = globalThis.TkProfes;
  const { browser, ctx, page, errors } = await open({ tz, hash: "#mejorar", ls: { "tk-tipseen": 1, "tk-onb-done": 1, "tk-acct": "" } }); await routeAll(ctx);
  await ctx.route(/rest\/v1\/docs/, r => new URL(r.request().url()).searchParams.get("col") === "eq.mejorar" && r.request().method() === "GET" ? r.fulfill({ json: [] }) : r.fallback());
  await ctx.route(/functions\/v1\/velas/, r => r.fulfill({ status: 500, json: { error: "x" } })); // el servidor no tiene velas: aquí tampoco
  await page.reload(); await page.waitForFunction(() => window.TKAPP && TKAPP.S.loaded && window.tkMejorarHoy && document.querySelector(".mj-hero"), null, { timeout: 20000 });
  const tarde = new Date(); if (tarde.getUTCHours() < 17) tarde.setUTCDate(tarde.getUTCDate() - 1); tarde.setUTCHours(17, 0, 0, 0); // acaba de operar por la tarde
  let bad = 0, top = 0, none = 0;
  for (let s = 1; s <= 120; s++) {
    const now = Date.now(), u = trader(s, +tarde, 60); u.docs.push({ col: "guardian", id: "cfg", data: { tz } });
    const app = await page.evaluate(u => {
      const A = TKAPP, S = A.S, D = c => u.docs.filter(d => d.col === c); S.allTrades = u.trades; S.accts = D("acct").map(d => Object.assign({ id: d.id }, d.data)); S.planDoc = D("v1")[0].data; S.basePlan = A.effectivePlan(); S.acctSel = "";
      S.consents = Object.assign({}, S.consents, { health: true }); S.mente = {}; D("mente").forEach(d => { S.mente[d.id.slice(1)] = d.data; }); S.menteLoaded = true; A.applyAcct();
      S.lastView = null; A.render(); const e = document; const t = q => { const x = e.querySelector(q); return x ? x.textContent.replace(/\s+/g, " ") : ""; }; return { h: t(".mj-hero"), f: [...e.querySelectorAll(".mj-f small")].map(x => x.textContent) };
    }, u);
    const a = P.look(S.toCtx(Object.assign({ complete: true, channel: "tickora", now }, u))).a, f = a.top[0], T = P.T, num = v => TkRules.nf(Math.abs(v), 1);
    const list = ["analisis", "entrada", "riesgo", "salida", "mente"].flatMap(z => a.list.filter(x => x.a === z)), ok1 = !f ? !/Pasó en/.test(app.h) : app.h.includes(`Pasó en ${f.bad} de ${f.n} ${T[f.k].oc}.`) && app.h.replace(/,0 R/g, " R").includes(num(f.cost) + " R") && (!f.rest.n || app.h.includes(f.rest.n === 1 ? "La otra" : `Las otras ${f.rest.n}`));
    const ok2 = app.f.length === list.length && list.every((x, i) => !x.n || (TkMejorar.F[x.k].dicho && !x.bad) || app.f[i].startsWith(`${x.bad} de ${x.n} ${T[x.k].oc}`)); if (f) top++; else none++;
    if (!ok1 || !ok2) { bad++; if (bad < 4) console.log("NO  historial", s, app, f && [f.k, f.bad, f.n, f.cost, f.rest], list.map(x => [x.k, x.bad, x.n])); }
  }
  console.log(`${bad ? "NO " : "OK "} 120 historiales (${top} con un fallo que se repite, ${none} sin él): ${bad} distintos de «Mejorar» · hora ${tz}`); console.log("errores:", errors.filter(e => !/Failed to load|net::/.test(e)));
  await browser.close(); console.log(bad ? "HAY FALLOS" : "TODO BIEN"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
