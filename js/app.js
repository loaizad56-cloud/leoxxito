/* Leoxxito: pantallas y acciones. */
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
const plano = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

const CATS = ['Papitas', 'Refrescos', 'Helados', 'Maruchan', 'Dulces'];
const TINTES = ['#ffe9a8', '#cfe6ff', '#ffd6e4', '#ffd9bf', '#e2dbff', '#cdeede', '#e6e8ec', '#f1e0c9'];
const AJUSTES = { moneda: 'MXN', lada: '52', cubrir: 7, aviso: 3 };
const PAGOS = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia' };

// Estado en memoria: por eso la app responde al instante.
const S = {
  productos: new Map(), provs: new Map(), ventas: [], pedidos: [], fotos: new Map(),
  aj: { ...AJUSTES }, ticket: [], borrador: {}, cats: [], ejemplo: false, respaldo: 0, visto: '',
  vista: 'vender', cat: '', busca: '', inv: 'todos', buscaInv: '', ped: 'pedir', rango: 'hoy', ritmos: new Map(),
};

/* ---------- formato ---------- */
let fDinero, fCorto;
const prepararFormato = () => {
  fDinero = new Intl.NumberFormat('es-MX', { style: 'currency', currency: S.aj.moneda, currencyDisplay: 'narrowSymbol' });
  fCorto = new Intl.NumberFormat('es-MX', { style: 'currency', currency: S.aj.moneda, currencyDisplay: 'narrowSymbol', minimumFractionDigits: 0, maximumFractionDigits: 0 });
};
const $$ = c => (c % 100 ? fDinero : fCorto).format(c / 100);
const fNum = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 3 });
const cant = (n, u) => fNum.format(n) + (u === 'kg' ? ' kg' : '');
const fHora = new Intl.DateTimeFormat('es-MX', { hour: 'numeric', minute: '2-digit' });
const fDia = new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short' });
const fFecha = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long' });

