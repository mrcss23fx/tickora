const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  const [w, h, d, tag] = process.argv[2] === "m" ? [390, 844, 2, "m"] : [1272, 736, 1, "r"];
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: d });
  const errs = []; p.on("console", m => { if (m.type() === "error" || m.type() === "warning") errs.push(m.text()); }); p.on("pageerror", e => errs.push(e.message));
  await p.goto("http://localhost:8123/fondo-prueba.html?" + Date.now()); await p.waitForTimeout(1000);
  for (const s of [0, 30, 60, 90]) { await p.evaluate(s => tkBgAt(s), s); await p.waitForTimeout(150); await p.screenshot({ path: `ref-${tag}-${s}.png` }); }
  console.log(JSON.stringify(await p.evaluate(() => tkBgInfo())), errs.filter(e => !/GPU stall/.test(e)).slice(0, 3));
  await b.close();
})();
