const { open } = require("./harness");
(async () => {
  const mobile = process.argv[2] === "m";
  const { browser, page } = await open({ mobile, hash: process.argv[3] || "#inicio", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(3000);
  const r = await page.evaluate(() => {
    const out = [];
    const alpha = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return 1; const p = m[1].split(",").map(s => parseFloat(s)); return p.length > 3 ? p[3] : 1; };
    for (const e of document.querySelectorAll("body *")) {
      const r = e.getBoundingClientRect(); if (r.width < 120 || r.height < 40 || r.bottom < 0 || r.top > innerHeight) continue;
      const cs = getComputedStyle(e); if (cs.display === "none" || cs.visibility === "hidden") continue;
      const a = alpha(cs.backgroundColor), op = parseFloat(cs.opacity), bf = cs.backdropFilter;
      const hasBg = a > 0 || cs.backgroundImage !== "none";
      if ((a > 0 && a < 0.97) || (op < 0.99)) out.push({ sel: e.tagName.toLowerCase() + "." + [...e.classList].join("."), bg: cs.backgroundColor, bgi: cs.backgroundImage.slice(0, 60), op, bf, w: Math.round(r.width), h: Math.round(r.height), y: Math.round(r.top) });
    }
    return out.slice(0, 40);
  });
  for (const x of r) console.log(JSON.stringify(x));
  await browser.close();
})();