/* ---------- iconos ---------- */
const TRAZOS = {
  vender: '<path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
  inventario: '<path d="M4 5v15M20 5v15M4 12h16M4 19h16"/><path d="M7 8h4v4H7zM14 14h3v5h-3z"/>',
  pedidos: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7z"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  ventas: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  campana: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
  lupa: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
  mas: '<path d="M12 5v14M5 12h14"/>', menos: '<path d="M5 12h14"/>', cerrar: '<path d="m6 6 12 12M18 6 6 18"/>',
  camara: '<path d="M4 8h4l1.5-2.5h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.2"/>',
  borrar: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${TRAZOS[n]}</svg>`;

/* ---------- consultas ---------- */
const activos = () => [...S.productos.values()].filter(p => p.activo);
const ritmo = p => S.ritmos.get(p.id) || 0;
const estado = p => estadoDe(p, ritmo(p), S.aj.aviso);
const recalcular = () => { S.ritmos = calcularRitmos(S.ventas); };
const catsUsadas = () => {
  const usadas = new Set(activos().map(p => p.cat)), orden = [...CATS, ...S.cats];
  return [...new Set([...orden.filter(c => usadas.has(c)), ...[...usadas].sort()])];
};
const todasCats = () => [...new Set([...CATS, ...S.cats, ...catsUsadas()])];
const tinte = c => { const i = todasCats().indexOf(c); return TINTES[(i < 0 ? 6 : i) % TINTES.length]; };
const ventasHoy = () => { const t = inicioDia(); return S.ventas.filter(v => v.at >= t); };
const porAgotarse = () => activos().filter(p => estado(p) !== 'ok').sort((a, b) => a.stock - b.stock || diasRestantes(a, ritmo(a)) - diasRestantes(b, ritmo(b)));
const nomProv = id => S.provs.get(id)?.nombre || 'Sin proveedor';
const motivo = p => {
  if (p.stock < 0) return `Vendiste ${cant(-p.stock, p.unidad)} de más, revisa el conteo`;
  if (p.stock === 0) return 'Agotado';
  const d = diasRestantes(p, ritmo(p)), q = `${p.unidad === 'kg' || p.stock !== 1 ? 'Quedan' : 'Queda'} ${cant(p.stock, p.unidad)}`;
  return d < 30 ? `${q}, alcanza ${d < 1 ? 'menos de un día' : 'para ' + plural(Math.floor(d), 'día', 'días')}` : q;
};

/* ---------- guardar ---------- */
const kv = (id, v) => DB.guardar({ kv: [{ id, v }] }).catch(fallo);
const fallo = e => { console.error(e); toast('No se pudo guardar. Revisa el espacio libre del iPad y vuelve a intentarlo.', null, 'mal'); };
let ocupado = false;
// Evita registros dobles si se toca dos veces el mismo botón.
async function unaVez(fn) { if (ocupado) return; ocupado = true; try { return await fn(); } catch (e) { fallo(e); } finally { ocupado = false; } }

// Cambia existencias dejando rastro. deltas: [{id, d}]
function mover(deltas, tipo, ref = '') {
  const productos = [], movs = [], at = Date.now();
  for (const { id, d, costo } of deltas) {
    const p = S.productos.get(id); if (!p || (!d && costo === undefined)) continue;
    const n = { ...p, stock: redondear(p.stock + d) };
    if (costo > 0) n.costo = costo;
    productos.push(n);
    if (d) movs.push({ id: uid(), at, prod: id, tipo, delta: d, queda: n.stock, ref });
  }
  return { productos, movs };
}
const aplicar = ps => ps.forEach(p => S.productos.set(p.id, p));

async function cargar() {
  const [ps, vs, ventas, pedidos, fotos, k] = await Promise.all([DB.todo('productos'), DB.todo('proveedores'), DB.ventasDesde(inicioDia(Date.now(), 62)), DB.todo('pedidos'), DB.todo('fotos'), DB.todo('kv')]);
  S.productos = new Map(ps.map(p => [p.id, p])); S.provs = new Map(vs.map(p => [p.id, p]));
  S.ventas = ventas.sort((a, b) => a.at - b.at); S.pedidos = pedidos.sort((a, b) => b.at - a.at);
  S.fotos = new Map(fotos.map(f => [f.id, f.data]));
  const m = Object.fromEntries(k.map(x => [x.id, x.v]));
  S.aj = { ...AJUSTES, ...m.ajustes }; S.ticket = (m.ticket || []).filter(i => S.productos.get(i.id)?.activo);
  S.borrador = m.borrador || {}; S.cats = m.cats || []; S.ejemplo = !!m.ejemplo; S.respaldo = m.respaldo || 0; S.visto = m.visto || ''; S.iniciada = !!m.iniciada || ps.length > 0;
  prepararFormato(); recalcular();
}

/* ---------- avisos ---------- */
const puedeAvisar = () => !DB.PRUEBA && 'Notification' in window && 'serviceWorker' in navigator;
function insignia() {
  const n = porAgotarse().length;
  try { if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch { }
}
async function notificar(titulo, body) {
  if (!puedeAvisar() || Notification.permission !== 'granted') return;
  try { const r = await navigator.serviceWorker.ready; await r.showNotification(titulo, { body, tag: 'existencias', renotify: true, icon: 'icons/icono-192.png', badge: 'icons/icono-192.png' }); } catch (e) { console.warn(e); }
}
function avisarCambios(antes) {
  const nuevos = [];
  for (const [id, e] of antes) { const p = S.productos.get(id), h = estado(p); if (h !== e && h !== 'ok') nuevos.push(p); }
  insignia();
  if (!nuevos.length) return;
  const t = nuevos.length === 1 ? (nuevos[0].stock <= 0 ? `Se acabó: ${nuevos[0].nombre}` : `Se está acabando: ${nuevos[0].nombre}`) : `${nuevos.length} productos se están acabando`;
  notificar(t, nuevos.map(p => nuevos.length === 1 ? motivo(p) : `${p.nombre}: ${cant(Math.max(0, p.stock), p.unidad)}`).join('\n'));
  toast(t, ['Ver', 'avisos'], 'aviso');
}
function avisoDelDia() {
  const hoy = claveDia(Date.now()); if (S.visto === hoy || S.ejemplo) return;
  S.visto = hoy; kv('visto', hoy);
  const l = porAgotarse(); if (!l.length) return;
  notificar(`${plural(l.length, 'producto por surtir', 'productos por surtir')}`, l.slice(0, 4).map(p => p.nombre).join(', '));
}

/* ---------- toasts y hojas ---------- */
function toast(txt, accion, clase = '') {
  const d = document.createElement('div'); d.className = 'toast ' + clase;
  d.innerHTML = `<span>${esc(txt)}</span>${accion ? `<button data-a="${accion[1]}" data-v="${esc(accion[2] || '')}">${esc(accion[0])}</button>` : ''}`;
  const c = $('#toasts'); while (c.children.length > 1) c.firstChild.remove();
  c.append(d); setTimeout(() => d.remove(), accion ? 7000 : 3500);
}
const hoja = $('#hoja');
function abrirHoja(titulo, cuerpo, pie = '', clase = '') {
  hoja.className = clase;
  hoja.innerHTML = `<header><h2 id="hoja-titulo" tabindex="-1">${esc(titulo)}</h2><button class="redondo" data-a="cerrar" aria-label="Cerrar">${ico('cerrar')}</button></header><div class="cuerpo">${cuerpo}</div>${pie ? `<footer>${pie}</footer>` : ''}`;
  if (!hoja.open) hoja.showModal();
  $('#hoja-titulo').focus();
}
const cerrarHoja = () => { if (hoja.open) hoja.close(); };
hoja.addEventListener('click', e => { if (e.target === hoja) cerrarHoja(); });
let trasConfirmar = null;
function confirmar(titulo, texto, boton, fn) {
  trasConfirmar = fn;
  abrirHoja(titulo, `<p class="texto">${esc(texto)}</p>`, `<button class="btn" data-a="cerrar">No, volver</button><button class="btn fuerte" data-a="confirmado">${esc(boton)}</button>`, 'chica');
}

/* ---------- menú ---------- */
function pintarMenu() {
  const bajos = porAgotarse().length, camino = S.pedidos.filter(p => p.estado === 'pendiente').length;
  const b = (id, t, n = 0) => `<button data-a="ir" data-v="${id}" ${S.vista === id ? 'aria-current="page"' : ''}>${ico(id)}<span>${t}</span>${n ? `<b aria-label="${n} pendientes">${n}</b>` : ''}</button>`;
  $('#menu').innerHTML = `<div class="marca" aria-hidden="true"><i>L</i></div>${b('vender', 'Vender')}${b('ventas', 'Ventas')}${b('inventario', 'Inventario')}${b('pedidos', 'Pedidos', camino)}
    <button class="campana" data-a="avisos">${ico('campana')}<span>Avisos</span>${bajos ? `<b class="alerta" aria-label="${bajos} productos por surtir">${bajos}</b>` : ''}</button>${b('ajustes', 'Ajustes')}`;
}

/* ---------- vender ---------- */
function listaVender() {
  const q = plano(S.busca.trim());
  let l = activos();
  if (q) return l.filter(p => plano(p.nombre + ' ' + p.cat).includes(q) || (p.codigo && p.codigo === S.busca.trim())).sort((a, b) => ritmo(b) - ritmo(a));
  if (S.cat) l = l.filter(p => p.cat === S.cat);
  // Lo que más se vende aparece primero.
  return l.sort((a, b) => ritmo(b) - ritmo(a) || a.nombre.localeCompare(b.nombre, 'es'));
}
const enTicket = id => S.ticket.find(i => i.id === id)?.cant || 0;
function ficha(p) {
  const n = enTicket(p.id), queda = redondear(p.stock - n), e = estado(p), f = S.fotos.get(p.id);
  return `<button class="ficha ${f ? 'con-foto' : ''} ${e}" style="--t:${tinte(p.cat)}" data-a="agregar" data-v="${esc(p.id)}">
    ${f ? `<img src="${esc(f)}" alt="" loading="lazy">` : ''}<span class="nombre">${esc(p.nombre)}</span>
    <span class="abajo"><strong>${$$(p.precio)}${p.unidad === 'kg' ? '<small>/kg</small>' : ''}</strong><span class="quedan">${queda <= 0 ? 'Agotado' : e === 'bajo' ? 'Quedan ' + cant(queda, p.unidad) : cant(queda, p.unidad)}</span></span>
    ${n ? `<b class="cuantos">${cant(n, p.unidad)}</b>` : ''}</button>`;
}
function pintarFichas() {
  const l = listaVender(), g = $('#fichas'); if (!g) return;
  const nuevo = `<button class="ficha nueva" data-a="nuevo" data-v="${esc(S.busca.trim())}">${ico('mas')}<span>${S.busca.trim() && !l.length ? `Agregar «${esc(S.busca.trim())}»` : 'Producto nuevo'}</span></button>`;
  g.innerHTML = l.map(ficha).join('') + nuevo;
}
function pintarFicha(id) {
  const b = $(`#fichas [data-v="${CSS.escape(id)}"]`), p = S.productos.get(id);
  if (b && p) b.outerHTML = ficha(p);
}
const colorBillete = c => S.aj.moneda === 'MXN' && [2000, 5000, 10000, 20000, 50000, 100000].includes(c) ? ` b${c / 100}` : '';
function pintarTicket() {
  const t = $('#ticket'); if (!t) return;
  const total = totalDe(S.ticket), n = S.ticket.length, b = $('#barra');
  if (b) { b.hidden = !n; b.innerHTML = `<span>Cobrar (${n})</span><strong>${$$(total)}</strong>`; }
  t.classList.toggle('hecha', !n && !!S.hecha);
  if (!n && S.hecha) return pintarHecha(t);
  const y = $('ul', t)?.scrollTop || 0;
  t.innerHTML = `<header><h2>Venta actual</h2>${n ? '<button class="enlace" data-a="vaciar">Vaciar</button>' : ''}<button class="redondo solo-chico" data-a="ver-ticket" aria-label="Cerrar venta actual">${ico('cerrar')}</button></header>
    <ul>${S.ticket.map(i => {
    const p = S.productos.get(i.id), falta = i.cant > p.stock;
    return `<li><span class="nom">${esc(i.nombre)}</span><strong>${$$(importe(i.precio, i.cant))}</strong>
      <small>${$$(i.precio)}${i.unidad === 'kg' ? ' por kg' : ' c/u'}${falta ? `<em>${p.stock > 0 ? 'Solo hay ' + cant(p.stock, p.unidad) : 'Sin existencias'}</em>` : ''}</small>
      <div class="paso"><button data-a="menos" data-v="${esc(i.id)}" aria-label="Quitar uno de ${esc(i.nombre)}">${ico('menos')}</button><button class="num" data-a="cantidad" data-v="${esc(i.id)}" aria-label="Cambiar cantidad de ${esc(i.nombre)}">${cant(i.cant, i.unidad)}</button><button data-a="mas" data-v="${esc(i.id)}" aria-label="Agregar uno de ${esc(i.nombre)}">${ico('mas')}</button></div></li>`;
  }).join('') || '<li class="vacio">Toca un producto para empezar la venta.</li>'}</ul>
    <div class="suma ${n ? '' : 'cero'}"><span>Total</span><strong>${$$(total)}</strong></div>
    ${n ? `<p class="pregunta">¿Con cuánto paga?</p><div class="pagos"><button data-a="paga" data-v="${total}"><strong>Exacto</strong><small>Sin cambio</small></button>${billetes(total).map(c => `<button class="billete${colorBillete(c)}" data-a="paga" data-v="${c}"><strong>${$$(c)}</strong><small>Cambio ${$$(c - total)}</small></button>`).join('')}<button data-a="cobrar"><strong>Otra</strong><small>Teclado</small></button></div>
    <div class="pagos dos-col"><button data-a="paga-con" data-v="tarjeta">Tarjeta</button><button data-a="paga-con" data-v="transferencia">Transferencia</button></div>` : ''}`;
  $('ul', t).scrollTop = y;
}
// Al cobrar, el cambio se queda en grande hasta que empieza la siguiente venta.
function pintarHecha(t) {
  const v = S.hecha, c = v.recibido - v.total, d = c && S.aj.moneda === 'MXN' ? desglosar(c) : [];
  t.innerHTML = `<div class="resultado" role="status"><span>${c ? 'Da de cambio' : v.pago === 'efectivo' ? 'Pago exacto' : 'Cobrado con ' + PAGOS[v.pago].toLowerCase()}</span><strong style="--n:${$$(c || v.total).length}">${$$(c || v.total)}</strong>
    ${c ? `<p>Total ${$$(v.total)}, pagó con ${$$(v.recibido)}</p>` : `<p>${v.pago === 'efectivo' ? 'No hay que dar cambio' : 'Venta registrada'}</p>`}
    ${d.length ? `<ul aria-label="Cómo dar el cambio">${d.map(([x, k]) => `<li class="${x >= 2000 ? 'billete' + colorBillete(x) : 'moneda'}"><b>${$$(x)}</b>${k > 1 ? `<span>× ${k}</span>` : ''}</li>`).join('')}</ul>` : ''}</div>
    <button class="btn" data-a="deshacer-venta" data-v="${esc(v.id)}">Corregir esta venta</button><button class="btn blanco" data-a="nueva-venta">Nueva venta</button>`;
}
function vistaVender() {
  const h = resumen(ventasHoy()), cats = catsUsadas();
  if (S.cat && !cats.includes(S.cat)) S.cat = '';
  $('#vista').innerHTML = `<div class="vender"><section class="catalogo">
    <div class="arriba"><label class="busca">${ico('lupa')}<input id="busca" type="search" placeholder="Buscar o escanear" value="${esc(S.busca)}" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="Buscar producto"></label>
    <button class="hoy" data-a="ir" data-v="ventas"><span>Hoy has vendido</span><strong>${$$(h.total)}</strong></button></div>
    <div class="cats" role="group" aria-label="Categorías">${['', ...cats].map(c => `<button data-a="cat" data-v="${esc(c)}" aria-pressed="${S.cat === c}" ${c ? `style="--t:${tinte(c)}"` : ''}>${esc(c || 'Todo')}</button>`).join('')}</div>
    <div class="fichas" id="fichas"></div></section>
    <aside class="ticket" id="ticket" aria-label="Venta actual"></aside><button id="barra" class="barra" data-a="ver-ticket" hidden></button></div>`;
  pintarFichas(); pintarTicket();
}
let guardaTicket;
function cambiarTicket(id, n, absoluto = false) {
  const p = S.productos.get(id); if (!p) return;
  S.hecha = null;
  const i = S.ticket.find(x => x.id === id), nueva = redondear(absoluto ? n : (i?.cant || 0) + n);
  if (nueva <= 0) S.ticket = S.ticket.filter(x => x.id !== id);
  else if (i) i.cant = nueva;
  else S.ticket.push({ id, nombre: p.nombre, cant: nueva, precio: p.precio, costo: p.costo, unidad: p.unidad });
  clearTimeout(guardaTicket); guardaTicket = setTimeout(() => kv('ticket', S.ticket), 250);
  pintarFicha(id); pintarTicket();
  if (!i && nueva > 0) $('#ticket ul')?.lastElementChild?.scrollIntoView({ block: 'nearest' });
}
function agregar(id) {
  const p = S.productos.get(id); if (!p) return;
  if (p.unidad === 'kg' && !enTicket(id)) return hojaCantidad(id);
  cambiarTicket(id, 1);
}
function hojaCantidad(id) {
  const p = S.productos.get(id), n = enTicket(id);
  abrirHoja(p.nombre, `<form id="f-cant" data-v="${esc(id)}"><label class="campo grande"><span>${p.unidad === 'kg' ? 'Kilos' : 'Cantidad'}</span><input name="cant" inputmode="decimal" value="${n || ''}" placeholder="${p.unidad === 'kg' ? '0.250' : '1'}" autocomplete="off"></label>
    ${p.unidad === 'kg' ? `<div class="rapidos">${[.1, .25, .5, 1].map(k => `<button type="button" data-a="poner" data-v="${k}">${cant(k, 'kg')}</button>`).join('')}</div>` : ''}</form>`,
    `<button class="btn fuerte" form="f-cant">Poner en la venta</button>`, 'chica');
  const c = $('#f-cant input'); c.focus(); c.select();
}

