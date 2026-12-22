// ========================================================
// ESTADIOS VIRTUALES — ATLAS MUNDIAL, PASAPORTE, MISIONES DIARIAS Y RADAR FUTBOLERO
// ========================================================

(function() {
    'use strict';

    // --------------------------------------------------------
    // 0. HELPERS COMPARTIDOS
    // --------------------------------------------------------
    function _hoyArg() {
        if (typeof obtenerFechaArgentina === 'function') return obtenerFechaArgentina();
        const d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    function _escHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function _ytThumb(linkVideo) {
        if (!linkVideo) return '';
        const m = String(linkVideo).match(/(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|v\/)|youtu\.be\/)([\w\-]{11})/i);
        return (m && m[1]) ? `https://img.youtube.com/vi/${m[1]}/mqdefault.jpg` : '';
    }

    function _normKey(str) {
        return String(str || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]/g, '');
    }

    function _obtenerListaLocal(key) {
        try {
            const arr = JSON.parse(localStorage.getItem(key) || '[]');
            return Array.isArray(arr) ? arr.filter(Boolean) : [];
        } catch (_) {
            return [];
        }
    }

    function _obtenerVisitadosUnificados() {
        const local = _obtenerListaLocal('ev_estadios_visitados');
        const stats = (typeof userStats !== 'undefined' && Array.isArray(userStats.estadiosVisitados))
            ? userStats.estadiosVisitados
            : [];
        const merged = Array.from(new Set([...local, ...stats].filter(Boolean)));
        if (typeof userStats !== 'undefined' && merged.length !== stats.length) {
            userStats.estadiosVisitados = merged;
        }
        return merged;
    }

    function _obtenerDeseadosUnificados() {
        const local = _obtenerListaLocal('ev_estadios_deseados');
        const stats = (typeof userStats !== 'undefined' && Array.isArray(userStats.estadiosDeseados))
            ? userStats.estadiosDeseados
            : [];
        const merged = Array.from(new Set([...local, ...stats].filter(Boolean)));
        if (typeof userStats !== 'undefined' && merged.length !== stats.length) {
            userStats.estadiosDeseados = merged;
        }
        return merged;
    }

    window.sincronizarChecklistEstadiosStats = function(visitados, deseados) {
        if (typeof userStats === 'undefined') return;
        if (Array.isArray(visitados)) {
            userStats.estadiosVisitados = Array.from(new Set(visitados.filter(Boolean)));
            localStorage.setItem('ev_estadios_visitados', JSON.stringify(userStats.estadiosVisitados));
        }
        if (Array.isArray(deseados)) {
            userStats.estadiosDeseados = Array.from(new Set(deseados.filter(Boolean)));
            localStorage.setItem('ev_estadios_deseados', JSON.stringify(userStats.estadiosDeseados));
        }
        if (typeof guardarStats === 'function') guardarStats();
    };

    // --------------------------------------------------------
    // 1. MISIONES DIARIAS (3/3 + COFRE BONUS)
    // --------------------------------------------------------
    const MISIONES_DEF = [
        {
            id: 'reto_diario_hoy',
            titulo: 'Completá el Reto Diario de hoy',
            sub: 'Las 5 canchas del desafío diario',
            img3d: 'fuego.webp',
            meta: 1,
            xp: 150,
            ph: 0,
            ctaTxt: 'Jugar Reto'
        },
        {
            id: 'guessr_precision',
            titulo: 'Acertá un estadio a menos de 100 km',
            sub: 'En cualquier modo de StadiumGuessr',
            img3d: 'precision.webp',
            meta: 1,
            xp: 150,
            ph: 0,
            ctaTxt: 'Ir a Guessr'
        },
        {
            id: 'capacidad_desafio',
            titulo: 'Lográ racha de 3 en ¿Cuál es más grande? o completá Top 5',
            sub: 'En Desafíos de Capacidad',
            img3d: 'capacidad.webp',
            meta: 1,
            xp: 150,
            ph: 1,
            ctaTxt: 'Jugar Capacidad'
        }
    ];

    function obtenerEstadoMisionesDiarias() {
        const hoy = _hoyArg();
        if (typeof userStats === 'undefined') {
            return { fecha: hoy, progreso: {}, reclamadas: [], cofreReclamado: false };
        }
        let m = userStats.misionesDiarias;
        if (!m || typeof m !== 'object' || m.fecha !== hoy) {
            m = { fecha: hoy, progreso: {}, reclamadas: [], cofreReclamado: false };
            userStats.misionesDiarias = m;
        }
        if (!m.progreso || typeof m.progreso !== 'object') m.progreso = {};
        if (!Array.isArray(m.reclamadas)) m.reclamadas = [];
        const uidHoy = (typeof getUserId === 'function') ? getUserId() : 'guest';
        if (localStorage.getItem('ev_reto_diario_fecha_' + uidHoy) === hoy && Number(m.progreso['reto_diario_hoy'] || 0) < 1) {
            m.progreso['reto_diario_hoy'] = 1;
        }
        return m;
    }
    window.obtenerEstadoMisionesDiarias = obtenerEstadoMisionesDiarias;

    function contarMisionesReclamables() {
        const st = obtenerEstadoMisionesDiarias();
        let ready = 0;
        let completadas = 0;
        MISIONES_DEF.forEach(def => {
            const prog = Number(st.progreso[def.id] || 0);
            const hecha = prog >= def.meta;
            const cobrada = st.reclamadas.includes(def.id);
            if (hecha) completadas++;
            if (hecha && !cobrada) ready++;
        });
        const todasCobradas = MISIONES_DEF.every(d => st.reclamadas.includes(d.id));
        if (todasCobradas && !st.cofreReclamado) ready++;
        return { ready, completadas, total: MISIONES_DEF.length, cofreReclamado: Boolean(st.cofreReclamado), todasCobradas };
    }

    function actualizarBadgeMisionesHome() {
        const info = contarMisionesReclamables();
        const fab = document.getElementById('misiones-side-fab');
        const countEl = document.getElementById('home-misiones-count');
        const dotEl = document.getElementById('home-misiones-dot');
        if (countEl) {
            countEl.textContent = info.cofreReclamado
                ? '3/3'
                : (info.ready > 0 ? `+${info.ready}` : `${info.completadas}/${info.total}`);
        }
        if (dotEl) {
            dotEl.style.display = info.ready > 0 ? 'inline-block' : 'none';
        }
        if (fab) {
            fab.classList.toggle('has-ready', info.ready > 0);
            fab.classList.toggle('all-done', info.cofreReclamado);
        }
    }
    window.actualizarBadgeMisionesHome = actualizarBadgeMisionesHome;

    function registrarProgresoMision(id, incremento = 1) {
        if (!id || typeof userStats === 'undefined') return;
        const def = MISIONES_DEF.find(x => x.id === id);
        if (!def) return;
        const st = obtenerEstadoMisionesDiarias();
        const prev = Number(st.progreso[id] || 0);
        if (prev >= def.meta) return;
        st.progreso[id] = Math.min(def.meta, prev + incremento);
        if (st.progreso[id] >= def.meta && !st.reclamadas.includes(id)) {
            if (typeof showToast === 'function') {
                showToast(`¡Misión completada! Entrá a Misiones de Hoy para reclamar +${def.xp} XP`, 'ph-target', 'success');
            }
        }
        actualizarBadgeMisionesHome();
        if (typeof guardarStats === 'function') guardarStats();
    }
    window.registrarProgresoMision = registrarProgresoMision;

    window.reclamarMisionDiaria = function(id) {
        const def = MISIONES_DEF.find(x => x.id === id);
        if (!def || typeof userStats === 'undefined') return;
        const st = obtenerEstadoMisionesDiarias();
        if (Number(st.progreso[id] || 0) < def.meta || st.reclamadas.includes(id)) return;
        st.reclamadas.push(id);
        if (def.ph > 0) userStats.puntosHabilidad = (userStats.puntosHabilidad || 0) + def.ph;
        if (typeof reproducirSonido === 'function') reproducirSonido('acierto');
        if (typeof agregarXP === 'function') agregarXP(def.xp);
        else if (typeof guardarStats === 'function') guardarStats();
        if (typeof showToast === 'function') {
            showToast(`¡Recompensa reclamada! +${def.xp} XP${def.ph ? ` y +${def.ph} PH` : ''}`, 'ph-gift', 'success');
        }
        actualizarBadgeMisionesHome();
        renderizarModalMisiones();
        if (document.getElementById('profile-modal')?.style.display === 'flex' && typeof abrirModalPerfil === 'function') {
            abrirModalPerfil();
        }
    };

    window.reclamarCofreMisionesDiarias = function() {
        if (typeof userStats === 'undefined') return;
        const st = obtenerEstadoMisionesDiarias();
        const todasCobradas = MISIONES_DEF.every(d => st.reclamadas.includes(d.id));
        if (!todasCobradas || st.cofreReclamado) return;
        st.cofreReclamado = true;
        userStats.puntosHabilidad = (userStats.puntosHabilidad || 0) + 2;
        if (typeof reproducirSonido === 'function') reproducirSonido('victoria');
        if (typeof agregarXP === 'function') agregarXP(400);
        else if (typeof guardarStats === 'function') guardarStats();
        if (typeof showToast === 'function') {
            showToast('¡Cofre Diario 3/3 abierto! +400 XP y +2 Puntos de Habilidad', 'ph-confetti', 'success');
        }
        const mBox = document.getElementById('misiones-modal-body') || document.getElementById('profile-modal-body');
        if (typeof lanzarConfetti === 'function' && mBox) lanzarConfetti(mBox);
        actualizarBadgeMisionesHome();
        renderizarModalMisiones();
        if (document.getElementById('profile-modal')?.style.display === 'flex' && typeof abrirModalPerfil === 'function') {
            abrirModalPerfil();
        }
    };

    function _renderListaMisionesHtml(compacto = false) {
        const st = obtenerEstadoMisionesDiarias();
        const todasCobradas = MISIONES_DEF.every(d => st.reclamadas.includes(d.id));
        const itemsHtml = MISIONES_DEF.map(def => {
            const prog = Number(st.progreso[def.id] || 0);
            const hecha = prog >= def.meta;
            const cobrada = st.reclamadas.includes(def.id);
            let accionHtml = '';
            if (cobrada) {
                accionHtml = `<span class="ev-mis-pill done" title="Completada" aria-label="Completada" style="width:30px;height:30px;padding:0;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;font-size:0.95rem;"><i class="ph-bold ph-check"></i></span>`;
            } else if (hecha) {
                accionHtml = `<button type="button" class="ev-mis-btn claim" onclick="reclamarMisionDiaria('${def.id}')">Reclamar</button>`;
            } else {
                accionHtml = `<button type="button" class="ev-mis-btn go" onclick="irAMisionDiaria('${def.id}')">${def.ctaTxt}</button>`;
            }
            return `
            <div class="ev-mis-item ${cobrada ? 'is-claimed' : (hecha ? 'is-ready' : '')}">
                <div class="ev-mis-ic"><img src="${def.img3d}" alt="" class="ev-icon-3d-sm"></div>
                <div class="ev-mis-info">
                    <strong>${def.titulo}</strong>
                    <span>${compacto ? '' : `${def.sub} · `}<b class="ev-mis-rew">+${def.xp} XP${def.ph ? ` · +${def.ph} PH` : ''}</b></span>
                </div>
                ${accionHtml}
            </div>`;
        }).join('');

        let bonusBtn = `<span class="ev-mis-pill lock"><i class="ph-bold ph-lock"></i> 3/3</span>`;
        if (st.cofreReclamado) {
            bonusBtn = `<span class="ev-mis-pill done"><i class="ph-bold ph-check-circle"></i> Abierto</span>`;
        } else if (todasCobradas) {
            bonusBtn = `<button type="button" class="ev-mis-btn bonus" onclick="reclamarCofreMisionesDiarias()">Abrir Cofre</button>`;
        }

        return `
        <div class="ev-mis-list">${itemsHtml}</div>
        <div class="ev-mis-bonus-box ${todasCobradas && !st.cofreReclamado ? 'ready' : ''}">
            <div class="ev-mis-bonus-left">
                <img src="sobre-icono.webp" alt="" class="ev-icon-3d-sm">
                <div class="ev-mis-bonus-txt">
                    <strong>Cofre Bonus (3/3 Misiones)</strong>
                    <span>${st.cofreReclamado ? 'Ya sumaste +400 XP y +2 PH hoy' : 'Completá y reclamá las 3 para ganar +400 XP y +2 PH'}</span>
                </div>
            </div>
            ${bonusBtn}
        </div>`;
    }

    function renderizarModalMisiones() {
        const body = document.getElementById('misiones-modal-body');
        if (!body) return;
        const info = contarMisionesReclamables();
        body.innerHTML = `
        <div class="ev-feat-modal-head">
            <div class="ev-feat-head-title-row">
                <img src="precision.webp" alt="Misiones" class="ev-icon-3d-md">
                <div>
                    <span class="ev-feat-eyebrow">OBJETIVOS DE HOY · SE RENUEVAN CADA DÍA</span>
                    <h2>Misiones Diarias</h2>
                </div>
            </div>
            <span class="ev-feat-badge">${info.completadas} / ${info.total}</span>
        </div>
        ${_renderListaMisionesHtml(false)}`;
    }

    window.abrirModalMisiones = function() {
        const m = document.getElementById('misiones-modal');
        if (!m) return;
        if (typeof reproducirSonido === 'function') reproducirSonido('click');
        renderizarModalMisiones();
        m.style.display = 'flex';
    };

    window.cerrarModalMisiones = function() {
        const m = document.getElementById('misiones-modal');
        if (m) m.style.display = 'none';
    };

    window.irAMisionDiaria = function(id) {
        if (typeof cerrarModalMisiones === 'function') cerrarModalMisiones();
        const profModal = document.getElementById('profile-modal');
        if (profModal && profModal.style.display === 'flex' && typeof cerrarModalPerfil === 'function') {
            cerrarModalPerfil();
        }
        if (id === 'reto_diario_hoy' && typeof iniciarRetoDiario === 'function') {
            iniciarRetoDiario();
        } else if (id === 'guessr_precision' && typeof abrirModalGuessr === 'function') {
            abrirModalGuessr();
        } else if (id === 'capacidad_desafio' && typeof abrirModalOrden === 'function') {
            abrirModalOrden();
        }
    };

    // --------------------------------------------------------
    // 2. RADAR FUTBOLERO + TIRO MÁS FINO (EN PERFIL)
    // --------------------------------------------------------
    function _detectarRegionEstadio(paisRaw, lat, lng) {
        const p = _normKey(paisRaw || '');
        const sud = ['argentina','brasil','brazil','uruguay','chile','colombia','peru','ecuador','paraguay','bolivia','venezuela'];
        const con = ['mexico','estadosunidos','usa','canada','costarica','honduras','panama','jamaica','guatemala','elsalvador'];
        const eur = ['espana','spain','inglaterra','england','reinounido','italia','italy','alemania','germany','francia','france','portugal','paisesbajos','holanda','belgica','escocia','gales','irlanda','suiza','austria','turquia','grecia','croacia','serbia','polonia','ucrania','rusia','suecia','noruega','dinamarca','checa','rumania','hungria'];
        const afr = ['marruecos','egipto','sudafrica','nigeria','senegal','argelia','tunez','camerun','ghana','costademarfil','mali'];
        const asi = ['japon','japan','coreadelsur','arabiasaudita','qatar','iran','china','australia','nuevazelanda','emiratos','india','corea'];

        if (sud.some(k => p.includes(k))) return 'sud';
        if (con.some(k => p.includes(k))) return 'con';
        if (eur.some(k => p.includes(k))) return 'eur';
        if (afr.some(k => p.includes(k))) return 'afr';
        if (asi.some(k => p.includes(k))) return 'asi';

        const la = parseFloat(lat), ln = parseFloat(lng);
        if (!isNaN(la) && !isNaN(ln)) {
            if (ln < -30) return la < 12 ? 'sud' : 'con';
            if (ln >= -25 && ln <= 55 && la >= 35) return 'eur';
            if (ln >= -25 && ln <= 55 && la < 35) return 'afr';
            return 'asi';
        }
        return 'sud';
    }

    window.registrarTiroGuessrRadarYMision = function(estadioObj, distKm, pts) {
        if (typeof userStats === 'undefined') return;
        const d = Number(distKm);
        const p = Number(pts) || 0;
        if (isNaN(d) || d < 0) return;

        if (d <= 100) {
            registrarProgresoMision('guessr_precision', 1);
        }

        const nombreEst = (typeof bscarPropiedad === 'function' && estadioObj) ? (bscarPropiedad(estadioObj, 'Estadio') || 'Estadio') : 'Estadio';
        const clubEst = (typeof bscarPropiedad === 'function' && estadioObj) ? (bscarPropiedad(estadioObj, 'Club') || '') : '';
        const paisEst = (typeof bscarPropiedad === 'function' && estadioObj) ? (bscarPropiedad(estadioObj, 'País') || '') : '';
        const latEst = (typeof bscarPropiedad === 'function' && estadioObj) ? bscarPropiedad(estadioObj, 'Latitud') : '';
        const lngEst = (typeof bscarPropiedad === 'function' && estadioObj) ? bscarPropiedad(estadioObj, 'Longitud') : '';

        if (!userStats.tiroMasFino || typeof userStats.tiroMasFino.km !== 'number' || d < userStats.tiroMasFino.km) {
            userStats.tiroMasFino = {
                km: Number(d.toFixed(3)),
                estadio: nombreEst,
                club: clubEst,
                pts: p
            };
        }

        const reg = _detectarRegionEstadio(paisEst, latEst, lngEst);
        if (!userStats.precisionRegiones || typeof userStats.precisionRegiones !== 'object') {
            userStats.precisionRegiones = {};
        }
        const cur = userStats.precisionRegiones[reg] || { pts: 0, n: 0 };
        userStats.precisionRegiones[reg] = {
            pts: Number(cur.pts || 0) + Math.min(5000, Math.max(0, p)),
            n: Number(cur.n || 0) + 1
        };
    };

    window.generarHtmlExtrasPerfilV2 = function() {
        const visitados = _obtenerVisitadosUnificados();
        const deseados = _obtenerDeseadosUnificados();
        const totalCat = (typeof catalogoGlobal !== 'undefined' && catalogoGlobal.length) ? catalogoGlobal.length : 0;
        const pctCat = totalCat > 0 ? Math.min(100, Math.round((visitados.length / totalCat) * 100)) : 0;

        const regs = [
            { k: 'sud', lbl: 'SUD', nombre: 'Sudamérica', ang: -90 },
            { k: 'eur', lbl: 'EUR', nombre: 'Europa', ang: -18 },
            { k: 'con', lbl: 'CON', nombre: 'Norteamérica', ang: 54 },
            { k: 'asi', lbl: 'ASI', nombre: 'Asia / Oc.', ang: 126 },
            { k: 'afr', lbl: 'AFR', nombre: 'África', ang: 198 }
        ];
        const pr = (typeof userStats !== 'undefined' && userStats.precisionRegiones) ? userStats.precisionRegiones : {};
        let totalRondasRadar = 0;
        const vals = regs.map(r => {
            const d = pr[r.k];
            const n = d ? Number(d.n || 0) : 0;
            totalRondasRadar += n;
            const pct = n > 0 ? Math.min(100, Math.round((Number(d.pts || 0) / (n * 5000)) * 100)) : 0;
            return { ...r, pct, n };
        });

        const cx = 92, cy = 92, maxR = 66;
        const polyPts = vals.map(v => {
            const rad = (v.ang * Math.PI) / 180;
            const r = Math.max(10, (v.pct / 100) * maxR);
            return `${(cx + r * Math.cos(rad)).toFixed(1)},${(cy + r * Math.sin(rad)).toFixed(1)}`;
        }).join(' ');

        const ringPoly = (factor) => regs.map(v => {
            const rad = (v.ang * Math.PI) / 180;
            const r = maxR * factor;
            return `${(cx + r * Math.cos(rad)).toFixed(1)},${(cy + r * Math.sin(rad)).toFixed(1)}`;
        }).join(' ');

        const axesSvg = regs.map(v => {
            const rad = (v.ang * Math.PI) / 180;
            const x2 = (cx + maxR * Math.cos(rad)).toFixed(1);
            const y2 = (cy + maxR * Math.sin(rad)).toFixed(1);
            const tx = (cx + (maxR + 16) * Math.cos(rad)).toFixed(1);
            const ty = (cy + (maxR + 16) * Math.sin(rad) + 4).toFixed(1);
            return `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="rgba(148,163,184,0.28)" stroke-width="1"/><text x="${tx}" y="${ty}" text-anchor="middle" class="ev-radar-lbl">${v.lbl}</text>`;
        }).join('');

        const barsHtml = vals.map(v => `
            <div class="ev-radar-bar-row">
                <div class="ev-radar-bar-top">
                    <span>${v.nombre}</span>
                    <strong>${v.n > 0 ? `${v.pct}%` : '—'}</strong>
                </div>
                <div class="ev-radar-bar-track"><div class="ev-radar-bar-fill" style="width:${v.pct}%;"></div></div>
            </div>`).join('');

        const tf = (typeof userStats !== 'undefined' && userStats.tiroMasFino && typeof userStats.tiroMasFino.km === 'number')
            ? userStats.tiroMasFino : null;
        const tfDist = tf
            ? (tf.km < 1 ? `${Math.max(1, Math.round(tf.km * 1000))} m` : `${tf.km.toFixed(1)} km`)
            : null;
        const tfHtml = tf
            ? `<div class="ev-best-shot-chip"><img src="ojo-de-aguila.webp" alt="" class="ev-icon-3d-xs"><div><span>Tiro más fino histórico</span><strong>${tfDist} · ${_escHtml(tf.estadio)}</strong></div><em>${Number(tf.pts || 0).toLocaleString('es-AR')} pts</em></div>`
            : `<div class="ev-best-shot-chip empty"><img src="ojo-de-aguila.webp" alt="" class="ev-icon-3d-xs"><div><span>Tiro más fino histórico</span><strong>Jugá una ronda de StadiumGuessr para marcar tu récord</strong></div></div>`;

        const mInfo = contarMisionesReclamables();
        const chipsVis = visitados.slice(0, 6).map(e => `<span class="ev-pass-chip"><i class="ph-fill ph-map-pin"></i> ${_escHtml(e)}</span>`).join('')
            + (visitados.length > 6 ? `<span class="ev-pass-chip more">+${visitados.length - 6} más</span>` : '');

        return `
        <div class="geoguessr-dash-box ev-profile-extra-box">
            <div class="dash-header-inline">
                <div class="dash-title-premium"><img src="explorador.webp" alt="" class="ev-icon-3d-xs"> Pasaporte</div>
                <span class="ev-pass-counter">${visitados.length} ${visitados.length === 1 ? 'cancha' : 'canchas'}${totalCat ? ` · ${pctCat}%` : ''}</span>
            </div>
            <div class="ev-pass-summary">
                <span>Estadios que pisaste en persona: <b>${visitados.length}</b> · En tu lista de deseos: <b>${deseados.length}</b></span>
                ${totalCat ? `<div class="ev-radar-bar-track" style="margin-top:6px;"><div class="ev-radar-bar-fill gold" style="width:${pctCat}%;"></div></div>` : ''}
            </div>
            ${chipsVis ? `<div class="ev-pass-chips-wrap">${chipsVis}</div>` : ''}
            <div class="ev-pass-actions">
                <button type="button" class="ev-mini-action-btn primary" onclick="cerrarModalPerfil(); abrirModalAtlas();"><i class="ph-bold ph-map-trifold"></i> Abrir Atlas Mundial</button>
                <button type="button" class="ev-mini-action-btn secondary" onclick="compartirPasaporteReal()"><i class="ph-bold ph-share-network"></i> Compartir Pasaporte</button>
            </div>
        </div>

        <div class="geoguessr-dash-box ev-profile-extra-box">
            <div class="dash-header-inline">
                <div class="dash-title-premium"><img src="precision.webp" alt="" class="ev-icon-3d-xs"> Misiones de Hoy</div>
                <span class="ev-pass-counter">${mInfo.completadas}/${mInfo.total}</span>
            </div>
            ${_renderListaMisionesHtml(true)}
        </div>

        <div class="geoguessr-dash-box ev-profile-extra-box">
            <div class="dash-header-inline">
                <div class="dash-title-premium"><img src="gps-humano.webp" alt="" class="ev-icon-3d-xs"> Radar Futbolero</div>
                <span class="ev-pass-counter">${totalRondasRadar} ${totalRondasRadar === 1 ? 'ronda' : 'rondas'}</span>
            </div>
            <div class="ev-radar-grid">
                <svg viewBox="0 0 184 184" class="ev-radar-svg">
                    <polygon points="${ringPoly(1)}" fill="none" stroke="rgba(148,163,184,0.28)" stroke-width="1"/>
                    <polygon points="${ringPoly(0.66)}" fill="none" stroke="rgba(148,163,184,0.20)" stroke-width="1"/>
                    <polygon points="${ringPoly(0.33)}" fill="none" stroke="rgba(148,163,184,0.14)" stroke-width="1"/>
                    ${axesSvg}
                    <polygon points="${polyPts}" fill="rgba(0,230,118,0.24)" stroke="#00e676" stroke-width="2.2"/>
                </svg>
                <div class="ev-radar-bars">${barsHtml}</div>
            </div>
            ${tfHtml}
        </div>`;
    };

    window.compartirPasaporteReal = function() {
        const visitados = _obtenerVisitadosUnificados();
        const totalCat = (typeof catalogoGlobal !== 'undefined' && catalogoGlobal.length) ? catalogoGlobal.length : 0;
        const pct = totalCat > 0 ? Math.round((visitados.length / totalCat) * 100) : 0;
        const u = typeof obtenerUsuarioLogueado === 'function' ? obtenerUsuarioLogueado() : null;
        const nick = (typeof getPref === 'function' ? getPref('ev_custom_nick', '') : '') || (u ? u.name.split(' ')[0] : 'Hincha');
        const lang = typeof window.evGetLang === 'function' ? window.evGetLang() : 'es';
        const ejemplos = visitados.slice(0, 5).join(', ');
        let txt = '';
        let titleShare = 'Mi Pasaporte de Estadios';
        let urlShare = 'https://www.estadiosvirtuales.com';
        if (lang === 'en') {
            titleShare = 'My Stadium Passport';
            urlShare = 'https://www.estadiosvirtuales.com/?lang=en';
            txt = visitados.length
                ? `${nick}'s Stadium Passport on Estadios Virtuales:\nVisited ${visitados.length} stadium${visitados.length === 1 ? '' : 's'}${totalCat ? ` (${pct}% of the world catalog)` : ''}: ${ejemplos}${visitados.length > 5 ? ` and ${visitados.length - 5} more` : ''}.\nBuild yours free at ${urlShare}`
                : `I'm building my Stadium Passport at ${urlShare} — Stamp the stadiums you've visited in the World Atlas.`;
        } else if (lang === 'pt') {
            titleShare = 'Meu Passaporte de Estádios';
            urlShare = 'https://www.estadiosvirtuales.com/?lang=pt';
            txt = visitados.length
                ? `Passaporte de Estádios de ${nick} no Estadios Virtuales:\nJá visitei ${visitados.length} estádio${visitados.length === 1 ? '' : 's'}${totalCat ? ` (${pct}% do catálogo mundial)` : ''}: ${ejemplos}${visitados.length > 5 ? ` e mais ${visitados.length - 5}` : ''}.\nMonte o seu grátis em ${urlShare}`
                : `Estou montando meu Passaporte de Estádios em ${urlShare} — Carimbe os estádios que você visitou no Atlas Mundial.`;
        } else {
            txt = visitados.length
                ? `Pasaporte Futbolero de ${nick} en Estadios Virtuales:\nYa pisé ${visitados.length} estadio${visitados.length === 1 ? '' : 's'}${totalCat ? ` (${pct}% del catálogo mundial)` : ''}: ${ejemplos}${visitados.length > 5 ? ` y ${visitados.length - 5} más` : ''}.\nArmá el tuyo gratis en https://www.estadiosvirtuales.com`
                : `Estoy armando mi Pasaporte de Estadios en https://www.estadiosvirtuales.com — Marcá las canchas que pisaste en el Atlas Mundial.`;
        }

        if (navigator.share) {
            navigator.share({ title: titleShare, text: txt, url: urlShare }).catch(() => {});
            return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(txt).then(() => {
                if (typeof showToast === 'function') showToast('¡Pasaporte copiado para compartir!', 'ph-copy', 'success');
            }).catch(() => {});
        }
    };

    // --------------------------------------------------------
    // 3. VISTA ATLAS DEL CATÁLOGO (LEAFLET INTERACTIVO)
    // --------------------------------------------------------
    let _atlasMap = null;
    let _atlasLayer = null;
    let _atlasFilter = 'all';

    function _obtenerEstadiosConCoords() {
        const src = (typeof catalogoGlobal !== 'undefined' && catalogoGlobal.length)
            ? catalogoGlobal
            : ((typeof estadiosCargados !== 'undefined' && estadiosCargados.length) ? estadiosCargados : []);
        const vistos = new Set();
        const out = [];
        src.forEach(fila => {
            const est = typeof bscarPropiedad === 'function' ? (bscarPropiedad(fila, 'Estadio') || '').trim() : '';
            const club = typeof bscarPropiedad === 'function' ? (bscarPropiedad(fila, 'Club') || '').trim() : '';
            const pais = typeof bscarPropiedad === 'function' ? (bscarPropiedad(fila, 'País') || '').trim() : '';
            const lat = parseFloat(String(bscarPropiedad(fila, 'Latitud') || '').replace(',', '.'));
            const lng = parseFloat(String(bscarPropiedad(fila, 'Longitud') || '').replace(',', '.'));
            if (!est || isNaN(lat) || isNaN(lng) || (lat === 0 && lng === 0)) return;
            const k = est.toLowerCase();
            if (vistos.has(k)) return;
            vistos.add(k);
            const capNum = parseInt(String(bscarPropiedad(fila, 'Capacidad') || '').replace(/[^0-9]/g, ''), 10) || 0;
            const linkVideo = (bscarPropiedad(fila, 'Link del Video') || '').trim();
            out.push({ estadio: est, club, pais, lat, lng, capNum, linkVideo, thumb: _ytThumb(linkVideo) });
        });
        return out;
    }

    function _actualizarBarraPasaporteAtlas(lista) {
        const visitados = _obtenerVisitadosUnificados();
        const deseados = _obtenerDeseadosUnificados();
        const total = lista.length;
        const countVis = lista.filter(s => visitados.includes(s.estadio)).length;
        const countDes = lista.filter(s => deseados.includes(s.estadio)).length;
        const pct = total > 0 ? Math.round((countVis / total) * 100) : 0;

        const statsEl = document.getElementById('atlas-passport-stats');
        if (statsEl) {
            statsEl.innerHTML = `<span><i class="ph-fill ph-map-pin" style="color:#fbbf24;"></i> Visitados: <b>${countVis}</b> / ${total} (${pct}%)</span><span><i class="ph-fill ph-star" style="color:#38bdf8;"></i> Quiero ir: <b>${countDes}</b></span>`;
        }
        const fVis = document.getElementById('atlas-f-visited');
        if (fVis) fVis.textContent = `Ya fui (${countVis})`;
        const fDes = document.getElementById('atlas-f-wanted');
        if (fDes) fDes.textContent = `Quiero ir (${countDes})`;
    }

    function _renderizarPinesAtlas() {
        if (!_atlasMap || typeof L === 'undefined') return;
        const lista = _obtenerEstadiosConCoords();
        _actualizarBarraPasaporteAtlas(lista);

        if (_atlasLayer) {
            _atlasMap.removeLayer(_atlasLayer);
        }
        _atlasLayer = L.layerGroup();

        const visitados = new Set(_obtenerVisitadosUnificados());
        const deseados = new Set(_obtenerDeseadosUnificados());

        const filtrados = lista.filter(s => {
            if (_atlasFilter === 'visited') return visitados.has(s.estadio);
            if (_atlasFilter === 'wanted') return deseados.has(s.estadio);
            if (_atlasFilter === 'pending') return !visitados.has(s.estadio);
            return true;
        });

        filtrados.forEach(s => {
            const yaFui = visitados.has(s.estadio);
            const quiero = deseados.has(s.estadio);
            const color = yaFui ? '#fbbf24' : (quiero ? '#38bdf8' : '#00e676');
            const m = L.circleMarker([s.lat, s.lng], {
                radius: yaFui ? 7.5 : 5.8,
                fillColor: color,
                color: '#07101f',
                weight: 1.8,
                opacity: 1,
                fillOpacity: yaFui ? 0.96 : 0.85
            });

            const estSafe = _escHtml(s.estadio);
            const videoSafe = _escHtml(s.linkVideo || '#');
            const thumbHtml = s.thumb ? `<img src="${s.thumb}" class="atlas-pop-thumb" alt="${estSafe}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : '';
            const popupHtml = `
            <div class="atlas-pop-card">
                ${thumbHtml}
                <div class="atlas-pop-title">${estSafe}</div>
                <div class="atlas-pop-sub">${_escHtml(s.club)} · ${_escHtml(s.pais)}${s.capNum ? ` · ${s.capNum.toLocaleString('es-AR')} esp.` : ''}</div>
                <div class="atlas-pop-btns">
                    <button type="button" class="atlas-pop-btn ${yaFui ? 'gold' : ''}" onclick="toggleChecklistDesdeAtlas('${estSafe}','yaFui')"><i class="ph-bold ${yaFui ? 'ph-check' : 'ph-map-pin'}"></i> Ya fui</button>
                    <button type="button" class="atlas-pop-btn ${quiero ? 'cyan' : ''}" onclick="toggleChecklistDesdeAtlas('${estSafe}','quieroIr')"><i class="ph-bold ph-star"></i> Quiero ir</button>
                    ${s.linkVideo && s.linkVideo !== '#' ? `<button type="button" class="atlas-pop-btn video" onclick="cerrarModalAtlas(); if(typeof abrirModalVideo==='function') abrirModalVideo(null,'${videoSafe}',false);"><i class="ph-fill ph-play"></i> Video</button>` : ''}
                </div>
            </div>`;
            m.bindPopup(popupHtml, { maxWidth: 260, className: 'ev-atlas-popup' });
            _atlasLayer.addLayer(m);
        });

        _atlasLayer.addTo(_atlasMap);
    }

    window.toggleChecklistDesdeAtlas = function(estadio, tipo) {
        if (typeof reproducirSonido === 'function') reproducirSonido('click');
        const visitados = _obtenerVisitadosUnificados();
        const deseados = _obtenerDeseadosUnificados();
        const arr = tipo === 'yaFui' ? visitados : deseados;
        const idx = arr.indexOf(estadio);
        if (idx >= 0) {
            arr.splice(idx, 1);
            if (typeof showToast === 'function') showToast(`Quitado: ${estadio}`);
        } else {
            arr.push(estadio);
            if (typeof showToast === 'function') {
                showToast(tipo === 'yaFui' ? `Sellaste ${estadio} en tu Pasaporte` : `Agregaste ${estadio} a Quiero ir`, 'ph-map-pin', 'success');
            }
        }
        window.sincronizarChecklistEstadiosStats(visitados, deseados);
        _renderizarPinesAtlas();
    };

    window.filtrarAtlas = function(tipo) {
        _atlasFilter = tipo;
        document.querySelectorAll('.atlas-filter-pill').forEach(b => b.classList.toggle('active', b.dataset.filter === tipo));
        _renderizarPinesAtlas();
    };

    window.enfocarRegionAtlas = function(reg) {
        if (!_atlasMap) return;
        const vistas = {
            mundo: [[15, -10], 2],
            arg: [[-35.5, -63.5], 5],
            sud: [[-18, -60], 3],
            eur: [[47.5, 9], 4],
            con: [[32, -98], 4]
        };
        const v = vistas[reg] || vistas.mundo;
        _atlasMap.flyTo(v[0], v[1], { duration: 0.7 });
    };

    window.abrirModalAtlas = async function() {
        const modal = document.getElementById('atlas-modal');
        if (!modal) return;
        if (typeof reproducirSonido === 'function') reproducirSonido('click');
        modal.style.display = 'flex';

        if ((!window.catalogoGlobal || window.catalogoGlobal.length === 0) && typeof indexarCatalogoMasivo === 'function') {
            try { await indexarCatalogoMasivo(); } catch (_) {}
        }

        setTimeout(() => {
            const mapDiv = document.getElementById('atlas-leaflet-map');
            if (!mapDiv || typeof L === 'undefined') return;
            if (!_atlasMap) {
                _atlasMap = L.map(mapDiv, { zoomControl: true, minZoom: 2, maxZoom: 16, worldCopyJump: true }).setView([15, -15], 2);
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '&copy; OpenStreetMap',
                    maxZoom: 18
                }).addTo(_atlasMap);
            } else {
                _atlasMap.invalidateSize();
            }
            _renderizarPinesAtlas();
        }, 120);
    };

    window.cerrarModalAtlas = function() {
        const modal = document.getElementById('atlas-modal');
        if (modal) modal.style.display = 'none';
    };

    // Inicializar badge del botón flotante de Misiones
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(actualizarBadgeMisionesHome, 350));
    } else {
        setTimeout(actualizarBadgeMisionesHome, 350);
    }
})();
