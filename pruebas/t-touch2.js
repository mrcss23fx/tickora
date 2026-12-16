// Móvil: cada botón del gráfico responde al primer toque
const { open } = require("./harness");
const W = +process.env.W || 390, H = +process.env.H || 844;
(async () => {
  const { browser, page, errors } = await open({ mobile: true, w: W, h: H, hash: "#analizar", ls: { "tk-tipseen": 1 } });
  await page.waitForSelector(".gx-chart canvas", { timeout: 15000 }); await page.waitForTimeout(3500);
  await page.evaluate(() => { const t = document.querySelector(".toast"); if (t) t.remove(); });
  const res = []; const ok = (c, m) => { res.push(!!c); console.log((c ? "OK  " : "NO  ") + m); };
  const snap = () => page.evaluate(() => { const vis = e => { if (!e || e.hidden) return false; const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
    return [...document.querySelectorAll(".gx-pop, .gx-modal, .gx-dlg, .wl, .anside, .gx-bp, .sheet, .xmodal, [role=dialog], .gx-replay, .gx-float, .nv, .tvb")].filter(vis).map(e => e.className.split(" ")[0]).sort().join(",") + "|" + [...document.querySelectorAll("[aria-pressed=true],[aria-expanded=true]")].length + "|" + location.hash; });
  const close = async () => { await page.keyboard.press("Escape").catch(() => {}); await page.evaluate(() => { try { TkChart.current.X.closePop(); TkChart.current.X.closeModal(); } catch (e) {} document.querySelectorAll(".xmodal,.tkask").forEach(m => { const c = m.querySelector("[data-close],.xclose,[aria-label=Cerrar]"); if (c) c.click(); }); }); await page.waitForTimeout(350); };
  const btns = await page.evaluate(() => [...document.querySelectorAll(".gx-top button, nav.rail button")].filter(b => b.offsetParent && b.getBoundingClientRect().width).map((b, i) => { b.dataset.tt = "b" + i; return { id: "b" + i, n: b.getAttribute("aria-label") || b.title || b.dataset.act || b.textContent.trim().slice(0, 20) }; }));
  for (const b of btns) {
    if (/Captura|Deshacer|Rehacer|Pantalla completa/.test(b.n)) continue;
    const box = await page.evaluate(id => { const e = document.querySelector(`[data-tt="${id}"]`); if (!e) return null; e.scrollIntoView({ block: "nearest", inline: "nearest" }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, b.id);
    if (!box) continue;
    const a = await snap(); await page.touchscreen.tap(box.x, box.y); await page.waitForTimeout(600); const z = await snap();
    ok(a !== z, `«${b.n}» responde al primer toque`);
    await close();
    if (await snap() !== a) { await page.touchscreen.tap(box.x, box.y); await page.waitForTimeout(400); await close(); }
  }
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|ERR_|503/.test(e)).slice(0, 6));
  console.log(res.every(Boolean) ? "TODO BIEN" : "HAY FALLOS");
  await browser.close();
})();
