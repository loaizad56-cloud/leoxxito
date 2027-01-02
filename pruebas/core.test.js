const t=require('node:test'),a=require('node:assert/strict'),c=require('../js/core.js');
t.test('dinero',()=>{for(const [x,y] of [['20',2000],['1,250.50',125050],['1.250,50',125050],['12,5',1250],['1,250',125000],['$ 7.10',710],['0.29',29]])a.equal(c.aCentavos(x),y,x);a.ok(Number.isNaN(c.aCentavos('abc')));a.equal(c.importe(16000,.25),4000)});
t.test('ritmo',()=>{const n=Date.now(),v=(d,q,x)=>({at:n-d*c.DIA,cancelada:!!x,items:[{id:'a',cant:q}]});a.equal(c.calcularRitmos([v(0,7)],n).get('a'),1);a.equal(c.calcularRitmos([v(0,7),v(0,70,true),v(40,99)],n).get('a'),1);a.equal(c.calcularRitmos([v(13,14),v(0,14)],n).get('a'),2)});
t.test('estado y sugerencia',()=>{const p={stock:5,min:5,caja:12};a.equal(c.estadoDe(p),'bajo');a.equal(c.estadoDe({stock:20,min:5},10,3),'bajo');a.equal(c.estadoDe({stock:0,min:0}),'agotado');a.equal(c.estadoDe({stock:-2,min:0}),'agotado');a.equal(c.sugerir(p,0),12);a.equal(c.sugerir(p,4,7),36);a.equal(c.sugerir({stock:0,min:0,caja:1}),1)});
t.test('billetes y resumen',()=>{a.deepEqual(c.billetes(4000),[5000,10000,20000,50000]);const r=c.resumen([{at:1,total:4000,pago:'efectivo',items:[{id:'a',nombre:'x',cant:2,precio:2000,costo:1500}]},{at:1,total:9,cancelada:true,items:[]}]);a.equal(r.total,4000);a.equal(r.ganancia,1000);a.equal(r.num,1)});
t.test('respaldo',()=>{a.ok(c.validarRespaldo({}));const o={app:'leoxxito',tablas:Object.fromEntries(c.TABLAS.map(k=>[k,[]]))};a.equal(c.validarRespaldo(o),'');o.tablas.fotos=[{id:'1',data:'x" onerror='}];a.ok(c.validarRespaldo(o))});
t.test('cambio',()=>{a.deepEqual(c.desglosar(5300),[[5000,1],[200,1],[100,1]]);a.deepEqual(c.desglosar(88850),[[50000,1],[20000,1],[10000,1],[5000,1],[2000,1],[1000,1],[500,1],[200,1],[100,1],[50,1]]);a.deepEqual(c.desglosar(0),[]);for(const n of [1,1200,4700,9999,10000,123450]){const b=c.billetes(n);a.ok(b.length&&b.length<=4&&b.every(x=>x>n))}});
t.test('padres no suma a lo vendido',()=>{const r=c.resumen([{at:1,total:0,pago:'padres',items:[{id:'a',nombre:'x',cant:2,precio:2000,costo:1500}]}]);a.equal(r.total,0);a.equal(r.num,0);a.equal(r.ganancia,0);a.equal(r.padresValor,4000)});

t.test('gráficas: periodos, series, horas y ejes', () => {
  const assert = a, ahora = new Date(2027, 0, 15, 14, 30).getTime(), v = (at, total, pago = 'efectivo', mas = {}) => ({ at, total, pago, items: [], ...mas });
  const hoy = c.periodo('hoy', ahora); assert.equal(hoy.cubos.length, 24); assert.equal(hoy.antesHasta, new Date(2027, 0, 14, 14, 30).getTime());
  const s = c.serie([v(new Date(2027, 0, 15, 9, 5).getTime(), 500), v(new Date(2027, 0, 14, 9, 59).getTime(), 300), v(new Date(2027, 0, 15, 9, 6).getTime(), 900, 'padres'), v(new Date(2027, 0, 15, 9, 7).getTime(), 900, 'efectivo', { cancelada: true })], hoy.cubos);
  assert.deepEqual([s[9].total, s[9].antes, s[9].num], [500, 300, 1]);
  const mes = c.periodo('mes', ahora); assert.equal(mes.cubos.length, 30); assert.equal(mes.cubos[0].a, mes.desde); assert.equal(mes.cubos.at(-1).b, mes.hasta); assert.equal(mes.cubos.at(-1).pb, mes.desde);
  const ano = c.periodo('ano', ahora); assert.equal(ano.desde, new Date(2026, 1, 1).getTime());
  const h = c.mapaHoras([v(new Date(2027, 0, 11, 9).getTime(), 400), v(new Date(2027, 0, 4, 9).getTime(), 200)], ahora); assert.equal(h.celdas[0][9], 300); assert.equal(h.dias, 2);
  assert.deepEqual(c.marcas(930), [0, 250, 500, 750, 1000]); assert.deepEqual(c.marcas(0), [0, 1]); for (const m of [1, 7, 99, 1234, 98765]) assert.ok(c.marcas(m).at(-1) >= m);
});

t.test('caja: cambio posible, saldo exacto y piezas que siguen al dinero', () => {
  a.deepEqual(c.dar({ 5000: 1, 2000: 3 }, 6000), { 2000: 3 }); a.equal(c.dar({ 5000: 1, 2000: 1 }, 6000), null); a.deepEqual(c.dar({}, 0), {});
  const suma = p => c.DENOMS.reduce((n, d) => n + d * (p[d] || 0), 0);
  for (const x of [50, 20000, 123450, 99950]) { a.equal(suma(c.piezas(x)), x); a.equal(suma(c.piezasChicas(x)), x); }
  const caja = { total: 30000, conteo: { 10000: 2, 5000: 1, 1000: 4, 500: 2 }, movs: [{ at: 5, tipo: 'entra', monto: 20000 }, { at: 6, tipo: 'sale', monto: 5000 }] };
  const r = c.cuentaCaja(caja, [{ at: 1, pago: 'efectivo', total: 3500, recibido: 5000 }, { at: 2, pago: 'tarjeta', total: 9900, recibido: 9900 }]);
  a.equal(r.saldo, 48500); a.equal(suma(r.piezas), 48500); a.equal(r.ventas, 3500);
  a.equal(c.cuentaCaja({ total: 1000, conteo: null, movs: [] }, []).piezas, null);
  const muchas = Array.from({ length: 600 }, (_, i) => ({ at: i, pago: 'efectivo', total: 1850, recibido: 20000 })), antes = Date.now(); c.cuentaCaja(caja, muchas); a.ok(Date.now() - antes < 500);
});
