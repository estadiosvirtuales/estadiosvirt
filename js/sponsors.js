/**
 * ========================================================
 * 🏟️ ESTADIOS VIRTUALES - MOTOR CENTRAL DE AUSPICIANTES
 * ========================================================
 * 
 * Este archivo administra los patrocinios limpios y nativos del sitio.
 * 
 * 🔒 POR DEFECTO: 'activo' está en FALSE.
 * Cuando está en FALSE, este script no inserta ni modifica ningún elemento
 * en el DOM, garantizando que el sitio se mantenga 100% limpio y original.
 * 
 * 🟢 PARA ACTIVAR UN ACUERDO COMERCIAL:
 * 1. Cambiá 'activo: true'.
 * 2. Completá los datos de la marca, beneficio y link de destino.
 * 3. Elegí qué ubicaciones querés encender en 'ubicaciones'.
 * 4. (Opcional) Ajustá 'fechaFin': al vencerse la fecha, se apaga automáticamente.
 */

window.SPONSORS_CONFIG = {
    // 👈 INTERRUPTOR PRINCIPAL: true para activar / false para mantener apagado
    activo: false,

    // Datos principales de la marca
    marca: "Retro Shirts BA",
    claim: "Camisetas Clásicas & Colección Histórica",
    beneficio: "10% OFF exclusivo para la comunidad con código: ESTADIOS10",
    ctaTexto: "Ver Camisetas",
    linkDestino: "https://www.instagram.com/retroshirtsba", // URL con UTM

    // Logos opcionales (dejar vacío "" si se usa el nombre tipográfico)
    logoColor: "",   // Ej: "img/sponsors/marca_color.png" (para Footer y Reto Diario)
    logoBlanco: "",  // Ej: "img/sponsors/marca_blanco.png" (para Cartel LED en cancha)

    // Período de vigencia (Formato AAAA-MM-DD)
    fechaInicio: "2026-11-20",
    fechaFin: "2026-12-31", // Al pasar esta fecha, se desactiva solo

    // Ubicaciones habilitadas para el acuerdo
    ubicaciones: {
        footer: true,       // 1. Tira de partners en el footer de la web
        retoDiario: true,   // 2. Banner oficial en pantalla de victoria del Reto Diario
        ledCancha: true,    // 3. Cartel LED perimetral durante la visualización del estadio
        copaCarrera: false  // 4. Title Sponsor en Circuito de Copas de Modo Carrera
    }
};

/**
 * Verifica si el patrocinio está activo y vigente para una ubicación específica
 */
window.esSponsorValido = function(ubicacion = null) {
    const cfg = window.SPONSORS_CONFIG;
    if (!cfg || !cfg.activo) return false;

    // Control automático de fecha de expiración
    if (cfg.fechaFin) {
        const hoy = new Date();
        const fin = new Date(cfg.fechaFin + "T23:59:59");
        if (hoy > fin) {
            console.log(`[Sponsors] El patrocinio de "${cfg.marca}" finalizó el ${cfg.fechaFin}.`);
            return false;
        }
    }

    // Control de ubicación específica
    if (ubicacion && cfg.ubicaciones) {
        if (!cfg.ubicaciones[ubicacion]) return false;
    }

    return true;
};

/**
 * Registra métricas de clics e interactividad (Analytics + LocalStorage)
 */
window.registrarClicSponsor = function(ubicacion, event) {
    if (event) {
        event.stopPropagation();
        event.preventDefault();
    }

    const cfg = window.SPONSORS_CONFIG;
    if (!cfg || !cfg.linkDestino) return;

    // Disparar evento a Google Analytics (si está cargado)
    if (typeof gtag === 'function') {
        try {
            gtag('event', 'sponsor_click', {
                sponsor_name: cfg.marca || 'Sponsor',
                sponsor_location: ubicacion || 'general',
                target_url: cfg.linkDestino
            });
        } catch (e) {}
    }

    // Contador local de respaldo para métricas
    try {
        const key = 'ev_sponsor_clicks_' + (ubicacion || 'general');
        const actuales = parseInt(localStorage.getItem(key) || '0', 10);
        localStorage.setItem(key, actuales + 1);
    } catch (e) {}

    // Abrir enlace en pestaña segura
    window.open(cfg.linkDestino, '_blank', 'noopener,noreferrer');
};

/**
 * 1. Retorna el HTML del Banner de Reto Diario (si está activo)
 */
