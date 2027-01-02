/* Caja: el dinero en efectivo del iPad. Una sola para todas las cuentas.
   Se cuenta al abrir y al cerrar; entre medias la app suma lo cobrado en efectivo y resta el cambio.
   El teléfono solo la mira: el dinero está junto al iPad. */
const esTelefono = () => Math.min(screen.width, screen.height) < 500;
const cajaAbierta = () => S.cajas.findLast(c => !c.cierra);
const ultimaCerrada = () => S.cajas.filter(c => c.cierra).sort((a, b) => a.cierra - b.cierra).at(-1);
const conPiezas = () => S.aj.moneda === 'MXN';
const quienSoy = () => S.cuentas.length && S.yo ? nomCuenta(S.yo) : '';
const ventasDeCaja = c => S.ventas.filter(v => v.caja === c.id && !v.cancelada);

// Lo que debería haber y una idea de en qué billetes y monedas está.
function recalcularCaja() {
  const c = cajaAbierta(); S.dinero = c ? cuentaCaja(c, ventasDeCaja(c), conPiezas()) : null;
}
const pocoCambio = () => !!S.dinero && S.aj.cambio > 0 && S.dinero.chico < S.aj.cambio;
// Con qué billetes sí se puede cobrar. Sin caja abierta no se opina.
const alcanzaCambio = (total, recibido) => esTelefono() || !S.dinero || recibido === total || (S.dinero.piezas ? !!dar(juntar(S.dinero.piezas, piezas(recibido)), recibido - total) : S.dinero.saldo >= recibido - total);

// Las piezas que conviene entregar: las que hay en la caja; sin ese dato, las menos posibles.
const darCon = (recibido, c) => { const p = S.dinero?.piezas && !esTelefono() && dar(juntar(S.dinero.piezas, piezas(recibido)), c); return p ? DENOMS.filter(d => p[d]).map(d => [d, p[d]]) : desglosar(c); };

async function guardarCajas(l, mas = {}) {
  await DB.guardar({ ...mas, cajas: l });
  for (const c of l) { const i = S.cajas.findIndex(x => x.id === c.id); if (i < 0) S.cajas.push(c); else S.cajas[i] = c; }
  S.cajas.sort((a, b) => a.abre - b.abre); recalcularCaja();
}

/* ---------- abrir ---------- */
// Al empezar el día en el iPad. Nunca con una venta a medias ni encima de otra ventana, y si se deja para después no insiste.
function pedirCaja() {
  if (DB.PRUEBA || esTelefono() || S.ejemplo || !S.iniciada || faltaInstalar() || !activos().length || S.ticket.length || hoja.open) return;
  if (Candado.cerrado) return Candado.despues(() => setTimeout(pedirCaja, 50));
  const hoy = inicioDia(), c = cajaAbierta(); if (c ? c.abre >= hoy : (ultimaCerrada()?.cierra || 0) >= hoy) return;
  let luego = ''; try { luego = localStorage.getItem('leoxxito-caja-luego'); } catch { } if (luego === claveDia(Date.now())) return;
  (vioGuia() ? hojaAbrirCaja : hojaGuia)(); hoja.addEventListener('close', () => { if (Candado.cerrado) return; if (!cajaAbierta() || cajaAbierta().abre < hoy) try { localStorage.setItem('leoxxito-caja-luego', claveDia(Date.now())); } catch { } }, { once: true });
}
function hojaAbrirCaja() {
  const c = cajaAbierta(), u = ultimaCerrada();
  if (c) return hojaConteo('relevo');
  if (!(u?.queda > 0)) return hojaConteo('abrir');
  abrirHoja('Abrir caja', `<p class="texto">${inicioDia(u.cierra) === inicioDia() ? 'Hace un rato' : `El ${esc(fLargo.format(u.cierra))}`} quedó este dinero para dar cambio. ¿Sigue igual?</p><p class="dinero-grande">${$$(u.queda)}</p>`,
    `<button class="btn" data-a="caja-contar">Contar de nuevo</button><button class="btn fuerte" data-a="caja-igual">Sí, hay ${$$(u.queda)}</button>`, 'chica');
}
const nuevaCaja = (total, conteo, igual) => ({ id: uid(), abre: Date.now(), abrio: quienSoy(), total, conteo, ...(igual ? { igual: true } : {}), movs: [], cierra: 0 });
const cajaIgual = () => unaVez(async () => {
  const u = ultimaCerrada(); if (cajaAbierta() || !u) return;
  await guardarCajas([nuevaCaja(u.queda, u.piezas || null, true)]); cerrarHoja(); pintar1(); toast(`Caja abierta con ${$$(u.queda)}`, null, 'bien');
});