/* ---------- cobrar ---------- */
let cobro = '';
const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'borrar'];
// Teclado propio: más grande que el del iPad y no tapa la pantalla.
function hojaCobrar() {
  if (!S.ticket.length) return;
  cobro = '';
  abrirHoja(`Cobrar ${$$(totalDe(S.ticket))}`, `<div class="cuentas"><div><span>Paga con</span><strong id="recibido"></strong></div><div id="cambio" aria-live="polite"></div></div>
    <div class="teclado-num" id="teclado">${TECLAS.map(k => `<button data-a="tecla" data-v="${k}" ${k === 'borrar' ? 'aria-label="Borrar"' : ''}>${k === 'borrar' ? '⌫' : k}</button>`).join('')}</div>`,
    `<button class="btn rosa ancho" id="registrar" data-a="registrar">Registrar venta</button>`, 'chica');
  pintarCambio();
}
function tecla(k) {
  if (k === 'borrar') cobro = cobro.slice(0, -1);
  else if (k === '.' ? !cobro.includes('.') : !/\.\d\d$/.test(cobro) && cobro.replace(/\D/g, '').length < 7) cobro = (cobro === '0' && k !== '.' ? '' : cobro || (k === '.' ? '0' : '')) + k;
  pintarCambio();
}
function pintarCambio() {
  const total = totalDe(S.ticket), r = cobro ? Math.round(Number(cobro) * 100) : 0, d = r - total;
  $('#recibido').textContent = '$' + (cobro || '0'); $('#registrar').disabled = d < 0;
  $('#cambio').className = d < 0 ? 'falta' : ''; $('#cambio').innerHTML = `<span>${d < 0 ? 'Faltan' : 'Cambio'}</span><strong>${$$(Math.abs(d))}</strong>`;
}
const registrarVenta = (pago, recibido) => unaVez(async () => {
  const items = S.ticket.map(i => ({ ...i })), total = totalDe(items); if (!items.length || !(recibido >= total)) return;
  const v = { id: uid(), at: Date.now(), items, total, pago, recibido, cancelada: false };
  const antes = items.map(i => [i.id, estado(S.productos.get(i.id))]);
  const c = mover(items.map(i => ({ id: i.id, d: -i.cant })), 'venta', v.id);
  clearTimeout(guardaTicket);
  await DB.guardar({ ventas: [v], productos: c.productos, movs: c.movs, kv: [{ id: 'ticket', v: [] }] });
  aplicar(c.productos); S.ventas.push(v); S.ticket = []; S.busca = ''; S.hecha = v; S.hechaEn = performance.now(); recalcular();
  const abierto = $('#ticket')?.classList.contains('abierto'), y = $('#fichas')?.scrollTop || 0;
  cerrarHoja(); pintar(); if (abierto) $('#ticket')?.classList.add('abierto'); if ($('#fichas')) $('#fichas').scrollTop = y;
  avisarCambios(antes);
});
// Un doble toque al cobrar no debe activar los botones que aparecen después.
const recienCobrada = () => performance.now() - S.hechaEn < 600;
const cancelarVenta = (id, corregir) => unaVez(async () => {
  const v = S.ventas.find(x => x.id === id); if (!v || v.cancelada) return;
  const n = { ...v, cancelada: true }, c = mover(v.items.map(i => ({ id: i.id, d: i.cant })), 'cancelación', id);
  await DB.guardar({ ventas: [n], productos: c.productos, movs: c.movs });
  aplicar(c.productos); S.ventas[S.ventas.indexOf(v)] = n; recalcular(); insignia(); if (S.hecha?.id === id) S.hecha = null;
  if (corregir && !S.ticket.length) { S.ticket = v.items.filter(i => S.productos.get(i.id)?.activo).map(i => ({ ...i })); kv('ticket', S.ticket); }
  const abierto = $('#ticket')?.classList.contains('abierto'); cerrarHoja(); pintar(); if (corregir && abierto) $('#ticket')?.classList.add('abierto');
  toast(corregir ? 'Venta anulada. Corrige y vuelve a cobrar.' : 'Venta cancelada. Los productos volvieron al inventario.');
});

/* ---------- ventas ---------- */
const RANGOS = { hoy: 'Hoy', ayer: 'Ayer', semana: '7 días', mes: '30 días' };
function ventasDe(r) {
  const h = inicioDia();
  if (r === 'hoy') return S.ventas.filter(v => v.at >= h);
  if (r === 'ayer') { const a = inicioDia(Date.now(), 1); return S.ventas.filter(v => v.at >= a && v.at < h); }
  const d = inicioDia(Date.now(), r === 'semana' ? 6 : 29); return S.ventas.filter(v => v.at >= d);
}
function vistaVentas() {
  const l = ventasDe(S.rango), r = resumen(l), varios = S.rango === 'semana' || S.rango === 'mes';
  const prev = S.rango === 'hoy' ? resumen(ventasDe('ayer').filter(v => v.at < inicioDia(Date.now(), 1) + (Date.now() - inicioDia()))) : null;
  const dif = prev && prev.total ? r.total - prev.total : 0;
  const top = [...r.productos.values()].sort((a, b) => b.total - a.total).slice(0, 8), max = top[0]?.total || 1;
  let barras = '';
  if (varios) {
    const n = S.rango === 'semana' ? 7 : 30, ds = Array.from({ length: n }, (_, k) => { const t = inicioDia(Date.now(), n - 1 - k); return [t, r.dias.get(claveDia(t)) || 0]; }), m = Math.max(...ds.map(d => d[1]), 1);
    barras = `<section class="bloque"><h3>Venta por día</h3><div class="barras n${n}">${ds.map(([t, v], k) => `<div title="${esc(fDia.format(t))}: ${$$(v)}"><span>${n === 7 ? fCorto.format(v / 100) : ''}</span><i style="height:calc((100% - 46px) * ${(v / m).toFixed(3)})"></i><small>${n === 7 ? esc(new Intl.DateTimeFormat('es-MX', { weekday: 'short' }).format(t)) : (k % 5 === 4 ? new Date(t).getDate() : '')}</small></div>`).join('')}</div></section>`;
  }
  $('#vista').innerHTML = `<div class="pagina"><header class="titulo"><h1>Ventas</h1><div class="segmento" role="group" aria-label="Periodo">${Object.entries(RANGOS).map(([k, t]) => `<button data-a="rango" data-v="${k}" aria-pressed="${S.rango === k}">${t}</button>`).join('')}</div></header>
    <section class="vendido"><div><span>${{ hoy: 'Hoy vendiste', ayer: 'Ayer vendiste', semana: 'En 7 días vendiste', mes: 'En 30 días vendiste' }[S.rango]}</span><strong>${$$(r.total)}</strong>${dif ? `<p>${$$(Math.abs(dif))} ${dif > 0 ? 'más' : 'menos'} que ayer a esta hora</p>` : ''}</div>
    <dl><div><dt>Ventas</dt><dd>${r.num}</dd></div><div><dt>Promedio por venta</dt><dd>${$$(r.num ? Math.round(r.total / r.num / 10) * 10 : 0)}</dd></div><div><dt>Ganancia estimada</dt><dd>${$$(r.ganancia)}</dd></div>${Object.entries(PAGOS).filter(([k]) => r.pagos[k]).map(([k, t]) => `<div><dt>En ${t.toLowerCase()}</dt><dd>${$$(r.pagos[k])}</dd></div>`).join('')}</dl></section>
    ${r.sinCosto ? `<p class="nota">La ganancia no incluye ${$$(r.sinCosto)} de productos sin costo registrado.</p>` : ''}${barras}
    <div class="dos"><section class="bloque"><h3>Lo que más se vendió</h3>${top.length ? `<ol class="top">${top.map(t => `<li><span>${esc(t.nombre)}</span><small>${cant(t.cant, t.unidad)}</small><strong>${$$(t.total)}</strong><i style="width:${(t.total / max * 100).toFixed(1)}%"></i></li>`).join('')}</ol>` : '<p class="vacio">Aquí verás tus productos más vendidos.</p>'}</section>
    <section class="bloque"><h3>Cada venta</h3>${l.length ? `<ul class="lista">${[...l].reverse().slice(0, 150).map(v => `<li><button data-a="ver-venta" data-v="${esc(v.id)}" class="${v.cancelada ? 'cancelada' : ''}"><span>${varios ? esc(fDia.format(v.at)) + ', ' : ''}${esc(fHora.format(v.at))}<small>${esc(v.items.map(i => (i.cant !== 1 ? cant(i.cant, i.unidad) + ' ' : '') + i.nombre).join(', '))}</small></span><strong>${v.cancelada ? 'Cancelada' : $$(v.total)}</strong></button></li>`).join('')}</ul>${l.length > 150 ? `<p class="nota">Se muestran las 150 más recientes de ${l.length}. El total sí las incluye todas.</p>` : ''}` : '<p class="vacio">Todavía no hay ventas en este periodo.</p>'}</section></div></div>`;
}
function hojaVenta(id) {
  const v = S.ventas.find(x => x.id === id); if (!v) return;
  abrirHoja($$(v.total), `<p class="texto">${esc(fDia.format(v.at))}, ${esc(fHora.format(v.at))}. ${esc(PAGOS[v.pago])}${v.recibido > v.total ? `, cambio de ${$$(v.recibido - v.total)}` : ''}.${v.cancelada ? ' Venta cancelada.' : ''}</p>
    <ul class="renglones">${v.items.map(i => `<li><span>${esc(i.nombre)}</span><small>${cant(i.cant, i.unidad)} × ${$$(i.precio)}</small><strong>${$$(importe(i.precio, i.cant))}</strong></li>`).join('')}</ul>`,
    v.cancelada ? '' : `<button class="btn" data-a="cancelar-venta" data-v="${esc(id)}">Cancelar esta venta</button>`, 'chica');
}

