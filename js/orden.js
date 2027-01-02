// ========================================================
// 🏆 ESTADIOSVIRTUALES.COM - MÓDULO: DESAFÍO DE ORDEN
// ========================================================

let orderList = [];
let orderSelectedIdx = null;
let orderModo = "";
let orderPuntosGanados = 0;
let orderStartTime = 0;
let _orderUltimaPartidaLegitima = false;
let _orderConfettiTimer = null;

function cerrarModalOrden() {
    if (_orderConfettiTimer) {
        clearTimeout(_orderConfettiTimer);
        _orderConfettiTimer = null;
    }
    if (typeof touchCloneElOrden !== 'undefined' && touchCloneElOrden) {
        try { touchCloneElOrden.remove(); } catch (_) {}
        touchCloneElOrden = null;
    }
    if (typeof touchOriginIdxOrden !== 'undefined') touchOriginIdxOrden = null;
    if (typeof dragSourceIdxOrden !== 'undefined') dragSourceIdxOrden = null;
    if (typeof _orderResuelto !== 'undefined') _orderResuelto = false;
    if (typeof window.limpiarDueloCapacidad1v1AlCerrar === 'function') {
        try { window.limpiarDueloCapacidad1v1AlCerrar(); } catch (_) {}
    }

    const zoomM = document.getElementById('order-photo-zoom-modal');
    if (zoomM) zoomM.style.display = 'none';

    const m = document.getElementById('order-modal');
    if (m) {
        m.style.display = 'none';
        const content = m.querySelector('.modal-content');
        if (content) content.classList.remove('order-game-active');
    }
    orderSelectedIdx = null;
    orderList = [];
    if (typeof verificarSobreBienvenidaPostPartida === 'function') {
        verificarSobreBienvenidaPostPartida();
    }
}

