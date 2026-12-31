// «Tus objetivos»: varios en cada plazo (añadir, editar, quitar, guardar y volver a abrir). MOB=1, THEME=light, SHOT=/carpeta
const { open } = require("./harness"), { routeAll } = require("./mockcuentas");
const MOB = process.env.MOB === "1", SHOT = process.env.SHOT, TH = process.env.THEME || "dark";
const dia = n => { const d = new Date(Date.now() - n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
(async () => {
  const { browser, ctx, page, errors } = await open({ mobile: MOB, hash: "#inicio", ls: { "tk-tipseen": 1, "tk-onb-done": 1 }, init: `try{localStorage.setItem("tk-theme","${TH}")}catch(e){}` });
  await routeAll(ctx); let doc = null, mal = false;
  await ctx.route(/rest\/v1\/docs/, async r => {
    const q = r.request(), u = new URL(q.url());
    if (q.method() === "GET" && /metas/.test(u.searchParams.get("col") || "")) return r.fulfill({ json: (doc ? [{ col: "metas", id: "obj", data: doc }] : []).concat([1, 2, 3].map(n => ({ col: "plandia", id: "d" + dia(n), data: {} }))) });
    if (q.method() === "POST") { const d = JSON.parse(q.postData()); if (d.col === "metas") { if (mal) return r.fulfill({ status: 500, json: { message: "x" } }); doc = d.data; return r.fulfill({ status: 201, json: [] }); } }
    return r.fallback();
  });
  const res = [], ok = (c, m, x) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m + (c || x == null ? "" : " → " + JSON.stringify(x))); }, wait = ms => page.waitForTimeout(ms);
  const go = async () => { await page.reload(); await page.waitForFunction(() => window.TKAPP && TKAPP.S.loaded && TKAPP.S.goalsLoaded, null, { timeout: 15000 }); await page.evaluate(t => { document.documentElement.dataset.theme = t; }, TH); await wait(1200); };
  const abre = async () => { if (await page.locator(".gt:visible").count()) await page.locator(".gt:visible").first().click(); else { await page.locator("[data-navd]:visible").first().click(); await wait(400); await page.click(".nv-me [data-goals]"); } await page.waitForSelector(".gld.in"); await wait(400); }, guarda = async () => { await page.click("[data-gsave]"); await page.waitForSelector(".gld", { state: "detached" }); };
  const shot = async n => { if (SHOT) { await wait(1500); await page.screenshot({ path: `${SHOT}/objetivos-${n}-${MOB ? "movil" : "ordenador"}${TH === "light" ? "-claro" : ""}.png` }); } };
  const on = '.gl-i.on [data-f="t"]', cabe = () => page.evaluate(() => [...document.querySelectorAll(".gld .xdr-b, .gld .xdr-b *")].every(e => e.closest("svg") || e.getBoundingClientRect().right <= innerWidth + 1) && document.documentElement.scrollWidth <= innerWidth);

  await go(); await abre();
  ok(await page.locator(on).count() === 1, "la primera vez sale uno listo para escribir"); await page.click("[data-gsave]"); ok(!doc && await page.locator(".gld").count() === 1, "vacío no guarda nada");
  await page.fill(on, "Uno"); await page.click('[data-gadd="c"]'); await page.fill(on, "Dos <b>x</b>"); await page.click('[data-gadd="l"]'); await page.fill(on, "Lejos"); await guarda();
  ok(doc.c.t === "Uno" && doc.mas.length === 1 && doc.mas[0].k === "c" && doc.l.t === "Lejos" && !doc.m, "guarda dos a corto y uno a largo", doc);

  // uno de antes (sin «mas»), otro ya terminado y otro en marcha
  doc = { c: { t: "Cumplir mi plan 5 días seguidos", why: "Demostrarme que soy constante", days: 7, target: 21, start: dia(3) }, m: { t: "Terminado", why: "", days: 30, target: 90, start: dia(50) }, l: { t: "Conseguir mi cuenta fondeada", why: "", days: 90, target: 270, start: dia(20) } };
  const viejo = JSON.stringify(doc); await go(); await abre();
  ok(await page.locator(".gv-g .gb-r").count() === 3, "los objetivos de antes siguen ahí");
  await page.click('[data-gadd="m"]'); ok(await page.evaluate(() => document.activeElement.dataset.f === "t" && document.activeElement.value === ""), "«Añadir» abre uno nuevo listo para escribir");
  await page.click('.gl-i.on [data-fill="t"] >> nth=0'); await page.click('.gl-i.on [data-days="60"]'); await shot("editar"); ok(await cabe(), "al editar nada se sale");
  await page.click('[data-gadd="c"]'); await page.fill(on, "Hacer el chequeo cada día"); await page.click('[data-gadd="c"]'); await page.fill(on, "No pasar mi límite ni una vez"); await guarda();
  const v = JSON.parse(viejo); ok(["c", "m", "l"].every(k => doc[k].start === v[k].start && doc[k].t === v[k].t), "añadir no reinicia los que ya había, ni el terminado", doc);
  ok(doc.mas.length === 3 && doc.mas.every(g => g.start === dia(0)) && doc.mas.find(g => g.k === "m").days === 60, "los nuevos empiezan hoy, con su plazo", doc.mas);
  ok(await page.locator("[data-gtop] .gt-i").count() === 3, "en las barras pequeñas sigue habiendo una barra por plazo");
  await go(); await abre(); const t = await page.innerText(".gld"); ok(/Corto plazo[\s\S]*5 días seguidos[\s\S]*chequeo cada día[\s\S]*ni una vez[\s\S]*Medio plazo[\s\S]*Largo plazo/.test(t), "al volver salen todos, por plazos", t); await shot("ver"); ok(await cabe(), "al verlos nada se sale");

  await page.click("[data-gedit]"); await page.locator("[data-gopen]").nth(0).click(); await page.click("[data-gdel]");
  mal = true; await page.click("[data-gsave]"); await wait(600); ok(await page.locator(".gld [data-gsave]:enabled").count() === 1, "si falla al guardar, no se cierra ni se pierde"); mal = false; await guarda();
  ok(doc.c.t === "Hacer el chequeo cada día" && doc.mas.filter(g => g.k === "c").length === 1, "al quitar el primero, sube el siguiente", doc);
  await abre(); await page.click("[data-gedit]"); await page.locator('[data-k="m"] [data-gopen]').nth(0).click(); await page.click("[data-gagain]"); await guarda(); ok(doc.m.t === "Terminado" && doc.m.start === dia(0), "uno terminado se puede empezar otra vez", doc.m);
  await abre(); await page.click("[data-gedit]"); for (let i = 0; i < 3; i++) { await page.click('[data-gadd="c"]'); await page.fill(on, "Más " + i); } ok(await page.locator('[data-gadd="c"]').count() === 0 && /Ya tienes 5/.test(await page.innerText('[data-k="c"]')), "hasta 5 en cada plazo, y lo dice");
  const er = errors.filter(x => !/TUNNEL|WebSocket|ERR_|50[03]|frankfurter|Failed to load resource/.test(x)); ok(!er.length, "sin errores", er.slice(0, 3));
  await browser.close(); console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS");
})().catch(e => { console.log("Error " + e.message.slice(0, 500) + "\nHAY FALLOS"); process.exit(1); });
