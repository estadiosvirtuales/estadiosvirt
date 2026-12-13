// ========================================================
// ☁️ ESTADIOSVIRTUALES.COM - MÓDULO: CONEXIÓN SUPABASE
// ========================================================

// ========================================================
// CONEXIÓN OFICIAL CON SUPABASE (CON BLINDAJE ANTI-CRASH)
// ========================================================
const SUPABASE_URL = "https://prqqhxyajyhrlqynpocd.supabase.co";
const SUPABASE_KEY = "sb_publishable_7bkpzmqDo95a7noCy-JE3A_C1HDVQ22"; 
var supabaseClient = null;
window.supabaseClient = null;



// Memoria global para guardar los promedios de Supabase
var promediosSupabase = {};
window.promediosSupabase = promediosSupabase;
var bloqueasSincronizacionNube = true;
window.bloqueasSincronizacionNube = true;
var _evNubeDescargada = false;
window._evNubeDescargada = false;
var _evNubeDescargadaId = null;
window._evNubeDescargadaId = null;
var guessrHistorialCoordenadas = [];
window.guessrHistorialCoordenadas = guessrHistorialCoordenadas;

// Función para descargar los promedios de la nube
async function cargarPromediosSupabase() {
    if (!supabaseClient) return;
    try {
        const { data, error } = await supabaseClient
            .from('promedios_estadios')
            .select('*');
            
        if (!error && data) {
            data.forEach(row => {
                promediosSupabase[row.estadio] = {
                    promedio: row.promedio_real,
                    total: row.total_votos
                };
            });
            console.log("¡Promedios en vivo cargados desde Supabase!");
        }
    } catch (e) {
        console.error("Error al traer promedios de Supabase:", e);
    }
}

