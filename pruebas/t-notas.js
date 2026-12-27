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
  await page.waitForSelector("[data-ntnew]"); await W(500); ok("sin hojas, invita a empezar", (await page.$$(".nt-c")).length === 0 && !(await page.$("#ntQ")));
  await page.evaluate(P => { const S = TKAPP.S; S.pages = P; S.pagesLoaded = true; S.lastView = null; TKAPP.render(); }, PAGES);
  await page.waitForSelector(".nt-c"); await W(500);
  ok("salen las hojas y no las páginas de texto", (await names()).join("|") === "Ruptura del martes|Niveles del oro|Lo que aprendí en la semana|Ideas sueltas", await names());
  ok("nada se sale de la pantalla", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await shot("notas");
  await menu("h3", "pin"); ok("fijar la sube arriba", (await names())[0] === "Lo que aprendí en la semana" && /Fijada/.test(await page.textContent(".nt-c small")), await names());
  await menu("h2", "name"); await page.keyboard.type("Oro: niveles"); await page.keyboard.press("Enter"); await W(150); ok("cambiar nombre", (await names()).includes("Oro: niveles"), await names());
  await menu("h1", "copy"); ok("duplicar", (await names()).includes("Ruptura del martes (copia)"), await names());
  await page.click("[data-ntm=h2]"); await shot("notas-opciones"); await page.keyboard.press("Escape"); ok("Escape cierra las opciones", !(await page.$(".nt-pop")));
  await page.fill("#ntQ", "dormi"); ok("el buscador encuentra también las páginas de texto", (await page.$$(".pgcard")).length === 1 && !(await names()).length); await page.fill("#ntQ", "oro"); ok("buscar una hoja", (await names()).length === 1, await names()); await page.fill("#ntQ", "");
  await page.click(".nt-old summary"); await W(150); await page.evaluate(() => document.querySelector(".nt-old").scrollIntoView({ block: "center" })); await shot("notas-antes");
  for (const [k, t] of [["dia", "Antes de empezar"], ["semana", "Repaso del"], ["libro", "Tu historia"], ["textos", "Chequeo antiguo"]]) { await page.evaluate(k => { location.hash = "#diario/" + k; }, k); await W(500); ok(`lo de antes: ${k}`, (await page.textContent("#main")).includes(t) && !!(await page.$(".nt-back"))); }
  await page.click("[data-djtab=hoy]"); await W(300); ok("las pestañas de antes siguen funcionando", /#diario\/dia$/.test(page.url())); await page.click(".nt-back"); await W(300);
  await page.click('[data-ntnew="chart"]'); await page.waitForSelector(".hj-stage"); await W(700); ok("empezar con un gráfico abre la hoja con su panel", (await page.textContent("body")).includes("Traer un gráfico a la hoja")); await shot("notas-grafico");
  await page.keyboard.press("Escape"); await page.click(".hj-back"); await page.waitForSelector("[data-ntnew]"); await W(300);
  const n = (await names()).length; await menu("h4", "del"); await W(200); await page.getByRole("button", { name: "Borrar", exact: true }).last().click(); await W(300); ok("quitar una hoja pregunta antes", (await names()).length === n - 1, await names());
  const E = errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_|frankfurter|503/.test(e)); ok("sin errores", !E.length, E.slice(0, 3));
  await browser.close(); console.log(bad ? "HAY FALLOS" : "TODO BIEN"); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("NO", e.message); process.exit(1); });
