# AquaSolidaria 6.2

Página de monitoreo y control del prototipo AquaSolidaria. El ESP32 mide tres tinacos con ultrasónicos AJ-SR04M y controla dos bombas con módulos MOSFET. Todo pasa por Firebase Realtime Database.

## Pantallas

| Pantalla | Contenido |
|---|---|
| Inicio | Nivel de los tres tinacos, botones de las bombas, avisos y estado del ESP32 |
| Sensores | Distancia, eco crudo, ecos buenos y calibración de cada ultrasónico |
| Historial | Gráfica de un día completo (una lectura cada 10 min), bombas encendidas y CSV |
| Consumo | Agua usada por cada vivienda hoy, por hora y en los últimos 7 días (en litros si se registra la capacidad) |
| Eventos | Bombas que encendieron o apagaron, protecciones, órdenes, calibraciones y reinicios |
| Ajustes | Notificaciones, tema, intercambiar bombas, calibración y capacidad (solo administrador) y reglas de las bombas |
| Mi tinaco | Para las cuentas de vivienda: nivel de su tinaco y si se está llenando; sus propios avisos en Ajustes |

## Avisos

Al administrador: una vivienda empieza a llenarse, ya se llenó, llega al 100 % (se apagan las dos bombas), poca agua en el principal, bomba bloqueada y ESP32 sin datos. A cada vivienda: su tinaco se está llenando, ya se llenó, está bajo o llegó al 100 %. Salen dentro de la página y, si se activan, como notificación del navegador.

## Datos que usa

- `/dispositivo`, `/sensores`, `/bombas`: estado actual que manda el ESP32 cada 5 s.
- `/controlBombas/bomba1` y `/bomba2`: orden de la página, `(hora del servidor en ms) * 10 + acción` (1 = encender, 2 = apagar).
- `/historial/AAAA-MM-DD/HHMM`: una lectura cada 10 min (hora del centro de México).
- `/eventos`: registro con fecha y hora, escrito solo por el ESP32.
- `/calibracion/orden` y `/calibracion/resultado`: el administrador pide una calibración y el ESP32 la revisa antes de guardarla.
- `/viviendas/casa1` y `/casa2`: copia privada para cada vivienda.

La página solo pide; el ESP32 decide con sus protecciones. Las reglas de Firebase son la seguridad real.

## Calibración

- Vacío: distancia del sensor al fondo (0%).
- Lleno: distancia del sensor al agua en el 100%. Lo que sobra es aire que protege al sensor.
- Valores de fábrica: principal 16 cm vacío / 5 cm lleno; viviendas 13 cm vacío / 5 cm lleno.

## Notificaciones

Funcionan mientras la página esté abierta, aunque esté en segundo plano. En iPhone hay que agregar la página a la pantalla de inicio. `sw.js` solo muestra los avisos; no guarda copias de la página.

## Publicación

Sube a la raíz del repositorio: `index.html`, `app.js`, `styles.css`, `firebase-config.js`, `sw.js`, `manifest.webmanifest`, `icon.svg`, `icon-192.png`, `icon-512.png` y `README.md`. Recarga con Ctrl + F5. No publiques el firmware ni `Secretos.h`.
