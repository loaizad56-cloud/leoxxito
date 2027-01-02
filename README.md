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
Cada aparato guarda todo y vende sin internet. Al haber conexión se igualan. Todo viaja cifrado de aparato a aparato: el servidor (`servidor/supabase.sql`) no puede leerlo y la llave nunca está en este código.

## Caja
El efectivo del iPad, en `js/caja.js`: se cuenta al abrir y al cerrar, se suma lo cobrado en efectivo y se resta el cambio. En qué billetes y monedas está es un cálculo para avisar; lo exacto es lo contado. El teléfono solo la mira, salvo eliminar cajas, que es del super administrador. Prueba: `node pruebas/caja.js`.

## Cuentas
Super administrador (todo), administrador (inventario, precios, pedidos y estadísticas) y dos que solo venden. Se crean en Ajustes y están en `js/cuentas.js`. Sus números no están en este código ni en las copias. Como la contraseña, son una puerta y no un cifrado. Prueba: `node pruebas/cuentas.js`.

## Seguridad
Cada aparato unido tiene su propio pase en el servidor: al quitarlo en Ajustes, «Aparatos unidos», deja de ser atendido y borra sus datos la próxima vez que se conecta. La contraseña del super administrador es de 6 números y los intentos se cuentan por cuenta. Los datos guardados en cada aparato no van cifrados por la app: los protege el bloqueo del propio iPad o iPhone.
