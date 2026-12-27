/* Tickora · hoja libre del cuaderno, solo cuentas (dic 2026): sin pantalla, para poder probarlo con Node (tests/hoja.test.js).
   Una hoja es { v, bg, paper, it: [...] }. Cada cosa de la hoja es un objeto que nunca se modifica: al cambiarlo se crea otro
   (así deshacer es volver a la lista anterior y solo se repinta lo que cambia). Las medidas van en unidades de la hoja.
   Tipos: pen (trazo) · line · arrow · rect · oval · text · img · candle (una vela) · velas (muchas; con «sym» es un gráfico real)
   lvl (nivel) · zone (zona) · chan (canal) · fib · pos (operación) · tag (etiqueta de estructura). */
(function (G) {
  "use strict";
  const COL = { // [en hoja oscura, en hoja clara]
    tinta: ["#f2f2f3", "#141416"], gris: ["#8f8f99", "#77777f"], morado: ["#c49dff", "#7b4fd6"], azul: ["#86a9ff", "#2f5bd8"],
    agua: ["#5fd4c0", "#14877a"], rosa: ["#f0a6ca", "#c2417f"], amarillo: ["#e6d38a", "#8a6d10"]
  };
  const NAMES = { tinta: "Tinta", gris: "Gris", morado: "Morado", azul: "Azul", agua: "Verde agua", rosa: "Rosa", amarillo: "Amarillo" };
  const FIB = [0, .236, .382, .5, .618, .786, 1], AX = 62, TOP = 28, BOT = 22, LH = 1.35, FONT = "Inter,system-ui,-apple-system,'Segoe UI',sans-serif";
  const BGS = ["liso", "puntos", "cuadros", "rayas"];
  /* color de la hoja: «app» (el de Tickora), uno de estos o cualquiera (#rrggbb). La tinta se aclara u oscurece sola para que se lea */
  const PAPERS = { clara: ["Blanca", "#ffffff"], crema: ["Crema", "#f7f0df"], gris: ["Gris claro", "#e6e6ea"], cielo: ["Azul claro", "#dfe9fb"], lila: ["Lila", "#ebe1fb"], menta: ["Menta", "#dcf1ea"], oscura: ["Negra", "#101012"], grafito: ["Grafito", "#26262b"], noche: ["Azul noche", "#121c33"], ciruela: ["Morado oscuro", "#241a38"], bosque: ["Verde oscuro", "#10271f"] };
  const HEX = /^#[0-9a-f]{6}$/i, paperOk = k => k === "app" || Object.prototype.hasOwnProperty.call(PAPERS, k) || HEX.test(k);
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), lum = c => { const [r, g, b] = rgb(c).map(v => (v /= 255) <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
  const mix = (c, d, k) => { const a = rgb(c), b = rgb(d); return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000 /* de la altura salen precios: con un decimal, 20.915,0 salía 20.914,9 */, es = (v, d) => Number(v).toFixed(d == null ? 2 : d).replace(".", ","), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const theme = (dark, o) => Object.assign({ dark: !!dark, col: k => (COL[k] || COL.tinta)[dark ? 0 : 1], paper: dark ? "#101012" : "#ffffff", card: dark ? "#17171a" : "#f7f7f8", up: dark ? "#c49dff" : "#7b4fd6", down: dark ? "#d6d6dc" : "#3a3a42" }, o || {});

  function themeOf(paper, appDark, o) {
    if (paper === "app" || !paperOk(paper)) return theme(appDark, o);
    const c = HEX.test(paper) ? paper : PAPERS[paper][1], dark = lum(c) < .18;
    return theme(dark, { paper: c, card: mix(c, dark ? "#ffffff" : "#000000", dark ? .05 : .035) });
  }

  /* ---------- texto: partir en líneas ---------- */
  let measure = (t, s, b) => t.length * s * (b ? .58 : .54); // en el navegador se cambia por la medida de verdad
  /* cada línea: { t, x (sangría), m (casilla «☐» o «☑», solo en la primera), i (qué renglón de lo escrito es) }. Vacío, se lee la pista «ph» */
  const MARK = /^([☐☑])(?: |$)/;
  function lines(it) {
    const out = [];
    String(it.v || it.ph || "").split("\n").forEach((p, i) => {
      const mk = MARK.exec(p), x = mk ? it.s * 1.5 : 0, W = it.w - x; if (mk) p = p.slice(mk[0].length); const push = t => out.push({ t, x, m: mk && !out.some(l => l.i === i) ? mk[1] : "", i });
      const words = p.match(/\S*\s*/g) || []; let l = ""; // (sin «mirar hacia atrás»: los iPhone antiguos no lo entienden)
      words.forEach(w => {
        if (l && measure((l + w).trimEnd(), it.s, it.b) > W) { push(l.trimEnd()); l = ""; }
        while (measure(w.trimEnd(), it.s, it.b) > W && w.length > 1) { let n = w.length - 1; while (n > 1 && measure(w.slice(0, n), it.s, it.b) > W) n--; push(w.slice(0, n)); w = w.slice(n); }
        l += w;
      });
      push(l.trimEnd());
    });
    return out;
  }
  const wrap = it => lines(it).map(l => l.t);
  /* casillas: cuál hay en un punto y cómo queda el texto al marcarla */
  function checkAt(it, x, y) { if (it.t !== "text" || !it.v || x < it.x - 8 || x > it.x + it.s * 1.5) return -1; const l = lines(it)[Math.floor((y - it.y) / (it.s * LH))]; return l && l.m ? l.i : -1; }
  const toggle = (it, i) => Object.assign({}, it, { v: it.v.split("\n").map((l, j) => j !== i ? l : l[0] === "☐" ? "☑" + l.slice(1) : "☐" + l.slice(1)).join("\n") });

  /* ---------- medidas ---------- */
  const TAGS = 14, tagW = it => Math.max(34, measure(it.v || "", TAGS, true) + 20);
  function box(it) {
    switch (it.t) {
      case "pen": { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (let i = 0; i < it.p.length; i += 2) { a = Math.min(a, it.p[i]); c = Math.max(c, it.p[i]); b = Math.min(b, it.p[i + 1]); d = Math.max(d, it.p[i + 1]); } const k = it.w / 2; return { x: a - k, y: b - k, w: c - a + it.w, h: d - b + it.w }; }
      case "line": case "arrow": case "fib": return { x: Math.min(it.x1, it.x2), y: Math.min(it.y1, it.y2), w: Math.abs(it.x2 - it.x1), h: Math.abs(it.y2 - it.y1) };
      case "chan": { const a = Math.min(it.y1, it.y2, it.y1 + it.o, it.y2 + it.o), b = Math.max(it.y1, it.y2, it.y1 + it.o, it.y2 + it.o); return { x: Math.min(it.x1, it.x2), y: a, w: Math.abs(it.x2 - it.x1), h: b - a }; }
      case "text": { const L = lines(it), w = it.fix ? it.w : Math.max(it.s * .6, ...L.map(l => l.x + measure(l.t, it.s, it.b))); const p = it.n ? 14 : 0; return { x: it.x - p, y: it.y - p, w: w + 2 * p, h: Math.max(Math.max(1, L.length) * it.s * LH, it.mh || 0) + 2 * p }; }
      case "lvl": return { x: it.x, y: it.y - 1, w: it.w, h: 2 };
      case "tag": { const w = tagW(it); return { x: it.x - w / 2, y: it.y - 13, w, h: 26 }; }
      case "pos": { const a = Math.min(it.s, it.g, it.e), b = Math.max(it.s, it.g, it.e); return { x: it.x, y: a, w: it.w, h: b - a }; }
      default: return { x: it.x, y: it.y, w: it.w, h: it.h };
    }
  }
  function boxAll(L) { if (!L.length) return null; let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; L.forEach(it => { const q = box(it); a = Math.min(a, q.x); b = Math.min(b, q.y); c = Math.max(c, q.x + q.w); d = Math.max(d, q.y + q.h); }); return { x: a, y: b, w: c - a, h: d - b }; }

  /* ---------- mover y estirar ---------- */
  /* f = { sx, sy, ox, oy, dx, dy }: estira desde (ox, oy) y luego mueve */
  function apply(it, f) {
    const sx = f.sx == null ? 1 : f.sx, sy = f.sy == null ? 1 : f.sy, r0 = it.t === "pen" ? r1 : r3, X = x => r0((f.ox || 0) + (x - (f.ox || 0)) * sx + (f.dx || 0)), Y = y => r0((f.oy || 0) + (y - (f.oy || 0)) * sy + (f.dy || 0)), n = Object.assign({}, it);
    if (it.t === "pen") n.p = it.p.map((v, i) => i % 2 ? Y(v) : X(v));
    else if (it.x1 != null) { n.x1 = X(it.x1); n.x2 = X(it.x2); n.y1 = Y(it.y1); n.y2 = Y(it.y2); if (it.o != null) n.o = r3(it.o * sy); }
    else {
      n.x = X(it.x); if (it.w != null) n.w = r3(it.w * sx);
      if (it.t === "pos") { n.e = Y(it.e); n.s = Y(it.s); n.g = Y(it.g); } else n.y = Y(it.y);
      if (it.h != null) n.h = r3(it.h * sy);
      if (it.t === "text") { n.s = r1(it.s * sy); if (it.mh) n.mh = r1(it.mh * sy); }
    }
    return n;
  }
  const move = (it, dx, dy) => apply(it, { dx, dy });
  const BOXY = { rect: 1, oval: 1, zone: 1, img: 1, candle: 1, velas: 1, pen: 1, text: 1 };
  function handles(it) {
    const b = box(it), c = (k, x, y, cur) => ({ k, x, y, cur });
    if (it.x1 != null) { const H = [c("p1", it.x1, it.y1, "move"), c("p2", it.x2, it.y2, "move")]; if (it.t === "chan") H.push(c("o", (it.x1 + it.x2) / 2, (it.y1 + it.y2) / 2 + it.o, "ns-resize")); return H; }
    if (it.t === "lvl") return [c("l", it.x, it.y, "ew-resize"), c("r", it.x + it.w, it.y, "ew-resize")];
    if (it.t === "pos") return [c("g", it.x, it.g, "ns-resize"), c("e", it.x, it.e, "ns-resize"), c("s", it.x, it.s, "ns-resize"), c("r", it.x + it.w, it.e, "ew-resize")];
    if (!BOXY[it.t]) return [];
    const H = [c("nw", b.x, b.y, "nwse-resize"), c("ne", b.x + b.w, b.y, "nesw-resize"), c("sw", b.x, b.y + b.h, "nesw-resize"), c("se", b.x + b.w, b.y + b.h, "nwse-resize")];
    if (it.t === "text") H.push(c("tw", b.x + b.w, b.y + b.h / 2, "ew-resize"));
    return H;
  }
  /* cambio de estirar por una esquina: { sx, sy, ox, oy } (también sirve para lo que va dibujado encima de un gráfico) */
  function cornerF(it, k, x, y, keep) {
    const b = box(it), ox = /w$/.test(k) ? b.x + b.w : b.x, oy = /^n/.test(k) ? b.y + b.h : b.y, W = Math.max(b.w, 1), H = Math.max(b.h, 1), mn = it.sym ? 160 : 8;
    let sx = Math.max(mn / W, (/w$/.test(k) ? ox - x : x - ox) / W), sy = Math.max(mn / H, (/^n/.test(k) ? oy - y : y - oy) / H);
    if (keep || it.t === "img" || it.t === "text" || it.t === "pen") sx = sy = Math.max(sx, sy);
    return { sx, sy, ox, oy };
  }
  function drag(it, k, x, y, keep) {
    x = r3(x); y = r3(y);
    const n = Object.assign({}, it);
    if (k === "p1" || k === "p2") {
      const i = k === "p1" ? "1" : "2", j = k === "p1" ? "2" : "1";
      if (keep) { const a = Math.round(Math.atan2(y - it["y" + j], x - it["x" + j]) / (Math.PI / 12)) * Math.PI / 12, d = Math.hypot(x - it["x" + j], y - it["y" + j]); x = r1(it["x" + j] + Math.cos(a) * d); y = r1(it["y" + j] + Math.sin(a) * d); }
      n["x" + i] = x; n["y" + i] = y; return n;
    }
    if (k === "o") { n.o = r1(y - (it.y1 + it.y2) / 2); return n; }
    if (k === "tw") { n.w = Math.max(it.s * 2, r1(x - it.x - (it.n ? 14 : 0))); n.fix = 1; return n; }
    if (it.t === "lvl" || (it.t === "pos" && k === "r")) { if (k === "r") n.w = Math.max(30, r1(x - it.x)); else { const e = it.x + it.w; n.x = Math.min(x, e - 30); n.w = r1(e - n.x); } return n; }
    if (it.t === "pos") { // el stop y el objetivo nunca cruzan la entrada
      const up = it.g < it.e ? 1 : -1, gap = 6;
      if (k === "g") n.g = up > 0 ? Math.min(y, it.e - gap) : Math.max(y, it.e + gap);
      else if (k === "s") n.s = up > 0 ? Math.max(y, it.e + gap) : Math.min(y, it.e - gap);
      else if (k === "e") n.e = clamp(y, Math.min(it.g, it.s) + gap, Math.max(it.g, it.s) - gap);
      return n;
    }
    return apply(it, cornerF(it, k, x, y, keep));
  }
  const rr = it => Math.abs(it.g - it.e) / Math.max(.1, Math.abs(it.s - it.e));
  const flip = it => Object.assign({}, it, { g: r3(2 * it.e - it.g), s: r3(2 * it.e - it.s) });

  /* ---------- gráfico real: de precio a altura y al revés ---------- */
  function plot(it) { return it.sym ? { x: it.x, y: it.y + TOP, w: it.w - AX, h: it.h - TOP - BOT } : { x: it.x, y: it.y, w: it.w, h: it.h }; }
  function range(it) { if (it.lo != null && it.hi > it.lo) return [it.lo, it.hi]; let a = Infinity, b = -Infinity; it.b.forEach(c => { a = Math.min(a, c[2]); b = Math.max(b, c[1]); }); return b > a ? [a, b] : [a - 1, a + 1]; }
  const yOf = (it, p) => { const q = plot(it), [lo, hi] = range(it); return q.y + (hi - p) / (hi - lo) * q.h; };
  const priceAt = (it, y) => { const q = plot(it), [lo, hi] = range(it); return hi - (y - q.y) / q.h * (hi - lo); };
  /* el gráfico real que hay debajo de un punto (para poner el precio a niveles, Fibonacci y operaciones) */
  function chartAt(L, x, y) { for (let i = L.length - 1; i >= 0; i--) { const c = L[i]; if (c.t !== "velas" || !c.sym) continue; const q = plot(c); if (x >= q.x - 1 && x <= q.x + q.w + 1 && y >= q.y && y <= q.y + q.h) return c; } return null; }
  const priceTxt = (L, x, y) => { const c = L && chartAt(L, x, y); return c ? es(priceAt(c, y), c.d) : ""; };

  /* ---------- «Velas a mano»: dibujas el recorrido y salen las velas ---------- */
  function sketch(pts) {
    const P = []; for (let i = 0; i < pts.length; i += 2) P.push([pts[i], pts[i + 1]]);
    if (P.length < 2) return null;
    if (P[P.length - 1][0] < P[0][0]) P.reverse();
    const M = [P[0]]; P.forEach(q => { if (q[0] > M[M.length - 1][0]) M.push(q); }); // siempre hacia delante
    const x0 = M[0][0], x1 = M[M.length - 1][0], w = x1 - x0; if (w < 24) return null;
    const n = clamp(Math.round(w / 13), 3, 160), at = x => { let i = 1; while (i < M.length - 1 && M[i][0] < x) i++; const a = M[i - 1], b = M[i], k = b[0] === a[0] ? 1 : (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * clamp(k, 0, 1); };
    let s = (Math.round(x0 * 7 + M[0][1] * 13 + w * 3) >>> 0) || 1; const R = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const V = []; for (let i = 0; i <= n; i++) V.push(-at(x0 + w * i / n));
    let st = 0; for (let i = 0; i < n; i++) st += Math.abs(V[i + 1] - V[i]); st = Math.max(3, st / n);
    const b = []; let o = V[0];
    for (let i = 0; i < n; i++) { const c = V[i + 1] + (i === n - 1 ? 0 : (R() - .5) * st * 1.5); b.push([o, Math.max(o, c) + R() * st * .7, Math.min(o, c) - R() * st * .7, c].map(r1)); o = c; }
    const hi = Math.max(...b.map(c => c[1])), lo = Math.min(...b.map(c => c[2]));
    return { t: "velas", x: r1(x0), y: r1(-hi), w: r1(w), h: r1(Math.max(8, hi - lo)), b };
  }

  /* ---------- trazos ---------- */
  function simplify(p, eps) {
    const n = p.length / 2; if (n < 3) return p.map(r1);
    const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const st = [[0, n - 1]];
    while (st.length) {
      const [a, b] = st.pop(); let m = 0, k = -1;
      for (let i = a + 1; i < b; i++) { const d = segD(p[i * 2], p[i * 2 + 1], p[a * 2], p[a * 2 + 1], p[b * 2], p[b * 2 + 1]); if (d > m) { m = d; k = i; } }
      if (m > eps && k > 0) { keep[k] = 1; st.push([a, k], [k, b]); }
    }
    const o = []; for (let i = 0; i < n; i++) if (keep[i]) o.push(r1(p[i * 2]), r1(p[i * 2 + 1])); return o;
  }
  function penPath(p) {
    if (p.length < 4) return `M${p[0]} ${p[1]}h.1`;
    if (p.length === 4) return `M${p[0]} ${p[1]}L${p[2]} ${p[3]}`;
    let d = `M${p[0]} ${p[1]}`; for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${r1((p[i] + p[i + 2]) / 2)} ${r1((p[i + 1] + p[i + 3]) / 2)}`;
    return d + `L${p[p.length - 2]} ${p[p.length - 1]}`;
  }
  function segD(x, y, a, b, c, d) { const vx = c - a, vy = d - b, L = vx * vx + vy * vy, t = L ? clamp(((x - a) * vx + (y - b) * vy) / L, 0, 1) : 0; return Math.hypot(x - a - t * vx, y - b - t * vy); }

  /* ---------- qué hay debajo del dedo o del ratón ---------- */
  const inB = (b, x, y, k) => x >= b.x - k && x <= b.x + b.w + k && y >= b.y - k && y <= b.y + b.h + k;
  function touches(it, x, y, tol) {
    const b = box(it); if (!inB(b, x, y, tol + (it.w && it.t === "pen" ? it.w / 2 : 0))) return false;
    if (it.t === "pen") { if (it.p.length < 4) return true; for (let i = 0; i + 3 < it.p.length; i += 2) if (segD(x, y, it.p[i], it.p[i + 1], it.p[i + 2], it.p[i + 3]) <= tol + it.w / 2) return true; return false; }
    if (it.t === "line" || it.t === "arrow") return segD(x, y, it.x1, it.y1, it.x2, it.y2) <= tol + it.w / 2;
    if (it.t === "chan") { if (it.x1 === it.x2) return true; const m = it.y1 + (x - it.x1) / (it.x2 - it.x1) * (it.y2 - it.y1); return y >= Math.min(m, m + it.o) - tol && y <= Math.max(m, m + it.o) + tol; }
    if (it.t === "rect") return !(x > b.x + tol && x < b.x + b.w - tol && y > b.y + tol && y < b.y + b.h - tol);
    if (it.t === "oval") { const rx = Math.max(1, b.w / 2), ry = Math.max(1, b.h / 2), d = Math.hypot((x - b.x - rx) / rx, (y - b.y - ry) / ry); return Math.abs(d - 1) * Math.min(rx, ry) <= tol + 2; }
    return true;
  }
  const isBase = it => it.t === "img" || it.t === "velas";
  /* primero lo dibujado; un rectángulo o círculo por dentro solo si no hay otra cosa; al final, gráficos e imágenes */
  function hit(L, x, y, tol) {
    for (let i = L.length - 1; i >= 0; i--) if (!isBase(L[i]) && touches(L[i], x, y, tol)) return L[i];
    for (let i = L.length - 1; i >= 0; i--) if ((L[i].t === "rect" || L[i].t === "oval") && inB(box(L[i]), x, y, 0) && !L.some(b => isBase(b) && inB(box(b), x, y, 0))) return L[i];
    for (let i = L.length - 1; i >= 0; i--) if (isBase(L[i]) && touches(L[i], x, y, 0)) return L[i];
    return null;
  }
  /* lo que está dibujado encima de un gráfico o una imagen: va con él al moverlo o estirarlo */
  function riders(L, base) { const i = L.indexOf(base), b = box(base); if (i < 0 || !isBase(base)) return []; return L.filter((it, j) => { if (j <= i) return false; const q = box(it); return inB(b, q.x + q.w / 2, q.y + q.h / 2, 0); }); }

  /* ---------- dibujar ---------- */
  const T = (x, y, s, fill, txt, o) => `<text x="${r1(x)}" y="${r1(y)}" font-family="${FONT}" font-size="${s}" font-weight="${(o && o.b) || 500}" fill="${fill}"${o && o.a ? ` text-anchor="${o.a}"` : ""}${o && o.halo ? ` paint-order="stroke" stroke="${o.halo}" stroke-width="3.5" stroke-linejoin="round"` : ""}>${esc(txt)}</text>`;
  function candles(it, th) {
    const q = plot(it), n = it.b.length, st = q.w / n, bw = Math.max(.8, Math.min(st * .68, 26)), u = [[], []], w = [[], []];
    it.b.forEach((c, i) => { const x = q.x + (i + .5) * st, k = c[3] >= c[0] ? 0 : 1, a = yOf(it, Math.max(c[0], c[3])), b = yOf(it, Math.min(c[0], c[3])); w[k].push(`M${r1(x)} ${r1(yOf(it, c[1]))}V${r1(yOf(it, c[2]))}`); u[k].push(`M${r1(x - bw / 2)} ${r1(a)}h${r1(bw)}v${r1(Math.max(1, b - a))}h${r1(-bw)}z`); });
    return [th.up, th.down].map((c, k) => u[k].length ? `<path d="${w[k].join("")}" stroke="${c}" stroke-width="${r1(clamp(st * .09, .8, 2))}" fill="none"/><path d="${u[k].join("")}" fill="${c}"/>` : "").join("");
  }
  const dstr = (ts, day) => { const d = new Date(ts); return d.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: day ? "numeric" : undefined }) + (day ? "" : " " + d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })); };
  function draw(it, th, L) {
    const c = th.col(it.c), dash = it.d ? ` stroke-dasharray="${(it.w || 2) * 3} ${(it.w || 2) * 2.5}"` : "", ln = (a, b, d, e, w, x) => `<line x1="${r1(a)}" y1="${r1(b)}" x2="${r1(d)}" y2="${r1(e)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${x || ""}/>`;
    switch (it.t) {
      case "pen": return `<path d="${penPath(it.p)}" fill="none" stroke="${c}" stroke-width="${it.w}" stroke-linecap="round" stroke-linejoin="round"${it.hl ? ` opacity="${th.dark ? .34 : .3}"` : ""}/>`;
      case "line": return ln(it.x1, it.y1, it.x2, it.y2, it.w, dash);
      case "arrow": { const a = Math.atan2(it.y2 - it.y1, it.x2 - it.x1), k = 7 + it.w * 2.6, p = s => `${r1(it.x2 - Math.cos(a + s) * k)} ${r1(it.y2 - Math.sin(a + s) * k)}`; return ln(it.x1, it.y1, it.x2, it.y2, it.w, dash) + `<path d="M${p(.5)}L${it.x2} ${it.y2}L${p(-.5)}" fill="none" stroke="${c}" stroke-width="${it.w}" stroke-linecap="round" stroke-linejoin="round"/>`; }
      case "rect": return `<rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" rx="6" fill="none" stroke="${c}" stroke-width="${it.k}"${it.d ? ` stroke-dasharray="${it.k * 3} ${it.k * 2.5}"` : ""}/>`;
      case "oval": return `<ellipse cx="${r1(it.x + it.w / 2)}" cy="${r1(it.y + it.h / 2)}" rx="${r1(it.w / 2)}" ry="${r1(it.h / 2)}" fill="none" stroke="${c}" stroke-width="${it.k}"${it.d ? ` stroke-dasharray="${it.k * 3} ${it.k * 2.5}"` : ""}/>`;
      case "text": { const b = box(it), hue = !it.v && it.ph, ink = hue ? th.col("gris") : it.n ? th.col("tinta") : c, LN = hue && th.noph ? [] : lines(it), k = it.s; return (it.n ? `<rect x="${r1(b.x)}" y="${r1(b.y)}" width="${r1(b.w)}" height="${r1(b.h)}" rx="12" fill="${c}" fill-opacity=".13" stroke="${c}" stroke-opacity=".35"/>` : "") + `<text font-family="${FONT}" font-size="${it.s}" font-weight="${it.b ? 700 : 450}" fill="${ink}" xml:space="preserve">${LN.map((l, i) => `<tspan x="${r1(it.x + l.x)}" y="${r1(it.y + k * (LH * i + 1))}"${l.m === "☑" ? ' opacity=".6"' : ""}>${esc(l.t) || " "}</tspan>`).join("")}</text>` + LN.map((l, i) => l.m ? `<rect x="${r1(it.x + 1)}" y="${r1(it.y + k * (LH * i + .16))}" width="${r1(k)}" height="${r1(k)}" rx="${r1(k * .26)}" fill="${l.m === "☑" ? th.col("morado") : "none"}" stroke="${th.col(l.m === "☑" ? "morado" : "gris")}" stroke-width="1.5"/>` + (l.m === "☑" ? `<path d="M${r1(it.x + 1 + k * .25)} ${r1(it.y + k * (LH * i + .68))}l${r1(k * .19)} ${r1(k * .19)}l${r1(k * .33)} ${r1(-k * .4)}" fill="none" stroke="${th.paper}" stroke-width="${r1(k * .13)}" stroke-linecap="round" stroke-linejoin="round"/>` : "") : "").join(""); }
      case "img": return `<image x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" href="${esc(it.src)}" preserveAspectRatio="none"/>`;
      case "candle": { const k = it.up ? th.up : th.down, x = r1(it.x + it.w / 2), a = it.y + it.h * it.a, b = it.y + it.h * (1 - it.z); return `<line x1="${x}" x2="${x}" y1="${it.y}" y2="${r1(it.y + it.h)}" stroke="${k}" stroke-width="2" stroke-linecap="round"/><rect x="${it.x}" y="${r1(a)}" width="${it.w}" height="${r1(Math.max(2, b - a))}" rx="2" fill="${k}"/>`; }
      case "velas": {
        if (!it.sym) return candles(it, th);
        const q = plot(it), [lo, hi] = range(it), g = th.col("gris"), n = Math.max(2, Math.min(7, Math.floor(q.h / 60))), day = it.tf === "1d" || it.tf === "4h"; let s = `<rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" rx="14" fill="${th.card}" stroke="${g}" stroke-opacity=".28"/>`;
        for (let i = 0; i <= n; i++) { const p = lo + (hi - lo) * (i + .5) / (n + 1), y = yOf(it, p); s += `<line x1="${q.x}" x2="${r1(q.x + q.w)}" y1="${r1(y)}" y2="${r1(y)}" stroke="${g}" stroke-opacity=".16"/>` + T(q.x + q.w + 6, y + 4, 11, g, es(p, it.d)); }
        return s + candles(it, th) + T(it.x + 12, it.y + 19, 13, th.col("tinta"), it.sym, { b: 650 }) + T(it.x + 20 + measure(it.sym, 13, true), it.y + 19, 12, g, it.tf) + (it.t0 ? T(it.x + 12, it.y + it.h - 7, 11, g, dstr(it.t0, day)) + T(q.x + q.w, it.y + it.h - 7, 11, g, dstr(it.t1, day), { a: "end" }) : "");
      }
      case "lvl": { const p = priceTxt(L, it.x + it.w / 2, it.y), t = [it.v, p].filter(Boolean).join(" · "); return ln(it.x, it.y, it.x + it.w, it.y, 2, it.d ? ' stroke-dasharray="7 6"' : "") + (t ? T(it.x + 6, it.y - 7, 13, c, t, { b: 600, halo: th.card }) : ""); }
      case "zone": return `<rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" rx="4" fill="${c}" fill-opacity=".16" stroke="${c}" stroke-opacity=".55" stroke-width="1.2"/>` + (it.v ? T(it.x + 8, it.y + 18, 13, c, it.v, { b: 600, halo: th.card }) : "");
      case "chan": return `<path d="M${it.x1} ${it.y1}L${it.x2} ${it.y2}V${r1(it.y2 + it.o)}L${it.x1} ${r1(it.y1 + it.o)}z" fill="${c}" fill-opacity=".1"/>` + ln(it.x1, it.y1, it.x2, it.y2, 2) + ln(it.x1, it.y1 + it.o, it.x2, it.y2 + it.o, 2) + ln(it.x1, it.y1 + it.o / 2, it.x2, it.y2 + it.o / 2, 1.2, ' stroke-dasharray="6 6" stroke-opacity=".7"');
      case "fib": { const a = Math.min(it.x1, it.x2), b = Math.max(it.x1, it.x2, a + 60), y = k => it.y2 + (it.y1 - it.y2) * k; return `<rect x="${a}" y="${r1(Math.min(y(.5), y(.618)))}" width="${r1(b - a)}" height="${r1(Math.abs(y(.618) - y(.5)))}" fill="${c}" fill-opacity=".14"/>` + ln(it.x1, it.y1, it.x2, it.y2, 1.2, ' stroke-dasharray="4 5" stroke-opacity=".6"') + FIB.map(k => { const p = priceTxt(L, (a + b) / 2, y(k)); return ln(a, y(k), b, y(k), k === .5 || k === .618 ? 1.8 : 1.1) + T(b + 6, y(k) + 4, 12, c, String(k).replace(".", ",") + (p ? " · " + p : ""), { halo: th.card }); }).join(""); }
      case "pos": {
        const m = th.col("morado"), g = th.col("gris"), ink = th.col("tinta"), R = rr(it), up = it.g < it.e, x2 = it.x + it.w, cx = it.x + it.w / 2, z = (a, b, k, o) => `<rect x="${it.x}" y="${r1(Math.min(a, b))}" width="${it.w}" height="${r1(Math.abs(a - b))}" fill="${k}" fill-opacity="${o}"/>`, l = (y, k) => `<line x1="${it.x}" x2="${r1(x2)}" y1="${r1(y)}" y2="${r1(y)}" stroke="${k}" stroke-width="2"/>`, pt = y => { const p = priceTxt(L, cx, y); return p ? " · " + p : ""; };
        return z(it.g, it.e, m, .2) + z(it.s, it.e, g, .22) + l(it.g, m) + l(it.e, ink) + l(it.s, g) + T(it.x + 8, up ? it.g - 7 : it.g + 17, 13, m, `Objetivo · ${es(R, 1)} R${pt(it.g)}`, { b: 650, halo: th.card }) + T(Math.abs(it.g - it.e) < 24 ? x2 + 8 : it.x + 8, Math.abs(it.g - it.e) < 24 ? it.e + 5 : up ? it.e - 7 : it.e + 17, 13, ink, `${up ? "Compra" : "Venta"}${pt(it.e)}`, { b: 650, halo: th.card }) + T(it.x + 8, up ? it.s + 17 : it.s - 7, 13, g, `Stop · −1 R${pt(it.s)}`, { b: 650, halo: th.card });
      }
      case "tag": { const b = box(it); return `<rect x="${r1(b.x)}" y="${b.y}" width="${r1(b.w)}" height="26" rx="13" fill="${th.paper}" stroke="${c}" stroke-width="1.4"/><rect x="${r1(b.x)}" y="${b.y}" width="${r1(b.w)}" height="26" rx="13" fill="${c}" fill-opacity=".14"/>` + T(it.x, it.y + 5, TAGS, c, it.v, { b: 700, a: "middle" }); }
    }
    return "";
  }
  /* la hoja entera en un SVG: miniatura de «Mis páginas» e imagen para descargar */
  function svg(h, th, o) {
    o = o || {}; const L = h.it, b = boxAll(L); if (!b) return "";
    const pad = o.pad == null ? 40 : o.pad, ex = L.some(it => it.t === "fib") ? 110 : 0, ey = L.some(it => it.t === "pos" || it.t === "lvl") ? 20 : 0, x = Math.floor(b.x - pad), y = Math.floor(b.y - pad - ey), w = Math.ceil(b.w + 2 * pad + ex), hh = Math.ceil(b.h + 2 * pad + 2 * ey);
    return { w, h: hh, s: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${hh}"${o.size ? ` width="${o.size[0]}" height="${o.size[1]}"` : ""}${o.cls ? ` class="${o.cls}"` : ""} preserveAspectRatio="xMidYMid ${o.fit || "meet"}" aria-hidden="true">${o.bg === false ? "" : `<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="${th.paper}"/>`}${L.map(it => draw(it, th, L)).join("")}</svg>` };
  }

  /* ---------- lo guardado: solo se acepta lo que se entiende ---------- */
  const NUM = { pen: ["w"], line: ["x1", "y1", "x2", "y2", "w"], arrow: ["x1", "y1", "x2", "y2", "w"], rect: ["x", "y", "w", "h", "k"], oval: ["x", "y", "w", "h", "k"], text: ["x", "y", "w", "s"], img: ["x", "y", "w", "h"], candle: ["x", "y", "w", "h", "a", "z"], velas: ["x", "y", "w", "h"], lvl: ["x", "y", "w"], zone: ["x", "y", "w", "h"], chan: ["x1", "y1", "x2", "y2", "o"], fib: ["x1", "y1", "x2", "y2"], pos: ["x", "w", "e", "s", "g"], tag: ["x", "y"] };
  const OPT = ["t0", "t1", "lo", "hi", "d", "mh"], num = v => typeof v === "number" && isFinite(v);
  function cleanItem(a) {
    if (!a || !Object.prototype.hasOwnProperty.call(NUM, a.t)) return null;
    const n = { t: a.t }; for (const k of NUM[a.t]) { if (!num(a[k])) return null; n[k] = a[k]; }
    if (["w", "h", "s", "k"].some(k => n[k] != null && n[k] <= 0 && a.t !== "pos")) return null;
    OPT.forEach(k => { if (num(a[k])) n[k] = k === "d" && a.t === "velas" ? clamp(Math.round(a[k]), 0, 10) : a[k]; });
    ["fix", "b", "n", "hl", "up"].forEach(k => { if (a[k] && !Array.isArray(a[k])) n[k] = 1; });
    n.c = Object.prototype.hasOwnProperty.call(COL, a.c) ? a.c : "tinta";
    if (a.v != null) n.v = String(a.v).slice(0, 20000);
    if (a.t === "text" && a.ph) n.ph = String(a.ph).slice(0, 300);
    if (a.t === "text" && !(n.v || "").trim()) { if (!n.ph) return null; n.v = ""; }
    if (a.t === "pen") { if (!Array.isArray(a.p) || a.p.length < 2 || a.p.length % 2 || !a.p.every(num)) return null; n.p = a.p; }
    if (a.t === "img") { if (!/^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=]+$/i.test(String(a.src))) return null; n.src = a.src; }
    if (a.t === "velas") { if (!Array.isArray(a.b) || !a.b.length || !a.b.every(c => Array.isArray(c) && c.length === 4 && c.every(num))) return null; n.b = a.b; if (a.sym) { n.sym = String(a.sym).slice(0, 32); n.tf = String(a.tf || "").slice(0, 8); } }
    return n;
  }
  const clean = h => { h = h && typeof h === "object" ? h : {}; return { v: 2, bg: BGS.includes(h.bg) && !(h.v === 1 && h.bg === "puntos") ? h.bg : "liso" /* en las primeras los puntos salían sin elegirlos */, paper: paperOk(h.paper) ? h.paper : "app", it: (Array.isArray(h.it) ? h.it : []).map(cleanItem).filter(Boolean) }; };
  /* resumen en texto: lo usan el buscador, las tarjetas, el Informe diario y el calendario */
  function html(h) {
    const L = h.it.slice().sort((a, b) => { const p = box(a), q = box(b); return p.y - q.y || p.x - q.x; }), P = L.filter(i => i.v && i.t !== "tag").map(i => i.v.split("\n").filter(l => l.trim()).map(l => `<p>${esc(l)}</p>`).join("")).concat(L.filter(i => i.sym).map(i => `<p>Gráfico de ${esc(i.sym)} · ${esc(i.tf)}</p>`));
    return P.length ? P.join("") : L.length ? "<p>Hoja con dibujos</p>" : "";
  }
  G.TkHoja = { COL, NAMES, BGS, PAPERS, LH, FONT, theme, themeOf, esc, es, wrap, lines, checkAt, toggle, box, boxAll, apply, move, handles, cornerF, drag, rr, flip, plot, range, yOf, priceAt, chartAt, sketch, simplify, penPath, touches, hit, riders, isBase, draw, svg, clean, cleanItem, html, setMeasure: f => { measure = f; } };
})(typeof window !== "undefined" ? window : globalThis);
