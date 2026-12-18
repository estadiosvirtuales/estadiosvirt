const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_OUTPUT_DIR = "E:\\Google earth studio\\videos para mostrar\\DUELO DE CAPACIDAD";

// ==========================================
// CONFIGURACIÓN DE DUELOS
// ==========================================
const CONFIG_DUELOS = {
    'casla-huracan': {
        slug: 'SAN-LORENZO-VS-HURACAN',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico Porteño',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El clásico de barrio más grande del mundo',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_San_Lorenzo_vs_Huracan.mp4',
        portadaFileName: 'Portada_Duelo_San_Lorenzo_Huracan.jpg',
        bannerDiferencia: '¡HURACÁN POR SOLO 350 LUGARES!',
        team1: {
            id: 'casla',
            nombre: 'SAN LORENZO',
            estadio: 'Pedro Bidegain',
            apodo: 'Nuevo Gasómetro',
            capacidadNum: 47964,
            capacidadTexto: '47.964 esp.',
            escudoFile: 'San Lorenzo.webp',
            borderColor: '#004080',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\casla(listo)x2\\casla.mp4",
            esGanador: false
        },
        team2: {
            id: 'huracan',
            nombre: 'HURACÁN',
            estadio: 'Tomás Adolfo Ducó',
            apodo: 'El Palacio',
            capacidadNum: 48314,
            capacidadTexto: '48.314 esp.',
            escudoFile: 'Huracan.webp',
            borderColor: '#ffffff',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\huracan(listo)x2\\Huracan 3.mp4",
            esGanador: true
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿SAN LORENZO O HURACÁN? 🏟️🔥
¿Sabías cuál de los dos estadios del clásico de barrio tiene más capacidad oficial de espectadores? ¡El desenlace te va a sorprender! 😱

👉 ¿Acertaste o pensabas que era al revés? Dejanos tu voto en los comentarios.
🎮 Poné a prueba cuánto sabés de estadios en el link del perfil: estadiosvirtuales.com

#SanLorenzo #Huracan #ClasicoPorteño #NuevoGasometro #TomasAdolfoDuco #Estadios #FutbolArgentino #EstadiosVirtuales`
    },
    'river-boca': {
        slug: 'RIVER-VS-BOCA',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Superclásico',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El Superclásico del Fútbol Argentino',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_River_vs_Boca.mp4',
        portadaFileName: 'Portada_Duelo_River_Boca.jpg',
        bannerDiferencia: '¡EL MONUMENTAL POR +27.000 LUGARES!',
        team1: {
            id: 'river',
            nombre: 'RIVER PLATE',
            estadio: 'Mâs Monumental',
            apodo: 'El Monumental',
            capacidadNum: 85018,
            capacidadTexto: '85.018 esp.',
            escudoFile: 'River.webp',
            borderColor: '#ff2233',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\Monumental(listo)\\Nuevo\\Estadio Mas Monumental_River Plate.mp4",
            esGanador: true
        },
        team2: {
            id: 'boca',
            nombre: 'BOCA JUNIORS',
            estadio: 'Alberto J. Armando',
            apodo: 'La Bombonera',
            capacidadNum: 57200,
            capacidadTexto: '57.200 esp.',
            escudoFile: 'Boca.webp',
            borderColor: '#0044cc',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\Bombonera(listo)\\Bombonera(listo)\\bombonera.mp4",
            esGanador: false
        },
        copy: `=== VARIANTE 1 (Clásica / Retención) ===
🥊 DUELO DE CAPACIDAD: ¿RIVER O BOCA? 🏟️🔥
El Mâs Monumental (actualizado con su nueva fachada 2026) vs La Bombonera desde el aire. ¿Cuál tiene mayor capacidad oficial y por cuántos lugares de diferencia? 😱

👉 Dejá tu respuesta en comentarios antes de que termine la cuenta regresiva.
🎮 Desafiá tu conocimiento futbolero gratis en: estadiosvirtuales.com

#RiverPlate #BocaJuniors #Superclasico #MasMonumental #LaBombonera #Estadios #FutbolArgentino #EstadiosVirtuales

=== VARIANTE 2 (Debate / Polémica sana) ===
🔴⚪ vs 🔵🟡 ¡SUPERCLÁSICO DESDE EL AIRE! 🚁⚽
Muchos saben cuál es más grande, pero casi nadie acierta la diferencia exacta de espectadores entre el Monumental renovado y La Bombonera 👀

¿Acertaste el número o te sorprendió? Comentá abajo 👇
🔗 Jugá a adivinar estadios en el link de nuestro perfil: estadiosvirtuales.com

#River #Boca #SuperclasicoArgentino #Monumental #Bombonera #FutbolArgentino #EstadiosDeFutbol #EstadiosVirtuales

=== VARIANTE 3 (Corta / TikTok & Reels) ===
🥊 Mâs Monumental 2026 vs La Bombonera 🏟️🔥
¿Cuántos lugares de diferencia hay realmente entre los dos templos del Superclásico? Quedate hasta el final 👀

🎮 Jugá gratis al StadiumGuessr en estadiosvirtuales.com
#RiverPlate #BocaJuniors #Superclasico #Monumental #LaBombonera #TikTokFutbol #EstadiosVirtuales

=== VARIANTE 4 (Comunidad / Desafío) ===
🏟️ SUPERCLÁSICO DE CAPACIDAD: RIVER PLATE vs BOCA JUNIORS 🔥
Miralo desde el aire con el Monumental actualizado 2026 frente a la mítica Bombonera. ¿Qué otro duelo de capacidad querés ver en el próximo video? 🗳️

📲 Entrá a estadiosvirtuales.com y probá el Reto Diario.
#RiverPlate #BocaJuniors #Superclasico #Estadios #FutbolArgentino #LigaProfesional #EstadiosVirtuales

=== COMENTARIOS FIJADOS SUGERIDOS ===
1) 🗳️ ¿Sos de River 🔴⚪ o de Boca 🔵🟡? ¡Comentá qué otro clásico querés en el próximo Duelo de Capacidad y lo hacemos! 🏟️🔥
2) 🎮 ¿Cuánto sabés de estadios? Jugá gratis al StadiumGuessr en 👉 estadiosvirtuales.com (link en el perfil) ⚽`
    },
    'lanus-banfield': {
        slug: 'LANUS-VS-BANFIELD',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico del Sur',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El histórico Clásico del Sur',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Lanus_vs_Banfield.mp4',
        portadaFileName: 'Portada_Duelo_Lanus_Banfield.jpg',
        bannerDiferencia: '¡LANÚS POR +12.000 LUGARES!',
        team1: {
            id: 'lanus',
            nombre: 'LANÚS',
            estadio: 'Ciudad de Lanús',
            apodo: 'La Fortaleza',
            capacidadNum: 47027,
            capacidadTexto: '47.027 esp.',
            escudoFile: 'Lanus.webp',
            borderColor: '#82132b',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\lanus(listo)x2\\lanus.mp4",
            esGanador: true
        },
        team2: {
            id: 'banfield',
            nombre: 'BANFIELD',
            estadio: 'Florencio Sola',
            apodo: 'El Lencho',
            capacidadNum: 34901,
            capacidadTexto: '34.901 esp.',
            escudoFile: 'Banfield.webp',
            borderColor: '#008040',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\banfield(listo)x2\\banfield.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿LANÚS O BANFIELD? 🏟️🔥
La Fortaleza vs El Lencho. ¿Cuál de las dos canchas del Clásico del Sur tiene mayor capacidad de hinchas?

👉 Comentá tu voto antes de que se devele el resultado.
🎮 Poné a prueba cuánto sabés de canchas en: estadiosvirtuales.com

#Lanus #Banfield #ClasicoDelSur #LaFortaleza #FlorencioSola #Estadios #FutbolArgentino #EstadiosVirtuales`
    },
    'estudiantes-gimnasia': {
        slug: 'ESTUDIANTES-VS-GIMNASIA',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico Platense',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'La pasión de la Ciudad de La Plata',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Estudiantes_vs_Gimnasia.mp4',
        portadaFileName: 'Portada_Duelo_Estudiantes_Gimnasia.jpg',
        bannerDiferencia: '¡ESTUDIANTES POR APENAS 1.557 LUGARES!',
        team1: {
            id: 'estudiantes',
            nombre: 'ESTUDIANTES',
            estadio: 'Jorge Luis Hirschi',
            apodo: 'Estadio UNO',
            capacidadNum: 32530,
            capacidadTexto: '32.530 esp.',
            escudoFile: 'Estudiantes.webp',
            borderColor: '#d60000',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\EDLPx2\\Nuevo\\Estadio UNO Jorge Luis Hirschi.mp4",
            esGanador: true
        },
        team2: {
            id: 'gimnasia',
            nombre: 'GIMNASIA LP',
            estadio: 'Juan Carmelo Zerillo',
            apodo: 'El Bosque',
            capacidadNum: 30973,
            capacidadTexto: '30.973 esp.',
            escudoFile: 'Gimnasia.webp',
            borderColor: '#002f6c',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\Videos\\gelp.mp4",
            esGanador: false
        },
        copy: `=== VARIANTE 1 (Clásica / Retención) ===
🥊 DUELO DE CAPACIDAD: ¿ESTUDIANTES O GIMNASIA? 🏟️🔥
El Estadio UNO actualizado vs El Bosque platense desde el aire. ¡A pocas cuadras de distancia en La Plata, pero la diferencia es mínima! ¿Sabés cuál tiene más capacidad oficial? 😱

👉 Dejá tu voto en comentarios antes de que termine la cuenta regresiva.
🎮 Poné a prueba cuánto sabés de estadios gratis en: estadiosvirtuales.com

#Estudiantes #GimnasiaLP #GELP #EDLP #ClasicoPlatense #EstadioUNO #ElBosque #LaPlata #FutbolArgentino #EstadiosVirtuales

=== VARIANTE 2 (Debate / Polémica sana) ===
🔴⚪ vs 🔵⚪ ¡CLÁSICO PLATENSE DESDE EL AIRE! 🚁⚽
Están pegados en el Bosque, pero casi nadie acierta por cuántos lugares exactos se saca ventaja entre el Jorge Luis Hirschi (UNO) y el Juan Carmelo Zerillo 👀

¿Acertaste o pensabas que era al revés? Comentá abajo 👇
🔗 Jugá gratis al StadiumGuessr en el link del perfil: estadiosvirtuales.com

#EstudiantesDeLaPlata #Gimnasia #ClasicoPlatense #LaPlata #FutbolArgentino #EstadiosDeFutbol #EstadiosVirtuales

=== VARIANTE 3 (Corta / TikTok & Reels) ===
🥊 Estadio UNO vs El Bosque: ¿Cuál es más grande? 🏟️🔥
Una diferencia de apenas 1.557 lugares en pleno Bosque platense. Quedate hasta el final 👀

🎮 Jugá gratis en estadiosvirtuales.com
#Estudiantes #GimnasiaLP #ClasicoPlatense #EstadioUNO #ElBosque #TikTokFutbol #EstadiosVirtuales

=== VARIANTE 4 (Comunidad / Desafío) ===
🏟️ DUELO DE CAPACIDAD EN LA PLATA: ESTUDIANTES vs GIMNASIA 🔥
Mirá UNO renovado frente al mítico Bosque desde las alturas. ¿Qué otro clásico argentino querés ver en el próximo duelo? 🗳️

📲 Entrá a estadiosvirtuales.com y probá el Reto Diario.
#Estudiantes #Gimnasia #LaPlata #Estadios #FutbolArgentino #LigaProfesional #EstadiosVirtuales

=== COMENTARIOS FIJADOS SUGERIDOS ===
1) 🗳️ ¿Sos del Pincha 🔴⚪ o del Lobo 🔵⚪? ¡Comentá qué otro clásico querés en el próximo Duelo de Capacidad! 🏟️🔥
2) 🎮 ¿Cuánto sabés de estadios? Jugá gratis al StadiumGuessr en 👉 estadiosvirtuales.com (link en el perfil) ⚽`
    },
    'central-newells': {
        slug: 'CENTRAL-VS-NEWELLS',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico Rosarino',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'La máxima pasión de la ciudad de Rosario',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Central_vs_Newells.mp4',
        portadaFileName: 'Portada_Duelo_Central_Newells.jpg',
        bannerDiferencia: '¡CENTRAL POR CASI 5.000 LUGARES!',
        team1: {
            id: 'central',
            nombre: 'ROSARIO CENTRAL',
            estadio: 'Gigante de Arroyito',
            apodo: 'El Gigante',
            capacidadNum: 46955,
            capacidadTexto: '46.955 esp.',
            escudoFile: 'Rosario Central.webp',
            borderColor: '#003399',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\Videos\\Subidos\\central.mp4",
            esGanador: true
        },
        team2: {
            id: 'newells',
            nombre: "NEWELL'S",
            estadio: 'Marcelo Bielsa',
            apodo: 'El Coloso',
            capacidadNum: 42000,
            capacidadTexto: '42.000 esp.',
            escudoFile: 'Newells.webp',
            borderColor: '#cc0000',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\Videos\\Subidos\\newells.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿ROSARIO CENTRAL O NEWELL'S? 🏟️🔥
El Gigante de Arroyito vs El Coloso Marcelo Bielsa. ¿Cuál de los dos templos del Clásico Rosarino tiene mayor capacidad oficial de espectadores? 😱

👉 ¿Acertaste o pensabas que era al revés? Dejanos tu voto en los comentarios.
🎮 Poné a prueba cuánto sabés de estadios en el link del perfil: estadiosvirtuales.com

#RosarioCentral #Newells #ClasicoRosarino #GiganteDeArroyito #ColosoMarceloBielsa #ElColoso #Estadios #FutbolArgentino #EstadiosVirtuales`
    },
    'losandes-chicago': {
        slug: 'LOS-ANDES-VS-NUEVA-CHICAGO',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Lomas vs Mataderos',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Duelo de gigantes históricos del ascenso',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Los_Andes_vs_Nueva_Chicago.mp4',
        portadaFileName: 'Portada_Duelo_Los_Andes_Nueva_Chicago.jpg',
        bannerDiferencia: '¡LOS ANDES POR CASI 12.000 LUGARES!',
        team1: {
            id: 'losandes',
            nombre: 'LOS ANDES',
            estadio: 'Eduardo Gallardón',
            apodo: 'El Gallardón',
            capacidadNum: 36900,
            capacidadTexto: '36.900 esp.',
            escudoFile: 'Losandes.webp',
            borderColor: '#e60000',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\B\\Bloque B\\Los andes.mp4",
            esGanador: true
        },
        team2: {
            id: 'chicago',
            nombre: 'NUEVA CHICAGO',
            estadio: 'República de Mataderos',
            apodo: 'Mataderos',
            capacidadNum: 25000,
            capacidadTexto: '25.000 esp.',
            escudoFile: 'Chicago.webp',
            borderColor: '#008040',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\B\\Bloque A\\Nueva Chicago.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿LOS ANDES O NUEVA CHICAGO? 🏟️🔥
El Eduardo Gallardón de Lomas de Zamora vs la República de Mataderos. ¿Cuál de estos dos estadios históricos tiene mayor capacidad de hinchas? 😱

👉 ¿Acertaste o pensabas que era al revés? Dejanos tu voto en los comentarios.
🎮 Poné a prueba cuánto sabés de estadios en el link del perfil: estadiosvirtuales.com

#LosAndes #NuevaChicago #EduardoGallardon #RepublicaDeMataderos #Milrayitas #ToritoDeMataderos #Estadios #FutbolArgentino #EstadiosVirtuales`
    },
    'river-maracana': {
        slug: 'RIVER-VS-MARACANA',
        pais: 'Internacional',
        tituloBadge: '🥊 Duelo de Capacidad · Choque de Gigantes',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El Coloso Argentino vs El Templo Brasileño',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_River_vs_Maracana.mp4',
        portadaFileName: 'Portada_Duelo_River_Maracana.jpg',
        bannerDiferencia: '¡EL MONUMENTAL POR 6.180 LUGARES!',
        team1: {
            id: 'river',
            nombre: 'RIVER PLATE',
            estadio: 'Mâs Monumental',
            apodo: 'El Monumental',
            capacidadNum: 85018,
            capacidadTexto: '85.018 esp.',
            escudoFile: 'River.webp',
            borderColor: '#ff2233',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\Monumental(listo)\\Nuevo\\Estadio Mas Monumental_River Plate.mp4",
            esGanador: true
        },
        team2: {
            id: 'maracana',
            nombre: 'MARACANÃ',
            estadio: 'Jornalista Mário Filho',
            apodo: 'El Maracaná',
            capacidadNum: 78838,
            capacidadTexto: '78.838 esp.',
            escudoFile: 'Flamengo.webp',
            borderColor: '#cc0000',
            videoPath: "E:\\Google earth studio\\Brasil\\Maracaná.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿EL MONUMENTAL O EL MARACANÁ? 🏟️🔥
El Mâs Monumental de River Plate vs el legendario Maracaná de Río de Janeiro. ¿Cuál de estos dos gigantes de Sudamérica tiene hoy mayor capacidad oficial de público? 😱

👉 ¿Acertaste o pensabas que era al revés? Dejanos tu voto en los comentarios.
🎮 Poné a prueba cuánto sabés de estadios en el link del perfil: estadiosvirtuales.com

#RiverPlate #Maracana #Monumental #Flamengo #Fluminense #Estadios #FutbolSudamericano #EstadiosVirtuales`
    },
    'madrid-barca': {
        slug: 'MADRID-VS-BARCELONA',
        pais: 'España',
        tituloBadge: '🥊 Duelo de Capacidad · El Clásico',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'La mayor rivalidad del fútbol mundial',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Real_Madrid_vs_Barcelona.mp4',
        portadaFileName: 'Portada_Duelo_Real_Madrid_Barcelona.jpg',
        bannerDiferencia: '¡CAMP NOU POR CASI 15.000 LUGARES!',
        team1: {
            id: 'madrid',
            nombre: 'REAL MADRID',
            estadio: 'Santiago Bernabéu',
            apodo: 'El Bernabéu',
            capacidadNum: 84744,
            capacidadTexto: '84.744 esp.',
            escudoFile: 'Real.webp',
            borderColor: '#ffd700',
            videoPath: "E:\\Google earth studio\\España\\Bloque A\\bernabeu.mp4",
            esGanador: false
        },
        team2: {
            id: 'barca',
            nombre: 'FC BARCELONA',
            estadio: 'Spotify Camp Nou',
            apodo: 'El Camp Nou',
            capacidadNum: 99354,
            capacidadTexto: '99.354 esp.',
            escudoFile: 'Barca.webp',
            borderColor: '#a50044',
            videoPath: "E:\\Google earth studio\\España\\Spotify Camp Nou_ Barcelona.mp4",
            esGanador: true
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿SANTIAGO BERNABÉU O SPOTIFY CAMP NOU? 🏟️🔥
El nuevo Santiago Bernabéu vs el imponente Spotify Camp Nou. ¿Cuál de los dos colosos del fútbol español tiene mayor capacidad oficial de espectadores? 😱

👉 ¿Acertaste o pensabas que con las reformas era al revés? Dejá tu voto en los comentarios.
🎮 Desafiá tu conocimiento futbolero en: estadiosvirtuales.com

#RealMadrid #FCBarcelona #ElClasico #SantiagoBernabeu #CampNou #HalaMadrid #ViscaBarca #Estadios #EstadiosVirtuales`
    },
    'corinthians-palmeiras': {
        slug: 'CORINTHIANS-VS-PALMEIRAS',
        pais: 'Brasil',
        tituloBadge: '🥊 Duelo de Capacidad · O Derby Paulista',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'La máxima rivalidad del estado de São Paulo',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Corinthians_vs_Palmeiras.mp4',
        portadaFileName: 'Portada_Duelo_Corinthians_Palmeiras.jpg',
        bannerDiferencia: '¡CORINTHIANS POR +5.400 LUGARES!',
        team1: {
            id: 'corinthians',
            nombre: 'CORINTHIANS',
            estadio: 'Neo Química Arena',
            apodo: 'Arena Corinthians',
            capacidadNum: 49205,
            capacidadTexto: '49.205 esp.',
            escudoFile: 'Corinthians.webp',
            borderColor: '#ffffff',
            videoPath: "E:\\Google earth studio\\Brasil\\Neo Química Arena_ Corinthians.mp4",
            esGanador: true
        },
        team2: {
            id: 'palmeiras',
            nombre: 'PALMEIRAS',
            estadio: 'Allianz Parque',
            apodo: 'O Verdão',
            capacidadNum: 43713,
            capacidadTexto: '43.713 esp.',
            escudoFile: 'Palmeiras.webp',
            borderColor: '#006437',
            videoPath: "E:\\Google earth studio\\Brasil\\Allianz Parque_ Sociedade Esportiva Palmeiras.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿CORINTHIANS O PALMEIRAS? 🏟️🔥
La Neo Química Arena del Timão vs el Allianz Parque del Verdão. ¿Cuál de los dos templos del Derby Paulista tiene mayor capacidad oficial? 😱

👉 ¿Sabías la diferencia o te sorprendió el resultado? Comentá abajo 👇
🎮 Poné a prueba cuánto sabés de canchas en el link del perfil: estadiosvirtuales.com

#Corinthians #Palmeiras #DerbyPaulista #NeoQuimicaArena #AllianzParque #Timao #Verdao #Brasileirao #Estadios #EstadiosVirtuales`
    },
    'betis-sevilla': {
        slug: 'BETIS-VS-SEVILLA',
        pais: 'España',
        tituloBadge: '🥊 Duelo de Capacidad · El Gran Derbi',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'La pasión del fútbol de Sevilla',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Betis_vs_Sevilla.mp4',
        portadaFileName: 'Portada_Duelo_Betis_Sevilla.jpg',
        bannerDiferencia: '¡EL BETIS POR CASI 17.000 LUGARES!',
        team1: {
            id: 'betis',
            nombre: 'REAL BETIS',
            estadio: 'Benito Villamarín',
            apodo: 'El Villamarín',
            capacidadNum: 60721,
            capacidadTexto: '60.721 esp.',
            escudoFile: 'Betis.webp',
            borderColor: '#0bb364',
            videoPath: "E:\\Google earth studio\\España\\Bloque A\\Estadio Benito Villamarín_ Real Betis.mp4",
            esGanador: true
        },
        team2: {
            id: 'sevilla',
            nombre: 'SEVILLA FC',
            estadio: 'Ramón Sánchez-Pizjuán',
            apodo: 'El Sánchez-Pizjuán',
            capacidadNum: 43883,
            capacidadTexto: '43.883 esp.',
            escudoFile: 'Sevilla.webp',
            borderColor: '#d4001f',
            videoPath: "E:\\Google earth studio\\España\\Bloque A\\Estadio Ramón Sánchez-Pizjuán_ Sevilla FC.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿REAL BETIS O SEVILLA FC? 🏟️🔥
El Benito Villamarín vs el Ramón Sánchez-Pizjuán. ¿Cuál de las dos canchas del Gran Derbi de Sevilla tiene mayor capacidad de hinchas? 😱

👉 ¿Sabías la tremenda diferencia o pensabas que era al revés? Dejanos tu voto en los comentarios.
🎮 Jugá la trivia de estadios gratis en: estadiosvirtuales.com

#RealBetis #SevillaFC #ElGranDerbi #BenitoVillamarin #SanchezPizjuan #LaLiga #FutbolEspañol #Estadios #EstadiosVirtuales`
    },
    'madrid-atleti': {
        slug: 'MADRID-VS-ATLETICO',
        pais: 'España',
        tituloBadge: '🥊 Duelo de Capacidad · Derbi Madrileño',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El derbi de la capital española',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Real_Madrid_vs_Atletico.mp4',
        portadaFileName: 'Portada_Duelo_Real_Madrid_Atletico.jpg',
        bannerDiferencia: '¡EL BERNABÉU POR +14.000 LUGARES!',
        team1: {
            id: 'madrid',
            nombre: 'REAL MADRID',
            estadio: 'Santiago Bernabéu',
            apodo: 'El Bernabéu',
            capacidadNum: 84744,
            capacidadTexto: '84.744 esp.',
            escudoFile: 'Real.webp',
            borderColor: '#ffd700',
            videoPath: "E:\\Google earth studio\\España\\Bloque A\\bernabeu.mp4",
            esGanador: true
        },
        team2: {
            id: 'atleti',
            nombre: 'ATLÉTICO DE MADRID',
            estadio: 'Cívitas Metropolitano',
            apodo: 'El Metropolitano',
            capacidadNum: 70460,
            capacidadTexto: '70.460 esp.',
            escudoFile: 'AMadrid.webp',
            borderColor: '#cb3524',
            videoPath: "E:\\Google earth studio\\España\\Riyadh Air Metropolitano Club Atlético de Madrid.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿REAL MADRID O ATLÉTICO DE MADRID? 🏟️🔥
El nuevo Santiago Bernabéu vs el imponente Cívitas Metropolitano. ¿Cuál de los dos gigantes de la capital española tiene mayor aforo oficial? 😱

👉 ¿Acertaste o pensabas que estaban más parejos? Dejá tu voto en los comentarios.
🎮 Desafiá tu conocimiento futbolero en: estadiosvirtuales.com

#RealMadrid #Atleti #AtleticoDeMadrid #DerbiMadrileño #SantiagoBernabeu #CivitasMetropolitano #LaLiga #EstadiosVirtuales`
    },
    'man-united-man-city': {
        slug: 'MANCHESTER-UNITED-VS-MANCHESTER-CITY',
        pais: 'Inglaterra',
        tituloBadge: '🥊 Duelo de Capacidad · Derbi de Manchester',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'La gran batalla de Manchester',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Man_United_vs_Man_City.mp4',
        portadaFileName: 'Portada_Duelo_Man_United_Man_City.jpg',
        bannerDiferencia: '¡EL UNITED POR CASI 21.000 LUGARES!',
        team1: {
            id: 'man_united',
            nombre: 'MANCHESTER UNITED',
            estadio: 'Old Trafford',
            apodo: 'Teatro de los Sueños',
            capacidadNum: 74310,
            capacidadTexto: '74.310 esp.',
            escudoFile: 'manchesterunited.webp',
            borderColor: '#da291c',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Bloque A\\Old Trafford_ Manchester United.mp4",
            esGanador: true
        },
        team2: {
            id: 'man_city',
            nombre: 'MANCHESTER CITY',
            estadio: 'Etihad Stadium',
            apodo: 'Etihad Stadium',
            capacidadNum: 53400,
            capacidadTexto: '53.400 esp.',
            escudoFile: 'manchestercity.webp',
            borderColor: '#6cabdd',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Bloque A\\Etihad Stadium_ Manchester City.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿MANCHESTER UNITED O MANCHESTER CITY? 🏟️🔥
Old Trafford vs el Etihad Stadium. ¿Cuál de los dos colosos del Derbi de Manchester tiene mayor capacidad oficial de espectadores? 😱

👉 ¿Acertaste o pensabas que la diferencia era menor? Dejanos tu voto en los comentarios.
🎮 Poné a prueba cuánto sabés de canchas en el link del perfil: estadiosvirtuales.com

#ManchesterUnited #ManchesterCity #ManchesterDerby #OldTrafford #EtihadStadium #PremierLeague #FutbolIngles #EstadiosVirtuales`
    },
    'tottenham-arsenal': {
        slug: 'TOTTENHAM-VS-ARSENAL',
        pais: 'Inglaterra',
        tituloBadge: '🥊 Duelo de Capacidad · Norte de Londres',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El Derbi del Norte de Londres',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Tottenham_vs_Arsenal.mp4',
        portadaFileName: 'Portada_Duelo_Tottenham_Arsenal.jpg',
        bannerDiferencia: '¡TOTTENHAM POR APENAS 2.146 LUGARES!',
        team1: {
            id: 'tottenham',
            nombre: 'TOTTENHAM',
            estadio: 'Tottenham Hotspur Stadium',
            apodo: 'Spurs Stadium',
            capacidadNum: 62850,
            capacidadTexto: '62.850 esp.',
            escudoFile: 'tottenham.webp',
            borderColor: '#132257',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Tottenham Hotspur Stadium.mp4",
            esGanador: true
        },
        team2: {
            id: 'arsenal',
            nombre: 'ARSENAL',
            estadio: 'Emirates Stadium',
            apodo: 'Emirates',
            capacidadNum: 60704,
            capacidadTexto: '60.704 esp.',
            escudoFile: 'arsenal.webp',
            borderColor: '#ef0107',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Bloque A\\Emirates Stadium_ Arsenal.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿TOTTENHAM O ARSENAL? 🏟️🔥
El ultramoderno Tottenham Hotspur Stadium vs el Emirates Stadium de los Gunners. ¿Cuál de los dos templos del Norte de Londres tiene más aforo? 😱

👉 ¡Duelo súper ajustado! ¿Acertaste o pensabas que ganaba Arsenal? Comentá abajo 👇
🎮 Jugá la trivia de estadios gratis en: estadiosvirtuales.com

#Tottenham #Arsenal #NorthLondonDerby #Spurs #Gunners #EmiratesStadium #PremierLeague #EstadiosVirtuales`
    },
    'man-united-liverpool': {
        slug: 'MANCHESTER-UNITED-VS-LIVERPOOL',
        pais: 'Inglaterra',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico de Inglaterra',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'La rivalidad más histórica del fútbol inglés',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Man_United_vs_Liverpool.mp4',
        portadaFileName: 'Portada_Duelo_Man_United_Liverpool.jpg',
        bannerDiferencia: '¡OLD TRAFFORD POR +13.000 LUGARES!',
        team1: {
            id: 'man_united',
            nombre: 'MANCHESTER UNITED',
            estadio: 'Old Trafford',
            apodo: 'Teatro de los Sueños',
            capacidadNum: 74310,
            capacidadTexto: '74.310 esp.',
            escudoFile: 'manchesterunited.webp',
            borderColor: '#da291c',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Bloque A\\Old Trafford_ Manchester United.mp4",
            esGanador: true
        },
        team2: {
            id: 'liverpool',
            nombre: 'LIVERPOOL FC',
            estadio: 'Anfield',
            apodo: 'Anfield Road',
            capacidadNum: 61276,
            capacidadTexto: '61.276 esp.',
            escudoFile: 'liverpool.webp',
            borderColor: '#c8102e',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Bloque A\\Anfield_ Liverpool FC.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿MANCHESTER UNITED O LIVERPOOL? 🏟️🔥
Old Trafford vs Anfield. Los dos gigantes del fútbol inglés cara a cara en un duelo de capacidad tremendo. 😱

👉 ¿Sabías la diferencia o creías que con la ampliación de Anfield estaban más cerca? Dejá tu voto 👇
🎮 Desafiá cuánto sabés de estadios en el link del perfil: estadiosvirtuales.com

#ManchesterUnited #Liverpool #NorthWestDerby #OldTrafford #Anfield #PremierLeague #YNWA #EstadiosVirtuales`
    },
    'sanmartin-atletico-tucuman': {
        slug: 'SAN-MARTIN-VS-ATLETICO-TUCUMAN',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico Tucumano',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'La máxima pasión del Norte Argentino',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_San_Martin_vs_Atletico_Tucuman.mp4',
        portadaFileName: 'Portada_Duelo_San_Martin_Atletico_Tucuman.jpg',
        bannerDiferencia: '¡ATLÉTICO TUCUMÁN POR 4.700 LUGARES!',
        team1: {
            id: 'san_martin_tuc',
            nombre: 'SAN MARTÍN (T)',
            estadio: 'La Ciudadela',
            apodo: 'La Ciudadela',
            capacidadNum: 30500,
            capacidadTexto: '30.500 esp.',
            escudoFile: 'SMTucuman.webp',
            borderColor: '#e20613',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\B\\San Martin de tucuman(listo)x2\\San Martin de Tucuman 25.mp4",
            esGanador: false
        },
        team2: {
            id: 'atletico_tucuman',
            nombre: 'ATLÉTICO TUCUMÁN',
            estadio: 'Monumental José Fierro',
            apodo: 'José Fierro',
            capacidadNum: 35200,
            capacidadTexto: '35.200 esp.',
            escudoFile: 'atucuman.webp',
            borderColor: '#0099cc',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\atl tucuman(listo)\\Atl Tucumán 2.mp4",
            esGanador: true
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿SAN MARTÍN O ATLÉTICO TUCUMÁN? 🏟️🔥
La Ciudadela vs el Monumental José Fierro. ¿Cuál de los dos colosos del Clásico Tucumano tiene mayor capacidad oficial de público? 😱

👉 ¿Acertaste o pensabas que era al revés? Dejanos tu voto en los comentarios.
🎮 Poné a prueba cuánto sabés de canchas en el link del perfil: estadiosvirtuales.com

#SanMartinTucuman #AtleticoTucuman #ClasicoTucumano #LaCiudadela #JoseFierro #Tucuman #Estadios #FutbolArgentino #EstadiosVirtuales`
    },
    'colon-union': {
        slug: 'COLON-VS-UNION',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico Santafesino',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'La fiesta del fútbol de Santa Fe',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Colon_vs_Union.mp4',
        portadaFileName: 'Portada_Duelo_Colon_Union.jpg',
        bannerDiferencia: '¡COLÓN POR 13.000 LUGARES!',
        team1: {
            id: 'colon',
            nombre: 'COLÓN DE SANTA FE',
            estadio: 'Brigadier Estanislao López',
            apodo: 'Cementerio de Elefantes',
            capacidadNum: 40000,
            capacidadTexto: '40.000 esp.',
            escudoFile: 'Colon.webp',
            borderColor: '#e30613',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\B\\Bloque A\\Colon 3.0.mp4",
            esGanador: true
        },
        team2: {
            id: 'union',
            nombre: 'UNIÓN DE SANTA FE',
            estadio: '15 de Abril',
            apodo: 'El 15 de Abril',
            capacidadNum: 27000,
            capacidadTexto: '27.000 esp.',
            escudoFile: 'Union.webp',
            borderColor: '#ffffff',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\Videos\\Subidos\\union.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿COLÓN O UNIÓN? 🏟️🔥
El Cementerio de los Elefantes vs el 15 de Abril. ¿Cuál de los dos templos del Clásico Santafesino tiene mayor capacidad oficial de espectadores? 😱

👉 ¿Sabías la tremenda diferencia o pensabas que estaban más parejos? Dejá tu voto 👇
🎮 Jugá la trivia de estadios gratis en: estadiosvirtuales.com

#Colon #Union #ClasicoSantafesino #CementerioDeLosElefantes #15DeAbril #SantaFe #FutbolArgentino #EstadiosVirtuales`
    },
    'allboys-atlanta': {
        slug: 'ALL-BOYS-VS-ATLANTA',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Floresta vs Villa Crespo',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Histórico clásico del ascenso porteño',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_All_Boys_vs_Atlanta.mp4',
        portadaFileName: 'Portada_Duelo_All_Boys_Atlanta.jpg',
        bannerDiferencia: '¡ALL BOYS POR +7.500 LUGARES!',
        team1: {
            id: 'all_boys',
            nombre: 'ALL BOYS',
            estadio: 'Islas Malvinas',
            apodo: 'Floresta',
            capacidadNum: 21500,
            capacidadTexto: '21.500 esp.',
            escudoFile: 'Allboys.webp',
            borderColor: '#ffffff',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\B\\All Boys(listo)x2\\All Boys.mp4",
            esGanador: true
        },
        team2: {
            id: 'atlanta',
            nombre: 'ATLANTA',
            estadio: 'Don León Kolbowski',
            apodo: 'Villa Crespo',
            capacidadNum: 14000,
            capacidadTexto: '14.000 esp.',
            escudoFile: 'Atlanta.webp',
            borderColor: '#ffd700',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\B\\Bloque A\\Atlanta.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿ALL BOYS O ATLANTA? 🏟️🔥
El Islas Malvinas de Floresta vs el Don León Kolbowski de Villa Crespo. ¿Cuál de estos dos estadios tradicionales del ascenso tiene mayor capacidad de público? 😱

👉 ¿Acertaste o pensabas que ganaba el Bohemio? Comentá abajo 👇
🎮 Poné a prueba cuánto sabés de canchas en el link del perfil: estadiosvirtuales.com

#AllBoys #Atlanta #Floresta #VillaCrespo #Albo #Bohemio #AscensoArgentino #EstadiosVirtuales`
    },
    'dortmund-bayern': {
        slug: 'DORTMUND-VS-BAYERN',
        pais: 'Alemania',
        tituloBadge: '🥊 Duelo de Capacidad · Der Klassiker',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El clásico más grande de Alemania',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Dortmund_vs_Bayern.mp4',
        portadaFileName: 'Portada_Duelo_Dortmund_Bayern.jpg',
        bannerDiferencia: '¡EL DORTMUND POR +6.300 LUGARES!',
        team1: {
            id: 'dortmund',
            nombre: 'BORUSSIA DORTMUND',
            estadio: 'Signal Iduna Park',
            apodo: 'El Muro Amarillo',
            capacidadNum: 81365,
            capacidadTexto: '81.365 esp.',
            escudoFile: 'borussiadortmund.webp',
            borderColor: '#ffd700',
            videoPath: "E:\\Google earth studio\\Bundesliga\\Subidos\\Borussia.mp4",
            esGanador: true
        },
        team2: {
            id: 'bayern',
            nombre: 'BAYERN MÚNICH',
            estadio: 'Allianz Arena',
            apodo: 'La Fortaleza Bávara',
            capacidadNum: 75024,
            capacidadTexto: '75.024 esp.',
            escudoFile: 'bayernmunchen.webp',
            borderColor: '#dc052d',
            videoPath: "E:\\Google earth studio\\Bundesliga\\Subidos\\Allianz Arena.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿DORTMUND O BAYERN MÚNICH? 🏟️🔥
Der Klassiker del fútbol alemán: Signal Iduna Park vs Allianz Arena. ¿Cuál de los dos colosos bávaros y del Ruhr tiene más capacidad oficial de hinchas? 😱

👉 ¿Acertaste o pensabas que ganaba el Bayern? Dejá tu voto en los comentarios.
🎮 Desafiá tu conocimiento futbolero en: estadiosvirtuales.com

#Dortmund #BayernMunich #DerKlassiker #Bundesliga #SignalIdunaPark #AllianzArena #Estadios #EstadiosVirtuales`
    },
    'inter-juve': {
        slug: 'INTER-VS-JUVENTUS',
        pais: 'Italia',
        tituloBadge: '🥊 Duelo de Capacidad · Derby d\'Italia',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El clásico más caliente de Italia',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Inter_vs_Juventus.mp4',
        portadaFileName: 'Portada_Duelo_Inter_Juventus.jpg',
        bannerDiferencia: '¡SAN SIRO POR +34.000 LUGARES!',
        team1: {
            id: 'inter',
            nombre: 'INTER DE MILÁN',
            estadio: 'San Siro (Giuseppe Meazza)',
            apodo: 'La Scala del Calcio',
            capacidadNum: 75923,
            capacidadTexto: '75.923 esp.',
            escudoFile: 'inter.webp',
            borderColor: '#001ea0',
            videoPath: "E:\\Google earth studio\\Italia\\Subidos\\San Siro 2.mp4",
            esGanador: true
        },
        team2: {
            id: 'juventus',
            nombre: 'JUVENTUS FC',
            estadio: 'Allianz Stadium',
            apodo: 'Juventus Stadium',
            capacidadNum: 41507,
            capacidadTexto: '41.507 esp.',
            escudoFile: 'juventus.webp',
            borderColor: '#ffffff',
            videoPath: "E:\\Google earth studio\\Italia\\Subidos\\Juventus.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿INTER DE MILÁN O JUVENTUS? 🏟️🔥
El Derby d'Italia frente a frente: San Siro vs Allianz Stadium de Turín. ¿Cuál de las dos canchas tiene mayor capacidad oficial? ¡La diferencia es tremenda! 😱

👉 Dejanos tu voto y comentá si sabías este dato.
🎮 Jugá gratis y adiviná estadios en el link del perfil: estadiosvirtuales.com

#Inter #Juventus #SerieA #SanSiro #AllianzStadium #DerbyDItalia #Calcio #EstadiosVirtuales`
    },
    'marsella-psg': {
        slug: 'MARSELLA-VS-PSG',
        pais: 'Francia',
        tituloBadge: '🥊 Duelo de Capacidad · Le Classique',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El clásico más apasionante de Francia',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Marsella_vs_PSG.mp4',
        portadaFileName: 'Portada_Duelo_Marsella_PSG.jpg',
        bannerDiferencia: '¡EL VÉLODROME POR +19.400 LUGARES!',
        team1: {
            id: 'marsella',
            nombre: 'OLYMPIQUE DE MARSELLA',
            estadio: 'Orange Vélodrome',
            apodo: 'El Vélodrome',
            capacidadNum: 67394,
            capacidadTexto: '67.394 esp.',
            escudoFile: 'olimpiquemarsella.webp',
            borderColor: '#2faee0',
            videoPath: "E:\\Google earth studio\\Francia\\Subidos\\Marsella Rulli.mp4",
            esGanador: true
        },
        team2: {
            id: 'psg',
            nombre: 'PARIS SAINT-GERMAIN',
            estadio: 'Parc des Princes',
            apodo: 'Parque de los Príncipes',
            capacidadNum: 47929,
            capacidadTexto: '47.929 esp.',
            escudoFile: 'psg.webp',
            borderColor: '#004170',
            videoPath: "E:\\Google earth studio\\Francia\\Subidos\\PSG.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿MARSELLA O PSG? 🏟️🔥
Le Classique de la Ligue 1: Orange Vélodrome en la Costa Azul vs Parc des Princes en París. ¿Cuál tiene más capacidad oficial de hinchas? 😱

👉 ¿Acertaste o pensabas que ganaba París? Dejá tu comentario abajo 👇
🎮 Desafiá tu conocimiento futbolero en: estadiosvirtuales.com

#Marseille #PSG #LeClassique #Ligue1 #OrangeVelodrome #ParcDesPrinces #Estadios #EstadiosVirtuales`
    },
    'america-chivas': {
        slug: 'AMERICA-VS-CHIVAS',
        pais: 'México',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico Nacional',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El clásico más grande de México',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_America_vs_Chivas.mp4',
        portadaFileName: 'Portada_Duelo_America_Chivas.jpg',
        bannerDiferencia: '¡EL AZTECA POR +37.000 LUGARES!',
        team1: {
            id: 'america',
            nombre: 'CLUB AMÉRICA',
            estadio: 'Estadio Azteca',
            apodo: 'El Coloso de Santa Úrsula',
            capacidadNum: 83264,
            capacidadTexto: '83.264 esp.',
            escudoFile: 'america1.webp',
            borderColor: '#f9d835',
            videoPath: "E:\\Google earth studio\\Videos Sitio\\México\\Estadio Azteca.mp4",
            esGanador: true
        },
        team2: {
            id: 'chivas',
            nombre: 'CHIVAS DE GUADALAJARA',
            estadio: 'Estadio Akron',
            apodo: 'La Fortaleza Rojiblanca',
            capacidadNum: 46232,
            capacidadTexto: '46.232 esp.',
            escudoFile: 'guadalajara.webp',
            borderColor: '#c8102e',
            videoPath: "E:\\Google earth studio\\Videos Sitio\\México\\Estadio Guadalajara Ubicación Zapopan, Jalisco, México.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿AMÉRICA O CHIVAS? 🏟️🔥
El Clásico Nacional del fútbol mexicano: El mítico Estadio Azteca vs el moderno Estadio Akron de Zapopan. ¿Cuál tiene mayor aforo oficial? 😱

👉 Votá en los comentarios cuál cancha te gusta más.
🎮 Demostrá cuánto sabés de estadios en el link del perfil: estadiosvirtuales.com

#ClubAmerica #Chivas #ClasicoNacional #LigaMX #EstadioAzteca #EstadioAkron #FutbolMexicano #EstadiosVirtuales`
    },
    'nacional-colocolo': {
        slug: 'UDECHILE-VS-COLOCOLO',
        pais: 'Chile',
        tituloBadge: '🥊 Duelo de Capacidad · Superclásico Chileno',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El Superclásico del Fútbol Chileno',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_UdeChile_vs_ColoColo.mp4',
        portadaFileName: 'Portada_Duelo_UdeChile_ColoColo.jpg',
        bannerDiferencia: '¡EL NACIONAL POR SOLO 1.300 LUGARES!',
        team1: {
            id: 'udechile',
            nombre: 'UNIVERSIDAD DE CHILE',
            estadio: 'Nacional Julio Martínez',
            apodo: 'El Coloso de Ñuñoa',
            capacidadNum: 48665,
            capacidadTexto: '48.665 esp.',
            escudoFile: 'udechile.webp',
            borderColor: '#003399',
            videoPath: "E:\\Google earth studio\\Videos Sitio\\Chile1\\Subidos\\Estadio Nacional Julio Martínez Prádanos.mp4",
            esGanador: true
        },
        team2: {
            id: 'colocolo',
            nombre: 'COLO-COLO',
            estadio: 'Monumental David Arellano',
            apodo: 'La Ruca de Macul',
            capacidadNum: 47347,
            capacidadTexto: '47.347 esp.',
            escudoFile: 'ColoColo.webp',
            borderColor: '#ffffff',
            videoPath: "E:\\Google earth studio\\Videos Sitio\\Chile1\\Subidos\\Estadio Monumental_ Club Social y Deportivo Colo-Colo.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿U. DE CHILE O COLO-COLO? 🏟️🔥
El Superclásico del fútbol chileno: Estadio Nacional de Ñuñoa vs Estadio Monumental David Arellano de Macul. ¡La definición es milimétrica! 😱

👉 ¿Acertaste o pensabas que ganaba el Cacique? Comentá abajo 👇
🎮 Poné a prueba tus conocimientos en: estadiosvirtuales.com

#UdeChile #ColoColo #Superclasico #Chile #EstadioNacional #EstadioMonumental #FutbolChileno #EstadiosVirtuales`
    },
    'atlanta-chacarita': {
        slug: 'ATLANTA-VS-CHACARITA',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico de Villa Crespo',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El gran clásico de la Primera Nacional',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Atlanta_vs_Chacarita.mp4',
        portadaFileName: 'Portada_Duelo_Atlanta_Chacarita.jpg',
        bannerDiferencia: '¡CHACARITA POR +6.800 LUGARES!',
        team1: {
            id: 'atlanta',
            nombre: 'ATLANTA',
            estadio: 'Don León Kolbowski',
            apodo: 'Villa Crespo',
            capacidadNum: 14000,
            capacidadTexto: '14.000 esp.',
            escudoFile: 'Atlanta.webp',
            borderColor: '#ffd700',
            videoPath: "E:\\Google earth studio\\Videos Sitio\\Argentina\\Subidos\\B\\Bloque A\\Atlanta.mp4",
            esGanador: false
        },
        team2: {
            id: 'chacarita',
            nombre: 'CHACARITA JUNIORS',
            estadio: 'Estadio de Chacarita Juniors',
            apodo: 'Villa Maipú · San Martín',
            capacidadNum: 20844,
            capacidadTexto: '20.844 esp.',
            escudoFile: 'Chacarita.webp',
            borderColor: '#dc2626',
            videoPath: "E:\\Google earth studio\\Videos Sitio\\Argentina\\Subidos\\B\\Bloque A\\chaca.mp4",
            esGanador: true
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿ATLANTA O CHACARITA? 🏟️🔥
El clásico más picante de la Primera Nacional: el Don León Kolbowski de Villa Crespo vs el estadio del Funebrero en San Martín. ¿Cuál tiene mayor capacidad oficial? 😱

👉 ¿Acertaste o pensabas que ganaba el Bohemio? Comentá abajo 👇
🎮 Desafiá cuánto sabés de canchas argentinas en: estadiosvirtuales.com

#Atlanta #Chacarita #ChacaritaJuniors #PrimeraNacional #AscensoArgentino #VillaCrespo #SanMartin #EstadiosVirtuales`
    },
    'belgrano-talleres': {
        slug: 'BELGRANO-VS-TALLERES',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico Cordobés',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Gigante de Alberdi vs La Boutique',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Belgrano_vs_Talleres.mp4',
        portadaFileName: 'Portada_Duelo_Belgrano_Talleres.jpg',
        bannerDiferencia: '¡BELGRANO POR 16.000 LUGARES!',
        team1: {
            id: 'belgrano',
            nombre: 'BELGRANO',
            estadio: 'Julio César Villagra',
            apodo: 'Gigante de Alberdi',
            capacidadNum: 34000,
            capacidadTexto: '34.000 esp.',
            escudoFile: 'Belgrano.webp',
            borderColor: '#38bdf8',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\Videos\\Subidos\\belgrano.mp4",
            esGanador: true
        },
        team2: {
            id: 'talleres',
            nombre: 'TALLERES',
            estadio: 'Francisco Cabasés',
            apodo: 'La Boutique',
            capacidadNum: 18000,
            capacidadTexto: '18.000 esp.',
            escudoFile: 'Talleres.webp',
            borderColor: '#002244',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\talleres\\talleres.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿BELGRANO O TALLERES? 🏟️🔥
El histórico Clásico Cordobés: el Gigante de Alberdi vs La Boutique de Barrio Jardín (estadio propio de Talleres). ¿Cuál de los dos estadios tiene mayor capacidad oficial? ¡El resultado te va a sorprender! 😱

👉 ¿Acertaste o pensabas que era al revés? Dejanos tu voto en los comentarios.
🎮 Poné a prueba cuánto sabés de estadios en el link del perfil: estadiosvirtuales.com

#Belgrano #Talleres #ClasicoCordobes #GiganteDeAlberdi #LaBoutique #FranciscoCabases #BarrioJardin #Alberdi #Estadios #FutbolArgentino #EstadiosVirtuales`
    },
    'platense-tigre': {
        slug: 'PLATENSE-VS-TIGRE',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico de la Zona Norte',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Vicente López vs Coliseo de Victoria',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Platense_vs_Tigre.mp4',
        portadaFileName: 'Portada_Duelo_Platense_Tigre.jpg',
        bannerDiferencia: '¡PLATENSE POR +3.700 LUGARES!',
        team1: {
            id: 'platense',
            nombre: 'PLATENSE',
            estadio: 'Ciudad de Vicente López',
            apodo: 'El Templo Calamar',
            capacidadNum: 30000,
            capacidadTexto: '30.000 esp.',
            escudoFile: 'Platense.webp',
            borderColor: '#8b4513',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\Videos\\Subidos\\platense.mp4",
            esGanador: true
        },
        team2: {
            id: 'tigre',
            nombre: 'TIGRE',
            estadio: 'José Dellagiovanna',
            apodo: 'El Coliseo de Victoria',
            capacidadNum: 26282,
            capacidadTexto: '26.282 esp.',
            escudoFile: 'Tigre.webp',
            borderColor: '#003399',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\Videos\\Subidos\\tigre.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿PLATENSE O TIGRE? 🏟️🔥
El clásico de la Zona Norte: Vicente López vs Victoria. ¿Cuál de los dos estadios tiene mayor capacidad oficial?

👉 Dejá tu respuesta en los comentarios.
🎮 Jugá gratis en: estadiosvirtuales.com

#Platense #Tigre #ClasicoDeLaZonaNorte #VicenteLopez #Victoria #Estadios #FutbolArgentino #EstadiosVirtuales`
    },
    'velez-ferro': {
        slug: 'VELEZ-VS-FERRO',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico del Oeste',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'José Amalfitani vs Ricardo Etcheverri',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Velez_vs_Ferro.mp4',
        portadaFileName: 'Portada_Duelo_Velez_Ferro.jpg',
        bannerDiferencia: '¡VÉLEZ POR +25.000 LUGARES!',
        team1: {
            id: 'velez',
            nombre: 'VÉLEZ SARSFIELD',
            estadio: 'José Amalfitani',
            apodo: 'El Fortín de Liniers',
            capacidadNum: 49540,
            capacidadTexto: '49.540 esp.',
            escudoFile: 'Velez.webp',
            borderColor: '#0055a5',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\Videos\\velez.mp4",
            esGanador: true
        },
        team2: {
            id: 'ferro',
            nombre: 'FERRO CARRIL OESTE',
            estadio: 'Ricardo Etcheverri',
            apodo: 'El Templo de Caballito',
            capacidadNum: 24442,
            capacidadTexto: '24.442 esp.',
            escudoFile: 'Ferro.webp',
            borderColor: '#008000',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\B\\Bloque A\\Ferro.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿VÉLEZ O FERRO? 🏟️🔥
El histórico Clásico del Oeste: El Fortín de Liniers vs El templo verde de Caballito.

👉 ¿Sabías cuál era más grande? Votá en los comentarios.
🎮 Desafiá tu conocimiento futbolero en: estadiosvirtuales.com

#VelezSarsfield #Ferro #ClasicoDelOeste #Amalfitani #Caballito #Estadios #FutbolArgentino #EstadiosVirtuales`
    },
    'velez-sanlorenzo': {
        slug: 'VELEZ-VS-SAN-LORENZO',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico Porteño',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'José Amalfitani vs Pedro Bidegain',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Velez_vs_San_Lorenzo.mp4',
        portadaFileName: 'Portada_Duelo_Velez_San_Lorenzo.jpg',
        bannerDiferencia: '¡VÉLEZ POR 1.576 LUGARES!',
        team1: {
            id: 'velez',
            nombre: 'VÉLEZ SARSFIELD',
            estadio: 'José Amalfitani',
            apodo: 'El Fortín de Liniers',
            capacidadNum: 49540,
            capacidadTexto: '49.540 esp.',
            escudoFile: 'Velez.webp',
            borderColor: '#0055a5',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\Videos\\velez.mp4",
            esGanador: true
        },
        team2: {
            id: 'casla',
            nombre: 'SAN LORENZO',
            estadio: 'Pedro Bidegain',
            apodo: 'Nuevo Gasómetro',
            capacidadNum: 47964,
            capacidadTexto: '47.964 esp.',
            escudoFile: 'San Lorenzo.webp',
            borderColor: '#004080',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\casla(listo)x2\\casla.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿VÉLEZ O SAN LORENZO? 🏟️🔥
El Fortín de Liniers vs El Nuevo Gasómetro del Bajo Flores. ¿Cuál de los dos gigantes de la Ciudad de Buenos Aires tiene mayor capacidad oficial? ¡El desenlace te va a sorprender! 😱

👉 ¿Acertaste o pensabas que era al revés? Dejanos tu voto en los comentarios.
🎮 Poné a prueba cuánto sabés de estadios en el link del perfil: estadiosvirtuales.com

#Velez #SanLorenzo #VelezSarsfield #CASLA #Amalfitani #NuevoGasometro #ClasicoPorteño #Estadios #FutbolArgentino #EstadiosVirtuales`
    },
    'argentinos-platense': {
        slug: 'ARGENTINOS-VS-PLATENSE',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Fútbol Argentino',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Diego Armando Maradona vs Vicente López',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Argentinos_vs_Platense.mp4',
        portadaFileName: 'Portada_Duelo_Argentinos_Platense.jpg',
        bannerDiferencia: '¡PLATENSE POR 4.000 LUGARES!',
        team1: {
            id: 'argentinos',
            nombre: 'ARGENTINOS JUNIORS',
            estadio: 'Diego Armando Maradona',
            apodo: 'El Templo del Fútbol',
            capacidadNum: 26000,
            capacidadTexto: '26.000 esp.',
            escudoFile: 'argentinos.svg.webp',
            borderColor: '#d60000',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\Videos\\Subidos\\argentinos.mp4",
            esGanador: false
        },
        team2: {
            id: 'platense',
            nombre: 'PLATENSE',
            estadio: 'Ciudad de Vicente López',
            apodo: 'El Templo Calamar',
            capacidadNum: 30000,
            capacidadTexto: '30.000 esp.',
            escudoFile: 'Platense.webp',
            borderColor: '#8b4513',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\Videos\\Subidos\\platense.mp4",
            esGanador: true
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿ARGENTINOS O PLATENSE? 🏟️🔥
El mítico Diego Armando Maradona en La Paternal vs el Ciudad de Vicente López pegado a General Paz. ¿Cuál de los dos estadios tiene mayor capacidad oficial de público? 😱

👉 ¿Acertaste o pensabas que era al revés? Dejanos tu voto en los comentarios.
🎮 Poné a prueba cuánto sabés de estadios en el link del perfil: estadiosvirtuales.com

#ArgentinosJuniors #Platense #DiegoArmandoMaradona #LaPaternal #VicenteLopez #Calamar #Bicho #Estadios #FutbolArgentino #EstadiosVirtuales`
    },
    'temperley-losandes': {
        slug: 'TEMPERLEY-VS-LOS-ANDES',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico de Lomas',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Alfredo Beranger vs Eduardo Gallardón',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Temperley_vs_Los_Andes.mp4',
        portadaFileName: 'Portada_Duelo_Temperley_Los_Andes.jpg',
        bannerDiferencia: '¡LOS ANDES POR CASI 11.000 LUGARES!',
        team1: {
            id: 'temperley',
            nombre: 'TEMPERLEY',
            estadio: 'Alfredo Beranger',
            apodo: 'Teatro de Turdera',
            capacidadNum: 26000,
            capacidadTexto: '26.000 esp.',
            escudoFile: 'Temperley.webp',
            borderColor: '#00aae4',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\B\\Bloque B\\Temperley3.mp4",
            esGanador: false
        },
        team2: {
            id: 'losandes',
            nombre: 'LOS ANDES',
            estadio: 'Eduardo Gallardón',
            apodo: 'El Gallardón',
            capacidadNum: 36900,
            capacidadTexto: '36.900 esp.',
            escudoFile: 'Losandes.webp',
            borderColor: '#e60000',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\B\\Bloque B\\Los andes.mp4",
            esGanador: true
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿TEMPERLEY O LOS ANDES? 🏟️🔥
El clásico de Lomas de Zamora: Alfredo Beranger vs Eduardo Gallardón. ¿Cuál de los dos estadios del Sur tiene mayor capacidad oficial? ¡El resultado te va a sorprender! 😱

👉 ¿Acertaste o pensabas que era al revés? Dejanos tu voto en los comentarios.
🎮 Poné a prueba cuánto sabés de estadios en el link del perfil: estadiosvirtuales.com

#Temperley #LosAndes #ClasicoDeLomas #AlfredoBeranger #EduardoGallardon #Gasolero #Milrayitas #Estadios #FutbolArgentino #EstadiosVirtuales`
    },
    'defensa-quilmes': {
        slug: 'DEFENSA-VS-QUILMES',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico del Sur',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Norberto Tomaghello vs Estadio Centenario',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Defensa_vs_Quilmes.mp4',
        portadaFileName: 'Portada_Duelo_Defensa_Quilmes.jpg',
        bannerDiferencia: '¡QUILMES POR +12.200 LUGARES!',
        team1: {
            id: 'defensa',
            nombre: 'DEFENSA Y JUSTICIA',
            estadio: 'Norberto Tomaghello',
            apodo: 'El Halcón de Varela',
            capacidadNum: 20000,
            capacidadTexto: '20.000 esp.',
            escudoFile: 'defensa.webp',
            borderColor: '#008000',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\A\\Videos\\Subidos\\defensa.mp4",
            esGanador: false
        },
        team2: {
            id: 'quilmes',
            nombre: 'QUILMES AC',
            estadio: 'Estadio Centenario',
            apodo: 'El Templo Cervecero',
            capacidadNum: 32200,
            capacidadTexto: '32.200 esp.',
            escudoFile: 'Quilmes.webp',
            borderColor: '#002244',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\B\\Bloque B\\Quilmes 2.0.mp4",
            esGanador: true
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿DEFENSA Y JUSTICIA O QUILMES? 🏟️🔥
El choque del conurbano sur: Florencio Varela vs Quilmes.

👉 Dejá tu respuesta en los comentarios.
🎮 Desafiá tus conocimientos en: estadiosvirtuales.com

#DefensaYJusticia #Quilmes #Estadios #FutbolArgentino #EstadiosVirtuales`
    },
    'moron-almirante': {
        slug: 'MORON-VS-ALMIRANTE-BROWN',
        pais: 'Argentina',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico del Oeste',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Nuevo Francisco Urbano vs Fragata Sarmiento',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Moron_vs_Almirante.mp4',
        portadaFileName: 'Portada_Duelo_Moron_Almirante.jpg',
        bannerDiferencia: '¡MORÓN POR +7.000 LUGARES!',
        team1: {
            id: 'moron',
            nombre: 'DEPORTIVO MORÓN',
            estadio: 'Nuevo Francisco Urbano',
            apodo: 'El Gallinero del Oeste',
            capacidadNum: 32000,
            capacidadTexto: '32.000 esp.',
            escudoFile: 'Moron.webp',
            borderColor: '#cc0000',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\B\\Bloque B\\Dep Moron 2.0.mp4",
            esGanador: true
        },
        team2: {
            id: 'almirante',
            nombre: 'ALMIRANTE BROWN',
            estadio: 'Fragata Presidente Sarmiento',
            apodo: 'La Fragata de Casanova',
            capacidadNum: 25000,
            capacidadTexto: '25.000 esp.',
            escudoFile: 'Almirante.webp',
            borderColor: '#ffd700',
            videoPath: "E:\\Google earth studio\\Argentina\\Subidos\\B\\Bloque A\\Almirante Brown.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿MORÓN O ALMIRANTE BROWN? 🏟️🔥
La máxima rivalidad del ascenso en el Oeste: Morón vs Casanova.

👉 Votá en los comentarios cuál pensabas que era más grande.
🎮 Jugá gratis en: estadiosvirtuales.com

#DeportivoMoron #AlmiranteBrown #ClasicoDelOeste #AscensoArgentino #EstadiosVirtuales`
    },
    'lafc-lagalaxy': {
        slug: 'LAFC-VS-LA-GALAXY',
        pais: 'Estados Unidos',
        tituloBadge: '🥊 Duelo de Capacidad · El Tráfico MLS',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'BMO Stadium vs Dignity Health Sports Park',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_LAFC_vs_LAGalaxy.mp4',
        portadaFileName: 'Portada_Duelo_LAFC_LAGalaxy.jpg',
        bannerDiferencia: '¡LA GALAXY POR +5.000 LUGARES!',
        team1: {
            id: 'lafc',
            nombre: 'LOS ANGELES FC',
            estadio: 'BMO Stadium',
            apodo: 'The Heart of LA',
            capacidadNum: 22000,
            capacidadTexto: '22.000 esp.',
            escudoFile: 'losangeles.webp',
            borderColor: '#d4af37',
            videoPath: "E:\\Google earth studio\\MLS\\BMO Stadium LAFC (Los Angeles Football Club).mp4",
            esGanador: false
        },
        team2: {
            id: 'lagalaxy',
            nombre: 'LA GALAXY',
            estadio: 'Dignity Health Sports Park',
            apodo: 'Carson Stadium',
            capacidadNum: 27000,
            capacidadTexto: '27.000 esp.',
            escudoFile: 'losangelesgalaxy.webp',
            borderColor: '#00245d',
            videoPath: "E:\\Google earth studio\\MLS\\Dignity Health Sports Park Los Angeles FC.mp4",
            esGanador: true
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿LAFC O LA GALAXY? 🏟️🔥
El Tráfico de Los Ángeles: BMO Stadium vs Dignity Health Sports Park. ¿Cuál tiene mayor capacidad?

👉 Dejá tu respuesta en los comentarios.
🎮 Desafiá tu conocimiento en: estadiosvirtuales.com

#LAFC #LAGalaxy #ElTrafico #MLS #Soccer #EstadiosVirtuales`
    },
    'intermiami-orlando': {
        slug: 'INTER-MIAMI-VS-ORLANDO-CITY',
        pais: 'Estados Unidos',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico del Sol',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Chase Stadium vs Inter&Co Stadium',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Inter_Miami_vs_Orlando.mp4',
        portadaFileName: 'Portada_Duelo_Inter_Miami_Orlando.jpg',
        bannerDiferencia: '¡ORLANDO CITY POR +3.950 LUGARES!',
        team1: {
            id: 'intermiami',
            nombre: 'INTER MIAMI CF',
            estadio: 'Chase Stadium',
            apodo: 'Fort Lauderdale Stadium',
            capacidadNum: 21550,
            capacidadTexto: '21.550 esp.',
            escudoFile: 'intermiami.webp',
            borderColor: '#f7b5cd',
            videoPath: "E:\\Google earth studio\\MLS\\Chase Stadium Inter Miami.mp4",
            esGanador: false
        },
        team2: {
            id: 'orlando',
            nombre: 'ORLANDO CITY',
            estadio: 'Inter&Co Stadium',
            apodo: 'The Wall Orlando',
            capacidadNum: 25500,
            capacidadTexto: '25.500 esp.',
            escudoFile: 'orlandocity.webp',
            borderColor: '#61259e',
            videoPath: "E:\\Google earth studio\\MLS\\Inter.co Stadium Orlando City.mp4",
            esGanador: true
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿INTER MIAMI O ORLANDO CITY? 🏟️🔥
El Clásico de Florida: La casa de Messi vs el estadio de los Leones púrpuras.

👉 ¿Sabías cuál tenía más capacidad? Votá abajo 👇
🎮 Ponete a prueba en: estadiosvirtuales.com

#InterMiami #OrlandoCity #Messi #MLS #ClasicoDelSol #EstadiosVirtuales`
    },
    'nycfc-nyredbulls': {
        slug: 'NYCFC-VS-NY-REDBULLS',
        pais: 'Estados Unidos',
        tituloBadge: '🥊 Duelo de Capacidad · Hudson River Derby',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Yankee Stadium vs Red Bull Arena',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_NYCFC_vs_NYRedBulls.mp4',
        portadaFileName: 'Portada_Duelo_NYCFC_NYRedBulls.jpg',
        bannerDiferencia: '¡YANKEE STADIUM POR +22.300 LUGARES!',
        team1: {
            id: 'nycfc',
            nombre: 'NEW YORK CITY FC',
            estadio: 'Yankee Stadium',
            apodo: 'The Bronx Colossus',
            capacidadNum: 47309,
            capacidadTexto: '47.309 esp.',
            escudoFile: 'newyorkcity.webp',
            borderColor: '#6caddf',
            videoPath: "E:\\Google earth studio\\MLS\\Yankee Stadium New York City FC.mp4",
            esGanador: true
        },
        team2: {
            id: 'nyredbulls',
            nombre: 'NEW YORK RED BULLS',
            estadio: 'Sports Illustrated Stadium / Red Bull Arena',
            apodo: 'The Arena',
            capacidadNum: 25000,
            capacidadTexto: '25.000 esp.',
            escudoFile: 'newyork.webp',
            borderColor: '#ed1e24',
            videoPath: "E:\\Google earth studio\\MLS\\Sports Illustrated Stadium New York RB.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿NYCFC O NY RED BULLS? 🏟️🔥
El derbi neoyorquino: El mítico Yankee Stadium de El Bronx vs la Red Bull Arena de Nueva Jersey.

👉 ¿Cuál pensabas que ganaba? Comentá abajo 👇
🎮 Jugá gratis en: estadiosvirtuales.com

#NYCFC #NYRedBulls #HudsonRiverDerby #MLS #NewYork #EstadiosVirtuales`
    },
    'metlife-azteca': {
        slug: 'METLIFE-VS-ESTADIO-AZTECA',
        pais: 'Mundial 2026',
        tituloBadge: '🥊 Duelo de Capacidad · Titanes Mundial 2026',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'La Sede de la Final vs La Sede Inaugural',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_MetLife_vs_Estadio_Azteca.mp4',
        portadaFileName: 'Portada_Duelo_MetLife_Estadio_Azteca.jpg',
        bannerDiferencia: '¡EL AZTECA POR SOLO 764 LUGARES!',
        team1: {
            id: 'metlife',
            nombre: 'METLIFE STADIUM',
            estadio: 'MetLife Stadium (NY/NJ)',
            apodo: 'Sede Gran Final 2026',
            capacidadNum: 82500,
            capacidadTexto: '82.500 esp.',
            escudoFile: 'usa.webp',
            borderColor: '#00205b',
            videoPath: "E:\\Google earth studio\\Mundial 2026\\EEUU\\Met life new jersey.mp4",
            esGanador: false
        },
        team2: {
            id: 'azteca',
            nombre: 'ESTADIO AZTECA',
            estadio: 'Estadio Azteca (CDMX)',
            apodo: 'El Coloso de Santa Úrsula',
            capacidadNum: 83264,
            capacidadTexto: '83.264 esp.',
            escudoFile: 'mexico.webp',
            borderColor: '#006847',
            videoPath: "E:\\Google earth studio\\México\\Estadio Azteca.mp4",
            esGanador: true
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿METLIFE STADIUM O ESTADIO AZTECA? 🏟️🔥
Los dos templos máximos del Mundial 2026: La sede de la Final en New York vs la sede Inaugural en México. ¡La diferencia es milimétrica! 😱

👉 ¿Te imaginabas este resultado? Dejanos tu voto 👇
🎮 Adiviná los estadios del Mundial en: estadiosvirtuales.com

#Mundial2026 #MetLifeStadium #EstadioAzteca #WorldCup2026 #FIFAWorldCup #EstadiosVirtuales`
    },
    'sofi-attdallas': {
        slug: 'SOFI-STADIUM-VS-ATT-DALLAS',
        pais: 'Mundial 2026',
        tituloBadge: '🥊 Duelo de Capacidad · Megaconstrucciones USA',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'SoFi Stadium (Los Ángeles) vs AT&T Stadium (Dallas)',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_SoFi_vs_ATTDallas.mp4',
        portadaFileName: 'Portada_Duelo_SoFi_ATTDallas.jpg',
        bannerDiferencia: '¡AT&T DALLAS POR +9.760 LUGARES!',
        team1: {
            id: 'sofi',
            nombre: 'SOFI STADIUM',
            estadio: 'SoFi Stadium (Inglewood)',
            apodo: 'La Joya de Los Ángeles',
            capacidadNum: 70240,
            capacidadTexto: '70.240 esp.',
            escudoFile: 'usa.webp',
            borderColor: '#003594',
            videoPath: "E:\\Google earth studio\\Mundial 2026\\SoFi Stadium_LA Rams - Chargers.mp4",
            esGanador: false
        },
        team2: {
            id: 'attdallas',
            nombre: 'AT&T STADIUM',
            estadio: 'AT&T Stadium (Arlington)',
            apodo: 'El Templo de Dallas',
            capacidadNum: 80000,
            capacidadTexto: '80.000 esp.',
            escudoFile: 'usa.webp',
            borderColor: '#041e42',
            videoPath: "E:\\Google earth studio\\Mundial 2026\\EEUU\\AT&T Stadium (Dallas Stadium).mp4",
            esGanador: true
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿SOFI STADIUM O AT&T DALLAS? 🏟️🔥
Los dos estadios más impresionantes y tecnológicos de Estados Unidos para el Mundial 2026.

👉 ¿Cuál de los dos te parece más imponente? Votá abajo 👇
🎮 Jugá gratis en: estadiosvirtuales.com

#SoFiStadium #ATTStadium #Dallas #LosAngeles #Mundial2026 #EstadiosVirtuales`
    },

    'flamengo-vasco': {
        slug: 'FLAMENGO-VS-VASCO',
        pais: 'Brasil',
        tituloBadge: '🥊 Duelo de Capacidad · Clássico dos Milhões',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El clásico más popular de Río de Janeiro',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Flamengo_vs_Vasco.mp4',
        portadaFileName: 'Portada_Duelo_Flamengo_Vasco.jpg',
        bannerDiferencia: '¡FLAMENGO POR +56.900 LUGARES!',
        team1: {
            id: 'flamengo',
            nombre: 'FLAMENGO',
            estadio: 'Maracanã',
            apodo: 'El Templo Sagrado',
            capacidadNum: 78838,
            capacidadTexto: '78.838 esp.',
            escudoFile: 'Flamengo.webp',
            borderColor: '#c60b1e',
            videoPath: "E:\\Google earth studio\\Brasil\\Maracaná.mp4",
            esGanador: true
        },
        team2: {
            id: 'vasco',
            nombre: 'VASCO DA GAMA',
            estadio: 'São Januário',
            apodo: 'Colina Histórica',
            capacidadNum: 21880,
            capacidadTexto: '21.880 esp.',
            escudoFile: 'VascoGama.webp',
            borderColor: '#ffffff',
            videoPath: "E:\\Google earth studio\\Brasil\\Vasco Da Gama.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿FLAMENGO O VASCO DA GAMA? 🏟️🔥
¿Sabías cuál de los dos estadios del emblemático Clássico dos Milhões tiene mayor capacidad oficial? ¡La diferencia entre el coloso de Río y la Colina Histórica es impactante! 😱

👉 ¿Acertaste o pensabas que era diferente? Dejanos tu voto en los comentarios.
🎮 Poné a prueba cuánto sabés de estadios en el link del perfil: estadiosvirtuales.com

#Flamengo #VascoDaGama #ClassicoDosMilhoes #Maracana #SaoJanuario #Brasileirao #Estadios #EstadiosVirtuales`
    },
    'flamengo-botafogo': {
        slug: 'FLAMENGO-VS-BOTAFOGO',
        pais: 'Brasil',
        tituloBadge: '🥊 Duelo de Capacidad · Clássico da Rivalidade',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El clásico más antiguo de Río de Janeiro',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Flamengo_vs_Botafogo.mp4',
        portadaFileName: 'Portada_Duelo_Flamengo_Botafogo.jpg',
        bannerDiferencia: '¡FLAMENGO POR +34.100 LUGARES!',
        team1: {
            id: 'flamengo',
            nombre: 'FLAMENGO',
            estadio: 'Maracanã',
            apodo: 'El Templo Sagrado',
            capacidadNum: 78838,
            capacidadTexto: '78.838 esp.',
            escudoFile: 'Flamengo.webp',
            borderColor: '#c60b1e',
            videoPath: "E:\\Google earth studio\\Brasil\\Maracaná.mp4",
            esGanador: true
        },
        team2: {
            id: 'botafogo',
            nombre: 'BOTAFOGO',
            estadio: 'Nilton Santos',
            apodo: 'Engenhão',
            capacidadNum: 44661,
            capacidadTexto: '44.661 esp.',
            escudoFile: 'Botafogo.webp',
            borderColor: '#ffffff',
            videoPath: "E:\\Google earth studio\\Brasil\\Botafogo.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿FLAMENGO O BOTAFOGO? 🏟️🔥
El Maracanã frente al Estadio Nilton Santos. ¿Cuál de estos dos grandes escenarios cariocas puede albergar más hinchas? 😱

👉 Dejanos tu voto en los comentarios.
🎮 Jugá la trivia diaria y recorré estadios de todo el mundo en el link del perfil: estadiosvirtuales.com

#Flamengo #Botafogo #ClassicoDaRivalidade #Maracana #NiltonSantos #Engenhao #Brasileirao #Estadios #EstadiosVirtuales`
    },
    'botafogo-vasco': {
        slug: 'BOTAFOGO-VS-VASCO',
        pais: 'Brasil',
        tituloBadge: '🥊 Duelo de Capacidad · Clássico da Amizade',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Los dos reductos propios más tradicionales de Río',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Botafogo_vs_Vasco.mp4',
        portadaFileName: 'Portada_Duelo_Botafogo_Vasco.jpg',
        bannerDiferencia: '¡BOTAFOGO POR +22.700 LUGARES!',
        team1: {
            id: 'botafogo',
            nombre: 'BOTAFOGO',
            estadio: 'Nilton Santos',
            apodo: 'Engenhão',
            capacidadNum: 44661,
            capacidadTexto: '44.661 esp.',
            escudoFile: 'Botafogo.webp',
            borderColor: '#000000',
            videoPath: "E:\\Google earth studio\\Brasil\\Botafogo.mp4",
            esGanador: true
        },
        team2: {
            id: 'vasco',
            nombre: 'VASCO DA GAMA',
            estadio: 'São Januário',
            apodo: 'Colina Histórica',
            capacidadNum: 21880,
            capacidadTexto: '21.880 esp.',
            escudoFile: 'VascoGama.webp',
            borderColor: '#ffffff',
            videoPath: "E:\\Google earth studio\\Brasil\\Vasco Da Gama.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿BOTAFOGO O VASCO DA GAMA? 🏟️🔥
El Olímpico Nilton Santos frente al histórico São Januário. ¿Cuál de estas dos canchas tradicionales de Río de Janeiro tiene mayor capacidad? 😱

👉 ¿Acertaste o te sorprendió? Dejanos tu voto en los comentarios.
🎮 Poné a prueba cuánto sabés de canchas en el link de la bio: estadiosvirtuales.com

#Botafogo #VascoDaGama #ClassicoDaAmizade #NiltonSantos #SaoJanuario #Brasileirao #Estadios #EstadiosVirtuales`
    },
    'maracana-morumbi': {
        slug: 'MARACANA-VS-MORUMBI',
        pais: 'Brasil',
        tituloBadge: '🥊 Duelo Supremo · Los 2 Colosos de Brasil',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Río de Janeiro vs São Paulo',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Maracana_vs_Morumbi.mp4',
        portadaFileName: 'Portada_Duelo_Maracana_Morumbi.jpg',
        bannerDiferencia: '¡MARACANÃ POR +12.000 LUGARES!',
        team1: {
            id: 'maracana',
            nombre: 'MARACANÃ',
            estadio: 'Jornalista Mário Filho',
            apodo: 'El Templo Mundialista',
            capacidadNum: 78838,
            capacidadTexto: '78.838 esp.',
            escudoFile: 'Flamengo.webp',
            borderColor: '#ffd700',
            videoPath: "E:\\Google earth studio\\Brasil\\Maracaná.mp4",
            esGanador: true
        },
        team2: {
            id: 'morumbi',
            nombre: 'MORUMBI',
            estadio: 'Cícero Pompeu de Toledo',
            apodo: 'El Coloso Paulista',
            capacidadNum: 66795,
            capacidadTexto: '66.795 esp.',
            escudoFile: 'SaoPaulo.webp',
            borderColor: '#c60b1e',
            videoPath: "E:\\Google earth studio\\Brasil\\Estadio Cícero Pompeu de Toledo_ São Paulo Futebol Clube.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO SUPREMO: ¿EL MARACANÃ O EL MORUMBI? 🏟️🔥
Los dos estadios más grandes y emblemáticos del fútbol brasileño frente a frente. ¿Cuál de los dos colosos tiene hoy mayor capacidad oficial de espectadores? 😱

👉 ¿Sabías la diferencia o pensabas que era al revés? Dejanos tu respuesta en comentarios.
🎮 Desafiate adivinando estadios en: estadiosvirtuales.com

#Maracana #Morumbi #Brasil #RioDeJaneiro #SaoPaulo #Flamengo #SaoPauloFC #Estadios #EstadiosVirtuales`
    },
    'saopaulo-corinthians': {
        slug: 'SAO-PAULO-VS-CORINTHIANS',
        pais: 'Brasil',
        tituloBadge: '🥊 Duelo de Capacidad · O Majestoso',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El clásico más imponente de São Paulo',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Sao_Paulo_vs_Corinthians.mp4',
        portadaFileName: 'Portada_Duelo_Sao_Paulo_Corinthians.jpg',
        bannerDiferencia: '¡SÃO PAULO POR +17.500 LUGARES!',
        team1: {
            id: 'saopaulo',
            nombre: 'SÃO PAULO',
            estadio: 'Morumbi',
            apodo: 'El Coloso',
            capacidadNum: 66795,
            capacidadTexto: '66.795 esp.',
            escudoFile: 'SaoPaulo.webp',
            borderColor: '#c60b1e',
            videoPath: "E:\\Google earth studio\\Brasil\\Estadio Cícero Pompeu de Toledo_ São Paulo Futebol Clube.mp4",
            esGanador: true
        },
        team2: {
            id: 'corinthians',
            nombre: 'CORINTHIANS',
            estadio: 'Neo Química Arena',
            apodo: 'Itaquerão',
            capacidadNum: 49205,
            capacidadTexto: '49.205 esp.',
            escudoFile: 'Corinthians.webp',
            borderColor: '#ffffff',
            videoPath: "E:\\Google earth studio\\Brasil\\Neo Química Arena_ Corinthians.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿SÃO PAULO O CORINTHIANS? 🏟️🔥
El Morumbi frente a la moderna Neo Química Arena en el clásico 'Majestoso'. ¿Cuál de los dos recintos paulistas tiene mayor capacidad oficial? 😱

👉 ¿Acertaste? Dejanos tu voto en comentarios.
🎮 Jugá gratis todas las trivias de estadios en: estadiosvirtuales.com

#SaoPaulo #Corinthians #Majestoso #Morumbi #NeoQuimicaArena #Tricolor #Timao #Brasileirao #Estadios #EstadiosVirtuales`
    },
    'bahia-vitoria': {
        slug: 'BAHIA-VS-VITORIA',
        pais: 'Brasil',
        tituloBadge: '🥊 Duelo de Capacidad · Clássico Ba-Vi',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'La mayor rivalidad del Nordeste brasileño',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Bahia_vs_Vitoria.mp4',
        portadaFileName: 'Portada_Duelo_Bahia_Vitoria.jpg',
        bannerDiferencia: '¡BAHIA POR +18.100 LUGARES!',
        team1: {
            id: 'bahia',
            nombre: 'BAHIA',
            estadio: 'Arena Fonte Nova',
            apodo: 'El Gigante de Salvador',
            capacidadNum: 48902,
            capacidadTexto: '48.902 esp.',
            escudoFile: 'Bahia.webp',
            borderColor: '#004080',
            videoPath: "E:\\Google earth studio\\Brasil\\Estadio Itaipava Arena Fonte Nova_ Esporte Clube Bahia.mp4",
            esGanador: true
        },
        team2: {
            id: 'vitoria',
            nombre: 'VITÓRIA',
            estadio: 'Barradão',
            apodo: 'Manoel Barradas',
            capacidadNum: 30793,
            capacidadTexto: '30.793 esp.',
            escudoFile: 'Vitoria.webp',
            borderColor: '#c60b1e',
            videoPath: "E:\\Google earth studio\\Brasil\\Barradão Vitória.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿BAHIA O VITÓRIA? 🏟️🔥
El Clássico Ba-Vi, la pasión más encendida de Salvador de Bahía: la mundialista Arena Fonte Nova vs la caldera del Barradão. ¿Cuál es más grande? 😱

👉 ¿Sabías la respuesta? Comentá abajo.
🎮 Adiviná estadios de todo el mundo gratis en: estadiosvirtuales.com

#Bahia #Vitoria #BaVi #ArenaFonteNova #Barradao #Salvador #Nordeste #Brasileirao #Estadios #EstadiosVirtuales`
    },
    'paranaense-coritiba': {
        slug: 'PARANAENSE-VS-CORITIBA',
        pais: 'Brasil',
        tituloBadge: '🥊 Duelo de Capacidad · O Atletiba',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El gran clásico de Curitiba (¡Diferencia mínima!)',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Paranaense_vs_Coritiba.mp4',
        portadaFileName: 'Portada_Duelo_Paranaense_Coritiba.jpg',
        bannerDiferencia: '¡ATHLETICO POR SOLO 1.868 LUGARES!',
        team1: {
            id: 'paranaense',
            nombre: 'ATHLETICO PARANAENSE',
            estadio: 'Ligga Arena',
            apodo: 'Arena da Baixada',
            capacidadNum: 42370,
            capacidadTexto: '42.370 esp.',
            escudoFile: 'Paranaense.webp',
            borderColor: '#c60b1e',
            videoPath: "E:\\Google earth studio\\Brasil\\Estadio Arena da Baixada_ Atlético Paranaense.mp4",
            esGanador: true
        },
        team2: {
            id: 'coritiba',
            nombre: 'CORITIBA',
            estadio: 'Couto Pereira',
            apodo: 'Alto da Glória',
            capacidadNum: 40502,
            capacidadTexto: '40.502 esp.',
            escudoFile: 'Coritiba.webp',
            borderColor: '#009c3b',
            videoPath: "E:\\Google earth studio\\Brasil\\Estadio Couto Pereira_ Coritiba Foot Ball Club.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿ATHLETICO PARANAENSE O CORITIBA? 🏟️🔥
¡El clásico 'Atletiba' de Curitiba! Dos templos imponentes del fútbol brasileño con una diferencia de menos de 1.900 lugares. ¿Cuál tiene más capacidad oficial? 😱

👉 ¿Acertaste o pensabas que era al revés? Dejanos tu voto en los comentarios.
🎮 Poné a prueba cuánto sabés de canchas en: estadiosvirtuales.com

#AthleticoParanaense #Coritiba #Atletiba #LiggaArena #CoutoPereira #Curitiba #Brasileirao #Estadios #EstadiosVirtuales`
    },

    // ==========================================
    // ESPAÑA (Nuevos 7 duelos)
    // ==========================================
    'athletic-sociedad': {
        slug: 'ATHLETIC-VS-REAL-SOCIEDAD',
        pais: 'España',
        tituloBadge: '🥊 Duelo de Capacidad · El Derbi Vasco',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'La mayor pasión del fútbol del norte',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Athletic_vs_Real_Sociedad.mp4',
        portadaFileName: 'Portada_Duelo_Athletic_Real_Sociedad.jpg',
        bannerDiferencia: '¡SAN MAMÉS POR +14.000 LUGARES!',
        team1: {
            id: 'athletic',
            nombre: 'ATHLETIC CLUB',
            estadio: 'San Mamés',
            apodo: 'La Catedral',
            capacidadNum: 53331,
            capacidadTexto: '53.331 esp.',
            escudoFile: 'AtlClub.webp',
            borderColor: '#ee2523',
            videoPath: "E:\\Google earth studio\\España\\Bloque A\\Estadio de San Mamés_ Athletic Club.mp4",
            esGanador: true
        },
        team2: {
            id: 'sociedad',
            nombre: 'REAL SOCIEDAD',
            estadio: 'Reale Arena',
            apodo: 'Anoeta',
            capacidadNum: 39313,
            capacidadTexto: '39.313 esp.',
            escudoFile: 'Sociedad.webp',
            borderColor: '#004d98',
            videoPath: "E:\\Google earth studio\\España\\Bloque A\\Estadio de Anoeta_ Real Sociedad de Fútbol.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿ATHLETIC CLUB O REAL SOCIEDAD? 🏟️🔥
El Derbi Vasco: San Mamés frente al Reale Arena de San Sebastián. ¿Cuál de los dos estadios vascos tiene mayor capacidad de público? 😱

👉 ¿Acertaste o pensabas que era al revés? Dejanos tu voto en los comentarios.
🎮 Adiviná estadios de todo el mundo gratis en: estadiosvirtuales.com

#AthleticClub #RealSociedad #DerbiVasco #SanMames #Anoeta #LaLiga #Estadios #EstadiosVirtuales`
    },
    'barcelona-espanyol': {
        slug: 'BARCELONA-VS-ESPANYOL',
        pais: 'España',
        tituloBadge: '🥊 Duelo de Capacidad · Derbi Barcelonés',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'La histórica rivalidad de Cataluña',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Barcelona_vs_Espanyol.mp4',
        portadaFileName: 'Portada_Duelo_Barcelona_Espanyol.jpg',
        bannerDiferencia: '¡CAMP NOU POR +59.300 LUGARES!',
        team1: {
            id: 'barcelona',
            nombre: 'FC BARCELONA',
            estadio: 'Spotify Camp Nou',
            apodo: 'El Coliseo Culer',
            capacidadNum: 99354,
            capacidadTexto: '99.354 esp.',
            escudoFile: 'Barca.webp',
            borderColor: '#a50044',
            videoPath: "E:\\Google earth studio\\España\\Spotify Camp Nou_ Barcelona.mp4",
            esGanador: true
        },
        team2: {
            id: 'espanyol',
            nombre: 'RCD ESPANYOL',
            estadio: 'RCDE Stadium',
            apodo: 'Cornellà-El Prat',
            capacidadNum: 40000,
            capacidadTexto: '40.000 esp.',
            escudoFile: 'Espanyol.webp',
            borderColor: '#007fc8',
            videoPath: "E:\\Google earth studio\\España\\Bloque A\\RCDE Stadium_ Espanyol.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿FC BARCELONA O RCD ESPANYOL? 🏟️🔥
El clásico de la ciudad de Barcelona: el Spotify Camp Nou frente al RCDE Stadium. ¿Sabías la diferencia real de lugares entre ambos recintos? 😱

👉 ¿Te sorprendió el resultado? Dejanos tu comentario.
🎮 Jugá la trivia diaria de canchas en el link del perfil: estadiosvirtuales.com

#Barcelona #Espanyol #DerbiBarcelones #CampNou #RCDEStadium #LaLiga #Estadios #EstadiosVirtuales`
    },
    'valencia-levante': {
        slug: 'VALENCIA-VS-LEVANTE',
        pais: 'España',
        tituloBadge: '🥊 Duelo de Capacidad · Derbi del Turia',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El gran clásico de la ciudad de Valencia',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Valencia_vs_Levante.mp4',
        portadaFileName: 'Portada_Duelo_Valencia_Levante.jpg',
        bannerDiferencia: '¡VALENCIA POR +23.000 LUGARES!',
        team1: {
            id: 'valencia',
            nombre: 'VALENCIA CF',
            estadio: 'Mestalla',
            apodo: 'El Templo Che',
            capacidadNum: 49430,
            capacidadTexto: '49.430 esp.',
            escudoFile: 'Valencia.webp',
            borderColor: '#ff6600',
            videoPath: "E:\\Google earth studio\\España\\Bloque A\\Estadio Mestalla_ Valencia.mp4",
            esGanador: true
        },
        team2: {
            id: 'levante',
            nombre: 'LEVANTE UD',
            estadio: 'Ciutat de València',
            apodo: 'Orriols',
            capacidadNum: 26354,
            capacidadTexto: '26.354 esp.',
            escudoFile: 'Levante.webp',
            borderColor: '#002f6c',
            videoPath: "E:\\Google earth studio\\España\\Bloque A\\Estadio Ciudad de Valencia_ Levante.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿VALENCIA O LEVANTE? 🏟️🔥
El Derbi del Turia: el centenario Mestalla frente al Estadio Ciutat de València. ¿Cuál de las dos canchas valencianas alberga más espectadores? 😱

👉 Comentá tu voto antes de que termine la cuenta regresiva.
🎮 Poné a prueba cuánto sabés de estadios en: estadiosvirtuales.com

#ValenciaCF #LevanteUD #DerbiValenciano #Mestalla #CiutatDeValencia #LaLiga #Estadios #EstadiosVirtuales`
    },
    'oviedo-sporting': {
        slug: 'OVIEDO-VS-SPORTING-GIJON',
        pais: 'España',
        tituloBadge: '🥊 Duelo de Capacidad · El Derbi Asturiano',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: '¡Diferencia de apenas 500 lugares!',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Oviedo_vs_Sporting.mp4',
        portadaFileName: 'Portada_Duelo_Oviedo_Sporting.jpg',
        bannerDiferencia: '¡OVIEDO POR SOLO 500 LUGARES!',
        team1: {
            id: 'oviedo',
            nombre: 'REAL OVIEDO',
            estadio: 'Carlos Tartiere',
            apodo: 'El Fortín Carbayón',
            capacidadNum: 30500,
            capacidadTexto: '30.500 esp.',
            escudoFile: 'Realoviedo.webp',
            borderColor: '#0047bb',
            videoPath: "E:\\Google earth studio\\España\\Segunda divi\\Estadio Carlos Tartiere_Real Oviedo.mp4",
            esGanador: true
        },
        team2: {
            id: 'sporting',
            nombre: 'SPORTING DE GIJÓN',
            estadio: 'El Molinón',
            apodo: 'El Más Antiguo de España',
            capacidadNum: 30000,
            capacidadTexto: '30.000 esp.',
            escudoFile: 'sporting.webp',
            borderColor: '#c60b1e',
            videoPath: "E:\\Google earth studio\\España\\Segunda divi\\Estadio Municipal El Molinón-Enrique Castro Quini Real Sporting de Gijón.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿REAL OVIEDO O SPORTING DE GIJÓN? 🏟️🔥
¡El Derbi Asturiano más parejo que nunca! Dos de los estadios más históricos de España separados por solo 500 localidades. ¿Quién se lleva el duelo? 😱

👉 ¿Acertaste o pensabas que ganaba El Molinón? Dejanos tu comentario.
🎮 Jugá y descubrí estadios del mundo en: estadiosvirtuales.com

#RealOviedo #SportingGijon #DerbiAsturiano #CarlosTartiere #ElMolinon #Asturias #LaLigaHypermotion #EstadiosVirtuales`
    },
    'atletico-barcelona': {
        slug: 'ATLETICO-MADRID-VS-BARCELONA',
        pais: 'España',
        tituloBadge: '🥊 Duelo de Gigantes · LaLiga',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Metropolitano vs Spotify Camp Nou',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Atletico_vs_Barcelona.mp4',
        portadaFileName: 'Portada_Duelo_Atletico_Barcelona.jpg',
        bannerDiferencia: '¡BARCELONA POR +28.800 LUGARES!',
        team1: {
            id: 'barcelona',
            nombre: 'FC BARCELONA',
            estadio: 'Spotify Camp Nou',
            apodo: 'El Coliseo Culer',
            capacidadNum: 99354,
            capacidadTexto: '99.354 esp.',
            escudoFile: 'Barca.webp',
            borderColor: '#a50044',
            videoPath: "E:\\Google earth studio\\España\\Spotify Camp Nou_ Barcelona.mp4",
            esGanador: true
        },
        team2: {
            id: 'atletico',
            nombre: 'ATLÉTICO DE MADRID',
            estadio: 'Riyadh Air Metropolitano',
            apodo: 'El Templo Colchonero',
            capacidadNum: 70460,
            capacidadTexto: '70.460 esp.',
            escudoFile: 'AMadrid.webp',
            borderColor: '#cb3524',
            videoPath: "E:\\Google earth studio\\España\\Riyadh Air Metropolitano Club Atlético de Madrid.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE GIGANTES: ¿ATLÉTICO DE MADRID O FC BARCELONA? 🏟️🔥
El imponente Metropolitano de Madrid frente al mítico Spotify Camp Nou. ¿Cuál de los dos colosos del fútbol español tiene mayor aforo? 😱

👉 ¿Sabías la respuesta? Dejanos tu voto en comentarios.
🎮 Superá el reto diario de estadios en el link de la bio: estadiosvirtuales.com

#Atleti #Barcelona #Metropolitano #CampNou #LaLiga #Colchoneros #Culés #EstadiosVirtuales`
    },
    'valencia-villarreal': {
        slug: 'VALENCIA-VS-VILLARREAL',
        pais: 'España',
        tituloBadge: '🥊 Duelo de Capacidad · Derbi de la Comunitat',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Mestalla frente a La Cerámica',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Valencia_vs_Villarreal.mp4',
        portadaFileName: 'Portada_Duelo_Valencia_Villarreal.jpg',
        bannerDiferencia: '¡VALENCIA POR +25.900 LUGARES!',
        team1: {
            id: 'valencia',
            nombre: 'VALENCIA CF',
            estadio: 'Mestalla',
            apodo: 'El Coliseo Che',
            capacidadNum: 49430,
            capacidadTexto: '49.430 esp.',
            escudoFile: 'Valencia.webp',
            borderColor: '#ff6600',
            videoPath: "E:\\Google earth studio\\España\\Bloque A\\Estadio Mestalla_ Valencia.mp4",
            esGanador: true
        },
        team2: {
            id: 'villarreal',
            nombre: 'VILLARREAL CF',
            estadio: 'Estadio de la Cerámica',
            apodo: 'El Submarino Amarillo',
            capacidadNum: 23500,
            capacidadTexto: '23.500 esp.',
            escudoFile: 'Villarreal.webp',
            borderColor: '#ffe000',
            videoPath: "E:\\Google earth studio\\España\\Bloque A\\Estadio de la Cerámica_ Villarreal FC.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿VALENCIA O VILLARREAL? 🏟️🔥
El Derbi de la Comunitat Valenciana: el histórico Mestalla contra la moderna remodelación del Estadio de la Cerámica. ¿Cuál alberga más público? 😱

👉 Dejanos tu comentario.
🎮 Jugá gratis con estadios de todo el mundo en: estadiosvirtuales.com

#ValenciaCF #VillarrealCF #Mestalla #EstadioDeLaCeramica #LaLiga #SubmarinoAmarillo #EstadiosVirtuales`
    },
    'getafe-leganes': {
        slug: 'GETAFE-VS-LEGANES',
        pais: 'España',
        tituloBadge: '🥊 Duelo de Capacidad · Derbi del Sur de Madrid',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'La rivalidad obrera del sur madrileño',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Getafe_vs_Leganes.mp4',
        portadaFileName: 'Portada_Duelo_Getafe_Leganes.jpg',
        bannerDiferencia: '¡GETAFE POR +4.000 LUGARES!',
        team1: {
            id: 'getafe',
            nombre: 'GETAFE CF',
            estadio: 'Coliseum',
            apodo: 'El Fortín Azulón',
            capacidadNum: 16500,
            capacidadTexto: '16.500 esp.',
            escudoFile: 'Getafe.webp',
            borderColor: '#004d98',
            videoPath: "E:\\Google earth studio\\España\\Bloque A\\Estadio Coliseum_ Getafe.mp4",
            esGanador: true
        },
        team2: {
            id: 'leganes',
            nombre: 'CD LEGANÉS',
            estadio: 'Municipal de Butarque',
            apodo: 'La Fortaleza Pepinera',
            capacidadNum: 12454,
            capacidadTexto: '12.454 esp.',
            escudoFile: 'leganes.webp',
            borderColor: '#005ba3',
            videoPath: "E:\\Google earth studio\\España\\Municipal de Butarque_ CD Leganés.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿GETAFE O LEGANÉS? 🏟️🔥
El clásico del sur de Madrid: el Coliseum frente al Municipal de Butarque. ¿Cuál de los dos recintos madrileños tiene mayor aforo oficial? 😱

👉 ¿Acertaste? Dejanos tu voto en los comentarios.
🎮 Adiviná canchas en: estadiosvirtuales.com

#GetafeCF #CDLeganes #DerbiHistorico #Coliseum #Butarque #Madrid #LaLiga #EstadiosVirtuales`
    },

    // ==========================================
    // INGLATERRA (Nuevos 7 duelos)
    // ==========================================
    'liverpool-everton': {
        slug: 'LIVERPOOL-VS-EVERTON',
        pais: 'Inglaterra',
        tituloBadge: '🥊 Duelo de Capacidad · Merseyside Derby',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El clásico citadino más antiguo de Inglaterra',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Liverpool_vs_Everton.mp4',
        portadaFileName: 'Portada_Duelo_Liverpool_Everton.jpg',
        bannerDiferencia: '¡LIVERPOOL POR +21.700 LUGARES!',
        team1: {
            id: 'liverpool',
            nombre: 'LIVERPOOL FC',
            estadio: 'Anfield',
            apodo: 'The Kop',
            capacidadNum: 61276,
            capacidadTexto: '61.276 esp.',
            escudoFile: 'liverpool.webp',
            borderColor: '#c8102e',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Bloque A\\Anfield_ Liverpool FC.mp4",
            esGanador: true
        },
        team2: {
            id: 'everton',
            nombre: 'EVERTON FC',
            estadio: 'Goodison Park',
            apodo: 'The Grand Old Lady',
            capacidadNum: 39572,
            capacidadTexto: '39.572 esp.',
            escudoFile: 'Everton.webp',
            borderColor: '#003399',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Bloque A\\Goodison Park_ Everton.mp4",
            esGanador: false
        },
        copy: `🥊 MERSEYSIDE DERBY: ¿LIVERPOOL O EVERTON? 🏟️🔥
Anfield frente a Goodison Park, separados por apenas unos metros a través de Stanley Park. ¿Cuál de los dos templos de Liverpool tiene mayor capacidad oficial? 😱

👉 ¿Sabías la diferencia tras la ampliación de Anfield? Comentá abajo.
🎮 Poné a prueba cuánto sabés de estadios en el link del perfil: estadiosvirtuales.com

#Liverpool #Everton #MerseysideDerby #Anfield #GoodisonPark #PremierLeague #Estadios #EstadiosVirtuales`
    },
    'arsenal-chelsea': {
        slug: 'ARSENAL-VS-CHELSEA',
        pais: 'Inglaterra',
        tituloBadge: '🥊 Duelo de Capacidad · Derbi de Londres',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Los dos clubes más ganadores de la capital',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Arsenal_vs_Chelsea.mp4',
        portadaFileName: 'Portada_Duelo_Arsenal_Chelsea.jpg',
        bannerDiferencia: '¡ARSENAL POR +20.300 LUGARES!',
        team1: {
            id: 'arsenal',
            nombre: 'ARSENAL FC',
            estadio: 'Emirates Stadium',
            apodo: 'The Gunners',
            capacidadNum: 60704,
            capacidadTexto: '60.704 esp.',
            escudoFile: 'arsenal.webp',
            borderColor: '#db0007',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Bloque A\\Emirates Stadium_ Arsenal.mp4",
            esGanador: true
        },
        team2: {
            id: 'chelsea',
            nombre: 'CHELSEA FC',
            estadio: 'Stamford Bridge',
            apodo: 'The Blues',
            capacidadNum: 40341,
            capacidadTexto: '40.341 esp.',
            escudoFile: 'chelsea.webp',
            borderColor: '#034694',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Stamford Bridge_ Chelsea FC.mp4",
            esGanador: false
        },
        copy: `🥊 LONDON DERBY: ¿ARSENAL O CHELSEA? 🏟️🔥
El Emirates Stadium del norte de Londres frente al histórico Stamford Bridge en el oeste de la capital. ¿Cuál de los dos recintos alberga más hinchas? 😱

👉 ¿Acertaste o te sorprendió? Dejanos tu voto en los comentarios.
🎮 Jugá gratis con canchas de la Premier en: estadiosvirtuales.com

#Arsenal #Chelsea #LondonDerby #EmiratesStadium #StamfordBridge #PremierLeague #Estadios #EstadiosVirtuales`
    },
    'chelsea-tottenham': {
        slug: 'CHELSEA-VS-TOTTENHAM',
        pais: 'Inglaterra',
        tituloBadge: '🥊 Duelo de Capacidad · Derbi de Londres',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Battle of the Bridge',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Chelsea_vs_Tottenham.mp4',
        portadaFileName: 'Portada_Duelo_Chelsea_Tottenham.jpg',
        bannerDiferencia: '¡TOTTENHAM POR +22.500 LUGARES!',
        team1: {
            id: 'tottenham',
            nombre: 'TOTTENHAM HOTSPUR',
            estadio: 'Tottenham Hotspur Stadium',
            apodo: 'New White Hart Lane',
            capacidadNum: 62850,
            capacidadTexto: '62.850 esp.',
            escudoFile: 'tottenham.webp',
            borderColor: '#132257',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Tottenham Hotspur Stadium.mp4",
            esGanador: true
        },
        team2: {
            id: 'chelsea',
            nombre: 'CHELSEA FC',
            estadio: 'Stamford Bridge',
            apodo: 'The Blues',
            capacidadNum: 40341,
            capacidadTexto: '40.341 esp.',
            escudoFile: 'chelsea.webp',
            borderColor: '#034694',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Stamford Bridge_ Chelsea FC.mp4",
            esGanador: false
        },
        copy: `🥊 DERBI DE LONDRES: ¿CHELSEA O TOTTENHAM? 🏟️🔥
La clásica 'Battle of the Bridge': el ultra moderno Tottenham Hotspur Stadium frente a la mística de Stamford Bridge. ¿Cuál tiene más capacidad oficial? 😱

👉 Comentá tu respuesta antes de que termine la cuenta regresiva.
🎮 Desafiate con el reto diario en: estadiosvirtuales.com

#Chelsea #Tottenham #Spurs #StamfordBridge #TottenhamStadium #PremierLeague #Estadios #EstadiosVirtuales`
    },
    'mancity-liverpool': {
        slug: 'MANCHESTER-CITY-VS-LIVERPOOL',
        pais: 'Inglaterra',
        tituloBadge: '🥊 Duelo de Titanes · Premier League',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El gran clásico de la década',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_ManCity_vs_Liverpool.mp4',
        portadaFileName: 'Portada_Duelo_ManCity_Liverpool.jpg',
        bannerDiferencia: '¡LIVERPOOL POR +7.800 LUGARES!',
        team1: {
            id: 'liverpool',
            nombre: 'LIVERPOOL FC',
            estadio: 'Anfield',
            apodo: 'The Kop',
            capacidadNum: 61276,
            capacidadTexto: '61.276 esp.',
            escudoFile: 'liverpool.webp',
            borderColor: '#c8102e',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Bloque A\\Anfield_ Liverpool FC.mp4",
            esGanador: true
        },
        team2: {
            id: 'mancity',
            nombre: 'MANCHESTER CITY',
            estadio: 'Etihad Stadium',
            apodo: 'City of Manchester',
            capacidadNum: 53400,
            capacidadTexto: '53.400 esp.',
            escudoFile: 'manchestercity.webp',
            borderColor: '#6cabdd',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Bloque A\\Etihad Stadium_ Manchester City.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO SUPREMO: ¿MANCHESTER CITY O LIVERPOOL? 🏟️🔥
El choque más vibrante y disputado de la era moderna: el Etihad Stadium frente a Anfield Road. ¿Cuál de los dos colosos del fútbol inglés tiene mayor capacidad oficial? 😱

👉 ¿Acertaste? Dejanos tu voto en los comentarios.
🎮 Jugá gratis con canchas de todo el planeta en: estadiosvirtuales.com

#ManCity #Liverpool #EtihadStadium #Anfield #Guardiola #PremierLeague #Estadios #EstadiosVirtuales`
    },
    'newcastle-sunderland': {
        slug: 'NEWCASTLE-VS-SUNDERLAND',
        pais: 'Inglaterra',
        tituloBadge: '🥊 Duelo de Capacidad · Tyne-Wear Derby',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'La rivalidad más caliente del norte inglés',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Newcastle_vs_Sunderland.mp4',
        portadaFileName: 'Portada_Duelo_Newcastle_Sunderland.jpg',
        bannerDiferencia: '¡NEWCASTLE POR +3.300 LUGARES!',
        team1: {
            id: 'newcastle',
            nombre: 'NEWCASTLE UNITED',
            estadio: 'St James’ Park',
            apodo: 'The Magpies',
            capacidadNum: 52305,
            capacidadTexto: '52.305 esp.',
            escudoFile: 'newcastle.webp',
            borderColor: '#241f20',
            videoPath: "E:\\Google earth studio\\Inglaterra\\St James’ Park_ Newcastle.mp4",
            esGanador: true
        },
        team2: {
            id: 'sunderland',
            nombre: 'SUNDERLAND AFC',
            estadio: 'Stadium of Light',
            apodo: 'The Black Cats',
            capacidadNum: 49000,
            capacidadTexto: '49.000 esp.',
            escudoFile: 'sunderland.webp',
            borderColor: '#eb172b',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Bloque A\\Estadio de Luz_ Sunderland AFC.mp4",
            esGanador: false
        },
        copy: `🥊 TYNE-WEAR DERBY: ¿NEWCASTLE O SUNDERLAND? 🏟️🔥
La rivalidad más feroz del norte de Inglaterra: St James' Park frente al Stadium of Light. Dos catedrales de alrededor de 50.000 asientos. ¿Cuál es más grande? 😱

👉 ¿Pensabas que era al revés? Dejanos tu voto en comentarios.
🎮 Poné a prueba tus conocimientos en: estadiosvirtuales.com

#Newcastle #Sunderland #TyneWearDerby #StJamesPark #StadiumOfLight #PremierLeague #Championship #EstadiosVirtuales`
    },
    'westham-tottenham': {
        slug: 'WEST-HAM-VS-TOTTENHAM',
        pais: 'Inglaterra',
        tituloBadge: '🥊 Duelo de Capacidad · Derbi de Londres',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: '¡Diferencia milimétrica de solo 350 asientos!',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_West_Ham_vs_Tottenham.mp4',
        portadaFileName: 'Portada_Duelo_West_Ham_Tottenham.jpg',
        bannerDiferencia: '¡TOTTENHAM POR SOLO 350 LUGARES!',
        team1: {
            id: 'tottenham',
            nombre: 'TOTTENHAM HOTSPUR',
            estadio: 'Tottenham Hotspur Stadium',
            apodo: 'New White Hart Lane',
            capacidadNum: 62850,
            capacidadTexto: '62.850 esp.',
            escudoFile: 'tottenham.webp',
            borderColor: '#132257',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Tottenham Hotspur Stadium.mp4",
            esGanador: true
        },
        team2: {
            id: 'westham',
            nombre: 'WEST HAM UNITED',
            estadio: 'London Stadium',
            apodo: 'The Hammers',
            capacidadNum: 62500,
            capacidadTexto: '62.500 esp.',
            escudoFile: 'westham.webp',
            borderColor: '#7a263a',
            videoPath: "E:\\Google earth studio\\Inglaterra\\West Ham United Football Club.mp4",
            esGanador: false
        },
        copy: `🥊 DERBI DE LONDRES: ¿WEST HAM O TOTTENHAM? 🏟️🔥
¡El duelo más parejo de la Premier League! El Estadio Olímpico de Londres frente a la joya arquitectónica del Tottenham. ¡Una diferencia de apenas 350 asientos! 😱

👉 ¿Sabías este dato? Comentá abajo antes de la revelación.
🎮 Adiviná estadios de todo el mundo gratis en: estadiosvirtuales.com

#WestHam #Tottenham #LondonStadium #TottenhamHotspur #LondonDerby #PremierLeague #Estadios #EstadiosVirtuales`
    },
    'astonvilla-wolves': {
        slug: 'ASTON-VILLA-VS-WOLVES',
        pais: 'Inglaterra',
        tituloBadge: '🥊 Duelo de Capacidad · West Midlands Derby',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'La batalla de las Midlands Occidentales',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Aston_Villa_vs_Wolves.mp4',
        portadaFileName: 'Portada_Duelo_Aston_Villa_Wolves.jpg',
        bannerDiferencia: '¡ASTON VILLA POR +10.500 LUGARES!',
        team1: {
            id: 'astonvilla',
            nombre: 'ASTON VILLA',
            estadio: 'Villa Park',
            apodo: 'The Villans',
            capacidadNum: 42640,
            capacidadTexto: '42.640 esp.',
            escudoFile: 'astonvilla.webp',
            borderColor: '#95bfe5',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Villa Park_ Aston Villa Football Club.mp4",
            esGanador: true
        },
        team2: {
            id: 'wolves',
            nombre: 'WOLVERHAMPTON',
            estadio: 'Molineux Stadium',
            apodo: 'The Wolves',
            capacidadNum: 32050,
            capacidadTexto: '32.050 esp.',
            escudoFile: 'wolves.webp',
            borderColor: '#fdb913',
            videoPath: "E:\\Google earth studio\\Inglaterra\\Bloque A\\Molineux Stadium_ Wolves.mp4",
            esGanador: false
        },
        copy: `🥊 WEST MIDLANDS DERBY: ¿ASTON VILLA O WOLVES? 🏟️🔥
Villa Park frente al Molineux Stadium en la tradicional batalla de las Midlands. ¿Cuál de los dos históricos de Inglaterra tiene mayor capacidad? 😱

👉 Dejanos tu voto en los comentarios.
🎮 Jugá la trivia diaria de canchas en el link del perfil: estadiosvirtuales.com

#AstonVilla #Wolves #VillaPark #Molineux #PremierLeague #WestMidlands #Estadios #EstadiosVirtuales`
    },

    // ==========================================
    // ITALIA (Nuevos 6 duelos)
    // ==========================================
    'juventus-torino': {
        slug: 'JUVENTUS-VS-TORINO',
        pais: 'Italia',
        tituloBadge: '🥊 Duelo de Capacidad · Derby della Mole',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El clásico de Turín, el más antiguo de Italia',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Juventus_vs_Torino.mp4',
        portadaFileName: 'Portada_Duelo_Juventus_Torino.jpg',
        bannerDiferencia: '¡JUVENTUS POR +13.300 LUGARES!',
        team1: {
            id: 'juventus',
            nombre: 'JUVENTUS',
            estadio: 'Allianz Stadium',
            apodo: 'La Vecchia Signora',
            capacidadNum: 41507,
            capacidadTexto: '41.507 esp.',
            escudoFile: 'juventus.webp',
            borderColor: '#000000',
            videoPath: "E:\\Google earth studio\\Italia\\Subidos\\Juventus.mp4",
            esGanador: true
        },
        team2: {
            id: 'torino',
            nombre: 'TORINO FC',
            estadio: 'Olimpico Grande Torino',
            apodo: 'Il Toro',
            capacidadNum: 28177,
            capacidadTexto: '28.177 esp.',
            escudoFile: 'torino.webp',
            borderColor: '#8a1c22',
            videoPath: "E:\\Google earth studio\\Italia\\Subidos\\Olimpico Grande Torino Torino.mp4",
            esGanador: false
        },
        copy: `🥊 DERBY DELLA MOLE: ¿JUVENTUS O TORINO? 🏟️🔥
El clásico de la ciudad de Turín: el moderno Allianz Stadium frente al histórico Stadio Olimpico Grande Torino. ¿Cuál de las dos canchas tiene mayor capacidad oficial? 😱

👉 ¿Acertaste? Dejanos tu respuesta en comentarios.
🎮 Poné a prueba cuánto sabés de estadios en: estadiosvirtuales.com

#Juventus #Torino #DerbyDellaMole #AllianzStadium #StadioOlimpicoGrandeTorino #SerieA #Estadios #EstadiosVirtuales`
    },
    'roma-napoli': {
        slug: 'ROMA-VS-NAPOLI',
        pais: 'Italia',
        tituloBadge: '🥊 Duelo de Capacidad · Derby del Sole',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El gran clásico del centro y sur de Italia',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Roma_vs_Napoli.mp4',
        portadaFileName: 'Portada_Duelo_Roma_Napoli.jpg',
        bannerDiferencia: '¡ROMA POR +15.900 LUGARES!',
        team1: {
            id: 'roma',
            nombre: 'AS ROMA',
            estadio: 'Stadio Olimpico',
            apodo: 'I Giallorossi',
            capacidadNum: 70634,
            capacidadTexto: '70.634 esp.',
            escudoFile: 'roma.webp',
            borderColor: '#8e1f2f',
            videoPath: "E:\\Google earth studio\\Italia\\Subidos\\Stadio Olimpico.mp4",
            esGanador: true
        },
        team2: {
            id: 'napoli',
            nombre: 'SSC NAPOLI',
            estadio: 'Diego Armando Maradona',
            apodo: 'Gli Azzurri',
            capacidadNum: 54726,
            capacidadTexto: '54.726 esp.',
            escudoFile: 'napoli.webp',
            borderColor: '#12a0d7',
            videoPath: "E:\\Google earth studio\\Italia\\Subidos\\Diego Armando Maradona_Napoli.mp4",
            esGanador: false
        },
        copy: `🥊 DERBY DEL SOLE: ¿AS ROMA O SSC NAPOLI? 🏟️🔥
La gran rivalidad del centro y sur de Italia: el monumental Stadio Olimpico de Roma frente al mítico Diego Armando Maradona de Nápoles. ¿Cuál tiene más localidades? 😱

👉 ¿Pensabas que era más parejo? Comentá tu voto abajo.
🎮 Jugá gratis todas las trivias de estadios en: estadiosvirtuales.com

#Roma #Napoli #DerbyDelSole #StadioOlimpico #DiegoArmandoMaradona #SerieA #Calcio #EstadiosVirtuales`
    },
    'milan-juventus': {
        slug: 'MILAN-VS-JUVENTUS',
        pais: 'Italia',
        tituloBadge: '🥊 Duelo de Gigantes · Serie A',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Los dos clubes más laureados de Italia',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Milan_vs_Juventus.mp4',
        portadaFileName: 'Portada_Duelo_Milan_Juventus.jpg',
        bannerDiferencia: '¡MILAN POR +34.300 LUGARES!',
        team1: {
            id: 'milan',
            nombre: 'AC MILAN',
            estadio: 'San Siro',
            apodo: 'La Scala del Calcio',
            capacidadNum: 75817,
            capacidadTexto: '75.817 esp.',
            escudoFile: 'milan.webp',
            borderColor: '#fb090b',
            videoPath: "E:\\Google earth studio\\Italia\\Subidos\\San siro.mp4",
            esGanador: true
        },
        team2: {
            id: 'juventus',
            nombre: 'JUVENTUS',
            estadio: 'Allianz Stadium',
            apodo: 'La Vecchia Signora',
            capacidadNum: 41507,
            capacidadTexto: '41.507 esp.',
            escudoFile: 'juventus.webp',
            borderColor: '#000000',
            videoPath: "E:\\Google earth studio\\Italia\\Subidos\\Juventus.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAMPEONES: ¿AC MILAN O JUVENTUS? 🏟️🔥
Los dos gigantes con más títulos de Italia cara a cara: San Siro de Milán frente al Allianz Stadium de Turín. ¿Sabías la impactante diferencia de aforo? 😱

👉 ¿Acertaste? Dejanos tu comentario.
🎮 Recorré estadios de todo el mundo en el link del perfil: estadiosvirtuales.com

#ACMilan #Juventus #SanSiro #AllianzStadium #SerieA #Rossoneri #Bianconeri #EstadiosVirtuales`
    },
    'sansiro-olimpico': {
        slug: 'SAN-SIRO-VS-STADIO-OLIMPICO',
        pais: 'Italia',
        tituloBadge: '🥊 Duelo Supremo · Los 2 Colosos de Italia',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'Milán vs Roma (Top 1 vs Top 2)',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_San_Siro_vs_Stadio_Olimpico.mp4',
        portadaFileName: 'Portada_Duelo_San_Siro_Olimpico.jpg',
        bannerDiferencia: '¡SAN SIRO POR +5.100 LUGARES!',
        team1: {
            id: 'sansiro',
            nombre: 'SAN SIRO',
            estadio: 'Giuseppe Meazza',
            apodo: 'Milán',
            capacidadNum: 75817,
            capacidadTexto: '75.817 esp.',
            escudoFile: 'inter.webp',
            borderColor: '#0066b2',
            videoPath: "E:\\Google earth studio\\Italia\\Subidos\\San siro.mp4",
            esGanador: true
        },
        team2: {
            id: 'olimpico',
            nombre: 'STADIO OLIMPICO',
            estadio: 'Olimpico di Roma',
            apodo: 'Roma',
            capacidadNum: 70634,
            capacidadTexto: '70.634 esp.',
            escudoFile: 'roma.webp',
            borderColor: '#8e1f2f',
            videoPath: "E:\\Google earth studio\\Italia\\Subidos\\Stadio Olimpico.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO SUPREMO: ¿SAN SIRO O STADIO OLIMPICO? 🏟️🔥
Los dos estadios más grandes y emblemáticos del fútbol italiano. Milán vs Roma frente a frente. ¿Cuál de los dos colosos tiene mayor aforo oficial? 😱

👉 ¿Sabías la diferencia o pensabas que ganaba Roma? Comentá abajo.
🎮 Adiviná canchas de todo el planeta en: estadiosvirtuales.com

#SanSiro #StadioOlimpico #Milan #Roma #SerieA #Calcio #Estadios #EstadiosVirtuales`
    },
    'napoli-juventus': {
        slug: 'NAPOLI-VS-JUVENTUS',
        pais: 'Italia',
        tituloBadge: '🥊 Duelo de Capacidad · Norte vs Sur',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'La rivalidad más apasionada de Italia',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Napoli_vs_Juventus.mp4',
        portadaFileName: 'Portada_Duelo_Napoli_Juventus.jpg',
        bannerDiferencia: '¡NAPOLI POR +13.200 LUGARES!',
        team1: {
            id: 'napoli',
            nombre: 'SSC NAPOLI',
            estadio: 'Diego Armando Maradona',
            apodo: 'Gli Azzurri',
            capacidadNum: 54726,
            capacidadTexto: '54.726 esp.',
            escudoFile: 'napoli.webp',
            borderColor: '#12a0d7',
            videoPath: "E:\\Google earth studio\\Italia\\Subidos\\Diego Armando Maradona_Napoli.mp4",
            esGanador: true
        },
        team2: {
            id: 'juventus',
            nombre: 'JUVENTUS',
            estadio: 'Allianz Stadium',
            apodo: 'La Vecchia Signora',
            capacidadNum: 41507,
            capacidadTexto: '41.507 esp.',
            escudoFile: 'juventus.webp',
            borderColor: '#000000',
            videoPath: "E:\\Google earth studio\\Italia\\Subidos\\Juventus.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO NORTE VS SUR: ¿NAPOLI O JUVENTUS? 🏟️🔥
La máxima rivalidad del fútbol italiano: el Diego Armando Maradona de Nápoles frente al Allianz Stadium de Turín. ¿Cuál tiene mayor capacidad de hinchas? 😱

👉 ¿Acertaste o te sorprendió? Dejanos tu voto en los comentarios.
🎮 Desafiate adivinando estadios en: estadiosvirtuales.com

#Napoli #Juventus #DiegoArmandoMaradona #AllianzStadium #SerieA #Calcio #Estadios #EstadiosVirtuales`
    },
    'fiorentina-bologna': {
        slug: 'FIORENTINA-VS-BOLOGNA',
        pais: 'Italia',
        tituloBadge: '🥊 Duelo de Capacidad · Derby dell’Appennino',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El clásico de los Apeninos toscano-emiliano',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Fiorentina_vs_Bologna.mp4',
        portadaFileName: 'Portada_Duelo_Fiorentina_Bologna.jpg',
        bannerDiferencia: '¡FIORENTINA POR +4.800 LUGARES!',
        team1: {
            id: 'fiorentina',
            nombre: 'ACF FIORENTINA',
            estadio: 'Artemio Franchi',
            apodo: 'La Viola',
            capacidadNum: 43147,
            capacidadTexto: '43.147 esp.',
            escudoFile: 'fiorentina.webp',
            borderColor: '#4f2d7f',
            videoPath: "E:\\Google earth studio\\Italia\\Artemio Franchi Fiorentina.mp4",
            esGanador: true
        },
        team2: {
            id: 'bologna',
            nombre: 'BOLOGNA FC',
            estadio: 'Renato Dall’Ara',
            apodo: 'I Rossoblù',
            capacidadNum: 38279,
            capacidadTexto: '38.279 esp.',
            escudoFile: 'bologna.webp',
            borderColor: '#1a2b4c',
            videoPath: "E:\\Google earth studio\\Italia\\Renato DallAra Bologna.mp4",
            esGanador: false
        },
        copy: `🥊 DERBY DELL’APPENNINO: ¿FIORENTINA O BOLOGNA? 🏟️🔥
El choque tradicional que cruza los Apeninos: el Artemio Franchi de Florencia frente al histórico Renato Dall'Ara de Bolonia. ¿Cuál de los dos alberga más público? 😱

👉 ¿Pensabas que era al revés? Dejanos tu voto en comentarios.
🎮 Jugá la trivia diaria de canchas en el link de la bio: estadiosvirtuales.com

#Fiorentina #Bologna #DerbyDellAppennino #ArtemioFranchi #RenatoDallAra #SerieA #EstadiosVirtuales`
    },
    'penarol-nacional': {
        slug: 'PENAROL-VS-NACIONAL',
        pais: 'Uruguay',
        tituloBadge: '🥊 Duelo de Capacidad · Clásico Uruguayo',
        pregunta: '¿CUÁL TIENE MÁS CAPACIDAD?',
        subtitulo: 'El Superclásico del Fútbol Uruguayo',
        subtituloVotacion: '¿Cuál es más grande? Votá en comentarios 🗳️',
        videoFileName: 'Duelo_Capacidad_Penarol_vs_Nacional.mp4',
        portadaFileName: 'Portada_Duelo_Penarol_Nacional.jpg',
        bannerDiferencia: '¡PEÑAROL POR +6.700 LUGARES!',
        team1: {
            id: 'penarol',
            nombre: 'PEÑAROL',
            estadio: 'Campeón del Siglo',
            apodo: 'Campeón del Siglo',
            capacidadNum: 40700,
            capacidadTexto: '40.700 esp.',
            escudoFile: 'penarol.webp',
            borderColor: '#ffd700',
            videoPath: "E:\\Google earth studio\\Uruguay\\Estadio Campeón del Siglo_Peñarol.mp4",
            esGanador: true
        },
        team2: {
            id: 'nacional',
            nombre: 'NACIONAL',
            estadio: 'Gran Parque Central',
            apodo: 'Gran Parque Central',
            capacidadNum: 34000,
            capacidadTexto: '34.000 esp.',
            escudoFile: 'nacional_uy.webp',
            borderColor: '#003da5',
            videoPath: "E:\\Google earth studio\\Uruguay\\Gran Parque Central_Nacional.mp4",
            esGanador: false
        },
        copy: `🥊 DUELO DE CAPACIDAD: ¿PEÑAROL O NACIONAL? 🇺🇾🏟️🔥
El histórico Clásico del Fútbol Uruguayo desde el aire: el Estadio Campeón del Siglo frente al legendario Gran Parque Central. ¿Cuál de los dos templos de Montevideo tiene mayor capacidad oficial? 😱

👉 ¿Acertaste antes de la cuenta regresiva o pensabas que era al revés? Dejá tu respuesta en comentarios 👇
🎮 Poné a prueba cuánto sabés de estadios gratis en el link del perfil: estadiosvirtuales.com

#Penarol #Nacional #ClasicoUruguayo #CampeonDelSiglo #GranParqueCentral #FutbolUruguayo #Uruguay #Estadios #EstadiosVirtuales`
    }
};

// ==========================================
// 1. GENERADOR DE AUDIO PROCEDURAL (20s)
// ==========================================
function generarAudioProcedural(duracionSeg = 20.0, sampleRate = 44100) {
    const totalSamples = Math.floor(duracionSeg * sampleRate);
    const dataSize = totalSamples * 2;
    const buffer = Buffer.alloc(44 + dataSize);

    buffer.write('RIFF', 0);
    buffer.writeUInt32LE(36 + dataSize, 4);
    buffer.write('WAVE', 8);
    buffer.write('fmt ', 12);
    buffer.writeUInt32LE(16, 16);
    buffer.writeUInt16LE(1, 20); // PCM
    buffer.writeUInt16LE(1, 22); // Mono
    buffer.writeUInt32LE(sampleRate, 24);
    buffer.writeUInt32LE(sampleRate * 2, 28);
    buffer.writeUInt16LE(2, 32);
    buffer.writeUInt16LE(16, 34);
    buffer.write('data', 36);
    buffer.writeUInt32LE(dataSize, 40);

    const samples = new Float32Array(totalSamples);

    function addTone(startSec, durSec, freq, volume = 0.35, decay = 3) {
        const start = Math.floor(startSec * sampleRate);
        const count = Math.floor(durSec * sampleRate);
        for (let i = 0; i < count && start + i < totalSamples; i++) {
            const t = i / sampleRate;
            const env = Math.exp(-decay * (i / count));
            samples[start + i] += Math.sin(2 * Math.PI * freq * t) * env * volume;
        }
    }

    function addWhoosh(startSec, durSec = 0.5, volume = 0.3) {
        const start = Math.floor(startSec * sampleRate);
        const count = Math.floor(durSec * sampleRate);
        for (let i = 0; i < count && start + i < totalSamples; i++) {
            const t = i / count;
            const env = Math.sin(Math.PI * t);
            samples[start + i] += (Math.random() * 2 - 1) * env * volume;
        }
    }

    function addBellDing(startSec, freq = 987.77) {
        addTone(startSec, 1.2, freq, 0.35, 4);
        addTone(startSec + 0.03, 1.0, freq * 1.5, 0.2, 5);
    }

    function addTick(startSec) {
        addTone(startSec, 0.06, 1200, 0.35, 25);
    }

    // 0.2s: Eliminado el whoosh inicial seco por pedido del usuario
    // addWhoosh(0.2, 0.8, 0.4);
    // 1.0s: Campana de inicio
    addBellDing(1.0, 784);

    // 11s, 12s, 13s: Cuenta regresiva
    addTick(11.0);
    addTick(12.0);
    addTick(13.0);

    // 14.0s: Revelación (campana limpia sin whoosh)
    // addWhoosh(13.8, 0.5, 0.4);
    addBellDing(14.0, 1046.5);

    // 14.1s: Fanfarria de victoria
    [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
        addTone(14.1 + idx * 0.07, 3.0, freq, 0.35, 1.8);
    });

    // Eliminados whooshes de ambiente al final
    // for (let i = 0; i < 5; i++) {
    //     addWhoosh(14.5 + i * 1.1, 1.6, 0.25);
    // }

    for (let i = 0; i < totalSamples; i++) {
        const clamped = Math.max(-1.0, Math.min(1.0, samples[i]));
        buffer.writeInt16LE(Math.floor(clamped * 32767), 44 + i * 2);
    }

    return buffer;
}

// ==========================================
// 2. GENERADOR DE OVERLAYS (PUPPETEER)
// ==========================================
async function generarOverlaysGraficos(duelo, assetsDir) {
    console.log(`🎨 Generando overlays para: ${duelo.slug}...`);

    const browser = await puppeteer.launch({
        executablePath: chromePath,
        headless: 'new',
        args: ['--no-sandbox', '--disable-web-security']
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });

    const escudo1Base64 = 'data:image/webp;base64,' + fs.readFileSync(path.join(__dirname, '..', 'escudos', duelo.team1.escudoFile)).toString('base64');
    const escudo2Base64 = 'data:image/webp;base64,' + fs.readFileSync(path.join(__dirname, '..', 'escudos', duelo.team2.escudoFile)).toString('base64');
    const logoEv = 'data:image/webp;base64,' + fs.readFileSync(path.join(__dirname, '..', 'escudos', 'Logo.webp')).toString('base64');

    function getBaseHTML(contenidoCentro) {
        return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
                body { background: transparent; width: 1080px; height: 1920px; position: relative; overflow: hidden; }

                #header-box {
                    position: absolute;
                    top: 45px;
                    left: 50px;
                    width: 980px;
                    background: linear-gradient(135deg, rgba(14, 26, 42, 0.94) 0%, rgba(8, 14, 24, 0.98) 100%);
                    border: 2px solid rgba(0, 230, 118, 0.5);
                    border-top: 3px solid rgba(0, 255, 119, 0.9);
                    border-radius: 28px;
                    padding: 16px 20px;
                    text-align: center;
                    box-shadow: 0 16px 45px rgba(0, 0, 0, 0.85), 0 0 30px rgba(0, 230, 118, 0.25);
                }
                .header-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    background: rgba(0, 230, 118, 0.14);
                    border: 1.5px solid rgba(0, 230, 118, 0.7);
                    color: #00ff77;
                    font-size: 19px;
                    font-weight: 900;
                    text-transform: uppercase;
                    letter-spacing: 2px;
                    padding: 5px 18px;
                    border-radius: 30px;
                    margin-bottom: 6px;
                }
                .header-title {
                    color: #ffffff;
                    font-size: 46px;
                    font-weight: 900;
                    letter-spacing: -0.5px;
                    line-height: 1.1;
                    margin-bottom: 4px;
                }
                .header-sub {
                    color: #ffd700;
                    font-size: 24px;
                    font-weight: 700;
                }

                .club-pill {
                    position: absolute;
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    background: linear-gradient(135deg, rgba(11, 19, 32, 0.92) 0%, rgba(5, 10, 18, 0.96) 100%);
                    border: 2px solid rgba(255, 255, 255, 0.18);
                    border-radius: 22px;
                    padding: 12px 24px;
                    box-shadow: 0 12px 30px rgba(0,0,0,0.8);
                }
                .club-pill.team1 {
                    top: 220px;
                    left: 50px;
                    border-left: 6px solid ${duelo.team1.borderColor};
                }
                .club-pill.team2 {
                    top: 1100px;
                    left: 50px;
                    border-left: 6px solid ${duelo.team2.borderColor};
                }
                .club-logo {
                    width: 65px;
                    height: 65px;
                    object-fit: contain;
                    filter: drop-shadow(0 4px 10px rgba(0,0,0,0.6));
                }
                .club-info-name {
                    color: #ffffff;
                    font-size: 32px;
                    font-weight: 900;
                    line-height: 1.1;
                }
                .club-info-stadium {
                    color: #94a3b8;
                    font-size: 20px;
                    font-weight: 700;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                }
            </style>
        </head>
        <body>
            <div id="header-box">
                <div class="header-badge">${duelo.tituloBadge}</div>
                <div class="header-title">${duelo.pregunta}</div>
                <div class="header-sub">${duelo.subtitulo}</div>
            </div>

            <div class="club-pill team1">
                <img src="${escudo1Base64}" class="club-logo">
                <div>
                    <div class="club-info-name">${duelo.team1.nombre}</div>
                    <div class="club-info-stadium">${duelo.team1.estadio}</div>
                </div>
            </div>

            <div class="club-pill team2">
                <img src="${escudo2Base64}" class="club-logo">
                <div>
                    <div class="club-info-name">${duelo.team2.nombre}</div>
                    <div class="club-info-stadium">${duelo.team2.estadio}</div>
                </div>
            </div>

            ${contenidoCentro}
        </body>
        </html>
        `;
    }

    // 1. Overlay Votación
    const htmlVotacion = getBaseHTML(`
        <div style="position:absolute; top:915px; left:50px; width:980px; display:flex; align-items:center; justify-content:center; gap:20px;">
            <div style="flex:1; height:3px; background:linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent);"></div>
            <div style="background:linear-gradient(135deg, #ffd700 0%, #ff8800 100%); color:#0b111e; width:90px; height:90px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:38px; font-weight:900; border:4px solid #ffffff; box-shadow:0 0 30px rgba(255,190,0,0.6);">VS</div>
            <div style="flex:1; height:3px; background:linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent);"></div>
            <div style="position:absolute; top:-50px; background:rgba(0,0,0,0.85); border:1.5px solid rgba(255,215,0,0.7); border-radius:20px; padding:6px 20px; color:#ffffff; font-size:19px; font-weight:800; letter-spacing:1px; text-transform:uppercase;">${duelo.subtituloVotacion}</div>
        </div>
    `);
    await page.setContent(htmlVotacion, { timeout: 5000 });
    await page.screenshot({ path: path.join(assetsDir, 'overlay_votacion.png'), omitBackground: true });

    // 2. Cuenta regresiva 3, 2, 1
    for (const num of [3, 2, 1]) {
        const htmlCount = getBaseHTML(`
            <div style="position:absolute; top:890px; left:50%; transform:translateX(-50%); width:140px; height:140px; border-radius:50%; background:radial-gradient(circle, #ff3344 0%, #aa0011 100%); border:5px solid #ffffff; display:flex; align-items:center; justify-content:center; font-size:80px; font-weight:900; color:#ffffff; box-shadow:0 0 45px rgba(255,51,68,0.9);">${num}</div>
        `);
        await page.setContent(htmlCount, { timeout: 5000 });
        await page.screenshot({ path: path.join(assetsDir, `overlay_count_${num}.png`), omitBackground: true });
    }

    // 3. Revelación de resultados (renderizado condicional según cuál es el ganador)
    const t1IsWinner = duelo.team1.esGanador;
    const cardTop1 = `
        <div style="position:absolute; top:790px; left:50px; width:980px; background:${t1IsWinner ? 'linear-gradient(135deg, rgba(0, 230, 118, 0.96) 0%, rgba(0, 180, 80, 0.98) 100%)' : 'linear-gradient(135deg, rgba(17, 24, 39, 0.95) 0%, rgba(10, 15, 26, 0.98) 100%)'}; border:${t1IsWinner ? '3px solid #ffffff' : '2px solid rgba(255, 255, 255, 0.25)'}; border-radius:24px; padding:16px 28px; display:flex; align-items:center; justify-content:space-between; box-shadow:0 16px 40px rgba(0,0,0,0.8)${t1IsWinner ? ', 0 0 35px rgba(0, 230, 118, 0.5)' : ''};">
            <div style="display:flex; align-items:center; gap:16px; color:${t1IsWinner ? '#04160a' : '#ffffff'};">
                <img src="${escudo1Base64}" style="width:60px;height:60px;object-fit:contain;">
                <div>
                    ${t1IsWinner ? '<div style="background:#04160a; color:#00ff77; font-size:16px; font-weight:900; padding:4px 12px; border-radius:12px; text-transform:uppercase; letter-spacing:1.5px; display:inline-block;">🏆 GANADOR</div>' : ''}
                    <div style="font-size:34px; font-weight:900;">${duelo.team1.nombre}</div>
                </div>
            </div>
            <div style="font-size:46px; font-weight:900; color:${t1IsWinner ? '#04160a' : '#cbd5e1'}; letter-spacing:-0.5px;">${duelo.team1.capacidadTexto}</div>
        </div>
    `;

    const cardBottom2 = `
        <div style="position:absolute; top:1045px; left:50px; width:980px; background:${!t1IsWinner ? 'linear-gradient(135deg, rgba(0, 230, 118, 0.96) 0%, rgba(0, 180, 80, 0.98) 100%)' : 'linear-gradient(135deg, rgba(17, 24, 39, 0.95) 0%, rgba(10, 15, 26, 0.98) 100%)'}; border:${!t1IsWinner ? '3px solid #ffffff' : '2px solid rgba(255, 255, 255, 0.25)'}; border-radius:24px; padding:16px 28px; display:flex; align-items:center; justify-content:space-between; box-shadow:0 16px 40px rgba(0,0,0,0.8)${!t1IsWinner ? ', 0 0 35px rgba(0, 230, 118, 0.5)' : ''};">
            <div style="display:flex; align-items:center; gap:16px; color:${!t1IsWinner ? '#04160a' : '#ffffff'};">
                <img src="${escudo2Base64}" style="width:60px;height:60px;object-fit:contain;">
                <div>
                    ${!t1IsWinner ? '<div style="background:#04160a; color:#00ff77; font-size:16px; font-weight:900; padding:4px 12px; border-radius:12px; text-transform:uppercase; letter-spacing:1.5px; display:inline-block;">🏆 GANADOR</div>' : ''}
                    <div style="font-size:34px; font-weight:900;">${duelo.team2.nombre}</div>
                </div>
            </div>
            <div style="font-size:46px; font-weight:900; color:${!t1IsWinner ? '#04160a' : '#cbd5e1'}; letter-spacing:-0.5px;">${duelo.team2.capacidadTexto}</div>
        </div>
    `;

    const htmlRevelacion = getBaseHTML(`
        <style>.club-pill.team2 { display: none !important; }</style>
        ${cardTop1}
        <div style="position:absolute; top:925px; left:50%; transform:translateX(-50%); background:linear-gradient(135deg, #ffd700 0%, #ff9900 100%); color:#04160a; padding:12px 30px; border-radius:30px; font-size:26px; font-weight:900; border:3px solid #ffffff; box-shadow:0 10px 30px rgba(255,180,0,0.6); white-space:nowrap; text-transform:uppercase; letter-spacing:0.5px;">${duelo.bannerDiferencia}</div>
        ${cardBottom2}

        <!-- CTA ELEVADO (bottom: 240px) -->
        <div style="position:absolute; bottom:240px; left:50px; width:980px; background:linear-gradient(135deg, #00e676 0%, #00b0ff 100%); border-radius:24px; padding:18px 24px; display:flex; align-items:center; justify-content:center; gap:14px; box-shadow:0 16px 40px rgba(0,0,0,0.8), 0 0 30px rgba(0, 230, 118, 0.45); border:2px solid #ffffff;">
            <img src="${logoEv}" style="width:48px; height:48px; border-radius:10px;">
            <span style="color:#04160a; font-size:27px; font-weight:900; letter-spacing:-0.3px;">Desafiá tu conocimiento en estadiosvirtuales.com</span>
        </div>

        <!-- SEGUINOS SUB-PILL (bottom: 165px) -->
        <div style="position:absolute; bottom:165px; left:50%; transform:translateX(-50%); display:flex; align-items:center; gap:8px; background:rgba(9, 14, 23, 0.9); border:1.5px solid #ffd700; padding:8px 24px; border-radius:20px; color:#ffd700; font-size:20px; font-weight:800; box-shadow:0 8px 25px rgba(0,0,0,0.85); white-space:nowrap; letter-spacing:0.5px;">
            <span>🔔 Seguinos para no perderte el próximo duelo ⚽</span>
        </div>
    `);

    await page.setContent(htmlRevelacion, { timeout: 5000 });
    await page.screenshot({ path: path.join(assetsDir, 'overlay_revelacion.png'), omitBackground: true });

    await browser.close();
    console.log('✅ Overlays generados exitosamente.');
}

// ==========================================
// 3. GENERADOR DE PORTADA (SAFE ZONE TIKTOK)
// ==========================================
async function generarPortada(duelo, outFolder, bgFramePath) {
    console.log(`🎨 Generando portada para ${duelo.slug}...`);
    const browser = await puppeteer.launch({
        executablePath: chromePath,
        headless: 'new',
        args: ['--no-sandbox', '--disable-web-security']
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });

    let bgBase64 = '';
    if (fs.existsSync(bgFramePath)) {
        bgBase64 = 'data:image/jpeg;base64,' + fs.readFileSync(bgFramePath).toString('base64');
    }

    const escudo1Base64 = 'data:image/webp;base64,' + fs.readFileSync(path.join(__dirname, '..', 'escudos', duelo.team1.escudoFile)).toString('base64');
    const escudo2Base64 = 'data:image/webp;base64,' + fs.readFileSync(path.join(__dirname, '..', 'escudos', duelo.team2.escudoFile)).toString('base64');
    const logoEv = 'data:image/webp;base64,' + fs.readFileSync(path.join(__dirname, '..', 'escudos', 'Logo.webp')).toString('base64');

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <style>
            * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
            body { width: 1080px; height: 1920px; overflow: hidden; position: relative; background: #090e17; }
            .bg-drone { position: absolute; inset: 0; background-image: url('${bgBase64}'); background-size: cover; background-position: center; filter: brightness(0.60) contrast(1.15); }
            .vignette { position: absolute; inset: 0; background: radial-gradient(circle at center, rgba(9, 14, 23, 0.25) 0%, rgba(9, 14, 23, 0.85) 75%, rgba(9, 14, 23, 0.98) 100%), linear-gradient(180deg, rgba(9, 14, 23, 0.92) 0%, transparent 25%, transparent 75%, rgba(9, 14, 23, 0.95) 100%); }
            .safe-zone { position: absolute; top: 260px; left: 50px; right: 50px; bottom: 260px; display: flex; flex-direction: column; align-items: center; justify-content: space-between; text-align: center; z-index: 10; }
            .brand-badge { display: inline-flex; align-items: center; gap: 10px; background: linear-gradient(135deg, rgba(14, 26, 42, 0.96) 0%, rgba(8, 14, 24, 0.98) 100%); border: 2px solid rgba(0, 230, 118, 0.6); border-top: 2.5px solid rgba(110, 255, 180, 0.9); border-radius: 35px; color: #00ff77; font-size: 24px; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; padding: 10px 30px; box-shadow: 0 10px 30px rgba(0,0,0,0.8), 0 0 20px rgba(0, 230, 118, 0.35); }
            .main-box { display: flex; flex-direction: column; align-items: center; gap: 16px; width: 100%; }
            .hook-pill { background: rgba(255, 215, 0, 0.15); border: 2px solid #ffd700; color: #ffd700; font-size: 24px; font-weight: 900; letter-spacing: 1.5px; padding: 8px 24px; border-radius: 20px; box-shadow: 0 0 20px rgba(255, 215, 0, 0.3); text-transform: uppercase; }
            .main-title { color: #ffffff; font-size: 68px; font-weight: 900; line-height: 1.1; letter-spacing: -1px; text-shadow: 0 4px 25px rgba(0,0,0,0.9), 0 0 35px rgba(0, 230, 118, 0.4); text-transform: uppercase; }
            .sub-title { color: #cbd5e1; font-size: 26px; font-weight: 700; }
            .duel-row { display: flex; align-items: center; justify-content: center; gap: 20px; width: 100%; margin: 20px 0; }
            .team-card { flex: 1; max-width: 420px; background: linear-gradient(135deg, rgba(17, 24, 39, 0.94) 0%, rgba(10, 15, 26, 0.98) 100%); border: 2px solid rgba(255, 255, 255, 0.2); border-radius: 24px; padding: 20px; display: flex; flex-direction: column; align-items: center; gap: 12px; box-shadow: 0 16px 40px rgba(0,0,0,0.8); }
            .team-card.t1 { border-top: 6px solid ${duelo.team1.borderColor}; }
            .team-card.t2 { border-top: 6px solid ${duelo.team2.borderColor}; }
            .team-logo { width: 110px; height: 110px; object-fit: contain; filter: drop-shadow(0 6px 15px rgba(0,0,0,0.7)); }
            .team-name { color: #ffffff; font-size: 30px; font-weight: 900; }
            .stadium-name { color: #94a3b8; font-size: 19px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; }
            .vs-circle { width: 85px; height: 85px; border-radius: 50%; background: linear-gradient(135deg, #ffd700 0%, #ff8800 100%); color: #0b111e; display: flex; align-items: center; justify-content: center; font-size: 38px; font-weight: 900; border: 4px solid #ffffff; box-shadow: 0 0 35px rgba(255, 190, 0, 0.7); flex-shrink: 0; }
            .footer-pill { display: inline-flex; align-items: center; gap: 12px; background: linear-gradient(135deg, #00e676 0%, #00b0ff 100%); color: #04160a; font-size: 24px; font-weight: 900; padding: 14px 34px; border-radius: 30px; border: 2px solid #ffffff; box-shadow: 0 12px 30px rgba(0,0,0,0.7), 0 0 25px rgba(0, 230, 118, 0.5); }
        </style>
    </head>
    <body>
        <div class="bg-drone"></div>
        <div class="vignette"></div>
        <div class="safe-zone">
            <div class="brand-badge">${duelo.tituloBadge}</div>
            <div class="main-box">
                <div class="hook-pill">¿Cuál tiene más capacidad?</div>
                <div class="main-title">${duelo.team1.nombre}<br><span style="color:#ffd700;">VS</span><br>${duelo.team2.nombre}</div>
                <div class="sub-title">${duelo.subtitulo}</div>
            </div>
            <div class="duel-row">
                <div class="team-card t1">
                    <img src="${escudo1Base64}" class="team-logo">
                    <div class="team-name">${duelo.team1.nombre}</div>
                    <div class="stadium-name">${duelo.team1.estadio}</div>
                </div>
                <div class="vs-circle">VS</div>
                <div class="team-card t2">
                    <img src="${escudo2Base64}" class="team-logo">
                    <div class="team-name">${duelo.team2.nombre}</div>
                    <div class="stadium-name">${duelo.team2.estadio}</div>
                </div>
            </div>
            <div class="footer-pill">
                <img src="${logoEv}" style="width:36px; height:36px; border-radius:8px;">
                <span>VOTÁ EN COMENTARIOS 🗳️</span>
            </div>
        </div>
    </body>
    </html>
    `;

    await page.setContent(html, { timeout: 8000 });
    const portadaPath = path.join(outFolder, duelo.portadaFileName);
    await page.screenshot({ path: portadaPath, type: 'jpeg', quality: 95 });
    await browser.close();
    console.log(`✅ Portada guardada: ${portadaPath}`);
}

// ==========================================
// 4. RENDERIZAR VIDEO FINAL
// ==========================================
async function renderizarDuelo(dueloKey) {
    const duelo = CONFIG_DUELOS[dueloKey];
    if (!duelo) {
        console.error(`❌ Duelo no encontrado: ${dueloKey}`);
        return;
    }

    console.log(`\n🥊 ========================================================`);
    console.log(`🥊 INICIANDO PRODUCCIÓN: ${duelo.slug}`);
    console.log(`🥊 ========================================================\n`);

    const outFolder = duelo.pais 
        ? path.join(BASE_OUTPUT_DIR, duelo.pais, duelo.slug)
        : path.join(BASE_OUTPUT_DIR, duelo.slug);
    if (!fs.existsSync(outFolder)) fs.mkdirSync(outFolder, { recursive: true });

    // Carpeta temporal de assets
    const assetsDir = path.join(__dirname, `assets_${dueloKey}`);
    if (!fs.existsSync(assetsDir)) fs.mkdirSync(assetsDir, { recursive: true });

    // 1. Guardar texto y copy
    fs.writeFileSync(path.join(outFolder, 'TEXTOS_PUBLICACION.txt'), duelo.copy, 'utf8');
    console.log('✅ Archivo TEXTOS_PUBLICACION.txt guardado.');

    // 2. Extraer frame de fondo para la portada
    const crop1 = duelo.team1.customCrop || 'scale=1080:960:force_original_aspect_ratio=increase,crop=1080:960';
    const crop2 = duelo.team2.customCrop || 'scale=1080:960:force_original_aspect_ratio=increase,crop=1080:960';

    const bgFramePath = path.join(assetsDir, 'raw_bg_frame.jpg');
    await new Promise((resolve) => {
        const p = spawn('ffmpeg', [
            '-y',
            '-ss', '00:00:03',
            '-i', duelo.team1.videoPath,
            '-ss', '00:00:03',
            '-i', duelo.team2.videoPath,
            '-filter_complex', `[0:v]${crop1}[t];[1:v]${crop2}[b];[t][b]vstack=inputs=2[outv]`,
            '-map', '[outv]',
            '-vframes', '1',
            '-q:v', '2',
            bgFramePath
        ]);
        p.on('close', resolve);
    });

    // 3. Generar Portada de alta calidad
    await generarPortada(duelo, outFolder, bgFramePath);

    // 4. Generar Overlays transparentes
    await generarOverlaysGraficos(duelo, assetsDir);

    // 5. Generar Audio procedural de 20s
    const audioPath = path.join(assetsDir, 'audio_vs.wav');
    fs.writeFileSync(audioPath, generarAudioProcedural(20.0));

    // 6. Ensamble con FFMPEG
    const videoOutPath = path.join(outFolder, duelo.videoFileName);
    const filterComplex = [
        `[0:v]${crop1}[top]`,
        `[1:v]${crop2}[bot]`,
        `[top][bot]vstack=inputs=2[stacked]`,
        `[stacked]drawbox=x=0:y=956:w=1080:h=8:color=0x00e676@0.9:t=fill[base]`,
        `[base][3:v]overlay=0:0:enable='between(t,0,11.0)'[v1]`,
        `[v1][4:v]overlay=0:0:enable='between(t,11.0,12.0)'[v2]`,
        `[v2][5:v]overlay=0:0:enable='between(t,12.0,13.0)'[v3]`,
        `[v3][6:v]overlay=0:0:enable='between(t,13.0,14.0)'[v4]`,
        `[v4][7:v]overlay=0:0:enable='between(t,14.0,20.0)'[outv]`
    ].join(';');

    const ffmpegArgs = [
        '-y',
        '-t', '20',
        '-i', duelo.team1.videoPath,                                     // 0:v
        '-i', duelo.team2.videoPath,                                     // 1:v
        '-i', audioPath,                                                 // 2:a
        '-i', path.join(assetsDir, 'overlay_votacion.png'),              // 3:v
        '-i', path.join(assetsDir, 'overlay_count_3.png'),               // 4:v
        '-i', path.join(assetsDir, 'overlay_count_2.png'),               // 5:v
        '-i', path.join(assetsDir, 'overlay_count_1.png'),               // 6:v
        '-i', path.join(assetsDir, 'overlay_revelacion.png'),            // 7:v
        '-filter_complex', filterComplex,
        '-map', '[outv]',
        '-map', '2:a',
        '-c:v', 'libx264',
        '-preset', 'veryfast',
        '-crf', '18',
        '-pix_fmt', 'yuv420p',
        '-c:a', 'aac',
        '-b:a', '192k',
        '-shortest',
        '-movflags', '+faststart',
        videoOutPath
    ];

    console.log(`🎬 Renderizando video 1080x1920 con FFmpeg: ${videoOutPath}...`);
    await new Promise((resolve, reject) => {
        const ff = spawn('ffmpeg', ffmpegArgs);
        ff.stderr.on('data', (d) => {
            const msg = d.toString();
            const timeMatch = msg.match(/time=(\d{2}:\d{2}:\d{2}\.\d{2})/);
            if (timeMatch) {
                process.stdout.write(`⏱️ Progreso: ${timeMatch[1]} / 00:00:20.00\r`);
            }
        });
        ff.on('close', (code) => {
            if (code === 0) {
                console.log(`\n🎉 ¡VIDEO FINALIZADO CON ÉXITO! -> ${videoOutPath}`);
                resolve();
            } else {
                reject(new Error(`FFmpeg falló con código: ${code}`));
            }
        });
    });

    // Limpieza de assets temporales
    try {
        fs.rmSync(assetsDir, { recursive: true, force: true });
    } catch (_) {}
}

// ==========================================
// EJECUCIÓN CLI
// ==========================================
async function main() {
    const target = process.argv[2] || 'bloque1';
    const ESPANA_NUEVOS_KEYS = [
        'athletic-sociedad',
        'barcelona-espanyol',
        'valencia-levante',
        'oviedo-sporting',
        'atletico-barcelona',
        'valencia-villarreal',
        'getafe-leganes'
    ];
    const INGLATERRA_NUEVOS_KEYS = [
        'liverpool-everton',
        'arsenal-chelsea',
        'chelsea-tottenham',
        'mancity-liverpool',
        'newcastle-sunderland',
        'westham-tottenham',
        'astonvilla-wolves'
    ];
    const ITALIA_NUEVOS_KEYS = [
        'juventus-torino',
        'roma-napoli',
        'milan-juventus',
        'sansiro-olimpico',
        'napoli-juventus',
        'fiorentina-bologna'
    ];
    const EURO_KEYS = [
        ...ESPANA_NUEVOS_KEYS,
        ...INGLATERRA_NUEVOS_KEYS,
        ...ITALIA_NUEVOS_KEYS
    ];
    const BRASIL_KEYS = [
        'flamengo-vasco',
        'flamengo-botafogo',
        'botafogo-vasco',
        'maracana-morumbi',
        'saopaulo-corinthians',
        'bahia-vitoria',
        'paranaense-coritiba'
    ];
    const PREMIER_KEYS = ['man-united-man-city', 'tottenham-arsenal', 'man-united-liverpool'];
    const TOP5_KEYS = ['river-maracana', 'madrid-barca', 'corinthians-palmeiras', 'betis-sevilla', 'madrid-atleti'];
    const NUEVOS_INTERNACIONALES_KEYS = [
        'dortmund-bayern',
        'inter-juve',
        'marsella-psg',
        'america-chivas',
        'nacional-colocolo'
    ];
    const ARG_KEYS = [
        'river-boca',
        'casla-huracan',
        'velez-sanlorenzo',
        'argentinos-platense',
        'central-newells',
        'lanus-banfield',
        'sanmartin-atletico-tucuman',
        'colon-union',
        'allboys-atlanta'
    ];

    if (target === 'espana' || target === 'esp' || target === 'lote-espana') {
        console.log(`🚀 INICIANDO PRODUCCIÓN DE DUELOS ESPAÑA (${ESPANA_NUEVOS_KEYS.length} videos)...\n`);
        for (let i = 0; i < ESPANA_NUEVOS_KEYS.length; i++) {
            console.log(`\n========================================================`);
            console.log(`🥊 [${i + 1}/${ESPANA_NUEVOS_KEYS.length}] PROCESANDO DUELO: ${ESPANA_NUEVOS_KEYS[i]}`);
            console.log(`========================================================`);
            await renderizarDuelo(ESPANA_NUEVOS_KEYS[i]);
        }
        console.log(`\n🎉 ¡LOTE ESPAÑA FINALIZADO CON ÉXITO!`);
    } else if (target === 'inglaterra' || target === 'eng' || target === 'lote-inglaterra') {
        console.log(`🚀 INICIANDO PRODUCCIÓN DE DUELOS INGLATERRA (${INGLATERRA_NUEVOS_KEYS.length} videos)...\n`);
        for (let i = 0; i < INGLATERRA_NUEVOS_KEYS.length; i++) {
            console.log(`\n========================================================`);
            console.log(`🥊 [${i + 1}/${INGLATERRA_NUEVOS_KEYS.length}] PROCESANDO DUELO: ${INGLATERRA_NUEVOS_KEYS[i]}`);
            console.log(`========================================================`);
            await renderizarDuelo(INGLATERRA_NUEVOS_KEYS[i]);
        }
        console.log(`\n🎉 ¡LOTE INGLATERRA FINALIZADO CON ÉXITO!`);
    } else if (target === 'italia' || target === 'ita' || target === 'lote-italia') {
        console.log(`🚀 INICIANDO PRODUCCIÓN DE DUELOS ITALIA (${ITALIA_NUEVOS_KEYS.length} videos)...\n`);
        for (let i = 0; i < ITALIA_NUEVOS_KEYS.length; i++) {
            console.log(`\n========================================================`);
            console.log(`🥊 [${i + 1}/${ITALIA_NUEVOS_KEYS.length}] PROCESANDO DUELO: ${ITALIA_NUEVOS_KEYS[i]}`);
            console.log(`========================================================`);
            await renderizarDuelo(ITALIA_NUEVOS_KEYS[i]);
        }
        console.log(`\n🎉 ¡LOTE ITALIA FINALIZADO CON ÉXITO!`);
    } else if (target === 'euro' || target === 'europa' || target === 'todos-euro') {
        console.log(`🚀 INICIANDO PRODUCCIÓN DE DUELOS EUROPA (${EURO_KEYS.length} videos)...\n`);
        for (let i = 0; i < EURO_KEYS.length; i++) {
            console.log(`\n========================================================`);
            console.log(`🥊 [${i + 1}/${EURO_KEYS.length}] PROCESANDO DUELO: ${EURO_KEYS[i]}`);
            console.log(`========================================================`);
            await renderizarDuelo(EURO_KEYS[i]);
        }
        console.log(`\n🎉 ¡LOTE EUROPA (20 VIDEOS) FINALIZADO CON ÉXITO!`);
    } else if (target === 'brasil' || target === 'bra' || target === 'lote-brasil') {
        console.log(`🚀 INICIANDO PRODUCCIÓN DE DUELOS BRASIL (${BRASIL_KEYS.length} videos)...\n`);
        for (let i = 0; i < BRASIL_KEYS.length; i++) {
            console.log(`\n========================================================`);
            console.log(`🥊 [${i + 1}/${BRASIL_KEYS.length}] PROCESANDO DUELO: ${BRASIL_KEYS[i]}`);
            console.log(`========================================================`);
            await renderizarDuelo(BRASIL_KEYS[i]);
        }
        console.log(`\n🎉 ¡LOTE BRASIL FINALIZADO CON ÉXITO!`);
    } else if (target === 'argentina' || target === 'arg' || target === 'lote-argentina') {
        console.log(`🚀 INICIANDO PRODUCCIÓN DE DUELOS ARGENTINA (${ARG_KEYS.length} videos)...\n`);
        for (let i = 0; i < ARG_KEYS.length; i++) {
            console.log(`\n========================================================`);
            console.log(`🥊 [${i + 1}/${ARG_KEYS.length}] PROCESANDO DUELO: ${ARG_KEYS[i]}`);
            console.log(`========================================================`);
            await renderizarDuelo(ARG_KEYS[i]);
        }
        console.log(`\n🎉 ¡LOTE ARGENTINA FINALIZADO CON ÉXITO!`);
    } else if (target === 'bloque1' || target === 'premier' || target === 'lote-premier') {
        console.log(`🚀 INICIANDO PRODUCCIÓN DE BLOQUE 1: DUELOS PREMIER LEAGUE (${PREMIER_KEYS.length} videos)...\n`);
        for (let i = 0; i < PREMIER_KEYS.length; i++) {
            console.log(`\n========================================================`);
            console.log(`🥊 [${i + 1}/${PREMIER_KEYS.length}] PROCESANDO DUELO: ${PREMIER_KEYS[i]}`);
            console.log(`========================================================`);
            await renderizarDuelo(PREMIER_KEYS[i]);
        }
        console.log(`\n🎉 ¡LOTE BLOQUE 1 PREMIER LEAGUE FINALIZADO CON ÉXITO!`);
    } else if (target === 'nuevos' || target === 'internacionales' || target === 'lote-internacional') {
        console.log(`🚀 INICIANDO PRODUCCIÓN DE NUEVOS DUELOS INTERNACIONALES (${NUEVOS_INTERNACIONALES_KEYS.length} videos)...\n`);
        for (let i = 0; i < NUEVOS_INTERNACIONALES_KEYS.length; i++) {
            console.log(`\n========================================================`);
            console.log(`🥊 [${i + 1}/${NUEVOS_INTERNACIONALES_KEYS.length}] PROCESANDO DUELO: ${NUEVOS_INTERNACIONALES_KEYS[i]}`);
            console.log(`========================================================`);
            await renderizarDuelo(NUEVOS_INTERNACIONALES_KEYS[i]);
        }
        console.log(`\n🎉 ¡LOTE DE DUELOS INTERNACIONALES FINALIZADO CON ÉXITO!`);
    } else if (target === 'lote-top5') {
        console.log(`🚀 INICIANDO PRODUCCIÓN DE LOTE TOP 5 DUELOS DE CAPACIDAD (${TOP5_KEYS.length} videos)...\n`);
        for (let i = 0; i < TOP5_KEYS.length; i++) {
            console.log(`\n========================================================`);
            console.log(`🥊 [${i + 1}/${TOP5_KEYS.length}] PROCESANDO DUELO: ${TOP5_KEYS[i]}`);
            console.log(`========================================================`);
            await renderizarDuelo(TOP5_KEYS[i]);
        }
        console.log(`\n🎉 ¡LOTE TOP 5 DUELOS DE CAPACIDAD FINALIZADO CON ÉXITO!`);
    } else if (target === 'all') {
        const allKeys = Object.keys(CONFIG_DUELOS);
        for (let i = 0; i < allKeys.length; i++) {
            await renderizarDuelo(allKeys[i]);
        }
    } else {
        await renderizarDuelo(target);
    }
}

if (require.main === module) {
    main().catch(console.error);
}
module.exports = { renderizarDuelo, CONFIG_DUELOS };
