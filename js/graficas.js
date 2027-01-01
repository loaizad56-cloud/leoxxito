/* Gráficas de Ventas, dibujadas con HTML para que abran al instante y sin internet. */
const SERIES = ['#ffc93d', '#6db8ff', '#ff9ccb', '#ff9b66', '#b3a1ff', '#5fe0b0', '#a29bad'];
const colorCat = c => { const i = todasCats().indexOf(c); return SERIES[i < 0 || i > 5 ? 6 : i]; };
const horaCorta = h => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;
const fMesC = new Intl.DateTimeFormat('es-MX', { month: 'short' });
const pesos = c => fCorto.format(c / 100);
const ejePesos = c => c >= 1000000 ? `$${fNum.format(redondear(c / 100000, 1))} mil` : pesos(c);
const COMPARA = { hoy: ['Hoy', 'Ayer', 'que ayer a esta hora'], ayer: ['Ayer', 'Antier', 'que antier'], semana: ['Estos 7 días', '7 días antes', 'que los 7 días anteriores'], mes: ['Estos 30 días', '30 días antes', 'que los 30 días anteriores'], ano: ['', '', ''] };
const SEMANA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

// Columnas del periodo; la raya gris marca cuánto se vendió en la misma parte del periodo anterior.
function graficaVentas(rango, ventas, per) {
  let s = serie(ventas, per.cubos);
  if (per.tipo === 'hora') {
    const con = s.filter(x => x.total || x.antes).map(x => x.h), a = Math.min(8, ...con), b = Math.max(20, ...con); s = s.slice(a, b + 1);
  }
  const hay = s.some(x => x.antes), max = Math.max(...s.map(x => Math.max(x.total, x.antes))), ms = marcas(max / 100 || 0).map(x => x * 100), tope = ms.at(-1), mejor = s.reduce((m, x) => x.total > m.total ? x : m, s[0]), [ya, antes] = COMPARA[rango];
  const nombre = x => per.tipo === 'hora' ? `${horaCorta(x.h)} a ${horaCorta((x.h + 1) % 24)}` : per.tipo === 'mes' ? mayus(fMes.format(x.a)) : mayus(fDia.format(x.a));
  const pie = (x, i) => per.tipo === 'hora' ? (x.h % 2 === 0 ? horaCorta(x.h) : '') : per.tipo === 'mes' ? fMesC.format(x.a) : s.length === 7 ? `${fSem.format(x.a)} ${new Date(x.a).getDate()}` : (s.length - 1 - i) % 5 === 0 ? diaCorto(x.a) : '';
  return `<div class="leyenda">${hay ? `<span><i class="c-barra"></i>${ya}</span><span><i class="c-raya"></i>${antes}</span>` : ''}</div>
    <div class="plano n${s.length}" role="img" aria-label="Venta ${{ hora: 'por hora', dia: 'por día', mes: 'por mes' }[per.tipo]}. Lo más alto: ${esc(nombre(mejor))}, ${$$(mejor.total)}">
    ${ms.map(m => `<span class="marca-eje" style="bottom:${(m / tope * 100).toFixed(2)}%"><b>${max ? ejePesos(m) : m ? '' : '$0'}</b></span>`).join('')}
    <div class="columnas">${s.map((x, i) => `<div class="col" data-g="${esc(nombre(x))}|${esc($$(x.total))}|${esc(x.num ? plural(x.num, 'venta', 'ventas') : 'Sin ventas')}${x.antes ? `. ${antes}: ${esc($$(x.antes))}` : ''}">${x.total ? `<i class="${x === mejor ? 'mejor' : ''}" style="height:${(x.total / tope * 100).toFixed(2)}%">${x === mejor ? `<b>${pesos(x.total)}</b>` : ''}</i>` : ''}${x.antes ? `<u style="bottom:${(x.antes / tope * 100).toFixed(2)}%"></u>` : ''}<small>${esc(pie(x, i))}</small></div>`).join('')}</div></div>
    <details class="numeros"><summary>Ver los números</summary><table><tr><th>${{ hora: 'Hora', dia: 'Día', mes: 'Mes' }[per.tipo]}</th><th>Ventas</th><th>Vendido</th>${hay ? `<th>${antes}</th>` : ''}</tr>${s.map(x => `<tr><td>${esc(nombre(x))}</td><td>${x.num}</td><td>${$$(x.total)}</td>${hay ? `<td>${$$(x.antes)}</td>` : ''}</tr>`).join('')}</table></details>`;
}
// Una barra por renglón, con su nombre y su cantidad al lado.
function reparto(l, total) {
  const max = Math.max(...l.map(x => x.v), 1);
  return `<ul class="partes">${l.map(x => `<li data-g="${esc(x.t)}|${esc($$(x.v))}|${Math.round(x.v / total * 100)}% de la venta"><span>${esc(x.t)}</span><small>${Math.round(x.v / total * 100)}%</small><strong>${$$(x.v)}</strong><i><b style="width:${(x.v / max * 100).toFixed(1)}%;background:${x.color}"></b></i></li>`).join('')}</ul>`;
}
const MEDIDAS = { total: 'Dinero', cant: 'Piezas', ganancia: 'Ganancia' };
function graficaProductos(productos) {
  const k = S.medida, l = [...productos].map(([id, x]) => ({ ...x, id })).filter(x => x[k] > 0).sort((a, b) => b[k] - a[k]).slice(0, 8), max = l[0]?.[k] || 1;
  return l.length ? `<ol class="ranking">${l.map(x => `<li data-g="${esc(x.nombre)}|${esc($$(x.total))}|${esc(cant(x.cant, x.unidad) + (x.unidad === 'kg' ? '' : ' piezas'))}${x.ganancia > 0 ? `, ganas ${esc($$(x.ganancia))}` : ''}">${S.fotos.get(x.id) ? `<img src="${esc(S.fotos.get(x.id))}" alt="">` : dibujar({ nombre: x.nombre, cat: S.productos.get(x.id)?.cat || '' })}<span>${esc(x.nombre)}</span><i><b style="width:${(x[k] / max * 100).toFixed(1)}%"></b></i><strong>${k === 'cant' ? cant(x.cant, x.unidad) : $$(Math.round(x[k]))}</strong></li>`).join('')}</ol>` : `<p class="vacio">${k === 'ganancia' ? 'Registra lo que te cuesta cada producto para ver cuánto ganas.' : 'Aquí verás tus productos más vendidos.'}</p>`;
}
function graficaHoras(ventas) {
  const m = mapaHoras(ventas), con = []; m.celdas.forEach((f, d) => f.forEach((v, h) => { if (v > 0) con.push([v, d, h]); }));
  if (m.dias < 7) return `<p class="vacio">Cuando juntes una semana de ventas, aquí verás a qué horas se mueve más la tienda.${m.dias ? ` Llevas ${plural(m.dias, 'día', 'días')}.` : ''}</p>`;
  const a = Math.min(...con.map(x => x[2])), b = Math.max(...con.map(x => x[2])), max = Math.max(...con.map(x => x[0])), [, d, h] = con.reduce((p, x) => x[0] > p[0] ? x : p), hs = Array.from({ length: b - a + 1 }, (_, i) => a + i);
  return `<p class="dicho">Lo más fuerte suele ser el <b>${SEMANA[d]} de ${horaCorta(h)} a ${horaCorta((h + 1) % 24)}</b>.</p><div class="calor" style="--h:${hs.length}" role="img" aria-label="Venta promedio por día y hora">${m.celdas.map((f, i) => `<small>${mayus(SEMANA[i].slice(0, 3))}</small>${hs.map(x => { const n = f[x] ? Math.max(1, Math.ceil(f[x] / max * 6)) : 0; return `<i class="q${n}" data-g="${mayus(SEMANA[i])}, ${horaCorta(x)}|${esc(pesos(f[x]))}|en promedio"></i>`; }).join('')}`).join('')}<small></small>${hs.map((x, i) => `<small class="h">${i % 3 === 0 ? horaCorta(x) : ''}</small>`).join('')}</div>
    <div class="escala"><span>Menos</span>${[1, 2, 3, 4, 5, 6].map(n => `<i class="q${n}"></i>`).join('')}<span>Más</span></div>`;
}
const diferencia = (a, b, texto) => { if (!(b > 0) || a === b) return ''; const p = Math.round((a - b) / b * 100); return `<p class="dif ${a > b ? 'sube' : 'baja'}">${ico(a > b ? 'sube' : 'baja')}<b>${Math.abs(p) > 999 ? 'Mucho' : Math.abs(p) + '%'} ${a > b ? 'más' : 'menos'}</b>${texto ? ` ${texto}` : ''}</p>`; };

