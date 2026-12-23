/* Robot: toca la app al azar y, después de cada toque, revisa reglas que nunca
   deben romperse (nada de textos rotos, series negativas, superseries sueltas,
   memoria distinta de lo guardado, pantallas sin salida…). Con la misma
   semilla repite los mismos toques. tocarAlAzar corre DENTRO de la app. */
"use strict";

async function tocarAlAzar({ steps, seed }) {
  let r = seed * 2654435761 >>> 0; const R = () => (r = (r * 1664525 + 1013904223) >>> 0) / 4294967296; const pick = a => a[Math.floor(R() * a.length)];
  const log = window.__log ||= [], bad = []; const cnt = {}; const add = (k, d) => (cnt[k] = (cnt[k] || 0) + 1) < 3 && bad.push({ k, d: String(d).slice(0, 220), log: log.slice(-9) });
  const VAL = ['', '0', '-5', '8', '12', '52.5', '9999', '1e3', '0:45', '1:30', 'Ñandú "x" <b>', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 'Core', '  '];
  const skip = new Set(['summary-share', 'pr-share', 'routine-share', 'folder-share-go', 'share-media', 'export-go', 'tutorial-start']);
  const J = JSON.stringify, mem = k => localStorage.getItem(k);
  const check = () => {
    for (const e of window.__errores.splice(0)) add('error: ' + e, e);
    const t = document.body.innerText; const m = t.match(/.{0,40}(undefined|NaN|\[object|Infinity|\bnull\b).{0,30}/); if (m) add('texto roto', m[0]);
    if (/\(eliminado\)|\(ejercicio eliminado\)/.test(t)) add('texto (eliminado)', t.match(/.{0,30}\((ejercicio )?eliminado\).{0,20}/)?.[0]);
    if (document.documentElement.scrollWidth > innerWidth + 1) add('se sale de ancho', document.documentElement.scrollWidth);
    const lists = [['sesión', ui.activeSession?.exercises], ['borrador', ui.exerciseEditDraft], ['editor', ui.editingRoutine?.exercises], ...[...routines, ...(ui.editingRoutine ? [ui.editingRoutine] : [])].flatMap(x => routineLists(x).map(l => ['rutina', l])), ...sessions.map(x => ['historial', x.exercises])];
    for (const [n, l] of lists) { if (!l) continue; l.forEach((x, i) => { if (x.linkPrev && (i === 0 || isCircuit(l[i - 1]) || isCircuit(x))) add('superserie sin compañero en ' + n, i);
      if (isCircuit(x) && x.log && x.log.roundsDone > x.rounds) add('vueltas de más ' + n, J(x.log)); if (isCircuit(x) && !x.steps.length) add('circuito sin pasos en ' + n, '');
      if ((n === 'rutina' || n === 'editor') && !isCircuit(x) && !exMap()[x.exerciseId]) add('ejercicio inexistente en ' + n, x.exerciseId);
      (x.sets || []).forEach(s => { for (const k of ['weight', 'reps', 'repsL', 'repsR', 'seconds', 'distance', 'timeMs']) if (s[k] !== undefined && s[k] !== '' && (num(s[k]) < 0)) add('valor negativo guardado (' + k + ') en ' + n, J(s)); if (n === 'historial' && !s.done) add('serie sin hacer en historial', J(s)); }); }); }
    const as = ui.activeSession; if (as) { const n = as.exercises.length; for (const i of ui.collapsedExercises) if (i >= n) add('colapsado fuera de rango', i); if (runningTimer) { const e = as.exercises[runningTimer.exIdx]; if (!e || isCircuit(e) || !e.sets[runningTimer.setIdx]) add('cronómetro sobre nada', J(runningTimer)); else if (exType(e.exerciseId) !== 'time') add('cronómetro sobre ejercicio que no es de tiempo', e.exerciseId); } if (as.player && !isCircuit(as.exercises[as.player.idx])) add('reproductor sobre nada', as.player.idx); }
    const P = [['routines', routines], ['sessions', sessions], ['custom-exercises', exercises], ['circuits', circuits], ['routine-folders', routineFolders], ['exercise-groups', exerciseGroups]];
    for (const [k, v] of P) if (mem(k) !== null && mem(k) !== J(v)) add('memoria ≠ guardado: ' + k, '');
    for (const x of [...routines, ui.editingRoutine]) if (x?.weeks && !(x.week >= 0 && x.week < x.weeks.length && x.weeks.every((w, i) => (w.exercises === null) === (i === x.week)))) add('semanas descuadradas', J([x.week, x.weeks.map(w => w.exercises && w.exercises.length)]));
    const ids = sessions.map(s => s.id); if (new Set(ids).size !== ids.length) add('sesión duplicada', ''); const rid = routines.map(s => s.id); if (new Set(rid).size !== rid.length) add('rutina duplicada', '');
    for (const s of sessions) { if (!s.exercises.length) add('sesión vacía en historial', s.id); for (const k of ['player', 'collapsedIdx', 'restInfo', 'runningTimerInfo']) if (k in s) add('basura en historial ' + k, ''); if (!(s.durationSec >= 0) || s.durationSec > 86400) add('duración rara', s.durationSec); }
    const d = [...document.querySelectorAll('#app .vt-modal-backdrop, #app .vt-player, #app .vt-summary-overlay, #app .vt-popover-backdrop')].filter(e => !e.closest('[inert]')); if (d.length > 1) add('dos diálogos activos', d.map(x => x.className).join());
    if (d.length === 1) { const q = d[0].getBoundingClientRect(), e = document.elementFromPoint(195, 420); if (e && !d[0].contains(e) && !e.closest('.vt-ghost, #undo-toast, [class*=toast], #tutorial-layer')) add('diálogo tapado', d[0].className + ' por ' + e.className); }
  };
  for (let i = 0; i < steps; i++) {
    const vis = e => { const b = e.getBoundingClientRect(); if (!b.width || e.disabled || e.closest('[inert]')) return false; return true; };
    const cand = [...document.querySelectorAll('[data-a]')].filter(e => vis(e) && !skip.has(e.dataset.a)); const inp = [...document.querySelectorAll('input,textarea,select')].filter(e => vis(e) && e.type !== 'file');
    if (!cand.length && !inp.length) { add('pantalla sin salida', document.body.innerText.slice(0, 80)); break; }
    if (inp.length && R() < .3) { const e = pick(inp); if (e.type === 'checkbox') { log.push('✓' + (e.dataset.c || e.id)); e.click(); } else if (e.tagName === 'SELECT') { e.value = pick([...e.options]).value; e.dispatchEvent(new Event('change', { bubbles: true })); log.push('sel ' + (e.id || e.dataset.c)); } else { const v = pick(VAL); e.focus(); e.value = v; log.push(`escribir ${e.dataset.i || e.id}=${v.slice(0, 12)}`); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); e.blur(); } }
    else if (R() < .03) { log.push('Escape'); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); }
    else { const by = {}; cand.forEach(e => (by[e.dataset.a] ||= []).push(e)); let ks = Object.keys(by); const go = ks.filter(k => /set-check|finish|confirm-yes|player|cir-|circuit|organize|editmode|picker|save|timer/.test(k)); const k = go.length && R() < .5 ? pick(go) : pick(ks); const e = pick(by[k]); log.push(k + (e.dataset.id ? '#' + e.dataset.id.slice(0, 10) : '') + (e.dataset.idx ? '@' + e.dataset.idx : '')); const C = e => e.click ? e.click() : e.dispatchEvent(new MouseEvent('click', { bubbles: true })); C(e); if (R() < .06) { const e2 = document.querySelector(`[data-a="${k}"]`); if (e2) { log.push('doble ' + k); C(e2); } } }
    await new Promise(f => setTimeout(f, R() < .08 ? 420 : 4)); check();
  }
  return { bad, state: JSON.stringify([ui.activeSession && ui.activeSession.exercises, sessions.length, routines.length]) };
}

