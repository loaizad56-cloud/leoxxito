// Iguala el iPad y el iPhone cuando hay internet. Vender nunca espera a esto.
// Cada aparato anota lo que cambió en una cola y lo manda cifrado; el servidor no puede leerlo.
// Las existencias no se copian: se suman los movimientos de ambos, y cada uno cuenta una sola vez.
// Esta clave es pública por diseño: solo deja llamar a las funciones de servidor/supabase.sql, que piden la llave secreta de la tienda.
const SERVIDOR = window.LEOXXITO_SERVIDOR || { url: 'https://kbajugolfqetnidzphdr.supabase.co', clave: 'sb_publishable_n21CeMLb5dIolJh926p-uw_g-7HPSe0' };
const Sincro = (() => {
  const enc = new TextEncoder(), dec = new TextDecoder();
  let conf = null, llave = '', aes = null, corriendo = null, otra = false, espera, reloj, fallos = 0, alRecibir = async () => {}, alCambiar = () => {};
  const estado = { activa: false, pendientes: 0, ultima: 0, error: '' };
  const aB64 = b => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
  const deB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const aHex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');

  async function derivar(secreto, sal) {
    const k = await crypto.subtle.importKey('raw', enc.encode(secreto), 'PBKDF2', false, ['deriveBits']);
    const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(sal), iterations: 210000 }, k, 512));
    return { id: aHex(b.subarray(0, 32)), aes: await crypto.subtle.importKey('raw', b.subarray(32), 'AES-GCM', false, ['encrypt', 'decrypt']) };
  }
  async function cifrar(k, o) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, enc.encode(JSON.stringify(o)))), r = new Uint8Array(12 + c.length);
    r.set(iv); r.set(c, 12); return aB64(r);
  }
  const descifrar = async (k, s) => { const b = deB64(s); return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, k, b.subarray(12)))); };

  async function rpc(f, datos) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
    try {
      const r = await fetch(`${SERVIDOR.url}/rest/v1/rpc/${f}`, { method: 'POST', signal: c.signal, cache: 'no-store', headers: { 'content-type': 'application/json', apikey: SERVIDOR.clave }, body: JSON.stringify(datos) });
      const j = await r.json().catch(() => null);
      if (!r.ok) throw Object.assign(new Error(j?.message || 'servidor ' + r.status), { servidor: r.status });
      return j;
    } finally { clearTimeout(t); }
  }

  async function usar(c) { conf = c; const d = await derivar(c.secreto, 'leoxxito-tienda'); llave = d.id; aes = d.aes; estado.activa = true; }
  async function iniciar(opciones) {
    alRecibir = opciones.alRecibir; alCambiar = opciones.alCambiar;
    DB.alEncolar = () => { clearTimeout(espera); espera = setTimeout(sincronizar, 1200); };
    window.addEventListener('online', () => { fallos = 0; sincronizar(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { fallos = 0; sincronizar(); } });
    const c = await DB.conf(); if (!c) return;
    // Desde la versión 8 también viajan las cuentas: se vuelve a leer todo una vez, por si otro aparato las mandó cuando este aún no las entendía.
    if (c.esquema !== 2) { c.turno = 0; c.esquema = 2; await DB.guardarConf({ turno: 0, esquema: 2 }); }
    await usar(c); estado.ultima = c.ultima || 0; estado.pendientes = await DB.pendientes(); alCambiar(); sincronizar();
  }
  const programar = () => { clearTimeout(reloj); if (conf) reloj = setTimeout(sincronizar, fallos ? Math.min(300000, 15000 * 2 ** fallos) : 20000); };

  function sincronizar() {
    if (!conf || document.visibilityState === 'hidden') return Promise.resolve();
    if (corriendo) { otra = true; return corriendo; }
    return corriendo = (async () => {
      try {
        do { otra = false; await ronda(); } while (otra && conf);
        fallos = 0; estado.error = ''; estado.ultima = Date.now(); if (conf) await DB.guardarConf({ ultima: estado.ultima });
      } catch (e) { fallos++; estado.error = e.servidor ? 'servidor' : 'red'; if (e.servidor) console.warn('sincronizar', e.message); }
      finally { corriendo = null; estado.pendientes = conf ? await DB.pendientes().catch(() => estado.pendientes) : 0; alCambiar(); programar(); }
    })();
  }
  async function ronda() {
    // Primero se recibe y después se manda, para mandar ya lo combinado.
    await recibir();
    for (;;) {
      const lote = await DB.siguientes(200, 1000000); if (!lote.length) break;
      await rpc('subir', { p_llave: llave, p_filas: await Promise.all(lote.map(async x => ({ id: x.id, m: x.o.m || 1, dato: await cifrar(aes, { t: x.t, o: x.o }) }))) });
      await DB.enviados(lote);
    }
    await recibir();
  }
  async function recibir() {
    let hubo = false;
    for (;;) {
      const filas = await rpc('bajar', { p_llave: llave, p_desde: conf.turno || 0 }); if (!filas.length) break;
      const claros = await Promise.all(filas.map(f => descifrar(aes, f.dato))), turno = filas[filas.length - 1].turno;
      hubo = await DB.recibir(claros, turno) || hubo; conf = { ...conf, turno };
    }
    if (hubo) await alRecibir();
  }

  // Primer aparato: crea la tienda en el servidor y pone en la cola todo lo que ya hay.
  async function activar() {
    const secreto = aHex(crypto.getRandomValues(new Uint8Array(32))), d = await derivar(secreto, 'leoxxito-tienda');
    await rpc('crear_tienda', { p_llave: d.id });
    const c = { secreto, turno: 0, esquema: 2 }; await DB.encolarTodo(c); await usar(c); alCambiar(); await sincronizar();
  }
  async function codigo() {
    const n = crypto.getRandomValues(new Uint32Array(2)), c = String((n[0] * 4294967296 + n[1]) % 100000000 | 0).replace('-', '').padStart(8, '0').slice(-8), d = await derivar(c, 'leoxxito-enlace');
    await rpc('ofrecer_enlace', { p_llave: llave, p_id: d.id, p_dato: await cifrar(d.aes, { secreto: conf.secreto }) });
    return c;
  }
  // Segundo aparato: recibe todo antes de mostrarse listo. Si se corta, no queda a medias.
  async function unir(c) {
    const d = await derivar(c, 'leoxxito-enlace'), r = await rpc('tomar_enlace', { p_id: d.id });
    if (r === 'espera' || !r) return r || '';
    const { secreto } = await descifrar(d.aes, r);
    await DB.reemplazarTodo({ kv: [{ id: 'iniciada', v: true }] }, { secreto, turno: 0, esquema: 2 }); await usar({ secreto, turno: 0, esquema: 2 });
    await sincronizar(); return 'listo';
  }
  async function desunir() { conf = null; clearTimeout(reloj); Object.assign(estado, { activa: false, pendientes: 0, error: '' }); await corriendo; await DB.olvidarConf(); alCambiar(); }
  const olvidar = () => { conf = null; clearTimeout(reloj); Object.assign(estado, { activa: false, pendientes: 0, error: '' }); };
  return { estado, iniciar, sincronizar, activar, codigo, unir, desunir, olvidar, disponible: !window.LEOXXITO_PRUEBA };
})();
