# Componentes y patrones de interfaz

Leer antes de crear o cambiar una pantalla, fila, menú, hoja o gesto. Reglas movidas tal cual desde CLAUDE.md el 2026-12-22.

## Patrones

Patrones (reutilizar, no inventar variantes):
- Fila de serie tipo tabla `[nº] [valor] [×] [valor] [✓]`: check a la
  derecha, nº sin caja, valores en columnas flex iguales. El RPE de serie
  YA NO tiene columna (2026-10-23): si la serie lo tiene, va "@8" en 11px
  `--text-dim` debajo del número.
- Menú de serie (`setMenuHTML`): tocar el nº de serie abre un menú
  flotante (anillo `--blue` de 2px en el número) con el tipo (Normal /
  C Calentamiento / D Drop set / F Fallida, 4 botones de 52px con el
  nombre; elegir aplica y el menú sigue abierto), el esfuerzo RPE ENTERO
  1–10 en 2 × 5 (guarda y cierra; tocar el elegido lo quita) y "Eliminar
  serie" con el mismo deshacer del swipe. RPE con decimal de sesiones
  viejas: se conserva en los datos y se muestra redondeado hacia abajo
  (`setRpe`); al importar se limpia a enteros 1–10 (`cleanImportedRpe`).
- "Última vez" (sesión en vivo): botón al inicio de la línea de controles
  del bloque (solo si hay historial) que abre un menú flotante con la
  sesión anterior en tabla (columnas por tipo, C/D/F en su color, RPE
  vacío "—"), "Mejor serie: …" y "Usar estos valores" (copia sobre las
  series SIN marcar, serie por serie y con su tipo, agrega las que faltan;
  aviso "Valores copiados · Deshacer"). No hay línea de texto "Última vez".
- Valor editable sin caja (series, objetivos del editor, 1RM, descanso
  del ejercicio): subrayado tenue permanente `--editable-line` (60%
  del ancho, centrado, en `--line-strong`); al enfocar, subrayado azul de
  2px; en una serie completada (`.is-done`) no lleva subrayado.
  Encabezado y fila salen de la misma plantilla (`setColumns`), con
  anchos fijos en variables `--col-*` de `.vt-sets`. El trofeo de PR flota antes
  del check; solo en unilaterales y de tiempo tiene columna fija (ver
  "Espacios" en docs/estilo.md).
- Fila de rutina: texto + círculo azul de Iniciar; las acciones
  secundarias van en una hoja inferior desde el botón ⋯
  (`actionSheetHTML`), no como íconos sueltos.
- `weekDotsHTML()`: 7 círculos L–D de "Esta semana".
- `statStripHTML()`: franja de stats plana, columnas con divisores
  verticales, sin cajas; los labels no se parten en dos líneas.
- `repartoHTML()`: barras de reparto por grupo en BLANCO (no con el
  color del grupo: esa paleta repite ámbar y verde, reservados).
- `exerciseStats()`: fuente única de "la mejor marca" por ejercicio
  (mejor marca, último uso y una marca por sesión). La usan la pestaña
  Ejercicios, sus Recientes y "Tus ejercicios" de Progreso — no
  recalcular marcas por otro lado. Recorre las sesiones una vez por
  render. Marca = peso máx (0 kg no cuenta) / lastre máx o reps máx en
  peso corporal / segundos máx en tiempo / menor tiempo en sprint.
- Fila de ejercicio del catálogo (`catalogRowHTML`): nombre + "Mejor
  53 kg · hoy" (`fmtMark` + `fmtRelDate`), mini curva (`sparklineHTML`,
  solo con 3+ sesiones) y chevron. El tipo se menciona solo si no es
  peso × reps. La fila entera abre el detalle del ejercicio; Editar y
  Eliminar viven en el ⋯ del detalle, nunca como íconos en la lista.
- Detalle de ejercicio (`exerciseDetailHTML`, `ui.progressDetail`): un
  solo componente, se abre desde Ejercicios o desde Progreso y se
  dibuja sobre la pestaña donde se abrió.
- Detalle de sesión (`sessionDetailHTML`, `ui.sessionDetail`): mismo
  encabezado que el detalle de ejercicio (volver + eyebrow + título +
  ⋯), franja de stats, "Lo que hiciste" con notas (`doneListHTML`,
  compartido con el resumen), carga/RPE, saltos y botón Repetir.
