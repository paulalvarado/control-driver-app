# control-driver-app — documentación

App de Control Driver: React + Vite + Tailwind + Motion, PWA con `vite-plugin-pwa` (`injectManifest`). Base copiada de `financial-control-app` (diseño B · Noche y sistema de animaciones). La documentación general está en [control-driver-api/docs/general](https://github.com/paulalvarado/control-driver-api/blob/main/docs/general/README.md).

## Comandos (Node/npm de la PC)

| Acción | Comando |
|--------|---------|
| Desarrollo (con la API en Docker en `:3000`) | `npm run dev` → http://localhost:5173 |
| Pruebas (desde PowerShell) | `npm test` |
| Tipos y lint | `npm run typecheck` · `npm run lint` |
| Build | `npm run build` |

## Variables del `.env`

| Variable | Uso |
|----------|-----|
| `VITE_API_URL` | Vacío en desarrollo (proxy de Vite); `https://driver-api.paulperez.dev` en producción (build arg en Dokploy) |
| `VITE_DEV_API_PROXY` | Destino del proxy `/api` en desarrollo |
| `VITE_FIREBASE_*` | Config web pública de Firebase (`control-driver-cd26`) y clave VAPID |
| `VITE_MAP_STYLE_URL` | Estilo de OpenFreeMap (oscuro) |
| `CAP_SERVER_URL` | Solo desarrollo Android: URL del Vite de la PC que carga el shell |

## Rutas

| Ruta | Pantalla |
|------|----------|
| `/login`, `/registro` | Inicio de sesión y registro con código (`/registro?codigo=ABCD-EFGH`) |
| `/cuenta` | Mi cuenta: nombre visible y cambio de contraseña |
| `/conductores` | Solo admin: conductores (activar/desactivar, contraseña temporal) e invitaciones (crear, compartir, revocar) |
| `/` | Inicio: anillos de metas, ganancia neta de hoy, efectivo, saldo inDriver, recarga rápida, mes y últimos movimientos |
| `/movimientos` | Lista con filtros |
| `/metas` | Anillos, meta del mes, días de trabajo y explicación del cálculo |
| `/mas` | Menú (las secciones de fases futuras aparecen deshabilitadas) |
| `/cuentas`, `/cuentas/:id` | Cuentas y arqueo de saldo |
| `/ajustes`, `/ajustes/categorias` | Comisión, notificaciones, avisos, respaldos (solo admin) y categorías (ámbito trabajo/personal) |
| `/jornada`, `/jornada/:clientId` | Modo trabajo (GPS, viajes) y resumen de jornada con recorrido |
| `/viajes` | Viajes del mes (corregir/eliminar) |
| `/mapa` | Mapa en vivo (SSE) |
| `/gasolina` | Vehículo, tanque, rendimiento, costo por km, repostajes |
| `/deudas…` | Deudas (portado de financial-control) |
| `/reportes` | Reportes del mes y CSV |
| `/notificaciones` | Centro de avisos |

## Modo trabajo (cómo funciona)

- `features/work/controller.ts`: enciende/apaga, viajes, convierte lecturas del GPS en puntos.
- `features/work/lib/tracker.ts`: GPS nativo (Android, segundo plano) o `watchPosition` (navegador).
- `features/work/lib/outbox.ts`: cola en IndexedDB; operaciones en orden y puntos en lotes. Idempotente por `clientId`.
- `lib/plataforma.ts`: en Android envía por HTTP nativo con el token de dispositivo.
- `features/work/components/WorkRuntime.tsx`: reanuda el GPS, sincroniza cada 15 s y al volver la red.

App Android: ver [android.md](android.md).

## Tutoriales guiados (`features/guide`)

Mismo patrón que `bsolutionsco-app`: **driver.js** con estilo B · Noche (`.cd-guia` en `styles/index.css`).

| Pieza | Qué hace |
|-------|----------|
| `tours.ts` | Contenido: un tutorial por pantalla (inicio, botón +, jornada, metas, gasolina, movimientos, cuentas y detalle, categorías, deudas y formulario, reportes, ajustes, avisos). Pasos sobre elementos con `data-tour="…"` o centrados con capturas de `public/guia/*.webp` |
| `guide.ts` | Motor: abrir un tutorial, marcar visto (teléfono + cuenta en `settings.tutorials_seen`), reiniciar |
| `components/GuideRuntime.tsx` | Abre solo el tutorial de la pantalla la primera vez (y el del botón + al abrirlo). Nunca con el modo trabajo encendido ni con una hoja abierta |
| `components/BotonGuia.tsx` | Botón «?» en el encabezado de cada pantalla con tutorial (vive en `PageHeader`) |
| `pages/GuidePage.tsx` | Centro de tutoriales (`/tutoriales`, en Más): lista, vistos y «Volver a mostrarlos todos» |

Reglas:
- Para resaltar algo nuevo: ponerle `data-tour="pantalla-elemento"` y agregar el paso con `en(…)`. `tours.test.ts` falla si un paso apunta a una marca que no existe.
- Si una pantalla cambia, subir la `version` de su tutorial: se vuelve a abrir solo una vez.
- Capturas nuevas: generarlas en viewport móvil, recortar a lo esencial y exportar a WebP de 480 px de ancho (no se precachean).

## Animaciones nuevas

- `features/goals/components/GoalRings.tsx`: tres anillos SVG que crecen con `pathLength` y un spring escalonado; el centro cambia con `AnimatePresence` (falta hoy / día libre / meta cumplida); confeti y vibración al cumplir la meta del día; insignia de racha con "pop".
- `components/motion/Confetti.tsx`: confeti ligero solo con transform y opacity.
- En el alta rápida, las categorías del trabajo van primero y llevan un punto lima ("cuenta para tu ganancia").
