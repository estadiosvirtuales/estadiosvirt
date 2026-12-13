const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

console.log('🔥 ====================================================================');
console.log('🔥 VIRAL #1 · TRAMPA DE EGO ("El 90% falla el #3 💀⚽" + GIRO SOBRE/11)');
console.log('🔥 22.0s · 1080x1920 · 30 FPS · ESTÉTICA 100% NATIVA TIKTOK (ZERO AD)');
console.log('🔥 ====================================================================\n');

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ROOT_DIR = path.join(__dirname, '..');
const ESCUDOS_DIR = path.join(ROOT_DIR, 'escudos');

const OUTPUT_DIR = fs.existsSync("E:\\Google earth studio\\videos para mostrar")
    ? "E:\\Google earth studio\\videos para mostrar\\PROMOS 2.0\\VIRAL-01-TRAMPA-EGO"
    : path.join(ROOT_DIR, 'videos_output', 'PROMOS 2.0', 'VIRAL-01-TRAMPA-EGO');

const VIDEO_1_BOMBONERA   = "E:\\Google earth studio\\Argentina\\Subidos\\A\\Bombonera(listo)\\Bombonera(listo)\\bombonera.mp4";
const VIDEO_2_OLD_TRAFFORD = "E:\\Google earth studio\\Inglaterra\\Bloque A\\Old Trafford_ Manchester United.mp4";
const VIDEO_3_BEIRA_RIO    = "E:\\Google earth studio\\Brasil\\Estadio Beira-Rio_ Internacional.mp4";

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const DURATION = 22.0;
const TOTAL_FRAMES = Math.round(DURATION * FPS); // 660 frames

function loadBase64(filePath) {
    try {
        if (!fs.existsSync(filePath)) {
            console.warn('   ⚠️ Asset no encontrado:', filePath);
            return '';
        }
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
// 🔊 SOLO SFX TÁCTILES LIMPIOS DE JUEGO (CERO MÚSICA SINTETIZADA · CERO WHOOSH)
// Diseñado para sumarle en TikTok un audio tendencia real (al 20-30%) o TU VOZ!
// ============================================================================
function generarSoloSFXJuego(durationSec = 22.0) {
    const SR = 48000;
    const N = Math.floor(SR * durationSec);
    const L = new Float64Array(N);
    const R = new Float64Array(N);

    function addTone(startSec, durSec, freq, amp = 0.22, decay = 8.0, pan = 0) {
        const s0 = Math.max(0, Math.floor(startSec * SR));
        const s1 = Math.min(N, Math.floor((startSec + durSec) * SR));
        const gL = Math.cos((pan + 1) * Math.PI * 0.25);
        const gR = Math.sin((pan + 1) * Math.PI * 0.25);
        for (let i = s0; i < s1; i++) {
            const t = (i - s0) / SR;
            const atk = Math.min(1, t / 0.005);
            const env = Math.exp(-t * decay);
            const v = (Math.sin(2 * Math.PI * freq * t) + 0.16 * Math.sin(4 * Math.PI * freq * t) * Math.exp(-t * 18)) * atk * env * amp;
            L[i] += v * gL;
            R[i] += v * gR;
        }
    }

    // Soft wooden countdown tick (ZERO harsh beep!)
    function addSoftTick(tSec, pitch = 680) {
        addTone(tSec, 0.075, pitch, 0.20, 42, 0);
        addTone(tSec, 0.045, pitch * 1.5, 0.08, 65, 0.1);
    }

    // Tactile map pin drop + crisp positive chime
    function addPinHit(tSec, baseFreq = 523.25) {
        // Soft pop
        const s0 = Math.max(0, Math.floor(tSec * SR));
        const len = Math.floor(0.09 * SR);
        for (let i = 0; i < len && s0 + i < N; i++) {
            const t = i / SR;
            const f = 540 - (i / len) * 320;
            const v = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 28) * 0.24;
            L[s0 + i] += v; R[s0 + i] += v;
        }
        // Warm 2-note marimba ding
        addTone(tSec + 0.04, 0.45, baseFreq, 0.18, 6.5, -0.15);
        addTone(tSec + 0.10, 0.55, baseFreq * 1.5, 0.18, 5.5, 0.15);
    }

    // Warm golden harp bloom for Pack Reveal (ZERO whoosh!)
    function addGoldenChord(tSec, freqs, spacing = 0.032, amp = 0.15, decay = 2.6) {
        freqs.forEach((f, idx) => {
            const pan = -0.35 + (idx / Math.max(1, freqs.length - 1)) * 0.70;
            addTone(tSec + idx * spacing, 1.35, f, amp, decay, pan);
        });
    }

    // RONDA 1 (Monumental: 0.0 - 5.2s) -> ticks at 0.9, 1.6, 2.3 -> reveal pin at 3.0
    addSoftTick(0.90, 620); addSoftTick(1.60, 680); addSoftTick(2.30, 760);
    addPinHit(3.00, 523.25);

    // RONDA 2 (Etihad: 5.2 - 10.4s) -> ticks at 6.1, 6.8, 7.5 -> reveal pin at 8.2
    addSoftTick(6.10, 620); addSoftTick(6.80, 680); addSoftTick(7.50, 760);
    addPinHit(8.20, 587.33);

    // RONDA 3 (LA TRAMPA Beira-Rio: 10.4 - 16.4s) -> tension ticks at 11.4, 12.2, 13.0 -> reveal pin at 13.8
    addSoftTick(11.40, 640); addSoftTick(12.20, 720); addSoftTick(13.00, 820);
    addPinHit(13.80, 659.25);

    // GIRO SECRETO (16.4 - 22.0s): Sobre Élite vibrando -> explosión dorada KIKI 96 (17.9s) -> encaje 4-3-3 (20.1s)
    addSoftTick(16.65, 520); addSoftTick(17.10, 620); addSoftTick(17.50, 740);
    addGoldenChord(17.90, [261.63, 329.63, 392.00, 523.25, 659.25], 0.028, 0.14, 2.5);
    addPinHit(20.15, 659.25);

    const out = Buffer.alloc(44 + N * 4);
    out.write('RIFF', 0); out.writeUInt32LE(36 + N * 4, 4); out.write('WAVE', 8);
    out.write('fmt ', 12); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20);
    out.writeUInt16LE(2, 22); out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 4, 28);
    out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34);
    out.write('data', 36); out.writeUInt32LE(N * 4, 40);

    for (let i = 0; i < N; i++) {
        const sL = Math.tanh(L[i] * 1.1) * 0.85;
        const sR = Math.tanh(R[i] * 1.1) * 0.85;
        out.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sL * 32767))), 44 + i * 4);
        out.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sR * 32767))), 44 + i * 4 + 2);
    }
    return out;
}

// ============================================================================
// 🗺️ CAPTURAR 3 MAPAS LEAFLET REALES (CON TILES 100% CARGADOS)
// ============================================================================
async function capturarMapaLeaflet(browser, lat, lng, zoom = 14) {
    const page = await browser.newPage();
    await page.setViewport({ width: 920, height: 390, deviceScaleFactor: 2 });
    const html = `<!DOCTYPE html><html><head>
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
            * { margin:0; padding:0; box-sizing:border-box; }
            html, body, #map { width:920px; height:390px; background:#0f172a; overflow:hidden; }
            .leaflet-control-attribution { display:none !important; }
        </style>
    </head><body>
        <div id="map"></div>
        <script>
            window.tilesDone = false;
            const map = L.map('map', { zoomControl: false, attributionControl: false }).setView([${lat}, ${lng}], ${zoom});
            const tl = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(map);
            tl.on('load', () => { window.tilesDone = true; });
        </script>
    </body></html>`;
    await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => window.tilesDone === true, { timeout: 20000 }).catch(() => {});
    await new Promise(r => setTimeout(r, 700));
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    await page.close();
    return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