/* ---------- contar ---------- */
let conteo = null; // lo que se acaba de contar, mientras se decide si cuadra
const TITULO_CAJA = { abrir: 'Abrir caja', cerrar: 'Cerrar caja', relevo: 'Empezar el día' };
function hojaConteo(modo, soloTotal = !conPiezas()) {
  const AYUDA = soloTotal ? '' : ' Toca cada billete o moneda que vayas contando, o escribe cuántos hay.';
  const c = cajaAbierta(), celda = d => `<div class="pieza"><button type="button" class="${d >= 2000 ? 'billete' + colorBillete(d) : 'moneda'}" data-a="caja-mas" data-v="${d}" aria-label="Agregar uno de ${$$(d)}">${$$(d)}</button><input name="d${d}" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="0" value="${conteo?.piezas?.[d] || ''}" aria-label="Cuántos de ${$$(d)}"><button type="button" class="quita" data-a="caja-menos" data-v="${d}" aria-label="Quitar uno de ${$$(d)}">${ico('menos')}</button><output id="suma-${d}"></output></div>`;
  const texto = { abrir: `Cuenta el dinero que hay en la caja antes de empezar a vender.${AYUDA}`, cerrar: `Cuenta todo el dinero que hay en la caja.${AYUDA}`, relevo: c && `La caja del ${fLargo.format(c.abre)} se quedó abierta. Cuenta lo que hay ahora: con eso se cierra aquella y empieza la de hoy.${AYUDA}` }[modo];
  abrirHoja(TITULO_CAJA[modo], `<form id="f-caja" data-v="${modo}" autocomplete="off"><p class="texto">${esc(texto)}</p>${soloTotal
    ? `<label class="campo grande"><span>Dinero en la caja</span><span class="pesos"><input name="total" inputmode="decimal" placeholder="0"></span></label>`
    : `<div class="piezas"><div><h3>Billetes</h3>${DENOMS.filter(d => d >= 2000).map(celda).join('')}</div><div><h3>Monedas</h3>${DENOMS.filter(d => d < 2000).map(celda).join('')}</div></div>`}</form>`,
    `<p class="suma-caja"><span>Total</span><strong id="suma-caja">${$$(0)}</strong></p>${conPiezas() ? `<button class="enlace" data-a="caja-modo" data-v="${modo}" data-n="${soloTotal ? '' : '1'}">${soloTotal ? 'Contar por piezas' : 'Escribir solo el total'}</button>` : ''}<button class="btn fuerte" form="f-caja">${{ abrir: 'Abrir caja', cerrar: 'Ya conté', relevo: 'Empezar el día' }[modo]}</button>`, soloTotal ? 'chica' : '');
  sumarConteo();
}
function leerConteo() {
  const f = $('#f-caja'); if (!f) return null;
  if (f.total) { const t = f.total.value.trim() ? aCentavos(f.total.value) : NaN; return { total: t, piezas: null, vacio: !f.total.value.trim() }; }
  const p = {}; let total = 0, vacio = true;
  for (const d of DENOMS) { const t = f['d' + d].value.trim(); if (t) vacio = false; const n = t ? Number(t) : 0; if (!Number.isInteger(n) || n < 0) return { total: NaN }; if (n) { p[d] = n; total += n * d; } }
  return { total, piezas: p, vacio };
}
function sumarConteo() { $('#hoja .error')?.remove(); const e = $('#suma-caja'); if (e) { const c = leerConteo(); e.textContent = $$(c.total || 0); for (const d of DENOMS) { const o = $('#suma-' + d); if (o) o.textContent = c.piezas?.[d] ? $$(c.piezas[d] * d) : ''; } } }
function pasoConteo(d, k) { const i = $(`#f-caja [name=d${d}]`); i.value = Math.max(0, (Number(i.value) || 0) + k); sumarConteo(); }
const guardarConteoCaja = f => unaVez(async () => {
  const c = leerConteo(), modo = f.dataset.v; if (c.vacio) return toastEnHoja('Escribe cuánto hay. Si la caja está vacía, pon 0.');
  if (!(c.total >= 0)) return toastEnHoja('Revisa los números: solo cantidades enteras de cada pieza.');
  const abierta = cajaAbierta();
  if (modo === 'abrir') { if (abierta) return cerrarHoja(); await guardarCajas([nuevaCaja(c.total, c.piezas)]); cerrarHoja(); pintar1(); return toast(`Caja abierta con ${$$(c.total)}`, null, 'bien'); }
  if (!abierta) return cerrarHoja();
  if (modo === 'relevo') { await guardarCajas([cerrada(abierta, c), nuevaCaja(c.total, c.piezas)]); cerrarHoja(); pintar1(); return toast(`Caja abierta con ${$$(c.total)}`, null, 'bien'); }
  // A quien solo vende se le pide revisar si algo no coincide, sin decirle cuánto: la diferencia la ve un administrador.
  conteo = c; if (!administra() && c.total !== S.dinero.saldo) return hojaRevisar();
  if (!administra()) { await guardarCajas([cerrada(abierta, c)]); cerrarHoja(); pintar1(); conteo = null; return toast('Caja cerrada. ¡Gracias!', null, 'bien'); }
  hojaCuadre();
});

