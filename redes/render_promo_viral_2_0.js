const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

console.log('🚀 ====================================================================');
console.log('🚀 ESTADIOS VIRTUALES 2.0 · MOTOR PROMO VIRAL TIKTOK (ANTI-FUGA 9:16)');
console.log('🚀 30.0s · 1080x1920 · 30 FPS · AUDIO ESTUDIO + VERSIÓN SIN AUDIO');
console.log('🚀 ====================================================================\n');

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ROOT_DIR = path.join(__dirname, '..');
const ESCUDOS_DIR = path.join(ROOT_DIR, 'escudos');

const OUTPUT_DIR = fs.existsSync("E:\\Google earth studio\\videos para mostrar")
    ? "E:\\Google earth studio\\videos para mostrar\\PROMOS 2.0\\PROMO-01-DEVLOG-VICIOSO"
    : path.join(ROOT_DIR, 'videos_output', 'PROMOS 2.0', 'PROMO-01-DEVLOG-VICIOSO');

const VIDEO_MONUMENTAL = "E:\\Google earth studio\\Argentina\\Subidos\\A\\Monumental(listo)\\Nuevo\\Estadio Mas Monumental_River Plate.mp4";
const VIDEO_ETIHAD     = "E:\\Google earth studio\\Inglaterra\\Bloque A\\Etihad Stadium_ Manchester City.mp4";
const VIDEO_CAMP_NOU   = "E:\\Google earth studio\\España\\Spotify Camp Nou_ Barcelona.mp4";

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const DURATION = 30.0;
const TOTAL_FRAMES = Math.round(DURATION * FPS); // 900 frames

function loadBase64(filePath) {
    try {
        if (!fs.existsSync(filePath)) return '';
        const ext = path.extname(filePath).toLowerCase();
        const mime = ext === '.png' ? 'image/png'
            : (ext === '.jpg' || ext === '.jpeg') ? 'image/jpeg'
            : 'image/webp';
        return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
    } catch (_) {
        return '';
    }
}

function runFFmpeg(args, label = 'FFmpeg') {
    return new Promise((resolve, reject) => {
        const proc = spawn('ffmpeg', args, { stdio: ['ignore', 'pipe', 'pipe'] });
        let stderr = '';
        proc.stderr.on('data', d => { stderr += d.toString(); });
        proc.on('close', code => {
            if (code === 0) resolve();
            else reject(new Error(`${label} falló (code ${code}):\n${stderr.slice(-1500)}`));
        });
    });
}

// ============================================================================
// 🎵 MOTOR DE AUDIO DE ESTUDIO (48 kHz ESTÉREO · GROOVE LO-FI HOUSE 116 BPM)
// CERO pitidos agudos secos · CERO whoosh / ruido blanco · REVERB ESTÉREO REAL
// ============================================================================
function generarAudioEstudio(durationSec = 30.0) {
    const SR = 48000;
    const N = Math.floor(SR * durationSec);
    const left = new Float64Array(N);
    const right = new Float64Array(N);
    const revL = new Float64Array(N);
    const revR = new Float64Array(N);

    const BPM = 116;
    const beatDur = 60 / BPM;          // 0.51724 s
    const barDur = beatDur * 4;        // 2.06897 s
    const sixteenth = beatDur / 4;

    // Progresión cálida EA-FC / Lo-Fi House en Fa menor / Lab mayor:
    // Fm9 -> DbMaj7 -> AbMaj7 -> Eb6/9
    const PROGRESSION = [
        { root: 43.65, notes: [174.61, 207.65, 261.63, 311.13, 392.00] }, // Fm9
        { root: 69.30, notes: [138.59, 174.61, 207.65, 261.63, 311.13] }, // DbMaj7
        { root: 51.91, notes: [155.56, 207.65, 261.63, 311.13, 392.00] }, // AbMaj7
        { root: 77.78, notes: [155.56, 196.00, 233.08, 261.63, 349.23] }  // Eb6/9
    ];

    // Helper: soft-warm add to dry + reverb send
    function mixNote(startSec, durSec, sampleFn, pan = 0, revSend = 0.25) {
        const s0 = Math.max(0, Math.floor(startSec * SR));
        const s1 = Math.min(N, Math.floor((startSec + durSec) * SR));
        const gL = Math.cos((pan + 1) * Math.PI * 0.25);
        const gR = Math.sin((pan + 1) * Math.PI * 0.25);
        for (let i = s0; i < s1; i++) {
            const t = (i - s0) / SR;
            const v = sampleFn(t, durSec);
            left[i]  += v * gL;
            right[i] += v * gR;
            if (revSend > 0) {
                revL[i] += v * gL * revSend;
                revR[i] += v * gR * revSend;
            }
        }
    }

    // 1. PIANO ELÉCTRICO RHODES CÁLIDO (Acordes continuos con autopan y sidechain)
    const numBars = Math.ceil(durationSec / barDur);
    for (let bar = 0; bar < numBars; bar++) {
        const chord = PROGRESSION[bar % 4];
        const barStart = bar * barDur;
        // En el último compás resolvemos largo y suave en Fm9
        const chordDur = Math.min(barDur + 0.12, durationSec - barStart);
        if (chordDur <= 0.1) break;

        // Energía musical por acto
        let barGain = 0.15;
        if (barStart < 2.8) barGain = 0.13;           // Acto 1: intro intrigante
        else if (barStart < 8.4) barGain = 0.16;      // Acto 2: StadiumGuessr + 1v1
        else if (barStart < 10.1) barGain = 0.11;     // Suspenso antes del sobre
        else if (barStart < 15.0) barGain = 0.17;     // Acto 3: Sobre + Carta FUT
        else if (barStart < 24.5) barGain = 0.18;     // Acto 4: Carrera + 2D Match
        else barGain = 0.13;                          // Acto 5: Outro limpio

        chord.notes.forEach((freq, idx) => {
            const strumOffset = idx * 0.018;
            const pan = -0.35 + (idx / (chord.notes.length - 1)) * 0.7;
            const noteAmp = barGain / Math.sqrt(chord.notes.length);
            const phaseOffset = idx * 1.17;

            mixNote(barStart + strumOffset, chordDur, (t, d) => {
                // Envolvente Rhodes suave (sin click inicial)
                const atk = Math.min(1, t / 0.022);
                const decay = Math.exp(-t * 0.85);
                const rel = t > d - 0.16 ? Math.max(0, (d - t) / 0.16) : 1;
                // Sidechain suave cuando suena el bombo (t >= 3.0s y no en breaks)
                const absT = barStart + strumOffset + t;
                let duck = 1.0;
                const kickActive = (absT >= 3.0 && absT < 9.35) || (absT >= 10.2 && absT < 20.6) || (absT >= 21.4 && absT < 26.8);
                if (kickActive) {
                    const beatPos = (absT % beatDur) / beatDur;
                    duck = 0.62 + 0.38 * Math.min(1, beatPos / 0.34);
                }
                // Cuerpo cálido + armónico suave tipo tine (sin frecuencias chirriantes)
                const w = 2 * Math.PI * freq * t + phaseOffset;
                const tineEnv = Math.exp(-t * 9.5);
                const body = Math.sin(w) + 0.24 * Math.sin(2 * w) * Math.exp(-t * 2.2) + 0.09 * Math.sin(3 * w) * tineEnv;
                // Trémolo suave
                const trem = 0.90 + 0.10 * Math.sin(2 * Math.PI * 3.8 * absT + idx);
                return body * atk * decay * rel * duck * trem * noteAmp;
            }, pan, 0.36);
        });
    }

    // 2. BOMBO DEEP-HOUSE CÁLIDO Y REDONDO (pitch sweep analógico 112Hz -> 46Hz)
    const totalBeats = Math.floor(durationSec / beatDur);
    for (let b = 0; b < totalBeats; b++) {
        const bt = b * beatDur;
        // Sin bombo en intro (0-3.0s), break de sobre (9.35-10.18s), break pre-gol (20.65-21.35s) y outro final (26.9-30s)
        const active = (bt >= 3.0 && bt < 9.35) || (bt >= 10.18 && bt < 20.65) || (bt >= 21.35 && bt < 26.9);
        if (!active) continue;
        const boost = (bt >= 15.0 && bt < 24.5) ? 1.08 : 0.96;

        mixNote(bt, 0.28, (t) => {
            // Fase integrada exacta de barrido exponencial f(t) = 46 + 68 * exp(-t * 36)
            const phase = 2 * Math.PI * (46 * t + (68 / 36) * (1 - Math.exp(-36 * t)));
            const env = Math.min(1, t / 0.003) * Math.exp(-t * 14.5);
            // Leve saturación analógica para pegada en parlantes de celular
            const punch = Math.tanh(Math.sin(phase) * 1.45) * 0.42 * boost;
            return punch * env;
        }, 0.0, 0.02);
    }

    // 3. BAJO SUB-PLUCK MELÓDICO (Con 2º y 3º armónico para que se escuche nítido en celular)
    // Patrón síncopa moderno en semicorcheas dentro de cada compás: [0, 3, 6, 10, 14]
    const bassSteps = [0, 3, 6, 10, 14];
    for (let bar = 0; bar < numBars; bar++) {
        const barStart = bar * barDur;
        if (barStart < 2.9 || barStart > 26.5) continue;
        const chord = PROGRESSION[bar % 4];
        const f0 = chord.root;

        for (const step of bassSteps) {
            const st = barStart + step * sixteenth;
            if (st >= 9.35 && st < 10.18) continue;
            if (st >= 20.65 && st < 21.35) continue;
            if (st > 26.8) continue;

            // Variación melódica sutil en el último golpe del compás (quinta justa)
            const freq = (step === 14) ? f0 * 1.498 : f0;
            const dur = sixteenth * 2.4;

            mixNote(st, dur, (t, d) => {
                const atk = Math.min(1, t / 0.008);
                const env = Math.exp(-t * 6.5) * (t > d - 0.04 ? Math.max(0, (d - t) / 0.04) : 1);
                const harmEnv = Math.exp(-t * 14.0);
                const w = 2 * Math.PI * freq * t;
                const sig = Math.sin(w) * 0.65 + Math.sin(2 * w) * (0.45 * harmEnv + 0.18) + Math.sin(3 * w) * (0.18 * harmEnv);
                return Math.tanh(sig * 1.15) * 0.24 * atk * env;
            }, 0.0, 0.04);
        }
    }

    // 4. RIMSHOT ORGÁNICO DE MADERA EN TIEMPOS 2 Y 4 (CERO ruido blanco / CERO whoosh!)
    for (let b = 0; b < totalBeats; b++) {
        if (b % 2 !== 1) continue; // Solo contratiempos 2 y 4
        const bt = b * beatDur;
        const active = (bt >= 3.0 && bt < 9.35) || (bt >= 10.2 && bt < 20.65) || (bt >= 21.4 && bt < 26.8);
        if (!active) continue;

        mixNote(bt, 0.09, (t) => {
            const env1 = Math.exp(-t * 85);
            const env2 = Math.exp(-t * 160);
            const wood = Math.sin(2 * Math.PI * 390 * t) * 0.45 * env1
                       + Math.sin(2 * Math.PI * 860 * t) * 0.35 * env2
                       + Math.sin(2 * Math.PI * 1580 * t) * 0.20 * Math.exp(-t * 240);
            return wood * 0.16;
        }, (b % 4 === 1 ? -0.14 : 0.14), 0.22);
    }

    // 5. CONTRAMELODÍA CÁLIDA DE MARIMBA / KALIMBA EN ACTOS 3 Y 4 (Energía adictiva estilo EA FC)
    const melodyPattern = [
        { step: 0,  freq: 349.23 }, // F4
        { step: 3,  freq: 415.30 }, // Ab4
        { step: 6,  freq: 466.16 }, // Bb4
        { step: 8,  freq: 523.25 }, // C5
        { step: 11, freq: 415.30 }, // Ab4
        { step: 14, freq: 392.00 }  // G4
    ];
    for (let bar = 5; bar < 13; bar++) {
        const barStart = bar * barDur;
        if (barStart < 10.2 || barStart > 24.4) continue;
        melodyPattern.forEach((m, idx) => {
            const st = barStart + m.step * sixteenth;
            if (st >= 20.65 && st < 21.35) return;
            const pan = (idx % 2 === 0) ? 0.28 : -0.28;
            mixNote(st, 0.42, (t) => {
                const atk = Math.min(1, t / 0.005);
                const env = Math.exp(-t * 9.0);
                const w = 2 * Math.PI * m.freq * t;
                // Timbre marimba cálido (fundamental + leve 4º armónico fugaz)
                const sig = Math.sin(w) + 0.12 * Math.sin(4 * w) * Math.exp(-t * 32);
                return sig * atk * env * 0.095;
            }, pan, 0.38);
        });
    }

    // 6. MICRO-ACENTOS MUSICALES ORGÁNICOS SINCRONIZADOS A LA ACCIÓN (¡CERO PITIDOS!)
    function addWarmHarpArp(startSec, freqs, spacing = 0.042, gain = 0.11, decayRate = 3.2) {
        freqs.forEach((freq, i) => {
            const pan = -0.35 + (i / Math.max(1, freqs.length - 1)) * 0.70;
            mixNote(startSec + i * spacing, 1.35, (t, d) => {
                const atk = Math.min(1, t / 0.012);
                const env = Math.exp(-t * decayRate) * (t > d - 0.1 ? Math.max(0, (d - t) / 0.1) : 1);
                const w = 2 * Math.PI * freq * t;
                return (Math.sin(w) + 0.20 * Math.sin(2 * w) * Math.exp(-t * 8)) * atk * env * gain;
            }, pan, 0.50);
        });
    }

    // t=4.25s: Pin cae en el mapa -> 2 notas suaves de marimba (C4 -> G4)
    addWarmHarpArp(4.25, [261.63, 392.00], 0.055, 0.10, 6.5);

    // t=7.25s: Victoria 1v1 -> acorde cálido ascendente AbMaj7
    addWarmHarpArp(7.25, [207.65, 261.63, 311.13, 392.00], 0.045, 0.095, 4.0);

    // t=10.20s: EXPLOSIÓN SOBRE ÍCONO MESSI -> arpa celesta dorada Fm9 exuberante
    addWarmHarpArp(10.20, [174.61, 207.65, 261.63, 311.13, 392.00, 523.25], 0.032, 0.115, 2.4);

    // t=17.05s: Messi encaja en 4-3-3 (GRL 87 -> 92) -> doble toque táctil cálido
    addWarmHarpArp(17.05, [311.13, 415.30], 0.05, 0.095, 7.0);

    // t=21.38s: ¡89' GOOOL DE MESSI! -> bloom triunfal cálido tipo estadio (acorde abierto cálido)
    addWarmHarpArp(21.38, [174.61, 261.63, 349.23, 415.30, 523.25], 0.028, 0.125, 1.8);

    // t=23.05s: Trofeo Campeón -> destello cálido suave
    addWarmHarpArp(23.05, [261.63, 311.13, 392.00, 523.25], 0.040, 0.09, 3.0);

    // 7. REVERB ESTÉREO SCHROEDER REAL (4 líneas de retardo decorrelacionadas L/R)
    const combDelaysL = [1483, 1811, 2153, 2591]; // ~31ms a 54ms a 48kHz
    const combDelaysR = [1523, 1861, 2207, 2647]; // Desfase estéreo natural
    const combGain = 0.62;
    const wetL = new Float64Array(N);
    const wetR = new Float64Array(N);

    function applyCombs(src, dst, delays) {
        for (const d of delays) {
            const buf = new Float64Array(d);
            let idx = 0;
            let lp = 0;
            for (let i = 0; i < N; i++) {
                const out = buf[idx];
                // Amortiguación cálida de agudos en la cola de reverb (suena como madera/estudio)
                lp = lp * 0.45 + out * 0.55;
                buf[idx] = src[i] + lp * combGain;
                dst[i] += out * 0.25;
                idx++;
                if (idx >= d) idx = 0;
            }
        }
    }
    applyCombs(revL, wetL, combDelaysL);
    applyCombs(revR, wetR, combDelaysR);

    // 8. MEZCLA FINAL + FADE-IN/OUT SUAVE + LIMITADOR ANALÓGICO SUAVE
    const outBuf = Buffer.alloc(44 + N * 4);
    outBuf.write('RIFF', 0);
    outBuf.writeUInt32LE(36 + N * 4, 4);
    outBuf.write('WAVE', 8);
    outBuf.write('fmt ', 12);
    outBuf.writeUInt32LE(16, 16);
    outBuf.writeUInt16LE(1, 20);      // PCM
    outBuf.writeUInt16LE(2, 22);      // Stereo
    outBuf.writeUInt32LE(SR, 24);     // 48000 Hz
    outBuf.writeUInt32LE(SR * 4, 28); // ByteRate
    outBuf.writeUInt16LE(4, 32);      // BlockAlign
    outBuf.writeUInt16LE(16, 34);     // BitsPerSample
    outBuf.write('data', 36);
    outBuf.writeUInt32LE(N * 4, 40);

    for (let i = 0; i < N; i++) {
        const t = i / SR;
        // Fade-in limpio 0.15s, fade-out sedoso últimos 1.8s
        let masterEnv = 1.0;
        if (t < 0.15) masterEnv = t / 0.15;
        else if (t > durationSec - 1.8) {
            const f = Math.max(0, (durationSec - t) / 1.8);
            masterEnv = f * f;
        }
        const sL = Math.tanh((left[i] + wetL[i] * 0.55) * 1.15) * 0.88 * masterEnv;
        const sR = Math.tanh((right[i] + wetR[i] * 0.55) * 1.15) * 0.88 * masterEnv;

        outBuf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sL * 32767))), 44 + i * 4);
        outBuf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sR * 32767))), 44 + i * 4 + 2);
    }

    return outBuf;
}