/* ---------- inventario ---------- */
function pintarInventario() {
  const q = plano(S.buscaInv.trim());
  let l = activos().filter(p => S.inv === 'todos' || (S.inv === 'bajo' ? estado(p) === 'bajo' : estado(p) === 'agotado'));
  if (q) l = l.filter(p => plano(p.nombre + ' ' + p.cat).includes(q) || p.codigo === S.buscaInv.trim());
  const orden = todasCats(); l.sort((a, b) => orden.indexOf(a.cat) - orden.indexOf(b.cat) || a.nombre.localeCompare(b.nombre, 'es'));
  let cat = null;
  $('#inv').innerHTML = l.map(p => {
    const e = estado(p), d = diasRestantes(p, ritmo(p)), sep = p.cat !== cat ? `<li class="grupo"><i style="--t:${tinte(p.cat)}"></i>${esc(p.cat)}</li>` : ''; cat = p.cat;
    return sep + `<li class="prod"><button class="abre" data-a="editar" data-v="${esc(p.id)}"><span>${esc(p.nombre)}</span><small>${$$(p.precio)}${p.unidad === 'kg' ? ' por kg' : ''}</small></button>
      <span class="alcanza">${p.stock > 0 && d < 60 ? (d < 1 ? 'Menos de un día' : 'Para ' + plural(Math.floor(d), 'día', 'días')) : ''}</span><span class="chip ${e}">${{ ok: '', bajo: 'Por acabarse', agotado: 'Agotado' }[e]}</span>
      <button class="existencia ${e}" data-a="contar" data-v="${esc(p.id)}" aria-label="Cambiar existencias de ${esc(p.nombre)}, hay ${cant(p.stock, p.unidad)}">${cant(p.stock, p.unidad)}</button></li>`;
  }).join('') || `<li class="vacio">${activos().length ? 'Ningún producto en esta lista.' : 'Agrega tu primer producto con nombre y precio. Lo demás puede esperar.'}</li>`;
}
function vistaInventario() {
  const t = activos(), b = t.filter(p => estado(p) === 'bajo').length, a = t.filter(p => estado(p) === 'agotado').length, valor = t.reduce((s, p) => s + importe(p.costo || 0, Math.max(0, p.stock)), 0);
  $('#vista').innerHTML = `<div class="pagina"><header class="titulo"><h1>Inventario</h1><button class="btn fuerte" data-a="nuevo">${ico('mas')}Agregar producto</button></header>
    <div class="filtros"><div class="segmento" role="group" aria-label="Mostrar">${[['todos', 'Todos', t.length], ['bajo', 'Por acabarse', b], ['agotado', 'Agotados', a]].map(([k, n, c]) => `<button data-a="inv" data-v="${k}" aria-pressed="${S.inv === k}">${n} <small>${c}</small></button>`).join('')}</div>
    <label class="busca">${ico('lupa')}<input id="busca-inv" type="search" placeholder="Buscar" value="${esc(S.buscaInv)}" autocomplete="off" aria-label="Buscar en inventario"></label></div>
    <ul class="inventario" id="inv"></ul>${valor ? `<p class="nota">Tienes ${$$(valor)} en mercancía, a precio de costo.</p>` : ''}</div>`;
  pintarInventario();
}
function hojaContar(id) {
  const p = S.productos.get(id);
  abrirHoja(p.nombre, `<p class="texto">La app tiene registrado: ${cant(p.stock, p.unidad)}.</p><form id="f-contar" data-v="${esc(id)}">
    <div class="segmento" role="group"><button type="button" data-a="modo-contar" data-v="llegaron" aria-pressed="true">Llegaron más</button><button type="button" data-a="modo-contar" data-v="hay" aria-pressed="false">Conté y hay</button><button type="button" data-a="modo-contar" data-v="merma" aria-pressed="false">Se perdieron</button></div>
    <label class="campo grande"><span>${p.unidad === 'kg' ? 'Kilos' : 'Piezas'}</span><input name="n" inputmode="decimal" autocomplete="off" placeholder="0"></label><input type="hidden" name="modo" value="llegaron"></form>`,
    `<button class="btn fuerte" form="f-contar">Guardar existencias</button>`, 'chica');
  $('#f-contar [name=n]').focus();
}
const guardarConteo = f => unaVez(async () => {
  const p = S.productos.get(f.dataset.v), n = leerNumero(f.n.value);
  if (!(n >= 0)) return toastEnHoja('Escribe un número, por ejemplo 12.');
  const d = redondear({ llegaron: n, hay: n - p.stock, merma: -n }[f.modo.value]);
  const antes = [[p.id, estado(p)]], c = mover([{ id: p.id, d }], { llegaron: 'entrada', hay: 'conteo', merma: 'merma' }[f.modo.value]);
  await DB.guardar({ productos: c.productos, movs: c.movs }); aplicar(c.productos); cerrarHoja(); pintar();
  toast(`${p.nombre}: ahora hay ${cant(S.productos.get(p.id).stock, p.unidad)}`, null, 'bien'); avisarCambios(antes);
});
function toastEnHoja(t) { let e = $('.error', hoja); if (!e) { e = document.createElement('p'); e.className = 'error'; e.setAttribute('role', 'alert'); $('.cuerpo', hoja).append(e); } e.textContent = t; e.scrollIntoView({ block: 'nearest' }); }

