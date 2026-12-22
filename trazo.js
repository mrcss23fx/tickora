/* Tickora · «Tu trazo» (22-dic-2026): el dibujo que hacen tus decisiones, distinto para cada persona y sin dinero.
   Cada anillo es una semana (la última, en morado). La vuelta va de lunes, arriba, a viernes, como un reloj.
   Los anillos se separan donde cumples tu plan y se aprietan donde lo rompes, ganes o pierdas.
   Además, los datos de cada decisión (minuto, mercado, dirección y resultado) dan al dibujo un relieve propio: con los mismos
   datos sale siempre el mismo y con otros sale otro. Ese relieve solo separa anillos, nunca los aprieta: apretado = plan roto.
   Arriba, el cálculo (sin pantalla: tests/trazo.test.js). Abajo, dónde se ve: Hoy, Disciplina, la cabecera y la imagen para compartir. */
(function (G) {
  "use strict";
  const DAY = 864e5, MAXW = 26, N = 200;
  const monday = ms => { const d = new Date(ms); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; };
  const weekNo = (a, b) => Math.round((monday(b) - monday(a)) / (7 * DAY)); // se redondea por el cambio de hora

  /* huella de un texto (FNV-1a con mezcla final), encadenada: cada decisión cambia el relieve de su semana y de las siguientes, no el de las anteriores */
  const hash = (s, h) => { h = (h ^ 2166136261) >>> 0; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; return (h ^ h >>> 13) >>> 0; };
  /* onda suave de 0 a 1 alrededor de la vuelta, distinta para cada huella */
  function wave(seed) {
    let h = seed; const rnd = () => (h = hash("·", h)) / 4294967296, K = [2, 3, 4, 5, 7].map(k => [k, (.35 + rnd()) / Math.sqrt(k), rnd() * 2 * Math.PI]);
    const v = Array.from({ length: N }, (_, i) => K.reduce((s, [k, a, f]) => s + a * Math.cos(k * i / N * 2 * Math.PI + f), 0)), lo = Math.min(...v), hi = Math.max(...v);
    return v.map(x => (x - lo) / (hi - lo));
  }

  /* de operaciones [{ t: ms, ok, k: texto con sus datos }] a semanas. Con operaciones en fin de semana (cripto), la vuelta tiene 7 días en vez de 5.
     max: cuántas semanas como mucho, las últimas (para el resumen del año, 53) */
  function build(L, now, max) {
    L = L.filter(e => isFinite(e.t)).map(e => Object.assign({}, e, { k: `${Math.floor(e.t / 6e4)}|${e.ok ? 1 : 0}|${e.k || ""}` })).sort((a, b) => a.t - b.t || (a.k < b.k ? -1 : 1)); if (!L.length) return null;
    const end = Math.max(now, L[L.length - 1].t), all = weekNo(L[0].t, end) + 1, weeks = Math.min(all, max || MAXW), skip = all - weeks;
    const ev = L.map(e => { const d = new Date(e.t); return { w: weekNo(L[0].t, e.t) - skip, d: (d.getDay() + 6) % 7, h: (d.getHours() + d.getMinutes() / 60) / 24, ok: !!e.ok, prac: !!e.prac, id: e.id }; }).filter(e => e.w >= 0);
    const seeds = new Array(weeks).fill(0), first = hash(L[0].k, 0); let h = first, i = 0;
    for (let w = 0; w < weeks; w++) { while (i < L.length && weekNo(L[0].t, L[i].t) - skip <= w) h = hash(L[i++].k, h); seeds[w] = hash("s" + (w + skip), h); }
    return { weeks, all, days: ev.some(e => e.d > 4) ? 7 : 5, ev, first, seeds };
  }

  /* radios de cada anillo. Cada semana crece sobre la anterior, así que nunca se cruzan */
  function rings(B) {
    const own = wave(B.first), R = own.map(v => 1.5 + 1.5 * v), out = [];
    for (let w = 0; w < B.weeks; w++) {
      const E = B.ev.filter(e => e.w === w).map(e => [(e.d + e.h) / B.days, e.ok]), rel = wave(B.seeds[w]);
      for (let i = 0; i < N; i++) {
        let up = 0, dn = 0;
        for (const [a, ok] of E) { let d = Math.abs(i / N - a); d = Math.min(d, 1 - d); if (ok) up += Math.exp(-d * d / .0032); else dn += Math.exp(-d * d / .0016); }
        /* con muchas operaciones el mismo día no se dispara: se va llenando hasta un tope */
        R[i] += Math.max(.18, .62 + (.34 * own[i] + .8 * rel[i]) * Math.exp(-dn) + 1.5 * (1 - Math.exp(-up)) - .95 * (1 - Math.exp(-dn)));
      }
      out.push(R.slice());
    }
    return out;
  }

  /* seg [a, b]: solo ese tramo de la vuelta, de 0 a 1 (para marcar un día de la semana).
     anillos → líneas de un dibujo de lado «size». fit: ocupa todo el cuadro; si no, el centro queda en el centro (para poner los días) */
  function paths(RR, size, fit, upto, seg) {
    const P = (v, i) => { const a = i / N * 2 * Math.PI - Math.PI / 2; return [Math.cos(a) * v, Math.sin(a) * v]; };
    const last = RR[RR.length - 1].map(P), xs = last.map(p => p[0]), ys = last.map(p => p[1]), m = size * .025;
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const k = fit ? (size - 2 * m) / Math.max(x1 - x0, y1 - y0) : (size / 2 - m) / Math.max(...RR[RR.length - 1]);
    const cx = size / 2 - (fit ? (x0 + x1) / 2 * k : 0), cy = size / 2 - (fit ? (y0 + y1) / 2 * k : 0), f = v => v.toFixed(1);
    return RR.slice(0, upto || RR.length).map(r => {
      const Q = r.map((v, i) => { const p = P(v, i); return [cx + p[0] * k, cy + p[1] * k]; }), mid = i => { const a = Q[i % N], b = Q[(i + 1) % N]; return `${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2)}`; };
      if (seg) { const a = Math.round(seg[0] * N), b = Math.round(seg[1] * N); let d = "M" + mid(a); for (let i = a + 1; i <= b; i++) d += `Q${f(Q[i % N][0])} ${f(Q[i % N][1])} ${mid(i)}`; return d; }
      let d = "M" + mid(0); for (let i = 1; i <= N; i++) d += `Q${f(Q[i % N][0])} ${f(Q[i % N][1])} ${mid(i)}`; return d + "Z";
    });
  }
  const CORE = G.TkTrazo = { build, rings, paths, MAXW };
  if (typeof document === "undefined") return;

  /* ===================== EN LA APP ===================== */
  const A = G.TKAPP; if (!A) return;
  const { S, esc, isPrac } = A, MIN = 5; // con menos decisiones todavía no hay dibujo
  const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"], DL = ["los lunes", "los martes", "los miércoles", "los jueves", "los viernes", "los sábados", "los domingos"];
  const old = t => t.sim && t.updated_at && (t._x || {}).mode !== "live"; // con datos pasados cuenta el día en que practicaste
  const when = t => new Date(old(t) ? t.updated_at : t.open_time).getTime();
  const key = t => [t.symbol, t.side, (+t.r).toFixed(2), t.open_time && Math.floor(new Date(t.open_time) / 6e4), t.close_time && Math.floor(new Date(t.close_time) / 6e4)].join("|");
  /* de una lista de operaciones a su trazo { n, B, R }; en B.ev están las decisiones con las que se hizo (semana w, día d, hora h de 0 a 1, ok, prac, id).
     Para el resumen del año: tkTrazo.of(operaciones, { from, to, max: 53, min: 3 }) y luego tkTrazo.svg(D, lado, opciones de abajo) */
  function of(T, o) {
    o = o || {}; const a = o.from != null ? +o.from : -Infinity, b = o.to != null ? +o.to : Infinity;
    const L = T.filter(t => t.status === "closed" && t.r != null).map(t => ({ t: when(t), ok: A.evaluate(t).good, k: key(t), id: t.id, prac: !!t.sim })).filter(e => e.t >= a && e.t <= b);
    const B = L.length >= (o.min || MIN) ? build(L, o.now || Math.min(Date.now(), b), o.max) : null;
    return { n: L.length, B, R: B && rings(B) };
  }

  /* se guarda hasta que cambien las operaciones, el plan o la semana: las páginas se repintan a menudo */
  let memo = null;
  function data() {
    const T = S.trades || [], pl = S.basePlan, wk = +monday(Date.now());
    const sig = T.length + "|" + T.reduce((m, t) => { const u = String(t.updated_at || ""); return u > m ? u : m; }, "") + "|" + T.reduce((s, t) => s + (t.status === "closed" ? 1 : 0) + (t.sl_moved ? .5 : 0), 0) + "|" + JSON.stringify([pl || 0, S.accts || 0]) + "|" + (S.acctSel || "") + "|" + wk;
    if (memo && memo.sig === sig && memo.T === T) return memo.v;
    const v = of(T); memo = { sig, T, v }; return v;
  }
  const label = B => `Tu trazo: ${B.weeks} ${B.weeks === 1 ? "semana" : "semanas"}, ${B.ev.filter(e => e.ok).length} de ${B.ev.length} decisiones según tu plan`;
  /* opciones: upto (solo hasta esa semana, sin cambiar la escala), fit, w (grosor), hi (semanas en morado, desde 0; por defecto la última),
     day (marca un día, 0 = lunes), ink y mark (otros colores), deco (sin texto para lectores de pantalla) */
  function svg(D, size, o) {
    o = o || {}; const fit = o.fit !== false, L = paths(D.R, size, fit, o.upto), dense = Math.min(1, 26 / D.R.length), w = o.w || size / 260 * (.45 + .55 * dense), hi = o.hi || (o.day != null ? [] : [L.length - 1]);
    const st = c => c ? ` style="stroke:${esc(c)}"` : "", ln = d => `<path d="${d}" stroke-width="${w.toFixed(2)}"${st(o.ink)}/>`;
    const on = d => `<path class="tz-y" d="${d}" stroke-width="${Math.max(w * 2, size / 110).toFixed(2)}"${st(o.mark)}/>`;
    const day = o.day != null ? paths(D.R, size, fit, o.upto, [o.day / D.B.days, (o.day + 1) / D.B.days]).map(on).join("") : "";
    return `<svg class="tz" viewBox="0 0 ${size} ${size}" ${o.deco ? 'aria-hidden="true"' : `role="img" aria-label="${esc(label(D.B))}"`}>${L.map((d, i) => hi.includes(i) ? on(d) : ln(d)).join("")}${day}</svg>`;
  }
  /* dónde rompes más tu plan: solo si un día destaca de verdad */
  function worst(B) {
    const bad = B.ev.filter(e => !e.ok), c = DIAS.map((_, d) => bad.filter(e => e.d === d).length), m = Math.max(...c), d = c.indexOf(m);
    return m >= 3 && c.filter(x => x === m).length === 1 ? { d, m, n: bad.length } : null;
  }
  const frase = B => {
    const bad = B.ev.filter(e => !e.ok).length, w = worst(B);
    if (!bad) return "No hay líneas apretadas: todas tus decisiones siguieron tu plan.";
    return w ? `Donde las líneas se aprietan rompiste tu plan. Te pasa sobre todo ${DL[w.d]}: ${w.m} de ${w.n} veces.` : `Donde las líneas se aprietan rompiste tu plan: ${bad} de ${B.ev.length} decisiones.`;
  };
  const falta = n => `Tu trazo se dibuja con tus decisiones. ${n ? `Llevas ${n} y ${MIN - n === 1 ? "falta 1" : "faltan " + (MIN - n)}` : `Hacen falta ${MIN}`} para empezar.`;

  /* ---------- Hoy ---------- */
  G.tkTrazoHoy = () => {
    const D = data(); if (!D.B) return "";
    const hay = D.B.ev.some(e => e.w === D.B.weeks - 1);
    return `<section class="hw-c tz-hoy"><a href="#progreso/trazo" class="tz-pic" aria-label="Ver tu trazo">${svg(D, 260, { deco: 1 })}</a><div><h2>Tu trazo, semana ${D.B.all}</h2><p class="hw-p">${hay ? "El anillo morado es esta semana, y todavía está creciendo." : "El anillo morado es esta semana. Lo que hagas hoy le da forma."}</p><p class="hw-m">${frase(D.B)}</p><a class="hw-l" href="#progreso/trazo">Ver cómo se lee</a></div></section>`;
  };

  /* ---------- Disciplina › Tu trazo ---------- */
  const semana = (B, w) => { const E = B.ev.filter(e => e.w === w - 1), ok = E.filter(e => e.ok).length; return !E.length ? "Esa semana no operaste." : `Esa semana: ${E.length} ${E.length === 1 ? "decisión" : "decisiones"}, ${ok} según tu plan.`; };
  const wkOf = B => Math.min(B.weeks, Math.max(1, S.tzW || B.weeks));
  G.tkTrazoSec = () => {
    const D = data(), head = `<div class="xhead"><div><h2 class="pr-h">Tu trazo</h2><div class="small muted">El dibujo que hacen tus decisiones. Solo sale otro igual con tus mismos datos, y no enseña dinero.</div></div></div>`;
    if (!D.B) return head + `<div class="card small muted">${falta(D.n)}</div>`;
    const B = D.B, w = wkOf(B), old = B.all - B.weeks;
    const dias = DIAS.slice(0, B.days).map((d, i) => { const a = (i + .5) / B.days * 2 * Math.PI - Math.PI / 2; return `<span style="left:${(50 + Math.cos(a) * 46).toFixed(1)}%;top:${(50 + Math.sin(a) * 46).toFixed(1)}%">${d}</span>`; }).join("");
    const li = (t, d) => `<div class="tr-l"><b>${t}</b><small>${d}</small></div>`;
    return head + `<div class="tr-g tz-g"><div class="tr-ms tz-fig"><span class="tr-k hl">${B.all === 1 ? "Tu primera semana" : `Tus ${B.weeks === B.all ? "" : "últimas "}${B.weeks} semanas`}</span><h2>${frase(B)}</h2><div class="tz-box">${svg(D, 500, { fit: false, upto: w })}${dias}</div>
        ${B.weeks > 1 ? `<label class="tz-rng"><span data-tzl>Semana ${w + old}</span><input type="range" min="1" max="${B.weeks}" value="${w}" data-tzw aria-label="Semana"></label>` : ""}<p class="small muted" data-tzt aria-live="polite">${semana(B, w)}</p></div>
      <div class="tr-lvl tz-key"><span class="tr-k">Cómo se lee</span>
        ${li("Cada anillo es una semana", `El centro es ${old ? `la primera de tus últimas ${B.weeks} semanas` : "la semana en que empezaste"}. El morado es ${w === B.weeks ? "esta semana" : "la semana que has elegido"}.`)}
        ${li(`La vuelta va de lunes a ${B.days === 7 ? "domingo" : "viernes"}`, "El lunes empieza arriba y se lee como un reloj.")}
        ${li("Se abre si cumples tu plan", "Y se aprieta donde lo rompes. Da igual si ganaste o perdiste.")}
        ${li("El relieve es solo tuyo", "Sale de la hora, el mercado y el resultado de cada decisión. Con una sola distinta, el dibujo cambia.")}
        <button type="button" class="btn2" data-tzshare>Guardar imagen para compartir</button><p class="tr-how">Lleva tu dibujo y cuántas decisiones siguieron tu plan${isPrac(S.acctSel) ? ", y dice que es práctica" : ""}. Nada de dinero, cuentas ni tu nombre.</p></div></div>`;
  };
  G.tkTrazoBind = () => {
    const r = document.querySelector("[data-tzw]"), D = data(); if (!D.B) return;
    if (r) r.oninput = () => {
      S.tzW = +r.value === D.B.weeks ? 0 : +r.value; const w = +r.value, box = document.querySelector(".tz-box svg");
      box.outerHTML = svg(D, 500, { fit: false, upto: w });
      document.querySelector("[data-tzl]").textContent = "Semana " + (w + D.B.all - D.B.weeks); document.querySelector("[data-tzt]").textContent = semana(D.B, w);
    };
    const b = document.querySelector("[data-tzshare]"); if (b) b.onclick = async () => { b.disabled = true; try { await share(D); } catch (e) { if (!e || e.name !== "AbortError") A.toast("No se pudo crear la imagen. Prueba otra vez"); } b.disabled = false; };
  };

  /* ---------- imagen para compartir: 1080 × 1350, con los colores de Tickora ---------- */
  /* fondo de las imágenes: el negro de la app con su luz morada arriba a la derecha */
  function back(x, w, h) { x.fillStyle = "#0b0b0c"; x.fillRect(0, 0, w, h); const g = x.createRadialGradient(w, 0, 0, w, 0, 820); g.addColorStop(0, "rgba(196,157,255,.26)"); g.addColorStop(1, "rgba(196,157,255,0)"); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  function card(D) {
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1350; const x = c.getContext("2d"), B = D.B, ok = B.ev.filter(e => e.ok).length;
    const F = getComputedStyle(document.documentElement).getPropertyValue("--head") || "sans-serif", t = (s, X, Y, z, al, w) => { x.font = `${w || 700} ${z}px ${F}`; x.textAlign = al || "left"; x.fillText(s, X, Y); };
    back(x, 1080, 1350); x.fillStyle = "#f2f2f3"; x.lineJoin = "round";
    t("Tickora", 72, 118, 50); t(`${B.weeks} ${B.weeks === 1 ? "semana" : "semanas"}${isPrac(S.acctSel) ? " de práctica" : ""}`, 1008, 116, 34, "right", 600);
    x.save(); x.translate(140, 185); const L = paths(D.R, 800, true); L.forEach((d, i) => { const z = i === L.length - 1; x.lineWidth = z ? 6 : 2.5; x.strokeStyle = z ? "#c49dff" : "rgba(242,242,243,.75)"; x.shadowColor = "#c49dff"; x.shadowBlur = z ? 26 : 0; x.stroke(new Path2D(d)); }); x.restore();
    t(`${ok} de ${B.ev.length} decisiones`, 72, 1130, 74); t("según mi plan", 72, 1212, 74); t("Disciplina antes que dinero", 72, 1282, 36, "left", 500);
    return c;
  }
  /* en el móvil abre «compartir»; en el ordenador, la descarga. La usa también Tu manual */
  async function send(canvas, name) {
    const bl = await new Promise((s, n) => canvas.toBlob(b => b ? s(b) : n(new Error("png")), "image/png")), f = new File([bl], name, { type: "image/png" });
    if (matchMedia("(pointer:coarse)").matches && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; }
    const a = document.createElement("a"), u = URL.createObjectURL(bl); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); A.toast("Imagen guardada");
  }
  async function share(D) { if (document.fonts && document.fonts.ready) await document.fonts.ready; await send(card(D), "mi-trazo-tickora.png"); }

  G.tkTrazo = { of, svg, card, back, send, frase, MIN };

  /* la página ya pintada se repinta una vez con el trazo */
  if (S.loaded && G.tkOn && (G.tkOn("inicio") || G.tkOn("progreso"))) { S.lastView = null; A.render(); }
})(typeof globalThis !== "undefined" ? globalThis : window);