window.obtenerHtmlBannerRetoDiario = function() {
    if (!window.esSponsorValido('retoDiario')) return '';

    const cfg = window.SPONSORS_CONFIG;
    const san = (s) => (typeof sanitizarHTML === 'function' ? sanitizarHTML(s) : String(s || '').replace(/</g, '&lt;').replace(/>/g, '&gt;'));

    return `
        <div class="sponsor-reto-banner" onclick="window.registrarClicSponsor('retoDiario', event)">
            <div class="sponsor-reto-glow"></div>
            <div class="sponsor-reto-content">
                <div class="sponsor-reto-info">
                    <div class="sponsor-reto-badge">
                        <i class="ph-fill ph-seal-check"></i> SPONSOR OFICIAL RETO DIARIO
                    </div>
                    <strong class="sponsor-reto-marca">${san(cfg.marca)}</strong>
                    <span class="sponsor-reto-desc">${san(cfg.beneficio || cfg.claim)}</span>
                </div>
                <div class="sponsor-reto-cta">
                    <span>${san(cfg.ctaTexto || 'Ver Beneficio')}</span>
                    <i class="ph-bold ph-arrow-up-right"></i>
                </div>
            </div>
        </div>
    `;
};

/**
 * 2. Retorna el HTML del Cartel LED perimetral de cancha (si está activo)
 */
window.obtenerHtmlCartelLed = function() {
    if (!window.esSponsorValido('ledCancha')) return '';

    const cfg = window.SPONSORS_CONFIG;
    const san = (s) => (typeof sanitizarHTML === 'function' ? sanitizarHTML(s) : String(s || '').replace(/</g, '&lt;').replace(/>/g, '&gt;'));

    return `
        <div class="sponsor-led-billboard" onclick="window.registrarClicSponsor('ledCancha', event)">
            <div class="led-matrix-overlay"></div>
            <div class="led-content-wrap">
                <div class="led-brand-left">
                    <div class="led-live-indicator"><span class="led-dot"></span> PITCH LED</div>
                    <strong class="led-brand-name">${san(cfg.marca)}</strong>
                    <span class="led-brand-tagline">${san(cfg.claim)}</span>
                </div>
                <div class="led-brand-cta">
                    <span>${san(cfg.ctaTexto || 'Visitar')}</span>
                    <i class="ph-bold ph-arrow-up-right"></i>
                </div>
            </div>
        </div>
    `;
};

/**
 * 3. Retorna el HTML de la Tira de Partners del Footer (si está activa)
 */
window.obtenerHtmlSponsorFooter = function() {
    if (!window.esSponsorValido('footer')) return '';

    const cfg = window.SPONSORS_CONFIG;
    const san = (s) => (typeof sanitizarHTML === 'function' ? sanitizarHTML(s) : String(s || '').replace(/</g, '&lt;').replace(/>/g, '&gt;'));

    return `
        <div class="sponsor-footer-strip" id="sponsor-footer-strip">
            <div class="sponsor-strip-header">
                <span class="sponsor-strip-line"></span>
                <span class="sponsor-strip-title">PARTNERS & SPONSORS OFICIALES</span>
                <span class="sponsor-strip-line"></span>
            </div>
            <div class="sponsor-strip-cards">
                <div class="sponsor-strip-card featured" onclick="window.registrarClicSponsor('footer', event)">
                    <div class="sponsor-card-icon">
                        ${cfg.logoColor ? `<img src="${cfg.logoColor}" alt="${san(cfg.marca)}">` : `<i class="ph-fill ph-shield-check"></i>`}
                    </div>
                    <div class="sponsor-card-info">
                        <strong>${san(cfg.marca)}</strong>
                        <span>${san(cfg.beneficio || cfg.claim)}</span>
                    </div>
                    <i class="ph-bold ph-arrow-up-right sponsor-card-arrow"></i>
                </div>
            </div>
            <div class="sponsor-strip-footer-note">
                ¿Tenés una marca o producto futbolero? <a href="mailto:estadiosvirtuales1@gmail.com?subject=Auspiciar%20en%20Estadios%20Virtuales">Anunciá con nosotros</a>
            </div>
        </div>
    `;
};

/**
 * Inicializador automático de patrocinios en la página
 */
window.inicializarSponsors = function() {
    const mount = document.getElementById('sponsor-footer-mount');
    if (!mount) return;

    if (window.esSponsorValido('footer')) {
        mount.innerHTML = window.obtenerHtmlSponsorFooter();
    } else {
        mount.innerHTML = '';
    }
};

// Disparar inicialización cuando el documento esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.inicializarSponsors);
} else {
    window.inicializarSponsors();
}
