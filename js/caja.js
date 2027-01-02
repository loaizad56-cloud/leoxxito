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
  hojaAbrirCaja(); hoja.addEventListener('close', () => { if (Candado.cerrado) return; if (!cajaAbierta() || cajaAbierta().abre < hoy) try { localStorage.setItem('leoxxito-caja-luego', claveDia(Date.now())); } catch { } }, { once: true });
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
  const c = cajaAbierta(), celda = d => `<div class="pieza"><span class="${d >= 2000 ? 'billete' + colorBillete(d) : 'moneda'}">${$$(d)}</span><button type="button" data-a="caja-menos" data-v="${d}" aria-label="Quitar uno de ${$$(d)}">${ico('menos')}</button><input name="d${d}" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="0" value="${conteo?.piezas?.[d] || ''}" aria-label="Cuántos de ${$$(d)}"><button type="button" data-a="caja-mas" data-v="${d}" aria-label="Agregar uno de ${$$(d)}">${ico('mas')}</button></div>`;
  const texto = { abrir: 'Cuenta el dinero que hay para dar cambio.', cerrar: 'Cuenta todo el dinero que hay en la caja.', relevo: c && `La caja del ${fLargo.format(c.abre)} se quedó abierta. Cuenta lo que hay ahora: con eso se cierra aquella y empieza la de hoy.` }[modo];
  abrirHoja(TITULO_CAJA[modo], `<form id="f-caja" data-v="${modo}" autocomplete="off"><p class="texto">${esc(texto)}</p>${soloTotal
    ? `<label class="campo grande"><span>Dinero en la caja</span><span class="pesos"><input name="total" inputmode="decimal" placeholder="0"></span></label>`
    : `<div class="piezas"><div><h3>Billetes</h3>${DENOMS.filter(d => d >= 2000).map(celda).join('')}</div><div><h3>Monedas</h3>${DENOMS.filter(d => d < 2000).map(celda).join('')}</div></div>`}</form>`,
    `<p class="suma-caja"><span>Total</span><strong id="suma-caja">${$$(0)}</strong></p>${conPiezas() ? `<button class="enlace" data-a="caja-modo" data-v="${modo}" data-n="${soloTotal ? '' : '1'}">${soloTotal ? 'Contar por piezas' : 'Solo el total'}</button>` : ''}<button class="btn fuerte" form="f-caja">${{ abrir: 'Abrir caja', cerrar: administra() ? 'Ver si cuadra' : 'Cerrar caja', relevo: 'Empezar el día' }[modo]}</button>`, soloTotal ? 'chica' : '');
  sumarConteo();
}
function leerConteo() {
  const f = $('#f-caja'); if (!f) return null;
  if (f.total) { const t = f.total.value.trim() ? aCentavos(f.total.value) : NaN; return { total: t, piezas: null, vacio: !f.total.value.trim() }; }
  const p = {}; let total = 0, vacio = true;
  for (const d of DENOMS) { const t = f['d' + d].value.trim(); if (t) vacio = false; const n = t ? Number(t) : 0; if (!Number.isInteger(n) || n < 0) return { total: NaN }; if (n) { p[d] = n; total += n * d; } }
  return { total, piezas: p, vacio };
}
function sumarConteo() { $('#hoja .error')?.remove(); const e = $('#suma-caja'); if (e) { const c = leerConteo(); e.textContent = $$(c.total || 0); } }
function pasoConteo(d, k) { const i = $(`#f-caja [name=d${d}]`); i.value = Math.max(0, (Number(i.value) || 0) + k); sumarConteo(); }
const guardarConteoCaja = f => unaVez(async () => {
  const c = leerConteo(), modo = f.dataset.v; if (c.vacio) return toastEnHoja('Escribe cuánto hay. Si la caja está vacía, pon 0.');
  if (!(c.total >= 0)) return toastEnHoja('Revisa los números: solo cantidades enteras de cada pieza.');
  const abierta = cajaAbierta();
  if (modo === 'abrir') { if (abierta) return cerrarHoja(); await guardarCajas([nuevaCaja(c.total, c.piezas)]); cerrarHoja(); pintar1(); return toast(`Caja abierta con ${$$(c.total)}`, null, 'bien'); }
  if (!abierta) return cerrarHoja();
  if (modo === 'relevo') { await guardarCajas([cerrada(abierta, c), nuevaCaja(c.total, c.piezas)]); cerrarHoja(); pintar1(); return toast(`Caja abierta con ${$$(c.total)}`, null, 'bien'); }
  // Quien solo vende cuenta y cierra; si cuadra o no lo ve un administrador.
  if (!administra()) { await guardarCajas([cerrada(abierta, c)]); cerrarHoja(); pintar1(); return toast('Caja cerrada', null, 'bien'); }
  conteo = c; hojaCuadre();
});

