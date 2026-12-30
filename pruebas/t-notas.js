// Diario › Notas: la lista de hojas, sus opciones y que lo de antes sigue estando. MOB=1 en móvil; SHOT=carpeta guarda capturas; THEME=light en claro.
const { open } = require("./harness"), MOB = !!process.env.MOB, SHOT = process.env.SHOT, THEME = process.env.THEME;
let bad = 0; const ok = (n, c, x) => { console.log(c ? "OK" : "NO", n, c ? "" : x === undefined ? "" : JSON.stringify(x)); if (!c) bad++; };
(async () => {
  const now = Date.now(), day = 864e5, T = (x, y, v, c = "tinta", s = 26) => ({ t: "text", x, y, w: 420, s, c, v });
  const line = (y0, k) => { const p = []; for (let i = 0; i < 40; i++) p.push(i * 11, y0 - i * k + Math.sin(i / 2.2) * 26); return p.map(Math.round); };
  const hoja = (id, title, ago, paper, it) => ({ id, title, html: `<p>${(it.find(i => i.t === "text") || { v: "" }).v}</p>`, created: now - ago * day, updated: now - ago * day, hoja: { v: 2, bg: "liso", paper, it } });
  const PAGES = [
    hoja("h1", "Ruptura del martes", 0, "app", [T(0, -120, "Esperar el retroceso"), { t: "pen", c: "morado", w: 5, p: line(150, 4) }, { t: "lvl", c: "azul", x: 0, y: 40, w: 440, v: "Máximo de la mañana", d: 1 }]),
    hoja("h2", "Niveles del oro", 2, "crema", [T(0, -90, "Zona de compra"), { t: "zone", c: "agua", x: 0, y: 60, w: 430, h: 60, v: "" }, { t: "pen", c: "tinta", w: 4, p: line(170, 2) }]),
    hoja("h3", "Lo que aprendí en la semana", 4, "noche", [T(0, 0, "• Menos entradas\n• Parar a la hora\n• Stop siempre puesto")]),
    hoja("h4", "", 45, "menta", [T(0, 0, "Ideas sueltas")]),
    { id: "t1", title: "Chequeo antiguo", html: "<p>Dormí bien</p>", created: now - 60 * day, updated: now - 60 * day, cover: "tema" }];
  const { browser, page, errors } = await open({ mobile: MOB, hash: "#diario", ls: Object.assign({ "tk-onb-done": 1, "tk-sidehint": 1 }, THEME ? { "bt-tema2": THEME } : {}) });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const W = ms => page.waitForTimeout(ms), shot = async (n, full) => { if (SHOT) await page.screenshot({ path: `${SHOT}/${n}-${MOB ? "movil" : "ordenador"}${THEME ? "-claro" : ""}.png`, fullPage: !!full }); };
  const names = () => page.$$eval(".nt-c a>b", L => L.map(x => x.textContent));
  const menu = async (id, k) => { await page.click(`[data-ntm=${id}]`); await page.click(`.nt-pop [data-k=${k}]`); await W(150); };
  await page.waitForSelector("[data-ntnew]"); await W(500); await shot("notas-vacia"); ok("sin hojas, invita a empezar", (await page.$$(".nt-c")).length === 1 && !!(await page.$(".nt-add")) && !(await page.$("#ntQ")));
  await page.evaluate(P => { const S = TKAPP.S; S.pages = P; S.pagesLoaded = true; S.lastView = null; TKAPP.render(); }, PAGES);
  await page.waitForSelector(".nt-c"); await W(500);
  ok("salen las hojas y no las páginas de texto", (await names()).join("|") === "Ruptura del martes|Niveles del oro|Lo que aprendí en la semana|Ideas sueltas", await names());
  ok("nada se sale de la pantalla", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await shot("notas");
  await menu("h3", "pin"); ok("fijar la sube arriba", (await names())[0] === "Lo que aprendí en la semana" && /Fijada/.test(await page.textContent(".nt-c a small")), await names());
  await menu("h2", "name"); await page.keyboard.type("Oro: niveles"); await page.keyboard.press("Enter"); await W(150); ok("cambiar nombre", (await names()).includes("Oro: niveles"), await names());
  await menu("h1", "copy"); ok("duplicar", (await names()).includes("Ruptura del martes (copia)"), await names());
  await page.click("[data-ntm=h2]"); await shot("notas-opciones"); await page.keyboard.press("Escape"); ok("Escape cierra las opciones", !(await page.$(".nt-pop")));
  await page.fill("#ntQ", "dormi"); ok("el buscador encuentra también las páginas de texto", (await page.$$(".pgcard")).length === 1 && !(await names()).length); await page.fill("#ntQ", "oro"); ok("buscar una hoja", (await names()).length === 1, await names()); await page.fill("#ntQ", "");
  await page.click(".nt-old summary"); await W(150); await page.evaluate(() => document.querySelector(".nt-old").scrollIntoView({ block: "center" })); await shot("notas-antes");
  for (const [k, t] of [["dia", "Antes de empezar"], ["semana", "Repaso del"], ["libro", "Tu historia"], ["textos", "Chequeo antiguo"]]) { await page.evaluate(k => { location.hash = "#diario/" + k; }, k); await W(500); ok(`lo de antes: ${k}`, (await page.textContent("#main")).includes(t) && !!(await page.$(".nt-back"))); }
  await page.click("[data-djtab=hoy]"); await W(300); ok("las pestañas de antes siguen funcionando", /#diario\/dia$/.test(page.url())); await page.click(".nt-back"); await W(300);
  const its = () => page.evaluate(() => TK_HOJA.live.items);
  await page.evaluate(() => { TK_NOTAS.on = TkKits.LIST.map(x => x[0]); location.hash = "#hoy"; }); await W(300); // las preparadas están guardadas hasta que les toque: se enseñan solo para probarlas
  const start = async k => { await page.evaluate(() => { location.hash = "#diario"; }); await page.waitForSelector("[data-ntnew]"); await W(250); await page.click(`[data-ntnew="${k}"]`); await page.waitForSelector(".hj-stage"); await W(500); };
  const tapOn = async re => { // toca el principio del primer texto que encaje
    const q = await page.evaluate(s => { const r = new RegExp(s), i = TK_HOJA.live.items.find(x => x.t === "text" && r.test(x.v || x.ph)), v = TK_HOJA.live.view, b = document.querySelector(".hj-stage").getBoundingClientRect(); return [b.left + (i.x + 7) * v.Z + v.ox, b.top + (i.y + 9) * v.Z + v.oy]; }, re);
    await (MOB ? page.touchscreen.tap(...q) : page.mouse.click(...q)); await W(200);
  };
  await start("chart"); ok("«Analizar un gráfico» pregunta cuál", (await page.textContent("body")).includes("Traer un gráfico a la hoja"));
  await page.click(".xmodal [data-go]"); await W(1200); let A = await its(); ok("trae las velas y las notas", A.some(i => i.sym) && A.filter(i => i.ph).length === 3, A.map(i => i.t)); await shot("notas-grafico");
  await start("plan"); A = await its(); await shot("notas-plan"); ok("plan del día con tus límites", A.some(i => /Máximo|Arriesgo/.test(i.v || "")), A.length);
  const lim = L => L.find(i => i.v === "Mis límites").y, y0 = lim(A);
  await tapOn("^Sueño"); ok("un toque en un hueco y escribes", (await page.$$("textarea.hj-ed")).length === 1);
  for (const w of ["Uno", "Dos", "Tres", "Cuatro", "Cinco", "Seis", "Siete"]) { await page.keyboard.type(w); await page.keyboard.press("Enter"); }
  await page.keyboard.press("Escape"); await W(150); A = await its(); ok("se guarda lo escrito y lo de debajo baja", A.some(i => (i.v || "").startsWith("Uno")) && lim(A) > y0 + 20, [y0, lim(A)]);
  await page.click('[data-a="fit"]'); await W(150); await tapOn("^☐ Está"); ok("un toque marca la casilla", (await its()).some(i => (i.v || "").startsWith("☑ Está")));
  for (const k of ["semana", "patron", "ejemplo"]) { await start(k); await shot("notas-" + k); ok("hoja preparada: " + k, (await its()).length > 6); }
  await start("trade"); await W(400); ok("sin operaciones, ofrece un gráfico", (await page.$$(".xmodal")).length === 1); await page.keyboard.press("Escape"); await W(150);
  await page.evaluate(() => { location.hash = "#diario"; }); await W(400); const n0 = (await names()).length;
  await start(""); await shot("notas-en-blanco"); await page.click(".hj-back"); await page.waitForSelector("[data-ntnew]"); await W(300); ok("una hoja en blanco sin tocar no se queda guardada", (await names()).length === n0, await names());
  await start(""); await page.keyboard.type("[] Uno"); await page.keyboard.press("Enter"); await page.keyboard.type("Dos"); await page.keyboard.press("Enter"); await page.keyboard.press("Escape"); await W(150);
  ok("la lista sigue sola", (await its())[0].v.split("\n").join("|") === "☐ Uno|☐ Dos", (await its())[0]);
  await page.click(".hj-back"); await page.waitForSelector("[data-ntnew]"); await W(300);
  const n = (await names()).length; await menu("h4", "del"); await W(200); await page.getByRole("button", { name: "Borrar", exact: true }).last().click(); await W(300); ok("quitar una hoja pregunta antes", (await names()).length === n - 1, await names());
  const E = errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_|frankfurter|503/.test(e)); ok("sin errores", !E.length, E.slice(0, 3));
  await browser.close(); console.log(bad ? "HAY FALLOS" : "TODO BIEN"); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("NO", e.message); process.exit(1); });
