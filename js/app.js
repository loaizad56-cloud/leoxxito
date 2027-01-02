/* Leoxxito: pantallas y acciones. */
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
const plano = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

const CATS = ['Papitas', 'Refrescos', 'Helados', 'Maruchan', 'Dulces'];
// [fondo, trazo] de cada categoría
// fondo oscuro de cada categoría; el color vivo está en SERIES (graficas.js)
const TINTES = ['#3d2f0d', '#10304f', '#43203a', '#472313', '#2c2558', '#123a30', '#2c2836'];
const AJUSTES = { moneda: 'MXN', cubrir: 7, aviso: 3, cambio: 20000 };
const PAGOS = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia' };
const nombrePago = v => v.pago === 'padres' ? 'Padres' : PAGOS[v.pago] || 'Efectivo';

// Estado en memoria: por eso la app responde al instante.
const S = {
  productos: new Map(), provs: new Map(), ventas: [], pedidos: [], fotos: new Map(),
  aj: { ...AJUSTES }, ticket: [], borrador: {}, cats: [], ejemplo: false, respaldo: 0, visto: '',
  vista: 'vender', cat: '', busca: '', inv: 'todos', buscaInv: '', prov: null, rango: 'hoy', medida: 'total', anual: null, vt: 'resumen', modo: 'venta', mes: 0, dia: '', buscaH: '', filtroH: '', hist: [], ritmos: new Map(), cuentas: [], yo: '', de: null, cajas: [], dinero: null,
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
const fDiaC = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' });
const diaCorto = t => fDiaC.format(t).replace(' de ', ' ');
const fHora = new Intl.DateTimeFormat('es-MX', { hour: 'numeric', minute: '2-digit' });
const fDia = new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short' });
const fFecha = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long' });

/* ---------- iconos ---------- */
const TRAZOS = {
  caja: '<path d="M4 12h16v7H4zM7 12V6h7v6M17 12V8M10 15.5h4"/>',
  vender: '<path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
  inventario: '<path d="M4 5v15M20 5v15M4 12h16M4 19h16"/><path d="M7 8h4v4H7zM14 14h3v5h-3z"/>',
  pedidos: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7z"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  ventas: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  renovar: '<path d="M19.5 12a7.5 7.5 0 0 1-13.2 4.9M4.5 12a7.5 7.5 0 0 1 13.2-4.9"/><path d="M18.2 3.4v4h-4M5.8 20.6v-4h4"/>',
  campana: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
  lupa: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
  padres: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 5.2a3.2 3.2 0 0 1 0 5.6M17.5 14c2.2.7 3.5 2.6 3.5 5"/>',
  candado: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  sube: '<path d="M12 19V5M6 11l6-6 6 6"/>', baja: '<path d="M12 5v14M6 13l6 6 6-6"/>', listo: '<path d="m5 12.5 5 5 9-11"/>',
  salir: '<path d="M14 5H6v14h8M11 12h9M16.5 8.5 20 12l-3.5 3.5"/>',
  atras: '<path d="m14.5 6-6 6 6 6"/>', sigue: '<path d="m9.5 6 6 6-6 6"/>',
  mas: '<path d="M12 5v14M5 12h14"/>', menos: '<path d="M5 12h14"/>', cerrar: '<path d="m6 6 12 12M18 6 6 18"/>',
  camara: '<path d="M4 8h4l1.5-2.5h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.2"/>',
  borrar: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
};
const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${TRAZOS[n]}</svg>`;

/* ---------- consultas ---------- */
const activos = () => [...S.productos.values()].filter(p => p.activo);
const ritmo = p => S.ritmos.get(p.id) || 0;
const estado = p => estadoDe(p, ritmo(p), S.aj.aviso);
const recalcular = () => { S.ritmos = calcularRitmos(S.ventas); recalcularCaja(); };
const catsUsadas = () => {
  const usadas = new Set(activos().map(p => p.cat)), orden = [...CATS, ...S.cats];
  return [...new Set([...orden.filter(c => usadas.has(c)), ...[...usadas].sort()])];
};
const todasCats = () => [...new Set([...CATS, ...S.cats, ...catsUsadas()])];
const tinte = c => { const i = todasCats().indexOf(c); return TINTES[i < 0 || i > 5 ? 6 : i]; };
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
const fallo = e => { console.error(e); toast('No se pudo guardar. Revisa el espacio libre del aparato y vuelve a intentarlo.', null, 'mal'); };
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
    if (d) movs.push({ id: tipo === 'cancelación' ? `${ref}-c${movs.length}` : uid(), at, prod: id, tipo, delta: d, queda: n.stock, ref });
  }
  return { productos, movs };
}
const aplicar = ps => ps.forEach(p => S.productos.set(p.id, p));

// Con «sigue» se conserva la venta que está en pantalla: la usa la sincronización.
async function cargar(sigue) {
  let ps, vs, ventas, fotos, k, cs, rev;
  do { rev = DB.rev; [ps, vs, ventas, fotos, k, cs] = await Promise.all([DB.todo('productos'), DB.todo('proveedores'), DB.ventasDesde(inicioDia(Date.now(), 62)), DB.todo('fotos'), DB.todo('kv'), DB.todo('cajas')]); } while (rev !== DB.rev);
  S.productos = new Map(ps.map(p => [p.id, p])); S.provs = new Map(vs.map(p => [p.id, p]));
  S.ventas = ventas.sort((a, b) => a.at - b.at);
  S.cajas = cs.sort((a, b) => a.abre - b.abre);
  S.fotos = new Map(fotos.map(f => [f.id, f.data]));
  const m = Object.fromEntries(k.map(x => [x.id, x.v]));
  S.aj = { ...AJUSTES, ...m.ajustes }; S.ticket = (sigue ? S.ticket : m.ticket || []).filter(i => S.productos.get(i.id)?.activo);
  S.borrador = m.borrador || {}; S.cats = m.cats || []; S.ejemplo = !!m.ejemplo; S.respaldo = m.respaldo || 0; S.visto = m.visto || ''; S.iniciada = !!m.iniciada || ps.length > 0;
  ponerCuentas(m.cuentas || []); prepararFormato(); recalcular();
}

/* ---------- avisos ---------- */
const puedeAvisar = () => !DB.PRUEBA && 'Notification' in window && 'serviceWorker' in navigator;
function insignia() {
  const n = porAgotarse().length;
  try { if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch { }
}
async function notificar(titulo, body) {
  if (!puedeAvisar() || Notification.permission !== 'granted') return;
  try { const r = await navigator.serviceWorker.ready; await r.showNotification(titulo, { body, tag: 'existencias', renotify: true, icon: 'icons/leon-192.png', badge: 'icons/leon-192.png' }); } catch (e) { console.warn(e); }
}
function avisarCambios(antes) {
  const nuevos = [];
  for (const [id, e] of antes) { const p = S.productos.get(id), h = estado(p); if (h !== e && h !== 'ok') nuevos.push(p); }
  insignia();
  if (!nuevos.length) return;
  const t = nuevos.length === 1 ? (nuevos[0].stock <= 0 ? `Se acabó: ${nuevos[0].nombre}` : `Se está acabando: ${nuevos[0].nombre}`) : `${nuevos.length} productos se están acabando`;
  notificar(t, nuevos.map(p => nuevos.length === 1 ? motivo(p) : `${p.nombre}: ${cant(Math.max(0, p.stock), p.unidad)}`).join('\n'));
  toast(t, administra() ? ['Ver', 'avisos'] : null, 'aviso');
}
function avisoDelDia() {
  const hoy = claveDia(Date.now()); if (S.visto === hoy || S.ejemplo) return;
  S.visto = hoy; kv('visto', hoy);
  const l = porAgotarse(); if (!l.length) return;
  notificar(`${plural(l.length, 'producto por surtir', 'productos por surtir')}`, l.slice(0, 4).map(p => p.nombre).join(', '));
}

/* ---------- toasts y hojas ---------- */
function toast(txt, accion, clase = '') {
  if (Candado.cerrado) return Candado.despues(() => toast(txt, accion, clase));
  const d = document.createElement('div'); d.className = 'toast ' + clase;
  d.innerHTML = `<span>${esc(txt)}</span>${accion ? `<button data-a="${accion[1]}" data-v="${esc(accion[2] || '')}">${esc(accion[0])}</button>` : ''}`;
  const c = $('#toasts'); [...c.children].filter(y => y.firstChild.textContent === txt).forEach(y => y.remove()); while (c.children.length > 1) c.firstChild.remove();
  c.append(d); setTimeout(() => d.remove(), accion ? 7000 : 3500);
}
const hoja = $('#hoja');
function abrirHoja(titulo, cuerpo, pie = '', clase = '') {
  hoja.className = clase;
  hoja.innerHTML = `<header><h2 id="hoja-titulo" tabindex="-1">${esc(titulo)}</h2><button class="redondo" data-a="cerrar" aria-label="Cerrar">${ico('cerrar')}</button></header><div class="cuerpo">${cuerpo}</div>${pie ? `<footer>${pie}</footer>` : ''}`;
  if (!hoja.open) hoja.showModal();
  if (Candado.cerrado) return Candado.encima();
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
  const bajos = porAgotarse().length;
  const b = (id, t, n = 0) => `<button data-a="ir" data-v="${id}" ${S.vista === id ? 'aria-current="page"' : ''}>${ico(id)}<span>${t}</span>${n ? `<b aria-label="${n} pendientes">${n}</b>` : ''}</button>`;
  const nueva = S.nueva ? `<button class="nueva" data-a="actualizar" aria-label="Actualizar la app">${ico('renovar')}<span>Actualizar</span></button>` : '';
  const salir = S.cuentas.length ? `<button class="cerrojo salir${rol() === 'super' ? '' : ' sola'}" data-a="bloquear" aria-label="Salir de ${esc(yo()?.nombre || 'la cuenta')}">${yo() ? cara(yo()) : ico('salir')}<span>Salir</span></button>` : '';
  if (!administra()) { $('#menu').innerHTML = `<div class="marca"><i>${LEON}</i>${LOGO}</div>${b('vender', 'Vender')}${botonCaja()}<div class="hueco"></div>${nueva}${salir}`; return; }
  $('#menu').innerHTML = `<div class="marca"><i>${LEON}</i>${LOGO}</div>${b('vender', 'Vender')}${botonCaja()}${b('ventas', 'Ventas')}${b('inventario', 'Inventario')}${b('pedidos', 'Pedidos')}${b('padres', 'Padres')}
    ${nueva}<button class="campana" data-a="avisos">${ico('campana')}<span>Avisos</span>${bajos ? `<b class="alerta" aria-label="${bajos} productos por surtir">${bajos}</b>` : ''}</button>${rol() === 'super' ? b('ajustes', 'Ajustes') : ''}${salir || Candado.datos?.pin ? salir || `<button class="cerrojo" data-a="bloquear">${ico('candado')}<span>Bloquear</span></button>` : ''}`;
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
  const n = enTicket(p.id), queda = redondear(p.stock - n), e = queda <= 0 ? 'agotado' : estado(p), f = S.fotos.get(p.id);
  return `<button class="ficha ${e} ${n ? 'puesta' : ''}" style="--c:${colorCat(p.cat)};--f:${tinte(p.cat)}" data-a="agregar" data-v="${esc(p.id)}">${f ? `<img src="${esc(f)}" alt="" loading="lazy">` : dibujar(p)}
    <span class="nombre">${esc(p.nombre)}</span><span class="quedan">${queda <= 0 ? 'Agotado' : e === 'bajo' ? 'Quedan ' + cant(queda, p.unidad) : ''}</span>
    <strong>${$$(p.precio)}${p.unidad === 'kg' ? '<small>/kg</small>' : ''}</strong>${n ? `<b class="llevas">${cant(n, p.unidad)}</b>` : ''}</button>`;
}
function pintarFichas() {
  const l = listaVender(), g = $('#fichas'); if (!g) return;
  const nuevo = `<button class="ficha nueva" data-a="nuevo" data-v="${esc(S.busca.trim())}">${ico('mas')}<span>${S.busca.trim() && !l.length ? `Agregar «${esc(S.busca.trim())}»` : 'Producto nuevo'}</span></button>`;
  g.innerHTML = l.map(ficha).join('') + (administra() ? nuevo : l.length ? '' : '<p class="vacio">No encontramos ese producto.</p>');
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
  t.classList.toggle('hecha', !n && !!S.hecha); if (!n && S.hecha) t.classList.toggle('padres', S.hecha.pago === 'padres');
  if (!n && S.hecha) return pintarHecha(t);
  const y = $('ul', t)?.scrollTop || 0;
  const pad = S.modo === 'padres';
  t.classList.toggle('padres', pad);
  const piezas = redondear(S.ticket.reduce((k, i) => k + (i.unidad === 'kg' ? 1 : i.cant), 0)), bs = n ? billetes(total) : [5000, 10000, 20000, 50000], ult = !n && S.ventas.findLast(v => !v.cancelada && v.at >= inicioDia() && (administra() || v.quien === S.yo));
  t.innerHTML = `<header>${administra() ? `<div class="segmento" role="group" aria-label="Tipo de registro"><button data-a="modo" data-v="venta" aria-pressed="${!pad}">Venta</button><button data-a="modo" data-v="padres" aria-pressed="${pad}">Padres</button></div>` : '<h2>Venta</h2>'}${n ? '<button class="enlace" data-a="vaciar">Vaciar</button>' : ''}<button class="redondo solo-chico" data-a="ver-ticket" aria-label="Cerrar venta actual">${ico('cerrar')}</button></header>
    <ul>${S.ticket.map(i => {
    const p = S.productos.get(i.id), falta = i.cant > p.stock;
    return `<li><div class="nom">${esc(i.nombre)}<small>${falta ? `<em>${p.stock > 0 ? 'Solo hay ' + cant(p.stock, p.unidad) : 'Sin existencias'}</em>` : `${$$(importe(i.precio, i.cant))}${i.cant === 1 ? '' : `, a ${$$(i.precio)}${i.unidad === 'kg' ? ' el kilo' : ''}`}`}</small></div>
      <div class="paso"><button data-a="menos" data-v="${esc(i.id)}" aria-label="Quitar uno de ${esc(i.nombre)}">${ico('menos')}</button><button class="num" data-a="cantidad" data-v="${esc(i.id)}" aria-label="Cambiar cantidad de ${esc(i.nombre)}">${cant(i.cant, i.unidad)}</button><button data-a="mas" data-v="${esc(i.id)}" aria-label="Agregar uno de ${esc(i.nombre)}">${ico('mas')}</button></div></li>`;
  }).join('') || `<li class="vacio"><p>${pad ? 'Toca lo que se llevan los Padres. Se descuenta del inventario y no se cobra.' : 'Toca un producto para empezar la venta.'}</p>${ult ? `<button class="ultima" data-a="ver-venta" data-v="${esc(ult.id)}"><span>Última venta, ${esc(fHora.format(ult.at))}</span><strong>${ult.pago === 'padres' ? 'Padres' : $$(ult.total)}</strong></button>` : ''}${renglonCaja()}</li>`}</ul>
    <div class="suma ${n ? '' : 'cero'}"><span>${pad ? 'No se cobra' : 'Total'}${n ? `<small>${plural(piezas, 'producto', 'productos')}</small>` : ''}</span><strong>${$$(total)}</strong></div>
    ${pad ? `<button class="btn fuerte ancho alto-btn" data-a="para" ${n ? '' : 'disabled'}>Registrar para Padres</button>` : `<div class="cobro"><p class="pregunta">¿Con cuánto paga?</p><div class="pagos billetes">${bs.map(c => `<button data-a="paga" data-v="${c}"${n && !alcanzaCambio(total, c) ? ' class="corto"' : ''} ${n ? '' : 'disabled'}><strong>${$$(c)}</strong><small>${n ? `Cambio ${$$(c - total)}${alcanzaCambio(total, c) ? '' : '<br>No alcanza'}` : ''}</small></button>`).join('')}</div>
    <div class="pagos otros"><button data-a="cobrar" ${n ? '' : 'disabled'}>Otra</button><button data-a="paga-con" data-v="tarjeta" ${n ? '' : 'disabled'}>Tarjeta</button><button data-a="paga-con" data-v="transferencia" ${n ? '' : 'disabled'}>Transferencia</button></div>
    <button class="btn fuerte ancho alto-btn exacto" data-a="paga" data-v="${total}" ${n ? '' : 'disabled'}>Pagó exacto</button></div>`}`;
  $('ul', t).scrollTop = y;
}
// Al cobrar, el cambio se queda en grande hasta que empieza la siguiente venta.
function pintarHecha(t) {
  const v = S.hecha, pad = v.pago === 'padres', c = v.recibido - v.total, d = c && S.aj.moneda === 'MXN' ? S.da || desglosar(c) : [];
  const cinta = `<p class="sello-ok">${ico('listo')}${pad ? 'Registrado' : 'Venta cobrada'}</p>`, pie = `<button class="btn" data-a="deshacer-venta" data-v="${esc(v.id)}">Corregir ${pad ? 'este registro' : 'esta venta'}</button><button class="btn fuerte" data-a="nueva-venta">Nueva venta</button>`;
  if (pad) { t.innerHTML = `<div class="resultado" role="status">${cinta}<div class="dar"><span>Para</span><strong style="--n:7">Padres</strong></div><p>${plural(redondear(v.items.reduce((k, i) => k + (i.unidad === 'kg' ? 1 : i.cant), 0)), 'producto', 'productos')} con valor de ${$$(totalDe(v.items))}. No se cobró y ya se descontó del inventario.</p></div>${pie}`; return; }
  t.innerHTML = `<div class="resultado" role="status">${cinta}<div class="dar"><span>${c ? 'Da de cambio' : v.pago === 'efectivo' ? 'Pago exacto' : 'Con ' + PAGOS[v.pago].toLowerCase()}</span><strong style="--n:${$$(c || v.total).length}">${$$(c || v.total)}</strong>
    ${d.length ? `<ul aria-label="Cómo dar el cambio">${d.map(([x, k]) => `<li class="${x >= 2000 ? 'billete' + colorBillete(x) : 'moneda'}">${k > 1 ? `<span>${k} de</span>` : ''}<b>${$$(x)}</b></li>`).join('')}</ul>` : ''}</div>
    ${c ? `<dl><div><dt>Total</dt><dd>${$$(v.total)}</dd></div><div><dt>Pagó con</dt><dd>${$$(v.recibido)}</dd></div></dl>` : `<p>${v.pago === 'efectivo' ? 'No hay que dar cambio.' : 'Venta registrada.'}</p>`}</div>${pie}`;
}
function vistaVender() {
  const h = resumen(ventasHoy()), cats = catsUsadas();
  if (S.cat && !cats.includes(S.cat)) S.cat = '';
  $('#vista').innerHTML = `<div class="vender"><section class="catalogo">
    <div class="arriba"><h1>¿Qué lleva?</h1><label class="busca">${ico('lupa')}<input id="busca" type="search" placeholder="Buscar o escanear" value="${esc(S.busca)}" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="Buscar producto"></label>
    ${administra() ? `<button class="hoy" data-a="ir" data-v="ventas"><span>Hoy ${S.cuentas.length ? 'se ha' : 'has'} vendido<strong>${$$(h.total)}</strong></span></button>` : `<p class="hoy quien"><span>Vende<strong>${esc(yo()?.nombre || '')}</strong></span></p>`}</div>
    <div class="cats" role="group" aria-label="Categorías">${['', ...cats].map(c => `<button data-a="cat" data-v="${esc(c)}" aria-pressed="${S.cat === c}" ${c ? `style="--c:${colorCat(c)};--f:${tinte(c)}"` : ''}>${esc(c || 'Todo')}</button>`).join('')}</div>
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
  abrirHoja(`Cobrar ${$$(totalDe(S.ticket))}`, `<div class="cuentas"><div><span>Paga con</span><strong id="recibido"></strong></div><div id="cambio" aria-live="polite"></div></div><p id="sin-cambio" hidden>Puede que en la caja no haya para dar ese cambio.</p>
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
  $('#sin-cambio').hidden = !(d > 0) || alcanzaCambio(total, r);
}
const registrarVenta = (pago, recibido) => unaVez(async () => {
  const items = S.ticket.map(i => ({ ...i })), pad = pago === 'padres', total = pad ? 0 : totalDe(items); if (!items.length || !(recibido >= total) || (pad && !administra())) return;
  const v = { id: uid(), at: Date.now(), items, total, pago, recibido, cancelada: false, ...firma(), ...(pago === 'efectivo' && cajaAbierta() && !esTelefono() ? { caja: cajaAbierta().id } : {}) }, habiaPoco = pocoCambio(), da = pago === 'efectivo' && recibido > total ? darCon(recibido, recibido - total) : null;
  const antes = items.map(i => [i.id, estado(S.productos.get(i.id))]);
  const c = mover(items.map(i => ({ id: i.id, d: -i.cant })), pad ? 'padres' : 'venta', v.id);
  clearTimeout(guardaTicket);
  await DB.guardar({ ventas: [v], productos: c.productos, movs: c.movs, kv: [{ id: 'ticket', v: [] }] });
  aplicar(c.productos); S.ventas.push(v); S.anual = null; S.ticket = []; S.modo = 'venta'; S.busca = ''; S.hecha = v; S.da = da; S.hechaEn = performance.now(); recalcular();
  const abierto = $('#ticket')?.classList.contains('abierto'), y = $('#fichas')?.scrollTop || 0;
  cerrarHoja(); pintar(); if (abierto) $('#ticket')?.classList.add('abierto'); if ($('#fichas')) $('#fichas').scrollTop = y;
  avisarCambios(antes); avisarCambio(habiaPoco);
});
// Un doble toque al cobrar no debe activar los botones que aparecen después.
const recienCobrada = () => performance.now() - S.hechaEn < 600;
const buscarVenta = id => S.ventas.find(x => x.id === id) || S.hist.find(x => x.id === id);
const cancelarVenta = (id, corregir) => unaVez(async () => {
  const v = buscarVenta(id); if (!v || v.cancelada) return;
  if (!puedeCancelar(v)) return toast('Esta venta ya solo la puede cancelar un administrador.');
  const n = { ...v, cancelada: true, ...(S.yo ? { cancelo: nomCuenta(S.yo) } : {}) }, c = mover(v.items.map(i => ({ id: i.id, d: i.cant })), 'cancelación', id);
  await guardarCajas(devolucion(v), { ventas: [n], productos: c.productos, movs: c.movs });
  aplicar(c.productos); S.ventas = S.ventas.map(y => y.id === id ? n : y); S.anual = null; S.hist = S.hist.map(y => y.id === id ? n : y); recalcular(); insignia(); if (S.hecha?.id === id) S.hecha = null;
  if (corregir && !S.ticket.length) { S.modo = v.pago === 'padres' ? 'padres' : 'venta'; S.ticket = v.items.filter(i => S.productos.get(i.id)?.activo).map(i => ({ ...i })); kv('ticket', S.ticket); }
  const abierto = $('#ticket')?.classList.contains('abierto'); cerrarHoja(); pintar(); if (corregir && abierto) $('#ticket')?.classList.add('abierto');
  toast(corregir ? 'Se anuló. Corrige y vuelve a registrar.' : v.pago === 'padres' ? 'Registro anulado. Los productos volvieron al inventario.' : 'Venta cancelada. Los productos volvieron al inventario.');
});

/* ---------- ventas ---------- */
const RANGOS = { hoy: 'Hoy', ayer: 'Ayer', semana: '7 días', mes: '30 días', ano: '12 meses' };
const fSem = new Intl.DateTimeFormat('es-MX', { weekday: 'short' }), fMes = new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' }), fLargo = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
const mayus = t => t[0].toUpperCase() + t.slice(1);
const renglonVenta = (v, conDia) => `<li><button data-a="ver-venta" data-v="${esc(v.id)}" class="${v.cancelada ? 'cancelada' : ''}"><time>${conDia ? esc(diaCorto(v.at)) + '<br>' : ''}${esc(fHora.format(v.at))}</time><span>${esc(v.items.map(i => (i.cant !== 1 ? cant(i.cant, i.unidad) + ' ' : '') + i.nombre).join(', '))}<small>${esc(nombrePago(v))}${S.cuentas.length && v.quien ? ', ' + esc(nomCuenta(v.quien, v)) : ''}</small></span><strong>${v.cancelada ? 'Cancelada' : v.pago === 'padres' ? '<em class="sin-cobro">Sin cobro</em>' : $$(v.total)}</strong></button></li>`;
const pestañasVentas = () => `<div class="segmento" role="group" aria-label="Ventas">${[['resumen', 'Resumen'], ['historial', 'Historial'], ['caja', 'Caja']].map(([k, t]) => `<button data-a="vt" data-v="${k}" aria-pressed="${S.vt === k}">${t}</button>`).join('')}</div>`;
async function cargarAnual() {
  const d = new Date(); try { S.anual = (await DB.ventasDesde(new Date(d.getFullYear(), d.getMonth() - 11, 1).getTime())).sort((a, b) => a.at - b.at); if (S.vista === 'ventas' && S.vt === 'resumen' && S.rango === 'ano') pintar(); } catch (e) { fallo(e); }
}
function vistaVentas() {
  if (S.vt === 'historial') return vistaHistorial();
  if (S.vt === 'caja') return vistaCaja();
  const ano = S.rango === 'ano'; if (ano && !S.anual) { cargarAnual(); if ($('.tablero')) return; }
  const todas = deCuenta(ano ? S.anual || [] : S.ventas), per = periodo(S.rango), l = entre(todas, per.desde, per.hasta), r = resumen(l), b = resumen(entre(todas, per.antes, per.antesHasta)), texto = COMPARA[S.rango][2];
  const prom = x => x.num ? Math.round(x.total / x.num / 100) * 100 : 0, ult = l.slice(-5).reverse(), catDe = id => S.productos.get(id)?.cat || 'Otros', porCat = porCategoria(r.productos, catDe);
  const cats = [...porCat].map(([t, v]) => ({ t, v, color: colorCat(t) })), orden = todasCats(); cats.sort((x, y) => orden.indexOf(x.t) - orden.indexOf(y.t));
  const chicas = cats.filter(x => x.color === SERIES[6]), partes = chicas.length > 1 ? [...cats.filter(x => x.color !== SERIES[6]), { t: 'Otras', v: chicas.reduce((n, x) => n + x.v, 0), color: SERIES[6] }] : cats;
  const pagos = Object.entries(PAGOS).map(([k, t], i) => ({ t, v: r.pagos[k] || 0, color: ['#7de3b0', '#6db8ff', '#b3a1ff'][i] }));
  $('#vista').innerHTML = `<div class="pagina tablero"><header class="titulo"><h1>Ventas</h1>${pestañasVentas()}</header>
    <div class="periodo"><div class="segmento" role="group" aria-label="Periodo">${Object.entries(RANGOS).map(([k, t]) => `<button data-a="rango" data-v="${k}" aria-pressed="${S.rango === k}">${t}</button>`).join('')}</div><span>${esc(mayus(S.rango === 'hoy' || S.rango === 'ayer' ? fLargo.format(per.desde) : ano ? `${fMes.format(per.desde)} a ${fMes.format(Date.now())}` : `${fFecha.format(per.desde)} a ${fFecha.format(Date.now())}`))}</span></div>${filtroCuentas()}
    <div class="cima"><section class="indicadores"><div class="principal-kpi"><h2>Vendido${S.rango === 'hoy' ? ' hoy' : S.rango === 'ayer' ? ' ayer' : ''}</h2><strong style="--n:${($$(r.total).length * .62).toFixed(1)}">${$$(r.total)}</strong>${diferencia(r.total, b.total, texto)}</div>
      <div><h2>Ventas</h2><strong>${fNum.format(r.num)}</strong>${diferencia(r.num, b.num)}</div><div><h2>Por venta</h2><strong>${$$(prom(r))}</strong>${diferencia(prom(r), prom(b))}</div><div><h2>Ganancia</h2><strong>${$$(Math.round(r.ganancia / 100) * 100)}</strong>${diferencia(r.ganancia, b.ganancia)}</div></section>
    <section class="tarjeta"><h2>${{ hora: 'Venta por hora', dia: 'Venta por día', mes: 'Venta por mes' }[per.tipo]}</h2>${graficaVentas(S.rango, todas, per)}</section></div>
    ${r.sinCosto ? `<p class="nota">La ganancia no incluye ${$$(r.sinCosto)} de productos sin costo registrado.</p>` : ''}
    <div class="pares"><section class="tarjeta"><header><h2>Lo que más se vende</h2><div class="segmento chico" role="group" aria-label="Ordenar por">${Object.entries(MEDIDAS).map(([k, t]) => `<button data-a="medida" data-v="${k}" aria-pressed="${S.medida === k}">${t}</button>`).join('')}</div></header>${graficaProductos(r.productos)}</section>
    <div class="apilados">${S.cuentas.length && S.de === null ? `<section class="tarjeta"><h2>Quién vendió</h2>${repartoCuentas(l)}</section>` : ''}<section class="tarjeta"><h2>Por categoría</h2>${r.total ? reparto(partes, r.total) : '<p class="vacio">Sin ventas en este periodo.</p>'}</section>
    <section class="tarjeta"><h2>Cómo te pagan</h2>${r.total ? reparto(pagos, r.total) : '<p class="vacio">Sin ventas en este periodo.</p>'}${r.padresNum ? `<p class="aparte">Aparte, los Padres se llevaron productos con valor de <b>${$$(r.padresValor)}</b>. No se suma a lo vendido.</p>` : ''}</section></div></div>
    <div class="pares"><section class="tarjeta"><h2>Tus horas fuertes</h2><p class="bajo-titulo">Promedio de las últimas 4 semanas</p>${graficaHoras(deCuenta(S.ventas))}</section>
    <section class="tarjeta"><header><h2>Últimas ventas</h2><button class="enlace" data-a="vt" data-v="historial">Ver historial</button></header>${ult.length ? `<ul class="lista">${ult.map(v => renglonVenta(v, S.rango !== 'hoy' && S.rango !== 'ayer')).join('')}</ul>` : '<p class="vacio">Todavía no hay ventas en este periodo.</p>'}</section></div></div>`;
}
function hojaVenta(id) {
  const v = buscarVenta(id); if (!v) return; const pad = v.pago === 'padres', valor = totalDe(v.items);
  abrirHoja(pad ? 'Registro de Padres' : `Venta de ${$$(v.total)}`, `<p class="texto">${esc(mayus(fLargo.format(v.at)))}, ${esc(fHora.format(v.at))}. ${pad ? `Valor de ${$$(valor)}, sin cobro.` : `${esc(nombrePago(v))}${v.recibido > v.total ? `: pagó con ${$$(v.recibido)}, cambio de ${$$(v.recibido - v.total)}` : ''}.`}${v.quien ? ` Registró: ${esc(nomCuenta(v.quien, v))}.` : ''}${v.cancelada ? ` <b>Cancelada${v.cancelo ? ' por ' + esc(v.cancelo) : ''}.</b>` : ''}</p>
    <ul class="renglones">${v.items.map(i => `<li><span>${esc(i.nombre)}</span><small>${cant(i.cant, i.unidad)} × ${$$(i.precio)}</small><strong>${$$(importe(i.precio, i.cant))}</strong></li>`).join('')}</ul>`,
    v.cancelada || !puedeCancelar(v) ? '' : `<button class="btn" data-a="cancelar-venta" data-v="${esc(id)}">${pad ? 'Anular este registro' : 'Cancelar esta venta'}</button>`, 'chica');
}

/* ---------- historial ---------- */
const inicioMes = (t, mas = 0) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth() + mas, 1).getTime(); };
let turno = 0; // si se cambia rápido de mes, solo se pinta el último
async function cargarMes() {
  const yo = ++turno; if (!S.mes) S.mes = inicioMes(Date.now());
  const [l, p] = await Promise.all([DB.ventasEntre(S.mes, inicioMes(S.mes, 1)), DB.primeraVenta()]);
  if (yo !== turno) return false; S.hist = l; S.primera = p; return true;
}
const navMes = () => `<div class="mes"><button class="redondo" data-a="mes" data-v="-1" aria-label="Mes anterior" ${S.primera < S.mes ? '' : 'disabled'}>${ico('atras')}</button><strong>${esc(mayus(fMes.format(S.mes)))}</strong><button class="redondo" data-a="mes" data-v="1" aria-label="Mes siguiente" ${S.mes < inicioMes(Date.now()) ? '' : 'disabled'}>${ico('sigue')}</button></div>`;
async function vistaHistorial() {
  try { if (!await cargarMes() || S.vista !== 'ventas' || S.vt !== 'historial') return; } catch (e) { return fallo(e); }
  $('#vista').querySelector('.pagina,.vender')?.remove();
  $('#vista').insertAdjacentHTML('beforeend', `<div class="pagina"><header class="titulo"><h1>Ventas</h1>${pestañasVentas()}</header>
    <div class="filtros">${navMes()}<label class="busca">${ico('lupa')}<input id="busca-h" type="search" placeholder="Buscar un producto en el mes" value="${esc(S.buscaH)}" autocomplete="off" aria-label="Buscar en el historial"></label>
    <label class="campo"><select id="filtro-h" aria-label="Mostrar">${[['', 'Todo'], ...Object.entries(PAGOS), ['padres', 'Padres'], ['canceladas', 'Canceladas']].map(([k, t]) => `<option value="${k}" ${S.filtroH === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>${filtroCuentas()}
    <div class="historial" id="historial"></div></div>`);
  pintarHistorial();
}
function pintarHistorial() {
  const q = plano(S.buscaH.trim()), f = S.filtroH, c = $('#historial'); if (!c) return;
  const l = deCuenta(S.hist).filter(v => (!f || (f === 'canceladas' ? v.cancelada : v.pago === f && !v.cancelada)) && (!q || v.items.some(i => plano(i.nombre).includes(q))));
  const dias = new Map(); for (const v of l) { const k = claveDia(v.at); if (!dias.has(k)) dias.set(k, []); dias.get(k).push(v); }
  if (!l.length) { c.innerHTML = `<p class="vacio grande">${S.hist.length ? 'No hay ventas que coincidan en este mes.' : 'No hay ventas en este mes.'}</p>`; return; }
  if (!dias.has(S.dia)) S.dia = [...dias.keys()].at(-1);
  const r = [...dias].reverse().map(([k, vs]) => [k, vs, resumen(vs)]), max = Math.max(...r.map(d => d[2].total), 1), t = resumen(l), [, vs, d] = r.find(y => y[0] === S.dia);
  c.innerHTML = `<div class="dias"><p class="mes-total"><span>${f || q ? 'Suma de lo encontrado' : 'Total del mes'}</span><strong>${$$(t.total)}</strong><small>${plural(t.num, 'venta', 'ventas')}</small></p><ul>${r.map(([k, v, y]) => `<li><button data-a="dia" data-v="${k}" aria-pressed="${k === S.dia}"><b>${new Date(v[0].at).getDate()}</b><span>${esc(mayus(fSem.format(v[0].at)))}<small>${plural(y.num, 'venta', 'ventas')}</small></span><strong>${$$(y.total)}</strong><i style="width:${(y.total / max * 100).toFixed(1)}%"></i></button></li>`).join('')}</ul></div>
    <section class="del-dia"><header><h3>${esc(mayus(fLargo.format(vs[0].at)))}</h3><strong>${$$(d.total)}</strong></header><ul class="lista">${[...vs].reverse().map(v => renglonVenta(v)).join('')}</ul></section>`;
}

/* ---------- padres ---------- */
async function vistaPadres() {
  try { if (!await cargarMes() || S.vista !== 'padres') return; } catch (e) { return fallo(e); }
  const l = S.hist.filter(v => v.pago === 'padres'), ok = l.filter(v => !v.cancelada), items = ok.flatMap(v => v.items), piezas = redondear(items.reduce((n, i) => n + (i.unidad === 'kg' ? 1 : i.cant), 0));
  const costo = items.reduce((n, i) => n + importe(i.costo || 0, i.cant), 0), g = new Map();
  for (const i of items) { const y = g.get(i.id) || { nombre: i.nombre, unidad: i.unidad, n: 0, valor: 0 }; y.n = redondear(y.n + i.cant); y.valor += importe(i.precio, i.cant); g.set(i.id, y); }
  $('#vista').querySelector('.pagina,.vender')?.remove();
  $('#vista').insertAdjacentHTML('beforeend', `<div class="pagina"><header class="titulo"><h1>Padres</h1><button class="btn fuerte" data-a="para-padres">${ico('mas')}Registrar productos</button></header>
    <div class="filtros">${navMes()}</div>
    <dl class="datos"><div><dt>Productos entregados</dt><dd>${fNum.format(piezas)}</dd></div><div><dt>Valor a precio de venta</dt><dd>${$$(ok.reduce((n, v) => n + totalDe(v.items), 0))}</dd></div><div><dt>Lo que te costó</dt><dd>${$$(costo)}</dd></div></dl>
    ${l.length ? `<div class="dos"><section class="bloque"><h3>Lo que se llevaron</h3><ul class="personas">${[...g.values()].sort((a, b) => b.n - a.n).map(y => `<li><span>${esc(y.nombre)}<small>Valor ${$$(y.valor)}</small></span><strong>${cant(y.n, y.unidad)}</strong></li>`).join('')}</ul></section>
    <section class="bloque"><h3>Registros</h3><ul class="lista">${[...l].reverse().map(v => `<li><button data-a="ver-venta" data-v="${esc(v.id)}" class="${v.cancelada ? 'cancelada' : ''}"><time>${esc(diaCorto(v.at))}<br>${esc(fHora.format(v.at))}</time><span>${esc(v.items.map(i => (i.cant !== 1 ? cant(i.cant, i.unidad) + ' ' : '') + i.nombre).join(', '))}</span><strong>${v.cancelada ? 'Anulado' : $$(totalDe(v.items))}</strong></button></li>`).join('')}</ul></section></div>` : '<p class="vacio grande">Este mes no hay productos registrados para los Padres. Lo que registres aquí se descuenta del inventario y no se suma a tus ventas.</p>'}</div>`);
}
/* ---------- inventario ---------- */
function pintarInventario() {
  const q = plano(S.buscaInv.trim());
  let l = activos().filter(p => S.inv === 'todos' || (S.inv === 'bajo' ? estado(p) === 'bajo' : estado(p) === 'agotado'));
  if (q) l = l.filter(p => plano(p.nombre + ' ' + p.cat).includes(q) || p.codigo === S.buscaInv.trim());
  const orden = todasCats(); l.sort((a, b) => orden.indexOf(a.cat) - orden.indexOf(b.cat) || a.nombre.localeCompare(b.nombre, 'es'));
  let cat = null;
  $('#inv').innerHTML = l.map(p => {
    const e = estado(p), d = diasRestantes(p, ritmo(p)), sep = p.cat !== cat ? `<li class="grupo"><i style="background:${colorCat(p.cat)}"></i>${esc(p.cat)}</li>` : ''; cat = p.cat;
    return sep + `<li class="prod"><button class="abre" data-a="editar" data-v="${esc(p.id)}">${S.fotos.get(p.id) ? `<img src="${esc(S.fotos.get(p.id))}" alt="" loading="lazy">` : dibujar(p)}<span>${esc(p.nombre)}</span></button><span class="precio">${$$(p.precio)}${p.unidad === 'kg' ? '<small> kg</small>' : ''}</span>
      <span class="alcanza">${p.stock > 0 && d < 60 ? (d < 1 ? 'Menos de un día' : 'Para ' + plural(Math.floor(d), 'día', 'días')) : ''}</span><span class="chip ${e}">${{ ok: '', bajo: 'Por acabarse', agotado: 'Agotado' }[e]}</span>
      <button class="existencia ${e}" data-a="contar" data-v="${esc(p.id)}" aria-label="Cambiar existencias de ${esc(p.nombre)}, hay ${cant(p.stock, p.unidad)}">${cant(p.stock, p.unidad)}</button></li>`;
  }).join('') || `<li class="vacio">${activos().length ? 'Ningún producto en esta lista.' : 'Agrega tu primer producto con nombre y precio. Lo demás puede esperar.'}</li>`;
}
function vistaInventario() {
  const t = activos(), b = t.filter(p => estado(p) === 'bajo').length, a = t.filter(p => estado(p) === 'agotado').length, valor = t.reduce((s, p) => s + importe(p.costo || 0, Math.max(0, p.stock)), 0);
  $('#vista').innerHTML = `<div class="pagina"><header class="titulo"><h1>Inventario</h1><button class="btn fuerte" data-a="nuevo">${ico('mas')}Agregar producto</button></header>
    <div class="filtros"><div class="segmento" role="group" aria-label="Mostrar">${[['todos', 'Todos', t.length], ['bajo', 'Por acabarse', b], ['agotado', 'Agotados', a]].map(([k, n, c]) => `<button data-a="inv" data-v="${k}" aria-pressed="${S.inv === k}">${n} <small>${c}</small></button>`).join('')}</div>
    <label class="busca">${ico('lupa')}<input id="busca-inv" type="search" placeholder="Buscar" value="${esc(S.buscaInv)}" autocomplete="off" aria-label="Buscar en inventario"></label></div>
    <div class="inventario"><p class="prod cabeza" aria-hidden="true"><span>Producto</span><span class="precio">Precio</span><span class="alcanza">Alcanza</span><span>Estado</span><span>Hay</span></p><ul id="inv"></ul></div>${valor ? `<p class="nota">Tienes ${$$(valor)} en mercancía, a precio de costo.</p>` : ''}</div>`;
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
  if (!administra()) return toast('Ese producto no está registrado. Avisa al administrador.');
  const p = id ? S.productos.get(id) : { nombre: '', cat: S.cat || inicial.cat || '', precio: 0, costo: 0, stock: '', min: '', unidad: 'pza', codigo: '', prov: inicial.prov || '', caja: '', ...inicial };
  fotoNueva = undefined; const pesos = c => c ? String(c / 100) : '', foto = id && S.fotos.get(id);
  const chips = (campo, l) => `<div class="rapidas">${l.map(([v, t]) => `<button type="button" data-a="poner-en" data-n="${campo}" data-v="${v}">${t}</button>`).join('')}</div>`, provs = [...S.provs.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  abrirHoja(id ? 'Editar producto' : 'Producto nuevo', `<form id="f-prod" data-v="${esc(id || '')}" ${p.cat ? 'data-cat="1"' : ''} ${p.prov || id ? 'data-prov="1"' : ''} autocomplete="off">
    <div class="principal"><label class="foto" id="foto">${foto ? `<img src="${esc(foto)}" alt="">` : ico('camara') + '<span>Foto</span>'}<input type="file" accept="image/*" name="foto" aria-label="Foto del producto"></label>
    <label class="campo"><span>Nombre</span><input name="nombre" value="${esc(p.nombre)}" placeholder="Sabritas con sal" autocapitalize="sentences" enterkeyhint="next" maxlength="80"></label></div>
    <div class="par"><div><label class="campo"><span>Precio de venta</span><span class="pesos"><input name="precio" inputmode="decimal" enterkeyhint="next" value="${pesos(p.precio)}" placeholder="0"></span></label>${chips('precio', preciosUsuales().map(n => [n / 100, $$(n)]))}</div>
    ${id ? `<div class="campo"><span>Hay</span><button type="button" class="falso" data-a="contar" data-v="${esc(id)}">${cant(p.stock, p.unidad)}</button></div>` : `<div><label class="campo"><span>¿Cuántos tienes?</span><input name="stock" inputmode="decimal" enterkeyhint="done" placeholder="0"></label>${chips('stock', [6, 12, 24, 48].map(n => [n, n]))}</div>`}</div>
    <fieldset class="elige"><legend>Categoría</legend>${todasCats().map(c => `<label style="--t:${tinte(c)};--c:${colorCat(c)}"><input type="radio" name="cat" value="${esc(c)}" ${c === p.cat ? 'checked' : ''}><span>${esc(c)}</span></label>`).join('')}<input name="catnueva" placeholder="Otra…" aria-label="Categoría nueva" maxlength="30"></fieldset>
    <fieldset class="elige"><legend>¿Quién te lo surte?</legend>${provs.map(v => `<label><input type="radio" name="prov" value="${esc(v.nombre)}" ${v.id === p.prov ? 'checked' : ''}><span>${esc(v.nombre)}</span></label>`).join('')}<input name="provnuevo" placeholder="${provs.length ? 'Otro…' : 'Nombre'}" aria-label="Proveedor nuevo" maxlength="40"></fieldset>
    <details ${id || inicial.codigo ? 'open' : ''}><summary>Más datos (opcional)</summary><div class="rejilla">
      <label class="campo"><span>Avisarme cuando queden</span><input name="min" inputmode="decimal" value="${esc(p.min)}" placeholder="5"></label>
      <label class="campo"><span>Lo que te cuesta</span><input name="costo" inputmode="decimal" value="${pesos(p.costo)}" placeholder="0"></label>
      <label class="campo"><span>Piezas por caja</span><input name="caja" inputmode="numeric" value="${esc(p.caja > 1 ? p.caja : '')}" placeholder="1"></label>
      <label class="campo"><span>Código de barras</span><input name="codigo" value="${esc(p.codigo)}" autocorrect="off" autocapitalize="off"></label>
      <label class="campo"><span>Se vende por</span><select name="unidad"><option value="pza">Pieza</option><option value="kg" ${p.unidad === 'kg' ? 'selected' : ''}>Kilo</option></select></label></div>
      ${id ? '<div id="movs" class="movs"></div>' : ''}</details></form>`,
    id ? `<button class="btn" data-a="quitar-producto" data-v="${esc(id)}">Quitar</button><button class="btn fuerte" form="f-prod" value="cerrar">Guardar cambios</button>` : `<button class="btn" form="f-prod" value="otro">Guardar y agregar otro</button><button class="btn fuerte" form="f-prod" value="cerrar">Guardar producto</button>`);
  if (!id) $('#f-prod [name=nombre]').focus();
  else DB.movsDe(id).then(l => { const m = $('#movs'); if (m && l.length) m.innerHTML = `<h3>Últimos movimientos</h3><ul>${l.slice(0, 12).map(x => `<li><span>${esc(x.tipo[0].toUpperCase() + x.tipo.slice(1))}</span><small>${esc(fDia.format(x.at))}, ${esc(fHora.format(x.at))}</small><strong>${x.delta > 0 ? '+' : ''}${cant(x.delta, p.unidad)}</strong><small>quedaron ${cant(x.queda, p.unidad)}</small></li>`).join('')}</ul>`; }).catch(() => {});
}
// Los precios que más se repiten en la tienda, para ponerlos con un toque.
function preciosUsuales() {
  const n = new Map(); activos().filter(p => p.unidad !== 'kg').forEach(p => n.set(p.precio, (n.get(p.precio) || 0) + 1));
  return [...new Set([...[...n].sort((a, b) => b[1] - a[1]).map(x => x[0]), 2000, 1500, 1000, 2500])].slice(0, 4).sort((a, b) => a - b);
}
const marcarRapidos = c => document.querySelectorAll(`.rapidas [data-n="${c.name}"]`).forEach(b => b.setAttribute('aria-pressed', c.value !== '' && Number(b.dataset.v) === leerNumero(c.value)));
// Mientras se escribe el nombre se propone la categoría y, con ella, quién la surte. Lo que se elige a mano no se cambia.
const PISTAS = [['Maruchan', /maruchan|nissin|ramen|\bsopas?\b|noodles/], ['Dulces', /mazapan|pulparindo|chicle|gomit|caramelo|\blucas\b|pelon|trident|bubulubu|bubaloo|carlos v|payaso|dulce|chamoy|skwinkles|panditas/],
  ['Helados', /paleta|helado|nieve|sandwich|vasito|magnum|\bbolis?\b|cornetto/], ['Refrescos', /\bcocas?\b|pepsi|sprite|fanta|boing|\bjugos?\b|\bagua\b|refresco|manzanita|sidral|squirt|mirinda|jumex|electrolit|gatorade|powerade|jarrito|penafiel|fresca|\b7 ?up\b/],
  ['Papitas', /sabritas|\bpap(a|as|itas)\b|dorito|cheeto|ruffles|frito|takis|chips|churrumais|rancherito|crujito|tostito|cacahuate|barcel|palomitas/], ['Dulces', /chocolate/]];
function adivinarCat(nombre) {
  const n = plano(nombre).trim(), uno = n.split(/\s+/)[0]; if (n.length < 3) return '';
  const igual = uno.length > 3 && activos().filter(p => plano(p.nombre).split(/\s+/)[0] === uno);
  if (igual?.length && igual.every(p => p.cat === igual[0].cat)) return igual[0].cat;
  return PISTAS.find(([, r]) => r.test(n))?.[0] || '';
}
function escribirProducto(t) {
  const f = t.form, marca = (campo, v) => f.querySelectorAll(`[name=${campo}]`).forEach(r => { r.checked = r.value === v; });
  if (t.name === 'cat') { f.dataset.cat = '1'; f.catnueva.value = ''; }
  if (t.name === 'catnueva') { f.dataset.cat = t.value ? '1' : ''; if (t.value) marca('cat', null); }
  if (t.name === 'prov') { f.dataset.prov = '1'; f.provnuevo.value = ''; }
  if (t.name === 'provnuevo') { f.dataset.prov = '1'; if (t.value) marca('prov', null); }
  if (t.name === 'precio' || t.name === 'stock') marcarRapidos(t);
  if (t.name === 'nombre' && !f.dataset.cat) marca('cat', adivinarCat(t.value));
  if ((t.name === 'nombre' || t.name === 'cat') && !f.dataset.prov) {
    const cat = new FormData(f).get('cat'), l = cat ? activos().filter(p => p.cat === cat && S.provs.has(p.prov)) : [];
    marca('prov', l.length && l.every(p => p.prov === l[0].prov) ? nomProv(l[0].prov) : null);
  }
}
// La tecla de intro del teclado lleva al siguiente campo y al final guarda.
function enterProducto(t) {
  const f = t.form;
  if (t.name === 'nombre') f.precio.focus(); else if (t.name === 'precio' && f.stock) f.stock.focus(); else if (t.name === 'codigo') t.blur(); else $('footer .fuerte', hoja).click();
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
  const cat = f.catnueva.value.trim() || new FormData(f).get('cat') || 'Otros', cambios = { productos: [], movs: [], proveedores: [], fotos: [], kv: [] };
  let prov = '', nuevoProv; const np = f.provnuevo.value.trim() || new FormData(f).get('prov') || '';
  if (np) { const e = [...S.provs.values()].find(x => plano(x.nombre) === plano(np)); if (e) prov = e.id; else { nuevoProv = { id: uid(), nombre: np }; prov = nuevoProv.id; cambios.proveedores.push(nuevoProv); } }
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
// Cada proveedor tiene su lista: la app propone cantidades y se pueden cambiar a mano.
const pedirDe = p => S.borrador[p.id] ?? (estado(p) === 'ok' ? 0 : sugerir(p, ritmo(p), S.aj.cubrir));
const productosDe = k => activos().filter(p => (S.provs.has(p.prov) ? p.prov : '') === k);
const listaDe = k => productosDe(k).map(p => ({ p, n: pedirDe(p) })).filter(l => l.n > 0).sort((a, b) => a.p.cat.localeCompare(b.p.cat, 'es') || a.p.nombre.localeCompare(b.p.nombre, 'es'));
const ponerBorrador = (id, n) => { S.borrador = { ...S.borrador, [id]: Math.max(0, redondear(n)) }; kv('borrador', S.borrador); };
const cajasDe = (p, n) => p.caja > 1 && n % p.caja === 0 ? `${plural(n / p.caja, 'caja', 'cajas')} de ${p.caja}` : '';
const gruposProv = () => [...[...S.provs.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map(v => v.id), ...(productosDe('').length ? [''] : [])];
function vistaPedidos() {
  const g = gruposProv(); if (!g.includes(S.prov)) S.prov = g.find(k => listaDe(k).length) ?? g[0] ?? null;
  const y = $('.provs ul')?.scrollLeft || 0; let c;
  if (S.prov === null) c = '<p class="vacio grande">Agrega un proveedor, elige qué productos te surte y aquí tendrás su lista lista para enviar.</p>';
  else {
    const ps = productosDe(S.prov).map(p => ({ p, n: pedirDe(p), e: estado(p) })), orden = { agotado: 0, bajo: 1, ok: 2 }, en = ps.filter(l => l.n > 0).length, costo = ps.reduce((t, l) => t + importe(l.p.costo || 0, l.n), 0);
    ps.sort((a, b) => orden[a.e] - orden[b.e] || a.p.nombre.localeCompare(b.p.nombre, 'es'));
    c = `<div class="historial"><div class="dias provs"><ul>${g.map(k => { const n = listaDe(k).length; return `<li><button data-a="ver-prov" data-v="${esc(k)}" aria-pressed="${k === S.prov}"><span>${esc(nomProv(k))}<small>${n ? plural(n, 'producto por pedir', 'productos por pedir') : 'Nada por pedir'}</small></span></button></li>`; }).join('')}</ul><button class="btn ancho" data-a="prov" data-v="">${ico('mas')}Agregar proveedor</button></div>
    <section class="del-dia lista-prov"><header><h3>${esc(nomProv(S.prov))}</h3>${S.prov ? `<button class="enlace" data-a="prov" data-v="${esc(S.prov)}">Organizar</button>` : ''}</header>
    ${S.prov ? '' : '<p class="nota">Estos productos no tienen proveedor. Agrega uno y elige cuáles te surte.</p>'}
    <ul>${ps.map(({ p, n, e }) => `<li class="${n ? '' : 'cero'}"><div class="que"><span>${esc(p.nombre)}</span><small>${e === 'ok' ? '' : `<i class="punto ${e}"></i>`}${esc(motivo(p))}${n && cajasDe(p, n) ? `. Pides ${cajasDe(p, n)}` : ''}</small></div>
      <div class="paso"><button data-a="ped-n" data-v="${esc(p.id)}" data-n="${n - (p.caja || 1)}" ${n ? '' : 'disabled'} aria-label="Pedir menos ${esc(p.nombre)}">${ico('menos')}</button><button class="num" data-a="pedir" data-v="${esc(p.id)}" aria-label="Escribir cuánto pedir de ${esc(p.nombre)}">${cant(n, p.unidad)}</button><button data-a="ped-n" data-v="${esc(p.id)}" data-n="${n + (p.caja || 1)}" aria-label="Pedir más ${esc(p.nombre)}">${ico('mas')}</button></div></li>`).join('') || '<li class="vacio">Este proveedor todavía no tiene productos. Toca Organizar para elegirlos.</li>'}</ul>
    ${ps.length ? `<footer><div class="sumas"><span>${en ? `<b>${plural(en, 'producto', 'productos')}</b> en la lista${costo ? `, cerca de ${$$(costo)}` : ''}` : 'La lista está vacía'}</span><button class="enlace" data-a="sugerencias">Volver a lo sugerido</button></div><button class="btn" data-a="llego" ${en ? '' : 'disabled'}>Ya llegó</button><button class="btn fuerte" data-a="sacar-lista" ${en ? '' : 'disabled'}>Sacar lista</button></footer>` : ''}</section></div>`;
  }
  $('#vista').innerHTML = `<div class="pagina"><header class="titulo"><h1>Pedidos</h1>${S.prov === null ? `<button class="btn fuerte" data-a="prov" data-v="">${ico('mas')}Agregar proveedor</button>` : `<button class="btn" data-a="compra">${ico('mas')}Sumar mercancía</button>`}</header>${c}</div>`;
  if ($('.provs ul')) $('.provs ul').scrollLeft = y;
}
function hojaPedir(id) {
  const p = S.productos.get(id), n = pedirDe(p);
  abrirHoja(p.nombre, `<form id="f-pedir" data-v="${esc(id)}"><label class="campo grande"><span>${p.unidad === 'kg' ? 'Kilos a pedir' : 'Piezas a pedir'}</span><input name="n" inputmode="decimal" value="${n || ''}" placeholder="0" autocomplete="off"></label></form>`, '<button class="btn fuerte" form="f-pedir">Poner en la lista</button>', 'chica');
  const c = $('#f-pedir input'); c.focus(); c.select();
}

/* La lista sale como imagen: por AirDrop llega a Fotos y de ahí se manda por WhatsApp como cualquier foto. */
const POR_HOJA = 24;
let listaLista = null; // { archivos, texto }
const cantidadTexto = (p, n) => p.unidad === 'kg' ? cant(n, 'kg') : plural(n, 'pieza', 'piezas');
const textoLista = (k, ls) => `Pedido Leoxxito${k ? ' para ' + nomProv(k) : ''}\n${fFecha.format(Date.now())}\n\n${ls.map(({ p, n }) => `• ${p.nombre}: ${cantidadTexto(p, n)}${cajasDe(p, n) ? ` (${cajasDe(p, n)})` : ''}`).join('\n')}`;
function recortar(x, t, ancho) { if (x.measureText(t).width <= ancho) return t; while (t && x.measureText(t + '…').width > ancho) t = t.slice(0, -1); return t.trimEnd() + '…'; }
async function dibujarLista(k, ls) {
  await Promise.all(['500 34px Outfit', '800 60px Outfit'].map(f => document.fonts.load(f)));
  const logo = new Image(); logo.src = 'data:image/svg+xml,' + encodeURIComponent(LOGO.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="720" ')); await logo.decode().catch(() => {});
  const hojas = Math.ceil(ls.length / POR_HOJA), W = 1080, M = 64, ALTO = 84, CAB = 260, fecha = fFecha.format(Date.now()), r = [];
  for (let h = 0; h < hojas; h++) {
    const fs = ls.slice(h * POR_HOJA, (h + 1) * POR_HOJA), c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = W; c.height = CAB + 40 + fs.length * ALTO + 110;
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); x.fillStyle = '#121016'; x.fillRect(0, 0, W, CAB);
    x.fillStyle = '#fff'; x.font = '800 68px Outfit, sans-serif'; x.fillText(recortar(x, k ? nomProv(k) : 'Lista de pedido', W - M * 2 - 340), M, 128);
    if (logo.naturalWidth) x.drawImage(logo, W - M - 270, 22, 270, 162);
    x.fillStyle = '#fff'; x.font = '500 34px Outfit, sans-serif'; x.fillText(`Pedido del ${fecha}`, M, 188); if (hojas > 1) { x.textAlign = 'right'; x.fillText(`Hoja ${h + 1} de ${hojas}`, W - M, 188); x.textAlign = 'left'; }
    fs.forEach(({ p, n }, i) => {
      const y = CAB + 40 + i * ALTO, q = cant(n, p.unidad), cj = cajasDe(p, n);
      if (i % 2) { x.fillStyle = '#f6f7f8'; x.fillRect(0, y, W, ALTO); }
      x.fillStyle = '#d0142f'; x.font = '800 44px Outfit, sans-serif'; x.textAlign = 'right'; x.fillText(q, M + 150, y + 57); x.textAlign = 'left';
      let ancho = W - M * 2 - 190; if (cj) { x.fillStyle = '#5f626b'; x.font = '500 30px Outfit, sans-serif'; x.textAlign = 'right'; x.fillText(cj, W - M, y + 54); ancho -= x.measureText(cj).width + 24; x.textAlign = 'left'; }
      x.fillStyle = '#17181c'; x.font = '600 38px Outfit, sans-serif'; x.fillText(recortar(x, p.nombre, ancho), M + 190, y + 55);
    });
    x.fillStyle = '#5f626b'; x.font = '500 32px Outfit, sans-serif'; x.fillText(plural(ls.length, 'producto', 'productos') + ' en total', M, c.height - 42);
    const b = await new Promise(ok => c.toBlob(ok, 'image/png')); if (!b) throw new Error('No se pudo dibujar la lista');
    r.push(new File([b], `Pedido ${(k ? nomProv(k) : 'Leoxxito').replace(/[\\/:*?"<>|]/g, ' ')} ${claveDia(Date.now())}${hojas > 1 ? ` (${h + 1})` : ''}.png`, { type: 'image/png' }));
  }
  return r;
}
const sacarLista = () => unaVez(async () => {
  const k = S.prov, ls = listaDe(k); if (!ls.length) return;
  listaLista?.urls.forEach(u => URL.revokeObjectURL(u));
  const archivos = await dibujarLista(k, ls), urls = archivos.map(f => URL.createObjectURL(f)); listaLista = { archivos, urls, texto: textoLista(k, ls) };
  const puede = !DB.PRUEBA && !!navigator.canShare?.({ files: archivos });
  abrirHoja(`Lista de ${k ? nomProv(k) : 'productos sin proveedor'}`, `<p class="texto">${DB.PRUEBA ? 'En la app instalada, desde aquí la mandas por AirDrop.' : 'Toca Compartir y elige AirDrop. Llega como foto y desde el otro dispositivo la mandas por WhatsApp.'}</p>${urls.map(u => `<img class="hoja-lista" src="${u}" alt="Lista de pedido con ${plural(ls.length, 'producto', 'productos')}">`).join('')}`,
    `<button class="btn" data-a="copiar">Copiar como texto</button>${DB.PRUEBA ? '' : puede ? '<button class="btn fuerte" data-a="compartir">Compartir</button>' : '<button class="btn fuerte" data-a="descargar">Guardar imagen</button>'}`);
});
const descargar = f => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };

/* Proveedor: nombre y qué productos surte. */
function hojaProv(id) {
  const v = S.provs.get(id) || { nombre: '' }, ps = activos().sort((a, b) => (b.prov === id && !!id) - (a.prov === id && !!id) || (!!a.prov - !!b.prov) || a.nombre.localeCompare(b.nombre, 'es'));
  abrirHoja(id ? 'Organizar proveedor' : 'Proveedor nuevo', `<form id="f-prov" data-v="${esc(id)}"><label class="campo"><span>Nombre</span><input name="nombre" value="${esc(v.nombre)}" autocomplete="off" maxlength="40"></label>
    ${ps.length ? `<fieldset class="surte"><legend>Productos que te surte</legend>${ps.map(p => `<label><input type="checkbox" name="surte" value="${esc(p.id)}" ${id && p.prov === id ? 'checked' : ''}><span>${esc(p.nombre)}</span><small>${p.prov && p.prov !== id && S.provs.has(p.prov) ? 'Ahora con ' + esc(nomProv(p.prov)) : ''}</small></label>`).join('')}</fieldset>` : ''}</form>`,
    `${id ? `<button class="btn" data-a="quitar-prov" data-v="${esc(id)}">Quitar</button>` : ''}<button class="btn fuerte" form="f-prov">Guardar proveedor</button>`);
  if (!id) $('#f-prov [name=nombre]').focus();
}
const guardarProv = f => unaVez(async () => {
  const nombre = f.nombre.value.trim().replace(/\s+/g, ' '), id = f.dataset.v || uid(); if (!nombre) return toastEnHoja('Falta el nombre.');
  if ([...S.provs.values()].some(v => v.id !== id && plano(v.nombre) === plano(nombre))) return toastEnHoja('Ya tienes un proveedor con ese nombre.');
  const si = new Set([...f.querySelectorAll('[name=surte]:checked')].map(c => c.value)), v = { ...S.provs.get(id), id, nombre };
  const productos = activos().filter(p => si.has(p.id) !== (p.prov === id)).map(p => ({ ...p, prov: si.has(p.id) ? id : '' }));
  await DB.guardar({ proveedores: [v], productos }); S.provs.set(id, v); aplicar(productos); S.prov = id; cerrarHoja(); pintar();
});

// Mercancía que llegó: se revisa y se suma al inventario.
let rec;
function hojaRecibir(items = []) {
  rec = { items };
  abrirHoja('Mercancía que llegó', `<p class="texto">${items.length ? 'Revisa lo que llegó de verdad y corrige si falta algo.' : 'Elige los productos que llegaron y cuántos.'}</p>
    <ul class="recibir" id="rec"></ul>${selector()}`, `<span class="crece" id="rec-total"></span><button class="btn fuerte" data-a="guardar-recepcion">Sumar al inventario</button>`);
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
  const c = mover(rec.items.filter(i => i.cant > 0).map(i => ({ id: i.id, d: i.cant, costo: i.costo })), 'compra'), b = { ...S.borrador };
  rec.items.forEach(i => delete b[i.id]);
  await DB.guardar({ productos: c.productos, movs: c.movs, kv: [{ id: 'borrador', v: b }] });
  aplicar(c.productos); S.borrador = b; cerrarHoja(); pintar(); insignia();
  toast(`Inventario actualizado con ${plural(c.productos.length, 'producto', 'productos')}`, null, 'bien');
});
const selector = () => `<div class="selector"><label class="busca">${ico('lupa')}<input id="elegir" type="search" placeholder="Buscar producto para agregar" autocomplete="off" aria-label="Buscar producto para agregar"></label><ul id="opciones"></ul></div>`;
function pintarOpciones() {
  const e = $('#elegir'), q = plano(e.value.trim()), ya = new Set(rec.items.map(i => i.id));
  const l = activos().filter(p => !ya.has(p.id) && (plano(p.nombre + ' ' + p.cat).includes(q) || (q && p.codigo === e.value.trim()))).sort((a, b) => a.stock - b.stock).slice(0, 12);
  $('#opciones').innerHTML = l.map(p => `<li><button data-a="elegir" data-v="${esc(p.id)}">${ico('mas')}<span>${esc(p.nombre)}</span><small>${p.stock > 0 ? 'Hay ' + cant(p.stock, p.unidad) : 'Agotado'}</small></button></li>`).join('') || '<li class="vacio">No encontramos ese producto.</li>';
}

/* ---------- avisos (hoja) ---------- */
function hojaAvisos() {
  const l = porAgotarse(), pedirPermiso = puedeAvisar() && Notification.permission === 'default';
  abrirHoja('Avisos', `${pedirPermiso ? '<div class="permiso"><p>Activa las notificaciones para enterarte en cuanto algo se esté acabando.</p><button class="btn" data-a="notificaciones">Activar</button></div>' : ''}
    <ul class="avisos">${l.map(p => `<li><div class="que"><span>${esc(p.nombre)}</span><small>${esc(motivo(p))}</small></div><span class="chip ${estado(p)}">${estado(p) === 'agotado' ? 'Agotado' : 'Por acabarse'}</span></li>`).join('') || '<li class="vacio">Todo surtido. Te avisaremos cuando algo se esté acabando.</li>'}</ul>`,
    l.length ? '<button class="btn fuerte ancho" data-a="ir-pedir">Preparar listas de pedido</button>' : '');
}

/* ---------- ajustes ---------- */
function ajusteClave() {
  const c = Candado.datos;
  if (rol() !== 'super') return '';
  const con = S.cuentas.length > 0;
  if (!c?.pin && !con) return '<section class="ajuste"><div><h3>Contraseña</h3><p>Pide 6 números para entrar a la app. Funciona sin internet.</p></div><button class="btn fuerte" data-a="clave-crear">Crear contraseña</button></section>';
  return `<section class="ajuste"><div><h3>${con ? 'Tu contraseña' : 'Contraseña'}</h3><p>${con ? 'Es la del super administrador. Cada cuenta se pide' : 'Se pide'} al abrir la app y después de un rato sin usarla. No aparece con una venta a medias en pantalla.</p>${Candado.corta ? '<p class="consejo">La tuya tiene 4 números. Cámbiala por una de 6, es mucho más difícil de adivinar.</p>' : ''}
    <label class="campo corto"><span>Pedirla después de</span><select id="clave-min">${[[5, '5 minutos'], [15, '15 minutos'], [30, '30 minutos'], [60, '1 hora']].map(([n, t]) => `<option value="${n}" ${n === c.minutos ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
    <div class="juntos"><button class="btn${Candado.corta ? ' fuerte' : ''}" data-a="clave-cambiar">Cambiar</button>${con ? '' : '<button class="btn" data-a="clave-quitar">Quitar</button>'}</div></section>`;
}
function vistaAjustes() {
  const n = puedeAvisar() ? Notification.permission : 'no', dias = S.respaldo ? Math.floor((Date.now() - S.respaldo) / DIA) : null;
  $('#vista').innerHTML = `<div class="pagina angosta"><header class="titulo"><h1>Ajustes</h1></header>
    ${ajusteCuentas()}${DB.PRUEBA ? '' : ajusteSincro() + ajusteAparatos() + ajusteClave()}
    <section class="ajuste"><div><h3>Notificaciones</h3><p>${{ granted: 'Activadas. Te avisan en el momento en que un producto llega a su mínimo, y una vez al día al abrir la app.', denied: 'Están bloqueadas. Actívalas en Ajustes del dispositivo, Notificaciones, Leoxxito.', default: 'Te avisan en el momento en que un producto se está acabando.', no: 'Funcionan cuando la app está instalada en la pantalla de inicio.' }[n]}</p></div>${n === 'default' ? '<button class="btn" data-a="notificaciones">Activar</button>' : ''}</section>
    <section class="ajuste"><div><h3>Copia de seguridad</h3><p>${DB.PRUEBA ? 'En la versión de prueba no se guarda nada. En la app instalada podrás guardar una copia en Archivos o iCloud.' : `${Sincro.estado.activa ? '' : 'Tus datos viven solo en este aparato. '} Guarda una copia en Archivos o iCloud cada semana. ${dias === null ? 'Aún no has guardado ninguna.' : dias === 0 ? 'La última es de hoy.' : `La última es de hace ${plural(dias, 'día', 'días')}.`}`}</p></div>${DB.PRUEBA ? '' : '<div class="juntos"><button class="btn" data-a="respaldar">Guardar copia</button><label class="btn">Restaurar<input type="file" id="restaurar" accept=".json,application/json"></label></div>'}</section>
    ${DB.PRUEBA ? '' : '<section class="ajuste" id="ajuste-version">' + ajusteVersion() + '</section><section class="ajuste"><div><h3>Uso sin internet</h3><p id="sin-red">Comprobando…</p></div></section>'}
    <form id="f-ajustes" class="ajuste"><div><h3>Pedidos y avisos</h3></div><div class="rejilla">
      <label class="campo"><span>Cada pedido debe alcanzar para (días)</span><input name="cubrir" inputmode="numeric" value="${S.aj.cubrir}"></label><label class="campo"><span>Avisarme si alcanza para menos de (días)</span><input name="aviso" inputmode="numeric" value="${S.aj.aviso}"></label>
      <label class="campo"><span>Avisar si queda menos cambio que</span><span class="pesos"><input name="cambio" inputmode="decimal" value="${S.aj.cambio / 100}"></span></label>
      <label class="campo"><span>Moneda</span><select name="moneda">${['MXN', 'USD', 'EUR', 'COP', 'GTQ', 'PEN', 'ARS', 'CLP'].map(m => `<option ${m === S.aj.moneda ? 'selected' : ''}>${m}</option>`).join('')}</select></label></div><button class="btn">Guardar ajustes</button></form>
    <section class="ajuste"><div><h3>Empezar de cero</h3><p>Borra productos, ventas y pedidos de este aparato.</p></div><button class="btn" data-a="borrar-todo">Borrar todo</button></section></div>`;
}
const ajusteVersion = () => S.nueva ? '<div><h3>Hay una versión nueva</h3><p>Tarda unos segundos y conserva tus productos y ventas.</p></div><button class="btn fuerte" data-a="actualizar">' + ico('renovar') + '<span>Actualizar</span></button>'
  : '<div><h3>Actualizaciones</h3><p id="version">Cuando haya una versión nueva verás un botón para instalarla.</p></div><button class="btn" data-a="buscar-version">Buscar ahora</button>';
async function pintarSinRed() {
  const lista = await listaSinInternet(), e = $('#sin-red');
  if (e) e.textContent = lista ? 'Lista. La app completa está guardada en este aparato y abre sin conexión.' : 'Todavía no. Deja la app abierta un momento con internet y vuelve a entrar.';
}
async function respaldar() {
  const tablas = {}; for (const t of TABLAS) tablas[t] = await DB.todo(t);
  tablas.kv = tablas.kv.filter(x => x.id !== 'cuentas'); // las cuentas y sus números no salen del aparato en una copia
  const f = new File([JSON.stringify({ app: 'leoxxito', version: 1, fecha: new Date().toISOString(), tablas })], `Leoxxito ${claveDia(Date.now())}.json`, { type: 'application/json' });
  let listo = false;
  if (navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f] }); listo = true; } catch (e) { if (e.name === 'AbortError') return; }
  if (!listo) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  S.respaldo = Date.now(); kv('respaldo', S.respaldo); pintar();
}
// Restaurar o empezar de cero cambia los datos, no las cuentas de este aparato.
const misCuentas = () => S.cuentas.length ? [{ id: 'cuentas', v: S.cuentas }] : [];
async function restaurar(file) {
  let d; try { d = JSON.parse(await file.text()); } catch { }
  const mal = validarRespaldo(d); if (mal) return toast(mal, null, 'mal');
  confirmar('Restaurar copia', `La copia tiene ${plural(d.tablas.productos.filter(p => p.activo).length, 'producto', 'productos')} y ${plural(d.tablas.ventas.length, 'venta', 'ventas')}. Reemplazará todo lo que hay ahora en este aparato${Sincro.estado.activa ? ' y lo separará de los demás' : ''}.`, 'Restaurar', async () => { Sincro.olvidar(); await DB.reemplazarTodo({ ...d.tablas, kv: [...d.tablas.kv.filter(x => x.id !== 'cuentas'), ...misCuentas()] }); await cargar(); S.hecha = null; cerrarHoja(); pintar(); insignia(); toast('Copia restaurada', null, 'bien'); });
}
async function permisoAvisos() {
  const r = await Notification.requestPermission(); cerrarHoja(); pintar(); insignia();
  toast(r === 'granted' ? 'Notificaciones activadas' : 'No se activaron. Puedes cambiarlo en los Ajustes del dispositivo.', null, r === 'granted' ? 'bien' : '');
}

/* ---------- arranque vacío ---------- */
// En iPad y iPhone, Safari y la app instalada guardan datos por separado: hay que instalar antes de empezar.
const instalada = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const faltaInstalar = () => !DB.PRUEBA && !instalada() && !S.aqui && (/iPad|iPhone/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
async function listaSinInternet() {
  try { const k = (await caches.keys()).find(x => x.startsWith('leoxxito-')); return !!k && !!navigator.serviceWorker.controller && !!(await (await caches.open(k)).match('./')); } catch { return false; }
}
function vistaBienvenida() {
  if (faltaInstalar()) { $('#vista').innerHTML = `<div class="bienvenida"><div class="gran-logo">${LOGO}</div><h1>Instala la app</h1><ol class="pasos"><li>Toca Compartir en Safari. Si no lo ves, está en el menú de los tres puntos.</li><li>Elige «Agregar a pantalla de inicio».</li><li>Abre Leoxxito desde su icono, con internet la primera vez.</li></ol><p>Tus ventas se guardan dentro de la app instalada, no en Safari.</p><button class="enlace" data-a="usar-aqui">Usar aquí de todos modos</button></div>`; return; }
  $('#vista').innerHTML = `<div class="bienvenida"><h1 class="gran-logo">${LOGO}</h1><p>Agrega un producto con su nombre y su precio, y ya puedes vender.</p><button class="btn fuerte" data-a="empezar">Agregar mi primer producto</button><button class="btn" data-a="ver-ejemplo">Probar con productos de ejemplo</button>${Sincro.disponible ? '<button class="btn" data-a="sincro-unir">Tengo un código de mi otro aparato</button>' : ''}<label class="enlace">Restaurar una copia<input type="file" id="restaurar" accept=".json,application/json"></label></div>`;
}

/* ---------- pintar ---------- */
const pintar1 = () => { const y = $('#vista').scrollTop; pintar(); $('#vista').scrollTop = y; };
// En el iPhone el botón va arriba de la pantalla, y nunca aparece con una venta a medias para no mover lo que se está tocando.
function tiraNueva() {
  if (S.nueva && !S.ticket.length && !$('.tira-nueva')) $('#vista').insertAdjacentHTML('afterbegin', `<button class="tira-nueva" data-a="actualizar">${ico('renovar')}<span>Hay una versión nueva</span><b>Actualizar</b></button>`);
}
function hayVersionNueva() {
  if (S.nueva) return; S.nueva = true; if (!S.iniciada) return;
  pintarMenu(); tiraNueva(); if ($('#ajuste-version')) $('#ajuste-version').innerHTML = ajusteVersion();
}
// Al entrar otra cuenta no queda abierto nada de la anterior. La venta a medias sí: es la que está sobre el mostrador.
function cambioDeCuenta() {
  cerrarHoja(); document.querySelectorAll('.toast').forEach(t => t.remove());
  // En el teléfono el super administrador viene a enterarse, no a vender: empieza en las ventas.
  Object.assign(S, { vista: inicio(), modo: 'venta', hecha: null, busca: '', cat: '', de: null }); if (S.lista) { pintar(); setTimeout(pedirCaja, 50); }
}
const inicio = () => S.cuentas.length && rol() === 'super' && matchMedia('(max-width: 600px)').matches ? 'ventas' : 'vender';
const VISTAS = { vender: vistaVender, ventas: vistaVentas, padres: vistaPadres, inventario: vistaInventario, pedidos: vistaPedidos, ajustes: vistaAjustes };
function pintar() {
  document.body.classList.toggle('sin-menu', !S.iniciada);
  if (!S.iniciada) { $('#menu').innerHTML = ''; return vistaBienvenida(); }
  if (!administra()) { S.vista = 'vender'; S.modo = 'venta'; }
  if (S.vista === 'ajustes' && rol() !== 'super') S.vista = 'vender';
  pintarMenu(); VISTAS[S.vista](); if (S.vista === 'ajustes' && !DB.PRUEBA) { pintarSinRed(); verAparatos(); }
  $('.ejemplo')?.remove();
  tiraNueva();
  if (S.ejemplo) $('#vista').insertAdjacentHTML('afterbegin', `<p class="ejemplo"><span>${DB.PRUEBA ? 'Versión de prueba: los productos y precios son de ejemplo y nada se guarda.' : 'Estos productos y precios son de ejemplo.'}</span>${DB.PRUEBA || !puede('borrar-todo') ? '' : '<button data-a="borrar-todo">Empezar con los míos</button>'}</p>`);
}
const vaciarTodo = async () => { if (!DB.PRUEBA) Sincro.olvidar(); await DB.reemplazarTodo({ kv: [{ id: 'iniciada', v: true }, { id: 'ajustes', v: S.aj }, ...misCuentas()] }); await cargar(); S.iniciada = true; S.vista = 'inventario'; S.cat = ''; S.hecha = null; cerrarHoja(); pintar(); insignia(); };

/* ---------- acciones ---------- */
const A = {
  ir: v => { S.vista = v; pintar(); $('#vista').scrollTop = 0; },
  modo: v => { if (!S.ticket.length) S.hecha = null; S.modo = v; pintarTicket(); },
  para: () => registrarVenta('padres', 0), 'para-padres': () => { S.hecha = null; S.modo = 'padres'; A.ir('vender'); },
  vt: v => { S.vt = v; if (v === 'historial') { S.mes = inicioMes(Date.now()); S.dia = S.buscaH = S.filtroH = ''; } A.ir('ventas'); },
  mes: v => { S.mes = inicioMes(S.mes, Number(v)); S.dia = ''; pintar(); }, dia: v => { S.dia = v; const y = $('.dias ul').scrollTop, h = $('.dias ul').scrollLeft; pintarHistorial(); $('.dias ul').scrollTo(h, y); },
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
  rango: v => { S.rango = v; if (v === 'ano') S.anual = null; pintar1(); }, medida: v => { S.medida = v; pintar1(); }, 'ver-venta': hojaVenta, 'cancelar-venta': v => cancelarVenta(v),
  inv: v => { S.inv = v; pintar(); }, contar: hojaContar, editar: v => hojaProducto(v), nuevo: v => hojaProducto('', /^\d{6,14}$/.test(v) ? { codigo: v } : { nombre: v || '' }),
  'modo-contar': (v, b) => { $('#f-contar').modo.value = v; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#f-contar [name=n]').focus(); },
  'quitar-producto': v => { const p = S.productos.get(v); confirmar(`¿Quitar ${p.nombre}?`, 'Ya no aparecerá para vender. Las ventas anteriores se conservan.', 'Quitar', async () => { const n = { ...p, activo: false }; await DB.guardar({ productos: [n] }); S.productos.set(v, n); S.ticket = S.ticket.filter(i => i.id !== v); kv('ticket', S.ticket); cerrarHoja(); pintar(); insignia(); toast(`${p.nombre} ya no está en la lista`); }); },
  'ver-prov': v => { S.prov = v; pintar(); }, 'ped-n': (v, b) => { ponerBorrador(v, Number(b.dataset.n)); pintar1(); }, pedir: hojaPedir, prov: hojaProv, 'sacar-lista': sacarLista,
  sugerencias: () => { const b = { ...S.borrador }; productosDe(S.prov).forEach(p => delete b[p.id]); S.borrador = b; kv('borrador', b); pintar1(); },
  llego: () => hojaRecibir(listaDe(S.prov).map(({ p, n }) => ({ id: p.id, nombre: p.nombre, cant: n, costo: p.costo, unidad: p.unidad }))), compra: () => hojaRecibir(), 'guardar-recepcion': guardarRecepcion,
  elegir: v => { const p = S.productos.get(v); rec.items.push({ id: v, nombre: p.nombre, cant: p.caja > 1 ? p.caja : 1, costo: p.costo, unidad: p.unidad }); $('#elegir').value = ''; $('#opciones').innerHTML = ''; pintarRec(); },
  'quitar-prov': v => { const n = S.provs.get(v).nombre; confirmar(`¿Quitar a ${n}?`, 'Sus productos se quedan en el inventario, sin proveedor.', 'Quitar', async () => { const ps = [...S.productos.values()].filter(p => p.prov === v).map(p => ({ ...p, prov: '' })); await DB.quitar('proveedores', v, ps); S.provs.delete(v); aplicar(ps); S.prov = null; cerrarHoja(); pintar(); }); },
  copiar: async () => { try { await navigator.clipboard.writeText(listaLista.texto); toastDentro('Lista copiada como texto'); } catch { toastEnHoja('No se pudo copiar.'); } },
  compartir: async () => { try { await navigator.share({ files: listaLista.archivos }); } catch (e) { if (e.name !== 'AbortError') toastEnHoja('No se pudo abrir Compartir. Mantén el dedo sobre la imagen para guardarla o copia el texto.'); } },
  descargar: () => listaLista.archivos.forEach(descargar),
  avisos: hojaAvisos, 'ir-pedir': () => { cerrarHoja(); S.vista = 'pedidos'; S.prov = null; pintar(); },
  notificaciones: permisoAvisos, respaldar: () => unaVez(respaldar),
  'borrar-todo': () => confirmar(S.ejemplo ? 'Empezar con mis productos' : '¿Borrar todo?', S.ejemplo ? 'Se borran los productos y ventas de ejemplo, y también cualquier cosa que hayas agregado durante la prueba.' : `Se borran todos los productos, ventas y pedidos de este aparato${Sincro.estado.activa ? ' y se separa de los demás, que conservan los suyos' : '. Solo podrás recuperarlos si guardaste una copia'}.`, S.ejemplo ? 'Empezar' : 'Borrar todo', vaciarTodo),
  'usar-aqui': () => { S.aqui = true; pintar(); },
  empezar: async () => { await kv('iniciada', true); S.iniciada = true; S.vista = 'vender'; pintar(); hojaProducto(''); },
  'ver-ejemplo': async () => { await DB.reemplazarTodo(datosEjemplo()); await cargar(); pintar(); insignia(); },
  confirmado: () => unaVez(async () => { const f = trasConfirmar; trasConfirmar = null; if (f) await f(); }),
  bloquear: () => Candado.bloquear(), de: v => { S.de = v === '*' ? null : v; pintar1(); }, cuenta: hojaCuenta, 'cuenta-pausa': pausarCuenta, 'cuentas-crear': () => Candado.datos?.pin ? hojaCrearCuentas() : Candado.crear(hojaCrearCuentas), 'clave-crear': () => Candado.crear(), 'clave-cambiar': () => Candado.cambiar(), 'clave-quitar': () => Candado.quitar(),
  caja: hojaCaja, 'caja-abrir': () => { conteo = null; hojaAbrirCaja(); }, 'caja-igual': cajaIgual, 'caja-contar': () => { conteo = null; hojaConteo('abrir'); }, 'caja-cerrar': () => { conteo = null; hojaConteo('cerrar'); }, 'caja-recontar': () => hojaConteo('cerrar', !conteo?.piezas),
  'caja-modo': (v, b) => hojaConteo(v, !!b.dataset.n), 'caja-mas': v => pasoConteo(v, 1), 'caja-menos': v => pasoConteo(v, -1), 'caja-mover': hojaDinero, 'caja-cierre': hojaCierre,
  'caja-monto': v => { $('#f-dinero').monto.value = v; }, 'caja-nota': v => { $('#f-dinero').nota.value = v; }, 'caja-guia': hojaGuia, 'caja-seguir': seguirGuia, 'caja-asi': cerrarAsi, 'caja-borrar': borrarCaja, 'caja-borrar-todas': borrarCierres,
  'poner-en': (v, b) => { const c = $('#f-prod').elements[b.dataset.n]; c.value = v; marcarRapidos(c); },
  cerrar: cerrarHoja,
  actualizar: async () => {
    document.querySelectorAll('[data-a=actualizar]').forEach(b => { b.disabled = true; b.classList.add('girando'); const t = $('span', b); if (t) t.textContent = 'Un momento'; });
    try { sessionStorage.setItem('leoxxito-estrena', '1'); clearTimeout(guardaTicket); await kv('ticket', S.ticket); } catch { }
    const r = await navigator.serviceWorker.getRegistration(); if (r?.waiting) r.waiting.postMessage('actualizar'); else Candado.recargar();
  },
  'buscar-version': async (v, b) => {
    b.disabled = true; $('#version').textContent = 'Buscando…';
    let t = 'Hace falta internet para buscar.';
    try { const r = await navigator.serviceWorker.getRegistration(); await r.update(); t = r.installing || r.waiting ? 'Hay una versión nueva. Se está preparando.' : 'Tienes la versión más reciente.'; } catch { }
    if ($('#version')) $('#version').textContent = t; b.disabled = false;
  },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  if (b.closest('.toast')) b.closest('.toast').remove();
  if (!puede(b.dataset.a)) return;
  A[b.dataset.a]?.(b.dataset.v, b);
});
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  // Quien solo vende no guarda nada que no sea una cantidad de su venta.
  if (!administra() && f.id !== 'f-cant' && f.id !== 'f-caja') return;
  if (f.id === 'f-caja') guardarConteoCaja(f);
  if (f.id === 'f-cuadre') guardarCuadre(f);
  if (f.id === 'f-dinero') guardarDinero(f);
  if (f.id === 'f-cant') { const n = leerNumero(f.cant.value); if (!(n >= 0)) return toastEnHoja('Escribe una cantidad, por ejemplo 2.'); cambiarTicket(f.dataset.v, n, true); cerrarHoja(); }
  if (f.id === 'f-contar') guardarConteo(f);
  if (f.id === 'f-prod') guardarProducto(f, e.submitter?.value === 'otro');
  if (f.id === 'f-prov') guardarProv(f);
  if (f.id === 'f-unir' && puede('sincro-unir')) unirAparato(f);
  if (f.id === 'f-aparato' && puede('aparato')) guardarAparato(f);
  if (f.id === 'f-cuentas' && puede('cuentas-crear')) crearCuentas(f);
  if (f.id === 'f-cuenta' && puede('cuenta')) guardarCuenta(f);
  if (f.id === 'f-pedir') { const n = f.n.value.trim() ? leerNumero(f.n.value) : 0; if (!(n >= 0)) return toastEnHoja('Escribe una cantidad, por ejemplo 12.'); ponerBorrador(f.dataset.v, n); cerrarHoja(); pintar1(); }
  if (f.id === 'f-ajustes' && puede('ajustes')) unaVez(async () => { const c = Math.round(leerNumero(f.cubrir.value)), a = Math.round(leerNumero(f.aviso.value)), k = aCentavos(f.cambio.value); if (!(c >= 1 && c <= 60) || !(a >= 0 && a <= 30)) return toast('Usa entre 1 y 60 días para pedidos y entre 0 y 30 para avisos.', null, 'mal'); if (!(k >= 0)) return toast('Escribe desde cuánto avisar del cambio, por ejemplo 200. Con 0 no avisa.', null, 'mal'); S.aj = { ...S.aj, cubrir: c, aviso: a, cambio: k, moneda: f.moneda.value }; await kv('ajustes', S.aj); prepararFormato(); recalcularCaja(); pintar(); insignia(); toast('Ajustes guardados', null, 'bien'); });
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'busca') { S.busca = t.value; pintarFichas(); }
  if (t.id === 'busca-h') { S.buscaH = t.value; pintarHistorial(); }
  if (t.id === 'busca-inv') { S.buscaInv = t.value; pintarInventario(); }
  if (t.form?.id === 'f-caja') sumarConteo();
  if (t.form?.id === 'f-cuadre') quedaCaja();
  if (t.id === 'elegir') pintarOpciones();
  if (t.form?.id === 'f-prod') escribirProducto(t);
  if (t.dataset.rec) { const i = rec.items[t.dataset.k]; if (t.dataset.rec === 'cant') { i.txt = t.value; i.cant = t.value.trim() ? leerNumero(t.value) : 0; } else { i.txtc = t.value; i.costo = t.value.trim() ? aCentavos(t.value) : 0; } totalRec(); }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'restaurar' && t.files[0] && puede('restaurar')) { const f = t.files[0]; t.value = ''; restaurar(f); }
  if (t.id === 'clave-min' && puede('clave-min')) { Candado.minutos(Number(t.value)); toast('Ajustes guardados', null, 'bien'); }
  if (t.id === 'filtro-h') { S.filtroH = t.value; pintarHistorial(); }
  if (t.name === 'foto' && t.files[0]) try { fotoNueva = await leerFoto(t.files[0]); $('#foto').querySelectorAll('img,svg,span').forEach(x => x.remove()); $('#foto').insertAdjacentHTML('afterbegin', `<img src="${fotoNueva}" alt="">`); } catch { toastEnHoja('No se pudo leer esa foto. Prueba con otra.'); }
});
// Lector de códigos Bluetooth: escribe muy rápido y termina con Enter.
let lectura = '', ultima = 0;
document.addEventListener('keydown', e => {
  if (Candado.tecla(e)) return;
  const t = e.target, campo = t.matches?.('input,textarea,select');
  if (t.form?.id === 'f-prod' && e.key === 'Enter' && t.type !== 'radio') { e.preventDefault(); return enterProducto(t); }
  if (t.id === 'busca' && e.key === 'Enter') { const p = porCodigo(t.value.trim()) || (listaVender().length === 1 && t.value.trim() ? listaVender()[0] : null); if (p) { S.busca = t.value = ''; agregar(p.id); pintarFichas(); } else if (/^\d{6,14}$/.test(t.value.trim())) noRegistrado(t.value.trim()); return; }
  if (hoja.open && $('#teclado')) {
    const k = e.key === 'Backspace' ? 'borrar' : e.key === ',' ? '.' : e.key;
    if (TECLAS.includes(k)) { e.preventDefault(); tecla(k); } else if (k === 'Enter' && !$('#registrar').disabled) { e.preventDefault(); A.registrar(); }
    return;
  }
  if (campo || hoja.open) return;
  const ahora = performance.now(); if (ahora - ultima > 80) lectura = ''; ultima = ahora;
  if (e.key === 'Enter' && lectura.length >= 6) { e.preventDefault(); const c = lectura, p = porCodigo(c); lectura = ''; if (S.vista !== 'vender') A.ir('vender'); p ? agregar(p.id) : noRegistrado(c); }
  else if (e.key.length === 1) lectura += e.key;
});
const noRegistrado = c => administra() ? toast('Ese código no está registrado', ['Agregar producto', 'nuevo', c]) : toast('Ese código no está registrado. Avisa al administrador.');
const porCodigo = c => c && activos().find(p => p.codigo === c);

// Con el teclado abierto la hoja sube para que sus botones no queden tapados.
const medirTeclado = () => {
  const v = window.visualViewport, abierto = window.innerHeight - v.height > 120;
  document.documentElement.classList.toggle('teclado', abierto);
  document.documentElement.style.setProperty('--alto', v.height + 'px');
  document.documentElement.style.setProperty('--corrido', (abierto ? v.offsetTop : 0) + 'px');
};
for (const t of ['resize', 'scroll']) window.visualViewport?.addEventListener(t, medirTeclado);

/* ---------- iPad y iPhone iguales ---------- */
// Lo que llega del otro aparato se guarda al instante, pero la pantalla solo se vuelve a dibujar en una pausa:
// nunca debajo del dedo ni mientras se escribe.
let toco = 0, porPintar;
document.addEventListener('pointerdown', () => { toco = performance.now(); }, { capture: true, passive: true });
function pintarEnPausa() {
  clearTimeout(porPintar);
  if (hoja.open || ocupado || performance.now() - toco < 1500 || /INPUT|SELECT/.test(document.activeElement?.tagName)) { porPintar = setTimeout(pintarEnPausa, 800); return; }
  const y = $('#fichas')?.scrollTop || 0, abierto = $('#ticket')?.classList.contains('abierto');
  pintar1(); if ($('#fichas')) $('#fichas').scrollTop = y; if (abierto) $('#ticket')?.classList.add('abierto');
}
async function llegaronDatos() {
  const antes = activos().map(p => [p.id, estado(p)]); await cargar(true); S.anual = null; S.iniciada = true; if (S.cuentas.length && (!S.yo || S.fuera) && !S.ticket.length) Candado.bloquear();
  avisarCambios(antes.filter(([id]) => S.productos.get(id)?.activo)); pintarEnPausa();
}
const textoSincro = () => {
  const e = Sincro.estado, n = e.pendientes ? `${plural(e.pendientes, 'cambio', 'cambios')} por enviar. ` : '';
  if (e.error === 'servidor') return n + 'El servicio no responde. Tus ventas están guardadas aquí y se enviarán después.';
  if (e.error) return n + 'Sin internet. Puedes seguir vendiendo; se enviará al volver la conexión.';
  return n || !e.ultima ? n + 'Sincronizando…' : `Todo al día. Última vez: ${fHora.format(e.ultima)}`;
};
function pintarSincro() { const e = $('#sincro'); if (e) e.textContent = textoSincro(); }
function ajusteSincro() {
  if (!Sincro.disponible) return '';
  if (!Sincro.estado.activa) return '<section class="ajuste"><div><h3>iPad y iPhone iguales</h3><p>Junta ventas e inventario de tus aparatos cuando hay internet. Empieza en el que ya tiene tus productos.</p></div><div class="juntos"><button class="btn fuerte" data-a="sincro-activar">Activar aquí</button><button class="btn" data-a="sincro-unir">Tengo un código</button></div></section>';
  return `<section class="ajuste"><div><h3>iPad y iPhone iguales</h3><p id="sincro">${esc(textoSincro())}</p></div><div class="juntos"><button class="btn fuerte" data-a="sincro-codigo">Unir otro aparato</button><button class="btn" data-a="sincro-ya">Sincronizar ahora</button><button class="enlace" data-a="sincro-quitar">Separar este aparato</button></div></section>`;
}
// Los aparatos unidos, para saber si están al día y poder quitar uno perdido.
const hace = ms => ms < 90000 ? 'Conectado hace un momento' : ms < 3600000 ? `Conectado hace ${Math.round(ms / 60000)} min` : ms < DIA ? `Conectado hace ${plural(Math.round(ms / 3600000), 'hora', 'horas')}` : `Conectado hace ${plural(Math.round(ms / DIA), 'día', 'días')}`;
const ajusteAparatos = () => Sincro.disponible && Sincro.estado.activa ? `<section class="ajuste cuentas-l"><div><h3>Aparatos unidos</h3></div><ul id="aparatos">${listaAparatos()}</ul></section>` : '';
const listaAparatos = () => S.aparatos ? S.aparatos.map(a => `<li><button data-a="aparato" data-v="${esc(a.id)}"><span>${esc(a.nombre)}<small>${a.este ? 'Este aparato' : hace(a.hace)}</small></span>${ico('sigue')}</button></li>`).join('') : '<li class="vacio">Buscando…</li>';
async function verAparatos() {
  if (!$('#aparatos')) return;
  try { S.aparatos = await Sincro.aparatos(); } catch { if (!S.aparatos && $('#aparatos')) $('#aparatos').innerHTML = '<li class="vacio">Se ven cuando hay internet.</li>'; return; }
  if ($('#aparatos')) $('#aparatos').innerHTML = listaAparatos();
}
function hojaAparato(id) {
  const a = S.aparatos?.find(x => x.id === id); if (!a) return;
  abrirHoja(a.nombre, `<form id="f-aparato" data-v="${esc(id)}" autocomplete="off"><label class="campo"><span>Nombre</span><input name="nombre" value="${esc(a.nombre)}" maxlength="24"></label><p class="texto">${a.este ? 'Es el que tienes en la mano.' : hace(a.hace) + '.'}</p></form>`, (a.este ? '' : `<button class="btn" data-a="aparato-quitar" data-v="${esc(id)}">Quitar aparato</button>`) + '<button class="btn fuerte" form="f-aparato">Guardar</button>', 'chica');
}
const guardarAparato = f => unaVez(async () => {
  const nombre = f.nombre.value.trim().replace(/\s+/g, ' '); if (!nombre) return toastEnHoja('Falta el nombre.');
  try { await Sincro.nombrar(f.dataset.v, nombre); cerrarHoja(); verAparatos(); } catch (e) { fallaSincro(e); }
});
// Lo llama la sincronización cuando el servidor dice que este aparato ya no pertenece a la tienda.
async function meRetiraron() {
  S.ticket = []; clearTimeout(guardaTicket); await DB.reemplazarTodo({}); Candado.olvidarTodo();
  try { sessionStorage.setItem('leoxxito-retirado', '1'); } catch { } location.reload();
}
const fallaSincro = e => { console.warn(e); toastEnHoja(e.message === 'ocupada' ? (conRegistros() ? 'Ya hay una tienda activada en otro aparato. Si la buena es esta, toca allá «Separar este aparato» y vuelve a activar aquí.' : 'Ya hay una tienda activada. En el otro aparato toca «Unir otro aparato» y usa aquí el código.') : e.servidor ? 'El servicio no respondió bien. Intenta otra vez en un momento.' : 'Hace falta internet para este paso.'); };
// Unirse reemplaza lo que hay. Un aparato con registros propios nunca se une: se activa, y son los demás los que copian de él.
const conRegistros = () => !S.ejemplo && !Sincro.estado.activa && (S.productos.size > 0 || S.ventas.length > 0);
const NO_SE_UNE = 'Este aparato ya tiene productos o ventas, y unirlo los reemplazaría. Toca aquí «Activar aquí» y usa el código en el otro aparato.';
function hojaUnir() {
  if (conRegistros()) return abrirHoja('Tus registros se quedan aquí', `<p class="texto">${NO_SE_UNE}</p><p class="texto">Si lo que hay aquí era solo de prueba, usa antes «Borrar todo», al final de Ajustes.</p>`, '<button class="btn fuerte" data-a="cerrar">Entendido</button>', 'chica');
  abrirHoja('Unir este aparato', `<p class="texto">En el aparato que ya tiene tus productos entra a Ajustes, toca «Unir otro aparato» y escribe aquí los 8 números.</p><form id="f-unir"><label class="campo grande"><span>Código</span><input name="codigo" inputmode="numeric" autocomplete="off" maxlength="9" placeholder="0000 0000"></label></form>`, '<button class="btn fuerte" form="f-unir">Unir</button>', 'chica');
  $('#f-unir input').focus();
}
const unirAparato = f => unaVez(async () => {
  // Se vuelve a mirar la base, por si otra ventana registró algo mientras tanto.
  if (conRegistros() || (!S.ejemplo && ((await DB.todo('productos')).length || (await DB.todo('ventas')).length))) return toastEnHoja(NO_SE_UNE);
  const c = f.codigo.value.replace(/\D/g, ''); if (c.length !== 8) return toastEnHoja('El código tiene 8 números.');
  const b = $('footer .btn', hoja); b.disabled = true; b.textContent = 'Uniendo…';
  try {
    const r = await Sincro.unir(c);
    if (r !== 'listo') { toastEnHoja(r === 'espera' ? 'Hubo demasiados intentos. Espera 10 minutos.' : 'Ese código no es correcto o ya venció. Pide uno nuevo.'); return; }
    S.yo = ''; await cargar(); S.iniciada = true; S.hecha = null; S.vista = 'vender'; cerrarHoja(); pintar(); insignia(); if (S.cuentas.length) Candado.bloquear();
    if (Sincro.estado.error) toast('Quedó unido. Lo que falta llegará cuando vuelva el internet'); else toast('Listo, este aparato ya tiene los datos de tu tienda', null, 'bien');
  } catch (e) { fallaSincro(e); } finally { b.disabled = false; b.textContent = 'Unir'; }
});
Object.assign(A, {
  'sincro-activar': () => {
    if (!S.ejemplo && !conRegistros()) return toast('Actívalo primero en el aparato que tiene tus productos, y une este con el código');
    if (S.ejemplo) return toast('Primero toca «Empezar con los míos» para no enviar los productos de ejemplo');
    abrirHoja('Activar en este aparato', '<p class="texto">Se enviará una copia cifrada de tus productos y ventas. Solo tus aparatos pueden leerla. Hazlo en el que tiene los datos buenos; los demás se unen después con un código.</p>', '<button class="btn fuerte" data-a="sincro-activar-ya">Activar</button>', 'chica');
  },
  'sincro-activar-ya': (v, b) => unaVez(async () => {
    b.disabled = true; b.textContent = 'Activando…';
    try { await Sincro.activar(); cerrarHoja(); pintar(); toast('Activado. Ahora une tu otro aparato', null, 'bien'); } catch (e) { fallaSincro(e); } finally { b.disabled = false; b.textContent = 'Activar'; }
  }),
  'sincro-codigo': () => unaVez(async () => {
    abrirHoja('Unir otro aparato', '<p class="texto">Preparando el código…</p>', '', 'chica');
    try { const c = await Sincro.codigo(); $('.cuerpo', hoja).innerHTML = `<p class="texto">En el otro aparato abre Leoxxito, toca «Tengo un código» y escribe:</p><p class="codigo-unir">${c.slice(0, 4)} ${c.slice(4)}</p><p class="texto">Sirve una sola vez y vence en 10 minutos. No lo compartas con nadie más.</p>`; } catch (e) { fallaSincro(e); }
  }),
  aparato: hojaAparato,
  'aparato-quitar': v => { const a = S.aparatos.find(x => x.id === v); confirmar(`¿Quitar ${a.nombre}?`, 'Hazlo solo si se perdió o ya no es tuyo. Dejará de recibir tus datos desde ahora. La próxima vez que abra la app con internet, se borrará de él toda la información de la tienda, también las ventas que no haya enviado.', 'Quitar', async () => { try { await Sincro.quitar(v); cerrarHoja(); S.aparatos = null; pintar(); toast(`${a.nombre} ya no está unido`, null, 'bien'); } catch (e) { fallaSincro(e); } }); },
  'sincro-unir': hojaUnir, 'sincro-ya': () => { Sincro.sincronizar(); pintarSincro(); },
  'sincro-quitar': () => confirmar('¿Separar este aparato?', 'Conserva sus datos, pero ya no recibirá ni enviará ventas. Para volver a unirlo hará falta un código del otro aparato.', 'Separar', async () => { await Sincro.desunir(); cerrarHoja(); pintar(); }),
});

/* ---------- arranque ---------- */
let diaVisto = claveDia(Date.now());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !S.iniciada) return;
  if (claveDia(Date.now()) !== diaVisto) { diaVisto = claveDia(Date.now()); recalcular(); if (!hoja.open) pintar(); }
  avisoDelDia(); pedirCaja();
});
(async () => {
  try {
    Candado.iniciar();
    await DB.abrir(async () => { await cargar(); if (!hoja.open) pintar(); });
    if (!DB.PRUEBA) Sincro.iniciar({ alRecibir: llegaronDatos, alRetirar: meRetiraron, alCambiar: pintarSincro }).catch(e => console.warn(e));
    if (DB.PRUEBA) await DB.reemplazarTodo(datosEjemplo());
    await cargar(); S.lista = true; pintar(); if (S.cuentas.length && !S.yo) Candado.bloquear();
    if (DB.PRUEBA) return;
    insignia(); navigator.storage?.persist?.().catch(() => {});
    if ('serviceWorker' in navigator) {
      const habia = !!navigator.serviceWorker.controller; let recargado = false;
      if (!habia) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!faltaInstalar()) toast('Lista para usarse sin internet', null, 'bien'); }, { once: true });
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !recargado) { recargado = true; Candado.recargar(); } });
      navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'avisos') hojaAvisos(); });
      const r = await navigator.serviceWorker.register('sw.js'), ofrecer = () => { if (!r.waiting || !navigator.serviceWorker.controller) return; if (faltaInstalar() || (!S.iniciada && !hoja.open)) r.waiting.postMessage('actualizar'); else hayVersionNueva(); };
      ofrecer(); r.addEventListener('updatefound', () => r.installing?.addEventListener('statechange', ofrecer));
      // La app puede quedarse abierta días: al volver a ella se busca si hay algo nuevo, como mucho una vez por hora.
      let buscada = Date.now(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - buscada > 3600000) { buscada = Date.now(); r.update().catch(() => {}); } });
      if (sessionStorage.getItem('leoxxito-retirado')) { sessionStorage.removeItem('leoxxito-retirado'); toast('Este aparato se quitó de la tienda y sus datos se borraron'); }
      if (sessionStorage.getItem('leoxxito-estrena')) { sessionStorage.removeItem('leoxxito-estrena'); toast('Listo, ya tienes la versión nueva', null, 'bien'); }
    }
    if (S.iniciada && !Candado.datos && !S.cuentas.length && !localStorage.getItem('leoxxito-clave-aviso')) { localStorage.setItem('leoxxito-clave-aviso', '1'); toast('Ya puedes ponerle contraseña a la app', ['Crear', 'clave-crear']); }
    avisoDelDia(); pedirCaja(); if (location.hash === '#avisos') { history.replaceState(null, '', './'); hojaAvisos(); }
    if (S.iniciada && !S.ejemplo && administra() && S.ventas.length > 20 && Date.now() - S.respaldo > 7 * DIA) toast('Conviene guardar una copia de tus datos', ['Guardar', 'respaldar']);
  } catch (e) {
    console.error(e); $('#vista').innerHTML = '<div class="bienvenida"><h1>No se pudo abrir</h1><p>El iPad no dejó leer los datos guardados. Cierra la app por completo y vuelve a abrirla. No borres el icono: ahí están tus datos.</p></div>';
  }
})();