/* ---------- producto ---------- */
let fotoNueva; // undefined: sin cambios, '' quitar, data: nueva
function hojaProducto(id, inicial = {}) {
  const p = id ? S.productos.get(id) : { nombre: '', cat: S.cat || inicial.cat || '', precio: 0, costo: 0, stock: '', min: '', unidad: 'pza', codigo: '', prov: inicial.prov || '', caja: '', ...inicial };
  fotoNueva = undefined; const pesos = c => c ? String(c / 100) : '', foto = id && S.fotos.get(id);
  abrirHoja(id ? 'Editar producto' : 'Producto nuevo', `<form id="f-prod" data-v="${esc(id || '')}" autocomplete="off">
    <div class="principal"><label class="foto" id="foto">${foto ? `<img src="${esc(foto)}" alt="">` : ico('camara') + '<span>Foto</span>'}<input type="file" accept="image/*" name="foto" aria-label="Foto del producto"></label>
    <div><label class="campo"><span>Nombre</span><input name="nombre" value="${esc(p.nombre)}" placeholder="Sabritas con sal" autocapitalize="sentences" maxlength="80"></label>
    <div class="par"><label class="campo"><span>Precio de venta</span><input name="precio" inputmode="decimal" value="${pesos(p.precio)}" placeholder="0"></label>${id ? `<div class="campo"><span>Hay</span><button type="button" class="falso" data-a="contar" data-v="${esc(id)}">${cant(p.stock, p.unidad)}</button></div>` : `<label class="campo"><span>¿Cuántos tienes?</span><input name="stock" inputmode="decimal" placeholder="0"></label>`}</div></div></div>
    <fieldset class="elige"><legend>Categoría</legend>${todasCats().map(c => `<label style="--t:${tinte(c)}"><input type="radio" name="cat" value="${esc(c)}" ${c === p.cat ? 'checked' : ''}><span>${esc(c)}</span></label>`).join('')}<input name="catnueva" placeholder="Otra…" aria-label="Categoría nueva" maxlength="30"></fieldset>
    <details ${id || inicial.codigo ? 'open' : ''}><summary>Más datos (opcional)</summary><div class="rejilla">
      <label class="campo"><span>Avisarme cuando queden</span><input name="min" inputmode="decimal" value="${esc(p.min)}" placeholder="5"></label>
      <label class="campo"><span>Lo que te cuesta</span><input name="costo" inputmode="decimal" value="${pesos(p.costo)}" placeholder="0"></label>
      <label class="campo"><span>Proveedor</span><input name="prov" list="provs" value="${esc(p.prov ? nomProv(p.prov) : '')}" placeholder="Nombre"></label><datalist id="provs">${[...S.provs.values()].map(v => `<option value="${esc(v.nombre)}">`).join('')}</datalist>
      <label class="campo"><span>Piezas por caja</span><input name="caja" inputmode="numeric" value="${esc(p.caja > 1 ? p.caja : '')}" placeholder="1"></label>
      <label class="campo"><span>Código de barras</span><input name="codigo" value="${esc(p.codigo)}" autocorrect="off" autocapitalize="off"></label>
      <label class="campo"><span>Se vende por</span><select name="unidad"><option value="pza">Pieza</option><option value="kg" ${p.unidad === 'kg' ? 'selected' : ''}>Kilo</option></select></label></div>
      ${id ? '<div id="movs" class="movs"></div>' : ''}</details></form>`,
    id ? `<button class="btn" data-a="quitar-producto" data-v="${esc(id)}">Quitar</button><button class="btn fuerte" form="f-prod" value="cerrar">Guardar cambios</button>` : `<button class="btn" form="f-prod" value="otro">Guardar y agregar otro</button><button class="btn fuerte" form="f-prod" value="cerrar">Guardar producto</button>`);
  if (!id) $('#f-prod [name=nombre]').focus();
  else DB.movsDe(id).then(l => { const m = $('#movs'); if (m && l.length) m.innerHTML = `<h3>Últimos movimientos</h3><ul>${l.slice(0, 12).map(x => `<li><span>${esc(x.tipo[0].toUpperCase() + x.tipo.slice(1))}</span><small>${esc(fDia.format(x.at))}, ${esc(fHora.format(x.at))}</small><strong>${x.delta > 0 ? '+' : ''}${cant(x.delta, p.unidad)}</strong><small>quedaron ${cant(x.queda, p.unidad)}</small></li>`).join('')}</ul>`; }).catch(() => {});
}
const guardarProducto = (f, otro) => unaVez(async () => {
  const id = f.dataset.v, v = id && S.productos.get(id), nombre = f.nombre.value.trim().replace(/\s+/g, ' '), precio = aCentavos(f.precio.value);
  if (!nombre) { toastEnHoja('Falta el nombre del producto.'); return f.nombre.focus(); }
  if (!(precio > 0)) { toastEnHoja('Escribe el precio de venta, por ejemplo 20.'); return f.precio.focus(); }
  const num = (c, def) => { const t = f[c].value.trim(); return t ? leerNumero(t) : def; };
  const stock = v ? v.stock : num('stock', 0), min = num('min', 5), costo = f.costo.value.trim() ? aCentavos(f.costo.value) : 0, caja = num('caja', 1), codigo = f.codigo.value.trim();
  if (![stock, min, costo, caja].every(n => Number.isFinite(n) && n >= 0)) return toastEnHoja('Hay un número que no se entiende. Revisa los campos.');
  const repe = activos().find(p => p.id !== id && ((codigo && p.codigo === codigo) || plano(p.nombre) === plano(nombre)));
  if (repe) return toastEnHoja(`Ya tienes «${repe.nombre}» con ${codigo && repe.codigo === codigo ? 'ese código' : 'ese nombre'}.`);
  const cat = f.catnueva.value.trim() || f.cat.value || 'Otros', cambios = { productos: [], movs: [], proveedores: [], fotos: [], kv: [] };
  let prov = '', nuevoProv; const np = f.prov.value.trim();
  if (np) { const e = [...S.provs.values()].find(x => plano(x.nombre) === plano(np)); if (e) prov = e.id; else { nuevoProv = { id: uid(), nombre: np, tel: '' }; prov = nuevoProv.id; cambios.proveedores.push(nuevoProv); } }
  const p = { ...(v || { id: uid(), activo: true, creado: Date.now() }), nombre, cat, precio, costo, stock: redondear(stock), min, prov, caja: Math.max(1, Math.round(caja)), codigo, unidad: f.unidad.value };
  cambios.productos.push(p);
  if (!v && p.stock) cambios.movs.push({ id: uid(), at: Date.now(), prod: p.id, tipo: 'entrada', delta: p.stock, queda: p.stock, ref: '' });
  if (fotoNueva) cambios.fotos.push({ id: p.id, data: fotoNueva });
  const cats = todasCats().includes(cat) ? S.cats : [...S.cats, cat]; if (cats !== S.cats) cambios.kv.push({ id: 'cats', v: cats });
  await DB.guardar(cambios);
  S.cats = cats; S.productos.set(p.id, p); if (nuevoProv) S.provs.set(nuevoProv.id, nuevoProv); if (fotoNueva) S.fotos.set(p.id, fotoNueva);
  S.ticket.forEach(i => { if (i.id === p.id) Object.assign(i, { nombre: p.nombre, precio: p.precio, costo: p.costo, unidad: p.unidad }); });
  S.busca = ''; pintar(); insignia();
  if (otro) { hojaProducto('', { cat, prov }); toastDentro(`${nombre} guardado`); } else { cerrarHoja(); toast(`${nombre} guardado`, null, 'bien'); }
});
function toastDentro(t) { const e = document.createElement('p'); e.className = 'listo'; e.setAttribute('role', 'status'); e.textContent = t; $('.cuerpo', hoja).prepend(e); }
async function leerFoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const L = 360, k = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = L;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, L, L); x.drawImage(img, (img.width - k) / 2, (img.height - k) / 2, k, k, 0, 0, L, L);
    return c.toDataURL('image/jpeg', .8);
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- pedidos ---------- */
function lineasPedir() {
  const camino = enCaminoDe(S.pedidos), g = new Map();
  for (const p of activos()) {
    let n = S.borrador[p.id];
    if (n === undefined) n = estado(p) === 'ok' ? 0 : sugerir(p, ritmo(p), S.aj.cubrir, camino.get(p.id) || 0);
    if (n > 0) { const k = S.provs.has(p.prov) ? p.prov : ''; if (!g.has(k)) g.set(k, []); g.get(k).push({ p, n }); }
  }
  return new Map([...g].sort((a, b) => (a[0] === '') - (b[0] === '') || nomProv(a[0]).localeCompare(nomProv(b[0]), 'es')));
}
const ponerBorrador = (id, n) => { S.borrador[id] = Math.max(0, redondear(n)); kv('borrador', S.borrador); };
function vistaPedidos() {
  const pend = S.pedidos.filter(p => p.estado === 'pendiente'), hechos = S.pedidos.filter(p => p.estado !== 'pendiente');
  let c = '';
  if (S.ped === 'pedir') {
    const g = lineasPedir();
    c = [...g].map(([k, ls]) => {
      const t = ls.reduce((s, l) => s + importe(l.p.costo || 0, l.n), 0), sin = ls.some(l => !l.p.costo);
      return `<section class="pedido"><header><h3>${esc(nomProv(k))}</h3><small>${plural(ls.length, 'producto', 'productos')}</small></header><ul>${ls.map(({ p, n }) => `<li><div class="que"><span>${esc(p.nombre)}</span><small>${esc(motivo(p))}${p.caja > 1 ? `. Caja de ${p.caja}` : ''}</small></div>
        <div class="paso"><button data-a="ped-n" data-v="${esc(p.id)}" data-n="${n - (p.caja || 1)}" aria-label="Pedir menos ${esc(p.nombre)}">${ico('menos')}</button><span class="num">${cant(n, p.unidad)}</span><button data-a="ped-n" data-v="${esc(p.id)}" data-n="${n + (p.caja || 1)}" aria-label="Pedir más ${esc(p.nombre)}">${ico('mas')}</button></div></li>`).join('')}</ul>
        <footer><span>${t ? `${sin ? 'Al menos' : 'Aproximadamente'} <strong>${$$(t)}</strong>` : ''}</span><button class="btn fuerte" data-a="hacer-pedido" data-v="${esc(k)}">Hacer pedido</button></footer></section>`;
    }).join('') || `<p class="vacio grande">${activos().length ? 'No hace falta pedir nada por ahora. Cuando un producto se esté acabando aparecerá aquí con la cantidad sugerida.' : 'Agrega tus productos en Inventario y aquí te diremos qué pedir y cuánto.'}</p>`;
    c = `<div class="pedidos">${c}</div>${activos().length ? `<div class="centro"><button class="btn" data-a="agregar-pedido">${ico('mas')}Agregar otro producto</button>${Object.keys(S.borrador).length ? '<button class="enlace" data-a="sugerencias">Volver a lo sugerido</button>' : ''}</div>` : ''}`;
  } else if (S.ped === 'camino') {
    c = `<div class="pedidos">${pend.map(o => `<section class="pedido"><header><h3>${esc(o.nombre)}</h3><small>Pedido el ${esc(fFecha.format(o.at))}</small></header><ul>${o.items.map(i => `<li><span>${esc(i.nombre)}</span><strong>${cant(i.cant, i.unidad)}</strong></li>`).join('')}</ul>
      <footer><span class="juntos"><button class="enlace" data-a="cancelar-pedido" data-v="${esc(o.id)}">Cancelar</button><button class="enlace" data-a="enviar" data-v="${esc(o.id)}">Enviar</button></span><button class="btn fuerte" data-a="recibir" data-v="${esc(o.id)}">Ya llegó</button></footer></section>`).join('') || '<p class="vacio grande">No hay pedidos en camino.</p>'}</div>`;
  } else if (S.ped === 'historial') {
    c = hechos.length ? `<ul class="lista">${hechos.slice(0, 100).map(o => `<li><button data-a="ver-pedido" data-v="${esc(o.id)}" class="${o.estado === 'cancelado' ? 'cancelada' : ''}"><span>${esc(o.nombre)}, ${esc(fFecha.format(o.recibidoAt || o.at))}<small>${esc(o.items.map(i => cant(i.recibido ?? i.cant, i.unidad) + ' ' + i.nombre).join(', '))}</small></span><strong>${o.estado === 'cancelado' ? 'Cancelado' : $$(o.total || 0)}</strong></button></li>`).join('')}</ul>` : '<p class="vacio grande">Aquí quedarán los pedidos que ya recibiste.</p>';
  } else {
    c = `<ul class="lista">${[...S.provs.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map(v => `<li><button data-a="prov" data-v="${esc(v.id)}"><span>${esc(v.nombre)}<small>${v.tel ? esc(v.tel) : 'Sin teléfono'}</small></span><strong>${plural(activos().filter(p => p.prov === v.id).length, 'producto', 'productos')}</strong></button></li>`).join('')}</ul><div class="centro"><button class="btn" data-a="prov" data-v="">${ico('mas')}Agregar proveedor</button></div>`;
  }
  $('#vista').innerHTML = `<div class="pagina"><header class="titulo"><h1>Pedidos</h1><button class="btn" data-a="compra">${ico('mas')}Registrar mercancía recibida</button></header>
    <div class="filtros"><div class="segmento" role="group" aria-label="Pedidos">${[['pedir', 'Por pedir'], ['camino', 'En camino', pend.length], ['historial', 'Recibidos'], ['provs', 'Proveedores']].map(([k, t, n]) => `<button data-a="ped" data-v="${k}" aria-pressed="${S.ped === k}">${t}${n ? ` <small>${n}</small>` : ''}</button>`).join('')}</div></div>${c}</div>`;
}
const textoPedido = o => `Hola, quisiera hacer un pedido para la tienda Leoxxito:\n\n${o.items.map(i => { const cajas = i.caja > 1 && i.cant % i.caja === 0 ? ` (${plural(i.cant / i.caja, 'caja', 'cajas')} de ${i.caja})` : ''; return `• ${i.nombre}: ${i.unidad === 'kg' ? cant(i.cant, 'kg') : plural(i.cant, 'pieza', 'piezas')}${cajas}`; }).join('\n')}\n\nGracias.`;
const hacerPedido = k => unaVez(async () => {
  const ls = lineasPedir().get(k); if (!ls) return;
  const o = { id: uid(), at: Date.now(), prov: k, nombre: nomProv(k), estado: 'pendiente', total: 0, items: ls.map(({ p, n }) => ({ id: p.id, nombre: p.nombre, cant: n, costo: p.costo, unidad: p.unidad, caja: p.caja })) };
  const b = { ...S.borrador }; ls.forEach(l => delete b[l.p.id]);
  await DB.guardar({ pedidos: [o], kv: [{ id: 'borrador', v: b }] });
  S.borrador = b; S.pedidos.unshift(o); S.ped = 'camino'; pintar(); hojaEnviar(o.id, true);
});
function hojaEnviar(id, nuevo) {
  const o = S.pedidos.find(x => x.id === id), t = textoPedido(o), v = S.provs.get(o.prov); let tel = (v?.tel || '').replace(/\D/g, ''); if (tel.length === 10) tel = S.aj.lada + tel;
  abrirHoja(nuevo ? 'Pedido guardado' : 'Enviar pedido', `<p class="texto">Mándalo a ${o.prov ? esc(o.nombre) : 'tu proveedor'} cuando tengas internet. ${nuevo ? 'Quedó en «En camino»; cuando llegue toca «Ya llegó» y el inventario se actualiza.' : ''}</p><pre id="texto-pedido">${esc(t)}</pre>`,
    `<button class="btn" data-a="copiar">Copiar</button>${navigator.share && !DB.PRUEBA ? '<button class="btn" data-a="compartir">Compartir</button>' : ''}<a class="btn fuerte" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${encodeURIComponent(t)}">Enviar por WhatsApp</a>`);
}
// Recepción: sirve para un pedido hecho o para mercancía que llegó sin pedido.
let rec;
function hojaRecibir(o) {
  rec = o ? { id: o.id, nombre: o.nombre, prov: o.prov, items: o.items.map(i => ({ ...i })) } : { id: '', nombre: '', prov: '', items: [] };
  abrirHoja(o ? o.prov ? `Llegó el pedido de ${o.nombre}` : 'Llegó el pedido' : 'Mercancía recibida', `<p class="texto">${o ? 'Revisa lo que llegó de verdad y corrige si falta algo.' : 'Elige los productos que llegaron y cuántos.'}</p>
    <ul class="recibir" id="rec"></ul>${selector('rec')}`, `<span class="crece" id="rec-total"></span><button class="btn fuerte" data-a="guardar-recepcion">Sumar al inventario</button>`);
  pintarRec();
}
function pintarRec() {
  $('#rec').innerHTML = rec.items.map((i, k) => `<li><span>${esc(i.nombre)}</span><label class="campo"><span>${i.unidad === 'kg' ? 'Kilos' : 'Piezas'}</span><input inputmode="decimal" data-rec="cant" data-k="${k}" value="${i.txt ?? i.cant}"></label><label class="campo"><span>Costo c/u</span><input inputmode="decimal" data-rec="costo" data-k="${k}" value="${i.txtc ?? (i.costo ? i.costo / 100 : '')}" placeholder="0"></label></li>`).join('');
  totalRec();
}
const totalRec = () => { $('#rec-total').innerHTML = rec.items.length ? `Total <strong>${$$(rec.items.reduce((s, i) => s + importe(i.costo || 0, i.cant || 0), 0))}</strong>` : ''; };
const guardarRecepcion = () => unaVez(async () => {
  if (!rec.items.length) return toastEnHoja('Agrega al menos un producto.');
  if (rec.items.some(i => !(i.cant >= 0) || !(i.costo >= 0))) return toastEnHoja('Hay una cantidad o un costo que no se entiende.');
  if (!rec.items.some(i => i.cant > 0)) return toastEnHoja('Escribe cuántas piezas llegaron.');
  const v = S.pedidos.find(p => p.id === rec.id), id = rec.id || uid(), ahora = Date.now();
  const lim = ({ txt, txtc, ...i }) => i, orig = new Map((v?.items || []).map(i => [i.id, i.cant]));
  const items = rec.items.map(i => ({ ...lim(i), cant: orig.get(i.id) ?? i.cant, recibido: i.cant }));
  const provs = new Set(items.map(i => S.productos.get(i.id)?.prov || '')), prov = v ? v.prov : provs.size === 1 ? [...provs][0] : '';
  const o = { ...(v || { id, at: ahora, prov, nombre: S.provs.get(prov)?.nombre || 'Compra directa' }), items, estado: 'recibido', recibidoAt: ahora, total: rec.items.reduce((s, i) => s + importe(i.costo || 0, i.cant), 0) };
  const c = mover(rec.items.filter(i => i.cant > 0).map(i => ({ id: i.id, d: i.cant, costo: i.costo })), 'compra', id);
  await DB.guardar({ pedidos: [o], productos: c.productos, movs: c.movs });
  aplicar(c.productos); S.pedidos = [o, ...S.pedidos.filter(p => p.id !== id)]; cerrarHoja(); pintar(); insignia();
  toast(`Inventario actualizado con ${plural(c.productos.length, 'producto', 'productos')}`, null, 'bien');
});
const selector = uso => `<div class="selector"><label class="busca">${ico('lupa')}<input id="elegir" data-uso="${uso}" type="search" placeholder="Buscar producto para agregar" autocomplete="off" aria-label="Buscar producto para agregar"></label><ul id="opciones"></ul></div>`;
function pintarOpciones() {
  const e = $('#elegir'), q = plano(e.value.trim()), uso = e.dataset.uso, ya = new Set(uso === 'rec' ? rec.items.map(i => i.id) : [...lineasPedir().values()].flat().map(l => l.p.id));
  const l = activos().filter(p => !ya.has(p.id) && (plano(p.nombre + ' ' + p.cat).includes(q) || (q && p.codigo === e.value.trim()))).sort((a, b) => a.stock - b.stock).slice(0, 12);
  $('#opciones').innerHTML = l.map(p => `<li><button data-a="elegir" data-v="${esc(p.id)}">${ico('mas')}<span>${esc(p.nombre)}</span><small>${p.stock > 0 ? 'Hay ' + cant(p.stock, p.unidad) : 'Agotado'}</small></button></li>`).join('') || '<li class="vacio">No encontramos ese producto.</li>';
}

