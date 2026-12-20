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

// Cola serializada (single-flight) para evitar que upserts concurrentes pisen datos más nuevos en Postgres
let _evSyncEnVuelo = false;
window._evSyncEnVuelo = false;
let _evSyncPendiente = null;
let _evSyncPromesaActual = null;

// Función para sincronizar la TOTALIDAD absoluta de la cuenta (Estadísticas + Identidad Visual)
async function sincronizarPerfilSupabase(idUsuario, exp, stats) {
    const idFinal = (idUsuario && idUsuario !== 'guest') ? idUsuario : (typeof obtenerIdNube === 'function' ? obtenerIdNube() : null);
    if (!supabaseClient || !idFinal || !stats) return false;

    const expFinal = Number(exp !== undefined ? exp : (stats.xpTotal || 0)) || 0;
    // 🛡️ Anti-wipe estricto: jamás sobrescribimos la fila remota si la descarga inicial para ESTA cuenta falló o no terminó
    const nubeVerificadaParaEstaCuenta = (window._evNubeDescargada === true && window._evNubeDescargadaId === idFinal);
    if (!nubeVerificadaParaEstaCuenta) {
        console.warn("🛡️ Sincronización omitida: nube aún no verificada para esta cuenta (protección anti-wipe).");
        return false;
    }

    if (_evSyncEnVuelo) {
        _evSyncPendiente = { idUsuario: idFinal, exp: expFinal, stats: { ...stats } };
        if (_evSyncPromesaActual) {
            try { await _evSyncPromesaActual; } catch (_) {}
        }
        return true;
    }
    _evSyncEnVuelo = true;
    window._evSyncEnVuelo = true;
    let syncExitoso = false;

    const ejecutarSync = (async () => {
    try {
        const customNick = getPref('ev_custom_nick', '') || (typeof obtenerNombreDisplay === 'function' ? obtenerNombreDisplay() : '') || 'Jugador';

        // Armamos el paquete masivo con estadísticas y toda la personalización de la carta
        const localId = typeof getUserId === 'function' ? getUserId() : idFinal;
        const dirtyTsLocal = Number(localStorage.getItem('ev_prefs_dirty_ts_' + localId) || 0);
        const prefsTsSync = dirtyTsLocal || Number(localStorage.getItem('ev_prefs_updated_at_' + localId) || 0) || Date.now();
        let vistasLocalSync = [];
        try { vistasLocalSync = JSON.parse(localStorage.getItem('ev_recompensas_vistas_' + localId) || '[]'); } catch (e) {}
        const vistasUnificadas = Array.from(new Set([
            ...(Array.isArray(stats.recompensasVistas) ? stats.recompensasVistas : []),
            ...vistasLocalSync
        ].map(x => String(x || '').replace(/\.png$/i, '.webp')).filter(Boolean)));
        const packBienvenidaSync = Boolean(
            stats.packBienvenidaAbierto ||
            localStorage.getItem('ev_pack_bienvenida_abierto_' + localId)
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
        const formacionSync = localStorage.getItem('ev_once_formacion_' + localId) || stats.onceFormacion || '';

        const datosParaNube = {
            ...stats,
            xpTotal: expFinal,
            onceFormacion: formacionSync,
            ligas5: [...(stats.ligas5 || [])],
            triviasDescubiertas: [...(stats.triviasDescubiertas || [])],
            votosEstadios: [...(stats.votosEstadios || [])],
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
                liga_privada: localStorage.getItem('ev_codigo_liga_amigos') || '',
                prefs_updated_at: prefsTsSync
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
            syncExitoso = true;
            localStorage.setItem('ev_prefs_updated_at_' + localId, String(prefsTsSync));
            // Solo limpiamos la marca pendiente si no hubo otro cambio más nuevo mientras viajaba el request
            const dirtyAhora = Number(localStorage.getItem('ev_prefs_dirty_ts_' + localId) || 0);
            if (!dirtyAhora || dirtyAhora <= prefsTsSync) {
                localStorage.removeItem('ev_prefs_dirty_ts_' + localId);
            }
            console.log("¡Cuenta unificada (Progreso + Avatar + Apodo) guardada con éxito en la nube!");
        }
    } catch (e) {
        console.error("Error aislado al sincronizar perfil:", e);
    } finally {
        _evSyncEnVuelo = false;
        window._evSyncEnVuelo = false;
        _evSyncPromesaActual = null;
        if (_evSyncPendiente) {
            const sig = _evSyncPendiente;
            _evSyncPendiente = null;
            await sincronizarPerfilSupabase(sig.idUsuario, sig.exp, sig.stats);
        }
    }
    return syncExitoso;
    })();
    _evSyncPromesaActual = ejecutarSync;
    return ejecutarSync;
}

// Función para descargar la TOTALIDAD de la cuenta desde la nube
async function cargarProgresoDesdeSupabase() {
    const id = typeof obtenerIdNube === 'function' ? obtenerIdNube() : getUserId();
    if (!supabaseClient || !id) return false;

    try {
        const { data, error } = await supabaseClient
            .from('perfiles')
            .select('experiencia, datos_juego')
            .eq('id_usuario', id);

        if (error) {
            console.error("Error al descargar progreso de la nube:", error);
            return false;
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

                // SP: evitamos tanto la pérdida offline (Copas/H2H que dan SP sin XP) como la duplicación multi-dispositivo tras gastar SP en mejoras
                const sumMejoras = (m) => Object.values(m || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);
                const mejorasLocalTot = sumMejoras(prev.mejorasJugadores);
                const mejorasNubeTot = sumMejoras(dj.mejorasJugadores);
                const copasLocalLen = Array.isArray(prev.copasGanadas) ? prev.copasGanadas.length : 0;
                const copasNubeLen = Array.isArray(dj.copasGanadas) ? dj.copasGanadas.length : 0;
                const duelosLocalTot = Number(prev.duelosGanados || 0);
                const duelosNubeTot = Number(dj.duelosGanados || 0);
                const localAvanzoOffline = (xpLocal > xpNubeMax) || (copasLocalLen > copasNubeLen) || (duelosLocalTot > duelosNubeTot);
                const nubeGastoMejoras = mejorasNubeTot > mejorasLocalTot;
                const spFinal = (localAvanzoOffline && !nubeGastoMejoras)
                    ? Math.max(Number(prev.puntosHabilidad || 0), Number(dj.puntosHabilidad || 0))
                    : (dj.puntosHabilidad !== undefined ? Number(dj.puntosHabilidad) : Number(prev.puntosHabilidad || 0));

                // Racha diaria: conservar el lastLoginDate más reciente para no reiniciar rachas al sincronizar desde un dispositivo offline
                const fechaPrev = String(prev.lastLoginDate || '');
                const fechaNube = String(dj.lastLoginDate || '');
                const usarFechaPrev = Boolean(fechaPrev && (!fechaNube || fechaPrev > fechaNube));
                const lastLoginMerged = usarFechaPrev ? fechaPrev : (fechaNube || fechaPrev);
                const rachaActualMerged = (fechaPrev && fechaNube && fechaPrev === fechaNube)
                    ? Math.max(Number(prev.rachaActual || 0), Number(dj.rachaActual || 0))
                    : (usarFechaPrev ? Number(prev.rachaActual || 1) : Number(dj.rachaActual || prev.rachaActual || 1));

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
                    rachaActual: rachaActualMerged,
                    lastLoginDate: lastLoginMerged,
                    rachaMaxima: Math.max(maxNum('rachaMaxima'), rachaActualMerged),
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
                    votosEstadios: unionSet(prev.votosEstadios, dj.votosEstadios),
                    ligasExploradas: unionSet(prev.ligasExploradas, dj.ligasExploradas),
                    activeDates: unionArr(prev.activeDates, dj.activeDates),
                    premiosReclamados: unionArr(prev.premiosReclamados, dj.premiosReclamados),
                    desafiosCreados: unionArr(prev.desafiosCreados, dj.desafiosCreados).slice(-20),
                    desafiosVistos: unionArr(prev.desafiosVistos, dj.desafiosVistos).slice(-60),
                    desafiosGanadosRegistrados: unionArr(prev.desafiosGanadosRegistrados, dj.desafiosGanadosRegistrados).slice(-60),
                    estadiosVisitados: unionArr(prev.estadiosVisitados, dj.estadiosVisitados),
                    estadiosDeseados: unionArr(prev.estadiosDeseados, dj.estadiosDeseados),
                    mejorRachaCapacidad: Math.max(Number(prev.mejorRachaCapacidad || 0), Number(dj.mejorRachaCapacidad || 0)),
                    dueloCap1v1Ganadas: maxNum('dueloCap1v1Ganadas'),
                    dueloCap1v1Jugadas: maxNum('dueloCap1v1Jugadas'),
                    tiroMasFino: (() => {
                        const a = prev.tiroMasFino, b = dj.tiroMasFino;
                        if (a && typeof a.km === 'number' && b && typeof b.km === 'number') return a.km <= b.km ? a : b;
                        return (a && typeof a.km === 'number') ? a : ((b && typeof b.km === 'number') ? b : null);
                    })(),
                    precisionRegiones: (() => {
                        const out = {};
                        const pa = (prev.precisionRegiones && typeof prev.precisionRegiones === 'object') ? prev.precisionRegiones : {};
                        const pb = (dj.precisionRegiones && typeof dj.precisionRegiones === 'object') ? dj.precisionRegiones : {};
                        ['sud','eur','con','asi','afr'].forEach(k => {
                            const ra = pa[k], rb = pb[k];
                            const na = ra ? Number(ra.n || 0) : 0;
                            const nb = rb ? Number(rb.n || 0) : 0;
                            if (na > 0 || nb > 0) out[k] = na >= nb ? ra : rb;
                        });
                        return out;
                    })(),
                    misionesDiarias: (() => {
                        const ma = prev.misionesDiarias, mb = dj.misionesDiarias;
                        if (!ma && !mb) return null;
                        if (!ma) return mb;
                        if (!mb) return ma;
                        if (ma.fecha !== mb.fecha) return (String(ma.fecha || '') >= String(mb.fecha || '')) ? ma : mb;
                        const prog = { ...(mb.progreso || {}) };
                        Object.keys(ma.progreso || {}).forEach(k => { prog[k] = Math.max(Number(prog[k] || 0), Number(ma.progreso[k] || 0)); });
                        return {
                            fecha: ma.fecha,
                            progreso: prog,
                            reclamadas: Array.from(new Set([...(ma.reclamadas || []), ...(mb.reclamadas || [])])),
                            cofreReclamado: Boolean(ma.cofreReclamado || mb.cofreReclamado)
                        };
                    })(),
                    puntosHabilidad: spFinal,
                    mejorasJugadores: mejorasMerged,
                    copasGanadas: Array.from(copasMap.values())
                };
                window.userStats = userStats;
                if (Array.isArray(userStats.estadiosVisitados) && userStats.estadiosVisitados.length) {
                    localStorage.setItem('ev_estadios_visitados', JSON.stringify(userStats.estadiosVisitados));
                }
                if (Array.isArray(userStats.estadiosDeseados) && userStats.estadiosDeseados.length) {
                    localStorage.setItem('ev_estadios_deseados', JSON.stringify(userStats.estadiosDeseados));
                }

                // Espejar premios reclamados de la nube al almacenamiento local
                (userStats.premiosReclamados || []).forEach(pk => {
                    if (pk) localStorage.setItem(`${pk}_${localKeyId}`, '1');
                });

                if (dj.onceInicial) localStorage.setItem('ev_once_inicial_' + localKeyId, JSON.stringify(dj.onceInicial));
                if (dj.onceCapitan) localStorage.setItem('ev_once_capitan_' + localKeyId, dj.onceCapitan);
                if (dj.onceEscudo) localStorage.setItem('ev_once_escudo_' + localKeyId, dj.onceEscudo);
                if (dj.onceFormacion) localStorage.setItem('ev_once_formacion_' + localKeyId, dj.onceFormacion);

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
                // 🛡️ Si el usuario guardó un cambio local que aún no había llegado a la nube, NO lo pisamos con datos viejos
                if (dj.preferencias) {
                    const p = dj.preferencias;
                    const dirtyTsLocal = Number(localStorage.getItem('ev_prefs_dirty_ts_' + localKeyId) || 0);
                    const cloudPrefsTs = Number(p.prefs_updated_at || 0);
                    const mantenerLocalMasNuevo = (dirtyTsLocal > 0 && dirtyTsLocal >= cloudPrefsTs);

                    if (!mantenerLocalMasNuevo) {
                        const hairLimpio = (!p.avatar_hair || p.avatar_hair === 'short') ? '1.webp' : p.avatar_hair;
                        setPref('ev_user_pos', p.user_pos || 'DT');
                        setPref('ev_card_theme', p.card_theme || 'arg');
                        if (p.custom_nick) setPref('ev_custom_nick', p.custom_nick);
                        setPref('ev_avatar_hair', hairLimpio);
                        localStorage.setItem('ev_avatar_seleccionado_' + localKeyId, hairLimpio);
                        setPref('ev_avatar_shirt', p.with_shirt || p.avatar_shirt || 'solid');
                        setPref('ev_avatar_color', p.avatar_color || '#00e676');
                        setPref('ev_avatar_color2', p.avatar_color2 || '#ffffff');
                        setPref('ev_avatar_num', p.avatar_num || '10');
                        setPref('ev_avatar_logo', p.avatar_logo || 'ev');
                        if (cloudPrefsTs > 0) {
                            localStorage.setItem('ev_prefs_updated_at_' + localKeyId, String(cloudPrefsTs));
                        }
                    } else {
                        console.log("🛡️ Se conservaron las preferencias locales más recientes pendientes de sincronización.");
                    }
                    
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
                votosEstadios: [...(userStats.votosEstadios || [])],
                ligasExploradas: [...(userStats.ligasExploradas || [])]
            }));

            renderizarBotonLogin();
            if (typeof ancestralHeaderNivel === 'function') ancestralHeaderNivel();
            if (typeof actualizarChipsV2HeaderYHome === 'function') actualizarChipsV2HeaderYHome();
            console.log("¡Sincronización completa finalizada! Identidad y progreso restaurados.");
        }
        return true;
    } catch (e) {
        console.error("Error aislado al descargar progreso:", e);
        return false;
    }
}

