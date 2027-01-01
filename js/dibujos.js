/* Dibujos de los productos. Se eligen por la categoría y el nombre; si el producto tiene foto, se usa la foto.
   Cada dibujo se arma una sola vez y se reutiliza, para que pintar cientos de productos siga siendo inmediato. */
const dibujar = (() => {
  const F = {
    bolsa: (a, b) => `<path d="M15 8h34l-2 5 3 38-2 6H16l-2-6 3-38z" fill="${a}"/><path d="M15 8h34l-2 5H17zM14 51h36l-2 6H16z" fill="#000" opacity=".16"/><ellipse cx="32" cy="27" rx="12" ry="8" fill="#fff"/><path d="M25 27q7-5 14 0-7 5-14 0z" fill="${b}"/><ellipse cx="27" cy="43" rx="7" ry="4.5" fill="#ffd978" transform="rotate(-18 27 43)"/><ellipse cx="37" cy="44" rx="7" ry="4.5" fill="#f7bf45" transform="rotate(14 37 44)"/><path d="M19 15l-2 33" stroke="#fff" stroke-width="2.5" opacity=".35" stroke-linecap="round"/>`,
    botella: (a, b) => `<rect x="27" y="4" width="10" height="6" rx="1.5" fill="${b}"/><path d="M28 11h8v6c0 5 7 7 7 15v23c0 3-2 5-5 5H26c-3 0-5-2-5-5V32c0-8 7-10 7-15z" fill="${a}"/><rect x="21" y="33" width="22" height="13" fill="${b}"/><path d="M24 40q4-4 8 0t8 0" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M26 27q1-4 4-7M25 50v4" stroke="#fff" stroke-width="2.2" opacity=".5" fill="none" stroke-linecap="round"/>`,
    lata: (a, b) => `<path d="M20 12l3-5h18l3 5v41l-3 5H23l-3-5z" fill="#cfd3da"/><path d="M20 13h24v39H20z" fill="${a}"/><path d="M20 26q12 10 24 0v12q-12 10-24 0z" fill="${b}"/><path d="M24 16v32" stroke="#fff" stroke-width="2.4" opacity=".4" stroke-linecap="round"/>`,
    paleta: (a, b) => `<rect x="28.5" y="42" width="7" height="18" rx="3.5" fill="#e0b67c"/><path d="M18 20a14 14 0 0 1 28 0v24c0 2-1 3-3 3H21c-2 0-3-1-3-3z" fill="${a}"/><path d="M18 20a14 14 0 0 1 28 0v6q-4 5-7 0t-7 0-7 0-7 0z" fill="${b}"/><path d="M25 33v8M39 33v8" stroke="#000" opacity=".13" stroke-width="3" stroke-linecap="round"/>`,
    vasito: (a, b) => `<path d="M17 28a15 15 0 0 1 30 0z" fill="${a}"/><path d="M23 20q3-5 8-5" stroke="#fff" stroke-width="2.6" opacity=".6" fill="none" stroke-linecap="round"/><path d="M14 28h36l-4 27c0 2-2 3-4 3H22c-2 0-4-1-4-3z" fill="${b}"/><path d="M16 38h32l-1.500 9h-29z" fill="#fff" opacity=".85"/>`,
    sandwich: a => `<g transform="rotate(-14 32 32)"><rect x="10" y="17" width="44" height="10" rx="4" fill="#5b3523"/><rect x="11" y="27" width="42" height="11" fill="${a}"/><rect x="10" y="38" width="44" height="10" rx="4" fill="#5b3523"/><path d="M17 22h.1M25 22h.1M33 22h.1M41 22h.1M48 22h.1M17 43h.1M25 43h.1M33 43h.1M41 43h.1M48 43h.1" stroke="#3a1f13" stroke-width="2.6" stroke-linecap="round"/></g>`,
    vaso: a => `<path d="M14 15h36l-5 41c0 2-2 4-4 4H23c-2 0-4-2-4-4z" fill="#fff"/><path d="M15.600 26h32.800l-2.700 21H18.300z" fill="${a}"/><rect x="12" y="10" width="40" height="7" rx="3" fill="${a}"/><path d="M23 34q3-4 6 0t6 0 6 0M23 40q3-4 6 0t6 0 6 0" stroke="#fff" stroke-width="2.3" fill="none" stroke-linecap="round"/>`,
    dulce: (a, b) => `<path d="M19 32L6 21l2 11-2 11zM45 32l13-11-2 11 2 11z" fill="${b}"/><circle cx="32" cy="32" r="15" fill="${a}"/><path d="M24 20q9 9 3 25M35 17.500q9 10 2 28.500" stroke="${b}" stroke-width="4" fill="none"/>`,
    barra: (a, b) => `<g transform="rotate(-24 32 32)"><path d="M5 22l4 2v16l-4 2zM59 22l-4 2v16l4 2z" fill="${b}"/><rect x="8" y="21" width="48" height="22" rx="3" fill="${a}"/><rect x="18" y="27" width="28" height="10" rx="5" fill="${b}"/></g>`,
    gomitas: (a, b) => `<path d="M16 14h32l3 40q-19 7-38 0z" fill="#fff" opacity=".22"/><path d="M15 12h34v6H15z" fill="${b}"/><circle cx="24" cy="44" r="7" fill="${a}"/><circle cx="38" cy="46" r="7" fill="${b}"/><circle cx="31" cy="34" r="7" fill="#7fdcc3"/><circle cx="43" cy="33" r="6" fill="${a}"/><circle cx="20" cy="31" r="5" fill="#ffc93d"/>`,
    caja: (a, b) => `<path d="M8 21l24-10 24 10v24L32 56 8 45z" fill="${a}"/><path d="M8 21l24 11 24-11-24-10z" fill="#fff" opacity=".3"/><path d="M32 32v24l24-11V21z" fill="#000" opacity=".14"/><path d="M20 16l24 11v9l-5 2v-9L15 18z" fill="${b}"/>`,
  };
  // [qué dice el nombre, color principal, color de detalle]
  const COLORES = {
    bolsa: [[/adobad/, '#e8641b', '#b3261e'], [/dorito|nacho/, '#d9372a', '#f08a1d'], [/cheeto|torcid|poff/, '#f58220', '#7a3fa0'], [/taki|fuego|moradas?/, '#6d37a8', '#e0303a'], [/flamin|habanero|picante|chile|diablo/, '#a31d2c', '#f4b21b'], [/jalapeno|limon|verde/, '#3fa34d', '#e8c21c'], [/queso|ruffles/, '#2f72d6', '#f4b21b'], [/crema|cebolla/, '#3d9c86', '#1f5f4f'], [/cacahuate|palomitas|mantequilla/, '#e9b949', '#a2541c'], [/sabrita|sal\b|original|natural/, '#f9c513', '#d8232f']],
    botella: [[/light|zero|sin azucar/, '#2a2523', '#3d3d46'], [/coca/, '#4a1d14', '#e0202b'], [/pepsi/, '#3a1c17', '#1c56b8'], [/sprite|limon|7 ?up|fresca|squirt/, '#bfe8c6', '#16924f'], [/agua|ciel|bonafont|epura/, '#a9dbf7', '#2b7fd4'], [/mango|durazno/, '#f9a825', '#e85d1f'], [/naranja|fanta|mirinda/, '#f58220', '#d94f12'], [/manzan|sidral|tamarindo/, '#c9812c', '#7c2d12'], [/fresa|sangria|toronja|jamaica|uva/, '#d8456b', '#8c1f45'], [/pina/, '#f2d64b', '#3f9b46']],
    paleta: [[/limon/, '#b9e26b', '#e9f7c4'], [/chocolate|magnum/, '#f4dfc2', '#6b3a22'], [/fresa|sandia|cereza/, '#ff8fa8', '#e2476a'], [/mango|naranja/, '#ffc04a', '#f08a1d'], [/uva|mora/, '#a987e8', '#6a46b8'], [/coco|nata|vainilla|arroz/, '#fff3dc', '#f0dcae'], [/tamarindo|chamoy/, '#b4612f', '#7a3315']],
    vaso: [[/camaron/, '#e5533b'], [/pollo/, '#e3a019'], [/res|carne/, '#a5402a'], [/habanero|picante|chile/, '#d63a12'], [/queso/, '#2f72d6'], [/limon/, '#3fa34d']],
    dulce: [[/menta|chicle/, '#7fdcc3', '#ffffff'], [/tamarindo|chamoy/, '#b4612f', '#f3c05a'], [/fresa|cereza/, '#ff8fa8', '#ffffff'], [/uva/, '#a987e8', '#ffffff']],
    barra: [[/mazapan/, '#f6e2b8', '#d8343c'], [/pulparindo/, '#f0b92c', '#c9241f'], [/chocolate|carlos|bubulubu/, '#6b3a22', '#f0c04a']],
    vasito: [[/fresa/, '#ff9db5', '#e2476a'], [/chocolate/, '#7a4427', '#c98a4b'], [/vainilla/, '#fbe7b2', '#e0a93a'], [/limon/, '#cdeb95', '#4fa64a']],
    sandwich: [[/fresa/, '#ff9db5'], [/chocolate/, '#8a5233'], [/napolitano/, '#f3b6c6']],
    lata: [], gomitas: [], caja: [],
  };
  const LIBRES = [['#ffc93d', '#d9372a'], ['#4f9df0', '#1c56b8'], ['#ff8fa8', '#c93663'], ['#7fdcc3', '#16806a'], ['#b39cff', '#6a46b8'], ['#ff9b66', '#b3470f']];
  const forma = (cat, n) => {
    if (/gomit|granel|panditas/.test(n)) return 'gomitas';
    if (cat === 'maruchan' || /maruchan|nissin|sopa/.test(n)) return 'vaso';
    if (cat === 'papitas') return 'bolsa';
    if (cat === 'refrescos') return /\blata\b|energ|monster|red bull|volt/.test(n) ? 'lata' : 'botella';
    if (cat === 'helados') return /sandwich/.test(n) ? 'sandwich' : /vas|copa|litro|nieve|cono/.test(n) ? 'vasito' : 'paleta';
    if (cat === 'dulces') return /mazapan|pulparindo|chocolate|barra|carlos|bubulubu|galleta/.test(n) ? 'barra' : 'dulce';
    return 'caja';
  };
  const hechos = new Map();
  return p => {
    const k = p.cat + '|' + p.nombre; if (hechos.has(k)) return hechos.get(k);
    const n = plano(p.nombre), f = forma(plano(p.cat), n); let suma = 0; for (const c of n) suma = (suma * 31 + c.charCodeAt(0)) % 9973;
    const [, a, b] = COLORES[f].find(([r]) => r.test(n)) || [0, ...LIBRES[suma % LIBRES.length]];
    const s = `<svg class="dib" viewBox="0 0 64 64" aria-hidden="true">${F[f](a, b)}</svg>`; hechos.set(k, s); return s;
  };
})();