/* ---------- avisos (hoja) ---------- */
function hojaAvisos() {
  const l = porAgotarse(), camino = enCaminoDe(S.pedidos), pedirPermiso = puedeAvisar() && Notification.permission === 'default';
  abrirHoja('Avisos', `${pedirPermiso ? '<div class="permiso"><p>Activa las notificaciones para enterarte en cuanto algo se esté acabando.</p><button class="btn" data-a="notificaciones">Activar</button></div>' : ''}
    <ul class="avisos">${l.map(p => `<li><div class="que"><span>${esc(p.nombre)}</span><small>${esc(motivo(p))}</small></div>${camino.get(p.id) ? `<small>Vienen ${cant(camino.get(p.id), p.unidad)}</small>` : ''}<span class="chip ${estado(p)}">${estado(p) === 'agotado' ? 'Agotado' : 'Por acabarse'}</span></li>`).join('') || '<li class="vacio">Todo surtido. Te avisaremos cuando algo se esté acabando.</li>'}</ul>`,
    l.length ? '<button class="btn fuerte ancho" data-a="ir-pedir">Preparar pedido</button>' : '');
}

/* ---------- ajustes ---------- */
function vistaAjustes() {
  const n = puedeAvisar() ? Notification.permission : 'no', dias = S.respaldo ? Math.floor((Date.now() - S.respaldo) / DIA) : null;
  $('#vista').innerHTML = `<div class="pagina angosta"><header class="titulo"><h1>Ajustes</h1></header>
    <section class="ajuste"><div><h3>Notificaciones</h3><p>${{ granted: 'Activadas. Te avisan en el momento en que un producto llega a su mínimo, y una vez al día al abrir la app.', denied: 'Están bloqueadas. Actívalas en Ajustes del iPad, Notificaciones, Leoxxito.', default: 'Te avisan en el momento en que un producto se está acabando.', no: 'Funcionan cuando la app está instalada en la pantalla de inicio del iPad.' }[n]}</p></div>${n === 'default' ? '<button class="btn" data-a="notificaciones">Activar</button>' : ''}</section>
    <section class="ajuste"><div><h3>Copia de seguridad</h3><p>${DB.PRUEBA ? 'En la versión de prueba no se guarda nada. En la app instalada podrás guardar una copia en Archivos o iCloud.' : `Tus datos viven solo en este iPad. Guarda una copia en Archivos o iCloud cada semana. ${dias === null ? 'Aún no has guardado ninguna.' : dias === 0 ? 'La última es de hoy.' : `La última es de hace ${plural(dias, 'día', 'días')}.`}`}</p></div>${DB.PRUEBA ? '' : '<div class="juntos"><button class="btn" data-a="respaldar">Guardar copia</button><label class="btn">Restaurar<input type="file" id="restaurar" accept=".json,application/json"></label></div>'}</section>
    ${DB.PRUEBA ? '' : '<section class="ajuste"><div><h3>Uso sin internet</h3><p id="sin-red">Comprobando…</p></div></section>'}
    <form id="f-ajustes" class="ajuste"><div><h3>Pedidos y avisos</h3></div><div class="rejilla">
      <label class="campo"><span>Cada pedido debe alcanzar para (días)</span><input name="cubrir" inputmode="numeric" value="${S.aj.cubrir}"></label><label class="campo"><span>Avisarme si alcanza para menos de (días)</span><input name="aviso" inputmode="numeric" value="${S.aj.aviso}"></label>
      <label class="campo"><span>Moneda</span><select name="moneda">${['MXN', 'USD', 'EUR', 'COP', 'GTQ', 'PEN', 'ARS', 'CLP'].map(m => `<option ${m === S.aj.moneda ? 'selected' : ''}>${m}</option>`).join('')}</select></label><label class="campo"><span>Lada del país para WhatsApp</span><input name="lada" inputmode="numeric" value="${esc(S.aj.lada)}"></label></div><button class="btn">Guardar ajustes</button></form>
    <section class="ajuste"><div><h3>Empezar de cero</h3><p>Borra productos, ventas y pedidos de este iPad.</p></div><button class="btn" data-a="borrar-todo">Borrar todo</button></section></div>`;
}
async function pintarSinRed() {
  const lista = await listaSinInternet(), e = $('#sin-red');
  if (e) e.textContent = lista ? 'Lista. La app completa está guardada en este iPad y abre sin conexión.' : 'Todavía no. Deja la app abierta un momento con internet y vuelve a entrar.';
}
async function respaldar() {
  const tablas = {}; for (const t of TABLAS) tablas[t] = await DB.todo(t);
  const f = new File([JSON.stringify({ app: 'leoxxito', version: 1, fecha: new Date().toISOString(), tablas })], `Leoxxito ${claveDia(Date.now())}.json`, { type: 'application/json' });
  let listo = false;
  if (navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f] }); listo = true; } catch (e) { if (e.name === 'AbortError') return; }
  if (!listo) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  S.respaldo = Date.now(); kv('respaldo', S.respaldo); pintar();
}
async function restaurar(file) {
  let d; try { d = JSON.parse(await file.text()); } catch { }
  const mal = validarRespaldo(d); if (mal) return toast(mal, null, 'mal');
  confirmar('Restaurar copia', `La copia tiene ${plural(d.tablas.productos.filter(p => p.activo).length, 'producto', 'productos')} y ${plural(d.tablas.ventas.length, 'venta', 'ventas')}. Reemplazará todo lo que hay ahora en este iPad.`, 'Restaurar', async () => { await DB.reemplazarTodo(d.tablas); await cargar(); S.hecha = null; cerrarHoja(); pintar(); insignia(); toast('Copia restaurada', null, 'bien'); });
}
async function permisoAvisos() {
  const r = await Notification.requestPermission(); cerrarHoja(); pintar(); insignia();
  toast(r === 'granted' ? 'Notificaciones activadas' : 'No se activaron. Puedes cambiarlo en los Ajustes del iPad.', null, r === 'granted' ? 'bien' : '');
}