- Fila de historial (`sessionRowHTML`): nombre de rutina + "fecha ·
  duración · volumen" + trofeo con la cantidad de récords + chevron;
  sesiones agrupadas por mes con el total del mes en el label.
- Selector compacto de filtros = `.vt-pills` (rango de Progreso,
  métrica del detalle, rango del Historial, KG/%1RM del editor).
  Nunca chips con scroll horizontal, salvo los de
  grupo del selector de ejercicios.
- Interruptor (`.vt-switch`): checkbox con pista 44×26 y perilla
  blanca, azul encendido. En Ajustes y en el modal de ejercicio.
- Editor de rutina: mismo bloque que la sesión en vivo; objetivos como
  fila de tabla (`targetColumns`, clases de la fila de serie); nota
  como link "+ Nota"; `leaveEditor` avisa si hay cambios sin guardar.
- Áreas táctiles: todo control chico lleva un `::before` de 44×44
  (lista al final de estilos.css); al crear un control nuevo de menos
  de 44px, agregarlo ahí.
- Fin del descanso: bocina de marcador sintetizada (`beep()`), un solo
  toque, sin cuenta regresiva. La barra tiene −15 s / +15 s.
- Encabezado de modo (`.vt-mode-head`, hoy solo Organizar): un modo
  modal reemplaza el encabezado normal por Cancelar · Organizar + guía
  (o "N elegidos") · Guardar, oculta la nav y las barras flotantes, y usa
  UNA barra de herramientas pegada abajo (`organizeViewHTML`,
  `organizeFooterHTML`). Se entra por el ⋯ del encabezado (sesión en vivo
  o editor) o manteniendo presionado CUALQUIER punto del bloque de un
  ejercicio (salvo campos, botones, check, nº de serie y cronómetro; el
  movimiento de más de 10 px lo cancela, así no compite con el swipe ni
  con el scroll), con una vibración de 15 ms al entrar.
- Barra de herramientas de modo (`.vt-tool`): fija abajo con área segura,
  fondo `--surface`, divisor arriba, botones iguales de 56px (ícono 22px
  arriba, texto `--fs-xs` 500 abajo). SIEMPRE los mismos botones: los que
  no aplican a la selección quedan visibles, `disabled` y en
  `--text-faint`, para que la barra no cambie de forma. En Organizar:
  Eliminar (`--red-text`, 1+), Superserie (`--superset`, 2+; dice Separar
  si lo elegido ya es una superserie) y Reemplazar (exactamente 1).
- Fila de Organizar: `[○ selección] [nombre + resumen de series] [⠿ asa]`,
  el asa a la derecha para el pulgar. Elegida = tinte azul en toda la fila.
  El resumen sale de `organizeSummary` ("3 × 20 · 10 kg", "3 × 1:00",
  "3 × 10 reps · +10 kg", "3 × 8/8 · 20 kg", "…" si las series difieren).
  Superseries: barra morada continua de 3px que une las filas y etiqueta
  A1/A2 morada antes del nombre. Arrastre: la copia levantada lleva sombra,
  `--surface-2` y `scale: 1.02`; el hueco es una línea azul de 2px; 10 ms
  de vibración al soltar.
- Selector de ejercicios (`pickerHTML`): hoja de 92vh con título por
  contexto (Agregar / Reemplazar / Destacar ejercicio), buscador, chips de
  grupo deslizables (Todos + grupos; activo = fondo `--text`) y lista por
  secciones: RECIENTES (4 últimos usados que no están en la sesión o
  rutina), una por grupo con su barrita de color y "Sprints"; al buscar, una sola
  lista sin secciones. Fila: nombre 15/500 + "Mejor 53 kg · hace 4 días" /
  "Sin marca" / "Sin registros"; si ya está en la sesión o rutina, nombre
  en gris + etiqueta (se puede agregar igual). En "session" y "editor" se
  eligen varios (círculo a la derecha) y "Agregar N ejercicios" los suma
  en el orden elegido (`addExerciseFromPicker`); en "replace", "featured"
  y "detail" tocar elige y cierra. "+ Crear "texto"" al final abre "Nuevo
  ejercicio" con el nombre. Se redibuja por partes (`refreshPicker`) para
  no perder el scroll ni el foco.
