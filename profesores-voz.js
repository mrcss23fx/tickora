/* Tickora · la voz de los profesores (22-dic-2026)
   Cómo hablan: cada uno con su carácter, y un tono que cambia según el tema y según las veces que ya se ha hablado de lo mismo.
   Solo frases; las cuentas y las decisiones están en profesores-motor.js. Deja todo en globalThis.TkProfesVoz.

   Carácter   cada profesor tiene el suyo, en VOZ. · firme: siempre que se siga operando tras el límite del día.
   Nivel      0: primera vez, lo cuenta y pregunta; por qué pasa, al contestar · 1: lo recuerda y lo compara · 2: habla en serio, corto y claro
              3: deja de repetirse y propone cambiar la manera de trabajarlo (y se puede decir que no)
   Límites    nunca insulta, ni ridiculiza, ni mete miedo, ni promete dinero. Se critica lo que se hizo, no a la persona.
              Son programas: no dicen que sean personas ni se inventan años de experiencia. */
(function (G) {
  "use strict";
  /* nombres para que cada profesor sea reconocible. En el chat no se pone «Bot» (lo pidió el dueño): se dice al activarlos y si alguien lo pregunta */
  const NOMBRE = { mente: "Vera", riesgo: "Bruno", entrada: "Leo", salida: "Nora", analisis: "Hugo" };
  const SERIO = new Set(["pasas", "subes", "sinstop", "mueves", "limite", "aguantas"]);
  const tono = k => SERIO.has(k) ? "serio" : "cercano";

  /* la primera vez se presentan. de: su tema · hago: en qué ayudan · corto: si escribe otro profesor cuando ya se conoce a uno */
  const HOLA = {
    mente: { de: "tu profesora de Mente", hago: "Voy a estar contigo en lo que pasa por dentro cuando operas: las prisas, los días malos, saber parar a tiempo." },
    riesgo: { de: "tu profesor de Riesgo", hago: "Voy a cuidar contigo lo que te mantiene en el juego: el tamaño, el stop y no arriesgar más de lo tuyo. Soy directo, pero siempre a tu favor." },
    entrada: { de: "tu profesor de Entrada", hago: "Te voy a ayudar a entrar cuando toca: ni antes de tiempo, ni persiguiendo el precio, ni fuera de tu estrategia." },
    salida: { de: "tu profesora de Salida", hago: "Te voy a ayudar con lo más difícil de operar: cuándo dejar correr una buena y cuándo cortar una mala." },
    analisis: { de: "tu profesor de Análisis", hago: "Te voy a ayudar a leer el gráfico antes de entrar: hacia dónde va, qué señales son tuyas y cuáles no." }
  };
  const HOLA_FIN = "Te escribiré cuando vea algo que te pueda servir. Y si me necesitas antes, escríbeme.";

  /* la voz de cada uno. Todos tienen la misma información; cambia cómo la dicen:
       mente (Vera): cálida, pregunta y escucha · riesgo (Bruno): pocas palabras, directo · entrada (Leo): enérgico, habla de esperar el momento
       salida (Nora): tranquila y precisa · analisis (Hugo): curioso, le gusta enseñar lo que ha visto
       firme: Mente y Salida cuando el tema es de riesgo (seguir tras el límite, aguantar pérdidas) */
  const AREA = { limite: "firme", aguantas: "firme", prisa: "mente", demas: "mente", cansado: "mente", horario: "mente", pasas: "riesgo", subes: "riesgo", sinstop: "riesgo", mueves: "riesgo", cortas: "salida", miedo: "salida", persigues: "entrada", sinestr: "entrada", noconf: "entrada", news: "entrada", contra: "analisis", fakesig: "analisis", htf: "analisis" };
  const VOZ = {
    mente: {
      abre: [["Oye, ¿tienes un minuto? Quiero comentarte una cosa.", "He estado mirando tus operaciones y hay algo que me ha llamado la atención.", "Quiero enseñarte algo que quizá no has visto."], ["Vuelvo con algo que ya hablamos, porque creo que merece otra vuelta.", "¿Te acuerdas de lo que hablamos? Ha vuelto a pasar."], ["Hoy te voy a hablar más en serio, porque te lo debo.", "Voy a hablarte sin rodeos: esto ya no es un despiste."], ["No te voy a repetir lo mismo otra vez. Si sigue pasando, hay que cambiar la manera de trabajarlo."]],
      mejor: "Ha vuelto a pasar, pero no vengo a reñirte: vas a mejor.", gracias: "Gracias por decírmelo tal cual. No es fácil.", verdad: "Cuéntame la verdad, sin adornos: ¿qué pasó esta vez?",
      bien: ["Esto también hay que decirlo cuando sale bien.", "Hoy vengo con una buena."], ok: "Quería ser quien te lo dijera: lo has conseguido.", no: ["Vamos a cambiar algo. Y no eres tú: es la regla.", "Otra regla que no encaja contigo. Vale, ya sabemos algo más de ti."],
      saludo: "Aquí estoy. ¿Qué tal llegas hoy?", propone: "Te propongo una cosa. ¿Te animas a probarla?" },
    riesgo: {
      abre: [["Una cosa, y es de las que importan.", "Para un momento. Esto no lo quiero dejar pasar."], ["Otra vez el mismo tema.", "Esto ya lo hemos hablado. Voy al grano."], ["Te lo digo claro, porque me importa que mejores: esto se tiene que acabar.", "Hoy no hay rodeos. Ya son varias veces y sigue igual."], ["No te voy a dar otra charla. Ya sabes lo que pienso, y repetirlo no lo está arreglando."]],
      mejor: "Has fallado, pero te reconozco una cosa: vas a mejor.", gracias: "Bien. Así, sin excusas, se puede trabajar.", verdad: "Dime la verdad: ¿qué pasó esta vez?",
      bien: ["Bien hecho. Así se trabaja.", "Hoy no tengo nada que corregirte, y me gusta decirlo."], ok: "Me puse serio con esto y has respondido. Está hecho.", no: ["Esta regla no te está frenando. La cambiamos.", "Dos reglas y sigue pasando. Buscamos una más fácil de cumplir."],
      saludo: "Dime.", propone: "Ponle una regla. Esta:" },
    entrada: {
      abre: [["¡Ey! Quiero que miremos una entrada juntos.", "He repasado tus entradas y hay una que quiero comentar contigo."], ["Volvemos al tema de las entradas, que ha salido otra.", "Otra de las que hablamos. Vamos a verla."], ["Hoy me pongo serio, que ya son varias iguales.", "Esto se está haciendo costumbre, y las costumbres cuestan."], ["Ya te lo he contado de varias maneras y no está funcionando. Vamos a probar otra cosa."]],
      mejor: "Se te ha colado una, pero vas a mejor, y se nota.", gracias: "Eso es, dicho sin adornos. Con eso ya se puede trabajar.", verdad: "Venga, sin adornos: ¿qué pasó esta vez?",
      bien: ["¡Bien! Esa paciencia es la que buscamos.", "Hoy te toca una buena."], ok: "¡Lo tienes! Esto ya te sale solo.", no: ["Esta regla no nos vale. Cambiamos de jugada.", "Otra que no encaja. No pasa nada, nos queda alguna."],
      saludo: "¡Hola! Dime, ¿qué miramos?", propone: "¿Probamos esto en las próximas?" },
    salida: {
      abre: [["Con calma: quiero repasar contigo cómo cerraste una.", "Me he fijado en una de tus salidas."], ["Ha vuelto a pasar con una salida. Lo vemos despacio.", "Retomo algo que dejamos a medias, porque se ha repetido."], ["Hoy voy a ser muy clara, porque los números ya lo son.", "Esto ya no es una salida suelta. Es tu forma de salir, y se puede cambiar."], ["Ya lo hemos mirado varias veces y sigue igual. Dejemos de explicarlo y cambiemos el método."]],
      mejor: "Una a medias, sí. Pero el conjunto va a mejor.", gracias: "Eso ayuda mucho. Ahora sabemos dónde mirar.", verdad: "Sin prisa y sin adornos: ¿qué pasó esta vez?",
      bien: ["Una salida como estaba escrita. Así.", "Hoy traigo algo bueno, y con números."], ok: "Los números lo dicen: lo has conseguido.", no: ["La regla no está sirviendo. La cambiamos sin drama.", "Tampoco era esta. Vamos a afinar un poco más."],
      saludo: "Hola. Cuéntame.", propone: "Prueba esto en las próximas y lo medimos." },
    analisis: {
      abre: [["He encontrado algo curioso en tus gráficos.", "Mira esto, que es interesante."], ["¿Recuerdas lo que vimos? He encontrado otra igual.", "Otra que se parece mucho a la que comentamos."], ["Ya tengo suficientes ejemplos para decírtelo en serio.", "Cuando algo sale tantas veces, deja de ser casualidad."], ["Te lo he enseñado varias veces y sigue pasando. Igual es que hay que mirarlo de otra manera."]],
      mejor: "Ha salido otra, pero cada vez hay menos. Vas a mejor.", gracias: "Buen dato, y bien visto. Eso explica mucho.", verdad: "Me interesa saberlo de verdad: ¿qué pasó esta vez?",
      bien: ["Bien leído. Da gusto verlo.", "Hoy te enseño una bien hecha, que también se aprende."], ok: "He mirado y remirado, y ya no sale. Lo has conseguido.", no: ["La regla no cuadra con lo que haces. Cambiamos.", "Tampoco esta. Ya vamos descartando, que es otra forma de avanzar."],
      saludo: "Hola. ¿Qué quieres que miremos?", propone: "Un experimento para las próximas. ¿Te apetece?" },
    firme: {
      abre: [["Quiero hablar contigo de una operación. Es de las que importan.", "Para un momento, que esto no lo quiero dejar pasar."], ["Otra vez el mismo tema, y no lo voy a dejar pasar.", "Esto ya lo hemos hablado, así que voy más al grano."], ["Te lo digo claro, porque me importa que mejores: esto se tiene que acabar.", "Hoy no hay rodeos. Ya son varias veces y sigue igual."], ["No te voy a dar otra charla. Repetirlo no lo está arreglando."]],
      mejor: "Esta vez has fallado, pero te reconozco una cosa: vas a mejor.", gracias: "Gracias por decirlo tal cual.", verdad: "Dime la verdad: ¿qué pasó esta vez?",
      bien: ["Bien hecho. Así se trabaja.", "Hoy no tengo nada que corregirte, y me gusta decirlo."], ok: "Me puse seria con esto y has respondido. Está hecho.", no: ["Esta regla no te está frenando, así que la cambiamos.", "Dos reglas y sigue pasando. Vamos a buscar una más fácil de cumplir."],
      saludo: "Aquí estoy.", propone: "Vamos a ponerle una regla. ¿La pruebas?" }
  };
  const voz = k => VOZ[AREA[k]] || VOZ.mente;

  /* por fallo. por: por qué pasa y por qué importa (nivel 0) · corto: la idea en una frase (nivel 2) · cuenta(b, n, gap)
     luego: cuándo se mira si la regla funciona (las mismas veces que en mejorar-motor.js) */
  const F = {
    prisa: { luego: "Cuando pierdas 10 veces más", por: "Justo después de perder, cualquier vela parece una oportunidad. Muchas veces no es la entrada la que te llama, son las ganas de dejar el día como estaba.", corto: "Una pérdida es parte del trabajo. La que viene después con prisa, no.", cuenta: (b, n, g) => `de las ${n} veces que has perdido, en ${b} volviste a entrar en menos de ${g} minutos` },
    demas: { luego: "Cuando llegues 5 veces más a tu máximo", por: "Tu máximo lo decidiste con la cabeza fría. Las que vienen después suelen nacer del aburrimiento o de las ganas de más.", corto: "Saber parar también es operar bien.", cuenta: (b, n) => `de los ${n} días que llegaste a tu máximo, en ${b} seguiste` },
    limite: { luego: "Cuando llegues 5 veces más a tu límite", por: "Ese límite lo pusiste tú, con calma, para protegerte de un día como este. Cuando llegas a él ya no estás en tu mejor momento para decidir.", corto: "Un límite que se salta no es un límite.", cuenta: (b, n) => `de los ${n} días que llegaste a tu límite, en ${b} seguiste operando` },
    cansado: { luego: "Cuando pasen otros 5 días de esos", por: "Hay días en los que no estás igual, y no pasa nada. Lo que cuenta es darte cuenta y pedirte menos.", corto: "Cuidarte un día malo también es disciplina.", cuenta: (b, n) => `de los ${n} días que llegaste mal, en ${b} operaste como siempre` },
    horario: { por: "Elegiste tus horas porque es cuando mejor lees el mercado. Fuera de ellas se suele entrar por estar, más que por ver algo.", corto: "Tu horario es parte de tu plan, no una sugerencia.", cuenta: (b, n) => `de tus ${n} operaciones, ${b} fueron fuera de tu horario` },
    pasas: { por: "El tamaño es lo único que controlas del todo antes de entrar. Si cambia cada vez, una sola pérdida puede borrar varias buenas.", corto: "Da igual lo buena que parezca: el riesgo es el mismo.", cuenta: (b, n) => `de tus ${n} operaciones, en ${b} arriesgaste más de lo tuyo` },
    subes: { luego: "Cuando operes 10 veces más después de perder", por: "Subir justo después de perder es pedirle a la siguiente que arregle la anterior. Si también falla, el golpe es mucho más grande que el primero.", corto: "La siguiente operación no tiene que pagar la anterior.", cuenta: (b, n) => `de las ${n} veces que operaste después de perder, en ${b} subiste el tamaño` },
    sinstop: { por: "Sin stop no hay plan de salida, solo esperanza. Puede salir bien muchas veces, hasta el día que no.", corto: "Sin stop no se entra. Punto.", cuenta: (b, n) => `de tus ${n} operaciones, ${b} iban sin stop` },
    mueves: { por: "Cuando pusiste ese stop estabas pensando. Cuando lo alejaste, ya estabas dentro y mirando la pérdida.", corto: "El stop se decide antes de entrar, no cuando duele.", cuenta: (b, n) => `de tus ${n} operaciones con stop, en ${b} lo alejaste` },
    cortas: { luego: "Cuando ganes 10 veces más", por: "Cuando una va ganando, lo que pesa es el miedo a devolverlo. Pero si las buenas se quedan a medias y las malas llegan enteras, puedes acertar mucho y aun así perder.", corto: "El objetivo lo puso tu plan. El miedo no cambia el plan.", cuenta: (b, n) => `de tus ${n} ganadoras, ${b} las cerraste antes de tu objetivo` },
    miedo: { luego: "Cuando pierdas 10 veces más", por: "Tu stop ya dice dónde te equivocas. Si te vas antes, sales por cómo te sientes y no por lo que hace el precio.", corto: "Si el stop está bien puesto, deja que haga su trabajo.", cuenta: (b, n) => `de tus ${n} perdedoras, ${b} las cerraste antes de que llegaran al stop` },
    aguantas: { luego: "Cuando pierdas 10 veces más", por: "Aguantar es cambiar una pérdida que habías aceptado por otra que no has decidido. A veces vuelve, y por eso cuesta tanto dejar de hacerlo.", corto: "Tu pérdida máxima se decide antes de entrar. Después solo se cumple.", cuenta: (b, n) => `de tus ${n} perdedoras, en ${b} perdiste bastante más de lo que habías aceptado` },
    persigues: { luego: "Cuando hagas 20 entradas más", por: "Un precio que ya ha corrido parece más seguro, y es al revés: tu stop queda lejos o mal puesto, y muchos ya están saliendo.", corto: "Si el tren ya ha salido, se espera al siguiente.", cuenta: (b, n) => `de tus ${n} entradas, en ${b} el precio ya se había ido` },
    sinestr: { luego: "Cuando hagas 20 entradas más", por: "Cada entrada que no es de las tuyas ensucia lo demás: pierdes dinero y encima no sabes si tu estrategia funciona.", corto: "Si no es de las tuyas, no es tuya. Se deja pasar.", cuenta: (b, n) => `de tus ${n} entradas anotadas, ${b} no eran de tu estrategia` },
    contra: { luego: "Cuando hagas 20 entradas más", por: "Ir contra el movimiento puede ser una estrategia. Lo malo es hacerlo porque parece que ya ha subido o bajado demasiado.", corto: "Que haya corrido mucho no significa que vaya a girar.", cuenta: (b, n) => `de tus ${n} entradas, ${b} iban en contra del movimiento` },
    noconf: { por: "Entrar antes de la confirmación es adivinar. A veces se acierta, y eso anima a repetirlo.", corto: "Perderte una no cuesta nada. Entrar mal, sí.", cuenta: (b, n) => `de tus ${n} operaciones, en ${b} marcaste que entraste sin confirmación` },
    news: { por: "Justo después de una noticia el precio salta sin rumbo claro, y los stops se ejecutan peor de lo que esperas.", corto: "Los primeros minutos tras una noticia se miran, no se operan.", cuenta: (b, n) => `de tus ${n} operaciones, en ${b} marcaste que entraste tras una noticia` },
    fakesig: { por: "Con ganas de operar, el ojo encuentra señales en todas partes. Por eso hace falta una lista de condiciones que no dependa de las ganas.", corto: "Una señal a la que le falta algo no es tu señal.", cuenta: (b, n) => `de tus ${n} operaciones, en ${b} marcaste que la señal no era buena` },
    htf: { por: "Lo que en 5 minutos parece una subida puede ser solo un rebote dentro de una caída más grande.", corto: "Primero el gráfico grande. Después, el tuyo.", cuenta: (b, n) => `de tus ${n} operaciones, en ${b} marcaste que no miraste el gráfico grande` }
  };

  /* la pregunta de los niveles 2 y 3 */
  const FRENO = { con: ["¿Qué te frena para cumplir tu regla?", ["Quiero otra regla", "Se me olvida", "No lo veo tan grave"]], sin: ["¿Cómo quieres que lo hagamos?", ["Dame una regla", "No lo veo tan grave", "Dejarlo por ahora"]] };

  /* respuestas escritas con sus palabras: si se entienden, valen como el botón */
  const PISTAS = [[/miedo|nervios|asust|agobi/, /^miedo a/], [/girar|gir(o|aba|aria)\b/, /gira/], [/volver|volviera|se recuperara/, /volviera/], [/escapa|perdermela|me la perdia|fomo/, /escapaba/], [/prisa/, /prisa/], [/recuper|revancha|venganza|dinero de vuelta|rabia|enfad|cabre/, /^queria recuperar|^no queria perder/], [/\bclar(a|o|isim[ao])\b|\bbuena\b|oportunidad|se\w* (?:muy )?bien\b|parecia/, /clara|buena/], [/aburr|sin nada que hacer/, /aburria/], [/racha|iba ganando/, /racha/], [/olvid|no me acorde/, /olvid/], [/no me di cuenta|despist|sin querer/, /di cuenta/], [/\ba ojo\b|no lo calcul/, /a ojo/], [/mas aire|margen/, /aire/], [/mal puesto/, /mal puesto/], [/\bno (lo )?se\b|ni idea/, /^no lo se$|no sabia donde/], [/no (es|lo veo) (tan )?(grave|para tanto)|exager/, /tan grave/], [/otra regla|cambiar (la|de) regla/, /otra/], [/^(si|vale|ok|okey|venga|dale|de acuerdo|claro|probemos|la pruebo|hecho)\b/, /^la pruebo$|^si superado$|^dame una regla$/], [/^(no|prefiero|mejor) (otra|esa no)|^no$|^otra$/, /^prefiero otra$|^todavia no$/]];

  /* palabras que se pueden preguntar. Explicaciones cortas, sin decir qué hacer con el dinero */
  const PALABRAS = [
    [/^(una |la |1 )?r$|\berre\b/, "1 R es lo que decides arriesgar en una operación. Si arriesgas 50 y ganas 100, has ganado 2 R. Sirve para comparar tus operaciones sin mirar el dinero."],
    [/drawdown|caida (de|maxima)|retroceso de la cuenta/, "Es cuánto baja tu cuenta desde su punto más alto hasta el más bajo. Dice lo duro que ha sido el camino, no solo cómo acabó."],
    [/stop( loss)?$/, "El stop es el precio donde aceptas que te has equivocado y la operación se cierra sola. Se decide antes de entrar."],
    [/take profit|objetivo$|^tp$/, "El objetivo es el precio donde la operación se cierra con ganancia. Ponerlo antes evita decidirlo con los nervios."],
    [/break ?even|punto de entrada/, "Es mover el stop al precio de entrada para no perder si se da la vuelta. A cambio, a veces te saca antes de que la operación funcione."],
    [/spread/, "Es la diferencia entre el precio de compra y el de venta. Se paga en cada operación, y se nota más cuanto más cerca pones el stop."],
    [/apalanca/, "Es mover más dinero del que tienes puesto. Agranda lo que ganas y lo que pierdes, y por eso manda el tamaño, no el apalancamiento."],
    [/fomo/, "Es el miedo a quedarse fuera. Se nota porque entras por lo que ya se ha movido el precio, no porque se cumpla tu estrategia."],
    [/sobreoper|overtrad/, "Es hacer más operaciones de las que pide tu plan. Suele venir del aburrimiento o de querer recuperar."],
    [/deslizamiento|slippage/, "Es cuando la orden se ejecuta a un precio peor del que pediste. Pasa sobre todo con noticias o cuando el mercado va muy rápido."],
    [/confirmacion/, "Es la señal que tu estrategia pide antes de entrar, por ejemplo que la vela cierre. Esperarla evita adivinar."],
    [/tendencia/, "Es la dirección que lleva el precio en general. Se ve mejor en el gráfico grande que en el de 5 minutos."],
    [/expectativa|esperanza matematica/, "Es lo que ganas o pierdes de media por operación. Con pocas operaciones cambia mucho, así que no te fíes de ella al principio."],
    [/ratio|riesgo beneficio/, "Es cuánto puedes ganar por cada parte que arriesgas. Con 2 a 1, si aciertas la mitad de las veces, ya sales ganando."]
  ];
  /* de qué profesor es cada tema */
  const TEMAS = [["riesgo", /\b(lotes?|lotaje|tamano|riesgo|arriesg\w+|stop|apalanca\w*)\b/], ["salida", /\b(salir|salidas?|cerrar(la|las)?|cierro|objetivos?|ganadoras|aguantar?|take profit)\b/], ["entrada", /\b(entrar|entradas?|confirmacion|estrategias?|persig\w+)\b/], ["analisis", /\b(analisis|analizar|tendencia|graficos?|senal|soportes?|resistencias?|zonas?)\b/], ["mente", /\b(paciencia|disciplina|nervios|emocion\w*|cabeza|psicologia|cansad\w+|parar|horario|ansiedad)\b/]];

  G.TkProfesVoz = { NOMBRE, HOLA, HOLA_FIN, tono, VOZ, voz, F, FRENO, PISTAS, PALABRAS, TEMAS };
})(typeof globalThis !== "undefined" ? globalThis : this);
