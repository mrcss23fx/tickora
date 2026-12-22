// Tus profesores (#profesores): quién lo ve, activarlos, que se presenten, que escriban, contestar, poner la regla, preguntar y parar.
// En móvil: MOB=1 node t-chat.js · con SHOT=carpeta guarda capturas (TEMA=light, en claro). No envía nada fuera: Supabase es de mentira
const { open } = require("./harness"), { routeAll, trades } = require("./mockcuentas");
const MOB = process.env.MOB === "1", SHOT = process.env.SHOT, TEMA = process.env.TEMA || "dark", now = Date.now(), DAY = 864e5, MIN = 6e4; let id = 0;
/* 10 días: pierde, vuelve a entrar a los 4 minutos y luego una buena. La última vez, hace unas horas */
const add = (at, mins, r) => { const op = 1.08; trades.push({ id: "c" + (++id), user_id: "00000000-0000-0000-0000-000000000001", source: "mt5", account: "5012345", broker: "FTMO", symbol: "EURUSD", side: "buy", volume: .5, open_time: new Date(at).toISOString(), close_time: new Date(at + mins * MIN).toISOString(), open_price: op, close_price: op + r * .001, sl: op - .001, tp: op + .002, sl_moved: false, profit: r * 50, commission: 0, swap: 0, currency: "USD", balance_at_open: 100000, risk_money: 500, risk_pct: .5, r, status: "closed", review: { strat: "e1" }, updated_at: new Date(at).toISOString() }); };
trades.length = 0; for (let d = 11; d >= 0; d--) { const b = now - d * DAY - 4 * 60 * MIN; add(b, 10, -1); add(b + 14 * MIN, 5, -1); add(b + 60 * MIN, 20, 2); } trades.reverse();
(async () => {
  const { browser, ctx, page, errors } = await open({ mobile: MOB, hash: "#inicio", ls: { "tk-tipseen": 1, "tk-onb-done": 1, "tk-acct": "", "bt-tema2": TEMA } });
  const db = {}; let falla = false; await routeAll(ctx); await page.emulateMedia({ colorScheme: TEMA });
  await page.addLocatorHandler(page.locator(".dj-sheet.in, .gd.in").first(), () => page.evaluate(() => document.querySelectorAll(".dj-sheet, .gd").forEach(x => x.remove())), { noWaitAfter: true });
  await ctx.route(/rest\/v1\/docs/, async r => {
    const q = r.request(), col = (new URL(q.url()).searchParams.get("col") || "").replace("eq.", "");
    if (q.method() !== "GET") { const b = [].concat(JSON.parse(q.postData() || "null"))[0]; if (b && /^(profes|mejorar)$/.test(b.col)) { if (falla) return r.fulfill({ status: 500, json: { message: "x" } }); db[b.col + "/" + b.id] = b.data; return r.fulfill({ status: 201, body: "" }); } return r.fallback(); }
    if (col === "profes") return r.fulfill({ json: ["cfg", "log", "chat"].filter(i => db["profes/" + i]).map(i => ({ id: i, data: db["profes/" + i] })) });
    if (col === "mejorar") return r.fulfill({ json: db["mejorar/ahora"] ? { data: db["mejorar/ahora"] } : [] });
    return r.fallback();
  });
  const res = [], ok = (c, m, x) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m + (c || x == null ? "" : " → " + JSON.stringify(x))); };
  const ready = () => page.waitForFunction(() => window.TKAPP && TKAPP.S.loaded && window.tkMejorarApi && tkMejorarApi.data(), null, { timeout: 20000 }), to = async (h, ms) => { await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(ms || 500); };
  const shot = async n => { if (!SHOT) return; await page.evaluate(() => { document.querySelectorAll(".gd").forEach(x => x.remove()); document.getElementById("toast").hidden = true; }); await page.screenshot({ path: `${SHOT}/${n}${MOB ? "-m" : ""}.png` }); }, all = () => page.locator(".pf-u.p").allInnerTexts(), last = async () => (await all()).pop(), quiet = () => page.waitForFunction(() => !document.querySelector(".pf-w"));
  /* en el móvil los botones van en una fila que se desliza: vale si deslizando se llega a todos */
  const ox = () => page.evaluate(() => { const w = document.documentElement.clientWidth; return [document.documentElement.scrollWidth - w, [...document.querySelectorAll(".pf *")].filter(e => { const r = e.getBoundingClientRect(); if (e.closest(".pf-a") && e !== e.closest(".pf-a")) { const c = e.closest(".pf-a"), b = c.getBoundingClientRect(); return r.right - b.right > c.scrollWidth - c.clientWidth - c.scrollLeft + 1; } return r.width && r.right > w + 1; }).length].join(); });
  const di = async t => { await page.locator(`[data-pfb="${t}"]`).click(); await page.waitForTimeout(150); await quiet(); await page.waitForTimeout(200); };

  await page.reload(); await ready(); await page.waitForTimeout(1200); await to("profesores", 900);
  ok(/#mejorar/.test(await page.evaluate(() => location.hash)) && !await page.evaluate(() => window.TkProfes), "quien no está en la prueba no tiene la página ni se le cargan los textos");
  ok(!await page.evaluate(() => TKAPP.NAV_APPS.some(a => a[2].some(x => x[0] === "profesores"))), "ni sale en su menú");

  db["profes/cfg"] = { prueba: true, from: "00:00", to: "23:59" }; await page.reload(); await ready(); await to("profesores", 1500);
  ok(/Te escriben cuando ven algo/.test(await page.locator(".mj-hero h2").innerText()) && /no personas/.test(await page.locator(".mj-hero").innerText()) && !db["profes/chat"], "antes de activarlos se explica qué son y nadie ha escrito"); ok(await ox() === "0,0", "nada se sale de la pantalla", await ox()); await shot("1-alta");
  await page.click("[data-pfon]"); await page.waitForTimeout(900);
  const H = db["profes/chat"].hilos; ok(Object.keys(H).filter(k => H[k].m.length).join() === "mente" && /^Hola, soy Vera/.test(H.mente.m[0].t), "al activarlos se presenta solo uno, el de lo que más cuesta", Object.keys(H)); await to("profesores", 500); await shot("2-lista");
  await to("profesores/mente", 500); ok(/^Hola, soy Vera, tu profesora de Mente/.test((await all())[0]), "Vera se presenta con su nombre", await all()); ok(await ox() === "0,0", "el chat cabe en la pantalla", await ox()); await shot("3-hola");
  await page.reload(); await ready(); await page.waitForTimeout(3500); await quiet();
  ok((await all()).length === 2 && /ya estabas dentro otra vez/.test(await last()) && !/Hola, soy/.test(await last()), "después escribe por lo que ha pasado hoy, sin volver a presentarse", await all()); ok(await page.locator(".pf-o a").count() >= 1 && /12 de 24/.test(await page.locator(".pf-n").innerText()), "y enseña el dato y deja abrir esas operaciones"); await shot("4-mensaje");
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await page.waitForTimeout(2200); ok((await all()).length === 2, "no escribe dos veces lo mismo");

  await di("Quería recuperarla"); ok(/Gracias por decírmelo/.test(await last()), "contesta a lo que le dices", await last()); await shot("5-respuesta");
  falla = true; await di("La pruebo"); ok(/No he podido guardarlo/.test(await last()) && !await page.evaluate(() => tkMejorarApi.data().cur), "si no se guarda la regla, lo dice y no se la inventa", await last()); falla = false;
  await di("La pruebo"); const cur = (db["mejorar/ahora"] || {}).cur || {}; ok(/Trato hecho/.test(await last()) && cur.k === "prisa" && cur.rule.txt === "me levanto 10 minutos" && cur.acct === "" && cur.base.bad === 12, "la regla queda puesta de verdad en Mejorar", cur); await shot("6-regla");
  ok(db["profes/log"].sent.filter(l => l.kind === "fallo" && l.answered && l.answer === "Quería recuperarla").length === 1, "y recuerda lo que contestaste");
  await page.fill("#pfI", "¿cómo voy?"); await page.press("#pfI", "Enter"); await page.waitForTimeout(150); await quiet(); await page.waitForTimeout(150); ok(/en 12 volviste a entrar/.test(await last()), "se le puede preguntar escribiendo", await last()); ok(await page.evaluate(() => document.activeElement.id === "pfI" && !document.activeElement.value), "y se puede seguir escribiendo");
  await page.fill("#pfI", "<img src=x onerror=alert(1)>"); await page.press("#pfI", "Enter"); await page.waitForTimeout(150); await quiet(); ok(await page.locator(".pf-b img").count() === 0, "lo que se escribe nunca se ejecuta"); ok(await ox() === "0,0", "sigue cabiendo", await ox());
  await to("mejorar", 600); ok(/me levanto 10 minutos/.test(await page.locator(".mj-hero").innerText()), "«Mejorar» enseña la misma regla");
  db["profes/chat"].hilos.mente.leido = 0; await page.reload(); await ready(); await to("hoy", 1500); ok(/te ha escrito/.test(await page.locator(".mj-hoy .tr-k").first().innerText().then(x => x.toLowerCase())), "en Mi día avisa de los que aún no has leído"); await shot("7-hoy");
  await to("profesores/riesgo", 1200); ok(/Hola, soy Bruno/.test(await all().then(x => x[0])), "al abrir otro chat, ese profesor se presenta"); await page.fill("#pfI", "¿a que hora me va mejor?"); await page.press("#pfI", "Enter"); await page.waitForTimeout(150); await quiet(); ok(/donde mejor te ha ido|No me lo voy a inventar/.test(await last()), "entiende preguntas escritas a su manera", await last()); await page.fill("#pfI", "¿y la paciencia?"); await page.press("#pfI", "Enter"); await page.waitForTimeout(150); await quiet(); ok(await page.locator('.pf-u a[href="#profesores/mente"]').count() === 1, "y te manda con quien más sabe de eso"); await shot("9-otro"); await di("¿Cuál es mi regla?"); ok(/una de Vera/.test(await last()), "y saben lo que llevan los demás", await last()); await shot("8-bruno");
  await to("profesores", 500); await page.click(".pf-j summary"); await page.click("[data-pfoff]"); await page.waitForTimeout(500); ok(db["profes/cfg"].on === false && await page.locator("[data-pfon]").count() === 1, "se pueden parar con un botón");
  const E = errors.filter(e => !/Failed to load|net::|status of 500|WebSocket/.test(e)); ok(!E.length, "sin errores", E); await browser.close(); console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS"); process.exit(res.every(Boolean) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
