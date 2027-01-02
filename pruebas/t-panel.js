// Gráfico sin desplazamiento: boleto y normas en un panel, posiciones plegadas sin ocupar nada (ordenador y móvil).
const { open } = require("./harness");
const log = (...a) => console.log(...a);
(async () => {
  const all = [];
  for (const mobile of [false, true]) {
    const tag = mobile ? "móvil" : "pc";
    const { browser, page, errors } = await open({ mobile, hash: "#analizar" });
    page.on("dialog", d => d.accept());
    await page.waitForSelector(".g3-bot", { timeout: 15000 }); await page.waitForTimeout(3500);
    const st = () => page.evaluate(() => {
      const r = e => e ? e.getBoundingClientRect() : null, cv = r(document.querySelector(".gx-canvas")), bp = document.querySelector(".gx-bp"), sd = document.getElementById("anSide"), wl = document.getElementById("wl");
      return { scrollH: document.documentElement.scrollHeight, vh: innerHeight, canvas: cv && [Math.round(cv.width), Math.round(cv.height)], bp: bp ? getComputedStyle(bp).display + (bp.classList.contains("open") ? " abierto" : "") : null,
        side: sd ? (sd.hidden ? "cerrado" : "abierto " + Math.round(r(sd).width) + "×" + Math.round(r(sd).height)) : null, wl: wl ? (wl.hidden ? "cerrada" : "abierta") : null,
        rail: [...document.querySelectorAll(".rail > button, .rail > .rail-lay > button")].filter(b => getComputedStyle(b).display !== "none").map(b => b.title), badge: (document.getElementById("bpN") || {}).hidden === false ? document.getElementById("bpN").textContent : "" };
    });
    const s0 = await st(); log(tag, "al entrar:", JSON.stringify(s0));
    await page.mouse.move(300, 300); await page.mouse.wheel(0, 800); await page.waitForTimeout(300);
    log(tag, "desplazamiento tras la rueda:", await page.evaluate(() => [scrollY, document.scrollingElement.scrollTop]));
    await page.screenshot({ path: `panel-${mobile ? "m" : "pc"}-1.png` });
    // boleto y normas
    await page.click('.rail [data-side-toggle]'); await page.waitForTimeout(500);
    const s1 = await st(); log(tag, "con boleto y normas:", JSON.stringify(s1));
    log(tag, "contenido del panel:", await page.evaluate(() => { const sd = document.getElementById("anSide"); return [!!sd.querySelector("#anForm"), !!sd.querySelector("#anPacto .check, #anPacto h2"), (sd.querySelector("#anPacto h2") || {}).textContent, sd.querySelector(".anside-h b").innerText.trim()]; }));
    await page.screenshot({ path: `panel-${mobile ? "m" : "pc"}-2.png` });
    // la lista cierra el panel (uno a la vez)
    await page.click('.rail [data-wl-toggle]'); await page.waitForTimeout(400);
    const s2 = await st(); log(tag, "con la lista:", s2.side, "·", s2.wl);
    await page.click('.rail [data-wl-toggle]'); await page.waitForTimeout(300);
    // posiciones: abrir, operar, contador
    await page.click('#bpBtn'); await page.waitForTimeout(500);
    const s3 = await st(); log(tag, "posiciones abiertas:", s3.bp, "· lienzo", JSON.stringify(s3.canvas));
    await page.screenshot({ path: `panel-${mobile ? "m" : "pc"}-3.png` });
    await page.click('#bpBtn'); await page.waitForTimeout(400);
    await page.evaluate(() => { const b = document.querySelector('.gx-qo [data-qo="buy"]'); b && b.click(); }); await page.waitForTimeout(800); await page.click('[data-en="ok"]'); await page.waitForTimeout(600);
    const cf = await page.$('.g3-cm button'); if (cf) { await page.evaluate(() => { const b = [...document.querySelectorAll('.g3-cm button')].find(x => /Comprar|Confirmar/.test(x.textContent)); b && b.click(); }); await page.waitForTimeout(600); }
    const s4 = await st(); log(tag, "tras comprar en práctica:", s4.bp, "· contador", JSON.stringify(s4.badge));
    all.push(...errors); await browser.close();
  }
  log("errores:", all.filter(e => !/TUNNEL|WebSocket|ERR_|503/.test(e)).slice(0, 8));
})();
