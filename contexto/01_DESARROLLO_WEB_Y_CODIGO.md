# 🛠️ Handoff — Desarrollo Web y Código (Estadios Virtuales)
**Actualizado:** 18/12/2026 | **Sitio:** `www.estadiosvirtuales.com`

## 1. Rutas y Regla de Sincronización (Inmutable)
- **Desarrollo:** `c:\Users\Jonathan\Downloads\estadiosvirt-main`
- **Repo GitHub Desktop:** `C:\Users\Jonathan\Desktop\estadiosvirt`
- **Git binario:** `C:\Users\Jonathan\AppData\Local\GitHubDesktop\app-4.0.0\resources\app\git\cmd\git.exe` (si actualiza versión, usar `app-*`).
- **Regla:** Cada cambio debe copiarse al repo de Desktop y commitearse limpio. **Nunca** subir `.env*` ni `scratch/` (ya protegidos en `.gitignore`).
- **Reglas de oro:**
  1. Cambios responsive móvil estrictamente dentro de `@media (max-width: 768px)` (no romper escritorio).
  2. Audio 100% nativo en `js/audio.js` (sin librerías externas).
  3. Mantener disclaimer Fair Use + `terminos.html` + `privacy.html`.
  4. **Regla SQL / PostgreSQL crítica:** Antes de pasar triggers `BEFORE INSERT` en Supabase para tablas donde el frontend usa `.upsert()` (`ON CONFLICT DO UPDATE`), verificar/simular el caso de usuario existente (porque `BEFORE INSERT` corre antes de resolver el conflicto; ya ocurrió un recorte accidental de 50k XP corregido en `1f3952f`).

## 2. Estado Actual del Producto (Versión 2.0 en Producción)
- **Trilingüe 100% completo (ES / EN / PT):**
  - Idioma por defecto: **Español**.
  - Selector desplegable `ES / EN / PT` en cabecera móvil compacta (`360px+`).
  - Traducidos: Home, StadiumGuessr, Reto Diario, 1v1, Modo Carrera, Simulador, Catálogo, Sobres, Ordenar, Términos, Publicidad, diálogos nativos, SEO `hreflang` y las **298 trivias** con carga bajo demanda.
- **Seguridad & Anti-Cheat (Supabase):**
  - Sesiones verificadas en servidor y blindaje anti-cheat retrocompatible (`659eff8`).
  - Cerrado farmeo de XP en Orden + límite de velocidad XP en servidor (`51313ae`) + fix trigger `UPSERT` (`1f3952f`).
- **Modo Carrera (`js/carrera.js`, `css/carrera.css`, `js/planteles_reales.js`):**
  - Botones v2 de los 3 rankings (`Copas`, `Ligas`, `1 vs 1 Hist.`) + ranking mensual con cuenta regresiva en vivo y formato compacto móvil (`⏳ 10D 1H`).
  - Circuito de Copas compactado en móvil.
- **Sponsors Nativos (`js/sponsors.js`, `css/sponsors.css`):**
  - Integrado y **dormido por defecto (`activo: false`)** con 0 impacto visual.
- **Modo Híbrido Web vs App Android (`js/guessr.js`, commit `314184b`):**
  - En Web (`www.estadiosvirtuales.com`): sigue **100% con YouTube** para sumar vistas a `@EstadiosVirtuales1`.
  - Solo en App Android nativa (Capacitor o `?modo_app=1`): carga `.mp4` completos desde Cloudflare R2 (`https://pub-c4a7205a3cae48e897b58e40cc69552a.r2.dev/<vid>.mp4`) con autoplay blindado y sin `yt-title-mask`.

## 3. Módulos Principales
- `index.html`, `estilos.css`, `css/base.css`, `css/guessr.css`, `css/carrera.css`, `css/perfil.css`, `css/sponsors.css`
- `js/supabase.js`, `js/progreso.js`, `js/audio.js`, `js/catalogo.js`, `js/escudos.js`, `js/perfil.js`, `js/guessr.js`, `js/planteles_reales.js`, `js/carrera.js`, `js/orden.js`, `js/sponsors.js`, `juego.js`
- Catálogo en Supabase: tabla `estadios_catalogo` (334 filas / 291 videos únicos).
