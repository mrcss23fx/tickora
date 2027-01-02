// «Conectar MetaTrader»: la guía paso a paso, el código, el aviso solo de «Conectado», sin señal y solo móvil. MOB=1, THEME=light, SHOT=/carpeta
const { open } = require("./harness"), { routeAll } = require("./mockcuentas");
const MOB = process.env.MOB === "1", SHOT = process.env.SHOT, TH = process.env.THEME || "dark";
(async () => {
  const { browser, ctx, page, errors } = await open({ mobile: MOB, hash: "#conectar", ls: { "tk-tipseen": 1, "tk-onb-done": 1 }, init: `try{localStorage.setItem("tk-theme","${TH}")}catch(e){}` });
  await routeAll(ctx); let keys = [], claim = false;
  const key = (k, min, account) => ({ key_hash: k, created_at: new Date().toISOString(), last_seen: min == null ? null : new Date(Date.now() - min * 6e4).toISOString(), last_info: min == null ? null : { version: "2.21", account, broker: "Bróker de ejemplo", currency: "USD" } });
  await ctx.route(/rest\/v1\/bridge_keys/, r => r.fulfill({ json: keys })); await ctx.route(/rpc\/bridge_pair_claim/, r => r.fulfill({ json: claim }));
  const res = [], ok = (c, m, x) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m + (c || x == null ? "" : " → " + JSON.stringify(x))); }, wait = ms => page.waitForTimeout(ms), txt = () => page.innerText("#main"), ox = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const go = async h => { if (h) await page.evaluate(x => { location.hash = x; }, h); await page.reload(); await page.waitForFunction(() => window.TKAPP && TKAPP.S.loaded && document.querySelector("h1"), null, { timeout: 15000 }); await page.evaluate(t => { document.documentElement.dataset.theme = t; }, TH); await wait(900); };
  const shot = async n => { if (SHOT) { await wait(300); await page.screenshot({ path: `${SHOT}/conectar-${n}-${MOB ? "m" : "pc"}-${TH}.png`, fullPage: true }); } };
  await go(); ok(/Aún no está conectado/.test(await txt()), "dice claro que no está conectado", (await txt()).slice(0, 200));
  if (MOB) ok(/¿Dónde usas MetaTrader\?/.test(await txt()), "en el móvil pregunta dónde lo usas");
  await page.click('[data-cxos="mac"]');
  // las de fondeo: se pregunta antes de enseñar los pasos
  const no = () => page.click('[data-fd="no"]'); ok(/¿Es una cuenta de una empresa de fondeo\?/.test(await txt()) && !await page.locator(".cx-s").count(), "antes de los pasos pregunta si es de fondeo"); await shot("fondeo0");
  await page.click('[data-fd="yes"]'); ok(/podrías perder la cuenta/.test(await txt()) && !await page.locator(".cx-s").count(), "si lo es, avisa y todavía no enseña los pasos"); await page.selectOption("[data-fdfirm]", "fundednext"); ok(/50\.000/.test(await page.innerText(".cx-fn")) && await page.getAttribute(".cx-fn a", "href") === "https://help.fundednext.com/en/articles/8020763-is-ea-allowed-in-fundednext", "enseña lo que dice su empresa, con el enlace"); ok(await ox() <= 0, "el aviso cabe en la pantalla", await ox()); await shot("fondeo1");
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {}); await page.click('[data-fdcopy="en"]'); await wait(200); ok(/trading journal/.test(await page.evaluate(() => navigator.clipboard.readText().catch(() => getSelection().toString()))), "copia la pregunta para la empresa");
  await go(); ok(/Pregunta antes/.test(await txt()) && await page.inputValue("[data-fdfirm]") === "fundednext", "al volver otro día sigue en el aviso, con su empresa"); await page.click('[data-fd="ok"]'); ok(await page.locator(".cx-s").count() === 1, "con el sí de su empresa, siguen los pasos");
  await page.evaluate(() => { TKAPP.S.cx.fund = null; TKAPP.S.lastView = null; TKAPP.render(); }); await no(); ok(await page.locator(".cx-s").count() === 1, "si no es de fondeo, los pasos salen al momento"); if (MOB) ok(/se hacen en el ordenador/.test(await txt()), "y avisa de que se hace en el ordenador");
  const n = await page.locator(".cx-p button").count(), T = [];
  for (let i = 0; i < n; i++) { T.push(await page.innerText(".cx-tx h2")); ok(await ox() <= 0, `paso ${i + 1}: ${T[i]}`, await ox()); await shot("paso" + (i + 1)); if (i < n - 1) await page.click(".cx-tx .mj-b.pri[data-cxgo]"); }
  ok(new Set(T).size === n && /código/.test(T[n - 1]), "los pasos van en orden hasta el código", T);
  await go(); ok(/código/i.test(await page.innerText(".cx-tx h2")), "al volver sigue por donde ibas");
  await page.fill("#cxCode", "111 222"); await page.click("#cxForm button"); await wait(500); ok(await page.locator("#cxCode").count() === 1 && await page.inputValue("#cxCode") === "111 222", "con un código malo no se pierde el sitio");
  claim = true; keys = [key("n1", null)]; await page.click("#cxForm button"); await page.waitForSelector(".cx-wait, .tr-ms", { timeout: 4000 }); ok(/Esperando la/i.test(await txt()), "código bueno: espera la señal", (await txt()).slice(0, 300)); await shot("esperando");
  keys = [key("n1", 0, "70001234")]; await page.waitForFunction(() => /MetaTrader está conectado/.test(document.querySelector("#main").innerText), null, { timeout: 9000 }); ok(true, "se da cuenta solo de que ya está conectado"); await wait(3500); await shot("conectado");
  await page.click("[data-cxadd]"); ok(/una cuenta más/.test(await txt()) && await page.locator(".cx-fd").count() === 1, "se puede conectar otra, y vuelve a preguntar si es de fondeo"); await no(); keys = [key("n2", 0, "70005678"), keys[0]];
  for (let i = 0; i < n - 1; i++) await page.click(".cx-tx .mj-b.pri[data-cxgo]");
  await page.waitForFunction(() => /MetaTrader está conectado/.test(document.querySelector("#main").innerText), null, { timeout: 9000 }); ok(/70005678/.test(await page.innerText(".tr-ms")), "y enseña la nueva", await page.innerText(".tr-ms"));
  keys = [key("n1", 3000, "70001234")]; await go(); ok(/no responde/.test(await txt()), "sin señal: dice qué mirar"); await shot("sinsenal");
  keys = []; await go(); await page.click('[data-cxos="phone"]'); ok(/La app del móvil no deja añadir programas/.test(await txt()) && await ox() <= 0, "solo móvil: explica las dos formas"); await shot("movil");
  await page.click("[data-cxup]"); await wait(900); ok(/#bienvenida/.test(page.url()) && await page.locator("input[type=file]").count() > 0, "lleva a subir el informe");
  await go("#ajustes"); ok(await page.locator('#mt5 a[href="#conectar"]').count() === 1 && await page.locator("#newKey").count() === 1, "Ajustes enseña el estado y el botón"); await shot("ajustes");
  const er = errors.filter(x => !/TUNNEL|WebSocket|ERR_|50[03]|frankfurter|Failed to load resource/.test(x)); ok(!er.length, "sin errores", er.slice(0, 3));
  await browser.close(); console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS");
})().catch(e => { console.log("Error " + e.message.slice(0, 400) + "\nHAY FALLOS"); process.exit(1); });
