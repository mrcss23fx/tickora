const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  for (const [w, h, tag] of [[1440, 900, "pc"], [390, 844, "m"]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    const errs = []; p.on("console", m => { if (m.type() === "error" || m.type() === "warning") errs.push(m.text()); }); p.on("pageerror", e => errs.push(e.message));
    await p.goto("http://localhost:8123/fondo-prueba.html?" + Date.now()); await p.waitForTimeout(1200);
    for (const s of [0, 20, 45]) { await p.evaluate(s => tkBgAt(s), s); await p.waitForTimeout(150); await p.screenshot({ path: `bg3-${tag}-${s}.png` }); }
    console.log(tag, JSON.stringify(await p.evaluate(() => tkBgInfo())), errs.slice(0, 3));
  }
  await b.close();
})();
