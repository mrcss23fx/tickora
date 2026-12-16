// Móvil en horizontal: el gráfico a pantalla completa; en vertical, como estaba; se puede quitar en Ajustes
const { open } = require("./harness");
(async () => {
  const { browser, page, errors } = await open({ mobile: true, w: 390, h: 844, hash: "#analizar", ls: { "tk-tipseen": 1 } });
  await page.waitForSelector(".gx-chart canvas", { timeout: 15000 }); await page.waitForTimeout(3000);
  const res = []; const ok = (c, m) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m); };
  const st = () => page.evaluate(() => { const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return b.width && b.height ? [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)] : null; };
    return { full: document.getElementById("tvcard").classList.contains("full"), body: document.body.className, card: r("#tvcard"), cv: r(".gx-canvas"), rail: r("nav.rail"), tabs: r("nav.tabs"), bot: r(".g3-bot"), vw: innerWidth, vh: innerHeight }; });
  let s = await st(); ok(!s.full && s.tabs, "en vertical, todo como siempre");
  await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(900); s = await st(); console.log("   ", JSON.stringify(s));
  ok(s.full && /tk-land/.test(s.body), "al girar a horizontal, pantalla completa");
  ok(s.card && s.card[2] >= 843 && s.card[3] >= 389 && !s.tabs, "ocupa toda la pantalla, sin la barra de Tickora de abajo");
  ok(s.cv && s.cv[3] >= 330, "el gráfico de alto pasa de ~200 a " + (s.cv && s.cv[3]) + " px");
  ok(s.rail && s.rail[0] >= 790 && s.rail[3] > 300, "los iconos van en columna a la derecha");
  const ch = await page.evaluate(() => { const c = document.querySelector(".gx-chart canvas").getBoundingClientRect(); return [Math.round(c.width), Math.round(c.height)]; });
  ok(ch[1] >= 300, "el lienzo de las velas se redimensiona (" + ch + ")");
  await page.screenshot({ path: "land-1.png" });
  // backtesting en horizontal
  await page.evaluate(() => document.querySelector(".gx-rpbtn").click()); await page.waitForTimeout(900);
  ok(await page.evaluate(() => { const b = document.querySelector(".gx-replay"); return !!b && b.getBoundingClientRect().height > 20; }), "la barra del backtesting se ve en horizontal");
  await page.screenshot({ path: "land-bt.png" });
  await page.evaluate(() => { const b = document.querySelector('[data-act="closesim"], .gx-replay [data-act="exit"], .gx-rpbtn'); b && b.click(); }); await page.waitForTimeout(600);
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(900); s = await st();
  ok(!s.full && !/tk-land|tk-fullchart/.test(s.body) && s.tabs, "al volver a vertical, todo como estaba");
  // quitar la opción en Ajustes
  await page.evaluate(() => document.querySelector('[data-act="settings"]').click()); await page.waitForTimeout(400);
  const tabs = await page.evaluate(() => [...document.querySelectorAll("[data-stab]")].map(b => b.dataset.stab));
  for (const t of tabs) { await page.evaluate(t => document.querySelector(`[data-stab="${t}"]`).click(), t); await page.waitForTimeout(200); if (await page.$('[data-cfg="landFull"]')) break; }
  const has = await page.$('[data-cfg="landFull"]'); ok(!!has && await page.evaluate(() => document.querySelector('[data-cfg="landFull"]').checked), "en Ajustes está la opción y viene puesta");
  await page.screenshot({ path: "land-ajustes.png" });
  if (has) { await page.evaluate(() => { const c = document.querySelector('[data-cfg="landFull"]'); c.click(); }); await page.waitForTimeout(300); }
  await page.evaluate(() => { const b = document.querySelector('.gx-modal [data-ok], .gx-modal [data-close], .gx-modal [data-cancel]'); b && b.click(); }); await page.waitForTimeout(300);
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem("tk-cfg")).landFull === false), "se guarda quitada");
  await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(900); s = await st();
  ok(!s.full, "quitada: al girar no se pone a pantalla completa");
  await page.evaluate(() => { const c = JSON.parse(localStorage.getItem("tk-cfg")); c.landFull = true; localStorage.setItem("tk-cfg", JSON.stringify(c)); dispatchEvent(new Event("tk-land")); }); await page.waitForTimeout(700); s = await st();
  ok(s.full, "al volver a ponerla estando en horizontal, se pone ya");
  // salir del gráfico en horizontal: lo demás de Tickora vuelve
  await page.evaluate(() => { location.hash = "#inicio"; }); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => !/tk-land|tk-fullchart/.test(document.body.className) && document.body.style.overflow === ""), "al salir del gráfico, Tickora vuelve a la normalidad");
  await page.evaluate(() => { location.hash = "#analizar"; }); await page.waitForTimeout(3000); s = await st();
  ok(s.full, "al volver al gráfico en horizontal, otra vez a pantalla completa");
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|ERR_|503/.test(e)).slice(0, 6));
  console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS");
  await browser.close();
})();
