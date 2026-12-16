const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  const [w, h, d] = process.argv[2] === "m" ? [390, 844, 2] : [1440, 900, 1];
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: d });
  await p.goto("http://localhost:8123/fondo-prueba.html?" + Date.now()); await p.waitForTimeout(1000);
  await p.evaluate(() => { localStorage.setItem("tk-bgmove", "false"); });
  const out = [];
  for (let s = 0; s <= 600; s += 40) {
    const r = await p.evaluate(s => { tkBgAt(s); const c = document.getElementById("tkBg"); const gl = c.getContext("webgl"); const W = c.width, H = c.height; const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let sum = 0, n = 0; const hist = new Array(256).fill(0); const rows = [0, 0, 0]; const rn = [0, 0, 0];
      for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const i = (y * W + x) * 4; const v = px[i + 1]; sum += v; n++; hist[v]++; const band = Math.min(2, Math.floor((H - 1 - y) / H * 3)); rows[band] += v; rn[band]++; }
      let acc = 0, p99 = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc / n >= 0.995) { p99 = v; break; } }
      return { mean: +(sum / n).toFixed(2), p995: p99, top: +(rows[0] / rn[0]).toFixed(2), mid: +(rows[1] / rn[1]).toFixed(2), bot: +(rows[2] / rn[2]).toFixed(2) }; }, s);
    out.push(s + ":" + JSON.stringify(r));
  }
  console.log(out.join("\n"));
  await b.close();
})();