// ============================================================================
// 🎥 BASE DE VIDEO 3D SIN BORDES FEOS NI MARCAS DE AGUA (22.0s · 1080x1920)
//   - 0.0 - 5.2s (5.2s): Mâs Monumental 2026 sin sombras (ángulo limpio, sin spoiler de letras en el seg 0!)
//   - 5.2 - 10.4s (5.2s): Etihad Stadium (recorte limpio 100% sin marca de agua Google Earth!)
//   - 10.4 - 16.4s (6.0s): Beira-Rio 3D (LA TRAMPA: parece de Qatar/Europa!)
//   - 16.4 - 22.0s (5.6s): Fondo arena oscuro con bokeh del Beira-Rio para el giro Sobre Élite + 4-3-3
// ============================================================================
async function generarBaseVideos3D(tempBaseMp4) {
    console.log('🎥 Preparando base cinemática 9:16 (La Bombonera + Old Trafford + Beira-Rio 3D)...');
    for (const v of [VIDEO_1_BOMBONERA, VIDEO_2_OLD_TRAFFORD, VIDEO_3_BEIRA_RIO]) {
        if (!fs.existsSync(v)) throw new Error(`Falta video aéreo: ${v}`);
    }

    const filter = [
        // Clip 1 (0.0 - 5.2s): La Bombonera (t=7.0..12.2s, ángulo aéreo abierto perfecto sin watermark Google Earth)
        `[0:v]fps=30,crop=iw*0.84:ih*0.80:iw*0.08:ih*0.04,split=2[m1_bg][m1_fg]`,
        `[m1_bg]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,boxblur=6:2,scale=1080:1920:flags=bilinear,eq=brightness=-0.26:saturation=0.95[m1_b]`,
        `[m1_fg]scale=1080:760:force_original_aspect_ratio=increase,crop=1080:760,eq=contrast=1.06:saturation=1.10[m1_f]`,
        `[m1_b][m1_f]overlay=0:450,setsar=1,trim=duration=5.2,setpts=PTS-STARTPTS[c1]`,

        // Clip 2 (5.2 - 10.4s): Old Trafford (t=12.0..17.2s, toma aérea épica sin watermark ni spoiler frontal)
        `[1:v]fps=30,crop=iw*0.84:ih*0.80:iw*0.08:ih*0.04,split=2[m2_bg][m2_fg]`,
        `[m2_bg]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,boxblur=6:2,scale=1080:1920:flags=bilinear,eq=brightness=-0.28:saturation=0.95[m2_b]`,
        `[m2_fg]scale=1080:760:force_original_aspect_ratio=increase,crop=1080:760,eq=contrast=1.06:saturation=1.10[m2_f]`,
        `[m2_b][m2_f]overlay=0:450,setsar=1,trim=duration=5.2,setpts=PTS-STARTPTS[c2]`,

        // Clip 3 (10.4 - 16.4s): Beira-Rio 3D (LA TRAMPA — techo blanco futurista junto al lago!)
        `[2:v]fps=30,split=2[m3_bg][m3_fg]`,
        `[m3_bg]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,boxblur=6:2,scale=1080:1920:flags=bilinear,eq=brightness=-0.26:saturation=0.95[m3_b]`,
        `[m3_fg]scale=1080:760:force_original_aspect_ratio=increase,crop=1080:760,eq=contrast=1.06:saturation=1.10[m3_f]`,
        `[m3_b][m3_f]overlay=0:450,setsar=1,trim=duration=6.0,setpts=PTS-STARTPTS[c3]`,

        // Clip 4 (16.4 - 22.0s): Fondo bokeh oscuro cinemático de Old Trafford para el giro Sobre Élite + 4-3-3
        `[3:v]fps=30,crop=iw*0.84:ih*0.80:iw*0.08:ih*0.04,scale=270:480:force_original_aspect_ratio=increase,crop=270:480,boxblur=7:2,scale=1080:1920:flags=bilinear,eq=brightness=-0.42:saturation=0.80,setsar=1,trim=duration=5.6,setpts=PTS-STARTPTS[c4]`,

        `[c1][c2][c3][c4]concat=n=4:v=1:a=0,format=yuv420p[vout]`
    ].join(';');

    await runFFmpeg([
        '-y',
        '-ss', '7.0',  '-t', '5.5', '-i', VIDEO_1_BOMBONERA,
        '-ss', '12.0', '-t', '5.5', '-i', VIDEO_2_OLD_TRAFFORD,
        '-ss', '3.0',  '-t', '6.3', '-i', VIDEO_3_BEIRA_RIO,
        '-ss', '18.0', '-t', '5.9', '-i', VIDEO_2_OLD_TRAFFORD,
        '-filter_complex', filter,
        '-map', '[vout]',
        '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '16',
        '-pix_fmt', 'yuv420p',
        tempBaseMp4
    ], 'Base 3D Viral 01');
    console.log('   ✅ Base cinemática lista (22.0s exactos).');
}