async function abrirModalRankingOrden(modo = 'capacidad') {
    const body = document.getElementById('ranking-modal-body');
    if (!body) return;
    const esDuelo = (modo === 'duelo');
    const esDuelo1v1 = (modo === 'duelo_1v1');
    const esCapacidad = !esDuelo && !esDuelo1v1;
    body.innerHTML = '<div style="text-align:center;padding:50px 20px;color:var(--text-muted);"><i class="ph-duotone ph-circle-notch" style="font-size:2.5rem;color:var(--accent-color);animation:spinSlow 1s linear infinite;"></i><br><br>Conectando...</div>';
    document.getElementById('ranking-modal').style.display = 'flex';

    const u = typeof obtenerUsuarioLogueado === 'function' ? obtenerUsuarioLogueado() : null;
    const miNombre = (typeof getPref === 'function' ? getPref('ev_custom_nick', '') : '') || (u ? u.name.split(' ')[0] : 'Vos');
    const miApodo = (miNombre || '').trim().toLowerCase();
    const esApodoValido = Boolean(miApodo && miApodo !== 'vos' && miApodo !== 'anónimo' && miApodo !== 'anonimo' && miApodo !== 'invitado' && miApodo !== 'jugador');

    try {
        let todosOrdenados = [];
        let recordReal = 0;
        let cantPartidas = 0;

        if (esCapacidad) {
            const { data: rankingRaw, error } = await supabaseClient
                .from('ranking')
                .select('nombre, puntaje')
                .eq('juego', 'capacidad')
                .order('puntaje', { ascending: false })
                .limit(500);

            if (error) throw error;

            const mejorPorJugador = {};
            (rankingRaw || []).forEach(row => {
                const n = (row.nombre || '').trim();
                const p = row.puntaje || 0;
                if (!n || n.toLowerCase() === 'anónimo' || n.toLowerCase() === 'anonimo') return;
                const clave = n.toLowerCase();
                if (clave.includes('test') || clave.includes('prueba')) return;
                if (typeof esRegistroBot === 'function' && esRegistroBot(n, p)) return;
                if (!mejorPorJugador[clave] || p > mejorPorJugador[clave].puntaje) {
                    mejorPorJugador[clave] = { nombre: n, puntaje: p };
                }
            });

            todosOrdenados = Object.values(mejorPorJugador).sort((a, b) => b.puntaje - a.puntaje);

            if (esApodoValido) {
                const { data: filasPorNombre } = await supabaseClient
                    .from('ranking')
                    .select('nombre, puntaje')
                    .eq('juego', 'capacidad')
                    .ilike('nombre', miApodo)
                    .order('puntaje', { ascending: false })
                    .limit(20);
                const exacta = (filasPorNombre || []).find(r => (r.nombre || '').trim().toLowerCase() === miApodo);
                if (exacta) recordReal = exacta.puntaje || 0;
            }
            const miPuestoTmp = todosOrdenados.findIndex(r => r.nombre.toLowerCase() === miApodo);
            if (miPuestoTmp !== -1 && todosOrdenados[miPuestoTmp].puntaje > recordReal) {
                recordReal = todosOrdenados[miPuestoTmp].puntaje;
            }

            cantPartidas = userStats['partidas_capacidad'] || 0;
            if (supabaseClient && esApodoValido) {
                try {
                    const { data: filasJug } = await supabaseClient
                        .from('ranking')
                        .select('nombre')
                        .eq('juego', 'capacidad')
                        .ilike('nombre', miApodo)
                        .limit(500);
                    const partidasDb = (filasJug || []).filter(r => (r.nombre || '').trim().toLowerCase() === miApodo).length;
                    if (partidasDb > cantPartidas) {
                        cantPartidas = partidasDb;
                        userStats['partidas_capacidad'] = cantPartidas;
                    }
                } catch(e) {}
            }
        } else {
            const { data: perfilesRaw, error } = await supabaseClient
                .from('perfiles')
                .select('id_usuario, datos_juego')
                .not('id_usuario', 'like', 'desafio_%')
                .not('id_usuario', 'like', 'sala_priv_%')
                .limit(500);

            if (error) throw error;

            const mejorPorJugador = {};
            (perfilesRaw || []).forEach(r => {
                const dj = r.datos_juego || {};
                const val = esDuelo1v1
                    ? Number(dj.dueloCap1v1Ganadas || 0)
                    : Number(dj.mejorRachaCapacidad || 0);
                if (val <= 0) return;
                const n = (dj.preferencias && dj.preferencias.custom_nick) ? dj.preferencias.custom_nick.trim() : '';
                if (!n || ['anónimo', 'anonimo', 'jugador', 'invitado'].includes(n.toLowerCase())) return;
                const clave = n.toLowerCase();
                if (clave.includes('test') || clave.includes('prueba')) return;
                if (!mejorPorJugador[clave] || val > mejorPorJugador[clave].puntaje) {
                    mejorPorJugador[clave] = { nombre: n, puntaje: val };
                }
            });

            todosOrdenados = Object.values(mejorPorJugador).sort((a, b) => b.puntaje - a.puntaje);
            if (esDuelo1v1) {
                recordReal = (typeof userStats !== 'undefined' && userStats.dueloCap1v1Ganadas) ? Number(userStats.dueloCap1v1Ganadas) : 0;
                cantPartidas = Number((typeof userStats !== 'undefined' && userStats.dueloCap1v1Jugadas) ? userStats.dueloCap1v1Jugadas : 0);
            } else {
                recordReal = (typeof userStats !== 'undefined' && userStats.mejorRachaCapacidad) ? Number(userStats.mejorRachaCapacidad) : 0;
                cantPartidas = Number((typeof userStats !== 'undefined' && userStats['partidas_duelo_capacidad']) ? userStats['partidas_duelo_capacidad'] : 0);
            }
            const miPuestoTmp = todosOrdenados.findIndex(r => r.nombre.toLowerCase() === miApodo);
            if (miPuestoTmp !== -1 && todosOrdenados[miPuestoTmp].puntaje > recordReal) {
                recordReal = todosOrdenados[miPuestoTmp].puntaje;
            }
        }

        const ranking = todosOrdenados.slice(0, 50);
        if (typeof cargarAvataresParaNombres === 'function') {
            await cargarAvataresParaNombres(ranking.map(f => f.nombre));
        } else if (typeof precargarAvataresComunidad === 'function') {
            await precargarAvataresComunidad();
        }

        const miPuestoIdx = esApodoValido ? todosOrdenados.findIndex(f => (f.nombre || '').trim().toLowerCase() === miApodo) : -1;
        const textoRecord = recordReal > 0
            ? ((esDuelo || esDuelo1v1) ? recordReal.toLocaleString('es-AR') : `${recordReal.toLocaleString('es-AR')} pts`)
            : (esDuelo1v1 ? '0' : 'Sin récord');
        const textoPosicion = miPuestoIdx !== -1 ? `#${miPuestoIdx + 1}` : (recordReal > 0 ? '+50' : 'Sin clasif.');
        const textoPartidas = `${cantPartidas} ${cantPartidas === 1 ? 'Jugada' : 'Jugadas'}`;

        const headerConfig = esDuelo1v1 ? {
            img: 'cap-1v1-gold.webp',
            fallback: 'duelo-capacidad.webp',
            glowClass: 'glow-gold',
            badgeImg: 'cap-1v1-gold.webp',
            badgeTitle: 'Top 50 Global',
            badgeSub: '1 vs 1 Capacidad',
            badgeColor: '#fbbf24',
            pill1Label: 'VICTORIAS 1V1',
            pill1Val: textoRecord,
            pill1Icon: 'ph-trophy',
            pill2Label: 'POSICIÓN',
            pill2Val: textoPosicion,
            pill2Icon: 'ph-hash',
            pill3Label: 'PARTIDAS',
            pill3Val: textoPartidas,
            pill3Icon: 'ph-game-controller'
        } : esDuelo ? {
            img: 'duelo-capacidad.webp',
            fallback: 'capacidad.webp',
            glowClass: 'glow-gold',
            badgeImg: 'duelo-capacidad.webp',
            badgeTitle: 'Top 50 Global',
            badgeSub: '¿Cuál es más grande?',
            badgeColor: '#fbbf24',
            pill1Label: 'MEJOR RACHA',
            pill1Val: textoRecord,
            pill1Icon: 'ph-fire',
            pill2Label: 'POSICIÓN',
            pill2Val: textoPosicion,
            pill2Icon: 'ph-hash',
            pill3Label: 'PARTIDAS',
            pill3Val: textoPartidas,
            pill3Icon: 'ph-game-controller'
        } : {
            img: 'capacidad.webp',
            fallback: 'capacidad.webp',
            glowClass: 'glow-gold',
            badgeImg: 'capacidad.webp',
            badgeTitle: 'Top 50 Global',
            badgeSub: 'Ordenar Top 5',
            badgeColor: '#fbbf24',
            pill1Label: 'TU RÉCORD',
            pill1Val: textoRecord,
            pill1Icon: 'ph-trophy',
            pill2Label: 'POSICIÓN',
            pill2Val: textoPosicion,
            pill2Icon: 'ph-hash',
            pill3Label: 'PARTIDAS',
            pill3Val: textoPartidas,
            pill3Icon: 'ph-game-controller'
        };

        const subMenuHTML = `
        <div class="liga-tabs-row ranking-tabs-row tabs-3">
            <button class="liga-tab-btn tab-btn-cap-gold ${esCapacidad ? 'active' : ''}" onclick="abrirModalRankingOrden('capacidad')">
                <img src="capacidad.webp" alt="Ordenar Top 5" class="ranking-tab-img"> <span>Top 5</span>
            </button>
            <button class="liga-tab-btn tab-btn-cap-gold ${esDuelo ? 'active' : ''}" onclick="abrirModalRankingOrden('duelo')">
                <img src="duelo-capacidad.webp" alt="Racha Individual" class="ranking-tab-img"> <span>Individual</span>
            </button>
            <button class="liga-tab-btn tab-btn-cap-1v1 ${esDuelo1v1 ? 'active' : ''}" onclick="abrirModalRankingOrden('duelo_1v1')">
                <img src="cap-1v1-gold.webp" alt="1 vs 1 Capacidad" class="ranking-tab-img"> <span>1 vs 1 Cap.</span>
            </button>
        </div>`;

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

        const colHeaderHTML = (esDuelo || esDuelo1v1)
            ? `<div class="liga-row-item" style="padding:8px 14px;font-size:0.7rem;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;color:var(--text-muted);background:rgba(255,255,255,0.03);border-bottom:1px solid var(--border-subtle);pointer-events:none;"><span>Jugador</span><span>${esDuelo1v1 ? 'Victorias' : 'Mejor Racha'}</span></div>`
            : '';
        let htmlContenido = `<div class="liga-table-card">${colHeaderHTML}<div class="ranking-rows-scroll">`;
        if (!ranking || !ranking.length) {
            htmlContenido += `<p style="color:var(--text-muted);text-align:center;padding:36px 20px;font-size:0.85rem;">Aún no hay récords registrados en este modo.</p>`;
        } else {
            ranking.forEach((f, i) => {
                const med = renderRankSlot(i);
                const nombreJugador = (f.nombre || 'Anónimo').trim();
                const esPropio = miNombre && nombreJugador.toLowerCase() === miNombre.toLowerCase();
                const valorHtml = (esDuelo || esDuelo1v1)
                    ? `${(f.puntaje || 0).toLocaleString('es-AR')}`
                    : `${(f.puntaje || 0).toLocaleString('es-AR')} <span style="font-size:.78rem; color:var(--text-muted); font-weight:700;">pts</span>`;

                htmlContenido += `
                <div class="liga-row-item ${esPropio ? 'es-propio' : ''}">
                    <span class="inspect-clickable-user" onclick="inspeccionarPerfilRival('${nombreJugador.replace(/'/g, "\\'")}')" title="Ver carta de ${sanitizarHTML(nombreJugador)}">
                        ${med} ${obtenerAvatarCirculoHTML(nombreJugador)} <span class="ranking-user-name">${sanitizarHTML(nombreJugador)}</span>
                    </span>
                    <span style="color:var(--accent-color); font-weight:900; font-size:1.05rem; font-variant-numeric:tabular-nums;">
                        ${valorHtml}
                    </span>
                </div>`;
            });
        }
        htmlContenido += '</div>';

        if (miPuestoIdx >= 50 && recordReal > 0) {
            const valorStickyHtml = (esDuelo || esDuelo1v1)
                ? `${recordReal.toLocaleString('es-AR')}`
                : `${recordReal.toLocaleString('es-AR')} <span style="font-size:.78rem; color:var(--text-muted); font-weight:700;">pts</span>`;
            htmlContenido += `
            <div class="liga-row-item sticky-user-row es-propio">
                <span class="inspect-clickable-user" onclick="inspeccionarPerfilRival('${miNombre.replace(/'/g, "\\'")}')" title="Tu posición">
                    ${renderRankSlot(0, true, miPuestoIdx + 1)} ${obtenerAvatarCirculoHTML(miNombre)} <span class="ranking-user-name"><b>${sanitizarHTML(miNombre)} (Vos)</b></span>
                </span>
                <span style="color:var(--accent-color); font-weight:900; font-size:1.05rem; font-variant-numeric:tabular-nums;">
                    ${valorStickyHtml}
                </span>
            </div>`;
        }

        htmlContenido += '</div>';

        body.innerHTML = `
        <div class="ranking-split-grid">
            <div class="ranking-left-panel">
                <div class="ranking-brand-box">
                    <div class="trophy-stage-wrapper">
                        <div class="trophy-glow-backdrop ${headerConfig.glowClass}"></div>
                        <div class="trophy-main-img-box">
                            <img src="${headerConfig.img}" alt="Ícono Modo" class="trophy-main-img" onerror="this.src='${headerConfig.fallback}';">
                        </div>
                    </div>
                    <h2 class="liga-modal-title">Desafíos de Capacidad</h2>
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
                        <img src="${headerConfig.badgeImg}" alt="Ícono" class="badge-title-png-icon" onerror="this.src='${headerConfig.fallback}';">
                        <span class="badge-title-text">${headerConfig.badgeTitle}</span>
                        <span class="badge-sep">·</span>
                        <span class="badge-sub-pill" style="color:${headerConfig.badgeColor};">${headerConfig.badgeSub}</span>
                    </div>

                    <div class="ranking-search-box">
                        <i class="ph-bold ph-magnifying-glass"></i>
                        <input type="text" class="ranking-search-input" placeholder="Buscar jugador..." oninput="filtrarJugadoresRanking(this.value)">
                    </div>
                </div>
                ${htmlContenido}
            </div>
        </div>`;

    } catch (e) {
        console.error("Error al leer ranking de orden:", e);
        body.innerHTML = `<div style="text-align:center;padding:40px;color:var(--danger-color);"><i class="ph-duotone ph-warning-circle" style="font-size:3rem;"></i><br><br><b>Error de conexión con la base de datos</b></div>`;
    }
}

