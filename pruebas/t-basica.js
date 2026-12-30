// La hoja en blanco, lo básico: escribir sin elegir herramienta, corregir, mover, borrar y que todo esté a la vista. MOB=1 en móvil; SHOT=carpeta guarda capturas.
const { open } = require(process.env.HARNESS || "./harness"), MOB = !!process.env.MOB, SHOT = process.env.SHOT;
let bad = 0; const ok = (n, c, x) => { console.log(c ? "OK" : "NO", n, c ? "" : x === undefined ? "" : JSON.stringify(x)); if (!c) bad++; };
(async () => {
  const { browser, page, errors } = await open({ mobile: MOB, hash: "#diario", ls: { "tk-onb-done": 1, "tk-sidehint": 1 } }); await page.emulateMedia({ reducedMotion: "reduce" });
  const W = ms => page.waitForTimeout(ms), shot = async n => { if (SHOT) await page.screenshot({ path: `${SHOT}/b-${n}-${MOB ? "movil" : "ordenador"}.png` }); }, K = page.keyboard;
  await page.waitForSelector(".nt-add"); await W(500); await shot("0-lista"); await page.click(".nt-add"); await page.waitForSelector(".hj-stage"); await W(400); await shot("1-vacia");
  const B = await page.locator(".hj-stage").boundingBox(), items = () => page.evaluate(() => TK_HOJA.live.items), last = async () => (await items()).at(-1), view = () => page.evaluate(() => TK_HOJA.live.view), ed = () => page.$("textarea.hj-ed");
  const tapPx = async (x, y) => { await (MOB ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)); await W(120); }, tap = (x, y) => tapPx(B.x + B.width * x, B.y + B.height * y);
  const mid = i => page.evaluate(i => { const b = TkHoja.box(TK_HOJA.live.items[i]), v = TK_HOJA.live.view, r = document.querySelector(".hj-stage").getBoundingClientRect(); return [r.left + (b.x + Math.min(b.w / 2, 60)) * v.Z + v.ox, r.top + (b.y + 14) * v.Z + v.oy]; }, i);
  const drag = async P => { const q = p => [B.x + B.width * p[0], B.y + B.height * p[1]]; await page.mouse.move(...q(P[0])); await page.mouse.down(); for (const p of P.slice(1)) await page.mouse.move(...q(p), { steps: 5 }); await page.mouse.up(); await W(60); };
  const inside = sel => page.$$eval(sel, L => L.length > 0 && L.every(e => { const r = e.getBoundingClientRect(); return r.width > 20 && r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1; }));
  ok("todas las herramientas están a la vista", await inside(".hj-tools button") && (await page.$$(".hj-tools button")).length === 7);
  if (MOB) await page.click("[data-go=write]"); // en el móvil hace falta tocar para que salga el teclado
  await K.type("Plan de hoy"); ok("teclear ya es escribir, sin perder la primera letra", (await ed()) && (await ed().then(e => e.inputValue())) === "Plan de hoy"); ok("mientras escribes no hay avisos encima", !(await page.isVisible(".hj-hint")));
  await K.press("Enter"); await K.type("- Espero la vuelta al nivel"); ok("el guion se vuelve punto al momento", (await ed().then(e => e.inputValue())).includes("\n• Espero"));
  await K.press("Enter"); await K.type("Sin prisa"); ok("las opciones del texto caben", await inside(".hj-opt button")); await shot("2-escribiendo"); await K.press("Escape"); await W(100);
  ok("texto guardado", (await last()).v === "Plan de hoy\n• Espero la vuelta al nivel\n• Sin prisa", await last());
  await tap(.5, .72); await tap(.5, .72); await W(80); ok("doble toque en un hueco: escribir ahí", !!(await ed())); const v0 = await view(); await K.type("Zona de ayer"); await K.press("Escape"); await W(100); ok("al acabar, la hoja está donde estaba", Math.abs((await view()).oy) < 1, [v0, await view()]);
  await tapPx(...await mid(1)); await W(400); ok("al elegir, borrar y duplicar salen a su lado y se ven", await inside(".hj-act button") && await page.evaluate(() => { const a = document.querySelector(".hj-act").getBoundingClientRect(), s = document.querySelector(".hj-sb").getBoundingClientRect(); return Math.min(Math.abs(a.bottom - s.top), Math.abs(a.top - s.bottom)) < 40; })); await shot("3-elegido");
  await tapPx(...await mid(1)); await W(100); ok("tocar un texto ya elegido lo abre", !!(await ed())); await K.press("End"); await K.type("!"); await K.press("Escape"); await W(100); ok("y se corrige", (await items())[1].v === "Zona de ayer!", (await items())[1]);
  await page.click("[data-t=pen]"); await drag([[.2, .5], [.3, .42], [.45, .55], [.7, .4]]); ok("lápiz", (await last()).t === "pen"); ok("las opciones del lápiz caben", await inside(".hj-opt button"));
  await page.click("[data-pen=hl]"); await drag([[.2, .6], [.6, .6]]); ok("marcador, al lado del lápiz", (await last()).hl === 1); await shot("4-dibujo");
  await page.click("[data-t=sel]"); await tap(.4, .6); await page.click('.hj-act [data-o="del"]'); await W(80); ok("borrar lo elegido", !(await items()).some(i => i.hl)); await page.click('[data-a="undo"]'); ok("deshacer", (await items()).some(i => i.hl));
  if (!MOB) { const n = (await items()).length; await K.press("Escape"); await K.type("Debajo"); await K.press("Escape"); await W(80); const L = await items(), b = await page.evaluate(() => TK_HOJA.live.items.map(TkHoja.box)); ok("teclear otra vez escribe debajo, sin pisar nada", L.length === n + 1 && b.slice(0, -1).every(q => q.x > b.at(-1).x + b.at(-1).w || q.y + q.h <= b.at(-1).y + 1), b); }
  await page.click("[data-t=more]"); await W(120); ok("en «Añadir» está todo lo demás", (await page.$$(".hj-pop [data-t=img], .hj-pop [data-t=chart], .hj-pop [data-p=note], .hj-pop [data-p=cup]")).length === 4); await shot("5-anadir");
  await page.click(".hj-back"); await page.waitForSelector(".nt-c .hj-th"); await W(300); await shot("6-lista"); ok("la hoja está en la lista", (await page.$$(".nt-c a")).length === 1);
  const E = errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_|frankfurter|503/.test(e)); ok("sin errores", !E.length, E.slice(0, 3));
  await browser.close(); console.log(bad ? "HAY FALLOS" : "TODO BIEN"); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("NO", e.message); process.exit(1); });