// ============================================================================
// 🎨 OVERLAY HTML 100% NATIVO TIKTOK (ZERO ESTÉTICA DE ANUNCIO!)
// ============================================================================
function buildHTML(assets) {
    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<style>
    @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@700;800;900&display=swap');
    * { margin:0; padding:0; box-sizing:border-box; }
    html, body {
        width:1080px; height:1920px; overflow:hidden; background:transparent;
        font-family:'Outfit', system-ui, sans-serif; color:#ffffff;
        -webkit-font-smoothing:antialiased;
    }
    #stage { position:relative; width:1080px; height:1920px; overflow:hidden; }

    /* Fusión suave superior e inferior sobre la toma 1080x760 (y=450..1210) para que NO parezca una cajita pegada */
    .stadium-feather-top {
        position:absolute; top:446px; left:0; width:1080px; height:95px;
        background:linear-gradient(180deg, rgba(6,11,22,0.85) 0%, rgba(6,11,22,0) 100%);
        pointer-events:none;
    }
    .stadium-feather-bot {
        position:absolute; top:1120px; left:0; width:1080px; height:98px;
        background:linear-gradient(0deg, rgba(6,11,22,0.88) 0%, rgba(6,11,22,0) 100%);
        pointer-events:none;
    }

    /* ===== TEXTO NATIVO ESTILO TIKTOK / CAPCUT (SIN TARJETAS DE ANUNCIO!) ===== */
    .tt-native-wrap {
        position:absolute; left:52px; right:52px; text-align:center; z-index:40;
    }
    .tt-sticker-white {
        display:inline-block;
        background:#ffffff; color:#09090b;
        font-size:58px; font-weight:900; line-height:1.12; letter-spacing:-0.8px;
        padding:12px 26px; border-radius:16px;
        box-shadow:0 10px 30px rgba(0,0,0,0.55);
    }
    .tt-sticker-red {
        display:inline-block;
        background:#dc2626; color:#ffffff;
        font-size:44px; font-weight:900; line-height:1.1; letter-spacing:0.2px;
        padding:10px 24px; border-radius:14px;
        box-shadow:0 10px 26px rgba(220,38,38,0.45);
    }
    .tt-outline-text {
        font-size:56px; font-weight:900; line-height:1.12; letter-spacing:-0.6px;
        color:#ffffff;
        -webkit-text-stroke: 3px #000000;
        paint-order: stroke fill;
        text-shadow: 0 6px 18px rgba(0,0,0,0.92);
    }
    .tt-outline-text .y { color:#fde047; }
    .tt-outline-text .g { color:#4ade80; }

    /* Indicador minimalista de nivel + barra de progreso 3 rondas */
    .round-hud {
        position:absolute; top:135px; left:60px; right:60px;
        display:flex; align-items:center; justify-content:space-between; z-index:35;
    }
    .level-tag {
        font-size:32px; font-weight:900; padding:10px 24px; border-radius:14px;
        box-shadow:0 8px 24px rgba(0,0,0,0.5); letter-spacing:0.5px;
    }
    .level-easy { background:#16a34a; color:#ffffff; }
    .level-med  { background:#eab308; color:#09090b; }
    .level-hard { background:#dc2626; color:#ffffff; }

    .score-chip {
        background:rgba(9,9,11,0.82); border:2px solid rgba(255,255,255,0.22);
        padding:10px 22px; border-radius:14px; font-size:30px; font-weight:900; color:#fde047;
    }

    /* Cuenta regresiva limpia flotante sobre la esquina superior derecha del estadio */
    .countdown-bubble {
        position:absolute; top:480px; right:42px;
        width:118px; height:118px; border-radius:50%;
        background:rgba(9,9,11,0.84); border:4px solid #fde047;
        display:flex; align-items:center; justify-content:center;
        font-size:66px; font-weight:900; color:#fde047;
        box-shadow:0 12px 32px rgba(0,0,0,0.7); z-index:35;
    }

    /* Mapa Leaflet compacto abajo (zona segura TikTok: y=1235..1625 -> NUNCA tapado por descripción!) */
    .map-pop {
        position:absolute; top:1235px; left:64px; width:952px; height:388px;
        border-radius:24px; overflow:hidden;
        border:3px solid #22c55e;
        box-shadow:0 22px 55px rgba(0,0,0,0.78);
        background:#0f172a; z-index:30;
    }
    .map-pop img { width:100%; height:100%; object-fit:cover; display:block; }
    .map-top-badge {
        position:absolute; top:16px; left:50%; transform:translateX(-50%);
        background:#16a34a; color:#ffffff; border:2px solid #bbf7d0;
        padding:9px 26px; border-radius:999px; font-size:29px; font-weight:900;
        white-space:nowrap; box-shadow:0 8px 24px rgba(0,0,0,0.55);
    }
    .map-bot-badge {
        position:absolute; bottom:16px; left:50%; transform:translateX(-50%);
        background:rgba(9,9,11,0.92); color:#ffffff; border:1.5px solid rgba(255,255,255,0.22);
        padding:9px 24px; border-radius:14px; font-size:27px; font-weight:900;
        white-space:nowrap;
    }

    /* ===== GIRO SECRETO (16.4 - 22.0s): SOBRE ÉLITE -> KIKI 96 -> 4-3-3 ===== */
    #twist-layer { position:absolute; inset:0; display:none; z-index:45; }

    .pack-shell {
        position:absolute; top:480px; left:50%; width:450px; height:640px; margin-left:-225px;
        border-radius:32px;
        background:linear-gradient(155deg, #fde68a 0%, #f59e0b 30%, #92400e 68%, #451a03 100%);
        border:5px solid #fef3c7;
        box-shadow:0 30px 90px rgba(245,158,11,0.6), inset 0 0 40px rgba(255,255,255,0.42);
        display:flex; flex-direction:column; align-items:center; justify-content:space-between;
        padding:40px 28px; overflow:hidden;
    }
    .pack-shine { position:absolute; inset:-80px; background:linear-gradient(115deg, transparent 36%, rgba(255,255,255,0.52) 50%, transparent 64%); }

    .fut-card {
        position:relative; width:500px; height:720px;
        border-radius:36px 36px 170px 170px / 36px 36px 86px 86px;
        background:linear-gradient(155deg, #fffbeb 0%, #fbbf24 22%, #b45309 62%, #451a03 100%);
        border:5px solid #fef3c7;
        box-shadow:0 32px 100px rgba(245,158,11,0.65), inset 0 0 40px rgba(255,255,255,0.45);
        overflow:hidden; color:#1e1b4b;
    }
    .fut-ovr-col { position:absolute; top:42px; left:40px; display:flex; flex-direction:column; align-items:center; z-index:4; }
    .fut-ovr-num { font-size:94px; font-weight:900; line-height:0.9; letter-spacing:-3px; }
    .fut-pos-lbl { font-size:34px; font-weight:900; margin-top:4px; }
    .fut-club-img { width:74px; height:74px; object-fit:contain; margin-top:12px; }
    .fut-player-img {
        position:absolute; top:52px; right:10px; width:335px; height:390px;
        object-fit:cover; object-position:top center; z-index:3;
        -webkit-mask-image:linear-gradient(180deg, #000 78%, transparent 100%);
    }
    .fut-name-plate {
        position:absolute; top:436px; left:26px; right:26px; text-align:center;
        font-size:46px; font-weight:900; color:#ffffff;
        background:rgba(15,23,42,0.86); border:2px solid rgba(254,243,199,0.58);
        border-radius:16px; padding:9px 12px; z-index:5;
    }
    .fut-stats-grid {
        position:absolute; top:534px; left:40px; right:40px;
        display:grid; grid-template-columns:1fr 1fr; gap:12px 24px; z-index:5;
    }
    .fut-stat-item {
        display:flex; align-items:baseline; justify-content:center; gap:9px;
        background:rgba(15,23,42,0.78); border-radius:12px; padding:7px 10px; color:#ffffff;
    }
    .fut-stat-val { font-size:34px; font-weight:900; color:#fde68a; }
    .fut-stat-key { font-size:21px; font-weight:700; color:#cbd5e1; }

    /* Pizarra 4-3-3 final (compacta en zona segura y=460..1460) */
    .tactic-pitch {
        position:absolute; top:475px; left:64px; width:952px; height:990px;
        border-radius:30px;
        background:
            radial-gradient(circle at 50% 42%, rgba(34,197,94,0.16) 0%, transparent 65%),
            repeating-linear-gradient(180deg, #14532d 0px, #14532d 82px, #166534 82px, #166534 164px);
        border:4px solid rgba(255,255,255,0.48);
        box-shadow:0 28px 80px rgba(0,0,0,0.8);
        overflow:hidden;
    }
    .pitch-node {
        position:absolute; width:164px; margin-left:-82px; margin-top:-76px;
        display:flex; flex-direction:column; align-items:center; z-index:5;
    }
    .pitch-node-ring {
        width:104px; height:104px; border-radius:50%; padding:4px;
        background:linear-gradient(145deg, #34d399, #059669);
        box-shadow:0 10px 22px rgba(0,0,0,0.68); overflow:hidden;
    }
    .pitch-node-ring.gold {
        background:linear-gradient(145deg, #fef08a, #f59e0b);
        box-shadow:0 0 36px rgba(251,191,36,0.95), 0 10px 22px rgba(0,0,0,0.65);
    }
    .pitch-node-ring img { width:100%; height:100%; border-radius:50%; object-fit:cover; object-position:top; background:#0f172a; }
    .pitch-node-tag {
        margin-top:-10px; background:rgba(15,23,42,0.95);
        border:1.5px solid rgba(255,255,255,0.3); border-radius:9px;
        padding:3px 11px; font-size:18px; font-weight:900; color:#ffffff; white-space:nowrap; z-index:2;
    }
    .pitch-node-pos {
        margin-top:2px; background:rgba(16,185,129,0.94); color:#022c22;
        border-radius:7px; padding:1px 9px; font-size:15px; font-weight:900;
    }
    .dt-box {
        position:absolute; bottom:18px; left:20px;
        background:rgba(15,23,42,0.94); border:2px solid #fbbf24;
        border-radius:18px; padding:8px 16px; display:flex; align-items:center; gap:12px; z-index:10;
    }
    .dt-box img { width:58px; height:58px; border-radius:50%; object-fit:cover; object-position:top; }
</style>
</head>
<body>
<div id="stage">

    <!-- ===== CAPA DE LOS 3 ESTADIOS (0.0 - 16.4s) ===== -->
    <div id="quiz-layer" style="position:absolute; inset:0;">
        <div class="stadium-feather-top"></div>
        <div class="stadium-feather-bot"></div>

        <!-- HUD minimalista arriba -->
        <div class="round-hud">
            <div id="level-tag" class="level-tag level-easy">1/3 · FÁCIL 🟢</div>
            <div id="score-chip" class="score-chip">0 PTS</div>
        </div>

        <!-- Texto nativo TikTok arriba del estadio (y=250..410) -->
        <div id="quiz-caption" class="tt-native-wrap" style="top: 252px;">
            <div class="tt-sticker-white">El 90% falla el #3 💀⚽</div>
        </div>

        <!-- Reloj 3-2-1 flotante -->
        <div id="cd-bubble" class="countdown-bubble">3</div>

        <!-- Pregunta rápida abajo antes de mostrar el mapa -->
        <div id="guess-prompt" class="tt-native-wrap" style="top: 1320px;">
            <div class="tt-outline-text">¿Qué estadio es? 👀</div>
        </div>

        <!-- Mapa Leaflet compacto al revelar cada estadio -->
        <div id="map-pop" class="map-pop" style="opacity:0;">
            <img id="map-img" src="${assets.map1}" alt="">
            <svg id="map-svg" viewBox="0 0 952 388" style="position:absolute; inset:0; width:100%; height:100%;">
                <circle cx="476" cy="194" r="46" fill="rgba(34,197,94,0.24)" stroke="#22c55e" stroke-width="3.5"/>
                <circle cx="476" cy="194" r="9" fill="#22c55e" stroke="#ffffff" stroke-width="3"/>
                <line id="m-line" x1="504" y1="176" x2="476" y2="194" stroke="#ef4444" stroke-width="4" stroke-dasharray="8 6"/>
                <g id="m-pin" transform="translate(504, 176)">
                    <ellipse cx="0" cy="4" rx="12" ry="5" fill="rgba(0,0,0,0.45)"/>
                    <path d="M0 0 C-13 -20 -21 -30 -21 -42 C-21 -54 -11 -63 0 -63 C11 -63 21 -54 21 -42 C21 -30 13 -20 0 0 Z" fill="#ef4444" stroke="#ffffff" stroke-width="3"/>
                    <circle cx="0" cy="-42" r="8" fill="#ffffff"/>
                </g>
            </svg>
            <div id="map-mystery" style="display:none; position:absolute; inset:0; background:radial-gradient(circle, rgba(220,38,38,0.26) 0%, rgba(9,9,11,0.72) 100%); align-items:center; justify-content:center;">
                <div style="font-size:158px; font-weight:900; line-height:1; color:#fde047; -webkit-text-stroke:5px #000000; paint-order:stroke fill; text-shadow:0 12px 34px rgba(0,0,0,0.95); transform:translateY(-4px);">¿?</div>
            </div>
            <div id="map-top" class="map-top-badge">🎯 ¡A 75 METROS! · +4.980 PTS</div>
            <div id="map-bot" class="map-bot-badge">📍 La Boca, Argentina · LA BOMBONERA</div>
        </div>
    </div>

    <!-- ===== GIRO SECRETO (16.4 - 22.0s): SOBRE ÉLITE -> KIKI 96 -> 4-3-3 ===== -->
    <div id="twist-layer">
        <!-- Texto nativo TikTok -->
        <div id="twist-cap" class="tt-native-wrap" style="top: 175px;">
            <div class="tt-outline-text">Con <span class="y">14.520 pts</span> me dio<br>este sobre… 💀🃏</div>
        </div>

        <!-- Sobre cerrándose / vibrando (16.4 - 17.9s) -->
        <div id="t-pack" class="pack-shell">
            <div id="t-pack-shine" class="pack-shine"></div>
            <div style="position:relative; z-index:2; background:rgba(15,23,42,0.88); border:2px solid #fde68a; color:#fde68a; font-size:23px; font-weight:900; padding:8px 22px; border-radius:999px;">✨ RECOMPENSA · 14.520 PTS</div>
            <img src="${assets.logo}" style="position:relative; z-index:2; width:165px; height:165px; object-fit:contain; filter:drop-shadow(0 12px 24px rgba(0,0,0,0.5));">
            <div style="position:relative; z-index:2; text-align:center; font-size:44px; font-weight:900; color:#fffbeb; line-height:1.05;">SOBRE<br>ÉLITE</div>
        </div>

        <!-- Flash dorado -->
        <div id="t-flash" style="position:absolute; inset:0; background:radial-gradient(circle,#ffffff 0%,#fef08a 58%,transparent 100%); opacity:0; z-index:60;"></div>

        <!-- Carta Mbappé 96 (17.9 - 19.7s) -->
        <div id="t-card" style="position:absolute; top:455px; left:50%; margin-left:-250px; opacity:0; z-index:20;">
            <div class="fut-card">
                <div class="fut-ovr-col">
                    <div class="fut-ovr-num">96</div>
                    <div class="fut-pos-lbl">DC</div>
                    <img class="fut-club-img" src="${assets.real}" alt="">
                </div>
                <img class="fut-player-img" src="${assets.mbappe}" alt="">
                <div class="fut-name-plate">KIKI</div>
                <div class="fut-stats-grid">
                    <div class="fut-stat-item"><span class="fut-stat-val">99</span><span class="fut-stat-key">RIT</span></div>
                    <div class="fut-stat-item"><span class="fut-stat-val">95</span><span class="fut-stat-key">TIR</span></div>
                    <div class="fut-stat-item"><span class="fut-stat-val">94</span><span class="fut-stat-key">REG</span></div>
                    <div class="fut-stat-item"><span class="fut-stat-val">90</span><span class="fut-stat-key">PAS</span></div>
                </div>
            </div>
        </div>

        <!-- 11 Titular 4-3-3 con Vini Jr VERIFICADO (6.webp) + Kiki + Lamine Yamal (19.7 - 22.0s) -->
        <div id="t-pitch-wrap" style="position:absolute; inset:0; opacity:0; z-index:25;">
            <div class="tactic-pitch">
                <svg viewBox="0 0 952 990" style="position:absolute; inset:0; width:100%; height:100%;">
                    <g opacity="0.36" fill="none" stroke="#ffffff" stroke-width="4">
                        <rect x="26" y="26" width="900" height="938"/>
                        <line x1="26" y1="495" x2="926" y2="495"/>
                        <circle cx="476" cy="495" r="110"/>
                        <rect x="236" y="26" width="480" height="160"/>
                        <rect x="236" y="804" width="480" height="160"/>
                    </g>
                    <g id="t-gold-links" stroke="#fbbf24" stroke-width="5.5" opacity="0">
                        <line x1="190" y1="215" x2="476" y2="165"/>
                        <line x1="762" y1="215" x2="476" y2="165"/>
                        <line x1="476" y1="498" x2="476" y2="165" stroke-dasharray="10 8"/>
                    </g>
                </svg>

                <div class="pitch-node" style="left:476px; top:875px;"><div class="pitch-node-ring"><img src="${assets.dibu}"></div><div class="pitch-node-tag">DIBU</div><div class="pitch-node-pos">POR · 90</div></div>
                <div class="pitch-node" style="left:142px; top:698px;"><div class="pitch-node-ring"><img src="${assets.marcelo}"></div><div class="pitch-node-tag">MARCELO</div><div class="pitch-node-pos">LI · 90</div></div>
                <div class="pitch-node" style="left:362px; top:718px;"><div class="pitch-node-ring"><img src="${assets.cuti}"></div><div class="pitch-node-tag">CUTI</div><div class="pitch-node-pos">DFC · 89</div></div>
                <div class="pitch-node" style="left:590px; top:718px;"><div class="pitch-node-ring"><img src="${assets.vandijk}"></div><div class="pitch-node-tag">VAN DIJK</div><div class="pitch-node-pos">DFC · 91</div></div>
                <div class="pitch-node" style="left:810px; top:698px;"><div class="pitch-node-ring"><img src="${assets.zanetti}"></div><div class="pitch-node-tag">ZANETTI</div><div class="pitch-node-pos">LD · 91</div></div>

                <div class="pitch-node" style="left:208px; top:462px;"><div class="pitch-node-ring"><img src="${assets.bellingham}"></div><div class="pitch-node-tag">BELLINGHAM</div><div class="pitch-node-pos">MC · 91</div></div>
                <div class="pitch-node" style="left:476px; top:498px;"><div class="pitch-node-ring"><img src="${assets.enzo}"></div><div class="pitch-node-tag">ENZO</div><div class="pitch-node-pos">MCD · 88</div></div>
                <div class="pitch-node" style="left:744px; top:462px;"><div class="pitch-node-ring"><img src="${assets.valverde}"></div><div class="pitch-node-tag">VALVERDE</div><div class="pitch-node-pos">MC · 90</div></div>

                <div class="pitch-node" style="left:190px; top:215px;"><div class="pitch-node-ring"><img src="${assets.vini}"></div><div class="pitch-node-tag">VINI JR</div><div class="pitch-node-pos">EI · 92</div></div>
                <div class="pitch-node" style="left:762px; top:215px;"><div class="pitch-node-ring"><img src="${assets.yamal}"></div><div class="pitch-node-tag">LAMINE YAMAL</div><div class="pitch-node-pos">ED · 90</div></div>

                <div id="t-kiki-node" class="pitch-node" style="left:476px; top:165px; z-index:15;">
                    <div class="pitch-node-ring gold"><img src="${assets.mbappe}"></div>
                    <div class="pitch-node-tag" style="border-color:#fbbf24; color:#fef08a;">KIKI ★</div>
                    <div class="pitch-node-pos" style="background:#fbbf24; color:#1c1917;">DC · 96</div>
                </div>

                <div class="dt-box">
                    <img src="${assets.scaloni}" alt="">
                    <div>
                        <div style="font-size:16px; font-weight:800; color:#fbbf24;">DT · SINERGIA +2</div>
                        <div style="font-size:21px; font-weight:900; color:#ffffff;">EL ESTRATEGA</div>
                    </div>
                </div>
            </div>

            <!-- Pregunta trampa de ego abajo (zona segura TikTok y=1510!) -->
            <div class="tt-native-wrap" style="top: 1510px;">
                <div class="tt-sticker-white" style="font-size:48px;">¿Cuántos de 3 sacaste? 👀👇</div>
            </div>
        </div>
    </div>

</div>

<script>
const MAPS = { m1: ${JSON.stringify(assets.map1)}, m2: ${JSON.stringify(assets.map2)}, m3: ${JSON.stringify(assets.map3)} };
const clamp01 = x => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * clamp01(t);
const easeOutCubic = x => 1 - Math.pow(1 - clamp01(x), 3);
const easeOutBack = x => { const t = clamp01(x), c1 = 1.70158, c3 = c1 + 1; return 1 + c3*Math.pow(t-1,3) + c1*Math.pow(t-1,2); };

const ROUNDS = [
    {
        t0: 0.0, tRev: 3.0, t1: 5.2,
        lvlTxt: '1/3 · FÁCIL 🟢', lvlCls: 'level-tag level-easy',
        prevPts: 0, newPts: 4980,
        hookHtml: '<div class="tt-sticker-white">El 90% falla el #3 💀⚽</div>',
        promptTxt: '¿Arrancamos fácil? 👀',
        map: 'm1', pinX: 496, pinY: 180,
        topTxt: '🎯 ¡A 75 METROS! · +4.980 PTS',
        botTxt: '📍 La Boca, Argentina · LA BOMBONERA'
    },
    {
        t0: 5.2, tRev: 8.2, t1: 10.4,
        lvlTxt: '2/3 · MEDIO 🟡', lvlCls: 'level-tag level-med',
        prevPts: 4980, newPts: 9920,
        hookHtml: '<div class="tt-outline-text">Si sacás este, <span class="y">sabés de fútbol</span> 👇</div>',
        promptTxt: '3 segundos para sacarlo… ⏱️',
        map: 'm2', pinX: 512, pinY: 174,
        topTxt: '🎯 ¡A 170 METROS! · +4.940 PTS',
        botTxt: '📍 Mánchester, Inglaterra · OLD TRAFFORD'
    },
    {
        t0: 10.4, tRev: 13.8, t1: 16.4,
        lvlTxt: '3/3 · IMPOSIBLE 🔴', lvlCls: 'level-tag level-hard',
        prevPts: 9920, newPts: 14520,
        hookHtml: '<div class="tt-sticker-red">⚠️ EL #3 QUE NADIE SACA ⚠️</div>',
        promptTxt: 'NO es en Europa ni Qatar… 👀',
        map: 'm3', pinX: 528, pinY: 162,
        isMystery: true,
        topTxt: '🔒 ¿LO SACASTE SIN GOOGLEAR?',
        botTxt: '❓ ¿CUÁL ES EL #3? · COMENTALO 👇'
    }
];

window.setFrame = function(t) {
    const qLayer = document.getElementById('quiz-layer');
    const tLayer = document.getElementById('twist-layer');

    if (t < 16.4) {
        qLayer.style.display = 'block';
        tLayer.style.display = 'none';

        const rd = t < 5.2 ? ROUNDS[0] : (t < 10.4 ? ROUNDS[1] : ROUNDS[2]);
        const lt = t - rd.t0;
        const guessDur = rd.tRev - rd.t0;

        const lvlEl = document.getElementById('level-tag');
        lvlEl.className = rd.lvlCls;
        lvlEl.textContent = rd.lvlTxt;

        document.getElementById('quiz-caption').innerHTML = rd.hookHtml;
        const scoreEl = document.getElementById('score-chip');
        const cdEl = document.getElementById('cd-bubble');
        const prEl = document.getElementById('guess-prompt');
        const mapEl = document.getElementById('map-pop');

        if (t < rd.tRev) {
            scoreEl.textContent = rd.prevPts.toLocaleString('es-AR') + ' PTS';
            mapEl.style.opacity = '0';
            prEl.style.opacity = '1';
            prEl.innerHTML = '<div class="tt-outline-text" style="font-size:46px;">' + rd.promptTxt + '</div>';

            const rem = Math.max(1, Math.ceil(((rd.tRev - t) / guessDur) * 3));
            cdEl.style.opacity = '1';
            cdEl.textContent = String(rem);
            const pulse = 1 + 0.14 * Math.exp(-((lt % (guessDur / 3)) * 10));
            cdEl.style.transform = 'scale(' + pulse.toFixed(3) + ')';
        } else {
            const rt = t - rd.tRev;
            const p = easeOutBack(rt / 0.34);
            const curPts = Math.round(lerp(rd.prevPts, rd.newPts, easeOutCubic(rt / 0.45)));
            scoreEl.textContent = curPts.toLocaleString('es-AR') + ' PTS';
            cdEl.style.opacity = '0';
            prEl.style.opacity = '0';

            const mapImg = document.getElementById('map-img');
            const mapSvg = document.getElementById('map-svg');
            const mapMyst = document.getElementById('map-mystery');
            const mapTop = document.getElementById('map-top');
            mapImg.src = MAPS[rd.map];
            mapTop.textContent = rd.topTxt;
            document.getElementById('map-bot').textContent = rd.botTxt;

            if (rd.isMystery) {
                mapEl.style.borderColor = '#ef4444';
                mapImg.style.filter = 'blur(18px) brightness(0.45)';
                mapSvg.style.display = 'none';
                mapMyst.style.display = 'flex';
                mapTop.style.background = '#dc2626';
                mapTop.style.borderColor = '#fecaca';
            } else {
                mapEl.style.borderColor = '#22c55e';
                mapImg.style.filter = 'none';
                mapSvg.style.display = 'block';
                mapMyst.style.display = 'none';
                mapTop.style.background = '#16a34a';
                mapTop.style.borderColor = '#bbf7d0';
                const lineEl = document.getElementById('m-line');
                lineEl.setAttribute('x1', String(rd.pinX)); lineEl.setAttribute('y1', String(rd.pinY));
                const pinY = lerp(rd.pinY - 60, rd.pinY, easeOutCubic(rt / 0.24));
                document.getElementById('m-pin').setAttribute('transform', 'translate(' + rd.pinX + ',' + pinY.toFixed(1) + ')');
            }

            mapEl.style.opacity = String(clamp01(rt / 0.18));
            mapEl.style.transform = 'translateY(' + lerp(48, 0, easeOutCubic(rt / 0.30)).toFixed(1) + 'px) scale(' + lerp(0.94, 1.0, p).toFixed(3) + ')';
        }
        return;
    }

    // ===== GIRO SECRETO (16.4 - 22.0s) =====
    qLayer.style.display = 'none';
    tLayer.style.display = 'block';
    const lt = t - 16.4; // 0.0 -> 5.6s

    const capEl = document.getElementById('twist-cap');
    const packEl = document.getElementById('t-pack');
    const shineEl = document.getElementById('t-pack-shine');
    const flashEl = document.getElementById('t-flash');
    const cardEl = document.getElementById('t-card');
    const pitchWrap = document.getElementById('t-pitch-wrap');
    const kikiNode = document.getElementById('t-kiki-node');
    const goldLinks = document.getElementById('t-gold-links');

    if (lt < 1.50) {
        // 16.4 - 17.9s: Sobre Élite vibrando rápido
        capEl.innerHTML = '<div class="tt-outline-text">Con <span class="y">14.520 pts</span> me dio<br>un sobre… 💀🃏</div>';
        packEl.style.opacity = '1';
        cardEl.style.opacity = '0';
        pitchWrap.style.opacity = '0';
        const enter = easeOutBack(lt / 0.30);
        const shakeI = clamp01((lt - 0.45) / 1.05);
        const sx = Math.sin(lt * 58) * 16 * shakeI;
        const sr = Math.cos(lt * 52) * 5 * shakeI;
        packEl.style.transform = 'translateX(' + sx.toFixed(1) + 'px) rotate(' + sr.toFixed(2) + 'deg) scale(' + lerp(0.75, 1.08, enter + 0.08 * shakeI).toFixed(3) + ')';
        shineEl.style.transform = 'translateX(' + lerp(-460, 460, (lt * 1.1) % 1).toFixed(1) + 'px)';
        flashEl.style.opacity = lt > 1.30 ? String(clamp01((lt - 1.30) / 0.20)) : '0';
    } else if (lt < 3.30) {
        // 17.9 - 19.7s: ¡KIKI 96 EXPLOTA DEL SOBRE!
        const rt = lt - 1.50;
        capEl.innerHTML = '<div class="tt-outline-text">NO PUEDE SER… <span class="y">KIKI 96</span> 🔥</div>';
        packEl.style.opacity = '0';
        pitchWrap.style.opacity = '0';
        flashEl.style.opacity = String(Math.max(0, 1 - rt / 0.38));
        cardEl.style.opacity = '1';
        const pop = easeOutBack(rt / 0.38);
        cardEl.style.transform = 'scale(' + lerp(0.55, 1.04, pop).toFixed(3) + ') rotate(' + lerp(-5, 0, pop).toFixed(2) + 'deg)';
    } else {
        // 19.7 - 22.0s: Directo al 11 titular 4-3-3 + pregunta ego
        const pt = lt - 3.30; // 0.0 -> 2.3s
        capEl.innerHTML = '<div class="tt-outline-text">Directo al <span class="g">11 titular</span> 💀⚽</div>';
        packEl.style.opacity = '0';
        cardEl.style.opacity = '0';
        flashEl.style.opacity = '0';
        pitchWrap.style.opacity = String(clamp01(pt / 0.20));

        const snap = easeOutBack((pt - 0.15) / 0.45);
        const sc = lerp(1.55, 1.0, snap);
        kikiNode.style.transform = 'scale(' + sc.toFixed(3) + ')';
        goldLinks.setAttribute('opacity', String(clamp01((pt - 0.45) / 0.30) * 0.90));
    }
};
</script>
</body>
</html>`;
}

// ============================================================================
// 🖼️ PORTADA DE ALTO CTR (1080x1920 · ZONA SEGURA 3:4 · CERO SPOILERS)
// ============================================================================
async function generarPortada(browser, outPath) {
    console.log('🖼️  Generando Portada Viral 9:16 (Beira-Rio 3D misterio + "El 90% falla el #3")...');
    const tempBg = path.join(__dirname, 'temp_v01_cover_bg.jpg');
    await runFFmpeg([
        '-y', '-ss', '5.0', '-i', VIDEO_3_BEIRA_RIO,
        '-vframes', '1',
        '-vf', 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,eq=brightness=-0.16:contrast=1.10:saturation=1.12',
        '-q:v', '2', tempBg
    ], 'Cover BG V01');
    const bgData = loadBase64(tempBg);
    try { fs.unlinkSync(tempBg); } catch (_) {}

    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
    await page.setContent(`<!DOCTYPE html><html><head>
        <style>
            @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@800;900&display=swap');
            * { margin:0; padding:0; box-sizing:border-box; }
            body { width:1080px; height:1920px; overflow:hidden; font-family:'Outfit',sans-serif; position:relative; background:#09090b; }
            .bg { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
            .grad { position:absolute; inset:0; background:linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.22) 45%, rgba(0,0,0,0.82) 100%); }
            .safe { position:absolute; top:270px; bottom:270px; left:64px; right:64px; display:flex; flex-direction:column; align-items:center; justify-content:space-between; text-align:center; }
            .pill-red { background:#dc2626; color:#fff; font-size:38px; font-weight:900; padding:14px 36px; border-radius:18px; box-shadow:0 12px 30px rgba(220,38,38,0.55); }
            .big { font-size:108px; font-weight:900; line-height:0.98; color:#ffffff; -webkit-text-stroke:4px #000; paint-order:stroke fill; text-shadow:0 10px 30px rgba(0,0,0,0.95); }
            .y { color:#fde047; }
            .bot { background:#ffffff; color:#09090b; font-size:44px; font-weight:900; padding:16px 38px; border-radius:18px; box-shadow:0 12px 35px rgba(0,0,0,0.65); }
        </style>
    </head><body>
        <img class="bg" src="${bgData}">
        <div class="grad"></div>
        <div class="safe">
            <div class="pill-red">⚠️ RETO DE 3 ESTADIOS ⚠️</div>
            <div class="big">EL <span class="y">90%</span><br>FALLA<br>EL <span class="y">#3</span> 💀</div>
            <div class="bot">¿CUÁNTOS SACÁS? 👇⚽</div>
        </div>
    </body></html>`, { waitUntil: 'domcontentloaded' });
    await Promise.race([page.evaluate(() => document.fonts.ready), new Promise(r => setTimeout(r, 4000))]);
    await new Promise(r => setTimeout(r, 300));
    await page.screenshot({ path: outPath, type: 'jpeg', quality: 94 });
    await page.close();
    console.log(`   ✅ Portada guardada: ${outPath}`);
}

function generarTextos(outPath) {
    const txt = `══════════════════════════════════════════════════════════════════════════════
VIRAL #1 · TRAMPA DE EGO (22s · ESTÉTICA 100% NATIVA TIKTOK · CERO ANUNCIO)
══════════════════════════════════════════════════════════════════════════════

🚀 CÓMO SUBIRLO A TIKTOK PARA QUE SE PEGUE DE VERDAD (PASO A PASO):
1. Subí el archivo: Viral_01_Trampa_Ego_CON_SFX.mp4 (o SIN_AUDIO.mp4 si grabás tu voz encima).
2. EN TIKTOK agregá un AUDIO TENDENCIA REAL de fútbol/phonk/trap suave al 20-28% de volumen
   (o grabá TU PROPIA VOZ de 22s usando el guion natural de abajo — ¡la voz real multiplica x3 el alcance!).
3. NO escribas ".com", "www.", "link en bio" ni "armé un juego gratis" en la descripción.
4. Dejá que la gente comente cuántos acertó Y te pregunte sola "¿qué juego es ese?".
5. Recién cuando empiecen a preguntar en comentarios, respondé (y fijá):
   «Es Estadios Virtuales, corre gratis directo en el celu sin bajar nada (está en el perfil) ⚽»


🔥 DESCRIPCIÓN OPCIÓN 1 (LA MEJOR — CERO OLOR A ANUNCIO):
El #3 parece de Europa o Qatar y cae casi todo el mundo 💀⚽ ¿Cuántos de 3 sacaste sin hacer trampa?
#futbol #estadios #futbolargentino #libertadores #triviafutbol #stadiumguessr #estadiosvirtuales

⚡ DESCRIPCIÓN OPCIÓN 2 (CURIOSIDAD POR EL SOBRE DEL FINAL):
No me esperaba lo que me tiró el sobre después de sacar los 3 💀🃏 ¿Adivinaste el último antes del mapa?
#futbol #estadios #ultimateteam #futboleros #estadiosvirtuales #tiktokfutbol

💬 COMENTARIO PARA PONER VOS MISMO A LOS 2 MINUTOS DE PUBLICAR:
«Confiesen cuántos pensaron que el #3 era de Qatar 💀👇»


🎙️ GUION NATURAL DE 22 SEGUNDOS (POR SI GRABÁS TU VOZ REAL EN TIKTOK / CAPCUT):
[00-03s] "Te apuesto a que fallás el tercer estadio. Arrancamos fácil, tenés tres segundos…"
[03-05s] "Sí, obvio, La Bombonera, 75 metros."
[05-08s] "Vamos con el segundo, nivel medio, si sabés de fútbol lo sacás al toque…"
[08-10s] "Old Trafford del United, bien."
[10-14s] "Ahora el tercero… pista: NO es en Europa ni en Qatar, mirá ese techo…"
[14-16s] "No te lo voy a decir, si lo sacaste sin googlear dejalo en los comentarios."
[16-20s] "Y mirá la locura: por pasar los 14 mil puntos me tiró un sobre y me salió Mbappé 96…"
[20-22s] "Directo al once titular. ¿Cuántos de tres sacaste sin mentir?"
`;
    fs.writeFileSync(outPath, txt, 'utf8');
    console.log(`   ✅ Textos y guion guardados: ${outPath}`);
}

async function main() {
    const t0 = Date.now();
    if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

    const outSfx    = path.join(OUTPUT_DIR, 'Viral_01_Trampa_Ego_CON_SFX.mp4');
    const outSilent = path.join(OUTPUT_DIR, 'Viral_01_Trampa_Ego_SIN_AUDIO.mp4');
    const outCover  = path.join(OUTPUT_DIR, 'Portada_Viral_01_Trampa_Ego.jpg');
    const outTexts  = path.join(OUTPUT_DIR, 'TEXTOS_Y_GUION.txt');

    const tempBaseMp4 = path.join(__dirname, 'temp_v01_base3d.mp4');
    const tempSfxWav  = path.join(__dirname, 'temp_v01_sfx.wav');
    const tempSfxM4a  = path.join(__dirname, 'temp_v01_sfx.m4a');

    const assets = {
        logo:       loadBase64(path.join(ESCUDOS_DIR, 'Logo.webp')),
        real:       loadBase64(path.join(ESCUDOS_DIR, 'Real.webp')),
        mbappe:     loadBase64(path.join(ROOT_DIR, '4.webp')),
        dibu:       loadBase64(path.join(ROOT_DIR, '24.webp')),
        marcelo:    loadBase64(path.join(ROOT_DIR, 'Marcelo.webp')),
        cuti:       loadBase64(path.join(ROOT_DIR, '16.webp')),
        vandijk:    loadBase64(path.join(ROOT_DIR, 'Virgil Van Dijk.webp')),
        zanetti:    loadBase64(path.join(ROOT_DIR, 'Javier Zanetti.webp')),
        bellingham: loadBase64(path.join(ROOT_DIR, '11.webp')),
        enzo:       loadBase64(path.join(ROOT_DIR, '17.webp')),
        valverde:   loadBase64(path.join(ROOT_DIR, '12.webp')),
        vini:       loadBase64(path.join(ROOT_DIR, '6.webp')),
        yamal:      loadBase64(path.join(ROOT_DIR, 'Lamine Yamal.webp')),
        scaloni:    loadBase64(path.join(ROOT_DIR, '45.webp')),
        map1: '', map2: '', map3: ''
    };

    const browser = await puppeteer.launch({
        executablePath: CHROME_PATH,
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
    });

    try {
        await generarBaseVideos3D(tempBaseMp4);
        console.log('🗺️  Capturando 3 mapas Leaflet reales (La Bombonera, Old Trafford, Beira-Rio)...');
        assets.map1 = await capturarMapaLeaflet(browser, -34.6356, -58.3647, 15);
        assets.map2 = await capturarMapaLeaflet(browser, 53.4631, -2.2913, 15);
        assets.map3 = await capturarMapaLeaflet(browser, -30.0656, -51.2358, 14);
        console.log('   ✅ Los 3 mapas Leaflet listos.');

        const previewArg = process.argv.indexOf('--preview');
        if (previewArg !== -1) {
            const previewOut = process.argv[previewArg + 1] || path.join(__dirname, 'viral01_preview_grid.jpg');
            const page = await browser.newPage();
            await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
            await page.setContent(buildHTML(assets), { waitUntil: 'domcontentloaded', timeout: 30000 });
            await Promise.race([page.evaluate(() => document.fonts.ready), new Promise(r => setTimeout(r, 4000))]);
            const cdp = await page.createCDPSession();
            await cdp.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });

            const times = [1.0, 4.0, 6.5, 9.2, 11.8, 15.0, 17.2, 18.8, 21.0];
            const tmpFiles = [];
            for (let k = 0; k < times.length; k++) {
                const ts = times[k];
                await page.evaluate(s => window.setFrame(s), ts);
                const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
                const uiPng = path.join(__dirname, `temp_v01_ui_${k}.png`);
                const compJpg = path.join(__dirname, `temp_v01_comp_${k}.jpg`);
                fs.writeFileSync(uiPng, Buffer.from(data, 'base64'));
                await runFFmpeg([
                    '-y', '-ss', ts.toFixed(2), '-i', tempBaseMp4, '-i', uiPng,
                    '-filter_complex', '[0:v][1:v]overlay=0:0,scale=360:640[v]',
                    '-map', '[v]', '-frames:v', '1', '-q:v', '2', compJpg
                ], `Preview V01 ${k}`);
                try { fs.unlinkSync(uiPng); } catch (_) {}
                tmpFiles.push(compJpg);
            }
            await page.close();
            const inputs = tmpFiles.flatMap(f => ['-i', f]);
            await runFFmpeg([
                '-y', ...inputs,
                '-filter_complex', '[0:v][1:v][2:v]hstack=inputs=3[r0];[3:v][4:v][5:v]hstack=inputs=3[r1];[6:v][7:v][8:v]hstack=inputs=3[r2];[r0][r1][r2]vstack=inputs=3[out]',
                '-map', '[out]', '-q:v', '2', previewOut
            ], 'Preview Grid V01');
            for (const f of tmpFiles) { try { fs.unlinkSync(f); } catch (_) {} }
            console.log(`✅ Preview 3x3 Viral #1 guardado en: ${previewOut}`);
            return;
        }

        // Render completo 660 frames (22.0s)
        console.log('🔊 Generando pista de SFX táctiles limpios (sin música de fondo -> lista para audio tendencia TikTok)...');
        fs.writeFileSync(tempSfxWav, generarSoloSFXJuego(DURATION));
        await runFFmpeg([
            '-y', '-i', tempSfxWav,
            '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', tempSfxM4a
        ], 'SFX Encode');

        console.log(`🎬 Renderizando ${TOTAL_FRAMES} frames 9:16 (30 fps · 22.0s)...`);
        const page = await browser.newPage();
        await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
        await page.setContent(buildHTML(assets), { waitUntil: 'domcontentloaded', timeout: 30000 });
        await Promise.race([page.evaluate(() => document.fonts.ready), new Promise(r => setTimeout(r, 4000))]);

        await new Promise((resolve, reject) => {
            const ff = spawn('ffmpeg', [
                '-y', '-i', tempBaseMp4,
                '-f', 'image2pipe', '-vcodec', 'png', '-r', String(FPS), '-i', 'pipe:0',
                '-filter_complex', '[0:v][1:v]overlay=0:0:shortest=1,format=yuv420p[v]',
                '-map', '[v]',
                '-c:v', 'libx264', '-preset', 'fast', '-crf', '18',
                '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
                '-movflags', '+faststart',
                outSilent
            ], { stdio: ['pipe', 'ignore', 'pipe'] });

            let errLog = '';
            ff.stderr.on('data', d => { errLog += d.toString(); });
            ff.on('close', code => {
                if (code === 0) resolve();
                else reject(new Error(`FFmpeg falló (${code}):\n${errLog.slice(-1500)}`));
            });

            (async () => {
                try {
                    const cdp = await page.createCDPSession();
                    await cdp.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
                    const getHoldKey = (t, f) => {
                        // El video aéreo 3D de fondo SIEMPRE va a 30fps fluidos; optimizamos la capa PNG de texto/UI:
                        if (t < 3.00) { const s = t % 1.0; return s > 0.24 ? 'r1_cd_' + Math.floor(t) : 'r1_p_' + (f >> 1); }
                        if (t >= 3.55 && t < 5.20)  return 'r1_hold';
                        if (t >= 5.20 && t < 8.20) { const lt = t - 5.20; return (lt % 1.0) > 0.24 ? 'r2_cd_' + Math.floor(lt) : 'r2_p_' + (f >> 1); }
                        if (t >= 8.75 && t < 10.40) return 'r2_hold';
                        if (t >= 10.40 && t < 13.80) { const lt = t - 10.40; const step = 3.4 / 3; return (lt % step) > 0.24 ? 'r3_cd_' + Math.floor(lt / step) : 'r3_p_' + (f >> 1); }
                        if (t >= 14.35 && t < 16.40) return 'r3_hold';
                        if (t >= 16.40 && t < 17.90) return 'pack_s_' + (f >> 1);
                        if (t >= 18.40 && t < 19.70) return 'card_hold';
                        if (t >= 20.55 && t <= 22.00) return 'pitch_hold';
                        return null;
                    };
                    let lastKey = null, lastBuf = null;
                    for (let f = 0; f < TOTAL_FRAMES; f++) {
                        const t = f / FPS;
                        const hk = getHoldKey(t, f);
                        let pngBuf;
                        if (hk && hk === lastKey && lastBuf) {
                            pngBuf = lastBuf;
                        } else {
                            await page.evaluate(ts => window.setFrame(ts), t);
                            const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true });
                            pngBuf = Buffer.from(data, 'base64');
                            lastKey = hk; lastBuf = hk ? pngBuf : null;
                        }
                        if (!ff.stdin.write(pngBuf)) {
                            await new Promise(res => ff.stdin.once('drain', res));
                        }
                        if (f % 66 === 0 || f === TOTAL_FRAMES - 1) {
                            console.log(`   🎞️  Progreso: ${f + 1}/${TOTAL_FRAMES} (${Math.round(((f+1)/TOTAL_FRAMES)*100)}%)`);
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

        await runFFmpeg([
            '-y', '-i', outSilent, '-i', tempSfxM4a,
            '-c:v', 'copy', '-c:a', 'copy', '-shortest', '-movflags', '+faststart',
            outSfx
        ], 'Mux SFX');

        await generarPortada(browser, outCover);
        generarTextos(outTexts);

    } finally {
        await browser.close();
        for (const tmp of [tempBaseMp4, tempSfxWav, tempSfxM4a]) {
            try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch (_) {}
        }
    }

    const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`\n🎉 PACK VIRAL #1 COMPLETADO EN ${elapsed}s -> ${OUTPUT_DIR}`);
}

main().catch(err => { console.error('❌ ERROR:', err); process.exit(1); });