/* ---------- cerrar ---------- */
function cerrada(c, { total, piezas }, retiro = 0, nota = '') {
  const e = cuentaCaja(c, ventasDeCaja(c), conPiezas()), queda = total - retiro, p = piezas && (retiro ? sacar(piezas, retiro) : piezas);
  return { ...c, cierra: Date.now(), cerro: quienSoy(), contado: total, esperado: e.saldo, efectivo: e.ventas, retiro, queda, piezas: p, ...(nota ? { nota } : {}) };
}
const hojaRevisar = () => abrirHoja('Cuenta una vez más', '<p class="texto">Lo que contaste no coincide con lo que se registró. Suele ser un billete pegado a otro o una moneda sin contar. Si al revisar te sale lo mismo, cierra la caja con confianza: queda anotado para revisarlo con calma.</p>',
  '<button class="btn" data-a="caja-asi">Ya revisé, cerrar</button><button class="btn fuerte" data-a="caja-recontar">Contar otra vez</button>', 'chica');
const cerrarAsi = () => unaVez(async () => { const c = cajaAbierta(); if (c && conteo) await guardarCajas([cerrada(c, conteo)]); conteo = null; cerrarHoja(); pintar1(); toast('Caja cerrada. ¡Gracias!', null, 'bien'); });
const cuadre = d => d === 0 ? ['bien', 'Todo cuadra'] : d < 0 ? ['falta', `Faltan ${$$(-d)}`] : ['sobra', `Sobran ${$$(d)}`];
function hojaCuadre() {
  const [cl, t] = cuadre(conteo.total - S.dinero.saldo);
  abrirHoja('Cerrar caja', `<form id="f-cuadre" autocomplete="off"><p class="dinero-grande ${cl}">${t}</p><dl class="cuadre"><div><dt>Debería haber</dt><dd>${$$(S.dinero.saldo)}</dd></div><div><dt>Contaste</dt><dd>${$$(conteo.total)}</dd></div></dl>
    ${cl === 'bien' ? '' : '<p class="texto">Puede ser un cambio mal dado o una venta sin registrar. Si quieres, cuenta otra vez antes de cerrar.</p>'}
    <p class="texto" id="queda-caja"></p><details><summary>Guardar parte del dinero o dejar una nota</summary>
    <label class="campo"><span>¿Cuánto sacas de la caja para guardar?</span><span class="pesos"><input name="retiro" inputmode="decimal" placeholder="0"></span></label>
    <label class="campo"><span>Nota (opcional)</span><input name="nota" maxlength="80"></label></details></form>`, '<button class="btn" data-a="caja-recontar">Contar otra vez</button><button class="btn fuerte" form="f-cuadre">Cerrar caja</button>', 'chica');
  quedaCaja();
}
const leerRetiro = f => f.retiro.value.trim() ? aCentavos(f.retiro.value) : 0;
function quedaCaja() { const f = $('#f-cuadre'); if (!f) return; const r = leerRetiro(f); $('#queda-caja').textContent = r >= 0 && r <= conteo.total ? `En la caja se quedan ${$$(conteo.total - r)} para la próxima vez.` : 'No puedes sacar más de lo que contaste.'; }
const guardarCuadre = f => unaVez(async () => {
  const r = leerRetiro(f), c = cajaAbierta(); if (!(r >= 0 && r <= conteo.total)) return toastEnHoja('No puedes sacar más de lo que contaste.');
  if (c) await guardarCajas([cerrada(c, conteo, r, f.nota.value.trim())]); conteo = null; cerrarHoja(); pintar1(); toast('Caja cerrada', null, 'bien');
});

