# Guías de ejercicios (imágenes y pasos)

Leer antes de tocar "Cómo se hace", IndexedDB o compartir con imágenes.

## Guías de ejercicios (2026-11-20)

- TODO detrás de `settings.exerciseGuides` (Ajustes → "Guías de
  ejercicios"), apagado por defecto. Apagado, la app queda idéntica a como
  era (sin ⓘ, sin "Cómo se hace", sin elegir imágenes al compartir, sin
  "Compartir carpeta", sin la nota de Exportar ni la opción de borrar
  imágenes) e IndexedDB ni se abre. Se enciende solo al importar un archivo
  con `howTo` o `exercise-media`, y el aviso lo dice. Apagarlo no borra
  nada; solo Ajustes → Borrar datos personales → Imágenes vacía IndexedDB.
- Las imágenes (GIFs de bibliotecas comerciales, uso privado de Martín y sus
  papás) NUNCA se suben al repo ni a GitHub Pages, que son públicos: viven
  en el teléfono y viajan dentro del .json compartido.
- Almacén: `mediaGet/Put/Delete/AllKeys/Clear`, clave `"<exId>:<role>"`
  (`main` o `easier`, la "Variante más fácil"); `mediaKeys` es el Set en
  memoria para saber sin esperar si hay imagen. GIF tal cual (por canvas
  perdería la animación); PNG/JPG/WEBP a 900 px de lado en WEBP 0,82 (o JPG);
  > 4 MB se rechaza. Las `<img data-media>` se llenan después de cada render
  (`hydrateMedia`) con object URLs que se revocan al cerrar la hoja o el
  detalle. Fondo `--media-bg` (#fff, los GIFs vienen sobre blanco).
- Detalle de ejercicio: sección "Cómo se hace" después del mapa muscular
  (imagen 320 px máx., variante 200 px, pasos numerados y "Editar pasos").
- Botón ⓘ (22 px, trazo 1,8, área de 44) al final del nombre en la sesión
  en vivo, el editor y el detalle de sesión del Historial, solo si hay
  imagen o pasos. Abre la hoja "Cómo se hace" (nota de la rutina, imagen,
  pasos, variante; "Ver ejercicio completo" salvo en la sesión en vivo).
  Está fuera del long-press de Organizar.
- Compartir con imágenes: si algún ejercicio tiene imagen, antes se elige
  "Con imágenes (N · X,X MB)" (solo como archivo) o "Solo texto".