// ============================================================================
// 🗺️ PASO 1: CAPTURAR MAPA LEAFLET REAL DEL MONUMENTAL (ALTA RESOLUCIÓN)
// ============================================================================
async function capturarMapaMonumental(browser) {
    console.log('🗺️  Capturando mapa Leaflet real de Núñez / Estadio Mâs Monumental...');
    const page = await browser.newPage();
    await page.setViewport({ width: 920, height: 500, deviceScaleFactor: 2 });

    const html = `<!DOCTYPE html><html><head>
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
            * { margin:0; padding:0; box-sizing:border-box; }
            html, body, #map { width:920px; height:500px; background:#0f172a; overflow:hidden; }
            .leaflet-control-attribution { display:none !important; }
        </style>
    </head><body>
        <div id="map"></div>
        <script>
            window.tilesDone = false;
            const map = L.map('map', { zoomControl: false, attributionControl: false }).setView([-34.5453, -58.4498], 15);
            const tl = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 18
            }).addTo(map);
            tl.on('load', () => { window.tilesDone = true; });
        </script>
    </body></html>`;

    await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => window.tilesDone === true, { timeout: 20000 }).catch(() => {});
    await new Promise(r => setTimeout(r, 800));
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    await page.close();
    console.log('   ✅ Mapa Leaflet capturado correctamente.');
    return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

// ============================================================================
// 🎥 PASO 2: GENERAR BASE DE VIDEO CON CLIPS 3D REALES (30.0s · 1080x1920)
// ============================================================================
async function generarBaseVideos3D(tempBaseMp4, tempArenaBgPng) {
    console.log('🎥 Preparando base de clips aéreos 3D (Monumental 2026 + Etihad Stadium + Camp Nou)...');

    // Verificamos que existan los 3 videos aéreos icónicos
    for (const v of [VIDEO_MONUMENTAL, VIDEO_ETIHAD, VIDEO_CAMP_NOU]) {
        if (!fs.existsSync(v)) throw new Error(`Falta video aéreo requerido: ${v}`);
    }

    // Arquitectura de clips (30.0s exactos a 30fps):
    // 0.0 - 3.0s (3.0s): Monumental FULL-SCREEN 9:16 vertical crop nítido con leve oscurecimiento en bordes
    // 3.0 - 5.8s (2.8s): Monumental encuadrado en viewport superior (960x540 @ x=60,y=370) sobre fondo blur oscuro
    // 5.8 - 8.5s (2.7s): Etihad Stadium (Manchester City) encuadrado en viewport 1v1 (960x540 @ x=60,y=470) sobre fondo blur oscuro
    // 8.5 - 24.5s (16.0s): Fondo radial oscuro pre-renderizado (tempArenaBgPng)
    // 24.5 - 30.0s (5.5s): Spotify Camp Nou cinemático en blur profundo detrás de Póster + Ranking
    const filter = [
        // Clip 1A: 0.0-3.0s Monumental Full 9:16 (crop centrado vertical HD)
        `[0:v]trim=start=2.5:duration=3.0,setpts=PTS-STARTPTS,fps=30,scale=1920:1920:force_original_aspect_ratio=increase,crop=1080:1920,eq=contrast=1.06:saturation=1.10:brightness=-0.04,setsar=1[c1a]`,

        // Clip 1B: 3.0-5.8s Monumental en viewport superior + fondo bokeh
        `[0:v]trim=start=5.5:duration=2.8,setpts=PTS-STARTPTS,fps=30,split=2[m_bg][m_fg]`,
        `[m_bg]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=26:5,eq=brightness=-0.38:saturation=0.85[m_bg_b]`,
        `[m_fg]scale=960:540:force_original_aspect_ratio=increase,crop=960:540,eq=contrast=1.06:saturation=1.08[m_fg_s]`,
        `[m_bg_b][m_fg_s]overlay=60:370,setsar=1[c1b]`,

        // Clip 2B: 5.8-8.5s Etihad Stadium (Manchester City) en viewport 1v1 + fondo bokeh (crop sutil 6% inferior para ocultar watermark Google Earth)
        `[1:v]trim=start=4.5:duration=2.7,setpts=PTS-STARTPTS,fps=30,crop=iw:ih*0.92:0:0,split=2[b_bg][b_fg]`,
        `[b_bg]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=26:5,eq=brightness=-0.40:saturation=0.85[b_bg_b]`,
        `[b_fg]scale=960:540:force_original_aspect_ratio=increase,crop=960:540,eq=contrast=1.06:saturation=1.08[b_fg_s]`,
        `[b_bg_b][b_fg_s]overlay=60:470,setsar=1[c2b]`,

        // Clip 3+4: 8.5-24.5s (16.0s) fondo radial oscuro de arena 2.0 (pre-renderizado 1 sola vez)
        `[3:v]loop=loop=-1:size=1:start=0,trim=duration=16.0,setpts=PTS-STARTPTS,fps=30,scale=1080:1920,setsar=1[c34]`,

        // Clip 5: 24.5-30.0s (5.5s) Spotify Camp Nou blur cinemático oscuro
        `[2:v]trim=start=4.0:duration=5.5,setpts=PTS-STARTPTS,fps=30,crop=iw:ih*0.92:0:0,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=22:5,eq=brightness=-0.36:saturation=0.95,setsar=1[c5]`,

        // Concatenar exactamente 3.0 + 2.8 + 2.7 + 16.0 + 5.5 = 30.0s
        `[c1a][c1b][c2b][c34][c5]concat=n=5:v=1:a=0,format=yuv420p[vout]`
    ].join(';');

    await runFFmpeg([
        '-y',
        '-i', VIDEO_MONUMENTAL,
        '-i', VIDEO_ETIHAD,
        '-i', VIDEO_CAMP_NOU,
        '-i', tempArenaBgPng,
        '-filter_complex', filter,
        '-map', '[vout]',
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-crf', '16',
        '-pix_fmt', 'yuv420p',
        tempBaseMp4
    ], 'Base 3D Video');

    console.log('   ✅ Base de clips 3D lista (30.0s exactos).');
}

async function generarFondoArena20(browser, outPng) {
    const page = await browser.newPage();
    await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
    await page.setContent(`<!DOCTYPE html><html><body style="margin:0;width:1080px;height:1920px;background:
        radial-gradient(circle at 50% 42%, rgba(251, 191, 36, 0.20) 0%, rgba(15, 23, 42, 0.0) 56%),
        radial-gradient(circle at 50% 80%, rgba(16, 185, 129, 0.14) 0%, rgba(6, 11, 22, 0.96) 65%),
        #060b16;"></body></html>`);
    await page.screenshot({ path: outPng, type: 'png' });
    await page.close();
}

