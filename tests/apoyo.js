/* Apoyo de las pruebas. Abre la app REAL en un marco, con memoria y reloj
   propios: nunca lee ni escribe los datos guardados de quien la abre. */
"use strict";

const PRUEBAS = [];
const prueba = (nombre, fn) => PRUEBAS.push({ nombre, fn });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

function igual(real, esperado, que = "") {
  const a = JSON.stringify(real), b = JSON.stringify(esperado);
  if (a === b) return;
  let i = 0; while (a?.[i] === b?.[i]) i++; // en textos largos, solo la parte que cambia
  const corte = (t) => String(t).length > 160 ? `…${String(t).slice(Math.max(0, i - 60), i + 80)}…` : t;
  throw new Error(`${que ? que + ": " : ""}esperaba ${corte(b)} y salió ${corte(a)}`);
}
function cierto(v, que) { if (!v) throw new Error(que); }

const EJERCICIOS = [
  { id: "sq", name: "Sentadilla", group: "Piernas", type: "weight", muscles: { primary: ["cuadriceps"], secondary: [] } },
  { id: "pr", name: "Press banca", group: "Empuje", type: "weight", oneRM: 100 },
  { id: "re", name: "Remo", group: "Tracción", type: "weight" },
  { id: "mi", name: "Press militar", group: "Hombro", type: "weight" },
  { id: "pl", name: "Plancha", group: "Core", type: "time", muscles: { primary: ["abdominales"], secondary: [] } },
  { id: "cm", name: "CMJ", group: "Pliometría", type: "bodyweight" },
  { id: "bu", name: "Búlgara", group: "Piernas", type: "weight", unilateral: true },
];
const item = (exerciseId, mas = {}) => ({ exerciseId, targetSets: 2, targetReps: 5, targetWeight: 50, restSeconds: 0, note: "", ...mas });
const circuito = (mas = {}) => ({ kind: "circuit", id: "cir1", name: "Core", rounds: 2, restBetweenRounds: 0, restBetweenSteps: 0, steps: [
  { id: "s1", exerciseId: "pl", label: "", mode: "time", seconds: 20, reps: null, eachSide: false, weight: 0 },
  { id: "s2", exerciseId: null, label: "Toques", mode: "reps", seconds: null, reps: 5, eachSide: false, weight: 0 }], ...mas });
const rutina = (exercises, mas = {}) => ({ id: "rt1", name: "Rutina", folderId: null, exercises, ...mas });
const sesion = (id, dias, exercises, mas = {}) => ({ id, routineId: null, routineName: `Sesión ${id}`, durationSec: 3000, exercises,
  date: new Date(Date.now() - dias * 86400000).toISOString(), ...mas });
const serie = (weight, reps, mas = {}) => ({ weight, reps, done: true, ...mas });

