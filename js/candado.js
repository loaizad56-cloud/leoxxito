/* Contraseña de entrada: 4 números que se crean en la propia app. Funciona sin internet.
   Se guarda solo su huella (PBKDF2) en este dispositivo, fuera de la base de datos y de las copias.
   Es una puerta, no un cifrado: los datos de la tienda no se cifran. */
const Candado = (() => {
  const K = 'leoxxito-clave', LARGO = 4, RECUPERA = 6, UN_DIA = 86400000;
  const d = document.getElementById('candado');
  let cerrado = false, buf = '', paso = null, ocupado = false, uso = Date.now(), reloj, espera = [];

  const leer = () => { if (DB.PRUEBA) return null; try { return JSON.parse(localStorage.getItem(K)); } catch { return null; } };
  const guardar = c => localStorage.setItem(K, JSON.stringify(c));
  // Con cuentas, las huellas viven en la base (y se comparten con los demás aparatos). Aquí queda un espejo para poder pedirlas antes de que la base abra.
  const KC = 'leoxxito-cuentas', cuentas = () => { if (DB.PRUEBA) return []; try { return JSON.parse(localStorage.getItem(KC)) || []; } catch { return []; } };
  const dueño = () => cuentas().find(c => c.rol === 'super'), credencial = id => id ? cuentas().find(c => c.id === id) : dueño() || leer();
  const facil = a => /^(\d)\1+$/.test(a) || a === '1234' || a === '4321' || a === '0123';
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  async function huella(txt, sal) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(txt), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(sal), iterations: 150000 }, k, 256));
  }
  const cuando = t => `${diaCorto(t)}, ${fHora.format(t)}`;

  /* ---------- pantalla ---------- */
  function mostrar(p) {
    paso = p; buf = ''; clearInterval(reloj);
    d.innerHTML = `<div class="puerta"><i class="cara">${LEON}</i><h2 class="${p.clase || ''}">${esc(p.titulo)}</h2><p id="c-sub" role="status">${esc(p.sub || '')}</p>
      ${p.html || ''}
      ${p.largo ? `<div class="puntos" aria-hidden="true">${'<i></i>'.repeat(p.largo)}</div>
      <div class="teclado-num">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-c="${n}">${n}</button>`).join('')}<span></span><button data-c="0">0</button><button data-c="borrar" aria-label="Borrar">${ico('atras')}</button></div>` : ''}
      ${(p.botones || []).map(([t, f], i) => `<button class="${p.largo || i ? 'enlace' : 'btn fuerte'}" data-c="b${i}">${esc(t)}</button>`).join('')}</div>`;
    if (!d.open) d.showModal();
    d.focus(); contar();
  }
  const decir = (t, mal) => { const e = $('#c-sub', d); if (e) { e.textContent = t; e.classList.toggle('mal', !!mal); } };
  const pintarPuntos = () => d.querySelectorAll('.puntos i').forEach((x, i) => x.classList.toggle('lleno', i < buf.length));
  const enPausa = () => paso?.cuenta && (leer()?.pausa || 0) > Date.now();
  function contar() {
    clearInterval(reloj); if (!enPausa()) return;
    const f = () => { const s = Math.ceil(((leer()?.pausa || 0) - Date.now()) / 1000); if (s > 0) decir(`Espera ${plural(s, 'segundo', 'segundos')} para volver a intentar.`, true); else { clearInterval(reloj); decir('Ya puedes intentar de nuevo.'); } };
    f(); reloj = setInterval(f, 500);
  }
  async function tocar(k) {
    if (ocupado || !paso?.largo || enPausa()) return;
    if (k === 'borrar') buf = buf.slice(0, -1); else if (buf.length < paso.largo) buf += k;
    pintarPuntos(); if (buf.length < paso.largo) return;
    ocupado = true; const p = paso, b = buf;
    try { const mal = await p.listo(b); if (mal && paso === p) { buf = ''; pintarPuntos(); decir(mal, true); d.firstElementChild.classList.remove('no'); void d.offsetWidth; d.firstElementChild.classList.add('no'); contar(); } }
    catch (e) { console.error(e); buf = ''; pintarPuntos(); decir('No se pudo comprobar. Intenta otra vez.', true); }
    finally { ocupado = false; }
  }
  const cerrar = () => { cerrado = false; paso = null; clearInterval(reloj); if (d.open) d.close(); d.innerHTML = ''; uso = Date.now(); const l = espera; espera = []; l.forEach(f => f()); };

  // Comprueba un código y frena los intentos seguidos: tras 5 fallos hay que esperar.
  async function comprobar(b, campo, id) {
    const c = leer() || {}, q = credencial(id); if (q?.[campo] && await huella(b, q.sal) === q[campo]) { guardar({ ...c, fallos: 0, pausa: 0, renueva: campo === 'pin' && (!id || id === dueño()?.id) ? 0 : c.renueva }); return ''; }
    const fallos = (c.fallos || 0) + 1; guardar({ ...c, fallos, pausa: fallos >= 5 ? Date.now() + (fallos === 5 ? 30000 : 60000) : 0 });
    return campo === 'pin' ? 'Esa no es. Intenta otra vez.' : 'Ese código no coincide.';
  }

  /* ---------- pasos ---------- */
  function bloquear() {
    if ((!leer()?.pin && !cuentas().length) || cerrado) return; cerrado = true; cuentas().length ? elegir() : entrada();
  }
  function elegir() {
    mostrar({ titulo: '¿Quién entra?', html: `<div class="elegir-cuenta">${cuentas().map(c => `<button data-c="q${esc(c.id)}">${cara(c)}<span>${esc(c.nombre)}</span></button>`).join('')}</div>` });
  }
  const tocarCuenta = id => cuentas().find(c => c.id === id)?.rol === 'super' ? entrada() : pedir(id);
  function pedir(id) {
    const c = credencial(id); if (!c) return elegir();
    mostrar({ titulo: c.nombre, sub: 'Escribe tus 4 números.', largo: LARGO, cuenta: true, listo: async b => { const mal = await comprobar(b, 'pin', id); if (mal) return mal; entrar(id); },
      botones: [['Cambiar de cuenta', elegir], ['Olvidé mis números', () => mostrar({ titulo: 'Pide unos nuevos', sub: 'El super administrador puede ponértelos en Ajustes, Cuentas.', botones: [['Volver', elegir]] })]] });
  }
  function entrar(id) { const otra = S.yo !== id; S.yo = id || S.yo; cerrar(); if (otra && id) cambioDeCuenta(); }
  function entrada() {
    const c = leer() || {}, lista = c.renueva && Date.now() >= c.renueva, d1 = dueño();
    mostrar({ titulo: d1 ? d1.nombre : 'Escribe tu contraseña', sub: c.renueva && !lista ? `Podrás crear una nueva a partir del ${cuando(c.renueva)}.` : '', largo: LARGO, cuenta: true,
      listo: async b => { const mal = await comprobar(b, 'pin'); if (mal) return mal; entrar(d1?.id); },
      botones: [...(d1 ? [['Cambiar de cuenta', elegir]] : []), lista ? ['Crear contraseña nueva', () => nueva()] : ['Olvidé mi contraseña', olvide]] });
  }
  function olvide() {
    mostrar({ titulo: 'Código de recuperación', sub: 'Son los 6 números que apuntaste al crear la contraseña.', largo: RECUPERA, cuenta: true,
      listo: async b => { const mal = await comprobar(b, 'rec'); if (mal) return mal; nueva(); },
      botones: [['No tengo el código', sinCodigo], ['Volver', entrada]] });
  }
  function sinCodigo() {
    const c = leer() || {}, dias = cuentas().length ? 3 : 1; if (c.renueva) return entrada();
    mostrar({ titulo: dias > 1 ? 'Crear otra en 3 días' : 'Crear otra en 24 horas', sub: `Por seguridad hay que esperar ${dias > 1 ? '3 días, y se cancela si entras antes con la contraseña de siempre' : 'un día'}. Después podrás poner una contraseña nueva aquí mismo. Tus ventas y productos no se tocan.`,
      botones: [['Empezar la espera', () => { guardar({ ...leer(), renueva: Date.now() + dias * UN_DIA }); entrada(); }], ['Volver', entrada]] });
  }
  function nueva(sigue) {
    const salir = cerrado ? [] : [['Cancelar', cerrar]];
    mostrar({ titulo: 'Elige 4 números', sub: 'Con ellos entrarás a la app.', largo: LARGO, botones: salir, listo: async a => {
      if (facil(a)) return 'Es muy fácil de adivinar. Elige otra.';
      mostrar({ titulo: 'Escríbela otra vez', sub: 'Para confirmar que quedó bien.', largo: LARGO, botones: [['Elegir otra', () => nueva(sigue)]], listo: async b => {
        if (a !== b) return 'No coincide con la primera.';
        const azar = crypto.getRandomValues(new Uint32Array(2)), rec = String(azar[0] % 10 ** RECUPERA).padStart(RECUPERA, '0'), sal = uid();
        const [pin, hrec] = await Promise.all([huella(a, sal), huella(rec, sal)]);
        if (dueño()) { await guardarCuentas(S.cuentas.map(c => c.rol === 'super' ? { ...c, sal, pin, rec: hrec } : c)); guardar({ minutos: leer()?.minutos || 15 }); S.yo = dueño().id; }
        else guardar({ sal, pin, rec: hrec, minutos: leer()?.minutos || 15 });
        mostrar({ clase: 'codigo', titulo: rec.slice(0, 3) + ' ' + rec.slice(3), sub: 'Apunta este código en un papel y guárdalo fuera de este dispositivo. Te sirve para entrar si olvidas la contraseña. No se vuelve a mostrar.',
          botones: [['Ya lo apunté', () => { cerrar(); pintar(); if (typeof sigue === 'function') sigue(); else toast('Contraseña lista', null, 'bien'); }]] });
      } });
    } });
  }
  const verificar = (titulo, sigue) => mostrar({ titulo, sub: 'Escribe la contraseña actual.', largo: LARGO, cuenta: true, botones: [['Cancelar', cerrar]],
    listo: async b => { const mal = await comprobar(b, 'pin'); if (mal) return mal; sigue(); } });

  /* ---------- cuándo se pide ---------- */
  const limite = () => (leer()?.minutos || 15) * 60000;
  function iniciar() {
    if (DB.PRUEBA) return;
    // Al instalar una actualización la app se recarga sola: no hace falta volver a pedirla.
    let sigue = 0; try { sigue = Number(sessionStorage.getItem('leoxxito-sigue')); sessionStorage.removeItem('leoxxito-sigue'); } catch { }
    try { if (Date.now() - sigue < 15000) S.yo = sessionStorage.getItem('leoxxito-yo') || ''; sessionStorage.removeItem('leoxxito-yo'); } catch { }
    if (Date.now() - sigue > 15000 || (cuentas().length && !S.yo)) bloquear();
    for (const t of ['pointerdown', 'keydown']) document.addEventListener(t, () => { if (!cerrado) uso = Date.now(); }, true);
    // Sin uso se bloquea sola, pero nunca con una venta a medias en pantalla.
    setInterval(() => { if (document.visibilityState === 'visible' && !S.ticket.length && Date.now() - uso > limite()) bloquear(); }, 15000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - uso > limite()) bloquear(); });
  }
  d.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; const v = b.dataset.c; if (v[0] === 'q') tocarCuenta(v.slice(1)); else if (v[0] === 'b' && v !== 'borrar') paso.botones[v.slice(1)][1](); else tocar(v); });
  d.addEventListener('cancel', e => e.preventDefault());
  d.addEventListener('close', () => { if (paso && !d.open) d.showModal(); });

  return {
    iniciar, bloquear, huella, facil, crear: f => nueva(f),
    // Guarda el espejo. Si la contraseña ya pasó a ser la del super administrador, se quita la copia suelta.
    recordar: l => { if (DB.PRUEBA) return; if (l.length) { localStorage.setItem(KC, JSON.stringify(l)); const { sal, pin, rec, ...resto } = leer() || {}; guardar({ minutos: 15, ...resto }); } else localStorage.removeItem(KC); },
    cambiar: () => verificar('Cambiar contraseña', () => nueva()),
    quitar: () => verificar('Quitar contraseña', () => { localStorage.removeItem(K); cerrar(); pintar(); toast('La app ya no pide contraseña'); }),
    minutos: n => guardar({ ...leer(), minutos: n }),
    get datos() { return leer(); },
    get cerrado() { return cerrado; },
    despues: f => espera.push(f),
    // Si algo abre una ventana mientras está cerrada, la contraseña se queda encima.
    encima: () => { if (d.open) { d.close(); d.showModal(); d.focus(); } },
    recargar: () => { if (!cerrado) try { { sessionStorage.setItem('leoxxito-sigue', Date.now()); sessionStorage.setItem('leoxxito-yo', S.yo); } } catch { } location.reload(); },
    tecla: e => { if (!d.open) return false; if (/^\d$/.test(e.key)) { e.preventDefault(); tocar(e.key); } else if (e.key === 'Backspace') { e.preventDefault(); tocar('borrar'); } return true; },
  };
})();
