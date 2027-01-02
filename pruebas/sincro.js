// Dos aparatos de verdad (dos navegadores) contra el SQL real del servidor, con cortes de internet, ventas a la vez y fallos a medio envío.
// Necesita @electric-sql/pglite (Postgres dentro de Node): PGLITE=/ruta/a/node_modules/@electric-sql/pglite
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const R = path.join(__dirname, '..'), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
(async () => {
  const { PGlite } = await import(process.env.PGLITE + '/dist/index.js'), pg = new PGlite();
  await pg.exec('create role anon; create role authenticated;'); const sql = fs.readFileSync(R + '/servidor/supabase.sql', 'utf8'); await pg.exec(sql); await pg.exec(sql); // se puede repetir
  const ARGS = { crear_tienda: ['p_llave', 'p_aparato'], subir: ['p_llave', 'p_aparato', 'p_filas'], bajar: ['p_llave', 'p_aparato', 'p_desde'], ofrecer_enlace: ['p_llave', 'p_aparato', 'p_id', 'p_dato'], tomar_enlace: ['p_id', 'p_aparato'], aparatos: ['p_llave', 'p_aparato'], nombrar_aparato: ['p_llave', 'p_aparato', 'p_id', 'p_nombre'], quitar_aparato: ['p_llave', 'p_aparato', 'p_id'] }, TABLA = ['bajar', 'aparatos'];
  let perder = 0, visto = '', turno = Promise.resolve();
  const srv = http.createServer((q, s) => {
    const u = new URL(q.url, 'http://x').pathname;
    if (u.startsWith('/rest/v1/rpc/')) {
      let b = ''; q.on('data', c => b += c).on('end', () => { turno = turno.then(async () => {
        const f = u.split('/').pop(), d = JSON.parse(b); visto += b;
        try {
          await pg.exec('set role anon');
          const r = await pg.query(TABLA.includes(f) ? `select * from public.${f}(${ARGS[f].map((_, i) => '$' + (i + 1)).join(',')})` : `select public.${f}(${ARGS[f].map((_, i) => '$' + (i + 1)).join(',')}) as r`, ARGS[f].map(k => typeof d[k] === 'object' ? JSON.stringify(d[k]) : d[k]));
          // El servidor guardó, pero la respuesta se pierde en el camino.
          if (f === 'subir' && perder > 0) { perder--; return q.socket.destroy(); }
          s.writeHead(200, { 'content-type': 'application/json' }); s.end(JSON.stringify(TABLA.includes(f) ? r.rows : r.rows[0].r));
        } catch (e) { s.writeHead(400, { 'content-type': 'application/json' }); s.end(JSON.stringify({ message: e.message })); }
        finally { await pg.exec('reset role'); }
      }); }); return;
    }
    const f = path.join(R, u === '/' ? 'index.html' : u); if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'text/plain' }); s.end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(8127, r));
  const b = await chromium.launch(), errs = [];
  const aparato = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h }, locale: 'es-MX' }); c.setDefaultTimeout(8000); await c.addInitScript(()=>localStorage.setItem('leoxxito-caja-luego',new Date().toLocaleDateString('sv'))); await c.addInitScript(() => { window.LEOXXITO_SERVIDOR = { url: 'http://localhost:8127', clave: 'x' }; localStorage.setItem('leoxxito-clave-aviso', '1'); }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8127/'); return [c, p]; };
  const [ca, A] = await aparato(1180, 820), [cb, B] = await aparato(390, 844);
  const crear = async (p, n, $, s) => { await p.evaluate(() => A.ir('inventario')); await p.click('[data-a=nuevo]'); await p.fill('[name=nombre]', n); await p.fill('[name=precio]', $); await p.fill('[name=stock]', s); await p.click('footer .fuerte'); await p.waitForSelector('#hoja', { state: 'hidden' }); await p.evaluate(() => A.ir('vender')); };
  const vender = (p, n, k = 1) => p.evaluate(async ([n, k]) => { const x = activos().find(p => p.nombre === n); S.ticket = [{ id: x.id, nombre: x.nombre, cant: k, precio: x.precio, costo: x.costo, unidad: x.unidad }]; await registrarVenta('efectivo', totalDe(S.ticket)); return S.ventas.at(-1).id; }, [n, k]);
  const foto = p => p.evaluate(async () => { const [v, m, ps] = await Promise.all([DB.todo('ventas'), DB.todo('movs'), DB.todo('productos')]); return JSON.stringify({ v: v.map(x => [x.id, x.total, x.cancelada]).sort(), m: m.map(x => [x.id, x.delta]).sort(), p: ps.map(x => [x.nombre, x.precio, x.stock, x.activo]).sort() }); });
  const sinc = async () => { for (const p of [A, B, A, B]) await p.evaluate(() => Sincro.sincronizar()); };
  const stock = (p, n) => p.evaluate(n => activos().find(p => p.nombre === n).stock, n);
  const iguales = async t => { await sinc(); const [x, y] = [await foto(A), await foto(B)]; if (x !== y) { const X = JSON.parse(x), Y = JSON.parse(y), dif = (a, b) => a.filter(v => !b.some(w => JSON.stringify(w) === JSON.stringify(v))); throw Error(`${t}: ` + JSON.stringify(['v', 'm', 'p'].map(k => [k, dif(X[k], Y[k]), dif(Y[k], X[k])])) + JSON.stringify(await Promise.all([A, B].map(p => p.evaluate(async () => [Sincro.estado, await DB.pendientes(), (await DB.conf()).turno]))))); } for (const p of [A, B]) assert.equal(await p.evaluate(() => Sincro.estado.pendientes), 0, t); const d = JSON.parse(x); for (const [n, , s] of d.p) assert.equal(await stock(A, n).catch(() => s), s, t); return d; };

  await A.click('[data-a=empezar]'); await A.click('[data-a=cerrar]'); await crear(A, 'Coca', '20', '50'); await crear(A, 'Mazapan', '7', '30'); await vender(A, 'Coca', 2);
  await A.evaluate(() => A.ir('ajustes')); await A.click('[data-a=sincro-activar]'); await A.click('[data-a=sincro-activar-ya]'); await A.waitForSelector('[data-a=sincro-codigo]');
  await A.click('[data-a=sincro-codigo]'); const cod = (await A.innerText('.codigo-unir')).replace(/\D/g, ''); assert.equal(cod.length, 8); await A.screenshot({ path: __dirname + '/s-sincro-codigo.png' }); await A.click('[data-a=cerrar]');
  // un aparato con registros propios no se puede unir ni insistiendo: los conserva. Con datos de ejemplo, sí.
  { const [cc, C] = await aparato(1180, 820); await C.click('[data-a=empezar]'); await C.click('[data-a=cerrar]'); await C.evaluate(() => A.ir('ajustes')); await C.click('[data-a=sincro-activar]'); await C.waitForSelector('.toast:has-text("que tiene tus productos")'); await crear(C, 'Chicles', '5', '9'); await vender(C, 'Chicles'); const suyo = await foto(C);
    await C.evaluate(() => A.ir('ajustes')); await C.click('[data-a=sincro-unir]'); await C.waitForSelector('text=Tus registros se quedan aquí'); assert.equal(await C.locator('#f-unir').count(), 0); await C.screenshot({ path: __dirname + '/s-no-se-une.png' });
    await C.evaluate(c => { const f = document.createElement('form'); f.innerHTML = '<input name="codigo" value="' + c + '">'; return unirAparato(f); }, cod); assert.equal(await foto(C), suyo); assert(!await C.evaluate(() => DB.conf()));
    await C.click('[data-a=cerrar]'); await C.click('[data-a=sincro-activar]'); await C.click('[data-a=sincro-activar-ya]'); await C.waitForSelector('.error:has-text("Separar este aparato")'); assert.equal(await foto(C), suyo); await cc.close(); }
  const delIpad = await foto(A); await B.click('[data-a=ver-ejemplo]'); await B.waitForSelector('.ficha'); await B.evaluate(() => A.ir('ajustes'));
  // código equivocado, luego el bueno, que solo sirve una vez
  await B.click('[data-a=sincro-unir]'); await B.fill('[name=codigo]', '00000000'); await B.click('footer .fuerte'); await B.waitForSelector('.error'); await B.fill('[name=codigo]', cod.slice(0, 4) + ' ' + cod.slice(4)); await B.screenshot({ path: __dirname + '/s-sincro-unir.png' }); await B.click('footer .fuerte'); await B.waitForSelector('.ficha:has-text("Coca")');
  assert.equal(await B.evaluate(c => Sincro.unir(c), cod).catch(e => e.message), '');
  assert.equal(await stock(B, 'Coca'), 48); await iguales('al unir'); assert.equal(await foto(A), delIpad, 'unir el teléfono no toca nada del iPad');

  // los dos venden sin internet, el mismo producto, y uno cambia el precio mientras
  await ca.setOffline(true); await cb.setOffline(true);
  for (let i = 0; i < 5; i++) { await vender(A, 'Coca'); await vender(B, 'Coca', 2); }
  await A.evaluate(async () => { const p = { ...activos().find(p => p.nombre === 'Coca'), precio: 2200 }; await DB.guardar({ productos: [p] }); S.productos.set(p.id, p); });
  await vender(B, 'Coca'); await A.evaluate(() => Sincro.sincronizar()); assert.equal(await A.evaluate(() => Sincro.estado.error), 'red'); assert.ok(await A.evaluate(() => Sincro.estado.pendientes) > 5);
  await ca.setOffline(false); await cb.setOffline(false);
  let d = await iguales('ventas sin internet'); assert.deepEqual(d.p.find(x => x[0] === 'Coca').slice(1, 3), [2200, 32], 'se suman las de ambos y se respeta el precio nuevo'); assert.equal(d.v.length, 12);

  // la respuesta se pierde después de guardar: se reenvía y no se duplica
  perder = 2; await vender(A, 'Mazapan', 3); for (let i = 0; i < 3; i++) await A.evaluate(() => Sincro.sincronizar());
  d = await iguales('respuesta perdida'); assert.equal(d.p.find(x => x[0] === 'Mazapan')[2], 27); assert.equal(d.v.length, 13);

  // los dos cancelan la misma venta sin internet: los productos vuelven una sola vez
  const v = await vender(A, 'Mazapan', 4); await sinc(); await ca.setOffline(true); await cb.setOffline(true);
  for (const p of [A, B]) await p.evaluate(id => cancelarVenta(id), v); await ca.setOffline(false); await cb.setOffline(false);
  d = await iguales('doble cancelación'); assert.equal(d.p.find(x => x[0] === 'Mazapan')[2], 27); assert.equal(d.v.find(x => x[0] === v)[2], true);

  // productos nuevos, proveedores, categorías y conteo desde los dos lados
  await crear(B, 'Takis', '19', '12'); await A.evaluate(async () => { await DB.guardar({ proveedores: [{ id: 'pv1', nombre: 'Barcel' }], kv: [{ id: 'cats', v: ['Pan'] }] }); }); await B.evaluate(async () => { await DB.guardar({ kv: [{ id: 'cats', v: ['Hielo'] }] }); });
  d = await iguales('altas'); assert.equal(await stock(A, 'Takis'), 12); for (const p of [A, B]) { assert.deepEqual(await p.evaluate(() => [...S.cats].sort()), ['Hielo', 'Pan']); assert.equal(await p.evaluate(() => S.provs.size), 1); }
  await A.evaluate(async () => { await DB.quitar('proveedores', 'pv1', []); }); await sinc(); assert.equal(await B.evaluate(() => S.provs.size), 0, 'proveedor borrado en ambos');

  // llega algo justo mientras se cobra: la venta en pantalla no se toca
  await B.evaluate(() => { S.hecha = null; S.ticket = []; agregar(activos().find(p => p.nombre === 'Takis').id); }); await vender(A, 'Takis', 2); await sinc(); assert.equal(await B.evaluate(() => S.ticket.length), 1); assert.equal(await stock(B, 'Takis'), 10);
  await B.evaluate(() => registrarVenta('efectivo', 100000)); d = await iguales('mientras se cobra'); assert.equal(d.p.find(x => x[0] === 'Takis')[2], 9);

  // la caja del iPad se ve en el teléfono, con lo cobrado allí y sin lo que vende el teléfono
  await A.evaluate(() => guardarCajas([nuevaCaja(50000, { 10000: 5 })])); const antesC = await A.evaluate(() => S.ventas.length); await vender(A, 'Mazapan', 2); await vender(B, 'Mazapan'); await sinc();
  assert.deepEqual(await Promise.all([A, B].map(p => p.evaluate(() => S.dinero.saldo))), [51400, 51400]); assert.equal(await A.evaluate(() => S.ventas.length), antesC + 2);
  // si el teléfono tenía la versión anterior cuando se abrió la caja, al actualizarse la recupera sin perder nada
  const conC = await foto(B); await B.evaluate(async () => { await new Promise((ok, no) => { const r = indexedDB.open('leoxxito'); r.onsuccess = () => { const x = r.result.transaction(['cajas', 'sinc'], 'readwrite'); x.objectStore('cajas').clear(); const g = x.objectStore('sinc').get('conf'); g.onsuccess = () => x.objectStore('sinc').put({ ...g.result, esquema: 2 }); x.oncomplete = () => { r.result.close(); ok(); }; x.onerror = no; }; }); });
  await B.reload(); await B.waitForFunction(() => S.lista && Sincro.estado.activa); await B.waitForFunction(() => S.dinero?.saldo === 51400); assert.equal(await foto(B), conC);
  await A.evaluate(() => guardarCajas([cerrada(cajaAbierta(), { total: 51400, piezas: null })])); await sinc(); assert.deepEqual(await B.evaluate(() => [!!cajaAbierta(), ultimaCerrada().esperado]), [false, 51400]);
  // se elimina desde el teléfono y desaparece también del iPad
  await B.evaluate(() => quitarCajas([ultimaCerrada().id])); await sinc(); assert.deepEqual(await Promise.all([A, B].map(p => p.evaluate(async () => [S.cajas.length, (await DB.todo('cajas')).length]))), [[0, 0], [0, 0]]); assert.equal(await A.evaluate(() => S.ventas.length), antesC + 2);

  // mucho movimiento a la vez, con la sincronización corriendo
  await Promise.all([A, B].map(async p => { for (let i = 0; i < 25; i++) { await vender(p, 'Coca'); if (i % 4 === 0) p.evaluate(() => Sincro.sincronizar()); } }));
  d = await iguales('ráfaga'); assert.equal(d.p.find(x => x[0] === 'Coca')[2], 32 - 50);
  // se cierra y se vuelve a abrir: sigue unido
  await B.reload(); await B.waitForSelector('#menu button'); await vender(B, 'Mazapan'); await B.waitForFunction(() => Sincro.estado.activa); await iguales('al reabrir');

  // cuentas: se crean en un aparato y el otro las pide enseguida; cada venta lleva su nombre en los dos
  const tec = async (p, t) => { for (const k of t) await p.click(`#candado [data-c="${k}"]`); };
  await A.evaluate(() => A.ir('ajustes')); await A.click('[data-a=cuentas-crear]'); await tec(A, '730519'); await A.waitForSelector('h2:text("Escríbela otra vez")'); await tec(A, '730519'); await A.click('button:text("Ya lo apunté")');
  for (const [k, n] of [['admin', '2468'], ['v1', '1357'], ['v2', '8642']]) await A.fill(`[name=n-${k}]`, n); await A.click('footer .fuerte'); await A.waitForSelector('[data-a=cuenta]');
  await sinc(); await B.waitForSelector('.elegir-cuenta button:has-text("Precas")'); await B.screenshot({ path: __dirname + '/s-cuentas-i.png' }); await B.click('.elegir-cuenta button:has-text("Precas")'); await tec(B, '8642'); await B.waitForFunction(() => !document.querySelector('#candado').open);
  await vender(B, 'Takis'); await B.evaluate(() => Sincro.sincronizar()); d = await iguales('con cuentas'); assert.deepEqual(await A.evaluate(() => [S.ventas.at(-1).quien, S.ventas.at(-1).nomQuien]), ['v2', 'Precas']);
  // un cambio de números hecho en el iPad vale en el iPhone
  await A.evaluate(() => A.ir('ajustes')); await A.click('[data-a=cuenta][data-v=v2]'); await A.fill('[name=n-nuevo]', '9517'); await A.click('footer .fuerte'); await A.waitForSelector('#hoja', { state: 'hidden' }); await sinc();
  await B.evaluate(() => A.bloquear()); await B.click('.elegir-cuenta button:has-text("Precas")'); await tec(B, '8642'); await B.waitForSelector('#c-sub.mal'); await tec(B, '9517'); await B.waitForFunction(() => !document.querySelector('#candado').open);

  // todo desde el teléfono: el super administrador entra en B, cambia un precio, pausa una cuenta y ve los aparatos
  await A.evaluate(() => A.bloquear()); await A.click('[data-c=qv1]'); await tec(A, '1357'); await A.waitForFunction(() => !document.querySelector('#candado').open); await A.evaluate(() => agregar(activos()[0].id));
  await B.evaluate(() => A.bloquear()); await B.click('[data-c=qsuper]'); await tec(B, '730519'); await B.waitForFunction(() => !document.querySelector('#candado').open);
  await B.evaluate(() => A.ir('inventario')); await B.click('.prod:has-text("Takis")'); await B.fill('[name=precio]', '25'); await B.click('footer .fuerte'); await B.waitForSelector('#hoja', { state: 'hidden' });
  await B.evaluate(() => A.ir('ajustes')); await B.click('[data-a=cuenta][data-v=v1]'); await B.click('[data-a=cuenta-pausa]'); await B.waitForSelector('.cuentas-l small:text("En pausa")'); await sinc();
  assert.equal(await A.evaluate(() => activos().find(p => p.nombre === 'Takis').precio), 2500); assert.equal(await A.evaluate(() => document.querySelector('#candado').open), false, 'no corta la venta en pantalla');
  await A.evaluate(() => { A.vaciar(); }); await A.waitForFunction(() => document.querySelector('#candado').open, null, { timeout: 17000 }); await A.click('[data-c=qv1]'); await A.waitForSelector('text=está en pausa'); await A.click('button:text("Volver")');
  await B.evaluate(() => { pintar(); }); await B.waitForSelector('#aparatos button'); assert.equal(await B.locator('#aparatos li').count(), 2); await B.locator('#aparatos').scrollIntoViewIfNeeded(); await B.screenshot({ path: __dirname + '/s-aparatos-i.png' });
  await B.click('#aparatos button:has-text("Conectado")'); await B.fill('#f-aparato input', 'iPad del mostrador'); await B.click('footer .fuerte'); await B.waitForSelector('#aparatos :text("iPad del mostrador")');

  // lo que pasó por internet no dice nada legible, y nadie lee las tablas por fuera
  assert.doesNotMatch(visto, /Coca|Mazapan|Takis|Barcel|precio|total|Precas|"pin"/); await pg.exec('set role anon'); await assert.rejects(pg.query('select * from privado.registros')); await assert.rejects(pg.query("select public.bajar(repeat('a',64),repeat('b',64),0)")); await assert.rejects(pg.query("select public.crear_tienda(repeat('a',64),repeat('b',64))"), /ocupada/); await pg.exec('reset role');
  // adivinar códigos se frena
  for (let i = 0; i < 25; i++) await pg.query("select public.tomar_enlace('x" + i + "',repeat('b',64))"); assert.equal((await pg.query("select public.tomar_enlace('y',repeat('b',64)) r")).rows[0].r, 'espera');
  // quitar un aparato perdido: el servidor ya no lo atiende y se borra solo al conectarse
  const pase = await A.evaluate(async () => { const c = await DB.conf(); return [c.secreto, c.aparato]; }); assert.doesNotMatch(visto, new RegExp(pase[0]));
  await ca.setOffline(true); await B.click('#aparatos button:has-text("mostrador")'); await B.screenshot({ path: __dirname + '/s-aparato-i.png' }); await B.click('[data-a=aparato-quitar]'); await B.screenshot({ path: __dirname + '/s-aparato-quitar-i.png' }); await B.click('[data-a=confirmado]'); await B.waitForFunction(() => document.querySelectorAll('#aparatos button').length === 1);
  await ca.setOffline(false); await A.evaluate(() => Sincro.sincronizar()).catch(() => {}); await A.waitForSelector('[data-a=empezar]'); await A.waitForSelector('.toast:has-text("se quitó")'); assert.deepEqual(await A.evaluate(async () => [(await DB.todo('ventas')).length, (await DB.todo('productos')).length, await DB.conf(), localStorage['leoxxito-cuentas'], localStorage['leoxxito-clave']]), [0, 0, null, null, null].map(x => x === null ? undefined : x));
  assert.equal((await pg.query('select count(*)::int n from privado.aparatos')).rows[0].n, 1);
  // separar el último deja de enviar, conserva lo suyo y libera el servidor
  await B.evaluate(() => Sincro.desunir()); await vender(B, 'Coca'); await B.waitForTimeout(400); assert.equal((await pg.query('select count(*)::int n from privado.tiendas')).rows[0].n, 0); assert(await B.evaluate(() => S.ventas.length > 5));
  assert.deepEqual(errs, []); console.log('sincronización entre dos aparatos: ok'); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
