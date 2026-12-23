# VB Prep — bitácora de sesión

Entradas nuevas al final. No reescribir lo anterior.

Lo anterior al 2026-12-10 está en `docs/bitacora-2026.md`.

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

## 2026-12-22 — Revisión de la auditoría, circuitos guardados y movimiento
- Revisión independiente de 75904a8…76a84cd en el navegador: 6 cosas habían
  empeorado y 5 estaban a medias; todas corregidas. Un robot que toca la app al
  azar encontró además: borrar una serie y terminar la sesión enseguida fallaba,
  valores negativos, superseries sueltas al actualizar la rutina y duración sin
  tope. También: dos pestañas abiertas perdían una sesión.
- Nuevo: Ejercicios → Circuitos, "Guardar en mis circuitos" en la sesión y al
  terminar, corregir series de una sesión terminada, botón Atrás del teléfono.
- Movimiento entre pantallas, hojas, anillo del reproductor, volumen que cuenta.
- `tests/` (28 pruebas y robot). CLAUDE.md reducido: el detalle pasó a docs/ sin
  perder reglas. Deploy sin tests, docs ni .md. sw.js → vbprep-v47.
- Falta en el teléfono: botón Atrás y animaciones en Android y iPhone; sonido,
  vibración y pantalla encendida del reproductor; arrastre en Organizar.
- Parche v47 aplicado, revisado y publicado: 30 pruebas y robot (1200 toques,
  semilla 5) sin fallas. Falla encontrada: las preguntas y los avisos quedaban
  detrás de "Corregir series" y de la hoja del circuito; ahora se dibujan al
  final de render(), con su prueba.
- Verificado a 390 px: Circuitos (crear, editar, duplicar, eliminar, ▶),
  "Guardar en mis circuitos", Corregir series, movimiento sin bloqueos,
  arrastre en una superserie con toques simulados, y movimiento reducido
  (simulado). En la web: archivos iguales a los del repo, abre sin internet en
  un Chrome limpio, y tests/, docs/ y los .md dan 404.
- Sigue faltando en el teléfono: lo de la lista de arriba y la suavidad de las
  animaciones (el navegador de revisión dibujaba muy pocos cuadros).
- Ojo al probar en localhost: tras abrir la app, su service worker puede darle a
  /tests/ una copia vieja de app.js; hay que borrarlo antes de repetir pruebas.

## 2026-12-22 (página de prueba de cámara)
- `prueba-camara/index.html`: página suelta para medir en el teléfono los
  cuadros por segundo de la cámara, si llega el botón del audífono y si se
  detecta un cruce por la línea. No usa código, estilos ni datos de la app, y
  la app no la enlaza. Por eso no sube `CACHE_NAME`.
- Es temporal: con el resultado se decide si la medición entra a la app, y
  la carpeta se borra.
- El service worker guarda la página al abrirla: para ver un cambio hay que
  tocar "Buscar versión nueva de esta página".
- Probada con una cámara simulada. Falta en el teléfono: cámara, audífonos y
  nivel de verdad.
- Versión 2 de la página: en el teléfono entregó 30 cuadros por segundo sin
  pérdidas y el botón del audífono llegó. Arreglo: aceptaba llegadas
  imposibles (un cruce antes de lo que tarda cualquiera en esa distancia);
  ahora las ignora y sigue mirando (`minMs`).
- Versión 3 de la página: calibración al empezar. Aprende la escena sola 8 s
  (qué colores toma cada punto, así las ramas no cuentan) y después a la
  persona parada en la raya (colores y porte). La llegada exige sus colores,
  su porte y que venga avanzando desde un lado. Ignora los toques repetidos
  del audífono 5 s después de partir. Con ramas simuladas: v2 dio cerca de 40
  llegadas falsas por cada 6 pasadas; v3, ninguna. No distingue a dos personas.

## 2026-12-22 — Sprints y semanas (v48)
- Tipo Sprint y semanas de una rutina, aprobados por Martín en una versión de
  prueba. Detalle en docs/sprints-y-semanas.md. Bloque de sprints en rosado y
  sin repetir el objetivo en una línea aparte (pedido suyo).
- 10 pruebas nuevas; el robot ahora también toca sprints y semanas.
- sw.js → vbprep-v48.
- Falta en el teléfono: escribir el tiempo con el teclado numérico y el
  selector de semanas en una carpeta. Pendiente: sugerencias para la próxima
  sesión, altura de saltos en cm y la medición con cámara.
- Revisión antes de publicar: 44 pruebas y robot (1200 toques, semilla 5) sin
  fallas. Cuatro fallas encontradas y arregladas, cada una con su prueba:
  "Descarga" en el editor no se guardaba; en una carpeta, la rutina con menos
  semanas trababa el selector; al cambiar de semana con la sesión abierta, el
  resumen comparaba con otra semana; y eliminar un ejercicio con el editor
  abierto no lo soltaba de los circuitos de las otras semanas.
- Verificado a 390 y 360 px: crear el ejercicio, dos distancias, 312 → 3,12,
  aviso con dos lentos y no con uno, "Última vez", semanas y descarga. Un
  respaldo de la versión anterior y uno nuevo con sprints y semanas se importan
  idénticos.

## 2026-12-22 — Página de cámara, versión 4
- Falla vista en las fotos de la prueba en casa: te detectaba tarde. La página
  seguía aprendiendo el fondo con la persona todavía en la imagen y la iba
  tomando como fondo. Ahora no aprende mientras hay alguien con sus colores, ni
  hasta 0,7 s después.
- También: descuenta el cambio de exposición como proporción (no como suma), no
  toma la sombra como parte de la persona y anota el nivel al calibrar.
- Simulación con pasadas seguidas (144): la v3 perdía 41 y se atrasaba cada vez
  más; la v4 no pierde ninguna. No toca la app: `CACHE_NAME` no cambia.

## 2026-12-22 — Página de cámara, versión 5
- La v4 seguía aprendiendo a la persona como fondo, más lento. Comprobado con las
  fotos de una prueba en casa: la parte reconocida de la polera bajó de 95 % en
  la calibración a 16 % en la última pasada; el mismo detector sin seguir
  aprendiendo reconoce 69 a 100 %. Ahora lo calibrado no cambia nunca. Si la luz
  cambia mucho, se calibra de nuevo.
- Si el celular se inclina más de 3° o cambia casi toda la imagen, avisa y pide
  calibrar. Antes seguía diciendo "Listo".
- No toca la app: `CACHE_NAME` no cambia.

## 2026-12-23 — Animación de inicio y sprints fuera de los grupos (v49)
- Animación de inicio (`inicio.js`), aprobada por Martín en una muestra. Detalle en
  docs/animaciones.md. No aparece con una sesión en curso.
- Sprint deja de pedir grupo y músculos, y tiene su propia sección en Ejercicios, el
  selector y Reparto. No cambia cómo se guardan los datos: el grupo que ya tenían
  queda guardado. En el formulario, "Tipo de registro" va ahora antes que "Grupo
  muscular".
- Va también la versión 5 de la página de prueba de cámara (entrada de arriba).
- 6 pruebas nuevas. sw.js → vbprep-v49.
- Verificado a 390 y 360 px, sin conexión, con la app lenta para cargar, al
  actualizar desde v48 y con un respaldo de v48.
- Falta en el teléfono: que la animación se vea fluida al abrir la app instalada.
