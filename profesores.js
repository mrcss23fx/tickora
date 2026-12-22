/* Tickora · Tus profesores (22-dic-2026): el chat, dentro de la app (#profesores, y #profesores/mente para uno).
   En prueba: solo existe para quien tiene docs › profes › cfg.prueba. Para los demás no hay página, ni menú, ni se cargan los textos.
   Qué dicen lo decide profesores-motor.js y cómo lo dicen, profesores-voz.js. Aquí están la página, los datos que se les pasan y lo que se guarda:
     profes/cfg { prueba, on, from, to, aparte, pausa } · profes/log { sent: [...] } (la misma lista que lee el servidor)
     profes/chat { hilos: { mente: { m: [{ de: "p" | "yo", t, ts, ops }], conv, leido } } }
   Escriben mientras Tickora está abierta, con las cuentas de verdad (nunca con la práctica). Sin IA. */
(function () {
  "use strict";
  const A = window.TKAPP, V = window.TK_VIEWS, X2 = window.TK_X2, X3 = window.TK_X3, MJ = window.tkMejorarApi;
  if (!A || !V || !X2 || !X3 || !MJ) return;
  const { S, sb, esc, toast, NAV_APPS } = A, BASE = document.currentScript ? document.currentScript.src : "profesores.js", VER = "1", AREAS = ["mente", "riesgo", "entrada", "salida", "analisis"];
  const re = () => { S.lastView = null; A.render(); };
  const I = (d, s) => `<svg viewBox="0 0 24 24" width="${s || 18}" height="${s || 18}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const btn = (t, d, pri) => `<button type="button" class="mj-b${pri ? " pri" : ""}" ${d}>${t}</button>`;
  const icon = a => MJ.areas.find(x => x[0] === a)[2], here = () => window.tkRoute().view === "profesores", sec = () => { const s = window.tkRoute().sec; return AREAS.includes(s) ? s : null; };
  let P = null, Z = null, C = null, LOG = null, H = null, state = "", busy = null, draft = {}, wait = null; // state: "" sin mirar · "no" no está en la prueba · "si" · "mal" no se pudo cargar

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
        menu(); pinta(); setTimeout(mira, 1500);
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
  function mete(a, x) { const h = hilo(a); h.m = h.m.concat([Object.assign({ ts: Date.now() }, x)]).slice(-150); }
  function anota(m) { LOG.push({ key: m.key, k: m.k, a: m.a, kind: m.kind, ts: m.ts, answered: false }); mete(m.a, { de: "p", t: m.text, ts: m.ts, ops: ops(m.trades) }); hilo(m.a).conv = { msg: { key: m.key, k: m.k, a: m.a, kind: m.kind, nivel: m.nivel || 0 }, buttons: m.buttons }; }

  /* ---------- ¿alguno tiene algo que decir? ---------- */
  let mirando = false;
  async function mira() {
    if (state !== "si" || !C.on || mirando || document.hidden || wait || !MJ.data()) return; mirando = true;
    try {
      let m = P.decide(ctx()).msg; if (!m) return;
      lee(await docs()); m = C.on ? P.decide(ctx()).msg : null; if (!m) return; // por si ya escribió en otra pestaña o en el móvil
      anota(m); if (!await gLog()) return; await gChat(); menu(); if (here()) pinta(); else { toast(`${m.nombre} te ha escrito`); if (["inicio", "hoy"].includes(window.tkRoute().view)) A.render(); }
    } catch (e) { /* sin conexión: se vuelve a mirar en el siguiente turno */ } finally { mirando = false; }
  }
  setInterval(mira, 3 * 6e4); document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(mira, 1500); });

  /* ---------- activar: todos se presentan, cada uno en su chat ---------- */
  async function activa() {
    C.on = true; if (!await gCfg()) { C.on = false; return; } const c = ctx(), t0 = Date.now();
    AREAS.forEach((a, i) => { if (!P.conoce(a, c)) anota(Object.assign(P.hola(a, c), { ts: t0 + i })); }); await gLog(); await gChat(); menu(); re(); window.scrollTo({ top: 0 });
  }

  /* ---------- contestar ---------- */
  async function envia(a, txt) {
    txt = String(txt || "").trim().slice(0, 500); if (!txt || wait) return; const h = hilo(a), conv = h.conv || { msg: P.hola(a, ctx()) };
    mete(a, { de: "yo", t: txt }); draft[a] = ""; h.leido = Date.now(); wait = a; pinta(); await new Promise(r => setTimeout(r, 600));
    let r = P.reply(conv, txt, ctx()), ok = true; const x = r.action || {};
    if (x.do === "regla") ok = await MJ.regla(x.k, x.txt, x.min); else if (x.do === "superada") ok = await MJ.superada(x.k);
    else if (x.do === "aparte") { C.aparte = Object.assign({}, C.aparte, { [x.k]: x.until }); ok = await gCfg(); }
    else if (x.do === "baja") { C.on = false; ok = await gCfg(); if (!ok) C.on = true; }
    else if (x.do === "silencio") { C.pausa = Date.now() + 7 * 864e5; ok = await gCfg(); }
    if (!ok && x.do !== "silencio") r = { text: "No he podido guardarlo. Mira tu conexión y dímelo otra vez.", conv: { msg: conv.msg, step: conv.step, buttons: conv.buttons } };
    else { const l = LOG.find(l => conv.msg && l.key === conv.msg.key); if (l && l.kind !== "hola") { l.answered = true; if (r.answer) l.answer = r.answer; gLog(); } }
    mete(a, { de: "p", t: r.text }); h.conv = { msg: r.conv.msg && { key: r.conv.msg.key, k: r.conv.msg.k, a, kind: r.conv.msg.kind, nivel: r.conv.msg.nivel || 0 }, step: r.conv.step, buttons: r.conv.buttons }; h.leido = Date.now(); wait = null; await gChat(); menu(); pinta();
  }

  /* ---------- la página ---------- */
  const cuando = ts => { const d = new Date(ts), n = new Date(), y = new Date(Date.now() - 864e5); return d.toDateString() === n.toDateString() ? d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }) : d.toDateString() === y.toDateString() ? "Ayer" : d.toLocaleDateString("es-ES", { day: "numeric", month: "short" }); };
  const dia = ts => { const c = cuando(ts); return /^\d\d:/.test(c) ? "Hoy" : c; }, hora = ts => new Date(ts).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  const nombre = a => Z.NOMBRE[a], tema = a => P.PROFES[a];
  function lista(cur) {
    return `<section class="mj-c pf-l"><h2 class="tr-k">Tus cinco profesores</h2>${AREAS.map(a => { const h = hilo(a), u = h.m[h.m.length - 1], n = sinLeer(a); return `<a class="pf-r${a === cur ? " on" : ""}" href="#profesores/${a}" ${a === cur ? 'aria-current="true"' : ""}><span class="mj-ic">${I(icon(a))}</span><span><b>${nombre(a)}<em>${tema(a)}</em></b><small>${u ? (u.de === "yo" ? "Tú: " : "") + esc(u.t.replace(/\s+/g, " ").slice(0, 90)) : "Aún no habéis hablado"}</small></span><span class="pf-t"><time>${u ? cuando(u.ts) : ""}</time>${n ? `<i aria-label="${n} sin leer">${n}</i>` : ""}</span></a>`; }).join("")}</section>`;
  }
  function burbujas(a) {
    let d = ""; const h = hilo(a), por = id => (S.allTrades || []).find(t => t.id === id);
    return h.m.map(x => { const dd = dia(x.ts), sep = dd !== d ? `<p class="pf-d">${dd}</p>` : ""; d = dd;
      const L = (x.ops || []).map(por).filter(Boolean);
      return `${sep}<div class="pf-b ${x.de}">${esc(x.t).split("\n\n").map(p => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("")}${L.length ? `<div class="pf-o">${L.map(t => `<a class="mj-tag" href="#op/${encodeURIComponent(t.id)}">Ver ${esc(t.symbol || "la operación")} de las ${hora(t.open_time)}</a>`).join("")}</div>` : ""}<time>${hora(x.ts)}</time></div>`; }).join("") + (wait === a ? `<div class="pf-b p pf-w" role="status"><p>${nombre(a)} está mirando tus operaciones…</p></div>` : "");
  }
  function chat(a) {
    const h = hilo(a), B = wait ? [] : h.conv && h.conv.buttons && h.conv.buttons.length ? h.conv.buttons : P.PREGUNTAS, preg = B === P.PREGUNTAS;
    return `<section class="mj-c pf-c" aria-label="Chat con ${nombre(a)}"><header class="pf-h"><a class="mj-back" href="#profesores" aria-label="Volver a tus profesores">${I('<path d="M15 5l-7 7 7 7"/>')}</a><span class="mj-ic">${I(icon(a), 20)}</span><div><h2>${nombre(a)}</h2><p class="mj-sm">${tema(a)} · ${P.T && Z.HOLA[a].de.startsWith("tu profesora") ? "tu profesora" : "tu profesor"}</p></div></header>
      <div class="pf-m" id="pfM" tabindex="0" role="log" aria-label="Mensajes">${burbujas(a)}</div>
      <footer class="pf-f"><div class="pf-a"${preg ? ' data-preg=""' : ""}>${B.map(b => btn(esc(b), `data-pfb="${esc(b)}"`)).join("")}</div><form class="mj-own" id="pfF"><input class="input" id="pfI" maxlength="500" autocomplete="off" value="${esc(draft[a] || "")}" placeholder="Escribe a ${nombre(a)}" aria-label="Escribe a ${nombre(a)}"><button type="submit" class="mj-b pri">Enviar</button></form></footer></section>`;
  }
  const ajustes = () => `<details class="mj-c pf-j"><summary>Ajustes</summary><p class="mj-p">Te escriben como mucho una vez al día, nunca mientras operas y solo entre estas horas.</p><div class="pf-hs"><label>De <input class="input" type="time" id="pfDe" value="${esc(C.from || P.CFG.from)}"></label><label>a <input class="input" type="time" id="pfA" value="${esc(C.to || P.CFG.to)}"></label></div><p class="mj-sm">Son un programa de Tickora, no personas. Hablan con tus datos y con textos escritos por nosotros, y no dan consejos de inversión.</p><div class="mj-acts">${btn("Que no me escriban más", "data-pfoff")}</div></details>`;
  function alta() {
    return `<section class="mj-hero tr-ms"><div class="mj-two"><div><span class="tr-k hl">Cinco profesores para ti</span><h2>Te escriben cuando ven algo que te ayuda</h2><p class="mj-p">Miran tus operaciones una a una. Cuando algo se repite, te lo cuentan, te preguntan qué pasó y buscáis juntos cómo arreglarlo.</p><p class="mj-p">Son un programa de Tickora, no personas. No te dirán qué comprar ni qué vender.</p></div>
      <div class="pf-q">${AREAS.map(a => `<div><span class="mj-ic">${I(icon(a))}</span><span><b>${nombre(a)}<em>${tema(a)}</em></b></span></div>`).join("")}</div></div>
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
    if (!box || !c) return; const a = AREAS.find(x => c.getAttribute("aria-label") === "Chat con " + nombre(x)), i = document.getElementById("pfI");
    /* abajo del todo; si el último mensaje no cabe entero, desde su principio */
    const u = [...box.querySelectorAll(".pf-b")].pop(); box.scrollTop = box.scrollHeight; if (u && !wait) box.scrollTop = Math.min(box.scrollTop, u.offsetTop - box.offsetTop - 14);
    on("[data-pfb]", b => envia(a, b.dataset.pfb)); i.oninput = () => { draft[a] = i.value; };
    document.getElementById("pfF").onsubmit = e => { e.preventDefault(); envia(a, i.value); };
    if (sinLeer(a) && c.offsetParent) { hilo(a).leido = Date.now(); gChat(); menu(); document.querySelectorAll('.pf-r[href="#profesores/' + a + '"] .pf-t i').forEach(x => x.remove()); rotulo(); }
  }
  /* el número de la pestaña, sin volver a pintar la página */
  function rotulo() { const it = (NAV_APPS.find(x => x[0] === "resultados") || [0, 0, []])[2].find(x => x[0] === "profesores"); if (it) document.querySelectorAll('.pgtabs a[href="#profesores"]').forEach(e => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (/^Tus profesores/.test(n.data.trim())) n.data = it[1]; }); }
  V.profesores = { view, bind };

  /* tarjeta en «Hoy» cuando alguno ha escrito y no lo has leído */
  window.tkProfesHoy = () => { init(); const N = nuevos(); if (!N.length) return ""; const a = N.sort((x, y) => hilo(y).m.slice(-1)[0].ts - hilo(x).m.slice(-1)[0].ts)[0], u = hilo(a).m.filter(x => x.de === "p").pop();
    return `<section class="mj-c mj-hoy hw-c"><span class="tr-k hl">${nombre(a)} te ha escrito · ${tema(a)}</span><h2>${esc(u.t.split("\n\n")[0])}</h2><div class="mj-acts"><a class="mj-b pri" href="#profesores/${a}">${N.length > 1 ? `Leerlo, y ${N.length - 1} más` : "Leerlo"}</a></div></section>`; };
  const espera = setInterval(() => { if (S.user && S.loaded) { clearInterval(espera); init(); if (here()) re(); } }, 800);
})();
