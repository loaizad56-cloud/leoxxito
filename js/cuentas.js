/* Cuentas: quién usa la app y qué puede hacer. Funcionan sin internet y viajan cifradas a los demás aparatos.
   super: todo. admin: vender, ventas, inventario con precios, pedidos y Padres; sin Ajustes. venta: solo la pantalla de vender.
   Como la contraseña, son una puerta y no un cifrado: los datos siguen en el aparato. */
const ROLES = { super: 'Super administrador', admin: 'Administrador', venta: 'Solo vende' };
const CUENTAS_NUEVAS = [['super', 'Super administrador', 'super'], ['admin', 'Administrador', 'admin'], ['v1', 'Sección B', 'venta'], ['v2', 'Precas', 'venta']];
const COLOR_CUENTA = { super: '#ffc93d', admin: '#b3a1ff', v1: '#6db8ff', v2: '#ff9ccb' };
const SOLO_SUPER = new Set(['cuentas-crear', 'cuenta', 'cuenta-pausa', 'aparato', 'aparato-quitar', 'borrar-todo', 'sincro-activar', 'sincro-activar-ya', 'sincro-codigo', 'sincro-unir', 'sincro-quitar', 'clave-crear', 'clave-cambiar', 'clave-quitar', 'restaurar', 'respaldar', 'ajustes', 'sincro-ya', 'buscar-version', 'clave-min', 'caja-borrar', 'caja-borrar-todas']);
const PARA_VENDER = new Set(['ir', 'cat', 'agregar', 'mas', 'menos', 'cantidad', 'poner', 'vaciar', 'devolver', 'ver-ticket', 'cobrar', 'tecla', 'registrar', 'paga', 'paga-con', 'nueva-venta', 'deshacer-venta', 'ver-venta', 'cancelar-venta', 'cerrar', 'confirmado', 'bloquear', 'actualizar', 'caja', 'caja-abrir', 'caja-igual', 'caja-contar', 'caja-modo', 'caja-mas', 'caja-menos', 'caja-cerrar', 'caja-recontar', 'caja-asi', 'caja-guia', 'caja-seguir']);

const yo = () => S.cuentas.find(c => c.id === S.yo);
// Sin cuentas creadas la app funciona como siempre, con todo a la mano.
const rol = () => S.cuentas.length ? yo()?.rol || 'venta' : 'super';
const administra = () => rol() !== 'venta';
const puede = a => rol() === 'super' || (rol() === 'admin' ? !SOLO_SUPER.has(a) : PARA_VENDER.has(a));
const nomCuenta = (id, v) => S.cuentas.find(c => c.id === id)?.nombre || v?.nomQuien || (id ? 'Otra cuenta' : 'Antes de las cuentas');
const colorCuenta = id => COLOR_CUENTA[id] || '#a29bad';
const cara = c => `<i class="avatar" style="--c:${colorCuenta(c.id)}" aria-hidden="true">${esc([...c.nombre.trim()][0]?.toUpperCase() || '?')}</i>`;
const firma = () => S.cuentas.length && S.yo ? { quien: S.yo, nomQuien: yo()?.nombre || '' } : {};
// Quien vende puede corregir lo suyo un rato; después lo hace un administrador. La cancelación siempre queda a la vista.
const RATO = 600000;
const puedeCancelar = v => administra() || (v.quien === S.yo && Date.now() - v.at < RATO);
const deCuenta = l => S.de === null ? l : l.filter(v => (v.quien || '') === S.de);

async function guardarCuentas(l) { await DB.guardar({ kv: [{ id: 'cuentas', v: l }] }); ponerCuentas(l); S.fuera = false; }
function ponerCuentas(l) {
  // Si a quien está dentro le cambiaron los números o le pausaron la cuenta, sale en cuanto no tenga una venta en pantalla.
  const antes = yo(), ahora = l.find(c => c.id === S.yo); if (ahora && (ahora.pausada || (antes && antes.pin !== ahora.pin))) S.fuera = true;
  S.cuentas = l; if (!S.cuentas.some(c => c.id === S.yo)) S.yo = '';
  if (S.de && S.cuentas.length && !S.cuentas.some(c => c.id === S.de)) S.de = null;
  Candado.recordar(l);
}

