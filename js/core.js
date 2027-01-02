// Lógica pura de la tienda: dinero, existencias, avisos y sugerencias de pedido.
// No toca la pantalla ni la base de datos, por eso se puede probar sola.
const DIA = 86400000;
const VENTANA = 28; // días de ventas que se miran para calcular el ritmo

const redondear = (n, d = 3) => { const f = 10 ** d; return Math.round((n + Number.EPSILON) * f) / f; };

// "1,250.50", "1250,5", "$12" -> número. NaN si no se entiende.
function leerNumero(txt) {
  let s = String(txt ?? '').replace(/[^\d.,-]/g, '');
  if (!s || !/\d/.test(s)) return NaN;
  const c = s.lastIndexOf(','), p = s.lastIndexOf('.');
  if (c > -1 && p > -1) s = c > p ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (c > -1) s = /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  return Number(s);
}
const aCentavos = txt => { const n = leerNumero(txt); return Number.isFinite(n) ? Math.round(n * 100) : NaN; };
const importe = (precio, cant) => Math.round(precio * cant);
const totalDe = items => items.reduce((t, i) => t + importe(i.precio, i.cant), 0);

const claveDia = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const inicioDia = (t = Date.now(), menos = 0) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - menos); return d.getTime(); };

// Unidades vendidas por día de cada producto en las últimas semanas.
// Se divide entre al menos 7 días para no exagerar con pocas ventas.
function calcularRitmos(ventas, ahora = Date.now()) {
  const desde = inicioDia(ahora, VENTANA - 1), suma = new Map();
  let primera = ahora;
  for (const v of ventas) {
    if (v.cancelada || v.at < desde) continue;
    if (v.at < primera) primera = v.at;
    for (const i of v.items) suma.set(i.id, (suma.get(i.id) || 0) + i.cant);
  }
  const dias = Math.min(VENTANA, Math.max(7, Math.round((inicioDia(ahora) - inicioDia(primera)) / DIA) + 1));
  for (const [k, n] of suma) suma.set(k, n / dias);
  return suma;
}

const diasRestantes = (p, ritmo) => ritmo > 0 ? Math.max(0, p.stock) / ritmo : Infinity;

// 'agotado' | 'bajo' | 'ok'
function estadoDe(p, ritmo = 0, diasAviso = 3) {
  if (p.stock <= 0) return 'agotado';
  if (p.stock <= p.min || diasRestantes(p, ritmo) < diasAviso) return 'bajo';
  return 'ok';
}

// Cuánto conviene pedir: cubrir los días elegidos sin bajar del mínimo,
// descontando lo que hay, en cajas completas.
function sugerir(p, ritmo = 0, cubrir = 7) {
  const meta = p.min + Math.max(ritmo * cubrir, p.min, 1);
  const falta = meta - Math.max(0, p.stock);
  if (falta <= 0) return 0;
  const caja = p.caja > 1 ? p.caja : 1;
  return Math.ceil(redondear(falta) / caja) * caja;
}

// Billetes con los que es probable que paguen un total.
function billetes(total) {
  const r = [];
  for (const b of [5000, 10000, 20000, 50000, 100000]) {
    const v = Math.ceil(total / b) * b;
    if (v > total && !r.includes(v)) r.push(v);
  }
  const v = Math.ceil(total / 2000) * 2000; // varios billetes de 20
  if (v > total && !(r[0] <= v)) r.push(v);
  return r.sort((a, b) => a - b).slice(0, 4);
}

// Con qué billetes y monedas dar el cambio, de mayor a menor (pesos mexicanos).
function desglosar(c) {
  const r = [];
  for (const d of [50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50]) { const n = Math.floor(c / d); if (n) { r.push([d, n]); c -= n * d; } }
  return r;
}