function abrirModalOrden() {
    const modal = document.getElementById('order-modal');
    const body = document.getElementById('order-modal-body');
    if (!modal || !body) return;

    modal.style.display = 'flex';
    const content = modal.querySelector('.modal-content');
    if (content) content.classList.remove('order-game-active');
    orderSelectedIdx = null;
    orderList = [];
    const mejorRacha = (typeof userStats !== 'undefined' && userStats.mejorRachaCapacidad) ? Number(userStats.mejorRachaCapacidad) : 0;

    body.innerHTML = `
    <div style="text-align:center; color:var(--text-main); padding: 10px 5px; display:flex; flex-direction:column; align-items:center; width: 100%;">
        <div style="margin-bottom: 16px;">
            <div style="width: 118px; height: 100px; margin: 0 auto 6px; display: flex; align-items: center; justify-content: center; filter: drop-shadow(0 0 18px rgba(234, 179, 8, 0.75));">
                <img src="podio.webp" alt="Desafíos de Capacidad" style="width: 100%; height: 100%; object-fit: contain;">
            </div>
            <h2 style="font-size: 1.4rem; font-weight: 900; text-transform: uppercase; letter-spacing: -0.5px; margin-bottom: 5px;">DESAFÍOS DE <span style="color:#fbbf24; text-shadow:0 0 16px rgba(245,158,11,0.55);">CAPACIDAD</span></h2>
            <p style="color: var(--text-muted); font-size: 0.84rem; max-width: 400px; line-height: 1.42; margin: 0 auto;">
                Elegí tu desafío y demostrá cuánto sabés del aforo real de las canchas del mundo.
            </p>
        </div>

        <div style="display: flex; flex-direction: column; gap: 11px; width: 100%; max-width: 420px; margin-bottom: 16px;">
            <button onclick="iniciarJuegoOrden('capacidad')" class="guessr-option-btn btn-opt-capacidad dc-hub-opt-btn">
                <div class="guessr-option-icon dc-hub-opt-icon">
                    <img src="capacidad.webp" alt="Ordenar Top 5" class="dc-hub-opt-img is-wide">
                </div>
                <div class="guessr-option-text">
                    <strong style="font-size: 1.02rem; color: #fbbf24;">Ordenar Top 5</strong>
                    <span>Ordená 5 estadios de mayor a menor capacidad</span>
                </div>
            </button>

            <button onclick="if(typeof abrirSubHubDueloCapacidad==='function'){abrirSubHubDueloCapacidad();}else{iniciarDueloCapacidad();}" class="guessr-option-btn btn-opt-capacidad btn-opt-duelo-cap dc-hub-opt-btn">
                <div class="guessr-option-icon dc-hub-opt-icon">
                    <img src="duelo-capacidad.webp" alt="¿Cuál es más grande?" class="dc-hub-opt-img is-padded">
                </div>
                <div class="guessr-option-text">
                    <strong style="font-size: 1.02rem; color: #fbbf24;">¿Cuál es más grande? <em class="ev-new-pill">1 VS 1</em></strong>
                    <span>Individual, 1 vs 1 en Vivo y Sala Privada · Récord: <b>${mejorRacha}</b></span>
                </div>
            </button>
        </div>

        <div style="width: 100%; max-width: 420px; border-top: 1px dashed var(--border-subtle); padding-top: 13px;">
            <button onclick="abrirModalRankingOrden('capacidad')" class="btn-3d btn-order-ranking-gold" style="width: 100%; padding: 12px; font-size: 0.88rem; font-weight: 800; gap: 8px;">
                <img src="medalla-oro.webp" alt="Ranking" style="width: 24px; height: 24px; object-fit: contain;"> Ranking Global de Capacidad
            </button>
        </div>
    </div>`;
}

function iniciarJuegoOrden(modo = 'capacidad') {
    const idPartida = typeof getUserId === 'function' ? getUserId() : 'guest';
    localStorage.setItem('ev_primera_partida_iniciada_' + idPartida, 'true');
    localStorage.setItem('ev_primera_partida_iniciada_global', 'true');
    const pool = (typeof catalogoGlobal !== 'undefined' && catalogoGlobal.length > 0) ? catalogoGlobal : (typeof estadiosCargados !== 'undefined' ? estadiosCargados : []);
    if (!pool.length) {
        if (typeof showToast === 'function') showToast('Esperá un momento...', 'ph-info', 'danger');
        return;
    }
    const modal = document.getElementById('order-modal');
    if (modal) {
        const content = modal.querySelector('.modal-content');
        if (content) content.classList.add('order-game-active');
    }
    orderModo = 'capacidad';
    orderSelectedIdx = null;
    orderPuntosGanados = 0;

    const validos = pool.filter(f => {
        const n = bscarPropiedad(f, 'Estadio'), c = bscarPropiedad(f, 'Club');
        if (!n || !c) return false;
        const raw = String(bscarPropiedad(f, 'Capacidad')).replace(/[^0-9]/g, '');
        return raw !== '' && parseInt(raw) > 0;
    });

    if (validos.length < 5) {
        if (typeof showToast === 'function') showToast('No hay suficientes datos.', 'ph-warning-circle', 'danger');
        return;
    }

    // Elegimos 5 estadios con capacidades DISTINTAS para que nunca haya empates injustos
    let sel = [], copia = [...validos];
    const capacidadesUsadas = new Set();
    const estadiosUsados = new Set();
    while (sel.length < 5 && copia.length > 0) {
        const idx = Math.floor(Math.random() * copia.length);
        const e = copia.splice(idx, 1)[0];
        const val = parseInt(String(bscarPropiedad(e, 'Capacidad')).replace(/[^0-9]/g, '')) || 0;
        const nomNorm = String(bscarPropiedad(e, 'Estadio') || '').trim().toLowerCase();
        if (capacidadesUsadas.has(val) || estadiosUsados.has(nomNorm)) continue;
        capacidadesUsadas.add(val);
        estadiosUsados.add(nomNorm);
        sel.push({
            estadio: bscarPropiedad(e, 'Estadio'),
            club: bscarPropiedad(e, 'Club'),
            pais: bscarPropiedad(e, 'País') || 'Argentina',
            linkVideo: bscarPropiedad(e, 'Link del Video') || '',
            foto: bscarPropiedad(e, 'Foto') || '',
            valor: val,
            correctIdx: -1
        });
    }
    if (sel.length < 5) {
        if (typeof showToast === 'function') showToast('No hay suficientes estadios con distinta capacidad.', 'ph-warning-circle', 'danger');
        return;
    }

    const ord = [...sel].sort((a, b) => b.valor - a.valor);
    sel.forEach(e => {
        e.correctIdx = ord.findIndex(o => o.estadio === e.estadio && o.club === e.club);
    });

    orderList = [...sel].sort(() => Math.random() - .5);
    // Garantizar que jamás arranque ya ordenado (evita puntuar perfecto sin jugar)
    let _shTries = 0;
    while (orderList.reduce((acc, e, i) => acc + Math.abs(i - e.correctIdx), 0) < 4 && _shTries < 12) {
        for (let i = orderList.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [orderList[i], orderList[j]] = [orderList[j], orderList[i]];
        }
        _shTries++;
    }
    _orderResuelto = false;
    _orderMovimientos = 0;
    orderStartTime = performance.now();
    renderJuegoOrden(false);
}

function obtenerMiniaturaEstadioOrden(est) {
    const link = est.linkVideo || '';
    if (link.includes('youtube.com') || link.includes('youtu.be')) {
        const match = link.match(/(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|v\/)|youtu\.be\/)([\w\-]{11})/i);
        if (match && match[1]) {
            return `https://img.youtube.com/vi/${match[1]}/mqdefault.jpg`;
        }
    }
    return est.foto || 'https://estadiosvirtuales.github.io/estadiosvirt/escudos/Logo.webp';
}

function obtenerFotoHdEstadioOrden(est) {
    const link = est.linkVideo || '';
    if (link.includes('youtube.com') || link.includes('youtu.be')) {
        const match = link.match(/(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|v\/)|youtu\.be\/)([\w\-]{11})/i);
        if (match && match[1]) {
            return `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg`;
        }
    }
    return est.foto || 'https://estadiosvirtuales.github.io/estadiosvirt/escudos/Logo.webp';
}