let htmlApp = null;
// `inicio`: con la animación de inicio, que en las demás pruebas no se carga.
async function abrir(datos = {}, { adelanto = 0, inicio = false } = {}) {
  htmlApp ??= await (await fetch("../index.html", { cache: "no-store" })).text();
  const memoria = datos instanceof Map ? datos : new Map(Object.entries({ "custom-exercises": EJERCICIOS, settings: { tutorialDone: true, sound: false, vibrate: false }, ...datos })
    .map(([k, v]) => [k, JSON.stringify(v)]));
  const marco = document.createElement("iframe");
  const antes = `<base href="../"><script>(() => {
    const m = parent.__memoria, RealDate = Date; let d = ${adelanto};
    Object.defineProperty(window, "localStorage", { value: { getItem: (k) => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, clear: () => m.clear() } });
    window.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(RealDate.now() + d); } static now() { return RealDate.now() + d; } };
    window.__adelantar = (ms) => { d += ms; }; window.__adelanto = () => d;
    window.__errores = [];
    addEventListener("error", (e) => window.__errores.push(e.message));
    addEventListener("unhandledrejection", (e) => window.__errores.push(String(e.reason?.message || e.reason)));
    if (navigator.serviceWorker) navigator.serviceWorker.register = () => new Promise(() => {});
  })()<\/script>`;
  window.__memoria = memoria;
  marco.srcdoc = (inicio ? htmlApp : htmlApp.replace(/<script src="inicio\.js"[^>]*><\/script>/, "")).replace("<head>", `<head>${antes}`);
  document.getElementById("marcos").append(marco);
  await new Promise((r) => { marco.onload = r; });
  const w = marco.contentWindow, $ = (s) => w.document.querySelector(s);
  const app = {
    w, memoria,
    leer: (codigo) => w.eval(codigo),
    guardado: (k) => JSON.parse(memoria.get(k) ?? "null"),
    hay: (s) => !!$(s),
    texto: () => w.document.body.innerText,
    async tocar(accion, extra = "") {
      const el = $(`[data-a="${accion}"]${extra}`);
      cierto(el, `no está el botón ${accion}${extra}`);
      el.click();
      await espera(30);
    },
    async tocarSi(accion) { if ($(`[data-a="${accion}"]`)) await app.tocar(accion); },
    async escribir(s, v) { const el = $(s); cierto(el, `no está el campo ${s}`); el.value = v; el.dispatchEvent(new w.Event("input", { bubbles: true })); await espera(10); },
    async adelantar(ms) { w.__adelantar(ms); await espera(300); },
    // Cierra la app y la abre de nuevo con lo que quedó guardado, `ms` después.
    async reabrir(ms = 0) { const d = w.__adelanto() + ms; marco.remove(); return abrir(memoria, { adelanto: d }); },
    async terminar() { await app.tocar("session-finish"); await app.tocarSi("confirm-yes"); },
    async eliminarDelCatalogo(id) {
      await app.tocar("tab", '[data-tab="ejercicios"]');
      app.leer("settings.openExerciseGroups = [...groupNames(), SPRINT_KEY]; render()");
      await app.tocar("prog-detail-open", `[data-id="${id}"]`); await app.tocar("sheet-open", '[data-kind="exercise"]');
      await app.tocar("ex-del"); await app.tocar("confirm-yes");
    },
    async importar(datos) { w.__archivo = JSON.stringify(datos); app.leer("processImportedData(JSON.parse(window.__archivo))"); await espera(60); await app.tocarSi("confirm-yes"); await espera(60); },
    // "Sentadilla | A1 Press banca | A2 Remo"
    superseries: (lista) => app.leer(`(() => { const l = ${lista}, g = computeSupersetLabels(l); return l.map((x, i) => (g[i] ? g[i].letter + g[i].pos + " " : "") + itemName(x)).join(" | "); })()`),
    cerrar() { const e = w.__errores; marco.remove(); if (e.length) throw new Error(`error en la app: ${e[0]}`); },
  };
  return app;
}

async function correrTodo() {
  const q = new URLSearchParams(location.search), lista = document.getElementById("lista");
  const antes = JSON.stringify({ ...localStorage });
  let ok = 0, falla = 0;
  const anotar = (nombre, error) => {
    const li = document.createElement("li");
    li.className = error ? "falla" : "ok";
    li.textContent = `${error ? "FALLA" : "OK"}  ${nombre}`;
    if (error) { const p = document.createElement("pre"); p.textContent = error; li.append(p); falla++; } else ok++;
    lista.append(li);
  };
  for (const { nombre, fn } of PRUEBAS.filter((p) => !q.get("solo") || p.nombre.includes(q.get("solo")))) {
    let error = null;
    try { await fn(); } catch (e) { error = e.message; }
    document.getElementById("marcos").replaceChildren();
    anotar(nombre, error);
  }
  if (q.get("robot")) for (const { nombre, detalle } of await robot(+q.get("robot") || 200, +q.get("semilla") || 1)) anotar(`robot: ${nombre}`, detalle);
  anotar("las pruebas no tocaron los datos reales", antes === JSON.stringify({ ...localStorage }) ? null : "cambió el localStorage");
  document.getElementById("total").textContent = `TERMINADO: ${ok} bien, ${falla} con falla`;
}