/* ---------- cerrar ---------- */
function cerrada(c, { total, piezas }, retiro = 0, nota = '') {
  const e = cuentaCaja(c, ventasDeCaja(c), conPiezas()), queda = total - retiro, p = piezas && (retiro ? sacar(piezas, retiro) : piezas);
  return { ...c, cierra: Date.now(), cerro: quienSoy(), contado: total, esperado: e.saldo, efectivo: e.ventas, retiro, queda, piezas: p, ...(nota ? { nota } : {}) };
}
const cuadre = d => d === 0 ? ['bien', 'Cuadra'] : d < 0 ? ['falta', `Faltan ${$$(-d)}`] : ['sobra', `Sobran ${$$(d)}`];
function hojaCuadre() {
  const [cl, t] = cuadre(conteo.total - S.dinero.saldo);
  abrirHoja('Cerrar caja', `<form id="f-cuadre" autocomplete="off"><p class="dinero-grande ${cl}">${t}</p><dl class="cuadre"><div><dt>Debería haber</dt><dd>${$$(S.dinero.saldo)}</dd></div><div><dt>Contaste</dt><dd>${$$(conteo.total)}</dd></div></dl>
    ${cl === 'bien' ? '' : '<p class="texto">Puede ser un cambio mal dado o una venta sin registrar. Si quieres, cuenta otra vez antes de cerrar.</p>'}
    <label class="campo"><span>¿Cuánto retiras para guardar?</span><span class="pesos"><input name="retiro" inputmode="decimal" placeholder="0"></span></label><p class="texto" id="queda-caja"></p>
    <label class="campo"><span>Nota (opcional)</span><input name="nota" maxlength="80"></label></form>`, '<button class="btn" data-a="caja-recontar">Contar otra vez</button><button class="btn fuerte" form="f-cuadre">Cerrar caja</button>', 'chica');
  quedaCaja();
}
const leerRetiro = f => f.retiro.value.trim() ? aCentavos(f.retiro.value) : 0;
function quedaCaja() { const f = $('#f-cuadre'); if (!f) return; const r = leerRetiro(f); $('#queda-caja').textContent = r >= 0 && r <= conteo.total ? `Quedan ${$$(conteo.total - r)} de cambio para la próxima vez.` : 'No puedes retirar más de lo que contaste.'; }
const guardarCuadre = f => unaVez(async () => {
  const r = leerRetiro(f), c = cajaAbierta(); if (!(r >= 0 && r <= conteo.total)) return toastEnHoja('No puedes retirar más de lo que contaste.');
  if (c) await guardarCajas([cerrada(c, conteo, r, f.nota.value.trim())]); conteo = null; cerrarHoja(); pintar1(); toast('Caja cerrada', null, 'bien');
});

