// Plantillas de dibujos: cambia TODO en la ventana de un dibujo, guarda la plantilla, ponla en otro dibujo del mismo tipo y compara.
const { open } = require("./harness");
const { PNG } = require("pngjs");
const only = process.argv[2] ? process.argv[2].split(",") : null;
const SKIP = /tkBrush|tkHighlighter|tkPath|tkPolyline|tkImage|tkEmoji/;
(async () => {
  const { browser, page, errors } = await open({ mobile: false, hash: "#analizar", ls: { "tk-onb-done": 1, "tk-hint-boleto": 1 } });
  await page.waitForFunction(() => window.TkChart && TkChart.current && TkChart.current.X && TkChart.current.X.st.lastBar, null, { timeout: 20000 });
  await page.waitForTimeout(1500);
  await page.addStyleTag({ content: "#toast{display:none!important}" });
  await page.evaluate(() => { window.prompt = () => "T1"; });
  const tools = await page.evaluate(() => { const X = TkChart.current.X; return Object.keys(X.TOOL_NAME).filter(k => !/^cursor|^eraser$/.test(k)).map(k => { let ts = 3; try { const C = klinecharts.getOverlayClass(k); if (C) ts = new C().totalStep || 3; } catch (e) { } return [k, ts]; }); });
  const box = await page.evaluate(() => { const r = document.querySelector(".gx-chart").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const P = [[0.30, 0.65], [0.50, 0.35], [0.65, 0.55], [0.75, 0.30], [0.85, 0.60], [0.55, 0.75], [0.40, 0.45]];
  const draw = async (k, ts, dx = 0) => {
    const before = await page.evaluate(() => TkChart.current.X.ch.getOverlays({ groupId: "draw" }).map(o => o.id));
    await page.evaluate(t => { const X = TkChart.current.X; X.hideFloat(); X.closeModal(); X.setTool(t); }, k); await page.waitForTimeout(60);
    const n = Math.max(1, ts - 1);
    for (let i = 0; i < n; i++) { const [fx0, fy] = P[i % P.length], fx = fx0 + dx; await page.mouse.move(box.x + box.w * fx, box.y + box.h * fy, { steps: 2 }); await page.mouse.click(box.x + box.w * fx, box.y + box.h * fy); await page.waitForTimeout(70); }
    await page.waitForTimeout(150);
    return page.evaluate(b => { const l = TkChart.current.X.ch.getOverlays({ groupId: "draw" }).filter(o => !b.includes(o.id)); return l.length ? l[l.length - 1].id : null; }, before);
  };
  const state = id => page.evaluate(id => { const X = TkChart.current.X, o = X.getOv(id); if (!o) return null; const ed = Object.assign({}, o.extendData || {}); delete ed.text; delete ed.title; return { ed, tfs: ((X.st.tfsById || {})[id] || []).slice(), sty: o.styles ? JSON.stringify(o.styles.line || null) : null }; }, id);
  // cambia todos los controles de la ventana abierta
  const fiddle = async () => {
    const tabs = await page.$$eval(".tvd [data-tab]", b => b.map(x => x.dataset.tab));
    for (const tb of tabs) {
      if (tb === "co") continue;
      await page.evaluate(t => document.querySelector(`.tvd [data-tab="${t}"]`).click(), tb); await page.waitForTimeout(80);
      // entradas, casillas, listas y deslizadores
      for (let pass = 0; pass < 2; pass++) {
        const n = await page.$$eval(".tvd [data-k]", l => l.length);
        for (let i = 0; i < n; i++) {
          await page.evaluate(([i, pass]) => {
            const t = document.querySelectorAll(".tvd [data-k]")[i]; if (!t || t.dataset.k === "text") return;
            const fire = () => { t.dispatchEvent(new Event("input", { bubbles: true })); t.dispatchEvent(new Event("change", { bubbles: true })); };
            if (t.type === "checkbox") { if (pass === 0) { t.checked = !t.checked; fire(); } return; }
            if (pass) return;
            if (t.tagName === "SELECT") { const o = [...t.options].map(x => x.value).filter(v => v !== t.value); if (o.length) { t.value = o[o.length - 1]; fire(); } return; }
            if (t.type === "range") { t.value = "37"; fire(); return; }
            if (t.type === "number") { t.value = String(Math.round(((+t.value || 1) + 1) * 100) / 100); fire(); return; }
          }, [i, pass]);
          await page.waitForTimeout(15);
        }
      }
      // colores, grosores y tipos de línea
      const sel = "[data-lb],[data-lvc],[data-oc],[data-tcsw],[data-fcsw],[data-mainc],[data-tbg],[data-tbd],[data-pcol]";
      const m = await page.$$eval(".tvd " + sel.split(",").join(",.tvd "), l => l.length);
      for (let i = 0; i < Math.min(m, 40); i++) {
        await page.evaluate(([sel, i]) => { const l = document.querySelectorAll(".tvd " + sel.split(",").join(",.tvd ")); l[i] && l[i].click(); }, [sel, i]); await page.waitForTimeout(40);
        await page.evaluate(i => { const p = document.querySelector(".tvd-pop:not([hidden])"); if (!p) return; const cs = p.querySelectorAll("[data-c]"); cs.length && cs[(5 + i * 7) % cs.length].click(); const w = p.querySelector('[data-w="3"]'); w && w.click(); const d = p.querySelector('[data-d="dotted"]'); d && d.click(); const op = p.querySelector("[data-op]"); if (op) { op.value = "55"; op.dispatchEvent(new Event("input", { bubbles: true })); } }, i); await page.waitForTimeout(40);
        await page.evaluate(() => document.querySelector(".tvd .tvd-t").click()); await page.waitForTimeout(20);
      }
      for (const s of ["[data-end]", "[data-bi]"]) { const c = await page.$$eval(".tvd " + s, l => l.length); for (let i = 0; i < c; i++) { await page.evaluate(([s, i]) => { const l = document.querySelectorAll(".tvd " + s); l[i] && l[i].click(); }, [s, i]); await page.waitForTimeout(20); } }
      // niveles
      await page.evaluate(() => { [...document.querySelectorAll(".tvd [data-lvon]")].forEach((t, j) => { if (j % 3 === 1) { t.checked = !t.checked; t.dispatchEvent(new Event("change", { bubbles: true })); } }); const v = document.querySelector(".tvd [data-lvv]"); if (v && !/[/x×:]/.test(v.value)) { v.value = String((parseFloat(v.value) || 0) + 0.111); v.dispatchEvent(new Event("change", { bubbles: true })); } });
      // visibilidad: quitar un grupo de marcos
      await page.evaluate(() => { const g = document.querySelectorAll(".tvd [data-vg]"); const t = g[g.length - 1]; if (t && t.checked) { t.checked = false; t.dispatchEvent(new Event("change", { bubbles: true })); } });
      await page.waitForTimeout(40);
    }
  };
  const res = [];
  for (const [k, ts] of tools) {
    if (only && !only.includes(k)) continue; if (SKIP.test(k)) continue;
    try { await one(k, ts); } catch (e) { res.push([k, "FALLO PRUEBA: " + String(e.message).split("\n")[0] + " @" + (String(e.stack).match(/t-tpl.js:(\d+)/) || [])[1], "-", 0, "-"]); await page.evaluate(() => { const X = TkChart.current.X; X.closePop && X.closePop(); X.closeModal(); }); }
  }
  async function one(k, ts) {
    await page.evaluate(() => { const X = TkChart.current.X; X.ch.removeOverlay({ groupId: "draw" }); X.hideFloat(); X.closeModal(); const A = X.tplAll(); Object.keys(A).forEach(n => delete A[n]); });
    const a = await draw(k, ts); if (!a) { res.push([k, "no se dibuja", "-", 0, "-"]); return; }
    await page.evaluate(id => TkChart.current.X.HK.drawSettings(id), a); await page.waitForTimeout(150);
    if (!(await page.$(".tvd"))) { res.push([k, "sin ventana", "-", 0, "-"]); return; }
    await fiddle();
    // guardar plantilla desde la ventana (Plantilla ▾ › Guardar como…) y Aceptar
    await page.evaluate(() => document.querySelector(".tvd [data-tvtpl]").click()); await page.waitForTimeout(60);
    await page.evaluate(() => document.querySelector(".tvd-pop [data-tps]").click()); await page.waitForTimeout(60);
    await page.evaluate(() => document.querySelector(".tvd [data-tvok]").click()); await page.waitForTimeout(100);
    const A = await state(a);
    // dibujo nuevo y aplicar la plantilla desde su ventana
    const b = await draw(k, ts, .01);
    await page.evaluate(id => TkChart.current.X.HK.drawSettings(id), b); await page.waitForTimeout(150);
    await page.evaluate(() => document.querySelector(".tvd [data-tvtpl]").click()); await page.waitForTimeout(60);
    await page.evaluate(() => document.querySelector('.tvd-pop [data-tpa="0"]').click()); await page.waitForTimeout(60);
    await page.evaluate(() => document.querySelector(".tvd [data-tvok]").click()); await page.waitForTimeout(100);
    const B = await state(b);
    // otro, aplicándola desde la barra flotante
    const c = await draw(k, ts, .02);
    await page.evaluate(id => { const X = TkChart.current.X; X.st.sel = id; X.showFloat(id, true); }, c); await page.waitForTimeout(80);
    const fb = await page.$('.tvb [data-tv="tpl"]');
    let C = null;
    if (fb) { await page.evaluate(() => document.querySelector('.tvb [data-tv="tpl"]').click()); await page.waitForTimeout(80); const t = await page.$('[data-tpa="0"]'); if (t) { await page.evaluate(() => document.querySelector('[data-tpa="0"]').click()); await page.waitForTimeout(80); C = await state(c); } }
    // «Usar estos ajustes en cada … nueva» desde la ventana de A, y uno nuevo
    await page.evaluate(() => { const X = TkChart.current.X; X.closePop && X.closePop(); X.hideFloat(); X.st.sel = null; }); await page.waitForTimeout(60);
    for (let r = 0; r < 3 && !(await page.$(".tvd [data-tvtpl]")); r++) { await page.keyboard.press("Escape"); await page.waitForTimeout(100); await page.evaluate(id => TkChart.current.X.HK.drawSettings(id), a); await page.waitForTimeout(200); }
    if (!(await page.$(".tvd [data-tvtpl]"))) { console.log("DBG", k, JSON.stringify(await page.evaluate(id => { const X = TkChart.current.X, o = X.getOv(id); return { a: !!o, n: X.ch.getOverlays({ groupId: "draw" }).map(o => o.name + ":" + o.id), modal: !document.querySelector("#modal, .gx-modal") || document.querySelector(".gx-dlg") && document.querySelector(".gx-dlg").className, ae: document.activeElement && document.activeElement.className }; }, a))); await page.screenshot({ path: "/tmp/dbg-note.png" }); }
    await page.evaluate(() => document.querySelector(".tvd [data-tvtpl]").click()); await page.waitForTimeout(60);
    await page.evaluate(() => document.querySelector(".tvd-pop [data-tpdef]").click()); await page.waitForTimeout(60);
    await page.evaluate(() => document.querySelector(".tvd [data-tvcancel]").click()); await page.waitForTimeout(80);
    const d = await draw(k, ts, .03); const Dd = d ? await state(d) : null;
    // cómo se ven: A y B en el mismo sitio, uno cada vez
    const shot = async id => { await page.evaluate(id => { const X = TkChart.current.X; X.hideFloat(); X.st.sel = null; X.ch.getOverlays({ groupId: "draw" }).forEach(o => X.ch.overrideOverlay({ id: o.id, visible: o.id === id })); }, id); await page.mouse.move(2, 2); await page.waitForTimeout(250); return PNG.sync.read(await page.screenshot({ clip: { x: box.x, y: box.y, width: box.w - 90, height: box.h } })); };
    await page.evaluate(([a, b]) => { const X = TkChart.current.X, A = X.getOv(a); X.ch.overrideOverlay({ id: b, points: A.points.map(p => ({ timestamp: p.timestamp, value: p.value })) }); }, [a, b]); // mismas coordenadas: solo se compara el estilo
    const pa = await shot(a), pb = await shot(b);
    let px = 0; for (let i = 0; i < pa.data.length; i += 4) if ((i / 4) % pa.width > 280 && (i / 4) / pa.width > 80 && Math.abs(pa.data[i] - pb.data[i]) + Math.abs(pa.data[i + 1] - pb.data[i + 1]) + Math.abs(pa.data[i + 2] - pb.data[i + 2]) > 30) px++;
    if (px > 40) require("fs").writeFileSync(`/tmp/tpl-${k}-A.png`, PNG.sync.write(pa)), require("fs").writeFileSync(`/tmp/tpl-${k}-B.png`, PNG.sync.write(pb));
    const diff = (X, Y) => { const ks = new Set([...Object.keys(X.ed), ...Object.keys(Y.ed)]); const d = []; ks.forEach(q => { if (JSON.stringify(X.ed[q]) !== JSON.stringify(Y.ed[q])) d.push(q + "=" + JSON.stringify(X.ed[q]) + "≠" + JSON.stringify(Y.ed[q])); }); if (JSON.stringify(X.tfs) !== JSON.stringify(Y.tfs)) d.push("visibilidad"); return d; };
    const d1 = diff(A, B), d2 = C ? diff(A, C) : ["(sin barra)"], d3 = Dd ? diff(A, Dd) : ["no se dibuja"];
    if (px > 40) d1.push(`se ve distinto (${px} px)`);
    res.push([k, d1.length ? "VENTANA: " + d1.join(" ") : "ok", C ? (d2.length ? "BARRA: " + d2.join(" ") : "ok") : "-", Object.keys(A.ed).length, d3.length ? "NUEVO: " + d3.join(" ") : "ok"]);
  }
  let bad = 0;
  res.forEach(r => { const okk = r[1] === "ok" && (r[2] === "ok" || r[2] === "-") && r[4] === "ok"; if (!okk) bad++; console.log((okk ? "OK  " : "MAL ") + r[0] + " (" + r[3] + " claves) · " + r[1] + " · " + r[2] + " · " + r[4]); });
  console.log(bad ? `${bad} herramientas con diferencias` : "TODAS IGUALES");
  console.log("errores:", errors.filter(e => !/TUNNEL|WebSocket|Failed to load|ERR_|favicon/.test(e)).slice(0, 5));
  await browser.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
