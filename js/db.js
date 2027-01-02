// Base de datos en el propio iPad (IndexedDB). Cada operación se guarda completa o no se guarda.
// La versión de prueba usa solo la memoria: window.LEOXXITO_PRUEBA = true.
const DB = (() => {
  const PRUEBA = !!window.LEOXXITO_PRUEBA;
  const mem = Object.fromEntries(TABLAS.map(t => [t, new Map()]));
  // Lo que se comparte entre aparatos. El ticket a medias, los avisos vistos y la contraseña son de cada uno.
  const COMPARTIDAS = ['productos', 'proveedores', 'ventas', 'movs', 'fotos', 'kv', 'cajas'], KV = ['cats', 'ajustes', 'borrador', 'cuentas'];
  const seComparte = (t, id) => COMPARTIDAS.includes(t) && (t !== 'kv' || KV.includes(id));
  let db, canal, alCambiar = () => {};
  const api = { rev: 0, alEncolar: () => {} };
  const marca = antes => Math.max(Date.now(), (antes?.m || 0) + 1);
  const sinStock = p => JSON.stringify(Object.entries({ ...p, stock: 0, m: 0 }).sort());

  const prom = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

  async function abrir(cb) {
    if (cb) alCambiar = cb;
    if (PRUEBA) return;
    const r = indexedDB.open('leoxxito', 3);
    r.onupgradeneeded = () => {
      for (const t of ['cola', 'sinc']) if (!r.result.objectStoreNames.contains(t)) r.result.createObjectStore(t, { keyPath: 'id' });
      for (const t of TABLAS) {
        if (r.result.objectStoreNames.contains(t)) continue;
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
    const x = await tx([...new Set([...ts, 'productos', 'movs', 'cola', 'sinc'])], 'readwrite'), fin = terminar(x);
    let unido = false;
    try {
      // Se pregunta a la base y no a la memoria: así cuenta hasta la venta hecha en el instante de abrir la app.
      unido = !!await prom(x.objectStore('sinc').get('conf'));
      const cola = (t, id) => { if (unido && seComparte(t, id)) { x.objectStore('cola').put({ id: `${t}/${id}`, t, rid: id, n: Math.random() }); } };
      // Las existencias se calculan aquí, sobre lo que de verdad hay guardado, por si otro aparato acaba de sumar algo.
      const suma = new Map();
      await Promise.all((cambios.movs || []).map(async m => { if (!await prom(x.objectStore('movs').get(m.id))) suma.set(m.prod, redondear((suma.get(m.prod) || 0) + m.delta)); }));
      for (const t of ts) await Promise.all(cambios[t].map(async o => {
        const e = t === 'movs' ? null : await prom(x.objectStore(t).get(o.id));
        if (t === 'productos' && e) {
          o.stock = redondear(e.stock + (suma.get(o.id) || 0));
          // Vender solo mueve existencias: eso viaja como movimiento, sin tocar el precio que otro aparato haya cambiado.
          if (sinStock(o) === sinStock(e)) { o.m = e.m; x.objectStore(t).put(o); return; }
        }
        if (t !== 'movs') o.m = marca(e);
        x.objectStore(t).put(o); cola(t, o.id);
      }));
    } catch (e) { try { x.abort(); } catch { } await fin.catch(() => {}); throw e; }
    await fin; api.rev++; canal?.postMessage(1); if (unido) api.alEncolar();
  }
  const terminar = x => new Promise((ok, no) => { x.oncomplete = ok; x.onerror = x.onabort = () => no(x.error || new Error('No se pudo guardar')); });
  // Empezar de cero o restaurar una copia separa este aparato de los demás, salvo que se esté uniendo (conf).
  const reemplazarTodo = (tablas, conf) => conReintento(() => reemplazarYa(tablas, conf));
  async function reemplazarYa(tablas, conf) {
    if (PRUEBA) { for (const t of TABLAS) { mem[t].clear(); for (const o of tablas[t] || []) mem[t].set(o.id, o); } return; }
    const x = await tx([...TABLAS, 'cola', 'sinc'], 'readwrite'), fin = terminar(x);
    for (const t of TABLAS) { const s = x.objectStore(t); s.clear(); for (const o of tablas[t] || []) s.put(o); }
    x.objectStore('cola').clear(); x.objectStore('sinc').clear(); if (conf) x.objectStore('sinc').put({ ...conf, id: 'conf' });
    await fin; api.rev++; canal?.postMessage(1);
  }
  // Borra un proveedor y, antes, lo desliga de sus productos.
  const quitar = (t, id, productos) => conReintento(async () => {
    if (PRUEBA) { mem[t].delete(id); productos.forEach(p => mem.productos.set(p.id, p)); return; }
    await guardarYa({ productos });
    const x = await tx([t, 'cola', 'sinc'], 'readwrite'), fin = terminar(x), e = await prom(x.objectStore(t).get(id)), unido = !!await prom(x.objectStore('sinc').get('conf'));
    x.objectStore(t).delete(id); if (unido) x.objectStore('cola').put({ id: `${t}/${id}`, t, rid: id, n: Math.random(), borrado: marca(e) });
    await fin; api.rev++; canal?.postMessage(1); if (unido) api.alEncolar();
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

  /* ---------- igualar con otro aparato (ver sincro.js) ---------- */
  const conf = async () => PRUEBA ? null : conReintento(async () => prom((await tx(['sinc'], 'readonly')).objectStore('sinc').get('conf')));
  const guardarConf = c => conReintento(async () => { const x = await tx(['sinc'], 'readwrite'), fin = terminar(x), s = x.objectStore('sinc'), e = await prom(s.get('conf')); if (e) s.put({ ...e, ...c }); await fin; });
  const olvidarConf = () => conReintento(async () => { const x = await tx(['sinc', 'cola'], 'readwrite'), fin = terminar(x); x.objectStore('sinc').clear(); x.objectStore('cola').clear(); await fin; });
  const pendientes = async () => PRUEBA ? 0 : conReintento(async () => prom((await tx(['cola'], 'readonly')).objectStore('cola').count()));

  // Al activar: pone en la cola todo lo que hay y cuadra cada producto con sus movimientos.
  const encolarTodo = c => conReintento(async () => {
    const x = await tx([...COMPARTIDAS, 'cola', 'sinc'], 'readwrite'), fin = terminar(x), suma = new Map(), movs = await prom(x.objectStore('movs').getAll());
    for (const m of movs) suma.set(m.prod, (suma.get(m.prod) || 0) + m.delta);
    for (const p of await prom(x.objectStore('productos').getAll())) {
      const d = redondear(p.stock - (suma.get(p.id) || 0));
      if (d) x.objectStore('movs').put({ id: 'base-' + p.id, at: p.creado || Date.now(), prod: p.id, tipo: 'existencia inicial', delta: d, queda: d, ref: '' });
    }
    for (const t of COMPARTIDAS) for (const id of await prom(x.objectStore(t).getAllKeys())) if (seComparte(t, id)) x.objectStore('cola').put({ id: `${t}/${id}`, t, rid: id, n: 0 });
    x.objectStore('sinc').put({ ...c, id: 'conf' }); await fin;
  });
  // Siguiente lote por mandar, con lo que cada registro dice en este momento.
  const siguientes = (max, tope) => conReintento(async () => {
    const x = await tx([...COMPARTIDAS, 'cola'], 'readonly'), r = []; let peso = 0;
    for (const c of await prom(x.objectStore('cola').getAll(null, max))) {
      const o = await prom(x.objectStore(c.t).get(c.rid)); if (!o && !c.borrado) { r.push({ ...c, o: { id: c.rid, borrado: true, m: 1 } }); continue; }
      let e = o || { id: c.rid, borrado: true, m: c.borrado }; if (c.t === 'productos') { e = { ...e }; delete e.stock; }
      peso += c.t === 'fotos' ? e.data?.length || 0 : 400; if (r.length && peso > tope) break;
      r.push({ ...c, o: e });
    }
    return r;
  });
  // Solo sale de la cola lo que no volvió a cambiar mientras se mandaba.
  const enviados = lote => conReintento(async () => {
    const x = await tx(['cola'], 'readwrite'), fin = terminar(x), s = x.objectStore('cola');
    await Promise.all(lote.map(async l => { const e = await prom(s.get(l.id)); if (e && e.n === l.n) s.delete(l.id); })); await fin;
  });
  // Combina lo que llega. Todo el lote y el punto donde vamos se guardan juntos, o nada.
  const recibir = (filas, turno) => conReintento(async () => {
    const x = await tx([...COMPARTIDAS, 'cola', 'sinc'], 'readwrite'), fin = terminar(x), suma = new Map(), nuevos = new Set(); let hubo = false;
    const S = t => x.objectStore(t), cola = (t, id) => S('cola').put({ id: `${t}/${id}`, t, rid: id, n: Math.random() });
    const c = await prom(S('sinc').get('conf')); if (!c) { await fin; return false; }
    for (const { t, o } of filas) {
      if (!seComparte(t, o.id)) continue;
      const e = await prom(S(t).get(o.id));
      if (t === 'movs') { if (!e) { S(t).put(o); suma.set(o.prod, (suma.get(o.prod) || 0) + o.delta); hubo = true; } continue; }
      const pend = await prom(S('cola').get(`${t}/${o.id}`)); if (pend?.borrado >= o.m) continue;
      if (e && (e.m || 1) >= (o.m || 1)) continue;
      hubo = true;
      if (o.borrado) { S(t).delete(o.id); continue; }
      if (t === 'productos') { if (!e) nuevos.add(o.id); S(t).put({ ...o, stock: e ? e.stock : 0 }); continue; }
      if (t === 'kv' && o.id === 'cats' && e) { const v = [...new Set([...o.v, ...e.v])]; S(t).put({ ...o, v, m: v.length > o.v.length ? o.m + 1 : o.m }); if (v.length > o.v.length) cola(t, o.id); continue; }
      if (t === 'ventas' && e?.cancelada && !o.cancelada) { S(t).put({ ...o, cancelada: true, m: o.m + 1 }); cola(t, o.id); continue; }
      S(t).put(o);
    }
    for (const id of new Set([...suma.keys(), ...nuevos])) {
      const p = await prom(S('productos').get(id)); if (!p) continue; // sus movimientos ya están guardados y se sumarán cuando llegue
      p.stock = redondear(nuevos.has(id) ? (await prom(S('movs').index('prod').getAll(id))).reduce((s, m) => s + m.delta, 0) : p.stock + suma.get(id)); S('productos').put(p);
    }
    S('sinc').put({ ...c, turno }); await fin; api.rev++; if (hubo) canal?.postMessage(1); return hubo;
  });
  return Object.assign(api, { PRUEBA, abrir, guardar, quitar, reemplazarTodo, todo, ventasDesde, ventasEntre, primeraVenta, movsDe, conf, guardarConf, olvidarConf, pendientes, encolarTodo, siguientes, enviados, recibir });
})();
