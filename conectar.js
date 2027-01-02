/* Tickora · Conectar MetaTrader (31-dic-2026): una página, un paso cada vez, y siempre a la vista si está conectado o no.
   No hay que adivinar nada: desde el paso de ponerlo en el gráfico, la página pregunta sola cada 4 segundos si ha llegado la señal.
   EX5: ponlo en true cuando mt5/Tickora.ex5 esté en el repositorio; entonces desaparece el paso de «Compilar». */
(function (G) {
  "use strict";
  const LIVE = 15 * 60e3, EX5 = false;
  /* ---------- las cuentas (sin página: tests/conectar.test.js) ---------- */
  const isLive = (b, now) => !!(b && b.last_seen && now - new Date(b.last_seen) < LIVE);
  /* cómo está: «on» llega señal, «off» llegó alguna vez, «wait» vinculada y sin estrenar, «none» nada */
  const state = (L, now) => { L = L || []; return L.some(b => isLive(b, now)) ? "on" : L.some(b => b.last_seen) ? "off" : L.length ? "wait" : "none"; };
  /* la que acaba de conectarse: con señal ahora y que al empezar no la tenía */
  const fresh = (L, had, now) => (L || []).find(b => isLive(b, now) && !(had || []).includes(b.key_hash)) || null;
  G.TkConectar = { isLive, state, fresh, LIVE };
  if (typeof window === "undefined") return;

  /* ---------- la página ---------- */
  const A = window.TKAPP, V = window.TK_VIEWS; if (!A || !V) return;
  const { S, sb, esc, toast, SVG, refreshBridges } = A, re = () => { S.lastView = null; A.render(); };
  const URL_OK = String(window.SUPA_URL || "").replace(/\/$/, ""), WEB = location.protocol === "https:" ? location.origin + location.pathname.replace(/[^/]*$/, "") : "https://mrcss23fx.github.io/tickora/"; // la dirección en la que estás
  const PROG = "Tickora"; // fijo: así se llama el programa dentro de MetaTrader (mt5/Tickora.mq5), aunque la web cambie de nombre
  const APP = "Tickstride", ANTES = APP === PROG ? "" : ` Allí lo verás con nuestro nombre de antes, ${PROG}.`;
  const UA = navigator.userAgent, PHONE = /iPhone|iPad|Android/.test(UA) || matchMedia("(max-width:760px) and (pointer:coarse)").matches || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const load = () => { try { return JSON.parse(localStorage.getItem("tk-cx") || "{}") || {}; } catch (e) { return {}; } };
  const C = () => S.cx || (S.cx = Object.assign({ os: PHONE ? "" : /Mac/.test(UA) ? "mac" : "win", step: 0 }, load(), { had: null, ok: null, wait: 0, add: false }));
  const save = () => { try { localStorage.setItem("tk-cx", JSON.stringify({ os: C().os, step: C().step })); } catch (e) { /* nada */ } };
  const ago = t => { const s = Math.max(0, (Date.now() - new Date(t)) / 1e3); return s < 90 ? "hace un momento" : s < 5400 ? `hace ${Math.round(s / 60)} minutos` : s < 129600 ? `hace ${Math.round(s / 3600)} horas` : `hace ${Math.round(s / 86400)} días`; };
  const who = b => { const i = (b && b.last_info) || {}; return i.account ? `Cuenta ${esc(i.account)}${i.broker ? ` · ${esc(i.broker)}` : ""}` : "Cuenta nueva"; };

  /* dibujos sencillos de MetaTrader: dónde hay que mirar */
  const win = (t, b, l) => `<figure class="cx-w" role="img" aria-label="${l}"><div class="cx-wt"><i></i><i></i><i></i><span>${t}</span></div>${b}</figure>`;
  const menu = on => `<div class="cx-m">${["Archivo", "Ver", "Insertar", "Gráficos", "Herramientas", "Ventana"].map(x => `<span${x === on ? ' class="on"' : ""}>${x}</span>`).join("")}</div>`;
  const PIC = {
    menu: () => win("MetaTrader 5", menu("Herramientas") + `<div class="cx-bars">${[30, 46, 38, 60, 52, 72, 58, 80, 66, 88].map(h => `<i style="height:${h}%"></i>`).join("")}</div>`, "La ventana de MetaTrader, con el menú Herramientas arriba, dentro de la propia ventana"),
    opts: () => win("Opciones", `<div class="cx-m"><span>Servidor</span><span>Gráficos</span><span class="on">Asesores expertos</span></div><div class="cx-o"><p><b class="cx-ck">${SVG('<path d="M4.5 10.5l3.5 3.5 7.5-8"/>', 12, 2.6)}</b>Permitir WebRequest para las URL de la lista</p><p class="cx-url">${esc(URL_OK)}</p></div>`, "La ventana Opciones, pestaña Asesores expertos, con Permitir WebRequest marcado y la dirección en la lista"),
    comp: () => win("MetaEditor", `<div class="cx-m"><span class="on">Compilar</span></div><div class="cx-t"><p>Experts</p><p class="in on">Tickora.mq5</p></div>`, "MetaEditor con el archivo Tickora.mq5 elegido y el botón Compilar"),
    nav: () => win("MetaTrader 5", `<div class="cx-n"><div class="cx-t"><small>Navegador</small><p>Cuentas</p><p>Indicadores</p><p>Asesores expertos</p><p class="in on">${PROG}</p></div><div class="cx-g"><span>${SVG('<path d="M4 10h12M12 6l4 4-4 4"/>', 22, 2)}</span><small>Suéltalo en el gráfico</small></div></div>`, "El Navegador de MetaTrader: el programa está dentro de Asesores expertos y se arrastra al gráfico"),
    code: () => win("Gráfico", `<div class="cx-code"><b>Código: 123 456</b></div>`, "El gráfico de MetaTrader con un código de seis cifras arriba a la izquierda")
  };
  const copy = (t, l) => `<div class="cx-copy"><code>${esc(t)}</code><button type="button" class="mj-b pri" data-cxcopy="${esc(t)}">${l || "Copiar"}</button></div>`;
  const help = L => `<div class="cx-h"><span class="tr-k">¿Te ha pasado algo de esto?</span>${L.map(([q, a]) => `<details><summary>${q}</summary><div>${a}</div></details>`).join("")}</div>`;
  const ol = L => `<ol class="cx-ol">${L.map(x => `<li>${x}</li>`).join("")}</ol>`;

  function steps(os) {
    const mac = os === "mac";
    return [
      { s: "MetaTrader", t: mac ? "¿Ves «Herramientas» dentro de MetaTrader?" : "Abre MetaTrader 5 y entra en tu cuenta", pic: "menu", yes: mac ? "Sí, lo veo" : "Ya está abierto",
        b: mac ? `<p class="mj-p">Abre MetaTrader 5 y mira arriba, <b>dentro de su ventana</b>. Si el menú no está, tienes la app de la App Store: es la misma del móvil y con ella no se puede conectar.</p>` : `<p class="mj-p">Tiene que ser el programa del ordenador, no la página web. Entra con tu cuenta de siempre.</p>`,
        h: (mac ? [["No lo veo: ¿cuál tengo que instalar?", ol([`Descarga la versión para Mac en la <a href="https://www.metatrader5.com/es/terminal/help/start_advanced/install_mac" target="_blank" rel="noopener">página oficial de MetaTrader</a>.`, "Ábrela y acepta todo lo que te pida instalar (Mono y Gecko): lo necesita para funcionar.", "Entra con el número, la contraseña y el servidor de tu cuenta. Tus operaciones siguen ahí."])],
          ["Pone que Safari no tiene permiso para abrirlo", ol(["No lo abras desde Safari: abre el Finder, entra en Descargas y haz doble clic en el archivo.", "Si el Mac lo sigue parando, abre Ajustes del Sistema → Privacidad y seguridad, baja del todo y pulsa «Abrir igualmente»."])]] : [["No lo tengo instalado", "Descárgalo desde la web de tu bróker y entra con el número, la contraseña y el servidor que te dieron."]])
          .concat([["Tengo MetaTrader 4", `De momento Tickstride solo se conecta sola con MetaTrader 5. Con el 4 puedes <a href="#historial">apuntar tus operaciones a mano</a>.`]]) },
      { s: "Instalar", t: "Pon el programa en MetaTrader", yes: "Pone «Listo»",
        b: `${ol([mac ? "Pulsa <b>⌘ + Espacio</b>, escribe <b>Terminal</b> y pulsa Intro." : "Pulsa la tecla <b>Windows</b>, escribe <b>PowerShell</b> y pulsa Intro.", "Copia esta línea, pégala ahí y pulsa Intro."])}${copy(mac ? `curl -fsSL ${WEB}mt5/instalar-mac.sh | bash` : `irm ${WEB}mt5/instalar-windows.ps1 | iex`)}<p class="mj-sm">Esa línea copia nuestro programa en su carpeta de MetaTrader.${ANTES} Al acabar tiene que poner «Listo».</p>`,
        h: [["Pone que no encuentra MetaTrader", mac ? "Abre MetaTrader una vez, ciérralo y vuelve a pegar la línea. Si sigue igual, tienes la app de la App Store: vuelve al paso 1." : "Abre MetaTrader una vez, ciérralo y vuelve a pegar la línea."], ["Prefiero no usar " + (mac ? "la Terminal" : "PowerShell"), ol([`<a href="mt5/Tickora.mq5" download>Descarga el programa</a>.`, "En MetaTrader, abre Archivo → Abrir carpeta de datos, y entra en MQL5 → Experts.", "Deja ahí el archivo."])]] },
      { s: "Permiso", t: "Dale permiso para hablar con Tickstride", pic: "opts", yes: "Hecho",
        b: `${ol(["En MetaTrader, abre <b>Herramientas → Opciones</b>.", "Entra en la pestaña <b>Asesores expertos</b>.", "Marca <b>Permitir WebRequest para las URL de la lista</b>.", "Haz doble clic en la lista, pega esta dirección, pulsa Intro y luego Aceptar."])}${copy(URL_OK)}`,
        h: [["¿Es seguro?", "Solo le das permiso para enviar a esa dirección, que es la de Tickstride. No ve tu contraseña de MetaTrader."]] },
      ...(EX5 ? [] : [{ s: "Preparar", t: "Prepara el programa", pic: "comp", yes: "Ya está compilado",
        b: ol([`En MetaTrader, pulsa <b>F4</b>${mac ? " (o <b>fn + F4</b>)" : ""}. Se abre otra ventana.`, "A la izquierda, abre la carpeta <b>Experts</b> y haz doble clic en <b>Tickora.mq5</b>.", "Pulsa <b>Compilar</b>, arriba. Abajo tiene que poner «0 errors»."]),
        h: [["No veo Tickora.mq5", "Cierra MetaTrader del todo, ábrelo otra vez y vuelve a pulsar F4. Si sigue sin estar, repite el paso 2."]] }]),
      { s: "Gráfico", t: "Ponlo en un gráfico", pic: "nav", yes: "Ya sale el código", poll: true,
        b: ol(["En MetaTrader, abre <b>Ver → Navegador</b>.", "Busca <b>Asesores expertos</b> y pulsa el + para abrirlo.", `Arrastra <b>${PROG}</b> hasta cualquier gráfico y pulsa Aceptar.`, "Pulsa el botón <b>Trading algorítmico</b>, arriba. Tiene que quedar en verde."]),
        h: [[`${PROG} no sale en la lista`, "Haz clic derecho en «Asesores expertos» → Actualizar." + (EX5 ? "" : " Si sigue sin salir, falta compilarlo: vuelve al paso anterior.")], ["No sale ningún código", "Mira el texto de arriba a la izquierda del gráfico. Si dice que falta permitir la dirección, repite el paso del permiso. Si dice que ya está vinculado, no hace falta código: esta página lo notará sola."]] },
      { s: "Código", t: "Escribe el código del gráfico", pic: "code", poll: true, code: true, b: `<form class="cx-f" id="cxForm"><input class="input mono" id="cxCode" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="123 456" aria-label="Código de 6 cifras"><button type="submit" class="mj-b pri">Conectar</button></form>`,
        h: [["Pone que no es válido", "El código cambia cada pocos minutos. Escribe el que sale ahora mismo en el gráfico."]] }
    ];
  }

  /* arriba, siempre: conectado o no */
  function banner() {
    const L = S.bridges || [], now = Date.now(), st = state(L, now), b = L.find(x => isLive(x, now)) || L[0];
    if (st === "on") return `<section class="tr-ms" aria-live="polite"><span class="tr-k cx-on"><i></i>Conectado</span><h2>MetaTrader está conectado.</h2><p class="tr-sub">${who(b)}. Última señal, ${ago(b.last_seen)}. Lo que operes en esta cuenta, también desde el móvil, se apunta solo mientras MetaTrader esté abierto en el ordenador.</p><div class="mj-acts cx-a"><a class="mj-b pri" href="#historial">Ver mis operaciones</a><button type="button" class="mj-b" data-cxadd>Conectar otra cuenta</button></div></section>`;
    if (st === "off") return `<section class="tr-ms free" aria-live="polite"><span class="tr-k">Sin señal</span><h2>MetaTrader no responde.</h2><p class="tr-sub">${who(b)}. Última señal, ${ago(b.last_seen)}. Casi siempre es una de estas tres cosas:</p>${ol(["MetaTrader está cerrado, o el ordenador apagado o dormido. Ábrelo.", "El programa ya no está en el gráfico. Vuelve a ponerlo.", "No hay internet en ese ordenador."])}<div class="mj-acts cx-a"><button type="button" class="mj-b pri" data-cxcheck>Comprobar otra vez</button><button type="button" class="mj-b" data-cxadd>Repetir la conexión</button></div></section>`;
    if (st === "wait") return `<section class="tr-ms free" aria-live="polite"><span class="tr-k">Esperando la primera señal</span><h2>Casi está.</h2><p class="tr-sub">El código es correcto. En cuanto MetaTrader mande su primera señal, aquí pondrá «Conectado».</p><div class="mj-acts cx-a"><button type="button" class="mj-b pri" data-cxcheck>Comprobar otra vez</button><button type="button" class="mj-b" data-cxadd>Repetir la conexión</button></div></section>`;
    return "";
  }
  const list = () => { const L = S.bridges || []; return L.length ? `<section class="mj-c cx-l"><h2>Tus cuentas de MetaTrader</h2>${L.map(b => { const on = isLive(b, Date.now()), i = b.last_info || {}; return `<div class="mj-f"><span><b>${who(b)}</b><small>${on ? "Conectada" : b.last_seen ? `Sin señal desde ${ago(b.last_seen)}` : "Esperando la primera señal"}${i.version ? ` · programa ${esc(i.version)}` : ""}</small></span><button type="button" class="mj-b" data-cxoff="${esc(b.key_hash)}">Desconectar</button></div>`; }).join("")}</section>` : ""; };

  const phone = () => `<section class="mj-c"><h2>Solo tengo MetaTrader en el móvil</h2><p class="mj-p">La app del móvil no deja añadir programas, así que no puede avisar a Tickstride por sí sola. Hay dos formas:</p>
      <div class="cx-two"><div><span class="tr-k hl">Se apunta solo</span><p class="mj-p">Conecta <b>la misma cuenta</b> una vez en un ordenador, tuyo o prestado. Desde entonces puedes operar con el móvil: cada vez que MetaTrader esté abierto en ese ordenador, Tickstride recoge también lo que hayas hecho desde el teléfono en los últimos días.</p><div class="mj-acts"><button type="button" class="mj-b" data-cxos="mac">Es un Mac</button><button type="button" class="mj-b" data-cxos="win">Es Windows</button></div></div>
      <div><span class="tr-k hl">Sin instalar nada</span><p class="mj-p">Saca el informe de tu cuenta desde un MetaTrader de ordenador (Historial → clic derecho → Informe → HTML) y súbelo. No se actualiza solo. El PDF que hace la app del móvil no sirve, porque no trae cada operación por separado.</p><div class="mj-acts"><button type="button" class="mj-b" data-cxup>Subir mi informe</button></div></div></div></section>`;

  function guide() {
    const c = C(), pick = `<div class="cx-os" role="group" aria-label="Dónde usas MetaTrader">${[["mac", "Mac"], ["win", "Windows"], ["phone", "Solo móvil"]].map(([k, l]) => `<button type="button" class="mj-b${c.os === k ? " pri" : ""}" aria-pressed="${c.os === k}" data-cxos="${k}">${l}</button>`).join("")}</div>`;
    if (!c.os) return `<section class="mj-c"><h2>¿Dónde usas MetaTrader?</h2>${pick}</section>`;
    if (c.os === "phone") return pick + phone();
    const L = steps(c.os), i = Math.min(Math.max(0, c.step), L.length - 1), s = L[i];
    const wait = c.wait ? `<div class="cx-wait" role="status"><i></i><span><b>Código correcto. Esperando la señal de MetaTrader…</b><small>${Date.now() - c.wait > 45e3 ? "Está tardando. Mira que MetaTrader siga abierto y que el programa siga en el gráfico." : "Suele tardar unos segundos. No cierres MetaTrader."}</small></span></div>` : "";
    return `${pick}${PHONE ? `<p class="mj-c cx-tip">Estos pasos se hacen en el ordenador. Lo más cómodo es abrir allí ${esc(WEB.replace(/^https:\/\/|\/$/g, ""))} con esta misma cuenta de Tickstride.</p>` : ""}
      <section class="mj-c cx-s"><div class="cx-p" aria-label="Paso ${i + 1} de ${L.length}">${L.map((x, j) => `<button type="button" data-cxgo="${j}" class="${j < i ? "ok" : j === i ? "now" : ""}"${j === i ? ' aria-current="step"' : ""}><i></i><span>${x.s}</span></button>`).join("")}</div>
      <div class="cx-b${s.pic ? "" : " one"}"><div class="cx-tx"><span class="tr-k hl">Paso ${i + 1} de ${L.length}</span><h2>${s.t}</h2>${wait || s.b}<div class="mj-acts cx-a">${s.yes ? `<button type="button" class="mj-b pri" data-cxgo="${i + 1}">${s.yes}</button>` : ""}${i ? `<button type="button" class="mj-b" data-cxgo="${i - 1}">Atrás</button>` : ""}</div></div>${s.pic ? PIC[s.pic]() : ""}</div>${help(s.h)}</section>`;
  }
  function view() {
    const c = C(), st = state(S.bridges, Date.now()), show = st === "none" || c.add;
    const ok = c.ok && (S.bridges || []).find(b => b.key_hash === c.ok);
    return `<div class="mj cx"><div class="xhead"><div><h1>Conectar MetaTrader</h1><div class="small muted">Para que tus operaciones se apunten solas</div></div>${c.add && st !== "none" ? `<button type="button" class="btn2" data-cxend>Cerrar la guía</button>` : ""}</div>
      ${ok || !show ? banner() : `<p class="mj-c cx-tip" role="status"><i></i>${st === "none" ? "Aún no está conectado. Solo hay que hacerlo una vez." : "Vas a conectar una cuenta más. En MetaTrader, entra primero en ella."}</p>`}${show && !ok ? guide() : ""}${list()}</div>`;
  }

  /* pregunta sola si ya ha llegado la señal */
  let timer = 0, busy = false, last = "";
  const sig = () => state(S.bridges, Date.now()) + "|" + (S.bridges || []).map(b => b.key_hash + (isLive(b, Date.now()) ? 1 : 0)).join();
  async function check(say) {
    if (busy) return; busy = true; const c = C();
    try { await refreshBridges(); } catch (e) { /* se prueba en la siguiente vuelta */ }
    busy = false; if (!window.tkOn("conectar")) return;
    const n = c.had && fresh(S.bridges, c.had, Date.now());
    if (n) { Object.assign(c, { ok: n.key_hash, add: false, wait: 0, step: 0, had: null }); save(); re(); toast("¡Conectado!"); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    const late = c.wait && Date.now() - c.wait > 45e3 && !c.late; if (late) c.late = true;
    if (say) { re(); toast(state(S.bridges, Date.now()) === "on" ? "Conectado" : "Todavía no llega señal"); } else if ((sig() !== last && !document.getElementById("cxCode")) || late) re();
  }
  function bind() {
    const c = C(), R = document.querySelector(".cx"); if (!R) return; last = sig();
    const on = (q, f) => R.querySelectorAll(q).forEach(b => b.onclick = () => f(b));
    if (!c.had) c.had = (S.bridges || []).filter(b => isLive(b, Date.now())).map(b => b.key_hash);
    clearInterval(timer);
    const st = state(S.bridges, Date.now()), guiding = (st === "none" || c.add) && !c.ok, s = guiding && c.os && c.os !== "phone" ? steps(c.os)[Math.min(c.step, 9)] : null;
    if (c.wait || (s && s.poll) || (!guiding && st !== "on")) timer = setInterval(() => { if (!window.tkOn("conectar")) return clearInterval(timer); if (!document.hidden) check(); }, 4000);
    on("[data-cxos]", b => { c.os = b.dataset.cxos; c.step = 0; c.wait = 0; save(); re(); });
    on("[data-cxgo]", b => { c.step = +b.dataset.cxgo; c.wait = 0; save(); re(); const g = document.querySelector(".cx-s"); if (g && g.getBoundingClientRect().top < 0) g.scrollIntoView({ block: "start" }); });
    on("[data-cxcopy]", async b => { try { await navigator.clipboard.writeText(b.dataset.cxcopy); toast("Copiado"); } catch (e) { const r = document.createRange(); r.selectNodeContents(b.previousElementSibling); getSelection().removeAllRanges(); getSelection().addRange(r); toast("Selecciónalo y cópialo"); } });
    on("[data-cxadd]", () => { Object.assign(c, { add: true, ok: null, step: 0, wait: 0, had: null }); save(); re(); });
    on("[data-cxend]", () => { c.add = false; c.wait = 0; re(); });
    on("[data-cxcheck]", () => check(true));
    on("[data-cxup]", () => { S.onb = { step: "drop" }; location.hash = "#bienvenida"; });
    on("[data-cxoff]", async b => {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "¿Seguro? Pulsa otra vez"; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = "Desconectar"; } }, 4000); return; }
      const { error } = await sb.from("bridge_keys").delete().eq("key_hash", b.dataset.cxoff); if (error) { toast("No se pudo desconectar"); return; }
      c.ok = null; await refreshBridges(); re(); toast("Cuenta desconectada");
    });
    const f = document.getElementById("cxForm"); if (f) f.onsubmit = async e => {
      e.preventDefault(); const code = document.getElementById("cxCode").value.replace(/\D/g, "");
      if (code.length !== 6) { toast("El código tiene 6 cifras"); return; }
      const { data, error } = await sb.rpc("bridge_pair_claim", { p_code: code });
      if (error) { toast(error.message); return; }
      if (!data) { toast("Ese código no vale o ha caducado. Escribe el que sale ahora en el gráfico."); return; }
      c.wait = Date.now(); c.late = false; re(); check();
    };
  }
  V.conectar = { view, bind };
  /* la tarjeta de Ajustes: solo cómo está y el botón */
  window.tkConnCard = () => { const L = S.bridges || [], st = state(L, Date.now()), b = L.find(x => isLive(x, Date.now())) || L[0]; return `<p class="mj-sm">${st === "on" ? `<b>Conectado.</b> ${who(b)}, última señal ${ago(b.last_seen)}.` : st === "off" ? `<b>Sin señal.</b> ${who(b)}, última señal ${ago(b.last_seen)}.` : st === "wait" ? "<b>Esperando la primera señal.</b>" : "Aún no está conectado. Conéctalo y tus operaciones se apuntarán solas."}</p><a class="btn${st === "none" ? "" : "2"}" href="#conectar" style="align-self:flex-start;text-decoration:none">${st === "none" ? "Conectar MetaTrader" : "Ver la conexión"}</a>`; };
  if (S.loaded && window.tkOn && window.tkOn("conectar")) re();
})(typeof window === "undefined" ? globalThis : window);
if (typeof module !== "undefined") module.exports = globalThis.TkConectar;
