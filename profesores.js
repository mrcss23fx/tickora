/* Tickora · Tus profesores (22-dic-2026): el chat, dentro de la app (#profesores, y #profesores/mente para uno).
   En prueba: solo existe para quien tiene docs › profes › cfg.prueba. Para los demás no hay página, ni menú, ni se cargan los textos.
   Qué dicen lo decide profesores-motor.js y cómo lo dicen, profesores-voz.js. Aquí están la página, los datos que se les pasan y lo que se guarda:
     profes/cfg { prueba, on, from, to, aparte, pausa } · profes/log { sent: [...] } (la misma lista que lee el servidor)
     profes/chat { hilos: { mente: { m: [{ de: "p" | "yo", t, ts, ops, dato, ir }], conv, leido } } }
   Escriben mientras Tickora está abierta, con las cuentas de verdad (nunca con la práctica). Sin IA. */
(function () {
  "use strict";
  const A = window.TKAPP, V = window.TK_VIEWS, X2 = window.TK_X2, X3 = window.TK_X3, MJ = window.tkMejorarApi;
  if (!A || !V || !X2 || !X3 || !MJ) return;
  const { S, sb, esc, toast, NAV_APPS } = A, BASE = document.currentScript ? document.currentScript.src : "profesores.js", VER = "2", AREAS = ["mente", "riesgo", "entrada", "salida", "analisis"];
  const re = () => { S.lastView = null; A.render(); };
  const I = (d, s) => `<svg viewBox="0 0 24 24" width="${s || 18}" height="${s || 18}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const btn = (t, d, pri) => `<button type="button" class="mj-b${pri ? " pri" : ""}" ${d}>${t}</button>`;
  const here = () => window.tkRoute().view === "profesores", sec = () => { const s = window.tkRoute().sec; return AREAS.includes(s) ? s : null; };
  let P = null, Z = null, C = null, LOG = null, H = null, state = "", busy = null, draft = {}, wait = null, tapado = 0; // tapado: globos del último mensaje que aún no han salido · state: "" sin mirar · "no" no está en la prueba · "si" · "mal" no se pudo cargar

  /* las caras: dibujos sencillos nuestros, no fotos ni personas reales */
  const PIEL = "#f3e9de", TINTA = "#1b1b20", OJOS = '<circle cx="20" cy="24.5" r="1.3"/><circle cx="28" cy="24.5" r="1.3"/>', cuerpo = c => `<path d="M8 48c1-9 7.500-13 16-13s15 4 16 13z" fill="${c}"/><path d="M20.500 30h7v6.500a3.500 3.500 0 0 1-7 0z" fill="${PIEL}"/><ellipse cx="24" cy="24" rx="8.500" ry="9.500" fill="${PIEL}"/>`, trazo = d => `<path d="${d}" fill="none" stroke="${TINTA}" stroke-width="1.400" stroke-linecap="round" stroke-linejoin="round"/>`;
  const CARA = {
    mente: ["#c49dff", `<path d="M12 36c-1-6 0-10 0-14 0-8 5-13 12-13s12 5 12 13c0 4 1 8 0 14z" fill="${TINTA}"/>` + cuerpo("#5b3f8c") + `<path d="M15 23c1-6 5-8 10-9 3 1 7 4 8 9 1-9-3-13-9-13s-10 4-9 13z" fill="${TINTA}"/>` + trazo("M20.500 28.500c2 2 5 2 7 0")],
    riesgo: ["#86a9ff", cuerpo("#2c3f73") + `<path d="M15.500 22c-1-8 3-11.500 8.500-11.500S33.500 14 32.500 22c-1-4-2.500-5.500-8.500-5.500S16.500 18 15.500 22z" fill="${TINTA}"/><path d="M15.500 25c0 7 4 10 8.500 10s8.500-3 8.500-10c-1 2-2 2.500-4 2.500h-9c-2 0-3-.5-4-2.500z" fill="${TINTA}"/>` + `<path d="M21.500 30h5" stroke="${PIEL}" stroke-width="1.400" stroke-linecap="round"/>` + trazo("M18 21.500h3.500M26.500 21.500H30")],
    entrada: ["#5fd4c0", cuerpo("#1f6257") + `<g fill="${TINTA}"><circle cx="16.500" cy="17.500" r="4"/><circle cx="20" cy="13" r="4.500"/><circle cx="26" cy="12" r="4.500"/><circle cx="31" cy="16" r="4.200"/><circle cx="24" cy="15" r="4"/></g>` + trazo("M20 28c2 2.800 6 2.800 8 0")],
    salida: ["#d9d4e6", `<path d="M12.500 30c-1-13 2-20 11.500-20s12.500 7 11.500 20h-5l-13 0z" fill="#6f6a80"/>` + cuerpo("#4a4658") + `<path d="M15.500 21c2-1 9-2 12-7 2 2 4.500 4 5 7 0-7-3-10.500-8.500-10.500S15.500 14 15.500 21z" fill="#6f6a80"/>` + `<g fill="none" stroke="${TINTA}" stroke-width="1.200"><circle cx="20" cy="24.500" r="3"/><circle cx="28" cy="24.500" r="3"/><path d="M23 24.500h2"/></g>` + trazo("M21.500 29.500c1.500 1 3.500 1 5 0")],
    analisis: ["#a9b9d6", cuerpo("#34435f") + `<path d="M15 21c-1-7 2-11 7-11 6-2 12 2 10.500 11-1.500-2-2-4-3-5-4 1.500-9 1.500-11.500 0-1.500 1-2 3-3 5z" fill="#8a5a3c"/>` + trazo("M18 20.500c1-1 2.500-1 3.500-.3M26.500 19.500c1-.8 2.500-.8 3.500 0M21 28.800c2 1 4 .8 5.500-.6")]
  };
  const cara = (a, z) => `<svg class="pf-av" viewBox="0 0 48 48" width="${z}" height="${z}" aria-hidden="true"><rect width="48" height="48" rx="24" fill="${CARA[a][0]}"/><g clip-path="inset(0 round 24px)">${CARA[a][1]}<g fill="${TINTA}">${OJOS}</g></g></svg>`;

  /* ---------- cargar y guardar ---------- */
  const fila = (L, id) => (L.find(x => x.id === id) || {}).data || {};
  async function docs() { const { data, error } = await sb.from("docs").select("id,data").eq("col", "profes").in("id", ["cfg", "log", "chat"]); if (error) throw error; return data || []; }
  const lee = L => { C = Object.assign({}, fila(L, "cfg")); LOG = (fila(L, "log").sent || []).slice(); H = Object.assign({}, fila(L, "chat").hilos); };
  const script = f => new Promise((ok, no) => { const s = document.createElement("script"); s.src = new URL(f + "?v=" + VER, BASE).href; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  function init() {
    if (state === "si" || state === "no" || busy || !S.user || !S.loaded) return busy;
    return busy = (async () => {
      try {
        const L = await docs(); if (!fila(L, "cfg").prueba) { state = "no"; if (here()) location.replace("#mejorar"); return; }
        if (!window.TkProfes) { await script("profesores-voz.js"); await script("profesores-motor.js"); } P = window.TkProfes; Z = window.TkProfesVoz;
        await Promise.all([MJ.load(), S.d3Loaded ? 0 : X3.loadAllD(), X2.loadMente && !S.menteLoaded ? X2.loadMente() : 0]); lee(L); state = "si";
        const g = NAV_APPS.find(x => x[0] === "resultados"); if (g && !g[2].some(x => x[0] === "profesores")) g[2].splice(1, 0, ["profesores", "Tus profesores"]);
        menu(); pinta(); if (window.tkRoute().view === "hoy" && nuevos().length) re(); setTimeout(mira, 1500);
      } catch (e) { state = "mal"; if (here()) re(); } finally { busy = null; }
    })();
  }
  const guarda = (id, data) => X3.saveDoc("profes", id, data);
  const gCfg = () => guarda("cfg", C), gLog = () => guarda("log", { sent: LOG.slice(-300) }), gChat = () => guarda("chat", { hilos: H });
  const hilo = a => H[a] || (H[a] = { m: [], conv: null, leido: 0 });
  const sinLeer = a => { const h = H && H[a]; return h ? h.m.filter(x => x.de === "p" && x.ts > (h.leido || 0)).length : 0; }, nuevos = () => state === "si" && C.on ? AREAS.filter(sinLeer) : [];
  function menu() { const g = NAV_APPS.find(x => x[0] === "resultados"), it = g && g[2].find(x => x[0] === "profesores"), n = nuevos().length; if (it) it[1] = "Tus profesores" + (n ? ` · ${n}` : ""); }

  /* ---------- lo que se les pasa: lo mismo que usa «Mejorar», con todas tus cuentas de verdad ---------- */
  const ctx = () => { const o = MJ.opt(), uid = S.user.id; return { user: uid, trades: (S.allTrades || []).map(t => t.user_id ? t : Object.assign({}, t, { user_id: uid })), complete: S.tradesFull !== false && !!MJ.data(), now: Date.now(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, planOf: o.planOf, accts: S.accts || [], tired: o.tired, gap: o.gap, facts: o.facts, strats: o.strats, mejorar: MJ.data() || {}, channel: "tickora", cfg: C, log: LOG }; };
  const ops = L => (L || []).slice(0, 4);
  /* un mensaje se lee en globos cortos, uno por párrafo; el saludo va con lo que sigue */
  const partes = t => { const L = String(t).split("\n\n"); if (L.length > 2 && L[0].length < 75 && L[1].length < 170) L.splice(0, 2, L[0] + "\n" + L[1]); return L; };
  const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches, espera = ms => new Promise(r => setTimeout(r, quieto() ? 0 : ms));
  function mete(a, x) { const h = hilo(a); h.m = h.m.concat([Object.assign({ ts: Date.now() }, x)]).slice(-150); }
  function anota(m) { LOG.push({ key: m.key, k: m.k, a: m.a, kind: m.kind, ts: m.ts, answered: false }); mete(m.a, { de: "p", t: m.text, ts: m.ts, ops: ops(m.trades), dato: m.facts && m.k && !m.suave && m.nivel < 3 ? [m.k, m.facts.bad, m.facts.n] : null }); hilo(m.a).conv = { msg: { key: m.key, k: m.k, a: m.a, kind: m.kind, nivel: m.nivel || 0 }, buttons: m.buttons }; }

  /* ---------- ¿alguno tiene algo que decir? ---------- */
  let mirando = false;
  async function mira() {
    if (state !== "si" || !C.on || mirando || document.hidden || wait || !MJ.data()) return; mirando = true;
    try {
      let m = P.decide(ctx()).msg; if (!m) return;
      lee(await docs()); m = C.on ? P.decide(ctx()).msg : null; if (!m) return; // por si ya escribió en otra pestaña o en el móvil
      anota(m); if (!await gLog()) return; await gChat(); menu(); if (here()) pinta(); else { toast(`${m.nombre} te ha escrito`); if (window.tkRoute().view === "hoy") re(); }
    } catch (e) { /* sin conexión: se vuelve a mirar en el siguiente turno */ } finally { mirando = false; }
  }
  setInterval(mira, 3 * 6e4); document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(mira, 1500); });

  /* ---------- activar: se presenta uno, el de lo que más te cuesta. Los demás, la primera vez que escriban o que abras su chat ---------- */
  async function activa() {
    C.on = true; delete C.pausa; if (!await gCfg()) { C.on = false; return; }
    const c = ctx(); if (!LOG.length) { const L = P.look(c), k = L.w ? L.w.k : L.a.top[0] && L.a.top[0].k, a = k ? window.TkMejorar.F[k].a : "mente"; anota(P.hola(a, c, true)); await gLog(); await gChat(); menu(); if (location.hash !== "#profesores/" + a) { location.hash = "#profesores/" + a; window.scrollTo({ top: 0 }); return; } }
    menu(); re(); window.scrollTo({ top: 0 });
  }
  async function saluda(a) { if (state !== "si" || !C.on || wait || hilo(a).m.length || P.conoce(a, { log: LOG })) return; anota(P.hola(a, ctx())); hilo(a).leido = Date.now(); await gLog(); await gChat(); }

  /* ---------- contestar ---------- */
  async function envia(a, txt) {
    txt = String(txt || "").trim().slice(0, 500); if (!txt || wait) return; const h = hilo(a), conv = h.conv || { msg: P.hola(a, ctx()) };
    mete(a, { de: "yo", t: txt }); draft[a] = ""; h.leido = Date.now(); wait = a; pinta(); await espera(700);
    let r = P.reply(conv, txt, ctx()), ok = true; const x = r.action || {};
    if (x.do === "regla") ok = await MJ.regla(x.k, x.txt, x.min); else if (x.do === "superada") ok = await MJ.superada(x.k);
    else if (x.do === "aparte") { C.aparte = Object.assign({}, C.aparte, { [x.k]: x.until }); ok = await gCfg(); }
    else if (x.do === "baja") { C.on = false; ok = await gCfg(); if (!ok) C.on = true; }
    else if (x.do === "silencio") { C.pausa = Date.now() + 7 * 864e5; ok = await gCfg(); }
    if (!ok && x.do !== "silencio") r = { text: "No he podido guardarlo. Mira tu conexión y dímelo otra vez.", conv: { msg: conv.msg, step: conv.step, buttons: conv.buttons } };
    else { const l = LOG.find(l => conv.msg && l.key === conv.msg.key); if (l && l.kind !== "hola") { l.answered = true; if (r.answer) l.answer = r.answer; gLog(); } }
    mete(a, { de: "p", t: r.text, ops: r.ops && ops(r.ops), ir: r.ir }); h.conv = { msg: r.conv.msg && { key: r.conv.msg.key, k: r.conv.msg.k, a, kind: r.conv.msg.kind, nivel: r.conv.msg.nivel || 0 }, step: r.conv.step, buttons: r.conv.buttons }; h.leido = Date.now(); const g = gChat();
    /* los globos salen de uno en uno, con el tiempo de leer el anterior */
    const L = partes(r.text); for (tapado = L.length - 1; tapado > 0; tapado--) { pintaM(a); await espera(Math.min(1500, 500 + L[L.length - 1 - tapado].length * 9)); }
    tapado = 0; wait = null; await g; menu(); pinta();
  }

  /* ---------- la página ---------- */
  const cuando = ts => { const d = new Date(ts), n = new Date(), y = new Date(Date.now() - 864e5); return d.toDateString() === n.toDateString() ? d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }) : d.toDateString() === y.toDateString() ? "Ayer" : d.toLocaleDateString("es-ES", { day: "numeric", month: "short" }); };
  const dia = ts => { const c = cuando(ts); return /^\d\d:/.test(c) ? "Hoy" : c; }, hora = ts => new Date(ts).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  const nombre = a => Z.NOMBRE[a], tema = a => P.PROFES[a];
  function lista(cur) {
    return `<section class="mj-c pf-l"><h2 class="tr-k">Tus cinco profesores</h2>${AREAS.map(a => { const h = hilo(a), u = h.m[h.m.length - 1], n = sinLeer(a); return `<a class="pf-r${a === cur ? " on" : ""}" href="#profesores/${a}" ${a === cur ? 'aria-current="true"' : ""}>${cara(a, 40)}<span><b>${nombre(a)}<em>${tema(a)}</em></b><small>${u ? (u.de === "yo" ? "Tú: " : "") + esc(u.t.replace(/\s+/g, " ").slice(0, 90)) : PRES[a]}</small></span><span class="pf-t"><time>${u ? cuando(u.ts) : ""}</time>${n ? `<i aria-label="${n} sin leer">${n}</i>` : ""}</span></a>`; }).join("")}</section>`;
  }
  const PRES = { mente: "Las prisas y saber parar", riesgo: "El tamaño y el stop", entrada: "Entrar cuando toca", salida: "Dejar correr y saber cortar", analisis: "Leer el gráfico" };
  /* la operación, con su resultado, para abrirla */
  const opera = t => `<a class="mj-tr" href="#op/${encodeURIComponent(t.id)}"><span>${esc(t.symbol || "Operación")}</span><small>${dia(Date.parse(t.open_time))} · ${hora(t.open_time)}</small><b>${t.r == null ? "" : (+t.r > .04 ? "+" : +t.r < -.04 ? "−" : "") + A.num(Math.abs(+t.r), 1).replace(/,0$/, "") + " R"}</b></a>`;
  const barra = ([k, b, n]) => P.T[k] ? `<div class="mj-bar pf-n"><div><span>${esc(P.T[k].oc.charAt(0).toUpperCase() + P.T[k].oc.slice(1))}</span><b>${b} de ${n}</b></div><i><u style="width:${Math.max(3, b / Math.max(1, n) * 100).toFixed(1)}%"></u></i></div>` : "";
  function burbujas(a) {
    let d = ""; const h = hilo(a), por = id => (S.allTrades || []).find(t => t.id === id), ult = h.m.length - 1, puntos = `<div class="pf-b pf-w" role="status" aria-label="${nombre(a)} está escribiendo"><i></i><i></i><i></i></div>`;
    return h.m.map((x, i) => {
      const dd = dia(x.ts), sep = dd !== d ? `<p class="pf-d">${dd}</p>` : ""; d = dd; const p = s => `<p>${esc(s).replace(/\n/g, "<br>")}</p>`;
      if (x.de === "yo") return `${sep}<div class="pf-u yo"><div class="pf-b">${p(x.t)}</div><time>${hora(x.ts)}</time></div>`;
      const T = partes(x.t), sale = i === ult && tapado ? T.slice(0, T.length - tapado) : T, fin = sale.length === T.length, L = (x.ops || []).map(por).filter(Boolean), nuevo = i === ult && wait === a;
      const pie = !fin ? puntos : (x.dato || L.length ? `<div class="pf-b pf-o">${x.dato ? barra(x.dato) : ""}${L.map(opera).join("")}</div>` : "") + (x.ir ? `<a class="mj-b" href="#profesores/${x.ir}">Ir al chat de ${nombre(x.ir)}</a>` : "");
      /* la pregunta, si la hay, va la última: justo encima de los botones */
      const q = fin && pie && T.length > 1 && /\?$/.test(T[T.length - 1]) ? sale.pop() : null;
      return `${sep}<div class="pf-u p">${cara(a, 34)}<div>${sale.map((s, j) => `<div class="pf-b${nuevo && j === sale.length - 1 ? " nv" : ""}">${p(s)}</div>`).join("")}${pie}${q ? `<div class="pf-b">${p(q)}</div>` : ""}${fin ? `<time>${hora(x.ts)}</time>` : ""}</div></div>`; }).join("") + (wait === a && !tapado && h.m[ult] && h.m[ult].de === "yo" ? `<div class="pf-u p">${cara(a, 34)}<div>${puntos}</div></div>` : "");
  }
  function pintaM(a) { const box = document.getElementById("pfM"), c = document.querySelector(".pf-c"); if (!here() || !box || !c || c.dataset.a !== a) return; box.innerHTML = burbujas(a); baja(box); }
  /* abajo del todo; si el último mensaje no cabe entero, desde su principio */
  function baja(box) { const u = [...box.querySelectorAll(".pf-u")].pop(); box.scrollTop = box.scrollHeight; if (u && !wait) box.scrollTop = Math.min(box.scrollTop, u.offsetTop - box.offsetTop - 14); }
  function chat(a) {
    const h = hilo(a), B = wait ? [] : h.conv && h.conv.buttons && h.conv.buttons.length ? h.conv.buttons : P.preguntas(a);
    return `<section class="mj-c pf-c" data-a="${a}" aria-label="Chat con ${nombre(a)}"><header class="pf-h"><a class="mj-back" href="#profesores" aria-label="Volver a tus profesores">${I('<path d="M15 5l-7 7 7 7"/>')}</a>${cara(a, 44)}<div><h2>${nombre(a)}</h2><p class="mj-sm">${tema(a)} · ${PRES[a]}</p></div></header>
      <div class="pf-m" id="pfM" tabindex="0" role="log" aria-label="Mensajes">${burbujas(a)}</div>
      <footer class="pf-f"><div class="pf-a">${B.map(b => btn(esc(b), `data-pfb="${esc(b)}"`)).join("")}</div><form class="mj-own" id="pfF"><input class="input" id="pfI" maxlength="500" autocomplete="off" value="${esc(draft[a] || "")}" placeholder="Escribe a ${nombre(a)}" aria-label="Escribe a ${nombre(a)}"><button type="submit" class="mj-b pri">Enviar</button></form></footer></section>`;
  }
  const ajustes = () => `<details class="mj-c pf-j"><summary>Ajustes</summary><p class="mj-p">Te escriben como mucho una vez al día, nunca mientras operas y solo entre estas horas.</p><div class="pf-hs"><label>De <input class="input" type="time" id="pfDe" value="${esc(C.from || P.CFG.from)}"></label><label>a <input class="input" type="time" id="pfA" value="${esc(C.to || P.CFG.to)}"></label></div><p class="mj-sm">Son un programa de Tickora, no personas. Hablan con tus datos y con textos escritos por nosotros, y no dan consejos de inversión.</p><div class="mj-acts">${btn("Que no me escriban más", "data-pfoff")}</div></details>`;
  function alta() {
    return `<section class="mj-hero tr-ms"><div class="mj-two"><div><span class="tr-k hl">Cinco profesores para ti</span><h2>Te escriben cuando ven algo que te ayuda</h2><p class="mj-p">Miran tus operaciones una a una. Cuando algo se repite, te lo cuentan, te preguntan qué pasó y buscáis juntos cómo arreglarlo.</p><p class="mj-p">Son un programa de Tickora, no personas. No te dirán qué comprar ni qué vender.</p></div>
      <div class="pf-q">${AREAS.map(a => `<div>${cara(a, 44)}<span><b>${nombre(a)}<em>${tema(a)}</em></b><small>${PRES[a]}</small></span></div>`).join("")}</div></div>
      <div class="mj-acts">${btn(LOG.length ? "Que vuelvan a escribirme" : "Conocerlos", "data-pfon", 1)}</div><p class="mj-sm">Como mucho un mensaje al día. Puedes pararlo cuando quieras.</p></section>`;
  }
  function view() {
    init(); if (state === "no") { setTimeout(() => { if (here()) location.replace("#mejorar"); }); return ""; } const a = sec(), head = `<div class="xhead"><div><h1>Tus profesores</h1><div class="small muted">Te hablan de tus operaciones, no de las de nadie más.</div></div></div>`;
    if (state === "mal") return `<div class="mj pf">${head}<div class="mj-c"><p class="mj-p">No he podido cargar tus conversaciones.</p><div class="mj-acts">${btn("Volver a intentarlo", "data-pfre", 1)}</div></div></div>`;
    if (state !== "si") return `<div class="mj pf">${head}<div class="muted">Cargando…</div></div>`;
    if (!C.on) return `<div class="mj pf">${head}${alta()}</div>`;
    const cur = a || nuevos()[0] || AREAS.filter(x => hilo(x).m.length).sort((x, y) => hilo(y).m.slice(-1)[0].ts - hilo(x).m.slice(-1)[0].ts)[0] || "mente";
    return `<div class="mj pf${a ? " en" : ""}">${head}<div class="pf-g"><div class="pf-s">${lista(cur)}${ajustes()}</div>${chat(cur)}</div></div>`;
  }
  /* se vuelve a pintar aunque estés escribiendo: lo escrito y el cursor se conservan */
  function pinta() { if (!here()) return; const i = document.getElementById("pfI"), f = i && document.activeElement === i; if (f) i.blur(); re(); if (f) { const n = document.getElementById("pfI"); if (n) { n.focus({ preventScroll: true }); n.setSelectionRange(n.value.length, n.value.length); } } }
  function bind() {
    const on = (q, f) => document.querySelectorAll(q).forEach(b => { b.onclick = () => f(b); }), box = document.getElementById("pfM"), c = document.querySelector(".pf-c");
    on("[data-pfon]", b => { b.disabled = true; activa(); }); on("[data-pfre]", () => { state = ""; init(); re(); });
    on("[data-pfoff]", async () => { C.on = false; if (!await gCfg()) C.on = true; menu(); re(); });
    ["pfDe", "pfA"].forEach(id => { const e = document.getElementById(id); if (e) e.onchange = async () => { if (!/^\d\d:\d\d$/.test(e.value)) return; C[id === "pfDe" ? "from" : "to"] = e.value; if (await gCfg()) toast("Horas guardadas"); }; });
    if (!box || !c) return; const a = c.dataset.a, i = document.getElementById("pfI");
    baja(box);
    on("[data-pfb]", b => envia(a, b.dataset.pfb)); i.oninput = () => { draft[a] = i.value; };
    document.getElementById("pfF").onsubmit = e => { e.preventDefault(); envia(a, i.value); };
    if (c.offsetParent && !hilo(a).m.length) { saluda(a).then(() => { if (hilo(a).m.length) pinta(); }); return; }
    if (sinLeer(a) && c.offsetParent) { hilo(a).leido = Date.now(); gChat(); menu(); document.querySelectorAll('.pf-r[href="#profesores/' + a + '"] .pf-t i').forEach(x => x.remove()); rotulo(); }
  }
  /* el número de la pestaña, sin volver a pintar la página */
  function rotulo() { const it = (NAV_APPS.find(x => x[0] === "resultados") || [0, 0, []])[2].find(x => x[0] === "profesores"); if (it) document.querySelectorAll('.pgtabs a[href="#profesores"]').forEach(e => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (/^Tus profesores/.test(n.data.trim())) n.data = it[1]; }); }
  V.profesores = { view, bind };

  /* tarjeta en «Mi día» cuando alguno ha escrito y no lo has leído */
  window.tkProfesHoy = () => { init(); const N = nuevos(); if (!N.length) return ""; const a = N.sort((x, y) => hilo(y).m.slice(-1)[0].ts - hilo(x).m.slice(-1)[0].ts)[0], u = hilo(a).m.filter(x => x.de === "p").pop();
    return `<section class="mj-c mj-hoy hw-c"><span class="tr-k hl">${nombre(a)} te ha escrito · ${tema(a)}</span><h2>${esc(partes(u.t)[0].split("\n").pop())}</h2><div class="mj-acts"><a class="mj-b pri" href="#profesores/${a}">${N.length > 1 ? `Leerlo, y ${N.length - 1} más` : "Leerlo"}</a></div></section>`; };
  const t0 = setInterval(() => { if (S.user && S.loaded) { clearInterval(t0); init(); if (here()) re(); } }, 800);
})();
