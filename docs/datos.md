# Datos, importación y respaldo

Leer antes de tocar campos guardados, exportar, importar, historial, récords o eliminar ejercicios.

## Datos (campos opcionales, todos viajan tal cual en el export/import)

- Sesión en curso (`active-session`, 2026-11-16): además de
  `runningTimerInfo`, guarda `collapsedIdx` (índices colapsados, en
  `persistActiveSession`, que corre en cada render) y `scrollY` (400 ms
  después de dejar de scrollear, solo con la sesión a la vista). Al cargar se
  restauran sin animar. `finishSession` quita los dos: NUNCA llegan a
  `sessions` ni al JSON exportado.
- `exercise.muscles = { primary: [ids], secondary: [ids] }` (ids de
  MUSCLES; un id no puede estar en las dos listas; `cleanMuscles` al
  importar). Sin el campo, el ejercicio no suma al mapa. Conteo
  (`muscleSets`): cada serie hecha suma 1 a cada principal y 0,5 a cada
  secundario; sin Calentamiento; una serie unilateral cuenta una vez; los
  ejercicios que cuentan como saltos NO suman (la pliometría queda fuera del
  mapa y va por el ícono de saltos).
- `exercise.countsJumps` (boolean): si las reps del ejercicio cuentan
  como saltos. Sin definir = `true` solo para el grupo "Pliometría"
  (helper `countsJumps(ex)`); se guarda explícito solo cuando difiere
  de ese valor por defecto. Tipo tiempo nunca cuenta.
- Saltos en gimnasio (`sessionJumps`): suma de reps de todas las
  series guardadas (calentamiento incluido; en unilateral izq + der)
  de los ejercicios que cuentan. Mide SOLO sesiones de pesas — la
  interfaz tiene que decir siempre que no incluye cancha. Sin alertas
  ni umbrales.
- `session.rpe` (entero 1–10, opcional): RPE de la sesión, se pregunta
  en el resumen y se puede cambiar en el detalle de sesión. Carga =
  `rpe × minutos` en "UA" (`sessionLoad`); solo cuentan las sesiones
  que respondieron.
- `settings.lastExportAt` (ISO): último respaldo exportado; alimenta
  el banner de recordatorio en Rutinas (14 días + sesiones nuevas, o
  nunca exportado con 3+ sesiones) y el subtítulo de Ajustes.
  `settings.backupSnoozeUntil` lo pospone 7 días.
- `settings.musclesRange` ("week" | "4w" | "3m", por defecto "week"):
  período del mapa "Músculos trabajados" de Progreso. Independiente del
  Rango de los gráficos; uno no toca al otro.
- El respaldo incluye `exercise-groups` desde 2026-10-02.
- Exportación diferenciada (`EXPORT_KINDS`, campo `kind` en el JSON):
  `full` (respaldo), `routines`, `sessions`, `exercises`. Regla de
  importación: SOLO el respaldo completo reemplaza los datos; los
  archivos parciales se AGREGAN sin borrar nada (las sesiones se
  fusionan por id). Los parciales no llevan `oneRM` (dato personal:
  pisaría el de quien recibe) ni cuentan como "último respaldo".
- Compartir UNA rutina: ⋯ de la rutina → Compartir → "Como texto" o
  "Como archivo" (`shareRoutine`, `buildRoutineShare`). El texto es un
  mensaje con cabecera legible + JSON compacto, porque hay teléfonos
  que no abren un .json recibido por WhatsApp; quien lo recibe lo
  pega en Ajustes → Importar → pegar, y `extractJSON` ignora lo que
  venga antes o después del JSON. Mismo formato que el export parcial
  de rutinas (`kind: "routines"`), sin 1RM y sin carpeta.
- Compartir carpeta (solo con las guías encendidas): ⋯ de la carpeta →
  "Compartir carpeta" (`buildFolderShare`, `shareFolder`): `kind:
  "routines"` con todas sus rutinas (con `folderId`), la carpeta en
  `routine-folders` y sus ejercicios con `howTo`, sin 1RM. Como texto o
  archivo `vbprep-carpeta-<slug>.json`. Al importar se crea la carpeta y las
  rutinas nuevas quedan arriba en el orden del archivo.
- `exercise.howTo = { steps: [textos] }`: pasos de "Cómo se hace" (≤ 12, sin
  vacíos, `cleanHowTo` al importar y al editar). Viaja con el ejercicio en
  todos los exports, se vea o no.
