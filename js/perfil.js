// =============================================================================
// 👤 ESTADIOS VIRTUALES - MÓDULO PERFIL DE USUARIO, CARTAS FUT, SOBRES Y LOGROS
// =============================================================================
// Contenido:
// - Generador de Avatares HTML y Diccionario Oficial de Futbolistas (AVATARES_LISTA)
// - Temas visuales de Carta FUT (TEMAS_LISTA: Argentina, Brasil, Alemania, etc.)
// - Inspección de perfiles de otros jugadores de la comunidad
// - Apertura de sobres de bienvenida y recompensas por subir de nivel
// - Selector interactivo de avatares y posición táctica en cancha del usuario
// - Modal de Perfil completo, edición de apodo único y guardado seguro en Supabase
// - Vitrina de Logros con niveles (Común, Raro, Épico) y barras de progreso
// - Exportador viral de Carta FUT 9:16 con código QR de desafío
// =============================================================================

var formacionTacticaActual = '4-3-3';
var nodoPosicionSeleccionadoIdx = null;
window.cacheAvataresUsuarios = window.cacheAvataresUsuarios || {};
var cacheAvataresUsuarios = window.cacheAvataresUsuarios;
window.cacheAvataresNivel = window.cacheAvataresNivel || {};
var cacheAvataresNivel = window.cacheAvataresNivel;


// --- Acceso privado por hash irreversible (cero datos personales en código) ---
const _EV_ACCESO_DIGEST = 'aca1bc5b2273f2cdd5b5ae3bdbd8b623';
function _evDigestCuenta(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (!s) return '';
    const salts = ['ev::a1::7c9e', 'ev::b2::4f11', 'ev::c3::90d4', 'ev::d4::2e8b'];
    return salts.map((salt, idx) => {
        const str = salt + '|' + s + '|' + (idx * 31 + 17);
        let h = (0x811c9dc5 ^ (idx * 0x9e3779b9)) >>> 0;
        for (let i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 0x01000193) >>> 0;
            h ^= h >>> 13;
        }
        h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
        h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
        return ((h ^ (h >>> 16)) >>> 0).toString(16).padStart(8, '0');
    }).join('');
}

function esCuentaEspecialActiva() {
    try {
        const u = (typeof obtenerUsuarioLogueado === 'function') ? obtenerUsuarioLogueado() : null;
        if (!u || !u.email) return false;
        return _evDigestCuenta(u.email) === _EV_ACCESO_DIGEST;
    } catch (e) {
        return false;
    }
}
window.esCuentaEspecialActiva = esCuentaEspecialActiva;

function esAvatarExclusivo(id) {
    if (!id || typeof AVATARES_LISTA === 'undefined') return false;
    const cleanId = String(id).replace(/\.png$/i, '.webp').trim().toLowerCase();
    const item = AVATARES_LISTA.find(a => a.id.toLowerCase() === cleanId);
    return !!(item && item.exclusivo);
}
window.esAvatarExclusivo = esAvatarExclusivo;

function obtenerAvataresVisibles() {
    if (typeof AVATARES_LISTA === 'undefined') return [];
    const permitido = esCuentaEspecialActiva();
    return AVATARES_LISTA.filter(a => !a.exclusivo || permitido);
}
window.obtenerAvataresVisibles = obtenerAvataresVisibles;

function obtenerTemasVisibles() {
    if (typeof TEMAS_LISTA === 'undefined') return [];
    const permitido = esCuentaEspecialActiva();
    return TEMAS_LISTA.filter(t => !t.exclusivo || permitido);
}
window.obtenerTemasVisibles = obtenerTemasVisibles;

// --- Generador de Avatares HTML ---

function normalizarAvatarId(raw) {
    let imgNombre = String(raw || '').trim().replace(/\.png$/i, '.webp');
    if (!imgNombre || imgNombre === 'short' || imgNombre === 'short.webp' || imgNombre === 'ponytail' || imgNombre === 'ponytail.webp') {
        return '1.webp';
    }
    if (!imgNombre.includes('.')) imgNombre += '.webp';
    if (typeof AVATARES_LISTA !== 'undefined' && Array.isArray(AVATARES_LISTA) && AVATARES_LISTA.length > 0) {
        const encontrado = AVATARES_LISTA.find(a => a.id.toLowerCase() === imgNombre.toLowerCase());
        return encontrado ? encontrado.id : '1.webp';
    }
    return imgNombre;
}

function esAvatarBloqueado(avatarImg, nivelOverride = null) {
    const imgNombre = normalizarAvatarId(avatarImg);
    if (esAvatarExclusivo(imgNombre)) {
        if (nivelOverride !== null && nivelOverride !== undefined) return false;
        return !esCuentaEspecialActiva();
    }
    const nivelReq = obtenerNivelAvatar(imgNombre);
    const nivelReal = (nivelOverride !== null && nivelOverride !== undefined && !isNaN(Number(nivelOverride)))
        ? Number(nivelOverride)
        : ((typeof userStats !== 'undefined' && userStats.nivelActual !== undefined) ? userStats.nivelActual : 0);
    return nivelReal < nivelReq;
}

function generarAvatarHTML(avatarImg, forzarDesbloqueado = false, nivelOverride = null) {
    // Blindaje: migra .png o defaults viejos ('short', 'ponytail', vacíos) a un .webp válido
    const imgNombre = normalizarAvatarId(avatarImg);
    const nivelReq = obtenerNivelAvatar(imgNombre);
    const estaBloqueado = !forzarDesbloqueado && esAvatarBloqueado(imgNombre, nivelOverride);

    if (estaBloqueado) {
        return `
        <div class="ac-avatar-full is-locked">
            <img src="${imgNombre}?v=20261224_2" class="ac-avatar-img-full avatar-locked-blur" alt="Avatar bloqueado">
            <div class="avatar-card-lock-badge">
                <i class="ph-fill ph-lock-key"></i>
                <span>NIVEL ${nivelReq}</span>
            </div>
        </div>`;
    }
    
    return `<div class="ac-avatar-full"><img src="${imgNombre}?v=20261224_2" class="ac-avatar-img-full" alt="Avatar"></div>`;
}

// 📚 Módulo de Catálogo, Tarjetas y Ligas migrado a: js/catalogo.js
const todosLosGids=["0","861264971","554922783","88250864","2013531070","165565330","96716546","58862486","304687071","879164460","1616215119","1916896887","120485921","450128934"];
// 🌍 Variables de StadiumGuessr y Multijugador migradas a: js/guessr.js
var pendingScore = window.pendingScore || null, pendingScoreType = window.pendingScoreType || null;


// --- Avatares para Rankings e Inspección de Rivales ---

function obtenerAvatarParaUsuario(nombre) {
    const n = (nombre || '').trim();
    if (!n) return '1.webp';
    const nLower = n.toLowerCase();

    const u = obtenerUsuarioLogueado();
    const miNickPref = (getPref('ev_custom_nick', '') || '').trim().toLowerCase();
    const miNombreGoogle = (u && u.name ? u.name.split(' ')[0] : '').trim().toLowerCase();
    const miNombre = miNickPref || miNombreGoogle;
    if ((miNombre && nLower === miNombre) || (miNickPref && nLower === miNickPref) || nLower === 'vos' || nLower === 'invitado') {
        return normalizarAvatarId(getPref('ev_avatar_hair', '1.webp'));
    }

    const cache = window.cacheAvataresUsuarios || cacheAvataresUsuarios;
    if (cache && cache[nLower]) {
        return normalizarAvatarId(cache[nLower]);
    }

    // Sin perfil personalizado en la nube -> silueta bloqueada de Messi (1.webp)
    return '1.webp';
}

function esAvatarBloqueadoParaUsuario(nombre, avatarDirecto = null, nivelDirecto = null) {
    const n = (nombre || '').trim();
    const nLower = n.toLowerCase();
    const avatarImg = avatarDirecto ? normalizarAvatarId(avatarDirecto) : obtenerAvatarParaUsuario(n);

    if (nivelDirecto !== null && nivelDirecto !== undefined && !isNaN(Number(nivelDirecto))) {
        return esAvatarBloqueado(avatarImg, Number(nivelDirecto));
    }

    const u = obtenerUsuarioLogueado();
    const miNickPref = (getPref('ev_custom_nick', '') || '').trim().toLowerCase();
    const miNombreGoogle = (u && u.name ? u.name.split(' ')[0] : '').trim().toLowerCase();
    const miNombre = miNickPref || miNombreGoogle;
    if ((miNombre && nLower === miNombre) || (miNickPref && nLower === miNickPref) || nLower === 'vos' || nLower === 'invitado') {
        return esAvatarBloqueado(avatarImg);
    }

    const cacheNiv = window.cacheAvataresNivel || cacheAvataresNivel;
    if (cacheNiv && cacheNiv[nLower] !== undefined) {
        return esAvatarBloqueado(avatarImg, cacheNiv[nLower]);
    }

    // Si no tiene nivel en caché (sin perfil en la nube), validar contra nivel 0 -> 1.webp queda bloqueado con candado
    return esAvatarBloqueado(avatarImg, 0);
}

function obtenerAvatarCirculoHTML(nombreJugador, avatarDirecto = null, nivelDirecto = null) {
    const n = (nombreJugador || '').trim();
    const avatarImg = avatarDirecto ? normalizarAvatarId(avatarDirecto) : obtenerAvatarParaUsuario(n);
    const bloqueado = esAvatarBloqueadoParaUsuario(n, avatarImg, nivelDirecto);
    const dataKey = sanitizarHTML(n.toLowerCase());
    const lockHTML = bloqueado
        ? '<span class="mini-avatar-lock-overlay" aria-hidden="true"><i class="ph-fill ph-lock-key"></i></span>'
        : '';
    return `<div class="ranking-avatar-circle${bloqueado ? ' is-avatar-locked' : ''}" data-avatar-user="${dataKey}" title="${sanitizarHTML(nombreJugador)}"><div class="ranking-avatar-inner">${generarAvatarHTML(avatarImg, true)}</div>${lockHTML}</div>`;
}

window.cerrarModalInspeccionarRival = function() {
    const m = document.getElementById('inspect-profile-modal');
    if (m) m.style.display = 'none';
};

// 👥 Invitaciones y enlaces de Mini Ligas de Amigos migrados a: js/guessr.js

window.tabInspectActual = 'perfil';

window.cambiarTabInspeccionar = function(nuevaTab) {
    window.tabInspectActual = nuevaTab;
    if (typeof reproducirSonido === 'function') {
        try { reproducirSonido('click'); } catch(e) {}
    }
    if (window.datosUltimoRivalInspeccionado) {
        renderizarModalInspeccion(window.datosUltimoRivalInspeccionado);
    }
};

window.inspeccionarPerfilRival = async function(nombreRival) {
    const n = (nombreRival || '').trim();
    if (!n || n.toLowerCase() === 'anónimo') return;

    window.tabInspectActual = 'perfil';

    const modal = document.getElementById('inspect-profile-modal');
    const body = document.getElementById('inspect-profile-body');
    if (!modal || !body) return;

    body.innerHTML = `
        <div style="text-align:center; padding:40px 20px; color:var(--text-muted);">
            <i class="ph-duotone ph-circle-notch" style="font-size:2.2rem; color:var(--accent-color); animation:spinSlow 1s linear infinite;"></i>
            <p style="margin-top:12px; font-size:0.85rem; font-weight:700;">Cargando perfil de ${sanitizarHTML(n)}...</p>
        </div>
    `;
    modal.style.zIndex = '10058';
    modal.style.display = 'flex';

    let datosRival = {
        custom_nick: n,
        card_theme: 'arg',
        avatar_hair: obtenerAvatarParaUsuario(n),
        user_pos: 'DC',
        avatar_logo: 'ev',
        xpTotal: 0,
        nivelActual: 0,
        ovr: 60,
        rachaActual: 1,
        partidasGanadas: 0,
        partidasVersus: 0,
        votosRealizados: 0,
        triviasVistas: 0,
        partidasJugadas: 0,
        puntajeMaxGuessr: 0,
        onceInicial: null,
        onceCapitan: null,
        onceEscudo: 'ev',
        onceFormacion: '4-3-3',
        mejorasJugadores: {}
    };

    if (typeof supabaseClient !== 'undefined' && supabaseClient) {
        try {
            let encontrado = null;

            // 1. ⚡ Búsqueda directa en base de datos por apodo (ordenada por mayor XP / más reciente para consistencia con rankings)
            try {
                const { data: directos } = await supabaseClient
                    .from('perfiles')
                    .select('experiencia, updated_at, datos_juego')
                    .filter('datos_juego->preferencias->>custom_nick', 'ilike', n.trim())
                    .order('experiencia', { ascending: false })
                    .order('updated_at', { ascending: false })
                    .limit(10);
                if (directos && directos.length > 0) {
                    encontrado = directos.find(p => {
                        const nickDb = (p.datos_juego?.preferencias?.custom_nick || '').trim().toLowerCase();
                        return nickDb === n.toLowerCase();
                    }) || null;
                }
            } catch (eDir) {}

            // 2. Fallback de exploración en memoria si el filtro directo no coincidió
            if (!encontrado) {
                const { data: perfiles } = await supabaseClient
                    .from('perfiles')
                    .select('experiencia, updated_at, datos_juego')
                    .order('experiencia', { ascending: false })
                    .order('updated_at', { ascending: false })
                    .limit(1000);

                if (perfiles && perfiles.length > 0) {
                    encontrado = perfiles.find(p => {
                        const nick = p.datos_juego?.preferencias?.custom_nick;
                        return nick && nick.trim().toLowerCase() === n.toLowerCase();
                    });
                }
            }

            if (encontrado) {
                const dj = encontrado.datos_juego || {};
                const pref = dj.preferencias || {};
                datosRival.xpTotal = encontrado.experiencia || dj.xpTotal || 0;
                datosRival.nivelActual = calcularNivelIdx(datosRival.xpTotal);
                datosRival.ovr = NIVELES[datosRival.nivelActual]?.ovr || 60;
                datosRival.card_theme = pref.card_theme || 'arg';
                datosRival.avatar_hair = normalizarAvatarId(pref.avatar_hair);
                datosRival.user_pos = pref.user_pos || 'DC';
                datosRival.avatar_logo = pref.avatar_logo || 'ev';
                // Sincronizar caché y cualquier avatar visible en rankings abiertos
                const cache = window.cacheAvataresUsuarios || cacheAvataresUsuarios;
                if (cache) cache[n.toLowerCase()] = datosRival.avatar_hair;
                const cacheNiv = window.cacheAvataresNivel || cacheAvataresNivel;
                if (cacheNiv) cacheNiv[n.toLowerCase()] = datosRival.nivelActual;
                const estaBloqRival = esAvatarBloqueado(datosRival.avatar_hair, datosRival.nivelActual);
                try {
                    document.querySelectorAll('.ranking-avatar-circle[data-avatar-user], .sg2-rank-av[data-avatar-user]').forEach(el => {
                        if ((el.getAttribute('data-avatar-user') || '').toLowerCase() === n.toLowerCase()) {
                            const img = el.querySelector('img');
                            if (img) img.setAttribute('src', datosRival.avatar_hair);
                            el.classList.toggle('is-avatar-locked', estaBloqRival);
                            let ov = el.querySelector('.mini-avatar-lock-overlay');
                            if (estaBloqRival && !ov) {
                                ov = document.createElement('span');
                                ov.className = 'mini-avatar-lock-overlay';
                                ov.setAttribute('aria-hidden', 'true');
                                ov.innerHTML = '<i class="ph-fill ph-lock-key"></i>';
                                el.appendChild(ov);
                            } else if (!estaBloqRival && ov) {
                                ov.remove();
                            }
                        }
                    });
                } catch (_) {}
                datosRival.rachaActual = dj.rachaActual || 1;
                datosRival.partidasGanadas = dj.partidasGanadas || 0;
                datosRival.partidasVersus = dj.partidasVersus || dj.partidasJugadas1v1 || 0;
                datosRival.votosRealizados = dj.votosRealizados || 0;
                datosRival.triviasVistas = dj.triviasVistas || 0;
                datosRival.partidasJugadas = dj.partidasJugadas || 0;
                datosRival.puntajeMaxGuessr = dj.maxScore || dj.recordPuntaje || dj.mejorPuntaje || dj.puntajeMax || dj.stats?.maxScore || 0;
                // 👥 Descarga de su Once Inicial real
                datosRival.onceInicial = dj.onceInicial || null;
                datosRival.onceCapitan = dj.onceCapitan || null;
                datosRival.onceEscudo = dj.onceEscudo || pref.avatar_logo || 'ev';
                datosRival.onceFormacion = dj.onceFormacion || pref.once_formacion || dj.formacionOnceActual || '4-3-3';
                datosRival.mejorasJugadores = dj.mejorasJugadores || {};
            }

            // 🎯 Verdad única: consultamos las estadísticas oficiales de 1v1 en Supabase
            let victoriasReales = null;
            let derrotasReales = null;
            try {
                const [resWins, resLosses] = await Promise.all([
                    supabaseClient.from('victorias_versus').select('*', { count: 'exact', head: true }).ilike('nombre', n),
                    supabaseClient.from('derrotas_versus').select('*', { count: 'exact', head: true }).ilike('nombre', n)
                ]);
                victoriasReales = resWins ? resWins.count : null;
                derrotasReales = resLosses ? resLosses.count : null;
            } catch (errWins) {
                console.warn("Aviso al consultar balance 1v1 oficial:", errWins);
            }

            if (victoriasReales !== null && victoriasReales !== undefined) {
                datosRival.partidasGanadas = victoriasReales;
            }

            const sumaPartidasOficiales = ((victoriasReales || 0) + (derrotasReales || 0));
            datosRival.partidasVersus = Math.max(
                datosRival.partidasVersus || 0,
                sumaPartidasOficiales,
                datosRival.partidasGanadas || 0
            );

            const uActual = obtenerUsuarioLogueado();
            const miNickActual = (getPref('ev_custom_nick', '') || (uActual ? uActual.name.split(' ')[0] : '')).trim().toLowerCase();
            if (n.toLowerCase() === miNickActual) {
                let huboCambioStats = false;
                if (victoriasReales !== null && victoriasReales !== undefined && (userStats.partidasGanadas || 0) < victoriasReales) {
                    userStats.partidasGanadas = victoriasReales;
                    huboCambioStats = true;
                }
                const minVersusReales = Math.max(sumaPartidasOficiales, userStats.partidasGanadas || 0);
                if ((userStats.partidasVersus || 0) < minVersusReales) {
                    userStats.partidasVersus = minVersusReales;
                    huboCambioStats = true;
                }
                if (huboCambioStats) {
                    guardarStats();
                }
                datosRival.avatar_hair = normalizarAvatarId(getPref('ev_avatar_hair', datosRival.avatar_hair || '1.webp'));
                datosRival.card_theme = getPref('ev_card_theme', datosRival.card_theme || 'arg');
                datosRival.user_pos = getPref('ev_user_pos', datosRival.user_pos || 'DC');
                datosRival.avatar_logo = getPref('ev_avatar_logo', datosRival.avatar_logo || 'ev');
                datosRival.puntajeMaxGuessr = userStats.maxScore || datosRival.puntajeMaxGuessr;
                datosRival.partidasJugadas = userStats.partidasJugadas || datosRival.partidasJugadas;
                datosRival.partidasVersus = Math.max(userStats.partidasVersus || 0, datosRival.partidasGanadas || 0);
                datosRival.onceInicial = (userStats.onceInicial && Object.keys(userStats.onceInicial).length > 0) ? userStats.onceInicial : datosRival.onceInicial;
                datosRival.onceCapitan = userStats.onceCapitan || datosRival.onceCapitan;
                datosRival.onceEscudo = userStats.onceEscudo || getPref('ev_avatar_logo', 'ev');
                datosRival.onceFormacion = (typeof formacionOnceActual !== 'undefined' ? formacionOnceActual : '4-3-3');
                datosRival.mejorasJugadores = userStats.mejorasJugadores || {};
            }

            // Si aún no tenemos puntaje máximo en guessr, consultamos la tabla ranking
            if (datosRival.puntajeMaxGuessr === 0) {
                try {
                    const { data: maxRow } = await supabaseClient
                        .from('ranking')
                        .select('puntaje')
                        .ilike('nombre', n)
                        .order('puntaje', { ascending: false })
                        .limit(1);
                    if (maxRow && maxRow.length > 0 && maxRow[0].puntaje) {
                        datosRival.puntajeMaxGuessr = maxRow[0].puntaje;
                    }
                } catch(eRank) {}
            }
        } catch (e) {
            console.warn("Aviso al cargar perfil de rival:", e);
        }
    }

    window.datosUltimoRivalInspeccionado = datosRival;
    renderizarModalInspeccion(datosRival);
};

