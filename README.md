# AquaSolidaria 5.0 — Edición Marea

Página web de monitoreo y control del prototipo AquaSolidaria: un ESP32 mide tres tinacos con ultrasónicos AJ-SR04M y controla dos bombas con módulos MOSFET. La página lee y escribe en Firebase Realtime Database.

## Qué hay en cada pantalla

| Pantalla | Contenido |
|---|---|
| Inicio | Estado del ESP32, nivel del principal, bombas encendidas, alertas activas, red de distribución animada con niveles reales, control rápido de bombas, avisos y calidad de conexión |
| Tinacos y sensores | Una tarjeta por ultrasónico: nivel, distancia, eco crudo, ecos buenos de 7, estado y calibración |
| Distribución | Botones Encender y Apagar de cada bomba, nivel de su vivienda y protecciones activas en el ESP32 |
| Historial | Gráfica de niveles de los tres tinacos, tabla con bombas y señal, y descarga CSV (solo de la sesión) |
| Alertas | Avisos calculados con los datos reales: ESP32 sin datos, sensores sin eco o inestables, poca agua, bombas bloqueadas, reinicios por falta de energía |
| Configuración (administrador) | Calibración y reglas que está usando el ESP32, y cómo calibrar desde el Monitor Serial |
| Mi vivienda (cuentas de vivienda) | Nivel animado del tinaco de esa vivienda, distancia, estado del sensor y última lectura |

## Datos que usa

- `/dispositivo`: estado del ESP32 (WiFi, señal, tiempo activo, versión de firmware, motivo del último reinicio).
- `/sensores`: `principal`, `casa1` y `casa2` con distancia, nivel, ecos buenos, estado del sensor y calibración.
- `/bombas`: estado real de cada bomba confirmado por el ESP32.
- `/controlBombas/bomba1` y `/bomba2`: la página solo escribe aquí una orden numérica: `(hora del servidor en ms) * 10 + acción`, con 1 = encender y 2 = apagar.
- `/viviendas/casa1` y `/casa2`: copia privada para el portal de cada vivienda.

La página solo pide; el ESP32 decide con sus protecciones y confirma. Las reglas de Firebase son la seguridad real.

## Cambios de la 5.0

- Se quitó el cambio de red WiFi a distancia y todo lo que dependía de sensores que aún no se usan (flotadores, caudalímetros, reparto 50/50 por flujo, capacidad conceptual).
- Control de bombas también en Inicio, alertas reales, diagnóstico por sensor, historial de niveles y CSV con niveles y bombas.
- Configuración muestra la calibración real que reporta el ESP32.
- La demostración simula los tres tinacos y las bombas sin escribir en Firebase.

## Publicación

Sube `index.html`, `app.js`, `styles.css`, `firebase-config.js` y `README.md` a la raíz del repositorio (rama `main`). Espera el despliegue de GitHub Pages y recarga con Ctrl + F5. No publiques el firmware ni `Secretos.h`.