- `"exercise-media"` (solo en rutinas o carpetas compartidas "Con
  imágenes"): `{ "<exerciseId>": [{ "role": "main" | "easier", "type":
  "image/gif", "data": "<base64>" }] }`. Al importar (`importMedia`) solo
  entra si el ejercicio existe, el role es válido, el tipo es `image/*` y
  pesa ≤ 4 MB; reemplaza la imagen que hubiera. El respaldo completo NUNCA
  lleva imágenes.
- Datos personales = entrenamientos (`sessions`, con su RPE) y 1RM.
  Solo el respaldo completo los restaura sin filtro. Un archivo
  parcial NUNCA importa 1RM (se descarta aunque venga) y los
  entrenamientos entran solo tras confirmar que son propios. Ajustes
  tiene "Borrar datos personales" (entrenamientos o 1RM, cada uno con
  confirmación; no toca rutinas, ejercicios ni grupos).
- `save()` nunca lanza: si localStorage falla avisa una vez y la app
  sigue en memoria. Al cargar se pide `navigator.storage.persist()`.

## Auditoría de diciembre (2026-12-16)

- Ejercicios eliminados: `deleted-exercises` en localStorage (y en el
  respaldo completo) guarda `{name, type, unilateral, countsJumps, group,
  muscles}`. `exType`/`exUnilateral`/`exName`/`exGroup`, los saltos y el mapa
  leen `histMap()` (catálogo + eliminados): el historial NUNCA se recalcula
  contra un catálogo sin ese ejercicio. Al eliminar también se desvincula de
  sesiones, editor, sesión en curso y circuitos, y se borran sus imágenes.
- Actualizado el 2026-12-22: `normalizeLinks(list, grupos)` usa
  `supersetGroups(list)` sacado antes del cambio: los que siguen juntos siguen
  unidos (eliminar el del medio de un trío, cambiar el orden adentro) y nadie se
  une a un ejercicio de otro grupo. La regla anterior era:
- `normalizeLinks(list, before?)`: el primero, el que va después de un
  circuito y el que perdió a su compañero quedan sin superserie. Se llama al
  eliminar, al soltar un arrastre, al guardar Organizar y al finalizar.
- Reemplazar en Organizar queda en el borrador (`__replacedFrom`) y se
  registra en `explicitlyRemoved` recién al Guardar (Cancelar no deja rastro).
  El diff no ofrece quitar lo que volvió a la sesión.
- Importación: `sanitizeImport` antes de aplicar — ids `ID_RE` (letras con tilde o ñ, números y `_ - . :` o espacio, hasta 80),
  estructura (sesiones, rutinas, ejercicios, carpetas, grupos), `setType`
  válido, `routineName` por defecto; lo inválido se descarta y se cuenta en
  el aviso. Colores de grupo: de la paleta o `#rrggbb` no reservado ni
  repetido (`freeGroupColor`). `esc()` en todo `data-id`, `style` y `<option>`.
  El respaldo completo reemplaza también carpetas y circuitos ausentes.
- Diálogos con el resumen en pantalla: `.vt-summary-overlay ~ .vt-modal-backdrop`
  va en z-index 61 (encima del resumen, que está en 60).
- El reproductor de circuitos está en `DIALOG_SEL`: la sesión de atrás queda
  inerte, el foco va al reproductor y Escape = Salir (con confirmación).
- Decisiones de Martín (2026-12-16): una vuelta con un paso de ejercicio
  saltado ("Saltar") NO cuenta en `roundsDone` (saltar un descanso o el
  "Prepárate" no la anula; "Listo" es hacer el paso; volver con "Atrás" a esa
  vuelta la deja contar de nuevo). Las etiquetas del reproductor ("Tiempo",
  "Repeticiones", "Descanso", "Circuito completo") siguen la regla de
  mayúsculas de la app: sin mayúscula forzada.

## Agregado el 2026-12-22
- Dos pestañas (o la app instalada y el navegador): `syncFromStorage` relee lo
  guardado con el evento "storage" y al volver a la app. Una llave nueva que se
  guarde en localStorage se agrega a `SYNCED`.
- Cronómetro de serie: al reabrir sigue si pasaron 5 minutos o menos
  (`TIMER_RESUME_MS`); si no, queda en lo último guardado y se avisa.
- El descanso se guarda también al cancelarlo o cambiarlo con ±15 s.
- Corregir una sesión terminada: ⋯ → "Corregir series" (`sessionEditHTML`), sobre
  una copia; récords, volumen y mapa salen solos del historial.
- Los pesos, reps y segundos nunca se guardan negativos; una duración corregida
  llega a 24 h como máximo.
- El export "Entrenamientos" lleva `deleted-exercises` de lo que usa.