// El detalle aparece al tocar o pasar el dedo por cualquier gráfica.
const globo = document.createElement('div'); globo.id = 'globo'; globo.hidden = true; document.body.append(globo);
let marcado;
function verGlobo(e) {
  const t = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-g]');
  if (t === marcado) return; marcado?.classList.remove('visto'); marcado = t;
  if (!t) { globo.hidden = true; return; }
  t.classList.add('visto'); const [n, v, d] = t.dataset.g.split('|');
  globo.replaceChildren(...[['small', n], ['strong', v], ['span', d]].map(([k, x]) => { const y = document.createElement(k); y.textContent = x || ''; return y; }));
  globo.hidden = false; const r = t.getBoundingClientRect(), g = globo.getBoundingClientRect(), barra = t.querySelector(':scope>i')?.getBoundingClientRect(), alto = t.matches('.col') && barra ? barra.top : r.top;
  globo.style.left = Math.min(innerWidth - g.width - 8, Math.max(8, r.left + r.width / 2 - g.width / 2)) + 'px'; globo.style.top = Math.max(8, alto - g.height - (t.matches('.col') ? 26 : 8)) + 'px';
}
const quitarGlobo = () => { marcado?.classList.remove('visto'); marcado = null; globo.hidden = true; };
for (const t of ['pointerdown', 'pointermove']) document.addEventListener(t, verGlobo, { passive: true });
document.addEventListener('scroll', quitarGlobo, { capture: true, passive: true });