- ⋯ en encabezados: las acciones secundarias de una pantalla (Organizar,
  Descartar sesión, Editar/Eliminar) viven en una hoja desde el ⋯, no
  como botones sueltos que ocupan una fila.
- Duración corregible: `durationDialogHTML` al finalizar una sesión de
  más de 2,5 h y al tocar la duración en el detalle de sesión; la
  carga sale siempre de `durationSec`.
- Progreso tiene UN selector de rango (`.vt-range-bar`), nunca uno por
  sección. La única excepción es "Músculos trabajados", que tiene su
  propio período (control segmentado `.vt-seg`).
- Orden de Progreso → Resumen (2026-10-27): 1) "Músculos trabajados", el
  elemento principal; 2) Esta semana (puntos y cifras); 3) barra Rango
  fija con sus gráficos; 4) Reparto, Récords recientes, Tus ejercicios.
- Selectores chicos como píldoras (`.vt-pills`), pestañas internas
  subrayadas (`.vt-tabs`), botón de texto (`.vt-text-btn`) para
  acciones secundarias (también "+ Agregar serie", `.vt-add-set`),
  borde sólido (`.vt-btn-outline`) para acciones de ancho completo.
  El borde punteado ya no se usa en botones (solo como subrayado de un
  texto editable: nombre de sesión, duración; los valores numéricos
  llevan el subrayado tenue de arriba).
- Sin `.vt-card`: no existen tarjetas encajonadas en la app.
- Gráficos (Chart.js): sin caja, serie principal en azul. El eje Y del
  peso máximo (detalle de ejercicio) parte cerca del mínimo
  (`suggestedMin` = mínimo × 0,85, Chart.js lo baja a una marca pareja);
  volumen, saltos y carga parten en 0. La última barra (período actual)
  siempre lleva fecha. Cada canvas lleva texto alternativo
  (`chartSummary`). Ámbar no se usa en gráficos.
- Diálogos: un ayudante ÚNICO (`setupDialogs`, corre al final de
  render()) marca el modal de más arriba con `role="dialog"` y
  `aria-modal`, deja inerte lo de atrás, mueve el foco al primer control
  que no sea un campo de texto, encierra Tab, cierra con Escape (misma
  acción que tocar el fondo) y devuelve el foco al botón que lo abrió.
  Un modal nuevo no necesita nada extra si usa `.vt-modal-backdrop` con
  `data-a` de cierre.
  Arriba queda el que se dibuja último: en render(), la pregunta
  (`confirmDialog`) y el aviso (`infoDialog`) van después de TODAS las hojas.
- Menú flotante (`popoverHTML`, `positionPopover`, `closePopover`,
  `ui.popover`): componente ÚNICO para menús chicos anclados a un botón.
  Panel `--surface-2`, radio `--r-lg`, sombra 0 12px 32px, ancho según el
  contenido (216px a 100vw − 32px), sobre un fondo atenuado al 35% que lo
  cierra. Abre hacia abajo y, si no cabe, hacia arriba; se alinea al borde
  del botón (izquierdo o derecho según la mitad de pantalla). Entra desde
  la esquina del botón (escala 0,96 → 1 y opacidad, 140ms) y sale en
  100ms; con movimiento reducido, solo opacidad. Es un diálogo más para
  setupDialogs (foco, Escape, Tab, retorno del foco). Filas de 48px con
  ícono 20 y texto `--fs-menu`; las destructivas en `--red-text` con un
  divisor antes. Elegir una acción lo cierra, salvo las marcadas
  `data-keep`.
- Cuándo menú flotante y cuándo hoja inferior: menú flotante para las
  acciones cortas de un ⋯ (sesión en vivo, editor, rutina, carpeta,
  detalle de sesión y de ejercicio: `MENU_KINDS`), el menú de serie y
  "Última vez". Hoja inferior para lo que necesita subtítulo por opción o
  más espacio (Exportar, Compartir rutina, Borrar datos personales, el
  selector, formularios). Modal centrado solo para confirmaciones y el
  aviso de duración.