// Función para sincronizar la TOTALIDAD absoluta de la cuenta (Estadísticas + Identidad Visual)
async function sincronizarPerfilSupabase(idUsuario, exp, stats) {
    const idFinal = (idUsuario && idUsuario !== 'guest') ? idUsuario : (typeof obtenerIdNube === 'function' ? obtenerIdNube() : null);
    if (!supabaseClient || !idFinal || !stats) return;

    const expFinal = Number(exp !== undefined ? exp : (stats.xpTotal || 0)) || 0;
    // 🛡️ Anti-wipe: si la descarga inicial desde la nube para ESTA cuenta falló o no terminó y el perfil local está vacío,
    // jamás sobrescribimos la fila remota con 0 XP.
    const nubeVerificadaParaEstaCuenta = (window._evNubeDescargada === true && window._evNubeDescargadaId === idFinal);
    if (!nubeVerificadaParaEstaCuenta && expFinal === 0 && Number(stats.partidasJugadas || 0) === 0 && Number(stats.votosRealizados || 0) === 0) {
        console.warn("🛡️ Sincronización omitida: nube aún no verificada para esta cuenta y perfil local sin progreso (protección anti-wipe).");
        return;
    }

    try {
        const customNick = getPref('ev_custom_nick', '') || (typeof obtenerNombreDisplay === 'function' ? obtenerNombreDisplay() : '') || 'Jugador';

        // Armamos el paquete masivo con estadísticas y toda la personalización de la carta
        const localId = typeof getUserId === 'function' ? getUserId() : idFinal;
        let vistasLocalSync = [];
        try { vistasLocalSync = JSON.parse(localStorage.getItem('ev_recompensas_vistas_' + localId) || '[]'); } catch (e) {}
        const vistasUnificadas = Array.from(new Set([
            ...(Array.isArray(stats.recompensasVistas) ? stats.recompensasVistas : []),
            ...vistasLocalSync
        ].map(x => String(x || '').replace(/\.png$/i, '.webp')).filter(Boolean)));
        const packBienvenidaSync = Boolean(
            stats.packBienvenidaAbierto ||
            localStorage.getItem('ev_pack_bienvenida_abierto_' + localId) ||
            localStorage.getItem('ev_pack_bienvenida_abierto_global')
        );
        const premiosReclamadosSync = Array.from(new Set(
            (Array.isArray(stats.premiosReclamados) ? stats.premiosReclamados : []).filter(Boolean)
        ));
        const desafiosCreadosSync = Array.from(new Set(
            (Array.isArray(stats.desafiosCreados) ? stats.desafiosCreados : []).filter(Boolean)
        )).slice(-20);
        const desafiosVistosSync = Array.from(new Set(
            (Array.isArray(stats.desafiosVistos) ? stats.desafiosVistos : []).filter(Boolean)
        )).slice(-60);
        const desafiosGanadosSync = Array.from(new Set(
            (Array.isArray(stats.desafiosGanadosRegistrados) ? stats.desafiosGanadosRegistrados : []).filter(Boolean)
        )).slice(-60);
        const hairRaw = getPref('ev_avatar_hair', '1.webp');
        const hairSeguro = (!hairRaw || hairRaw === 'short') ? '1.webp' : hairRaw;

        const datosParaNube = {
            ...stats,
            xpTotal: expFinal,
            ligas5: [...(stats.ligas5 || [])],
            triviasDescubiertas: [...(stats.triviasDescubiertas || [])],
            ligasExploradas: [...(stats.ligasExploradas || [])],
            activeDates: Array.isArray(stats.activeDates) ? stats.activeDates : [],
            recompensasVistas: vistasUnificadas,
            premiosReclamados: premiosReclamadosSync,
            desafiosCreados: desafiosCreadosSync,
            desafiosVistos: desafiosVistosSync,
            desafiosGanadosRegistrados: desafiosGanadosSync,
            nivelRecompensaVisto: Math.max(Number(stats.nivelRecompensaVisto || 0), 0),
            packBienvenidaAbierto: packBienvenidaSync,
            
            // Guardamos toda tu identidad estética en la base de datos
            preferencias: {
                user_pos: getPref('ev_user_pos', 'DT'),
                card_theme: getPref('ev_card_theme', 'arg'),
                custom_nick: customNick,
                avatar_hair: hairSeguro,
                avatar_shirt: getPref('ev_avatar_shirt', 'solid'),
                avatar_color: getPref('ev_avatar_color', '#00e676'),
                avatar_color2: getPref('ev_avatar_color2', '#ffffff'),
                avatar_num: getPref('ev_avatar_num', '10'),
                avatar_logo: getPref('ev_avatar_logo', 'ev'),
                liga_privada: localStorage.getItem('ev_codigo_liga_amigos') || ''
            }
        };

        const { error } = await supabaseClient
            .from('perfiles')
            .upsert({ 
                id_usuario: idFinal, 
                experiencia: expFinal,
                datos_juego: datosParaNube, 
                updated_at: new Date()
            }, { onConflict: 'id_usuario' });
            
        if (error) {
            console.error("No se pudo sincronizar el perfil en la nube:", error);
        } else {
            console.log("¡Cuenta unificada (Progreso + Avatar + Apodo) guardada con éxito en la nube!");
        }
    } catch (e) {
        console.error("Error aislado al sincronizar perfil:", e);
    }
}

