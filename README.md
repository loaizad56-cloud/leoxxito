# Leoxxito

App de ventas, inventario y pedidos para iPad. Funciona sin internet.

Los productos y las ventas se guardan solo en el dispositivo donde se usa; aquí únicamente está el código.

## Instalar en el iPad
1. Abrir https://loaizad56-cloud.github.io/leoxxito/ en Safari.
2. Compartir, Agregar a pantalla de inicio.
3. Abrir la app desde el icono.

## Para publicar cambios
Subir el número de `VERSION` en `sw.js`; así los iPads reciben la versión nueva.
Pruebas: `node --test pruebas/core.test.js` y `node pruebas/e2e.js` (necesita Playwright).
