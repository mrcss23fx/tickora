/* Tickora · tus ajustes van contigo (22-dic-2026)
   El fondo, los colores, claro u oscuro y las vistas elegidas se guardaban solo en el navegador. Aquí se copian a tu cuenta
   (docs: col «prefs», id «web-pc» o «web-movil», para que el móvil y el ordenador puedan ser distintos).
   - Un navegador que ya usabas manda: lo suyo se copia a la cuenta y nunca se pisa.
   - Uno nuevo (u otra dirección de la web) recupera lo guardado la primera vez que entras. */
(function () {
  "use strict";
  const A = window.TKAPP; if (!A) return; const { S, sb } = A, MARK = "tk-ajnube";
  const LOOK = ["bt-tema2", "tk-style", "tk-bg", "tk-bg5", "tk-bgint", "tk-bgmove", "tk-pal2", "tk-pal3", "tk-pal4"];
  const KEYS = LOOK.concat(["tk-home", "tk-home3", "tk-home5", "tk-nav", "tk-watch", "tk-hcols-off", "tk-hist-per", "tk-progper", "tk-fincur", "tk-onb-done", "tk-tipseen", "tk-guide-ok", "tk-guide-off", "tk-steps-off", "tk-hoja", "tk-hoja-tpl", "tk-nfil", "tk-ntz", "tk-toppin",
    /* el gráfico: lo que no tenía ya su copia (dibujos, plantillas, ajustes del gráfico y diseños con nombre van aparte) */
    "tk-ind2", "tk-fav", "tk-favshow", "tk-favpos", "tk-tf", "tk-tffav", "tk-tfcustom", "tk-tfgrp2", "tk-lay", "tk-laycur", "tk-magnet", "tk-stay", "tk-foto"]);
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const kind = matchMedia("(pointer:coarse)").matches && Math.min(screen.width, screen.height) < 820 ? "web-movil" : "web-pc", other = kind === "web-pc" ? "web-movil" : "web-pc";
  const take = () => { const o = {}; KEYS.forEach(k => { const v = get(k); if (v != null && v.length < 2e4) o[k] = v; }); return o; };
  /* el orden de las claves no cuenta: la base de datos no lo respeta */
  const flat = o => JSON.stringify(KEYS.map(k => (o && typeof o[k] === "string" ? o[k] : null)));
  let sent = null, base = null, busy = false, next = 0;
  async function start() {
    const id = S.user.id, m = get(MARK) || "", nuevo = m === "n" || (m && m !== id);
    const { data, error } = await sb.from("docs").select("id,data").eq("col", "prefs").in("id", ["web-pc", "web-movil"]); if (error) throw error;
    const of = i => { const r = (data || []).find(x => x.id === i); return r && r.data && r.data.v && typeof r.data.v === "object" ? r.data.v : null; }, mine = of(kind), v = mine || of(other);
    if (!S.user || S.user.id !== id || !set(MARK, id)) return;
    if (nuevo && v) {
      const L = mine ? KEYS : LOOK, was = flat(take()); L.forEach(k => { if (typeof v[k] === "string") set(k, v[k]); });
      if (flat(take()) !== was) { // se abre otra vez, ya con lo tuyo; si estás escribiendo, espera a que acabes
        const go = () => { const e = document.activeElement; if (e && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)) setTimeout(go, 1500); else location.reload(); }; busy = true; go(); return new Promise(() => 0); }
    }
    sent = mine ? flat(mine) : ""; base = nuevo && !v ? flat(take()) : null; // sin nada elegido todavía, no se guarda nada
  }
  async function save() {
    const v = take(), f = flat(v); if (f === sent || f === base) return;
    const { error } = await sb.from("docs").upsert({ user_id: S.user.id, col: "prefs", id: kind, data: { v, t: Date.now() }, updated_at: new Date().toISOString() }); if (error) throw error; sent = f; base = null;
  }
  let who = null;
  async function tick() {
    if (busy || !S.user || !S.loaded || Date.now() < next) return; busy = true;
    try { if (who !== S.user.id) { sent = base = null; await start(); who = S.user ? S.user.id : null; } else if (sent != null) await save(); } catch (e) { next = Date.now() + 6e4; } // sin conexión: se intenta más tarde
    busy = false;
  }
  setInterval(tick, 3000); document.addEventListener("visibilitychange", () => { if (document.hidden) tick(); });
})();
