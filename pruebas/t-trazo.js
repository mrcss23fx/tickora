// «Tu trazo»: en Hoy, en Disciplina, en la cabecera y la imagen para compartir. En móvil: MOB=1 node t-trazo.js. Capturas: SHOT=/carpeta
const { open } = require("./harness"), { routeAll } = require("./mockcuentas");
const MOB = process.env.MOB === "1", SHOT = process.env.SHOT, TH = process.env.THEME || "dark";
(async () => {
  const { browser, ctx, page, errors } = await open({ mobile: MOB, hash: "#inicio", ls: { "tk-tipseen": 1, "tk-onb-done": 1 }, init: `try{localStorage.setItem("tk-theme","${TH}")}catch(e){}` });
  await routeAll(ctx); await page.reload();
  await page.waitForFunction(() => window.TKAPP && TKAPP.S.loaded && document.querySelector(".hw"), null, { timeout: 15000 }); await page.waitForTimeout(1200);
  await page.evaluate(t => { document.documentElement.dataset.theme = t; }, TH);
  const res = [], ok = (c, m, x) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m + (c || x == null ? "" : " → " + JSON.stringify(x))); }, wait = ms => page.waitForTimeout(ms);
  const re = () => page.evaluate(() => { TKAPP.S.lastView = null; TKAPP.render(); }), ox = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  const shot = async (n, q) => { if (!SHOT) return; const l = q && page.locator(q).first(); if (l) await l.scrollIntoViewIfNeeded(); await wait(300); await page.screenshot({ path: `${SHOT}/${n}-${MOB ? "m" : "pc"}-${TH}.png` }); };
  /* 12 semanas con más fallos los jueves */
  const ops = n => page.evaluate(n => { const S = TKAPP.S, b = S.allTrades.find(t => t.status === "closed"), P = S.basePlan || {}, mon = new Date(); mon.setHours(16, 0, 0, 0); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7 - 77);
    const L = []; for (let w = 0; w < 12; w++) [0, 1, 2, 3].forEach(d => { if ((w * 7 + d * 3) % 4 === 0) return; const t = new Date(mon); t.setDate(t.getDate() + w * 7 + d); if (t > Date.now()) return; L.push(Object.assign({}, b, { id: "q" + w + d, open_time: t.toISOString(), close_time: new Date(+t + 6e5).toISOString(), sl: 1, tp: 2, risk_pct: .1, r: 1, sl_moved: d === 3 && w < 8 })); });
    S.allTrades = L.slice(0, n); TKAPP.applyAcct(); S.lastView = null; TKAPP.render(); }, n);
  await ops(3); await wait(200); ok(!(await page.locator(".tz-hoy").count()) && !(await page.locator(".tz.tlogo").count()), "con 3 decisiones aún no hay trazo y sigue la T de Tickora");
  await page.evaluate(() => { location.hash = "#progreso/trazo"; }); await wait(600); ok(/Llevas 3 y faltan 2/.test(await page.textContent("#ps-trazo")), "y Disciplina dice cuántas faltan");
  await ops(99); await wait(300);
  const tx = await page.textContent("#ps-trazo"); ok(/los jueves/.test(tx), "dice qué día rompes más tu plan", tx.slice(0, 300)); ok(await ox() <= 0, "Disciplina: nada se sale", await ox());
  ok(await page.locator(".tz-box path:not(.tz-y)").count() === 12, "12 semanas, 12 anillos", await page.locator(".tz-box path").count()); await shot("disciplina", "#ps-trazo");
  await page.evaluate(() => { const r = document.querySelector("[data-tzw]"); r.value = 4; r.dispatchEvent(new Event("input", { bubbles: true })); }); ok(await page.locator(".tz-box path:not(.tz-y)").count() === 4 && /Semana 4/.test(await page.textContent("[data-tzl]")), "al mover la semana, el dibujo retrocede");
  await re(); await wait(200); ok(/Semana 4/.test(await page.textContent("[data-tzl]")), "y sigue ahí si la página se repinta");
  const share = await page.evaluate(() => new Promise(s => { const c = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (f, ...a) { s({ w: this.width, h: this.height, d: this.toDataURL("image/png") }); return c.call(this, f, ...a); }; document.querySelector("[data-tzshare]").click(); }));
  ok(share.w === 1080 && share.h === 1350, "crea la imagen para compartir"); if (SHOT) require("fs").writeFileSync(`${SHOT}/compartir.png`, Buffer.from(share.d.split(",")[1], "base64"));
  await page.evaluate(() => { TKAPP.S.hyM = null; location.hash = "#inicio"; }); await wait(500); await page.click('[data-hym="antes"]'); await wait(300);
  ok(await page.locator(".tz-hoy .tz").count() === 1, "sale en «Antes de operar»"); ok(await page.locator(".tz.tlogo").count() > 0, "y en la cabecera"); ok(await page.evaluate(() => [...document.querySelectorAll(".tz.tlogo")].every(x => x.getBoundingClientRect().height <= 30)), "del tamaño de un símbolo"); ok(await ox() <= 0, "Hoy: nada se sale", await ox()); await shot("hoy", ".tz-hoy");
  const ms = await page.evaluate(() => { const t = performance.now(); for (let i = 0; i < 20; i++) window.tkTrazoHoy(); return (performance.now() - t) / 20; }); ok(ms < 15, "repintar no lo recalcula", ms);
  const e = errors.filter(x => !/TUNNEL|WebSocket|ERR_|50[03]|frankfurter|Failed to load resource/.test(x)); ok(!e.length, "sin errores", e.slice(0, 3));
  await browser.close(); console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS");
})().catch(e => { console.log("Error " + e.message.slice(0, 300) + "\nHAY FALLOS"); process.exit(1); });