function renderizarModalInspeccion(datosRival) {
    const body = document.getElementById('inspect-profile-body');
    if (!body || !datosRival) return;

    const n = datosRival.custom_nick || '';
    const u = obtenerUsuarioLogueado();
    const miNombre = (getPref('ev_custom_nick', '') || (u ? u.name.split(' ')[0] : '')).trim().toLowerCase();
    const miLigaActual = localStorage.getItem('ev_codigo_liga_amigos');
    const esMiPropioPerfil = n.trim().toLowerCase() === miNombre;

    let botonDesafiarOnceHTML = '';
    let botonInvitarLigaHTML = '';

    const onceRivalObj = (datosRival.onceInicial && typeof datosRival.onceInicial === 'object') ? datosRival.onceInicial : {};
    let countRivalTit = 0;
    for (let i = 0; i < 11; i++) {
        if (onceRivalObj[i] || onceRivalObj[String(i)]) countRivalTit++;
    }

    if (!esMiPropioPerfil) {
        if (datosRival.nivelActual >= 4 || countRivalTit >= 11) {
            const estadoSP = (typeof obtenerEstadoDuelosDiariosSP === 'function')
                ? obtenerEstadoDuelosDiariosSP()
                : { puedeGanarSP: true, ganadosConSP: 0 };
            const badgeTxt = estadoSP.puedeGanarSP
                ? `(+2 SP · ${estadoSP.ganadosConSP}/3)`
                : `(Recreativo · 3/3 SP)`;

            botonDesafiarOnceHTML = `
                <button type="button" onclick="iniciarDesafioOnceRivalDirecto()" class="btn-inspect-invite-liga" style="background: linear-gradient(135deg, rgba(234, 179, 8, 0.28) 0%, rgba(20, 16, 8, 0.96) 60%, rgba(10, 8, 4, 0.98) 100%) !important; border: 1.5px solid #fbbf24 !important; border-top: 2px solid #fef08a !important; color: #fef08a !important; margin-top: 8px; box-shadow: 0 4px 14px rgba(234, 179, 8, 0.35) !important;">
                    <i class="ph-bold ph-sword"></i> Desafiar a este Once <span style="font-size:0.75rem; opacity:0.85; margin-left:4px; font-weight:700;">${badgeTxt}</span>
                </button>
            `;
        } else {
            botonDesafiarOnceHTML = `
                <div style="margin-top: 8px; font-size: 0.74rem; font-weight: 800; color: var(--text-muted); background: rgba(255,255,255,0.05); padding: 8px 14px; border-radius: 12px; border: 1px dashed var(--border-strong); text-align: center; width: 100%; max-width: 340px; box-sizing: border-box;">
                    <i class="ph-bold ph-lock-key" style="color: #fbbf24; vertical-align: middle;"></i> Once en formación (Nivel ${datosRival.nivelActual}/4)
                </div>
            `;
        }
    }

    if (miLigaActual && !esMiPropioPerfil) {
        botonInvitarLigaHTML = `
            <button type="button" onclick="enviarInvitacionDirectaRival('${sanitizarHTML(miLigaActual)}', '${sanitizarHTML(n)}', this)" class="btn-inspect-invite-liga" style="margin-top: 8px;">
                <i class="ph-bold ph-paper-plane-tilt"></i> Invitar a mi liga (${sanitizarHTML(miLigaActual.replace(/_/g, ' '))})
            </button>
        `;
    }

    // 🗂️ Selector de Pestañas (Ficha DT vs Once Titular)
    const tabsBarHTML = `
        <div class="inspect-tabs-bar">
            <button type="button" class="inspect-tab-btn ${window.tabInspectActual === 'perfil' ? 'active' : ''}" onclick="cambiarTabInspeccionar('perfil')">
                <i class="ph-bold ph-identification-card"></i> Ficha DT
            </button>
            <button type="button" class="inspect-tab-btn ${window.tabInspectActual === 'once' ? 'active' : ''}" onclick="cambiarTabInspeccionar('once')">
                <i class="ph-bold ph-users-three"></i> Once Titular
            </button>
        </div>
    `;

    let contenidoTabHTML = '';

    if (window.tabInspectActual === 'perfil') {
        const pj1v1 = Math.max(datosRival.partidasVersus || 0, datosRival.partidasGanadas || 0);
        const pg1v1 = datosRival.partidasGanadas || 0;
        const winrate = pj1v1 > 0 ? Math.round((pg1v1 / pj1v1) * 100) : (pg1v1 > 0 ? 100 : 0);
        const maxScore = datosRival.puntajeMaxGuessr || 0;
        const maxTxt = maxScore > 999 
            ? (maxScore >= 10000 ? (maxScore / 1000).toFixed(1) + 'K' : (maxScore / 1000).toFixed(1) + 'K') 
            : (maxScore > 0 ? maxScore : '-');
        const xpTxt = datosRival.xpTotal > 999 ? (datosRival.xpTotal / 1000).toFixed(1) + 'K' : (datosRival.xpTotal || 0);

        const badgeH2H = (typeof obtenerBadgeH2HHTML === 'function') ? obtenerBadgeH2HHTML(datosRival.custom_nick) : '';

        contenidoTabHTML = `
            <div style="display:flex; flex-direction:column; align-items:center; width:100%;">
                <div class="fut-card ${datosRival.card_theme}" style="transform:scale(0.85); transform-origin:top center; margin:2px 0 -44px 0;">
                    <div class="fut-card-shine"></div>
                    <div class="fut-top">
                        <div class="fut-badge-meta">
                            <div class="fut-ovr">${datosRival.ovr}</div>
                            <div class="fut-pos">${datosRival.user_pos}</div>
                            <img src="${obtenerUrlEscudo(datosRival.avatar_logo)}" class="fut-club-icon" referrerpolicy="no-referrer" onerror="this.src='${ESCUDOS_MAP['ev']}';">
                        </div>
                        <div class="fut-avatar-container">${generarAvatarHTML(datosRival.avatar_hair, false, datosRival.nivelActual)}</div>
                    </div>
                    <div class="fut-name">${sanitizarHTML(datosRival.custom_nick)}</div>
                    <div class="fut-stats-row">
                        <div class="fut-stat-item" title="Récord máximo en StadiumGuessr"><span class="fut-stat-num">${maxTxt}</span><span class="fut-stat-label">MAX</span></div>
                        <div class="fut-stat-item" title="Partidos 1v1 jugados"><span class="fut-stat-num">${pj1v1}</span><span class="fut-stat-label">PJ</span></div>
                        <div class="fut-stat-item" title="Partidos 1v1 ganados"><span class="fut-stat-num">${pg1v1}</span><span class="fut-stat-label">PG</span></div>
                        <div class="fut-stat-item" title="Efectividad en 1v1 (% victorias)"><span class="fut-stat-num">${winrate}%</span><span class="fut-stat-label">WR</span></div>
                        <div class="fut-stat-item" title="Experiencia total"><span class="fut-stat-num">${xpTxt}</span><span class="fut-stat-label">XP</span></div>
                    </div>
                </div>

                <div class="inspect-stats-grid">
                    <div class="inspect-stat-pill">
                        <i class="ph-bold ph-shield-star"></i>
                        <span>Nivel</span>
                        <strong>Nivel ${datosRival.nivelActual}</strong>
                    </div>
                    <div class="inspect-stat-pill">
                        <i class="ph-bold ph-fire" style="color:#ff9f05;"></i>
                        <span>Racha</span>
                        <strong>${datosRival.rachaActual} Días</strong>
                    </div>
                    <div class="inspect-stat-pill">
                        <i class="ph-bold ph-sword" style="color:#3b82f6;"></i>
                        <span>Victorias</span>
                        <strong>${pg1v1} PG</strong>
                    </div>
                </div>

                ${badgeH2H}
                ${botonDesafiarOnceHTML}
                ${botonInvitarLigaHTML}
            </div>
        `;
    } else {
        // Tab Once Titular
        if (datosRival.nivelActual < 4 && countRivalTit < 11) {
            contenidoTabHTML = `
                <div style="display:flex; flex-direction:column; align-items:center; width:100%;">
                    <div class="inspect-once-locked-box" style="text-align:center; padding: 32px 18px; background: rgba(0,0,0,0.3); border: 1px dashed rgba(255,255,255,0.15); border-radius: 14px; width: 100%; box-sizing: border-box; margin: 12px 0;">
                        <i class="ph-bold ph-lock-key" style="font-size: 2.4rem; color: #fbbf24; margin-bottom: 8px; display:inline-block;"></i>
                        <div style="font-size: 0.95rem; font-weight: 900; color: #ffffff; margin-bottom: 6px;">Once en Formación</div>
                        <div style="font-size: 0.78rem; color: var(--text-muted); font-weight: 600; line-height: 1.4;">
                            ${sanitizarHTML(datosRival.custom_nick)} está en Nivel ${datosRival.nivelActual}.<br>
                            El Once Titular se desbloquea al alcanzar el <strong>Nivel 4</strong> (11 titulares).
                        </div>
                    </div>
                    ${botonDesafiarOnceHTML}
                    ${botonInvitarLigaHTML}
                </div>
            `;
        } else {
            const fKey = datosRival.onceFormacion || '4-3-3';
            const f = (typeof FORMACIONES_TACTICAS !== 'undefined' && FORMACIONES_TACTICAS[fKey])
                ? FORMACIONES_TACTICAS[fKey]
                : (window.FORMACIONES_TACTICAS && window.FORMACIONES_TACTICAS['4-3-3'] ? window.FORMACIONES_TACTICAS['4-3-3'] : { posiciones: [] });

            const onceR = (datosRival.onceInicial && typeof datosRival.onceInicial === 'object') ? { ...datosRival.onceInicial } : {};
            const poolDesbloqueados = (typeof AVATARES_LISTA !== 'undefined')
                ? AVATARES_LISTA.filter(a => !a.exclusivo && a.nivel <= datosRival.nivelActual && !(typeof esAvatarDT === 'function' && esAvatarDT(a.id)))
                : [];
            const yaUsados = new Set(Object.values(onceR).map(v => String(v).replace(/\.png$/i, '.webp')));
            let poolIdx = 0;
            for (let i = 0; i < f.posiciones.length; i++) {
                if (!onceR[i]) {
                    while (poolIdx < poolDesbloqueados.length && yaUsados.has(poolDesbloqueados[poolIdx].id)) {
                        poolIdx++;
                    }
                    if (poolIdx < poolDesbloqueados.length) {
                        onceR[i] = poolDesbloqueados[poolIdx].id;
                        yaUsados.add(poolDesbloqueados[poolIdx].id);
                        poolIdx++;
                    }
                }
            }
            if (!onceR['DT']) {
                onceR['DT'] = '45.webp'; // Lionel Scaloni por defecto
            }

            const capitanId = datosRival.onceCapitan || onceR[0] || null;

            let sumaOvr = 0;
            let countTitulares = 0;
            for (let i = 0; i < f.posiciones.length; i++) {
                const id = onceR[i];
                if (id) {
                    const aLimpio = String(id).replace(/\.png$/i, '.webp');
                    const item = (typeof AVATARES_LISTA !== 'undefined') ? AVATARES_LISTA.find(a => a.id === aLimpio) : null;
                    const nivelReq = item ? item.nivel : 0;
                    const baseOvr = (typeof NIVELES !== 'undefined' && NIVELES[nivelReq]) ? NIVELES[nivelReq].ovr : 50;
                    const extra = (datosRival.mejorasJugadores && datosRival.mejorasJugadores[aLimpio]) || 0;
                    sumaOvr += Math.min(99, baseOvr + extra);
                    countTitulares++;
                }
            }
            let ovrOnceRival = countTitulares > 0 ? Math.round(sumaOvr / countTitulares) : (datosRival.ovr || 60);
            if (capitanId) ovrOnceRival += 2;
            if (onceR['DT']) ovrOnceRival += 1;
            ovrOnceRival = Math.min(99, ovrOnceRival);

            const escudoClub = datosRival.onceEscudo || datosRival.avatar_logo || 'ev';
            const itemEscudo = (typeof BANDERAS_LISTA !== 'undefined') ? BANDERAS_LISTA.find(b => b.id === escudoClub) : null;
            const nombreClub = itemEscudo ? itemEscudo.label : 'Estadios Virt.';

            const nodosHTML = f.posiciones.map((item, idx) => {
                const avatarId = onceR[idx];
                if (!avatarId) {
                    return `
                        <div class="inspect-pitch-node empty" style="top:${item.top}; left:${item.left};">
                            <div class="node-avatar-wrap"></div>
                            <div class="node-pos-pill">${item.pos}</div>
                        </div>
                    `;
                }
                const aLimpio = String(avatarId).replace(/\.png$/i, '.webp');
                const isCaptain = capitanId && (String(capitanId).replace(/\.png$/i, '.webp') === aLimpio);
                const itemAv = (typeof AVATARES_LISTA !== 'undefined') ? AVATARES_LISTA.find(a => a.id === aLimpio) : null;
                const nivelReq = itemAv ? itemAv.nivel : 0;
                const baseOvr = (typeof NIVELES !== 'undefined' && NIVELES[nivelReq]) ? NIVELES[nivelReq].ovr : 50;
                const extra = (datosRival.mejorasJugadores && datosRival.mejorasJugadores[aLimpio]) || 0;
                const ovrInd = Math.min(99, baseOvr + extra);
                const nombreJugador = typeof obtenerNombreAvatar === 'function' ? obtenerNombreAvatar(aLimpio) : (itemAv ? itemAv.label : 'Jugador');

                return `
                    <div class="inspect-pitch-node" style="top:${item.top}; left:${item.left};">
                        <div class="node-avatar-wrap">
                            <img src="${aLimpio}?v=20261224_2" alt="${item.pos}" class="node-avatar-img">
                            ${isCaptain ? '<div class="node-captain-badge" title="Capitán">C</div>' : ''}
                        </div>
                        <div class="node-pos-pill">${item.pos} · ${ovrInd}</div>
                        <div class="node-player-name" title="${sanitizarHTML(nombreJugador)}">${sanitizarHTML(nombreJugador)}</div>
                    </div>
                `;
            }).join('');

            let dtHTML = '';
            if (onceR['DT']) {
                const dtLimpio = String(onceR['DT']).replace(/\.png$/i, '.webp');
                const nomDt = typeof obtenerNombreAvatar === 'function' ? obtenerNombreAvatar(dtLimpio) : 'Director Técnico';
                dtHTML = `
                    <div class="inspect-dt-bar">
                        <img src="${dtLimpio}?v=20261224_2" alt="DT">
                        <div style="flex:1; min-width:0;">
                            <div style="font-weight:900; color:#fff; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">DT: ${sanitizarHTML(nomDt)}</div>
                            <div style="font-size:0.64rem; color:var(--text-muted); font-weight:700;">Director Técnico</div>
                        </div>
                        <span style="font-size:0.68rem; font-weight:900; color:#fbbf24; background:rgba(251,191,36,0.15); border:1px solid rgba(251,191,36,0.4); border-radius:6px; padding:2px 6px;">+1 GRL</span>
                    </div>
                `;
            }

            contenidoTabHTML = `
                <div class="inspect-pitch-card">
                    <div class="inspect-pitch-header">
                        <div class="inspect-pitch-header-left">
                            <img src="${obtenerUrlEscudo(escudoClub)}" class="inspect-pitch-shield" alt="Escudo" onerror="this.src='${ESCUDOS_MAP['ev']}';">
                            <div style="min-width:0;">
                                <div class="inspect-pitch-title">Once de ${sanitizarHTML(datosRival.custom_nick)}</div>
                                <div class="inspect-pitch-sub">Formación ${fKey} · ${sanitizarHTML(nombreClub)}</div>
                            </div>
                        </div>
                        <div class="inspect-pitch-ovr-pill">GRL ${ovrOnceRival}</div>
                    </div>

                    <div class="inspect-pitch-field">
                        <div class="inspect-pitch-line-center"></div>
                        <div class="inspect-pitch-circle-center"></div>
                        ${nodosHTML}
                    </div>

                    ${dtHTML}
                    ${botonDesafiarOnceHTML}
                    ${botonInvitarLigaHTML}
                </div>
            `;
        }
    }

    body.innerHTML = `
        <div style="display:flex; flex-direction:column; align-items:center; width:100%;">
            ${tabsBarHTML}
            ${contenidoTabHTML}
        </div>
    `;
}

window.renderizarModalInspeccion = renderizarModalInspeccion;


// --- Cierre, Auto-Guardado y Control de Modal Perfil ---
let _evTimerSyncCarta = null;

async function flushPreferenciasCartaANube() {
    if (_evTimerSyncCarta) {
        clearTimeout(_evTimerSyncCarta);
        _evTimerSyncCarta = null;
    }
    const localUid = typeof getUserId === 'function' ? getUserId() : 'guest';
    const idSincro = typeof obtenerIdNube === 'function' ? obtenerIdNube() : localUid;
    if (typeof supabaseClient === 'undefined' || !supabaseClient || !idSincro || typeof userStats === 'undefined') {
        return false;
    }
    try {
        if (!window._evNubeDescargada || window._evNubeDescargadaId !== idSincro) {
            if (typeof cargarProgresoDesdeSupabase === 'function') {
                await cargarProgresoDesdeSupabase();
            }
        }
        if (window._evNubeDescargada && window._evNubeDescargadaId === idSincro) {
            if (typeof bloqueasSincronizacionNube !== 'undefined') {
                bloqueasSincronizacionNube = false;
                window.bloqueasSincronizacionNube = false;
            }
            if (typeof sincronizarPerfilSupabase === 'function') {
                return Boolean(await sincronizarPerfilSupabase(idSincro, userStats.xpTotal, userStats));
            }
        }
    } catch (e) {
        console.warn('Error al sincronizar carta con nube:', e);
    }
    return false;
}
window.flushPreferenciasCartaANube = flushPreferenciasCartaANube;

function programarSyncCartaNube(delayMs = 450) {
    const localUid = typeof getUserId === 'function' ? getUserId() : 'guest';
    localStorage.setItem('ev_prefs_dirty_ts_' + localUid, String(Date.now()));
    if (_evTimerSyncCarta) clearTimeout(_evTimerSyncCarta);
    _evTimerSyncCarta = setTimeout(() => {
        _evTimerSyncCarta = null;
        flushPreferenciasCartaANube();
    }, delayMs);
}
window.programarSyncCartaNube = programarSyncCartaNube;

if (!window._evCartaAutoFlushBound) {
    window._evCartaAutoFlushBound = true;
    const _flushSiPendiente = () => {
        const localUid = typeof getUserId === 'function' ? getUserId() : 'guest';
        if (localStorage.getItem('ev_prefs_dirty_ts_' + localUid)) {
            flushPreferenciasCartaANube();
        }
    };
    window.addEventListener('pagehide', _flushSiPendiente);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') _flushSiPendiente();
    });
}

function cerrarModalPerfil(){
    const localUid = typeof getUserId === 'function' ? getUserId() : 'guest';
    if (localStorage.getItem('ev_prefs_dirty_ts_' + localUid)) {
        flushPreferenciasCartaANube();
    }
    document.getElementById('profile-modal').style.display='none';
    if (window.navOrigenCarrera && typeof abrirModalModoCarrera === 'function') {
        window.navOrigenCarrera = false;
        abrirModalModoCarrera();
    }
}

// --- Catálogo de Temas, Futbolistas, Sobres, Tácticas, Perfil y Logros ---

const TEMAS_LISTA = [
    { k: 'obsidiana', l: 'OBS', nombre: 'Obsidiana & Oro', exclusivo: true },
    { k: 'rubi', l: 'RUB', nombre: 'Rubí Imperial', exclusivo: true },
    { k: 'ebano', l: 'EBA', nombre: 'Ébano Holográfico', exclusivo: true },
    { k: 'ger', l: 'GER', nombre: 'Alemania' },
    { k: 'ksa', l: 'KSA', nombre: 'Arabia Saudita' },
    { k: 'alg', l: 'ALG', nombre: 'Argelia' },
    { k: 'arg', l: 'ARG', nombre: 'Argentina' },
    { k: 'aus', l: 'AUS', nombre: 'Australia' },
    { k: 'aut', l: 'AUT', nombre: 'Austria' },
    { k: 'bel', l: 'BEL', nombre: 'Bélgica' },
    { k: 'bol', l: 'BOL', nombre: 'Bolivia' },
    { k: 'bra', l: 'BRA', nombre: 'Brasil' },
    { k: 'cmr', l: 'CMR', nombre: 'Camerún' },
    { k: 'can', l: 'CAN', nombre: 'Canadá' },
    { k: 'chi', l: 'CHI', nombre: 'Chile' },
    { k: 'col', l: 'COL', nombre: 'Colombia' },
    { k: 'kor', l: 'KOR', nombre: 'Corea del Sur' },
    { k: 'civ', l: 'CIV', nombre: 'Costa de Marfil' },
    { k: 'crc', l: 'CRC', nombre: 'Costa Rica' },
    { k: 'cro', l: 'CRO', nombre: 'Croacia' },
    { k: 'den', l: 'DEN', nombre: 'Dinamarca' },
    { k: 'ecu', l: 'ECU', nombre: 'Ecuador' },
    { k: 'egy', l: 'EGY', nombre: 'Egipto' },
    { k: 'sco', l: 'SCO', nombre: 'Escocia' },
    { k: 'esp', l: 'ESP', nombre: 'España' },
    { k: 'usa', l: 'USA', nombre: 'Estados Unidos' },
    { k: 'fra', l: 'FRA', nombre: 'Francia' },
    { k: 'wal', l: 'WAL', nombre: 'Gales' },
    { k: 'gha', l: 'GHA', nombre: 'Ghana' },
    { k: 'gre', l: 'GRE', nombre: 'Grecia' },
    { k: 'hon', l: 'HON', nombre: 'Honduras' },
    { k: 'eng', l: 'ENG', nombre: 'Inglaterra' },
    { k: 'irn', l: 'IRN', nombre: 'Irán' },
    { k: 'irl', l: 'IRL', nombre: 'Irlanda' },
    { k: 'ita', l: 'ITA', nombre: 'Italia' },
    { k: 'jam', l: 'JAM', nombre: 'Jamaica' },
    { k: 'jpn', l: 'JPN', nombre: 'Japón' },
    { k: 'mli', l: 'MLI', nombre: 'Malí' },
    { k: 'mar', l: 'MAR', nombre: 'Marruecos' },
    { k: 'mex', l: 'MEX', nombre: 'México' },
    { k: 'nga', l: 'NGA', nombre: 'Nigeria' },
    { k: 'nor', l: 'NOR', nombre: 'Noruega' },
    { k: 'nzl', l: 'NZL', nombre: 'Nueva Zelanda' },
    { k: 'ned', l: 'NED', nombre: 'Países Bajos' },
    { k: 'pan', l: 'PAN', nombre: 'Panamá' },
    { k: 'par', l: 'PAR', nombre: 'Paraguay' },
    { k: 'per', l: 'PER', nombre: 'Perú' },
    { k: 'pol', l: 'POL', nombre: 'Polonia' },
    { k: 'por', l: 'POR', nombre: 'Portugal' },
    { k: 'qat', l: 'QAT', nombre: 'Qatar' },
    { k: 'cze', l: 'CZE', nombre: 'República Checa' },
    { k: 'sen', l: 'SEN', nombre: 'Senegal' },
    { k: 'srb', l: 'SRB', nombre: 'Serbia' },
    { k: 'rsa', l: 'RSA', nombre: 'Sudáfrica' },
    { k: 'swe', l: 'SWE', nombre: 'Suecia' },
    { k: 'sui', l: 'SUI', nombre: 'Suiza' },
    { k: 'tun', l: 'TUN', nombre: 'Túnez' },
    { k: 'tur', l: 'TUR', nombre: 'Turquía' },
    { k: 'ukr', l: 'UKR', nombre: 'Ucrania' },
    { k: 'uru', l: 'URU', nombre: 'Uruguay' },
    { k: 'ven', l: 'VEN', nombre: 'Venezuela' }
];