// Función para descargar la TOTALIDAD de la cuenta desde la nube
async function cargarProgresoDesdeSupabase() {
    const id = typeof obtenerIdNube === 'function' ? obtenerIdNube() : getUserId();
    if (!supabaseClient || !id) return;

    try {
        const { data, error } = await supabaseClient
            .from('perfiles')
            .select('experiencia, datos_juego')
            .eq('id_usuario', id);

        if (error) {
            console.error("Error al descargar progreso de la nube:", error);
            return;
        }

        // Confirmamos respuesta limpia de Supabase para esta cuenta (haya o no fila previa)
        _evNubeDescargada = true;
        window._evNubeDescargada = true;
        _evNubeDescargadaId = id;
        window._evNubeDescargadaId = id;

        if (data && data.length > 0) {
            const perfilNube = data[0];
            const prev = { ...userStats };
            const dj = (perfilNube.datos_juego && typeof perfilNube.datos_juego === 'object') ? perfilNube.datos_juego : null;
            const localKeyId = typeof getUserId === 'function' ? getUserId() : id;

            // 1. Experiencia monotónica: nunca perdemos XP ya ganado ni en local ni en la nube
            const xpLocal = Number(prev.xpTotal || 0);
            const xpNubeCol = Number(perfilNube.experiencia || 0);
            const xpNubeJson = Number((dj && dj.xpTotal) || 0);
            const xpNubeMax = Math.max(xpNubeCol, xpNubeJson);
            const xpFinal = Math.max(xpLocal, xpNubeMax);

            if (dj) {
                const maxNum = (k) => Math.max(Number(prev[k] || 0), Number(dj[k] || 0));
                const anyBool = (k) => Boolean(prev[k] || dj[k]);
                const unionArr = (a, b) => Array.from(new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])].filter(Boolean)));
                const unionSet = (a, b) => new Set([
                    ...(a instanceof Set ? [...a] : (Array.isArray(a) ? a : [])),
                    ...(b instanceof Set ? [...b] : (Array.isArray(b) ? b : []))
                ].filter(Boolean));

                // Mejoras de jugadores: conservar el máximo nivel entrenado de cada carta
                const mejorasMerged = { ...(prev.mejorasJugadores || {}) };
                if (dj.mejorasJugadores && typeof dj.mejorasJugadores === 'object') {
                    Object.keys(dj.mejorasJugadores).forEach(k => {
                        mejorasMerged[k] = Math.max(Number(mejorasMerged[k] || 0), Number(dj.mejorasJugadores[k] || 0));
                    });
                }

                // Copas ganadas: unión deduplicada
                const copasMap = new Map();
                [...(Array.isArray(prev.copasGanadas) ? prev.copasGanadas : []), ...(Array.isArray(dj.copasGanadas) ? dj.copasGanadas : [])].forEach(c => {
                    if (!c) return;
                    const key = `${c.tier || ''}|${c.fecha || ''}|${c.nombre || ''}`;
                    if (!copasMap.has(key)) copasMap.set(key, c);
                });

                // SP: si local avanzó offline en XP respecto a la nube, protegemos el máximo; si nube está al día o adelante, respetamos SP de nube (incluyendo gasto en mejoras)
                const spFinal = (xpLocal > xpNubeMax)
                    ? Math.max(Number(prev.puntosHabilidad || 0), Number(dj.puntosHabilidad || 0))
                    : (dj.puntosHabilidad !== undefined ? Number(dj.puntosHabilidad) : Number(prev.puntosHabilidad || 0));

                const ganadasMerged = maxNum('partidasGanadas');
                const versusMerged = Math.max(maxNum('partidasVersus'), ganadasMerged);
                const maxScoreMerged = Math.min(25000, maxNum('maxScore'));

                userStats = {
                    ...prev,
                    ...dj,
                    xpTotal: xpFinal,
                    primeraVez: false,
                    maxScore: maxScoreMerged,
                    maxScore_facil: Math.min(25000, maxNum('maxScore_facil')),
                    maxScore_medio: Math.min(25000, maxNum('maxScore_medio')),
                    maxScore_dificil: Math.min(25000, maxNum('maxScore_dificil')),
                    partidasJugadas: maxNum('partidasJugadas'),
                    partidasVersus: versusMerged,
                    partidasGanadas: ganadasMerged,
                    votosRealizados: maxNum('votosRealizados'),
                    triviasVistas: maxNum('triviasVistas'),
                    vuelosAleatorios: maxNum('vuelosAleatorios'),
                    sesionesTotal: maxNum('sesionesTotal'),
                    rachaMaxima: maxNum('rachaMaxima'),
                    duelosGanados: maxNum('duelosGanados'),
                    duelosJugados: maxNum('duelosJugados'),
                    duelosEmpatados: maxNum('duelosEmpatados'),
                    duelosPerdidos: maxNum('duelosPerdidos'),
                    partidas_capacidad: maxNum('partidas_capacidad'),
                    partidas_antiguedad: maxNum('partidas_antiguedad'),
                    medallaLocalista: anyBool('medallaLocalista'),
                    guessrPerfecto: anyBool('guessrPerfecto'),
                    guessrUnKm: anyBool('guessrUnKm'),
                    topRanking: anyBool('topRanking'),
                    ordenPerfecto: anyBool('ordenPerfecto'),
                    scoreMayor20000: anyBool('scoreMayor20000'),
                    scoreMayor10000: anyBool('scoreMayor10000'),
                    votadoTodosEstilos: anyBool('votadoTodosEstilos'),
                    nickPersonalizado: anyBool('nickPersonalizado'),
                    ordenSinFallar: anyBool('ordenSinFallar'),
                    ligas5: unionSet(prev.ligas5, dj.ligas5),
                    triviasDescubiertas: unionSet(prev.triviasDescubiertas, dj.triviasDescubiertas),
                    ligasExploradas: unionSet(prev.ligasExploradas, dj.ligasExploradas),
                    activeDates: unionArr(prev.activeDates, dj.activeDates),
                    premiosReclamados: unionArr(prev.premiosReclamados, dj.premiosReclamados),
                    desafiosCreados: unionArr(prev.desafiosCreados, dj.desafiosCreados).slice(-20),
                    desafiosVistos: unionArr(prev.desafiosVistos, dj.desafiosVistos).slice(-60),
                    desafiosGanadosRegistrados: unionArr(prev.desafiosGanadosRegistrados, dj.desafiosGanadosRegistrados).slice(-60),
                    puntosHabilidad: spFinal,
                    mejorasJugadores: mejorasMerged,
                    copasGanadas: Array.from(copasMap.values())
                };
                window.userStats = userStats;

                // Espejar premios reclamados de la nube al almacenamiento local
                (userStats.premiosReclamados || []).forEach(pk => {
                    if (pk) localStorage.setItem(`${pk}_${localKeyId}`, '1');
                });

                if (dj.onceInicial) localStorage.setItem('ev_once_inicial_' + localKeyId, JSON.stringify(dj.onceInicial));
                if (dj.onceCapitan) localStorage.setItem('ev_once_capitan_' + localKeyId, dj.onceCapitan);
                if (dj.onceEscudo) localStorage.setItem('ev_once_escudo_' + localKeyId, dj.onceEscudo);

                // 🛡️ Sincronizar recompensas ya vistas y sobre de bienvenida desde la nube (nunca reabrir desde Nivel 1)
                const nivelRestaurado = calcularNivelIdx(userStats.xpTotal || 0);
                userStats.nivelActual = nivelRestaurado;
                userStats.nivelRecompensaVisto = Math.max(
                    Number(dj.nivelRecompensaVisto || 0),
                    Number(prev.nivelRecompensaVisto || 0),
                    nivelRestaurado
                );
                let vistasLocal = [];
                try { vistasLocal = JSON.parse(localStorage.getItem('ev_recompensas_vistas_' + localKeyId) || '[]'); } catch (e) {}
                const vistasNube = Array.isArray(dj.recompensasVistas) ? dj.recompensasVistas : [];
                const vistasAuto = (typeof AVATARES_LISTA !== 'undefined')
                    ? AVATARES_LISTA.filter(a => a.nivel > 0 && a.nivel <= userStats.nivelRecompensaVisto).map(a => a.id)
                    : [];
                const vistasMerged = Array.from(new Set([...vistasLocal, ...vistasNube, ...vistasAuto].map(x => String(x || '').replace(/\.png$/i, '.webp')).filter(Boolean)));
                userStats.recompensasVistas = vistasMerged;
                localStorage.setItem('ev_recompensas_vistas_' + localKeyId, JSON.stringify(vistasMerged));

                if (dj.packBienvenidaAbierto || prev.packBienvenidaAbierto || nivelRestaurado >= 1 || (dj.preferencias && dj.preferencias.avatar_hair && dj.preferencias.avatar_hair !== 'short')) {
                    userStats.packBienvenidaAbierto = true;
                    localStorage.setItem('ev_pack_bienvenida_abierto_' + localKeyId, 'true');
                    localStorage.setItem('ev_pack_bienvenida_abierto_global', 'true');
                }
                procesarRachaDiaria();

                // 2. Restauramos toda tu personalización visual en el dispositivo
                if (dj.preferencias) {
                    const p = dj.preferencias;
                    const hairLimpio = (!p.avatar_hair || p.avatar_hair === 'short') ? '1.webp' : p.avatar_hair;
                    setPref('ev_user_pos', p.user_pos || 'DT');
                    setPref('ev_card_theme', p.card_theme || 'arg');
                    if (p.custom_nick) setPref('ev_custom_nick', p.custom_nick);
                    setPref('ev_avatar_hair', hairLimpio);
                    setPref('ev_avatar_shirt', p.with_shirt || p.avatar_shirt || 'solid');
                    setPref('ev_avatar_color', p.avatar_color || '#00e676');
                    setPref('ev_avatar_color2', p.avatar_color2 || '#ffffff');
                    setPref('ev_avatar_num', p.avatar_num || '10');
                    setPref('ev_avatar_logo', p.avatar_logo || 'ev');
                    
                    // 🛡️ Restauramos la memoria de la liga al volver a entrar
                    if (p.liga_privada) {
                        localStorage.setItem('ev_codigo_liga_amigos', p.liga_privada);
                    }
                }
            } else {
                userStats.xpTotal = xpFinal;
                userStats.nivelActual = calcularNivelIdx(xpFinal);
                userStats.primeraVez = false;
                window.userStats = userStats;
            }

            // Guardamos localmente bajo la clave real del usuario (`getUserId()`) para persistir en recargas
            localStorage.setItem('ev_user_stats_' + localKeyId, JSON.stringify({
                ...userStats,
                ligas5: [...(userStats.ligas5 || [])],
                triviasDescubiertas: [...(userStats.triviasDescubiertas || [])],
                ligasExploradas: [...(userStats.ligasExploradas || [])]
            }));

            renderizarBotonLogin();
            if (typeof ancestralHeaderNivel === 'function') ancestralHeaderNivel();
            if (typeof actualizarChipsV2HeaderYHome === 'function') actualizarChipsV2HeaderYHome();
            console.log("¡Sincronización completa finalizada! Identidad y progreso restaurados.");
        }
    } catch (e) {
        console.error("Error aislado al descargar progreso:", e);
    }
}