/* ---------- meter o sacar ---------- */
function hojaDinero(tipo) {
  if (!cajaAbierta()) return hojaAbrirCaja(); const entra = tipo !== 'sale', porque = entra ? ['Más cambio'] : ['Pago a proveedor', 'Guardar la venta'];
  abrirHoja(entra ? 'Meter dinero' : 'Sacar dinero', `<form id="f-dinero" autocomplete="off"><input type="hidden" name="tipo" value="${entra ? 'entra' : 'sale'}"><label class="campo grande"><span>${entra ? '¿Cuánto metes?' : '¿Cuánto sacas?'}</span><span class="pesos"><input name="monto" inputmode="decimal" placeholder="0"></span></label>
    <div class="rapidas">${[50, 100, 200, 500].map(n => `<button type="button" data-a="caja-monto" data-v="${n}">${$$(n * 100)}</button>`).join('')}</div>
    <label class="campo"><span>¿Para qué?</span><input name="nota" maxlength="60" value="${porque[0]}"></label>${porque[1] ? `<div class="rapidas">${porque.map(t => `<button type="button" data-a="caja-nota" data-v="${t}">${t}</button>`).join('')}</div>` : ''}</form>`, `<button class="btn fuerte" form="f-dinero">${entra ? 'Meter' : 'Sacar'}</button>`, 'chica');
  $('#f-dinero [name=monto]').focus();
}
const guardarDinero = f => unaVez(async () => {
  const monto = aCentavos(f.monto.value), tipo = f.tipo.value, c = cajaAbierta(); if (!c) return cerrarHoja();
  if (!(monto > 0)) return toastEnHoja('Escribe una cantidad, por ejemplo 200.');
  if (tipo === 'sale' && monto > S.dinero.saldo) return toastEnHoja(`En la caja debería haber ${$$(S.dinero.saldo)}.`);
  const nota = f.nota.value.trim() || (tipo === 'entra' ? 'Más cambio' : 'Retiro');
  await guardarCajas([{ ...c, movs: [...c.movs, { id: uid(), at: Date.now(), tipo, monto, nota, quien: quienSoy() }] }]); cerrarHoja(); pintar1(); toast(tipo === 'entra' ? `Entraron ${$$(monto)}` : `Salieron ${$$(monto)}`, null, 'bien');
});
// Al cancelar una venta cobrada en otra caja, el dinero que se devuelve sale de la de hoy.
function devolucion(v) {
  const c = cajaAbierta(); if (!c || esTelefono() || v.pago !== 'efectivo' || v.caja === c.id || !(v.caja || v.at < c.abre) || !v.total) return [];
  return [{ ...c, movs: [...c.movs, { id: uid(), at: Date.now(), tipo: 'sale', monto: v.total, nota: 'Venta cancelada', quien: quienSoy() }] }];
}
function avisarCambio(antes) {
  if (esTelefono() || antes || !pocoCambio()) return;
  const t = `Queda poco cambio: unos ${$$(S.dinero.chico)}`; notificar(t, 'En monedas y billetes de $100 o menos.'); toast(t, null, 'aviso');
}