const numerosMal = n => !/^\d{4}$/.test(n) ? 'Cada cuenta necesita 4 números.' : Candado.facil(n) ? 'Hay números muy fáciles de adivinar, como 1234 o 1111. Elige otros.' : '';
const campoNumeros = (id, t) => `<label class="campo"><span>${t}</span><input name="n-${id}" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="4 números"></label>`;
function hojaCrearCuentas() {
  abrirHoja('Crear cuentas', `<form id="f-cuentas" autocomplete="off"><p class="texto">Tu contraseña de siempre será la del super administrador. Elige nombre y 4 números para las demás; podrás cambiarlos después.</p>
    ${CUENTAS_NUEVAS.map(([id, nombre, r]) => `<fieldset class="cuenta-nueva"><legend>${cara({ id, nombre })}${ROLES[r]}</legend><label class="campo"><span>Nombre</span><input name="c-${id}" value="${esc(nombre)}" maxlength="24"></label>${r === 'super' ? '' : campoNumeros(id, 'Sus 4 números')}</fieldset>`).join('')}</form>`, '<button class="btn fuerte" form="f-cuentas">Crear cuentas</button>');
}
const crearCuentas = f => unaVez(async () => {
  const clave = Candado.datos, l = []; if (!clave?.pin || S.cuentas.length) return;
  for (const [id, , r] of CUENTAS_NUEVAS) {
    const nombre = f['c-' + id].value.trim().replace(/\s+/g, ' '); if (!nombre) return toastEnHoja('Falta un nombre.');
    if (l.some(c => plano(c.nombre) === plano(nombre))) return toastEnHoja('Hay dos cuentas con el mismo nombre.');
    if (r === 'super') { l.push({ id, nombre, rol: r, sal: clave.sal, pin: clave.pin, rec: clave.rec, largo: clave.largo || 4 }); continue; }
    const n = f['n-' + id].value.trim(), mal = numerosMal(n); if (mal) return toastEnHoja(mal);
    const sal = uid(); l.push({ id, nombre, rol: r, sal, n });
  }
  const ns = l.filter(c => c.n).map(c => c.n); if (new Set(ns).size < ns.length) return toastEnHoja('Dos cuentas tienen los mismos números. Pon distintos para cada una.');
  for (const c of l) if (c.n) { if (await Candado.huella(c.n, clave.sal) === clave.pin) return toastEnHoja('Una cuenta tiene los mismos números que tu contraseña. Elige otros.'); }
  for (const c of l) if (c.n) { c.pin = await Candado.huella(c.n, c.sal); delete c.n; }
  S.yo = 'super'; await guardarCuentas(l); cerrarHoja(); pintar(); toast('Cuentas listas', null, 'bien');
});
function hojaCuenta(id) {
  const c = S.cuentas.find(x => x.id === id); if (!c) return;
  abrirHoja(c.nombre, `<form id="f-cuenta" data-v="${esc(id)}" autocomplete="off"><label class="campo"><span>Nombre</span><input name="nombre" value="${esc(c.nombre)}" maxlength="24"></label>${c.rol === 'super' ? '<p class="texto">Tus números se cambian en Ajustes, Contraseña.</p>' : campoNumeros('nuevo', 'Números nuevos (opcional)')}</form>`, (c.rol === 'super' ? '' : `<button class="btn" data-a="cuenta-pausa" data-v="${esc(id)}">${c.pausada ? 'Reactivar' : 'Pausar'}</button>`) + '<button class="btn fuerte" form="f-cuenta">Guardar</button>', 'chica');
}
const pausarCuenta = id => unaVez(async () => {
  const c = S.cuentas.find(x => x.id === id); if (!c || c.rol === 'super') return;
  await guardarCuentas(S.cuentas.map(x => x.id === id ? { ...x, pausada: !c.pausada } : x)); cerrarHoja(); pintar(); toast(c.pausada ? `${c.nombre} ya puede entrar` : `${c.nombre} no podrá entrar hasta que la reactives`, null, 'bien');
});
const guardarCuenta = f => unaVez(async () => {
  const id = f.dataset.v, nombre = f.nombre.value.trim().replace(/\s+/g, ' '), n = f['n-nuevo']?.value.trim() || ''; if (!nombre) return toastEnHoja('Falta el nombre.');
  if (S.cuentas.some(c => c.id !== id && plano(c.nombre) === plano(nombre))) return toastEnHoja('Ya hay otra cuenta con ese nombre.');
  const cambio = { nombre };
  if (n) {
    const mal = numerosMal(n); if (mal) return toastEnHoja(mal);
    for (const c of S.cuentas) if (c.id !== id && await Candado.huella(n, c.sal) === c.pin) return toastEnHoja('Otra cuenta ya usa esos números. Elige otros.');
    cambio.sal = uid(); cambio.pin = await Candado.huella(n, cambio.sal);
  }
  await guardarCuentas(S.cuentas.map(c => c.id === id ? { ...c, ...cambio } : c)); cerrarHoja(); pintar(); toast(`Cuenta ${nombre} guardada`, null, 'bien');
});
function ajusteCuentas() {
  if (DB.PRUEBA) return '';
  if (!S.cuentas.length) return '<section class="ajuste"><div><h3>Cuentas</h3><p>Tú ves todo, el administrador vende y lleva inventario, precios, pedidos, estadísticas y Padres, y dos cuentas solo venden. Cada venta queda con el nombre de quien la hizo.</p></div><button class="btn fuerte" data-a="cuentas-crear">Crear cuentas</button></section>';
  const salir = `<button class="btn" data-a="bloquear">Cambiar de cuenta</button>`;
  return `<section class="ajuste cuentas-l"><div><h3>Cuentas</h3></div>${salir}<ul>${S.cuentas.map(c => `<li><button data-a="cuenta" data-v="${esc(c.id)}">${cara(c)}<span>${esc(c.nombre)}${c.pausada ? '<small>En pausa</small>' : c.nombre === ROLES[c.rol] ? '' : `<small>${ROLES[c.rol]}</small>`}</span>${ico('sigue')}</button></li>`).join('')}</ul></section>`;
}
const filtroCuentas = () => S.cuentas.length ? `<div class="quienes" role="group" aria-label="Ver ventas de">${[[null, 'Todas las cuentas'], ...S.cuentas.map(c => [c.id, c.nombre])].map(([id, t]) => `<button data-a="de" data-v="${esc(id ?? '*')}" aria-pressed="${S.de === id}">${id ? `<i style="background:${colorCuenta(id)}"></i>` : ''}${esc(t)}</button>`).join('')}</div>` : '';
function repartoCuentas(l) {
  const g = new Map(); for (const v of l) if (!v.cancelada && v.pago !== 'padres') { const k = v.quien || '', y = g.get(k) || { t: nomCuenta(k, v), v: 0, n: 0, color: colorCuenta(k) }; y.v += v.total; y.n++; g.set(k, y); }
  const r = [...g.values()].sort((a, b) => b.v - a.v), total = r.reduce((n, x) => n + x.v, 0);
  return total ? reparto(r.map(x => ({ ...x, t: `${x.t}, ${plural(x.n, 'venta', 'ventas')}` })), total) : '<p class="vacio">Sin ventas en este periodo.</p>';
}
