const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: 960, height: 556 }, deviceScaleFactor: 1 });
  await p.goto("http://localhost:8123/fondo-prueba.html?" + Date.now()); await p.waitForTimeout(800);
  await p.evaluate(() => { localStorage.setItem("tk-bgint", '"media"'); tkBgCheck(); });
  const N = +process.argv[2] || 60, step = +process.argv[3] || 0.1;
  for (let i = 0; i < N; i++) { await p.evaluate(s => tkBgAt(s), 20 + i * step); await p.screenshot({ path: `gif/f${String(i).padStart(3, "0")}.png` }); }
  await b.close();
})();