// Función universal y blindada para mandar puntajes a Supabase (Validación en Servidor)
async function enviarPuntaje(nombreJugador, puntosLogrados, emailJugador, modoJuego) {
    if (!supabaseClient) {
        console.error("No se pudo mandar el puntaje: Supabase no está activo.");
        return;
    }
    // 🛡️ Blindaje contra bots y sesiones automatizadas (Puppeteer, Selenium, generadores de clips)
    if (typeof navigator !== 'undefined' && (navigator.webdriver || window.__TIKTOK_RECORDER__)) {
        console.warn("🛡️ Sesión automatizada detectada (webdriver/recorder): envío de puntaje omitido.");
        return;
    }
    if (typeof esRegistroBot === 'function' && esRegistroBot(nombreJugador, puntosLogrados)) {
        console.warn(`🛡️ Intento de registro bot omitido: ${nombreJugador} (${puntosLogrados} pts).`);
        return;
    }
    try {
        const nombreLimpio = (nombreJugador || '').trim();
        if (!nombreLimpio) return;

        // 🛡️ Filtro local preventivo (0 a 25.000)
        const puntajeSeguro = Math.min(25000, Math.max(0, parseInt(puntosLogrados) || 0));
        const emailLimpio = (emailJugador || '').trim();

        // 1. Envío blindado mediante la función RPC de Postgres
        const { data, error } = await supabaseClient.rpc('registrar_record_partida', {
            p_nombre: nombreLimpio,
            p_puntaje: puntajeSeguro,
            p_email: emailLimpio,
            p_juego: modoJuego
        });

        if (error) {
            console.warn("Aviso al registrar récord vía RPC, intentando fallback seguro:", error.message);
            // Fallback directo sujeto a la restricción CHECK de Postgres
            await supabaseClient.from('ranking').insert([
                { nombre: nombreLimpio, puntaje: puntajeSeguro, email: emailLimpio || null, juego: modoJuego }
            ]);
        } else {
            console.log(`🏆 [${modoJuego}] Récord validado por el servidor (${puntajeSeguro} pts):`, data?.accion);
        }
    } catch (err) {
        console.error("Error inesperado al registrar puntaje:", err);
    }
}

