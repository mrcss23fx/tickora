# Tickora: guía para Claude

**La app se llama Tickstride** desde enero de 2027 (lo eligió el dueño el 2-ene-2027). En todo lo que ve la gente va «Tickstride». «Tickora» queda solo en el repositorio, los comentarios, esta guía, el programa de MetaTrader y los nombres internos (`tk-`, `tickora-hoja:`).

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
  - nada de emojis como iconos;
  - **lo nuevo lleva el mismo diseño que lo que ya hay**: mismos colores (blanco, negro y el morado `#c49dff`), letra, tarjetas (`.tr-ms`, `.tr-lvl`, `.hw-c`) y logo. Antes de publicar, compáralo en una captura con una página ya publicada y enséñaselo al dueño.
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
- `conectar.js`: «Conectar MetaTrader» (`#conectar`, `tests/conectar.test.js`): un paso cada vez, por Mac, Windows o solo móvil, y arriba siempre si está conectado. En Ajustes solo quedan el estado y el botón (`tkConnCard`). Cuando `mt5/Tickora.ex5` (el programa ya compilado) esté en el repositorio, pon `EX5 = true` y desaparece el paso de compilar. Prueba: `pruebas/t-conectar.js`.
- Operaciones sin stop: MetaTrader no manda la R. `fillR` (`index.html`) la calcula con el riesgo del plan y el saldo al entrar, y marca `rEst`; el dinero es siempre el de la cuenta. Prueba: `pruebas/t-sinstop.js`.
- `manual.js`: «Tu manual» (`#manual`, en Progreso). Ordena lo que ya comprobó Mejorar (`window.tkMejorarHist()`) y no guarda nada propio. Las reglas que no sirvieron se quedan. Tests: `tests/manual.test.js` y `pruebas/t-manual.js`.
- `hoja-motor.js` (solo cuentas y dibujo, con `tests/hoja.test.js`) y `hoja.js`: la «Hoja en blanco» de Diario › Notas: escribir, dibujar, velas, niveles, operaciones, gráficos de verdad e imágenes.
  - Es una página más del cuaderno (`docs`, col `page`) con el campo `hoja`; `html` lleva el resumen en texto para el buscador y el Informe. `extra.js` solo la abre (`TK_HOJA.view`, `bind`, `thumb`). «Página de texto» es el editor de siempre.
  - Las cosas de la hoja no se modifican: se cambia una por otra nueva (de ahí sale deshacer). Un tipo nuevo hay que ponerlo en `NUM` (lo que se acepta al abrir), `box`, `draw` y, si hace falta, `handles`.
  - En la hoja, teclear ya es escribir (no hay atajos de una letra) y doble toque en un hueco escribe ahí. Arriba va el aspecto (`.hj-opt`); lo que se hace con lo elegido va a su lado (`.hj-act`). Las 7 herramientas (Elegir, Lápiz, Goma, Texto, Formas, Analizar y Añadir) tienen que caber a la vista en el móvil: lo nuevo va dentro de «Analizar» o «Añadir».
  - Mientras la hoja está abierta, `render()` no repinta la página. Pruebas: `pruebas/t-basica.js` (lo básico) y `pruebas/t-hoja.js`.
- `hoja-dib.js`: las herramientas de análisis de la hoja **son las del gráfico**. Pide las figuras a la misma función (`createPointFigures`) y las pasa a SVG; la ventana de ajustes también es la del gráfico (`window.TkDrawSettings`, de `grafico5.js`). Una herramienta nueva en `GROUPS` (`grafico.js`) aparece sola en «Analizar».
  - Un dibujo es `{ t: "dib", n: herramienta, p: [x, y, …], c: color, e: ajustes }`. Los niveles, zonas y operaciones de las primeras hojas se convierten al abrir (`TK_DIB.from`).
  - Sin un gráfico debajo no se enseñan precios ni horas. Las que miran las velas o el volumen solo se ponen encima de un gráfico.
  - Guías e imán: `snap`, `snapPt` y `align` en `hoja-motor.js`. Se quitan con Alt o en el menú de los tres puntos. Prueba: `pruebas/t-herramientas.js`.