- Hojas inferiores: barrita de 36×4 en `--line-strong` (la agrega
  setupDialogs) y cierre arrastrando hacia abajo > 80 px o con un tirón
  rápido (`sheetDrag`), además del fondo y Escape. Las hojas de menú
  (Exportar, Compartir, Borrar datos) van sin ✕.
- Confirmaciones: `askConfirm(message, onYes, { label, danger, onNo,
  cancelLabel })`. El botón principal repite la acción con un verbo
  ("Descartar sesión", "Eliminar rutina", "Finalizar y guardar"), nunca
  "Confirmar" ni un "Eliminar" genérico.
- Borrar una serie (swipe o menú de serie) se puede deshacer: aviso
  "Serie eliminada · Deshacer" de 5 s que devuelve la serie con sus
  valores a la misma posición. El aviso es genérico:
  `showUndoToast(texto, undo)` (también lo usa "Usar estos valores").
- Zoom: el viewport sigue bloqueado (`maximum-scale=1, user-scalable=no`)
  porque en julio de 2026 la app se agrandaba sola durante el uso. En su
  lugar hay un zoom temporal: pellizcar con dos dedos agranda `<main>`
  hasta 3× y al soltar vuelve en 250 ms (inmediato con movimiento
  reducido). Cancela swipe, long-press y arrastre de Organizar; no aplica
  dentro de diálogos. Nada con `position: fixed` puede vivir dentro de
  `<main>` (por eso la barra de Organizar va fuera).
- Deslizar entre pestañas (`tabSwipe`): arrastre real, no un comando. La
  pestaña actual sigue al dedo y la vecina (copia inerte, `tabViewHTML`)
  entra pegada a su lado. Al soltar decide con la posición proyectada
  (posición + velocidad × 180 ms): pasada la mitad del ancho cambia; si
  no, vuelve. En los extremos hay resistencia. Solo en las pantallas de
  lista de cada pestaña: nunca en la sesión en vivo, el editor,
  Organizar, los detalles ni con un diálogo abierto; no arranca sobre
  Recientes, campos ni junto al borde de la pantalla. Un segundo dedo lo
  cancela. Cambiar de pestaña por la nav o deslizando pasa por
  `goToTab`.
- Encabezado de la sesión en vivo (`.vt-live-head`): título a 2 líneas
  como máximo, nunca toca el reloj; bajo 380px tiempo y volumen bajan a
  una segunda fila. Encabezado de ejercicio en sesión: el nombre ocupa la
  fila; descanso, nota y colapsar van en la línea de "Última vez".
- Selección de texto: solo lo editable se selecciona. `#app` y todo lo que
  contiene van con `user-select: none` y sin menú del sistema
  (`-webkit-touch-callout: none`); las únicas excepciones son `input`,
  `textarea` (incluidos "Pegar para importar" y el texto para copiar al
  compartir) y `[contenteditable="true"]`. No agregar reglas sueltas de
  `user-select` por componente.
- Accesibilidad: cada control sin texto lleva `aria-label`; los que
  tienen estado, `aria-pressed` (check, píldoras, RPE) o `aria-current`
  (nav). Avisos sin mover el foco por `announce()` (región `#sr-live`,
  polite). Con `prefers-reduced-motion` no hay pop del trofeo, pulso de
  Organizar ni animación de gráficos.

## Editar ejercicio desde su nombre (2026-12-10)

- En la sesión en vivo y el editor, tocar el nombre de un ejercicio abre
  "Editar ejercicio" (el modal del catálogo) / "Ver detalle" (encima, con
  `ui.detailOverRoutines`; "Atrás" vuelve sin minimizar nada). El toque largo
  sigue entrando a Organizar. Con series marcadas en la sesión, tipo y
  unilateral quedan bloqueados; sin marcar, sus series se rehacen con el tipo
  nuevo; en el editor se ajustan los objetivos (reps ↔ segundos).

## Botón Atrás (2026-12-22)
- Atrás (Android o el gesto del borde) hace lo mismo que la ✕ o la flecha de lo
  que se ve, de a un paso (`backTarget`): diálogo → Organizar → detalle o editor
  → minimizar la sesión → Entrenar → salir. Una pantalla nueva con flecha se
  agrega a la lista `arrow` de `backTarget`; un diálogo con
  `.vt-modal-backdrop` y `data-a` no necesita nada.