async function registrarUsuarioEnSupabase(user) {
    if (!supabaseClient) return;
    try {
        const { error } = await supabaseClient
            .rpc('registrar_usuario', {
                p_id_usuario: user.id,
                p_nombre: user.name,
                p_email: user.email || '',
                p_picture: user.picture || ''
            });

        if (error) {
            console.error("🚨 Error en el canal seguro de usuarios:", error.message);
        } else {
            console.log("👤 Usuario registrado/actualizado con éxito.");
        }
    } catch (e) {
        console.error("Error de red en registrarUsuarioEnSupabase:", e);
    }
}

// ========================================================
// 🟢 PRESENCIA GLOBAL Y ACTIVIDAD DINÁMICA (UMBRAL INTELIGENTE)
// ========================================================
const EV_ONLINE_UMBRAL_MIN = 5;
var _evPresenceGlobalChannel = null;
var _evActividadRefreshTimer = null;
window._evActividadEstado = {
    online: 0,
    activosHoy: 0,
    activosSemana: 0,
    inicializado: false
};

function _obtenerClaveSesionPresencia() {
    let k = '';
    try { k = sessionStorage.getItem('ev_global_pres_key') || ''; } catch (_) {}
    if (!k) {
        k = 'tab_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
        try { sessionStorage.setItem('ev_global_pres_key', k); } catch (_) {}
    }
    return k;
}

