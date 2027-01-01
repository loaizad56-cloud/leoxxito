# Leoxxito

App de ventas, inventario y pedidos para iPad y iPhone. Funciona sin internet.

Los productos y las ventas se guardan solo en el dispositivo donde se usa; aquí únicamente está el código.

## Instalar en el iPad o iPhone
1. Abrir https://loaizad56-cloud.github.io/leoxxito/ en Safari.
2. Compartir, Agregar a pantalla de inicio.
3. Abrir la app desde el icono.

## Para publicar cambios
Subir el número de `VERSION` en `sw.js`; así los iPads reciben la versión nueva.
Pruebas: `node --test pruebas/core.test.js`, `node pruebas/e2e.js`, `node pruebas/persistencia.js` `node pruebas/candado.js` y `node pruebas/sincro.js` (necesitan Playwright; la última también PGlite).

## Contraseña
Se crea en la app, en Ajustes. No está en este código ni en las copias: solo queda su huella en el dispositivo. Evita que alguien entre a la app, pero no cifra los datos.

## Sincronizar varios aparatos
Cada aparato guarda todo y vende sin internet. Si `js/sincro.js` tiene un servidor configurado, al haber conexión se igualan. Todo viaja cifrado de aparato a aparato: el servidor (`servidor/supabase.sql`) no puede leerlo y la llave nunca está en este código.