// ============================================================================
// 🎨 HTML INTERACTIVO DETERMINISTA (900 FRAMES A 30 FPS CON window.setFrame(t))
// ============================================================================
function buildTimelineHTML(assets) {
    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<style>
    @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800;900&display=swap');
    * { margin:0; padding:0; box-sizing:border-box; }
    html, body {
        width: 1080px;
        height: 1920px;
        overflow: hidden;
        background: transparent;
        font-family: 'Outfit', system-ui, -apple-system, sans-serif;
        color: #f8fafc;
        -webkit-font-smoothing: antialiased;
    }

    #stage {
        position: relative;
        width: 1080px;
        height: 1920px;
        overflow: hidden;
        background: transparent;
    }

    .scene {
        position: absolute;
        inset: 0;
        display: none;
        pointer-events: none;
    }

    /* ===== SUBTÍTULOS NATIVOS TIKTOK (ANTI-ANUNCIO, ALTA RETENCIÓN) ===== */
    .tt-caption-wrap {
        position: absolute;
        left: 64px;
        right: 64px;
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        z-index: 50;
    }
    .tt-caption {
        display: inline-block;
        font-size: 52px;
        font-weight: 900;
        line-height: 1.18;
        letter-spacing: -0.5px;
        color: #ffffff;
        text-shadow:
            0 4px 16px rgba(0,0,0,0.92),
            0 2px 4px rgba(0,0,0,0.95);
        padding: 12px 24px;
        border-radius: 22px;
        background: rgba(8, 12, 24, 0.78);
        border: 1.5px solid rgba(255,255,255,0.16);
    }
    .tt-caption .hl-gold { color: #fbbf24; }
    .tt-caption .hl-emerald { color: #34d399; }
    .tt-caption .hl-cyan { color: #38bdf8; }

    /* ===== ACTO 1: HOOK FULL-SCREEN ===== */
    .a1-vignette {
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(4,8,18,0.68) 0%, rgba(4,8,18,0.08) 32%, rgba(4,8,18,0.12) 70%, rgba(4,8,18,0.82) 100%);
    }
    .a1-pill {
        position: absolute;
        bottom: 300px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(15, 23, 42, 0.85);
        border: 2px solid rgba(52, 211, 153, 0.55);
        border-radius: 999px;
        padding: 16px 36px;
        font-size: 32px;
        font-weight: 800;
        color: #ecfdf5;
        display: flex;
        align-items: center;
        gap: 12px;
        box-shadow: 0 12px 35px rgba(0,0,0,0.55), 0 0 24px rgba(52,211,153,0.22);
        white-space: nowrap;
    }

    /* ===== ACTO 2A: STADIUMGUESSR + MAPA LEAFLET ===== */
    .ev-app-topbar {
        position: absolute;
        top: 280px;
        left: 60px;
        width: 960px;
        height: 76px;
        background: rgba(15, 23, 42, 0.92);
        border: 1.5px solid rgba(148, 163, 184, 0.25);
        border-radius: 20px 20px 0 0;
        padding: 0 28px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        box-shadow: 0 10px 30px rgba(0,0,0,0.5);
    }
    .ev-topbar-brand {
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 26px;
        font-weight: 900;
        letter-spacing: 0.6px;
        color: #f8fafc;
    }
    .ev-topbar-brand img { width: 38px; height: 38px; object-fit: contain; }
    .ev-topbar-badge {
        background: rgba(16, 185, 129, 0.18);
        border: 1.5px solid rgba(52, 211, 153, 0.55);
        color: #6ee7b7;
        font-size: 22px;
        font-weight: 800;
        padding: 8px 18px;
        border-radius: 999px;
    }
    .video-frame-border {
        position: absolute;
        left: 60px;
        width: 960px;
        height: 540px;
        border-left: 2px solid rgba(148,163,184,0.28);
        border-right: 2px solid rgba(148,163,184,0.28);
        border-bottom: 2px solid rgba(148,163,184,0.28);
        box-shadow: inset 0 0 40px rgba(0,0,0,0.35);
    }
    .live-aerial-tag {
        position: absolute;
        top: 18px;
        left: 18px;
        background: rgba(15,23,42,0.82);
        border: 1.5px solid rgba(255,255,255,0.22);
        padding: 8px 18px;
        border-radius: 12px;
        font-size: 22px;
        font-weight: 800;
        color: #e2e8f0;
    }
    .map-card {
        position: absolute;
        top: 936px;
        left: 60px;
        width: 960px;
        height: 520px;
        border-radius: 26px;
        overflow: hidden;
        border: 2.5px solid rgba(56, 189, 248, 0.45);
        box-shadow: 0 24px 60px rgba(0,0,0,0.72);
        background: #0f172a;
    }
    .map-card img.map-bg {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
    }
    .map-score-pill {
        position: absolute;
        top: 22px;
        left: 50%;
        transform: translateX(-50%);
        background: linear-gradient(135deg, #059669 0%, #10b981 100%);
        border: 2px solid #a7f3d0;
        color: #ffffff;
        padding: 14px 32px;
        border-radius: 999px;
        font-size: 31px;
        font-weight: 900;
        white-space: nowrap;
        box-shadow: 0 12px 32px rgba(5,150,105,0.55);
    }
    .map-bottom-loc {
        position: absolute;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(15, 23, 42, 0.92);
        border: 1.5px solid rgba(255,255,255,0.2);
        padding: 12px 26px;
        border-radius: 16px;
        font-size: 25px;
        font-weight: 800;
        color: #f8fafc;
        white-space: nowrap;
    }
    .xp-gain-bar {
        position: absolute;
        top: 1484px;
        left: 60px;
        width: 960px;
        background: rgba(15, 23, 42, 0.92);
        border: 1.5px solid rgba(251, 191, 36, 0.42);
        border-radius: 22px;
        padding: 20px 28px;
        display: flex;
        flex-direction: column;
        gap: 12px;
    }
    .xp-track {
        width: 100%;
        height: 18px;
        border-radius: 999px;
        background: rgba(255,255,255,0.1);
        overflow: hidden;
    }
    .xp-fill {
        height: 100%;
        border-radius: 999px;
        background: linear-gradient(90deg, #10b981, #fbbf24);
        box-shadow: 0 0 18px rgba(251,191,36,0.65);
    }

    /* ===== ACTO 2B: DUELO 1 vs 1 EN VIVO ===== */
    .duelo-hud {
        position: absolute;
        top: 290px;
        left: 60px;
        width: 960px;
        height: 166px;
        background: linear-gradient(135deg, rgba(15,23,42,0.96), rgba(30,41,59,0.94));
        border: 2px solid rgba(56, 189, 248, 0.45);
        border-radius: 24px 24px 0 0;
        padding: 18px 28px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        box-shadow: 0 16px 40px rgba(0,0,0,0.6);
    }
    .duelo-player {
        display: flex;
        align-items: center;
        gap: 16px;
        width: 340px;
    }
    .duelo-player.right { flex-direction: row-reverse; text-align: right; }
    .duelo-avatar-ring {
        width: 92px;
        height: 92px;
        border-radius: 50%;
        padding: 4px;
        background: linear-gradient(135deg, #34d399, #059669);
        position: relative;
        flex-shrink: 0;
    }
    .duelo-avatar-ring.rival { background: linear-gradient(135deg, #f43f5e, #be123c); }
    .duelo-avatar-ring img.av {
        width: 100%;
        height: 100%;
        border-radius: 50%;
        object-fit: cover;
        object-position: top;
        background: #0f172a;
    }
    .duelo-avatar-ring img.sh {
        position: absolute;
        bottom: -6px;
        right: -6px;
        width: 38px;
        height: 38px;
        object-fit: contain;
        filter: drop-shadow(0 3px 6px rgba(0,0,0,0.8));
    }
    .duelo-nick { font-size: 24px; font-weight: 800; color: #cbd5e1; }
    .duelo-pts { font-size: 46px; font-weight: 900; color: #34d399; line-height: 1; margin-top: 4px; }
    .duelo-pts.rival { color: #fb7185; }
    .duelo-vs-center {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
    }
    .duelo-live-pill {
        background: #ef4444;
        color: #fff;
        font-size: 19px;
        font-weight: 900;
        padding: 5px 14px;
        border-radius: 999px;
        letter-spacing: 0.8px;
    }
    .duelo-victory-card {
        position: absolute;
        top: 1060px;
        left: 80px;
        width: 920px;
        background: linear-gradient(145deg, rgba(6, 78, 59, 0.94), rgba(15, 23, 42, 0.96));
        border: 3px solid #34d399;
        border-radius: 30px;
        padding: 36px 40px;
        text-align: center;
        box-shadow: 0 24px 65px rgba(0,0,0,0.78), 0 0 50px rgba(52,211,153,0.32);
    }

    /* ===== ACTO 3: SOBRE EVOLUTIVO + CARTA FUT 2.0 ===== */
    /* El fondo radial oscuro vive pre-renderizado en base_3d.mp4 para máxima velocidad */
    .dark-arena-bg {
        display: none;
    }
    .pack-shell {
        position: absolute;
        top: 470px;
        left: 50%;
        width: 470px;
        height: 670px;
        margin-left: -235px;
        border-radius: 34px;
        background: linear-gradient(155deg, #fde68a 0%, #f59e0b 28%, #92400e 65%, #451a03 100%);
        border: 5px solid #fef3c7;
        box-shadow:
            0 32px 90px rgba(245, 158, 11, 0.55),
            inset 0 0 45px rgba(255, 255, 255, 0.4);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: space-between;
        padding: 44px 32px;
        overflow: hidden;
    }
    .pack-foil-shine {
        position: absolute;
        inset: -80px;
        background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,0.48) 50%, transparent 65%);
    }
    .pack-top-tag {
        position: relative;
        z-index: 2;
        background: rgba(15,23,42,0.85);
        border: 2px solid #fde68a;
        color: #fde68a;
        font-size: 24px;
        font-weight: 900;
        padding: 10px 26px;
        border-radius: 999px;
        letter-spacing: 1.5px;
    }
    .pack-emblem-wrap {
        position: relative;
        z-index: 2;
        width: 240px;
        height: 240px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(254,243,199,0.95) 0%, rgba(245,158,11,0.35) 70%, transparent 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 0 60px rgba(251,191,36,0.8);
    }
    .pack-emblem-wrap img { width: 168px; height: 168px; object-fit: contain; filter: drop-shadow(0 12px 24px rgba(0,0,0,0.5)); }
    .pack-title {
        position: relative;
        z-index: 2;
        text-align: center;
        color: #fffbeb;
        font-size: 46px;
        font-weight: 900;
        line-height: 1.05;
        text-shadow: 0 4px 16px rgba(0,0,0,0.7);
    }

    /* CARTA FUT HOLOGRÁFICA REAL 2.0 */
    .fut-card {
        position: relative;
        width: 520px;
        height: 750px;
        border-radius: 38px 38px 180px 180px / 38px 38px 90px 90px;
        background: linear-gradient(155deg, #fffbeb 0%, #fbbf24 22%, #b45309 62%, #451a03 100%);
        border: 5px solid #fef3c7;
        box-shadow: 0 32px 100px rgba(245,158,11,0.55), inset 0 0 40px rgba(255,255,255,0.45);
        overflow: hidden;
        color: #1e1b4b;
    }
    .fut-card.theme-river {
        background: linear-gradient(155deg, #ffffff 0%, #f1f5f9 35%, #dc2626 68%, #7f1d1d 100%);
        border-color: #fecaca;
        box-shadow: 0 32px 90px rgba(220,38,38,0.45);
    }
    .fut-card.theme-boca {
        background: linear-gradient(155deg, #1d4ed8 0%, #1e3a8a 42%, #facc15 56%, #1e3a8a 74%, #0f172a 100%);
        border-color: #fde047;
        color: #ffffff;
        box-shadow: 0 32px 90px rgba(37,99,235,0.45);
    }
    .fut-ovr-col {
        position: absolute;
        top: 46px;
        left: 44px;
        display: flex;
        flex-direction: column;
        align-items: center;
        z-index: 4;
    }
    .fut-ovr-num { font-size: 98px; font-weight: 900; line-height: 0.9; letter-spacing: -3px; }
    .fut-pos-lbl { font-size: 36px; font-weight: 900; margin-top: 4px; letter-spacing: 1px; }
    .fut-club-img { width: 78px; height: 78px; object-fit: contain; margin-top: 14px; filter: drop-shadow(0 6px 12px rgba(0,0,0,0.45)); }
    .fut-player-img {
        position: absolute;
        top: 56px;
        right: 12px;
        width: 345px;
        height: 405px;
        object-fit: cover;
        object-position: top center;
        z-index: 3;
        filter: drop-shadow(0 16px 26px rgba(0,0,0,0.52));
        -webkit-mask-image: linear-gradient(180deg, #000 78%, transparent 100%);
    }
    .fut-name-plate {
        position: absolute;
        top: 454px;
        left: 28px;
        right: 28px;
        text-align: center;
        font-size: 48px;
        font-weight: 900;
        letter-spacing: 1px;
        color: #ffffff;
        background: rgba(15,23,42,0.82);
        border: 2px solid rgba(254,243,199,0.55);
        border-radius: 18px;
        padding: 10px 14px;
        z-index: 5;
        text-shadow: 0 2px 10px rgba(0,0,0,0.7);
    }
    .fut-stats-grid {
        position: absolute;
        top: 556px;
        left: 44px;
        right: 44px;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px 28px;
        z-index: 5;
    }
    .fut-stat-item {
        display: flex;
        align-items: baseline;
        justify-content: center;
        gap: 10px;
        background: rgba(15,23,42,0.72);
        border-radius: 12px;
        padding: 8px 12px;
        color: #ffffff;
    }
    .fut-stat-val { font-size: 36px; font-weight: 900; color: #fde68a; }
    .fut-stat-key { font-size: 22px; font-weight: 700; color: #cbd5e1; }

    .club-carousel {
        position: absolute;
        top: 1295px;
        left: 70px;
        width: 940px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 24px;
    }
    .club-chip {
        width: 126px;
        height: 126px;
        border-radius: 26px;
        background: rgba(15,23,42,0.88);
        border: 2.5px solid rgba(148,163,184,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
    }
    .club-chip.active {
        border-color: #fbbf24;
        background: rgba(251,191,36,0.18);
        transform: scale(1.14);
        box-shadow: 0 0 32px rgba(251,191,36,0.45);
    }
    .club-chip img { width: 82px; height: 82px; object-fit: contain; }

    /* ===== ACTO 4A: PIZARRA TÁCTICA 4-3-3 ===== */
    .pitch-header {
        position: absolute;
        top: 320px;
        left: 60px;
        width: 960px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        background: rgba(15,23,42,0.92);
        border: 2px solid rgba(52,211,153,0.4);
        border-radius: 24px;
        padding: 18px 28px;
    }
    .grl-pill {
        background: linear-gradient(135deg, #059669, #10b981);
        border: 2px solid #a7f3d0;
        color: #ffffff;
        font-size: 38px;
        font-weight: 900;
        padding: 10px 26px;
        border-radius: 18px;
        box-shadow: 0 0 28px rgba(16,185,129,0.5);
    }
    .tactic-pitch {
        position: absolute;
        top: 446px;
        left: 60px;
        width: 960px;
        height: 1040px;
        border-radius: 32px;
        background:
            repeating-linear-gradient(180deg, #14532d 0px, #14532d 86px, #166534 86px, #166534 172px);
        border: 4px solid rgba(255,255,255,0.45);
        box-shadow: 0 30px 80px rgba(0,0,0,0.75), inset 0 0 60px rgba(0,0,0,0.42);
        overflow: hidden;
    }
    .pitch-lines-svg { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0.42; }
    .pitch-node {
        position: absolute;
        width: 152px;
        margin-left: -76px;
        margin-top: -82px;
        display: flex;
        flex-direction: column;
        align-items: center;
    }
    .pitch-node-ring {
        width: 112px;
        height: 112px;
        border-radius: 50%;
        padding: 4px;
        background: linear-gradient(145deg, #34d399, #059669);
        box-shadow: 0 10px 24px rgba(0,0,0,0.65);
        overflow: hidden;
    }
    .pitch-node-ring.gold {
        background: linear-gradient(145deg, #fef08a, #f59e0b);
        box-shadow: 0 0 36px rgba(251,191,36,0.9), 0 10px 24px rgba(0,0,0,0.65);
    }
    .pitch-node-ring img {
        width: 100%;
        height: 100%;
        border-radius: 50%;
        object-fit: cover;
        object-position: top;
        background: #0f172a;
    }
    .pitch-node-tag {
        margin-top: -12px;
        background: rgba(15,23,42,0.94);
        border: 1.5px solid rgba(255,255,255,0.28);
        border-radius: 10px;
        padding: 4px 12px;
        font-size: 20px;
        font-weight: 900;
        color: #ffffff;
        white-space: nowrap;
        z-index: 2;
    }
    .pitch-node-pos {
        margin-top: 3px;
        background: rgba(16,185,129,0.9);
        color: #022c22;
        border-radius: 8px;
        padding: 2px 10px;
        font-size: 17px;
        font-weight: 900;
    }
    .dt-box {
        position: absolute;
        bottom: 22px;
        left: 24px;
        background: rgba(15,23,42,0.92);
        border: 2px solid #fbbf24;
        border-radius: 20px;
        padding: 10px 18px;
        display: flex;
        align-items: center;
        gap: 14px;
    }
    .dt-box img { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; object-position: top; }

    /* ===== ACTO 4B: SIMULADOR 2D EN VIVO ===== */
    .sim-scoreboard {
        position: absolute;
        top: 345px;
        left: 50px;
        width: 980px;
        height: 152px;
        background: linear-gradient(135deg, #0f172a, #1e293b);
        border: 2.5px solid rgba(56, 189, 248, 0.45);
        border-radius: 26px;
        padding: 0 32px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        box-shadow: 0 20px 50px rgba(0,0,0,0.7);
    }
    .sim-team {
        display: flex;
        align-items: center;
        gap: 16px;
        width: 340px;
    }
    .sim-team.right { flex-direction: row-reverse; text-align: right; }
    .sim-team img { width: 76px; height: 76px; object-fit: contain; filter: drop-shadow(0 6px 12px rgba(0,0,0,0.6)); }
    .sim-team-name { font-size: 30px; font-weight: 900; color: #f8fafc; }
    .sim-score-box {
        display: flex;
        flex-direction: column;
        align-items: center;
    }
    .sim-score-nums { font-size: 64px; font-weight: 900; letter-spacing: 6px; line-height: 1; color: #ffffff; }
    .sim-clock {
        margin-top: 6px;
        background: #dc2626;
        color: #ffffff;
        font-size: 24px;
        font-weight: 900;
        padding: 4px 18px;
        border-radius: 999px;
    }
    .sim-canvas-wrap {
        position: absolute;
        top: 526px;
        left: 50px;
        width: 980px;
        height: 600px;
        border-radius: 28px;
        overflow: hidden;
        border: 3px solid rgba(255,255,255,0.35);
        box-shadow: 0 28px 70px rgba(0,0,0,0.8);
    }
    .sim-goal-banner {
        position: absolute;
        inset: 0;
        background: radial-gradient(circle, rgba(251,191,36,0.35) 0%, rgba(15,23,42,0.86) 100%);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        opacity: 0;
    }
    .sim-ticker {
        position: absolute;
        top: 1156px;
        left: 50px;
        width: 980px;
        background: rgba(15,23,42,0.92);
        border: 2px solid rgba(148,163,184,0.28);
        border-radius: 24px;
        padding: 24px 30px;
        display: flex;
        flex-direction: column;
        gap: 14px;
    }
    .ticker-row {
        display: flex;
        align-items: center;
        gap: 16px;
        font-size: 27px;
        font-weight: 700;
        color: #e2e8f0;
    }
    .ticker-min {
        background: rgba(56,189,248,0.2);
        border: 1.5px solid #38bdf8;
        color: #7dd3fc;
        font-weight: 900;
        padding: 4px 14px;
        border-radius: 10px;
        min-width: 68px;
        text-align: center;
    }
    .ticker-row.goal .ticker-min {
        background: rgba(251,191,36,0.25);
        border-color: #fbbf24;
        color: #fde68a;
    }
    .ticker-row.goal { color: #fef3c7; font-weight: 900; }

    /* ===== ACTO 5: PÓSTER CAMPEÓN + RANKING PREMIO #1 ===== */
    .poster-card {
        position: absolute;
        top: 390px;
        left: 56px;
        width: 472px;
        height: 740px;
        border-radius: 30px;
        background: linear-gradient(160deg, #0f172a 0%, #1e1b4b 45%, #78350f 100%);
        border: 3px solid #fbbf24;
        box-shadow: 0 28px 80px rgba(0,0,0,0.8), 0 0 40px rgba(251,191,36,0.3);
        padding: 28px 24px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: space-between;
        text-align: center;
    }
    .ranking-card {
        position: absolute;
        top: 440px;
        right: 56px;
        width: 472px;
        height: 700px;
        border-radius: 30px;
        background: rgba(15,23,42,0.95);
        border: 2.5px solid rgba(52,211,153,0.55);
        box-shadow: 0 28px 80px rgba(0,0,0,0.8);
        padding: 26px 24px;
        display: flex;
        flex-direction: column;
        gap: 16px;
    }
    .rank-row {
        display: flex;
        align-items: center;
        gap: 14px;
        background: rgba(30,41,59,0.85);
        border: 1.5px solid rgba(148,163,184,0.2);
        border-radius: 18px;
        padding: 14px 16px;
    }
    .rank-row.first {
        background: linear-gradient(135deg, rgba(120,53,15,0.72), rgba(30,41,59,0.92));
        border-color: #fbbf24;
        box-shadow: 0 0 22px rgba(251,191,36,0.25);
    }
    .rank-pos { font-size: 30px; font-weight: 900; width: 42px; text-align: center; color: #94a3b8; }
    .rank-row.first .rank-pos { color: #fbbf24; }
    .rank-av { width: 58px; height: 58px; border-radius: 50%; object-fit: cover; object-position: top; border: 2px solid #fbbf24; }
    .premio-pill {
        background: linear-gradient(135deg, #f59e0b, #fbbf24);
        color: #1c1917;
        font-size: 16px;
        font-weight: 900;
        padding: 4px 12px;
        border-radius: 999px;
        display: inline-block;
        margin-top: 4px;
    }
</style>
</head>
<body>
<div id="stage">

    <!-- ================================================================ -->
    <!-- ACTO 1 (0.0 - 3.0s): HOOK FULL-SCREEN MONUMENTAL 2026            -->
    <!-- ================================================================ -->
    <div id="scene-1" class="scene">
        <div class="a1-vignette"></div>
        <div id="a1-cap-1" class="tt-caption-wrap" style="top: 320px;">
            <div class="tt-caption">
                Armé un juego de fútbol <span class="hl-emerald">GRATIS</span><br>
                donde adivinás canchas desde el aire...
            </div>
        </div>
        <div id="a1-cap-2" class="tt-caption-wrap" style="top: 340px; opacity: 0;">
            <div class="tt-caption">
                ...pero <span class="hl-gold">se me fue de las manos</span> 💀⚽
            </div>
        </div>
        <div id="a1-pill" class="a1-pill">
            <span>🏟️</span> <span>+450 estadios reales del mundo</span>
        </div>
    </div>

    <!-- ================================================================ -->
    <!-- ACTO 2A (3.0 - 5.8s): STADIUMGUESSR + MAPA LEAFLET REAL          -->
    <!-- ================================================================ -->
    <div id="scene-2a" class="scene">
        <div class="tt-caption-wrap" style="top: 120px;">
            <div class="tt-caption" style="font-size: 46px;">
                Arrancás adivinando estadios<br>en el mapa <span class="hl-cyan">al metro exacto</span> 📍
            </div>
        </div>

        <div class="ev-app-topbar">
            <div class="ev-topbar-brand">
                <img src="${assets.logo}" alt="">
                <span>ESTADIOS VIRTUALES · STADIUMGUESSR</span>
            </div>
            <div class="ev-topbar-badge">RONDA 1 / 5</div>
        </div>

        <div class="video-frame-border" style="top: 370px;">
            <div class="live-aerial-tag">🛰️ VISTA AÉREA 3D · ¿QUÉ ESTADIO ES?</div>
        </div>

        <div id="map-card" class="map-card">
            <img class="map-bg" src="${assets.mapImg}" alt="">
            <!-- SVG Overlay para radio verde, línea punteada y pin animado -->
            <svg id="map-svg" viewBox="0 0 960 520" style="position:absolute; inset:0; width:100%; height:100%;">
                <!-- Objetivo real (Monumental) -->
                <circle id="target-halo" cx="480" cy="260" r="56" fill="rgba(16,185,129,0.22)" stroke="#10b981" stroke-width="3" opacity="0"/>
                <circle id="target-dot" cx="480" cy="260" r="11" fill="#10b981" stroke="#ffffff" stroke-width="3.5" opacity="0"/>
                <!-- Línea punteada -->
                <line id="guess-line" x1="504" y1="246" x2="480" y2="260" stroke="#ef4444" stroke-width="4.5" stroke-dasharray="9 7" opacity="0"/>
                <!-- Pin rojo del jugador -->
                <g id="user-pin" transform="translate(504, 246)" opacity="0">
                    <ellipse cx="0" cy="4" rx="14" ry="6" fill="rgba(0,0,0,0.45)"/>
                    <path d="M0 0 C-15 -22 -24 -34 -24 -48 C-24 -62 -13 -72 0 -72 C13 -72 24 -62 24 -48 C24 -34 15 -22 0 0 Z" fill="#ef4444" stroke="#ffffff" stroke-width="3.5"/>
                    <circle cx="0" cy="-48" r="9" fill="#ffffff"/>
                </g>
            </svg>
            <div id="map-score-pill" class="map-score-pill" style="opacity:0;">🎯 ¡A 120 METROS! · +4.960 PTS 🔥</div>
            <div id="map-loc-pill" class="map-bottom-loc" style="opacity:0;">📍 Buenos Aires, Argentina · Mâs Monumental</div>
        </div>

        <div id="xp-bar-box" class="xp-gain-bar" style="opacity:0;">
            <div style="display:flex; justify-content:space-between; font-size:26px; font-weight:800;">
                <span style="color:#fde68a;">⚡ +496 XP GANADOS</span>
                <span style="color:#6ee7b7;">NIVEL 49 ➔ 50 🎁</span>
            </div>
            <div class="xp-track"><div id="xp-fill" class="xp-fill" style="width:35%;"></div></div>
        </div>
    </div>

    <!-- ================================================================ -->
    <!-- ACTO 2B (5.8 - 8.5s): DUELO 1 vs 1 EN VIVO                       -->
    <!-- ================================================================ -->
    <div id="scene-2b" class="scene">
        <div class="tt-caption-wrap" style="top: 120px;">
            <div class="tt-caption" style="font-size: 46px;">
                ...o retando amigos en<br><span class="hl-emerald">DUELOS 1 vs 1 EN VIVO</span> ⚡
            </div>
        </div>

        <div class="duelo-hud">
            <div class="duelo-player">
                <div class="duelo-avatar-ring">
                    <img class="av" src="${assets.julian}" alt="">
                    <img class="sh" src="${assets.river}" alt="">
                </div>
                <div>
                    <div class="duelo-nick">VOS · #10</div>
                    <div id="d-score-me" class="duelo-pts">12.480</div>
                </div>
            </div>
            <div class="duelo-vs-center">
                <div class="duelo-live-pill">● EN VIVO</div>
                <div style="font-size:28px; font-weight:900; color:#fbbf24;">1 vs 1</div>
                <div style="font-size:20px; font-weight:700; color:#94a3b8;">RONDA 3/3</div>
            </div>
            <div class="duelo-player right">
                <div class="duelo-avatar-ring rival">
                    <img class="av" src="${assets.tevez}" alt="">
                    <img class="sh" src="${assets.boca}" alt="">
                </div>
                <div>
                    <div class="duelo-nick">NACHO_12</div>
                    <div id="d-score-rival" class="duelo-pts rival">12.150</div>
                </div>
            </div>
        </div>

        <div class="video-frame-border" style="top: 470px;">
            <div class="live-aerial-tag">⚔️ SALA PRIVADA · ETIHAD STADIUM</div>
        </div>

        <div id="duelo-win-card" class="duelo-victory-card" style="opacity:0;">
            <div style="font-size: 26px; font-weight: 800; color: #6ee7b7; letter-spacing: 1.5px;">DUELO FINALIZADO · 14.520 vs 13.890</div>
            <div style="font-size: 62px; font-weight: 900; color: #ffffff; margin: 10px 0;">🏆 ¡VICTORIA 1 vs 1!</div>
            <div style="display:inline-block; background: rgba(251,191,36,0.2); border: 2px solid #fbbf24; color: #fde68a; font-size: 30px; font-weight: 900; padding: 12px 30px; border-radius: 999px; margin-top: 8px;">
                🎁 +1 SOBRE EVOLUTIVO DESBLOQUEADO
            </div>
        </div>
    </div>

    <!-- ================================================================ -->
    <!-- ACTO 3 (8.5 - 15.0s): SOBRE EVOLUTIVO + CARTA FUT 2.0            -->
    <!-- ================================================================ -->
    <div id="scene-3" class="scene">
        <div class="dark-arena-bg"></div>
        <!-- Partículas doradas SVG -->
        <svg id="pack-rays" viewBox="0 0 1080 1920" style="position:absolute; inset:0; width:100%; height:100%; opacity:0;">
            <defs>
                <radialGradient id="goldBurst" cx="50%" cy="46%" r="48%">
                    <stop offset="0%" stop-color="#fef08a" stop-opacity="0.95"/>
                    <stop offset="40%" stop-color="#f59e0b" stop-opacity="0.45"/>
                    <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
                </radialGradient>
            </defs>
            <rect width="1080" height="1920" fill="url(#goldBurst)"/>
        </svg>

        <!-- Subtítulo Acto 3A -->
        <div id="a3-cap-top" class="tt-caption-wrap" style="top: 135px;">
            <div class="tt-caption" style="font-size: 46px;">
                Pero lo <span class="hl-gold">MÁS VICIOSO</span> no es adivinar:<br>
                abrís sobres y desbloqueás <span class="hl-emerald">cracks reales</span> 🃏
            </div>
        </div>

        <!-- Subtítulo Acto 3B (Carta FUT) -->
        <div id="a3b-cap-top" class="tt-caption-wrap" style="top: 135px; opacity: 0;">
            <div class="tt-caption" style="font-size: 46px;">
                Armás tu propia <span class="hl-gold">CARTA FUT</span><br>
                con el escudo de tu club 🛡️🔥
            </div>
        </div>

        <!-- SOBRE CERRADO (8.5 - 10.2s) -->
        <div id="pack-box" class="pack-shell">
            <div id="pack-shine" class="pack-foil-shine"></div>
            <div class="pack-top-tag">✨ NUEVO SOBRE · NIVEL 22</div>
            <div class="pack-emblem-wrap">
                <img src="${assets.logo}" alt="">
            </div>
            <div>
                <div class="pack-title">SOBRE<br>ÉLITE</div>
                <div style="text-align:center; font-size:23px; font-weight:800; color:#fef3c7; margin-top:8px; letter-spacing:1px;">
                    ★ SUPERESTRELLA GARANTIZADA ★
                </div>
            </div>
        </div>

        <!-- FLASH BLANCO/DORADO DE APERTURA (t=10.2s) -->
        <div id="pack-flash" style="position:absolute; inset:0; background:radial-gradient(circle, #ffffff 0%, #fef08a 55%, transparent 100%); opacity:0; z-index:40;"></div>

        <!-- CARTA REVELADA DE MBAPPÉ (10.2 - 12.2s) + TRANSFORMACIÓN CARTA FUT (12.2 - 15.0s) -->
        <div id="card-holder" style="position:absolute; top:430px; left:50%; margin-left:-260px; opacity:0; z-index:15;">
            <div id="fut-card-el" class="fut-card">
                <div class="fut-ovr-col">
                    <div id="fc-ovr" class="fut-ovr-num">96</div>
                    <div id="fc-pos" class="fut-pos-lbl">DC</div>
                    <img id="fc-club" class="fut-club-img" src="${assets.real}" alt="">
                </div>
                <img id="fc-avatar" class="fut-player-img" src="${assets.mbappe}" alt="">
                <div id="fc-name" class="fut-name-plate">KIKI</div>
                <div class="fut-stats-grid">
                    <div class="fut-stat-item"><span class="fut-stat-val" id="st1">99</span><span class="fut-stat-key" id="sk1">RIT</span></div>
                    <div class="fut-stat-item"><span class="fut-stat-val" id="st2">95</span><span class="fut-stat-key" id="sk2">TIR</span></div>
                    <div class="fut-stat-item"><span class="fut-stat-val" id="st3">94</span><span class="fut-stat-key" id="sk3">REG</span></div>
                    <div class="fut-stat-item"><span class="fut-stat-val" id="st4">90</span><span class="fut-stat-key" id="sk4">PAS</span></div>
                </div>
            </div>
        </div>

        <!-- Badge de desbloqueo -->
        <div id="unlock-badge" style="position:absolute; top:1240px; left:50%; transform:translateX(-50%); background:linear-gradient(135deg,#059669,#10b981); border:2.5px solid #a7f3d0; padding:16px 38px; border-radius:999px; font-size:32px; font-weight:900; white-space:nowrap; opacity:0; box-shadow:0 16px 40px rgba(16,185,129,0.5);">
            🌟 ¡DESBLOQUEADO PARA TU 11 TITULAR!
        </div>

        <!-- Carrusel de escudos (12.2 - 15.0s) -->
        <div id="club-carousel" class="club-carousel" style="opacity:0;">
            <div id="cc-0" class="club-chip"><img src="${assets.river}" alt=""></div>
            <div id="cc-1" class="club-chip"><img src="${assets.boca}" alt=""></div>
            <div id="cc-2" class="club-chip"><img src="${assets.racing}" alt=""></div>
            <div id="cc-3" class="club-chip"><img src="${assets.barca}" alt=""></div>
            <div id="cc-4" class="club-chip"><img src="${assets.real}" alt=""></div>
        </div>
        <div id="club-sub-pill" style="position:absolute; top:1460px; left:50%; transform:translateX(-50%); background:rgba(15,23,42,0.88); border:1.5px solid rgba(251,191,36,0.45); border-radius:999px; padding:14px 32px; font-size:27px; font-weight:800; color:#fde68a; white-space:nowrap; opacity:0;">
            +100 escudos · Subís XP y stats reales en cada partida
        </div>
    </div>

    <!-- ================================================================ -->
    <!-- ACTO 4A (15.0 - 18.2s): PIZARRA TÁCTICA 4-3-3 MODO CARRERA       -->
    <!-- ================================================================ -->
    <div id="scene-4a" class="scene">
        <div class="dark-arena-bg"></div>
        <div class="tt-caption-wrap" style="top: 120px;">
            <div class="tt-caption" style="font-size: 46px;">
                Con esos cracks armás tu <span class="hl-emerald">11 TITULAR</span><br>
                en el <span class="hl-gold">Modo Carrera</span> 📋⚽
            </div>
        </div>

        <div class="pitch-header">
            <div>
                <div style="font-size:21px; font-weight:800; color:#94a3b8; letter-spacing:1px;">MI ONCE INICIAL · PIZARRA TÁCTICA</div>
                <div style="font-size:34px; font-weight:900; color:#f8fafc;">FORMACIÓN 4-3-3 · <span style="color:#34d399;">QUÍMICA 100%</span></div>
            </div>
            <div id="grl-pill" class="grl-pill">GRL 87</div>
        </div>

        <div class="tactic-pitch">
            <svg class="pitch-lines-svg" viewBox="0 0 960 1040">
                <rect x="28" y="28" width="904" height="984" fill="none" stroke="#ffffff" stroke-width="4"/>
                <line x1="28" y1="520" x2="932" y2="520" stroke="#ffffff" stroke-width="4"/>
                <circle cx="480" cy="520" r="118" fill="none" stroke="#ffffff" stroke-width="4"/>
                <rect x="240" y="28" width="480" height="170" fill="none" stroke="#ffffff" stroke-width="4"/>
                <rect x="240" y="842" width="480" height="170" fill="none" stroke="#ffffff" stroke-width="4"/>
            </svg>

            <!-- 10 titulares ya en cancha -->
            <div class="pitch-node" style="left:480px; top:920px;"><div class="pitch-node-ring"><img src="${assets.dibu}"></div><div class="pitch-node-tag">DIBU</div><div class="pitch-node-pos">POR · 88</div></div>

            <div class="pitch-node" style="left:145px; top:735px;"><div class="pitch-node-ring"><img src="${assets.lisandro}"></div><div class="pitch-node-tag">LICHA</div><div class="pitch-node-pos">LI · 86</div></div>
            <div class="pitch-node" style="left:365px; top:755px;"><div class="pitch-node-ring"><img src="${assets.cuti}"></div><div class="pitch-node-tag">CUTI</div><div class="pitch-node-pos">DFC · 89</div></div>
            <div class="pitch-node" style="left:595px; top:755px;"><div class="pitch-node-ring"><img src="${assets.otamendi}"></div><div class="pitch-node-tag">OTAMENDI</div><div class="pitch-node-pos">DFC · 85</div></div>
            <div class="pitch-node" style="left:815px; top:735px;"><div class="pitch-node-ring"><img src="${assets.medel}"></div><div class="pitch-node-tag">MEDEL</div><div class="pitch-node-pos">LD · 84</div></div>

            <div class="pitch-node" style="left:210px; top:485px;"><div class="pitch-node-ring"><img src="${assets.depaul}"></div><div class="pitch-node-tag">DE PAUL</div><div class="pitch-node-pos">MC · 86</div></div>
            <div class="pitch-node" style="left:480px; top:525px;"><div class="pitch-node-ring"><img src="${assets.enzo}"></div><div class="pitch-node-tag">ENZO</div><div class="pitch-node-pos">MCD · 88</div></div>
            <div class="pitch-node" style="left:750px; top:485px;"><div class="pitch-node-ring"><img src="${assets.valverde}"></div><div class="pitch-node-tag">VALVERDE</div><div class="pitch-node-pos">MC · 90</div></div>

            <div class="pitch-node" style="left:195px; top:225px;"><div class="pitch-node-ring"><img src="${assets.vini}"></div><div class="pitch-node-tag">VINI JR</div><div class="pitch-node-pos">EI · 91</div></div>
            <div class="pitch-node" style="left:765px; top:225px;"><div class="pitch-node-ring"><img src="${assets.julian}"></div><div class="pitch-node-tag">JULIÁN</div><div class="pitch-node-pos">ED · 90</div></div>

            <!-- Slot DC iluminado esperando a Mbappé (Kiki) -->
            <div id="ed-slot-glow" style="position:absolute; left:480px; top:175px; width:130px; height:130px; margin-left:-65px; margin-top:-65px; border-radius:50%; border:4px dashed #fbbf24; background:rgba(251,191,36,0.16); display:flex; align-items:center; justify-content:center; font-size:26px; font-weight:900; color:#fde68a;">+ DC</div>

            <!-- Mbappé (Kiki) volando al slot DC -->
            <div id="messi-pitch-node" class="pitch-node" style="left:820px; top:960px; z-index:20;">
                <div class="pitch-node-ring gold"><img src="${assets.mbappe}"></div>
                <div class="pitch-node-tag" style="border-color:#fbbf24; color:#fef08a;">KIKI ★</div>
                <div class="pitch-node-pos" style="background:#fbbf24; color:#1c1917;">DC · 96</div>
            </div>

            <!-- DT Scaloni -->
            <div class="dt-box">
                <img src="${assets.scaloni}" alt="">
                <div>
                    <div style="font-size:17px; font-weight:800; color:#fbbf24;">DT · SINERGIA +2</div>
                    <div style="font-size:23px; font-weight:900; color:#ffffff;">EL ESTRATEGA</div>
                </div>
            </div>
        </div>

        <div id="grl-boost-toast" style="position:absolute; top:1515px; left:50%; transform:translateX(-50%); background:linear-gradient(135deg,#b45309,#f59e0b); border:2.5px solid #fef3c7; border-radius:999px; padding:14px 36px; font-size:31px; font-weight:900; color:#ffffff; white-space:nowrap; opacity:0; box-shadow:0 16px 40px rgba(245,158,11,0.55);">
            ⚡ ¡EQUIPO AL MÁXIMO! GRL 87 ➔ 92 (+5) 🔥
        </div>
    </div>

    <!-- ================================================================ -->
    <!-- ACTO 4B + 4C (18.2 - 24.5s): SIMULADOR 2D EN VIVO + CAMPEÓN      -->
    <!-- ================================================================ -->
    <div id="scene-4b" class="scene">
        <div class="dark-arena-bg"></div>
        <div class="tt-caption-wrap" style="top: 120px;">
            <div class="tt-caption" style="font-size: 46px;">
                Jugás <span class="hl-cyan">Ligas de 20 fechas</span> y definís<br>
                <span class="hl-gold">Copas en vivo</span> minuto a minuto 🏟️🔥
            </div>
        </div>

        <div class="sim-scoreboard">
            <div class="sim-team">
                <img src="${assets.river}" alt="">
                <div>
                    <div style="font-size:18px; font-weight:800; color:#34d399;">TU ONCE · 92 GRL</div>
                    <div class="sim-team-name">MI CLUB FC</div>
                </div>
            </div>
            <div class="sim-score-box">
                <div id="sim-score-txt" class="sim-score-nums">1 - 1</div>
                <div id="sim-clock-txt" class="sim-clock">86'</div>
            </div>
            <div class="sim-team right">
                <img src="${assets.city}" alt="">
                <div>
                    <div style="font-size:18px; font-weight:800; color:#38bdf8;">FINAL COPA</div>
                    <div class="sim-team-name">MAN. CITY</div>
                </div>
            </div>
        </div>

        <div class="sim-canvas-wrap">
            <canvas id="pitch2d" width="980" height="600"></canvas>
            <div id="sim-goal-overlay" class="sim-goal-banner">
                <div style="font-size: 36px; font-weight: 900; color: #fde68a; letter-spacing: 3px;">⚡ MINUTO 89' · FINAL DE COPA ⚡</div>
                <div style="font-size: 112px; font-weight: 900; color: #ffffff; text-shadow: 0 8px 36px rgba(245,158,11,0.9); line-height:1;">¡GOOOOL!</div>
                <div style="font-size: 38px; font-weight: 900; color: #6ee7b7; margin-top: 12px;">⚽ KIKI AL ÁNGULO · 2 - 1</div>
            </div>
        </div>

        <div class="sim-ticker">
            <div style="font-size:21px; font-weight:800; color:#94a3b8; letter-spacing:1px;">🎙️ RELATO EN VIVO MINUTO A MINUTO</div>
            <div id="tk-1" class="ticker-row"><span class="ticker-min">87'</span><span>Enzo recupera en el medio y filtra pase quirúrgico...</span></div>
            <div id="tk-2" class="ticker-row" style="opacity:0.25;"><span class="ticker-min">88'</span><span>Pared perfecta entre Julián y Kiki a pura velocidad...</span></div>
            <div id="tk-3" class="ticker-row goal" style="opacity:0;"><span class="ticker-min">89'</span><span>🔥 ¡DERECHAZO AL ÁNGULO! ¡GOLAZO AGÓNICO DE KIKI!</span></div>
        </div>

        <!-- OVERLAY CAMPEÓN (23.0 - 24.5s) -->
        <div id="champ-overlay" style="position:absolute; inset:0; background:radial-gradient(circle at 50% 42%, rgba(251,191,36,0.34) 0%, rgba(15,23,42,0.0) 56%), #060b16; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; opacity:0; z-index:30;">
            <img src="${assets.trofeo}" style="width:360px; height:360px; object-fit:contain; filter:drop-shadow(0 0 60px rgba(251,191,36,0.85));" alt="">
            <div style="font-size:32px; font-weight:900; color:#fde68a; letter-spacing:3px; margin-top:14px;">FINAL · MI CLUB FC 2 - 1 MAN. CITY</div>
            <div style="font-size:82px; font-weight:900; color:#ffffff; text-shadow:0 6px 32px rgba(245,158,11,0.7); line-height:1.05; margin-top:8px;">🏆 ¡CAMPEÓN!</div>
            <div style="margin-top:26px; background:linear-gradient(135deg,#059669,#10b981); border:2.5px solid #a7f3d0; padding:16px 38px; border-radius:999px; font-size:31px; font-weight:900; color:#ffffff; box-shadow:0 14px 40px rgba(16,185,129,0.5);">
                🎁 COFRE DE LIGA DESBLOQUEADO · +3.500 XP
            </div>
        </div>
    </div>

    <!-- ================================================================ -->
    <!-- ACTO 5 (24.5 - 30.0s): PÓSTER + RANKING #1 + CIERRE ANTI-FUGA    -->
    <!-- ================================================================ -->
    <div id="scene-5" class="scene">
        <div class="tt-caption-wrap" style="top: 120px;">
            <div class="tt-caption" style="font-size: 45px;">
                No hay que descargar nada:<br>
                corre <span class="hl-emerald">GRATIS directo en el celu</span> 📱⚡
            </div>
        </div>

        <!-- Tarjeta Izquierda: Póster de Campeón 9:16 real (CERO .com!) -->
        <div id="a5-poster" class="poster-card">
            <div style="display:flex; align-items:center; gap:10px; font-size:20px; font-weight:900; color:#fde68a; letter-spacing:1.4px;">
                <img src="${assets.logo}" style="width:32px; height:32px; object-fit:contain;">
                <span>ESTADIOS VIRTUALES</span>
            </div>
            <div style="font-size:44px; font-weight:900; color:#ffffff; line-height:1.05;">🏆 CAMPEÓN<br><span style="color:#fbbf24;">MODO CARRERA</span></div>
            <div style="position:relative; width:240px; height:240px; display:flex; align-items:center; justify-content:center;">
                <img src="${assets.trofeo}" style="position:absolute; right:-18px; bottom:0; width:150px; height:150px; object-fit:contain; filter:drop-shadow(0 8px 20px rgba(251,191,36,0.65));">
                <img src="${assets.mbappe}" style="width:205px; height:235px; object-fit:cover; object-position:top; border-radius:26px; border:3px solid #fbbf24; box-shadow:0 16px 36px rgba(0,0,0,0.7);">
            </div>
            <div style="display:flex; align-items:center; gap:14px; background:rgba(15,23,42,0.86); border:1.5px solid rgba(251,191,36,0.45); border-radius:18px; padding:12px 22px; width:100%; justify-content:center;">
                <img src="${assets.river}" style="width:52px; height:52px; object-fit:contain;">
                <div style="text-align:left;">
                    <div style="font-size:24px; font-weight:900; color:#ffffff;">MI CLUB FC</div>
                    <div style="font-size:19px; font-weight:800; color:#34d399;">ONCE TITULAR · 92 GRL</div>
                </div>
            </div>
            <div style="font-size:19px; font-weight:700; color:#cbd5e1;">📸 Póster listo para compartir</div>
        </div>

        <!-- Tarjeta Derecha: Ranking Diario con Pastilla PREMIO #1 -->
        <div id="a5-ranking" class="ranking-card">
            <div style="display:flex; align-items:center; justify-content:space-between;">
                <div>
                    <div style="font-size:18px; font-weight:800; color:#34d399; letter-spacing:1.2px;">SALÓN DE LA FAMA</div>
                    <div style="font-size:32px; font-weight:900; color:#ffffff;">RANKING DIARIO</div>
                </div>
                <span style="font-size:38px;">🏆</span>
            </div>

            <div class="rank-row first">
                <div class="rank-pos">#1</div>
                <img class="rank-av" src="${assets.mbappe}" alt="">
                <div style="flex:1; min-width:0;">
                    <div style="font-size:24px; font-weight:900; color:#ffffff;">KIKI_9</div>
                    <div class="premio-pill" style="white-space:nowrap;">🏆 PREMIO #1</div>
                </div>
                <div style="font-size:26px; font-weight:900; color:#fbbf24;">24.940</div>
            </div>

            <div class="rank-row">
                <div class="rank-pos">#2</div>
                <img class="rank-av" src="${assets.julian}" style="border-color:#94a3b8;" alt="">
                <div style="flex:1; min-width:0;">
                    <div style="font-size:24px; font-weight:800; color:#e2e8f0;">ARANA_9</div>
                    <div style="font-size:18px; font-weight:700; color:#94a3b8;">5 / 5 Estadios</div>
                </div>
                <div style="font-size:25px; font-weight:900; color:#34d399;">24.610</div>
            </div>

            <div class="rank-row">
                <div class="rank-pos">#3</div>
                <img class="rank-av" src="${assets.tevez}" style="border-color:#b45309;" alt="">
                <div style="flex:1; min-width:0;">
                    <div style="font-size:24px; font-weight:800; color:#e2e8f0;">EL_APACHE</div>
                    <div style="font-size:18px; font-weight:700; color:#94a3b8;">5 / 5 Estadios</div>
                </div>
                <div style="font-size:25px; font-weight:900; color:#38bdf8;">24.180</div>
            </div>

            <div style="margin-top:auto; background:rgba(16,185,129,0.14); border:1.5px solid rgba(52,211,153,0.45); border-radius:18px; padding:14px 18px; text-align:center; font-size:21px; font-weight:800; color:#a7f3d0;">
                🔥 Reto Diario · Duelos 1v1 · Ligas · Copas
            </div>
        </div>

        <!-- Pregunta disparadora de comentarios (CERO link/spam!) -->
        <div id="a5-cta" class="tt-caption-wrap" style="bottom: 265px;">
            <div class="tt-caption" style="font-size: 47px; border-color: rgba(251,191,36,0.55); background: rgba(15,23,42,0.88);">
                ¿Con qué club arrancás tu<br><span class="hl-gold">Modo Carrera</span>? Te leo abajo 👇⚽
            </div>
        </div>
    </div>

</div>

<script>
const ASSETS = ${JSON.stringify({
    logo: assets.logo,
    river: assets.river,
    boca: assets.boca,
    racing: assets.racing,
    barca: assets.barca,
    real: assets.real,
    city: assets.city,
    mbappe: assets.mbappe,
    julian: assets.julian,
    tevez: assets.tevez
})};

function clamp01(x) { return Math.max(0, Math.min(1, x)); }
function easeOutCubic(x) { const t = clamp01(x); return 1 - Math.pow(1 - t, 3); }
function easeOutBack(x) {
    const t = clamp01(x);
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
function lerp(a, b, t) { return a + (b - a) * clamp01(t); }

const scenes = {
    s1:  document.getElementById('scene-1'),
    s2a: document.getElementById('scene-2a'),
    s2b: document.getElementById('scene-2b'),
    s3:  document.getElementById('scene-3'),
    s4a: document.getElementById('scene-4a'),
    s4b: document.getElementById('scene-4b'),
    s5:  document.getElementById('scene-5')
};

// ===== RENDER DEL SIMULADOR DE PARTIDO 2D EN CANVAS =====
const pCanvas = document.getElementById('pitch2d');
const pCtx = pCanvas.getContext('2d');
const ballTrail = [];

function drawPitch2D(localT) {
    // localT va de 0.0 (t=18.2s) a 4.8 (t=23.0s)
    const W = 980, H = 600;
    pCtx.clearRect(0, 0, W, H);

    // Franjas de césped estilo Simulador 2D oficial
    const stripes = 10;
    const sw = W / stripes;
    for (let i = 0; i < stripes; i++) {
        pCtx.fillStyle = (i % 2 === 0) ? '#15803d' : '#166534';
        pCtx.fillRect(i * sw, 0, sw + 1, H);
    }

    // Líneas reglamentarias nítidas
    pCtx.strokeStyle = 'rgba(255,255,255,0.68)';
    pCtx.lineWidth = 3.5;
    pCtx.strokeRect(28, 28, W - 56, H - 56);
    pCtx.beginPath(); pCtx.moveTo(W/2, 28); pCtx.lineTo(W/2, H - 28); pCtx.stroke();
    pCtx.beginPath(); pCtx.arc(W/2, H/2, 78, 0, Math.PI * 2); pCtx.stroke();
    pCtx.beginPath(); pCtx.arc(W/2, H/2, 5, 0, Math.PI * 2); pCtx.fillStyle = '#fff'; pCtx.fill();

    // Áreas grande y chica
    pCtx.strokeRect(28, H/2 - 140, 145, 280);
    pCtx.strokeRect(28, H/2 - 68, 52, 136);
    pCtx.strokeRect(W - 173, H/2 - 140, 145, 280);
    pCtx.strokeRect(W - 80, H/2 - 68, 52, 136);

    // Arco derecho destacado
    pCtx.fillStyle = 'rgba(255,255,255,0.16)';
    pCtx.fillRect(W - 28, H/2 - 48, 20, 96);
    pCtx.strokeStyle = '#ffffff';
    pCtx.lineWidth = 4;
    pCtx.strokeRect(W - 28, H/2 - 48, 20, 96);

    // Jugada coreografiada minuto 86' -> 89' GOOOL:
    // 0.0 - 1.1s: Enzo en el círculo central mete pase diagonal a Messi (arriba-derecha)
    // 1.1 - 2.2s: Messi encara y toca a Julián en la medialuna, que se la devuelve de primera
    // 2.2 - 3.15s: Messi engancha hacia adentro y clava un zurdazo con comba al ángulo superior derecho!
    // 3.15 - 4.8s: ¡GOOOL! Pelota en la red + jugadores celebrando
    const p1 = clamp01(localT / 1.1);
    const p2 = clamp01((localT - 1.1) / 1.1);
    const p3 = clamp01((localT - 2.2) / 0.95);

    const enzoX = lerp(430, 560, p1);
    const enzoY = lerp(330, 310, p1);

    const messiX = localT < 1.1 ? lerp(600, 710, p1)
                 : localT < 2.2 ? lerp(710, 765, p2)
                 : lerp(765, 795, p3);
    const messiY = localT < 1.1 ? lerp(430, 415, p1)
                 : localT < 2.2 ? lerp(415, 365, p2)
                 : lerp(365, 330, p3);

    const julianX = lerp(680, 805, clamp01(localT / 2.2));
    const julianY = lerp(240, 265, clamp01(localT / 2.2));

    // Equipo local (Azul/Verde neón brillante)
    const homePlayers = [
        { x: 68, y: 300, name: 'DIBU' },
        { x: 250 + localT*12, y: 120, name: 'LICHA' },
        { x: 270 + localT*14, y: 260, name: 'CUTI' },
        { x: 270 + localT*14, y: 390, name: 'OTAMENDI' },
        { x: 310 + localT*18, y: 495, name: 'MEDEL' },
        { x: enzoX, y: enzoY, name: 'ENZO' },
        { x: 480 + localT*28, y: 195, name: 'DE PAUL' },
        { x: 540 + localT*26, y: 455, name: 'VALVERDE' },
        { x: 690 + localT*30, y: 130, name: 'VINI JR' },
        { x: julianX, y: julianY, name: 'JULIÁN' },
        { x: messiX, y: messiY, name: 'KIKI', star: true }
    ];

    // Equipo rival (Manchester City celeste)
    const gkY = localT < 2.4 ? 300 : lerp(300, 272, clamp01((localT - 2.4) / 0.7));
    const awayPlayers = [
        { x: 924, y: gkY, name: 'EDERSON' },
        { x: 785 + p2*10, y: 155, name: 'WALKER' },
        { x: 805 + p2*8,  y: 265, name: 'RÚBEN DIAS' },
        { x: 800 + p2*12, y: 385, name: 'AKANJI' },
        { x: 760 + p2*15, y: 480, name: 'GVARDIOL' },
        { x: 615 + localT*12, y: 230, name: 'RODRI' },
        { x: 590 + localT*16, y: 350, name: 'DE BRUYNE' },
        { x: 640 + localT*10, y: 465, name: 'BERNARDO' },
        { x: 440 + localT*8,  y: 165, name: 'FODEN' },
        { x: 430 + localT*10, y: 310, name: 'HAALAND' },
        { x: 450 + localT*8,  y: 455, name: 'DOKU' }
    ];

    function drawPlayer(p, fill, stroke, textCol) {
        // Sombra
        pCtx.beginPath();
        pCtx.ellipse(p.x, p.y + 15, 16, 6, 0, 0, Math.PI * 2);
        pCtx.fillStyle = 'rgba(0,0,0,0.35)';
        pCtx.fill();

        // Halo dorado si es Kiki (Mbappé)
        if (p.star) {
            pCtx.beginPath();
            pCtx.arc(p.x, p.y, 25, 0, Math.PI * 2);
            pCtx.fillStyle = 'rgba(251, 191, 36, 0.32)';
            pCtx.fill();
        }

        // Ficha jugador
        pCtx.beginPath();
        pCtx.arc(p.x, p.y, 16, 0, Math.PI * 2);
        pCtx.fillStyle = fill;
        pCtx.fill();
        pCtx.lineWidth = 3;
        pCtx.strokeStyle = stroke;
        pCtx.stroke();

        // Apellido real nítido debajo
        pCtx.font = '800 14px Outfit, sans-serif';
        pCtx.textAlign = 'center';
        pCtx.fillStyle = 'rgba(15,23,42,0.84)';
        const tw = pCtx.measureText(p.name).width + 12;
        pCtx.fillRect(p.x - tw/2, p.y + 18, tw, 18);
        pCtx.fillStyle = textCol;
        pCtx.fillText(p.name, p.x, p.y + 32);
    }

    awayPlayers.forEach(p => drawPlayer(p, '#38bdf8', '#e0f2fe', '#e0f2fe'));
    homePlayers.forEach(p => drawPlayer(p, p.star ? '#fbbf24' : '#10b981', '#ffffff', p.star ? '#fef08a' : '#ffffff'));

    // Posición de la pelota (con comba realista en el remate al ángulo!)
    let bx, by;
    if (localT < 0.85) {
        const u = easeOutCubic(localT / 0.85);
        bx = lerp(enzoX + 12, messiX - 8, u);
        by = lerp(enzoY, messiY, u);
    } else if (localT < 1.65) {
        const u = easeOutCubic((localT - 0.85) / 0.8);
        bx = lerp(messiX, julianX, u);
        by = lerp(messiY, julianY, u);
    } else if (localT < 2.25) {
        const u = easeOutCubic((localT - 1.65) / 0.6);
        bx = lerp(julianX, messiX + 12, u);
        by = lerp(julianY, messiY - 6, u);
    } else if (localT < 3.15) {
        const u = easeOutCubic((localT - 2.25) / 0.90);
        // Curva espectacular al ángulo superior derecho (W - 18, H/2 - 34)
        const x0 = messiX + 12, y0 = messiY - 6;
        const cx = 895, cy = 335;
        const x1 = W - 18, y1 = H/2 - 32;
        bx = (1-u)*(1-u)*x0 + 2*(1-u)*u*cx + u*u*x1;
        by = (1-u)*(1-u)*y0 + 2*(1-u)*u*cy + u*u*y1;
    } else {
        bx = W - 18;
        by = H/2 - 32;
    }

    // Estela dorada del disparo
    if (localT >= 2.25 && localT < 3.55) {
        const uMax = clamp01((localT - 2.25) / 0.90);
        pCtx.beginPath();
        for (let k = 0; k <= 16; k++) {
            const u = Math.max(0, uMax - k * 0.035);
            const x0 = messiX + 12, y0 = messiY - 6;
            const cx = 895, cy = 335;
            const x1 = W - 18, y1 = H/2 - 32;
            const tx = (1-u)*(1-u)*x0 + 2*(1-u)*u*cx + u*u*x1;
            const ty = (1-u)*(1-u)*y0 + 2*(1-u)*u*cy + u*u*y1;
            if (k === 0) pCtx.moveTo(tx, ty);
            else pCtx.lineTo(tx, ty);
        }
        pCtx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
        pCtx.lineWidth = 8;
        pCtx.lineCap = 'round';
        pCtx.stroke();
    }

    // Pelota
    pCtx.beginPath();
    pCtx.arc(bx, by, 10, 0, Math.PI * 2);
    pCtx.fillStyle = '#ffffff';
    pCtx.fill();
    pCtx.lineWidth = 2.5;
    pCtx.strokeStyle = '#0f172a';
    pCtx.stroke();
}

// ============================================================================
// ⏱️ MOTOR DETERMINISTA POR FRAME: window.setFrame(t)
// ============================================================================
window.setFrame = function(t) {
    // Ocultar todas las escenas inactivas con display:none (Chromium solo pinta la escena activa -> 8x más rápido)
    Object.values(scenes).forEach(el => { el.style.display = 'none'; });

    // ---------- ACTO 1: 0.0 - 3.0s ----------
    if (t < 3.0) {
        scenes.s1.style.display = 'block';
        const c1 = document.getElementById('a1-cap-1');
        const c2 = document.getElementById('a1-cap-2');
        const pill = document.getElementById('a1-pill');

        if (t < 1.55) {
            const p = easeOutBack(t / 0.35);
            c1.style.opacity = String(clamp01(t / 0.2) * (t > 1.38 ? clamp01((1.55 - t) / 0.17) : 1));
            c1.style.transform = 'scale(' + lerp(0.88, 1.0, p) + ')';
            c2.style.opacity = '0';
        } else {
            c1.style.opacity = '0';
            const lt = t - 1.55;
            const p = easeOutBack(lt / 0.32);
            c2.style.opacity = String(clamp01(lt / 0.16));
            c2.style.transform = 'scale(' + lerp(0.86, 1.0, p) + ')';
        }
        const pp = easeOutCubic((t - 0.35) / 0.45);
        pill.style.opacity = String(pp);
        pill.style.transform = 'translateX(-50%) translateY(' + lerp(32, 0, pp) + 'px)';
        return;
    }

    // ---------- ACTO 2A: 3.0 - 5.8s ----------
    if (t < 5.8) {
        scenes.s2a.style.display = 'block';
        const lt = t - 3.0; // 0.0 -> 2.8s

        const mapCard = document.getElementById('map-card');
        const slideIn = easeOutCubic(lt / 0.42);
        mapCard.style.transform = 'translateY(' + lerp(90, 0, slideIn) + 'px)';
        mapCard.style.opacity = String(slideIn);

        const pin = document.getElementById('user-pin');
        const tHalo = document.getElementById('target-halo');
        const tDot = document.getElementById('target-dot');
        const gLine = document.getElementById('guess-line');
        const scorePill = document.getElementById('map-score-pill');
        const locPill = document.getElementById('map-loc-pill');
        const xpBox = document.getElementById('xp-bar-box');
        const xpFill = document.getElementById('xp-fill');

        if (lt >= 0.85) {
            const pDrop = easeOutBack((lt - 0.85) / 0.35);
            const py = lerp(165, 246, clamp01((lt - 0.85) / 0.25));
            pin.setAttribute('opacity', '1');
            pin.setAttribute('transform', 'translate(504,' + py + ') scale(' + lerp(1.35, 1.0, pDrop) + ')');
        } else {
            pin.setAttribute('opacity', '0');
        }

        if (lt >= 1.25) {
            const r = easeOutCubic((lt - 1.25) / 0.32);
            tHalo.setAttribute('opacity', String(r));
            tDot.setAttribute('opacity', String(r));
            gLine.setAttribute('opacity', String(r));
            scorePill.style.opacity = String(r);
            scorePill.style.transform = 'translateX(-50%) scale(' + lerp(0.82, 1.0, easeOutBack((lt - 1.25) / 0.35)) + ')';
            locPill.style.opacity = String(r);
            xpBox.style.opacity = String(r);
            xpFill.style.width = lerp(38, 100, easeOutCubic((lt - 1.35) / 0.9)) + '%';
        } else {
            tHalo.setAttribute('opacity', '0');
            tDot.setAttribute('opacity', '0');
            gLine.setAttribute('opacity', '0');
            scorePill.style.opacity = '0';
            locPill.style.opacity = '0';
            xpBox.style.opacity = '0';
        }
        return;
    }

    // ---------- ACTO 2B: 5.8 - 8.5s (1 vs 1 EN VIVO) ----------
    if (t < 8.5) {
        scenes.s2b.style.display = 'block';
        const lt = t - 5.8; // 0.0 -> 2.7s
        const roll = easeOutCubic(lt / 1.25);
        const me = Math.round(lerp(9620, 14520, roll));
        const riv = Math.round(lerp(9440, 13890, roll));
        document.getElementById('d-score-me').textContent = me.toLocaleString('es-AR');
        document.getElementById('d-score-rival').textContent = riv.toLocaleString('es-AR');

        const winCard = document.getElementById('duelo-win-card');
        if (lt >= 1.40) {
            const w = easeOutBack((lt - 1.40) / 0.36);
            winCard.style.opacity = String(clamp01((lt - 1.40) / 0.2));
            winCard.style.transform = 'scale(' + lerp(0.84, 1.0, w) + ')';
        } else {
            winCard.style.opacity = '0';
        }
        return;
    }

    // ---------- ACTO 3: 8.5 - 15.0s (SOBRE EVOLUTIVO + CARTA FUT) ----------
    if (t < 15.0) {
        scenes.s3.style.display = 'block';
        const lt = t - 8.5; // 0.0 -> 6.5s

        const packBox = document.getElementById('pack-box');
        const packShine = document.getElementById('pack-shine');
        const packFlash = document.getElementById('pack-flash');
        const packRays = document.getElementById('pack-rays');
        const cardHolder = document.getElementById('card-holder');
        const futCardEl = document.getElementById('fut-card-el');
        const unlockBadge = document.getElementById('unlock-badge');
        const clubCarousel = document.getElementById('club-carousel');
        const clubSub = document.getElementById('club-sub-pill');
        const capA = document.getElementById('a3-cap-top');
        const capB = document.getElementById('a3b-cap-top');

        // 3A-1 (0.0 -> 1.70s): Sobre vibrante generando tensión antes del estallido
        if (lt < 1.70) {
            capA.style.opacity = '1';
            capB.style.opacity = '0';
            packBox.style.opacity = '1';
            cardHolder.style.opacity = '0';
            unlockBadge.style.opacity = '0';
            clubCarousel.style.opacity = '0';
            clubSub.style.opacity = '0';
            packRays.style.opacity = String(lerp(0.15, 0.72, lt / 1.7));

            const enter = easeOutBack(lt / 0.35);
            let shakeX = 0, shakeRot = 0, sc = lerp(0.7, 1.0, enter);
            if (lt > 0.75) {
                const intensity = (lt - 0.75) / 0.95;
                shakeX = Math.sin(lt * 52) * 14 * intensity;
                shakeRot = Math.cos(lt * 48) * 4.5 * intensity;
                sc = 1.0 + 0.10 * intensity;
            }
            packBox.style.transform = 'translateX(' + shakeX + 'px) rotate(' + shakeRot + 'deg) scale(' + sc + ')';
            packShine.style.transform = 'translateX(' + lerp(-480, 480, (lt * 0.9) % 1) + 'px)';
            packFlash.style.opacity = lt > 1.50 ? String(clamp01((lt - 1.50) / 0.20)) : '0';
        }
        // 3A-2 (1.70 -> 3.70s): ¡EXPLOSIÓN! Revelación de Messi Ícono 99
        else if (lt < 3.70) {
            const rt = lt - 1.70;
            capA.style.opacity = '1';
            capB.style.opacity = '0';
            packBox.style.opacity = '0';
            packFlash.style.opacity = String(Math.max(0, 1 - rt / 0.42));
            packRays.style.opacity = String(0.65 + 0.15 * Math.sin(rt * 4));

            const pop = easeOutBack(rt / 0.42);
            cardHolder.style.opacity = '1';
            cardHolder.style.top = '430px';
            cardHolder.style.transform = 'scale(' + lerp(0.55, 1.04, pop) + ') rotate(' + lerp(-5, 0, pop) + 'deg)';

            futCardEl.className = 'fut-card';
            document.getElementById('fc-ovr').textContent = '96';
            document.getElementById('fc-pos').textContent = 'DC';
            document.getElementById('fc-club').src = ASSETS.real;
            document.getElementById('fc-avatar').src = ASSETS.mbappe;
            document.getElementById('fc-name').textContent = 'KIKI';
            document.getElementById('st1').textContent = '99'; document.getElementById('sk1').textContent = 'RIT';
            document.getElementById('st2').textContent = '95'; document.getElementById('sk2').textContent = 'TIR';
            document.getElementById('st3').textContent = '94'; document.getElementById('sk3').textContent = 'REG';
            document.getElementById('st4').textContent = '90'; document.getElementById('sk4').textContent = 'PAS';

            const ub = easeOutBack((rt - 0.35) / 0.35);
            unlockBadge.style.opacity = String(clamp01((rt - 0.35) / 0.2));
            unlockBadge.style.transform = 'translateX(-50%) scale(' + lerp(0.82, 1.0, ub) + ')';
            clubCarousel.style.opacity = '0';
            clubSub.style.opacity = '0';
        }
        // 3B (3.70 -> 6.50s): Personalización Carta FUT 2.0 cambiando clubes en vivo
        else {
            const ct = lt - 3.70; // 0.0 -> 2.8s
            capA.style.opacity = '0';
            capB.style.opacity = '1';
            packBox.style.opacity = '0';
            packFlash.style.opacity = '0';
            unlockBadge.style.opacity = '0';
            packRays.style.opacity = '0.32';

            cardHolder.style.opacity = '1';
            cardHolder.style.top = '390px';
            cardHolder.style.transform = 'scale(0.96)';

            // Cicla entre River (0-0.95s), Boca (0.95-1.9s) y Real Madrid Gold con Mbappé (1.9-2.8s)
            const clubs = [
                { cls: 'fut-card theme-river', ovr: '94', pos: 'DC', sh: ASSETS.river, av: ASSETS.julian, name: 'TU_CARTA #9', activeIdx: 0 },
                { cls: 'fut-card theme-boca',  ovr: '95', pos: 'DC', sh: ASSETS.boca,  av: ASSETS.tevez,  name: 'TU_CARTA #10', activeIdx: 1 },
                { cls: 'fut-card',             ovr: '96', pos: 'DC', sh: ASSETS.real,  av: ASSETS.mbappe, name: 'GALÁCTICO #9', activeIdx: 4 }
            ];
            const idx = ct < 0.95 ? 0 : ct < 1.90 ? 1 : 2;
            const c = clubs[idx];
            futCardEl.className = c.cls;
            document.getElementById('fc-ovr').textContent = c.ovr;
            document.getElementById('fc-pos').textContent = c.pos;
            document.getElementById('fc-club').src = c.sh;
            document.getElementById('fc-avatar').src = c.av;
            document.getElementById('fc-name').textContent = c.name;
            document.getElementById('st1').textContent = '24.8K'; document.getElementById('sk1').textContent = 'MAX';
            document.getElementById('st2').textContent = '54';    document.getElementById('sk2').textContent = 'PJ';
            document.getElementById('st3').textContent = '84%';   document.getElementById('sk3').textContent = 'WR';
            document.getElementById('st4').textContent = '42K';   document.getElementById('sk4').textContent = 'XP';

            const ccIn = easeOutCubic(ct / 0.35);
            clubCarousel.style.opacity = String(ccIn);
            clubSub.style.opacity = String(ccIn);
            for (let k = 0; k < 5; k++) {
                document.getElementById('cc-' + k).className = (k === c.activeIdx) ? 'club-chip active' : 'club-chip';
            }
        }
        return;
    }

    // ---------- ACTO 4A: 15.0 - 18.2s (PIZARRA TÁCTICA 4-3-3) ----------
    if (t < 18.2) {
        scenes.s4a.style.display = 'block';
        const lt = t - 15.0; // 0.0 -> 3.2s
        const messiNode = document.getElementById('messi-pitch-node');
        const edSlot = document.getElementById('ed-slot-glow');
        const grlPill = document.getElementById('grl-pill');
        const toast = document.getElementById('grl-boost-toast');

        // De 0.9s a 2.0s Kiki (Mbappé) viaja del banco al puesto DC (480, 175)
        const moveP = easeOutCubic((lt - 0.85) / 1.15);
        const mx = lerp(820, 480, moveP);
        const my = lerp(960, 175, moveP);
        const lift = (lt > 0.85 && lt < 2.0) ? (1 + 0.22 * Math.sin(moveP * Math.PI)) : 1.0;

        messiNode.style.left = mx + 'px';
        messiNode.style.top = my + 'px';
        messiNode.style.transform = 'scale(' + lift + ')';

        if (lt >= 2.02) {
            edSlot.style.opacity = '0';
            grlPill.textContent = 'GRL 92 🔥';
            grlPill.style.background = 'linear-gradient(135deg, #d97706, #fbbf24)';
            grlPill.style.color = '#1c1917';
            const tb = easeOutBack((lt - 2.02) / 0.32);
            toast.style.opacity = String(clamp01((lt - 2.02) / 0.2));
            toast.style.transform = 'translateX(-50%) scale(' + lerp(0.84, 1.0, tb) + ')';
        } else {
            edSlot.style.opacity = String(0.75 + 0.25 * Math.sin(lt * 8));
            grlPill.textContent = 'GRL 87';
            grlPill.style.background = 'linear-gradient(135deg, #059669, #10b981)';
            grlPill.style.color = '#ffffff';
            toast.style.opacity = '0';
        }
        return;
    }

    // ---------- ACTO 4B + 4C: 18.2 - 24.5s (SIMULADOR 2D + CAMPEÓN) ----------
    if (t < 24.5) {
        scenes.s4b.style.display = 'block';
        const lt = t - 18.2; // 0.0 -> 6.3s
        drawPitch2D(lt);

        const clockEl = document.getElementById('sim-clock-txt');
        const scoreEl = document.getElementById('sim-score-txt');
        const goalOv = document.getElementById('sim-goal-overlay');
        const tk2 = document.getElementById('tk-2');
        const tk3 = document.getElementById('tk-3');
        const champOv = document.getElementById('champ-overlay');

        if (lt < 1.1) clockEl.textContent = "86'";
        else if (lt < 2.2) clockEl.textContent = "87'";
        else if (lt < 3.15) clockEl.textContent = "88'";
        else clockEl.textContent = "89'";

        tk2.style.opacity = lt >= 1.25 ? '1' : '0.25';

        if (lt >= 3.15) {
            scoreEl.textContent = '2 - 1';
            scoreEl.style.color = '#fde68a';
            tk3.style.opacity = '1';
            const gPop = easeOutBack((lt - 3.15) / 0.32);
            goalOv.style.opacity = String(clamp01((lt - 3.15) / 0.18));
            goalOv.style.transform = 'scale(' + lerp(0.85, 1.0, gPop) + ')';
        } else {
            scoreEl.textContent = '1 - 1';
            scoreEl.style.color = '#ffffff';
            tk3.style.opacity = '0';
            goalOv.style.opacity = '0';
        }

        // 4C: Trofeo de Campeón (t=23.0 -> 24.5s, lt=4.8 -> 6.3s)
        if (lt >= 4.8) {
            goalOv.style.opacity = '0';
            const cp = easeOutBack((lt - 4.8) / 0.38);
            champOv.style.opacity = String(clamp01((lt - 4.8) / 0.22));
            champOv.style.transform = 'scale(' + lerp(0.88, 1.0, cp) + ')';
        } else {
            champOv.style.opacity = '0';
        }
        return;
    }

    // ---------- ACTO 5: 24.5 - 30.0s (PÓSTER + RANKING #1 + PREGUNTA) ----------
    scenes.s5.style.display = 'block';
    const lt = t - 24.5; // 0.0 -> 5.5s
    const pCard = document.getElementById('a5-poster');
    const rCard = document.getElementById('a5-ranking');
    const cta = document.getElementById('a5-cta');

    const pIn = easeOutCubic(lt / 0.45);
    const rIn = easeOutCubic((lt - 0.18) / 0.45);
    const cIn = easeOutBack((lt - 0.45) / 0.42);

    pCard.style.opacity = String(pIn);
    pCard.style.transform = 'translateY(' + lerp(55, 0, pIn) + 'px) rotate(-1.5deg)';

    rCard.style.opacity = String(rIn);
    rCard.style.transform = 'translateY(' + lerp(65, 0, rIn) + 'px) rotate(1.5deg)';

    cta.style.opacity = String(clamp01((lt - 0.45) / 0.25));
    cta.style.transform = 'scale(' + lerp(0.88, 1.0, cIn) + ')';
};
</script>
</body>
</html>`;
}

// ============================================================================
// 🖼️ PORTADA VIRAL ANTI-FUGA (1080x1920 · ZONA SEGURA 3:4 · CERO .COM)
// ============================================================================
async function generarPortada(browser, assets, outPath) {
    console.log('🖼️  Generando Portada Viral 9:16 (Zona Segura 3:4, CERO .com/spam)...');
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });

    // Extraemos un fotograma nítido del Monumental 2026 para el fondo
    const tempBg = path.join(__dirname, 'temp_promo_cover_bg.jpg');
    await runFFmpeg([
        '-y', '-ss', '4.0', '-i', VIDEO_MONUMENTAL,
        '-vframes', '1',
        '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,eq=brightness=-0.18:contrast=1.10:saturation=1.12',
        '-q:v', '2',
        tempBg
    ], 'Cover BG');
    const bgData = loadBase64(tempBg);
    try { fs.unlinkSync(tempBg); } catch (_) {}

    const html = `<!DOCTYPE html><html><head>
        <style>
            @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@700;800;900&display=swap');
            * { margin:0; padding:0; box-sizing:border-box; }
            body {
                width:1080px; height:1920px; overflow:hidden;
                font-family:'Outfit', sans-serif; color:#fff;
                background: #060b16;
                position:relative;
            }
            .bg { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
            .grad {
                position:absolute; inset:0;
                background: linear-gradient(180deg, rgba(6,11,22,0.88) 0%, rgba(6,11,22,0.38) 38%, rgba(6,11,22,0.55) 68%, rgba(6,11,22,0.95) 100%);
            }
            .safe-3-4 {
                position:absolute; top:240px; bottom:240px; left:64px; right:64px;
                display:flex; flex-direction:column; align-items:center; justify-content:space-between;
                text-align:center;
            }
            .eyebrow {
                background: rgba(16,185,129,0.22);
                border: 2.5px solid #34d399;
                color: #6ee7b7;
                font-size: 32px; font-weight: 900; letter-spacing: 2px;
                padding: 12px 32px; border-radius: 999px;
                box-shadow: 0 10px 30px rgba(0,0,0,0.5);
            }
            .headline {
                font-size: 86px; font-weight: 900; line-height: 1.03;
                letter-spacing: -1.5px;
                text-shadow: 0 8px 30px rgba(0,0,0,0.95);
            }
            .gold { color: #fbbf24; }
            .center-visual {
                position: relative;
                width: 960px;
                height: 610px;
                display:flex;
                align-items:center;
                justify-content:center;
            }
            .mini-card {
                width: 344px; height: 498px;
                border-radius: 32px 32px 110px 110px / 32px 32px 66px 66px;
                background: linear-gradient(155deg, #fffbeb 0%, #fbbf24 26%, #b45309 68%, #451a03 100%);
                border: 5px solid #fef3c7;
                box-shadow: 0 30px 90px rgba(245,158,11,0.6);
                position:relative;
                overflow:hidden;
                z-index: 3;
            }
            .mini-card img.av {
                position:absolute; top:44px; right:4px; width:232px; height:278px;
                object-fit:cover; object-position:top;
                -webkit-mask-image: linear-gradient(180deg, #000 78%, transparent 100%);
            }
            .side-pill {
                position:absolute;
                background: rgba(15,23,42,0.94);
                border: 2.5px solid rgba(56,189,248,0.65);
                border-radius: 22px;
                padding: 14px 20px;
                font-size: 25px; font-weight: 900;
                box-shadow: 0 18px 45px rgba(0,0,0,0.75);
                z-index: 5;
                white-space: nowrap;
            }
            .bottom-pill {
                background: linear-gradient(135deg, #059669, #10b981);
                border: 3px solid #a7f3d0;
                padding: 20px 44px;
                border-radius: 999px;
                font-size: 38px; font-weight: 900;
                color: #ffffff;
                box-shadow: 0 16px 45px rgba(16,185,129,0.55);
            }
        </style>
    </head><body>
        <img class="bg" src="${bgData}" alt="">
        <div class="grad"></div>
        <div class="safe-3-4">
            <div class="eyebrow">⚽ NUEVO JUEGO GRATIS · SIN DESCARGAR</div>

            <div class="headline">
                ARMÉ UN JUEGO<br>DE FÚTBOL...<br>
                <span class="gold">Y SE ME FUE DE<br>LAS MANOS 💀</span>
            </div>

            <div class="center-visual">
                <div class="side-pill" style="left:-8px; top:52px; transform:rotate(-5deg); border-color:#34d399; color:#6ee7b7;">📍 +450 Estadios 3D</div>
                <div class="side-pill" style="right:-8px; top:76px; transform:rotate(5deg); border-color:#fbbf24; color:#fde68a;">🃏 Sobres + Cracks</div>
                <div class="side-pill" style="left:-4px; bottom:46px; transform:rotate(4deg); border-color:#38bdf8; color:#7dd3fc;">⚔️ Duelos 1 vs 1</div>
                <div class="side-pill" style="right:-8px; bottom:36px; transform:rotate(-4deg); border-color:#f43f5e; color:#fda4af;">🏆 Modo Carrera 2D</div>

                <div class="mini-card">
                    <div style="position:absolute; top:30px; left:24px; text-align:center; color:#1e1b4b;">
                        <div style="font-size:66px; font-weight:900; line-height:0.9;">96</div>
                        <div style="font-size:24px; font-weight:900;">DC</div>
                        <img src="${assets.real}" style="width:52px; height:52px; object-fit:contain; margin-top:6px;">
                    </div>
                    <img class="av" src="${assets.mbappe}" alt="">
                    <div style="position:absolute; bottom:84px; left:22px; right:22px; background:rgba(15,23,42,0.90); border:2px solid #fef3c7; border-radius:14px; padding:7px; font-size:31px; font-weight:900; color:#fff;">
                        KIKI
                    </div>
                    <div style="position:absolute; bottom:28px; left:0; right:0; font-size:20px; font-weight:900; color:#fef3c7;">
                        ESTADIOS VIRTUALES
                    </div>
                </div>
            </div>

            <div class="bottom-pill">¿CON QUÉ CLUB ARRANCÁS? 👇</div>
        </div>
    </body></html>`;

    await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await Promise.race([
        page.evaluate(() => document.fonts.ready),
        new Promise(r => setTimeout(r, 4000))
    ]);
    await new Promise(r => setTimeout(r, 350));
    await page.screenshot({ path: outPath, type: 'jpeg', quality: 94 });
    await page.close();
    console.log(`   ✅ Portada guardada: ${outPath}`);
}

// ============================================================================
// 📝 TEXTOS DE PUBLICACIÓN ANTI-FUGA (4 VARIANTES + GUION OPCIONAL VOZ EN OFF)
// ============================================================================
function generarTextosPublicacion(outPath) {
    const content = `══════════════════════════════════════════════════════════════════════════════
PACK PROMO VIRAL 2.0 · ESTRATEGIA ANTI-FUGA TIKTOK / REELS / SHORTS
ESTADIOS VIRTUALES (Versión 2.0: StadiumGuessr + 1v1 + Sobres + Modo Carrera)
══════════════════════════════════════════════════════════════════════════════

🛡️ REGLA ANTI-ALGORITMO (MUY IMPORTANTE AL SUBIRLO A TIKTOK):
- NO escribas ".com", "www.", "link en bio" ni "entrá a mi página" en la descripción.
- Dejá que el algoritmo empuje el video por retención + comentarios + guardados.
- Si querés usar un audio tendencia de TikTok o grabar tu propia voz en off en 30s,
  tenés incluido el archivo: Promo_Estadios_Virtuales_2_0_SIN_AUDIO.mp4
- Si lo subís directo listo para publicar, usá: Promo_Estadios_Virtuales_2_0_CON_AUDIO.mp4


🔥 OPCIÓN 1: DEVLOG INDIE (LA QUE MÁS EMPUJA EL ALGORITMO)
------------------------------------------------------------------------------
Arranqué haciendo un jueguito simple para adivinar canchas desde el aire… y terminé metiendo sobres de jugadores reales, cartas personalizadas, duelos 1 vs 1 en vivo y un Modo Carrera completo con simulador de partidos 💀⚽

Lo más loco es que corre directo en el celu, gratis y sin descargar absolutamente nada.

¿Con qué club arrancás tu Modo Carrera y cuál sería tu primer fichaje? Te leo abajo 👇

#futbol #estadios #modocarrera #futbolargentino #gamingfutbol #indiedev #estadiosvirtuales


⚡ OPCIÓN 2: VICIO PURO (RETENCIÓN + GUARDADOS)
------------------------------------------------------------------------------
Te aviso antes de arrancar: cuando abrís el primer sobre y metés a tu estrella en el 4-3-3 del Modo Carrera no podés frenar 🃏🔥

Adivinás estadios en el mapa, ganás duelos 1 vs 1 contra amigos, desbloqueás cracks reales y definís copas minuto a minuto desde el navegador del celu.

¿Sos más de adivinar canchas al metro exacto o de armar el equipo para salir campeón? Comentá 👇⚽

#futbol #modocarrera #ultimateteam #stadiumguessr #estadiosvirtuales #tiktokfutbol


🏆 OPCIÓN 3: COMPETITIVA (DUELOS 1 vs 1 + RANKING DIARIO)
------------------------------------------------------------------------------
Mandale este video al amigo que se cree que sabe más de fútbol que vos ⚔️🏟️

Tienen Duelos 1 vs 1 en vivo, Reto Diario con Ranking y premio para el #1, sobres evolutivos y Modo Carrera con Liga de 20 fechas. Todo gratis y sin instalar nada.

¿Quién gana el primer 1 vs 1 en tu grupo? Etiquetalo o dejá tu club en comentarios 👇🔥

#futbol #1vs1 #futboleros #estadios #modocarrera #estadiosvirtuales


💬 OPCIÓN 4: CORTA Y DIRECTA (IDEAL PARA REELS / SHORTS)
------------------------------------------------------------------------------
Adivinás estadios 3D ➔ abrís sobres ➔ armás tu 11 titular ➔ ganás copas en vivo minuto a minuto 🏆⚽

Gratis, directo en el celu y sin bajar ninguna app. ¿Con qué club arrancás tu Carrera? 👇

#futbol #estadiosvirtuales #modocarrera #futbolargentino #gaming


📌 COMENTARIO FIJADO RECOMENDADO (SIN URL PARA NO FRENAR EL ALCANCE):
------------------------------------------------------------------------------
1. «Para los que preguntan cómo se llama: se llama Estadios Virtuales (el mismo nombre de este perfil ⚽🏟️). ¿Con qué equipo arrancan su Modo Carrera?»
2. «El que clave más de 24.000 puntos en el Reto Diario de hoy tiene premio #1 en el ranking 👀🔥»


🎙️ GUION OPCIONAL DE 30 SEGUNDOS (SI QUERÉS GRABAR TU VOZ SOBRE LA VERSIÓN SIN AUDIO):
------------------------------------------------------------------------------
[00-03s] "Armé un juego de fútbol gratis donde adivinás canchas desde el aire… pero se me fue de las manos."
[03-08s] "Arrancás adivinando estadios en el mapa o jugando mano a mano 1 vs 1 en vivo contra tus amigos…"
[08-15s] "…pero lo más vicioso no es adivinar: cada vez que ganás, abrís sobres y desbloqueás jugadores reales para tu propia Carta FUT."
[15-24s] "Y con esos cracks armás tu once titular en el Modo Carrera, jugás ligas de 20 fechas y definís copas en vivo minuto a minuto."
[24-30s] "Corre gratis directo en el celu sin descargar nada. ¿Con qué club arrancás tu Modo Carrera? Te leo abajo."
`;
    fs.writeFileSync(outPath, content, 'utf8');
    console.log(`   ✅ Textos guardados: ${outPath}`);
}

// ============================================================================
// 🚀 PIPELINE PRINCIPAL
// ============================================================================
async function main() {
    const t0 = Date.now();
    if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

    const outVideoAudio  = path.join(OUTPUT_DIR, 'Promo_Estadios_Virtuales_2_0_CON_AUDIO.mp4');
    const outVideoSilent = path.join(OUTPUT_DIR, 'Promo_Estadios_Virtuales_2_0_SIN_AUDIO.mp4');
    const outCover       = path.join(OUTPUT_DIR, 'Portada_Promo_2_0.jpg');
    const outTexts       = path.join(OUTPUT_DIR, 'TEXTOS_PUBLICACION.txt');

    const tempBaseMp4    = path.join(__dirname, 'temp_promo20_base3d.mp4');
    const tempArenaBgPng = path.join(__dirname, 'temp_promo20_arena_bg.png');
    const tempRawWav     = path.join(__dirname, 'temp_promo20_raw.wav');
    const tempMasterM4a  = path.join(__dirname, 'temp_promo20_master.m4a');

    // 1. Cargar assets reales del sitio 2.0 en memoria (Base64)
    console.log('📦 Cargando escudos, avatares y trofeo reales del sitio 2.0...');
    const assets = {
        logo:     loadBase64(path.join(ESCUDOS_DIR, 'Logo.webp')),
        river:    loadBase64(path.join(ESCUDOS_DIR, 'River.webp')),
        boca:     loadBase64(path.join(ESCUDOS_DIR, 'Boca.webp')),
        racing:   loadBase64(path.join(ESCUDOS_DIR, 'Racing.webp')),
        barca:    loadBase64(path.join(ESCUDOS_DIR, 'Barca.webp')),
        real:     loadBase64(path.join(ESCUDOS_DIR, 'Real.webp')),
        city:     loadBase64(path.join(ESCUDOS_DIR, 'manchestercity.webp')),
        mbappe:   loadBase64(path.join(ROOT_DIR, '4.webp')),
        julian:   loadBase64(path.join(ROOT_DIR, '19.webp')),
        tevez:    loadBase64(path.join(ROOT_DIR, '27.webp')),
        dibu:     loadBase64(path.join(ROOT_DIR, '24.webp')),
        lisandro: loadBase64(path.join(ROOT_DIR, '22.webp')),
        cuti:     loadBase64(path.join(ROOT_DIR, '16.webp')),
        otamendi: loadBase64(path.join(ROOT_DIR, '21.webp')),
        medel:    loadBase64(path.join(ROOT_DIR, '61.webp')),
        depaul:   loadBase64(path.join(ROOT_DIR, '18.webp')),
        enzo:     loadBase64(path.join(ROOT_DIR, '17.webp')),
        valverde: loadBase64(path.join(ROOT_DIR, '12.webp')),
        vini:     loadBase64(path.join(ROOT_DIR, '7.webp')),
        scaloni:  loadBase64(path.join(ROOT_DIR, '45.webp')),
        trofeo:   loadBase64(path.join(__dirname, 'trofeo_cropped.webp')),
        mapImg:   ''
    };

    const soloPortada = process.argv.includes('--solo-portada');
    if (soloPortada) {
        const browser = await puppeteer.launch({
            executablePath: CHROME_PATH,
            headless: 'new',
            args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
        });
        try {
            await generarPortada(browser, assets, outCover);
            generarTextosPublicacion(outTexts);
        } finally {
            await browser.close();
        }
        return;
    }

    // 2. Generar Audio de Estudio + Mastering FFmpeg (-14 LUFS, Stereo 48kHz 192k)
    console.log('🎵 Generando audio musical de estudio (48 kHz Estéreo · Groove 116 BPM · Reverb real)...');
    fs.writeFileSync(tempRawWav, generarAudioEstudio(DURATION));
    await runFFmpeg([
        '-y',
        '-i', tempRawWav,
        '-af', 'highpass=f=32,lowpass=f=13800,equalizer=f=280:t=q:w=1.2:g=-1.5,equalizer=f=3200:t=q:w=1.5:g=1.0,acompressor=threshold=-16dB:ratio=2.2:attack=15:release=140:makeup=2,alimiter=limit=0.90,loudnorm=I=-14:TP=-1.5:LRA=7',
        '-c:a', 'aac',
        '-b:a', '192k',
        '-ar', '48000',
        '-ac', '2',
        tempMasterM4a
    ], 'Mastering Audio');
    console.log('   ✅ Audio masterizado a -14 LUFS (Estéreo 48 kHz 192 kbps).');

    // 3. Lanzar Chrome para Fondo Arena + Mapa Leaflet + Captura 900 frames + Portada
    const browser = await puppeteer.launch({
        executablePath: CHROME_PATH,
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
    });

    try {
        await generarFondoArena20(browser, tempArenaBgPng);
        await generarBaseVideos3D(tempBaseMp4, tempArenaBgPng);
        assets.mapImg = await capturarMapaMonumental(browser);

        // 5. Renderizar los 900 frames animados UI 30fps por pipe directo a FFmpeg sobre Base 3D -> SIN_AUDIO.mp4
        console.log(`🎬 Renderizando ${TOTAL_FRAMES} frames animados 9:16 (30 fps) sobre los estadios 3D reales...`);
        const page = await browser.newPage();
        await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
        await page.setContent(buildTimelineHTML(assets), { waitUntil: 'domcontentloaded', timeout: 30000 });
        await Promise.race([
            page.evaluate(() => document.fonts.ready),
            new Promise(r => setTimeout(r, 4000))
        ]);

        await new Promise((resolve, reject) => {
            const ff = spawn('ffmpeg', [
                '-y',
                '-i', tempBaseMp4,
                '-f', 'image2pipe',
                '-vcodec', 'png',
                '-r', String(FPS),
                '-i', 'pipe:0',
                '-filter_complex', '[0:v][1:v]overlay=0:0:shortest=1,format=yuv420p[v]',
                '-map', '[v]',
                '-c:v', 'libx264',
                '-preset', 'fast',
                '-crf', '18',
                '-pix_fmt', 'yuv420p',
                '-colorspace', 'bt709',
                '-color_primaries', 'bt709',
                '-color_trc', 'bt709',
                '-movflags', '+faststart',
                outVideoSilent
            ], { stdio: ['pipe', 'ignore', 'pipe'] });

            let errLog = '';
            ff.stderr.on('data', d => { errLog += d.toString(); });
            ff.on('close', code => {
                if (code === 0) resolve();
                else reject(new Error(`FFmpeg compositor falló (${code}):\n${errLog.slice(-1500)}`));
            });

            // Reutiliza captura PNG en tramos 100% estáticos (mientras el video 3D de fondo sigue corriendo a 30fps)
            function getStaticHoldKey(t) {
                if (t >= 0.85 && t <= 1.35) return 'a1_hold1';
                if (t >= 1.95 && t < 3.00)  return 'a1_hold2';
                if (t >= 5.30 && t < 5.80)  return 'a2a_hold';
                if (t >= 7.65 && t < 8.50)  return 'a2b_hold';
                if (t >= 12.60 && t <= 13.10) return 'a3b_c0';
                if (t >= 13.20 && t <= 14.05) return 'a3b_c1';
                if (t >= 14.15 && t < 15.00)  return 'a3b_c2';
                if (t >= 17.45 && t < 18.20)  return 'a4a_hold';
                if (t >= 23.45 && t < 24.50)  return 'a4c_hold';
                if (t >= 25.45 && t <= 30.00) return 'a5_hold';
                return null;
            }

            (async () => {
                try {
                    const cdp = await page.createCDPSession();
                    await cdp.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
                    let lastHoldKey = null;
                    let lastHoldBuf = null;
                    for (let f = 0; f < TOTAL_FRAMES; f++) {
                        const t = f / FPS;
                        const holdKey = getStaticHoldKey(t);
                        let pngBuf;
                        if (holdKey && holdKey === lastHoldKey && lastHoldBuf) {
                            pngBuf = lastHoldBuf;
                        } else {
                            await page.evaluate(ts => window.setFrame(ts), t);
                            const { data } = await cdp.send('Page.captureScreenshot', {
                                format: 'png',
                                optimizeForSpeed: true
                            });
                            pngBuf = Buffer.from(data, 'base64');
                            lastHoldKey = holdKey;
                            lastHoldBuf = holdKey ? pngBuf : null;
                        }
                        if (!ff.stdin.write(pngBuf)) {
                            await new Promise(res => ff.stdin.once('drain', res));
                        }
                        if (f % 90 === 0 || f === TOTAL_FRAMES - 1) {
                            const pct = Math.round(((f + 1) / TOTAL_FRAMES) * 100);
                            console.log(`   🎞️  Progreso render: ${f + 1}/${TOTAL_FRAMES} frames (${pct}%) · t=${t.toFixed(1)}s`);
                        }
                    }
                    ff.stdin.end();
                } catch (e) {
                    try { ff.kill('SIGKILL'); } catch (_) {}
                    reject(e);
                }
            })();
        });
        await page.close();
        console.log(`   ✅ Versión SIN AUDIO lista: ${outVideoSilent}`);

        // 6. Muxear versión CON AUDIO sin recomprimir video (-c:v copy)
        console.log('🔊 Ensamblando versión CON AUDIO masterizado (-c:v copy)...');
        await runFFmpeg([
            '-y',
            '-i', outVideoSilent,
            '-i', tempMasterM4a,
            '-c:v', 'copy',
            '-c:a', 'copy',
            '-shortest',
            '-movflags', '+faststart',
            outVideoAudio
        ], 'Mux Final Audio');
        console.log(`   ✅ Versión CON AUDIO lista: ${outVideoAudio}`);

        // 7. Portada 9:16 + Textos Anti-Fuga
        await generarPortada(browser, assets, outCover);
        generarTextosPublicacion(outTexts);

    } finally {
        await browser.close();
        // Limpieza estricta de temporales
        for (const tmp of [tempBaseMp4, tempArenaBgPng, tempRawWav, tempMasterM4a]) {
            try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch (_) {}
        }
    }

    const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
    console.log('\n🎉 ====================================================================');
    console.log(`🎉 PACK PROMO VIRAL 2.0 COMPLETADO EN ${elapsed}s`);
    console.log(`📁 Carpeta: ${OUTPUT_DIR}`);
    console.log('🎉 ====================================================================');
}

main().catch(err => {
    console.error('❌ ERROR CRÍTICO:', err);
    process.exit(1);
});