window.cambiarTemaPaso = function(direccion) {
    const input = document.getElementById('card-theme-input');
    const badge = document.getElementById('theme-current-badge');
    if (!input) return;
    const listaTemas = obtenerTemasVisibles();
    if (!listaTemas.length) return;
    let valActual = input.value || 'arg';
    let idx = listaTemas.findIndex(t => t.k === valActual);
    if (idx === -1) idx = 0;
    idx = (idx + direccion + listaTemas.length) % listaTemas.length;
    const nuevo = listaTemas[idx];
    input.value = nuevo.k;
    if (badge) {
        badge.className = `theme-dot td-${nuevo.k} active`;
        badge.dataset.tema = nuevo.k;
    }
    const counter = document.getElementById('evc-theme-counter');
    if (counter) counter.textContent = `${idx + 1} / ${listaTemas.length}`;
    setPref('ev_card_theme', nuevo.k);
    previsualizarTema(nuevo.k);
    programarSyncCartaNube(500);
};

window.toggleCustomization=function(){
    const panel=document.getElementById('customization-panel-wrapper');
    const btn=document.getElementById('btn-toggle-custom');
    if (!panel) return;
    const isOpen = panel.classList.toggle('open');
    if (btn) {
        btn.classList.toggle('active-panel', isOpen);
        const flecha = isOpen ? '▴' : '▾';
        btn.innerHTML = `<span class="btn-custom-text-desktop">PERSONALIZÁ TU CARTA ${flecha}</span><span class="btn-custom-text-mobile">EDITAR ${flecha}</span>`;
    }
    if (isOpen && window.innerWidth <= 768) {
        setTimeout(() => {
            try { panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
        }, 120);
    }
};
const AVATARES_LISTA = [
    // 🌟 BASE INICIAL DISPONIBLE (NIVEL 0: 7 TITULARES + DT SCALONI)
    { id: '24.webp', label: 'El Guardián', nivel: 0 },       // Dibu Martínez (POR)
    { id: '55.webp', label: 'Yerry', nivel: 0 },             // Yerry Mina (DFC)
    { id: '61.webp', label: 'El Pitbull', nivel: 0 },        // Gary Medel (LD)
    { id: '21.webp', label: 'El Muro', nivel: 0 },           // Nicolás Otamendi (DFC)
    { id: '12.webp', label: 'El Halcón', nivel: 0 },         // Fede Valverde (MC)
    { id: '13.webp', label: 'El Timón', nivel: 0 },          // Rodri (MCD)
    { id: '7.webp', label: 'El Canario', nivel: 0 },         // Pedri (MC)
    { id: '45.webp', label: 'El Estratega', nivel: 0 },      // Lionel Scaloni (DT)

    // ⚡ NIVELES 1 A 4 (COMPLETA TU 11 TITULAR PARA MODO CARRERA)
    { id: '18.webp', label: 'El Motorcito', nivel: 1 },      // Rodrigo De Paul (MC - 8° jugador)
    { id: '16.webp', label: 'El Mariscal', nivel: 2 },       // Cuti Romero (DFC - 9° jugador)
    { id: '9.webp', label: 'El Mosquito', nivel: 3 },        // Ousmane Dembélé (ED - 10° jugador)
    { id: '20.webp', label: 'El Toro', nivel: 4 },          // Lautaro Martínez (DC - ¡11° JUGADOR! EQUIPO COMPLETO 🔥)

    // 🔥 NIVELES 5 A 10 (ESTRELLAS DE RECAMBIO Y EVOLUCIÓN)
    { id: '17.webp', label: 'El Heredero', nivel: 5 },       // Enzo Fernández
    { id: 'Guido Carrillo.webp', label: 'Guido', nivel: 5 }, // Guido Carrillo
    { id: '19.webp', label: 'La Araña', nivel: 6 },          // Julián Álvarez
    { id: 'Lucas Licht.webp', label: 'El Bochi', nivel: 6 }, // Lucas Licht
    { id: 'Mariano Andujar.webp', label: 'Mariano', nivel: 6 }, // Mariano Andújar
    { id: '22.webp', label: 'El Carnicero', nivel: 7 },      // Lisandro Martínez
    { id: 'Jose Sosa.webp', label: 'El Principito', nivel: 7 }, // José Sosa
    { id: '23.webp', label: 'Alexis', nivel: 8 },            // Alexis Mac Allister
    { id: 'Carlos Timoteo Griguol.webp', label: 'Timoteo', nivel: 8 }, // Carlos Timoteo Griguol (DT)
    { id: 'Alejandro Sabella.webp', label: 'Pachorra', nivel: 8 }, // Alejandro Sabella (DT)
    { id: '51.webp', label: 'El Guajiro', nivel: 9 },        // Luis Díaz
    { id: 'Guillermo Barros Schelotto.webp', label: 'El Mellizo', nivel: 9 }, // Guillermo Barros Schelotto
    { id: 'Alejandro Garnacho.webp', label: 'El Bichito', nivel: 10 },
    { id: 'Ignacio Fernandez.webp', label: 'Nacho', nivel: 10 }, // Ignacio Fernández

    // 🔥 NIVELES 11 A 20 (ELITE INTERNACIONAL)
    { id: '8.webp', label: 'La Muralla', nivel: 11 },        // Thibaut Courtois
    { id: 'Cole Palmer.webp', label: 'Cold Palmer', nivel: 11 },
    { id: '10.webp', label: 'Hurricane', nivel: 12 },        // Harry Kane
    { id: 'Lamine Yamal.webp', label: 'La Joya', nivel: 12 },
    { id: '11.webp', label: 'Golden Boy', nivel: 13 },       // Jude Bellingham
    { id: 'Florian Wirtz.webp', label: 'El Prodigio', nivel: 13 },
    { id: '14.webp', label: 'Gigio', nivel: 14 },            // Gianluigi Donnarumma
    { id: 'Phil Foden.webp', label: 'The Sniper', nivel: 14 },
    { id: 'Bukayo Saka.webp', label: 'Starboy', nivel: 14 },
    { id: 'Guilermo memo Ochoa.webp', label: 'Memo', nivel: 14 },
    { id: '15.webp', label: 'El Fideo', nivel: 15 },         // Ángel Di María
    { id: 'Eduardo Camavinga.webp', label: 'El Todoterreno', nivel: 15 },
    { id: 'Marcos Acuna.webp', label: 'El Huevo', nivel: 15 }, // Marcos Acuña
    { id: '26.webp', label: 'El Kun', nivel: 16 },           // Sergio Agüero
    { id: 'William Saliba.webp', label: 'La Muralla Francesa', nivel: 16 },
    { id: '36.webp', label: 'El Matador', nivel: 17 },       // Edinson Cavani
    { id: 'Jamal Musiala.webp', label: 'Bambi', nivel: 17 },
    { id: 'Raphinha.webp', label: 'El Rayo Carioca', nivel: 17 },
    { id: '52.webp', label: 'El 10 Cafetero', nivel: 18 },   // James Rodríguez
    { id: 'Son Heung-min.webp', label: 'Sonny', nivel: 18 },
    { id: 'Declan Rice.webp', label: 'El General', nivel: 18 },
    { id: '53.webp', label: 'El Tigre', nivel: 19 },         // Radamel Falcao
    { id: 'Alisson Becker.webp', label: 'El Santo Brasileño', nivel: 19 },
    { id: 'Alphonso Davies.webp', label: 'El Correcaminos', nivel: 19 }, // Alphonso Davies
    { id: '59.webp', label: 'Niño Maravilla', nivel: 20 },   // Alexis Sánchez

    // 🚀 NIVELES 21 A 30 (CRACKS, CAPITANES & TÉCNICOS)
    { id: '5.webp', label: 'El Androide', nivel: 21 },       // Erling Haaland
    { id: 'Trent Alexander-Arnold.webp', label: 'El Cirujano', nivel: 21 }, // Trent Alexander-Arnold
    { id: '4.webp', label: 'Kiki', nivel: 22 },              // Kylian Mbappé
    { id: 'Jordi Alba.webp', label: 'La Flecha', nivel: 22 },
    { id: 'Theo Hernandez.webp', label: 'Il Treno', nivel: 22 }, // Theo Hernández
    { id: '6.webp', label: 'Ousadia', nivel: 23 },           // Vinicius Jr
    { id: 'Achraf Hakimi.webp', label: 'El Relámpago', nivel: 23 }, // Achraf Hakimi
    { id: '37.webp', label: 'El Gladiador', nivel: 24 },     // Sergio Ramos
    { id: 'Antoine Griezmann.webp', label: 'Grizou', nivel: 24 },
    { id: '35.webp', label: 'El Pistolero', nivel: 25 },     // Luis Suárez
    { id: 'Rodrygo.webp', label: 'O Raio', nivel: 25 },      // Rodrygo
    { id: '60.webp', label: 'Capitán América', nivel: 26 },  // Claudio Bravo
    { id: '54.webp', label: 'El Candado', nivel: 27 },       // David Ospina
    { id: 'Marco Reus.webp', label: 'Woodyinho', nivel: 27 },
    { id: 'Dani Carvajal.webp', label: 'El Indomable', nivel: 28 }, // Dani Carvajal
    { id: '48.webp', label: 'El Muñeco', nivel: 29 },        // Marcelo Gallardo (DT)
    { id: '46.webp', label: 'El Filósofo', nivel: 30 },      // Pep Guardiola (DT)

    // 🏆 NIVELES 31 A 40 (REFERENTES & CRISTIANO RONALDO)
    { id: '38.webp', label: 'El Relojito', nivel: 31 },      // Sergio Busquets
    { id: '43.webp', label: 'El Francotirador', nivel: 32 }, // Toni Kroos
    { id: 'Gerard Pique.webp', label: 'Piquenbauer', nivel: 32 },
    { id: 'Diego Simeone.webp', label: 'El Cholo', nivel: 33 },
    { id: '42.webp', label: 'Mago Balcánico', nivel: 33 },   // Luka Modrić
    { id: '58.webp', label: 'El Rey Arturo', nivel: 34 },    // Arturo Vidal
    { id: 'Casemiro.webp', label: 'El Tanque', nivel: 34 },  // Casemiro
    { id: '27.webp', label: 'El Apache', nivel: 35 },        // Carlos Tevez
    { id: 'Jurgen Klopp.webp', label: 'Jürgen', nivel: 35 },
    { id: '49.webp', label: 'Special One', nivel: 36 },      // José Mourinho (DT)
    { id: 'Gareth Bale.webp', label: 'El Expreso de Cardiff', nivel: 36 }, // Gareth Bale
    { id: '47.webp', label: 'Carletto', nivel: 37 },         // Carlo Ancelotti (DT)
    { id: 'Virgil Van Dijk.webp', label: 'El Titán', nivel: 37 },
    { id: '41.webp', label: 'El León Sueco', nivel: 38 },    // Zlatan Ibrahimović
    { id: 'Mohamed Salah.webp', label: 'El Faraón', nivel: 38 },
    { id: '3.webp', label: 'O Menino', nivel: 39 },          // Neymar Jr
    { id: 'Javier Mascherano.webp', label: 'El Jefecito', nivel: 39 }, // Javier Mascherano
    { id: '2.webp', label: 'El Bicho', nivel: 40 },          // Cristiano Ronaldo
    { id: 'Marcelo Bielsa.webp', label: 'El Loco', nivel: 40 }, // Marcelo Bielsa (DT)

    // 👑 NIVELES 41 A 50 (MAGOS & LIONEL MESSI)
    { id: '39.webp', label: 'El Arquitecto', nivel: 41 },    // Xavi Hernández
    { id: 'Kevin De Bruyne.webp', label: 'El Mago Rubio', nivel: 41 },
    { id: '40.webp', label: 'El Ilusionista', nivel: 42 },   // Andrés Iniesta
    { id: 'Thomas Muller.webp', label: 'Raumdeuter', nivel: 42 },
    { id: '44.webp', label: 'El Maestro', nivel: 43 },       // Andrea Pirlo
    { id: 'Robert Lewandoski.webp', label: 'La Máquina', nivel: 43 },
    { id: '29.webp', label: 'La Brujita', nivel: 44 },       // Juan Sebastián Verón
    { id: 'NGolo Kante.webp', label: 'El Pulmón', nivel: 44 }, // N'Golo Kanté
    { id: '28.webp', label: 'El Torero', nivel: 45 },        // Juan Román Riquelme
    { id: 'Manuel Neuer.webp', label: 'El Muro Bávaro', nivel: 46 },
    { id: '34.webp', label: 'Il Pendolino', nivel: 46 },     // Cafú
    { id: '33.webp', label: 'El Hombre Bala', nivel: 47 },   // Roberto Carlos
    { id: 'Karim Benzema.webp', label: 'El Gato', nivel: 47 }, // Karim Benzema
    { id: 'Marcelo.webp', label: 'La Magia Carioca', nivel: 48 },
    { id: '50.webp', label: 'Mago de Marsella', nivel: 48 }, // Zinedine Zidane
    { id: '31.webp', label: 'Dinho', nivel: 49 },            // Ronaldinho
    { id: '1.webp', label: 'La Pulga', nivel: 50 },          // Lionel Messi

    // 🌌 NIVELES 51 A 60 (LEYENDAS HISTÓRICAS & MARADONA)
    { id: '56.webp', label: 'El Escorpión', nivel: 51 },     // René Higuita
    { id: '57.webp', label: 'El Pibe', nivel: 52 },          // Carlos Valderrama
    { id: 'Diego Forlán.webp', label: 'Cachavacha', nivel: 53 },
    { id: '62.webp', label: 'Bam-Bam', nivel: 54 },          // Iván Zamorano
    { id: 'Rafa Marquez.webp', label: 'Káiser de Michoacán', nivel: 55 },
    { id: 'Martin Palermo.webp', label: 'El Optimista del Gol', nivel: 55 }, // Martín Palermo
    { id: '63.webp', label: 'Gran Matador', nivel: 56 },     // Marcelo Salas
    { id: 'Pablo Aimar.webp', label: 'El Payasito', nivel: 56 }, // Pablo Aimar
    { id: 'Javier Zanetti.webp', label: 'El Pupi', nivel: 57 },
    { id: '32.webp', label: 'El Fenómeno', nivel: 58 },      // Ronaldo Nazário
    { id: '30.webp', label: 'O Rei', nivel: 59 },            // Pelé
    { id: '25.webp', label: 'El Barrilete', nivel: 60 },     // Diego Maradona

    // 💎 NIVELES 61 A 85 (ÉLITE CLÁSICA, BALONES DE ORO & DTs DE LEYENDA)
    { id: '64.webp', label: 'Tiburón', nivel: 61 },          // Carles Puyol
    { id: 'Hugo Sanchez.webp', label: 'Pentapichichi', nivel: 61 }, // Hugo Sánchez
    { id: '65.webp', label: 'El Santo', nivel: 62 },         // Iker Casillas
    { id: 'Philip Lahm.webp', label: 'El Reloj Alemán', nivel: 63 },
    { id: '66.webp', label: 'Sir David', nivel: 64 },        // David Beckham
    { id: 'Jose Luis Chilavert.webp', label: 'El Bulldog', nivel: 64 }, // José Luis Chilavert
    { id: 'Rio Ferdinand.webp', label: 'El Káiser Inglés', nivel: 65 },
    { id: 'Gabriel Batistuta.webp', label: 'El Rey León', nivel: 65 }, // Gabriel Batistuta
    { id: '67.webp', label: 'El Príncipe', nivel: 66 },      // Kaká
    { id: 'Enzo Francescoli.webp', label: 'El Príncipe Celeste', nivel: 66 }, // Enzo Francescoli
    { id: 'Steven Gerard.webp', label: 'Stevie G', nivel: 67 },
    { id: 'Edwin van der Sar.webp', label: 'El Gigante Naranja', nivel: 67 }, // Edwin van der Sar
    { id: 'Frank Lampard.webp', label: 'El Cañón Azul', nivel: 67 }, // Frank Lampard
    { id: '68.webp', label: 'Superman', nivel: 68 },         // Gianluigi Buffon
    { id: 'Oliver Kahn.webp', label: 'El Volcán', nivel: 68 }, // Oliver Kahn
    { id: 'Didier Drogba.webp', label: 'El Elefante', nivel: 69 },
    { id: '69.webp', label: 'Il Capitano', nivel: 70 },      // Francesco Totti
    { id: '70.webp', label: 'Pepo', nivel: 71 },             // Rivaldo
    { id: '71.webp', label: 'Tití', nivel: 72 },             // Thierry Henry
    { id: 'Wayne Rooney.webp', label: 'Bad Boy', nivel: 73 },
    { id: '72.webp', label: 'El Eterno', nivel: 74 },        // Paolo Maldini
    { id: '73.webp', label: 'Fútbol Total', nivel: 75 },     // Johan Cruyff
    { id: 'Alessandro del piero.webp', label: 'Pinturicchio', nivel: 76 },
    { id: 'Alessandro Nesta.webp', label: 'El Elegante', nivel: 77 }, // Alessandro Nesta
    { id: 'Luis Figo.webp', label: 'El Extremo de Oro', nivel: 78 },
    { id: 'Fabio Cannavaro.webp', label: 'El Defensor de Oro', nivel: 79 }, // Fabio Cannavaro
    { id: 'Xabi Alonso.webp', label: 'La Brújula', nivel: 80 },
    { id: 'Romario.webp', label: 'O Baixinho', nivel: 81 }, // Romário
    { id: 'Firefly (3).webp', label: 'El Tulipán Negro', nivel: 82 }, // Ruud Gullit
    { id: 'Franco Baresi.webp', label: 'El Líbero', nivel: 83 }, // Franco Baresi
    { id: 'Mario Kempes.webp', label: 'El Matador', nivel: 84 }, // Mario Kempes
    { id: 'Alex Ferguson.webp', label: 'Sir Alex', nivel: 85 },

    // 👑 NIVELES 86 A 100 (INMORTALES DEL FÚTBOL)
    { id: 'Lev Yashin.webp', label: 'La Araña Negra', nivel: 86 }, // Lev Yashin
    { id: 'Carlos Bianchi.webp', label: 'El Virrey', nivel: 87 }, // Carlos Bianchi (DT)
    { id: 'Franz Beckenbauer.webp', label: 'Der Kaiser', nivel: 88 }, // Franz Beckenbauer
    { id: 'Carlos Bilardo.webp', label: 'El Doctor', nivel: 89 }, // Carlos Bilardo (DT)
    { id: 'Marco van Basten.webp', label: 'El Cisne de Utrecht', nivel: 90 }, // Marco van Basten
    { id: 'Cesar Luis Menotti.webp', label: 'El Flaco', nivel: 91 }, // César Luis Menotti (DT)
    { id: 'Eusebio.webp', label: 'La Pantera Negra', nivel: 92 }, // Eusébio
    { id: 'Ricardo Bochini.webp', label: 'El Bocha', nivel: 93 }, // Ricardo Bochini
    { id: 'Roberto Baggio.webp', label: 'Il Divin Codino', nivel: 94 }, // Roberto Baggio
    { id: 'Alfredo Di Stefano.webp', label: 'La Saeta Rubia', nivel: 95 }, // Alfredo Di Stéfano
    { id: 'George Best.webp', label: 'El Quinto Beatle', nivel: 96 }, // George Best
    { id: 'Michel Platini.webp', label: 'Le Roi', nivel: 97 }, // Michel Platini
    { id: 'Gerd Muller.webp', label: 'Der Bomber', nivel: 98 }, // Gerd Müller
    { id: 'Ferenc Puskas.webp', label: 'Cañoncito Pum', nivel: 99 }, // Ferenc Puskás
    { id: 'Garrincha.webp', label: 'La Alegría del Pueblo', nivel: 100 } // Garrincha
];

function obtenerNombreAvatar(id) {
    const idLimpio = (id || '').replace(/\.png$/i, '.webp');
    const item = AVATARES_LISTA.find(a => a.id === idLimpio);
    return item ? item.label : 'El Canario';
}

// 📋 Diccionario Oficial de Directores Técnicos
const AVATARES_DTS = new Set([
    '45.webp',              // El Estratega (Lionel Scaloni)
    '48.webp',              // El Muñeco (Marcelo Gallardo)
    '46.webp',              // El Filósofo (Pep Guardiola)
    'Diego Simeone.webp',   // El Cholo (Diego Simeone)
    'Jurgen Klopp.webp',    // Jürgen (Jürgen Klopp)
    '49.webp',              // Special One (José Mourinho)
    '47.webp',                 // Carletto (Carlo Ancelotti)
    'Alex Ferguson.webp',      // Sir Alex (Alex Ferguson)
    'Marcelo Bielsa.webp',     // El Loco (Marcelo Bielsa)
    'Carlos Bianchi.webp',     // El Virrey (Carlos Bianchi)
    'Carlos Bilardo.webp',     // El Doctor (Carlos Bilardo)
    'Cesar Luis Menotti.webp', // El Flaco (César Luis Menotti)
    'Carlos Timoteo Griguol.webp', // Timoteo (Carlos Timoteo Griguol)
    'Alejandro Sabella.webp'   // Pachorra (Alejandro Sabella)
]);
window.AVATARES_DTS = AVATARES_DTS;

function esAvatarDT(id) {
    if (!id) return false;
    const cleanId = String(id).replace(/\.png$/i, '.webp').trim();
    return AVATARES_DTS.has(cleanId);
}
window.esAvatarDT = esAvatarDT;

/* ==========================================================================
   🎁 LÓGICA DE SOBRE DE BIENVENIDA Y DESBLOQUEOS EVOLUTIVOS POR NIVEL 2.0
   ========================================================================== */

// 🎨 Clasificador de 6 Tiers Evolutivos de Sobres (Nivel 1 a 85+)
function obtenerTierSobrePorNivel(nivel) {
    const n = Number(nivel) || 0;
    if (n >= 70) {
        return {
            key: 'icono',
            tierNum: 6,
            tierClass: 'ev2-tier-icono',
            btnClass: 'gold',
            kicker: 'LEYENDA',
            titleHtml: 'SOBRE<br>ÍCONO',
            packName: 'SOBRE ÍCONO',
            tierShort: 'ÍCONO',
            footLabel: 'ESTADIOS VIRTUALES',
            btnOpenText: 'ABRIR SOBRE ÍCONO',
            subRevealed: 'LEYENDA DESBLOQUEADA',
            accentHex: '#fde047',
            glowRgba: 'rgba(253, 224, 71, 0.24)',
            borderRgba: 'rgba(253, 224, 71, 0.58)',
            shadowRgba: 'rgba(251, 191, 36, 0.22)'
        };
    }
    if (n >= 50) {
        return {
            key: 'zafiro',
            tierNum: 5,
            tierClass: 'ev2-tier-zafiro',
            btnClass: 'sapphire',
            kicker: 'ÍDOLO',
            titleHtml: 'SOBRE<br>ZAFIRO',
            packName: 'SOBRE ZAFIRO',
            tierShort: 'ZAFIRO',
            footLabel: 'ESTADIOS VIRTUALES',
            btnOpenText: 'ABRIR SOBRE ZAFIRO',
            subRevealed: 'ÍDOLO DESBLOQUEADO',
            accentHex: '#a78bfa',
            glowRgba: 'rgba(139, 92, 246, 0.24)',
            borderRgba: 'rgba(167, 139, 250, 0.55)',
            shadowRgba: 'rgba(139, 92, 246, 0.22)'
        };
    }
    if (n >= 30) {
        return {
            key: 'esmeralda',
            tierNum: 4,
            tierClass: 'ev2-tier-esmeralda',
            btnClass: 'emerald',
            kicker: 'ESTRELLA',
            titleHtml: 'SOBRE<br>ESMERALDA',
            packName: 'SOBRE ESMERALDA',
            tierShort: 'ESMERALDA',
            footLabel: 'ESTADIOS VIRTUALES',
            btnOpenText: 'ABRIR SOBRE',
            subRevealed: 'ESTRELLA DESBLOQUEADA',
            accentHex: '#34d399',
            glowRgba: 'rgba(16, 185, 129, 0.22)',
            borderRgba: 'rgba(52, 211, 153, 0.52)',
            shadowRgba: 'rgba(16, 185, 129, 0.20)'
        };
    }
    if (n >= 15) {
        return {
            key: 'oro',
            tierNum: 3,
            tierClass: 'ev2-tier-oro',
            btnClass: 'gold',
            kicker: 'CRACK',
            titleHtml: 'SOBRE DE<br>ORO',
            packName: 'SOBRE DE ORO',
            tierShort: 'ORO',
            footLabel: 'ESTADIOS VIRTUALES',
            btnOpenText: 'ABRIR SOBRE',
            subRevealed: 'CRACK DESBLOQUEADO',
            accentHex: '#fbbf24',
            glowRgba: 'rgba(245, 158, 11, 0.22)',
            borderRgba: 'rgba(251, 191, 36, 0.54)',
            shadowRgba: 'rgba(245, 158, 11, 0.20)'
        };
    }
    if (n >= 5) {
        return {
            key: 'plata',
            tierNum: 2,
            tierClass: 'ev2-tier-plata',
            btnClass: 'silver',
            kicker: 'TITULAR',
            titleHtml: 'SOBRE DE<br>PLATA',
            packName: 'SOBRE DE PLATA',
            tierShort: 'PLATA',
            footLabel: 'ESTADIOS VIRTUALES',
            btnOpenText: 'ABRIR SOBRE',
            subRevealed: 'NUEVO FICHAJE DESBLOQUEADO',
            accentHex: '#cbd5e1',
            glowRgba: 'rgba(148, 163, 184, 0.20)',
            borderRgba: 'rgba(203, 213, 225, 0.46)',
            shadowRgba: 'rgba(148, 163, 184, 0.16)'
        };
    }
    return {
        key: 'bronce',
        tierNum: 1,
        tierClass: 'ev2-tier-bronce',
        btnClass: 'bronze',
        kicker: 'PROMESA',
        titleHtml: 'SOBRE DE<br>BRONCE',
        packName: 'SOBRE DE BRONCE',
        tierShort: 'BRONCE',
        footLabel: 'ESTADIOS VIRTUALES',
        btnOpenText: 'ABRIR SOBRE',
        subRevealed: 'NUEVO FICHAJE DESBLOQUEADO',
        accentHex: '#d99a66',
        glowRgba: 'rgba(205, 127, 50, 0.20)',
        borderRgba: 'rgba(217, 154, 102, 0.48)',
        shadowRgba: 'rgba(205, 127, 50, 0.16)'
    };
}
window.obtenerTierSobrePorNivel = obtenerTierSobrePorNivel;

const EV2_TIER_CLASSES_ALL = [
    'ev2-tier-bronce',
    'ev2-tier-plata',
    'ev2-tier-oro',
    'ev2-tier-esmeralda',
    'ev2-tier-zafiro',
    'ev2-tier-icono'
];

// 🔊 Efecto sonoro de apertura nativo (Web Audio API unificado en js/audio.js)
function reproducirSonidoApertura(tierNum = 2) {
    if (typeof window.reproducirSonidoSobre === 'function') {
        window.reproducirSonidoSobre(tierNum);
        return;
    }
    if (typeof window.reproducirSonido === 'function') {
        window.reproducirSonido('acierto');
    }
}

// 📦 1. Verificación tras completar o abandonar la primera partida al volver a la pantalla principal
function verificarSobreBienvenidaPostPartida() {
    const id = getUserId();
    // Candado por cuenta: no bloquea a usuarios nuevos cuya 1ra partida buena ya los subió a Nivel 1, ni filtra entre cuentas distintas en el mismo navegador
    const esVeteranoYaActivo = (typeof userStats !== 'undefined' && (userStats.nivelActual || 0) >= 2 && (userStats.partidasJugadas || 0) > 2);
    const sobreYaAbierto = localStorage.getItem('ev_pack_bienvenida_abierto_' + id) ||
                           (typeof userStats !== 'undefined' && (userStats.packBienvenidaAbierto === true || esVeteranoYaActivo));
    
    // Detecta si completó la partida O si la abandonó antes de terminar
    const jugoOAbandono = localStorage.getItem('ev_primera_partida_finalizada_' + id) || 
                          localStorage.getItem('ev_primera_partida_finalizada_global') ||
                          localStorage.getItem('ev_primera_partida_iniciada_' + id) ||
                          localStorage.getItem('ev_primera_partida_iniciada_global');

    // Si ya tuvo contacto con el juego y aún no abrió su sobre de bienvenida
    if (jugoOAbandono && !sobreYaAbierto) {
        setTimeout(() => {
            // Chequear que el usuario realmente esté en la interfaz principal sin otros modales encima
            const rankingModal = document.getElementById('ranking-modal');
            const videoModal = document.getElementById('video-modal');
            const orderModal = document.getElementById('order-modal');
            const ligaModal = document.getElementById('liga-amigos-modal');

            const algunModalAbierto = (rankingModal && rankingModal.style.display === 'flex') ||
                                      (videoModal && videoModal.style.display === 'flex') ||
                                      (orderModal && orderModal.style.display === 'flex') ||
                                      (ligaModal && ligaModal.style.display === 'flex');

            if (!algunModalAbierto) {
                const modal = document.getElementById('modal-pack-bienvenida');
                if (modal) {
                    const cerrado = document.getElementById('ev-pack-cerrado');
                    const revelado = document.getElementById('ev-pack-revelado');
                    const foil = document.getElementById('ev-welcome-foil-stage');
                    if (foil) foil.classList.remove('is-tearing');
                    if (cerrado) {
                        cerrado.classList.remove('ev-pack-abriendo');
                        cerrado.style.display = 'flex';
                    }
                    if (revelado) revelado.style.display = 'none';
                    modal.style.display = 'flex';
                    modal.scrollTop = 0;
                }
            }
        }, 350);
    }
}

window.voltearCartaPick = function(elemento, avatarId) {
    if (!elemento.classList.contains('is-flipped')) {
        reproducirSonidoApertura(2);
        elemento.classList.add('is-flipped');
    } else {
        seleccionarCapitanInicial(avatarId);
    }
};

window.cerrarSobreBienvenida = function() {
    const modal = document.getElementById('modal-pack-bienvenida');
    if (modal) modal.style.display = 'none';
};

// 💥 2. Animación física de rasgado al tocar "Abrir Sobre" (Bienvenida 2.0)
function animarAperturaSobre() {
    const sobre = document.getElementById('ev-pack-cerrado');
    const foil = document.getElementById('ev-welcome-foil-stage');
    if (foil && foil.classList.contains('is-tearing')) return;

    reproducirSonidoApertura(4);
    if (foil) {
        foil.classList.add('is-tearing');
    } else if (sobre) {
        sobre.classList.add('ev-pack-abriendo');
    }

    setTimeout(() => {
        if (sobre) sobre.style.display = 'none';
        if (foil) foil.classList.remove('is-tearing');
        if (typeof dispararEfectoPackOpening === 'function') dispararEfectoPackOpening('#34d399');

        const contenedorGrilla = document.getElementById('ev-pack-grilla-iniciales');
        contenedorGrilla.innerHTML = '';

        // Filtrar los 6 jugadores de Nivel 0
        const iniciales = AVATARES_LISTA.filter(a => a.nivel === 0 && !a.exclusivo);
        iniciales.forEach(jugador => {
            const item = document.createElement('div');
            item.className = 'ev-card-pick';
            item.setAttribute('onclick', `voltearCartaPick(this, '${jugador.id}')`);
            item.innerHTML = `
                <div class="ev-card-pick-inner">
                    <!-- DORSO 2.0 (LOGO ÓPTICAMENTE CENTRADO) -->
                    <div class="ev-card-pick-back">
                        <div class="ev-card-back-pattern"></div>
                        <div class="ev2-pick-back-medallion">
                            <img src="logo-cartas.webp" alt="EV">
                        </div>
                        <span class="ev-card-back-text">TOCÁ PARA REVELAR</span>
                    </div>
                    <!-- FRENTE (JUGADOR REVELADO) -->
                    <div class="ev-card-pick-front">
                        <div class="ev-card-pick-avatar-wrap">
                            <img src="${jugador.id}" alt="${jugador.label}">
                        </div>
                        <span class="ev-card-pick-name">${jugador.label}</span>
                        <div class="ev-card-pick-btn">ELEGIR CAPITÁN</div>
                    </div>
                </div>
            `;
            contenedorGrilla.appendChild(item);
        });

        document.getElementById('ev-pack-revelado').style.display = 'flex';
        const modalPack = document.getElementById('modal-pack-bienvenida');
        if (modalPack) modalPack.scrollTop = 0;
    }, 760);
}

// 👑 3. Selección del Capitán Inicial
function seleccionarCapitanInicial(avatarId) {
    const id = getUserId();
    // 1. Guardar en almacenamiento y en la preferencia nativa exacta del juego vinculada al usuario
    const avatarIdNorm = typeof normalizarAvatarId === 'function' ? normalizarAvatarId(avatarId) : avatarId;
    localStorage.setItem('ev_avatar_seleccionado_' + id, avatarIdNorm);
    localStorage.setItem('ev_pack_bienvenida_abierto_' + id, 'true');
    localStorage.setItem('ev_pack_bienvenida_abierto_global', 'true'); // Candado definitivo: nunca más vuelve a abrirse
    if (typeof userStats !== 'undefined') userStats.packBienvenidaAbierto = true;
    setPref('ev_avatar_hair', avatarIdNorm);

    // 2. Sincronizar el input de personalización del perfil si está en pantalla
    const hairInput = document.getElementById('avatar-hair-input');
    if (hairInput) {
        hairInput.value = avatarIdNorm;
    }

    // 3. Renderizar el avatar directamente dentro del contenedor oficial de la carta FUT
    const futContainer = document.getElementById('fut-avatar-live-container');
    if (futContainer) {
        futContainer.innerHTML = generarAvatarHTML(avatarIdNorm);
    }

    // 4. Ejecutar la función nativa de actualización en vivo de la carta
    if (typeof actualizarAvatarLive === 'function') {
        actualizarAvatarLive();
    }

    // 5. Redibujar el botón de perfil con el nuevo avatar en la barra superior
    if (typeof renderizarBotonLogin === 'function') {
        renderizarBotonLogin();
    }

    // 6. Persistir en estadísticas y asegurar subida a la nube aunque la sesión recién haya cargado
    guardarStats();
    if (typeof programarSyncCartaNube === 'function') {
        programarSyncCartaNube(250);
    }

    // 7. Cerrar el sobre de bienvenida y confirmar
    const modal = document.getElementById('modal-pack-bienvenida');
    if (modal) modal.style.display = 'none';

    showToast(`¡Elegiste a ${obtenerNombreAvatar(avatarId)} como tu capitán! `, 'ph-check-circle', 'success');
}

// 💥 Fase 1 -> Fase 2: Rasgar el sobre metálico evolutivo y revelar la carta del jugador
window.abrirSobreRecompensa = function() {
    const foil = document.getElementById('ev-reward-foil-stage');
    const packStage = document.getElementById('ev-reward-pack-stage');
    const cardStage = document.getElementById('ev-reward-card-stage');
    if (!packStage || !cardStage) return;
    if (foil && foil.classList.contains('is-tearing')) return;

    const ctx = window._evSobreRecompensaActual || {
        tier: obtenerTierSobrePorNivel(1),
        esDt: false
    };

    reproducirSonidoApertura(ctx.tier.tierNum);
    if (foil) foil.classList.add('is-tearing');

    setTimeout(() => {
        packStage.style.display = 'none';
        if (foil) foil.classList.remove('is-tearing');

        const headline = document.getElementById('ev-reward-headline');
        if (headline) {
            if (ctx.tier.tierNum >= 6) {
                headline.textContent = ctx.esDt ? '¡DT LEYENDA REVELADO!' : '¡WALKOUT ÍCONO!';
            } else {
                headline.textContent = ctx.esDt ? '¡DIRECTOR TÉCNICO REVELADO!' : '¡FICHAJE REVELADO!';
            }
        }

        cardStage.style.display = 'flex';
        if (typeof dispararEfectoPackOpening === 'function') {
            dispararEfectoPackOpening(ctx.tier.accentHex);
        }
        if (typeof lanzarConfetti === 'function') {
            setTimeout(() => lanzarConfetti(ctx.tier.tierNum >= 3 ? 'oro' : 'estadio'), 140);
        }
    }, 760);
};

// Compatibilidad con llamadas previas
window.voltearCartaPremio = function() {
    window.abrirSobreRecompensa();
};

// 🏆 4. Verificador de Recompensa al Subir de Nivel (solo niveles recién desbloqueados + sincronizado en nube)
function comprobarRecompensaNivel(nivelActual, nivelAnterior = null) {
    const id = getUserId();
    const nivelNum = Number(nivelActual);
    if (!Number.isFinite(nivelNum) || nivelNum <= 0) return;

    const normId = (v) => String(v || '').replace(/\.png$/i, '.webp').trim();

    let vistasLocal = [];
    try { vistasLocal = JSON.parse(localStorage.getItem('ev_recompensas_vistas_' + id) || '[]'); } catch (e) {}
    const vistasStats = (typeof userStats !== 'undefined' && Array.isArray(userStats.recompensasVistas))
        ? userStats.recompensasVistas
        : [];
    const recompensasVistasSet = new Set([...vistasLocal, ...vistasStats].map(normId).filter(Boolean));

    // Piso estricto: nunca mostrar recompensas de niveles ya superados anteriormente
    const pisoGuardado = (typeof userStats !== 'undefined' && userStats.nivelRecompensaVisto !== undefined)
        ? Number(userStats.nivelRecompensaVisto) || 0
        : 0;
    const pisoSalto = (nivelAnterior !== null && nivelAnterior !== undefined)
        ? Number(nivelAnterior)
        : (window._rangoRecompensaActivo ? Number(window._rangoRecompensaActivo.desde) : Math.max(0, nivelNum - 1));
    const pisoFinal = Math.max(pisoGuardado, pisoSalto);

    // Marcamos automáticamente como vistos todos los avatares de niveles <= pisoFinal
    AVATARES_LISTA.forEach(a => {
        if (!a.exclusivo && a.nivel > 0 && a.nivel <= pisoFinal) {
            recompensasVistasSet.add(normId(a.id));
        }
    });

    // Buscar ÚNICAMENTE avatares recién desbloqueados en el rango (pisoFinal, nivelNum]
    const nuevoFichaje = AVATARES_LISTA.find(a =>
        !a.exclusivo &&
        a.nivel > pisoFinal &&
        a.nivel <= nivelNum &&
        !recompensasVistasSet.has(normId(a.id))
    );

    if (!nuevoFichaje) {
        // Ya no quedan premios pendientes en este salto de nivel -> fijamos el tope visto en local y nube
        window._rangoRecompensaActivo = null;
        const arrFinal = Array.from(recompensasVistasSet);
        localStorage.setItem('ev_recompensas_vistas_' + id, JSON.stringify(arrFinal));
        if (typeof userStats !== 'undefined') {
            userStats.recompensasVistas = arrFinal;
            userStats.nivelRecompensaVisto = Math.max(pisoFinal, nivelNum);
            if (typeof guardarStats === 'function') guardarStats();
        }
        return;
    }

    // Preservar el rango activo mientras queden fichajes del mismo salto de nivel
    window._rangoRecompensaActivo = { desde: pisoFinal, hasta: nivelNum };

    // Registrar como visto en localStorage + userStats + Supabase
    recompensasVistasSet.add(normId(nuevoFichaje.id));
    const arrActualizado = Array.from(recompensasVistasSet);
    localStorage.setItem('ev_recompensas_vistas_' + id, JSON.stringify(arrActualizado));
    if (typeof userStats !== 'undefined') {
        userStats.recompensasVistas = arrActualizado;
        const quedanEnEsteNivel = AVATARES_LISTA.some(a =>
            !a.exclusivo &&
            a.nivel > pisoFinal &&
            a.nivel <= nuevoFichaje.nivel &&
            !recompensasVistasSet.has(normId(a.id))
        );
        if (!quedanEnEsteNivel) {
            userStats.nivelRecompensaVisto = Math.max(pisoGuardado, nuevoFichaje.nivel);
        }
        if (typeof guardarStats === 'function') guardarStats();
    }

    // Configurar el Sobre Evolutivo 2.0 según el nivel del fichaje
    const tier = obtenerTierSobrePorNivel(nuevoFichaje.nivel);
    const esDt = typeof esAvatarDT === 'function' && esAvatarDT(nuevoFichaje.id);
    const grlVal = (typeof obtenerOvrJugador === 'function')
        ? obtenerOvrJugador(nuevoFichaje.id)
        : ((typeof NIVELES !== 'undefined' && NIVELES[nuevoFichaje.nivel]) ? NIVELES[nuevoFichaje.nivel].ovr : 60);

    window._evSobreRecompensaActual = { fichaje: nuevoFichaje, tier, grl: grlVal, esDt };

    const containerBox = document.getElementById('ev-reward-container-box');
    const foilStage = document.getElementById('ev-reward-foil-stage');
    if (containerBox) {
        containerBox.classList.remove(...EV2_TIER_CLASSES_ALL);
        containerBox.classList.add(tier.tierClass);
    }
    if (foilStage) {
        foilStage.classList.remove(...EV2_TIER_CLASSES_ALL, 'is-tearing');
        foilStage.classList.add(tier.tierClass);
    }

    // Reset a Fase 1 (Sobre Cerrado)
    const packStage = document.getElementById('ev-reward-pack-stage');
    const cardStage = document.getElementById('ev-reward-card-stage');
    if (packStage) packStage.style.display = 'flex';
    if (cardStage) cardStage.style.display = 'none';

    const lvlTag = document.getElementById('ev-reward-level-tag');
    if (lvlTag) lvlTag.textContent = `NIVEL ${nuevoFichaje.nivel} ALCANZADO`;

    const headline = document.getElementById('ev-reward-headline');
    if (headline) headline.textContent = esDt ? '¡NUEVO DT DESBLOQUEADO!' : '¡NUEVO SOBRE DESBLOQUEADO!';

    const kickerEl = document.getElementById('ev-reward-foil-kicker');
    if (kickerEl) kickerEl.textContent = `${tier.kicker} · NV. ${nuevoFichaje.nivel}`;

    const titleEl = document.getElementById('ev-reward-foil-title');
    if (titleEl) titleEl.innerHTML = tier.titleHtml;

    const footEl = document.getElementById('ev-reward-foil-foot');
    if (footEl) footEl.textContent = esDt ? 'DIRECTOR TÉCNICO' : tier.footLabel;

    const btnAbrir = document.getElementById('ev-btn-abrir-recompensa');
    if (btnAbrir) {
        btnAbrir.className = `ev2-cta-btn ${tier.btnClass}`;
        btnAbrir.textContent = tier.btnOpenText;
    }

    // Precargar Fase 2 (Carta Revelada con GRL y Tier)
    const ovrEl = document.getElementById('ev-reward-ovr');
    if (ovrEl) ovrEl.textContent = grlVal;

    const tierPillEl = document.getElementById('ev-reward-tier-pill');
    if (tierPillEl) tierPillEl.textContent = `${esDt ? 'DT' : tier.tierShort} · NV. ${nuevoFichaje.nivel}`;

    const imgEl = document.getElementById('ev-reward-img');
    if (imgEl) imgEl.src = nuevoFichaje.id;

    const nameEl = document.getElementById('ev-reward-name');
    if (nameEl) nameEl.textContent = nuevoFichaje.label;

    const subEl = document.getElementById('ev-reward-sub');
    if (subEl) subEl.textContent = esDt ? 'DIRECTOR TÉCNICO DESBLOQUEADO' : tier.subRevealed;

    const btnEquipar = document.getElementById('ev-btn-equipar-premio');
    if (btnEquipar) {
        btnEquipar.className = `ev2-cta-btn ${tier.btnClass}`;
        btnEquipar.onclick = () => {
            seleccionarCapitanInicial(nuevoFichaje.id);
            cerrarModalRecompensa();
        };
    }

    const modalPremio = document.getElementById('modal-recompensa-avatar');
    if (modalPremio) {
        modalPremio.style.display = 'flex';
        modalPremio.scrollTop = 0;
    }
    if (typeof dispararEfectoPackOpening === 'function') {
        dispararEfectoPackOpening(tier.accentHex);
    }
}

function cerrarModalRecompensa() {
    if (typeof window.detenerConfetti === 'function') window.detenerConfetti();
    document.getElementById('modal-recompensa-avatar').style.display = 'none';

    // Si hubo más de un fichaje desbloqueado en la misma subida de nivel, abre SOLO el siguiente del mismo salto
    setTimeout(() => {
        if (window._rangoRecompensaActivo) {
            comprobarRecompensaNivel(window._rangoRecompensaActivo.hasta, window._rangoRecompensaActivo.desde);
        }
    }, 350);
}

// El sobre de bienvenida ahora se activa únicamente al finalizar la primera partida

function obtenerNivelAvatar(id) {
    const idLimpio = (id || '').replace(/\.png$/i, '.webp');
    const item = AVATARES_LISTA.find(a => a.id === idLimpio);
    return (item && item.nivel !== undefined) ? item.nivel : 0;
}

window.cambiarAvatarPaso = function(direccion) {
    const input = document.getElementById('avatar-hair-input');
    if (!input) return;
    const lista = obtenerAvataresVisibles();
    if (!lista.length) return;
    let valActual = (input.value || '1.webp').replace(/\.png$/i, '.webp');
    let idx = lista.findIndex(a => a.id === valActual);
    if (idx === -1) idx = 0;
    idx = (idx + direccion + lista.length) % lista.length;
    const nuevo = lista[idx];
    input.value = nuevo.id;
    actualizarAvatarLive();
};

window.abrirModalSelectorAvatar = function() {
    const m = document.getElementById('avatar-selector-modal');
    if (!m) return;
    m.style.display = 'flex';
    renderizarAvataresGrid();
};

window.cerrarModalSelectorAvatar = function() {
    const m = document.getElementById('avatar-selector-modal');
    if (m) m.style.display = 'none';
};

function renderizarAvataresGrid() {
    const container = document.getElementById('avatares-grid-container');
    const subInfo = document.getElementById('avatar-modal-sub-info');
    if (!container) return;

    const actual = (document.getElementById('avatar-hair-input')?.value || '1.webp').replace(/\.png$/i, '.webp');
    const miNivel = (typeof userStats !== 'undefined' && userStats.nivelActual !== undefined) ? userStats.nivelActual : 0;
    const visibles = obtenerAvataresVisibles();
    const cuentaEsp = esCuentaEspecialActiva();
    const ordenados = [...visibles].sort((a, b) => (b.exclusivo ? 1 : 0) - (a.exclusivo ? 1 : 0));
    const desbloqueadosCount = visibles.filter(a => (a.exclusivo && cuentaEsp) || (!a.exclusivo && miNivel >= a.nivel)).length;

    if (subInfo) {
        subInfo.innerHTML = `Tu rango: <b>Nivel ${miNivel}</b> · Desbloqueados: <b style="color:var(--accent-color);">${desbloqueadosCount} / ${visibles.length}</b>`;
    }

    container.innerHTML = ordenados.map(item => {
        const isSel = item.id === actual;
        const isLocked = item.exclusivo ? !cuentaEsp : (miNivel < item.nivel);
        
        let overlayHTML = '';
        if (isLocked) {
            overlayHTML = `
            <div class="avatar-grid-lock-mask">
                <i class="ph-fill ph-lock-key"></i>
                <span>NV. ${item.nivel}</span>
            </div>`;
        }

        return `
        <div class="avatar-grid-card ${isSel ? 'selected' : ''} ${isLocked ? 'locked' : 'unlocked'}" 
             onclick="seleccionarAvatarDirecto('${item.id}', ${item.nivel})">
            <div class="avatar-grid-img-wrap">
                <img src="${item.id}?v=20261224_2" alt="${item.label}" class="${isLocked ? 'avatar-locked-blur' : ''}" decoding="async" loading="lazy">
                ${overlayHTML}
            </div>
            <span>${item.label}</span>
        </div>`;
    }).join('');
}

window.seleccionarAvatarDirecto = function(id, nivelReq) {
    const miNivel = (typeof userStats !== 'undefined' && userStats.nivelActual !== undefined) ? userStats.nivelActual : 0;
    const esExcl = esAvatarExclusivo(id);
    if (esExcl) {
        if (!esCuentaEspecialActiva()) return;
    } else if (miNivel < nivelReq) {
        showToast(`¡Este futbolista se desbloquea en el Nivel ${nivelReq}! 🔒`, 'ph-lock-key', 'warning');
        return;
    }

    const input = document.getElementById('avatar-hair-input');
    if (input) input.value = id;
    const idNorm = normalizarAvatarId(id);
    setPref('ev_avatar_hair', idNorm);
    localStorage.setItem('ev_avatar_seleccionado_' + getUserId(), idNorm);
    {
        const u = obtenerUsuarioLogueado();
        const cache = window.cacheAvataresUsuarios || cacheAvataresUsuarios;
        const nickCache = (getPref('ev_custom_nick', '') || (u && u.name ? u.name.split(' ')[0] : '') || '').trim().toLowerCase();
        if (cache && nickCache) cache[nickCache] = idNorm;
    }
    actualizarAvatarLive();
    if (typeof renderizarBotonLogin === 'function') renderizarBotonLogin();
    programarSyncCartaNube(350);
    cerrarModalSelectorAvatar();
};



const POSICIONES_NOMBRES = {
    'POR': 'Arquero', 'DFC': 'Defensor Central', 'LD': 'Lateral Der.', 'LI': 'Lateral Izq.',
    'MCD': 'Medio Defensivo', 'MC': 'Mediocentro', 'MCO': 'Medio Ofensivo', 'MI': 'Medio Izq.',
    'MD': 'Medio Der.', 'EI': 'Extremo Izq.', 'ED': 'Extremo Der.', 'SD': 'Segundo Del.',
    'DC': 'Delantero', 'DT': 'Director Técnico'
};

// 📋 FORMACIONES_TACTICAS migrado a: js/carrera.js

// (Variables de formación táctica declaradas arriba)

window.cambiarFormacionTactica = function(fKey) {
    if (!FORMACIONES_TACTICAS[fKey]) return;
    formacionTacticaActual = fKey;
    nodoPosicionSeleccionadoIdx = null;
    renderizarCanchaTactica();
};

window.renderizarCanchaTactica = function() {
    const container = document.getElementById('pitch-tactical-nodes');
    const tabs = document.querySelectorAll('.pitch-form-tab');
    if (!container) return;

    const f = FORMACIONES_TACTICAS[formacionTacticaActual] || FORMACIONES_TACTICAS['4-3-3'];
    const posActual = document.getElementById('avatar-pos-input')?.value || 'DC';

    tabs.forEach(t => t.classList.toggle('active', t.dataset.form === formacionTacticaActual));

    if (posActual === 'DT') {
        nodoPosicionSeleccionadoIdx = -1;
    } else {
        if (nodoPosicionSeleccionadoIdx === null || nodoPosicionSeleccionadoIdx < 0 || !f.posiciones[nodoPosicionSeleccionadoIdx] || f.posiciones[nodoPosicionSeleccionadoIdx].pos !== posActual) {
            const idxGuardado = parseInt(getPref('ev_user_pos_idx', '-1'));
            if (idxGuardado >= 0 && f.posiciones[idxGuardado] && f.posiciones[idxGuardado].pos === posActual) {
                nodoPosicionSeleccionadoIdx = idxGuardado;
            } else {
                const foundIdx = f.posiciones.findIndex(p => p.pos === posActual);
                nodoPosicionSeleccionadoIdx = foundIdx !== -1 ? foundIdx : 0;
            }
        }
    }

    container.innerHTML = f.posiciones.map((item, idx) => {
        const isSel = (posActual !== 'DT') && (idx === nodoPosicionSeleccionadoIdx);
        return `<button type="button" class="pitch-pos-node ${isSel ? 'active' : ''}" data-pos="${item.pos}" style="top: ${item.top}; left: ${item.left};" onclick="seleccionarPosicionCancha('${item.pos}', ${idx})">${item.pos}</button>`;
    }).join('');

    const dtBtn = document.querySelector('.dt-node');
    if (dtBtn) dtBtn.classList.toggle('active', posActual === 'DT');
};

window.togglePitchPicker = function(el) {
    const pitchContainer = document.getElementById('pitch-picker-dropdown');
    const triggerEl = el || document.getElementById('evc-pos-trigger-btn');
    const chev = triggerEl ? triggerEl.querySelector('.pitch-chevron, .evc-pos-chevron') : document.querySelector('.pitch-chevron, .evc-pos-chevron');
    if (pitchContainer) {
        const isOpen = pitchContainer.classList.toggle('open');
        if (triggerEl) triggerEl.classList.toggle('open', isOpen);
        if (chev && chev.classList.contains('pitch-chevron')) {
            chev.className = isOpen ? 'ph-bold ph-caret-up pitch-chevron' : 'ph-bold ph-caret-down pitch-chevron';
        }
        if (isOpen) renderizarCanchaTactica();
    }
};

window.seleccionarPosicionCancha = function(pos, idx = null, opts = {}) {
    const esSilencioso = Boolean(opts && opts.silent);
    const input = document.getElementById('avatar-pos-input');
    const label = document.getElementById('pitch-pos-selected-name');
    const headerPreview = document.getElementById('pitch-header-preview');
    const fullNameEl = document.getElementById('evc-pos-fullname');
    const nombrePos = POSICIONES_NOMBRES[pos] || pos;
    const textoCompleto = `${pos} — ${nombrePos}`;
    if (input) input.value = pos;
    if (label) label.textContent = textoCompleto;
    if (headerPreview) headerPreview.textContent = pos;
    if (fullNameEl) fullNameEl.textContent = nombrePos;

    if (pos === 'DT') {
        nodoPosicionSeleccionadoIdx = -1;
        if (!esSilencioso) setPref('ev_user_pos_idx', -1);
    } else {
        if (idx !== null) {
            nodoPosicionSeleccionadoIdx = idx;
            if (!esSilencioso) setPref('ev_user_pos_idx', idx);
        }
        const actual = FORMACIONES_TACTICAS[formacionTacticaActual];
        const estaEnActual = actual && actual.posiciones.some(p => p.pos === pos);
        if (!estaEnActual) {
            for (let k in FORMACIONES_TACTICAS) {
                const found = FORMACIONES_TACTICAS[k].posiciones.findIndex(p => p.pos === pos);
                if (found !== -1) {
                    formacionTacticaActual = k;
                    nodoPosicionSeleccionadoIdx = found;
                    if (!esSilencioso) setPref('ev_user_pos_idx', found);
                    break;
                }
            }
        }
    }

    if (!esSilencioso) {
        setPref('ev_user_pos', pos);
    }
    renderizarCanchaTactica();
    actualizarAvatarLive();
    if (!esSilencioso) {
        if (typeof renderizarBotonLogin === 'function') renderizarBotonLogin();
        programarSyncCartaNube(450);
    }
};

window.actualizarAvatarLive = function() {
    const hInput = document.getElementById('avatar-hair-input');
    const hLabel = document.getElementById('avatar-hair-label');

    if (hInput) {
        const imgId = normalizarAvatarId(hInput.value || '1.webp');
        const container = document.getElementById('fut-avatar-live-container');
        if (container) { container.innerHTML = generarAvatarHTML(imgId); }

        const bloq = esAvatarBloqueado(imgId);
        if (hLabel) {
            hLabel.textContent = bloq ? 'Elegir jugador' : obtenerNombreAvatar(imgId);
        }
        const avThumb = document.getElementById('evc-avatar-thumb');
        if (avThumb) {
            avThumb.src = imgId + '?v=20261224_2';
            avThumb.classList.toggle('avatar-locked-blur', bloq);
        }
    }

    const posInput = document.getElementById('avatar-pos-input');
    if(posInput) { const futPos = document.getElementById('fut-pos-display');if(futPos) futPos.textContent = posInput.value; }
    const logoInput = document.getElementById('avatar-logo-input');
    if(logoInput) { 
        const urlEscudo = obtenerUrlEscudo(logoInput.value);
        const futClub = document.getElementById('fut-club-display');
        if(futClub) {
            futClub.src = urlEscudo;
            futClub.setAttribute('referrerpolicy', 'no-referrer');
        }
        const logoPrev = document.getElementById('avatar-logo-preview');
        if (logoPrev) {
            logoPrev.src = urlEscudo;
            logoPrev.setAttribute('referrerpolicy', 'no-referrer');
        }
    }
};

// 🛡️ VALIDADOR GLOBAL DE UNICIDAD DE APODOS (RESERVA HISTÓRICA TOTAL)
async function verificarApodoDisponible(apodoBuscado) {
    if (!supabaseClient || !apodoBuscado) return true;
    const apodoLimpio = apodoBuscado.trim();
    if (!apodoLimpio) return false;

    const u = obtenerUsuarioLogueado();
    const miEmail = (u && u.email) ? u.email.trim().toLowerCase() : '';
    const miId = typeof obtenerIdNube === 'function' ? obtenerIdNube() : getUserId();
    const apodoLower = apodoLimpio.toLowerCase();

    try {
        // 1. Verificamos en la tabla de rankings históricos (todos los modos y ligas)
        const { data: filasRanking, error: errRanking } = await supabaseClient
            .from('ranking')
            .select('nombre, email')
            .ilike('nombre', apodoLimpio)
            .limit(50);

        if (!errRanking && filasRanking && filasRanking.length > 0) {
            for (const fila of filasRanking) {
                if ((fila.nombre || '').trim().toLowerCase() === apodoLower) {
                    const emailFila = (fila.email || '').trim().toLowerCase();
                    // Si el apodo pertenece a tu misma cuenta de Google, te lo permite conservar
                    if (miEmail && emailFila && emailFila === miEmail) {
                        continue;
                    }
                    return false; // Ya fue utilizado históricamente en el ranking
                }
            }
        }

        // 2. Verificamos en los perfiles guardados de la nube (inspección directa en memoria)
        try {
            const { data: perfilesNube } = await supabaseClient
                .from('perfiles')
                .select('id_usuario, datos_juego');

            if (perfilesNube && perfilesNube.length > 0) {
                for (const p of perfilesNube) {
                    const nickGuardado = (p.datos_juego?.preferencias?.custom_nick || '').trim().toLowerCase();
                    if (nickGuardado === apodoLower) {
                        if (p.id_usuario === miId) {
                            continue; // Es tu propio perfil (autenticado o anónimo)
                        }
                        return false; // Apodo reservado por un perfil de la nube
                    }
                }
            }
        } catch (e) {
            console.warn("Aviso al comprobar perfiles:", e);
        }

        // 3. Verificamos en historiales de duelos 1 vs 1 (victorias y derrotas)
        try {
            const [{ data: victorias }, { data: derrotas }] = await Promise.all([
                supabaseClient.from('victorias_versus').select('nombre, id_usuario').ilike('nombre', apodoLimpio).limit(20),
                supabaseClient.from('derrotas_versus').select('nombre, id_usuario').ilike('nombre', apodoLimpio).limit(20)
            ]);

            const partidasVersus = [...(victorias || []), ...(derrotas || [])];
            for (const partida of partidasVersus) {
                if ((partida.nombre || '').trim().toLowerCase() === apodoLower) {
                    if (partida.id_usuario === miId) {
                        continue;
                    }
                    return false; // Registrado en duelos 1v1 históricos
                }
            }
        } catch (e) {}

        return true; // Apodo 100% disponible
    } catch (err) {
        console.error("Error al validar disponibilidad del apodo:", err);
        return true;
    }
}

async function guardarPersonalizacion(){
    const u = obtenerUsuarioLogueado();
    const nickViejo = getPref('ev_custom_nick', '') || (u ? u.name.split(' ')[0] : 'Anónimo');
    
    const nickInput = document.getElementById('avatar-nick-input');
    let nickNuevo = nickViejo;
    if (nickInput && nickInput.value.trim() !== '') {
        nickNuevo = nickInput.value.trim().substring(0, 16);
    }

    // 🔒 Si el usuario intenta cambiar el apodo o asignar uno nuevo, se valida disponibilidad
    if (nickNuevo.toLowerCase() !== nickViejo.toLowerCase()) {
        const disponible = await verificarApodoDisponible(nickNuevo);
        if (!disponible) {
            showToast(`El apodo "${nickNuevo}" ya pertenece a otro jugador. Elegí otro 🚫`, 'ph-warning-circle', 'danger');
            if (nickInput) nickInput.value = nickViejo;
            const futName = document.getElementById('fut-name-display');
            if (futName) futName.textContent = nickViejo || (u ? u.name.split(' ')[0] : 'Jugador');
            return;
        }
    }

    // 1. Validar avatar ANTES de mutar localStorage (permite a Nivel <50 guardar apodo/escudo/tema si mantienen su avatar actual o default)
    const hairInput = document.getElementById('avatar-hair-input');
    let avatarFinalGuardar = null;
    if (hairInput) {
        const avElegido = normalizarAvatarId(hairInput.value);
        const avPrevio = normalizarAvatarId(getPref('ev_avatar_hair', '1.webp'));
        const nivelReq = obtenerNivelAvatar(avElegido);
        const nivelUser = (typeof userStats !== 'undefined' && userStats.nivelActual !== undefined) ? userStats.nivelActual : 0;
        const esMismoODefault = (avElegido === avPrevio || avElegido === '1.webp');
        const esExclAv = esAvatarExclusivo(avElegido);
        const permisoExclAv = esExclAv && esCuentaEspecialActiva();
        if (esExclAv && !permisoExclAv) {
            showToast('Este futbolista no está disponible para tu cuenta 🔒', 'ph-lock-key', 'warning');
            return;
        }
        if (!permisoExclAv && nivelUser < nivelReq && !esMismoODefault) {
            showToast(`¡Este futbolista se desbloquea en el Nivel ${nivelReq}! Seguí sumando XP 🔒`, 'ph-lock-key', 'warning');
            return;
        }
        if (permisoExclAv || nivelUser >= nivelReq || esMismoODefault) {
            avatarFinalGuardar = avElegido;
        }
    }

    // 2. Guardado atómico de todos los atributos
    const posSelect = document.getElementById('avatar-pos-input');
    if (posSelect) {
        setPref('ev_user_pos', posSelect.value);
        const futPos = document.getElementById('fut-pos-display');
        if (futPos) futPos.textContent = posSelect.value;
    }

    const themeInput = document.getElementById('card-theme-input');
    if (themeInput) {
        const temasPermitidos = obtenerTemasVisibles().map(t => t.k);
        const thFinal = temasPermitidos.includes(themeInput.value) ? themeInput.value : 'arg';
        setPref('ev_card_theme', thFinal);
    }
    
    setPref('ev_custom_nick', nickNuevo);
    const futName = document.getElementById('fut-name-display');
    if (futName) {
        futName.textContent = nickNuevo || (u ? u.name.split(' ')[0] : 'Jugador');
    }

    if (avatarFinalGuardar) {
        setPref('ev_avatar_hair', avatarFinalGuardar);
        localStorage.setItem('ev_avatar_seleccionado_' + getUserId(), avatarFinalGuardar);
    }

    {
        const avVal = normalizarAvatarId(avatarFinalGuardar || getPref('ev_avatar_hair', '1.webp'));
        const cache = window.cacheAvataresUsuarios || cacheAvataresUsuarios;
        const cacheNiv = window.cacheAvataresNivel || cacheAvataresNivel;
        const nickCache = (nickNuevo || (u && u.name ? u.name.split(' ')[0] : '') || '').trim().toLowerCase();
        if (cache && nickCache) cache[nickCache] = avVal;
        if (cacheNiv && nickCache) cacheNiv[nickCache] = (typeof userStats !== 'undefined' && userStats.nivelActual !== undefined) ? userStats.nivelActual : 0;
    }

    const logoInput = document.getElementById('avatar-logo-input');
    if (logoInput) setPref('ev_avatar_logo', logoInput.value);

    // Marcamos timestamp local de personalización para que una carga tardía desde la nube nunca pise este guardado
    const localUidSave = getUserId();
    localStorage.setItem('ev_prefs_dirty_ts_' + localUidSave, String(Date.now()));

    // 3. Refresco en vivo de la carta e interfaz
    actualizarAvatarLive();
    renderizarBotonLogin();
    ancestralHeaderNivel();

    const futOvr = document.querySelector('.fut-ovr');
    if (futOvr) {
        const n = NIVELES[calcularNivelIdx(userStats.xpTotal)];
        futOvr.textContent = n.ovr;
    }

    const cardEl = document.getElementById('fut-card-main');
    if (cardEl) {
        let th = getPref('ev_card_theme', 'arg');
        const validThemes = obtenerTemasVisibles().map(t => t.k);
        if (!validThemes.includes(th)) th = 'arg';
        cardEl.className = 'fut-card ' + th;
    }

    // 4. Guardado local atómico + persistencia garantizada en nube (un solo upsert confirmado)
    const saveBtnEl = document.querySelector('#customization-panel-wrapper .evc-save-btn');
    const saveBtnPrevHtml = saveBtnEl ? saveBtnEl.innerHTML : '';
    if (saveBtnEl) {
        saveBtnEl.disabled = true;
        saveBtnEl.innerHTML = '<i class="ph-bold ph-circle-notch animate-spin"></i> Guardando...';
    }
    let syncNubeOk = false;
    try {
        // Persistimos stats localmente primero sin disparar un upsert paralelo duplicado
        const toSaveLocal = {
            ...userStats,
            ligas5: [...(userStats.ligas5 || [])],
            triviasDescubiertas: [...(userStats.triviasDescubiertas || [])],
            votosEstadios: [...(userStats.votosEstadios || [])],
            ligasExploradas: [...(userStats.ligasExploradas || [])]
        };
        localStorage.setItem('ev_user_stats_' + localUidSave, JSON.stringify(toSaveLocal));
        if (typeof actualizarChipsV2HeaderYHome === 'function') actualizarChipsV2HeaderYHome();

        syncNubeOk = await flushPreferenciasCartaANube();
    } catch (errSync) {
        console.warn('Error al confirmar guardado en nube:', errSync);
    } finally {
        if (saveBtnEl) {
            saveBtnEl.disabled = false;
            saveBtnEl.innerHTML = saveBtnPrevHtml || 'Guardar cambios';
        }
    }

    if (document.getElementById('customization-panel-wrapper')?.classList.contains('open')) {
        toggleCustomization();
    }

    if (syncNubeOk) {
        showToast('¡Personalización guardada! 🎉', 'ph-check-circle', 'success');
    } else {
        showToast('Guardado en este dispositivo. Se sincronizará al volver la conexión.', 'ph-cloud-arrow-up', 'info');
    }

    // 3. Sincronización asíncrona de apodo en TODOS los rankings y ligas
        if (nickViejo.toLowerCase() !== nickNuevo.toLowerCase() && typeof supabaseClient !== 'undefined' && supabaseClient) {
            actualizarApodoEnTodoElSistema(nickViejo, nickNuevo);
        }
    }

async function actualizarApodoEnTodoElSistema(nickViejo, nickNuevo) {
    if (!supabaseClient || !nickNuevo) return;
    const u = obtenerUsuarioLogueado();
    const miEmail = (u && u.email) ? u.email.trim() : '';
    const idUser = typeof obtenerIdNube === 'function' ? obtenerIdNube() : getUserId();
    const vLimpio = (nickViejo || '').trim();
    const nLimpio = (nickNuevo || '').trim();

    try {
        // 1. Ejecutar función maestra en Supabase (un solo viaje de red blindado con permisos de servidor)
        const { error: rpcErr } = await supabaseClient.rpc('actualizar_apodo_global', {
            p_id_usuario: idUser,
            p_email: miEmail,
            p_nombre_viejo: vLimpio,
            p_nombre_nuevo: nLimpio
        });

        // 2. Fallbacks directos SOLO si el RPC falló (jamás filtramos por columna privada `email` desde cliente)
        if (rpcErr) {
            console.warn("Aviso al actualizar apodo vía RPC, ejecutando fallbacks seguros:", rpcErr.message);
            const esGenericoViejo = !vLimpio || ['anónimo', 'anonimo', 'invitado', 'jugador'].includes(vLimpio.toLowerCase());
            if (!esGenericoViejo) {
                try { await supabaseClient.from('ranking').update({ nombre: nLimpio }).ilike('nombre', vLimpio); } catch(e) {}
                try { await supabaseClient.from('victorias_versus').update({ nombre: nLimpio }).ilike('nombre', vLimpio); } catch(e) {}
                try { await supabaseClient.from('derrotas_versus').update({ nombre: nLimpio }).ilike('nombre', vLimpio); } catch(e) {}
            }
            if (idUser && idUser !== 'guest') {
                try { await supabaseClient.from('victorias_versus').update({ nombre: nLimpio }).eq('id_usuario', idUser); } catch(e) {}
                try { await supabaseClient.from('derrotas_versus').update({ nombre: nLimpio }).eq('id_usuario', idUser); } catch(e) {}
            }
        }

        // 3. Actualizar presencia y tablas de liga de amigos en vivo
        const nombreLiga = localStorage.getItem('ev_codigo_liga_amigos');
        if (nombreLiga) {
            try {
                await supabaseClient.rpc('actualizar_apodo_liga', {
                    p_liga: nombreLiga,
                    p_nombre_viejo: vLimpio,
                    p_nombre_nuevo: nLimpio
                });
            } catch(e) {}

            if (typeof ligaAmigosChannel !== 'undefined' && ligaAmigosChannel) {
                ligaAmigosChannel.send({ type: 'broadcast', event: 'fuerza_refresh', payload: {} });
            }
        }

        console.log(`✅ Apodo actualizado en todos los rankings: "${vLimpio}" ➔ "${nLimpio}"`);
    } catch (err) {
        console.error("Error al actualizar apodo globalmente:", err);
    }
}

// 📊 Estatus Real en la Comunidad: Compara la experiencia acumulada (XP) contra todos los jugadores en Supabase
async function calcularEstatusComunidadReal(miXp, miOvr) {
    if (typeof supabaseClient === 'undefined' || !supabaseClient) return;

    try {
        const xpActual = typeof miXp === 'number' ? miXp : (userStats.xpTotal || 0);

        // Si tenemos caché fresco de los últimos 2 minutos con el mismo XP, actualizamos el badge si hace falta
        if (window.estatusComunidadCache && 
            (Date.now() - window.estatusComunidadCache.timestamp < 120000) &&
            window.estatusComunidadCache.xp === xpActual) {
            const badgeEl = document.getElementById('badge-ranking-comunidad');
            if (badgeEl) {
                badgeEl.textContent = `${window.estatusComunidadCache.texto} · GRL ${miOvr}`;
            }
            return;
        }

        // Consultas HEAD en paralelo excluyendo filas técnicas (desafíos 24h y salas privadas)
        const [resTotal, resSuperiores] = await Promise.all([
            supabaseClient
                .from('perfiles')
                .select('*', { count: 'exact', head: true })
                .not('id_usuario', 'like', 'desafio_%')
                .not('id_usuario', 'like', 'sala_priv_%'),
            supabaseClient
                .from('perfiles')
                .select('*', { count: 'exact', head: true })
                .not('id_usuario', 'like', 'desafio_%')
                .not('id_usuario', 'like', 'sala_priv_%')
                .gt('experiencia', xpActual)
        ]);

        const total = (resTotal && typeof resTotal.count === 'number' && resTotal.count > 0) ? resTotal.count : 0;
        const superiores = (resSuperiores && typeof resSuperiores.count === 'number') ? resSuperiores.count : 0;

        if (total === 0) return;

        const u = typeof obtenerUsuarioLogueado === 'function' ? obtenerUsuarioLogueado() : null;
        const registrado = u && u.id && u.id !== 'guest';
        const totalBase = registrado ? total : (total + 1);
        const puesto = superiores + 1;
        const pct = Math.max(0.1, (puesto / totalBase) * 100);

        let texto = "⚽ COMUNIDAD";
        if (puesto === 1) {
            texto = "👑 #1 COMUNIDAD";
        } else if (puesto === 2) {
            texto = "🥈 #2 COMUNIDAD";
        } else if (puesto === 3) {
            texto = "🥉 #3 COMUNIDAD";
        } else if (puesto <= 10) {
            texto = `⭐ #${puesto} COMUNIDAD`;
        } else if (pct <= 1) {
            texto = "👑 TOP 1% COMUNIDAD";
        } else if (pct <= 5) {
            texto = "🔥 TOP 5% COMUNIDAD";
        } else if (pct <= 10) {
            texto = "⭐ TOP 10% COMUNIDAD";
        } else if (pct <= 25) {
            texto = "🏆 TOP 25% COMUNIDAD";
        } else if (pct <= 50) {
            texto = "⚽ TOP 50% COMUNIDAD";
        } else {
            texto = xpActual >= 5000 ? "🚀 EN ASCENSO" : "🌱 PROMESA";
        }

        window.estatusComunidadCache = { 
            puesto, 
            total: totalBase, 
            pct, 
            texto, 
            xp: xpActual, 
            timestamp: Date.now() 
        };

        const badgeEl = document.getElementById('badge-ranking-comunidad');
        if (badgeEl) {
            badgeEl.textContent = `${texto} · GRL ${miOvr}`;
        }
    } catch (err) {
        console.warn("Aviso al calcular estatus real en la comunidad:", err);
    }
}
window.calcularEstatusComunidadReal = calcularEstatusComunidadReal;

function abrirModalPerfil(){
const u=obtenerUsuarioLogueado();
const esGoogle = u && u.loginMethod === 'google';
const nombreDefault = u ? u.name.split(' ')[0] : 'Invitado';
const nivelIdx=calcularNivelIdx(userStats.xpTotal),nivel=NIVELES[nivelIdx],nivelSig=NIVELES[Math.min(nivelIdx+1,NIVELES.length-1)];

// 📊 Cálculo inicial de estatus (se actualiza en milisegundos con Supabase)
let textoRankingTop = (window.estatusComunidadCache && window.estatusComunidadCache.texto)
    ? window.estatusComunidadCache.texto
    : (userStats.xpTotal >= 500000 ? "⭐ TOP COMUNIDAD" : (userStats.xpTotal >= 5000 ? "🚀 EN ASCENSO" : "🌱 PROMESA"));
// 1. Nombre de rango puro (Sin duplicar "Lvl XX")
const nombreRangoPuro = nivel.nombre.replace(/\s+Lvl\s+\d+/i, '').trim();

// 2. Cálculo de XP relativo al nivel actual (Sin números de 7 dígitos)
const xpEnNivel = userStats.xpTotal - nivel.min;
const xpNivelTotal = nivelSig.min === Infinity ? xpEnNivel : (nivelSig.min - nivel.min);
const xpFaltante = nivelSig.min === Infinity ? 0 : Math.max(0, nivelSig.min - userStats.xpTotal);
const xpPct = nivelIdx === NIVELES.length - 1 ? 100 : Math.min(100, Math.round((xpEnNivel / xpNivelTotal) * 100));

const savedNick=getPref('ev_custom_nick',''),savedPos=getPref('ev_user_pos','DT');let savedTheme=getPref('ev_card_theme','arg');
const temasVisiblesPerfil = obtenerTemasVisibles();
const validThemes = temasVisiblesPerfil.map(t => t.k);
if (!validThemes.includes(savedTheme)) savedTheme = 'arg';
const currentTemaObj = temasVisiblesPerfil.find(t => t.k === savedTheme) || { k: 'arg', l: 'ARG', nombre: 'Argentina' };
const savedHair = getPref('ev_avatar_hair', '1.webp');const savedShirt = getPref('ev_avatar_shirt', 'solid');const savedColor = getPref('ev_avatar_color', '#00e676');const savedColor2 = getPref('ev_avatar_color2', '#ffffff');const savedNum = getPref('ev_avatar_num', '10');const savedLogo = getPref('ev_avatar_logo', 'ev');
const activeCardClass=savedTheme;

const authBtnHTML = esGoogle 
    ? `<div class="profile-login-wrapper profile-login-wrapper-desktop">
        <button onclick="cerrarSesion()" class="btn-3d secondary profile-login-btn logout">
            <i class="ph-bold ph-sign-out"></i> Cerrar sesión
        </button>
       </div>`
    : `<div class="profile-login-wrapper profile-login-wrapper-desktop">
        <button onclick="manejarClickLogin()" class="btn-3d secondary profile-login-btn">
            <i class="ph-bold ph-google-logo"></i> Iniciá sesión
        </button>
        <div class="profile-login-tooltip">
            Si querés que tu progreso se sincronice en todos tus dispositivos, ¡iniciá sesión con Google!
        </div>
       </div>`;

// 3. Algoritmo para separar Racha Activa vs Días Pasados
const today = new Date();
const monthNames = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const currentYear = today.getFullYear();
const currentMonth = today.getMonth();
const firstDay = new Date(currentYear, currentMonth, 1).getDay();
let startOffset = firstDay === 0 ? 6 : firstDay - 1;
const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

const activeStreakDates = new Set();
let curr = new Date(today);
curr.setHours(0,0,0,0);
const todayStr = currentYear + '-' + String(currentMonth + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');

if (!userStats.activeDates || !userStats.activeDates.includes(todayStr)) {
    curr.setDate(curr.getDate() - 1);
}

while (true) {
    const dateStr = curr.getFullYear() + '-' + String(curr.getMonth() + 1).padStart(2, '0') + '-' + String(curr.getDate()).padStart(2, '0');
    if (userStats.activeDates && userStats.activeDates.includes(dateStr)) {
        activeStreakDates.add(dateStr);
        curr.setDate(curr.getDate() - 1);
    } else {
        break;
    }
}

// 4. Construcción de la Racha Semanal (Lunes a Domingo)
const todayNormalized = new Date(today);
todayNormalized.setHours(0,0,0,0);

const diaSemanaHoy = todayNormalized.getDay();
const diffAlLunes = diaSemanaHoy === 0 ? -6 : 1 - diaSemanaHoy;
const lunesSemana = new Date(todayNormalized);
lunesSemana.setDate(todayNormalized.getDate() + diffAlLunes);

const NOMBRES_DIAS_SEMANA = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];
let semanaHTML = '';

for (let i = 0; i < 7; i++) {
    const diaFecha = new Date(lunesSemana);
    diaFecha.setDate(lunesSemana.getDate() + i);
    const dateStr = diaFecha.getFullYear() + '-' + String(diaFecha.getMonth() + 1).padStart(2, '0') + '-' + String(diaFecha.getDate()).padStart(2, '0');
    
    const esHoy = diaFecha.getTime() === todayNormalized.getTime();
    const esFuturo = diaFecha > todayNormalized;
    const esRachaActiva = activeStreakDates.has(dateStr);
    const estaCompletado = (userStats.activeDates && userStats.activeDates.includes(dateStr)) || esRachaActiva;

    let estadoClase = 'missed';
    let iconoInner = `<span class="streak-num">${diaFecha.getDate()}</span>`;

    if (esFuturo) {
        estadoClase = 'future';
        iconoInner = `<span class="streak-num">${diaFecha.getDate()}</span>`;
    } else if (esRachaActiva || estaCompletado) {
        estadoClase = 'completed';
        iconoInner = `<i class="ph-bold ph-check"></i>`;
    } else if (esHoy) {
        estadoClase = 'today-pending';
        iconoInner = `<i class="ph-bold ph-play"></i>`;
    }

    const clickHandler = (esHoy && estadoClase === 'today-pending') ? `onclick="cerrarModalPerfil(); if(typeof iniciarRetoDiario === 'function') iniciarRetoDiario();" style="cursor:pointer;"` : '';

    semanaHTML += `
        <div class="streak-day-item ${estadoClase} ${esHoy ? 'is-today' : ''}" title="${NOMBRES_DIAS_SEMANA[i]} ${diaFecha.getDate()} de ${monthNames[diaFecha.getMonth()]}${esHoy ? ' (Hoy - ¡Tocá para jugar!)' : ''}" ${clickHandler}>
            <span class="streak-day-tag">${NOMBRES_DIAS_SEMANA[i]}</span>
            <div class="streak-day-badge">
                ${iconoInner}
            </div>
        </div>
    `;
}

const logros=calcularLogros(),totalLogros=logros.length,desbloqueados=logros.filter(l=>l.unlocked).length;
const visitadosList = JSON.parse(localStorage.getItem('ev_estadios_visitados') || '[]');
const deseadosList = JSON.parse(localStorage.getItem('ev_estadios_deseados') || '[]');
const copasCount = (userStats.copasGanadas || []).length;
const miniTrophiesHTML = copasCount > 0 
    ? `<div class="palmares-mini-strip">${(userStats.copasGanadas || []).slice(-3).map(c => `<img src="trofeo.webp" class="mini-cup-img" alt="Copa" title="${c.nombre || 'Copa Ganada'}">`).join('')}</div>` 
    : '';

const maxScorePropio = userStats.maxScore || 0;
const maxTxtPropio = maxScorePropio > 999 
    ? (maxScorePropio / 1000).toFixed(1) + 'K' 
    : (maxScorePropio > 0 ? maxScorePropio : '-');
const pj1v1Propio = Math.max(userStats.partidasVersus || 0, userStats.partidasGanadas || 0);
const pg1v1Propio = userStats.partidasGanadas || 0;
const wrPropio = pj1v1Propio > 0 ? Math.round((pg1v1Propio / pj1v1Propio) * 100) : (pg1v1Propio > 0 ? 100 : 0);
const xpTxtPropio = userStats.xpTotal > 999 ? (userStats.xpTotal / 1000).toFixed(1) + 'K' : (userStats.xpTotal || 0);

document.getElementById('profile-modal-body').innerHTML=`
    <div class="split-profile-layout">
        
        <div class="left-fut-column">
            <div class="fut-card ${activeCardClass}" id="fut-card-main">
                        <div class="fut-card-shine"></div>
                        <div class="fut-top">
                            <div class="fut-badge-meta">
                                <div class="fut-ovr" title="Valoración General (GRL): sube con tu XP">${nivel.ovr}</div>
                                <div class="fut-pos" id="fut-pos-display" title="Tu posición">${savedPos}</div>
                                <img src="${obtenerUrlEscudo(savedLogo)}" class="fut-club-icon" id="fut-club-display" referrerpolicy="no-referrer" onerror="this.src='${ESCUDOS_MAP['ev']}';">
                            </div>
                            <div class="fut-avatar-container" id="fut-avatar-live-container">${generarAvatarHTML(savedHair)}</div>
                        </div>
                        <div class="fut-name" id="fut-name-display" title="Tu apodo">${savedNick || nombreDefault}</div>
                        <div class="fut-stats-row">
                            <div class="fut-stat-item" title="Récord máximo en StadiumGuessr"><span class="fut-stat-num">${maxTxtPropio}</span><span class="fut-stat-label">MAX</span></div>
                            <div class="fut-stat-item" title="Partidos 1v1 jugados"><span class="fut-stat-num">${pj1v1Propio}</span><span class="fut-stat-label">PJ</span></div>
                            <div class="fut-stat-item" title="Partidos 1v1 ganados"><span class="fut-stat-num">${pg1v1Propio}</span><span class="fut-stat-label">PG</span></div>
                            <div class="fut-stat-item" title="Efectividad en 1v1 (% victorias)"><span class="fut-stat-num">${wrPropio}%</span><span class="fut-stat-label">WR</span></div>
                            <div class="fut-stat-item" title="XP total acumulado"><span class="fut-stat-num">${xpTxtPropio}</span><span class="fut-stat-label">XP</span></div>
                        </div>
                    </div>

            <div class="profile-fan-passport-box" onclick="cerrarModalPerfil(); if(typeof abrirCatalogo === 'function') abrirCatalogo();" title="Explorá tus estadios en el Catálogo">
                <div class="passport-header">
                    <span class="passport-title"><i class="ph-fill ph-compass"></i> MIS ESTADIOS</span>
                    <span class="passport-total-badge">${visitadosList.length + deseadosList.length} Estadios</span>
                </div>
                <div class="passport-pills-row">
                    <div class="passport-chip chip-visitados">
                        <i class="ph-fill ph-map-pin"></i>
                        <div class="passport-chip-info">
                            <strong>${visitadosList.length}</strong>
                            <span>Visitados</span>
                        </div>
                    </div>
                    <div class="passport-chip chip-deseados">
                        <i class="ph-fill ph-star"></i>
                        <div class="passport-chip-info">
                            <strong>${deseadosList.length}</strong>
                            <span>Por Visitar</span>
                        </div>
                    </div>
                </div>
            </div>


            <div class="profile-card-actions-row">
                <button type="button" class="btn-3d secondary" id="btn-toggle-custom" onclick="toggleCustomization()"><span class="btn-custom-text-desktop">PERSONALIZÁ TU CARTA ▾</span><span class="btn-custom-text-mobile">EDITAR ▾</span></button>
                <div class="share-btn-wrapper">
                    <button class="btn-3d secondary" id="btn-share-card" onclick="abrirModalOpcionesCompartir()"><i class="ph-bold ph-share-network"></i></button>
                    <div class="share-tooltip">Compartí tu carta</div>
                </div>
                <div class="profile-mini-auth-wrapper">
                    <button class="btn-3d secondary profile-mini-auth-btn ${esGoogle ? 'logged-in' : ''}" id="btn-mini-auth-mobile" onclick="${esGoogle ? 'if(confirm(window.evTr?evTr(\'¿Cerrar sesión de Google?\'):\'¿Cerrar sesión de Google?\')) cerrarSesion()' : 'manejarClickLogin()'}" title="${esGoogle ? 'Cerrar sesión' : 'Iniciar sesión con Google'}">
                        <i class="ph-bold ph-google-logo"></i>
                        ${esGoogle ? '<span class="mini-auth-dot"></span>' : ''}
                    </button>
                    <div class="share-tooltip">${esGoogle ? 'Cerrar sesión' : 'Iniciar sesión'}</div>
                </div>
            </div>
            <div id="customization-panel-wrapper">
                <div class="avatar-picker evc-panel">
                    <div class="evc-field">
                        <div class="evc-field-head">
                            <span class="evc-label">Diseño de carta</span>
                            <span class="evc-meta-pill" id="evc-theme-counter">${Math.max(1, temasVisiblesPerfil.findIndex(t => t.k === savedTheme) + 1)} / ${temasVisiblesPerfil.length}</span>
                        </div>
                        <div class="evc-theme-row">
                            <button type="button" class="evc-step-btn" onclick="cambiarTemaPaso(-1)" aria-label="Diseño anterior"><i class="ph-bold ph-caret-left"></i></button>
                            <div class="evc-theme-center">
                                <div class="theme-dot td-${savedTheme} active" id="theme-current-badge" data-tema="${savedTheme}"></div>
                            </div>
                            <button type="button" class="evc-step-btn" onclick="cambiarTemaPaso(1)" aria-label="Siguiente diseño"><i class="ph-bold ph-caret-right"></i></button>
                            <input type="hidden" id="card-theme-input" value="${savedTheme}">
                        </div>
                    </div>

                    <div class="evc-field">
                        <div class="evc-field-head">
                            <span class="evc-label">Jugador y escudo</span>
                        </div>
                        <div class="evc-dual-grid">
                            <button type="button" class="evc-pick-tile" onclick="abrirModalSelectorAvatar()" title="Elegir futbolista">
                                <div class="evc-tile-thumb">
                                    <img src="${normalizarAvatarId(savedHair)}" id="evc-avatar-thumb" class="evc-av-img${esAvatarBloqueado(savedHair) ? ' avatar-locked-blur' : ''}" alt="" onerror="this.src='1.webp'">
                                </div>
                                <div class="evc-tile-info">
                                    <span class="evc-tile-kicker">Jugador</span>
                                    <span class="evc-tile-val" id="avatar-hair-label">${esAvatarBloqueado(savedHair) ? 'Elegir jugador' : obtenerNombreAvatar(savedHair)}</span>
                                </div>
                                <input type="hidden" id="avatar-hair-input" value="${savedHair}">
                            </button>
                            <button type="button" class="evc-pick-tile" onclick="abrirModalSelectorEscudo()" title="Elegir escudo o bandera">
                                <div class="evc-tile-thumb">
                                    <img src="${obtenerUrlEscudo(savedLogo)}" id="avatar-logo-preview" class="evc-crest-img" referrerpolicy="no-referrer" alt="" onerror="this.src='${ESCUDOS_MAP['ev']}';">
                                </div>
                                <div class="evc-tile-info">
                                    <span class="evc-tile-kicker">Escudo</span>
                                    <span class="evc-tile-val" id="avatar-logo-label">Elegir club</span>
                                </div>
                                <input type="hidden" id="avatar-logo-input" value="${savedLogo}">
                            </button>
                        </div>
                    </div>

                    <div class="evc-field">
                        <div class="evc-field-head">
                            <span class="evc-label">Posición en cancha</span>
                        </div>
                        <button type="button" class="evc-pos-trigger" id="evc-pos-trigger-btn" onclick="window.togglePitchPicker(this)">
                            <span class="evc-pos-sub" id="evc-pos-fullname">${POSICIONES_NOMBRES[savedPos] || savedPos}</span>
                            <div class="evc-pos-right">
                                <span class="evc-pos-badge" id="pitch-header-preview">${savedPos}</span>
                                <i class="ph-bold ph-caret-down evc-pos-chevron"></i>
                            </div>
                        </button>
                        <div class="pitch-picker-container" id="pitch-picker-dropdown">
                            <div class="pitch-formations-bar">
                                <button type="button" class="pitch-form-tab active" data-form="4-3-3" onclick="cambiarFormacionTactica('4-3-3')">4-3-3</button>
                                <button type="button" class="pitch-form-tab" data-form="4-4-2" onclick="cambiarFormacionTactica('4-4-2')">4-4-2</button>
                                <button type="button" class="pitch-form-tab" data-form="4-2-3-1" onclick="cambiarFormacionTactica('4-2-3-1')">4-2-3-1</button>
                                <button type="button" class="pitch-form-tab" data-form="3-5-2" onclick="cambiarFormacionTactica('3-5-2')">3-5-2</button>
                            </div>

                            <div class="pitch-tactical-field">
                                <div class="pitch-line-center"></div>
                                <div class="pitch-circle-center"></div>
                                <div class="pitch-box-top"></div>
                                <div class="pitch-box-bottom"></div>
                                <div id="pitch-tactical-nodes"></div>
                            </div>

                            <div class="pitch-footer-bar">
                                <span class="pitch-selected-badge" id="pitch-pos-selected-name">${savedPos} — ${POSICIONES_NOMBRES[savedPos] || savedPos}</span>
                                <button type="button" class="pitch-pos-node dt-node" data-pos="DT" onclick="seleccionarPosicionCancha('DT')">DT</button>
                            </div>
                            <input type="hidden" id="avatar-pos-input" value="${savedPos}">
                        </div>
                    </div>

                    <div class="evc-field">
                        <div class="evc-field-head">
                            <label class="evc-label" for="avatar-nick-input">Apodo</label>
                            <span class="evc-meta-pill" id="evc-nick-count">${(savedNick || '').length} / 16</span>
                        </div>
                        <input type="text" class="avatar-nickname-input evc-nick-input" id="avatar-nick-input" placeholder="Tu apodo…" maxlength="16" value="${savedNick}" oninput="const fn=document.getElementById('fut-name-display');if(fn)fn.textContent=this.value||'${nombreDefault.replace(/'/g,"\\'")}';const nc=document.getElementById('evc-nick-count');if(nc)nc.textContent=this.value.length+' / 16';">
                    </div>

                    <button type="button" class="avatar-save-btn evc-save-btn" onclick="guardarPersonalizacion()">GUARDAR CAMBIOS</button>
                </div>
            </div>
            ${authBtnHTML}
        </div>

        <div class="right-dashboard-column">
            
            <div class="right-dashboard-top-row">
                <!-- 1. NIVEL Y PROGRESO DE XP -->
                <div class="geoguessr-dash-box xp-profile-section" style="position:relative; overflow:hidden; background: radial-gradient(circle at center 35%, rgba(250, 204, 21, 0.12) 0%, transparent 65%), var(--bg-color);">
                    <div style="position:absolute; top:-50px; right:-50px; width:180px; height:180px; background:var(--accent-color); filter:blur(90px); opacity:0.15; border-radius:50%; pointer-events:none;"></div>
                    
                    <div class="xp-compact-header">
                        <div class="profile-level-icon-wrapper">
                            <img src="${nivel.iconUrl}" alt="Nivel ${nivelIdx}">
                        </div>
                        <div class="xp-compact-text">
                            <div class="xp-compact-meta">
                                <span class="level-badge-inline ${nivel.cssClass}">Nivel ${nivelIdx}</span>
                                <span class="badge-ranking" id="badge-ranking-comunidad">${textoRankingTop} · GRL ${nivel.ovr}</span>
                            </div>
                            <h3 class="profile-level-title">${nombreRangoPuro}</h3>
                        </div>
                    </div>
                    
                    <div class="xp-compact-bar-wrap">
                        <div class="xp-compact-labels">
                            <span class="xp-progress-label">${xpEnNivel.toLocaleString('es-AR')} / ${xpNivelTotal.toLocaleString('es-AR')} XP</span>
                            <span class="xp-compact-pct">${xpPct}%</span>
                        </div>
                        <div class="xp-bar-big">
                            <div class="xp-bar-big-fill" style="width:${xpPct}%;"></div>
                        </div>
                        <div class="xp-compact-footer">
                            ${nivelSig.min === Infinity
                                ? '🏆 ¡Alcanzaste el nivel máximo!'
                                : `Faltan <b>${xpFaltante.toLocaleString('es-AR')} XP</b> para el Nivel ${nivelIdx + 1} 🚀`}
                        </div>
                    </div>
                </div>
                
                <!-- 2. RETO DIARIO (RACHA SEMANAL) -->
                <div class="geoguessr-dash-box profile-streak-box">
                    <div class="dash-header-inline">
                        <div class="dash-title-premium">Reto Diario</div>
                        <div class="streak-fire-badge"><img src="fuego.webp" alt="" class="ev2-streak-flame-ic">${userStats.rachaActual||1} ${userStats.rachaActual === 1 ? 'día' : 'días'}</div>
                    </div>
                    <div class="streak-week-row">
                        ${semanaHTML}
                    </div>
                </div>
            </div>

            <!-- 🏆 ACCESO DIRECTO AL SALÓN DE CAMPEONES -->
            <div class="geoguessr-dash-box palmares-profile-box" onclick="cerrarModalPerfil(); window.origenRankingCarrera = 'perfil'; abrirModalRankingCarrera();" style="cursor:pointer;" title="Ver Salón de Campeones">
                <div class="dash-header-inline" style="margin-bottom:0; padding-bottom:0; border-bottom:none;">
                    <div class="dash-title-premium palmares-title-wrap">
                        <i class="ph-duotone ph-trophy" style="font-size:1.3rem; color:#fde047; flex-shrink:0;"></i> <span class="palmares-title-text">Vitrina de Títulos</span>
                        ${miniTrophiesHTML}
                    </div>
                    <span class="palmares-counter-badge">
                        <span class="palmares-counter-text">${copasCount} ${copasCount === 1 ? 'Título' : 'Títulos'}</span>
                        <i class="ph-bold ph-arrow-right"></i>
                    </span>
                </div>
            </div>

            ${typeof generarHtmlExtrasPerfilV2 === 'function' ? generarHtmlExtrasPerfilV2() : ''}


            <div class="geoguessr-dash-box logros-box-mobile" style="flex:1; display:flex; flex-direction:column;">
                <div class="dash-header-inline logros-header-clickable" onclick="toggleLogrosMobile()">
                    <div class="dash-title-premium">
                        <i class="ph-duotone ph-medal" style="font-size:1.3rem;color:var(--accent-color);"></i> Vitrina de Logros 
                        <i class="ph-bold ph-caret-down" id="logros-chevron" style="font-size:0.9rem; transition:transform 0.3s; margin-left:4px;"></i>
                    </div>
                    <div class="streak-fire-badge" id="logros-counter" style="color:var(--text-muted);">${desbloqueados}/${totalLogros}</div>
                </div>
                <div id="logros-content-wrapper" class="logros-wrapper-mobile">
                    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;margin-top:10px;">
                        <span class="logro-rarity-pill" style="font-size:.6rem; padding:3px 10px;"></span>
                        <span class="logro-rarity-pill rare" style="font-size:.6rem; padding:3px 10px;"></span>
                        <span class="logro-rarity-pill epic" style="font-size:.6rem; padding:3px 10px;"></span>
                    </div>
                    <div class="logros-tabs-row">
                        <button class="logro-tab-btn active" data-tipo="todos" onclick="filtrarLogros('todos')">Todos</button>
                        <button class="logro-tab-btn" data-tipo="desbloqueados" onclick="filtrarLogros('desbloqueados')">Logrados</button>
                        <button class="logro-tab-btn" data-tipo="progreso" onclick="filtrarLogros('progreso')">Progreso</button>
                        <button class="logro-tab-btn" data-tipo="bloqueados" onclick="filtrarLogros('bloqueados')">Bloq.</button>
                    </div>
                    <div class="logros-grid-v2" id="logros-grid-v2" style="flex:1;"></div>
                </div>
            </div>

            </div>
    </div>`;
    document.getElementById('profile-modal').style.display='flex';
    const selHair = document.getElementById('avatar-hair-input'); if(selHair) selHair.value = savedHair;
    const selShirt = document.getElementById('avatar-shirt-input'); if(selShirt) selShirt.value = savedShirt;
    const selNum = document.getElementById('avatar-num-input'); if(selNum) selNum.value = savedNum;
    const selLogo = document.getElementById('avatar-logo-input'); if(selLogo) selLogo.value = savedLogo;
    if(typeof seleccionarPosicionCancha === 'function') seleccionarPosicionCancha(savedPos, null, { silent: true });
setTimeout(()=>{
renderizarGridLogros();
if(typeof inicializarEfectoHolograficoCarta === 'function') inicializarEfectoHolograficoCarta();
calcularEstatusComunidadReal(userStats.xpTotal, nivel.ovr);
},50);
}

// 🌈 EFECTO HOLOGRÁFICO 3D FOIL EN CARTA FUT (SOLO DESKTOP CON MOUSE; EN MÓVIL EVITA INVADIR BOTÓN EDITAR)
function inicializarEfectoHolograficoCarta() {
    const card = document.getElementById('fut-card-main');
    if (!card) return;
    // En pantallas táctiles / móviles (<=768px) desactivamos el tilt 3D para que nunca altere scale(0.55) ni bloquee el botón EDITAR
    const esMovilOTactil = window.innerWidth <= 768 || (window.matchMedia && window.matchMedia('(hover: none)').matches);
    if (esMovilOTactil) {
        card.style.transform = '';
        card.onpointermove = null;
        card.onpointerleave = null;
        return;
    }
    const shine = card.querySelector('.fut-card-shine');

    function aplicarTilt(x, y) {
        if (window.innerWidth <= 768) return;
        const rotX = -y * 18;
        const rotY = x * 18;
        card.style.transform = `perspective(800px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.02, 1.02, 1.02)`;
        if (shine) {
            shine.style.backgroundPosition = `${50 + x * 40}% ${50 + y * 40}%`;
            shine.style.opacity = Math.min(0.85, 0.25 + Math.hypot(x, y) * 0.45);
        }
    }

    function resetTilt() {
        card.style.transform = '';
        if (shine) {
            shine.style.backgroundPosition = '';
            shine.style.opacity = '';
        }
    }

    card.onpointermove = (e) => {
        if (e.pointerType === 'touch') return;
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width * 2 - 1;
        const y = (e.clientY - rect.top) / rect.height * 2 - 1;
        aplicarTilt(x, y);
    };
    card.onpointerleave = resetTilt;
}
window.inicializarEfectoHolograficoCarta = inicializarEfectoHolograficoCarta;

// 📲 COMPARTIR DIRECTO DE CARTA CON DATOS OFICIALES
function compartirCarta() {
    if (typeof reproducirSonido === 'function') reproducirSonido('click');
    const customNick = getPref('ev_custom_nick', '') || (obtenerUsuarioLogueado() ? obtenerUsuarioLogueado().name.split(' ')[0] : 'Jugador');
    const nivelIdx = calcularNivelIdx(userStats.xpTotal);
    const nivel = NIVELES[nivelIdx];
    const texto = `¡Mirá mi carta de Estadios Virtuales! 🏆⚽\n👤 Crack: ${customNick} (Nivel ${nivelIdx} - ${nivel.nombre})\n📍 ¿Podés superarme en el StadiumGuessr o ganarme un 1v1?\nJugá gratis acá: ${location.origin}`;
    
    if (navigator.share) {
        navigator.share({ title: 'Mi Carta en Estadios Virtuales 🏆⚽', text: texto, url: location.origin }).catch(() => {});
        return;
    }
    if (navigator.clipboard) {
        navigator.clipboard.writeText(texto).then(() => {
            if (typeof showToast === 'function') {
                showToast("¡Enlace y datos de carta copiados! Pegalo para compartirlo 📋", "ph-check", "success");
            }
        });
    }
}
window.compartirCarta = compartirCarta;
window.compartirCartaWhatsApp = compartirCarta;

// 📤 MODAL INTEGRADO DE OPCIONES PARA COMPARTIR CARTA (LINK, PÓSTER 9:16, COPIAR)
function abrirModalOpcionesCompartir() {
    if (typeof reproducirSonido === 'function') reproducirSonido('click');
    let overlay = document.getElementById('share-options-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'share-options-overlay';
        overlay.className = 'share-options-overlay';
        overlay.onclick = (e) => {
            if (e.target === overlay) cerrarModalOpcionesCompartir();
        };
        document.body.appendChild(overlay);
    }

    overlay.innerHTML = `
        <div class="share-options-box animate-scale-up" onclick="event.stopPropagation()">
            <button class="close-btn" onclick="cerrarModalOpcionesCompartir()"><i class="ph-bold ph-x"></i></button>
            <div class="share-options-header">
                <i class="ph-duotone ph-share-network" style="color:var(--accent-color); font-size:1.8rem;"></i>
                <h3 style="margin:4px 0 2px 0; font-size:1.15rem; font-weight:900;">Compartí tu Carta</h3>
                <p style="margin:0; font-size:0.8rem; color:var(--text-muted);">Desafiá a tus amigos o mostrá tu nivel</p>
            </div>
            <div class="share-options-list">
                <button type="button" class="share-opt-btn btn-opt-share btn-opt-wa" onclick="compartirCarta(); cerrarModalOpcionesCompartir();">
                    <i class="ph-bold ph-share-network" style="color:#00e676; font-size:1.4rem;"></i>
                    <div class="share-opt-text">
                        <strong>Compartir con Amigos</strong>
                        <span>Enviá tu carta y desafiá a tus amigos</span>
                    </div>
                    <i class="ph-bold ph-caret-right" style="color:var(--text-muted); margin-left:auto;"></i>
                </button>
                <button type="button" class="share-opt-btn btn-opt-poster" onclick="generarYDescargarPosterFUT(); cerrarModalOpcionesCompartir();">
                    <i class="ph-duotone ph-image" style="color:#38bdf8; font-size:1.4rem;"></i>
                    <div class="share-opt-text">
                        <strong>Guardar Carta</strong>
                        <span>Descargá tu carta con tus estadísticas y desafío</span>
                    </div>
                    <i class="ph-bold ph-caret-right" style="color:var(--text-muted); margin-left:auto;"></i>
                </button>
                <button type="button" class="share-opt-btn btn-opt-copy" onclick="copiarLinkCartaPerfil(); cerrarModalOpcionesCompartir();">
                    <i class="ph-duotone ph-copy" style="color:#fbbf24; font-size:1.4rem;"></i>
                    <div class="share-opt-text">
                        <strong>Copiar Enlace</strong>
                        <span>Copiá tu link de carta para pegarlo donde quieras</span>
                    </div>
                    <i class="ph-bold ph-caret-right" style="color:var(--text-muted); margin-left:auto;"></i>
                </button>
            </div>
        </div>
    `;
    overlay.style.display = 'flex';
}
window.abrirModalOpcionesCompartir = abrirModalOpcionesCompartir;

function cerrarModalOpcionesCompartir() {
    const overlay = document.getElementById('share-options-overlay');
    if (overlay) overlay.style.display = 'none';
}
window.cerrarModalOpcionesCompartir = cerrarModalOpcionesCompartir;

function copiarLinkCartaPerfil() {
    if (typeof reproducirSonido === 'function') reproducirSonido('click');
    const customNick = getPref('ev_custom_nick', '') || (obtenerUsuarioLogueado() ? obtenerUsuarioLogueado().name.split(' ')[0] : 'Jugador');
    const urlBase = window.location.origin + window.location.pathname;
    const link = `${urlBase}?perfil=${encodeURIComponent(customNick)}`;
    if (navigator.clipboard) {
        navigator.clipboard.writeText(link).then(() => {
            if (typeof showToast === 'function') showToast("¡Enlace de tu carta copiado al portapapeles! 📋", "ph-copy", "success");
        }).catch(() => {
            if (typeof showToast === 'function') showToast("Enlace: " + link, "ph-copy", "info");
        });
    } else {
        if (typeof showToast === 'function') showToast("Enlace: " + link, "ph-copy", "info");
    }
}
window.copiarLinkCartaPerfil = copiarLinkCartaPerfil;

async function cerrarSesion() {
    window.navOrigenCarrera = false;
    // 🛡️ Si había cambios recientes de carta pendientes de subir a Supabase, los subimos ANTES de cerrar sesión
    try {
        const localUidAntes = typeof getUserId === 'function' ? getUserId() : 'guest';
        if (localStorage.getItem('ev_prefs_dirty_ts_' + localUidAntes) || window._evSyncEnVuelo) {
            await Promise.race([
                flushPreferenciasCartaANube(),
                new Promise(r => setTimeout(r, 2500))
            ]);
        }
    } catch (_) {}

    localStorage.removeItem('ev_user_logged');
    localStorage.removeItem('ev_codigo_liga_amigos'); // 🛡️ ESCUDO: Borramos el acceso a la liga para proteger la privacidad
    
    // Vaciamos cachés de sesión y bloqueamos sync mientras recargamos el perfil invitado
    usuarioLogueadoCache = null;
    if (typeof _evNubeDescargada !== 'undefined') { _evNubeDescargada = false; window._evNubeDescargada = false; }
    if (typeof _evNubeDescargadaId !== 'undefined') { _evNubeDescargadaId = null; window._evNubeDescargadaId = null; }
    if (typeof estatusComunidadCache !== 'undefined') estatusComunidadCache = null;
    if (typeof colaPremiosPendientes !== 'undefined' && Array.isArray(colaPremiosPendientes)) colaPremiosPendientes.length = 0;
    if (typeof _evPremiosEncoladosSesion !== 'undefined' && _evPremiosEncoladosSesion && typeof _evPremiosEncoladosSesion.clear === 'function') {
        _evPremiosEncoladosSesion.clear();
    }

    if (typeof bloqueasSincronizacionNube !== 'undefined') {
        bloqueasSincronizacionNube = true;
        window.bloqueasSincronizacionNube = true;
    }
    cargarStats();
    if (typeof bloqueasSincronizacionNube !== 'undefined') {
        bloqueasSincronizacionNube = false;
        window.bloqueasSincronizacionNube = false;
    }
    cerrarModalPerfil();
    renderizarBotonLogin();
    showToast('¡Hasta la próxima!','ph-hand-waving');
}
// ========================================================
// FUNCIONES AUXILIARES DE INTERFAZ, LOGROS Y PROGRESO
// ========================================================

// Restaura los puntos de progreso visual (Rondas) del juego
// (actualizarDotsProgreso migrado a: js/guessr.js)

// Cambia el diseño de la carta en tiempo real en la vista previa
function previsualizarTema(tema){
    const card=document.getElementById('fut-card-main');
    if(!card)return;
    card.className='fut-card '+tema;
    document.querySelectorAll('.theme-dot').forEach(d=>d.classList.toggle('active',d.dataset.tema===tema));
}

// Filtra la visualización de los logros según la pestaña seleccionada
function filtrarLogros(tipo){
    logrosTabActual=tipo;
    document.querySelectorAll('.logro-tab-btn').forEach(b=>b.classList.toggle('active',b.dataset.tipo===tipo));
    renderizarGridLogros();
}

// Renderiza la cuadrícula de medallas y tarjetas de logros dentro del perfil
function renderizarGridLogros(){
    const grid=document.getElementById('logros-grid-v2');
    if(!grid)return;
    const logros=calcularLogros();
    let filtrados;
    if(logrosTabActual==='todos') filtrados=logros;
    else if(logrosTabActual==='desbloqueados') filtrados=logros.filter(l=>l.unlocked);
    else if(logrosTabActual==='progreso') filtrados=logros.filter(l=>!l.unlocked&&l.pct>0);
    else filtrados=logros.filter(l=>!l.unlocked);
    
    const total=logros.length, desbloqueados=logros.filter(l=>l.unlocked).length;
    const counterEl=document.getElementById('logros-counter');
    if(counterEl) counterEl.textContent=`${desbloqueados}/${total}`;
    
    if(!filtrados.length){
        grid.innerHTML=`<div class="logros-empty"><i class="ph-duotone ph-smiley-wink"></i><span>${logrosTabActual==='desbloqueados'?'Aún no desbloqueaste logros. ¡A jugar!':logrosTabActual==='progreso'?'No tenés logros en progreso.':'¡Todos tus logros están desbloqueados!'}</span></div>`;
        return;
    }
    const rarityLabel={common:'Común',rare:'Raro',epic:'Épico'};
    grid.innerHTML=filtrados.map(l=>{
        const rarityClass=l.rarity==='epic'?'epic':l.rarity==='rare'?'rare':'';
        const progressBar=(l.pct!==undefined&&!l.unlocked&&l.pct>0)?`<div class="logro-progress-mini"><div class="logro-progress-bar-bg"><div class="logro-progress-bar-fill" style="width:${l.pct}%;"></div></div><div class="logro-progress-text">${l.pctLabel||''}</div></div>`:'';
        const unlockBadge=l.unlocked?`<div class="logro-unlock-badge">✓</div>`:'';
        const statusClass=l.unlocked?'unlocked':(l.pct>0?'in-progress':'locked');
        return `<div class="logro-card-v2 ${rarityClass} ${statusClass}">${unlockBadge}<div class="logro-icon-v2">${l.icon}</div><div class="logro-name-v2">${l.name}</div><div class="logro-req-v2">${l.req}</div>${progressBar}<div class="logro-rarity-pill">${rarityLabel[l.rarity]||'Común'}</div></div>`;
    }).join('');
}

// Calcula matemáticamente el estado y progreso de cada logro del usuario
function calcularLogros(){
    const s=userStats;
    const logros=[];
    function addTierLogro(id,icon,baseName,currentVal,step,unit,rarity='common'){
        const val=currentVal||0;
        const tierActual=Math.floor(val/step);
        const pct=Math.round(((val%step)/step)*100);
        if(tierActual>0){
            logros.push({id:`${id}_${tierActual}`,icon,name:`${baseName} ${tierActual}`,rarity,req:`${val.toLocaleString('es-AR')} de ${(tierActual*step).toLocaleString('es-AR')}${unit}`,unlocked:true,pct:100,pctLabel:''});
        }
        const siguiente=tierActual+1;
        const progActual=val-(tierActual*step);
        logros.push({id:`${id}_${siguiente}`,icon,name:`${baseName} ${siguiente}`,rarity,req:`Llegá a ${(siguiente*step).toLocaleString('es-AR')}${unit}`,unlocked:false,pct:tierActual===0?pct:Math.round((progActual/step)*100),pctLabel:`${val.toLocaleString('es-AR')}/${(siguiente*step).toLocaleString('es-AR')}${unit}`});
    }
    addTierLogro('voto','<img src="catador.webp" class="logro-img-icon" alt="Catador">','Catador',s.votosRealizados,5,' califs','common');
    addTierLogro('trivia','<img src="curioso.webp" class="logro-img-icon" alt="Trotamundos">','Trotamundos',s.triviasVistas,5,' trivias','common');
    addTierLogro('guessr','<img src="piloto.webp" class="logro-img-icon" alt="Piloto">','Piloto',s.partidasJugadas,5,' partidas','common');
    addTierLogro('liga','<img src="explorador.webp" class="logro-img-icon" alt="Explorador">','Explorador',s.ligasExploradas.size,2,' ligas','common');
    addTierLogro('aleat','<img src="aventurero.webp" class="logro-img-icon" alt="Aventurero">','Aventurero',s.vuelosAleatorios||0,10,' vuelos','common');
    addTierLogro('racha','<img src="constante.webp" class="logro-img-icon" alt="Constante">','Constante',s.rachaActual||1,7,' días','rare');
    addTierLogro('maxscore','<img src="record.webp" class="logro-img-icon" alt="Récord">','Récord',s.maxScore||0,5000,' pts','epic');
    addTierLogro('xptotal','<img src="acumulador.webp" class="logro-img-icon" alt="Acumulador">','Acumulador',s.xpTotal||0,10000,' XP','epic');

// ⚔️ NUEVOS LOGROS COMPETITIVOS DEL VERSUS 1V1
addTierLogro('versus_win','<img src="dominante.webp" class="logro-img-icon" alt="Dominante">','Dominante',s.partidasGanadas||0,3,' victorias','epic');

logros.push({id:'bienvenido',icon:'<img src="primer-despegue.webp" class="logro-img-icon" alt="Primer Despegue">',name:'Primer Despegue',rarity:'common',req:'Abrí la app por primera vez',unlocked:s.sesionesTotal>=1,pct:s.sesionesTotal>=1?100:0,pctLabel:''});
logros.push({id:'nick',icon:'<img src="identidad.webp" class="logro-img-icon" alt="Identidad">',name:'Identidad',rarity:'common',req:'Personalizá tu apodo',unlocked:!!getPref('ev_custom_nick',''),pct:getPref('ev_custom_nick','')?100:0,pctLabel:''});
logros.push({id:'primer_versus',icon:'<img src="bautismo-de-fuego.webp" class="logro-img-icon" alt="Bautismo de Fuego">',name:'Bautismo de Fuego',rarity:'common',req:'Ganá tu primer Versus 1v1',unlocked:(s.partidasGanadas||0)>=1,pct:(s.partidasGanadas||0)>=1?100:0,pctLabel:''});

// 🏆 LOGROS DE TORNEOS Y ONCE INICIAL
const copasGanadasArray = s.copasGanadas || [];
const tieneNac = copasGanadasArray.some(c => c.tier === 'nacional');
const tieneCont = copasGanadasArray.some(c => c.tier === 'continental');
const tieneClubes = copasGanadasArray.some(c => c.tier === 'mundial_clubes');
const tieneMundial = copasGanadasArray.some(c => c.tier === 'mundial');

let maxOvrIndividual = 0;
if (typeof AVATARES_LISTA !== 'undefined') {
    obtenerAvataresVisibles().forEach(a => {
        const ovr = obtenerOvrJugador(a.id);
        if (ovr > maxOvrIndividual) maxOvrIndividual = ovr;
    });
}

logros.push({id:'copa_nacional',icon:'<img src="medalla-bronce.webp" class="logro-img-icon" alt="Copa Desafío">',name:'Gran Desafío',rarity:'rare',req:'Levantá la Copa Desafío',unlocked:tieneNac,pct:tieneNac?100:0,pctLabel:tieneNac?'1/1':'0/1'});
logros.push({id:'copa_continental',icon:'<img src="medalla-plata.webp" class="logro-img-icon" alt="Copa Continental">',name:'Rey de América',rarity:'epic',req:'Levantá la Copa Continental',unlocked:tieneCont,pct:tieneCont?100:0,pctLabel:tieneCont?'1/1':'0/1'});
logros.push({id:'copa_mundial_clubes',icon:'<img src="medalla-oro.webp" class="logro-img-icon" alt="Mundial de Clubes">',name:'Rey de Clubes',rarity:'epic',req:'Levantá el Mundial de Clubes',unlocked:tieneClubes,pct:tieneClubes?100:0,pctLabel:tieneClubes?'1/1':'0/1'});
logros.push({id:'copa_mundial',icon:'<img src="estrella.webp" class="logro-img-icon" alt="Copa del Mundo">',name:'Campeón del Mundo',rarity:'epic',req:'Levantá la Copa del Mundo',unlocked:tieneMundial,pct:tieneMundial?100:0,pctLabel:tieneMundial?'1/1':'0/1'});
logros.push({id:'entrenador_estrella',icon:'<img src="estrella.webp" class="logro-img-icon" alt="Estrella">',name:'DT Galáctico',rarity:'rare',req:'Entrená a un futbolista a 80+ GRL',unlocked:maxOvrIndividual>=80,pct:maxOvrIndividual>=80?100:Math.min(100, Math.round((maxOvrIndividual/80)*100)),pctLabel:`${maxOvrIndividual}/80 GRL`});

logros.push({id:'localista',icon:'<img src="gps-humano.webp" class="logro-img-icon" alt="GPS Humano">',name:'GPS Humano',rarity:'rare',req:'Adiviná a menos de 5 km',unlocked:s.medallaLocalista,pct:s.medallaLocalista?100:0,pctLabel:''});
logros.push({id:'unKm',icon:'<img src="ojo-de-aguila.webp" class="logro-img-icon" alt="Ojo de Águila">',name:'Ojo de Águila',rarity:'epic',req:'Adiviná a menos de 1 km',unlocked:s.guessrUnKm,pct:s.guessrUnKm?100:0,pctLabel:''});
logros.push({id:'perfecto',icon:'<img src="perfeccionista.webp" class="logro-img-icon" alt="Perfeccionista">',name:'Perfeccionista',rarity:'epic',req:'Todo Guessr >4000 pts',unlocked:s.guessrPerfecto,pct:s.guessrPerfecto?100:0,pctLabel:''});
logros.push({id:'ordenPerfecto',icon:'<img src="estratega.webp" class="logro-img-icon" alt="Estratega">',name:'Estratega',rarity:'epic',req:'Orden perfecto sin errores',unlocked:s.ordenSinFallar,pct:s.ordenSinFallar?100:0,pctLabel:''});
    return logros;
}

// --- Despliegue de Logros en Celulares ---

// 📱 Función para abrir/cerrar la Vitrina de Logros en celulares
function toggleLogrosMobile() {
    const wrapper = document.getElementById('logros-content-wrapper');
    const chev = document.getElementById('logros-chevron');
    if (wrapper) {
        const isOpen = wrapper.classList.toggle('open');
        if (chev) chev.style.transform = isOpen ? 'rotate(180deg)' : 'rotate(0deg)';
    }
}

// --- Generador de Carta FUT en Imagen ---

const FALLBACK_PIXEL_BASE64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

// 🍏 Helper para convertir cualquier Blob (incluyendo WebP) a DataURL en formato PNG estándar
function blobAPngDataUrl(blob) {
    return new Promise((resolve) => {
        const objUrl = URL.createObjectURL(blob);
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = img.naturalWidth || img.width || 100;
                canvas.height = img.naturalHeight || img.height || 100;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                URL.revokeObjectURL(objUrl);
                const pngData = canvas.toDataURL('image/png');
                resolve(pngData);
            } catch (err) {
                URL.revokeObjectURL(objUrl);
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result);
                reader.onerror = () => resolve(FALLBACK_PIXEL_BASE64);
                reader.readAsDataURL(blob);
            }
        };
        img.onerror = () => {
            URL.revokeObjectURL(objUrl);
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = () => resolve(FALLBACK_PIXEL_BASE64);
            reader.readAsDataURL(blob);
        };
        img.src = objUrl;
    });
}

