// =============================================================================
// 🌐 ESTADIOS VIRTUALES — MOTOR BILINGÜE (ESPAÑOL / ENGLISH) · FASE 1
// =============================================================================
// - Autodetección de idioma (?lang=en|es -> localStorage -> navigator.language)
// - Cero impacto en español (0% overhead cuando EV_LANG === 'es')
// - Reversión exacta byte-a-byte al volver a Español (WeakMap de originales)
// - Cobertura completa Fase 1: Home, StadiumGuessr, Reto Diario, 1v1, Salas
//   Privadas, Rankings, Liga de Amigos, Desafío de Capacidad, Perfil/Carta FUT,
//   Sobres, Logros, Catálogo (navegación) y Hub Modo Carrera.
// =============================================================================

(function () {
    'use strict';

    const STORAGE_KEY = 'ev_lang';

    function detectarIdiomaInicial() {
        try {
            const params = new URLSearchParams(window.location.search);
            const q = (params.get('lang') || '').trim().toLowerCase();
            if (q === 'en' || q === 'es') {
                localStorage.setItem(STORAGE_KEY, q);
                return q;
            }
        } catch (_) {}
        try {
            const saved = (localStorage.getItem(STORAGE_KEY) || '').trim().toLowerCase();
            if (saved === 'en' || saved === 'es') return saved;
        } catch (_) {}
        try {
            const nav = (navigator.language || (navigator.languages && navigator.languages[0]) || 'es').toLowerCase();
            return /^es\b/.test(nav) ? 'es' : 'en';
        } catch (_) {}
        return 'es';
    }

    let currentLang = detectarIdiomaInicial();
    window.EV_LANG = currentLang;
    try {
        document.documentElement.lang = currentLang;
        document.documentElement.dataset.lang = currentLang;
    } catch (_) {}

    // =========================================================================
    // 1. DICCIONARIO EXACTO (ES -> EN) · INGLÉS FUTBOLERO NATURAL
    // =========================================================================
    const EXACT_ES_TO_EN = {
        // --- HEADER, HERO & NAVEGACIÓN ---
        'El mundo desde el aire': 'The world from the sky',
        'Sonido: Silenciado (Clic para activar)': 'Sound: Muted (Click to enable)',
        'Sonido: Activado (Clic para silenciar)': 'Sound: On (Click to mute)',
        'Efectos de sonido': 'Sound effects',
        'Cambiar tema': 'Switch theme',
        'Iniciar Sesión': 'Sign In',
        'Iniciar sesión': 'Sign in',
        'Iniciar sesión con Google': 'Sign in with Google',
        'Cerrar sesión': 'Sign out',
        'Ver mi perfil': 'View my profile',
        'Mi Perfil': 'My Profile',
        'Jugador': 'Player',
        'Invitado': 'Guest',
        'Recorré los templos del fútbol mundial desde el aire. Votá, jugá, competí y descubrí datos que no sabías.':
            'Explore the world\'s iconic football stadiums from the sky. Vote, play, compete, and uncover trivia you didn\'t know.',
        'Buscá estadios, clubes o países...': 'Search stadiums, clubs, or countries...',
        'Más Populares': 'Most Popular',
        'Capacidad +70k': '70k+ Capacity',
        'Vuelo Aleatorio': 'Random Flight',
        'Salón de la Fama': 'Hall of Fame',
        'Adiviná la ubicación': 'Guess the location',
        'JUGAR': 'PLAY',
        'EXPLORAR': 'EXPLORE',
        'Modo Carrera': 'Career Mode',
        'Armá tu once ideal, jugá Ligas y Copas': 'Build your Starting XI, play Leagues & Cups',
        'Ordenar Estadios': 'Stadium Ranker',
        'Ordená 5 canchas del mundo de mayor a menor aforo de espectadores':
            'Rank 5 world stadiums from largest to smallest capacity',
        'Catálogo Mundial': 'World Catalog',
        'Explorá ligas y clubes con tomas aéreas, datos curiosos y mapa':
            'Explore leagues & clubs with aerial tours, trivia & map',
        'RETO DE HOY': 'TODAY\'S CHALLENGE',
        'Reto Diario': 'Daily Challenge',
        'RETO DIARIO': 'DAILY CHALLENGE',
        '¡Completá las 5 canchas de hoy!': 'Complete today\'s 5 stadiums!',
        'TORNEO PRIVADO': 'PRIVATE LEAGUE',
        'Ingresá a tu liga': 'Your League',
        'Creá o unite a un torneo con amigos': 'Create or join a tournament with friends',
        'Duelos 1v1': '1v1 Duels',
        'MI LIGA': 'MY LEAGUE',

        // --- LOGIN MODAL ---
        'Unite a Estadios Virtuales': 'Join Estadios Virtuales',
        'Guardá tus puntajes entre dispositivos iniciando sesión con tu cuenta de Google.':
            'Save your scores across devices by signing in with your Google account.',
        '¿Preferís jugar rápido sin registrarte?': 'Want to jump straight in without signing up?',
        'Continuar como invitado': 'Continue as guest',

        // --- FAQ & FOOTER ---
        'Preguntas Frecuentes y Guía de Juego': 'FAQ & Game Guide',
        'Estadios Virtuales es un juego web gratuito para poner a prueba cuánto conocés las canchas del fútbol argentino y mundial. Mirá los sobrevuelos aéreos, adiviná la ubicación en StadiumGuessr, jugá el Reto Diario y armá tu once ideal con amigos.':
            'Estadios Virtuales is a free web game to test how well you know football stadiums around the world. Watch aerial flyovers, pinpoint locations in StadiumGuessr, play the Daily Challenge, and build your Starting XI with friends.',
        '¿Qué es StadiumGuessr y cómo se juega?': 'What is StadiumGuessr and how do you play?',
        'Es un juego de geolocalización donde mirás un video aéreo sin marcas de un estadio y tenés que clavar un pin en el mapa satelital lo más cerca posible para sumar hasta 5.000 puntos por ronda.':
            'It\'s a geolocation game where you watch an unmarked aerial flyover of a stadium and drop a pin on the map as close as possible to score up to 5,000 points per round.',
        '¿Es 100% gratis?': 'Is it 100% free?',
        'Sí, podés jugar en solitario, el Reto Diario de 5 canchas o crear salas privadas con amigos de forma libre y sin instalar nada.':
            'Yes! You can play Solo, the 5-stadium Daily Challenge, or create private rooms with friends completely free with no downloads.',
        '¿Qué estadios y ligas incluye?': 'Which stadiums and leagues are included?',
        'Más de 250 estadios de Argentina (Primera y Ascenso), España, Inglaterra, Italia, Brasil, Chile, México, Estados Unidos, copas y sedes del Mundial 2026.':
            'Over 250 stadiums across England, Spain, Italy, Germany, France, Argentina, Brazil, Mexico, the United States, cup finals, and 2026 World Cup venues.',
        '¿Qué es el Modo Carrera y las cartas?': 'What are Career Mode and Player Cards?',
        'Te permite armar tu club, elegir tu DT con sinergias tácticas y desbloquear cartas coleccionables de jugadores a medida que sumás experiencia (XP).':
            'Build your club, choose your manager with tactical synergies, and unlock collectible player cards as you earn XP.',
        '¿Se puede jugar desde el celular?': 'Can I play on mobile?',
        'Sí, funciona directamente en cualquier navegador móvil (Chrome, Safari) adaptado para jugar en pantalla vertical.':
            'Yes, it runs directly in any mobile browser (Chrome, Safari), designed for portrait play.',
        'GUÍA Y FAQ': 'GUIDE & FAQ',
        'PRIVACIDAD': 'PRIVACY',
        'TÉRMINOS': 'TERMS',
        'PUBLICIDAD': 'ADVERTISING',
        'NOTAS DE VERSIÓN': 'RELEASE NOTES',
        'CONTACTO': 'CONTACT',
        'Canal de YouTube': 'YouTube Channel',
        'Correo electrónico': 'Email',
        '¿Qué puedo mejorar?': 'How can we improve?',
        'Escribí tu idea o reporte acá...': 'Write your idea or report here...',
        'Cancelar': 'Cancel',
        'Enviar 🚀': 'Send 🚀',
        'Enviar sugerencia': 'Send feedback',

        // --- CATÁLOGO (NAVEGACIÓN Y PAÍSES) ---
        'EXPLORADOR': 'EXPLORER',
        'CATÁLOGO': 'STADIUM',
        'DE ESTADIOS': 'CATALOG',
        'Elegir Liga': 'Choose League',
        'Elegir liga': 'Choose league',
        'Volver': 'Back',
        'Volver a ligas': 'Back to leagues',
        'Cerrar catálogo': 'Close catalog',
        'Seleccioná una liga': 'Select a league',
        'Inglaterra': 'England',
        'España': 'Spain',
        'Italia': 'Italy',
        'Francia': 'France',
        'Alemania': 'Germany',
        'Brasil': 'Brazil',
        'México': 'Mexico',
        'Estados Unidos': 'United States',
        'Países Bajos': 'Netherlands',
        'Internacional': 'International',
        'Copa del Mundo': 'World Cup',
        'DATO CURIOSO · TRIVIA': 'FUN FACT · TRIVIA',
        'Ver en Mapa': 'View on Map',
        'Ver Estadio': 'Watch Stadium',
        'Cerrar': 'Close',
        'Volver al inicio': 'Back to home',

        // --- STADIUMGUESSR HUB ---
        'Sobrevuelos aéreos · Estadios del mundo': 'Aerial flyovers · World football stadiums',
        'EN VIVO': 'LIVE',
        'DUELO 1 vs 1': '1 vs 1 DUEL',
        '5 estadios mano a mano en tiempo real. Si arriesgás primero, tu rival tiene 15s para responder.':
            '5 stadiums head-to-head in real time. Lock in first and your opponent has 15s to answer.',
        'Promesa · Pistas': 'Rookie · Hints',
        'Crack · Libre': 'Pro · Free',
        'Leyenda · 45s': 'Legend · 45s',
        'BUSCAR RIVAL': 'FIND OPPONENT',
        'Tu récord:': 'Your record:',
        '5 estadios iguales hoy para todo el mundo. Sin pistas ni reloj; compartí tu resultado.':
            'The same 5 stadiums for everyone today. No hints, no timer — share your score.',
        'Próximo reto': 'Next challenge',
        'JUGAR RETO DE HOY': 'PLAY TODAY\'S CHALLENGE',
        'RETO DE HOY COMPLETADO': 'TODAY\'S CHALLENGE COMPLETED',
        'INDIVIDUAL · 5 RONDAS': 'SOLO · 5 ROUNDS',
        'MODO INDIVIDUAL': 'SOLO MODE',
        'Promesa': 'Rookie',
        'Crack': 'Pro',
        'Leyenda': 'Legend',
        'PROMESA': 'ROOKIE',
        'CRACK': 'PRO',
        'LEYENDA': 'LEGEND',
        'DESPEGAR EN PROMESA': 'PLAY ON ROOKIE',
        'DESPEGAR EN CRACK': 'PLAY ON PRO',
        'DESPEGAR EN LEYENDA': 'PLAY ON LEGEND',
        'Récord:': 'Best:',
        'Sin jugar': 'Not played',
        'Sin duelos aún': 'No duels yet',
        'SALAS PRIVADAS': 'PRIVATE ROOMS',
        'Mis 24hs': 'My 24h',
        'DUELO CON AMIGOS': 'DUEL WITH FRIENDS',
        '1v1 En Vivo': 'Live 1v1',
        'Desafío 24hs': '24h Challenge',
        'CREAR SALA 1v1 EN VIVO': 'CREATE LIVE 1v1 ROOM',
        'CREAR DESAFÍO 24 HORAS': 'CREATE 24H CHALLENGE',
        'CREAR DESAFÍO 24HS': 'CREATE 24H CHALLENGE',
        'TOP MUNDIAL': 'WORLD TOP',
        'Ver Top 50 →': 'View Top 50 →',
        'SALÓN DE LA FAMA': 'HALL OF FAME',
        'DIARIO': 'DAILY',
        'Libre': 'Free',
        'Pistas': 'Hints',
        'Cargando podio...': 'Loading podium...',
        'No se pudo cargar el podio ahora.': 'Could not load podium right now.',
        'Tocá': 'Tap',
        'para explorar los rankings.': 'to explore the rankings.',
        'Liga Privada de Amigos': 'Private Friends League',
        'Creá tu liga o retá a tus amigos': 'Create your league or challenge friends',
        'Entrá a ver tabla y retar a tus amigos': 'View standings & challenge your friends',
        'Creá tu liga o unite por link para competir': 'Create your league or join by link to compete',
        'SIMULTÁNEO': 'SIMULTANEOUS',
        '1 vs 1 En Vivo': 'Live 1 vs 1',
        'Conectate al mismo tiempo con tu amigo a través de un link y disputen 5 canchas en vivo.':
            'Connect at the same time via a link and battle across 5 stadiums live.',
        'JUGÁ CUANDO PUEDAS': 'PLAY ANYTIME',
        'Desafío 24 Horas': '24-Hour Challenge',
        'Jugá tus 5 canchas ahora a tu ritmo y mandale el link para que intente superarte hoy.':
            'Play your 5 stadiums at your own pace and send the link for them to beat today.',
        'Volver al Hub': 'Back to Hub',
        'Elegí cómo querés desafiar a tu rival:': 'Choose how to challenge your opponent:',
        'Elegí la Dificultad': 'Choose Difficulty',
        'Modo Individual · 5 Rondas': 'Solo Mode · 5 Rounds',
        '1 vs 1 Global · Emparejamiento por nivel': 'Global 1v1 · Skill-based matchmaking',
        '1 vs 1 En Vivo · Mano a Mano simultáneo': 'Live 1v1 · Simultaneous head-to-head',
        'Desafío 24 Horas · Jugá tus 5 canchas y compartí el link':
            '24-Hour Challenge · Play 5 stadiums and share the link',
        '0.8x XP · Con Pistas': '0.8x XP · With Hints',
        'Sobrevuelo aéreo con ayuda desplegable de país, capacidad y trivia.':
            'Aerial flyover with optional country, capacity, and trivia hints.',
        '1.0x XP · Estándar': '1.0x XP · Standard',
        'Sobrevuelo aéreo puro sin ayudas ni límite de tiempo.':
            'Pure aerial flyover with no hints and no time limit.',
        '1.5x XP · Hardcore 45s': '1.5x XP · Hardcore 45s',
        'Contrarreloj estricto de 45 segundos por ronda sin pistas.':
            'Strict 45-second timer per round with no hints.',

        // --- STADIUMGUESSR EN PARTIDA (HUD, MAPA, REVELACIÓN, FINAL) ---
        'SOBREVUELO AÉREO': 'AERIAL FLYOVER',
        '1v1 EN VIVO': 'LIVE 1v1',
        'RETO DIARIO · 5 ESTADIOS': 'DAILY CHALLENGE · 5 STADIUMS',
        'DESAFÍO 24 HORAS · 5 ESTADIOS': '24H CHALLENGE · 5 STADIUMS',
        'MODO PROMESA · CON PISTAS': 'ROOKIE MODE · WITH HINTS',
        'MODO LEYENDA · 45s SIN PISTAS': 'LEGEND MODE · 45s NO HINTS',
        'MODO CRACK · VUELO LIBRE': 'PRO MODE · FREE FLIGHT',
        'MAPA': 'MAP',
        'Expandir': 'Expand',
        'Contraer': 'Collapse',
        'Expandir o contraer mapa': 'Expand or collapse map',
        'Cambiar a mapa oscuro': 'Switch to dark map',
        'Cambiar a mapa claro': 'Switch to light map',
        'Cambiar estilo del mapa': 'Switch map style',
        'Tocá el mapa': 'Tap the map',
        'Sin pin': 'No pin',
        'Clavá un pin en el mapa': 'Drop a pin on the map',
        'CONFIRMAR UBICACIÓN': 'LOCK IN GUESS',
        'Confirmar ubicación': 'Lock in guess',
        'SIGUIENTE RONDA': 'NEXT ROUND',
        'VER RESULTADOS': 'VIEW RESULTS',
        'Ver pistas de Promesa': 'View Rookie hints',
        'Ayuda (Promesa)': 'Hints (Rookie)',
        'PISTAS': 'HINTS',
        'País': 'Country',
        'Capacidad': 'Capacity',
        'Trivia': 'Trivia',
        'VOS': 'YOU',
        'Vos': 'You',
        'RIVAL': 'RIVAL',
        'Rival': 'Rival',
        'Duelo de puntos': 'Points duel',
        'Esperando que tu rival confirme': 'Waiting for opponent to lock in',
        'Tu rival te está esperando': 'Your opponent is waiting',
        'Avance automático en': 'Next round in',
        'Ronda:': 'Round:',
        'Acumulado:': 'Total:',
        'Total 1v1:': '1v1 Total:',
        'Desglose por ronda': 'Round breakdown',
        'DESGLOSE COMPARATIVO (5 RONDAS)': 'HEAD-TO-HEAD BREAKDOWN (5 ROUNDS)',
        'VOS vs RIVAL': 'YOU vs RIVAL',
        'Historial mutuo': 'Head-to-head record',
        '¡VICTORIA!': 'VICTORY!',
        'VICTORIA': 'VICTORY',
        'DERROTA': 'DEFEAT',
        'EMPATE': 'DRAW',
        '¡EMPATE DE CRACKS!': 'EPIC DRAW!',
        '¡VICTORIA POR ABANDONO!': 'VICTORY BY FORFEIT!',
        'Tu oponente abandonó la sesión o se quedó sin datos.': 'Your opponent left the match or disconnected.',
        'VOLVER A MI LIGA': 'BACK TO MY LEAGUE',
        'NUEVO 1 VS 1': 'NEW 1 VS 1',
        'RANKING 1V1': '1V1 RANKINGS',
        'JUGAR 1 VS 1': 'PLAY 1 VS 1',
        'REJUGAR': 'PLAY AGAIN',
        'JUGAR DE NUEVO': 'PLAY AGAIN',
        'Cambiar': 'Edit',
        'BOTÍN SP': 'SP REWARD',
        'COMPARTIR RESULTADO': 'SHARE RESULT',
        'Compartir resultado': 'Share result',
        'Compartir Resultado': 'Share Result',
        'Compartir Desafío': 'Share Challenge',
        '¡Copiado!': 'Copied!',
        'RANKING HOY': 'TODAY\'S RANKING',
        'RANKING': 'RANKINGS',
        'VER RANKING': 'VIEW RANKINGS',
        'PJ': 'MP',
        'PG': 'W',
        'Política de Privacidad': 'Privacy Policy',
        'Información sobre el tratamiento de tus datos personales.': 'Information on how we handle your personal data.',
        'Desplázate hasta el final para aceptar los términos': 'Scroll to the bottom to accept the terms',
        'Acepto la Política de Privacidad y los Términos de Uso.': 'I accept the Privacy Policy and Terms of Use.',
        'Aceptar y Continuar': 'Accept & Continue',
        'Términos de Uso y Descargo Legal': 'Terms of Use & Legal Disclaimer',
        'Publicidad y Anuncios': 'Advertising & Sponsorships',
        'Notas de Versión': 'Release Notes',
        'Tu navegador no soporta copiado directo.': 'Your browser doesn\'t support direct copying.',
        'MISIÓN COMPLETADA': 'MISSION COMPLETE',
        '¡Misión Completada!': 'Mission Complete!',
        '¡PUNTAJE REGISTRADO!': 'SCORE RECORDED!',
        'Tu marca a superar:': 'Your score to beat:',
        '¡LE GANASTE EL DESAFÍO!': 'YOU WON THE CHALLENGE!',
        'Ronda / Cancha': 'Round / Stadium',
        'Duelo Privado': 'Private Duel',
        'Cerrar sala': 'Close room',
        'Compartile este link a tu rival para jugar mano a mano en vivo:':
            'Share this link with your opponent to play live head-to-head:',
        'Compartir link': 'Share link',
        'Copiar enlace': 'Copy link',
        'Revancha 24hs': '24h Rematch',
        'SALAS PRIVADAS · 24 HORAS': 'PRIVATE ROOMS · 24 HOURS',
        'Mis Desafíos 24hs': 'My 24h Challenges',
        'NUEVO': 'NEW',
        'Ver cara a cara cancha por cancha →': 'View stadium-by-stadium breakdown →',
        'Ningún rival jugó dentro de las 24 horas.': 'No opponent played within 24 hours.',
        'Esperando a tu rival...': 'Waiting for your opponent...',
        '¡Qué frío!': 'Ice cold!',
        '¡On fire!': 'On fire!',
        '¡Soy el rey!': 'I\'m the king!',
        'Payaso': 'Clown',

        // --- RANKINGS / SALÓN DE LA FAMA ---
        'Individual': 'Solo',
        '1 vs 1 Hist.': '1v1 All-Time',
        'Semanal': 'Weekly',
        'Top 50 Global': 'Global Top 50',
        'Top 50 Semanal': 'Weekly Top 50',
        'Temporada Activa': 'Active Season',
        '1 vs 1 Histórico': 'All-Time 1v1',
        'TU PUNTAJE HOY': 'YOUR SCORE TODAY',
        'TU PUESTO': 'YOUR RANK',
        'PREMIO #1': '#1 REWARD',
        'Cofre de XP': 'XP Vault',
        'Cofres de XP': 'XP Vaults',
        'Botín de Conquistador:': 'Champion Loot:',
        'El puesto #1 de hoy a las 23:59 se lleva un': 'Today\'s #1 at 23:59 (ART) wins an',
        'Premios de Temporada:': 'Season Rewards:',
        'Los 3 primeros al finalizar el domingo ganan': 'The top 3 at the end of Sunday win',
        'PREMIOS PODIO': 'PODIUM REWARDS',
        'CIERRE': 'ENDS IN',
        'TU RÉCORD': 'YOUR BEST',
        'RÉCORD LEYENDA': 'LEGEND BEST',
        'RÉCORD CRACK': 'PRO BEST',
        'RÉCORD PROMESA': 'ROOKIE BEST',
        'TU RANGO': 'YOUR RANK',
        'POSICIÓN': 'POSITION',
        'PARTIDAS': 'MATCHES',
        'VICTORIAS': 'WINS',
        'RATIO 1V1': '1V1 WIN RATE',
        'DUELOS': 'DUELS',
        'Libre · 1.0x XP': 'Free · 1.0x XP',
        'Pistas · 0.8x XP': 'Hints · 0.8x XP',
        '45s · 1.5x XP': '45s · 1.5x XP',
        'Sin partidos registrados en este período.': 'No matches recorded in this period.',
        'Aún nadie registró puntaje en el reto de hoy. ¡Sé el primero!':
            'Nobody has posted a score today yet. Be the first!',
        'Aún no hay récords registrados en este modo.': 'No records posted in this mode yet.',
        'Buscar jugador...': 'Search player...',
        'Tu posición': 'Your rank',

        // --- LIGA PRIVADA DE AMIGOS ---
        'Liga de Amigos': 'Friends League',
        'Creá un torneo con tus amigos o ingresá con el nombre exacto de la liga.':
            'Create a tournament with friends or enter the exact league name.',
        'NOMBRE_DE_LA_LIGA': 'LEAGUE_NAME',
        'Crear liga': 'Create league',
        'Unirme': 'Join',
        'Rechazar': 'Decline',
        'Aceptar': 'Accept',
        'INTEGRANTES': 'MEMBERS',
        'Puntaje Máx.': 'Top Score',
        'Puntaje Máximo': 'Top Score',
        'Historial G/P': 'W/L Record',
        'Once Inicial': 'Starting XI',
        'Buscar en la liga...': 'Search league...',
        'Mirando la liga ahora': 'Viewing the league now',
        'Retar a duelo en vivo': 'Challenge to live duel',
        'DUELO': 'DUEL',
        'Cargando planteles de la liga...': 'Loading league squads...',
        'No se pudo cargar la liga. Cerrá y volvé a intentar.': 'Could not load the league. Close and try again.',

        // --- DESAFÍO DE CAPACIDAD (ORDENAR ESTADIOS) ---
        'Desafío de Capacidad': 'Capacity Challenge',
        'ORDENAR': 'RANK BY',
        'CAPACIDAD': 'CAPACITY',
        '¡Comenzar Desafío!': 'Start Challenge!',
        'Del más grande al más chico': 'Largest to smallest',
        'Arrastrá o tocá las tarjetas para ordenar': 'Drag or tap cards to order',
        '↑ MÁS GRANDE': '↑ LARGEST',
        '↓ MÁS CHICO': '↓ SMALLEST',
        '#1 MÁS GRANDE (Mayor Aforo)': '#1 LARGEST (Highest Capacity)',
        '#5 MÁS CHICO (Menor Aforo)': '#5 SMALLEST (Lowest Capacity)',
        'POSICIÓN FINAL REVELADA': 'FINAL ORDER REVEALED',
        'Posición': 'Rank',
        'Mover a la izquierda': 'Move left',
        'Mover a la derecha': 'Move right',
        'Tocá para ampliar la foto': 'Tap to zoom photo',
        'Ampliar imagen': 'Zoom image',
        '¡Confirmar orden!': 'Lock in order!',
        'Demostrá cuánto sabés del aforo de los estadios. Tocá dos tarjetas para intercambiarlas y ordenalas de':
            'Prove how well you know stadium capacities. Tap two cards to swap them and sort from',
        'Mayor a Menor': 'Largest to Smallest',
        'capacidad.': 'capacity.',
        'Ranking Global de Capacidad': 'Global Capacity Rankings',
        'Puntaje obtenido': 'Score earned',
        '✓ Correcto': '✓ Correct',
        '✕ Incorrecto': '✕ Wrong',
        '¡Impecable! Orden perfecto de los 5 estadios': 'Flawless! Perfect order across all 5 stadiums',
        'Vista aérea ampliada': 'Zoomed aerial view',

        // --- PERFIL, CARTA FUT, SOBRES, LOGROS, PREMIOS ---
        'Elegí tu Jugador': 'Choose your Player',
        'Subí de nivel en tus partidas para desbloquear nuevas cartas.':
            'Level up in your matches to unlock new player cards.',
        'Elegí tu Escudo': 'Choose your Crest',
        'Buscá por nombre o navegá por país y liga.': 'Search by name or browse by country and league.',
        'Buscar club o país...': 'Search club or country...',
        'Todos': 'All',
        'Países': 'Countries',
        'EE.UU. / MLS': 'USA / MLS',
        'Desplazar a la izquierda': 'Scroll left',
        'Desplazar a la derecha': 'Scroll right',
        'Récord máximo en StadiumGuessr': 'All-time StadiumGuessr best',
        'Partidos 1v1 jugados': '1v1 matches played',
        'Partidos 1v1 ganados': '1v1 matches won',
        'Efectividad en 1v1 (% victorias)': '1v1 win rate (%)',
        'Experiencia total': 'Total experience',
        'XP total acumulado': 'Total XP earned',
        'Valoración General (GRL): sube con tu XP': 'Overall Rating (OVR): rises with XP',
        'Tu posición': 'Your position',
        'Tu apodo': 'Your nickname',
        'Nivel': 'Level',
        'Racha': 'Streak',
        'Victorias': 'Wins',
        'Once en Formación': 'Starting XI',
        'Capitán': 'Captain',
        'Director Técnico': 'Manager',
        'DIRECTOR TÉCNICO': 'MANAGER',
        'Visitados': 'Visited',
        'Por Visitar': 'Wishlist',
        'Explorá tus estadios en el Catálogo': 'Explore your stadiums in the Catalog',
        'PERSONALIZÁ TU CARTA ▾': 'CUSTOMIZE YOUR CARD ▾',
        'PERSONALIZÁ TU CARTA ▴': 'CUSTOMIZE YOUR CARD ▴',
        'EDITAR ▾': 'EDIT ▾',
        'EDITAR ▴': 'EDIT ▴',
        'Compartí tu carta': 'Share your card',
        'Compartí tu Carta': 'Share your Card',
        'Desafiá a tus amigos o mostrá tu nivel': 'Challenge friends or show off your rank',
        'Compartir con Amigos': 'Share with Friends',
        'Enviá tu carta y desafiá a tus amigos': 'Send your card and challenge your friends',
        'Guardar Carta': 'Save Card',
        'Descargá tu carta con tus estadísticas y desafío': 'Download your card with your stats & challenge',
        'Copiar Enlace': 'Copy Link',
        'Copiá tu link de carta para pegarlo donde quieras': 'Copy your card link to share anywhere',
        'Diseño de carta': 'Card design',
        'Jugador y escudo': 'Player & crest',
        'Elegir jugador': 'Choose player',
        'Elegir futbolista': 'Choose player',
        'Escudo': 'Crest',
        'Elegir club': 'Choose club',
        'Elegir escudo o bandera': 'Choose crest or flag',
        'Posición en cancha': 'Pitch position',
        'Apodo': 'Nickname',
        'Tu apodo…': 'Your nickname…',
        'GUARDAR CAMBIOS': 'SAVE CHANGES',
        'Vitrina de Títulos': 'Trophy Cabinet',
        'Ver Salón de Campeones': 'View Hall of Champions',
        'Vitrina de Logros': 'Achievements',
        'VITRINA DE LOGROS': 'ACHIEVEMENTS',
        'Mis Estadios': 'My Stadiums',
        'MIS ESTADIOS': 'MY STADIUMS',
        'Faltan': 'Need',
        'COMÚN': 'COMMON',
        'Común': 'Common',
        'RARO': 'RARE',
        'Raro': 'Rare',
        'ÉPICO': 'EPIC',
        'Épico': 'Epic',
        'LUN': 'MON',
        'MAR': 'TUE',
        'MIÉ': 'WED',
        'JUE': 'THU',
        'VIE': 'FRI',
        'SÁB': 'SAT',
        'DOM': 'SUN',
        'Gran Desafío': 'Big Challenge',
        'Levantá la Copa Desafío': 'Win the Challenge Cup',
        'Rey de América': 'King of the Americas',
        'Levantá la Copa Continental': 'Win the Continental Cup',
        'Rey de Clubes': 'Club World King',
        'Levantá el Mundial de Clubes': 'Win the Club World Cup',
        'Campeón del Mundo': 'World Champion',
        'Levantá la Copa del Mundo': 'Win the World Cup',
        'DT Galáctico': 'Galactico Manager',
        'Entrená a un futbolista a 80+ GRL': 'Train a player to 80+ OVR',
        'GPS Humano': 'Human GPS',
        'Adiviná a menos de 5 km': 'Guess within 5 km',
        'Ojo de Águila': 'Eagle Eye',
        'Adiviná a menos de 1 km': 'Guess within 1 km',
        'Perfeccionista': 'Perfectionist',
        'Todo Guessr >4000 pts': 'All 5 rounds > 4,000 pts',
        'Estratega': 'Mastermind',
        'Orden perfecto sin errores': 'Perfect order with zero errors',
        'Logrados': 'Unlocked',
        'Progreso': 'In Progress',
        'Bloq.': 'Locked',
        'Aún no desbloqueaste logros. ¡A jugar!': 'No achievements unlocked yet. Time to play!',
        'No tenés logros en progreso.': 'No achievements in progress.',
        '¡Todos tus logros están desbloqueados!': 'All achievements unlocked!',
        '¿Te animás a ganarme?': 'Think you can beat me?',
        'Escaneá el QR y desafiame en vivo.': 'Scan the QR and challenge me live.',

        // --- LOGROS ---
        'Primer Despegue': 'First Takeoff',
        'Abrí la app por primera vez': 'Open the app for the first time',
        'Identidad': 'Identity',
        'Personalizá tu apodo': 'Customize your nickname',
        'Bautismo de Fuego': 'Baptism of Fire',
        'Ganá tu primer Versus 1v1': 'Win your first 1v1 Duel',

        // --- LEVEL UP, SOBRES & PREMIOS ---
        'ASCENSO DE RANGO': 'RANK PROMOTION',
        '¡Subiste de nivel!': 'You leveled up!',
        '¡SUBISTE DE NIVEL!': 'LEVEL UP!',
        'NUEVA MEDIA': 'NEW RATING',
        'CATEGORÍA': 'TIER',
        'RECOMPENSA LISTA': 'REWARD READY',
        'ABRIR MI SOBRE': 'OPEN MY PACK',
        'CONTINUAR': 'CONTINUE',
        'RECLAMAR PREMIO': 'CLAIM REWARD',
        'EXPERIENCIA': 'EXPERIENCE',
        'Primer Puesto': 'First Place',
        '¡Rey del Reto Diario!': 'Daily Challenge King!',
        'Tu precisión aérea no tuvo rival.': 'Your aerial precision was unmatched.',
        '¡REVELÁ TUS PRIMEROS TITULARES!': 'REVEAL YOUR FIRST STARTERS!',
        'Tocá cada carta para darla vuelta y elegí a tu capitán inicial:':
            'Tap each card to flip it and pick your starting captain:',
        'TOCÁ PARA REVELAR': 'TAP TO REVEAL',
        'ELEGIR CAPITÁN': 'PICK CAPTAIN',
        'ELEGIR LUEGO': 'CHOOSE LATER',
        'NIVEL ALCANZADO': 'LEVEL REACHED',
        '¡NUEVO SOBRE DESBLOQUEADO!': 'NEW PACK UNLOCKED!',
        '¡NUEVO DT DESBLOQUEADO!': 'NEW MANAGER UNLOCKED!',
        'ABRIR SOBRE': 'OPEN PACK',
        'EQUIPAR EN MI CARTA': 'EQUIP ON MY CARD',
        'GUARDAR EN MI PLANTEL': 'KEEP IN MY SQUAD',
        '¡WALKOUT ÍCONO!': 'ICON WALKOUT!',
        '¡DT LEYENDA REVELADO!': 'LEGEND MANAGER REVEALED!',
        '¡DIRECTOR TÉCNICO REVELADO!': 'MANAGER REVEALED!',
        '¡FICHAJE REVELADO!': 'NEW SIGNING REVEALED!',
        'DIRECTOR TÉCNICO DESBLOQUEADO': 'MANAGER UNLOCKED',
        'NUEVO FICHAJE DESBLOQUEADO': 'NEW SIGNING UNLOCKED',
        'SOBRE BRONCE': 'BRONZE PACK',
        'SOBRE PLATA': 'SILVER PACK',
        'SOBRE ORO': 'GOLD PACK',
        'SOBRE ESMERALDA': 'EMERALD PACK',
        'SOBRE ZAFIRO': 'SAPPHIRE PACK',
        'SOBRE ÍCONO': 'ICON PACK',
        'SOBRE DE BRONCE': 'BRONZE PACK',
        'SOBRE DE PLATA': 'SILVER PACK',
        'SOBRE DE ORO': 'GOLD PACK',

        // --- HUB MODO CARRERA (ENTRADA DESDE HOME) ---
        'Armá tu once ideal · Ligas y Copas': 'Build your Starting XI · Leagues & Cups',
        'PIZARRA TÁCTICA': 'TACTICS BOARD',
        'Alineá titulares, elegí DT y entrená el GRL de tu equipo.':
            'Set your lineup, pick your manager, and train your squad OVR.',
        'ABRIR PIZARRA': 'OPEN BOARD',
        'JUGAR LIGA': 'PLAY LEAGUE',
        'Disputá el torneo fecha tras fecha y peleá por el campeonato.':
            'Play matchday by matchday and fight for the title.',
        'JUGAR COPAS': 'PLAY CUPS',
        'Competí en eliminación directa desde Copa Desafío a Mundial.':
            'Compete in knockouts from Challenge Cup to World Cup.',
        'DISPUTAR COPAS': 'PLAY CUPS',
        'SALÓN DE CAMPEONES': 'HALL OF CHAMPIONS',
        'Ranking de títulos de la comunidad y desafíos a otros DTs.':
            'Community trophy rankings and challenges against other managers.',
        'VER CAMPEONES': 'VIEW CHAMPIONS',
        'Circuito de Copas': 'Cup Circuit',
        'Copa Desafío': 'Challenge Cup',
        'Copa Continental': 'Continental Cup',
        'Mundial Clubes': 'Club World Cup',
        'Disponible': 'Available',
        'Bloqueado': 'Locked',
        'BLOQUEADO': 'LOCKED',
        'Disputar Copa': 'Play Cup',
        'DISPUTAR COPA': 'PLAY CUP',
        '👑 Campeón': '👑 Champion',

        // --- TOASTS COMUNES ---
        '¡Personalización guardada! 🎉': 'Customization saved! 🎉',
        '¡Enlace copiado al portapapeles! 📋': 'Link copied to clipboard! 📋',
        '¡Enlace de tu carta copiado al portapapeles! 📋': 'Card link copied to clipboard! 📋',
        '¡Enlace y datos de carta copiados! Pegalo para compartirlo 📋': 'Card link & details copied! Paste to share 📋',
        '¡Enlace y desafío copiados! Pegalo para compartirlo 📋': 'Challenge link copied! Paste to share 📋',
        '¡Resultado y enlace copiados! Pegalo para compartirlo 📋': 'Result & link copied! Paste to share 📋',
        '¡Link copiado! Pegalo donde quieras compartirlo 📋': 'Link copied! Paste anywhere to share 📋',
        '¡Resultado copiado!': 'Result copied!',
        '¡Reto compartido exitosamente! 🚀': 'Challenge shared! 🚀',
        '¡Reto copiado! Compartilo con tus amigos 🚀': 'Challenge copied! Share it with friends 🚀',
        '¡Invitación enviada! 🚀': 'Invite sent! 🚀',
        '¡Invitación enviada! Esperando que entre tu rival... ⏳': 'Invite sent! Waiting for opponent... ⏳',
        'Invitación rechazada.': 'Invite declined.',
        'Búsqueda cancelada con éxito 🛑': 'Search cancelled 🛑',
        '⚠️ ¡Tu rival ya arriesgó! Tenés 15 segundos para confirmar tu pin.':
            '⚠️ Opponent locked in! You have 15 seconds to confirm your pin.',
        '⏱️ ¡Tiempo agotado! Se confirma tu posición actual.': '⏱️ Time\'s up! Locking in your current pin.',
        '⏱️ El oponente no respondió a tiempo. Procesando ronda.': '⏱️ Opponent timed out. Processing round.',
        '⏱️ ¡Tiempo agotado en modo Leyenda!': '⏱️ Time\'s up in Legend mode!',
        '¡Ya completaste el reto de hoy! Volvé mañana. ⏳': 'You already completed today\'s challenge! Come back tomorrow. ⏳',
        '¡Ya completaste el reto de hoy desde otro dispositivo! Volvé mañana. ⏳':
            'You already completed today\'s challenge on another device! Come back tomorrow. ⏳',
        '🏆 ¡Victoria por abandono! Tu oponente se retiró de la cancha.':
            '🏆 Victory by forfeit! Your opponent left the match.',
        'El creador cerró esta sala privada.': 'The host closed this private room.',
        'El creador de la sala no respondió a tiempo. ❌': 'The room host didn\'t respond in time. ❌',
        'Buscando rival en el vestuario... ⏳': 'Looking for an opponent in the locker room... ⏳',
        'No se pudo conectar al servidor de duelos. Reintentá en unos segundos. 📡':
            'Could not connect to the duel server. Try again in a few seconds. 📡',
        '¡Tu carta fue guardada con éxito! 🏆': 'Your card was saved! 🏆',
        '¡Listo para compartir!': 'Ready to share!',
        'Guardando tu carta...': 'Saving your card...',
        'Error al guardar la carta. Intentá de nuevo.': 'Error saving card. Please try again.',
        '¡Hasta la próxima!': 'See you next time!',
        '¡Escribí algo antes de enviar! ✍️': 'Write something before sending! ✍️',
        '¡Sugerencia enviada! Gracias por el feedback 🏆': 'Feedback sent! Thanks for helping us improve 🏆',
        'No se pudo enviar. Intentá más tarde.': 'Could not send. Try again later.',
        'Esperá un momento...': 'Just a moment...',
        'Esperá que cargue el catálogo...': 'Wait for the catalog to finish loading...',
        'Esperá que cargue el catálogo de estadios...': 'Wait for the stadium catalog to load...',
        'Esperá un segundo que termine de cargar el catálogo...': 'Wait a second for the catalog to load...',
        'Esperá un segundo que termine de cargar el catálogo de estadios... ⚽':
            'Wait a second for the stadium catalog to load... ⚽',
        'Cargando el catálogo de estadios... ⚽': 'Loading stadium catalog... ⚽',
        'Cargando Desafío 24 Horas... ⚽': 'Loading 24-Hour Challenge... ⚽',
        '🎯 ¡Desafío 24hs iniciado! Jugá tus 5 canchas para generar el link.':
            '🎯 24h Challenge started! Play 5 stadiums to generate your link.',
        'Video de este estadio no disponible.': 'Video for this stadium is unavailable.',
        'Error de conexión.': 'Connection error.'
    };

    // Traducción de posiciones tácticas y nombres de logros/rangos reutilizados en regex
    const POS_EN = {
        'Arquero': 'Goalkeeper',
        'Defensor Central': 'Center Back',
        'Lateral Der.': 'Right Back',
        'Lateral Izq.': 'Left Back',
        'Medio Defensivo': 'Defensive Mid.',
        'Mediocentro': 'Central Mid.',
        'Medio Ofensivo': 'Attacking Mid.',
        'Medio Izq.': 'Left Mid.',
        'Medio Der.': 'Right Mid.',
        'Extremo Izq.': 'Left Winger',
        'Extremo Der.': 'Right Winger',
        'Segundo Delantero': 'Second Striker',
        'Delantero Centro': 'Striker',
        'Director Técnico': 'Manager'
    };

    const DIFF_EN = {
        'PROMESA': 'ROOKIE', 'Promesa': 'Rookie', 'promesa': 'rookie',
        'CRACK': 'PRO', 'Crack': 'Pro', 'crack': 'pro',
        'LEYENDA': 'LEGEND', 'Leyenda': 'Legend', 'leyenda': 'legend'
    };

    const RANK_NAME_EN = {
        'Amateur': 'Amateur',
        'Promesa': 'Prospect',
        'Pibe': 'Youth Star',
        'Reserva': 'Reserve',
        'Volante': 'Midfielder',
        'Enganche': 'Playmaker',
        'Goleador': 'Striker',
        'Crack': 'Baller',
        'Ídolo': 'Idol',
        'Capitán': 'Captain',
        'Galáctico': 'Galactico',
        'Leyenda': 'Legend',
        'Inmortal': 'Immortal',
        'Mito': 'Myth',
        'Dios del Fútbol': 'Football God'
    };

    const LOGRO_BASE_EN = {
        'Catador': 'Critic',
        'Trotamundos': 'Globetrotter',
        'Piloto': 'Pilot',
        'Explorador': 'Explorer',
        'Aventurero': 'Adventurer',
        'Constante': 'Consistent',
        'Récord': 'Record Breaker',
        'Acumulador': 'XP Hunter',
        'Dominante': 'Dominator'
    };

    const UNIT_EN = {
        'califs': 'ratings',
        'trivias': 'trivias',
        'partidas': 'matches',
        'ligas': 'leagues',
        'vuelos': 'flights',
        'días': 'days',
        'victorias': 'wins',
        'pts': 'pts',
        'XP': 'XP'
    };

    const TIER_SHORT_EN = {
        'BRONCE': 'BRONZE', 'PLATA': 'SILVER', 'ORO': 'GOLD',
        'ESMERALDA': 'EMERALD', 'ZAFIRO': 'SAPPHIRE', 'ÍCONO': 'ICON'
    };

    // =========================================================================
    // 2. REGLAS REGEX PARAMETRIZADAS (DINÁMICOS)
    // =========================================================================
    const PATTERNS_ES_TO_EN = [
        // Online indicator
        [/^(\d+)\s+en\s+l[ií]nea$/i, '$1 online'],
        // Niveles
        [/^NIVEL\s+(\d+)$/, 'LEVEL $1'],
        [/^Nivel\s+(\d+)$/, 'Level $1'],
        [/^NV\.\s*(\d+)$/i, 'LVL $1'],
        [/^NV\.\s*(\d+)\s*·\s*(.+)$/i, (_, n, r) => {
            const k = Object.keys(RANK_NAME_EN).find(x => x.toUpperCase() === r.trim().toUpperCase());
            return `LVL ${n} · ${(k ? RANK_NAME_EN[k] : r.trim()).toUpperCase()}`;
        }],
        [/^para el Nivel\s+(\d+)(\s*🚀)?$/i, 'to Level $1$2'],
        [/^NIVEL\s+(\d+)\s+ALCANZADO(?:\s*·\s*(.+))?$/, (_, n, t) =>
            `LEVEL ${n} REACHED${t ? ' · ' + (TIER_SHORT_EN[t.trim()] || t.trim()) : ''}`],
        [/^Nivel\s+(\d+)\/4\s+para\s+desbloquear\s+Once$/, 'Level $1/4 to unlock Starting XI'],
        // Rondas y temporizadores
        [/^Ronda\s+(\d+)\s*\/\s*(\d+)$/, 'Round $1/$2'],
        [/^Ronda\s+(\d+)\s+de\s+(\d+)$/i, 'Round $1 of $2'],
        [/^(\d+)\s+PTS\s*·\s*RONDA\s+(\d+)\s+DE\s+(\d+)$/, '$1 PTS · ROUND $2 OF $3'],
        [/^Próximo en:\s*(.+)$/, 'Next in: $1'],
        [/^Diario\s+\(([^)]+)\)$/, 'Daily ($1)'],
        [/^RETO DIARIO\s*·\s*PUESTO #(\d+)$/, 'DAILY CHALLENGE · RANK #$1'],
        // GRL / OVR
        [/^GRL\s+(\d+)$/, 'OVR $1'],
        [/^\+1\s+GRL$/, '+1 OVR'],
        [/^(\d+)\/(\d+)\s+GRL$/, '$1/$2 OVR'],
        [/^(🚀\s*)?EN ASCENSO\s*·\s*GRL\s*(\d+)$/i, '$1RISING · OVR $2'],
        [/^(.+)\s*·\s*GRL\s*(\d+)$/, (_, a, n) => `${traducirTexto(a.trim())} · OVR ${n}`],
        [/^Requiere\s+(\d+)\s+GRL$/, 'Requires $1 OVR'],
        [/^GRL\s+Once\s+Inicial:\s*(\d+)$/, 'Starting XI OVR: $1'],
        [/^Tu\s+GRL\s+Once\s+Inicial:\s*(\d+)$/, 'Your Starting XI OVR: $1'],
        [/^Tu\s+GRL\s+(\d+)\s*·\s*Rival\s+GRL\s+(\d+)$/, 'Your OVR $1 · Rival OVR $2'],
        // Stats & récords
        [/^(\d+)V\s+1v1$/, '$1W 1v1'],
        [/^(\d+)V$/, '$1W'],
        [/^(\d+)V\s*-\s*(\d+)D$/, '$1W - $2L'],
        // Veredictos de revelación de ronda
        [/^🎯\s*¡TIRO AL ÁNGULO!\s*·\s*A\s+(.+)$/, '🎯 TOP CORNER! · $1 away'],
        [/^⚽\s*¡AL TRAVESAÑO!\s*·\s*A\s+(.+)$/, '⚽ OFF THE CROSSBAR! · $1 away'],
        [/^💨\s*CERCA DEL PALO\s*·\s*A\s+(.+)$/, '💨 CLOSE TO THE POST · $1 away'],
        [/^📍\s*UBICADO A\s+(.+)$/, '📍 $1 AWAY'],
        [/^(\d+)G\s*-\s*(\d+)P$/, '$1W - $2L'],
        [/^(\d+)\s+PG$/, '$1 W'],
        [/^(\d+)\s+D[ií]as?$/i, (_, n) => `${n} ${Number(n) === 1 ? 'Day' : 'Days'}`],
        [/^Racha\s+(\d+)d$/, '$1d Streak'],
        [/^(\d+)\s+Jugad[oa]s$/, '$1 Played'],
        [/^(\d+)\s+Jugadores$/, '$1 Players'],
        [/^(\d+)\s+Estadios$/, '$1 Stadiums'],
        [/^(\d+)\s+canchas$/, '$1 stadiums'],
        [/^(\d+)\s+T[ií]tulos?$/, (_, n) => `${n} ${Number(n) === 1 ? 'Title' : 'Titles'}`],
        [/^Precisi[oó]n Global:\s*(\d+)%$/, 'Overall Accuracy: $1%'],
        [/^(\d+)\s+Tiros?\s+al\s+[ÁA]ngulo\s+\(<15 km\)$/, (_, n) => `${n} ${Number(n) === 1 ? 'Top-Corner Shot' : 'Top-Corner Shots'} (<15 km)`],
        [/^([+\-\d.,]+)\s+A FAVOR$/, '$1 AHEAD'],
        [/^VOS:\s*(.+)$/, 'YOU: $1'],
        [/^🎯\s*VOS:\s*(.+)$/, '🎯 YOU: $1'],
        // Dificultad y modos
        [/^DESPEGAR EN\s+(PROMESA|CRACK|LEYENDA)$/, (_, d) => `PLAY ON ${DIFF_EN[d] || d}`],
        [/^1v1 EN VIVO\s*·\s*(PROMESA|CRACK|LEYENDA)$/, (_, d) => `LIVE 1v1 · ${DIFF_EN[d] || d}`],
        [/^Modo:\s*(PROMESA|CRACK|LEYENDA|FACIL|MEDIO|DIFICIL)$/i, (_, d) => {
            const m = { PROMESA: 'ROOKIE', FACIL: 'ROOKIE', CRACK: 'PRO', MEDIO: 'PRO', LEYENDA: 'LEGEND', DIFICIL: 'LEGEND' };
            return `Mode: ${m[d.toUpperCase()] || d.toUpperCase()}`;
        }],
        [/^ESTADIO REVELADO\s*·\s*(.+)$/, 'STADIUM REVEALED · $1'],
        [/^RESULTADO DEL DÍA\s*·\s*(.+)$/, 'TODAY\'S RESULT · $1'],
        [/^Buscando rival \(([^)]+)\)\.\.\.$/, (_, d) => `Searching for opponent (${DIFF_EN[d] || d})...`],
        [/^SALA #([A-Z0-9-]+)$/i, 'ROOM #$1'],
        [/^Mis 24hs \((\d+)\)\s*→$/, 'My 24h ($1) →'],
        [/^Tu marca:\s*([\d.,]+)\s*pts$/, 'Your score: $1 pts'],
        [/^Vos\s+([\d.,]+)$/, 'You $1'],
        [/^(.+)\s+\(Vos\)$/, '$1 (You)'],
        [/^Lidera por\s+(\d+)\s+pts$/, 'Leading by $1 pts'],
        [/^¡Tu rival ya arriesgó! Te quedan (\d+)s$/, 'Opponent locked in! $1s left'],
        [/^Desaf[ií]o contra\s+(.+)$/, 'Challenge vs $1'],
        [/^¡(.+) te desafi[oó]!$/, '$1 challenged you!'],
        [/^¡GANÓ\s+(.+)!$/, '$1 WON!'],
        [/^Cargando perfil de\s+(.+)\.\.\.$/, 'Loading $1\'s profile...'],
        [/^Ver carta de\s+(.+)$/, 'View $1\'s card'],
        [/^Once de\s+(.+)$/, '$1\'s Starting XI'],
        [/^Formaci[oó]n\s+([0-9-]+)\s*·\s*(.+)$/, 'Formation $1 · $2'],
        [/^Desafiar al Once de\s+(.+)$/, 'Challenge $1\'s Starting XI'],
        [/^([A-Z]{2,3})\s*—\s*(.+)$/, (_, code, name) => `${code} — ${POS_EN[name.trim()] || name.trim()}`],
        // Logros dinámicos
        [/^(Catador|Trotamundos|Piloto|Explorador|Aventurero|Constante|Récord|Acumulador|Dominante)\s+(\d+)$/, (_, b, n) => `${LOGRO_BASE_EN[b] || b} ${n}`],
        [/^Lleg[aá] a\s+([\d.,]+)\s+([a-zA-ZáéíóúñÁÉÍÓÚÑ]+)$/, (_, n, u) => `Reach ${n} ${UNIT_EN[u] || u}`],
        [/^([\d.,]+)\s+de\s+([\d.,]+)\s+([a-zA-ZáéíóúñÁÉÍÓÚÑ]+)$/, (_, a, b, u) => `${a} of ${b} ${UNIT_EN[u] || u}`],
        [/^([\d.,]+)\/([\d.,]+)\s+([a-zA-ZáéíóúñÁÉÍÓÚÑ]+)$/, (_, a, b, u) => `${a}/${b} ${UNIT_EN[u] || u}`],
        // Rangos de nivel (e.g. "Volante Lvl 10" -> "Midfielder Lvl 10")
        [/^(Amateur|Promesa|Pibe|Reserva|Volante|Enganche|Goleador|Crack|Ídolo|Capitán|Galáctico|Leyenda|Inmortal|Mito|Dios del Fútbol)(\s+Lvl\s+\d+)?$/, (_, r, lvl) => `${RANK_NAME_EN[r] || r}${lvl || ''}`],
        [/^Ahora sos\s+(.+)$/, (_, r) => `You are now ${traducirTexto(r)}`],
        // Toasts dinámicos frecuentes
        [/^¡Bienvenido,\s*(.+)! 🎉$/, 'Welcome, $1! 🎉'],
        [/^¡Rival encontrado:\s*(.+)! 🚀$/, 'Opponent found: $1! 🚀'],
        [/^¡Rival conectado:\s*(.+)! Sincronizando cancha\.\.\. 🚀$/, 'Opponent connected: $1! Syncing stadium... 🚀'],
        [/^¡Conectado con\s*(.+)! Que empiece el partido\.\.\. 🚀$/, 'Connected with $1! Let the match begin... 🚀'],
        [/^¡\+?([\d.,]+)\s+XP acreditados a tu cuenta!$/, '+$1 XP credited to your account!'],
        [/^¡Ganaste el partido! \+(\d+) SP y \+([\d.,]+) XP 🔥$/, 'You won the match! +$1 SP and +$2 XP 🔥'],
        [/^Derrota\. Sumaste \+([\d.,]+) XP\. ¡A entrenar para la revancha! ⚽$/, 'Defeat. You earned +$1 XP. Train up for the rematch! ⚽'],
        [/^El apodo "(.+)" ya est[aá] en uso 🚫$/, 'The nickname "$1" is already taken 🚫'],
        [/^El apodo "(.+)" ya pertenece a otro jugador(?:\. Elegí otro)? 🚫$/, 'The nickname "$1" belongs to another player 🚫'],
        [/^¡Este futbolista se desbloquea en el Nivel (\d+)!(?: Seguí sumando XP)? 🔒$/, 'This player unlocks at Level $1! 🔒'],
        [/^¡Elegiste a (.+) como tu capit[aá]n!\s*$/, 'You picked $1 as your captain!'],
        [/^¡Récord actualizado a nombre de (.+)! 🎉$/, 'Record updated under $1! 🎉'],
        [/^🏟️ Explorando:\s*(.+)$/, '🏟️ Exploring: $1'],
        [/^¡(.+) jugó tu Desafío 24hs! Revisalo en StadiumGuessr → Mis 24hs\.$/, '$1 played your 24h Challenge! Check StadiumGuessr → My 24h.'],
        [/^¡Invitación enviada a (.+)! Le aparecerá en su pantalla 🚀$/, 'Invite sent to $1! It will appear on their screen 🚀'],
        [/^Ya le enviaste una invitación pendiente a (.+) ⏳$/, 'You already have a pending invite to $1 ⏳'],
        [/^¡Te uniste a la liga:\s*(.+)! 👥🔥$/, 'Joined league: $1! 👥🔥'],
        [/^¡Liga creada:\s*(.+)! 👥🔥$/, 'League created: $1! 👥🔥'],
        [/^¡Link de (.+) copiado! Pegalo donde quieras compartirlo 📋$/, 'Link for $1 copied! Paste anywhere to share 📋'],
        [/^Desafío enviado a (.+) \(([^)]+)\)\.\.\. ⏳$/, (_, r, d) => `Challenge sent to ${r} (${DIFF_EN[d] || d})... ⏳`],
        [/^(.+) no respondió al desafío a tiempo\. ⏱️$/, '$1 didn\'t respond to the challenge in time. ⏱️'],
        [/^⏰ El Desafío 24hs de (.+) ya expiró\. ¡Creá uno nuevo para retarlo!$/, '⏰ $1\'s 24h Challenge expired. Create a new one to challenge them!'],
        [/^¡Mano a mano contra (.+)! Objetivo:\s*([\d.,]+)\s*pts\.$/, 'Head-to-head vs $1! Target: $2 pts.'],
        [/^Tu equipo promedia\s*(\d+\s*GRL)\s*·\s*Eleg[ií] una copa para competir:$/, (_, ovr) => `Your squad averages ${ovr.replace('GRL', 'OVR')} · Pick a cup to compete:`],
        [/^Acertaste (\d+) de 5 estadios$/, 'You got $1 out of 5 stadiums right'],
        [/^(\d+) de 5 aciertos/, '$1 of 5 correct']
    ];

    function traducirTexto(raw) {
        if (!raw || typeof raw !== 'string') return raw;
        const lead = raw.match(/^\s*/)[0];
        const trail = raw.match(/\s*$/)[0];
        const core = raw.trim();
        if (!core || core.length < 2) return raw;

        // 1. Coincidencia exacta
        if (Object.prototype.hasOwnProperty.call(EXACT_ES_TO_EN, core)) {
            return lead + EXACT_ES_TO_EN[core] + trail;
        }
        // 2. Coincidencia exacta en POS_EN / RANK_NAME_EN
        if (Object.prototype.hasOwnProperty.call(POS_EN, core)) {
            return lead + POS_EN[core] + trail;
        }
        // 3. Reglas regex
        for (let i = 0; i < PATTERNS_ES_TO_EN.length; i++) {
            const [re, rep] = PATTERNS_ES_TO_EN[i];
            if (re.test(core)) {
                return lead + core.replace(re, rep) + trail;
            }
        }
        return raw;
    }

    // =========================================================================
    // 3. MOTOR DOM REVERSIBLE (WeakMap + MutationObserver)
    // =========================================================================
    const origTextMap = new WeakMap();
    const origAttrMap = new WeakMap();
    const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE']);
    const ATTRS_TO_TRANSLATE = ['placeholder', 'title', 'aria-label'];
    let observer = null;
    let isApplying = false;

    function debeIgnorarElemento(el) {
        if (!el || el.nodeType !== 1) return false;
        if (SKIP_TAGS.has(el.tagName)) return true;
        if (el.dataset && el.dataset.noI18n === 'true') return true;
        if (el.id === 'lang-toggle-btn' || el.closest?.('#lang-toggle-btn')) return true;
        // Nunca traducir apodos de usuarios ni nombres propios de estadios/clubes en celdas específicas
        if (el.classList) {
            if (el.classList.contains('fut-name') || el.id === 'sg2-hub-nick' || el.id === 'hero-profile-nick') {
                return true;
            }
        }
        return false;
    }

    function traducirAtributos(el, toEn) {
        if (!el || el.nodeType !== 1 || debeIgnorarElemento(el)) return;
        let saved = origAttrMap.get(el);
        for (let i = 0; i < ATTRS_TO_TRANSLATE.length; i++) {
            const attr = ATTRS_TO_TRANSLATE[i];
            if (!el.hasAttribute(attr)) continue;
            const cur = el.getAttribute(attr);
            if (toEn) {
                if (!saved) { saved = {}; origAttrMap.set(el, saved); }
                if (!(attr in saved)) saved[attr] = cur;
                const tr = traducirTexto(saved[attr]);
                if (tr !== cur) el.setAttribute(attr, tr);
            } else if (saved && attr in saved) {
                if (cur !== saved[attr]) el.setAttribute(attr, saved[attr]);
            }
        }
    }

    function procesarNodoTexto(node, toEn) {
        if (!node || node.nodeType !== 3) return;
        const parent = node.parentElement;
        if (!parent || debeIgnorarElemento(parent)) return;

        const cur = node.nodeValue;
        if (toEn) {
            if (!cur || !cur.trim()) return;
            let orig = origTextMap.get(node);
            // Si el JS reemplazó dinámicamente el texto español del nodo, actualizamos orig
            if (orig === undefined) {
                orig = cur;
                origTextMap.set(node, orig);
            } else if (traducirTexto(orig) !== cur) {
                orig = cur;
                origTextMap.set(node, orig);
            }
            const tr = traducirTexto(orig);
            if (tr !== cur) {
                node.nodeValue = tr;
            }
        } else {
            const orig = origTextMap.get(node);
            if (orig !== undefined && cur !== orig) {
                node.nodeValue = orig;
            }
        }
    }

    function traducirSubarbol(root, toEn) {
        if (!root) return;
        if (root.nodeType === 3) {
            procesarNodoTexto(root, toEn);
            return;
        }
        if (root.nodeType !== 1 && root.nodeType !== 9) return;
        if (root.nodeType === 1) {
            if (debeIgnorarElemento(root)) return;
            traducirAtributos(root, toEn);
        }

        const walker = document.createTreeWalker(
            root,
            NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
            {
                acceptNode: function (n) {
                    if (n.nodeType === 1 && debeIgnorarElemento(n)) {
                        return NodeFilter.FILTER_REJECT;
                    }
                    return NodeFilter.FILTER_ACCEPT;
                }
            }
        );

        let n;
        while ((n = walker.nextNode())) {
            if (n.nodeType === 3) {
                procesarNodoTexto(n, toEn);
            } else if (n.nodeType === 1) {
                traducirAtributos(n, toEn);
            }
        }
    }

    function actualizarMetadatos(lang) {
        try {
            document.documentElement.lang = lang;
            document.documentElement.dataset.lang = lang;
            if (lang === 'en') {
                document.title = 'Estadios Virtuales | Guess the Football Stadium from the Sky';
                const desc = document.querySelector('meta[name="description"]');
                if (desc) {
                    if (!desc.dataset.origContent) desc.dataset.origContent = desc.getAttribute('content') || '';
                    desc.setAttribute('content', 'Can you recognize a football stadium from the sky? Play StadiumGuessr free, pinpoint world stadiums in aerial flyovers, and build your Starting XI in Career Mode.');
                }
            } else {
                document.title = 'Estadios Virtuales | Juego de Adivinar Estadios y Sobrevuelos Aéreos';
                const desc = document.querySelector('meta[name="description"]');
                if (desc && desc.dataset.origContent) {
                    desc.setAttribute('content', desc.dataset.origContent);
                }
            }
        } catch (_) {}
    }

    function actualizarBotonIdioma() {
        const btn = document.getElementById('lang-toggle-btn');
        if (!btn) return;
        const isEn = currentLang === 'en';
        btn.classList.toggle('is-en', isEn);
        btn.setAttribute('aria-label', isEn ? 'Switch language to Spanish' : 'Cambiar idioma a Inglés');
        btn.setAttribute('title', isEn ? 'Cambiar a Español' : 'Switch to English');
        const esSpan = btn.querySelector('.lang-opt-es');
        const enSpan = btn.querySelector('.lang-opt-en');
        const mobSpan = btn.querySelector('.lang-mob-code');
        if (esSpan) esSpan.classList.toggle('active', !isEn);
        if (enSpan) enSpan.classList.toggle('active', isEn);
        if (mobSpan) mobSpan.textContent = isEn ? 'EN' : 'ES';
    }

    function iniciarObserver() {
        if (observer || !document.body) return;
        observer = new MutationObserver((mutations) => {
            if (isApplying || currentLang !== 'en') return;
            isApplying = true;
            try {
                for (let i = 0; i < mutations.length; i++) {
                    const m = mutations[i];
                    if (m.type === 'characterData') {
                        procesarNodoTexto(m.target, true);
                    } else if (m.type === 'childList') {
                        for (let j = 0; j < m.addedNodes.length; j++) {
                            traducirSubarbol(m.addedNodes[j], true);
                        }
                    } else if (m.type === 'attributes') {
                        traducirAtributos(m.target, true);
                    }
                }
            } finally {
                isApplying = false;
            }
        });
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ATTRS_TO_TRANSLATE
        });
    }

    function detenerObserver() {
        if (observer) {
            observer.disconnect();
            observer = null;
        }
    }

    function aplicarIdioma(lang, persistir) {
        const target = (lang === 'en') ? 'en' : 'es';
        currentLang = target;
        window.EV_LANG = target;
        if (persistir) {
            try { localStorage.setItem(STORAGE_KEY, target); } catch (_) {}
        }
        actualizarMetadatos(target);
        actualizarBotonIdioma();

        if (!document.body) return;

        isApplying = true;
        try {
            if (target === 'en') {
                traducirSubarbol(document.body, true);
                iniciarObserver();
            } else {
                detenerObserver();
                traducirSubarbol(document.body, false);
            }
        } finally {
            isApplying = false;
        }

        // Notificar a componentes que quieran refrescar labels dinámicos (online, timer, etc.)
        try {
            window.dispatchEvent(new CustomEvent('ev:langchange', { detail: { lang: target } }));
        } catch (_) {}
    }

    // API pública global
    window.evIsEn = function () { return currentLang === 'en'; };
    window.evGetLang = function () { return currentLang; };
    window.evTr = function (esText) { return currentLang === 'en' ? traducirTexto(esText) : esText; };
    window.setIdiomaEV = function (lang) { aplicarIdioma(lang, true); };
    window.toggleIdiomaEV = function () {
        aplicarIdioma(currentLang === 'en' ? 'es' : 'en', true);
    };

    // Inicialización al cargar DOM
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => aplicarIdioma(currentLang, false));
    } else {
        aplicarIdioma(currentLang, false);
    }
})();