/* ---------- meter o sacar ---------- */
function hojaDinero() {
  if (!cajaAbierta()) return hojaAbrirCaja();
  abrirHoja('Meter o sacar dinero', `<form id="f-dinero" autocomplete="off"><input type="hidden" name="tipo" value="entra"><div class="segmento" role="group" aria-label="Qué haces">${[['entra', 'Meter'], ['sale', 'Sacar']].map(([k, t]) => `<button type="button" data-a="caja-tipo" data-v="${k}" aria-pressed="${k === 'entra'}">${t}</button>`).join('')}</div>
    <label class="campo grande"><span>Cantidad</span><span class="pesos"><input name="monto" inputmode="decimal" placeholder="0"></span></label><label class="campo"><span>Para qué</span><input name="nota" maxlength="60" placeholder="Más cambio"></label></form>`, '<button class="btn fuerte" form="f-dinero">Registrar</button>', 'chica');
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
function renglonCaja() {
  if (esTelefono() || S.modo === 'padres') return '';
  const c = cajaAbierta(); if (!c) return `<button class="ultima caja" data-a="caja-abrir"><span>La caja no está abierta</span><strong>Abrir</strong></button>`;
  const poco = pocoCambio();
  return `<button class="ultima caja${poco ? ' poco' : ''}" data-a="caja"><span>${poco ? 'Queda poco cambio' : 'Caja abierta'}</span><strong>${administra() ? $$(S.dinero.saldo) : poco ? $$(S.dinero.chico) : 'Cerrar'}</strong></button>`;
}
function hojaCaja() {
  const c = cajaAbierta(); if (!c) return hojaAbrirCaja();
  if (!administra()) { conteo = null; return hojaConteo('cerrar'); }
  abrirHoja('Caja', `<p class="texto">Debería haber</p><p class="dinero-grande">${$$(S.dinero.saldo)}</p>${desgloseCaja(c, S.dinero)}${notaCambio()}`,
    '<button class="btn" data-a="caja-mover">Meter o sacar</button><button class="btn fuerte" data-a="caja-cerrar">Cerrar caja</button>', 'chica');
}
const notaCambio = () => S.dinero ? `<p class="texto${pocoCambio() ? ' aviso-cambio' : ''}">Para dar cambio quedan unos ${$$(S.dinero.chico)} en monedas y billetes de $100 o menos. Es un cálculo: se vuelve exacto al contar.</p>` : '';
const desgloseCaja = (c, d) => `<dl class="cuadre"><div><dt>Al abrir, ${esc(fHora.format(c.abre))}${c.abrio ? ', ' + esc(c.abrio) : ''}</dt><dd>${$$(c.total)}</dd></div><div><dt>Cobrado en efectivo</dt><dd>${$$(d.ventas)}</dd></div>${d.entra ? `<div><dt>Dinero que entró</dt><dd>${$$(d.entra)}</dd></div>` : ''}${d.sale ? `<div><dt>Dinero que salió</dt><dd>−${$$(d.sale)}</dd></div>` : ''}</dl>`;

/* ---------- Ventas, Caja ---------- */
const movsCaja = c => c.movs.length ? `<ul class="lista quieta">${[...c.movs].reverse().map(m => `<li><time>${esc(fHora.format(m.at))}</time><span>${esc(m.nota)}${m.quien ? `<small>${esc(m.quien)}</small>` : ''}</span><strong>${m.tipo === 'entra' ? '+' : '−'}${$$(m.monto)}</strong></li>`).join('')}</ul>` : '';
function vistaCaja() {
  const c = cajaAbierta(), d = S.dinero, l = S.cajas.filter(x => x.cierra).sort((a, b) => b.cierra - a.cierra).slice(0, 60), aqui = !esTelefono();
  $('#vista').innerHTML = `<div class="pagina"><header class="titulo"><h1>Ventas</h1>${pestañasVentas()}</header>
    <div class="caja-dos"><section class="tarjeta caja-hoy"><h2>${c ? 'En la caja' : 'La caja está cerrada'}</h2>${c ? `<p class="dinero-grande">${$$(d.saldo)}</p>${c.abre < inicioDia() ? `<p class="texto aviso-cambio">Abierta desde el ${esc(fLargo.format(c.abre))}.</p>` : ''}${desgloseCaja(c, d)}${notaCambio()}` : `<p class="texto">${l[0] ? `Quedaron ${$$(l[0].queda)} de cambio.` : 'Cuenta el cambio al empezar el día y la app llevará el resto.'}</p>`}
      ${aqui ? `<div class="juntos">${c ? '<button class="btn" data-a="caja-mover">Meter o sacar</button><button class="btn fuerte" data-a="caja-cerrar">Cerrar caja</button>' : '<button class="btn fuerte" data-a="caja-abrir">Abrir caja</button>'}</div>` : '<p class="texto">Se abre y se cierra en el iPad. Las ventas hechas desde este teléfono no entran en la caja.</p>'}${c && c.movs.length ? `<h3>Dinero que entró y salió</h3>${movsCaja(c)}` : ''}</section>
    <section class="tarjeta"><h2>Cierres</h2>${l.length ? `<ul class="lista">${l.map(x => { const [cl, t] = cuadre(x.contado - x.esperado); return `<li><button data-a="caja-cierre" data-v="${esc(x.id)}"><time>${esc(diaCorto(x.cierra))}<br>${esc(fHora.format(x.cierra))}</time><span>${$$(x.contado)}${x.cerro ? `<small>Cerró ${esc(x.cerro)}</small>` : ''}</span><strong class="chip-caja ${cl}">${t}</strong></button></li>`; }).join('')}</ul>` : '<p class="vacio">Aquí verás cada cierre, quién lo hizo y si cuadró.</p>'}</section></div></div>`;
}
function hojaCierre(id) {
  const x = S.cajas.find(c => c.id === id); if (!x) return; const [cl, t] = cuadre(x.contado - x.esperado), s = k => x.movs.filter(m => m.tipo === k).reduce((n, m) => n + m.monto, 0);
  abrirHoja(mayus(fLargo.format(x.abre)), `<p class="dinero-grande ${cl}">${t}</p>${desgloseCaja(x, { ventas: x.efectivo, entra: s('entra'), sale: s('sale') })}<dl class="cuadre"><div><dt>Debería haber</dt><dd>${$$(x.esperado)}</dd></div><div><dt>Se contó, ${esc(diaCorto(x.cierra))} ${esc(fHora.format(x.cierra))}${x.cerro ? ', ' + esc(x.cerro) : ''}</dt><dd>${$$(x.contado)}</dd></div>${x.retiro ? `<div><dt>Se retiró</dt><dd>${$$(x.retiro)}</dd></div>` : ''}<div><dt>Quedó para cambio</dt><dd>${$$(x.queda)}</dd></div></dl>${x.nota ? `<p class="texto">${esc(x.nota)}</p>` : ''}${movsCaja(x)}`, '', 'chica');
}