/* ---------- caja ---------- */
// En qué billetes y monedas está el dinero es un cálculo para avisar a tiempo; lo exacto es lo que se cuenta al abrir y al cerrar.
const DENOMS = [100000, 50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50];
const aPieza = c => Math.round(c / 50) * 50;
function piezas(c) { const r = {}; c = aPieza(c); for (const d of DENOMS) { const n = Math.floor(c / d); if (n) { r[d] = n; c -= n * d; } } return r; }
// Dinero que se mete para dar cambio: repartido entre billetes chicos y monedas.
function piezasChicas(c) { const r = {}; c = aPieza(c); while (c > 0) for (const d of DENOMS) if (d <= 10000 && c >= d) { r[d] = (r[d] || 0) + 1; c -= d; } return r; }
const juntar = (a, b, k = 1) => { const r = { ...a }; for (const d in b) { r[d] = (r[d] || 0) + k * b[d]; if (!r[d]) delete r[d]; } return r; };
// Con qué piezas de las que hay se puede dar una cantidad exacta, de mayor a menor. null si no se puede.
function dar(hay, c) {
  c = aPieza(c); const no = new Set();
  const ver = (i, c) => {
    if (!c) return {}; if (i === DENOMS.length || no.has(i + ':' + c)) return null;
    const d = DENOMS[i]; for (let n = Math.min(Math.floor(c / d), hay[d] || 0); n >= 0; n--) { const r = ver(i + 1, c - n * d); if (r) { if (n) r[d] = n; return r; } }
    no.add(i + ':' + c); return null;
  };
  return ver(0, c);
}
// Quita una cantidad. Si las piezas no dan exacto, quita lo que se acerque: alguien resolvió el cambio de otra forma.
function sacar(hay, c) {
  const p = dar(hay, c); if (p) return juntar(hay, p, -1);
  const r = { ...hay }; c = aPieza(c); for (const d of DENOMS) { const n = Math.min(Math.floor(c / d), r[d] || 0); if (n) { r[d] -= n; c -= n * d; if (!r[d]) delete r[d]; } } return r;
}
// Lo que debería haber en una caja abierta: lo contado, más lo cobrado en efectivo, más lo que entró, menos lo que salió.
function cuentaCaja(c, ventas, conPiezas = true) {
  const r = { ventas: 0, entra: 0, sale: 0, saldo: c.total, piezas: conPiezas && (c.conteo || !c.total) ? { ...c.conteo } : null, chico: 0 };
  for (const o of [...ventas.filter(v => v.pago === 'efectivo'), ...c.movs].sort((a, b) => a.at - b.at)) {
    if (o.tipo === 'entra') { r.entra += o.monto; if (r.piezas) r.piezas = juntar(r.piezas, piezasChicas(o.monto)); }
    else if (o.tipo === 'sale') { r.sale += o.monto; if (r.piezas) r.piezas = sacar(r.piezas, o.monto); }
    else { r.ventas += o.total; if (r.piezas) { r.piezas = juntar(r.piezas, piezas(o.recibido)); if (o.recibido > o.total) r.piezas = sacar(r.piezas, o.recibido - o.total); } }
  }
  r.saldo += r.ventas + r.entra - r.sale;
  r.chico = r.piezas ? Math.min(r.saldo, DENOMS.reduce((n, d) => n + (d <= 10000 ? d * (r.piezas[d] || 0) : 0), 0)) : r.saldo;
  return r;
}

function resumen(ventas) {
  const r = { total: 0, num: 0, ganancia: 0, sinCosto: 0, padresNum: 0, padresValor: 0, pagos: {}, productos: new Map(), dias: new Map() };
  for (const v of ventas) {
    if (v.cancelada) continue;
    // Lo que se llevan los Padres se registra, pero no es dinero vendido.
    if (v.pago === 'padres') { r.padresNum++; r.padresValor += totalDe(v.items); continue; }
    r.total += v.total; r.num++;
    r.pagos[v.pago] = (r.pagos[v.pago] || 0) + v.total;
    const k = claveDia(v.at); r.dias.set(k, (r.dias.get(k) || 0) + v.total);
    for (const i of v.items) {
      const imp = importe(i.precio, i.cant);
      if (i.costo > 0) r.ganancia += imp - importe(i.costo, i.cant); else r.sinCosto += imp;
      const x = r.productos.get(i.id) || { nombre: i.nombre, unidad: i.unidad, cant: 0, total: 0, ganancia: 0 };
      x.cant = redondear(x.cant + i.cant); x.total += imp; if (i.costo > 0) x.ganancia += imp - importe(i.costo, i.cant); r.productos.set(i.id, x);
    }
  }
  return r;
}

const TABLAS = ['productos', 'proveedores', 'ventas', 'pedidos', 'movs', 'fotos', 'kv', 'cajas'];

