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
// descontando lo que hay y lo que ya viene en camino, en cajas completas.
function sugerir(p, ritmo = 0, cubrir = 7, enCamino = 0) {
  const meta = p.min + Math.max(ritmo * cubrir, p.min, 1);
  const falta = meta - Math.max(0, p.stock) - enCamino;
  if (falta <= 0) return 0;
  const caja = p.caja > 1 ? p.caja : 1;
  return Math.ceil(redondear(falta) / caja) * caja;
}

function enCaminoDe(pedidos) {
  const m = new Map();
  for (const o of pedidos) if (o.estado === 'pendiente') for (const i of o.items) m.set(i.id, (m.get(i.id) || 0) + i.cant);
  return m;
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

function resumen(ventas) {
  const r = { total: 0, num: 0, ganancia: 0, sinCosto: 0, pagos: {}, productos: new Map(), dias: new Map() };
  for (const v of ventas) {
    if (v.cancelada) continue;
    r.total += v.total; r.num++;
    r.pagos[v.pago] = (r.pagos[v.pago] || 0) + v.total;
    const k = claveDia(v.at); r.dias.set(k, (r.dias.get(k) || 0) + v.total);
    for (const i of v.items) {
      const imp = importe(i.precio, i.cant);
      if (i.costo > 0) r.ganancia += imp - importe(i.costo, i.cant); else r.sinCosto += imp;
      const x = r.productos.get(i.id) || { nombre: i.nombre, unidad: i.unidad, cant: 0, total: 0 };
      x.cant = redondear(x.cant + i.cant); x.total += imp; r.productos.set(i.id, x);
    }
  }
  return r;
}

const TABLAS = ['productos', 'proveedores', 'ventas', 'pedidos', 'movs', 'fotos', 'kv'];
function validarRespaldo(d) {
  if (!d || d.app !== 'leoxxito' || !d.tablas) return 'Ese archivo no es un respaldo de Leoxxito.';
  for (const t of TABLAS) if (!Array.isArray(d.tablas[t]) || d.tablas[t].some(x => !x || typeof x.id !== 'string')) return 'El respaldo está incompleto o dañado.';
  if (d.tablas.productos.some(p => typeof p.nombre !== 'string' || !Number.isFinite(p.precio) || !Number.isFinite(p.stock))) return 'El respaldo tiene productos dañados.';
  if (d.tablas.ventas.some(v => !Array.isArray(v.items) || !Number.isFinite(v.at) || !Number.isFinite(v.total))) return 'El respaldo tiene ventas dañadas.';
  if (d.tablas.pedidos.some(v => !Array.isArray(v.items))) return 'El respaldo tiene pedidos dañados.';
  if (d.tablas.fotos.some(f => !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(f.data))) return 'El respaldo tiene fotos dañadas.';
  return '';
}

if (typeof module !== 'undefined') module.exports = { DIA, redondear, leerNumero, aCentavos, importe, totalDe, claveDia, inicioDia, calcularRitmos, diasRestantes, estadoDe, sugerir, enCaminoDe, billetes, desglosar, resumen, validarRespaldo, TABLAS };
