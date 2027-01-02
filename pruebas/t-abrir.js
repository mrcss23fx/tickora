// Preparar, abrir, gestionar y cerrar entradas sobre el propio gráfico (entradas.js). MOB=1 para el móvil, SHOT=carpeta.
const { open, bars } = require("./harness");
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log(c ? "OK " : "NO ", t, x === undefined ? "" : JSON.stringify(x)); };
const M = !!process.env.MOB, W = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  // compra de GBPUSD vigilada por última vez hace 40 min, con el stop justo encima de algún mínimo de ese rato
  const g = bars("GBPUSD", "1m", null, 1000), at = Date.now() - 24e5, past = g.filter(b => b[0] >= at && b[0] < Date.now() - 6e5), low = Math.min(...past.map(b => b[3])), stop = +(low + 0.00001).toFixed(5), hit = past.find(b => b[3] <= stop);
  const gbp = { id: "pg", sym: "GBPUSD", tf: "5m", side: "buy", kind: "mkt", status: "open", entry: +(stop + 0.05).toFixed(5), stop, tp: null, risk: 0.05, riskMoney: 50, riskPct: 0.5, frac: 1, parts: [], mfe: 0, mae: 0, created: at - 6e5, openTime: at - 6e5, at, mode: "live" };
  const { browser, page, errors } = await open({ mobile: M, hash: "#analizar", ls: { "tk-tf": "5m", "tk-anhint": 1, "tk-paper-pos": [gbp] } });
  await page.waitForSelector(".gx-qo .gx-qb"); await W(3500);
  const ev = (f, a) => page.evaluate(f, a), H = f => ev("(() => { const X = TkChart.current.X, HK = X.HK, P = HK.P, D = HK.draft(), p = P.list.find(z => z.sym === X.st.sym); return " + f + "; })()");
  const tap = async s => { M ? await page.tap(s) : await page.click(s); await W(250); };
  const more = async () => { if (await page.$(M ? ".en-card:not([hidden])" : '.en-en [data-en="half"]')) return; M ? await page.tap(".en-en .en-t") : await page.hover(".en-en .en-t"); await W(200); };
  const shot = async n => { if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/${n}-${M ? "movil" : "ordenador"}.png` }); };
  const pull = async (sel, dy) => { const b = await (await page.$(sel)).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y + dy / 2, { steps: 3 }); await page.mouse.move(x, y + dy, { steps: 3 }); await page.mouse.up(); await W(250); };

  await ev(() => { const s = TkChart.current.X.st; if (s.unsub) s.unsub(); }); // el precio falso da saltos: se deja quieto
  await W(1500); const h0 = await H("P.hist[0] && [P.hist[0].symbol, P.hist[0].exit_time, P.hist[0].x.why]");
  ok(h0 && h0[0] === "GBPUSD" && h0[2] === "stop" && Date.parse(h0[1]) === hit[0], "el stop de otro mercado salta a la hora en que lo tocó", h0);

  await tap(".gx-qo .gx-qb"); await W(300);
  ok(await H("!P.list.length && D.side === 'buy' && D.s < D.e && D.t > D.e"), "Comprar prepara la entrada, pero aún no entra");
  await shot("1-preparar");
  if (!M) ok(await ev(() => document.getElementById("anStop").value === TkChart.current.X.HK.draft().s.toFixed(5)), "«Boleto y normas» revisa la entrada que preparas");
  let a = await H("[D.e, D.s, D.t]"); await pull(".en-sl .en-t", 30); let b = await H("[D.e, D.s, D.t]");
  ok(b[1] < a[1] && b[0] === a[0] && b[2] === a[2], "arrastrar el stop mueve solo el stop", [a, b]);
  await tap('[data-en="flip"]'); ok(await H("D.side === 'sell' && D.s > D.e && D.t < D.e"), "se puede cambiar a venta"); await tap('[data-en="flip"]');
  await pull(".en-en .en-s", M ? 40 : 40); b = await H("[D.kind, D.e, D.s, D.t]");
  ok(b[0] === "lim" && b[1] < a[0] && b[2] < b[1] && b[3] > b[1], "bajar la entrada la convierte en orden límite, con su stop y su objetivo", b);
  await tap('[data-en="ok"]'); await W(900); ok(await H("!D && p && p.status === 'pending' && p.kind === 'lim'"), "la orden queda esperando");
  if (M) await more(); await tap((M ? ".en-card " : ".en-en ") + '[data-en="close"]'); ok(await H("!p"), "y se anula desde el gráfico");

  await tap(".gx-qo .gx-qs"); await tap('[data-en="risk"]'); await tap('[data-rk="1"]'); ok(await H("D.risk === 1"), "se elige cuánto arriesgas");
  await page.keyboard.press("Escape"); await tap('[data-en="ok"]');
  ok(await H("p && p.side === 'sell' && p.status === 'open' && p.riskPct === 1 && P.list.length === 1"), "Vender y confirmar abre la venta");
  if (!M) { await page.click(".en-en [data-en]").catch(() => 0); ok(await H("P.list.length === 1 && p.side === 'sell'"), "un doble clic al confirmar no toca nada más"); }
  await W(900); await more(); await shot("2-abierta");
  await tap('[data-en="half"]'); ok(await H("p.frac === 0.5 && p.parts.length === 1"), "cerrar la mitad");
  await tap('.en-tp [data-en="rmTp"]'); ok(await H("p.tp === null"), "quitar el objetivo"); await more(); await tap('[data-en="addTp"]'); ok(await H("p.tp < p.entry"), "y volver a ponerlo");
  await ev(() => { const X = TkChart.current.X, p = X.HK.P.list[0]; p.entry = +(p.entry + 0.0004).toFixed(5); p.stop = +(p.stop + 0.0004).toFixed(5); X.HK.sim.redrawAll(); }); await W(300); await more();
  await tap('[data-en="be"]'); ok(await H("p.stop === p.entry && p.stop0 > p.entry"), "stop a la entrada");
  ok(/en la entrada/.test(await page.$eval(".en-sl", e => e.textContent)), "el cartel del stop lo dice"); await shot("3-asegurada");
  await more(); await tap('[data-en="rev"]'); await W(300); ok(await H("p && p.side === 'buy' && P.list.length === 1 && P.hist[0].side === 'sell'"), "dar la vuelta cierra la venta y abre la compra");
  await W(300); if (M) await more(); await tap(M ? '.en-card [data-en="close"]' : '.en-en [data-en="close"]'); ok(await H("!P.list.length"), "cerrar del todo");
  ok(await ev(() => !document.querySelector(".en-p")), "no quedan carteles");

  await tap(".gx-qo .gx-qb"); await page.keyboard.press("Escape"); await W(200); ok(await H("!D"), "Escape cancela lo que preparabas");
  if (!M) {
    const box = await (await page.$(".gx-chart")).boundingBox(); await page.mouse.click(box.x + 200, box.y + box.height - 150, { button: "right" }); await W(300);
    ok(await ev(() => [...document.querySelectorAll(".g3-mi")].some(x => /Comprar a .* · límite/.test(x.textContent))), "el botón derecho ofrece comprar o vender a ese precio");
    await page.click('.g3-mi:has-text("Comprar a")'); await W(300); ok(await H("D && D.kind === 'lim'"), "y prepara la orden ahí"); 
    const n = await ev(async () => { const X = TkChart.current.X, f = () => X.ch.getConvertPictureUrl(true, "png", "#111315").length, x = f(); await X.HK.photo(true); const y = f(), o = X.ch.getOverlays({ name: "tkPosLn" })[0].extendData.pill; X.HK.photo(false); return [x, y, o]; });
    ok(n[1] > n[0] && n[2] === false, "la foto del gráfico lleva los carteles", n); await page.keyboard.press("Escape");
  }
  await ev(() => { TkChart.U.CFG.quick = true; }); await tap(".gx-qo .gx-qb"); await W(200); ok(await H("!D && p && p.status === 'open'"), "con «un solo toque» entra al momento");
  const e = errors.filter(x => !/TUNNEL|WebSocket|Failed to load|ERR_/.test(x)); ok(!e.length, "sin errores", e.slice(0, 3));
  console.log(bad ? "HAY FALLOS" : "TODO BIEN"); await browser.close();
})().catch(e => { console.log("NO  se ha parado:", String(e.message).slice(0, 500)); console.log("HAY FALLOS"); process.exit(1); });
