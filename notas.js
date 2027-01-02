/* Tickora · Diario › Notas (#diario): tus hojas en blanco (27-dic-2026).
   La página son las hojas (hoja.js). Lo que había antes no se ha tocado: vive en #diario/dia, /semana, /libro y /textos,
   lo siguen pintando extra3.js, extra4.js y extra.js, y se llega desde «Lo de antes», al final de la página. */
(function () {
  "use strict";
  const A = window.TKAPP, V = window.TK_VIEWS, D = window.TK_DIARIO; if (!A || !V || !D || !window.TK_HOJA) return;
  /* hojas preparadas (hoja-kits.js) que se enseñan: el dueño quiere perfeccionarlas y añadirlas de una en una. Ahora, ninguna */
  const N = window.TK_NOTAS = { on: [] };
  const { S, sb, esc, toast, render } = A, DI0 = V.diario;
  const OLD = { dia: "hoy", semana: "semana", libro: "libro", textos: "cuaderno" };
  const ic = (d, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const PLUS = '<path d="M12 5v14M5 12h14"/>', PIN = '<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/>', LUPA = '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', MAS = '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>', GO = '<path d="m9 6 6 6-6 6"/>';
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), re = () => { S.lastView = null; render(); };
  const plain = p => D.txt(String(p.html || "").replace(/<\/(p|h[1-6]|li|div|blockquote)>/g, " $&")).replace(/\s+/g, " ").trim();
  const isH = p => !!p.hoja, hojas = () => D.pages().filter(p => isH(p) && !p.isTpl), textos = () => D.pages().filter(p => !isH(p));
  const go = p => { location.hash = "#diario/" + encodeURIComponent(p.id); };
  
  /* ---------- la lista ---------- */
  const when = p => new Date(p.updated || p.created).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
  function card(p) {
    const th = window.TK_HOJA.thumb(p), t = p.title || plain(p).slice(0, 60) || "Sin título";
    return `<article class="nt-c"><a href="#diario/${encodeURIComponent(p.id)}" aria-label="Abrir ${esc(t)}">${th || `<span class="hj-thw nt-e"></span>`}<b>${esc(t)}</b><small>${p.pin ? ic(PIN, 13) + "Fijada · " : ""}${when(p)}</small></a><button type="button" class="nt-m" data-ntm="${esc(p.id)}" aria-haspopup="true" aria-label="Opciones de ${esc(t)}">${ic(MAS)}</button></article>`;
  }
  /* las hojas ya empezadas, con su dibujo de verdad en miniatura */
  function starts() {
    const o = window.TK_HOJA.kitOpts(false);
    return TkKits.LIST.filter(x => N.on.includes(x[0])).map(([k, t, d]) => `<button type="button" data-ntnew="${k}">${window.TK_HOJA.thumb({ hoja: { v: 2, it: TkKits.cover(k, o) } })}<b>${t}</b><small>${d}</small></button>`).join("");
  }
  function list() {
    const q = norm(S.ntQ).trim(), hit = p => norm((p.title || "") + " " + plain(p)).includes(q), L = hojas().filter(p => !q || hit(p)), TX = q ? textos().filter(p => !p.isTpl && hit(p)) : [];
    if (!S.pagesLoaded) return `<div class="small muted" aria-busy="true">Cargando tus hojas…</div>`;
    if (q && !L.length && !TX.length) return `<p class="small muted">Nada coincide con «${esc(S.ntQ)}».</p>`;
    const add = `<button type="button" class="nt-c nt-add" data-ntnew=""><span>${ic(PLUS, 34)}</span><b>Nueva hoja</b><small>En blanco</small></button>`;
    if (!q && !L.length) return `<div class="nt-g">${add}<p class="nt-no">Aquí verás tus hojas. Se guardan solas.</p></div>`;
    return (L.length ? `<section class="nt-s"><div class="nt-g">${q ? "" : add}${L.filter(p => p.pin).concat(L.filter(p => !p.pin)).map(card).join("")}</div></section>` : "")
      + (TX.length ? `<section class="nt-s"><h2>En tus páginas de texto</h2><div class="pggrid">${TX.map(D.pageCard).join("")}</div></section>` : "");
  }
  function view(r) {
    if (r && OLD[r.id]) { S.djTab = OLD[r.id]; return `<div class="stack" style="gap:14px"><a class="nt-back" href="#diario">${ic('<path d="m15 6-6 6 6 6"/>', 16)}Mis hojas</a>${DI0.view({ view: "diario" })}</div>`; }
    if (r && r.id) return DI0.view(r);
    if (!S.pagesLoaded) D.loadPages().then(() => { if (/^#diario\/?$/.test(location.hash)) re(); });
    const n = hojas().length, nt = textos().length;
    const old = [["dia", "Día a día", "Por qué entraste en cada operación"], ["semana", "Repaso de la semana", "Lo que escribiste, junto"], ["libro", "Tu libro", "Tu historia, que se escribe sola"], ["textos", "Páginas de texto y plantillas", S.pagesLoaded && nt ? `${nt} ${nt === 1 ? "guardada" : "guardadas"}` : "Con preguntas ya puestas"]];
    return `<div class="stack nt" style="gap:22px"><div class="xhead"><div><h1>Tus <em>hojas</em></h1><div class="small muted">Tu cuaderno: escribe, dibuja y analiza el gráfico en una hoja en blanco</div></div>${n > 3 || S.ntQ ? `<label class="nt-q">${ic(LUPA, 16)}<input id="ntQ" type="search" placeholder="Buscar en tus hojas" value="${esc(S.ntQ || "")}" aria-label="Buscar en tus hojas"></label>` : ""}</div>
      ${N.on.length ? `<section class="nt-s"><h2>Hojas ya empezadas</h2><div class="nt-new">${starts()}</div></section>` : ""}
      <div id="ntL" class="nt-l">${list()}</div>
      ${nt || (S.trades || []).length || (S.btTrades || []).length ? `<details class="nt-old"${S.ntOld ? " open" : ""}><summary>${ic(GO, 16)}<span><b>Lo de antes</b><small>Tus notas anteriores siguen aquí, no se ha borrado nada</small></span></summary><div class="nt-og">${old.map(([k, t, d]) => `<a href="#diario/${k}"><b>${t}</b><small>${d}</small></a>`).join("")}</div></details>` : ""}</div>`;
  }

  /* ---------- acciones ---------- */
  async function create(kind, o) {
    await D.loadPages(); const p = Object.assign(D.newHoja(), o || {});
    const mob = window.innerWidth < 760; if (kind && kind !== "chart" && kind !== "trade") { const k = window.TK_HOJA.kitOpts(mob); p.title = TkKits.title(kind, k); p.hoja.it = TkKits.build(kind, k); }
    if (kind === "chart" || kind === "trade") window.TK_HOJA.startWith(kind);
    if (p.hoja.it.length || p.title) { if (!(await D.savePage(p))) toast("Sin conexión: se guardará cuando vuelva"); } else p.fresh = true; // vacía no se guarda: si te vas sin poner nada, no queda una hoja en blanco de más
    go(p); return p;
  }
  let menu = null;
  const shut = () => { if (!menu) return; menu.remove(); menu = null; document.removeEventListener("pointerdown", out, true); document.removeEventListener("keydown", key, true); window.removeEventListener("scroll", shut, true); window.removeEventListener("hashchange", shut); };
  const out = e => { if (menu && !menu.contains(e.target)) shut(); }, key = e => { if (e.key === "Escape") shut(); };
  function openMenu(btn, p) {
    shut(); menu = document.createElement("div"); menu.className = "nt-pop"; menu.setAttribute("role", "menu");
    menu.innerHTML = [["pin", p.pin ? "Quitar de fijadas" : "Fijar arriba"], ["name", "Cambiar nombre"], ["copy", "Duplicar"], ["del", "Borrar"]].map(([k, l]) => `<button type="button" role="menuitem" data-k="${k}">${l}</button>`).join("");
    document.body.appendChild(menu); const b = btn.getBoundingClientRect(), m = menu.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(innerWidth - m.width - 8, b.right - m.width)) + "px"; menu.style.top = (b.bottom + m.height + 12 > innerHeight ? b.top - m.height - 6 : b.bottom + 6) + "px";
    menu.querySelector("button").focus({ preventScroll: true });
    document.addEventListener("pointerdown", out, true); document.addEventListener("keydown", key, true); window.addEventListener("hashchange", shut);
    const me = menu; setTimeout(() => { if (menu === me) window.addEventListener("scroll", shut, true); }, 300); // si la página aún se está moviendo al tocar, no se cierra sola
    menu.onclick = e => { const k = (e.target.closest("[data-k]") || {}).dataset; if (!k) return; shut(); act(k.k, p); };
  }
  // fijar o cambiar el nombre no cambia la fecha de la hoja: si no, saltaría de sitio en la lista
  async function put(p, ch) {
    const old = {}; Object.keys(ch).forEach(k => { old[k] = p[k]; }); Object.assign(p, ch); re(); const { id, ...data } = p;
    const { error } = await sb.from("docs").upsert({ user_id: S.user.id, col: "page", id, data, updated_at: new Date().toISOString() });
    if (error) { Object.assign(p, old); re(); toast("No se pudo guardar"); }
  }
  async function act(k, p) {
    if (k === "pin") return put(p, { pin: !p.pin });
    if (k === "name") return rename(p);
    if (k === "copy") { const c = Object.assign(D.newHoja(), { title: (p.title || "Sin título") + " (copia)", html: p.html, hoja: JSON.parse(JSON.stringify(p.hoja)) }); if (await D.savePage(c)) toast("Hoja duplicada"); else { S.pages = S.pages.filter(x => x.id !== c.id); toast("No se pudo duplicar"); } return re(); }
    if (!(await window.tkConfirm(`¿Borrar «${p.title || "Sin título"}»? No se puede deshacer.`, { ok: "Borrar", danger: true }))) return;
    const { error } = await sb.from("docs").delete().eq("col", "page").eq("id", p.id); if (error) return toast("No se pudo borrar");
    S.pages = S.pages.filter(x => x.id !== p.id); re(); toast("Hoja borrada");
  }
  function rename(p) {
    const btn = [...document.querySelectorAll("[data-ntm]")].find(b => b.dataset.ntm === p.id), b = btn && btn.parentNode.querySelector("a>b"); if (!b) return;
    const inp = document.createElement("input"); inp.className = "nt-in"; inp.maxLength = 120; inp.value = p.title || ""; inp.placeholder = "Nombre de la hoja"; inp.setAttribute("aria-label", "Nombre de la hoja");
    btn.parentNode.appendChild(inp); b.style.visibility = "hidden"; inp.focus(); inp.select();
    let done = false; const end = ok => { if (done) return; done = true; const v = inp.value.trim(); inp.remove(); b.style.visibility = ""; if (ok && v !== (p.title || "")) put(p, { title: v }); };
    inp.onblur = () => end(true); inp.onkeydown = e => { if (e.key === "Enter") end(true); else if (e.key === "Escape") end(false); };
  }
  function bindList() { document.querySelectorAll("[data-ntnew]").forEach(b => { b.onclick = () => { b.disabled = true; create(b.dataset.ntnew); }; }); document.querySelectorAll("[data-ntm]").forEach(b => { b.onclick = () => { const p = (S.pages || []).find(x => x.id === b.dataset.ntm); if (p) openMenu(b, p); }; }); }
  function bind(r) {
    if (r && OLD[r.id]) { DI0.bind({ view: "diario" }); document.querySelectorAll("[data-djtab]").forEach(b => { b.onclick = () => { location.hash = "#diario/" + Object.keys(OLD).find(k => OLD[k] === b.dataset.djtab); }; }); return; }
    if (r && r.id) return DI0.bind(r);
    S.pgRead = false;
    const q = document.getElementById("ntQ"); if (q) q.oninput = () => { S.ntQ = q.value; document.getElementById("ntL").innerHTML = list(); bindList(); };
    const d = document.querySelector(".nt-old"); if (d) d.ontoggle = () => { S.ntOld = d.open; };
    bindList();
  }
  V.diario = { view, bind };
  N.create = create;
})();