- `hoja-kits.js` (solo cuentas, con `tests/kits.test.js`): qué lleva cada hoja preparada (gráfico, operación, plan del día, semana, patrón y ejemplo). Son hojas normales. Un hueco por rellenar es un texto con `ph`; una casilla es un renglón que empieza por «☐ » o «☑ ». Lo tuyo que ya sale escrito (límites del plan, números de la semana) lo da `TK_HOJA.kitOpts()`.
- `notas.js`: la página Diario › Notas (`#diario`). Son solo las hojas en blanco. El dueño quiere perfeccionarla **añadiendo opciones de una en una**, empezando por la hoja básica: enséñale una sola cosa cada vez y no pases a la siguiente hasta que le guste. Las hojas preparadas (`hoja-kits.js`) están guardadas y no se enseñan: para sacar una, añade su clave a `TK_NOTAS.on`. No vuelvas a poner ahí pestañas ni páginas de preguntas. Lo anterior sigue vivo en `#diario/dia`, `/semana`, `/libro` y `/textos` (lo pintan `extra3.js`, `extra4.js` y `extra.js`), con enlaces en «Lo de antes». Para crear una hoja desde otra página: `window.TK_NOTAS.create()`. Prueba: `pruebas/t-notas.js`.
- **Seguridad** (2-ene-2027):
  - `lib/`: supabase-js, KLineChart y el lector de Excel (SheetJS, solo se carga al usarlo) van dentro del repositorio. No cargues código de otras webs: la norma de la cabecera de `index.html` (Content-Security-Policy) lo impide, y `tests/fuera.test.js` avisa. Cada librería, con su licencia en `lib/LICENCIAS.txt`.
  - Los precios en vivo van por un canal privado (`vivo:<MERCADO>`, `private: true`): solo manda el servidor. Un canal nuevo que lleve datos tiene que ser privado, con su regla en `realtime.messages`.
  - `vivo` y `guardian` se despliegan como `velas`: un `index.ts` corto que importa `nucleo.ts` del commit subido, con `verify_jwt: false`. Tras cambiar `vivo`, publica la web a la vez si cambia el canal.
  - Un enlace con la sesión de otra persona no cambia de cuenta (`LINK_IN` en `index.html`).
  - Topes por persona, grupos cerrados y tablas sin acceso sin sesión: `supabase/migraciones/2027-01-02_seguridad.sql`.
  - Todo texto que venga de fuera (bróker, mercado, noticias, notas) se pinta con `esc()`.
- `ajustes-nube.js`: copia a la cuenta los ajustes que solo vivían en el navegador (fondo, colores, tema, vista de Inicio…) y los recupera en uno nuevo. Si añades un ajuste nuevo en `localStorage` que cueste elegir, ponlo en su lista `KEYS`.
- **Mudanza a Hostinger** (2-ene-2027). Hostinger copia el repositorio tal cual (hPanel › Git), sin construir nada. `.htaccess` (GitHub no lo lee) pone allí las cabeceras de seguridad, el candado y esconde `tests/`, `pruebas/`, `supabase/`, los `.md` y `.git`: si añades una carpeta que no es la web, ponla en su lista.
  - `mudanza.js`: aviso en la dirección antigua. Apagado mientras `TK_WEB_NUEVA` (`config.js`) esté vacía. Prueba: `pruebas/t-mudanza.js`. La dirección de GitHub tiene que seguir funcionando: los MetaTrader ya instalados y las funciones de Supabase dependen de este repositorio.
  - En el código, la dirección sale de `location`; no escribas ninguna a mano.
- La página no se pinta hasta que han cargado todos los archivos (`render()` en `index.html`, 2-ene-2027): si los datos llegaban antes, salía la versión antigua de la página.
- **Logo** (2-ene-2027): la T inclinada en tres piezas. En la app sale de `TLOGO` (`index.html`) y toma el color del texto: blanco o negro, sin colores. También está en `sin-conexion.html`, `inicio/index.html` (`.logo i`), `favicon.svg` y los `icon-*.png`. Originales en `/mnt/project-files/logo/final/`. Falta la imagen al compartir el enlace: necesita la dirección nueva.
- **Cambiar el nombre de la app**: `node herramientas/nombre.js "NombreNuevo"` lo cambia en todo lo que ve la gente y sube los `?v=`. No lo cambies a mano. El programa de MetaTrader sigue llamándose Tickora (`PROG` en `conectar.js`): cambiarlo obliga a cada persona a instalarlo otra vez.
- `foto.js` (`tests/foto.test.js`, `pruebas/t-foto.js`): la foto de cada operación en su ficha (`#op/…`), con el gráfico de Tickora y el aspecto de cada uno: colores, fondo, tipo de vela, indicadores y dibujos (2-ene-2027, lo pidió el dueño en lugar de la captura de MetaTrader).
  - No se guarda: la pinta `TkChart.still` (`grafico.js`) al abrir la ficha. Un ajuste nuevo del gráfico que cambie su aspecto tiene que valer también ahí.
  - `TkOperar.mktOf` dice cómo se llama en Tickora un mercado del bróker. Si el precio del bróker va a otra altura, las velas se mueven y se dice; si no se parece, no se pinta.
  - La captura de MetaTrader (`opShots` en `index.html`) solo sale si no hay velas de ese mercado.