// Función universal y blindada para mandar puntajes a Supabase (Validación en Servidor)
async function enviarPuntaje(nombreJugador, puntosLogrados, emailJugador, modoJuego) {
    if (!supabaseClient) {
        console.error("No se pudo mandar el puntaje: Supabase no está activo.");
        return false;
    }
    // 🛡️ Blindaje contra bots y sesiones automatizadas (Puppeteer, Selenium, generadores de clips)
    if (typeof navigator !== 'undefined' && (navigator.webdriver || window.__TIKTOK_RECORDER__)) {
        console.warn("🛡️ Sesión automatizada detectada (webdriver/recorder): envío de puntaje omitido.");
        return false;
    }
    if (typeof esRegistroBot === 'function' && esRegistroBot(nombreJugador, puntosLogrados)) {
        console.warn(`🛡️ Intento de registro bot omitido: ${nombreJugador} (${puntosLogrados} pts).`);
        return false;
    }
    try {
        const nombreLimpio = (nombreJugador || '').trim();
        if (!nombreLimpio) return false;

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
            console.warn("Aviso al registrar récord vía RPC:", error.message);
            return false;
        }
        if (data && data.ok === false) {
            console.warn(`🛡️ [${modoJuego}] Registro rechazado por servidor:`, data.accion || data.error || 'rechazado');
            return false;
        }
        console.log(`🏆 [${modoJuego}] Récord validado por el servidor (${puntajeSeguro} pts):`, data?.accion);
        return true;
    } catch (err) {
        console.error("Error inesperado al registrar puntaje:", err);
        return false;
    }
}

