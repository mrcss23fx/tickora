/* Tickora · hojas ya empezadas (dic 2026): qué lleva cada una y dónde va cada cosa. Solo cuentas, sin pantalla (tests/kits.test.js).
   Son hojas normales: todo se puede mover, cambiar o borrar. Un hueco por rellenar es un texto con «ph» (lo que se lee mientras está vacío).
   o = { mob, dark?, hoy: Date, plan: { lineas: [] }, sem: { rango, n, r, plan } , porque: "" } */
(function (G) {
  "use strict";
  const H = G.TkHoja || require("./hoja-motor.js") && G.TkHoja, GAP = 24;
  const LIST = [ // [clave, nombre, para qué, título de la hoja]
    ["chart", "Analizar un gráfico", "Tus velas y sitio para apuntar"], ["trade", "Repasar una operación", "Tu entrada y tu salida, dibujadas"], ["plan", "Plan del día", "Niveles, si pasa esto y tus límites"],
    ["semana", "Repaso de la semana", "Tus números y lo que aprendes"], ["patron", "Guardar un patrón", "Cómo es y cuándo no entrar"], ["ejemplo", "Ver un ejemplo", "Una hoja llena, para copiar ideas"]
  ];
  const T = (x, y, w, s, v, o) => Object.assign({ t: "text", x, y, w, s, v, c: "tinta", fix: 1 }, o || {});
  /* un apartado: título y, debajo, una nota para escribir. Devuelve también dónde acaba */
  function card(x, y, w, d) {
    const n = Object.assign(T(x + 14, y + 40, w - 28, 16, d.v || "", { c: d.c || "gris", n: 1, mh: d.h || 88 }), d.ph ? { ph: d.ph } : {}), it = [T(x, y, w, 16, d.t, { b: 1, c: d.c && d.c !== "gris" ? d.c : "tinta" }), n], b = H.box(n);
    return { it, end: b.y + b.h };
  }
  /* reparte los apartados en columnas; en el móvil, uno debajo de otro */
  function cols(x, y, w, C, mob) {
    const L = mob ? [C.flat()] : C, out = [];
    L.forEach((c, i) => { let yy = y; c.forEach(d => { const k = card(x + i * (w + GAP), yy, w, d); out.push(...k.it); yy = k.end + GAP; }); });
    return out;
  }
  const bot = L => { const b = H.boxAll(L); return b.y + b.h; };
  function head(w, t, sub) { const L = [T(0, 0, w, w < 400 ? 25 : 30, t, { b: 1 })]; return sub ? L.concat(T(0, bot(L) + 6, w, 16, sub, { c: "gris" })) : L; }
  const W = 340, wide = mob => mob ? W : 3 * W + 2 * GAP;
  const dia = d => d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
  const LISTO = "☐ Está en mi plan\n☐ El stop está puesto\n☐ Arriesgo lo de siempre\n☐ Estoy tranquilo";

  /* velas de muestra: el mismo recorrido, a la escala que haga falta */
  const RUTA = [[0, 300], [70, 210], [130, 250], [230, 110], [300, 160], [350, 120], [400, 172], [470, 60], [520, 90], [600, 10]];
  const velas = (x, y, k) => H.sketch(RUTA.flatMap(p => [x + p[0] * k, y + p[1] * k]));
  function muestra(x, y, k) { // ruptura de un nivel, vuelta a tocarlo y sigue
    const at = (a, b) => [x + a * k, y + b * k], tag = (a, b, v, c) => { const p = at(a, b); return { t: "tag", x: p[0], y: p[1], v, c: c || "morado" }; }, l = at(0, 128);
    return [velas(x, y, k), { t: "lvl", x: l[0], y: l[1], w: 600 * k, v: "Nivel", d: 1, c: "azul" }, tag(118, 285, "HL"), tag(230, 78, "HH"), tag(470, 28, "BOS")];
  }

  const NOTAS = {
    chart: [{ t: "Tendencia", ph: "¿Sube, baja o va de lado? ¿En qué marco?", c: "morado" }, { t: "Niveles importantes", ph: "Los que miraría todo el mundo", c: "azul" }, { t: "Si pasa esto, hago esto", ph: "Si llega a… espero… y si no, no entro", c: "agua" }, { t: "Antes de entrar", v: LISTO, h: 60 }],
    trade: p => [{ t: "Por qué entré", v: p || "", ph: "Lo que vi en ese momento, no lo que sé ahora", c: "morado" }, { t: "Lo que hice bien", ph: "Aunque saliera mal, algo hiciste bien", c: "agua" }, { t: "Lo que cambiaría", ph: "Una sola cosa, la que más pesa", c: "rosa" }, { t: "La próxima vez", ph: "Si vuelve a pasar… hago…", c: "amarillo" }]
  };
  /* las notas que acompañan a un gráfico: a su derecha o, en el móvil, debajo */
  function side(k, b, o) { const C = k === "trade" ? NOTAS.trade(o.porque) : NOTAS.chart; return clean(o.mob ? cols(b.x, b.y + b.h + 32, Math.max(W, b.w), [C], true) : cols(b.x + b.w + 32, b.y, W, [C])); }
  const clean = L => L.map(H.cleanItem).filter(Boolean);

  const under = (L, f) => L.concat(f(bot(L) + 28));
  const K = {
    chart: o => { const m = muestra(0, 0, 1); return m.concat(side("chart", { x: 0, y: 0, w: 600, h: 320 }, o)); },
    trade: o => { const v = velas(0, 0, 1); return [v, { t: "pos", x: 400, w: 200, e: 160, s: 215, g: 50 }].concat(side("trade", { x: 0, y: 0, w: 600, h: 320 }, Object.assign({}, o, { porque: "" }))); },
    plan: o => under(head(wide(o.mob), "Plan del " + dia(o.hoy)), y => cols(0, y, W, [
      [{ t: "Cómo llego hoy", ph: "Sueño, energía y si algo te preocupa", c: "morado" }, { t: "Mis límites", v: (o.plan && o.plan.lineas || []).map(l => "• " + l).join("\n"), ph: "Cuánto arriesgo, cuántas operaciones y hasta qué hora" }],
      [{ t: "Niveles que miro", ph: "Máximo y mínimo de ayer, tus zonas…", c: "azul" }, { t: "Noticias de hoy", ph: "Hora y qué hago si me pilla dentro" }],
      [{ t: "Si pasa esto, hago esto", ph: "Si el precio… entonces…\nSi no pasa nada de esto, no opero", c: "agua" }, { t: "Antes de cada entrada", v: LISTO, h: 60 }]], o.mob)),
    semana: o => { const s = o.sem || {}, n = s.n || 0; return under(head(wide(o.mob), "Semana " + (s.rango || ""), n ? `${n} ${n === 1 ? "operación" : "operaciones"} · ${s.r} · ${s.plan} de ${n} dentro del plan` : "Esta semana todavía no hay operaciones cerradas"), y => cols(0, y, W, [
      [{ t: "Lo mejor de la semana", ph: "Una decisión tuya, no una ganancia", c: "agua" }, { t: "Una operación para recordar", ph: "¿Cuál y por qué?" }],
      [{ t: "Lo que se repite", ph: "¿Qué fallo ha salido más de una vez?", c: "rosa" }, { t: "Cómo me he sentido", ph: "¿Qué día costó más y qué pasó?" }],
      [{ t: "La semana que viene", ph: "Una sola cosa para mejorar", c: "morado" }, { t: "Lo he conseguido si…", v: "☐ Lunes\n☐ Martes\n☐ Miércoles\n☐ Jueves\n☐ Viernes", h: 60 }]], o.mob)); },
    patron: o => { const k = o.mob ? W / 600 : 1, m = muestra(0, 80, k), y = 80 + 320 * k; return [T(0, 0, wide(o.mob), 30, "", { b: 1, ph: "Nombre del patrón" })].concat(m, o.mob ? cols(0, y + 24, W, PAT, true) : cols(660, 80, W, PAT)); },
    ejemplo: o => {
      const mob = o.mob, k = mob ? W / 600 : 1.2, hd = head(wide(mob), "Ruptura y vuelta al nivel", "Ejemplo: tócalo, muévelo y bórralo sin miedo"), y = bot(hd) + 34, m = muestra(0, y, k).filter(i => i.v !== "BOS"), h = 320 * k, at = (a, b) => [a * k, y + b * k], c = at(400, 150), circ = []; for (let a = -.4; a < 6.4; a += .25) circ.push(c[0] + Math.cos(a) * (27 * k + a), c[1] + Math.sin(a) * (27 * k + a * .6));
      const N = [{ t: "Lo que vi", v: "• Rompe el nivel y vuelve a tocarlo\n• No entro en la ruptura: espero la vuelta", c: "morado" }, { t: "Antes de entrar", v: LISTO.replace(/☐/g, "☑").replace(/☑([^☑]*)$/, "☐$1"), h: 60 }, { t: "Lo que aprendo", v: "Esperar me dio un stop más corto. Si no vuelve al nivel, la dejo pasar.", c: "amarillo" }], x = mob ? 0 : 600 * k + 60, pie = mob ? h + y + 70 : 0;
      return hd.concat(m, [{ t: "pos", x: 440 * k, w: 160 * k, e: y + 150 * k, s: y + 205 * k, g: y + 40 * k }, { t: "pen", c: "amarillo", w: 3, p: circ.map(v => Math.round(v * 10) / 10) }, T(c[0] - 150 * k, y + 262 * k, mob ? 110 : 170, mob ? 15 : 20, "Aquí esperé", { c: "amarillo", b: 1 }), { t: "arrow", c: "amarillo", w: 2, x1: c[0] - 60 * k, y1: y + 256 * k, x2: c[0] - 14 * k, y2: c[1] + 42 * k }], mob ? cols(0, pie, W, N, true) : cols(x, y, W, [N]));
    }
  };
  const PAT = [[{ t: "Cómo lo reconozco", ph: "Lo que tiene que verse en el gráfico", c: "morado" }, { t: "Dónde pongo el stop", ph: "Si llega ahí, la idea ya no vale", c: "rosa" }, { t: "Cuándo NO entro", ph: "Lo que lo estropea: hora, noticia, rango…", c: "amarillo" }]];
  const TIT = { chart: () => "", trade: () => "Repaso de una operación", plan: o => "Plan del " + o.hoy.toLocaleDateString("es-ES", { day: "numeric", month: "long" }), semana: o => "Semana " + ((o.sem || {}).rango || ""), patron: () => "Patrón nuevo", ejemplo: () => "Ejemplo" };
  /* la portada de cada una en la lista: solo el principio, para que se lea en pequeño */
  const TOPE = { plan: 240, semana: 300, patron: 270, ejemplo: 290 };
  const cover = (k, o) => { const m = Object.assign({}, o, { mob: true }), L = clean(K[k](m)); return TOPE[k] ? L.filter(i => { const b = H.box(i); return b.y + b.h <= TOPE[k]; }) : L.filter(i => i.t !== "text"); };
  G.TkKits = { cover, LIST, build: (k, o) => clean(K[k](o)), side, title: (k, o) => TIT[k](o) };
})(typeof window !== "undefined" ? window : globalThis);
