// ========================================================
// ESTADIOSVIRTUALES.COM - DUELO DE CAPACIDAD 1 VS 1 EN VIVO
// Motor: Matchmaking + Bot Fallback + Sala Privada (?cap_sala=)
// 7 Rondas sincronizadas con semilla compartida + Muerte Súbita
// ========================================================

(function () {
    const TOTAL_RONDAS = 7;
    const TIEMPO_RONDA_SEG = 10;
    const REVEAL_PAUSA_MS = 2200;
    const MATCHMAKING_BOT_MIN_MS = 10000;
    const MATCHMAKING_BOT_MAX_MS = 12000;
    const GRACIA_ABANDONO_MS = 4000;

    const BOT_APODOS = [
        'Nico_88', 'Juani8794', 'Gonza_23', 'Matias14', 'Rulo_94', 'Tomi_99',
        'Agus2001', 'Fede_89', 'Lucas_93', 'Tincho98', 'Facu_2003', 'Emi_95',
        'ElDiego_DT', 'Toto_Cancha', 'Gambeta_10', 'Capitan_10', 'TikiTaka',
        'Santi_Casla', 'Millo91', 'Bostero_22', 'Canalla_89', 'Pincharrata_11'
    ];

    const BOT_AVATARES = [
        '24.webp', '12.webp', '13.webp', '7.webp', '21.webp', '55.webp',
        '18.webp', '16.webp', '9.webp', '20.webp', '17.webp', '19.webp'
    ];

    const _estado = {
        fase: 'idle', // idle | hub | matchmaking | lobby_priv | playing | reveal | ended
        modo: null,   // matchmaking | bot | privada
        rol: null,    // host | guest
        salaId: null,
        codigoPriv: null,
        seed: 0,
        pool: [],
        ronda: 1,
        esMuerteSubita: false,
        tiempoRestante: TIEMPO_RONDA_SEG,
        izq: null,
        der: null,
        miNombre: 'Vos',
        miAvatar: '24.webp',
        miNivel: 0,
        miScore: 0,
        rivalNombre: 'Rival',
        rivalAvatar: '12.webp',
        rivalNivel: 99,
        rivalScore: 0,
        miRespuesta: null,
        rivalRespuesta: null,
        bufferRespuestas: {},
        historial: [],
        lobbyChannel: null,
        salaChannel: null,
        lobbyTimerInterval: null,
        lobbySegundos: 0,
        botFallbackTimer: null,
        botRespuestaTimer: null,
        rondaTimerInterval: null,
        revealTimer: null,
        handshakeInterval: null,
        privMonitorInterval: null,
        abandonoGraceTimer: null,
        guestFailsafeTimer: null,
        reconnectTimer: null,
        hostAckRecibido: false,
        guestConfirmEnviada: false,
        soyCuentaHost: false,
        partidaIniciadaEn: 0,
        rondaIniciadaEn: 0,
        checkingPrivSala: false,
        ultimaReconexionTs: 0
    };

    function _esc(str) {
        if (typeof sanitizarHTML === 'function') return sanitizarHTML(String(str || ''));
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function _sonido(tipo) {
        if (typeof reproducirSonido === 'function') {
            try { reproducirSonido(tipo); } catch (_) {}
        }
    }

    function _toast(msg, icon, tipo) {
        if (typeof showToast === 'function') {
            try { showToast(msg, icon, tipo); } catch (_) {}
        }
    }

    function _obtenerPeerId() {
        let pid = '';
        try { pid = sessionStorage.getItem('ev_cap1v1_peer_id') || ''; } catch (_) {}
        if (!pid) {
            pid = 'cap_' + Math.random().toString(36).substring(2, 10) + '_' + Date.now().toString(36);
            try { sessionStorage.setItem('ev_cap1v1_peer_id', pid); } catch (_) {}
        }
        return pid;
    }

    function _obtenerMiNick() {
        if (typeof asegurarNickJugadorRegistrable === 'function') {
            return asegurarNickJugadorRegistrable();
        }
        const u = typeof obtenerUsuarioLogueado === 'function' ? obtenerUsuarioLogueado() : null;
        const nick = (typeof getPref === 'function' ? getPref('ev_custom_nick', '') : '').trim();
        if (nick) return nick;
        if (u && u.name) return String(u.name).trim().split(' ')[0] || 'Jugador';
        return 'Jugador_' + Math.floor(100 + Math.random() * 900);
    }

    function _obtenerMiAvatar() {
        const raw = (typeof getPref === 'function' ? getPref('ev_avatar_hair', '1.webp') : '1.webp') || '1.webp';
        if (typeof normalizarAvatarId === 'function') return normalizarAvatarId(raw);
        return String(raw).replace(/\.png$/i, '.webp') || '1.webp';
    }

    function _obtenerAvatarHtml(nombre, avatarFile, esPropio) {
        const file = avatarFile || (esPropio ? _obtenerMiAvatar() : '12.webp');
        if (typeof obtenerAvatarCirculoHTML === 'function') {
            const nivelProp = esPropio
                ? (typeof userStats !== 'undefined' ? (Number(userStats.nivelActual) || 0) : 0)
                : (_estado.rivalNivel !== undefined && _estado.rivalNivel !== null ? Number(_estado.rivalNivel) : 99);
            return obtenerAvatarCirculoHTML(nombre, file, nivelProp);
        }
        return `<div class="ranking-avatar-circle"><div class="ranking-avatar-inner"><div class="ac-avatar-full"><img src="${_esc(file)}" class="ac-avatar-img-full" alt="${_esc(nombre)}"></div></div></div>`;
    }

    // PRNG determinístico Mulberry32 para que ambos jugadores generen exactamente los mismos pares
    function _mulberry32(seed) {
        let t = (seed >>> 0) || 1;
        return function () {
            t = (t + 0x6D2B79F5) >>> 0;
            let r = Math.imul(t ^ (t >>> 15), 1 | t);
            r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
            return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
        };
    }

    function _construirPoolDeterministico() {
        const raw = (typeof window._dcConstruirPool === 'function')
            ? window._dcConstruirPool()
            : (typeof _dcConstruirPool === 'function' ? _dcConstruirPool() : []);
        return [...raw].sort((a, b) => {
            const cmp = a.estadio.toLowerCase().localeCompare(b.estadio.toLowerCase(), 'es');
            if (cmp !== 0) return cmp;
            return a.club.toLowerCase().localeCompare(b.club.toLowerCase(), 'es');
        });
    }

    async function _asegurarPoolListo(bodyEl) {
        let pool = _construirPoolDeterministico();
        if (pool.length < 16 && typeof indexarCatalogoMasivo === 'function') {
            if (bodyEl) {
                bodyEl.innerHTML = `
                <div class="dc1v1-loading-box">
                    <i class="ph-duotone ph-circle-notch dc1v1-spin"></i>
                    <p>Cargando estadios del mundo...</p>
                </div>`;
            }
            try { await indexarCatalogoMasivo(); } catch (_) {}
            pool = _construirPoolDeterministico();
        }
        return pool;
    }

    function _obtenerParParaRonda(pool, seed, rondaNum) {
        if (!Array.isArray(pool) || pool.length < 2) return [null, null];
        const rng = _mulberry32(seed);
        const usados = new Set();
        let par = [pool[0], pool[1]];

        for (let r = 1; r <= rondaNum; r++) {
            let disp = [];
            for (let i = 0; i < pool.length; i++) {
                if (!usados.has(i)) disp.push(i);
            }
            if (disp.length < 2) {
                usados.clear();
                disp = pool.map((_, i) => i);
            }
            const idx1 = disp[Math.floor(rng() * disp.length)];
            usados.add(idx1);

            let cands2 = disp.filter(i => i !== idx1 && pool[i].cap !== pool[idx1].cap);
            if (!cands2.length) {
                cands2 = pool.map((_, i) => i).filter(i => i !== idx1 && pool[i].cap !== pool[idx1].cap);
            }
            if (!cands2.length) {
                cands2 = pool.map((_, i) => i).filter(i => i !== idx1);
            }
            const idx2 = cands2[Math.floor(rng() * cands2.length)];
            usados.add(idx2);
            par = [pool[idx1], pool[idx2]];
        }
        return par;
    }

    function _generarCodigoPrivado() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let out = '';
        for (let i = 0; i < 6; i++) {
            out += chars[Math.floor(Math.random() * chars.length)];
        }
        return out;
    }

    function _generarSeed() {
        return Math.max(1000, Math.floor(Math.random() * 2147483640));
    }

    function _limpiarTimersYCanales(opts = {}) {
        const { conservarLobby = false, notificarAbandono = false } = opts;

        if (notificarAbandono && _estado.salaChannel && (_estado.fase === 'playing' || _estado.fase === 'reveal') && _estado.modo !== 'bot') {
            try {
                _estado.salaChannel.send({
                    type: 'broadcast',
                    event: 'dc1v1_evento',
                    payload: { tipo: 'abandono', id: _obtenerPeerId() }
                });
            } catch (_) {}
        }

        if (_estado.lobbyTimerInterval) { clearInterval(_estado.lobbyTimerInterval); _estado.lobbyTimerInterval = null; }
        if (_estado.botFallbackTimer) { clearTimeout(_estado.botFallbackTimer); _estado.botFallbackTimer = null; }
        if (_estado.botRespuestaTimer) { clearTimeout(_estado.botRespuestaTimer); _estado.botRespuestaTimer = null; }
        if (_estado.rondaTimerInterval) { clearInterval(_estado.rondaTimerInterval); _estado.rondaTimerInterval = null; }
        if (_estado.revealTimer) { clearTimeout(_estado.revealTimer); _estado.revealTimer = null; }
        if (_estado.handshakeInterval) { clearInterval(_estado.handshakeInterval); _estado.handshakeInterval = null; }
        if (_estado.privMonitorInterval) { clearInterval(_estado.privMonitorInterval); _estado.privMonitorInterval = null; }
        if (_estado.abandonoGraceTimer) { clearTimeout(_estado.abandonoGraceTimer); _estado.abandonoGraceTimer = null; }
        if (_estado.guestFailsafeTimer) { clearTimeout(_estado.guestFailsafeTimer); _estado.guestFailsafeTimer = null; }
        if (_estado.reconnectTimer) { clearTimeout(_estado.reconnectTimer); _estado.reconnectTimer = null; }

        if (!conservarLobby && _estado.lobbyChannel) {
            const c = _estado.lobbyChannel;
            _estado.lobbyChannel = null;
            try {
                if (typeof supabaseClient !== 'undefined' && supabaseClient) supabaseClient.removeChannel(c);
                else if (c.unsubscribe) c.unsubscribe();
            } catch (_) {}
        }

        if (_estado.salaChannel) {
            const c = _estado.salaChannel;
            _estado.salaChannel = null;
            try {
                if (typeof supabaseClient !== 'undefined' && supabaseClient) supabaseClient.removeChannel(c);
                else if (c.unsubscribe) c.unsubscribe();
            } catch (_) {}
        }
    }

    function _resetearEstadoBase() {
        _estado.fase = 'idle';
        _estado.modo = null;
        _estado.rol = null;
        _estado.salaId = null;
        _estado.codigoPriv = null;
        _estado.seed = 0;
        _estado.ronda = 1;
        _estado.esMuerteSubita = false;
        _estado.tiempoRestante = TIEMPO_RONDA_SEG;
        _estado.izq = null;
        _estado.der = null;
        _estado.miScore = 0;
        _estado.rivalScore = 0;
        _estado.rivalNivel = 99;
        _estado.miRespuesta = null;
        _estado.rivalRespuesta = null;
        _estado.bufferRespuestas = {};
        _estado.historial = [];
        _estado.hostAckRecibido = false;
        _estado.guestConfirmEnviada = false;
        _estado.soyCuentaHost = false;
        _estado.partidaIniciadaEn = 0;
        _estado.rondaIniciadaEn = 0;
    }

    // ========================================================
    // RESPALDO EN NUBE PARA SALAS PRIVADAS (?cap_sala=XXXXXX)
    // ========================================================
    async function _leerEstadoSalaPrivada(codigo) {
        if (typeof supabaseClient === 'undefined' || !supabaseClient || !codigo) return null;
        try {
            const { data, error } = await supabaseClient
                .from('perfiles')
                .select('datos_juego, updated_at')
                .eq('id_usuario', 'sala_priv_cap_' + codigo)
                .limit(1);
            if (!error && Array.isArray(data) && data[0] && data[0].datos_juego) {
                return data[0].datos_juego;
            }
        } catch (_) {}
        return null;
    }

    async function _guardarEstadoSalaPrivada(codigo, mutador) {
        if (typeof supabaseClient === 'undefined' || !supabaseClient || !codigo) return null;
        try {
            const actual = await _leerEstadoSalaPrivada(codigo);
            const nuevo = (typeof mutador === 'function')
                ? mutador(actual || {})
                : { ...(actual || {}), ...(mutador || {}) };
            await supabaseClient.from('perfiles').upsert({
                id_usuario: 'sala_priv_cap_' + codigo,
                experiencia: 0,
                datos_juego: nuevo,
                updated_at: new Date().toISOString()
            }, { onConflict: 'id_usuario' });
            return nuevo;
        } catch (_) {
            return null;
        }
    }

    async function _marcarSalaPrivadaCanceladaSiHost() {
        if (_estado.modo === 'privada' && _estado.rol === 'host' && _estado.codigoPriv && (_estado.fase === 'lobby_priv')) {
            const codigo = _estado.codigoPriv;
            const peer = _obtenerPeerId();
            await _guardarEstadoSalaPrivada(codigo, (prev) => {
                if (prev && prev.host_id && prev.host_id !== peer) return prev;
                return { ...(prev || {}), estado: 'cancelada', cancelada_en: new Date().toISOString() };
            });
        }
    }

    // ========================================================
    // SUB-HUB DE «¿CUÁL ES MÁS GRANDE?»
    // ========================================================
    window.abrirSubHubDueloCapacidad = function () {
        _limpiarTimersYCanales({ notificarAbandono: true });
        _resetearEstadoBase();
        _estado.fase = 'hub';
        _sonido('click');

        const modal = document.getElementById('order-modal');
        const body = document.getElementById('order-modal-body');
        if (!modal || !body) return;
        modal.style.display = 'flex';
        const content = modal.querySelector('.modal-content');
        if (content) content.classList.remove('order-game-active');

        const mejorRacha = (typeof userStats !== 'undefined' && userStats.mejorRachaCapacidad) ? Number(userStats.mejorRachaCapacidad) : 0;
        const ganadas1v1 = (typeof userStats !== 'undefined' && userStats.dueloCap1v1Ganadas) ? Number(userStats.dueloCap1v1Ganadas) : 0;

        body.innerHTML = `
        <div class="dc1v1-subhub">
            <div class="dc1v1-subhub-top">
                <button type="button" class="dc-back-btn" onclick="abrirModalOrden()">
                    <i class="ph-bold ph-arrow-left"></i> Desafíos
                </button>
            </div>

            <div class="dc1v1-subhub-hero">
                <div class="dc1v1-subhub-hero-img">
                    <img src="duelo-capacidad.webp" alt="¿Cuál es más grande?">
                </div>
                <h2>¿CUÁL ES <span class="dc1v1-gold-txt">MÁS GRANDE?</span></h2>
                <p>Elegí entre racha individual infinita o duelo mano a mano de 7 rondas en vivo.</p>
            </div>

            <div class="dc1v1-subhub-options">
                <button type="button" onclick="iniciarDueloCapacidad()" class="guessr-option-btn btn-opt-capacidad dc-hub-opt-btn dc1v1-opt-btn">
                    <div class="guessr-option-icon dc-hub-opt-icon">
                        <img src="duelo-capacidad.webp" alt="Individual" class="dc-hub-opt-img is-padded">
                    </div>
                    <div class="guessr-option-text">
                        <strong>Individual (Racha infinita)</strong>
                        <span>Superá tu marca sin margen de error · Récord: <b>${mejorRacha}</b></span>
                    </div>
                </button>

                <button type="button" onclick="iniciarMatchmakingDueloCapacidad1v1()" class="guessr-option-btn btn-opt-capacidad dc-hub-opt-btn dc1v1-opt-btn">
                    <div class="guessr-option-icon dc-hub-opt-icon">
                        <img src="cap-1v1-gold.webp" alt="1 vs 1 en Vivo" class="dc-hub-opt-img">
                    </div>
                    <div class="guessr-option-text">
                        <strong>1 vs 1 en Vivo <em class="ev-new-pill">7 RONDAS</em></strong>
                        <span>Matchmaking en directo + Muerte Súbita · Victorias: <b>${ganadas1v1}</b></span>
                    </div>
                </button>

                <button type="button" onclick="crearSalaPrivadaDueloCapacidad1v1()" class="guessr-option-btn btn-opt-capacidad dc-hub-opt-btn dc1v1-opt-btn">
                    <div class="guessr-option-icon dc-hub-opt-icon">
                        <img src="cap-privada-gold.webp" alt="Sala Privada" class="dc-hub-opt-img">
                    </div>
                    <div class="guessr-option-text">
                        <strong>Sala Privada con Amigo</strong>
                        <span>Generá un link o código para jugar mano a mano</span>
                    </div>
                </button>
            </div>

            <div class="dc1v1-join-code-row">
                <input id="dc1v1-join-code-input" type="text" maxlength="6" placeholder="Código de sala (ej. A7K9P2)" autocomplete="off" autocapitalize="characters">
                <button type="button" class="btn-3d btn-order-ranking-gold dc1v1-join-code-btn" onclick="unirsePorCodigoDueloCapacidad1v1()">
                    <i class="ph-bold ph-sign-in"></i> Unirse
                </button>
            </div>

            <div class="dc1v1-subhub-footer">
                <button type="button" onclick="abrirModalRankingOrden('duelo_1v1')" class="btn-3d btn-order-ranking-gold dc1v1-rank-btn">
                    <img src="cap-1v1-gold.webp" alt="Ranking 1v1"> Ranking 1 vs 1 Capacidad
                </button>
            </div>
        </div>`;

        const inp = document.getElementById('dc1v1-join-code-input');
        if (inp) {
            inp.addEventListener('keydown', (ev) => {
                if (ev.key === 'Enter') {
                    ev.preventDefault();
                    window.unirsePorCodigoDueloCapacidad1v1();
                }
            });
        }
    };

    window.unirsePorCodigoDueloCapacidad1v1 = function () {
        const inp = document.getElementById('dc1v1-join-code-input');
        const raw = (inp ? inp.value : '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (!raw || raw.length < 4) {
            _toast('Ingresá un código de sala válido.', 'ph-warning-circle', 'warning');
            return;
        }
        window.unirseSalaPrivadaDueloCapacidad(raw);
    };

    // ========================================================
    // MATCHMAKING PÚBLICO + FALLBACK BOT REALISTA
    // ========================================================
    window.iniciarMatchmakingDueloCapacidad1v1 = async function () {
        _limpiarTimersYCanales({ notificarAbandono: false });
        _resetearEstadoBase();
        _sonido('click');

        const modal = document.getElementById('order-modal');
        const body = document.getElementById('order-modal-body');
        if (!modal || !body) return;
        modal.style.display = 'flex';
        const content = modal.querySelector('.modal-content');
        if (content) content.classList.add('order-game-active');

        const pool = await _asegurarPoolListo(body);
        if (pool.length < 10) {
            _toast('Esperá un segundo a que cargue el catálogo de estadios.', 'ph-info', 'warning');
            window.abrirSubHubDueloCapacidad();
            return;
        }

        _estado.pool = pool;
        _estado.fase = 'matchmaking';
        _estado.modo = 'matchmaking';
        _estado.miNombre = _obtenerMiNick();
        _estado.miAvatar = _obtenerMiAvatar();
        _estado.lobbySegundos = 0;

        _renderLobbyMatchmaking();

        _estado.lobbyTimerInterval = setInterval(() => {
            if (_estado.fase !== 'matchmaking') return;
            _estado.lobbySegundos++;
            const lbl = document.getElementById('dc1v1-mm-timer');
            if (lbl) {
                const m = Math.floor(_estado.lobbySegundos / 60);
                const s = _estado.lobbySegundos % 60;
                lbl.textContent = `${m}:${String(s).padStart(2, '0')}`;
            }
        }, 1000);

        const delayBot = Math.round(MATCHMAKING_BOT_MIN_MS + Math.random() * (MATCHMAKING_BOT_MAX_MS - MATCHMAKING_BOT_MIN_MS));
        _estado.botFallbackTimer = setTimeout(() => {
            if (_estado.fase === 'matchmaking') {
                _activarBotFallback();
            }
        }, delayBot);

        if (typeof supabaseClient === 'undefined' || !supabaseClient) return;

        const miId = _obtenerPeerId();
        const miTs = Date.now();
        const miNivel = (typeof userStats !== 'undefined' && userStats.nivelActual) ? Number(userStats.nivelActual) : 0;

        const canal = supabaseClient.channel('lobby_cap_1v1', {
            config: {
                broadcast: { self: false },
                presence: { key: miId }
            }
        });
        _estado.lobbyChannel = canal;

        const intentarEmparejar = () => {
            if (canal !== _estado.lobbyChannel || _estado.fase !== 'matchmaking') return;
            let st = {};
            try { st = canal.presenceState ? canal.presenceState() : {}; } catch (_) {}
            const peers = [];
            Object.keys(st || {}).forEach(k => {
                (st[k] || []).forEach(p => {
                    if (p && p.id && p.id !== miId && p.buscando) peers.push(p);
                });
            });
            if (!peers.length) return;
            peers.sort((a, b) => (a.ts || 0) - (b.ts || 0) || String(a.id).localeCompare(String(b.id)));
            const rival = peers[0];
            const soyHost = (miTs < (rival.ts || 0)) || (miTs === (rival.ts || 0) && miId < rival.id);
            if (!soyHost) return;

            const salaId = 'PUB_' + _generarCodigoPrivado() + '_' + Date.now().toString(36).slice(-4);
            const seed = _generarSeed();

            try {
                canal.send({
                    type: 'broadcast',
                    event: 'match_found',
                    payload: {
                        to: rival.id,
                        from: miId,
                        fromNombre: _estado.miNombre,
                        fromAvatar: _estado.miAvatar,
                        fromNivel: miNivel,
                        salaId,
                        seed
                    }
                });
            } catch (_) {}

            _entrarSalaEnVivo({
                modo: 'matchmaking',
                rol: 'host',
                salaId,
                seed,
                rivalNombre: rival.nombre || 'Rival',
                rivalAvatar: rival.avatar || '12.webp',
                rivalNivel: rival.nivel !== undefined ? Number(rival.nivel) : 99
            });
        };

        canal
            .on('presence', { event: 'sync' }, intentarEmparejar)
            .on('presence', { event: 'join' }, intentarEmparejar)
            .on('broadcast', { event: 'match_found' }, (res) => {
                if (canal !== _estado.lobbyChannel || _estado.fase !== 'matchmaking') return;
                const data = (res && res.payload) ? res.payload : (res || {});
                if (!data || data.to !== miId || !data.salaId || !data.seed) return;

                _entrarSalaEnVivo({
                    modo: 'matchmaking',
                    rol: 'guest',
                    salaId: data.salaId,
                    seed: Number(data.seed),
                    rivalNombre: data.fromNombre || 'Rival',
                    rivalAvatar: data.fromAvatar || '12.webp',
                    rivalNivel: data.fromNivel !== undefined ? Number(data.fromNivel) : 99
                });
            })
            .subscribe((status) => {
                if (canal !== _estado.lobbyChannel) return;
                if (status === 'SUBSCRIBED') {
                    try {
                        canal.track({
                            id: miId,
                            nombre: _estado.miNombre,
                            avatar: _estado.miAvatar,
                            nivel: miNivel,
                            ts: miTs,
                            buscando: true
                        });
                    } catch (_) {}
                    intentarEmparejar();
                }
            });
    };

    function _renderLobbyMatchmaking() {
        const body = document.getElementById('order-modal-body');
        if (!body) return;
        body.innerHTML = `
        <div class="dc1v1-lobby-shell">
            <div class="dc1v1-lobby-card">
                <div class="dc1v1-lobby-badge">
                    <img src="cap-1v1-gold.webp" alt="1 vs 1">
                    <span>MATCHMAKING EN VIVO</span>
                </div>
                <div class="dc1v1-radar-wrap">
                    <div class="dc1v1-radar-ring"></div>
                    <img src="cap-1v1-gold.webp" alt="Buscando rival" class="dc1v1-radar-icon">
                </div>
                <h3>Buscando rival en línea...</h3>
                <p>7 rondas de capacidad cara a cara con desempate por Muerte Súbita.</p>
                <div class="dc1v1-mm-pill">
                    <i class="ph-bold ph-circle-notch dc1v1-spin"></i>
                    <span>Tiempo en cola: <strong id="dc1v1-mm-timer">0:00</strong></span>
                </div>
                <button type="button" class="btn-3d secondary dc1v1-cancel-btn" onclick="cancelarDueloCapacidad1v1()">
                    <i class="ph-bold ph-x"></i> Cancelar búsqueda
                </button>
            </div>
        </div>`;
    }

    function _activarBotFallback() {
        if (_estado.fase !== 'matchmaking') return;
        _limpiarTimersYCanales({ notificarAbandono: false });
        _estado.modo = 'bot';
        _estado.rol = 'host';
        _estado.salaId = 'BOT_' + _generarCodigoPrivado();
        _estado.seed = _generarSeed();
        _estado.rivalNombre = BOT_APODOS[Math.floor(Math.random() * BOT_APODOS.length)];
        _estado.rivalAvatar = BOT_AVATARES[Math.floor(Math.random() * BOT_AVATARES.length)];
        _estado.rivalNivel = 99;

        _toast(`Rival encontrado: ${_estado.rivalNombre}`, 'ph-lightning', 'success');
        _iniciarPartidaActiva();
    }

    // ========================================================
    // SALA PRIVADA CON LINK Y CÓDIGO (?cap_sala=XXXXXX)
    // ========================================================
    window.crearSalaPrivadaDueloCapacidad1v1 = async function () {
        _limpiarTimersYCanales({ notificarAbandono: false });
        _resetearEstadoBase();
        _sonido('click');

        const modal = document.getElementById('order-modal');
        const body = document.getElementById('order-modal-body');
        if (!modal || !body) return;
        modal.style.display = 'flex';
        const content = modal.querySelector('.modal-content');
        if (content) content.classList.add('order-game-active');

        const pool = await _asegurarPoolListo(body);
        if (pool.length < 10) {
            _toast('Esperá un segundo a que cargue el catálogo de estadios.', 'ph-info', 'warning');
            window.abrirSubHubDueloCapacidad();
            return;
        }

        const codigo = _generarCodigoPrivado();
        const seed = _generarSeed();
        const peerId = _obtenerPeerId();

        _estado.pool = pool;
        _estado.fase = 'lobby_priv';
        _estado.modo = 'privada';
        _estado.rol = 'host';
        _estado.codigoPriv = codigo;
        _estado.salaId = 'PRIV_' + codigo;
        _estado.seed = seed;
        _estado.miNombre = _obtenerMiNick();
        _estado.miAvatar = _obtenerMiAvatar();
        _estado.miNivel = (typeof userStats !== 'undefined' && userStats.nivelActual) ? Number(userStats.nivelActual) : 0;
        _estado.soyCuentaHost = true;

        try { localStorage.setItem('ev_mi_cap_sala_' + codigo, '1'); } catch (_) {}

        const cuentaId = (typeof obtenerIdNube === 'function') ? obtenerIdNube() : '';
        _guardarEstadoSalaPrivada(codigo, {
            tipo: 'sala_priv_cap_1v1',
            codigo,
            seed,
            host_id: peerId,
            host_account_id: cuentaId,
            host_nombre: _estado.miNombre,
            host_avatar: _estado.miAvatar,
            host_nivel: _estado.miNivel,
            estado: 'esperando',
            host_en_curso: false,
            invitado: null,
            creado_en: new Date().toISOString()
        });

        const urlLimpia = window.location.origin + window.location.pathname;
        const link = `${urlLimpia}?cap_sala=${codigo}`;
        _renderLobbyPrivadoHost(codigo, link);
        _conectarCanalSalaPrivada({ reemplazarHostAnterior: true });
        _iniciarMonitorSalaPrivada();
    };

    function _renderLobbyPrivadoHost(codigo, link) {
        const body = document.getElementById('order-modal-body');
        if (!body) return;
        body.innerHTML = `
        <div class="dc1v1-lobby-shell">
            <div class="dc1v1-lobby-card private">
                <div class="dc1v1-priv-top">
                    <div class="dc1v1-priv-brand">
                        <img src="cap-privada-gold.webp" alt="Sala Privada">
                        <div>
                            <strong>SALA PRIVADA 1 VS 1</strong>
                            <span class="dc1v1-code-badge">SALA #${_esc(codigo)}</span>
                        </div>
                    </div>
                </div>

                <div id="dc1v1-priv-status" class="dc1v1-priv-status waiting">
                    <span class="dc1v1-priv-dot"></span> Sala activa · Esperando a tu rival...
                </div>

                <p class="dc1v1-priv-desc">Compartile este link o código a tu amigo para jugar 7 rondas de capacidad en vivo:</p>

                <div class="dc1v1-link-box">
                    <span class="dc1v1-link-txt">${_esc(link)}</span>
                </div>

                <div class="dc1v1-priv-actions">
                    <button id="dc1v1-btn-share" type="button" class="btn-3d dc1v1-btn-gold-cta" onclick="compartirLinkDueloCapacidad1v1('${_esc(link)}', '${_esc(codigo)}')">
                        <i class="ph-bold ph-share-network"></i> Invitar a sala privada
                    </button>
                    <button type="button" class="btn-3d secondary dc1v1-cancel-btn" onclick="cancelarDueloCapacidad1v1()">
                        <i class="ph-bold ph-x"></i> Cancelar sala
                    </button>
                </div>
            </div>
        </div>`;
    }

    function _actualizarEstadoLobbyPrivado(texto, tipo = 'waiting') {
        const el = document.getElementById('dc1v1-priv-status');
        if (!el) return;
        el.className = `dc1v1-priv-status ${tipo}`;
        el.innerHTML = `<span class="dc1v1-priv-dot"></span> ${_esc(texto)}`;
    }

    window.compartirLinkDueloCapacidad1v1 = async function (link, codigo) {
        const lang = typeof window.evGetLang === 'function' ? window.evGetLang() : 'es';
        const titleShare = lang === 'en'
            ? '1 vs 1 Capacity Duel'
            : lang === 'pt'
            ? 'Duelo de Capacidade 1 vs 1'
            : 'Duelo de Capacidad 1 vs 1';
        const msg = lang === 'en'
            ? `I challenge you to a live 1 vs 1 "Which is Bigger?" duel on Estadios Virtuales. Join room #${codigo}: ${link}`
            : lang === 'pt'
            ? `Desafio você para um duelo 1 vs 1 de "Qual é Maior?" no Estadios Virtuales. Entre na sala #${codigo}: ${link}`
            : `Te desafío a un 1 vs 1 de «¿Cuál es más grande?» en Estadios Virtuales. Entrá a la sala #${codigo}: ${link}`;
        const esMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

        if (esMobile && navigator.share) {
            try {
                await navigator.share({ title: titleShare, text: msg });
                _toast('Invitación enviada. Esperando que entre tu rival...', 'ph-hourglass', 'info');
                return;
            } catch (e) {
                if (e && e.name === 'AbortError') return;
            }
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(msg).then(() => {
                _toast('Link copiado al portapapeles.', 'ph-check-circle', 'success');
                const btn = document.getElementById('dc1v1-btn-share');
                if (btn) btn.innerHTML = `<i class="ph-bold ph-check"></i> Link copiado`;
            }).catch(() => {
                _toast('Copiá el link mostrado arriba para invitar a tu amigo.', 'ph-info', 'info');
            });
        }
    };

    window.unirseSalaPrivadaDueloCapacidad = async function (codigoRaw) {
        const codigo = String(codigoRaw || '').trim().toUpperCase().replace(/^PRIV_/, '');
        if (!codigo) return;

        let intentosSb = 0;
        while ((typeof supabaseClient === 'undefined' || !supabaseClient) && intentosSb < 30) {
            await new Promise(r => setTimeout(r, 150));
            intentosSb++;
        }

        _limpiarTimersYCanales({ notificarAbandono: false });
        _resetearEstadoBase();

        const modal = document.getElementById('order-modal');
        const body = document.getElementById('order-modal-body');
        if (!modal || !body) return;
        modal.style.display = 'flex';
        const content = modal.querySelector('.modal-content');
        if (content) content.classList.add('order-game-active');

        const pool = await _asegurarPoolListo(body);
        if (pool.length < 10) {
            _toast('No se pudo cargar el catálogo de estadios.', 'ph-warning-circle', 'danger');
            window.abrirSubHubDueloCapacidad();
            return;
        }

        if (typeof supabaseClient === 'undefined' || !supabaseClient) {
            _toast('No se pudo conectar al servidor de salas.', 'ph-warning-circle', 'danger');
            window.abrirSubHubDueloCapacidad();
            return;
        }

        try {
            const url = new URL(window.location.href);
            if (url.searchParams.has('cap_sala')) {
                window.history.replaceState({}, document.title, window.location.pathname);
            }
        } catch (_) {}

        const peerId = _obtenerPeerId();
        _estado.pool = pool;
        _estado.fase = 'lobby_priv';
        _estado.modo = 'privada';
        _estado.rol = 'guest';
        _estado.codigoPriv = codigo;
        _estado.salaId = 'PRIV_' + codigo;
        _estado.miNombre = _obtenerMiNick();
        _estado.miAvatar = _obtenerMiAvatar();
        _estado.miNivel = (typeof userStats !== 'undefined' && userStats.nivelActual) ? Number(userStats.nivelActual) : 0;

        const salaRemota = await _leerEstadoSalaPrivada(codigo);
        if (salaRemota) {
            if (salaRemota.estado === 'cancelada') {
                _resetearEstadoBase();
                _toast('El creador cerró esta sala privada.', 'ph-info', 'warning');
                window.abrirSubHubDueloCapacidad();
                return;
            }
            if (salaRemota.seed) _estado.seed = Number(salaRemota.seed);
            if (salaRemota.host_nombre) _estado.rivalNombre = salaRemota.host_nombre;
            if (salaRemota.host_avatar) _estado.rivalAvatar = salaRemota.host_avatar;
            if (salaRemota.host_nivel !== undefined) _estado.rivalNivel = Number(salaRemota.host_nivel);

            let creadaLocal = false;
            try { creadaLocal = Boolean(localStorage.getItem('ev_mi_cap_sala_' + codigo)); } catch (_) {}
            const cuentaId = (typeof obtenerIdNube === 'function') ? String(obtenerIdNube() || '') : '';
            _estado.soyCuentaHost = creadaLocal || Boolean(salaRemota.host_account_id && cuentaId && String(salaRemota.host_account_id) === cuentaId);

            await _guardarEstadoSalaPrivada(codigo, (prev) => {
                const base = prev || salaRemota;
                const invPrev = base && base.invitado;
                if (_estado.soyCuentaHost && invPrev && invPrev.id && invPrev.id !== peerId) return base;
                return {
                    ...base,
                    estado: 'jugando',
                    invitado: {
                        id: peerId,
                        nombre: _estado.miNombre,
                        avatar: _estado.miAvatar,
                        nivel: _estado.miNivel,
                        confirmado: false,
                        unido_en: new Date().toISOString()
                    }
                };
            });
        }

        body.innerHTML = `
        <div class="dc1v1-lobby-shell">
            <div class="dc1v1-lobby-card private">
                <div class="dc1v1-priv-top">
                    <div class="dc1v1-priv-brand">
                        <img src="cap-privada-gold.webp" alt="Sala Privada">
                        <div>
                            <strong>CONECTANDO A SALA #${_esc(codigo)}</strong>
                            <span class="dc1v1-code-badge">${_esc(_estado.rivalNombre || 'Rival')}</span>
                        </div>
                    </div>
                </div>
                <div id="dc1v1-priv-status" class="dc1v1-priv-status waiting">
                    <span class="dc1v1-priv-dot"></span> Sincronizando con el creador de la sala...
                </div>
                <button type="button" class="btn-3d secondary dc1v1-cancel-btn" onclick="cancelarDueloCapacidad1v1()">
                    <i class="ph-bold ph-x"></i> Cancelar
                </button>
            </div>
        </div>`;

        _conectarCanalSalaPrivada();
        _iniciarMonitorSalaPrivada();

        _estado.guestFailsafeTimer = setTimeout(() => {
            if (_estado.fase === 'lobby_priv' && _estado.rol === 'guest') {
                _toast('El creador de la sala no respondió a tiempo.', 'ph-warning-circle', 'danger');
                window.cancelarDueloCapacidad1v1(true);
            }
        }, 45000);
    };

    function _iniciarMonitorSalaPrivada() {
        if (_estado.privMonitorInterval) {
            clearInterval(_estado.privMonitorInterval);
            _estado.privMonitorInterval = null;
        }
        if (_estado.modo !== 'privada' || !_estado.codigoPriv) return;

        _estado.privMonitorInterval = setInterval(() => {
            if (_estado.fase !== 'lobby_priv' || _estado.modo !== 'privada' || !_estado.codigoPriv) {
                clearInterval(_estado.privMonitorInterval);
                _estado.privMonitorInterval = null;
                return;
            }
            _chequearSalaPrivadaEnNube();
        }, 1500);
    }

    async function _chequearSalaPrivadaEnNube() {
        if (_estado.checkingPrivSala || _estado.fase !== 'lobby_priv' || !_estado.codigoPriv) return;
        _estado.checkingPrivSala = true;
        try {
            const sala = await _leerEstadoSalaPrivada(_estado.codigoPriv);
            if (!sala) return;
            const peerId = _obtenerPeerId();

            if (_estado.rol === 'host') {
                if (sala.host_id && sala.host_id !== peerId) {
                    window.cancelarDueloCapacidad1v1(true);
                    return;
                }
                if (sala.invitado && sala.invitado.id && sala.invitado.id !== peerId) {
                    _estado.rivalNombre = sala.invitado.nombre || 'Rival';
                    _estado.rivalAvatar = sala.invitado.avatar || '4.webp';
                    _actualizarEstadoLobbyPrivado(`${_estado.rivalNombre} se unió. Iniciando duelo...`, 'connected');
                    _emitirHostDatosSala();
                    const unidoHaceMs = sala.invitado.unido_en ? (Date.now() - new Date(sala.invitado.unido_en).getTime()) : 2000;
                    if (sala.invitado.confirmado || unidoHaceMs >= 1200) {
                        _arrancarComoHost();
                    }
                }
            } else if (_estado.rol === 'guest') {
                if (sala.estado === 'cancelada') {
                    _toast('El creador cerró esta sala privada.', 'ph-info', 'warning');
                    window.cancelarDueloCapacidad1v1(true);
                    return;
                }
                if (sala.seed && !_estado.seed) _estado.seed = Number(sala.seed);
                if (sala.host_nombre) _estado.rivalNombre = sala.host_nombre;
                if (sala.host_avatar) _estado.rivalAvatar = sala.host_avatar;
                if (sala.host_en_curso && _estado.seed) {
                    _estado.hostAckRecibido = true;
                    _arrancarComoInvitado();
                }
            }
        } finally {
            _estado.checkingPrivSala = false;
        }
    }

    function _emitirHostDatosSala() {
        if (!_estado.salaChannel) return;
        try {
            _estado.salaChannel.send({
                type: 'broadcast',
                event: 'host_datos_partida',
                payload: {
                    id: _obtenerPeerId(),
                    nombre: _estado.miNombre,
                    avatar: _estado.miAvatar,
                    nivel: _estado.miNivel,
                    seed: _estado.seed
                }
            });
        } catch (_) {}
    }

    function _emitirHostAckInicio() {
        if (!_estado.salaChannel) return;
        const payload = {
            id: _obtenerPeerId(),
            nombre: _estado.miNombre,
            avatar: _estado.miAvatar,
            nivel: _estado.miNivel,
            seed: _estado.seed
        };
        const enviar = () => {
            if (!_estado.salaChannel) return;
            try { _estado.salaChannel.send({ type: 'broadcast', event: 'host_ack_inicio', payload }); } catch (_) {}
        };
        enviar();
        setTimeout(enviar, 220);
        setTimeout(enviar, 600);
    }

    function _arrancarComoHost() {
        if (_estado.rol !== 'host') return;
        _emitirHostAckInicio();
        if (_estado.fase === 'playing' || _estado.fase === 'reveal' || _estado.fase === 'ended') return;
        if (_estado.modo === 'privada' && _estado.codigoPriv) {
            _guardarEstadoSalaPrivada(_estado.codigoPriv, (prev) => ({
                ...(prev || {}),
                estado: 'jugando',
                host_en_curso: true
            }));
        }
        _iniciarPartidaActiva();
    }

    function _arrancarComoInvitado() {
        if (_estado.rol !== 'guest' || !_estado.seed) return;
        if (_estado.fase === 'playing' || _estado.fase === 'reveal' || _estado.fase === 'ended') return;
        _iniciarPartidaActiva();
    }

    function _entrarSalaEnVivo(cfg) {
        _limpiarTimersYCanales({ notificarAbandono: false });
        _estado.modo = cfg.modo;
        _estado.rol = cfg.rol;
        _estado.salaId = cfg.salaId;
        _estado.seed = Number(cfg.seed);
        _estado.rivalNombre = cfg.rivalNombre || 'Rival';
        _estado.rivalAvatar = cfg.rivalAvatar || '12.webp';
        _estado.rivalNivel = cfg.rivalNivel !== undefined ? Number(cfg.rivalNivel) : 99;
        _estado.miNivel = (typeof userStats !== 'undefined' && userStats.nivelActual) ? Number(userStats.nivelActual) : 0;
        _estado.fase = 'lobby_priv';
        _conectarCanalSalaPrivada();
    }

    function _conectarCanalSalaPrivada(opts = {}) {
        const { reconexion = false, reemplazarHostAnterior = false } = opts;
        if (typeof supabaseClient === 'undefined' || !supabaseClient || !_estado.salaId) return;

        const idRed = _obtenerPeerId();
        if (_estado.handshakeInterval) { clearInterval(_estado.handshakeInterval); _estado.handshakeInterval = null; }
        if (_estado.reconnectTimer) { clearTimeout(_estado.reconnectTimer); _estado.reconnectTimer = null; }

        if (_estado.salaChannel) {
            const viejo = _estado.salaChannel;
            _estado.salaChannel = null;
            try { supabaseClient.removeChannel(viejo); } catch (_) {}
        }

        const canal = supabaseClient.channel('sala_cap_' + _estado.salaId, {
            config: {
                broadcast: { self: false },
                presence: { key: idRed }
            }
        });
        _estado.salaChannel = canal;

        const revisarPresence = () => {
            if (canal !== _estado.salaChannel) return;
            let st = {};
            try { st = canal.presenceState ? canal.presenceState() : {}; } catch (_) {}
            const peers = [];
            Object.keys(st || {}).forEach(k => {
                (st[k] || []).forEach(p => { if (p && p.id && p.id !== idRed) peers.push(p); });
            });
            if (_estado.fase === 'lobby_priv') {
                if (_estado.rol === 'host') {
                    const inv = peers.find(p => p.rol === 'guest') || peers[0];
                    if (inv) {
                        if (inv.nombre) _estado.rivalNombre = inv.nombre;
                        if (inv.avatar) _estado.rivalAvatar = inv.avatar;
                        _emitirHostDatosSala();
                        _arrancarComoHost();
                    }
                } else if (_estado.rol === 'guest') {
                    const host = peers.find(p => p.rol === 'host') || peers[0];
                    if (host) {
                        if (host.nombre) _estado.rivalNombre = host.nombre;
                        if (host.avatar) _estado.rivalAvatar = host.avatar;
                        if (host.seed && !_estado.seed) _estado.seed = Number(host.seed);
                    }
                }
            }
        };

        canal
            .on('presence', { event: 'sync' }, revisarPresence)
            .on('presence', { event: 'join' }, ({ newPresences }) => {
                if (canal !== _estado.salaChannel) return;
                if (Array.isArray(newPresences) && newPresences.some(p => p && p.id && p.id !== idRed)) {
                    if (_estado.abandonoGraceTimer) { clearTimeout(_estado.abandonoGraceTimer); _estado.abandonoGraceTimer = null; }
                }
                revisarPresence();
            })
            .on('presence', { event: 'leave' }, ({ leftPresences }) => {
                if (canal !== _estado.salaChannel) return;
                const yaDecidido = (_estado.fase === 'reveal' && _estado.ronda >= TOTAL_RONDAS && _estado.miScore !== _estado.rivalScore);
                if ((_estado.fase !== 'playing' && _estado.fase !== 'reveal') || yaDecidido || _estado.modo === 'bot') return;
                const rivalSeFue = Array.isArray(leftPresences) && leftPresences.some(p => p && p.id && p.id !== idRed);
                if (!rivalSeFue) return;

                if (_estado.abandonoGraceTimer) clearTimeout(_estado.abandonoGraceTimer);
                _estado.abandonoGraceTimer = setTimeout(() => {
                    _estado.abandonoGraceTimer = null;
                    const yaDecididoNow = (_estado.fase === 'reveal' && _estado.ronda >= TOTAL_RONDAS && _estado.miScore !== _estado.rivalScore);
                    if ((_estado.fase !== 'playing' && _estado.fase !== 'reveal') || yaDecididoNow || _estado.modo === 'bot' || canal !== _estado.salaChannel) return;
                    let rivalPresente = false;
                    try {
                        const st = canal.presenceState ? canal.presenceState() : {};
                        Object.keys(st || {}).forEach(k => {
                            (st[k] || []).forEach(p => { if (p && p.id && p.id !== idRed) rivalPresente = true; });
                        });
                    } catch (_) {}
                    if (!rivalPresente) {
                        _manejarAbandonoRival();
                    }
                }, GRACIA_ABANDONO_MS);
            })
            .on('broadcast', { event: 'host_reemplazado' }, (res) => {
                const data = (res && res.payload) ? res.payload : (res || {});
                if (data && data.nuevo_host_id && data.nuevo_host_id !== idRed && _estado.rol === 'host' && _estado.fase === 'lobby_priv') {
                    window.cancelarDueloCapacidad1v1(true);
                }
            })
            .on('broadcast', { event: 'invitado_unido' }, (res) => {
                const data = (res && res.payload) ? res.payload : (res || {});
                if (!data || data.id === idRed || _estado.rol !== 'host') return;
                if (data.nombre) _estado.rivalNombre = data.nombre;
                if (data.avatar) _estado.rivalAvatar = data.avatar;
                if (data.nivel !== undefined) _estado.rivalNivel = Number(data.nivel);
                _actualizarEstadoLobbyPrivado(`${_estado.rivalNombre} se unió. Sincronizando...`, 'connected');
                _emitirHostDatosSala();
                if (_estado.fase === 'playing' || _estado.fase === 'reveal') {
                    _emitirHostAckInicio();
                }
            })
            .on('broadcast', { event: 'host_datos_partida' }, (res) => {
                const data = (res && res.payload) ? res.payload : (res || {});
                if (!data || data.id === idRed || _estado.rol !== 'guest') return;
                if (data.nombre) _estado.rivalNombre = data.nombre;
                if (data.avatar) _estado.rivalAvatar = data.avatar;
                if (data.nivel !== undefined) _estado.rivalNivel = Number(data.nivel);
                if (data.seed) _estado.seed = Number(data.seed);
                _estado.guestConfirmEnviada = true;
                try {
                    canal.send({
                        type: 'broadcast',
                        event: 'partida_confirmada',
                        payload: { id: idRed, nombre: _estado.miNombre, avatar: _estado.miAvatar, nivel: _estado.miNivel }
                    });
                } catch (_) {}
                if (_estado.modo === 'privada' && _estado.codigoPriv) {
                    _guardarEstadoSalaPrivada(_estado.codigoPriv, (prev) => ({
                        ...(prev || {}),
                        invitado: {
                            ...((prev && prev.invitado) || {}),
                            id: idRed,
                            nombre: _estado.miNombre,
                            avatar: _estado.miAvatar,
                            nivel: _estado.miNivel,
                            confirmado: true
                        }
                    }));
                }
            })
            .on('broadcast', { event: 'partida_confirmada' }, (res) => {
                const data = (res && res.payload) ? res.payload : (res || {});
                if (!data || data.id === idRed || _estado.rol !== 'host') return;
                if (data.nombre) _estado.rivalNombre = data.nombre;
                if (data.avatar) _estado.rivalAvatar = data.avatar;
                if (data.nivel !== undefined) _estado.rivalNivel = Number(data.nivel);
                _arrancarComoHost();
            })
            .on('broadcast', { event: 'host_ack_inicio' }, (res) => {
                const data = (res && res.payload) ? res.payload : (res || {});
                if (!data || data.id === idRed || _estado.rol !== 'guest') return;
                if (data.nombre) _estado.rivalNombre = data.nombre;
                if (data.avatar) _estado.rivalAvatar = data.avatar;
                if (data.nivel !== undefined) _estado.rivalNivel = Number(data.nivel);
                if (data.seed) _estado.seed = Number(data.seed);
                _estado.hostAckRecibido = true;
                _arrancarComoInvitado();
            })
            .on('broadcast', { event: 'dc1v1_evento' }, (res) => {
                const data = (res && res.payload) ? res.payload : (res || {});
                if (!data || data.id === idRed) return;
                if (_estado.abandonoGraceTimer) { clearTimeout(_estado.abandonoGraceTimer); _estado.abandonoGraceTimer = null; }
                _procesarEventoRival(data);
            })
            .subscribe((status) => {
                if (canal !== _estado.salaChannel) return;
                if (status === 'SUBSCRIBED') {
                    try {
                        canal.track({
                            id: idRed,
                            rol: _estado.rol,
                            nombre: _estado.miNombre,
                            avatar: _estado.miAvatar,
                            seed: _estado.seed,
                            en_curso: (_estado.fase === 'playing' || _estado.fase === 'reveal')
                        });
                    } catch (_) {}

                    if (reemplazarHostAnterior && _estado.rol === 'host') {
                        try { canal.send({ type: 'broadcast', event: 'host_reemplazado', payload: { nuevo_host_id: idRed } }); } catch (_) {}
                    }

                    if (_estado.fase === 'lobby_priv') {
                        if (_estado.rol === 'guest') {
                            const pingGuest = () => {
                                if (canal !== _estado.salaChannel || _estado.fase !== 'lobby_priv') return;
                                try {
                                    canal.send({
                                        type: 'broadcast',
                                        event: 'invitado_unido',
                                        payload: { id: idRed, nombre: _estado.miNombre, avatar: _estado.miAvatar }
                                    });
                                } catch (_) {}
                            };
                            pingGuest();
                            _estado.handshakeInterval = setInterval(pingGuest, 450);
                        } else if (_estado.rol === 'host') {
                            const pingHost = () => {
                                if (canal !== _estado.salaChannel || _estado.fase !== 'lobby_priv') return;
                                _emitirHostDatosSala();
                            };
                            pingHost();
                            _estado.handshakeInterval = setInterval(pingHost, 450);
                        }
                    }
                    revisarPresence();
                } else if ((status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') && _estado.salaId && _estado.modo !== 'bot' && _estado.fase !== 'idle' && _estado.fase !== 'ended') {
                    if (!_estado.reconnectTimer) {
                        _estado.reconnectTimer = setTimeout(() => {
                            _estado.reconnectTimer = null;
                            if (_estado.salaId && _estado.modo !== 'bot' && _estado.fase !== 'idle' && _estado.fase !== 'ended') {
                                _conectarCanalSalaPrivada({ reconexion: true });
                            }
                        }, 1200);
                    }
                }
            });
    }

    // ========================================================
    // PARTIDA EN VIVO: 7 RONDAS + REVELADO SINCRONIZADO + MUERTE SÚBITA
    // ========================================================
    function _iniciarPartidaActiva() {
        if (_estado.handshakeInterval) { clearInterval(_estado.handshakeInterval); _estado.handshakeInterval = null; }
        if (_estado.privMonitorInterval) { clearInterval(_estado.privMonitorInterval); _estado.privMonitorInterval = null; }
        if (_estado.guestFailsafeTimer) { clearTimeout(_estado.guestFailsafeTimer); _estado.guestFailsafeTimer = null; }
        if (_estado.botFallbackTimer) { clearTimeout(_estado.botFallbackTimer); _estado.botFallbackTimer = null; }

        _estado.ronda = 1;
        _estado.esMuerteSubita = false;
        _estado.miScore = 0;
        _estado.rivalScore = 0;
        _estado.rivalNivel = 99;
        _estado.historial = [];
        _estado.bufferRespuestas = {};
        _estado.partidaIniciadaEn = Date.now();
        _sonido('silbato');
        _lanzarRonda();
    }

    function _lanzarRonda() {
        if (_estado.rondaTimerInterval) { clearInterval(_estado.rondaTimerInterval); _estado.rondaTimerInterval = null; }
        if (_estado.revealTimer) { clearTimeout(_estado.revealTimer); _estado.revealTimer = null; }
        if (_estado.botRespuestaTimer) { clearTimeout(_estado.botRespuestaTimer); _estado.botRespuestaTimer = null; }

        const [izq, der] = _obtenerParParaRonda(_estado.pool, _estado.seed, _estado.ronda);
        _estado.izq = izq;
        _estado.der = der;
        _estado.fase = 'playing';
        _estado.tiempoRestante = TIEMPO_RONDA_SEG;
        _estado.miRespuesta = null;
        _estado.rivalRespuesta = null;
        _estado.rondaIniciadaEn = Date.now();

        if (_estado.bufferRespuestas[_estado.ronda]) {
            _estado.rivalRespuesta = _estado.bufferRespuestas[_estado.ronda];
            delete _estado.bufferRespuestas[_estado.ronda];
        }

        _renderArena1v1();

        if (_estado.modo === 'bot' && !_estado.rivalRespuesta) {
            const delayBotMs = Math.round(2500 + Math.random() * 4000);
            _estado.botRespuestaTimer = setTimeout(() => {
                _estado.botRespuestaTimer = null;
                if (_estado.fase !== 'playing' || _estado.rivalRespuesta) return;
                const ganadorLado = _estado.izq.cap >= _estado.der.cap ? 'left' : 'right';
                const acierta = Math.random() < 0.72;
                const ladoBot = acierta ? ganadorLado : (ganadorLado === 'left' ? 'right' : 'left');
                _estado.rivalRespuesta = {
                    ronda: _estado.ronda,
                    lado: ladoBot,
                    tiempoMs: delayBotMs,
                    acierto: acierta
                };
                if (_estado.miRespuesta) {
                    _resolverRondaSincronizada();
                } else {
                    _actualizarEstadoRivalHeader();
                }
            }, delayBotMs);
        }

        _estado.rondaTimerInterval = setInterval(() => {
            if (_estado.fase !== 'playing') {
                clearInterval(_estado.rondaTimerInterval);
                _estado.rondaTimerInterval = null;
                return;
            }
            _estado.tiempoRestante = Math.max(0, _estado.tiempoRestante - 1);
            const timerEl = document.getElementById('dc1v1-round-timer');
            const timerWrap = document.getElementById('dc1v1-timer-pill');
            if (timerEl) timerEl.textContent = `${_estado.tiempoRestante}s`;
            if (timerWrap) timerWrap.classList.toggle('urgent', _estado.tiempoRestante <= 3);

            if (_estado.tiempoRestante <= 3 && _estado.tiempoRestante > 0) {
                _sonido('reloj');
            }
            if (_estado.tiempoRestante <= 0) {
                clearInterval(_estado.rondaTimerInterval);
                _estado.rondaTimerInterval = null;
                _resolverRondaSincronizada();
            }
        }, 1000);
    }

    window.responderDueloCapacidad1v1 = function (lado) {
        if (_estado.fase !== 'playing' || _estado.miRespuesta || !_estado.izq || !_estado.der) return;
        const ganadorLado = _estado.izq.cap >= _estado.der.cap ? 'left' : 'right';
        const acierto = (lado === ganadorLado) || (_estado.izq.cap === _estado.der.cap);
        const tiempoMs = Math.max(150, Date.now() - _estado.rondaIniciadaEn);

        _estado.miRespuesta = {
            ronda: _estado.ronda,
            lado,
            tiempoMs,
            acierto
        };

        _sonido('click');

        if (_estado.salaChannel && _estado.modo !== 'bot') {
            try {
                _estado.salaChannel.send({
                    type: 'broadcast',
                    event: 'dc1v1_evento',
                    payload: {
                        tipo: 'respuesta',
                        id: _obtenerPeerId(),
                        ronda: _estado.ronda,
                        lado,
                        tiempoMs,
                        acierto
                    }
                });
            } catch (_) {}
        }

        if (_estado.rivalRespuesta) {
            _resolverRondaSincronizada();
        } else {
            _renderArena1v1();
        }
    };

    function _procesarEventoRival(data) {
        if (data.tipo === 'abandono') {
            const yaDecidido = (_estado.fase === 'reveal' && _estado.ronda >= TOTAL_RONDAS && _estado.miScore !== _estado.rivalScore);
            if ((_estado.fase === 'playing' || _estado.fase === 'reveal') && !yaDecidido) {
                _manejarAbandonoRival();
            }
            return;
        }
        if (data.tipo === 'respuesta') {
            const rondaMsg = Number(data.ronda || 0);
            if (!rondaMsg) return;
            if (rondaMsg > _estado.ronda) {
                _estado.bufferRespuestas[rondaMsg] = data;
                return;
            }
            if (rondaMsg !== _estado.ronda || _estado.rivalRespuesta) return;

            _estado.rivalRespuesta = {
                ronda: rondaMsg,
                lado: data.lado || null,
                tiempoMs: Number(data.tiempoMs || 0),
                acierto: Boolean(data.acierto)
            };

            if (_estado.fase === 'playing') {
                if (_estado.miRespuesta) {
                    _resolverRondaSincronizada();
                } else {
                    _actualizarEstadoRivalHeader();
                }
            }
        }
    }

    function _actualizarEstadoRivalHeader() {
        const el = document.getElementById('dc1v1-rival-status');
        if (!el) return;
        if (_estado.rivalRespuesta) {
            el.className = 'dc1v1-p-status ready';
            el.innerHTML = `<i class="ph-bold ph-check"></i> Respondió`;
        } else {
            el.className = 'dc1v1-p-status thinking';
            el.innerHTML = `<i class="ph-bold ph-dots-three"></i> Pensando...`;
        }
    }

    function _resolverRondaSincronizada() {
        if (_estado.fase !== 'playing') return;
        _estado.fase = 'reveal';

        if (_estado.rondaTimerInterval) { clearInterval(_estado.rondaTimerInterval); _estado.rondaTimerInterval = null; }
        if (_estado.botRespuestaTimer) { clearTimeout(_estado.botRespuestaTimer); _estado.botRespuestaTimer = null; }

        if (!_estado.miRespuesta) {
            _estado.miRespuesta = { ronda: _estado.ronda, lado: null, tiempoMs: TIEMPO_RONDA_SEG * 1000, acierto: false };
        }
        if (!_estado.rivalRespuesta) {
            _estado.rivalRespuesta = { ronda: _estado.ronda, lado: null, tiempoMs: TIEMPO_RONDA_SEG * 1000, acierto: false };
        }

        const miAcierto = Boolean(_estado.miRespuesta.acierto);
        const rivalAcierto = Boolean(_estado.rivalRespuesta.acierto);
        if (miAcierto) _estado.miScore += 1;
        if (rivalAcierto) _estado.rivalScore += 1;

        _sonido(miAcierto ? 'acierto' : 'reloj');

        _estado.historial.push({
            ronda: _estado.ronda,
            esMuerteSubita: _estado.esMuerteSubita,
            izq: _estado.izq,
            der: _estado.der,
            miLado: _estado.miRespuesta.lado,
            miAcierto,
            rivalAcierto
        });

        _renderArena1v1();

        _estado.revealTimer = setTimeout(() => {
            _estado.revealTimer = null;
            if (_estado.fase !== 'reveal') return;

            if (_estado.ronda < TOTAL_RONDAS) {
                _estado.ronda += 1;
                _lanzarRonda();
                return;
            }

            if (_estado.miScore !== _estado.rivalScore) {
                _finalizarPartida();
            } else {
                const primeraVezMs = !_estado.esMuerteSubita;
                _estado.esMuerteSubita = true;
                _estado.ronda += 1;
                if (primeraVezMs) {
                    _toast(`Empate en ${_estado.miScore}. Comienza la Muerte Súbita.`, 'ph-lightning', 'warning');
                }
                _lanzarRonda();
            }
        }, REVEAL_PAUSA_MS);
    }

    function _renderArena1v1() {
        const body = document.getElementById('order-modal-body');
        if (!body || !_estado.izq || !_estado.der) return;

        const enReveal = (_estado.fase === 'reveal');
        const ganador = _estado.izq.cap >= _estado.der.cap ? 'left' : 'right';
        const maxCap = Math.max(_estado.izq.cap, _estado.der.cap, 1);
        const pctIzq = Math.min(100, Math.round((_estado.izq.cap / maxCap) * 100));
        const pctDer = Math.min(100, Math.round((_estado.der.cap / maxCap) * 100));

        const miStatusHtml = enReveal
            ? (_estado.miRespuesta && _estado.miRespuesta.acierto
                ? `<span class="dc1v1-p-status ok"><i class="ph-bold ph-check"></i> +1 pto</span>`
                : `<span class="dc1v1-p-status fail"><i class="ph-bold ph-x"></i> Falló</span>`)
            : (_estado.miRespuesta
                ? `<span class="dc1v1-p-status ready"><i class="ph-bold ph-lock-simple"></i> Elegido</span>`
                : `<span class="dc1v1-p-status thinking"><i class="ph-bold ph-hand-pointing"></i> Tu turno</span>`);

        const rivalStatusHtml = enReveal
            ? (_estado.rivalRespuesta && _estado.rivalRespuesta.acierto
                ? `<span class="dc1v1-p-status ok"><i class="ph-bold ph-check"></i> +1 pto</span>`
                : `<span class="dc1v1-p-status fail"><i class="ph-bold ph-x"></i> Falló</span>`)
            : (_estado.rivalRespuesta
                ? `<span id="dc1v1-rival-status" class="dc1v1-p-status ready"><i class="ph-bold ph-check"></i> Respondió</span>`
                : `<span id="dc1v1-rival-status" class="dc1v1-p-status thinking"><i class="ph-bold ph-dots-three"></i> Pensando...</span>`);

        const rondaTexto = _estado.esMuerteSubita
            ? `MUERTE SÚBITA · R${_estado.ronda}`
            : `RONDA ${_estado.ronda} / ${TOTAL_RONDAS}`;

        const renderCard = (st, lado, pct) => {
            const esGanador = enReveal && ganador === lado;
            const esMiPick = _estado.miRespuesta && _estado.miRespuesta.lado === lado;
            let cls = '';
            if (enReveal) {
                if (esGanador) cls = 'ok';
                else if (esMiPick && !(_estado.miRespuesta && _estado.miRespuesta.acierto)) cls = 'fail';
                else cls = 'dim';
            } else if (esMiPick) {
                cls = 'dc1v1-picked';
            }

            const bg = st.thumb
                ? `<img src="${_esc(st.thumb)}" data-hq="${_esc(st.thumbHq || '')}" data-mq="${_esc(st.thumbMq || '')}" class="dc-card-bg" alt="" referrerpolicy="no-referrer" onload="if(typeof _dcThumbCheck==='function')_dcThumbCheck(this)" onerror="if(typeof _dcThumbFallback==='function'){_dcThumbFallback(this)}else{this.remove()}">`
                : '';
            const logo = st.escudo ? `<img src="${_esc(st.escudo)}" class="dc-club-logo" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : '';
            const disabledAttr = (_estado.fase !== 'playing' || _estado.miRespuesta) ? 'disabled' : '';

            let capArea = '';
            if (enReveal) {
                capArea = `
                <div class="dc-cap-box">
                    <div class="dc-cap-val ${esGanador ? 'ok' : (esMiPick ? 'fail' : '')}">${st.cap.toLocaleString('es-AR')}</div>
                    <div class="dc-cap-sub">${esGanador ? 'Mayor capacidad' : 'Espectadores'}</div>
                    <div class="dc-bar"><div class="dc-bar-fill ${esGanador ? 'ok' : (esMiPick ? 'fail' : '')}" style="width:${pct}%;"></div></div>
                </div>`;
            } else if (esMiPick) {
                capArea = `<div class="dc-pick-cta dc1v1-cta-locked"><i class="ph-bold ph-check-circle"></i> Tu elección · Esperando rival...</div>`;
            } else {
                capArea = `<div class="dc-pick-cta"><i class="ph-bold ph-hand-pointing"></i> Elegir como más grande</div>`;
            }

            return `
            <button type="button" class="dc-card interactive ${cls}" ${disabledAttr} onclick="responderDueloCapacidad1v1('${lado}')">
                ${bg}
                <div class="dc-card-scrim"></div>
                <div class="dc-card-inner">
                    <div class="dc-card-top">
                        ${logo}
                        <div class="dc-meta"><span>${_esc(st.pais)} · ${_esc(st.club)}</span><h3>${_esc(st.estadio)}</h3></div>
                    </div>
                    ${capArea}
                </div>
            </button>`;
        };

        let footerHtml = '';
        if (enReveal) {
            const diff = Math.abs(_estado.der.cap - _estado.izq.cap).toLocaleString('es-AR');
            const miOk = _estado.miRespuesta && _estado.miRespuesta.acierto;
            const rivOk = _estado.rivalRespuesta && _estado.rivalRespuesta.acierto;
            footerHtml = `
            <div class="dc1v1-reveal-bar ${miOk ? 'ok' : 'fail'}">
                <span><i class="ph-bold ${miOk ? 'ph-check-circle' : 'ph-x-circle'}"></i> Vos: <b>${miOk ? 'Acertaste' : (_estado.miRespuesta.lado ? 'Fallaste' : 'Sin tiempo')}</b></span>
                <span class="dc1v1-diff-sep">Diferencia: ${diff} esp.</span>
                <span><i class="ph-bold ${rivOk ? 'ph-check-circle' : 'ph-x-circle'}"></i> ${_esc(_estado.rivalNombre)}: <b>${rivOk ? 'Acertó' : (_estado.rivalRespuesta.lado ? 'Falló' : 'Sin tiempo')}</b></span>
            </div>`;
        } else if (_estado.miRespuesta) {
            footerHtml = `<div class="dc-prompt-bar"><i class="ph-bold ph-hourglass-medium"></i> Elección bloqueada · Esperando a <b>${_esc(_estado.rivalNombre)}</b></div>`;
        } else {
            footerHtml = `<div class="dc-prompt-bar dc1v1-prompt-bar"><i class="ph-duotone ph-scales"></i> <span>Tocá el estadio con <b>mayor capacidad</b> antes que termine el reloj</span></div>`;
        }

        const vsContent = enReveal
            ? ((_estado.miRespuesta && _estado.miRespuesta.acierto) ? '<i class="ph-bold ph-check"></i>' : '<i class="ph-bold ph-x"></i>')
            : 'VS';
        const vsClass = enReveal ? ((_estado.miRespuesta && _estado.miRespuesta.acierto) ? 'ok' : 'fail') : '';

        body.innerHTML = `
        <div class="dc-shell dc1v1-shell">
            <div class="dc-topbar dc1v1-topbar">
                <button type="button" class="dc-back-btn" onclick="cancelarDueloCapacidad1v1()">
                    <i class="ph-bold ph-sign-out"></i> Salir
                </button>
                <span class="dc1v1-mode-pill">${_estado.modo === 'privada' ? `SALA #${_esc(_estado.codigoPriv)}` : '1 VS 1 EN VIVO'}</span>
            </div>

            <div class="dc1v1-scoreboard ${_estado.esMuerteSubita ? 'sudden-death' : ''}">
                <div class="dc1v1-player-col user">
                    <div class="dc1v1-player-id">
                        ${_obtenerAvatarHtml(_estado.miNombre, _estado.miAvatar, true)}
                        <div class="dc1v1-player-meta">
                            <span class="dc1v1-p-name" data-no-i18n="true">${_esc(_estado.miNombre)}</span>
                            ${miStatusHtml}
                        </div>
                    </div>
                    <strong class="dc1v1-p-score">${_estado.miScore}</strong>
                </div>

                <div class="dc1v1-center-col">
                    <span class="dc1v1-round-pill ${_estado.esMuerteSubita ? 'sd' : ''}">${rondaTexto}</span>
                    <span id="dc1v1-timer-pill" class="dc1v1-timer-pill ${(!enReveal && _estado.tiempoRestante <= 3) ? 'urgent' : ''}">
                        <i class="ph-bold ph-timer"></i>
                        <strong id="dc1v1-round-timer">${enReveal ? '0s' : `${_estado.tiempoRestante}s`}</strong>
                    </span>
                </div>

                <div class="dc1v1-player-col rival">
                    <strong class="dc1v1-p-score">${_estado.rivalScore}</strong>
                    <div class="dc1v1-player-id">
                        <div class="dc1v1-player-meta right">
                            <span class="dc1v1-p-name" data-no-i18n="true">${_esc(_estado.rivalNombre)}</span>
                            ${rivalStatusHtml}
                        </div>
                        ${_obtenerAvatarHtml(_estado.rivalNombre, _estado.rivalAvatar, false)}
                    </div>
                </div>
            </div>

            <div class="dc-arena">
                ${renderCard(_estado.izq, 'left', pctIzq)}
                <div class="dc-vs-badge ${vsClass}">${vsContent}</div>
                ${renderCard(_estado.der, 'right', pctDer)}
            </div>

            ${footerHtml}
        </div>`;
    }

    function _manejarAbandonoRival() {
        if (_estado.fase !== 'playing' && _estado.fase !== 'reveal') return;
        _toast('Victoria por abandono: tu rival salió de la partida.', 'ph-trophy', 'success');
        _finalizarPartida({ porAbandono: true });
    }

    function _finalizarPartida(opts = {}) {
        const { porAbandono = false } = opts;
        if (_estado.fase === 'ended') return;

        _limpiarTimersYCanales({ notificarAbandono: false });
        _estado.fase = 'ended';

        const gano = porAbandono || (_estado.miScore > _estado.rivalScore);
        const xpGanada = gano ? 350 : 120;

        if (typeof userStats !== 'undefined') {
            userStats.dueloCap1v1Jugadas = (Number(userStats.dueloCap1v1Jugadas) || 0) + 1;
            if (gano) {
                userStats.dueloCap1v1Ganadas = (Number(userStats.dueloCap1v1Ganadas) || 0) + 1;
            }
            if (typeof registrarProgresoMision === 'function') {
                try { registrarProgresoMision('capacidad_desafio', 1); } catch (_) {}
            }
            if (typeof agregarXP === 'function') {
                agregarXP(xpGanada);
            } else if (typeof guardarStats === 'function') {
                guardarStats();
            }
        }

        _sonido(gano ? 'victoria' : 'reloj');
        _renderPantallaFinal({ gano, porAbandono, xpGanada });

        if (gano && typeof lanzarConfetti === 'function') {
            const target = document.getElementById('order-modal-body') || document.getElementById('order-modal');
            setTimeout(() => { try { lanzarConfetti(target); } catch (_) {} }, 220);
        }
    }

    function _renderPantallaFinal({ gano, porAbandono, xpGanada }) {
        const body = document.getElementById('order-modal-body');
        if (!body) return;

        const titulo = porAbandono
            ? 'VICTORIA POR ABANDONO'
            : (gano ? 'VICTORIA EN EL 1 VS 1' : 'DERROTA EN EL DUELO');

        const totalJugadas = _estado.historial.length;
        const sub = porAbandono
            ? `${_esc(_estado.rivalNombre)} abandonó el encuentro antes de tiempo.`
            : (_estado.esMuerteSubita
                ? `Definido en Muerte Súbita (Ronda ${_estado.ronda}).`
                : `Resultado final tras ${totalJugadas} rondas.`);

        const modeTag = _estado.modo === 'privada'
            ? `SALA #${_esc(_estado.codigoPriv)}`
            : '1 VS 1 EN VIVO';

        const pctPrecision = totalJugadas > 0 ? Math.round((_estado.miScore / totalJugadas) * 100) : 0;

        let filasHtml = '';
        _estado.historial.forEach(item => {
            const mayor = item.izq.cap >= item.der.cap ? item.izq : item.der;
            const menor = item.izq.cap >= item.der.cap ? item.der : item.izq;
            const crest = mayor.escudo
                ? `<img src="${_esc(mayor.escudo)}" class="dc1v1-end-crest" alt="" referrerpolicy="no-referrer" onerror="this.remove()">`
                : '';
            filasHtml += `
            <div class="dc1v1-end-row ${item.miAcierto ? 'ok' : 'fail'}">
                <span class="dc1v1-end-rbadge ${item.esMuerteSubita ? 'sd' : ''}">${item.esMuerteSubita ? `MS · R${item.ronda}` : `R${item.ronda}`}</span>
                ${crest}
                <div class="dc1v1-end-matchup">
                    <strong>${_esc(mayor.estadio)} <em>${mayor.cap.toLocaleString('es-AR')}</em></strong>
                    <span>vs ${_esc(menor.estadio)} (${menor.cap.toLocaleString('es-AR')})</span>
                </div>
                <div class="dc1v1-end-picks">
                    <span class="dc1v1-pick-dot ${item.miAcierto ? 'ok' : 'fail'}" title="Vos"><i class="ph-bold ${item.miAcierto ? 'ph-check' : 'ph-x'}"></i></span>
                    <span class="dc1v1-pick-dot ${item.rivalAcierto ? 'ok' : 'fail'}" title="${_esc(_estado.rivalNombre)}"><i class="ph-bold ${item.rivalAcierto ? 'ph-check' : 'ph-x'}"></i></span>
                </div>
            </div>`;
        });

        const btnPrincipal = _estado.modo === 'privada'
            ? `<button type="button" class="btn-3d dc1v1-btn-gold-cta" onclick="if(typeof detenerConfetti==='function')detenerConfetti(); crearSalaPrivadaDueloCapacidad1v1()" style="flex:1;"><i class="ph-bold ph-arrows-clockwise"></i> Nueva Sala</button>`
            : `<button type="button" class="btn-3d dc1v1-btn-gold-cta" onclick="if(typeof detenerConfetti==='function')detenerConfetti(); iniciarMatchmakingDueloCapacidad1v1()" style="flex:1;"><i class="ph-bold ph-arrows-clockwise"></i> Nuevo 1 vs 1</button>`;

        const tieneResumen = Boolean(filasHtml);

        body.innerHTML = `
        <div class="dc1v1-end-shell ${tieneResumen ? 'has-summary' : 'compact'}">
            <div class="dc1v1-end-grid ${tieneResumen ? '' : 'single'}">
                <div class="dc1v1-end-left">
                    <div class="dc1v1-end-hero ${gano ? 'win' : 'loss'}">
                        <span class="dc1v1-end-mode-pill">${modeTag}</span>
                        <img src="${gano ? 'medalla-oro.webp' : 'cap-1v1-gold.webp'}" alt="Resultado" class="dc1v1-end-medal">
                        <h2>${titulo}</h2>
                        <p>${sub}</p>
                    </div>

                    <div class="dc1v1-end-board">
                        <div class="dc1v1-end-player ${gano ? 'winner' : ''}">
                            ${_obtenerAvatarHtml(_estado.miNombre, _estado.miAvatar, true)}
                            <span data-no-i18n="true">${_esc(_estado.miNombre)}</span>
                            <strong class="${gano ? 'win' : ''}">${_estado.miScore}</strong>
                        </div>
                        <div class="dc1v1-end-vs">
                            <span>VS</span>
                            <em class="dc1v1-xp-pill">+${xpGanada} XP</em>
                        </div>
                        <div class="dc1v1-end-player ${!gano ? 'winner' : ''}">
                            ${_obtenerAvatarHtml(_estado.rivalNombre, _estado.rivalAvatar, false)}
                            <span data-no-i18n="true">${_esc(_estado.rivalNombre)}</span>
                            <strong class="${!gano ? 'win' : ''}">${_estado.rivalScore}</strong>
                        </div>
                    </div>

                    ${totalJugadas > 0 ? `
                    <div class="dc1v1-end-stats-row">
                        <div class="dc1v1-end-stat-chip">
                            <i class="ph-bold ph-target"></i>
                            <span>Aciertos: <b>${_estado.miScore}/${totalJugadas}</b> (${pctPrecision}%)</span>
                        </div>
                        <div class="dc1v1-end-stat-chip">
                            <i class="ph-bold ph-trophy"></i>
                            <span>Victorias 1v1: <b>${(typeof userStats !== 'undefined' && userStats.dueloCap1v1Ganadas) ? Number(userStats.dueloCap1v1Ganadas) : 0}</b></span>
                        </div>
                    </div>` : ''}

                    <div class="dc1v1-end-actions">
                        ${btnPrincipal}
                        <button type="button" class="btn-3d btn-order-ranking-gold" onclick="if(typeof detenerConfetti==='function')detenerConfetti(); abrirModalRankingOrden('duelo_1v1')">
                            <img src="cap-1v1-gold.webp" alt="Ranking" style="width:20px;height:20px;object-fit:contain;"> Ver Ranking
                        </button>
                        <button type="button" class="btn-3d secondary" onclick="if(typeof detenerConfetti==='function')detenerConfetti(); abrirSubHubDueloCapacidad()">
                            Modos
                        </button>
                    </div>
                </div>

                ${tieneResumen ? `
                <div class="dc1v1-end-right">
                    <div class="dc1v1-end-list-head">
                        <span>RESUMEN DE RONDAS (${totalJugadas})</span>
                        <span>VOS / RIVAL</span>
                    </div>
                    <div class="dc1v1-end-list">${filasHtml}</div>
                </div>` : ''}
            </div>
        </div>`;
    }

    window.cancelarDueloCapacidad1v1 = async function (silencioso = false) {
        const eraPrivadaLobby = (_estado.modo === 'privada' && _estado.fase === 'lobby_priv' && _estado.rol === 'host');
        if (eraPrivadaLobby && !silencioso) {
            await _marcarSalaPrivadaCanceladaSiHost();
        }
        _limpiarTimersYCanales({ notificarAbandono: (_estado.fase === 'playing' || _estado.fase === 'reveal') });
        _resetearEstadoBase();
        if (!silencioso) {
            window.abrirSubHubDueloCapacidad();
        }
    };

    window.limpiarDueloCapacidad1v1AlCerrar = function () {
        if (_estado.fase === 'idle') return;
        const eraPrivadaLobby = (_estado.modo === 'privada' && _estado.fase === 'lobby_priv' && _estado.rol === 'host');
        if (eraPrivadaLobby) {
            _marcarSalaPrivadaCanceladaSiHost();
        }
        _limpiarTimersYCanales({ notificarAbandono: (_estado.fase === 'playing' || _estado.fase === 'reveal') });
        _resetearEstadoBase();
    };

    // Reconexión automática en móvil al volver de WhatsApp
    function _revisarReconexionLobby() {
        if (_estado.fase !== 'lobby_priv' || _estado.modo !== 'privada' || !_estado.salaId) return;
        if (typeof supabaseClient === 'undefined' || !supabaseClient) return;
        const now = Date.now();
        if (now - _estado.ultimaReconexionTs < 1500) return;
        _estado.ultimaReconexionTs = now;

        const st = _estado.salaChannel && _estado.salaChannel.state ? String(_estado.salaChannel.state).toLowerCase() : '';
        if (!_estado.salaChannel || (st && st !== 'joined' && st !== 'joining')) {
            _conectarCanalSalaPrivada({ reconexion: true });
        } else if (_estado.rol === 'host') {
            _emitirHostDatosSala();
        }
        _chequearSalaPrivadaEnNube();
    }

    if (!window._evCap1v1VisibilityBound) {
        window._evCap1v1VisibilityBound = true;
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') setTimeout(_revisarReconexionLobby, 180);
        });
        window.addEventListener('focus', () => {
            if (_estado.fase === 'lobby_priv') setTimeout(_revisarReconexionLobby, 200);
        });
    }

    // Auto-ingreso por parámetro URL ?cap_sala=XXXXXX
    window.addEventListener('DOMContentLoaded', () => {
        try {
            const params = new URLSearchParams(window.location.search);
            const capSala = params.get('cap_sala');
            if (capSala) {
                setTimeout(() => {
                    window.unirseSalaPrivadaDueloCapacidad(capSala);
                }, 1200);
            }
        } catch (_) {}
    });
})();
