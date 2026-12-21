// =============================================================================
// 🌐 ESTADIOS VIRTUALES — MOTOR TRILINGÜE (ESPAÑOL / ENGLISH / PORTUGUÊS)
// =============================================================================
// - Idioma por defecto: Español ('es'). Respeta ?lang=es|en|pt y la elección guardada en localStorage
// - Cero impacto en español (0% overhead cuando EV_LANG === 'es')
// - Cambio en vivo sin pérdida ES <-> EN <-> PT (WeakMap de originales + último valor)
// - Carga modular de paquetes extra (ej. js/i18n_pt.js -> window.__EV_I18N_PACKS.pt)
// =============================================================================

(function () {
    'use strict';

    const STORAGE_KEY = 'ev_lang';
    const SUPPORTED = new Set(['es', 'en', 'pt']);

    function detectarIdiomaInicial() {
        try {
            const params = new URLSearchParams(window.location.search);
            const q = (params.get('lang') || '').trim().toLowerCase();
            if (SUPPORTED.has(q)) {
                localStorage.setItem(STORAGE_KEY, q);
                return q;
            }
        } catch (_) {}
        try {
            const saved = (localStorage.getItem(STORAGE_KEY) || '').trim().toLowerCase();
            if (SUPPORTED.has(saved)) return saved;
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
        'Iniciá sesión': 'Sign in',
        'Iniciar sesión con Google': 'Sign in with Google',
        'Si querés que tu progreso se sincronice en todos tus dispositivos, ¡iniciá sesión con Google!':
            'Want to sync your progress across all your devices? Sign in with Google!',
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
        'Estadios Virtuales es un juego web gratuito para poner a prueba cuánto conocés las canchas del fútbol argentino y mundial. Mirá los sobrevuelos aéreos, adiviná la ubicación en StadiumGuessr, competí en Desafíos de Capacidad 1 vs 1, recorré el Atlas Mundial y armá tu once ideal con amigos.':
            'Estadios Virtuales is a free web game to test how well you know football stadiums around the world. Watch aerial flyovers, pinpoint locations in StadiumGuessr, compete in 1 vs 1 Capacity Challenges, explore the World Atlas, and build your Starting XI with friends.',
        '¿Qué es StadiumGuessr y cómo se juega?': 'What is StadiumGuessr and how do you play?',
        'Es un juego de geolocalización donde mirás un video aéreo sin marcas de un estadio y tenés que clavar un pin en el mapa satelital lo más cerca posible para sumar hasta 5.000 puntos por ronda.':
            'It\'s a geolocation game where you watch an unmarked aerial flyover of a stadium and drop a pin on the map as close as possible to score up to 5,000 points per round.',
        '¿Es 100% gratis?': 'Is it 100% free?',
        'Sí, podés jugar en solitario, el Reto Diario de 5 canchas o crear salas privadas con amigos de forma libre y sin instalar nada.':
            'Yes! You can play Solo, the 5-stadium Daily Challenge, or create private rooms with friends completely free with no downloads.',
        '¿Qué estadios y ligas incluye?': 'Which stadiums and leagues are included?',
        'Más de 290 estadios de Argentina (Primera y Ascenso), España, Inglaterra, Italia, Brasil, Chile, México, Estados Unidos, copas y sedes del Mundial 2026.':
            'Over 290 stadiums across England, Spain, Italy, Germany, France, Argentina, Brazil, Mexico, the United States, cup finals, and 2026 World Cup venues.',
        '¿Qué son los Desafíos de Capacidad y las Misiones Diarias?': 'What are Capacity Challenges and Daily Missions?',
        'En Desafíos de Capacidad podés ordenar 5 canchas por cantidad de espectadores (Top 5) o competir en ¿Cuál es más grande? en racha individual, 1 vs 1 en vivo a 7 rondas con Muerte Súbita o en sala privada con amigos. Además, cada día tenés 3 Misiones Diarias para sumar XP extra.':
            'In Capacity Challenges you can rank 5 stadiums by attendance (Top 5) or compete in Which is Bigger? in endless solo streak, live 7-round 1 vs 1 with Sudden Death, or private rooms with friends. Plus, 3 Daily Missions refresh every day for bonus XP.',
        '¿Qué es el Modo Carrera y las cartas?': 'What are Career Mode and Player Cards?',
        'Te permite armar tu club, elegir tu DT con sinergias tácticas y desbloquear cartas coleccionables de jugadores a medida que sumás experiencia (XP).':
            'Build your club, choose your manager with tactical synergies, and unlock collectible player cards as you earn XP.',
        '¿En qué idiomas se puede jugar?': 'What languages are available?',
        'La plataforma está disponible en Español, Inglés y Portugués. Podés cambiar de idioma en cualquier momento desde el selector de la barra superior.':
            'The platform is available in Spanish, English, and Portuguese. You can switch languages anytime from the top bar selector.',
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
        'PROMESA · 0.8x': 'ROOKIE · 0.8x',
        'CRACK · 1.0x': 'PRO · 1.0x',
        'LEYENDA · 1.5x': 'LEGEND · 1.5x',
        'DESAFÍO 24HS': '24H CHALLENGE',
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
        'VER RESULTADOS FINALES': 'VIEW FINAL RESULTS',
        '🎯 ¡AL ÁNGULO!': '🎯 TOP BINS!',
        '⚽ ¡AL TRAVESAÑO!': '⚽ OFF THE CROSSBAR!',
        '💨 CERCA DEL PALO': '💨 CLOSE TO THE POST',
        '🗺️ EN OTRA CIUDAD': '🗺️ WRONG CITY',
        '🛰️ A LA ESTRATÓSFERA': '🛰️ INTO OUTER SPACE',
        'Ver pistas de Promesa': 'View Rookie hints',
        'Ayuda (Promesa)': 'Hints (Rookie)',
        'PISTAS': 'HINTS',
        'País': 'Country',
        'País:': 'Country:',
        'Capacidad': 'Capacity',
        'Trivia': 'Trivia',
        'Trivia:': 'Trivia:',
        'VOS': 'YOU',
        'Vos': 'You',
        'RIVAL': 'RIVAL',
        'Rival': 'Rival',
        'Duelo de puntos': 'Points duel',
        'Esperando que tu rival confirme': 'Waiting for opponent to lock in',
        'Esperando al rival...': 'Waiting for opponent...',
        'Esperando oponente...': 'Waiting for opponent...',
        'Sala activa · Esperando a tu rival...': 'Room live · Waiting for your opponent...',
        'Tu rival te está esperando': 'Your opponent is waiting',
        'Avance automático en': 'Next round in',
        '· Auto en': '· Auto in',
        'Ronda:': 'Round:',
        'Acumulado:': 'Total:',
        'Total 1v1:': '1v1 Total:',
        'Desglose por ronda': 'Round breakdown',
        'DESGLOSE COMPARATIVO (5 RONDAS)': 'HEAD-TO-HEAD BREAKDOWN (5 ROUNDS)',
        'VOS vs RIVAL': 'YOU vs RIVAL',
        'Historial mutuo': 'Head-to-head record',
        'Primer duelo': 'First duel',
        'Botín victoria 1v1': '1v1 victory reward',
        'Experiencia de duelo': 'Duel experience',
        'EN EL MANO A MANO!': 'IN THE HEAD-TO-HEAD!',
        'DE CRACKS!': 'OF CHAMPIONS!',
        'EN EL DUELO': 'IN THE DUEL',
        '¡VICTORIA!': 'VICTORY!',
        'VICTORIA': 'VICTORY',
        'DERROTA': 'DEFEAT',
        'EMPATE': 'DRAW',
        '¡EMPATE DE CRACKS!': 'EPIC DRAW!',
        '¡VICTORIA POR ABANDONO!': 'VICTORY BY FORFEIT!',
        'Tu oponente abandonó la sesión o se quedó sin datos.': 'Your opponent left the match or disconnected.',
        'Tu oponente salió de la pestaña durante la ronda y perdió por Fair Play.': 'Your opponent left the tab during the round and forfeited under Fair Play rules.',
        'DERROTA POR ABANDONO': 'DEFEAT BY FORFEIT',
        'DESCONECTADO POR INACTIVIDAD': 'DISCONNECTED FOR INACTIVITY',
        'Saliste de la pestaña durante una ronda activa del 1 vs 1. Por Fair Play, el partido se dio por perdido.': 'You left the tab during an active 1v1 round. Under Fair Play rules, the match was forfeited.',
        'Permaneciste demasiado tiempo fuera de la partida y el duelo se dio por perdido.': 'You stayed away from the match too long and the duel was forfeited.',
        '🚫 Partido perdido por abandono: saliste de la pestaña durante la ronda.': '🚫 Match forfeited: you left the tab during an active round.',
        '⚠️ Aviso Fair Play (1/1): no salgas de la pestaña durante la ronda. Si volvés a salir se contará como abandono.': '⚠️ Fair Play Warning (1/1): stay on this tab during the round. Leaving again will count as a forfeit.',
        'Aviso Fair Play (1/1): no salgas de la pestaña o perderás el partido': 'Fair Play Warning (1/1): stay on this tab or you will forfeit',
        '⚠️ Aviso Fair Play (1/1): no salgas de la pestaña durante la ronda. Si volvés a salir se anulará la partida.': '⚠️ Fair Play Warning (1/1): stay on this tab during the round. Leaving again will void this match.',
        '⚠️ Aviso Fair Play (1/1): no salgas de la pestaña durante la ronda. Si volvés a salir perderás los puntos de esta ronda.': '⚠️ Fair Play Warning (1/1): stay on this tab during the round. Leaving again will forfeit this round (0 pts).',
        'PARTIDA ANULADA': 'MATCH VOIDED',
        'Saliste de la pestaña durante una ronda activa. Por Fair Play, el puntaje no fue registrado en el ranking.': 'You left the tab during an active round. Under Fair Play rules, this score was not submitted to the leaderboard.',
        '🚫 Partida anulada por Fair Play: saliste de la pestaña durante la ronda.': '🚫 Match voided under Fair Play: you left the tab during an active round.',
        '🚫 Ronda anulada (0 pts): saliste de la pestaña durante el Reto Diario.': '🚫 Round voided (0 pts): you left the tab during the Daily Challenge.',
        'CERRAR': 'CLOSE',
        'Partida de práctica · No registrada en ranking': 'Practice round · Not submitted to leaderboard',
        'El DT aporta +1 GRL y Química al equipo automáticamente y no requiere entrenamiento con SP. 📋': 'Your Manager automatically adds +1 OVR and Chemistry and does not need SP training. 📋',
        'Quitar DT': 'Remove Manager',
        'Volver a mi Liga': 'Back to my League',
        'Ver Tabla de Posiciones': 'View Standings',
        'VOLVER A MI LIGA': 'BACK TO MY LEAGUE',
        'NUEVO 1 VS 1': 'NEW 1 VS 1',
        'RANKING 1V1': '1V1 RANKINGS',
        'JUGAR 1 VS 1': 'PLAY 1 VS 1',
        'REJUGAR': 'PLAY AGAIN',
        'Rejugar': 'Play Again',
        'JUGAR DE NUEVO': 'PLAY AGAIN',
        'Cambiar': 'Edit',
        'Récord anotado:': 'Score saved:',
        'RUTA DE TUS 5 ESTADIOS': 'YOUR 5-STADIUM ROUTE',
        'BOTÍN SP': 'SP REWARD',
        '¡NUEVO RETO!': 'NEW CHALLENGE!',
        '¡Nuevo reto disponible!': 'New challenge available!',
        '🏆 ¡Victoria por abandono! Tu oponente se retiró de la cancha.': '🏆 Victory by forfeit! Your opponent left the match.',
        '⚠️ ¡Tu rival ya arriesgó! Tenés 15 segundos para confirmar tu pin.': '⚠️ Opponent locked in! You have 15 seconds to lock your pin.',
        '⏱️ ¡Tiempo agotado en modo Leyenda!': '⏱️ Time\'s up in Legend mode!',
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
        '¡MISIÓN COMPLETADA!': 'MISSION COMPLETE!',
        '¡Misión Completada!': 'Mission Complete!',
        '¡RETO DIARIO COMPLETADO!': 'DAILY CHALLENGE COMPLETE!',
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
        'Desafío Finalizado': 'Challenge Complete',
        'Consejo:': 'Tip:',
        'Arrastrá las tarjetas directamente a su lugar. Hacé clic en las fotos para ver tribunas.':
            'Drag cards straight into place. Click photos to inspect the stands.',
        'Arrastrá o tocá las tarjetas para ordenarlas · de': 'Drag or tap cards to sort · from',
        'aforo': 'capacity',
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
        'Error de conexión.': 'Connection error.',

        // =====================================================================
        // FASE 2: MODO CARRERA COMPLETO (PIZARRA, LIGAS, COPAS, SIMULADOR, CAMPEONES)
        // =====================================================================
        'MODO': 'CAREER',
        'CARRERA': 'MODE',
        'PIZARRA': 'TACTICS',
        'TÁCTICA': 'BOARD',
        'Tu Once Inicial': 'Your Starting XI',
        'Tu Once': 'Your XI',
        'GRL': 'OVR',
        'GRL EQUIPO': 'TEAM OVR',
        'QUÍMICA': 'CHEMISTRY',
        'SP DISP.': 'AVAIL. SP',
        'TÍTULOS': 'TITLES',
        'Elegir escudo de tu equipo': 'Choose your club crest',
        'GRL Promedio de tu Once Titular (con bonus de química global)': 'Average OVR of your Starting XI (with chemistry bonus)',
        'Promedio por líneas tácticas': 'Average rating by tactical line',
        'Defensa y Arquero': 'Defense & Goalkeeper',
        'Mediocampo': 'Midfield',
        'Delantera': 'Attack',
        'Química de Equipo (Líneas tácticas y rombos por jugador)': 'Team Chemistry (tactical links & player diamonds)',
        'Puntos de Habilidad disponibles para entrenar jugadores': 'Skill Points available to train players',
        'Cambiar formación táctica': 'Switch tactical formation',
        'Autocompletar con tus mejores jugadores': 'Auto-fill with your highest-rated players',
        'Personalizar mi carta': 'Customize my card',
        'Mi Carta': 'My Card',
        'Vaciar cancha': 'Clear pitch',
        'Vacante': 'Empty',
        'Elegir Director Técnico': 'Choose Manager',
        'Quitar titular': 'Remove starter',
        'Quitar DT': 'Remove Manager',
        'Quitar capitanía': 'Remove captaincy',
        'Nombrar Capitán (C)': 'Make Captain (C)',
        'Elegí un futbolista para': 'Choose a player for',
        'Tocá un titular para': 'Tap a starter to',
        'Es Director Técnico (solo asignable en slot DT)': 'Manager card (only assignable in the Manager slot)',
        'NIVEL 4 REQUERIDO': 'LEVEL 4 REQUIRED',
        'Subí al Nivel 4 para desbloquear este modo': 'Reach Level 4 to unlock this mode',
        '¡Este futbolista ya alcanzó el tope de 99 GRL! 👑': 'This player has reached the 99 OVR cap! 👑',
        'El Director Técnico no puede ser el Capitán del equipo. 📋': 'The Manager cannot be the Team Captain. 📋',
        'Un Director Técnico no puede ser el Capitán de campo. 📋': 'A Manager cannot be the on-pitch Captain. 📋',
        'Capitán desmarcado.': 'Captain removed.',
        'Tocá primero una posición en la cancha o el DT para ubicarlo.': 'Tap a pitch position or the Manager slot first.',
        'Puesto liberado.': 'Position cleared.',
        'No tenés futbolistas desbloqueados suficientes.': 'You don\'t have enough unlocked players yet.',
        '¡Equipo completado con tus mejores futbolistas! 🔥': 'Squad auto-filled with your best players! 🔥',
        'Tu formación ya está completa.': 'Your lineup is already full.',
        'Formación vaciada.': 'Lineup cleared.',
        '¡Un Director Técnico no puede ingresar como futbolista de campo! 📋': 'A Manager cannot play as an outfield player! 📋',
        '¡Posición actualizada en la cancha! 🔄': 'Pitch position updated! 🔄',

        // --- CIRCUITO DE COPAS ---
        'Tu equipo está clasificado para competir': 'Your squad is qualified to compete',
        'Tu equipo promedia': 'Your squad averages',
        '· Elegí una copa para competir:': '· Pick a cup to compete:',
        'Torneo de ascenso y clubes de menor presupuesto (GRL 58 - 66).':
            'Lower-tier tournament against rising clubs (OVR 58 - 66).',
        'Duelos contra clubes de 1ra división de América y Europa (GRL 72 - 80).':
            'Clashes against top-flight clubs from the Americas & Europe (OVR 72 - 80).',
        'Enfrentá a los gigantes de élite mundial (Real Madrid, City, Bayern, PSG) (GRL 83 - 88).':
            'Face the world\'s elite giants (Real Madrid, City, Bayern, PSG) (OVR 83 - 88).',
        'La cumbre absoluta contra las selecciones nacionales del planeta (GRL 78 - 88).':
            'The ultimate stage against the world\'s national teams (OVR 78 - 88).',
        'Trofeo + 6 SP': 'Trophy + 6 SP',
        'Trofeo + 12 SP': 'Trophy + 12 SP',
        'Trofeo + 15 SP': 'Trophy + 15 SP',
        'Trofeo Mundial + 15 SP': 'World Trophy + 15 SP',
        'Continuar': 'Continue',
        'Octavos de Final': 'Round of 16',
        'OCTAVOS DE FINAL': 'ROUND OF 16',
        'Cuartos de Final': 'Quarterfinals',
        'CUARTOS DE FINAL': 'QUARTERFINALS',
        'Semifinal': 'Semifinal',
        'SEMIFINAL': 'SEMIFINAL',
        'Gran Final': 'Grand Final',
        'GRAN FINAL': 'GRAND FINAL',
        'Partido de Copa': 'Cup Match',
        'Mundial de Clubes': 'Club World Cup',
        'Tu equipo necesita al menos 70 GRL o ganar la Copa Desafío para clasificar':
            'Your team needs at least 70 OVR or to win the Challenge Cup to qualify',
        'El Mundial de Clubes requiere al menos 80 GRL o ganar la Copa Continental':
            'The Club World Cup requires at least 80 OVR or winning the Continental Cup',
        'La Copa del Mundo requiere un Once Galáctico de 85+ GRL o ganar el Mundial de Clubes':
            'The World Cup requires an 85+ OVR squad or winning the Club World Cup',

        // --- TEMPORADA DE LIGA ---
        'Elegí tu Liga': 'Choose Your League',
        'Tu Once Inicial competirá en la liga disputando el fixture fecha a fecha.':
            'Your Starting XI will compete matchday by matchday across the full season.',
        'Competir': 'Compete',
        'Reiniciar': 'Reset',
        'Reiniciar temporada o elegir otra liga': 'Reset season or pick another league',
        'PRÓXIMO PARTIDO': 'NEXT MATCH',
        'JUGAR FECHA': 'PLAY MATCHDAY',
        'Simular Todo': 'Sim All',
        'Simular todo': 'Sim all',
        'Simular las fechas restantes automáticamente (1 vez al día · Máx 5 SP)':
            'Auto-simulate remaining matchdays (once per day · Max 5 SP)',
        'Ya usaste tu simulación rápida diaria de hoy (1 liga por día)':
            'You already used today\'s quick sim (1 league per day)',
        'FECHA LIBRE': 'BYE WEEK',
        'Tu Once tiene fecha libre esta jornada.': 'Your Starting XI has a bye week this matchday.',
        'Simular Fecha': 'Sim Matchday',
        'Fecha': 'Matchday',
        '· Todos contra todos': '· Round-robin',
        'Zona de Copas (1º a 4º)': 'Cup Qualification (1st - 4th)',
        'DIF': 'GD',
        'GC': 'GA',
        'Máximo Goleador': 'Top Scorer',
        'Máximo Asistidor': 'Top Assister',
        'Sin goles aún': 'No goals yet',
        'Sin asistencias': 'No assists yet',
        '¡TEMPORADA FINALIZADA!': 'SEASON COMPLETE!',
        'ABRIR COFRE DE TEMPORADA': 'OPEN SEASON VAULT',
        '¡Tu Once Inicial dominó la temporada y levantó el trofeo!':
            'Your Starting XI dominated the season and lifted the trophy!',
        'Temporada Finalizada · Reclamar Botín': 'Season Complete · Claim Reward',
        'Esta temporada ya fue completada.': 'This season is already completed.',
        'Temporada reiniciada. Podés elegir una nueva liga.': 'Season reset. You can pick a new league.',
        'Ya utilizaste tu simulación rápida diaria de hoy (1 sola liga por día). ¡Disputá los partidos fecha a fecha para ganar el botín completo de 15 SP! ⚽':
            'You already used today\'s quick sim (1 league per day). Play matchday by matchday to earn the full 15 SP reward! ⚽',
        'Primera División Argentina': 'Argentine Primera División',
        'PRIMERA DIVISIÓN ARGENTINA': 'ARGENTINE PRIMERA DIVISIÓN',
        'Liga Argentina': 'Argentine League',
        'Liga de Chile': 'Chilean Primera División',
        'Liga Chile': 'Chilean League',
        'Primera Nacional': 'Primera Nacional',

        // --- COFRE DE TEMPORADA ---
        'FIN DE TEMPORADA · LIGA': 'END OF SEASON · LEAGUE',
        'COFRE DE LIGA': 'LEAGUE VAULT',
        'Temporada completada. Abrí el cofre para reclamar el botín de tu club.':
            'Season completed. Open the vault to claim your club\'s reward.',
        'CAMPAÑA': 'CAMPAIGN',
        'COMPLETA': 'COMPLETE',
        'BOTÍN': 'LOOT',
        'ABRIR COFRE': 'OPEN VAULT',
        'CAMPEÓN DE LA LIGA': 'LEAGUE CHAMPION',
        'CAMPEÓN INVICTO': 'UNBEATEN CHAMPION',
        'SUBCAMPEÓN DE LIGA': 'LEAGUE RUNNER-UP',
        'PODIO DE LIGA · #3': 'LEAGUE PODIUM · #3',
        'ZONA DE COPAS': 'CUP QUALIFICATION',
        'ZONA COPAS': 'CUP ZONE',
        'MITAD DE TABLA': 'MID-TABLE FINISH',
        'PERMANENCIA ASEGURADA': 'SURVIVAL SECURED',
        'ZONA DE DESCENSO': 'RELEGATION ZONE',
        '#1 INVICTO HISTÓRICO': '#1 HISTORIC INVINCIBLES',
        '#1 CAMPEÓN': '#1 CHAMPION',
        '#2 CLASIFICADO CONTINENTAL': '#2 CONTINENTAL QUALIFIER',
        '#3 CLASIFICADO CONTINENTAL': '#3 CONTINENTAL QUALIFIER',
        '#4 CLASIFICADO A COPA': '#4 CUP QUALIFIER',
        'CAMPEÓN': 'CHAMPION',
        'SUBCAMPEÓN': 'RUNNER-UP',
        'INVICTO': 'UNBEATEN',
        'RECOGER RECOMPENSA': 'CLAIM REWARD',
        'COMPARTIR CAMPAÑA': 'SHARE CAMPAIGN',
        'SIMULACIÓN RÁPIDA (MÁX 5 SP)': 'QUICK SIM (MAX 5 SP)',
        'TOPE DIARIO DE CAMPEONATOS (+2 HOY: 5 SP)': 'DAILY TITLE CAP (2+ TODAY: 5 SP)',
        'Habilidad Plantel': 'Squad Skill',
        'Experiencia DT': 'Manager XP',
        'TABLA DE POSICIONES': 'STANDINGS',
        'POSICIONES FINALES': 'FINAL STANDINGS',
        'Puntos': 'Points',
        'Goles': 'Goals',
        'Récord': 'Record',
        'CAPITÁN': 'CAPTAIN',
        '¿Te animás a superarme?': 'Think you can top this?',
        'Escaneá el código y desafiá a mi Once.': 'Scan the QR and challenge my Starting XI.',
        'Generando póster de campaña...': 'Generating campaign poster...',
        '¡Póster de Campaña descargado! 🏆': 'Campaign poster downloaded! 🏆',
        'Error al exportar el póster.': 'Error exporting poster.',
        'PACK INICIAL': 'STARTER PACK',
        'SOBRE DE BIENVENIDA': 'WELCOME PACK',
        '7 TITULARES + DT INICIAL': '7 STARTERS + STARTER MANAGER',

        // --- SIMULADOR DE PARTIDO ---
        'PREVIA': 'PRE-MATCH',
        'Cancha': 'Pitch',
        'Iniciar Partido': 'Kick Off',
        'INICIAR PARTIDO': 'KICK OFF',
        'Rodar la Pelota': 'Kick Off',
        'POR': 'GK',
        'MED': 'MID',
        'DEL': 'FWD',
        'FIGURA:': 'STAR PLAYER:',
        'Tiros (Arco)': 'Shots (On Target)',
        'Córners': 'Corners',
        'Faltas': 'Fouls',
        'Defensiva': 'Defensive',
        'Equilibrada': 'Balanced',
        'Ofensiva': 'Attacking',
        'Saltar': 'Skip',
        'Mentalidad Defensiva: Bloque bajo y repliegue ordenado': 'Defensive Mentality: Low block and tight marking',
        'Mentalidad Equilibrada: Posesión y equilibrio táctico': 'Balanced Mentality: Possession and tactical balance',
        'Mentalidad Ofensiva: Bloque alto y presión ofensiva': 'Attacking Mentality: High press and forward push',
        'Acelerar partido (1x / 2x / 3x)': 'Match speed (1x / 2x / 3x)',
        'Simular resultado directo': 'Skip straight to full-time',
        'Velocidad 2x activada ⚡': '2x Speed enabled ⚡',
        'Velocidad 3x Turbo activada 🚀': '3x Turbo speed enabled 🚀',
        'Velocidad normal (1x)': 'Normal speed (1x)',
        '🛡️ MENTALIDAD DEFENSIVA': '🛡️ DEFENSIVE MENTALITY',
        '⚖️ MENTALIDAD EQUILIBRADA': '⚖️ BALANCED MENTALITY',
        '⚔️ MENTALIDAD OFENSIVA': '⚔️ ATTACKING MENTALITY',
        'ENTRETIEMPO · 45\'': 'HALF-TIME · 45\'',
        'Energía del Once:': 'Squad Stamina:',
        '78% · Buenas Condiciones': '78% · Good Condition',
        '65% · Desgaste Alto (Presión)': '65% · High Fatigue (High Press)',
        '86% · Desgaste Leve (Frescura)': '86% · Low Fatigue (Fresh Legs)',
        'Opcional: elegí una indicación o salí directo sin cambios': 'Optional: pick a tactical boost or kick off unchanged',
        'Piernas Frescas': 'Fresh Legs',
        '+25% Energía · Más velocidad y sprint': '+25% Stamina · Faster pace & sprint',
        'Arenga del DT': 'Team Talk',
        '+Potencia de tiro y quites defensivos': '+Shot power & defensive tackles',
        'Salir a Jugar el 2T (Sin Cambios)': 'Start 2nd Half (No Changes)',
        'Aplicar Cambios y Jugar el 2T': 'Apply Subs & Start 2nd Half',
        'Aplicar Arenga y Jugar el 2T': 'Give Team Talk & Start 2nd Half',
        'MOMENTO CLAVE': 'KEY MOMENT',
        'PENAL A FAVOR': 'PENALTY FOR YOU',
        '¡PENAL A FAVOR!': 'PENALTY FOR YOU!',
        'PENAL EN CONTRA': 'PENALTY AGAINST YOU',
        '¡PENAL EN CONTRA!': 'PENALTY AGAINST YOU!',
        'TIRO LIBRE PELIGROSO': 'DANGEROUS FREE KICK',
        '¡TIRO LIBRE AL BORDE DEL ÁREA!': 'FREE KICK ON THE EDGE OF THE BOX!',
        'TANDA DE PENALES': 'PENALTY SHOOTOUT',
        '¡EL 5º PENAL DECISIVO!': 'THE DECISIVE 5TH PENALTY!',
        'Elegí a qué palo rematar': 'Pick a target corner to shoot',
        'Ángulo Superior Izquierdo': 'Top Left Corner',
        'Arriba al Centro': 'Top Center',
        'Ángulo Superior Derecho': 'Top Right Corner',
        'Raso al Palo Izquierdo': 'Bottom Left Corner',
        'Raso al Centro': 'Bottom Center',
        'Raso al Palo Derecho': 'Bottom Right Corner',
        '¡ATAJADÓN! 🧤': 'WHAT A SAVE! 🧤',
        '¡GOLAZO! ⚽': 'GOAL!! ⚽',
        '¡LO ERRÓ! ❌': 'MISSED! ❌',
        '¡GOL!': 'GOAL!',
        'GOL RIVAL': 'RIVAL GOAL',
        '¡ATAJADA!': 'SAVE!',
        '¡PALO!': 'WOODWORK!',
        'LATERAL': 'THROW-IN',
        'CÓRNER': 'CORNER',
        'CÓRNER RIVAL': 'RIVAL CORNER',
        '¡PENAL!': 'PENALTY!',
        'TIRO LIBRE': 'FREE KICK',
        'TIRO LIBRE RIVAL': 'RIVAL FREE KICK',
        'FALTA': 'FOUL',
        'SACA TU ONCE': 'YOUR XI KICKS OFF',
        'SACA EL RIVAL': 'RIVAL KICKS OFF',
        'INICIA EL 2T': '2ND HALF KICK-OFF',
        '90\' · FIN': '90\' · FT',
        '90\' · PENALES': '90\' · PENS',
        'FIN': 'FT',
        '¡CAMPEÓN DEL TORNEO!': 'TOURNAMENT CHAMPION!',
        'Eliminado · Volver a Entrenar': 'Eliminated · Back to Training',
        'Quedaste fuera de la Copa. ¡Entrená a tus jugadores y volvé a intentarlo! ⚽':
            'You\'re out of the Cup. Train your squad and try again! ⚽',
        'DUELO RECREATIVO · AMISTOSO (3/3 SP ALCANZADO)': 'FRIENDLY DUEL (3/3 DAILY SP REACHED)',

        // --- SALÓN DE CAMPEONES & PALMARÉS ---
        'Salón de Campeones': 'Hall of Champions',
        'Abriendo Salón de Campeones...': 'Opening Hall of Champions...',
        'No se pudo conectar con el servidor.': 'Could not connect to server.',
        'Palmarés del Club': 'Club Trophy Cabinet',
        'Vitrina de Trofeos': 'Trophy Showcase',
        'Ligas Conquistadas': 'League Titles Won',
        'Copas': 'Cups',
        'Torneos & Vitrina': 'Tournaments & Trophies',
        'Ligas': 'Leagues',
        'Temporadas Nacionales': 'Domestic Seasons',
        'Duelos Directos': 'Head-to-Head Duels',
        'DT / CLUB': 'MANAGER / CLUB',
        'MUNDIAL': 'WORLD',
        'CLUBES': 'CLUB WC',
        'CONTINENTAL': 'CONT.',
        'DESAFÍO': 'CHALL.',
        'LIGAS TOT.': 'TOTAL LEAGUES',
        'EFECTIVIDAD': 'WIN RATE',
        'DISPUTADOS': 'PLAYED',
        'TU CLUB': 'YOUR CLUB',
        'Tu Club': 'Your Club',
        'entrenarlo (+1 GRL)': 'train (+1 OVR)',
        'o cambiarlo:': 'or swap them:',
        'Serie A Italiana': 'Italian Serie A',
        'Ligue 1 de Francia': 'French Ligue 1',
        'La Liga de España': 'Spanish La Liga',
        'Premier League Inglesa': 'English Premier League',
        'Bundesliga Alemana': 'German Bundesliga',
        'Liga Profesional': 'Argentine League',
        'Histórico Global': 'All-Time Global',
        'Histórico': 'All-Time',
        'Vitrina Histórica': 'All-Time Showcase',
        'TU TOTAL COPAS': 'YOUR TOTAL CUPS',
        'TU PUESTO DEL MES': 'MONTHLY RANK',
        'CIERRE TEMPORADA': 'SEASON ENDS',
        'REY DE COPAS': 'CUP KING',
        'Ligas Nacionales': 'Domestic Leagues',
        'TU TOTAL LIGAS': 'YOUR TOTAL LEAGUES',
        'TUS TÍTULOS': 'YOUR TITLES',
        'LÍDER EN LIGAS': 'LEAGUE LEADER',
        'CAMPEÓN RECORD': 'RECORD CHAMPION',
        'DUELOS GANADOS': 'DUELS WON',
        'Ranking competitivo del mes actual': 'Current month competitive rankings',
        'Vitrina acumulada de todos los tiempos': 'Cumulative all-time trophy rankings',
        'Buscar DT o Club...': 'Search manager or club...',
        'Aún no hay registros en esta categoría.': 'No records in this category yet.',
        'Historial mutuo:': 'Head-to-head:',

        // --- CATÁLOGO MUNDIAL (UI Y PAÍSES) ---
        'EXPLORÁ EL CATÁLOGO': 'EXPLORE THE CATALOG',
        'Cargando catálogo...': 'Loading catalog...',
        '🔥 ESTADIOS MÁS POPULARES': '🔥 MOST POPULAR STADIUMS',
        '🏆 SEDES MUNDIALISTAS': '🏆 WORLD CUP VENUES',
        '🏟️ ESTADIOS GIGANTES (+70.000 CAP.)': '🏟️ GIANT STADIUMS (70,000+ CAP.)',
        'Sin resultados': 'No results',
        'No se encontraron estadios que coincidan.': 'No matching stadiums found.',
        'TRIVIA · MAPA': 'TRIVIA · MAP',
        'Mapa': 'Map',
        'Ya fui': 'Visited',
        'Quiero ir': 'Wishlist',
        'Calificar 1 estrella': 'Rate 1 star',
        'Calificar 2 estrellas': 'Rate 2 stars',
        'Calificar 3 estrellas': 'Rate 3 stars',
        'Calificar 4 estrellas': 'Rate 4 stars',
        'Calificar 5 estrellas': 'Rate 5 stars',
        'Coordenadas no disponibles.': 'Coordinates unavailable.',
        'Error al cargar los estadios.': 'Error loading stadiums.',
        'No hay videos disponibles.': 'No videos available.',
        'Escocia': 'Scotland',
        'Gales': 'Wales',
        'Irlanda': 'Ireland',
        'Bélgica': 'Belgium',
        'Suiza': 'Switzerland',
        'Suecia': 'Sweden',
        'Dinamarca': 'Denmark',
        'Noruega': 'Norway',
        'Polonia': 'Poland',
        'Grecia': 'Greece',
        'Turquía': 'Turkey',
        'Rusia': 'Russia',
        'Croacia': 'Croatia',
        'Japón': 'Japan',
        'Corea del Sur': 'South Korea',
        'Arabia Saudita': 'Saudi Arabia',
        'Egipto': 'Egypt',
        'Marruecos': 'Morocco',
        'Argelia': 'Algeria',
        'Camerún': 'Cameroon',
        'Costa de Marfil': 'Ivory Coast',
        'Canadá': 'Canada',
        'Perú': 'Peru',
        'Panamá': 'Panama',
        'Nueva Zelanda': 'New Zealand',
        'Irán': 'Iran',
        'Malí': 'Mali',

        // --- MODALES LEGALES / PUBLICIDAD / VERSIÓN ---
        'Última actualización: 19 de octubre de 2026': 'Last updated: October 19, 2026',
        'Cookies y Publicidad (Google AdSense)': 'Cookies & Advertising (Google AdSense)',
        'Derechos del Usuario': 'User Rights',
        'Ver Política de Privacidad completa →': 'View full Privacy Policy →',
        'Condiciones generales, marco de propiedad intelectual y exención de responsabilidad.':
            'General terms, intellectual property framework, and legal disclaimer.',
        '1. Aceptación y Naturaleza del Servicio': '1. Acceptance & Nature of the Service',
        '2. Descargo de Marcas, Afiliación y Propiedad Intelectual (Disclaimer)':
            '2. Trademarks, Non-Affiliation & Intellectual Property Disclaimer',
        '3. Contenido Multimedia Embebido y Enlaces de Terceros': '3. Embedded Media & Third-Party Links',
        '4. Procedimiento de Notificación y Retiro Inmediato (Notice and Takedown)': '4. Notice and Takedown Procedure',
        '5. Limitación de Responsabilidad y Exclusión de Garantías (As-Is)': '5. Limitation of Liability & Disclaimer of Warranties (As-Is)',
        '6. Reglas de Conducta, Juego Limpio y Moderación': '6. Code of Conduct, Fair Play & Moderation',
        '7. Modificaciones a los Términos': '7. Changes to These Terms',
        'Ver documento legal completo e imprimible →': 'View full printable legal document →',
        'Información sobre patrocinios y financiamiento del sitio.': 'Information on sponsorships and site funding.',
        'Financiamiento del Sitio': 'Site Funding',
        'Redes Publicitarias de Terceros': 'Third-Party Ad Networks',
        'Anúnciate con Nosotros': 'Advertise With Us',
        'Contacto Comercial': 'Business Contact',
        'Novedades, desarrollo y evolución de la plataforma.': 'Latest features, updates, and platform evolution.',
        // Notas de Versión v1.4
        'v1.4 — Desafíos de Capacidad 1 vs 1, Atlas Mundial, Misiones y Multi-idioma':
            'v1.4 — Live 1 vs 1 Capacity Duels, World Atlas, Daily Missions & Multi-Language',
        'Llegó la actualización más grande hasta hoy: duelos 1 vs 1 de capacidad en tiempo real, mapa interactivo mundial con Pasaporte, misiones todos los días y soporte completo en tres idiomas.':
            'Our biggest update yet: live 1 vs 1 capacity duels, an interactive World Atlas with Stadium Passport, daily missions, and full three-language support.',
        'Desafíos de Capacidad y 1 vs 1 en Vivo': 'Capacity Challenges & Live 1 vs 1',
        '¿Cuál es más grande? 1 vs 1:': 'Which is Bigger? 1 vs 1:',
        'Competí en vivo a 7 rondas sincronizadas con Muerte Súbita en caso de empate, matchmaking automático o Salas Privadas por link y código para desafiar amigos.':
            'Compete live across 7 synced rounds with Sudden Death tiebreakers, automatic matchmaking, or Private Rooms via link and code to challenge friends.',
        'Dos formas de jugar:': 'Multiple ways to play:',
        'Elegí entre la racha infinita en solitario, el duelo 1 vs 1 en vivo o el clásico Ordenar Top 5 por cantidad de espectadores.':
            'Choose between endless solo streaks, live 1 vs 1 duels, or the classic Top 5 stadium capacity ranking challenge.',
        'Ranking de Capacidad Renovado:': 'Revamped Capacity Ranking:',
        'Nuevo Salón de la Fama con tres pestañas dedicadas (Top 5, Individual y 1 vs 1 Cap.) y tomas aéreas en mayor nitidez.':
            'New Hall of Fame with three dedicated leaderboards (Top 5, Solo, and 1 vs 1 Cap.) plus sharper aerial stadium shots.',
        'Atlas Mundial, Pasaporte y Misiones Diarias': 'World Atlas, Passport & Daily Missions',
        'Atlas Mundial Interactivo:': 'Interactive World Atlas:',
        'Recorré las canchas de todo el mundo sobre el mapa, filtrá por región, mirá sus videos aéreos y sellá en tu Pasaporte los estadios que ya visitaste o querés conocer.':
            'Explore stadiums worldwide on the map, filter by region, watch aerial videos, and stamp visited or bucket-list grounds in your Passport.',
        'Misiones de Hoy:': 'Today\'s Missions:',
        'Nuevo acceso rápido lateral con 3 objetivos diarios y cofre bonus de XP que se renuevan todos los días.':
            'New quick side button with 3 daily goals and a bonus XP chest that refreshes every day.',
        'Radar de Canchas:': 'Stadium Radar:',
        'Visualizá tus fortalezas y tu progreso por continente desde tu perfil.':
            'Track your strengths and progress by continent right from your profile.',
        'Idiomas, Avatares y Mejoras Visuales': 'Languages, Avatars & Visual Upgrades',
        'Español, Inglés y Portugués:': 'Spanish, English & Portuguese:',
        'Selector de idioma integrado en la barra superior con traducción completa de menús, modos, rankings y misiones.':
            'Built-in top bar language switcher with full translation across menus, game modes, leaderboards, and missions.',
        '36 Nuevos Avatares Históricos:': '36 New Historic Avatars:',
        'Sumamos tandas de leyendas mundiales, ídolos sudamericanos, laterales, centrales, arqueros y directores técnicos míticos.':
            'Added new waves of world legends, South American icons, full-backs, center-backs, goalkeepers, and iconic managers.',
        'Catálogo, Modo Claro y Celulares:': 'Catalog, Light Mode & Mobile:',
        'Tarjetas renovadas con fotos aéreas, iconos 3D propios, contraste mejorado en Modo Claro y reproductor de video 16:9 optimizado para móviles y Safari en iPhone.':
            'Refreshed cards with aerial photos, custom 3D icons, improved Light Mode contrast, and a 16:9 video player tuned for mobile and iPhone Safari.',
        // --- AUDITORÍA COMPLETA: PANTALLAS, POPUPS, 24HS, BUZÓN, CARRERA, PERFIL, CATÁLOGO, ORDEN ---
        'Ahora sos': 'You are now',
        'Volante de Lujo': 'Star Midfielder',
        'Conectando...': 'Connecting...',
        'Error de conexión con la base de datos': 'Database connection error',
        'No hay suficientes datos.': 'Not enough data.',
        'Volver al menú de desafíos': 'Back to challenges menu',
        'Ver tu perfil y carta': 'View your profile and card',
        'Tu apodo': 'Your nickname',
        'Tu apodo…': 'Your nickname…',
        'PERSONALIZÁ TU CARTA ▾': 'CUSTOMIZE YOUR CARD ▾',
        'PERSONALIZÁ TU CARTA ▴': 'CUSTOMIZE YOUR CARD ▴',
        'EDITAR ▾': 'EDIT ▾',
        'EDITAR ▴': 'EDIT ▴',
        'Desafiar a este Once': 'Challenge this XI',
        'Once en Formación': 'Starting XI in Training',
        'Ficha DT': 'Manager Card',
        'Once Titular': 'Starting XI',
        'El Once Titular se desbloquea al alcanzar el': 'The Starting XI unlocks at',
        '(11 titulares).': '(11 starters).',
        'Copa Ganada': 'Cup Won',
        'Gran Desafío': 'Grand Challenge',
        'Levantá la Copa Desafío': 'Lift the Challenge Cup',
        'Rey de América': 'King of America',
        'Levantá la Copa Continental': 'Lift the Continental Cup',
        'Campeón del Mundo': 'World Champion',
        'Levantá la Copa del Mundo': 'Lift the World Cup',
        'Récord:': 'Best:',
        'Sin jugar': 'Unplayed',
        'Sin récord': 'No record',
        '¡Inaugurá el podio!': 'Claim the podium!',
        'Puntaje total de hoy': 'Today\'s total score',
        'Reto diario completado hoy': 'Daily challenge completed today',
        'Individual · Promesa': 'Solo · Rookie',
        'Individual · Crack': 'Solo · Pro',
        'Individual · Leyenda': 'Solo · Legend',
        'Dificultad Leyenda (Hardcore):': 'Legend Difficulty (Hardcore):',
        'Récords sin pistas de ayuda bajo cuenta regresiva estricta de 45 segundos por ronda (1.5x XP).':
            'No hints under a strict 45-second timer per round (1.5x XP).',
        'Dificultad Promesa (Inicial):': 'Rookie Difficulty (Beginner):',
        'Partidas con globito interactivo de pistas de país y capacidad (0.8x XP).':
            'Matches with interactive country & capacity hints (0.8x XP).',
        'Dificultad Crack (Estándar):': 'Pro Difficulty (Standard):',
        'Vuelo libre sin pistas de ubicación ni límite de tiempo (1.0x XP).':
            'Free flight with no location hints and no timer (1.0x XP).',
        'Listo': 'Ready',
        'Arriesgó': 'Locked in',
        'te invitó a sumarte a su liga': 'invited you to join their league',
        // Desafíos 24hs
        'Actualizando resultados...': 'Updating results...',
        'Crear nuevo Desafío 24hs': 'Create new 24h Challenge',
        'Todavía no tenés desafíos 24hs recientes.': 'You don\'t have any recent 24h challenges yet.',
        'Creá uno, jugá tus 5 canchas y mandale el link a tus amigos.': 'Create one, play 5 stadiums, and share the link with your friends.',
        'GANASTE': 'YOU WON',
        'PERDISTE': 'YOU LOST',
        'EXPIRADO': 'EXPIRED',
        'DESAFÍO 24 HORAS CREADO': '24-HOUR CHALLENGE CREATED',
        'CARA A CARA FINAL · 24 HORAS': 'FINAL HEAD-TO-HEAD · 24 HOURS',
        'TU DESAFÍO SIGUE ACTIVO': 'YOUR CHALLENGE IS STILL LIVE',
        'DESAFÍO 24 HORAS RECIBIDO': '24-HOUR CHALLENGE RECEIVED',
        'Válido por 24 horas · Mismas 5 canchas': 'Valid for 24 hours · Same 5 stadiums',
        'Compartile este link a tu rival. Apenas juegue sus 5 canchas te avisamos al volver a la web y también podés seguir el resultado desde':
            'Share this link with your opponent. Once they finish all 5 stadiums we\'ll notify you here and in',
        'Copiar enlace del reto': 'Copy challenge link',
        'Volver al Inicio': 'Back to Home',
        'Crear mi Desafío': 'Create my Challenge',
        'Inicio': 'Home',
        'Ahora no': 'Not now',
        '¡Aceptar Desafío y Jugar!': 'Accept Challenge & Play!',
        'Tu marca registrada es de': 'Your recorded score is',
        'Le quedan': 'They have',
        'para jugar. Apenas termine te avisamos acá y en': 'left to play. Once finished we\'ll notify you here and in',
        'Jugó 5 estadios y logró una marca de:': 'Played 5 stadiums and scored:',
        '¿Te animás a superarlo jugando en las': 'Think you can beat it on the exact',
        'mismas 5 canchas': 'same 5 stadiums',
        'Cargando el catálogo de estadios... ⚽': 'Loading stadium catalog... ⚽',
        '🎯 ¡Desafío 24hs iniciado! Jugá tus 5 canchas para generar el link.': '🎯 24h Challenge started! Play 5 stadiums to generate your link.',
        'Cargando Desafío 24 Horas... ⚽': 'Loading 24-Hour Challenge... ⚽',
        'Error al copiar enlace.': 'Error copying link.',
        'Error al copiar resultado.': 'Error copying result.',
        'Error de conexión al cargar el desafío.': 'Connection error loading challenge.',
        'El desafío no existe o ya no está disponible ❌': 'Challenge does not exist or is no longer available ❌',
        'Error cargando los estadios del desafío.': 'Error loading challenge stadiums.',
        // Buzón de sugerencias / Contacto
        '¿Qué puedo mejorar?': 'How can we improve?',
        'Escribí tu idea o reporte acá...': 'Write your idea or bug report here...',
        'Cancelar': 'Cancel',
        'Enviar 🚀': 'Send 🚀',
        'Enviar sugerencia': 'Send feedback',
        // Sobres, Cofre de Temporada y Nivel
        'FIN DE TEMPORADA · LIGA': 'END OF SEASON · LEAGUE',
        'COFRE DE LIGA': 'LEAGUE VAULT',
        'Temporada completada. Abrí el cofre para reclamar el botín de tu club.': 'Season complete. Open the vault to claim your club\'s rewards.',
        'CAMPAÑA': 'CAMPAIGN',
        'COMPLETA': 'COMPLETE',
        'BOTÍN': 'REWARD',
        'ABRIR COFRE': 'OPEN VAULT',
        'CAMPEÓN DE LA LIGA': 'LEAGUE CHAMPION',
        'RECOGER RECOMPENSA': 'CLAIM REWARD',
        'ABRIR SOBRE': 'OPEN PACK',
        '¡REVELÁ TUS PRIMEROS TITULARES!': 'REVEAL YOUR FIRST STARTERS!',
        'Tocá cada carta para darla vuelta y elegí a tu capitán inicial:': 'Tap each card to flip it and choose your starting captain:',
        'ELEGIR LUEGO': 'CHOOSE LATER',
        'NIVEL ALCANZADO': 'LEVEL REACHED',
        '¡NUEVO SOBRE DESBLOQUEADO!': 'NEW PACK UNLOCKED!',
        'SOBRE DE': 'PACK:',
        'BRONCE': 'BRONZE',
        'PLATA': 'SILVER',
        'ORO': 'GOLD',
        'DIAMANTE': 'DIAMOND',
        'BIENVENIDA': 'WELCOME',
        'NUEVO FICHAJE DESBLOQUEADO': 'NEW SIGNING UNLOCKED',
        'EQUIPAR EN MI CARTA': 'EQUIP ON MY CARD',
        'GUARDAR EN MI PLANTEL': 'SAVE TO MY SQUAD',
        // Catálogo tooltips
        'Calificar 1 estrella': 'Rate 1 star',
        'Calificar 2 estrellas': 'Rate 2 stars',
        'Calificar 3 estrellas': 'Rate 3 stars',
        'Calificar 4 estrellas': 'Rate 4 stars',
        'Calificar 5 estrellas': 'Rate 5 stars',
        'Aún sin calificaciones': 'No ratings yet',
        'Ver dato curioso y ubicación en el mapa': 'View trivia and map location',
        '¡Este estadio esconde grandes historias!': 'This stadium holds great stories!',
        '¡Este estadio esconde grandes historias del fútbol mundial!': 'This stadium holds great stories of world football!',
        'TRIVIA · MAPA': 'TRIVIA · MAP',
        'Calificá': 'Rate',
        'Ver Estadio': 'View Stadium',
        'Ya fui': 'Visited',
        'Quiero ir': 'Wishlist',
        'Mapa': 'Map',
        // Modo Carrera: entretiempo, penales, banners
        'El partido comienza en': 'Kick-off in',
        'Partido simulado:': 'Simulated match:',
        'Cambios tácticos:': 'Tactical subs:',
        'Charla de vestuario:': 'Team talk:',
        'Mismo plan:': 'Same plan:',
        "90' · PENALES": "90' · PENS",
        "46' (2T)": "46' (2H)",
        "¡EMPATE A LOS 90'! DEFINICIÓN POR PENALES": "LEVEL AFTER 90'! PENALTY SHOOTOUT",
        '¡COMIENZA LA MUERTE SÚBITA (1 a 1)!': 'SUDDEN DEATH BEGINS (1v1)!',
        'TANDA DE PENALES': 'PENALTY SHOOTOUT',
        'Elegí dónde tirarte': 'Choose where to dive',
        '¡EL 5º PENAL DECISIVO!': 'DECISIVE 5TH PENALTY!',
        'Serie 4-4: ¡Elegí la zona del arco para sellar la clasificación!': 'Tied 4-4: pick your spot to seal qualification!',
        '78% · Buenas Condiciones': '78% · Good Fitness',
        '65% · Desgaste Alto (Presión)': '65% · High Fatigue (Pressing)',
        '86% · Desgaste Leve (Frescura)': '86% · Low Fatigue (Fresh)',
        '(Vos)': '(You)',
        'ATAQUE': 'ATTACK',
        'DEFENSA': 'DEFENSE',
        // Diálogos nativos (prompt / confirm) y toasts
        '¿Cerrar sesión de Google?': 'Sign out of Google?',
        '🏆 ¡Te desafiaron a un duelo! Ingresá tu apodo para entrar a la cancha:': '🏆 You\'ve been challenged to a duel! Enter your nickname to hit the pitch:',
        '🏆 ¡Antes de entrar a la cancha! Ingresá tu apodo para el Salón de la Fama:': '🏆 Before hitting the pitch! Enter your nickname for the Hall of Fame:',
        'Ingresá tu apodo para el ranking:': 'Enter your nickname for the rankings:',
        '🏆 ¡Antes de ingresar a la liga! Elegí tu apodo de jugador:': '🏆 Before joining the league! Choose your player nickname:',
        '🏆 ¡Gran puntaje! Ingresá tu apodo para figurar en el ranking:': '🏆 Great score! Enter your nickname for the leaderboard:',
        '¿Seguro que querés salir de tu liga privada? Vas a dejar de ver esta tabla de posiciones y tu puntaje desaparecerá para todos.':
            'Are you sure you want to leave your private league? You will stop seeing its standings and your score will be removed.',
        '¿Querés vaciar el equipo completo (titulares y DT)?': 'Clear your entire squad (starters and manager)?',
        '¿Seguro que querés abandonar o reiniciar esta liga? Se borrará el progreso de esta tabla.':
            'Are you sure you want to leave or reset this league? Your current table progress will be erased.',
        '¿Confirmar acción?': 'Confirm action?',
        'Confirmar': 'Confirm',
        '¿Reiniciar temporada?': 'Reset season?',
        'Se borrará el progreso actual de esta tabla y volverás al selector para elegir una nueva liga.':
            'Your current standings progress will be erased and you\'ll return to pick a new league.',
        'Sí, reiniciar': 'Yes, reset',
        '¿Simular toda la liga?': 'Quick-sim entire league?',
        'Se jugarán automáticamente todas las fechas restantes hasta el final de esta temporada.':
            'All remaining matchdays will be simulated automatically until the end of the season.',
        'Límite: 1 sola liga simulada por día en total.': 'Limit: 1 quick-simmed league per day.',
        'Recompensa de campeón reducida: 5 SP (en vez de 15 SP).': 'Reduced champion reward: 5 SP (instead of 15 SP).',
        'Simular ahora': 'Sim now',
        '¿Vaciar equipo completo?': 'Clear entire squad?',
        'Se quitarán todos los titulares y el DT de tu formación actual. Tus cartas seguirán guardadas en tu colección.':
            'All starters and your manager will be removed from the lineup. Your cards remain in your collection.',
        'Sí, vaciar': 'Yes, clear',
        'Error al copiar. Seleccionalo de la barra de arriba.': 'Failed to copy. Select it from the address bar.',
        'Error al cargar el estadio del versus 🚨': 'Error loading duel stadium 🚨',
        'Error al cargar el estadio del reto diario 🚨': 'Error loading daily challenge stadium 🚨',
        'Error al cargar estadio del desafío 🚨': 'Error loading challenge stadium 🚨',
        '¡Completaste todas las ubicaciones!': 'You completed every location!',
        'Error al enviar la invitación.': 'Failed to send invitation.',
        'Error al copiar el enlace.': 'Failed to copy link.',
        'Error de conexión al ingresar a la liga.': 'Connection error joining the league.',
        'La liga del enlace no existe o fue dada de baja. 🚫': 'The league from this link no longer exists. 🚫',
        'Desconectado por inactividad prolongada ❌': 'Disconnected due to inactivity ❌',
        '¡El nombre debe tener al menos 3 caracteres! 👥': 'Name must be at least 3 characters long! 👥',
        'Usá solo letras, números o espacios. 🚫': 'Use only letters, numbers, or spaces. 🚫',
        'Ese nombre de liga ya está registrado. ¡Elegí otro! 🚫': 'That league name is already taken. Pick another! 🚫',
        'No se pudo crear la liga. Intentá de nuevo.': 'Couldn\'t create the league. Try again.',
        'La liga no existe. Verificá el nombre exacto con tus amigos. 🚫': 'League not found. Double-check the exact name with your friends. 🚫',
        'Error al verificar la existencia de la liga.': 'Error checking league name.',
        'No se pudo cargar el ranking de triunfos. 📡': 'Couldn\'t load wins ranking. 📡',
        'No se pudo cargar la vista de Once Inicial. 📡': 'Couldn\'t load Starting XI view. 📡',
        'Ya estás en una partida en curso. Terminala antes de retar a otro. ⚠️': 'You\'re already in an active match. Finish it before challenging someone else. ⚠️',
        'Esperá un segundo que termine de cargar el catálogo... ⚽': 'Hold on while the catalog finishes loading... ⚽',
        'No se pudo cargar la tabla de tu liga. 📡': 'Couldn\'t load your league table. 📡',
        'No se encontró la carta para exportar': 'Card not found to export',
        'Error al procesar la respuesta de Google.': 'Error processing Google sign-in response.',
        '¡Puntaje listo para guardar!': 'Score ready to save!',
        // Modales cortos de Privacidad y Publicidad
        'Esta Política de Privacidad describe nuestras políticas y procedimientos sobre la recopilación, uso, almacenamiento y divulgación de tu información cuando utilizás el Servicio, garantizando la protección de tus datos personales conforme a la Ley N° 25.326 y estándares internacionales.':
            'This Privacy Policy explains how we collect, use, store, and safeguard your information when you use the Service, in compliance with international data protection standards.',
        'Usamos tus Datos Personales para proveer y sincronizar tu experiencia de juego (niveles, XP, cartas y rankings). Al usar el Servicio, aceptás esta Política de Privacidad en':
            'We use your Personal Data to provide and sync your gameplay progress (levels, XP, cards, and rankings). By using the Service, you accept this Privacy Policy on',
        'Utilizamos cookies esenciales para el inicio de sesión con Google y preferencias. Para sostener el acceso gratuito a la plataforma, se pueden emplear redes publicitarias de terceros (como Google AdSense) que utilizan cookies para publicar anuncios basados en tus visitas en este u otros sitios web. Podés inhabilitar la publicidad personalizada en':
            'We use essential cookies for Google Sign-In and preferences. To keep the platform free, third-party ad networks (such as Google AdSense) may use cookies to serve relevant ads. You can opt out of personalized advertising at',
        'Tenés derecho en todo momento a acceder, actualizar o solicitar la eliminación definitiva de tu cuenta y datos de nuestros servidores escribiendo a:':
            'You have the right at any time to access, update, or request permanent deletion of your account and data by emailing:',
        'es un proyecto independiente. Para mantener los servidores, desarrollar nuevos modos de juego y ofrecer el servicio de manera gratuita, muestro anuncios publicitarios y patrocinios.':
            'is an independent project. To fund servers, build new game modes, and keep the platform free, we display ads and sponsorships.',
        'Podemos utilizar redes publicitarias de terceros (como Google AdSense). Estas plataformas pueden emplear cookies para mostrar anuncios relevantes basados en tus visitas previas a este u otros sitios web.':
            'We may work with third-party ad networks (such as Google AdSense) that use cookies to show relevant ads based on prior browsing.',
        '¿Tenés una marca, producto o proyecto relacionado con el fútbol, el deporte o los videojuegos y querés promocionarte en mi plataforma?':
            'Have a football, sports, or gaming brand and want to reach our audience?',
        'Ofrezco espacios publicitarios destacados, banners y patrocinios de eventos/modos de juego dentro de la experiencia.':
            'We offer featured ad placements, banners, and in-game mode/event sponsorships.',
        'Para propuestas publicitarias y alianzas comerciales, contactame directamente en:':
            'For advertising inquiries and partnerships, reach out directly at:',

        // --- DESAFÍOS DE CAPACIDAD, ¿CUÁL ES MÁS GRANDE? & 1 VS 1 EN VIVO ---
        'Desafíos de Capacidad': 'Capacity Challenges',
        'DESAFÍOS DE': 'CHALLENGES ·',
        'Ordená 5 canchas o jugá ¿Cuál es más grande?': 'Rank 5 stadiums or play Which is Bigger?',
        'Elegí tu desafío y demostrá cuánto sabés del aforo real de las canchas del mundo.':
            'Choose your challenge and prove how well you know real stadium capacities worldwide.',
        'Ordenar Top 5': 'Rank Top 5',
        'Ordená 5 estadios de mayor a menor capacidad': 'Rank 5 stadiums from largest to smallest capacity',
        '¿Cuál es más grande?': 'Which is Bigger?',
        'Individual, 1 vs 1 en Vivo y Sala Privada · Récord:': 'Solo, Live 1 vs 1 & Private Room · Best:',
        'Elegí el de mayor aforo y sumá racha · Récord:': 'Pick the larger stadium and build a streak · Best:',
        'Ranking Global de Capacidad': 'Global Capacity Ranking',
        'Modos': 'Modes',
        'Desafíos': 'Challenges',
        'Racha:': 'Streak:',
        'Elegir como más grande': 'Pick as bigger',
        'Mayor Capacidad': 'Higher Capacity',
        'Mayor capacidad': 'Larger capacity',
        'espectadores': 'seats',
        'Espectadores': 'Seats',
        'Tocá el estadio que creés que tiene': 'Tap the stadium you think has',
        'mayor capacidad': 'larger capacity',
        '¡Correcto! Racha en curso:': 'Correct! Current streak:',
        '· Cargando próximo duelo...': '· Loading next duel...',
        'Jugar de nuevo': 'Play again',
        'Ver Ranking': 'View Ranking',
        'Top 5': 'Top 5',
        '1 vs 1 Cap.': '1v1 Cap.',
        '1 vs 1 Capacidad': '1 vs 1 Capacity',
        'VICTORIAS 1V1': '1V1 WINS',
        'Sin clasif.': 'Unranked',
        'MEJOR RACHA': 'BEST STREAK',
        'Mejor Racha': 'Best Streak',
        'Aún no hay récords registrados en este modo.': 'No records registered in this mode yet.',
        'Cargando estadios del mundo...': 'Loading world stadiums...',
        '¿CUÁL ES': 'WHICH IS',
        'MÁS GRANDE?': 'BIGGER?',
        'Elegí entre racha individual infinita o duelo mano a mano de 7 rondas en vivo.':
            'Choose endless solo streak or a live 7-round head-to-head duel.',
        'Individual (Racha infinita)': 'Solo (Endless Streak)',
        'Superá tu marca sin margen de error · Récord:': 'Beat your record with zero margin for error · Best:',
        '1 vs 1 en Vivo': 'Live 1 vs 1',
        '7 RONDAS': '7 ROUNDS',
        'Matchmaking en directo + Muerte Súbita · Victorias:': 'Live matchmaking + Sudden Death · Wins:',
        'Sala Privada con Amigo': 'Private Room with Friend',
        'Generá un link o código para jugar mano a mano': 'Generate a link or code to play head-to-head',
        'Código de sala (ej. A7K9P2)': 'Room code (e.g. A7K9P2)',
        'Unirse': 'Join',
        'Ranking 1 vs 1 Capacidad': '1 vs 1 Capacity Ranking',
        'MATCHMAKING EN VIVO': 'LIVE MATCHMAKING',
        'Buscando rival en línea...': 'Searching for an online opponent...',
        '7 rondas de capacidad cara a cara con desempate por Muerte Súbita.':
            '7 head-to-head capacity rounds with Sudden Death tiebreaker.',
        'Tiempo en cola:': 'Queue time:',
        'Cancelar búsqueda': 'Cancel search',
        'SALA PRIVADA 1 VS 1': 'PRIVATE 1 VS 1 ROOM',
        'Sala activa · Esperando a tu rival...': 'Room active · Waiting for your opponent...',
        'Compartile este link o código a tu amigo para jugar 7 rondas de capacidad en vivo:':
            'Share this link or code with your friend to play 7 live capacity rounds:',
        'Invitar a sala privada': 'Invite to private room',
        'Link copiado': 'Link copied',
        'Cancelar sala': 'Cancel room',
        'Sincronizando con el creador de la sala...': 'Syncing with the room host...',
        'Salir': 'Leave',
        '1 VS 1 EN VIVO': 'LIVE 1 VS 1',
        'Tu turno': 'Your turn',
        'Elegido': 'Locked',
        'Pensando...': 'Thinking...',
        'Respondió': 'Answered',
        '+1 pto': '+1 pt',
        'Falló': 'Missed',
        'Tu elección · Esperando rival...': 'Your pick · Waiting for rival...',
        'Elección bloqueada · Esperando a': 'Choice locked · Waiting for',
        'Tocá el estadio con': 'Tap the stadium with',
        'antes que termine el reloj': 'before the clock runs out',
        'Vos:': 'You:',
        'Acertaste': 'Correct',
        'Fallaste': 'Wrong',
        'Acertó': 'Correct',
        'Sin tiempo': 'Timed out',
        'VICTORIA EN EL 1 VS 1': '1 VS 1 VICTORY',
        'VICTORIA POR ABANDONO': 'VICTORY BY FORFEIT',
        'DERROTA EN EL DUELO': 'DUEL DEFEAT',
        'RESUMEN DE RONDAS': 'ROUND SUMMARY',
        'Aciertos:': 'Hits:',
        'Victorias 1v1:': '1v1 Wins:',
        'VOS / RIVAL': 'YOU / RIVAL',
        'Nueva Sala': 'New Room',
        'Nuevo 1 vs 1': 'New 1 vs 1',
        'Ingresá un código de sala válido.': 'Enter a valid room code.',
        'Esperá un segundo a que cargue el catálogo de estadios.': 'Wait a second for the stadium catalog to load.',
        'No se pudo cargar el catálogo de estadios.': 'Could not load the stadium catalog.',
        'No se pudo conectar al servidor de salas.': 'Could not connect to the room server.',
        'El creador de la sala no respondió a tiempo.': 'The room host did not respond in time.',
        'Invitación enviada. Esperando que entre tu rival...': 'Invite sent. Waiting for your opponent...',
        'Link copiado al portapapeles.': 'Link copied to clipboard.',
        'Copiá el link mostrado arriba para invitar a tu amigo.': 'Copy the link shown above to invite your friend.',
        'Victoria por abandono: tu rival salió de la partida.': 'Victory by forfeit: your opponent left the match.',

        // --- MISIONES DIARIAS, ATLAS MUNDIAL, PASAPORTE REAL & RADAR ---
        'Misiones': 'Missions',
        'Misiones Diarias': 'Daily Missions',
        'Misiones de Hoy': 'Today\'s Missions',
        'OBJETIVOS DE HOY · SE RENUEVAN CADA DÍA': 'TODAY\'S GOALS · RESET DAILY',
        'Acertá un estadio a menos de 100 km': 'Pinpoint a stadium within 100 km',
        'En cualquier modo de StadiumGuessr': 'In any StadiumGuessr mode',
        'En cualquier modo de StadiumGuessr ·': 'In any StadiumGuessr mode ·',
        'Ir a Guessr': 'Play Guessr',
        'Lográ racha de 3 en ¿Cuál es más grande? o completá Top 5':
            'Get a 3-streak in Which is Bigger? or complete Top 5',
        'En Desafíos de Capacidad': 'In Capacity Challenges',
        'En Desafíos de Capacidad ·': 'In Capacity Challenges ·',
        'Jugar Capacidad': 'Play Capacity',
        'Calificá un estadio o marcá una cancha en el Catálogo':
            'Rate a stadium or stamp one in the Catalog',
        'En Catálogo Mundial o Atlas': 'In World Catalog or Atlas',
        'En Catálogo Mundial o Atlas ·': 'In World Catalog or Atlas ·',
        'Ir al Catálogo': 'Open Catalog',
        'Cobrada': 'Claimed',
        'Reclamar': 'Claim',
        'Abierto': 'Opened',
        'Abrir Cofre': 'Open Chest',
        'Cofre Bonus (3/3 Misiones)': 'Bonus Chest (3/3 Missions)',
        'Ya sumaste +400 XP y +2 PH hoy': 'You already claimed +400 XP & +2 SP today',
        'Completá y reclamá las 3 para ganar +400 XP y +2 PH':
            'Complete and claim all 3 to win +400 XP & +2 SP',
        '¡Cofre Diario 3/3 abierto! +400 XP y +2 Puntos de Habilidad':
            'Daily Chest 3/3 opened! +400 XP & +2 Skill Points',
        'Atlas Mundial': 'World Atlas',
        'Explorá las canchas en el mapa': 'Explore stadiums on the map',
        'Ver todos los estadios en el Atlas Mundial': 'View all stadiums on the World Atlas',
        'Ver mapa': 'View map',
        'EXPLORADOR INTERACTIVO · PASAPORTE DEL HINCHA': 'INTERACTIVE EXPLORER · FAN PASSPORT',
        'Atlas Mundial de Estadios': 'World Stadium Atlas',
        'Compartir Pasaporte': 'Share Passport',
        'Sin visitar': 'Unvisited',
        'Mundo': 'World',
        'Sudamérica': 'South America',
        'Europa': 'Europe',
        'Norteamérica': 'North America',
        'Asia / Oc.': 'Asia / Oc.',
        'África': 'Africa',
        'Cargando estadios...': 'Loading stadiums...',
        'Ya fui': 'Visited',
        'Quiero ir': 'Wishlist',
        'Por explorar': 'To explore',
        'Visitados:': 'Visited:',
        'Quiero ir:': 'Wishlist:',
        'Pasaporte Real': 'Stadium Passport',
        'Estadios que pisaste en persona:': 'Stadiums you\'ve visited in person:',
        '· En tu lista de deseos:': '· On your wishlist:',
        'Abrir Atlas Mundial': 'Open World Atlas',
        '¡Pasaporte copiado para compartir!': 'Passport copied to share!',
        'Radar Futbolero': 'Football Radar',
        'Tiro más fino histórico': 'All-time closest pin',
        'Jugá una ronda de StadiumGuessr para marcar tu récord':
            'Play a round of StadiumGuessr to set your record'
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

    const MESES_EN = {
        'Enero': 'January', 'Febrero': 'February', 'Marzo': 'March', 'Abril': 'April',
        'Mayo': 'May', 'Junio': 'June', 'Julio': 'July', 'Agosto': 'August',
        'Septiembre': 'September', 'Octubre': 'October', 'Noviembre': 'November', 'Diciembre': 'December',
        'ENERO': 'JANUARY', 'FEBRERO': 'FEBRUARY', 'MARZO': 'MARCH', 'ABRIL': 'APRIL',
        'MAYO': 'MAY', 'JUNIO': 'JUNE', 'JULIO': 'JULY', 'AGOSTO': 'AUGUST',
        'SEPTIEMBRE': 'SEPTEMBER', 'OCTUBRE': 'OCTOBER', 'NOVIEMBRE': 'NOVEMBER', 'DICIEMBRE': 'DECEMBER'
    };

    const RONDAS_COPA_EN = {
        'Octavos de Final': 'Round of 16',
        'Cuartos de Final': 'Quarterfinals',
        'Semifinal': 'Semifinal',
        'Gran Final': 'Grand Final',
        'En curso': 'In progress'
    };

    const PAISES_EN = {
        'Inglaterra': 'England', 'España': 'Spain', 'Italia': 'Italy', 'Francia': 'France',
        'Alemania': 'Germany', 'Brasil': 'Brazil', 'México': 'Mexico', 'Estados Unidos': 'United States',
        'Países Bajos': 'Netherlands', 'Escocia': 'Scotland', 'Gales': 'Wales', 'Irlanda': 'Ireland',
        'Bélgica': 'Belgium', 'Suiza': 'Switzerland', 'Suecia': 'Sweden', 'Dinamarca': 'Denmark',
        'Noruega': 'Norway', 'Polonia': 'Poland', 'Grecia': 'Greece', 'Turquía': 'Turkey',
        'Rusia': 'Russia', 'Croacia': 'Croatia', 'Japón': 'Japan', 'Corea del Sur': 'South Korea',
        'Arabia Saudita': 'Saudi Arabia', 'Egipto': 'Egypt', 'Marruecos': 'Morocco', 'Canadá': 'Canada',
        'Perú': 'Peru', 'Internacional': 'International'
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
        [/^(\d+)\s+GRL$/, '$1 OVR'],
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
        // Veredictos de revelación de ronda y botones dinámicos
        [/^SIGUIENTE RONDA\s*\((\d+\/\d+)\)$/, 'NEXT ROUND ($1)'],
        [/^Esperando a\s+(.+)\.\.\.$/, 'Waiting for $1...'],
        [/^🎯\s*¡TIRO AL ÁNGULO!\s*·\s*A\s+(.+)$/, (_, d) => `🎯 TOP BINS! · ${d.replace(/\bmetros\b/i, 'm')} away`],
        [/^⚽\s*¡AL TRAVESAÑO!\s*·\s*A\s+(.+)$/, (_, d) => `⚽ OFF THE CROSSBAR! · ${d.replace(/\bmetros\b/i, 'm')} away`],
        [/^💨\s*CERCA DEL PALO\s*·\s*A\s+(.+)$/, (_, d) => `💨 CLOSE TO THE POST · ${d.replace(/\bmetros\b/i, 'm')} away`],
        [/^📍\s*UBICADO A\s+(.+)$/, (_, d) => `📍 ${d.replace(/\bmetros\b/i, 'm')} AWAY`],
        [/^🏆\s*GANASTE LA RONDA\s*·\s*(.+?)\s+vs\s+(.+)$/, (_, a, b) => `🏆 ROUND WON · ${a.replace(/\bmetros\b/i, 'm')} vs ${b.replace(/\bmetros\b/i, 'm').replace(/^Sin pin$/i, 'No pin')}`],
        [/^⚡\s*RIVAL MÁS CERCA\s*·\s*(.+?)\s+vs\s+(.+)$/, (_, a, b) => `⚡ OPPONENT CLOSER · ${a.replace(/\bmetros\b/i, 'm')} vs ${b.replace(/\bmetros\b/i, 'm').replace(/^Sin pin$/i, 'No pin')}`],
        [/^🤝\s*EMPATE EN LA RONDA\s*·\s*(.+)$/, (_, a) => `🤝 ROUND TIED · ${a.replace(/\bmetros\b/i, 'm')}`],
        [/^RIVAL:\s*(.+)$/, (_, d) => `OPPONENT: ${d.replace(/^Sin pin$/i, 'No pin')}`],
        [/^📍\s*(.+?)\s*·\s*👥\s*([\d.,]+)\s*esp\.$/, (_, loc, cap) => {
            const parts = loc.split(' · ').map(p => EXACT_ES_TO_EN[p.trim()] || p.trim());
            return `📍 ${parts.join(' · ')} · 👥 ${cap} seats`;
        }],
        [/^(\d+)G\s*-\s*(\d+)P$/, '$1W - $2L'],
        [/^(\d+)\s+PG$/, '$1 W'],
        [/^(\d+)\s+D[ií]as?$/i, (_, n) => `${n} ${Number(n) === 1 ? 'Day' : 'Days'}`],
        [/^Racha\s+(\d+)d$/, '$1d Streak'],
        [/^(\d+)\s+Jugad[oa]s?$/, '$1 Played'],
        [/^(\d+)\s+Jugadores$/, '$1 Players'],
        [/^(\d+)\s+Estadios$/, '$1 Stadiums'],
        [/^(\d+)\s+canchas$/, '$1 stadiums'],
        [/^(\d+)\s+T[ií]tulos?$/, (_, n) => `${n} ${Number(n) === 1 ? 'Title' : 'Titles'}`],
        [/^Precisi[oó]n Global:\s*([\d.,]+)%$/, 'Overall Accuracy: $1%'],
        [/^(\d+)\s+Tiros?\s+al\s+[ÁA]ngulo\s+\(<15 km\)$/, (_, n) => `${n} ${Number(n) === 1 ? 'Top-Bins Shot' : 'Top-Bins Shots'} (<15 km)`],
        [/^DUELO 1 vs 1 FINALIZADO\s*·\s*(PROMESA|CRACK|LEYENDA)$/, (_, d) => `1v1 DUEL FINISHED · ${DIFF_EN[d] || d}`],
        [/^Ganaste (\d+) de 5 rondas por \+([\d.,]+) pts de diferencia\.$/, 'You won $1 of 5 rounds by +$2 pts.'],
        [/^Igualaron exactamente en ([\d.,]+) pts\.$/, 'Tied at exactly $1 pts.'],
        [/^Te faltaron ([\d.,]+) pts para remontar el mano a mano\.$/, 'You fell $1 pts short in the head-to-head.'],
        [/^¡Ganaste el partido!\s*\+(\d+) SP y \+([\d.,]+) XP 🔥$/, 'You won the match! +$1 SP & +$2 XP 🔥'],
        [/^Derrota\. Sumaste \+([\d.,]+) XP\. ¡A entrenar para la revancha! ⚽$/, 'Defeat. Earned +$1 XP. Train up for the rematch! ⚽'],
        [/^Recompensa:\s*\+(\d+) SP\s*·\s*\+([\d.,]+) XP$/, 'Reward: +$1 SP · +$2 XP'],
        [/^¡Muy bien! Acertaste (\d+) de 5 en su lugar exacto$/, 'Great job! You got $1 of 5 in the exact spot'],
        [/^Acertaste (\d+) de 5 posiciones correctas$/, 'You got $1 of 5 positions right'],
        [/^([\d.,]+)\s+esp\.$/, '$1 seats'],
        [/^Ronda (\d+) pendiente$/, 'Round $1 pending'],
        [/^Lider[aá]s por ([\d.,]+) pts$/, 'You lead by $1 pts'],
        [/^¡(.+) arriesgó! Te quedan$/, '$1 locked in! You have'],
        [/^¡(.+) te desafió a un duelo!$/, '$1 challenged you to a duel!'],
        [/^ESPERANDO RIVAL\s*·\s*(\d+)HS$/, 'WAITING FOR RIVAL · $1H'],
        [/^Quedan (\d+) hs$/, '$1h left'],
        [/^(\d+)\s+horas$/, '$1 hours'],
        [/^Superaste a (.+) por \+([\d.,]+) pts$/, 'You beat $1 by +$2 pts'],
        [/^Te faltaron ([\d.,]+) pts para alcanzarlo$/, 'You fell $1 pts short'],
        [/^Ambos lograron exactamente ([\d.,]+) puntos$/, 'You both scored exactly $1 points'],
        [/^⏰ El Desafío 24hs de (.+) ya expiró\. ¡Creá uno nuevo para retarlo!$/, '⏰ $1\'s 24h Challenge expired. Create a new one to challenge them!'],
        [/^Calificá\s*·\s*([\d.,]+)$/, 'Rate · $1'],
        [/^Ya votaste (\d+)★$/, 'You rated $1★'],
        [/^Tu voto:\s*(\d+)★$/, 'Your rating: $1★'],
        [/^Nota promedio:\s*([\d.,]+)\s*\/\s*5(?:\s*·\s*Tu voto:\s*(\d+)★)?$/, (_, avg, v) => `Average rating: ${avg} / 5${v ? ` · Your rating: ${v}★` : ''}`],
        [/^Removido de visitados:\s*(.+)$/, 'Removed from visited: $1'],
        [/^Removido de deseados:\s*(.+)$/, 'Removed from wishlist: $1'],
        [/^📍 ¡Marcaste (.+) como visitado!$/, '📍 Marked $1 as visited!'],
        [/^⭐ ¡Agregaste (.+) a tu lista de deseos!$/, '⭐ Added $1 to your wishlist!'],
        [/^(LUN|MAR|MIÉ|JUE|VIE|SÁB|DOM)\s+(\d+)\s+de\s+([A-Za-záéíóúÁÉÍÓÚ]+)(\s+\(Hoy - ¡Tocá para jugar!\))?$/, (_, d, n, mes, hoy) => {
            const dM = { LUN: 'MON', MAR: 'TUE', 'MIÉ': 'WED', JUE: 'THU', VIE: 'FRI', 'SÁB': 'SAT', DOM: 'SUN' };
            const mM = { Enero: 'January', Febrero: 'February', Marzo: 'March', Abril: 'April', Mayo: 'May', Junio: 'June', Julio: 'July', Agosto: 'August', Septiembre: 'September', Octubre: 'October', Noviembre: 'November', Diciembre: 'December' };
            return `${dM[d] || d} ${mM[mes] || mes} ${n}${hoy ? ' (Today - Tap to play!)' : ''}`;
        }],
        [/^Mes de ([A-Za-záéíóúÁÉÍÓÚ]+)$/, (_, mes) => {
            const mM = { Enero: 'January', Febrero: 'February', Marzo: 'March', Abril: 'April', Mayo: 'May', Junio: 'June', Julio: 'July', Agosto: 'August', Septiembre: 'September', Octubre: 'October', Noviembre: 'November', Diciembre: 'December' };
            return `${mM[mes] || mes}`;
        }],
        [/^\(\+2 SP · (\d+)\/3\)$/, '(+2 SP · $1/3)'],
        [/^\(Recreativo · 3\/3 SP\)$/, '(Friendly · 3/3 SP)'],
        [/^Once en formación \(Nivel (\d+)\/4\)$/, 'XI in training (Level $1/4)'],
        [/^Invitar a mi liga \((.+)\)$/, 'Invite to my league ($1)'],
        [/^(.+) está en Nivel (\d+)\.$/, '$1 is at Level $2.'],
        [/^FIN DEL PRIMER TIEMPO \((\d+)\s*-\s*(\d+)\)$/, 'HALF-TIME ($1 - $2)'],
        [/^45'\+(\d+)\s*·\s*ET$/, "45'+$1 · HT"],
        [/^Resultado final (\d+)\s*-\s*(\d+)$/, 'Full-time score $1 - $2'],
        [/^TANDA DE PENALES\s*·\s*TIRO (\d+)$/, 'PENALTY SHOOTOUT · KICK $1'],
        [/^TANDA DE PENALES\s*·\s*ATAJADA (\d+)$/, 'PENALTY SHOOTOUT · SAVE $1'],
        [/^⚽\s*¡TE TOCA PATEAR!\s*\((.+)\)$/, '⚽ YOUR TURN TO SHOOT! ($1)'],
        [/^🧤\s*¡TE TOCA ATAJAR!\s*\((.+)\)$/, '🧤 YOUR TURN TO SAVE! ($1)'],
        [/^Penal (\d+)$/, 'Penalty $1'],
        [/^Bono de química global:\s*\+(\d+)\s*GRL$/, 'Overall chemistry bonus: +$1 OVR'],
        [/^\((\d+)º posición\):$/, '(Slot #$1):'],
        [/^(Victoria|Empate|Derrota)\s+(\d+-\d+)\s*·\s*Ver Tabla$/, (_, r, sc) => {
            const m = { Victoria: 'Win', Empate: 'Draw', Derrota: 'Loss' };
            return `${m[r] || r} ${sc} · View Table`;
        }],
        [/^¡Este futbolista se desbloquea en el Nivel (\d+)!$/, 'This player unlocks at Level $1!'],
        [/^(BRONCE|PLATA|ORO|DIAMANTE|LEYENDA|GALÁCTICO|PROMESA)\s*·\s*NV\.\s*(\d+)$/, (_, tier, lv) => {
            const tM = { BRONCE: 'BRONZE', PLATA: 'SILVER', ORO: 'GOLD', DIAMANTE: 'DIAMOND', LEYENDA: 'LEGEND', 'GALÁCTICO': 'GALACTICO', PROMESA: 'ROOKIE' };
            return `${tM[tier] || tier} · LVL ${lv}`;
        }],
        [/^⚠️ El apodo "(.+)" ya pertenece a otro jugador\. Ingresá uno diferente:$/, '⚠️ The nickname "$1" is already taken. Enter a different one:'],
        [/^🏆 ¡Te invitaron a la liga "(.+)"! Ingresá tu apodo:$/, '🏆 You were invited to league "$1"! Enter your nickname:'],
        [/^🏆 ¡Vas a jugar contra (.+)! Ingresá tu apodo para la cancha:$/, '🏆 You\'re playing against $1! Enter your nickname:'],
        [/^¡Mano a mano contra (.+)! Objetivo:\s*([\d.,]+)\s*pts 🎯$/, 'Head-to-head vs $1! Target: $2 pts 🎯'],
        [/^¡([\d.,]+) puntos guardados en el ranking! 🚀$/, '$1 points saved to the rankings! 🚀'],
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
        [/^(POR|DFC|LD|LI|MCD|MC|MCO|MI|MD|EI|ED|SD|DC|DT)\s*·\s*(\d+)$/, (_, code, ovr) => {
            const m = { POR: 'GK', DFC: 'CB', LD: 'RB', LI: 'LB', MCD: 'CDM', MC: 'CM', MCO: 'CAM', MI: 'LM', MD: 'RM', EI: 'LW', ED: 'RW', SD: 'CF', DC: 'ST', DT: 'MGR' };
            return `${m[code] || code} · ${ovr}`;
        }],
        [/^DT\s+(\d+)$/, 'MGR $1'],
        [/^DT:\s*(.+)$/, 'Mgr: $1'],
        [/^DT\s+([A-Za-zÁÉÍÓÚáéíóú].+)$/, 'Mgr. $1'],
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
        [/^(\d+) de 5 aciertos/, '$1 of 5 correct'],

        // --- FASE 2 PATTERNS: MODO CARRERA & CATÁLOGO ---
        [/^En curso \(([^)]+)\)$/, (_, r) => `In progress (${RONDAS_COPA_EN[r.trim()] || r.trim()})`],
        [/^Continuar \(([^)]+)\)$/, (_, r) => `Continue (${RONDAS_COPA_EN[r.trim()] || r.trim()})`],
        [/^Avanzar a (.+)$/, (_, r) => `Advance to ${RONDAS_COPA_EN[r.trim()] || r.trim()}`],
        [/^¡Retomando (.+) en (.+)! 🏆$/, (_, c, r) => `Resuming ${traducirTexto(c)} in ${RONDAS_COPA_EN[r.trim()] || r.trim()}! 🏆`],
        [/^Desbloquea en Nivel 4 \(Actual:\s*(\d+)\/4\)$/, 'Unlocks at Level 4 (Current: $1/4)'],
        [/^Química individual:\s*(\d+)\/3$/, 'Individual chemistry: $1/3'],
        [/^(\d+) Clubes · (\d+) Fechas$/, '$1 Clubs · $2 Matchdays'],
        [/^(\d+) Clubes · Todos contra todos$/, '$1 Clubs · Round-robin'],
        [/^FECHA (\d+) DE (\d+)$/, 'MATCHDAY $1 OF $2'],
        [/^FECHA (\d+) DE (\d+) · PRÓXIMO PARTIDO$/, 'MATCHDAY $1 OF $2 · NEXT MATCH'],
        [/^(\d+) de (\d+)$/, '$1 of $2'],
        [/^(TU EQUIPO|LOCAL|VISITANTE)\s*·\s*GRL\s*(\d+)$/, (_, rol, ovr) => {
            const m = { 'TU EQUIPO': 'YOUR TEAM', 'LOCAL': 'HOME', 'VISITANTE': 'AWAY' };
            return `${m[rol] || rol} · OVR ${ovr}`;
        }],
        [/^¡Temporada iniciada en (.+)! ⚽$/, (_, l) => `Season started in ${traducirTexto(l)}! ⚽`],
        [/^Fecha (\d+) simulada\. ¡Turno de la siguiente fecha!$/, 'Matchday $1 simulated. Ready for the next round!'],
        [/^Tu equipo cerró la liga en el puesto #(\d+)\. ¡Reclamá tu botín!$/, 'Your club finished #$1 in the league. Claim your reward!'],
        [/^Tu equipo finalizó en la posición #(\d+)\. Botín de temporada reclamado\.$/, 'Your club finished #$1. Season reward claimed.'],
        [/^Botín de Campeón Reclamado \(\+(\d+) SP\)$/, 'Champion Loot Claimed (+$1 SP)'],
        [/^🏆 CAMPEÓN:\s*(.+)$/, '🏆 CHAMPION: $1'],
        [/^¡CAMPEÓN DE (.+)!$/, (_, l) => `${traducirTexto(l).toUpperCase()} CHAMPION!`],
        [/^COFRE DE (.+)$/, (_, l) => `${traducirTexto(l).toUpperCase()} VAULT`],
        [/^#(\d+)º PUESTO$/, '#$1 PLACE'],
        [/^¡Victoria! \+3 Puntos · Ver Tabla$/, 'Victory! +3 Points · View Table'],
        [/^¡Empate! \+1 Punto · Ver Tabla$/, 'Draw! +1 Point · View Table'],
        [/^Derrota\. Sin puntos esta fecha · Ver Tabla$/, 'Defeat. No points this round · View Table'],
        [/^(\d+) Goles?$/, (_, n) => `${n} ${Number(n) === 1 ? 'Goal' : 'Goals'}`],
        [/^(\d+) Gol anotados?$/i, '$1 Goal scored'],
        [/^Goles anotados$/, 'Goals scored'],
        [/^Gol anotado$/, 'Goal scored'],
        [/^Asistencias$/, 'Assists'],
        [/^Asistencia$/, 'Assist'],
        [/^(\d+) Asist\.$/, '$1 Ast'],
        [/^DIF ([+\-]?\d+)$/, 'GD $1'],
        [/^(\d+) GC en (\d+) PJ$/, '$1 GA in $2 MP'],
        [/^(\d+) Goles Rec\.$/, '$1 Goals Against'],
        [/^En (\d+) Partidos$/, 'In $1 Matches'],
        [/^(\d+)G · (\d+)E · (\d+)P$/, '$1W · $2D · $3L'],
        [/^(\d+)G (\d+)E (\d+)P$/, '$1W $2D $3L'],
        [/^Partidos del Once:\s*(\d+)G · (\d+)E · (\d+)P$/, 'Starting XI Record: $1W · $2D · $3L'],
        [/^Tus partidos del Once:\s*(\d+)G · (\d+)E · (\d+)P$/, 'Your Starting XI Record: $1W · $2D · $3L'],
        [/^(\d+) PJ$/, '$1 MP'],
        [/^(\d+)% · (\d+) PJ$/, '$1% · $2 MP'],
        [/^(\d+) Copas$/, '$1 Cups'],
        [/^(\d+) Ligas$/, '$1 Leagues'],
        [/^Mes de ([A-Za-zÁÉÍÓÚáéíóú]+)$/, (_, m) => `${MESES_EN[m] || m}`],
        [/^Temporada ([A-Za-zÁÉÍÓÚáéíóú]+)$/, (_, m) => `${MESES_EN[m] || m} Season`],
        [/^Top 50 ([A-Za-zÁÉÍÓÚáéíóú]+)$/, (_, m) => `Top 50 ${MESES_EN[m] || m}`],
        [/^Ligas ([A-Za-zÁÉÍÓÚáéíóú]+)$/, (_, m) => `${MESES_EN[m] || m} Leagues`],
        [/^TUS COPAS \(([A-ZÁÉÍÓÚ]+)\)$/, (_, m) => `YOUR CUPS (${MESES_EN[m] || m})`],
        [/^LIGAS EN ([A-ZÁÉÍÓÚ]+)$/, (_, m) => `LEAGUES IN ${MESES_EN[m] || m}`],
        [/^45'\+(\d+) · ET$/, '45\'+$1 · HT'],
        [/^90'\+(\d+)'? · FIN$/, '90\'+$1 · FT'],
        [/^COMIENZA EN (\d+)\.\.\.$/, 'KICK-OFF IN $1...'],
        [/^TANDA DE PENALES · TIRO (\d+)$/, 'PENALTY SHOOTOUT · KICK $1'],
        [/^TANDA DE PENALES · ATAJADA (\d+)$/, 'PENALTY SHOOTOUT · SAVE $1'],
        [/^⚽ ¡TE TOCA PATEAR! \(([^)]+)\)$/, '⚽ YOUR TURN TO SHOOT! ($1)'],
        [/^🧤 ¡TE TOCA ATAJAR! \(([^)]+)\)$/, '🧤 YOUR TURN TO SAVE! ($1)'],
        [/^DUELO DE COMUNIDAD · BOTÍN: 2 SP \((\d+)\/3 HOY\)$/, 'COMMUNITY DUEL · LOOT: 2 SP ($1/3 TODAY)'],
        [/^¡Campeón de la (.+)! Sumaste \+(\d+) SP 🏆👑$/, (_, c, s) => `${traducirTexto(c)} Champion! Earned +${s} SP 🏆👑`],
        [/^¡Derrotaste al equipo de (.+)! Sumaste \+(\d+) SP 🔥 \((\d+)\/3 diarios con premio\)$/, 'You defeated $1\'s squad! Earned +$2 SP 🔥 ($3/3 daily rewards)'],
        [/^¡Derrotaste al equipo de (.+)! Victoria amistosa registrada ⚔️ \(Límite diario de 3 duelos con SP completado\)$/, 'You defeated $1\'s squad! Friendly win recorded ⚔️ (3/3 daily SP limit reached)'],
        [/^Caíste frente al equipo de (.+)\. ¡A entrenar a tus titulares! ⚽$/, 'Defeated by $1\'s squad. Time to train your Starting XI! ⚽'],
        [/^¡(.+) subió a (\d+) GRL! \((-\d+ SP)\) 🔥$/, '$1 upgraded to $2 OVR! ($3) 🔥'],
        [/^Necesitás (\d+) SP para entrenar a este futbolista \(GRL (\d+)\)\. ¡Jugá StadiumGuessr o torneos para sumar más! ⚽$/, 'You need $1 SP to train this player (OVR $2). Play StadiumGuessr or cups to earn more! ⚽'],
        [/^(.+) todavía no tiene los 11 titulares desbloqueados \(Requiere Nivel 4\)$/, '$1 hasn\'t unlocked a Starting XI yet (Requires Level 4)'],
        [/^¡Acreditaste \+(\d+) SP y \+([\d.,]+) XP a tu club! ⚡🏆$/, '+$1 SP and +$2 XP credited to your club! ⚡🏆'],
        [/^¡(.+) es tu Capitán! 👑$/, '$1 is now your Captain! 👑'],
        [/^¡(.+) es Director Técnico y no puede jugar en la cancha! 📋$/, '$1 is a Manager and can\'t play on the pitch! 📋'],
        // Catálogo dinámicos
        [/^Ya votaste (\d+)★$/, 'You rated $1★'],
        [/^Ya calificaste este estadio anteriormente con (\d+)★$/, 'You already rated this stadium $1★'],
        [/^¡Calificaste (.+) con (\d+)★! \(\+50 XP\)$/, 'You rated $1 $2★! (+50 XP)'],
        [/^Removido de visitados:\s*(.+)$/, 'Removed from visited: $1'],
        [/^Removido de deseados:\s*(.+)$/, 'Removed from wishlist: $1'],
        [/^📍 ¡Marcaste (.+) como visitado!$/, '📍 Marked $1 as visited!'],
        [/^⭐ ¡Agregaste (.+) a tu lista de deseos!$/, '⭐ Added $1 to your wishlist!'],
        [/^✈️ Volando a:\s*(.+)$/, '✈️ Flying to: $1'],
        [/^BÚSQUEDA:\s*"(.+)"$/, 'SEARCH: "$1"'],
        [/^(.+) · (Inglaterra|España|Italia|Francia|Alemania|Brasil|México|Estados Unidos|Países Bajos|Escocia|Gales|Irlanda|Bélgica|Suiza|Suecia|Dinamarca|Noruega|Polonia|Grecia|Turquía|Rusia|Croacia|Japón|Corea del Sur|Arabia Saudita|Egipto|Marruecos|Canadá|Perú|Internacional)$/,
            (_, club, pais) => `${club} · ${PAISES_EN[pais] || pais}`],
        [/^(Inglaterra|España|Italia|Francia|Alemania|Brasil|México|Estados Unidos|Países Bajos|Escocia|Gales|Irlanda|Bélgica|Suiza|Suecia|Dinamarca|Noruega|Polonia|Grecia|Turquía|Rusia|Croacia|Japón|Corea del Sur|Arabia Saudita|Egipto|Marruecos|Canadá|Perú|Internacional) · (.+)$/,
            (_, pais, club) => `${PAISES_EN[pais] || pais} · ${club}`],
        // Duelo de Capacidad 1 vs 1 + Misiones Diarias + Atlas
        [/^RONDA (\d+) \/ (\d+)$/, 'ROUND $1 / $2'],
        [/^RESUMEN DE RONDAS \((\d+)\)$/, 'ROUND SUMMARY ($1)'],
        [/^MS · R(\d+)$/, 'SD · R$1'],
        [/^MUERTE SÚBITA · R(\d+)$/, 'SUDDEN DEATH · R$1'],
        [/^CONECTANDO A SALA #([A-Z0-9-]+)$/i, 'CONNECTING TO ROOM #$1'],
        [/^(.+) se unió\. Iniciando duelo\.\.\.$/, '$1 joined. Starting duel...'],
        [/^(.+) se unió\. Sincronizando\.\.\.$/, '$1 joined. Syncing...'],
        [/^Diferencia:\s*([\d.,]+)\s*esp\.$/, 'Difference: $1 seats'],
        [/^Diferencia de ([\d.,]+) espectadores · Racha final:$/, 'Difference of $1 seats · Final streak:'],
        [/^¡Racha de (\d+) en ¿Cuál es más grande\?! \(\+(\d+) XP\)$/, 'Streak of $1 in Which is Bigger?! (+$2 XP)'],
        [/^Rival encontrado:\s*(.+)$/, 'Opponent found: $1'],
        [/^Empate en (\d+)\. Comienza la Muerte Súbita\.$/, 'Tied at $1. Sudden Death begins.'],
        [/^(.+) abandonó el encuentro antes de tiempo\.$/, '$1 left the match early.'],
        [/^Definido en Muerte Súbita \(Ronda (\d+)\)\.$/, 'Decided in Sudden Death (Round $1).'],
        [/^Resultado final tras (\d+) rondas\.$/, 'Final score after $1 rounds.'],
        [/^¡Misión completada! Entrá a Misiones de Hoy para cobrar \+(\d+) XP$/, 'Mission complete! Open Daily Missions to claim +$1 XP'],
        [/^¡Recompensa cobrada! \+(\d+) XP(?:\s+y\s+\+(\d+)\s+PH)?$/, (_, xp, ph) => `Reward claimed! +${xp} XP${ph ? ` & +${ph} SP` : ''}`],
        [/^\+(\d+)\s+XP\s*·\s*\+(\d+)\s+PH$/, '+$1 XP · +$2 SP'],
        [/^Ya fui \((\d+)\)$/, 'Visited ($1)'],
        [/^Quiero ir \((\d+)\)$/, 'Wishlist ($1)'],
        [/^Quitado:\s*(.+)$/, 'Removed: $1'],
        [/^Sellaste (.+) en tu Pasaporte$/, 'Stamped $1 in your Passport'],
        [/^Agregaste (.+) a Quiero ir$/, 'Added $1 to Wishlist'],
        [/^(\d+)\s+canchas?(?:\s*·\s*(\d+)%)?$/, (_, n, pct) => `${n} ${Number(n) === 1 ? 'stadium' : 'stadiums'}${pct ? ` · ${pct}%` : ''}`],
        [/^(\d+)\s+rondas?$/, (_, n) => `${n} ${Number(n) === 1 ? 'round' : 'rounds'}`],
        [/^\+(\d+)\s+más$/, '+$1 more']
    ];

    // =========================================================================
    // 2B. TRADUCTOR DE RELATOS EN VIVO Y SUBTÍTULOS CON HTML INTERNO (<b>...</b>)
    // =========================================================================
    const ACC_EN = { 'cabezazo': 'header', 'tiro libre': 'free kick', 'penal': 'penalty', 'remate': 'shot', 'Cabezazo': 'Header', 'Tiro libre': 'Free kick', 'Penal': 'Penalty', 'Remate': 'Shot' };
    const RELATOS_PATTERNS = [
        [/^El DT ordena mentalidad defensiva: cerrojo en bloque bajo y repliegue ordenado\.$/,
            'The manager switches to Defensive: low block and disciplined shape.'],
        [/^El DT dispone mentalidad equilibrada: bloque medio y posesión controlada\.$/,
            'The manager sets a Balanced approach: mid-block and controlled possession.'],
        [/^¡El DT ordena mentalidad ofensiva! Adelantar líneas y presión en campo rival\.$/,
            'Attacking mentality ordered! Pushing lines high and pressing in the opponent\'s half.'],
        [/^¡GOLAZO! Pase de (<b>.+?<\/b>) y definición de (<b>.+?<\/b>)\.$/,
            'WHAT A GOAL! Pass by $1 and clinical finish from $2!'],
        [/^¡GOLAZO de (<b>.+?<\/b>)! Se la sacó a todos de encima y la mandó adentro\.$/,
            'STUNNER by $1! Beats everyone and smashes it home!'],
        [/^Gol de (<b>.+?<\/b>): pase de (<b>.+?<\/b>) y remate de (<b>.+?<\/b>)\.$/,
            'Goal for $1: pass by $2 and finish from $3.'],
        [/^Gol de (<b>.+?<\/b>): (<b>.+?<\/b>) define con categoría\.$/,
            'Goal for $1: $2 finishes with class.'],
        [/^¡Atajadón de (<b>.+?<\/b>)! Le saca el remate a (<b>.+?<\/b>) y lo manda al córner\.$/,
            'Brilliant save by $1! Denies $2 and tips it out for a corner.'],
        [/^(<b>.+?<\/b>) se queda con el remate de (<b>.+?<\/b>)\. Seguro bajo los tres palos\.$/,
            '$1 collects the shot from $2 comfortably between the sticks.'],
        [/^Remate de (<b>.+?<\/b>) y (<b>.+?<\/b>) la rechaza al medio del área\. ¡Peligro!$/,
            'Strike by $1 and $2 parries it back into the box — danger!'],
        [/^¡Al palo! El (cabezazo|tiro libre|penal|remate) de (<b>.+?<\/b>) se estrella en el poste\.$/,
            (_, acc, p) => `Off the woodwork! The ${ACC_EN[acc] || 'shot'} from ${p} rattles the post!`],
        [/^(Cabezazo|Tiro libre|Penal|Remate) de (<b>.+?<\/b>) que se va desviado\.$/,
            (_, acc, p) => `${ACC_EN[acc] || 'Shot'} by ${p} drifts wide of the target.`],
        [/^¡(<b>.+?<\/b>) avanza con peligro hacia el área rival!$/,
            '$1 drives dangerously toward the box!'],
        [/^(<b>.+?<\/b>) comanda la ofensiva de Tu Once\.$/,
            '$1 leads the attack for Your XI.'],
        [/^Ataque profundo de Tu Once: (<b>.+?<\/b>) busca la habilitación\.$/,
            'Deep attack by Your XI: $1 looks for the through ball.'],
        [/^(<b>.+?<\/b>) adelanta sus líneas y busca abrir la cancha\.$/,
            '$1 pushes forward and stretches the pitch.'],
        [/^Peligro en el fondo: (<b>.+?<\/b>) encara hacia el área\.$/,
            'Danger at the back: $1 drives straight at the defense!'],
        [/^(<b>.+?<\/b>) presiona en tres cuartos de campo rival\.$/,
            '$1 presses high in the attacking third.'],
        [/^Buena recuperación de (<b>.+?<\/b>) en la marca\.$/,
            'Sharp ball recovery by $1.'],
        [/^(<b>.+?<\/b>) presiona y recupera el balón para (.+)\.$/,
            '$1 presses and wins the ball back for $2.'],
        [/^(<b>.+?<\/b>) se eleva más alto que todos y despeja el centro\.$/,
            '$1 rises highest to clear the cross.'],
        [/^Córner para tu equipo\. Va a ejecutarlo (<b>.+?<\/b>)\.$/,
            'Corner kick for your team. $1 steps up to take it.'],
        [/^Tiro de esquina para (<b>.+?<\/b>)\. Cuidado en el área\.$/,
            'Corner kick for $1. Danger in the box.'],
        [/^¡PENAL! (<b>.+?<\/b>) se prepara para patear desde los doce pasos\.$/,
            'PENALTY! $1 steps up to the spot.'],
        [/^¡Derribó (<b>.+?<\/b>) a (<b>.+?<\/b>) dentro del área! El árbitro no duda\.$/,
            '$1 brings down $2 inside the box! The referee points to the spot immediately.'],
        [/^Falta de (<b>.+?<\/b>) sobre (<b>.+?<\/b>) al borde del área\. Tiro libre peligroso\.$/,
            'Foul by $1 on $2 on the edge of the box. Dangerous free kick!'],
        [/^Falta táctica de (<b>.+?<\/b>) sobre (<b>.+?<\/b>) para frenar la transición\.$/,
            'Tactical foul by $1 on $2 to stop the counter-attack.'],
        [/^🔄 <b>Cambios tácticos:<\/b> Ingresan piernas frescas del banco para oxigenar el mediocampo y el ataque\.$/,
            '🔄 <b>Tactical Subs:</b> Fresh legs come off the bench to energize midfield and attack.'],
        [/^🗣️ <b>Charla de vestuario:<\/b> ¡Fuerte arenga del DT! El Once sale con el cuchillo entre los dientes para el segundo tiempo\.$/,
            '🗣️ <b>Team Talk:</b> Fiery speech from the manager! Your XI comes out fired up for the 2nd half.'],
        [/^📋 <b>Mismo plan:<\/b> El DT mantiene el esquema táctico sin cambios y el equipo sale a disputar el segundo tiempo\.$/,
            '📋 <b>Same Plan:</b> The manager sticks with the game plan for the 2nd half.'],
        [/^Tu Once domina la posesión y rota la pelota en el mediocampo\.$/,
            'Your XI controls possession and moves the ball cleanly through midfield.'],
        [/^(.+) cuida la tenencia del balón buscando los espacios\.$/,
            '$1 keeps possession patiently probing for space.'],
        [/^Duelo muy parejo y disputado con dientes apretados en la mitad\.$/,
            'Tightly contested battle in the middle of the park.'],
        [/^Elegí la zona del arco para colocar el remate con (<b>.+?<\/b>)$/,
            'Pick a target zone in the goal to shoot with $1'],
        [/^¡Elegí a qué zona tirarte para atajar con (<b>.+?<\/b>)!$/,
            'Pick a zone to dive and make the save with $1!'],
        [/^Elegí la zona del disparo con (<b>.+?<\/b>)$/,
            'Pick where to aim the free kick with $1'],
        [/^Elegí la zona del arco para colocar el tiro con (<b>.+?<\/b>)$/,
            'Pick a target zone in the goal to shoot with $1']
    ];

    function obtenerPack(lang) {
        if (lang === 'en') {
            return {
                exact: EXACT_ES_TO_EN,
                pos: POS_EN,
                patterns: PATTERNS_ES_TO_EN,
                relatos: RELATOS_PATTERNS,
                ltTh: LT_TH_EN,
                meta: {
                    title: 'Estadios Virtuales | Guess the Football Stadium from the Sky',
                    description: 'Can you recognize a football stadium from the sky? Play StadiumGuessr free, pinpoint world stadiums in aerial flyovers, and build your Starting XI in Career Mode.'
                }
            };
        }
        if (lang === 'pt' && window.__EV_I18N_PACKS && window.__EV_I18N_PACKS.pt) {
            return window.__EV_I18N_PACKS.pt;
        }
        return null;
    }

    function traducirRelato(html, lang) {
        const target = lang || currentLang;
        if (target === 'es' || !html || typeof html !== 'string') return html;
        const pack = obtenerPack(target);
        if (!pack) return html;
        const s = html.trim();
        for (let i = 0; i < pack.relatos.length; i++) {
            const [re, rep] = pack.relatos[i];
            if (re.test(s)) return s.replace(re, rep);
        }
        return traducirTexto(html, target);
    }

    function normalizarClaveTrivia(str) {
        return String(str || '')
            .replace(/[\u2018\u2019]/g, "'")
            .replace(/[\u201C\u201D]/g, '"')
            .replace(/\s+/g, ' ')
            .trim();
    }

    let triviasCargando = false;
    function cargarTriviasI18nLazy() {
        if (currentLang === 'es') return;
        if (window.__EV_TRIVIAS_I18N || triviasCargando) return;
        if (typeof document === 'undefined' || !document.head) return;
        triviasCargando = true;
        const sc = document.createElement('script');
        sc.src = 'js/trivias_i18n.js?v=20261214_1';
        sc.async = true;
        sc.onload = function () {
            triviasCargando = false;
            if (currentLang !== 'es' && document.body && !isApplying) {
                isApplying = true;
                try { traducirSubarbol(document.body, currentLang); } finally { isApplying = false; }
            }
        };
        sc.onerror = function () { triviasCargando = false; };
        document.head.appendChild(sc);
    }

    function traducirTexto(raw, lang) {
        const target = lang || currentLang;
        if (target === 'es' || !raw || typeof raw !== 'string') return raw;
        const pack = obtenerPack(target);
        if (!pack) return raw;

        const lead = raw.match(/^\s*/)[0];
        const trail = raw.match(/\s*$/)[0];
        const core = raw.trim();
        if (!core) return raw;
        if (core === '¡') return '';
        if (core.length < 2) return raw;

        // 1. Coincidencia exacta
        if (Object.prototype.hasOwnProperty.call(pack.exact, core)) {
            return lead + pack.exact[core] + trail;
        }
        // 2. Coincidencia exacta en POS
        if (pack.pos && Object.prototype.hasOwnProperty.call(pack.pos, core)) {
            return lead + pack.pos[core] + trail;
        }
        // 3. Trivias de estadios (prioriza columnas futuras de Supabase y luego el paquete lazy)
        if (core.length >= 20 && (window.__EV_TRIVIAS_EXTRA || window.__EV_TRIVIAS_I18N)) {
            const tKey = normalizarClaveTrivia(core);
            const tExtra = window.__EV_TRIVIAS_EXTRA && window.__EV_TRIVIAS_EXTRA[tKey];
            if (tExtra && tExtra[target]) {
                return lead + tExtra[target] + trail;
            }
            const tEntry = window.__EV_TRIVIAS_I18N && window.__EV_TRIVIAS_I18N[tKey];
            if (tEntry && tEntry[target]) {
                return lead + tEntry[target] + trail;
            }
        }
        // 4. Reglas regex
        for (let i = 0; i < pack.patterns.length; i++) {
            const [re, rep] = pack.patterns[i];
            if (re.test(core)) {
                return lead + core.replace(re, rep) + trail;
            }
        }
        return raw;
    }

    // =========================================================================
    // 3. MOTOR DOM REVERSIBLE TRILINGÜE (WeakMap + MutationObserver)
    // =========================================================================
    const origTextMap = new WeakMap();
    const lastTextMap = new WeakMap();
    const origAttrMap = new WeakMap();
    const lastAttrMap = new WeakMap();
    const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE']);
    const ATTRS_TO_TRANSLATE = ['placeholder', 'title', 'aria-label'];
    let observer = null;
    let isApplying = false;

    function debeIgnorarElemento(el) {
        if (!el || el.nodeType !== 1) return false;
        if (SKIP_TAGS.has(el.tagName)) return true;
        if (el.dataset && el.dataset.noI18n === 'true') return true;
        if (el.id === 'lang-dropdown-wrap' || el.id === 'lang-toggle-btn' || el.closest?.('#lang-dropdown-wrap')) return true;
        if (el.classList) {
            if (el.classList.contains('fut-name') || el.id === 'sg2-hub-nick' || el.id === 'hero-profile-nick') {
                return true;
            }
        }
        return false;
    }

    function debeIgnorarAtributos(el) {
        if (!el || el.nodeType !== 1) return true;
        if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'NOSCRIPT' || el.tagName === 'CODE' || el.tagName === 'PRE') return true;
        if (el.dataset && el.dataset.noI18n === 'true') return true;
        if (el.id === 'lang-dropdown-wrap' || el.id === 'lang-toggle-btn' || el.closest?.('#lang-dropdown-wrap')) return true;
        return false;
    }

    function traducirAtributos(el, targetLang) {
        if (!el || el.nodeType !== 1 || debeIgnorarAtributos(el)) return;
        let saved = origAttrMap.get(el);
        let last = lastAttrMap.get(el);
        for (let i = 0; i < ATTRS_TO_TRANSLATE.length; i++) {
            const attr = ATTRS_TO_TRANSLATE[i];
            if (!el.hasAttribute(attr)) continue;
            const cur = el.getAttribute(attr);
            if (targetLang !== 'es') {
                if (!saved) { saved = {}; origAttrMap.set(el, saved); }
                if (!last) { last = {}; lastAttrMap.set(el, last); }
                if (!(attr in saved)) {
                    saved[attr] = cur;
                } else if (cur !== saved[attr] && cur !== last[attr]) {
                    saved[attr] = cur;
                }
                const tr = traducirTexto(saved[attr], targetLang);
                last[attr] = tr;
                if (tr !== cur) el.setAttribute(attr, tr);
            } else if (saved && attr in saved) {
                if (last) last[attr] = saved[attr];
                if (cur !== saved[attr]) el.setAttribute(attr, saved[attr]);
            }
        }
    }

    const LT_TH_EN = { 'G': 'W', 'E': 'D', 'P': 'L', 'GC': 'GA', 'DIF': 'GD', 'PJ': 'MP' };

    function procesarNodoTexto(node, targetLang) {
        if (!node || node.nodeType !== 3) return;
        const parent = node.parentElement;
        if (!parent || debeIgnorarElemento(parent)) return;

        const cur = node.nodeValue;
        if (targetLang !== 'es') {
            if (!cur || !cur.trim()) return;
            const pack = obtenerPack(targetLang);
            if (!pack) return;
            let orig = origTextMap.get(node);
            const prevApplied = lastTextMap.get(node);
            if (orig === undefined) {
                orig = cur;
                origTextMap.set(node, orig);
            } else if (cur !== orig && cur !== prevApplied) {
                // El juego reescribió el nodo dinámicamente con un texto nuevo en español
                orig = cur;
                origTextMap.set(node, orig);
            }
            let tr;
            if (parent.tagName === 'TH' && parent.closest('.lt-table') && pack.ltTh && Object.prototype.hasOwnProperty.call(pack.ltTh, orig.trim())) {
                tr = pack.ltTh[orig.trim()];
            } else {
                tr = traducirTexto(orig, targetLang);
            }
            lastTextMap.set(node, tr);
            if (tr !== cur) {
                node.nodeValue = tr;
            }
        } else {
            const orig = origTextMap.get(node);
            if (orig !== undefined) {
                lastTextMap.set(node, orig);
                if (cur !== orig) node.nodeValue = orig;
            }
        }
    }

    function traducirSubarbol(root, targetLang) {
        if (!root) return;
        if (root.nodeType === 3) {
            procesarNodoTexto(root, targetLang);
            return;
        }
        if (root.nodeType !== 1 && root.nodeType !== 9) return;
        if (root.nodeType === 1) {
            traducirAtributos(root, targetLang);
            if (debeIgnorarElemento(root)) return;
        }

        const walker = document.createTreeWalker(
            root,
            NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
            {
                acceptNode: function (n) {
                    if (n.nodeType === 1 && debeIgnorarElemento(n)) {
                        traducirAtributos(n, targetLang);
                        return NodeFilter.FILTER_REJECT;
                    }
                    return NodeFilter.FILTER_ACCEPT;
                }
            }
        );

        let n;
        while ((n = walker.nextNode())) {
            if (n.nodeType === 3) {
                procesarNodoTexto(n, targetLang);
            } else if (n.nodeType === 1) {
                traducirAtributos(n, targetLang);
            }
        }
    }

    function actualizarMetadatos(lang) {
        try {
            document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
            document.documentElement.dataset.lang = lang;
            const pack = obtenerPack(lang);
            const desc = document.querySelector('meta[name="description"]');
            if (pack && pack.meta) {
                document.title = pack.meta.title;
                if (desc) {
                    if (!desc.dataset.origContent) desc.dataset.origContent = desc.getAttribute('content') || '';
                    desc.setAttribute('content', pack.meta.description);
                }
            } else {
                document.title = 'Estadios Virtuales | Juego de Adivinar Estadios y Sobrevuelos Aéreos';
                if (desc && desc.dataset.origContent) {
                    desc.setAttribute('content', desc.dataset.origContent);
                }
            }
        } catch (_) {}
    }

    function cerrarMenuIdiomaEV() {
        const wrap = document.getElementById('lang-dropdown-wrap');
        const btn = document.getElementById('lang-toggle-btn');
        if (wrap) wrap.classList.remove('open');
        if (btn) btn.setAttribute('aria-expanded', 'false');
    }

    function actualizarBotonIdioma() {
        const btn = document.getElementById('lang-toggle-btn');
        const codeEl = document.getElementById('lang-active-code');
        if (codeEl) codeEl.textContent = currentLang.toUpperCase();
        if (btn) {
            const titles = { es: 'Cambiar idioma', en: 'Switch language', pt: 'Mudar idioma' };
            btn.setAttribute('title', titles[currentLang] || 'Language');
            btn.setAttribute('aria-label', titles[currentLang] || 'Language');
        }
        document.querySelectorAll('#lang-dropdown-menu .lang-menu-opt').forEach(opt => {
            const isAct = opt.dataset.lang === currentLang;
            opt.classList.toggle('active', isAct);
            opt.setAttribute('aria-selected', isAct ? 'true' : 'false');
        });
    }

    function iniciarObserver() {
        if (observer || !document.body) return;
        observer = new MutationObserver((mutations) => {
            if (isApplying || currentLang === 'es') return;
            isApplying = true;
            try {
                for (let i = 0; i < mutations.length; i++) {
                    const m = mutations[i];
                    if (m.type === 'characterData') {
                        procesarNodoTexto(m.target, currentLang);
                    } else if (m.type === 'childList') {
                        for (let j = 0; j < m.addedNodes.length; j++) {
                            traducirSubarbol(m.addedNodes[j], currentLang);
                        }
                    } else if (m.type === 'attributes') {
                        traducirAtributos(m.target, currentLang);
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
        const target = SUPPORTED.has(lang) ? lang : 'es';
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
            if (target !== 'es') {
                cargarTriviasI18nLazy();
                traducirSubarbol(document.body, target);
                iniciarObserver();
            } else {
                detenerObserver();
                traducirSubarbol(document.body, 'es');
            }
        } finally {
            isApplying = false;
        }

        try {
            window.dispatchEvent(new CustomEvent('ev:langchange', { detail: { lang: target } }));
        } catch (_) {}
    }

    // Controladores del menú desplegable de idiomas
    window.toggleMenuIdiomaEV = function (ev) {
        if (ev) ev.stopPropagation();
        const wrap = document.getElementById('lang-dropdown-wrap');
        const btn = document.getElementById('lang-toggle-btn');
        if (!wrap) return;
        const abierto = wrap.classList.toggle('open');
        if (btn) btn.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    };

    window.seleccionarIdiomaEV = function (lang, ev) {
        if (ev) ev.stopPropagation();
        cerrarMenuIdiomaEV();
        aplicarIdioma(lang, true);
    };

    document.addEventListener('click', (e) => {
        const wrap = document.getElementById('lang-dropdown-wrap');
        if (wrap && wrap.classList.contains('open') && !wrap.contains(e.target)) {
            cerrarMenuIdiomaEV();
        }
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') cerrarMenuIdiomaEV();
    });

    // API pública global
    window.evIsEn = function () { return currentLang === 'en'; };
    window.evIsPt = function () { return currentLang === 'pt'; };
    window.evGetLang = function () { return currentLang; };
    window.evTr = function (esText) { return currentLang !== 'es' ? traducirTexto(esText, currentLang) : esText; };
    window.evTrTrivia = function (esText, estadioObj) {
        if (currentLang === 'es') return esText;
        if (estadioObj) {
            const col = currentLang === 'en'
                ? (estadioObj['Dato Curioso EN'] || estadioObj.dato_curioso_en)
                : (estadioObj['Dato Curioso PT'] || estadioObj.dato_curioso_pt);
            if (col && String(col).trim()) return String(col).trim();
        }
        cargarTriviasI18nLazy();
        return traducirTexto(esText, currentLang);
    };
    window.evTrRelato = function (html) { return traducirRelato(html, currentLang); };
    window.setIdiomaEV = function (lang) { aplicarIdioma(lang, true); };
    window.toggleIdiomaEV = function () {
        const order = ['es', 'en', 'pt'];
        const next = order[(order.indexOf(currentLang) + 1) % order.length];
        aplicarIdioma(next, true);
    };

    // Inicialización al cargar DOM
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => aplicarIdioma(currentLang, false));
    } else {
        aplicarIdioma(currentLang, false);
    }
})();
