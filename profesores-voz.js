/* Tickora · la voz de los profesores (22-dic-2026)
   Cómo hablan: cada uno con su carácter, y un tono que cambia según el tema y según las veces que ya se ha hablado de lo mismo.
   Solo frases; las cuentas y las decisiones están en profesores-motor.js. Deja todo en globalThis.TkProfesVoz.

   Carácter   cercano: Mente. Pregunta, escucha y explica. · serio: Riesgo, y siempre que se siga operando tras el límite del día.
   Nivel      0: primera vez, lo cuenta y explica por qué pasa · 1: lo recuerda y lo compara · 2: habla en serio, corto y claro
              3: deja de repetirse y propone cambiar la manera de trabajarlo (y se puede decir que no)
   Límites    nunca insulta, ni ridiculiza, ni mete miedo, ni promete dinero. Se critica lo que se hizo, no a la persona.
              Son programas: no dicen que sean personas ni se inventan años de experiencia. */
(function (G) {
  "use strict";
  /* nombres para que cada profesor sea reconocible. En el chat no se pone «Bot» (lo pidió el dueño): se dice al activarlos y si alguien lo pregunta */
  const NOMBRE = { mente: "Vera", riesgo: "Bruno", entrada: "Leo", salida: "Nora", analisis: "Hugo" };
  const SERIO = new Set(["pasas", "subes", "sinstop", "mueves", "limite"]);
  const tono = k => SERIO.has(k) ? "serio" : "cercano";

  /* cómo empieza. Hay varias para no empezar siempre igual */
  const ABRE = {
    cercano: [
      ["Oye, ¿tienes un minuto? Quiero comentarte una cosa.", "He estado mirando tus operaciones y hay algo que me ha llamado la atención.", "Quiero enseñarte algo que quizá no has visto."],
      ["Vuelvo con algo que ya hablamos, porque creo que merece otra vuelta.", "¿Te acuerdas de lo que hablamos? Ha vuelto a pasar."],
      ["Hoy te voy a hablar más en serio, porque te lo debo.", "Voy a hablarte sin rodeos: esto ya no es un despiste."],
      ["No te voy a repetir lo mismo otra vez. Si ya lo hemos hablado varias veces y sigue pasando, hay que cambiar la manera de trabajarlo."]
    ],
    serio: [
      ["Quiero hablar contigo de una operación. Es de las que importan.", "Para un momento, que esto no lo quiero dejar pasar."],
      ["Otra vez el mismo tema, y no lo voy a dejar pasar.", "Esto ya lo hemos hablado, así que voy más al grano."],
      ["Te lo digo claro, porque me importa que mejores: esto se tiene que acabar.", "Hoy no hay rodeos. Ya son varias veces y sigue igual."],
      ["No te voy a dar otra charla. Ya sabes lo que pienso, y repetirlo no lo está arreglando."]
    ]
  };
  /* cuando va a mejor, el tono baja aunque haya vuelto a pasar */
  const MEJOR = { cercano: "Ha vuelto a pasar, pero no vengo a reñirte: vas a mejor.", serio: "Esta vez has fallado, pero te reconozco una cosa: vas a mejor." };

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
    mueves: { por: "Cuando pusiste ese stop estabas pensando. Cuando lo alejaste, ya estabas dentro y mirando la pérdida.", corto: "El stop se decide antes de entrar, no cuando duele.", cuenta: (b, n) => `de tus ${n} operaciones con stop, en ${b} lo alejaste` }
  };

  const BIEN = { cercano: ["Esto también hay que decirlo cuando sale bien.", "Hoy vengo con una buena."], serio: ["Bien hecho. Así se trabaja.", "Hoy no tengo nada que corregirte, y me gusta decirlo."] };
  const OK = { cercano: "Quería ser quien te lo dijera: lo has conseguido.", serio: "Me puse serio con esto y has respondido. Está hecho." };
  const NO = { cercano: ["Vamos a cambiar algo. Y no eres tú: es la regla.", "Otra regla que no encaja contigo. Vale, ya sabemos algo más de ti."], serio: ["Esta regla no te está frenando, así que la cambiamos.", "Dos reglas y sigue pasando. Vamos a buscar una más fácil de cumplir."] };
  /* la pregunta de los niveles 2 y 3 */
  const VERDAD = { cercano: "Cuéntame la verdad, sin adornos: ¿qué pasó esta vez?", serio: "Dime la verdad: ¿qué pasó esta vez?" };
  const FRENO = { con: ["¿Qué te frena para cumplir tu regla?", ["Quiero otra regla", "Se me olvida", "No lo veo tan grave"]], sin: ["¿Cómo quieres que lo hagamos?", ["Dame una regla", "No lo veo tan grave", "Dejarlo por ahora"]] };

  /* respuestas escritas con sus palabras: si se entienden, valen como el botón */
  const PISTAS = [[/recuper|revancha|venganza|dinero de vuelta|rabia|enfad|cabre/, /^queria recuperar|^no queria perder/], [/\bclar(a|o|isim[ao])\b|\bbuena\b|oportunidad|se\w* (?:muy )?bien\b|parecia/, /clara|buena/], [/aburr|sin nada que hacer/, /aburria/], [/racha|iba ganando/, /racha/], [/olvid|no me acorde/, /olvid/], [/no me di cuenta|despist|sin querer/, /di cuenta/], [/\ba ojo\b|no lo calcul/, /a ojo/], [/mas aire|margen/, /aire/], [/mal puesto/, /mal puesto/], [/\bno (lo )?se\b|ni idea/, /^no lo se$|no sabia donde/], [/no (es|lo veo) (tan )?(grave|para tanto)|exager/, /tan grave/], [/otra regla|cambiar (la|de) regla/, /otra/], [/^(si|vale|ok|okey|venga|dale|de acuerdo|claro|probemos|la pruebo|hecho)\b/, /^la pruebo$|^si superado$|^dame una regla$/], [/^(no|prefiero|mejor) (otra|esa no)|^no$|^otra$/, /^prefiero otra$|^todavia no$/]];

  G.TkProfesVoz = { NOMBRE, tono, ABRE, MEJOR, F, BIEN, OK, NO, VERDAD, FRENO, PISTAS };
})(typeof globalThis !== "undefined" ? globalThis : this);
