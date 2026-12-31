// Productos y ventas de ejemplo para conocer la app antes de cargar los propios.
function datosEjemplo(ahora = Date.now()) {
  const provs = ['Sabritas', 'Refrescos', 'Helados', 'Abarrotes y dulces']
    .map((nombre, i) => ({ id: 'ej-prov' + i, nombre }));
  // nombre, categoría, precio, costo, existencias, mínimo, proveedor, caja, ventas por día, unidad
  const L = [
    ['Sabritas con sal', 'Papitas', 20, 15.5, 22, 10, 0, 10, 5], ['Sabritas adobadas', 'Papitas', 20, 15.5, 8, 10, 0, 10, 4],
    ['Doritos nacho', 'Papitas', 20, 15.5, 31, 10, 0, 10, 5], ['Cheetos torciditos', 'Papitas', 16, 12, 19, 8, 0, 10, 3],
    ['Ruffles queso', 'Papitas', 21, 16, 0, 8, 0, 10, 3], ['Fritos limón y sal', 'Papitas', 17, 13, 24, 8, 0, 10, 2],
    ['Coca-Cola 600 ml', 'Refrescos', 20, 15.5, 11, 12, 1, 12, 9], ['Pepsi 600 ml', 'Refrescos', 18, 13.5, 35, 12, 1, 12, 3],
    ['Sprite 600 ml', 'Refrescos', 20, 15.5, 27, 8, 1, 12, 2], ['Boing de mango 500 ml', 'Refrescos', 17, 12.5, 16, 6, 1, 12, 1.7],
    ['Agua natural 1 L', 'Refrescos', 15, 9, 40, 12, 1, 12, 4], ['Paleta de limón', 'Helados', 15, 9.5, 18, 8, 2, 12, 2.4],
    ['Paleta de chocolate', 'Helados', 28, 21, 13, 6, 2, 12, 2], ['Sándwich de vainilla', 'Helados', 25, 18.5, 3, 6, 2, 12, 1.6],
    ['Vasito de fresa', 'Helados', 22, 16, 15, 6, 2, 12, 1], ['Maruchan camarón', 'Maruchan', 19, 13.5, 26, 12, 3, 12, 4.5],
    ['Maruchan res', 'Maruchan', 19, 13.5, 20, 12, 3, 12, 2.5], ['Maruchan pollo', 'Maruchan', 19, 13.5, 29, 12, 3, 12, 3],
    ['Maruchan habanero', 'Maruchan', 19, 13.5, 0, 12, 3, 12, 3], ['Mazapán', 'Dulces', 7, 4.2, 48, 15, 3, 30, 6],
    ['Pulparindo', 'Dulces', 6, 3.6, 12, 15, 3, 20, 4], ['Paleta de tamarindo', 'Dulces', 8, 5, 37, 12, 3, 20, 3],
    ['Chicles de menta', 'Dulces', 10, 6.5, 33, 10, 3, 20, 2.5], ['Gomitas a granel', 'Dulces', 160, 95, 2.4, 1, 3, 1, .3, 'kg'],
  ];
  let semilla = 7; const azar = () => (semilla = semilla * 16807 % 2147483647) / 2147483647;
  const productos = L.map((x, i) => ({ id: 'ej-' + i, nombre: x[0], cat: x[1], precio: x[2] * 100, costo: Math.round(x[3] * 100), stock: x[4], min: x[5], prov: 'ej-prov' + x[6], caja: x[7], unidad: x[9] || 'pza', codigo: '', activo: true, creado: ahora - 30 * DIA }));
  const ventas = [];
  for (let d = 27; d >= 0; d--) {
    const abre = inicioDia(ahora, d) + 8 * 3600000, cierra = Math.min(abre + 13 * 3600000, ahora - 60000);
    if (cierra <= abre) continue;
    const parte = (cierra - abre) / (13 * 3600000), num = Math.max(1, Math.round((15 + azar() * 6) * parte)), suelto = [];
    L.forEach((x, i) => { let n = x[8] * parte * (.7 + azar() * .6); if (x[9] === 'kg') { n = Math.round(n * 4) / 4; if (n) suelto.push([i, n]); } else { n = Math.floor(n) + (azar() < n % 1 ? 1 : 0); while (n > 0) { const k = Math.min(n, azar() < .75 ? 1 : 2); suelto.push([i, k]); n -= k; } } });
    const t = Array.from({ length: num }, () => new Map());
    for (const [i, n] of suelto) { const m = t[Math.floor(azar() * num)]; m.set(i, (m.get(i) || 0) + n); }
    t.forEach((m, k) => {
      if (!m.size) return;
      const items = [...m].map(([i, cant]) => { const p = productos[i]; return { id: p.id, nombre: p.nombre, cant, precio: p.precio, costo: p.costo, unidad: p.unidad }; });
      const total = totalDe(items), z = azar();
      ventas.push({ id: `ej-v${d}-${k}`, at: Math.round(abre + (cierra - abre) * (k + azar()) / num), items, total, pago: z < .72 ? 'efectivo' : z < .9 ? 'tarjeta' : 'transferencia', recibido: total, cancelada: false });
    });
  }
  for (const [d, h, l] of [[0, 1, [[6, 1], [0, 1]]], [2, 5, [[10, 2]]], [5, 4, [[15, 1], [6, 1]]], [9, 6, [[11, 3]]], [16, 3, [[2, 1], [10, 1]]]]) {
    const at = d ? inicioDia(ahora, d) + (9 + h) * 3600000 : Math.max(inicioDia(ahora), ahora - 40 * 60000);
    ventas.push({ id: 'ej-p' + d, at, items: l.map(([i, cant]) => { const p = productos[i]; return { id: p.id, nombre: p.nombre, cant, precio: p.precio, costo: p.costo, unidad: p.unidad }; }), total: 0, recibido: 0, pago: 'padres', cancelada: false });
  }
  return { productos, proveedores: provs, ventas, pedidos: [], movs: [], fotos: [], kv: [{ id: 'ejemplo', v: true }] };
}
