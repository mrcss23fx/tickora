# Tickora: guía para Claude

Tickora es un diario de trading en español centrado en la psicología y la disciplina («Disciplina antes que dinero»).
Es una app web estática servida por GitHub Pages desde este repositorio (https://mrcss23fx.github.io/tickora/), con Supabase detrás.

**Contexto completo:** documento `claude/traspaso-tickora.md` del proyecto «Trading» de claude.ai (y los demás `claude/*.md` de ese proyecto). Léelo antes de cambiar nada. Si no lo ves, pídeselo al dueño.

## Cómo hablar con el dueño
- Siempre en español, con palabras sencillas y ejemplos; nada de jerga técnica.
- Al terminar, explica en pocas líneas qué ha cambiado y cómo probarlo.
- En diseño, enseña bocetos (móvil y ordenador) para elegir.
- Decide por cómo funciona mejor para todo el mundo y explica por qué; no lo hagas solo porque te lo pida él.
- Lo que pida «como TradingView» debe funcionar igual que en TradingView (función, campos y orden), con el aspecto de Tickora.

## Normas que no se rompen
- Nunca escribir contraseñas ni iniciar sesión en sus cuentas.
- No crear cuentas.
- No buscar otra vía si se rechaza un permiso.
- **Nunca ejecutar operaciones, ni en demo.** Se prueba con un MT5 falso o con SQL que se deshace.
- Operar desde Tickora: solo demo por defecto (`PermitirCuentaReal=false`), `LoteMaximo` y nunca sin stop. Elegir una cuenta de verdad en el selector **no** activa operar en MT5.
- Claves del servidor (push/VAPID, cron) solo en `public.app_secrets`; nunca en el cliente, salvo la pública VAPID.
- Este repositorio es **público**: sin datos personales (correos, números de cuenta, id de usuario).
- Contenido:
  - nada de consejo de inversión;
  - las frases del día no se atribuyen a personas reales;
  - no usar estrategias de usuarios sin permiso;
  - empresas de fondeo: solo nombres, sin logos, con el aviso de que no hay relación.
- Diseño:
  - se juzga el proceso (en R), no el dinero;
  - rojo y verde solo en sitios concretos;
  - nada de naranja (salvo el semáforo y el impacto medio de las noticias);
  - nada de emojis como iconos.
- Sin IA de pago (LLM) hasta que haya presupuesto.

## Estructura
- `index.html`: núcleo, estado `S`, vistas `V.*`, cuentas, menús (`NAV`, `NAV_APPS`), `window.TKAPP` (lo que usan los demás archivos).
- `progreso.js`: las 3 páginas de Progreso (Disciplina, Tu mente, Números). Solo coloca las secciones; cada una la calcula su archivo de siempre (`disciplina()` en `index.html`, `numeros()` y `estudio()` en `extra2.js`, `tkInforme` en `extra11.js`, y las vistas de `extra.js`, `extra4`, `extra5`, `extra7` y `extra13`).
- `hoy.js`: la página «Mi día» (`#hoy`) con sus tres momentos (antes, mientras, al cerrar). Inicio (`#inicio`) es aparte y conserva sus diseños de siempre (`extra9.js`, `extra2.js` y `extra15.js`): el dueño pidió recuperarlos, no los juntes otra vez.
  - Los textos de consejo están juntos arriba, en `window.tkHoyTxt`: cada uno dice qué pasó, por qué importa y qué hacer la próxima vez. Nada de frases vacías.
  - Las piezas las calculan `hoyParts(D)` e `infParts(dia)` en `extra2.js`.
  - Huecos para «Mejorar»: `window.tkMejorarHoy("antes" | "mientras" | "cierre")` devuelve una tarjeta o `""`; `window.tkMejorarBind(raiz)` activa sus botones.
  - `#informe` abre esta página por «Al cerrar»; `#informe/AAAA-MM-DD` abre ese día. Los estilos llevan el prefijo `.hw-`.
- `mejorar-motor.js` (solo cuentas, con `tests/mejorar.test.js`) y `mejorar.js`: «Mejorar», el entrenador (`#mejorar`, ejercicio en `#mejorar/entrenar`). Es el único sitio que dice en qué centrarse: no vuelvas a crear «focos» ni «retos» aparte. Guarda en `docs` (`mejorar/ahora`). Hechas las cinco partes. Lo de Salida, Entrada y Análisis se saca de las velas (`barFacts`, guardado en el navegador en `tk-mjv`), de la estrategia marcada y del detective; cortar ganadoras o ir a contracorriente solo es un fallo si de verdad cuesta. Usa las piezas de Disciplina (`.tr-ms`, `.tr-k`, `.tr-lv`, barras moradas): antes de publicar una página, compárala con una ya publicada, una al lado de la otra.
- `extra*.js`: vistas por tandas; `extra2.css`: estilos nuevos, que se añaden al final.
- `grafico*.js`: el gráfico, sobre KLineChart 10.1.0 desde jsDelivr.
  - `grafico.js`: núcleo, herramientas, backtesting y velas públicas.
  - `grafico2.js`: práctica y órdenes.
  - `grafico3.js`: franja del eje y barra de abajo.
  - `grafico4.js`: MT5.
  - `grafico5.js`: ajustes de dibujos y cursores.
- `retos.js`: motor de retos de fondeo (`tests/retos.test.js`). `indicadores.js`, `mercados.js`, `reglas.js`, `alertas.js`, `analizador.js`.
- `profesores.js`: «Tus profesores» (`#profesores`, `#profesores/mente`…), el chat dentro de la app. **En prueba**: solo existe para quien tiene `docs` › `profes` › `cfg.prueba`; para los demás no hay página ni menú, y no se cargan ni el cerebro ni la voz. Escriben con Tickora abierta (se mira cada 3 minutos); todavía no hay avisos al móvil ni WhatsApp. Las reglas que se eligen en el chat se guardan en «Mejorar» con `window.tkMejorarApi`. La versión de los dos archivos que carga es su constante `VER`: súbela al cambiarlos.
  - Un mensaje se guarda entero y se pinta en globos, uno por párrafo (`partes()`); los nuevos salen de uno en uno. Las caras son dibujos propios (`CARA`), no fotos ni emojis.
  - **Sin publicar hasta que el dueño lo diga** (22-dic-2026): vive en la rama `claude/project-thread-7n8z10`.
- `profesores-motor.js`: el cerebro de los profesores (decide si hay algo que decir, qué y qué se contesta).
  - La primera vez se presentan (`hola()`, y `Z.HOLA` en la voz), una sola vez cada uno: al activarlos, solo el de lo que más cuesta; los demás, al abrir su chat o al escribir por primera vez. En cualquier momento se les puede preguntar «¿Cómo voy?», «¿Qué mejoro?» y «¿Cuál es mi regla?» (`contesta()`), y muchas más cosas con sus palabras (`IDEAS`, `SOBRE`, `Z.PALABRAS`, `Z.TEMAS`): sin IA, si no hay datos se dice y si no es lo suyo manda a otro profesor. Lo que se añada, con su frase en `tests/profesores.test.js`.
  - `profesores-voz.js`: cómo hablan. cada uno con su carácter en `VOZ` (Vera, Mente, cercana; Bruno, Riesgo, serio; Leo, Entrada; Nora, Salida; Hugo, Análisis); el tono cambia según las veces que se ha hablado de lo mismo y baja si la persona mejora. Nunca insultan ni dicen ser personas. En el chat no va la etiqueta «Bot» (lo pidió el dueño): se avisa de que son un programa al activarlos, y lo dicen si se les pregunta.
  - Los números salen de `mejorar-motor.js`; las reglas son las de `mejorar.js` (un test avisa si se separan).
  - `supabase/functions/profesores/servidor.mjs` prepara los datos de una persona en el servidor (sin publicar; no tiene velas, así que allí no se habla de lo que sale de ellas). En el servidor se pasa siempre `tz`: la hora de la persona.
  - Descanso y ánimo nunca salen por WhatsApp. Sin permiso (`docs` › `profes` › `cfg.on`) no se escribe a nadie.
- `mt5/`: programa puente `Tickora.mq5` (2.21) e instaladores.
- `supabase/functions/velas/servidor.ts`: velas públicas (Dukascopy y Yahoo).
- `tests/`: tests de Node (GitHub Actions «Tests»).
- `pruebas/`: pruebas de Playwright (lee `pruebas/LEEME.md`).

### Cuentas (desde el 14-dic-2026)
- La práctica también son cuentas:
  - `p:live`: práctica en directo;
  - `p:<id de la sesión>`: cada reto de práctica;
  - `p:bt`: backtesting, con las sesiones dentro.
- El selector de arriba (`acctSwitch`, `setAcct`) filtra todas las páginas. «Todas las cuentas» son solo las de verdad.
- Funciones: `pracList`, `pracTrades`, `isPrac`, `realSel`, `saveTradeReview`, `tkUseAcct(clave, ruta)`.
- No vuelvas a crear páginas «de práctica» aparte: atajos sí, copias no.

## Cómo publicar un cambio
1. Sube el número `?v=` de cada archivo cambiado en `index.html`; si no, la caché del navegador sirve el antiguo.
2. Prueba con Playwright: `pruebas/`, servidor local en el puerto 8123.
3. Commit con este autor y estos dos trailers:
   ```
   git -c user.name="mrcss23fx" -c user.email="mrcss23fx@users.noreply.github.com" commit -m "Mensaje en español que diga qué cambia para el usuario

   Co-Authored-By: Claude <noreply@anthropic.com>
   Claude-Session: <enlace de la sesión>"
   git -c push.negotiate=true push -q origin main
   ```
4. Comprueba `gh api "repos/mrcss23fx/tickora/actions/runs?head_sha=<sha>"`: «Tests» y «pages build and deployment» deben salir `success`.

### Función `velas` (Supabase)
- Su `index.ts` solo importa `servidor.ts` desde `raw.githubusercontent.com/mrcss23fx/tickora/<commit>/supabase/functions/velas/servidor.ts`.
- Para publicarla: sube el commit, cambia el hash en `index.ts` y despliega con `verify_jwt: true`.
- Ahora apunta a `579df7507e0a5dff4a1fc4967ecbc4e0ffb75b63` (v13).

## Pruebas
- Servidor: `(cd <repo> && (nohup python3 -m http.server 8123 >/tmp/srv.log 2>&1 &))`. Se para entre respuestas: arráncalo en la misma orden que la prueba.
- `pruebas/harness.js` simula Supabase y las velas.
- Ejecuta las de lo que toques y, además, `t-cuentas`, `t-cuentas2`, `t-touch`, `t-land`, `t-btbar` y `t-btview`.

### Progreso (desde el 22-dic-2026)
- Tres páginas con secciones: `#progreso/errores`, `#mente/emociones`, `#rendimiento/curva`… Las direcciones antiguas (`#errores`, `#ahorro`, `#emociones`…) están en `OLD_PAGES` y abren su sección.
- Para saber si una página o sección está a la vista usa `tkOn("errores")`, nunca `location.hash`.
- Un solo periodo para las tres: `progPer()`, `inPer(t)`, `perTxt()`. La práctica cuenta el día en que se practicó, no la fecha de las velas.
- El análisis del backtesting son los Números de la cuenta `p:bt`.

## Siguiente trabajo (al 22-dic-2026)
Partes 1 (Cuentas y Diario), 2 (Progreso) y 3 («Mi día» con el Informe diario dentro, en `hoy.js`) hechas. «Mejorar» publicado con sus cinco partes. Después, la parte 4: tener las reglas en un solo sitio (Plan). El plan está en `claude/simplificar-tickora.md` y `claude/traspaso-tickora.md`.
Antes de empezar, enseña bocetos al dueño y pregúntale qué le pareció «Mi día».