function renderizarIndicadorActividadVivo() {
    const st = window._evActividadEstado || {};
    const online = Number(st.online || 0);
    const activosHoy = Number(st.activosHoy || 0);
    const activosSemana = Number(st.activosSemana || 0);

    let textoPc = '';
    let textoMob = '';
    let esOnlineVivo = false;

    if (online >= EV_ONLINE_UMBRAL_MIN) {
        const n = online.toLocaleString('es-AR');
        textoPc = `${n} en línea ahora`;
        textoMob = `${n} en línea`;
        esOnlineVivo = true;
    } else if (activosHoy >= EV_ONLINE_UMBRAL_MIN) {
        const n = activosHoy.toLocaleString('es-AR');
        textoPc = `${n} jugadores hoy`;
        textoMob = `${n} hoy`;
    } else if (activosSemana >= 10) {
        const n = activosSemana.toLocaleString('es-AR');
        textoPc = `${n} jugadores esta semana`;
        textoMob = `${n} esta sem.`;
    }

    const pcWrap = document.getElementById('sg2-hub-live-activity');
    const pcTxt = document.getElementById('sg2-hub-live-activity-txt');
    if (pcWrap && pcTxt) {
        if (!textoPc) {
            pcWrap.style.display = 'none';
        } else {
            pcTxt.textContent = textoPc;
            pcWrap.classList.toggle('is-live', esOnlineVivo);
            pcWrap.style.display = 'inline-flex';
        }
    }

    const mobWrap = document.getElementById('sg2-mob-live-activity');
    const mobTxt = document.getElementById('sg2-mob-live-activity-txt');
    const mobBar = document.getElementById('sg2-mobile-quick-stats');
    if (mobWrap && mobTxt) {
        if (!textoMob) {
            mobWrap.style.display = 'none';
            if (mobBar) mobBar.classList.remove('has-live');
        } else {
            mobTxt.textContent = textoMob;
            mobWrap.classList.toggle('is-live', esOnlineVivo);
            mobWrap.style.display = 'flex';
            if (mobBar) mobBar.classList.add('has-live');
        }
    }
}

