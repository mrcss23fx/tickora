const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  for (const [w, h, tag] of [[1440, 900, "pc"], [390, 844, "m"]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: tag === "m" ? 2 : 1 });
    const errs = []; p.on("console", m => { if (m.type() === "error" || m.type() === "warning") errs.push(m.text()); });
    await p.goto("http://localhost:8123/fondo-prueba.html?" + Date.now()); await p.waitForTimeout(1500);
    await p.screenshot({ path: `bgonly-${tag}-1.png` }); await p.waitForTimeout(4000); await p.screenshot({ path: `bgonly-${tag}-2.png` });
    console.log(tag, errs.slice(0, 3));
  }
  await b.close();
})();
