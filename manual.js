/* Tickora · Tu manual (22-dic-2026): lo que te funciona a ti, escrito por tus operaciones.
   No guarda nada propio: ordena lo que ya comprobó «Mejorar» (window.tkMejorarHist, en mejorar.js).
   Las reglas que no sirvieron también se quedan, para no volver a probarlas.
   Aquí no se dice en qué centrarse: eso solo lo hace Mejorar. */
(function (G) {
  "use strict";
  /* ---------- las cuentas (sin página: tests/manual.test.js) ---------- */
  const RANK = { superada: 0, prueba: 1, no: 2, aparte: 3, cambiada: 3 };
  /* de cada regla cuenta lo último que se supo; la práctica va aparte de las cuentas de verdad */
  function arrange(H) {
    const seen = new Set(), O = { ok: [], test: [], no: [], half: [] };
    (H || []).forEach(x => {
      const id = [x.k, String(x.txt || "").trim().toLowerCase(), /^p:/.test(x.acct || "") ? "p" : ""].join("|"); if (seen.has(id) || RANK[x.st] == null) return; seen.add(id);
      O[["ok", "test", "no", "half"][RANK[x.st]]].push(x);
    });
    return O;
  }
  /* los momentos en los que se abre el manual, y de qué fallos habla cada uno */
  const SITS = [["Acabo de perder", ["prisa", "subes"]], ["Voy a entrar", ["pasas", "sinstop", "persigues", "sinestr", "contra", "noconf", "news", "fakesig", "htf"]], ["Voy ganando", ["cortas"]], ["Voy perdiendo", ["mueves", "miedo", "aguantas"]], ["He llegado a mi máximo", ["demas", "limite"]], ["Estoy fuera de mi horario", ["horario"]], ["Hoy he llegado mal", ["cansado"]]], MAX = 3;
  /* solo salen los momentos en los que ya tienes una regla: primero la comprobada, luego la que está en prueba. Si las hay de verdad, no se mezclan con las de práctica */
  function moments(O) {
    return SITS.map(([l, ks]) => {
      const pick = k => { const f = L => L.filter(x => x.k === k).sort((a, b) => /^p:/.test(a.acct || "") - /^p:/.test(b.acct || ""))[0], a = f(O.ok), b = f(O.test); return a || b; };
      return { l, L: ks.map(pick).filter(Boolean).sort((a, b) => RANK[a.st] - RANK[b.st]).slice(0, MAX) };
    }).filter(m => m.L.length);
  }
  const share = q => q && q.n ? q.bad / q.n : null;
  G.TkManual = { arrange, moments, share };
  if (typeof window === "undefined") return;

  /* ---------- la página ---------- */
  const A = window.TKAPP, V = window.TK_VIEWS; if (!A || !V) return;
  const { S, esc, num, toast } = A, re = () => { S.lastView = null; A.render(); };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1), prac = x => /^p:/.test(x.acct || ""), AREA = { mente: "Mente", riesgo: "Riesgo", entrada: "Entrada", salida: "Salida", analisis: "Análisis" };
  const dia = ts => new Date(ts).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: new Date(ts).getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
  const of = q => `${q.bad} de ${q.n}`;
  const proof = x => {
    const a = x.after, b = x.before;
    if (x.st === "prueba") return `${esc(x.title)}: antes, ${of(b)} veces. La regla está en prueba${a.n ? ` y llevas ${of(a)}` : " y aún no ha hecho falta"}.`;
    return `${esc(x.title)}: antes, ${of(b)} veces; con esta regla, ${of(a)}.`;
  };
  const bar = (l, q, c) => { const v = share(q); return `<div class="mj-bar"><div><span>${l}</span><b>${v == null ? "aún nada" : of(q)}</b></div><i><u class="${c}" style="width:${v ? Math.max(2, v * 100).toFixed(1) : 0}%"></u></i></div>`; };
  const rule = (x, how) => `<article class="mn-r"><div><p class="mj-sm">${AREA[x.area] || ""}${prac(x) ? " · en práctica" : ""}${x.end ? ` · ${dia(x.end)}` : ` · desde el ${dia(x.start)}`}</p>${how === "no" ? `<h3 class="mn-no"><s>${esc(x.rule)}.</s></h3>` : `<h3>${esc(x.rule)}.</h3>`}
      <p class="mj-p">${esc(x.title)}${x.before.cost < -.05 ? `: ${of(x.before)} veces, y esas operaciones te costaron ${num(-x.before.cost, 1)} R` : ""}.</p></div>
      <div>${bar("Te pasaba, antes", x.before, "was")}${bar("Te pasa, con la regla", x.after, how === "no" ? "neg" : "")}</div></article>`;
  const sec = (t, p, L, how) => L.length ? `<section class="mj-c mn-s"><div><h2>${t}</h2><p class="mj-sm">${p}</p></div>${L.map(x => rule(x, how)).join("")}</section>` : "";

  let tries = 0, timer = 0;
  function wait() { clearTimeout(timer); if (++tries > 30) return; timer = setTimeout(() => { if (window.tkOn("manual")) (window.tkMejorarHist() || tries > 29) ? re() : wait(); }, 300); }
  const head = b => `<div class="xhead"><div><h1>Tu manual</h1><div class="small muted">Lo que te funciona a ti. Lo escriben tus operaciones.</div></div>${b || ""}</div>`;

  function view() {
    const H = window.tkMejorarHist ? window.tkMejorarHist() : [];
    if (!H) { if (tries > 29) return head() + `<div class="mj-c mj"><p class="mj-p">No se ha podido abrir tu manual. No se ha perdido nada.</p><div class="mj-acts"><button type="button" class="mj-b pri" data-mnre>Probar otra vez</button></div></div>`; wait(); return head() + `<div class="muted" aria-busy="true">Abriendo tu manual…</div>`; }
    tries = 0; const O = arrange(H), M = moments(O);
    if (!H.length) return `<div class="mj mn">${head()}<section class="mj-c mn-0"><h2>Aún está en blanco</h2><p class="mj-p">Se llena con las reglas que pruebas en Mejorar. Por ejemplo, si «me levanto 10 minutos después de perder» te sirve, se queda aquí con sus números. Si no te sirve, también, para que no la repitas.</p><div class="mj-acts"><a class="mj-b pri" href="#mejorar">Elegir mi primera regla</a></div></section></div>`;
    const i = Math.min(S.mnSit || 0, M.length - 1), m = M[i];
    return `<div class="mj mn">${head(O.ok.length || O.test.length ? `<button type="button" class="btn2" data-mnimg>Guardar como imagen</button>` : "")}
      ${m ? `<section class="tr-ms mn-ask"><span class="tr-k hl">¿Qué te está pasando ahora?</span><div class="mn-sits" role="group" aria-label="Elige el momento">${M.map((x, j) => `<button type="button" class="mj-b${j === i ? " pri" : ""}" aria-pressed="${j === i}" data-mnsit="${j}">${x.l}</button>`).join("")}</div>
        <div aria-live="polite">${m.L.map(x => `<h2>${esc(cap(x.txt))}.</h2><p class="tr-sub">${proof(x)}${prac(x) ? " Lo has visto en práctica." : ""}</p>`).join("")}</div></section>` : ""}
      ${sec("Te funciona", "Comprobado con tus operaciones.", O.ok, "ok")}
      ${sec("En prueba", "Es lo que trabajas ahora en Mejorar.", O.test)}
      ${sec("A ti no te funciona", "La probaste y te seguía pasando. Se queda aquí para que no la repitas.", O.no, "no")}
      ${O.half.length ? `<details class="mj-c mn-s"><summary>Sin comprobar <span class="small muted">${O.half.length}</span></summary><p class="mj-sm">Las cambiaste o las dejaste antes de saber si te servían.</p>${O.half.map(x => rule(x)).join("")}</details>` : ""}</div>`;
  }

  function back(x, w, h) { x.fillStyle = "#0b0b0c"; x.fillRect(0, 0, w, h); const g = x.createRadialGradient(w, 0, 0, w, 0, 820); g.addColorStop(0, "rgba(196,157,255,.26)"); g.addColorStop(1, "rgba(196,157,255,0)"); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  /* en el móvil abre «compartir»; en el ordenador, la descarga */
  async function send(canvas, name) {
    const bl = await new Promise((s, n) => canvas.toBlob(b => b ? s(b) : n(new Error("png")), "image/png")), f = new File([bl], name, { type: "image/png" });
    if (matchMedia("(pointer:coarse)").matches && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; }
    const a = document.createElement("a"), u = URL.createObjectURL(bl); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast("Imagen guardada");
  }
  /* una imagen para llevar en el móvil: tus reglas, sin dinero, cuentas ni nombre */
  function image() {
    const O = arrange(window.tkMejorarHist()), L = O.ok.slice(0, 6).map(x => [x, 1]).concat(O.test.slice(0, 2).map(x => [x, 0])), c = document.createElement("canvas"), x = c.getContext("2d"), F = getComputedStyle(document.documentElement).getPropertyValue("--head") || "sans-serif";
    const font = (z, w) => { x.font = `${w} ${z}px ${F}`; }, wrap = (s, W) => { const R = []; let l = ""; s.split(/\s+/).forEach(w => { const n = l ? l + " " + w : w; if (x.measureText(n).width > W && l) { R.push(l); l = w; } else l = n; }); return R.concat(l); };
    c.width = 1080; font(46, 700); const B = L.map(([r, ok]) => ({ r, ok, w: wrap(r.rule + ".", 890) })), h = 300 + B.reduce((s, b) => s + b.w.length * 64 + 104, 0) + 70; c.height = Math.max(1080, h);
    back(x, 1080, c.height); x.fillStyle = "#f2f2f3"; font(76, 700); x.fillText("Mi manual", 72, 158); font(34, 500); x.fillStyle = "#a9a9b2"; x.fillText("Lo que me funciona a mí", 72, 214);
    let y = 330; B.forEach(b => {
      font(46, 700); if (b.ok) { x.fillStyle = "#c49dff"; x.fillRect(72, y - 38, 6, b.w.length * 64 - 14); } x.fillStyle = "#f2f2f3"; b.w.forEach(l => { x.fillText(l, 104, y); y += 64; });
      font(30, 500); x.fillStyle = "#a9a9b2"; x.fillText(b.ok ? `Me pasaba ${of(b.r.before)} veces. Con la regla, ${of(b.r.after)}.${prac(b.r) ? " En práctica." : ""}` : "En prueba", 104, y + 2); y += 104;
    });
    font(38, 700); x.fillStyle = "#f2f2f3"; x.fillText("Tickstride", 72, c.height - 62); return c;
  }
  function bind() {
    const $ = q => document.querySelector(q), r = $("[data-mnre]"), g = $("[data-mnimg]"); if (r) r.onclick = () => { tries = 0; re(); };
    document.querySelectorAll("[data-mnsit]").forEach(b => b.onclick = () => { S.mnSit = +b.dataset.mnsit; re(); const n = $(`[data-mnsit="${S.mnSit}"]`); if (n) n.focus({ preventScroll: true }); });
    if (g) g.onclick = async () => { g.disabled = true; try { await send(image(), "mi-manual-tickstride.png"); } catch (e) { if (!e || e.name !== "AbortError") toast("No se pudo crear la imagen. Prueba otra vez"); } g.disabled = false; };
  }
  V.manual = { view, bind };
  if (S.loaded && window.tkOn("manual")) re();
})(globalThis);