async function robot(pasos, semilla) {
  const hallazgos = new Map();
  for (let k = 0; k < 4; k++) { // cuatro partidas; entre una y otra se cierra y se abre la app
    let a = await abrir({ "custom-exercises": CON_SPRINT, circuits: k % 2 ? [circuito({ id: "t1" })] : [], "routine-folders": [{ id: "f1", name: "Mes" }],
      routines: [rutina([item("sq", { restSeconds: 3 }), item("pr"), item("re", { linkPrev: true }), circuito(), { exerciseId: "pl", targetSets: 2, targetSeconds: 30, restSeconds: 0 }, item("bu")], { folderId: "f1" }), rutina([item("cm"), item("mi"), itemSprint([{ sets: 2, distance: 20 }, { sets: 2, distance: 30, effort: 95 }])], { id: "rt2", name: "Saltos" }), conSemanas("rt3", k % 2 ? "f1" : null)],
      sessions: [1, 8, 20].map((d, i) => sesion(`s${i}`, d, [{ exerciseId: "sq", sets: [serie(60 + i, 5)] }, { exerciseId: "bu", sets: [{ weight: 20, repsL: 8, repsR: 7, done: true }] }, { exerciseId: "cm", sets: [serie(0, 8)] }, { exerciseId: "sp", sets: [sprint(20, 3200 - i * 40), sprint(30, 0)] }])) });
    a.w.__pasos = { steps: Math.ceil(pasos / 4), seed: semilla * 10 + k };
    const { bad } = await a.leer(`(${tocarAlAzar})(window.__pasos)`);
    for (const b of bad) if (!hallazgos.has(b.k)) hallazgos.set(b.k, { nombre: b.k, detalle: `${b.d}\ntoques: ${b.log.join(" > ")}` });
    a.leer("stopSetTimer(); render()");
    const foto = () => a.leer("JSON.stringify([ui.activeSession?.practice ? null : ui.activeSession?.exercises ?? null, sessions, routines, exercises, circuits])");
    const antes = foto(); a = await a.reabrir();
    if (foto() !== antes) hallazgos.set("reabrir", { nombre: "al reabrir cambió algo", detalle: `semilla ${semilla}, partida ${k}` });
    a.w.frameElement.remove();
  }
  return hallazgos.size ? [...hallazgos.values()] : [{ nombre: `${pasos} toques sin problemas`, detalle: null }];
}
