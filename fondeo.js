/* Tickora · Aviso de las cuentas de fondeo (2-ene-2027). Se enseña antes de conectar: el programa de MetaTrader cuenta como «EA»
   y hay empresas que lo limitan o lo prohíben. Lo usa conectar.js; cualquier otra pantalla que conecte una cuenta tiene que usar esto mismo.
   FIRMS: solo lo que dice la página oficial de cada empresa, con su enlace. Si cambia una norma, cambia también SEEN.
   Solo nombres, sin logos, y con el aviso de que no hay relación. Pruebas: tests/fondeo.test.js y pruebas/t-conectar.js. */
(function (G) {
  "use strict";
  const APP = "Tickora"; // el nombre de la app: si cambia, se cambia aquí y vale para todos los textos de este archivo
  const SEEN = "2 de enero de 2027";
  const FIRMS = [
    { k: "alpha", n: "Alpha Capital", t: "Pide aprobar cada programa antes de usarlo.", u: "https://help.alphacapitalgroup.uk/en/articles/6934236-can-i-use-an-expert-advisor-ea" },
    { k: "e8", n: "E8 Markets", t: "Los permite si no hacen las mismas operaciones en cuentas de varias personas.", u: "https://help.e8markets.com/en/articles/6929927-trading-policies-and-prohibited-trading-strategies" },
    { k: "ftmo", n: "FTMO", t: "Los permite con un límite de 2.000 peticiones al día. No habla de los que solo apuntan.", u: "https://ftmo.com/en/forbidden-trading-practices/" },
    { k: "fundednext", n: "FundedNext", t: "No los permite en cuentas de 50.000 $ o más. En las más pequeñas hay que pagar un extra.", u: "https://help.fundednext.com/en/articles/8020763-is-ea-allowed-in-fundednext" },
    { k: "fxify", n: "FXIFY", t: "Depende del tipo de cuenta. En la 2 Phase Pro están permitidos.", u: "https://fxify.com/faqs/all-faqs/two-phase-pro/2-phase-pro-what-strategies-are-allowed-or-prohibited/" },
    { k: "orion", n: "Orion Funded", t: "Prohíbe dar las claves o el acceso a otros. Pregunta si este programa cuenta como tal.", u: "https://www.orionfunded.com/docs/terms-and-conditions.pdf" },
    { k: "the5ers", n: "The5ers", t: `Pide que el código del programa sea tuyo, y el de ${APP} no lo es.`, u: "https://the5ers.com/faqs/can-i-use-an-ea-expert-advisor-can-i-set-a-stealth-mode-stop-loss/" }
  ];
  const ASK = {
    es: `Hola. Uso ${APP}, un diario de trading. Para apuntar mis operaciones solo, me pide poner su programa (EA) en un gráfico de mi MetaTrader 5. No opera por su cuenta ni copia operaciones de nadie, y no comparto mis claves. ¿Puedo tenerlo puesto en mi cuenta solo para el diario? ¿Y puedo enviar mis propias órdenes desde ${APP} a través de él? Gracias.`,
    en: `Hello. I use ${APP}, a trading journal. To log my trades automatically, it asks me to run its program (an EA) on a chart in my MetaTrader 5. It does not trade on its own or copy anyone's trades, and I do not share my login. May I keep it running on my account for journaling only? And may I send my own manual orders from ${APP} through it? Thank you.`
  };
  /* c.fund: sin contestar → «ask»; «yes» → el aviso; «no» y «ok» (su empresa ha dicho que sí) → se puede seguir */
  const need = c => !(c && (c.fund === "no" || c.fund === "ok"));
  const firm = k => FIRMS.find(f => f.k === k) || null;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, x => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[x]));

  function card(c) {
    if (c.fund !== "yes") return `<section class="mj-c cx-fd"><h2>¿Es una cuenta de una empresa de fondeo?</h2><p class="mj-p">Por ejemplo, de FTMO, FundedNext u Orion. Algunas tienen normas sobre lo que puedes poner en MetaTrader.</p><div class="mj-acts"><button type="button" class="mj-b" data-fd="no">No</button><button type="button" class="mj-b" data-fd="yes">Sí</button></div></section>`;
    const f = firm(c.firm);
    return `<section class="mj-c cx-fd"><span class="tr-k hl">Cuenta de fondeo</span><h2>Pregunta antes a tu empresa</h2>
      <p class="mj-p">${APP} se conecta con un programa dentro de MetaTrader. No abre operaciones por su cuenta, pero muchas empresas lo tratan como un robot (EA). <b>Si la tuya no lo permite, podrías perder la cuenta.</b></p>
      <label class="field"><span>¿Qué empresa es?</span><select class="input" data-fdfirm><option value="">Elige la tuya</option>${FIRMS.map(x => `<option value="${x.k}"${c.firm === x.k ? " selected" : ""}>${esc(x.n)}</option>`).join("")}<option value="otra"${c.firm === "otra" ? " selected" : ""}>Otra</option></select></label>
      ${f ? `<div class="cx-fn" role="status"><p><b>${esc(f.n)}.</b> ${esc(f.t)} <a href="${esc(f.u)}" target="_blank" rel="noopener">Ver su norma</a></p><small>Mirado el ${SEEN}. Puede haber cambiado: vale lo que te conteste tu empresa.</small></div>` : c.firm === "otra" ? `<div class="cx-fn" role="status"><p>Busca «EA» o «Expert Advisor» en sus normas y, si no queda claro, pregúntale.</p></div>` : ""}
      <div class="cx-fq"><span class="tr-k">Lo que puedes escribirle</span><p>${esc(ASK.es)}</p><div class="mj-acts"><button type="button" class="mj-b" data-fdcopy="es">Copiar</button><button type="button" class="mj-b" data-fdcopy="en">Copiar en inglés</button></div></div>
      <div class="mj-acts"><button type="button" class="mj-b pri" data-fd="ok">Ya me han dicho que sí</button><button type="button" class="mj-b" data-fd="">Volver</button></div>
      <p class="mj-sm">Mientras te contestan, puedes <button type="button" class="cx-ln" data-cxup>subir el archivo de tu historial</button>: no hay que poner ningún programa. ${APP} no tiene relación con estas empresas.</p></section>`;
  }
  /* set(cambios): lo guarda y repinta quien lo usa */
  function bind(root, set, say) {
    root.querySelectorAll("[data-fd]").forEach(b => b.onclick = () => set({ fund: b.dataset.fd || null }));
    const s = root.querySelector("[data-fdfirm]"); if (s) s.onchange = () => set({ firm: s.value });
    root.querySelectorAll("[data-fdcopy]").forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(ASK[b.dataset.fdcopy]); say("Copiado"); } catch (e) { const p = root.querySelector(".cx-fq p"), r = document.createRange(); p.textContent = ASK[b.dataset.fdcopy]; r.selectNodeContents(p); getSelection().removeAllRanges(); getSelection().addRange(r); say("Selecciónalo y cópialo"); } });
  }
  G.TkFondeo = { FIRMS, ASK, SEEN, need, firm, card, bind };
  if (typeof module !== "undefined") module.exports = G.TkFondeo;
})(typeof window !== "undefined" ? window : globalThis);