/* ---------- en la pantalla de vender ---------- */
// En el menú hay siempre un botón de caja; aquí solo se avisa de lo que pide hacer algo.
function renglonCaja() {
  if (esTelefono() || S.modo === 'padres') return '';
  if (!cajaAbierta()) return '<button class="ultima caja" data-a="caja-abrir"><span>La caja no está abierta</span><strong>Abrir</strong></button>';
  return pocoCambio() ? `<button class="ultima caja poco" data-a="caja"><span>Queda poco cambio</span><strong>${$$(S.dinero.chico)}</strong></button>` : '';
}
const botonCaja = () => esTelefono() ? '' : `<button data-a="caja">${ico('caja')}<span>Caja</span>${cajaAbierta() ? '' : '<i class="punto-sincro" title="Sin abrir"></i>'}</button>`;
const botonesDinero = '<button class="btn" data-a="caja-mover" data-v="entra">Meter dinero</button><button class="btn" data-a="caja-mover" data-v="sale">Sacar dinero</button>';
const GUIA = '<button class="enlace" data-a="caja-guia">¿Cómo funciona?</button>';
function hojaCaja() {
  if (!vioGuia()) return hojaGuia();
  const c = cajaAbierta(); if (!c) return hojaAbrirCaja();
  const cerrar = '<button class="btn fuerte" data-a="caja-cerrar">Cerrar caja</button>';
  if (!administra()) return abrirHoja('La caja está abierta', `<p class="texto">Vende como siempre: la app lleva la cuenta. Cuando terminen por hoy, toca «Cerrar caja» y cuenta el dinero.</p>${pocoCambio() ? '<p class="texto aviso-cambio">Queda poco cambio. Avísale a un administrador.</p>' : ''}`, GUIA + cerrar, 'chica');
  abrirHoja('Caja', `<p class="texto">Ahora debería haber</p><p class="dinero-grande">${$$(S.dinero.saldo)}</p>${desgloseCaja(c, S.dinero)}${notaCambio()}<div class="juntos">${botonesDinero}</div>`, GUIA + cerrar, 'chica');
}
/* ---------- cómo funciona ---------- */
const llaveGuia = () => 'leoxxito-caja-guia' + (S.yo ? '-' + S.yo : '');
function vioGuia() { try { return !!localStorage.getItem(llaveGuia()); } catch { return true; } }
function hojaGuia() {
  const tel = esTelefono(), pasos = [['Al empezar, cuenta', 'Cuenta el dinero que hay en la caja. Si es el mismo que se quedó la última vez, basta con tocar «Sí».'], ['Vende como siempre', 'La app suma lo que pagan en efectivo y resta el cambio. Las tarjetas y transferencias no cuentan, porque ese dinero no entra en la caja.'], ['Al terminar, cuenta otra vez', 'La app compara lo que contaste con lo que debería haber. Si falta o sobra, cuenta de nuevo sin prisa.']];
  abrirHoja('Cómo funciona la caja', `<ol class="guia">${pasos.map(([t, x]) => `<li><strong>${t}</strong><span>${x}</span></li>`).join('')}</ol><p class="texto">${administra() ? 'Si metes cambio o sacas dinero para pagar algo, anótalo con «Meter dinero» o «Sacar dinero». Así la cuenta siempre sale.' : 'Si alguien necesita meter o sacar dinero, que lo anote un administrador.'}</p>`, `<button class="btn fuerte" data-a="caja-seguir">${tel ? 'Entendido' : 'Entendido, ir a la caja'}</button>`, 'chica');
}
function seguirGuia() { try { localStorage.setItem(llaveGuia(), '1'); } catch { } if (esTelefono()) cerrarHoja(); else hojaCaja(); }

const notaCambio = () => S.dinero ? `<p class="texto${pocoCambio() ? ' aviso-cambio' : ''}">Para dar cambio quedan unos ${$$(S.dinero.chico)} en monedas y billetes de $100 o menos. Es aproximado.</p>` : '';
const desgloseCaja = (c, d) => `<dl class="cuadre"><div><dt>Empezó con, ${esc(fHora.format(c.abre))}${c.abrio ? ', ' + esc(c.abrio) : ''}</dt><dd>${$$(c.total)}</dd></div><div><dt>Ventas en efectivo, menos el cambio</dt><dd>${$$(d.ventas)}</dd></div>${d.entra ? `<div><dt>Dinero que metieron</dt><dd>${$$(d.entra)}</dd></div>` : ''}${d.sale ? `<div><dt>Dinero que sacaron</dt><dd>−${$$(d.sale)}</dd></div>` : ''}</dl>`;