/* ---------- datos para las gráficas ---------- */
const HORA = 3600000;
// Parte un periodo en horas, días o meses y dice con qué periodo anterior se compara.
function periodo(rango, ahora = Date.now()) {
  const d = new Date(ahora), hoy = inicioDia(ahora);
  if (rango === 'hoy' || rango === 'ayer') {
    const k = rango === 'hoy' ? 0 : 1, desde = inicioDia(ahora, k), antes = inicioDia(ahora, k + 1), hora = (t, h) => { const x = new Date(t); x.setHours(h); return x.getTime(); };
    return { tipo: 'hora', desde, hasta: inicioDia(ahora, k - 1), antes, antesHasta: k ? desde : antes + (ahora - hoy), cubos: Array.from({ length: 24 }, (_, h) => ({ h, a: hora(desde, h), b: hora(desde, h + 1), pa: hora(antes, h), pb: hora(antes, h + 1) })) };
  }
  if (rango === 'ano') {
    const mes = k => new Date(d.getFullYear(), d.getMonth() + k, 1).getTime();
    return { tipo: 'mes', desde: mes(-11), hasta: mes(1), antes: 0, antesHasta: 0, cubos: Array.from({ length: 12 }, (_, i) => ({ a: mes(i - 11), b: mes(i - 10) })) };
  }
  const n = rango === 'semana' ? 7 : 30, dia = k => inicioDia(ahora, k);
  return { tipo: 'dia', desde: dia(n - 1), hasta: dia(-1), antes: dia(2 * n - 1), antesHasta: dia(n) + (ahora - hoy), cubos: Array.from({ length: n }, (_, i) => ({ a: dia(n - 1 - i), b: dia(n - 2 - i), pa: dia(2 * n - 1 - i), pb: dia(2 * n - 2 - i) })) };
}
const entre = (ventas, a, b) => ventas.filter(v => v.at >= a && v.at < b);
// Suma de dinero vendido en cada parte del periodo y en la misma parte del periodo anterior.
function serie(ventas, cubos) {
  const r = cubos.map(c => ({ ...c, total: 0, antes: 0, num: 0 }));
  for (const v of ventas) {
    if (v.cancelada || v.pago === 'padres') continue;
    for (const c of r) { if (v.at >= c.a && v.at < c.b) { c.total += v.total; c.num++; break; } if (c.pa !== undefined && v.at >= c.pa && v.at < c.pb) { c.antes += v.total; break; } }
  }
  return r;
}
function porCategoria(productos, catDe) {
  const m = new Map(); for (const [id, x] of productos) { const c = catDe(id); m.set(c, (m.get(c) || 0) + x.total); }
  return m;
}
// Venta promedio por día de la semana y hora en las últimas 4 semanas (lunes = 0).
function mapaHoras(ventas, ahora = Date.now()) {
  const desde = inicioDia(ahora, 28), hasta = inicioDia(ahora), suma = Array.from({ length: 7 }, () => Array(24).fill(0)), dias = new Set(); let primera = hasta;
  for (const v of ventas) {
    if (v.cancelada || v.pago === 'padres' || v.at < desde || v.at >= hasta) continue;
    const d = new Date(v.at); suma[(d.getDay() + 6) % 7][d.getHours()] += v.total; dias.add(claveDia(v.at)); if (v.at < primera) primera = v.at;
  }
  const veces = Array(7).fill(0); for (let k = 28; k >= 1; k--) { const t = inicioDia(ahora, k); if (t >= inicioDia(primera)) veces[(new Date(t).getDay() + 6) % 7]++; }
  return { dias: dias.size, celdas: suma.map((f, i) => f.map(x => veces[i] ? x / veces[i] : 0)) };
}
// Marcas redondas para el eje: 0, 200, 400...
function marcas(max, n = 4) {
  if (!(max > 0)) return [0, 1];
  const b = max / n, p = 10 ** Math.floor(Math.log10(b)), paso = [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= b - 1e-9);
  return Array.from({ length: Math.ceil(max / paso - 1e-9) + 1 }, (_, i) => i * paso);
}

function validarRespaldo(d) {
  if (!d || d.app !== 'leoxxito' || !d.tablas) return 'Ese archivo no es un respaldo de Leoxxito.';
  if (d.tablas.cajas === undefined) d.tablas.cajas = []; // las copias de antes no la traen
  for (const t of TABLAS) if (!Array.isArray(d.tablas[t]) || d.tablas[t].some(x => !x || typeof x.id !== 'string')) return 'El respaldo está incompleto o dañado.';
  if (d.tablas.productos.some(p => typeof p.nombre !== 'string' || !Number.isFinite(p.precio) || !Number.isFinite(p.stock))) return 'El respaldo tiene productos dañados.';
  if (d.tablas.ventas.some(v => !Array.isArray(v.items) || !Number.isFinite(v.at) || !Number.isFinite(v.total))) return 'El respaldo tiene ventas dañadas.';
  if (d.tablas.cajas.some(c => !Array.isArray(c.movs) || !Number.isFinite(c.abre) || !Number.isFinite(c.total))) return 'El respaldo tiene cajas dañadas.';
  if (d.tablas.pedidos.some(v => !Array.isArray(v.items))) return 'El respaldo tiene pedidos dañados.';
  if (d.tablas.fotos.some(f => !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(f.data))) return 'El respaldo tiene fotos dañadas.';
  return '';
}

if (typeof module !== 'undefined') module.exports = { DIA, redondear, leerNumero, aCentavos, importe, totalDe, claveDia, inicioDia, calcularRitmos, diasRestantes, estadoDe, sugerir, billetes, desglosar, resumen, periodo, entre, serie, porCategoria, mapaHoras, marcas, DENOMS, piezas, piezasChicas, dar, sacar, cuentaCaja, validarRespaldo, TABLAS };