// Fichaje blindado de miembro en Liga de Amigos (0 pts, retrocompatible pre/post SQL)
async function ficharMiembroLigaSeguro(nombreLiga, nombreJugador, emailJugador = '', limpiarHuerfanas = false) {
    if (!supabaseClient || !nombreLiga || !nombreJugador) return false;
    const ligaLimpia = String(nombreLiga).trim();
    const nombreLimpio = String(nombreJugador).trim();
    const emailLimpio = String(emailJugador || '').trim();
    if (!ligaLimpia || !nombreLimpio) return false;

    try {
        const { error } = await supabaseClient.rpc('fichar_miembro_liga', {
            p_liga: ligaLimpia,
            p_nombre: nombreLimpio,
            p_email: emailLimpio,
            p_limpiar_huerfanas: Boolean(limpiarHuerfanas)
        });
        if (!error) return true;

        const code = String(error.code || '').toUpperCase();
        const msg = String(error.message || '').toLowerCase();
        const esRpcFaltante = code === 'PGRST202' || code === '42883' ||
            msg.includes('could not find the function') || msg.includes('does not exist');
        if (!esRpcFaltante) {
            console.warn("Aviso al fichar miembro de liga vía RPC:", error.message);
            return false;
        }

        // Fallback retrocompatible únicamente si el SQL aún no fue ejecutado en Supabase
        if (limpiarHuerfanas) {
            try {
                await supabaseClient
                    .from('ranking')
                    .delete()
                    .in('juego', ['guessr_' + ligaLimpia, 'duelo_' + ligaLimpia]);
            } catch (_) {}
        }
        const { data: existente } = await supabaseClient
            .from('ranking')
            .select('nombre')
            .eq('juego', 'duelo_' + ligaLimpia)
            .eq('nombre', nombreLimpio)
            .limit(1);
        if (!existente || existente.length === 0) {
            await supabaseClient
                .from('ranking')
                .insert([
                    { nombre: nombreLimpio, puntaje: 0, email: emailLimpio, juego: 'duelo_' + ligaLimpia }
                ]);
        }
        return true;
    } catch (e) {
        console.warn("Error al fichar miembro de liga:", e);
        return false;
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
// 🟢 PRESENCIA GLOBAL EN LÍNEA (VISIBLE SOLO CON MÁS DE 5 EN LÍNEA)
// ========================================================
const EV_ONLINE_UMBRAL_MIN = 6; // Más de 5 jugadores simultáneos en línea
var _evPresenceGlobalChannel = null;
window._evActividadEstado = {
    online: 0,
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
    const mostrar = online >= EV_ONLINE_UMBRAL_MIN;
    const n = mostrar ? online.toLocaleString('es-AR') : '';

    const pcWrap = document.getElementById('sg2-hub-live-activity');
    const pcTxt = document.getElementById('sg2-hub-live-activity-txt');
    if (pcWrap && pcTxt) {
        if (!mostrar) {
            pcWrap.style.display = 'none';
            pcWrap.classList.remove('is-live');
        } else {
            pcTxt.textContent = `${n} en línea`;
            pcWrap.classList.add('is-live');
            pcWrap.style.display = 'inline-flex';
        }
    }

    const mobWrap = document.getElementById('sg2-mob-live-activity');
    const mobTxt = document.getElementById('sg2-mob-live-activity-txt');
    const mobBar = document.getElementById('sg2-mobile-quick-stats');
    if (mobWrap && mobTxt) {
        if (!mostrar) {
            mobWrap.style.display = 'none';
            mobWrap.classList.remove('is-live');
            if (mobBar) mobBar.classList.remove('has-live');
        } else {
            mobTxt.textContent = `${n} en línea`;
            mobWrap.classList.add('is-live');
            mobWrap.style.display = 'flex';
            if (mobBar) mobBar.classList.add('has-live');
        }
    }
}

function iniciarPresenciaGlobalActividad() {
    if (!supabaseClient || window._evActividadEstado.inicializado) return;
    window._evActividadEstado.inicializado = true;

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
window.ficharMiembroLigaSeguro = ficharMiembroLigaSeguro;
window.registrarUsuarioEnSupabase = registrarUsuarioEnSupabase;
window.inicializarSupabaseSeguro = inicializarSupabaseSeguro;
window.renderizarIndicadorActividadVivo = renderizarIndicadorActividadVivo;
window.iniciarPresenciaGlobalActividad = iniciarPresenciaGlobalActividad;