- `extra16.js`: Tickora como aplicación (tarjeta en Ajustes e invitación única en el móvil). `sw.js` solo guarda `sin-conexion.html`: no guardes ahí la app ni los datos, porque sin internet el diario saldría vacío. Prueba: `pruebas/t-app.js`.
- **Tus objetivos** (`goalsPanel` en `extra2.js`): hasta 5 en cada plazo (`GMAX`). Se guardan en `docs` (`metas/obj`): el primero de cada plazo en `c`, `m` o `l`, como siempre, y los demás en `mas`. Léelos con `gList(plazo)`, nunca con `S.goals.c`. Las barras pequeñas enseñan la media de cada plazo. Prueba: `pruebas/t-objetivos.js`.
- `extra*.js`: vistas por tandas; `extra2.css`: estilos nuevos, que se añaden al final.
- `grafico*.js`: el gráfico, sobre KLineChart 10.1.0 (`lib/`).
  - `grafico.js`: núcleo, herramientas, backtesting y velas públicas.
  - `grafico2.js`: práctica y órdenes.
  - `grafico3.js`: franja del eje y barra de abajo.
  - `grafico4.js`: MT5.
  - Entradas de práctica (`grafico2.js`): `P.list` lleva las de todos los mercados. El precio de una posición se pide con `priceOf(p)`, nunca con `nowPrice()`, que es el del gráfico. Al mover el stop, `stop0` guarda el del principio, que es el que mide la R. Un precio escrito a mano se lee con `U.numIn(texto, precioDeAhora)`. Prueba: `pruebas/t-entradas.js`.
  - `entradas.js`: abrir y cerrar sobre el gráfico (el dueño eligió este diseño el 31-dic-2026). Comprar y Vender **preparan** la entrada (`HK.prepare`): líneas que se arrastran y confirmar; `CFG.quick` («Entrar con un solo toque») entra al momento. Los carteles son HTML encima del gráfico; las líneas, la figura `tkPosLn`. Lo que hace cada botón viene en `extendData.acts` (práctica en `grafico2.js`, MT5 en `grafico4.js`): un botón nuevo se añade ahí y en `parts()`. En el móvil los botones van en la tarjeta de abajo (`paintCard`).
  - **Operar en MT5 con varias cuentas** (2-ene-2027). `operar-motor.js` (solo cuentas, `tests/operar.test.js`): nombre del mercado en cada bróker, pérdida de verdad con ese lote, «la mitad», marcos y límites de la cuenta. Un nombre nuevo de un índice o materia prima se añade en `SAME`.
    - La orden va a la cuenta elegida arriba (`tradeTarget` en `index.html`) y lleva su número (`login`): `bridge_sync` solo se la da a ese MetaTrader. Con «Todas» y dos abiertas, se pide elegir. Lo último de cada cuenta está en `TRADE.m` (tabla `bridge_accts`).
    - `tradeCheck` mira antes de enviar: horario, operaciones y límite del día de esa cuenta (`planFor`), y la pérdida máxima en dinero que tiene en Cuentas (`tradeLimits`). El programa de MT5 vuelve a mirar el plan, pero **no** la pérdida máxima en dinero.
  - **Cambiar de cuenta en el gráfico y barra de arriba** (2-ene-2027, lo eligió el dueño; `pruebas/t-barra.js` y `t-operar.js`).
    - El botón de la cuenta va en la barra de arriba (`.gx-acslot`, `btn` y `menu` en `grafico4.js`) y dice en qué cuenta operas. Abre la lista con la práctica, los retos en directo y cada cuenta de MetaTrader con lo que le falta (`mt5Trade.accounts` y `use` en `index.html`). Elegir ahí sí decide adónde van las órdenes, y quita la entrada que se estaba preparando. Si MetaTrader está cerrado en esa cuenta, no cambia.
    - La barra lleva solo lo de cada día, con iconos. Lo demás está en «Más» (···, `TOPX` en `grafico.js`), con su nombre, y la estrella lo saca a la barra (`tk-toppin`). **Algo nuevo va a «Más», no a la barra.** Ajustes y pantalla completa se quedan siempre a la vista en el ordenador.
    - En el móvil tiene que caber entera en 390 px, con la cuenta a la vista.
  - **La práctica es la misma en todos los aparatos**: saldo en `docs` `paper/acct` (`paperAdd` y `paperFlush`; nunca sumes al saldo de otra forma) y entradas abiertas en `paper/pos` (`cloudSync`). Las de un reto en directo solo están en el aparato donde se abrieron. El diario solo admite los marcos de `TkOperar.DIARY`; el de verdad queda en `x.tf`. Prueba: `pruebas/t-operar.js`.
  - Las posiciones de práctica de otros mercados se vigilan con `catchUp(p)`: repasa las velas desde `p.at`. Prueba: `pruebas/t-abrir.js`.
  - `grafico5.js`: ajustes de dibujos y cursores.
  - **Ajustes ordenados por partes** (el dueño eligió este orden el 30-dic-2026; no vuelvas a hacer listas largas):
    - Los del gráfico (`modalSettings` en `grafico.js`) van en ocho apartados (`TABS`) y dentro en tarjetas (`card(título, filas, palabras)`). El buscador mira en todos: a un ajuste nuevo ponle palabras por las que alguien lo buscaría. En el móvil sale primero la lista. `modalSettings(false, "escalas")` abre un apartado.
    - Los de cada dibujo (`paintBody` en `grafico5.js`) van en tarjetas (`CARD`) y siempre en este orden: líneas o borde, niveles, relleno, forma, etiquetas y medidas. Pestañas: Aspecto, Texto, Precio y hora, Dónde se ve; la posición lleva Entrada y Carteles. La muestra de arriba la pinta `TK_DIB.sample` (`hoja-dib.js`).
    - Un ajuste va en un solo sitio. Prueba: `pruebas/t-orden.js`.
  - Dibujar de un gesto (apretar, estirar y soltar) y a toques sueltos: mira `prog()` y `send()` en `grafico.js`. Prueba: `pruebas/t-gesto.js`.
  - **Los dibujos van pegados a sus precios y horas** y crecen o encogen con el gráfico, como en TradingView. El 30-dic-2026 se probó un «tamaño fijo» y al dueño no le gustó: no lo vuelvas a poner. `unfix` devuelve a su sitio los que se guardaron así.
    - Lo que sí quería: si un cuadrado o una línea ya casi no se ve en un marco mayor, su texto tampoco (`txtVis` en `grafico.js`). Prueba: `pruebas/t-texto.js`.
