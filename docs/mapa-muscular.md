# Mapa muscular

Leer antes de tocar el mapa, MUSCLE_HINTS o los saltos.

## Mapa muscular (2026-10-27)

- Componente `bodyMapHTML(levels, { height, values, jumps, interactive, action })`:
  cuerpo de frente y de espalda lado a lado (cada `path` muscular con
  `data-muscle`). Niveles 0–4 por vista: `ceil(4 × valor / máximo)` contra
  el músculo más trabajado de esa vista. Tokens `--muscle-0` (sin series,
  `--surface-2`) a `--muscle-4` #7FA3F2, en el azul de marca; silueta en
  `--surface` y bordes entre partes en `--bg`.
- El ícono de saltos es "un músculo más": a la derecha de los cuerpos, con
  el color de su nivel (`--text-faint` en 0), el número y "saltos". El
  dibujo es la silueta de un jugador rematando, sin pelota
  (`JUMP_SILHOUETTE`), de "Hand drawn volleyball silhouette" de Freepik
  (magnific.com, licencia gratuita CON ATRIBUCIÓN: el crédito en Ajustes →
  Créditos es obligatorio). Va con relleno (currentColor), no con trazo. Nivel:
  en una sesión, contra la sesión con más saltos; en Progreso, contra el
  máximo de las últimas 12 ventanas del mismo largo que el período elegido.
- Interactivo (resumen, detalle de sesión y Progreso): tocar un músculo lo
  resalta con borde `--text` de 2px y muestra "Cuádriceps · 14 series";
  tocar los saltos, "312 saltos en gimnasio". Es estado de pantalla, sin
  render().
- Dónde aparece: resumen (anima los niveles al abrir, una vez), detalle de
  sesión, Progreso (primera sección, ver abajo) y detalle de ejercicio (principales en nivel 4, secundarios en
  2). Se eligen en el modal de ejercicio (fila "Músculos" → hoja con ciclo
  sin marcar → principal → secundario, fichas y "Agregar por nombre").
- Progreso, "Músculos trabajados" (`musclesWorkedHTML`): título 20px/700,
  "31 series · 3 sesiones", control segmentado Esta semana (lunes a hoy)
  · 4 semanas (28 días) · 3 meses (91 días). Cuerpo de 300px (280px bajo
  380px de ancho), línea de info SIEMPRE visible de 20px ("Toca un músculo
  para ver sus series" en `--text-faint`), lista de 5 filas + "Ver los N
  músculos", nota de series sin músculos. Cambiar el período usa
  `updateMusclesWorked()`: reemplaza solo esta sección conservando los
  `path` del cuerpo (los colores pasan con la transición de 200ms), no
  vuelve a dibujar los gráficos y borra la selección. Período vacío:
  cuerpo en `--muscle-0` y "Sin series en este período"; la sección solo
  se oculta si no hay ninguna sesión.
- Los músculos de un ejercicio se leen con `musclesOf(ex)`: un sprint usa siempre
  `SPRINT_MUSCLES` (ver docs/sprints-y-semanas.md).
- `MUSCLE_HINTS` (app.js) sugiere músculos al CREAR un ejercicio mientras no
  se toquen: gana la PRIMERA regla que calce, así que el orden importa
  (palabras completas, plural con -s / -es, `requires` para "peso muerto").
- Créditos en Ajustes: licencia MIT de los dibujos del cuerpo y atribución
  a Freepik por la silueta de saltos. Todo recurso de terceros que se
  agregue lleva su crédito ahí.