/* ---------- Ventas, Caja ---------- */
const movsCaja = c => c.movs.length ? `<ul class="lista quieta">${[...c.movs].reverse().map(m => `<li><time>${esc(fHora.format(m.at))}</time><span>${esc(m.nota)}${m.quien ? `<small>${esc(m.quien)}</small>` : ''}</span><strong>${m.tipo === 'entra' ? '+' : '−'}${$$(m.monto)}</strong></li>`).join('')}</ul>` : '';
function vistaCaja() {
  const c = cajaAbierta(), d = S.dinero, l = S.cajas.filter(x => x.cierra).sort((a, b) => b.cierra - a.cierra).slice(0, 60), aqui = !esTelefono();
  $('#vista').innerHTML = `<div class="pagina"><header class="titulo"><h1>Ventas</h1>${pestañasVentas()}</header>
    <div class="caja-dos"><section class="tarjeta caja-hoy"><header><h2>${c ? 'Ahora en la caja' : 'La caja está cerrada'}</h2>${GUIA}</header>${c ? `<p class="dinero-grande">${$$(d.saldo)}</p>${c.abre < inicioDia() ? `<p class="texto aviso-cambio">Abierta desde el ${esc(fLargo.format(c.abre))}.</p>` : ''}${desgloseCaja(c, d)}${notaCambio()}` : `<p class="texto">${l[0] ? `Quedaron ${$$(l[0].queda)} de cambio.` : 'Cuenta el cambio al empezar el día y la app llevará el resto.'}</p>`}
      ${aqui ? `<div class="juntos">${c ? '' + botonesDinero + '<button class="btn fuerte" data-a="caja-cerrar">Cerrar caja</button>' : '<button class="btn fuerte" data-a="caja-abrir">Abrir caja</button>'}</div>` : '<p class="texto">Se abre y se cierra en el iPad. Las ventas hechas desde este teléfono no entran en la caja.</p>'}${c && c.movs.length ? `<h3>Dinero que entró y salió</h3>${movsCaja(c)}` : ''}${c && puede('caja-borrar') ? `<button class="enlace borra" data-a="caja-borrar" data-v="${esc(c.id)}">Eliminar esta caja</button>` : ''}</section>
    <section class="tarjeta"><header><h2>Cierres</h2>${l.length > 1 && puede('caja-borrar-todas') ? '<button class="enlace borra" data-a="caja-borrar-todas">Eliminar todos</button>' : ''}</header>${l.length ? `<ul class="lista">${l.map(x => { const [cl, t] = cuadre(x.contado - x.esperado); return `<li><button data-a="caja-cierre" data-v="${esc(x.id)}"><time>${esc(diaCorto(x.cierra))}<br>${esc(fHora.format(x.cierra))}</time><span>${$$(x.contado)}${x.cerro ? `<small>Cerró ${esc(x.cerro)}</small>` : ''}</span><strong class="chip-caja ${cl}">${t}</strong></button></li>`; }).join('')}</ul>` : '<p class="vacio">Aquí verás cada cierre, quién lo hizo y si cuadró.</p>'}</section></div></div>`;
}
function hojaCierre(id) {
  const x = S.cajas.find(c => c.id === id); if (!x) return; const [cl, t] = cuadre(x.contado - x.esperado), s = k => x.movs.filter(m => m.tipo === k).reduce((n, m) => n + m.monto, 0);
  abrirHoja(mayus(fLargo.format(x.abre)), `<p class="dinero-grande ${cl}">${t}</p>${desgloseCaja(x, { ventas: x.efectivo, entra: s('entra'), sale: s('sale') })}<dl class="cuadre"><div><dt>Debería haber</dt><dd>${$$(x.esperado)}</dd></div><div><dt>Se contó, ${esc(diaCorto(x.cierra))} ${esc(fHora.format(x.cierra))}${x.cerro ? ', ' + esc(x.cerro) : ''}</dt><dd>${$$(x.contado)}</dd></div>${x.retiro ? `<div><dt>Se retiró</dt><dd>${$$(x.retiro)}</dd></div>` : ''}<div><dt>Quedó para cambio</dt><dd>${$$(x.queda)}</dd></div></dl>${x.nota ? `<p class="texto">${esc(x.nota)}</p>` : ''}${movsCaja(x)}`, puede('caja-borrar') ? `<button class="btn borra" data-a="caja-borrar" data-v="${esc(id)}">Eliminar</button>` : '', 'chica');
}
// Solo el super administrador. Se quita de todos los aparatos; las ventas y los productos se quedan igual.
async function quitarCajas(ids) {
  for (const id of ids) { await DB.quitar('cajas', id, []); S.cajas = S.cajas.filter(c => c.id !== id); }
  recalcularCaja(); cerrarHoja(); pintar1(); toast(ids.length === 1 ? 'Caja eliminada' : 'Cierres eliminados', null, 'bien');
}
const borrarCaja = id => { const c = S.cajas.find(x => x.id === id); if (c) confirmar('¿Eliminar esta caja?', `${c.cierra ? 'Se borra su conteo y su resultado' : 'Está abierta: se borra su cuenta y habrá que contar el dinero para abrir otra'}. No se puede recuperar. Tus ventas y productos no cambian.`, 'Eliminar', () => quitarCajas([id])); };
const borrarCierres = () => { const l = S.cajas.filter(c => c.cierra).map(c => c.id); confirmar(`¿Eliminar los ${l.length} cierres?`, 'No se pueden recuperar. Tus ventas y productos no cambian, y si hay una caja abierta se queda.', 'Eliminar todos', () => quitarCajas(l)); };