- **Noticias** (desde el 30-dic-2026). El dueño la quiere parecida al calendario que ya usa la mayoría (mismo orden: calendario y periodos a la izquierda, tabla por días a la derecha), con el aspecto de Tickora.
  - `noticias.js`: la página `#noticias`. Estilos `.nx-`. La columna «Real» sale en las semanas que trae el calendario.
  - `noticias-datos.js` (`tests/noticias.test.js`): fechas y horas oficiales de las noticias fuertes, de 2015 a 2027, sacadas de los organismos que las publican (BLS, BEA, Census, Fed, BCE y Banco de Inglaterra). No llevan previsión ni resultado. Cada año hay que añadir las del siguiente. No copies datos de Forex Factory: sus condiciones lo prohíben.
  - La semana en curso viene de la función `noticias` de Supabase; `TK_NDAT.merge` usa esa donde la hay y las oficiales en los demás días.
  - **Resultado («Real»)**: `supabase/functions/noticias/real.ts` (`tests/real.test.js`) lo lee del organismo que lo publica, solo en las principales de EE. UU. (lista en `RULES`), y lo guarda en `public.news_real`. Si algo no cuadra, se queda vacío: nunca un número dudoso. BLS deja 25 preguntas al día sin clave; con una clave gratuita en `app_secrets` (`k = 'bls'`), más. No uses FRED (sus condiciones prohíben copiarlo) ni resultados de ISM, ADP o Conference Board, que son privados.
  - `noticias-grafico.js`: el desplegable «Noticias» del gráfico (`.nwd-`): elegir día, ir a la vela y reproducir desde 15 minutos antes. En la reproducción no enseña resultados de noticias que aún no han pasado.