async function urlABase64Seguro(url) {
    if (!url || typeof url !== 'string') return FALLBACK_PIXEL_BASE64;
    if (url.startsWith('data:image/png')) return url;

    // Si ya es un data URI pero en otro formato (WebP/JPEG), lo convertimos a PNG
    if (url.startsWith('data:image')) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.naturalWidth || 100;
                    canvas.height = img.naturalHeight || 100;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    resolve(canvas.toDataURL('image/png'));
                } catch (e) {
                    resolve(url);
                }
            };
            img.onerror = () => resolve(url);
            img.src = url;
        });
    }

    let absUrl;
    try {
        absUrl = new URL(url, window.location.href).href;
    } catch (err) {
        return FALLBACK_PIXEL_BASE64;
    }

    // 1. Fetch directo (mismo origen o con cabeceras CORS válidas)
    try {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 3500);
        const res = await fetch(absUrl, { mode: 'cors', signal: ctrl.signal });
        clearTimeout(tid);
        if (res.ok) {
            const blob = await res.blob();
            const pngData = await blobAPngDataUrl(blob);
            if (pngData && typeof pngData === 'string' && pngData.startsWith('data:image')) {
                return pngData;
            }
        }
    } catch (e) {}

    // 2. Fallback por Proxy CORS si la imagen viene de un dominio externo
    if (absUrl.startsWith('http')) {
        try {
            const ctrl = new AbortController();
            const tid = setTimeout(() => ctrl.abort(), 4000);
            const proxyUrl = `https://wsrv.nl/?url=${encodeURIComponent(absUrl)}&output=png`;
            const resProxy = await fetch(proxyUrl, { mode: 'cors', signal: ctrl.signal });
            clearTimeout(tid);
            if (resProxy.ok) {
                const blob = await resProxy.blob();
                const pngData = await blobAPngDataUrl(blob);
                if (pngData && typeof pngData === 'string' && pngData.startsWith('data:image')) {
                    return pngData;
                }
            }
        } catch (e) {}
    }

    // 3. Fallback directo creando un elemento Image con crossOrigin anónimo
    try {
        const directPng = await new Promise((resolve) => {
            const directImg = new Image();
            directImg.crossOrigin = 'anonymous';
            directImg.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = directImg.naturalWidth || 100;
                    canvas.height = directImg.naturalHeight || 100;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(directImg, 0, 0);
                    resolve(canvas.toDataURL('image/png'));
                } catch (err) {
                    resolve(FALLBACK_PIXEL_BASE64);
                }
            };
            directImg.onerror = () => resolve(FALLBACK_PIXEL_BASE64);
            directImg.src = absUrl;
        });
        if (directPng && directPng !== FALLBACK_PIXEL_BASE64) return directPng;
    } catch (e) {}

    return FALLBACK_PIXEL_BASE64;
}

