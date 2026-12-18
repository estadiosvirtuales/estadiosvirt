# 💰 Handoff — Monetización, App Google Play y Redes
**Actualizado:** 18/12/2026 | **Web:** `www.estadiosvirtuales.com` | **TikTok:** `@estadiosvirtuales` (+17k)

## 1. Métricas Reales (Google Analytics)
- **Noviembre 2026 (mes completo):** 382 usuarios activos | +5 min interacción | 22,6% rebote.
- **Diciembre 2026 (al día 18):** **779 usuarios activos** (ya duplicó noviembre entero; proyecta **1.400–1.600** al cierre del mes).
- **Retención real por país:** Chile ~20m, Paraguay 8m, Uruguay 5m, Argentina 3m40s, España +2m. *(Hubo 1 pico aislado de 37 visitas de 5s desde EE.UU. el 2-3/12).*
- **Test TikTok Ads (14/12):** \$6 USD (\$3 + \$3 en dos videos) → saltó de 352 a 546 en 48h (**~\$0,04 USD por jugador real**). *Regla: guardar presupuesto de pauta hasta tener monetización activa en la App.*

## 2. Estrategia Acordada (Perfil del Usuario)
- **Descartado Google AdSense** (cuenta inhabilitada/cerrada; tampoco usar **AdMob** en la app por estar vinculado a AdSense).
- **Cero venta en frío (DMs a tiendas):** El usuario prefiere **monetización automática** (App Play Store con anuncios premiados + compras in-app) y **sponsors solo Inbound** (que le llegue el mail solo).
- **Sponsors nativos ya programados (dormidos):** `js/sponsors.js` + `css/sponsors.css` con `SPONSORS_CONFIG.activo = false` (0 impacto visual hasta activar).
- **Docs comerciales guardados en `comercial/` (y Escritorio):**
  - `comercial/MEDIA_KIT_Y_PITCH_SPONSORS.txt`
  - `comercial/POST_LINKEDIN_ESTADIOS_VIRTUALES.txt`
  - `comercial/HOJA_DE_RUTA_MONETIZACION.txt`
  - `comercial/PLAN_APP_GOOGLE_PLAY.txt`
- **Pendiente Inbound opcional:** Renovar el modal `PUBLICIDAD` en `index.html` (quitar mención vieja a AdSense y dejar vidriera limpia con botón de mail a `estadiosvirtuales1@gmail.com`).

## 3. App Android (Google Play) — Estado Exacto de Avance
### Reglas Inmutables:
1. **Web (`www.estadiosvirtuales.com`) sigue 100% con YouTube** para sumar reproducciones a `@EstadiosVirtuales1`.
2. **Solo la App Android nativa usa `.mp4` de Cloudflare R2** (evita rechazo en Play Store por `yt-title-mask` y políticas de YouTube).
3. **Videos mantienen el 100% de su duración original** (720p bitrate YouTube ~7 MB c/u, sin recortes).
4. **Sin AdMob:** usar **Unity Ads** o **AppLovin MAX** (Rewarded Ads voluntarios: +5 SP / 1 pista extra / sobre gratis).
5. **Cumplimiento Play Store:** ocultar botón de Cafecito solo dentro de la App; evitar sigla registrada "FUT" y escudos registrados en la ficha/ícono de Play Store.

### Checklist de Ejecución:
- [x] **Cloudflare R2 activado:** Account ID `a9e2e85ebec4998c916ba0406834ff9a`, bucket `estadios-videos`, Public Access + CORS (`Range` / `206 Partial Content`) verificados. URL pruebas: `https://pub-c4a7205a3cae48e897b58e40cc69552a.r2.dev`.
- [x] **291 / 291 videos completos subidos a R2 con 0 errores** (15/12/2026 via `scratch/subir_videos_r2.js`, credenciales locales seguras en `scratch/.env.r2`, ignorado en `.gitignore`).
- [x] **`js/guessr.js` actualizado (`314184b`):** modo híbrido listo (Web = YouTube; App nativa / `?modo_app=1` = R2 MP4 con autoplay blindado y sin `yt-title-mask`).
- [ ] **Paso siguiente #1:** Conectar dominio propio `videos.estadiosvirtuales.com` en R2 Custom Domains (para sacar límite de `r2.dev` antes de producción) y actualizar `EV_R2_VIDEO_BASE` en `js/guessr.js`.
- [ ] **Paso siguiente #2:** Crear proyecto **Capacitor Android** (mismo HTML/CSS/JS trilingüe ES/EN/PT) con `setMediaPlaybackRequiresUserGesture(false)`, ocultar `.cafecito-wrapper` en app, y Google Sign-In Android.
- [ ] **Paso siguiente #3:** Integrar **Unity Ads** o **AppLovin MAX** (Rewarded Ads) + opcional Google Play Billing (*Socio VIP / Sin anuncios*).
- [ ] **Paso siguiente #4:** Cuenta **Google Play Console** (\$25 USD pago único) + ficha localizada ES/EN/PT + prueba cerrada **12 testers × 14 días** (convocando desde TikTok 17k) → salida a producción.