/* ---------- arranque vacío ---------- */
// En iPad y iPhone, Safari y la app instalada guardan datos por separado: hay que instalar antes de empezar.
const instalada = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const faltaInstalar = () => !DB.PRUEBA && !instalada() && !S.aqui && (/iPad|iPhone/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
async function listaSinInternet() {
  try { const k = (await caches.keys()).find(x => x.startsWith('leoxxito-')); return !!k && !!navigator.serviceWorker.controller && !!(await (await caches.open(k)).match('./')); } catch { return false; }
}
function vistaBienvenida() {
  if (faltaInstalar()) { $('#vista').innerHTML = `<div class="bienvenida"><div class="marca grande"><i>L</i></div><h1>Instala Leoxxito</h1><ol class="pasos"><li>Toca Compartir en Safari. Si no lo ves, está en el menú de los tres puntos.</li><li>Elige «Agregar a pantalla de inicio».</li><li>Abre Leoxxito desde su icono, con internet la primera vez.</li></ol><p>Tus ventas se guardan dentro de la app instalada, no en Safari.</p><button class="enlace" data-a="usar-aqui">Usar aquí de todos modos</button></div>`; return; }
  $('#vista').innerHTML = `<div class="bienvenida"><div class="marca grande"><i>L</i></div><h1>Leoxxito</h1><p>Agrega un producto con su nombre y su precio, y ya puedes vender.</p><button class="btn fuerte" data-a="empezar">Agregar mi primer producto</button><button class="btn" data-a="ver-ejemplo">Probar con productos de ejemplo</button><label class="enlace">Restaurar una copia<input type="file" id="restaurar" accept=".json,application/json"></label></div>`;
}

/* ---------- pintar ---------- */
const VISTAS = { vender: vistaVender, ventas: vistaVentas, inventario: vistaInventario, pedidos: vistaPedidos, ajustes: vistaAjustes };
function pintar() {
  document.body.classList.toggle('sin-menu', !S.iniciada);
  if (!S.iniciada) { $('#menu').innerHTML = ''; return vistaBienvenida(); }
  pintarMenu(); VISTAS[S.vista](); if (S.vista === 'ajustes' && !DB.PRUEBA) pintarSinRed();
  if (S.ejemplo) $('#vista').insertAdjacentHTML('afterbegin', `<p class="ejemplo"><span>${DB.PRUEBA ? 'Versión de prueba: los productos y precios son de ejemplo y nada se guarda.' : 'Estos productos y precios son de ejemplo.'}</span>${DB.PRUEBA ? '' : '<button data-a="borrar-todo">Empezar con los míos</button>'}</p>`);
}
const vaciarTodo = async () => { await DB.reemplazarTodo({ kv: [{ id: 'iniciada', v: true }, { id: 'ajustes', v: S.aj }] }); await cargar(); S.iniciada = true; S.vista = 'inventario'; S.cat = ''; S.hecha = null; cerrarHoja(); pintar(); insignia(); };

/* ---------- acciones ---------- */
const A = {
  ir: v => { S.vista = v; pintar(); $('#vista').scrollTop = 0; },
  cat: v => { S.cat = v; S.busca = ''; vistaVender(); if (S.ejemplo) pintar(); },
  agregar, mas: v => cambiarTicket(v, 1), menos: v => cambiarTicket(v, S.ticket.find(i => i.id === v)?.unidad === 'kg' ? -.25 : -1), cantidad: hojaCantidad,
  poner: v => { $('#f-cant input').value = v; $('#f-cant').requestSubmit(); },
  vaciar: () => { const t = S.ticket; S.ticket = []; kv('ticket', []); pintarFichas(); pintarTicket(); A.vaciado = t; toast('Venta vaciada', ['Deshacer', 'devolver']); },
  devolver: () => { if (A.vaciado && !S.ticket.length) { S.ticket = A.vaciado; kv('ticket', S.ticket); if (S.vista === 'vender') pintar(); } },
  'ver-ticket': () => $('#ticket').classList.toggle('abierto'),
  cobrar: hojaCobrar, tecla, registrar: () => registrarVenta('efectivo', Math.round(Number(cobro) * 100)),
  paga: v => registrarVenta('efectivo', Number(v)), 'paga-con': v => registrarVenta(v, totalDe(S.ticket)),
  'nueva-venta': () => { if (recienCobrada()) return; S.hecha = null; $('#ticket').classList.remove('abierto'); pintarTicket(); },
  'deshacer-venta': v => { if (!recienCobrada()) cancelarVenta(v, true); },
  rango: v => { S.rango = v; pintar(); }, 'ver-venta': hojaVenta, 'cancelar-venta': v => cancelarVenta(v),
  inv: v => { S.inv = v; pintar(); }, contar: hojaContar, editar: v => hojaProducto(v), nuevo: v => hojaProducto('', /^\d{6,14}$/.test(v) ? { codigo: v } : { nombre: v || '' }),
  'modo-contar': (v, b) => { $('#f-contar').modo.value = v; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#f-contar [name=n]').focus(); },
  'quitar-producto': v => { const p = S.productos.get(v); confirmar(`¿Quitar ${p.nombre}?`, 'Ya no aparecerá para vender. Las ventas anteriores se conservan.', 'Quitar', async () => { const n = { ...p, activo: false }; await DB.guardar({ productos: [n] }); S.productos.set(v, n); S.ticket = S.ticket.filter(i => i.id !== v); kv('ticket', S.ticket); cerrarHoja(); pintar(); insignia(); toast(`${p.nombre} ya no está en la lista`); }); },
  ped: v => { S.ped = v; pintar(); }, 'ped-n': (v, b) => { ponerBorrador(v, Number(b.dataset.n)); const y = $('#vista').scrollTop; pintar(); $('#vista').scrollTop = y; },
  sugerencias: () => { S.borrador = {}; kv('borrador', {}); pintar(); }, 'hacer-pedido': hacerPedido, enviar: v => hojaEnviar(v), recibir: v => hojaRecibir(S.pedidos.find(p => p.id === v)), compra: () => hojaRecibir(null), 'guardar-recepcion': guardarRecepcion,
  'agregar-pedido': () => { abrirHoja('Agregar al pedido', selector('pedido')); pintarOpciones(); },
  elegir: v => { const p = S.productos.get(v), n = p.caja > 1 ? p.caja : 1; if ($('#elegir').dataset.uso === 'rec') { rec.items.push({ id: v, nombre: p.nombre, cant: n, costo: p.costo, unidad: p.unidad, caja: p.caja }); $('#elegir').value = ''; $('#opciones').innerHTML = ''; pintarRec(); } else { ponerBorrador(v, sugerir(p, ritmo(p), S.aj.cubrir) || n); cerrarHoja(); pintar(); } },
  'cancelar-pedido': v => { const o = S.pedidos.find(p => p.id === v); confirmar('¿Cancelar este pedido?', `El pedido${o.prov ? ' a ' + o.nombre : ''} saldrá de «En camino». Si ya lo enviaste, avísale al proveedor.`, 'Cancelar pedido', async () => { const n = { ...o, estado: 'cancelado' }; await DB.guardar({ pedidos: [n] }); S.pedidos[S.pedidos.indexOf(o)] = n; cerrarHoja(); pintar(); }); },
  'ver-pedido': v => { const o = S.pedidos.find(p => p.id === v); abrirHoja(o.nombre, `<p class="texto">${o.estado === 'cancelado' ? 'Cancelado' : 'Recibido el ' + esc(fFecha.format(o.recibidoAt)) + '. Total ' + $$(o.total)}</p><ul class="renglones">${o.items.map(i => `<li><span>${esc(i.nombre)}</span><small>${i.recibido !== undefined && i.recibido !== i.cant ? `pediste ${cant(i.cant, i.unidad)}` : ''}</small><strong>${cant(i.recibido ?? i.cant, i.unidad)}</strong></li>`).join('')}</ul>`, '', 'chica'); },
  prov: v => { const p = S.provs.get(v) || { nombre: '', tel: '' }; abrirHoja(v ? 'Editar proveedor' : 'Proveedor nuevo', `<form id="f-prov" data-v="${esc(v)}"><label class="campo"><span>Nombre</span><input name="nombre" value="${esc(p.nombre)}" autocomplete="off"></label><label class="campo"><span>WhatsApp</span><input name="tel" type="tel" value="${esc(p.tel)}" placeholder="10 dígitos" autocomplete="off"></label></form>`, '<button class="btn fuerte" form="f-prov">Guardar proveedor</button>', 'chica'); },
  copiar: async () => { const t = $('#texto-pedido'); try { await navigator.clipboard.writeText(t.textContent); toastDentro('Pedido copiado'); } catch { getSelection().selectAllChildren(t); } },
  compartir: () => navigator.share({ text: $('#texto-pedido').textContent }).catch(() => {}),
  avisos: hojaAvisos, 'ir-pedir': () => { cerrarHoja(); S.vista = 'pedidos'; S.ped = 'pedir'; pintar(); },
  notificaciones: permisoAvisos, respaldar: () => unaVez(respaldar),
  'borrar-todo': () => confirmar(S.ejemplo ? 'Empezar con mis productos' : '¿Borrar todo?', S.ejemplo ? 'Se borran los productos y ventas de ejemplo, y también cualquier cosa que hayas agregado durante la prueba.' : 'Se borran todos los productos, ventas y pedidos de este iPad. Solo podrás recuperarlos si guardaste una copia.', S.ejemplo ? 'Empezar' : 'Borrar todo', vaciarTodo),
  'usar-aqui': () => { S.aqui = true; pintar(); },
  empezar: async () => { await kv('iniciada', true); S.iniciada = true; S.vista = 'vender'; pintar(); hojaProducto(''); },
  'ver-ejemplo': async () => { await DB.reemplazarTodo(datosEjemplo()); await cargar(); pintar(); insignia(); },
  confirmado: () => unaVez(async () => { const f = trasConfirmar; trasConfirmar = null; if (f) await f(); }),
  cerrar: cerrarHoja, actualizar: () => { navigator.serviceWorker.getRegistration().then(r => r?.waiting?.postMessage('actualizar')); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  if (b.closest('.toast')) b.closest('.toast').remove();
  A[b.dataset.a]?.(b.dataset.v, b);
});
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'f-cant') { const n = leerNumero(f.cant.value); if (!(n >= 0)) return toastEnHoja('Escribe una cantidad, por ejemplo 2.'); cambiarTicket(f.dataset.v, n, true); cerrarHoja(); }
  if (f.id === 'f-contar') guardarConteo(f);
  if (f.id === 'f-prod') guardarProducto(f, e.submitter?.value === 'otro');
  if (f.id === 'f-prov') unaVez(async () => { const nombre = f.nombre.value.trim(); if (!nombre) return toastEnHoja('Falta el nombre.'); const p = { id: f.dataset.v || uid(), nombre, tel: f.tel.value.trim() }; await DB.guardar({ proveedores: [p] }); S.provs.set(p.id, p); cerrarHoja(); pintar(); });
  if (f.id === 'f-ajustes') unaVez(async () => { const c = Math.round(leerNumero(f.cubrir.value)), a = Math.round(leerNumero(f.aviso.value)); if (!(c >= 1 && c <= 60) || !(a >= 0 && a <= 30)) return toast('Usa entre 1 y 60 días para pedidos y entre 0 y 30 para avisos.', null, 'mal'); S.aj = { ...S.aj, cubrir: c, aviso: a, moneda: f.moneda.value, lada: f.lada.value.replace(/\D/g, '') }; await kv('ajustes', S.aj); prepararFormato(); pintar(); insignia(); toast('Ajustes guardados', null, 'bien'); });
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'busca') { S.busca = t.value; pintarFichas(); }
  if (t.id === 'busca-inv') { S.buscaInv = t.value; pintarInventario(); }
  if (t.id === 'elegir') pintarOpciones();
  if (t.name === 'catnueva' && t.value) t.form.querySelectorAll('[name=cat]').forEach(r => { r.checked = false; });
  if (t.name === 'cat') t.form.catnueva.value = '';
  if (t.dataset.rec) { const i = rec.items[t.dataset.k]; if (t.dataset.rec === 'cant') { i.txt = t.value; i.cant = t.value.trim() ? leerNumero(t.value) : 0; } else { i.txtc = t.value; i.costo = t.value.trim() ? aCentavos(t.value) : 0; } totalRec(); }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'restaurar' && t.files[0]) { const f = t.files[0]; t.value = ''; restaurar(f); }
  if (t.name === 'foto' && t.files[0]) try { fotoNueva = await leerFoto(t.files[0]); $('#foto').querySelectorAll('img,svg,span').forEach(x => x.remove()); $('#foto').insertAdjacentHTML('afterbegin', `<img src="${fotoNueva}" alt="">`); } catch { toastEnHoja('No se pudo leer esa foto. Prueba con otra.'); }
});
// Lector de códigos Bluetooth: escribe muy rápido y termina con Enter.
let lectura = '', ultima = 0;
document.addEventListener('keydown', e => {
  const t = e.target, campo = t.matches?.('input,textarea,select');
  if (t.id === 'busca' && e.key === 'Enter') { const p = porCodigo(t.value.trim()) || (listaVender().length === 1 && t.value.trim() ? listaVender()[0] : null); if (p) { S.busca = t.value = ''; agregar(p.id); pintarFichas(); } else if (/^\d{6,14}$/.test(t.value.trim())) A.nuevo(t.value.trim()); return; }
  if (hoja.open && $('#teclado')) {
    const k = e.key === 'Backspace' ? 'borrar' : e.key === ',' ? '.' : e.key;
    if (TECLAS.includes(k)) { e.preventDefault(); tecla(k); } else if (k === 'Enter' && !$('#registrar').disabled) { e.preventDefault(); A.registrar(); }
    return;
  }
  if (campo || hoja.open) return;
  const ahora = performance.now(); if (ahora - ultima > 80) lectura = ''; ultima = ahora;
  if (e.key === 'Enter' && lectura.length >= 6) { e.preventDefault(); const c = lectura, p = porCodigo(c); lectura = ''; if (S.vista !== 'vender') A.ir('vender'); p ? agregar(p.id) : toast('Ese código no está registrado', ['Agregar producto', 'nuevo', c]); }
  else if (e.key.length === 1) lectura += e.key;
});
const porCodigo = c => c && activos().find(p => p.codigo === c);

