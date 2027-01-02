/* Tickora · Avisos de las alertas (18-nov-2026): en la app al momento y, si lo activas, como notificación en este
   dispositivo aunque Tickora esté cerrado (notificaciones push; en iPhone, con Tickora añadida a la pantalla de inicio). */
(function () {
  "use strict";
  const A = window.TKAPP; if (!A) return;
  const { S, sb, toast } = A;
  const VAPID = "BDHCxYMD3oWvduK5xWNyMv7uh57oEjcjMai_maomt9tGj1bbKAtmqqBNkrJt4gceIhz5-nfO-uq97BCVhvA_0bk";
  const b64 = s => { const p = "=".repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  const can = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !(window.navigator.standalone || matchMedia("(display-mode: standalone)").matches);
  let on = null;
  async function state() { if (!can()) return "no"; try { const r = await navigator.serviceWorker.getRegistration("./"); const s = r && await r.pushManager.getSubscription(); on = !!s && Notification.permission === "granted"; } catch (e) { on = false; } return on; }
  window.tkPushState = () => {
    if (ios()) return `<span class="gx-muted" style="font-size:12px">En iPhone: añade Tickstride a la pantalla de inicio (Compartir › Añadir a inicio) para recibir avisos con la app cerrada.</span>`;
    if (!can()) return `<span class="gx-muted" style="font-size:12px">Este navegador no admite avisos con la web cerrada; los verás aquí al abrir Tickstride.</span>`;
    if (on === null) { state().then(() => { (window.TkChart && TkChart.all || []).forEach(c => c.hk && c.hk.repaint && c.hk.repaint()); }); return ""; }
    return on ? `<span class="gx-muted" style="font-size:12px">Avisos activados en este dispositivo.</span>` : Notification.permission === "denied" ? `<span class="gx-muted" style="font-size:12px">Tienes los avisos bloqueados en este navegador: actívalos en los permisos del sitio.</span>` : `<button type="button" class="gx-btn" data-push>Avisarme en este dispositivo</button>`;
  };
  window.tkPushOn = async () => {
    if (!can()) { toast("Este navegador no admite avisos"); return false; }
    try {
      const perm = await Notification.requestPermission(); if (perm !== "granted") { toast("Sin permiso no puedo avisarte con la web cerrada"); return false; }
      const reg = await navigator.serviceWorker.register("sw.js", { scope: "./" }); await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID) });
      const j = sub.toJSON(); const { error } = await sb.from("push_subs").upsert({ endpoint: j.endpoint, sub: j }); if (error) throw error;
      on = true; toast("Listo: te avisaré en este dispositivo"); return true;
    } catch (e) { toast("No se pudieron activar los avisos: " + (e.message || e)); return false; }
  };
  window.tkPushOffer = () => { if (on === false && can() && !ios() && Notification.permission === "default" && !sessionStorage.getItem("tk-pushask")) { sessionStorage.setItem("tk-pushask", "1"); setTimeout(async () => { if (await tkConfirm("¿Quieres que te avise en este dispositivo cuando salte la alerta, aunque Tickstride esté cerrada?", { ok: "Sí, avísame", cancel: "Ahora no" })) window.tkPushOn(); }, 300); } };
  /* aviso que se queda hasta cerrarlo (Ajustes del gráfico › Alertas › «Ocultar automáticamente los avisos» apagado) */
  function sticky(t) {
    let box = document.querySelector(".tk-sticky"); if (!box) { box = document.createElement("div"); box.className = "tk-sticky"; box.setAttribute("role", "status"); document.body.appendChild(box); }
    const it = document.createElement("div"); it.className = "tk-stk";
    it.innerHTML = `<span></span><button type="button" aria-label="Cerrar el aviso">×</button>`; it.querySelector("span").textContent = t;
    it.querySelector("button").onclick = () => { it.remove(); if (!box.children.length) box.remove(); };
    box.appendChild(it); while (box.children.length > 4) box.firstChild.remove();
  }
  window.tkSticky = sticky;
  /* sonido de las alertas que lo piden: dos notas cortas (el navegador solo deja sonar si ya has tocado la página) */
  let AC = null;
  function beep() {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume();
      [[880, 0], [1320, 0.16]].forEach(([hz, at]) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + at;
        o.type = "sine"; o.frequency.value = hz; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 0.16); });
    } catch (e) { /* sin sonido */ }
  }
  /* en la app: al momento */
  let ch = null;
  function listen() {
    if (ch || !S.user) return;
    ch = sb.channel("alertas-" + S.user.id).on("postgres_changes", { event: "INSERT", schema: "public", table: "alert_events", filter: "user_id=eq." + S.user.id }, p => {
      const x = p.new || {}, inf = x.info || {}, txt = "Alerta · " + (x.msg || x.sym || "");
      if (inf.toast !== false) { if (window.TkChart && TkChart.U && TkChart.U.CFG && TkChart.U.CFG.alertAutoHide === false) sticky(txt); else toast(txt); }
      if (inf.sound) beep();
      if (document.hidden && "Notification" in window && Notification.permission === "granted" && !on) { try { new Notification("Alerta · " + (x.sym || ""), { body: x.msg || "", icon: "icon-192.png" }); } catch (e) { /* sin notificaciones */ } }
      window.tkAlertsChanged && window.tkAlertsChanged();
    }).subscribe();
  }
  const t = setInterval(() => { if (S.user && S.loaded) { listen(); state(); clearInterval(t); } }, 1500);
})();
