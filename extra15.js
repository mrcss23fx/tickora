/* Tickora · Inicio a tu gusto (30-nov-2026).
   La vista de cuadros de Inicio se edita: «Editar inicio» y cada bloque se arrastra, cambia de tamaño
   (1×1, ancho, alto o grande) o se quita; «Añadir bloque» trae los quitados y bloques nuevos (semana,
   próxima noticia fuerte, una nota tuya, atajos). Se guarda en tu cuenta (docs · prefs · inicio) y puedes
   tener varias plantillas con nombre y cambiar entre ellas. */
(function () {
  "use strict";
  const A = window.TKAPP, V = window.TK_VIEWS, X2 = window.TK_X2;
  if (!A || !V || !X2 || !V.inicio) return;
  const { S, sb, esc, toast, lsGet, lsSet, NAV_APPS, tradeStats, fmtV, ico } = A;
  const HAPPS = (A.NAV_SIMPLE ? [] : ["hoy"]).concat(["analizar", "backtest", "resultados", "diario", "cartera", "plan", "asistente", "calendario"]);
  const EXTRA = { semana: "Tu semana", noticia: "Próxima noticia fuerte", nota: "Tu nota", atajos: "Atajos" };
  const SIZES = [["s", "1×1"], ["w", "Ancho"], ["t", "Alto"], ["l", "Grande"]];
  const appName = k => (NAV_APPS.find(a => a[0] === k) || [k, EXTRA[k] || k])[1];
  // por defecto, el mismo reparto que la portada de cuadros (sin tocar, se deja su rejilla propia)
  /* 22-dic: en la página «Hoy» los cuadros van al final («Tus bloques»): de entrada, los 4 apartados; el resto, en «Añadir bloque» */
  const DEF = () => A.NAV_SIMPLE ? ({ order: ["analizar", "diario", "resultados", "nota"], size: { analizar: "t", diario: "t", resultados: "t", nota: "t" }, hidden: ["plan", "calendario", "cartera", "backtest", "asistente"], note: "", custom: false }) : ({ order: ["resultados", "hoy", "calendario", "plan", "analizar", "diario", "cartera", "backtest", "asistente"], size: { resultados: "l", hoy: "t", calendario: "t", plan: "l", analizar: "t", diario: "t", cartera: "t" }, hidden: [], note: "", custom: false });
  const PRESETS = {
    "Completo": Object.assign(DEF(), { custom: true }),
    "Solo lo de hoy": { order: ["hoy", "plan", "noticia", "analizar", "semana"], size: { hoy: "w", analizar: "w" }, hidden: HAPPS.filter(k => !["hoy", "plan", "analizar"].includes(k)), note: "", custom: true },
    "Estudio y backtesting": { order: ["backtest", "analizar", "diario", "resultados", "calendario", "nota"], size: { backtest: "w", analizar: "l" }, hidden: HAPPS.filter(k => !["backtest", "analizar", "diario", "resultados", "calendario"].includes(k)), note: "", custom: true }
  };
  const I = (d, s) => `<svg width="${s || 16}" height="${s || 16}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = { edit: '<path d="M4 16l1-4 8-8 3 3-8 8z"/><path d="M11 6l3 3"/>', plus: '<path d="M10 4v12M4 10h12"/>', x: '<path d="M5 5l10 10M15 5L5 15"/>', size: '<rect x="3" y="3" width="6" height="6" rx="1"/><path d="M12 12h5v5h-5zM9 9l3 3"/>', tpl: '<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="11" y="3" width="6" height="6" rx="1"/><rect x="3" y="11" width="14" height="6" rx="1"/>', grip: '<circle cx="7" cy="5" r="1" fill="currentColor"/><circle cx="13" cy="5" r="1" fill="currentColor"/><circle cx="7" cy="10" r="1" fill="currentColor"/><circle cx="13" cy="10" r="1" fill="currentColor"/><circle cx="7" cy="15" r="1" fill="currentColor"/><circle cx="13" cy="15" r="1" fill="currentColor"/>' };

  /* ===== datos: en el navegador y en tu cuenta ===== */
  let P = lsGet("tk-hlay", null) || { cur: DEF(), tpls: {}, active: "" };
  let loaded = false, saveT = 0;
  const clean = L => { L = Object.assign(DEF(), L || {}); const all = HAPPS.concat(Object.keys(EXTRA)); L.order = (L.order || []).filter((k, i, a) => all.includes(k) && a.indexOf(k) === i); HAPPS.forEach(k => { if (!L.order.includes(k) && !L.hidden.includes(k)) L.order.push(k); }); L.hidden = (L.hidden || []).filter(k => all.includes(k) && !L.order.includes(k)); return L; };
  const fresh = () => { P.cur = clean(A.NAV_SIMPLE && !(P.cur && P.cur.custom) ? DEF() : P.cur); };
  fresh();
  const copy = o => JSON.parse(JSON.stringify(o));
  function save() {
    // lo que cambias se guarda en el diseño que estás usando (o en tu portada de cuadros si no hay ninguno)
    if (P.active && P.tpls && P.tpls[P.active]) P.tpls[P.active] = copy(P.cur); else { P.active = ""; P.base = copy(P.cur); }
    lsSet("tk-hlay", P);
    clearTimeout(saveT); saveT = setTimeout(() => { if (S.user && sb) sb.from("docs").upsert({ user_id: S.user.id, col: "prefs", id: "inicio", data: P, updated_at: new Date().toISOString() }).then(() => {}, () => {}); }, 800);
  }
  function load() {
    if (loaded || !S.user || !sb) return; loaded = true;
    sb.from("docs").select("data").eq("col", "prefs").eq("id", "inicio").maybeSingle().then(({ data }) => {
      if (data && data.data && data.data.cur) { P = data.data; fresh(); P.tpls = P.tpls || {}; lsSet("tk-hlay", P); if (isGrid()) apply(); }
    }, () => {});
  }
  const isGrid = () => !!document.querySelector(".hb-full .hb-grid");

  /* ===== bloques nuevos ===== */
  function extraTile(k) {
    const D = X2.hData ? X2.hData() : {};
    if (k === "semana") {
      const w = tradeStats((S.trades || []).filter(t => t.status === "closed" && new Date(t.close_time || t.open_time) >= Date.now() - 7 * 864e5));
      return `<div class="hz-x"><span class="hz-h">${ico("calendario", 16)}<b>Tu semana</b></span><b class="hz-v mono ${w.tot > 0 ? "cpos" : w.tot < 0 ? "cneg" : ""}">${w.n ? fmtV(w.tot, w.mt) : "—"}</b><small>${w.n ? w.n + (w.n === 1 ? " operación" : " operaciones") + (w.win != null ? " · " + Math.round(w.win) + " % ganadoras" : "") : "Aún sin operaciones esta semana"}</small></div>`;
    }
    if (k === "noticia") {
      const n = D.nextHigh;
      return `<div class="hz-x"><span class="hz-h">${ico("noticias", 16)}<b>Próxima noticia fuerte</b></span>${n ? `<b class="hz-v mono">${new Date(n.ts).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}</b><small>${esc(n.country || "")} · ${esc(n.title || n.event || "")}</small><small>${new Date(n.ts).toDateString() === new Date().toDateString() ? "Hoy" : new Date(n.ts).toLocaleDateString("es-ES", { weekday: "long", day: "numeric" })}</small>` : `<b class="hz-v">—</b><small>Sin noticias fuertes a la vista</small>`}</div>`;
    }
    if (k === "nota") return `<div class="hz-x"><span class="hz-h">${ico("diario", 16)}<b>Tu nota</b></span><textarea class="hz-note" data-stop placeholder="Escribe algo que quieras ver cada día: tu frase, tu objetivo de la semana…" aria-label="Tu nota">${esc(P.cur.note || "")}</textarea></div>`;
    if (k === "atajos") return `<div class="hz-x"><span class="hz-h">${ico("inicio", 16)}<b>Atajos</b></span><div class="hz-links">${[["analizar", "Gráfico"], ["diario", "Diario"], ["plan", "Mi plan"], ["historial", "Historial"], ["backtest", "Backtesting"], ["noticias", "Noticias"]].map(([h, l]) => `<a href="#${h}" data-stop>${ico(h === "historial" ? "calendario" : h, 15)}${l}</a>`).join("")}</div></div>`;
    return "";
  }

  /* ===== aplicar la plantilla a la vista de cuadros ===== */
  let editing = false;
  function apply() {
    const g = document.querySelector(".hb-full .hb-grid"); if (!g) return;
    const L = P.cur, byK = {};
    if (!L.custom && !editing && !A.NAV_SIMPLE) { g.classList.remove("hz-on", "hz-edit"); paintBar(); return; } // sin tocar: la portada de siempre
    g.classList.remove("g9");
    g.querySelectorAll(":scope > .hb-t[data-hc]").forEach(t => { byK[t.dataset.hc] = t; });
    g.querySelectorAll(":scope > .hz-new").forEach(t => { byK[t.dataset.hc] = t; });
    L.order.forEach(k => {
      let t = byK[k];
      if (!t && EXTRA[k]) { t = document.createElement("div"); t.className = "hb-t hz-new t-" + k; t.dataset.hc = k; t.innerHTML = extraTile(k); byK[k] = t; }
      if (!t) return;
      t.hidden = false; g.appendChild(t);
    });
    Object.keys(byK).forEach(k => { if (!L.order.includes(k)) byK[k].hidden = true; });
    g.querySelectorAll(":scope > .hb-t[data-hc]").forEach(t => { const z = L.size[t.dataset.hc] || "s"; t.classList.remove("hz-s", "hz-w", "hz-t", "hz-l"); t.classList.add("hz-" + z); });
    g.classList.add("hz-on"); g.classList.toggle("hz-edit", editing);
    paintBar(); if (editing) paintEdit(g);
    const nt = g.querySelector(".hz-note"); if (nt && !nt.__b) { nt.__b = 1; nt.addEventListener("input", () => { P.cur.note = nt.value.slice(0, 600); save(); }); nt.addEventListener("click", e => e.stopPropagation()); }
  }
  function paintBar() {
    const row = document.querySelector(".hb-full .hb-mrow"); if (!row) return;
    let b = row.querySelector(".hz-bar"); if (!b) { b = document.createElement("div"); b.className = "hz-bar"; const sw = row.querySelector(".hx-sw"); row.insertBefore(b, sw || null); }
    b.innerHTML = editing
      ? `<button type="button" class="hz-b" data-hz="add">${I(IC.plus, 15)}Añadir bloque</button><button type="button" class="hz-b" data-hz="tpl">${I(IC.tpl, 15)}Diseños</button><button type="button" class="hz-b" data-hz="reset">Restablecer</button><button type="button" class="hz-b hz-pri" data-hz="done">Listo</button>`
      : `<button type="button" class="hz-b" data-hz="edit">${I(IC.edit, 15)}${P.active ? "Editar «" + esc(P.active) + "»" : A.NAV_SIMPLE ? "Editar bloques" : "Editar inicio"}</button>`;
    if (!b.__b) { b.__b = 1; b.addEventListener("click", e => { const t = e.target.closest("[data-hz]"); if (!t) return; e.stopPropagation(); act(t.dataset.hz, t); }); }
  }
  function paintEdit(g) {
    g.querySelectorAll(":scope > .hb-t[data-hc]:not([hidden])").forEach(t => {
      if (t.querySelector(".hz-ctl")) return;
      const k = t.dataset.hc, c = document.createElement("div"); c.className = "hz-ctl"; c.dataset.stop = "";
      c.innerHTML = `<span class="hz-grip" title="Arrastra para moverlo" aria-hidden="true">${I(IC.grip, 16)}</span><b>${esc(appName(k))}</b><span class="hz-sp"></span><button type="button" data-hzs="${k}" title="Tamaño" aria-label="Cambiar el tamaño de ${esc(appName(k))}">${I(IC.size, 15)}<span>${(SIZES.find(z => z[0] === (P.cur.size[k] || "s")) || SIZES[0])[1]}</span></button><button type="button" data-hzx="${k}" title="Quitar" aria-label="Quitar ${esc(appName(k))}">${I(IC.x, 15)}</button>`;
      t.appendChild(c);
    });
  }
  function act(k, btn) {
    if (k === "edit") { editing = true; P.cur.custom = true; if (S.hcSel) S.hcSel = null; apply(); toast("Arrastra los bloques, cambia su tamaño o quítalos. «Listo» para terminar."); return; }
    if (k === "done") { editing = false; document.querySelectorAll(".hz-ctl").forEach(c => c.remove()); apply(); save(); return; }
    if (k === "reset") { P.cur = DEF(); editing = false; save(); rer(); return; }
    if (k === "add") { menu(btn, addItems()); return; }
    if (k === "tpl") { menu(btn, tplItems()); return; }
  }
  function addItems() {
    const L = P.cur, can = HAPPS.concat(Object.keys(EXTRA)).filter(k => !L.order.includes(k));
    return can.length ? can.map(k => ({ t: appName(k) + (EXTRA[k] ? " · nuevo" : ""), f: () => { L.order.push(k); L.hidden = L.hidden.filter(x => x !== k); L.custom = true; save(); apply(); } })) : [{ t: "Ya tienes todos los bloques", dis: 1 }];
  }
  function tplItems() {
    const out = [{ h: "Tus diseños" }];
    const names = Object.keys(P.tpls || {});
    names.forEach(n => out.push({ t: n, on: P.active === n, f: () => { P.cur = clean(JSON.parse(JSON.stringify(P.tpls[n]))); P.active = n; save(); rer(); }, del: async () => { if (!(await tkConfirm("¿Quitar el diseño «" + n + "»?", { ok: "Quitar", danger: true }))) return; delete P.tpls[n]; if (P.active === n) P.active = ""; save(); paintBar(); } }));
    if (!names.length) out.push({ t: "Aún no tienes diseños: créalos con el «+»", dis: 1 });
    out.push({ t: "Guardar como diseño nuevo…", f: async () => { P.tpls = P.tpls || {}; const n = await tkAsk({ title: "Guardar diseño de Inicio", label: "Nombre del diseño", placeholder: "Por ejemplo: Día de trading", value: P.active || "", exists: x => !!P.tpls[x], existsMsg: x => "Ya tienes un diseño «" + x + "». ¿Quieres sustituirlo?" }); if (!n) return; P.tpls = P.tpls || {}; P.tpls[n] = JSON.parse(JSON.stringify(P.cur)); P.active = n; save(); paintBar(); toast("Diseño «" + n + "» guardado"); } });
    out.push({ h: "Para empezar" });
    Object.keys(PRESETS).forEach(n => out.push({ t: n, f: () => { P.cur = clean(copy(PRESETS[n])); save(); rer(); } }));
    return out;
  }
  const rer = () => { document.querySelectorAll(".hz-ctl").forEach(c => c.remove()); S.lastView = null; A.render(); };
  function menu(btn, items) {
    const old = document.querySelector(".hz-menu"); if (old) { old.remove(); if (old.__for === btn) return; }
    const m = document.createElement("div"); m.className = "hz-menu"; m.setAttribute("role", "menu"); m.__for = btn;
    m.innerHTML = items.map((it, i) => it.h ? `<div class="hz-mh">${esc(it.h)}</div>` : `<div class="hz-mr"><button type="button" role="menuitem" data-i="${i}"${it.dis ? " disabled" : ""}${it.on ? ' aria-current="true"' : ""}>${esc(it.t)}</button>${it.del ? `<button type="button" class="hz-del" data-d="${i}" aria-label="Borrar ${esc(it.t)}">${I(IC.x, 13)}</button>` : ""}</div>`).join("");
    document.body.appendChild(m);
    const r = btn.getBoundingClientRect(); m.style.top = (r.bottom + 6 + scrollY) + "px"; m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth)) + "px";
    m.addEventListener("click", e => { e.stopPropagation(); const b = e.target.closest("[data-i],[data-d]"); if (!b) return; const it = items[+(b.dataset.i || b.dataset.d)]; m.remove(); if (b.dataset.d != null) it.del(); else if (it.f) it.f(); });
    setTimeout(() => document.addEventListener("click", function cl() { m.remove(); document.removeEventListener("click", cl); }), 0);
  }

  /* ===== editar: tamaño, quitar y arrastrar ===== */
  document.addEventListener("click", e => {
    const s = e.target.closest("[data-hzs]"), x = e.target.closest("[data-hzx]");
    if (!s && !x) return; e.stopPropagation(); e.preventDefault();
    const L = P.cur;
    if (s) { const k = s.dataset.hzs, i = SIZES.findIndex(z => z[0] === (L.size[k] || "s")); L.size[k] = SIZES[(i + 1) % SIZES.length][0]; if (L.size[k] === "s") delete L.size[k]; s.querySelector("span").textContent = SIZES[(i + 1) % SIZES.length][1]; }
    if (x) { const k = x.dataset.hzx; L.order = L.order.filter(z => z !== k); if (HAPPS.includes(k)) L.hidden.push(k); }
    L.custom = true; save(); apply();
  }, true);
  let drag = null;
  document.addEventListener("pointerdown", e => {
    if (!editing) return; const t = e.target.closest(".hz-edit > .hb-t"); if (!t || e.target.closest("button,textarea,a,input")) return;
    e.preventDefault(); const r = t.getBoundingClientRect();
    drag = { t, id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, ghost: t.cloneNode(true) };
    drag.ghost.classList.add("hz-ghost"); drag.ghost.style.width = r.width + "px"; drag.ghost.style.height = r.height + "px"; drag.ghost.style.left = r.left + "px"; drag.ghost.style.top = r.top + "px";
    document.body.appendChild(drag.ghost); t.classList.add("hz-drag"); document.body.style.userSelect = "none";
  }, true);
  document.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.ghost.style.left = (e.clientX - drag.dx) + "px"; drag.ghost.style.top = (e.clientY - drag.dy) + "px";
    drag.ghost.style.display = "none"; const over = document.elementFromPoint(e.clientX, e.clientY); drag.ghost.style.display = "";
    const o = over && over.closest(".hz-edit > .hb-t"); if (!o || o === drag.t) return;
    const r = o.getBoundingClientRect(), after = (e.clientY - r.top) / r.height > .5 || ((e.clientX - r.left) / r.width > .5 && Math.abs(e.clientY - (r.top + r.height / 2)) < r.height / 3);
    o.parentNode.insertBefore(drag.t, after ? o.nextSibling : o);
  });
  const end = e => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    drag.ghost.remove(); drag.t.classList.remove("hz-drag"); document.body.style.userSelect = "";
    const g = drag.t.parentNode; P.cur.order = [...g.querySelectorAll(":scope > .hb-t[data-hc]:not([hidden])")].map(t => t.dataset.hc); P.cur.custom = true; save(); drag = null;
  };
  document.addEventListener("pointerup", end); document.addEventListener("pointercancel", end);
  // al editar, el clic en un bloque no lo abre
  document.addEventListener("click", e => { if (editing && e.target.closest(".hz-edit > .hb-t") && !e.target.closest(".hz-ctl,textarea")) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener("click", e => { const t = !editing && e.target.closest(".hz-new"); if (t && !e.target.closest("a,textarea,button")) { const k = t.dataset.hc; location.hash = k === "semana" ? "#calendario" : k === "noticia" ? "#noticias" : location.hash; } });

  /* ===== junto a los iconos de vista: tus diseños y «+» para crear otro ===== */
  const goGrid = () => { lsSet("tk-home3", "grid"); lsSet("tk-home", "grid"); if (A.NAV_SIMPLE) lsSet("tk-home5", "grid"); };
  function useDesign(n) {
    if (n) { if (!P.tpls[n]) return; P.active = n; P.cur = clean(copy(P.tpls[n])); }
    else { P.active = ""; P.cur = clean(P.base && (P.base.custom || !A.NAV_SIMPLE) ? copy(P.base) : DEF()); }
    lsSet("tk-hlay", P); save(); goGrid(); editing = false; rer();
  }
  async function newDesign() {
    P.tpls = P.tpls || {};
    const n = await tkAsk({ title: "Diseño nuevo de Inicio", label: "Nombre del diseño", placeholder: "Por ejemplo: Día de trading o Fin de semana", max: 30, okTxt: "Crear", exists: x => !!P.tpls[x], existsMsg: x => "Ya tienes un diseño «" + x + "». ¿Quieres sustituirlo?" }); if (!n) return;
    P.tpls = P.tpls || {}; P.tpls[n] = Object.assign(copy(P.cur), { custom: true }); P.active = n; P.cur = clean(copy(P.tpls[n]));
    save(); goGrid(); editing = true; rer();
    setTimeout(() => toast("Diseño «" + n + "» creado: muévelo a tu gusto y pulsa «Listo»."), 300);
  }
  function paintSw() {
    const sw = document.querySelector("#main .hx-sw"); if (!sw) return;
    sw.querySelectorAll(".hz-d,.hz-plus").forEach(b => b.remove());
    const grid = isGrid(), names = Object.keys(P.tpls || {});
    if (grid && P.active) sw.querySelectorAll('[data-home="grid"],[data-home3="grid"]').forEach(b => b.setAttribute("aria-pressed", "false"));
    names.forEach(n => { const b = document.createElement("button"); b.type = "button"; b.className = "hz-d"; b.dataset.hzd = n; b.title = "Tu diseño «" + n + "»"; b.textContent = n.length > 14 ? n.slice(0, 13) + "…" : n; b.setAttribute("aria-pressed", String(grid && P.active === n)); sw.appendChild(b); });
    const pl = document.createElement("button"); pl.type = "button"; pl.className = "hz-plus"; pl.title = "Crear un diseño nuevo de Inicio"; pl.setAttribute("aria-label", "Crear un diseño nuevo de Inicio"); pl.innerHTML = I(IC.plus, 15); sw.appendChild(pl);
    if (!sw.__hz) { sw.__hz = 1; sw.addEventListener("click", e => {
      const d = e.target.closest("[data-hzd]"), p = e.target.closest(".hz-plus"), g = e.target.closest('[data-home="grid"],[data-home3="grid"]');
      if (d) { e.stopPropagation(); useDesign(d.dataset.hzd); } else if (p) { e.stopPropagation(); newDesign(); } else if (g && P.active) { P.active = ""; P.cur = clean(P.base && (P.base.custom || !A.NAV_SIMPLE) ? copy(P.base) : DEF()); lsSet("tk-hlay", P); }
    }, true); }
  }

  /* ===== engancharse a Inicio ===== */
  const V0 = V.inicio;
  V.inicio = Object.assign({}, V0, {
    view(r) { load(); return V0.view(r); },
    bind(r) { V0.bind(r); if (isGrid()) apply(); else paintSwitchEdit(); paintSw(); }
  });
  // en las otras vistas de Inicio, un botón «Editar inicio» lleva a la de cuadros en modo edición
  function paintSwitchEdit() {
    const sw = document.querySelector("#main .hx-sw"); if (!sw || sw.parentNode.querySelector(".hz-go")) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "hz-b hz-go"; b.innerHTML = I(IC.edit, 15) + "Editar inicio";
    b.onclick = () => { goGrid(); editing = true; S.lastView = null; A.render(); };
    sw.parentNode.insertBefore(b, sw);
  }
  /* la página «Hoy» (hoy.js) pinta los mismos cuadros al final */
  window.tkBloques = { load, bind() { apply(); paintSw(); }, editing: () => editing, many: () => Object.keys(P.tpls || {}).length > 0 };
  if (S.loaded && (location.hash === "#inicio" || !location.hash)) { S.lastView = null; A.render(); }
})();