// Con el teclado abierto la hoja sube para que sus botones no queden tapados.
window.visualViewport?.addEventListener('resize', () => {
  const v = window.visualViewport, abierto = window.innerHeight - v.height > 120;
  document.documentElement.classList.toggle('teclado', abierto);
  document.documentElement.style.setProperty('--alto', v.height + 'px');
});

/* ---------- arranque ---------- */
let diaVisto = claveDia(Date.now());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !S.iniciada) return;
  if (claveDia(Date.now()) !== diaVisto) { diaVisto = claveDia(Date.now()); recalcular(); if (!hoja.open) pintar(); }
  avisoDelDia();
});
(async () => {
  try {
    await DB.abrir(async () => { await cargar(); if (!hoja.open) pintar(); });
    if (DB.PRUEBA) await DB.reemplazarTodo(datosEjemplo());
    await cargar(); pintar();
    if (DB.PRUEBA) return;
    insignia(); navigator.storage?.persist?.().catch(() => {});
    if ('serviceWorker' in navigator) {
      const habia = !!navigator.serviceWorker.controller; let recargado = false;
      if (!habia) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!faltaInstalar()) toast('Lista para usarse sin internet', null, 'bien'); }, { once: true });
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !recargado) { recargado = true; location.reload(); } });
      navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'avisos') hojaAvisos(); });
      const r = await navigator.serviceWorker.register('sw.js'), ofrecer = () => r.waiting && navigator.serviceWorker.controller && toast('Hay una versión nueva de la app', ['Actualizar', 'actualizar']);
      ofrecer(); r.addEventListener('updatefound', () => r.installing?.addEventListener('statechange', ofrecer));
    }
    avisoDelDia(); if (location.hash === '#avisos') { history.replaceState(null, '', './'); hojaAvisos(); }
    if (S.iniciada && !S.ejemplo && S.ventas.length > 20 && Date.now() - S.respaldo > 7 * DIA) toast('Conviene guardar una copia de tus datos', ['Guardar', 'respaldar']);
  } catch (e) {
    console.error(e); $('#vista').innerHTML = '<div class="bienvenida"><h1>No se pudo abrir</h1><p>El iPad no dejó leer los datos guardados. Cierra la app por completo y vuelve a abrirla. No borres el icono: ahí están tus datos.</p></div>';
  }
})();