function abrirFotoEstadioZoom(e, url, estadio, club) {
    if (e) {
        e.stopPropagation();
        e.preventDefault();
    }
    const modal = document.getElementById('order-photo-zoom-modal');
    const imgEl = document.getElementById('order-zoom-img');
    const titleEl = document.getElementById('order-zoom-stadium-title');
    const clubEl = document.getElementById('order-zoom-club-title');
    if (!modal || !imgEl) return;

    imgEl.src = url;
    if (titleEl) titleEl.textContent = estadio || 'Estadio';
    if (clubEl) clubEl.textContent = club || '';

    modal.style.display = 'flex';
}

function cerrarFotoEstadioZoom(e) {
    if (e && e.target && e.target.closest && e.target.closest('.modal-content') && !e.target.closest('.close-btn')) {
        return;
    }
    const modal = document.getElementById('order-photo-zoom-modal');
    if (modal) modal.style.display = 'none';
}

function moverCardOrden(e, idx, delta) {
    if (e) {
        e.stopPropagation();
        e.preventDefault();
    }
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= orderList.length) return;
    intercambiarSlotsOrden(idx, targetIdx);
}

let dragSourceIdxOrden = null;
let touchOriginIdxOrden = null;
let touchMovedOrden = false;
let touchStartXOrden = 0;
let touchStartYOrden = 0;
let touchCloneElOrden = null;
let touchPreventClickOrden = false;
let _orderResuelto = false;
let _orderMovimientos = 0;
let _orderUltimoXpTs = 0;
let _orderUltimaXpGanada = 0;

function intercambiarSlotsOrden(sourceIdx, targetIdx) {
    if (_orderResuelto) return;
    if (sourceIdx === null || targetIdx === null || sourceIdx === undefined || targetIdx === undefined) return;
    sourceIdx = parseInt(sourceIdx);
    targetIdx = parseInt(targetIdx);
    if (isNaN(sourceIdx) || isNaN(targetIdx) || sourceIdx === targetIdx) return;
    if (sourceIdx < 0 || sourceIdx >= orderList.length || targetIdx < 0 || targetIdx >= orderList.length) return;
    const t = orderList[sourceIdx];
    orderList[sourceIdx] = orderList[targetIdx];
    orderList[targetIdx] = t;
    _orderMovimientos++;
    orderSelectedIdx = null;
    if (typeof reproducirSonido === 'function') reproducirSonido('whoosh');
    renderJuegoOrden(false);
}

// --- DRAG & DROP NATIVO EN ESCRITORIO (MOUSE) ---
window.iniciarArrastreOrden = function(e, idx) {
    dragSourceIdxOrden = idx;
    e.dataTransfer.setData("text/plain", String(idx));
    e.dataTransfer.effectAllowed = "move";
    const slot = document.querySelector(`.order-slot[data-slot-idx="${idx}"]`);
    if (slot) slot.classList.add('is-dragging');
};

window.permitirArrastreSobreOrden = function(e, idx) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragSourceIdxOrden !== null && dragSourceIdxOrden !== idx) {
        const slot = document.querySelector(`.order-slot[data-slot-idx="${idx}"]`);
        if (slot) slot.classList.add('is-drag-over');
    }
};

window.salirArrastreSobreOrden = function(e, idx) {
    const slot = document.querySelector(`.order-slot[data-slot-idx="${idx}"]`);
    if (slot) slot.classList.remove('is-drag-over');
};

window.finalizarArrastreOrden = function(e) {
    document.querySelectorAll('.order-slot').forEach(n => {
        n.classList.remove('is-dragging', 'is-drag-over');
    });
    dragSourceIdxOrden = null;
};

window.soltarCardOrden = function(e, targetIdx) {
    e.preventDefault();
    document.querySelectorAll('.order-slot').forEach(n => {
        n.classList.remove('is-dragging', 'is-drag-over');
    });
    let sourceIdx = dragSourceIdxOrden;
    if (sourceIdx === null || sourceIdx === undefined) {
        const raw = e.dataTransfer.getData("text/plain");
        if (raw !== "") sourceIdx = parseInt(raw);
    }
    dragSourceIdxOrden = null;
    if (sourceIdx !== null && !isNaN(sourceIdx) && sourceIdx !== targetIdx) {
        intercambiarSlotsOrden(sourceIdx, targetIdx);
    }
};

window.addEventListener('dragover', function(e) {
    if (dragSourceIdxOrden !== null) e.preventDefault();
}, false);
window.addEventListener('drop', function(e) {
    if (dragSourceIdxOrden !== null) {
        e.preventDefault();
        dragSourceIdxOrden = null;
        document.querySelectorAll('.order-slot').forEach(n => n.classList.remove('is-dragging', 'is-drag-over'));
    }
}, false);

// --- TOUCH DRAG & DROP EN CELULARES ---
window.iniciarTouchOrden = function(e, idx) {
    touchOriginIdxOrden = idx;
    touchMovedOrden = false;
    touchPreventClickOrden = false;
    const touch = e.touches[0];
    touchStartXOrden = touch.clientX;
    touchStartYOrden = touch.clientY;
};

window.moverTouchOrden = function(e) {
    if (touchOriginIdxOrden === null) return;
    const touch = e.touches[0];
    const dx = Math.abs(touch.clientX - touchStartXOrden);
    const dy = Math.abs(touch.clientY - touchStartYOrden);

    if (!touchMovedOrden && (dx > 8 || dy > 8)) {
        touchMovedOrden = true;
        touchPreventClickOrden = true;
        const originSlot = document.querySelector(`.order-slot[data-slot-idx="${touchOriginIdxOrden}"]`);
        if (originSlot) originSlot.classList.add('is-dragging');

        if (touchCloneElOrden) touchCloneElOrden.remove();
        touchCloneElOrden = document.createElement('div');
        touchCloneElOrden.className = 'order-touch-ghost';
        const est = orderList[touchOriginIdxOrden];
        if (est) {
            const thumb = obtenerMiniaturaEstadioOrden(est);
            touchCloneElOrden.innerHTML = `
                <div class="order-ghost-badge">#${touchOriginIdxOrden + 1}</div>
                <img src="${thumb}" class="order-ghost-img" alt="" draggable="false">
                <div class="order-ghost-title">${est.estadio}</div>
            `;
        }
        document.body.appendChild(touchCloneElOrden);
    }

    if (!touchMovedOrden || !touchCloneElOrden) return;

    if (e.cancelable) e.preventDefault();
    touchCloneElOrden.style.transform = `translate3d(${touch.clientX - 60}px, ${touch.clientY - 30}px, 0)`;

    touchCloneElOrden.style.display = 'none';
    const elemBelow = document.elementFromPoint(touch.clientX, touch.clientY);
    touchCloneElOrden.style.display = 'flex';

    document.querySelectorAll('.order-slot').forEach(n => n.classList.remove('is-drag-over'));
    const targetSlot = elemBelow ? elemBelow.closest('.order-slot') : null;
    if (targetSlot) {
        const tIdx = parseInt(targetSlot.dataset.slotIdx);
        if (!isNaN(tIdx) && tIdx !== touchOriginIdxOrden) {
            targetSlot.classList.add('is-drag-over');
        }
    }
};

window.soltarTouchOrden = function(e) {
    if (touchOriginIdxOrden === null) return;

    if (touchCloneElOrden) {
        touchCloneElOrden.remove();
        touchCloneElOrden = null;
    }

    document.querySelectorAll('.order-slot').forEach(n => {
        n.classList.remove('is-dragging', 'is-drag-over');
    });

    if (!touchMovedOrden) {
        touchOriginIdxOrden = null;
        return;
    }

    const touch = e.changedTouches[0];
    const elemBelow = document.elementFromPoint(touch.clientX, touch.clientY);
    const targetSlot = elemBelow ? elemBelow.closest('.order-slot') : null;

    if (targetSlot) {
        const targetIdx = parseInt(targetSlot.dataset.slotIdx);
        if (!isNaN(targetIdx) && targetIdx !== touchOriginIdxOrden) {
            intercambiarSlotsOrden(touchOriginIdxOrden, targetIdx);
        }
    }

    touchOriginIdxOrden = null;
    touchMovedOrden = false;
    setTimeout(() => { touchPreventClickOrden = false; }, 250);
};

window.cancelarTouchOrden = function(e) {
    if (touchCloneElOrden) {
        touchCloneElOrden.remove();
        touchCloneElOrden = null;
    }
    document.querySelectorAll('.order-slot').forEach(n => {
        n.classList.remove('is-dragging', 'is-drag-over');
    });
    touchOriginIdxOrden = null;
    touchMovedOrden = false;
    touchPreventClickOrden = false;
};

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const zoomModal = document.getElementById('order-photo-zoom-modal');
        if (zoomModal && zoomModal.style.display === 'flex') {
            zoomModal.style.display = 'none';
            e.stopPropagation();
        }
    }
});

