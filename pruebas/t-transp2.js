const { open } = require("./harness");
(async () => {
  const mobile = process.argv[2] === "m";
  const { browser, page } = await open({ mobile, hash: "#inicio", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(2500);
  for (const h of ["#inicio", "#diario", "#resultados", "#plan", "#noticias", "#mente", "#midia", "#reglas", "#cuentas"]) {
    await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(1500);
    const r = await page.evaluate(() => { const alpha = c => { let m = c.match(/rgba?\(([^)]+)\)/); if (m) { const p = m[1].split(",").map(s => parseFloat(s)); return p.length > 3 ? p[3] : 1; } m = c.match(/\/\s*([\d.]+)\)/); return m ? parseFloat(m[1]) : 1; };
      const out = []; for (const e of document.querySelectorAll("body *")) { const r = e.getBoundingClientRect(); if (r.width < 160 || r.height < 40 || r.bottom < 0 || r.top > innerHeight) continue; const cs = getComputedStyle(e); if (cs.display === "none" || cs.visibility === "hidden") continue;
        // ¿está sobre el fondo? (ningún ancestro con fondo opaco)
        let p = e.parentElement, cov = false; while (p && p !== document.body) { const pc = getComputedStyle(p); if (alpha(pc.backgroundColor) > 0.9 || (pc.backgroundImage !== "none" && !/transparent/.test(pc.backgroundImage))) { cov = true; break; } p = p.parentElement; } if (cov) continue;
        const a = alpha(cs.backgroundColor), op = parseFloat(cs.opacity), gi = cs.backgroundImage; const card = (parseFloat(cs.borderTopWidth) > 0 || cs.boxShadow !== "none") && parseFloat(cs.borderRadius) > 6;
        const tg = gi !== "none" && /transparent|, 0\)/.test(gi);
        if ((a > 0 && a < 0.97) || op < 0.99 || (card && a === 0 && (gi === "none" || tg))) out.push(e.tagName.toLowerCase() + "." + [...e.classList].slice(0, 3).join(".") + " a=" + a + " op=" + op + (gi !== "none" ? " img=" + gi.slice(0, 40) : "") + " " + Math.round(r.width) + "x" + Math.round(r.height)); }
      return out.slice(0, 12); });
    console.log(h, r.length ? "\n  " + r.join("\n  ") : "ok");
  }
  await browser.close();
})();
