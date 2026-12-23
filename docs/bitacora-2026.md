# VB Prep — bitácora hasta el 2026-12-16

Archivada desde STATUS.md el 2026-12-22, sin cambios. Buscar con grep.

## 2026-07-28
- Se agregó CLAUDE.md (arquitectura y diseño cerrados) y este STATUS.md,
  más la regla de mantenerlo al final de cada sesión.
- Pendiente de probar: nada de código en esta sesión, fue solo
  configuración de archivos de proyecto.
- Sin decisiones nuevas de arquitectura/diseño (ya están en CLAUDE.md).

## 2026-07-28 (cont.)
- Se implementó: arrastre de ejercicios ahora se mueve solo en vertical
  (se bloquea el desplazamiento horizontal del "fantasma" de SortableJS);
  se eliminó el botón "×" de borrar serie (el swipe queda como único
  método); se quitó el resaltado azul de selección táctil en botones/
  íconos (tap-highlight, touch-callout, user-select) y se afinó
  touch-action en la manija de arrastre y en la fila con swipe.
- Pendiente de probar: todo se verificó en el navegador de escritorio
  (incluido el arrastre, simulado con eventos sintéticos); falta probar
  el gesto táctil real en el teléfono de Martín.
- Sin decisiones nuevas de arquitectura/diseño (cambios dentro de lo ya
  cerrado en CLAUDE.md).

## 2026-07-28 (cont. 2)
- Se corrigió: en pantallas angostas (~360px, teléfono real) la fila de
  serie se desbordaba y el trofeo de PR / ícono de nota quedaban
  recortados por el overflow:hidden del swipe — pasaba en todas las
  filas, no solo en las de tipo "tiempo". Se achicó el gap/padding de
  la fila y el ancho de los inputs de forma general, y además los
  inputs y el botón de cronómetro en las filas de tipo "tiempo" (que
  tienen un control más).
- Pendiente de probar: verificado por medición de overflow y captura
  en un viewport de 360px de ancho; falta confirmar en el teléfono
  real de Martín.
- Sin decisiones nuevas de arquitectura/diseño.

## 2026-07-29
- Se renombró la app de "Pesitas" a "GOAT": manifest.json (name/
  short_name), <title> y meta apple-mobile-web-app-title en
  index.html, el pie de página de Ajustes, y los encabezados de
  CLAUDE.md/STATUS.md. Se quitó el placeholder del logo del club
  (la función logoHTML, el <img> en tabHeaderHTML, la clase CSS
  .vt-club-logo y la entrada en el app shell del service worker) —
  ya no aplica con la nueva marca. sw.js pasa a versionar como
  "goat-vN" (reinicia en v1) y la limpieza de cachés viejas en
  `activate` ahora borra cualquier caché que no sea la actual (ya
  no filtra por prefijo "pesitas-"), para que también limpie los
  dispositivos que traían cachés "pesitas-*" de antes del rebrand.
- Los 5 íconos (icon-192, icon-512, icon-512-maskable,
  apple-touch-icon, favicon-32) se reemplazaron con el diseño del
  plato azul "GOAT" que Martín subió en icons/goat-icon-final.zip
  (Descargas). Tamaños y nombres verificados 1:1 contra lo esperado
  por manifest.json/index.html; no hizo falta tocar esos archivos.
- Pendiente de probar: verificado que el archivo en disco y el
  servidor Python del preview sirven los bytes nuevos (comprobado
  con curl directo); el pane de este entorno mostró una versión
  cacheada y no se pudo forzar la purga desde ahí, pero es una
  caché propia de la herramienta, no del sitio real. Falta
  confirmar visualmente en GitHub Pages / el teléfono tras el push.
- Decisión: icons/club-logo.png se dejó en el repo sin borrar (solo
  se quitaron las referencias en código) por si se quiere reusar o
  confirmar su borrado explícitamente más adelante.

## 2026-07-29 (cont.)
- Se implementó: pantalla de resumen al finalizar sesión (overlay de
  pantalla completa, distinto del bottom-sheet chico de picker/
  exerciseModal) con duración/volumen/series y la lista de PRs
  logrados. Si un PR de peso×reps (reps entre 1 y 12) supera el 1RM
  actual del catálogo, se sugiere el nuevo 1RM (fórmula de Epley) con
  un botón para aplicarlo directo desde el resumen.
- Bug encontrado y corregido de paso: el rebrand a GOAT de ayer quitó
  la función logoHTML() pero dejó un segundo llamado suelto en
  trainActiveHTML() (el header de la sesión activa tiene su propio
  markup, no pasa por tabHeaderHTML) — esto rompía CUALQUIER inicio
  de sesión de entrenamiento con un error silencioso. Ya está
  arreglado y verificado.
- Pendiente de probar: verificado el flujo completo en el navegador
  (sesión sin PR, con PR y sugerencia de 1RM aplicada, y PR con
  reps>12 sin sugerencia) y las 5 pestañas sin errores de consola;
  falta probar en el teléfono real.

## 2026-07-29 (cont. 2)
- Se implementó: botón para quitar un ejercicio entero de la sesión
  activa (data-a="session-ex-remove", pide confirmación solo si ya
  tiene alguna serie marcada como hecha). Y sincronización de la
  rutina guardada desde el resumen de fin de sesión: si la sesión
  vino de una rutina, se detectan ejercicios agregados/quitados
  respecto a la rutina original y se ofrece un botón para aplicar
  esos cambios a la rutina guardada (routines), nunca a sesiones ya
  guardadas. Sesión libre (routineId null) nunca muestra esta sección.
- El panel "Tus máximos" (Feature C del pedido) ya estaba
  implementado de una sesión anterior — se verificó que cumple todo
  lo pedido (tope de 5, tipo "tiempo" excluido del picker, desmarcar
  no borra el ejercicio, edición inline sin perder foco) sin tocar
  código.
- Pendiente de probar: verificado en el navegador — agregar/quitar
  ejercicio de sesión y sincronizar rutina (con confirmación
  reabriendo el editor), tope de 5 destacados, export conserva
  featuredExercises y oneRM, 5 pestañas sin errores de consola.
  Falta probar en el teléfono real.
- Pendiente: el ícono icon-512-maskable.png corregido que pidió
  Martín NO se reemplazó — en Descargas solo apareció una imagen de
  comparación lado a lado (maskable_fixed_check.png, 1044×512, no es
  el ícono en sí), no el archivo cuadrado 512×512 real.

## 2026-07-29 (cont. 3)
- Se reemplazó icons/icon-512-maskable.png con la versión corregida
  (margen de seguridad más chico) que Martín dejó en
  ~/Downloads/icons/icon-512-maskable.png. Confirmado por MD5 que es
  distinta a la anterior y por tamaño (512×512) que corresponde.
  sw.js sube a goat-v4 (el ícono es parte del app shell cacheado).
- Sin decisiones nuevas de arquitectura/diseño.

## 2026-07-29 (cont. 4)
- Se implementó: modal de confirmación propio (askConfirm/
  confirmDialogHTML/ui.confirmDialog) que reemplaza TODOS los
  confirm() nativos del código (10 sitios: routine-del, ex-del,
  hist-del, session-discard, session-ex-remove, routine-start/
  train-start, train-free, los dos de finishSession, y el de
  importJSON). Mismo lenguaje visual que los modales existentes
  (bottom sheet), con variante "danger" (fondo rojo) para las
  acciones destructivas. finishSession quedó reestructurado con la
  lógica de guardado dentro de un closure `save` para poder colgarla
  del callback del modal sin romper el flujo anidado que ya tenía
  (PRs, diff de rutina, sessionSummary).
- Se agregó autocomplete="off" a todos los <input> de la app; a los
  numéricos (kg/reps/seg/RPE/descanso/targets/1RM) además
  autocorrect="off" spellcheck="false" y un name único no
  descriptivo (ej. f_weight_0_1), que es lo que Chrome a veces
  necesita para dejar de mostrar la barra de autocompletar sobre el
  teclado en campos numéricos aunque autocomplete ya esté en off.
- Pendiente de probar: verificado en el navegador — los 10 flujos de
  confirmación (cancelar y confirmar, incluida la variante danger),
  incluido un caso con confirm() "trampa" (lanza error si algo lo
  llama) que nunca se disparó. Atributos de autocomplete confirmados
  en el DOM para inputs de texto y numéricos. 5 pestañas sin errores
  de consola. Falta confirmar en el teléfono real que ya no aparece
  la barra de autocompletar de Chrome sobre el teclado.

## 2026-07-29 (cont. 5)
- Se implementó: sesión libre con nombre automático por fecha
  (`Sesión libre {fecha}`) editable en caliente durante el
  entrenamiento (input integrado al header, solo si routineId es
  null); "Guardar como rutina" en el resumen de fin de sesión, que
  arma una plantilla de rutina a partir de los ejercicios/sets que
  quedaron marcados (targetSets = cantidad de sets, targetReps/
  targetWeight/targetSeconds = los del último set).
- Se implementó: botón "Repetir" en cada card de Historial —
  arranca una sesión libre nueva (buildSessionFromPastSession) con
  los mismos ejercicios y los pesos/reps/segundos de esa vez, pero
  sin marcar, sin RPE y sin nota; pide confirmación (modal propio)
  si ya hay una sesión en curso.
- Se implementó: carpetas de rutinas (routineFolders en localStorage,
  cada rutina con folderId opcional). Crear/renombrar/eliminar
  carpeta (eliminar no borra las rutinas, quedan sueltas), colapsar/
  expandir (solo de la sesión de uso, no persiste), mover una rutina
  a una carpeta desde un bottom-sheet que también permite crear la
  carpeta ahí mismo y asigna automático. Export/import incluyen
  routineFolders y el folderId de cada rutina.
- Bug encontrado y corregido de paso: al guardar una rutina editada
  (editor-save), el objeto "stamped" no copiaba folderId — cada vez
  que se editaba y guardaba una rutina que estaba dentro de una
  carpeta, salía silenciosamente de la carpeta. Ya está arreglado y
  verificado (edité y guardé una rutina en carpeta, folderId se
  mantuvo).
- Pendiente de probar: verificado a fondo en el navegador — carpetas
  (crear, mover 2 rutinas, colapsar/expandir, eliminar carpeta con
  rutinas adentro, mover con "+ nueva carpeta" y auto-asignación),
  sesión libre nombrable + guardar como rutina + verificado que NO
  aparece en sesiones desde rutina guardada, repetir sesión pasada
  (valores precargados sin marcar, sin RPE/nota, con confirmación si
  hay sesión en curso), export/import de routineFolders (incluido
  round-trip completo). 5 pestañas sin errores de consola. Falta
  probar todo esto en el teléfono real.

## 2026-07-29 (cont. 6)
- Se implementó: formato mm:ss (h:mm:ss si pasa de una hora) para
  todo lo que es tiempo — fila de serie tipo "tiempo", objetivo de
  segundos en el editor de rutina, "Última vez", detalle de
  historial y la barra de descanso. Nuevo helper parseClock(str)
  (junto a fmtClock) que acepta "1:30" o "90" (sin ":", por
  compatibilidad) y siempre devuelve segundos — el almacenamiento en
  localStorage sigue siendo el número de segundos, solo cambió cómo
  se muestra/tipea.
- Al mostrar "01:00" en vez de "60" el input de segundos de la fila
  necesitaba más ancho del que tenía (se cortaba a "01:0"); se le dio
  su propio ancho (60px, clase vt-set-input-clock) y se compensó
  achicando un poco más el input de peso y los márgenes de esa fila
  específica para que siguiera cabiendo en pantallas angostas
  (verificado sin desborde a 360px).
- Pendiente de probar: verificado en el navegador — reloj en fila de
  serie/editor/última vez/historial/descanso, cronómetro inline
  sigue contando en vivo en mm:ss, "1:30" y "90" ambos guardan 90
  segundos, PR sobre el valor numérico sigue funcionando. 5 pestañas
  sin errores de consola. Falta probar en el teléfono real.

## 2026-07-29 (cont. 7)
- Rediseño visual (estilo tabla, sin cajas donde ya no correspondía):
  catálogo de ejercicios ahora agrupa por bloque con acento vertical
  de color por grupo (no por fila) y encabezado en mayúscula con
  tracking, igual lenguaje que el resto de la app; el header de sesión
  (tiempo/volumen) perdió su caja y quedó flotando; la barra de
  descanso pasó de tarjeta flotante con track+fill grueso a una barra
  delgada de ancho completo pegada arriba de la nav, con una línea de
  progreso fina en el borde superior (CSS var --rest-pct escrita desde
  updateRestBar) en vez del track+fill.
- Se auditó y corrigió la alineación de columnas (setCapsHTML vs
  setRowHTML) para los tres tipos de ejercicio: el header de columnas
  ahora usa el ancho EXACTO de cada input real (antes eran genéricos
  y no calzaban, sobre todo en tipo "tiempo" donde faltaba reservar
  espacio para el botón de cronómetro). También se encontró y corrigió
  un desfase de 2px en TODOS los tipos: la fila real tiene un
  border-left transparente de 2px (para el acento de estado) que el
  header no replicaba.
- Se agregó selección automática del contenido al enfocar inputs de
  VALOR (peso/reps/seg/RPE/descanso/1RM/targets), vía un listener
  global de "focusin" — nunca en campos de texto libre (nombres,
  notas).
- El botón de cronómetro de serie (play/pausa) creció a 36px de tap
  target (antes 26-30px) y ahora pulsa/brilla mientras corre; el input
  de segundos se pinta azul mientras esa serie se cronometra. Para que
  la fila de tipo "tiempo" siguiera sin desbordar a 360px se achicó el
  input de peso de esa fila (36px → 30px) y el gap entre controles
  (3px → 2px).
- Fix de lógica: "removed" en el diff de sincronización de rutina
  (resumen de fin de sesión) ya NO se calcula comparando la rutina
  original contra los ejercicios con series marcadas — eso hacía que
  simplemente no completar un ejercicio se ofreciera como "quitarlo de
  la rutina". Ahora la sesión activa trackea explicitlyRemoved (solo
  se llena al usar el botón de basura de "quitar ejercicio de la
  sesión") y el diff usa eso. "added" no cambió.
- Grupos musculares dejaron de ser una constante fija: ahora viven en
  localStorage ("exercise-groups", sembrado la primera vez con los
  mismos 7 grupos/colores de antes para no romper nada). Nueva
  pantalla "Grupos" (ícono de tag en Ajustes → Ejercicios): crear
  grupo (nombre + color de una paleta de 7 que excluye ámbar/verde,
  reservados para PR/serie completada), renombrar (cascada: actualiza
  el campo group de todos los ejercicios que lo usaban), recolorear,
  eliminar (Custom no se puede eliminar; al borrar un grupo sus
  ejercicios pasan a Custom).
- Notas por ejercicio en la sesión: nuevo campo sessionNote (distinto
  de note, que es la nota del entrenador/rutina, de solo lectura) con
  su propio ícono en la cabecera de cada bloque de ejercicio durante
  el entrenamiento. El desplegable por serie (RPE/nota) quedó SOLO con
  RPE — ya no se crean notas nuevas a nivel de serie. Datos viejos con
  nota por serie se siguen mostrando igual en el historial, sin migrar
  ni borrar nada.
- Bug encontrado y corregido durante la verificación (no llegó a
  pushearse roto): el input de nombre del modal "Nuevo/editar grupo"
  no estaba sincronizado con el estado — al elegir un color se
  disparaba un render() completo que reconstruía el modal desde
  ui.groupModal.name (todavía vacío) y el nombre recién tipeado se
  perdía. Se agregó tracking data-i="group-name" como en los demás
  campos de texto de la app.
