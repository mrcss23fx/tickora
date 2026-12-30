// Hoja libre del cuaderno: dibujar, escribir, elementos, gráfico real, deshacer, guardar y volver. MOB=1 en móvil; SHOT=carpeta guarda capturas.
const { open, setRest } = require("./harness"), MOB = !!process.env.MOB, SHOT = process.env.SHOT;
let bad = 0; const ok = (n, c, x) => { console.log(c ? "OK" : "NO", n, c ? "" : x === undefined ? "" : JSON.stringify(x)); if (!c) bad++; };
(async () => {
  const now = Date.now(), iso = t => new Date(t).toISOString();
  setRest({ "/rest/v1/trades": [{ id: "t1", user_id: "u", symbol: "NAS100", side: "buy", status: "closed", open_time: iso(now - 5 * 36e5), close_time: iso(now - 4 * 36e5), open_price: 20915, close_price: 20935, sl: 20895, tp: 20955, r: 1, volume: 1 }] });
  const { browser, page, errors } = await open({ mobile: MOB, hash: "#diario", ls: { "tk-onb-done": 1, "tk-sidehint": 1 } });
  await page.emulateMedia({ reducedMotion: "reduce" }); // el fondo animado hace la prueba lentísima sin tarjeta gráfica
  const saves = []; page.on("request", r => { if (r.method() === "POST" && /\/rest\/v1\/docs/.test(r.url())) try { const d = JSON.parse(r.postData()); if (d.col === "page") saves.push(d); } catch (e) { /* otra cosa */ } });
  const W = ms => page.waitForTimeout(ms), shot = async n => { if (SHOT) await page.screenshot({ path: `${SHOT}/${n}-${MOB ? "movil" : "ordenador"}.png` }); }, items = () => page.evaluate(() => TK_HOJA.live.items), last = async () => (await items()).at(-1), view = () => page.evaluate(() => TK_HOJA.live.view);
  await page.waitForSelector("[data-ntnew]"); await W(600); await shot("0-notas");
  await page.click(".nt-add"); await page.waitForSelector(".hj-stage"); await W(400);
  const B = await page.locator(".hj-stage").boundingBox(), at = (x, y) => [B.x + B.width * x, B.y + B.height * y];
  const drag = async (pts) => { await page.mouse.move(...at(...pts[0])); await page.mouse.down(); for (const q of pts.slice(1)) await page.mouse.move(...at(...q), { steps: 6 }); await page.mouse.up(); await W(40); };
  const tap = async (x, y) => { MOB ? await page.touchscreen.tap(...at(x, y)) : await page.mouse.click(...at(x, y)); await W(80); };
  const el = async (g, sel) => { await page.click(`[data-t=${g}]`); await page.click(`.hj-pop ${sel}`); };
  const ana = async (cat, k) => { await page.click("[data-t=ana]"); await page.click(`.hj-pop [data-cat="${cat}"]`); await page.click(`.hj-ls [data-p="${k}"]`); };
  ok("la hoja cabe entera en la pantalla", await page.evaluate(() => { const r = document.querySelector(".hj").getBoundingClientRect(), z = document.querySelector(".hj-zoom").getBoundingClientRect(), t = document.elementFromPoint(z.left + 15, z.top + 15); return r.bottom <= innerHeight + 1 && !!t.closest(".hj-zoom") && document.documentElement.scrollWidth <= innerWidth; }));
  await shot("1-vacia");
  await page.click(".hj-empty [data-go=draw]"); await W(100); ok("elegir quita la ayuda", !(await page.isVisible(".hj-empty")));
  // lápiz, deshacer y rehacer
  await drag([[.2, .4], [.3, .3], [.4, .45]]); ok("lápiz", (await last()).t === "pen" && (await items()).length === 1);
  await page.click('[data-a="undo"]'); ok("deshacer", (await items()).length === 0); await page.click('[data-a="redo"]'); ok("rehacer", (await items()).length === 1);
  await page.click("[data-t=era]"); await drag([[.25, .2], [.32, .5]]); ok("goma", (await items()).length === 0, await items());
  // escribir
  await page.click("[data-t=text]"); await tap(.12, .3); await page.keyboard.type("Plan de hoy"); await page.keyboard.press("Enter"); await page.keyboard.type("- Espero"); await page.click("[data-c=azul]"); await page.keyboard.type(" el retroceso"); await tap(.6, .85);
  let t = await last(); ok("texto con lista", t && t.t === "text" && t.c === "azul" && t.v === "Plan de hoy\n• Espero el retroceso", t); ok("el toque que cierra el texto no abre otro", (await items()).length === 1 && !(await page.$(".hj-ed")));
  const bt = await page.evaluate(() => { const b = TkHoja.box(TK_HOJA.live.items[0]), v = TK_HOJA.live.view; return [b.x * v.Z + v.ox + 12, b.y * v.Z + v.oy + 8]; });
  await page.mouse.dblclick(B.x + bt[0], B.y + bt[1]); await W(120); ok("doble toque para corregir", !!(await page.$("textarea.hj-ed"))); await page.keyboard.press("Control+End"); await page.keyboard.type("!"); await page.keyboard.press("Escape"); await W(60); ok("texto corregido", (await last()).v.endsWith("retroceso!") && (await items()).length === 1);
  await page.keyboard.press("Escape"); await page.click("[data-t=sel]");
  // gráfico real y elementos encima
  await el("more", "[data-t=chart]"); await W(150); await shot("2-traer"); await page.click(".hj-m [data-op]"); await page.waitForFunction(() => TK_HOJA.live.items.some(i => i.sym), null, { timeout: 8000 }); await W(200);
  let L = await items(), g = L.find(i => i.sym), p = L.find(i => i.n === "tkPos"); ok("operación tuya: gráfico, stop, objetivo y salida", g && p && Math.abs(Math.abs(p.p[5] - p.p[1]) / Math.abs(p.p[3] - p.p[1]) - 2) < .02 && L.at(-1).n === "tkArrow", L.map(i => i.t)); ok("el gráfico no tapa el texto", g.y > (await page.evaluate(() => { const b = TkHoja.box(TK_HOJA.live.items[0]); return b.y + b.h; })));
  await page.keyboard.press("Escape"); const n0 = L.length, inG = async (fx, fy) => { const v = await view(), q = await page.evaluate(() => TkHoja.plot(TK_HOJA.live.items.find(i => i.sym))); return [((q.x + q.w * fx) * v.Z + v.ox) / B.width, ((q.y + q.h * fy) * v.Z + v.oy) / B.height]; };
  await ana("Líneas", "horizontalStraightLine"); await tap(...await inG(.3, .2)); let lv = await last(); ok("nivel de lado a lado del gráfico y con precio", lv.n === "horizontalStraightLine" && (await page.evaluate(() => /\d\d\.?\d{3},\d/.test([...document.querySelectorAll(".hj-it > g")].at(-1).textContent))), lv);
  await page.click('[data-o="name"]'); await page.keyboard.type("Máximo de ayer"); await page.keyboard.press("Enter"); await W(60); ok("ponerle nombre", (await last()).e.text === "Máximo de ayer" && await page.evaluate(() => /Máximo de ayer/.test(document.querySelector(".hj-it").textContent)));
  await el("shape", "[data-p=tkRect]"); await drag([await inG(.05, .75), await inG(.35, .88)]); ok("zona", (await last()).n === "tkRect");
  await el("more", "[data-tag=BOS]"); await tap(...await inG(.75, .1)); ok("etiqueta", (await last()).v === "BOS");
  const before = await items(); await page.keyboard.press("Escape"); const c = await inG(.98, .97); await drag([c, [c[0] + .04, c[1] + .05]]); const after = await items(), G = X => X.find(i => i.sym), d = G(after).x - G(before).x; ok("al mover el gráfico va detrás lo dibujado encima", d > 5 && Math.abs(after.at(-1).x - before.at(-1).x - d) < .3 && after[0].x === before[0].x, [d, after.length]);
  await page.keyboard.press("Control+z"); ok("deshacer el movimiento con el teclado", G(await items()).x === G(before).x && (await items()).length === n0 + 3);
  await W(100); await shot("3-grafico");
  // velas a mano y operación en un hueco
  await page.keyboard.press("Escape"); await page.evaluate(() => document.querySelector('[data-a="fit"]').click()); await page.evaluate(() => document.querySelector('[data-a="z1"]').click());
  await el("more", "[data-p=sketch]"); await drag([[.15, .8], [.35, .5], [.45, .62], [.7, .3]]); ok("velas a mano", (t = await last()).t === "velas" && !t.sym && t.b.length > 4, t);
  await ana("Previsión", "tkLong"); await tap(.3, .5); ok("compra 2 a 1", (t = await last()).n === "tkPos" && t.p[5] < t.p[1] && Math.abs((t.p[1] - t.p[5]) / (t.p[3] - t.p[1]) - 2) < .02, t); await page.click('[data-o="flip"]'); ok("pasar a venta", (t = await last()).p[5] > t.p[1] && t.e.side === "sell");
  await page.click('[data-o="dup"]'); await page.click('[data-o="del"]'); ok("duplicar y borrar", (await last()).n === "tkPos");
  // pegar una captura
  const nb = (await items()).length; await page.evaluate(async () => { const c = document.createElement("canvas"); c.width = 300; c.height = 200; c.getContext("2d").fillRect(0, 0, 300, 200); const b = await new Promise(r => c.toBlob(r)), dt = new DataTransfer(); dt.items.add(new File([b], "a.png", { type: "image/png" })); document.querySelector(".hj-stage").dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true })); }); await page.waitForFunction(n => TK_HOJA.live.items.length > n, nb); ok("pegar una captura", (await last()).t === "img"); await page.keyboard.press("Delete"); ok("borrar con Supr", (await items()).length === nb);
  if (MOB) { // dos dedos: ampliar; y que no deje un punto del lápiz
    await page.click("[data-t=pen]"); const z0 = (await view()).Z, n1 = (await items()).length, cdp = await page.context().newCDPSession(page), P = (a, b) => [{ x: at(.5, a)[0], y: at(.5, a)[1], id: 0 }, { x: at(.5, b)[0], y: at(.5, b)[1], id: 1 }];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: P(.45, .55) }); for (const k of [.05, .1, .2]) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: P(.45 - k, .55 + k) }); await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await W(80);
    ok("dos dedos amplían y no pintan", (await view()).Z > z0 * 1.8 && (await items()).length === n1, [z0, await view()]);
  } else { const z0 = (await view()).Z; await page.mouse.move(...at(.5, .5)); await page.keyboard.down("Control"); await page.mouse.wheel(0, -200); await page.keyboard.up("Control"); ok("Ctrl y rueda amplían", (await view()).Z > z0); await page.click('[data-a="full"]'); ok("pantalla completa", await page.evaluate(() => { const r = document.querySelector(".hj").getBoundingClientRect(); return r.top === 0 && r.left === 0 && Math.round(r.width) === innerWidth && !!document.elementFromPoint(20, 20).closest(".hj"); })); await page.click('[data-a="full"]'); }
  ok("sin puntos de entrada", await page.evaluate(() => document.querySelector(".hj-stage").style.backgroundImage === "none"));
  const pap = () => page.evaluate(() => getComputedStyle(document.querySelector(".hj-stage")).backgroundColor); await page.click('[data-a="paper"]'); await W(100); await shot("4-fondo"); await page.click("[data-paper=noche]"); ok("color de la hoja", (await pap()) === "rgb(18, 28, 51)", await pap());
  await page.fill(".hj-own input", "#ffe9a8"); ok("otro color, con la tinta oscura", (await pap()) === "rgb(255, 233, 168)" && !(await page.$(".hj-dark"))); await page.click("[data-paper=clara]"); await page.click("[data-bg=cuadros]"); await page.click('[data-a="menu"]'); await page.click('.hj-pop [data-a="day"]'); await page.evaluate(() => { document.querySelector(".hj-title").value = "Apuntes del Nasdaq"; document.querySelector(".hj-title").dispatchEvent(new Event("input")); });
  // la app se repinta sola cada minuto: la hoja sigue igual
  const id = await page.evaluate(() => { window.__r = document.querySelector(".hj"); TKAPP.render(); TKAPP.S.lastView = null; TKAPP.render(); return document.querySelector(".hj") === window.__r; }); ok("un repintado de la app no cierra la hoja", id);
  await W(1300); let s = saves.at(-1); ok("se guarda sola", s && s.data.title === "Apuntes del Nasdaq" && s.data.hoja.it.length === nb && s.data.hoja.bg === "cuadros" && s.data.day && /Espero el retroceso/.test(s.data.html), s && s.data.html); ok("pesa poco", JSON.stringify(s).length < 40000, JSON.stringify(s).length);
  const dl = page.waitForEvent("download"); await page.click('[data-a="menu"]'); if (!(await page.$('.hj-pop [data-a="png"]'))) await page.click('[data-a="menu"]'); await page.click('.hj-pop [data-a="png"]'); ok("descargar imagen", /Apuntes del Nasdaq\.png/.test((await dl).suggestedFilename())); if (SHOT) await (await dl).saveAs(SHOT + "/descargada.png");
  await page.evaluate(() => { document.querySelector('[data-a="fit"]').click(); }); await W(100); await shot("5-clara");
  await page.click(".hj-back"); await page.waitForSelector(".hj-thw"); ok("miniatura en Mis páginas", await page.evaluate(() => !!document.querySelector(".nt-c .hj-th path"))); await page.evaluate(() => document.querySelector(".hj-thw").scrollIntoView({ block: "center" })); await W(300); await shot("6-lista");
  await page.click(".nt-c a"); await page.waitForSelector(".hj-stage"); await W(300); ok("al volver está todo", (await items()).length === nb && !(await page.$(".hj-dark")));
  await page.evaluate(() => { location.hash = "#diario/textos"; }); await W(500); await page.click("[data-tplgo=blank]"); await page.waitForSelector("#pgDoc"); ok("la página de texto sigue igual", !(await page.$(".hj")));
  const E = errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(e)); ok("sin errores", !E.length, E); console.log(bad ? "HAY FALLOS" : "TODO BIEN"); await browser.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error("NO", e); process.exit(1); });