- **Precios al instante** (desde el 30-dic-2026). Dukascopy llega a ir 10 minutos tarde (las acciones, 15) y Yahoo da los futuros 10 minutos tarde. Las velas siguen saliendo de ahí; lo último, de fuentes públicas rápidas a las que se conecta el navegador.
  - `precios-motor.js` (solo cuentas, `tests/precios.test.js`): de dónde sale cada mercado (`feedOf`, con reserva), horarios, el «nivel» (se comparan los mismos minutos en las dos fuentes y se multiplica) y el relleno de lo que falta. Cada año hay que añadir las fiestas de la bolsa de EE. UU. (`NOSTK`).
  - `precios.js`: conexiones a Kraken, Binance, Hyperliquid y Gate, una por fuente. `publico()` de `grafico.js` y la lista (`wlLive` en `index.html`) lo usan; si falla, vuelve al precio de siempre (función `vivo`). Prueba: `pruebas/t-precios.js`.
  - **Máxima velocidad** (2-ene-2027, lo pidió el dueño; no vuelvas a meter esperas). Medido desde España: Kraken 0,04 s, libro de Binance 0,13 s, Gate 0,2 s, Hyperliquid 0,38 s. Por eso el Nasdaq y el S&P (y sus futuros) van con Binance (QQQ y SPY) e Hyperliquid queda de reserva.
    - Del precio a la vela no hay esperas: el primero pasa al momento y, si llegan muchos, 30 por segundo. «Movimiento suave» (`CFG.glide`) viene apagado porque enseña el precio hasta 0,26 s tarde.
    - `T.blend`: donde la fuente da el índice una vez por segundo (`bi`, `gt`), la vela se mueve con el libro de órdenes y el índice corrige el nivel. La lista usa solo el índice, para no gastar datos.
    - Índice del dólar: su fórmula con cinco divisas (`DX`), y se dice que es un cálculo.
    - Con varios gráficos, solo el principal usa el precio de MetaTrader si el mercado tiene fuente rápida (`bridge_watch` guarda un solo mercado).
  - Los futuros son un cálculo a partir del contado y se dice («calculado con»): el precio oficial al instante es de pago. No lo presentes como el de la bolsa.
  - Sin fuente rápida: IBEX, CAC, Euro Stoxx, VIX, dólar neozelandés y divisas raras, acciones europeas, café, cacao… Antes de añadir una, mide su diferencia con 1.000 velas de 1 minuto.
  - La función `alertas` usa el mismo motor (`fresh` en `nucleo.ts`). El analizador no.
- **Indicadores con código** (31-dic-2026): cada persona escribe o pega los suyos en Pine Script (Indicadores › Con código).
  - `codigo-motor.js` (solo cuentas, `tests/codigo.test.js`): lee el código y lo calcula vela a vela. **Nunca uses `eval` ni `Function`, ni le des acceso a nada de fuera**: el código solo llega a las funciones de las tablas `F`, `BV`, `BS` y `OUT`. Una función nueva se añade ahí; lo que recuerde se guarda por vela (`put`, `prev`). Tiene topes de tiempo, memoria y tamaño.
  - `codigo.js`: lo convierte en un indicador normal (`TkInd.addSpec`), pinta fondos, cajas, líneas y etiquetas, y lleva la ventana (`.cod-`), los ejemplos y las instrucciones para una IA. Se guardan en `docs` (col `indcode`) y en `tk-indcod`; son privados.
  - Aún no: estrategias, otros mercados, tablas, `type`, `import` ni alertas (el servidor no los calcula: `S.code` los deja fuera de alertas y del analizador). Los ejemplos son propios: no metas código de otras personas. Prueba: `pruebas/t-codigo.js`.
- `retos.js`: motor de retos de fondeo (`tests/retos.test.js`). `indicadores.js`, `mercados.js`, `reglas.js`, `alertas.js`, `analizador.js`.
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

### Función `noticias` (Supabase)
- Desplegada igual que `velas`: un `index.ts` de una línea que importa `supabase/functions/noticias/index.ts` de un commit concreto. Para publicarla: sube el commit, cambia el hash y despliega con `verify_jwt: true`.
- Para comprobar los organismos: `net.http_post` con `x-cron` y `{"prueba": [noticias ya pasadas]}`; responde lo leído y no guarda nada.

### Función `velas` (Supabase)
- Segundos en los futuros (v14, 31-dic-2026; `tests/velas.test.js` y `pruebas/t-segundos.js`): la bolsa no los da gratis, así que salen del contado de Dukascopy llevado al nivel del futuro (`futLevel`: compara velas de 1 minuto con Yahoo, si no hay, de 5, y si no, los cierres diarios). Lo mismo cuando Yahoo contesta sin velas de minutos. La lista `FSEC` de `grafico.js` tiene que ser la misma que `FUTPX`.
- Su `index.ts` solo importa `servidor.ts` desde `raw.githubusercontent.com/mrcss23fx/tickora/<commit>/supabase/functions/velas/servidor.ts`.
- Para publicarla: sube el commit, cambia el hash en `index.ts` y despliega con `verify_jwt: true`.
- Ahora apunta a `67be227d463bc0fad1bb33fc3cbc1614d3fc5caf` (v14).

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