- sw.js sube a goat-v8 (cambios grandes en app.js/estilos.css).
- Pendiente de probar: verificado a fondo en el navegador — las 3
  correcciones/features de lógica (removed explícito con caso positivo
  y negativo, grupos crear/renombrar-con-cascada/eliminar-con-
  reasignación, nota de ejercicio guardada y visible en historial),
  alineación de columnas medida por JS (0px de diferencia en los 3
  tipos, sin overflow horizontal a 360px), timer con clase is-running
  y animación confirmadas por CSS computado, select-on-focus
  confirmado en input de valor y descartado en campo de texto libre.
  5 pestañas sin errores de consola. Falta probar en el teléfono real
  (especialmente el tap target más grande del botón de cronómetro y
  el nuevo restbar de ancho completo).

## 2026-07-30
- Se implementó: ejercicios unilaterales. Nuevo campo `unilateral` en el
  catálogo (toggle en el modal de ejercicio, oculto en tipo "tiempo").
  Cuando está activo, la fila de serie muestra un peso compartido +
  reps por lado (IZQ/DER, columnas propias en el encabezado) en vez de
  un solo input de reps. El volumen suma ambos lados; el PR por reps
  (bodyweight sin lastre) usa el lado MÁS DÉBIL, no el más fuerte — el
  PR por peso no cambió, sigue igual que antes. "Última vez" e
  historial muestran el formato compacto "10kg · I8 D10".
- Se agregaron helpers repsL(st)/repsR(st) con fallback a `reps` para
  sets viejos (de antes de marcar el ejercicio como unilateral) — no
  se migra ni se borra el dato original, solo se lee con ese fallback.
  Se propagó por todos los puntos que leían `.reps`: setVol,
  priorStats, isPR, fmtSet, progressData (gráfico de Progreso),
  defaultSet, buildSessionFromPastSession (repetir sesión) y "Guardar
  como rutina" (targetReps ahora es el promedio de ambos lados, que
  coincide con el valor viejo cuando el set no es unilateral).
- Fila unilateral: mismo achique de gap/padding que la fila de tipo
  "tiempo" (2px/7px 2px) para caber a 360px con el control extra;
  verificado sin overflow y con columnas del encabezado alineadas
  exacto (0px de diferencia) contra los inputs reales.
- sw.js sube a goat-v9.
- Pendiente de probar: verificado a fondo en el navegador — toggle
  unilateral se guarda y se oculta/muestra según el tipo, fila de
  serie con IZQ/DER sin desborde a 360px, volumen sumando ambos lados,
  PR por reps usando el lado débil (probado caso que NO debía dar PR
  y caso que sí), formato compacto en "Última vez"/historial/PR del
  resumen, gráfico de "Reps máx." en Progreso usando el lado débil por
  serie. Un ejercicio no unilateral (Sentadilla trasera) verificado
  sin cambios de comportamiento. 5 pestañas sin errores de consola.
  Falta probar en el teléfono real.

## 2026-07-30 (cont.)
- Se implementó: aviso de actualización disponible. sw.js ya no llama
  self.skipWaiting() en "install" — el worker nuevo queda en "waiting"
  hasta que app.js le manda el mensaje SKIP_WAITING (nuevo listener de
  "message" en sw.js). "activate" (clients.claim + limpieza de cachés
  viejas) no cambió.