function renderJuegoOrden(revelar = false) {
    const modal = document.getElementById('order-modal');
    if (modal) {
        const content = modal.querySelector('.modal-content');
        if (content) content.classList.add('order-game-active');
    }
    const body = document.getElementById('order-modal-body');
    if (!body) return;

    const imgIcono = '<img src="capacidad.webp" alt="Capacidad" style="width:32px;height:32px;object-fit:contain;">';
    const titulo = 'ORDENAR <span class="accent-word" style="color:#00e676; text-shadow:0 0 16px rgba(0,230,118,0.6);">CAPACIDAD</span>';
    const labelTopMobile = '↑ MÁS GRANDE';
    const labelBotMobile = '↓ MÁS CHICO';

    const labelTopDesktop = '#1 MÁS GRANDE (Mayor Aforo)';
    const labelBotDesktop = '#5 MÁS CHICO (Menor Aforo)';

    let cabeceraHTML = '';
    if (!revelar) {
        cabeceraHTML = `
        <div class="order-game-header">
            <h2 class="order-game-title">${imgIcono} ${titulo}</h2>
            <p class="order-game-subtitle">
                Arrastrá o tocá las tarjetas para ordenarlas · de <b style="color:#00e676;">Mayor a Menor</b> aforo
            </p>
        </div>`;
    } else {
        const ordValsRev = [...orderList].map(x => x.valor).sort((a, b) => b - a);
        const aciertos = orderList.filter((e, i) => i === e.correctIdx || e.valor === ordValsRev[i]).length;
        const mensajeAciertos = aciertos === 5 
            ? '¡Impecable! Orden perfecto de los 5 estadios' 
            : aciertos >= 3 
            ? `¡Muy bien! Acertaste ${aciertos} de 5 en su lugar exacto` 
            : `Acertaste ${aciertos} de 5 posiciones correctas`;

        cabeceraHTML = `
        <div class="order-game-header revealed">
            <div class="order-endgame-pill">
                <i class="ph-fill ph-check-circle"></i> Desafío Finalizado
            </div>
            <h2 class="order-game-title">${titulo}</h2>
            <p class="order-game-subtitle">${mensajeAciertos}</p>
        </div>`;
    }

    // Escala Desktop (horizontal)
    const scaleBarDesktopHTML = !revelar ? `
    <div class="order-scale-bar-desktop">
        <div class="scale-point-left">
            <i class="ph-bold ph-trophy"></i>
            <span>${labelTopDesktop}</span>
        </div>
        <div class="scale-point-center">
            <i class="ph-bold ph-arrows-left-right"></i>
            <span>Arrastrá o tocá las tarjetas para ordenar</span>
        </div>
        <div class="scale-point-right">
            <span>${labelBotDesktop}</span>
            <i class="ph-bold ph-arrow-down-right"></i>
        </div>
    </div>` : '';

    // Mobile vertical guides
    const subtituloGrillaMobile = !revelar 
        ? `<div class="order-mobile-guide top">${labelTopMobile}</div>` 
        : `<div class="order-mobile-guide top revealed">POSICIÓN FINAL REVELADA</div>`;

    const pieGrillaMobile = !revelar 
        ? `<div class="order-mobile-guide bottom">${labelBotMobile}</div>` 
        : '';

    const ordValsSlots = revelar ? [...orderList].map(x => x.valor).sort((a, b) => b - a) : null;
    let slotsHTML = '';
    orderList.forEach((est, i) => {
        const thumbUrl = obtenerMiniaturaEstadioOrden(est);
        const hdUrl = obtenerFotoHdEstadioOrden(est);
        const escudoClub = est.foto || 'https://estadiosvirtuales.github.io/estadiosvirt/escudos/Logo.webp';
        const estadioSafe = (est.estadio || '').replace(/["']/g, '');
        const clubSafe = (est.club || '').replace(/["']/g, '');
        const ok = revelar && (i === est.correctIdx || (ordValsSlots && est.valor === ordValsSlots[i]));
        const v = `${est.valor.toLocaleString('es-AR')} esp.`;

        let slotClass = 'order-slot';
        if (revelar) {
            slotClass += ok ? ' ok-reveal' : ' wrong-reveal';
        } else if (orderSelectedIdx === i) {
            slotClass += ' selected';
        }

        // Mobile rank circle (1, 2, 3...)
        let mobileRankCircle = `<div class="order-mobile-circle">${i + 1}</div>`;
        if (revelar) {
            mobileRankCircle = ok 
                ? `<div class="order-mobile-circle ok">✓</div>` 
                : `<div class="order-mobile-circle wrong">✕</div>`;
        } else if (orderSelectedIdx === i) {
            mobileRankCircle = `<div class="order-mobile-circle selected">↕</div>`;
        }

        // Desktop top bar: user explicitly requested:
        // "le sacaria el aerea hd y el posicion 1..2..3 ya que estan los #"
        // So just the #1, #2 badge, and if selected: "Seleccionado"
        const desktopRankTag = `<span class="order-desktop-rank-badge ${i === 0 ? 'gold' : ''}">#${i + 1}</span>`;
        const desktopSelectedTag = (orderSelectedIdx === i) 
            ? `<span class="order-desktop-selected-tag"><i class="ph-fill ph-check-circle"></i> Seleccionado</span>` 
            : '';

        // Desktop action bar (arrows) or reveal badge
        let desktopFooterContent = '';
        if (revelar) {
            desktopFooterContent = `
            <div class="order-desktop-reveal-box ${ok ? 'ok' : 'wrong'}">
                <span>${ok ? '✓ Correcto' : '✕ Incorrecto'}</span>
                <strong>${v}</strong>
            </div>`;
        } else {
            desktopFooterContent = `
            <div class="order-desktop-footer-row">
                <span class="order-swap-label">Posición</span>
                <div class="order-card-arrows">
                    <button type="button" class="order-arrow-btn" ${i === 0 ? 'disabled' : `onclick="moverCardOrden(event, ${i}, -1)"`} title="Mover a la izquierda"><i class="ph-bold ph-caret-left"></i></button>
                    <button type="button" class="order-arrow-btn" ${i === 4 ? 'disabled' : `onclick="moverCardOrden(event, ${i}, 1)"`} title="Mover a la derecha"><i class="ph-bold ph-caret-right"></i></button>
                </div>
            </div>`;
        }

        // Mobile reveal badge
        const mobileRevealBadge = revelar 
            ? `<span class="order-mobile-val-badge ${ok ? 'ok' : 'wrong'}">${v}</span>` 
            : '';

        const dragAttrs = !revelar ? `
            data-slot-idx="${i}"
            draggable="true"
            ondragstart="iniciarArrastreOrden(event, ${i})"
            ondragover="permitirArrastreSobreOrden(event, ${i})"
            ondragleave="salirArrastreSobreOrden(event, ${i})"
            ondrop="soltarCardOrden(event, ${i})"
            ondragend="finalizarArrastreOrden(event)"
            ontouchstart="iniciarTouchOrden(event, ${i})"
            ontouchmove="moverTouchOrden(event)"
            ontouchend="soltarTouchOrden(event)"
            ontouchcancel="cancelarTouchOrden(event)"
        ` : `data-slot-idx="${i}"`;

        slotsHTML += `
        <div onclick="${revelar ? '' : `seleccionarFilaOrden(${i})`}" class="${slotClass}" ${dragAttrs}>
            <!-- BARRA SUPERIOR DESKTOP -->
            <div class="order-desktop-top-bar">
                ${desktopRankTag}
                ${desktopSelectedTag}
            </div>

            <!-- CÍRCULO NÚMERO MOBILE -->
            ${mobileRankCircle}

            <!-- FOTO / MINIATURA CON ACCIÓN DE ZOOM AL TOCAR -->
            <div class="order-slot-thumb-wrap" onclick="abrirFotoEstadioZoom(event, '${hdUrl}', '${estadioSafe}', '${clubSafe}')" title="Tocá para ampliar la foto">
                <img src="${thumbUrl}" alt="${est.estadio}" class="order-slot-thumb-img" draggable="false" loading="lazy" onerror="this.onerror=null;this.src='${escudoClub}';">
                <span class="order-slot-zoom-hint" title="Ampliar imagen"><i class="ph-bold ph-magnifying-glass-plus"></i></span>
            </div>

            <!-- CUERPO DE INFORMACIÓN -->
            <div class="order-slot-info">
                <strong class="order-slot-title" title="${est.estadio}">${est.estadio}</strong>
                <div class="order-slot-sub">
                    <img src="${escudoClub}" class="order-slot-club-escudo" draggable="false" alt="${est.club}" onerror="this.style.display='none';">
                    <span>${est.club}</span>
                </div>
            </div>

            <!-- BADGE MOBILE REVELADO -->
            ${mobileRevealBadge}

            <!-- PIE DE TARJETA DESKTOP -->
            <div class="order-desktop-card-footer">
                ${desktopFooterContent}
            </div>
        </div>`;
    });

    let timerBarHTML = !revelar 
        ? `<div class="order-timer-wrap"><div id="order-timer-bar"></div></div>` 
        : '';

    // BOTONERAS:
    let botonera = '';
    if (!revelar) {
        botonera = `
        <!-- BOTÓN CONFIRMAR EN DESKTOP CON CONSEJO -->
        <div class="order-desktop-confirm-bar">
            <div class="order-tip-box">
                <i class="ph-bold ph-info"></i>
                <span><b>Consejo:</b> Arrastrá las tarjetas directamente a su lugar. Hacé clic en las fotos para ver tribunas.</span>
            </div>
            <button type="button" onclick="procesarResultadoOrden()" class="btn-confirm-order-desktop">
                <span>¡Confirmar orden!</span>
            </button>
        </div>

        <!-- BOTÓN CONFIRMAR EN MOBILE -->
        <div class="order-mobile-confirm-bar">
            <button type="button" onclick="procesarResultadoOrden()" class="btn-3d order-btn-confirm-mobile">
                <span>¡Confirmar orden!</span>
            </button>
        </div>`;
    } else {
        const u = typeof obtenerUsuarioLogueado === 'function' ? obtenerUsuarioLogueado() : null;
        const nombreGuardadoOrden = (typeof getPref === 'function' ? getPref('ev_custom_nick', '') : '') || (u && u.name ? u.name.split(' ')[0] : 'Jugador');
        const nivelActual = NIVELES[typeof calcularNivelIdx === 'function' ? calcularNivelIdx(userStats.xpTotal) : 0];

        const cartelGuardadoOrden = _orderUltimaPartidaLegitima ? `
        <div class="order-record-card">
            <span class="order-record-text">
                <i class="ph-fill ph-check-circle" style="color:#00ff77; font-size:1.1rem; flex-shrink:0;"></i> Récord anotado: <b id="lbl-apodo-guardado" style="color:#00ff77;">${sanitizarHTML(nombreGuardadoOrden)}</b>
            </span>
            <button type="button" onclick="cambiarApodoDesdePantallaFinal()" class="btn-3d secondary order-btn-change-nick">
                Cambiar
            </button>
        </div>` : `
        <div class="order-record-card" style="opacity:0.85;">
            <span class="order-record-text">
                <i class="ph-fill ph-info" style="color:#fbbf24; font-size:1.1rem; flex-shrink:0;"></i> Partida de práctica · No registrada en ranking
            </span>
        </div>`;

        botonera = `
        <div class="order-endgame-summary-card">
            <div class="order-endgame-score-row">
                <div class="order-endgame-score-col">
                    <div class="order-endgame-score-lbl">Puntaje obtenido</div>
                    <strong class="order-endgame-score-val">${orderPuntosGanados.toLocaleString('es-AR')} <span class="order-endgame-pts-unit">pts</span></strong>
                    ${_orderUltimaXpGanada > 0 ? `<div style="margin-top:4px;font-size:.76rem;font-weight:800;color:#34d399;letter-spacing:.3px;">+${_orderUltimaXpGanada.toLocaleString('es-AR')} XP</div>` : ''}
                </div>
                <div class="order-endgame-level-col">
                    <span class="order-endgame-level-tag" style="color:${nivelActual.color};">${nivelActual.emoji} ${nivelActual.nombre}</span>
                </div>
            </div>
            ${cartelGuardadoOrden}
            <div class="order-endgame-actions-row">
                <button type="button" onclick="abrirModalRankingOrden('capacidad')" class="btn-3d btn-endgame-rank order-endgame-btn-action">
                    <img src="medalla-oro.webp" alt="Ranking" class="order-endgame-btn-icon"> Ranking
                </button>
                <button type="button" onclick="iniciarJuegoOrden('capacidad')" class="btn-3d btn-endgame-replay order-endgame-btn-action">
                    Rejugar
                </button>
            </div>
            <button type="button" onclick="abrirModalOrden()" class="btn-3d btn-endgame-back order-endgame-btn-back">
                Volver al menú de desafíos
            </button>
        </div>`;
    }

    body.innerHTML = `
        ${cabeceraHTML}
        ${timerBarHTML}
        ${scaleBarDesktopHTML}
        <div class="order-scroll-container">
            ${subtituloGrillaMobile}
            <div class="order-slots-grid">
                ${slotsHTML}
            </div>
            ${pieGrillaMobile}
        </div>
        ${botonera}
    `;

    if (!revelar) {
        const bar = document.getElementById('order-timer-bar');
        if (bar) {
            const elapsedSec = orderStartTime ? Math.max(0, (performance.now() - orderStartTime) / 1000) : 0;
            const remSec = Math.max(0, 60 - elapsedSec);
            const pct = Math.max(0, Math.min(100, (remSec / 60) * 100));
            bar.style.transition = 'none';
            bar.style.width = pct.toFixed(2) + '%';
            bar.offsetHeight; // reflow para arrancar la transición desde el tiempo restante real
            if (remSec > 0) {
                bar.style.transition = `width ${remSec.toFixed(2)}s linear`;
                bar.style.width = '0%';
            }
        }
    }
}

function seleccionarFilaOrden(idx) {
    if (touchPreventClickOrden) {
        touchPreventClickOrden = false;
        return;
    }
    if (orderSelectedIdx === null) {
        orderSelectedIdx = idx;
        renderJuegoOrden(false);
    } else if (orderSelectedIdx === idx) {
        orderSelectedIdx = null;
        renderJuegoOrden(false);
    } else {
        intercambiarSlotsOrden(orderSelectedIdx, idx);
    }
}

function procesarResultadoOrden() {
    if (_orderResuelto) return;
    _orderResuelto = true;

    const idUsuario = typeof getUserId === 'function' ? getUserId() : 'guest';
    localStorage.setItem('ev_primera_partida_finalizada_' + idUsuario, 'true');
    localStorage.setItem('ev_primera_partida_finalizada_global', 'true');
    const tRaw = (performance.now() - orderStartTime) / 1000;
    const tSeguro = Math.max(2.0, tRaw);
    const bonus = Math.max(0, Math.round((60 - tSeguro) * 40));
    const ordVals = [...orderList].map(x => x.valor).sort((a, b) => b - a);
    let dev = 0;
    orderList.forEach((e, i) => {
        if (e.valor !== ordVals[i]) dev += Math.abs(i - e.correctIdx);
    });
    const base = Math.max(0, 10000 - (dev * 1200));
    const partidaLegitima = (_orderMovimientos >= 1 && tRaw >= 2.0);
    _orderUltimaPartidaLegitima = partidaLegitima;
    if (dev === 0 && partidaLegitima) userStats.ordenSinFallar = true;
    orderPuntosGanados = Math.round(base + (bonus * (base / 10000)));
    pendingScore = null;
    pendingScoreType = null;

    _orderUltimaXpGanada = 0;
    if (partidaLegitima) {
        const ahoraMs = Date.now();
        const cooldownOk = (ahoraMs - _orderUltimoXpTs) >= 6000;
        userStats['partidas_capacidad'] = (userStats['partidas_capacidad'] || 0) + 1;
        // 🛡️ Balance justo de XP en Ordenar (el puntaje del ranking sigue 100% intacto):
        // 15% del puntaje con tope de 1.800 XP por partida; 4 partidas/día al 100% y luego 20% anti-farm
        const hoyOrdenArg = (typeof obtenerFechaArgentina === 'function') ? obtenerFechaArgentina() : new Date().toISOString().slice(0, 10);
        const keyOrdenDia = 'ev_orden_xp_dia_' + idUsuario + '_' + hoyOrdenArg;
        const jugadasHoyOrden = parseInt(localStorage.getItem(keyOrdenDia) || '0', 10) || 0;
        localStorage.setItem(keyOrdenDia, String(jugadasHoyOrden + 1));
        const xpBaseOrden = Math.min(1800, Math.round(orderPuntosGanados * 0.15));
        const xpOrdenFinal = jugadasHoyOrden < 4 ? xpBaseOrden : Math.round(xpBaseOrden * 0.20);
        if (cooldownOk && xpOrdenFinal > 0) {
            _orderUltimoXpTs = ahoraMs;
            _orderUltimaXpGanada = xpOrdenFinal;
            if (typeof agregarXP === 'function') agregarXP(xpOrdenFinal);
            else if (typeof guardarStats === 'function') guardarStats();
        } else if (typeof guardarStats === 'function') {
            guardarStats();
        }

        const u = typeof obtenerUsuarioLogueado === 'function' ? obtenerUsuarioLogueado() : null;
        let nombreParaGuardar = (typeof asegurarNickJugadorRegistrable === 'function')
            ? asegurarNickJugadorRegistrable()
            : (typeof getPref === 'function' ? getPref('ev_custom_nick', '') : '').trim();
        if (!nombreParaGuardar && u && u.name) {
            nombreParaGuardar = u.name.split(' ')[0];
        }
        if (!nombreParaGuardar || ['jugador', 'invitado', 'anónimo', 'anonimo'].includes(nombreParaGuardar.toLowerCase())) {
            const prefijos = ['Hincha', 'DT', 'Pibe', 'Capitan', 'Goleador'];
            const pref = prefijos[Math.floor(Math.random() * prefijos.length)];
            nombreParaGuardar = `${pref}_${Math.floor(100 + Math.random() * 900)}`;
            if (typeof setPref === 'function') setPref('ev_custom_nick', nombreParaGuardar);
            if (typeof renderizarBotonLogin === 'function') renderizarBotonLogin();
        }
        const emailParaGuardar = (u && u.email) ? u.email : '';
        if (typeof enviarPuntaje === 'function') {
            window._evGuardadoPuntajePromesa = Promise.resolve(enviarPuntaje(nombreParaGuardar, orderPuntosGanados, emailParaGuardar, 'capacidad'));
        }
        if (typeof registrarProgresoMision === 'function') {
            registrarProgresoMision('capacidad_desafio', 1);
        }
    } else if (typeof showToast === 'function') {
        showToast('Mové al menos una tarjeta y jugá la ronda para sumar XP y récord.', 'ph-info', 'warning');
    }

    renderJuegoOrden(true);
    const targetOrden = document.getElementById('order-modal-body') || document.getElementById('order-modal');
    if (typeof lanzarConfetti === 'function' && partidaLegitima) {
        if (_orderConfettiTimer) clearTimeout(_orderConfettiTimer);
        _orderConfettiTimer = setTimeout(() => { _orderConfettiTimer = null; lanzarConfetti(targetOrden); }, 250);
    }
}

function guardarScoreOrden(btn) {
    pendingScore = orderPuntosGanados;
    pendingScoreType = 'capacidad';
    if (typeof guardarScorePendiente === 'function') guardarScorePendiente();
    if (btn) {
        btn.innerHTML = `<i class="ph-bold ph-check"></i> ¡Guardado!`;
        btn.disabled = true;
        btn.style.opacity = '0.7';
    }
}

// ========================================================
// DUELO DE CAPACIDAD («¿CUÁL ES MÁS GRANDE?») — 2 ESTADIOS OCULTOS CARA A CARA
// ========================================================
let _dcPool = [];
let _dcUsados = new Set();
let _dcIzq = null;
let _dcDer = null;
let _dcRacha = 0;
let _dcBloqueado = false;
let _dcTimerSig = null;

function _dcConstruirPool() {
    const src = (typeof catalogoGlobal !== 'undefined' && catalogoGlobal.length)
        ? catalogoGlobal
        : ((typeof estadiosCargados !== 'undefined' && estadiosCargados.length) ? estadiosCargados : []);
    const vistos = new Set();
    const out = [];
    src.forEach(f => {
        const estadio = (bscarPropiedad(f, 'Estadio') || '').trim();
        const club = (bscarPropiedad(f, 'Club') || '').trim();
        const pais = (bscarPropiedad(f, 'País') || '').trim();
        const cap = parseInt(String(bscarPropiedad(f, 'Capacidad') || '').replace(/[^0-9]/g, ''), 10) || 0;
        if (!estadio || cap < 5000) return;
        const k = estadio.toLowerCase();
        if (vistos.has(k)) return;
        vistos.add(k);
        const linkVideo = (bscarPropiedad(f, 'Link del Video') || '').trim();
        const m = linkVideo.match(/(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|v\/)|youtu\.be\/)([\w\-]{11})/i);
        const ytId = (m && m[1]) ? m[1] : '';
        const thumb = ytId ? `https://img.youtube.com/vi/${ytId}/maxresdefault.jpg` : '';
        const thumbHq = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : '';
        const thumbMq = ytId ? `https://img.youtube.com/vi/${ytId}/mqdefault.jpg` : '';
        const fotoDb = (bscarPropiedad(f, 'Foto') || '').trim();
        const gid = String(bscarPropiedad(f, 'GID') || '').trim();
        const escudo = (typeof resolverUrlFotoClub === 'function') ? resolverUrlFotoClub(club, pais, fotoDb, gid) : '';
        out.push({ estadio, club, pais, cap, ytId, thumb, thumbHq, thumbMq, escudo });
    });
    return out;
}
window._dcConstruirPool = _dcConstruirPool;

window._dcThumbCheck = function(img) {
    if (!img) return;
    if (img.naturalWidth > 0 && img.naturalWidth <= 120) {
        window._dcThumbFallback(img);
    }
};
window._dcThumbFallback = function(img) {
    if (!img) return;
    const step = Number(img.dataset.fbStep || 0);
    if (step === 0 && img.dataset.hq) {
        img.dataset.fbStep = '1';
        img.classList.add('dc-bg-crop43');
        img.src = img.dataset.hq;
    } else if (step <= 1 && img.dataset.mq) {
        img.dataset.fbStep = '2';
        img.classList.remove('dc-bg-crop43');
        img.src = img.dataset.mq;
    } else {
        img.remove();
    }
};

function _dcSacarParNuevo() {
    let disp = _dcPool.filter(s => !_dcUsados.has(s.estadio));
    if (disp.length < 2) {
        _dcUsados.clear();
        disp = [..._dcPool];
    }
    const primero = disp[Math.floor(Math.random() * disp.length)];
    _dcUsados.add(primero.estadio);
    const rivales = disp.filter(s => s.estadio !== primero.estadio && s.cap !== primero.cap);
    const pool2 = rivales.length ? rivales : _dcPool.filter(s => s.estadio !== primero.estadio);
    const segundo = pool2[Math.floor(Math.random() * pool2.length)];
    if (segundo) _dcUsados.add(segundo.estadio);
    return [primero, segundo];
}

window.iniciarDueloCapacidad = async function() {
    if (_dcTimerSig) { clearTimeout(_dcTimerSig); _dcTimerSig = null; }
    if (typeof reproducirSonido === 'function') reproducirSonido('click');
    const modal = document.getElementById('order-modal');
    const body = document.getElementById('order-modal-body');
    if (!modal || !body) return;
    modal.style.display = 'flex';
    const content = modal.querySelector('.modal-content');
    if (content) content.classList.add('order-game-active');

    _dcPool = _dcConstruirPool();
    if (_dcPool.length < 4 && typeof indexarCatalogoMasivo === 'function') {
        body.innerHTML = `<div style="text-align:center;padding:60px 20px;color:var(--text-muted);"><i class="ph-duotone ph-circle-notch" style="font-size:2.4rem;color:var(--accent-color);animation:spinSlow 1s linear infinite;"></i><br><br>Cargando estadios del mundo...</div>`;
        try { await indexarCatalogoMasivo(); } catch (_) {}
        _dcPool = _dcConstruirPool();
    }
    if (_dcPool.length < 2) {
        if (typeof showToast === 'function') showToast('Esperá un segundo a que cargue el catálogo de estadios.', 'ph-info', 'warning');
        abrirModalOrden();
        return;
    }

    _dcUsados.clear();
    _dcRacha = 0;
    _dcBloqueado = false;
    [_dcIzq, _dcDer] = _dcSacarParNuevo();
    _renderDueloCapacidad('play', null, null);
};

function _renderDueloCapacidad(estado = 'play', elegido = null, acierto = null) {
    const body = document.getElementById('order-modal-body');
    if (!body || !_dcIzq || !_dcDer) return;
    const record = Math.max(_dcRacha, (typeof userStats !== 'undefined' && userStats.mejorRachaCapacidad) ? Number(userStats.mejorRachaCapacidad) : 0);
    const maxCap = Math.max(_dcIzq.cap, _dcDer.cap, 1);
    const pctIzq = Math.min(100, Math.round((_dcIzq.cap / maxCap) * 100));
    const pctDer = Math.min(100, Math.round((_dcDer.cap / maxCap) * 100));
    const ganador = _dcIzq.cap >= _dcDer.cap ? 'left' : 'right';

    const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const renderLado = (st, lado, pct) => {
        const esGanador = (estado !== 'play' && ganador === lado);
        const esElegido = (estado !== 'play' && elegido === lado);
        let clsEstado = '';
        if (estado !== 'play') {
            if (esGanador) clsEstado = 'ok';
            else if (esElegido && !acierto) clsEstado = 'fail';
            else clsEstado = 'dim';
        }
        const bg = st.thumb
            ? `<img src="${st.thumb}" data-hq="${st.thumbHq || ''}" data-mq="${st.thumbMq || ''}" class="dc-card-bg" alt="" referrerpolicy="no-referrer" onload="_dcThumbCheck(this)" onerror="_dcThumbFallback(this)">`
            : '';
        const logo = st.escudo ? `<img src="${st.escudo}" class="dc-club-logo" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : '';
        const capArea = estado === 'play'
            ? `<div class="dc-pick-cta">Elegir como más grande</div>`
            : `<div class="dc-cap-box">
                   <div class="dc-cap-val ${esGanador ? 'ok' : (esElegido ? 'fail' : '')}">${st.cap.toLocaleString('es-AR')}</div>
                   <div class="dc-cap-sub">${esGanador ? 'Mayor Capacidad' : 'Espectadores'}</div>
                   <div class="dc-bar"><div class="dc-bar-fill ${esGanador ? 'ok' : (esElegido ? 'fail' : '')}" style="width:${pct}%;"></div></div>
               </div>`;

        return `
        <button type="button" class="dc-card interactive ${clsEstado}" ${estado === 'play' ? `onclick="responderDueloCapacidad('${lado}')"` : 'disabled'}>
            ${bg}
            <div class="dc-card-scrim"></div>
            <div class="dc-card-inner">
                <div class="dc-card-top">
                    ${logo}
                    <div class="dc-meta"><span>${esc(st.pais)} · ${esc(st.club)}</span><h3>${esc(st.estadio)}</h3></div>
                </div>
                ${capArea}
            </div>
        </button>`;
    };

    let footerEstado = '';
    if (estado === 'play') {
        footerEstado = `<div class="dc-prompt-bar"><img src="duelo-capacidad.webp" alt="" class="ev-icon-3d-xs"> <span>Tocá el estadio que creés que tiene <b>Mayor Capacidad</b></span></div>`;
    } else if (acierto) {
        footerEstado = `<div class="dc-res-pill ok"><i class="ph-bold ph-check-circle"></i> ¡Correcto! Racha en curso: <b>${_dcRacha}</b> · Cargando próximo duelo...</div>`;
    } else {
        const diff = Math.abs(_dcDer.cap - _dcIzq.cap).toLocaleString('es-AR');
        footerEstado = `
        <div class="dc-gameover-wrap">
            <div class="dc-res-pill fail"><i class="ph-bold ph-x-circle"></i> Diferencia de ${diff} espectadores · Racha final: <b>${_dcRacha}</b></div>
            <div class="dc-gameover-row">
                <button type="button" class="btn-3d btn-order-ranking-gold" onclick="iniciarDueloCapacidad()" style="flex:1;">Jugar de nuevo</button>
                <button type="button" class="btn-3d secondary" onclick="abrirModalRankingOrden('duelo')"><img src="duelo-capacidad.webp" alt="" class="ev-icon-3d-xs"> Ver Ranking</button>
            </div>
        </div>`;
    }

    body.innerHTML = `
    <div class="dc-shell">
        <div class="dc-topbar">
            <button type="button" class="dc-back-btn" onclick="if(_dcTimerSig){clearTimeout(_dcTimerSig);_dcTimerSig=null;} abrirModalOrden();"><i class="ph-bold ph-arrow-left"></i> Modos</button>
            <div class="dc-hud-pills">
                <span class="dc-hud-pill fire"><img src="fuego.webp" alt="" class="ev-icon-3d-xs"> Racha: <b>${_dcRacha}</b></span>
                <span class="dc-hud-pill gold"><img src="coronaoro.webp" alt="" class="ev-icon-3d-xs"> Récord: <b>${record}</b></span>
            </div>
        </div>

        <div class="dc-arena">
            ${renderLado(_dcIzq, 'left', pctIzq)}
            <div class="dc-vs-badge ${estado !== 'play' ? (acierto ? 'ok' : 'fail') : ''}">${estado === 'play' ? 'VS' : (acierto ? '<i class="ph-bold ph-check"></i>' : '<i class="ph-bold ph-x"></i>')}</div>
            ${renderLado(_dcDer, 'right', pctDer)}
        </div>

        ${footerEstado}
    </div>`;
}

window.responderDueloCapacidad = function(lado) {
    if (_dcBloqueado || !_dcIzq || !_dcDer) return;
    _dcBloqueado = true;
    const ganador = _dcIzq.cap >= _dcDer.cap ? 'left' : 'right';
    const ok = (lado === ganador) || (_dcIzq.cap === _dcDer.cap);

    if (ok) {
        _dcRacha += 1;
        if (typeof reproducirSonido === 'function') reproducirSonido('acierto');
        if (typeof userStats !== 'undefined') {
            const prevRec = Number(userStats.mejorRachaCapacidad || 0);
            if (_dcRacha > prevRec) {
                userStats.mejorRachaCapacidad = _dcRacha;
            }
            if (_dcRacha >= 3 && typeof registrarProgresoMision === 'function') {
                registrarProgresoMision('capacidad_desafio', 1);
            }
        }
        _renderDueloCapacidad('reveal', lado, true);
        _dcTimerSig = setTimeout(() => {
            _dcTimerSig = null;
            [_dcIzq, _dcDer] = _dcSacarParNuevo();
            _dcBloqueado = false;
            _renderDueloCapacidad('play', null, null);
        }, 1250);
    } else {
        if (typeof reproducirSonido === 'function') reproducirSonido('error');
        const xpBaseDuelo = Math.min(2000, _dcRacha * 120);
        let xpGanada = 0;
        if (xpBaseDuelo > 0) {
            // 🛡️ Anti-farm diario en ¿Cuál es más grande?: 6 rachas con 100% XP, luego 20% XP (el récord al ranking siempre cuenta normal)
            const idUsuarioDc = typeof getUserId === 'function' ? getUserId() : 'guest';
            const hoyDcArg = (typeof obtenerFechaArgentina === 'function') ? obtenerFechaArgentina() : new Date().toISOString().slice(0, 10);
            const keyDcDia = 'ev_duelo_cap_xp_dia_' + idUsuarioDc + '_' + hoyDcArg;
            const jugadasHoyDc = parseInt(localStorage.getItem(keyDcDia) || '0', 10) || 0;
            localStorage.setItem(keyDcDia, String(jugadasHoyDc + 1));
            xpGanada = jugadasHoyDc < 6 ? xpBaseDuelo : Math.round(xpBaseDuelo * 0.20);
        }
        if (typeof userStats !== 'undefined') {
            userStats['partidas_duelo_capacidad'] = (userStats['partidas_duelo_capacidad'] || 0) + 1;
            userStats.mejorRachaCapacidad = Math.max(Number(userStats.mejorRachaCapacidad || 0), _dcRacha);
            if (xpGanada > 0 && typeof agregarXP === 'function') agregarXP(xpGanada);
            else if (typeof guardarStats === 'function') guardarStats();
        }
        if (xpGanada > 0 && typeof showToast === 'function') {
            showToast(`¡Racha de ${_dcRacha} en ¿Cuál es más grande?! (+${xpGanada} XP)`, 'ph-fire', 'success');
        }
        _renderDueloCapacidad('gameover', lado, false);
    }
};

window.abrirModalRankingDueloCapacidad = function() {
    abrirModalRankingOrden('duelo');
};
