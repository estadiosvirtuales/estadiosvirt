// =============================================================================
// 🏟️ ESTADIOS VIRTUALES - MÓDULO STADIUMGUESSR, VERSUS 1V1, RANKING Y LIGAS PRIVADAS
// =============================================================================
// Contenido:
// - Variables de estado globales y de partida
// - Modal de Video (YouTube / MP4) y teardown seguro de partida
// - Modales de selección de dificultad (Individual, 1v1 Global, Sala Privada, Desafío)
// - Motor 1v1 Versus (matchmaking, WebSockets Realtime, bots autónomos, scoreboards)
// - Motor StadiumGuessr Solo (Haversine, cálculo de puntaje, mapa flotante Leaflet)
// - Reto Diario tipo Wordle (semilla pseudoaleatoria por fecha)
// - Salón de la Fama y Rankings Globales (Solo, Semanal, Histórico, Diario)
// - Mini Ligas de Amigos Privadas (tablas en tiempo real, invitaciones, presencia)
// =============================================================================

// Variables de estado y control
var guessrRondaActual = 0;
var guessrPuntosTotales = 0;
var rivalPuntosTotales = 0;
var guessrEstadioCorrecto = null;
var guessrEstadiosJugados = [];
var guessrHistorialRondas = [];
var guessrHistorialCoordenadas = [];
var guessrDificultad = 'medio';
var guessrTimerIndividualInterval = null;
var guessrTiempoRestanteIndividual = 45;
var guessrMapInstance = null;
var guessrUserMarker = null;
var guessrTargetMarker = null;
var guessrPolyline = null;
var guessrSelectedLatLng = null;
var pendingScore = null;
var pendingScoreType = null;
var destinoDificultadActual = { modo: '', extra: null };

var ligaAmigosChannel = null;
var usuariosOnlineLiga = [];
var cacheTop15Ligas = [];
var cacheTriunfosLiga = null;
var cacheOnceLiga = null;
var vistaLigaActual = 'puntaje';
var subVistaGuessrActual = 'puntaje';
var versusLigaOrigen = null;

var esModoVersus = false;
var esModoDiario = false;
var esModoDesafioAsincronico = false;
var desafioAsincronicoActivo = null;
var desafioEsRival = false;
var desafioRondasDetalle = [];
var estadiosDiariosList = [];
var versusPartidaId = null;
var versusRol = null;
var versusEstadios = [];
var versusEstadiosMeta = [];
var versusChannel = null;
var versusPartidaEnCurso = false;

var miGuessConfirmado = false;
var rivalGuessConfirmado = false;
var rivalDataRonda = null;
var miListoSiguiente = false;
var rivalListoSiguiente = false;
var versusTimerInterval = null;
var versusCountdownInterval = null;
var versusTiempoRestante = 15;
var handshakeInterval = null;
var privSalaMonitorInterval = null;
var versusConfirmLoopInterval = null;
var versusReconnectTimer = null;
var versusAbandonoGraceTimer = null;

// 🛡️ Controlador privado de sesiones verificadas en servidor (no expuesto en window)
const _sg2Sesion = (() => {
    let sesionId = null;
    let sesionPromesa = null;
    let modoActivo = null;
    let estadiosActivos = null;
    let rpcNoDisponible = false;
    let soloEstadiosLista = [];

    function esRpcFaltante(err) {
        if (!err) return false;
        const code = String(err.code || '').toUpperCase();
        const msg = String(err.message || err.details || '').toLowerCase();
        return code === 'PGRST202' || code === '42883' ||
            msg.includes('could not find the function') ||
            msg.includes('does not exist');
    }

    function reset() {
        sesionId = null;
        sesionPromesa = null;
        modoActivo = null;
        estadiosActivos = null;
        soloEstadiosLista = [];
    }

    function seleccionarEstadiosSolo(pool) {
        const vistos = new Set();
        const candidatos = (pool || []).filter(f => {
            const l = String(bscarPropiedad(f, 'Link del Video') || '').trim();
            const lat = String(bscarPropiedad(f, 'Latitud') || '').trim();
            const lng = String(bscarPropiedad(f, 'Longitud') || '').trim();
            const nom = String(bscarPropiedad(f, 'Estadio') || '').trim();
            const clave = nom.toLowerCase();
            if (!nom || !(l.includes('youtube.com') || l.includes('youtu.be')) || !lat || !lng) return false;
            if (vistos.has(clave)) return false;
            vistos.add(clave);
            return true;
        });
        const copia = [...candidatos];
        const elegidos = [];
        for (let i = 0; i < 5 && copia.length > 0; i++) {
            const idx = Math.floor(Math.random() * copia.length);
            elegidos.push(copia.splice(idx, 1)[0]);
        }
        soloEstadiosLista = elegidos;
        return elegidos;
    }

    function obtenerEstadioSolo(rondaIdx) {
        return soloEstadiosLista[rondaIdx] || null;
    }

    function iniciar(modo, nombresEstadios) {
        sesionId = null;
        sesionPromesa = null;
        modoActivo = modo || null;
        estadiosActivos = Array.isArray(nombresEstadios)
            ? nombresEstadios.map(n => String(n || '').trim()).filter(Boolean)
            : [];

        if (rpcNoDisponible || !supabaseClient || !modoActivo || estadiosActivos.length !== 5) {
            return null;
        }
        if (typeof navigator !== 'undefined' && (navigator.webdriver || window.__TIKTOK_RECORDER__)) {
            return null;
        }

        const pModo = modoActivo;
        const pEst = [...estadiosActivos];
        const prom = (async () => {
            try {
                const { data, error } = await supabaseClient.rpc('iniciar_sesion_guessr', {
                    p_modo: pModo,
                    p_estadios: pEst
                });
                if (error) {
                    if (esRpcFaltante(error)) rpcNoDisponible = true;
                    return null;
                }
                if (typeof data === 'string' && data.length >= 16) {
                    if (sesionPromesa === prom) sesionId = data;
                    return data;
                }
                return null;
            } catch (_) {
                return null;
            }
        })();
        sesionPromesa = prom;
        return prom;
    }

    async function asegurarSesionLista() {
        if (sesionId) return sesionId;
        if (rpcNoDisponible || !supabaseClient) return null;
        if (sesionPromesa) {
            try {
                const res = await Promise.race([sesionPromesa, new Promise(r => setTimeout(() => r(null), 2500))]);
                if (res) return res;
            } catch (_) {}
        }
        if (!sesionId && modoActivo && Array.isArray(estadiosActivos) && estadiosActivos.length === 5 && !rpcNoDisponible) {
            const p = iniciar(modoActivo, estadiosActivos);
            if (p) {
                try {
                    const res = await Promise.race([p, new Promise(r => setTimeout(() => r(null), 2500))]);
                    if (res) return res;
                } catch (_) {}
            }
        }
        return sesionId;
    }

    async function registrarTiro(ronda, lat, lng) {
        if (rpcNoDisponible || !supabaseClient) return null;
        const sid = await asegurarSesionLista();
        if (!sid) return null;
        for (let intento = 0; intento < 2; intento++) {
            try {
                const { data, error } = await supabaseClient.rpc('registrar_tiro_sesion', {
                    p_sesion_id: sid,
                    p_ronda: ronda,
                    p_lat: lat,
                    p_lng: lng
                });
                if (error) {
                    if (esRpcFaltante(error)) {
                        rpcNoDisponible = true;
                        return null;
                    }
                    if (intento === 0) {
                        await new Promise(r => setTimeout(r, 300));
                        continue;
                    }
                    return null;
                }
                if (data && data.ok === true) return data;
                return null;
            } catch (_) {
                if (intento === 0) {
                    await new Promise(r => setTimeout(r, 300));
                    continue;
                }
                return null;
            }
        }
        return null;
    }

    async function finalizar(nombre, email, juego, liga) {
        let sid = sesionId;
        const promPendiente = sesionPromesa;
        sesionId = null;
        sesionPromesa = null;
        modoActivo = null;
        estadiosActivos = null;

        if (!sid && promPendiente && !rpcNoDisponible) {
            try {
                sid = await Promise.race([promPendiente, new Promise(r => setTimeout(() => r(null), 2000))]);
            } catch (_) {}
        }

        if (rpcNoDisponible || !supabaseClient || !sid) {
            return { ok: false, usarFallback: true };
        }
        try {
            const { data, error } = await supabaseClient.rpc('finalizar_sesion_guessr', {
                p_sesion_id: sid,
                p_nombre: nombre,
                p_email: email || '',
                p_juego: juego,
                p_liga: liga || null
            });
            if (error) {
                if (esRpcFaltante(error)) {
                    rpcNoDisponible = true;
                    return { ok: false, usarFallback: true };
                }
                return { ok: false, error: error.message };
            }
            return data || { ok: false };
        } catch (e) {
            return { ok: false, error: e && e.message };
        }
    }

    return {
        reset,
        seleccionarEstadiosSolo,
        obtenerEstadioSolo,
        iniciar,
        registrarTiro,
        finalizar
    };
})();
var versusGuestFailsafeTimer = null;
var versusPromoHostTimer = null;
var versusHostAckRecibido = false;
var versusGuestConfirmEnviada = false;
var versusMatchIniciadoEn = 0;
var versusSoyCuentaHost = false;
var rivalForcedTimeout = false;
var resultadosRondaMostrados = false;
var esModoBot = false;
var versusTimeoutBusqueda = null;
var matchmakingInterval = null;
var botAntesTimer = null;
var botSiguienteTimer = null;
var versusRivalNombre = 'RIVAL';
const SG2_REVEAL_SEGUNDOS = 10;

var nombreLigaActivaCache = '';
var miNombreRankingLiga = '';
var timeoutRetoDirecto = null;
var timerAbandono = null;
var versusTabHiddenAt = null;
var versusTabHiddenEnRondaActiva = false;
var versusTabWarnings = 0;
var versusTabLastReturnAt = 0;
var versusBufferVotosRival = {};
var versusUltimaReconexionLobbyTs = 0;
var guessrSoloPartidaEnCurso = false;
var guessrSoloRondaConfirmada = false;
var soloTabTimer = null;
var soloTabHiddenAt = null;
var soloTabWarnings = 0;
var soloTabLastReturnAt = 0;
window.cacheAvataresUsuarios = window.cacheAvataresUsuarios || {};
var cacheAvataresUsuarios = window.cacheAvataresUsuarios;
window.cacheAvataresNivel = window.cacheAvataresNivel || {};
var cacheAvataresNivel = window.cacheAvataresNivel;


// --- Modales de video y dificultad ---

function abrirModalVideo(event,link,esJuego=false){
    if(event)event.preventDefault();
    if(!link||link==='#'||link.includes('[Pegá tu link')){
        showToast('Video de este estadio no disponible.','ph-warning-circle','danger');
        return;
    }
    
    document.body.classList.add('video-abierto');
    
    const modal=document.getElementById('video-modal'),card=document.getElementById('modal-card'),container=document.getElementById('modal-video-container');
    container.innerHTML='';
    container.style.cssText='';
    card.classList.remove('resultado-final-layout', 'resultado-final', 'sg2-pressure-active', 'sg2-round-resolved', 'sg2-endgame-wide', 'sg2-leyenda-active', 'sg2-versus-active', 'sg2-map-expanded');
    const gameUi=document.getElementById('game-ui');
    
    if(esJuego){
        card.classList.add('stadium-guessr-layout');
        gameUi.style.display='block';
    }else{
        card.classList.remove('stadium-guessr-layout');
        gameUi.style.display='none';
        container.style.height='100%';
    }
    // Mostrar el modal y resolver layout 16:9 ANTES de montar el iframe para evitar que YouTube mida 0x0 y se clave arriba a la izquierda
    modal.style.display='flex';
    void card.offsetWidth;
    
    // 📱 DETECCIÓN DE APP NATIVA ANDROID (CAPACITOR) -> SOLO en la App usa MP4 propios de Cloudflare R2
    // En la web (www.estadiosvirtuales.com) sigue 100% con YouTube para sumar reproducciones al canal.
    const esAppNativa = (typeof window !== 'undefined') && (
        (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) ||
        (window.location && window.location.search && window.location.search.includes('modo_app=1'))
    );
    const R2_VIDEO_BASE = window.EV_R2_VIDEO_BASE || 'https://pub-c4a7205a3cae48e897b58e40cc69552a.r2.dev';

    let url=link;
    const mascaraHTML = (esJuego && !esAppNativa) ? `<div class="yt-title-mask"><div class="yt-badge-pill"><img src="mundo.webp" alt="Logo" class="yt-mask-icon"><span>STADIUMGUESSR</span></div></div>` : '';

    if(link.includes('youtube.com')||link.includes('youtu.be')){
        let vid='';
        
        // 👇 Escáner blindado que encuentra el ID del video sin importar cómo se haya pegado
        const match = link.match(/(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|v\/)|youtu\.be\/)([\w\-]{11})/i);
        if (match && match[1]) {
            vid = match[1];
        }

        if (esAppNativa && vid) {
            const mp4Url = `${R2_VIDEO_BASE}/${vid}.mp4`;
            const attr = esJuego
                ? 'autoplay loop muted playsinline webkit-playsinline preload="auto"'
                : 'controls autoplay loop muted playsinline webkit-playsinline preload="auto"';
            container.innerHTML = `<video id="ev-app-mp4-video" ${attr} style="width:100%;height:100%;object-fit:cover;background:#000;"><source src="${mp4Url}" type="video/mp4"></video>`;
            const vEl = container.querySelector('#ev-app-mp4-video');
            if (vEl) {
                vEl.muted = true;
                vEl.defaultMuted = true;
                vEl.playsInline = true;
                const intentarPlay = () => { try { const p = vEl.play(); if (p && typeof p.catch === 'function') p.catch(() => {}); } catch (e) {} };
                vEl.addEventListener('loadeddata', intentarPlay, { once: true });
                vEl.addEventListener('canplay', intentarPlay, { once: true });
                intentarPlay();
            }
        } else {
            // 🚀 PARÁMETROS BLINDADOS PARA MÓVIL (Sin congelamientos a los 3 segundos)
            const params = "autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1&origin=https://www.estadiosvirtuales.com";
            const qp = esJuego ? `?${params}&mute=1&controls=0` : `?${params}`;
            
            if(vid) {
                url=`https://www.youtube.com/embed/${vid}${qp}`;
            }
            
            // ⚡ SIN MARGEN NEGATIVO: El iframe se mantiene 100% visible para evitar el bloqueo del decodificador de Chrome Móvil
            const est="position:absolute;inset:0;width:100%;height:100%;border:none;display:block;";
            container.innerHTML=`${mascaraHTML}<iframe src="${url}" style="${est}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
        }
        
    }else if(link.toLowerCase().endsWith('.mp4')||link.includes('.mp4?')){
        // Video MP4 nativo con playsinline para iOS
        const attr=esJuego?"autoplay loop muted playsinline webkit-playsinline preload=\"auto\"":"controls autoplay playsinline webkit-playsinline";
        container.innerHTML=`${mascaraHTML}<video ${attr} style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center;background:#000;display:block;"><source src="${link}" type="video/mp4"></video>`;
        const vEl = container.querySelector('video');
        if (vEl && esJuego) {
            vEl.muted = true;
            try { const p = vEl.play(); if (p && typeof p.catch === 'function') p.catch(() => {}); } catch (e) {}
        }
    }else{
        container.innerHTML=`${mascaraHTML}<iframe src="${url}" style="position:absolute;inset:0;width:100%;height:100%;border:none;display:block;" allow="autoplay; encrypted-media"></iframe>`;
    }

    modal.style.display='flex';
}

function cerrarModalVideo(){
    document.body.classList.remove('video-abierto');
    _sg2Sesion.reset();
    
    // 👇 LIMPIEZA DE TIMERS DE AUTO-AVANCE Y CUENTAS REGRESIVAS 👇
    if (window.guessrSoloAdvanceTimeout) clearTimeout(window.guessrSoloAdvanceTimeout);
    if (window.guessrSoloCountdownInterval) clearInterval(window.guessrSoloCountdownInterval);
    window.guessrSoloAdvanceTimeout = null;
    window.guessrSoloCountdownInterval = null;

    // 👇 OCULTAMOS LA BOTONERA DE REACCIONES AL CERRAR LA CANCHA 👇
    if (document.getElementById('taunts-container')) {
        document.getElementById('taunts-container').style.display = 'none';
    }
    // 🛡️ ESCUDO DE ABANDONO MANUAL: Si cerrás la ventana con la cruz en medio de un Versus, liquidamos la sesión
    if (esModoVersus && (versusChannel || versusPartidaId)) {
        try {
            if (versusChannel) {
                versusChannel.send({ type: 'broadcast', event: 'rival_abandono', payload: {} });
                if (supabaseClient) supabaseClient.removeChannel(versusChannel);
                versusChannel = null;
            }
        } catch(err) {
            console.error("Error al remover canal en cierre manual:", err);
        }

        if (typeof limpiarTimersSalaPrivadaYVersus === 'function') limpiarTimersSalaPrivadaYVersus();
        if (typeof resetearEscudoAntiPestanaVersus === 'function') resetearEscudoAntiPestanaVersus();
        if (versusTimerInterval) clearInterval(versusTimerInterval);
        if (botAntesTimer) clearTimeout(botAntesTimer);
        if (botSiguienteTimer) clearTimeout(botSiguienteTimer);
        versusTimerInterval = botAntesTimer = botSiguienteTimer = null;

        esModoVersus = false;
        esModoBot = false;
        esModoDesafioAsincronico = false;
        desafioEsRival = false;
        versusPartidaEnCurso = false;
        versusEstadiosMeta = [];
        versusBufferVotosRival = {};
    }

    // Código clásico de limpieza visual (Limpieza incondicional de flags de todos los modos para evitar fugas entre partidas)
    if (typeof resetearEscudoAntiPestanaVersus === 'function') resetearEscudoAntiPestanaVersus();
    esModoDiario = false;
    esModoDesafioAsincronico = false;
    desafioEsRival = false;
    versusEstadiosMeta = [];
    versusBufferVotosRival = {};
    guessrSoloPartidaEnCurso = false;
    guessrSoloRondaConfirmada = false;
    if (typeof resetearEscudoAntiPestanaSolo === 'function') resetearEscudoAntiPestanaSolo(false);
    if (guessrTimerIndividualInterval) clearInterval(guessrTimerIndividualInterval);
    if (versusCountdownInterval) { clearInterval(versusCountdownInterval); versusCountdownInterval = null; }
    if (botAntesTimer) { clearTimeout(botAntesTimer); botAntesTimer = null; }
    if (botSiguienteTimer) { clearTimeout(botSiguienteTimer); botSiguienteTimer = null; }
    if (window.guessrSoloAdvanceTimeout) { clearTimeout(window.guessrSoloAdvanceTimeout); window.guessrSoloAdvanceTimeout = null; }
    if (window.guessrSoloCountdownInterval) { clearInterval(window.guessrSoloCountdownInterval); window.guessrSoloCountdownInterval = null; }
    window._sg2SoloAdvancing = false;
    if (esModoBot) { esModoBot = false; esModoVersus = false; versusPartidaEnCurso = false; }
    document.querySelectorAll('.stamp-badge, #versus-next-round-banner, .taunt-arcade-burst, .sg2-emote-toast').forEach(el => { try { el.remove(); } catch(e) {} });
    if (typeof ocultarRevealRondaV2 === 'function') ocultarRevealRondaV2();
    const modalCardEl = document.getElementById('modal-card');
    if (modalCardEl) modalCardEl.classList.remove('sg2-pressure-active', 'sg2-round-resolved', 'sg2-endgame-wide', 'sg2-leyenda-active', 'sg2-versus-active', 'sg2-map-expanded');
    if (window._sg2EndgameMap) { try { window._sg2EndgameMap.remove(); } catch(e) {} window._sg2EndgameMap = null; }
    if (Array.isArray(window._sg2ExtraMapLayers)) { window._sg2ExtraMapLayers.forEach(l => { try { if (l && l.remove) l.remove(); } catch(e) {} }); window._sg2ExtraMapLayers = []; }
    const sb = document.getElementById('versus-live-scoreboard');
    if (sb) sb.style.display = 'none';
    const versusHud = document.getElementById('versus-center-hud');
    if (versusHud) versusHud.style.setProperty('display', 'none', 'important');
    const soloDock = document.getElementById('guessr-solo-dock');
    if (soloDock) soloDock.style.setProperty('display', 'none', 'important');
    const soloTimerClose = document.getElementById('hud-timer-badge');
    if (soloTimerClose) soloTimerClose.style.setProperty('display', 'none', 'important');
    const gt = document.getElementById('game-title');
    if (gt) gt.style.display = 'none';
    const taunts = document.getElementById('taunts-container');
    if (taunts) taunts.style.display = 'none';
    const hud = document.querySelector('.guessr-top-hud');
    if (hud) hud.classList.remove('hud-versus-active');
    const gameUi = document.getElementById('game-ui');
    if (gameUi) gameUi.classList.remove('versus-active', 'sg2-map-expanded');
    document.getElementById('video-modal').style.display='none';document.getElementById('modal-video-container').innerHTML='';document.getElementById('game-ui').style.display='none';document.getElementById('modal-card').classList.remove('stadium-guessr-layout');document.getElementById('modal-card').classList.remove('resultado-final');
    try{if(guessrMapInstance){guessrMapInstance.remove();guessrMapInstance=null;}}catch(e){guessrMapInstance=null;}
    try{if(guessrUserMarker)guessrUserMarker.remove();}catch(e){}try{if(guessrTargetMarker)guessrTargetMarker.remove();}catch(e){}try{if(guessrPolyline)guessrPolyline.remove();}catch(e){}
    guessrUserMarker=guessrTargetMarker=guessrPolyline=null;guessrSelectedLatLng=null;
    guessrRondaActual = 0;
    verificarSobreBienvenidaPostPartida();
}

function abrirRankingDesdeGuessr(modoEspecifico = 'solo', subDificultad = null) {
    window._evRankingOrigenGuessr = true;
    window._evAbriendoRankingDesdeGuessr = true;
    cerrarModalGuessr();
    abrirModalRanking(modoEspecifico, subDificultad);
}
window.abrirRankingDesdeGuessr = abrirRankingDesdeGuessr;

function cerrarModalRanking(){
    document.getElementById('ranking-modal').style.display='none';
    if (window._evRankingOrigenGuessr) {
        window._evRankingOrigenGuessr = false;
        abrirModalGuessr();
        return;
    }
    verificarSobreBienvenidaPostPartida();
}

// (destinoDificultadActual declarado arriba)

function abrirModalGuessr() {
    destinoDificultadActual = { modo: '', extra: null };
    volverAModosGuessr();
    document.getElementById('guessr-modal').style.display = 'flex';
    if (typeof actualizarHubGuessrV2 === 'function') actualizarHubGuessrV2();
}

function cerrarModalGuessr() {
    document.getElementById('guessr-modal').style.display = 'none';
    if (window._sg2HubClockInterval) {
        clearInterval(window._sg2HubClockInterval);
        window._sg2HubClockInterval = null;
    }
}

window.mostrarPasoTipoSala = function() {
    destinoDificultadActual = { modo: '', extra: null };
    const vModos = document.getElementById('guessr-view-modos');
    const vTipoSala = document.getElementById('guessr-view-tipo-sala');
    const vDiff = document.getElementById('guessr-view-dificultad');
    const title = document.getElementById('guessr-modal-title');
    const sub = document.getElementById('guessr-modal-sub');
    const hubBox = document.querySelector('#guessr-modal .sg2-hub-modal-content');

    if (hubBox) hubBox.classList.add('sg2-modal-compact');
    if (vModos) vModos.style.display = 'none';
    if (vDiff) vDiff.style.display = 'none';
    if (vTipoSala) vTipoSala.style.display = 'flex';

    if (title) title.innerHTML = 'Duelo con Amigos';
    if (sub) sub.textContent = 'Elegí cómo querés desafiar a tu rival:';

    document.getElementById('guessr-modal').style.display = 'flex';
};

window.mostrarPasoDificultad = function(modo, extra = null, desdeTipoSala = false) {
    destinoDificultadActual = { modo: modo, extra: extra, desdeTipoSala: Boolean(desdeTipoSala) };
    
    const vModos = document.getElementById('guessr-view-modos');
    const vTipoSala = document.getElementById('guessr-view-tipo-sala');
    const vDiff = document.getElementById('guessr-view-dificultad');
    const title = document.getElementById('guessr-modal-title');
    const sub = document.getElementById('guessr-modal-sub');
    const hubBox = document.querySelector('#guessr-modal .sg2-hub-modal-content');

    if (hubBox) hubBox.classList.add('sg2-modal-compact');
    if (vModos) vModos.style.display = 'none';
    if (vTipoSala) vTipoSala.style.display = 'none';
    if (vDiff) vDiff.style.display = 'flex';

    if (title) title.textContent = 'Elegí la Dificultad';
    if (sub) {
        if (modo === 'solo') sub.textContent = 'Modo Individual · 5 Rondas';
        else if (modo === 'versus_global') sub.textContent = '1 vs 1 Global · Emparejamiento por nivel';
        else if (modo === 'sala_privada') sub.textContent = '1 vs 1 En Vivo · Mano a Mano simultáneo';
        else if (modo === 'desafio_asincronico') sub.textContent = 'Desafío 24 Horas · Jugá tus 5 canchas y compartí el link';
        else if (modo === 'reto_amigo') sub.textContent = `Desafío contra ${extra || 'tu amigo'}`;
    }

    document.getElementById('guessr-modal').style.display = 'flex';
};

window.volverAModosGuessr = function() {
    const vModos = document.getElementById('guessr-view-modos');
    const vTipoSala = document.getElementById('guessr-view-tipo-sala');
    const vDiff = document.getElementById('guessr-view-dificultad');
    const title = document.getElementById('guessr-modal-title');
    const sub = document.getElementById('guessr-modal-sub');
    const hubBox = document.querySelector('#guessr-modal .sg2-hub-modal-content');

    if (destinoDificultadActual.modo === 'reto_amigo') {
        if (hubBox) hubBox.classList.remove('sg2-modal-compact');
        cerrarModalGuessr();
        abrirModalLigaAmigosPrivada();
        destinoDificultadActual = { modo: '', extra: null };
        return;
    }

    // Si vino desde el paso intermedio de elegir tipo de sala, vuelve allí; si vino directo del Hub, vuelve al Hub
    if (destinoDificultadActual.desdeTipoSala && (destinoDificultadActual.modo === 'sala_privada' || destinoDificultadActual.modo === 'desafio_asincronico')) {
        destinoDificultadActual = { modo: '', extra: null };
        mostrarPasoTipoSala();
        return;
    }

    if (hubBox) hubBox.classList.remove('sg2-modal-compact');
    if (vModos) vModos.style.display = '';
    if (vTipoSala) vTipoSala.style.display = 'none';
    if (vDiff) vDiff.style.display = 'none';
    if (title) title.innerHTML = 'STADIUM<span>GUESSR</span>';
    if (sub) sub.textContent = 'Sobrevuelos aéreos · Estadios del mundo';
    destinoDificultadActual = { modo: '', extra: null };
};

window.confirmarDificultadYEliminarModal = function(diff) {
    guessrDificultad = diff;
    const modo = destinoDificultadActual.modo;
    const extra = destinoDificultadActual.extra;
    destinoDificultadActual = { modo: '', extra: null };
    
    cerrarModalGuessr();
    
    if (modo === 'solo') {
        iniciarTrivia(diff);
    } else if (modo === 'versus_global') {
        buscarPartidaVersus();
    } else if (modo === 'sala_privada') {
        crearSalaPrivada();
    } else if (modo === 'desafio_asincronico') {
        iniciarDesafioAsincronico(diff);
    } else if (modo === 'reto_amigo') {
        ejecutarDesafioAmigoDirecto(extra, diff);
    }
};

// --- Motor Guessr, Versus 1v1 y Salón de la Fama ---

function _normalizarAvatarRanking(raw) {
    if (typeof normalizarAvatarId === 'function') return normalizarAvatarId(raw);
    let av = String(raw || '').trim().replace(/\.png$/i, '.webp');
    if (!av || av === 'short' || av === 'short.webp' || av === 'ponytail' || av === 'ponytail.webp') return '1.webp';
    if (!av.includes('.')) av += '.webp';
    if (typeof AVATARES_LISTA !== 'undefined' && Array.isArray(AVATARES_LISTA) && AVATARES_LISTA.length > 0) {
        const hit = AVATARES_LISTA.find(a => a.id.toLowerCase() === av.toLowerCase());
        return hit ? hit.id : '1.webp';
    }
    return av;
}

async function precargarAvataresComunidad() {
    if (!supabaseClient) return;
    try {
        const { data, error } = await supabaseClient
            .from('perfiles')
            .select('experiencia, updated_at, nick:datos_juego->preferencias->>custom_nick, av:datos_juego->preferencias->>avatar_hair')
            .order('experiencia', { ascending: false })
            .order('updated_at', { ascending: false })
            .limit(1000);
        if (!error && Array.isArray(data)) {
            const cache = window.cacheAvataresUsuarios || cacheAvataresUsuarios;
            const cacheNiv = window.cacheAvataresNivel || cacheAvataresNivel;
            const vistos = new Set();
            data.forEach(p => {
                const nick = (p.nick || '').trim();
                if (!nick) return;
                const k = nick.toLowerCase();
                if (vistos.has(k)) return; // Mayor XP / más reciente gana siempre
                vistos.add(k);
                cache[k] = _normalizarAvatarRanking(p.av);
                cacheNiv[k] = (typeof calcularNivelIdx === 'function') ? calcularNivelIdx(p.experiencia || 0) : 0;
            });
        }
    } catch(e) {}
}

async function cargarAvataresParaNombres(nombres) {
    if (!supabaseClient || !Array.isArray(nombres) || nombres.length === 0) return;
    const cache = window.cacheAvataresUsuarios || cacheAvataresUsuarios;
    const unicosMap = new Map();
    nombres.forEach(raw => {
        const n = String(raw || '').trim();
        const k = n.toLowerCase();
        if (!k || k === 'anónimo' || k === 'anonimo' || k === 'vos' || k === 'invitado') return;
        if (!unicosMap.has(k)) unicosMap.set(k, n);
    });
    if (unicosMap.size === 0) return;

    const listaSegura = [];
    const listaEspecial = [];
    unicosMap.forEach(n => {
        if (/[,"()\\]/.test(n)) listaEspecial.push(n);
        else listaSegura.push(n);
    });

    const procesarFilas = (filas, wantedSet) => {
        const resueltos = {};
        const niveles = {};
        (filas || []).forEach(p => {
            const k = (p.nick || '').trim().toLowerCase();
            if (!k || !wantedSet.has(k) || resueltos[k]) return;
            resueltos[k] = _normalizarAvatarRanking(p.av);
            niveles[k] = (typeof calcularNivelIdx === 'function') ? calcularNivelIdx(p.experiencia || 0) : 0;
        });
        const cacheNiv = window.cacheAvataresNivel || cacheAvataresNivel;
        Object.keys(resueltos).forEach(k => {
            cache[k] = resueltos[k];
            if (cacheNiv) cacheNiv[k] = niveles[k];
        });
    };

    try {
        const CHUNK = 15;
        const promesas = [];
        for (let i = 0; i < listaSegura.length; i += CHUNK) {
            const batch = listaSegura.slice(i, i + CHUNK);
            const wantedSet = new Set(batch.map(n => n.toLowerCase()));
            const orExpr = batch.map(n => `datos_juego->preferencias->>custom_nick.ilike."${n}"`).join(',');
            promesas.push(
                supabaseClient
                    .from('perfiles')
                    .select('experiencia, updated_at, nick:datos_juego->preferencias->>custom_nick, av:datos_juego->preferencias->>avatar_hair')
                    .or(orExpr)
                    .order('experiencia', { ascending: false })
                    .order('updated_at', { ascending: false })
                    .limit(200)
                    .then(({ data, error }) => {
                        if (!error && Array.isArray(data)) procesarFilas(data, wantedSet);
                    })
                    .catch(() => {})
            );
        }
        listaEspecial.forEach(n => {
            const wantedSet = new Set([n.toLowerCase()]);
            promesas.push(
                supabaseClient
                    .from('perfiles')
                    .select('experiencia, updated_at, nick:datos_juego->preferencias->>custom_nick, av:datos_juego->preferencias->>avatar_hair')
                    .filter('datos_juego->preferencias->>custom_nick', 'ilike', n)
                    .order('experiencia', { ascending: false })
                    .order('updated_at', { ascending: false })
                    .limit(10)
                    .then(({ data, error }) => {
                        if (!error && Array.isArray(data)) procesarFilas(data, wantedSet);
                    })
                    .catch(() => {})
            );
        });
        await Promise.all(promesas);
    } catch (e) {}
}

window.filtrarJugadoresRanking = function(term) {
    const q = (term || '').toLowerCase().trim();
    const filas = document.querySelectorAll('.ranking-right-panel .liga-table-card .liga-row-item:not(.sticky-user-row)');
    filas.forEach(f => {
        const nombreEl = f.querySelector('.inspect-clickable-user');
        const nombre = nombreEl ? nombreEl.textContent.toLowerCase() : '';
        f.style.display = (!q || nombre.includes(q)) ? 'flex' : 'none';
    });
};

// (Variables de estado versus y ligas declaradas arriba)     // Si el rival no entra a la sala a tiempo, avisamos y cancelamos
// ========================================================
// IDENTIFICADOR ÚNICO DE RED (ANTI-COLISIÓN DE INVITADOS)
// ========================================================
function obtenerIdRedVersus() {
    // ID único por pestaña/dispositivo para que dos equipos con la misma cuenta o sesiones distintas jamás colisionen en Realtime/Presence
    let peerId = '';
    try { peerId = sessionStorage.getItem('ev_versus_peer_id') || ''; } catch (_) {}
    if (!peerId) {
        peerId = 'peer_' + Math.random().toString(36).substring(2, 10) + '_' + Date.now().toString(36);
        try { sessionStorage.setItem('ev_versus_peer_id', peerId); } catch (_) {}
    }
    return peerId;
}

function limpiarTimersSalaPrivadaYVersus() {
    if (handshakeInterval) { clearInterval(handshakeInterval); handshakeInterval = null; }
    if (privSalaMonitorInterval) { clearInterval(privSalaMonitorInterval); privSalaMonitorInterval = null; }
    if (versusConfirmLoopInterval) { clearInterval(versusConfirmLoopInterval); versusConfirmLoopInterval = null; }
    if (versusReconnectTimer) { clearTimeout(versusReconnectTimer); versusReconnectTimer = null; }
    if (versusAbandonoGraceTimer) { clearTimeout(versusAbandonoGraceTimer); versusAbandonoGraceTimer = null; }
    if (versusGuestFailsafeTimer) { clearTimeout(versusGuestFailsafeTimer); versusGuestFailsafeTimer = null; }
    if (versusPromoHostTimer) { clearTimeout(versusPromoHostTimer); versusPromoHostTimer = null; }
    if (versusTimeoutBusqueda) { clearTimeout(versusTimeoutBusqueda); versusTimeoutBusqueda = null; }
    if (timeoutRetoDirecto) { clearTimeout(timeoutRetoDirecto); timeoutRetoDirecto = null; }
}

// ⏳ CREA EL CONTADOR VISUAL FLOTANTE DE TIEMPO EN COLA
function abrirLobbyEspera() {
    cerrarLobbyEspera(); 
    let tiempoSegundos = 0;
    
    const lobby = document.createElement('div');
    lobby.id = 'matchmaking-lobby';
    lobby.style.cssText = `
        position: fixed; 
        top: 24px; 
        left: 0; 
        right: 0; 
        margin: 0 auto;
        width: max-content;
        max-width: 90%;
        background: var(--glass-bg); 
        border: 2px solid var(--border-strong);
        padding: 14px 28px; 
        border-radius: 16px; 
        z-index: 99999;
        display: flex; 
        align-items: center; 
        justify-content: center;
        gap: 14px; 
        font-weight: 800;
        color: var(--text-main); 
        box-shadow: var(--shadow-strong);
        backdrop-filter: blur(12px); 
        -webkit-backdrop-filter: blur(12px);
        font-size: 0.95rem; 
        letter-spacing: -0.2px;
        animation: fadeSlideUp 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) both;
    `;
    
    const nomDiff = guessrDificultad === 'facil' ? 'Promesa' : guessrDificultad === 'dificil' ? 'Leyenda' : 'Crack';

    lobby.innerHTML = `
        <i class="ph-bold ph-circle-notch animate-spin" style="color:var(--accent-color); font-size:1.2rem;"></i>
        <span>Buscando rival (${nomDiff})... <b style="color:var(--accent-color); margin-left: 4px;">0:00</b></span>
        <i class="ph-bold ph-x" style="cursor:pointer; margin-left: 12px; color:var(--text-muted); font-size:1.1rem; transition:color 0.2s;" 
           onmouseover="this.style.color='var(--danger-color)'" 
           onmouseout="this.style.color='var(--text-muted)'" 
           onclick="cancelarBusquedaVersus()"></i>
    `;
    document.body.appendChild(lobby);

    matchmakingInterval = setInterval(() => {
        tiempoSegundos++;
        const mins = Math.floor(tiempoSegundos / 60);
        const secs = tiempoSegundos % 60;
        const tiempoFormateado = `${mins}:${secs.toString().padStart(2, '0')}`;
        
        const textoLobby = lobby.querySelector('span');
        if (textoLobby) {
            textoLobby.innerHTML = `Buscando rival (${nomDiff})... <b style="color:var(--accent-color); margin-left: 4px;">${tiempoFormateado}</b>`;
        }
    }, 1000);
}

// 🛑 CANCELA EL MATCHMAKING Y DESCONECTA LOS CANALES DE SUPABASE
async function cancelarBusquedaVersus(silencioso = false) {
    cerrarLobbyEspera();
    limpiarTimersSalaPrivadaYVersus();

    const salaIdCancelada = versusPartidaId;
    const eraEnCurso = versusPartidaEnCurso;
    const eraHost = versusRol === 'jugador_1';

    if (versusChannel) {
        const canalViejo = versusChannel;
        versusChannel = null;
        try {
            if (supabaseClient) supabaseClient.removeChannel(canalViejo);
            else canalViejo.unsubscribe();
        } catch (e) {}
    }

    if (salaIdCancelada && !eraEnCurso && supabaseClient) {
        if (!silencioso && String(salaIdCancelada).startsWith('PRIV_') && eraHost) {
            const miPeerCancel = obtenerIdRedVersus();
            try {
                await guardarEstadoSalaPrivada(salaIdCancelada, (prev) => {
                    // Si otra pestaña del mismo creador ya tomó el mando, no cancelar la sala nueva
                    if (prev && prev.host_id && prev.host_id !== miPeerCancel) return prev;
                    return {
                        ...(prev || {}),
                        id: salaIdCancelada,
                        estado: 'cancelada',
                        cancelada_en: new Date().toISOString()
                    };
                });
            } catch (e) {}
        } else if (!String(salaIdCancelada).startsWith('PRIV_')) {
            try {
                await supabaseClient.from('partidas').update({ estado: 'cancelada' }).eq('id', salaIdCancelada);
            } catch (e) { console.warn("No se pudo limpiar la sala en la nube."); }
        }
    }

    esModoVersus = false;
    versusPartidaEnCurso = false;
    versusHostAckRecibido = false;
    versusGuestConfirmEnviada = false;
    versusPartidaId = null;
    versusLigaOrigen = null;

    if (!silencioso) {
        showToast("Búsqueda cancelada con éxito 🛑", "ph-x-circle", "info");
    }
}

// ⏳ DESTRUYE EL CONTADOR VISUAL FLOTANTE
function cerrarLobbyEspera() {
    if (matchmakingInterval) {
        clearInterval(matchmakingInterval);
        matchmakingInterval = null;
    }
    const lobby = document.getElementById('matchmaking-lobby');
    if (lobby) lobby.remove();
}

function obtener5EstadiosVersus() {
    const pool = catalogoGlobal.length > 0 ? catalogoGlobal : estadiosCargados;
    const disponibles = pool.filter(f => {
        const l = bscarPropiedad(f, 'Link del Video').toString().trim();
        return (l.includes('youtube.com') || l.includes('youtu.be')) &&
               bscarPropiedad(f, 'Latitud').toString().trim() !== '' &&
               bscarPropiedad(f, 'Longitud').toString().trim() !== '';
    });

    let resultado = [];
    let copia = [...disponibles];
    const cantidadAExtraer = Math.min(5, copia.length);

    for (let i = 0; i < cantidadAExtraer; i++) {
        const idxAleatorio = Math.floor(Math.random() * copia.length);
        resultado.push(copia.splice(idxAleatorio, 1)[0]);
    }

    return resultado;
}

// 🤖 BOT DE RESPALDO SI NO HAY RIVALES HUMANOS
function activarBotDeRescate() {
    esModoBot = true;
    versusPartidaEnCurso = true;
    if (versusChannel) {
        const canalViejo = versusChannel;
        versusChannel = null;
        try { if (supabaseClient) supabaseClient.removeChannel(canalViejo); } catch (_) {}
    }
    if (versusPartidaId && !String(versusPartidaId).startsWith('PRIV_') && supabaseClient) {
        try { supabaseClient.from('partidas').update({ estado: 'cancelada' }).eq('id', versusPartidaId).then(); } catch (_) {}
        versusPartidaId = null;
    }
    const apodosRivales = [
        // Los clásicos con números/años
        "Nico_88", "Juani8794", "Gonza_23", "Matias14", "Rulo_94", "Tomi_99", "Agus2001", "Fede_89",
        "Lucas_93", "Tincho98", "Facu_2003", "Emi_95", "Jony_90", "Seba_87", "Ale_00", "Gaston_91",
        "Leo_1994", "Maxi_22", "Tucu_99", "Chino_12", "Lucho_88", "Manu_2005", "Bauti_04", "Fran_97",
        
        // Apodos y "Termos" futboleros
        "ElDiego_DT", "Pulga10", "Panhito", "Toto_Cancha", "Gordo12", "Gambeta_10", "PaloYAfuera",
        "Rustico_2", "TikiTaka", "El_DT_Online", "Capitan_10", "ElPibeDeBarrio", "Var_Oficial",
        "EnfermoDelGol", "Corta_Pasto", "Juega_Bonito", "PelotaAlPiso", "Centro_Y_Adentro", "Magico_10",
        
        // Mezcla con Gamer/FUT
        "Faca_Gamer", "PibeFUT", "Láser", "Nari", "Pro_Gamer_FUT", "Fifa_King", "Leyenda_FUT",
        "Gamer_Albiceleste", "Tryhard_Fut", "Crack_Virtual", "Joystick_10", "PibePlay", "Duka_88", "Cholo", "Peluca", "Zurdo",
        "Ñeri", "Huguito", "Alejandrogado", "Boxer", "Cobra", "tete", "Delfi", "mari75", 
        
        // Referencias a jugadores/ídolos
        "Dibu_Fan", "ElBicho_CR", "Messi_Goat", "Enzo_F", "Julian_21", "Araña_9", "Motorcito_7",
        "Paredes_Leyenda", "Licha_15", "Pipa_Gol", "Fideo_11", "Toro_22", "Cuti",
        
        // Folklore y Clubes (Versión disimulada)
        "Santi_Casla", "Juani_Albiceleste", "Bostero_22", "Millo91", "ReyDeCopas_7", "Rojo_Diablo",
        "Boedo_Cuervo", "Fortinero", "Canalla_89", "Leproso_G", "Pincharrata_11", "Lobo_Platense",
        "Gaston_Carp", "Seba_Xeneize", "ChinoCBA", "Cordobes2", "Mendu_14", "Quemero_10", "Funebrero_C"
    ];
    versusRivalNombre = apodosRivales[Math.floor(Math.random() * apodosRivales.length)];
    cerrarLobbyEspera();
    showToast(`¡Rival encontrado: ${versusRivalNombre}! 🚀`, "ph-lightning", "success");
    arrancarPartidoVersus();
}

// 🧭 Genera una coordenada realista del bot SIEMPRE en tierra firme (anclada en estadios reales del catálogo)
function generarCoordenadaBotEnTierra(tLat, tLng, dificultad) {
    const pool = (typeof catalogoGlobal !== 'undefined' && catalogoGlobal.length > 0)
        ? catalogoGlobal
        : (typeof estadiosCargados !== 'undefined' ? estadiosCargados : []);

    const vecinos = [];
    for (let i = 0; i < pool.length; i++) {
        const s = pool[i];
        const sLat = parseFloat(String(bscarPropiedad(s, 'Latitud') || '').trim().replace(',', '.'));
        const sLng = parseFloat(String(bscarPropiedad(s, 'Longitud') || '').trim().replace(',', '.'));
        if (isNaN(sLat) || isNaN(sLng)) continue;
        const d = calcularDistanciaHaversine(tLat, tLng, sLat, sLng);
        if (d > 0.25) vecinos.push({ sLat, sLng, d });
    }
    vecinos.sort((a, b) => a.d - b.d);

    // Distribución calibrada por dificultad (0% pines en el agua):
    // - Promesa (fácil): ~92% eficacia (~23.000 / 25.000)
    // - Crack (medio):   ~80% eficacia (~20.000 / 25.000)
    // - Leyenda (difícil): ~71% eficacia (~17.800 / 25.000)
    const r = Math.random();
    let banda = null; // null = acierto exacto/barrio sobre la cancha objetivo
    if (dificultad === 'facil') {
        if (r < 0.45) banda = null;
        else if (r < 0.85) banda = [1, 180];
        else banda = [180, 550];
    } else if (dificultad === 'dificil') {
        if (r < 0.20) banda = null;
        else if (r < 0.60) banda = [10, 400];
        else if (r < 0.90) banda = [400, 1100];
        else banda = [1100, 2400];
    } else {
        if (r < 0.25) banda = null;
        else if (r < 0.70) banda = [5, 320];
        else if (r < 0.95) banda = [320, 950];
        else banda = [950, 2000];
    }

    let baseLat = tLat;
    let baseLng = tLng;
    let refLat = vecinos.length > 0 ? vecinos[0].sLat : tLat;
    let refLng = vecinos.length > 0 ? vecinos[0].sLng : tLng;

    if (banda && vecinos.length > 0) {
        let cands = vecinos.filter(v => v.d >= banda[0] && v.d <= banda[1]);
        if (cands.length === 0) {
            const medioBanda = (banda[0] + banda[1]) / 2;
            cands = vecinos.slice().sort((a, b) => Math.abs(a.d - medioBanda) - Math.abs(b.d - medioBanda)).slice(0, 5);
        }
        const elegido = cands[Math.floor(Math.random() * cands.length)];
        baseLat = elegido.sLat;
        baseLng = elegido.sLng;
        refLat = tLat;
        refLng = tLng;
    }

    // Micro-desvío urbano (130m a 680m) orientado hacia el estadio vecino en tierra para jamás caer en costas/ríos
    const dLat = refLat - baseLat;
    const dLng = refLng - baseLng;
    const norm = Math.hypot(dLat, dLng);
    if (norm < 0.0001) {
        return { lat: baseLat, lng: baseLng };
    }
    const pasoDeg = 0.0012 + Math.random() * 0.005;
    const ruidoAng = (Math.random() - 0.5) * 0.7;
    const cosA = Math.cos(ruidoAng);
    const sinA = Math.sin(ruidoAng);
    const uLat = (dLat / norm) * cosA - (dLng / norm) * sinA;
    const uLng = (dLat / norm) * sinA + (dLng / norm) * cosA;

    return {
        lat: baseLat + uLat * pasoDeg,
        lng: baseLng + uLng * pasoDeg
    };
}

function ejecutarVotoBotDinamico() {
    if (!esModoBot || rivalGuessConfirmado || !guessrEstadioCorrecto) return;
    const tLat = parseFloat(String(bscarPropiedad(guessrEstadioCorrecto, 'Latitud')).trim().replace(',', '.'));
    const tLng = parseFloat(String(bscarPropiedad(guessrEstadioCorrecto, 'Longitud')).trim().replace(',', '.'));

    const coordBot = generarCoordenadaBotEnTierra(tLat, tLng, guessrDificultad);
    const botLat = coordBot.lat;
    const botLng = coordBot.lng;

    const dist = calcularDistanciaHaversine(botLat, botLng, tLat, tLng);
    const pts = isNaN(dist) ? 0 : Math.max(0, Math.round(5000 * Math.pow(Math.E, -dist / 1200)));

    rivalGuessConfirmado = true;
    rivalDataRonda = { lat: botLat, lng: botLng, puntos: pts, distancia: dist };

    if (!miGuessConfirmado) {
        showToast("⚠️ ¡Tu rival ya arriesgó! Tenés 15 segundos para confirmar tu pin.", "ph-timer", "danger");
        iniciarCuentaRegresivaVersus();
    } else {
        mostrarResultadosMutuosVersus();
    }
}

// ==========================================
// MOTOR DE SALAS PRIVADAS EN VIVO (REALTIME + PRESENCE + RESPALDO EN NUBE)
// ==========================================
async function leerEstadoSalaPrivada(salaId) {
    if (!supabaseClient || !salaId || !String(salaId).startsWith('PRIV_')) return null;
    try {
        const { data, error } = await supabaseClient
            .from('perfiles')
            .select('datos_juego, updated_at')
            .eq('id_usuario', 'sala_priv_' + salaId)
            .limit(1);
        if (!error && Array.isArray(data) && data[0] && data[0].datos_juego) {
            return data[0].datos_juego;
        }
    } catch (_) {}
    return null;
}

async function guardarEstadoSalaPrivada(salaId, mutador) {
    if (!supabaseClient || !salaId || !String(salaId).startsWith('PRIV_')) return null;
    try {
        const actual = await leerEstadoSalaPrivada(salaId);
        const nuevo = (typeof mutador === 'function') ? mutador(actual || {}) : { ...(actual || {}), ...(mutador || {}) };
        await supabaseClient.from('perfiles').upsert({
            id_usuario: 'sala_priv_' + salaId,
            experiencia: 0,
            datos_juego: nuevo,
            updated_at: new Date().toISOString()
        }, { onConflict: 'id_usuario' });
        return nuevo;
    } catch (e) {
        console.warn('[1v1 Privada] Aviso guardando respaldo en nube:', e);
        return null;
    }
}

function actualizarEstadoLobbyPrivado(texto, tipo = 'waiting') {
    const el = document.getElementById('private-lobby-status');
    if (!el) return;
    el.className = `private-lobby-status ${tipo}`;
    el.innerHTML = `<span class="private-lobby-dot"></span> ${sanitizarHTML(texto)}`;
}

function iniciarMonitorSalaPrivada() {
    if (privSalaMonitorInterval) {
        clearInterval(privSalaMonitorInterval);
        privSalaMonitorInterval = null;
    }
    if (!versusPartidaId || !String(versusPartidaId).startsWith('PRIV_')) return;

    privSalaMonitorInterval = setInterval(() => {
        if (!esModoVersus || esModoBot || versusPartidaEnCurso || !versusPartidaId || !String(versusPartidaId).startsWith('PRIV_')) {
            if (privSalaMonitorInterval) { clearInterval(privSalaMonitorInterval); privSalaMonitorInterval = null; }
            return;
        }
        chequearSalaPrivadaEnNube();
    }, 1500);
}

async function chequearSalaPrivadaEnNube() {
    if (!esModoVersus || esModoBot || versusPartidaEnCurso || !versusPartidaId || !String(versusPartidaId).startsWith('PRIV_')) return;
    if (window._evCheckingPrivSala) return;
    window._evCheckingPrivSala = true;
    try {
        const sala = await leerEstadoSalaPrivada(versusPartidaId);
        if (!sala) return;

        if (versusRol === 'jugador_1') {
            // Si el creador reabrió su propia sala desde otra pestaña/link de WhatsApp, esta pestaña vieja cede el lugar sin interferir
            if (sala.host_id && sala.host_id !== obtenerIdRedVersus()) {
                await cancelarBusquedaVersus(true);
                return;
            }
            // No arrancar la partida en segundo plano mientras la pestaña está oculta (ej: usuario aún en WhatsApp)
            if (document.visibilityState === 'hidden') return;

            if (sala.invitado && sala.invitado.id && sala.invitado.id !== obtenerIdRedVersus()) {
                const nomInv = sala.invitado.nombre || 'Rival';
                versusRivalNombre = nomInv;
                actualizarEstadoLobbyPrivado(`¡${nomInv} se unió! Entrando a la cancha...`, 'connected');

                // Si el WebSocket se durmió en WhatsApp, lo reconectamos de inmediato para que los votos en vivo funcionen
                const canalVivo = versusChannel && (!versusChannel.state || versusChannel.state === 'joined');
                if (!canalVivo) {
                    conectarRealtimeVersus({ reconexion: true });
                } else {
                    try {
                        versusChannel.send({
                            type: 'broadcast',
                            event: 'host_datos_partida',
                            payload: {
                                id: obtenerIdRedVersus(),
                                nombre: obtenerNombreDisplay(),
                                estadios: versusEstadios,
                                dificultad: guessrDificultad
                            }
                        });
                    } catch (_) {}
                }

                // Si el invitado ya confirmó (o ya pasaron >1.2s desde que se unió), arrancamos de inmediato para jamás quedar trabados
                const unidoHaceMs = sala.invitado.unido_en ? (Date.now() - new Date(sala.invitado.unido_en).getTime()) : 2000;
                if (sala.invitado.confirmado || unidoHaceMs >= 1200) {
                    iniciarPartidoComoHostSiListo(nomInv);
                }
            }
        } else if (versusRol === 'jugador_2') {
            if (sala.estado === 'cancelada') {
                await cancelarBusquedaVersus(true);
                showToast("El creador cerró esta sala privada.", "ph-info", "warning");
                return;
            }
            if (Array.isArray(sala.estadios) && sala.estadios.length >= 5 && (!versusEstadios || versusEstadios.length < 5)) {
                versusEstadios = [...sala.estadios];
                if (sala.dificultad) guessrDificultad = sala.dificultad;
                if (sala.host_nombre) versusRivalNombre = sala.host_nombre;
            }
            if (sala.host_en_curso && Array.isArray(versusEstadios) && versusEstadios.length >= 5) {
                versusHostAckRecibido = true;
                iniciarPartidoComoInvitadoSiListo();
            }
        }
    } finally {
        window._evCheckingPrivSala = false;
    }
}

function verificarReconexionSalaPrivada() {
    if (!esModoVersus || esModoBot || !versusPartidaId || !supabaseClient) return;
    const estadoCanal = versusChannel && versusChannel.state ? String(versusChannel.state).toLowerCase() : '';
    const canalVivoOConectando = versusChannel && (!estadoCanal || estadoCanal === 'joined' || estadoCanal === 'joining');
    if (!canalVivoOConectando) {
        const ahora = Date.now();
        if (ahora - versusUltimaReconexionLobbyTs < 1500) return;
        versusUltimaReconexionLobbyTs = ahora;
        if (!versusPartidaEnCurso && versusRol === 'jugador_1') {
            actualizarEstadoLobbyPrivado('Reconectando sala...', 'reconnecting');
        }
        conectarRealtimeVersus({ reconexion: true });
    } else if (versusRol === 'jugador_1' && !versusPartidaEnCurso && (!estadoCanal || estadoCanal === 'joined')) {
        // Re-enviar paquete al instante al volver de WhatsApp
        try {
            versusChannel.send({
                type: 'broadcast',
                event: 'host_datos_partida',
                payload: {
                    id: obtenerIdRedVersus(),
                    nombre: obtenerNombreDisplay(),
                    estadios: versusEstadios,
                    dificultad: guessrDificultad
                }
            });
        } catch (_) {}
    }
    if (!versusPartidaEnCurso && String(versusPartidaId).startsWith('PRIV_')) {
        chequearSalaPrivadaEnNube();
    }
}

if (!window._evVersusVisibilityBound) {
    window._evVersusVisibilityBound = true;
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            setTimeout(verificarReconexionSalaPrivada, 180);
        }
    });
    window.addEventListener('pageshow', () => {
        setTimeout(verificarReconexionSalaPrivada, 220);
    });
    window.addEventListener('focus', () => {
        if (esModoVersus && !esModoBot && !versusPartidaEnCurso && versusPartidaId) {
            setTimeout(verificarReconexionSalaPrivada, 200);
        }
    });
}

function construirEstadiosMetaCompacta(listaEstadiosObjs) {
    if (!Array.isArray(listaEstadiosObjs)) return [];
    return listaEstadiosObjs.map(e => ({
        Estadio: bscarPropiedad(e, 'Estadio'),
        Club: bscarPropiedad(e, 'Club'),
        'País': bscarPropiedad(e, 'País'),
        Latitud: bscarPropiedad(e, 'Latitud'),
        Longitud: bscarPropiedad(e, 'Longitud'),
        'Link del Video': bscarPropiedad(e, 'Link del Video'),
        Capacidad: bscarPropiedad(e, 'Capacidad'),
        Inauguracion: bscarPropiedad(e, 'Inauguración') || bscarPropiedad(e, 'Inauguracion')
    }));
}

function crearSalaPrivada() {
    cerrarModalGuessr();
    const misEstadiosAleatorios = obtener5EstadiosVersus();
    if (!misEstadiosAleatorios || misEstadiosAleatorios.length < 5) {
        showToast("Esperá un segundo que termine de cargar el catálogo...", "ph-circle-notch", "warning");
        return;
    }

    limpiarTimersSalaPrivadaYVersus();
    const idRed = obtenerIdRedVersus();
    const miNombre = asegurarNickJugadorRegistrable();

    const idSala = Math.random().toString(36).substring(2, 8).toUpperCase();
    versusPartidaId = 'PRIV_' + idSala;
    versusEstadios = misEstadiosAleatorios.map(e => bscarPropiedad(e, 'Estadio'));
    versusEstadiosMeta = construirEstadiosMetaCompacta(misEstadiosAleatorios);
    versusLigaOrigen = null;

    versusRol = 'jugador_1';
    esModoVersus = true;
    esModoBot = false;
    esModoDiario = false;
    esModoDesafioAsincronico = false;
    desafioEsRival = false;
    versusPartidaEnCurso = false;
    versusHostAckRecibido = false;
    versusGuestConfirmEnviada = false;
    versusSoyCuentaHost = true;

    const urlLimpia = window.location.origin + window.location.pathname;
    const linkACompartir = `${urlLimpia}?sala=${versusPartidaId}`;

    try { localStorage.setItem('ev_mi_sala_privada_' + versusPartidaId, '1'); } catch (_) {}

    // Persistir sala en Supabase para tolerar saltos a WhatsApp, reapertura desde el mismo link o reconexiones móviles
    const cuentaHostId = (typeof obtenerIdNube === 'function') ? obtenerIdNube() : '';
    const localHostId = (typeof getUserId === 'function') ? getUserId() : '';
    guardarEstadoSalaPrivada(versusPartidaId, {
        tipo: 'sala_privada_vivo',
        id: versusPartidaId,
        host_id: idRed,
        host_account_id: cuentaHostId,
        host_local_id: localHostId,
        host_nombre: miNombre,
        estadios: versusEstadios,
        estadios_meta: versusEstadiosMeta,
        dificultad: guessrDificultad,
        estado: 'esperando',
        host_en_curso: false,
        invitado: null,
        creado_en: new Date().toISOString()
    });

    abrirLobbyPrivado(linkACompartir, idSala);
    conectarRealtimeVersus();
    iniciarMonitorSalaPrivada();
}

function abrirLobbyPrivado(link, codigo) {
    cerrarLobbyEspera();
    const lobby = document.createElement('div');
    lobby.id = 'matchmaking-lobby';
    lobby.className = 'private-lobby-card';

    lobby.innerHTML = `
        <div class="private-lobby-header">
            <div class="private-lobby-title-wrap">
                <img src="icono-privada.webp" alt="Sala Privada" class="private-lobby-icon">
                <div class="private-lobby-title-text">
                    <strong>Duelo Privado</strong>
                    <span class="private-lobby-badge">SALA #${codigo}</span>
                </div>
            </div>
            <button type="button" class="private-lobby-close" onclick="cancelarBusquedaVersus()" title="Cerrar sala">
                <i class="ph-bold ph-x"></i>
            </button>
        </div>
        <div id="private-lobby-status" class="private-lobby-status waiting">
            <span class="private-lobby-dot"></span> Sala activa · Esperando a tu rival...
        </div>
        <p class="private-lobby-desc">Compartile este link a tu rival para jugar mano a mano en vivo:</p>
        <button id="btn-copiar-privado" type="button" onclick="compartirLinkPrivado('${link}')" class="btn-3d btn-private-invite">
            <i class="ph-bold ph-share-network"></i> Invitar a sala privada
        </button>
    `;
    document.body.appendChild(lobby);
}

window.compartirLinkPrivado = async function(link) {
    const msg = `⚽ ¡Te reté a un duelo en StadiumGuessr! 🌍\nEntrá a este link para jugar contra mí en vivo:\n\n${link}`;
    const esMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (esMobile && navigator.share) {
        try {
            await navigator.share({
                title: 'Duelo en StadiumGuessr ⚽',
                text: msg
            });
            showToast('¡Invitación enviada! Esperando que entre tu rival... ⏳', 'ph-hourglass', 'info');
            setTimeout(verificarReconexionSalaPrivada, 250);
            return;
        } catch (e) {
            console.log("Compartir nativo cancelado o no disponible, usando portapapeles.");
            setTimeout(verificarReconexionSalaPrivada, 250);
            if (e && e.name === 'AbortError') return;
        }
    }

    navigator.clipboard.writeText(msg).then(() => {
        showToast('¡Link copiado! Pegalo donde quieras compartirlo 📋', 'ph-check-circle', 'success');
        const btn = document.getElementById('btn-copiar-privado');
        if (btn) btn.innerHTML = `<i class="ph-bold ph-check"></i> ¡Copiado!`;
    }).catch(() => {
        showToast('Error al copiar. Seleccionalo de la barra de arriba.', 'ph-warning-circle', 'danger');
    });
};

async function unirseSalaPrivada(salaId) {
    // 🛡️ Esperar a que Supabase esté inicializado si el usuario entró directo por link ?sala=
    let intentosSb = 0;
    while ((typeof supabaseClient === 'undefined' || !supabaseClient) && intentosSb < 30) {
        await new Promise(r => setTimeout(r, 150));
        intentosSb++;
    }
    if (typeof supabaseClient === 'undefined' || !supabaseClient) {
        showToast("No se pudo conectar al servidor de duelos. Reintentá en unos segundos. 📡", "ph-warning-circle", "danger");
        return;
    }

    limpiarTimersSalaPrivadaYVersus();
    const idRed = obtenerIdRedVersus();

    let nickExistente = getPref('ev_custom_nick', '');
    if (!nickExistente && (!obtenerUsuarioLogueado() || obtenerUsuarioLogueado().id === 'guest')) {
        const trP = s => (typeof window.evTr === 'function' ? window.evTr(s) : s);
        let nuevoNick = prompt(trP("🏆 ¡Te desafiaron a un duelo! Ingresá tu apodo para entrar a la cancha:"));
        if (nuevoNick === null) {
            window.history.replaceState({}, document.title, window.location.pathname);
            return;
        }
        nuevoNick = nuevoNick.trim() || ("Jugador_" + Math.random().toString(36).substring(2, 6).toUpperCase());
        if (nuevoNick.length > 16) nuevoNick = nuevoNick.substring(0, 16);

        let disponible = await verificarApodoDisponible(nuevoNick);
        while (!disponible) {
            showToast(`El apodo "${nuevoNick}" ya está en uso 🚫`, 'ph-warning-circle', 'danger');
            nuevoNick = prompt(trP(`⚠️ El apodo "${nuevoNick}" ya pertenece a otro jugador. Ingresá uno diferente:`));
            if (nuevoNick === null) {
                window.history.replaceState({}, document.title, window.location.pathname);
                return;
            }
            nuevoNick = nuevoNick.trim() || ("Jugador_" + Math.random().toString(36).substring(2, 6).toUpperCase());
            if (nuevoNick.length > 16) nuevoNick = nuevoNick.substring(0, 16);
            disponible = await verificarApodoDisponible(nuevoNick);
        }

        setPref('ev_custom_nick', nuevoNick);
    }

    const miNombre = asegurarNickJugadorRegistrable();
    versusPartidaId = salaId;
    esModoVersus = true;
    esModoBot = false;
    versusPartidaEnCurso = false;
    versusHostAckRecibido = false;
    versusGuestConfirmEnviada = false;
    versusSoyCuentaHost = false;
    versusEstadios = [];
    versusEstadiosMeta = [];

    window.history.replaceState({}, document.title, window.location.pathname);

    // Pre-cargar datos de sala privada desde la nube (y detectar si el propio creador reabrió el link desde WhatsApp)
    let salaRemota = null;
    if (String(salaId).startsWith('PRIV_')) {
        salaRemota = await leerEstadoSalaPrivada(salaId);
        if (salaRemota) {
            if (salaRemota.estado === 'cancelada') {
                esModoVersus = false;
                versusPartidaId = null;
                showToast("El creador cerró esta sala privada.", "ph-info", "warning");
                return;
            }
            if (Array.isArray(salaRemota.estadios) && salaRemota.estadios.length >= 5) {
                versusEstadios = [...salaRemota.estadios];
                if (Array.isArray(salaRemota.estadios_meta) && salaRemota.estadios_meta.length >= 5) {
                    versusEstadiosMeta = [...salaRemota.estadios_meta];
                }
                if (salaRemota.dificultad) guessrDificultad = salaRemota.dificultad;
                if (salaRemota.host_nombre) versusRivalNombre = salaRemota.host_nombre;
            }

            let creadaEnEsteNavegador = false;
            try { creadaEnEsteNavegador = Boolean(localStorage.getItem('ev_mi_sala_privada_' + salaId)); } catch (_) {}
            const misIdsCuenta = (typeof obtenerMisIdsDesafio === 'function') ? obtenerMisIdsDesafio() : [];
            const coincideCuentaHost = Boolean(salaRemota.host_account_id && misIdsCuenta.includes(String(salaRemota.host_account_id)));
            versusSoyCuentaHost = creadaEnEsteNavegador || coincideCuentaHost;
        }
    }

    versusRol = 'jugador_2';

    if (salaRemota && String(salaId).startsWith('PRIV_')) {
        await guardarEstadoSalaPrivada(salaId, (prev) => {
            const base = prev || salaRemota;
            // Si ya había un invitado real distinto esperando y soy el creador re-entrando por link, NO pisar al invitado
            const invPrev = base && base.invitado;
            if (versusSoyCuentaHost && invPrev && invPrev.id && invPrev.id !== idRed) {
                return base;
            }
            return {
                ...base,
                estado: 'jugando',
                invitado: {
                    id: idRed,
                    nombre: miNombre,
                    confirmado: false,
                    unido_en: new Date().toISOString()
                }
            };
        });
    }

    showToast(
        versusRivalNombre && versusRivalNombre !== 'Rival'
            ? `Conectando con ${versusRivalNombre}... 📡`
            : "Buscando al creador de la sala... 📡",
        "ph-circle-notch",
        "info"
    );

    abrirLobbyEspera();
    conectarRealtimeVersus();
    iniciarMonitorSalaPrivada();

    if (versusTimeoutBusqueda) clearTimeout(versusTimeoutBusqueda);
    versusTimeoutBusqueda = setTimeout(() => {
        if (!versusPartidaEnCurso) {
            cancelarBusquedaVersus(true);
            showToast("El creador de la sala no respondió a tiempo. ❌", "ph-warning-circle", "danger");
        }
    }, 60000);
}

// Función principal para buscar rival o crear una sala de espera
async function buscarPartidaVersus() {
    const misEstadiosAleatorios = obtener5EstadiosVersus();
    if (!misEstadiosAleatorios || misEstadiosAleatorios.length < 5) {
        showToast("Esperá un segundo que termine de cargar el catálogo de estadios... ⚽", "ph-circle-notch", "warning");
        return;
    }

    const idRed = obtenerIdRedVersus();

    let nickExistente = getPref('ev_custom_nick', '');
    if (!nickExistente && (!obtenerUsuarioLogueado() || obtenerUsuarioLogueado().id === 'guest')) {
        const trP = s => (typeof window.evTr === 'function' ? window.evTr(s) : s);
        let nuevoNick = prompt(trP("🏆 ¡Antes de entrar a la cancha! Ingresá tu apodo para el Salón de la Fama:"));
        if (nuevoNick === null) return; 
        nuevoNick = nuevoNick.trim();
        if (!nuevoNick) {
            nuevoNick = "Invitado_" + Math.random().toString(36).substring(2, 6).toUpperCase();
        }
        if (nuevoNick.length > 16) nuevoNick = nuevoNick.substring(0, 16);

        let disponible = await verificarApodoDisponible(nuevoNick);
        while (!disponible) {
            showToast(`El apodo "${nuevoNick}" ya está en uso 🚫`, 'ph-warning-circle', 'danger');
            nuevoNick = prompt(trP(`⚠️ El apodo "${nuevoNick}" ya pertenece a otro jugador. Ingresá uno diferente:`));
            if (nuevoNick === null) return;
            nuevoNick = nuevoNick.trim();
            if (!nuevoNick) {
                nuevoNick = "Invitado_" + Math.random().toString(36).substring(2, 6).toUpperCase();
            }
            if (nuevoNick.length > 16) nuevoNick = nuevoNick.substring(0, 16);
            disponible = await verificarApodoDisponible(nuevoNick);
        }

        setPref('ev_custom_nick', nuevoNick);
    }

    if (handshakeInterval) clearInterval(handshakeInterval);
    if (versusTimerInterval) clearInterval(versusTimerInterval);
    if (versusTimeoutBusqueda) clearTimeout(versusTimeoutBusqueda); 
    
    if (versusChannel) {
        const canalViejo = versusChannel;
        versusChannel = null;
        try { supabaseClient.removeChannel(canalViejo); } catch(e) {}
    }
    
    versusPartidaEnCurso = false;
    esModoBot = false; 
    esModoDiario = false;
    esModoDesafioAsincronico = false;
    desafioEsRival = false;
    esModoVersus = true;
    versusLigaOrigen = null;
    versusEstadios = misEstadiosAleatorios.map(e => bscarPropiedad(e, 'Estadio'));
    versusEstadiosMeta = construirEstadiosMetaCompacta(misEstadiosAleatorios);
    versusBufferVotosRival = {};

    showToast("Buscando rival en el vestuario... ⏳", "ph-circle-notch", "info");
    abrirLobbyEspera(); 

    const tiempoEsperaBot = 30000 + Math.random() * 10000;
    versusTimeoutBusqueda = setTimeout(() => {
        if (!versusPartidaEnCurso) {
            console.log("[1v1] 🤖 No se encontró rival humano a tiempo. Activando Bot de Rescate.");
            activarBotDeRescate();
        }
    }, tiempoEsperaBot);

    if (!supabaseClient) return;
    
    const nombresEstadios = versusEstadios;

    try {
        const { data, error } = await supabaseClient.rpc('buscar_o_crear_partida', {
            p_jugador_id: idRed,
            p_estadios_enviados: nombresEstadios,
            p_dificultad: guessrDificultad
        });

        if (error) {
            console.warn("⚠️ Aviso en RPC buscar_o_crear_partida:", error.message);
            return;
        }

        if (!data) return;

        const partida = Array.isArray(data) ? data[0] : data;
        if (!partida) return;

        // 🛡️ Si el usuario canceló la búsqueda o ya entró el Bot mientras el RPC estaba en vuelo, abortamos limpio
        if (!esModoVersus || esModoBot || versusPartidaEnCurso) {
            if (partida.id && String(partida.estado || '').toLowerCase() === 'esperando') {
                supabaseClient.from('partidas').update({ estado: 'cancelada' }).eq('id', partida.id).then();
            }
            return;
        }

        versusPartidaId = partida.id;
        if (partida.estadios_ids && partida.estadios_ids.length >= 5) {
            versusEstadios = partida.estadios_ids;
        }

        const estadoPartida = String(partida.estado || '').toLowerCase();

        if (estadoPartida === 'esperando') {
            versusRol = 'jugador_1';
            console.log("[1v1] Sala creada en espera. ID:", versusPartidaId);
            conectarRealtimeVersus();
        } else if (estadoPartida === 'jugando') {
            versusRol = 'jugador_2';
            if (partida.dificultad) {
                guessrDificultad = partida.dificultad;
            }
            console.log("[1v1] ¡Conectando a rival en vivo! Partida ID:", versusPartidaId, "| Dif:", guessrDificultad);
            conectarRealtimeVersus();
        }
        
    } catch (e) {
        console.warn("Matchmaking en segundo plano, el bot tomará el control si no hay oponentes:", e.message);
    }
}

// ========================================================
// MOTOR REALTIME ROBUSTO: HANDSHAKE TRIPLE (BROADCAST + PRESENCE + NUBE)
// ========================================================
function cancelarGraciaAbandonoRival() {
    if (versusAbandonoGraceTimer) {
        clearTimeout(versusAbandonoGraceTimer);
        versusAbandonoGraceTimer = null;
    }
}

function emitirHostAckInicio() {
    if (!versusChannel) return;
    const payload = {
        id: obtenerIdRedVersus(),
        nombre: obtenerNombreDisplay(),
        estadios: versusEstadios,
        estadios_meta: versusEstadiosMeta,
        dificultad: guessrDificultad
    };
    const enviar = () => {
        if (!versusChannel) return;
        try {
            versusChannel.send({ type: 'broadcast', event: 'host_ack_inicio', payload });
        } catch (_) {}
    };
    enviar();
    setTimeout(enviar, 250);
    setTimeout(enviar, 650);
}

function iniciarPartidoComoHostSiListo(rivalNombre) {
    if (rivalNombre) versusRivalNombre = rivalNombre;
    if (versusRol !== 'jugador_1') return;

    emitirHostAckInicio();

    if (versusPartidaEnCurso) return;
    versusPartidaEnCurso = true;
    versusMatchIniciadoEn = Date.now();

    if (handshakeInterval) { clearInterval(handshakeInterval); handshakeInterval = null; }
    if (privSalaMonitorInterval) { clearInterval(privSalaMonitorInterval); privSalaMonitorInterval = null; }
    if (versusTimeoutBusqueda) { clearTimeout(versusTimeoutBusqueda); versusTimeoutBusqueda = null; }

    try {
        if (versusChannel) {
            versusChannel.track({
                id: obtenerIdRedVersus(),
                rol: 'jugador_1',
                nombre: obtenerNombreDisplay(),
                estadios: versusEstadios,
                dificultad: guessrDificultad,
                en_curso: true
            });
        }
    } catch (_) {}

    if (versusPartidaId && String(versusPartidaId).startsWith('PRIV_')) {
        guardarEstadoSalaPrivada(versusPartidaId, (prev) => ({
            ...(prev || {}),
            estado: 'jugando',
            host_en_curso: true
        }));
    }

    showToast(`¡Rival conectado: ${versusRivalNombre || 'Rival'}! Sincronizando cancha... 🚀`, "ph-lightning", "success");
    arrancarPartidoVersus();
}

function iniciarPartidoComoInvitadoSiListo() {
    if (versusRol !== 'jugador_2') return;
    if (versusPartidaEnCurso) return;
    if (!Array.isArray(versusEstadios) || versusEstadios.length < 5) return;

    versusPartidaEnCurso = true;
    versusMatchIniciadoEn = Date.now();
    if (handshakeInterval) { clearInterval(handshakeInterval); handshakeInterval = null; }
    if (privSalaMonitorInterval) { clearInterval(privSalaMonitorInterval); privSalaMonitorInterval = null; }
    if (versusGuestFailsafeTimer) { clearTimeout(versusGuestFailsafeTimer); versusGuestFailsafeTimer = null; }
    if (versusTimeoutBusqueda) { clearTimeout(versusTimeoutBusqueda); versusTimeoutBusqueda = null; }

    try {
        if (versusChannel) {
            versusChannel.track({
                id: obtenerIdRedVersus(),
                rol: 'jugador_2',
                nombre: obtenerNombreDisplay(),
                confirmada: true,
                en_curso: true
            });
        }
    } catch (_) {}

    showToast(`¡Conectado con ${versusRivalNombre || 'Rival'}! Que empiece el partido... 🚀`, "ph-lightning", "success");
    arrancarPartidoVersus();
}

function confirmarYArrancarComoInvitado(hostNombre, desdeHostEnVivo = true) {
    if (hostNombre) versusRivalNombre = hostNombre;
    if (versusRol !== 'jugador_2') return;

    const idRed = obtenerIdRedVersus();
    const miNombreLocal = obtenerNombreDisplay();
    versusGuestConfirmEnviada = true;

    const enviarConfirmacion = () => {
        if (!versusChannel || versusHostAckRecibido) return;
        try {
            versusChannel.send({
                type: 'broadcast',
                event: 'partida_confirmada',
                payload: { id: idRed, nombre: miNombreLocal }
            });
        } catch (_) {}
    };

    enviarConfirmacion();
    try {
        if (versusChannel) {
            versusChannel.track({
                id: idRed,
                rol: 'jugador_2',
                nombre: miNombreLocal,
                confirmada: true,
                en_curso: versusPartidaEnCurso
            });
        }
    } catch (_) {}

    if (versusPartidaId && String(versusPartidaId).startsWith('PRIV_')) {
        guardarEstadoSalaPrivada(versusPartidaId, (prev) => ({
            ...(prev || {}),
            estado: 'jugando',
            invitado: {
                ...((prev && prev.invitado) || {}),
                id: idRed,
                nombre: miNombreLocal,
                confirmado: true,
                unido_en: (prev && prev.invitado && prev.invitado.unido_en) || new Date().toISOString()
            }
        }));
    }

    // Seguir enviando partida_confirmada cada 450ms hasta que el Host envíe host_ack_inicio (tolera cortes breves del Host)
    if (!versusConfirmLoopInterval && !versusHostAckRecibido) {
        let intentosConfirm = 0;
        versusConfirmLoopInterval = setInterval(() => {
            intentosConfirm++;
            if (versusHostAckRecibido || !esModoVersus || !versusChannel || intentosConfirm > 32) {
                clearInterval(versusConfirmLoopInterval);
                versusConfirmLoopInterval = null;
                return;
            }
            enviarConfirmacion();
        }, 450);
    }

    if (versusHostAckRecibido) {
        iniciarPartidoComoInvitadoSiListo();
    } else if (desdeHostEnVivo && !versusPartidaEnCurso && !versusGuestFailsafeTimer) {
        // Espera breve de sincronía para que Host reciba partida_confirmada y arranque a la par (si tarda >750ms entra igual y sigue avisando)
        versusGuestFailsafeTimer = setTimeout(() => {
            versusGuestFailsafeTimer = null;
            if (!versusPartidaEnCurso && esModoVersus) {
                iniciarPartidoComoInvitadoSiListo();
            }
        }, 750);
    }
}

function promovermeAHostSalaPrivada(canal, rivalNombre) {
    if (versusPartidaEnCurso || versusRol !== 'jugador_2') return;
    if (!Array.isArray(versusEstadios) || versusEstadios.length < 5) return;
    if (!canal || canal !== versusChannel) return;

    const idRed = obtenerIdRedVersus();
    const miNombreLocal = obtenerNombreDisplay();
    versusRol = 'jugador_1';
    if (rivalNombre) versusRivalNombre = rivalNombre;
    console.log(`[1v1] 👑 Auto-promoción determinista a Host (jugador_1) para destrabar ingreso por link compartido.`);

    try {
        canal.track({
            id: idRed,
            rol: 'jugador_1',
            nombre: miNombreLocal,
            estadios: versusEstadios,
            dificultad: guessrDificultad,
            en_curso: false
        });
    } catch (_) {}

    if (versusPartidaId && String(versusPartidaId).startsWith('PRIV_')) {
        guardarEstadoSalaPrivada(versusPartidaId, (prev) => {
            const base = prev || {};
            const invLimpio = (base.invitado && base.invitado.id === idRed) ? null : base.invitado;
            return {
                ...base,
                host_id: idRed,
                host_nombre: miNombreLocal,
                host_en_curso: false,
                invitado: invLimpio
            };
        });
    }

    if (!rivalNombre && versusPartidaId && String(versusPartidaId).startsWith('PRIV_')) {
        const codigoCorto = String(versusPartidaId).replace(/^PRIV_/, '');
        const urlLimpia = window.location.origin + window.location.pathname;
        abrirLobbyPrivado(`${urlLimpia}?sala=${versusPartidaId}`, codigoCorto);
    }

    const enviarDatosHost = () => {
        if (canal !== versusChannel || versusPartidaEnCurso) return;
        try {
            canal.send({
                type: 'broadcast',
                event: 'host_datos_partida',
                payload: {
                    id: idRed,
                    nombre: miNombreLocal,
                    estadios: versusEstadios,
                    estadios_meta: versusEstadiosMeta,
                    dificultad: guessrDificultad
                }
            });
        } catch (_) {}
    };

    try { canal.send({ type: 'broadcast', event: 'host_reemplazado', payload: { nuevo_host_id: idRed } }); } catch (_) {}
    enviarDatosHost();
    if (handshakeInterval) clearInterval(handshakeInterval);
    handshakeInterval = setInterval(enviarDatosHost, 400);
}

function inspeccionarPresenceVersus(canal, idRed, miNombreLocal) {
    if (!canal || typeof canal.presenceState !== 'function') return;
    let state = null;
    try { state = canal.presenceState(); } catch (_) { return; }
    if (!state || typeof state !== 'object') return;

    const otros = [];
    Object.keys(state).forEach(k => {
        const lista = Array.isArray(state[k]) ? state[k] : [];
        lista.forEach(p => {
            if (p && p.id && p.id !== idRed) otros.push(p);
        });
    });

    if (otros.length > 0) {
        cancelarGraciaAbandonoRival();
    }

    if (versusRol === 'jugador_1') {
        const inv = otros.find(p => p.rol === 'jugador_2');
        if (inv) {
            if (inv.nombre) versusRivalNombre = inv.nombre;
            if (!versusPartidaEnCurso) {
                try {
                    canal.send({
                        type: 'broadcast',
                        event: 'host_datos_partida',
                        payload: {
                            id: idRed,
                            nombre: miNombreLocal,
                            estadios: versusEstadios,
                            estadios_meta: versusEstadiosMeta,
                            dificultad: guessrDificultad
                        }
                    });
                } catch (_) {}
                if (inv.confirmada || inv.en_curso) {
                    iniciarPartidoComoHostSiListo(inv.nombre);
                }
            } else {
                emitirHostAckInicio();
            }
        }
    } else if (versusRol === 'jugador_2') {
        const host = otros.find(p => p.rol === 'jugador_1');
        if (host) {
            if (versusPromoHostTimer) { clearTimeout(versusPromoHostTimer); versusPromoHostTimer = null; }
            if (host.nombre) versusRivalNombre = host.nombre;
            if (Array.isArray(host.estadios) && host.estadios.length >= 5) {
                versusEstadios = [...host.estadios];
                if (host.dificultad) guessrDificultad = host.dificultad;
                if (host.en_curso) versusHostAckRecibido = true;
                if (!versusPartidaEnCurso) {
                    confirmarYArrancarComoInvitado(host.nombre, true);
                }
            }
            return;
        }

        // Si ambos jugadores entraron por el link ?sala=PRIV_ (ej: el creador tocó su propio link dentro del navegador interno de WhatsApp)
        // y no hay ningún jugador_1 vivo en la sala, uno de los dos se auto-promueve determinísticamente a Host
        const otroInv = otros.find(p => p.rol === 'jugador_2');
        if (otroInv && !versusPartidaEnCurso && String(versusPartidaId || '').startsWith('PRIV_') && Array.isArray(versusEstadios) && versusEstadios.length >= 5) {
            if (!versusPromoHostTimer) {
                versusPromoHostTimer = setTimeout(() => {
                    versusPromoHostTimer = null;
                    if (canal !== versusChannel || versusPartidaEnCurso || versusRol !== 'jugador_2') return;
                    let stNow = {};
                    try { stNow = canal.presenceState() || {}; } catch (_) {}
                    const peersNow = [];
                    Object.keys(stNow).forEach(k => {
                        (stNow[k] || []).forEach(p => { if (p && p.id && p.id !== idRed) peersNow.push(p); });
                    });
                    if (peersNow.some(p => p.rol === 'jugador_1')) return;
                    const rivalJ2 = peersNow.find(p => p.rol === 'jugador_2');
                    if (!rivalJ2) return;

                    const meTocaSerHost = (versusSoyCuentaHost && !rivalJ2.esCuentaHost)
                        ? true
                        : (!versusSoyCuentaHost && rivalJ2.esCuentaHost)
                            ? false
                            : (String(idRed) < String(rivalJ2.id));

                    if (meTocaSerHost) {
                        promovermeAHostSalaPrivada(canal, rivalJ2.nombre);
                    }
                }, 350);
            }
        }
    }
}

function conectarRealtimeVersus(opts = {}) {
    const { reconexion = false, reemplazarHostAnterior = false } = opts || {};
    if (!supabaseClient || !versusPartidaId) return;

    const idRed = obtenerIdRedVersus();
    const miNombreLocal = obtenerNombreDisplay();

    if (handshakeInterval) {
        clearInterval(handshakeInterval);
        handshakeInterval = null;
    }
    if (versusReconnectTimer) {
        clearTimeout(versusReconnectTimer);
        versusReconnectTimer = null;
    }

    if (versusChannel) {
        const canalViejo = versusChannel;
        versusChannel = null;
        try { supabaseClient.removeChannel(canalViejo); } catch (e) {}
    }

    console.log(`[1v1] 📡 Conectando canal: sala_${versusPartidaId} | Rol: ${versusRol} | ID: ${idRed}${reconexion ? ' (reconexión)' : ''}`);

    const canalActual = supabaseClient.channel(`sala_${versusPartidaId}`, {
        config: {
            broadcast: { self: false },
            presence: { key: idRed }
        }
    });
    versusChannel = canalActual;

    canalActual
        .on('presence', { event: 'sync' }, () => {
            if (canalActual !== versusChannel) return;
            inspeccionarPresenceVersus(canalActual, idRed, miNombreLocal);
        })
        .on('presence', { event: 'join' }, ({ newPresences }) => {
            if (canalActual !== versusChannel) return;
            if (Array.isArray(newPresences) && newPresences.some(p => p && p.id && p.id !== idRed)) {
                cancelarGraciaAbandonoRival();
            }
            inspeccionarPresenceVersus(canalActual, idRed, miNombreLocal);
        })
        .on('presence', { event: 'leave' }, ({ leftPresences }) => {
            if (canalActual !== versusChannel) return;
            const partidaYaFinalizada = guessrRondaActual > 5 || (guessrRondaActual === 5 && resultadosRondaMostrados);
            if (!versusPartidaEnCurso || esModoBot || partidaYaFinalizada) return;
            const idRedActual = obtenerIdRedVersus();
            const rivalSeFue = Array.isArray(leftPresences) && leftPresences.some(p => p && p.id && p.id !== idRedActual);
            if (!rivalSeFue) return;

            // Período de gracia de 4.5s para tolerar micro-cortes móviles o vuelta desde WhatsApp sin falsos abandonos
            cancelarGraciaAbandonoRival();
            versusAbandonoGraceTimer = setTimeout(() => {
                versusAbandonoGraceTimer = null;
                const yaTermino = guessrRondaActual > 5 || (guessrRondaActual === 5 && resultadosRondaMostrados);
                if (!versusPartidaEnCurso || esModoBot || yaTermino || canalActual !== versusChannel) return;
                let rivalPresente = false;
                try {
                    const st = canalActual.presenceState ? canalActual.presenceState() : {};
                    Object.keys(st || {}).forEach(k => {
                        (st[k] || []).forEach(p => { if (p && p.id && p.id !== idRedActual) rivalPresente = true; });
                    });
                } catch (_) {}
                if (!rivalPresente) {
                    manejarAbandonoRival();
                }
            }, 4500);
        })
        .on('broadcast', { event: 'host_reemplazado' }, (response) => {
            const data = response.payload || response;
            if (data && data.nuevo_host_id && data.nuevo_host_id !== idRed && versusRol === 'jugador_1' && !versusPartidaEnCurso) {
                console.log('[1v1] Host reemplazado por otra pestaña del mismo creador. Cerrando lobby anterior.');
                cancelarBusquedaVersus(true);
            }
        })
        .on('broadcast', { event: 'invitado_unido' }, (response) => {
            const data = response.payload || response;
            if (data && data.id !== idRed && versusRol === 'jugador_1') {
                cancelarGraciaAbandonoRival();
                console.log(`[1v1] 📥 Invitado detectado en la sala. Transmitiendo configuración.`);
                if (data.nombre) versusRivalNombre = data.nombre;
                actualizarEstadoLobbyPrivado(`¡${versusRivalNombre || 'Tu rival'} se unió! Sincronizando...`, 'connected');

                try {
                    canalActual.send({
                        type: 'broadcast',
                        event: 'host_datos_partida',
                        payload: {
                            id: idRed,
                            nombre: miNombreLocal,
                            estadios: versusEstadios,
                            estadios_meta: versusEstadiosMeta,
                            dificultad: guessrDificultad
                        }
                    });
                } catch (_) {}

                if (versusPartidaEnCurso) {
                    emitirHostAckInicio();
                }
            }
        })
        .on('broadcast', { event: 'host_datos_partida' }, (response) => {
            const data = response.payload || response;
            if (data && data.id !== idRed && versusRol === 'jugador_2') {
                cancelarGraciaAbandonoRival();
                console.log(`[1v1] 📥 Datos del Host recibidos con éxito.`);
                if (data.nombre) versusRivalNombre = data.nombre;
                if (Array.isArray(data.estadios) && data.estadios.length >= 5) versusEstadios = data.estadios;
                if (Array.isArray(data.estadios_meta) && data.estadios_meta.length >= 5) versusEstadiosMeta = data.estadios_meta;
                if (data.dificultad) guessrDificultad = data.dificultad;

                confirmarYArrancarComoInvitado(data.nombre, true);
            }
        })
        .on('broadcast', { event: 'partida_confirmada' }, (response) => {
            const data = response.payload || response;
            if (data && data.id !== idRed && versusRol === 'jugador_1') {
                cancelarGraciaAbandonoRival();
                console.log(`[1v1] 📥 Confirmación final recibida. ¡Arrancando partido!`);
                iniciarPartidoComoHostSiListo(data.nombre);
            }
        })
        .on('broadcast', { event: 'host_ack_inicio' }, (response) => {
            const data = response.payload || response;
            if (data && data.id !== idRed && versusRol === 'jugador_2') {
                cancelarGraciaAbandonoRival();
                versusHostAckRecibido = true;
                if (versusConfirmLoopInterval) { clearInterval(versusConfirmLoopInterval); versusConfirmLoopInterval = null; }
                if (data.nombre) versusRivalNombre = data.nombre;
                if (Array.isArray(data.estadios) && data.estadios.length >= 5) versusEstadios = data.estadios;
                if (Array.isArray(data.estadios_meta) && data.estadios_meta.length >= 5) versusEstadiosMeta = data.estadios_meta;
                if (data.dificultad) guessrDificultad = data.dificultad;
                if (!versusPartidaEnCurso) {
                    iniciarPartidoComoInvitadoSiListo();
                }
            }
        })
        .on('broadcast', { event: 'rival_voto' }, (response) => {
            const data = response.payload || response;
            if (!data || data.id === idRed) return;
            cancelarGraciaAbandonoRival();
            const rondaMsg = Number(data.ronda);
            const rondaAct = Number(guessrRondaActual);
            if (rondaMsg && rondaAct && rondaMsg !== rondaAct) {
                if (rondaMsg > rondaAct) {
                    versusBufferVotosRival[rondaMsg] = data;
                    console.log(`[1v1] Voto anticipado de R${rondaMsg} guardado en buffer (actual R${rondaAct}).`);
                }
                return;
            }
            console.log("[1v1] Voto recibido del oponente:", data);

            rivalGuessConfirmado = true;
            rivalDataRonda = data;

            if (!miGuessConfirmado) {
                showToast("⚠️ ¡Tu rival ya arriesgó! Tenés 15 segundos para confirmar tu pin.", "ph-timer", "danger");
                iniciarCuentaRegresivaVersus();
            } else {
                mostrarResultadosMutuosVersus();
            }
        })
        .on('broadcast', { event: 'rival_taunt' }, (response) => {
            const data = response.payload || response;
            cancelarGraciaAbandonoRival();
            if (data && data.emoji) {
                mostrarTauntEnPantalla(data.emoji, false);
            }
        })
        .on('broadcast', { event: 'rival_listo_siguiente' }, (response) => {
            const data = (response && response.payload) ? response.payload : (response || {});
            if (data.ronda && Number(data.ronda) !== Number(guessrRondaActual)) return;
            cancelarGraciaAbandonoRival();
            rivalListoSiguiente = true;
            if (miListoSiguiente) {
                ejecutarPasoDeRondaVersus();
            } else {
                mostrarAvisoRivalEsperando();
            }
        })
        .on('broadcast', { event: 'forzar_siguiente_ronda' }, (response) => {
            const data = (response && response.payload) ? response.payload : (response || {});
            if (data.ronda && Number(data.ronda) !== Number(guessrRondaActual)) return;
            cancelarGraciaAbandonoRival();
            console.log("[1v1] Avance forzado sincronizado por inactividad.");
            ejecutarPasoDeRondaVersus();
        })
        .on('broadcast', { event: 'rival_abandono' }, (response) => {
            cancelarGraciaAbandonoRival();
            console.log("[1v1] El oponente abandonó la sesión.");
            const partidaYaFinalizada = guessrRondaActual > 5 || (guessrRondaActual === 5 && resultadosRondaMostrados);
            if (!partidaYaFinalizada) {
                const payload = (response && response.payload) ? response.payload : (response || {});
                manejarAbandonoRival(payload && payload.motivo ? payload.motivo : null);
            }
        })
        .subscribe((status) => {
            if (canalActual !== versusChannel) return;
            console.log(`[1v1] 🚦 Estado WebSocket (${versusRol}): ${status}`);

            if (status === 'SUBSCRIBED') {
                const trackPayload = (versusRol === 'jugador_1')
                    ? { id: idRed, rol: 'jugador_1', nombre: miNombreLocal, estadios: versusEstadios, dificultad: guessrDificultad, en_curso: versusPartidaEnCurso }
                    : { id: idRed, rol: 'jugador_2', nombre: miNombreLocal, esCuentaHost: versusSoyCuentaHost, confirmada: versusGuestConfirmEnviada, en_curso: versusPartidaEnCurso };
                try { canalActual.track(trackPayload); } catch (_) {}

                if (reemplazarHostAnterior && versusRol === 'jugador_1') {
                    try {
                        canalActual.send({ type: 'broadcast', event: 'host_reemplazado', payload: { nuevo_host_id: idRed } });
                    } catch (_) {}
                }

                if (versusRol === 'jugador_1' && !versusPartidaEnCurso) {
                    actualizarEstadoLobbyPrivado('Sala activa · Esperando a tu rival...', 'waiting');
                }

                // Si reconectamos en medio de una partida y ya habíamos votado esta ronda, re-enviamos el voto completo
                if (reconexion && versusPartidaEnCurso && miGuessConfirmado && window._sg2MiResultadoRondaVersus) {
                    const miRes = window._sg2MiResultadoRondaVersus;
                    try {
                        canalActual.send({
                            type: 'broadcast',
                            event: 'rival_voto',
                            payload: {
                                id: idRed,
                                ronda: Number(miRes.ronda || guessrRondaActual),
                                lat: Number.isFinite(miRes.lat) ? miRes.lat : 0,
                                lng: Number.isFinite(miRes.lng) ? miRes.lng : 0,
                                puntos: Number.isFinite(miRes.puntos) ? miRes.puntos : (Number(miRes.pts) || 0),
                                distancia: Number.isFinite(miRes.distancia) ? miRes.distancia : (Number(miRes.dist) || 0)
                            }
                        });
                    } catch (_) {}
                }

                if (handshakeInterval) clearInterval(handshakeInterval);
                if (!versusPartidaEnCurso) {
                    if (versusRol === 'jugador_2') {
                        const pingInvitado = () => {
                            if (canalActual !== versusChannel || versusPartidaEnCurso) return;
                            try {
                                canalActual.send({
                                    type: 'broadcast',
                                    event: 'invitado_unido',
                                    payload: { id: idRed, nombre: miNombreLocal }
                                });
                            } catch (_) {}
                        };
                        pingInvitado();
                        handshakeInterval = setInterval(pingInvitado, 450);

                        // Si el propio creador reabrió su link en otra pestaña y su pestaña original ya no está viva,
                        // después de 1.1s sin respuesta de ningún jugador_1 retoma automáticamente el mando como Host
                        if (versusSoyCuentaHost && String(versusPartidaId || '').startsWith('PRIV_') && Array.isArray(versusEstadios) && versusEstadios.length >= 5) {
                            if (versusPromoHostTimer) clearTimeout(versusPromoHostTimer);
                            versusPromoHostTimer = setTimeout(() => {
                                versusPromoHostTimer = null;
                                if (canalActual !== versusChannel || versusPartidaEnCurso || versusRol !== 'jugador_2') return;
                                let stNow = {};
                                try { stNow = canalActual.presenceState() || {}; } catch (_) {}
                                const peersNow = [];
                                Object.keys(stNow).forEach(k => {
                                    (stNow[k] || []).forEach(p => { if (p && p.id && p.id !== idRed) peersNow.push(p); });
                                });
                                if (peersNow.some(p => p.rol === 'jugador_1')) return;
                                const rivalEsp = peersNow.find(p => p.rol === 'jugador_2');
                                promovermeAHostSalaPrivada(canalActual, rivalEsp ? rivalEsp.nombre : null);
                            }, 1100);
                        }
                    } else if (versusRol === 'jugador_1') {
                        const pingHost = () => {
                            if (canalActual !== versusChannel || versusPartidaEnCurso) return;
                            try {
                                canalActual.send({
                                    type: 'broadcast',
                                    event: 'host_datos_partida',
                                    payload: {
                                        id: idRed,
                                        nombre: miNombreLocal,
                                        estadios: versusEstadios,
                                        estadios_meta: versusEstadiosMeta,
                                        dificultad: guessrDificultad
                                    }
                                });
                            } catch (_) {}
                        };
                        pingHost();
                        handshakeInterval = setInterval(pingHost, 450);
                    }
                }

                inspeccionarPresenceVersus(canalActual, idRed, miNombreLocal);
            } else if ((status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') && esModoVersus && !esModoBot && versusPartidaId) {
                if (!versusPartidaEnCurso && versusRol === 'jugador_1') {
                    actualizarEstadoLobbyPrivado('Reconectando sala...', 'reconnecting');
                }
                if (!versusReconnectTimer) {
                    versusReconnectTimer = setTimeout(() => {
                        versusReconnectTimer = null;
                        if (esModoVersus && !esModoBot && versusPartidaId) {
                            conectarRealtimeVersus({ reconexion: true });
                        }
                    }, 1200);
                }
            }
        });
}

// Renderiza el Scoreboard 1 vs 1 en tiempo real con puntajes y estados mutuos
function renderizarScoreboardVersus(alerta = null) {
    const sb = document.getElementById('versus-live-scoreboard');
    const gt = document.getElementById('game-title');
    if (!sb) return;

    const versusHud = document.getElementById('versus-center-hud');
    const soloDock = document.getElementById('guessr-solo-dock');
    const soloPill = document.getElementById('guessr-solo-pill');
    const taunts = document.getElementById('taunts-container');
    const versusHints = document.getElementById('versus-hud-hints');
    const versusTimer = document.getElementById('versus-timer-badge');
    const versusTimerVal = document.getElementById('versus-timer-val');
    const gameUi = document.getElementById('game-ui');
    const hud = document.querySelector('.guessr-top-hud');

    if (!esModoVersus) {
        if (versusHud) versusHud.style.setProperty('display', 'none', 'important');
        if (sb) sb.style.setProperty('display', 'none', 'important');
        if (soloPill) soloPill.style.setProperty('display', 'inline-flex', 'important');
        if (soloDock) soloDock.style.setProperty('display', 'inline-flex', 'important');
        if (hud) hud.classList.remove('hud-versus-active');
        if (gameUi) gameUi.classList.remove('versus-active');
        const mcOff = document.getElementById('modal-card');
        if (mcOff) mcOff.classList.remove('sg2-versus-active');
        if (taunts) taunts.style.setProperty('display', 'none', 'important');
        if (typeof actualizarHUDSoloGuessr === 'function') actualizarHUDSoloGuessr();
        return;
    }

    // ⚔️ MODO 1 VS 1 ACTIVO: Ocultar completamente el dock individual y su timer de Leyenda
    if (soloDock) soloDock.style.setProperty('display', 'none', 'important');
    if (soloPill) soloPill.style.setProperty('display', 'none', 'important');
    const soloTimerVs = document.getElementById('hud-timer-badge');
    if (soloTimerVs) soloTimerVs.style.setProperty('display', 'none', 'important');
    if (versusHud) versusHud.style.setProperty('display', 'flex', 'important');
    sb.style.setProperty('display', 'flex', 'important');
    if (gt) gt.style.display = 'none';
    if (hud) hud.classList.add('hud-versus-active');
    if (gameUi) gameUi.classList.add('versus-active');
    if (taunts) taunts.style.setProperty('display', 'inline-flex', 'important');

    const vsCornerTxt = document.getElementById('sg2-vs-corner-txt');
    if (vsCornerTxt) {
        const diffLbl = guessrDificultad === 'facil' ? 'PROMESA' : guessrDificultad === 'dificil' ? 'LEYENDA 45s' : 'CRACK';
        vsCornerTxt.textContent = `1v1 EN VIVO · ${diffLbl}`;
    }
    const modalCardPressure = document.getElementById('modal-card');
    if (modalCardPressure) {
        modalCardPressure.classList.add('sg2-versus-active');
        modalCardPressure.classList.remove('sg2-leyenda-active');
        modalCardPressure.classList.toggle('sg2-pressure-active', Boolean(versusTimerInterval && !miGuessConfirmado && !resultadosRondaMostrados));
    }

    // Manejo de Pistas y Timer en 1 vs 1 según dificultad
    if (guessrDificultad === 'facil' && !esModoDiario) {
        if (versusHints) versusHints.style.setProperty('display', 'inline-flex', 'important');
        if (versusTimer) versusTimer.style.setProperty('display', 'none', 'important');
    } else if (guessrDificultad === 'dificil' && !esModoDiario) {
        if (versusTimer) versusTimer.style.setProperty('display', 'inline-flex', 'important');
        if (versusHints) versusHints.style.setProperty('display', 'none', 'important');
        if (versusTimerVal) versusTimerVal.textContent = guessrTiempoRestanteIndividual + 's';
    } else {
        if (versusHints) versusHints.style.setProperty('display', 'none', 'important');
        if (versusTimer) versusTimer.style.setProperty('display', 'none', 'important');
    }

    const u = obtenerUsuarioLogueado();
    const miNombre = (getPref('ev_custom_nick', '') || (u ? u.name.split(' ')[0] : 'Vos')).trim();
    const rivalNombre = (versusRivalNombre || 'Rival').trim();

    // Diferencia de puntos para corona de líder
    const diff = Math.abs(guessrPuntosTotales - rivalPuntosTotales);
    let liderBadgeUser = '';
    let liderBadgeRival = '';
    if (guessrPuntosTotales > rivalPuntosTotales && guessrPuntosTotales > 0) {
        liderBadgeUser = `<span class="vs-lead-pill" title="Liderás por ${diff} pts">👑<b class="vs-lead-diff"> +${diff}</b></span>`;
    } else if (rivalPuntosTotales > guessrPuntosTotales && rivalPuntosTotales > 0) {
        liderBadgeRival = `<span class="vs-lead-pill rival" title="Lidera por ${diff} pts"><b class="vs-lead-diff">+${diff} </b>👑</span>`;
    }

    // Estados dinámicos de la ronda actual
    let statusUserHtml = '';
    let statusRivalHtml = '';

    if (resultadosRondaMostrados && rivalDataRonda) {
        const misPtsRonda = guessrHistorialRondas.length ? (guessrHistorialRondas[guessrHistorialRondas.length - 1]?.puntos || 0) : 0;
        statusUserHtml = `<span class="vs-status-tag gained">+${misPtsRonda} pts</span>`;
        statusRivalHtml = `<span class="vs-status-tag gained rival">+${rivalDataRonda.puntos || 0} pts</span>`;
    } else {
        if (miGuessConfirmado) {
            statusUserHtml = `<span class="vs-status-tag ready"><i class="ph-bold ph-check"></i> Listo</span>`;
        } else {
            statusUserHtml = `<span class="vs-status-tag thinking"><i class="ph-bold ph-dots-three animate-pulse"></i> Pensando</span>`;
        }

        if (rivalGuessConfirmado) {
            if (versusTimerInterval && !miGuessConfirmado) {
                statusRivalHtml = `<span class="vs-status-tag hurry"><i class="ph-bold ph-lightning"></i> Arriesgó</span>`;
            } else {
                statusRivalHtml = `<span class="vs-status-tag ready rival"><i class="ph-bold ph-check"></i> Listo</span>`;
            }
        } else {
            statusRivalHtml = `<span class="vs-status-tag thinking"><i class="ph-bold ph-dots-three animate-pulse"></i> Pensando</span>`;
        }
    }

    let alertHtml = '';
    if (alerta) {
        const esAlertaUrgente = versusTimerInterval && !miGuessConfirmado;
        alertHtml = `<div id="vs-sb-alert-box" class="vs-sb-alert ${esAlertaUrgente ? 'urgent-drop' : 'wait-drop'}">${alerta}</div>`;
    }

    // Barra de duelo comparativa (Tug-of-war de puntos)
    const totalPtsAmbos = (guessrPuntosTotales + rivalPuntosTotales) || 1;
    let pctUser = 50;
    let pctRival = 50;
    if (guessrPuntosTotales > 0 || rivalPuntosTotales > 0) {
        pctUser = Math.min(Math.max(Math.round((guessrPuntosTotales / totalPtsAmbos) * 100), 12), 88);
        pctRival = 100 - pctUser;
    }

    // Segundero central dinámico cuando un jugador arriesga (reloj de 15s de duelo)
    let timerCenterHtml = '';
    if (versusTimerInterval && !miGuessConfirmado) {
        timerCenterHtml = `
            <span class="vs-sb-center-timer hurry" id="vs-sb-center-timer-badge" title="¡Tu rival ya arriesgó! Te quedan ${versusTiempoRestante}s">
                <i class="ph-bold ph-timer"></i> <span id="vs-sb-timer-sec" class="vs-timer-val">${versusTiempoRestante}s</span>
            </span>`;
    } else if (versusTimerInterval && miGuessConfirmado && !rivalGuessConfirmado) {
        timerCenterHtml = `
            <span class="vs-sb-center-timer wait" id="vs-sb-center-wait-badge" title="Esperando que tu rival confirme">
                <i class="ph-bold ph-hourglass animate-spin"></i> <span id="vs-sb-wait-sec" class="vs-timer-val">${versusTiempoRestante}s</span>
            </span>`;
    }

    sb.innerHTML = `
        <div class="vs-sb-main-row">
            <div class="vs-sb-col user ${guessrPuntosTotales >= rivalPuntosTotales && guessrPuntosTotales > 0 ? 'leading' : ''}">
                <div class="vs-sb-meta">
                    <span class="vs-sb-tag user">VOS</span>
                    <span class="vs-sb-name" title="${sanitizarHTML(miNombre)}">${sanitizarHTML(miNombre)}</span>
                    ${liderBadgeUser}
                </div>
                <div class="vs-sb-sub-row">
                    <div class="vs-sb-score">${guessrPuntosTotales.toLocaleString('es-AR')} <small>PTS</small></div>
                    <div class="vs-sb-status-box">${statusUserHtml}</div>
                </div>
            </div>

            <div class="vs-sb-center">
                <div class="vs-sb-vs-badge">VS</div>
                <span class="vs-sb-round-badge">R${guessrRondaActual}/5</span>
                ${timerCenterHtml}
            </div>

            <div class="vs-sb-col rival ${rivalPuntosTotales >= guessrPuntosTotales && rivalPuntosTotales > 0 ? 'leading' : ''}">
                <div class="vs-sb-meta">
                    ${liderBadgeRival}
                    <span class="vs-sb-name" title="${sanitizarHTML(rivalNombre)}">${sanitizarHTML(rivalNombre)}</span>
                    <span class="vs-sb-tag rival">RIVAL</span>
                </div>
                <div class="vs-sb-sub-row">
                    <div class="vs-sb-status-box">${statusRivalHtml}</div>
                    <div class="vs-sb-score">${rivalPuntosTotales.toLocaleString('es-AR')} <small>PTS</small></div>
                </div>
            </div>
        </div>
        <div class="vs-sb-duel-bar" title="Duelo de puntos">
            <div class="vs-duel-fill user" style="width: ${pctUser}%;"></div>
            <div class="vs-duel-fill rival" style="width: ${pctRival}%;"></div>
        </div>
        ${alertHtml}
    `;
}

// Reloj de arena visual de 15 segundos si el rival arriesga primero (Fijo, sin parpadeos)
function iniciarCuentaRegresivaVersus() {
    if (guessrTimerIndividualInterval) { clearInterval(guessrTimerIndividualInterval); guessrTimerIndividualInterval = null; }
    if (versusTimerInterval) { clearInterval(versusTimerInterval); versusTimerInterval = null; }
    versusTiempoRestante = 15;

    versusTimerInterval = setInterval(() => {
        versusTiempoRestante--;
        
        // Actualizamos de forma atómica los números sin regenerar el cartel ni la pantalla
        const timerSec = document.getElementById('vs-sb-timer-sec');
        const alertSec = document.getElementById('vs-sb-timer-sec-alert');
        const rivalTagSec = document.getElementById('vs-sb-rival-tag-sec');
        if (timerSec) timerSec.textContent = versusTiempoRestante + 's';
        if (alertSec) alertSec.textContent = versusTiempoRestante + 's';
        if (rivalTagSec) rivalTagSec.textContent = versusTiempoRestante + 's';

        document.querySelectorAll('.vs-timer-val').forEach(el => {
            el.textContent = versusTiempoRestante + 's';
        });

        if (versusTiempoRestante <= 5 && versusTiempoRestante > 0) {
            const badge = document.getElementById('vs-sb-center-timer-badge') || timerSec;
            if (badge) badge.classList.add('timer-urgent-pulse');
            if (typeof reproducirSonido === 'function') reproducirSonido('reloj');
        }

        if (versusTiempoRestante <= 0) {
            const badge = document.getElementById('vs-sb-center-timer-badge') || timerSec;
            if (badge) badge.classList.remove('timer-urgent-pulse');
            clearInterval(versusTimerInterval);
            versusTimerInterval = null;
            showToast("⏱️ ¡Tiempo agotado! Se confirma tu posición actual.", "ph-clock", "danger");
            if (!guessrSelectedLatLng) {
                guessrSelectedLatLng = { lat: 0, lng: 0 }; 
            }
            confirmarArriesgoLocalVersus();
        }
    }, 1000);

    const mcPress = document.getElementById('modal-card');
    if (mcPress && !miGuessConfirmado && !resultadosRondaMostrados) mcPress.classList.add('sg2-pressure-active');
    renderizarScoreboardVersus('<i class="ph-bold ph-timer" style="color:var(--danger-color);"></i> ¡' + sanitizarHTML(versusRivalNombre) + ' arriesgó! Te quedan <b id="vs-sb-timer-sec-alert" class="vs-timer-val">' + versusTiempoRestante + 's</b>');
}

// Procesa el click de confirmación local en el modo Versus
async function confirmarArriesgoLocalVersus() {
    try {
        const btn = document.getElementById('game-action-btn');
        if (miGuessConfirmado || (btn && btn.getAttribute('data-estado') === 'procesando')) return;
        const rondaSnapshot = guessrRondaActual;

        if (guessrTimerIndividualInterval) { clearInterval(guessrTimerIndividualInterval); guessrTimerIndividualInterval = null; }
        if (versusTimerInterval) { clearInterval(versusTimerInterval); versusTimerInterval = null; }
        if (botAntesTimer) { clearTimeout(botAntesTimer); botAntesTimer = null; }

        if (btn) {
            btn.setAttribute('data-estado', 'procesando');
            btn.disabled = true;
        }

        if (!guessrSelectedLatLng) {
            guessrSelectedLatLng = { lat: 0, lng: 0 };
        }

        let tLat = parseFloat(String(bscarPropiedad(guessrEstadioCorrecto, 'Latitud')).trim().replace(',', '.'));
        let tLng = parseFloat(String(bscarPropiedad(guessrEstadioCorrecto, 'Longitud')).trim().replace(',', '.'));
        let dist = 0;
        let pts = 0;

        const nombreEstadio = bscarPropiedad(guessrEstadioCorrecto, 'Estadio');
        const latUsuario = guessrSelectedLatLng.lat;
        const lngUsuario = guessrSelectedLatLng.lng;
        const esTimeoutCero = (latUsuario === 0 && lngUsuario === 0);

        // 🛡️ Validación en servidor por sesión verificada (con fallback retrocompatible a calcular_puntaje_tiro)
        if (supabaseClient) {
            try {
                let resCalculo = await _sg2Sesion.registrarTiro(rondaSnapshot, latUsuario, lngUsuario);
                let error = null;
                if (!resCalculo) {
                    const rpcRes = await supabaseClient.rpc('calcular_puntaje_tiro', {
                        p_estadio: nombreEstadio,
                        p_lat: latUsuario,
                        p_lng: lngUsuario
                    });
                    resCalculo = rpcRes.data;
                    error = rpcRes.error;
                }

                const rpcDist = resCalculo ? Number(resCalculo.distancia) : NaN;
                const rpcLat = resCalculo ? Number(resCalculo.lat_real) : 0;
                const rpcLng = resCalculo ? Number(resCalculo.lng_real) : 0;
                const rpcValido = !error && resCalculo &&
                    Number.isFinite(rpcDist) && rpcDist >= 0 && rpcDist < 25000 &&
                    !(rpcLat === 0 && rpcLng === 0);

                if (rpcValido) {
                    dist = rpcDist;
                    pts = esTimeoutCero ? 0 : Math.max(0, Math.min(5000, Number(resCalculo.puntos) || 0));
                    if (Number.isFinite(rpcLat) && Number.isFinite(rpcLng) && !(rpcLat === 0 && rpcLng === 0)) {
                        tLat = rpcLat;
                        tLng = rpcLng;
                    }
                } else {
                    dist = calcularDistanciaHaversine(latUsuario, lngUsuario, tLat, tLng);
                    pts = (esTimeoutCero || isNaN(dist)) ? 0 : Math.max(0, Math.round(5000 * Math.pow(Math.E, -dist / 1200)));
                }
            } catch (e) {
                dist = calcularDistanciaHaversine(latUsuario, lngUsuario, tLat, tLng);
                pts = (esTimeoutCero || isNaN(dist)) ? 0 : Math.max(0, Math.round(5000 * Math.pow(Math.E, -dist / 1200)));
            }
        } else {
            dist = calcularDistanciaHaversine(latUsuario, lngUsuario, tLat, tLng);
            pts = (esTimeoutCero || isNaN(dist)) ? 0 : Math.max(0, Math.round(5000 * Math.pow(Math.E, -dist / 1200)));
        }

        // 🛡️ Si la partida se cerró o abandonó mientras esperábamos la respuesta RPC, abortamos limpio
        if (!esModoVersus || !versusPartidaEnCurso || rondaSnapshot !== guessrRondaActual) return;

        // Guardamos el cálculo exacto con TODAS las claves (compatibles con reconexión Realtime y resultado mutuo)
        window._sg2MiResultadoRondaVersus = {
            ronda: rondaSnapshot,
            lat: latUsuario,
            lng: lngUsuario,
            puntos: pts,
            distancia: dist,
            dist,
            pts,
            tLat,
            tLng
        };
        miGuessConfirmado = true;

        if (!esModoBot && versusChannel) {
            versusChannel.send({
                type: 'broadcast',
                event: 'rival_voto',
                payload: {
                    id: obtenerIdRedVersus(),
                    ronda: rondaSnapshot,
                    lat: latUsuario,
                    lng: lngUsuario,
                    puntos: pts,
                    distancia: dist
                }
            });
        }

        if (rivalGuessConfirmado) {
            mostrarResultadosMutuosVersus();
        } else {
            if (btn) {
                btn.innerHTML = `<i class="ph-bold ph-hourglass-medium animate-spin"></i> Esperando al rival...`;
                btn.style.background = "linear-gradient(145deg, rgba(16, 28, 50, 0.92) 0%, rgba(8, 14, 26, 0.98) 100%)";
                btn.style.color = "#bfdbfe";
                btn.style.border = "1.5px solid rgba(41, 121, 255, 0.45)";
                btn.style.borderTop = "1.5px solid rgba(147, 197, 253, 0.7)";
                btn.style.boxShadow = "0 4px 14px rgba(0, 0, 0, 0.4), 0 0 12px rgba(41, 121, 255, 0.3)";
            }
            
            iniciarRelojEsperaRivalVersus();

            if (esModoBot) {
                if (botAntesTimer) clearTimeout(botAntesTimer);
                botAntesTimer = setTimeout(() => {
                    botAntesTimer = null;
                    if (!esModoVersus || !esModoBot || !versusPartidaEnCurso || rondaSnapshot !== guessrRondaActual) return;
                    ejecutarVotoBotDinamico();
                }, 4000 + Math.random() * 5500);
            }
        }
    } catch (error) {
        console.error("🚨 Error crítico al intentar enviar el voto local:", error);
    }
}

// Reloj de resguardo que evita que el primer jugador se quede colgado (Fijo, sin parpadeos)
function iniciarRelojEsperaRivalVersus() {
    if (versusTimerInterval) { clearInterval(versusTimerInterval); versusTimerInterval = null; }
    versusTiempoRestante = 15;
    
    renderizarScoreboardVersus('<i class="ph-bold ph-hourglass animate-spin"></i> Esperando a ' + sanitizarHTML(versusRivalNombre) + '... <b id="vs-sb-wait-sec-alert" class="vs-timer-val">' + versusTiempoRestante + 's</b>');

    versusTimerInterval = setInterval(() => {
        versusTiempoRestante--;
        
        // Actualizamos de forma atómica los números del segundero sin desmontar el cartel
        const waitSec = document.getElementById('vs-sb-wait-sec');
        const alertSec = document.getElementById('vs-sb-wait-sec-alert');
        if (waitSec) waitSec.textContent = versusTiempoRestante + 's';
        if (alertSec) alertSec.textContent = versusTiempoRestante + 's';

        document.querySelectorAll('.vs-timer-val').forEach(el => {
            el.textContent = versusTiempoRestante + 's';
        });

        if (versusTiempoRestante <= 0) {
            clearInterval(versusTimerInterval);
            versusTimerInterval = null;
            showToast("⏱️ El oponente no respondió a tiempo. Procesando ronda.", "ph-clock", "warning");
            
            rivalForcedTimeout = true; 
            rivalGuessConfirmado = true;
            rivalDataRonda = { lat: 0, lng: 0, puntos: 0, distancia: 9999 };
            mostrarResultadosMutuosVersus();
        }
    }, 1000);
}

// Abre las cartas: Dibuja ambos pines, calcula el puntaje, muestra el mapa y avanza automáticamente con cuenta regresiva
function mostrarResultadosMutuosVersus() {
    if (resultadosRondaMostrados) return; 
    resultadosRondaMostrados = true;
    if (typeof toggleExpandirMapaGuessr === 'function') toggleExpandirMapaGuessr(true);

    if (guessrTimerIndividualInterval) { clearInterval(guessrTimerIndividualInterval); guessrTimerIndividualInterval = null; }
    if (versusTimerInterval) { clearInterval(versusTimerInterval); versusTimerInterval = null; }
    if (versusCountdownInterval) clearInterval(versusCountdownInterval);

    const btn = document.getElementById('game-action-btn');
    
    const resRondaPropio = (window._sg2MiResultadoRondaVersus && window._sg2MiResultadoRondaVersus.ronda === guessrRondaActual)
        ? window._sg2MiResultadoRondaVersus
        : null;

    const tLat = resRondaPropio && Number.isFinite(resRondaPropio.tLat)
        ? resRondaPropio.tLat
        : parseFloat(String(bscarPropiedad(guessrEstadioCorrecto, 'Latitud')).trim().replace(',', '.'));
    const tLng = resRondaPropio && Number.isFinite(resRondaPropio.tLng)
        ? resRondaPropio.tLng
        : parseFloat(String(bscarPropiedad(guessrEstadioCorrecto, 'Longitud')).trim().replace(',', '.'));

    const miDist = resRondaPropio
        ? resRondaPropio.dist
        : calcularDistanciaHaversine(guessrSelectedLatLng.lat, guessrSelectedLatLng.lng, tLat, tLng);
    const misPts = resRondaPropio
        ? resRondaPropio.pts
        : (isNaN(miDist) ? 0 : Math.max(0, Math.round(5000 * Math.pow(Math.E, -miDist / 1200))));
    window._sg2MiResultadoRondaVersus = null;
    
    guessrPuntosTotales += misPts;
    rivalPuntosTotales += rivalDataRonda.puntos; 

    guessrHistorialRondas.push({
        ronda: guessrRondaActual,
        estadio: bscarPropiedad(guessrEstadioCorrecto, 'Estadio'),
        club: bscarPropiedad(guessrEstadioCorrecto, 'Club'),
        pais: bscarPropiedad(guessrEstadioCorrecto, 'País') || '',
        capacidad: bscarPropiedad(guessrEstadioCorrecto, 'Capacidad') || '',
        foto: bscarPropiedad(guessrEstadioCorrecto, 'Foto') || '',
        lat: tLat,
        lng: tLng,
        distancia: miDist,
        puntos: misPts,
        rivalPuntos: rivalDataRonda ? (rivalDataRonda.puntos || 0) : 0,
        rivalDistancia: rivalDataRonda ? rivalDataRonda.distancia : 9999
    });

    if (!isNaN(miDist) && miDist < 5) userStats.medallaLocalista = true;
    if (!isNaN(miDist) && miDist < 1) userStats.guessrUnKm = true;
    if (typeof registrarTiroGuessrRadarYMision === 'function') registrarTiroGuessrRadarYMision(guessrEstadioCorrecto, miDist, misPts);
    actualizarDotsProgreso();

    const modalCardRes = document.getElementById('modal-card');
    if (modalCardRes) {
        modalCardRes.classList.remove('sg2-pressure-active');
    }
    document.querySelectorAll('.guessr-hint-balloon.active').forEach(b => b.classList.remove('active'));
    const mhVs = document.getElementById('map-hint-overlay');
    if (mhVs) mhVs.style.opacity = '0';

    window._sg2ExtraMapLayers = window._sg2ExtraMapLayers || [];
    const targetIcon1v1 = L.divIcon({ className: '', html: '<div class="sg2-pin-target">★</div>', iconSize: [28, 28], iconAnchor: [14, 14] });
    guessrTargetMarker = L.marker([tLat, tLng], { icon: targetIcon1v1 }).addTo(guessrMapInstance);
    const radarCircle1v1 = L.circle([tLat, tLng], { radius: 900, color: '#fbbf24', fillColor: '#fbbf24', fillOpacity: 0.14, weight: 1.5 }).addTo(guessrMapInstance);
    window._sg2ExtraMapLayers.push(radarCircle1v1);

    guessrPolyline = L.polyline([[guessrSelectedLatLng.lat, guessrSelectedLatLng.lng], [tLat, tLng]], { color: '#059669', weight: 3.5, dashArray: '6,6' }).addTo(guessrMapInstance);

    const miDistT = isNaN(miDist) ? '?' : (miDist < 1 ? `${Math.round(miDist * 1000)} m` : `${miDist.toFixed(1)} km`);
    const rivDistVal = rivalDataRonda ? rivalDataRonda.distancia : 9999;
    const rivDistT = (isNaN(rivDistVal) || rivDistVal >= 9999) ? 'Sin pin' : (rivDistVal < 1 ? `${Math.round(rivDistVal * 1000)} m` : `${rivDistVal.toFixed(1)} km`);

    let rivalMarker = null;
    if (rivalDataRonda && rivalDataRonda.distancia < 9999 && !(rivalDataRonda.lat === 0 && rivalDataRonda.lng === 0)) {
        const rivalIcon = L.divIcon({ className: '', html: '<div class="sg2-pin-rival"></div>', iconSize: [22, 22], iconAnchor: [11, 22] });
        rivalMarker = L.marker([rivalDataRonda.lat, rivalDataRonda.lng], { icon: rivalIcon }).addTo(guessrMapInstance);
        const rivalLine = L.polyline([[rivalDataRonda.lat, rivalDataRonda.lng], [tLat, tLng]], { color: '#f43f5e', weight: 2.5, dashArray: '7,7', opacity: 0.9 }).addTo(guessrMapInstance);
        const rivalMidLat = (rivalDataRonda.lat + tLat) / 2;
        const rivalMidLng = (rivalDataRonda.lng + tLng) / 2;
        const rivalBadge = L.marker([rivalMidLat, rivalMidLng], {
            icon: L.divIcon({ className: '', html: `<div class="sg2-map-dist-pill rival">RIVAL: ${rivDistT}</div>`, iconSize: [126, 24], iconAnchor: [63, -12] }),
            interactive: false
        }).addTo(guessrMapInstance);
        window._sg2ExtraMapLayers.push(rivalMarker, rivalLine, rivalBadge);
    }

    const userMidLat = (guessrSelectedLatLng.lat + tLat) / 2;
    const userMidLng = (guessrSelectedLatLng.lng + tLng) / 2;
    const userBadge1v1 = L.marker([userMidLat, userMidLng], {
        icon: L.divIcon({ className: '', html: `<div class="sg2-map-dist-pill">🎯 VOS: ${miDistT}</div>`, iconSize: [126, 24], iconAnchor: [63, 28] }),
        interactive: false
    }).addTo(guessrMapInstance);
    window._sg2ExtraMapLayers.push(userBadge1v1);

    let marcasParaEncuadrar = [guessrTargetMarker];
    if (!guessrUserMarker && guessrSelectedLatLng && guessrMapInstance) {
        try {
            const uIc = L.divIcon({ className: '', html: '<div class="sg2-pin-user"></div>', iconSize: [22, 22], iconAnchor: [11, 22] });
            guessrUserMarker = L.marker(guessrSelectedLatLng, { icon: uIc }).addTo(guessrMapInstance);
        } catch(e) {}
    }
    if (guessrUserMarker) marcasParaEncuadrar.push(guessrUserMarker);
    if (rivalMarker) marcasParaEncuadrar.push(rivalMarker);

    // Encuadre atómico en una sola pasada (cero tironeos ni saltos a los 180ms)
    const sg2AjustarMapaReveal = (marcas, es1v1Flag) => {
        if (!guessrMapInstance || !marcas || !marcas.length) return;
        const mapEl = document.getElementById('map-guess-container');
        window._sg2FittingReveal = true;
        clearTimeout(window._sg2FitLockTimer);
        window._sg2FitLockTimer = setTimeout(() => { window._sg2FittingReveal = false; }, 220);

        const aplicar = () => {
            if (!guessrMapInstance) return;
            try {
                guessrMapInstance.invalidateSize({ animate: false, pan: false });
                const b = L.featureGroup(marcas).getBounds();
                if (b.isValid()) {
                    const esMob = window.innerWidth <= 768;
                    guessrMapInstance.fitBounds(b, {
                        paddingTopLeft: esMob ? [36, es1v1Flag ? 92 : 86] : [70, es1v1Flag ? 112 : 102],
                        paddingBottomRight: esMob ? [36, 44] : [70, 56],
                        maxZoom: 14,
                        animate: false
                    });
                }
            } catch (e) {}
        };

        aplicar();
        const prevW = mapEl ? mapEl.clientWidth : 0;
        const prevH = mapEl ? mapEl.clientHeight : 0;
        requestAnimationFrame(() => {
            if (!mapEl) return;
            if (Math.abs(mapEl.clientWidth - prevW) > 2 || Math.abs(mapEl.clientHeight - prevH) > 2) {
                aplicar();
            }
        });
    };

    renderizarScoreboardVersus();

    let segundosRestantes = SG2_REVEAL_SEGUNDOS;
    if (typeof renderizarRevealRondaV2 === 'function') {
        renderizarRevealRondaV2({
            es1v1: true,
            estadioObj: guessrEstadioCorrecto,
            dist: miDist,
            pts: misPts,
            rivalDist: rivDistVal,
            rivalPts: rivalDataRonda ? (rivalDataRonda.puntos || 0) : 0,
            rivalNombre: versusRivalNombre || 'Rival',
            segsRestantes: segundosRestantes
        });
    }
    if (modalCardRes) modalCardRes.classList.add('sg2-round-resolved');

    sg2AjustarMapaReveal(marcasParaEncuadrar, true);

    btn.setAttribute('data-estado', 'resultado');
    btn.disabled = true;

    dispararJuicinessRonda(miDist);

    // Si el rival ya tocó "Siguiente ronda" justo antes de renderizar la placa, mostrar el aviso de inmediato
    if (rivalListoSiguiente && !miListoSiguiente) {
        mostrarAvisoRivalEsperando();
    }

    // 🤖 En modo bot, simula un humano que revisa el mapa 3.2-6.5s y toca "Siguiente ronda"
    if (botSiguienteTimer) { clearTimeout(botSiguienteTimer); botSiguienteTimer = null; }
    if (esModoBot) {
        const demoraBotListo = Math.round(3200 + Math.random() * 3300);
        botSiguienteTimer = setTimeout(() => {
            botSiguienteTimer = null;
            if (!resultadosRondaMostrados || !esModoBot) return;
            rivalListoSiguiente = true;
            if (miListoSiguiente) {
                ejecutarPasoDeRondaVersus();
            } else {
                mostrarAvisoRivalEsperando();
            }
        }, demoraBotListo);
    }

    // ⏱️ Motor de cuenta regresiva sincronizado de 10 a 0 (con botón anticipado activo)
    if (versusCountdownInterval) clearInterval(versusCountdownInterval);
    versusCountdownInterval = setInterval(() => {
        segundosRestantes--;
        const revCount = document.getElementById('sg2-reveal-countdown');
        if (revCount) revCount.textContent = Math.max(0, segundosRestantes) + 's';

        if (segundosRestantes <= 0) {
            clearInterval(versusCountdownInterval);
            versusCountdownInterval = null;
            ejecutarPasoDeRondaVersus();
        }
    }, 1000);
}

// Muestra el aviso no intrusivo cuando el rival ya pidió pasar de ronda en 1v1
function mostrarAvisoRivalEsperando() {
    if (!resultadosRondaMostrados || miListoSiguiente) return;
    const badge = document.getElementById('sg2-rival-waiting-badge');
    if (badge) {
        badge.style.display = 'inline-flex';
    }
    const revBtn = document.getElementById('sg2-reveal-next-btn');
    if (revBtn && !revBtn.disabled) {
        revBtn.classList.add('sg2-btn-urgent');
    }
    if (typeof reproducirSonido === 'function') {
        try { reproducirSonido('click'); } catch(e) {}
    }
}

// Avisa por canal rápido que estás listo para cambiar de ronda
function solicitarSiguienteRondaVersus() {
    if (!resultadosRondaMostrados || miListoSiguiente) return;
    miListoSiguiente = true;

    const badge = document.getElementById('sg2-rival-waiting-badge');
    if (badge) badge.style.display = 'none';

    const revBtn = document.getElementById('sg2-reveal-next-btn');
    if (revBtn) {
        revBtn.disabled = true;
        revBtn.classList.remove('sg2-btn-urgent');
        revBtn.innerHTML = `Esperando a ${sanitizarHTML(versusRivalNombre || 'tu rival')}...`;
    }
    const btn = document.getElementById('game-action-btn');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<i class="ph-bold ph-circle-notch animate-spin"></i> Esperando oponente...`;
    }

    if (typeof reproducirSonido === 'function') {
        try { reproducirSonido('click'); } catch(e) {}
    }

    if (esModoBot) {
        if (rivalListoSiguiente) {
            ejecutarPasoDeRondaVersus();
        } else {
            // Reacción natural humana del bot al ver que lo estás esperando (0.7s - 1.35s)
            if (botSiguienteTimer) clearTimeout(botSiguienteTimer);
            const reaccionHumana = Math.round(700 + Math.random() * 650);
            botSiguienteTimer = setTimeout(() => {
                botSiguienteTimer = null;
                if (!resultadosRondaMostrados || !esModoBot) return;
                rivalListoSiguiente = true;
                ejecutarPasoDeRondaVersus();
            }, reaccionHumana);
        }
        return;
    }

    if (rivalForcedTimeout) {
        if (versusChannel) {
            versusChannel.send({
                type: 'broadcast',
                event: 'forzar_siguiente_ronda',
                payload: { ronda: guessrRondaActual }
            });
        }
        ejecutarPasoDeRondaVersus();
    } else {
        if (versusChannel) {
            versusChannel.send({
                type: 'broadcast',
                event: 'rival_listo_siguiente',
                payload: { listo: true, ronda: guessrRondaActual }
            });
        }

        if (rivalListoSiguiente) {
            ejecutarPasoDeRondaVersus();
        }
    }
}

// Vacía el mapa e inicia formalmente la ronda que sigue
function ejecutarPasoDeRondaVersus() {
    if (!resultadosRondaMostrados) return;
    resultadosRondaMostrados = false;
    if (botAntesTimer) { clearTimeout(botAntesTimer); botAntesTimer = null; }
    if (botSiguienteTimer) { clearTimeout(botSiguienteTimer); botSiguienteTimer = null; }
    if (versusCountdownInterval) { clearInterval(versusCountdownInterval); versusCountdownInterval = null; }
    document.querySelectorAll('.stamp-badge, #versus-next-round-banner, .taunt-arcade-burst, .sg2-emote-toast').forEach(el => { try { el.remove(); } catch(e) {} });
    if (typeof ocultarRevealRondaV2 === 'function') ocultarRevealRondaV2();
    const mc = document.getElementById('modal-card');
    if (mc) mc.classList.remove('sg2-round-resolved', 'sg2-pressure-active');
    if (Array.isArray(window._sg2ExtraMapLayers)) { window._sg2ExtraMapLayers.forEach(l => { try { if (l && l.remove) l.remove(); } catch(e) {} }); window._sg2ExtraMapLayers = []; }

    [guessrUserMarker, guessrTargetMarker, guessrPolyline].forEach(m => {
        try { if (m) m.remove(); } catch (e) {}
    });
    guessrUserMarker = guessrTargetMarker = guessrPolyline = null;

    miGuessConfirmado = false;
    rivalGuessConfirmado = false;
    rivalDataRonda = null;
    window._sg2MiResultadoRondaVersus = null;
    miListoSiguiente = false;
    rivalListoSiguiente = false;
    rivalForcedTimeout = false;
    guessrRondaActual++;
    
    if (guessrRondaActual <= 5) {
        lanzarRondaGuessr();
    } else {
        finalizarJuegoGuessr();
    }
}

// Resetea a cero los contadores generales del 1v1
async function arrancarPartidoVersus() {
    if (botAntesTimer) { clearTimeout(botAntesTimer); botAntesTimer = null; }
    if (botSiguienteTimer) { clearTimeout(botSiguienteTimer); botSiguienteTimer = null; }
    if (versusTimeoutBusqueda) clearTimeout(versusTimeoutBusqueda);
    if (timeoutRetoDirecto) { clearTimeout(timeoutRetoDirecto); timeoutRetoDirecto = null; }
    
    if (handshakeInterval) {
        clearInterval(handshakeInterval);
        handshakeInterval = null;
    }
    if (privSalaMonitorInterval) {
        clearInterval(privSalaMonitorInterval);
        privSalaMonitorInterval = null;
    }
    if (versusGuestFailsafeTimer) {
        clearTimeout(versusGuestFailsafeTimer);
        versusGuestFailsafeTimer = null;
    }
    
    cerrarLobbyEspera();

    // 🛡️ CIERRE AUTOMÁTICO DE MODALES: Si el usuario estaba navegando el ranking, su perfil o desafíos mientras buscaba partida,
    // cerramos automáticamente cualquier ventana abierta para llevarlo directamente a la cancha sin perder segundos.
    const modalesACerrar = [
        'ranking-modal',
        'profile-modal',
        'order-modal',
        'guessr-modal',
        'carrera-modal',
        'ranking-carrera-modal',
        'liga-amigos-modal',
        'inspect-profile-modal',
        'once-inicial-modal',
        'torneo-copas-modal',
        'simulador-partido-modal',
        'avatar-selector-modal',
        'selector-escudos-modal'
    ];
    modalesACerrar.forEach(id => {
        const m = document.getElementById(id);
        if (m) m.style.display = 'none';
    });

    let intentos = 0;
    const estadiosListosParaArrancar = () => {
        if (Array.isArray(versusEstadiosMeta) && versusEstadiosMeta.length >= 5) return true;
        const pool = (typeof catalogoGlobal !== 'undefined' && catalogoGlobal.length > 0)
            ? catalogoGlobal
            : (typeof estadiosCargados !== 'undefined' ? estadiosCargados : []);
        if (!pool || pool.length === 0) return false;
        if (!Array.isArray(versusEstadios) || versusEstadios.length === 0) return true;
        return versusEstadios.every(nom => {
            const target = String(nom || '').trim().toLowerCase();
            return pool.some(e => String(bscarPropiedad(e, 'Estadio') || '').trim().toLowerCase() === target);
        });
    };
    while (!estadiosListosParaArrancar() && intentos < 40) {
        await new Promise(r => setTimeout(r, 150));
        intentos++;
    }

    guessrRondaActual = 1;
    guessrPuntosTotales = 0;
    rivalPuntosTotales = 0;
    guessrEstadiosJugados = [];
    guessrHistorialRondas = [];
    guessrHistorialCoordenadas = [];
    pendingScore = null;
    pendingScoreType = null;
    
    miGuessConfirmado = false;
    rivalGuessConfirmado = false;
    rivalDataRonda = null;
    window._sg2MiResultadoRondaVersus = null;
    miListoSiguiente = false;
    rivalListoSiguiente = false;
    resultadosRondaMostrados = false;
    versusBufferVotosRival = {};
    if (versusTimerInterval) clearInterval(versusTimerInterval);
    if (typeof resetearEscudoAntiPestanaVersus === 'function') resetearEscudoAntiPestanaVersus();

    _sg2Sesion.reset();
    if (Array.isArray(versusEstadios) && versusEstadios.length === 5) {
        const modoVsSesion = versusLigaOrigen ? ('duelo_' + versusLigaOrigen) : 'versus';
        _sg2Sesion.iniciar(modoVsSesion, versusEstadios);
    }

    lanzarRondaGuessr();
}
// ==========================================
// LÓGICA DEL RETO DIARIO (TIPO WORDLE)
// ==========================================
function obtenerEstadiosRetoDiario() {
    // 1. Filtramos y deduplicamos por nombre de estadio para que jamás se repitan sedes compartidas
    const poolBase = (typeof catalogoGlobal !== 'undefined' && catalogoGlobal.length > 0) ? catalogoGlobal : (typeof estadiosCargados !== 'undefined' ? estadiosCargados : []);
    const vistosDiario = new Set();
    let pool = poolBase.filter(f => {
        const l = String(bscarPropiedad(f, 'Link del Video')).trim();
        const nom = String(bscarPropiedad(f, 'Estadio') || '').trim();
        const clave = nom.toLowerCase();
        if (!nom || vistosDiario.has(clave)) return false;
        const ok = (l.includes('youtube') || l.includes('youtu.be')) &&
               String(bscarPropiedad(f, 'Latitud')).trim() !== '' &&
               String(bscarPropiedad(f, 'Longitud')).trim() !== '';
        if (ok) vistosDiario.add(clave);
        return ok;
    });

    // 2. ORDEN CANÓNICO con locale fijo ('es') para que usuarios en ES/EN/PT reciban exactamente los mismos 5 estadios
    pool.sort((a, b) => String(bscarPropiedad(a, 'Estadio')).localeCompare(String(bscarPropiedad(b, 'Estadio')), 'es'));

    // 3. Creamos una "semilla" numérica basada en la fecha de hoy en horario Argentina (Ej: 20261227)
    const hoyArg = (typeof obtenerPartesFechaArgentina === 'function')
        ? obtenerPartesFechaArgentina(new Date())
        : (() => { const d = new Date(); return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() }; })();

    const claveEstadio = (e) => String(bscarPropiedad(e, 'Estadio') || '').trim().toLowerCase();
    const seedDesdeUtc = (dt) => dt.getUTCFullYear() * 10000 + (dt.getUTCMonth() + 1) * 100 + dt.getUTCDate();

    // 4. Sorteo puro determinista (mulberry32) con exclusión opcional de las 5 canchas del día anterior
    function sortear5ConSemilla(seedInicial, excluidosSet) {
        let seed = seedInicial;
        function randomSeeded() {
            let t = seed += 0x6D2B79F5;
            t = Math.imul(t ^ t >>> 15, t | 1);
            t ^= t + Math.imul(t ^ t >>> 7, t | 61);
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        }
        const copia = [...pool];
        const sel = [];
        let intentos = 0;
        while (sel.length < 5 && copia.length > 0 && intentos < 250) {
            intentos++;
            const idx = Math.floor(randomSeeded() * copia.length);
            const cand = copia[idx];
            if (excluidosSet && excluidosSet.has(claveEstadio(cand)) && copia.length > (5 - sel.length) + excluidosSet.size) {
                continue;
            }
            sel.push(copia.splice(idx, 1)[0]);
        }
        return sel;
    }

    // 5. Azar puro evitando repetir los 5 del día inmediatamente anterior (entra en vigencia el 28/12 para no alterar el reto de hoy 27/12)
    const seedHoy = hoyArg.year * 10000 + hoyArg.month * 100 + hoyArg.day;
    let seleccionados;
    if (seedHoy <= 20261227) {
        seleccionados = sortear5ConSemilla(seedHoy, null);
    } else {
        const utcHoy = Date.UTC(hoyArg.year, hoyArg.month - 1, hoyArg.day);
        const utcInicio = Date.UTC(2026, 11, 27);
        const diasAtras = Math.min(7, Math.max(1, Math.floor((utcHoy - utcInicio) / 86400000)));
        let prevSet = null;
        seleccionados = [];
        for (let off = diasAtras; off >= 0; off--) {
            const dt = new Date(utcHoy - off * 86400000);
            seleccionados = sortear5ConSemilla(seedDesdeUtc(dt), prevSet);
            prevSet = new Set(seleccionados.map(claveEstadio));
        }
    }

    // Retornamos solo los nombres
    return seleccionados.map(e => bscarPropiedad(e, 'Estadio'));
}

async function iniciarRetoDiario() {
    cerrarLobbyEspera(); // Limpiamos por las dudas
    if (!catalogoGlobal.length) {
        showToast('Esperá que cargue el catálogo de estadios...', 'ph-info', 'warning');
        return;
    }

    const idUsuario = getUserId();
    const u = obtenerUsuarioLogueado();
    const miEmail = (u && u.email) ? u.email.trim() : '';
    const miNick = (getPref('ev_custom_nick', '') || (u ? u.name.split(' ')[0] : '')).trim();

    const fechaHoy = (typeof obtenerFechaArgentina === 'function')
        ? obtenerFechaArgentina(0)
        : (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
    const storageKey = 'ev_reto_diario_fecha_' + idUsuario;

    // 1. Verificación rápida local en disco
    const ultimoRetoJugado = localStorage.getItem(storageKey);
    if (ultimoRetoJugado === fechaHoy) {
        showToast("¡Ya completaste el reto de hoy! Volvé mañana. ⏳", "ph-calendar-check", "warning");
        return;
    }

    // 2. 🛡️ Verificación en la nube: solo consultamos si tiene apodo personalizado (evita colisiones por nombre de pila genérico como "Juan") y validamos igualdad exacta tras ilike
    const nickPersonalizadoDiario = getPref('ev_custom_nick', '').trim();
    if (supabaseClient && nickPersonalizadoDiario && nickPersonalizadoDiario !== 'Invitado' && nickPersonalizadoDiario !== 'Jugador') {
        try {
            const { data: yaJugoNube, error } = await supabaseClient
                .from('ranking')
                .select('id, nombre, puntaje')
                .eq('juego', 'diario_' + fechaHoy)
                .ilike('nombre', nickPersonalizadoDiario)
                .limit(20);

            const filaExactaDiario = (!error && Array.isArray(yaJugoNube))
                ? yaJugoNube.find(r => (r.nombre || '').trim().toLowerCase() === nickPersonalizadoDiario.toLowerCase())
                : null;

            if (filaExactaDiario) {
                // Guarda la marca local para que la próxima ni siquiera tenga que consultar a internet
                localStorage.setItem(storageKey, fechaHoy);
                const resKey = 'ev_reto_diario_res_' + idUsuario;
                try {
                    const prevRes = JSON.parse(localStorage.getItem(resKey) || 'null');
                    if (!prevRes || prevRes.fecha !== fechaHoy) {
                        localStorage.setItem(resKey, JSON.stringify({
                            fecha: fechaHoy,
                            total: Number(filaExactaDiario.puntaje) || 0,
                            rondas: []
                        }));
                    }
                } catch (_) {}
                if (typeof renderizarCajasRetoDiarioHubV2 === 'function') {
                    renderizarCajasRetoDiarioHubV2(idUsuario, fechaHoy, true);
                }
                showToast("¡Ya completaste el reto de hoy desde otro dispositivo! Volvé mañana. ⏳", "ph-calendar-check", "warning");
                return;
            }
        } catch (err) {
            console.warn("Aviso en validación cruzada de reto diario:", err);
        }
    }

    // Configuramos el juego (reseteamos dificultad a 'medio' para que jamás pise maxScore_dificil / Leyenda)
    esModoVersus = false; 
    esModoBot = false;
    esModoDesafioAsincronico = false;
    desafioEsRival = false;
    guessrDificultad = 'medio';
    esModoDiario = true; // 🔥 ACTIVAMOS EL RETO
    
    // Obtenemos los 5 estadios bloqueados de hoy
    estadiosDiariosList = obtenerEstadiosRetoDiario();
    _sg2Sesion.reset();
    _sg2Sesion.iniciar('diario_' + fechaHoy, estadiosDiariosList);

    // Reseteamos marcadores de la partida
    guessrRondaActual = 1;
    guessrPuntosTotales = 0;
    guessrEstadiosJugados = [];
    guessrHistorialRondas = [];
    guessrHistorialCoordenadas = [];
    pendingScore = null;
    pendingScoreType = null;
    
    // Arrancamos
    const tauntsDiario = document.getElementById('taunts-container');
    if (tauntsDiario) tauntsDiario.style.display = 'none';
    const hudDiario = document.querySelector('.guessr-top-hud');
    if (hudDiario) hudDiario.classList.remove('hud-versus-active');
    lanzarRondaGuessr();
}

// TU FUNCIÓN CLÁSICA DE SIEMPRE (Protegiendo el modo solitario y apagando la IA)
function iniciarTrivia(dificultad = null){ 
    cerrarLobbyEspera();
    
    esModoVersus = false; 
    esModoBot = false;
    esModoDiario = false;
    if (dificultad) {
        guessrDificultad = dificultad;
    } else if (!guessrDificultad) {
        guessrDificultad = 'medio';
    }

    const tauntsTrivia = document.getElementById('taunts-container');
    if (tauntsTrivia) tauntsTrivia.style.display = 'none';
    const hudTrivia = document.querySelector('.guessr-top-hud');
    if (hudTrivia) hudTrivia.classList.remove('hud-versus-active');
    
    if (handshakeInterval) clearInterval(handshakeInterval);
    if (versusTimerInterval) clearInterval(versusTimerInterval);
    if (versusTimeoutBusqueda) clearTimeout(versusTimeoutBusqueda);
    if (guessrTimerIndividualInterval) clearInterval(guessrTimerIndividualInterval);
    
    if(!catalogoGlobal.length){showToast('Esperá que cargue el catálogo...','ph-info','danger');return;}
    _sg2Sesion.reset();
    const poolSoloInit = (typeof catalogoGlobal !== 'undefined' && catalogoGlobal.length > 0) ? catalogoGlobal : (typeof estadiosCargados !== 'undefined' ? estadiosCargados : []);
    const estadiosSoloElegidos = _sg2Sesion.seleccionarEstadiosSolo(poolSoloInit);
    if (estadiosSoloElegidos.length === 5) {
        _sg2Sesion.iniciar('guessr_' + (guessrDificultad || 'medio'), estadiosSoloElegidos.map(e => bscarPropiedad(e, 'Estadio')));
    }
    guessrHistorialCoordenadas = [];
    guessrRondaActual=1;guessrPuntosTotales=0;guessrEstadiosJugados=[];guessrHistorialRondas=[];pendingScore=null;pendingScoreType=null;userStats.guessrSeguidas=(userStats.guessrSeguidas||0)+1;guardarStats();lanzarRondaGuessr();
}
window.aplicarTemaMapaGuessr = function() {
    const oscuro = localStorage.getItem('ev_guessr_map_dark') === 'true';
    document.body.classList.toggle('sg2-map-dark', oscuro);
    const btn = document.getElementById('sg2-map-theme-btn');
    const ic = document.getElementById('sg2-map-theme-icon');
    if (ic) ic.className = oscuro ? 'ph-bold ph-sun' : 'ph-bold ph-moon';
    if (btn) btn.title = oscuro ? 'Volver a mapa claro' : 'Cambiar a mapa oscuro';
};

window.toggleTemaMapaGuessr = function(event = null) {
    if (event) {
        if (typeof event.stopPropagation === 'function') event.stopPropagation();
        if (typeof event.preventDefault === 'function') event.preventDefault();
    }
    const nuevo = localStorage.getItem('ev_guessr_map_dark') !== 'true';
    localStorage.setItem('ev_guessr_map_dark', nuevo ? 'true' : 'false');
    window.aplicarTemaMapaGuessr();
    if (typeof reproducirSonido === 'function') {
        try { reproducirSonido('click'); } catch(e) {}
    }
};

window.toggleExpandirMapaGuessr = function(forzarEstado = null, event = null) {
    if (forzarEstado && typeof forzarEstado === 'object' && (forzarEstado instanceof Event || forzarEstado.target)) {
        event = forzarEstado;
        forzarEstado = null;
    }
    if (event) {
        if (typeof event.stopPropagation === 'function') event.stopPropagation();
        if (typeof event.preventDefault === 'function') event.preventDefault();
    }

    const box = document.getElementById('guessr-floating-map-box');
    const icon = document.getElementById('guessr-map-expand-icon');
    const txt = document.getElementById('map-expand-text');
    if (!box) return;

    if (window._sg2HoverLabelTimer) {
        clearTimeout(window._sg2HoverLabelTimer);
        window._sg2HoverLabelTimer = null;
    }

    const esEscritorioHover = typeof window.matchMedia === 'function' &&
        window.matchMedia('(min-width: 769px) and (hover: hover) and (pointer: fine)').matches;
    const cursorEncima = esEscritorioHover && box.matches(':hover');

    let quedoExpandido = false;
    if (forzarEstado !== null) {
        if (forzarEstado) {
            box.classList.remove('collapsed');
            box.classList.add('pinned', 'expanded');
            quedoExpandido = true;
        } else {
            box.classList.remove('pinned', 'expanded');
            // Al resetear a chico, solo bloqueamos :hover con .collapsed si el cursor ya está encima en PC
            if (cursorEncima) box.classList.add('collapsed');
            else box.classList.remove('collapsed');
            quedoExpandido = false;
        }
    } else {
        const expandidoPorClase = box.classList.contains('expanded') || box.classList.contains('pinned');
        // En PC solo consideramos que el hover ya lo expandió si realmente superó la mitad del despliegue (o ya dice Contraer)
        const expandidoPorHoverPC = cursorEncima && !box.classList.contains('collapsed') &&
            (box.offsetWidth >= 420 || box.offsetHeight >= 310);
        const estaActualmenteExpandido = expandidoPorClase || expandidoPorHoverPC;

        if (estaActualmenteExpandido) {
            box.classList.remove('pinned', 'expanded');
            if (esEscritorioHover) box.classList.add('collapsed');
            else box.classList.remove('collapsed');
            quedoExpandido = false;
        } else {
            box.classList.remove('collapsed');
            box.classList.add('pinned', 'expanded');
            quedoExpandido = true;
        }
    }
    // Forzar recálculo inmediato para iniciar la transición CSS sin demora en Chrome/Blink
    void box.offsetWidth;

    const gameUiMap = document.getElementById('game-ui');
    const modalCardMap = document.getElementById('modal-card');
    if (gameUiMap) gameUiMap.classList.toggle('sg2-map-expanded', quedoExpandido);
    if (modalCardMap) modalCardMap.classList.toggle('sg2-map-expanded', quedoExpandido);

    if (icon) icon.className = quedoExpandido ? 'ph-bold ph-arrows-in-simple' : 'ph-bold ph-arrows-out-simple';
    if (txt) txt.textContent = quedoExpandido ? 'Contraer' : 'Expandir';
    if (window._sg2MapSyncTimer) clearTimeout(window._sg2MapSyncTimer);
    window._sg2MapSyncTimer = setTimeout(() => {
        window._sg2MapSyncTimer = null;
        const mc = document.getElementById('map-guess-container');
        if (mc && (mc.offsetWidth !== window._sg2LastMapW || mc.offsetHeight !== window._sg2LastMapH)) {
            if (typeof sincronizarEncuadreMapaGuessr === 'function') sincronizarEncuadreMapaGuessr();
        }
    }, 240);
};

function sincronizarEncuadreMapaGuessr() {
    if (!guessrMapInstance || window._sg2FittingReveal) return;
    const mc = document.getElementById('map-guess-container');
    if (mc) {
        window._sg2LastMapW = mc.offsetWidth;
        window._sg2LastMapH = mc.offsetHeight;
    }
    const esMovil = window.innerWidth <= 768;
    const sinInteraccion = !window._sg2MapaMovidoPorUsuario && !guessrUserMarker;

    let targetCenter;
    let targetZoom = guessrMapInstance.getZoom();
    if (sinInteraccion) {
        if (esMovil) {
            targetCenter = [14, -24];
            targetZoom = 1.5;
        } else {
            // Encuadre completo único en PC (tanto en reposo como desplegado): 0 saltos de zoom o centro
            targetCenter = [18, -12];
            targetZoom = 1.15;
        }
    } else {
        targetCenter = window._sg2AnchorCenter || guessrMapInstance.getCenter();
    }

    window._sg2SyncingSize = true;
    try {
        guessrMapInstance.invalidateSize({ animate: false, pan: false });
        guessrMapInstance.setView(targetCenter, targetZoom, { animate: false });
    } finally {
        window._sg2SyncingSize = false;
    }
}
window.seleccionarDificultadGuessr = function(diff, btn) {
    guessrDificultad = diff;
    document.querySelectorAll('.diff-pill-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
};
// MOTOR DEL GUESSR ADAPTADO (Y CON EL TYPO TOTALMENTE REPARADO)
function lanzarRondaGuessr(){
window._sg2SoloAdvancing = false;
    if (esModoVersus) {
        if (versusBufferVotosRival && versusBufferVotosRival[guessrRondaActual]) {
            const votoPendiente = versusBufferVotosRival[guessrRondaActual];
            delete versusBufferVotosRival[guessrRondaActual];
            rivalGuessConfirmado = true;
            rivalDataRonda = votoPendiente;
            setTimeout(() => {
                if (esModoVersus && versusPartidaEnCurso && !miGuessConfirmado && rivalGuessConfirmado && !resultadosRondaMostrados) {
                    showToast("⚠️ ¡Tu rival ya arriesgó! Tenés 15 segundos para confirmar tu pin.", "ph-timer", "danger");
                    iniciarCuentaRegresivaVersus();
                }
            }, 450);
        }
    }
    if (!esModoVersus) {
        if (typeof resetearEscudoAntiPestanaSolo === 'function') {
            resetearEscudoAntiPestanaSolo(guessrRondaActual > 1);
        }
        guessrSoloPartidaEnCurso = true;
        guessrSoloRondaConfirmada = false;
    }
const idPartida = getUserId();
localStorage.setItem('ev_primera_partida_iniciada_' + idPartida, 'true');
localStorage.setItem('ev_primera_partida_iniciada_global', 'true');

// 🎯 TRACKING GA4: Partida Iniciada (Para métricas de anunciantes)
if (guessrRondaActual === 1 && typeof window.trackEvento === 'function') {
    const modoInicio = esModoVersus ? '1v1_versus' : (esModoDiario ? 'reto_diario' : ('individual_' + (guessrDificultad || 'medio')));
    window.trackEvento('partida_iniciada', { modo: modoInicio });
}

const poolActual = (typeof catalogoGlobal !== 'undefined' && catalogoGlobal.length > 0) ? catalogoGlobal : (typeof estadiosCargados !== 'undefined' ? estadiosCargados : []);
const disp=poolActual.filter(f=>{const l=bscarPropiedad(f,'Link del Video').toString().trim();return(l.includes('youtube.com')||l.includes('youtu.be'))&&bscarPropiedad(f,'Latitud').toString().trim()!==''&&bscarPropiedad(f,'Longitud').toString().trim()!==''&&!guessrEstadiosJugados.includes(bscarPropiedad(f,'Estadio'));});

// === REEMPLAZA DESDE ACÁ ===
    if (esModoVersus) {
        const nombreEstadioOficial = versusEstadios[guessrRondaActual - 1];
        const targetNorm = String(nombreEstadioOficial || '').trim().toLowerCase();
        guessrEstadioCorrecto = poolActual.find(e => String(bscarPropiedad(e, 'Estadio') || '').trim().toLowerCase() === targetNorm);
        if (!guessrEstadioCorrecto && Array.isArray(versusEstadiosMeta) && versusEstadiosMeta.length >= guessrRondaActual) {
            guessrEstadioCorrecto = versusEstadiosMeta.find(e => String(bscarPropiedad(e, 'Estadio') || '').trim().toLowerCase() === targetNorm) || versusEstadiosMeta[guessrRondaActual - 1];
        }

        if (!guessrEstadioCorrecto) {
            showToast("Error al cargar el estadio del versus 🚨", "ph-warning-circle", "danger");
            cerrarModalVideo();
            return;
        }
        guessrEstadiosJugados.push(nombreEstadioOficial);
        const taunts = document.getElementById('taunts-container');
        if (taunts) taunts.style.display = 'flex';
        
    } else if (esModoDiario) {
        // 🌍 LÓGICA NUEVA: RETO DIARIO
        const nombreEstadioDiario = estadiosDiariosList[guessrRondaActual - 1];
        guessrEstadioCorrecto = poolActual.find(e => bscarPropiedad(e, 'Estadio') === nombreEstadioDiario);
        if (!guessrEstadioCorrecto) {
            showToast("Error al cargar el estadio del reto diario 🚨", "ph-warning-circle", "danger");
            cerrarModalVideo();
            return;
        }
        guessrEstadiosJugados.push(nombreEstadioDiario);
        const taunts = document.getElementById('taunts-container');
        if (taunts) taunts.style.display = 'none';

    } else if (esModoDesafioAsincronico && desafioAsincronicoActivo) {
        // ⏳ LÓGICA DESAFÍO 24 HORAS (CREADOR O RIVAL)
        const nombreEstadioDesafio = (desafioAsincronicoActivo.estadios || [])[guessrRondaActual - 1];
        guessrEstadioCorrecto = poolActual.find(e => bscarPropiedad(e, 'Estadio') === nombreEstadioDesafio);
        if (!guessrEstadioCorrecto) {
            showToast("Error al cargar estadio del desafío 🚨", "ph-warning-circle", "danger");
            cerrarModalVideo();
            return;
        }
        guessrEstadiosJugados.push(nombreEstadioDesafio);
        const taunts = document.getElementById('taunts-container');
        if (taunts) taunts.style.display = 'none';

    } else {
        // LÓGICA CLÁSICA: MODO INDIVIDUAL ALEATORIO (con lista pre-armada para sesión verificada)
        const preElegidoSolo = _sg2Sesion.obtenerEstadioSolo(guessrRondaActual - 1);
        if (preElegidoSolo && !guessrEstadiosJugados.includes(bscarPropiedad(preElegidoSolo, 'Estadio'))) {
            guessrEstadioCorrecto = preElegidoSolo;
        } else {
            if(!disp.length){showToast('¡Completaste todas las ubicaciones!');cerrarModalVideo();return;}
            guessrEstadioCorrecto=disp[Math.floor(Math.random()*disp.length)];
        }
        guessrEstadiosJugados.push(bscarPropiedad(guessrEstadioCorrecto,'Estadio'));
        const taunts = document.getElementById('taunts-container');
        if (taunts) taunts.style.display = 'none';
    }

    guessrSelectedLatLng=null;actualizarDotsProgreso();
    if (typeof ocultarRevealRondaV2 === 'function') ocultarRevealRondaV2();
    const mcRound = document.getElementById('modal-card');
    if (mcRound) mcRound.classList.remove('sg2-round-resolved', 'sg2-pressure-active', 'sg2-endgame-wide', 'sg2-leyenda-active', 'sg2-versus-active');
    if (Array.isArray(window._sg2ExtraMapLayers)) { window._sg2ExtraMapLayers.forEach(l => { try { if (l && l.remove) l.remove(); } catch(e) {} }); window._sg2ExtraMapLayers = []; }
    const coordPillInit = document.getElementById('sg2-coord-pill');
    if (coordPillInit) coordPillInit.textContent = 'Sin pin';
    const hintOverlay=document.getElementById('map-hint-overlay');if(hintOverlay)hintOverlay.style.opacity='1';

    // 💡 PISTAS EN MODO PROMESA CON TARJETA DESPLEGABLE (PAÍS, CAPACIDAD Y TRIVIA)
    const hintsBox = document.getElementById('guessr-hud-hints');
    const versusHints = document.getElementById('versus-hud-hints');
    if (guessrDificultad === 'facil' && !esModoDiario) {
        const paisEstadio = bscarPropiedad(guessrEstadioCorrecto, 'País') || 'Internacional';
        const capEstadio = String(bscarPropiedad(guessrEstadioCorrecto, 'Capacidad')).replace(/[^0-9]/g, '');
        const capTexto = capEstadio ? `${parseInt(capEstadio).toLocaleString('es-AR')}` : 'N/D';
        const triviaEstadio = (bscarPropiedad(guessrEstadioCorrecto, 'Dato Curioso') || '¡Este estadio esconde grandes historias del fútbol mundial!').replace(/'/g, "\u2019").replace(/"/g, "\u201C");

        const hintsHtml = `
            <button type="button" class="guessr-hint-btn" onclick="toggleGuessrHintBalloon(event)" title="Ver pistas de Promesa">
                <i class="ph-fill ph-lightbulb"></i>
                <span>Ayuda (Promesa)</span>
            </button>
            <div class="guessr-hint-balloon" onclick="event.stopPropagation()">
                <div class="sg2-hint-kv-grid">
                    <div class="sg2-hint-kv"><i class="ph-bold ph-globe-hemisphere-west" style="color:#38bdf8;"></i> País: <b>${sanitizarHTML(paisEstadio)}</b></div>
                    <div class="sg2-hint-kv"><i class="ph-bold ph-users" style="color:#38bdf8;"></i> Cap: <b>${capTexto}</b></div>
                </div>
                <div class="guessr-hint-trivia">
                    <b style="color:#7dd3fc; display:block; margin-bottom:3px;"><i class="ph-bold ph-sparkle"></i> Trivia:</b>
                    ${sanitizarHTML(triviaEstadio)}
                </div>
            </div>
        `;
        if (hintsBox) {
            hintsBox.innerHTML = hintsHtml;
            if (!esModoVersus) hintsBox.style.setProperty('display', 'inline-flex', 'important');
        }
        if (versusHints) {
            versusHints.innerHTML = hintsHtml;
            if (esModoVersus) versusHints.style.setProperty('display', 'inline-flex', 'important');
        }
    } else {
        if (hintsBox) { hintsBox.style.setProperty('display', 'none', 'important'); hintsBox.innerHTML = ''; }
        if (versusHints) { versusHints.style.setProperty('display', 'none', 'important'); versusHints.innerHTML = ''; }
    }

    // ⏱️ CONTRARRELOJ EN MODO DIFÍCIL / LEYENDA (45s)
    if (guessrTimerIndividualInterval) clearInterval(guessrTimerIndividualInterval);
    if (guessrDificultad === 'dificil' && !esModoDiario) {
        guessrTiempoRestanteIndividual = 45;
    }

    // Scoreboard en vivo para 1v1 o HUD clásico para Solitario / Reto Diario
    if (esModoVersus) {
        renderizarScoreboardVersus();
        const taunts = document.getElementById('taunts-container');
        if (taunts) taunts.style.display = 'inline-flex';
    } else {
        const sb = document.getElementById('versus-live-scoreboard');
        if (sb) sb.style.display = 'none';
        const gt = document.getElementById('game-title');
        if (gt) gt.style.display = 'none';
        const taunts = document.getElementById('taunts-container');
        if (taunts) taunts.style.display = 'none';
        const hud = document.querySelector('.guessr-top-hud');
        if (hud) hud.classList.remove('hud-versus-active');
        const gameUi = document.getElementById('game-ui');
        if (gameUi) gameUi.classList.remove('versus-active');
        actualizarHUDSoloGuessr();
    }

if (guessrDificultad === 'dificil' && !esModoDiario) {
    if (!esModoVersus) {
        actualizarHUDSoloGuessr();
    } else {
        const timerBadge = document.getElementById('versus-timer-badge');
        const timerVal = document.getElementById('versus-timer-val');
        if (timerBadge) timerBadge.style.setProperty('display', 'inline-flex', 'important');
        if (timerVal) timerVal.textContent = guessrTiempoRestanteIndividual + 's';
    }
    
    guessrTimerIndividualInterval = setInterval(() => {
        guessrTiempoRestanteIndividual--;
        const isUrgent = guessrTiempoRestanteIndividual <= 5 && guessrTiempoRestanteIndividual > 0;
        if (isUrgent && typeof reproducirSonido === 'function') {
            reproducirSonido('reloj');
        }

        const timerVal = document.getElementById('hud-timer-val');
        const timerBadge = document.getElementById('hud-timer-badge');
        const timerFill = document.getElementById('sg2-timer-fill');
        const vTimerVal = document.getElementById('versus-timer-val');
        const vTimerBadge = document.getElementById('versus-timer-badge');
        if (timerVal) timerVal.textContent = guessrTiempoRestanteIndividual + 's';
        if (timerBadge) timerBadge.classList.toggle('timer-urgent-pulse', isUrgent);
        if (timerFill) timerFill.style.width = Math.max(0, (guessrTiempoRestanteIndividual / 45) * 100) + '%';
        if (vTimerVal) vTimerVal.textContent = guessrTiempoRestanteIndividual + 's';
        if (vTimerBadge) vTimerBadge.classList.toggle('timer-urgent-pulse', isUrgent);
        
        if (guessrTiempoRestanteIndividual <= 0) {
            clearInterval(guessrTimerIndividualInterval);
            showToast("⏱️ ¡Tiempo agotado en modo Leyenda!", "ph-clock", "danger");
            if (!guessrSelectedLatLng) guessrSelectedLatLng = { lat: 0, lng: 0 };
            if (esModoVersus) confirmarArriesgoLocalVersus();
            else procesarArriesgoGuessr();
        }
    }, 1000);
} else if (!esModoVersus) {
    actualizarHUDSoloGuessr();
}
const btn=document.getElementById('game-action-btn');btn.style.background='';btn.style.color='';btn.style.boxShadow='';btn.style.border='';btn.style.borderTop='';btn.innerHTML=`<i class="ph-duotone ph-map-pin"></i> Clavá un pin en el mapa`;btn.className="btn-3d secondary";btn.style.width="100%";btn.disabled=true;btn.setAttribute('data-estado','juego');btn.onclick=()=>btn.getAttribute('data-estado')==='juego'?procesarArriesgoGuessr():avanzarDeRondaGuessr();
abrirModalVideo(null,bscarPropiedad(guessrEstadioCorrecto,'Link del Video').trim(),true);
// PEGAR ESTO REEMPLAZANDO EL SETTIMEOUT(..., 600) DE lanzarRondaGuessr:
    // Contraemos el mapa al inicio de cada ronda y aplicamos tema del mapa (claro por defecto)
    if (typeof aplicarTemaMapaGuessr === 'function') aplicarTemaMapaGuessr();
    if (typeof toggleExpandirMapaGuessr === 'function') toggleExpandirMapaGuessr(false);

    setTimeout(() => {
        if (guessrMapInstance) guessrMapInstance.remove();
        const mapContainer = document.getElementById('map-guess-container');
        if (!mapContainer) return;

        const esMovilInit = window.innerWidth <= 768;
        const centroInicial = esMovilInit ? [14, -24] : [18, -12];
        const zoomInicial = esMovilInit ? 1.5 : 1.15;
        window._sg2MapaMovidoPorUsuario = false;
        window._sg2AnchorCenter = centroInicial;
        window._sg2LastMapW = mapContainer.offsetWidth;
        window._sg2LastMapH = mapContainer.offsetHeight;
        guessrMapInstance = L.map(mapContainer, {
            attributionControl: false,
            zoomControl: false,
            preferCanvas: true,
            fadeAnimation: true,
            zoomAnimation: true,
            zoomSnap: 0.05,
            zoomDelta: 0.75,
            minZoom: esMovilInit ? 1.5 : 1.0,
            worldCopyJump: true,
            maxBounds: [[-64, -1800], [76, 1800]],
            maxBoundsViscosity: 0.9
        }).setView(centroInicial, zoomInicial);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 18,
            keepBuffer: 4,
            updateWhenZooming: false
        }).addTo(guessrMapInstance);

        guessrMapInstance.on('dragstart', () => { window._sg2MapaMovidoPorUsuario = true; });
        guessrMapInstance.on('moveend zoomend', () => {
            if (!window._sg2SyncingSize && guessrMapInstance) {
                window._sg2AnchorCenter = guessrMapInstance.getCenter();
            }
        });
        const marcarZoomUsuario = () => { window._sg2MapaMovidoPorUsuario = true; };
        mapContainer.addEventListener('wheel', marcarZoomUsuario, { passive: true });
        mapContainer.addEventListener('touchstart', (ev) => {
            if (ev.touches && ev.touches.length >= 2) window._sg2MapaMovidoPorUsuario = true;
        }, { passive: true });
        
        guessrMapInstance.on('click', e => {
            if (btn.getAttribute('data-estado') === 'resultado' || btn.getAttribute('data-estado') === 'procesando') return;
            guessrSelectedLatLng = e.latlng;
            const sg2UserIc = L.divIcon({ className: '', html: '<div class="sg2-pin-user"></div>', iconSize: [22, 22], iconAnchor: [11, 22] });
            if (guessrUserMarker) guessrUserMarker.setLatLng(guessrSelectedLatLng);
            else guessrUserMarker = L.marker(guessrSelectedLatLng, { icon: sg2UserIc }).addTo(guessrMapInstance);
            if (typeof reproducirSonido === 'function') reproducirSonido('pin');
            const hint = document.getElementById('map-hint-overlay');
            if (hint) hint.style.opacity = '0';
            const coordPill = document.getElementById('sg2-coord-pill');
            if (coordPill) {
                const latH = guessrSelectedLatLng.lat >= 0 ? 'N' : 'S';
                const lngH = guessrSelectedLatLng.lng >= 0 ? 'E' : 'O';
                coordPill.textContent = `${Math.abs(guessrSelectedLatLng.lat).toFixed(2)}°${latH} · ${Math.abs(guessrSelectedLatLng.lng).toFixed(2)}°${lngH}`;
            }
            btn.innerHTML = `<i class="ph-fill ph-map-pin" style="color:#34d399;"></i> CONFIRMAR UBICACIÓN`;
            btn.className = "btn-3d primary";
            btn.disabled = false;
        });

        if (!window._guessrMapResizeObs) {
            window._sg2ResizeDebounce = null;
            window._guessrMapResizeObs = new ResizeObserver(() => {
                if (!guessrMapInstance || window._sg2FittingReveal) return;
                const mc = document.getElementById('map-guess-container');
                if (mc && mc.offsetWidth === window._sg2LastMapW && mc.offsetHeight === window._sg2LastMapH) return;
                if (window._sg2ResizeDebounce) clearTimeout(window._sg2ResizeDebounce);
                window._sg2ResizeDebounce = setTimeout(() => {
                    window._sg2ResizeDebounce = null;
                    if (guessrMapInstance && !window._sg2FittingReveal) {
                        sincronizarEncuadreMapaGuessr();
                    }
                }, 120);
            });
            window._guessrMapResizeObs.observe(mapContainer);
        }

        const mapBox = document.getElementById('guessr-floating-map-box');
        if (mapBox && !mapBox.dataset.leaveBound) {
            mapBox.dataset.leaveBound = "true";
            mapBox.addEventListener('transitionend', (ev) => {
                if (ev.target !== mapBox) return;
                if (ev.propertyName !== 'width' && ev.propertyName !== 'height') return;
                const mc = document.getElementById('map-guess-container');
                if (mc && mc.offsetWidth === window._sg2LastMapW && mc.offsetHeight === window._sg2LastMapH) return;
                if (window._sg2ResizeDebounce) {
                    clearTimeout(window._sg2ResizeDebounce);
                    window._sg2ResizeDebounce = null;
                }
                if (window._sg2MapSyncTimer) {
                    clearTimeout(window._sg2MapSyncTimer);
                    window._sg2MapSyncTimer = null;
                }
                if (guessrMapInstance && !window._sg2FittingReveal) {
                    sincronizarEncuadreMapaGuessr();
                }
            });
            const soportaHoverPC = () => typeof window.matchMedia === 'function' &&
                window.matchMedia('(min-width: 769px) and (hover: hover) and (pointer: fine)').matches;
            mapBox.addEventListener('mouseenter', () => {
                if (!soportaHoverPC()) return;
                if (window._sg2HoverLabelTimer) clearTimeout(window._sg2HoverLabelTimer);
                if (!mapBox.classList.contains('collapsed')) {
                    window._sg2HoverLabelTimer = setTimeout(() => {
                        window._sg2HoverLabelTimer = null;
                        if (!mapBox.classList.contains('collapsed') && mapBox.matches(':hover')) {
                            const icon = document.getElementById('guessr-map-expand-icon');
                            const txt = document.getElementById('map-expand-text');
                            if (icon) icon.className = 'ph-bold ph-arrows-in-simple';
                            if (txt) txt.textContent = 'Contraer';
                        }
                    }, 140);
                }
            });
            mapBox.addEventListener('mouseleave', () => {
                if (!soportaHoverPC()) return;
                if (window._sg2HoverLabelTimer) {
                    clearTimeout(window._sg2HoverLabelTimer);
                    window._sg2HoverLabelTimer = null;
                }
                mapBox.classList.remove('collapsed');
                if (!mapBox.classList.contains('pinned') && !mapBox.classList.contains('expanded')) {
                    const icon = document.getElementById('guessr-map-expand-icon');
                    const txt = document.getElementById('map-expand-text');
                    if (icon) icon.className = 'ph-bold ph-arrows-out-simple';
                    if (txt) txt.textContent = 'Expandir';
                }
            });
        }

    }, 300);
// 🤖 CONFIGURACIÓN DE INICIATIVA DEL BOT (Arriesga de forma autónoma entre 20 y 30 segundos)
    if (esModoBot) {
        if (botAntesTimer) clearTimeout(botAntesTimer);
        botAntesTimer = setTimeout(() => {
            ejecutarVotoBotDinamico();
        }, 20000 + Math.random() * 10000);
    }
}

async function procesarArriesgoGuessr(){
if (esModoVersus) {
    await confirmarArriesgoLocalVersus();
    return;
}

const btn=document.getElementById('game-action-btn');if(btn.getAttribute('data-estado')==='procesando'||btn.getAttribute('data-estado')==='resultado')return;btn.setAttribute('data-estado','procesando');btn.disabled=true;
guessrSoloRondaConfirmada = true;
if (typeof resetearEscudoAntiPestanaSolo === 'function') resetearEscudoAntiPestanaSolo(true);
if (guessrTimerIndividualInterval) clearInterval(guessrTimerIndividualInterval);

let tLat=parseFloat(String(bscarPropiedad(guessrEstadioCorrecto,'Latitud')).trim().replace(',','.')),tLng=parseFloat(String(bscarPropiedad(guessrEstadioCorrecto,'Longitud')).trim().replace(',','.'));
let dist = 0;
let pts = 0;

const nombreEstadio = bscarPropiedad(guessrEstadioCorrecto, 'Estadio');
if (!guessrSelectedLatLng) guessrSelectedLatLng = { lat: 0, lng: 0 };
if (!guessrUserMarker && guessrMapInstance) {
    try {
        const sg2FallbackIc = L.divIcon({ className: '', html: '<div class="sg2-pin-user"></div>', iconSize: [22, 22], iconAnchor: [11, 22] });
        guessrUserMarker = L.marker(guessrSelectedLatLng, { icon: sg2FallbackIc }).addTo(guessrMapInstance);
    } catch(e) {}
}
document.querySelectorAll('.guessr-hint-balloon.active').forEach(b => b.classList.remove('active'));
const mhSolo = document.getElementById('map-hint-overlay');
if (mhSolo) mhSolo.style.opacity = '0';
const latUsuario = guessrSelectedLatLng.lat;
const lngUsuario = guessrSelectedLatLng.lng;

// 🛡️ Validación en servidor por sesión verificada (con fallback retrocompatible a calcular_puntaje_tiro)
if (supabaseClient) {
    try {
        let resCalculo = !esModoDesafioAsincronico
            ? await _sg2Sesion.registrarTiro(guessrRondaActual, latUsuario, lngUsuario)
            : null;
        let error = null;
        if (!resCalculo) {
            const rpcRes = await supabaseClient.rpc('calcular_puntaje_tiro', {
                p_estadio: nombreEstadio,
                p_lat: latUsuario,
                p_lng: lngUsuario
            });
            resCalculo = rpcRes.data;
            error = rpcRes.error;
        }

        const rpcDist = resCalculo ? Number(resCalculo.distancia) : NaN;
        const rpcLat = resCalculo ? Number(resCalculo.lat_real) : 0;
        const rpcLng = resCalculo ? Number(resCalculo.lng_real) : 0;
        const rpcValido = !error && resCalculo &&
            Number.isFinite(rpcDist) && rpcDist >= 0 && rpcDist < 25000 &&
            !(rpcLat === 0 && rpcLng === 0);

        const esTimeoutCeroSolo = (latUsuario === 0 && lngUsuario === 0);
        if (rpcValido) {
            dist = rpcDist;
            pts = esTimeoutCeroSolo ? 0 : Math.max(0, Math.min(5000, Number(resCalculo.puntos) || 0));
            if (Number.isFinite(rpcLat) && Number.isFinite(rpcLng) && !(rpcLat === 0 && rpcLng === 0)) {
                tLat = rpcLat;
                tLng = rpcLng;
            }
        } else {
            dist = calcularDistanciaHaversine(latUsuario, lngUsuario, tLat, tLng);
            pts = (esTimeoutCeroSolo || isNaN(dist)) ? 0 : Math.max(0, Math.round(5000 * Math.pow(Math.E, -dist / 1200)));
        }
    } catch (e) {
        dist = calcularDistanciaHaversine(latUsuario, lngUsuario, tLat, tLng);
        pts = ((latUsuario === 0 && lngUsuario === 0) || isNaN(dist)) ? 0 : Math.max(0, Math.round(5000 * Math.pow(Math.E, -dist / 1200)));
    }
} else {
    dist = calcularDistanciaHaversine(latUsuario, lngUsuario, tLat, tLng);
    pts = ((latUsuario === 0 && lngUsuario === 0) || isNaN(dist)) ? 0 : Math.max(0, Math.round(5000 * Math.pow(Math.E, -dist / 1200)));
}

// 🛡️ Si el usuario cerró el modal mientras el RPC estaba en vuelo, abortamos limpio sin crashear sobre guessrMapInstance null
if (!guessrSoloPartidaEnCurso || !guessrMapInstance) return;

guessrPuntosTotales += pts;
const rondaDataObj = {
    ronda: guessrRondaActual,
    estadio: bscarPropiedad(guessrEstadioCorrecto, 'Estadio'),
    club: bscarPropiedad(guessrEstadioCorrecto, 'Club'),
    pais: bscarPropiedad(guessrEstadioCorrecto, 'País') || '',
    capacidad: bscarPropiedad(guessrEstadioCorrecto, 'Capacidad') || '',
    foto: bscarPropiedad(guessrEstadioCorrecto, 'Foto') || '',
    lat: tLat,
    lng: tLng,
    distancia: dist,
    puntos: pts
};
guessrHistorialRondas.push(rondaDataObj);
if (esModoDesafioAsincronico) {
    desafioRondasDetalle.push(rondaDataObj);
}
// 👇 AGREGAMOS ESTE BLOQUE PARA GUARDAR EL TIRO CRUDO 👇
guessrHistorialCoordenadas.push({
    estadio: bscarPropiedad(guessrEstadioCorrecto, 'Estadio'),
    lat: guessrSelectedLatLng.lat,
    lng: guessrSelectedLatLng.lng
});
// 👆 FIN DEL BLOQUE 👇
if(!isNaN(dist)&&dist<5)userStats.medallaLocalista=true;if(!isNaN(dist)&&dist<1)userStats.guessrUnKm=true;if(typeof registrarTiroGuessrRadarYMision==='function')registrarTiroGuessrRadarYMision(guessrEstadioCorrecto,dist,pts);actualizarDotsProgreso();

const modalCardSolo = document.getElementById('modal-card');

window._sg2ExtraMapLayers = window._sg2ExtraMapLayers || [];
const targetIcSolo = L.divIcon({ className: '', html: '<div class="sg2-pin-target">★</div>', iconSize: [28, 28], iconAnchor: [14, 14] });
guessrTargetMarker = L.marker([tLat, tLng], { icon: targetIcSolo }).addTo(guessrMapInstance);
const radarSolo = L.circle([tLat, tLng], { radius: 420, color: '#fbbf24', fillColor: '#fbbf24', fillOpacity: 0.14, weight: 1.5 }).addTo(guessrMapInstance);
guessrPolyline = L.polyline([[guessrSelectedLatLng.lat, guessrSelectedLatLng.lng], [tLat, tLng]], { color: '#059669', weight: 3.5, dashArray: '6,6' }).addTo(guessrMapInstance);

const distT = isNaN(dist) ? '?' : (dist < 1 ? `${Math.round(dist * 1000)} m` : `${dist.toFixed(1)} km`);
const midLatSolo = (guessrSelectedLatLng.lat + tLat) / 2;
const midLngSolo = (guessrSelectedLatLng.lng + tLng) / 2;
const distPillSolo = L.marker([midLatSolo, midLngSolo], {
    icon: L.divIcon({ className: '', html: `<div class="sg2-map-dist-pill">🎯 ${distT} · +${pts.toLocaleString('es-AR')} PTS</div>`, iconSize: [176, 24], iconAnchor: [88, -6] }),
    interactive: false
}).addTo(guessrMapInstance);
window._sg2ExtraMapLayers.push(radarSolo, distPillSolo);

let marcasParaEncuadrar = [guessrTargetMarker];
if (guessrUserMarker) marcasParaEncuadrar.push(guessrUserMarker);

actualizarHUDSoloGuessr();

let segsRestantes = SG2_REVEAL_SEGUNDOS;
if (typeof renderizarRevealRondaV2 === 'function') {
    renderizarRevealRondaV2({
        es1v1: false,
        estadioObj: guessrEstadioCorrecto,
        dist: dist,
        pts: pts,
        segsRestantes: segsRestantes
    });
}
if (modalCardSolo) modalCardSolo.classList.add('sg2-round-resolved');

// Encuadre atómico en una sola pasada (cero tironeos ni saltos a los 180ms)
(() => {
    if (!guessrMapInstance) return;
    const mapEl = document.getElementById('map-guess-container');
    window._sg2FittingReveal = true;
    clearTimeout(window._sg2FitLockTimer);
    window._sg2FitLockTimer = setTimeout(() => { window._sg2FittingReveal = false; }, 220);

    const aplicar = () => {
        if (!guessrMapInstance) return;
        try {
            guessrMapInstance.invalidateSize({ animate: false, pan: false });
            const esMob = window.innerWidth <= 768;
            guessrMapInstance.fitBounds(L.featureGroup(marcasParaEncuadrar).getBounds(), {
                paddingTopLeft: esMob ? [36, 86] : [70, 102],
                paddingBottomRight: esMob ? [36, 44] : [70, 56],
                maxZoom: 14,
                animate: false
            });
        } catch(e) {}
    };

    aplicar();
    const prevW = mapEl ? mapEl.clientWidth : 0;
    const prevH = mapEl ? mapEl.clientHeight : 0;
    requestAnimationFrame(() => {
        if (!mapEl) return;
        if (Math.abs(mapEl.clientWidth - prevW) > 2 || Math.abs(mapEl.clientHeight - prevH) > 2) {
            aplicar();
        }
    });
})();

dispararJuicinessRonda(dist);
btn.setAttribute('data-estado', 'resultado');
btn.disabled = false;

// ⏱️ AUTO-AVANCE A LOS 10 SEGUNDOS (Pasando sola o tocando el botón de la placa en cualquier momento)
if (window.guessrSoloAdvanceTimeout) clearTimeout(window.guessrSoloAdvanceTimeout);
if (window.guessrSoloCountdownInterval) clearInterval(window.guessrSoloCountdownInterval);

window.guessrSoloCountdownInterval = setInterval(() => {
    segsRestantes--;
    const revCount = document.getElementById('sg2-reveal-countdown');
    if (revCount && segsRestantes >= 0) revCount.textContent = Math.max(0, segsRestantes) + 's';
    if (segsRestantes <= 0) {
        clearInterval(window.guessrSoloCountdownInterval);
        window.guessrSoloCountdownInterval = null;
    }
}, 1000);

window.guessrSoloAdvanceTimeout = setTimeout(() => {
    if (window.guessrSoloCountdownInterval) {
        clearInterval(window.guessrSoloCountdownInterval);
        window.guessrSoloCountdownInterval = null;
    }
    window.guessrSoloAdvanceTimeout = null;
    avanzarDeRondaGuessr();
}, (SG2_REVEAL_SEGUNDOS * 1000) + 200);
}

function avanzarDeRondaGuessr(){
    if (window._sg2SoloAdvancing) return;
    window._sg2SoloAdvancing = true;
    if (window.guessrSoloAdvanceTimeout) clearTimeout(window.guessrSoloAdvanceTimeout);
    if (window.guessrSoloCountdownInterval) clearInterval(window.guessrSoloCountdownInterval);
    window.guessrSoloAdvanceTimeout = null;
    window.guessrSoloCountdownInterval = null;

    document.querySelectorAll('.stamp-badge, #versus-next-round-banner, .taunt-arcade-burst, .sg2-emote-toast').forEach(el => { try { el.remove(); } catch(e) {} });
    if (typeof ocultarRevealRondaV2 === 'function') ocultarRevealRondaV2();
    const mcAdv = document.getElementById('modal-card');
    if (mcAdv) mcAdv.classList.remove('sg2-round-resolved', 'sg2-pressure-active');
    if (Array.isArray(window._sg2ExtraMapLayers)) { window._sg2ExtraMapLayers.forEach(l => { try { if (l && l.remove) l.remove(); } catch(e) {} }); window._sg2ExtraMapLayers = []; }
    [guessrUserMarker,guessrTargetMarker,guessrPolyline].forEach(m=>{try{if(m)m.remove();}catch(e){}});
    guessrUserMarker=guessrTargetMarker=guessrPolyline=null;
    guessrRondaActual++;
    guessrRondaActual<=5?lanzarRondaGuessr():finalizarJuegoGuessr();
}

// CIERRE DEL JUEGO ADAPTADO PARA MULTIJUGADOR (HUMANO/BOT) Y SOLITARIO
async function finalizarJuegoGuessr(){
    guessrSoloPartidaEnCurso = false;
    guessrSoloRondaConfirmada = true;
    if (typeof resetearEscudoAntiPestanaSolo === 'function') resetearEscudoAntiPestanaSolo(false);
    if (botAntesTimer) { clearTimeout(botAntesTimer); botAntesTimer = null; }
    if (botSiguienteTimer) { clearTimeout(botSiguienteTimer); botSiguienteTimer = null; }
    if (versusCountdownInterval) { clearInterval(versusCountdownInterval); versusCountdownInterval = null; }
    // 🧹 Limpieza instantánea en el milisegundo cero de cualquier cartel emergente (sello de folklore/distancia, banners, etc.)
    document.querySelectorAll('.stamp-badge, #versus-next-round-banner, .taunt-arcade-burst').forEach(el => { try { el.remove(); } catch(e) {} });

    // 🎯 TRACKING GA4: Partida Completada con puntaje (Oro para mostrar retención a publicistas)
    if (typeof window.trackEvento === 'function') {
        const modoFin = esModoVersus ? '1v1_versus' : (esModoDiario ? 'reto_diario' : ('individual_' + (guessrDificultad || 'medio')));
        window.trackEvento('partida_completada', {
            modo: modoFin,
            puntos: guessrPuntosTotales || 0,
            rondas_jugadas: (guessrHistorialRondas && guessrHistorialRondas.length) || 5
        });
        if (esModoDiario) {
            window.trackEvento('reto_diario_completado', { puntos: guessrPuntosTotales || 0 });
        }
    }

    localStorage.setItem('ev_primera_partida_finalizada_' + getUserId(), 'true');
    localStorage.setItem('ev_primera_partida_finalizada_global', 'true');
    const container=document.getElementById('modal-video-container');
    // 🛑 Corte instantáneo de video y audio en el milisegundo cero
    container.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;min-height:300px;"><i class="ph-bold ph-circle-notch animate-spin" style="font-size:2.5rem;color:var(--accent-color);"></i></div>';
    document.getElementById('game-ui').style.display='none';
    container.style.height='auto';
    
    const card = document.getElementById('modal-card');
    if (typeof ocultarRevealRondaV2 === 'function') ocultarRevealRondaV2();
    card.classList.remove('stadium-guessr-layout', 'sg2-round-resolved', 'sg2-pressure-active', 'sg2-leyenda-active', 'sg2-versus-active');
    card.classList.add('resultado-final', 'resultado-final-layout', 'sg2-endgame-wide');
    card.style.display = 'flex'; // 🛡️ Mantiene la visibilidad activa sin importar el estado previo
    
    // 🛡️ Segundo escudo: purga cualquier elemento flotante rezagado dentro de card
    card.querySelectorAll('.stamp-badge, #versus-next-round-banner, .taunt-arcade-burst, .sg2-emote-toast').forEach(el => { try { el.remove(); } catch(e) {} });

    if(guessrMapInstance){try{guessrMapInstance.remove();}catch(e){}guessrMapInstance=null;}

    // 👇 1. ARMAMOS LA TABLA DE DESGLOSE PARA TODOS LOS MODOS 👇
    let histHTML=`<div style="width:100%;max-width:100%;text-align:left;margin:0 auto 6px;background:var(--surface-color);border:1.5px solid var(--border-strong);border-radius:12px;padding:5px 10px;box-sizing:border-box;"><h4 style="font-size:.68rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:3px;padding-bottom:3px;border-bottom:1px dashed var(--border-subtle);">Desglose por ronda</h4>`;
    
    guessrHistorialRondas.forEach(item => {
        const dT = isNaN(item.distancia) ? '?' : (item.distancia < 1 ? `${Math.round(item.distancia * 1000)} m` : `${item.distancia.toFixed(1)} km`);
        const starClass = item.puntos > 3000 ? 'pts-high' : item.puntos > 1000 ? 'pts-mid' : 'pts-low';
        
        histHTML += `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid var(--border-subtle);font-size:.80rem;gap:6px;">
            <div style="display:flex;flex-direction:column;overflow:hidden;min-width:0;flex:1;">
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.2;"><b style="color:var(--accent-color);">R${item.ronda}:</b> ${item.estadio}</span>
                <span style="font-size:0.65rem;color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:0px;">${item.club || ''}</span>
            </div>
            <span style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
                <span style="color:var(--text-muted);font-size:.70rem;">${dT}</span>
                <b class="pts-breakdown ${starClass}" style="padding:2px 6px; font-size:.74rem;">+${item.puntos}</b>
            </span>
        </div>`;
    });
    histHTML+='</div>';

    // ==========================================
    // CIERRE MODO DESAFÍO 24 HORAS (ASINCRÓNICO)
    // ==========================================
    if (esModoDesafioAsincronico) {
        await manejarFinPartidaDesafioAsincronico(container, histHTML);
        return;
    }

    // ==========================================
    // CIERRE MODO VERSUS (1v1, SALA PRIVADA Y LIGAS)
    // ==========================================
    if (esModoVersus) {
        esModoVersus = false;          
        versusPartidaEnCurso = false;  
        if (typeof resetearEscudoAntiPestanaVersus === 'function') resetearEscudoAntiPestanaVersus();
        
        if (versusChannel) {
            try { supabaseClient.removeChannel(versusChannel); } catch(e) {}
            versusChannel = null;
        }

        const id = getUserId();
        const idNube1v1 = (typeof obtenerIdNube === 'function') ? obtenerIdNube() : ((id && id !== 'guest') ? id : obtenerIdRedVersus());
        const u = obtenerUsuarioLogueado();
        const nombreLocal = asegurarNickJugadorRegistrable();
        userStats.partidasJugadas = (userStats.partidasJugadas || 0) + 1;
        userStats.partidasVersus = (userStats.partidasVersus || 0) + 1;

        let nombreRivalFinal = (versusRivalNombre || "RIVAL").toUpperCase();
        let cartelResultado = "";
        let colorResultado = "#ffea00";
        
        const ligaJugada = versusLigaOrigen;
        const gano1v1 = guessrPuntosTotales > rivalPuntosTotales;
        const empato1v1 = guessrPuntosTotales === rivalPuntosTotales;
        const multXP1v1 = guessrDificultad === 'facil' ? 0.8 : guessrDificultad === 'dificil' ? 1.5 : 1.0;
        const xpGanada1v1 = Math.round(guessrPuntosTotales * multXP1v1) + (gano1v1 ? 500 : 0);

        if (ligaJugada) {
            const resFinLiga = await _sg2Sesion.finalizar(nombreLocal, u?.email || '', 'duelo_' + ligaJugada, null);
            if (resFinLiga && resFinLiga.usarFallback) {
                await enviarPuntaje(nombreLocal, guessrPuntosTotales, u?.email || '', 'duelo_' + ligaJugada);
            }
        } else {
            _sg2Sesion.reset();
        }
        
        let spPillVersus = '';
        const esAutomatizado1v1 = typeof navigator !== 'undefined' && (navigator.webdriver || window.__TIKTOK_RECORDER__);
        const esNombreRegistrable1v1 = !esAutomatizado1v1 && !esRegistroBot(nombreLocal, 0);
        if (gano1v1) {
            cartelResultado = `<span>¡VICTORIA!</span> <img src="liga-trofeo-header.webp" alt="Trofeo" class="vs-result-trophy">`;
            colorResultado = "#00e676";

            // ⚡ Acreditación atómica de +2 SP + XP por victoria en 1 vs 1
            const spPremio1v1 = 2;
            userStats.puntosHabilidad = (userStats.puntosHabilidad || 0) + spPremio1v1;
            spPillVersus = `<div class="versus-sp-reward-pill"><i class="ph-bold ph-lightning"></i> Recompensa: +${spPremio1v1} SP · +${xpGanada1v1.toLocaleString('es-AR')} XP</div>`;

            showToast(`¡Ganaste el partido! +${spPremio1v1} SP y +${xpGanada1v1.toLocaleString('es-AR')} XP 🔥`, "ph-trophy", "success");
            userStats.partidasGanadas = (userStats.partidasGanadas || 0) + 1;
            registrarH2HMutual(versusRivalNombre, 'win');
            agregarXP(xpGanada1v1);
            if (supabaseClient && esNombreRegistrable1v1) {
                try { await supabaseClient.from('victorias_versus').insert([{ id_usuario: idNube1v1, nombre: nombreLocal, liga: ligaJugada }]); } catch(err) {}
            }
        } else if (!empato1v1) {
            cartelResultado = "<span>DERROTA</span> ❌";
            colorResultado = "#ff4757";
            showToast(`Derrota. Sumaste +${xpGanada1v1.toLocaleString('es-AR')} XP. ¡A entrenar para la revancha! ⚽`, "ph-x-circle", "danger");
            registrarH2HMutual(versusRivalNombre, 'loss');
            agregarXP(xpGanada1v1);
            if (supabaseClient && esNombreRegistrable1v1) {
                try { await supabaseClient.from('derrotas_versus').insert([{ id_usuario: idNube1v1, nombre: nombreLocal, liga: ligaJugada }]); } catch(err) {}
            }
        } else {
            cartelResultado = "<span>¡EMPATE DE CRACKS!</span> 🤝";
            colorResultado = "#2979ff";
            registrarH2HMutual(versusRivalNombre, 'draw');
            agregarXP(xpGanada1v1);
        }

        versusLigaOrigen = null;

        const botonFinal = ligaJugada 
            ? `<button onclick="cerrarModalVideo(); abrirModalLigaAmigosPrivada();" class="sg2-btn-tac emerald" style="width:100%;">VOLVER A MI LIGA</button>`
            : `<div class="sg2-end-actions">
                <button onclick="cerrarModalVideo(); buscarPartidaVersus();" class="sg2-btn-tac crimson">NUEVO 1 VS 1</button>
                <button onclick="cerrarModalVideo(); abrirModalRanking('v_historico');" class="sg2-btn-tac amber">RANKING 1V1</button>
               </div>`;

        // Lectura de H2H real acumulado
        let h2hTxt = 'Primer duelo';
        try {
            const h2hMap = JSON.parse(localStorage.getItem('ev_h2h_' + id) || '{}');
            const regH = h2hMap[(versusRivalNombre || '').trim().toLowerCase()];
            if (regH) h2hTxt = `${regH.w || 0}V - ${regH.l || 0}D${regH.d ? ' · ' + regH.d + 'E' : ''}`;
        } catch(e) {}

        const totalAm = (guessrPuntosTotales + rivalPuntosTotales) || 1;
        const pctU = Math.min(Math.max(Math.round((guessrPuntosTotales / totalAm) * 100), 14), 86);
        const pctR = 100 - pctU;
        const diffFin = Math.abs(guessrPuntosTotales - rivalPuntosTotales);
        const rondasGanadas = guessrHistorialRondas.filter(r => (r.puntos || 0) > (r.rivalPuntos || 0)).length;
        const diffLbl1v1 = guessrDificultad === 'facil' ? 'PROMESA' : guessrDificultad === 'dificil' ? 'LEYENDA' : 'CRACK';
        const titulo1v1 = gano1v1 ? '¡<span style="color:#34d399;">VICTORIA</span> EN EL MANO A MANO!' : empato1v1 ? '¡<span style="color:#38bdf8;">EMPATE</span> DE CRACKS!' : '<span style="color:#fb7185;">DERROTA</span> EN EL DUELO';
        const sub1v1 = gano1v1
            ? `Ganaste ${rondasGanadas} de 5 rondas por +${diffFin.toLocaleString('es-AR')} pts de diferencia.`
            : empato1v1
            ? `Igualaron exactamente en ${guessrPuntosTotales.toLocaleString('es-AR')} pts.`
            : `Te faltaron ${diffFin.toLocaleString('es-AR')} pts para remontar el mano a mano.`;

        const avMeUrl = sg2AvatarUrl(nombreLocal, true);
        const avRivUrl = sg2AvatarUrl(versusRivalNombre || 'Rival', false);
        const avMeHTML = `<div class="sg2-vp-av"><img src="${avMeUrl}" alt="" class="sg2-clean-av-img" onerror="this.onerror=null;this.src='1.webp'"></div>`;
        const avRivHTML = `<div class="sg2-vp-av rival"><img src="${avRivUrl}" alt="" class="sg2-clean-av-img" onerror="this.onerror=null;this.src='4.webp'"></div>`;

        let filas1v1HTML = '';
        guessrHistorialRondas.forEach(item => {
            const pMe = item.puntos || 0;
            const pRv = item.rivalPuntos || 0;
            const clsRow = pMe > pRv ? 'won' : pMe < pRv ? 'lost' : 'draw';
            const dMe = isNaN(item.distancia) ? '?' : (item.distancia < 1 ? `${Math.round(item.distancia * 1000)} m` : `${item.distancia.toFixed(1)} km`);
            const dRvVal = item.rivalDistancia;
            const dRv = (dRvVal === undefined || isNaN(dRvVal) || dRvVal >= 9999) ? 'Sin pin' : (dRvVal < 1 ? `${Math.round(dRvVal * 1000)} m` : `${dRvVal.toFixed(1)} km`);
            const crestUrl = typeof resolverUrlFotoClub === 'function' ? resolverUrlFotoClub(item.club || '', item.pais || '', item.foto || '', '') : '';
            const crestImg = `<img src="${crestUrl || 'mundo.webp'}" class="sg2-rb-crest" alt="" onerror="this.onerror=null;this.src='mundo.webp'">`;
            filas1v1HTML += `
            <div class="sg2-vr-row ${clsRow}">
                <span class="sg2-font-mono" style="font-size:0.74rem; font-weight:800; color:${pMe >= pRv ? '#6ee7b7' : '#fda4af'};">R${item.ronda}</span>
                <div style="display:flex; align-items:center; gap:9px; min-width:0;">
                    ${crestImg}
                    <div class="sg2-rb-info">
                        <strong>${sanitizarHTML(item.estadio || 'Estadio')}</strong>
                        <span>${dMe} vs ${dRv}</span>
                    </div>
                </div>
                <div class="sg2-vr-scores">
                    <span class="me">${pMe.toLocaleString('es-AR')}</span>
                    <span style="color:#64748b; font-size:0.68rem;">vs</span>
                    <span class="rv">${pRv.toLocaleString('es-AR')}</span>
                </div>
            </div>`;
        });

        container.innerHTML = `
        <div class="sg2-end-shell">
            <div class="sg2-end-grid">
                <div class="sg2-end-left">
                    <div>
                        <span class="sg2-pill-tag ${gano1v1 ? 'sg2-pill-green' : empato1v1 ? 'sg2-pill-cyan' : 'sg2-pill-red'}"><i class="ph-fill ph-trophy"></i> DUELO 1 vs 1 FINALIZADO · ${diffLbl1v1}</span>
                        <h2 class="sg2-end-title">${titulo1v1}</h2>
                        <p style="font-size:0.8rem; color:#94a3b8; margin-top:4px;">${sub1v1}</p>
                    </div>

                    <div class="sg2-vs-final-board">
                        <div class="sg2-vs-final-players">
                            <div class="sg2-vp-col">
                                ${avMeHTML}
                                <span class="sg2-vp-name">${sanitizarHTML(nombreLocal)} (Vos)</span>
                                <span class="sg2-vp-pts">${guessrPuntosTotales.toLocaleString('es-AR')}</span>
                            </div>
                            <div class="sg2-vp-sep">VS</div>
                            <div class="sg2-vp-col rival">
                                ${avRivHTML}
                                <span class="sg2-vp-name">${sanitizarHTML(nombreRivalFinal)}</span>
                                <span class="sg2-vp-pts">${rivalPuntosTotales.toLocaleString('es-AR')}</span>
                            </div>
                        </div>
                        <div class="sg2-bar-track">
                            <div class="sg2-bar-fill" style="width:${pctU}%;"></div>
                            <div class="sg2-bar-fill rival" style="width:${pctR}%;"></div>
                        </div>
                    </div>

                    <div class="sg2-rew-grid">
                        <div class="sg2-rew-card">
                            <div class="sg2-rew-ic" style="background:rgba(16,185,129,0.16); color:#34d399; border:1px solid rgba(16,185,129,0.35);"><i class="ph-fill ph-lightning"></i></div>
                            <div><strong style="color:#6ee7b7;">${gano1v1 ? `+2 SP · +${xpGanada1v1.toLocaleString('es-AR')} XP` : `+${xpGanada1v1.toLocaleString('es-AR')} XP`}</strong><span>${gano1v1 ? 'Botín victoria 1v1' : 'Experiencia de duelo'}</span></div>
                        </div>
                        <div class="sg2-rew-card">
                            <div class="sg2-rew-ic" style="background:rgba(245,158,11,0.16); color:#fbbf24; border:1px solid rgba(245,158,11,0.35);"><i class="ph-fill ph-users"></i></div>
                            <div><strong style="color:#fcd34d;">${h2hTxt}</strong><span>Historial mutuo</span></div>
                        </div>
                    </div>

                    ${botonFinal}
                </div>

                <div class="sg2-end-right">
                    <div class="sg2-end-right-head">
                        <span>DESGLOSE COMPARATIVO (5 RONDAS)</span>
                        <span style="color:#34d399;">VOS vs RIVAL</span>
                    </div>
                    <div class="sg2-rounds-list">${filas1v1HTML}</div>
                </div>
            </div>
        </div>`;
        setTimeout(() => lanzarConfetti(document.getElementById('modal-card')), 250);
        return;
    }

    // ==========================================
    // CIERRE MODO SOLITARIO / RETO DIARIO
    // ==========================================
    const eraRetoDiario = esModoDiario;
    const fechaHoyStr = (typeof obtenerFechaArgentina === 'function')
        ? obtenerFechaArgentina(0)
        : (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();

    if (eraRetoDiario) {
        const idUsuario = getUserId();
        localStorage.setItem('ev_reto_diario_fecha_' + idUsuario, fechaHoyStr);
        if (typeof registrarProgresoMision === 'function') registrarProgresoMision('reto_diario_hoy', 1);
        try {
            const resumenDiario = {
                fecha: fechaHoyStr,
                total: Number(guessrPuntosTotales) || 0,
                rondas: (guessrHistorialRondas || []).slice(0, 5).map((r, idx) => ({
                    ronda: r.ronda || (idx + 1),
                    puntos: Number(r.puntos) || 0,
                    distancia: isNaN(r.distancia) ? null : Number(r.distancia.toFixed(1)),
                    estadio: r.estadio || ''
                }))
            };
            localStorage.setItem('ev_reto_diario_res_' + idUsuario, JSON.stringify(resumenDiario));
        } catch (errSaveDaily) {
            console.warn('[SG2 Daily] No se pudo guardar el desglose diario:', errSaveDaily);
        }
    }

    const diffActualPartida = guessrDificultad || 'medio';
    const statKeyDiff = 'maxScore_' + diffActualPartida;
    if (guessrPuntosTotales > (userStats[statKeyDiff] || 0)) userStats[statKeyDiff] = guessrPuntosTotales;
    if (guessrPuntosTotales > userStats.maxScore) userStats.maxScore = guessrPuntosTotales;
    if (guessrPuntosTotales >= 20000) userStats.scoreMayor20000 = true;
    if (guessrPuntosTotales >= 10000) userStats.scoreMayor10000 = true;
    if (guessrHistorialRondas.length === 5 && guessrHistorialRondas.every(r => r.puntos >= 4000)) userStats.guessrPerfecto = true;
    userStats.partidasJugadas = (userStats.partidasJugadas || 0) + 1;

    // ⚡ Cálculo y acreditación de Puntos de Habilidad (SP) ANTES de agregarXP() para persistir XP + SP atómicamente en disco y nube
    let spGanados = Math.floor(guessrPuntosTotales / 3000);
    const tirosAlArea = guessrHistorialRondas.filter(r => !isNaN(r.distancia) && r.distancia < 15).length;
    if (tirosAlArea > 0) spGanados += tirosAlArea; // +1 SP bonus por cada tiro clavado a menos de 15 km
    if (guessrPuntosTotales >= 20000) spGanados += 2; // +2 SP bonus por rendimiento galáctico
    userStats.puntosHabilidad = (userStats.puntosHabilidad || 0) + spGanados;

    let multXP = 1.0;
    if (!esModoVersus && !eraRetoDiario) {
        if (guessrDificultad === 'facil') multXP = 0.8;
        else if (guessrDificultad === 'dificil') multXP = 1.5;
    }
    const xpGanada = Math.round(guessrPuntosTotales * multXP);
    agregarXP(xpGanada); // Persiste XP + SP + récords + partidas en una sola sincronización atómica

    pendingScore = guessrPuntosTotales;
    pendingScoreType = eraRetoDiario ? ('diario_' + fechaHoyStr) : ('guessr_' + diffActualPartida);

    // 🚀 AUTO-GUARDADO SILENCIOSO EN SERVIDOR
    const esAutomatizado = typeof navigator !== 'undefined' && (navigator.webdriver || window.__TIKTOK_RECORDER__);
    const u = obtenerUsuarioLogueado();
    const nickAntesAuto = getPref('ev_custom_nick', '').trim();
    const nombreParaGuardar = asegurarNickJugadorRegistrable();
    window._evUltimoNickGuardado = nombreParaGuardar;
    if (!nickAntesAuto && getPref('ev_custom_nick', '').trim()) {
        guardarStats();
    }

    const emailParaGuardar = (u && u.email) ? u.email : '';
    if (!esAutomatizado && !esRegistroBot(nombreParaGuardar, guessrPuntosTotales)) {
        const modoJuegoFinal = pendingScoreType;
        const ligaAmigos = localStorage.getItem('ev_codigo_liga_amigos') || '';
        const puntosSnapshot = guessrPuntosTotales;
        pendingScore = null;
        pendingScoreType = null;
        window._evGuardadoPuntajePromesa = (async () => {
            const resFin = await _sg2Sesion.finalizar(
                nombreParaGuardar,
                emailParaGuardar,
                modoJuegoFinal,
                ligaAmigos || null
            );
            if (resFin && resFin.ok) {
                console.log(`🛡️ [${modoJuegoFinal}] Puntaje verificado por servidor (${resFin.puntaje_oficial} pts):`, resFin.accion);
                return resFin;
            }
            if (resFin && resFin.usarFallback) {
                const promesasGuardado = [
                    enviarPuntaje(nombreParaGuardar, puntosSnapshot, emailParaGuardar, modoJuegoFinal)
                ];
                if (eraRetoDiario) {
                    promesasGuardado.push(enviarPuntaje(nombreParaGuardar, puntosSnapshot, emailParaGuardar, 'guessr'));
                }
                if (ligaAmigos) {
                    promesasGuardado.push(enviarPuntaje(nombreParaGuardar, puntosSnapshot, emailParaGuardar, 'duelo_' + ligaAmigos));
                }
                return Promise.allSettled(promesasGuardado);
            }
            console.warn(`🛡️ [${modoJuegoFinal}] Sesión no registrada:`, resFin?.error || 'desconocido');
            return resFin;
        })();
    } else {
        pendingScore = null;
        pendingScoreType = null;
        _sg2Sesion.reset();
        window._evGuardadoPuntajePromesa = null;
        console.warn(`🛡️ Auto-guardado omitido para sesión bot/grabador: ${nombreParaGuardar} (${guessrPuntosTotales} pts)`);
    }

    const strokeColor = guessrPuntosTotales > 15000 ? '#10b981' : guessrPuntosTotales > 8000 ? '#f59e0b' : '#f43f5e';
    const circumfV2 = 2 * Math.PI * 51;
    const dashOffV2 = circumfV2 - (circumfV2 * Math.min(guessrPuntosTotales, 25000) / 25000);
    const spDashOffV2 = spGanados > 0 ? (circumfV2 - (circumfV2 * Math.min(spGanados, 12) / 12)) : circumfV2;
    const pctGlobal = ((Math.min(guessrPuntosTotales, 25000) / 25000) * 100).toFixed(1);
    const paramRanking = eraRetoDiario ? "'diario'" : `'solo', '${diffActualPartida}'`;

    let wordleBoxHTML = '';
    if (eraRetoDiario) {
        let sqHtml = '';
        guessrHistorialRondas.forEach(r => {
            const p = r.puntos || 0;
            const cls = p >= 4000 ? '' : p >= 2500 ? 'mid' : 'low';
            const kTxt = p >= 1000 ? (p / 1000).toFixed(1) + 'k' : String(p);
            sqHtml += `<div class="sg2-w-sq ${cls}">${kTxt}</div>`;
        });
        const fechaVisualEnd = (typeof obtenerFechaVisualArgentina === 'function')
            ? obtenerFechaVisualArgentina(0)
            : fechaHoyStr.split('-').slice(1).reverse().join('/');
        wordleBoxHTML = `
        <div class="sg2-wordle-box">
            <div class="sg2-wordle-top">
                <span>RESULTADO DEL DÍA · ${fechaVisualEnd}</span>
                <span style="color:#fcd34d;">🔥 +${xpGanada.toLocaleString('es-AR')} XP</span>
            </div>
            <div class="sg2-wordle-squares">${sqHtml}</div>
            <button type="button" onclick="compartirRetoDiarioWordle()" class="sg2-btn-tac emerald" style="width:100%;">
                COMPARTIR RESULTADO
            </button>
        </div>`;
    }

    let filasSoloHTML = '';
    guessrHistorialRondas.forEach(item => {
        const p = item.puntos || 0;
        const cls = p >= 4000 ? '' : p >= 2500 ? 'mid' : 'low';
        const dT = isNaN(item.distancia) ? '?' : (item.distancia < 1 ? `${Math.round(item.distancia * 1000)} m` : `${item.distancia.toFixed(1)} km`);
        const crestUrl = typeof resolverUrlFotoClub === 'function' ? resolverUrlFotoClub(item.club || '', item.pais || '', item.foto || '', '') : '';
        const crestImg = `<img src="${crestUrl || 'mundo.webp'}" class="sg2-rb-crest" alt="" onerror="this.onerror=null;this.src='mundo.webp'">`;
        const subMeta = [item.club, item.pais].filter(Boolean).join(' · ') || 'Estadio mundial';
        filasSoloHTML += `
        <div class="sg2-rb-row">
            <span class="sg2-rb-idx ${cls}">${item.ronda}</span>
            ${crestImg}
            <div class="sg2-rb-info">
                <strong>${sanitizarHTML(item.estadio || 'Estadio')}</strong>
                <span>${sanitizarHTML(subMeta)}</span>
            </div>
            <span class="sg2-rb-dist">${item.distancia < 15 ? '🎯 ' : '📍 '}${dT}</span>
            <span class="sg2-rb-pts ${cls}">${p.toLocaleString('es-AR')}</span>
        </div>`;
    });

    const tituloEnd = eraRetoDiario ? '¡RETO DIARIO COMPLETADO!' : '¡MISIÓN COMPLETADA!';
    const btnSecundarioEnd = eraRetoDiario
        ? `<button type="button" onclick="cerrarModalVideo(); abrirModalGuessr();" class="sg2-btn-tac slate">JUGAR 1 VS 1</button>`
        : `<button type="button" onclick="iniciarTrivia(window.guessrDificultad || 'medio')" class="sg2-btn-tac emerald">REJUGAR</button>`;

    const rondasSnapshot = [...guessrHistorialRondas];

    container.innerHTML = `
    <div class="sg2-end-shell">
        <div class="sg2-end-grid">
            <div class="sg2-end-left">
                <div>
                    <h2 class="sg2-end-title" style="margin-top:0;">${tituloEnd}</h2>
                    <div class="sg2-record-bar">
                        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                            <i class="ph-fill ph-check-circle" style="color:#34d399;"></i> Récord anotado: <strong id="lbl-apodo-guardado" style="color:#6ee7b7;">${sanitizarHTML(nombreParaGuardar)}</strong> · +${xpGanada.toLocaleString('es-AR')} XP
                        </span>
                        <button type="button" onclick="cambiarApodoDesdePantallaFinal()" class="sg2-btn-mini-edit">Cambiar</button>
                    </div>
                </div>

                <div class="sg2-rings-row">
                    <div class="sg2-ring-box">
                        <div class="sg2-ring-svg-wrap">
                            <svg width="100%" height="100%" viewBox="0 0 120 120">
                                <circle cx="60" cy="60" r="51" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="7"/>
                                <circle cx="60" cy="60" r="51" fill="none" stroke="${strokeColor}" stroke-width="7" stroke-dasharray="${circumfV2.toFixed(1)}" stroke-dashoffset="${dashOffV2.toFixed(1)}" stroke-linecap="round" transform="rotate(-90 60 60)"/>
                            </svg>
                            <div class="sg2-ring-center">
                                <strong style="color:${strokeColor};">${guessrPuntosTotales.toLocaleString('es-AR')}</strong>
                                <span>/ 25.000 PTS</span>
                            </div>
                        </div>
                        <span class="sg2-ring-caption">Precisión Global: ${pctGlobal}%</span>
                    </div>

                    <div class="sg2-ring-box">
                        <div class="sg2-ring-svg-wrap">
                            <svg width="100%" height="100%" viewBox="0 0 120 120">
                                <circle cx="60" cy="60" r="51" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="7"/>
                                <circle cx="60" cy="60" r="51" fill="none" stroke="#f59e0b" stroke-width="7" stroke-dasharray="${circumfV2.toFixed(1)}" stroke-dashoffset="${spDashOffV2.toFixed(1)}" stroke-linecap="round" transform="rotate(-90 60 60)"/>
                            </svg>
                            <div class="sg2-ring-center">
                                <strong style="color:#fcd34d;">+${spGanados} SP</strong>
                                <span>BOTÍN SP</span>
                            </div>
                        </div>
                        <span class="sg2-ring-caption">${tirosAlArea} ${tirosAlArea === 1 ? 'Tiro al Ángulo' : 'Tiros al Ángulo'} (&lt;15 km)</span>
                    </div>
                </div>

                ${wordleBoxHTML}

                <div class="sg2-end-actions">
                    <button type="button" onclick="abrirModalRanking(${paramRanking})" class="sg2-btn-tac amber">${eraRetoDiario ? 'RANKING HOY' : 'RANKING'}</button>
                    ${btnSecundarioEnd}
                </div>
            </div>

            <div class="sg2-end-right">
                <div class="sg2-summary-map-wrap">
                    <span class="sg2-summary-map-badge"><i class="ph-fill ph-globe-hemisphere-west" style="color:#34d399;"></i> RUTA DE TUS 5 ESTADIOS</span>
                    <div id="sg2-endgame-map"></div>
                </div>
                <div class="sg2-rounds-list">${filasSoloHTML}</div>
            </div>
        </div>
    </div>`;

    container.scrollTop = 0;
    esModoDiario = false;
    setTimeout(() => {
        if (typeof inicializarMapaResumenFinalV2 === 'function') inicializarMapaResumenFinalV2(rondasSnapshot);
    }, 120);
    setTimeout(() => lanzarConfetti(document.getElementById('modal-card')), 250);
}

function guardarScoreGuessr(btn){
    pendingScore = guessrPuntosTotales;
    if (!pendingScoreType) {
        const diff = guessrDificultad || 'medio';
        pendingScoreType = 'guessr_' + diff;
    }
    guardarScorePendiente(btn);
}
window.cambiarApodoDesdePantallaFinal = async function() {
    const uCamb = obtenerUsuarioLogueado();
    const apodoActual = getPref('ev_custom_nick', '').trim() || (window._evUltimoNickGuardado || (uCamb && uCamb.name ? uCamb.name.split(' ')[0] : 'Invitado'));
    const trP = s => (typeof window.evTr === 'function' ? window.evTr(s) : s);
    let nuevo = prompt(trP("Ingresá tu apodo para el ranking:"), apodoActual);
    if (nuevo === null) return;
    nuevo = nuevo.trim();
    if (!nuevo) return;
    if (nuevo.length > 16) nuevo = nuevo.substring(0, 16);
    if (nuevo.toLowerCase() === apodoActual.toLowerCase()) return;

    const disponible = await verificarApodoDisponible(nuevo);
    if (!disponible) {
        showToast(`El apodo "${nuevo}" ya pertenece a otro jugador 🚫`, 'ph-warning-circle', 'danger');
        return;
    }

    // Esperar si el guardado del puntaje de la partida recién terminada sigue en vuelo
    if (window._evGuardadoPuntajePromesa) {
        try { await Promise.race([window._evGuardadoPuntajePromesa, new Promise(r => setTimeout(r, 2000))]); } catch (_) {}
    }

    const viejo = apodoActual;
    setPref('ev_custom_nick', nuevo);
    userStats.nickPersonalizado = true;
    renderizarBotonLogin();
    guardarStats();

    const lbl = document.getElementById('lbl-apodo-guardado');
    if (lbl) lbl.textContent = nuevo;

    await actualizarApodoEnTodoElSistema(viejo, nuevo);
    showToast(`¡Récord actualizado a nombre de ${nuevo}! 🎉`, 'ph-check-circle', 'success');
};
function calcularDistanciaHaversine(lat1,lon1,lat2,lon2){const R=6371,dLat=(lat2-lat1)*Math.PI/180,dLon=(lon2-lon1)*Math.PI/180;const a=Math.sin(dLat/2)**2+Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));}
function compartirResultado(){const lang=typeof window.evGetLang==='function'?window.evGetLang():'es';const msg=lang==='en'?`⚽ I scored ${guessrPuntosTotales.toLocaleString('en-US')} points in StadiumGuessr | Estadios Virtuales! 🌍✈️ Can you beat me?`:lang==='pt'?`⚽ Fiz ${guessrPuntosTotales.toLocaleString('pt-BR')} pontos no StadiumGuessr | Estadios Virtuales! 🌍✈️ Consegue me superar?`:`⚽ ¡Hice ${guessrPuntosTotales} puntos en StadiumGuessr | Estadios Virtuales! 🌍✈️ ¿Podés superarme?`;const urlShare=lang==='en'?'https://www.estadiosvirtuales.com/?lang=en':lang==='pt'?'https://www.estadiosvirtuales.com/?lang=pt':location.href;if(navigator.share)navigator.share({title:'StadiumGuessr',text:msg,url:urlShare}).catch(()=>{});else{navigator.clipboard.writeText(`${msg} ${urlShare}`).then(()=>showToast('¡Resultado copiado!')).catch(()=>showToast(`${lang==='en'?'Score':lang==='pt'?'Pontuação':'Puntaje'}: ${guessrPuntosTotales} pts`));}}

function compartirRetoDiarioWordle() {
    const lang = typeof window.evGetLang === 'function' ? window.evGetLang() : 'es';
    const fechaText = (typeof obtenerFechaVisualArgentina === 'function')
        ? obtenerFechaVisualArgentina(0)
        : (() => { const hoy = new Date(); return String(hoy.getDate()).padStart(2, '0') + '/' + String(hoy.getMonth() + 1).padStart(2, '0'); })();

    let emojisRondas = '';
    guessrHistorialRondas.forEach(ronda => {
        if (ronda.puntos >= 4500) emojisRondas += '🟩 ';      // Clavado al ángulo
        else if (ronda.puntos >= 3000) emojisRondas += '🟨 '; // En el área
        else if (ronda.puntos >= 1500) emojisRondas += '🟧 '; // En la tribuna
        else emojisRondas += '🟥 ';                           // Fuera del estadio
    });

    let texto;
    if (lang === 'en') {
        texto = `🏟️ Daily Challenge · StadiumGuessr 🌍\n`;
        texto += `📅 ${fechaText}\n`;
        texto += `🏆 Score: ${guessrPuntosTotales.toLocaleString('en-US')} / 25,000 pts\n\n`;
        texto += emojisRondas.trim() + `\n\n👀 Can you beat my score today?\n⚽ Play free: estadiosvirtuales.com/?lang=en`;
    } else if (lang === 'pt') {
        texto = `🏟️ Desafio Diário · StadiumGuessr 🌍\n`;
        texto += `📅 ${fechaText}\n`;
        texto += `🏆 Pontuação: ${guessrPuntosTotales.toLocaleString('pt-BR')} / 25.000 pts\n\n`;
        texto += emojisRondas.trim() + `\n\n👀 Consegue superar minha pontuação de hoje?\n⚽ Jogue grátis: estadiosvirtuales.com/?lang=pt`;
    } else {
        texto = `🏟️ Reto Diario · StadiumGuessr 🌍\n`;
        texto += `📅 ${fechaText}\n`;
        texto += `🏆 Puntaje: ${guessrPuntosTotales.toLocaleString('es-AR')} / 25.000 pts\n\n`;
        texto += emojisRondas.trim() + `\n\n👀 ¿Te da para ganarme o vas a arrugar?\n⚽ Desafiame acá: estadiosvirtuales.com`;
    }

    if (navigator.share) {
        navigator.share({
            title: lang === 'en' ? 'StadiumGuessr - Daily Challenge' : lang === 'pt' ? 'StadiumGuessr - Desafio Diário' : 'StadiumGuessr - Reto Diario',
            text: texto,
            url: lang === 'en' ? 'https://www.estadiosvirtuales.com/?lang=en' : lang === 'pt' ? 'https://www.estadiosvirtuales.com/?lang=pt' : 'https://www.estadiosvirtuales.com'
        }).then(() => {
            showToast("¡Reto compartido exitosamente! 🚀", "ph-share-network", "success");
        }).catch(err => {
            if (err.name !== 'AbortError' && navigator.clipboard) {
                navigator.clipboard.writeText(texto).then(() => {
                    showToast("¡Reto copiado! Compartilo con tus amigos 🚀", "ph-copy", "success");
                });
            }
        });
    } else if (navigator.clipboard) {
        navigator.clipboard.writeText(texto).then(() => {
            showToast("¡Reto copiado! Compartilo con tus amigos 🚀", "ph-copy", "success");
        }).catch(err => {
            showToast("Tu navegador no soporta copiado directo.", "ph-warning-circle", "warning");
        });
    }
}

// 🛡️ Garantiza un apodo único registrable para invitados sin nick (evita colisiones bajo "Jugador" genérico)
function asegurarNickJugadorRegistrable() {
    const u = typeof obtenerUsuarioLogueado === 'function' ? obtenerUsuarioLogueado() : null;
    let nick = (typeof getPref === 'function' ? getPref('ev_custom_nick', '') : '').trim();
    const esGenerico = (val) => !val || ['jugador', 'invitado', 'anónimo', 'anonimo'].includes(val.toLowerCase());
    if (esGenerico(nick) && u && u.name) {
        nick = String(u.name).trim().split(' ')[0] || '';
    }
    if (esGenerico(nick)) {
        const prefijos = ['Hincha', 'DT', 'Pibe', 'Capitan', 'Goleador'];
        let intentosNick = 0;
        do {
            const pref = prefijos[Math.floor(Math.random() * prefijos.length)];
            nick = `${pref}_${Math.floor(100 + Math.random() * 900)}`;
            intentosNick++;
        } while (esRegistroBot(nick, 0) && intentosNick < 20);
        if (typeof setPref === 'function') setPref('ev_custom_nick', nick);
        if (typeof renderizarBotonLogin === 'function') renderizarBotonLogin();
    }
    return nick;
}
window.asegurarNickJugadorRegistrable = asegurarNickJugadorRegistrable;

// 🛡️ FILTRO DE INTEGRIDAD: Descarta registros de bots históricos y genéricos sin identificar
// (Permite 100% a jugadores reales con apodo automático como DT_726, Hincha_412, Jugador_AB12 o Invitado_I7GB)
function esRegistroBot(nombre, puntaje) {
    if (!nombre) return true;
    const n = String(nombre).trim();
    if (!n) return true;
    const nLower = n.toLowerCase();

    // 0. Solo genéricos exactos sin identificador (evita mezclar cuentas anónimas sin apodo) o tests
    if (nLower === 'anónimo' || nLower === 'anonimo' || nLower === 'jugador' || nLower === 'invitado') return true;
    if (nLower.includes('test') || nLower.includes('prueba')) return true;

    // 1. Bots históricos explícitos de grabadores automáticos antiguos (los nuevos ya se frenan por webdriver)
    const botsExcluidos = ['pibe_241', 'capitan_174', 'capitan_494', 'dt_668', 'hincha_652', 'hincha_333', 'dt_744', 'capitan_739'];
    if (botsExcluidos.includes(nLower)) return true;

    return false;
}
window.esRegistroBot = esRegistroBot;

async function abrirModalRanking(modoEspecifico = 'solo', subDificultad = null) {
    const modalRankingEl = document.getElementById('ranking-modal');
    const yaEstabaAbierto = modalRankingEl && modalRankingEl.style.display === 'flex';
    if (!yaEstabaAbierto && !window._evAbriendoRankingDesdeGuessr) {
        window._evRankingOrigenGuessr = false;
    }
    window._evAbriendoRankingDesdeGuessr = false;
    const body = document.getElementById('ranking-modal-body');
    body.innerHTML = '<div style="text-align:center;padding:50px 20px;color:var(--text-muted);"><i class="ph-duotone ph-circle-notch" style="font-size:2.5rem;color:var(--accent-color);animation:spinSlow 1s linear infinite;"></i><br><br>Conectando...</div>';
    modalRankingEl.style.display = 'flex';
    // Si una partida acaba de mandar su puntaje, esperamos brevemente para que ya figure en la tabla
    if (window._evGuardadoPuntajePromesa) {
        try { await Promise.race([window._evGuardadoPuntajePromesa, new Promise(r => setTimeout(r, 2000))]); } catch (_) {}
    }

    let modo = modoEspecifico || 'solo';
    let diffActual = subDificultad;
    if (modo.startsWith('solo_')) {
        diffActual = modo.replace('solo_', '');
        modo = 'solo';
    }
    if (modo === 'solo' && !diffActual) {
        diffActual = 'medio';
    }

    let activeSolo = modo === 'solo' ? 'active' : '';
    let activeVHist = modo === 'v_historico' ? 'active' : '';
    let activeVSem = modo === 'v_semanal' ? 'active' : '';
    let activeDiario = modo === 'diario' ? 'active' : '';

    const u = obtenerUsuarioLogueado();
    const miNombre = getPref('ev_custom_nick', '') || (u ? u.name.split(' ')[0] : 'Vos');

    let subMenuHTML = `
    <div class="liga-tabs-row ranking-tabs-row">
        <button class="liga-tab-btn tab-btn-solo ${activeSolo}" onclick="abrirModalRanking('solo', '${diffActual || 'medio'}')">
            <img src="ranking-icon-solo.webp" alt="Solo" class="ranking-tab-img"> <span>Individual</span>
        </button>
        <button class="liga-tab-btn tab-btn-versus ${activeVHist}" onclick="abrirModalRanking('v_historico')">
            <img src="ranking-icon-1v1.webp" alt="1v1 Historial" class="ranking-tab-img"> <span>1 vs 1 Hist.</span>
        </button>
        <button class="liga-tab-btn tab-btn-semanal ${activeVSem}" onclick="abrirModalRanking('v_semanal')">
            <img src="ranking-icon-semanal.webp" alt="Semanal" class="ranking-tab-img"> <span>Semanal</span>
        </button>
        <button class="liga-tab-btn tab-btn-diario ${activeDiario}" onclick="abrirModalRanking('diario')">
            <img src="fuego.webp" alt="Reto Diario" class="ranking-tab-img"> 
            <span>Reto Diario</span>
        </button>
    </div>`;

    try {
        let htmlContenido = "";
        let headerConfig = {};
        const medallas3D = [
            '<img src="medalla-oro.webp" alt="1º" class="rank-pos-medal">',
            '<img src="medalla-plata.webp" alt="2º" class="rank-pos-medal">',
            '<img src="medalla-bronce.webp" alt="3º" class="rank-pos-medal">'
        ];
        const renderRankSlot = (idx, esSticky = false, stickyNum = 0) => {
            if (esSticky) {
                return `<span class="ranking-pos-slot sticky-slot"><span class="sticky-rank-pill">#${stickyNum}</span></span>`;
            }
            if (idx < 3) {
                return `<span class="ranking-pos-slot top3-slot">${medallas3D[idx]}</span>`;
            }
            return `<span class="ranking-pos-slot"><span class="ranking-pos-num">${idx + 1}</span></span>`;
        };

        if (modo === 'diario') {
            const fechaHoy = (typeof obtenerFechaArgentina === 'function')
                ? obtenerFechaArgentina(0)
                : (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
            const fechaVisual = (typeof obtenerFechaVisualArgentina === 'function')
                ? obtenerFechaVisualArgentina(0)
                : fechaHoy.split('-').slice(1).reverse().join('/');
            const juegoClave = 'diario_' + fechaHoy;

            const { data: rankingRaw, error } = await supabaseClient
                .from('ranking')
                .select('nombre, puntaje')
                .eq('juego', juegoClave)
                .order('puntaje', { ascending: false })
                .limit(500);

            if (error) throw error;

            const mejorPorJugador = {};
            (rankingRaw || []).forEach(row => {
                const n = (row.nombre || '').trim();
                if (!n || n.toLowerCase() === 'anónimo' || n.toLowerCase() === 'anonimo') return;
                const p = row.puntaje || 0;
                if (esRegistroBot(n, p)) return;
                const clave = n.toLowerCase();
                if (!mejorPorJugador[clave] || p > mejorPorJugador[clave].puntaje) {
                    mejorPorJugador[clave] = { nombre: n, puntaje: p };
                }
            });

            const todosOrdenados = Object.values(mejorPorJugador).sort((a, b) => b.puntaje - a.puntaje);
            const ranking = todosOrdenados.slice(0, 50); // ⚡ TOP 50
            await cargarAvataresParaNombres(ranking.map(f => f.nombre));

            const miPuestoIdx = todosOrdenados.findIndex(f => (f.nombre || '').toLowerCase() === miNombre.toLowerCase());
            const miFila = miPuestoIdx !== -1 ? todosOrdenados[miPuestoIdx] : null;
            const miPuntosHoy = miFila ? `${miFila.puntaje.toLocaleString('es-AR')} pts` : 'Sin jugar';
            const miPuesto = miPuestoIdx !== -1 ? `#${miPuestoIdx + 1}` : 'Sin clasif.';

           headerConfig = {
                img: 'fuego.webp',
                glowClass: 'glow-orange',
                badgeImg: 'fuego.webp',
                badgeTitle: 'Top 50 Global',
                badgeSub: `Diario (${fechaVisual})`,
                badgeColor: '#ff9100',
                pill1Label: 'TU PUNTAJE HOY',
                pill1Val: miPuntosHoy,
                pill1Icon: 'ph-target',
                pill2Label: 'TU PUESTO',
                pill2Val: miPuesto,
                pill2Icon: 'ph-trophy',
                pill3Label: 'PREMIO #1',
                pill3Val: 'Cofre de XP',
                pill3Icon: 'ph-crown'
            };

            htmlContenido += `
            <div class="ranking-reward-notice diario">
                <i class="ph-fill ph-crown"></i>
                <span><b>Botín de Conquistador:</b> El puesto #1 de hoy a las 23:59 se lleva un <b>Cofre de XP</b>.</span>
            </div>`;

            htmlContenido += `<div class="liga-table-card"><div class="ranking-rows-scroll">`;
            if (!ranking || !ranking.length) {
                htmlContenido += `<p style="color:var(--text-muted);text-align:center;padding:30px;">Aún nadie registró puntaje en el reto de hoy. ¡Sé el primero!</p>`;
            } else {
                ranking.forEach((f, i) => {
                    const med = renderRankSlot(i);
                    const nombreJugador = (f.nombre || 'Anónimo').trim();
                    const esPropio = miNombre && nombreJugador.toLowerCase() === miNombre.toLowerCase();
                    htmlContenido += `
                    <div class="liga-row-item ${esPropio ? 'es-propio' : ''}">
                        <span class="inspect-clickable-user" onclick="inspeccionarPerfilRival('${nombreJugador.replace(/'/g, "\\'")}')" title="Ver carta de ${sanitizarHTML(nombreJugador)}">
                            ${med} ${obtenerAvatarCirculoHTML(nombreJugador)} <span class="ranking-user-name">${sanitizarHTML(nombreJugador)}</span>
                        </span>
                        <span style="color:var(--accent-color); font-weight:900; font-size:1.05rem; flex-shrink:0; margin-left:8px; white-space:nowrap;">
                            ${f.puntaje || 0} <span style="font-size:.78rem; color:var(--text-muted); font-weight:700;">pts</span>
                        </span>
                    </div>`;
                });
            }
            htmlContenido += '</div>';

            // 📌 FILA ANCLADA (STICKY) SI ESTÁS FUERA DEL TOP 50
            if (miPuestoIdx >= 50 && miFila) {
                htmlContenido += `
                <div class="liga-row-item sticky-user-row es-propio">
                    <span class="inspect-clickable-user" onclick="inspeccionarPerfilRival('${miNombre.replace(/'/g, "\\'")}')" title="Tu posición">
                        ${renderRankSlot(0, true, miPuestoIdx + 1)} ${obtenerAvatarCirculoHTML(miNombre)} <span class="ranking-user-name"><b>${sanitizarHTML(miNombre)} (Vos)</b></span>
                    </span>
                    <span style="color:var(--accent-color); font-weight:900; font-size:1.05rem; flex-shrink:0; margin-left:8px; white-space:nowrap;">
                        ${miFila.puntaje || 0} <span style="font-size:.78rem; color:var(--text-muted); font-weight:700;">pts</span>
                    </span>
                </div>`;
            }

            htmlContenido += '</div>';

        } else if (modo === 'solo') {
            const diffElegida = diffActual || 'medio';
            let query = supabaseClient
                .from('ranking')
                .select('nombre, puntaje')
                .order('puntaje', { ascending: false })
                .limit(500);

            if (diffElegida === 'dificil') {
                query = query.eq('juego', 'guessr_dificil');
            } else if (diffElegida === 'facil') {
                query = query.eq('juego', 'guessr_facil');
            } else {
                query = query.in('juego', ['guessr_medio', 'guessr']);
            }

            const { data: rankingRaw, error } = await query;
            if (error) throw error;

            const mejorPorJugador = {};
            (rankingRaw || []).forEach(row => {
                const n = (row.nombre || '').trim();
                if (!n || n.toLowerCase() === 'anónimo' || n.toLowerCase() === 'anonimo') return;
                const p = row.puntaje || 0;
                if (esRegistroBot(n, p)) return;
                const clave = n.toLowerCase();
                if (!mejorPorJugador[clave] || p > mejorPorJugador[clave].puntaje) {
                    mejorPorJugador[clave] = { nombre: n, puntaje: p };
                }
            });

            const todosOrdenados = Object.values(mejorPorJugador).sort((a, b) => b.puntaje - a.puntaje);
            const ranking = todosOrdenados.slice(0, 50); // ⚡ TOP 50
            await cargarAvataresParaNombres(ranking.map(f => f.nombre));

            const miApodo = (miNombre || '').trim().toLowerCase();
            const miPuestoIdx = todosOrdenados.findIndex(f => (f.nombre || '').trim().toLowerCase() === miApodo);
            const miFila = miPuestoIdx !== -1 ? todosOrdenados[miPuestoIdx] : null;

            // 🎯 Récord personal exclusivo del usuario para esta dificultad
            let recordReal = miFila ? (miFila.puntaje || 0) : 0;
            let maxLocal = 0;
            if (diffElegida === 'dificil') {
                maxLocal = userStats.maxScore_dificil || 0;
            } else if (diffElegida === 'facil') {
                maxLocal = userStats.maxScore_facil || 0;
            } else {
                maxLocal = userStats.maxScore_medio || userStats.maxScore || 0;
            }
            if (maxLocal > recordReal && maxLocal <= 25000) {
                recordReal = maxLocal;
            }

            const textoRecord = recordReal > 0 ? `${recordReal.toLocaleString('es-AR')} pts` : 'Sin récord';

            let diffSubTitulo = 'Individual · Crack';
            let diffColor = '#eab308';
            let diffGlow = 'glow-gold';
            let pillLabelRecord = 'RÉCORD CRACK';
            let noticeBannerHTML = '';

            if (diffElegida === 'dificil') {
                diffSubTitulo = 'Individual · Leyenda';
                diffColor = '#ff4757';
                diffGlow = 'glow-ruby';
                pillLabelRecord = 'RÉCORD LEYENDA';
                noticeBannerHTML = `
                <div class="ranking-reward-notice dificil">
                    <i class="ph-fill ph-lightning"></i>
                    <span><b>Dificultad Leyenda (Hardcore):</b> Récords sin pistas de ayuda bajo cuenta regresiva estricta de 45 segundos por ronda (1.5x XP).</span>
                </div>`;
            } else if (diffElegida === 'facil') {
                diffSubTitulo = 'Individual · Promesa';
                diffColor = '#00e676';
                diffGlow = 'glow-green';
                pillLabelRecord = 'RÉCORD PROMESA';
                noticeBannerHTML = `
                <div class="ranking-reward-notice facil">
                    <i class="ph-fill ph-info"></i>
                    <span><b>Dificultad Promesa (Inicial):</b> Partidas con globito interactivo de pistas de país y capacidad (0.8x XP).</span>
                </div>`;
            } else {
                noticeBannerHTML = `
                <div class="ranking-reward-notice medio">
                    <i class="ph-fill ph-shield-star"></i>
                    <span><b>Dificultad Crack (Estándar):</b> Vuelo libre sin pistas de ubicación ni límite de tiempo (1.0x XP).</span>
                </div>`;
            }

            headerConfig = {
                img: 'liga-trofeo-header.webp',
                glowClass: diffGlow,
                badgeImg: 'ranking-icon-solo.webp',
                badgeTitle: 'Top 50 Global',
                badgeSub: diffSubTitulo,
                badgeColor: diffColor,
                pill1Label: pillLabelRecord,
                pill1Val: textoRecord,
                pill1Icon: 'ph-trophy',
                pill2Label: 'TU RANGO',
                pill2Val: NIVELES[calcularNivelIdx(userStats.xpTotal)].nombre.replace(/\s+Lvl\s+\d+/i, ''),
                pill2Icon: 'ph-shield-star',
                pill3Label: 'PARTIDAS',
                pill3Val: `${userStats.partidasJugadas || 0} Jugadas`,
                pill3Icon: 'ph-game-controller'
            };

            const activeLeyenda = diffElegida === 'dificil' ? 'active' : '';
            const activeCrack = diffElegida === 'medio' ? 'active' : '';
            const activePromesa = diffElegida === 'facil' ? 'active' : '';

            // Pastillas limpias de dificultad (SIN ICONOS, SÓLO TIPOGRAFÍA PULIDA)
            const diffFilterBarHTML = `
            <div class="ranking-diff-filter-bar">
                <button type="button" class="rank-diff-btn diff-dificil ${activeLeyenda}" onclick="abrirModalRanking('solo', 'dificil')">
                    <div class="diff-btn-labels">
                        <strong class="diff-title">Leyenda</strong>
                        <span class="diff-tag">45s · 1.5x XP</span>
                    </div>
                </button>
                <button type="button" class="rank-diff-btn diff-medio ${activeCrack}" onclick="abrirModalRanking('solo', 'medio')">
                    <div class="diff-btn-labels">
                        <strong class="diff-title">Crack</strong>
                        <span class="diff-tag">Libre · 1.0x XP</span>
                    </div>
                </button>
                <button type="button" class="rank-diff-btn diff-facil ${activePromesa}" onclick="abrirModalRanking('solo', 'facil')">
                    <div class="diff-btn-labels">
                        <strong class="diff-title">Promesa</strong>
                        <span class="diff-tag">Pistas · 0.8x XP</span>
                    </div>
                </button>
            </div>`;

            htmlContenido += diffFilterBarHTML;
            htmlContenido += noticeBannerHTML;

            htmlContenido += `<div class="liga-table-card"><div class="ranking-rows-scroll">`;
            if (!ranking || !ranking.length) {
                const emptyMsg = diffElegida === 'dificil'
                    ? 'Aún no hay récords en dificultad Leyenda.<br>¡Completá una partida en 45s para inaugurar el podio!'
                    : diffElegida === 'facil'
                    ? 'Aún no hay récords en dificultad Promesa.<br>¡Jugá una partida para registrar tu nombre en el ranking!'
                    : 'Aún no hay registros en dificultad Crack.';
                htmlContenido += `<p style="color:var(--text-muted);text-align:center;padding:35px 20px;line-height:1.4;">${emptyMsg}</p>`;
            } else {
                ranking.forEach((f, i) => {
                    const med = renderRankSlot(i);
                    const nombreJugador = (f.nombre || 'Anónimo').trim();
                    const esPropio = miNombre && nombreJugador.toLowerCase() === miNombre.toLowerCase();
                    htmlContenido += `
                    <div class="liga-row-item ${esPropio ? 'es-propio' : ''}">
                        <span class="inspect-clickable-user" onclick="inspeccionarPerfilRival('${nombreJugador.replace(/'/g, "\\'")}')" title="Ver carta de ${sanitizarHTML(nombreJugador)}">
                            ${med} ${obtenerAvatarCirculoHTML(nombreJugador)} <span class="ranking-user-name">${sanitizarHTML(nombreJugador)}</span>
                        </span>
                        <span style="color:var(--accent-color); font-weight:900; font-size:1.05rem; flex-shrink:0; margin-left:8px; white-space:nowrap;">
                            ${f.puntaje || 0} <span style="font-size:.78rem; color:var(--text-muted); font-weight:700;">pts</span>
                        </span>
                    </div>`;
                });
            }
            htmlContenido += '</div>';

            // 📌 FILA ANCLADA (STICKY) SI ESTÁS FUERA DEL TOP 50
            if (miPuestoIdx >= 50 && recordReal > 0) {
                htmlContenido += `
                <div class="liga-row-item sticky-user-row es-propio">
                    <span class="inspect-clickable-user" onclick="inspeccionarPerfilRival('${miNombre.replace(/'/g, "\\'")}')" title="Tu posición">
                        ${renderRankSlot(0, true, miPuestoIdx + 1)} ${obtenerAvatarCirculoHTML(miNombre)} <span class="ranking-user-name"><b>${sanitizarHTML(miNombre)} (Vos)</b></span>
                    </span>
                    <span style="color:var(--accent-color); font-weight:900; font-size:1.05rem; flex-shrink:0; margin-left:8px; white-space:nowrap;">
                        ${recordReal.toLocaleString('es-AR')} <span style="font-size:.78rem; color:var(--text-muted); font-weight:700;">pts</span>
                    </span>
                </div>`;
            }

            htmlContenido += '</div>';

        } else if (modoEspecifico === 'v_historico') {
            const { data: rankingRaw, error } = await supabaseClient.rpc('obtener_ranking_versus_global', { p_tipo: 'historico' });
            if (error) throw error;

            const rankingCompleto = (rankingRaw || []).filter(f => {
                const nom = (f.nombre_jugador || '').trim();
                return nom && !esRegistroBot(nom, f.victorias_acumuladas);
            });
            const ranking = rankingCompleto.slice(0, 50); // ⚡ TOP 50
            await cargarAvataresParaNombres(ranking.map(f => f.nombre_jugador));
            const miPuestoIdx = rankingCompleto.findIndex(f => (f.nombre_jugador || '').trim().toLowerCase() === miNombre.toLowerCase());

            // 🎯 Sincronización: si estás en el ranking, toma las victorias oficiales de la nube
            const victoriasReales = miPuestoIdx !== -1 
                ? Number(rankingCompleto[miPuestoIdx].victorias_acumuladas) 
                : (userStats.partidasGanadas || 0);

            // Ajustamos las jugadas versus para que el ratio nunca supere el 100%
            const duelosJugados = Math.max(victoriasReales, userStats.partidasVersus || 0);
            const ratioReal = duelosJugados > 0 ? Math.round((victoriasReales / duelosJugados) * 100) : (victoriasReales > 0 ? 100 : 0);

            headerConfig = {
                img: 'ranking-icon-1v1.webp',
                glowClass: 'glow-blue',
                badgeImg: 'ranking-icon-1v1.webp',
                badgeTitle: 'Top 50 Global',
                badgeSub: '1 vs 1 Histórico',
                badgeColor: '#2979ff',
                pill1Label: 'VICTORIAS',
                pill1Val: `${victoriasReales} PG`,
                pill1Icon: 'ph-sword',
                pill2Label: 'RATIO 1V1',
                pill2Val: `${ratioReal}% W/L`,
                pill2Icon: 'ph-chart-line-up',
                pill3Label: 'DUELOS',
                pill3Val: `${duelosJugados} Jugados`,
                pill3Icon: 'ph-users-three'
            };

            htmlContenido += `<div class="liga-table-card"><div class="ranking-rows-scroll">`;
            if (!ranking || !ranking.length) {
                htmlContenido += `<p style="color:var(--text-muted);text-align:center;padding:30px;">Sin partidos registrados en este período.</p>`;
            } else {
                ranking.forEach((f, i) => {
                    const med = renderRankSlot(i);
                    const nombreJugador = (f.nombre_jugador || 'Anónimo').trim();
                    const esPropio = miNombre && nombreJugador.toLowerCase() === miNombre.toLowerCase();
                    htmlContenido += `
                    <div class="liga-row-item ${esPropio ? 'es-propio' : ''}">
                        <span class="inspect-clickable-user" onclick="inspeccionarPerfilRival('${nombreJugador.replace(/'/g, "\\'")}')" title="Ver carta de ${sanitizarHTML(nombreJugador)}">
                            ${med} ${obtenerAvatarCirculoHTML(nombreJugador)} <span class="ranking-user-name">${sanitizarHTML(nombreJugador)}</span>
                        </span>
                        <span style="color:var(--accent-color); font-weight:900; font-size:1.05rem; flex-shrink:0; margin-left:8px; white-space:nowrap;">
                            ${f.victorias_acumuladas || 0} <span style="font-size:.78rem; color:var(--text-muted); font-weight:700;">G</span>
                        </span>
                    </div>`;
                });
            }
            htmlContenido += '</div>';

            // 📌 FILA ANCLADA (STICKY) SI ESTÁS FUERA DEL TOP 50
            if (miPuestoIdx >= 50 && (userStats.partidasGanadas || 0) > 0) {
                const misWins = rankingCompleto[miPuestoIdx]?.victorias_acumuladas || userStats.partidasGanadas || 0;
                htmlContenido += `
                <div class="liga-row-item sticky-user-row es-propio">
                    <span class="inspect-clickable-user" onclick="inspeccionarPerfilRival('${miNombre.replace(/'/g, "\\'")}')" title="Tu posición">
                        ${renderRankSlot(0, true, miPuestoIdx + 1)} ${obtenerAvatarCirculoHTML(miNombre)} <span class="ranking-user-name"><b>${sanitizarHTML(miNombre)} (Vos)</b></span>
                    </span>
                    <span style="color:var(--accent-color); font-weight:900; font-size:1.05rem; flex-shrink:0; margin-left:8px; white-space:nowrap;">
                        ${misWins} <span style="font-size:.78rem; color:var(--text-muted); font-weight:700;">G</span>
                    </span>
                </div>`;
            }

            htmlContenido += '</div>';

        } else if (modoEspecifico === 'v_semanal') {
            const { data: rankingRaw, error } = await supabaseClient.rpc('obtener_ranking_versus_global', { p_tipo: 'semanal' });
            if (error) throw error;

            const rankingCompleto = (rankingRaw || []).filter(f => {
                const nom = (f.nombre_jugador || '').trim();
                return nom && !esRegistroBot(nom, f.victorias_acumuladas);
            });
            const ranking = rankingCompleto.slice(0, 50); // ⚡ TOP 50
            await cargarAvataresParaNombres(ranking.map(f => f.nombre_jugador));
            const miIdx = rankingCompleto.findIndex(f => (f.nombre_jugador || '').trim().toLowerCase() === miNombre.toLowerCase());
            const miPuestoSemanal = miIdx !== -1 ? `#${miIdx + 1}` : 'Sin clasif.';

            const diaSemana = new Date().getDay();
            const diasParaCierre = diaSemana === 0 ? 0 : 7 - diaSemana;
            const textoCierre = diasParaCierre === 0 ? 'Hoy 23:59' : `Domingo (${diasParaCierre}d)`;

            headerConfig = {
                img: 'ranking-icon-semanal.webp',
                glowClass: 'glow-gold',
                badgeImg: 'ranking-icon-semanal.webp',
                badgeTitle: 'Top 50 Semanal',
                badgeSub: 'Temporada Activa',
                badgeColor: '#eab308',
                pill1Label: 'PREMIOS PODIO',
                pill1Val: 'Cofres de XP',
                pill1Icon: 'ph-gift',
                pill2Label: 'TU PUESTO',
                pill2Val: miPuestoSemanal,
                pill2Icon: 'ph-hash',
                pill3Label: 'CIERRE',
                pill3Val: textoCierre,
                pill3Icon: 'ph-clock-countdown'
            };

            htmlContenido += `
            <div class="ranking-reward-notice semanal">
                <i class="ph-fill ph-trophy"></i>
                <span><b>Premios de Temporada:</b> Los 3 primeros al finalizar el domingo ganan <b>Cofres de XP</b>.</span>
            </div>`;

            htmlContenido += `<div class="liga-table-card"><div class="ranking-rows-scroll">`;
            if (!ranking || !ranking.length) {
                htmlContenido += `<p style="color:var(--text-muted);text-align:center;padding:30px;">Sin partidos registrados en este período.</p>`;
            } else {
                ranking.forEach((f, i) => {
                    const med = renderRankSlot(i);
                    const nombreJugador = (f.nombre_jugador || 'Anónimo').trim();
                    const esPropio = miNombre && nombreJugador.toLowerCase() === miNombre.toLowerCase();
                    htmlContenido += `
                    <div class="liga-row-item ${esPropio ? 'es-propio' : ''}">
                        <span class="inspect-clickable-user" onclick="inspeccionarPerfilRival('${nombreJugador.replace(/'/g, "\\'")}')" title="Ver carta de ${sanitizarHTML(nombreJugador)}">
                            ${med} ${obtenerAvatarCirculoHTML(nombreJugador)} <span class="ranking-user-name">${sanitizarHTML(nombreJugador)}</span>
                        </span>
                        <span style="color:var(--accent-color); font-weight:900; font-size:1.05rem; flex-shrink:0; margin-left:8px; white-space:nowrap;">
                            ${f.victorias_acumuladas || 0} <span style="font-size:.78rem; color:var(--text-muted); font-weight:700;">G</span>
                        </span>
                    </div>`;
                });
            }
            htmlContenido += '</div>';

            // 📌 FILA ANCLADA (STICKY) SI ESTÁS FUERA DEL TOP 50
            if (miIdx >= 50) {
                const misWinsSemana = rankingCompleto[miIdx]?.victorias_acumuladas || 0;
                htmlContenido += `
                <div class="liga-row-item sticky-user-row es-propio">
                    <span class="inspect-clickable-user" onclick="inspeccionarPerfilRival('${miNombre.replace(/'/g, "\\'")}')" title="Tu posición">
                        ${renderRankSlot(0, true, miIdx + 1)} ${obtenerAvatarCirculoHTML(miNombre)} <span class="ranking-user-name"><b>${sanitizarHTML(miNombre)} (Vos)</b></span>
                    </span>
                    <span style="color:var(--accent-color); font-weight:900; font-size:1.05rem; flex-shrink:0; margin-left:8px; white-space:nowrap;">
                        ${misWinsSemana} <span style="font-size:.78rem; color:var(--text-muted); font-weight:700;">G</span>
                    </span>
                </div>`;
            }

            htmlContenido += '</div>';
        }

        body.innerHTML = `
        <div class="ranking-split-grid">
            <div class="ranking-left-panel">
                <div class="ranking-brand-box">
                    <div class="trophy-stage-wrapper">
                        <div class="trophy-glow-backdrop ${headerConfig.glowClass}"></div>
                        <div class="trophy-main-img-box">
                            <img src="${headerConfig.img}" alt="Ícono Modo" class="trophy-main-img">
                        </div>
                    </div>
                    <h2 class="liga-modal-title">Salón de la Fama</h2>
                </div>

                <div class="modal-header-right-pills ranking-pills-column">
                    <div class="header-stat-pill">
                        <i class="ph-bold ${headerConfig.pill1Icon}" style="color: ${headerConfig.badgeColor};"></i>
                        <div class="stat-pill-info">
                            <span>${headerConfig.pill1Label}</span>
                            <strong>${headerConfig.pill1Val}</strong>
                        </div>
                    </div>
                    <div class="header-stat-pill">
                        <i class="ph-bold ${headerConfig.pill2Icon}" style="color: ${headerConfig.badgeColor};"></i>
                        <div class="stat-pill-info">
                            <span>${headerConfig.pill2Label}</span>
                            <strong>${headerConfig.pill2Val}</strong>
                        </div>
                    </div>
                    <div class="header-stat-pill">
                        <i class="ph-bold ${headerConfig.pill3Icon}" style="color: ${headerConfig.badgeColor};"></i>
                        <div class="stat-pill-info">
                            <span>${headerConfig.pill3Label}</span>
                            <strong>${headerConfig.pill3Val}</strong>
                        </div>
                    </div>
                </div>

                <div class="ranking-sidebar-menu">
                    ${subMenuHTML}
                </div>
            </div>

            <div class="ranking-right-panel">
                <div class="ranking-table-top-bar">
                    <div class="ranking-active-badge" style="--badge-color:${headerConfig.badgeColor};">
                        <span class="badge-dot-live" style="background:${headerConfig.badgeColor}; box-shadow:0 0 10px ${headerConfig.badgeColor};"></span>
                        <img src="${headerConfig.badgeImg}" alt="Ícono" class="badge-title-png-icon">
                        <span class="badge-title-text">${headerConfig.badgeTitle}</span>
                        <span class="badge-sep">·</span>
                        <span class="badge-sub-pill" style="color:${headerConfig.badgeColor};">${headerConfig.badgeSub}</span>
                    </div>

                    <!-- 🔍 BUSCADOR EN VIVO DE JUGADORES -->
                    <div class="ranking-search-box">
                        <i class="ph-bold ph-magnifying-glass"></i>
                        <input type="text" class="ranking-search-input" placeholder="Buscar jugador..." oninput="filtrarJugadoresRanking(this.value)">
                    </div>
                </div>
                ${htmlContenido}
            </div>
        </div>`;

    } catch (e) {
        console.error("Error al leer ranking global:", e);
        body.innerHTML = `<div style="text-align:center;padding:40px;color:var(--danger-color);"><i class="ph-duotone ph-warning-circle" style="font-size:3rem;"></i><br><br><b>Error de conexión con la base de datos</b></div>`;
    }
}

// --- Ayudantes de UI y Abandono ---

function actualizarHUDSoloGuessr() {
    const dock = document.getElementById('guessr-solo-dock');
    const soloPill = document.getElementById('guessr-solo-pill');
    const versusHud = document.getElementById('versus-center-hud');
    if (!dock) return;

    if (esModoVersus) {
        dock.style.setProperty('display', 'none', 'important');
        if (versusHud) versusHud.style.setProperty('display', 'flex', 'important');
        return;
    }

    if (versusHud) versusHud.style.setProperty('display', 'none', 'important');
    dock.style.setProperty('display', 'inline-flex', 'important');
    if (soloPill) soloPill.style.setProperty('display', 'inline-flex', 'important');

    // Mode tag & telemetry (Zero conflict across Promesa / Crack / Leyenda / Diario / 24hs)
    const modeTagEl = document.getElementById('sg2-solo-mode-tag');
    const teleTxtEl = document.getElementById('sg2-telemetry-mode-txt');
    if (modeTagEl) {
        if (esModoDiario) {
            modeTagEl.className = 'sg2-mode-badge diario';
            modeTagEl.innerHTML = '<i class="ph-fill ph-calendar-star"></i> RETO DIARIO';
            if (teleTxtEl) teleTxtEl.textContent = 'RETO DIARIO · 5 ESTADIOS';
        } else if (esModoDesafioAsincronico) {
            modeTagEl.className = 'sg2-mode-badge desafio';
            modeTagEl.innerHTML = '<i class="ph-bold ph-hourglass-high"></i> DESAFÍO 24HS';
            if (teleTxtEl) teleTxtEl.textContent = 'DESAFÍO 24 HORAS · 5 ESTADIOS';
        } else if (guessrDificultad === 'facil') {
            modeTagEl.className = 'sg2-mode-badge promesa';
            modeTagEl.innerHTML = '<i class="ph-fill ph-sparkle"></i> PROMESA · 0.8x';
            if (teleTxtEl) teleTxtEl.textContent = 'MODO PROMESA · CON PISTAS';
        } else if (guessrDificultad === 'dificil') {
            modeTagEl.className = 'sg2-mode-badge leyenda';
            modeTagEl.innerHTML = '<i class="ph-fill ph-flame"></i> LEYENDA · 1.5x';
            if (teleTxtEl) teleTxtEl.textContent = 'MODO LEYENDA · 45s SIN PISTAS';
        } else {
            modeTagEl.className = 'sg2-mode-badge crack';
            modeTagEl.innerHTML = '<i class="ph-bold ph-compass"></i> CRACK · 1.0x';
            if (teleTxtEl) teleTxtEl.textContent = 'MODO CRACK · VUELO LIBRE';
        }
    }

    // Round label
    const rLabel = document.getElementById('hud-round-label');
    if (rLabel) rLabel.textContent = `Ronda ${guessrRondaActual}/5`;

    // 5-Round Stepper Chips with actual completed round points
    const dotsContainer = document.getElementById('hud-round-dots-bar');
    if (dotsContainer) {
        let dotsHtml = '';
        for (let i = 1; i <= 5; i++) {
            const histItem = guessrHistorialRondas.find(h => h.ronda === i);
            if (i < guessrRondaActual) {
                const ptsK = histItem ? (histItem.puntos >= 1000 ? (histItem.puntos / 1000).toFixed(1) + 'k' : histItem.puntos) : '';
                dotsHtml += `<span class="sg2-r-chip done">✓${ptsK ? ` <span class="sg2-r-pts">${ptsK}</span>` : ''}</span>`;
            } else if (i === guessrRondaActual) {
                dotsHtml += `<span class="sg2-r-chip active">R${i}</span>`;
            } else {
                dotsHtml += `<span class="sg2-r-chip">${i}</span>`;
            }
        }
        dotsContainer.innerHTML = dotsHtml;
    }

    // Score
    const scoreVal = document.getElementById('hud-score-val');
    if (scoreVal) scoreVal.textContent = (guessrPuntosTotales || 0).toLocaleString('es-AR');

    // Pistas (Fácil / Promesa)
    const hintsBox = document.getElementById('guessr-hud-hints');
    if (hintsBox) {
        if (guessrDificultad === 'facil' && !esModoDiario) {
            hintsBox.style.setProperty('display', 'inline-flex', 'important');
        } else {
            hintsBox.style.setProperty('display', 'none', 'important');
        }
    }

    // Timer (Leyenda / Difícil)
    const timerBadge = document.getElementById('hud-timer-badge');
    const timerVal = document.getElementById('hud-timer-val');
    const timerFill = document.getElementById('sg2-timer-fill');
    const mcSolo = document.getElementById('modal-card');
    if (mcSolo) {
        mcSolo.classList.remove('sg2-versus-active');
        mcSolo.classList.toggle('sg2-leyenda-active', guessrDificultad === 'dificil' && !esModoDiario);
    }

    if (guessrDificultad === 'dificil' && !esModoDiario) {
        if (timerBadge) timerBadge.style.setProperty('display', 'inline-flex', 'important');
        if (timerVal) {
            timerVal.textContent = guessrTiempoRestanteIndividual + 's';
            const isUrgent = guessrTiempoRestanteIndividual <= 5 && guessrTiempoRestanteIndividual > 0;
            timerBadge.classList.toggle('timer-urgent-pulse', isUrgent);
        }
        if (timerFill) timerFill.style.width = Math.max(0, (guessrTiempoRestanteIndividual / 45) * 100) + '%';
    } else {
        if (timerBadge) timerBadge.style.setProperty('display', 'none', 'important');
    }
}
window.actualizarHUDSoloGuessr = actualizarHUDSoloGuessr;

function actualizarDotsProgreso(){
    const c=document.getElementById('rounds-progress');
    if(c){
        let html='';
        for(let i=1;i<=5;i++){
            let cls='round-dot';
            if(i<guessrRondaActual)cls+=' done';
            else if(i===guessrRondaActual)cls+=' current';
            html+=`<div class="${cls}"></div>`;
        }
        c.innerHTML=html;
    }
    actualizarHUDSoloGuessr();
}

async function manejarAbandonoRival(motivo = null) {
    // 🛡️ ESCUDO ANTI-DUPLICADOS: Si la partida terminó sus 5 rondas, jamás se procesa como abandono
    const partidaYaFinalizada = guessrRondaActual > 5 || (guessrRondaActual === 5 && resultadosRondaMostrados);
    if (!versusPartidaEnCurso || partidaYaFinalizada) return;
    versusPartidaEnCurso = false; // Cerramos la puerta al instante
    if (typeof resetearEscudoAntiPestanaVersus === 'function') resetearEscudoAntiPestanaVersus();
    if (typeof limpiarTimersSalaPrivadaYVersus === 'function') limpiarTimersSalaPrivadaYVersus();
    if (versusTimerInterval) { clearInterval(versusTimerInterval); versusTimerInterval = null; }
    if (guessrTimerIndividualInterval) { clearInterval(guessrTimerIndividualInterval); guessrTimerIndividualInterval = null; }
    if (versusCountdownInterval) { clearInterval(versusCountdownInterval); versusCountdownInterval = null; }
    if (handshakeInterval) { clearInterval(handshakeInterval); handshakeInterval = null; }
    if (botAntesTimer) { clearTimeout(botAntesTimer); botAntesTimer = null; }
    if (botSiguienteTimer) { clearTimeout(botSiguienteTimer); botSiguienteTimer = null; }
    if (typeof _sg2Sesion !== 'undefined' && _sg2Sesion && typeof _sg2Sesion.reset === 'function') _sg2Sesion.reset();
    resultadosRondaMostrados = false;
    versusBufferVotosRival = {};
    if (versusChannel) {
        const canalFin = versusChannel;
        versusChannel = null;
        try { if (supabaseClient) supabaseClient.removeChannel(canalFin); } catch (_) {}
    }
    
    showToast("🏆 ¡Victoria por abandono! Tu oponente se retiró de la cancha.", "ph-trophy", "success");
    
    const id = getUserId();
    const nombreLocal = asegurarNickJugadorRegistrable();
    
    // 🏅 COMPUTACIÓN REGLAMENTARIA: Sumamos victoria al perfil local, +2 SP y +1000 XP en una sola escritura atómica
    userStats.partidasGanadas = (userStats.partidasGanadas || 0) + 1;
    userStats.partidasJugadas = (userStats.partidasJugadas || 0) + 1;
    userStats.partidasVersus = (userStats.partidasVersus || 0) + 1;
    userStats.puntosHabilidad = (userStats.puntosHabilidad || 0) + 2;
    localStorage.setItem('ev_primera_partida_finalizada_' + id, 'true');
    localStorage.setItem('ev_primera_partida_finalizada_global', 'true');
    agregarXP(1000); 
    
    // Impactamos el triunfo en la base de datos remota de Supabase
        try {
            const esAutoAbandono = typeof navigator !== 'undefined' && (navigator.webdriver || window.__TIKTOK_RECORDER__);
            if (supabaseClient && !esAutoAbandono && !esRegistroBot(nombreLocal, 0)) {
                const idFinal = (typeof obtenerIdNube === 'function') ? obtenerIdNube() : ((id && id !== 'guest') ? id : obtenerIdRedVersus());
                await supabaseClient.from('victorias_versus').insert([{ id_usuario: idFinal, nombre: nombreLocal, liga: versusLigaOrigen }]);
                console.log("[1v1] Victoria por abandono asentada en la nube de Supabase.");
            }
            
            // 🛡️ CASTIGO AL RIVAL: Si estábamos en una liga, el que se queda le anota la derrota al que huyó
            if (supabaseClient && versusLigaOrigen) {
                const nombreHuidor = (versusRivalNombre && versusRivalNombre !== "RIVAL") ? versusRivalNombre : "Anónimo";
                await supabaseClient.from('derrotas_versus').insert([{ id_usuario: 'abandono_tec', nombre: nombreHuidor, liga: versusLigaOrigen }]);
                console.log("[1v1] Derrota técnica (L) anotada al rival que huyó.");
            }
        } catch(err) {
            console.error("Error al registrar resultado por abandono en la nube:", err);
        }

        // Desarmamos la interfaz del mapa y le clavamos la pantalla de victoria inmediata en el modal
    const container = document.getElementById('modal-video-container');
    document.getElementById('game-ui').style.display = 'none';
    const cardAb = document.getElementById('modal-card');
    if (typeof ocultarRevealRondaV2 === 'function') ocultarRevealRondaV2();
    if (cardAb) {
        cardAb.classList.remove('stadium-guessr-layout', 'sg2-round-resolved', 'sg2-pressure-active', 'sg2-leyenda-active', 'sg2-versus-active', 'sg2-map-expanded', 'resultado-final', 'resultado-final-layout');
        cardAb.classList.add('resultado-final', 'resultado-final-layout');
    }
    if (guessrMapInstance) {
        try { guessrMapInstance.remove(); } catch (e) {}
        guessrMapInstance = null;
    }

    const subtituloAbandono = motivo === 'tab_switch'
        ? 'Tu oponente salió de la pestaña durante la ronda y perdió por Fair Play.'
        : 'Tu oponente abandonó la sesión o se quedó sin datos.';

    const botonFinal = versusLigaOrigen
        ? `<button onclick="cerrarModalVideo(); abrirModalLigaAmigosPrivada();" class="btn-3d btn-endgame-save" style="padding:13px 24px;max-width:100%;width:100%;"><i class="ph-fill ph-users-three"></i> Volver a mi Liga</button>`
        : `<button onclick="cerrarModalVideo(); abrirModalRanking('v_historico');" class="btn-3d btn-endgame-rank" style="padding:13px 24px;max-width:100%;width:100%;"><img src="medalla-oro.webp" alt="Ranking" style="width:24px;height:24px;object-fit:contain;"> Ver Tabla de Posiciones</button>`;
    container.innerHTML = `
    <div style="text-align:center;padding:36px 22px;color:var(--text-main);display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100%;box-sizing:border-box;background: radial-gradient(circle at 50% -15%, rgba(0, 230, 118, 0.20) 0%, transparent 65%), radial-gradient(circle at 50% 105%, rgba(41, 121, 255, 0.10) 0%, transparent 55%), linear-gradient(180deg, #0c1520 0%, #060a10 100%);">
        <div style="width: 125px; height: 125px; margin-bottom: 14px; display: flex; align-items: center; justify-content: center;">
            <img src="liga-trofeo-header.webp" alt="Trofeo" style="width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(0 0 18px rgba(0, 230, 118, 0.9)) drop-shadow(0 0 35px rgba(0, 230, 118, 0.45)); animation: rayoGlow 2.5s infinite alternate ease-in-out;">
        </div>
        <h2 style="font-size:1.85rem;font-weight:900;text-transform:uppercase;margin-bottom:10px;color:#00e676;text-shadow:0 0 18px rgba(0,230,118,0.55);letter-spacing:-0.5px;">¡VICTORIA POR ABANDONO!</h2>
        <p style="color:var(--text-muted);margin-bottom:24px;font-size:.95rem;max-width:340px;line-height:1.5;">${subtituloAbandono}</p>
        ${botonFinal}
    </div>`;
    
    setTimeout(() => lanzarConfetti(document.getElementById('modal-card')), 250);
    versusLigaOrigen = null;
    esModoVersus = false;
    versusPartidaEnCurso = false;
}

window.toggleGuessrHintBalloon = function(event) {
    if (event) {
        event.stopPropagation();
    }
    const btn = event && (event.currentTarget || (event.target && event.target.closest('.guessr-hint-btn')));
    let container = btn ? btn.closest('.guessr-hud-hints') || btn.parentElement : null;
    let balloon = container ? container.querySelector('.guessr-hint-balloon') : null;
    if (!balloon) {
        // Fallback dinámico al contenedor de pistas actualmente visible en pantalla
        const hintsVisible = Array.from(document.querySelectorAll('.guessr-hud-hints')).find(el => {
            const style = window.getComputedStyle(el);
            return style && style.display !== 'none' && style.visibility !== 'hidden';
        });
        balloon = (hintsVisible && hintsVisible.querySelector('.guessr-hint-balloon')) || document.querySelector('.guessr-hint-balloon');
    }
    if (balloon) {
        const estaActivo = balloon.classList.contains('active');
        document.querySelectorAll('.guessr-hint-balloon').forEach(b => b.classList.remove('active'));
        if (!estaActivo) {
            balloon.classList.add('active');
        }
    }
};

// Cierre automático del globo de ayuda al hacer click fuera
if (!window._guessrHintBalloonDismissListener) {
    window._guessrHintBalloonDismissListener = true;
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.guessr-hint-btn') && !e.target.closest('.guessr-hint-balloon')) {
            document.querySelectorAll('.guessr-hint-balloon.active').forEach(b => b.classList.remove('active'));
        }
    });
}

// --- Invitaciones de Ligas y Enlaces ---

// 📨 ENVÍA LA INVITACIÓN DIRECTA AL PERFIL DEL USUARIO DESCONOCIDO
window.enviarInvitacionDirectaRival = async function(nombreLiga, nombreRival, btn) {
    if (!supabaseClient) return;
    const u = obtenerUsuarioLogueado();
    const miNombre = (getPref('ev_custom_nick', '') || (u ? u.name.split(' ')[0] : 'Jugador')).trim();

    if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<i class="ph-bold ph-circle-notch animate-spin"></i> Enviando invitación...`;
    }

    try {
        // Verificar si ya le enviaste una invitación que aún no respondió
        const { data: previas } = await supabaseClient
            .from('invitaciones_liga')
            .select('id')
            .eq('liga', nombreLiga)
            .ilike('para_nombre', nombreRival.trim())
            .eq('estado', 'pendiente')
            .limit(1);

        if (previas && previas.length > 0) {
            showToast(`Ya le enviaste una invitación pendiente a ${nombreRival} ⏳`, 'ph-hourglass', 'warning');
            if (btn) btn.innerHTML = `<i class="ph-bold ph-check"></i> Invitación pendiente`;
            return;
        }

        const { error } = await supabaseClient
            .from('invitaciones_liga')
            .insert([{
                de_nombre: miNombre,
                para_nombre: nombreRival.trim(),
                liga: nombreLiga,
                estado: 'pendiente'
            }]);

        if (error) throw error;

        showToast(`¡Invitación enviada a ${nombreRival}! Le aparecerá en su pantalla 🚀`, 'ph-paper-plane-tilt', 'success');
        if (btn) {
            btn.innerHTML = `<i class="ph-bold ph-check"></i> ¡Invitación enviada!`;
            btn.style.opacity = '0.7';
        }
    } catch (err) {
        console.error("Error al enviar invitación:", err);
        showToast("Error al enviar la invitación.", "ph-warning-circle", "danger");
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = `<i class="ph-bold ph-paper-plane-tilt"></i> Reintentar invitación`;
        }
    }
};

// 🔔 COMPRUEBA SI TENÉS INVITACIONES PENDIENTES DE OTROS JUGADORES
async function verificarInvitacionesLigaPendientes() {
    if (!supabaseClient) return;
    const u = obtenerUsuarioLogueado();
    const miNombre = (getPref('ev_custom_nick', '') || (u ? u.name.split(' ')[0] : '')).trim();
    if (!miNombre || miNombre === 'Jugador' || miNombre === 'Invitado') return;

    // Si ya pertenecés a una liga, no mostramos invitaciones nuevas para no pisarte la actual
    if (localStorage.getItem('ev_codigo_liga_amigos')) return;

    try {
        const { data: invs, error } = await supabaseClient
            .from('invitaciones_liga')
            .select('id, de_nombre, liga')
            .ilike('para_nombre', miNombre)
            .eq('estado', 'pendiente')
            .order('created_at', { ascending: false })
            .limit(1);

        if (!error && invs && invs.length > 0) {
            mostrarPopupInvitacionLiga(invs[0]);
        }
    } catch (e) {}
}

function mostrarPopupInvitacionLiga(inv) {
    const existente = document.getElementById('invitacion-liga-popup');
    if (existente) existente.remove();

    const popup = document.createElement('div');
    popup.id = 'invitacion-liga-popup';
    popup.style.cssText = `
        position: fixed; top: 24px; left: 0; right: 0; margin: 0 auto; width: max-content; max-width: 92%;
        background: var(--glass-bg); border: 2px solid var(--accent-color); padding: 18px 22px; border-radius: 16px;
        z-index: 100060; display:flex; flex-direction:column; align-items:center; gap:12px; text-align:center;
        box-shadow: var(--shadow-strong); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
        animation: fadeSlideUp 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) both;
    `;

    const nombreVisual = inv.liga.replace(/_/g, ' ');

    popup.innerHTML = `
        <div style="font-weight:900; font-size:0.95rem; color:var(--text-main);">
            <i class="ph-duotone ph-envelope-open" style="color:var(--accent-color); font-size:1.3rem; vertical-align:middle;"></i> 
            ¡<b>${sanitizarHTML(inv.de_nombre)}</b> te invitó a sumarte a su liga <b>${sanitizarHTML(nombreVisual)}</b>!
        </div>
        <div style="display:flex; gap:10px; width:100%;">
            <button onclick="responderInvitacionLiga(${inv.id}, '${inv.liga}', true)" class="btn-3d primary" style="flex:1; padding:12px;">Unirme</button>
            <button onclick="responderInvitacionLiga(${inv.id}, '${inv.liga}', false)" class="btn-3d secondary" style="flex:1; padding:12px;">Rechazar</button>
        </div>
    `;
    document.body.appendChild(popup);
}

window.responderInvitacionLiga = async function(idInv, nombreLiga, aceptar) {
    const popup = document.getElementById('invitacion-liga-popup');
    if (popup) popup.remove();

    if (supabaseClient && idInv) {
        try {
            await supabaseClient
                .from('invitaciones_liga')
                .update({ estado: aceptar ? 'aceptada' : 'rechazada' })
                .eq('id', idInv);
        } catch (e) {}
    }

    if (aceptar) {
        await unirseALigaPorLink(nombreLiga);
    } else {
        showToast("Invitación rechazada.", "ph-x-circle", "info");
    }
};

// 🔗 GENERADOR Y COMPARTIDOR DE ENLACE DE LIGA
window.compartirLinkLiga = async function(nombreLiga, rivalNombre = null) {
    if (!nombreLiga) return;
    const urlLimpia = window.location.origin + window.location.pathname;
    const link = `${urlLimpia}?liga=${encodeURIComponent(nombreLiga)}`;
    const nombreVisual = nombreLiga.replace(/_/g, ' ');

    const msg = rivalNombre 
        ? `⚽ ¡Hola ${rivalNombre}! Te invito a unirte a mi liga "${nombreVisual}" en Estadios Virtuales 🌍🏆\nEntrá a este link para sumarte:\n\n${link}`
        : `⚽ ¡Sumate a mi liga "${nombreVisual}" en Estadios Virtuales! 🌍🏆\nEntrá a este link para competir contra nosotros:\n\n${link}`;

    const esMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (esMobile && navigator.share) {
        try {
            await navigator.share({
                title: `Liga ${nombreVisual} | Estadios Virtuales`,
                text: msg
            });
            showToast('¡Invitación enviada! 🚀', 'ph-check-circle', 'success');
            return;
        } catch(e) {}
    }

    if (navigator.clipboard) {
        navigator.clipboard.writeText(msg).then(() => {
            showToast(`¡Link de ${nombreVisual} copiado! Pegalo donde quieras compartirlo 📋`, 'ph-check-circle', 'success');
        }).catch(() => {
            showToast('Error al copiar el enlace.', 'ph-warning-circle', 'danger');
        });
    }
};

// 🚀 UNIÓN AUTOMÁTICA CUANDO UN USUARIO ABRE UN LINK CON ?liga=
async function unirseALigaPorLink(nombreLigaRaw) {
    if (!nombreLigaRaw) return;
    let nombreLiga = decodeURIComponent(nombreLigaRaw).trim().toUpperCase().replace(/\s+/g, '_');

    window.history.replaceState({}, document.title, window.location.pathname);

    let intentos = 0;
    while (!supabaseClient && intentos < 25) {
        await new Promise(r => setTimeout(r, 150));
        intentos++;
    }

    if (!supabaseClient) {
        showToast("Error de conexión al ingresar a la liga.", "ph-warning-circle", "danger");
        return;
    }

    const u = obtenerUsuarioLogueado();
    let miNick = getPref('ev_custom_nick', '');

    if (!miNick && (!u || u.id === 'guest')) {
        const trP = s => (typeof window.evTr === 'function' ? window.evTr(s) : s);
        let nuevoNick = prompt(trP(`🏆 ¡Te invitaron a la liga "${nombreLiga.replace(/_/g, ' ')}"! Ingresá tu apodo:`));
        if (nuevoNick === null) return;
        nuevoNick = nuevoNick.trim() || ("Invitado_" + Math.random().toString(36).substring(2, 6).toUpperCase());
        if (nuevoNick.length > 16) nuevoNick = nuevoNick.substring(0, 16);

        let disponible = await verificarApodoDisponible(nuevoNick);
        while (!disponible) {
            showToast(`El apodo "${nuevoNick}" ya está en uso 🚫`, 'ph-warning-circle', 'danger');
            nuevoNick = prompt(trP(`⚠️ El apodo "${nuevoNick}" ya pertenece a otro jugador. Ingresá uno diferente:`));
            if (nuevoNick === null) return;
            nuevoNick = nuevoNick.trim() || ("Invitado_" + Math.random().toString(36).substring(2, 6).toUpperCase());
            if (nuevoNick.length > 16) nuevoNick = nuevoNick.substring(0, 16);
            disponible = await verificarApodoDisponible(nuevoNick);
        }
        setPref('ev_custom_nick', nuevoNick);
        miNick = nuevoNick;
        renderizarBotonLogin();
    }

    try {
        const { data, error } = await supabaseClient
            .from('ligas')
            .select('nombre_liga')
            .eq('nombre_liga', nombreLiga)
            .limit(1);

        if (error || !data || data.length === 0) {
            showToast("La liga del enlace no existe o fue dada de baja. 🚫", "ph-warning-circle", "danger");
            return;
        }

        localStorage.setItem('ev_codigo_liga_amigos', nombreLiga);

        const nombreParaFichar = getPref('ev_custom_nick', '') || (u ? u.name : 'Anónimo');
        const emailParaFichar = u ? u.email : '';

        if (typeof ficharMiembroLigaSeguro === 'function') {
            await ficharMiembroLigaSeguro(nombreLiga, nombreParaFichar, emailParaFichar, false);
        }

        guardarStats();
        showToast(`¡Te uniste a la liga: ${nombreLiga.replace(/_/g, ' ')}! 👥🔥`, "ph-users-three", "success");
        abrirModalLigaAmigosPrivada();
    } catch(err) {
        console.error("Error al unirse por link de liga:", err);
    }
}

// --- Reacciones, Folklore y Mini Ligas Privadas ---

// Si un jugador cierra la pestaña o el navegador de prepo, gatilla el abandono al rival activo antes de destruir el socket
// Si un jugador cierra la pestaña o el navegador de prepo, gatilla el abandono al rival activo antes de destruir el socket
window.addEventListener('beforeunload', () => {
    if (esModoVersus) {
        try {
            if (versusChannel) {
                versusChannel.send({
                    type: 'broadcast',
                    event: 'rival_abandono',
                    payload: {}
                });
                // 🛡️ CIERRE REGLEMENTARIO INSTANTÁNEO
                if (supabaseClient) supabaseClient.removeChannel(versusChannel);
            }

            // 👇 ESCUDO ANTI-ZOMBIES: Si cierra la pestaña del navegador mientras está buscando rival
            if (supabaseClient && versusPartidaId && !versusPartidaEnCurso && !String(versusPartidaId).startsWith('PRIV_')) {
                supabaseClient.from('partidas').update({ estado: 'cancelada' }).eq('id', versusPartidaId).then();
            }
        } catch (_) {}
    }
});

// ========================================================
// ESCUDO FAIR PLAY ANTI-CAMBIO DE PESTAÑA Y AUTO-RECONEXIÓN 1V1 (VISIBILITY API)
// ========================================================
const VERSUS_TAB_GRACE_MS = 7000;          // 7s de gracia en el 1er aviso (notificación o toque accidental)
const VERSUS_TAB_REPEAT_GRACE_MS = 1000;   // 1s en la 2da salida dentro de la misma partida -> abandono
const VERSUS_TAB_MIN_FLICKER_MS = 400;     // <400ms se ignora como parpadeo accidental del SO
const VERSUS_INACTIVITY_GRACE_MS = 60000;  // 60s de gracia si ya confirmó pin o está entre rondas (humano vs humano)

function resetearEscudoAntiPestanaVersus() {
    if (timerAbandono) {
        clearTimeout(timerAbandono);
        timerAbandono = null;
    }
    versusTabHiddenAt = null;
    versusTabHiddenEnRondaActiva = false;
    versusTabWarnings = 0;
    versusTabLastReturnAt = 0;
    if (typeof window !== 'undefined') window._evPendingAbandonoToast = null;
}

function esRondaVersusActivaSinConfirmar() {
    const partidaYaFinalizada = guessrRondaActual > 5 || (guessrRondaActual === 5 && resultadosRondaMostrados);
    return Boolean(esModoVersus && versusPartidaEnCurso && !partidaYaFinalizada && !miGuessConfirmado && !resultadosRondaMostrados);
}

function resetearEscudoAntiPestanaSolo(mantenerWarnings = false) {
    if (soloTabTimer) {
        clearTimeout(soloTabTimer);
        soloTabTimer = null;
    }
    soloTabHiddenAt = null;
    if (!mantenerWarnings) {
        soloTabWarnings = 0;
        soloTabLastReturnAt = 0;
        if (typeof window !== 'undefined') window._evPendingAbandonoToast = null;
    }
}

function esRondaSoloActivaSinConfirmar() {
    return Boolean(
        !esModoVersus &&
        guessrSoloPartidaEnCurso &&
        !guessrSoloRondaConfirmada &&
        guessrRondaActual >= 1 &&
        guessrRondaActual <= 5 &&
        guessrEstadioCorrecto
    );
}

async function anularRondaRetoDiarioFairPlay() {
    if (!esModoDiario || !esRondaSoloActivaSinConfirmar()) return;

    guessrSoloRondaConfirmada = true;
    resetearEscudoAntiPestanaSolo(true);
    if (guessrTimerIndividualInterval) { clearInterval(guessrTimerIndividualInterval); guessrTimerIndividualInterval = null; }
    if (window.guessrSoloAdvanceTimeout) { clearTimeout(window.guessrSoloAdvanceTimeout); window.guessrSoloAdvanceTimeout = null; }
    if (window.guessrSoloCountdownInterval) { clearInterval(window.guessrSoloCountdownInterval); window.guessrSoloCountdownInterval = null; }

    const btn = document.getElementById('game-action-btn');
    if (btn) {
        btn.setAttribute('data-estado', 'procesando');
        btn.disabled = true;
    }

    const estadioActual = guessrEstadioCorrecto;
    const tLat = parseFloat(String(bscarPropiedad(estadioActual, 'Latitud') || '0').trim().replace(',', '.')) || 0;
    const tLng = parseFloat(String(bscarPropiedad(estadioActual, 'Longitud') || '0').trim().replace(',', '.')) || 0;
    // Antípoda (~20.015 km) para asentar 0 pts exactos también en la sesión verificada de Supabase
    const latAntipoda = -tLat;
    const lngAntipoda = tLng >= 0 ? (tLng - 180) : (tLng + 180);

    if (supabaseClient && typeof _sg2Sesion !== 'undefined' && _sg2Sesion && typeof _sg2Sesion.registrarTiro === 'function') {
        try {
            await _sg2Sesion.registrarTiro(guessrRondaActual, latAntipoda, lngAntipoda);
        } catch (_) {}
    }

    guessrHistorialRondas.push({
        ronda: guessrRondaActual,
        estadio: bscarPropiedad(estadioActual, 'Estadio'),
        club: bscarPropiedad(estadioActual, 'Club'),
        pais: bscarPropiedad(estadioActual, 'País') || '',
        capacidad: bscarPropiedad(estadioActual, 'Capacidad') || '',
        foto: bscarPropiedad(estadioActual, 'Foto') || '',
        lat: tLat,
        lng: tLng,
        distancia: 20015,
        puntos: 0,
        anuladaFairPlay: true
    });
    guessrHistorialCoordenadas.push({
        estadio: bscarPropiedad(estadioActual, 'Estadio'),
        lat: latAntipoda,
        lng: lngAntipoda
    });

    if (typeof actualizarDotsProgreso === 'function') actualizarDotsProgreso();
    if (typeof actualizarHUDSoloGuessr === 'function') actualizarHUDSoloGuessr();

    const toastMsg = '🚫 Ronda anulada (0 pts): saliste de la pestaña durante el Reto Diario.';
    if (typeof reproducirSonido === 'function') reproducirSonido('error');
    if (document.hidden) {
        window._evPendingAbandonoToast = toastMsg;
    } else {
        showToast(toastMsg, "ph-shield-warning", "danger");
    }

    avanzarDeRondaGuessr();
}

function ejecutarAnulacionFairPlaySolo() {
    if (esModoVersus || esModoDiario || !esRondaSoloActivaSinConfirmar()) return;

    const eraDesafio = Boolean(esModoDesafioAsincronico);
    const difJugada = guessrDificultad || 'medio';

    guessrSoloPartidaEnCurso = false;
    guessrSoloRondaConfirmada = true;
    esModoDesafioAsincronico = false;
    if (typeof desafioAsincronicoActivo !== 'undefined') desafioAsincronicoActivo = null;

    resetearEscudoAntiPestanaSolo(false);
    if (guessrTimerIndividualInterval) { clearInterval(guessrTimerIndividualInterval); guessrTimerIndividualInterval = null; }
    if (window.guessrSoloAdvanceTimeout) { clearTimeout(window.guessrSoloAdvanceTimeout); window.guessrSoloAdvanceTimeout = null; }
    if (window.guessrSoloCountdownInterval) { clearInterval(window.guessrSoloCountdownInterval); window.guessrSoloCountdownInterval = null; }
    if (typeof _sg2Sesion !== 'undefined' && _sg2Sesion && typeof _sg2Sesion.reset === 'function') {
        _sg2Sesion.reset();
    }

    const container = document.getElementById('modal-video-container');
    const gameUi = document.getElementById('game-ui');
    if (gameUi) gameUi.style.display = 'none';
    const soloDock = document.getElementById('guessr-solo-dock');
    if (soloDock) soloDock.style.setProperty('display', 'none', 'important');
    const soloTimer = document.getElementById('hud-timer-badge');
    if (soloTimer) soloTimer.style.setProperty('display', 'none', 'important');

    if (typeof ocultarRevealRondaV2 === 'function') ocultarRevealRondaV2();
    const card = document.getElementById('modal-card');
    if (card) {
        card.classList.remove('stadium-guessr-layout', 'sg2-round-resolved', 'sg2-pressure-active', 'sg2-leyenda-active', 'sg2-versus-active', 'sg2-map-expanded', 'resultado-final', 'resultado-final-layout');
        card.classList.add('resultado-final', 'resultado-final-layout');
        card.querySelectorAll('.stamp-badge, #versus-next-round-banner, .taunt-arcade-burst, .sg2-emote-toast').forEach(el => { try { el.remove(); } catch (_) {} });
    }
    if (guessrMapInstance) {
        try { guessrMapInstance.remove(); } catch (_) {}
        guessrMapInstance = null;
    }

    const difSafe = ['facil', 'medio', 'dificil'].includes(difJugada) ? difJugada : 'medio';
    const botonFinal = eraDesafio
        ? `<button onclick="cerrarModalVideo();" class="sg2-btn-tac crimson" style="width:100%;max-width:280px;">CERRAR</button>`
        : `<div class="sg2-end-actions" style="width:100%;max-width:360px;">
            <button onclick="cerrarModalVideo(); iniciarTrivia('${difSafe}');" class="sg2-btn-tac crimson">JUGAR DE NUEVO</button>
            <button onclick="cerrarModalVideo(); abrirModalRanking();" class="sg2-btn-tac amber">SALÓN DE LA FAMA</button>
           </div>`;

    if (container) {
        container.style.height = 'auto';
        container.innerHTML = `
        <div style="text-align:center;padding:36px 22px;color:var(--text-main);display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100%;box-sizing:border-box;background: radial-gradient(circle at 50% -15%, rgba(255, 71, 87, 0.22) 0%, transparent 65%), radial-gradient(circle at 50% 105%, rgba(41, 121, 255, 0.08) 0%, transparent 55%), linear-gradient(180deg, #160c12 0%, #060a10 100%);">
            <div style="width: 96px; height: 96px; margin-bottom: 16px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: rgba(255, 71, 87, 0.14); border: 2px solid rgba(255, 71, 87, 0.45); box-shadow: 0 0 28px rgba(255, 71, 87, 0.35);">
                <i class="ph-fill ph-shield-warning" style="font-size: 3rem; color: #ff5252;"></i>
            </div>
            <h2 style="font-size:1.75rem;font-weight:900;text-transform:uppercase;margin-bottom:10px;color:#ff5252;text-shadow:0 0 18px rgba(255,71,87,0.45);letter-spacing:-0.5px;">PARTIDA ANULADA</h2>
            <p style="color:var(--text-muted);margin-bottom:24px;font-size:.95rem;max-width:360px;line-height:1.5;">Saliste de la pestaña durante una ronda activa. Por Fair Play, el puntaje no fue registrado en el ranking.</p>
            ${botonFinal}
        </div>`;
    }

    const toastMsg = '🚫 Partida anulada por Fair Play: saliste de la pestaña durante la ronda.';
    if (typeof reproducirSonido === 'function') reproducirSonido('error');
    if (document.hidden) {
        window._evPendingAbandonoToast = toastMsg;
    } else {
        showToast(toastMsg, "ph-shield-warning", "danger");
    }
}

async function ejecutarAbandonoPropioVersus(motivo = 'tab_switch') {
    const partidaYaFinalizada = guessrRondaActual > 5 || (guessrRondaActual === 5 && resultadosRondaMostrados);
    if (!esModoVersus || !versusPartidaEnCurso || partidaYaFinalizada) return;

    const rivalNombre = versusRivalNombre;
    const ligaJugada = versusLigaOrigen;
    const eraBot = esModoBot;
    const canal = versusChannel;

    // Bloqueamos el partido de inmediato para impedir dobles disparos o nuevas jugadas
    versusPartidaEnCurso = false;
    esModoVersus = false;
    esModoBot = false;
    versusLigaOrigen = null;
    versusChannel = null;

    resetearEscudoAntiPestanaVersus();
    if (typeof limpiarTimersSalaPrivadaYVersus === 'function') limpiarTimersSalaPrivadaYVersus();
    if (versusTimerInterval) { clearInterval(versusTimerInterval); versusTimerInterval = null; }
    if (guessrTimerIndividualInterval) { clearInterval(guessrTimerIndividualInterval); guessrTimerIndividualInterval = null; }
    if (handshakeInterval) { clearInterval(handshakeInterval); handshakeInterval = null; }
    if (versusCountdownInterval) { clearInterval(versusCountdownInterval); versusCountdownInterval = null; }
    if (botAntesTimer) { clearTimeout(botAntesTimer); botAntesTimer = null; }
    if (botSiguienteTimer) { clearTimeout(botSiguienteTimer); botSiguienteTimer = null; }
    if (typeof _sg2Sesion !== 'undefined' && _sg2Sesion && typeof _sg2Sesion.reset === 'function') {
        _sg2Sesion.reset();
    }

    // Notificamos al rival humano antes de cerrar el canal Realtime
    if (!eraBot && canal) {
        try {
            canal.send({ type: 'broadcast', event: 'rival_abandono', payload: { motivo: motivo } });
            setTimeout(() => {
                try { if (supabaseClient) supabaseClient.removeChannel(canal); } catch (_) {}
            }, 180);
        } catch (_) {}
    }

    // Asentamos derrota técnica local y en H2H
    userStats.partidasJugadas = (userStats.partidasJugadas || 0) + 1;
    userStats.partidasVersus = (userStats.partidasVersus || 0) + 1;
    if (typeof registrarH2HMutual === 'function' && rivalNombre) {
        registrarH2HMutual(rivalNombre, 'loss');
    }
    if (typeof guardarStats === 'function') guardarStats();

    // En 1v1 global (sin liga privada, ya que en liga la derrota la asienta el rival), registramos la derrota en la nube
    try {
        const id = getUserId();
        const idNube1v1 = (typeof obtenerIdNube === 'function') ? obtenerIdNube() : ((id && id !== 'guest') ? id : obtenerIdRedVersus());
        const nombreLocal = asegurarNickJugadorRegistrable();
        const esAuto = typeof navigator !== 'undefined' && (navigator.webdriver || window.__TIKTOK_RECORDER__);
        if (supabaseClient && !ligaJugada && !esAuto && !esRegistroBot(nombreLocal, 0)) {
            await supabaseClient.from('derrotas_versus').insert([{ id_usuario: idNube1v1, nombre: nombreLocal, liga: null }]);
        }
    } catch (err) {
        console.warn("[1v1] Aviso al registrar derrota técnica por abandono:", err);
    }

    // Desarmamos el video y el mapa para mostrar pantalla inequívoca de derrota por Fair Play / inactividad
    const container = document.getElementById('modal-video-container');
    const gameUi = document.getElementById('game-ui');
    if (gameUi) gameUi.style.display = 'none';
    const sb = document.getElementById('versus-live-scoreboard');
    if (sb) sb.style.display = 'none';
    const versusHud = document.getElementById('versus-center-hud');
    if (versusHud) versusHud.style.setProperty('display', 'none', 'important');
    const taunts = document.getElementById('taunts-container');
    if (taunts) taunts.style.display = 'none';

    if (typeof ocultarRevealRondaV2 === 'function') ocultarRevealRondaV2();
    const card = document.getElementById('modal-card');
    if (card) {
        card.classList.remove('stadium-guessr-layout', 'sg2-round-resolved', 'sg2-pressure-active', 'sg2-leyenda-active', 'sg2-versus-active', 'sg2-map-expanded', 'resultado-final', 'resultado-final-layout');
        card.classList.add('resultado-final', 'resultado-final-layout');
        card.querySelectorAll('.stamp-badge, #versus-next-round-banner, .taunt-arcade-burst, .sg2-emote-toast').forEach(el => { try { el.remove(); } catch (_) {} });
    }
    if (guessrMapInstance) {
        try { guessrMapInstance.remove(); } catch (_) {}
        guessrMapInstance = null;
    }

    const esFairPlay = motivo === 'tab_switch';
    const titulo = esFairPlay ? 'DERROTA POR ABANDONO' : 'DESCONECTADO POR INACTIVIDAD';
    const detalle = esFairPlay
        ? 'Saliste de la pestaña durante una ronda activa del 1 vs 1. Por Fair Play, el partido se dio por perdido.'
        : 'Permaneciste demasiado tiempo fuera de la partida y el duelo se dio por perdido.';
    const toastMsg = esFairPlay
        ? '🚫 Partido perdido por abandono: saliste de la pestaña durante la ronda.'
        : 'Desconectado por inactividad prolongada ❌';

    const botonFinal = ligaJugada
        ? `<button onclick="cerrarModalVideo(); abrirModalLigaAmigosPrivada();" class="sg2-btn-tac emerald" style="width:100%;max-width:340px;">VOLVER A MI LIGA</button>`
        : `<div class="sg2-end-actions" style="width:100%;max-width:360px;">
            <button onclick="cerrarModalVideo(); buscarPartidaVersus();" class="sg2-btn-tac crimson">NUEVO 1 VS 1</button>
            <button onclick="cerrarModalVideo(); abrirModalRanking('v_historico');" class="sg2-btn-tac amber">RANKING 1V1</button>
           </div>`;

    if (container) {
        container.style.height = 'auto';
        container.innerHTML = `
        <div style="text-align:center;padding:36px 22px;color:var(--text-main);display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100%;box-sizing:border-box;background: radial-gradient(circle at 50% -15%, rgba(255, 71, 87, 0.22) 0%, transparent 65%), radial-gradient(circle at 50% 105%, rgba(41, 121, 255, 0.08) 0%, transparent 55%), linear-gradient(180deg, #160c12 0%, #060a10 100%);">
            <div style="width: 96px; height: 96px; margin-bottom: 16px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: rgba(255, 71, 87, 0.14); border: 2px solid rgba(255, 71, 87, 0.45); box-shadow: 0 0 28px rgba(255, 71, 87, 0.35);">
                <i class="ph-fill ph-shield-warning" style="font-size: 3rem; color: #ff5252;"></i>
            </div>
            <h2 style="font-size:1.75rem;font-weight:900;text-transform:uppercase;margin-bottom:10px;color:#ff5252;text-shadow:0 0 18px rgba(255,71,87,0.45);letter-spacing:-0.5px;">${titulo}</h2>
            <p style="color:var(--text-muted);margin-bottom:24px;font-size:.95rem;max-width:360px;line-height:1.5;">${detalle}</p>
            ${botonFinal}
        </div>`;
    }

    if (typeof reproducirSonido === 'function') reproducirSonido('error');
    if (document.hidden) {
        window._evPendingAbandonoToast = toastMsg;
    } else {
        showToast(toastMsg, "ph-shield-warning", "danger");
    }
}

document.addEventListener("visibilitychange", () => {
    // 🔄 CASO 1: VUELTA AL NAVEGADOR (Pestaña visible de nuevo)
    if (!document.hidden) {
        if (window._evPendingAbandonoToast) {
            const msgPendiente = window._evPendingAbandonoToast;
            window._evPendingAbandonoToast = null;
            showToast(msgPendiente, "ph-shield-warning", "danger");
        }

        if (timerAbandono) {
            clearTimeout(timerAbandono);
            timerAbandono = null;
        }
        if (soloTabTimer) {
            clearTimeout(soloTabTimer);
            soloTabTimer = null;
        }

        if (soloTabHiddenAt !== null) {
            const elapsedSolo = Date.now() - soloTabHiddenAt;
            soloTabHiddenAt = null;
            if (esRondaSoloActivaSinConfirmar()) {
                if (soloTabWarnings >= 1) {
                    if (elapsedSolo >= 350 && (Date.now() - soloTabLastReturnAt > 1200 || elapsedSolo >= VERSUS_TAB_REPEAT_GRACE_MS)) {
                        console.log(`[Guessr] 🚨 Reincidencia de salida de pestaña (${elapsedSolo}ms). Aplicando Fair Play.`);
                        if (esModoDiario) anularRondaRetoDiarioFairPlay();
                        else ejecutarAnulacionFairPlaySolo();
                        return;
                    }
                } else if (elapsedSolo >= VERSUS_TAB_GRACE_MS) {
                    console.log(`[Guessr] 🚨 Tiempo real fuera de pestaña excedido (${elapsedSolo}ms). Aplicando Fair Play.`);
                    if (esModoDiario) anularRondaRetoDiarioFairPlay();
                    else ejecutarAnulacionFairPlaySolo();
                    return;
                } else if (elapsedSolo >= VERSUS_TAB_MIN_FLICKER_MS) {
                    soloTabWarnings = 1;
                    soloTabLastReturnAt = Date.now();
                    console.warn(`[Guessr] ⚠️ Aviso Fair Play 1/1 tras volver en ${elapsedSolo}ms.`);
                    if (typeof reproducirSonido === 'function') reproducirSonido('reloj');
                    const avisoSolo = esModoDiario
                        ? '⚠️ Aviso Fair Play (1/1): no salgas de la pestaña durante la ronda. Si volvés a salir perderás los puntos de esta ronda.'
                        : '⚠️ Aviso Fair Play (1/1): no salgas de la pestaña durante la ronda. Si volvés a salir se anulará la partida.';
                    showToast(avisoSolo, "ph-shield-warning", "danger");
                }
            }
        }

        if (versusTabHiddenAt !== null) {
            const elapsed = Date.now() - versusTabHiddenAt;
            const eraRondaActiva = versusTabHiddenEnRondaActiva;
            versusTabHiddenAt = null;
            versusTabHiddenEnRondaActiva = false;

            const partidaYaFinalizada = guessrRondaActual > 5 || (guessrRondaActual === 5 && resultadosRondaMostrados);
            if (esModoVersus && versusPartidaEnCurso && !partidaYaFinalizada) {
                if (eraRondaActiva) {
                    if (versusTabWarnings >= 1) {
                        // Segunda salida en el mismo partido (descartando micro-parpadeos <350ms o el mismo gesto)
                        if (elapsed >= 350 && (Date.now() - versusTabLastReturnAt > 1200 || elapsed >= VERSUS_TAB_REPEAT_GRACE_MS)) {
                            console.log(`[1v1] 🚨 Reincidencia de salida de pestaña (${elapsed}ms). Abandono Fair Play.`);
                            ejecutarAbandonoPropioVersus('tab_switch');
                            return;
                        }
                    } else if (elapsed >= VERSUS_TAB_GRACE_MS) {
                        // El SO congeló el setTimeout en segundo plano, pero pasaron >=7s reales
                        console.log(`[1v1] 🚨 Tiempo real fuera de pestaña excedido (${elapsed}ms). Abandono Fair Play.`);
                        ejecutarAbandonoPropioVersus('tab_switch');
                        return;
                    } else if (elapsed >= VERSUS_TAB_MIN_FLICKER_MS) {
                        versusTabWarnings = 1;
                        versusTabLastReturnAt = Date.now();
                        console.warn(`[1v1] ⚠️ Aviso Fair Play 1/1 tras volver en ${elapsed}ms.`);
                        if (typeof reproducirSonido === 'function') reproducirSonido('reloj');
                        showToast("⚠️ Aviso Fair Play (1/1): no salgas de la pestaña durante la ronda. Si volvés a salir se contará como abandono.", "ph-shield-warning", "danger");
                        if (esRondaVersusActivaSinConfirmar() && !versusTimerInterval && typeof renderizarScoreboardVersus === 'function') {
                            renderizarScoreboardVersus('<i class="ph-bold ph-shield-warning" style="color:#ff5252;"></i> Aviso Fair Play (1/1): no salgas de la pestaña o perderás el partido');
                        }
                    }
                } else if (!esModoBot && elapsed >= VERSUS_INACTIVITY_GRACE_MS) {
                    ejecutarAbandonoPropioVersus('inactividad');
                    return;
                }
            }
        }

        // Si estábamos en el lobby esperando rival y el WebSocket se durmió al salir a otra app
        if (esModoVersus && !esModoBot && !versusPartidaEnCurso && versusPartidaId) {
            if (typeof verificarReconexionSalaPrivada === 'function') {
                verificarReconexionSalaPrivada();
            }
        }
        return;
    }

    // ⏸️ CASO 2: PESTAÑA MINIMIZADA / CAMBIO DE PESTAÑA O APP
    if (esRondaSoloActivaSinConfirmar()) {
        if (soloTabTimer) {
            clearTimeout(soloTabTimer);
            soloTabTimer = null;
        }
        soloTabHiddenAt = Date.now();
        const esperaSoloMs = soloTabWarnings >= 1 ? VERSUS_TAB_REPEAT_GRACE_MS : VERSUS_TAB_GRACE_MS;
        console.warn(`[Guessr] ⚠️ Pestaña oculta en ronda activa individual/diaria (avisos: ${soloTabWarnings}). Fair Play en ${esperaSoloMs}ms.`);
        soloTabTimer = setTimeout(() => {
            if (document.hidden && esRondaSoloActivaSinConfirmar()) {
                console.log("[Guessr] 🚨 Gracia agotada en ronda activa. Disparando Fair Play.");
                if (esModoDiario) anularRondaRetoDiarioFairPlay();
                else ejecutarAnulacionFairPlaySolo();
            }
        }, esperaSoloMs);
        return;
    }

    const partidaYaFinalizada = guessrRondaActual > 5 || (guessrRondaActual === 5 && resultadosRondaMostrados);
    if (!esModoVersus || !versusPartidaEnCurso || partidaYaFinalizada) return;

    if (timerAbandono) {
        clearTimeout(timerAbandono);
        timerAbandono = null;
    }

    const enRondaActiva = !miGuessConfirmado && !resultadosRondaMostrados;
    if (enRondaActiva) {
        versusTabHiddenAt = Date.now();
        versusTabHiddenEnRondaActiva = true;
        const esperaMs = versusTabWarnings >= 1 ? VERSUS_TAB_REPEAT_GRACE_MS : VERSUS_TAB_GRACE_MS;
        console.warn(`[1v1] ⚠️ Pestaña oculta durante ronda activa (avisos previos: ${versusTabWarnings}). Abandono en ${esperaMs}ms.`);
        timerAbandono = setTimeout(() => {
            if (document.hidden && esModoVersus && versusPartidaEnCurso) {
                console.log("[1v1] 🚨 Gracia agotada en ronda activa. Disparando abandono Fair Play.");
                ejecutarAbandonoPropioVersus('tab_switch');
            }
        }, esperaMs);
    } else if (!esModoBot && versusChannel) {
        // Ya confirmó su pin o está en pausa entre rondas: se mantiene gracia amplia de 60s
        versusTabHiddenAt = Date.now();
        versusTabHiddenEnRondaActiva = false;
        timerAbandono = setTimeout(() => {
            if (document.hidden && esModoVersus && versusPartidaEnCurso) {
                console.log("[1v1] 🚨 Inactividad prolongada fuera de pestaña. Disparando abandono técnico.");
                ejecutarAbandonoPropioVersus('inactividad');
            }
        }, VERSUS_INACTIVITY_GRACE_MS);
    }
});
// ========================================================
// SPRINT VIRAL - PASO 1: SISTEMA DE TAUNTS REALTIME
// ========================================================
function mandarTaunt(emoji) {
    // Si no estamos en un versus real o el canal no está listo, solo lo mostramos local
    if (!esModoVersus || esModoBot || !versusChannel) {
        mostrarTauntEnPantalla(emoji, true);
        return;
    }
    
    // Emitimos el emoji a la pantalla del rival
    versusChannel.send({
        type: 'broadcast',
        event: 'rival_taunt',
        payload: { emoji: emoji }
    });
    
    // Lo pintamos en nuestra pantalla como confirmación
    mostrarTauntEnPantalla(emoji, true);
}

function mostrarTauntEnPantalla(emoji, esMio) {
    const sb = document.getElementById('versus-live-scoreboard');
    const col = esMio ? document.querySelector('.vs-sb-col.user') : document.querySelector('.vs-sb-col.rival');
    const fallbackParent = document.getElementById('modal-card');
    
    // Eliminamos burbujas viejas si el usuario spamea
    const viejas = document.querySelectorAll('.taunt-arcade-burst, .taunt-bubble');
    viejas.forEach(b => b.remove());
    
    const burbuja = document.createElement('div');
    burbuja.className = `taunt-arcade-burst ${esMio ? 'es-mio' : 'es-rival'}`;
    burbuja.innerHTML = `<span class="taunt-emoji">${emoji}</span>`;
    
    if (col && sb && sb.style.display !== 'none') {
        col.classList.remove('taunt-target-shake');
        void col.offsetWidth; // forzar reflujo de animación
        col.classList.add('taunt-target-shake');
        col.appendChild(burbuja);
    } else if (fallbackParent) {
        burbuja.classList.add('taunt-fallback');
        fallbackParent.appendChild(burbuja);
    }
    
    // Limpieza automática
    setTimeout(() => {
        if (burbuja && burbuja.parentNode) burbuja.remove();
    }, 1850);

    // 🎭 Toast broadcast lateral (1v1)
    if (fallbackParent) {
        fallbackParent.querySelectorAll('.sg2-emote-toast').forEach(t => t.remove());
        const frasesMap = { '🥶': '¡Qué frío!', '🔥': '¡On fire!', '👑': '¡Soy el rey!', '🤡': '¡Afuera!' };
        const emisor = esMio ? (obtenerNombreDisplay() || 'Vos') : (versusRivalNombre || 'Rival');
        const toastEl = document.createElement('div');
        toastEl.className = 'sg2-emote-toast' + (esMio ? ' mine' : '');
        toastEl.innerHTML = `<span class="em">${emoji}</span><div><strong>${sanitizarHTML(emisor)}</strong><span>${frasesMap[emoji] || '¡Vamos!'}</span></div>`;
        fallbackParent.appendChild(toastEl);
        setTimeout(() => { try { if (toastEl.parentNode) toastEl.remove(); } catch(e) {} }, 2200);
    }
}
// ========================================================
// SPRINT VIRAL - PASO 2: MOTOR DE FRASES CON FOLKLORE
// ========================================================
function obtenerFraseFolklore(dist) {
    if (isNaN(dist)) return "¡Se cortó la transmisión de la tribuna! 📻";
    if (dist < 1)   return "¡Ojo de águila! La clavaste en el ángulo. 🎯⚽";
    if (dist < 15)  return "¡Hay olor a gol! La tribuna corea tu nombre. 🏟️🔥";
    if (dist < 150) return "Entraste al área con pelota dominada... Buen tiro. 👟";
    if (dist < 600) return "Te cobraron posición adelantada... ¡Te perdiste en la cancha! 🗺️";
    if (dist < 2000) return "¡La mandaste a la tribuna visitante! Le erraste feo, maestro. 🥶";
    return "¡Mandaste la pelota a la estratosfera! Te saliste del mapa. 🌍🤡";
}
function dispararJuicinessRonda(distancia) {
    const card = document.getElementById('modal-card') || document.querySelector('.guessr-modal-box');
    if (!card) return;
    if (card.classList.contains('resultado-final') || card.classList.contains('resultado-final-layout')) return;

    // Remover sello anterior si existía
    document.querySelectorAll('.stamp-badge').forEach(s => { try { s.remove(); } catch(e) {} });

    // Sello badge dinámico de folklore animado
    const stamp = document.createElement('div');
    stamp.className = 'stamp-badge animate-stamp';

    if (distancia < 25) {
        stamp.classList.add('stamp-perfecto');
        stamp.innerHTML = '🎯 ¡AL ÁNGULO!';
        if (typeof reproducirSonido === 'function') reproducirSonido('acierto');
        if (typeof confetti === 'function') {
            try { confetti({ particleCount: 35, spread: 60, origin: { y: 0.6 } }); } catch (e) {}
        }
    } else if (distancia < 150) {
        stamp.classList.add('stamp-perfecto');
        stamp.innerHTML = '⚽ ¡AL TRAVESAÑO!';
        if (typeof reproducirSonido === 'function') reproducirSonido('acierto');
    } else if (distancia < 600) {
        stamp.classList.add('stamp-cerca');
        stamp.innerHTML = '💨 CERCA DEL PALO';
        if (typeof reproducirSonido === 'function') reproducirSonido('click');
    } else if (distancia < 2000) {
        stamp.classList.add('stamp-lejos');
        stamp.innerHTML = '🗺️ EN OTRA CIUDAD';
    } else {
        stamp.classList.add('stamp-lejos', 'animate-wrong');
        stamp.innerHTML = '🛰️ A LA ESTRATÓSFERA';
    }

    card.appendChild(stamp);
    const duracionStamp = (guessrRondaActual >= 5) ? 2000 : 2800;
    setTimeout(() => {
        try { if (stamp.parentNode) stamp.remove(); } catch (e) {}
    }, duracionStamp);
}

// ⏳ RELOJ CUENTA REGRESIVA ESTILO WORDLE PARA EL RETO DIARIO (REINICIO 00:00 HORA ARGENTINA)
function iniciarRelojRetoDiario() {
    function actualizar() {
        const el = document.getElementById('reto-timer-texto');
        if (!el) return;
        
        try {
            // Obtenemos la hora actual en zona horaria oficial de Argentina (UTC-3)
            const ahora = new Date();
            const partes = new Intl.DateTimeFormat('en-US', {
                timeZone: 'America/Argentina/Buenos_Aires',
                hour: 'numeric',
                minute: 'numeric',
                second: 'numeric',
                hour12: false
            }).formatToParts(ahora);

            let hora = 0, min = 0, seg = 0;
            partes.forEach(p => {
                if (p.type === 'hour') hora = parseInt(p.value, 10);
                if (p.type === 'minute') min = parseInt(p.value, 10);
                if (p.type === 'second') seg = parseInt(p.value, 10);
            });

            if (hora === 24) hora = 0;

            const totalSegundosHoy = hora * 3600 + min * 60 + seg;
            const segundosRestantes = Math.max(0, 86400 - totalSegundosHoy);

            if (segundosRestantes <= 0) {
                el.textContent = (window.innerWidth <= 1024) ? "¡NUEVO RETO!" : "¡Nuevo reto disponible!";
                return;
            }

            const horas = Math.floor(segundosRestantes / 3600);
            const minutos = Math.floor((segundosRestantes % 3600) / 60);
            const segundos = segundosRestantes % 60;
            const pad = (n) => String(n).padStart(2, '0');
            const tiempoStr = `${pad(horas)}h ${pad(minutos)}m ${pad(segundos)}s`;
            el.textContent = (window.innerWidth <= 1024) ? tiempoStr : `Próximo en: ${tiempoStr}`;
        } catch (e) {
            // Fallback horario local
            const ahora = new Date();
            const manana = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1, 0, 0, 0);
            const diffMs = manana.getTime() - ahora.getTime();
            const horas = Math.floor(diffMs / 3600000);
            const minutos = Math.floor((diffMs % 3600000) / 60000);
            const segundos = Math.floor((diffMs % 60000) / 1000);
            const pad = (n) => String(n).padStart(2, '0');
            const tiempoStr = `${pad(horas)}h ${pad(minutos)}m ${pad(segundos)}s`;
            el.textContent = (window.innerWidth <= 1024) ? tiempoStr : `Próximo en: ${tiempoStr}`;
        }
    }
    actualizar();
    setInterval(actualizar, 1000);
}
window.iniciarRelojRetoDiario = iniciarRelojRetoDiario;
// ========================================================
// SPRINT VIRAL - PASO 5: SISTEMA DE MINI LIGAS PRIVADAS
// ========================================================
async function crearOCargarLigaAmigos(esCreacion) {

    const input = document.getElementById('input-codigo-liga');
    let nombreLiga = input ? input.value.trim().toUpperCase() : "";

    // Reemplazamos espacios por guiones bajos para estandarizar el registro en la base de datos
    nombreLiga = nombreLiga.replace(/\s+/g, '_');

    if (!nombreLiga || nombreLiga.length < 3) {
        showToast("¡El nombre debe tener al menos 3 caracteres! 👥", "ph-warning-circle", "danger");
        return;
    }

    // Filtro estricto: Solo permitimos letras, números y guiones bajos (Escudo Anti-Injection)
    const regexValida = /^[A-Z0-9_]+$/;
    if (!regexValida.test(nombreLiga)) {
        showToast("Usá solo letras, números o espacios. 🚫", "ph-warning-circle", "danger");
        return;
    }

    const idUsuario = getUserId();
    const u = obtenerUsuarioLogueado();

    // 🔒 Si es invitado y todavía no tiene apodo, se lo pedimos antes de ficharlo en la liga
    let miNickLiga = getPref('ev_custom_nick', '');
    if (!miNickLiga && (!u || u.id === 'guest')) {
        const trP = s => (typeof window.evTr === 'function' ? window.evTr(s) : s);
        let nuevoNick = prompt(trP("🏆 ¡Antes de ingresar a la liga! Elegí tu apodo de jugador:"));
        if (nuevoNick === null) return;
        nuevoNick = nuevoNick.trim();
        if (!nuevoNick) nuevoNick = "Invitado_" + Math.random().toString(36).substring(2, 6).toUpperCase();
        if (nuevoNick.length > 16) nuevoNick = nuevoNick.substring(0, 16);

        let disponible = await verificarApodoDisponible(nuevoNick);
        while (!disponible) {
            showToast(`El apodo "${nuevoNick}" ya está en uso 🚫`, 'ph-warning-circle', 'danger');
            nuevoNick = prompt(trP(`⚠️ El apodo "${nuevoNick}" ya pertenece a otro jugador. Ingresá uno diferente:`));
            if (nuevoNick === null) return;
            nuevoNick = nuevoNick.trim();
            if (!nuevoNick) nuevoNick = "Invitado_" + Math.random().toString(36).substring(2, 6).toUpperCase();
            if (nuevoNick.length > 16) nuevoNick = nuevoNick.substring(0, 16);
            disponible = await verificarApodoDisponible(nuevoNick);
        }

        setPref('ev_custom_nick', nuevoNick);
        miNickLiga = nuevoNick;
        renderizarBotonLogin();
    }

    if (esCreacion) {
        // 🛡️ MODO CREACIÓN CON SEGURIDAD TOTAL: Intentamos insertar directamente en la tabla de control
        try {
            const { error } = await supabaseClient
                .from('ligas')
                .insert([
                    { nombre_liga: nombreLiga, creador_id: idUsuario }
                ]);

            if (error) {
                // Si el error es por duplicado (código SQL 23505 o texto descriptivo)
                if (error.code === '23505' || error.message.includes('already exists')) {
                    showToast("Ese nombre de liga ya está registrado. ¡Elegí otro! 🚫", "ph-warning-circle", "danger");
                } else {
                    console.error("Error de Supabase:", error);
                    showToast("No se pudo crear la liga. Intentá de nuevo.", "ph-warning-circle", "danger");
                }
                return;
            }

            // Guardamos localmente y fundamos el torneo
            localStorage.setItem('ev_codigo_liga_amigos', nombreLiga);

            // ⚡ BLINDAJE + FICHAJE DEL CREADOR CON 0 PTS (vía RPC blindado con limpieza de huérfanas)
            try {
                const u = obtenerUsuarioLogueado();
                const nombreParaFichar = getPref('ev_custom_nick', '') || (u ? u.name : 'Anónimo');
                const emailParaFichar = u ? u.email : '';
                if (typeof ficharMiembroLigaSeguro === 'function') {
                    await ficharMiembroLigaSeguro(nombreLiga, nombreParaFichar, emailParaFichar, true);
                }
            } catch (e) { 
                console.error("Error al autofichar creador:", e); 
            }

            showToast(`¡Liga creada: ${nombreLiga.replace(/_/g, ' ')}! 👥🔥`, "ph-users-three", "success");

        } catch (err) {
            console.error("Error crítico en creación de liga:", err);
            showToast("Error de conexión.", "ph-warning-circle", "danger");
            return;
        }
    } else {
        // 🛡️ MODO UNIRME CON VALIDACIÓN DE EXISTENCIA: Verificamos si la liga realmente existe antes de entrar
        try {
            const { data, error } = await supabaseClient
                .from('ligas')
                .select('nombre_liga')
                .eq('nombre_liga', nombreLiga)
                .limit(1);

            if (error) throw error;

            if (!data || data.length === 0) {
                showToast("La liga no existe. Verificá el nombre exacto con tus amigos. 🚫", "ph-warning-circle", "danger");
                return;
            }

            // Si la liga existe en la tabla oficial, lo dejamos ingresar de forma segura
            localStorage.setItem('ev_codigo_liga_amigos', nombreLiga);

            // 🎯 FICHAMOS AL NUEVO INTEGRANTE CON 0 PTS: Solo si nunca antes jugó en esta liga específica
            try {
                const u = obtenerUsuarioLogueado();
                const nombreParaFichar = getPref('ev_custom_nick', '') || (u ? u.name : 'Anónimo');
                const emailParaFichar = u ? u.email : '';
                if (typeof ficharMiembroLigaSeguro === 'function') {
                    await ficharMiembroLigaSeguro(nombreLiga, nombreParaFichar, emailParaFichar, false);
                }
            } catch (e) { 
                console.error("Error al autofichar nuevo miembro:", e); 
            }

            showToast(`¡Te uniste a la liga: ${nombreLiga.replace(/_/g, ' ')}! 👥🔥`, "ph-users-three", "success");

        } catch (err) {
            console.error("Error crítico al unirse a la liga:", err);
            showToast("Error al verificar la existencia de la liga.", "ph-warning-circle", "danger");
            return;
        }
    }

    // 🛡️ Forzamos la sincronización para que la nube se aprenda de memoria a qué liga entraste
    guardarStats();

    // Refrescamos el modal para desplegar la tabla de posiciones real
    abrirModalLigaAmigosPrivada();
}

function renderizarCuerpoLiga(lista, nombreVisualLiga, miNombreRanking, tipoVista) {
    tipoVista = tipoVista || 'puntaje';
    const body = document.getElementById('liga-amigos-modal-body');
    if (!body) return;

    const esPuntaje = tipoVista === 'puntaje';
    const esOnce = tipoVista === 'once';

    // 🎨 Configuración dinámica de ícono, resplandor y colores según la pestaña activa
    const headerConfig = esOnce ? {
        img: 'posicion.webp',
        alt: 'Pizarra Táctica',
        glowClass: 'glow-gold',
        badgeImg: 'posicion.webp',
        badgeTitle: nombreVisualLiga.replace(/_/g, ' '),
        badgeSub: 'Once Inicial',
        badgeColor: '#fbbf24'
    } : (esPuntaje ? {
        img: 'liga-icon-puntaje.webp',
        alt: 'Puntaje Máximo',
        glowClass: 'glow-green',
        badgeImg: 'liga-icon-puntaje.webp',
        badgeTitle: nombreVisualLiga.replace(/_/g, ' '),
        badgeSub: 'Puntaje Máximo',
        badgeColor: '#00ff77'
    } : {
        img: 'liga-icon-historial.webp',
        alt: 'Historial G/P',
        glowClass: 'glow-blue',
        badgeImg: 'liga-icon-historial.webp',
        badgeTitle: nombreVisualLiga.replace(/_/g, ' '),
        badgeSub: 'Historial G/P',
        badgeColor: '#2979ff'
    });

    // 📊 Cálculo en vivo de las métricas de la liga
    const miFila = (lista || []).find(f => (f.nombre || '').trim().toLowerCase() === (miNombreRanking || '').toLowerCase());
    const miPuntajeLiga = miFila ? (miFila.puntaje || 0) : 0;
    const miGPLiga = miFila ? `${miFila.triunfos || 0}G - ${miFila.derrotas || 0}P` : '0G - 0P';
    const totalMiembros = (lista || []).length;
    const conectadosAhora = (usuariosOnlineLiga || []).length;

    let labelPill1 = 'TU PUNTAJE';
    let valorPill1 = miPuntajeLiga > 0 ? miPuntajeLiga.toLocaleString('es-AR') + ' pts' : '0 pts';
    let iconPill1 = 'ph-trophy';

    if (tipoVista === 'triunfos') {
        labelPill1 = 'TUS DUELOS';
        valorPill1 = miGPLiga;
        iconPill1 = 'ph-sword';
    } else if (esOnce) {
        let miOvrLive = typeof calcularOvrEquipoOnce === 'function' ? calcularOvrEquipoOnce() : 0;
        if (miOvrLive === 0) {
            const miNivelActual = (userStats && userStats.nivelActual !== undefined) ? userStats.nivelActual : 1;
            miOvrLive = Math.min(99, (typeof NIVELES !== 'undefined' && NIVELES[miNivelActual]) ? NIVELES[miNivelActual].ovr : 60);
        }
        labelPill1 = 'TU EQUIPO';
        valorPill1 = `GRL ${miOvrLive}`;
        iconPill1 = 'ph-shield-check';
    }

    const subMenuHTML = `
    <div class="liga-tabs-row ranking-tabs-row">
        <button class="liga-tab-btn ${!esOnce ? 'active' : ''}" onclick="cambiarVistaLiga(subVistaGuessrActual || 'puntaje')">
            <img src="liga-icon-puntaje.webp" alt="StadiumGuessr" class="ranking-tab-img"> <span>StadiumGuessr</span>
        </button>
        <button class="liga-tab-btn ${esOnce ? 'active' : ''}" onclick="cambiarVistaLiga('once')">
            <img src="posicion.webp" alt="Once Inicial" class="ranking-tab-img"> <span>Once Inicial</span>
        </button>
    </div>`;

    let htmlContenido = `<div class="liga-table-card"><div class="ranking-rows-scroll">`;

    if (!lista || lista.length === 0) {
        htmlContenido += `
        <div style="text-align:center; padding:36px 20px; color:var(--text-muted); font-size:.85rem; line-height:1.5;">
            ${esOnce 
                ? 'Todavía no hay equipos registrados en esta liga.'
                : (tipoVista === 'triunfos'
                    ? 'Todavía nadie disputó duelos en esta liga. ¡Desafiá a alguien que esté online!'
                    : 'Todavía nadie registró partidas en esta liga.')}
        </div>`;
    } else {
        const medallas3DLiga = [
            '<img src="medalla-oro.webp" alt="1º" class="rank-pos-medal">',
            '<img src="medalla-plata.webp" alt="2º" class="rank-pos-medal">',
            '<img src="medalla-bronce.webp" alt="3º" class="rank-pos-medal">'
        ];
        const renderRankSlotLiga = (idx, esSticky = false, stickyNum = 0) => {
            if (esSticky) {
                return `<span class="ranking-pos-slot sticky-slot"><span class="sticky-rank-pill">#${stickyNum}</span></span>`;
            }
            if (idx < 3) {
                return `<span class="ranking-pos-slot top3-slot">${medallas3DLiga[idx]}</span>`;
            }
            return `<span class="ranking-pos-slot"><span class="ranking-pos-num">${idx + 1}</span></span>`;
        };
        lista.forEach((f, i) => {
            const med = renderRankSlotLiga(i);
            const nombreRival = (f.nombre || 'Anónimo').trim();

            const estaOnline = usuariosOnlineLiga.includes(nombreRival);
            const esPropio = nombreRival.toLowerCase() === (miNombreRanking || '').toLowerCase();

            let indicadorOnline = "";
            let botonReto = "";

            if (estaOnline) {
                indicadorOnline = `<span style="background:#00e676; width:8px; height:8px; border-radius:50%; display:inline-block; margin-left:8px; box-shadow:0 0 8px #00e676; animation: pulseGlow 2s infinite;" title="Mirando la liga ahora"></span>`;
                if (!esPropio && !esOnce) {
                    botonReto = `<img src="liga-icon-historial.webp" alt="Desafiar" onclick="desafiarAmigoDirecto('${nombreRival.replace(/'/g, "\\'")}')" style="cursor:pointer; width:28px; height:28px; object-fit:contain; margin-left:8px; transition:transform 0.15s; vertical-align:middle; filter: drop-shadow(0 0 6px rgba(0, 255, 119, 0.5));" onmouseover="this.style.transform='scale(1.3)'" onmouseout="this.style.transform='scale(1)'" title="Retar a duelo en vivo">`;
                }
            }

            let bloqueGEP = "";
            if (esOnce) {
                const part = f.partidos || { g: 0, e: 0, p: 0 };
                bloqueGEP = `<div class="once-stat-gep" title="Partidos del Once: ${part.g}G · ${part.e}E · ${part.p}P">
                                <strong style="color:#00e676;">${part.g}<span class="gep-sub">G</span></strong>
                                <span class="gep-sep">·</span>
                                <strong style="color:#fbbf24;">${part.e}<span class="gep-sub">E</span></strong>
                                <span class="gep-sep">·</span>
                                <strong style="color:#ff4757;">${part.p}<span class="gep-sub">P</span></strong>
                            </div>`;
                if (esPropio) {
                    botonReto = '';
                } else if ((f.nivelActual || 1) >= 4) {
                    botonReto = `<button type="button" class="btn-desafiar-row" onclick="desafiarOnceDesdeLigaAmigos('${nombreRival.replace(/'/g, "\\'")}')" title="Desafiar al Once de ${sanitizarHTML(nombreRival)}"><img src="liga-icon-historial.webp" alt="Duelo" class="carrera-mini-swords"> <span>DUELO</span></button>`;
                } else {
                    botonReto = `<span class="once-lock-text" title="Nivel ${f.nivelActual || 1}/4 para desbloquear Once"><i class="ph-bold ph-lock-key"></i> Nvl ${f.nivelActual || 1}/4</span>`;
                }

                htmlContenido += `
                <div class="liga-row-item liga-once-row ${esPropio ? 'es-propio' : ''}">
                    <div class="inspect-clickable-user" onclick="inspeccionarPerfilRival('${nombreRival.replace(/'/g, "\\'")}')" title="Ver carta de ${sanitizarHTML(nombreRival)}">
                        ${med} ${obtenerAvatarCirculoHTML(nombreRival)} <span class="once-user-name">${sanitizarHTML(nombreRival)}<sub class="once-user-grl-sub" title="GRL Once Inicial: ${f.ovr || 60}">${f.ovr || 60}</sub></span> ${indicadorOnline}
                    </div>
                    <div class="once-col-gep once-data-cell">${bloqueGEP}</div>
                    <div class="once-col-act once-data-cell">${botonReto}</div>
                </div>`;
            } else {
                let bloquePuntos = "";
                if (tipoVista === 'triunfos') {
                    const w = f.triunfos || 0;
                    const l = f.derrotas || 0;
                    bloquePuntos = `<div style="display:flex; align-items:center; gap:6px;">
                                        <strong style="color:#00e676; font-weight:900;">${w} <span style="font-size:.75rem; color:var(--text-muted); font-weight:700;">G</span></strong>
                                        <span style="color:var(--text-muted); font-size:0.8rem;">-</span>
                                        <strong style="color:#ff4757; font-weight:900;">${l} <span style="font-size:.75rem; color:var(--text-muted); font-weight:700;">P</span></strong>
                                    </div>`;
                } else {
                    bloquePuntos = `<span style="color:var(--accent-color); font-weight:900; font-size:1.05rem;">${(f.puntaje || 0).toLocaleString('es-AR')} <span style="font-size:.78rem; color:var(--text-muted); font-weight:700;">pts</span></span>`;
                }

                htmlContenido += `
                <div class="liga-row-item ${esPropio ? 'es-propio' : ''}">
                    <span class="inspect-clickable-user" onclick="inspeccionarPerfilRival('${nombreRival.replace(/'/g, "\\'")}')" title="Ver carta de ${sanitizarHTML(nombreRival)}">
                        ${med} ${obtenerAvatarCirculoHTML(nombreRival)} <span class="ranking-user-name">${sanitizarHTML(nombreRival)}</span> ${indicadorOnline}
                    </span>
                    <span style="display:flex; align-items:center; gap:6px; flex-shrink:0; margin-left:6px;">
                        ${bloquePuntos}
                        ${botonReto}
                    </span>
                </div>`;
            }
        });
    }

    htmlContenido += `</div>`;

    // 📌 FILA ANCLADA (STICKY) EN LIGA SI ESTÁS FUERA DEL TOP 50
    const miPuestoLigaIdx = (lista || []).findIndex(f => (f.nombre || '').trim().toLowerCase() === (miNombreRanking || '').toLowerCase());
    if (miPuestoLigaIdx >= 50 && miFila) {
        if (esOnce) {
            let miOvrLive = typeof calcularOvrEquipoOnce === 'function' ? calcularOvrEquipoOnce() : 0;
            if (miOvrLive === 0) {
                const miNivelActual = (userStats && userStats.nivelActual !== undefined) ? userStats.nivelActual : 1;
                miOvrLive = Math.min(99, (typeof NIVELES !== 'undefined' && NIVELES[miNivelActual]) ? NIVELES[miNivelActual].ovr : 60);
            }
            const partMio = miFila.partidos || { g: 0, e: 0, p: 0 };
            const bloqueGEPSticky = `<div class="once-stat-gep" title="Tus partidos del Once: ${partMio.g}G · ${partMio.e}E · ${partMio.p}P">
                                        <strong style="color:#00e676;">${partMio.g}<span class="gep-sub">G</span></strong>
                                        <span class="gep-sep">·</span>
                                        <strong style="color:#fbbf24;">${partMio.e}<span class="gep-sub">E</span></strong>
                                        <span class="gep-sep">·</span>
                                        <strong style="color:#ff4757;">${partMio.p}<span class="gep-sub">P</span></strong>
                                     </div>`;

            htmlContenido += `
            <div class="liga-row-item liga-once-row sticky-user-row es-propio">
                <div class="inspect-clickable-user" onclick="inspeccionarPerfilRival('${miNombreRanking.replace(/'/g, "\\'")}')" title="Tu posición">
                    ${renderRankSlotLiga(0, true, miPuestoLigaIdx + 1)} ${obtenerAvatarCirculoHTML(miNombreRanking)} <span class="once-user-name"><b>${sanitizarHTML(miNombreRanking)} (Vos)</b><sub class="once-user-grl-sub" title="Tu GRL Once Inicial: ${miOvrLive}">${miOvrLive}</sub></span>
                </div>
                <div class="once-col-gep once-data-cell">${bloqueGEPSticky}</div>
                <div class="once-col-act once-data-cell"></div>
            </div>`;
        } else {
            let bloquePuntosSticky = "";
            if (tipoVista === 'triunfos') {
                bloquePuntosSticky = `<div style="display:flex; align-items:center; gap:6px;">
                                        <strong style="color:#00e676; font-weight:900;">${miFila.triunfos || 0} <span style="font-size:.75rem; color:var(--text-muted); font-weight:700;">G</span></strong>
                                        <span style="color:var(--text-muted); font-size:0.8rem;">-</span>
                                        <strong style="color:#ff4757; font-weight:900;">${miFila.derrotas || 0} <span style="font-size:.75rem; color:var(--text-muted); font-weight:700;">P</span></strong>
                                      </div>`;
            } else {
                bloquePuntosSticky = `<span style="color:var(--accent-color); font-weight:900; font-size:1.05rem;">${(miFila.puntaje || 0).toLocaleString('es-AR')} <span style="font-size:.78rem; color:var(--text-muted); font-weight:700;">pts</span></span>`;
            }

            htmlContenido += `
            <div class="liga-row-item sticky-user-row es-propio">
                <span class="inspect-clickable-user" onclick="inspeccionarPerfilRival('${miNombreRanking.replace(/'/g, "\\'")}')" title="Tu posición">
                    ${renderRankSlotLiga(0, true, miPuestoLigaIdx + 1)} ${obtenerAvatarCirculoHTML(miNombreRanking)} <span class="ranking-user-name"><b>${sanitizarHTML(miNombreRanking)} (Vos)</b></span>
                </span>
                <span style="display:flex; align-items:center; gap:8px;">${bloquePuntosSticky}</span>
            </div>`;
        }
    }

    htmlContenido += `</div>`;

    const botonEditarOnceHTML = esOnce
        ? `<button onclick="cerrarModalLigaAmigosPrivada(); if (typeof abrirModalOnceInicial === 'function') abrirModalOnceInicial(false);" class="btn-invitar-liga" style="background: linear-gradient(135deg, rgba(234, 179, 8, 0.28) 0%, rgba(20, 16, 8, 0.96) 60%, rgba(10, 8, 4, 0.98) 100%) !important; border: 1.5px solid #fbbf24 !important; border-top: 2px solid #fef08a !important; color: #fef08a !important; box-shadow: 0 4px 14px rgba(234, 179, 8, 0.35) !important;">
            Editar Mi Once Inicial
           </button>`
        : '';

    body.innerHTML = `
    <div class="ranking-split-grid">
        <div class="ranking-left-panel">
            <div class="ranking-brand-box">
                <div class="trophy-stage-wrapper">
                    <div class="trophy-glow-backdrop ${headerConfig.glowClass}"></div>
                    <div class="trophy-main-img-box">
                        <img src="${headerConfig.img}" alt="${headerConfig.alt}" class="trophy-main-img">
                    </div>
                </div>
                <h2 class="liga-modal-title">Liga de Amigos</h2>
            </div>

            <div class="modal-header-right-pills ranking-pills-column">
                <div class="header-stat-pill">
                    <i class="ph-bold ${iconPill1}" style="color: ${headerConfig.badgeColor};"></i>
                    <div class="stat-pill-info">
                        <span>${labelPill1}</span>
                        <strong>${valorPill1}</strong>
                    </div>
                </div>
                <div class="header-stat-pill">
                    <i class="ph-bold ph-users-three" style="color: ${headerConfig.badgeColor};"></i>
                    <div class="stat-pill-info">
                        <span>INTEGRANTES</span>
                        <strong>${totalMiembros} Jugadores</strong>
                    </div>
                </div>
                <div class="header-stat-pill">
                    <i class="ph-bold ph-broadcast" style="color: ${headerConfig.badgeColor};"></i>
                    <div class="stat-pill-info">
                        <span>EN VIVO</span>
                        <strong>${conectadosAhora} Online</strong>
                    </div>
                </div>
            </div>

            <div class="ranking-sidebar-menu">
                ${subMenuHTML}
            </div>
        </div>

        <div class="ranking-right-panel">
            <div class="ranking-table-top-bar">
                <div class="ranking-active-badge" style="--badge-color:${headerConfig.badgeColor};">
                    <span class="badge-dot-live" style="background:${headerConfig.badgeColor}; box-shadow:0 0 10px ${headerConfig.badgeColor};"></span>
                    <img src="${headerConfig.badgeImg}" alt="Ícono" class="badge-title-png-icon">
                    <span class="badge-title-text">${headerConfig.badgeTitle}</span>
                    <span class="badge-sep">·</span>
                    <span class="badge-sub-pill" style="color:${headerConfig.badgeColor};">${headerConfig.badgeSub}</span>
                </div>

                ${!esOnce ? `
                <div class="guessr-subtab-switch">
                    <button type="button" class="guessr-subtab-btn ${esPuntaje ? 'active' : ''}" onclick="cambiarVistaLiga('puntaje')">
                        <span>Puntaje Máx.</span>
                    </button>
                    <button type="button" class="guessr-subtab-btn ${tipoVista === 'triunfos' ? 'active' : ''}" onclick="cambiarVistaLiga('triunfos')">
                        <span>Historial G/P</span>
                    </button>
                </div>
                ` : ''}

                <!-- 🔍 BUSCADOR EN VIVO DE INTEGRANTES -->
                <div class="ranking-search-box">
                    <i class="ph-bold ph-magnifying-glass"></i>
                    <input type="text" class="ranking-search-input" placeholder="Buscar en la liga..." oninput="filtrarJugadoresRanking(this.value)">
                </div>
            </div>
            ${htmlContenido}
            <div style="width: 100%; display: flex; flex-direction: column; align-items: center; gap: 8px; margin-top: 16px; margin-bottom: 6px;">
                ${botonEditarOnceHTML}
                <button onclick="compartirLinkLiga('${sanitizarHTML(nombreVisualLiga)}')" class="btn-invitar-liga">
                    Invitar a mi liga
                </button>
                <button onclick="salirLigaAmigos()" class="btn-salir-liga">
                    SALIR DE LA LIGA
                </button>
            </div>
        </div>
    </div>`;
}

// 🔄 Cambia entre "Puntaje máximo", "Historial W/L" y "Once Inicial" dentro del modal de la liga.
window.cambiarVistaLiga = async function(vista) {
    if (vista === vistaLigaActual) return;

    if (vista === 'puntaje') {
        vistaLigaActual = 'puntaje';
        subVistaGuessrActual = 'puntaje';
        renderizarCuerpoLiga(cacheTop15Ligas, nombreLigaActivaCache, miNombreRankingLiga, 'puntaje');
        return;
    }

    if (vista === 'triunfos') {
        subVistaGuessrActual = 'triunfos';
        if (cacheTriunfosLiga !== null) {
            vistaLigaActual = 'triunfos';
            renderizarCuerpoLiga(cacheTriunfosLiga, nombreLigaActivaCache, miNombreRankingLiga, 'triunfos');
            return;
        }

        const body = document.getElementById('liga-amigos-modal-body');
        if (body) body.innerHTML = `<div style="text-align:center; padding:50px 0;"><i class="ph-bold ph-circle-notch animate-spin" style="font-size:2rem; color:var(--accent-color);"></i></div>`;

        try {
            const [{ data: dataV, error: errV }, { data: dataD, error: errD }] = await Promise.all([
                supabaseClient.from('victorias_versus').select('nombre').eq('liga', nombreLigaActivaCache),
                supabaseClient.from('derrotas_versus').select('nombre').eq('liga', nombreLigaActivaCache)
            ]);

            if (errV) throw errV;
            if (errD) throw errD;

            const statsLiga = {};
            (dataV || []).forEach(row => {
                const n = (row.nombre || 'Anónimo').trim();
                if (typeof esRegistroBot === 'function' && esRegistroBot(n, 0)) return;
                if (!statsLiga[n]) statsLiga[n] = { nombre: n, triunfos: 0, derrotas: 0 };
                statsLiga[n].triunfos++;
            });

            (dataD || []).forEach(row => {
                const n = (row.nombre || 'Anónimo').trim();
                if (typeof esRegistroBot === 'function' && esRegistroBot(n, 0)) return;
                if (!statsLiga[n]) statsLiga[n] = { nombre: n, triunfos: 0, derrotas: 0 };
                statsLiga[n].derrotas++;
            });

            cacheTriunfosLiga = Object.values(statsLiga)
                .sort((a, b) => b.triunfos - a.triunfos)
                .slice(0, 50);

            await cargarAvataresParaNombres(cacheTriunfosLiga.map(f => f.nombre));
            vistaLigaActual = 'triunfos';
            renderizarCuerpoLiga(cacheTriunfosLiga, nombreLigaActivaCache, miNombreRankingLiga, 'triunfos');
        } catch (e) {
            console.error("Error al cargar el ranking de triunfos de la liga:", e);
            showToast("No se pudo cargar el ranking de triunfos. 📡", "ph-warning-circle", "danger");
            renderizarCuerpoLiga(cacheTop15Ligas, nombreLigaActivaCache, miNombreRankingLiga, 'puntaje');
        }
        return;
    }

    if (vista === 'once') {
        if (cacheOnceLiga !== null) {
            vistaLigaActual = 'once';
            renderizarCuerpoLiga(cacheOnceLiga, nombreLigaActivaCache, miNombreRankingLiga, 'once');
            return;
        }

        const body = document.getElementById('liga-amigos-modal-body');
        if (body) body.innerHTML = `<div style="text-align:center; padding:50px 0;"><i class="ph-bold ph-circle-notch animate-spin" style="font-size:2rem; color:#ffd700;"></i><p style="margin-top:12px; font-size:0.85rem; font-weight:800; color:var(--text-main);">Cargando planteles de la liga...</p></div>`;

        try {
            // 1. Integrantes de la liga
            const nombresSet = new Set();
            (cacheTop15Ligas || []).forEach(m => {
                const n = (m.nombre || '').trim();
                if (n) nombresSet.add(n);
            });
            if (miNombreRankingLiga) nombresSet.add(miNombreRankingLiga.trim());

            await cargarAvataresParaNombres(Array.from(nombresSet));

            // 2. Traer perfiles de Supabase ordenados por mayor XP / más reciente
            let perfilesNube = [];
            if (supabaseClient) {
                const { data } = await supabaseClient
                    .from('perfiles')
                    .select('id_usuario, experiencia, updated_at, datos_juego')
                    .order('experiencia', { ascending: false })
                    .order('updated_at', { ascending: false })
                    .limit(1000);
                perfilesNube = data || [];
            }

            // 3. OVR en vivo del usuario actual
            const u = obtenerUsuarioLogueado();
            const miNick = (getPref('ev_custom_nick', '') || (u ? u.name.split(' ')[0] : 'Vos')).trim();
            const miNickLower = miNick.toLowerCase();
            let miOvrLive = typeof calcularOvrEquipoOnce === 'function' ? calcularOvrEquipoOnce() : 0;
            if (miOvrLive === 0) {
                const miNivelActual = (userStats && userStats.nivelActual !== undefined) ? userStats.nivelActual : (typeof calcularNivelIdx === 'function' ? calcularNivelIdx(userStats.xpTotal || 0) : 1);
                miOvrLive = Math.min(99, (typeof NIVELES !== 'undefined' && NIVELES[miNivelActual]) ? NIVELES[miNivelActual].ovr : 60);
            }
            const miEscudo = userStats.onceEscudo || getPref('ev_avatar_logo', 'ev');
            const miNivel = (userStats && userStats.nivelActual !== undefined) ? userStats.nivelActual : 1;

            const listaOnce = [];
            const procesadosLower = new Set();

            nombresSet.forEach(nombreJugador => {
                const n = nombreJugador.trim();
                if (!n) return;
                const nLower = n.toLowerCase();
                if (procesadosLower.has(nLower)) return;
                procesadosLower.add(nLower);

                const esMio = nLower === miNickLower || nLower === (miNombreRankingLiga || '').toLowerCase();
                if (esMio) {
                    const dG = (userStats && userStats.duelosGanados) || 0;
                    const dJ = (userStats && userStats.duelosJugados) || 0;
                    const dE = (userStats && userStats.duelosEmpatados) || 0;
                    const dP = (userStats && userStats.duelosPerdidos !== undefined) ? userStats.duelosPerdidos : Math.max(0, dJ - dG - dE);
                    
                    let lG = 0, lE = 0, lP = 0;
                    try {
                        const idU = (typeof getUserId === 'function') ? getUserId() : 'default';
                        const lgRaw = localStorage.getItem('ev_liga_guardada_' + idU);
                        if (lgRaw) {
                            const lgObj = JSON.parse(lgRaw);
                            const uRow = (lgObj.tabla || []).find(t => t.esUsuario);
                            if (uRow) {
                                lG = uRow.pg || 0;
                                lE = uRow.pe || 0;
                                lP = uRow.pp || 0;
                            }
                        }
                    } catch (err) {}

                    listaOnce.push({
                        nombre: miNombreRankingLiga || miNick,
                        ovr: miOvrLive,
                        escudo: miEscudo,
                        nivelActual: miNivel,
                        esUsuario: true,
                        partidos: {
                            g: dG + lG,
                            e: dE + lE,
                            p: dP + lP
                        }
                    });
                    return;
                }

                // Buscar perfil rival en la nube
                const p = perfilesNube.find(item => {
                    const nick = item.datos_juego?.preferencias?.custom_nick;
                    return nick && nick.trim().toLowerCase() === nLower;
                });

                if (p) {
                    const dj = p.datos_juego || {};
                    const pref = dj.preferencias || {};
                    const exp = p.experiencia || dj.xpTotal || 0;
                    const nivelDt = typeof calcularNivelIdx === 'function' ? calcularNivelIdx(exp) : 1;
                    
                    let ovr = 60;
                    const onceR = dj.onceInicial;
                    const mejoras = dj.mejorasJugadores || {};
                    let idsTitulares = [];
                    if (onceR && typeof onceR === 'object') {
                        idsTitulares = Object.keys(onceR).filter(k => k !== 'DT' && onceR[k]).map(k => onceR[k]);
                    }
                    if (idsTitulares.length >= 11) {
                        let sumaOvr = 0;
                        idsTitulares.forEach(id => {
                            const aLimpio = String(id).replace(/\.png$/i, '.webp');
                            const extra = mejoras[aLimpio] || 0;
                            const item = (typeof AVATARES_LISTA !== 'undefined') ? AVATARES_LISTA.find(a => a.id === aLimpio) : null;
                            const nivelReq = item ? item.nivel : 0;
                            const baseOvr = (typeof NIVELES !== 'undefined' && NIVELES[nivelReq]) ? NIVELES[nivelReq].ovr : 50;
                            sumaOvr += Math.min(99, baseOvr + extra);
                        });
                        ovr = Math.round(sumaOvr / idsTitulares.length);
                        if (dj.onceCapitan) ovr += 2;
                        if (onceR['DT']) ovr += 1;
                        ovr = Math.min(99, ovr);
                    } else {
                        ovr = Math.min(99, (typeof NIVELES !== 'undefined' && NIVELES[nivelDt]) ? NIVELES[nivelDt].ovr : 60);
                    }

                    const rivDG = dj.duelosGanados || 0;
                    const rivDJ = dj.duelosJugados || 0;
                    const rivDE = dj.duelosEmpatados || 0;
                    const rivDP = dj.duelosPerdidos !== undefined ? dj.duelosPerdidos : Math.max(0, rivDJ - rivDG - rivDE);
                    const rivG = dj.oncePartidos?.g ?? rivDG;
                    const rivE = dj.oncePartidos?.e ?? rivDE;
                    const rivP = dj.oncePartidos?.p ?? rivDP;

                    listaOnce.push({
                        nombre: n,
                        ovr: ovr,
                        escudo: dj.onceEscudo || pref.avatar_logo || 'ev',
                        nivelActual: nivelDt,
                        esUsuario: false,
                        partidos: {
                            g: rivG,
                            e: rivE,
                            p: rivP
                        }
                    });
                } else {
                    listaOnce.push({
                        nombre: n,
                        ovr: 60,
                        escudo: 'ev',
                        nivelActual: 1,
                        esUsuario: false,
                        partidos: { g: 0, e: 0, p: 0 }
                    });
                }
            });

            cacheOnceLiga = listaOnce.sort((a, b) => b.ovr - a.ovr);
            vistaLigaActual = 'once';
            renderizarCuerpoLiga(cacheOnceLiga, nombreLigaActivaCache, miNombreRankingLiga, 'once');
        } catch (e) {
            console.error("Error al cargar Once Inicial de la liga:", e);
            showToast("No se pudo cargar la vista de Once Inicial. 📡", "ph-warning-circle", "danger");
            renderizarCuerpoLiga(cacheTop15Ligas, nombreLigaActivaCache, miNombreRankingLiga, 'puntaje');
        }
        return;
    }
};

window.desafiarOnceDesdeLigaAmigos = function(nombreRival) {
    if (typeof desafiarDesdeRankingCarrera === 'function') {
        desafiarDesdeRankingCarrera(nombreRival);
    } else if (typeof inspeccionarPerfilRival === 'function') {
        inspeccionarPerfilRival(nombreRival);
    }
};

window.desafiarAmigoDirecto = function(nombreRival) {
    if (esModoVersus) {
        showToast("Ya estás en una partida en curso. Terminala antes de retar a otro. ⚠️", "ph-warning-circle", "danger");
        return;
    }

    const misEstadiosAleatorios = obtener5EstadiosVersus();
    if (!misEstadiosAleatorios || misEstadiosAleatorios.length < 5) {
        showToast("Esperá un segundo que termine de cargar el catálogo... ⚽", "ph-circle-notch", "warning");
        return;
    }

    cerrarModalLigaAmigosPrivada();
    mostrarPasoDificultad('reto_amigo', nombreRival);
};

window.ejecutarDesafioAmigoDirecto = function(nombreRival, diff) {
    guessrDificultad = diff;
    const misEstadiosAleatorios = obtener5EstadiosVersus();
    const u = obtenerUsuarioLogueado();
    const miNombreRanking = getPref('ev_custom_nick', '') || (u ? u.name : 'Anónimo');

    const idSala = Math.random().toString(36).substring(2, 8).toUpperCase();
    versusPartidaId = 'PRIV_' + idSala;
    versusEstadios = misEstadiosAleatorios.map(e => bscarPropiedad(e, 'Estadio'));
    versusEstadiosMeta = construirEstadiosMetaCompacta(misEstadiosAleatorios);
    versusBufferVotosRival = {};
    versusLigaOrigen = nombreLigaActivaCache;

    versusRol = 'jugador_1';
    esModoVersus = true;
    esModoBot = false;
    esModoDiario = false;
    esModoDesafioAsincronico = false;
    desafioEsRival = false;
    versusPartidaEnCurso = false;

    const cuentaHostId = (typeof obtenerIdNube === 'function') ? obtenerIdNube() : '';
    const localHostId = (typeof getUserId === 'function') ? getUserId() : '';
    guardarEstadoSalaPrivada(versusPartidaId, {
        tipo: 'sala_privada_vivo',
        estado: 'esperando',
        creado_en: Date.now(),
        host_peer_id: obtenerIdRedVersus(),
        host_cuenta_id: cuentaHostId,
        host_local_id: localHostId,
        host_nombre: miNombreRanking,
        dificultad: diff,
        estadios: versusEstadios,
        estadios_meta: versusEstadiosMeta
    });

    const emitirReto = () => {
        if (!ligaAmigosChannel) return;
        try {
            ligaAmigosChannel.send({
                type: 'broadcast',
                event: 'reto_directo',
                payload: { de: miNombreRanking, para: nombreRival, salaId: versusPartidaId, dificultad: diff }
            });
        } catch (_) {}
        // Limpiar el canal temporal de presencia si el modal de la liga está cerrado
        setTimeout(() => {
            const modalLiga = document.getElementById('liga-amigos-modal');
            const ligaCerrada = !modalLiga || modalLiga.style.display === 'none';
            if (ligaCerrada && ligaAmigosChannel && supabaseClient) {
                try { supabaseClient.removeChannel(ligaAmigosChannel); } catch (_) {}
                ligaAmigosChannel = null;
            }
        }, 650);
    };

    if (ligaAmigosChannel && (!ligaAmigosChannel.state || ligaAmigosChannel.state === 'joined')) {
        emitirReto();
    } else {
        conectarPresenciaLiga(nombreLigaActivaCache, miNombreRanking, emitirReto);
    }

    abrirLobbyEspera();
    showToast(`Desafío enviado a ${nombreRival} (${diff === 'facil' ? 'Promesa' : diff === 'dificil' ? 'Leyenda' : 'Crack'})... ⏳`, 'ph-hourglass', 'info');
    conectarRealtimeVersus();

    if (timeoutRetoDirecto) clearTimeout(timeoutRetoDirecto);
    timeoutRetoDirecto = setTimeout(() => {
        if (!versusPartidaEnCurso) {
            cancelarBusquedaVersus();
            showToast(`${nombreRival} no respondió al desafío a tiempo. ⏱️`, "ph-warning-circle", "danger");
        }
        timeoutRetoDirecto = null;
    }, 30000);
};

function cerrarModalLigaAmigosPrivada() {
    const modal = document.getElementById('liga-amigos-modal');
    if (modal) modal.style.display = 'none';
    
    if (ligaAmigosChannel) {
        supabaseClient.removeChannel(ligaAmigosChannel);
        ligaAmigosChannel = null;
    }
    usuariosOnlineLiga = [];
    verificarSobreBienvenidaPostPartida();
}

// ==========================================
// MOTOR DE PRESENCIA Y DESAFÍOS EN VIVO DE LA LIGA
// ==========================================

// 🚪 Abre el modal de "Mi Liga": si todavía no estás en ninguna, muestra el form de crear/unirte;
// si ya pertenecés a una, trae la tabla de posiciones y conecta la presencia en vivo.
async function abrirModalLigaAmigosPrivada() {
    const modal = document.getElementById('liga-amigos-modal');
    if (modal) modal.style.display = 'flex';

    const u = obtenerUsuarioLogueado();
    const body = document.getElementById('liga-amigos-modal-body');

    // Acceso total: los invitados usan su ID y apodo local

    const nombreLiga = localStorage.getItem('ev_codigo_liga_amigos');
    const modalContentLiga = modal ? modal.querySelector('.modal-content') : null;

    // CASO 1: Todavía no pertenezco a ninguna liga -> mostramos el formulario de crear/unirse compacto
    if (!nombreLiga) {
        if (modalContentLiga) modalContentLiga.classList.add('liga-amigos-compact');
        if (body) {
            body.innerHTML = `
            <div style="max-width:440px; margin:8px auto; text-align:center;">
                <div class="trophy-stage-wrapper" style="margin-bottom:10px;">
                    <div class="trophy-glow-backdrop glow-green"></div>
                    <div class="trophy-main-img-box">
                        <img src="liga-trofeo-header.webp" alt="Liga de Amigos" class="trophy-main-img">
                    </div>
                </div>
                <h2 class="liga-modal-title" style="margin-bottom:6px;">Liga Privada de Amigos</h2>
                <p style="font-size:.85rem; color:var(--text-muted); margin-bottom:20px; line-height:1.4;">Creá un torneo con tus amigos o ingresá con el nombre exacto de la liga.</p>
                
                <input id="input-codigo-liga" maxlength="20" placeholder="Ej: Los Pibes del Fútbol"
                       style="width:100%; padding:14px; border-radius:14px; border:2px solid var(--border-strong); background:var(--bg-color); color:var(--text-main); font-size:1rem; font-weight:800; text-align:center; text-transform:uppercase; margin-bottom:14px; outline:none; box-sizing:border-box;">
                <div style="display:flex; gap:10px;">
                    <button onclick="crearOCargarLigaAmigos(true)" class="btn-3d primary" style="flex:1; padding:14px; font-size:0.92rem;">Crear liga</button>
                    <button onclick="crearOCargarLigaAmigos(false)" class="btn-3d secondary" style="flex:1; padding:14px; font-size:0.92rem;">Unirme</button>
                </div>
            </div>`;
        }
        // Por las dudas, si veníamos de una liga anterior, apagamos cualquier canal viejo
        if (ligaAmigosChannel) { supabaseClient.removeChannel(ligaAmigosChannel); ligaAmigosChannel = null; }
        usuariosOnlineLiga = [];
        return;
    }

    // CASO 2: Ya pertenezco a una liga -> traemos el ranking y conectamos la presencia en vivo
    if (modalContentLiga) modalContentLiga.classList.remove('liga-amigos-compact');
    nombreLigaActivaCache = nombreLiga;
    vistaLigaActual = 'puntaje';   // Siempre arrancamos en la pestaña de puntaje al reabrir el modal
    cacheTriunfosLiga = null;      // Invalidamos el cache de triunfos: se vuelve a pedir si el usuario abre esa pestaña
    cacheOnceLiga = null;          // Invalidamos el cache de Once Inicial
    miNombreRankingLiga = obtenerNombreDisplay().trim();

    if (body) {
        body.innerHTML = `<div style="text-align:center; padding:50px 0;"><i class="ph-bold ph-circle-notch animate-spin" style="font-size:2rem; color:var(--accent-color);"></i></div>`;
    }

    try {
        const { data, error } = await supabaseClient
            .from('ranking')
            .select('nombre, puntaje')
            .eq('juego', 'duelo_' + nombreLiga)
            .order('puntaje', { ascending: false })
            .limit(500);

        if (error) throw error;

        // 🧹 Agrupamos sin distinción de mayúsculas/minúsculas y conservamos el puntaje récord
        const mejorPorIntegrante = {};
        (data || []).forEach(row => {
            const n = (row.nombre || '').trim();
            if (!n || n.toLowerCase() === 'anónimo' || n.toLowerCase() === 'anonimo') return;
            const p = row.puntaje || 0;
            if (typeof esRegistroBot === 'function' && esRegistroBot(n, p)) return;
            const clave = n.toLowerCase();
            if (!mejorPorIntegrante[clave] || p > mejorPorIntegrante[clave].puntaje) {
                mejorPorIntegrante[clave] = { nombre: n, puntaje: p };
            }
        });

        cacheTop15Ligas = Object.values(mejorPorIntegrante)
            .sort((a, b) => b.puntaje - a.puntaje)
            .slice(0, 50);

        await cargarAvataresParaNombres(cacheTop15Ligas.map(f => f.nombre));
        renderizarCuerpoLiga(cacheTop15Ligas, nombreLiga, miNombreRankingLiga, 'puntaje');
    } catch (e) {
        console.error("Error al cargar la tabla de la liga:", e);
        showToast("No se pudo cargar la tabla de tu liga. 📡", "ph-warning-circle", "danger");
        if (body) body.innerHTML = `<p style="text-align:center; color:var(--text-muted); padding:30px 0;">No se pudo cargar la liga. Cerrá y volvé a intentar.</p>`;
        return;
    }

    conectarPresenciaLiga(nombreLiga, miNombreRankingLiga);
}

// 📡 Crea y suscribe el canal de presencia + desafíos de la liga activa.
// Mientras este canal esté vivo: (a) sabemos quién está mirando la liga ahora mismo,
// y (b) podemos recibir/emitir desafíos directos ('reto_directo').
function conectarPresenciaLiga(nombreLiga, miNombre, onSubscribed = null) {
    // Si ya había un canal abierto de una sesión anterior del modal, lo tiramos primero
    if (ligaAmigosChannel) {
        supabaseClient.removeChannel(ligaAmigosChannel);
        ligaAmigosChannel = null;
    }

    const canalLiga = supabaseClient.channel(`liga_${nombreLiga}`, {
        config: { presence: { key: miNombre } }
    });
    ligaAmigosChannel = canalLiga;

    canalLiga
        .on('presence', { event: 'sync' }, () => {
            if (canalLiga !== ligaAmigosChannel) return;
            const estado = canalLiga.presenceState();
            usuariosOnlineLiga = Object.keys(estado);
            // Repintamos con el cache de la pestaña que esté activa ahora mismo (sin volver a pegarle a la base de datos)
            const listaActual = vistaLigaActual === 'once'
                ? (cacheOnceLiga || [])
                : (vistaLigaActual === 'triunfos' ? (cacheTriunfosLiga || []) : cacheTop15Ligas);
            renderizarCuerpoLiga(listaActual, nombreLigaActivaCache, miNombreRankingLiga, vistaLigaActual);
        })
        .on('broadcast', { event: 'reto_directo' }, (response) => {
            const data = response.payload || response;
            if (!data || String(data.para || '').trim().toLowerCase() !== String(miNombre || '').trim().toLowerCase()) return;

            if (esModoVersus) return; // Ya estoy jugando otra partida, no puedo aceptar ahora

            if (data.dificultad) guessrDificultad = data.dificultad;
            mostrarNotificacionDesafio(data.de, data.salaId);
        })
        // 🔥 INYECTAR ESTO ACÁ:
        .on('broadcast', { event: 'fuerza_refresh' }, () => {
            // Si alguien se cambió el nombre o se fue para siempre, volvemos a pedir los datos a la DB
            abrirModalLigaAmigosPrivada(); 
        })
        .subscribe((status) => {
            if (status === 'SUBSCRIBED') {
                canalLiga.track({ online_at: new Date().toISOString() });
                if (typeof onSubscribed === 'function') {
                    try { onSubscribed(); } catch (_) {}
                }
            }
        });
}

// 🔔 Muestra el cartel flotante de "Fulano te desafió" con botones de Aceptar / Rechazar
function mostrarNotificacionDesafio(deNombre, salaId) {
    const existente = document.getElementById('reto-directo-popup');
    if (existente) existente.remove();

    const popup = document.createElement('div');
    popup.id = 'reto-directo-popup';
    popup.style.cssText = `
        position: fixed; top: 24px; left: 0; right: 0; margin: 0 auto; width: max-content; max-width: 92%;
        background: var(--glass-bg); border: 2px solid var(--accent-color); padding: 18px 22px; border-radius: 16px;
        z-index: 100000; display:flex; flex-direction:column; align-items:center; gap:12px; text-align:center;
        box-shadow: var(--shadow-strong); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
        animation: fadeSlideUp 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) both;
    `;
    popup.innerHTML = `
        <div style="font-weight:900; font-size:1rem;"><i class="ph-duotone ph-sword" style="color:var(--accent-color);"></i> ¡${sanitizarHTML(deNombre)} te desafió a un duelo!</div>
        <div style="display:flex; gap:10px; width:100%;">
            <button onclick="responderDesafio(true,'${salaId}')" class="btn-3d primary" style="flex:1; padding:12px;">Aceptar</button>
            <button onclick="responderDesafio(false,'${salaId}')" class="btn-3d secondary" style="flex:1; padding:12px;">Rechazar</button>
        </div>
    `;
    document.body.appendChild(popup);

    // Si no responde en 20s, hacemos desaparecer el cartel (el desafiante igual tiene su propio timeout de 30s)
    setTimeout(() => {
        const p = document.getElementById('reto-directo-popup');
        if (p) p.remove();
    }, 20000);
}

window.responderDesafio = function(aceptar, salaId) {
    const popup = document.getElementById('reto-directo-popup');
    if (popup) popup.remove();
    if (!aceptar) return;

    versusLigaOrigen = nombreLigaActivaCache; // 🏆 Este duelo nació en la liga -> cuenta para el ranking de triunfos
    cerrarModalLigaAmigosPrivada(); // Cierra la tabla de la liga y apaga su canal de presencia
    unirseSalaPrivada(salaId);      // Entra a la sala 1v1 que ya armó el rival (mismo motor que el link compartido)
};

// 🚪 Salir de la liga actual: vuelve a mostrar el formulario de crear/unirse
async function salirLigaAmigos() {
    const trP = s => (typeof window.evTr === 'function' ? window.evTr(s) : s);
    if (!confirm(trP("¿Seguro que querés salir de tu liga privada? Vas a dejar de ver esta tabla de posiciones y tu puntaje desaparecerá para todos."))) return;
    
    const nombreLiga = localStorage.getItem('ev_codigo_liga_amigos');
    const u = obtenerUsuarioLogueado();
    const miNombre = getPref('ev_custom_nick', '') || (u ? u.name : 'Anónimo');

    if (typeof supabaseClient !== 'undefined' && supabaseClient && nombreLiga) {
        // 1. ESPERAMOS (await) a la función RPC segura para borrar todo
        await supabaseClient.rpc('abandonar_liga_seguro', {
            p_liga: nombreLiga,
            p_nombre: miNombre
        });
        
        // 2. AHORA SÍ, recién cuando la BD nos confirmó el borrado, le avisamos a los demás
        if (typeof ligaAmigosChannel !== 'undefined' && ligaAmigosChannel) {
            ligaAmigosChannel.send({ type: 'broadcast', event: 'fuerza_refresh', payload: {} });
            ligaAmigosChannel.untrack(); // Dejamos de emitir estado "Online"
            ligaAmigosChannel.unsubscribe(); // Matamos la conexión
            ligaAmigosChannel = null;
        }
    }

    // 3. Limpieza local de tu celular/PC
    localStorage.removeItem('ev_codigo_liga_amigos');
    guardarStats();
    
    cerrarModalLigaAmigosPrivada();
    
    // Refrescamos nuestra propia vista (que ahora mostrará el form para unirse a otra liga)
    abrirModalLigaAmigosPrivada();
}


// =============================================================================
// ⏳ MOTOR DE DESAFÍOS ASINCRÓNICOS 24 HORAS (JUGÁ CUANDO PUEDAS POR LINK)
// =============================================================================

// =============================================================================
// ⏳ DESAFÍO 24HS ASINCRÓNICO — IDENTIDAD UNIFICADA, BANDEJA Y NOTIFICACIONES
// =============================================================================
function obtenerMisIdsDesafio() {
    const ids = new Set();
    try {
        if (typeof obtenerIdNube === 'function') {
            const idNube = obtenerIdNube();
            if (idNube && idNube !== 'guest') ids.add(String(idNube));
        }
    } catch (_) {}
    try {
        if (typeof getUserId === 'function') {
            const idLoc = getUserId();
            if (idLoc && idLoc !== 'guest') ids.add(String(idLoc));
        }
    } catch (_) {}
    try {
        const anonId = localStorage.getItem('ev_cloud_anon_id');
        if (anonId && anonId !== 'guest') ids.add(String(anonId));
    } catch (_) {}
    try {
        if (typeof obtenerUsuarioLogueado === 'function') {
            const u = obtenerUsuarioLogueado();
            if (u) {
                if (u.sub && u.sub !== 'guest') ids.add(String(u.sub));
                if (u.id && u.id !== 'guest') ids.add(String(u.id));
                if (u.email) ids.add(String(u.email));
            }
        }
    } catch (_) {}
    return Array.from(ids).filter(Boolean);
}

function esCreadorDesafio(desafio) {
    if (!desafio) return false;
    const misIds = obtenerMisIdsDesafio();
    if (desafio.creador_id && misIds.includes(String(desafio.creador_id))) return true;
    if (desafio.creador_local_id && misIds.includes(String(desafio.creador_local_id))) return true;
    try {
        if (desafio.id && localStorage.getItem('ev_mi_desafio_' + desafio.id)) return true;
    } catch (_) {}
    return false;
}

function obtenerRivalesDesafio(desafio) {
    if (!desafio) return [];
    const crudos = [];
    if (Array.isArray(desafio.rivales)) crudos.push(...desafio.rivales);
    if (desafio.rival && typeof desafio.rival === 'object') crudos.push(desafio.rival);
    const seen = new Map();
    crudos.forEach(r => {
        if (!r || typeof r !== 'object') return;
        const k = `${String(r.id || r.local_id || r.nombre || 'rival').toLowerCase()}|${r.jugado_en || r.puntos || 0}`;
        seen.set(k, r);
    });
    return Array.from(seen.values());
}

function esRivalMioDesafio(rival) {
    if (!rival) return false;
    const misIds = obtenerMisIdsDesafio();
    if (rival.id && misIds.includes(String(rival.id))) return true;
    if (rival.local_id && misIds.includes(String(rival.local_id))) return true;
    return false;
}

function claveResultadoRivalDesafio(desafioId, rival) {
    const idR = (rival && (rival.id || rival.local_id || rival.nombre)) || 'rival';
    const tsR = (rival && (rival.jugado_en || rival.puntos)) || 0;
    return `${desafioId}__${String(idR)}__${String(tsR)}`;
}

function obtenerVistosDesafios() {
    const set = new Set();
    try {
        const loc = JSON.parse(localStorage.getItem('ev_desafios_resultados_vistos') || '[]');
        if (Array.isArray(loc)) loc.forEach(x => { if (x) set.add(String(x)); });
    } catch (_) {}
    try {
        if (typeof userStats !== 'undefined' && Array.isArray(userStats.desafiosVistos)) {
            userStats.desafiosVistos.forEach(x => { if (x) set.add(String(x)); });
        }
    } catch (_) {}
    return set;
}

function marcarResultadoDesafioVisto(desafioId, rival) {
    if (!desafioId || !rival) return;
    const clave = claveResultadoRivalDesafio(desafioId, rival);
    const set = obtenerVistosDesafios();
    if (set.has(clave)) return;
    set.add(clave);
    const arr = Array.from(set).slice(-60);
    try { localStorage.setItem('ev_desafios_resultados_vistos', JSON.stringify(arr)); } catch (_) {}
    try {
        if (typeof userStats !== 'undefined') {
            userStats.desafiosVistos = arr;
            if (typeof guardarStats === 'function') guardarStats();
        }
    } catch (_) {}
}

function registrarIdDesafioLocal(desafioId) {
    if (!desafioId) return;
    const idLimpio = String(desafioId).trim();
    if (!idLimpio) return;
    try {
        const arr = JSON.parse(localStorage.getItem('ev_mis_desafios_ids') || '[]');
        const next = Array.from(new Set([idLimpio, ...(Array.isArray(arr) ? arr : [])])).slice(0, 20);
        localStorage.setItem('ev_mis_desafios_ids', JSON.stringify(next));
    } catch (_) {}
    try {
        if (typeof userStats !== 'undefined') {
            const prev = Array.isArray(userStats.desafiosCreados) ? userStats.desafiosCreados : [];
            userStats.desafiosCreados = Array.from(new Set([idLimpio, ...prev])).slice(0, 20);
            if (typeof guardarStats === 'function') guardarStats();
        }
    } catch (_) {}
}

function acreditarVictoriaDesafioCreador(desafio, rival) {
    if (!desafio || !rival || !esCreadorDesafio(desafio)) return false;
    const cPts = Number(desafio.creador_puntos || 0);
    const rPts = Number(rival.puntos || 0);
    if (cPts <= rPts) return false;

    const clave = claveResultadoRivalDesafio(desafio.id, rival);
    const regSet = new Set();
    try {
        const loc = JSON.parse(localStorage.getItem('ev_desafios_ganados_reg') || '[]');
        if (Array.isArray(loc)) loc.forEach(x => { if (x) regSet.add(String(x)); });
    } catch (_) {}
    try {
        if (typeof userStats !== 'undefined' && Array.isArray(userStats.desafiosGanadosRegistrados)) {
            userStats.desafiosGanadosRegistrados.forEach(x => { if (x) regSet.add(String(x)); });
        }
    } catch (_) {}
    if (regSet.has(clave)) return false;

    regSet.add(clave);
    const arr = Array.from(regSet).slice(-60);
    try { localStorage.setItem('ev_desafios_ganados_reg', JSON.stringify(arr)); } catch (_) {}
    try {
        if (typeof userStats !== 'undefined') {
            userStats.desafiosGanadosRegistrados = arr;
            userStats.partidasGanadas = (userStats.partidasGanadas || 0) + 1;
            if (typeof guardarStats === 'function') guardarStats();
        }
    } catch (_) {}
    return true;
}

function recolectarIdsDesafiosConocidos() {
    const ids = new Set();
    try {
        const arr = JSON.parse(localStorage.getItem('ev_mis_desafios_ids') || '[]');
        if (Array.isArray(arr)) arr.forEach(id => { if (id) ids.add(String(id).trim()); });
    } catch (_) {}
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('ev_mi_desafio_')) {
                const id = k.replace('ev_mi_desafio_', '').trim();
                if (id) ids.add(id);
            }
        }
    } catch (_) {}
    try {
        if (typeof userStats !== 'undefined' && Array.isArray(userStats.desafiosCreados)) {
            userStats.desafiosCreados.forEach(id => { if (id) ids.add(String(id).trim()); });
        }
    } catch (_) {}
    return Array.from(ids).filter(Boolean).slice(0, 20);
}

function actualizarBadgeMisDesafiosHub(lista = null) {
    const btn = document.getElementById('sg2-btn-mis-desafios');
    const lbl = document.getElementById('sg2-btn-mis-desafios-lbl');
    if (!btn || !lbl) return;

    const desafios = Array.isArray(lista) ? lista : (window._evMisDesafiosCache || []);
    if (!desafios.length) {
        btn.style.display = 'none';
        btn.classList.remove('has-unread');
        return;
    }

    const vistos = obtenerVistosDesafios();
    let nuevos = 0;
    desafios.forEach(d => {
        if (!esCreadorDesafio(d)) return;
        obtenerRivalesDesafio(d).forEach(r => {
            if (!vistos.has(claveResultadoRivalDesafio(d.id, r))) nuevos++;
        });
    });

    btn.style.display = 'inline-flex';
    if (nuevos > 0) {
        btn.classList.add('has-unread');
        lbl.innerHTML = `<span class="sg2-unread-dot"></span> ${nuevos === 1 ? '1 resultado nuevo' : nuevos + ' resultados nuevos'} →`;
    } else {
        btn.classList.remove('has-unread');
        lbl.textContent = `Mis 24hs (${desafios.length}) →`;
    }
}

async function cargarMisDesafios24h() {
    if (!supabaseClient) return window._evMisDesafiosCache || [];

    const misIds = obtenerMisIdsDesafio();
    const idsLocales = recolectarIdsDesafiosConocidos();
    const mapa = new Map();

    const tareas = [];
    if (misIds.length > 0) {
        tareas.push((async () => {
            try {
                const { data, error } = await supabaseClient
                    .from('perfiles')
                    .select('id_usuario, datos_juego, updated_at')
                    .like('id_usuario', 'desafio_%')
                    .in('datos_juego->>creador_id', misIds)
                    .order('updated_at', { ascending: false })
                    .limit(15);
                if (!error && Array.isArray(data)) {
                    data.forEach(row => {
                        if (row && row.datos_juego && row.datos_juego.id) {
                            mapa.set(row.datos_juego.id, { ...row.datos_juego, _updated_at: row.updated_at });
                        }
                    });
                }
            } catch (_) {}
        })());
    }

    if (idsLocales.length > 0) {
        tareas.push((async () => {
            try {
                const { data, error } = await supabaseClient
                    .from('perfiles')
                    .select('id_usuario, datos_juego, updated_at')
                    .in('id_usuario', idsLocales.map(id => 'desafio_' + id))
                    .limit(20);
                if (!error && Array.isArray(data)) {
                    data.forEach(row => {
                        if (row && row.datos_juego && row.datos_juego.id) {
                            mapa.set(row.datos_juego.id, { ...row.datos_juego, _updated_at: row.updated_at });
                        }
                    });
                }
            } catch (_) {}
        })());
    }

    await Promise.all(tareas);

    const limiteMs = Date.now() - 14 * 24 * 60 * 60 * 1000;
    const vistos = obtenerVistosDesafios();
    const lista = Array.from(mapa.values())
        .filter(d => {
            if (!d || !d.id) return false;
            const soyParte = esCreadorDesafio(d) || obtenerRivalesDesafio(d).some(esRivalMioDesafio);
            if (!soyParte) return false;
            const fechaRef = new Date(d._updated_at || d.creado_en || 0).getTime();
            const tieneNoVisto = esCreadorDesafio(d) && obtenerRivalesDesafio(d).some(r => !vistos.has(claveResultadoRivalDesafio(d.id, r)));
            return tieneNoVisto || !fechaRef || fechaRef >= limiteMs;
        })
        .sort((a, b) => {
            const ta = new Date(a._updated_at || a.creado_en || 0).getTime();
            const tb = new Date(b._updated_at || b.creado_en || 0).getTime();
            return tb - ta;
        })
        .slice(0, 15);

    window._evMisDesafiosCache = lista;
    actualizarBadgeMisDesafiosHub(lista);
    return lista;
}

function pantallaOcupadaParaPopupDesafio() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('desafio') || params.get('sala') || params.get('liga') || params.get('perfil')) return true;
    if (window._evUrlParamProcesado) return true;
    const idsBloqueantes = [
        'video-modal', 'reward-overlay', 'levelup-overlay',
        'desafio-welcome-modal', 'desafio-h2h-inspect-modal',
        'desafio-creator-status-modal', 'desafio-inbox-modal',
        'profile-modal', 'carrera-modal'
    ];
    return idsBloqueantes.some(id => {
        const el = document.getElementById(id);
        if (!el) return false;
        const st = getComputedStyle(el);
        return st.display !== 'none' && st.visibility !== 'hidden' && parseFloat(st.opacity || '1') > 0;
    });
}

async function verificarResultadosDesafios24h(opts = {}) {
    const { autoMostrar = false } = opts || {};
    if (!supabaseClient) return [];

    try {
        const lista = await cargarMisDesafios24h();
        const vistos = obtenerVistosDesafios();
        const pendientes = [];

        lista.forEach(d => {
            if (!esCreadorDesafio(d)) return;
            const rivales = obtenerRivalesDesafio(d);
            rivales.forEach((r, rIdx) => {
                const clave = claveResultadoRivalDesafio(d.id, r);
                if (!vistos.has(clave)) {
                    pendientes.push({ desafio: d, rival: r, rivalIdx: rIdx, clave });
                }
            });
        });

        if (pendientes.length > 0 && autoMostrar && !window._evDesafioAutoNotifMostrada) {
            const primero = pendientes[0];
            if (!pantallaOcupadaParaPopupDesafio()) {
                window._evDesafioAutoNotifMostrada = true;
                mostrarPantallaComparativaH2HModal(primero.desafio, primero.rivalIdx, {
                    desdeNotificacion: true,
                    totalNuevos: pendientes.length
                });
            } else if (!window._evDesafioToastPendienteMostrado) {
                window._evDesafioToastPendienteMostrado = true;
                const nomR = primero.rival.nombre || 'Tu rival';
                showToast(`¡${nomR} jugó tu Desafío 24hs! Revisalo en StadiumGuessr → Mis 24hs.`, 'ph-trophy', 'success');
            }
        }
        return pendientes;
    } catch (e) {
        console.warn('Error verificando resultados Desafío 24hs:', e);
        return [];
    }
}

window.revanchaDesafio24h = function(diff = 'medio') {
    const h2h = document.getElementById('desafio-h2h-inspect-modal');
    if (h2h) h2h.remove();
    const inbox = document.getElementById('desafio-inbox-modal');
    if (inbox) inbox.remove();
    iniciarDesafioAsincronico(diff || 'medio');
};

window.cerrarModalH2HDesafio = function() {
    const modal = document.getElementById('desafio-h2h-inspect-modal');
    if (modal) modal.remove();
    const rivalClave = window._evDesafioH2HClave;
    if (rivalClave) {
        const set = obtenerVistosDesafios();
        if (!set.has(rivalClave)) {
            set.add(rivalClave);
            const arr = Array.from(set).slice(-60);
            try { localStorage.setItem('ev_desafios_resultados_vistos', JSON.stringify(arr)); } catch (_) {}
            try {
                if (typeof userStats !== 'undefined') {
                    userStats.desafiosVistos = arr;
                    if (typeof guardarStats === 'function') guardarStats();
                }
            } catch (_) {}
        }
    }
    actualizarBadgeMisDesafiosHub();
};

window.abrirResultadoDesafioDesdeInbox = function(desafioId, rivalIdx = 0) {
    const lista = window._evMisDesafiosCache || [];
    const d = lista.find(x => x && x.id === desafioId);
    if (!d) return;
    const inbox = document.getElementById('desafio-inbox-modal');
    if (inbox) inbox.remove();
    mostrarPantallaComparativaH2HModal(d, rivalIdx, { volverAInbox: true });
};

async function abrirModalMisDesafios24h() {
    const prev = document.getElementById('desafio-inbox-modal');
    if (prev) prev.remove();

    const popup = document.createElement('div');
    popup.id = 'desafio-inbox-modal';
    popup.className = 'desafio-welcome-overlay';
    popup.innerHTML = `
        <div class="desafio-welcome-card sg2-inbox-card">
            <div class="sg2-inbox-head">
                <div>
                    <div class="desafio-welcome-badge" style="margin-bottom:4px;">SALAS PRIVADAS · 24 HORAS</div>
                    <h3 class="desafio-welcome-title" style="margin:0; text-align:left; font-size:1.2rem;">Mis Desafíos 24hs</h3>
                </div>
                <button type="button" class="sg2-inbox-close" onclick="document.getElementById('desafio-inbox-modal').remove()" aria-label="Cerrar">
                    <i class="ph-bold ph-x"></i>
                </button>
            </div>
            <div id="sg2-inbox-list" class="sg2-inbox-list">
                <div class="sg2-inbox-empty"><i class="ph-bold ph-circle-notch animate-spin"></i> Actualizando resultados...</div>
            </div>
            <div class="sg2-inbox-foot">
                <button type="button" class="sg2-btn-tac violet" style="flex:1;" onclick="revanchaDesafio24h(window.sg2HubDiffVs || 'medio')">
                    Crear nuevo Desafío 24hs
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(popup);

    const lista = await cargarMisDesafios24h();
    const listEl = document.getElementById('sg2-inbox-list');
    if (!listEl) return;

    if (!lista || lista.length === 0) {
        listEl.innerHTML = `
            <div class="sg2-inbox-empty">
                Todavía no tenés desafíos 24hs recientes.<br>
                Creá uno, jugá tus 5 canchas y mandale el link a tus amigos.
            </div>`;
        return;
    }

    const ahora = Date.now();
    const vistos = obtenerVistosDesafios();
    const diffLabel = (d) => d === 'facil' ? 'Promesa' : (d === 'dificil' ? 'Leyenda' : 'Crack');

    listEl.innerHTML = lista.map(d => {
        const soyCreador = esCreadorDesafio(d);
        const rivales = obtenerRivalesDesafio(d);
        const expMs = new Date(d.expira_en || 0).getTime();
        const expirado = expMs > 0 && ahora > expMs;
        const hsRest = Math.max(1, Math.round((expMs - ahora) / (1000 * 60 * 60)));
        const cPts = Number(d.creador_puntos || 0);
        const cNom = sanitizarHTML(d.creador_nombre || 'Creador');

        if (rivales.length > 0) {
            const filasRivales = rivales.map((r, rIdx) => {
                const rPts = Number(r.puntos || 0);
                const rNom = sanitizarHTML(r.nombre || 'Rival');
                const miPts = soyCreador ? cPts : rPts;
                const suPts = soyCreador ? rPts : cPts;
                const rivalVisible = soyCreador ? rNom : cNom;
                const esNuevo = soyCreador && !vistos.has(claveResultadoRivalDesafio(d.id, r));
                let estCls = 'draw';
                let estTxt = 'EMPATE';
                if (miPts > suPts) { estCls = 'win'; estTxt = 'GANASTE'; }
                else if (miPts < suPts) { estCls = 'loss'; estTxt = 'PERDISTE'; }

                return `
                    <div class="sg2-inbox-item ${esNuevo ? 'is-unread' : ''}" onclick="abrirResultadoDesafioDesdeInbox('${d.id}', ${rIdx})">
                        <div class="sg2-inbox-item-top">
                            <span class="sg2-inbox-status ${estCls}">${estTxt}</span>
                            ${esNuevo ? '<span class="sg2-inbox-new-tag">NUEVO</span>' : ''}
                            <span class="sg2-inbox-meta">${diffLabel(d.dificultad)} · #${d.id}</span>
                        </div>
                        <div class="sg2-inbox-scoreline">
                            <strong>Vos ${miPts.toLocaleString('es-AR')}</strong>
                            <span class="sg2-inbox-vs">vs</span>
                            <span>${rivalVisible} ${suPts.toLocaleString('es-AR')}</span>
                        </div>
                        <div class="sg2-inbox-cta-hint">Ver cara a cara cancha por cancha →</div>
                    </div>
                `;
            }).join('');
            return filasRivales;
        }

        const estadoCls = expirado ? 'expired' : 'pending';
        const estadoTxt = expirado ? 'EXPIRADO' : `ESPERANDO RIVAL · ${hsRest}HS`;
        return `
            <div class="sg2-inbox-item is-pending">
                <div class="sg2-inbox-item-top">
                    <span class="sg2-inbox-status ${estadoCls}">${estadoTxt}</span>
                    <span class="sg2-inbox-meta">${diffLabel(d.dificultad)} · #${d.id}</span>
                </div>
                <div class="sg2-inbox-scoreline">
                    <strong>Tu marca: ${cPts.toLocaleString('es-AR')} pts</strong>
                </div>
                ${!expirado ? `
                <div class="sg2-inbox-pending-actions">
                    <button type="button" class="sg2-inbox-mini-btn primary" onclick="compartirDesafio('${d.id}', ${cPts})">Compartir link</button>
                    <button type="button" class="sg2-inbox-mini-btn" onclick="copiarLinkDesafio('${d.id}')">Copiar enlace</button>
                </div>` : '<div class="sg2-inbox-meta" style="margin-top:4px;">Ningún rival jugó dentro de las 24 horas.</div>'}
            </div>
        `;
    }).join('');
}

function iniciarDesafioAsincronico(diff = 'medio') {
    cerrarLobbyEspera();
    cerrarModalGuessr();

    const misEstadios = obtener5EstadiosVersus();
    if (!misEstadios || misEstadios.length < 5) {
        showToast("Cargando el catálogo de estadios... ⚽", "ph-circle-notch", "warning");
        return;
    }

    esModoVersus = false;
    esModoDiario = false;
    esModoDesafioAsincronico = true;
    desafioEsRival = false;
    desafioRondasDetalle = [];
    guessrDificultad = diff;

    const idDesafio = Math.random().toString(36).substring(2, 8).toUpperCase();
    const miNombre = asegurarNickJugadorRegistrable();
    const hairDesaf = getPref('ev_avatar_hair', '1.webp');
    const avatarDesafioSeguro = (!hairDesaf || hairDesaf === 'short') ? '1.webp' : hairDesaf;

    desafioAsincronicoActivo = {
        id: idDesafio,
        creador_id: (typeof obtenerIdNube === 'function') ? obtenerIdNube() : getUserId(),
        creador_local_id: (typeof getUserId === 'function') ? getUserId() : '',
        creador_nombre: miNombre,
        creador_avatar: avatarDesafioSeguro,
        dificultad: diff,
        estadios: misEstadios.map(e => bscarPropiedad(e, 'Estadio')),
        creado_en: new Date().toISOString(),
        expira_en: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        creador_puntos: 0,
        creador_rondas: [],
        rival: null,
        rivales: []
    };

    _sg2Sesion.reset();
    guessrEstadiosPartida = [...misEstadios];
    guessrRondaActual = 1;
    guessrPuntosTotales = 0;
    guessrHistorialRondas = [];

    showToast("🎯 ¡Desafío 24hs iniciado! Jugá tus 5 canchas para generar el link.", "ph-flag-banner", "info");
    lanzarRondaGuessr();
}

async function manejarFinPartidaDesafioAsincronico(container, histHTML) {
    esModoDesafioAsincronico = false;
    const miNombre = asegurarNickJugadorRegistrable();
    const hairFin = getPref('ev_avatar_hair', '1.webp');
    const miAvatar = (!hairFin || hairFin === 'short') ? '1.webp' : hairFin;

    let multXP = 1.0;
    if (guessrDificultad === 'facil') multXP = 0.8;
    else if (guessrDificultad === 'dificil') multXP = 1.5;
    const xpGanada = Math.round(guessrPuntosTotales * multXP);
    userStats.partidasJugadas = (userStats.partidasJugadas || 0) + 1;
    agregarXP(xpGanada);

    // 1. CASO CREADOR: Acaba de jugar sus 5 canchas
    if (!desafioEsRival) {
        desafioAsincronicoActivo.creador_id = (typeof obtenerIdNube === 'function') ? obtenerIdNube() : getUserId();
        desafioAsincronicoActivo.creador_local_id = (typeof getUserId === 'function') ? getUserId() : '';
        desafioAsincronicoActivo.creador_nombre = miNombre;
        desafioAsincronicoActivo.creador_avatar = miAvatar;
        desafioAsincronicoActivo.creador_puntos = guessrPuntosTotales;
        desafioAsincronicoActivo.creador_rondas = [...desafioRondasDetalle];

        if (supabaseClient) {
            try {
                await supabaseClient.from('perfiles').upsert({
                    id_usuario: 'desafio_' + desafioAsincronicoActivo.id,
                    experiencia: 0,
                    datos_juego: desafioAsincronicoActivo,
                    updated_at: new Date().toISOString()
                });
            } catch(e) {
                console.error("Error guardando desafío en Supabase:", e);
            }
        }
        try { localStorage.setItem('ev_mi_desafio_' + desafioAsincronicoActivo.id, JSON.stringify(desafioAsincronicoActivo)); } catch (_) {}
        registrarIdDesafioLocal(desafioAsincronicoActivo.id);

        container.innerHTML = `
        <div class="desafio-endgame-container">
            <div class="desafio-endgame-badge"><img src="ranking-icon-1v1.webp" alt="Duelo" style="width:18px; height:18px; object-fit:contain; vertical-align:middle; margin-right:4px; filter:drop-shadow(0 0 6px rgba(168, 85, 247, 0.5));"> DESAFÍO 24 HORAS CREADO</div>
            <h2 class="desafio-endgame-title">¡PUNTAJE REGISTRADO!</h2>
            <div class="desafio-score-box">
                <span class="desafio-score-label">Tu marca a superar:</span>
                <strong class="desafio-score-val">${guessrPuntosTotales.toLocaleString('es-AR')} <small>PTS</small></strong>
            </div>

            <div class="desafio-timer-pill">
                <img src="icono-desafio-24h.webp" alt="24hs" style="width:16px; height:16px; object-fit:contain; vertical-align:middle; margin-right:4px; filter:drop-shadow(0 0 6px rgba(168,85,247,0.6));"> Válido por 24 horas · Mismas 5 canchas
            </div>

            <p class="desafio-desc-text">
                Compartile este link a tu rival. Apenas juegue sus 5 canchas te avisamos al volver a la web y también podés seguir el resultado desde <strong>Mis 24hs</strong>.
            </p>

            <div class="desafio-actions-box">
                <button type="button" onclick="compartirDesafio('${desafioAsincronicoActivo.id}', ${guessrPuntosTotales})" class="btn-3d btn-desafio-share">
                    Compartir Desafío
                </button>
                <button type="button" id="btn-copy-desafio" onclick="copiarLinkDesafio('${desafioAsincronicoActivo.id}')" class="btn-3d secondary btn-desafio-copy">
                    Copiar enlace del reto
                </button>
            </div>

            <div style="width:100%; margin-top:8px;">
                ${histHTML}
            </div>

            <button type="button" class="btn-3d secondary" onclick="cerrarModalVideo()" style="width:100%; padding:10px; font-size:.84rem; margin-top:6px;">
                <i class="ph-bold ph-house"></i> Volver al Inicio
            </button>
        </div>`;

        setTimeout(() => lanzarConfetti(document.getElementById('modal-card')), 250);
        return;
    }

    // 2. CASO RIVAL: Acaba de terminar de jugar contra el creador
    const rivalData = {
        id: (typeof obtenerIdNube === 'function') ? obtenerIdNube() : getUserId(),
        local_id: (typeof getUserId === 'function') ? getUserId() : '',
        nombre: miNombre,
        avatar: miAvatar,
        puntos: guessrPuntosTotales,
        rondas: [...desafioRondasDetalle],
        jugado_en: new Date().toISOString()
    };

    // Re-leer la fila más reciente antes de guardar para no pisar a otro amigo si compartieron el link en un grupo
    if (supabaseClient) {
        try {
            const { data: latestRows } = await supabaseClient
                .from('perfiles')
                .select('datos_juego')
                .eq('id_usuario', 'desafio_' + desafioAsincronicoActivo.id)
                .limit(1);
            const latest = (latestRows && latestRows[0] && latestRows[0].datos_juego) ? latestRows[0].datos_juego : null;
            if (latest) {
                const previos = obtenerRivalesDesafio(latest);
                desafioAsincronicoActivo = {
                    ...latest,
                    ...desafioAsincronicoActivo,
                    rivales: previos
                };
            }
        } catch (_) {}
    }

    const rivalesMerged = obtenerRivalesDesafio(desafioAsincronicoActivo).filter(r => {
        return !(r && rivalData.id && (String(r.id) === String(rivalData.id) || (rivalData.local_id && String(r.local_id) === String(rivalData.local_id))));
    });
    rivalesMerged.push(rivalData);
    desafioAsincronicoActivo.rival = rivalData;
    desafioAsincronicoActivo.rivales = rivalesMerged;

    if (supabaseClient) {
        try {
            await supabaseClient.from('perfiles').upsert({
                id_usuario: 'desafio_' + desafioAsincronicoActivo.id,
                experiencia: 0,
                datos_juego: desafioAsincronicoActivo,
                updated_at: new Date().toISOString()
            });
        } catch(e) {
            console.error("Error asentando resultado rival en Supabase:", e);
        }
    }

    registrarIdDesafioLocal(desafioAsincronicoActivo.id);
    marcarResultadoDesafioVisto(desafioAsincronicoActivo.id, rivalData);

    const creadorPts = (desafioAsincronicoActivo.creador_puntos !== undefined)
        ? desafioAsincronicoActivo.creador_puntos
        : (desafioAsincronicoActivo.creadorPuntos || 0);
    const rivalPts = guessrPuntosTotales;
    const diff = Math.abs(rivalPts - creadorPts);
    const creadorNombre = desafioAsincronicoActivo.creador_nombre || desafioAsincronicoActivo.creadorNombre || 'Rival';

    let bannerTitulo = '';
    let bannerSub = '';
    let colorVeredicto = '#ffea00';
    let ganoRival = false;

    if (rivalPts > creadorPts) {
        ganoRival = true;
        colorVeredicto = '#00e676';
        bannerTitulo = `<span>¡LE GANASTE EL DESAFÍO!</span> 👑🔥`;
        bannerSub = `Superaste a ${creadorNombre} por +${diff.toLocaleString('es-AR')} pts`;
        userStats.partidasGanadas = (userStats.partidasGanadas || 0) + 1;
        guardarStats();
    } else if (rivalPts < creadorPts) {
        colorVeredicto = '#ff4757';
        bannerTitulo = `<span>¡GANÓ ${creadorNombre.toUpperCase()}!</span> ⚽`;
        bannerSub = `Te faltaron ${diff.toLocaleString('es-AR')} pts para alcanzarlo`;
    } else {
        colorVeredicto = '#2979ff';
        bannerTitulo = `<span>¡EMPATE DE CRACKS!</span> 🤝`;
        bannerSub = `Ambos lograron exactamente ${rivalPts.toLocaleString('es-AR')} puntos`;
    }

    let tablaH2H = `<div class="desafio-h2h-table">
        <div class="desafio-h2h-header-row">
            <span>Ronda / Cancha</span>
            <span>Vos</span>
            <span>${sanitizarHTML(creadorNombre)}</span>
        </div>`;

    const rondasCreador = desafioAsincronicoActivo.creador_rondas || desafioAsincronicoActivo.creadorRondas || [];
    const listaRondasRival = (desafioRondasDetalle && desafioRondasDetalle.length > 0)
        ? desafioRondasDetalle
        : (desafioAsincronicoActivo.rival_rondas || desafioAsincronicoActivo.rivalRondas || []);
    for (let r = 1; r <= 5; r++) {
        const itemRival = listaRondasRival.find(x => x.ronda === r) || listaRondasRival[r - 1] || {};
        const itemCreador = rondasCreador.find(x => x.ronda === r) || rondasCreador[r - 1] || {};

        const ptsR = itemRival.puntos || 0;
        const ptsC = itemCreador.puntos || 0;

        const dRVal = itemRival.distancia !== undefined ? itemRival.distancia : (itemRival.distanciaM !== undefined ? itemRival.distanciaM / 1000 : null);
        const dCVal = itemCreador.distancia !== undefined ? itemCreador.distancia : (itemCreador.distanciaM !== undefined ? itemCreador.distanciaM / 1000 : null);

        const distRStr = (dRVal === null || isNaN(dRVal)) ? '?' : (dRVal < 1 ? `${Math.round(dRVal * 1000)}m` : `${dRVal.toFixed(1)}km`);
        const distCStr = (dCVal === null || isNaN(dCVal)) ? '?' : (dCVal < 1 ? `${Math.round(dCVal * 1000)}m` : `${dCVal.toFixed(1)}km`);

        const esGanadorRival = ptsR > ptsC;
        const esGanadorCreador = ptsC > ptsR;

        const nombreEst = itemRival.estadio || itemRival.estadioNombre || itemCreador.estadio || itemCreador.estadioNombre || 'Estadio';
        const nombreClub = itemRival.club || itemCreador.club || '';

        tablaH2H += `
        <div class="desafio-h2h-row">
            <div class="desafio-h2h-cell-stadium">
                <strong>R${r}: ${sanitizarHTML(nombreEst)}</strong>
                <small>${sanitizarHTML(nombreClub)}</small>
            </div>
            <div class="desafio-h2h-cell-player ${esGanadorRival ? 'cell-winner' : ''}">
                <b class="h2h-pts">${ptsR.toLocaleString('es-AR')}</b>
                <span class="h2h-dist">${distRStr}</span>
            </div>
            <div class="desafio-h2h-cell-player ${esGanadorCreador ? 'cell-winner' : ''}">
                <b class="h2h-pts">${ptsC.toLocaleString('es-AR')}</b>
                <span class="h2h-dist">${distCStr}</span>
            </div>
        </div>`;
    }
    tablaH2H += `</div>`;

    container.innerHTML = `
    <div class="desafio-endgame-container">
        <div class="desafio-endgame-badge"><img src="ranking-icon-1v1.webp" alt="Duelo" style="width:18px; height:18px; object-fit:contain; vertical-align:middle; margin-right:4px; filter:drop-shadow(0 0 6px rgba(168, 85, 247, 0.5));"> CARA A CARA FINAL · 24 HORAS</div>
        <h2 class="desafio-endgame-title" style="color:${colorVeredicto};">${bannerTitulo}</h2>
        <p class="desafio-endgame-sub">${sanitizarHTML(bannerSub)}</p>

        <div class="vs-card-banner" style="display:flex; align-items:center; gap:16px; background:var(--surface-color); border:2px solid var(--border-strong); padding:10px 18px; border-radius:14px; width:100%; box-sizing:border-box; justify-content:center; margin:8px 0 12px 0;">
            <div style="text-align:center;"><div style="font-size:.72rem; color:var(--text-muted); font-weight:800; letter-spacing:1px;">VOS</div><strong class="vs-user-score" style="font-size:1.55rem; font-weight:900; color:#00e676;">${rivalPts.toLocaleString('es-AR')}</strong></div>
            <div class="vs-text-divider" style="font-size:1.1rem; font-weight:900; color:var(--text-muted);">VS</div>
            <div style="text-align:center;"><div style="font-size:.72rem; color:var(--text-muted); font-weight:800; letter-spacing:1px;">${sanitizarHTML(creadorNombre.toUpperCase())}</div><strong class="vs-rival-score" style="font-size:1.55rem; font-weight:900; color:#2979ff;">${creadorPts.toLocaleString('es-AR')}</strong></div>
        </div>

        ${tablaH2H}

        <div class="desafio-actions-box" style="margin-top:10px;">
            <button type="button" onclick="compartirResultadoDesafio('${desafioAsincronicoActivo.id}')" class="btn-3d btn-desafio-share">
                Compartir Resultado
            </button>
            <div style="display:flex; gap:8px; width:100%;">
                <button type="button" class="btn-3d primary" onclick="cerrarModalVideo(); iniciarDesafioAsincronico('${desafioAsincronicoActivo.dificultad || 'medio'}');" style="flex:1; padding:11px; font-size:.85rem;">
                    Crear mi Desafío
                </button>
                <button type="button" class="btn-3d secondary" onclick="cerrarModalVideo()" style="flex:1; padding:11px; font-size:.85rem;">
                    Inicio
                </button>
            </div>
        </div>
    </div>`;

    if (ganoRival) {
        setTimeout(() => lanzarConfetti(document.getElementById('modal-card')), 250);
    }
}

window.compartirDesafio = function(desafioId, puntos) {
    const urlLimpia = window.location.origin + window.location.pathname;
    const link = `${urlLimpia}?desafio=${desafioId}`;
    const ptsTexto = (puntos || 0).toLocaleString('es-AR');

    const esEn = typeof window.evIsEn === 'function' && window.evIsEn();
    const esPt = typeof window.evIsPt === 'function' && window.evIsPt();
    const msg = esEn
        ? `⚽ I challenge you on StadiumGuessr! 🌍\nI scored ${ptsTexto} points across 5 stadiums. Think you can beat me on the exact same stadiums?\n\n⏳ You have 24 hours to play via this link:\n${link}`
        : esPt
        ? `⚽ Te desafio no StadiumGuessr! 🌍\nFiz ${ptsTexto} pontos em 5 estádios. Será que você me supera nos mesmos estádios?\n\n⏳ Você tem 24 horas para jogar neste link:\n${link}`
        : `⚽ ¡Te desafío en StadiumGuessr! 🌍\n` +
          `Hice ${ptsTexto} puntos en 5 estadios. ¿Te animás a superarme en las mismas canchas?\n\n` +
          `⏳ Tenés 24 horas para jugar en este link:\n${link}`;

    if (navigator.share) {
        const shareTitle = esEn ? 'StadiumGuessr Challenge ⚽' : esPt ? 'Desafio StadiumGuessr ⚽' : 'Desafío StadiumGuessr ⚽';
        navigator.share({ title: shareTitle, text: msg, url: link }).catch(() => {});
        return;
    }

    if (navigator.clipboard) {
        navigator.clipboard.writeText(msg).then(() => {
            showToast("¡Enlace y desafío copiados! Pegalo para compartirlo 📋", "ph-check", "success");
        }).catch(() => {
            copiarLinkDesafio(desafioId);
        });
    } else {
        copiarLinkDesafio(desafioId);
    }
};
window.compartirDesafioWhatsApp = window.compartirDesafio;

window.copiarLinkDesafio = function(desafioId) {
    const urlLimpia = window.location.origin + window.location.pathname;
    const link = `${urlLimpia}?desafio=${desafioId}`;
    navigator.clipboard.writeText(link).then(() => {
        showToast("¡Enlace copiado al portapapeles! 📋", "ph-check", "success");
        const btn = document.getElementById('btn-copy-desafio');
        if (btn) btn.innerHTML = `<i class="ph-bold ph-check"></i> ¡Copiado!`;
    }).catch(() => {
        showToast("Error al copiar enlace.", "ph-warning-circle", "danger");
    });
};

window.compartirResultadoDesafio = function(desafioId) {
    if (!desafioAsincronicoActivo) return;
    const urlLimpia = window.location.origin + window.location.pathname;
    const d = desafioAsincronicoActivo;
    const linkResultado = `${urlLimpia}?desafio=${d.id || desafioId}`;
    const creadorNombre = d.creador_nombre || 'Rival';
    const creadorPts = (d.creador_puntos || 0).toLocaleString('es-AR');
    const rivalObj = d.rival || obtenerRivalesDesafio(d).slice(-1)[0] || {};
    const rivalNombre = rivalObj.nombre || 'Rival';
    const rivalPts = (rivalObj.puntos || 0).toLocaleString('es-AR');

    const esEn = typeof window.evIsEn === 'function' && window.evIsEn();
    const esPt = typeof window.evIsPt === 'function' && window.evIsPt();
    let veredicto = '';
    if ((rivalObj.puntos || 0) > (d.creador_puntos || 0)) {
        veredicto = esEn ? `👑 ${rivalNombre} won! (${rivalPts} vs ${creadorPts} pts) 🔥`
            : esPt ? `👑 ${rivalNombre} venceu! (${rivalPts} vs ${creadorPts} pts) 🔥`
            : `👑 ¡Ganó ${rivalNombre}! (${rivalPts} vs ${creadorPts} pts) 🔥`;
    } else if ((rivalObj.puntos || 0) < (d.creador_puntos || 0)) {
        veredicto = esEn ? `👑 ${creadorNombre} won! (${creadorPts} vs ${rivalPts} pts) ⚽`
            : esPt ? `👑 ${creadorNombre} venceu! (${creadorPts} vs ${rivalPts} pts) ⚽`
            : `👑 ¡Ganó ${creadorNombre}! (${creadorPts} vs ${rivalPts} pts) ⚽`;
    } else {
        veredicto = esEn ? `🤝 Epic draw! (${rivalPts} pts each)`
            : esPt ? `🤝 Empate de craques! (${rivalPts} pts cada)`
            : `🤝 ¡Empate de cracks! (${rivalPts} pts cada uno)`;
    }

    const msg = esEn
        ? `🏆 24h StadiumGuessr Challenge Complete! ⚽\n\n${veredicto}\n\nSee the full stadium-by-stadium breakdown here:\n${linkResultado}`
        : esPt
        ? `🏆 Desafio 24h no StadiumGuessr encerrado! ⚽\n\n${veredicto}\n\nVeja o comparativo completo estádio por estádio aqui:\n${linkResultado}`
        : `🏆 ¡Terminó el Desafío 24hs en StadiumGuessr! ⚽\n\n` +
          `${veredicto}\n\n` +
          `Mirá el cara a cara completo cancha por cancha acá:\n${linkResultado}`;

    if (navigator.share) {
        const shareTitle = esEn ? 'StadiumGuessr Challenge Result 🏆' : esPt ? 'Resultado do Desafio StadiumGuessr 🏆' : 'Resultado del Desafío StadiumGuessr 🏆';
        navigator.share({ title: shareTitle, text: msg, url: linkResultado }).catch(() => {});
        return;
    }

    if (navigator.clipboard) {
        navigator.clipboard.writeText(msg).then(() => {
            showToast("¡Resultado y enlace copiados! Pegalo para compartirlo 📋", "ph-check", "success");
        }).catch(() => {
            showToast("Error al copiar resultado.", "ph-warning-circle", "danger");
        });
    }
};
window.compartirResultadoDesafioWhatsApp = window.compartirResultadoDesafio;

async function cargarYPresentarDesafioAsincronico(codigoDesafio) {
    if (!codigoDesafio) return;

    showToast("Cargando Desafío 24 Horas... ⚽", "ph-circle-notch", "info");

    let intentos = 0;
    while (!supabaseClient && intentos < 30) {
        await new Promise(r => setTimeout(r, 150));
        intentos++;
    }

    if (!supabaseClient) {
        showToast("Error de conexión al cargar el desafío.", "ph-warning-circle", "danger");
        return;
    }

    try {
        const { data: filasDesafio, error } = await supabaseClient
            .from('perfiles')
            .select('datos_juego')
            .eq('id_usuario', 'desafio_' + codigoDesafio)
            .limit(1);

        const data = (filasDesafio && filasDesafio.length > 0) ? filasDesafio[0] : null;

        if (error || !data || !data.datos_juego) {
            // Compatibilidad retroactiva: si un QR antiguo de Carta FUT abrió ?desafio=<apodo>, mostrar su perfil
            if (typeof inspeccionarPerfilRival === 'function') {
                try {
                    const nickBuscado = String(codigoDesafio || '').trim();
                    const { data: perfMatch } = await supabaseClient
                        .from('perfiles')
                        .select('id_usuario')
                        .filter('datos_juego->preferencias->>custom_nick', 'ilike', nickBuscado)
                        .limit(1);
                    if (perfMatch && perfMatch.length > 0) {
                        window.history.replaceState({}, document.title, window.location.pathname);
                        inspeccionarPerfilRival(nickBuscado);
                        return;
                    }
                } catch (_) {}
            }
            showToast("El desafío no existe o ya no está disponible ❌", "ph-warning-circle", "danger");
            window.history.replaceState({}, document.title, window.location.pathname);
            return;
        }

        const desafio = data.datos_juego;
        const ahora = new Date().getTime();
        const expira = new Date(desafio.expira_en).getTime();
        const rivales = obtenerRivalesDesafio(desafio);
        const soyCreador = esCreadorDesafio(desafio);
        const miRivalIdx = rivales.findIndex(esRivalMioDesafio);

        desafioAsincronicoActivo = desafio;

        // 1. Si ya hay rivales y soy el creador o ya jugué este desafío → mostrar siempre el cara a cara (incluso si pasaron las 24hs!)
        if (rivales.length > 0 && (soyCreador || miRivalIdx >= 0)) {
            window.history.replaceState({}, document.title, window.location.pathname);
            mostrarPantallaComparativaH2HModal(desafio, miRivalIdx >= 0 ? miRivalIdx : rivales.length - 1);
            return;
        }

        // 2. Si el desafío ya expiró: si hay resultado público permitir verlo; si nadie jugó, avisar sin alert() nativo
        if (ahora > expira) {
            window.history.replaceState({}, document.title, window.location.pathname);
            if (rivales.length > 0) {
                mostrarPantallaComparativaH2HModal(desafio, rivales.length - 1);
                return;
            }
            showToast(`⏰ El Desafío 24hs de ${desafio.creador_nombre || 'tu amigo'} ya expiró. ¡Creá uno nuevo para retarlo!`, "ph-hourglass-low", "warning");
            return;
        }

        // 3. Si el creador abre su propio link y todavía nadie jugó:
        if (soyCreador) {
            window.history.replaceState({}, document.title, window.location.pathname);
            const horasRestantes = Math.max(1, Math.round((expira - ahora) / (1000 * 60 * 60)));
            const prevPop = document.getElementById('desafio-creator-status-modal');
            if (prevPop) prevPop.remove();
            const popup = document.createElement('div');
            popup.id = 'desafio-creator-status-modal';
            popup.className = 'desafio-welcome-overlay';
            popup.innerHTML = `
                <div class="desafio-welcome-card">
                    <div class="desafio-welcome-badge"><img src="icono-desafio-24h.webp" alt="24hs" style="width:14px; height:14px; object-fit:contain; vertical-align:middle; margin-right:4px;"> TU DESAFÍO SIGUE ACTIVO</div>
                    <h3 class="desafio-welcome-title">Esperando a tu rival...</h3>
                    <p class="desafio-welcome-sub">
                        Tu marca registrada es de <strong style="color:var(--accent-color);">${(desafio.creador_puntos || 0).toLocaleString('es-AR')} PTS</strong>.<br>
                        Le quedan <b>${horasRestantes} horas</b> para jugar. Apenas termine te avisamos acá y en <b>Mis 24hs</b>.
                    </p>
                    <div style="display:flex; flex-direction:column; gap:8px; width:100%; margin-top:14px;">
                        <button type="button" class="btn-3d btn-desafio-share" onclick="compartirDesafio('${desafio.id}', ${desafio.creador_puntos})">
                            Compartir Desafío
                        </button>
                        <button type="button" class="btn-3d secondary" onclick="document.getElementById('desafio-creator-status-modal').remove()">
                            Cerrar
                        </button>
                    </div>
                </div>
            `;
            document.body.appendChild(popup);
            return;
        }

        // 4. Caso Rival nuevo: Mostrar Modal de Bienvenida para aceptar el reto
        const horasRestantes = Math.max(1, Math.round((expira - ahora) / (1000 * 60 * 60)));
        const prevWel = document.getElementById('desafio-welcome-modal');
        if (prevWel) prevWel.remove();
        const popup = document.createElement('div');
        popup.id = 'desafio-welcome-modal';
        popup.className = 'desafio-welcome-overlay';
        popup.innerHTML = `
            <div class="desafio-welcome-card">
                <div class="desafio-welcome-badge"><img src="ranking-icon-1v1.webp" alt="Duelo" style="width:18px; height:18px; object-fit:contain; vertical-align:middle; margin-right:4px; filter:drop-shadow(0 0 6px rgba(168, 85, 247, 0.5));"> DESAFÍO 24 HORAS RECIBIDO</div>
                <h3 class="desafio-welcome-title">¡${sanitizarHTML(desafio.creador_nombre)} te desafió!</h3>
                <p class="desafio-welcome-sub">
                    Jugó 5 estadios y logró una marca de:<br>
                    <strong style="color:var(--accent-color); font-size:1.6rem; display:block; margin:6px 0;">
                        ${(desafio.creador_puntos || 0).toLocaleString('es-AR')} PTS
                    </strong>
                    ¿Te animás a superarlo jugando en las <b>mismas 5 canchas</b>?
                </p>

                <div class="desafio-info-pill-row">
                    <span class="desafio-diff-pill">Modo: ${(desafio.dificultad || 'medio').toUpperCase()}</span>
                    <span class="desafio-time-pill"><img src="icono-desafio-24h.webp" alt="24hs" style="width:14px; height:14px; object-fit:contain; vertical-align:middle; margin-right:3px;"> Quedan ${horasRestantes} hs</span>
                </div>

                <div style="display:flex; flex-direction:column; gap:8px; width:100%; margin-top:16px;">
                    <button type="button" class="btn-3d primary btn-accept-desafio" onclick="comenzarPartidaDesafioRival()">
                        ¡Aceptar Desafío y Jugar!
                    </button>
                    <button type="button" class="btn-3d secondary" onclick="document.getElementById('desafio-welcome-modal').remove()">
                        Ahora no
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(popup);

    } catch(err) {
        console.error("Error al cargar desafío asincrónico:", err);
    }
}

window.comenzarPartidaDesafioRival = async function() {
    const welcome = document.getElementById('desafio-welcome-modal');
    if (welcome) welcome.remove();

    if (!desafioAsincronicoActivo) return;

    let nickExistente = getPref('ev_custom_nick', '');
    if (!nickExistente && (!obtenerUsuarioLogueado() || obtenerUsuarioLogueado().id === 'guest')) {
        const trP = s => (typeof window.evTr === 'function' ? window.evTr(s) : s);
        let nuevoNick = prompt(trP(`🏆 ¡Vas a jugar contra ${desafioAsincronicoActivo.creador_nombre}! Ingresá tu apodo para la cancha:`));
        if (nuevoNick === null) return;
        nuevoNick = nuevoNick.trim() || ("Rival_" + Math.random().toString(36).substring(2, 6).toUpperCase());
        if (nuevoNick.length > 16) nuevoNick = nuevoNick.substring(0, 16);
        setPref('ev_custom_nick', nuevoNick);
    }

    let intentosCat = 0;
    while ((!catalogoGlobal || catalogoGlobal.length === 0) && (!estadiosCargados || estadiosCargados.length === 0) && intentosCat < 30) {
        await new Promise(r => setTimeout(r, 150));
        intentosCat++;
    }

    const pool = (catalogoGlobal.length > 0 ? catalogoGlobal : estadiosCargados);
    const estadiosMatch = [];
    (desafioAsincronicoActivo.estadios || []).forEach(nom => {
        const est = pool.find(e => bscarPropiedad(e, 'Estadio').trim().toLowerCase() === nom.trim().toLowerCase());
        if (est) estadiosMatch.push(est);
    });

    if (estadiosMatch.length < 5) {
        showToast("Error cargando los estadios del desafío.", "ph-warning-circle", "danger");
        return;
    }

    cerrarLobbyEspera();
    cerrarModalGuessr();

    esModoVersus = false;
    esModoDiario = false;
    esModoDesafioAsincronico = true;
    desafioEsRival = true;
    desafioRondasDetalle = [];
    guessrDificultad = desafioAsincronicoActivo.dificultad || 'medio';

    _sg2Sesion.reset();
    guessrEstadiosPartida = [...estadiosMatch];
    guessrRondaActual = 1;
    guessrPuntosTotales = 0;
    guessrHistorialRondas = [];

    window.history.replaceState({}, document.title, window.location.pathname);

    showToast(`¡Mano a mano contra ${desafioAsincronicoActivo.creador_nombre}! Objetivo: ${(desafioAsincronicoActivo.creador_puntos || 0).toLocaleString('es-AR')} pts`, "ph-flag-banner", "info");
    lanzarRondaGuessr();
};

window.cambiarRivalEnModalH2H = function(idx) {
    if (!window._evDesafioH2HActual) return;
    mostrarPantallaComparativaH2HModal(window._evDesafioH2HActual, idx, window._evDesafioH2HOpts || {});
};

function mostrarPantallaComparativaH2HModal(desafio, rivalIdx = null, opts = {}) {
    const prev = document.getElementById('desafio-h2h-inspect-modal');
    if (prev) prev.remove();

    const rivales = obtenerRivalesDesafio(desafio);
    if (!rivales.length) return;

    const soyCreador = esCreadorDesafio(desafio);
    let idx = (typeof rivalIdx === 'number' && rivalIdx >= 0 && rivalIdx < rivales.length)
        ? rivalIdx
        : (rivales.findIndex(esRivalMioDesafio) >= 0 ? rivales.findIndex(esRivalMioDesafio) : rivales.length - 1);
    const rivalObj = rivales[idx] || rivales[0];
    const soyEsteRival = !soyCreador && esRivalMioDesafio(rivalObj);

    window._evDesafioH2HActual = desafio;
    window._evDesafioH2HOpts = opts || {};
    desafioAsincronicoActivo = { ...desafio, rival: rivalObj };

    // Acreditar victoria al creador una sola vez si ganó el duelo
    const victoriaRecienAcreditada = soyCreador ? acreditarVictoriaDesafioCreador(desafio, rivalObj) : false;

    const creadorPts = Number(desafio.creador_puntos || 0);
    const rivalPts = Number(rivalObj.puntos || 0);
    const creadorNombre = desafio.creador_nombre || 'Creador';
    const rivalNombre = rivalObj.nombre || 'Rival';

    // Columna izquierda = VOS (si sos creador o ese rival), derecha = el oponente
    const izqEsCreador = soyCreador;
    const izqNombre = soyCreador ? 'Vos' : (soyEsteRival ? 'Vos' : rivalNombre);
    const derNombre = soyCreador ? rivalNombre : creadorNombre;
    const izqPts = izqEsCreador ? creadorPts : rivalPts;
    const derPts = izqEsCreador ? rivalPts : creadorPts;
    const diffPts = Math.abs(izqPts - derPts);

    let bannerTitulo = '';
    let bannerSub = '';
    let colorVeredicto = '#fbbf24';
    let verdictCls = 'sg2-verdict-draw';
    const ganoYo = (soyCreador || soyEsteRival) && izqPts > derPts;

    if (izqPts > derPts) {
        colorVeredicto = '#10b981';
        verdictCls = 'sg2-verdict-win';
        bannerTitulo = (soyCreador || soyEsteRival) ? '¡GANASTE EL DESAFÍO!' : `¡GANÓ ${sanitizarHTML(izqNombre.toUpperCase())}!`;
        bannerSub = (soyCreador || soyEsteRival)
            ? `Superaste a ${sanitizarHTML(derNombre)} por +${diffPts.toLocaleString('es-AR')} pts${victoriaRecienAcreditada ? ' · +1 victoria sumada' : ''}`
            : `Ventaja de +${diffPts.toLocaleString('es-AR')} pts`;
    } else if (izqPts < derPts) {
        colorVeredicto = (soyCreador || soyEsteRival) ? '#f43f5e' : '#10b981';
        verdictCls = (soyCreador || soyEsteRival) ? 'sg2-verdict-loss' : 'sg2-verdict-win';
        bannerTitulo = `¡GANÓ ${sanitizarHTML(derNombre.toUpperCase())}!`;
        bannerSub = (soyCreador || soyEsteRival)
            ? `${sanitizarHTML(derNombre)} te superó por +${diffPts.toLocaleString('es-AR')} pts`
            : `Ventaja de +${diffPts.toLocaleString('es-AR')} pts`;
    } else {
        colorVeredicto = '#38bdf8';
        verdictCls = 'sg2-verdict-draw';
        bannerTitulo = '¡EMPATE DE CRACKS!';
        bannerSub = `Ambos lograron exactamente ${izqPts.toLocaleString('es-AR')} puntos`;
    }

    const tabsRivalesHTML = rivales.length > 1
        ? `<div class="sg2-h2h-rival-tabs">${rivales.map((r, i) => `
            <button type="button" class="sg2-h2h-rtab ${i === idx ? 'active' : ''}" onclick="cambiarRivalEnModalH2H(${i})">
                ${sanitizarHTML(r.nombre || 'Rival')} · ${Number(r.puntos || 0).toLocaleString('es-AR')}
            </button>`).join('')}</div>`
        : '';

    const rondasCreador = desafio.creador_rondas || desafio.creadorRondas || [];
    const rondasRival = rivalObj.rondas || desafio.rival_rondas || [];
    const rondasIzq = izqEsCreador ? rondasCreador : rondasRival;
    const rondasDer = izqEsCreador ? rondasRival : rondasCreador;

    let tablaH2H = `<div class="desafio-h2h-table">
        <div class="desafio-h2h-header-row">
            <span>Ronda / Cancha</span>
            <span>${sanitizarHTML(izqNombre)}</span>
            <span>${sanitizarHTML(derNombre)}</span>
        </div>`;

    for (let r = 1; r <= 5; r++) {
        const itemI = rondasIzq.find(x => x.ronda === r) || rondasIzq[r - 1] || {};
        const itemD = rondasDer.find(x => x.ronda === r) || rondasDer[r - 1] || {};

        const ptsI = Number(itemI.puntos || 0);
        const ptsD = Number(itemD.puntos || 0);

        const dIVal = itemI.distancia !== undefined ? itemI.distancia : (itemI.distanciaM !== undefined ? itemI.distanciaM / 1000 : null);
        const dDVal = itemD.distancia !== undefined ? itemD.distancia : (itemD.distanciaM !== undefined ? itemD.distanciaM / 1000 : null);

        const distIStr = (dIVal === null || isNaN(dIVal)) ? '?' : (dIVal < 1 ? `${Math.round(dIVal * 1000)}m` : `${dIVal.toFixed(1)}km`);
        const distDStr = (dDVal === null || isNaN(dDVal)) ? '?' : (dDVal < 1 ? `${Math.round(dDVal * 1000)}m` : `${dDVal.toFixed(1)}km`);

        const nombreEst = itemI.estadio || itemI.estadioNombre || itemD.estadio || itemD.estadioNombre || 'Estadio';
        const nombreClub = itemI.club || itemD.club || '';

        tablaH2H += `
        <div class="desafio-h2h-row">
            <div class="desafio-h2h-cell-stadium">
                <strong>R${r}: ${sanitizarHTML(nombreEst)}</strong>
                <small>${sanitizarHTML(nombreClub)}</small>
            </div>
            <div class="desafio-h2h-cell-player ${ptsI > ptsD ? 'cell-winner' : ''}">
                <b class="h2h-pts">${ptsI.toLocaleString('es-AR')}</b>
                <span class="h2h-dist">${distIStr}</span>
            </div>
            <div class="desafio-h2h-cell-player ${ptsD > ptsI ? 'cell-winner' : ''}">
                <b class="h2h-pts">${ptsD.toLocaleString('es-AR')}</b>
                <span class="h2h-dist">${distDStr}</span>
            </div>
        </div>`;
    }
    tablaH2H += `</div>`;

    const rivalClave = claveResultadoRivalDesafio(desafio.id, rivalObj);
    window._evDesafioH2HClave = rivalClave;
    const badgeTop = opts && opts.desdeNotificacion
        ? `¡${sanitizarHTML(rivalNombre.toUpperCase())} JUGÓ TU DESAFÍO 24HS!`
        : 'DUELO 24HS COMPLETADO';
    const extraInboxBtn = (opts && opts.volverAInbox)
        ? `<button type="button" class="btn-3d secondary" onclick="cerrarModalH2HDesafio(); abrirModalMisDesafios24h();" style="flex:1; padding:10px; font-size:.82rem;">Mis 24hs</button>`
        : `<button type="button" class="btn-3d primary" onclick="cerrarModalH2HDesafio(); revanchaDesafio24h('${desafio.dificultad || 'medio'}');" style="flex:1; padding:10px; font-size:.82rem;">Revancha 24hs</button>`;

    const popup = document.createElement('div');
    popup.id = 'desafio-h2h-inspect-modal';
    popup.className = 'desafio-welcome-overlay';
    popup.innerHTML = `
        <div class="desafio-welcome-card sg2-h2h-card">
            <div class="desafio-welcome-badge">${badgeTop}</div>
            <h3 class="desafio-welcome-title ${verdictCls}" style="color:${colorVeredicto};">${bannerTitulo}</h3>
            <p class="desafio-welcome-sub" style="margin-bottom:8px;">${bannerSub}</p>

            ${tabsRivalesHTML}

            <div class="vs-card-banner sg2-h2h-vs-banner">
                <div style="text-align:center;"><div class="sg2-h2h-lbl">${sanitizarHTML(izqNombre.toUpperCase())}</div><strong class="vs-user-score" style="font-size:1.5rem; font-weight:900; color:#10b981;">${izqPts.toLocaleString('es-AR')}</strong></div>
                <div class="vs-text-divider" style="font-size:1rem; font-weight:900; color:var(--text-muted);">VS</div>
                <div style="text-align:center;"><div class="sg2-h2h-lbl">${sanitizarHTML(derNombre.toUpperCase())}</div><strong class="vs-rival-score" style="font-size:1.5rem; font-weight:900; color:#38bdf8;">${derPts.toLocaleString('es-AR')}</strong></div>
            </div>

            ${tablaH2H}

            <div style="display:flex; flex-direction:column; gap:8px; width:100%; margin-top:12px;">
                <button type="button" class="btn-3d btn-desafio-share" onclick="compartirResultadoDesafio('${desafio.id}')">
                    Compartir Resultado
                </button>
                <div style="display:flex; gap:8px; width:100%;">
                    ${extraInboxBtn}
                    <button type="button" class="btn-3d secondary" onclick="cerrarModalH2HDesafio()" style="flex:1; padding:10px; font-size:.82rem;">
                        Cerrar
                    </button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(popup);
    if (ganoYo && typeof lanzarConfetti === 'function') {
        setTimeout(() => lanzarConfetti(popup.querySelector('.desafio-welcome-card')), 220);
    }
}

// 🔍 VERIFICADOR UNIFICADO DE PARÁMETROS URL (?perfil=, ?desafio=, ?sala=, ?liga=)
async function verificarParametrosURL() {
    if (window._evUrlParamProcesado) return;
    const params = new URLSearchParams(window.location.search);
    const perfilNick = params.get('perfil');
    const salaId = params.get('sala');
    const desafioId = params.get('desafio');
    const ligaNombre = params.get('liga');

    if (perfilNick) {
        window._evUrlParamProcesado = true;
        window.history.replaceState({}, document.title, window.location.pathname);
        let intentos = 0;
        while (!supabaseClient && intentos < 25) {
            await new Promise(r => setTimeout(r, 150));
            intentos++;
        }
        if (typeof inspeccionarPerfilRival === 'function') {
            inspeccionarPerfilRival(perfilNick);
        }
    } else if (desafioId) {
        window._evUrlParamProcesado = true;
        await cargarYPresentarDesafioAsincronico(desafioId);
    } else if (salaId) {
        window._evUrlParamProcesado = true;
        versusLigaOrigen = null;
        if (typeof unirseSalaPrivada === 'function') {
            await unirseSalaPrivada(salaId);
        }
    } else if (ligaNombre) {
        window._evUrlParamProcesado = true;
        if (typeof unirseALigaPorLink === 'function') {
            await unirseALigaPorLink(ligaNombre);
        }
    }
}
window.verificarParametrosURL = verificarParametrosURL;

window.addEventListener('DOMContentLoaded', () => {
    setTimeout(verificarParametrosURL, 3500);
});

// =============================================================================
// 🌐 EXPORTACIÓN AL ÁMBITO GLOBAL (WINDOW) PARA INTEGRACIÓN Y EVENTOS ONCLICK
// =============================================================================
window.guessrRondaActual = guessrRondaActual;
window.guessrPuntosTotales = guessrPuntosTotales;
window.guessrDificultad = guessrDificultad;
window.guessrEstadioCorrecto = guessrEstadioCorrecto;
window.esModoVersus = esModoVersus;
window.esModoDiario = esModoDiario;
window.pendingScore = pendingScore;
window.pendingScoreType = pendingScoreType;

window.abrirModalVideo = abrirModalVideo;
window.cerrarModalVideo = cerrarModalVideo;
window.abrirModalGuessr = abrirModalGuessr;
window.cerrarModalGuessr = cerrarModalGuessr;
window.iniciarTrivia = iniciarTrivia;
window.iniciarRetoDiario = iniciarRetoDiario;
window.procesarArriesgoGuessr = procesarArriesgoGuessr;
window.avanzarDeRondaGuessr = avanzarDeRondaGuessr;
window.finalizarJuegoGuessr = finalizarJuegoGuessr;
window.guardarScoreGuessr = guardarScoreGuessr;
window.compartirResultado = compartirResultado;
window.compartirRetoDiarioWordle = compartirRetoDiarioWordle;
window.abrirModalRanking = abrirModalRanking;
window.cerrarModalRanking = cerrarModalRanking;
window.filtrarJugadoresRanking = filtrarJugadoresRanking;
window.precargarAvataresComunidad = precargarAvataresComunidad;
window.cargarAvataresParaNombres = cargarAvataresParaNombres;
window.cancelarBusquedaVersus = cancelarBusquedaVersus;
window.solicitarSiguienteRondaVersus = solicitarSiguienteRondaVersus;
window.mandarTaunt = mandarTaunt;
window.mostrarTauntEnPantalla = mostrarTauntEnPantalla;
window.obtenerFraseFolklore = obtenerFraseFolklore;
window.dispararJuicinessRonda = dispararJuicinessRonda;
window.actualizarDotsProgreso = actualizarDotsProgreso;
window.manejarAbandonoRival = manejarAbandonoRival;
window.unirseSalaPrivada = unirseSalaPrivada;
window.crearSalaPrivada = crearSalaPrivada;
window.buscarPartidaVersus = buscarPartidaVersus;
window.unirseALigaPorLink = unirseALigaPorLink;
window.verificarInvitacionesLigaPendientes = verificarInvitacionesLigaPendientes;
window.crearOCargarLigaAmigos = crearOCargarLigaAmigos;
window.abrirModalLigaAmigosPrivada = abrirModalLigaAmigosPrivada;
window.cerrarModalLigaAmigosPrivada = cerrarModalLigaAmigosPrivada;
window.salirLigaAmigos = salirLigaAmigos;
window.desafiarOnceDesdeLigaAmigos = desafiarOnceDesdeLigaAmigos;
window.iniciarDesafioAsincronico = iniciarDesafioAsincronico;
window.compartirDesafio = compartirDesafio;
window.compartirDesafioWhatsApp = compartirDesafio;
window.copiarLinkDesafio = copiarLinkDesafio;
window.compartirResultadoDesafio = compartirResultadoDesafio;
window.compartirResultadoDesafioWhatsApp = compartirResultadoDesafio;
window.cargarYPresentarDesafioAsincronico = cargarYPresentarDesafioAsincronico;
window.verificarResultadosDesafios24h = verificarResultadosDesafios24h;
window.cargarMisDesafios24h = cargarMisDesafios24h;
window.abrirModalMisDesafios24h = abrirModalMisDesafios24h;
window.mostrarPantallaComparativaH2HModal = mostrarPantallaComparativaH2HModal;

// =============================================================================
// 🚀 STADIUMGUESSR 2.0 — CONTROLADORES DE HUB BENTO, REVEAL Y MAPA FINAL
// =============================================================================
window.sg2HubDiffSolo = 'medio';
window.sg2HubDiffVs = 'medio';
window.sg2HubFriendsMode = 'sala_privada';

function seleccionarModoAmigosHubV2(fmode) {
    window.sg2HubFriendsMode = fmode === 'desafio_asincronico' ? 'desafio_asincronico' : 'sala_privada';
    document.querySelectorAll('#sg2-friends-mode-strip .sg2-friend-opt').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.fmode === window.sg2HubFriendsMode);
    });
    const lbl = document.getElementById('sg2-btn-amigos-label');
    if (lbl) {
        lbl.textContent = window.sg2HubFriendsMode === 'desafio_asincronico'
            ? 'CREAR DESAFÍO 24HS'
            : 'CREAR SALA 1v1 EN VIVO';
    }
    if (typeof reproducirSonido === 'function') {
        try { reproducirSonido('click'); } catch(e) {}
    }
}

function sg2AvatarUrl(nombre, esPropio = false) {
    let raw = '';
    if (esPropio) {
        raw = (typeof getPref === 'function' ? getPref('ev_avatar_hair', '1.webp') : '1.webp') || '1.webp';
    } else if (typeof obtenerAvatarParaUsuario === 'function') {
        raw = obtenerAvatarParaUsuario(nombre || 'Rival') || '1.webp';
    }
    return _normalizarAvatarRanking(raw);
}

function seleccionarDiffInlineHub(tipo, diff) {
    if (tipo === 'vs') {
        window.sg2HubDiffVs = diff;
        document.querySelectorAll('#sg2-vs-diff-strip .sg2-md-pill').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.diff === diff);
        });
        const cardVs = document.getElementById('sg2-card-1v1');
        if (cardVs) {
            cardVs.classList.remove('sg2-vs-theme-facil', 'sg2-vs-theme-medio', 'sg2-vs-theme-dificil');
            cardVs.classList.add(diff === 'facil' ? 'sg2-vs-theme-facil' : diff === 'dificil' ? 'sg2-vs-theme-dificil' : 'sg2-vs-theme-medio');
        }
        const btnVs = document.getElementById('sg2-btn-vs-go');
        if (btnVs) {
            btnVs.classList.remove('emerald', 'amber', 'crimson');
            btnVs.classList.add(diff === 'facil' ? 'emerald' : diff === 'dificil' ? 'crimson' : 'amber');
        }
    } else {
        window.sg2HubDiffSolo = diff;
        document.querySelectorAll('#sg2-solo-diff-strip .sg2-diff-chip').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.diff === diff);
        });
        const lbl = document.getElementById('sg2-btn-solo-label');
        const btnGo = document.getElementById('sg2-btn-solo-go');
        const mapName = { facil: 'PROMESA', medio: 'CRACK', dificil: 'LEYENDA' };
        if (lbl) lbl.textContent = 'DESPEGAR EN ' + (mapName[diff] || 'CRACK');
        if (btnGo) {
            btnGo.classList.remove('emerald', 'amber', 'crimson');
            btnGo.classList.add(diff === 'facil' ? 'emerald' : diff === 'dificil' ? 'crimson' : 'amber');
        }
        const recEl = document.getElementById('sg2-hub-solo-record');
        if (recEl && typeof userStats !== 'undefined') {
            const key = diff === 'facil' ? 'maxScore_facil' : diff === 'dificil' ? 'maxScore_dificil' : 'maxScore_medio';
            const val = userStats[key] || (diff === 'medio' ? (userStats.maxScore || 0) : 0);
            recEl.innerHTML = val > 0 ? `Récord: <strong>${Number(val).toLocaleString('es-AR')}</strong>` : 'Récord: <strong>Sin jugar</strong>';
        }
    }
    if (typeof reproducirSonido === 'function') {
        try { reproducirSonido('click'); } catch(e) {}
    }
}

function lanzarDesdeHubV2(modo) {
    if (modo === 'versus_global') {
        guessrDificultad = window.sg2HubDiffVs || 'medio';
        cerrarModalGuessr();
        buscarPartidaVersus();
    } else if (modo === 'solo') {
        const diff = window.sg2HubDiffSolo || 'medio';
        guessrDificultad = diff;
        cerrarModalGuessr();
        iniciarTrivia(diff);
    } else if (modo === 'amigos') {
        mostrarPasoDificultad(window.sg2HubFriendsMode || 'sala_privada', null, false);
    }
}

function actualizarRelojDiarioHubV2() {
    const el = document.getElementById('sg2-hub-daily-clock');
    if (!el) return;
    try {
        const ahora = new Date();
        const partes = new Intl.DateTimeFormat('en-US', {
            timeZone: 'America/Argentina/Buenos_Aires',
            hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: false
        }).formatToParts(ahora);
        let h = 0, m = 0, s = 0;
        partes.forEach(p => {
            if (p.type === 'hour') h = parseInt(p.value, 10);
            if (p.type === 'minute') m = parseInt(p.value, 10);
            if (p.type === 'second') s = parseInt(p.value, 10);
        });
        if (h === 24) h = 0;
        const rest = Math.max(0, 86400 - (h * 3600 + m * 60 + s));
        const pad = n => String(n).padStart(2, '0');
        el.textContent = `${pad(Math.floor(rest / 3600))}:${pad(Math.floor((rest % 3600) / 60))}:${pad(rest % 60)}`;
    } catch(e) {
        el.textContent = '00:00:00';
    }
}

function renderizarCajasRetoDiarioHubV2(idUsuario, fechaHoy, yaJugoHoy) {
    const uid = idUsuario || (typeof getUserId === 'function' ? getUserId() : 'guest');
    let fHoy = fechaHoy;
    if (!fHoy) {
        fHoy = (typeof obtenerFechaArgentina === 'function')
            ? obtenerFechaArgentina(0)
            : (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
    }
    const jugado = typeof yaJugoHoy === 'boolean'
        ? yaJugoHoy
        : (localStorage.getItem('ev_reto_diario_fecha_' + uid) === fHoy);

    const btnDiario = document.getElementById('sg2-btn-jugar-diario');
    if (btnDiario) {
        if (jugado) {
            btnDiario.textContent = 'RETO DE HOY COMPLETADO';
            btnDiario.classList.remove('emerald');
            btnDiario.classList.add('slate');
        } else {
            btnDiario.textContent = 'JUGAR RETO DE HOY';
            btnDiario.classList.remove('slate');
            btnDiario.classList.add('emerald');
        }
    }

    const wrap = document.getElementById('sg2-daily-boxes');
    if (!wrap) return;

    let resObj = null;
    try {
        const raw = localStorage.getItem('ev_reto_diario_res_' + uid);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.fecha === fHoy) resObj = parsed;
        }
    } catch (_) {}

    const rondas = (resObj && Array.isArray(resObj.rondas) && resObj.rondas.length > 0) ? resObj.rondas : null;

    if (jugado && rondas) {
        let html = '';
        for (let i = 0; i < 5; i++) {
            const r = rondas[i];
            if (r) {
                const p = Number(r.puntos) || 0;
                const cls = p >= 4000 ? 'done-high' : p >= 2500 ? 'done-mid' : 'done-low';
                const lbl = p >= 1000 ? (Math.round(p / 100) / 10).toFixed(1) + 'k' : String(p);
                const distTxt = (r.distancia !== null && r.distancia !== undefined && !isNaN(r.distancia))
                    ? (r.distancia < 1 ? ` · ${Math.round(r.distancia * 1000)} m` : ` · ${Number(r.distancia).toFixed(1)} km`)
                    : '';
                const estTxt = r.estadio ? ` · ${r.estadio}` : '';
                const tip = sanitizarHTML(`R${i + 1}${estTxt}: ${p.toLocaleString('es-AR')} pts${distTxt}`);
                html += `<div class="sg2-daily-box ${cls}" title="${tip}">${lbl}</div>`;
            } else {
                html += `<div class="sg2-daily-box" title="Ronda ${i + 1} pendiente">R${i + 1}</div>`;
            }
        }
        const totalPts = Number(resObj.total) || rondas.reduce((acc, r) => acc + (Number(r.puntos) || 0), 0);
        html += `<span class="sg2-daily-total-pill" title="Puntaje total de hoy">${totalPts.toLocaleString('es-AR')} pts</span>`;
        wrap.innerHTML = html;
    } else if (jugado) {
        let html = '';
        for (let i = 0; i < 5; i++) {
            html += `<div class="sg2-daily-box done-synced" title="Reto diario completado hoy">R${i + 1}</div>`;
        }
        if (resObj && Number(resObj.total) > 0) {
            html += `<span class="sg2-daily-total-pill" title="Puntaje total de hoy">${Number(resObj.total).toLocaleString('es-AR')} pts</span>`;
        }
        wrap.innerHTML = html;
    } else {
        let html = '';
        for (let i = 0; i < 5; i++) {
            html += `<div class="sg2-daily-box" title="Ronda ${i + 1} pendiente">R${i + 1}</div>`;
        }
        wrap.innerHTML = html;
    }
}

function actualizarHubGuessrV2() {
    try {
        const u = typeof obtenerUsuarioLogueado === 'function' ? obtenerUsuarioLogueado() : null;
        const nick = (typeof getPref === 'function' ? getPref('ev_custom_nick', '') : '') || (u && u.name ? u.name.split(' ')[0] : 'Jugador');
        const xp = (typeof userStats !== 'undefined' && userStats.xpTotal) ? userStats.xpTotal : 0;
        const sp = (typeof userStats !== 'undefined' && userStats.puntosHabilidad) ? userStats.puntosHabilidad : 0;
        const wins = (typeof userStats !== 'undefined' && userStats.partidasGanadas) ? userStats.partidasGanadas : 0;
        const vsTot = (typeof userStats !== 'undefined' && userStats.partidasVersus) ? Math.max(wins, userStats.partidasVersus) : wins;
        const losses = Math.max(0, vsTot - wins);
        const wr = vsTot > 0 ? Math.round((wins / vsTot) * 100) : 0;

        let nivelTxt = 'NIVEL 1';
        if (typeof NIVELES !== 'undefined' && typeof calcularNivelIdx === 'function') {
            const idx = calcularNivelIdx(xp);
            const niv = NIVELES[idx];
            if (niv) nivelTxt = `NV. ${idx + 1} · ${niv.nombre.replace(/\s+Lvl\s+\d+/i, '').toUpperCase()}`;
        }

        const nickEl = document.getElementById('sg2-hub-nick');
        const lvlEl = document.getElementById('sg2-hub-level');
        const spChip = document.getElementById('sg2-hub-chip-sp');
        const winChip = document.getElementById('sg2-hub-chip-wins');
        const mobSp = document.getElementById('sg2-mob-sp');
        const mobWins = document.getElementById('sg2-mob-wins');
        const vsRec = document.getElementById('sg2-hub-1v1-record');
        const avBox = document.getElementById('sg2-hub-avatar');

        if (nickEl) nickEl.textContent = nick;
        if (lvlEl) lvlEl.textContent = nivelTxt;
        if (winChip) winChip.innerHTML = `<span>${wins}V 1v1</span>`;
        if (mobWins) mobWins.textContent = `${wins}V 1v1`;
        if (vsRec) {
            vsRec.innerHTML = vsTot > 0
                ? `Tu récord: <strong>${wins}V - ${losses}D</strong> (${wr}% WR)`
                : `Tu récord: <strong>Sin duelos aún</strong>`;
        }
        if (avBox) {
            const avUrl = sg2AvatarUrl(nick, true);
            const avBloq = (typeof esAvatarBloqueado === 'function') && esAvatarBloqueado(avUrl);
            avBox.classList.toggle('is-avatar-locked', avBloq);
            avBox.innerHTML = `<img src="${avUrl}" alt="" class="sg2-clean-av-img" onerror="this.onerror=null;this.src='1.webp'">${avBloq ? '<span class="mini-avatar-lock-overlay" aria-hidden="true"><i class="ph-fill ph-lock-key"></i></span>' : ''}`;
        }

        // Estado Reto Diario hoy + cajitas R1..R5 conectadas al resultado real del día (horario Argentina)
        const idUsuario = typeof getUserId === 'function' ? getUserId() : 'guest';
        const fechaHoy = (typeof obtenerFechaArgentina === 'function')
            ? obtenerFechaArgentina(0)
            : (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
        const yaJugoHoy = localStorage.getItem('ev_reto_diario_fecha_' + idUsuario) === fechaHoy;
        renderizarCajasRetoDiarioHubV2(idUsuario, fechaHoy, yaJugoHoy);

        // Si en este dispositivo aún figura pendiente, verificar una vez en Supabase por si ya lo jugó hoy en otro equipo
        if (!yaJugoHoy && typeof supabaseClient !== 'undefined' && supabaseClient) {
            const checkKey = fechaHoy + '_' + idUsuario;
            if (window._sg2DailyCloudChecked !== checkKey) {
                const uDaily = typeof obtenerUsuarioLogueado === 'function' ? obtenerUsuarioLogueado() : null;
                const nickDaily = ((typeof getPref === 'function' ? getPref('ev_custom_nick', '') : '') || (uDaily && uDaily.name ? uDaily.name.split(' ')[0] : '')).trim();
                if (nickDaily && nickDaily !== 'Invitado' && nickDaily !== 'Jugador') {
                    window._sg2DailyCloudChecked = checkKey;
                    supabaseClient
                        .from('ranking')
                        .select('id, puntaje')
                        .eq('juego', 'diario_' + fechaHoy)
                        .ilike('nombre', nickDaily)
                        .limit(1).then(({ data, error }) => {
                        if (!error && data && data.length > 0) {
                            localStorage.setItem('ev_reto_diario_fecha_' + idUsuario, fechaHoy);
                            const resKey = 'ev_reto_diario_res_' + idUsuario;
                            try {
                                const prev = JSON.parse(localStorage.getItem(resKey) || 'null');
                                if (!prev || prev.fecha !== fechaHoy) {
                                    localStorage.setItem(resKey, JSON.stringify({
                                        fecha: fechaHoy,
                                        total: Number(data[0].puntaje) || 0,
                                        rondas: []
                                    }));
                                }
                            } catch (_) {}
                            renderizarCajasRetoDiarioHubV2(idUsuario, fechaHoy, true);
                        }
                    }).catch(() => {});
                }
            }
        }

        // Liga Privada actual
        const codLiga = localStorage.getItem('ev_codigo_liga_amigos');
        const ligaNameEl = document.getElementById('sg2-hub-liga-name');
        const ligaSubEl = document.getElementById('sg2-hub-liga-sub');
        if (ligaNameEl && ligaSubEl) {
            if (codLiga) {
                ligaNameEl.innerHTML = `<img src="icono-liga.webp" class="sg2-liga-3d-ic" alt=""> Liga "${sanitizarHTML(codLiga.replace(/_/g, ' '))}"`;
                ligaSubEl.textContent = 'Entrá a ver tabla y retar a tus amigos';
            } else {
                ligaNameEl.innerHTML = `<img src="icono-liga.webp" class="sg2-liga-3d-ic" alt=""> Liga Privada de Amigos`;
                ligaSubEl.textContent = 'Creá tu liga o unite por link para competir';
            }
        }

        // Sincronizar selector inline solo & reloj
        seleccionarDiffInlineHub('solo', window.sg2HubDiffSolo || 'medio');
        seleccionarDiffInlineHub('vs', window.sg2HubDiffVs || 'medio');
        actualizarRelojDiarioHubV2();
        if (window._sg2HubClockInterval) clearInterval(window._sg2HubClockInterval);
        window._sg2HubClockInterval = setInterval(actualizarRelojDiarioHubV2, 1000);

        // Sincronizar indicador en vivo de jugadores / actividad del día
        if (typeof renderizarIndicadorActividadVivo === 'function') renderizarIndicadorActividadVivo();

        // Cargar mini podio Salón de la Fama
        const activeTab = document.querySelector('#sg2-hub-rank-tabs .sg2-rank-tab.active');
        cargarMiniRankingHubV2(activeTab ? activeTab.dataset.tab : 'diario', activeTab);

        // Actualizar insignia en vivo de Desafíos 24hs pendientes / terminados
        actualizarBadgeMisDesafiosHub();
        if (typeof verificarResultadosDesafios24h === 'function') {
            verificarResultadosDesafios24h({ autoMostrar: false });
        }
    } catch(e) {
        console.warn('[SG2 Hub] Aviso al hidratar hub:', e);
    }
}

window.sg2HubRankTabActual = 'diario';
window.sg2HubRankSoloDiff = 'dificil';
var _sg2MiniRankSeq = 0;

function cerrarMenuDiffMiniRanking() {
    const menu = document.getElementById('sg2-hub-rank-diff-menu');
    const btn = document.getElementById('sg2-hub-rank-diff-btn');
    if (menu) menu.classList.remove('open');
    if (btn) btn.setAttribute('aria-expanded', 'false');
}

function toggleMenuDiffMiniRanking(ev) {
    if (ev) ev.stopPropagation();
    const menu = document.getElementById('sg2-hub-rank-diff-menu');
    const btn = document.getElementById('sg2-hub-rank-diff-btn');
    if (!menu || !btn) return;
    const estabaAbierto = menu.classList.contains('open');
    const estabaActivo = btn.classList.contains('active');

    if (estabaAbierto) {
        cerrarMenuDiffMiniRanking();
        return;
    }

    menu.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
    if (typeof reproducirSonido === 'function') {
        try { reproducirSonido('click'); } catch (_) {}
    }

    if (!estabaActivo) {
        const diff = window.sg2HubRankSoloDiff || 'dificil';
        cargarMiniRankingHubV2('solo_' + diff, btn, true);
    }
}

function seleccionarDiffMiniRanking(diff, ev) {
    if (ev) ev.stopPropagation();
    const diffVal = (diff === 'facil' || diff === 'medio') ? diff : 'dificil';
    window.sg2HubRankSoloDiff = diffVal;

    const labels = { dificil: 'LEYENDA', medio: 'CRACK', facil: 'PROMESA' };
    const lblEl = document.getElementById('sg2-hub-rank-diff-lbl');
    const btn = document.getElementById('sg2-hub-rank-diff-btn');
    if (lblEl) lblEl.textContent = labels[diffVal];
    if (btn) btn.dataset.tab = 'solo_' + diffVal;

    document.querySelectorAll('#sg2-hub-rank-diff-menu .sg2-rank-diff-opt').forEach(opt => {
        opt.classList.toggle('active', opt.dataset.diff === diffVal);
    });

    cerrarMenuDiffMiniRanking();
    if (typeof reproducirSonido === 'function') {
        try { reproducirSonido('click'); } catch (_) {}
    }
    cargarMiniRankingHubV2('solo_' + diffVal, btn);
}

function abrirRankingDesdeHubMiniV2() {
    cerrarMenuDiffMiniRanking();
    const tab = window.sg2HubRankTabActual || 'diario';
    if (tab === 'diario') {
        abrirRankingDesdeGuessr('diario');
    } else if (tab === 'v_historico') {
        abrirRankingDesdeGuessr('v_historico');
    } else if (tab.startsWith('solo_')) {
        abrirRankingDesdeGuessr('solo', tab.replace('solo_', ''));
    } else {
        abrirRankingDesdeGuessr('solo', window.sg2HubRankSoloDiff || 'medio');
    }
}

document.addEventListener('click', (ev) => {
    const wrap = document.getElementById('sg2-hub-rank-diff-wrap');
    if (wrap && !wrap.contains(ev.target)) cerrarMenuDiffMiniRanking();
});
document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') cerrarMenuDiffMiniRanking();
});

async function cargarMiniRankingHubV2(tab = 'diario', btnEl = null, mantenerMenuAbierto = false) {
    if (!mantenerMenuAbierto) cerrarMenuDiffMiniRanking();
    window.sg2HubRankTabActual = tab;
    const reqId = ++_sg2MiniRankSeq;

    document.querySelectorAll('#sg2-hub-rank-tabs .sg2-rank-tab').forEach(b => {
        const esSoloBtn = b.id === 'sg2-hub-rank-diff-btn';
        const coincide = b === btnEl || b.dataset.tab === tab || (esSoloBtn && tab.startsWith('solo_'));
        b.classList.toggle('active', coincide);
    });
    const listEl = document.getElementById('sg2-hub-rank-list');
    if (!listEl) return;

    if (typeof supabaseClient === 'undefined' || !supabaseClient) {
        listEl.innerHTML = `<div style="text-align:center; padding:22px 10px; color:#94a3b8; font-size:0.76rem;">Tocá <b>Ver Top 50 →</b> para explorar los rankings.</div>`;
        return;
    }

    listEl.innerHTML = `<div style="text-align:center; padding:22px 10px; color:#94a3b8; font-size:0.76rem;"><i class="ph-bold ph-circle-notch animate-spin" style="color:#34d399;"></i> Cargando podio...</div>`;

    try {
        const u = typeof obtenerUsuarioLogueado === 'function' ? obtenerUsuarioLogueado() : null;
        const miNick = ((typeof getPref === 'function' ? getPref('ev_custom_nick', '') : '') || (u && u.name ? u.name.split(' ')[0] : '')).trim().toLowerCase();
        let rows = [];
        let subTexto = 'Modo Leyenda';

        if (tab === 'v_historico') {
            subTexto = 'Victorias 1v1';
            const { data } = await supabaseClient.rpc('obtener_ranking_versus_global', { p_tipo: 'historico' });
            rows = (data || [])
                .filter(f => f.nombre_jugador && !esRegistroBot(f.nombre_jugador, f.victorias_acumuladas))
                .map(f => ({ nombre: f.nombre_jugador.trim(), valor: Number(f.victorias_acumuladas || 0), sufijo: 'V' }));
        } else if (tab === 'diario') {
            subTexto = 'Reto de hoy';
            const fechaHoyMini = (typeof obtenerFechaArgentina === 'function')
                ? obtenerFechaArgentina(0)
                : (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
            const clave = 'diario_' + fechaHoyMini;
            const { data } = await supabaseClient.from('ranking').select('nombre, puntaje').eq('juego', clave).order('puntaje', { ascending: false }).limit(120);
            const map = {};
            (data || []).forEach(r => {
                const n = (r.nombre || '').trim();
                const p = Number(r.puntaje || 0);
                if (!n || esRegistroBot(n, p)) return;
                const k = n.toLowerCase();
                if (!map[k] || p > map[k].valor) map[k] = { nombre: n, valor: p, sufijo: '' };
            });
            rows = Object.values(map).sort((a, b) => b.valor - a.valor);
        } else {
            let query = supabaseClient.from('ranking').select('nombre, puntaje').order('puntaje', { ascending: false }).limit(300);
            if (tab === 'solo_facil') {
                subTexto = 'Modo Promesa';
                query = query.eq('juego', 'guessr_facil');
            } else if (tab === 'solo_medio') {
                subTexto = 'Modo Crack';
                query = query.in('juego', ['guessr_medio', 'guessr']);
            } else {
                subTexto = 'Modo Leyenda';
                query = query.eq('juego', 'guessr_dificil');
            }
            const { data } = await query;
            const map = {};
            (data || []).forEach(r => {
                const n = (r.nombre || '').trim();
                const p = Number(r.puntaje || 0);
                if (!n || esRegistroBot(n, p)) return;
                const k = n.toLowerCase();
                if (!map[k] || p > map[k].valor) map[k] = { nombre: n, valor: p, sufijo: '' };
            });
            rows = Object.values(map).sort((a, b) => b.valor - a.valor);
        }

        if (reqId !== _sg2MiniRankSeq) return;

        if (!rows.length) {
            const vacioMsg = tab === 'diario'
                ? 'Todavía no hay marcas hoy.<br><b style="color:#6ee7b7;">¡Inaugurá el podio!</b>'
                : 'Todavía no hay marcas en este modo.<br><b style="color:#6ee7b7;">¡Inaugurá el podio!</b>';
            listEl.innerHTML = `<div style="text-align:center; padding:24px 10px; color:#94a3b8; font-size:0.76rem;">${vacioMsg}</div>`;
            return;
        }

        const top4 = rows.slice(0, 4);
        const miIdx = miNick ? rows.findIndex(r => r.nombre.toLowerCase() === miNick) : -1;
        const mostrarList = [...top4];
        if (miIdx >= 4) {
            mostrarList[3] = { ...rows[miIdx], posReal: miIdx + 1, esMio: true };
        }

        await cargarAvataresParaNombres(mostrarList.map(item => item.nombre));
        if (reqId !== _sg2MiniRankSeq) return;

        let html = '';
        mostrarList.forEach((item, idx) => {
            const pos = item.posReal || (idx + 1);
            const posCls = pos === 1 ? 'g1' : pos === 2 ? 'g2' : pos === 3 ? 'g3' : '';
            const esPropio = item.esMio || (miNick && item.nombre.toLowerCase() === miNick);
            const avUrl = sg2AvatarUrl(item.nombre, esPropio);
            const avBloq = (typeof esAvatarBloqueadoParaUsuario === 'function') && esAvatarBloqueadoParaUsuario(item.nombre, avUrl);
            const avHTML = `<div class="sg2-rank-av${avBloq ? ' is-avatar-locked' : ''}" data-avatar-user="${sanitizarHTML(item.nombre.toLowerCase())}"><img src="${avUrl}" alt="" class="sg2-clean-av-img" onerror="this.onerror=null;this.src='1.webp'">${avBloq ? '<span class="mini-avatar-lock-overlay" aria-hidden="true"><i class="ph-fill ph-lock-key"></i></span>' : ''}</div>`;
            const valFmt = item.sufijo ? `${item.valor}${item.sufijo}` : item.valor.toLocaleString('es-AR');
            const safeN = item.nombre.replace(/'/g, "\\'");
            html += `
            <div class="sg2-rank-row ${esPropio ? 'me' : ''}" onclick="if(typeof inspeccionarPerfilRival==='function') inspeccionarPerfilRival('${safeN}')">
                <span class="sg2-rank-pos ${posCls}">#${pos}</span>
                ${avHTML}
                <div class="sg2-rank-name">
                    <strong>${sanitizarHTML(item.nombre)}${esPropio ? ' (Vos)' : ''}</strong>
                    <span>${subTexto}</span>
                </div>
                <span class="sg2-rank-pts">${valFmt}</span>
            </div>`;
        });
        listEl.innerHTML = html;
    } catch(e) {
        if (reqId !== _sg2MiniRankSeq) return;
        listEl.innerHTML = `<div style="text-align:center; padding:22px 10px; color:#94a3b8; font-size:0.76rem;">No se pudo cargar el podio ahora.</div>`;
    }
}

function ocultarRevealRondaV2() {
    const deck = document.getElementById('sg2-round-reveal-deck');
    if (deck) {
        deck.classList.remove('active');
        deck.innerHTML = '';
    }
    const mc = document.getElementById('modal-card');
    if (mc) mc.style.removeProperty('--sg2-reveal-h');
    const mb = document.getElementById('guessr-floating-map-box');
    if (mb) mb.style.removeProperty('--sg2-reveal-h');
}

function renderizarRevealRondaV2(cfg) {
    const deck = document.getElementById('sg2-round-reveal-deck');
    if (!deck || !cfg || !cfg.estadioObj) return;

    const estNombre = bscarPropiedad(cfg.estadioObj, 'Estadio') || 'Estadio';
    const club = bscarPropiedad(cfg.estadioObj, 'Club') || '';
    const pais = bscarPropiedad(cfg.estadioObj, 'País') || '';
    const liga = bscarPropiedad(cfg.estadioObj, 'Liga') || pais || 'ESTADIO REVELADO';
    const capRaw = String(bscarPropiedad(cfg.estadioObj, 'Capacidad') || '').replace(/[^0-9]/g, '');
    const capTxt = capRaw ? ` · 👥 ${parseInt(capRaw, 10).toLocaleString('es-AR')} esp.` : '';
    const fotoDb = bscarPropiedad(cfg.estadioObj, 'Foto') || '';
    const crestUrl = typeof resolverUrlFotoClub === 'function' ? resolverUrlFotoClub(club, pais, fotoDb, '') : '';

    const dist = cfg.dist;
    const pts = cfg.pts || 0;
    const distTxt = isNaN(dist) ? '?' : (dist < 1 ? `${Math.round(dist * 1000)} metros` : `${dist.toFixed(1)} km`);
    const esUltima = guessrRondaActual >= 5;
    const nextLbl = esUltima ? 'VER RESULTADOS FINALES' : `SIGUIENTE RONDA (${guessrRondaActual + 1}/5)`;

    let middleHTML = '';
    let actionHTML = '';

    if (cfg.es1v1) {
        const rvPts = cfg.rivalPts || 0;
        const rvDist = cfg.rivalDist;
        const rvDistTxt = (isNaN(rvDist) || rvDist >= 9999) ? 'Sin pin' : (rvDist < 1 ? `${Math.round(rvDist * 1000)} m` : `${rvDist.toFixed(1)} km`);
        const diffPts = pts - rvPts;
        const totalR = (pts + rvPts) || 1;
        const pctMe = Math.min(Math.max(Math.round((pts / totalR) * 100), 12), 88);
        const pillCls = diffPts >= 0 ? '' : 'far';
        const pillTxt = diffPts > 0
            ? `🏆 GANASTE LA RONDA · ${distTxt} vs ${rvDistTxt}`
            : diffPts < 0
            ? `⚡ RIVAL MÁS CERCA · ${distTxt} vs ${rvDistTxt}`
            : `🤝 EMPATE EN LA RONDA · ${distTxt}`;
        const diffBadge = diffPts >= 0
            ? `<span class="diff">+${diffPts.toLocaleString('es-AR')} A FAVOR</span>`
            : `<span class="diff neg">${diffPts.toLocaleString('es-AR')} PTS</span>`;

        middleHTML = `
        <div class="sg2-reveal-score-col">
            <div class="sg2-reveal-badges"><span class="sg2-hit-pill ${pillCls}">${pillTxt}</span></div>
            <div class="sg2-bar-track">
                <div class="sg2-bar-fill" style="width:${pctMe}%;"></div>
                <div class="sg2-bar-fill rival" style="width:${100 - pctMe}%;"></div>
            </div>
            <div class="sg2-reveal-compare is-1v1">
                <span class="me">VOS: +${pts.toLocaleString('es-AR')}</span>
                ${diffBadge}
                <span class="rv">${sanitizarHTML((cfg.rivalNombre || 'Rival').toUpperCase())}: +${rvPts.toLocaleString('es-AR')}</span>
            </div>
        </div>`;

        actionHTML = `
        <div class="sg2-reveal-next-col">
            <button type="button" id="sg2-reveal-next-btn" class="sg2-btn-tac emerald" onclick="solicitarSiguienteRondaVersus()" style="width:100%;">
                ${nextLbl}
            </button>
            <div class="sg2-auto-lbl">Total 1v1: <b style="color:#6ee7b7;">${guessrPuntosTotales.toLocaleString('es-AR')}</b> vs <b style="color:#fda4af;">${rivalPuntosTotales.toLocaleString('es-AR')}</b> · Auto en <b id="sg2-reveal-countdown">${cfg.segsRestantes || SG2_REVEAL_SEGUNDOS}s</b></div>
        </div>`;
    } else {
        const hitCls = dist < 100 ? '' : dist < 500 ? 'mid' : 'far';
        const hitLbl = dist < 15 ? `🎯 ¡TIRO AL ÁNGULO! · A ${distTxt}`
            : dist < 150 ? `⚽ ¡AL TRAVESAÑO! · A ${distTxt}`
            : dist < 600 ? `💨 CERCA DEL PALO · A ${distTxt}`
            : `📍 UBICADO A ${distTxt}`;
        const spBonusHtml = (!isNaN(dist) && dist < 15) ? `<span class="sg2-sp-pill">⚡ +1 SP BONUS</span>` : '';
        const pctBar = Math.min(100, Math.max(4, Math.round((pts / 5000) * 100)));
        const maxPosible = guessrRondaActual * 5000;

        middleHTML = `
        <div class="sg2-reveal-score-col">
            <div class="sg2-reveal-badges">
                <span class="sg2-hit-pill ${hitCls}">${hitLbl}</span>
                ${spBonusHtml}
            </div>
            <div class="sg2-bar-track"><div class="sg2-bar-fill" style="width:${pctBar}%;"></div></div>
            <div class="sg2-reveal-compare">
                <span>Ronda: <span class="me">+${pts.toLocaleString('es-AR')} PTS</span></span>
                <span>Acumulado: <b style="color:#f8fafc;">${guessrPuntosTotales.toLocaleString('es-AR')}</b> / ${maxPosible.toLocaleString('es-AR')}</span>
            </div>
        </div>`;

        actionHTML = `
        <div class="sg2-reveal-next-col">
            <button type="button" id="sg2-reveal-next-btn" class="sg2-btn-tac emerald" onclick="avanzarDeRondaGuessr()" style="width:100%;">
                ${nextLbl}
            </button>
            <div class="sg2-auto-lbl">Avance automático en <b id="sg2-reveal-countdown">${cfg.segsRestantes || SG2_REVEAL_SEGUNDOS}s</b></div>
        </div>`;
    }

    const waitingBadgeHTML = cfg.es1v1
        ? `<div id="sg2-rival-waiting-badge" class="sg2-rival-waiting-badge" style="display:none;"><span class="sg2-rival-waiting-dot"></span><span>Tu rival te está esperando</span></div>`
        : '';

    deck.innerHTML = `
    ${waitingBadgeHTML}
    <div class="sg2-reveal-grid">
        <div class="sg2-reveal-stadium">
            <div class="sg2-reveal-crest-box">
                <img src="${crestUrl || 'mundo.webp'}" alt="${sanitizarHTML(club || estNombre)}" onerror="this.onerror=null;this.src='mundo.webp'">
            </div>
            <div class="sg2-reveal-meta">
                <span class="sg2-reveal-eyebrow">ESTADIO REVELADO · ${sanitizarHTML(String(liga).toUpperCase())}</span>
                <h3>${sanitizarHTML(estNombre)}</h3>
                <p>📍 ${sanitizarHTML([club, pais].filter(Boolean).join(' · ') || 'Mundo')}${capTxt}</p>
            </div>
        </div>
        ${middleHTML}
        ${actionHTML}
    </div>`;
    deck.classList.add('active');
    const mapBoxReveal = document.getElementById('guessr-floating-map-box');
    if (mapBoxReveal) {
        const hDeck = Math.max(88, Math.round(deck.offsetHeight || 118));
        mapBoxReveal.style.setProperty('--sg2-reveal-h', hDeck + 'px');
    }
}

function inicializarMapaResumenFinalV2(rondas) {
    if (typeof aplicarTemaMapaGuessr === 'function') aplicarTemaMapaGuessr();
    const el = document.getElementById('sg2-endgame-map');
    if (!el || typeof L === 'undefined') return;
    if (window._sg2EndgameMap) {
        try { window._sg2EndgameMap.remove(); } catch(e) {}
        window._sg2EndgameMap = null;
    }
    const valid = (rondas || []).filter(r => typeof r.lat === 'number' && !isNaN(r.lat) && typeof r.lng === 'number' && !isNaN(r.lng));
    const map = L.map(el, { zoomControl: false, attributionControl: false }).setView([12, -20], 2);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(map);
    window._sg2EndgameMap = map;

    if (valid.length > 0) {
        const coords = valid.map(r => [r.lat, r.lng]);
        if (coords.length > 1) {
            L.polyline(coords, { color: '#059669', weight: 2.2, dashArray: '5,6', opacity: 0.85 }).addTo(map);
        }
        valid.forEach(r => {
            const cls = (r.puntos || 0) >= 4000 ? '' : 'amber';
            L.marker([r.lat, r.lng], {
                icon: L.divIcon({ className: '', html: `<div class="sg2-pin-num ${cls}">${r.ronda}</div>`, iconSize: [24, 24], iconAnchor: [12, 12] })
            }).addTo(map).bindTooltip(`${r.estadio} (+${r.puntos})`, { direction: 'top' });
        });
        try { map.fitBounds(coords, { padding: [26, 26], maxZoom: 6 }); } catch(e) {}
    }
    setTimeout(() => { try { map.invalidateSize(); } catch(e) {} }, 250);
}

window.seleccionarDiffInlineHub = seleccionarDiffInlineHub;
window.seleccionarModoAmigosHubV2 = seleccionarModoAmigosHubV2;
window.lanzarDesdeHubV2 = lanzarDesdeHubV2;
window.actualizarHubGuessrV2 = actualizarHubGuessrV2;
window.renderizarCajasRetoDiarioHubV2 = renderizarCajasRetoDiarioHubV2;
window.cargarMiniRankingHubV2 = cargarMiniRankingHubV2;
window.toggleMenuDiffMiniRanking = toggleMenuDiffMiniRanking;
window.seleccionarDiffMiniRanking = seleccionarDiffMiniRanking;
window.cerrarMenuDiffMiniRanking = cerrarMenuDiffMiniRanking;
window.abrirRankingDesdeHubMiniV2 = abrirRankingDesdeHubMiniV2;
window.renderizarRevealRondaV2 = renderizarRevealRondaV2;
window.ocultarRevealRondaV2 = ocultarRevealRondaV2;
window.inicializarMapaResumenFinalV2 = inicializarMapaResumenFinalV2;
