/* Tickora · hoja libre del cuaderno (dic 2026): una hoja en blanco para escribir, dibujar y analizar el gráfico.
   Se abre desde Diario › Notas › Cuaderno libre › «Hoja en blanco» (#diario/<id>). Se guarda en la página de siempre
   (docs, col «page») dentro de «hoja»; en «html» va el resumen en texto que usan el buscador, las tarjetas y el Informe.
   Las cuentas y el dibujo están en hoja-motor.js. extra.js solo llama a TK_HOJA.view / bind / thumb. */
(function () {
  "use strict";
  const H = window.TkHoja, A = window.TKAPP; if (!H || !A) return;
  const { S, sb, esc, toast, dayKey, lsGet, lsSet, isDark } = A;
  const I = (d, s, w) => `<svg width="${s || 20}" height="${s || 20}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="${w || 1.6}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = {
    sel: '<path d="M5 3l10.5 6.2-4.6 1.3-2.2 4.4z"/>', pen: '<path d="M3.5 16.5l1-4L13.4 3.6a1.4 1.4 0 012 0l1 1a1.4 1.4 0 010 2L7.5 15.5z"/><path d="M11.8 5.2l3 3"/>',
    hl: '<path d="M6 11l6.5-7 4 3.7-6.6 6.8H7.6L6 13z"/><path d="M6.6 13.8L4 16.5h4"/><path d="M11 17h6"/>', era: '<path d="M8 16.5l-4.3-4.3a1.4 1.4 0 010-2l6.4-6.4a1.4 1.4 0 012 0l4 4a1.4 1.4 0 010 2l-6.6 6.7z"/><path d="M7 7l6.3 6.3M8 16.5h8.5"/>',
    text: '<path d="M4 6V4h12v2M10 4v12.5M7.5 16.5h5"/>', shape: '<rect x="3" y="3" width="8.5" height="8.5" rx="1.5"/><circle cx="12.8" cy="12.8" r="4.2"/>',
    ana: '<path d="M3 15.500L8 9l3.500 3L17 4.500"/><circle cx="8" cy="9" r="1.500"/><circle cx="11.500" cy="12" r="1.500"/><path d="M3 18h14" stroke-dasharray="2 2.500"/>', gear: '<circle cx="10" cy="10" r="2.600"/><path d="M10 2.800l1.200 1.900 2.200-.5.5 2.200 1.900 1.200-1 2 1 2-1.900 1.200-.5 2.200-2.200-.5L10 17.200l-1.200-1.900-2.200.5-.5-2.200-1.900-1.200 1-2-1-2 1.900-1.200.5-2.200 2.200.5z"/>', lock: '<rect x="5" y="9" width="10" height="7.500" rx="1.600"/><path d="M7.200 9V6.800a2.800 2.800 0 015.600 0V9"/>', unlock: '<rect x="5" y="9" width="10" height="7.500" rx="1.600"/><path d="M7.200 9V6.800a2.800 2.800 0 015.400-1"/>', align: '<path d="M3 3v14"/><rect x="6" y="4.500" width="11" height="4" rx="1"/><rect x="6" y="11.500" width="7" height="4" rx="1"/>', guide: '<path d="M10 2.500v15M2.500 10h15" stroke-dasharray="2.500 2.500"/><rect x="6" y="6" width="8" height="8" rx="1.500"/>',
    els: '<path d="M6 3v2.5M6 13v4M14 3v4M14 14.5V17"/><rect x="4" y="5.5" width="4" height="7.5" rx="1"/><rect x="12" y="7" width="4" height="7.5" rx="1" fill="currentColor"/>', chart: '<path d="M3 3v14h14"/><path d="M6 12.5l3-4 2.5 2.2L16 5.5"/>', lista: '<rect x="3" y="3" width="5.500" height="5.500" rx="1.500"/><rect x="3" y="11.500" width="5.500" height="5.500" rx="1.500"/><path d="M11.500 5.800H17M11.500 14.200H17M4.500 5.800l1 1 1.800-2.200"/>', img: '<rect x="3" y="4" width="14" height="12" rx="2"/><circle cx="7.3" cy="8.2" r="1.3"/><path d="M4 14.5l4-3.6 2.6 2.2 2.6-2.8 3.4 3.6"/>',
    more2: '<path d="M10 4v12M4 10h12"/>', undo: '<path d="M7 4L3.5 7.5 7 11"/><path d="M3.5 7.5H12a4.5 4.5 0 010 9H8"/>', redo: '<path d="M13 4l3.5 3.5L13 11"/><path d="M16.5 7.5H8a4.5 4.5 0 000 9h4"/>', more: '<path d="M4.5 10h0M10 10h0M15.5 10h0" stroke-width="2.6"/>', back: '<path d="M12.5 4.5L7 10l5.5 5.5"/>',
    full: '<path d="M3 7V3h4M17 7V3h-4M3 13v4h4M17 13v4h-4"/>', small: '<path d="M7 3v4H3M13 3v4h4M7 17v-4H3M13 17v-4h4"/>', hand: '<path d="M6 10V5.2a1.2 1.2 0 012.4 0V9 3.9a1.2 1.2 0 012.4 0V9 4.8a1.2 1.2 0 012.4 0V10 7a1.2 1.2 0 012.3 0v5a5 5 0 01-5 5h-1a5 5 0 01-4-2l-3-4.4a1.2 1.2 0 012-1.3z"/>',
    dup: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M13 7V4.5A1.5 1.5 0 0011.5 3h-7A1.5 1.5 0 003 4.5v7A1.5 1.5 0 004.5 13H7"/>', del: '<path d="M4 6h12M8 6V4h4v2M5.5 6l.8 10.5h7.4L14.5 6"/>', name: '<path d="M3 5.5h8l5.5 4.5L11 14.5H3z"/>', flip: '<path d="M6 16V4M3 7l3-3 3 3M14 4v12M11 13l3 3 3-3"/>', order: '<rect x="3" y="3" width="9" height="9" rx="1.5" fill="currentColor" fill-opacity=".35"/><rect x="8" y="8" width="9" height="9" rx="1.5"/>',
    paper: '<path d="M10 2.8a7.2 7.2 0 1 0 0 14.4c1 0 1.5-.6 1.5-1.4 0-.9-.7-1.2-.7-2 0-.7.6-1.3 1.4-1.3h1.6a3.4 3.4 0 0 0 3.4-3.4c0-3.600-3.200-6.300-7.200-6.300z"/><path d="M6.500 10h0M8 6.500h0M12 6.300h0" stroke-width="2.400"/>',
    fit: '<path d="M3 7V4a1 1 0 011-1h3M13 3h3a1 1 0 011 1v3M17 13v3a1 1 0 01-1 1h-3M7 17H4a1 1 0 01-1-1v-3"/><circle cx="10" cy="10" r="2"/>', check: '<path d="M4.5 10.5l3.5 3.5 7.5-8"/>', down: '<path d="M10 3v10M6 9l4 4 4-4M4 17h12"/>', day: '<rect x="3" y="4.5" width="14" height="12.5" rx="2"/><path d="M3 8.5h14M7 2.5v4M13 2.5v4"/>', x: '<path d="M5 5l10 10M15 5L5 15"/>'
  };
  const TOOLS = [["sel", "Elegir", "Elegir y mover"], ["pen", "Lápiz", "Lápiz y marcador"], ["era", "Goma", "Borrar dibujos y textos. Los gráficos y las imágenes se quitan eligiéndolos"], ["text", "Texto", "Escribir. También puedes teclear sin más o hacer doble clic en un hueco"], ["shape", "Formas", "Líneas, flechas, rectángulos, círculos y más"], ["ana", "Analizar", "Las herramientas del gráfico: tendencia, canales, Fibonacci, patrones, posiciones…"], ["more", "Añadir", "Imagen, gráfico, notas, listas, tablas y velas"]];
  const X = window.TK_DIB || null; // las herramientas del gráfico (hoja-dib.js)
  /* cada elemento: [clave, nombre, dibujo de muestra 44×30] */
  const SHAPES = [["segment", "Línea", '<path d="M6 25L38 5"/>'], ["tkArrow", "Flecha", '<path d="M6 25L38 5M28 5h10v10"/>'], ["tkRect", "Rectángulo", '<rect x="7" y="5" width="30" height="20" rx="3"/>'], ["tkEllipse", "Elipse", '<ellipse cx="22" cy="15" rx="16" ry="9.500"/>'], ["tkCircle", "Círculo", '<circle cx="22" cy="15" r="11"/>'], ["tkTriangle", "Triángulo", '<path d="M22 4l15 22H7z"/>'], ["tkArrowMarker", "Flecha gruesa", '<path class="f" d="M7 21l17-9-2-4 14 0-7 12-2-4-17 9z"/>'], ["tkRotRect", "Girado", '<path d="M12 18L30 5l5 8L17 26z"/>'], ["tkPath", "Camino", '<path d="M5 24l9-10 8 6L38 5M29 5h9v9"/>'], ["tkPolyline", "Polígono", '<path d="M8 22l4-14 14-3 11 9-8 12z"/>'], ["tkCurve", "Curva", '<path d="M6 24C10 4 30 4 38 20"/>'], ["tkArc", "Arco", '<path d="M7 23a15 15 0 0130 0"/>']];
  const ELS = [
    ["Para apuntar", [["title", "Título", '<path d="M12 6h20M22 6v19"/>'], ["note", "Nota", '<path d="M9 4h26v15l-7 7H9z"/><path d="M35 19h-7v7M15 11h14M15 16h8"/>'], ["check", "Casillas", '<rect x="7" y="3" width="9" height="9" rx="2"/><path d="M9 7.500l2 2 3.500-4M21 7.500h17"/><rect x="7" y="18" width="9" height="9" rx="2"/><path d="M21 22.500h17"/>'], ["tkTable", "Tabla", '<rect x="6" y="4" width="32" height="22" rx="3"/><path d="M6 11h32M17 4v22M28 4v22"/>'], ["tkCallout", "Aviso con línea", '<circle class="f" cx="7" cy="25" r="2"/><path d="M8 24l10-9"/><rect x="18" y="5" width="20" height="11" rx="3"/>'], ["tkComment", "Comentario", '<path d="M8 5h28v14H18l-7 6v-6H8z"/>'], ["tkSignpost", "Señal", '<path d="M22 27V15"/><rect x="9" y="4" width="26" height="11" rx="3"/>'], ["tkFlag", "Bandera", '<path d="M15 27V4l16 5-16 6"/>']]],
    ["Velas", [["sketch", "Velas a mano", '<path d="M4 24C12 4 18 26 26 13S36 8 40 4" stroke-dasharray="3 3"/><g class="f"><rect x="6" y="14" width="4" height="8"/><rect x="14" y="10" width="4" height="7"/><rect x="24" y="12" width="4" height="8"/><rect x="33" y="5" width="4" height="8"/></g>'], ["cup", "Vela alcista", '<path d="M22 2v26"/><rect class="f" x="17" y="8" width="10" height="13" rx="1.5"/>'], ["cdn", "Vela bajista", '<path d="M22 2v26" class="g"/><rect class="fg" x="17" y="8" width="10" height="13" rx="1.5"/>']]]
  ];
  /* «Analizar»: los mismos grupos, nombres e iconos que en el gráfico. Fuera quedan los cursores, el pincel, el texto y la imagen, que la hoja ya tiene */
  const ANA = (() => {
    if (!X) return []; const out = [], no = /^(cursor|eraser|tkBrush|tkHighlighter|tkText|tkImage|tkEmoji)/, G = X.GROUPS.filter(g => !/^(cursor|emoji)$/.test(g[0]));
    G.forEach(g => { let c = null; g[2].forEach(([k, l]) => { if (k === "#") { c = [{ "En función del volumen": "Volumen", "Patrones de gráficos": "Patrones", "Ondas de Elliott": "Ondas", "Texto y notas": "Notas", "Medidores": "Medir" }[l] || l, []]; out.push(c); } else if (c && !no.test(k)) c[1].push([k, l]); }); });
    return out.filter(c => c[1].length);
  })();
  const DN = {}; ANA.forEach(c => c[1].forEach(([k, l]) => { DN[k] = l; })); SHAPES.forEach(([k, l]) => { if (!DN[k]) DN[k] = l; });
  const isX = k => !!DN[k] && !!X, fam = k => k === "tkLong" || k === "tkShort" ? "tkPos" : k; // fam: nombre de la herramienta en el gráfico
  const TAGS = ["HH", "HL", "LH", "LL", "BOS", "CHoCH", "Liquidez", "Soporte", "Resistencia", "Entrada", "Stop", "Objetivo"];
  const NOTE = { title: 1, note: 1, check: 1, tkCallout: 1, tkComment: 1, tkSignpost: 1, tkNote: 1, tkTable: 1 }, PLACE = Object.assign({ title: 1, note: 1, check: 1, cup: 1, cdn: 1, tag: 1 }, Object.fromEntries(Object.keys(DN).map(k => [k, 1])));
  const HINT = { title: "Toca donde quieras el título", note: "Toca donde quieras la nota", check: "Toca donde quieras la lista", sketch: "Dibuja el recorrido del precio y saldrán las velas", tkLong: "Toca donde quieras la entrada", tkShort: "Toca donde quieras la entrada", cup: "Toca donde quieras la vela", cdn: "Toca donde quieras la vela", tag: "Toca donde quieras la etiqueta", text: "Toca donde quieras escribir" };
  const HASC = { pen: 1, text: 1, tag: 1, dib: 1 }, HASW = { pen: "w" }, HASV = { tag: "Texto de la etiqueta", dib: "Escribe un texto", img: "Texto debajo de la imagen", velas: "Texto debajo del gráfico", candle: "Texto debajo de la vela" };
  const txt = i => i.t === "dib" ? i.e.text || "" : i.v || "", withTxt = (i, v) => i.t === "dib" ? Object.assign({}, i, { e: Object.assign({}, i.e, { text: v }) }) : Object.assign({}, i, { v });
  const DW = [1.5, 3, 5], dW = i => X && X.leveled(i.n) ? i.e.lvW || 1 : i.e.width || 1.5, dD = i => (X && X.leveled(i.n) ? i.e.lvD : i.e.dash) || "solid";
  const WID = [2, 4, 8], HLW = [12, 20, 32], SIZ = [["S", 15], ["M", 20], ["L", 30], ["XL", 46]];

  { const c = document.createElement("canvas").getContext("2d"), memo = new Map(); // ancho de verdad de cada texto
    H.setMeasure((t, s, b) => { const z = Math.max(14, Math.min(32, Math.round(s))) /* la letra Inter es más ancha en tamaños pequeños: se mide en el suyo */, k = (b ? 1 : 0) + "|" + z + t; let v = memo.get(k); if (v == null) { c.font = `${b ? 700 : 450} ${z}px ${H.FONT}`; v = c.measureText(t).width; if (memo.size > 5000) memo.clear(); memo.set(k, v); } return v * s / z; });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { memo.clear(); if (live) live.repaint(); }); }
  const themeFor = h => { const C = window.TkChart && TkChart.U && TkChart.U.CFG || {}, ok = v => /^#[0-9a-f]{6}$/i.test(v || ""); return H.themeOf(h.paper, isDark(), Object.assign({}, ok(C.up) ? { up: C.up } : {}, ok(C.down) ? { down: C.down } : {})); };

  let first = null; // con qué empieza la próxima hoja que se abra («chart» o «trade»)
  let live = null; // la hoja abierta: sobrevive a los repintados de la página
  const view = p => `<div class="hj-host" data-hj="${esc(p.id)}"></div>`;
  function bind(p, D) {
    const host = document.querySelector("[data-hj]"); if (!host) return;
    if (live && live.id !== p.id) live.close();
    if (!live) live = open(p, D);
    host.appendChild(live.root); live.layout();
  }

  function open(p, D) {
    const h = H.clean(p.hoja); let skip = false, L = h.it, past = [], next = [], sel = [], tool = L.length ? "sel" : "pen", tagV = "HH", pop = null, Z = 1, ox = 0, oy = 0, th = themeFor(h), placed = false, penSeen = false, ed = null, dead = false, wait0 = false;
    const st = Object.assign({ c: "tinta", hc: "amarillo", ec: "morado", w: 1, hw: 1, s: 1, g: 1, d: {}, cat: "", rec: [] }, lsGet("tk-hoja", {})); let bld = null; // bld: el dibujo de varios puntos que se está poniendo
    if (X) L = L.map(i => X.from(i, L, th)); // las primeras hojas: sus líneas, zonas y niveles pasan a ser los del gráfico
    if (!H.COL[st.c]) st.c = "tinta"; if (!H.COL[st.hc]) st.hc = "amarillo"; if (!H.COL[st.ec]) st.ec = "morado"; ["w", "hw"].forEach(k => { if (!WID[st[k]]) st[k] = 1; }); if (!SIZ[st.s]) st.s = 1;
    const keepSt = () => lsSet("tk-hoja", st);
    const root = document.createElement("section"); root.className = "hj"; root.setAttribute("aria-label", "Hoja libre");
    root.innerHTML = `<header class="hj-bar"><a class="hj-b hj-back" href="#diario" aria-label="Volver a tus hojas">${I(IC.back, 18, 2)}<span>Mis hojas</span></a>
        <input class="hj-title" placeholder="Sin título" maxlength="120" aria-label="Título de la hoja" value="${esc(p.title || "")}">
        <span class="hj-saved" role="status"></span>
        <button type="button" class="hj-b" data-a="undo" title="Deshacer (Ctrl+Z)" aria-label="Deshacer">${I(IC.undo)}</button><button type="button" class="hj-b" data-a="redo" title="Rehacer (Ctrl+Mayús+Z)" aria-label="Rehacer">${I(IC.redo)}</button>
        <button type="button" class="hj-b hj-pb" data-a="paper" title="Color y fondo de la hoja" aria-label="Fondo de la hoja" aria-haspopup="true">${I(IC.paper)}<span>Fondo</span></button>
        <button type="button" class="hj-b hj-pc" data-a="full" title="Pantalla completa" aria-label="Pantalla completa">${I(IC.full)}</button>
        <button type="button" class="hj-b" data-a="menu" title="Más opciones" aria-label="Más opciones" aria-haspopup="true">${I(IC.more)}</button></header>
      <div class="hj-body"><nav class="hj-tools" role="toolbar" aria-label="Herramientas">${TOOLS.map(([k, l, t]) => `<button type="button" data-t="${k}" title="${esc(t)}" aria-label="${esc(l)}">${I(k === "more" ? IC.more2 : IC[k], 21)}<span>${l}</span></button>`).join("")}</nav>
        <div class="hj-stage" tabindex="0" role="application" aria-label="Hoja en blanco"><svg class="hj-svg"><g class="hj-w"><g class="hj-it"></g><g class="hj-tmp"></g></g><g class="hj-gl"></g><g class="hj-ui"></g></svg>
          <div class="hj-empty"><b>Tu hoja en blanco</b><span>Empieza a escribir o a dibujar, sin más. O elige:</span>
            <div class="hj-st">${[["write", "text", "Escribir"], ["draw", "pen", "Dibujar"], ["photo", "img", "Imagen"], ["chart", "chart", "Gráfico"]].map(([k, i, l]) => `<button type="button" data-go="${k}">${I(IC[i], 22)}<span>${l}</span></button>`).join("")}</div>
            </div>
          <div class="hj-opt" role="toolbar" aria-label="Opciones" hidden></div><div class="hj-act" role="toolbar" aria-label="Lo elegido" hidden></div><div class="hj-hint" role="status" hidden></div>
          <div class="hj-zoom"><button type="button" data-a="hand" title="Mover la hoja. También con la barra espaciadora o con dos dedos" aria-label="Mover la hoja">${I(IC.hand, 18)}</button><button type="button" data-a="zo" aria-label="Alejar">−</button><button type="button" data-a="z1" class="hj-pct" title="Tamaño normal" aria-label="Tamaño normal">100 %</button><button type="button" data-a="zi" aria-label="Acercar">+</button><button type="button" data-a="fit" title="Ver toda la hoja" aria-label="Ver toda la hoja">${I(IC.fit, 18)}</button></div></div></div>
      <input type="file" accept="image/*" hidden>`;
    const $ = q => root.querySelector(q), stage = $(".hj-stage"), W = $(".hj-w"), GI = $(".hj-it"), TMP = $(".hj-tmp"), UI = $(".hj-ui"), GL = $(".hj-gl"), OPT = $(".hj-opt"), ACT = $(".hj-act"), HN = $(".hj-hint"), title = $(".hj-title"), saved = $(".hj-saved"), file = $("input[type=file]");
    const NS = "http://www.w3.org/2000/svg", nodes = new Map();

    /* ---- guardar ---- */
    let timer = null, dirty = false, busy = null;
    const setSaved = (k, t) => { saved.dataset.k = k; saved.innerHTML = (k === "ok" ? I(IC.check, 14, 2.2) : "") + `<span>${t}</span>`; };
    const mark = () => { dirty = true; setSaved("w", "Guardando…"); clearTimeout(timer); timer = setTimeout(flush, L.some(i => i.t === "img") ? 1500 : 800); };
    async function flush() {
      if (busy) return busy.then(() => dirty ? flush() : undefined);
      if (!dirty || p.gone) return; dirty = false; clearTimeout(timer); delete p.fresh;
      p.title = title.value.trim(); p.hoja = { v: 2, bg: h.bg, paper: h.paper, it: L }; p.html = H.html(p.hoja);
      busy = D.savePage(p).catch(() => false); const ok = await busy; busy = null;
      if (!ok) { dirty = true; setSaved("no", "Sin guardar"); clearTimeout(timer); if (!p.gone) timer = setTimeout(flush, 6000); } // lo vuelve a intentar solo
      else if (!dirty) setSaved("ok", "Guardado");
    }

    /* ---- pintar ---- */
    const node = s => { const g = document.createElementNS(NS, "g"); g.innerHTML = s; return g; };
    const onChart = it => it.t === "dib" && X && X.under(it, L) !== H.dib.chart(it); // sus precios dependen del gráfico de debajo
    function paint() {
      const seen = new Set(L); nodes.forEach((n, it) => { if (!seen.has(it)) { n.remove(); nodes.delete(it); } });
      L.forEach((it, i) => { let n = nodes.get(it); if (!n || onChart(it)) { const m = node(H.draw(it, th, L)); if (n) n.replaceWith(m); n = m; nodes.set(it, n); } if (GI.children[i] !== n) GI.insertBefore(n, GI.children[i] || null); });
      $(".hj-empty").hidden = L.length > 0 || !!ed || skip || !!bld || !!PLACE[tool] || !!wait0; $('[data-a="undo"]').disabled = !past.length; $('[data-a="redo"]').disabled = !next.length;
      paintUi();
    }
    function repaint() { th = themeFor(h); nodes.forEach(n => n.remove()); nodes.clear(); root.classList.toggle("hj-dark", th.dark); stage.style.setProperty("--pap", th.paper); view_(); paint(); opts(); }
    const sx = x => x * Z + ox, sy = y => y * Z + oy;
    function paintUi() {
      sel = sel.filter(i => L.includes(i)); let s = ""; const b1 = sel.length === 1 && H.box(sel[0]), hr = b1 ? Math.max(8, Math.min(matchMedia("(pointer:coarse)").matches ? 17 : 11, sel[0].t === "dib" ? 99 : Math.max(b1.w, b1.h) * Z / 5)) : 0; // en cosas pequeñas, que las asas no tapen lo de dentro
      sel.forEach(it => { const b = H.box(it), q = 5; if (it.t !== "dib" || sel.length > 1 || it.lk || X && X.ANN(it.n)) s += `<rect class="hj-sb${it.lk ? " lk" : ""}" x="${sx(b.x) - q}" y="${sy(b.y) - q}" width="${b.w * Z + 2 * q}" height="${b.h * Z + 2 * q}" rx="4"/>`; });
      if (sel.length === 1 && !ed) H.handles(sel[0]).forEach(k => { const m = /^([ns])([we])$|^tw$/.exec(k.k), X = sx(k.x) + (m ? (m[2] === "w" ? -6 : 6) : 0), Y = sy(k.y) + (m && m[1] ? (m[1] === "n" ? -6 : 6) : 0); s += `<g data-h="${k.k}" style="cursor:${k.cur}"><circle class="hj-hh" cx="${X}" cy="${Y}" r="${hr}"/><circle class="hj-hd" cx="${X}" cy="${Y}" r="5"/></g>`; }); // un poco por fuera, para no tapar las letras
      UI.innerHTML = s; placeAct();
    }
    function view_() {
      W.setAttribute("transform", `translate(${ox} ${oy}) scale(${Z})`);
      const g = 28 * Z * (Z < .5 ? 2 : 1), c = th.dark ? "rgba(255,255,255," : "rgba(20,20,22,";
      stage.style.backgroundImage = h.bg === "liso" ? "none" : h.bg === "puntos" ? `radial-gradient(circle at 1px 1px,${c}.2) 1px,transparent 1.4px)` : h.bg === "rayas" ? `linear-gradient(${c}.1) 1px,transparent 1px)` : `linear-gradient(${c}.08) 1px,transparent 1px),linear-gradient(90deg,${c}.08) 1px,transparent 1px)`;
      stage.style.backgroundSize = `${g}px ${g}px`; stage.style.backgroundPosition = `${ox}px ${oy}px`; $(".hj-pct").textContent = Math.round(Z * 100) + " %"; paintUi(); if (ed) ed.place();
    }
    function zoomAt(x, y, k) { const z = Math.max(.15, Math.min(6, Z * k)); ox = x - (x - ox) * z / Z; oy = y - (y - oy) * z / Z; Z = z; view_(); }
    function fit() { const b = H.boxAll(L), r = stage.getBoundingClientRect(); if (!r.width) return; if (!b) { Z = 1; ox = 0; oy = 0; return view_(); } const m = Math.min(48, r.width * .07), up = 40; Z = Math.max(.15, Math.min(1, (r.width - 2 * m) / Math.max(b.w, 1), (r.height - m - 2 * up) / Math.max(b.h, 1))); ox = (r.width - b.w * Z) / 2 - b.x * Z; oy = Math.max(up, (r.height - b.h * Z) / 2) - b.y * Z; view_(); }
    /* al abrir: en el móvil, a lo ancho y desde arriba, para que las letras no salgan diminutas */
    function start_() { fit(); const b = H.boxAll(L), w = stage.clientWidth; if (!b || w >= 700) return; const z = Math.min(1, (w - 28) / Math.max(b.w, 1)); if (z <= Z * 1.05) return; Z = Math.max(.35, z); ox = (w - b.w * Z) / 2 - b.x * Z; oy = 64 - b.y * Z; view_(); }
    function layout() { const r = root.getBoundingClientRect(); if (!root.classList.contains("full")) root.style.setProperty("--hj-top", Math.max(0, Math.round(r.top + (window.scrollY || 0))) + "px"); if (!placed && stage.clientWidth) { placed = true; start_(); } }

    /* ---- cambios (con deshacer) ---- */
    const commit = N => { past.push(L); if (past.length > 200) past.shift(); next = []; L = N; paint(); mark(); };
    const undo = (a, b) => { if (ed) ed.end(); if (bld && a === past) { bld.p.pop(); bld.cur = null; if (bld.p.length) ghostB(); else { bld = null; TMP.innerHTML = ""; } paint(); opts(); return; } /* a medio dibujo, quita solo el último punto */ if (!a.length) return; b.push(L); L = a.pop(); paint(); opts(); mark(); };
    const swap = m => L.map(i => m.get(i) || i); // m: antiguo → nuevo
    const change = f => { const m = new Map(sel.map(i => [i, f(i)])); sel = sel.map(i => m.get(i)); commit(swap(m)); opts(); };
    const conv = its => X ? its.map(i => X.from(i, L.concat(its), th)) : its, add = its => { commit(L.concat(its)); };
    const setTool = t => { if (ed) ed.end(); bld = null; TMP.innerHTML = GL.innerHTML = ""; tool = t; if (t !== "sel") sel = []; closePop(); paint(); opts(); };
    const choose = its => { tool = "sel"; sel = its; paintUi(); opts(); };
    const remove = () => { if (!sel.length) return; const s = new Set(sel.filter(i => !i.lk)); if (!s.size) { toast("Está bloqueado. Desbloquéalo para borrarlo"); return; } sel = []; commit(L.filter(i => !s.has(i))); opts(); };
    const dup = () => { if (!sel.length) return; const n = sel.map(i => { const m = H.move(i, 24, 24); delete m.lk; return m; }); add(n); choose(n); };

    /* ---- barra de opciones ---- */
    function opts() {
      root.dataset.tool = tool; root.querySelectorAll("[data-t]").forEach(b => { const k = b.dataset.t; b.setAttribute("aria-pressed", String(k === tool || (k === "shape" && SHAPES.some(x => x[0] === tool)) || (k === "pen" && tool === "hl") || (k === "ana" && isX(tool) && !SHAPES.some(x => x[0] === tool) && !ELS[0][1].some(x => x[0] === tool)) || (k === "more" && (tool === "sketch" || (PLACE[tool] && (!isX(tool) || ELS[0][1].some(x => x[0] === tool))))))); });
      $('[data-a="hand"]').setAttribute("aria-pressed", String(tool === "hand"));
      const O = sel.length ? sel : null, one = O && O.length === 1 ? O[0] : null, kind = { cup: "candle", cdn: "candle", title: "text", note: "text", check: "text" }[tool] || (isX(tool) ? "dib" : tool), has = M => O ? O.some(i => M[i.t]) : !!M[kind === "hl" ? "pen" : kind];
      const cur = O ? (O.find(i => HASC[i.t]) || {}).c : colOf(), isHl = O ? O.every(i => i.hl) : tool === "hl", WW = isHl ? HLW : WID, wOf = i => i[HASW[i.t]], cw = O ? wOf(O.find(i => HASW[i.t]) || {}) : WW[isHl ? st.hw : st.w];
      let s = "", a = "";
      if (!O && (tool === "pen" || tool === "hl")) s += `<span class="hj-ps">${[["pen", "Lápiz"], ["hl", "Marcador"]].map(([k, l]) => `<button type="button" data-pen="${k}" aria-pressed="${k === tool}" title="${l}" aria-label="${l}">${I(IC[k], 19)}</button>`).join("")}</span>`;
      const dibs = O ? O.filter(i => i.t === "dib") : [], onlyPos = dibs.length && dibs.every(i => i.n === "tkPos") || (!O && fam(tool) === "tkPos");
      if (has(HASC) && !(onlyPos && (!O || dibs.length === O.length))) s += `<span class="hj-cs">${Object.keys(H.COL).map(k => `<button type="button" data-c="${k}" aria-pressed="${k === cur}" title="${H.NAMES[k]}" aria-label="${H.NAMES[k]}" style="--k:${th.col(k)}"></button>`).join("")}</span>`;
      if (has(HASW)) s += `<span class="hj-ws">${WW.map((w, i) => `<button type="button" data-w="${i}" aria-pressed="${w === cw}" aria-label="${["Fino", "Medio", "Grueso"][i]}" title="${["Fino", "Medio", "Grueso"][i]}"><i style="height:${[2, 4, 7][i]}px"></i></button>`).join("")}</span>`;
      if (O && dibs.length === O.length && !onlyPos && !dibs.every(i => X && (X.ANN(i.n) || X.noLine(i.n)))) { const w = dW(dibs[0]), d = dD(dibs[0]); s += `<span class="hj-ws">${DW.map((v, i) => `<button type="button" data-dw="${v}" aria-pressed="${v === w}" aria-label="${["Fino", "Medio", "Grueso"][i]}" title="${["Fino", "Medio", "Grueso"][i]}"><i style="height:${[2, 4, 7][i]}px"></i></button>`).join("")}</span><button type="button" data-o="dash" aria-pressed="${d !== "solid"}" title="Línea discontinua" aria-label="Línea discontinua">${I('<path d="M2 10h3.5M8.2 10h3.5M14.5 10H18"/>', 19, 2.2)}</button>`; }
      if (has({ text: 1 })) { const t = O && O.find(i => i.t === "text"), z = t ? t.s : SIZ[st.s][1]; s += `<span class="hj-ss">${SIZ.map(([l, v], i) => `<button type="button" data-s="${i}" aria-pressed="${v === z}" aria-label="Letra ${["pequeña", "normal", "grande", "de título"][i]}" title="Letra ${["pequeña", "normal", "grande", "de título"][i]}" style="font-size:${[12, 15, 19, 23][i]}px">A</button>`).join("")}</span><button type="button" data-o="bold" aria-pressed="${!!(t ? t.b : st.b)}" title="Negrita" aria-label="Negrita"><b>B</b></button><button type="button" data-o="note" aria-pressed="${!!(t ? t.n : st.n)}" title="Con fondo, como una nota adhesiva" aria-label="Con fondo">${I('<path d="M4 4h12v8l-4 4H4z"/><path d="M16 12h-4v4"/>', 18)}</button>`; }
      if (O) {
        if (one && !one.lk && (HASV[one.t] || one.t === "text")) a += `<button type="button" data-o="name" class="hj-tx">${I(one.t === "text" ? IC.pen : IC.text, 17)}<span>${one.t === "text" ? "Editar" : "Texto"}</span></button>`;
        if (one && !one.lk && one.t === "dib" && X) a += `<button type="button" data-o="set" class="hj-tx" title="Colores, líneas, niveles y texto, como en el gráfico">${I(IC.gear, 17)}<span>Ajustes</span></button>`;
        if (one && H.isPos(one) && !one.lk) a += `<button type="button" data-o="flip" title="${one.e.side === "sell" ? "Pasar a compra" : "Pasar a venta"}" aria-label="${one.e.side === "sell" ? "Pasar a compra" : "Pasar a venta"}">${I(IC.flip, 18)}</button>`;
        if (O.length > 1) a += `<button type="button" data-o="align" class="hj-tx">${I(IC.align, 17)}<span>Alinear</span></button>`;
        a += `<button type="button" data-o="dup" title="Duplicar (Ctrl+D)" aria-label="Duplicar">${I(IC.dup, 18)}</button><button type="button" data-o="order" title="${O.every((i, k) => L[k] === i) ? "Traer delante" : "Enviar detrás"}" aria-label="${O.every((i, k) => L[k] === i) ? "Traer delante" : "Enviar detrás"}">${I(IC.order, 18)}</button><button type="button" data-o="lock" aria-pressed="${O.every(i => i.lk)}" title="${O.every(i => i.lk) ? "Desbloquear" : "Bloquear: no se mueve ni se borra"}" aria-label="${O.every(i => i.lk) ? "Desbloquear" : "Bloquear"}">${I(O.every(i => i.lk) ? IC.lock : IC.unlock, 18)}</button><button type="button" data-o="del" title="Borrar (Supr)" aria-label="Borrar">${I(IC.del, 18)}</button>`;
      }
      OPT.innerHTML = s; OPT.hidden = !s; ACT.innerHTML = a; placeAct(); const nP = isX(tool) && tool !== "tkLong" && tool !== "tkShort" ? X.tool(tool).steps : 0, nB = bld ? bld.p.length : 0, hint = sel.length || ed ? "" : HINT[tool] || (!nP ? "" : X.FREE[tool] ? (nB ? "Toca el siguiente punto. Para acabar, toca otra vez el último" : DN[tool] + ": toca el primer punto") : nP === 1 ? `${DN[tool]}: toca donde lo quieras` : nB ? `Toca el punto ${nB + 1} de ${nP}` : nP === 2 ? `${DN[tool]}: arrastra, o toca los dos puntos` : `${DN[tool]}: toca el punto 1 de ${nP}`); HN.textContent = hint; HN.hidden = !hint;
    }
    /* lo que se puede hacer con lo elegido, siempre a su lado y siempre a la vista */
    function placeAct() {
      ACT.hidden = !sel.length || !!ed || !!act || !ACT.innerHTML; if (ACT.hidden) return;
      const b = H.boxAll(sel), w = ACT.offsetWidth, k = ACT.offsetHeight, top = OPT.hidden ? 8 : OPT.offsetTop + OPT.offsetHeight + 8, SH = stage.clientHeight, a = sy(b.y) - k - 16, z = sy(b.y + b.h) + 16;
      ACT.style.left = Math.max(8, Math.min(stage.clientWidth - w - 8, sx(b.x + b.w / 2) - w / 2)) + "px"; ACT.style.top = Math.max(top, a >= top ? Math.min(a, SH - k - 64) : Math.min(z, SH - k - 64)) + "px";
    }
    const colKey = () => tool === "hl" ? "hc" : tool === "pen" || tool === "text" || SHAPES.some(x => x[0] === tool) ? "c" : "ec", colOf = () => st[colKey()];
    ["pointerdown", "mousedown"].forEach(t => OPT.addEventListener(t, e => { if (ed) e.preventDefault(); })); ACT.addEventListener("click", e => onOpt(e)); // cambiar el color sin dejar de escribir
    OPT.addEventListener("click", e => onOpt(e));
    function onOpt(e) {
      const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
      if (ed && ed.it && (d.c || d.s || d.o === "bold" || d.o === "note")) { if (d.c) ed.it.c = st.c = d.c; if (d.s) { st.s = +d.s; ed.it.s = SIZ[d.s][1]; } if (d.o === "bold") ed.it.b = st.b = ed.it.b ? 0 : 1; if (d.o === "note") ed.it.n = st.n = ed.it.n ? 0 : 1; keepSt(); ed.place(); opts(); return; }
      if (d.c) { if (sel.length) { change(i => i.t === "dib" ? recolor(i, d.c) : HASC[i.t] ? Object.assign({}, i, { c: d.c }) : i); if (sel.some(i => i.t === "dib")) { st.ec = d.c; keepSt(); } } else { st[colKey()] = d.c; keepSt(); opts(); } }
      else if (d.w) { if (sel.length) change(i => HASW[i.t] ? Object.assign({}, i, { [HASW[i.t]]: (i.hl ? HLW : WID)[d.w] }) : i); else { st[tool === "hl" ? "hw" : "w"] = +d.w; keepSt(); opts(); } }
      else if (d.dw) { change(i => i.t === "dib" ? restyle(i, X.leveled(i.n) ? { lvW: +d.dw } : { width: +d.dw }) : i); recall(sel[0]); }
      else if (d.s) { st.s = +d.s; keepSt(); if (sel.length) change(i => i.t === "text" ? Object.assign({}, i, { s: SIZ[d.s][1] }) : i); else opts(); }
      else if (d.o === "bold" || d.o === "note") { const k = d.o === "bold" ? "b" : "n", v = sel.length ? (sel.find(i => i.t === "text")[k] ? 0 : 1) : st[k] ? 0 : 1; st[k] = v; keepSt(); if (sel.length) change(i => i.t === "text" ? Object.assign({}, i, { [k]: v }) : i); else opts(); }
      else if (d.o === "dash") { const v = dD(sel[0]) === "solid" ? "dashed" : "solid"; change(i => i.t === "dib" ? restyle(i, X.leveled(i.n) ? { lvD: v } : { dash: v }) : i); recall(sel[0]); }
      else if (d.o === "set") sets(sel[0]);
      else if (d.o === "lock") { const v = !sel.every(i => i.lk); change(i => { const n = Object.assign({}, i, { lk: 1 }); if (!v) delete n.lk; return n; }); }
      else if (d.o === "align") alignPop(b);
      else if (d.o === "flip") change(H.flip); else if (d.o === "dup") dup(); else if (d.o === "del") remove();
      else if (d.o === "order") { const s = new Set(sel); const low = sel.every((i, k) => L[k] === i), R = L.filter(i => !s.has(i)); commit(low ? R.concat(sel) : L.filter(i => s.has(i)).concat(R)); opts(); }
      else if (d.o === "name") edit(sel[0]);
    }

    /* ---- los dibujos del gráfico: color, línea y su ventana de ajustes ---- */
    const restyle = (i, o) => Object.assign({}, i, { e: Object.assign({}, i.e, o) }), recolor = (i, c) => { const e = Object.assign({}, i.e); delete e.color; if (X.leveled(i.n)) { e.one = true; delete e.oneC; } return Object.assign({}, i, { c, e }); };
    /* el siguiente dibujo de esa herramienta sale como dejaste el último, igual que en el gráfico */
    const recall = i => { if (!i || i.t !== "dib") return; const e = Object.assign({}, i.e); ["text", "title", "side"].forEach(k => delete e[k]); st.d[i.n] = e; keepSt(); };
    function sets(it, tab) {
      if (!X || it.t !== "dib" || it.lk) return; closePop(); let now = it;
      const swapNode = n => { const g = nodes.get(it); if (g) g.innerHTML = H.draw(n, th, L.map(i => i === it ? n : i)); now = n; };
      ACT.hidden = true; const okk = X.settings({ it, L, th, live: n => { if (!dead) swapNode(n); }, end: n => { if (dead) return; if (!n || JSON.stringify(n) === JSON.stringify(it)) { if (now !== it) swapNode(it); placeAct(); } else { sel = [n]; commit(swap(new Map([[it, n]]))); recall(n); opts(); } stage.focus({ preventScroll: true }); } }, tab); if (!okk) placeAct();
    }
    function alignPop(btn) { openPop("align", btn, `<b class="hj-k">Alinear</b><div class="hj-sg">${[["l", "Izquierda"], ["c", "Centro"], ["r", "Derecha"], ["t", "Arriba"], ["m", "En medio"], ["b", "Abajo"]].map(([k, l]) => `<button type="button" data-al="${k}">${l}</button>`).join("")}</div><b class="hj-k">Misma separación</b><div class="hj-sg"><button type="button" data-al="col">Uno debajo de otro</button><button type="button" data-al="row">Uno al lado de otro</button></div>`); }
    function doAlign(how) { const D2 = H.align(sel, how), m = new Map(); sel.forEach((i, k) => { if (!i.lk) [i].concat(H.riders(L, i)).forEach(r => { if (!m.has(r)) m.set(r, H.move(r, D2[k][0], D2[k][1])); }); }); sel = sel.map(i => m.get(i) || i); commit(swap(m)); opts(); }

    /* ---- guías ---- */
    const guides = e => st.g && !(e && (e.altKey || e.ctrlKey || e.metaKey)), tolG = e => (e && e.pointerType === "touch" ? 10 : 7) / Z;
    /* con qué se alinea: lo que se ve en la pantalla y no se está moviendo (los trazos a mano no cuentan) */
    const others = skip2 => { const a = -ox / Z, b = -oy / Z, c = a + stage.clientWidth / Z, d = b + stage.clientHeight / Z; return L.filter(i => i.t !== "pen" && !skip2.has(i) && !(i.t === "dib" && H.chartAt(L, i.p[0], i.p[1]))).map(H.box).filter(q => q.x < c && q.x + q.w > a && q.y < d && q.y + q.h > b).slice(-150); };
    function showG(g) { GL.innerHTML = (g || []).map(l => { const a = sx(l.x1), b = sy(l.y1), c = sx(l.x2), d = sy(l.y2), h2 = l.y1 === l.y2; return `<path class="${l.gap ? "gp" : ""}" d="M${a} ${b}L${c} ${d}${l.gap ? h2 ? `M${a} ${b - 5}v10M${c} ${d - 5}v10` : `M${a - 5} ${b}h10M${c - 5} ${d}h10` : ""}"/>`; }).join(""); }
    /* lo nuevo cae alineado con lo de alrededor */
    function settle(it, e) { if (!guides(e) || H.chartAt(L, H.box(it).x + 1, H.box(it).y + 1)) return it; const k = H.snap(H.box(it), others(new Set([it])), 14 / Z); return k.dx || k.dy ? H.move(it, k.dx, k.dy) : it; }

    /* ---- escribir ---- */
    function edit(it, at) {
      if (ed) ed.end();
      const isT = !it || it.t === "text", ta = document.createElement(isT ? "textarea" : "input"); ta.className = "hj-ed" + (isT ? "" : " one"); ta.setAttribute("aria-label", isT ? "Escribe aquí" : HASV[it.t]);
      if (!it && !at.keep) { const k = guides() && !H.chartAt(L, at.x, at.y) ? H.snap({ x: at.x, y: at.y - SIZ[st.s][1] * .7, w: .01, h: SIZ[st.s][1] * H.LH }, others(new Set()), 14 / Z) : null; if (k) at = { x: at.x + k.dx, y: at.y + k.dy }; } // el texto nuevo empieza en línea con lo de alrededor
      const cur = isT ? Object.assign(it ? Object.assign({}, it) : { t: "text", x: at.x, y: at.y - SIZ[st.s][1] * .7, w: Math.max(160, Math.min(560, (stage.clientWidth - 24 - sx(at.x)) / Z)), s: SIZ[st.s][1], c: st.c, b: st.b ? 1 : 0, n: st.n ? 1 : 0, v: "" }) : Object.assign({}, it);
      if (it && nodes.get(it) && isT) nodes.get(it).style.display = "none";
      ta.value = txt(cur); if (isT && cur.ph) ta.placeholder = cur.ph; if (!isT) { ta.maxLength = 200; ta.placeholder = it.n === "tkTable" ? "Columnas con , y filas con ;" : HASV[it.t]; }
      const place = () => {
        if (!isT) { const b = H.box(it); ta.style.left = Math.max(8, Math.min(stage.clientWidth - 228, sx(b.x))) + "px"; ta.style.top = Math.max(60, Math.min(stage.clientHeight - 110, sy(b.y) - 48)) + "px"; return; }
        ta.style.cssText = `left:${sx(cur.x)}px;top:${sy(cur.y)}px;width:${cur.w + 4}px;font-size:${cur.s}px;line-height:${H.LH};font-weight:${cur.b ? 700 : 450};color:${cur.n ? th.col("tinta") : th.col(cur.c)};caret-color:${th.col("morado")};transform:scale(${Z});${cur.n ? `background:color-mix(in srgb,${th.col(cur.c)} 16%,${th.paper});box-shadow:0 0 0 14px color-mix(in srgb,${th.col(cur.c)} 16%,${th.paper})` : ""}`;
        ta.style.height = "auto"; ta.style.height = Math.max(cur.s * H.LH, cur.mh || 0, ta.scrollHeight) + "px";
      };
      const end = no => {
        if (!ed) return; ed = null; ta.remove(); if (kb && kb[1] === oy) { oy = kb[0]; view_(); } // al cerrar el teclado, la hoja vuelve a su sitio
         const v = ta.value.replace(/\s+$/, "").replace(/^[-*] /gm, "• ").replace(/^\[ ?\] ?/gm, "☐ ").replace(/^\[x\] ?/gim, "☑ ").replace(/(?:\n[☐☑•])+$/, ""); // «- » hace una lista y «[] » una casilla; el último renglón, si está vacío, sobra
        if (it && nodes.get(it)) nodes.get(it).style.display = "";
        if (no) { paint(); return; }
        if (isT && !v.replace(/[☐☑•\s]/g, "")) { if (it && it.ph) { if (it.v) { const n = Object.assign({}, cur, { v: "" }); commit(swap(new Map([[it, n]]))); } else paint(); } else if (it) commit(L.filter(i => i !== it)); else paint(); opts(); return; }
        const n = isT ? Object.assign({}, cur, { v }) : withTxt(cur, v.trim()); if (!isT && it.t === "tag" && !n.v) { paint(); return; }
        if (it) { if (JSON.stringify(n) === JSON.stringify(it)) { paint(); return; } const was = sel.includes(it), m = new Map([[it, n]]), o = H.box(it), dh = isT && it.ph ? H.box(n).h - o.h : 0; if (dh > 0) L.forEach(i => { const q = H.box(i); if (i !== it && q.y >= o.y + o.h - 2 && q.x < o.x + o.w && q.x + q.w > o.x) m.set(i, H.move(i, 0, dh)); }); commit(swap(m)); /* si la nota crece, lo de debajo baja */ if (was) sel = [n]; } else add([n]);
        paintUi(); opts();
      };
      let kb = null; ed = { end, place, ta, it: isT ? cur : null }; stage.appendChild(ta); place(); paint(); if (isT) {
        ta.addEventListener("input", () => { // «- » se vuelve punto y «[] » casilla al momento
          const a = ta.selectionStart, s = ta.value.lastIndexOf("\n", a - 1) + 1, k = /^(?:[-*]|\[ ?\]) $/.exec(ta.value.slice(s, a)); if (k) ta.setRangeText(k[0][0] === "[" ? "☐ " : "• ", s, a, "end"); place();
        });
        tool = "text"; sel = []; paintUi(); opts(); }
      ta.addEventListener("keydown", e => { e.stopPropagation();
        if (isT && e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.isComposing) { // la lista sigue sola; en un renglón vacío, se acaba
          const a = ta.selectionStart, s = ta.value.lastIndexOf("\n", a - 1) + 1, l = ta.value.slice(s, a), k = /^([☐☑•]|[-*]|\[ ?\])(?: |$)/.exec(l);
          if (k) { e.preventDefault(); if (l.length <= k[0].length) ta.setRangeText("", s, a, "end"); else ta.setRangeText("\n" + (k[1] === "☑" ? "☐" : k[1]) + " ", a, ta.selectionEnd, "end"); place(); return; }
        } if (e.key === "Escape" || (e.key === "Enter" && (!isT || e.ctrlKey || e.metaKey))) { e.preventDefault(); end(); if (tool === "text") setTool("sel"); stage.focus({ preventScroll: true }); } });
      ta.addEventListener("blur", () => setTimeout(() => { if (ed && ed.place === place && document.activeElement !== ta) { end(); if (tool === "text") setTool("sel"); } }, 0));
      if (matchMedia("(pointer:coarse)").matches && isT && sy(cur.y) > stage.clientHeight * .35) { const was = oy; oy -= sy(cur.y) - stage.clientHeight * .22; kb = [was, oy]; view_(); } // que no lo tape el teclado
      ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length);
    }

    /* ---- poner cosas nuevas ---- */
    function dib(k, p, more) {
      const n = fam(k), e = Object.assign({ width: 1.5 }, JSON.parse(JSON.stringify(st.d[n] || {})), more); if (n === "tkPos") { e.side = k === "tkShort" ? "sell" : "buy"; const g = H.chartAt(L, p[0], p[1]); if (!st.d[n]) { e.lbPnl = false; if (g && g.w < 520) e.compact = true; } } if (n === "tkTable") Object.assign(e, { text: "Mercado,Entrada,Stop;—,—,—" }); if (n === "tkPriceLabel" && !e.text) e.size = e.size || 13;
      return { t: "dib", n, p, e, c: colOf() };
    }
    /* de varios puntos: se tocan uno a uno (o se arrastra para poner dos de golpe) y se ve cómo va quedando */
    const flat = P2 => P2.flatMap(q => [q.x, q.y]);
    function ghostB() { const P2 = bld.p.concat(bld.cur ? [bld.cur] : []), it = P2.length > 1 && H.cleanItem(dib(bld.k, flat(P2))); TMP.innerHTML = (it ? `<g opacity=".8">${H.draw(it, th, L)}</g>` : "") + bld.p.map(q => `<circle cx="${q.x}" cy="${q.y}" r="${4 / Z}" fill="${th.col("morado")}"/>`).join(""); }
    const ptAt = (w, e, prev) => { if (!guides(e)) { showG(); return w; } const q = H.snapPt(w.x, w.y, others(new Set()), tolG(e), L, prev); showG(q.g); return { x: q.x, y: q.y }; };
    function point(q, e) {
      const k = tool, N = X.tool(k).steps, free = X.FREE[k]; if (!bld) { if ((X.BARS[k] && !needs(k, q))) return; bld = { k, p: [] }; }
      const P2 = bld.p, l = P2[P2.length - 1], near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * Z < 12;
      if (l && near(l, q)) { if (free && P2.length > 1) finish(); return; }
      if (k === "tkPolyline" && P2.length > 2 && near(P2[0], q)) { finish({ closed: true }); return; }
      P2.push(q); bld.cur = null; if (P2.length >= N) finish(); else { ghostB(); paint(); opts(); }
    }
    /* las que miran las velas necesitan un gráfico debajo */
    function needs(k, q) { const c = H.chartAt(L, q.x, q.y); if (!c) { toast(`«${DN[k]}» mira las velas: ponlo encima de un gráfico`); return false; } if (X.VOL[k] && !(c.vo && c.vo.some(v => v > 0))) { toast("Este gráfico no trae el volumen. Vuelve a traerlo desde «Añadir» y prueba otra vez"); return false; } return true; }
    function finish(more) {
      const b = bld, k = b.k; bld = null; TMP.innerHTML = ""; showG(); if (b.p.length < Math.min(2, X.tool(k).steps)) { setTool("sel"); return; }
      let it = H.cleanItem(dib(k, flat(b.p), more)); if (!it) return; if (b.p.length === 1 && X.ANN(it.n)) it = settle(it); add([it]); choose([it]); used(k); if (NOTE[k] || (it.n === "tkPriceLabel" && !H.dib.chart(it))) edit(it);
    }
    const used = k => { st.rec = [k].concat((st.rec || []).filter(x => x !== k)).slice(0, 5); keepSt(); };
    function make(k, a, b, tap) {
      const x = Math.min(a.x, b.x), w = Math.abs(a.x - b.x), h2 = Math.abs(a.y - b.y), c = colOf(), z = 1 / Math.max(.5, Math.min(Z, 1.5));
      switch (k) {
        case "cup": case "cdn": { const W2 = tap ? 26 * z : Math.max(w, 8), H2 = tap ? 120 * z : Math.max(h2, 8); return { t: "candle", up: k === "cup" ? 1 : 0, a: .2, z: .2, x: tap ? a.x - W2 / 2 : x, y: tap ? a.y - H2 / 2 : Math.min(a.y, b.y), w: W2, h: H2 }; }
        case "tkLong": case "tkShort": {
          const up = k === "tkLong" ? -1 : 1, g = H.chartAt(L, a.x, a.y), q = g && H.plot(g); let d = tap ? 50 * z : Math.max(14, h2 / 2), W2 = tap ? 200 * z : Math.max(w, 60); const x0 = tap ? a.x : x;
          if (q) { W2 = Math.max(30, Math.min(W2, q.x + q.w - x0)); d = Math.max(8, Math.min(d, up < 0 ? (a.y - q.y) / 2 : a.y - q.y, up < 0 ? q.y + q.h - a.y : (q.y + q.h - a.y) / 2)); } // que quepa en el gráfico
          return dib(k, [x0, a.y, x0, a.y - up * d, x0, a.y + up * 2 * d, x0 + W2, a.y]);
        }
        case "title": return { t: "text", c: "tinta", x: a.x, y: a.y - 20, w: 460, s: 30, b: 1, v: "", ph: "Título" };
        case "note": return { t: "text", c, x: a.x, y: a.y, w: 250, s: 16, n: 1, fix: 1, mh: 88, v: "", ph: "Escribe aquí…" };
        case "check": return { t: "text", c: "tinta", x: a.x, y: a.y - 10, w: 320, s: 18, v: "☐ " };
        case "tag": return { t: "tag", c, x: b.x, y: b.y, v: tagV };
      }
    }

    /* ---- dedo, ratón y lápiz ---- */
    const P = new Map(); let act = null, space = false, lastTap = 0, lastAt = { X: -99, Y: -99 };
    const loc = e => { const r = stage.getBoundingClientRect(); return { X: e.clientX - r.left, Y: e.clientY - r.top }; }, wor = q => ({ x: (q.X - ox) / Z, y: (q.Y - oy) / Z });
    const cancel = () => { TMP.innerHTML = GL.innerHTML = ""; if (act && act.k === "drag") { act.nodes.forEach(([n]) => n.removeAttribute("transform")); GI.querySelectorAll("[data-ghost]").forEach(n => n.remove()); nodes.forEach(n => { n.style.display = ""; }); } if (act && act.gone) act.gone.forEach(i => { const n = nodes.get(i); if (n) n.style.opacity = ""; }); act = null; };
    stage.addEventListener("pointerdown", e => {
      if (e.target.closest(".hj-opt,.hj-act,.hj-zoom,.hj-ed,.hj-empty button")) return;
      closePop(); if (ed) { const wasNew = tool === "text"; ed.end(); if (wasNew) { setTool("sel"); return; } }
      e.preventDefault(); stage.focus({ preventScroll: true }); try { stage.setPointerCapture(e.pointerId); } catch (x) { /* ya se levantó */ }
      const q = loc(e), w = wor(q); P.set(e.pointerId, q); if (e.pointerType === "pen") penSeen = true;
      if (P.size === 2) { cancel(); if (bld) ghostB(); const [a, b] = [...P.values()]; act = { k: "pinch", d: Math.hypot(a.X - b.X, a.Y - b.Y), mx: (a.X + b.X) / 2, my: (a.Y + b.Y) / 2 }; return; }
      if (P.size > 2 || act) return;
      const drawT = tool === "pen" || tool === "hl" || tool === "era";
      if (e.button === 1 || space || tool === "hand" || (penSeen && e.pointerType === "touch" && drawT)) { act = { k: "pan", X: q.X, Y: q.Y }; root.classList.add("grab"); return; } // con lápiz digital, el dedo mueve la hoja
      if (e.button !== 0) return;
      const tol = (e.pointerType === "touch" ? 14 : 7) / Z;
      if (tool === "pen" || tool === "hl" || tool === "sketch") { act = { k: "ink", p: [w.x, w.y], el: null }; ink(); return; }
      if (tool === "era") { act = { k: "era", gone: new Set(), w }; erase(w, tol); return; }
      if (tool === "text") { act = { k: "text", w, q }; return; }
      if (isX(tool) && tool !== "tkLong" && tool !== "tkShort") { const s2 = ptAt(w, e, bld && bld.p[bld.p.length - 1]); act = { k: "pts", a: s2, q, tap: true }; return; }
      if (PLACE[tool]) { const s2 = tool === "tkLong" || tool === "tkShort" ? ptAt(w, e) : w; act = { k: "place", a: s2, b: s2, q, tap: true }; if (tool !== "tag") return; ghost(); return; }
      const t = H.hit(L, w.x, w.y, tol), now = Date.now(), quick = now - lastTap < 350 && act === null, dbl = quick && sel.length === 1 && t === sel[0], was = sel.length === 1 && sel[0] === t; lastTap = now;
      if (!t && quick && !sel.length && Math.hypot(q.X - lastAt.X, q.Y - lastAt.Y) < 24) { act = { k: "none" }; lastTap = 0; setTimeout(() => { act = null; write(w); }, 0); return; } // doble toque en un hueco: escribir ahí
      lastAt = q;
      if (dbl && t && !t.lk && (t.t === "text" || HASV[t.t]) && !e.target.closest("[data-h]")) { act = { k: "none" }; lastTap = 0; setTimeout(() => { act = null; if (t.t === "dib" && !X.ANN(t.n)) sets(t); else edit(t); }, 0); return; }
      const hEl = e.target.closest("[data-h]");
      if (hEl && sel.length === 1) { const rid = H.riders(L, sel[0]); act = { k: "size", hk: hEl.dataset.h, it: sel[0], n: null, a: w, rid, O: others(new Set(rid.concat(sel))) }; return; }
      if (!t) { if (!e.shiftKey) { sel = []; } act = { k: "box", a: w, b: w, base: sel.slice(), touch: e.pointerType === "touch", q }; paintUi(); opts(); return; }
      if (e.shiftKey) sel = sel.includes(t) ? sel.filter(i => i !== t) : sel.concat([t]); else if (!sel.includes(t)) sel = [t];
      const mv = new Set(sel); sel.forEach(i => H.riders(L, i).forEach(r => mv.add(r))); // lo dibujado encima del gráfico va con él
      sel.forEach(i => { if (i.lk) mv.delete(i); }); if (t.lk || !mv.size) { act = { k: "none" }; paintUi(); opts(); return; }
      act = { k: "drag", t, was, solo: !e.shiftKey, a: w, q, moved: false, its: L.filter(i => mv.has(i)), nodes: [], dx: 0, dy: 0, b0: H.boxAll(sel.filter(i => !i.lk)), O: others(mv), pt: t.t === "dib" && H.chartAt(L, t.p[0], t.p[1]) ? 1 : 0 }; act.nodes = act.its.map(i => [nodes.get(i), i]); paintUi(); opts();
    });
    function ink() {
      if (tool === "sketch") { const v = H.sketch(act.p); TMP.innerHTML = (v ? H.draw(v, th, L) : "") + `<path d="${H.penPath(act.p)}" fill="none" stroke="${th.col("gris")}" stroke-width="${1.5 / Z}" stroke-dasharray="${4 / Z} ${4 / Z}"/>`; act.v = v; return; }
      const it = penItem(act.p); if (!act.el) { TMP.innerHTML = H.draw(it, th, L); act.el = TMP.firstChild; } else act.el.setAttribute("d", H.penPath(act.p));
    }
    const penItem = pts => tool === "hl" ? { t: "pen", c: st.hc, w: HLW[st.hw], hl: 1, p: pts } : { t: "pen", c: st.c, w: WID[st.w], p: pts };
    function erase(w, tol) { L.forEach(i => { if (!act.gone.has(i) && !H.isBase(i) && H.touches(i, w.x, w.y, tol)) { act.gone.add(i); nodes.get(i).style.opacity = .15; } }); }
    function ghost() { TMP.innerHTML = `<g opacity=".75">${H.draw(H.cleanItem(rnd(make(tool, act.a, act.b, act.tap))) || { t: "" }, th, L)}</g>`; }
    const rnd = o => { const n = {}; for (const k in o) n[k] = typeof o[k] === "number" ? Math.round(o[k] * 1000) / 1000 : o[k]; return n; };
    stage.addEventListener("pointermove", e => {
      if (!P.has(e.pointerId)) { if (e.pointerType !== "touch" && !act && !ed && isX(tool) && !e.target.closest(".hj-opt,.hj-act,.hj-zoom")) { const w = ptAt(wor(loc(e)), e, bld && bld.p[bld.p.length - 1]); if (bld) { bld.cur = w; ghostB(); } } return; } const q = loc(e), w = wor(q); P.set(e.pointerId, q); if (!act) return;
      if (act.k === "pinch") { if (P.size < 2) return; const [a, b] = [...P.values()], d = Math.hypot(a.X - b.X, a.Y - b.Y), mx = (a.X + b.X) / 2, my = (a.Y + b.Y) / 2; ox += mx - act.mx; oy += my - act.my; zoomAt(mx, my, d / Math.max(1, act.d)); act.d = d; act.mx = mx; act.my = my; return; }
      if (act.k === "pan") { ox += q.X - act.X; oy += q.Y - act.Y; act.X = q.X; act.Y = q.Y; view_(); return; }
      if (act.k === "ink") { const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (ev.length ? ev : [e]).forEach(c => { const m = wor(loc(c)), n = act.p.length; if (Math.hypot(m.x - act.p[n - 2], m.y - act.p[n - 1]) > .8 / Z) act.p.push(m.x, m.y); }); if (e.shiftKey && tool !== "sketch") act.p = [act.p[0], act.p[1], w.x, Math.abs(w.y - act.p[1]) < Math.abs(w.x - act.p[0]) * .2 ? act.p[1] : w.y]; ink(); return; }
      if (act.k === "era") { const tol = (e.pointerType === "touch" ? 14 : 7) / Z, o = act.w, n = Math.min(200, Math.ceil(Math.hypot(w.x - o.x, w.y - o.y) / tol)); for (let i = 1; i <= n; i++) erase({ x: o.x + (w.x - o.x) * i / n, y: o.y + (w.y - o.y) * i / n }, tol); act.w = w; return; } // si vas rápido, tampoco se salta nada
      if (act.k === "pts") { if (Math.hypot(q.X - act.q.X, q.Y - act.q.Y) > 8) act.tap = false; if (act.tap) return; const from = X.tool(tool).steps === 1 ? null : bld ? bld.p[bld.p.length - 1] : act.a; let b = ptAt(w, e, from); if (e.shiftKey && from) { const l = H.drag({ x1: from.x, y1: from.y, x2: w.x, y2: w.y }, "p2", w.x, w.y, true); b = { x: l.x2, y: l.y2 }; showG(); } act.b = b; const was = bld; bld = { k: tool, p: was ? was.p : X.tool(tool).steps === 1 ? [] : [act.a], cur: b }; ghostB(); bld = was; return; }
      if (act.k === "place") { if (Math.hypot(q.X - act.q.X, q.Y - act.q.Y) > 8) act.tap = false; act.b = w; if (!act.tap) ghost(); return; }
      if (act.k === "size") {
        if (guides(e)) { // al estirar, también se ajusta a los bordes de lo demás y a las velas
          const it = act.it, i = /^q\d/.test(act.hk) ? +act.hk.slice(1) * 2 : -1, from = i < 0 || it.p.length < 4 ? null : { x: it.p[i ? i - 2 : 2], y: it.p[(i ? i - 2 : 2) + 1] }, k = H.snapPt(w.x, w.y, act.O, tolG(e), L, from), solo = it.t === "img" || it.t === "text";
          if (!k.hx && !k.hy && !k.mag) showG(); else if (solo) { if (k.hx) { w.x = k.x; if (/^[ns][ew]$/.test(act.hk)) { const b = H.box(it); w.y = /^n/.test(act.hk) ? b.y + b.h : b.y; } showG(k.g.filter(l => l.x1 === l.x2)); } else showG(); } else { w.x = k.x; w.y = k.y; showG(k.g); }
        }
        if (act.rid.length) { const f = H.cornerF(act.it, act.hk, w.x, w.y, e.shiftKey); act.n = H.apply(act.it, f); act.rn = act.rid.map(i => H.apply(i, i.t === "text" || i.t === "pen" ? Object.assign({}, f) : f)); }
        else act.n = H.drag(act.it, act.hk, w.x, w.y, e.shiftKey);
        const all = [[act.it, act.n]].concat(act.rid.map((i, j) => [i, act.rn[j]])), m = new Map(all), L2 = swap(m); // se pinta en su sitio, sin tocar todavía la lista
        all.forEach(([o, n]) => { nodes.get(o).innerHTML = H.draw(n, th, L2); }); const s0 = sel, l0 = L; L = L2; sel = [act.n]; paintUi(); L = l0; sel = s0; return;
      }
      if (act.k === "drag") { if (!act.moved && Math.hypot(q.X - act.q.X, q.Y - act.q.Y) < 5) return; act.moved = true; ACT.hidden = true; act.dx = w.x - act.a.x; act.dy = w.y - act.a.y; if (e.shiftKey) { if (Math.abs(act.dx) > Math.abs(act.dy)) act.dy = 0; else act.dx = 0; } if (guides(e) && !act.pt) { const k = H.snap(Object.assign({}, act.b0, { x: act.b0.x + act.dx, y: act.b0.y + act.dy }), act.O, tolG(e)); if (!e.shiftKey || act.dx) act.dx += k.dx; if (!e.shiftKey || act.dy) act.dy += k.dy; showG(e.shiftKey ? [] : k.g); } else showG(); act.nodes.forEach(([n]) => n.setAttribute("transform", `translate(${act.dx} ${act.dy})`)); UI.setAttribute("transform", `translate(${act.dx * Z} ${act.dy * Z})`); return; }
      if (act.k === "box") { if (act.touch) { if (Math.hypot(q.X - act.q.X, q.Y - act.q.Y) > 6 || act.pan) { act.pan = true; ox += q.X - act.q.X; oy += q.Y - act.q.Y; act.q = q; view_(); } return; } // con el dedo, arrastrar en un hueco mueve la hoja
        act.b = w; const a = act.a, B = { x: Math.min(a.x, w.x), y: Math.min(a.y, w.y), w: Math.abs(a.x - w.x), h: Math.abs(a.y - w.y) }; sel = [...new Set(act.base.concat(L.filter(i => { const b = H.box(i); return b.x >= B.x && b.y >= B.y && b.x + b.w <= B.x + B.w && b.y + b.h <= B.y + B.h; })))]; paintUi(); UI.insertAdjacentHTML("beforeend", `<rect class="hj-mq" x="${sx(B.x)}" y="${sy(B.y)}" width="${B.w * Z}" height="${B.h * Z}"/>`); }
    });
    const up = e => {
      if (!P.has(e.pointerId)) return; P.delete(e.pointerId); const a = act; if (!a) return;
      if (a.k === "pinch") { if (!P.size) act = null; return; }
      root.classList.remove("grab"); UI.removeAttribute("transform"); act = null; TMP.innerHTML = GL.innerHTML = "";
      if (e.type === "pointercancel") { act = a; cancel(); if (bld) ghostB(); if (a.k === "size") { [a.it].concat(a.rid).forEach(i => { nodes.get(i).innerHTML = H.draw(i, th, L); }); } paintUi(); return; }
      if (a.k === "ink") { if (tool === "sketch") { if (a.v) { add([a.v]); choose([a.v]); } else toast("Dibuja un recorrido más largo, de izquierda a derecha"); return; } add([penItem(H.simplify(a.p, .35 / Z))]); return; }
      if (a.k === "era") { if (a.gone.size) commit(L.filter(i => !a.gone.has(i))); return; }
      if (a.k === "text") { edit(null, a.w); return; }
      if (a.k === "pts") { const b = bld; if (a.tap) point(a.a, e); else { if (!b && X.tool(tool).steps > 1) point(a.a, e); if (b || bld || X.tool(tool).steps === 1) point(a.b, e); } return; }
      if (a.k === "place") { const k0 = tool, it = H.cleanItem(rnd(make(tool, a.a, a.b, a.tap))); if (it) { const n = a.tap && it.t !== "dib" && it.t !== "tag" ? settle(it, e) : it; add([n]); choose([n]); if (it.t === "dib") used(k0); if (NOTE[k0]) edit(n); } return; }
      if (a.k === "size") { if (a.n) { const m = new Map([[a.it, a.n]].concat(a.rid.map((i, j) => [i, a.rn[j]]))); sel = [a.n]; commit(swap(m)); } return; }
      if (a.k === "drag") { a.nodes.forEach(([n]) => n.removeAttribute("transform")); if (a.moved) { const m = new Map(a.its.map(i => [i, H.move(i, a.dx, a.dy)])); sel = sel.map(i => m.get(i) || i); commit(swap(m)); } else if (a.solo && a.t.t === "text") { const w = wor(loc(e)), i = H.checkAt(a.t, w.x, w.y); if (i >= 0) { const n = H.toggle(a.t, i); sel = []; commit(swap(new Map([[a.t, n]]))); opts(); } else if (a.was || (a.t.ph && !a.t.v)) edit(a.t); } return; } // un toque marca la casilla; en un texto ya elegido, o en un hueco por rellenar, abre para escribir
      if (a.k === "box") { paintUi(); opts(); }
    };
    stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up); ["pointerup", "pointercancel"].forEach(t => stage.addEventListener(t, () => placeAct()));
    stage.addEventListener("wheel", e => { if (e.target.closest(".hj-ed")) return; e.preventDefault(); const q = loc(e), k = e.deltaMode === 1 ? 18 : 1; if (e.ctrlKey || e.metaKey) zoomAt(q.X, q.Y, Math.exp(-e.deltaY * k * .0045)); else { ox -= (e.shiftKey ? e.deltaY : e.deltaX) * k; oy -= (e.shiftKey ? 0 : e.deltaY) * k; view_(); } }, { passive: false });
    stage.addEventListener("touchend", () => { if (ed && document.activeElement !== ed.ta) ed.ta.focus({ preventScroll: true }); }); // iPhone: el teclado solo sale si se pide al levantar el dedo
    ["touchstart", "gesturestart"].forEach(t => stage.addEventListener(t, e => { if (!e.target.closest(".hj-ed,.hj-opt,.hj-act,.hj-zoom,.hj-empty button")) e.preventDefault(); }, { passive: false })); // iPhone: ni lupa ni ampliar la página

    /* ---- paneles ---- */
    function closePop() { if (pop) { pop.remove(); pop = null; } }
    function openPop(k, btn, html) { const was = pop && pop.dataset.k === k; closePop(); if (was) return null; pop = document.createElement("div"); pop.className = "hj-pop"; pop.dataset.k = k; pop.innerHTML = html; root.appendChild(pop); if (!matchMedia("(max-width:760px)").matches) { const r = root.getBoundingClientRect(), b = btn.getBoundingClientRect(); if (k === "align") { pop.style.left = Math.max(8, Math.min(r.width - pop.offsetWidth - 8, b.left - r.left)) + "px"; pop.style.top = Math.max(8, Math.min(r.height - pop.offsetHeight - 12, b.bottom - r.top + 8)) + "px"; } else if (k === "menu" || k === "paper") { pop.style.right = r.right - b.right + "px"; pop.style.top = b.bottom - r.top + 8 + "px"; } else { pop.style.left = b.right - r.left + 12 + "px"; pop.style.top = (k === "ana" ? 60 : Math.max(8, Math.min(b.top - r.top - 20, r.height - pop.offsetHeight - 12))) + "px"; } } return pop; }
    const tile = ([k, l, s]) => `<button type="button" data-p="${k}"><svg viewBox="0 0 44 30" aria-hidden="true">${s}</svg><span>${l}</span></button>`;
    root.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
      if (d.go) go(d.go); else if (d.pen) { skip = true; setTool(d.pen); }
      else if (d.t) {
        if (d.t === "shape") openPop("shape", b, `<div class="hj-g">${SHAPES.map(tile).join("")}</div>`);
        else if (d.t === "ana") anaPop(b);
        else if (d.t === "more") openPop("more", b, `<div class="hj-big">${[["img", "Imagen"], ["chart", "Gráfico"]].map(([k, l]) => `<button type="button" data-t="${k}">${I(IC[k], 21)}<span>${l}</span></button>`).join("")}</div>` + ELS.map(([l, E]) => `<b class="hj-k">${l}</b><div class="hj-g">${E.filter(x => !/^tk/.test(x[0]) || X).map(tile).join("")}</div>`).join("") + `<b class="hj-k">Etiquetas</b><div class="hj-tg">${TAGS.map(t => `<button type="button" data-tag="${t}">${t}</button>`).join("")}</div>`);
        else if (d.t === "img") { closePop(); file.click(); } else if (d.t === "chart") { closePop(); if (ed) ed.end(); chartModal(); }
        else { skip = true; setTool(d.t); }
      } else if (d.cat) { st.cat = d.cat; keepSt(); anaPop(); } else if (d.al) { closePop(); doAlign(d.al); } else if (d.p) setTool(d.p); else if (d.tag) { tagV = d.tag; setTool("tag"); }
      else if (d.bg) { h.bg = d.bg; view_(); mark(); paperPop(); } else if (d.paper) { h.paper = d.paper; repaint(); mark(); paperPop(); }
      else if (d.a === "undo") undo(past, next); else if (d.a === "redo") undo(next, past); else if (d.a === "hand") setTool(tool === "hand" ? "sel" : "hand");
      else if (d.a === "zi" || d.a === "zo") zoomAt(stage.clientWidth / 2, stage.clientHeight / 2, d.a === "zi" ? 1.25 : .8); else if (d.a === "z1") zoomAt(stage.clientWidth / 2, stage.clientHeight / 2, 1 / Z); else if (d.a === "fit") fit();
      else if (d.a === "full") full(!root.classList.contains("full")); else if (d.a === "menu") menu(b); else if (d.a === "paper") paperPop(b);
      else if (d.a === "guide") { st.g = st.g ? 0 : 1; keepSt(); menu(); }
      else if (d.a === "day") { p.day = p.day ? null : dayKey(p.created || Date.now()); mark(); menu(); }
      else if (d.a === "png") { closePop(); png(); } else if (d.a === "del") { closePop(); erasePage(); }
    });
    /* las herramientas del gráfico, por grupos; arriba, las últimas que has usado */
    function anaPop(btn) {
      const cat = ANA.find(c => c[0] === st.cat) || ANA[0]; if (!cat) return; const row = ([k, l]) => `<button type="button" class="hj-mi" data-p="${k}">${X.icon(k, 20)}<span>${esc(l)}</span></button>`, rec = (st.rec || []).filter(k => DN[k]);
      const s = (rec.length ? `<b class="hj-k">Últimas</b><div class="hj-rc">${rec.map(k => `<button type="button" data-p="${k}" title="${esc(DN[k])}" aria-label="${esc(DN[k])}">${X.icon(k, 21)}</button>`).join("")}</div>` : "") + `<div class="hj-ct">${ANA.map(c => `<button type="button" data-cat="${esc(c[0])}" aria-pressed="${c === cat}">${esc(c[0])}</button>`).join("")}</div><div class="hj-ls">${cat[1].map(row).join("")}</div>`;
      if (btn) openPop("ana", btn, s); else if (pop) { const x = pop.querySelector(".hj-ct").scrollLeft; pop.innerHTML = s; pop.scrollTop = 0; pop.querySelector(".hj-ct").scrollLeft = x; } // cambia de grupo sin moverse
    }
    function paperPop(btn) {
      const own = h.paper[0] === "#", sw = (k, l, c) => `<button type="button" data-paper="${k}" aria-pressed="${k === h.paper}" title="${l}" aria-label="${l}" style="--k:${c}"></button>`;
      const s = `<b class="hj-k">Color de la hoja</b><div class="hj-pp">${Object.entries(H.PAPERS).map(([k, [l, c]]) => sw(k, l, c)).join("")}<label class="hj-own${own ? " on" : ""}" title="Otro color" style="--k:${own ? h.paper : "transparent"}">${own ? "" : I('<path d="M10 4v12M4 10h12"/>', 16, 2)}<input type="color" aria-label="Otro color" value="${own ? h.paper : th.paper}"></label></div>
        <div class="hj-sg"><button type="button" data-paper="app" aria-pressed="${h.paper === "app"}">Como la app</button></div>
        <b class="hj-k">Dibujo de fondo</b><div class="hj-sg">${[["liso", "Liso"], ["puntos", "Puntos"], ["cuadros", "Cuadros"], ["rayas", "Rayas"]].map(([k, l]) => `<button type="button" data-bg="${k}" aria-pressed="${k === h.bg}">${l}</button>`).join("")}</div>`;
      if (btn) { if (!openPop("paper", btn, s)) return; } else if (pop) pop.innerHTML = s; else return;
      const c = pop.querySelector("input"); c.oninput = () => { h.paper = c.value; repaint(); mark(); pop.querySelectorAll("[data-paper]").forEach(b => b.setAttribute("aria-pressed", "false")); const l = c.parentNode; l.classList.add("on"); l.style.setProperty("--k", c.value); }; // sin rehacer el panel: se cerraría el selector de color
    }
    function menu(btn) {
      const s = `<button type="button" class="hj-mi" data-a="day" aria-pressed="${!!p.day}">${I(IC.day, 18)}<span>${p.day ? "Unida al " + new Date(p.day + "T12:00").toLocaleDateString("es-ES", { day: "numeric", month: "long" }) : "Unir a un día"}<small>${p.day ? "Toca para separarla" : "Saldrá en el informe y en el calendario del día en que la creaste"}</small></span></button>
        <button type="button" class="hj-mi" data-a="guide" aria-pressed="${!!st.g}">${I(IC.guide, 18)}<span>${st.g ? "Guías puestas" : "Guías quitadas"}<small>${st.g ? "Todo se alinea solo y se pega a las velas. Toca para quitarlas" : "Toca para que todo se alinee solo"}</small></span></button>
        <button type="button" class="hj-mi" data-a="png">${I(IC.down, 18)}<span>Descargar como imagen</span></button><button type="button" class="hj-mi" data-a="del">${I(IC.del, 18)}<span>Borrar la hoja</span></button>`;
      if (btn) openPop("menu", btn, s); else if (pop) pop.innerHTML = s;
    }
    function full(on) { root.classList.toggle("full", on); const b = $('[data-a="full"]'); b.innerHTML = I(on ? IC.small : IC.full); b.title = on ? "Salir de pantalla completa" : "Pantalla completa"; b.setAttribute("aria-label", b.title); layout(); }
    async function erasePage() {
      if (!(await window.tkConfirm("¿Borrar esta hoja? No se puede deshacer.", { ok: "Borrar", danger: true }))) return;
      p.gone = true; if (busy) await busy; // que un guardado a medias no la vuelva a crear
      const { error } = await sb.from("docs").delete().eq("col", "page").eq("id", p.id); if (error) { p.gone = false; toast("No se pudo borrar"); return; }
      S.pages = S.pages.filter(x => x.id !== p.id); dirty = false; location.hash = "#diario"; toast("Hoja borrada");
    }
    async function png() {
      const tp = Object.assign({}, th, { noph: 1 }), v = H.svg({ it: L }, tp); if (!v) { toast("La hoja está vacía"); return; }
      try {
        const k = Math.min(2, 5000 / Math.max(v.w, v.h)), o = H.svg({ it: L }, tp, { size: [Math.round(v.w * k), Math.round(v.h * k)] }), url = URL.createObjectURL(new Blob([o.s], { type: "image/svg+xml" })), im = new Image(); im.src = url; await im.decode();
        const c = document.createElement("canvas"); c.width = Math.round(v.w * k); c.height = Math.round(v.h * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        const bl = await new Promise(r => c.toBlob(r, "image/png")), a = document.createElement("a"); a.href = URL.createObjectURL(bl); a.download = (title.value.trim() || "Hoja de Tickstride").replace(/[\\/:*?"<>|]/g, "") + ".png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      } catch (x) { toast("No se pudo crear la imagen"); }
    }

    /* ---- imágenes ---- */
    const center = () => wor({ X: stage.clientWidth / 2, Y: stage.clientHeight / 2 });
    async function addImg(f, at) {
      if (!f) return;
      try { const src = await D.compress(f), im = new Image(); im.src = src; await im.decode(); const k = Math.min(1, stage.clientWidth * .8 / Z / im.width, stage.clientHeight * .7 / Z / im.height), w = im.width * k, hh = im.height * k, c = at || center(), it = H.cleanItem(rnd({ t: "img", x: c.x - w / 2, y: c.y - hh / 2, w, h: hh, src })); if (dead || !it) return; add([it]); choose([it]); }
      catch (x) { toast("No se pudo añadir la imagen"); }
    }
    file.onchange = () => { addImg(file.files[0]); file.value = ""; };
    stage.addEventListener("dragover", e => e.preventDefault()); stage.addEventListener("drop", e => { e.preventDefault(); const f = [...(e.dataTransfer.files || [])].find(x => x.type.startsWith("image/")); if (f) addImg(f, wor(loc(e))); });
    const free = e => !dead && root.isConnected && !document.querySelector(".xmodal,.mk-root,.tk-askn,.hj-set:not([hidden])") && !(e.target.closest && e.target.closest("input,textarea,select,[contenteditable=true]"));
    const onPaste = e => {
      if (!free(e)) return; const c = e.clipboardData; if (!c) return; const f = [...(c.items || [])].find(i => i.type.startsWith("image/")); if (f) { e.preventDefault(); addImg(f.getAsFile()); return; }
      const t = c.getData("text/plain").trim(); if (t.startsWith(CLIP)) { e.preventDefault(); let its = []; try { its = JSON.parse(t.slice(CLIP.length)).map(H.cleanItem).filter(Boolean); } catch (x) { return; } if (!its.length) return; const b = H.boxAll(its), m = center(), see = sx(b.x) > 0 && sy(b.y) > 0 && sx(b.x + b.w) < stage.clientWidth && sy(b.y + b.h) < stage.clientHeight; pasted = pasted.t === t ? { t, n: pasted.n + 1 } : { t, n: 1 }; its = its.map(i => { const n = H.move(i, see ? 24 * pasted.n : m.x - b.x - b.w / 2, see ? 24 * pasted.n : m.y - b.y - b.h / 2); delete n.lk; return n; }); add(its); choose(its); return; }
      if (t) { e.preventDefault(); const m = center(), it = H.cleanItem(rnd({ t: "text", x: m.x - 200, y: m.y - 40, w: 420, s: SIZ[st.s][1], c: st.c, v: t.slice(0, 20000) })); add([it]); choose([it]); }
    };
    /* copiar y cortar lo elegido: vale para esta hoja o para otra */
    const CLIP = "tickora-hoja:"; let pasted = {};
    const onCopy = e => { if (!free(e) || !sel.length || String(window.getSelection())) return; e.preventDefault(); const s2 = new Set(sel); sel.forEach(i => H.riders(L, i).forEach(r => s2.add(r))); const its = L.filter(i => s2.has(i)); e.clipboardData.setData("text/plain", CLIP + JSON.stringify(its)); if (e.type === "cut") { const go2 = new Set(its.filter(i => !i.lk)); sel = []; commit(L.filter(i => !go2.has(i))); opts(); } else toast("Copiado. Pégalo aquí o en otra hoja"); };
    const onKey = e => {
      if (!free(e)) return; const k = String(e.key || "").toLowerCase(), mod = e.ctrlKey || e.metaKey; if (act && act.k !== "pan") return;
      if (mod && k === "z") { e.preventDefault(); e.shiftKey ? undo(next, past) : undo(past, next); } else if (mod && k === "y") { e.preventDefault(); undo(next, past); }
      else if (mod && k === "d") { e.preventDefault(); dup(); } else if (mod && k === "a") { e.preventDefault(); choose(L.slice()); } else if (mod || e.altKey) return;
      else if (k === " " && e.target === stage) { e.preventDefault(); space = true; root.classList.add("grab"); }
      else if ((k === "delete" || k === "backspace") && sel.length) { e.preventDefault(); remove(); }
      else if (k === "enter" && bld && X.FREE[bld.k] && bld.p.length > 1) { e.preventDefault(); finish(); }
      else if (k === "escape") { if (pop) closePop(); else if (sel.length || tool !== "sel") { sel = []; setTool("sel"); } else if (root.classList.contains("full")) full(false); }
      else if (k === "enter" && e.target === stage && sel.length === 1 && !sel[0].lk && (sel[0].t === "text" || HASV[sel[0].t])) { e.preventDefault(); edit(sel[0]); }
      else if (/^arrow/.test(k) && sel.length) { e.preventDefault(); const s = e.shiftKey ? 10 : 1, mv = new Set(sel); sel.forEach(i => H.riders(L, i).forEach(r => mv.add(r))); sel.forEach(i => { if (i.lk) mv.delete(i); }); if (!mv.size) return; const m = new Map([...mv].map(i => [i, H.move(i, k === "arrowleft" ? -s : k === "arrowright" ? s : 0, k === "arrowup" ? -s : k === "arrowdown" ? s : 0)])); sel = sel.map(i => m.get(i) || i); commit(swap(m)); }
      else if ((k.length === 1 && k !== " ") || k === "dead") { // teclear es escribir: la letra cae en el texto que se abre
        if (bld || (sel.length === 1 && sel[0].lk)) return; if (sel.length === 1 && (sel[0].t === "text" || sel[0].t === "dib")) edit(sel[0]); else write(); // con un dibujo elegido, se le pone el texto a él
      }
    };
    const onUp = e => { if (e.key === " ") { space = false; if (!act) root.classList.remove("grab"); } };

    /* ---- traer un gráfico de verdad ---- */
    const invoke = (n, b) => sb.functions.invoke(n, { body: b }), TFS = [["1m", "1 min"], ["5m", "5 min"], ["15m", "15 min"], ["1h", "1 hora"], ["4h", "4 horas"], ["1d", "1 día"]], MS = { "1m": 6e4, "5m": 3e5, "15m": 9e5, "1h": 36e5, "4h": 144e5, "1d": 864e5 };
    async function getBars(sym, tf, n, to) {
      const C = window.TkChart; if (!C) throw new Error("sin gráfico"); const dg = C.digits(sym), src = C.U.binSym(sym) ? C.sources.binance() : C.sources.publico(invoke, dg), r = await src.bars(sym, tf, to && to < Date.now() ? to : null), b = r.bars.filter(x => !to || x.timestamp < to).slice(-n);
      if (b.length < 3) throw new Error("sin velas"); return { t: "velas", sym, tf, d: dg, t0: b[0].timestamp, t1: b[b.length - 1].timestamp, ti: b.map(x => x.timestamp), vo: b.map(x => Math.round((+x.volume || 0) * 100) / 100), b: b.map(x => [x.open, x.high, x.low, x.close]) };
    }
    /* debajo de lo que ya hay, para no tapar nada */
    function place(v) { const mob = stage.clientWidth < 700, w = mob ? 400 : 900, hh = mob ? 350 : 480, b = H.boxAll(L), c = center(); return Object.assign(v, b ? { x: Math.round(b.x), y: Math.round(b.y + b.h + 48) } : { x: Math.round(c.x - w / 2), y: Math.round(c.y - hh / 2) }, { w, h: hh, c: "tinta" }); }
    function show(its) { its = conv(its); add(its); choose([its[0]]); const b = H.boxAll(its), r = stage.getBoundingClientRect(); Z = Math.min(1, (r.width - 32) / b.w, (r.height - 130) / b.h); ox = (r.width - b.w * Z) / 2 - b.x * Z; oy = (r.height - b.h * Z) / 2 - b.y * Z; view_(); }
    /* ---- empezar ---- */
    /* escribir en un sitio o, si no se dice, debajo de lo último escrito */
    function write(at) {
      if (!at) {
        const T = L.filter(i => i.t === "text"), m = stage.clientWidth < 700, s = SIZ[st.s][1];
        if (!L.length) at = wor({ X: m ? 20 : stage.clientWidth * .2, Y: m ? 140 : stage.clientHeight * .24 });
        else {
          const all = H.boxAll(L), last = T.length ? T.reduce((a, b) => H.box(b).y + H.box(b).h > H.box(a).y + H.box(a).h ? b : a) : null, x = last ? last.x : all.x, w = 300;
          let y = last ? H.box(last).y + H.box(last).h : all.y + all.h; L.forEach(i => { const b = H.box(i); if (b.x < x + w && b.x + b.w > x) y = Math.max(y, b.y + b.h); });
          at = { x, y: y + s * 1.3, keep: 1 }; const Y = sy(at.y), X = sx(x); if (Y < 70 || Y > stage.clientHeight - 90) oy -= Y - stage.clientHeight * .4; if (X < 8 || X > stage.clientWidth - 160) ox -= X - 24; view_();
        }
      }
      setTool("text"); edit(null, at);
    }
    function go(k) {
      if (k === "write") write();
      else if (k === "draw") { skip = true; setTool("pen"); } else if (k === "photo") file.click(); else if (k === "chart") chartModal("chart");
      else if (k === "trade") trade();
    }
    async function trade(t) {
      t = t || lastTrades()[0]; if (!t) { toast("Aún no tienes operaciones cerradas. Trae un gráfico y márcala tú"); return chartModal("chart"); }
      if (wait0) return; wait0 = true; paint(); HN.textContent = "Trayendo las velas de tu operación…"; HN.hidden = false; let its = [];
      try { its = await fromTrade(t); } catch (x) { if (!dead) toast("No encuentro las velas de ese día. Te dejo las notas para repasarla"); }
      wait0 = false; if (dead) return; const rv = t.review || {}, o = Object.assign(kitOpts(stage.clientWidth < 700), { porque: [(rv.mot || []).join(", "), rv.wtxt || (typeof rv.why === "string" ? rv.why : "")].filter(Boolean).join(". ") });
      if (!title.value.trim()) title.value = `${t.symbol} · ${new Date(t.open_time).toLocaleDateString("es-ES", { day: "numeric", month: "long" })}`;
      add(conv(its.concat(TkKits.side("trade", its.length ? H.box(its[0]) : { x: -32, y: 0, w: 0, h: 0 }, o)))); tool = "sel"; start_(); opts();
    }
    const lastTrades = () => (S.trades || []).filter(t => t.status === "closed" && t.symbol && t.open_time && t.close_time && t.open_price != null).sort((a, b) => new Date(b.open_time) - new Date(a.open_time));
    function chartModal(kitK) {
      const last = lastTrades(), mine = [...new Set(last.map(t => t.symbol))].slice(0, 5), g = lsGet("tk-hoja-g", {});
      let sym = g.sym || mine[0] || "EURUSD", tf = MS[g.tf] ? g.tf : "5m", n = [60, 120, 200].includes(g.n) ? g.n : 120, wait = false; const M = document.createElement("div"); M.className = "xmodal"; M.setAttribute("role", "dialog"); M.setAttribute("aria-modal", "true"); M.setAttribute("aria-label", "Traer un gráfico");
      const seg = (at, X, cur) => `<div class="hj-sg">${X.map(([k, l]) => `<button type="button" data-${at}="${esc(k)}" aria-pressed="${k === cur}">${esc(l)}</button>`).join("")}</div>`; let when = "";
      const paintM = () => { M.innerHTML = `<div class="xmodal-card hj-m"><div class="xmodal-h"><b>Traer un gráfico a la hoja</b><button type="button" class="xib" data-x aria-label="Cerrar">${I(IC.x, 18, 2)}</button></div><div class="xmodal-b">
          <b class="hj-k">Mercado</b><div class="hj-sg"><button type="button" class="hj-mk" data-mk>${esc(sym)} <small>Cambiar</small></button>${mine.filter(s => s !== sym).map(s => `<button type="button" data-sym="${esc(s)}">${esc(s)}</button>`).join("")}</div>
          <b class="hj-k">Cada vela</b>${seg("tf", TFS, tf)}<b class="hj-k">Cuántas velas</b>${seg("n", [["60", "Pocas"], ["120", "Normal"], ["200", "Muchas"]], String(n))}
          <b class="hj-k">Hasta cuándo</b><div class="hj-sg"><button type="button" data-now aria-pressed="${!when}">Ahora</button><input type="datetime-local" aria-label="Hasta esta fecha y hora" value="${esc(when)}"></div>
          ${last.length ? `<b class="hj-k">O una operación tuya, con su entrada y su salida</b><div class="hj-ops">${last.slice(0, 6).map(t => `<button type="button" data-op="${esc(t.id)}"><b>${esc(t.symbol)}</b><span>${t.side === "buy" ? "Compra" : "Venta"} · ${new Date(t.open_time).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}, ${new Date(t.open_time).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}</span></button>`).join("")}</div>` : ""}</div>
          <div class="xmodal-f"><button type="button" class="btn2" data-x style="height:40px">Cancelar</button><button type="button" class="btn" data-go style="height:40px">Traer gráfico</button></div></div>`; M.querySelector("input").onchange = e => { when = e.target.value; M.querySelector("[data-now]").setAttribute("aria-pressed", String(!when)); }; };
      const close = () => { M.remove(); document.removeEventListener("keydown", ek); if (!dead) stage.focus({ preventScroll: true }); }, ek = e => { if (e.key === "Escape" && !document.querySelector(".mk-root")) close(); };
      const busyM = on => { wait = on; const b = M.querySelector("[data-go]"); if (b) { b.disabled = on; b.textContent = on ? "Cargando velas…" : "Traer gráfico"; } };
      const run = async f => { if (wait) return; busyM(true); try { const its = await f(); if (dead || !M.isConnected) return; close(); if (!kitK || L.length) return show(its); if (!title.value.trim()) title.value = its[0].sym + " · " + new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long" }); add(its.concat(TkKits.side("chart", H.box(its[0]), kitOpts(stage.clientWidth < 700)))); tool = "sel"; start_(); opts(); } catch (x) { busyM(false); toast("No hay velas de ese mercado en esa fecha. Prueba con otra fecha u otro marco"); } };
      M.addEventListener("click", e => {
        if (e.target === M || e.target.closest("[data-x]")) return close(); const b = e.target.closest("button"); if (!b || wait) return; const d = b.dataset;
        if (b.hasAttribute("data-mk")) { if (window.TkMarkets) TkMarkets.open({ title: "Elige un mercado", invoke, mt5: () => A.symbolsInfo().map(x => x.s), onPick: s => { sym = s; paintM(); } }); }
        else if (d.sym) { sym = d.sym; paintM(); } else if (d.tf) { tf = d.tf; paintM(); } else if (d.n) { n = +d.n; paintM(); } else if (b.hasAttribute("data-now")) { when = ""; paintM(); }
        else if (d.op) { const t = last.find(x => String(x.id) === d.op); if (kitK) { close(); trade(t); } else run(() => fromTrade(t)); }
        else if (b.hasAttribute("data-go")) run(async () => { const v = await getBars(sym, tf, n, when ? new Date(when).getTime() : null); lsSet("tk-hoja-g", { sym, tf, n }); return [H.cleanItem(place(v))]; });
      });
      document.addEventListener("keydown", ek); paintM(); document.body.appendChild(M); M.querySelector("[data-go]").focus();
    }
    /* una operación tuya: el gráfico de alrededor, con la entrada, la salida, el stop y el objetivo marcados */
    async function fromTrade(t) {
      const a = new Date(t.open_time).getTime(), z = new Date(t.close_time).getTime(), tf = TFS.map(x => x[0]).slice(1).find(k => (z - a) / MS[k] <= 90) || "1d", ms = MS[tf], aft = 25, n = Math.ceil((z - a) / ms) + 45 + aft, v = await getBars(t.symbol, tf, n, z + aft * ms);
      if (v.t0 > a) throw new Error("sin esas velas");
      const en = +t.open_price, sl = t.sl != null && +t.sl ? +t.sl : null, tp = t.tp != null && +t.tp ? +t.tp : null, out = t.close_price != null ? +t.close_price : null; let lo = Math.min(...v.b.map(c => c[2])), hi = Math.max(...v.b.map(c => c[1])); const rg = hi - lo, near = x => x != null && x > lo - rg * 1.5 && x < hi + rg * 1.5;
      [en, sl, tp, out].filter(near).forEach(x => { lo = Math.min(lo, x); hi = Math.max(hi, x); }); v.lo = lo - (hi - lo) * .06; v.hi = hi + (hi - lo) * .06; place(v);
      const q = H.plot(v), X = ts => q.x + Math.max(0, Math.min(1, (ts - v.t0) / (v.t1 - v.t0 || 1))) * q.w, Y = x => H.yOf(v, x), xa = X(a), xb = Math.max(X(z), xa + 60), its = [v], buy = t.side === "buy";
      if (near(en)) {
        if (near(sl) && near(tp) && (buy ? sl < en && tp > en : sl > en && tp < en)) its.push({ t: "pos", x: xa, w: xb - xa, e: Y(en), s: Y(sl), g: Y(tp) });
        else { its.push({ t: "lvl", c: "tinta", x: xa, y: Y(en), w: xb - xa, v: buy ? "Compra" : "Venta" }); if (near(sl)) its.push({ t: "lvl", c: "gris", x: xa, y: Y(sl), w: xb - xa, v: "Stop", d: 1 }); if (near(tp)) its.push({ t: "lvl", c: "morado", x: xa, y: Y(tp), w: xb - xa, v: "Objetivo", d: 1 }); }
        if (near(out)) its.push({ t: "arrow", c: "azul", w: 2, x1: xa, y1: Y(en), x2: xb, y2: Y(out) });
      }
      return its.map(i => H.cleanItem(i === v ? v : rnd(i))).filter(Boolean);
    }

    /* ---- abrir y cerrar ---- */
    title.oninput = mark; title.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); stage.focus(); } };
    const onHash = () => { if (!location.hash.startsWith("#diario/" + encodeURIComponent(p.id))) close(); }, onHide = () => { if (ed && document.hidden) ed.end(); flush(); }, onTheme = new MutationObserver(() => { if (themeFor(h).dark !== th.dark) repaint(); }), onSize = new ResizeObserver(() => layout());
    function close() {
      if (dead) return; if (ed) ed.end(); dead = true; if (live && live.root === root) live = null; closePop(); if (p.fresh && !L.length && !title.value.trim()) S.pages = S.pages.filter(x => x.id !== p.id); else { const late = dirty; flush(); if (late && location.hash === "#diario") setTimeout(() => { S.lastView = null; window.TKAPP.render(); }, 0); } /* si sales muy rápido, la lista ya se había pintado sin lo último */ onTheme.disconnect(); onSize.disconnect(); document.documentElement.classList.remove("hj-on");
      window.removeEventListener("hashchange", onHash); window.removeEventListener("pagehide", onHide); document.removeEventListener("visibilitychange", onHide); document.removeEventListener("keydown", onKey); document.removeEventListener("keyup", onUp); document.removeEventListener("paste", onPaste); ["copy", "cut"].forEach(t => document.removeEventListener(t, onCopy)); root.remove();
    }
    window.addEventListener("hashchange", onHash); window.addEventListener("pagehide", onHide); document.addEventListener("visibilitychange", onHide); document.addEventListener("keydown", onKey); document.addEventListener("keyup", onUp); document.addEventListener("paste", onPaste); ["copy", "cut"].forEach(t => document.addEventListener(t, onCopy));
    onTheme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); onSize.observe(stage); document.documentElement.classList.add("hj-on");
    setSaved("ok", "Guardado"); repaint(); if (first) { const k = first; first = null; setTimeout(() => { if (!dead) go(k); }, 60); }
    return { id: p.id, root, layout, repaint, close, get items() { return L; }, get building() { return bld ? bld.p.length : 0; }, get view() { return { Z, ox, oy, tool, sel: sel.length }; } };
  }

  /* lo tuyo que ya va escrito en las hojas preparadas: tu plan y tus números de la semana */
  function kitOpts(mob) {
    const p = S.plan || {}, es = v => String(v).replace(".", ","), w = A.winsTxt ? A.winsTxt(p) : "", ln = []; if (p.riskPct != null) ln.push(`Arriesgo ${es(p.riskPct)} % en cada una`); if (p.maxTrades) ln.push(`Máximo ${p.maxTrades} operaciones`); if (p.dayLimitR != null) ln.push(`Paro si pierdo ${es(Math.abs(p.dayLimitR))} R`); if (w && w !== "—") ln.push("Horario: " + w);
    const hoy = new Date(), mon = new Date(hoy); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7); const sun = new Date(mon); sun.setDate(sun.getDate() + 6);
    const C = (S.trades || []).filter(t => t.status === "closed" && t.open_time && new Date(t.open_time) >= mon), f = (d, m) => d.toLocaleDateString("es-ES", m ? { day: "numeric", month: "short" } : { day: "numeric" });
    return { mob, hoy, plan: { lineas: ln }, sem: { rango: `del ${f(mon, mon.getMonth() !== sun.getMonth())} al ${f(sun, true)}`, n: C.length, r: A.fmtR(C.reduce((s, t) => s + (+t.r || 0), 0)), plan: C.filter(t => A.evaluate(t).good).length } };
  }
  /* miniatura para «Mis páginas» */
  const thumb = p => { const h = H.clean(p.hoja); if (X) { const t0 = themeFor(h); h.it = h.it.map(i => X.from(i, h.it, t0)); } const v = H.svg(h, themeFor(h), { pad: 24, cls: "hj-th" }); return v ? `<span class="hj-thw" style="background:${themeFor(h).paper}">${v.s}</span>` : ""; };
  window.TK_HOJA = { view, bind, thumb, kitOpts, startWith: k => { first = k; }, get live() { return live; } };
})();
