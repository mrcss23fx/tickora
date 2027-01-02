/* Tickora · instalar como aplicación (24-dic-2026): en el móvil y en el ordenador, con su icono y su propia ventana.
   Tarjeta en Ajustes, invitación (una sola vez) en el móvil y pantalla propia cuando no hay internet (sin-conexion.html, la sirve sw.js). */
(function () {
  "use strict";
  const A = window.TKAPP, V = window.TK_VIEWS; if (!A) return;
  const { S, SVG, toast, lsGet, lsSet } = A;
  const UA = navigator.userAgent;
  const iPad = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  const IOS = /iPhone|iPad|iPod/.test(UA) || iPad;
  const ANDROID = /Android/.test(UA);
  const MACSAFARI = !IOS && /Macintosh/.test(UA) && /Safari\//.test(UA) && !/Chrome|Chromium|Edg|OPR|Firefox/.test(UA);
  const installed = () => navigator.standalone === true || ["standalone", "minimal-ui", "window-controls-overlay"].some(m => matchMedia(`(display-mode: ${m})`).matches);
  let ask = null; // el permiso del navegador para enseñar su ventana de instalar

  if ("serviceWorker" in navigator && window.isSecureContext) navigator.serviceWorker.register("sw.js", { scope: "./" }).catch(() => { /* sin pantalla propia sin conexión; lo demás funciona igual */ });

  const SHARE = SVG('<path d="M10 12.5V3M6.8 5.8L10 2.7l3.2 3.1"/><path d="M6.5 8.5H5a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 5 17.5h10a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 15 8.5h-1.5"/>', 16);
  const steps = () => IOS
    ? [`Toca <b>Compartir</b> <span class="ap-sh">${SHARE}</span> en el navegador.`, "Baja y elige <b>Añadir a pantalla de inicio</b>.", "Toca <b>Añadir</b>. La primera vez tendrás que iniciar sesión otra vez."]
    : MACSAFARI ? ["Arriba, en el menú de Safari, abre <b>Archivo</b>.", "Elige <b>Añadir al Dock</b> y pulsa <b>Añadir</b>."]
    : ANDROID ? ["Abre el menú del navegador (los tres puntos).", "Toca <b>Instalar aplicación</b> o <b>Añadir a pantalla de inicio</b>."]
    : ["Abre Tickstride en <b>Chrome</b> o <b>Edge</b>.", "Pulsa el icono de instalar que sale a la derecha de la dirección."];
  const list = () => `<ol class="ap-st">${steps().map(x => `<li><span>${x}</span></li>`).join("")}</ol>`;
  const body = () => installed()
    ? `<div class="small muted">Ya estás usando Tickstride como aplicación en este dispositivo.</div>`
    : `<div class="small muted">Se abre desde su icono, a pantalla completa y sin la barra del navegador. Es la misma Tickstride, con tus mismos datos, y se actualiza sola.</div>${ask ? `<button type="button" class="btn" data-apinst style="justify-self:start;align-self:flex-start">Instalar Tickstride</button>` : list()}`;
  const card = () => `<div class="card stack" style="gap:12px" id="instalar"><h2>Tickstride como aplicación</h2>${body()}</div>`;
  const repaint = () => { const c = document.getElementById("instalar"); if (c) c.outerHTML = card(); };

  async function install() {
    if (!ask) { location.hash = "#ajustes"; setTimeout(() => { const c = document.getElementById("instalar"); if (c) c.scrollIntoView({ behavior: "smooth", block: "center" }); }, 300); return; }
    const p = ask; ask = null; // el navegador solo deja usarlo una vez
    try { await p.prompt(); await p.userChoice; } catch (e) { /* cerrada */ }
    repaint();
  }
  const close = () => { const b = document.querySelector(".ap-inv"); if (b) b.remove(); };
  document.addEventListener("click", e => {
    if (e.target.closest("[data-apinst]")) { close(); lsSet("tk-apinv", 1); install(); }
    else if (e.target.closest("[data-apno]")) { close(); lsSet("tk-apinv", 1); }
  });
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e; repaint(); });
  window.addEventListener("appinstalled", () => { ask = null; close(); repaint(); toast("Tickstride ya está instalada"); });

  const V0 = V && V.ajustes;
  if (V) V.ajustes = {
    view(r) { const h = V0 && V0.view ? V0.view(r) : "", k = h.indexOf("<h2>Permisos</h2>"), i = k < 0 ? -1 : h.lastIndexOf('<div class="card', k); return i < 0 ? h + card() : h.slice(0, i) + card() + h.slice(i); },
    bind(r) { if (V0 && V0.bind) V0.bind(r); }
  };

  /* invitación: solo en el móvil, en Inicio, con operaciones ya apuntadas (no a quien acaba de llegar) y una sola vez */
  function invite() {
    if (!(IOS || ANDROID) || installed() || lsGet("tk-apinv", 0) || document.querySelector(".ap-inv,.tk-upd")) return;
    if (!S.user || !S.loaded || !(S.allTrades || []).length || !/^#?(inicio)?$/.test(location.hash)) return;
    const b = document.createElement("div"); b.className = "ap-inv"; b.setAttribute("role", "status");
    b.innerHTML = `<img src="icon-192.png" alt="" width="40" height="40"><span><b>Ten Tickstride en tu pantalla</b><small>Se abre como una aplicación más.</small></span><button type="button" class="ok" data-apinst>${ask ? "Instalar" : "Ver cómo"}</button><button type="button" class="x" data-apno aria-label="Ahora no">×</button>`;
    document.body.appendChild(b);
  }
  window.addEventListener("hashchange", () => { if (!/^#?(inicio)?$/.test(location.hash)) close(); });
  setTimeout(invite, 8000);
})();
