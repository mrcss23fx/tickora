// Busca cuadros por los que se ve la malla: captura con la malla y sin ella, y mira la diferencia dentro de cada cuadro.
const { open, setRest } = require("./harness");
const { seedTrades } = require("./seed");
const { PNG } = require("pngjs");
const VIEWS = ["inicio", "hoy", "noticias", "backtest", "btanalisis", "btops", "btnotas", "historial", "calendario", "diario", "comofuncionas", "progreso", "rendimiento", "emociones", "ahorro", "aprender", "errores", "plan", "estrategias", "cuentas", "finanzas", "asistente", "ajustes", "informe", "btcal", "grupo", "conocete", "objetivos"];
(async () => {
  const mobile = process.argv[2] === "m", only = process.argv[3] ? process.argv[3].split(",") : VIEWS;
  setRest({ "/rest/v1/trades": seedTrades() });
  const { browser, page, errors } = await open({ mobile, hash: "#inicio", ls: { "tk-onb-done": 1, "tk-bgmove": "false", "tk-bgint": "\"marcada\"" } });
  await page.waitForTimeout(3000);
  const report = {};
  for (const v of only) {
    await page.evaluate(v => { location.hash = "#" + v; }, v); await page.waitForTimeout(1600);
    await page.evaluate(() => window.scrollTo(0, 0));
    const H = await page.evaluate(() => document.documentElement.scrollHeight), vh = mobile ? 844 : 900;
    const found = new Map();
    for (let y = 0; y < Math.min(H, vh * 4); y += vh) {
      await page.evaluate(y => window.scrollTo(0, y), y); await page.waitForTimeout(350);
      await page.evaluate(() => { tkBgAt(120); document.getElementById("tkBg").style.visibility = "visible"; });
      await page.waitForTimeout(120);
      const a = PNG.sync.read(await page.screenshot());
      await page.evaluate(() => { document.getElementById("tkBg").style.visibility = "hidden"; }); await page.waitForTimeout(120);
      const b = PNG.sync.read(await page.screenshot());
      await page.evaluate(() => { document.getElementById("tkBg").style.visibility = "visible"; });
      const sc = a.width / (mobile ? 390 : 1440);
      const boxes = await page.evaluate(() => {
        const out = [];
        for (const e of document.querySelectorAll("body *")) {
          if (e.id === "tkBg") continue;
          const r = e.getBoundingClientRect(); if (r.width < 28 || r.height < 22 || r.bottom < 4 || r.top > innerHeight - 4 || r.right < 4 || r.left > innerWidth - 4) continue;
          const cs = getComputedStyle(e); if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) continue;
          const box = parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderLeftWidth) > 0 || cs.boxShadow !== "none" || cs.backgroundColor !== "rgba(0, 0, 0, 0)" || cs.backgroundImage !== "none";
          if (!box) continue;
          const cls = [...e.classList].slice(0, 3).join(".");
          out.push({ s: e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (cls ? "." + cls : ""), x: r.left, y: r.top, w: r.width, h: r.height, bg: cs.backgroundColor, bi: cs.backgroundImage.slice(0, 50), op: cs.opacity, txt: (e.textContent || "").trim().slice(0, 40) });
        }
        return out;
      });
      for (const bx of boxes) {
        const x0 = Math.max(0, Math.round((bx.x + 4) * sc)), y0 = Math.max(0, Math.round((bx.y + 4) * sc)), x1 = Math.min(a.width, Math.round((bx.x + bx.w - 4) * sc)), y1 = Math.min(a.height, Math.round((bx.y + bx.h - 4) * sc));
        if (x1 - x0 < 10 || y1 - y0 < 6) continue;
        let n = 0, hit = 0, step = Math.max(1, Math.round(2 * sc));
        for (let yy = y0; yy < y1; yy += step) for (let xx = x0; xx < x1; xx += step) { const i = (yy * a.width + xx) * 4; n++; if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) > 6) hit++; }
        const f = hit / n;
        if (f > 0.02 && !found.has(bx.s) && !/hx-glow/.test(bx.s)) found.set(bx.s, { frac: +f.toFixed(3), bg: bx.bg, bi: bx.bi, op: bx.op, size: Math.round(bx.w) + "x" + Math.round(bx.h), txt: bx.txt });
      }
    }
    report[v] = [...found.entries()];
  }
  for (const [v, list] of Object.entries(report)) { console.log("== " + v + (list.length ? "" : "  ok")); for (const [s, d] of list) console.log("   " + s + "  " + JSON.stringify(d)); }
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load/.test(e)).slice(0, 4));
  await browser.close();
})();
