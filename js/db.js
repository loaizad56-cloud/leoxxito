// Base de datos en el propio iPad (IndexedDB). Cada operación se guarda completa o no se guarda.
// La versión de prueba usa solo la memoria: window.LEOXXITO_PRUEBA = true.
const DB = (() => {
  const PRUEBA = !!window.LEOXXITO_PRUEBA;
  const mem = Object.fromEntries(TABLAS.map(t => [t, new Map()]));
  let db, canal, alCambiar = () => {};

  const prom = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

  async function abrir(cb) {
    if (cb) alCambiar = cb;
    if (PRUEBA) return;
    const r = indexedDB.open('leoxxito', 1);
    r.onupgradeneeded = () => {
      for (const t of TABLAS) {
        const s = r.result.createObjectStore(t, { keyPath: 'id' });
        if (t === 'ventas') s.createIndex('at', 'at');
        if (t === 'movs') s.createIndex('prod', 'prod');
      }
    };
    db = await prom(r);
    db.onversionchange = () => db.close();
    db.onclose = () => { db = null; };
    if ('BroadcastChannel' in window && !canal) { canal = new BroadcastChannel('leoxxito'); canal.onmessage = () => alCambiar(); }
  }
  // iPadOS puede cerrar la base cuando la app pasa mucho rato en segundo plano: se reabre sola.
  // Repetir es seguro: guardar dos veces el mismo registro lo deja igual.
  async function conReintento(fn) {
    try { return await fn(); }
    catch (e) { if (e?.name === 'QuotaExceededError') throw e; try { db?.close(); } catch { } db = null; return fn(); }
  }
  async function tx(tablas, modo) {
    if (!db) await abrir();
    try { return db.transaction(tablas, modo); }
    catch { await abrir(); return db.transaction(tablas, modo); }
  }

  // cambios: { productos: [obj...], ventas: [...] }
  const guardar = cambios => conReintento(() => guardarYa(cambios));
  async function guardarYa(cambios) {
    const ts = Object.keys(cambios).filter(t => cambios[t].length);
    if (!ts.length) return;
    if (PRUEBA) { for (const t of ts) for (const o of cambios[t]) mem[t].set(o.id, o); return; }
    const x = await tx(ts, 'readwrite');
    await new Promise((ok, no) => {
      x.oncomplete = ok; x.onerror = x.onabort = () => no(x.error || new Error('No se pudo guardar'));
      for (const t of ts) for (const o of cambios[t]) x.objectStore(t).put(o);
    });
    canal?.postMessage(1);
  }
  const reemplazarTodo = tablas => conReintento(() => reemplazarYa(tablas));
  async function reemplazarYa(tablas) {
    if (PRUEBA) { for (const t of TABLAS) { mem[t].clear(); for (const o of tablas[t] || []) mem[t].set(o.id, o); } return; }
    const x = await tx(TABLAS, 'readwrite');
    await new Promise((ok, no) => {
      x.oncomplete = ok; x.onerror = x.onabort = () => no(x.error || new Error('No se pudo guardar'));
      for (const t of TABLAS) { const s = x.objectStore(t); s.clear(); for (const o of tablas[t] || []) s.put(o); }
    });
    canal?.postMessage(1);
  }
  // Borra un proveedor y, en la misma operación, lo desliga de sus productos.
  const quitar = (t, id, productos) => conReintento(async () => {
    if (PRUEBA) { mem[t].delete(id); productos.forEach(p => mem.productos.set(p.id, p)); return; }
    const x = await tx([t, 'productos'], 'readwrite');
    await new Promise((ok, no) => { x.oncomplete = ok; x.onerror = x.onabort = () => no(x.error || new Error('No se pudo guardar')); x.objectStore(t).delete(id); productos.forEach(p => x.objectStore('productos').put(p)); });
    canal?.postMessage(1);
  });
  async function todo(t) {
    if (PRUEBA) return [...mem[t].values()];
    return conReintento(async () => prom((await tx([t], 'readonly')).objectStore(t).getAll()));
  }
  async function ventasDesde(t0) {
    if (PRUEBA) return [...mem.ventas.values()].filter(v => v.at >= t0);
    return conReintento(async () => prom((await tx(['ventas'], 'readonly')).objectStore('ventas').index('at').getAll(IDBKeyRange.lowerBound(t0))));
  }
  async function ventasEntre(a, b) {
    if (PRUEBA) return [...mem.ventas.values()].filter(v => v.at >= a && v.at < b).sort((x, y) => x.at - y.at);
    return conReintento(async () => prom((await tx(['ventas'], 'readonly')).objectStore('ventas').index('at').getAll(IDBKeyRange.bound(a, b, false, true))));
  }
  async function primeraVenta() {
    if (PRUEBA) return Math.min(Date.now(), ...[...mem.ventas.values()].map(v => v.at));
    const c = await conReintento(async () => prom((await tx(['ventas'], 'readonly')).objectStore('ventas').index('at').openKeyCursor()));
    return c ? c.key : Date.now();
  }
  async function movsDe(id) {
    const l = PRUEBA ? [...mem.movs.values()].filter(m => m.prod === id)
      : await conReintento(async () => prom((await tx(['movs'], 'readonly')).objectStore('movs').index('prod').getAll(id)));
    return l.sort((a, b) => b.at - a.at);
  }
  return { PRUEBA, abrir, guardar, quitar, reemplazarTodo, todo, ventasDesde, ventasEntre, primeraVenta, movsDe };
})();
