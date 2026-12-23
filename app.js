/* ================================ Volley Tracker ================================
   App de registro de entrenamientos de vóleibol.
   HTML/CSS/JS plano · localStorage · Chart.js por CDN.
================================================================================ */
"use strict";

/* ---------------------------------- Datos base --------------------------------- */

const TYPES = {
  weight:     { label: "Peso × reps" },
  bodyweight: { label: "Peso corporal" },
  time:       { label: "Tiempo (s)" },
  sprint:     { label: "Sprint (metros y tiempo)" },
};
// Tipos sin carga: no llevan 1RM, %1RM, unilateral ni saltos.
const noLoad = (type) => type === "time" || type === "sprint";

// Semilla de grupos (solo se usa la primera vez que corre la app, para no
// romper nada existente). Después de eso, la fuente de verdad es
// exerciseGroups (persistido) — ver más abajo.
// Los colores de grupo NUNCA pueden coincidir con un color reservado: ámbar
// (PR), verde (serie completada), azul de marca, morado (superserie), naranja
// (drop set), rosado (sprints) ni rojo (eliminar/fallida). Tampoco se repiten entre sí.
const DEFAULT_GROUPS = [
  { name: "Piernas", color: "#3FB0A6" },    // teal
  { name: "Pliometría", color: "#F5B8AB" }, // durazno
  { name: "Empuje", color: "#A9C54A" },     // lima
  { name: "Tracción", color: "#4FB7E3" },   // celeste
  { name: "Hombro", color: "#C26AD8" },     // magenta
  { name: "Core", color: "#A89F91" },       // arena
  { name: "Custom", color: "#6E7681" },     // gris
];

// Colores por defecto de ANTES: chocaban con los reservados o se repetían.
// Los `var(--…)` son de hasta 2026-10-07; el rosado de Pliometría, de hasta la
// v49 (casi igual al de los sprints). Solo sirven para la migración de abajo.
const OLD_GROUP_DEFAULTS = {
  "Piernas": ["var(--amber)"], "Pliometría": ["var(--green)", "#D86A9C"], "Empuje": ["var(--blue)"], "Tracción": ["var(--blue)"],
  "Hombro": ["var(--red)"], "Core": ["var(--text-dim)"], "Custom": ["var(--text-dim)"],
};

// Pasa a la paleta nueva los grupos predefinidos que todavía tienen su color
// viejo por defecto. Uno recoloreado a mano no se toca. El selector ya no ofrece
// ninguno de esos colores, así que se puede correr siempre, sin marca de "ya pasó".
// Devuelve true si cambió algo.
function migrateGroupColors(groups) {
  let changed = false;
  for (const g of groups) {
    const fresh = DEFAULT_GROUPS.find((d) => d.name === g.name);
    if (!fresh || !OLD_GROUP_DEFAULTS[g.name].includes(g.color)) continue;
    g.color = groups.some((x) => x.color === fresh.color) ? freeGroupColor(null) : fresh.color;
    changed = true;
  }
  return changed;
}

// Paleta del selector al crear o recolorear un grupo: los 7 de arriba + 2
// extra (amarillo y azul lavanda). Ninguno es un color reservado.
const GROUP_PALETTE = [...DEFAULT_GROUPS.map((g) => g.color), "#E3C94F", "#7FA7FF"];
// Colores reservados (PR, serie hecha, marca, eliminar, superserie, drop set, sprints): un grupo nunca los usa.
const RESERVED_COLORS = ["#E8A33D", "#6FAE7C", "#3B6FE0", "#5A8BEE", "#C1594F", "#B24A40", "#D46A60", "#9B7FE0", "#E0793B", "#E0609F"];
const isSafeColor = (c) => typeof c === "string" && (GROUP_PALETTE.includes(c) || /^#[0-9a-f]{6}$/i.test(c))
  && !RESERVED_COLORS.includes(c.toUpperCase());
// Color para un grupo que llega de afuera: el suyo si es válido y no está
// repetido; si no, el primero libre de la paleta.
function freeGroupColor(c) {
  const used = new Set(exerciseGroups.map((g) => String(g.color).toUpperCase()));
  if (isSafeColor(c) && !used.has(c.toUpperCase())) return c;
  return GROUP_PALETTE.find((x) => !used.has(x.toUpperCase())) || GROUP_PALETTE[GROUP_PALETTE.length - 1];
}
// Ids que entran de un archivo: letras (también con tilde o ñ), números y
// "_ - . : espacio" (nada que pueda romper el HTML).
const ID_RE = /^[\p{L}\p{M}\p{N}_.: -]{1,80}$/u;
const isSafeId = (v) => typeof v === "string" && ID_RE.test(v);

// Catálogo de fábrica (solo instalaciones nuevas). `muscles` sigue la tabla
// de MUSCLE_HINTS; la pliometría queda sin músculos: va por el ícono de saltos.
const DEFAULT_EXERCISES = [
  { id: "ex_sentadilla_trasera", name: "Sentadilla trasera", group: "Piernas", type: "weight", muscles: { primary: ["cuadriceps", "gluteos"], secondary: ["aductores"] } },
  { id: "ex_sentadilla_frontal", name: "Sentadilla frontal", group: "Piernas", type: "weight", muscles: { primary: ["cuadriceps"], secondary: ["gluteos", "aductores", "abdominales"] } },
  { id: "ex_peso_muerto_rumano", name: "Peso muerto rumano", group: "Piernas", type: "weight", muscles: { primary: ["isquios", "gluteos"], secondary: ["lumbar"] } },
  { id: "ex_zancada_bulgara", name: "Zancada búlgara", group: "Piernas", type: "weight", muscles: { primary: ["cuadriceps", "gluteos"], secondary: ["aductores"] } },
  { id: "ex_hip_thrust", name: "Hip thrust", group: "Piernas", type: "weight", muscles: { primary: ["gluteos"], secondary: ["isquios"] } },
  { id: "ex_prensa", name: "Prensa", group: "Piernas", type: "weight", muscles: { primary: ["cuadriceps", "gluteos"], secondary: ["aductores"] } },
  { id: "ex_sprint", name: "Sprint", group: "Piernas", type: "sprint", muscles: { primary: ["isquios", "gluteos"], secondary: ["cuadriceps", "gemelos"] } }, // va en "Sprints"; group y muscles quedan para versiones anteriores
  { id: "ex_salto_cajon", name: "Salto al cajón", group: "Pliometría", type: "bodyweight" },
  { id: "ex_salto_contramov", name: "Salto con contramovimiento", group: "Pliometría", type: "bodyweight" },
  { id: "ex_salto_una_pierna", name: "Salto a una pierna", group: "Pliometría", type: "bodyweight" },
  { id: "ex_press_banca", name: "Press banca", group: "Empuje", type: "weight", muscles: { primary: ["pecho", "triceps"], secondary: ["deltoides_ant"] } },
  { id: "ex_press_militar", name: "Press militar", group: "Empuje", type: "weight", muscles: { primary: ["deltoides_ant"], secondary: ["triceps", "trapecio"] } },
  { id: "ex_fondos", name: "Fondos", group: "Empuje", type: "bodyweight", muscles: { primary: ["pecho", "triceps"], secondary: ["deltoides_ant"] } },
  { id: "ex_dominadas", name: "Dominadas", group: "Tracción", type: "bodyweight", muscles: { primary: ["dorsal"], secondary: ["biceps"] } },
  { id: "ex_remo_barra", name: "Remo con barra", group: "Tracción", type: "weight", muscles: { primary: ["dorsal"], secondary: ["biceps", "deltoides_post", "trapecio"] } },
  { id: "ex_jalon_pecho", name: "Jalón al pecho", group: "Tracción", type: "weight", muscles: { primary: ["dorsal"], secondary: ["biceps"] } },
  { id: "ex_face_pull", name: "Face pull", group: "Hombro", type: "weight", muscles: { primary: ["deltoides_post", "manguito"], secondary: ["trapecio"] } },
  { id: "ex_manguito_rotador", name: "Manguito rotador externo", group: "Hombro", type: "weight", muscles: { primary: ["manguito"], secondary: ["deltoides_post"] } },
  { id: "ex_plancha", name: "Plancha", group: "Core", type: "time", muscles: { primary: ["abdominales"], secondary: ["oblicuos"] } },
  { id: "ex_rueda_abdominal", name: "Rueda abdominal", group: "Core", type: "bodyweight", muscles: { primary: ["abdominales"], secondary: ["oblicuos"] } },
  { id: "ex_pallof_press", name: "Pallof press", group: "Core", type: "weight", muscles: { primary: ["oblicuos"], secondary: ["abdominales"] } },
];

/* ---------------------------------- Utilidades --------------------------------- */

const uid = (p = "id") => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString("es-CL", { day: "2-digit", month: "short", year: "numeric" });
const fmtDateShort = (iso) =>
  new Date(iso).toLocaleDateString("es-CL", { day: "2-digit", month: "short" });

const num = (v) => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };
// Número con formato chileno: miles con punto, decimales con coma (52,5).
// Regla de toda la app: SIEMPRE espacio antes de la unidad ("53 kg", no "53kg").
const fmtNum = (n) => num(n).toLocaleString("es-CL", { maximumFractionDigits: 2 });

// Clonado profundo para el borrador del modo Organizar (los datos son planos,
// JSON-serializables, sin fechas ni funciones) — nunca comparte referencias
// con el array real mientras se está organizando.
const deepClone = (v) => JSON.parse(JSON.stringify(v));

// Kg objetivo a partir de %1RM, redondeado al disco de 2.5 kg más cercano.
const pctKg = (oneRM, pct) => Math.round(num(oneRM) * num(pct) / 100 / 2.5) * 2.5;

/* ----------------------------------- Storage ----------------------------------- */

const load = (k, fb) => {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; }
  catch { return fb; }
};
// Si localStorage falla (cuota llena, modo privado, almacenamiento borrado
// por el sistema) la app sigue andando en memoria, pero avisa UNA vez por
// sesión de uso para que se exporte un respaldo antes de cerrar. El aviso
// se difiere hasta que la app terminó de arrancar (save() también corre
// durante la carga, antes de que existan `ui` y render()).
let appReady = false;
let storagePersisted = false; // navigator.storage.persisted(), se resuelve después del primer render
let saveFailed = false, saveFailNotified = false;
// Borrar una llave sin lanzar nunca (localStorage bloqueado en modo privado, etc.).
const remove = (k) => { try { localStorage.removeItem(k); } catch { /* sin almacenamiento: nada que borrar */ } };
const save = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); }
  catch (err) {
    console.warn("No se pudo guardar", k, err);
    saveFailed = true;
    notifySaveFailure();
  }
};
function notifySaveFailure() {
  if (!appReady || !saveFailed || saveFailNotified) return;
  saveFailNotified = true;
  askAlert("No se pudo guardar en este dispositivo. Exporta un respaldo ahora.", { label: "Exportar", action: "export-from-alert" });
}

let routines = load("routines", []);
let sessions = load("sessions", []);
let exercises = load("custom-exercises", null);
if (!Array.isArray(exercises) || exercises.length === 0) {
  exercises = DEFAULT_EXERCISES.map((e) => ({ ...e }));
  save("custom-exercises", exercises);
}
// openExerciseGroups sin definir = nunca se tocó: abre el primer grupo
// (defaultOpenGroups). Quien ya abrió o cerró grupos conserva lo suyo.
let settings = Object.assign({
  sound: true, vibrate: true, featuredExercises: [], openFolders: [],
}, load("settings", {}));
let routineFolders = load("routine-folders", []); // [{id, name}] — routine.folderId null = suelta
let circuits = load("circuits", []); // circuitos guardados para reusar: plantillas sin `log`
// Ejercicios borrados del catálogo: {id: {name, type, unilateral, countsJumps, group, muscles}}. El
// historial se sigue calculando con ellos (volumen, PRs, saltos, mapa): nunca contra un catálogo sin ese ejercicio.
let deletedExercises = load("deleted-exercises", {});
let exerciseGroups = load("exercise-groups", null); // [{name, color}]
if (!Array.isArray(exerciseGroups) || exerciseGroups.length === 0) {
  exerciseGroups = DEFAULT_GROUPS.map((g) => ({ ...g }));
  save("exercise-groups", exerciseGroups);
}
if (migrateGroupColors(exerciseGroups)) save("exercise-groups", exerciseGroups);

const persistRoutines = () => save("routines", routines);
const persistSessions = () => save("sessions", sessions);
const persistExercises = () => save("custom-exercises", exercises);
const persistSettings = () => save("settings", settings);
const persistFolders = () => save("routine-folders", routineFolders);
const persistGroups = () => save("exercise-groups", exerciseGroups);
const persistCircuits = () => save("circuits", circuits);
const persistDeleted = () => save("deleted-exercises", deletedExercises);

// La app abierta en dos pestañas (o instalada y además en el navegador): cada
// una tenía su copia en memoria y la última en guardar borraba lo de la otra.
// Ahora la que no hizo el cambio relee lo guardado: al tiro (evento "storage")
// y al volver a mirarla (una pestaña dormida puede perderse el evento).
const SYNCED = {
  routines: [() => routines, (v) => { routines = v; }], sessions: [() => sessions, (v) => { sessions = v; }],
  "custom-exercises": [() => exercises, (v) => { exercises = v; }], settings: [() => settings, (v) => { settings = { ...settings, ...v }; }],
  "routine-folders": [() => routineFolders, (v) => { routineFolders = v; }], "exercise-groups": [() => exerciseGroups, (v) => { exerciseGroups = v; }],
  circuits: [() => circuits, (v) => { circuits = v; }], "deleted-exercises": [() => deletedExercises, (v) => { deletedExercises = v; }],
};
function syncFromStorage() {
  if (!appReady || saveFailed) return; // si no se pudo guardar, la memoria es la que vale
  let changed = false;
  for (const [k, [get, set]] of Object.entries(SYNCED)) {
    let raw = null;
    try { raw = localStorage.getItem(k); } catch { return; }
    if (raw === null || raw === JSON.stringify(get())) continue;
    try { const before = JSON.stringify(get()); set(JSON.parse(raw)); if (JSON.stringify(get()) !== before) changed = true; } catch { /* dato ilegible: se queda lo de memoria */ }
  }
  // Con un campo enfocado no se redibuja (se perdería lo que se escribe): se verá en el próximo render.
  if (changed && !document.activeElement?.matches?.("input, textarea")) render();
}
window.addEventListener("storage", (e) => { if (e.key === null || e.key in SYNCED) syncFromStorage(); });

/* ----------------------- Imágenes de ejercicios (IndexedDB) -----------------------
   Excepción aprobada (2026-11-20): SOLO las imágenes de "Cómo se hace" viven en
   IndexedDB (localStorage no aguanta GIFs, ~5 MB en total); todo lo demás sigue
   en localStorage. Base "vbprep-media", store "media", clave "<exId>:<role>"
   (role "main" o "easier") → { type, blob, updatedAt }. La base se abre la
   primera vez que hace falta (con las guías apagadas, nunca). Sin IndexedDB la
   app funciona igual y no ofrece imágenes. */
const MEDIA_ROLES = ["main", "easier"];
const MEDIA_MAX = 4 * 1024 * 1024;
const MEDIA_TOO_BIG = "La imagen es muy pesada (máx. 4 MB)";
let mediaDB = null;     // promesa de la base (o null si no hay IndexedDB)
let mediaKeys = null;   // Set de claves con imagen; null = todavía no se cargó
let mediaReady = false; // la base abrió bien: se pueden ofrecer imágenes
const mediaURLs = new Map(); // clave → object URL ya creado (se revocan en releaseMediaURLs)
const mediaKey = (exId, role) => `${exId}:${role}`;

function mediaOpen() {
  return mediaDB ??= new Promise((resolve) => {
    let req;
    try { req = indexedDB.open("vbprep-media", 1); } catch { resolve(null); return; }
    req.onupgradeneeded = () => req.result.createObjectStore("media");
    req.onsuccess = () => resolve(req.result);
    req.onerror = req.onblocked = () => resolve(null);
  });
}
async function mediaTx(mode, fn) {
  const db = await mediaOpen();
  if (!db) throw new Error("Sin IndexedDB");
  return new Promise((resolve, reject) => {
    const tx = db.transaction("media", mode);
    const req = fn(tx.objectStore("media"));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}
const mediaGet = (exId, role) => mediaTx("readonly", (st) => st.get(mediaKey(exId, role))).catch(() => null);
async function mediaPut(exId, role, blob) {
  await mediaTx("readwrite", (st) => st.put({ type: blob.type, blob, updatedAt: Date.now() }, mediaKey(exId, role)));
  mediaKeys?.add(mediaKey(exId, role));
  dropMediaURL(mediaKey(exId, role));
}
async function mediaDelete(exId, role) {
  await mediaTx("readwrite", (st) => st.delete(mediaKey(exId, role)));
  mediaKeys?.delete(mediaKey(exId, role));
  dropMediaURL(mediaKey(exId, role));
}
const mediaAllKeys = async () => (await mediaTx("readonly", (st) => st.getAllKeys())) || [];
async function mediaClear() {
  await mediaTx("readwrite", (st) => st.clear());
  mediaKeys = new Set();
  releaseMediaURLs();
}
// Carga una vez el Set de claves (al iniciar con las guías encendidas, o al encenderlas).
let mediaLoading = null;
function mediaLoadKeys() {
  return mediaLoading ??= (async () => {
    mediaReady = !!(await mediaOpen());
    mediaKeys = new Set(mediaReady ? await mediaAllKeys().catch(() => []) : []);
    if (appReady) render();
  })();
}
const hasMedia = (exId, role = "main") => !!mediaKeys?.has(mediaKey(exId, role));
function dropMediaURL(key) {
  if (mediaURLs.has(key)) { URL.revokeObjectURL(mediaURLs.get(key)); mediaURLs.delete(key); }
}
function releaseMediaURLs() {
  mediaURLs.forEach((url) => URL.revokeObjectURL(url));
  mediaURLs.clear();
}
// Después de cada render: pone el src a las <img data-media="clave"> (el blob
// se lee de IndexedDB una sola vez por clave y queda como object URL).
async function hydrateMedia() {
  for (const img of document.querySelectorAll("img[data-media]:not([src])")) {
    const key = img.dataset.media;
    if (!mediaURLs.has(key)) {
      const [exId, role] = key.split(":");
      const rec = await mediaGet(exId, role);
      if (!rec?.blob || mediaURLs.has(key)) continue;
      mediaURLs.set(key, URL.createObjectURL(rec.blob));
    }
    document.querySelectorAll(`img[data-media="${esc(key)}"]:not([src])`).forEach((x) => { x.src = mediaURLs.get(key); });
  }
}

// GIF: tal cual (por canvas perdería la animación). PNG/JPG/WEBP: a 900 px de
// lado como máximo, en WEBP 0,82 (o JPG si el navegador no hace WEBP).
async function prepareImage(file) {
  if (!/^image\//.test(file.type)) throw new Error("Ese archivo no es una imagen.");
  if (file.type === "image/gif") {
    if (file.size > MEDIA_MAX) throw new Error(MEDIA_TOO_BIG);
    return file;
  }
  const url = URL.createObjectURL(file);
  try {
    // createImageBitmap no depende de que la página esté pintando; si no existe, <img>.
    const img = window.createImageBitmap ? await createImageBitmap(file)
      : await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const w = img.width, h = img.height;
    const k = Math.min(1, 900 / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; // se muestran sobre blanco (--media-bg)
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const toBlob = (type) => new Promise((res) => canvas.toBlob(res, type, 0.82));
    let blob = await toBlob("image/webp");
    if (!blob || blob.type !== "image/webp") blob = await toBlob("image/jpeg");
    if (!blob) throw new Error("No se pudo leer la imagen.");
    if (blob.size > MEDIA_MAX) throw new Error(MEDIA_TOO_BIG);
    return blob;
  } catch (err) {
    throw err?.message === MEDIA_TOO_BIG ? err : new Error("No se pudo leer la imagen.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function addExerciseImage(exId, role, file) {
  let blob;
  try { blob = await prepareImage(file); }
  catch (err) { askAlert(err.message || "No se pudo leer la imagen."); return; }
  try { await mediaPut(exId, role, blob); }
  catch { askAlert("No se pudo guardar la imagen."); return; }
  render();
}

// Nombre del ejercicio en un bloque de la sesión o del editor: un toque abre
// el menú "Editar ejercicio" / "Ver detalle"; un toque largo sigue entrando a
// Organizar (el long-press lo deja pasar y suppressClickUntil come el click).
const exNameBtnHTML = (exId, name, ctx, idx) => !exMap()[exId] ? esc(name || exName(exId)) // eliminado del catálogo: solo el nombre
  : `<button class="vt-ex-name-btn" data-a="exname-menu" data-id="${esc(exId)}" data-ctx="${ctx}" data-idx="${idx}" aria-haspopup="dialog">${esc(name)}</button>`;

// ¿El ejercicio tiene guía (imagen o pasos)? Solo con las guías encendidas.
const hasGuide = (exId) => !!settings.exerciseGuides
  && (hasMedia(exId, "main") || hasMedia(exId, "easier") || !!exMap()[exId]?.howTo?.steps?.length);
// Botón ⓘ pegado al final del nombre del ejercicio. `ctx` + `idx` dicen de
// dónde sacar la nota de la rutina al abrir la hoja (live, editor, history).
const infoBtnHTML = (exId, name, ctx, idx) => !hasGuide(exId) ? ""
  : `<button class="vt-info-btn" data-a="howto-open" data-id="${esc(exId)}" data-ctx="${ctx}" data-idx="${idx}" aria-label="Cómo se hace: ${esc(name)}">${icon("info", 22, 1.8)}</button>`;

// "exercise-media" del JSON compartido: { exId: [{ role, type, data (base64) }] }.
const blobToBase64 = (blob) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(",")[1] || "");
  r.onerror = () => rej(r.error);
  r.readAsDataURL(blob);
});
// Claves con imagen de esos ejercicios (solo con las guías encendidas).
const mediaKeysFor = (exIds) => !settings.exerciseGuides || !mediaKeys ? []
  : [...mediaKeys].filter((k) => exIds.has(k.split(":")[0]) && MEDIA_ROLES.includes(k.split(":")[1]));
async function buildMediaPayload(exIds) {
  const out = {};
  for (const k of mediaKeysFor(exIds)) {
    const [exId, role] = k.split(":");
    const rec = await mediaGet(exId, role);
    if (!rec?.blob) continue;
    (out[exId] ??= []).push({ role, type: rec.blob.type || rec.type, data: await blobToBase64(rec.blob) });
  }
  return out;
}
// Al importar: solo ejercicios que existen (ya importado el catálogo), role
// main/easier, tipo image/* y ≤ 4 MB decodificada. Reemplaza la que haya.
async function importMedia(media) {
  if (!media || typeof media !== "object") return 0;
  await mediaLoadKeys();
  if (!mediaReady) return 0;
  const ids = new Set(exercises.map((e) => e.id));
  let n = 0;
  for (const [exId, list] of Object.entries(media)) {
    if (!ids.has(exId) || !Array.isArray(list)) continue;
    for (const it of list) {
      if (!MEDIA_ROLES.includes(it?.role) || !/^image\//.test(it?.type || "") || typeof it.data !== "string") continue;
      let bytes;
      try {
        const bin = atob(it.data);
        if (bin.length > MEDIA_MAX) continue;
        bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      } catch { continue; }
      try { await mediaPut(exId, it.role, new Blob([bytes], { type: it.type })); n++; } catch { /* sigue con la próxima */ }
    }
  }
  return n;
}

// Circuito que llega en un archivo: rondas 1–20, segundos 1–3600, reps
// 1–500, 40 pasos y nombres libres de 60 caracteres como máximo. null = no sirve.
function cleanCircuit(c) {
  if (!isCircuit(c) || !Array.isArray(c.steps)) return null;
  const clamp = (v, lo, hi, d) => Math.min(hi, Math.max(lo, Math.round(num(v)) || d));
  const steps = c.steps.slice(0, 40).filter((st) => st && typeof st === "object").map((st) => {
    const reps = st.mode === "reps";
    return {
      id: typeof st.id === "string" ? st.id : uid("stp"),
      exerciseId: typeof st.exerciseId === "string" && st.exerciseId ? st.exerciseId : null,
      label: String(st.label ?? "").slice(0, 60),
      mode: reps ? "reps" : "time",
      seconds: reps && st.seconds == null ? null : clamp(st.seconds, 1, 3600, 30), // el modo inactivo conserva su valor si viene
      reps: !reps && st.reps == null ? null : clamp(st.reps, 1, 500, 10),
      eachSide: !!st.eachSide,
      weight: Math.max(0, num(st.weight)),
    };
  });
  if (!steps.length) return null;
  const linked = isSafeId(c.templateId) ? { templateId: c.templateId } : {};
  const out = {
    kind: "circuit", id: typeof c.id === "string" ? c.id : uid("cir"), name: String(c.name || "Circuito").slice(0, 60),
    rounds: clamp(c.rounds, 1, 20, 1),
    restBetweenRounds: Math.min(600, Math.max(0, Math.round(num(c.restBetweenRounds)))),
    restBetweenSteps: Math.min(120, Math.max(0, Math.round(num(c.restBetweenSteps)))),
    steps, ...linked,
  };
  if (c.log && typeof c.log === "object") out.log = {
    roundsDone: Math.min(out.rounds, Math.max(0, Math.round(num(c.log.roundsDone)))),
    elapsedSec: Math.max(0, Math.round(num(c.log.elapsedSec))), completed: !!c.log.completed, startedAt: c.log.startedAt || null,
  };
  return out;
}
const cleanItems = (list) => list.map((x) => isCircuit(x) ? cleanCircuit(x) : x).filter(Boolean);

// howTo.steps: arreglo de textos no vacíos, 12 como máximo; si no queda nada, se quita.
function cleanHowTo(ex) {
  if (!ex || ex.howTo == null) return ex;
  const steps = (Array.isArray(ex.howTo.steps) ? ex.howTo.steps : [])
    .filter((x) => typeof x === "string").map((x) => x.trim()).filter(Boolean).slice(0, 12);
  if (steps.length) ex.howTo = { steps }; else delete ex.howTo;
  return ex;
}

// Autoguardado de la sesión EN CURSO (distinto de persistSessions, que solo
// guarda sesiones ya finalizadas) — para sobrevivir a cerrar la pestaña sin
// terminar/descartar. También sincroniza acá el cronómetro inline en curso
// (runningTimer, variable de módulo fuera de `ui`) dentro de
// ui.activeSession.runningTimerInfo, para poder reconstruirlo al recargar.
// Igual con los ejercicios colapsados (collapsedIdx); scrollY lo guarda el
// listener de scroll. Los dos se quitan al finalizar (finishSession).
function persistActiveSession() {
  if (ui.activeSession && !ui.activeSession.practice) { // la del tutorial nunca se guarda
    ui.activeSession.runningTimerInfo = runningTimer
      ? { exIdx: runningTimer.exIdx, setIdx: runningTimer.setIdx, startedAt: runningTimer.startedAt, savedAt: Date.now() }
      : null;
    ui.activeSession.collapsedIdx = [...ui.collapsedExercises];
    ui.activeSession.restInfo = rest ? { ends: rest.ends, total: rest.total } : null;
    save("active-session", ui.activeSession);
  } else {
    remove("active-session");
  }
}

// El grupo se identifica por nombre (no hay id) — mismo modelo que ya usaban
// GROUPS/GROUP_COLORS antes de persistirse. Sin fallback baked-in: cada
// call site decide su propio valor por defecto, igual que antes.
const groupNames = () => exerciseGroups.map((g) => g.name);
const groupColor = (name) => { const c = exerciseGroups.find((g) => g.name === name)?.color; return isSafeColor(c) ? c : undefined; };
// Grupos abiertos en la pestaña Ejercicios: lo guardado, o en el primer uso
// el primer grupo, para que el catálogo no se vea vacío.
const openExerciseGroups = () => new Set(settings.openExerciseGroups ?? (exercises[0] ? [exGroupKey(exercises[0])] : []));
// Los sprints no van en un grupo muscular (se hacen en la pista): tienen su
// propia sección, "Sprints". El `group` que ya tenían guardado queda intacto,
// solo no se muestra; vuelve si el ejercicio cambia de tipo.
const SPRINT_KEY = "__sprints"; // no choca con un grupo del usuario que se llame igual
const exGroupKey = (ex) => ex?.type === "sprint" ? SPRINT_KEY : ex?.group || "Custom";
const exGroupLabel = (ex) => ex?.type === "sprint" ? "Sprints" : ex?.group || "Custom";
const exGroupColor = (ex) => ex?.type === "sprint" ? "var(--sprint)" : groupColor(ex?.group);
const SPRINT_MUSCLES = { primary: ["isquios", "gluteos"], secondary: ["cuadriceps", "gemelos"] };
const musclesOf = (ex) => ex?.type === "sprint" ? SPRINT_MUSCLES : ex?.muscles;

/* ---------------------------------- Estado UI ---------------------------------- */

const ui = {
  tab: "rutinas",
  editingRoutine: null,   // copia de la rutina en edición, o null
  editorSnapshot: "",     // foto del estado al abrir el editor (para detectar cambios sin guardar)
  editorOpenNotes: new Set(), // índices de ejercicio con la nota desplegada en el editor
  activeSession: null,    // sesión en curso, o null
  sessionMinimized: false, // sesión activa pero minimizada a la barra flotante
  picker: null,           // null | "editor" | "session" | "featured" | "replace" | "detail"
  pickerQuery: "",
  pickerGroup: null,      // chip de grupo activo en el selector (null = Todos)
  pickerSelected: [],     // ids elegidos en el selector (session/editor), en el orden en que se tocaron
  sessionDetail: null,    // id de la sesión cuyo detalle está abierto (Historial), o null
  durationDialog: null,   // null | {mode: "finish"|"edit", rawSec, minutes, onSave} — ver durationDialogHTML
  sessionRpeEdit: false,  // en el detalle de sesión: mostrando los botones 1–10 para poner/cambiar el RPE
  howToEdit: null,        // exId cuyos pasos de "Cómo se hace" se están editando (detalle de ejercicio)
  howToSheet: null,       // null | {exId, note, ctx} — hoja "Cómo se hace" (botón ⓘ)
  detailOverRoutines: false, // el detalle de ejercicio se abrió encima de la sesión o del editor ("Ver detalle")
  circuitSheet: null,     // null | {ctx, idx, draft, view: choose|main|step|intervals, stepIdx, iv} — editor del circuito
  savedCircuitsSheet: false, // Ajustes → Circuitos guardados
  exercisesSection: "exercises", // pestaña Ejercicios: "exercises" | "circuits"
  sessionEdit: null, // "Corregir" una sesión terminada: { id, draft }
  renameCircuit: null,    // null | {id, name} — renombrar un circuito guardado
  historyQuery: "",       // buscador del historial (dentro de Progreso), filtra por nombre de rutina/sesión
  historyRange: "todo",   // "todo" | "1m" | "3m" | "1a" — se aplica en conjunto (AND) con historyQuery
  progressDetail: null,      // id del ejercicio cuyo detalle está abierto (desde Ejercicios o Progreso), o null
  detailReturnScroll: 0,     // scroll de la lista al abrir el detalle, para restaurarlo al volver
  progressMetric: null,      // métrica del gráfico del detalle (weight | reps | seconds | volume)
  progressRange: "2m",       // "1m" | "2m" | "6m" | "1a"
  featuredSheet: false,      // hoja "Tus ejercicios → Editar" (destacados)
  progressSection: "resumen", // "resumen" | "historial" — Historial se fusionó dentro de Progreso
  exercisesQuery: "",        // buscador de la pestaña Ejercicios
  manageGroups: false,
  exerciseModal: null,    // null | {id|null, name, group, type, pickerCtx?}
  groupModal: null,       // null | {originalName|null, name, color}
  openExNotes: new Set(), // exIdx con la nota de ejercicio (sessionNote) abierta
  sessionSummary: null,   // null | {routineName, date, durationSec, volume, setsCount, prHits, appliedUpdates}
  confirmDialog: null,    // null | {message, label, danger, onYes, onNo, cancelLabel} — ver askConfirm
  tutorialOffer: false,   // modal "¿Te muestro cómo se usa?" (instalación nueva, ver Tutorial)
  infoDialog: null,       // null | {message} — reemplaza alert() nativo, un solo botón
  folderModal: null,      // null | {id|null, name}
  movingRoutineId: null,  // id de la rutina que se está moviendo a otra carpeta, o null
  actionSheet: null,      // null | {kind: "routine"|"folder"|"exercise"|"session"|"live"|"editor"|"share"|"export"|"reset", id} — hoja inferior del botón ⋯
  shareText: null,        // null | {title, text, copied} — texto de una rutina para copiar a mano
  pasteJsonModal: false,  // modal de "Pegar JSON"
  exerciseEditMode: false,     // modo "Organizar ejercicios" (editor de rutina o sesión activa)
  exerciseEditDraft: null,     // null | copia profunda de los ejercicios en edición mientras dura el modo
  selectedExercises: new Set(), // índices (dentro del draft) seleccionados en modo Organizar
  replaceExerciseIdx: null,     // índice (dentro del draft) del ejercicio a reemplazar (picker en contexto "replace")
  collapsedExercises: new Set(), // exIdx colapsados en la sesión activa — se guardan en active-session.collapsedIdx
  popover: null,          // null | {kind: "last"|"set"|"actions", anchor (controlKey del botón), ...} — ver popoverHTML
  muscleSheet: false,     // hoja "Músculos" abierta sobre el modal de ejercicio
  musclesAll: false,      // Progreso: lista de músculos completa (si no, los 6 primeros)
  creditsSheet: false,    // hoja de créditos (Ajustes)
  anim: null,             // null | {kind, key}: animación de UNA acción, solo para el render que la sigue — ver "Animaciones"
};

// Reemplaza confirm() nativo por un modal propio (mismo lenguaje visual que
// el resto de la app). onYes se ejecuta recién si el usuario toca el botón
// principal; si cancela o cierra, solo corre onNo (si hay).
// `label` es el texto de ese botón y repite la acción de la pregunta
// ("Descartar sesión", "Eliminar rutina"), nunca un "Confirmar" genérico.
// `danger` lo pinta rojo; `cancelLabel` reemplaza a "Cancelar".
function askConfirm(message, onYes, { label, danger = false, onNo = null, cancelLabel = "Cancelar" }) {
  ui.confirmDialog = { message, label, danger, onYes, onNo, cancelLabel };
  render();
}

// Reemplaza alert() nativo por un modal propio (mismo lenguaje visual que
// askConfirm), con un solo botón — para avisos que no piden una decisión.
// `extra` opcional = {label, action}: agrega un botón primario que dispara
// esa acción (data-a) además de cerrar; "Entendido" pasa a ser secundario.
function askAlert(message, extra = null) {
  ui.infoDialog = { message, extra };
  render();
}

const exMap = () => Object.fromEntries(exercises.map((e) => [e.id, e]));
// Catálogo + los eliminados: para todo lo que se calcula sobre el historial.
const histMap = () => ({ ...deletedExercises, ...exMap() });
const exType = (id) => histMap()[id]?.type || "weight";
const exName = (id) => histMap()[id]?.name || "(ejercicio eliminado)";
const exGroup = (id) => exGroupLabel(histMap()[id]);
const exUnilateral = (id) => !!histMap()[id]?.unilateral;

// Reps por lado de una serie unilateral. Si el set es viejo (de antes de que
// el ejercicio pasara a unilateral) y solo tiene `reps`, ambos lados caen a
// ese valor — fallback de compatibilidad, no migra ni borra el dato original.
const repsL = (st) => num(st.repsL ?? st.reps);
const repsR = (st) => num(st.repsR ?? st.reps);

// Tipo de serie: null (normal) | "warmup" | "dropset" | "failed". Un set
// viejo con warmup=true y sin setType se lee como "warmup" — fallback de
// lectura en runtime, nunca se migra el dato guardado. Los sets nuevos
// siempre escriben setType (nunca warmup).
const getSetType = (st) => st.setType ?? (st.warmup ? "warmup" : null);
// RPE de una serie como entero 1–10, o null. Una sesión vieja puede traer
// decimales (7,5): se conservan tal cual en los datos y se muestran
// redondeados hacia abajo. Lo nuevo (menú de serie) solo guarda enteros.
const setRpe = (st) => { const n = Math.floor(num(st.rpe)); return n >= 1 && n <= 10 ? n : null; };
const typePrefix = (t) => t === "warmup" ? "C" : t === "dropset" ? "D" : t === "failed" ? "F" : "";

/* ------------------------------------ Íconos ------------------------------------ */

const PATHS = {
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.6h.01"/>',
  barbell: '<path d="M6.5 5.5v13"/><path d="M17.5 5.5v13"/><path d="M3 8.5v7"/><path d="M21 8.5v7"/><path d="M6.5 12h11"/>',
  play: '<circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/>',
  trend: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>',
  chevDown: '<polyline points="6 9 12 15 18 9"/>',
  chevUp: '<polyline points="18 15 12 9 6 15"/>',
  chevRight: '<polyline points="9 6 15 12 9 18"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  note: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  playBtn: '<polygon points="6 4 20 12 6 20 6 4"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  grip: '<circle cx="9" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.4" fill="currentColor" stroke="none"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  tag: '<path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Z"/><circle cx="7" cy="7" r="1" fill="currentColor" stroke="none"/>',
  clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M9 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3"/>',
  gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  more: '<circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
  playFill: '<polygon points="8 5 19 12 8 19 8 5" fill="currentColor"/>',
  skipBack: '<polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5"/>',
  skipFwd: '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>',
  timer: '<line x1="10" y1="2" x2="14" y2="2"/><line x1="12" y1="14" x2="15" y2="11"/><circle cx="12" cy="14" r="8"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  link: '<path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="8" y1="12" x2="16" y2="12"/>',
  unlink: '<path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="2" y1="2" x2="22" y2="22"/>',
};

let muscleHintTimer = null; // retraso de la sugerencia de músculos al escribir el nombre

// Une partes de una línea de datos con el separador "·" en tinta terciaria.
// Las partes ya vienen escapadas (pueden traer HTML propio, como <b>).
const sepJoin = (parts) => parts.join(' <span class="vt-sep">·</span> ');

// Valor de un token de estilos.css, para lo que no lee CSS (Chart.js, canvas).
const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const icon = (name, s = 18, sw = 2.2) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] || ""}</svg>`;

/* --------------------------- Volumen, PRs y "última vez" -------------------------- */

// Volumen = solo peso externo: peso×reps (normal), lastre×reps (corporal), 0 (tiempo).
// Unilateral: el peso es compartido, pero suma las reps de ambos lados.
/* ------------------------------------ Sprints ------------------------------------
   Tipo "sprint": cada fila es un sprint {distance (m), timeMs, surface, method, effort (% pedido)}.
   El tiempo es opcional (0 = sin medir; el sprint igual cuenta). Menos es
   mejor, y una marca solo se compara con la misma distancia, superficie y
   forma de medir (sprintKey). No suma kilos ni saltos: suma metros.
   Objetivo en la rutina: `sprints: [{sets, distance, effort}]`. */
const SURFACES = { pista: "Pista", tierra: "Tierra", cancha: "Cancha" };
const SPRINT_DROP = 0.03;   // caída que avisa, si se repite en dos sprints seguidos
const SPRINT_REST = 180;    // descanso inicial al agregar un sprint
const surfaceOf = (st) => SURFACES[st.surface] ? st.surface : "pista";
const sprintKey = (st) => `${num(st.distance)}|${surfaceOf(st)}|${st.method === "camara" ? "camara" : "manual"}`;
const sprintTimed = (st) => num(st.timeMs) > 0 && num(st.distance) > 0;
const fmtSprintSecs = (ms) => (num(ms) / 1000).toFixed(2).replace(".", ","); // 3120 → "3,12"
// Clases del bloque: el tinte propio separa la pista de lo que se hace en el gimnasio.
const sprintCls = (t) => t === "sprint" ? "vt-sprint" : "";
const fmtSprint = (st) => `${fmtNum(num(st.distance))} m${sprintTimed(st) ? ` en ${fmtSprintSecs(st.timeMs)} s` : ""}`;
const sprintBlocks = (it) => (Array.isArray(it?.sprints) ? it.sprints : []).filter((b) => b && typeof b === "object");
const fmtSprintBlocks = (list) => list.map((b) => `${Math.max(1, Math.round(num(b.sets)))} × ${fmtNum(num(b.distance))} m${num(b.effort) > 0 ? ` al ${num(b.effort)} %` : ""}`).join(", ");
// Se teclean solo dígitos y los dos últimos son centésimas: 312 → "3,12".
function reformatSecsInputLive(el) {
  const d = el.value.replace(/\D/g, "").replace(/^0+/, "").slice(-5);
  el.value = d ? `${+d.slice(0, -2) || 0},${d.slice(-2).padStart(2, "0")}` : "";
  el.setSelectionRange(el.value.length, el.value.length);
  return num(d) * 10;
}
// {n, m}: cuántos sprints y cuántos metros hay en una sesión guardada.
function sessionSprints(s, map = histMap()) {
  const out = { n: 0, m: 0 };
  for (const e of exItems(s.exercises)) if (map[e.exerciseId]?.type === "sprint")
    for (const st of e.sets) if (st.done !== false) { out.n++; out.m += num(st.distance); }
  return out;
}
const sprintsLineHTML = ({ n, m }) => n > 0 ? `<p class="vt-jumps-line"><b>${n}</b> sprint${n !== 1 ? "s" : ""}, <b>${fmtNum(m)}</b> m</p>` : "";
// Cuánto más lento fue cada sprint que el mejor de HOY hasta ese momento, a la
// misma distancia (null = sin comparación). `cut`: dos seguidos sobre SPRINT_DROP.
function sprintDrops(sets) {
  const best = {}, run = {};
  let cut = false;
  const drops = sets.map((st) => {
    if (!st.done || getSetType(st) || !sprintTimed(st)) return null;
    const k = sprintKey(st), t = num(st.timeMs), prev = best[k];
    best[k] = Math.min(prev ?? t, t);
    const d = prev ? t / prev - 1 : null;
    run[k] = d !== null && d > SPRINT_DROP ? (run[k] || 0) + 1 : 0;
    cut = run[k] >= 2;
    return d;
  });
  return { drops, cut };
}

/* ------------------------------ Semanas de una rutina ------------------------------
   Una rutina puede tener semanas (un ciclo): `weeks: [{exercises, deload}]` y
   `week` (la elegida, desde 0). `routine.exercises` es SIEMPRE la semana
   elegida, y su lugar en `weeks` queda en null: así todo lo demás de la app (y
   una versión anterior) sigue leyendo routine.exercises sin saber de semanas.
   La semana solo cambia cuando la persona la elige. */
const hasWeeks = (r) => Array.isArray(r?.weeks) && r.weeks.length > 0;
function setRoutineWeek(r, n) {
  if (!hasWeeks(r)) return;
  n = Math.min(r.weeks.length - 1, Math.max(0, n));
  if (n === r.week) return;
  r.weeks[r.week].exercises = r.exercises;
  r.exercises = r.weeks[n].exercises || [];
  r.weeks[n].exercises = null;
  r.week = n;
}
// Todas las listas de ejercicios de una rutina (la elegida y las otras semanas).
const routineLists = (r) => [r.exercises, ...(r.weeks || []).map((w) => w?.exercises).filter(Array.isArray)];
const routineItems = (r) => routineLists(r).flat();
const mapRoutineLists = (r, fn) => ({ ...r, exercises: fn(r.exercises), ...(hasWeeks(r) ? { weeks: r.weeks.map((w) => ({ ...w, exercises: Array.isArray(w.exercises) ? fn(w.exercises) : null })) } : {}) });
// Repara lo que venga de un archivo: índice válido y una sola semana en null.
function cleanWeeks(r) {
  if (r.weeks === undefined) { delete r.week; return r; }
  const w = Array.isArray(r.weeks) ? r.weeks.filter((x) => x && typeof x === "object") : [];
  if (!w.length) { delete r.weeks; delete r.week; return r; }
  r.week = Math.min(w.length - 1, Math.max(0, Math.round(num(r.week))));
  r.weeks = w.map((x, i) => ({ exercises: i === r.week ? null : Array.isArray(x.exercises) ? x.exercises : [], ...(x.deload ? { deload: true } : {}) }));
  return r;
}
// Dónde va un grupo de rutinas (desde 0): la que tiene menos semanas espera en
// su última. null = van en semanas distintas.
function weekPos(list) {
  const p = Math.max(...list.map((r) => r.week));
  return list.every((r) => r.week === Math.min(p, r.weeks.length - 1)) ? p : null;
}
// La rutina vista en la semana `week` (desde 1, como la guarda la sesión), aunque después se haya elegido otra.
const routineAtWeek = (r, week) => hasWeeks(r) && Array.isArray(r.weeks[num(week) - 1]?.exercises) ? r.weeks[num(week) - 1] : r;
// "‹ Semana 2 de 9 ›": en la carpeta mueve juntas todas sus rutinas con semanas.
function weekStepperHTML(list, attrs) {
  const max = Math.max(...list.map((r) => r.weeks.length)), cur = weekPos(list);
  const same = cur !== null, deload = same && list.some((r) => r.weeks[cur]?.deload);
  return `<div class="vt-week-row">
    <button class="vt-btn-ghost vt-turn-l" data-a="week-step" data-d="-1" ${attrs} aria-label="Semana anterior" ${same && cur === 0 ? "disabled" : ""}>${icon("chevDown", 20)}</button>
    <span>${same ? `<b>Semana ${cur + 1}</b> de ${max}${deload ? ", descarga" : ""}` : "Semanas distintas"}</span>
    <button class="vt-btn-ghost vt-turn-r" data-a="week-step" data-d="1" ${attrs} aria-label="Semana siguiente" ${same && cur >= max - 1 ? "disabled" : ""}>${icon("chevDown", 20)}</button>
  </div>`;
}

const setVol = (type, s, unilateral) => {
  if (noLoad(type)) return 0;
  if (unilateral) return num(s.weight) * (repsL(s) + repsR(s));
  return num(s.weight) * num(s.reps);
};

// Volumen de un circuito: solo pasos de repeticiones con peso, reps × peso ×
// vueltas hechas (× 2 si es cada lado). Con tiempo, 0 (igual que un ejercicio de tiempo).
const circuitVolume = (c) => c.steps.reduce((a, st) => st.mode === "reps" && num(st.weight) > 0
  ? a + num(st.reps) * num(st.weight) * num(c.log?.roundsDone) * (st.eachSide ? 2 : 1) : a, 0);
const sessionVolume = (session, onlyDone) =>
  session.exercises.filter(isCircuit).reduce((a, c) => a + circuitVolume(c), 0) +
  exItems(session.exercises).reduce((acc, e) => {
    const t = exType(e.exerciseId);
    const uni = exUnilateral(e.exerciseId);
    return acc + e.sets.reduce((a, st) => {
      if (onlyDone && !st.done) return a;
      return a + setVol(t, st, uni);
    }, 0);
  }, 0);

// Máximos históricos (solo sesiones guardadas) para detectar PRs. En
// unilateral, "reps" usa el lado más débil de cada serie — el logro real es
// lo que se logró del lado que menos dio, no el más fuerte.
function priorStats(exId) {
  const uni = exUnilateral(exId);
  let maxW = 0, maxR = 0, maxS = 0, anyLastre = false;
  const best = {}; // sprint: menor tiempo por distancia, superficie y método
  for (const s of sessions)
    for (const e of s.exercises)
      if (e.exerciseId === exId)
        for (const st of e.sets) {
          if (getSetType(st)) continue; // C/D/F quedan fuera de los máximos históricos
          if (sprintTimed(st)) best[sprintKey(st)] = Math.min(best[sprintKey(st)] ?? Infinity, num(st.timeMs));
          maxW = Math.max(maxW, num(st.weight));
          maxR = Math.max(maxR, uni ? Math.min(repsL(st), repsR(st)) : num(st.reps));
          maxS = Math.max(maxS, num(st.seconds));
          if (num(st.weight) > 0) anyLastre = true;
        }
  return { maxW, maxR, maxS, anyLastre, best };
}

// PR según tipo: peso máx / lastre máx (o reps máx si nunca hubo lastre) / tiempo máx.
// En bodyweight sin lastre, unilateral compara con el lado más débil.
// Calentamiento/drop set/fallida no cuentan para PR (mismo criterio para los 3).
function isPR(type, st, prior, unilateral) {
  if (!st.done || getSetType(st)) return false;
  if (type === "sprint") return sprintTimed(st) && num(st.timeMs) < (prior.best?.[sprintKey(st)] ?? Infinity);
  if (type === "time") return num(st.seconds) > 0 && num(st.seconds) > prior.maxS;
  if (type === "bodyweight") {
    if (num(st.weight) > 0) return num(st.weight) > prior.maxW;
    const r = unilateral ? Math.min(repsL(st), repsR(st)) : num(st.reps);
    return !prior.anyLastre && r > 0 && r > prior.maxR;
  }
  return num(st.weight) > 0 && num(st.weight) > prior.maxW;
}

// PR por serie DENTRO de una sesión: una serie es PR solo si supera
// estrictamente el máximo del historial (prior) Y el de las series anteriores
// de esta misma sesión — un empate no es PR. Sin esto, 3 series iguales que
// superan el historial contaban como 3 PRs. Devuelve un booleano por serie,
// en el mismo orden; mismo máximo incremental que computeAllPRs.
function prFlags(type, sets, prior, unilateral) {
  const run = { ...prior, best: { ...prior.best } };
  return sets.map((st) => {
    if (!st.done || getSetType(st)) return false;
    const hit = isPR(type, st, run, unilateral);
    if (type === "sprint" && sprintTimed(st)) run.best[sprintKey(st)] = Math.min(run.best[sprintKey(st)] ?? Infinity, num(st.timeMs));
    run.maxW = Math.max(run.maxW, num(st.weight));
    run.maxR = Math.max(run.maxR, unilateral ? Math.min(repsL(st), repsR(st)) : num(st.reps));
    run.maxS = Math.max(run.maxS, num(st.seconds));
    if (num(st.weight) > 0) run.anyLastre = true;
    return hit;
  });
}

/* ------------------------ Saltos en gimnasio y carga de sesión ------------------------ */

// ¿Las reps de este ejercicio cuentan como saltos? Campo opcional del
// catálogo (`countsJumps`); si no está definido, cuentan los del grupo
// "Pliometría" y nada más. Los de tipo tiempo nunca cuentan.
const countsJumps = (ex) => !!ex && !noLoad(ex.type) && (ex.countsJumps ?? ex.group === "Pliometría");

// Saltos de una sesión guardada: suma de las reps de TODAS sus series (las
// guardadas son las completadas, calentamiento incluido) en los ejercicios
// que cuentan; en unilateral, izquierda + derecha. OJO: esto mide solo lo
// registrado en sesiones de pesas — los saltos en cancha no se miden.
function sessionJumps(session, map = histMap()) {
  return session.exercises.reduce((acc, e) => {
    // Circuito: pasos de repeticiones con un ejercicio que cuenta como saltos,
    // reps × vueltas hechas (× 2 si es cada lado). Los de tiempo no suman.
    if (isCircuit(e)) return acc + e.steps.reduce((a, st) => st.mode === "reps" && countsJumps(map[st.exerciseId])
      ? a + num(st.reps) * num(e.log?.roundsDone) * (st.eachSide ? 2 : 1) : a, 0);
    const ex = map[e.exerciseId];
    if (!countsJumps(ex)) return acc;
    return acc + e.sets.reduce((a, st) => a + (ex.unilateral ? repsL(st) + repsR(st) : num(st.reps)), 0);
  }, 0);
}

// Carga de una sesión = RPE de sesión (1–10, `session.rpe`, opcional) ×
// minutos de duración, en "UA" (unidades arbitrarias). null si no tiene RPE.
const sessionMinutes = (session) => Math.max(1, Math.round(num(session.durationSec) / 60));
const sessionLoad = (session) => session.rpe ? session.rpe * sessionMinutes(session) : null;

// Línea "48 saltos en gimnasio" (resumen de sesión y detalle de sesión).
const jumpsLineHTML = (n) => n > 0 ? `<p class="vt-jumps-line"><b>${fmtNum(n)}</b> salto${n !== 1 ? "s" : ""} en gimnasio</p>` : "";

// Fila de 10 botones (1–10) para el RPE de la sesión. Tocar el elegido lo quita.
function rpeButtonsHTML(sessionId, current) {
  return `<div class="vt-rpe-scale">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) =>
    `<button class="${current === n ? "is-active" : ""}" data-a="session-rpe" data-id="${esc(sessionId)}" data-value="${n}" aria-label="RPE ${n}" aria-pressed="${current === n}">${n}</button>`).join("")}</div>`;
}

// 1RM estimado (Epley), redondeado al disco de 2,5 kg más cercano. Solo es
// confiable entre 1 y 12 reps con peso — fuera de eso devuelve 0.
const epley1RM = (w, r) => (w > 0 && r >= 1 && r <= 12) ? Math.round(w * (1 + r / 30) / 2.5) * 2.5 : 0;

// Mejor estimación de 1RM en todo el historial de un ejercicio, con la serie
// de la que sale: {est, weight, reps} o null. Mismo criterio que los PRs
// (C/D/F no cuentan; en unilateral, las reps del lado más débil).
function bestEpley(exId) {
  const uni = exUnilateral(exId);
  let best = null;
  for (const s of sessions)
    for (const e of s.exercises)
      if (e.exerciseId === exId)
        for (const st of e.sets) {
          if (getSetType(st)) continue;
          const w = num(st.weight), r = uni ? Math.min(repsL(st), repsR(st)) : num(st.reps);
          const est = epley1RM(w, r);
          if (est > 0 && (!best || est > best.est)) best = { est, weight: w, reps: r };
        }
  return best;
}

// Superseries: por índice devuelve null (suelto) o {letter, pos, isLast}.
// Un grupo parte donde linkPrev es false y se extiende mientras el siguiente tenga linkPrev.
// Solo los grupos de 2+ ejercicios llevan etiqueta (A1, A2..., B1...).
function computeSupersetLabels(items) {
  const labels = new Array(items.length).fill(null);
  let letterIdx = 0, i = 0;
  while (i < items.length) {
    let j = i;
    while (j + 1 < items.length && items[j + 1].linkPrev && !isCircuit(items[j + 1]) && !isCircuit(items[j])) j++;
    if (j > i) {
      const letter = String.fromCharCode(65 + letterIdx++);
      for (let k = i; k <= j; k++) labels[k] = { letter, pos: k - i + 1, isLast: k === j };
    }
    i = j + 1;
  }
  return labels;
}

// Superseries después de un cambio. `before` (supersetGroups, sacado ANTES del
// cambio) dice a qué grupo pertenecía cada ítem: los que siguen juntos siguen
// unidos, aunque se haya ido el del medio o hayan cambiado de orden; nadie se
// une a un ejercicio de otro grupo. Sin `before`, solo suelta al primero de la
// lista y al que va después de un circuito. Se llama tras eliminar (en
// Organizar, del catálogo o un circuito), tras soltar un arrastre, al guardar
// Organizar y al finalizar la sesión.
function normalizeLinks(list, before = null) {
  list.forEach((it, i) => {
    const prev = list[i - 1];
    if (!prev || isCircuit(it) || isCircuit(prev)) { if (it.linkPrev) it.linkPrev = false; return; }
    if (!before || !before.has(it)) return;
    const together = before.get(it) === before.get(prev);
    if (!!it.linkPrev !== together) it.linkPrev = together;
  });
  return list;
}
function supersetGroups(list) {
  let g = 0;
  return new Map(list.map((it, i) => {
    if (!i || !it.linkPrev || isCircuit(it) || isCircuit(list[i - 1])) g++;
    return [it, g];
  }));
}
// Identidad de un ítem de la lista: el ejercicio, o el id del circuito.
const itemKey = (x) => isCircuit(x) ? x.id : x.exerciseId;
const removedEntry = (x) => isCircuit(x) ? { id: x.id, name: x.name, circuit: true } : { id: x.exerciseId, name: exName(x.exerciseId) };
// Tras sacar el ítem `idx` de la lista visible: corre los índices que viven en
// `ui` (colapsados, notas abiertas, cronómetro de serie) o los del editor.
function shiftAfterRemoval(idx, ctx) {
  const shift = (set) => new Set([...set].filter((i) => i !== idx).map((i) => i > idx ? i - 1 : i));
  if (ctx === "editor") { ui.editorOpenNotes = shift(ui.editorOpenNotes); return; }
  ui.collapsedExercises = shift(ui.collapsedExercises);
  ui.openExNotes = shift(ui.openExNotes);
  if (runningTimer) {
    if (runningTimer.exIdx === idx) runningTimer = null;
    else if (runningTimer.exIdx > idx) runningTimer.exIdx--;
  }
}

// Color de acento del bloque de un ejercicio: morado de superserie si
// pertenece a un grupo (todo el bloque, no solo la etiqueta A1/A2), si no
// el color de su grupo muscular — igual dentro y fuera del modo Organizar.
const blockAccentColor = (ex, lbl) => lbl && ex?.type !== "sprint" ? "var(--superset)" : (exGroupColor(ex) || "var(--line)");

/* ------------------------------------ Circuitos ------------------------------------
   Un circuito es un ítem más de routine.exercises / session.exercises
   (kind: "circuit"): pasos de tiempo o de repeticiones, repetidos N vueltas
   (modelo Garmin / Apple Watch, un solo nivel de repetición). TODO recorrido
   de `exercises` que supone exerciseId o sets lo salta (exItems) o lo trata
   aparte. En una sesión el circuito lleva además `log`. */
const isCircuit = (x) => x?.kind === "circuit";
const exItems = (list) => (list || []).filter((x) => !isCircuit(x));
// Ids del catálogo que usa una lista: ejercicios sueltos y pasos de circuitos.
const itemExerciseIds = (list) => (list || []).flatMap((x) => isCircuit(x) ? x.steps.map((st) => st.exerciseId).filter(Boolean) : [x.exerciseId]);
const itemName = (x, map = exMap()) => isCircuit(x) ? x.name : map[x.exerciseId]?.name || "Ejercicio";
const stepName = (st, map = exMap()) => (st.exerciseId && map[st.exerciseId]?.name) || st.label || "Paso";
const isRestStep = (st) => !st.exerciseId && st.label === "Descanso";
const fmtSecs = (sec) => sec >= 60 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}` : `${sec} s`;
// Tiempo real de un circuito: "6:55" (minutos sin cero adelante).
const fmtMinSec = (sec) => { sec = Math.max(0, Math.round(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; };
const fmtStepValue = (st) => st.mode === "reps" ? `${num(st.reps)} reps` : fmtSecs(num(st.seconds));
// Descanso en palabras: "45 s", "1 min", "1:30 min".
const restWords = (sec) => sec < 60 ? `${sec} s` : sec % 60 ? `${fmtSecs(sec)} min` : `${sec / 60} min`;
const CIRCUIT_LOG0 = () => ({ roundsDone: 0, elapsedSec: 0, completed: false, startedAt: null });

// "Circuito", "Circuito 2"…: el primero que no choque con un guardado.
function freeCircuitName(base = "Circuito") {
  const used = new Set(circuits.map((c) => normalizeName(c.name)));
  if (!used.has(normalizeName(base))) return base;
  for (let n = 2; ; n++) if (!used.has(normalizeName(`${base} ${n}`))) return `${base.slice(0, 55)} ${n}`;
}
// ¿Está este circuito entre los guardados? "saved" (igual), "changed" (viene de
// uno, pero acá se cambió) o "none".
const circuitConf = (c) => JSON.stringify([c.name.trim(), c.rounds, c.restBetweenRounds, c.restBetweenSteps,
  c.steps.map((s) => [s.exerciseId || "", s.exerciseId ? "" : s.label, s.mode, s.mode === "reps" ? s.reps : s.seconds, !!s.eachSide, num(s.weight)])]);
function circuitSavedState(c) {
  if (circuits.some((x) => circuitConf(x) === circuitConf(c))) return "saved";
  return circuits.some((x) => x.id === c.templateId) ? "changed" : "none";
}
// Botón que ofrece guardarlo, bajo el circuito en la sesión y al terminarlo.
function circuitSaveBtnHTML(c, idx) {
  const st = circuitSavedState(c);
  if (st === "saved" || ui.activeSession?.practice) return "";
  return `<button class="vt-text-btn vt-cir-save" data-a="circuit-save-template" data-id="${idx}">${icon("download", 16)} ${st === "changed" ? "Actualizar el circuito guardado" : "Guardar en mis circuitos"}</button>`;
}

function newCircuit(name = freeCircuitName()) {
  return { kind: "circuit", id: uid("cir"), name, rounds: 2, restBetweenRounds: 60, restBetweenSteps: 0, steps: [] };
}
function newStep(over = {}) {
  return { id: uid("stp"), exerciseId: null, label: "", mode: "time", seconds: 30, reps: null, eachSide: false, weight: 0, ...over };
}
// Copia con ids nuevos (agregar un guardado, duplicar): editarla no toca el original.
function copyCircuit(c) {
  const { log, ...rest } = deepClone(c);
  return { ...rest, id: uid("cir"), steps: rest.steps.map((st) => ({ ...st, id: uid("stp") })) };
}
// En una sesión: misma configuración, con su registro en cero.
const sessionCircuit = (c) => ({ ...deepClone(c), log: CIRCUIT_LOG0() });

// Duración estimada en segundos: tiempos + 3 s por repetición (× 2 si es cada
// lado), más el descanso entre pasos y entre vueltas.
// ¿Va el descanso entre pasos entre el paso i y el siguiente? No al lado de un paso "Descanso".
const restAfterStep = (c, i) => num(c.restBetweenSteps) > 0 && i < c.steps.length - 1 && !isRestStep(c.steps[i]) && !isRestStep(c.steps[i + 1]);
function circuitSeconds(c) {
  const stepSec = (st) => (st.mode === "reps" ? num(st.reps) * 3 : num(st.seconds)) * (st.eachSide ? 2 : 1);
  const perRound = c.steps.reduce((a, st, i) => a + stepSec(st) + (restAfterStep(c, i) ? num(c.restBetweenSteps) : 0), 0);
  return perRound * c.rounds + Math.max(0, c.rounds - 1) * num(c.restBetweenRounds);
}
// Una frase, no una cadena con "·": "2 vueltas, 1 min de descanso entre vueltas. Unos 7 min."
function circuitSummary(c) {
  const rests = [];
  if (num(c.restBetweenRounds) > 0 && c.rounds > 1) rests.push(`${restWords(num(c.restBetweenRounds))} de descanso entre vueltas`);
  if (num(c.restBetweenSteps) > 0) rests.push(`${restWords(num(c.restBetweenSteps))} entre pasos`);
  const sec = circuitSeconds(c);
  return `${c.rounds} vuelta${c.rounds !== 1 ? "s" : ""}${rests.length ? `, ${rests.join(" y ")}` : ""}. ${sec < 120 ? "Menos de 2 min." : `Unos ${Math.round(sec / 60)} min.`}`;
}

// Filas de pasos: nombre a la izquierda, valor a la derecha y "cada lado" debajo.
const circuitStepRowsHTML = (c) => c.steps.map((st) => `<div class="vt-cir-step ${isRestStep(st) ? "is-rest" : ""}">
    <span class="vt-cir-step-name">${esc(stepName(st))}</span>
    <span class="vt-cir-step-val">${fmtStepValue(st)}${st.eachSide ? "<small>cada lado</small>" : ""}</span>
  </div>`).join("");

// ¿Dónde vive la lista que se está mostrando? El editor tapa a la sesión.
const itemsCtx = () => ui.editingRoutine ? "editor" : "live";
const itemsList = (ctx = itemsCtx()) => ctx === "editor" ? ui.editingRoutine?.exercises : ui.activeSession?.exercises;

// Bloque del circuito en la sesión en vivo y en el editor: fondo tintado y
// acento azul (única excepción a "sin tinte de fondo en bloques").
function circuitBlockHTML(c, idx, ctx) {
  const live = ctx === "live";
  const log = c.log || CIRCUIT_LOG0();
  const doneLine = `${log.roundsDone} de ${c.rounds} vueltas en ${fmtMinSec(log.elapsedSec)}`;
  if (live && ui.collapsedExercises.has(idx)) {
    return `<div class="vt-block vt-circuit ${isAnim("collapse", idx) ? "anim-collapse" : ""}" data-block-idx="${idx}" data-ex-block="${idx}">
      <button type="button" class="vt-collapsed-row" data-a="ex-toggle-collapse" data-ex="${idx}">
        <span class="vt-collapsed-name">${esc(c.name)}</span>
        <span class="vt-cir-done-meta vt-num">${doneLine}</span>
        ${log.completed ? `<span class="vt-collapsed-check">${icon("check", 12)}</span>` : ""}
        ${icon("chevDown", 16)}
      </button>
    </div>`;
  }
  const inProgress = live && !log.completed && (num(log.pos) > 0 || log.roundsDone > 0);
  return `<div class="vt-block vt-circuit" data-block-idx="${idx}" data-ex-block="${idx}">
    <div class="vt-block-body">
      <div class="vt-cir-head">
        <div class="vt-cir-title">
          <p class="vt-cir-eyebrow">Circuito</p>
          <h2 class="vt-cir-name">${esc(c.name)}</h2>
        </div>
        ${live && log.completed ? `<button class="vt-btn-ghost" data-a="ex-toggle-collapse" data-ex="${idx}" aria-label="Colapsar circuito">${icon("chevUp", 16)}</button>` : ""}
        <button class="vt-more-btn" data-a="sheet-open" data-kind="circuit" data-id="${esc(idx)}" aria-label="Opciones del circuito">${icon("more", 18)}</button>
      </div>
      <p class="vt-cir-meta">${live && log.completed ? `Completado: ${doneLine}` : esc(circuitSummary(c))}</p>
      <div class="vt-cir-steps" ${live ? "" : `data-a="circuit-edit" data-id="${esc(idx)}" role="button" tabindex="0" aria-label="Editar ${esc(c.name)}"`}>
        ${circuitStepRowsHTML(c) || `<p class="vt-cir-empty">Sin pasos todavía</p>`}
      </div>
      ${live && !log.completed ? `<button class="vt-cir-cta" data-a="circuit-play" data-id="${esc(idx)}" ${c.steps.length ? "" : "disabled"}>${icon("playFill", 16)} ${inProgress ? "Continuar circuito" : "Iniciar circuito"}</button>` : ""}
      ${live && c.steps.length ? circuitSaveBtnHTML(c, idx) : ""}
    </div>
  </div>`;
}

// Editor del circuito (hoja alta): elegir cómo empezar, el circuito, un paso
// o el atajo "Intervalos". Trabaja sobre un borrador; "Listo" lo guarda.
function circuitSheetHTML() {
  const cs = ui.circuitSheet;
  const head = (title, right) => `<div class="vt-modal-head"><h2 class="vt-modal-title">${title}</h2>${right}</div>`;
  const secs = (dataI, value, label, max) => `<label class="vt-cir-field"><span>${label}</span>
      <span class="vt-rest-field vt-cir-secs"><input type="number" inputmode="numeric" class="vt-input vt-num" min="0" max="${max}" step="5"
        value="${num(value)}" data-i="${dataI}" autocomplete="off"><span aria-hidden="true">s</span></span></label>`;
  let body;
  if (cs.view === "choose") {
    const row = (a, label, sub, extra = "") => `<button class="vt-modal-row" data-a="${a}" ${extra}><span class="vt-modal-row-text">${label}<small>${sub}</small></span></button>`;
    body = head(cs.ctx === "library" ? "Nuevo circuito" : "Agregar circuito", `<button class="vt-btn-ghost" data-a="cir-close" aria-label="Cerrar">${icon("x", 18)}</button>`)
      + `<div class="vt-modal-body">
        ${row("cir-empty", "Circuito vacío", "Arma los pasos uno por uno")}
        ${row("cir-intervals", "Intervalos", "Trabajo y descanso que se repiten, como 40/20 × 8")}
        ${cs.ctx !== "library" && circuits.length ? `<p class="vt-section-eyebrow vt-cir-saved-head">Guardados</p>` + circuits.map((c) =>
          row("cir-use-saved", esc(c.name), esc(circuitSummary(c)), `data-id="${esc(c.id)}"`)).join("") : ""}
      </div>`;
  } else if (cs.view === "intervals") {
    const iv = cs.iv;
    body = head("Intervalos", `<button class="vt-btn-ghost" data-a="cir-close" aria-label="Cerrar">${icon("x", 18)}</button>`)
      + `<div class="vt-modal-body vt-cir-body">
        ${secs("iv-work", iv.work, "Trabajo", 3600)}
        ${secs("iv-rest", iv.rest, "Descanso", 600)}
        <div class="vt-cir-field"><span>Vueltas</span>${stepperHTML("iv-rounds", iv.rounds)}</div>
        <div class="vt-cir-field"><span>Ejercicio (opcional)</span>
          <button class="vt-text-btn vt-howto-link" data-a="cir-step-pick">${iv.exerciseId ? esc(exName(iv.exerciseId)) : "Elegir del catálogo"}</button></div>
        <button class="vt-btn-primary vt-full vt-cir-create" data-a="iv-create">Crear circuito</button>
      </div>`;
  } else if (cs.view === "step") {
    const st = cs.draft.steps[cs.stepIdx];
    const time = st.mode !== "reps";
    body = head("Paso", `<button class="vt-text-btn vt-cir-listo" data-a="cir-step-back">Listo</button>`)
      + `<div class="vt-modal-body vt-cir-body">
        <div class="vt-cir-field"><span>Ejercicio</span>
          <button class="vt-text-btn vt-howto-link" data-a="cir-step-pick">${st.exerciseId ? esc(exName(st.exerciseId)) : "Elegir del catálogo"}</button></div>
        <label class="vt-cir-field vt-cir-field-col"><span>Nombre libre</span>
          <input type="text" class="vt-input" data-i="step-label" maxlength="60" value="${st.exerciseId ? "" : esc(st.label)}" placeholder="Ej: Plancha, brazo arriba" autocomplete="off"></label>
        <div class="vt-seg vt-cir-seg" role="group" aria-label="Tipo de paso">
          <button class="${time ? "is-active" : ""}" data-a="cir-step-mode" data-mode="time" aria-pressed="${time}">Tiempo</button>
          <button class="${time ? "" : "is-active"}" data-a="cir-step-mode" data-mode="reps" aria-pressed="${!time}">Repeticiones</button>
        </div>
        ${time ? secs("step-seconds", st.seconds, "Tiempo", 3600)
          : `<label class="vt-cir-field"><span>Repeticiones</span><input type="number" inputmode="numeric" class="vt-input vt-num vt-cir-num" min="1" max="500" value="${num(st.reps)}" data-i="step-reps" autocomplete="off"></label>`}
        <label class="vt-cir-field"><span>Cada lado</span><input type="checkbox" class="vt-switch" data-c="step-side" ${st.eachSide ? "checked" : ""} autocomplete="off"></label>
        <label class="vt-cir-field"><span>Peso (opcional)</span>
          <span class="vt-rest-field vt-cir-secs"><input type="number" inputmode="decimal" class="vt-input vt-num" min="0" step="0.5" value="${num(st.weight) || ""}" placeholder="—" data-i="step-weight" autocomplete="off"><span aria-hidden="true">kg</span></span></label>
        <button class="vt-text-btn vt-howto-link vt-howto-danger" data-a="cir-step-del">Eliminar paso</button>
      </div>`;
  } else {
    const c = cs.draft;
    body = head("Circuito", `<button class="vt-text-btn vt-cir-listo" data-a="cir-done">Listo</button>`)
      + `<div class="vt-modal-body vt-cir-body">
        <label class="vt-cir-field vt-cir-field-col"><span>Nombre</span>
          <input type="text" class="vt-input" data-i="cir-name" maxlength="60" value="${esc(c.name)}" autocomplete="off"></label>
        <div class="vt-cir-field"><span>Vueltas</span>${stepperHTML("cir-rounds", c.rounds)}</div>
        ${secs("cir-rest-rounds", c.restBetweenRounds, "Descanso entre vueltas", 600)}
        ${secs("cir-rest-steps", c.restBetweenSteps, "Descanso entre pasos", 120)}
        <div class="vt-cir-elist" id="circuit-steps">${c.steps.map((st, i) => `<div class="vt-cir-erow">
            <button class="vt-cir-erow-main" data-a="cir-step-open" data-step="${i}">
              <span class="vt-cir-step-name">${esc(stepName(st))}</span>
              <span class="vt-cir-erow-val vt-num">${fmtStepValue(st)}${st.eachSide ? ", cada lado" : ""}</span>
            </button>
            <button type="button" class="vt-drag-handle" aria-label="Reordenar ${esc(stepName(st))}">${icon("grip", 18)}</button>
          </div>`).join("")}</div>
        <div class="vt-cir-adds">
          <button class="vt-text-btn vt-howto-link" data-a="cir-step-add" ${c.steps.length >= 40 ? "disabled" : ""}>+ Agregar paso</button>
          <button class="vt-text-btn vt-howto-link" data-a="cir-rest-add" ${c.steps.length >= 40 ? "disabled" : ""}>+ Descanso</button>
        </div>
        ${cs.ctx === "library" ? "" : `<label class="vt-cir-field vt-cir-savetpl"><span>${circuits.some((x) => x.id === c.templateId) ? "Cambiar también el guardado" : "Guardar en mis circuitos"}</span>
          <input type="checkbox" class="vt-switch" data-c="cir-save-tpl" ${cs.saveTpl ? "checked" : ""} autocomplete="off"></label>`}
      </div>`;
  }
  return `<div class="vt-modal-backdrop" data-a="cir-backdrop">
      <div class="vt-modal vt-cir-sheet" data-stop="1" aria-label="Circuito">${body}</div>
    </div>`;
}
const stepperHTML = (a, value) => `<span class="vt-stepper">
    <button data-a="${a}" data-d="-1" aria-label="Menos">−</button><b class="vt-num">${value}</b><button data-a="${a}" data-d="1" aria-label="Más">+</button></span>`;

// Agrega un circuito nuevo donde corresponde: al borrador si Organizar está
// abierto, si no a la rutina del editor o a la sesión (con su log en cero).
function insertCircuit(ctx, c) {
  const item = ctx === "live" ? sessionCircuit(c) : c;
  if (ui.exerciseEditMode && ui.exerciseEditDraft) ui.exerciseEditDraft.push({ ...item, __ord: nextDraftOrd-- });
  else itemsList(ctx)?.push(item);
  return item;
}

// Guarda el borrador del circuito en la lista (rutina o sesión) y cierra la hoja.
function commitCircuitSheet() {
  const cs = ui.circuitSheet;
  const c = cs.draft;
  if (!c.steps.length) { askAlert("Agrega al menos un paso."); return false; }
  c.name = c.name.trim() || freeCircuitName();
  if (cs.ctx === "library") { // Ejercicios → Circuitos: se edita el guardado mismo
    const i = circuits.findIndex((x) => x.id === cs.tplId);
    if (circuits.some((x, j) => j !== i && normalizeName(x.name) === normalizeName(c.name))) { askAlert(`Ya hay un circuito guardado llamado "${c.name}".`); return false; }
    const { log, templateId, ...tpl } = c;
    if (i >= 0) circuits[i] = { ...tpl, id: cs.tplId }; else circuits.push({ ...tpl, id: uid("cirt") });
    persistCircuits();
    ui.circuitSheet = null;
    return true;
  }
  const list = itemsList(cs.ctx);
  if (!list) { ui.circuitSheet = null; return true; }
  let item;
  if (cs.idx == null) item = insertCircuit(cs.ctx, c);
  else {
    const old = list[cs.idx];
    item = c;
    if (cs.ctx === "live") {
      const log = { ...(old?.log || CIRCUIT_LOG0()) };
      const conf = (x) => JSON.stringify([x.steps, x.rounds, x.restBetweenRounds, x.restBetweenSteps]);
      if (old && conf(old) !== conf(c)) { // otra secuencia: el paso guardado y las vueltas saltadas ya no sirven
        log.roundsDone = Math.min(num(log.roundsDone), c.rounds);
        log.completed = log.roundsDone >= c.rounds && log.roundsDone > 0;
        delete log.pos; delete log.left; delete log.skipped;
      } // si solo cambió el nombre, el registro queda como estaba
      if (!log.completed) ui.collapsedExercises.delete(cs.idx);
      item = { ...c, log };
    }
    list[cs.idx] = item;
  }
  const saveTpl = cs.saveTpl;
  ui.circuitSheet = null;
  if (saveTpl) saveCircuitTemplate(item);
  return true;
}

// Plantilla para reusar: sin `log`, en la llave "circuits". Mismo nombre = pregunta.
function saveCircuitTemplate(c) {
  const { log, templateId, ...tpl } = deepClone(c);
  // Si vino de una plantilla que sigue existiendo, se actualiza esa (no se crea otra).
  const own = templateId ? circuits.findIndex((x) => x.id === templateId) : -1;
  const same = own >= 0 ? own : circuits.findIndex((x) => x.name.trim().toLowerCase() === tpl.name.trim().toLowerCase());
  const put = () => {
    const id = same >= 0 ? circuits[same].id : uid("cirt");
    if (same >= 0) circuits[same] = { ...tpl, id }; else circuits.push({ ...tpl, id });
    c.templateId = id; // el circuito queda unido a su plantilla
    persistCircuits();
    showPillToast("Circuito guardado en tus circuitos");
    render();
  };
  if (same >= 0 && own < 0) askConfirm(`Ya hay un circuito guardado llamado "${circuits[same].name}". ¿Reemplazarlo o guardar este con otro nombre?`, put, { label: "Reemplazar",
    cancelLabel: "Guardar aparte", onNo: () => { // nunca se pierde: queda con el primer nombre libre
      const id = uid("cirt");
      circuits.push({ ...tpl, id, name: freeCircuitName(tpl.name) });
      c.templateId = id;
      persistCircuits();
      showPillToast(`Guardado como "${circuits[circuits.length - 1].name}"`);
    } });
  else put();
}
// Copia de una plantilla para una rutina o sesión: ids nuevos y unida a su plantilla.
const circuitFromTemplate = (tpl) => ({ ...copyCircuit(tpl), templateId: tpl.id });

function savedCircuitsSheetHTML() {
  return `<div class="vt-modal-backdrop" data-a="saved-circuits-close">
      <div class="vt-modal" data-stop="1">
        <div class="vt-modal-head"><h2 class="vt-modal-title">Circuitos guardados</h2></div>
        <div class="vt-modal-body">${circuits.length ? circuits.map((c) => `<div class="vt-modal-row vt-modal-row-static">
            <span class="vt-modal-row-text">${esc(c.name)}<small>${esc(circuitSummary(c))}</small></span>
            <button class="vt-more-btn" data-a="sheet-open" data-kind="savedcircuit" data-id="${esc(c.id)}" aria-label="Opciones de ${esc(c.name)}">${icon("more", 18)}</button>
          </div>`).join("") : `<p class="vt-muted vt-cir-none">No hay circuitos guardados.</p>`}</div>
      </div>
    </div>`;
}

function renameCircuitHTML() {
  return `<div class="vt-modal-backdrop" data-a="rename-circuit-cancel">
      <div class="vt-modal" data-stop="1">
        <div class="vt-modal-head"><h2 class="vt-modal-title">Renombrar circuito</h2>
          <button class="vt-btn-ghost" data-a="rename-circuit-cancel" aria-label="Cerrar">${icon("x", 18)}</button></div>
        <div class="vt-modal-form"><label>Nombre
          <input type="text" class="vt-input" id="rename-circuit-name" maxlength="60" value="${esc(ui.renameCircuit.name)}" autocomplete="off"></label></div>
        <div class="vt-modal-actions"><button class="vt-btn-primary" data-a="rename-circuit-save">Guardar</button></div>
      </div>
    </div>`;
}

/* ------------------------------ Reproductor de circuitos ------------------------------
   Pantalla completa sobre la sesión. Los pasos de TIEMPO avanzan solos; los de
   REPETICIONES esperan "Listo". El reloj se calcula siempre con Date.now()
   contra el inicio del paso (nunca contando ticks): si el teléfono bloquea la
   pantalla, al volver se avanza lo que corresponda. Estado en
   ui.activeSession.player = {idx, pos, stepStart, paused, pausedLeft,
   runMs, runSince, done} — viaja en active-session; al recargar vuelve en pausa.
   runMs + (ahora − runSince) es el tiempo real corriendo: sin pausas ni app cerrada. */
const PREP_SECONDS = 5;

// Secuencia expandida: "Prepárate", cada lado como dos pasos, descanso entre
// pasos (no tras el último de la vuelta) y entre vueltas (no tras la última).
function circuitSequence(c) {
  const seq = [{ kind: "prep", name: "Prepárate", mode: "time", seconds: PREP_SECONDS }];
  for (let r = 1; r <= c.rounds; r++) {
    c.steps.forEach((st, i) => {
      const base = { kind: isRestStep(st) ? "rest" : "step", name: stepName(st), mode: st.mode === "reps" ? "reps" : "time",
        seconds: Math.max(1, num(st.seconds)), reps: num(st.reps), round: r };
      if (st.eachSide) seq.push({ ...base, side: "derecho" }, { ...base, side: "izquierdo" });
      else seq.push(base);
      if (restAfterStep(c, i))
        seq.push({ kind: "rest", name: "Descanso", mode: "time", seconds: num(c.restBetweenSteps), round: r });
    });
    seq[seq.length - 1].endsRound = true; // la vuelta cuenta como hecha al terminar este paso
    if (r < c.rounds && num(c.restBetweenRounds) > 0)
      seq.push({ kind: "rest", name: "Descanso", mode: "time", seconds: num(c.restBetweenRounds), round: r });
  }
  return seq;
}
// Vueltas terminadas antes de `pos`. Una vuelta con un paso de ejercicio
// saltado ("Saltar") NO cuenta (decisión de Martín, 2026-12-16); saltar un
// descanso o el "Prepárate" no la anula.
const roundsBefore = (seq, pos, skipped = []) => seq.slice(0, pos).filter((x) => x.endsRound && !skipped.includes(x.round)).length;
const runTotal = (p, now = Date.now()) => num(p.runMs) + (p.runSince ? now - p.runSince : 0);
const playerCircuit = () => { const p = ui.activeSession?.player; return p ? ui.activeSession.exercises[p.idx] : null; };
// Milisegundos que le quedan al paso de tiempo actual.
function playerLeftMs(p, step) {
  if (step.mode !== "time") return null;
  return p.paused ? p.pausedLeft : step.seconds * 1000 - (Date.now() - p.stepStart);
}

function openPlayer(idx) {
  const c = ui.activeSession.exercises[idx];
  if (!isCircuit(c) || !c.steps.length) return;
  c.log ||= CIRCUIT_LOG0();
  c.log.startedAt ||= new Date().toISOString();
  const seq = circuitSequence(c);
  // Sin `pos` (se editó el circuito) pero con vueltas hechas: sigue en la vuelta siguiente.
  const nextRound = c.log.roundsDone > 0 ? seq.findIndex((x) => x.kind !== "prep" && x.round === c.log.roundsDone + 1) : 0;
  const pos = Math.min(c.log.pos != null ? num(c.log.pos) : Math.max(0, nextRound), seq.length - 1);
  const step = seq[pos];
  // Continuar: el paso donde quedó, con el tiempo que le quedaba.
  const left = num(c.log.left) > 0 && step.mode === "time" ? Math.min(c.log.left, step.seconds * 1000) : step.seconds * 1000;
  // runMs + (ahora − runSince) = tiempo real corriendo en esta apertura (sin pausas ni app cerrada).
  ui.activeSession.player = { idx, pos, stepStart: Date.now() - (step.seconds * 1000 - left), paused: false, pausedLeft: null, runMs: 0, runSince: Date.now(), done: false,
    skipped: [...(c.log.skipped || [])] }; // vueltas con un paso saltado (no cuentan)
  stopRest();
  stepStarted(step, true);
  render();
}

// Al empezar un paso: tono (más grave en descansos), vibración y vueltas hechas.
function stepStarted(step, first) {
  const c = playerCircuit(), p = ui.activeSession.player;
  c.log.roundsDone = roundsBefore(circuitSequence(c), p.pos, p.skipped || []);
  if (!first || step.kind !== "prep") blip(step.kind === "rest" ? 520 : 880, 0.18);
  if (settings.vibrate) navigator.vibrate?.(30);
  playerBeepSecond = null;
  // Para recargar justo después del cambio: el tiempo real del paso NUEVO.
  p.leftSnapshot = playerLeftMs(p, step); p.savedAt = Date.now();
  announce(`${step.kind === "prep" ? "Prepárate" : step.kind === "rest" ? "Descanso" : step.name}${step.side ? `, lado ${step.side}` : ""}`);
  persistActiveSession();
}

function playerGo(pos) {
  const p = ui.activeSession.player, c = playerCircuit();
  const seq = circuitSequence(c);
  if (pos >= seq.length) { finishPlayer(); return; }
  p.pos = Math.max(0, pos);
  p.stepStart = Date.now();
  if (p.paused) p.pausedLeft = seq[p.pos].seconds * 1000;
  stepStarted(seq[p.pos]);
  render();
}

function finishPlayer(endAt = Date.now()) {
  const p = ui.activeSession.player, c = playerCircuit();
  const skipped = new Set((p.skipped || []).filter((r) => r >= 1 && r <= c.rounds));
  c.log.roundsDone = c.rounds - skipped.size; // las saltadas no cuentan
  c.log.completed = true;
  c.log.elapsedSec = Math.round(num(c.log.elapsedSec) + runTotal(p, endAt) / 1000);
  p.runMs = 0; p.runSince = null;
  delete c.log.pos; delete c.log.left; delete c.log.skipped;
  p.done = true;
  beep();
  if (settings.vibrate) navigator.vibrate?.([30, 60, 30]);
  releaseWakeLock();
  persistActiveSession();
  render();
}

// Cerrar: desde "Circuito completo" (queda colapsado) o desde la ✕ (el avance queda guardado).
function closePlayer() {
  const p = ui.activeSession.player, c = playerCircuit();
  if (!p.done) {
    const seq = circuitSequence(c);
    c.log.pos = p.pos;
    c.log.skipped = [...(p.skipped || [])]; // para "Continuar circuito"
    c.log.left = playerLeftMs(p, seq[p.pos]) ?? 0;
    c.log.elapsedSec = Math.round(num(c.log.elapsedSec) + runTotal(p) / 1000);
  } else ui.collapsedExercises.add(p.idx);
  delete ui.activeSession.player;
  releaseWakeLock();
  persistActiveSession();
  render();
}

// Pasos de tiempo que ya terminaron (con la pantalla bloqueada o la app en
// segundo plano): avanza hasta el estado actual, encadenando los finales.
function playerCatchUp() {
  const p = ui.activeSession?.player;
  if (!p || p.paused || p.done) return false;
  const seq = circuitSequence(playerCircuit());
  let moved = false;
  while (p.pos < seq.length && seq[p.pos].mode === "time") {
    const end = p.stepStart + seq[p.pos].seconds * 1000;
    if (Date.now() < end) break;
    p.pos++; p.stepStart = end; moved = true;
  }
  if (p.pos >= seq.length) { finishPlayer(p.stepStart); return true; } // termina con el final real del último paso
  if (moved) { stepStarted(seq[p.pos]); render(); }
  return moved;
}

let playerTimer = null;
let playerBeepSecond = null;
// Llamado al final de cada render: arranca o corta el tick y el wake lock.
function syncPlayer() {
  const p = ui.activeSession?.player;
  const running = !!p && !p.done && !p.paused;
  if (p && !p.done && !playerTimer) playerTimer = setInterval(playerTick, 250);
  if ((!p || p.done) && playerTimer) { clearInterval(playerTimer); playerTimer = null; }
  if (running) requestWakeLock(); else releaseWakeLock();
}
function playerTick() {
  const p = ui.activeSession?.player;
  if (!p || p.done || p.paused) return;
  if (playerCatchUp()) return;
  const step = circuitSequence(playerCircuit())[p.pos];
  if (step.mode !== "time") { // esperando "Listo": el tiempo también se guarda cada ~2 s
    if (Date.now() - (p.savedAt || 0) > 2000) { p.savedAt = Date.now(); persistActiveSession(); }
    return;
  }
  const left = playerLeftMs(p, step);
  const secs = Math.max(0, Math.ceil(left / 1000));
  const big = document.getElementById("pl-big"), bar = document.getElementById("pl-bar");
  if (big && big.textContent !== fmtBigSecs(secs)) big.textContent = fmtBigSecs(secs);
  if (bar) bar.style.strokeDashoffset = ringOffset(left / (step.seconds * 1000));
  if (secs >= 1 && secs <= 3 && secs !== playerBeepSecond) {
    playerBeepSecond = secs; blip(660, 0.08);
    if (!reducedMotion()) big?.animate([{ transform: "scale(1)" }, { transform: "scale(1.1)", offset: 0.25 }, { transform: "scale(1)" }], { duration: 320, easing: motionEase() });
  }
  // Para recargar en el mismo punto: el tiempo que queda, cada ~2 s.
  if (Date.now() - (p.savedAt || 0) > 2000) { p.leftSnapshot = left; p.savedAt = Date.now(); persistActiveSession(); }
}
const fmtBigSecs = (sec) => sec >= 60 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}` : String(sec);

// Pantalla encendida mientras corre (no en pausa). Sin la API, no pasa nada.
let wakeLock = null, wakeLockPending = false;
const wakeLockWanted = () => { const p = ui.activeSession?.player; return !!p && !p.done && !p.paused && document.visibilityState === "visible"; };
async function requestWakeLock() {
  if (wakeLock || wakeLockPending || !navigator.wakeLock || document.visibilityState !== "visible") return;
  wakeLockPending = true;
  try {
    const lock = await navigator.wakeLock.request("screen");
    if (!wakeLockWanted()) { lock.release().catch(() => {}); return; } // se pausó o cerró mientras se pedía
    wakeLock = lock;
    wakeLock.addEventListener("release", () => { wakeLock = null; });
  } catch { wakeLock = null; } finally { wakeLockPending = false; }
}
function releaseWakeLock() { if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; } }
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || !ui.activeSession?.player) return;
  playerCatchUp();
  syncPlayer(); // vuelve a pedir el wake lock
});

// Anillo alrededor de la cuenta: `frac` es lo que queda (1 = entero).
const ringOffset = (frac) => 1 - Math.min(1, Math.max(0, frac));
const playerRingHTML = (inner, frac, cls) => `<div class="vt-pl-ring ${cls}">
    <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56"/><circle class="vt-pl-ring-on" id="pl-bar" cx="60" cy="60" r="56" pathLength="1" style="stroke-dashoffset:${ringOffset(frac)}"/></svg>${inner}</div>`;

function playerHTML() {
  const p = ui.activeSession.player, c = playerCircuit();
  if (!c) return "";
  if (p.done) return `<div class="vt-player vt-pl-fin" role="dialog" aria-label="Circuito completo">
      <div class="vt-pl-now">
        <p class="vt-pl-lbl">Circuito completo</p>
        ${playerRingHTML(`<p class="vt-pl-big vt-pl-big-fin">${c.log.roundsDone}/${c.rounds}</p>`, c.log.roundsDone / c.rounds, "")}
        <p class="vt-pl-finline">vueltas en ${fmtMinSec(c.log.elapsedSec)} min</p>
      </div>
      ${circuitSaveBtnHTML(c, p.idx)}
      <button class="vt-cir-cta" data-a="player-close">Volver a la sesión</button>
    </div>`;
  const seq = circuitSequence(c), step = seq[p.pos];
  const nextStep = seq.slice(p.pos + 1)[0];
  const left = playerLeftMs(p, step);
  const label = step.kind === "prep" ? "Empieza en" : step.kind === "rest" ? "Descanso" : step.mode === "time" ? "Tiempo" : "Repeticiones";
  const segs = seq.length - 1 > 40 // con muchas vueltas, un segmento por vuelta para que no se desborde
    ? Array.from({ length: c.rounds }, (_, r) => `<i class="${r + 1 < (step.round || 1) ? "is-done" : r + 1 === (step.round || 1) && step.kind !== "prep" ? "is-now" : ""}"></i>`).join("")
    : seq.slice(1).map((x, j) => `<i class="${j + 1 < p.pos ? "is-done" : j + 1 === p.pos ? "is-now" : ""}"></i>`).join("");
  const time = step.mode === "time";
  return `<div class="vt-player" role="dialog" aria-label="Circuito: ${esc(c.name)}">
    <div class="vt-pl-top">
      <span class="vt-num">${step.kind === "prep" ? esc(c.name) : `Vuelta ${step.round} de ${c.rounds}`}</span>
      <button class="vt-pl-x" data-a="player-exit" aria-label="Salir del circuito">${icon("x", 22)}</button>
    </div>
    <div class="vt-pl-segs" aria-hidden="true">${segs}</div>
    <div class="vt-pl-now">
      <p class="vt-pl-lbl">${label}</p>
      <h2 class="vt-pl-name">${esc(step.name)}</h2>
      ${step.side ? `<p class="vt-pl-side">Lado ${step.side}</p>` : ""}
      ${time
        ? playerRingHTML(`<p class="vt-pl-big" id="pl-big">${fmtBigSecs(Math.max(0, Math.ceil(left / 1000)))}</p>`, left / (step.seconds * 1000), `${step.kind !== "step" ? "is-rest" : ""} ${p.paused ? "is-paused" : ""}`)
        : `<p class="vt-pl-big">${step.reps}</p><p class="vt-pl-hint">repeticiones</p>`}
    </div>
    <p class="vt-pl-next">Siguiente: <b>${nextStep ? esc(nextStep.name) + (nextStep.side ? `, lado ${nextStep.side}` : "") : "Fin del circuito"}</b></p>
    ${time ? "" : `<button class="vt-pl-listo" data-a="player-done">Listo</button>`}
    <div class="vt-pl-ctrl">
      <button data-a="player-prev" ${p.pos === 0 ? "disabled" : ""}>${icon("skipBack", 18)} Atrás</button>
      <button data-a="player-pause" ${time ? "" : "disabled"}>${p.paused ? `${icon("playFill", 18)} Seguir` : `${icon("pause", 18)} Pausa`}</button>
      <button data-a="player-next">Saltar ${icon("skipFwd", 18)}</button>
    </div>
  </div>`;
}

/* ------------------------- Modo "Organizar ejercicios" --------------------------- */
// Compartido entre editorHTML (rutina) y trainActiveHTML (sesión activa): es
// la ÚNICA forma de reordenar (junto al drag-handle ya existente), eliminar,
// agrupar en superserie o reemplazar un ejercicio. Todo el modo trabaja sobre
// un BORRADOR (ui.exerciseEditDraft, copia profunda) — el array real
// (ui.editingRoutine.exercises o ui.activeSession.exercises) no se toca hasta
// "Guardar cambios"; "Cancelar" simplemente descarta el borrador.

// Índice (dentro del draft) que acaba de entrar al modo por mantener presionado
// — dispara el pulso visual una sola vez, ver exerciseOrganizeRowHTML.
let justEnteredOrganizeIdx = null;

// Contador para el __ord de ejercicios agregados DURANTE el modo Organizar
// (vía "Agregar ejercicio" con el picker abierto mientras se organiza): no
// existían en el array original, así que nunca deben colisionar con un
// índice real (siempre >= 0) — negativo y decreciente alcanza.
let nextDraftOrd = -1;

// Entra al modo: clona el array correspondiente hacia el borrador, marcando
// cada item con su posición ORIGINAL (__ord) — así "Guardar cambios" puede
// saber más tarde qué se eliminó de verdad, sin importar cuánto se reordenó/
// agrupó/reemplazó mientras tanto (ver exercise-editmode-save).
function enterOrganizeMode(preselectIdx) {
  ui.editorOpenNotes.clear(); // van por índice de ejercicio, que cambia al reordenar o borrar
  const source = ui.editingRoutine ? ui.editingRoutine.exercises : ui.activeSession.exercises;
  ui.exerciseEditDraft = source.map((it, i) => ({ ...deepClone(it), __ord: i }));
  ui.exerciseEditMode = true;
  ui.selectedExercises = preselectIdx != null ? new Set([preselectIdx]) : new Set();
  if (preselectIdx != null) {
    justEnteredOrganizeIdx = preselectIdx;
    setTimeout(() => { justEnteredOrganizeIdx = null; }, 300);
  }
  render();
}

// Fila compacta del modo Organizar: manija + nombre y cantidad de series +
// círculo de selección. Sin márgenes entre filas, así la barra de color del
// grupo (o el morado de la superserie) queda continua.
// Resumen de las series de un ítem para el modo Organizar: "3 × 20 · 10 kg",
// "3 × 1:00", "3 × 10 reps · +10 kg", "3 × 8/8 · 20 kg". En sesión mira sus
// series (sin las de calentamiento, si hay otras); en el editor, el objetivo.
// Si las series no son todas iguales muestra la primera y agrega "…".
function organizeSummary(item, ex) {
  const type = ex?.type || "weight", uni = !!ex?.unilateral;
  let sets;
  if (type === "sprint") {
    if (!item.sets) return fmtSprintBlocks(sprintBlocks(item)) || "Sin sprints";
    return item.sets.length ? `${item.sets.length} sprint${item.sets.length !== 1 ? "s" : ""}, ${fmtNum(item.sets.reduce((s, st) => s + num(st.distance), 0))} m` : "Sin sprints";
  }
  if (item.sets) {
    const eff = item.sets.filter((st) => getSetType(st) !== "warmup");
    sets = eff.length ? eff : item.sets;
  } else {
    const n = Math.max(1, Math.round(num(item.targetSets)) || 3);
    const pct = type !== "time" && item.loadMode === "percent";
    sets = Array.from({ length: n }, () => ({ reps: item.targetReps, repsL: item.targetReps, repsR: item.targetReps,
      seconds: item.targetSeconds, weight: pct ? null : item.targetWeight, pct: pct ? num(item.targetPercent ?? 70) : null }));
  }
  if (!sets.length) return "Sin series";
  const one = (st) => {
    const w = num(st.weight);
    const load = st.pct ? `${st.pct}%1RM` : w > 0 ? `${type === "weight" ? "" : "+"}${fmtNum(w)} kg` : "";
    const base = type === "time" ? fmtClockInput(num(st.seconds))
      : uni ? `${repsL(st)}/${repsR(st)}`
      : type === "bodyweight" ? `${num(st.reps)} reps` : String(num(st.reps));
    return load ? `${base} · ${load}` : base;
  };
  const all = sets.map(one);
  return `${sets.length} × ${all[0]}${all.every((x) => x === all[0]) ? "" : "…"}`;
}

// Fila del modo Organizar: [○ selección] [nombre + resumen] [⠿ arrastrar].
// El asa va a la derecha, donde llega el pulgar. Sin márgenes entre filas:
// la barra de color del grupo (o la morada de la superserie) queda continua.
function exerciseOrganizeRowHTML(idx, ex, lbl, item) {
  const selected = ui.selectedExercises.has(idx);
  const pulse = idx === justEnteredOrganizeIdx;
  if (isCircuit(item)) return `<div class="vt-org-row ${selected ? "is-selected" : ""} ${pulse ? "vt-organize-pulse" : ""}" style="border-left-color:var(--blue)">
    <button type="button" class="vt-select-circle ${selected ? "is-on" : ""}" data-a="exercise-select-toggle" data-idx="${idx}" aria-label="Seleccionar ${esc(item.name)}" aria-pressed="${selected}"></button>
    <span class="vt-org-text">
      <span class="vt-org-name"><span class="vt-cir-eyebrow vt-org-cir">Circuito</span>${esc(item.name)}</span>
      <span class="vt-org-sub">${esc(circuitSummary(item))}</span>
    </span>
    <button type="button" class="vt-drag-handle" aria-label="Reordenar ${esc(item.name)}">${icon("grip", 18)}</button>
  </div>`;
  return `<div class="vt-org-row ${selected ? "is-selected" : ""} ${pulse ? "vt-organize-pulse" : ""}" style="border-left-color:${blockAccentColor(ex, lbl)}">
    <button type="button" class="vt-select-circle ${selected ? "is-on" : ""}" data-a="exercise-select-toggle" data-idx="${idx}" aria-label="Seleccionar ${esc(ex?.name || "ejercicio")}" aria-pressed="${selected}"></button>
    <span class="vt-org-text">
      <span class="vt-org-name">${lbl ? `<span class="vt-org-ss vt-num">${lbl.letter}${lbl.pos}</span>` : ""}${esc(ex?.name || "(eliminado)")}</span>
      <span class="vt-org-sub vt-num">${esc(organizeSummary(item, ex))}</span>
    </span>
    <button type="button" class="vt-drag-handle" aria-label="Reordenar ${esc(ex?.name || "ejercicio")}">${icon("grip", 18)}</button>
  </div>`;
}

// ¿Lo elegido es (parte de) UNA misma superserie? Entonces el botón de la
// barra dice "Separar" en vez de "Superserie".
function selectionIsOneSuperset() {
  const sel = [...ui.selectedExercises];
  if (!sel.length) return false;
  const labels = computeSupersetLabels(ui.exerciseEditDraft);
  return sel.every((i) => labels[i] && labels[i].letter === labels[sel[0]].letter);
}

// Barra de herramientas del modo Organizar: fija abajo, SIEMPRE con los
// mismos 3 botones (ícono + texto). Los que no aplican a la selección
// quedan visibles pero desactivados, así la barra no cambia de forma.
function organizeFooterHTML() {
  const n = ui.selectedExercises.size;
  const split = selectionIsOneSuperset();
  const withCircuit = [...ui.selectedExercises].some((i) => isCircuit(ui.exerciseEditDraft?.[i]));
  const tool = (a, ic, label, cls, enabled) =>
    `<button class="vt-tool ${cls}" data-a="${a}" ${enabled ? "" : "disabled"}>${icon(ic, 22)}<span>${label}</span></button>`;
  return `<div class="vt-organize-footer-wrap">
    ${tool("organize-delete", "trash", "Eliminar", "vt-tool-danger", n >= 1)}
    ${split
      ? tool("organize-ungroup", "unlink", "Separar", "vt-tool-superset", true)
      : tool("organize-group", "link", "Superserie", "vt-tool-superset", n >= 2 && !withCircuit)}
    ${tool("organize-replace", "repeat", "Reemplazar", "", n === 1)}
  </div>`;
}

// Pantalla del modo Organizar (sesión en vivo o editor de rutina). Es un
// modo modal: tiene su propio encabezado (Cancelar · ORGANIZAR · Guardar) en
// vez del normal, y render() oculta la nav y las barras flotantes (y pone la
// barra inferior, organizeFooterHTML, fuera de <main>). `listId`
// es el id que espera mountSortables para ese contexto. Todo lee y escribe
// sobre el borrador (exerciseEditDraft); el array real no se toca hasta Guardar.
function organizeViewHTML(listId) {
  const map = histMap();
  const list = ui.exerciseEditDraft;
  const ssLabels = computeSupersetLabels(list);
  return `
    <header class="vt-mode-head">
      <button class="vt-mode-btn" data-a="exercise-editmode-cancel">Cancelar</button>
      <div class="vt-mode-title"><p>Organizar</p><small>${ui.selectedExercises.size
        ? `${ui.selectedExercises.size} elegido${ui.selectedExercises.size !== 1 ? "s" : ""}`
        : `Toca ○ para elegir · arrastra ${icon("grip", 10)} para mover`}</small></div>
      <button class="vt-mode-btn vt-mode-primary" data-a="exercise-editmode-save">Guardar</button>
    </header>
    <div class="vt-org-list" id="${listId}">
      ${list.map((it, idx) => exerciseOrganizeRowHTML(idx, map[it.exerciseId], ssLabels[idx], it)).join("")}
    </div>`;
}

// Agrupa los índices seleccionados en una superserie consecutiva a partir de
// la posición del primero. Si alguno venía de otro grupo, el que quedaba
// justo después de él (si no está también seleccionado) pierde su linkPrev
// — su "anterior" se está por ir, así que empieza un grupo propio nuevo.
function groupAsSuperset(list, indices) {
  const sel = new Set(indices);
  for (let i = 1; i < list.length; i++) {
    if (!sel.has(i) && list[i].linkPrev && sel.has(i - 1)) list[i].linkPrev = false;
  }
  const sortedSel = [...indices].sort((a, b) => a - b);
  const insertAt = sortedSel[0];
  const items = sortedSel.map((i) => list[i]);
  for (let k = sortedSel.length - 1; k >= 0; k--) list.splice(sortedSel[k], 1);
  list.splice(insertAt, 0, ...items);
  items.forEach((it, k) => { it.linkPrev = k > 0; });
}

// Saca de su superserie a los índices elegidos: cada uno queda suelto, y el
// que venía justo después de uno de ellos deja de engancharse (su anterior
// se fue). Un grupo que queda con un solo ejercicio deja de ser superserie.
function ungroupSuperset(list, indices) {
  for (const i of indices) {
    list[i].linkPrev = false;
    if (list[i + 1]) list[i + 1].linkPrev = false;
  }
}

// La sesión guardada más reciente donde se hizo el ejercicio: {session, entry}, o null.
function lastSessionFor(exId) {
  for (const s of sessions) {
    const entry = s.exercises.find((e) => e.exerciseId === exId && e.sets.length > 0);
    if (entry) return { session: s, entry };
  }
  return null;
}
const lastSetsFor = (exId) => lastSessionFor(exId)?.entry.sets || null;

// Reconstruye el target de un ítem de RUTINA (editorHTML) a partir del
// historial real del ejercicio (mismo patrón que "Guardar como rutina" usa
// con el último set de cada ejercicio) — cantidad de series y valores reales,
// no los del ejercicio que se está reemplazando. Sin historial, cae a los
// defaults de siempre (3 series, 8 reps, 0 kg / 30s si es tipo tiempo).
function editorTargetFromHistory(exId, type) {
  const hist = lastSetsFor(exId);
  if (type === "sprint") { // sprints seguidos a la misma distancia = un bloque
    const out = [];
    for (const st of hist || []) { const l = out[out.length - 1]; if (l && l.distance === num(st.distance)) l.sets++; else out.push({ sets: 1, distance: num(st.distance) || 20 }); }
    return { sprints: out.length ? out : [{ sets: 4, distance: 20 }], restSeconds: SPRINT_REST };
  }
  if (!hist || !hist.length)
    return type === "time"
      ? { targetSets: 3, targetSeconds: 30, targetWeight: 0 }
      : { targetSets: 3, targetReps: 8, targetWeight: 0 };
  const lastSet = hist[hist.length - 1];
  if (type === "time") return { targetSets: hist.length, targetSeconds: num(lastSet.seconds) || 30, targetWeight: num(lastSet.weight) };
  const uni = exUnilateral(exId);
  const reps = uni ? Math.round((repsL(lastSet) + repsR(lastSet)) / 2) : num(lastSet.reps);
  return { targetSets: hist.length, targetReps: reps || 8, targetWeight: num(lastSet.weight) };
}

// Reconstruye los sets reales de un ítem de SESIÓN (trainActiveHTML) a partir
// del historial — un set nuevo por cada set histórico, mismo patrón que
// defaultSet() usa con prevSet (hereda valores, done:false, rpe:null). Sin
// historial, un único set con los defaults de siempre.
function sessionSetsFromHistory(exId, type, unilateral) {
  const hist = lastSetsFor(exId);
  if (!hist || !hist.length) return [defaultSet(type, null, null, unilateral)];
  return hist.map((histSet) => defaultSet(type, null, histSet, unilateral));
}

function fmtSet(type, s, unilateral) {
  const w = typePrefix(getSetType(s));
  const rpe = s.rpe ? ` @${s.rpe}` : "";
  if (type === "sprint") return `${w}${fmtSprint(s)}${rpe}`;
  if (type === "time") return `${w}${fmtClock(num(s.seconds))}${num(s.weight) > 0 ? ` +${fmtNum(s.weight)} kg` : ""}${rpe}`;
  if (unilateral) {
    const sides = `I${repsL(s)} D${repsR(s)}`;
    return num(s.weight) > 0 ? `${w}${fmtNum(s.weight)} kg · ${sides}${rpe}` : `${w}${sides}${rpe}`;
  }
  if (type === "bodyweight")
    return num(s.weight) > 0 ? `${w}+${fmtNum(s.weight)} kg × ${num(s.reps)}${rpe}` : `${w}${num(s.reps)}${rpe}`;
  return `${w}${fmtNum(s.weight)}×${num(s.reps)}${rpe}`;
}

/* -------------------------- Cronómetro de descanso ------------------------------- */

let rest = null; // { ends, total, timer }
let audioCtx = null;

function startRest(seconds) {
  stopRest();
  // Sin fallback global: si el ejercicio/rutina/sesión no define descanso
  // propio (>0), simplemente no arranca descanso automático.
  const secs = Math.round(num(seconds));
  if (secs <= 0) return;
  rest = { ends: Date.now() + secs * 1000, total: secs, timer: setInterval(tickRest, 250) };
  updateRestBar();
}

function stopRest() {
  if (rest) { clearInterval(rest.timer); rest = null; }
  clearTimeout(restEndTimer); restEnding = false; // corta también el destello final, si estaba
  restBeatSecond = null;
  updateRestBar();
}

// Final del descanso: en los últimos 3 s el número late una vez por segundo
// (la clase se pone UNA vez al cambiar de segundo, no en cada tick de 250 ms)
// y, al llegar a 0, la barra destella en azul 700 ms antes de ocultarse.
let restBeatSecond = null; // último segundo que ya latió
let restEnding = false;    // destello final en curso (rest ya es null)
let restEndTimer = null;

// Botones −15 s / +15 s de la barra: mueven el final del descanso. Nunca
// baja de 0 (si queda menos de 15 s, termina ya). `total` se estira si el
// restante lo supera, para que la línea de progreso no pase del 100%.
function adjustRest(deltaSec) {
  if (!rest) return;
  rest.ends = Math.max(Date.now(), rest.ends + deltaSec * 1000);
  const left = Math.ceil((rest.ends - Date.now()) / 1000);
  rest.total = Math.max(rest.total, left);
  tickRest();
}

function tickRest() {
  if (!rest) return;
  if (Date.now() >= rest.ends) {
    clearInterval(rest.timer);
    rest = null;
    beep();
    if (settings.vibrate && navigator.vibrate) navigator.vibrate([400, 150, 400, 150, 400]);
    announce("Terminó el descanso");
    restEnding = true;
    restEndTimer = setTimeout(() => { restEnding = false; restBeatSecond = null; updateRestBar(); }, reducedMotion() ? 0 : 700);
    updateRestBar();
    return;
  }
  updateRestBar();
}

// La barra se arma UNA vez por descanso y los ticks (cada 250 ms) solo
// actualizan el texto del tiempo y la línea de progreso — si se reescribiera
// el HTML en cada tick, un toque sobre −15/+15/× podía caer justo entre dos
// reescrituras y perderse.
function updateRestBar() {
  const el = document.getElementById("restbar");
  if (!el) return;
  if ((!rest && !restEnding) || ui.activeSession?.player) { el.className = "is-hidden"; el.innerHTML = ""; return; }
  const leftMs = rest ? Math.max(0, rest.ends - Date.now()) : 0;
  const left = Math.ceil(leftMs / 1000);
  const pct = rest ? Math.max(0, Math.min(100, (leftMs / (rest.total * 1000)) * 100)) : 0;
  el.className = restEnding ? "is-ending" : "";
  el.style.setProperty("--rest-pct", pct + "%");
  let time = el.querySelector(".vt-rest-time");
  if (!time) {
    el.innerHTML = `
      <button class="vt-rest-btn" data-a="rest-adjust" data-delta="-15" aria-label="Quitar 15 segundos">−15 s</button>
      <div class="vt-rest-info">
        <div class="vt-rest-label">Descanso</div>
        <div class="vt-rest-time"></div>
      </div>
      <button class="vt-rest-btn" data-a="rest-adjust" data-delta="15" aria-label="Agregar 15 segundos">+15 s</button>
      <button class="vt-rest-btn vt-rest-cancel" data-a="rest-cancel" aria-label="Cancelar descanso">${icon("x", 20)}</button>`;
    time = el.querySelector(".vt-rest-time");
  }
  time.textContent = fmtClock(left);
  if (left <= 3 && left > 0 && left !== restBeatSecond) {
    restBeatSecond = left;
    time.classList.remove("is-beat");
    void time.offsetWidth; // reinicia la animación
    time.classList.add("is-beat");
  }
}

// Barra flotante de sesión minimizada — mismo nivel visual que #restbar
// (ambas viven en #floating-stack, ver render()). Reloj propio (id
// distinto de #live-clock) para que el tick de 1s lo actualice sin
// depender de render(); el volumen no necesita tick porque no cambia
// mientras la sesión está minimizada (sus inputs no están en el DOM).
function updateMinimizedBar() {
  const el = document.getElementById("minimized-bar");
  if (!el) return;
  if (!ui.activeSession || !ui.sessionMinimized) { el.className = "is-hidden"; el.innerHTML = ""; return; }
  const s = ui.activeSession;
  const vol = sessionVolume(s, true);
  el.className = "";
  el.innerHTML = `
    <button type="button" class="vt-minibar-btn" data-a="session-restore">
      <span class="vt-minibar-name">${esc(s.routineName)}</span>
      <span class="vt-minibar-stats">
        <span id="live-clock-mini">${fmtClock((Date.now() - new Date(s.date).getTime()) / 1000)}</span>
        <span>${Math.round(vol).toLocaleString("es-CL")} kg</span>
      </span>
    </button>`;
}

// Mide el alto real de la barra flotante del modo Organizar (varía si hay
// selección activa — una o dos barras apiladas) y lo deja en una CSS var
// que .vt-content usa como padding-bottom extra, para que el scroll deje
// subir el último ejercicio de la lista por sobre la barra. 0px si no está
// el modo activo (nada que compensar).
function updateOrganizePad() {
  const wrap = document.querySelector(".vt-organize-footer-wrap");
  const h = wrap ? Math.ceil(wrap.getBoundingClientRect().height) + 16 : 0;
  document.documentElement.style.setProperty("--organize-pad", h + "px");
}

// Un tono: uno o varios osciladores sumados → ganancia con ataque/caída
// cortos → compresor (para que el pico alto no sature el parlante) → salida.
// `voices` = [[frecuencia, tipo de onda], ...]; el pico se reparte entre ellas.
function tone(at, dur, voices, peak) {
  const g = audioCtx.createGain();
  const comp = audioCtx.createDynamicsCompressor();
  g.connect(comp); comp.connect(audioCtx.destination);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + 0.015);
  g.gain.setValueAtTime(peak, at + dur - 0.06);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  voices.forEach(([freq, type]) => {
    const o = audioCtx.createOscillator();
    const v = audioCtx.createGain();
    o.type = type;
    o.frequency.value = freq;
    v.gain.value = 1 / voices.length;
    o.connect(v); v.connect(g);
    o.start(at); o.stop(at + dur + 0.02);
  });
}

function withAudio(fn) {
  if (!settings.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    fn(audioCtx.currentTime);
  } catch (e) { /* sin audio disponible */ }
}

// Fin del descanso: bocina de marcador de voleibol (la del fin de un tiempo
// muerto o un cambio), sintetizada — sin archivo de audio. Es un solo toque
// largo y áspero: dos dientes de sierra graves a un intervalo disonante (lo
// que le da el "zumbido" de bocina) más una cuadrada una octava arriba, que
// es la parte que de verdad suena en el parlante chico de un teléfono.
function beep() {
  withAudio((t) => tone(t, 1.1, [[247, "sawtooth"], [311, "sawtooth"], [494, "square"], [622, "square"]], 0.95));
}

// Pitido corto del reproductor de circuitos (3-2-1 y comienzo de cada paso).
function blip(freq = 880, dur = 0.12) {
  withAudio((t) => tone(t, dur, [[freq, "square"]], 0.5));
}

/* --------------------------------- Render raíz ---------------------------------- */

const $app = document.getElementById("app");
let chart = null;       // gráfico principal: volumen (Resumen) o línea del detalle de ejercicio
let extraCharts = [];   // gráficos adicionales del Resumen (saltos, carga)

// "rutinas" fusiona lo que antes eran dos pestañas separadas (Rutinas +
// Entrenar): muestra la sesión activa cuando hay una y no está minimizada,
// si no la lista de rutinas (que a su vez incluye iniciar rutina y sesión
// libre — ver routinesHTML). El punto verde de sesión activa vive acá.
const NAV_ITEMS = [
  { id: "rutinas", label: "Entrenar", ic: "play" },
  { id: "ejercicios", label: "Ejercicios", ic: "barbell" },
  { id: "progreso", label: "Progreso", ic: "trend" },
  { id: "ajustes", label: "Ajustes", ic: "sliders" },
];

// Lo que muestra una pestaña de la nav (sin detalles abiertos). La usa
// render() y también la vista previa de la pestaña vecina al deslizar.
function tabViewHTML(tab) {
  if (tab === "rutinas") {
    if (ui.editingRoutine) return editorHTML();
    if (ui.activeSession && !ui.sessionMinimized) return trainActiveHTML();
    return routinesHTML();
  }
  if (tab === "ejercicios") return ui.manageGroups ? groupsManagerHTML() : exercisesManagerHTML();
  if (tab === "progreso") return progressHTML();
  if (tab === "ajustes") return settingsHTML();
  return "";
}

// Cambia de pestaña (nav o deslizamiento): cierra editor, detalles y modo
// Organizar, y detiene el cronómetro de serie sin perder lo acumulado.
function goToTab(tab) {
  stopSetTimer();
  ui.editingRoutine = null;
  ui.manageGroups = false;
  ui.exerciseEditMode = false;
  ui.exerciseEditDraft = null;
  ui.selectedExercises.clear();
  ui.progressDetail = null;
  ui.sessionDetail = null;
  ui.tab = tab;
  render();
}

/* ------------------------- Movimiento entre pantallas -------------------------
   render() reconstruye todo el DOM. Para que la pantalla no salte, antes de
   reemplazarlo se guarda lo viejo (motionBefore) y después se anima la
   diferencia (motionAfter): la pantalla vieja sale como una copia inerte
   ("fantasma") y la nueva entra. El DOM nuevo ya está puesto y se puede tocar
   desde el primer cuadro: nunca hay que esperar a que termine una animación. */
let skipScreenMotion = false; // el deslizamiento entre pestañas ya movió la pantalla
let lastTapEl = null;         // qué se tocó: de ahí sale el título que viaja
let shownPlayerPos = null;    // paso del reproductor que ya se animó

// Qué pantalla se ve y a qué profundidad: decide si se entra, se vuelve o se cambia de lado.
function screenInfo() {
  if (ui.progressDetail) return { key: `ex:${ui.progressDetail}`, depth: 2 };
  if (ui.sessionDetail && ui.tab === "progreso") return { key: `ses:${ui.sessionDetail}`, depth: 2 };
  if (ui.tab === "rutinas" && ui.editingRoutine) return { key: "editor", depth: 1 };
  if (ui.tab === "rutinas" && ui.activeSession && !ui.sessionMinimized) return { key: "live", depth: 1, up: true };
  if (ui.tab === "ejercicios" && ui.manageGroups) return { key: "groups", depth: 1 };
  return { key: `tab:${ui.tab}`, depth: 0, order: NAV_ITEMS.findIndex((n) => n.id === ui.tab) };
}
let shownScreen = null;
const layerKind = (l) => l.dataset.a || l.className.split(" ")[0];
const motionEase = () => cssVar("--ease") || "ease-out";

function motionBefore() {
  if (!appReady || reducedMotion() || document.hidden) return null;
  const tapped = lastTapEl?.isConnected ? lastTapEl.closest(".vt-routine-row, .vt-cat-row, .vt-exrow, .vt-recent, .vt-hist-row, .vt-lib-row, .vt-block")
    ?.querySelector(".vt-routine-name, .vt-cat-name, .vt-exrow-name, .vt-recent-name, .vt-ex-name-btn") : null;
  return {
    main: $app.querySelector("main.vt-content:not(.vt-tab-preview)"), y: window.scrollY,
    layers: [...$app.querySelectorAll(".vt-modal-backdrop, .vt-player, .vt-summary-overlay")],
    title: tapped && { el: tapped, rect: tapped.getBoundingClientRect(), text: tapped.textContent.trim() },
    vol: document.getElementById("live-vol")?.textContent,
  };
}

// Copia inerte de algo que ya no está: se anima y se borra sola. Sin ids ni
// acciones, para que nada (ni un toque, ni otra función) la confunda con lo real.
function ghostOut(node, cls, frames, ms) {
  node.querySelectorAll("[id], [data-a], [data-i], [data-c]").forEach((x) => { ["id", "data-a", "data-i", "data-c"].forEach((k) => x.removeAttribute(k)); });
  const g = document.createElement("div");
  g.className = `vt-ghost ${cls}`;
  g.inert = true;
  g.setAttribute("aria-hidden", "true");
  g.append(node);
  document.body.append(g);
  frames(g).forEach(([el, kf]) => el?.animate(kf, { duration: ms, easing: motionEase(), fill: "forwards" }));
  setTimeout(() => g.remove(), ms + 20);
}

function motionAfter(b) {
  const now = screenInfo(), was = shownScreen;
  shownScreen = now;
  const skip = skipScreenMotion; skipScreenMotion = false;
  if (!b) { shownPlayerPos = playerPosKey(); return; }
  if (was && was.key !== now.key && !skip && !tutorial) screenMotion(b, was, now);
  layerMotion(b);
  playerMotion();
  if (ui.anim?.kind === "check" && b.vol) rollVolume(b.vol);
}

function screenMotion(b, was, now) {
  const main = $app.querySelector("main.vt-content"), ease = motionEase();
  document.querySelectorAll(".vt-ghost-screen").forEach((g) => g.remove()); // cambios muy seguidos: solo el último
  const vertical = now.up || was.up;
  const fwd = now.depth !== was.depth ? now.depth > was.depth : (now.order ?? 0) >= (was.order ?? 0);
  const move = (px) => vertical ? `translateY(${px}px)` : `translateX(${px}px)`;
  const inFrom = vertical ? (fwd ? 48 : 0) : fwd ? 36 : -36;
  const outTo = vertical ? (fwd ? 0 : 64) : fwd ? -24 : 24;
  // El título de la fila tocada viaja hasta el título de la pantalla que se abre.
  const head = fwd && b.title && main.querySelector(".vt-header-title-sm");
  const travels = head && head.textContent.trim() === b.title.text;
  if (travels) b.title.el.style.visibility = "hidden";
  if (b.main) {
    b.main.style.marginTop = `${-b.y}px`;
    ghostOut(b.main, "vt-ghost-screen", (g) => [[g, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: move(outTo) }]]], 180);
  }
  main.animate([{ opacity: 0, transform: travels ? "none" : move(inFrom) }, { opacity: 1, transform: "none" }], { duration: 260, easing: ease });
  if (!travels) return;
  requestAnimationFrame(() => { // después del scrollTo de quien abrió la pantalla
    if (!head.isConnected) return;
    const to = head.getBoundingClientRect(), from = b.title.rect;
    const k = Math.min(1.6, Math.max(0.5, parseFloat(getComputedStyle(b.title.el).fontSize) / parseFloat(getComputedStyle(head).fontSize) || 1));
    head.animate([{ transformOrigin: "0 0", transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${k})` }, { transformOrigin: "0 0", transform: "none" }], { duration: 320, easing: ease });
  });
}

// Hojas y pantallas completas: suben al abrir y bajan al cerrar. Una hoja que
// solo se redibujó, o que ya se cerró arrastrándola, no se anima.
function layerMotion(b) {
  const layers = [...$app.querySelectorAll(".vt-modal-backdrop, .vt-player, .vt-summary-overlay")], ease = motionEase();
  const before = b.layers.map(layerKind), after = layers.map(layerKind);
  const top = layers[layers.length - 1], old = b.layers[b.layers.length - 1];
  const entering = top && !before.includes(layerKind(top));
  if (entering) {
    const panel = top.querySelector(":scope > .vt-modal");
    if (panel) {
      const center = top.matches(".is-center");
      panel.animate([center ? { opacity: 0, transform: "scale(.95)" } : { transform: "translateY(100%)" }, { opacity: 1, transform: "none" }], { duration: center ? 180 : 300, easing: ease });
      if (!b.layers.length) top.animate([{ backgroundColor: "rgba(0,0,0,0)" }, {}], { duration: 200 });
    } else top.animate([{ opacity: 0, transform: "translateY(40px)" }, { opacity: 1, transform: "none" }], { duration: 280, easing: ease });
  } else if (old && !after.includes(layerKind(old))) {
    const panel = old.querySelector(":scope > .vt-modal");
    if (panel?.style.transform) return; // se cerró arrastrando
    old.removeAttribute("data-a"); old.removeAttribute("style");
    old.classList.add("vt-ghost-layer");
    ghostOut(old, "vt-ghost-sheet", () => panel
      ? [[panel, [{ transform: "none", opacity: 1 }, old.matches(".is-center") ? { opacity: 0, transform: "scale(.97)" } : { transform: "translateY(100%)" }]], [old, [{}, { backgroundColor: "rgba(0,0,0,0)" }]]]
      : [[old, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(48px)" }]]], 200);
  }
}

// Reproductor: al cambiar de paso, el nombre y el número entran desde el lado
// al que se avanza; al terminar, el anillo se completa.
const playerPosKey = () => { const p = ui.activeSession?.player; return p ? (p.done ? Infinity : p.pos) : null; };
function playerMotion() {
  const pos = playerPosKey(), was = shownPlayerPos;
  shownPlayerPos = pos;
  if (pos === null || was === null || pos === was) return;
  const dir = pos > was ? 1 : -1;
  document.querySelectorAll(".vt-player .vt-pl-now > *").forEach((el, i) => el.animate(
    [{ opacity: 0, transform: `translateX(${28 * dir}px)` }, { opacity: 1, transform: "none" }], { duration: 260, delay: i * 25, easing: motionEase(), fill: "backwards" }));
  if (pos === Infinity) document.querySelector(".vt-pl-ring-on")?.animate([{ strokeDashoffset: 1 }, {}], { duration: 800, delay: 150, easing: motionEase(), fill: "backwards" });
}

// Volumen de la sesión: sube contando desde el valor anterior al marcar una serie.
function rollVolume(from) {
  const el = document.getElementById("live-vol");
  const n = (t) => +String(t).replace(/\D/g, "");
  const a = n(from), z = n(el?.textContent), t0 = performance.now();
  if (!el || a === z) return;
  const final = el.textContent;
  let last = null;
  const tick = (t) => {
    if (!el.isConnected || (last !== null && el.textContent !== last)) return; // otro render, o se editó un valor
    const k = Math.min(1, Math.max(0, (t - t0) / 420)), e = 1 - (1 - k) ** 3;
    el.textContent = last = k < 1 ? Math.round(a + (z - a) * e).toLocaleString("es-CL") : final;
    if (k < 1) requestAnimationFrame(tick);
  };
  tick(t0);
}

function render() {
  const motion = motionBefore();
  if (undoState && ui.activeSession?.id !== undoState.sessionId) hideUndoToast();
  // Para el ayudante de diálogos (setupDialogs): ¿había uno abierto y qué
  // control tenía el foco antes de reconstruir el DOM?
  const dialogWasOpen = !!$app.querySelector(DIALOG_SEL);
  const prevFocusKey = controlKey(document.activeElement);
  exerciseStatsCache = null; // se recalcula una sola vez por render, la primera vez que alguien lo pida
  sessionPRCache = null;
  if (ui.sessionDetail && !sessions.some((x) => x.id === ui.sessionDetail)) ui.sessionDetail = null; // la sesión se eliminó
  if (ui.progressDetail && !exMap()[ui.progressDetail]) ui.progressDetail = null; // el ejercicio se eliminó
  let view = "";
  // El detalle de ejercicio se abre desde Ejercicios o desde Progreso y se
  // dibuja sobre la pestaña donde se abrió (la nav no cambia; "volver"
  // regresa a esa misma pestaña).
  if (ui.progressDetail && (ui.tab === "ejercicios" || ui.tab === "progreso" || ui.detailOverRoutines)) view = exerciseDetailHTML();
  else if (ui.sessionDetail && ui.tab === "progreso") view = sessionDetailHTML();
  else view = tabViewHTML(ui.tab);

  // Organizar es un modo modal: mientras está activo no hay nav ni barras
  // flotantes (el descanso sigue corriendo y suena igual, solo no se ve).
  const modeActive = ui.exerciseEditMode && ui.tab === "rutinas";

  $app.innerHTML = `
    <div class="vt-frame">
      <main class="vt-content">${view}</main>
      ${modeActive ? organizeFooterHTML() : ""}
      <div id="floating-stack" ${modeActive ? 'style="display:none"' : ""}>
        <div id="minimized-bar" class="is-hidden"></div>
        <div id="restbar" class="is-hidden"></div>
      </div>
      <nav class="vt-nav" ${modeActive ? 'style="display:none"' : ""}>
        ${NAV_ITEMS.map((n) => `
          <button class="vt-nav-item ${ui.tab === n.id ? "is-active" : ""}" data-a="tab" data-tab="${n.id}" ${ui.tab === n.id ? 'aria-current="page"' : ""}>
            ${icon(n.ic, 20)}<span>${n.label}</span>
            ${n.id === "rutinas" && ui.activeSession ? '<span class="vt-dot"></span>' : ""}
          </button>`).join("")}
      </nav>
    </div>
    ${ui.picker && ui.picker !== "circuit-step" ? pickerHTML() : ""}
    ${ui.exerciseModal ? exerciseModalHTML() : ""}
    ${ui.exerciseModal && ui.muscleSheet ? muscleSheetHTML() : ""}
    ${ui.activeSession?.player && ui.tab === "rutinas" ? playerHTML() : ""}
    ${ui.sessionSummary ? sessionSummaryHTML() : ""}
    ${ui.durationDialog ? durationDialogHTML() : ""}
    ${ui.tutorialOffer ? tutorialOfferHTML() : ""}
    ${ui.folderModal ? folderModalHTML() : ""}
    ${ui.movingRoutineId && !ui.folderModal ? moveRoutineHTML() : ""}
    ${ui.actionSheet ? actionSheetHTML() : ""}
    ${ui.featuredSheet && !ui.picker ? featuredSheetHTML() : ""}
    ${ui.groupModal ? groupModalHTML() : ""}
    ${ui.pasteJsonModal ? pasteJsonModalHTML() : ""}
    ${ui.shareText ? shareTextModalHTML() : ""}
    ${ui.creditsSheet ? creditsSheetHTML() : ""}
    ${ui.howToSheet ? howToSheetHTML() : ""}
    ${ui.sessionEdit ? sessionEditHTML() : ""}
    ${ui.savedCircuitsSheet ? savedCircuitsSheetHTML() : ""}
    ${ui.renameCircuit ? renameCircuitHTML() : ""}
    ${ui.circuitSheet ? circuitSheetHTML() : ""}
    ${ui.picker === "circuit-step" ? pickerHTML() : ""}
    ${ui.confirmDialog ? confirmDialogHTML() : ""}
    ${ui.infoDialog ? infoDialogHTML() : ""}
    ${ui.popover ? popoverHTML() : ""}`;

  updateRestBar();
  updateMinimizedBar();
  updateOrganizePad();
  if (ui.tab === "progreso" || ui.progressDetail) mountChart();
  mountSortables();
  positionPopover();
  setupDialogs(dialogWasOpen, prevFocusKey);
  runAnimHooks();
  if (ui.activeSession) persistActiveSession();
  tutorialSync();
  if (settings.exerciseGuides) hydrateMedia();
  syncPlayer();
  motionAfter(motion);
  syncBackGuard();
}

/* ---------------------------------- Animaciones ----------------------------------
   render() reconstruye el DOM en cada acción: una animación atada solo a una
   clase de estado (.is-done) se repetiría en cada render (al escribir, al
   pasar un segundo). Por eso cada acción que anima fija `ui.anim = {kind,
   key}` justo antes de su render; solo el elemento con esa key recibe la
   clase .anim-* y, al cuadro siguiente, ui.anim vuelve a null. Las alturas
   (filas que entran o salen, colapso) se animan con FLIP (animateHeight).
   Todo respeta prefers-reduced-motion: el estado final aparece sin movimiento. */
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const isAnim = (kind, key) => ui.anim?.kind === kind && (key === undefined || ui.anim.key === key);

// FLIP de altura: fija `from`, deja que el navegador lo pinte y pasa a `to`
// con transición; al terminar limpia los estilos. Devuelve una promesa.
function animateHeight(el, from, to, ms) {
  return new Promise((resolve) => {
    if (!el || reducedMotion() || from === to) { resolve(); return; }
    const clear = () => { el.style.height = el.style.overflow = el.style.transition = ""; resolve(); };
    el.style.overflow = "hidden";
    el.style.height = `${from}px`;
    void el.offsetHeight;
    el.style.transition = `height ${ms}ms var(--ease)`;
    el.style.height = `${to}px`;
    setTimeout(clear, ms + 30);
  });
}

// Lo que corre después del render que siguió a una acción animada, y suelta
// ui.anim al cuadro siguiente para que nada se repita.
function runAnimHooks() {
  const a = ui.anim;
  if (!a) return;
  if (a.kind === "enter") { // fila de serie nueva o restaurada: abre su altura
    const el = document.querySelector(`.vt-swipe-wrap[data-ex="${a.key.split(":")[0]}"][data-set="${a.key.split(":")[1]}"]`);
    if (el) animateHeight(el, 0, el.offsetHeight, 220);
  }
  if (a.kind === "summary") startSummaryCount();
  if (a.kind === "fold") { // carpeta o grupo que se abre o se cierra
    const el = document.querySelector(`[data-fold="${CSS.escape(a.key)}"]`);
    if (el) animateHeight(el, a.from, el.offsetHeight, 240);
  } else if (a.from) { // colapsar / expandir un bloque: de su alto anterior al nuevo
    const el = document.querySelector(`[data-ex-block="${a.key}"]`);
    if (el) animateHeight(el, a.from, el.offsetHeight, a.ms);
  }
  // Al cuadro siguiente (o a los 100 ms si la página está en segundo plano y
  // no hay cuadros), salvo que otra acción ya haya fijado una animación nueva.
  const clear = () => { if (ui.anim === a) ui.anim = null; };
  requestAnimationFrame(clear);
  setTimeout(clear, 100);
}

// Resumen de fin de sesión (solo al abrirse): el número héroe cuenta desde 0
// hasta el total en 700 ms con ease-out cúbico — kilos, o los minutos si el
// héroe es la duración. Termina en el valor real aunque no haya cuadros.
function startSummaryCount() {
  const el = document.getElementById("sum-hero-val"), sum = ui.sessionSummary;
  if (!el || !sum || reducedMotion()) return;
  const hasVol = sum.volume > 0;
  const target = hasVol ? Math.round(sum.volume) : Math.max(1, Math.round(num(sum.durationSec) / 60));
  // Duración: "42" (min) o "1:05" (h) según el total, igual que durationParts, pero desde 0.
  const fmt = (v) => {
    if (hasVol) return Math.round(v).toLocaleString("es-CL");
    const m = Math.round(v);
    return target >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}` : String(m);
  };
  const final = el.textContent, t0 = performance.now(), DUR = 700;
  el.textContent = fmt(0);
  const step = (t) => {
    if (!el.isConnected) return;
    const k = Math.min(1, (t - t0) / DUR);
    el.textContent = k < 1 ? fmt(target * (1 - Math.pow(1 - k, 3))) : final;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  setTimeout(() => { if (el.isConnected) el.textContent = final; }, DUR + 200);
}

// Colapsa o expande el bloque de un ejercicio de la sesión con FLIP: de su
// alto actual al nuevo (cerrar 320 ms, abrir 280 ms). Al cerrar, la fila
// resumida aparece con opacidad (.anim-collapse).
function toggleBlock(exI) {
  const from = document.querySelector(`[data-ex-block="${exI}"]`)?.offsetHeight;
  const closing = !ui.collapsedExercises.has(exI);
  closing ? ui.collapsedExercises.add(exI) : ui.collapsedExercises.delete(exI);
  ui.anim = { kind: closing ? "collapse" : "expand", key: exI, from, ms: closing ? 320 : 280 };
  render(); // render() ya llama a persistActiveSession(): el colapso queda guardado
}

// Borrar una serie con animación (swipe o menú de serie): la fila se desliza
// 24 px a la izquierda desde donde la dejó el dedo mientras su altura baja a
// 0 (200 ms); recién entonces se quita del modelo y se redibuja.
function removeSetAnimated(exI, setI) {
  const wrap = document.querySelector(`.vt-swipe-wrap[data-ex="${exI}"][data-set="${setI}"]`);
  const row = wrap?.querySelector(".vt-set-row");
  // Se borra la serie que se tocó, no "la número N": en los 200 ms de la
  // animación pudo borrarse otra (corre los números) o terminarse la sesión.
  const sets = ui.activeSession?.exercises[exI]?.sets, target = sets?.[setI];
  const go = () => {
    const ex = ui.activeSession?.exercises.findIndex((x) => x.sets === sets) ?? -1;
    const i = sets?.indexOf(target) ?? -1;
    if (ex >= 0 && i >= 0) deleteSet(ex, i);
  };
  if (!wrap || reducedMotion()) { go(); return; }
  const dx = new DOMMatrix(getComputedStyle(row).transform).m41 || 0;
  row.style.transition = "transform 200ms var(--ease), opacity 200ms var(--ease)";
  row.style.transform = `translateX(${dx - 24}px)`;
  row.style.opacity = "0";
  animateHeight(wrap, wrap.offsetHeight, 0, 200).then(go);
}

/* ------------------------------- Diálogos accesibles ------------------------------- */
// Ayudante ÚNICO para todos los modales (hojas, confirmaciones, avisos,
// selector, formularios y el resumen de sesión). Corre al final de cada
// render(): marca el de más arriba como diálogo, deja inerte todo lo de
// atrás, mueve el foco adentro al abrir y lo devuelve al botón que lo abrió
// al cerrar. Tab queda encerrado y Escape cierra (keydown, más abajo).
const DIALOG_SEL = ".vt-player, .vt-modal-backdrop, .vt-summary-overlay, .vt-popover-backdrop";
const FOCUSABLE_SEL = 'button:not([disabled]), input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
let dialogReturnKey = null; // controlKey del botón que abrió el diálogo
let lastClickKey = null;    // controlKey del último control tocado (Safari no enfoca botones al tocarlos)

// render() reconstruye todo el DOM, así que un control se vuelve a encontrar
// por su id o por sus atributos data-* (data-a, data-id, data-kind…).
function controlKey(el) {
  if (!el || el === document.body || !el.dataset) return null;
  if (el.id) return `#${CSS.escape(el.id)}`;
  const parts = Object.entries(el.dataset).filter(([k]) => k !== "stop")
    .map(([k, v]) => `[data-${k.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())}="${CSS.escape(v)}"]`);
  return parts.length ? parts.join("") : null;
}

const focusablesIn = (root) => [...root.querySelectorAll(FOCUSABLE_SEL)].filter((x) => x.getClientRects().length);
const topDialog = () => { const all = $app.querySelectorAll(DIALOG_SEL); return all[all.length - 1] || null; };

function setupDialogs(wasOpen, prevFocusKey) {
  const layers = [...$app.querySelectorAll(DIALOG_SEL)];
  const top = layers[layers.length - 1];
  $app.querySelector(".vt-frame").inert = !!top;
  layers.forEach((l) => { l.inert = l !== top; });
  if (!top) {
    if (wasOpen && dialogReturnKey) document.querySelector(dialogReturnKey)?.focus({ preventScroll: true });
    dialogReturnKey = null;
    return;
  }
  if (!wasOpen) { dialogReturnKey = lastClickKey || prevFocusKey; lastClickKey = null; }
  // Toda hoja inferior lleva la barrita de arriba (se cierra arrastrándola, ver sheetDrag).
  // El modal centrado (.is-center) no es una hoja: sin barrita ni arrastre.
  layers.forEach((l) => { if (!l.matches(".is-center")) l.querySelector(".vt-modal")?.insertAdjacentHTML("afterbegin", '<div class="vt-grabber" aria-hidden="true"></div>'); });
  const panel = top.querySelector(".vt-modal, .vt-popover") || top;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  if (!panel.hasAttribute("aria-label")) {
    // Título de la hoja; las confirmaciones y avisos no tienen, se nombran por su mensaje.
    const title = panel.querySelector(".vt-modal-title, .vt-sum-headline, .vt-modal-form > p");
    if (title) { title.id ||= "vt-dialog-title"; panel.setAttribute("aria-labelledby", title.id); }
  }
  // Si el diálogo solo se redibujó (ej. elegir un color), el foco vuelve al
  // mismo control. Si es nuevo, al primer control que no sea un campo de
  // texto (en el teléfono, enfocar un campo abriría el teclado sin pedirlo).
  const same = wasOpen && prevFocusKey && panel.querySelector(prevFocusKey);
  const list = focusablesIn(panel);
  const target = same || list.find((x) => !x.matches("input, textarea, select")) || list[0];
  target?.focus({ preventScroll: true });
}

// Elementos con role="button" que no son <button> (el bloque del circuito en el editor): Enter y Espacio los activan.
document.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches?.('[role="button"][data-a]')) { e.preventDefault(); e.target.click(); }
});

document.addEventListener("keydown", (e) => {
  const top = topDialog();
  if (!top) return;
  if (e.key === "Escape") {
    // Misma acción que tocar el fondo (cancelar / cerrar). El resumen de
    // sesión no tiene fondo: se cierra solo con "Listo".
    if (top.matches(".vt-modal-backdrop[data-a], .vt-popover-backdrop[data-a]")) { e.preventDefault(); top.click(); }
    else if (top.matches(".vt-player") && !ui.activeSession?.player?.done) { e.preventDefault(); askConfirm("¿Salir del circuito? El avance queda guardado", closePlayer, { label: "Salir" }); }
    return;
  }
  if (e.key !== "Tab") return;
  const list = focusablesIn(top.querySelector(".vt-modal, .vt-popover") || top);
  if (!list.length) return;
  const first = list[0], last = list[list.length - 1], inside = top.contains(document.activeElement);
  if (e.shiftKey && (!inside || document.activeElement === first)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && (!inside || document.activeElement === last)) { e.preventDefault(); first.focus(); }
});

// Cerrar una hoja arrastrándola hacia abajo: desde la barrita, el encabezado
// o el cuerpo si su lista está arriba del todo (si no, el dedo scrollea la
// lista). Se cierra pasados 80 px o con un tirón rápido; si no, vuelve a su
// lugar. Cerrar = la misma acción que tocar el fondo.
const SHEET_CLOSE_PX = 80, SHEET_CLOSE_SPEED = 0.6; // px/ms
let sheetDrag = null; // { backdrop, panel, scroller, startX, startY, lastY, lastT, speed, dy, deciding, active }

document.addEventListener("touchstart", (e) => {
  sheetDrag = null;
  if (e.touches.length !== 1) return;
  const top = topDialog();
  const panel = top?.matches(".vt-modal-backdrop[data-a]:not(.is-center)") && top.querySelector(".vt-modal");
  if (!panel || !panel.contains(e.target) || e.target.closest("input, textarea, select")) return;
  const t = e.touches[0];
  sheetDrag = { backdrop: top, panel, scroller: e.target.closest(".vt-modal-body"), startX: t.clientX, startY: t.clientY,
    lastY: t.clientY, lastT: e.timeStamp, speed: 0, dy: 0, deciding: true, active: false };
}, { passive: true });

document.addEventListener("touchmove", (e) => {
  const d = sheetDrag;
  if (!d || e.touches.length !== 1) return;
  const t = e.touches[0];
  const dx = t.clientX - d.startX, dy = t.clientY - d.startY;
  if (d.deciding) {
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
    d.deciding = false;
    d.active = dy > 0 && Math.abs(dy) > Math.abs(dx) && (!d.scroller || d.scroller.scrollTop <= 0);
    if (!d.active) { sheetDrag = null; return; }
    d.panel.style.transition = "none";
  }
  e.preventDefault();
  d.dy = Math.max(0, dy);
  d.speed = (t.clientY - d.lastY) / Math.max(1, e.timeStamp - d.lastT);
  d.lastY = t.clientY; d.lastT = e.timeStamp;
  d.panel.style.transform = `translateY(${d.dy}px)`;
}, { passive: false });

function endSheetDrag() {
  const d = sheetDrag;
  sheetDrag = null;
  if (!d?.active) return;
  suppressClickUntil = Date.now() + 150; // el dedo que suelta no toca la fila que quedó debajo
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (d.dy > SHEET_CLOSE_PX || d.speed > SHEET_CLOSE_SPEED) {
    if (reduce) { d.backdrop.click(); return; }
    d.panel.style.transition = "transform 180ms ease-in";
    d.panel.style.transform = "translateY(100%)";
    setTimeout(() => (d.backdrop.isConnected ? d.backdrop : topDialog())?.click(), 180); // si hubo un render entremedio, la hoja es otra
  } else {
    d.panel.style.transition = reduce ? "" : "transform 250ms var(--ease)";
    d.panel.style.transform = "";
  }
}
document.addEventListener("touchend", endSheetDrag);
document.addEventListener("touchcancel", endSheetDrag);

/* ---------------------------------- Menú flotante ---------------------------------- */
// Componente ÚNICO para menús chicos anclados a un botón (Última vez, menú de
// serie, menús ⋯): panel en --surface-2 junto al botón que lo abrió, sobre un
// fondo atenuado que lo cierra al tocarlo. Abre hacia abajo y, si no cabe,
// hacia arriba; se alinea al borde izquierdo o derecho del botón según en qué
// mitad de la pantalla esté. Es un diálogo más para setupDialogs (foco,
// Escape, Tab, retorno del foco). `ui.popover.anchor` = controlKey del botón.
let popoverShown = false; // ya se dibujó una vez: los redibujos no repiten la animación de entrada
let popoverClosing = false;

function openPopover(el, popover) {
  ui.popover = { ...popover, anchor: controlKey(el) };
  render();
}

function popoverHTML() {
  const p = ui.popover;
  const body = { last: lastTimeMenuHTML, set: setMenuHTML, actions: actionsMenuHTML, muscles: muscleAddMenuHTML }[p.kind]?.(p) || "";
  return `<div class="vt-popover-backdrop ${popoverShown ? "" : "is-entering"}" data-a="popover-close">
    <div class="vt-popover vt-popover-${p.kind}" data-stop="1">${body}</div>
  </div>`;
}

function positionPopover() {
  const pop = document.querySelector(".vt-popover");
  if (!pop) { popoverShown = false; return; }
  const anchor = ui.popover.anchor && document.querySelector(ui.popover.anchor);
  const r = anchor ? anchor.getBoundingClientRect() : { left: innerWidth / 2, right: innerWidth / 2, top: innerHeight / 2, bottom: innerHeight / 2 };
  const GAP = 6, M = 16, w = pop.offsetWidth, h = pop.offsetHeight;
  const below = r.bottom + GAP + h <= innerHeight - M || r.top - GAP - h < M;
  const alignLeft = (r.left + r.right) / 2 < innerWidth / 2;
  const left = Math.max(M, Math.min(alignLeft ? r.left : r.right - w, innerWidth - M - w));
  const top = Math.max(M, Math.min(below ? r.bottom + GAP : r.top - GAP - h, innerHeight - M - h));
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
  pop.style.transformOrigin = `${alignLeft ? "left" : "right"} ${below ? "top" : "bottom"}`;
  popoverShown = true;
}

// Cerrar sin elegir nada (fondo, Escape): animación de salida de 100 ms.
function closePopover() {
  if (popoverClosing) return;
  popoverClosing = true;
  document.querySelector(".vt-popover-backdrop")?.classList.add("is-closing");
  setTimeout(() => { popoverClosing = false; ui.popover = null; render(); }, 100);
}

// Fila de acción de un menú: 48px, ícono 20 + texto. `danger` = rojo, con un
// divisor antes (lo agrega actionsMenuHTML).
const popRowHTML = (a, ic, label, extra = "", danger = false) =>
  `<button class="vt-pop-row ${danger ? "is-danger" : ""}" data-a="${a}" ${extra}>${icon(ic, 20)}<span>${label}</span></button>`;

/* ----------------------------- Menú de "Última vez" ----------------------------- */

// Columnas de la tabla según el tipo (mismo orden que la fila de serie).
function lastTimeColumns(type, uni) {
  const kg = (st) => num(st.weight) > 0 ? fmtNum(st.weight) : "—";
  if (type === "sprint") return [{ cap: "Metros", v: (st) => fmtNum(num(st.distance)) }, { cap: "Tiempo", v: (st) => sprintTimed(st) ? fmtSprintSecs(st.timeMs) : "—" }];
  if (type === "time") return [{ cap: "Tiempo", v: (st) => fmtClockInput(num(st.seconds)) }, { cap: "+kg", v: kg }];
  if (uni) return [{ cap: "kg", v: kg }, { cap: "Izq", v: (st) => repsL(st) }, { cap: "Der", v: (st) => repsR(st) }];
  if (type === "bodyweight") return [{ cap: "+kg", v: kg }, { cap: "Reps", v: (st) => num(st.reps) }];
  return [{ cap: "kg", v: (st) => fmtNum(st.weight) }, { cap: "Reps", v: (st) => num(st.reps) }];
}

// "Mejor serie: 22,5 kg · 8/8" — con las series efectivas (sin C/D/F, mismo
// criterio que los récords); si solo hubo de esas, con todas.
function bestSetText(sets, type, uni) {
  const eff = sets.filter((st) => !getSetType(st));
  const pool = eff.length ? eff : sets;
  const by = (f) => pool.reduce((b, st) => (f(st) > f(b) ? st : b), pool[0]);
  const w = (st) => num(st.weight);
  if (type === "sprint") { // la mejor de cada distancia
    const best = {};
    pool.filter(sprintTimed).forEach((st) => { const d = num(st.distance); if (!best[d] || num(st.timeMs) < num(best[d].timeMs)) best[d] = st; });
    return Object.values(best).map(fmtSprint).join(", ") || "sin medir";
  }
  if (type === "time") { const b = by((st) => num(st.seconds)); return `${fmtClockInput(num(b.seconds))}${w(b) > 0 ? ` · +${fmtNum(w(b))} kg` : ""}`; }
  if (uni) { const b = by((st) => w(st) * 1000 + Math.min(repsL(st), repsR(st))); return `${w(b) > 0 ? `${fmtNum(w(b))} kg · ` : ""}${repsL(b)}/${repsR(b)}`; }
  if (type === "bodyweight") {
    if (pool.some((st) => w(st) > 0)) { const b = by((st) => w(st) * 1000 + num(st.reps)); return `+${fmtNum(w(b))} kg × ${num(b.reps)}`; }
    return `${num(by((st) => num(st.reps)).reps)} reps`;
  }
  const b = by((st) => w(st) * 1000 + num(st.reps));
  return `${fmtNum(w(b))} kg × ${num(b.reps)}`;
}

// "jue 2 oct · hace 3 sem"
function lastTimeDate(iso) {
  const d = new Date(iso);
  const part = (o) => d.toLocaleDateString("es-CL", o).replace(/\.$/, "");
  return `${part({ weekday: "short" })} ${d.getDate()} ${part({ month: "short" })} · ${fmtRelDate(iso)}`;
}

function lastTimeMenuHTML(p) {
  const ex = ui.activeSession?.exercises[p.ex];
  // En la sesión de práctica del tutorial no se muestra el historial real.
  const info = ex && !ui.activeSession.practice && lastSessionFor(ex.exerciseId);
  if (!info) return `<div class="vt-pop-head"><span class="vt-pop-title">Última vez</span></div>
    <p class="vt-last-best">Sin registros anteriores</p>`;
  const type = exType(ex.exerciseId), uni = exUnilateral(ex.exerciseId);
  const cols = lastTimeColumns(type, uni);
  let n = 0;
  const rows = info.entry.sets.map((st) => {
    const t = getSetType(st);
    const label = t ? `<span class="vt-set-letter is-${t}">${typePrefix(t)}</span>` : ++n;
    return `<tr><td>${label}</td>${cols.map((c) => `<td>${c.v(st)}</td>`).join("")}<td>${setRpe(st) ?? '<span class="vt-faint">—</span>'}</td></tr>`;
  }).join("");
  return `<div class="vt-pop-head"><span class="vt-pop-title">Última vez</span><span class="vt-pop-date">${lastTimeDate(info.session.date)}</span></div>
    <table class="vt-last-table">
      <thead><tr><th>Serie</th>${cols.map((c) => `<th>${c.cap}</th>`).join("")}<th>RPE</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="vt-last-best">Mejor serie: ${bestSetText(info.entry.sets, type, uni)}</p>
    <button class="vt-pop-btn" data-a="last-use" data-ex="${p.ex}">Usar estos valores</button>`;
}

// "Agregar por nombre" (hoja de músculos): los 20 músculos; elegir uno lo
// marca como principal, o como secundario si ya era principal.
function muscleAddMenuHTML() {
  const mu = ui.exerciseModal?.muscles || { primary: [], secondary: [] };
  return (typeof MUSCLES === "undefined" ? [] : MUSCLES).map((m) => {
    const state = mu.primary.includes(m.id) ? " · principal" : mu.secondary.includes(m.id) ? " · secundario" : "";
    return `<button class="vt-pop-row" data-a="muscle-add" data-muscle="${m.id}"><span>${esc(m.label)}<small class="vt-dim">${state}</small></span></button>`;
  }).join("");
}

/* -------------------------------- Menú de serie -------------------------------- */
// Se abre al tocar el nº de serie: tipo (Normal / C / D / F; el menú sigue
// abierto), esfuerzo RPE entero 1–10 (lo guarda y cierra) y Eliminar serie
// (con el mismo deshacer del swipe).
const SET_TYPES = [
  { type: "", name: "Normal" }, { type: "warmup", big: "C", name: "Calentamiento" },
  { type: "dropset", big: "D", name: "Drop set" }, { type: "failed", big: "F", name: "Fallida" },
];

function setMenuHTML(p) {
  const sets = ui.activeSession?.exercises[p.ex]?.sets;
  const st = sets?.[p.set];
  if (!st) return "";
  const t = getSetType(st) || "";
  const normalNo = sets.slice(0, p.set).filter((x) => !getSetType(x)).length + 1; // el nº que tendría como normal
  const rpe = setRpe(st);
  const data = `data-ex="${p.ex}" data-set="${p.set}"`;
  return `<p class="vt-pop-label">Serie ${t ? typePrefix(t) : normalNo} · tipo</p>
    <div class="vt-type-grid">${SET_TYPES.map((o) => `<button class="vt-type-opt ${o.type ? `is-${o.type}` : ""} ${t === o.type ? "is-active" : ""}" data-a="settype-pick" data-keep="1" ${data} data-type="${o.type}" aria-pressed="${t === o.type}">
      <b>${o.big || normalNo}</b><span>${o.name}</span></button>`).join("")}</div>
    <p class="vt-pop-label">Esfuerzo (RPE)</p>
    <div class="vt-rpe-grid">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) =>
      `<button class="${rpe === n ? "is-active" : ""}" data-a="set-rpe" ${data} data-value="${n}" aria-pressed="${rpe === n}" aria-label="RPE ${n}">${n}</button>`).join("")}</div>
    <div class="vt-pop-sep"></div>
    ${popRowHTML("set-del", "trash", "Eliminar serie", data, true)}`;
}

// Avisa a lectores de pantalla sin mover el foco (región aria-live="polite"
// de index.html): fin del descanso, serie eliminada, etc.
function announce(msg) {
  const el = document.getElementById("sr-live");
  if (!el) return;
  el.textContent = "";
  setTimeout(() => { el.textContent = msg; }, 50);
}

// Reordenar ejercicios por arrastre (manija .vt-drag-handle), en el editor de rutina
// y en la sesión activa. Cada render() reconstruye el DOM, así que las instancias
// anteriores se destruyen y se vuelven a crear sobre los nuevos contenedores.
let sortableEditor = null;
let sortableSession = null;
let sortableCircuit = null;

// El arrastre debe verse solo vertical (es una lista, no un tablero libre).
// SortableJS (en forceFallback) mueve el "fantasma" siguiendo X e Y del dedo
// escribiendo su transform en cada pointermove/touchmove/mousemove sobre
// document. Registramos nuestro propio listener para esos mismos eventos
// DESPUÉS de que Sortable arranca el drag (SortableJS ya registró los suyos
// en ese punto), así el nuestro corre justo después del suyo en cada evento
// y reescribe la matrix con e=0 (sin desplazamiento horizontal) antes de que
// el navegador pinte el frame.
function lockGhostVerticalOnce() {
  const ghost = typeof Sortable !== "undefined" ? Sortable.ghost : null;
  if (!ghost) return;
  const t = getComputedStyle(ghost).transform;
  if (t && t !== "none") {
    const m = new DOMMatrix(t);
    ghost.style.transform = `matrix(${m.a}, ${m.b}, ${m.c}, ${m.d}, 0, ${m.f})`;
  }
}
function startGhostLock() {
  document.addEventListener("pointermove", lockGhostVerticalOnce);
  document.addEventListener("touchmove", lockGhostVerticalOnce);
  document.addEventListener("mousemove", lockGhostVerticalOnce);
}
function stopGhostLock() {
  document.removeEventListener("pointermove", lockGhostVerticalOnce);
  document.removeEventListener("touchmove", lockGhostVerticalOnce);
  document.removeEventListener("mousemove", lockGhostVerticalOnce);
}

// Aspecto del arrastre en Organizar: la fila levantada (copia que sigue al
// dedo) lleva sombra y escala; el hueco donde va a caer es una línea azul.
const SORTABLE_LOOK = {
  handle: ".vt-drag-handle",
  animation: 150,
  ghostClass: "vt-org-ghost",     // el hueco en la lista
  chosenClass: "vt-org-chosen",   // la fila mientras se mantiene tomada
  dragClass: "vt-org-lifted",     // la copia que sigue al dedo
  fallbackClass: "vt-org-lifted",
};

function mountSortables() {
  if (sortableEditor) { sortableEditor.destroy(); sortableEditor = null; }
  if (sortableSession) { sortableSession.destroy(); sortableSession = null; }
  if (sortableCircuit) { sortableCircuit.destroy(); sortableCircuit = null; }
  if (typeof Sortable === "undefined") return; // CDN aún no cargó (o sin conexión la primera vez)

  const circuitList = document.getElementById("circuit-steps");
  if (circuitList) {
    sortableCircuit = Sortable.create(circuitList, {
      ...SORTABLE_LOOK,
      forceFallback: true,
      onEnd: (evt) => {
        if (evt.oldIndex === evt.newIndex) return;
        const steps = ui.circuitSheet.draft.steps;
        const [moved] = steps.splice(evt.oldIndex, 1);
        steps.splice(evt.newIndex, 0, moved);
        render();
      },
    });
  }

  const editorList = document.getElementById("editor-exercise-list");
  if (editorList) {
    sortableEditor = Sortable.create(editorList, {
      ...SORTABLE_LOOK,
      forceFallback: true, // evita drag-and-drop nativo HTML5 (poco fiable en touch/PWA instalada)
      onStart: startGhostLock,
      onEnd: (evt) => {
        stopGhostLock();
        if (settings.vibrate) navigator.vibrate?.(10); // confirma que se soltó
        if (pinchCancelledDrag) { pinchCancelledDrag = false; render(); return; } // cortado por un pellizco: vuelve al orden de antes
        if (evt.oldIndex === evt.newIndex) return;
        // La manija (y por lo tanto el drag) solo existe en modo Organizar —
        // reordena el borrador, nunca el array real directamente.
        const before = supersetGroups(ui.exerciseEditDraft);
        const [moved] = ui.exerciseEditDraft.splice(evt.oldIndex, 1);
        ui.exerciseEditDraft.splice(evt.newIndex, 0, moved);
        normalizeLinks(ui.exerciseEditDraft, before);
        render();
      },
    });
  }

  const sessionList = document.getElementById("session-exercise-list");
  if (sessionList) {
    sortableSession = Sortable.create(sessionList, {
      ...SORTABLE_LOOK,
      forceFallback: true,
      onStart: startGhostLock,
      onEnd: (evt) => {
        stopGhostLock();
        if (settings.vibrate) navigator.vibrate?.(10); // confirma que se soltó
        if (pinchCancelledDrag) { pinchCancelledDrag = false; render(); return; }
        if (evt.oldIndex === evt.newIndex) return;
        const before = supersetGroups(ui.exerciseEditDraft);
        const [moved] = ui.exerciseEditDraft.splice(evt.oldIndex, 1);
        ui.exerciseEditDraft.splice(evt.newIndex, 0, moved);
        normalizeLinks(ui.exerciseEditDraft, before);
        render();
      },
    });
  }
}

/* --------------------------------- Vista Rutinas -------------------------------- */

// Una rutina = una fila: texto a la izquierda, botón redondo de Iniciar a la
// derecha. Editar / Duplicar / Mover / Eliminar viven en la hoja del ⋯
// (actionSheetHTML), no como íconos sueltos.
function routineRowHTML(r, map, lastUsed, practice = false) {
  const last = lastUsed(r.id);
  const n = r.exercises.length;
  const names = r.exercises.map((re) => itemName(re, map));
  return `<div class="vt-routine-row">
    <div class="vt-routine-text">
      <div class="vt-routine-head">
        <h2 class="vt-routine-name">${esc(r.name) || "Sin nombre"}</h2>
        ${practice ? "" : `<button class="vt-more-btn" data-a="sheet-open" data-kind="routine" data-id="${esc(r.id)}" aria-label="Más opciones">${icon("more", 18)}</button>`}
      </div>
      <p class="vt-routine-meta">${sepJoin([`${n} ejercicio${n !== 1 ? "s" : ""}`, last ? `última vez ${fmtDateShort(last)}` : "sin usar"])}</p>
      ${names.length ? `<p class="vt-routine-exs">${sepJoin(names.map(esc))}</p>` : ""}
      ${hasWeeks(r) && !r.folderId ? weekStepperHTML([r], `data-id="${esc(r.id)}"`) : ""}
    </div>
    <button class="vt-play-btn" data-a="routine-start" data-id="${esc(r.id)}" aria-label="Iniciar">${icon("playFill", 18)}</button>
  </div>`;
}

function routinesHTML() {
  const map = exMap();
  const lastUsed = (rid) => { const s = sessions.find((s) => s.routineId === rid); return s ? s.date : null; };
  const listHTML = (list) => `<div class="vt-routine-list">${list.map((r) => routineRowHTML(r, map, lastUsed)).join("")}</div>`;

  const folderIds = new Set(routineFolders.map((f) => f.id));
  const loose = routines.filter((r) => !r.folderId || !folderIds.has(r.folderId));
  const looseHTML = loose.length ? listHTML(loose) : "";

  const foldersHTML = routineFolders.map((f) => {
    const inFolder = routines.filter((r) => r.folderId === f.id);
    // openFolders persiste en settings — por defecto (array vacío) todas colapsadas.
    const collapsed = !(settings.openFolders || []).includes(f.id);
    return `<div class="vt-folder" data-fold="${esc(f.id)}">
      <div class="vt-folder-head-row">
        <button class="vt-folder-toggle" data-a="folder-toggle" data-id="${esc(f.id)}">
          ${icon(collapsed ? "chevDown" : "chevUp", 16)}
          <span class="vt-group-title">${esc(f.name)}</span>
          <span class="vt-folder-count">${inFolder.length} rutina${inFolder.length !== 1 ? "s" : ""}</span>
        </button>
        <button class="vt-more-btn" data-a="sheet-open" data-kind="folder" data-id="${esc(f.id)}" aria-label="Opciones de carpeta">${icon("more", 18)}</button>
      </div>
      ${!collapsed && inFolder.some(hasWeeks) ? weekStepperHTML(inFolder.filter(hasWeeks), `data-folder="${esc(f.id)}"`) : ""}
      ${collapsed ? "" : (inFolder.length
        ? listHTML(inFolder)
        : `<p class="vt-muted vt-folder-empty">Sin rutinas todavía — abre el menú de una rutina y elige "Mover a carpeta".</p>`)}
    </div>`;
  }).join("");

  // Tutorial: la rutina de práctica (solo en memoria) va arriba de todo, fuera
  // de las carpetas, y reemplaza al estado vacío.
  const practiceHTML = tutorial ? `<div class="vt-routine-list">${routineRowHTML(PRACTICE_ROUTINE, map, () => null, true)}</div>` : "";
  const body = practiceHTML + (routines.length === 0 && routineFolders.length === 0
    ? (tutorial ? "" : emptyHTML("Todavía no hay rutinas por acá",
        "Creemos la primera — sin límite de cuántas puedes guardar, aunque las cambies cada mes.",
        `<button class="vt-btn-primary" data-a="routine-new">Crear rutina</button>`))
    : looseHTML + foldersHTML);

  const html = `
    <header class="vt-header">
      ${tabHeaderHTML("Rutinas")}
      <div class="vt-head-actions">
        <button class="vt-btn-icon" data-a="folder-new" aria-label="Nueva carpeta">${icon("folder", 24)}</button>
        <button class="vt-btn-icon" data-a="routine-new" aria-label="Nueva rutina">${icon("plus", 24)}</button>
      </div>
    </header>
    <button class="vt-btn-outline vt-flex-center vt-free-btn" data-a="train-free">${icon("plus", 18)} Sesión libre</button>
    ${body}`;
  const reminder = backupReminderText();
  const banner = !reminder ? "" : `<div class="vt-banner">
      <span>${reminder}</span>
      <button class="vt-banner-action" data-a="export">Exportar</button>
      <button class="vt-banner-close" data-a="backup-snooze" aria-label="Recordar más tarde">${icon("x", 16)}</button>
    </div>`;
  return banner + html;
}

// Menús ⋯ que van como menú flotante (acciones cortas, sin subtítulo).
// Exportar, Compartir rutina y Borrar datos personales siguen como hoja
// inferior (actionSheetHTML): llevan un subtítulo por opción.
const MENU_KINDS = new Set(["live", "editor", "routine", "folder", "session", "exercise", "circuit", "savedcircuit"]);

// Contenido del menú flotante de un ⋯. Cada fila dispara la acción de
// siempre (routine-edit, folder-del, etc.); el click handler cierra el menú
// antes. Antes de la primera acción destructiva va un divisor.
function actionsMenuHTML(p) {
  const id = p.id ?? "";
  const r = (a, ic, label, danger, extra = "") => ({ html: popRowHTML(a, ic, label, `data-id="${esc(id)}" ${extra}`, danger), danger });
  const rows = {
    live: [r("exercise-editmode-toggle", "grip", "Organizar ejercicios"), r("picker-open", "plus", "Agregar ejercicio", false, 'data-ctx="session"'),
      r("session-discard", "trash", "Descartar sesión", true)],
    editor: [r("exercise-editmode-toggle", "grip", "Organizar ejercicios")],
    routine: [r("routine-edit", "pencil", "Editar"), r("routine-dup", "copy", "Duplicar"), r("sheet-open", "share", "Compartir", false, 'data-kind="share"'),
      r("routine-move", "folder", "Mover a carpeta"), r("routine-del", "trash", "Eliminar", true)],
    folder: [r("folder-edit", "pencil", "Renombrar"),
      ...(settings.exerciseGuides ? [r("folder-share", "share", "Compartir carpeta")] : []),
      r("folder-del", "trash", "Eliminar", true)],
    session: [r("session-edit", "pencil", "Corregir series"), r("hist-del", "trash", "Eliminar", true)],
    exercise: [r("ex-edit", "pencil", "Editar"), r("ex-del", "trash", "Eliminar", true)],
    exname: [r("ex-edit", "pencil", "Editar ejercicio"), r("exname-detail", "barbell", "Ver detalle")],
    circuit: [r("circuit-edit", "pencil", "Editar circuito"), r("circuit-save-template", "download", "Guardar en mis circuitos"),
      r("circuit-del", "trash", "Eliminar", true)],
    savedcircuit: [r("library-edit", "pencil", "Editar"), r("library-dup", "copy", "Duplicar"), r("saved-circuit-rename", "pencil", "Renombrar"), r("saved-circuit-del", "trash", "Eliminar", true)],
  }[p.sheet] || [];
  const firstDanger = rows.findIndex((x) => x.danger);
  return rows.map((x, i) => (i === firstDanger && i > 0 ? '<div class="vt-pop-sep"></div>' : "") + x.html).join("");
}

// Hoja inferior de los ⋯ que necesitan subtítulo por opción: Exportar,
// Compartir una rutina y Borrar datos personales. Sin ✕: ya tienen barrita,
// fondo y Escape para cerrar.
function actionSheetHTML() {
  const { kind, id } = ui.actionSheet;
  let title, rows;
  if ((kind === "share" || kind === "share-folder") && ui.actionSheet.media) {
    // Antes de compartir algo con imágenes: con ellas (solo como archivo) o sin.
    const { n, bytes } = ui.actionSheet.media;
    const mb = (bytes / 1048576).toLocaleString("es-CL", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const opt = (w, ic, label, sub) => `<button class="vt-modal-row" data-a="share-media" data-with="${w}" data-kind="${kind}" data-id="${esc(id)}">
      ${icon(ic, 16)}<span class="vt-modal-row-text">${label}<small>${sub}</small></span></button>`;
    title = `Compartir "${kind === "share" ? routines.find((r) => r.id === id)?.name : routineFolders.find((f) => f.id === id)?.name}"`;
    rows = opt("1", "download", `Con imágenes (${n} · ${mb} MB)`, "Como archivo .json, con las imágenes de cómo se hace")
      + opt("0", "note", "Solo texto", "Sin imágenes: como mensaje o como archivo");
  } else if (kind === "share" || kind === "share-folder") {
    // Compartir UNA rutina o una carpeta: como texto (mensaje para pegar) o como archivo.
    const a = kind === "share" ? "routine-share" : "folder-share-go";
    const opt = (mode, ic, label, sub) => `<button class="vt-modal-row" data-a="${a}" data-mode="${mode}" data-id="${esc(id)}">
      ${icon(ic, 16)}<span class="vt-modal-row-text">${label}<small>${sub}</small></span></button>`;
    title = `Compartir "${kind === "share" ? routines.find((r) => r.id === id)?.name || "rutina" : routineFolders.find((f) => f.id === id)?.name || "carpeta"}"`;
    rows = opt("text", "note", "Como texto", "Un mensaje para WhatsApp; el otro lo copia y lo pega en VB Prep")
      + opt("file", "download", "Como archivo", "Un .json para importar desde Ajustes");
  } else if (kind === "reset") {
    // Borrado de datos personales: entrenamientos y 1RM. Rutinas, ejercicios
    // y grupos no se tocan. Cada opción confirma antes (reset-pick).
    const nSes = sessions.length, nRM = exercises.filter((e) => num(e.oneRM) > 0).length;
    const opt = (k, label, n, sub) => `<button class="vt-modal-row vt-modal-row-danger" data-a="reset-pick" data-kind="${k}" ${n ? "" : "disabled"}>
      ${icon("trash", 16)}<span class="vt-modal-row-text">${label}<small>${n ? sub : "No hay nada que borrar"}</small></span></button>`;
    title = "Borrar datos personales";
    const nImg = mediaKeys?.size || 0, nCir = circuits.length;
    rows = opt("sessions", "Entrenamientos", nSes, `Las ${nSes} sesiones del historial, con sus récords y gráficos`)
      + opt("onerm", "1RM", nRM, `El 1RM guardado de ${nRM} ejercicio${nRM !== 1 ? "s" : ""}`)
      + (settings.exerciseGuides ? opt("media", "Imágenes de ejercicios", nImg, `Las ${nImg} imágenes de cómo se hace; los pasos no se tocan`) : "")
      + (nCir ? opt("circuits", "Circuitos guardados", nCir, `Las ${nCir} plantillas para reusar; las rutinas no cambian`) : "");
  } else {
    title = "Exportar";
    rows = EXPORT_KINDS.map((k) => `<button class="vt-modal-row" data-a="export-pick" data-kind="${k.id}">
      ${icon(k.ic, 16)}<span class="vt-modal-row-text">${k.label}<small>${k.sub}</small></span></button>`).join("");
  }
  return `
    <div class="vt-modal-backdrop" data-a="sheet-close">
      <div class="vt-modal" data-stop="1">
        <div class="vt-modal-head">
          <h2 class="vt-modal-title vt-modal-title-free">${esc(title)}</h2>
        </div>
        <div class="vt-modal-body">${rows}</div>
      </div>
    </div>`;
}

function folderModalHTML() {
  const m = ui.folderModal;
  return `
    <div class="vt-modal-backdrop" data-a="folder-modal-cancel">
      <div class="vt-modal" data-stop="1">
        <div class="vt-modal-head">
          <h2 class="vt-modal-title">${m.id ? "Renombrar carpeta" : "Nueva carpeta"}</h2>
          <button class="vt-btn-ghost" data-a="folder-modal-cancel" aria-label="Cerrar">${icon("x", 18)}</button>
        </div>
        <div class="vt-modal-form">
          <label>Nombre
            <input type="text" class="vt-input" id="fold-name" value="${esc(m.name)}" placeholder="Ej: Junio 2026" autocomplete="off">
          </label>
        </div>
        <div class="vt-modal-actions">
          <button class="vt-btn-primary" data-a="folder-modal-save">Guardar</button>
        </div>
      </div>
    </div>`;
}

function pasteJsonModalHTML() {
  return `
    <div class="vt-modal-backdrop" data-a="paste-json-cancel">
      <div class="vt-modal" data-stop="1">
        <div class="vt-modal-head">
          <h2 class="vt-modal-title">Pegar para importar</h2>
          <button class="vt-btn-ghost" data-a="paste-json-cancel" aria-label="Cerrar">${icon("x", 18)}</button>
        </div>
        <div class="vt-modal-form">
          <textarea class="vt-input vt-textarea" id="paste-json-text" rows="8"
            placeholder="Pega acá el mensaje de una rutina compartida, o el contenido de un respaldo" autocomplete="off"></textarea>
        </div>
        <div class="vt-modal-actions">
          <button class="vt-btn-primary" data-a="paste-json-import">Importar</button>
        </div>
      </div>
    </div>`;
}

function moveRoutineHTML() {
  return `
    <div class="vt-modal-backdrop" data-a="move-close">
      <div class="vt-modal" data-stop="1">
        <div class="vt-modal-head">
          <h2 class="vt-modal-title">Mover a carpeta</h2>
          <button class="vt-btn-ghost" data-a="move-close" aria-label="Cerrar">${icon("x", 18)}</button>
        </div>
        <div class="vt-modal-body">
          <button class="vt-modal-row" data-a="move-pick" data-folder="">${icon("x", 15)} Sin carpeta</button>
          ${routineFolders.map((f) => `<button class="vt-modal-row" data-a="move-pick" data-folder="${esc(f.id)}">${icon("folder", 15)} ${esc(f.name)}</button>`).join("")}
          <button class="vt-modal-row vt-modal-add" data-a="move-new-folder">${icon("plus", 16)} Nueva carpeta</button>
        </div>
      </div>
    </div>`;
}

/* -------------------------------- Editor de rutina ------------------------------- */

// Abre el editor sobre una copia de la rutina y guarda una foto del estado
// inicial, para saber al salir si hay cambios sin guardar (editorIsDirty).
function openEditor(routine) {
  if (routine.weeks) routine.weeks = deepClone(routine.weeks); // copia: lo que no se guarda no toca la rutina
  ui.editingRoutine = routine;
  ui.editorHomeWeek = routine.week ?? 0;
  ui.editorSnapshot = editorState();
  ui.editorOpenNotes = new Set();
}
const editorState = () => { // mirar otra semana no es un cambio: se compara como lista completa
  const r = ui.editingRoutine;
  return JSON.stringify([r.name, hasWeeks(r) ? r.weeks.map((w, i) => [!!w.deload, i === r.week ? r.exercises : w.exercises]) : r.exercises]);
};
const editorIsDirty = () => !!ui.editingRoutine && editorState() !== ui.editorSnapshot;

// Sale del editor (flecha atrás o cambio de pestaña): si hay cambios sin
// guardar pregunta antes de descartarlos; si no, sigue directo.
function leaveEditor(next) {
  const go = () => {
    ui.editingRoutine = null;
    ui.exerciseEditMode = false; ui.exerciseEditDraft = null; ui.selectedExercises.clear();
    next();
  };
  if (editorIsDirty()) askConfirm("Tienes cambios sin guardar en esta rutina. ¿Descartarlos?", go, { label: "Descartar cambios", danger: true });
  else go();
}

// Columnas de objetivos del editor según el tipo — mismo lenguaje que la fila
// de serie (encabezado en mayúscula + valores sin caja). La columna de carga
// cambia de campo en modo %1RM. Unilateral usa las de su tipo.
function targetColumns(type, isPct) {
  const load = type === "time" ? { cap: "+kg", field: "targetWeight", step: 2.5 }
    : isPct ? { cap: "%1RM", field: "targetPercent", step: 5, def: 70, toggle: true }
    : { cap: type === "bodyweight" ? "+kg" : "kg", field: "targetWeight", step: 2.5, toggle: true };
  return [
    { cap: "Series", field: "targetSets", step: 1 },
    type === "time" ? { cap: "Tiempo", field: "targetSeconds", clock: true, def: 30 } : { cap: "Reps", field: "targetReps", step: 1 },
    load,
    { cap: "Desc.", field: "restSeconds", step: 15 },
  ];
}

// Nota del ítem en el editor: abierta, guardada o el enlace para agregarla.
const editorNoteHTML = (it, idx) => ui.editorOpenNotes.has(idx)
  ? `<textarea class="vt-note-input" rows="2" placeholder="Nota (ej: profunda, subir altura)"
      data-i="editor-note" data-idx="${idx}" autocomplete="off">${esc(it.note || "")}</textarea>`
  : `<button class="vt-note-link" data-a="editor-note-open" data-idx="${idx}">${it.note ? esc(it.note) : "+ Nota"}</button>`;

// Sprint en el editor: una fila por distancia ("4 × 20 m al 95 %").
function sprintEditorBlockHTML(it, idx, ex, lbl) {
  if (!sprintBlocks(it).length) it.sprints = [{ sets: 4, distance: 20 }];
  const inp = (b, i, f, cap, ph = "") => `<input type="number" inputmode="numeric" min="0" class="vt-input vt-num vt-set-input vt-col-val" value="${num(b[f]) > 0 ? num(b[f]) : ""}" placeholder="${ph}"
    data-i="editor-sprint" data-idx="${idx}" data-b="${i}" data-field="${f}" aria-label="${cap}" autocomplete="off" name="f_sp_${f}_${idx}_${i}">`;
  return `<div class="vt-block vt-sprint ${lbl && !lbl.isLast ? "vt-linked-next" : ""}" data-block-idx="${idx}">
    <div class="vt-block-body">
      <div class="vt-card-top"><h2>${lbl ? `<span class="vt-ss-badge">${lbl.letter}${lbl.pos}</span>` : ""}${exNameBtnHTML(it.exerciseId, ex?.name, "editor", idx)}${infoBtnHTML(it.exerciseId, ex?.name || "", "editor", idx)}</h2></div>
      <div class="vt-sets vt-targets">
        <div class="vt-set-caps">${["Sprints", "Metros", "Esfuerzo %"].map((x) => `<span class="vt-cap vt-col-val">${x}</span>`).join("")}<span class="vt-col-check"></span></div>
        ${it.sprints.map((b, i) => `<div class="vt-set-row">${inp(b, i, "sets", "Sprints")}${inp(b, i, "distance", "Metros")}${inp(b, i, "effort", "Esfuerzo en %, opcional", "—")}
          ${it.sprints.length > 1 ? `<button class="vt-btn-ghost vt-col-check" data-a="editor-sprint-del" data-idx="${idx}" data-b="${i}" aria-label="Quitar distancia">${icon("x", 16)}</button>` : `<span class="vt-col-check"></span>`}</div>`).join("")}
      </div>
      <div class="vt-sprint-foot">
        <button class="vt-add-set" data-a="editor-sprint-add" data-idx="${idx}">${icon("plus", 14)} Otra distancia</button>
        <label>Descanso <input type="number" inputmode="numeric" min="0" step="15" class="vt-input vt-num vt-set-input" value="${num(it.restSeconds) > 0 ? num(it.restSeconds) : ""}" placeholder="0" data-i="editor-target" data-field="restSeconds" data-idx="${idx}" aria-label="Descanso en segundos" autocomplete="off" name="f_rest_${idx}"> s</label>
      </div>
      ${editorNoteHTML(it, idx)}
    </div>
  </div>`;
}

// Semanas en el editor: se elige cuál se ve y se edita. Guardar no cambia la
// semana en que va la persona (ui.editorHomeWeek).
function editorWeeksHTML(r) {
  if (!hasWeeks(r)) return `<button class="vt-text-btn vt-weeks-start" data-a="editor-weeks-start">${icon("plus", 16)} Usar semanas (para un ciclo)</button>`;
  return `<div class="vt-weeks">
    <div class="vt-weeks-row" role="group" aria-label="Semana que editas">${r.weeks.map((w, i) => `<button class="${i === r.week ? "is-active" : ""}" data-a="editor-week" data-n="${i}" aria-pressed="${i === r.week}" aria-label="Semana ${i + 1}">${i + 1}</button>`).join("")}
      <button data-a="editor-week-add" aria-label="Agregar semana, copiando la que ves">${icon("plus", 16)}</button></div>
    <div class="vt-weeks-foot"><span><b>Semana ${r.week + 1}</b> de ${r.weeks.length}</span>
      <label>Descarga <input type="checkbox" class="vt-switch" data-c="editor-week-deload" ${r.weeks[r.week].deload ? "checked" : ""} autocomplete="off"></label>
      <button class="vt-text-btn" data-a="editor-week-del">Quitar</button></div>
  </div>`;
}

function editorHTML() {
  if (ui.exerciseEditMode) return organizeViewHTML("editor-exercise-list");
  const r = ui.editingRoutine;
  const map = exMap();
  const list = r.exercises;
  const ssLabels = computeSupersetLabels(list);
  return `
    <header class="vt-header">
      <div class="vt-header-brand vt-grow">
        <button class="vt-btn-icon" data-a="editor-cancel" aria-label="Volver">${icon("back", 24)}</button>
        <div class="vt-detail-title vt-grow">
          <p class="vt-eyebrow">${r.isNew ? "Nueva rutina" : "Editar rutina"}</p>
          <input type="text" class="vt-session-name-input" placeholder="Nombre de la rutina"
            value="${esc(r.name)}" data-i="editor-name" autocomplete="off">
        </div>
      </div>
      <button class="vt-more-btn" data-a="sheet-open" data-kind="editor" aria-label="Opciones de la rutina">${icon("more", 20)}</button>
    </header>
    ${editorWeeksHTML(r)}
    <div class="vt-list" id="editor-exercise-list">
      ${list.map((it, idx) => {
        if (isCircuit(it)) return circuitBlockHTML(it, idx, "editor");
        const ex = map[it.exerciseId];
        const lbl = ssLabels[idx];
        const t = ex?.type || "weight";
        const isPct = !noLoad(t) && it.loadMode === "percent";
        const oneRM = num(map[it.exerciseId]?.oneRM);
        if (t === "sprint") return sprintEditorBlockHTML(it, idx, ex, lbl);
        const cols = targetColumns(t, isPct);
        // El encabezado de la columna de carga ES el selector KG / %1RM (la
        // opción activa nombra la columna). En tiempo no hay modo %.
        const caps = cols.map((c) => !c.toggle ? `<span class="vt-cap vt-col-val">${c.cap}</span>`
          : `<span class="vt-col-val vt-pills vt-cap-toggle">
              <button class="${!isPct ? "is-active" : ""}" data-a="editor-loadmode" data-idx="${idx}" data-mode="kg" aria-pressed="${!isPct}">${t === "bodyweight" ? "+kg" : "kg"}</button>
              <button class="${isPct ? "is-active" : ""}" data-a="editor-loadmode" data-idx="${idx}" data-mode="percent" aria-pressed="${isPct}">%1RM</button>
            </span>`).join("");
        const fields = cols.map((c) => {
          const v = it[c.field] ?? c.def ?? 0;
          const attrs = c.clock
            ? `type="text" inputmode="numeric" value="${fmtClockInput(num(v))}"`
            : `type="number" inputmode="decimal" value="${num(v)}" step="${c.step}"`;
          return `<input class="vt-input vt-num vt-set-input vt-col-val" ${attrs}
            data-i="editor-target" data-field="${c.field}" data-idx="${idx}" aria-label="${c.cap}"
            autocomplete="off" autocorrect="off" spellcheck="false" name="f_${c.field}_${idx}">`;
        }).join("");
        const calc = !isPct ? "" : `<p class="vt-muted-sm vt-target-calc ${oneRM > 0 ? "" : "is-missing"}" id="pct-calc-${idx}">${oneRM > 0
          ? `= ${fmtNum(pctKg(oneRM, it.targetPercent ?? 70))} kg (1RM ${fmtNum(oneRM)} kg)`
          : "Falta el 1RM: defínelo en el detalle del ejercicio (pestaña Ejercicios)"}</p>`;
        const note = editorNoteHTML(it, idx);
        return `<div class="vt-block ${lbl && !lbl.isLast ? "vt-linked-next" : ""}" style="border-left-color:${blockAccentColor(ex, lbl)}" data-block-idx="${idx}">
          <div class="vt-block-body">
            <div class="vt-card-top">
              <h2>${lbl ? `<span class="vt-ss-badge">${lbl.letter}${lbl.pos}</span>` : ""}${exNameBtnHTML(it.exerciseId, ex?.name, "editor", idx)}${infoBtnHTML(it.exerciseId, ex?.name || "", "editor", idx)}</h2>
            </div>
            <div class="vt-sets vt-targets">
              <div class="vt-set-caps">${caps}</div>
              <div class="vt-set-row">${fields}</div>
            </div>
            ${calc}
            ${note}
          </div>
        </div>`;
      }).join("")}
    </div>
    <button class="vt-btn-outline vt-flex-center" data-a="picker-open" data-ctx="editor">${icon("plus", 18)} Agregar ejercicio</button>
    <div class="vt-sticky-footer">
      <button class="vt-btn-primary vt-full" data-a="editor-save">Guardar rutina</button>
    </div>`;
}

/* --------------------------------- Vista Entrenar -------------------------------- */

// Un ejercicio está "completo" cuando todas sus series NO calentamiento
// tienen done=true y hay al menos una (drop set/fallida sí cuentan acá,
// solo calentamiento queda afuera).
function isExerciseComplete(e) {
  if (isCircuit(e)) return !!e.log?.completed;
  const effective = e.sets.filter((st) => getSetType(st) !== "warmup");
  return effective.length > 0 && effective.every((st) => st.done);
}

function trainActiveHTML() {
  if (ui.exerciseEditMode) return organizeViewHTML("session-exercise-list");
  const s = ui.activeSession;
  const map = histMap(); // un ejercicio eliminado a mitad de la sesión conserva su nombre y su tipo
  const vol = sessionVolume(s, true);
  const list = s.exercises;
  const ssLabels = computeSupersetLabels(list);

  return `
    <header class="vt-header vt-header-sticky vt-live-head">
      <div class="vt-live-title">
        <p class="vt-eyebrow">${fmtDate(s.date)}${s.week ? `, semana ${num(s.week)}` : ""}</p>
        ${s.routineId === null
          ? `<input type="text" class="vt-session-name-input" value="${esc(s.routineName)}" data-i="session-name" aria-label="Nombre de la sesión" autocomplete="off">`
          : `<h1 class="vt-header-title-sm">${esc(s.routineName)}</h1>`}
      </div>
      <div class="vt-live-score">
        <span class="vt-scoreboard"><span id="live-clock">${fmtClock((Date.now() - new Date(s.date).getTime()) / 1000)}</span><small>Tiempo</small></span>
        <span class="vt-scoreboard"><span id="live-vol">${Math.round(vol).toLocaleString("es-CL")}</span> kg<small>Volumen</small></span>
      </div>
      <div class="vt-head-actions vt-live-actions">
        <button class="vt-more-btn" data-a="sheet-open" data-kind="live" aria-label="Opciones de la sesión">${icon("more", 20)}</button>
        <button class="vt-more-btn" data-a="session-minimize" aria-label="Minimizar sesión">${icon("chevDown", 20)}</button>
      </div>
    </header>
    <div class="vt-list" id="session-exercise-list">
      ${list.map((e, exIdx) => {
        if (isCircuit(e)) return circuitBlockHTML(e, exIdx, "live");
        const ex = map[e.exerciseId];
        const lbl = ssLabels[exIdx];

        const t = ex?.type || "weight";
        const uni = !!ex?.unilateral;
        const prior = priorStats(e.exerciseId);
        const complete = isExerciseComplete(e);
        // En la práctica del tutorial no hay récords: nada se compara con el historial.
        const prs = ui.activeSession.practice ? e.sets.map(() => false) : prFlags(t, e.sets, prior, uni);
        const anyPR = prs.some(Boolean);
        const accent = blockAccentColor(ex, lbl);

        if (ui.collapsedExercises.has(exIdx)) {
          return `<div class="vt-block ${sprintCls(t)} ${lbl && !lbl.isLast ? "vt-linked-next" : ""} ${isAnim("collapse", exIdx) ? "anim-collapse" : ""}" style="border-left-color:${accent}" data-ex-block="${exIdx}">
            <button type="button" class="vt-collapsed-row" data-a="ex-toggle-collapse" data-ex="${exIdx}">
              <span class="vt-collapsed-name">${esc(ex?.name || "(eliminado)")}</span>
              ${complete ? `<span class="vt-collapsed-check">${icon("check", 12)}</span>` : ""}
              ${anyPR ? `<span class="vt-pr" title="¡PR!">${icon("trophy", 14)}</span>` : ""}
              ${icon("chevDown", 16)}
            </button>
          </div>`;
        }

        const last = lastSetsFor(e.exerciseId);
        return `<div class="vt-block ${sprintCls(t)} ${lbl && !lbl.isLast ? "vt-linked-next" : ""}" style="border-left-color:${accent}" data-block-idx="${exIdx}" data-ex-block="${exIdx}">
          <div class="vt-block-body">
            <div class="vt-card-top">
              <h2>${lbl ? `<span class="vt-ss-badge">${lbl.letter}${lbl.pos}</span>` : ""}${exNameBtnHTML(e.exerciseId, ex?.name, "live", exIdx)}${infoBtnHTML(e.exerciseId, ex?.name || "", "live", exIdx)}${e.target?.percent ? `<span class="vt-badge" style="margin-left:var(--sp-2)">@${e.target.percent}%</span>` : ""}</h2>
            </div>
            ${e.note ? `<p class="vt-coach-note">${esc(e.note)}</p>` : ""}
            <div class="vt-ex-meta">
              ${last || ui.activeSession.practice ? `<button class="vt-last-btn ${ui.popover?.kind === "last" && ui.popover.ex === exIdx ? "is-open" : ""}" data-a="last-open" data-ex="${exIdx}" aria-haspopup="dialog">${icon("history", 18)} Última vez</button>` : ""}
              <div class="vt-ex-tools">
                <span class="vt-rest-mini" title="Descanso">${icon("timer", 14)}
                  <label class="vt-rest-field"><input type="number" inputmode="numeric" class="vt-input vt-num" min="0" step="15"
                    value="${num(e.restSeconds) > 0 ? num(e.restSeconds) : ""}" placeholder="0"
                    data-i="ex-rest" data-ex="${exIdx}" aria-label="Descanso en segundos"
                    autocomplete="off" autocorrect="off" spellcheck="false" name="f_exrest_${exIdx}"><span aria-hidden="true">s</span></label>
                </span>
                <button class="vt-btn-ghost ${e.sessionNote ? "has-note" : ""}" data-a="session-note-toggle" data-ex="${exIdx}" aria-label="Nota del ejercicio${e.sessionNote ? " (tiene nota)" : ""}" aria-expanded="${ui.openExNotes.has(exIdx)}" aria-pressed="${!!e.sessionNote}">${icon("note", 15)}</button>
                <button class="vt-btn-ghost" data-a="ex-toggle-collapse" data-ex="${exIdx}" aria-label="Colapsar ejercicio">${icon("chevUp", 16)}</button>
              </div>
            </div>
            ${ui.openExNotes.has(exIdx) ? `<input type="text" class="vt-input" style="margin:0 0 var(--sp-2)" placeholder="Nota de este ejercicio hoy…" value="${esc(e.sessionNote || "")}" data-i="session-note" data-ex="${exIdx}" aria-label="Nota de este ejercicio hoy" autocomplete="off">` : ""}
            ${t !== "sprint" ? "" : `<div class="vt-pills vt-surface" role="group" aria-label="Superficie">${Object.entries(SURFACES).map(([k, l]) => { const on = !!e.sets.length && surfaceOf(e.sets[e.sets.length - 1]) === k; return `<button class="${on ? "is-active" : ""}" data-a="sprint-surface" data-ex="${exIdx}" data-surface="${k}" aria-pressed="${on}">${l}</button>`; }).join("")}</div>`}
            <div class="vt-sets">
              ${e.sets.length ? setCapsHTML(t, uni) : ""}
              ${(() => {
                const drops = t === "sprint" ? sprintDrops(e.sets).drops : [];
                let n = 0; // las efectivas se numeran 1..n; C/D/F muestran su letra
                return e.sets.map((st, setIdx) => {
                  const stype = getSetType(st);
                  const label = stype === "warmup" ? "C" : stype === "dropset" ? "D" : stype === "failed" ? "F" : String(++n);
                  return setRowHTML(t, st, exIdx, setIdx, prs[setIdx], label, uni, drops[setIdx] ?? null);
                }).join("");
              })()}
            </div>
            ${t === "sprint" && sprintDrops(e.sets).cut ? `<p class="vt-sprint-cut" role="status">Dos sprints seguidos más de ${SPRINT_DROP * 100} % más lentos que tu mejor de hoy. Buen momento para cortar.</p>` : ""}
            <button class="vt-add-set" data-a="set-add" data-ex="${exIdx}">${icon("plus", 14)} Agregar ${t === "sprint" ? "sprint" : "serie"}</button>
          </div>
        </div>`;
      }).join("")}
    </div>
    <button class="vt-btn-outline vt-flex-center" data-a="picker-open" data-ctx="session">${icon("plus", 18)} Agregar ejercicio</button>
    <div class="vt-sticky-footer">
      <button class="vt-btn-primary vt-full vt-flex" data-a="session-finish">${icon("check", 18)} Finalizar sesión</button>
    </div>`;
}

// Plantilla ÚNICA de columnas de valor por tipo de ejercicio. La usan el
// encabezado (setCapsHTML) y la fila (setRowHTML), así los dos quedan
// alineados por construcción: mismas columnas, mismas clases .vt-col-*
// (anchos en estilos.css, ver .vt-sets). Alrededor de estas columnas van
// siempre, fijas: [nº] a la izquierda (con el RPE "@8" debajo, si hay) y [✓] a la derecha.
//   {cap, f}   → columna de valor (flex:1), f = campo de la serie
//   {x: true}  → el "×" entre kg y reps
//   {timer: true} → botón de cronómetro
//   {pr: true} → lugar fijo del trofeo en las filas angostas (unilateral y
//                tiempo): ahí un valor de 3 cifras llegaba hasta el trofeo
//                flotante, así que se le reserva su columna (vacía sin PR)
function setColumns(type, unilateral) {
  if (type === "sprint") return [{ cap: "metros", f: "distance" }, { cap: "tiempo", f: "timeMs" }, { drop: true }];
  if (type === "time") return [{ cap: "tiempo", f: "seconds" }, { cap: "+kg", f: "weight" }, { pr: true }, { timer: true }];
  if (unilateral) return [{ cap: "kg", f: "weight" }, { cap: "izq", f: "repsL" }, { cap: "der", f: "repsR" }, { pr: true }];
  if (type === "bodyweight") return [{ cap: "reps", f: "reps" }, { cap: "+kg", f: "weight" }];
  return [{ cap: "kg", f: "weight" }, { x: true }, { cap: "reps", f: "reps" }];
}

// Encabezados de columna sobre la primera serie.
function setCapsHTML(type, unilateral) {
  const cols = setColumns(type, unilateral).map((c) =>
    c.x ? `<span class="vt-col-x"></span>`
      : c.timer ? `<span class="vt-col-timer"></span>`
      : c.pr ? `<span class="vt-col-pr"></span>`
      : c.drop ? `<span class="vt-col-drop"></span>`
      : `<span class="vt-cap vt-col-val">${c.cap}</span>`).join("");
  return `<div class="vt-set-caps" aria-hidden="true"><span class="vt-col-num"></span>${cols}<span class="vt-col-check"></span></div>`;
}

// "MM:SS" o "H:MM:SS" para el cronómetro de sesión.
function fmtClock(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const p = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}

// Igual que fmtClock pero sin rellenar la primera unidad a 2 dígitos
// ("0:30" en vez de "00:30") — para los inputs editables de tiempo, donde
// este es el formato que se ve mientras se escribe (ver
// digitsToClockDisplay) y por consistencia también se usa en su valor
// inicial/mientras el cronómetro corre sin foco.
function fmtClockInput(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const p = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${p(m)}:${p(s)}` : `${m}:${p(s)}`;
}

// Reformateo en vivo (tecla a tecla) de un input de tiempo: toma solo los
// dígitos tecleados, los últimos 2 son segundos, lo anterior minutos (y si
// sobran más de 2 dígitos ahí, los que sobran al inicio son horas). A
// diferencia de fmtClock, acá los minutos NO se rellenan a 2 dígitos
// mientras se construye el número — tipear "1" se ve "0:01", no "00:01".
function digitsToClockDisplay(digits) {
  digits = digits.replace(/\D/g, "");
  if (!digits) return "0:00";
  const s = digits.slice(-2).padStart(2, "0");
  const rest = digits.slice(0, -2);
  if (rest.length <= 2) return `${rest === "" ? "0" : String(Number(rest))}:${s}`;
  const mm = rest.slice(-2).padStart(2, "0");
  const hh = String(Number(rest.slice(0, -2)));
  return `${hh}:${mm}:${s}`;
}

// Reescribe el input EN EL MOMENTO con digitsToClockDisplay (cursor al
// final, comportamiento esperado en un campo tipo reloj) y devuelve el
// valor ya convertido a segundos totales, listo para guardar en el estado.
function reformatClockInputLive(el) {
  const display = digitsToClockDisplay(el.value);
  el.value = display;
  el.setSelectionRange(display.length, display.length);
  return parseClock(display);
}

// Inverso de fmtClock: "1:30" o "1:02:03" → segundos totales. Sin ":" se
// trata como segundos puros (compatibilidad con quien tipea "90" directo).
// El almacenamiento siempre es en segundos; esto es solo parseo de entrada.
function parseClock(str) {
  const s = String(str ?? "").trim();
  if (!s.includes(":")) return Math.max(0, num(s));
  const parts = s.split(":").map((p) => num(p));
  if (parts.length === 2) return Math.max(0, parts[0] * 60 + parts[1]);
  if (parts.length === 3) return Math.max(0, parts[0] * 3600 + parts[1] * 60 + parts[2]);
  return 0;
}

// "47 min" o "1 h 12 min" para el historial.
function fmtDurationMin(sec) {
  const min = Math.max(1, Math.round(num(sec) / 60));
  return min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`;
}

// Cronómetro inline de una serie tipo "time". Fuera de `ui` para no forzar re-render.
// Solo una serie puede correr a la vez en toda la app.
let runningTimer = null; // { exIdx, setIdx, startedAt, baseValue }

const runningValue = () =>
  runningTimer ? runningTimer.baseValue + Math.floor((Date.now() - runningTimer.startedAt) / 1000) : 0;

// Detiene el cronómetro dejando el valor acumulado en la serie (editable a mano después).
function stopSetTimer() {
  if (!runningTimer) return;
  const st = ui.activeSession?.exercises[runningTimer.exIdx]?.sets[runningTimer.setIdx];
  if (st) st.seconds = runningValue();
  runningTimer = null;
  persistActiveSession(); // limpia runningTimerInfo (se recalcula desde runningTimer, ver arriba)
}

// Tick único y global: escribe directo en el DOM por id/selector, nunca render() (patrón #live-vol).
let tickCount = 0;
setInterval(() => {
  tickCount++;
  const clock = document.getElementById("live-clock");
  if (clock && ui.activeSession)
    clock.textContent = fmtClock((Date.now() - new Date(ui.activeSession.date).getTime()) / 1000);
  const miniClock = document.getElementById("live-clock-mini");
  if (miniClock && ui.activeSession)
    miniClock.textContent = fmtClock((Date.now() - new Date(ui.activeSession.date).getTime()) / 1000);

  if (!runningTimer) return;
  const st = ui.activeSession?.exercises[runningTimer.exIdx]?.sets[runningTimer.setIdx];
  if (!st) { runningTimer = null; return; }
  st.seconds = runningValue();
  const input = document.querySelector(
    `input[data-i="set"][data-f="seconds"][data-ex="${runningTimer.exIdx}"][data-set="${runningTimer.setIdx}"]`);
  // Si el input no está en el DOM (otra pestaña) no pasa nada; el valor sigue acumulando en el estado.
  if (input && document.activeElement !== input) input.value = fmtClockInput(st.seconds);
  // No hace falta autoguardar con precisión de 1s — cada 5 alcanza para que
  // quede al día sin escribir en localStorage cada tick.
  if (tickCount % 5 === 0) persistActiveSession();
}, 1000);

// Selector chico de tipo de serie: se expande bajo la fila (mismo patrón que
// la línea de RPE), un tap elige y cierra.
// Cómo se nombra cada columna para un lector de pantalla ("Serie 2, kilos").
const SET_FIELD_SPOKEN = { distance: "metros",  weight: "kilos", reps: "repeticiones", seconds: "tiempo", repsL: "repeticiones izquierda", repsR: "repeticiones derecha" };

function setRowHTML(type, st, exIdx, setIdx, pr, label, unilateral, drop = null) {
  const stype = getSetType(st);
  // Nombre de la serie para lectores de pantalla: "Serie 2", "Serie de calentamiento".
  const spoken = stype === "warmup" ? "Serie de calentamiento" : stype === "dropset" ? "Drop set" : stype === "failed" ? "Serie fallida" : `Serie ${label}`;
  const menuOpen = ui.popover?.kind === "set" && ui.popover.ex === exIdx && ui.popover.set === setIdx;
  const rpe = setRpe(st);
  const typeBtnClass = stype === "warmup" ? "is-warmup" : stype === "dropset" ? "is-dropset" : stype === "failed" ? "is-failed" : "";
  const attrs = (f, spokenField) =>
    `data-i="set" data-f="${f}" data-ex="${exIdx}" data-set="${setIdx}" aria-label="${spoken}, ${spokenField}" autocomplete="off" autocorrect="off" spellcheck="false" name="f_${f}_${exIdx}_${setIdx}"`;

  const running = !!(runningTimer && runningTimer.exIdx === exIdx && runningTimer.setIdx === setIdx);
  const trophy = pr ? `<span class="vt-pr" title="¡PR!" role="img" aria-label="Récord">${icon("trophy", 16)}</span>` : "";
  const cols = setColumns(type, unilateral);
  const fields = cols.map((c) => {
    if (c.x) return `<span class="vt-x vt-col-x">×</span>`;
    if (c.pr) return `<span class="vt-col-pr">${trophy}</span>`;
    // Sprint: el trofeo, o cuánto más lento fue que el mejor de hoy.
    if (c.drop) return `<span class="vt-col-drop">${trophy || (drop === null ? (!st.done && num(st.effort) > 0 ? `al ${num(st.effort)} %` : "") : drop <= 0.0005 ? "igual" : `+${(drop * 100).toLocaleString("es-CL", { maximumFractionDigits: 1 })} %`)}</span>`;
    if (c.f === "timeMs") return `<input type="text" inputmode="numeric" class="vt-input vt-num vt-set-input vt-col-val" placeholder="—" value="${num(st.timeMs) > 0 ? fmtSprintSecs(st.timeMs) : ""}" ${attrs("timeMs", "tiempo en segundos, opcional")}>`;
    if (c.timer) return `<button class="vt-timer-btn vt-col-timer ${running ? "is-running" : ""}" data-a="set-timer" data-ex="${exIdx}" data-set="${setIdx}"
        aria-label="${running ? "Pausar cronómetro" : "Cronometrar serie"}">${icon(running ? "pause" : "playBtn", 22)}</button>`;
    if (c.f === "seconds") return `<input type="text" inputmode="numeric" class="vt-input vt-num vt-set-input vt-col-val vt-set-input-clock ${running ? "is-running" : ""}" value="${fmtClockInput(num(st.seconds))}" ${attrs("seconds", "tiempo")}>`;
    const value = c.f === "repsL" ? repsL(st) : c.f === "repsR" ? repsR(st) : num(st[c.f]);
    return `<input type="number" inputmode="${c.f === "weight" ? "decimal" : "numeric"}" class="vt-input vt-num vt-set-input vt-col-val" value="${value}" ${attrs(c.f, c.f === "weight" && c.cap === "+kg" ? "lastre en kilos" : SET_FIELD_SPOKEN[c.f])}>`;
  }).join("");

  return `
    <div class="vt-swipe-wrap ${isAnim("enter", `${exIdx}:${setIdx}`) ? "anim-enter" : ""}" data-ex="${exIdx}" data-set="${setIdx}">
      <div class="vt-swipe-bg" aria-hidden="true">${icon("trash", 18)}</div>
      <div class="vt-set-row ${stype === "warmup" ? "is-warmup" : ""} ${st.done ? "is-done" : ""} ${pr ? "is-pr" : ""} ${isAnim("check", `${exIdx}:${setIdx}`) ? "anim-check" : ""}">
        <button class="vt-settype-btn vt-col-num ${typeBtnClass} ${menuOpen ? "is-open" : ""}" data-a="settype-toggle" data-ex="${exIdx}" data-set="${setIdx}" aria-haspopup="dialog" aria-label="${spoken}: tipo y esfuerzo${rpe ? `, RPE ${rpe}` : ""}">${label}${rpe ? `<small>@${rpe}</small>` : ""}</button>
        ${fields}
        <button class="vt-check vt-col-check" data-a="set-check" data-ex="${exIdx}" data-set="${setIdx}" aria-label="${st.done ? "Desmarcar" : "Marcar"} ${spoken.charAt(0).toLowerCase() + spoken.slice(1)}" aria-pressed="${!!st.done}">${icon("check", 15)}</button>
        ${cols.some((c) => c.pr || c.drop) ? "" : trophy}
      </div>
    </div>`;
}

/* --------------------------------- Vista Historial ------------------------------- */

// Fusionado dentro de Progreso (sub-vista "historial", ver progressHTML) —
// sin su propio <header> de pestaña, ese ya lo pone Progreso arriba.
const HISTORY_RANGE_CHIPS = [{ id: "todo", label: "Todo" }, { id: "1m", label: "1M" }, { id: "3m", label: "3M" }, { id: "1a", label: "1A" }];
const HISTORY_RANGE_DAYS = { "1m": 30, "3m": 90, "1a": 365 };

// Buscador + rango son AND, no se reemplazan entre sí.
function filteredSessions() {
  const q = normalizeName(ui.historyQuery).trim();
  const days = HISTORY_RANGE_DAYS[ui.historyRange];
  const cutoff = days ? Date.now() - days * 86400000 : null;
  return sessions.filter((s) => {
    if (q && !normalizeName(s.routineName).includes(q)) return false;
    if (cutoff && new Date(s.date).getTime() < cutoff) return false;
    return true;
  });
}

// Ejercicios con récord por sesión: {sessionId: Set(exerciseId)}. Sale de
// computeAllPRs (un récord por ejercicio, igual que el resumen de sesión).
// Se calcula una vez por render (render() invalida el caché).
let sessionPRCache = null;
function sessionPRs() {
  if (sessionPRCache) return sessionPRCache;
  const out = {};
  computeAllPRs().forEach((p) => { (out[p.sessionId] ??= new Set()).add(p.exerciseId); });
  return (sessionPRCache = out);
}

// Peso total en formato corto. Regla de unidades: el volumen de UNA sesión va
// siempre en kg ("3.636 kg"); las toneladas ("7,3 t", con `tons`) son solo
// para totales de semana o mes (stats de Progreso, encabezados de mes).
function fmtVolume(v, tons = false) {
  return tons && v >= 1000
    ? `${(v / 1000).toLocaleString("es-CL", { maximumFractionDigits: 1 })} t`
    : `${Math.round(v).toLocaleString("es-CL")} kg`;
}

// Fila de sesión del historial: mismo patrón que la fila de rutina (nombre en
// grande + línea de datos), con chevron. Tocarla abre el detalle de la sesión.
function sessionRowHTML(s) {
  const nPR = sessionPRs()[s.id]?.size || 0;
  // Sin volumen (pliometría, peso corporal): los saltos si hubo; si no, nada en vez de "0 kg".
  const vol = sessionVolume(s, false), jumps = vol > 0 ? 0 : sessionJumps(s);
  const amount = vol > 0 ? fmtVolume(vol) : jumps > 0 ? `${fmtNum(jumps)} saltos` : "";
  const meta = sepJoin([fmtDateShort(s.date), s.durationSec ? fmtDurationMin(s.durationSec) : "", amount].filter(Boolean));
  return `<button class="vt-hist-row" data-a="session-detail-open" data-id="${esc(s.id)}">
    <span class="vt-hist-text">
      <span class="vt-routine-name">${esc(s.routineName)}</span>
      <span class="vt-routine-meta">${meta}${nPR ? ` <span class="vt-sep">·</span> <span class="vt-pr vt-pr-inline">${icon("trophy", 12)}</span> ${nPR}` : ""}</span>
    </span>
    <span class="vt-cat-chev">${icon("chevRight", 16)}</span>
  </button>`;
}

// Se llama al tipear/tocar un filtro — actualiza solo la lista filtrada, sin
// perder el foco del buscador (mismo patrón que exercises-q). Agrupada por
// mes: "OCTUBRE 2026 · 3 SESIONES · 7,3 t".
function historyFilteredListHTML() {
  const filtered = filteredSessions();
  if (!filtered.length) return emptyHTML("Nada por acá", "Prueba con otro nombre o ajusta el rango de fecha.", "");
  const months = [];
  filtered.forEach((s) => {
    const d = new Date(s.date);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    let m = months[months.length - 1];
    if (!m || m.key !== key) months.push(m = { key, label: `${d.toLocaleDateString("es-CL", { month: "long" })} ${d.getFullYear()}`, list: [] });
    m.list.push(s);
  });
  return months.map((m, i) => {
    const vol = m.list.reduce((a, s) => a + sessionVolume(s, false), 0);
    const n = m.list.length;
    return `<section class="vt-section ${i === 0 ? "vt-section-first" : ""}">
      <p class="vt-section-eyebrow">${m.label} · ${n} sesi${n !== 1 ? "ones" : "ón"} · <span class="vt-keepcase">${fmtVolume(vol, true)}</span></p>
      <div class="vt-routine-list">${m.list.map(sessionRowHTML).join("")}</div>
    </section>`;
  }).join("");
}

function historyListHTML() {
  if (sessions.length === 0)
    return emptyHTML("Todavía no hay historial", "Cuando termines un entrenamiento, va a aparecer acá.", "");
  return `
    <div class="vt-search">${icon("search", 16)}
      <input placeholder="Buscar por nombre…" value="${esc(ui.historyQuery)}" data-i="history-q" aria-label="Buscar sesión por nombre" autocomplete="off">
    </div>
    <div class="vt-hist-filters"><div class="vt-pills">
      ${HISTORY_RANGE_CHIPS.map((c) => `<button class="${ui.historyRange === c.id ? "is-active" : ""}" data-a="history-range" data-range="${c.id}" aria-pressed="${ui.historyRange === c.id}">${c.label}</button>`).join("")}
    </div></div>
    <div id="history-filtered-list">${historyFilteredListHTML()}</div>`;
}

/* ------------------------------- Detalle de sesión ------------------------------- */

// "Lo que hiciste": una fila por ejercicio con sus series en formato compacto
// (fmtDoneSets) y un trofeo si tuvo récord. La usan el resumen de fin de
// sesión y el detalle de sesión del historial; este último pasa
// withNotes=true para mostrar también las notas (del entrenador, de la
// sesión y de series puntuales).
// Fila de un circuito hecho (resumen y detalle de sesión): "CIRCUITO" y el
// nombre, "2 de 2 vueltas · 6:55"; los pasos aparecen al expandir.
const circuitDoneRowHTML = (c) => `<details class="vt-row-wrap vt-cir-done">
    <summary class="vt-row">
      <span class="vt-row-name"><span class="vt-cir-eyebrow">Circuito</span>${esc(c.name)}</span>
      <span class="vt-row-value vt-num">${num(c.log?.roundsDone)} de ${c.rounds} vueltas en ${fmtMinSec(num(c.log?.elapsedSec))}</span>
    </summary>
    <div class="vt-cir-done-steps">${circuitStepRowsHTML(c)}</div>
  </details>`;

function doneListHTML(list, prIds, withNotes = false) {
  let k = -1; // índice entre los ejercicios (para la nota del botón ⓘ)
  return `<div class="vt-rows">${list.map((e) => {
    if (isCircuit(e)) return circuitDoneRowHTML(e);
    const i = ++k;
    const setNotes = withNotes ? e.sets.filter((st) => st.note).map((st) => esc(st.note)) : [];
    const notes = !withNotes ? "" : `
      ${e.note ? `<p class="vt-coach-note">${esc(e.note)}</p>` : ""}
      ${e.sessionNote ? `<p class="vt-note-line">— ${esc(e.sessionNote)}</p>` : ""}
      ${setNotes.length ? `<p class="vt-note-line">— ${setNotes.join(" · ")}</p>` : ""}`;
    return `<div class="vt-row-wrap">
      <div class="vt-row">
        <span class="vt-row-name">${esc(exName(e.exerciseId))}${withNotes ? infoBtnHTML(e.exerciseId, exName(e.exerciseId), "history", i) : ""}${prIds.has(e.exerciseId) ? `<span class="vt-pr vt-pr-inline">${icon("trophy", 12)}</span>` : ""}</span>
        <span class="vt-row-value">${esc(fmtDoneSets(e))}</span>
      </div>${notes}
    </div>`;
  }).join("")}</div>`;
}

// Pantalla completa que se abre al tocar una sesión del historial. Mismo
// encabezado que el detalle de ejercicio (volver + eyebrow + título + ⋯).
// "Corregir series" de una sesión terminada: se edita una copia (ui.sessionEdit)
// y recién "Guardar" la escribe. Volumen, récords y mapa salen solos del historial.
function sessionEditHTML() {
  const d = ui.sessionEdit.draft;
  return `<div class="vt-modal-backdrop" data-a="session-edit-cancel">
    <div class="vt-modal vt-cir-sheet" data-stop="1">
      <div class="vt-modal-head"><h2 class="vt-modal-title">Corregir series</h2><button class="vt-text-btn vt-cir-listo" data-a="session-edit-save">Guardar</button></div>
      <div class="vt-modal-body vt-cir-body">${d.exercises.map((e, ei) => {
        if (isCircuit(e)) return `<div class="vt-sedit"><h3>${esc(e.name)}</h3>
          <div class="vt-cir-field"><span>Vueltas hechas</span><span class="vt-stepper"><button data-a="sedit-round" data-ex="${ei}" data-d="-1" aria-label="Menos">−</button><b class="vt-num">${num(e.log?.roundsDone)}</b><button data-a="sedit-round" data-ex="${ei}" data-d="1" aria-label="Más">+</button></span></div></div>`;
        const type = exType(e.exerciseId), cols = setColumns(type, exUnilateral(e.exerciseId)).filter((c) => c.f);
        return `<div class="vt-sedit"><h3>${esc(exName(e.exerciseId))}</h3>
          <div class="vt-sedit-row is-head"><span></span>${cols.map((c) => `<span>${c.cap}</span>`).join("")}<span></span></div>
          ${e.sets.map((st, si) => `<div class="vt-sedit-row"><span class="vt-num">${typePrefix(getSetType(st)) || si + 1}</span>
            ${cols.map((c) => { const v = c.f === "timeMs" ? (num(st.timeMs) > 0 ? fmtSprintSecs(st.timeMs) : "") : c.f === "seconds" ? fmtClockInput(num(st.seconds)) : c.f === "repsL" ? repsL(st) : c.f === "repsR" ? repsR(st) : num(st[c.f]);
              return `<input type="${c.f === "seconds" || c.f === "timeMs" ? "text" : "number"}" inputmode="${c.f === "weight" ? "decimal" : "numeric"}" min="0" class="vt-input vt-num vt-set-input" value="${v}" data-i="sedit" data-f="${c.f}" data-ex="${ei}" data-set="${si}" aria-label="Serie ${si + 1}, ${c.cap}" autocomplete="off">`; }).join("")}
            <button class="vt-btn-ghost" data-a="sedit-del" data-ex="${ei}" data-set="${si}" aria-label="Quitar serie ${si + 1}">${icon("x", 16)}</button></div>`).join("")}
        </div>`; }).join("")}</div>
    </div></div>`;
}

function sessionDetailHTML() {
  const s = sessions.find((x) => x.id === ui.sessionDetail);
  const dur = s.durationSec ? durationParts(s.durationSec) : { value: "—", unit: "" };
  const [volValue, volUnit] = fmtVolume(sessionVolume(s, false)).split(" "); // una sesión va siempre en kg
  const done = s.exercises.filter((e) => isCircuit(e) ? num(e.log?.roundsDone) > 0 : e.sets.length);
  return `
    <header class="vt-header">
      <div class="vt-header-brand">
        <button class="vt-btn-icon" data-a="session-detail-close" aria-label="Volver">${icon("back", 24)}</button>
        <div class="vt-detail-title"><p class="vt-eyebrow">${fmtDate(s.date)}${s.week ? `, semana ${num(s.week)}` : ""}</p><h1 class="vt-header-title-sm">${esc(s.routineName)}</h1></div>
      </div>
      <button class="vt-more-btn" data-a="sheet-open" data-kind="session" data-id="${esc(s.id)}" aria-label="Opciones de la sesión">${icon("more", 20)}</button>
    </header>
    ${statStripHTML([
      { label: "Duración", value: dur.value, unit: dur.unit, action: { a: "session-duration-edit", id: s.id } },
      { label: "Volumen", value: volValue, unit: volUnit },
      { label: "Series", value: done.reduce((a, e) => a + (isCircuit(e) ? num(e.log?.roundsDone) : e.sets.length), 0) },
    ])}
    ${jumpsLineHTML(sessionJumps(s))}
    ${sprintsLineHTML(sessionSprints(s))}
    ${sessionMusclesHTML(s)}
    <section class="vt-section">
      <p class="vt-section-eyebrow">Lo que hiciste</p>
      ${doneListHTML(done, sessionPRs()[s.id] || new Set(), true)}
    </section>
    <section class="vt-section">
      <div class="vt-sec-head">
        <p class="vt-section-eyebrow">Carga</p>
        ${s.rpe && !ui.sessionRpeEdit ? `<button class="vt-text-btn" data-a="session-rpe-edit">Cambiar</button>` : ""}
      </div>
      ${ui.sessionRpeEdit ? rpeButtonsHTML(s.id, s.rpe || null)
        : s.rpe ? `<p class="vt-load-line">RPE <b>${s.rpe}</b> · <b>${fmtNum(sessionLoad(s))}</b> UA</p>`
        : `<button class="vt-text-btn" data-a="session-rpe-edit">Agregar RPE</button>`}
    </section>
    <div class="vt-sum-actions">
      <button class="vt-btn-primary vt-full vt-flex" data-a="session-repeat" data-id="${esc(s.id)}">${icon("repeat", 16)} Repetir</button>
    </div>`;
}

/* --------------------------------- Vista Progreso -------------------------------- */

function exercisesWithHistory() {
  const ids = new Set();
  sessions.forEach((s) => exItems(s.exercises).forEach((e) => { if (e.sets.length) ids.add(e.exerciseId); }));
  return Array.from(ids);
}

function metricOptions(exId) {
  const t = exType(exId);
  const uni = exUnilateral(exId);
  const prior = priorStats(exId);
  if (t === "sprint") { // las 3 distancias más corridas, y los metros
    const n = {};
    for (const s of sessions) for (const e of exItems(s.exercises)) if (e.exerciseId === exId) for (const st of e.sets) if (sprintTimed(st) && !getSetType(st)) n[sprintKey(st)] = (n[sprintKey(st)] || 0) + 1;
    const keys = Object.keys(n).sort((x, y) => n[y] - n[x]).slice(0, 3).sort((x, y) => parseFloat(x) - parseFloat(y));
    const many = new Set(keys.map((k) => k.split("|").slice(1).join())).size > 1;
    return [...keys.map((k) => { const [d, sf, me] = k.split("|"); return { id: `sprint:${k}`, label: `${fmtNum(+d)} m${many ? ` ${SURFACES[sf].toLowerCase()}${me === "camara" ? " cámara" : ""}` : ""}` }; }), { id: "meters", label: "Metros" }];
  }
  if (t === "time") return [{ id: "seconds", label: "Tiempo máx." }];
  if (t === "bodyweight") {
    const opts = [
      prior.anyLastre ? { id: "weight", label: "Lastre máx." } : { id: "reps", label: "Reps máx." },
      { id: "volume", label: "Volumen" },
    ];
    // Con lastre, "reps" no aparece por defecto — pero en unilateral sigue
    // siendo el dato que interesa graficar por lado (peso es compartido).
    if (uni && prior.anyLastre) opts.splice(1, 0, { id: "reps", label: "Reps máx." });
    return opts;
  }
  const opts = [{ id: "weight", label: "Peso máx." }, { id: "volume", label: "Volumen" }];
  // Ejercicios de peso unilaterales (ej. zancada búlgara): el peso es
  // compartido, lo que realmente varía por lado son las reps — sin esto la
  // vista de dos lados (Izq/Der) nunca sería alcanzable para este tipo.
  if (uni) opts.splice(1, 0, { id: "reps", label: "Reps máx." });
  return opts;
}

/* ----------------------------- Rango temporal ----------------------------- */

// Solo 4 opciones, sin scroll horizontal. El mismo rango gobierna el gráfico
// de volumen, el reparto, las mini curvas de "Tus ejercicios" y el detalle.
const RANGE_CHIPS = [{ id: "1m", label: "1M" }, { id: "2m", label: "2M" }, { id: "6m", label: "6M" }, { id: "1a", label: "1A" }];
const RANGE_DAYS = { "1m": 30, "2m": 60, "6m": 180, "1a": 365 };
const RANGE_WORDS = { "1m": "1 mes", "2m": "2 meses", "6m": "6 meses", "1a": "1 año" };
const rangeToDays = (range) => RANGE_DAYS[range] || 60;

// Granularidad: semanal hasta 6M, mensual en 1A (si no, serían 52 barras).
const bucketGranularity = (range) => range === "1a" ? "month" : "week";

function sessionsInRange(range) {
  const cutoff = Date.now() - rangeToDays(range) * 86400000;
  return sessions.filter((s) => new Date(s.date).getTime() >= cutoff);
}

// Lunes de la semana de `d` (semana ISO, lunes a domingo), a medianoche local.
function mondayOf(d) {
  const dt = new Date(d);
  dt.setHours(0, 0, 0, 0);
  const day = dt.getDay(); // 0=domingo
  dt.setDate(dt.getDate() + (day === 0 ? -6 : 1 - day));
  return dt;
}
const weekKey = (d) => { const m = mondayOf(d); return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}-${String(m.getDate()).padStart(2, "0")}`; };
// "YYYY-MM-DD" → Date a medianoche LOCAL (new Date("YYYY-MM-DD") lo toma como UTC).
const localKeyToDate = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d); };
const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

function bucketLabel(key, granularity) {
  if (granularity === "month") {
    const [y, m] = key.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString("es-CL", { month: "short", year: "2-digit" });
  }
  // OJO: key es "YYYY-MM-DD" (de weekKey) — usar localKeyToDate, no fmtDateShort(key)
  // a secas, o en husos negativos (Chile) el eje muestra el domingo anterior.
  return fmtDateShort(localKeyToDate(key));
}

// Agrupa las sesiones del rango en períodos (semanas o meses, ver
// bucketGranularity), en orden cronológico. La serie es CONTINUA: va desde
// el primer período con sesiones hasta el actual, incluyendo los vacíos (en
// 0) — así el eje no esconde las semanas sin entrenar y el período actual
// siempre existe (es la barra azul). `isCurrent` marca ese último.
function computeBuckets(range) {
  const granularity = bucketGranularity(range);
  const keyOf = (d) => granularity === "month" ? monthKey(d) : weekKey(d);
  const map = new Map();
  // Sin un primer período a medias: en meses, desde el mes siguiente al corte
  // (1A = 12 meses justos); en semanas, desde el lunes de la semana del corte.
  const cut = new Date(Date.now() - rangeToDays(range) * 86400000);
  const start = granularity === "month" ? new Date(cut.getFullYear(), cut.getMonth() + 1, 1) : mondayOf(cut);
  sessions.filter((s) => new Date(s.date) >= start).forEach((s) => {
    const key = keyOf(new Date(s.date));
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(s);
  });
  if (map.size === 0) return [];
  const nowKey = keyOf(new Date());
  const keys = [];
  // El cursor avanza en hora local (mediodía, para no cruzarse con cambios
  // de hora) desde el primer período con datos hasta el actual.
  const cursor = granularity === "month"
    ? (() => { const [y, m] = [...map.keys()].sort()[0].split("-").map(Number); return new Date(y, m - 1, 1, 12); })()
    : (() => { const d = localKeyToDate([...map.keys()].sort()[0]); d.setHours(12); return d; })();
  for (let guard = 0; guard < 80; guard++) {
    const k = keyOf(cursor);
    keys.push(k);
    if (k >= nowKey) break;
    if (granularity === "month") cursor.setMonth(cursor.getMonth() + 1); else cursor.setDate(cursor.getDate() + 7);
  }
  return keys.map((key) => ({ key, label: bucketLabel(key, granularity), sessions: map.get(key) || [], isCurrent: key === nowKey }));
}

function rangeChipsHTML() {
  return `<div class="vt-pills">
    ${RANGE_CHIPS.map((c) => `<button class="${ui.progressRange === c.id ? "is-active" : ""}" data-a="prog-range" data-range="${c.id}" aria-pressed="${ui.progressRange === c.id}">${c.label}</button>`).join("")}
  </div>`;
}

/* ------------------------------- Resumen semanal ------------------------------- */

// Semanas consecutivas (hacia atrás desde hoy) con al menos 1 sesión. Si la
// semana en curso todavía no tiene sesión, no rompe la racha por eso solo —
// se sigue contando desde la semana anterior.
function currentStreakWeeks() {
  const weeksWithSessions = new Set(sessions.map((s) => weekKey(new Date(s.date))));
  let cursor = mondayOf(new Date());
  if (!weeksWithSessions.has(weekKey(cursor))) cursor.setDate(cursor.getDate() - 7);
  let streak = 0;
  while (weeksWithSessions.has(weekKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 7);
  }
  return streak;
}

function weeklyStats() {
  const thisWeek = weekKey(new Date());
  const thisWeekSessions = sessions.filter((s) => weekKey(new Date(s.date)) === thisWeek);
  const volume = thisWeekSessions.reduce((a, s) => a + sessionVolume(s, false), 0);
  return { count: thisWeekSessions.length, volume, streak: currentStreakWeeks() };
}

/* --------------------------------- Récords --------------------------------- */

// Recorre las sesiones de la más vieja a la más nueva llevando un máximo
// incremental por ejercicio (mismo criterio que priorStats/isPR: C/D/F no
// cuentan, unilateral usa el lado más débil) y registra cada vez que una
// serie supera el máximo que había hasta ESE momento. Devuelve más reciente primero.
function computeAllPRs() {
  const map = exMap();
  const trackers = {};
  const hits = [];
  [...sessions].reverse().forEach((s) => {
    exItems(s.exercises).forEach((e) => { // los circuitos no generan PRs
      const exId = e.exerciseId;
      const type = exType(exId);
      const uni = exUnilateral(exId);
      if (!trackers[exId]) trackers[exId] = { maxW: 0, maxR: 0, maxS: 0, anyLastre: false, best: {} };
      const prior = trackers[exId];
      e.sets.forEach((st) => {
        if (getSetType(st)) return;
        if (type === "sprint") {
          const k = sprintKey(st), v = num(st.timeMs);
          if (sprintTimed(st) && v < (prior.best[k] ?? Infinity)) { prior.best[k] = v; hits.push({ date: s.date, sessionId: s.id, exerciseId: exId, exerciseName: exName(exId), type, metric: "sprint", value: v, distance: num(st.distance) }); }
        } else if (type === "time") {
          const v = num(st.seconds);
          if (v > 0 && v > prior.maxS) hits.push({ date: s.date, sessionId: s.id, exerciseId: exId, exerciseName: exName(exId), type, metric: "seconds", value: v });
        } else if (type === "bodyweight") {
          if (num(st.weight) > 0) {
            if (num(st.weight) > prior.maxW) hits.push({ date: s.date, sessionId: s.id, exerciseId: exId, exerciseName: exName(exId), type, metric: "weight", value: num(st.weight) });
          } else {
            const r = uni ? Math.min(repsL(st), repsR(st)) : num(st.reps);
            if (!prior.anyLastre && r > 0 && r > prior.maxR) hits.push({ date: s.date, sessionId: s.id, exerciseId: exId, exerciseName: exName(exId), type, metric: "reps", value: r });
          }
        } else {
          if (num(st.weight) > 0 && num(st.weight) > prior.maxW) hits.push({ date: s.date, sessionId: s.id, exerciseId: exId, exerciseName: exName(exId), type, metric: "weight", value: num(st.weight) });
        }
        prior.maxW = Math.max(prior.maxW, num(st.weight));
        prior.maxR = Math.max(prior.maxR, uni ? Math.min(repsL(st), repsR(st)) : num(st.reps));
        prior.maxS = Math.max(prior.maxS, num(st.seconds));
        if (num(st.weight) > 0) prior.anyLastre = true;
      });
    });
  });
  return hits.reverse();
}

const fmtPRValue = (hit) =>
  hit.metric === "sprint" ? `${fmtNum(hit.distance)} m en ${fmtSprintSecs(hit.value)} s` : hit.metric === "seconds" ? fmtClockInput(hit.value) : hit.metric === "reps" ? `${hit.value} reps`
  : `${hit.type === "bodyweight" ? "+" : ""}${fmtNum(hit.value)} kg`; // lastre: "+5 kg", como en el resto

// Récords recientes: máximo 3, uno por ejercicio (el más reciente de cada
// uno). Compartir un PR vive en el detalle del ejercicio, no acá.
function recentRecordsHTML() {
  const seen = new Set();
  const prs = computeAllPRs().filter((p) => !seen.has(p.exerciseId) && seen.add(p.exerciseId)).slice(0, 3);
  return `<section class="vt-section">
    <p class="vt-section-eyebrow vt-eyebrow-pr">Récords recientes</p>
    ${prs.length === 0
      ? `<p class="vt-muted">Todavía no hay récords registrados.</p>`
      : `<div class="vt-records">${prs.map((p) => `
        <div class="vt-record">
          <span class="vt-pr">${icon("trophy", 16)}</span>
          <div class="vt-record-main"><span class="vt-record-name">${esc(p.exerciseName)}</span></div>
          <span class="vt-record-value">${fmtPRValue(p)}</span>
        </div>`).join("")}</div>`}
  </section>`;
}

/* ---------------------------- Datos por ejercicio ---------------------------- */

function progressData(exId, metric) {
  const t = exType(exId);
  const uni = exUnilateral(exId);
  const cutoff = Date.now() - rangeToDays(ui.progressRange || "2m") * 86400000;
  // Peso, reps y segundos: de exerciseStats (la fuente única de marcas: todos
  // los bloques de la sesión, sin C/D/F y sin ceros). El volumen suma todo.
  if (metric !== "volume") {
    if (metric.startsWith("sprint:")) return (exerciseStats()[exId]?.raw || []).filter((p) => new Date(p.date).getTime() >= cutoff && p.sp[metric.slice(7)])
      .map((p) => ({ date: fmtDateShort(p.date), v: p.sp[metric.slice(7)] }));
    const key = metric === "meters" ? "m" : metric === "seconds" ? "sec" : metric === "reps" ? "r" : "w";
    return (exerciseStats()[exId]?.raw || []).filter((p) => new Date(p.date).getTime() >= cutoff && p[key] > 0)
      .map((p) => ({ date: fmtDateShort(p.date), v: p[key] }));
  }
  const pts = [];
  [...sessions].filter((s) => new Date(s.date).getTime() >= cutoff).reverse().forEach((s) => {
    const blocks = exItems(s.exercises).filter((x) => x.exerciseId === exId && x.sets.length);
    if (!blocks.length) return;
    pts.push({ date: fmtDateShort(s.date), v: Math.round(blocks.reduce((a, e) => a + e.sets.reduce((b, st) => b + setVol(t, st, uni), 0), 0)) });
  });
  return pts;
}

// Variante por lado (izq/der) para ejercicios unilaterales con métrica "reps"
// — el rango solo filtra qué sesiones entran, cada una es su propio punto.
function progressDataSide(exId, field) {
  const cutoff = Date.now() - rangeToDays(ui.progressRange || "2m") * 86400000;
  const pts = [];
  [...sessions].filter((s) => new Date(s.date).getTime() >= cutoff).reverse().forEach((s) => {
    const eff = exItems(s.exercises).filter((x) => x.exerciseId === exId).flatMap((x) => x.sets).filter((st) => !getSetType(st));
    if (!eff.length) return;
    const v = Math.max(...eff.map((st) => (field === "repsL" ? repsL(st) : repsR(st))));
    pts.push({ date: fmtDateShort(s.date), v });
  });
  return pts;
}

// Valor de una métrica con su unidad, en formato chileno ("52,5 kg", "12 reps",
// "1:30"). `sign` antepone +/− (para deltas).
function fmtMetric(v, metric, sign = false) {
  const pre = !sign ? "" : v < 0 ? "−" : "+";
  const a = sign ? Math.abs(v) : v;
  if (metric.startsWith("sprint:")) return `${pre}${fmtSprintSecs(a)} s`;
  if (metric === "meters") return `${pre}${fmtNum(a)} m`;
  if (metric === "seconds") return `${pre}${fmtClockInput(a)}`;
  return `${pre}${fmtNum(a)} ${metric === "reps" ? "reps" : "kg"}`;
}

/* ----------------------- Marcas por ejercicio (exerciseStats) ----------------------- */

// Fuente única para todo lo que muestra "la mejor marca" de un ejercicio:
// la pestaña Ejercicios (filas y Recientes) y "Tus ejercicios" de Progreso.
// Recorre las sesiones UNA vez por render (el resultado se guarda en
// exerciseStatsCache, que render() invalida) y devuelve, por exerciseId:
//   metric   → qué se mide: "weight" | "reps" | "seconds"
//   best     → la mejor marca histórica (null si nunca hubo una válida)
//   lastDate → fecha ISO del último uso
//   points   → [{date, v}] mejor marca de cada sesión, en orden cronológico
// La marca según el tipo:
//   peso × reps   → peso máximo (0 kg NO cuenta como marca)
//   peso corporal → lastre máximo si alguna vez usó; si no, reps máximas
//   tiempo        → segundos máximos
// Mismo criterio que los PRs: C/D/F no cuentan y en unilateral las reps son
// las del lado más débil. Ejercicios borrados del catálogo quedan fuera.
let exerciseStatsCache = null;
function exerciseStats() {
  if (exerciseStatsCache) return exerciseStatsCache;
  const map = exMap();
  const acc = {};
  for (let i = sessions.length - 1; i >= 0; i--) { // `sessions` va de más nueva a más vieja
    const s = sessions[i];
    for (const e of s.exercises) {
      const ex = map[e.exerciseId];
      if (!ex || !e.sets.length) continue;
      const a = (acc[e.exerciseId] ??= { lastDate: null, raw: [] });
      // El mismo ejercicio dos veces en una sesión cuenta como un solo punto.
      let pt = a.raw[a.raw.length - 1];
      if (!pt || pt.sid !== s.id) { pt = { sid: s.id, date: s.date, w: 0, r: 0, sec: 0, m: 0, sp: {} }; a.raw.push(pt); }
      a.lastDate = s.date;
      for (const st of e.sets) {
        pt.m += num(st.distance);
        if (getSetType(st)) continue;
        if (sprintTimed(st)) pt.sp[sprintKey(st)] = Math.min(pt.sp[sprintKey(st)] ?? Infinity, num(st.timeMs));
        pt.w = Math.max(pt.w, num(st.weight));
        pt.r = Math.max(pt.r, ex.unilateral ? Math.min(repsL(st), repsR(st)) : num(st.reps));
        pt.sec = Math.max(pt.sec, num(st.seconds));
      }
    }
  }
  const out = {};
  for (const [id, a] of Object.entries(acc)) {
    const type = map[id].type || "weight";
    if (type === "sprint") { // la distancia medida más reciente; sin tiempos, los metros
      const lastTimed = [...a.raw].reverse().find((p) => Object.keys(p.sp).length);
      const k = lastTimed && Object.keys(lastTimed.sp)[0];
      const pts = a.raw.map((p) => ({ date: p.date, v: k ? p.sp[k] : p.m })).filter((p) => p.v > 0);
      out[id] = { metric: k ? `sprint:${k}` : "meters", best: pts.length ? Math[k ? "min" : "max"](...pts.map((p) => p.v)) : null, lastDate: a.lastDate, points: pts, raw: a.raw };
      continue;
    }
    const metric = type === "time" ? "seconds"
      : type === "bodyweight" ? (a.raw.some((p) => p.w > 0) ? "weight" : "reps")
      : "weight";
    const key = metric === "seconds" ? "sec" : metric === "reps" ? "r" : "w";
    const points = a.raw.map((p) => ({ date: p.date, v: p[key] })).filter((p) => p.v > 0);
    out[id] = { metric, best: points.length ? Math.max(...points.map((p) => p.v)) : null, lastDate: a.lastDate, points, raw: a.raw };
  }
  return (exerciseStatsCache = out);
}

// Una marca con su unidad: `53 kg`, `10 reps`, `1:00`; el lastre de un
// ejercicio de peso corporal lleva el signo: `+10 kg`.
function fmtMark(exId, v, metric) {
  if (metric.startsWith("sprint:")) return `${fmtNum(parseFloat(metric.slice(7)))} m en ${fmtSprintSecs(v)} s`;
  return `${metric === "weight" && exType(exId) === "bodyweight" ? "+" : ""}${fmtMetric(v, metric)}`;
}

// Fecha relativa corta: hoy / ayer / hace N días / hace N sem / hace N meses.
// Cuenta días de calendario (medianoche local), no bloques de 24 h.
function fmtRelDate(iso) {
  const day = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
  const days = Math.max(0, Math.round((day(new Date()) - day(iso)) / 86400000));
  if (days === 0) return "hoy";
  if (days === 1) return "ayer";
  if (days < 7) return `hace ${days} días`;
  if (days < 30) return `hace ${Math.floor(days / 7)} sem`;
  if (days < 365) { const m = Math.floor(days / 30); return `hace ${m} mes${m !== 1 ? "es" : ""}`; }
  const y = Math.floor(days / 365);
  return `hace ${y} año${y !== 1 ? "s" : ""}`;
}

/* --------------------------------- Mapa muscular --------------------------------- */
// Sugerencia de músculos por nombre al CREAR un ejercicio. Gana la PRIMERA
// regla que calce, así que el orden importa (p. ej. "peso muerto rumano"
// antes que "peso muerto"; "glute side plank" y "escapulares desde plancha"
// antes que abdominales; "rotación externa" antes que oblicuos). Las palabras
// se comparan completas, aceptando plural con "s" o "es". `requires` = otra
// frase que también tiene que estar.
const MUSCLE_HINTS = [
  { keys: ["rumano", "rdl", "stiff", "1 pierna", "una pierna"], requires: "peso muerto", primary: ["isquios", "gluteos"], secondary: ["lumbar"] },
  { keys: ["hex", "hexagonal", "trap bar"], primary: ["cuadriceps", "gluteos"], secondary: ["isquios", "lumbar", "trapecio", "antebrazo"] },
  { keys: ["peso muerto", "deadlift"], primary: ["gluteos", "isquios", "lumbar"], secondary: ["cuadriceps", "trapecio", "antebrazo"] },
  { keys: ["hip thrust", "puente"], primary: ["gluteos"], secondary: ["isquios"] },
  { keys: ["abductor", "abduccion", "clamshell", "almeja", "monster walk", "glute side plank"], primary: ["abductores"], secondary: ["gluteos"] },
  { keys: ["sentadilla frontal", "front squat"], primary: ["cuadriceps"], secondary: ["gluteos", "aductores", "abdominales"] },
  { keys: ["clean", "cargada", "arranque", "snatch", "tirones"], primary: ["cuadriceps", "gluteos"], secondary: ["isquios", "trapecio", "gemelos"] },
  { keys: ["sentadilla", "squat", "prensa", "zancada", "bulgara", "lunge", "subida", "step up"], primary: ["cuadriceps", "gluteos"], secondary: ["aductores"] },
  { keys: ["leg extension", "extension de cuadriceps", "extension de pierna"], primary: ["cuadriceps"], secondary: [] },
  { keys: ["leg curl", "curl femoral", "nordico", "nordic"], primary: ["isquios"], secondary: ["gemelos"] },
  { keys: ["gemelo", "pantorrilla", "calf"], primary: ["gemelos"], secondary: [] },
  { keys: ["tibial", "tibialis"], primary: ["tibial"], secondary: [] },
  { keys: ["copenhague", "aductor"], primary: ["aductores"], secondary: ["oblicuos"] },
  { keys: ["serrato", "protraccion", "escapulares"], primary: ["serrato"], secondary: ["trapecio", "pecho"] },
  { keys: ["press banca", "press de banca", "bench", "flexion", "push up", "pushup", "fondos", "dips"], primary: ["pecho", "triceps"], secondary: ["deltoides_ant"] },
  { keys: ["press militar", "overhead", "press hombro", "press de hombro", "arnold", "elevacion frontal"], primary: ["deltoides_ant"], secondary: ["triceps", "trapecio"] },
  { keys: ["manguito", "rotador", "rotacion externa", "rotacion interna"], primary: ["manguito"], secondary: ["deltoides_post"] },
  { keys: ["face pull", "pajaro", "reverse fly", "deltoides posterior"], primary: ["deltoides_post", "manguito"], secondary: ["trapecio"] },
  { keys: ["elevacion lateral", "lateral raise"], primary: ["deltoides_ant"], secondary: ["deltoides_post"] },
  { keys: ["encogimiento", "shrug"], primary: ["trapecio"], secondary: [] },
  { keys: ["dominada", "chin", "pull up", "jalon", "pulldown", "pull over", "pullover"], primary: ["dorsal"], secondary: ["biceps"] },
  { keys: ["remo", "row"], primary: ["dorsal"], secondary: ["biceps", "deltoides_post", "trapecio"] },
  { keys: ["curl"], primary: ["biceps"], secondary: ["antebrazo"] },
  { keys: ["triceps", "frances", "pushdown"], primary: ["triceps"], secondary: [] },
  { keys: ["antebrazo", "muneca", "wrist", "granjero", "farmer"], primary: ["antebrazo"], secondary: [] },
  { keys: ["lumbar", "hiperextension", "superman", "good morning"], primary: ["lumbar"], secondary: ["gluteos", "isquios"] },
  { keys: ["oblicuo", "pallof", "twist", "rotacion", "russian", "lenador"], primary: ["oblicuos"], secondary: ["abdominales"] },
  { keys: ["plancha", "plank", "abdominal", "crunch", "sit up", "situp", "rueda", "elevacion de pierna", "pie a barra", "toes to bar", "hollow", "v up"], primary: ["abdominales"], secondary: ["oblicuos"] },
];

// Minúsculas, sin tildes ni signos, palabras separadas por un espacio.
const normalizeName = (str) => ` ${String(str).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim()} `;
// ¿Está la frase como palabras completas? La última palabra acepta plural (-s / -es).
const hasPhrase = (norm, phrase) => new RegExp(` ${phrase.split(" ").map((w) => `${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(s|es)?`).join(" ")} `).test(norm);

// Músculos sugeridos para un nombre, o null si ninguna regla calza.
function suggestMuscles(name) {
  const norm = normalizeName(name);
  const rule = MUSCLE_HINTS.find((r) => r.keys.some((k) => hasPhrase(norm, k)) && (!r.requires || hasPhrase(norm, r.requires)));
  return rule ? { primary: [...rule.primary], secondary: [...rule.secondary] } : null;
}

// Dibujos en bodymap.js (solo datos: MUSCLES y BODY_MAP, trazos MIT de
// react-native-body-highlighter). Cada ejercicio puede tener
// `muscles: {primary: [ids], secondary: [ids]}`; si no lo tiene, no suma.

const muscleLabel = (id) => (typeof MUSCLES !== "undefined" && MUSCLES.find((m) => m.id === id)?.label) || id;
// Qué músculos se dibujan en cada vista (deltoides_ant y serrato solo de frente, deltoides_post solo de espalda…).
const MUSCLE_VIEWS = typeof BODY_MAP === "undefined" ? { front: new Set(), back: new Set() }
  : Object.fromEntries(["front", "back"].map((v) => [v, new Set(BODY_MAP[v].parts.filter((p) => p.m).map((p) => p.m))]));

// Series por músculo de una lista de sesiones guardadas: cada serie hecha
// (sin Calentamiento) suma 1 a cada principal y 0,5 a cada secundario. Una
// serie unilateral cuenta una vez. Los ejercicios que cuentan como saltos
// no suman: su carga va en el ícono de saltos. `unassigned` = series de
// ejercicios sin músculos asignados (sin contar los de saltos).
function muscleSets(sessionList) {
  const map = histMap(), out = {};
  let unassigned = 0, counted = 0;
  for (const s of sessionList)
    for (const e of s.exercises) {
      // Circuito: cada paso con ejercicio suma 1 serie por vuelta hecha (cada
      // lado no duplica); los pasos de nombre libre no suman.
      if (isCircuit(e)) {
        const n = num(e.log?.roundsDone);
        if (!n) continue;
        for (const st of e.steps) {
          const sx = map[st.exerciseId];
          if (!sx || (st.mode === "reps" && countsJumps(sx))) continue; // en reps cuenta como saltos; en tiempo, al mapa
          const mu = musclesOf(sx);
          if (!mu) { unassigned += n; continue; }
          counted += n;
          mu.primary.forEach((id) => { out[id] = (out[id] || 0) + n; });
          mu.secondary.forEach((id) => { out[id] = (out[id] || 0) + n * 0.5; });
        }
        continue;
      }
      const ex = map[e.exerciseId];
      if (!ex || countsJumps(ex)) continue;
      const n = e.sets.filter((st) => st.done !== false && getSetType(st) !== "warmup").length;
      if (!n) continue;
      const mu = musclesOf(ex);
      if (!mu) { unassigned += n; continue; }
      counted += n;
      mu.primary.forEach((id) => { out[id] = (out[id] || 0) + n; });
      mu.secondary.forEach((id) => { out[id] = (out[id] || 0) + n * 0.5; });
    }
  // No enumerables: `unassigned` (series sin músculos) y `counted` (series que suman al mapa).
  Object.defineProperty(out, "unassigned", { value: unassigned, enumerable: false });
  return Object.defineProperty(out, "counted", { value: counted, enumerable: false });
}

// Nivel 0–4 de un valor contra el máximo de su grupo: 0 = nada, si no ceil(4 × v / máx).
const intensity = (v, max) => v > 0 && max > 0 ? Math.min(4, Math.ceil(4 * v / max)) : 0;

// Niveles por vista: cada vista se compara con SU músculo más trabajado.
function muscleLevels(values) {
  return Object.fromEntries(["front", "back"].map((v) => {
    const ids = [...MUSCLE_VIEWS[v]];
    const max = Math.max(0, ...ids.map((id) => values[id] || 0));
    return [v, Object.fromEntries(ids.map((id) => [id, intensity(values[id] || 0, max)]))];
  }));
}

// Principales en nivel 4 y secundarios en nivel 2 (modal, detalle de ejercicio).
function fixedLevels(muscles) {
  const lv = {};
  muscles?.secondary.forEach((id) => { lv[id] = 2; });
  muscles?.primary.forEach((id) => { lv[id] = 4; });
  return { front: lv, back: lv };
}

// Ícono de saltos: silueta de un jugador rematando (sin la pelota), de
// "Hand drawn volleyball silhouette" de Freepik (magnific.com, licencia
// gratuita con atribución: el crédito está en Ajustes → Créditos). Va con
// relleno, no con trazo, para tomar el color de su nivel (currentColor).
const JUMP_SILHOUETTE = "M12.67 19.51C12.38 19.57 12.21 19.67 12.21 19.67C12.21 19.67 12.53 18.47 12.34 17.32C12.34 17.32 12.77 18.84 13.17 19.5C13.17 19.5 13 19.45 12.67 19.51M20.8 6.27L20.58 6.28C20.58 6.28 20.74 6.18 20.8 6.05C20.85 5.93 20.7 5.89 20.69 5.91C20.67 5.92 20.43 6.06 20.43 6.06C20.43 6.06 20.47 5.92 20.34 5.9C20.32 5.9 20.01 6.12 19.77 6.21C19.77 6.21 19.51 6.22 19.44 6.22C19.37 6.22 18.85 6.45 18.77 6.63C18.68 6.8 18.75 7.04 18.67 7.13C18.58 7.23 18.32 7.36 18.32 7.39C18.31 7.42 18.46 7.59 18.85 7.38C18.85 7.38 19.04 7.63 19.04 8.01C19.03 8.39 18.85 8.58 18.9 8.79C18.9 8.79 18.45 8.62 18.14 8.48C17.83 8.34 17.36 8.23 16.97 8.1C16.63 7.98 16.57 7.64 15.93 7.32C15.34 7.01 14.81 6.95 14.81 6.95C14.81 6.95 14.87 6.67 14.92 6.62C14.92 6.62 16.25 6.39 16.54 5.4C16.82 4.42 16.67 3.92 16.32 3.6C15.98 3.28 15.15 2.98 14.88 3.02C14.61 3.06 14.59 3.34 14.59 3.34C14.59 3.34 14.27 3.51 14.21 3.56C14.14 3.6 14.06 3.78 14.06 3.78C14.06 3.78 13.77 3.77 13.62 3.77C13.57 3.77 13.52 3.93 13.57 4.02C13.57 4.02 13.45 4.16 13.34 4.19C13.34 4.19 13.29 4.27 13.33 4.33C13.33 4.33 13.22 4.39 13.25 4.47C13.25 4.47 13.18 4.55 13.14 4.58C13.1 4.61 13 4.72 13.05 4.86C13.12 5.02 13.18 5.09 13.43 5.33C13.47 5.38 13.49 5.73 13.49 5.77C13.48 5.8 13.28 5.96 13.28 5.96C13.28 5.96 13.1 5.75 12.84 5.63C12.58 5.5 11.9 5.24 10.9 5.1C10.81 5.08 9.41 4.71 8.95 4.63C8.81 4.6 8.54 4.23 7.91 3.82C7.27 3.42 5.77 2.85 5.33 2.53C5.19 2.43 4.98 2.02 4.9 1.83C4.82 1.64 4.55 1.43 4.55 1.43C4.55 1.43 4.34 1.16 4.16 1.09C3.97 1.01 3.65 1 3.58 1C3.51 1 3.5 1.07 3.52 1.11C3.52 1.11 3.35 1.09 3.3 1.08C3.24 1.07 3.18 1.21 3.3 1.28C3.42 1.35 3.56 1.35 3.67 1.4C3.77 1.45 3.95 1.66 3.95 1.66C3.95 1.66 3.63 1.51 3.48 1.45C3.34 1.4 3.22 1.31 3.2 1.32C3.18 1.34 3.13 1.52 3.34 1.63C3.55 1.74 3.94 1.98 4 2.06C4.05 2.15 3.96 2.21 3.82 2.19C3.67 2.17 3.3 2.13 3.27 2.14C3.23 2.16 3.23 2.32 3.45 2.35C3.67 2.38 4.04 2.4 4.05 2.41C4.07 2.43 4.13 2.56 4.19 2.6C4.19 2.6 4.32 2.83 4.47 2.98C4.62 3.13 4.86 3.12 4.88 3.13C4.89 3.15 5.86 3.94 6.33 4.33C6.8 4.72 7.55 5.29 7.75 5.36C7.95 5.44 8.21 5.49 8.47 5.65C8.72 5.82 9.98 6.42 10.53 6.63C10.69 6.69 10.91 7.43 10.91 7.61C10.9 7.79 10.27 9.59 10.09 10.24C9.92 10.9 9.81 12.67 9.83 12.96C9.85 13.24 9.44 14.93 9.68 17.38C9.92 19.83 10.66 21.18 11.19 21.38C11.71 21.58 12.81 21.37 14.07 21.38C15.34 21.39 16.15 21.51 16.56 21.64C16.97 21.77 17.55 22 18.19 22.18C18.43 22.25 18.8 22.72 18.91 22.84C19.03 22.96 19.16 23 19.27 22.95C19.39 22.9 19.48 22.46 19.33 22.13C19.19 21.8 18.79 21.16 18.53 20.98C18.27 20.81 18.21 20.56 18.1 20.4C18 20.23 17.35 19.45 17.13 19.46C16.91 19.47 16.67 19.85 16.41 20.38C16.41 20.38 16.06 20.4 15.88 20.34C15.71 20.29 15.55 20.21 15.55 20.21C15.55 20.21 15.93 19.86 16.14 19.37C16.35 18.89 17.2 17.93 17.57 17.31C17.94 16.68 18.34 16.52 18.49 16.5C18.63 16.47 19.26 16.28 19.61 16.36C19.97 16.43 20.37 16.37 20.44 16.23C20.52 16.09 20.47 15.79 20.39 15.59C20.32 15.39 20.07 14.94 19.27 14.91C18.47 14.89 18.33 14.74 17.99 14.66C17.65 14.58 17.06 14.64 16.72 15.05C16.66 15.13 17 15.87 17.04 15.95C17.08 16.03 16.99 16.31 16.97 16.37C16.96 16.43 16.13 16.78 15.63 17.14C15.13 17.51 14.98 17.8 14.98 17.8C14.98 17.8 14.93 16.89 14.64 16.47C14.35 16.05 14.28 15.79 14.29 15.47C14.29 15.14 14.5 14.4 14.13 13.42C13.76 12.43 13.5 12.13 13.52 11.9C13.54 11.68 14.24 10.66 14.65 10.33C15.05 10 15.66 9.72 15.87 9.72C16.08 9.72 16.84 9.83 17.12 9.89C17.39 9.96 19.17 10.67 20.24 10.12C20.34 10.07 20.37 9.66 20.24 8.84C20.1 8.02 19.62 6.98 19.62 6.98C19.61 6.96 19.63 6.9 19.83 6.83C20.03 6.75 20.15 6.61 20.15 6.61C20.15 6.61 20.51 6.56 20.65 6.5C20.83 6.42 20.87 6.32 20.8 6.27";
const jumpIconHTML = (size = 28) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${JUMP_SILHOUETTE}" fill="currentColor"/></svg>`;

// Cuerpo de frente y de espalda, lado a lado. `levels` = {front: {id: 0–4},
// back: {…}}. Opciones: height (px), values (series por músculo, para la
// línea de detalle), jumps ({value, level}: ícono de saltos a la derecha) e
// interactive (tocar un músculo o los saltos muestra su detalle debajo) o
// action (cada músculo dispara esa acción, como en la hoja de selección).
function bodyMapHTML(levels, { height = 200, values = {}, jumps = null, interactive = false, action = null, hint = "" } = {}) {
  if (typeof BODY_MAP === "undefined") return "";
  const fig = (view) => {
    const b = BODY_MAP[view];
    const paths = b.parts.map((p) => !p.m ? `<path class="vt-body-sil" d="${p.d}"/>`
      : `<path class="vt-body-m lvl-${levels[view]?.[p.m] || 0}" d="${p.d}" data-muscle="${p.m}"${interactive
        ? ` data-a="bodymap-pick" data-sets="${values[p.m] || 0}"` : action ? ` data-a="${action}"` : ""}/>`).join("");
    return `<svg class="vt-body" viewBox="${b.viewBox}" style="height:${height}px" role="img" aria-label="Cuerpo de ${view === "front" ? "frente" : "espalda"}">${paths}</svg>`;
  };
  const jumpsHTML = !jumps ? "" : `<button class="vt-jumps lvl-${jumps.level}" ${interactive ? `data-a="bodymap-pick" data-jumps="${jumps.value}"` : "disabled"}>
      ${jumpIconHTML(28)}<b>${fmtNum(jumps.value)}</b><span>saltos</span></button>`;
  const label = Object.entries(values).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])
    .map(([id, v]) => `${muscleLabel(id)} ${fmtNum(v)} series`).join(", ");
  return `<div class="vt-bodymap" ${label ? `aria-label="${esc(label)}"` : ""}>
    <div class="vt-bodymap-figs">${fig("front")}${fig("back")}${jumpsHTML}</div>
    ${interactive ? `<p class="vt-bodymap-info ${hint ? "is-hint" : ""}" aria-live="polite" ${hint ? `data-hint="${esc(hint)}"` : ""}>${esc(hint)}</p>` : ""}
  </div>`;
}

// Sección "Músculos" de una sesión (resumen y detalle de sesión): cuerpo de
// 200px interactivo y el ícono de saltos si los hubo, con su nivel contra la
// sesión con más saltos del historial. Vacía si no suma a nada.
// `animate`: al abrir el resumen, los músculos pasan de --muscle-0 a su nivel.
function sessionMusclesHTML(session, animate = false) {
  const values = muscleSets([session]);
  const jumps = sessionJumps(session);
  if (!Object.keys(values).length && !jumps) return "";
  const map = exMap();
  const maxJumps = Math.max(jumps, ...sessions.map((x) => sessionJumps(x, map)));
  return `<section class="vt-section ${animate ? "anim-muscles" : ""}">
    <p class="vt-section-eyebrow">Músculos</p>
    ${bodyMapHTML(muscleLevels(values), { height: 200, values, interactive: true, jumps: jumps ? { value: jumps, level: intensity(jumps, maxJumps) } : null })}
  </section>`;
}

// "Músculos trabajados": PRIMERA sección de Progreso y su elemento
// principal. Tiene su propio período (settings.musclesRange), independiente
// de la barra Rango, que solo manda en los gráficos.
const MUSCLE_RANGES = [{ id: "week", label: "Esta semana" }, { id: "4w", label: "4 semanas" }, { id: "3m", label: "3 meses" }];
const DAY_MS = 86400000;

// Inicio de la ventana del período `range` que termina en `end` (ms):
// "week" = desde el lunes (igual que los puntos de Esta semana); "4w" y
// "3m" = los últimos 28 y 91 días.
function muscleWindowStart(range, end) {
  if (range === "week") return mondayOf(new Date(end)).getTime();
  return end - (range === "4w" ? 28 : 91) * DAY_MS;
}

function musclesWorkedHTML() {
  const range = MUSCLE_RANGES.some((r) => r.id === settings.musclesRange) ? settings.musclesRange : "week";
  const now = Date.now(), from = muscleWindowStart(range, now);
  const inWin = (a, b) => sessions.filter((s) => { const t = new Date(s.date).getTime(); return t >= a && t <= b; });
  const list = inWin(from, now);
  const values = muscleSets(list);
  const map = histMap(); // con los eliminados: el historial no cambia
  const jumpsOf = (l) => l.reduce((a, s) => a + sessionJumps(s, map), 0);
  const jumps = jumpsOf(list);
  // Nivel de los saltos: contra el máximo de las últimas 12 ventanas del mismo
  // largo (12 semanas, 12 bloques de 4 semanas o 12 trimestres).
  let maxJumps = jumps;
  for (let k = 1, end = from - 1; k < 12; k++) {
    const a = range === "week" ? mondayOf(new Date(end)).getTime() : muscleWindowStart(range, end);
    maxJumps = Math.max(maxJumps, jumpsOf(inWin(a, end)));
    end = a - 1;
  }
  const rows = Object.entries(values).sort((a, b) => b[1] - a[1]);
  const maxAll = rows[0]?.[1] || 0;
  const shown = ui.musclesAll ? rows : rows.slice(0, 5);
  const height = innerWidth < 380 ? 280 : 300;
  // El tono de cada barra es el nivel de ese músculo en el cuerpo (cada vista contra su máximo), no contra el global.
  const levels = muscleLevels(values);
  const bodyLevel = (id) => Math.max(levels.front?.[id] || 0, levels.back?.[id] || 0);
  return `<section class="vt-section vt-section-first vt-muscles-worked" id="muscles-worked">
    <h2 class="vt-mw-title">Músculos trabajados</h2>
    <p class="vt-mw-sub">${fmtNum(values.counted)} serie${values.counted !== 1 ? "s" : ""} · ${list.length} sesi${list.length !== 1 ? "ones" : "ón"}</p>
    <div class="vt-seg" role="group" aria-label="Período del mapa">${MUSCLE_RANGES.map((r) =>
      `<button class="${r.id === range ? "is-active" : ""}" data-a="muscles-range" data-range="${r.id}" aria-pressed="${r.id === range}">${r.label}</button>`).join("")}</div>
    ${bodyMapHTML(levels, { height, values, interactive: true, hint: "Toca un músculo para ver sus series",
      jumps: jumps ? { value: jumps, level: intensity(jumps, maxJumps) } : null })}
    ${rows.length ? `<div class="vt-mw-list">${shown.map(([id, v]) => `<div class="vt-mw-row">
      <span>${esc(muscleLabel(id))}</span>
      <i style="--w:${Math.round(100 * v / maxAll)}%;--c:var(--muscle-${bodyLevel(id)})"></i>
      <b>${fmtNum(v)}</b></div>`).join("")}</div>`
      : `<p class="vt-muted vt-mw-empty">Sin series en este período</p>`}
    ${rows.length > 5 ? `<button class="vt-mw-more" data-a="muscles-all">${ui.musclesAll ? "Ver menos" : `Ver los ${rows.length} músculos`}</button>` : ""}
    ${values.unassigned ? `<button class="vt-muscle-note" data-a="tab" data-tab="ejercicios">${fmtNum(values.unassigned)} serie${values.unassigned !== 1 ? "s" : ""} de ejercicios sin músculos asignados</button>` : ""}
  </section>`;
}

// Cambiar el período (o "Ver los N músculos") redibuja SOLO esta sección: los
// gráficos de abajo no se reconstruyen ni se reaniman. Los cuerpos se
// conservan y solo cambian las clases de nivel, así el fill transiciona.
function updateMusclesWorked() {
  const old = document.getElementById("muscles-worked");
  if (!old) { render(); return; }
  const tmp = document.createElement("div");
  tmp.innerHTML = musclesWorkedHTML();
  const fresh = tmp.firstElementChild;
  const oldBodies = [...old.querySelectorAll(".vt-body")];
  fresh.querySelectorAll(".vt-body").forEach((svg, i) => {
    const keep = oldBodies[i];
    if (!keep) return;
    const oldPaths = keep.querySelectorAll(".vt-body-m");
    svg.querySelectorAll(".vt-body-m").forEach((p, j) => {
      oldPaths[j].setAttribute("class", p.getAttribute("class"));
      oldPaths[j].dataset.sets = p.dataset.sets;
    });
    svg.replaceWith(keep);
  });
  old.replaceWith(fresh);
}

// Tocar un músculo (o los saltos) de un mapa interactivo: resalta ese músculo
// en todos sus cuerpos y escribe su detalle debajo. Estado de pantalla, sin
// render(): no se guarda ni redibuja (en Progreso no reanima los gráficos).
function pickBodyMap(el) {
  const map = el.closest(".vt-bodymap");
  clearBodyMapPicks();
  if (!map) return;
  const info = map.querySelector(".vt-bodymap-info");
  info.classList.remove("is-hint");
  if (el.dataset.jumps != null) {
    el.classList.add("is-picked");
    info.textContent = `${fmtNum(el.dataset.jumps)} saltos en gimnasio`;
    return;
  }
  const id = el.dataset.muscle, n = num(el.dataset.sets);
  map.querySelectorAll(`[data-muscle="${id}"]`).forEach((p) => p.classList.add("is-picked"));
  info.textContent = `${muscleLabel(id)} · ${fmtNum(n)} serie${n === 1 ? "" : "s"}`;
}
function clearBodyMapPicks() {
  document.querySelectorAll(".vt-bodymap .is-picked").forEach((p) => p.classList.remove("is-picked"));
  document.querySelectorAll(".vt-bodymap-info").forEach((p) => {
    p.textContent = p.dataset.hint || ""; // vuelve al texto de ayuda, si lo tiene
    p.classList.toggle("is-hint", !!p.dataset.hint);
  });
}

/* ------------------------------ "Tus ejercicios" ------------------------------ */

// Los destacados que eligió el usuario (hasta 5, los mismos del viejo panel
// "Tus máximos"); si no eligió ninguno, los 5 más entrenados. Los de tiempo
// quedan fuera de la lista automática igual que del selector de destacados —
// se llega a su detalle por "Ver todos".
function featuredIds() {
  const map = exMap();
  const chosen = (settings.featuredExercises || []).filter((id) => map[id]); // ids huérfanos se ignoran
  if (chosen.length) return chosen;
  const counts = {};
  sessions.forEach((s) => exItems(s.exercises).forEach((e) => {
    if (e.sets.length && map[e.exerciseId] && map[e.exerciseId].type !== "time")
      counts[e.exerciseId] = (counts[e.exerciseId] || 0) + 1;
  }));
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id]) => id);
}

// Mini curva SVG (72×24 por defecto; la pestaña Ejercicios la usa a 56×20)
// con una marca por sesión. La escala Y va del mínimo al máximo del propio
// ejercicio (no desde 0): acá importa la forma de la tendencia, el valor
// exacto va al lado en texto.
function sparklineHTML(values, W = 72, H = 24) {
  const PAD = 3;
  if (!values.length) return `<svg class="vt-spark" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"></svg>`;
  const min = Math.min(...values), max = Math.max(...values);
  const x = (i) => values.length === 1 ? W - PAD : PAD + i * (W - 2 * PAD) / (values.length - 1);
  const y = (v) => max === min ? H / 2 : H - PAD - (v - min) * (H - 2 * PAD) / (max - min);
  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
  const last = pts[pts.length - 1].split(",");
  return `<svg class="vt-spark" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
    ${values.length > 1 ? `<polyline points="${pts.join(" ")}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
    <circle cx="${last[0]}" cy="${last[1]}" r="2.5" fill="currentColor"/>
  </svg>`;
}

function exerciseRowHTML(exId) {
  const st = exerciseStats()[exId];
  const metric = st?.metric || "weight";
  const cutoff = Date.now() - rangeToDays(ui.progressRange) * 86400000;
  const data = (st?.points || []).filter((p) => new Date(p.date).getTime() >= cutoff);
  const words = RANGE_WORDS[ui.progressRange] || "2 meses";
  const current = data[data.length - 1];
  const delta = data.length > 1 ? current.v - data[0].v : 0;
  const sub = !current ? `sin registros en ${words}`
    : delta === 0 ? `sin cambios en ${words}`
    : `<b class="${delta > 0 ? "vt-sum-up" : ""}">${fmtMetric(delta, metric, true)}</b> en ${words}`;
  // El valor grande es el RÉCORD histórico (coincide con "Récords
  // recientes"); si la última sesión quedó por debajo, el subtítulo lo dice.
  const lastPt = st?.points[st.points.length - 1];
  const belowRecord = st && st.best !== null && lastPt && lastPt.v < st.best ? ` · última ${fmtMark(exId, lastPt.v, metric)}` : "";
  const [val, unit] = st && st.best !== null ? fmtMark(exId, st.best, metric).split(" ") : ["—", ""];
  return `<button class="vt-exrow" data-a="prog-detail-open" data-id="${esc(exId)}">
    <span class="vt-exrow-text"><span class="vt-exrow-name">${esc(exName(exId))}</span><span class="vt-exrow-sub">${sub}${belowRecord}</span></span>
    ${sparklineHTML(data.map((p) => p.v))}
    <span class="vt-exrow-value">${val}${unit ? `<small>${unit}</small>` : ""}</span>
  </button>`;
}

function yourExercisesHTML() {
  const ids = featuredIds();
  return `<section class="vt-section">
    <div class="vt-sec-head">
      <p class="vt-section-eyebrow">Tus ejercicios</p>
      <button class="vt-text-btn" data-a="featured-sheet-open">Editar</button>
    </div>
    <div class="vt-rows">${ids.map(exerciseRowHTML).join("")}</div>
    <button class="vt-text-btn" data-a="picker-open" data-ctx="detail">Ver todos</button>
  </section>`;
}

// Hoja "Editar" de Tus ejercicios: el selector de destacados de siempre
// (quitar con ✕, agregar abre el picker) — hasta 5.
function featuredSheetHTML() {
  const map = exMap();
  const ids = (settings.featuredExercises || []).filter((id) => map[id]);
  return `
    <div class="vt-modal-backdrop" data-a="featured-sheet-close">
      <div class="vt-modal" data-stop="1">
        <div class="vt-modal-head">
          <h2 class="vt-modal-title">Tus ejercicios</h2>
          <button class="vt-btn-ghost" data-a="featured-sheet-close" aria-label="Cerrar">${icon("x", 18)}</button>
        </div>
        <div class="vt-modal-body">
          ${ids.length ? "" : `<p class="vt-muted vt-modal-note">Destaca hasta 5 ejercicios. Mientras no elijas ninguno, se muestran los 5 que más entrenas.</p>`}
          ${ids.map((id) => `<div class="vt-modal-row vt-modal-row-static">
            <span class="vt-dotgroup" style="background:${exGroupColor(map[id]) || "var(--text-dim)"}"></span>
            <span class="vt-modal-row-name">${esc(map[id].name)}</span>
            <button class="vt-btn-ghost vt-danger" data-a="featured-remove" data-id="${esc(id)}" aria-label="Quitar de destacados">${icon("x", 16)}</button>
          </div>`).join("")}
          ${ids.length < 5 ? `<button class="vt-modal-row vt-modal-row-action" data-a="picker-open" data-ctx="featured">${icon("plus", 16)} Agregar ejercicio</button>` : ""}
        </div>
      </div>
    </div>`;
}

/* ----------------------------- Detalle de ejercicio ----------------------------- */

// Línea bajo el 1RM (solo peso × reps): "Estimado: 67,5 kg de 53 × 8" + botón
// "Usar". Aparece si no hay 1RM guardado, o si el guardado difiere más de un
// 5% del estimado (hacia cualquier lado).
// ¿Se sugiere este 1RM estimado? Solo peso × reps; sin 1RM guardado, o si
// difiere más de 5 % del guardado (mismo umbral en el detalle y en el resumen).
function suggestsOneRM(exId, est) {
  if (!exMap()[exId] || exType(exId) !== "weight" || !(est > 0)) return false;
  const saved = num(exMap()[exId]?.oneRM);
  return !(saved > 0) || Math.abs(est - saved) / saved > 0.05;
}

function oneRMHintHTML(ex) {
  const b = bestEpley(ex.id);
  if (!b || !suggestsOneRM(ex.id, b.est)) return "";
  return `<div class="vt-hint-row">
    <span>Estimado: <b>${fmtNum(b.est)} kg</b> <span class="vt-hint-dim">de ${fmtNum(b.weight)} × ${b.reps}</span></span>
    <button class="vt-text-btn" data-a="onerm-use" data-id="${esc(ex.id)}" data-value="${b.est}">Usar</button>
  </div>`;
}

// Músculos en el detalle de ejercicio: cuerpo de 160px con principales y
// secundarios, o "Sin músculos asignados · Asignar" (abre el modal con la hoja).
function exerciseMusclesHTML(ex) {
  if (countsJumps(ex)) return `<p class="vt-muted vt-ex-muscles-text">Cuenta como saltos: no aparece en el mapa.</p>`;
  const mu = musclesOf(ex);
  if (!mu) return `<p class="vt-muted vt-ex-muscles-text">Sin músculos asignados · <button class="vt-text-btn" data-a="ex-edit" data-id="${esc(ex.id)}" data-sheet="muscles">Asignar</button></p>`;
  const names = (ids) => ids.map(muscleLabel).join(", ");
  return `<div class="vt-ex-muscles">${bodyMapHTML(fixedLevels(mu), { height: 160 })}
    <p class="vt-muted vt-ex-muscles-text">${[mu.primary.length ? `Principales: ${esc(names(mu.primary))}` : "", mu.secondary.length ? `Secundarios: ${esc(names(mu.secondary))}` : ""].filter(Boolean).join(" · ")}</p></div>`;
}

// Pantalla que se abre al tocar un ejercicio — en "Tus ejercicios" de
// Progreso o en la pestaña Ejercicios (filas y Recientes): gráfico con
// toggle de métrica y soporte unilateral, rango, 1RM editable y compartir PR.
// Editar y Eliminar el ejercicio viven en el ⋯ del encabezado.
function exerciseDetailHTML() {
  const exId = ui.progressDetail;
  const ex = exMap()[exId];
  const options = metricOptions(exId);
  if (!ui.progressMetric || !options.some((o) => o.id === ui.progressMetric)) ui.progressMetric = options[0].id;
  const metric = ui.progressMetric;
  // Unilateral: solo la métrica "reps" se desglosa por lado — peso es
  // compartido y volumen ya suma ambos lados, ahí un único dataset alcanza.
  const splitBySide = exUnilateral(exId) && metric === "reps";

  let cells;
  if (splitBySide) {
    const dataL = progressDataSide(exId, "repsL"), dataR = progressDataSide(exId, "repsR");
    const curL = dataL[dataL.length - 1], curR = dataR[dataR.length - 1];
    cells = [{ label: "Izquierda", v: curL?.v }, { label: "Derecha", v: curR?.v }].map((c) => ({ label: c.label, text: c.v == null ? "—" : fmtMetric(c.v, "reps") }));
  } else {
    const data = progressData(exId, metric);
    const m = metric === "volume" ? "weight" : metric; // el volumen se muestra en kg
    const current = data[data.length - 1];
    cells = [
      { label: "Actual", text: current ? fmtMetric(current.v, m) : "—" },
      { label: `En ${RANGE_WORDS[ui.progressRange]}`, text: data.length > 1 ? fmtMetric(current.v - data[0].v, m, true) : "—" },
    ];
  }
  const strip = statStripHTML(cells.map((c) => { const [value, unit] = c.text.split(" "); return { label: c.label, value, unit }; }));

  const lastPR = computeAllPRs().find((p) => p.exerciseId === exId);
  // Sprint: una marca por distancia (y superficie), no solo la última.
  const marks = ex.type === "sprint" ? Object.entries(priorStats(exId).best).map(([k, ms]) => { const [d, sf, me] = k.split("|"); return { d: +d, name: `${SURFACES[sf]}${me === "camara" ? ", con cámara" : ""}`, value: fmtSprint({ distance: d, timeMs: ms }) }; }).sort((x, y) => x.d - y.d) : [];
  const hasHistory = !!exerciseStats()[exId];
  const hasData = splitBySide
    ? progressDataSide(exId, "repsL").length > 0
    : progressData(exId, metric).length > 0;
  return `
    <header class="vt-header">
      <div class="vt-header-brand">
        <button class="vt-btn-icon" data-a="prog-detail-close" aria-label="Volver">${icon("back", 24)}</button>
        <div class="vt-detail-title"><p class="vt-eyebrow">${esc(exGroupLabel(ex))}</p><h1 class="vt-header-title-sm">${esc(ex.name)}</h1></div>
      </div>
      <button class="vt-more-btn" data-a="sheet-open" data-kind="exercise" data-id="${esc(exId)}" aria-label="Opciones del ejercicio">${icon("more", 20)}</button>
    </header>
    ${exerciseMusclesHTML(ex)}
    ${howToSectionHTML(ex)}
    ${!hasHistory ? `<p class="vt-muted vt-detail-empty">Sin registros todavía. Cuando lo entrenes, acá va a aparecer su gráfico.</p>` : `${strip}
    <section class="vt-section">
      <div class="vt-sec-head">
        <div class="vt-pills">
          ${options.map((o) => `<button class="${metric === o.id ? "is-active" : ""}" data-a="prog-metric" data-m="${o.id}" aria-pressed="${metric === o.id}">${o.label}</button>`).join("")}
        </div>
        ${rangeChipsHTML()}
      </div>
      ${hasData
        ? `<div class="vt-chart-flat"><canvas id="prog-canvas" height="220"></canvas></div>`
        : `<p class="vt-muted">Sin registros en ${RANGE_WORDS[ui.progressRange]}.</p>`}
    </section>`}
    ${noLoad(ex.type) ? "" : `<section class="vt-section">
      <p class="vt-section-eyebrow">1RM</p>
      <div class="vt-rows"><label class="vt-row vt-row-center">
        <span class="vt-row-name">Tu máximo a una repetición</span>
        <span class="vt-row-input"><input type="number" inputmode="decimal" class="vt-input vt-num vt-max-input" placeholder="—"
          value="${num(ex.oneRM) > 0 ? num(ex.oneRM) : ""}" data-i="featured-rm" data-id="${esc(exId)}"
          autocomplete="off" autocorrect="off" spellcheck="false" name="f_maxrm_${exId}"> kg</span>
      </label></div>
      ${oneRMHintHTML(ex)}
    </section>`}
    ${!lastPR ? "" : `<section class="vt-section">
      <p class="vt-section-eyebrow vt-eyebrow-pr">${marks.length ? "Tus mejores tiempos" : "Último récord"}</p>
      <div class="vt-records">${(marks.length ? marks : [{ name: fmtDate(lastPR.date), value: fmtPRValue(lastPR) }]).map((m) => `<div class="vt-record">
        <span class="vt-pr">${icon("trophy", 16)}</span>
        <div class="vt-record-main"><span class="vt-record-name">${m.name}</span></div>
        <span class="vt-record-value">${m.value}</span>
      </div>`).join("")}</div>
      <button class="vt-btn-outline vt-flex-center vt-section-btn" data-a="pr-share" data-id="${esc(exId)}">${icon("share", 16)} Compartir récord</button>
    </section>`}`;
}

// "Cómo se hace" en el detalle de ejercicio (solo con las guías encendidas):
// imagen principal, variante más fácil y pasos, todo editable desde acá.
const mediaImgHTML = (exId, role, name) =>
  `<figure class="vt-howto-img ${role === "easier" ? "is-easier" : ""}"><img data-media="${esc(mediaKey(exId, role))}" alt="${role === "easier" ? "Variante más fácil" : "Cómo se hace"}: ${esc(name)}"></figure>`;
const mediaFileHTML = (exId, role, label) =>
  `<label class="vt-text-btn vt-howto-link">${label}<input type="file" accept="image/*" data-c="media-file" data-id="${esc(exId)}" data-role="${esc(role)}" autocomplete="off"></label>`;
const howToStepsHTML = (steps) => `<ol class="vt-howto-steps">${steps.map((t, i) =>
  `<li><span class="vt-howto-n">${i + 1}</span><span>${esc(t)}</span></li>`).join("")}</ol>`;

function howToSectionHTML(ex) {
  if (!settings.exerciseGuides) return "";
  const steps = ex.howTo?.steps || [];
  const main = hasMedia(ex.id, "main"), easier = hasMedia(ex.id, "easier");
  const imgActions = (role) => `<div class="vt-howto-actions">
      ${mediaFileHTML(ex.id, role, "Cambiar imagen")}
      <button class="vt-text-btn vt-howto-link vt-howto-danger" data-a="media-remove" data-id="${esc(ex.id)}" data-role="${esc(role)}">Quitar</button>
    </div>`;
  const images = !mediaReady ? "" : `
    ${main ? mediaImgHTML(ex.id, "main", ex.name) + imgActions("main") : mediaFileHTML(ex.id, "main", "+ Agregar imagen")}
    ${easier ? `<p class="vt-howto-label">Variante más fácil</p>${mediaImgHTML(ex.id, "easier", ex.name)}${imgActions("easier")}`
      : main ? mediaFileHTML(ex.id, "easier", "+ Agregar variante más fácil") : ""}`;
  const stepsBlock = ui.howToEdit === ex.id
    ? `<label class="vt-howto-edit">
        <span class="vt-howto-label">Un paso por línea (máximo 12)</span>
        <textarea class="vt-input vt-textarea" id="howto-text" rows="6" autocomplete="off">${esc(steps.join("\n"))}</textarea>
      </label>
      <div class="vt-howto-actions">
        <button class="vt-text-btn vt-howto-link" data-a="howto-save" data-id="${esc(ex.id)}">Guardar pasos</button>
        <button class="vt-text-btn vt-howto-link vt-howto-muted" data-a="howto-cancel">Cancelar</button>
      </div>`
    : steps.length
      ? `${howToStepsHTML(steps)}<button class="vt-text-btn vt-howto-link" data-a="howto-edit" data-id="${esc(ex.id)}">Editar pasos</button>`
      : `<button class="vt-text-btn vt-howto-link" data-a="howto-edit" data-id="${esc(ex.id)}">+ Agregar pasos</button>`;
  return `<section class="vt-section vt-howto">
    <p class="vt-section-eyebrow">Cómo se hace</p>
    ${images}
    ${stepsBlock}
  </section>`;
}

// Hoja "Cómo se hace" (botón ⓘ): nota de la rutina, imagen, pasos y variante
// más fácil. Sin "Ver ejercicio completo" en la sesión en vivo (no sacar a
// nadie de la sesión). Al cerrarla se revocan los object URL.
function howToSheetHTML() {
  const { exId, note, ctx } = ui.howToSheet;
  const ex = exMap()[exId];
  if (!ex) return "";
  const steps = ex.howTo?.steps || [];
  return `
    <div class="vt-modal-backdrop" data-a="howto-close">
      <div class="vt-modal vt-howto-sheet" data-stop="1" aria-label="Cómo se hace: ${esc(ex.name)}">
        <div class="vt-modal-head">
          <div class="vt-howto-title"><h2 class="vt-modal-title">${esc(ex.name)}</h2><p class="vt-howto-sub">Cómo se hace</p></div>
          <button class="vt-btn-ghost" data-a="howto-close" aria-label="Cerrar">${icon("x", 18)}</button>
        </div>
        <div class="vt-modal-body vt-howto-body">
          ${note ? `<p class="vt-howto-label">Nota de la rutina</p><p class="vt-howto-note">${esc(note)}</p>` : ""}
          ${hasMedia(exId, "main") ? mediaImgHTML(exId, "main", ex.name) : ""}
          ${steps.length ? howToStepsHTML(steps) : ""}
          ${hasMedia(exId, "easier") ? `<p class="vt-howto-label">Variante más fácil</p>${mediaImgHTML(exId, "easier", ex.name)}` : ""}
          ${ctx === "live" ? "" : `<button class="vt-text-btn vt-howto-link" data-a="howto-full" data-id="${esc(exId)}">Ver ejercicio completo</button>`}
        </div>
      </div>
    </div>`;
}

/* --------------------------------- Vista principal de Progreso -------------------------------- */

// Pestañas superiores de Progreso — Historial se fusionó acá, dejó de ser
// una pestaña propia (ver NAV_ITEMS). Estilo subrayado, sin cajas.
const PROGRESS_SECTIONS = [{ id: "resumen", label: "Resumen" }, { id: "historial", label: "Historial" }];

function progressSectionToggleHTML() {
  return `<div class="vt-tabs">
    ${PROGRESS_SECTIONS.map((s) => `<button class="${ui.progressSection === s.id ? "is-active" : ""}" data-a="progress-section" data-section="${s.id}" aria-pressed="${ui.progressSection === s.id}">${s.label}</button>`).join("")}
  </div>`;
}

function progressHTML() {
  const head = `<header class="vt-header">${tabHeaderHTML("Progreso")}</header>`;
  const toggle = progressSectionToggleHTML();

  if (ui.progressSection === "historial") return `${head}${toggle}${historyListHTML()}`;

  if (sessions.length === 0)
    return `${head}${toggle}${emptyHTML("Todavía no hay nada que mostrar", "Registra al menos una sesión y tu progreso va a empezar a aparecer acá.",
      `<button class="vt-btn-primary" data-a="tab" data-tab="rutinas">Empezar una sesión</button>`)}`;

  const ws = weeklyStats();
  const vol = ws.volume >= 1000
    ? { value: (ws.volume / 1000).toLocaleString("es-CL", { maximumFractionDigits: 1 }), unit: "t" }
    : { value: Math.round(ws.volume).toLocaleString("es-CL"), unit: "kg" };
  const monthly = bucketGranularity(ui.progressRange) === "month";
  const reparto = groupSetCounts(sessionsInRange(ui.progressRange).flatMap((s) => s.exercises));

  return `${head}${toggle}
    ${musclesWorkedHTML()}
    <section class="vt-section">
      <p class="vt-section-eyebrow">Esta semana</p>
      ${weekDotsHTML()}
    </section>
    <div class="vt-section">${statStripHTML([
      { label: "Sesiones", value: ws.count },
      { label: "Volumen", value: vol.value, unit: vol.unit },
      { label: "Racha", value: ws.streak, unit: "sem" },
    ])}</div>
    <div class="vt-range-bar">
      <p class="vt-section-eyebrow">Rango</p>
      ${rangeChipsHTML()}
    </div>
    <section class="vt-section">
      <p class="vt-section-eyebrow">Volumen ${monthly ? "mensual" : "semanal"}</p>
      ${computeBuckets(ui.progressRange).length
        ? `<div class="vt-chart-flat"><canvas id="prog-canvas" height="200"></canvas></div>`
        : `<p class="vt-muted">Sin sesiones en ${RANGE_WORDS[ui.progressRange]}.</p>`}
    </section>
    ${jumpsSectionHTML()}
    ${sprintsSectionHTML()}
    ${loadSectionHTML()}
    ${reparto.length ? `<section class="vt-section"><p class="vt-section-eyebrow">Reparto</p>${repartoHTML(reparto)}</section>` : ""}
    ${recentRecordsHTML()}
    ${yourExercisesHTML()}`;
}

// "Saltos en gimnasio": solo aparece si algún ejercicio que cuenta como
// saltos tiene historial. Sin alertas ni umbrales — solo el dato.
function jumpsSectionHTML() {
  const map = histMap(); // con los eliminados: el historial no cambia
  if (!sessions.some((s) => sessionJumps(s, map) > 0)) return "";
  // Comparación justa: esta semana (que va a medias) contra la semana pasada
  // HASTA el mismo día y hora, no contra la semana pasada completa.
  const now = Date.now(), weekStart = mondayOf(new Date()).getTime(), WEEK = 7 * 86400000;
  const sumBetween = (from, to) => sessions.filter((s) => { const t = new Date(s.date).getTime(); return t >= from && t <= to; })
    .reduce((a, s) => a + sessionJumps(s, map), 0);
  return `<section class="vt-section">
    <p class="vt-section-eyebrow">Saltos en gimnasio</p>
    <p class="vt-big-stat">${fmtNum(sumBetween(weekStart, now))}<small>esta semana · vs ${fmtNum(sumBetween(weekStart - WEEK, now - WEEK))} a esta altura la semana pasada</small></p>
    ${computeBuckets(ui.progressRange).length ? `<div class="vt-chart-flat"><canvas id="jumps-canvas" height="160"></canvas></div>` : ""}
    <p class="vt-footnote">Solo saltos registrados en tus sesiones de pesas. No incluye cancha.</p>
  </section>`;
}

// "Sprints": como los saltos, cuántos y cuántos metros. Solo si hay alguno.
function sprintsSectionHTML() {
  const map = histMap();
  if (!sessions.some((s) => sessionSprints(s, map).n > 0)) return "";
  const now = Date.now(), weekStart = mondayOf(new Date()).getTime(), WEEK = 7 * 86400000;
  const sum = (from, to) => sessions.filter((s) => { const t = new Date(s.date).getTime(); return t >= from && t <= to; })
    .map((s) => sessionSprints(s, map)).reduce((a, x) => ({ n: a.n + x.n, m: a.m + x.m }), { n: 0, m: 0 });
  const w = sum(weekStart, now), prev = sum(weekStart - WEEK, now - WEEK);
  return `<section class="vt-section">
    <p class="vt-section-eyebrow">Sprints</p>
    <p class="vt-big-stat">${fmtNum(w.m)} m<small>esta semana, en ${w.n} sprint${w.n !== 1 ? "s" : ""}. ${fmtNum(prev.m)} m a esta altura la semana pasada</small></p>
    ${computeBuckets(ui.progressRange).length ? `<div class="vt-chart-flat"><canvas id="sprints-canvas" height="160"></canvas></div>` : ""}
  </section>`;
}

// "Carga semanal": RPE de sesión × minutos, sumando solo las sesiones que
// tienen RPE. Aparece cuando al menos una sesión respondió la pregunta.
function loadSectionHTML() {
  if (!sessions.some((s) => s.rpe)) return "";
  const monthly = bucketGranularity(ui.progressRange) === "month";
  const buckets = computeBuckets(ui.progressRange);
  const missing = buckets.reduce((a, b) => a + b.sessions.filter((s) => !s.rpe).length, 0);
  return `<section class="vt-section">
    <p class="vt-section-eyebrow">Carga ${monthly ? "mensual" : "semanal"}</p>
    ${buckets.length ? `<div class="vt-chart-flat"><canvas id="load-canvas" height="160"></canvas></div>` : ""}
    <p class="vt-footnote">RPE de sesión × minutos. Solo sesiones donde respondiste la pregunta.${missing ? ` ${missing} sesi${missing !== 1 ? "ones" : "ón"} sin RPE.` : ""}</p>
  </section>`;
}

// Estilo común de ejes para los dos gráficos (barras de volumen y línea del
// detalle): ticks mono 10px, sin grilla en X, grilla Y tenue, sin bordes de
// eje ni leyenda. El eje Y SIEMPRE parte en 0 — con un solo punto Chart.js
// centraba el eje en el dato y mostraba valores negativos (−1,0 a 1,0).
// yMin > 0 solo lo usa el gráfico de peso máx. del detalle de ejercicio: ahí
// partir en 0 aplastaba la curva contra el techo.
function chartScales(yFormat, yMin = 0) {
  const tick = { color: cssVar("--text-dim"), font: { family: cssVar("--font"), size: parseInt(cssVar("--fs-xs"), 10) || 11 } };
  return {
    // align "inner": la primera y la última fecha se alinean hacia adentro (si no, la última se corta a 360px).
    x: { grid: { display: false }, border: { display: false }, ticks: { ...tick, maxRotation: 0, autoSkipPadding: 8, align: "inner" } },
    y: {
      // yMin > 0 va como suggestedMin (no min): Chart.js redondea el piso a
      // una marca pareja (60, 80, 100) en vez de poner una marca suelta en 55.
      beginAtZero: yMin === 0, ...(yMin > 0 ? { suggestedMin: yMin } : { min: 0 }), grace: "8%", // aire arriba: sin esto el punto/barra más alto queda cortado contra el borde
      grid: { color: cssVar("--line") }, border: { display: false },
      ticks: { ...tick, maxTicksLimit: 4, callback: yFormat },
    },
  };
}

// Texto alternativo de un gráfico (el canvas no se lee solo): qué muestra,
// el valor del último punto y el máximo del rango.
function chartSummary(title, labels, values, fmt) {
  if (!values.length) return title;
  const max = Math.max(...values), iMax = values.indexOf(max);
  return `${title}. ${labels[labels.length - 1]}: ${fmt(values[values.length - 1])}. Máximo: ${fmt(max)}, ${labels[iMax]}.`;
}
function describeChart(canvas, text) {
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", text);
}

// Gráfico de barras por período (volumen, saltos, carga): el período actual
// en azul, el resto apagado. Devuelve la instancia, o null si no hay canvas.
function mountBars(canvasId, buckets, values, yFormat, tooltipFormat, title) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;
  describeChart(canvas, chartSummary(title, buckets.map((b) => b.label), values, tooltipFormat));
  const scales = chartScales(yFormat);
  // Etiquetas del eje X contadas desde la ÚLTIMA barra (el período actual
  // siempre lleva fecha): una de cada `every`, según el ancho disponible.
  const every = Math.max(1, Math.ceil(buckets.length / Math.max(3, Math.floor(canvas.parentElement.clientWidth / 56))));
  scales.x.ticks = { ...scales.x.ticks, autoSkip: false,
    callback: (v, i) => (buckets.length - 1 - i) % every === 0 ? buckets[i].label : "" };
  return new Chart(canvas, {
    type: "bar",
    data: {
      labels: buckets.map((b) => b.label),
      datasets: [{ data: values, backgroundColor: buckets.map((b) => cssVar(b.isCurrent ? "--blue" : "--surface-2")), borderRadius: 4 }],
    },
    options: {
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => tooltipFormat(c.parsed.y) } } },
      scales,
    },
  });
}

let chartAnimationDefault; // la animación de fábrica de Chart.js, para poder volver a ella
function mountChart(animate = true) {
  if (typeof Chart === "undefined") return;
  chartAnimationDefault ??= Chart.defaults.animation;
  Chart.defaults.animation = animate && !matchMedia("(prefers-reduced-motion: reduce)").matches ? chartAnimationDefault : false;
  if (chart) { chart.destroy(); chart = null; }
  extraCharts.forEach((c) => c.destroy());
  extraCharts = [];

  if (!ui.progressDetail) {
    // Resumen de Progreso: volumen (gráfico principal) + saltos y carga si corresponden.
    const buckets = computeBuckets(ui.progressRange);
    const per = bucketGranularity(ui.progressRange) === "month" ? "mensual" : "semanal";
    const sumBy = (fn) => buckets.map((b) => Math.round(b.sessions.reduce((a, s) => a + fn(s), 0)));
    const volume = sumBy((s) => sessionVolume(s, false));
    const inTons = Math.max(0, ...volume) >= 1000;
    chart = mountBars("prog-canvas", buckets, volume,
      (v) => inTons ? `${(v / 1000).toLocaleString("es-CL", { maximumFractionDigits: 1 })}t` : fmtNum(v),
      (v) => `${fmtNum(v)} kg`, `Volumen ${per}`);
    const map = histMap();
    [
      mountBars("jumps-canvas", buckets, sumBy((s) => sessionJumps(s, map)), fmtNum, (v) => `${fmtNum(v)} saltos`, `Saltos en gimnasio, ${per}`),
      mountBars("sprints-canvas", buckets, sumBy((s) => sessionSprints(s, map).m), fmtNum, (v) => `${fmtNum(v)} m`, `Metros de sprint, ${per}`),
      mountBars("load-canvas", buckets, sumBy((s) => sessionLoad(s) || 0), fmtNum, (v) => `${fmtNum(v)} UA`, `Carga ${per}`),
    ].forEach((c) => { if (c) extraCharts.push(c); });
    return;
  }

  const canvas = document.getElementById("prog-canvas");
  if (!canvas) return;
  // Detalle de ejercicio. Azul para la serie principal; ámbar no se usa acá
  // (reservado para PR) — en unilateral el segundo lado va en blanco.
  const exId = ui.progressDetail, metric = ui.progressMetric;
  const line = (label, data, color) => ({ label, data: data.map((p) => p.v), borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 3, cubicInterpolationMode: "monotone" }); // monotone: la curva no se pasa de los puntos (ni baja de 0)
  const isSprint = metric.startsWith("sprint:");
  const yFormat = (v) => isSprint ? fmtSprintSecs(v) : metric === "seconds" ? fmtClockInput(v) : fmtNum(v);
  const splitBySide = exUnilateral(exId) && metric === "reps";
  let labels, datasets, yMin = 0;
  if (splitBySide) {
    const dataL = progressDataSide(exId, "repsL"), dataR = progressDataSide(exId, "repsR");
    labels = (dataL.length >= dataR.length ? dataL : dataR).map((p) => p.date);
    datasets = [line("Izquierda", dataL, cssVar("--blue")), line("Derecha", dataR, cssVar("--text"))];
  } else {
    const data = progressData(exId, metric);
    labels = data.map((p) => p.date);
    datasets = [line("", data, cssVar("--blue"))];
    // Peso máx.: el eje parte cerca del valor más bajo del rango (un 15%
    // abajo; Chart.js lo baja a la marca pareja más cercana). El resto de las
    // métricas (volumen, reps, tiempo) sigue partiendo en 0.
    if (isSprint && data.length) yMin = Math.min(...data.map((p) => p.v)) * 0.97;
    if (metric === "weight" && data.length)
      yMin = Math.max(0, Math.min(...data.map((p) => p.v)) * 0.85);
  }
  const metricLabel = metricOptions(exId).find((o) => o.id === metric)?.label || "";
  describeChart(canvas, datasets.map((d) => chartSummary(`${exName(exId)}, ${metricLabel}${d.label ? ` ${d.label.toLowerCase()}` : ""} en ${RANGE_WORDS[ui.progressRange]}`, labels, d.data, yFormat)).join(" "));
  chart = new Chart(canvas, {
    type: "line",
    data: { labels, datasets },
    options: {
      plugins: {
        legend: { display: splitBySide, labels: { color: cssVar("--text-dim"), boxWidth: 10, boxHeight: 10, font: { family: cssVar("--font"), size: parseInt(cssVar("--fs-xs"), 10) || 11 } } },
        tooltip: { callbacks: { label: (c) => `${c.dataset.label ? c.dataset.label + ": " : ""}${yFormat(c.parsed.y)}` } },
      },
      // Sprint: eje al revés, para que mejorar (menos tiempo) sea subir.
      scales: ((s) => { if (isSprint) s.y.reverse = true; return s; })(chartScales(yFormat, yMin)),
    },
  });
}

/* ---------------------------------- Vista Ajustes -------------------------------- */

function settingsHTML() {
  return `
    <header class="vt-header">
      ${tabHeaderHTML("Ajustes")}
    </header>
    <p class="vt-section-eyebrow">General</p>
    <label class="vt-settings-row">
      <div class="vt-settings-label">Sonido<small>Bocina al terminar el descanso</small></div>
      <input type="checkbox" class="vt-switch" ${settings.sound ? "checked" : ""} data-c="set-sound" autocomplete="off">
    </label>
    <label class="vt-settings-row">
      <div class="vt-settings-label">Vibración<small>Si tu teléfono lo permite</small></div>
      <input type="checkbox" class="vt-switch" ${settings.vibrate ? "checked" : ""} data-c="set-vibrate" autocomplete="off">
    </label>
    <label class="vt-settings-row">
      <div class="vt-settings-label">Guías de ejercicios<small>Imágenes y pasos de cómo se hace cada ejercicio</small></div>
      <input type="checkbox" class="vt-switch" ${settings.exerciseGuides ? "checked" : ""} data-c="set-guides" autocomplete="off">
    </label>
    ${circuits.length ? `<button class="vt-settings-row vt-settings-link" data-a="saved-circuits-open">
      <span class="vt-settings-label">Circuitos guardados<small>${circuits.length} circuito${circuits.length !== 1 ? "s" : ""} para reusar</small></span>
      <span class="vt-cat-chev">${icon("chevRight", 16)}</span>
    </button>` : ""}
    <p class="vt-section-eyebrow" style="margin-top:var(--sp-6)">Datos</p>
    <div class="vt-settings-row">
      <div class="vt-settings-label">Exportar datos<small>Último respaldo: ${settings.lastExportAt ? fmtRelDate(settings.lastExportAt) : "nunca"}</small>${settings.exerciseGuides
        ? "<small>Las imágenes de ejercicios no van en el respaldo; se comparten con la rutina.</small>" : ""}</div>
      <button class="vt-btn-icon" data-a="sheet-open" data-kind="export" aria-label="Exportar datos">${icon("download", 24)}</button>
    </div>
    <div class="vt-settings-row">
      <div class="vt-settings-label">Importar datos<small>Respaldo completo, o rutinas / entrenamientos / ejercicios</small></div>
      <div class="vt-head-actions">
        <label class="vt-btn-icon" style="cursor:pointer" aria-label="Importar archivo">${icon("upload", 24)}
          <input type="file" accept=".json,application/json" data-c="import-file" autocomplete="off">
        </label>
        <button class="vt-btn-icon" data-a="paste-json-open" aria-label="Pegar JSON">${icon("clipboard", 24)}</button>
      </div>
    </div>
    <div class="vt-settings-row">
      <div class="vt-settings-label">Borrar datos personales<small>Entrenamientos o 1RM; no toca rutinas ni ejercicios</small></div>
      <button class="vt-btn-icon vt-danger" data-a="sheet-open" data-kind="reset" aria-label="Borrar datos personales">${icon("trash", 24)}</button>
    </div>
    <p class="vt-section-eyebrow" style="margin-top:var(--sp-6)">Acerca de</p>
    <button class="vt-settings-row vt-settings-link" data-a="tutorial-start">
      <span class="vt-settings-label">Ver tutorial<small>Una sesión de práctica para aprender lo básico</small></span>
      <span class="vt-cat-chev">${icon("chevRight", 16)}</span>
    </button>
    <button class="vt-settings-row vt-settings-link" data-a="credits-open">
      <span class="vt-settings-label">Créditos<small>Licencias de lo que usa VB Prep</small></span>
      <span class="vt-cat-chev">${icon("chevRight", 16)}</span>
    </button>
    <img src="icons/vbprep-logo.png" alt="VB Prep" class="vt-settings-logo">
    <p class="vt-muted" style="text-align:center;margin-top:var(--sp-4)">VB Prep · datos guardados en este dispositivo</p>
    <p class="vt-muted" style="text-align:center">Almacenamiento protegido: ${storagePersisted ? "sí" : "no"}</p>
    ${storagePersisted ? "" : `<p class="vt-muted" style="text-align:center">Instala VB Prep en la pantalla de inicio para que el teléfono no borre tus datos</p>`}`;
}

/* ----------------------------- Gestión de ejercicios ------------------------------ */

// Fila de ejercicio del catálogo: nombre + "Mejor 53 kg · hoy", mini curva
// (solo con 3+ sesiones) y chevron. Tocarla abre el detalle del ejercicio;
// Editar/Eliminar viven en el ⋯ de ese detalle, no en la lista.
function catalogRowHTML(e, st) {
  // El tipo solo se menciona cuando NO es el caso común (peso × reps).
  const kind = [e.type === "time" ? "Tiempo" : e.type === "bodyweight" ? "Peso corporal" : "", e.unilateral ? "Unilateral" : ""].filter(Boolean);
  const parts = [...kind];
  if (!st) { if (sessions.length) parts.push("Sin registros"); } // primer uso: nada que decir todavía
  else {
    parts.push(st.best !== null ? `Mejor <b>${fmtMark(e.id, st.best, st.metric)}</b>` : "Sin marca");
    parts.push(fmtRelDate(st.lastDate));
  }
  const curve = st && st.points.length >= 3 ? sparklineHTML(st.points.slice(-10).map((p) => p.v), 56, 20) : "<span></span>";
  // Sin historial en toda la app (primer uso) no se atenúa nada: el catálogo
  // de fábrica no debe leerse como deshabilitado.
  return `<button class="vt-cat-row ${st || !sessions.length ? "" : "is-empty"}" data-a="prog-detail-open" data-id="${esc(e.id)}">
    <span class="vt-cat-text"><span class="vt-cat-name">${esc(e.name)}</span><span class="vt-cat-sub">${sepJoin(parts)}</span></span>
    ${curve}
    <span class="vt-cat-chev">${icon("chevRight", 16)}</span>
  </button>`;
}

// "Recientes": los últimos 6 ejercicios usados, en una fila deslizable.
function recentExercisesHTML(stats) {
  const recent = exercises.filter((e) => stats[e.id])
    .sort((a, b) => stats[b.id].lastDate.localeCompare(stats[a.id].lastDate)).slice(0, 6);
  if (!recent.length) return "";
  return `<p class="vt-section-eyebrow">Recientes</p>
    <div class="vt-recents">${recent.map((e) => {
      const st = stats[e.id];
      return `<button class="vt-recent" data-a="prog-detail-open" data-id="${esc(e.id)}">
        <span class="vt-recent-name">${esc(e.name)}</span>
        <span class="vt-recent-value">${st.best !== null ? fmtMark(e.id, st.best, st.metric) : "—"}</span>
        <span class="vt-recent-date">${fmtRelDate(st.lastDate)}</span>
      </button>`;
    }).join("")}</div>`;
}

// Recientes + lista de grupos, separada de exercisesManagerHTML para poder
// reconstruirla sola al tipear en el buscador (patrón de picker-q), sin
// perder el foco del input de búsqueda.
function exercisesListHTML() {
  const byGroup = {};
  exercises.forEach((e) => { const g = exGroupKey(e); (byGroup[g] = byGroup[g] || []).push(e); });
  // Los sprints al final: no son un grupo muscular.
  const groups = Object.keys(byGroup).sort((a, b) => (a === SPRINT_KEY) - (b === SPRINT_KEY));
  if (groups.length === 0) return emptyHTML("Sin ejercicios todavía", "Creemos el primero con el botón +.", "");

  const stats = exerciseStats();
  const q = normalizeName(ui.exercisesQuery).trim(); // sin tildes, igual que el selector
  const searching = q.length > 0;
  const openSaved = openExerciseGroups();
  const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString();
  // Primero los entrenados, del uso más reciente al más viejo; después los
  // sin registros, por orden alfabético.
  const order = (a, b) => {
    const sa = stats[a.id], sb = stats[b.id];
    if (sa && sb) return sb.lastDate.localeCompare(sa.lastDate);
    if (sa || sb) return sa ? -1 : 1;
    return a.name.localeCompare(b.name, "es");
  };

  const groupsHTML = groups.map((g) => {
    const list = byGroup[g];
    const matches = (searching ? list.filter((e) => normalizeName(e.name).includes(q)) : list).slice().sort(order);
    if (searching && matches.length === 0) return ""; // grupo sin coincidencias: se oculta mientras se busca
    // Mientras se busca, los grupos con coincidencias se auto-expanden
    // (ignorando el estado guardado); al vaciar el buscador vuelve a regir
    // settings.openExerciseGroups.
    const open = searching ? true : openSaved.has(g);
    const thisMonth = list.filter((e) => stats[e.id] && stats[e.id].lastDate >= monthAgo).length;
    return `<div class="vt-group-block ${g === SPRINT_KEY ? "vt-sprint" : ""}" data-fold="${esc(g)}" style="border-left-color:${exGroupColor(list[0]) || "var(--line)"}">
      <button type="button" class="vt-folder-toggle" data-a="exgroup-toggle" data-name="${esc(g)}" style="width:100%">
        ${icon(open ? "chevUp" : "chevDown", 16)}
        <span class="vt-group-title" style="margin:0">${esc(exGroupLabel(list[0]))}</span>
        <span class="vt-group-count">${list.length}${thisMonth ? ` · <b>${thisMonth} este mes</b>` : ""}</span>
      </button>
      ${open ? matches.map((e) => catalogRowHTML(e, stats[e.id])).join("") : ""}
    </div>`;
  }).join("");

  // Mientras se busca, Recientes se oculta: los resultados quedan pegados al buscador.
  return `${searching ? "" : recentExercisesHTML(stats)}<div class="vt-ex-groups">${groupsHTML}</div>`;
}

// Pestaña Ejercicios: el catálogo o los circuitos guardados.
const exercisesTabsHTML = () => `<div class="vt-tabs">${[["exercises", "Ejercicios"], ["circuits", "Circuitos"]].map(([k, l]) =>
  `<button class="${ui.exercisesSection === k ? "is-active" : ""}" data-a="exercises-section" data-section="${k}" aria-pressed="${ui.exercisesSection === k}">${l}</button>`).join("")}</div>`;

function circuitsLibraryHTML() {
  return `
    <header class="vt-header">
      ${tabHeaderHTML("Ejercicios")}
      <div class="vt-head-actions"><button class="vt-btn-icon" data-a="library-new" aria-label="Nuevo circuito">${icon("plus", 24)}</button></div>
    </header>
    ${exercisesTabsHTML()}
    ${circuits.length ? `<div class="vt-lib">${circuits.map((c) => `<div class="vt-lib-row">
        <button class="vt-lib-main" data-a="library-edit" data-id="${esc(c.id)}">
          <span class="vt-cat-name">${esc(c.name)}</span>
          <span class="vt-lib-sub">${esc(circuitSummary(c))}</span>
          <span class="vt-lib-sub">${sepJoin(c.steps.filter((s) => !isRestStep(s)).slice(0, 4).map((s) => esc(stepName(s))).concat(c.steps.filter((s) => !isRestStep(s)).length > 4 ? ["…"] : []))}</span>
        </button>
        <button class="vt-more-btn" data-a="sheet-open" data-kind="savedcircuit" data-id="${esc(c.id)}" aria-label="Opciones de ${esc(c.name)}">${icon("more", 18)}</button>
        <button class="vt-play-btn" data-a="library-start" data-id="${esc(c.id)}" aria-label="Empezar ${esc(c.name)}">${icon("playFill", 18)}</button>
      </div>`).join("")}</div>`
    : emptyHTML("Sin circuitos guardados", "Crea uno acá, o toca \"Guardar en mis circuitos\" en uno que ya tengas en una sesión.", `<button class="vt-btn-primary" data-a="library-new">Crear circuito</button>`)}`;
}

function exercisesManagerHTML() {
  if (ui.exercisesSection === "circuits") return circuitsLibraryHTML();
  return `
    <header class="vt-header">
      ${tabHeaderHTML("Ejercicios")}
      <div class="vt-head-actions">
        <button class="vt-btn-icon" data-a="groups-open" aria-label="Gestionar grupos">${icon("tag", 24)}</button>
        <button class="vt-btn-icon" data-a="ex-new" aria-label="Nuevo ejercicio">${icon("plus", 24)}</button>
      </div>
    </header>
    ${exercisesTabsHTML()}
    <div class="vt-search" style="margin-bottom:var(--sp-4)">${icon("search", 16)}
      <input placeholder="Buscar ejercicio…" value="${esc(ui.exercisesQuery)}" data-i="exercises-q" aria-label="Buscar ejercicio" autocomplete="off">
    </div>
    <div id="exercises-list">${exercisesListHTML()}</div>`;
}

function groupsManagerHTML() {
  return `
    <header class="vt-header">
      <button class="vt-btn-icon" data-a="groups-close" aria-label="Volver">${icon("back", 24)}</button>
      <h1 class="vt-header-title">Grupos</h1>
      <button class="vt-btn-icon" data-a="group-new" aria-label="Nuevo grupo">${icon("plus", 24)}</button>
    </header>
    <div class="vt-list">
      ${exerciseGroups.map((g) => `
        <div class="vt-ex-row">
          <div class="vt-ex-row-top">
            <span class="vt-dotgroup" style="background:${isSafeColor(g.color) ? g.color : "var(--text-dim)"}"></span>
            <span class="vt-ex-name">${esc(g.name)}</span>
            <button class="vt-btn-ghost" data-a="group-edit" data-name="${esc(g.name)}" aria-label="Editar">${icon("pencil", 15)}</button>
            ${g.name !== "Custom" ? `<button class="vt-btn-ghost vt-danger" data-a="group-del" data-name="${esc(g.name)}" aria-label="Eliminar">${icon("trash", 15)}</button>` : ""}
          </div>
        </div>`).join("")}
    </div>`;
}

function groupModalHTML() {
  const m = ui.groupModal;
  return `
    <div class="vt-modal-backdrop" data-a="group-modal-cancel">
      <div class="vt-modal" data-stop="1">
        <div class="vt-modal-head">
          <h2 class="vt-modal-title">${m.originalName ? "Editar grupo" : "Nuevo grupo"}</h2>
          <button class="vt-btn-ghost" data-a="group-modal-cancel" aria-label="Cerrar">${icon("x", 18)}</button>
        </div>
        <div class="vt-modal-form">
          <label>Nombre
            <input type="text" class="vt-input" id="grp-name" value="${esc(m.name)}" placeholder="Ej: Espalda" data-i="group-name" autocomplete="off">
          </label>
          <div class="vt-swatches">
            ${GROUP_PALETTE.map((c) => `<button type="button" class="vt-swatch ${m.color === c ? "is-active" : ""}" data-a="group-color-pick" data-color="${esc(c)}" style="background:${c}" aria-label="Elegir color"></button>`).join("")}
          </div>
        </div>
        <div class="vt-modal-actions">
          <button class="vt-btn-primary" data-a="group-modal-save">Guardar</button>
        </div>
      </div>
    </div>`;
}

// Fila "Músculos" del modal de ejercicio: cuerpo en miniatura (principales
// en --muscle-4, secundarios en --muscle-2), los nombres y un chevron. Se
// redibuja sola (sin render) mientras se escribe el nombre y llega una sugerencia.
function muscleRowHTML(m) {
  const names = (ids) => ids.map((id, i) => { const l = muscleLabel(id); return i ? l.charAt(0).toLowerCase() + l.slice(1) : l; }).join(", ");
  const mu = m.muscles;
  const text = mu?.primary.length || mu?.secondary.length
    ? `<span>${esc(names(mu.primary) || "—")}</span>${mu.secondary.length ? `<small>+ ${esc(names(mu.secondary).toLowerCase())}</small>` : ""}`
    : `<span class="vt-dim">Sin asignar</span>`;
  return `<button type="button" class="vt-muscle-row" id="exm-muscles-row" data-a="muscles-open">
    ${bodyMapHTML(fixedLevels(mu), { height: 56 })}
    <span class="vt-muscle-text">${text}</span>
    ${m.musclesSuggested ? `<span class="vt-muscle-tag">Sugerido</span>` : ""}
    <span class="vt-cat-chev">${icon("chevRight", 16)}</span>
  </button>`;
}

// Pasa al estado lo que hay escrito en el modal de ejercicio, para que un
// render() (abrir la hoja de músculos) no lo pierda.
function syncExerciseModal() {
  const m = ui.exerciseModal, $ = (id) => document.getElementById(id);
  if (!m || !$("exm-name")) return;
  m.name = $("exm-name").value;
  m.group = $("exm-group").value;
  m.type = $("exm-type").value;
  m.oneRM = $("exm-onerm")?.value || undefined;
  m.unilateral = !!$("exm-unilateral")?.checked;
  m.jumpsChecked = !!$("exm-jumps")?.checked;
}

// Con "Cuenta como saltos" activo, la fila de músculos se oculta (no suma al
// mapa); al desactivarlo vuelve con lo que tenía.
function syncJumpsRow() {
  const on = !!document.getElementById("exm-jumps")?.checked && !noLoad(document.getElementById("exm-type")?.value);
  const row = document.getElementById("exm-muscles-row"), note = document.getElementById("exm-muscles-jumps");
  if (row) row.hidden = on;
  if (note) note.hidden = !on;
}

// Hoja "Músculos": cuerpo grande donde cada toque hace el ciclo sin marcar →
// principal → secundario → sin marcar (el lado da igual), leyenda, fichas
// de lo elegido con ✕ y "Agregar por nombre" para los músculos chicos.
// Trabaja sobre el borrador del modal (ui.exerciseModal.muscles); Listo,
// Escape o tocar fuera la cierran guardando (no hay nada destructivo).
function muscleSheetHTML() {
  const mu = ui.exerciseModal?.muscles || { primary: [], secondary: [] };
  const chip = (id, lvl) => `<span class="vt-chip vt-muscle-chip"><span class="vt-dotgroup" style="background:var(--muscle-${lvl})"></span>${esc(muscleLabel(id))}
    <button type="button" data-a="muscle-remove" data-muscle="${id}" aria-label="Quitar ${esc(muscleLabel(id))}">${icon("x", 14)}</button></span>`;
  return `
    <div class="vt-modal-backdrop" data-a="muscles-done">
      <div class="vt-modal vt-muscle-sheet" data-stop="1">
        <div class="vt-modal-head">
          <h2 class="vt-modal-title">Músculos</h2>
          <button class="vt-mode-btn vt-mode-primary" data-a="muscles-done">Listo</button>
        </div>
        <div class="vt-modal-body">
          ${bodyMapHTML(fixedLevels(mu), { height: 320, action: "muscle-toggle" })}
          <p class="vt-muscle-legend"><span><i style="background:var(--muscle-4)"></i>Principal</span><span><i style="background:var(--muscle-2)"></i>Secundario</span></p>
          <div class="vt-muscle-chips">${mu.primary.map((id) => chip(id, 4)).join("") + mu.secondary.map((id) => chip(id, 2)).join("")
            || '<span class="vt-muted">Toca un músculo para marcarlo</span>'}</div>
          <button class="vt-modal-row" data-a="muscle-add-open">${icon("plus", 16)} Agregar por nombre</button>
        </div>
      </div>
    </div>`;
}

// Cambia un músculo del borrador. `to` = "primary" | "secondary" | null; sin
// `to`, sigue el ciclo del toque. Tocar a mano quita la marca de "Sugerido".
function setMuscle(id, to) {
  const m = ui.exerciseModal;
  const mu = m.muscles || { primary: [], secondary: [] };
  const now = mu.primary.includes(id) ? "primary" : mu.secondary.includes(id) ? "secondary" : null;
  if (to === undefined) to = now === null ? "primary" : now === "primary" ? "secondary" : null;
  mu.primary = mu.primary.filter((x) => x !== id);
  mu.secondary = mu.secondary.filter((x) => x !== id);
  if (to) mu[to].push(id);
  m.muscles = mu.primary.length || mu.secondary.length ? mu : undefined;
  m.musclesTouched = true;
  m.musclesSuggested = false;
  render();
}

function exerciseModalHTML() {
  const m = ui.exerciseModal;
  const jumpsOn = (m.jumpsChecked ?? countsJumps(m)) && !noLoad(m.type);
  return `
    <div class="vt-modal-backdrop" data-a="ex-modal-cancel">
      <div class="vt-modal" data-stop="1">
        <div class="vt-modal-head">
          <h2 class="vt-modal-title">${m.id ? "Editar ejercicio" : "Nuevo ejercicio"}</h2>
          <button class="vt-btn-ghost" data-a="ex-modal-cancel" aria-label="Cerrar">${icon("x", 18)}</button>
        </div>
        <div class="vt-modal-form">
          <label>Nombre
            <input type="text" class="vt-input" id="exm-name" value="${esc(m.name)}" placeholder="Ej: Curl femoral" data-i="exm-name" autocomplete="off">
          </label>
          <label>Tipo de registro
            <select class="vt-input" id="exm-type" data-c="exm-type" ${m.lockType ? "disabled" : ""}>
              ${Object.entries(TYPES).map(([id, t]) => `<option value="${id}" ${m.type === id ? "selected" : ""}>${t.label}</option>`).join("")}
            </select>
          </label>
          <label id="exm-group-row" style="${m.type === "sprint" ? "display:none" : ""}">Grupo muscular
            <select class="vt-input" id="exm-group" data-c="exm-group">
              ${groupNames().map((g) => `<option value="${esc(g)}" ${m.group === g ? "selected" : ""}>${esc(g)}</option>`).join("")}
            </select>
          </label>
          <div class="vt-modal-field" id="exm-muscles-field" style="${m.type === "sprint" ? "display:none" : ""}">
            <span class="vt-field-label">Músculos</span>
            ${muscleRowHTML(m).replace('id="exm-muscles-row"', `id="exm-muscles-row" ${jumpsOn ? "hidden" : ""}`)}
            <p class="vt-muted vt-muscle-jumps" id="exm-muscles-jumps" ${jumpsOn ? "" : "hidden"}>Cuenta como saltos: no aparece en el mapa</p>
          </div>
          <label id="exm-onerm-label" style="${noLoad(m.type) ? "display:none" : ""}">1RM estimado (kg) — opcional, para cargas por %
            <input type="number" inputmode="decimal" class="vt-input" id="exm-onerm" min="0" step="2.5" value="${m.oneRM ?? ""}"
              autocomplete="off" autocorrect="off" spellcheck="false" name="f_exmonerm">
          </label>
          <div class="vt-modal-toggle-row" id="exm-uni-row" style="${noLoad(m.type) ? "display:none" : ""}">
            <span>Ejercicio unilateral</span>
            <input type="checkbox" class="vt-switch" id="exm-unilateral" ${m.unilateral ? "checked" : ""} ${m.lockType ? "disabled" : ""} autocomplete="off">
          </div>
          ${m.lockType ? `<p class="vt-muted vt-exm-lock">Para cambiar el tipo, desmarca sus series o hazlo al terminar la sesión</p>` : ""}
          <label class="vt-modal-toggle-row" id="exm-jumps-row" style="${noLoad(m.type) ? "display:none" : ""}">
            <span>Cuenta como saltos<small>Sus reps suman al conteo de saltos en gimnasio</small></span>
            <input type="checkbox" class="vt-switch" id="exm-jumps" data-c="exm-jumps" ${(m.jumpsChecked ?? countsJumps(m)) ? "checked" : ""} autocomplete="off">
          </label>
        </div>
        <div class="vt-modal-actions">
          <button class="vt-btn-primary" data-a="ex-modal-save">Guardar</button>
        </div>
      </div>
    </div>`;
}

/* ------------------------------ Selector de ejercicio ----------------------------- */

// Selector de ejercicios: hoja alta con buscador, chips de grupo y lista por
// secciones. En "session" y "editor" se eligen varios (círculo a la derecha)
// y se agregan juntos con el botón de abajo; en "replace", "featured" y
// "detail" tocar elige y cierra.
const PICKER_TITLES = { replace: "Reemplazar ejercicio", featured: "Destacar ejercicio", detail: "Ver ejercicio", "circuit-step": "Ejercicio del paso" };
const pickerIsMulti = () => ui.picker === "session" || ui.picker === "editor";

// Ejercicios que ya están en la sesión o rutina abierta (o en su borrador de Organizar).
function pickerCurrentIds() {
  if (ui.picker === "featured" || ui.picker === "detail" || ui.picker === "circuit-step") return new Set();
  const list = ui.exerciseEditMode && ui.exerciseEditDraft ? ui.exerciseEditDraft
    : ui.picker === "editor" || (ui.picker === "replace" && ui.editingRoutine) ? ui.editingRoutine?.exercises
    : ui.activeSession?.exercises;
  return new Set(itemExerciseIds(list)); // también los pasos de los circuitos
}

function pickerHTML() {
  return `
    <div class="vt-modal-backdrop" data-a="picker-close">
      <div class="vt-modal vt-picker" data-stop="1">
        <div class="vt-modal-head">
          <h2 class="vt-modal-title">${PICKER_TITLES[ui.picker] || "Agregar ejercicio"}</h2>
          <button class="vt-btn-ghost" data-a="picker-close" aria-label="Cerrar">${icon("x", 18)}</button>
        </div>
        <div class="vt-picker-search">
          <div class="vt-search">${icon("search", 16)}
            <input placeholder="Buscar ejercicio…" value="${esc(ui.pickerQuery)}" data-i="picker-q" aria-label="Buscar ejercicio" autocomplete="off">
          </div>
        </div>
        <div class="vt-chips" id="picker-chips">${pickerChipsHTML()}</div>
        <div class="vt-modal-body vt-picker-list" id="picker-list">${pickerListHTML()}</div>
        <div id="picker-footer">${pickerFooterHTML()}</div>
      </div>
    </div>`;
}

// "Destacar" es para ejercicios con peso: ahí no hay sprints.
const pickerHasSprints = () => ui.picker !== "featured" && exercises.some((e) => e.type === "sprint");

function pickerChipsHTML() {
  const chip = (g, label, color) => `<button class="vt-chip ${ui.pickerGroup === g ? "is-active" : ""}" data-a="picker-group" data-group="${esc(g ?? "")}" aria-pressed="${ui.pickerGroup === g}">
    ${color === "var(--sprint)" || isSafeColor(color) ? `<span class="vt-dotgroup" style="background:${color}"></span>` : ""}${esc(label)}</button>`;
  return chip(null, "Todos") + exerciseGroups.map((g) => chip(g.name, g.name, g.color)).join("")
    + (pickerHasSprints() ? chip(SPRINT_KEY, "Sprints", "var(--sprint)") : "");
}

function pickerFooterHTML() {
  const n = ui.pickerSelected.length;
  if (!pickerIsMulti() || !n) return "";
  return `<div class="vt-picker-footer"><button class="vt-btn-primary vt-full" data-a="picker-add">Agregar ${n} ejercicio${n !== 1 ? "s" : ""}</button></div>`;
}

// Fila: nombre + "Mejor 53 kg · hace 4 días" / "Sin marca · ayer" / "Sin
// registros". Si ya está en la sesión o rutina, el nombre va en gris con una
// etiqueta (igual se puede agregar). En selección múltiple, círculo a la derecha.
function pickerRowHTML(ex, stats, current) {
  const st = stats[ex.id];
  const sub = !st ? "Sin registros"
    : sepJoin([st.best !== null ? `Mejor <b>${fmtMark(ex.id, st.best, st.metric)}</b>` : "Sin marca", fmtRelDate(st.lastDate)]);
  const inIt = current.has(ex.id);
  const selected = ui.pickerSelected.includes(ex.id);
  return `<button class="vt-pick-row ${inIt ? "is-in" : ""} ${selected ? "is-selected" : ""}" data-a="picker-pick" data-id="${esc(ex.id)}" ${pickerIsMulti() ? `aria-pressed="${selected}"` : ""}>
    <span class="vt-pick-text">
      <span class="vt-pick-name">${esc(ex.name)}${inIt ? ` <span class="vt-badge">${ui.picker === "editor" || ui.editingRoutine ? "En la rutina" : "En la sesión"}</span>` : ""}</span>
      <span class="vt-pick-sub">${sub}</span>
    </span>
    ${pickerIsMulti() ? `<span class="vt-select-circle ${selected ? "is-on" : ""}" aria-hidden="true"></span>` : "<span></span>"}
  </button>`;
}

function pickerListHTML() {
  return (ui.picker === "editor" || ui.picker === "session"
    ? `<button class="vt-modal-row vt-picker-circuit" data-a="circuit-add-open">${icon("plus", 16)} Agregar circuito</button>` : "")
    + pickerExercisesHTML();
}

// "Circuitos guardados" en el selector (editor y sesión): fila con nombre,
// resumen y acento azul. La búsqueda también los filtra.
function pickerCircuitsHTML(q) {
  if (!(ui.picker === "editor" || ui.picker === "session") || ui.pickerGroup) return "";
  const list = circuits.filter((c) => !q || normalizeName(c.name).includes(normalizeName(q).trim()));
  if (!list.length) return "";
  return `<section><p class="vt-picker-sec" style="--sec-color:var(--blue)">Circuitos guardados</p>${list.map((c) => {
    const selected = ui.pickerSelected.includes(c.id);
    return `<button class="vt-pick-row vt-pick-cir ${selected ? "is-selected" : ""}" data-a="picker-pick" data-id="${esc(c.id)}" aria-pressed="${selected}">
      <span class="vt-pick-text"><span class="vt-pick-name">${esc(c.name)}</span><span class="vt-pick-sub">${esc(circuitSummary(c))}</span></span>
      <span class="vt-select-circle ${selected ? "is-on" : ""}" aria-hidden="true"></span>
    </button>`;
  }).join("")}</section>`;
}
const isTemplateId = (id) => circuits.some((c) => c.id === id);

function pickerExercisesHTML() {
  const q = ui.pickerQuery.trim().toLowerCase();
  let pool = exercises;
  // Para "Tus máximos" solo tienen sentido ejercicios con peso, y no repetidos.
  if (ui.picker === "featured")
    pool = exercises.filter((e) => !noLoad(e.type) && !(settings.featuredExercises || []).includes(e.id));
  // "Ver todos" de Progreso: solo los que tienen algo que mostrar.
  if (ui.picker === "detail") {
    const withHistory = new Set(exercisesWithHistory());
    pool = exercises.filter((e) => withHistory.has(e.id));
  }
  if (ui.pickerGroup) pool = pool.filter((e) => exGroupKey(e) === ui.pickerGroup);
  const stats = exerciseStats(), current = pickerCurrentIds();
  const rows = (list) => list.map((e) => pickerRowHTML(e, stats, current)).join("");
  const section = (label, color, list) => !list.length ? "" : `<section>
    <p class="vt-picker-sec" style="--sec-color:${color || "var(--line-strong)"}">${esc(label)}</p>${rows(list)}</section>`;

  // Buscando: una sola lista de resultados, y al final "+ Crear" si no hay uno igual.
  if (q) {
    const nq = normalizeName(q).trim(); // sin tildes: "biceps" encuentra "Bíceps"
    const found = pool.filter((e) => normalizeName(e.name).includes(nq));
    const cirHTML = pickerCircuitsHTML(ui.pickerQuery.trim());
    let html = (rows(found) || (cirHTML ? "" : `<p class="vt-muted vt-modal-note">Sin resultados.</p>`)) + cirHTML;
    if (ui.picker !== "detail" && !exercises.some((e) => normalizeName(e.name).trim() === nq)) // en todo el catálogo, no solo en el chip
      html += `<button class="vt-pick-create" data-a="picker-create">+ Crear "${esc(ui.pickerQuery.trim())}"</button>`;
    return html;
  }
  // Sin buscar: Recientes (solo con "Todos") y una sección por grupo.
  const recent = ui.pickerGroup ? [] : pool.filter((e) => stats[e.id] && !current.has(e.id))
    .sort((a, b) => stats[b.id].lastDate.localeCompare(stats[a.id].lastDate)).slice(0, 4);
  return section("Recientes", "var(--text-dim)", recent)
    + pickerCircuitsHTML("")
    + exerciseGroups.map((g) => section(g.name, g.color, pool.filter((e) => exGroupKey(e) === g.name))).join("")
    + section("Sprints", "var(--sprint)", pool.filter((e) => e.type === "sprint"))
    + section("Otros", null, pool.filter((e) => e.type !== "sprint" && !exerciseGroups.some((g) => g.name === e.group)));
}

// Redibuja solo las partes del selector (chips, lista, botón de abajo), sin
// render(): no se pierde el scroll de la lista ni el foco del buscador.
function refreshPicker() {
  const set = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
  set("picker-chips", pickerChipsHTML());
  set("picker-list", pickerListHTML());
  set("picker-footer", pickerFooterHTML());
}

/* ----------------------------------- Compartido ---------------------------------- */

// Modal de confirmación propio (reemplaza confirm() nativo). Mismo lenguaje
// visual que exerciseModalHTML/pickerHTML: bottom sheet con backdrop.
function confirmDialogHTML() {
  const d = ui.confirmDialog;
  return `
    <div class="vt-modal-backdrop" data-a="confirm-cancel">
      <div class="vt-modal" data-stop="1">
        <div class="vt-modal-form">
          <p style="margin:0">${esc(d.message)}</p>
        </div>
        <div class="vt-modal-actions">
          <button class="vt-btn-ghost" data-a="confirm-cancel">${esc(d.cancelLabel)}</button>
          <button class="vt-btn-primary ${d.danger ? "vt-btn-danger" : ""}" data-a="confirm-yes">${esc(d.label)}</button>
        </div>
      </div>
    </div>`;
}

// Modal propio para avisos informativos (reemplaza alert() nativo). Mismo
// lenguaje visual que confirmDialogHTML, pero un solo botón, sin Cancelar.
function infoDialogHTML() {
  const d = ui.infoDialog;
  return `
    <div class="vt-modal-backdrop" data-a="info-dialog-close">
      <div class="vt-modal" data-stop="1">
        <div class="vt-modal-form">
          <p style="margin:0;white-space:pre-line">${esc(d.message)}</p>
        </div>
        <div class="vt-modal-actions">
          ${d.extra
            ? `<button class="vt-btn-ghost" data-a="info-dialog-close">Ahora no</button>
               <button class="vt-btn-primary" data-a="${d.extra.action}">${esc(d.extra.label)}</button>`
            : `<button class="vt-btn-primary vt-full" data-a="info-dialog-close">Entendido</button>`}
        </div>
      </div>
    </div>`;
}

function emptyHTML(title, detail, action) {
  // onerror oculta la mascota sin romper el layout si icons/vbprep-player.png
  // todavía no existe en este dispositivo/deploy — el resto del estado
  // vacío se ve igual de bien sin ella.
  return `<div class="vt-empty">
    <img src="icons/vbprep-player.png" alt="" class="vt-empty-mascot" onerror="this.style.display='none'">
    <h2>${title}</h2><p>${detail}</p>${action}
  </div>`;
}

// Encabezado de pestaña: solo el título (el eyebrow "SET 0X · …" no decía
// nada que la pestaña no dijera ya).
function tabHeaderHTML(title) {
  return `<div class="vt-header-brand"><h1>${title}</h1></div>`;
}

/* -------------------------------- Lógica de sesión -------------------------------- */

// ¿Este ejercicio ya tiene series marcadas en la sesión en curso?
const exHasDoneSets = (exId) => !!ui.activeSession?.exercises.some((e) => e.exerciseId === exId && e.sets?.some((st) => st.done));

// Cambió el tipo de registro o el unilateral de un ejercicio: en la sesión en
// curso sus series (ninguna marcada) se rehacen con el tipo nuevo, misma
// cantidad; en el editor abierto se ajustan los objetivos (reps ↔ segundos).
function adaptToTypeChange(exId, type, unilateral) {
  for (const e of ui.activeSession?.exercises || []) {
    if (e.exerciseId !== exId || e.sets.some((st) => st.done)) continue;
    e.sets = e.sets.map(() => defaultSet(type, e.target, null, unilateral));
  }
  const fix = (it) => {
    if (it.exerciseId !== exId) return;
    if (noLoad(type)) { delete it.loadMode; delete it.targetPercent; } // en tiempo y sprint no hay %1RM
    if (type === "sprint") { if (!sprintBlocks(it).length) it.sprints = [{ sets: Math.max(1, num(it.targetSets)) || 4, distance: 20 }]; }
    else if (type === "time") it.targetSeconds = num(it.targetSeconds) || 30;
    else it.targetReps = num(it.targetReps) || 10;
  };
  (ui.editingRoutine?.exercises || []).forEach(fix);
  if (noLoad(type)) { routines.forEach((r) => routineItems(r).forEach((it) => { if (!isCircuit(it)) fix(it); })); persistRoutines(); }
}

function defaultSet(type, target, prevSet, unilateral) {
  // Si la serie anterior es calentamiento, la nueva nace calentamiento (otro
  // aproche) — drop set/fallida no se heredan, son del intento puntual.
  const setType = prevSet && getSetType(prevSet) === "warmup" ? "warmup" : null;
  if (type === "sprint") // el tiempo nunca se hereda: es el resultado de hoy
    return {
      done: false, setType,
      distance: num(prevSet?.distance) || num(target?.distance) || num(sprintBlocks(target)[0]?.distance) || 20,
      timeMs: 0,
      ...(num(prevSet?.effort || target?.effort) > 0 ? { effort: num(prevSet?.effort || target?.effort) } : {}), // % pedido
      surface: surfaceOf(prevSet || target || {}),
      rpe: null,
    };
  if (type === "time")
    return {
      done: false, setType,
      seconds: num(prevSet?.seconds) || num(target?.seconds) || 30,
      weight: prevSet ? num(prevSet.weight) : num(target?.weight) || 0,
      rpe: null,
    };
  if (unilateral)
    return {
      done: false, setType,
      repsL: (prevSet ? repsL(prevSet) : 0) || num(target?.reps) || 8,
      repsR: (prevSet ? repsR(prevSet) : 0) || num(target?.reps) || 8,
      weight: prevSet ? num(prevSet.weight) : num(target?.weight) || 0,
      rpe: null,
    };
  return {
    done: false, setType,
    reps: num(prevSet?.reps) || num(target?.reps) || 8,
    weight: prevSet ? num(prevSet.weight) : num(target?.weight) || 0,
    rpe: null,
  };
}

// Elimina una serie de la sesión activa (swipe-to-delete). Se puede deshacer
// durante 5 s desde el aviso "Serie eliminada · Deshacer" (showUndoToast).
function deleteSet(exI, setI) {
  // Mantiene el cronómetro apuntando a la serie correcta si cambian los índices.
  if (runningTimer && runningTimer.exIdx === exI) {
    if (runningTimer.setIdx === setI) runningTimer = null;
    else if (runningTimer.setIdx > setI) runningTimer.setIdx--;
  }
  const ex = ui.activeSession.exercises[exI];
  const [removed] = ex.sets.splice(setI, 1);
  const d = { exI, setI, exerciseId: ex.exerciseId, set: removed };
  render();
  showUndoToast("Serie eliminada", () => undoDeleteSet(d));
}

// Aviso con Deshacer abierto ahora: { sessionId, undo }, o null.
let undoState = null;
let undoToastTimer = null;

function hideUndoToast() {
  clearTimeout(undoToastTimer);
  document.getElementById("undo-toast")?.remove();
  undoState = null;
}

// Aviso "Texto · Deshacer" de 5 s (borrar una serie, "Usar estos valores"),
// mismo lenguaje que #recovered-toast. Elemento de DOM aparte (no pasa por
// render()): sobrevive a los redibujos. Uno nuevo reemplaza al anterior,
// que queda definitivo; si la sesión termina, se va.
function showUndoToast(text, undo) {
  hideUndoToast();
  undoState = { sessionId: ui.activeSession?.id, undo };
  const bar = document.createElement("div");
  bar.id = "undo-toast";
  bar.setAttribute("role", "status");
  bar.innerHTML = `<span>${esc(text)}</span><button type="button">Deshacer</button>`;
  bar.querySelector("button").addEventListener("click", () => { const u = undoState?.undo; hideUndoToast(); u?.(); });
  // Abajo, justo sobre lo que esté fijo al fondo (barras flotantes o nav).
  const stack = document.getElementById("floating-stack"), nav = document.querySelector(".vt-nav");
  const floor = stack?.offsetHeight ? stack.getBoundingClientRect().top : nav?.getBoundingClientRect().top ?? innerHeight;
  bar.style.bottom = `${Math.max(16, innerHeight - floor + 12)}px`;
  document.body.appendChild(bar);
  undoToastTimer = setTimeout(hideUndoToast, 5000);
}

// Devuelve la serie con sus valores a la misma posición, si la sesión y el
// ejercicio siguen siendo los mismos (si no, ya no hay dónde ponerla).
function undoDeleteSet(d) {
  const ex = ui.activeSession?.exercises[d.exI];
  if (!ex || ex.exerciseId !== d.exerciseId) return;
  const at = Math.min(d.setI, ex.sets.length);
  ex.sets.splice(at, 0, d.set);
  if (runningTimer && runningTimer.exIdx === d.exI && runningTimer.setIdx >= at) runningTimer.setIdx++;
  ui.anim = { kind: "enter", key: `${d.exI}:${at}` }; // vuelve a entrar como una serie nueva
  render();
  announce("Serie restaurada");
}

// "Usar estos valores" (menú de Última vez): copia la vez anterior serie por
// serie sobre las series de hoy SIN marcar, con su mismo tipo; si la vez
// anterior hubo más series, agrega las que faltan. Las marcadas no se tocan
// y el RPE no se copia (es el esfuerzo de hoy). Se puede deshacer 5 s.
function useLastValues(exI) {
  const ex = ui.activeSession?.exercises[exI];
  const prev = ex && lastSetsFor(ex.exerciseId);
  if (!prev) return;
  const type = exType(ex.exerciseId), uni = exUnilateral(ex.exerciseId);
  const before = deepClone(ex.sets);
  const copy = (dst, src) => {
    dst.setType = getSetType(src);
    dst.warmup = false;
    if (type === "sprint") { dst.distance = num(src.distance); dst.surface = surfaceOf(src); dst.timeMs = num(dst.timeMs); return; } // el tiempo es de hoy
    dst.weight = num(src.weight);
    if (type === "time") dst.seconds = num(src.seconds);
    else if (uni) { dst.repsL = repsL(src); dst.repsR = repsR(src); }
    else dst.reps = num(src.reps);
  };
  prev.forEach((src, i) => {
    if (!ex.sets[i]) { const st = { done: false, rpe: null }; copy(st, src); ex.sets.push(st); }
    else if (!ex.sets[i].done) copy(ex.sets[i], src);
  });
  render();
  showUndoToast("Valores copiados", () => {
    const e = ui.activeSession?.exercises[exI];
    if (e && e.exerciseId === ex.exerciseId) { e.sets = before; render(); }
  });
}

function buildSessionFromRoutine(r) {
  return {
    id: uid("ses"),
    routineId: r.id,
    routineName: r.name,
    ...(hasWeeks(r) ? { week: r.week + 1 } : {}), // semana del ciclo, para el historial
    date: new Date().toISOString(),
    explicitlyRemoved: [], // {id, name} de ejercicios sacados con el botón de basura durante la sesión
    exercises: r.exercises.map((re) => {
      if (isCircuit(re)) return sessionCircuit(re);
      const t = exType(re.exerciseId);
      // En modo %1RM el peso se calcula AHORA con el 1RM vigente del catálogo,
      // nunca con un valor congelado en la rutina. Sin 1RM cae a 0 sin romper.
      let weight = re.targetWeight;
      let percent;
      if (re.loadMode === "percent") {
        const orm = num(exMap()[re.exerciseId]?.oneRM);
        percent = num(re.targetPercent);
        weight = orm > 0 ? pctKg(orm, percent) : 0;
      }
      if (t === "sprint") {
        const blocks = sprintBlocks(re).length ? sprintBlocks(re) : [{ sets: 4, distance: 20 }];
        const surface = surfaceOf(lastSetsFor(re.exerciseId)?.slice(-1)[0] || {}); // donde corrió la última vez
        return { exerciseId: re.exerciseId, target: { sprints: deepClone(blocks) }, restSeconds: num(re.restSeconds) || 0, linkPrev: !!re.linkPrev, note: re.note || "", sessionNote: "",
          sets: blocks.flatMap((b) => Array.from({ length: Math.min(50, Math.max(1, Math.round(num(b.sets)) || 1)) }, () => defaultSet(t, { distance: b.distance, effort: b.effort, surface }, null, false))) };
      }
      const target = { sets: re.targetSets, reps: re.targetReps, weight, seconds: re.targetSeconds, percent };
      const n = Math.max(1, Math.round(num(re.targetSets)) || 3);
      return {
        exerciseId: re.exerciseId,
        target,
        restSeconds: num(re.restSeconds) || 0,
        linkPrev: !!re.linkPrev,
        note: re.note || "",
        sessionNote: "",
        sets: Array.from({ length: n }, () => defaultSet(t, target, null, exUnilateral(re.exerciseId))),
      };
    }),
  };
}

// Repetir una sesión pasada: arranca una sesión libre nueva (nunca vinculada
// a una rutina) con los mismos ejercicios y los pesos/reps/segundos que se
// hicieron esa vez, pero sin marcar, sin RPE y sin nota — lista para hoy.
function buildSessionFromPastSession(pastSession) {
  return {
    id: uid("ses"),
    routineId: null,
    routineName: pastSession.routineName,
    date: new Date().toISOString(),
    explicitlyRemoved: [],
    exercises: pastSession.exercises.map((e) => {
      if (isCircuit(e)) return sessionCircuit({ ...e, log: undefined });
      const sets = e.sets.map((st) => ({
        done: false,
        // Mismo criterio que defaultSet: solo calentamiento se hereda.
        setType: getSetType(st) === "warmup" ? "warmup" : null,
        weight: st.weight,
        reps: st.reps,
        repsL: st.repsL,
        repsR: st.repsR,
        seconds: st.seconds,
        ...(st.distance !== undefined ? { distance: st.distance, surface: st.surface, timeMs: 0, ...(num(st.effort) > 0 ? { effort: num(st.effort) } : {}) } : {}),
        rpe: null,
      }));
      const lastSet = sets[sets.length - 1];
      const target = { sets: sets.length, reps: lastSet?.reps, weight: lastSet?.weight, seconds: lastSet?.seconds };
      return {
        exerciseId: e.exerciseId,
        target,
        restSeconds: num(e.restSeconds) || 0,
        linkPrev: !!e.linkPrev,
        note: e.note || "",
        sessionNote: "",
        sets,
      };
    }),
  };
}

function finishSession() {
  stopSetTimer(); // conserva lo acumulado de una serie cronometrándose
  const s = ui.activeSession;
  const total = exItems(s.exercises).reduce((a, e) => a + e.sets.length, 0);
  const done = exItems(s.exercises).reduce((a, e) => a + e.sets.filter((st) => st.done).length, 0);
  // Cada vuelta completada de un circuito cuenta como 1 serie en "Series".
  const rounds = s.exercises.filter(isCircuit).reduce((a, c) => a + num(c.log?.roundsDone), 0);

  if (done === 0 && rounds === 0) {
    askConfirm("No marcaste ninguna serie. ¿Descartar la sesión completa?", () => {
      ui.activeSession = null;
      persistActiveSession(); // limpia el autoguardado, ya no hay sesión que recuperar
      ui.exerciseEditMode = false; ui.exerciseEditDraft = null; ui.selectedExercises.clear(); ui.collapsedExercises.clear();
      stopRest(); render();
    }, { label: "Descartar sesión", danger: true });
    return;
  }

  // Todo lo que antes iba después del confirm() de "series sin marcar" vive
  // acá adentro: se ejecuta directo si no hay nada sin marcar, o como
  // callback del modal de confirmación si sí lo hay.
  const save = (durationSec) => {
    // Sesión de práctica del tutorial: muestra el resumen, pero no se guarda,
    // no busca PRs ni sugiere 1RM, y no compara contra el historial.
    const practice = !!s.practice;
    // PRs: se calculan ANTES de meter esta sesión en `sessions`, si no el
    // ejercicio terminaría comparándose contra sí mismo.
    const map = exMap();
    // Una entrada por EJERCICIO (no por serie): la mejor serie PR. Como cada
    // PR tiene que superar al anterior de la misma sesión (prFlags), la mejor
    // es simplemente la última marcada.
    const prHits = [], oneRMOnly = [];
    // Un ejercicio en dos bloques es UN ejercicio: sus series se juntan en orden.
    const byEx = new Map();
    for (const e of practice ? [] : exItems(s.exercises)) {
      if (!byEx.has(e.exerciseId)) byEx.set(e.exerciseId, { exerciseId: e.exerciseId, sets: [] });
      byEx.get(e.exerciseId).sets.push(...e.sets);
    }
    for (const e of byEx.values()) {
      const type = exType(e.exerciseId);
      const uni = exUnilateral(e.exerciseId);
      // 1RM: mejor Epley de las series efectivas hechas hoy, solo en peso × reps,
      // con el mismo umbral que el detalle, y aunque no haya récord.
      let best = 0;
      for (const x of e.sets) {
        if (!x.done || getSetType(x)) continue;
        best = Math.max(best, epley1RM(num(x.weight), uni ? Math.min(repsL(x), repsR(x)) : num(x.reps)));
      }
      const oneRM = best > num(map[e.exerciseId]?.oneRM) && suggestsOneRM(e.exerciseId, best) ? best : 0;
      const flags = prFlags(type, e.sets, priorStats(e.exerciseId), uni);
      const bestIdx = flags.lastIndexOf(true);
      if (bestIdx === -1) {
        if (oneRM) oneRMOnly.push({ exerciseId: e.exerciseId, exerciseName: exName(e.exerciseId), suggestedOneRM: oneRM });
        continue;
      }
      const st = e.sets[bestIdx];
      // Unilateral: reps del hit usa el lado más débil (mismo criterio que
      // el PR); repsL/repsR se guardan aparte para el formato compacto de fmtSet.
      const hit = {
        exerciseId: e.exerciseId,
        exerciseName: exName(e.exerciseId),
        type,
        weight: num(st.weight),
        reps: uni ? Math.min(repsL(st), repsR(st)) : num(st.reps),
        repsL: uni ? repsL(st) : undefined,
        repsR: uni ? repsR(st) : undefined,
        seconds: num(st.seconds),
      };
      if (type === "sprint") { // un récord por distancia, no uno por ejercicio
        const last = {};
        flags.forEach((f, i) => { if (f) last[sprintKey(e.sets[i])] = e.sets[i]; });
        Object.values(last).forEach((x) => prHits.push({ ...hit, distance: num(x.distance), timeMs: num(x.timeMs) }));
        continue;
      }
      // 47,5×8 estima más que 50×3: el 1RM sale de todas las series, no solo de la del PR.
      if (oneRM) hit.suggestedOneRM = oneRM;
      prHits.push(hit);
    }

    // Sesión anterior de la MISMA rutina (antes de meter esta en `sessions`),
    // para el titular y el "+8% vs la última vez" del resumen.
    const prevSame = s.routineId && !practice ? sessions.find((x) => x.routineId === s.routineId) : null;

    // collapsedIdx y scrollY son solo para recuperar la sesión en curso: no
    // van al historial ni al JSON exportado.
    // runningTimerInfo y explicitlyRemoved tampoco: son del autoguardado y del diff.
    const { collapsedIdx, scrollY, player, runningTimerInfo, explicitlyRemoved, restInfo, ...kept } = s;
    // Sesión libre con el nombre borrado: "Sesión libre <fecha>" (también para "Guardar como rutina").
    if (kept.routineId === null && !String(kept.routineName || "").trim()) kept.routineName = `Sesión libre ${fmtDateShort(new Date(s.date))}`;
    const mapped = s.exercises
      .map((e) => isCircuit(e) ? (({ pos, left, skipped, ...log }) => ({ ...e, log }))(e.log || CIRCUIT_LOG0()) : ({ ...e, sets: e.sets.filter((st) => st.done).map(({ doneAt, ...st }) => st) })); // doneAt era solo para la sugerencia de duración
    const kept2 = mapped.map((e) => isCircuit(e) ? e.log?.roundsDone > 0 : e.sets.length > 0); // un circuito sin iniciar no cuenta
    // De una superserie quedan unidos solo los que se hicieron.
    const groups = supersetGroups(mapped);
    const cleaned = { ...kept, durationSec, exercises: normalizeLinks(mapped.filter((e, i) => kept2[i]), groups) };

    // Diff contra la rutina guardada (si esta sesión vino de una): solo
    // informativo hasta que el usuario confirme sincronizarla desde el resumen.
    // Nunca toca `cleaned` ni las sesiones ya guardadas.
    let routineDiff = null;
    if (s.routineId && !practice) {
      const routine = routines.find((r) => r.id === s.routineId);
      if (routine) {
        const planned = routineAtWeek(routine, s.week).exercises; // la semana con que partió la sesión
        const originalIds = new Set(planned.map((re) => isCircuit(re) ? re.id : re.exerciseId));
        const finalIds = new Set(exItems(cleaned.exercises).map((e) => e.exerciseId));
        const routineCircuits = new Map(planned.filter(isCircuit).map((c) => [c.id, c]));
        const conf = (c) => { const { log, templateId, ...rest } = c; return JSON.stringify(rest); }; // guardarlo para reusar no es cambiarlo
        const added = [...finalIds].filter((eid) => !originalIds.has(eid) && map[eid])
          .map((eid) => ({ id: eid, name: map[eid]?.name || "(ejercicio eliminado)" }))
          .concat(cleaned.exercises.filter((c) => isCircuit(c) && !routineCircuits.has(c.id)).map((c) => ({ id: c.id, name: c.name, circuit: c })));
        // Circuito de la rutina con pasos cambiados durante la sesión: "Actualizar el circuito en la rutina".
        const changed = s.exercises.filter((c) => isCircuit(c) && routineCircuits.has(c.id) && conf(c) !== conf(routineCircuits.get(c.id)))
          .map((c) => ({ id: c.id, name: c.name, circuit: c }));
        // "removed" es SOLO lo que se sacó a propósito con el botón de basura
        // durante la sesión (explicitlyRemoved) — no completar un ejercicio
        // (sin tocar ese botón) nunca ofrece "quitarlo" de la rutina.
        // Sacado a propósito y que NO volvió a la sesión (eliminar y volver a agregar no es quitar).
        const stillHere = new Set(s.exercises.map(itemKey));
        const removed = (s.explicitlyRemoved || []).filter((x, i, arr) => originalIds.has(x.id) && !stillHere.has(x.id) && arr.findIndex((y) => y.id === x.id) === i);
        if (added.length > 0 || removed.length > 0 || changed.length > 0) {
          routineDiff = { routineId: routine.id, week: s.week, routineName: routine.name, added, removed, changed };
        }
      }
    }

    if (!practice) {
      sessions = [cleaned, ...sessions];
      persistSessions();
    }

    ui.sessionSummary = {
      routineId: cleaned.routineId,
      routineName: cleaned.routineName,
      date: cleaned.date,
      durationSec: cleaned.durationSec,
      sessionId: cleaned.id,
      volume: sessionVolume(cleaned, false),
      jumps: sessionJumps(cleaned),
      sprints: sessionSprints(cleaned),
      rpe: null, // RPE de sesión (1–10), opcional: se elige en el resumen y se guarda en la sesión
      setsCount: done + rounds,
      sessionNumber: sessions.length + (practice ? 1 : 0), // total de sesiones guardadas, contando esta
      prevVolume: prevSame ? sessionVolume(prevSame, false) : null, // null = primera vez con esta rutina
      prHits,
      oneRMOnly, // 1RM estimado más alto sin récord de peso (se ofrece aparte)
      appliedUpdates: new Set(),
      routineDiff,
      routineSynced: false,
      // Snapshot de los ejercicios ya guardados (solo sets hechos): para cuando
      // se muestra el resumen, ui.activeSession ya es null, así que "Guardar
      // como rutina" necesita de dónde armar la plantilla.
      exercisesSnapshot: cleaned.exercises,
      savedAsRoutine: false,
    };
    ui.activeSession = null;
    persistActiveSession(); // sesión ya finalizada y guardada en `sessions` — limpia el autoguardado
    ui.openExNotes.clear();
    ui.exerciseEditMode = false;
    ui.exerciseEditDraft = null;
    ui.selectedExercises.clear();
    ui.collapsedExercises.clear();
    stopRest();
    ui.anim = { kind: "summary" }; // el resumen anima solo al abrirse
    render();
  };

  // Duración: del inicio hasta ahora. Si pasa de 2,5 h lo más probable es
  // que la sesión haya quedado abierta — antes de guardar se pregunta, con la
  // duración sugerida ya puesta (inicio → última serie marcada, si se sabe).
  const withDuration = () => {
    const start = new Date(s.date).getTime();
    const rawSec = Math.max(0, Math.round((Date.now() - start) / 1000)); // el reloj del teléfono puede haber cambiado
    if (rawSec <= 2.5 * 3600) { save(rawSec); return; }
    const lastDone = Math.max(0, ...exItems(s.exercises).flatMap((e) => e.sets.filter((st) => st.done && st.doneAt).map((st) => st.doneAt)),
      ...s.exercises.filter((c) => isCircuit(c) && c.log?.startedAt).map((c) => Date.parse(c.log.startedAt) + num(c.log.elapsedSec) * 1000));
    ui.durationDialog = {
      mode: "finish", rawSec,
      minutes: Math.max(1, Math.round((lastDone > start ? lastDone - start : rawSec * 1000) / 60000)),
      onSave: save,
    };
    render();
  };

  const unchecked = total - done;
  if (unchecked > 0) {
    const what = [done && (done === 1 ? "la serie marcada" : `las ${done} series marcadas`), rounds && `${rounds === 1 ? "la vuelta" : `las ${rounds} vueltas`} de circuito`].filter(Boolean);
    askConfirm(`Hay ${unchecked} serie${unchecked !== 1 ? "s" : ""} sin marcar que se descartará${unchecked !== 1 ? "n" : ""}. ¿Finalizar y guardar ${what.join(" y ")}?`, withDuration, { label: "Finalizar y guardar" });
  } else {
    withDuration();
  }
}

// Modal de duración. Dos usos: al finalizar una sesión de más de 2,5 h
// (mode "finish": "Guardar así" deja la duración medida, "Ajustar" usa los
// minutos del campo) y al tocar la duración en el detalle de una sesión del
// historial (mode "edit"). La carga (RPE × min) sale siempre de durationSec,
// así que usa la duración corregida sin hacer nada más.
function durationDialogHTML() {
  const d = ui.durationDialog;
  const finish = d.mode === "finish";
  const hm = `${Math.floor(d.rawSec / 3600)}:${String(Math.floor((d.rawSec % 3600) / 60)).padStart(2, "0")}`;
  return `
    <div class="vt-modal-backdrop" data-a="duration-cancel">
      <div class="vt-modal" data-stop="1">
        <div class="vt-modal-form">
          <p style="margin:0">${finish ? `La sesión duró ${hm} h. ¿Terminaste hace rato?` : "Duración de la sesión"}</p>
          <label>Duración real (minutos)
            <input type="number" inputmode="numeric" class="vt-input vt-num" id="dur-minutes" min="1" step="1" value="${d.minutes}"
              autocomplete="off" autocorrect="off" spellcheck="false" name="f_durmin">
          </label>
        </div>
        <div class="vt-modal-actions">
          ${finish
            ? `<button class="vt-btn-ghost" data-a="duration-keep">Guardar así</button>
               <button class="vt-btn-primary" data-a="duration-apply">Ajustar</button>`
            : `<button class="vt-btn-ghost" data-a="duration-cancel">Cancelar</button>
               <button class="vt-btn-primary" data-a="duration-apply">Guardar</button>`}
        </div>
      </div>
    </div>`;
}

/* ------------------------ Piezas reutilizables del resumen ------------------------ */
// (weekDotsHTML, statStripHTML y repartoHTML también las usa Progreso.)

// Duración partida en valor + unidad, para mostrarlos con tamaños distintos:
// "58" + "min", o "1:12" + "h" pasada la hora.
function durationParts(sec) {
  const min = Math.max(1, Math.round(num(sec) / 60));
  return min >= 60
    ? { value: `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`, unit: "h" }
    : { value: String(min), unit: "min" };
}

// "Esta semana": 7 círculos de lunes a domingo, relleno azul si hubo sesión
// ese día. La letra de hoy va en blanco.
// `animateToday`: el círculo de hoy se llena con un leve rebote (solo al abrir el resumen).
function weekDotsHTML(animateToday = false) {
  const monday = mondayOf(new Date());
  const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const trained = new Set(sessions.map((s) => dayKey(new Date(s.date))));
  const today = dayKey(new Date());
  return `<div class="vt-week">${["L", "M", "M", "J", "V", "S", "D"].map((letter, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const k = dayKey(d);
    return `<div class="vt-week-day ${k === today ? "is-today" : ""}"><span>${letter}</span><i class="${trained.has(k) ? "is-on" : ""} ${animateToday && k === today ? "anim-fill" : ""}"></i></div>`;
  }).join("")}</div>`;
}

// Franja de stats plana: columnas iguales con divisores verticales, sin cajas.
// items: [{label, value, unit?, action?}] — con `action` ({a, id}) la celda
// es un botón (ej. la duración editable del detalle de sesión).
function statStripHTML(items) {
  return `<div class="vt-strip">${items.map((it) => {
    const inner = `<span class="vt-strip-label">${it.label}</span>
      <span class="vt-strip-value">${it.value}${it.unit ? `<small>${it.unit}</small>` : ""}</span>`;
    return it.action
      ? `<button class="vt-strip-cell vt-strip-btn" data-a="${it.action.a}" data-id="${esc(it.action.id)}">${inner}</button>`
      : `<div class="vt-strip-cell">${inner}</div>`;
  }).join("")}</div>`;
}

// Series por grupo muscular de una lista de ejercicios de sesión ([{exerciseId,
// sets}]), de mayor a menor: [[grupo, n], ...].
function groupSetCounts(exerciseLists) {
  const counts = {};
  exerciseLists.forEach((e) => {
    if (isCircuit(e)) { // cada paso con ejercicio cuenta por su grupo, 1 serie por vuelta hecha
      e.steps.forEach((st) => { if (st.exerciseId && num(e.log?.roundsDone)) { const g = exGroup(st.exerciseId); counts[g] = (counts[g] || 0) + num(e.log.roundsDone); } });
      return;
    }
    if (!e.sets.length) return;
    const g = exGroup(e.exerciseId);
    counts[g] = (counts[g] || 0) + e.sets.length;
  });
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

// Barras de reparto: BLANCAS a propósito, no con el color del grupo — la
// paleta de grupos repite el ámbar y el verde, que están reservados.
function repartoHTML(entries) {
  const max = Math.max(1, ...entries.map(([, n]) => n));
  return `<div class="vt-reparto">${entries.map(([g, n]) => `
    <span class="vt-reparto-name">${esc(g)}</span>
    <span class="vt-reparto-track"><i style="width:${Math.round(n / max * 100)}%"></i></span>
    <span class="vt-reparto-n">${n}</span>`).join("")}</div>`;
}

// Valor de un récord en el resumen: `50 × 6` (peso), `10 reps` / `+10 × 6`
// (corporal sin/con lastre), `1:00` (+ ` · +10 kg`) para tiempo. Unilateral
// conserva el formato compacto de siempre (fmtSet).
function fmtRecordValue(hit) {
  if (hit.type === "sprint") return fmtSprint(hit);
  if (hit.type === "time") return `${fmtClockInput(hit.seconds)}${hit.weight > 0 ? ` · +${fmtNum(hit.weight)} kg` : ""}`;
  if (exUnilateral(hit.exerciseId)) return fmtSet(hit.type, hit, true);
  if (hit.type === "bodyweight") return hit.weight > 0 ? `+${fmtNum(hit.weight)} × ${hit.reps}` : `${hit.reps} reps`;
  return `${fmtNum(hit.weight)} × ${hit.reps}`;
}

// Línea compacta de "lo que hiciste" para un ejercicio (sets ya hechos):
// si todas las series son iguales `3 × 20 · 10 kg` / `3 × 1:00` / `3 × 10`;
// si no, cada una por separado `45×6  45×6  50×6`.
function fmtDoneSets(e) {
  const type = exType(e.exerciseId);
  const uni = exUnilateral(e.exerciseId);
  const reps = (st) => uni ? `I${repsL(st)} D${repsR(st)}` : String(num(st.reps));
  const one = (st) => {
    if (type === "sprint") return fmtSprint(st);
    const w = num(st.weight);
    if (type === "time") return `${fmtClockInput(num(st.seconds))}${w > 0 ? ` +${fmtNum(w)} kg` : ""}`;
    if (type === "bodyweight") return w > 0 ? `+${fmtNum(w)}×${reps(st)}` : reps(st);
    return uni ? `${fmtNum(w)} kg ${reps(st)}` : `${fmtNum(w)}×${reps(st)}`;
  };
  const all = e.sets.map(one);
  if (type === "sprint" && all.every((x) => x === all[0])) return `${all.length} × ${all[0]}`;
  if (!all.every((x) => x === all[0])) return all.join(type === "sprint" ? ", " : "  ");
  const st = e.sets[0], w = num(st.weight), n = e.sets.length;
  if (type === "time") return `${n} × ${fmtClockInput(num(st.seconds))}${w > 0 ? ` · +${fmtNum(w)} kg` : ""}`;
  if (type === "bodyweight") return `${n} × ${reps(st)}${w > 0 ? ` · +${fmtNum(w)} kg` : ""}`;
  return `${n} × ${reps(st)}${w > 0 ? ` · ${fmtNum(w)} kg` : ""}`;
}

// Pantalla de resumen al finalizar sesión: overlay de pantalla completa
// (no el bottom-sheet chico de picker/exerciseModal). Todo plano: secciones
// con label en mayúscula y divisores finos, sin .vt-card.
function sessionSummaryHTML() {
  const sum = ui.sessionSummary;
  const done = sum.exercisesSnapshot;
  const nPR = sum.prHits.length;
  const prIds = new Set(sum.prHits.map((h) => h.exerciseId));
  const section = (label, body, cls = "") => `<section class="vt-section"><p class="vt-section-eyebrow ${cls}">${label}</p>${body}</section>`;

  const headline = nPR > 0 ? (nPR === 1 ? "Récord nuevo" : `${nPR} récords nuevos`)
    : sum.prevVolume !== null && sum.prevVolume < sum.volume ? "Más fuerte que la última vez"
    : "Sesión cumplida";

  // Número héroe: el volumen; si no hubo volumen (solo tiempo o peso
  // corporal), la duración — y ahí no hay comparación ni jugadores.
  const dur = durationParts(sum.durationSec);
  const hasVol = sum.volume > 0;
  const hero = hasVol ? { value: Math.round(sum.volume).toLocaleString("es-CL"), unit: "kg" } : dur;
  const subParts = [];
  if (sum.routineId !== null) {
    if (sum.prevVolume === null) subParts.push("Primera vez con esta rutina");
    else if (hasVol && sum.prevVolume > 0) {
      const pct = Math.round((sum.volume - sum.prevVolume) / sum.prevVolume * 100);
      subParts.push(`<span class="${pct >= 0 ? "vt-sum-up" : ""}">${pct >= 0 ? "+" : "−"}${Math.abs(pct)}%</span> vs la última vez`);
    }
  }
  const players = Math.round(sum.volume / 85); // un jugador de vóleibol ≈ 85 kg
  if (hasVol && players > 0) subParts.push(`como levantar <b>${players.toLocaleString("es-CL")} ${players !== 1 ? "jugadores" : "jugador"} de vóleibol</b>`);

  // Al abrirse, los récords entran escalonados (80 ms entre filas, desde 700 ms).
  const recordsSection = nPR === 0 ? "" : section("Récords", `<div class="vt-records">${sum.prHits.map((hit, i) => `
    <div class="vt-record ${isAnim("summary") ? "anim-up" : ""}" ${isAnim("summary") ? `style="animation-delay:${700 + 80 * i}ms"` : ""}>
      <span class="vt-pr">${icon("trophy", 16)}</span>
      <div class="vt-record-main">
        <span class="vt-record-name">${esc(hit.exerciseName)}</span>
        ${hit.suggestedOneRM ? (sum.appliedUpdates.has(hit.exerciseId)
          ? `<span class="vt-sum-done">${icon("check", 12)} 1RM actualizado</span>`
          : `<button class="vt-text-btn vt-text-btn-pr" data-a="summary-apply-1rm" data-id="${esc(hit.exerciseId)}" data-value="${hit.suggestedOneRM}">1RM → ${fmtNum(hit.suggestedOneRM)} kg</button>`) : ""}
      </div>
      <span class="vt-record-value">${esc(fmtRecordValue(hit))}</span>
    </div>`).join("")}</div>`, "vt-eyebrow-pr");

  const oneRMSection = !(sum.oneRMOnly || []).length ? "" : section("1RM estimado", `<div class="vt-rows">${sum.oneRMOnly.map((x) => `<div class="vt-row">
      <span class="vt-row-name">${esc(x.exerciseName)}</span>
      ${sum.appliedUpdates.has(x.exerciseId)
        ? `<span class="vt-sum-done">${icon("check", 12)} 1RM actualizado</span>`
        : `<button class="vt-text-btn" data-a="summary-apply-1rm" data-id="${esc(x.exerciseId)}" data-value="${x.suggestedOneRM}">1RM → ${fmtNum(x.suggestedOneRM)} kg</button>`}
    </div>`).join("")}</div>`);
  const doneSection = section("Lo que hiciste", doneListHTML(done, prIds));

  const routineSection = !sum.routineDiff ? "" : section("Cambios en tu rutina", `<div class="vt-rows">
      ${sum.routineDiff.added.map((x) => `<div class="vt-row"><span class="vt-row-name vt-diff-added">+ ${esc(x.name)}</span></div>`).join("")}
      ${sum.routineDiff.removed.map((x) => `<div class="vt-row"><span class="vt-row-name vt-diff-removed">− ${esc(x.name)}</span></div>`).join("")}
      ${(sum.routineDiff.changed || []).map((x) => `<div class="vt-row"><span class="vt-row-name">${esc(x.name)}<small class="vt-diff-sub">pasos cambiados</small></span></div>`).join("")}
    </div>
    ${sum.routineSynced
      ? `<span class="vt-sum-done">${icon("check", 12)} Rutina actualizada</span>`
      : `<button class="vt-text-btn" data-a="summary-sync-routine">${!sum.routineDiff.added.length && !sum.routineDiff.removed.length
        ? "Actualizar el circuito en la rutina" : `Actualizar "${esc(sum.routineDiff.routineName)}" con estos cambios`}</button>`}`);

  const saveAsRoutineSection = sum.routineId !== null || !sum.exercisesSnapshot.some((e) => isCircuit(e) || exMap()[e.exerciseId]) ? "" : section("Sesión libre", sum.savedAsRoutine
    ? `<span class="vt-sum-done">${icon("check", 12)} Guardada como rutina</span>`
    : `<button class="vt-text-btn" data-a="summary-save-as-routine">Guardar como rutina</button>`);

  return `
    <div class="vt-summary-overlay">
      <div class="vt-summary-inner">
        <div class="vt-sum-head">
          <img src="icons/vbprep-player.png" alt="" class="vt-sum-mascot" onerror="this.style.display='none'">
          <p class="vt-eyebrow">Sesión nº ${sum.sessionNumber} · ${fmtDate(sum.date)}</p>
          <h1 class="vt-sum-headline">${headline}</h1>
          <p class="vt-sum-routine">${esc(sum.routineName)}</p>
        </div>
        <div class="vt-sum-hero">
          <p class="vt-sum-hero-num"><span id="sum-hero-val">${hero.value}</span><small>${hero.unit}</small></p>
          ${subParts.length ? `<p class="vt-sum-hero-sub">${subParts.join(" · ")}</p>` : ""}
        </div>
        ${statStripHTML([
          { label: "Duración", value: dur.value, unit: dur.unit },
          { label: "Series", value: sum.setsCount },
          { label: "Ejercicios", value: done.length },
        ])}
        ${jumpsLineHTML(sum.jumps)}
        ${sprintsLineHTML(sum.sprints)}
        ${(() => { const ses = sessions.find((x) => x.id === sum.sessionId); return ses ? sessionMusclesHTML(ses, isAnim("summary")) : ""; })()}
        ${section("Esta semana", weekDotsHTML(isAnim("summary")))}
        ${recordsSection}
        ${oneRMSection}
        ${doneSection}
        ${section("Reparto", repartoHTML(groupSetCounts(done)))}
        ${routineSection}
        ${saveAsRoutineSection}
        ${section("¿Qué tan dura fue?", rpeButtonsHTML(sum.sessionId, sum.rpe))}
        <div class="vt-sum-actions">
          <button class="vt-btn-outline vt-flex-center" data-a="summary-share">${icon("share", 16)} Compartir</button>
          <button class="vt-btn-primary vt-full" data-a="summary-close">Listo</button>
        </div>
      </div>
    </div>`;
}

/* ----------------------------- Compartir como imagen ------------------------------ */
// Tarjeta vertical (1080x1350) dibujada a mano con Canvas API — sin librería
// nueva. Dos variantes: "session" (resumen de fin de sesión) y "pr" (un PR
// puntual desde Progreso). Usa la fuente del sistema, igual que la app (sin
// fuentes web que esperar); la jerarquía va en peso y tamaño.
// La fuente de la app (--font), leída al dibujar.
const shareFont = () => cssVar("--font") || "system-ui, -apple-system, Roboto, sans-serif";

const SHARE_W = 1080, SHARE_H = 1350;

// Reutiliza el mismo path SVG que ya usa icon() en el resto de la app (el
// trofeo), en vez de inventar un ícono nuevo o depender de un emoji.
function svgIconImage(pathsD, color, size) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${pathsD}</svg>`;
  const img = new Image();
  const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  return new Promise((resolve) => { img.onload = () => resolve(img); img.onerror = () => resolve(null); img.src = url; }); // sin ícono, "Compartir" no se cuelga
}

// Dibuja `text` alineado según `align`, encogiendo el tamaño de fuente hasta
// que quepa en maxWidth (nunca corta el texto a la fuerza) — usado para
// nombres de rutina/ejercicio que el usuario escribió y pueden ser largos.
function fitText(ctx, text, x, y, maxWidth, maxSize, weight, family, align = "left") {
  let size = maxSize;
  ctx.textAlign = align;
  ctx.font = `${weight} ${size}px ${family}`;
  while (size > 28 && ctx.measureText(text).width > maxWidth) {
    size -= 4;
    ctx.font = `${weight} ${size}px ${family}`;
  }
  ctx.fillText(text, x, y);
}

async function drawSessionShareCard(ctx, sum) {
  const trophyImg = sum.prHits?.length ? await svgIconImage(PATHS.trophy, cssVar("--amber"), 200) : null;

  ctx.textAlign = "left";
  ctx.fillStyle = cssVar("--text-dim");
  ctx.font = `600 30px ${shareFont()}`;
  ctx.fillText(fmtDate(sum.date).toUpperCase(), 64, 290);

  ctx.fillStyle = cssVar("--text");
  fitText(ctx, sum.routineName, 64, 400, SHARE_W - 128, 88, 700, shareFont());

  const stats = [
    { label: "DURACIÓN", value: fmtDurationMin(sum.durationSec) },
    sum.volume > 0 && { label: "VOLUMEN", value: `${Math.round(sum.volume).toLocaleString("es-CL")} kg` }, // sin volumen, sin "0 kg"
    { label: "SERIES", value: String(sum.setsCount) },
  ].filter(Boolean);
  const colW = (SHARE_W - 128) / stats.length;
  stats.forEach((s, i) => {
    const x = 64 + i * colW;
    ctx.textAlign = "left";
    ctx.fillStyle = cssVar("--text-dim");
    ctx.font = `600 24px ${shareFont()}`;
    ctx.fillText(s.label, x, 530);
    ctx.fillStyle = cssVar("--text");
    ctx.font = `600 54px ${shareFont()}`;
    ctx.fillText(s.value, x, 595);
  });

  ctx.strokeStyle = cssVar("--line");
  ctx.beginPath(); ctx.moveTo(64, 650); ctx.lineTo(SHARE_W - 64, 650); ctx.stroke();

  const prs = (sum.prHits || []).slice(0, 3);
  if (prs.length) {
    ctx.fillStyle = cssVar("--text-dim");
    ctx.font = `600 28px ${shareFont()}`;
    ctx.fillText("PRs DE HOY", 64, 720);
    let y = 790;
    prs.forEach((hit) => {
      if (trophyImg) ctx.drawImage(trophyImg, 64, y - 34, 40, 40);
      ctx.fillStyle = cssVar("--amber");
      fitText(ctx, hit.exerciseName, 122, y, SHARE_W - 122 - 260, 42, 700, shareFont());
      ctx.textAlign = "right";
      ctx.font = `600 34px ${shareFont()}`;
      ctx.fillStyle = cssVar("--text");
      ctx.fillText(fmtSet(hit.type, hit, exUnilateral(hit.exerciseId)), SHARE_W - 64, y);
      y += 72;
    });
  }

  ctx.textAlign = "center";
  ctx.fillStyle = cssVar("--text-dim");
  ctx.font = `600 26px ${shareFont()}`;
  ctx.fillText("ENTRENADO CON VB PREP", SHARE_W / 2, SHARE_H - 60);
}

async function drawPRShareCard(ctx, p) {
  const trophyImg = await svgIconImage(PATHS.trophy, cssVar("--amber"), 400);
  ctx.drawImage(trophyImg, SHARE_W / 2 - 80, 320, 160, 160);

  ctx.textAlign = "center";
  ctx.fillStyle = cssVar("--amber");
  ctx.font = `700 40px ${shareFont()}`;
  ctx.fillText("NUEVO PR", SHARE_W / 2, 570);

  ctx.fillStyle = cssVar("--text");
  fitText(ctx, p.exerciseName, SHARE_W / 2, 680, SHARE_W - 160, 72, 700, shareFont(), "center");

  ctx.font = `700 150px ${shareFont()}`;
  ctx.fillText(fmtPRValue(p), SHARE_W / 2, 900);

  ctx.fillStyle = cssVar("--text-dim");
  ctx.font = `600 32px ${shareFont()}`;
  ctx.fillText(fmtDate(p.date), SHARE_W / 2, 970);

  ctx.font = `600 26px ${shareFont()}`;
  ctx.fillText("ENTRENADO CON VB PREP", SHARE_W / 2, SHARE_H - 60);
}

async function shareLogoImage() {
  const img = new Image();
  img.src = "icons/vbprep-logo.png";
  try { await img.decode(); return img; } catch { return null; }
}

async function buildShareBlob(kind, data) {
  const canvas = document.createElement("canvas");
  canvas.width = SHARE_W;
  canvas.height = SHARE_H;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = cssVar("--bg");
  ctx.fillRect(0, 0, SHARE_W, SHARE_H);

  // Logo arriba a la izquierda (160px de alto, margen 64px); si no carga,
  // el nombre en texto en el mismo lugar.
  const logo = await shareLogoImage();
  if (logo) ctx.drawImage(logo, 64, 64, Math.round(160 * logo.naturalWidth / logo.naturalHeight), 160);
  else {
    ctx.textAlign = "left";
    ctx.fillStyle = cssVar("--blue-text");
    ctx.font = `800 46px ${shareFont()}`;
    ctx.fillText("VB Prep", 64, 110);
  }

  if (kind === "session") await drawSessionShareCard(ctx, data);
  else await drawPRShareCard(ctx, data);

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

// Comparte vía el sheet nativo del sistema si está disponible; si no, cae a
// una descarga normal (mismo patrón que exportJSON: <a download> + blob URL).
async function shareImage(kind, data, filename, shareTitle) {
  const blob = await buildShareBlob(kind, data);
  if (!blob) { askAlert("No se pudo generar la imagen para compartir."); return; }
  const file = new File([blob], filename, { type: "image/png" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: shareTitle });
      return;
    }
  } catch (err) {
    if (err?.name === "AbortError") return; // el usuario cerró el sheet — no es un error
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000); // revocar al tiro puede cortar la descarga
}

/* --------------------------------- Export / Import -------------------------------- */

// Qué se puede exportar. "full" es el respaldo completo (lo único que al
// importarse REEMPLAZA los datos); los otros tres son archivos parciales,
// pensados para compartir o mover una parte: al importarse se AGREGAN a lo
// que ya hay, sin borrar nada.
const EXPORT_KINDS = [
  { id: "full", ic: "download", label: "Todo", sub: "Respaldo completo, para restaurar en otro teléfono", file: "respaldo" },
  { id: "routines", ic: "clipboard", label: "Rutinas", sub: "Para compartir: incluye sus ejercicios, sin tus 1RM", file: "rutinas" },
  { id: "sessions", ic: "trend", label: "Entrenamientos", sub: "Tu historial de sesiones (datos personales)", file: "entrenamientos" },
  { id: "exercises", ic: "barbell", label: "Ejercicios", sub: "El catálogo y sus grupos, sin tus 1RM", file: "ejercicios" },
];

// Ejercicios del catálogo con esos ids, sin el 1RM (dato personal: al
// importarlo, pisaría el 1RM de quien recibe el archivo) + los grupos que usan.
function exportableExercises(ids) {
  const list = exercises.filter((e) => !ids || ids.has(e.id)).map(({ oneRM, ...rest }) => rest);
  const used = new Set(list.map((e) => e.group));
  return { "custom-exercises": list, "exercise-groups": exerciseGroups.filter((g) => used.has(g.name)) };
}

function buildExportData(kind) {
  const base = { app: "volley-tracker", version: 1, kind, exportedAt: new Date().toISOString() };
  if (kind === "routines") {
    const folderIds = new Set(routines.map((r) => r.folderId).filter(Boolean));
    return { ...base, routines, "routine-folders": routineFolders.filter((f) => folderIds.has(f.id)),
      ...exportableExercises(new Set(routines.flatMap((r) => itemExerciseIds(routineItems(r))))) };
  }
  if (kind === "sessions") {
    const used = new Set(sessions.flatMap((x) => itemExerciseIds(x.exercises)));
    return { ...base, sessions, ...exportableExercises(used), "deleted-exercises": Object.fromEntries(Object.entries(deletedExercises).filter(([k]) => used.has(k))) };
  }
  if (kind === "exercises") return { ...base, ...exportableExercises(null) };
  return { ...base, routines, "routine-folders": routineFolders, sessions, "custom-exercises": exercises, "exercise-groups": exerciseGroups, circuits, "deleted-exercises": deletedExercises, settings };
}

// Entrega un JSON como archivo. Con `tryShare`, primero intenta la hoja de
// compartir del sistema (WhatsApp, AirDrop, etc.); si el teléfono no acepta
// compartir ese archivo, lo descarga. Devuelve false solo si el usuario cerró
// la hoja de compartir (no es un error, pero tampoco se entregó nada).
async function deliverJSONFile(data, name, title, tryShare) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  if (tryShare) {
    const file = new File([blob], name, { type: "application/json" });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title });
        return true;
      }
    } catch (err) {
      if (err?.name === "AbortError") return false;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000); // revocar al tiro puede cortar la descarga
  return true;
}

async function exportJSON(kind = "full") {
  const def = EXPORT_KINDS.find((k) => k.id === kind) || EXPORT_KINDS[0];
  const name = `vbprep-${def.file}-${new Date().toISOString().slice(0, 10)}.json`;
  let delivered;
  const prevExportAt = settings.lastExportAt;
  if (def.id === "full") settings.lastExportAt = new Date().toISOString(); // antes de armarlo: el respaldo lleva su propia fecha
  try {
    // El respaldo completo siempre se descarga; los parciales intentan compartir.
    delivered = await deliverJSONFile(buildExportData(def.id), name, `VB Prep · ${def.label}`, def.id !== "full");
  } catch (err) {
    settings.lastExportAt = prevExportAt;
    askAlert("No se pudo generar el archivo.");
    return;
  }
  if (!delivered && def.id === "full") settings.lastExportAt = prevExportAt;
  // Solo el respaldo COMPLETO cuenta como "último respaldo" (alimenta el
  // recordatorio de Rutinas y el subtítulo de "Exportar datos" en Ajustes).
  if (delivered && def.id === "full") {
    settings.lastExportAt = new Date().toISOString();
    delete settings.backupSnoozeUntil;
    persistSettings();
  }
  render();
}

/* ------------------------------ Compartir una rutina ------------------------------ */

// Una sola rutina lista para compartir: mismo formato que el export parcial
// de rutinas (así se importa por el mismo camino), con los ejercicios y
// grupos que usa y sin 1RM. La carpeta no viaja: es organización personal.
function buildRoutineShare(routineId) {
  const r = routines.find((x) => x.id === routineId);
  if (!r) return null;
  const { folderId, ...routine } = r;
  return {
    app: "volley-tracker", version: 1, kind: "routines", exportedAt: new Date().toISOString(),
    routines: [routine],
    ...exportableExercises(new Set(itemExerciseIds(routineItems(r)))),
  };
}

const slug = (str) => String(str).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") // sin tildes
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "rutina";

// Como TEXTO: un mensaje con una cabecera legible + el JSON compacto. Existe
// porque hay teléfonos que no dejan abrir/descargar un .json recibido por
// WhatsApp: quien lo recibe copia el mensaje entero y lo pega en Ajustes →
// Importar → Pegar (extractJSON ignora la cabecera).
function routineShareText(data) {
  const r = data.routines[0];
  const names = r.exercises.map((x) => itemName(x)).join(" · ");
  return `Rutina VB Prep: ${r.name}
${r.exercises.length} ejercicio${r.exercises.length !== 1 ? "s" : ""}: ${names}

Para importarla: copia este mensaje completo y pégalo en VB Prep → Ajustes → Importar datos → botón de pegar.

${JSON.stringify(data)}`;
}

async function shareRoutine(routineId, mode) {
  const data = buildRoutineShare(routineId);
  if (!data) return;
  const r = data.routines[0];
  if (mode === "file") {
    try { await deliverJSONFile(data, `vbprep-rutina-${slug(r.name)}.json`, `Rutina VB Prep: ${r.name}`, true); }
    catch (err) { askAlert("No se pudo generar el archivo."); }
    return;
  }
  const text = routineShareText(data);
  try {
    if (navigator.share) { await navigator.share({ text }); return; }
  } catch (err) {
    if (err?.name === "AbortError") return; // cerró la hoja de compartir
  }
  // Sin hoja de compartir (o falló): se muestra el texto para copiarlo a mano.
  ui.shareText = { title: r.name, text };
  render();
}

// Una carpeta entera: sus rutinas (con folderId), la carpeta misma y los
// ejercicios que usan (con howTo, sin 1RM). Mismo formato que el parcial de
// rutinas: la importación crea la carpeta y respeta el folderId.
function buildFolderShare(folderId) {
  const f = routineFolders.find((x) => x.id === folderId);
  if (!f) return null;
  const list = routines.filter((r) => r.folderId === f.id);
  return {
    app: "volley-tracker", version: 1, kind: "routines", exportedAt: new Date().toISOString(),
    routines: list, "routine-folders": [{ id: f.id, name: f.name }],
    ...exportableExercises(new Set(list.flatMap((r) => itemExerciseIds(routineItems(r))))),
  };
}

function folderShareText(data) {
  const f = data["routine-folders"][0], n = data.routines.length;
  return `Carpeta VB Prep: ${f.name}
${n} rutina${n !== 1 ? "s" : ""}: ${data.routines.map((r) => r.name).join(" · ")}

Para importarla: copia este mensaje completo y pégalo en VB Prep → Ajustes → Importar datos → botón de pegar.

${JSON.stringify(data)}`;
}

async function shareFolder(folderId, mode) {
  const data = buildFolderShare(folderId);
  if (!data) return;
  const name = data["routine-folders"][0].name;
  if (mode === "file") {
    try { await deliverJSONFile(data, `vbprep-carpeta-${slug(name)}.json`, `Carpeta VB Prep: ${name}`, true); }
    catch (err) { askAlert("No se pudo generar el archivo."); }
    return;
  }
  const text = folderShareText(data);
  try {
    if (navigator.share) { await navigator.share({ text }); return; }
  } catch (err) {
    if (err?.name === "AbortError") return;
  }
  ui.shareText = { title: name, text };
  render();
}

// Compartir (guías encendidas): si algún ejercicio involucrado tiene imagen,
// primero se elige "Con imágenes" o "Solo texto" (ver actionSheetHTML).
const shareExerciseIds = (data) => new Set(data["custom-exercises"].map((e) => e.id));
async function openShare(kind, id) {
  const data = kind === "folder" ? buildFolderShare(id) : buildRoutineShare(id);
  if (!data) return;
  await mediaLoadKeys();
  const keys = mediaKeysFor(shareExerciseIds(data));
  let media = null;
  if (keys.length) {
    let bytes = 0;
    for (const k of keys) { const [exId, role] = k.split(":"); bytes += (await mediaGet(exId, role))?.blob?.size || 0; }
    media = { n: keys.length, bytes };
  }
  ui.actionSheet = { kind: kind === "folder" ? "share-folder" : "share", id, media };
  render();
}

// "Con imágenes": siempre como archivo (WhatsApp corta un mensaje tan largo).
async function shareWithMedia(kind, id) {
  const data = kind === "share-folder" ? buildFolderShare(id) : buildRoutineShare(id);
  if (!data) return;
  data["exercise-media"] = await buildMediaPayload(shareExerciseIds(data));
  const name = kind === "share-folder" ? data["routine-folders"][0].name : data.routines[0].name;
  const file = kind === "share-folder" ? `vbprep-carpeta-${slug(name)}.json` : `vbprep-rutina-${slug(name)}.json`;
  try { await deliverJSONFile(data, file, `${kind === "share-folder" ? "Carpeta" : "Rutina"} VB Prep: ${name}`, true); }
  catch (err) { askAlert("No se pudo generar el archivo."); }
}

// Saca el JSON de un texto pegado que puede traer algo antes o después (la
// cabecera del mensaje de "compartir como texto", un saludo, etc.). Prueba
// desde cada "{" hasta la última "}" y se queda con el primero que parsea.
function extractJSON(text) {
  // Desde cada "{", busca dónde se cierra ese objeto (contando llaves fuera de
  // los strings) y prueba esa porción: así un "}" en el texto de después no estorba.
  const closeAt = (t, start) => {
    let depth = 0, inStr = false;
    for (let i = start; i < t.length; i++) {
      const c = t[i];
      if (inStr) { if (c === "\\") i++; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true;
      else if (c === "{") depth++;
      else if (c === "}" && --depth === 0) return i;
    }
    return -1;
  };
  const scan = (t) => {
    try { return JSON.parse(t); } catch { /* sigue: puede venir con texto alrededor */ }
    for (let start = t.indexOf("{"), tries = 0; start !== -1 && tries < 200; start = t.indexOf("{", start + 1), tries++) {
      const end = closeAt(t, start);
      if (end < 0) continue;
      try { const v = JSON.parse(t.slice(start, end + 1)); if (v && typeof v === "object") return v; } catch { /* la siguiente llave */ }
    }
    return null;
  };
  const raw = String(text).trim();
  // Segundo intento solo si el primero falla: algunos teclados cambian las
  // comillas rectas por tipográficas al pegar o reenviar.
  return scan(raw) ?? scan(raw.replace(/[\u201C\u201D]/g, '"'));
}

// Licencia de los dibujos del mapa muscular (bodymap.js), que la exige.
const BODYMAP_LICENSE = `MIT License

Copyright (c) 2022 ELABBASSI Hicham

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;

function creditsSheetHTML() {
  return `
    <div class="vt-modal-backdrop" data-a="credits-close">
      <div class="vt-modal" data-stop="1">
        <div class="vt-modal-head"><h2 class="vt-modal-title">Créditos</h2></div>
        <div class="vt-modal-body vt-credits">
          <p>Mapa muscular: <b>react-native-body-highlighter</b>, de Hicham Elabbassi, licencia MIT.</p>
          <pre>${esc(BODYMAP_LICENSE)}</pre>
          <p class="vt-credits-next">Ícono de saltos: silueta de <a href="https://www.magnific.com/free-vector/hand-drawn-volleyball-silhouette_26412321.htm" target="_blank" rel="noopener">Freepik</a> (magnific.com), licencia gratuita con atribución.</p>
          <p class="vt-credits-next">Animación de inicio: cuerpo base de <b>MakeHuman</b>, dominio público (CC0).</p>
        </div>
      </div>
    </div>`;
}

function shareTextModalHTML() {
  const m = ui.shareText;
  return `
    <div class="vt-modal-backdrop" data-a="share-text-close">
      <div class="vt-modal" data-stop="1">
        <div class="vt-modal-head">
          <h2 class="vt-modal-title vt-modal-title-free">${esc(m.title)}</h2>
          <button class="vt-btn-ghost" data-a="share-text-close" aria-label="Cerrar">${icon("x", 18)}</button>
        </div>
        <div class="vt-modal-form">
          <textarea class="vt-input vt-textarea" id="share-text" rows="8" readonly>${esc(m.text)}</textarea>
          <p class="vt-muted">Copia este texto y mándalo por el chat que quieras.</p>
        </div>
        <div class="vt-modal-actions">
          <button class="vt-btn-primary" data-a="share-text-copy">${m.copied ? "Copiado" : "Copiar"}</button>
        </div>
      </div>
    </div>`;
}

// Recordatorio de respaldo (banner arriba de Rutinas). Devuelve el texto a
// mostrar, o null si no corresponde:
//   - último respaldo de hace más de 14 días Y hay sesiones nuevas desde entonces;
//   - nunca se exportó y ya hay 3 sesiones o más.
// Cerrar el banner lo pospone 7 días (settings.backupSnoozeUntil).
function backupReminderText() {
  if (settings.backupSnoozeUntil && new Date(settings.backupSnoozeUntil).getTime() > Date.now()) return null;
  const last = settings.lastExportAt;
  if (!last) return sessions.length >= 3 ? "Todavía no has respaldado tus datos" : null;
  const days = Math.floor((Date.now() - new Date(last).getTime()) / 86400000);
  if (days <= 14 || !sessions.some((x) => x.date > last)) return null;
  return `Hace ${days} días que no respaldas tus datos`;
}

// Músculos de un ejercicio (`muscles: {primary, secondary}`, opcional): solo
// ids de MUSCLES, sin repetir y sin el mismo id en las dos listas (gana
// principal). Sin ninguno válido, el campo se quita. Lo usa la importación.
function cleanMuscles(ex) {
  if (!ex || ex.muscles == null) return ex;
  const valid = new Set(typeof MUSCLES !== "undefined" ? MUSCLES.map((m) => m.id) : []);
  const pick = (list, skip) => [...new Set(Array.isArray(list) ? list : [])].filter((id) => valid.has(id) && !skip.has(id));
  const primary = pick(ex.muscles.primary, new Set());
  const secondary = pick(ex.muscles.secondary, new Set(primary));
  if (primary.length || secondary.length) ex.muscles = { primary, secondary };
  else delete ex.muscles;
  return ex;
}

// RPE al importar: solo enteros de 1 a 10 (por serie y de sesión). Un valor
// con decimal se baja al entero (7,5 → 7); uno fuera de rango o que no es
// número se descarta. Lo que ya está guardado en el dispositivo no se toca.
function cleanImportedRpe(list) {
  const fix = (v) => { const n = Math.floor(Number(v)); return n >= 1 && n <= 10 ? n : null; };
  for (const ses of list || []) {
    if (ses.rpe != null) { const n = fix(ses.rpe); if (n) ses.rpe = n; else delete ses.rpe; }
    for (const e of ses.exercises || []) for (const st of e.sets || []) if (st.rpe != null) st.rpe = fix(st.rpe);
  }
}

// Separado de importJSON(file) para poder reutilizarlo desde "Pegar JSON"
// (que ya tiene el objeto parseado, sin pasar por FileReader).
// Una rutina cuya carpeta ya no existe vuelve a "suelta" (si no, quedaba invisible).
function cleanOrphanFolders() {
  const ids = new Set(routineFolders.map((f) => f.id));
  let changed = false;
  routines.forEach((r) => { if (r.folderId && !ids.has(r.folderId)) { r.folderId = null; changed = true; } });
  if (changed) persistRoutines();
}

// Pasada de saneo antes de aplicar un archivo: lo que no tiene la forma
// esperada (o trae ids que podrían romper el HTML) se descarta y se cuenta.
const VALID_SET_TYPES = new Set(["warmup", "dropset", "failed"]);
// "2026-12-01" sin hora es medianoche LOCAL, no UTC; una fecha ilegible es null.
function normDate(d) {
  if (typeof d !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]).toISOString();
  return Number.isNaN(Date.parse(d)) ? null : d;
}
function sanitizeImport(data) {
  let dropped = 0;
  const keep = (list, ok) => { if (!Array.isArray(list)) return list; const out = list.filter((x) => { const y = !!x && typeof x === "object" && ok(x); if (!y) dropped++; return y; }); return out; };
  const cleanSets = (sets) => sets.filter((st) => st && typeof st === "object").map((st) => { if (st.setType != null && !VALID_SET_TYPES.has(st.setType)) delete st.setType; return st; });
  const okItem = (x) => isCircuit(x) || (isSafeId(x.exerciseId) && (x.sets === undefined || Array.isArray(x.sets)));
  const cleanList = (list) => keep(list, okItem).map((x) => { if (!isCircuit(x) && Array.isArray(x.sets)) x.sets = cleanSets(x.sets); return x; });
  if (data.exercises && !data["custom-exercises"] && Array.isArray(data.exercises)) data["custom-exercises"] = data.exercises;
  data["custom-exercises"] = keep(data["custom-exercises"], (e) => isSafeId(e.id) && typeof e.name === "string" && e.name.trim());
  data["routine-folders"] = keep(data["routine-folders"] || data.routineFolders, (f) => isSafeId(f.id) && typeof f.name === "string");
  data["exercise-groups"] = keep(data["exercise-groups"], (g) => typeof g.name === "string" && g.name.trim());
  data.routines = keep(data.routines, (r) => isSafeId(r.id) && Array.isArray(r.exercises) && (typeof r.name === "string" || typeof r.name === "number"));
  (data.routines || []).forEach((r) => { r.name = String(r.name); r.exercises = cleanList(r.exercises); cleanWeeks(r); (r.weeks || []).forEach((w) => { if (w.exercises) w.exercises = cleanList(w.exercises); }); if (r.folderId != null && !isSafeId(r.folderId)) r.folderId = null; });
  data.sessions = keep(data.sessions, (x) => isSafeId(x.id) && normDate(x.date) && Array.isArray(x.exercises));
  (data.sessions || []).forEach((x) => {
    x.date = normDate(x.date);
    if (typeof x.routineName !== "string" || !x.routineName.trim()) x.routineName = "Sesión";
    if (x.routineId != null && !isSafeId(x.routineId)) x.routineId = null;
    x.exercises = cleanList(x.exercises).map((e) => isCircuit(e) || Array.isArray(e.sets) ? e : { ...e, sets: [] });
  });
  data.circuits = keep(data.circuits, (c) => isCircuit(c) && isSafeId(c.id));
  if (data["deleted-exercises"] && typeof data["deleted-exercises"] === "object")
    data["deleted-exercises"] = Object.fromEntries(Object.entries(data["deleted-exercises"]).filter(([k, v]) => isSafeId(k) && v && typeof v.name === "string"));
  return dropped;
}

function processImportedData(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) { askAlert("El archivo no tiene datos de VB Prep."); return; }
  let dropped;
  try { dropped = sanitizeImport(data); } catch { askAlert("El archivo no tiene un formato válido."); return; }
  const droppedNote = dropped ? ` Se descartaron ${dropped} elemento(s) con datos inválidos.` : "";
  const inExercises = data["custom-exercises"] || null;
  const inFolders = data["routine-folders"] || null;
  const inGroups = data["exercise-groups"];
  // Respaldo completo = trae sesiones y NO viene marcado como parcial (los
  // archivos de antes de que existiera `kind` son todos completos).
  // Sin `kind`: un archivo viejo con sesiones; con "sessions": [] solo si trae settings o exportedAt (A10c).
  const isFull = Array.isArray(data.sessions) && (data.kind === "full" || (!data.kind && (data.sessions.length > 0 || !!data.settings || !!data.exportedAt)));
  if (Array.isArray(data.sessions)) cleanImportedRpe(data.sessions);
  // Circuitos: se validan (y los que no sirven se descartan) en rutinas, sesiones y guardados.
  for (const r of [...(Array.isArray(data.routines) ? data.routines : []), ...(Array.isArray(data.sessions) ? data.sessions : [])])
    { if (Array.isArray(r?.exercises)) r.exercises = cleanItems(r.exercises); (r?.weeks || []).forEach?.((w) => { if (w?.exercises) w.exercises = cleanItems(w.exercises); }); }
  if (Array.isArray(data.circuits)) data.circuits = data.circuits.map(cleanCircuit).filter(Boolean).map(({ log, ...c }) => c);
  if (Array.isArray(inExercises)) inExercises.forEach((e) => { cleanMuscles(e); cleanHowTo(e); });
  // Si el archivo trae guías (pasos o imágenes) y están apagadas, se encienden
  // solas: a quien recibe la rutina le funciona sin configurar nada.
  const bringsGuides = !!data["exercise-media"] || (Array.isArray(inExercises) && inExercises.some((e) => e?.howTo));
  const enableGuides = () => {
    if (!bringsGuides || settings.exerciseGuides) return "";
    settings.exerciseGuides = true; persistSettings(); mediaLoadKeys();
    return " Se activaron las guías de ejercicios (puedes apagarlas en Ajustes).";
  };

  if (isFull) {
    askConfirm("Este archivo es un respaldo completo: trae también entrenamientos y 1RM. Se REEMPLAZARÁN todos los datos actuales. ¿Continuar?", () => {
      try {
        if (Array.isArray(data.routines)) { routines = data.routines; persistRoutines(); }
        routineFolders = Array.isArray(inFolders) ? inFolders : []; persistFolders(); // "reemplazar": lo que no viene queda vacío
        sessions = [...data.sessions].sort((a, b) => b.date.localeCompare(a.date)); persistSessions();
        if (Array.isArray(inExercises) && inExercises.length) { exercises = inExercises; persistExercises(); }
        if (Array.isArray(inGroups) && inGroups.length) {
          exerciseGroups = []; // colores válidos y sin repetir, uno por uno
          for (const g of inGroups) exerciseGroups.push({ ...g, color: freeGroupColor(g.color) });
          migrateGroupColors(exerciseGroups); persistGroups();
        }
        const guidesInFile = data.settings && data.settings.exerciseGuides !== undefined;
        if (data.settings) { settings = Object.assign(settings, data.settings); persistSettings(); }
        circuits = Array.isArray(data.circuits) ? data.circuits : []; persistCircuits();
        deletedExercises = data["deleted-exercises"] && typeof data["deleted-exercises"] === "object" ? data["deleted-exercises"] : {}; persistDeleted();
        cleanOrphanFolders();
        if (settings.exerciseGuides) mediaLoadKeys();
        askAlert("Respaldo restaurado ✔" + (guidesInFile ? "" : enableGuides()) + droppedNote);
      } catch (err) { askAlert("No se pudo restaurar el respaldo: el archivo tiene datos que no se entienden."); }
    }, { label: "Reemplazar datos", danger: true });
    return;
  }

  // Archivo parcial (rutinas, entrenamientos y/o ejercicios): se AGREGA a lo
  // que ya hay, nunca borra. Lo que ya existe con el mismo id se actualiza,
  // salvo las sesiones, que no se tocan.
  // Datos personales: recibir rutinas y ejercicios de otra persona es lo
  // normal, recibir sus marcas no. Por eso un parcial NUNCA trae 1RM (se
  // descarta aunque el archivo lo tenga) y los entrenamientos solo entran si
  // se confirma que son propios. Lo único que restaura datos personales sin
  // filtro es el respaldo completo.
  const hasSessions = Array.isArray(data.sessions) && data.sessions.length > 0;
  if (!Array.isArray(data.routines) && !Array.isArray(inExercises) && !hasSessions) {
    askAlert("El archivo no tiene rutinas, entrenamientos, ejercicios ni un respaldo reconocible.");
    return;
  }
  const apply = async (withSessions) => {
    try { await applyPartial(withSessions); }
    catch (err) { askAlert("No se pudo importar todo: el archivo tiene datos que no se entienden. Lo que alcanzó a entrar quedó guardado."); }
  };
  const applyPartial = async (withSessions) => {
    let nEx = 0, nRt = 0, nSes = 0;
    if (withSessions && data["deleted-exercises"]) { // para calcular bien el historial que llega; no vuelven al catálogo
      deletedExercises = { ...data["deleted-exercises"], ...deletedExercises };
      persistDeleted();
    }
    if (Array.isArray(inGroups)) {
      // Solo grupos que no existen (por nombre): no pisa los colores propios.
      for (const g of inGroups)
        if (g?.name && !exerciseGroups.some((x) => x.name === g.name)) exerciseGroups.push({ name: g.name, color: freeGroupColor(g.color) });
      migrateGroupColors(exerciseGroups);
      persistGroups();
    }
    if (Array.isArray(inExercises)) {
      for (const raw of inExercises) {
        if (!raw.id || !raw.name) continue;
        const { oneRM, ...e } = raw; // el 1RM es personal: nunca se importa desde un parcial
        const i = exercises.findIndex((x) => x.id === e.id);
        if (i >= 0) exercises[i] = { ...exercises[i], ...e };
        else { exercises.push({ group: "Custom", type: "weight", ...e }); nEx++; }
      }
      persistExercises();
    }
    if (Array.isArray(inFolders)) {
      for (const f of inFolders) {
        if (!f.id || !f.name) continue;
        const i = routineFolders.findIndex((x) => x.id === f.id);
        if (i >= 0) routineFolders[i] = f; else routineFolders.push(f);
      }
      persistFolders();
    }
    if (Array.isArray(data.routines)) {
      const added = [];
      for (const r of data.routines) {
        if (!r.id || !r.name || !Array.isArray(r.exercises)) continue;
        const i = routines.findIndex((x) => x.id === r.id);
        if (i >= 0) routines[i] = { ...r, folderId: r.folderId ?? routines[i].folderId ?? null }; // conserva la carpeta propia
        else { added.push(r); nRt++; }
      }
      routines.unshift(...added); // las nuevas arriba, en el orden del archivo (Día 1 antes que Día 2)
      persistRoutines();
    }
    if (Array.isArray(data.circuits)) { // guardados: por id, sin duplicar
      for (const c of data.circuits) { const i = circuits.findIndex((x) => x.id === c.id); if (i >= 0) circuits[i] = c; else circuits.push(c); }
      persistCircuits();
    }
    if (withSessions) {
      const have = new Set(sessions.map((x) => x.id));
      for (const ses of data.sessions) {
        if (!ses.id || !ses.date || !Array.isArray(ses.exercises) || have.has(ses.id)) continue;
        sessions.push(ses); nSes++;
      }
      sessions.sort((a, b) => b.date.localeCompare(a.date)); // siempre de más nueva a más vieja
      persistSessions();
    }
    const parts = [];
    if (Array.isArray(data.routines)) parts.push(`${nRt} rutina(s)`);
    if (withSessions) parts.push(`${nSes} entrenamiento(s)`);
    if (Array.isArray(inExercises)) parts.push(`${nEx} ejercicio(s)`);
    const guidesNote = enableGuides();
    // Imágenes: recién ahora, con el catálogo ya importado (se validan contra él).
    if (data["exercise-media"]) parts.push(`${await importMedia(data["exercise-media"])} imagen(es)`);
    cleanOrphanFolders();
    askAlert(`Importado ✔  Nuevos: ${parts.join(", ")}.${guidesNote}${droppedNote}`);
  };
  if (!hasSessions) { apply(false); return; }
  const n = data.sessions.length;
  askConfirm(`Este archivo trae ${n} entrenamiento${n !== 1 ? "s" : ""}. Son datos personales: agrégalos solo si son tuyos (por ejemplo, para recuperarlos). ¿Agregarlos a tu historial?`,
    () => apply(true), {
      label: "Agregar entrenamientos", cancelLabel: "No agregar",
      // "No": si además trae rutinas se importan igual, sin los entrenamientos;
      // si era solo historial, no se importa nada.
      onNo: () => { if (Array.isArray(data.routines)) apply(false); else render(); },
    });
}

function importJSON(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let data;
    try { data = JSON.parse(reader.result); }
    catch { askAlert("El archivo no es un JSON válido."); return; }
    processImportedData(data);
  };
  reader.readAsText(file);
}

/* ------------------------------- Swipe-to-delete de series ------------------------------- */
// Deslizar una fila de serie hacia la izquierda revela un fondo rojo con basura;
// soltar pasado el 40% del recorrido la elimina (con aviso para deshacer).
// No interfiere con el drag handle de reordenar ejercicios: son zonas de DOM distintas
// (la manija vive en la cabecera del bloque, fuera de .vt-swipe-wrap).

const SWIPE_MAX = 80;
let swipeState = null; // { wrapEl, rowEl, exI, setI, startX, startY, dx, deciding, horizontal }

document.addEventListener("touchstart", (e) => {
  if (e.touches.length !== 1) return;
  const wrapEl = e.target.closest(".vt-swipe-wrap");
  if (!wrapEl) return;
  const rowEl = wrapEl.querySelector(".vt-set-row");
  const t = e.touches[0];
  swipeState = {
    wrapEl, rowEl,
    exI: +wrapEl.dataset.ex, setI: +wrapEl.dataset.set,
    startX: t.clientX, startY: t.clientY, dx: 0,
    deciding: true, horizontal: false,
  };
}, { passive: true });

document.addEventListener("touchmove", (e) => {
  if (!swipeState || e.touches.length !== 1) return;
  const t = e.touches[0];
  const deltaX = t.clientX - swipeState.startX;
  const deltaY = t.clientY - swipeState.startY;

  if (swipeState.deciding) {
    if (Math.abs(deltaX) < 8 && Math.abs(deltaY) < 8) return; // aún sin gesto claro
    swipeState.deciding = false;
    swipeState.horizontal = Math.abs(deltaX) > Math.abs(deltaY);
    if (swipeState.horizontal) {
      swipeState.wrapEl.classList.add("is-swiping");
      swipeState.rowEl.style.transition = "none"; // sigue al dedo 1:1 durante el arrastre
    }
  }
  if (!swipeState.horizontal) return; // gesto vertical: se deja scrollear la página normalmente

  e.preventDefault(); // ya confirmado horizontal: evita que la página scrollee
  const dx = Math.max(-SWIPE_MAX, Math.min(0, deltaX)); // solo hacia la izquierda
  swipeState.dx = dx;
  swipeState.rowEl.style.transform = `translateX(${dx}px)`;
}, { passive: false });

function endSwipe() {
  if (!swipeState) return;
  const { wrapEl, rowEl, exI, setI, dx, horizontal } = swipeState;
  swipeState = null;
  if (!horizontal) return;
  rowEl.style.transition = ""; // vuelve a la transición suave definida en CSS

  if (Math.abs(dx) > SWIPE_MAX * 0.4) {
    // Pasado el umbral: sale desde donde quedó el arrastre, luego se elimina de verdad.
    removeSetAnimated(exI, setI);
  } else {
    wrapEl.classList.remove("is-swiping");
    rowEl.style.transform = "translateX(0)";
  }
}

document.addEventListener("touchend", endSwipe);
document.addEventListener("touchcancel", endSwipe);

/* ------------------------- Zoom temporal con dos dedos ------------------------- */
// El viewport sigue bloqueado (maximum-scale=1, user-scalable=no en
// index.html): en julio de 2026 la app se agrandaba sola durante el uso. En su
// lugar, pellizcar con dos dedos agranda <main> (hasta 3×) para mirar un
// detalle y, al soltar, vuelve sola a su tamaño — como el zoom de una foto en
// Instagram. Solo se transforma <main>: la nav, las barras flotantes y la
// barra de Organizar son hermanas, así su position: fixed no se rompe.
// Dentro de un diálogo el pellizco no hace nada.
const PINCH_MAX = 3;
let pinch = null; // { layer, d0, m0: {x, y} }
let pinchCancelledDrag = false; // el arrastre de Organizar se cortó por un pellizco: no reordenar

const touchDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
const touchMid = (t) => ({ x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 });

// Al entrar el segundo dedo se cancela todo gesto de un dedo en curso: el
// swipe de serie (vuelve a su lugar, endSwipe ya no borra), el long-press de
// Organizar y un arrastre de SortableJS (termina sin reordenar).
function cancelOneFingerGestures() {
  if (swipeState) {
    const { wrapEl, rowEl } = swipeState;
    swipeState = null;
    rowEl.style.transition = "";
    rowEl.style.transform = "translateX(0)";
    wrapEl.classList.remove("is-swiping");
  }
  cancelLongPress();
  cancelTabSwipe();
  if (typeof Sortable !== "undefined" && Sortable.dragged) {
    pinchCancelledDrag = true;
    document.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true }));
    try { document.dispatchEvent(new TouchEvent("touchcancel", { bubbles: true })); } catch { /* sin TouchEvent: alcanza con pointercancel */ }
  }
}

document.addEventListener("touchstart", (e) => {
  if (e.touches.length !== 2 || pinch || topDialog() || !e.target.closest?.("#app")) return;
  const layer = $app.querySelector(".vt-content");
  if (!layer) return;
  cancelOneFingerGestures();
  const r = layer.getBoundingClientRect(), m0 = touchMid(e.touches);
  layer.style.transition = "none";
  layer.style.willChange = "transform";
  layer.style.transformOrigin = `${m0.x - r.left}px ${m0.y - r.top}px`;
  pinch = { layer, d0: touchDist(e.touches) || 1, m0 };
}, { passive: true });

document.addEventListener("touchmove", (e) => {
  if (!pinch || e.touches.length !== 2) return;
  e.preventDefault(); // ni scroll ni zoom del navegador mientras dura el pellizco
  const scale = Math.min(PINCH_MAX, Math.max(1, touchDist(e.touches) / pinch.d0));
  const m = touchMid(e.touches);
  pinch.layer.style.transform = `translate(${m.x - pinch.m0.x}px, ${m.y - pinch.m0.y}px) scale(${scale})`;
}, { passive: false });

function endPinch(e) {
  if (!pinch || e.touches.length >= 2) return;
  const { layer } = pinch;
  pinch = null;
  suppressClickUntil = Date.now() + 300; // soltar los dedos no debe tocar lo que quedó debajo
  const clear = () => { layer.style.transition = layer.style.transform = layer.style.transformOrigin = layer.style.willChange = ""; };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { clear(); return; }
  layer.style.transition = "transform 250ms var(--ease)";
  layer.style.transform = "translate(0, 0) scale(1)";
  layer.addEventListener("transitionend", clear, { once: true });
  setTimeout(clear, 300); // por si transitionend no llega (ya estaba en escala 1)
}
document.addEventListener("touchend", endPinch);
document.addEventListener("touchcancel", endPinch);
// Safari de iOS ignora user-scalable=no; sin esto haría su propio zoom encima.
document.addEventListener("gesturestart", (e) => e.preventDefault());

/* -------------------- Deslizar entre pestañas (arrastre real) -------------------- */
// En las pantallas de lista de cada pestaña (no en la sesión en vivo, el
// editor, Organizar, los detalles ni con un diálogo abierto), arrastrar de
// lado mueve la pestaña actual con el dedo y trae la vecina pegada a su
// lado, como dos páginas. Al soltar decide con la posición PROYECTADA (dónde
// quedaría con la velocidad que lleva): si pasa la mitad del ancho, termina
// de cambiar; si no, vuelve. Se puede revertir a mitad de camino volviendo
// el dedo. En los extremos (Entrenar, Ajustes) hay resistencia y no cambia.
// No arranca sobre controles que ya se deslizan de lado (Recientes, campos).
const TAB_ORDER = NAV_ITEMS.map((n) => n.id);
const TAB_SWIPE_DECIDE = 10;    // px antes de decidir si el gesto es horizontal
const TAB_SWIPE_PROJECT = 180;  // ms de velocidad que se proyectan al soltar
const TAB_SWIPE_EDGE = 12;      // px junto al borde de la pantalla que se ignoran (gesto "atrás" del sistema)
let tabSwipe = null; // { startX, startY, lastX, lastT, speed, dx, deciding, active, width, left, neighbor, side, preview }

const tabSwipeAllowed = () =>
  !ui.editingRoutine && !ui.exerciseEditMode && !ui.progressDetail && !ui.sessionDetail && !ui.manageGroups
  && !(ui.tab === "rutinas" && ui.activeSession && !ui.sessionMinimized) && !topDialog() && !pinch;

// Vista previa de la pestaña vecina: una copia de solo lectura (inerte, sin
// toques) fijada arriba de la pantalla, del mismo ancho que la columna.
function tabSwipePreview(d, side) {
  d.preview?.remove();
  d.side = side;
  d.neighbor = TAB_ORDER[TAB_ORDER.indexOf(ui.tab) + side] || null;
  d.preview = null;
  if (!d.neighbor) return;
  const el = document.createElement("div");
  el.className = "vt-content vt-tab-preview";
  el.inert = true;
  el.setAttribute("aria-hidden", "true");
  el.style.left = `${d.left}px`;
  el.style.width = `${d.width}px`;
  el.innerHTML = tabViewHTML(d.neighbor);
  $app.querySelector(".vt-frame").appendChild(el);
  d.preview = el;
  if (d.neighbor === "progreso") mountChart(false); // los gráficos de la copia, sin animar
}

function placeTabSwipe(d, dx, animate) {
  const main = $app.querySelector(".vt-content:not(.vt-tab-preview)");
  const t = animate ? `transform ${animate}ms var(--ease)` : "none";
  main.style.transition = t;
  main.style.transform = `translateX(${dx}px)`;
  if (d.preview) {
    d.preview.style.transition = t;
    d.preview.style.transform = `translateX(${dx + d.side * d.width}px)`;
  }
}

function clearTabSwipe(d) {
  const main = $app.querySelector(".vt-content:not(.vt-tab-preview)");
  if (main) main.style.transition = main.style.transform = "";
  d.preview?.remove();
  if (d.neighbor === "progreso") mountChart(); // suelta los gráficos de la copia (no quedan canvas)
}

// Cancela un arrastre de pestaña en curso (entró un segundo dedo): vuelve sin animar.
function cancelTabSwipe() {
  const d = tabSwipe;
  tabSwipe = null;
  if (d?.active) clearTabSwipe(d);
}

document.addEventListener("touchstart", (e) => {
  tabSwipe = null;
  if (e.touches.length !== 1 || !tabSwipeAllowed()) return;
  if (!e.target.closest?.(".vt-content") || e.target.closest(".vt-recents, .vt-swipe-wrap, input, textarea, select")) return;
  const t = e.touches[0];
  if (t.clientX < TAB_SWIPE_EDGE || t.clientX > innerWidth - TAB_SWIPE_EDGE) return;
  const frame = $app.querySelector(".vt-frame").getBoundingClientRect();
  tabSwipe = { startX: t.clientX, startY: t.clientY, lastX: t.clientX, lastT: e.timeStamp, speed: 0, dx: 0,
    deciding: true, active: false, width: frame.width, left: frame.left, neighbor: null, side: 0, preview: null };
}, { passive: true });

document.addEventListener("touchmove", (e) => {
  const d = tabSwipe;
  if (!d || e.touches.length !== 1) return;
  const t = e.touches[0];
  const dx = t.clientX - d.startX, dy = t.clientY - d.startY;
  if (d.deciding) {
    if (Math.abs(dx) < TAB_SWIPE_DECIDE && Math.abs(dy) < TAB_SWIPE_DECIDE) return;
    d.deciding = false;
    if (Math.abs(dx) < Math.abs(dy) * 1.2) { tabSwipe = null; return; } // vertical: es scroll
    d.active = true;
    d.startX = t.clientX; // arranca pegado al dedo, sin salto de los primeros px
  }
  e.preventDefault();
  const raw = t.clientX - d.startX;
  const side = raw < 0 ? 1 : -1; // hacia la izquierda trae la pestaña de la derecha
  if (side !== d.side) tabSwipePreview(d, side);
  d.dx = d.neighbor ? raw : raw * 0.25; // sin vecina: resistencia
  // Velocidad suavizada (px/ms): una muestra suelta es ruidosa.
  d.speed = 0.7 * (t.clientX - d.lastX) / Math.max(1, e.timeStamp - d.lastT) + 0.3 * d.speed;
  d.lastX = t.clientX; d.lastT = e.timeStamp;
  placeTabSwipe(d, d.dx, 0);
}, { passive: false });

function endTabSwipe(e) {
  const d = tabSwipe;
  tabSwipe = null;
  if (!d?.active) return;
  if (e.timeStamp - d.lastT > 100) d.speed = 0; // el dedo se quedó quieto antes de soltar: no hubo tirón
  suppressClickUntil = Date.now() + 300; // soltar no toca lo que quedó debajo
  const projected = d.dx + d.speed * TAB_SWIPE_PROJECT;
  const commit = d.neighbor && Math.sign(projected) === -d.side && Math.abs(projected) > d.width / 2;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Lo que falta del recorrido toma un tiempo proporcional (más rápido si ya está cerca).
  const target = commit ? -d.side * d.width : 0;
  const ms = reduce ? 0 : Math.round(120 + 160 * Math.abs(target - d.dx) / d.width);
  const finish = () => {
    clearTabSwipe(d);
    if (commit) { skipScreenMotion = true; goToTab(d.neighbor); window.scrollTo(0, 0); }
  };
  if (!ms) { finish(); return; }
  placeTabSwipe(d, target, ms);
  setTimeout(finish, ms);
}
document.addEventListener("touchend", endTabSwipe);
document.addEventListener("touchcancel", endTabSwipe);

/* ------------------- Mantener presionado: entra a Organizar ------------------- */
// Mantener el dedo ~500ms en CUALQUIER punto del bloque de un ejercicio
// (fuera del modo Organizar; sesión en vivo o editor) entra al modo con ese
// ejercicio ya preseleccionado. Gesto de temporizador, fuera del sistema de
// delegación de "click" — se cancela si el dedo se mueve más de 10 px, así
// que no compite con el scroll ni con el swipe de borrar serie. No arranca
// sobre controles con acción propia (campos, botones, check, nº de serie,
// cronómetro).
const LONG_PRESS_MS = 500;
const LONG_PRESS_TOLERANCE = 10; // px
let longPressTimer = null;
let longPressStart = null; // {x, y}
let suppressClickUntil = 0; // evita que el tap que dispara el long-press también gatille su click normal

function cancelLongPress() {
  if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; }
  longPressStart = null;
}

document.addEventListener("pointerdown", (e) => {
  if (!e.isPrimary || pinch) { cancelLongPress(); return; } // un segundo dedo es un pellizco, no un long-press
  if (ui.exerciseEditMode) return; // el long-press solo sirve para ENTRAR, no hace nada ya adentro
  if (!ui.editingRoutine && !ui.activeSession) return;
  const blockEl = e.target.closest("[data-block-idx]");
  if (!blockEl || e.target.closest("input, textarea, button:not(.vt-ex-name-btn), .vt-check, .vt-settype-btn, .vt-timer-btn, .vt-info-btn")) return;
  // Bloquea selección de texto/menú contextual/zoom del navegador sobre este
  // gesto — si no, le gana la carrera al temporizador de long-press de abajo.
  e.preventDefault();
  const idx = +blockEl.dataset.blockIdx;
  longPressStart = { x: e.clientX, y: e.clientY };
  longPressTimer = setTimeout(() => {
    longPressTimer = null;
    if (!longPressStart) return;
    longPressStart = null;
    if (settings.vibrate) navigator.vibrate?.(15); // confirma el gesto
    enterOrganizeMode(idx);
    suppressClickUntil = Date.now() + 400;
  }, LONG_PRESS_MS);
});
document.addEventListener("pointermove", (e) => {
  if (!longPressStart) return;
  const dx = e.clientX - longPressStart.x, dy = e.clientY - longPressStart.y;
  if (Math.hypot(dx, dy) > LONG_PRESS_TOLERANCE) cancelLongPress();
});
document.addEventListener("pointerup", cancelLongPress);
document.addEventListener("pointercancel", cancelLongPress);

/* ------------------------------------ Eventos ------------------------------------ */

document.addEventListener("click", (e) => {
  // Si un mantener-presionado acaba de disparar (entrar a Organizar), el tap
  // que lo soltó no debe además ejecutar la acción normal del elemento
  // (ej. el toggle de colapsar de una fila colapsada) — ver long-press más abajo.
  if (Date.now() < suppressClickUntil) return;
  lastTapEl = e.target; // de ahí sale el título que viaja al abrir una pantalla
  // Tocar fuera de un músculo o de los saltos limpia el detalle del mapa muscular.
  if (!e.target.closest?.('[data-a="bodymap-pick"]') && document.querySelector(".vt-bodymap .is-picked")) clearBodyMapPicks();
  const el = e.target.closest("[data-a]");
  lastClickKey = controlKey(el);
  if (!el) return;
  // El fondo oscuro cierra el modal, pero un clic dentro del panel no debe cerrarlo.
  if (el.matches(".vt-modal-backdrop, .vt-popover-backdrop") && e.target.closest(".vt-modal, .vt-popover")) return;
  // Una acción elegida dentro de un menú flotante lo cierra (sin animar: la
  // acción ya redibuja), salvo las marcadas con data-keep.
  if (ui.popover && el.closest(".vt-popover") && !el.dataset.keep) ui.popover = null;
  const a = el.dataset.a;
  const id = el.dataset.id;
  // Cualquier acción cierra la hoja del ⋯ (las filas de la hoja disparan las
  // acciones de siempre: routine-edit, folder-del, etc., y todas renderizan).
  if (a !== "sheet-open") ui.actionSheet = null;

  switch (a) {
    case "sheet-open":
      if (el.dataset.kind === "share" && settings.exerciseGuides) openShare("routine", id); // puede preguntar por las imágenes
      else if (MENU_KINDS.has(el.dataset.kind)) openPopover(el, { kind: "actions", sheet: el.dataset.kind, id });
      else { ui.actionSheet = { kind: el.dataset.kind, id }; render(); }
      break;
    case "popover-close": closePopover(); break;
    case "bodymap-pick": pickBodyMap(el); break;
    case "muscles-all": ui.musclesAll = !ui.musclesAll; updateMusclesWorked(); break;
    case "muscles-range":
      settings.musclesRange = el.dataset.range;
      persistSettings();
      updateMusclesWorked();
      break;
    case "credits-open": ui.creditsSheet = true; render(); break;
    case "credits-close": ui.creditsSheet = false; render(); break;
    case "last-open": openPopover(el, { kind: "last", ex: +el.dataset.ex }); break;
    case "last-use": useLastValues(+el.dataset.ex); break;
    case "sheet-close": render(); break;
    case "tab": {
      const go = () => goToTab(el.dataset.tab);
      // Salir del editor por la nav también avisa si hay cambios sin guardar.
      if (ui.editingRoutine) leaveEditor(go); else go();
      break;
    }

    /* Modal de confirmación propio */
    case "confirm-yes": {
      const dlg = ui.confirmDialog;
      dlg?.onYes();
      ui.confirmDialog = null;
      render();
      break;
    }
    case "confirm-cancel":
      ui.confirmDialog?.onNo?.();
      ui.confirmDialog = null;
      render();
      break;
    case "info-dialog-close":
      ui.infoDialog = null;
      render();
      break;
    case "tutorial-start":
      ui.tutorialOffer = false;
      startTutorial();
      break;
    case "tutorial-later":
      ui.tutorialOffer = false;
      settings.tutorialDone = true;
      persistSettings();
      render();
      showPillToast("Puedes verlo cuando quieras en Ajustes");
      break;

    /* Rutinas */
    case "routine-new":
      ui.tab = "rutinas";
      openEditor({ id: uid("rt"), name: "", exercises: [], isNew: true });
      render();
      break;
    case "routine-edit": {
      const r = routines.find((x) => x.id === id);
      if (r) openEditor({ ...deepClone(r), isNew: false });
      render();
      break;
    }
    case "routine-dup": {
      const r = routines.find((x) => x.id === id);
      if (r) {
        routines = [{ ...mapRoutineLists(r, (l) => l.map((x) => isCircuit(x) ? copyCircuit(x) : deepClone(x))), id: uid("rt"), name: r.name + " (copia)" }, ...routines];
        persistRoutines(); render();
      }
      break;
    }
    case "routine-del":
      askConfirm("¿Eliminar esta rutina? (el historial no se borra)", () => {
        routines = routines.filter((r) => r.id !== id);
        persistRoutines(); render();
      }, { label: "Eliminar rutina", danger: true });
      break;
    case "routine-start": {
      const r = id === PRACTICE_ID ? (tutorial ? PRACTICE_ROUTINE : null) : routines.find((x) => x.id === id);
      if (r) {
        const start = () => {
          runningTimer = null; stopRest(); // no arrastrar el cronómetro ni el descanso de la sesión que se reemplaza
          ui.activeSession = buildSessionFromRoutine(r);
          if (r === PRACTICE_ROUTINE) ui.activeSession.practice = true; // ver Tutorial
          ui.sessionMinimized = false;
          ui.openExNotes.clear();
          ui.collapsedExercises.clear();
          ui.tab = "rutinas";
          render();
        };
        if (ui.activeSession) askConfirm("Ya hay una sesión en curso. ¿Descartarla y empezar otra?", start, { label: "Descartar y empezar", danger: true });
        else start();
      }
      break;
    }

    /* Semanas y sprints */
    case "week-step": { // en una carpeta avanzan juntas; ninguna pasa de su última semana
      const list = routines.filter((r) => hasWeeks(r) && (el.dataset.folder ? r.folderId === el.dataset.folder : r.id === id));
      if (!list.length) break;
      const pos = weekPos(list), d = +el.dataset.d;
      const to = pos !== null ? pos + d : Math[d > 0 ? "max" : "min"](...list.map((r) => r.week));
      list.forEach((r) => setRoutineWeek(r, to));
      persistRoutines();
      render();
      break;
    }
    case "editor-weeks-start": { const r = ui.editingRoutine; r.weeks = [{ exercises: null }]; r.week = 0; ui.editorHomeWeek = 0; render(); break; }
    case "editor-week": setRoutineWeek(ui.editingRoutine, +el.dataset.n); ui.editorOpenNotes.clear(); render(); break;
    case "editor-week-add": { // queda al final, copiando la que se está viendo
      const r = ui.editingRoutine;
      if (r.weeks.length >= 26) { askAlert("Un ciclo puede tener hasta 26 semanas."); break; }
      r.weeks.push({ exercises: deepClone(r.exercises) });
      setRoutineWeek(r, r.weeks.length - 1);
      ui.editorOpenNotes.clear();
      render();
      break;
    }
    case "editor-week-del": {
      const r = ui.editingRoutine;
      if (r.weeks.length === 1) { delete r.weeks; delete r.week; render(); break; } // queda como rutina normal
      askConfirm(`¿Quitar la semana ${r.week + 1}?`, () => {
        const gone = r.week;
        setRoutineWeek(r, gone === 0 ? 1 : gone - 1);
        r.weeks.splice(gone, 1);
        if (r.week > gone) r.week--;
        if (ui.editorHomeWeek > gone || ui.editorHomeWeek >= r.weeks.length) ui.editorHomeWeek--;
      }, { label: "Quitar semana", danger: true });
      break;
    }
    case "editor-sprint-add": { const it = ui.editingRoutine.exercises[+el.dataset.idx], l = it.sprints[it.sprints.length - 1]; it.sprints.push({ ...l, distance: num(l.distance) + 10 }); render(); break; }
    case "editor-sprint-del": ui.editingRoutine.exercises[+el.dataset.idx].sprints.splice(+el.dataset.b, 1); render(); break;
    case "sprint-surface": ui.activeSession.exercises[+el.dataset.ex].sets.forEach((st) => { st.surface = el.dataset.surface; }); render(); break;

    /* Carpetas de rutinas */
    case "folder-new": ui.folderModal = { id: null, name: "" }; render(); break;
    case "folder-edit": {
      const f = routineFolders.find((x) => x.id === id);
      if (f) ui.folderModal = { ...f };
      render();
      break;
    }
    case "folder-del": {
      const f = routineFolders.find((x) => x.id === id);
      askConfirm(`¿Eliminar la carpeta "${f?.name || ""}"? Las rutinas adentro no se borran, quedan sin carpeta.`, () => {
        routineFolders = routineFolders.filter((x) => x.id !== id);
        persistFolders();
        routines = routines.map((r) => r.folderId === id ? { ...r, folderId: null } : r);
        persistRoutines();
        settings.openFolders = (settings.openFolders || []).filter((x) => x !== id);
        persistSettings();
        render();
      }, { label: "Eliminar carpeta", danger: true });
      break;
    }
    case "folder-toggle": {
      const open = new Set(settings.openFolders || []);
      open.has(id) ? open.delete(id) : open.add(id);
      settings.openFolders = [...open];
      persistSettings();
      ui.anim = { kind: "fold", key: id, from: el.closest("[data-fold]").offsetHeight };
      render();
      break;
    }
    case "folder-modal-cancel": ui.folderModal = null; render(); break;
    case "folder-modal-save": {
      const name = document.getElementById("fold-name").value.trim();
      if (!name) { askAlert("Ponle un nombre a la carpeta."); break; }
      const m = ui.folderModal;
      let folderId;
      if (m.id) {
        const f = routineFolders.find((x) => x.id === m.id);
        if (f) f.name = name;
        folderId = m.id;
      } else {
        const f = { id: uid("fold"), name };
        routineFolders.push(f);
        folderId = f.id;
      }
      persistFolders();
      ui.folderModal = null;
      // Si veníamos de "mover rutina" → "+ Nueva carpeta", la rutina se
      // asigna directo a la carpeta recién creada.
      if (ui.movingRoutineId) {
        const r = routines.find((x) => x.id === ui.movingRoutineId);
        if (r) { r.folderId = folderId; persistRoutines(); }
        ui.movingRoutineId = null;
      }
      render();
      break;
    }
    case "routine-move": ui.movingRoutineId = id; render(); break;
    case "move-close": ui.movingRoutineId = null; render(); break;
    case "move-new-folder": ui.folderModal = { id: null, name: "" }; render(); break;
    case "move-pick": {
      const r = routines.find((x) => x.id === ui.movingRoutineId);
      if (r) {
        r.folderId = el.dataset.folder || null;
        persistRoutines();
      }
      ui.movingRoutineId = null;
      render();
      break;
    }

    /* Editor de rutina */
    case "editor-cancel": leaveEditor(render); break;
    case "editor-note-open": {
      const idx = +el.dataset.idx;
      ui.editorOpenNotes.add(idx);
      render();
      document.querySelector(`textarea[data-i="editor-note"][data-idx="${idx}"]`)?.focus();
      break;
    }
    case "editor-loadmode": {
      const it = ui.editingRoutine.exercises[+el.dataset.idx];
      it.loadMode = el.dataset.mode;
      if (it.loadMode === "percent" && it.targetPercent == null) it.targetPercent = 70;
      render();
      break;
    }
    case "editor-save": {
      const r = ui.editingRoutine;
      if (!r.name.trim()) { askAlert("Ponle un nombre a la rutina."); break; }
      if (r.exercises.length === 0) { askAlert("Agrega al menos un ejercicio."); break; }
      // Modo %1RM exige tener 1RM en el catálogo; el peso nunca se congela en la rutina.
      const mapEx = exMap();
      const sinRM = routineItems(r).find((it) => !isCircuit(it) && it.loadMode === "percent" && !noLoad(exType(it.exerciseId)) && !(num(mapEx[it.exerciseId]?.oneRM) > 0));
      if (sinRM) {
        askAlert(`"${mapEx[sinRM.exerciseId]?.name || "Un ejercicio"}" está en modo %1RM pero no tiene 1RM definido. Defínelo en el detalle del ejercicio (pestaña Ejercicios).`);
        break;
      }
      if (routineLists(r).some((l) => !l.length)) { askAlert("Hay una semana sin ejercicios. Agrégale alguno o quítala."); break; }
      setRoutineWeek(r, ui.editorHomeWeek);
      routineItems(r).forEach((it) => {
        if (Array.isArray(it.sprints)) { it.sprints = sprintBlocks(it).filter((b) => num(b.sets) > 0 && num(b.distance) > 0).map((b) => ({ ...b, sets: Math.min(50, Math.round(num(b.sets))) })); if (!it.sprints.length) it.sprints = [{ sets: 4, distance: 20 }]; }
        if (it.loadMode === "percent" && noLoad(exType(it.exerciseId))) { delete it.loadMode; delete it.targetPercent; }
        if (it.loadMode === "percent") delete it.targetWeight;
      });
      const stamped = { id: r.id, name: r.name.trim(), exercises: r.exercises, updatedAt: new Date().toISOString(), folderId: r.folderId ?? null, ...(hasWeeks(r) ? { weeks: r.weeks, week: r.week } : {}) };
      const i = routines.findIndex((x) => x.id === r.id);
      if (i >= 0) routines[i] = stamped; else routines = [stamped, ...routines];
      persistRoutines();
      ui.editingRoutine = null;
      ui.exerciseEditMode = false; ui.exerciseEditDraft = null; ui.selectedExercises.clear();
      render();
      break;
    }

    /* Modo "Organizar ejercicios" (compartido: editor de rutina y sesión activa) */
    case "exercise-editmode-toggle":
      enterOrganizeMode(null);
      break;
    case "exercise-select-toggle": {
      const idx = +el.dataset.idx;
      ui.selectedExercises.has(idx) ? ui.selectedExercises.delete(idx) : ui.selectedExercises.add(idx);
      render();
      break;
    }
    case "organize-delete": {
      // Elimina del BORRADOR nomás — nada se pierde de verdad todavía (se
      // puede seguir "Cancelar"), así que acá no hay confirmación ni se toca
      // explicitlyRemoved/runningTimer: eso se resuelve una sola vez en
      // "Guardar cambios" (exercise-editmode-save), comparando contra el
      // array real que sigue intacto.
      const indices = [...ui.selectedExercises];
      const before = supersetGroups(ui.exerciseEditDraft);
      indices.slice().sort((a, b) => b - a).forEach((i) => ui.exerciseEditDraft.splice(i, 1));
      normalizeLinks(ui.exerciseEditDraft, before); // el que quedó sin su compañero de arriba sale de la superserie
      ui.selectedExercises.clear();
      render();
      break;
    }
    case "organize-group": {
      groupAsSuperset(ui.exerciseEditDraft, [...ui.selectedExercises]);
      ui.selectedExercises.clear();
      render();
      break;
    }
    case "organize-ungroup": {
      ungroupSuperset(ui.exerciseEditDraft, [...ui.selectedExercises]);
      ui.selectedExercises.clear();
      render();
      break;
    }
    case "organize-replace": {
      ui.replaceExerciseIdx = [...ui.selectedExercises][0];
      ui.selectedExercises.clear();
      ui.picker = "replace";
      ui.pickerQuery = "";
      render();
      break;
    }
    case "exercise-editmode-cancel":
      // El array real nunca se tocó — el borrador simplemente se descarta.
      ui.exerciseEditMode = false;
      ui.exerciseEditDraft = null;
      ui.selectedExercises.clear();
      render();
      break;
    case "exercise-editmode-save": {
      const draft = normalizeLinks(ui.exerciseEditDraft);
      const stripOrd = (list) => list.map(({ __ord, __replacedFrom, ...rest }) => rest);

      if (ui.editingRoutine) {
        ui.editingRoutine.exercises = stripOrd(draft);
        ui.exerciseEditMode = false;
        ui.exerciseEditDraft = null;
        ui.selectedExercises.clear();
        render();
        break;
      }

      if (ui.activeSession) {
        const original = ui.activeSession.exercises;
        // __ord viaja con cada item del borrador pase lo que pase (reordenar/
        // agrupar/reemplazar no lo tocan) — lo que falta acá es justo lo que
        // se eliminó de verdad, comparado contra el array real (intacto).
        const survivingOrds = new Set(draft.map((it) => it.__ord));
        const removed = original.filter((it, i) => !survivingOrds.has(i));
        // Reemplazados: siguen en el borrador (mismo __ord) pero ya no son el mismo ejercicio o circuito.
        const replacedOrds = new Set(draft.filter((it) => it.__ord >= 0 && original[it.__ord] && itemKey(original[it.__ord]) !== itemKey(it)).map((it) => it.__ord));
        const lostItems = [...removed, ...[...replacedOrds].map((o) => original[o])];
        const setsLost = lostItems.reduce((a, ex) => a + (isCircuit(ex) ? 0 : ex.sets.filter((st) => st.done).length), 0);
        const roundsLost = lostItems.reduce((a, ex) => a + (isCircuit(ex) ? num(ex.log?.roundsDone) : 0), 0);

        // Mapa índice-original (__ord) → índice-nuevo, para recolocar TODO lo
        // que en `ui` está indexado por exIdx de la sesión (colapsados, notas
        // abiertas, el cronómetro corriendo) — sin esto quedan apuntando a la
        // posición vieja y terminan aplicados al ejercicio equivocado tras
        // eliminar/reordenar/agrupar. Los que ya no sobreviven simplemente se pierden.
        const ordToNewIdx = new Map(draft.map((it, newIdx) => [it.__ord, newIdx]));
        const remapIdxSet = (set) => {
          const out = new Set();
          set.forEach((idx) => { const n = ordToNewIdx.get(idx); if (n !== undefined) out.add(n); });
          return out;
        };

        const commit = () => {
          // Recoloca (o detiene, si su ejercicio ya no está) el cronómetro
          // corriendo — recién ahora, porque hasta este momento el array real
          // no se había tocado todavía (el borrador era descartable).
          if (runningTimer) {
            const newIdx = ordToNewIdx.get(runningTimer.exIdx);
            if (newIdx === undefined || replacedOrds.has(runningTimer.exIdx)) runningTimer = null; // su ejercicio ya no está
            else runningTimer.exIdx = newIdx;
          }
          ui.collapsedExercises = remapIdxSet(ui.collapsedExercises);
          ui.openExNotes = remapIdxSet(ui.openExNotes);
          // (el render() de abajo persiste los colapsados ya remapeados)
          // Recién acá (Guardar) se anotan los eliminados y los reemplazados:
          // si se cancelaba Organizar, no debía quedar rastro.
          if (ui.activeSession.routineId) {
            removed.forEach((ex) => (ui.activeSession.explicitlyRemoved ??= []).push(removedEntry(ex)));
            draft.forEach((it) => { if (it.__replacedFrom) (ui.activeSession.explicitlyRemoved ??= []).push(it.__replacedFrom); });
          }
          ui.activeSession.exercises = stripOrd(draft);
          ui.exerciseEditMode = false;
          ui.exerciseEditDraft = null;
          ui.selectedExercises.clear();
          render();
        };

        if (setsLost > 0 || roundsLost > 0) {
          const parts = [];
          if (setsLost) parts.push(`${setsLost} serie${setsLost !== 1 ? "s" : ""} marcada${setsLost !== 1 ? "s" : ""}`);
          if (roundsLost) parts.push(`${roundsLost} vuelta${roundsLost !== 1 ? "s" : ""} de circuito`);
          askConfirm(`Vas a perder ${parts.join(" y ")} de lo eliminado o reemplazado. ¿Guardar los cambios de todas formas?`, commit, { label: "Guardar igual", danger: true });
        } else {
          commit();
        }
      }
      break;
    }

    /* Selector de ejercicios */
    case "picker-open": ui.picker = el.dataset.ctx; ui.pickerQuery = ""; ui.pickerGroup = null; ui.pickerSelected = []; render(); break;
    case "picker-close": ui.picker = null; ui.pickerSelected = []; render(); break; // si venía de la hoja de destacados, esa sigue abierta debajo
    case "picker-pick":
      if (isTemplateId(id) && !ui.pickerSelected.length) { // circuito guardado sin otros elegidos: se agrega directo
        insertCircuit(ui.picker === "editor" ? "editor" : "live", circuitFromTemplate(circuits.find((c) => c.id === id)));
        ui.picker = null; ui.pickerQuery = ""; ui.pickerSelected = [];
        render();
        break;
      }
      if (pickerIsMulti()) { // marca / desmarca, en el orden en que se toca
        const i = ui.pickerSelected.indexOf(id);
        i >= 0 ? ui.pickerSelected.splice(i, 1) : ui.pickerSelected.push(id);
        refreshPicker();
      } else pickExercise(id);
      break;
    case "picker-group": ui.pickerGroup = el.dataset.group || null; refreshPicker(); break;
    case "picker-add": {
      const ids = ui.pickerSelected;
      ids.forEach((x) => { // en el orden de toque, circuitos guardados incluidos
        const tpl = circuits.find((c) => c.id === x);
        if (tpl) insertCircuit(ui.picker === "editor" ? "editor" : "live", circuitFromTemplate(tpl));
        else addExerciseFromPicker(x);
      });
      ui.picker = null; ui.pickerQuery = ""; ui.pickerSelected = [];
      render();
      announce(`${ids.length} ejercicio${ids.length !== 1 ? "s" : ""} agregado${ids.length !== 1 ? "s" : ""}`);
      break;
    }
    case "picker-create": {
      const name = ui.pickerQuery.trim();
      if (!name) break;
      // Personalización completa: abre el modal de ejercicio precargado en vez
      // de crearlo directo. pickerCtx recuerda desde qué picker se abrió, para
      // que ex-modal-save lo agregue automáticamente ahí al guardar.
      // Con un chip de grupo activo, el ejercicio nuevo parte en ese grupo.
      // Lo ya elegido en el selector (ui.pickerSelected) se conserva.
      const hint = suggestMuscles(name);
      const isSprint = ui.pickerGroup === SPRINT_KEY;
      ui.exerciseModal = { id: null, name, group: (!isSprint && ui.pickerGroup) || "Custom", type: isSprint ? "sprint" : "weight", pickerCtx: ui.picker,
        muscles: hint || undefined, musclesSuggested: !!hint };
      ui.picker = null;
      ui.pickerQuery = "";
      render();
      break;
    }

    /* Sesión activa */
    case "train-free": {
      const start = () => {
        runningTimer = null; stopRest(); // no arrastrar el cronómetro ni el descanso de la sesión que se reemplaza
        ui.activeSession = { id: uid("ses"), routineId: null, routineName: `Sesión libre ${fmtDateShort(new Date())}`, date: new Date().toISOString(), explicitlyRemoved: [], exercises: [] };
        ui.sessionMinimized = false;
        ui.openExNotes.clear();
        ui.collapsedExercises.clear();
        render();
      };
      if (ui.activeSession) askConfirm("Ya hay una sesión en curso. ¿Descartarla y empezar otra?", start, { label: "Descartar y empezar", danger: true });
      else start();
      break;
    }
    case "session-note-toggle": {
      const exI = +el.dataset.ex;
      ui.openExNotes.has(exI) ? ui.openExNotes.delete(exI) : ui.openExNotes.add(exI);
      render();
      break;
    }
    case "ex-toggle-collapse": toggleBlock(+el.dataset.ex); break;
    case "set-add": {
      const ex = ui.activeSession.exercises[+el.dataset.ex];
      const t = exType(ex.exerciseId);
      ex.sets.push(defaultSet(t, ex.target, ex.sets[ex.sets.length - 1], exUnilateral(ex.exerciseId)));
      ui.anim = { kind: "enter", key: `${el.dataset.ex}:${ex.sets.length - 1}` };
      render();
      break;
    }
    case "set-check": {
      const exI = +el.dataset.ex, setI = +el.dataset.set;
      const ex = ui.activeSession.exercises[exI];
      const st = ex.sets[setI];
      const wasComplete = isExerciseComplete(ex);
      st.done = !st.done;
      // Hora en que se marcó: solo sirve para sugerir la duración real si la
      // sesión se finaliza mucho después de la última serie (finishSession).
      if (st.done) st.doneAt = Date.now(); else delete st.doneAt;
      if (st.done) {
        // Si esta misma serie estaba cronometrándose, se detiene y queda su valor.
        if (runningTimer && runningTimer.exIdx === exI && runningTimer.setIdx === setI) stopSetTimer();
        // En superserie, solo el último ejercicio del grupo dispara el descanso.
        const lbl = computeSupersetLabels(ui.activeSession.exercises)[exI];
        if (!lbl || lbl.isLast) startRest(ex.restSeconds);
      }
      if (st.done) {
        // Animación de marcar (y de récord, si la serie quedó como PR) solo en esta fila.
        ui.anim = { kind: "check", key: `${exI}:${setI}` };
        const pr = !ui.activeSession.practice && prFlags(exType(ex.exerciseId), ex.sets, priorStats(ex.exerciseId), exUnilateral(ex.exerciseId))[setI];
        if (settings.vibrate) navigator.vibrate?.(pr ? [12, 60, 24] : 12);
      }
      render();
      // Colapso automático solo cuando este click deja el ejercicio recién
      // completo — si lo rompe, no se fuerza a expandir de vuelta. Espera
      // 350 ms para que se vea el check y se cierra con animación.
      if (!wasComplete && isExerciseComplete(ex)) {
        const sid = ui.activeSession.id;
        setTimeout(() => {
          if (ui.activeSession?.id === sid && ui.activeSession.exercises[exI] === ex && isExerciseComplete(ex)
            && !ui.collapsedExercises.has(exI) && !ui.exerciseEditMode) toggleBlock(exI);
        }, reducedMotion() ? 0 : 350);
      }
      break;
    }
    case "set-timer": {
      const exI = +el.dataset.ex, setI = +el.dataset.set;
      if (runningTimer && runningTimer.exIdx === exI && runningTimer.setIdx === setI) {
        stopSetTimer();
      } else {
        stopSetTimer(); // solo una serie corriendo a la vez: la anterior se detiene sola
        // El valor del input es el objetivo; el cronómetro siempre parte de 0 para medir el intento real.
        ui.activeSession.exercises[exI].sets[setI].seconds = 0;
        runningTimer = { exIdx: exI, setIdx: setI, startedAt: Date.now(), baseValue: 0 };
      }
      render();
      break;
    }
    case "settype-toggle": openPopover(el, { kind: "set", ex: +el.dataset.ex, set: +el.dataset.set }); break;
    case "settype-pick": { // dentro del menú de serie: aplica el tipo y el menú sigue abierto (data-keep)
      const st = ui.activeSession.exercises[+el.dataset.ex].sets[+el.dataset.set];
      st.setType = el.dataset.type || null;
      st.warmup = false; // limpia el campo viejo: el fallback de compatibilidad ya no debe mirarlo
      render();
      break;
    }
    case "set-rpe": { // RPE entero 1–10; tocar el elegido lo quita. El menú se cierra.
      const st = ui.activeSession?.exercises[+el.dataset.ex]?.sets[+el.dataset.set];
      if (!st) break;
      const v = Math.round(num(el.dataset.value));
      st.rpe = setRpe(st) === v ? null : v;
      render();
      break;
    }
    case "set-del": removeSetAnimated(+el.dataset.ex, +el.dataset.set); break;
    case "session-discard":
      askConfirm("¿Descartar la sesión completa? No se guardará nada.", () => {
        runningTimer = null;
        ui.activeSession = null;
        persistActiveSession(); // limpia el autoguardado, se descartó a propósito
        ui.openExNotes.clear();
        ui.exerciseEditMode = false; ui.exerciseEditDraft = null; ui.selectedExercises.clear(); ui.collapsedExercises.clear();
        stopRest(); render();
      }, { label: "Descartar sesión", danger: true });
      break;
    case "session-finish": finishSession(); break;
    case "session-minimize":
      ui.sessionMinimized = true;
      ui.exerciseEditMode = false; ui.exerciseEditDraft = null; ui.selectedExercises.clear();
      render();
      break;
    case "session-restore": // la barra minimizada se ve en todas las pestañas: lleva a Entrenar
      ui.sessionMinimized = false;
      ui.tab = "rutinas"; ui.progressDetail = null; ui.sessionDetail = null; ui.manageGroups = false;
      render(); window.scrollTo(0, 0);
      break;
    case "rest-cancel": stopRest(); persistActiveSession(); break; // guardado al tiro: si no, volvía al recargar
    case "rest-adjust": adjustRest(num(el.dataset.delta)); persistActiveSession(); break;

    /* Resumen de sesión */
    case "summary-apply-1rm": {
      const ex = exercises.find((e) => e.id === id);
      if (ex) {
        ex.oneRM = num(el.dataset.value);
        persistExercises();
        ui.sessionSummary.appliedUpdates.add(id);
        render();
      }
      break;
    }
    case "summary-sync-routine": {
      const diff = ui.sessionSummary?.routineDiff;
      const target = diff && routines.find((r) => r.id === diff.routineId);
      if (target) {
        const routine = routineAtWeek(target, diff.week);
        const strip = (c) => { const { log, ...rest } = deepClone(c); return rest; };
        (diff.changed || []).forEach((x) => { const i = routine.exercises.findIndex((re) => isCircuit(re) && re.id === x.id); if (i >= 0) routine.exercises[i] = strip(x.circuit); });
        diff.added.forEach((x) => {
          if (x.circuit) { routine.exercises.push(strip(x.circuit)); return; }
          const t = exType(x.id);
          routine.exercises.push({
            exerciseId: x.id, targetSets: 3, targetReps: 8, targetWeight: 0,
            targetSeconds: t === "time" ? 30 : undefined,
            ...(t === "sprint" ? editorTargetFromHistory(x.id, t) : {}),
          });
        });
        const groups = supersetGroups(routine.exercises);
        routine.exercises = normalizeLinks(routine.exercises.filter((re) => !diff.removed.some((x) => x.id === itemKey(re)) && (isCircuit(re) || exMap()[re.exerciseId])), groups);
        persistRoutines();
        ui.sessionSummary.routineSynced = true;
        render();
      }
      break;
    }
    case "summary-save-as-routine": {
      const sum = ui.sessionSummary;
      if (sum && !sum.savedAsRoutine) {
        const newRoutine = {
          id: uid("rt"),
          name: sum.routineName,
          folderId: null,
          exercises: normalizeLinks(sum.exercisesSnapshot.filter((e) => isCircuit(e) || exMap()[e.exerciseId]).map((e) => { // sin los eliminados del catálogo
            if (isCircuit(e)) return copyCircuit(e); // misma configuración, sin el registro
            const t = exType(e.exerciseId);
            // La plantilla sale de las series efectivas (sin C/D/F): la última y cuántas fueron.
            const eff = e.sets.filter((st) => !getSetType(st));
            const lastSet = (eff.length ? eff : e.sets)[(eff.length ? eff : e.sets).length - 1];
            if (t === "sprint") return { exerciseId: e.exerciseId, ...editorTargetFromHistory(e.exerciseId, t), restSeconds: num(e.restSeconds) || 0, linkPrev: !!e.linkPrev, note: e.note || "" };
            // repsL/repsR caen a num(lastSet.reps) vía fallback cuando el set
            // no es unilateral, así que el promedio da lo mismo que antes.
            return {
              exerciseId: e.exerciseId,
              targetSets: eff.length || e.sets.length,
              targetReps: Math.round((repsL(lastSet) + repsR(lastSet)) / 2),
              targetWeight: num(lastSet.weight),
              targetSeconds: t === "time" ? num(lastSet.seconds) : undefined,
              restSeconds: num(e.restSeconds) || 0,
              linkPrev: !!e.linkPrev,
              note: e.note || "",
            };
          })),
          updatedAt: new Date().toISOString(),
        };
        routines = [newRoutine, ...routines];
        persistRoutines();
        ui.sessionSummary.savedAsRoutine = true;
        render();
      }
      break;
    }
    case "summary-close":
      ui.sessionSummary = null;
      ui.tab = "progreso";
      ui.progressSection = "historial";
      render();
      break;
    case "summary-share": {
      const sum = ui.sessionSummary;
      if (sum) shareImage("session", sum, `vbprep-sesion-${sum.date.slice(0, 10)}.png`, sum.routineName);
      break;
    }
    case "pr-share": {
      const p = computeAllPRs().find((x) => x.exerciseId === id); // el más reciente de ese ejercicio
      if (p) shareImage("pr", p, `vbprep-pr-${p.exerciseName.toLowerCase().replace(/\s+/g, "-")}.png`, `PR: ${p.exerciseName}`);
      break;
    }

    /* Historial */
    case "duration-cancel": ui.durationDialog = null; render(); break;
    case "duration-keep":
    case "duration-apply": {
      const d = ui.durationDialog;
      if (!d) break;
      const min = Math.min(1440, Math.round(num(document.getElementById("dur-minutes")?.value))); // un día como máximo
      if (a === "duration-apply" && !(min >= 1)) { askAlert("Escribe la duración en minutos."); break; }
      ui.durationDialog = null;
      d.onSave(a === "duration-keep" ? d.rawSec : min * 60); // onSave renderiza
      break;
    }
    case "session-duration-edit": {
      const ses = sessions.find((x) => x.id === id);
      if (!ses) break;
      ui.durationDialog = {
        mode: "edit", rawSec: num(ses.durationSec), minutes: ses.durationSec ? sessionMinutes(ses) : "",
        onSave: (sec) => { ses.durationSec = sec; persistSessions(); render(); },
      };
      render();
      break;
    }
    case "session-rpe-edit": ui.sessionRpeEdit = true; render(); break;
    case "session-rpe": {
      // RPE de la sesión (resumen de fin de sesión o detalle del historial).
      // Tocar el número ya elegido lo quita: la pregunta es opcional.
      const ses = sessions.find((x) => x.id === id);
      if (ses) {
        const v = Math.round(num(el.dataset.value));
        if (ses.rpe === v) delete ses.rpe; else ses.rpe = v;
        persistSessions();
        if (ui.sessionSummary?.sessionId === id) ui.sessionSummary.rpe = ses.rpe ?? null;
        ui.sessionRpeEdit = false;
        render();
      }
      break;
    }
    case "session-detail-open":
      ui.detailReturnScroll = window.scrollY;
      ui.sessionRpeEdit = false;
      ui.sessionDetail = id;
      render(); window.scrollTo(0, 0);
      break;
    case "session-detail-close":
      ui.sessionDetail = null;
      render(); window.scrollTo(0, ui.detailReturnScroll || 0);
      ui.detailReturnScroll = 0;
      break;
    case "session-edit": {
      const s = sessions.find((x) => x.id === id);
      if (s) { ui.sessionEdit = { id, draft: deepClone(s) }; render(); }
      break;
    }
    case "session-edit-cancel": {
      const close = () => { ui.sessionEdit = null; };
      const same = JSON.stringify(sessions.find((x) => x.id === ui.sessionEdit.id)) === JSON.stringify(ui.sessionEdit.draft);
      if (same) { close(); render(); } else askConfirm("Tienes correcciones sin guardar. ¿Descartarlas?", close, { label: "Descartar cambios", danger: true });
      break;
    }
    case "sedit-del": ui.sessionEdit.draft.exercises[+el.dataset.ex].sets.splice(+el.dataset.set, 1); render(); break;
    case "sedit-round": {
      const c = ui.sessionEdit.draft.exercises[+el.dataset.ex];
      const done = Math.min(c.rounds, Math.max(0, num(c.log?.roundsDone) + +el.dataset.d));
      c.log = { ...CIRCUIT_LOG0(), ...c.log, roundsDone: done, completed: done >= c.rounds };
      render();
      break;
    }
    case "session-edit-save": {
      const { id: sid, draft } = ui.sessionEdit;
      const keep = draft.exercises.filter((e) => isCircuit(e) ? num(e.log?.roundsDone) > 0 : e.sets.length);
      if (!keep.length) { askAlert("La sesión quedaría vacía. Si quieres borrarla, usa Eliminar en el mismo menú."); break; }
      draft.exercises = normalizeLinks(keep, supersetGroups(draft.exercises));
      sessions = sessions.map((x) => x.id === sid ? draft : x);
      persistSessions();
      ui.sessionEdit = null;
      showPillToast("Sesión corregida");
      render();
      break;
    }
    case "hist-del":
      askConfirm("¿Eliminar esta sesión del historial?", () => {
        sessions = sessions.filter((s) => s.id !== id);
        persistSessions(); render();
      }, { label: "Eliminar sesión", danger: true });
      break;
    case "session-repeat": {
      const past = sessions.find((s) => s.id === id);
      if (past) {
        const start = () => {
          runningTimer = null; stopRest(); // no arrastrar el cronómetro ni el descanso de la sesión que se reemplaza
          ui.activeSession = buildSessionFromPastSession(past);
          ui.sessionMinimized = false;
          ui.openExNotes.clear();
          ui.collapsedExercises.clear();
          ui.sessionDetail = null;
          ui.tab = "rutinas";
          render();
        };
        if (ui.activeSession) askConfirm("Ya hay una sesión en curso. ¿Descartarla y empezar otra?", start, { label: "Descartar y empezar", danger: true });
        else start();
      }
      break;
    }

    /* Progreso */
    case "prog-metric": ui.progressMetric = el.dataset.m; render(); break;
    case "onerm-use": {
      const ex = exercises.find((x) => x.id === id);
      if (ex) { ex.oneRM = num(el.dataset.value); persistExercises(); render(); }
      break;
    }
    case "prog-detail-open":
      ui.detailReturnScroll = window.scrollY; // para volver a la misma altura de la lista
      ui.progressDetail = id; ui.progressMetric = null;
      render(); window.scrollTo(0, 0);
      break;
    case "media-remove": {
      const { id: exId, role } = el.dataset;
      askConfirm(role === "easier" ? "¿Quitar la imagen de la variante más fácil?" : "¿Quitar la imagen de este ejercicio?", async () => {
        try { await mediaDelete(exId, role); } catch { askAlert("No se pudo quitar la imagen."); return; }
        render();
      }, { label: "Quitar imagen", danger: true });
      break;
    }
    case "howto-open": {
      const i = +el.dataset.idx, ctx = el.dataset.ctx;
      const item = ctx === "live" ? ui.activeSession?.exercises[i]
        : ctx === "editor" ? ui.editingRoutine?.exercises[i]
        : exItems(sessions.find((x) => x.id === ui.sessionDetail)?.exercises).filter((e) => e.sets.length)[i];
      ui.howToSheet = { exId: id, note: item?.note || "", ctx };
      render();
      break;
    }
    case "howto-close": ui.howToSheet = null; releaseMediaURLs(); render(); break;
    case "howto-full": // desde el editor o el historial: abre el detalle del ejercicio
      ui.howToSheet = null; releaseMediaURLs();
      if (ui.tab !== "progreso") ui.tab = "ejercicios";
      ui.detailReturnScroll = window.scrollY;
      ui.progressDetail = id; ui.progressMetric = null;
      render(); window.scrollTo(0, 0);
      break;
    case "howto-edit": ui.howToEdit = id; render(); document.getElementById("howto-text")?.focus(); break;
    case "howto-cancel": ui.howToEdit = null; render(); break;
    case "howto-save": {
      const ex = exercises.find((x) => x.id === id);
      if (ex) {
        ex.howTo = { steps: document.getElementById("howto-text").value.split("\n") };
        cleanHowTo(ex);
        persistExercises();
      }
      ui.howToEdit = null;
      render();
      break;
    }
    case "prog-detail-close":
      ui.progressDetail = null;
      ui.detailOverRoutines = false;
      ui.howToEdit = null;
      releaseMediaURLs();
      render(); window.scrollTo(0, ui.detailReturnScroll || 0);
      ui.detailReturnScroll = 0;
      break;
    case "featured-sheet-open": ui.featuredSheet = true; render(); break;
    case "featured-sheet-close": ui.featuredSheet = false; render(); break;
    case "prog-range": ui.progressRange = el.dataset.range; render(); break;
    case "history-range": {
      ui.historyRange = el.dataset.range;
      render();
      break;
    }
    case "exercises-section": ui.exercisesSection = el.dataset.section; render(); break;
    case "library-new": ui.circuitSheet = { ctx: "library", idx: null, view: "choose" }; render(); break;
    case "library-edit": {
      const c = circuits.find((x) => x.id === id);
      if (c) { ui.circuitSheet = { ctx: "library", tplId: id, idx: null, view: "main", draft: deepClone(c) }; render(); }
      break;
    }
    case "library-dup": {
      const c = circuits.find((x) => x.id === id);
      if (c) { circuits.push({ ...copyCircuit(c), id: uid("cirt"), name: freeCircuitName(c.name) }); persistCircuits(); render(); }
      break;
    }
    case "library-start": { // sesión con ese circuito, o se suma a la que está en curso
      const tpl = circuits.find((x) => x.id === id);
      if (!tpl) break;
      const show = () => { ui.tab = "rutinas"; ui.sessionMinimized = false; render(); window.scrollTo(0, ui.activeSession.exercises.length > 1 ? document.body.scrollHeight : 0); };
      if (ui.activeSession) {
        askConfirm(`Hay una sesión en curso. ¿Agregarle "${tpl.name}"?`, () => { insertCircuit("live", circuitFromTemplate(tpl)); show(); }, { label: "Agregar a la sesión" });
      } else {
        runningTimer = null; stopRest();
        ui.activeSession = { id: uid("ses"), routineId: null, routineName: tpl.name, date: new Date().toISOString(), explicitlyRemoved: [], exercises: [sessionCircuit(circuitFromTemplate(tpl))] };
        ui.openExNotes.clear(); ui.collapsedExercises.clear();
        show();
      }
      break;
    }
    case "progress-section": ui.progressSection = el.dataset.section; render(); break;
    case "featured-remove":
      settings.featuredExercises = (settings.featuredExercises || []).filter((x) => x !== id);
      persistSettings();
      render();
      break;

    /* Pestaña Ejercicios */
    case "exgroup-toggle": {
      const name = el.dataset.name;
      const open = openExerciseGroups();
      open.has(name) ? open.delete(name) : open.add(name);
      settings.openExerciseGroups = [...open];
      persistSettings();
      ui.anim = { kind: "fold", key: name, from: el.closest("[data-fold]").offsetHeight };
      render();
      break;
    }
    case "ex-new": ui.exerciseModal = { id: null, name: "", group: "Custom", type: "weight" }; render(); break;
    case "exname-menu": openPopover(el, { kind: "actions", sheet: "exname", id }); break;

    /* Circuitos */
    case "circuit-add-open": // fila fija del selector
      ui.circuitSheet = { ctx: ui.picker === "editor" ? "editor" : "live", idx: null, view: "choose" };
      ui.picker = null; ui.pickerQuery = ""; ui.pickerSelected = [];
      render();
      break;
    case "cir-empty": ui.circuitSheet = { ...ui.circuitSheet, view: "main", draft: newCircuit(), saveTpl: true }; render(); break;
    case "cir-intervals": ui.circuitSheet = { ...ui.circuitSheet, view: "intervals", iv: { work: 40, rest: 20, rounds: 8, exerciseId: null } }; render(); break;
    case "iv-rounds": ui.circuitSheet.iv.rounds = Math.min(20, Math.max(1, ui.circuitSheet.iv.rounds + +el.dataset.d)); render(); break;
    case "iv-create": { // 40/20 × 8: un paso de trabajo y el descanso va entre vueltas
      const iv = ui.circuitSheet.iv;
      const work = Math.min(3600, Math.max(1, Math.round(num(iv.work)) || 40)), rest = Math.min(600, Math.max(0, Math.round(num(iv.rest))));
      const c = newCircuit(`Intervalos ${work}/${rest} × ${iv.rounds}`);
      c.rounds = iv.rounds; c.restBetweenRounds = rest;
      c.steps = [newStep({ exerciseId: iv.exerciseId || null, label: iv.exerciseId ? "" : "Trabajo", seconds: work })];
      ui.circuitSheet = { ...ui.circuitSheet, view: "main", draft: c, saveTpl: true };
      render();
      break;
    }
    case "cir-use-saved": {
      const tpl = circuits.find((c) => c.id === id);
      if (tpl) insertCircuit(ui.circuitSheet.ctx, circuitFromTemplate(tpl));
      ui.circuitSheet = null;
      render();
      break;
    }
    case "circuit-edit": {
      const c = itemsList()?.[+id];
      if (c) { const { log, ...draft } = deepClone(c); ui.circuitSheet = { ctx: itemsCtx(), idx: +id, view: "main", draft, saveTpl: false }; render(); }
      break;
    }
    case "circuit-save-template": { const c = itemsList()?.[+id]; if (c) saveCircuitTemplate(c); break; }
    case "circuit-del": {
      const list = itemsList(), c = list?.[+id];
      if (!c) break;
      askConfirm(`¿Eliminar "${c.name}"${itemsCtx() === "live" ? " de esta sesión" : " de la rutina"}?`, () => {
        const ctx = itemsCtx();
        if (ctx === "live" && ui.activeSession.routineId)
          (ui.activeSession.explicitlyRemoved ??= []).push(removedEntry(c));
        const before = supersetGroups(list);
        list.splice(+id, 1);
        normalizeLinks(list, before);
        shiftAfterRemoval(+id, ctx);
      }, { label: "Eliminar circuito", danger: true });
      break;
    }
    case "cir-close": ui.circuitSheet = null; render(); break;
    case "circuit-play": openPlayer(+id); break;
    case "player-done": playerGo(ui.activeSession.player.pos + 1); break; // "Listo": el paso de repeticiones se hizo
    case "player-next": { // "Saltar": si es un paso de ejercicio, su vuelta no cuenta
      const p = ui.activeSession.player, step = circuitSequence(playerCircuit())[p.pos];
      if (step.kind === "step" && !(p.skipped ||= []).includes(step.round)) p.skipped.push(step.round);
      playerGo(p.pos + 1);
      break;
    }
    case "player-prev": { // volver a un paso para hacerlo: esa vuelta puede volver a contar
      const p = ui.activeSession.player, step = circuitSequence(playerCircuit())[Math.max(0, p.pos - 1)];
      if (step?.round) p.skipped = (p.skipped || []).filter((r) => r !== step.round);
      playerGo(p.pos - 1);
      break;
    }
    case "player-pause": {
      const p = ui.activeSession.player, step = circuitSequence(playerCircuit())[p.pos];
      if (step.mode !== "time") break;
      if (!p.paused) { p.pausedLeft = playerLeftMs(p, step); p.paused = true; p.runMs = runTotal(p); p.runSince = null; }
      else { p.stepStart = Date.now() - (step.seconds * 1000 - p.pausedLeft); p.paused = false; p.pausedLeft = null; p.runSince = Date.now(); }
      p.leftSnapshot = playerLeftMs(p, step); p.savedAt = Date.now();
      persistActiveSession();
      render();
      break;
    }
    case "player-exit":
      askConfirm("¿Salir del circuito? El avance queda guardado", closePlayer, { label: "Salir" });
      break;
    case "player-close": closePlayer(); break;
    case "cir-backdrop": { // tocar afuera: en un paso vuelve al circuito; en el circuito, es "Listo"
      const cs = ui.circuitSheet;
      if (cs.view === "step") { cs.view = "main"; render(); }
      else if (cs.view === "main") { if (cs.draft.steps.length ? commitCircuitSheet() : (ui.circuitSheet = null, true)) render(); }
      else { ui.circuitSheet = null; render(); }
      break;
    }
    case "cir-done": if (commitCircuitSheet()) render(); break;
    case "cir-rounds": ui.circuitSheet.draft.rounds = Math.min(20, Math.max(1, ui.circuitSheet.draft.rounds + +el.dataset.d)); render(); break;
    case "cir-step-add":
      ui.circuitSheet.draft.steps.push(newStep());
      ui.circuitSheet.stepIdx = ui.circuitSheet.draft.steps.length - 1;
      ui.circuitSheet.view = "step";
      render();
      break;
    case "cir-rest-add": ui.circuitSheet.draft.steps.push(newStep({ label: "Descanso", seconds: 30 })); render(); break;
    case "cir-step-open": ui.circuitSheet.stepIdx = +el.dataset.step; ui.circuitSheet.view = "step"; render(); break;
    case "cir-step-back": ui.circuitSheet.view = "main"; render(); break;
    case "cir-step-mode": {
      const st = ui.circuitSheet.draft.steps[ui.circuitSheet.stepIdx];
      st.mode = el.dataset.mode;
      if (st.mode === "reps") st.reps = num(st.reps) || 10; else st.seconds = num(st.seconds) || 30;
      render();
      break;
    }
    case "cir-step-del":
      ui.circuitSheet.draft.steps.splice(ui.circuitSheet.stepIdx, 1);
      ui.circuitSheet.view = "main";
      render();
      break;
    case "cir-step-pick": ui.picker = "circuit-step"; ui.pickerQuery = ""; render(); break;
    case "saved-circuits-open": ui.savedCircuitsSheet = true; render(); break;
    case "saved-circuits-close": ui.savedCircuitsSheet = false; render(); break;
    case "saved-circuit-rename": {
      const c = circuits.find((x) => x.id === id);
      if (c) { ui.renameCircuit = { id, name: c.name }; render(); }
      break;
    }
    case "rename-circuit-cancel": ui.renameCircuit = null; render(); break;
    case "rename-circuit-save": {
      const c = circuits.find((x) => x.id === ui.renameCircuit.id);
      const name = document.getElementById("rename-circuit-name").value.trim();
      if (c && name && circuits.some((x) => x.id !== c.id && x.name.trim().toLowerCase() === name.toLowerCase())) { askAlert(`Ya hay un circuito guardado llamado "${name}".`); break; }
      if (c && name) { c.name = name; persistCircuits(); }
      ui.renameCircuit = null;
      render();
      break;
    }
    case "saved-circuit-del": {
      const c = circuits.find((x) => x.id === id);
      if (c) askConfirm(`¿Eliminar el circuito guardado "${c.name}"? Las rutinas que ya lo tienen no cambian.`, () => {
        circuits = circuits.filter((x) => x.id !== id);
        persistCircuits();
      }, { label: "Eliminar", danger: true });
      break;
    }
    case "exname-detail": // encima de la sesión o del editor: "Atrás" vuelve ahí, sin minimizar nada
      ui.detailReturnScroll = window.scrollY;
      ui.detailOverRoutines = ui.tab === "rutinas";
      ui.progressDetail = id; ui.progressMetric = null;
      render(); window.scrollTo(0, 0);
      break;
    case "ex-edit": {
      const ex = exercises.find((x) => x.id === id);
      // Con series marcadas en la sesión en curso, el tipo y el unilateral no se tocan.
      if (ex) ui.exerciseModal = { ...ex, muscles: ex.muscles ? deepClone(ex.muscles) : undefined, lockType: exHasDoneSets(ex.id) };
      ui.muscleSheet = el.dataset.sheet === "muscles"; // "Asignar" del detalle abre directo la hoja
      render();
      break;
    }
    case "ex-del": {
      const usedRoutines = routines.filter((r) => itemExerciseIds(routineItems(r)).includes(id));
      const usedCircuits = circuits.filter((c) => itemExerciseIds([c]).includes(id));
      const where = [usedRoutines.length && `${usedRoutines.length} rutina(s)`, usedCircuits.length && `${usedCircuits.length} circuito(s) guardado(s)`].filter(Boolean);
      const msg = where.length
        ? `Este ejercicio está en ${where.join(" y ")}; también se quitará de ahí (en los circuitos queda como nombre libre). El historial se conserva. ¿Eliminar?`
        : "¿Eliminar este ejercicio? El historial se conserva.";
      askConfirm(msg, () => {
        const name = exName(id); // antes de sacarlo del catálogo: los pasos de circuitos se quedan con el nombre
        const unlink = (list) => list.forEach((x) => { if (isCircuit(x)) x.steps.forEach((st) => { if (st.exerciseId === id) { st.exerciseId = null; st.label = name.slice(0, 60); } }); });
        const without = (list) => normalizeLinks(list.filter((x) => isCircuit(x) || x.exerciseId !== id), supersetGroups(list));
        routines = routines.map((r) => mapRoutineLists(r, without));
        routines.forEach((r) => routineLists(r).forEach(unlink));
        unlink(circuits); persistCircuits();
        unlink(ui.activeSession?.exercises || []);
        sessions.forEach((x) => unlink(x.exercises)); persistSessions();
        // Editor abierto y sesión en curso: fuera los ítems sueltos (en la sesión, solo si no tenían series hechas).
        if (ui.editingRoutine) { routineLists(ui.editingRoutine).forEach(unlink); ui.editingRoutine = mapRoutineLists(ui.editingRoutine, without); }
        if (ui.activeSession) {
          const list = ui.activeSession.exercises, groups = supersetGroups(list);
          for (let i = list.length - 1; i >= 0; i--)
            if (!isCircuit(list[i]) && list[i].exerciseId === id && !list[i].sets.some((st) => st.done)) { list.splice(i, 1); shiftAfterRemoval(i, "live"); }
          normalizeLinks(list, groups);
        }
        // El historial se sigue calculando con su tipo, lado, saltos, grupo y músculos.
        const gone = exercises.find((x) => x.id === id);
        if (gone) { deletedExercises[id] = { id, name: gone.name, type: gone.type, unilateral: !!gone.unilateral, countsJumps: countsJumps(gone), group: gone.group, muscles: gone.muscles }; persistDeleted(); }
        MEDIA_ROLES.forEach((role) => { if (hasMedia(id, role)) mediaDelete(id, role).catch(() => {}); });
        exercises = exercises.filter((x) => x.id !== id);
        persistExercises();
        persistRoutines();
        settings.featuredExercises = (settings.featuredExercises || []).filter((x) => x !== id);
        persistSettings();
        render();
      }, { label: "Eliminar ejercicio", danger: true });
      break;
    }
    case "ex-modal-cancel": { // si venía del selector, vuelve a él sin perder lo elegido
      const ctx = ui.exerciseModal?.pickerCtx;
      ui.exerciseModal = null; ui.muscleSheet = false;
      if (ctx) ui.picker = ctx;
      render();
      break;
    }
    case "muscles-open": syncExerciseModal(); ui.muscleSheet = true; render(); break;
    case "muscles-done": ui.muscleSheet = false; render(); break;
    case "muscle-toggle": setMuscle(el.dataset.muscle); break;
    case "muscle-remove": setMuscle(el.dataset.muscle, null); break;
    case "muscle-add-open": openPopover(el, { kind: "muscles" }); break;
    case "muscle-add": {
      const mu = ui.exerciseModal?.muscles;
      setMuscle(el.dataset.muscle, mu?.primary.includes(el.dataset.muscle) || mu?.secondary.includes(el.dataset.muscle) ? "secondary" : "primary");
      break;
    }
    case "ex-modal-save": {
      const name = document.getElementById("exm-name").value.trim();
      const type = document.getElementById("exm-type").value;
      // En un sprint el grupo no se ve ni se elige: queda el que ya tenía.
      const group = type === "sprint" ? ui.exerciseModal.group || "Custom" : document.getElementById("exm-group").value;
      if (!name) { askAlert("Ponle un nombre al ejercicio."); break; }
      const prevName = exercises.find((x) => x.id === ui.exerciseModal.id)?.name; // si no cambió, no se revisa: puede haber gemelos de antes
      if (name !== prevName && exercises.some((x) => x.id !== ui.exerciseModal.id && normalizeName(x.name) === normalizeName(name))) { askAlert(`Ya hay un ejercicio llamado "${name}".`); break; }
      const ormVal = num(document.getElementById("exm-onerm")?.value);
      const oneRM = ormVal > 0 ? ormVal : undefined; // en tiempo solo se oculta: no se pierde si vuelve a peso
      const uniVal = document.getElementById("exm-unilateral")?.checked;
      const unilateral = !noLoad(type) && uniVal ? true : undefined;
      // countsJumps solo se guarda cuando difiere del valor por defecto de su
      // grupo; si coincide queda sin definir y sigue al grupo.
      const jumpsVal = !!document.getElementById("exm-jumps")?.checked;
      const countsJumpsVal = !noLoad(type) && jumpsVal !== (group === "Pliometría") ? jumpsVal : undefined;
      const m = ui.exerciseModal;
      const before = m.id ? exercises.find((x) => x.id === m.id) : null;
      // Los músculos se guardan aunque cuente como saltos: si después se
      // desactiva, vuelven. El mapa igual ignora los ejercicios de saltos.
      const muscles = cleanMuscles({ muscles: m.muscles && deepClone(m.muscles) }).muscles;
      let exId = m.id;
      if (m.id) {
        const i = exercises.findIndex((x) => x.id === m.id);
        if (i >= 0) exercises[i] = { ...exercises[i], name, group, type, oneRM, unilateral, countsJumps: countsJumpsVal, muscles };
      } else {
        exId = uid("cex");
        exercises.push({ id: exId, name, group, type, oneRM, unilateral, countsJumps: countsJumpsVal, muscles });
      }
      ui.muscleSheet = false;
      persistExercises();
      if (before && (before.type !== type || !!before.unilateral !== !!unilateral)) adaptToTypeChange(exId, type, !!unilateral);
      ui.exerciseModal = null;
      // Si se abrió desde un picker (crear con personalización completa), lo
      // agrega automáticamente a esa rutina/sesión — aplica a cualquier
      // contexto: editor, sesión, destacados o "reemplazar".
      if (m.pickerCtx) {
        ui.picker = m.pickerCtx;
        // Selección múltiple: vuelve al selector con el nuevo ya elegido.
        if (pickerIsMulti()) { ui.pickerSelected.push(exId); render(); }
        else pickExercise(exId);
      } else {
        render();
      }
      break;
    }

    /* Grupos de ejercicios */
    case "groups-open": ui.manageGroups = true; render(); break;
    case "groups-close": ui.manageGroups = false; render(); break;
    case "group-new": ui.groupModal = { originalName: null, name: "", color: GROUP_PALETTE[0] }; render(); break;
    case "group-edit": {
      const g = exerciseGroups.find((x) => x.name === el.dataset.name);
      if (g) ui.groupModal = { originalName: g.name, name: g.name, color: g.color };
      render();
      break;
    }
    case "group-del": {
      const name = el.dataset.name;
      if (name === "Custom") { askAlert("\"Custom\" no se puede eliminar: ahí van los ejercicios sin grupo."); break; }
      askConfirm(`¿Eliminar el grupo "${name}"? Los ejercicios que lo usaban pasan a "Custom".`, () => {
        exerciseGroups = exerciseGroups.filter((g) => g.name !== name);
        persistGroups();
        exercises = exercises.map((e) => e.group === name ? { ...e, group: "Custom" } : e);
        persistExercises();
        render();
      }, { label: "Eliminar grupo", danger: true });
      break;
    }
    case "group-color-pick": ui.groupModal.color = el.dataset.color; render(); break;
    case "group-modal-cancel": ui.groupModal = null; render(); break;
    case "group-modal-save": {
      const name = document.getElementById("grp-name").value.trim();
      if (!name) { askAlert("Ponle un nombre al grupo."); break; }
      const m = ui.groupModal;
      if (m.originalName === "Custom" && name !== "Custom") { askAlert("\"Custom\" no se puede renombrar: es el grupo de los ejercicios sin grupo. Sí puedes cambiarle el color."); break; }
      if (m.originalName) {
        if (name !== m.originalName && exerciseGroups.some((g) => g.name === name)) {
          askAlert("Ya existe un grupo con ese nombre.");
          break;
        }
        const g = exerciseGroups.find((x) => x.name === m.originalName);
        if (g) {
          if (name !== m.originalName) {
            // Los de Pliometría cuentan saltos por su grupo: al renombrarlo, eso queda explícito.
            exercises = exercises.map((e) => e.group !== m.originalName ? e
              : { ...e, group: name, ...(m.originalName === "Pliometría" && e.countsJumps === undefined ? { countsJumps: true } : {}) });
            persistExercises();
            if (Array.isArray(settings.openExerciseGroups)) { settings.openExerciseGroups = settings.openExerciseGroups.map((x) => x === m.originalName ? name : x); persistSettings(); }
          }
          g.name = name;
          g.color = m.color;
          persistGroups();
        }
      } else {
        if (exerciseGroups.some((g) => g.name === name)) { askAlert("Ya existe un grupo con ese nombre."); break; }
        exerciseGroups.push({ name, color: m.color });
        persistGroups();
      }
      ui.groupModal = null;
      render();
      break;
    }

    case "export": exportJSON(); break; // respaldo completo directo (banner de recordatorio)
    case "export-pick": exportJSON(el.dataset.kind); break;
    case "routine-share": render(); shareRoutine(id, el.dataset.mode); break; // render() cierra la hoja
    case "folder-share": openShare("folder", id); break;
    case "folder-share-go": render(); shareFolder(id, el.dataset.mode); break;
    case "share-media": { // la hoja ya se cerró (arriba): con imágenes comparte, sin ellas vuelve a abrirse sin la pregunta
      const kind = el.dataset.kind;
      if (el.dataset.with === "1") { render(); shareWithMedia(kind, id); }
      else { ui.actionSheet = { kind, id, media: null }; render(); }
      break;
    }
    case "share-text-close": ui.shareText = null; render(); break;
    case "share-text-copy": {
      const ta = document.getElementById("share-text");
      const done = () => { if (ui.shareText) { ui.shareText.copied = true; render(); } };
      // Portapapeles moderno; si no está disponible, selecciona el texto para copiarlo a mano.
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(ui.shareText.text).then(done, () => { ta?.focus(); ta?.select(); });
      else { ta?.focus(); ta?.select(); }
      break;
    }
    case "reset-pick": {
      if (el.dataset.kind === "circuits") {
        askConfirm(`¿Borrar los ${circuits.length} circuitos guardados? Las rutinas que ya los tienen no cambian.`, () => {
          circuits = []; persistCircuits();
          askAlert("Circuitos guardados borrados.");
        }, { label: "Borrar circuitos", danger: true });
      } else if (el.dataset.kind === "media") {
        askConfirm("¿Borrar todas las imágenes de los ejercicios? Los pasos se mantienen. No se puede deshacer: para recuperarlas hay que volver a importar la rutina que las trae.", async () => {
          try { await mediaClear(); } catch { askAlert("No se pudieron borrar las imágenes."); return; }
          askAlert("Imágenes borradas.");
        }, { label: "Borrar imágenes", danger: true });
      } else if (el.dataset.kind === "sessions") {
        const n = sessions.length;
        askConfirm(`¿Borrar los ${n} entrenamientos del historial? Se van también los récords, gráficos y marcas que salen de ellos. Rutinas y ejercicios no se tocan. No se puede deshacer: si son tuyos, exporta un respaldo antes.`, () => {
          sessions = [];
          persistSessions();
          ui.sessionDetail = null; ui.progressDetail = null;
          askAlert("Historial de entrenamientos borrado.");
        }, { label: "Borrar entrenamientos", danger: true });
      } else {
        askConfirm("¿Borrar el 1RM guardado de todos los ejercicios? Las rutinas en modo %1RM van a pedir que lo definas de nuevo. No se puede deshacer.", () => {
          exercises.forEach((e) => { delete e.oneRM; });
          persistExercises();
          askAlert("1RM borrados.");
        }, { label: "Borrar 1RM", danger: true });
      }
      break;
    }
    case "export-from-alert": // botón del aviso "no se pudo guardar": exporta y deja a la vista la sección Datos
      ui.infoDialog = null;
      ui.tab = "ajustes";
      exportJSON();
      break;
    case "backup-snooze":
      settings.backupSnoozeUntil = new Date(Date.now() + 7 * 86400000).toISOString();
      persistSettings();
      render();
      break;
    case "paste-json-open": ui.pasteJsonModal = true; render(); break;
    case "paste-json-cancel": ui.pasteJsonModal = false; render(); break;
    case "paste-json-import": {
      const text = document.getElementById("paste-json-text").value;
      const data = extractJSON(text);
      if (!data) { askAlert("El texto pegado no trae datos de VB Prep. Copia el mensaje completo, desde el principio hasta el final."); break; }
      ui.pasteJsonModal = false;
      processImportedData(data);
      break;
    }
  }
});

// Agrega un ejercicio a la rutina en edición o a la sesión activa (contextos
// "editor" y "session" del selector). Lo usan la selección simple y la
// múltiple ("Agregar N ejercicios", uno por uno en el orden elegido).
function addExerciseFromPicker(id) {
  const t = exType(id);
  let newItem;
  if (ui.picker === "editor" && ui.editingRoutine)
    newItem = { exerciseId: id, targetSets: 3, targetReps: 8, targetWeight: 0, targetSeconds: t === "time" ? 30 : undefined, ...(t === "sprint" ? { sprints: [{ sets: 4, distance: 20 }], restSeconds: SPRINT_REST } : {}) };
  else if (ui.picker === "session" && ui.activeSession)
    newItem = { exerciseId: id, target: null, ...(t === "sprint" ? { restSeconds: SPRINT_REST } : {}), sets: [defaultSet(t, null, t === "sprint" ? lastSetsFor(id)?.[0] : null, exUnilateral(id))] };
  else return;
  // Si el selector se abrió estando en modo Organizar, agrega al BORRADOR
  // (no al array real) — si no, quedaba fuera de lo que se ve/guarda ahí.
  if (ui.exerciseEditMode && ui.exerciseEditDraft) ui.exerciseEditDraft.push({ ...newItem, __ord: nextDraftOrd-- });
  else (ui.editingRoutine && ui.picker === "editor" ? ui.editingRoutine.exercises : ui.activeSession.exercises).push(newItem);
}

function pickExercise(id) {
  if (ui.picker === "featured") {
    settings.featuredExercises = settings.featuredExercises || [];
    if (!settings.featuredExercises.includes(id) && settings.featuredExercises.length < 5) {
      settings.featuredExercises.push(id);
      persistSettings();
    }
  } else if (ui.picker === "detail") {
    // "Ver todos" en Progreso: abre el detalle del ejercicio elegido.
    ui.detailReturnScroll = window.scrollY;
    ui.progressDetail = id;
    ui.progressMetric = null;
    window.scrollTo(0, 0);
  } else if (ui.picker === "circuit-step") {
    // Paso de un circuito (o el ejercicio de "Intervalos"): ejercicio del catálogo.
    const cs = ui.circuitSheet;
    const target = cs?.view === "intervals" ? cs.iv : cs?.draft.steps[cs.stepIdx];
    if (target) {
      target.exerciseId = id; target.label = "";
      if (cs.view === "step") {
        target.mode = exType(id) === "time" ? "time" : "reps";
        if (target.mode === "reps") target.reps ||= 10; else target.seconds ||= 30;
      }
    }
  } else if (ui.picker === "editor" || ui.picker === "session") {
    addExerciseFromPicker(id);
  } else if (ui.picker === "replace") {
    const idx = ui.replaceExerciseIdx;
    const newType = exType(id);
    const draft = ui.exerciseEditDraft;
    // Reemplazar SIEMPRE trae los valores del ejercicio NUEVO (su propio
    // historial real, o los defaults de siempre si nunca se hizo) — nunca los
    // del ejercicio que se está sacando. Opera sobre el borrador del modo
    // Organizar, igual que reordenar/eliminar/agrupar.
    if (draft && isCircuit(draft[idx])) {
      // Un circuito reemplazado pasa a ser un ejercicio común, con lo de siempre.
      const c = draft[idx];
      draft[idx] = ui.editingRoutine
        ? { __ord: c.__ord, exerciseId: id, targetSets: 3, restSeconds: 0, ...editorTargetFromHistory(id, newType) }
        : { __ord: c.__ord, __replacedFrom: c.__replacedFrom || removedEntry(c), exerciseId: id, target: null, restSeconds: 0, linkPrev: false, note: "", sessionNote: "", sets: sessionSetsFromHistory(id, newType, exUnilateral(id)) };
    } else if (draft && ui.editingRoutine) {
      const it = draft[idx];
      it.exerciseId = id;
      // Limpia todo lo del ejercicio anterior antes de reconstruir, para no
      // dejar campos rotos (ej. segundos en un ejercicio que ahora es de peso).
      delete it.targetReps; delete it.targetWeight; delete it.targetSeconds;
      delete it.targetPercent; delete it.loadMode;
      Object.assign(it, editorTargetFromHistory(id, newType));
    } else if (draft && ui.activeSession) {
      const e = draft[idx];
      // Si la sesión viene de una rutina guardada, el ejercicio que se saca
      // necesita quedar marcado como "sacado a propósito" (mismo array que ya
      // usa el botón de basura) — si no, al sincronizar la rutina al finalizar
      // la sesión solo se detecta el agregado del nuevo, nunca la baja del
      // viejo. En sesión libre (routineId null) no hay rutina que sincronizar,
      // no hace falta.
      e.__replacedFrom ||= removedEntry(e); // se pasa a explicitlyRemoved recién al Guardar
      e.exerciseId = id;
      e.target = null;
      e.sets = sessionSetsFromHistory(id, newType, exUnilateral(id));
    }
    ui.replaceExerciseIdx = null;
  }
  ui.picker = null;
  ui.pickerQuery = "";
  render();
}

document.addEventListener("input", (e) => {
  const el = e.target.closest("[data-i]");
  if (!el) return;
  switch (el.dataset.i) {
    case "editor-name":
      if (ui.editingRoutine) ui.editingRoutine.name = el.value;
      break;
    case "cir-name": ui.circuitSheet.draft.name = el.value; break;
    case "cir-rest-rounds": ui.circuitSheet.draft.restBetweenRounds = Math.min(600, Math.max(0, Math.round(num(el.value)))); break;
    case "cir-rest-steps": ui.circuitSheet.draft.restBetweenSteps = Math.min(120, Math.max(0, Math.round(num(el.value)))); break;
    case "iv-work": ui.circuitSheet.iv.work = el.value; break;
    case "iv-rest": ui.circuitSheet.iv.rest = el.value; break;
    case "step-label": { // escribir un nombre libre suelta el ejercicio del catálogo
      const st = ui.circuitSheet.draft.steps[ui.circuitSheet.stepIdx];
      st.label = el.value.slice(0, 60);
      if (st.exerciseId && el.value) st.exerciseId = null;
      break;
    }
    case "step-seconds": ui.circuitSheet.draft.steps[ui.circuitSheet.stepIdx].seconds = Math.min(3600, Math.max(1, Math.round(num(el.value)) || 1)); break;
    case "step-reps": ui.circuitSheet.draft.steps[ui.circuitSheet.stepIdx].reps = Math.min(500, Math.max(1, Math.round(num(el.value)) || 1)); break;
    case "step-weight": ui.circuitSheet.draft.steps[ui.circuitSheet.stepIdx].weight = Math.max(0, num(el.value)); break;
    case "sedit": {
      const st = ui.sessionEdit?.draft.exercises[+el.dataset.ex]?.sets[+el.dataset.set];
      if (st) st[el.dataset.f] = el.dataset.f === "seconds" ? reformatClockInputLive(el) : el.dataset.f === "timeMs" ? reformatSecsInputLive(el) : Math.max(0, num(el.value));
      break;
    }
    case "session-name":
      if (ui.activeSession) ui.activeSession.routineName = el.value;
      break;
    case "editor-sprint": {
      const b = ui.editingRoutine?.exercises[+el.dataset.idx]?.sprints?.[+el.dataset.b];
      if (b) b[el.dataset.field] = Math.max(0, num(el.value));
      break;
    }
    case "editor-target": {
      const it = ui.editingRoutine?.exercises[+el.dataset.idx];
      if (it) it[el.dataset.field] = el.dataset.field === "targetSeconds" ? reformatClockInputLive(el) : Math.max(0, num(el.value));
      // Cálculo de kg en vivo al editar el % (sin render, patrón #live-vol).
      if (it && el.dataset.field === "targetPercent") {
        const span = document.getElementById("pct-calc-" + el.dataset.idx);
        const orm = num(exMap()[it.exerciseId]?.oneRM);
        if (span && orm > 0) span.textContent = `= ${fmtNum(pctKg(orm, it.targetPercent))} kg (1RM ${fmtNum(orm)} kg)`;
      }
      break;
    }
    case "editor-note": {
      const it = ui.editingRoutine?.exercises[+el.dataset.idx];
      if (it) it.note = el.value;
      break;
    }
    case "exm-name": {
      // Sugerencia de músculos: solo al CREAR y mientras no se hayan tocado.
      const m = ui.exerciseModal;
      if (!m || m.id || m.musclesTouched) break;
      m.name = el.value;
      clearTimeout(muscleHintTimer);
      muscleHintTimer = setTimeout(() => {
        if (ui.exerciseModal !== m || m.musclesTouched) return;
        const hint = suggestMuscles(m.name);
        m.muscles = hint || undefined;
        m.musclesSuggested = !!hint;
        const row = document.getElementById("exm-muscles-row");
        if (row) { const hidden = row.hidden; row.outerHTML = muscleRowHTML(m); document.getElementById("exm-muscles-row").hidden = hidden; }
      }, 300);
      break;
    }
    case "group-name":
      // Sincronizado con el estado (y no solo leído al guardar) porque elegir
      // un color dispara render() y reconstruye el input desde ui.groupModal.name.
      if (ui.groupModal) ui.groupModal.name = el.value;
      break;
    case "set": {
      const st = ui.activeSession?.exercises[+el.dataset.ex]?.sets[+el.dataset.set];
      if (!st) break;
      const f = el.dataset.f;
      if (f === "seconds") st.seconds = reformatClockInputLive(el);
      else if (f === "timeMs") st.timeMs = reformatSecsInputLive(el);
      else st[f] = Math.max(0, num(el.value)); // nunca negativos
      // Actualiza el contador de volumen en vivo sin re-dibujar (para no perder el foco).
      const live = document.getElementById("live-vol");
      if (live && ui.activeSession) live.textContent = Math.round(sessionVolume(ui.activeSession, true)).toLocaleString("es-CL");
      persistActiveSession(); // este caso no pasa por render() (no perder el foco), autoguardar aparte
      break;
    }
    case "picker-q": {
      ui.pickerQuery = el.value;
      const list = document.getElementById("picker-list");
      if (list) list.innerHTML = pickerListHTML();
      break;
    }
    case "exercises-q": {
      ui.exercisesQuery = el.value;
      const list = document.getElementById("exercises-list");
      if (list) list.innerHTML = exercisesListHTML();
      break;
    }
    case "featured-rm": {
      // Escribe directo en el catálogo, sin render para no perder el foco.
      const ex = exercises.find((x) => x.id === el.dataset.id);
      if (ex) {
        const v = num(el.value);
        if (v > 0) ex.oneRM = v; else delete ex.oneRM;
        persistExercises();
      }
      break;
    }
    case "ex-rest": {
      // Solo afecta la sesión en curso, no la rutina guardada.
      const ex = ui.activeSession?.exercises[+el.dataset.ex];
      if (ex) ex.restSeconds = Math.max(0, Math.round(num(el.value)));
      persistActiveSession(); // no pasa por render() (no perder el foco), autoguardar aparte
      break;
    }
    case "session-note": {
      const ex = ui.activeSession?.exercises[+el.dataset.ex];
      if (ex) ex.sessionNote = el.value;
      persistActiveSession(); // no pasa por render() (no perder el foco), autoguardar aparte
      break;
    }
    case "history-q": {
      ui.historyQuery = el.value;
      const list = document.getElementById("history-filtered-list");
      if (list) list.innerHTML = historyFilteredListHTML();
      break;
    }
  }
});

document.addEventListener("change", (e) => {
  const el = e.target.closest("[data-c]");
  if (!el) return;
  switch (el.dataset.c) {
    case "set-sound": settings.sound = el.checked; persistSettings(); break;
    case "set-vibrate": settings.vibrate = el.checked; persistSettings(); break;
    case "step-side": ui.circuitSheet.draft.steps[ui.circuitSheet.stepIdx].eachSide = el.checked; break;
    case "cir-save-tpl": ui.circuitSheet.saveTpl = el.checked; break;
    case "editor-week-deload": { const w = ui.editingRoutine.weeks[ui.editingRoutine.week]; if (el.checked) w.deload = true; else delete w.deload; break; }
    case "set-guides": // apagarlas no borra nada: imágenes y pasos vuelven al encenderlas
      settings.exerciseGuides = el.checked; persistSettings();
      if (el.checked) mediaLoadKeys();
      break;
    case "media-file": {
      const file = el.files?.[0];
      el.value = "";
      if (file) addExerciseImage(el.dataset.id, el.dataset.role, file);
      break;
    }
    case "exm-type": {
      // El 1RM y "unilateral" solo aplican a peso/corporal; se ocultan en
      // tipo tiempo (sin re-render).
      const lbl = document.getElementById("exm-onerm-label");
      if (lbl) lbl.style.display = noLoad(el.value) ? "none" : "";
      const uniRow = document.getElementById("exm-uni-row");
      if (uniRow) uniRow.style.display = noLoad(el.value) ? "none" : "";
      const jumpsRow = document.getElementById("exm-jumps-row");
      if (jumpsRow) jumpsRow.style.display = noLoad(el.value) ? "none" : "";
      // Un sprint no pide grupo ni músculos: van en su propia sección (musclesOf).
      for (const rowId of ["exm-group-row", "exm-muscles-field"]) { const row = document.getElementById(rowId); if (row) row.style.display = el.value === "sprint" ? "none" : ""; }
      syncJumpsRow();
      break;
    }
    // "Cuenta como saltos" sigue al valor por defecto del grupo (Pliometría =
    // sí) mientras el usuario no lo haya tocado a mano en este modal.
    case "exm-jumps": el.dataset.touched = "1"; syncJumpsRow(); break;
    case "exm-group": {
      const sw = document.getElementById("exm-jumps");
      if (sw && !sw.dataset.touched && ui.exerciseModal?.countsJumps === undefined) sw.checked = el.value === "Pliometría";
      syncJumpsRow();
      break;
    }
    case "import-file":
      if (el.files && el.files[0]) importJSON(el.files[0]);
      el.value = "";
      break;
  }
});

// Tocar un input de VALOR selecciona su contenido completo (para reemplazarlo
// de un tiro, sin borrar a mano). Nunca en campos de texto libre (nombre de
// rutina/ejercicio, notas) — ahí molestaría. focusin (no focus) porque sí burbujea.
const SELECT_ON_FOCUS = ".vt-set-input, .vt-rest-mini input, #exm-onerm, .vt-max-input";
document.addEventListener("focusin", (e) => {
  if (e.target.matches && e.target.matches(SELECT_ON_FOCUS)) e.target.select();
});

const sessionHasUnsavedProgress = () =>
  !!(ui.activeSession && ui.activeSession.exercises.some((x) => isCircuit(x) ? x.log?.roundsDone > 0 : x.sets.some((st) => st.done)));

// Aviso si intenta cerrar la pestaña con una sesión sin guardar.
let reloadingForUpdate = false; // al aplicar una actualización: no mostrar el diálogo nativo
window.addEventListener("beforeunload", (e) => {
  if (!reloadingForUpdate && sessionHasUnsavedProgress()) {
    e.preventDefault();
    e.returnValue = "";
  }
});

/* ------------------------ Restaurar sesión activa autoguardada ------------------------ */
// Aviso chico y discreto (no bloqueante) de que se recuperó una sesión sola —
// mismo patrón de elemento de DOM aparte que showUpdateToast, se autodestruye solo.
function showRecoveredToast() { showPillToast("Recuperamos tu sesión en curso"); }

// Píldora chica arriba (#recovered-toast) que se va sola a los 3,5 s.
function showPillToast(text) {
  document.getElementById("recovered-toast")?.remove();
  const bar = document.createElement("div");
  bar.id = "recovered-toast";
  bar.setAttribute("role", "status");
  bar.textContent = text;
  document.body.appendChild(bar);
  setTimeout(() => bar.remove(), 3500);
}

/* ------------------------------------ Tutorial ------------------------------------
   Se aprende haciendo: una sesión de práctica de verdad (practice: true) con
   una rutina que vive solo en memoria, y una guía que ilumina un elemento real
   y pide tocarlo. La práctica nunca se guarda (ni sesión, ni rutina, ni
   active-session). Se ofrece sola en una instalación nueva y desde Ajustes. */

// Textos y objetivos de los 8 pasos. `sel`: el elemento que se ilumina (se
// busca de nuevo en cada render); `rect`: recorte opcional del hueco; `done`:
// condición que pasa al siguiente paso; `next`: paso que solo explica (botón
// "Siguiente"); `plain`: sin hueco ni oscurecer, burbuja centrada.
const TUTORIAL_STEPS = [
  { text: "Esta es tu rutina. Toca el botón <b>▶</b> para empezar el entrenamiento.",
    sel: '[data-a="routine-start"][data-id="tut-practice"]', done: () => !!ui.activeSession?.practice },
  { text: "Cada fila es una serie. El peso y las repeticiones ya vienen puestos. Si quieres cambiarlos, toca el número.",
    sel: '.vt-swipe-wrap[data-ex="0"][data-set="0"] .vt-set-row', next: true, focus: false,
    // la fila sin el check: ese se toca en el paso siguiente
    rect: (el) => {
      const r = el.getBoundingClientRect(), c = el.querySelector('[data-a="set-check"]')?.getBoundingClientRect();
      return { left: r.left, top: r.top, right: c ? c.left - 10 : r.right, bottom: r.bottom };
    } },
  { text: "Cuando termines la serie, toca el <b>cuadrado</b> para marcarla.",
    sel: '.vt-swipe-wrap[data-ex="0"][data-set="0"] [data-a="set-check"]', done: () => !!ui.activeSession?.exercises[0]?.sets[0]?.done },
  { text: "Empezó el descanso. Puedes sumar o restar 15 segundos, o cerrarlo con la ✕.",
    sel: "#restbar:not(.is-hidden)", next: true, focus: false },
  { text: "<b>Última vez</b> muestra lo que hiciste la sesión anterior. Como es tu primera vez, todavía está vacío.",
    sel: '[data-ex-block="0"] [data-a="last-open"]', next: true },
  { text: "Cuando termines un ejercicio, se cierra solo. También puedes cerrarlo o abrirlo con esta <b>flecha</b>.",
    sel: '[data-ex-block="0"] [data-a="ex-toggle-collapse"]',
    enter: (t) => { t.base = ui.collapsedExercises.has(0); }, done: (t) => ui.collapsedExercises.has(0) !== t.base },
  { text: "Cuando termines todo, toca <b>Finalizar sesión</b>. Las series sin marcar no se cuentan.",
    sel: '[data-a="session-finish"]', done: () => !!ui.sessionSummary,
    enter: () => stopRest() }, // la barra de descanso tapa el botón: si sigue corriendo, se corta
  { text: "Este es tu resumen. Tus sesiones reales quedan guardadas en <b>Progreso → Historial</b>. ¡Listo, ya sabes lo básico!",
    sel: null, plain: true, finish: true },
];

const PRACTICE_ID = "tut-practice";
const PRACTICE_ROUTINE = {
  id: PRACTICE_ID, name: "Rutina de práctica", folderId: null,
  exercises: [
    { exerciseId: "ex_sentadilla_trasera", targetSets: 2, targetReps: 10, targetWeight: 20, restSeconds: 30 },
    { exerciseId: "ex_plancha", targetSets: 2, targetSeconds: 30, targetWeight: 0, restSeconds: 30 },
  ],
};

let tutorial = null; // null | {step, base} mientras corre el tutorial

function tutorialOfferHTML() {
  return `
    <div class="vt-modal-backdrop is-center" data-a="tutorial-later">
      <div class="vt-modal" data-stop="1" role="dialog" aria-label="Tutorial">
        <div class="vt-modal-form">
          <p class="vt-tut-offer">¿Te muestro cómo se usa?</p>
          <p class="vt-muted" style="margin:0">Son 2 minutos.</p>
        </div>
        <div class="vt-modal-actions">
          <button class="vt-btn-ghost" data-a="tutorial-later">Ahora no</button>
          <button class="vt-btn-primary" data-a="tutorial-start">Empezar</button>
        </div>
      </div>
    </div>`;
}

function startTutorial() {
  if (ui.activeSession) { askAlert("Termina o descarta tu sesión antes de ver el tutorial"); return; }
  ui.tab = "rutinas";
  ui.progressDetail = null; ui.sessionDetail = null; ui.creditsSheet = false;
  tutorial = { step: -1 };
  render();
  window.scrollTo(0, 0);
  tutorialGo(0);
}

// Descarta la práctica (sesión, descanso, resumen) y vuelve a Rutinas.
function endTutorial() {
  if (ui.activeSession?.practice) {
    runningTimer = null;
    ui.activeSession = null;
    persistActiveSession();
  }
  stopRest();
  ui.sessionSummary = null;
  ui.popover = null;
  ui.exerciseEditMode = false; ui.exerciseEditDraft = null; ui.selectedExercises.clear();
  ui.collapsedExercises.clear(); ui.openExNotes.clear();
  settings.tutorialDone = true;
  persistSettings();
  tutorial = null;
  document.getElementById("tutorial-layer")?.remove();
  ui.tab = "rutinas";
  render();
  window.scrollTo(0, 0);
}

function exitTutorial() {
  askConfirm("¿Salir del tutorial?", endTutorial, { label: "Salir", cancelLabel: "Seguir" });
}

function tutorialGo(step) {
  tutorial.step = step;
  const st = TUTORIAL_STEPS[step];
  st.enter?.(tutorial);
  const el = st.sel && document.querySelector(st.sel);
  el?.scrollIntoView({ block: "center" });
  const layer = tutorialLayer();
  layer.querySelector(".vt-tut-text").innerHTML = st.text;
  layer.querySelector(".vt-tut-count").textContent = `Paso ${step + 1} de ${TUTORIAL_STEPS.length}`;
  const next = layer.querySelector(".vt-tut-next");
  next.hidden = !(st.next || st.finish);
  next.textContent = st.finish ? "Terminar" : "Siguiente";
  // El hueco viaja al objetivo nuevo (250 ms) y la burbuja aparece (150 ms).
  const bubble = layer.querySelector(".vt-tut-bubble");
  layer.classList.add("is-moving");
  clearTimeout(tutorialGo.t);
  tutorialGo.t = setTimeout(() => layer.classList.remove("is-moving"), 260);
  bubble.classList.add("is-entering");
  tutorialLayout();
  void bubble.offsetWidth;
  bubble.classList.remove("is-entering");
  if (el && st.focus !== false && el.matches("button")) el.focus({ preventScroll: true });
  else bubble.focus({ preventScroll: true });
}

function tutorialLayer() {
  let layer = document.getElementById("tutorial-layer");
  if (layer) return layer;
  layer = document.createElement("div");
  layer.id = "tutorial-layer";
  layer.innerHTML = `
    <div class="vt-tut-block"></div><div class="vt-tut-block"></div><div class="vt-tut-block"></div><div class="vt-tut-block"></div>
    <div class="vt-tut-hole"></div>
    <div class="vt-tut-bubble" role="dialog" aria-live="polite" aria-label="Tutorial" tabindex="-1">
      <span class="vt-tut-arrow"></span>
      <p class="vt-tut-text"></p>
      <div class="vt-tut-foot">
        <span class="vt-tut-count"></span>
        <button type="button" class="vt-tut-exit" data-tut="exit">Salir</button>
        <button type="button" class="vt-tut-next" data-tut="next"></button>
      </div>
    </div>`;
  // Fuera del hueco nada responde, salvo los botones de la burbuja.
  const swallow = (e) => { if (!e.target.closest(".vt-tut-bubble")) { e.preventDefault(); e.stopPropagation(); } };
  ["pointerdown", "touchstart", "mousedown"].forEach((t) => layer.addEventListener(t, swallow, { passive: false }));
  layer.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tut]");
    e.stopPropagation();
    if (!b || !tutorial) return;
    if (b.dataset.tut === "exit") exitTutorial();
    else if (TUTORIAL_STEPS[tutorial.step].finish) endTutorial();
    else tutorialGo(tutorial.step + 1);
  });
  document.body.appendChild(layer);
  return layer;
}

// Después de cada render(), al scrollear y al cambiar el tamaño: pasa de paso
// si ya se hizo la acción y recoloca el hueco y la burbuja.
function tutorialSync() {
  if (!tutorial || tutorial.step < 0) return;
  const st = TUTORIAL_STEPS[tutorial.step];
  if (st.done?.(tutorial)) tutorialGo(tutorial.step + 1);
  else tutorialLayout();
  // Las animaciones de altura (colapsar un ejercicio, 320 ms) mueven lo de
  // abajo sin scroll ni render: se recoloca otra vez cuando terminan.
  clearTimeout(tutorialSync.t);
  tutorialSync.t = setTimeout(tutorialLayout, 360);
}

function tutorialLayout() {
  const layer = document.getElementById("tutorial-layer");
  if (!tutorial || !layer) return;
  const st = TUTORIAL_STEPS[tutorial.step];
  // Un diálogo encima (confirmaciones, "Última vez", el menú de serie) se usa
  // normal: la guía se esconde mientras está abierto. El resumen del paso 8
  // es la excepción: la burbuja va encima.
  const top = topDialog();
  layer.classList.toggle("is-hidden", !!top && !(st.plain && top.matches(".vt-summary-overlay")));
  const vw = window.innerWidth, vh = window.innerHeight, M = 8;
  const el = st.sel && document.querySelector(st.sel);
  const r = el ? (st.rect ? st.rect(el) : el.getBoundingClientRect()) : null;
  const hole = r ? { l: r.left - M, t: r.top - M, r: r.right + M, b: r.bottom + M } : { l: vw / 2, t: vh / 2, r: vw / 2, b: vh / 2 };
  const h = layer.querySelector(".vt-tut-hole");
  h.classList.toggle("is-plain", !!st.plain);
  Object.assign(h.style, { left: `${hole.l}px`, top: `${hole.t}px`, width: `${hole.r - hole.l}px`, height: `${hole.b - hole.t}px` });
  // Bloqueadores: los cuatro lados alrededor del hueco (sin hueco, toda la pantalla).
  const box = (b, l, t, w, hh) => Object.assign(b.style, { left: `${l}px`, top: `${t}px`, width: `${Math.max(0, w)}px`, height: `${Math.max(0, hh)}px` });
  const [bt, bb, bl, br] = layer.querySelectorAll(".vt-tut-block");
  if (r) {
    box(bt, 0, 0, vw, hole.t);
    box(bb, 0, hole.b, vw, vh - hole.b);
    box(bl, 0, hole.t, hole.l, hole.b - hole.t);
    box(br, hole.r, hole.t, vw - hole.r, hole.b - hole.t);
  } else {
    box(bt, 0, 0, vw, vh); box(bb, 0, 0, 0, 0); box(bl, 0, 0, 0, 0); box(br, 0, 0, 0, 0);
  }
  // Burbuja: abajo del hueco si cabe, si no arriba; sin objetivo, centrada.
  const bubble = layer.querySelector(".vt-tut-bubble"), arrow = layer.querySelector(".vt-tut-arrow");
  const bw = bubble.offsetWidth, bh = bubble.offsetHeight, GAP = 12, EDGE = 16;
  let top2, left;
  arrow.className = "vt-tut-arrow";
  if (!r) {
    top2 = (vh - bh) / 2; left = (vw - bw) / 2;
  } else {
    const below = vh - hole.b - EDGE >= bh + GAP || vh - hole.b > hole.t;
    top2 = below ? hole.b + GAP : hole.t - GAP - bh;
    top2 = Math.min(Math.max(top2, EDGE), vh - EDGE - bh);
    const cx = (hole.l + hole.r) / 2;
    left = Math.min(Math.max(cx - bw / 2, EDGE), vw - EDGE - bw);
    arrow.classList.add(below ? "is-up" : "is-down");
    arrow.style.left = `${Math.min(Math.max(cx - left - 10, 12), bw - 32)}px`;
  }
  Object.assign(bubble.style, { top: `${top2}px`, left: `${left}px` });
}

window.addEventListener("scroll", () => { if (tutorial) tutorialLayout(); }, { passive: true });
window.addEventListener("resize", () => { if (tutorial) tutorialLayout(); });
/* ------------------------------ Botón Atrás del teléfono ------------------------------
   Atrás (Android, o el gesto del borde) hace lo mismo que la flecha o la ✕ de
   lo que se está viendo; recién en Entrenar, sin nada abierto, sale de la app.
   Mientras hay algo que cerrar existe UNA entrada extra en el historial del
   navegador (backGuard), que se repone después de cada paso. */
let backGuard = false, backIgnore = false;
try { backGuard = !!history.state?.vbBack; } catch { /* sin historial */ }
function backTarget() {
  const click = (sel) => { const b = document.querySelector(sel); return b ? () => b.click() : null; };
  const top = topDialog();
  if (top) {
    if (top.matches(".vt-summary-overlay")) return click('[data-a="summary-close"]');
    if (top.matches(".vt-player")) return click(ui.activeSession?.player?.done ? '[data-a="player-close"]' : '[data-a="player-exit"]');
    return top.matches("[data-a]") ? () => top.click() : () => {};
  }
  if (tutorial) return exitTutorial;
  if (ui.exerciseEditMode) return click('[data-a="exercise-editmode-cancel"]');
  const arrow = ["editor-cancel", "session-detail-close", "prog-detail-close", "groups-close"].map((x) => `main [data-a="${x}"]`).join(",");
  if (document.querySelector(arrow)) return click(arrow);
  if (ui.tab === "rutinas" && ui.activeSession && !ui.sessionMinimized) return click('[data-a="session-minimize"]');
  return ui.tab !== "rutinas" ? () => goToTab("rutinas") : null;
}
function syncBackGuard() {
  if (backIgnore) return; // hay un "atrás" nuestro en camino: se revisa al llegar
  try {
    const want = !!backTarget();
    if (want && !backGuard) { history.pushState({ vbBack: 1 }, ""); backGuard = true; }
    else if (!want && backGuard) { backGuard = false; backIgnore = true; history.back(); }
  } catch { /* navegador sin historial: Atrás funciona como siempre */ }
}
window.addEventListener("popstate", () => {
  if (backIgnore) { backIgnore = false; syncBackGuard(); return; }
  if (!backGuard) return;
  backGuard = false;
  backTarget()?.();
  setTimeout(syncBackGuard, 0);
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && tutorial && !topDialog()) { e.preventDefault(); exitTutorial(); }
});

// Posición del scroll de la sesión en vivo: se guarda en active-session 400 ms
// después de dejar de scrollear, solo con la sesión a la vista (no minimizada,
// sin Organizar ni el resumen encima).
let restoreScrollY = 0;
const TIMER_RESUME_MS = 5 * 60 * 1000;
let timerStoppedAt = null; // segundos en que quedó un cronómetro al recuperar la sesión mucho después
let scrollSaveTimer = null;
window.addEventListener("scroll", () => {
  clearTimeout(scrollSaveTimer);
  scrollSaveTimer = setTimeout(() => {
    if (!ui.activeSession || ui.sessionMinimized || ui.tab !== "rutinas" || ui.exerciseEditMode || ui.sessionSummary) return;
    ui.activeSession.scrollY = Math.round(window.scrollY);
    persistActiveSession();
  }, 400);
}, { passive: true });

// Antes del primer render(): si había una sesión autoguardada (persistActiveSession,
// ver Storage), se restaura tal cual quedó — series marcadas, valores editados,
// ejercicios agregados, todo. Cubre el caso de cerrar la pestaña sin terminar
// ni descartar la sesión.
{
  const savedActiveSession = load("active-session", null);
  if (savedActiveSession && savedActiveSession.id && Array.isArray(savedActiveSession.exercises)) {
    ui.activeSession = savedActiveSession;
    ui.sessionMinimized = false;
    ui.tab = "rutinas"; // la lleva directo a la sesión en curso, no a donde estuviera antes
    // Colapsados como quedaron (sin animar: ui.anim sigue en null) y, después
    // del primer render, el scroll donde estaba.
    ui.collapsedExercises = new Set((savedActiveSession.collapsedIdx || [])
      .filter((i) => Number.isInteger(i) && i < savedActiveSession.exercises.length));
    restoreScrollY = savedActiveSession.scrollY || 0;
    const pl = savedActiveSession.player;
    if (pl && !pl.done) {
      const c = savedActiveSession.exercises[pl.idx];
      const step = isCircuit(c) ? circuitSequence(c)[pl.pos] : null;
      if (!step) delete savedActiveSession.player;
      else {
        // Cierra el tramo que corría hasta el último guardado (lo que pasó con la app cerrada no cuenta).
        if (pl.runSince) { pl.runMs = num(pl.runMs) + Math.max(0, num(pl.savedAt || pl.runSince) - pl.runSince); pl.runSince = null; }
        // Un paso de repeticiones ya espera "Listo": solo los de tiempo vuelven en pausa.
        if (!pl.paused && step.mode === "time") { pl.paused = true; pl.pausedLeft = Math.max(1000, num(pl.leftSnapshot) || step.seconds * 1000); }
        else if (!pl.paused) pl.runSince = Date.now();
      }
    }
    if (savedActiveSession.runningTimerInfo) {
      const info = savedActiveSession.runningTimerInfo;
      const st = savedActiveSession.exercises[info.exIdx]?.sets?.[info.setIdx];
      const lastSeen = num(info.savedAt) || num(info.startedAt);
      // Cerrada menos de 5 minutos: sigue contando como si nada. Más que eso,
      // nadie estuvo haciendo la serie: queda en lo último que se guardó (si no,
      // una plancha terminaba en horas y con un récord falso).
      if (st && Date.now() - lastSeen <= TIMER_RESUME_MS) runningTimer = { exIdx: info.exIdx, setIdx: info.setIdx, startedAt: num(info.startedAt) || Date.now(), baseValue: 0 };
      else if (st) { st.seconds = Math.max(0, Math.round((lastSeen - num(info.startedAt)) / 1000)); timerStoppedAt = st.seconds; }
    }
    // Descanso que seguía corriendo: se rearma si todavía no venció.
    const ri = savedActiveSession.restInfo;
    if (ri && num(ri.ends) > Date.now()) { rest = { ends: num(ri.ends), total: num(ri.total) || 1, timer: setInterval(tickRest, 250) }; }
    if (timerStoppedAt === null) showRecoveredToast();
    else showPillToast(`El cronómetro se detuvo en ${fmtClockInput(timerStoppedAt)}`);
  }
}

// Instalación nueva (sin sesiones ni rutinas y sin haber visto u omitido el
// tutorial): se ofrece una vez.
if (settings.tutorialDone === undefined && !sessions.length && !routines.length && !ui.activeSession) ui.tutorialOffer = true;

render();
appReady = true;
window.introAppReady?.(); // la animación de inicio parte recién ahora, con la app lista atrás
notifySaveFailure(); // por si save() ya falló durante la carga
if (settings.exerciseGuides) mediaLoadKeys(); // apagadas: IndexedDB ni se abre
cleanOrphanFolders();
if (restoreScrollY) requestAnimationFrame(() => window.scrollTo(0, restoreScrollY));

// Pide al navegador que no borre los datos de la app por falta de espacio
// (sin esto, localStorage es "best effort" y el sistema puede limpiarlo). El
// resultado se muestra en Ajustes ("Almacenamiento protegido: sí / no").
(async () => {
  try {
    if (navigator.storage?.persist) storagePersisted = await navigator.storage.persist();
    else if (navigator.storage?.persisted) storagePersisted = await navigator.storage.persisted();
  } catch { /* API no disponible: queda en "no" */ }
  if (ui.tab === "ajustes") render();
})();

/* ------------------------- Service worker y actualizaciones ------------------------- */
// Permite abrir la app sin conexión (los datos ya viven en localStorage).
// Si falla (p. ej. abriendo el archivo directo con file://), la app sigue normal.

// Estado del aviso de actualización: fuera de `ui` a propósito — el banner
// es un elemento de DOM aparte, agregado/quitado directo, para no forzar un
// render() de toda la app ni interferir con el estado de `ui`.
let updateAvailable = false;
let swRegistration = null;

function showUpdateToast() {
  if (updateAvailable) return; // ya se está mostrando, no duplicar
  updateAvailable = true;
  const bar = document.createElement("div");
  bar.id = "update-toast";
  bar.setAttribute("role", "status");
  bar.innerHTML = `<span>Hay una versión nueva</span><button type="button">Recargar</button>`;
  bar.querySelector("button").addEventListener("click", applyUpdate);
  document.body.appendChild(bar);
}

function applyUpdate() {
  const reload = () => {
    reloadingForUpdate = true;
    const waiting = swRegistration?.waiting;
    if (!waiting) { location.reload(); return; }
    navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true });
    waiting.postMessage("SKIP_WAITING");
  };
  // La sesión en curso se autoguarda y se recupera al volver: no hace falta preguntar.
  if (ui.activeSession) showPillToast("La sesión en curso se recupera al volver");
  reload();
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") { syncFromStorage(); swRegistration?.update().catch(() => {}); }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").then((reg) => {
      swRegistration = reg;
      // Por si se cerró la app antes de aplicar una actualización anterior.
      if (reg.waiting) showUpdateToast();
      reg.addEventListener("updatefound", () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener("statechange", () => {
          // "installed" + ya hay un controller = actualización real, no la
          // primera instalación (ahí todavía no hay controller).
          if (installing.state === "installed" && navigator.serviceWorker.controller) {
            showUpdateToast();
          }
        });
      });
    }).catch((err) => console.warn("SW no registrado:", err));
  });
}
