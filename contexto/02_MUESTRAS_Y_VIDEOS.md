# 🎬 Handoff — Muestras y Videos Virales (TikTok / Reels / Shorts)
**Actualizado:** 18/12/2026 | **Canal:** `@estadiosvirtuales` (+17k seguidores)

## 1. Reglas Inmutables (Ver también `AGENTS.md` §4 y §5)
- **Resolución:** Vertical 9:16 Full HD (`1080x1920`). Jamás alterar coordenadas de layout ni crear maquetas experimentales.
- **Audio 100% Puro:** **PROHIBIDO el whoosh / barrido / ruido blanco.** Solo campanas armónicas, ticks de tensión, pop del pin y acordes de victoria.
- **Portada Misterio:** `1080x1920` con zona segura 3:4 y **CERO spoilers** (jamás poner nombres de estadios ni ganadores en portada).
- **Pack final exacto:** Video `.mp4`, Portada `.jpg` y `TEXTOS_PUBLICACION.txt` (4 variantes + comentarios fijados). Prohibido dejar temporales.
- **Verificar visualmente siempre** los escudos y frames antes de dar por terminado un video.

## 2. Rutas Críticas de Videos Fuente (`E:\Google earth studio\Videos Sitio\`)
- **Argentina Primera (`Argentina\A\`):**
  - Videos limpios en `Argentina\A\Videos\` y `Argentina\A\Videos\Subidos\`.
  - **River Plate (Mâs Monumental, 85.018 esp.):** USAR SIEMPRE `Argentina\A\Monumental(listo)\Nuevo\Estadio Mas Monumental_River Plate.mp4` *(NUNCA el viejo `Sin título.mp4`, y nombre limpio "Mâs Monumental" sin "actualizado/renovado")*.
  - **Estudiantes LP (UNO):** `Argentina\A\EDLPx2\Nuevo\Estadio UNO Jorge Luis Hirschi.mp4`.
  - **Boca Juniors:** `Argentina\A\Bombonera(listo)\Bombonera(listo)\bombonera.mp4`.
  - **San Lorenzo:** `Argentina\A\Videos\Subidos\casla.mp4`.
- **Argentina B Nacional:** `Argentina\B\Bloque A\`, `Argentina\B\Bloque B\` (Patronato: `Presbítero Bartolomé Grella Patronato.mp4`; Midland: `Argentina\Subidos\B metropolitana\Midland(listo)\Ferrocarril Midland.mp4`).
- **Extranjeros:** carpetas ordenadas (`Inglaterra\Bloque A\`, `España\Bloque A\`, `Brasil\`, `Italia\`, `Bundesliga\`, `Francia\`, `Holanda\`, `Primeira Liga\`, `Chile1\`, `México\`, `MLS\`, `Mundial 2026\`).
- **Escudos verificados recientes:** Club América México = `america1.webp`; U. de Chile = `udechile.webp`; Colo-Colo = `ColoColo.webp`; Atlanta = `Atlanta.webp`; Chacarita = `Chacarita.webp`.

## 3. Motores Canónicos Precargados en `redes/`
1. **Formato 1 — Trivia Individual (25.0s · «¿Qué estadio es y dónde queda?»):**
   - Motor: `redes/crear_pack_batch.js` (y base de datos `redes/trivias_database.js`)
   - Salida: `E:\Google earth studio\videos para mostrar\TRIVIAS\[PAIS]\[CATEGORIA]\[ESTADIO]\`
   - Detonante: *"hagamos videos para que estadio es y donde queda"*
2. **Formato 2 — Duelo de Capacidad (20.0s · «¿Cuál es más grande?»):**
   - Motor: `redes/render_duelo.js` (portada: `redes/generar_portada_duelo.js`)
   - Salida: `E:\Google earth studio\videos para mostrar\DUELO DE CAPACIDAD\[DUELO]\`
   - Detonante: *"vamos a hacer duelos de capacidad"*
   - Últimos producidos (18/12): *River vs Maracaná* (85.018 vs 78.838), *América vs Chivas*, *U. de Chile vs Colo-Colo* (48.665 vs 47.347), *Atlanta vs Chacarita* (14.000 vs 20.844).
3. **Formato 3 — Reto Diario Oficial (35.0s · «5 Estadios · 25.000 Puntos»):**
   - Motor: `redes/render_reto_diario.js`
   - Salida: `E:\Google earth studio\videos para mostrar\RETO DIARIO\[RETO]\`
   - Detonante: *"hagamos reto diario"*
4. **Formato 4 — Promo Viral Carta FUT (20.0s):**
   - Motor: `redes/render_promo_carta_fut.js`
   - Salida: `E:\Google earth studio\videos para mostrar\CARTAS FUT\[PACK]\`
   - Detonante: *"hagamos promos de cartas FUT"*
5. **Formato 5 — Torneos de Estadios (Presentación 35s / Cruces 20s / Resultados 18s):**
   - Copa América: `redes/render_presentacion_mundial.js`, `redes/render_mundial_estadios.js`, `redes/render_resultado_copa_america.js`
   - Eurocopa: `redes/render_presentacion_eurocopa.js`, `redes/render_eurocopa_estadios.js`
   - Copa Mundial: `redes/render_presentacion_copa_mundial.js`, `redes/render_copa_mundial_estadios.js`
   - Salida: `E:\Google earth studio\videos para mostrar\[COPA AMERICA / EUROCOPA] DE ESTADIOS\`
6. **Formatos Virales Especiales (Nuevos 2.0):**
   - **Promo 2.0:** `redes/render_promo_viral_2_0.js`
   - **Viral #1 Trampa de Ego (22s v3):** `redes/render_viral_01_trampa_ego.js` (Estadio #3 censurado con `¿?` para detonar comentarios + Cuti avatar; La Bombonera + Old Trafford + Beira-Rio).
   - **Pipeline Lote:** `redes/auto_pipeline_duelos_retos.js` y `redes/producir_lote_triple.js`.