async function generarYDescargarPosterFUT() {
    const cardElement = document.getElementById('fut-card-main');
    if (!cardElement) {
        showToast("No se encontró la carta para exportar", "ph-warning-circle", "danger");
        return;
    }

    showToast("Guardando tu carta...", "ph-hourglass", "info");

    const nivelIdx = calcularNivelIdx(userStats.xpTotal);
    const nivel = NIVELES[nivelIdx];
    const racha = userStats.rachaActual || 1;
    const victorias = userStats.partidasGanadas || 0;
    const customNick = getPref('ev_custom_nick', '') || (obtenerUsuarioLogueado() ? obtenerUsuarioLogueado().name.split(' ')[0] : 'Jugador');

    const urlReto = `https://www.estadiosvirtuales.com/?perfil=${encodeURIComponent(customNick)}`;
    const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(urlReto)}&color=00e676&bgcolor=142030`;

    // 1. Contenedor anclado a (0,0) detrás de la interfaz para captura exacta sin desfasajes
    const poster = document.createElement('div');
    poster.id = 'poster-export-container';
    poster.style.cssText = 'position: fixed; left: 0; top: 0; width: 450px; height: 800px; z-index: -9999; opacity: 1; pointer-events: none; background: radial-gradient(circle at 50% 28%, #0d2724 0%, #0c1626 55%, #060a10 100%); overflow: hidden; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 24px 20px 20px; box-sizing: border-box; font-family: "Segoe UI", system-ui, sans-serif; color: #ffffff;';

    const logoHeaderUrl = new URL('escudos/Logo.webp', window.location.href).href;
    const nivelIconUrl = new URL(nivel.iconUrl || 'pelota.webp', window.location.href).href;
    const fuegoIconUrl = new URL('fuego.webp', window.location.href).href;
    const trofeoIconUrl = new URL('trofeo.webp', window.location.href).href;
    const dueloIconUrl = new URL('liga-icon-historial.webp', window.location.href).href;

    poster.innerHTML = `
        <div class="poster-header" style="display:flex; align-items:center; gap:12px; width:100%; justify-content:center;">
            <img class="poster-logo" src="${logoHeaderUrl}" alt="Logo" style="width:38px; height:38px; border-radius:10px; border:1.5px solid var(--accent-color); object-fit:cover;">
            <div class="poster-header-text" style="display:flex; flex-direction:column; text-align:left;">
                <div class="poster-title" style="font-size:1.15rem; font-weight:900; letter-spacing:1.5px; color:#ffffff; text-transform:uppercase;">Estadios Virtuales</div>
                <div class="poster-subtitle" style="font-size:0.65rem; font-weight:800; letter-spacing:2px; color:var(--accent-color); text-transform:uppercase;">El mundo desde el aire</div>
            </div>
        </div>

        <div class="poster-card-wrapper" style="position:relative; display:flex; justify-content:center; align-items:center; margin:6px 0; width:100%; height:455px;">
            <div style="position:absolute; width:280px; height:380px; border-radius:24px; background:radial-gradient(circle, rgba(0,230,118,0.18) 0%, transparent 70%); filter:blur(16px); z-index:1;"></div>
            <div id="poster-card-clone-container" style="z-index:5;"></div>
        </div>

        <div class="poster-stats-badges">
            <div class="poster-badge">
                <img src="${nivelIconUrl}" class="poster-badge-icon icon-poster-rango" alt="Nivel">
                <div class="poster-badge-text-group">
                    <span class="poster-badge-title">${nivel.nombre.replace(/\s+Lvl\s+\d+/i, '')}</span>
                    <span class="poster-badge-sub sub-lvl">Nivel ${nivelIdx}</span>
                </div>
            </div>
            <div class="poster-badge">
                <img src="${fuegoIconUrl}" class="poster-badge-icon icon-poster-racha" alt="Racha">
                <div class="poster-badge-text-group">
                    <span class="poster-badge-title">${racha} Días</span>
                    <span class="poster-badge-sub sub-streak">Racha</span>
                </div>
            </div>
            <div class="poster-badge">
                <img src="${trofeoIconUrl}" class="poster-badge-icon icon-poster-victorias" alt="Victorias">
                <div class="poster-badge-text-group">
                    <span class="poster-badge-title">${victorias} PG</span>
                    <span class="poster-badge-sub sub-wins">Victorias</span>
                </div>
            </div>
        </div>

        <div class="poster-footer-cta">
            <img class="poster-qr" src="${qrApiUrl}" alt="QR">
            <div class="poster-cta-text">
                <strong>¿Te animás a ganarme?</strong>
                <span>Escaneá el QR y desafiame en vivo.</span>
            </div>
            <div class="poster-cta-duel">
                <img src="${dueloIconUrl}" alt="Duelo 1v1" class="poster-duel-img">
            </div>
        </div>
    `;

    document.body.appendChild(poster);

    // Clon de la carta FUT
    const cardClone = cardElement.cloneNode(true);
    cardClone.id = "fut-card-clone";
    cardClone.style.transform = 'scale(1.0)';
    cardClone.style.transformOrigin = 'center center';
    cardClone.style.margin = '0';
    cardClone.style.boxShadow = '0 12px 35px rgba(0,0,0,0.6)';
    poster.querySelector('#poster-card-clone-container').appendChild(cardClone);

    try {
        // Conversión a Base64 PNG pura de todas las imágenes (blindaje total iOS / Safari WebKit)
        const allImages = Array.from(poster.querySelectorAll('img'));
        await Promise.all(allImages.map(async (img) => {
            const rawSrc = img.getAttribute('src') || img.src;
            const b64 = await urlABase64Seguro(rawSrc);
            
            img.src = b64;
            img.removeAttribute('srcset');
            img.removeAttribute('crossorigin');
            img.removeAttribute('loading');
            img.removeAttribute('referrerpolicy');

            if (img.decode) {
                try { await img.decode(); } catch (e) {}
            } else if (!img.complete) {
                await new Promise(res => { img.onload = res; img.onerror = res; });
            }
        }));

        // Aseguramos que todas las fuentes tipográficas estén montadas
        if (document.fonts && document.fonts.ready) {
            try { await document.fonts.ready; } catch (e) {}
        }

        // Breve pausa para asegurar sincronización en el árbol DOM
        await new Promise(r => setTimeout(r, 150));

        // 🍏 Pase 1 (Warm-up silencioso para Safari WebKit en iOS): precarga texturas internas de foreignObject
        try {
            await htmlToImage.toJpeg(poster, {
                quality: 0.5,
                pixelRatio: 1,
                backgroundColor: '#090e15',
                skipFonts: true
            });
        } catch (e) {}

        await new Promise(r => setTimeout(r, 120));

        // 🍏 Pase 2 (Definitivo en alta resolución): Renderizado completo con todas las imágenes ya presentes en caché
        const dataUrl = await htmlToImage.toJpeg(poster, {
            quality: 0.95,
            pixelRatio: 2.0,
            backgroundColor: '#090e15',
            width: 450,
            height: 800,
            skipFonts: true
        });

        poster.remove();

        const triggerDownload = () => {
            const link = document.createElement('a');
            link.download = `carta-fut-${customNick.toLowerCase().replace(/\s+/g, '-')}.jpg`;
            link.href = dataUrl;
            document.body.appendChild(link);
            link.click();
            link.remove();
            showToast("¡Tu carta fue guardada con éxito! 🏆", "ph-check-circle", "success");
        };

        const esMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

        if (esMobile && navigator.canShare) {
            try {
                const res = await fetch(dataUrl);
                const blob = await res.blob();
                const file = new File([blob], `carta-fut-${customNick.toLowerCase().replace(/\s+/g, '-')}.jpg`, { type: 'image/jpeg' });

                if (navigator.canShare({ files: [file] })) {
                    await navigator.share({
                        files: [file],
                        title: 'Mi Carta en Estadios Virtuales ⚽',
                        text: `🏆 ¡Mirá mi carta de Estadios Virtuales! ¿Podés ganarme en un 1v1? 🌍⚽`
                    });
                    showToast("¡Listo para compartir!", "ph-share-network", "success");
                    return;
                }
            } catch (shareErr) {
                if (shareErr && shareErr.name === 'AbortError') {
                    // El usuario canceló conscientemente el menú de compartir nativo
                    return;
                }
                console.warn("Cancelación de compartir nativo, procediendo a descarga directa:", shareErr);
            }
        }

        triggerDownload();

    } catch (error) {
        console.error("Error al exportar el póster de la carta FUT:", error);
        if (poster && poster.parentNode) poster.remove();
        showToast("Error al guardar la carta. Intentá de nuevo.", "ph-warning-circle", "danger");
    }
}


// =============================================================================
// 🌐 EXPORTACIÓN AL ÁMBITO GLOBAL (WINDOW)
// =============================================================================
window.AVATARES_LISTA = AVATARES_LISTA;
window.TEMAS_LISTA = TEMAS_LISTA;
window.normalizarAvatarId = normalizarAvatarId;
window.esAvatarBloqueado = esAvatarBloqueado;
window.esAvatarBloqueadoParaUsuario = esAvatarBloqueadoParaUsuario;
window.generarAvatarHTML = generarAvatarHTML;
window.obtenerAvatarParaUsuario = obtenerAvatarParaUsuario;
window.obtenerAvatarCirculoHTML = obtenerAvatarCirculoHTML;
window.inspeccionarPerfilRival = inspeccionarPerfilRival;
window.cerrarModalInspeccionarRival = cerrarModalInspeccionarRival;
window.cambiarTabInspeccionar = cambiarTabInspeccionar;
window.renderizarModalInspeccion = renderizarModalInspeccion;

window.abrirModalPerfil = abrirModalPerfil;
window.cerrarModalPerfil = cerrarModalPerfil;
window.obtenerNombreAvatar = obtenerNombreAvatar;
window.obtenerNivelAvatar = obtenerNivelAvatar;
window.verificarApodoDisponible = verificarApodoDisponible;
window.guardarPersonalizacion = guardarPersonalizacion;
window.actualizarApodoEnTodoElSistema = actualizarApodoEnTodoElSistema;
window.cerrarSesion = cerrarSesion;
window.previsualizarTema = previsualizarTema;

window.calcularLogros = calcularLogros;
window.filtrarLogros = filtrarLogros;
window.renderizarGridLogros = renderizarGridLogros;
window.toggleLogrosMobile = toggleLogrosMobile;

window.reproducirSonidoApertura = reproducirSonidoApertura;
window.verificarSobreBienvenidaPostPartida = verificarSobreBienvenidaPostPartida;
window.animarAperturaSobre = animarAperturaSobre;
window.seleccionarCapitanInicial = seleccionarCapitanInicial;
window.comprobarRecompensaNivel = comprobarRecompensaNivel;
window.cerrarModalRecompensa = cerrarModalRecompensa;

window.urlABase64Seguro = urlABase64Seguro;
window.generarYDescargarPosterFUT = generarYDescargarPosterFUT;
window.compartirCartaFUT = abrirModalOpcionesCompartir;
