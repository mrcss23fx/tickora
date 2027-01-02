/* Tickora · aviso de mudanza (2-ene-2027)
   Solo sale en la dirección antigua (GitHub) y solo si config.js dice cuál es la nueva (TK_WEB_NUEVA).
   Espera a que ajustes-nube.js haya copiado tus ajustes a la cuenta, para que al llegar a la nueva esté todo.
   Los avisos del móvil y la app instalada van con cada dirección: se dice, porque hay que activarlos otra vez. */
(function () {
  "use strict";
  const A = window.TKAPP, OLD = "mrcss23fx.github.io", NEW = String(window.TK_WEB_NUEVA || "");
  if (!A || !/^https:\/\/[a-z0-9.-]+\/$/.test(NEW) || location.hostname !== (window.TK_WEB_VIEJA || OLD)) return;
  const KEY = "tk-mudanza", later = () => { try { return Date.now() - (+localStorage.getItem(KEY) || 0) < 20 * 36e5; } catch (e) { return false; } };
  function show() {
    if (later() || document.querySelector(".tk-mud,.tk-upd")) return;
    const b = document.createElement("div"), host = NEW.replace(/^https:\/\/|\/$/g, ""); b.className = "tk-upd tk-mud"; b.setAttribute("role", "status");
    b.innerHTML = `<span><b>Nos mudamos a ${host}</b><small>Entra allí con tu misma cuenta: tus operaciones y tu diario ya están. Si usabas los avisos o la app instalada, actívalos otra vez.</small></span><div><a href="${NEW}">Ir a la nueva</a><button type="button">Ahora no</button></div>`;
    b.querySelector("a").href = NEW + (/^#[\w/-]*$/.test(location.hash) ? location.hash : "");
    b.querySelector("button").onclick = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) { /* saldrá otra vez */ } b.remove(); };
    document.body.appendChild(b);
  }
  const t = setInterval(() => { if (!A.S.user || !A.S.loaded) return; clearInterval(t); setTimeout(show, 9000); }, 1000);
})();
