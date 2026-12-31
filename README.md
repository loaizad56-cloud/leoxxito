# Leoxxito

App de ventas, inventario y pedidos para iPad. Funciona sin internet.

Los productos y las ventas se guardan solo en el dispositivo donde se usa; aquí únicamente está el código.

## Instalar en el iPad
1. Abrir https://loaizad56-cloud.github.io/leoxxito/ en Safari.
2. Compartir, Agregar a pantalla de inicio.
3. Abrir la app desde el icono.

## Para publicar cambios
Subir el número de `VERSION` en `sw.js`; así los iPads reciben la versión nueva.
Pruebas: `node --test pruebas/core.test.js`, `node pruebas/e2e.js`, `node pruebas/persistencia.js` y `node pruebas/candado.js` (necesitan Playwright).

## Contraseña
Se crea en la app, en Ajustes. No está en este código ni en las copias: solo queda su huella en el dispositivo. Evita que alguien entre a la app, pero no cifra los datos.