- app.js detecta la actualización de dos formas: si al registrar el SW
  ya hay uno en "waiting" (se cerró la app antes de aplicar una
  actualización previa), o vía "updatefound" + "statechange" del
  worker instalándose a "installed" cuando YA existe
  navigator.serviceWorker.controller (así no dispara en la primera
  instalación, donde todavía no hay controller). En ambos casos llama
  showUpdateToast(), que agrega un banner (#update-toast) directo al
  body — a propósito fuera de render()/`ui`, para no interferir con el
  resto del estado. Botón "Recargar": si hay sesión activa con series
  marcadas sin guardar, pide confirmación (askConfirm, no confirm
  nativo) antes de perder ese progreso; si confirma o no hay nada que
  perder, manda SKIP_WAITING al worker en espera y escucha
  "controllerchange" una sola vez para recargar sola.
- sw.js sube a goat-v10.
- Pendiente de probar: verificado a fondo en el navegador simulando
  una actualización real (bump de CACHE_NAME + registration.update()
  sin cerrar la app) — el banner aparece solo en la actualización real
  (la primera instalación NO lo muestra), "Recargar" con sesión activa
  pide confirmación y cancelar no recarga nada, sin sesión activa
  aplica la actualización y recarga sola mostrando la caché nueva
  (confirmado que la vieja se limpia). 5 pestañas sin errores de
  consola. Falta probar en el teléfono real (especialmente qué tan
  rápido el navegador detecta la actualización estando la PWA
  instalada y en background, ya que el chequeo automático del SW no es
  instantáneo).

## 2026-08-04
- Reestructuración grande, de un solo pedido con 9 puntos:
  1. Modelo: `setType` (null/"warmup"/"dropset"/"failed") reemplaza el
     booleano `warmup` — un set viejo con warmup=true y sin setType se
     lee como "warmup" en runtime (getSetType), nunca se migra el dato
     guardado. Se eliminó por completo el campo `note` a nivel de
     serie (sesiones viejas con st.note lo siguen mostrando en el
     historial, tal cual). Variables CSS nuevas --superset (morado,
     acento de superserie) y --dropset (naranja), reservadas como
     ámbar/verde. settings.openFolders nuevo.
  2. "Pegar JSON": importJSON(file) se separó en
     processImportedData(data) reutilizable; nuevo modal con textarea
     en Ajustes junto al botón de archivo.
  3. Crear ejercicio desde cualquier picker (incluido "reemplazar" y
     "destacados") abre el modal completo en vez de crear con
     defaults, y al guardar se agrega solo a la rutina/sesión de
     origen.
  4. Se fusionaron las pestañas Rutinas y Entrenar en una sola
     ("Entrenar" en el nav, contenido interno sigue diciendo
     "Rutinas"): con sesión activa no minimizada muestra
     trainActiveHTML, si no la lista de rutinas (que ahora incluye
     "+ Sesión libre"). Nuevo botón minimizar en el header sticky de
     la sesión → barra flotante propia (#minimized-bar) con nombre/
     reloj/volumen en vivo, en el mismo wrapper fijo que el restbar
     (#floating-stack, se apilan solas sin pisarse).
  5. El ícono de la fila de serie que abre RPE pasó de una nota a un
     gauge/velocímetro; el resaltado ámbar depende solo de st.rpe.
  6. La fila de serie cambió de orden: botón único de tipo/número
     (Normal/C/D/F, con selector chico de 4 opciones) → check →
     valores → RPE. Se quitó el botón de calentamiento aparte.
  7. Nuevo modo "Organizar ejercicios" (editor de rutina y sesión
     activa): filas compactas con círculo de selección, barra de
     acciones (eliminar/agrupar en superserie/reemplazar). Reemplaza
     por completo los íconos sueltos de eliminar ejercicio y el toggle
     "🔗 vincular con anterior". El acento morado de superserie ahora
     envuelve todo el bloque del grupo, no solo la etiqueta A1/A2.
  8. Ejercicios completos (todas las series no-calentamiento done) se
     colapsan solos al marcarlos; hay un chevron manual además para
     colapsar/expandir a mano; el modo Organizar ignora el colapso
     mientras está activo.
  9. Carpetas de rutinas: el colapso/expansión pasa de un Set en
     memoria a settings.openFolders (persistido) — por defecto todas
     colapsadas.
- sw.js sube a goat-v11.
- Pendiente de probar: verificado a fondo en el navegador (viewport
  360px) — importar por texto pegado, crear ejercicio desde picker se
  agrega automático, agrupar 3 ejercicios no consecutivos en
  superserie con reajuste correcto de linkPrev, reemplazar con cambio
  de tipo sin campos rotos, eliminar en Organizar pide confirmación
  solo si hay series hechas y llena explicitlyRemoved, drop set cuenta
  para volumen pero no para PR, colapso automático + chevron manual,
  minimizar/restaurar sesión sin perder cronómetros ni series, carpeta
  abierta persiste tras recargar la página de verdad. Sin errores de
  consola en las 4 pestañas resultantes. Falta probar en el teléfono
  real.

## 2026-08-04 cont.
- Bloque 1: Ajustes sin cajas (.vt-card fuera, secciones General/Datos
  con eyebrow + .vt-settings-row con su propio padding lateral). El
  catálogo de ejercicios se sacó de Ajustes.
- A pedido de Martín (antes del push): se eliminó por completo el
  ajuste general "Descanso entre series" (no solo se bajó su default a
  0 como se había hecho primero) — settings.restSeconds ya no existe
  en el modelo. startRest() ya no tiene fallback a un valor global: si
  el ejercicio/rutina/sesión no define su propio descanso (>0), no
  arranca descanso automático. El placeholder del campo de descanso
  por ejercicio en sesión activa pasa de mostrar el default global a
  "0". El descanso por ejercicio/rutina (editor, sesión) sigue igual
  que antes, sin cambios.
- Bloque 2: nueva pestaña "Ejercicios" (5 pestañas en el nav, ícono
  barbell). exercisesManagerHTML dejó de depender de
  ui.manageExercises (eliminado junto con manage-open/manage-close).
  Buscador (.vt-search, mismo componente que el picker) con
  ui.exercisesQuery: mientras hay texto los grupos sin match se
  ocultan y los que matchean se auto-expanden ignorando el estado
  guardado; al vaciar vuelve a regir settings.openExerciseGroups
  (nuevo, persistido, default [] = todo colapsado). "+" y "Gestionar
  grupos" viven en el header de la pestaña.
- Bloque 3+4: rediseño completo de Progreso. Resumen (sesiones/
  volumen/racha de la semana en curso, sin caja — .vt-stat-row-flat),
  racha cuenta semanas consecutivas hacia atrás sin romperse si la
  semana en curso todavía no tiene sesión. "PRs recientes"
  (computeAllPRs: recorre sesiones cronológicamente con un tracker
  incremental por ejercicio, devuelve más reciente primero, se
  muestran los primeros 5). Selector Total/Grupo muscular/Ejercicio
  (ui.progressView) + chips de rango 1SEM..1A (ui.progressRange,
  default 2m, rangeToDays) con scroll horizontal
  (.vt-metric-toggle-scroll) arriba de las 3 vistas. Granularidad
  adaptativa: buckets semanales con rango ≤2m, mensuales con ≥4m
  (bucketGranularity). Total = barra con volumen por bucket; Grupo
  muscular = barra apilada (stacked:true) por grupo muscular con
  leyenda; Ejercicio = el comportamiento previo, con soporte
  unilateral (dos datasets Izquierda/Derecha en la métrica reps,
  stats por lado) — se amplió metricOptions para ofrecer "reps" en
  ejercicios de peso unilaterales (antes solo existía para bodyweight
  sin lastre, con lo que la vista de dos lados era inalcanzable para
  la mayoría de los ejercicios unilaterales reales, ej. zancada
  búlgara). "Tus máximos" se mantuvo igual, reubicado bajo el gráfico.
- Fix encontrado en verificación: los colores de grupo semilla usan
  var(--amber) etc., que un <canvas> de Chart.js NO resuelve (a
  diferencia del DOM normal) — un fillStyle inválido se ignora en
  silencio y queda negro. Se agregó resolveCssColor() para resolver
  la variable a su valor real antes de pasarla a un dataset (afecta
  la vista Grupo muscular).
- Verificado en el navegador (viewport 360px, con datos de sesiones
  inyectados para probar resumen/racha/PRs/buckets/vista unilateral):
  las 5 pestañas, buscador con auto-expand, grupos persistiendo across
  reload, descanso default 0 en instalación limpia, resumen semanal y
  racha correctos con hueco de semana intermedio, PRs recientes en
  orden y recortados a 5, cambio de bucket semanal→mensual al pasar de
  2m a 4m, vista Grupo muscular apilada con color correcto tras el
  fix, vista Ejercicio con dos datasets Izq/Der para unilateral. Sin
  errores de consola en las 5 pestañas. Además, tras quitar el ajuste
  global de descanso: verificado que marcar una serie sin descanso
  propio en el ejercicio NO arranca descanso automático, y que
  definiéndole 20s a un ejercicio sí lo arranca con ese valor. Falta
  probar en el teléfono real.

## 2026-08-05
- Fix de ícono/splash: se reemplazaron icons/icon-192.png,
  icon-512.png, apple-touch-icon.png y favicon-32.png (mismo disco
  azul "GOAT", archivos entregados por Martín) — icon-512-maskable.png
  no se tocó. manifest.json tenía background_color/theme_color en
  #0B1220, que NO coincidía con --bg (#0A0A0C en estilos.css): eso
  causaba el borde/rectángulo visible alrededor del ícono en la
  pantalla de carga. Se corrigió a #0A0A0C en ambos campos, y también
  en el <meta name="theme-color"> de index.html (mismo rol, tenía el
  mismo valor viejo — no estaba pedido explícitamente pero quedaba
  inconsistente si no se igualaba). sw.js goat-v12 → v13 (los íconos
  van en APP_SHELL, cache-first).
- Verificado: hash de cada ícono en disco = hash servido por el
  servidor local = hash del zip original (los 4 archivos llegaron
  intactos); manifest.json e index.html sirven #0A0A0C. El panel de
  navegador usado para verificar tiene un caché propio por URL que no
  se pudo invalidar (ni con unregister de SW + clear caches + tab
  nueva) — se confirmó por curl directo al servidor en vez de pelear
  con ese caché, así que no afecta lo que se sube. Pendiente: Martín
  tiene que borrar el acceso directo instalado y agregarlo de nuevo en
  su teléfono para confirmar visualmente que la pantalla de carga
  queda sin el rectángulo — eso no se puede probar desde acá.

## 2026-08-06
- Autoguardado de la sesión en curso (sobrevive a cerrar la pestaña sin
  terminar/descartar): nueva `persistActiveSession()` — guarda
  ui.activeSession completo en localStorage bajo "active-session", o
  borra la llave si es null. Se llama al final de render() (si hay
  sesión activa) y explícitamente en los 3 caminos que escriben directo
  al DOM sin pasar por render() (para no perder foco): input "set"
  (valores de serie), "ex-rest" (descanso por ejercicio en caliente) y
  "session-note" (nota de ejercicio) — este último no estaba en la
  lista explícita del pedido pero es exactamente el mismo patrón de
  bypass de render(), y "notas de ejercicio" sí estaba en el alcance
  pedido, así que se cubrió igual.
- Cronómetro inline (runningTimer, variable de módulo) ahora se
  refleja en ui.activeSession.runningTimerInfo ({exIdx, setIdx,
  startedAt} o null) — se sincroniza solo dentro de
  persistActiveSession() a partir del runningTimer vivo en ese
  momento, así que cualquier lugar que ya llamaba render() después de
  tocar runningTimer quedó cubierto sin tocarlo aparte. stopSetTimer()
  y el tick de 1s (cada 5 ticks, no con lujo de detalle) llaman
  persistActiveSession() explícito porque no pasan por render().
- Restauración al abrir la app: antes del primer render(), si hay
  "active-session" guardado con id+exercises válidos, se restaura tal
  cual (incluye reconstruir runningTimer si había uno corriendo,
  baseValue = el `seconds` que ese set ya tenía guardado y startedAt =
  ahora — sigue contando desde el último valor conocido, no desde
  cero, pero tampoco cuenta como tiempo activo el rato que la pestaña
  estuvo cerrada). Deja ui.tab="rutinas" y sessionMinimized=false para
  caer directo en la sesión, y muestra un toast chico que se
  autodestruye solo ("Recuperamos tu sesión en curso",
  #recovered-toast, mismo patrón de DOM aparte que el aviso de
  actualización).
- Fix encontrado en el camino (no pedido explícito, pero necesario
  para que esto funcione bien): routine-start/train-free/
  session-repeat reemplazan ui.activeSession por una sesión nueva sin
  limpiar el runningTimer de la sesión vieja que se descarta — eso
  dejaba un cronómetro colgado apuntando a índices de la sesión nueva
  (y se autoguardaría mal). Se agregó `runningTimer = null` en los 3
  puntos de arranque.
- finishSession() y session-discard limpian "active-session" al
  terminar (vía persistActiveSession() con ui.activeSession ya null).
- Verificado en el navegador: autoguardado con valores editados a mano
  y set marcado, cronómetro inline arrancado y confirmado en
  localStorage; recarga completa de la página (simula cerrar/reabrir
  pestaña) restaura series/valores/ejercicios exactos, el cronómetro
  sigue corriendo desde el tiempo acumulado (no en 0) y aparece el
  toast; descartar y finalizar sesión dejan "active-session" en null,
  y abrir la app después arranca normal sin nada que restaurar. Sin
  errores de consola en las 5 pestañas. sw.js goat-v13 → v14. Falta
  probar en el teléfono real (cerrar la app de verdad, no solo
  recargar).

## 2026-08-06 cont.
- Fix: la manija de arrastre (⋮⋮) ya NO existe en el DOM fuera del modo
  Organizar (antes se renderizaba igual, solo visualmente redundante) —
  se sacó del bloque normal en editorHTML y trainActiveHTML, el bloque
  recupera el ancho completo (ya no queda el wrapper .vt-block-row con
  el hueco de la manija).
- Modo Organizar reescrito sobre un BORRADOR: nuevo ui.exerciseEditDraft
  (copia profunda de los ejercicios, cada item marcado con su índice
  ORIGINAL en __ord). Mientras dura el modo, editorHTML/trainActiveHTML,
  el drag de Sortable y las acciones (Eliminar/Agrupar/Reemplazar) leen
  y escriben sobre el borrador — el array real no se toca. Nueva barra
  inferior fija (Cancelar / Guardar cambios, mismo look que el footer
  de "Finalizar sesión") reemplaza el botón suelto "Listo" de arriba;
  es la ÚNICA forma de salir del modo. "Cancelar" descarta el borrador
  sin tocar nada; "Guardar cambios" lo escribe de vuelta — en sesión
  activa, si algún ejercicio ELIMINADO en el borrador tenía series
  done=true, un solo askConfirm resume cuántas se perderían antes de
  aplicar (organize-delete en sí mismo ya no confirma nada, eso quedó
  diferido acá). __ord también se usa para recolocar (o detener, si ya
  no existe) el cronómetro corriendo, y para remapear
  ui.collapsedExercises/openNotes/openExNotes a sus nuevos índices —
  sin esto, tras eliminar/reordenar quedaban aplicados al ejercicio
  equivocado (bug real que apareció al probar: un ejercicio colapsado
  terminaba con el estado colapsado de OTRO tras guardar).
- Nuevo gesto: mantener presionado ~500ms el NOMBRE de un ejercicio
  (fuera del modo Organizar) entra al modo con ese ejercicio ya
  preseleccionado (Eliminar+Reemplazar de inmediato en la barra).
  Fuera del sistema de delegación de "click" — pointerdown/move/up con
  temporizador, se cancela con movimiento > 10px. Atado solo al <h3>
  del bloque (nunca a sus controles); la fila colapsada de sesión no
  tiene long-press (es enteramente un botón de toggle, se decidió no
  competir con eso — para organizarla hay que expandirla primero).
  suppressClickUntil evita que el tap que dispara el long-press
  también gatille un click normal.
- Reemplazar ahora SIEMPRE reconstruye desde el historial real del
  ejercicio NUEVO (lastSetsFor), nunca hereda valores del que se está
  sacando: en el editor, targetSets/Reps/Weight/Seconds del último set
  histórico (cantidad de series = cantidad de sets históricos, mismo
  patrón que "Guardar como rutina"); en sesión, un set nuevo por cada
  set histórico vía defaultSet(type, null, histSet, uni) (mismo patrón
  que agregar una serie basada en la anterior). Sin historial, cae a
  los defaults de siempre (3 series/8 reps/0kg o 30s). Ya no depende
  de si cambió el "shape" — siempre reconstruye con la forma del
  ejercicio nuevo.
- Verificado en el navegador: cero manijas en vista normal; organizar,
  reordenar y eliminar varios + Cancelar deja el array real intacto;
  lo mismo + Guardar cambios lo aplica; eliminar con series hechas no
  confirma hasta Guardar cambios, y ahí el mensaje resume la cantidad
  correcta; long-press preselecciona y muestra Eliminar+Reemplazar de
  inmediato; reemplazar con historial trae cantidad de series y
  valores reales (verificado con series de distinto peso/reps cada
  una, no solo repetido); reemplazar sin historial cae a los defaults;
  agrupar en superserie dentro del borrador aplica bien las etiquetas
  A1/A2 al guardar; colapsados/notas abiertas sobreviven correctamente
  reindexados tras eliminar. Sin errores de consola en las 5 pestañas.
  sw.js goat-v14 → v15.

## 2026-08-06 cont.2
- Bug reportado por Martín probando en vivo: "Agregar ejercicio" sigue
  visible/funcional durante el modo Organizar, pero pickExercise()
  empujaba directo al array REAL (ui.editingRoutine.exercises /
  ui.activeSession.exercises), no al borrador — el ejercicio agregado
  no se veía en la lista de Organizar, y encima quedaba con el
  comportamiento invertido: "Guardar cambios" lo perdía (pisaba el
  array real, que ya lo tenía, con el borrador viejo que no), mientras
  que "Cancelar" lo dejaba puesto (nunca tocó ese array real). Fix:
  pickExercise() ahora empuja al borrador (ui.exerciseEditDraft) si
  ui.exerciseEditMode está activo, marcado con un __ord negativo
  decreciente (nextDraftOrd) para que nunca colisione con los índices
  reales que usa el remapeo de colapsados/notas/cronómetro al guardar.
  Verificado en editor y sesión: agregar durante Organizar se ve al
  toque en el borrador, Guardar cambios lo conserva, Cancelar lo
  descarta — en ambos sentidos, ya no invertido. Sin errores de
  consola. sw.js goat-v15 → v16.

## 2026-08-07
- Martín reportó que el aviso de "hay una versión nueva" no le llegaba
  al celular. Investigando: GitHub Pages (el sistema viejo, "Deploy
  from a branch", basado en Jekyll) llevaba desde el 06-ago fallando/
  colgado — el sitio en vivo seguía sirviendo goat-v13 (de un commit
  de dos días antes) pese a 3 pushes posteriores. Se agregó
  .nojekyll (no alcanzó solo, el build de ese commit igual quedó
  colgado ~7.5 horas en "building" sin resolver). Se migró el deploy
  completo a GitHub Actions: nuevo
  .github/workflows/pages.yml (checkout + upload-pages-artifact +
  deploy-pages, publica el repo tal cual sin Jekyll de por medio) y
  se cambió el ajuste del repo (build_type: workflow, vía API). Deploy
  de prueba corrió y terminó en ~1 minuto — verificado que
  warchampox.github.io/volley-tracker ya sirve goat-v16 y el app.js
  con el modo Organizar. Sin errores de consola cargando la URL real.
  Documentado en CLAUDE.md (sección Arquitectura) porque es un cambio
  duradero de cómo se despliega, no solo de esta sesión.

## 2026-08-07 cont.
- Dos fixes al modo Organizar (long-press y barra de acciones):
  1. El <h3> del bloque (donde escucha el long-press) ganó
     user-select:none/-webkit-touch-callout:none/touch-action:
     manipulation, y el handler de pointerdown llama e.preventDefault()
     apenas confirma que el target es ese <h3> — antes el navegador
     ganaba la carrera con su propia selección de texto/menú
     contextual antes de que el temporizador de 500ms llegara a
     disparar. Los inputs de valor y el nombre editable de sesión
     libre quedan afuera (siguen con selección normal).
  2. Nueva updateOrganizePad(), llamada en cada render(): mide el alto
     real de .vt-organize-footer-wrap (varía según si hay 1 o 2 barras
     apiladas) y lo escribe en --organize-pad, que .vt-content usa
     como padding-bottom extra (encima de los 100px de siempre) — así
     el último ejercicio de la lista se puede subir por sobre la barra
     con scroll en vez de quedar tapado. Vuelve a 0px solo con que
     .vt-organize-footer-wrap ya no esté en el DOM (Cancelar/Guardar
     cambios), sin lógica aparte. z-index de la barra (45) ya estaba
     por sobre las tarjetas, confirmado sin cambios.
  3. Verificado con 15 ejercicios en sesión: long-press sigue
     preseleccionando bien, sin selección de texto de por medio;
     con 2 seleccionados (2 barras apiladas, ~142px medidos) el
     último ejercicio queda completamente visible al hacer scroll,
     sin superposición (confirmado con getBoundingClientRect, no solo
     a ojo). Sin errores de consola.
- sw.js goat-v16 → v17.

## 2026-08-07 cont.2
- Nueva pestaña "Partidos" (vóleibol), 6ta del nav — completamente
  independiente del resto (rutinas/sesiones/ejercicios/progreso no se
  tocaron). Implementados los Bloques 1-4 del spec: modelo de datos en
  localStorage (leagues-catalog, matches-cache, standings-cache,
  api-usage, settings.apiKeys/favoriteLeagues), `callVolleyballApi()`
  como única puerta de entrada a la Volleyball API de Highlightly
  (con manejo de headers de cuota y confirm de cuota baja ≤5), catálogo
  de ligas paginado + buscador local (cero llamadas al escribir) +
  favoritos, y calendario con toggle de ligas + auto-refresco al
  entrar (`shouldRefreshLeague`, TTL 24h + partido vencido sin
  terminar) + botón "Actualizar" manual por liga. También se agregó
  la sección "Partidos" en Ajustes (campo de API key) porque el estado
  vacío de la pestaña depende de ella — no estaba en los primeros 4
  bloques pero era necesaria para poder probar el resto.
- Pendiente (Bloques 5-8 del spec, no incluidos en esta pasada):
  detalle de partido (sets, forma reciente, head-to-head), tabla de
  posiciones por liga. La lógica de refresco de partidos (Bloque 8) sí
  se construyó completa porque el calendario (Bloque 4) depende de
  ella directamente.
- Verificado extensivamente en browser (mobile 375×812): los 3 estados
  de la pestaña (sin key / con key sin favoritas / con favoritas),
  búsqueda+favoritos sin generar llamadas de red (confirmado con
  read_network_requests), los 5 casos de `shouldRefreshLeague`,
  paginación de catálogo y de partidos (mockeando fetch), el toggle de
  ligas sin recargar datos, el botón "Actualizar" forzando el refresco
  aunque el caché esté fresco, el flujo de cuota baja con
  Cancelar/Continuar (nuevo parámetro `onNo` en `askConfirm`, retro-
  compatible), y una llamada real a la API con key inválida para
  confirmar manejo de error end-to-end. Ícono de la pestaña reutiliza
  el `calendar` ya existente en PATHS (no se creó uno nuevo). Sin
  errores de consola en las 6 pestañas. `.gitignore` de la tarea
  anterior (api-coverage-check.json) sigue pendiente de confirmar.
- sw.js goat-v17 → v18.

## 2026-08-07 cont.3
- Bloques 5 y 6 del spec de "Partidos": detalle de partido (fase/semana,
  equipos+logos, resultado y tabla de sets firstSet..fifthSet — los que
  existan, incluye partidos "en curso" además de terminados) y tabla de
  posiciones por liga (grupos, PJ/G/P/puntos/sets, mismo lenguaje visual
  de tabla del resto de la app). Forma reciente (`/last-five-games` x2)
  y head-to-head (`/head-2-head`) se cargan bajo demanda solo al entrar
  al detalle de ESE partido, nunca al cargar el calendario — nuevo caché
  `team-stats-cache` (TTL 24h, igual criterio que matches-cache).
  Standings usa `standings-cache` (ya existía en el modelo del Bloque 1,
  quedaba sin usar hasta ahora), llave `{leagueId}-{season}`.
- Las 3 llamadas bajo demanda del detalle (forma x2 + H2H) se hacen
  secuenciales, no con Promise.all — si dispararan el confirm de cuota
  baja en paralelo se pisarían entre sí (ui.confirmDialog es un solo
  diálogo global). Con eso alcanza para evitarlo sin lógica extra.
- Nombres de campo de /last-five-games, /head-2-head y /standings no se
  pudieron verificar en vivo con una key real esta sesión — se
  construyó con parsing defensivo (variantes de nombre para posición/
  PJ/G/P/puntos/sets, inferencia de ganado/perdido con fallback a
  comparar el marcador). Vale la pena una pasada de verificación con
  una key real antes de dar esto por 100% cerrado.
- Verificado en browser: sets table con datos reales de forma (mock),
  caché de forma/H2H confirmado sin llamadas nuevas al reabrir el mismo
  partido, tabla de posiciones con datos mock, y una llamada real con
  key inválida a /last-five-games y /head-2-head que confirmó manejo de
  error end-to-end (mismo patrón que /leagues antes). Sin errores de
  consola nuevos en las 6 pestañas (solo los 401 esperados de las
  pruebas con key falsa).
- Con esto quedan completos los 8 bloques del spec de "Partidos".
- sw.js goat-v18 → v19.

## 2026-08-07 cont.4
- Corregido el parsing defensivo de los Bloques 5-6 con la doc oficial
  (openapi.json de Highlightly, provista por Martín). Cambios reales:
  - `/last-five-games` y `/head-2-head` devuelven un array plano de
    VolleyballMatchResponseDto (sin envoltorio `{data:[...]}`, a
    diferencia de `/leagues` y `/matches`) — `apiListOf()` ya lo
    manejaba bien, sin cambios ahí.
  - No existe campo `winner` en ningún match — se saca del bloque
    muerto en `matchResultForTeam`, queda solo la inferencia por
    `state.score.current` (confirmado que es siempre string "N - M",
    formato de sets ganados, nunca objeto).
  - `/standings` (VolleyballStandingsDto) NO tiene sets a favor/en
    contra como pedía el spec original — tiene `scoredPoints`/
    `receivedPoints` (puntos de rally en la temporada). Se ajustó
    `standingRowFields`/`standingsGroupHTML` a los nombres reales
    (`gamesPlayed`, `wins`, `loses` -sic-, `points`, `scoredPoints`,
    `receivedPoints`) y la columna pasó de "Sets" a "Puntos +/-".
  - La respuesta de `/standings` es el objeto `{groups, league}`
    directo, sin envoltorio de paginación — se simplificó
    `standingsHTML()` en base a eso.
- **Hallazgo importante, no es un bug de código**: probado con una key
  real (que Martín va a regenerar después de esta sesión), confirmado
  que los headers `x-ratelimit-requests-limit/remaining` casi nunca
  llegan a JS al llamar directo a volleyball.highlightly.net desde el
  navegador — el servidor no los incluye en
  `Access-Control-Expose-Headers`, así que CORS los esconde de
  `fetch().headers` aunque sí viajen en la respuesta real (confirmado:
  solo `content-type` es legible). El indicador de cuota queda
  entonces casi siempre en "Sin datos de cuota todavía" — el fallback
  que ya pedía el spec para "headers ausentes" cubre este caso tal
  cual, pero en la práctica va a ser el estado permanente, no
  temporal. No hay arreglo posible sin backend propio.
- Verificado extensivamente con la key real contra el servidor en
  vivo: catálogo (`/leagues?leagueName=Nations League`), calendario
  completo de la liga (116 partidos reales, headers de fase/semana
  reales: "Final", "3rd Place", "Semi-finals"...), detalle de un
  partido real (sets, forma reciente con W/L reales, 10 enfrentamientos
  de head-to-head reales), y tabla de posiciones completa (15 equipos,
  datos reales). Todo renderizó correctamente, sin errores de consola.
  Key usada solo en este entorno de prueba local — nunca se commiteó
  ni se subió a ningún lado.
- sw.js goat-v19 → v20.

## 2026-08-07 cont.5
- Fusionado Historial dentro de Progreso: se quitó "historial" de
  NAV_ITEMS (la función pasó a llamarse `historyListHTML()`, sin su
  propio `<header>`) y Progreso ahora arranca con un segmentado
  "Resumen"/"Historial" (`ui.progressSection`, default "resumen") que
  decide qué cuerpo mostrar debajo del mismo header. `finishSession()`
  → "summary-close" ahora aterriza en `ui.tab="progreso"` +
  `ui.progressSection="historial"` en vez de la vieja pestaña.
- Nota para Martín: el spec asumía que esto dejaba la barra en 4
  pestañas y que Partidos se sumaría después a 5 — pero Partidos ya
  estaba implementado de la sesión anterior, así que quedó en 5 pestañas
  directo (Entrenar/Ejercicios/Progreso/Partidos/Ajustes), no en 4.
- Verificado en browser: sin sesiones ambos sub-estados muestran su
  empty state de siempre bajo el segmentado; con sesiones, Historial
  se ve y funciona igual que antes (expandir, repetir, eliminar);
  terminar una sesión de prueba aterriza en Progreso→Historial;
  recorrido de las 5 pestañas sin errores de consola.
- sw.js goat-v20 → v21.

## 2026-08-08
- Viewport bloqueado: `maximum-scale=1, user-scalable=no` en el meta
  viewport (index.html) + `touch-action: manipulation` en `html`
  (estilos.css) — sin zoom por pellizco ni doble-tap en iOS.
- Inputs de tiempo (serie tipo "time" y "Segundos" del editor de
  rutina) ahora reformatean en vivo tecla a tecla: nueva
  `digitsToClockDisplay()` reconstruye "M:SS"/"H:MM:SS" a partir de
  los dígitos tecleados (últimos 2 = segundos, resto = minutos, y si
  sobran más de 2 ahí, lo que sobra al inicio son horas), sin rellenar
  la primera unidad a 2 dígitos mientras se escribe (nueva
  `fmtClockInput()`, distinta de `fmtClock()` que sigue igual para
  displays de solo lectura). `reformatClockInputLive()` reescribe el
  input en el momento (cursor al final) y devuelve los segundos ya
  convertidos, que se guardan en el mismo evento `input` sin esperar
  blur — `parseClock()` no cambió, solo ahora se le pasa siempre un
  string ya bien formado.
- Verificado en browser simulando la secuencia exacta del spec
  ("1"→"3"→"0" da "0:01"→"0:13"→"1:30", 90s guardados en el estado en
  cada tecla) en ambos campos, cursor confirmado al final tras cada
  reformateo, sin errores de consola en las 5 pestañas.
- sw.js goat-v21 → v22.

## 2026-08-08 cont.
- Reescritura completa de la pestaña "Partidos" (reemplaza toda la
  implementación anterior, no la parchea):
  - **Bloque 1**: `callVolleyballApi()` con contador de cuota manual
    y preciso (`api-usage.volleyball = {date, count}`, +1 por llamada
    real que efectivamente volvió con respuesta — no por headers).
    Confirm si count>=95.
  - **Bloque 2**: equipos favoritos (`settings.favoriteTeams`, objeto
    completo {id,name,logo}) como fuente principal; ligas favoritas
    quedan solo como acceso rápido en Explorar/Tabla. Búsqueda de
    equipos explícita (botón/Enter, nunca al tipear), sin catálogo
    completo, cacheada 7 días por texto exacto.
  - **Bloque 3**: `NATIONAL_TEAM_FLAGS` + `teamFlagOrLogo()` — bandera
    real (flagcdn.com) para selecciones, logo de la API para clubes,
    nunca emojis. Centralizado en `teamLogoHTML()`, usado en todos
    lados (calendario, detalle, tabla, forma, H2H).
  - **Bloque 4**: `fetchTeamMatches()` (2 llamadas home+away, merge
    sin duplicados) + `matches-cache.byTeam`/`byLeague` separados.
  - **Bloque 5**: 3 sub-secciones con segmentado (Mis equipos/Explorar
    ligas/Tabla). "Mis equipos" tiene calendario mensual armado a mano
    (sin librería), navegable, con puntos por día y panel de partidos
    al tocar un día, más chips Hoy/Esta semana/Próximos 7 días que
    cambian a lista agrupada por fecha (nunca plana).
  - **Bloque 6**: forma reciente como píldoras de color (no números
    sueltos), head-to-head como filas con el estilo visual del resto
    de listas de partidos (acento azul + negrita al que ganó).
  - **Bloque 7**: indicador "{count}/100 solicitudes usadas hoy" en
    rojo si count>=90.
- **Bug real encontrado y corregido durante la verificación**: mostrar
  una fecha "YYYY-MM-DD" de la grilla/listas con
  `fmtDate(dateKey)`/`fmtDateShort(key)` directo hacía `new
  Date("YYYY-MM-DD")`, que el motor JS interpreta como medianoche UTC
  — en husos horarios negativos (Chile) mostraba el día ANTERIOR.
  Nuevo helper `localKeyToDate()` reconstruye el Date a mano en huso
  local antes de formatear. Se aplicó en el panel de día de la grilla
  y en las listas de accesos rápidos/agrupado por semana. El mismo
  patrón de bug existe en `bucketLabel()` de la pestaña Progreso
  (preexistente, no tocado esta sesión — quedó como tarea aparte).
- Nota para Martín: la regla de CLAUDE.md "no reproducir escudos/
  logos de clubes o marcas registradas" (sección Diseño visual) choca
  con lo que pediste explícitamente para Partidos (mostrar logos
  reales de equipos vía la API). La traté como no aplicable a esta
  pestaña — si quieres, ajusto la redacción de esa regla para que
  quede explícito que es solo para el resto de la app.
- Verificado extensivamente en browser con datos mock y con la key
  real: calendario mensual (navegación de mes, puntos, panel de día
  con fecha correcta), accesos rápidos agrupados, Explorar ligas
  (favoritos, buscador, header de fase real "SEMIFINALES"), Tabla
  (favoritas + buscador + posiciones con banderas), detalle de partido
  con píldoras de forma real (W/L correctos) y H2H con acento de color,
  búsqueda de equipos (cero llamadas al tipear, 1 al buscar, 0 en
  caché repetida, favorito guarda objeto completo), contador de cuota
  exacto (verificado llamada por llamada contra el contador), reseteo
  diario, y el diálogo de confirmación a partir de 95. Sin errores de
  consola reales en las 5 pestañas (un 403 de una imagen externa de
  flagcdn con fallback ya manejado, no es un error de la app).
- sw.js goat-v22 → v23.

## 2026-08-08 cont.2
- Se cerró la tarea pendiente anotada en la entrada anterior: el mismo
  bug de fecha UTC vs. local existía también en `bucketLabel()` de la
  pestaña Progreso (gráfico de vista semanal) — llamaba
  `fmtDateShort(key)` directo sobre el "YYYY-MM-DD" de `weekKey()`, que
  `new Date(iso)` interpreta como medianoche UTC y en Chile (UTC-4/-3)
  podía mostrar el domingo anterior en vez del lunes real en el eje X.
  Se reutilizó el helper `localKeyToDate()` (ya definido en la sección
  de Partidos, mismo scope de módulo): `bucketLabel()` ahora hace
  `fmtDateShort(localKeyToDate(key))` para la vista semanal (la vista
  mensual ya construía su propio Date local, sin cambios ahí).
- Verificado en el navegador (huso America/Santiago, UTC-4, mismo huso
  del entorno de prueba): con sesiones de prueba en semanas cuyo lunes
  es 27-jul y 10-ago, el gráfico de Progreso (`Chart.getChart().data.
  labels`) mostraba antes "09-ago" (domingo, incorrecto) y ahora
  "10-ago"/"27-jul" (lunes correcto) en ambos buckets.
- sw.js goat-v23 → v24.

## 2026-08-08 cont.2
- Cambio de tipografía (solo fuentes, sin tocar layout/colores/lógica):
  Inter → IBM Plex Sans, JetBrains Mono → IBM Plex Mono en todo
  estilos.css (19 apariciones reemplazadas). Barlow Condensed intacto.
  `<link>` de Google Fonts en index.html actualizado al mismo combo
  (preconnect existente reutilizado, sin duplicar).
- Revisión de pesos: IBM Plex Sans importa 400/500/600 (sin 700) e
  IBM Plex Mono importa 500/600/700 (sin 400). Encontrados y corregidos
  2 casos que hubieran caído a negrita sintética del navegador sin
  avisar: `.vt-scoreboard small` (heredaba Mono con weight 400 → 500) y
  `.vt-cal-cell.is-today .vt-cal-daynum` (heredaba Sans con weight 700
  → 600). Revisado también app.js por font-weight inline — los que
  tiene (600/700 sobre `.vt-mono` o el body font) ya calzaban con los
  pesos importados, sin cambios ahí.
- Verificado en browser: `document.fonts` confirma las 3 familias
  cargadas con los pesos reales usados (Barlow 700/800, Plex Mono 500,
  Plex Sans 400/600) sin pedir ningún peso no importado; recorrido de
  las 5 pestañas sin errores de consola reales (un 401 esperado de una
  key de prueba falsa).
- sw.js goat-v24 → v25.

## 2026-08-26
- Auditoría (app.js/estilos.css/index.html contra CLAUDE.md): sin
  funciones/CSS realmente huérfanos salvo `.vt-card-button` (CSS
  muerto) y el ícono `history` en PATHS (huérfano desde que Historial
  dejó de ser pestaña propia). Inconsistencia real encontrada: el
  manejo de error de API en Partidos no es uniforme — "buscar equipo"
  y "actualizar liga" usan `alert()`, la tabla de posiciones muestra
  el error inline (`ui.standingsErrorMsg`). Sigue sin resolver la
  tensión ya marcada antes entre la regla de CLAUDE.md "no reproducir
  logos de clubes" y lo que Partidos hace a propósito. No se arregló
  nada de esto todavía, solo quedó documentado.
- Buscador + filtro de rango en Historial (dentro de Progreso):
  `ui.historyQuery`/`ui.historyRange`, AND entre ambos, estado vacío
  propio ("Nada por acá") distinto del de historial totalmente vacío.
- Compartir como imagen: `buildShareBlob()` dibuja una tarjeta
  1080x1350 a mano con Canvas (fondo negro, título GOAT, y según el
  contexto duración/volumen/series/PRs o un PR puntual grande),
  esperando `document.fonts.ready` para usar Barlow Condensed/IBM Plex
  Mono reales. `shareImage()` intenta `navigator.share` con el archivo
  y cae a descarga normal si no está disponible. Botón "Compartir" en
  el resumen de fin de sesión y por cada PR reciente en Progreso.
- Personalidad en estados vacíos: `emptyHTML()` ahora antepone
  `icons/goat-face.png` (72px, opacity 0.55, con `onerror` que lo
  oculta sin romper el layout si el archivo no existe) y se ajustó el
  tono de los estados vacíos más prominentes (Rutinas, Historial,
  Progreso, Ejercicios, Partidos sin key/equipos/ligas) manteniendo
  título+detalle+acción igual que antes. `icons/goat-body.png` como
  detalle sutil (56px, opacity 0.3) en la esquina del resumen de fin
  de sesión.
- **Pendiente real**: `icons/goat-face.png` e `icons/goat-body.png`
  nunca llegaron adjuntos a pesar de que el prompt decía que sí — no
  están en ningún lado del disco (se buscó en Descargas y home). El
  código ya está listo para ambos (con fallback que los oculta
  gracefully mientras no existan) — falta que Martín los mande para
  que se vean.
- Verificado en browser: búsqueda+rango de historial con AND real
  (confirmado con 4 sesiones de prueba), las 2 tarjetas compartibles
  generadas con Canvas real (PNG de ~75KB, fuentes correctas
  confirmadas visualmente, no fallback de sistema), estados vacíos con
  fallback gracioso sin imagen rota ni layout roto, recorrido de las 5
  pestañas sin errores de consola reales (solo los 404 esperados de
  los 2 archivos que faltan).
- sw.js goat-v25 → v26.

## 2026-08-26 cont.
- Fix real: reemplazar un ejercicio (modo Organizar) DENTRO de una
  sesión activa con routineId ahora agrega el ejercicio viejo a
  `session.explicitlyRemoved` (mismo array que ya usaba el botón de
  basura) antes de sobrescribir el exerciseId — así el diff de
  sincronización al finalizar detecta la baja Y el alta, no solo el
  alta. El editor de rutina no se tocó (ahí reemplazar ya escribía
  directo, sin pasar por este mecanismo). Verificado de punta a punta:
  rutina con 2 ejercicios → sesión → reemplazo en Organizar → finalizar
  → sincronizar → reabrir la rutina guardada y confirmar que el
  ejercicio viejo ya no está y el nuevo sí.
- Se quitó la pestaña "Partidos" (queda de lado por ahora, no
  eliminada del historial de git): NAV_ITEMS, toda la sección "Vista
  Partidos" de app.js (~940 líneas: callVolleyballApi y todos sus
  helpers, las 3 sub-secciones, banderas, etc.), las llaves de
  localStorage asociadas, la sección de Ajustes con la API key, y el
  CSS específico (.vt-cal-*, .vt-standings-*, .vt-form-pill*). También
  se limpiaron 2 huérfanos que quedaron sueltos (el ícono `forward` y
  la llamada a `quotaLabelHTML`). No se migró ni limpió activamente
  ningún dato ya guardado en localStorage de quien la haya probado —
  el código ya no los lee ni escribe, como se pidió. CLAUDE.md
  actualizado con una nota corta en vez del detalle completo de
  arquitectura que tenía antes.
- Se copiaron icons/goat-face.png e icons/goat-body.png (del zip
  goat-emptystate-assets que Martín mandó en un mensaje aparte) —
  quedan sirviendo la personalidad de los estados vacíos y el detalle
  del resumen de sesión de la sesión anterior, agregados también al
  APP_SHELL del service worker para que funcionen offline.
- Verificado en browser: 0 funciones/CSS huérfanos tras la remoción de
  Partidos (barrido automático de referencias), 4 pestañas sin errores
  de consola, mascota GOAT confirmada visible (fetch 200 directo al
  archivo, no solo onerror silencioso).
- **Nota sobre el deploy**: el run de GitHub Actions de este push (y
  uno de la sesión anterior) quedaron "queued" por más de 25 minutos
  sin arrancar — confirmado que no es un problema del repo/workflow
  (permisos de Actions ok, sin runs atascados en "in_progress" que
  bloqueen la cola de concurrencia "pages"), es una demora del lado de
  GitHub. No hay nada que hacer desde acá salvo esperar a que
  GitHub libere runners.
- sw.js goat-v26 → v27 (icons/goat-face.png y goat-body.png sumados
  al APP_SHELL).

## 2026-10-01
- Limpieza de código muerto confirmada post-remoción de Partidos: se
  eliminó `.vt-card-button` (CSS sin uso) y el ícono `history` de
  PATHS (huérfano desde la fusión de Historial en Progreso). Barrido
  completo de todos los íconos de PATHS contra sus llamadores
  (incluyendo los dinámicos vía NAV_ITEMS/ternarios) — el resto está
  todo en uso, no quedó ningún otro huérfano. Confirmado también sin
  ningún rastro textual de "partidos"/"volleyball"/"highlightly" en
  app.js/estilos.css/index.html.
- Modal propio para avisos informativos: `askAlert(message)` +
  `ui.infoDialog` + `infoDialogHTML()` (mismo lenguaje visual que
  askConfirm, un solo botón "Entendido", cierra con
  "info-dialog-close" o tocando el fondo). Reemplazados los 14
  `alert()` nativos que quedaban en el archivo (validaciones de
  nombre vacío en rutina/ejercicio/carpeta/grupo, JSON inválido al
  importar por archivo o pegando texto, duplicados de nombre de grupo,
  confirmación de importación exitosa/respaldo restaurado, aviso de
  ejercicio en modo %1RM sin 1RM configurado, error al generar la
  imagen para compartir). Sin alert()/confirm() nativos en ningún
  punto del archivo.
- Verificado en browser: modal de aviso con el estilo correcto
  (screenshot), cierre con el botón y con el fondo, flujo de guardar
  rutina sin nombre, grupo duplicado, e importación exitosa — los tres
  muestran el modal propio. Sin errores de consola en las 4 pestañas.
- sw.js goat-v27 → v28.

## 2026-10-01 cont. — Rediseño visual, Fase 1 de 3
- Escala de diseño en `:root` de estilos.css (--fs-*, --sp-*, --r-*,
  --track, más --line-strong #3A3A41) y TODO el CSS + los style=""
  inline de app.js remapeados a tokens. Conteo final fuera de :root:
  0 font-size sueltos, 0 letter-spacing sueltos; border-radius solo
  `0`, `50%` y esquinas parciales con token. Espaciados que quedan en
  px: 0/1px/2px, el 100px de holgura de la nav y los calc(). Valores
  que el prompt no listaba y se llevaron al token más cercano: 22px y
  26px → --sp-6.
- Fila de serie rehecha como tabla `[nº] [valor] [×] [valor] [RPE] [✓]`
  con una sola plantilla de columnas por tipo (`setColumns` en app.js,
  la usan encabezado y fila; anchos fijos como variables --col-* en
  `.vt-sets`). Trofeo de PR absoluto, no corre columnas. Encabezado de
  ejercicio: nombre siempre en --text, descanso con ícono de reloj.
- Decisión: el RPE anotado se muestra en --text a opacidad completa (ya
  no en ámbar — ámbar es solo PR). Pendiente fuera de esta fase: la
  nota de ejercicio con contenido y los checkbox de Ajustes siguen
  usando ámbar.
- Verificado a 393 y 360px: peso×reps, tiempo (con timer corriendo),
  unilateral, peso corporal, superserie, C/D/F, PR en vivo, colapsado,
  Organizar, swipe, barra de descanso y sesión minimizada. Sin errores
  de consola. Sin probar todavía en teléfono real (tacto/gestos/teclado).
- sw.js NO se subió de versión todavía (va al cerrar las 3 fases, o
  antes si se quiere publicar la Fase 1 sola).

## 2026-10-01 cont. — Rediseño visual, Fase 2 de 3
- Lista de rutinas: cada rutina es una fila (nombre, "N ejercicios ·
  última vez", ejercicios como texto con elipsis) + botón redondo de
  Iniciar. Editar/Duplicar/Mover/Eliminar pasaron a una hoja inferior
  que abre el ⋯ (`ui.actionSheet`, `actionSheetHTML`); las carpetas
  usan el mismo ⋯ para Renombrar/Eliminar y su encabezado va en
  mayúscula como los grupos de Ejercicios. "Sesión libre" sube arriba
  con borde sólido (`.vt-btn-solid`).
- Bug de PRs corregido: `prFlags()` marca una serie como PR solo si
  supera el historial Y las series anteriores de la misma sesión
  (empate no cuenta). Lo usan el resaltado en vivo y `finishSession`,
  que ahora deja UNA entrada por ejercicio en `prHits`. Decisión: la
  sugerencia de 1RM toma la mejor estimación Epley entre todas las
  series efectivas hechas del ejercicio, no solo la del PR.
- Resumen de fin de sesión rehecho, plano y sin .vt-card: titular,
  número héroe (volumen, o duración si no hubo volumen), franja de
  stats, "Esta semana", Récords, Lo que hiciste, Reparto, y botón
  "Listo". Piezas reutilizables para la Fase 3: `weekDotsHTML()`,
  `statStripHTML()`, `repartoHTML()` + `groupSetCounts()`, `fmtNum()`.
  Decisión: "1RM actualizado" / "Rutina actualizada" van en gris, ya
  no en verde (verde es solo serie completada). En sesión libre no se
  muestra la línea de comparación "vs la última vez".
- Verificado a 393 y 360px: 3 series iguales → 1 PR en vivo y 1 fila;
  45/47,5/50 → 3 en vivo y 1 fila con 50; hoja ⋯ (editar, duplicar,
  mover, eliminar con confirmación) en rutina y carpeta; aplicar 1RM;
  sincronizar rutina; sesión libre → guardar como rutina; sesión sin
  volumen (héroe = duración); estado vacío de Rutinas. Sin errores de
  consola. No probado: el botón Compartir del resumen (la imagen no
  cambió en esta fase, pero no se generó una de prueba).
- Pendiente fuera de fase: "Nueva carpeta" y "crear ejercicio" en los
  modales siguen en ámbar (.vt-modal-add).

## 2026-10-01 cont. — Rediseño visual, Fase 3 de 3 (cierre)
- Progreso/Resumen rehecho: pestañas subrayadas, "Esta semana"
  (`weekDotsHTML` + `statStripHTML`), gráfico único de barras de
  volumen (período actual en azul, eje desde 0, sin caja) con rango de
  4 opciones (1M/2M/6M/1A, mensual solo en 1A), Reparto, Récords
  recientes (máx. 3, uno por ejercicio) y "Tus ejercicios" (destacados
  o los 5 más entrenados, con mini curva SVG). Tocar una fila abre el
  detalle del ejercicio (`ui.progressDetail`): gráfico con métrica y
  rango, soporte unilateral, 1RM editable y compartir récord.
- Se fueron: vistas Total/Grupo/Ejercicio, el desplegable de ejercicio,
  el panel "Tus máximos", `.vt-card` y los rangos 1SEM/2SEM/4M/8M.
- Decisiones no pedidas en el prompt: (1) botón "Ver todos" bajo "Tus
  ejercicios", que abre el detalle de cualquier ejercicio con historial
  — sin esto los no destacados y los de tiempo quedaban sin gráfico;
  (2) el gráfico rellena en 0 los períodos sin sesiones, para que el
  eje sea continuo y el período actual siempre exista; (3) en el
  gráfico unilateral el lado derecho va en blanco, ya no en ámbar;
  (4) en Organizar, "N seleccionados" pasó a "N elegidos" para que
  quepa a 360px.
- Bug latente arreglado: `localKeyToDate` se había borrado junto con
  Partidos y las vistas Total/Grupo de Progreso tiraban error al
  abrirlas. Restaurada (la usa `bucketLabel`).
- Formato de números unificado en toda la app (`fmtNum`, espacio antes
  de la unidad): fmtSet, fmtPRValue, badge de 1RM, cálculo de %1RM.
- CLAUDE.md: sección "Escala de diseño" + patrones. sw.js v28 → v29.
- Regresiones verificadas a 393 y 360px (sin errores de consola):
  swipe, long-press → Organizar, Organizar completo, superseries,
  colapsados, tiempo con timer, unilateral, peso corporal, C/D/F en
  vivo y completadas, PR en vivo, barra de descanso, sesión
  minimizada, mover a carpeta, sesión libre → rutina, sincronizar
  rutina, 1RM desde resumen y desde detalle, vacíos de Rutinas y
  Progreso, generación de las dos imágenes de compartir.
- Pendiente: probar tacto, gestos y teclado en teléfono real. Ámbar
  fuera de PR que sigue sin tocar: nota de ejercicio con contenido,
  checkbox de Ajustes, "Nueva carpeta"/"crear ejercicio" en modales.

## 2026-10-02 — Rediseño visual, Fase 4: pestaña Ejercicios
- `exerciseStats()` nueva (mejor marca, último uso y una marca por
  sesión, calculada una vez por render); la usan la lista de
  Ejercicios, "Recientes" y "Tus ejercicios" de Progreso. Filas nuevas
  (`catalogRowHTML`): "Mejor 53 kg · hoy", mini curva con 3+ sesiones y
  chevron; orden por último uso y después los sin registros A–Z;
  contador de grupo "11 · 3 este mes"; fila deslizable "Recientes".
- El detalle de ejercicio de la Fase 3 ahora se abre también desde
  Ejercicios (se dibuja sobre la pestaña de origen) y ganó un ⋯ con
  Editar / Eliminar; el lápiz, el basurero y los chips de tipo/1RM
  salieron de la lista. Decisiones no pedidas: Recientes se oculta
  mientras se busca; al volver del detalle se restaura el scroll de la
  lista; un ejercicio con historial pero solo en 0 kg muestra la fecha
  sin "Mejor"; el detalle de un ejercicio sin historial muestra un
  texto en vez del gráfico vacío.
- Verificado a 393 y 360px sin errores de consola: búsqueda (mantiene
  el foco), colapso con memoria, crear/renombrar/recolorear grupo,
  crear ejercicio con +, editar y eliminar desde el detalle, y los
  selectores de sesión y de editor de rutina (sin cambios). sw.js v30.
  Pendiente: probar en teléfono el deslizado de Recientes.

## 2026-10-02 cont. — Mejoras, Fase 1 de 5: robustez y Ajustes
- Pitido de descanso: onda cuadrada 1200 Hz, ganancia 0,9 con
  compresor, 3 pitidos de 0,3 s + aviso corto a los 3-2-1 s; vibración
  final [400,150,400,150,400]. Barra de descanso con −15 s / +15 s
  (`adjustRest`), y ahora se arma una vez por descanso en vez de
  reescribirse cada 250 ms (un toque podía perderse).
- Datos: `navigator.storage.persist()` al cargar; `save()` con
  try/catch y aviso único con botón Exportar; `settings.lastExportAt` +
  banner de recordatorio en Rutinas (pospone 7 días con
  `settings.backupSnoozeUntil`). Decisión no pedida: el respaldo ahora
  incluye también `exercise-groups` (antes los grupos y sus colores no
  viajaban). No existe exportar "copiando el texto": solo por archivo.
- Ajustes: interruptores (`.vt-switch`), nombres en formato normal,
  "Último respaldo" y "Almacenamiento protegido". Áreas táctiles de
  44×44 con ::before en ⋯, íconos, check, RPE, píldoras y botones de
  texto. Pendiente: oír el pitido y probar los interruptores en el
  teléfono.

## 2026-10-02 cont. — Mejoras, Fase 2 de 5: detalles de datos
- Detalle de ejercicio (peso × reps): línea "Estimado: 67,5 kg de
  53 × 8" + "Usar" (`bestEpley`, `oneRMHintHTML`), visible sin 1RM
  guardado o si difiere más de 5%. Decisión: el estimado se redondea a
  2,5 kg, igual que la sugerencia del resumen de sesión (`epley1RM`
  compartido).
- Gráfico de peso máx. del detalle: el eje Y parte en el mínimo del
  rango × 0,85 redondeado a múltiplo de 5; volumen, reps y tiempo
  siguen desde 0.
- "Tus ejercicios": el valor grande es el récord histórico y el
  subtítulo agrega "· última 45 kg" si la última sesión quedó debajo.
  Ejercicios: "Sin marca · ayer" cuando hay uso pero ninguna marca.

## 2026-10-02 cont. — Mejoras, Fase 3 de 5: Historial
- Fin del descanso: bocina de marcador sintetizada (un toque largo) en
  vez de los 3 pitidos, a pedido de Martín; sin cuenta regresiva.
- Historial rehecho: filtros como píldoras (Todo/1M/3M/1A), sesiones
  agrupadas por mes ("OCTUBRE 2026 · 3 SESIONES · 7,3 t") y fila de
  sesión con el patrón de la fila de rutina + chevron y trofeo con la
  cantidad de récords (`sessionPRs()`, cacheado por render).
- Detalle de sesión nuevo (`sessionDetailHTML`, `ui.sessionDetail`):
  franja de stats, "Lo que hiciste" con notas (`doneListHTML`, ahora
  compartido con el resumen), botón Repetir y ⋯ con Eliminar. Se
  fueron el acordeón del historial y `.vt-metric-toggle`.

## 2026-10-02 cont. — Mejoras, Fase 4 de 5: editor de rutina
- Editor rehecho con el lenguaje de la sesión en vivo: encabezado con
  flecha + eyebrow y nombre sin caja; objetivos como fila de tabla
  (`targetColumns`, mismas clases que la fila de serie); el encabezado
  de la columna de carga es el selector KG / %1RM; nota del entrenador
  como link "+ Nota" que despliega un textarea sin caja
  (`ui.editorOpenNotes`); "Agregar ejercicio" con borde sólido.
- Cambios sin guardar: `openEditor` guarda una foto del estado y
  `leaveEditor` pide confirmación al salir. Decisión no pedida: el
  mismo aviso aparece al cambiar de pestaña desde el editor (antes se
  perdían los cambios en silencio).
- Verificado: Organizar + superseries, selector de ejercicios, %1RM con
  cálculo en vivo, rutina nueva, unilateral, 393 y 360px. A 360px el
  selector KG/%1RM sobresale 3-7px de su columna (no se corta).

## 2026-10-02 cont. — Mejoras, Fase 5 de 5: saltos y carga (cierre)
- Saltos en gimnasio: `exercise.countsJumps` (por defecto solo
  Pliometría), interruptor "Cuenta como saltos" en el modal de
  ejercicio, `sessionJumps()`; línea "48 saltos en gimnasio" en el
  resumen y en el detalle de sesión; sección en Progreso con número de
  la semana, comparación y barras. Siempre con el pie "no incluye
  cancha".
- Carga de sesión: pregunta "¿Qué tan dura fue?" (1–10) en el resumen
  → `session.rpe`; `sessionLoad` = RPE × minutos (UA); sección "Carga
  semanal" en Progreso (solo sesiones con RPE, el pie cuenta las que
  no tienen) y "RPE 7 · 406 UA" editable en el detalle de sesión.
- Progreso ahora monta varios gráficos (`mountBars`, `extraCharts`).
  Decisiones: los gráficos de saltos y carga usan los mismos períodos
  que el de volumen (mensual en 1A); la sección Carga aparece recién
  cuando alguna sesión tiene RPE; tocar el RPE elegido lo quita.
- CLAUDE.md: sección "Datos" + patrones nuevos. sw.js v30 → v31.
- Regresiones verificadas en el navegador: ±15 s, exportar e importar
  (archivo y pegando), repetir desde el detalle, editor con
  superseries y %1RM, Organizar en el editor, rutina nueva, sesión
  libre, unilateral en editor y en el conteo de saltos. Sin errores de
  consola. Pendiente en teléfono: volumen de la bocina, interruptores,
  deslizar/tocar con el dedo.

## 2026-10-02 cont. — Exportación diferenciada
- El botón de exportar en Ajustes abre una hoja con 4 opciones: Todo
  (respaldo), Rutinas, Entrenamientos y Ejercicios (`EXPORT_KINDS`,
  `buildExportData`, campo `kind` en el archivo). Rutinas y
  Entrenamientos incluyen los ejercicios y grupos que usan; los
  parciales van sin 1RM. Los parciales intentan la hoja de compartir
  del sistema y, si no se puede, se descargan.
- Importar: solo el respaldo completo reemplaza; los parciales se
  agregan (sesiones fusionadas por id, grupos nuevos por nombre).
  Archivos viejos sin `kind` siguen funcionando igual.
- Verificado en el navegador: los 4 archivos, importar rutinas en un
  estado "de amigo" (no pisa su 1RM, crea ejercicio y grupo faltantes),
  fusionar sesiones, reimportar sin duplicar, respaldo completo. No
  probado: la hoja de compartir del sistema (solo existe en teléfono).
  sw.js v31 → v32.

## 2026-10-02 cont. — Datos personales: borrar y no recibir por error
- Ajustes → "Borrar datos personales": hoja con Entrenamientos (todo
  el historial) y 1RM (de todos los ejercicios), cada uno con
  `askConfirm`; no toca rutinas, ejercicios ni grupos.
- Importar un archivo parcial ya no trae datos personales por
  accidente: el 1RM se descarta siempre, y si el archivo trae
  entrenamientos pregunta antes ("agrégalos solo si son tuyos"); con
  "no" importa igual las rutinas si las hay. El respaldo completo
  sigue restaurando todo, y su confirmación ahora lo dice.
- Verificado en el navegador: ambos borrados (y que Progreso,
  Ejercicios y Rutinas quedan bien con el historial vacío), importar
  entrenamientos con sí/no, archivo mixto, y restaurar desde respaldo.

## 2026-10-02 cont. — Compartir una rutina (texto o archivo)
- ⋯ de cada rutina → "Compartir" → hoja con "Como texto" y "Como
  archivo". Texto: mensaje con cabecera + JSON compacto, por la hoja de
  compartir del sistema; si no existe o falla, modal con el texto y
  botón Copiar. Archivo: .json por compartir o descarga.
- "Pegar para importar" ahora acepta el mensaje completo aunque traiga
  texto antes o después (`extractJSON`), y tolera comillas tipográficas.
  Reimportar una rutina que ya existe conserva la carpeta propia.
- Verificado en el navegador con la API de compartir simulada: texto,
  archivo, respaldo al modal, importar el mensaje con saludo incluido.
  No probado: la hoja de compartir real, WhatsApp, ni el botón Copiar
  (el portapapeles no está disponible en el panel de pruebas).

## 2026-10-07 — Pulido de octubre, Fase 1 de 4: datos
- Duración corregible: al finalizar una sesión de más de 2,5 h aparece
  un modal propio ("Guardar así" / "Ajustar") con los minutos
  sugeridos = inicio → última serie marcada (`st.doneAt`, que se
  registra al marcar y no se guarda en la sesión final). En el detalle
  de sesión la duración se toca para editarla (`durationDialogHTML`,
  `statStripHTML` acepta celdas con acción). La carga se recalcula sola.
- Saltos compara contra la semana pasada hasta el mismo día y hora
  ("a esta altura la semana pasada"). El detalle de sesión muestra el
  volumen en kg (t solo en totales de semana/mes). Notas sin cursiva.
- Verificado a 393px: sesión de 3:12 h (sugiere 58 min), ajustar,
  editar en el detalle y recálculo de UA. Sin errores de consola.

## 2026-10-07 cont. — Pulido, Fase 2 de 4: íconos sin recuadro y acciones
- `.vt-btn-icon` sin fondo ni borde: área de 44×44, ícono de 24px,
  fondo solo al presionar (Rutinas, Ejercicios, Grupos, los 4 Volver y
  Ajustes). ▶ de cronometrar sin círculo, en azul. "Agregar serie" es
  un botón de texto; "Agregar ejercicio" con borde sólido.
- Sesión en vivo: ⋯ en el encabezado con Organizar ejercicios y
  Descartar sesión; se fueron la fila del botón "Organizar" y el
  "Descartar" del pie (Finalizar ocupa todo el ancho). Editor: ⋯ con
  Organizar. El long-press sigue entrando a Organizar.
- Progreso: un solo selector de rango (`.vt-range-bar`, pegado arriba
  al hacer scroll), fuera de Volumen/Saltos/Carga.

## 2026-10-07 cont. — Pulido, Fase 3 de 4: modo Organizar
- Organizar es ahora un modo modal (`organizeViewHTML`, igual en sesión
  y editor): encabezado propio Cancelar · ORGANIZAR · Guardar
  (`.vt-mode-head`), sin nav ni barras flotantes mientras está activo,
  filas compactas de 56px con nombre + "3 series" y barra de color
  continua, círculo de selección con borde marcado, y UNA barra
  inferior pegada al borde (guía sin selección; cuenta + Eliminar /
  Agrupar / Reemplazar con selección).
- Sin cambios en la lógica: borrador, SortableJS, `explicitlyRemoved`
  y long-press. Verificado en sesión y editor a 393 y 360px: agrupar,
  eliminar, reemplazar, cancelar, guardar, long-press y reordenar
  (este último simulando el evento de SortableJS, no con el dedo).

## 2026-10-07 cont. — Pulido, Fase 4 de 4: paleta de grupos (cierre)
- `DEFAULT_GROUPS` con colores nuevos que no chocan con los reservados
  ni se repiten; `GROUP_PALETTE` = esos 7 + #E3C94F y #7FA7FF.
  Migración única (`migrateGroupColors`, `settings.groupPaletteV2`):
  solo cambia los grupos predefinidos que seguían con su color viejo
  por defecto. También se aplica al importar un respaldo viejo.
- Limpieza: `.vt-btn-outline` es sólido por defecto y desaparece
  `.vt-btn-solid` (ya no quedaban botones punteados).
- CLAUDE.md: regla de ícono-acción sin recuadro, colores reservados y
  paleta de grupos, unidades de volumen, notas sin cursiva, encabezado
  de modo, ⋯ en encabezados, selector de rango único. sw.js v32 → v33.
- Regresiones verificadas en el navegador (393px, y Organizar además a
  360px): Organizar en sesión y editor (eliminar, agrupar, reemplazar,
  cancelar, guardar, long-press; reordenar simulando el evento de
  SortableJS), superseries, descartar desde el ⋯, finalizar sesión de
  3:12 h, editar duración y recálculo de carga, crear y recolorear
  grupo, selector de rango único, botones Volver (44×44). Sin errores
  de consola. Pendiente en teléfono: arrastrar con el dedo en
  Organizar y el tacto de los íconos sin recuadro.

## 2026-10-22 — Auditoría, Fase 1 de 4: accesibilidad y contraste (A1, A2, A4, A13)
- Campos de serie con nombre ("Serie 2, kilos"), check con `aria-pressed` y
  "Marcar / Desmarcar serie N"; selectores con `aria-pressed`, nav con
  `aria-current`. Ayudante único de diálogos (`setupDialogs`): rol, foco
  adentro, Tab encerrado, Escape cierra, foco de vuelta al botón que abrió.
- Tokens `--red-fill` #B24A40 y `--red-text` #D46A60; `--line-strong` pasa a
  #68687A. `<main>`, h2 en nombres de rutina/ejercicio, `#sr-live` polite
  (fin del descanso), texto alternativo en gráficos, foco visible en
  buscadores, sin pop del trofeo con movimiento reducido.
- Verificado en el navegador a 390 y 360 px (foco, Escape, Tab, etiquetas,
  colores calculados). Pendiente: probar con VoiceOver en el teléfono.

## 2026-10-22 cont. — Auditoría, Fase 2 de 4: sesión y gestos (A3, A5, A7, A8, A12)
- A3: el viewport sigue bloqueado; pellizcar con dos dedos agranda <main>
  (hasta 3×) y al soltar vuelve en 250 ms (inmediato con movimiento
  reducido). El segundo dedo cancela swipe, long-press y arrastre de
  Organizar (sin reordenar). La barra de Organizar pasó fuera de <main>.
- A5: encabezado de sesión en grilla, título a 2 líneas máx.; bajo 380px
  tiempo y volumen van en una segunda fila. A8: nombre del ejercicio a todo
  el ancho; descanso, nota y colapsar en la línea de "Última vez". A7: borrar
  una serie muestra "Serie eliminada · Deshacer" 5 s. A12: barrita en las
  hojas y cierre arrastrando > 80 px o con un tirón rápido.
- Verificado a 390 y 360 px con toques simulados. Pendiente en el teléfono:
  pellizco real, swipe + deshacer y cerrar hojas deslizando.

## 2026-10-22 cont. — Auditoría, Fase 3 de 4: textos, formularios y vacíos (A6, A9–A11, A14, A15)
- A6: `askConfirm(message, onYes, { label, danger, onNo, cancelLabel })`; las
  18 llamadas tienen un verbo que repite la acción ("Descartar sesión",
  "Eliminar rutina", "Finalizar y guardar", "Borrar 1RM"…). A9: chevron en
  los selects. A10: Progreso vacío con "Empezar una sesión". A11: primer uso
  sin atenuar el catálogo y con el primer grupo abierto (openExerciseGroups
  sin definir = primer grupo).
- A14: "Bocina al terminar el descanso", línea para instalar GOAT si el
  almacenamiento no está protegido, calentamiento "C", Historial con saltos
  (o nada) en vez de "0 kg". A15: piso del gráfico de peso como
  suggestedMin (marcas parejas) y la última barra siempre con fecha.
- A16 (mayúsculas) va con las reglas de la Fase 4. Verificado a 390 y 360 px.

## 2026-10-22 cont. — Auditoría, Fase 4 de 4: decisiones B1, B2, B3 (+ A16)
- B1: `--blue-text` #5A8BEE para todo texto o ícono azul (eyebrows, nav y
  pestaña activas, links, Guardar de Organizar, deltas, reloj y descanso);
  `--blue` queda para rellenos y bordes. La mini curva sigue en `--blue`
  (es gráfico).
- B2/A16: sin eyebrow "SET 0X" en las pestañas. Mayúscula con tracking solo
  en encabezados de columna, labels de sección (ahora IBM Plex Sans 600),
  títulos de pestaña y el titular del resumen; botones, títulos de hojas,
  nav y "Organizar" en formato normal. Pantalla de sesión: 27 → 15
  elementos con `text-transform: uppercase` (contando la barra de descanso
  en ambos casos; 14 sin ella).
- B3: subrayado tenue (60% centrado, `--editable-line`) en series,
  objetivos, 1RM, descanso y RPE; azul de 2px al enfocar; sin subrayado en
  series completadas. Además: la barra de sesión minimizada ahora lleva a
  la sesión desde cualquier pestaña (antes solo se cerraba).

## 2026-10-22 cont. — Auditoría aplicada (cierre)
- CLAUDE.md: tokens nuevos, reglas de mayúsculas y eyebrows, subrayado de
  editables, diálogos, hojas, confirmaciones con verbo, deshacer serie,
  zoom temporal (con el porqué del viewport bloqueado), encabezados de
  sesión y ejercicio, y la frase corregida de los ejes (B6). La auditoría
  tiene su sección "Estado". sw.js v33 → v34.
- Regresiones verificadas en el navegador (toques simulados): swipe +
  deshacer, long-press, arrastre en Organizar, pellizco sin disparar los
  tres anteriores, barras fijas durante y después del pellizco, las 18
  confirmaciones con su verbo, 17 hojas cerradas con ✕, fondo y Escape (y
  el gesto en hoja, confirmación y selector), nav y contrastes, trofeo de
  PR en vivo. Movimiento reducido: regla CSS comprobada, no se pudo emular.
- Pendiente en el teléfono: pellizco real, swipe + deshacer, cerrar hojas
  deslizando, VoiceOver y el trofeo con "reducir movimiento" activado.

## 2026-10-22 cont. — Deslizar entre pestañas
- Pedido de Martín: cambiar de pestaña deslizando, como arrastre real. La
  pestaña sigue al dedo con la vecina al lado; al soltar, posición
  proyectada > mitad del ancho = cambia, si no vuelve; resistencia en
  Entrenar y Ajustes. Desactivado en sesión en vivo, editor, Organizar,
  detalles y diálogos. Nuevos `tabViewHTML` y `goToTab` (los usa también
  la nav); `mountChart(animate)` para los gráficos de la copia.
- Verificado con toques simulados a 390px: corto vuelve, largo cambia,
  tirón rápido cambia, extremos resisten, vertical no hace nada, segundo
  dedo cancela, sesión en vivo no se desliza, gráficos en la copia.
  Pendiente: probarlo con el dedo en el teléfono (sensación y umbral).

## 2026-10-23 — Tipografía del sistema, Fase 1 de 2: fuente del sistema
- Sin fuentes web (fuera Google Fonts, Barlow e IBM Plex). Una sola
  familia `--font` (system-ui → SF en iPhone, Roboto en Android); los
  números que iban en mono llevan `tabular-nums` (`.vt-num` y una regla
  con los componentes). Canvas de compartir y Chart.js con la misma familia.
- Jerarquía por peso: h1 32/700 sin mayúscula, nombres de bloque 20/600,
  filas 15/500, valores 18/600, botones 600. Mayúscula solo en columnas
  (11/600) y labels de sección (13/600); `--track` 0.02em. Bajo 380px el
  título de la sesión baja a 20px. Verificado a 390 y 360 px.

## 2026-10-23 cont. — Tipografía del sistema, Fase 2 de 2: grises de plataforma y regla de tinta
- Neutros nuevos: `--bg` #000 (igual en manifest y meta theme-color; el
  ícono maskable pasó de #0A0A0C a #000), `--surface` #1C1C1E,
  `--surface-2` #2C2C2E, `--line` rgba(84,84,88,.55), `--text-dim`
  rgba(235,235,245,.60) (6,4 / 5,9 / 5,3:1 sobre bg / surface / surface-2) y
  `--text-faint` rgba(235,235,245,.30). Sin grises hex propios (Chart.js y el
  canvas de compartir leen los tokens con `cssVar`).
- Regla de tinta: "Última vez" en gris + valores en blanco; botones en
  blanco; "×", "·", placeholders, RPE vacío y deshabilitados en terciario.
  Texto en `--text-dim` (por caracteres visibles, 390px): Sesión 69% → 27%,
  Rutinas 72% → 67% (sus subtítulos son secundarios por regla), Progreso
  61% → 58%. Las cifras "antes" son las del pedido; las "después", medidas
  así. Verificado a 390 y 360 px; eje X con fechas alineadas hacia adentro.
- Cierre de tipografía: CLAUDE.md con la fuente del sistema (`--font`,
  `tabular-nums`, sin fuentes web), reglas de mayúsculas, neutros con sus
  roles, regla de tinta y `--bg` #000 = manifest. Barlow e IBM Plex quedan
  registradas como descartadas (2026-10-23). Regresiones revisadas: imagen
  de compartir (sesión y PR), encabezado a 360px, columnas KG/REPS
  alineadas, gráficos, hojas y Organizar. La splash no se puede ver en el
  navegador: manifest, meta y fondo del ícono maskable quedaron en #000.

## 2026-10-23 cont. — Selección y Organizar, Fase 1 de 3: selección de texto y long-press
- Nada se selecciona salvo lo editable: `#app *` sin selección ni menú del
  sistema; inputs, textareas (Pegar para importar, texto para compartir) y
  contenteditable sí. Se fueron las reglas sueltas de `button, svg` y del h2.
  Medido con getComputedStyle: 0 textos seleccionables en Sesión, Progreso
  y Ajustes (antes 53 / 44 / 16).
- Long-press de Organizar en todo el bloque (`[data-block-idx]`), salvo
  campos, botones, check, nº de serie y cronómetro; vibración de 15 ms al
  entrar. Verificado en sesión y editor: Última vez, encabezados, "×" de
  la fila y espacios entran; check e input no; un swipe borra sin entrar.

## 2026-10-23 cont. — Selección y Organizar, Fase 2 de 3: rediseño de Organizar
- Fila `[○] [nombre + resumen] [⠿]` (asa de 44px a la derecha), fila elegida
  con tinte azul, resumen real de series (`organizeSummary`: "4 × 6 · 65 kg",
  "3 × 6 reps", "3 × 8/8 · 20 kg", "…" si difieren; sin calentamientos).
  Encabezado: guía sin selección o "N elegidos". Superseries: barra morada
  continua + "A1" morado; elegir una superserie cambia Superserie → Separar
  (`ungroupSuperset`).
- Barra de herramientas fija con Eliminar / Superserie / Reemplazar, siempre
  visibles; los que no aplican quedan `disabled` en `--text-faint` (manda el
  pedido de tipografía sobre la opacidad 0.3). Arrastre: copia levantada con
  sombra y escala, hueco como línea azul, vibración de 10 ms al soltar.
- Verificado a 390 y 360 px: elegir, eliminar, superserie, separar,
  reemplazar, cancelar, guardar y arrastrar. Nota: en este navegador
  SortableJS termina con mouseup/touchend (no pointerup); en el teléfono no
  cambia nada.

## 2026-10-23 cont. — Selección y Organizar, Fase 3 de 3: selector de ejercicios
- Hoja de 92vh con título según contexto ("Agregar / Reemplazar / Destacar
  ejercicio"), buscador, chips de grupo (Todos + grupos con su punto; se
  combinan con la búsqueda) y lista por secciones: RECIENTES (últimos 4
  usados que no están en la sesión o rutina) + una por grupo con su barrita
  de color; al buscar, una sola lista. Fila con "Mejor 53 kg · hace 4 días"
  / "Sin marca" / "Sin registros" y etiqueta "En la sesión / En la rutina".
- Selección múltiple en session/editor: círculo a la derecha y botón fijo
  "Agregar N ejercicios" (se agregan en el orden elegido con
  `addExerciseFromPicker`). Replace/featured/detail siguen con toque simple.
  "+ Crear "texto"" al final en `--blue-text`; abre "Nuevo ejercicio" con el
  nombre (y el grupo del chip) y vuelve al selector con el nuevo elegido.
- El título va en la fuente del sistema y la etiqueta en formato normal
  (manda el pedido de tipografía sobre Barlow/mono). `.vt-modal-add` dejó
  de usar ámbar (reservado para PR). Verificado a 390 y 360 px en los 4
  contextos y creando un ejercicio desde la búsqueda.
- Cierre de ambos pedidos: CLAUDE.md con la regla de selección de texto, el
  long-press en todo el bloque, la barra de herramientas de modo con
  botones desactivados visibles, las superseries en Organizar y el selector
  con chips, secciones y selección múltiple. sw.js goat-v34 → goat-v35 (una
  sola subida para los dos pedidos). Regresiones verificadas: swipe +
  deshacer sin entrar a Organizar, long-press en distintas partes del
  bloque, pellizco, Organizar completo, selector en sus 4 contextos, crear
  desde la búsqueda y copiar el texto al compartir.
- Pendiente en el teléfono: Roboto (el navegador de prueba muestra SF), la
  splash sobre #000, long-press, swipe y arrastre con el dedo.

## 2026-10-23 cont. — Menús, Fase 1 de 3: menú flotante y "Última vez"
- Componente único de menú flotante (`popoverHTML` / `positionPopover` /
  `closePopover`, `ui.popover`): anclado al botón, abre hacia abajo o
  arriba, alineado al borde según la mitad de pantalla, fondo atenuado 35%,
  entra en 140 ms y sale en 100 ms (solo opacidad con movimiento reducido).
  Usa setupDialogs (foco, Escape, Tab, retorno). Tokens nuevos: `--surface-3`
  #3A3A3C, `--fs-menu` 16px, `--r-lg` 14px.
- La línea "Última vez" se fue del bloque; ahora es un botón al inicio de la
  línea de controles que abre la sesión anterior en tabla (columnas por
  tipo, C/D/F en su color, RPE vacío "—"), "Mejor serie" y "Usar estos
  valores" (copia sobre las series sin marcar, agrega las que faltan, aviso
  "Valores copiados · Deshacer"). El deshacer pasó a ser genérico
  (`showUndoToast(texto, undo)`). Verificado a 360 y 390 px en peso,
  unilateral, peso corporal y tiempo.

## 2026-10-23 cont. — Menús, Fase 2 de 3: menú de serie con RPE entero
- Tocar el nº de serie abre el menú flotante (anillo azul en el número):
  tipo con 4 botones grandes con nombre (Normal / C Calentamiento / D Drop
  set / F Fallida; el menú sigue abierto), RPE entero 1–10 en 2 × 5 (guarda
  y cierra; tocar el elegido lo quita) y "Eliminar serie" con el deshacer
  del swipe. Se fueron la fila de 4 cajas, la fila de RPE y su input.
- Sin columna de RPE: si hay, va "@8" bajo el número y las columnas de
  valores ganan ese ancho. `setRpe()` muestra los decimales viejos
  redondeados hacia abajo sin migrar; al importar, el RPE se limpia a
  enteros 1–10 (`cleanImportedRpe`: 7,5 → 7, fuera de rango → sin RPE).
  Verificado a 360 y 390 px en peso, unilateral, peso corporal y tiempo.

## 2026-10-23 cont. — Menús, Fase 3 de 3: menús ⋯ como menú flotante
- Los ⋯ de sesión en vivo, editor, rutina, carpeta, detalle de sesión y
  detalle de ejercicio abren el menú flotante (`MENU_KINDS`,
  `actionsMenuHTML`), sin título ni ✕, con divisor antes de la acción
  destructiva. La sesión en vivo suma "Agregar ejercicio".
- Exportar, Compartir rutina y Borrar datos personales siguen como hoja
  (tienen subtítulo por opción), ahora sin ✕. Confirmaciones y duración
  siguen como modal. Verificado a 360 y 390 px: posición pegada al botón,
  abre hacia arriba si no cabe, foco a la primera fila, Escape devuelve el
  foco al ⋯, y todas las acciones (Agregar ejercicio, Compartir, etc.).
- Cierre de menús: CLAUDE.md con el componente de menú flotante, la regla
  menú flotante / hoja inferior / modal, "Última vez" con tabla y "Usar
  estos valores", el menú de serie (tipo + RPE entero 1–10 + eliminar) y
  que el RPE de serie ya no tiene columna. sw.js goat-v35 → goat-v36.
  Regresiones verificadas: filas de los 4 tipos a 360px con Última vez
  abierto, Usar estos valores con series marcadas y más series antes (y su
  deshacer), swipe + deshacer, long-press, pellizco, PR en vivo con RPE,
  resumen, JSON exportado (rpe numérico y setType sin cambios), foco y
  Escape en los menús. Pendiente en el teléfono: menú de serie y Usar
  estos valores con el dedo.

## 2026-10-24 — Animaciones, Fase 1 de 3: serie (1, 2 y 3)
- Base: token `--ease`, `ui.anim = {kind, key}` fijado antes del render de
  la acción (solo ese elemento lleva `.anim-*`; se limpia al cuadro
  siguiente o a los 100 ms si la página está en segundo plano),
  `runAnimHooks()` y el ayudante FLIP `animateHeight(el, from, to, ms)`.
- Marcar: pop del check 220 ms, visto dibujado (180 ms +60), tinte verde y
  borde en 240 ms, vibración 12 ms. Récord: destello ámbar 900 ms y trofeo
  (escala .4 → 1,2 → 1 con giro, 360 ms +80), vibración [12, 60, 24]; se fue
  el rebote viejo del trofeo, que se repetía en cada render. Agregar: la
  fila abre su altura en 220 ms; borrar (swipe o menú): se desliza 24 px
  desde donde quedó el dedo mientras se cierra (200 ms) y recién ahí sale
  del modelo; el aviso de deshacer va abajo y sube en 240 ms; deshacer
  vuelve a entrar como fila nueva.
- Verificado (390px): las animaciones corren una vez y no se repiten al
  escribir ni al redibujar; swipe y deshacer.

## 2026-10-24 cont. — Animaciones, Fase 2 de 3: bloque y resumen (4 y 5)
- Ejercicio completado: espera 350 ms y el bloque se cierra con FLIP
  (`toggleBlock`, 320 ms) hasta la fila resumida, que aparece con opacidad
  (220 ms +160). Expandir: 280 ms. Colapsar a mano: misma animación sin
  espera. Desmarcar antes de los 350 ms cancela el colapso. Los bloques
  llevan `data-ex-block` para medir.
- Resumen (solo al abrirse, `ui.anim = {kind: "summary"}`): el número héroe
  cuenta desde 0 en 700 ms con ease-out cúbico (kilos en es-CL, o la
  duración en min / h:mm), el círculo de hoy se llena con rebote (420 ms
  +500) y los récords suben escalonados (280 ms, desde 700 ms cada 80 ms).
  Redibujar el resumen (elegir RPE) no repite nada. Verificado con y sin
  volumen y en una superserie.

## 2026-10-24 cont. — Animaciones, Fase 3 de 3: final del descanso (7)
- En los últimos 3 s el número late una vez por segundo (1 → 1,08 → 1 en
  los primeros 150 ms): `updateRestBar` pone `.is-beat` una sola vez al
  cambiar de segundo (`restBeatSecond`). Al llegar a 0, junto con la bocina
  y la vibración, la barra destella en azul 700 ms (`.is-ending`,
  `restEnding`) antes de ocultarse. −15/+15 no animan; la ✕ (o un descanso
  nuevo) corta el destello y oculta al tiro.
- Verificado: 3 latidos (3, 2, 1), destello y ocultamiento a los 700 ms, y
  cancelar a mitad del latido.
- Cierre de animaciones: CLAUDE.md con la sección "Animaciones" (`--ease`,
  regla `ui.anim`, FLIP, las 7 con sus tiempos, movimiento reducido y lo que
  no se agrega). sw.js goat-v36 → goat-v37. Regresiones: escribir después de
  marcar no repite el pop, el reloj no redibuja, swipe + deshacer,
  long-press, pellizco, colapso en superserie, resumen con y sin volumen,
  descanso cancelado a mitad del latido. Movimiento reducido: reglas CSS y
  `reducedMotion()` comprobados; no se pudo emular en el navegador.
  Pendiente en el teléfono: ritmo, vibraciones y "reducir movimiento".

## 2026-10-27 — Mapa muscular, Fase 1 de 3: modelo y componente
- `bodymap.js` (solo datos, aviso MIT de react-native-body-highlighter) en
  la raíz, cargado antes de app.js y en el precache. Por pedido de Martín,
  `gluteos` se muestra "Glúteo mayor" y `abductores` "Glúteo medio" (ids
  sin cambio, anotado en el encabezado).
- Campo opcional `exercise.muscles = {primary, secondary}` (`cleanMuscles`
  al importar: ids válidos, sin repetir, sin el mismo en las dos listas).
  `muscleSets()`: 1 por principal y 0,5 por secundario por serie hecha, sin
  calentamiento, sin ejercicios de saltos; cuenta aparte las series sin
  músculos. Niveles 0–4 por vista (`muscleLevels`, `ceil(4 × v / máx)`),
  tokens `--muscle-0` a `--muscle-4`, `bodyMapHTML()` con ícono de saltos e
  interacción (resalta el músculo con borde de 2px y muestra "Cuádriceps ·
  7 series", sin render()). Verificado a 360px: los dos cuerpos y el ícono
  caben sin desbordar.

## 2026-10-27 cont. — Mapa muscular, Fase 2 de 3: elegir músculos
- Modal de ejercicio: fila "Músculos" (cuerpo en miniatura, nombres,
  "Sugerido" y chevron) que se oculta con "Cuenta como saltos" y vuelve al
  desactivarlo. Hoja "Músculos" (92vh): cuerpo grande con ciclo sin marcar →
  principal → secundario, leyenda, fichas con ✕ y "Agregar por nombre"
  (menú flotante con los 20). Listo, Escape o tocar fuera guardan en el
  borrador (`syncExerciseModal` evita perder lo escrito al redibujar).
- Sugerencia por nombre al crear (`MUSCLE_HINTS` en orden, palabras
  completas con plural, retraso de 300 ms) mientras no se toquen los
  músculos; también al crear desde el selector. Los 17 de fábrica con
  músculos; la pliometría sin. Verificado a 360px: 21 nombres de prueba con
  la regla esperada, sin sobrescribir al seguir escribiendo.

## 2026-10-27 cont. — Mapa muscular, Fase 3 de 3: dónde aparece
- Resumen: sección "Músculos" tras las stats (200px, interactiva, saltos si
  hubo; al abrir los músculos pasan de --muscle-0 a su nivel en 400 ms +300,
  solo una vez). Detalle de sesión: igual, sin animación. Progreso: antes de
  "Reparto", con el rango elegido (240px), lista con barra por nivel (6 +
  "Ver todos") y nota "N series de ejercicios sin músculos asignados" que
  lleva a Ejercicios. Detalle de ejercicio: cuerpo de 160px con principales y
  secundarios, o "Sin músculos asignados · Asignar" (abre el modal con la
  hoja). Ajustes: "Créditos" con la licencia MIT de los dibujos.
- Verificado a 360px: resumen con volumen y solo pliometría (ícono de saltos,
  cuerpo sin pintar), Progreso, detalles, importar un archivo de músculos
  (no toca 1RM, sesiones ni rutinas), respaldo completo con `muscles` y
  bodymap.js en el precache.
- Cierre del mapa muscular: CLAUDE.md con la excepción de bodymap.js (solo
  datos, aviso MIT obligatorio), el campo `muscles` y su conteo, los tokens
  `--muscle-0` a `--muscle-4`, el ícono de saltos como un músculo más,
  `MUSCLE_HINTS` (el orden importa) y la pliometría fuera del mapa. sw.js
  goat-v37 → goat-v38. Pendiente: Martín importa
  vbprep-ejercicios-musculos.json después de desplegar y prueba en su
  teléfono si los toques sobre músculos chicos aciertan.
- Ícono de saltos nuevo, por pedido de Martín: silueta de un jugador
  rematando, sin pelota, sacada del .ai de "Hand drawn volleyball
  silhouette" (Freepik / magnific.com, gratis con atribución) y convertida a
  un camino SVG de 24×24 con relleno (`JUMP_SILHOUETTE`). Crédito con enlace
  en Ajustes → Créditos. Se descartaron dos imágenes de bancos de pago
  (Dreamstime y VectorStock) por licencia.

## 2026-10-27 cont. — Espacios y mapa en Progreso, Fase 1 de 2: espacios
- Regla: 12px como mínimo entre un ícono o indicador y un control táctil;
  4px como máximo entre un valor y su unidad. Medido con getBoundingClientRect
  a 360px (antes → después):
  · trofeo de PR → check: 4 → 12 px (normal, unilateral, peso corporal);
    trofeo → cronómetro en tiempo: 4 → 12 px (`--pr-right` con `--sp-3`).
  · texto "100" → trofeo: normal 20 → 12 px; tiempo con +kg 100: 14 → 6 px
    y unilateral 5 → −3 px (se montaba). En esas filas angostas
    (`.vt-set-row-tight`) el trofeo pasa a 12px en la esquina superior, sobre
    el número: 8px de aire vertical y 12px al control. Bajarlo a 16px no
    alcanzaba (ya medía 16).
  · descanso del bloque, "60" → "s": 12 → 2 px (número y "s" en una sola
    zona táctil de 44px, `.vt-rest-field`, ancho al contenido).
  · cumplían sin cambios: reloj → número 11, unidad → nota 16, nota →
    colapso 20; encabezado Tiempo ↔ Volumen 16, ⋯ ↔ chevron 16, número → kg
    4; descanso −15 s ↔ número 42, número ↔ +15 s 42, +15 s ↔ ✕ 20;
    Organizar círculo → nombre 12, nombre → asa ≥ 25; selector texto →
    círculo 12.
- sw.js: la instalación pide cada archivo con `cache: "reload"`; antes podía
  guardar un app.js o estilos.css viejos desde la caché HTTP del navegador
  (pasó en el navegador de prueba).
- Fase 2: "Músculos trabajados" pasa a ser la primera sección de Progreso,
  con selector propio Esta semana · 4 semanas · 3 meses (`settings.musclesRange`,
  independiente del Rango). Cambiar el período solo cambia los colores del
  cuerpo (transición de 200 ms) sin redibujar los gráficos; borra la
  selección. Saltos: nivel contra el máximo de las últimas 12 ventanas del
  mismo largo. Línea de info fija de 20 px; lista de 5 + "Ver los N músculos".
- Verificado a 360 y 390 px (cuerpo 280/300 px; cuerpo→línea 6, línea→lista
  8), semana vacía con sesiones anteriores, barra Rango fija, y regresiones
  de trofeo, swipe con deshacer y long-press. Falta probarlo en el teléfono.

## 2026-11-09
- La app pasa a llamarse VB Prep: manifest, título, textos de Ajustes, de
  compartir e importar, archivos `vbprep-…`, íconos y logo de Canva
  (mascota = jugador rematando; "N jugadores de vóleibol" a 85 kg c/u; logo
  en Ajustes y en las imágenes para compartir, que bajan 100px). Se
  borraron goat-face, goat-body, club-logo y watermark-u. sw.js →
  `vbprep-v40` (activate borra las cachés `goat-*`).
- Verificado a 360 y 390 px: Ajustes, estado vacío, resumen, las dos
  imágenes (con logo y con el texto de respaldo), importar una rutina
  pegada "Rutina GOAT:" y un respaldo completo. `app` del JSON sigue en
  "volley-tracker". Falta en el teléfono: ícono maskable en círculo y
  squircle, nombre en el launcher, splash y el aviso de versión nueva. El
  ícono del launcher puede tardar en cambiar (Android lo actualiza solo
  cada cierto tiempo); si no cambia, desinstalar y reinstalar, pero
  exportando un respaldo antes.

## 2026-11-16
- Fase 1: los ejercicios colapsados y el scroll de la sesión en curso
  sobreviven a recargar. `active-session` guarda `collapsedIdx` (en
  `persistActiveSession`, que ya corre en cada render) y `scrollY` (400 ms
  después de dejar de scrollear, solo con la sesión a la vista); al cargar
  se restauran sin animar. `finishSession` los quita: no llegan al
  historial ni al JSON exportado.
- Verificado a 360 y 390 px: 2 colapsados automáticos + 1 a mano, expandir a
  mano, mover un colapsado en Organizar, finalizar y recargar sin sesión.
  Falta en el teléfono: cerrar la app desde multitarea a mitad de sesión.
- Fase 2: tutorial de 8 pasos con una sesión de práctica de verdad
  (`practice: true`, "Rutina de práctica" solo en memoria). Se ofrece sola en
  una instalación nueva (modal centrado, "Ahora no" deja `tutorialDone`) y
  desde Ajustes → Ver tutorial. La guía ilumina el elemento real (hueco con
  box-shadow, bloqueadores alrededor), se esconde mientras hay un diálogo y
  al terminar o salir no queda nada: ni sesión, ni rutina, ni PRs, ni
  active-session. En la práctica no hay trofeos de récord.
- Verificado a 360 y 390 px: los 8 pasos sin salirse de la pantalla ni tapar
  el objetivo; "Ahora no"; con datos reales el JSON exportado queda idéntico;
  con sesión real en curso sale el aviso; Salir en el paso 4 corta el
  descanso; recargar a mitad no deja nada. Falta: probarlo en el teléfono.

## 2026-11-17
- Tutorial, paso 7: la barra de descanso (todavía corriendo desde el paso 4)
  tapaba "Finalizar sesión" y la luz quedaba sobre la barra. Ahora el paso 7
  corta el descanso, y la guía se recoloca 360 ms después de cada render (el
  colapso animado del paso 6 movía el botón después de medirlo).
- Trofeo en filas unilaterales y de tiempo: se veía chico (12px) y pegado
  arriba. Ahora tiene su propia columna (`.vt-col-pr`, también en el
  encabezado): 16px, centrado, a 12px del check o del cronómetro, ≥ 22px del
  número (con 112/112). Verificado a 360 y 390 px; falta en el teléfono.

## 2026-11-20
- Fase 1 (guías de ejercicios): interruptor "Guías de ejercicios" en Ajustes,
  apagado por defecto; apagado, nada cambia e IndexedDB ni se abre. Encendido:
  almacén de imágenes en IndexedDB (`vbprep-media`, solo imágenes), sección
  "Cómo se hace" en el detalle de ejercicio con imagen principal, variante más
  fácil y pasos editables (`howTo.steps`, ≤ 12). GIF tal cual; PNG/JPG a 900 px
  en WEBP 0,82; > 4 MB se rechaza. Importar pasos con las guías apagadas las
  enciende y lo avisa.
- Verificado a 360 y 390 px con un GIF de Martín (385 KB, intacto) y un PNG de
  3000×2000 (queda 900×600). Apagar no borra nada.
- Fase 2: botón ⓘ (22px, área de 44px) al final del nombre en la sesión en
  vivo, el editor y el detalle de sesión del Historial, solo si el ejercicio
  tiene imagen o pasos. Abre la hoja "Cómo se hace": nota de la rutina,
  imagen, pasos, variante más fácil y "Ver ejercicio completo" (no en la
  sesión en vivo). Al cerrarla se revocan los object URL. El ⓘ está fuera del
  long-press de Organizar. Verificado a 390 px; el GIF se anima en la hoja.
- Fase 3: "Compartir carpeta" en el ⋯ de la carpeta y, al compartir rutina o
  carpeta con imágenes, la elección "Con imágenes (N · X,X MB)" (solo
  archivo, `exercise-media` en base64) o "Solo texto". La importación guarda
  las imágenes validadas en IndexedDB y suma "N imagen(es)" al aviso; las
  rutinas nuevas quedan en el orden del archivo (antes Día 2 salía arriba de
  Día 1). Respaldo completo sin imágenes (nota en Ajustes); Borrar datos
  personales tiene la opción "Imágenes de ejercicios". sw.js → vbprep-v43.
- Verificado con primeros-pasos-con-imagenes.json de Martín en un perfil
  limpio: carpeta, 2 rutinas, 18 con pasos, 17 con imagen + variante de la
  flexión; importar 2 veces sin duplicados; compartir la carpeta con
  imágenes (7,3 MB) y reimportarla en otro perfil limpio da lo mismo. Con
  las guías apagadas, 11 pantallas comparadas contra la versión anterior:
  idénticas salvo la fila nueva de Ajustes. Falta en los teléfonos.

## 2026-12-10
- Circuitos, fase 1 (editar sin salir): tocar el nombre de un ejercicio en la
  sesión o el editor abre "Editar ejercicio" / "Ver detalle". El detalle se
  abre encima (`ui.detailOverRoutines`) y "Atrás" vuelve a la misma altura.
  Con series marcadas en la sesión, tipo y unilateral quedan bloqueados con
  la línea de aviso; sin marcar, sus series se rehacen con el tipo nuevo; en
  el editor se ajustan los objetivos (reps ↔ segundos).
- Verificado a 360 y 390 px, y el toque largo sobre el nombre sigue entrando
  a Organizar sin abrir el menú.
- Fase 2 (circuitos: modelo y editor): `kind: "circuit"` dentro de
  `exercises` (rutina y sesión, con `log` en la sesión). Bloque tintado con
  "CIRCUITO", resumen en una frase y pasos con "cada lado"; hoja del circuito
  (nombre, vueltas, descansos, pasos con arrastre, "+ Descanso", paso con
  ejercicio o nombre libre, Tiempo/Repeticiones, cada lado, peso); atajo
  "Intervalos"; "+ Agregar circuito" en el selector; circuitos guardados
  (llave `circuits`, en Ajustes, respaldo y Borrar datos). Los recorridos que
  leen `.sets` saltan los circuitos (`exItems`).
- Verificado a 360 y 390 px: el circuito de plancha (resumen "Unos 7 min"),
  plantillas independientes, Intervalos 40/20 × 3, Organizar (sin
  superserie), finalizar con un circuito sin iniciar (no se guarda) y
  eliminar del catálogo un ejercicio usado en un paso (queda nombre libre).
- Fase 3 (reproductor): pantalla completa con "Prepárate" de 5 s, barra
  segmentada, número grande, "Lado derecho/izquierdo", "Siguiente…",
  Atrás · Pausa · Saltar y "Listo" de 120 px en los pasos de repeticiones.
  Los de tiempo avanzan solos; el reloj sale de Date.now() (con la pantalla
  bloqueada, al volver se ponen al día); pitidos 3-2-1 y tono por paso,
  vibración y wake lock. Estado en active-session: al recargar vuelve en
  pausa. ✕ guarda el avance ("Continuar circuito"); al terminar, el bloque
  se colapsa con "2/2 vueltas · 6:55". La barra de descanso no se muestra.
- Verificado a 360 px simulando el tiempo (bloqueo de 20 s, pausa, recarga en
  un paso de tiempo y en uno de reps, salir y continuar, terminar). Falta en
  el teléfono: el sonido, la vibración y el wake lock de verdad.
- Fase 4 (registro): circuitos guardados con su `log` (los sin iniciar no
  cuentan), fila "CIRCUITO … 2 de 2 vueltas · 6:55" expandible en el resumen
  y el detalle, Series por vuelta, volumen, mapa muscular, saltos y reparto
  por grupo; sin PRs. Repetir los copia en cero; "Guardar como rutina" y el
  diff con la rutina los manejan por id ("Actualizar el circuito en la
  rutina"). Compartir incluye los ejercicios de los pasos; la importación
  valida (`cleanCircuit`). CLAUDE.md al día; sw.js → vbprep-v44.
- Verificado: circuito de pliometría por reps (volumen 1210, 19 saltos, 5
  series, 7 de cuádriceps), uno a medias y uno sin iniciar, diff y
  sincronización, carpeta importada en un perfil limpio con valores fuera de
  rango, y una rutina sin circuitos idéntica a antes (10 pantallas).

## 2026-12-16 — Auditoría de diciembre
- Fase 1 (datos e integridad): A1 Reemplazar en Organizar queda en el
  borrador (`__replacedFrom`) y se anota en Guardar; el aviso cuenta series
  y vueltas de lo reemplazado; el cronómetro de un reemplazado se corta; el
  diff no ofrece quitar lo que volvió a la sesión. A2 eliminar un circuito
  en Organizar ya no lanza y nombra las vueltas. A3 "Eliminar circuito"
  remapea colapsados, notas y cronómetro (en el editor, sus notas). A4
  importación: ids `/^[\w-]{1,64}$/`, colores válidos/no reservados/sin
  repetir, y `esc()` en data-id/folder/color/media/role y en el `<option>`.
  A5 registro `deleted-exercises` (histMap) — el historial no cambia al
  eliminar (probado: 1120 kg antes y después); unlink en sesiones, editor y
  sesión en curso; borra sus imágenes; el aviso cuenta rutinas y circuitos.
  A6 tiempo quita %1RM del ítem y no borra el 1RM. A7 `normalizeLinks`. A8
  modales encima del resumen (z 61). A9 `sanitizeImport` (estructura,
  setType, routineName, null) + try/catch. A10 a–i. A11 `remove()`.
- Verificado a 360 px con datos de prueba (superserie, unilateral, circuito).
- Fase 2 (circuitos, reproductor y cronómetros): B1 `leftSnapshot`/`savedAt`
  al empezar cada paso y al pausar/seguir. B2 tiempo real con `runMs` +
  `runSince` (sin pausas, sin app cerrada; catch-up termina con el final real).
  B3 editar un circuito iniciado ajusta `roundsDone`/`completed` y, si cambia
  la secuencia, descarta `pos`/`left` y sigue en la vuelta siguiente. B4 el
  reproductor está en `DIALOG_SEL` (inerte detrás, foco, Escape = Salir con
  confirmación), sin `aria-live` en la cuenta (anuncia el cambio de paso) y
  escribe el número solo si cambia. B5 wake lock con promesa pendiente,
  segmentos por vuelta sobre 40, sin descanso entre pasos al lado de un paso
  "Descanso", 1 vuelta sin "entre vueltas", "Menos de 2 min.", duración
  sugerida con los circuitos, aviso de sin marcar con vueltas, pliometría por
  modo del paso, reemplazo sin descanso inventado. B6 el cronómetro de serie
  sigue desde su `startedAt`. B7 ya resuelto en la fase 1 (destructuring). B8
  "Descartar y empezar" corta el descanso.
- B9 (reporte de Martín), causa: crear un circuito NO lo guardaba como
  plantilla (solo ⋯ → "Guardar circuito para reusar"), y los guardados solo
  se veían tras "+ Agregar circuito", nunca en la lista del selector; desde
  Organizar ni siquiera estaba esa fila. Arreglo: interruptor "Guardar en mis
  circuitos" (encendido en los nuevos; con `templateId` se actualiza la misma
  plantilla), sección "Circuitos guardados" en el selector (búsqueda incluida,
  agregar directo o en la selección múltiple en orden de toque) y la fila
  también desde Organizar (va al borrador). El editor de rutina lo cuenta
  como cambio (`editorIsDirty`). Verificado a 360 px.
- Fase 3 (cálculos, catálogo y textos): C1 la sección de saltos aparece con
  saltos solo de circuitos. C2 `suggestsOneRM`: solo peso × reps, umbral de
  5 % igual en detalle y resumen, sin depender del PR (sección "1RM estimado"
  si no hubo récord). C3 plural en cada palabra + "press de banca/hombro"
  (Curls femorales → isquios, Rotaciones externas → manguito). C4 `weekKey`
  con la fecha local del lunes. C5 `progressData` de peso/reps/segundos sale
  de `exerciseStats` (todos los bloques, sin ceros). C6 lastre "+5 kg". C7 un
  récord por ejercicio en el resumen (bloques juntos). C8 el tono de la barra
  de cada músculo es su nivel en el cuerpo. C9 1A = 12 meses justos; en
  semanas, desde el lunes de la semana del corte. C10 "Custom" no se renombra
  ni se elimina; renombrar Pliometría fija `countsJumps: true`; remapea
  `openExerciseGroups`. C11 búsqueda sin tildes, "+ Crear" contra todo el
  catálogo, aviso de nombre repetido, pasos de circuito en "En la sesión",
  cancelar "Nuevo ejercicio" vuelve al selector, renombrar un guardado
  revisa duplicados. C12 RPE entero en "Última vez", sesión libre sin nombre
  → "Sesión libre <fecha>", "Guardar como rutina" sin C/D/F.
- C13 PENDIENTE de la decisión de Martín ("Saltar" hasta el final cuenta
  todas las vueltas como hechas): no se cambió.
- Fase 4 (interfaz, accesibilidad y PWA): D1 nota con contenido en --text
  (aria-pressed) y punto de sesión activa en --blue. D2 tokens
  `--blue-text-elev` #7CA5F4 y `--red-text-elev` #E88A80 (verificado con
  script: 4,62 y 4,53:1 sobre --surface-3). D3 44px en encabezados de grupo y
  carpeta, chips, "+ Nota", "Usar estos valores", "Salir" del tutorial,
  botón primario y "Agregar circuito" (el RPE del resumen ya medía 44: no
  aplica). D4 zona segura de arriba en el contenido, el encabezado fijo y los
  avisos. D5 "Listo" del circuito → `.vt-cir-listo`. D6 reduced-motion sin
  escalas al presionar, perilla ni barra de descanso; `var(--ease)` en todas
  las transiciones de CSS y JS. D7 tokens del reproductor, Chart.js con
  --fs-xs, `--r-bar`, `--gap-info`, `--touch`. D8 deshabilitados en
  --text-faint, selección cubierta en todo el body, hover solo con mouse,
  `--line-soft`, "2 de 2 vueltas en 6:55", Enter/Espacio en role=button,
  tabular-nums. D9 fuente de --font, respaldo en --blue-text, sin "VOLUMEN
  0 kg", `onerror` y `revokeObjectURL` con espera. D10 recargar con sesión:
  sin diálogo nativo y con aviso de que se recupera; Chart.js/SortableJS en
  la caché fija `vbprep-cdn`; `update()` al volver a la app; comentario de
  sw.js alineado. D11 el descanso en curso sobrevive a recargar (el nombre
  largo de la sesión libre se acepta cortado). sw.js → vbprep-v45.
- D12 PENDIENTE de la decisión de Martín (labels del reproductor en
  mayúscula): no se cambió.
- Regresiones a 360/390 px: tutorial completo, respaldo completo ida y
  vuelta idéntico, compartir carpeta con circuito, Repetir, Organizar
  (reemplazar y cancelar, eliminar A1, eliminar circuito), eliminar un
  unilateral con historial (volumen igual), circuito con recarga y ✕,
  cronómetro y descanso tras recargar. Sin errores de consola.
- Decisiones de Martín aplicadas: C13 "Saltar" un paso de ejercicio hace que
  esa vuelta no cuente (descansos y "Prepárate" sí se pueden saltar; "Listo"
  y "Saltar" ahora son acciones distintas; "Atrás" a esa vuelta la rehabilita;
  las saltadas viajan en `log.skipped` mientras está a medias y no llegan al
  historial). D12 etiquetas del reproductor sin mayúscula forzada. Verificado:
  2 vueltas con la plancha saltada en la segunda → "1 de 2 vueltas".
  sw.js → vbprep-v46.