async function actualizarContadoresActividadSupabase() {
    if (!supabaseClient) return;
    try {
        const argDate = (typeof obtenerFechaArgentina === 'function')
            ? obtenerFechaArgentina(0)
            : new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);
        const startTodayIso = new Date(argDate + 'T00:00:00-03:00').toISOString();
        const weekAgoIso = new Date(Date.now() - 7 * 86400 * 1000).toISOString();

        const [resHoy, resSem] = await Promise.all([
            supabaseClient
                .from('perfiles')
                .select('id_usuario', { count: 'exact', head: true })
                .gte('updated_at', startTodayIso),
            supabaseClient
                .from('perfiles')
                .select('id_usuario', { count: 'exact', head: true })
                .gte('updated_at', weekAgoIso)
        ]);

        if (!resHoy.error && typeof resHoy.count === 'number') {
            window._evActividadEstado.activosHoy = resHoy.count;
        }
        if (!resSem.error && typeof resSem.count === 'number') {
            window._evActividadEstado.activosSemana = resSem.count;
        }
        renderizarIndicadorActividadVivo();
    } catch (_) {}
}

function iniciarPresenciaGlobalActividad() {
    if (!supabaseClient || window._evActividadEstado.inicializado) return;
    window._evActividadEstado.inicializado = true;

    actualizarContadoresActividadSupabase();
    if (_evActividadRefreshTimer) clearInterval(_evActividadRefreshTimer);
    _evActividadRefreshTimer = setInterval(() => {
        if (!document.hidden) actualizarContadoresActividadSupabase();
    }, 180000);

    try {
        const tabKey = _obtenerClaveSesionPresencia();
        _evPresenceGlobalChannel = supabaseClient.channel('ev_global_presence_v1', {
            config: { presence: { key: tabKey } }
        });

        _evPresenceGlobalChannel
            .on('presence', { event: 'sync' }, () => {
                try {
                    const state = _evPresenceGlobalChannel.presenceState() || {};
                    window._evActividadEstado.online = Object.keys(state).length;
                    renderizarIndicadorActividadVivo();
                } catch (_) {}
            })
            .subscribe(async (status) => {
                if (status === 'SUBSCRIBED') {
                    try {
                        await _evPresenceGlobalChannel.track({ t: Date.now() });
                    } catch (_) {}
                }
            });

        window.addEventListener('pagehide', () => {
            try {
                if (_evPresenceGlobalChannel) _evPresenceGlobalChannel.untrack();
            } catch (_) {}
        });
    } catch (_) {}
}

async function inicializarSupabaseSeguro() {
    let intentos = 0;
    while (!window.supabase && intentos < 15) {
        await new Promise(r => setTimeout(r, 200)); // Espera 200ms por intento
        intentos++;
    }
    
    if (window.supabase && typeof window.supabase.createClient === 'function') {
        supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
        window.supabaseClient = supabaseClient;
        console.log("¡Supabase inicializado de forma segura y listo!");
        iniciarPresenciaGlobalActividad();
    } else {
        console.warn("Supabase no cargó después de 3 segundos. El juego seguirá en modo offline.");
    }
}


// Exposición global explícita
window.SUPABASE_URL = SUPABASE_URL;
window.SUPABASE_KEY = SUPABASE_KEY;
window.cargarPromediosSupabase = cargarPromediosSupabase;
window.sincronizarPerfilSupabase = sincronizarPerfilSupabase;
window.cargarProgresoDesdeSupabase = cargarProgresoDesdeSupabase;
window.enviarPuntaje = enviarPuntaje;
window.registrarUsuarioEnSupabase = registrarUsuarioEnSupabase;
window.inicializarSupabaseSeguro = inicializarSupabaseSeguro;
window.renderizarIndicadorActividadVivo = renderizarIndicadorActividadVivo;
window.iniciarPresenciaGlobalActividad = iniciarPresenciaGlobalActividad;
