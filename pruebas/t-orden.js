/* Los ajustes ordenados por partes: apartados, buscador, «dejar como venía», cancelar, y las ventanas de cada dibujo */
const { open } = require("./harness");
const mobile = process.argv.includes("m"); let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? "bien  " : "MAL   ") + t); };
(async () => {
  const { browser, page, errors } = await open({ mobile, hash: "#analizar", ls: { "tk-onb-done": 1 } }), W = ms => page.waitForTimeout(ms), $ = (f, a) => page.evaluate(f, a);
  await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.ch.getDataList().length > 50);
  const cfg = k => $(k => { const e = document.querySelector(`.gx-dlg [data-cfg="${k}"]`); return e && (e.type === "checkbox" ? e.checked : e.value); }, k), vis = s => page.isVisible(s), over = () => $(() => { const b = document.querySelector(".gx-sbody,.tvd-b"); return b.scrollWidth - b.clientWidth; });
  await $(() => TkChart.current.X.modalSettings()); await W(100);
  const T = await page.$$eval(".gx-stabs [data-stab]", L => L.map(b => b.querySelector("span").firstChild.textContent));
  ok(T.join() === "Velas,Fondo y cuadrícula,Precio y hora,Datos de arriba,Operar,Tu plan y noticias,Alertas,Zoom y márgenes", "los ocho apartados: " + T.join(" · "));
  if (mobile) ok(await vis("[data-stab=fondo]") && !(await vis(".gx-sbody")), "en el móvil sale primero la lista");
  await page.click("[data-stab=fondo]"); await W(60); ok((await page.$$(".gx-card")).length === 3, "Fondo y cuadrícula en tres tarjetas"); ok(await over() < 2, "nada se sale por los lados");
  if (mobile) { ok(!(await vis("[data-stab=fondo]")), "dentro de un apartado no estorba la lista"); await page.click("[data-sback]"); await W(60); ok(await vis("[data-stab=velas]"), "«Todos los ajustes» vuelve a la lista"); await page.click("[data-stab=fondo]"); await W(60); }
  // buscador: sin tildes, por sinónimos, y se puede cambiar ahí mismo
  await page.fill("[data-sfind]", "cuadricula"); await W(80); ok(/Líneas verticales/.test(await page.innerText(".gx-sbody")), "«cuadricula» encuentra las líneas sin tilde");
  await page.fill("[data-sfind]", "zona horaria"); await W(80); ok(/Zona horaria/.test(await page.innerText(".gx-sbody")), "«zona horaria» la encuentra");
  await page.fill("[data-sfind]", "xyzxyz"); await W(80); ok(await vis(".gx-snone"), "si no hay nada, lo dice");
  await page.fill("[data-sfind]", "movimiento suave"); await W(80);
  const k = await $(() => [...document.querySelectorAll(".gx-sbody .gx-srow")].find(r => /Movimiento suave/.test(r.textContent)).querySelector("[data-cfg]").dataset.cfg), v0 = await cfg(k);
  await page.click(`.gx-sbody [data-cfg="${k}"]`); ok(await cfg(k) !== v0, "se cambia desde el buscador");
  await page.click(".gx-sgo"); await W(80); ok(await cfg(k) !== v0 && await $(() => document.querySelector(".gx-stabs [aria-selected=true]").dataset.stab) === "velas", "y lleva a su apartado con el cambio puesto");
  await page.click("[data-sreset]"); await W(80); ok(await cfg(k) === true, "«Dejar Velas como venía» lo devuelve");
  await page.click(`.gx-sbody [data-cfg="${k}"]`); await page.click(".gx-dlg [data-cancel]"); await W(120);
  await $(() => TkChart.current.X.modalSettings(false, "velas")); await W(80); ok(await cfg(k) === v0, "Cancelar no guarda nada"); await page.click(".gx-dlg [data-cancel]"); await W(80);
  // cada dibujo
  const mk = (n, N, ed) => $(([n, N, ed]) => { const X = TkChart.current.X, L = X.ch.getDataList(), k = L.length, a = L[k - 60], q = L[k - 20], P = n === "tkPos" ? [[a, a.close], [a, a.close * .997], [a, a.close * 1.006], [q, a.close]] : [[a, a.close], [q, a.close * 1.004]].slice(0, N); window.__id = X.ch.createOverlay({ name: n, groupId: "draw", points: P.map(([b, v]) => ({ timestamp: b.timestamp, value: v })), extendData: ed || {} }); X.HK.drawSettings(window.__id); }, [n, N, ed]);
  const tabs = () => page.$$eval(".tvd-tabs [data-tab]", L => L.map(b => b.textContent.trim()).join()), ed = () => $(() => TkChart.current.X.getOv(window.__id).extendData), pv = () => $(() => { const p = document.querySelector("[data-pv]"); return p.hidden ? "" : p.innerHTML; }), no = async () => { await page.click(".gx-dlg [data-tvcancel]"); await W(80); };
  await mk("segment", 2); await W(80); ok(await tabs() === "Aspecto,Texto,Precio y hora,Dónde se ve", "línea: " + await tabs()); const p0 = await pv(); ok(/<path/.test(p0), "arriba sale la muestra"); await page.click('[data-k="mid"]'); await W(80); ok(await pv() !== p0, "la muestra cambia al momento"); await no();
  await mk("fibonacciLine", 2); await W(80); const n0 = (await page.$$(".tvd-lvr")).length; await page.click("[data-alllv]"); const n1 = (await page.$$(".tvd-lvr")).length; ok(n0 === 7 && n1 === 24, `Fibonacci: ${n0} niveles a la vista y ${n1} con el botón`);
  await page.click('[data-lvon="7"]'); await page.click("[data-alllv]"); ok((await page.$$(".tvd-lvr")).length === 8, "el que enciendes se queda a la vista"); await no();
  await mk("tkText", 1, { text: "Hola" }); await W(80); ok(await tabs() === "Texto,Precio y hora,Dónde se ve", "texto: todo lo suyo junto"); await no();
  await mk("tkPos", 4, { side: "buy" }); await W(80); ok(await tabs() === "Entrada,Aspecto,Carteles,Dónde se ve", "posición: " + await tabs()); ok(await over() < 2, "la entrada cabe a lo ancho");
  await page.click('[data-tab="lb"]'); ok(!!(await page.$('[data-k="nmTp"]')) && !(await page.$('[data-k="nmSl"]')), "carteles: de uno en uno"); await page.click('[data-lbk="sl"]'); await page.fill('[data-k="nmSl"]', "Mi stop"); await W(80); ok((await ed()).nmSl === "Mi stop" && /Mi stop/.test(await pv()), "el nombre del stop se ve en la muestra");
  await page.click('.tvd-chip:has([data-k="lbPct"])'); ok((await ed()).lbPct === false, "quitar el porcentaje"); ok(await over() < 2, "los carteles caben a lo ancho"); await no();
  const er = errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_|frankfurter|503/.test(e)); ok(!er.length, "sin errores " + er.join(" | ")); console.log(bad ? bad + " MAL" : "TODO BIEN"); await browser.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("MAL   " + e.message); process.exit(1); });
