// «Tu manual»: vacío, con reglas comprobadas, la respuesta de cada momento y la imagen. MOB=1, THEME=light, SHOT=/carpeta
const { open } = require("./harness"), { routeAll } = require("./mockcuentas");
const MOB = process.env.MOB === "1", SHOT = process.env.SHOT, TH = process.env.THEME || "dark", now = Date.now(), DAY = 864e5;
(async () => {
  const { browser, ctx, page, errors } = await open({ mobile: MOB, hash: "#manual", ls: { "tk-tipseen": 1, "tk-onb-done": 1 }, init: `try{localStorage.setItem("tk-theme","${TH}")}catch(e){}` });
  await routeAll(ctx); let doc = null, mal = false;
  await ctx.route(/rest\/v1\/docs/, async r => { const u = new URL(r.request().url()); if (r.request().method() === "GET" && u.searchParams.get("col") === "eq.mejorar") return mal ? r.fulfill({ status: 500, body: "" }) : r.fulfill({ json: doc ? { data: doc } : [] }); return r.fallback(); });
  const res = [], ok = (c, m, x) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m + (c || x == null ? "" : " → " + JSON.stringify(x))); }, wait = ms => page.waitForTimeout(ms), txt = () => page.innerText("#main"), ox = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const go = async () => { await page.reload(); await page.waitForFunction(() => window.TKAPP && TKAPP.S.loaded && document.querySelector("h1"), null, { timeout: 15000 }); await page.evaluate(t => { document.documentElement.dataset.theme = t; }, TH); await wait(1500); };
  const shot = async n => { if (SHOT) await page.screenshot({ path: `${SHOT}/manual-${n}-${MOB ? "m" : "pc"}-${TH}.png`, fullPage: true }); };
  await go(); ok(/Aún está en blanco/.test(await txt()) && await page.locator('.mn a[href="#mejorar"]').count() === 1, "sin reglas explica cómo se llena", (await txt()).slice(0, 300)); await shot("vacio");
  const e = (k, rule, txt, st, b, a, d, acct) => ({ k, rule, txt, st, acct: acct || "", start: now - (d + 20) * DAY, end: now - d * DAY, before: { n: b[1], bad: b[0], cost: b[2] }, after: { n: a[1], bad: a[0], cost: -1 } });
  doc = { cur: null, done: [], apart: {}, hist: [e("prisa", "Si pierdo una, bajo el lote a la mitad", "bajo el lote a la mitad", "no", [9, 14, -6.3], [6, 10], 60), e("prisa", "Si pierdo una, me levanto 10 minutos", "me levanto 10 minutos", "superada", [9, 14, -6.3], [2, 10], 30), e("mueves", "Si el precio se acerca a mi stop, <b>no lo toco</b>: ya decidí esa pérdida", "<b>no lo toco</b>: ya decidí esa pérdida", "superada", [8, 40, -4.1], [0, 22], 5), e("pasas", "Antes de cada entrada, uso la calculadora", "uso la calculadora", "cambiada", [5, 20, 1], [0, 2], 3)] };
  await go(); let t = await txt();
  ok(/Te funciona[\s\S]*me levanto 10 minutos[\s\S]*A ti no te funciona[\s\S]*bajo el lote a la mitad/.test(t), "lo que te sirve y lo que no, cada cosa en su sitio", t.slice(0, 900));
  ok(await page.locator(".mn h2 b, .mn h3 b").count() === 0 && /<b>no lo toco<\/b>/.test(t), "lo que escribe la persona no se cuela como código"); ok(/Sin comprobar/.test(t), "las que cambiaste antes de tiempo quedan aparte");
  ok(await page.locator("[data-mnsit]").count() === 2 && /Me levanto 10 minutos\.[\s\S]*antes, 9 de 14 veces; con esta regla, 2 de 10/.test(t), "«Acabo de perder» responde con tu regla y su prueba", t.slice(0, 500));
  await page.locator("[data-mnsit]").nth(1).click(); ok(/con esta regla, 0 de 22/.test(await page.innerText(".mn-ask")), "al cambiar de momento cambia la respuesta", await page.innerText(".mn-ask"));
  if (SHOT) { doc.hist.forEach(x => { x.rule = x.rule.replace(/<.?b>/g, ""); x.txt = x.txt.replace(/<.?b>/g, ""); }); await go(); await page.locator("[data-mnsit]").nth(1).click(); }
  ok(await ox() <= 0, "nada se sale", await ox()); await page.locator("[data-mnsit]").nth(0).click(); await shot("lleno");
  const im = await page.evaluate(() => new Promise(s => { const c = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (f, ...a) { s({ w: this.width, d: this.toDataURL("image/png") }); return c.call(this, f, ...a); }; document.querySelector("[data-mnimg]").click(); }));
  ok(im.w === 1080, "crea la imagen"); if (SHOT) require("fs").writeFileSync(`${SHOT}/manual-imagen.png`, Buffer.from(im.d.split(",")[1], "base64"));
  const er = errors.filter(x => !/TUNNEL|WebSocket|ERR_|50[03]|frankfurter|Failed to load resource/.test(x)); ok(!er.length, "sin errores", er.slice(0, 3));
  mal = true; await go(); await page.waitForSelector("[data-mnre]", { timeout: 20000 }); ok(/No se ha podido abrir/.test(await txt()), "si no carga, lo dice"); mal = false; await page.click("[data-mnre]"); await page.waitForSelector(".mn-ask", { timeout: 8000 }); ok(true, "y se puede probar otra vez");
  await browser.close(); console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS");
})().catch(e => { console.log("Error " + e.message.slice(0, 300) + "\nHAY FALLOS"); process.exit(1); });
