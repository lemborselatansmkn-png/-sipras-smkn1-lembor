// High-resolution vector SVG emblems for Logo Provinsi NTT (red/yellow shield)
// and Logo SMK Negeri 1 Lembor Selatan (blue shield), plus Canvas->PNG rasterizer
// for crisp embedding into jsPDF and ExcelJS exports.

export const DEFAULT_LOGO_NTT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220" width="200" height="220">
  <defs>
    <linearGradient id="nttRed" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#dc2626"/>
      <stop offset="100%" stop-color="#991b1b"/>
    </linearGradient>
    <linearGradient id="nttGold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fde047"/>
      <stop offset="100%" stop-color="#eab308"/>
    </linearGradient>
  </defs>
  <!-- Outer Shield -->
  <path d="M18,22 L100,10 L182,22 L176,132 C172,174 138,200 100,212 C62,200 28,174 24,132 Z" fill="url(#nttRed)" stroke="#facc15" stroke-width="7"/>
  <!-- Inner Shield Yellow Border -->
  <path d="M29,31 L100,20 L171,31 L166,129 C162,165 133,189 100,200 C67,189 38,165 34,129 Z" fill="none" stroke="#fef08a" stroke-width="2.5"/>
  <!-- Top Banner -->
  <path d="M40,34 L160,34 L156,52 L44,52 Z" fill="#fef08a"/>
  <text x="100" y="46" font-family="Arial, sans-serif" font-size="10.5" font-weight="bold" fill="#7f1d1d" text-anchor="middle">NUSA TENGGARA TIMUR</text>
  <!-- Star -->
  <polygon points="100,56 105,69 119,69 108,77 112,90 100,82 88,90 92,77 81,69 95,69" fill="url(#nttGold)" stroke="#713f12" stroke-width="1"/>
  <!-- Padi & Kapas Left/Right -->
  <path d="M52,150 C42,126 44,96 58,74" fill="none" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>
  <path d="M148,150 C158,126 156,96 142,74" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
  <circle cx="52" cy="86" r="4" fill="#fde047"/>
  <circle cx="48" cy="100" r="4" fill="#fde047"/>
  <circle cx="47" cy="115" r="4" fill="#fde047"/>
  <circle cx="50" cy="130" r="4" fill="#fde047"/>
  <circle cx="148" cy="86" r="4.5" fill="#ffffff"/>
  <circle cx="152" cy="100" r="4.5" fill="#ffffff"/>
  <circle cx="153" cy="115" r="4.5" fill="#ffffff"/>
  <circle cx="150" cy="130" r="4.5" fill="#ffffff"/>
  <!-- Center Emblem: Spear & Komodo/Island Motif -->
  <line x1="100" y1="88" x2="100" y2="164" stroke="#fef08a" stroke-width="4" stroke-linecap="round"/>
  <polygon points="100,84 95,96 105,96" fill="#ffffff"/>
  <path d="M68,120 Q100,104 132,120 Q100,136 68,120 Z" fill="#facc15" stroke="#7f1d1d" stroke-width="1.5"/>
  <path d="M74,142 L126,142 L118,156 L82,156 Z" fill="#fef08a"/>
  <text x="100" y="152" font-family="Arial, sans-serif" font-size="9" font-weight="bold" fill="#7f1d1d" text-anchor="middle">1958</text>
  <!-- Bottom Ribbon -->
  <path d="M56,168 L144,168 L136,184 L64,184 Z" fill="#fef08a" stroke="#7f1d1d" stroke-width="1"/>
  <text x="100" y="179" font-family="Arial, sans-serif" font-size="8.5" font-weight="bold" fill="#7f1d1d" text-anchor="middle">FLOBAMORA</text>
</svg>`;

export const DEFAULT_LOGO_SMK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220" width="200" height="220">
  <defs>
    <linearGradient id="smkBlue" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1d4ed8"/>
      <stop offset="100%" stop-color="#1e3a8a"/>
    </linearGradient>
    <linearGradient id="smkGold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fde047"/>
      <stop offset="100%" stop-color="#f59e0b"/>
    </linearGradient>
  </defs>
  <!-- Outer Shield -->
  <path d="M18,22 L100,10 L182,22 L176,132 C172,174 138,200 100,212 C62,200 28,174 24,132 Z" fill="url(#smkBlue)" stroke="#93c5fd" stroke-width="6"/>
  <path d="M29,31 L100,20 L171,31 L166,129 C162,165 133,189 100,200 C67,189 38,165 34,129 Z" fill="none" stroke="#ffffff" stroke-width="2"/>
  <!-- Top Arc Text -->
  <path d="M40,34 L160,34 L156,52 L44,52 Z" fill="#eff6ff"/>
  <text x="100" y="46" font-family="Arial, sans-serif" font-size="10.5" font-weight="bold" fill="#1e3a8a" text-anchor="middle">SMK NEGERI 1</text>
  <!-- Gear / Vocational Wheel -->
  <circle cx="100" cy="108" r="34" fill="none" stroke="url(#smkGold)" stroke-width="8" stroke-dasharray="10 6"/>
  <circle cx="100" cy="108" r="24" fill="#ffffff" stroke="#1e3a8a" stroke-width="2"/>
  <!-- Torch & Flame -->
  <polygon points="100,66 93,82 107,82" fill="#f59e0b"/>
  <rect x="96" y="82" width="8" height="24" rx="2" fill="#1e3a8a"/>
  <!-- Open Book -->
  <path d="M62,134 Q82,126 100,136 Q118,126 138,134 L138,156 Q118,148 100,158 Q82,148 62,156 Z" fill="#ffffff" stroke="#1e3a8a" stroke-width="2"/>
  <line x1="100" y1="136" x2="100" y2="158" stroke="#1e3a8a" stroke-width="2"/>
  <!-- Bottom Banner -->
  <path d="M44,166 L156,166 L146,186 L54,186 Z" fill="#eff6ff" stroke="#1e3a8a" stroke-width="1.5"/>
  <text x="100" y="179" font-family="Arial, sans-serif" font-size="9.5" font-weight="bold" fill="#1e3a8a" text-anchor="middle">LEMBOR SELATAN</text>
</svg>`;

export function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_LOGO_NTT_DATA_URL = svgToDataUrl(DEFAULT_LOGO_NTT_SVG);
export const DEFAULT_LOGO_SMK_DATA_URL = svgToDataUrl(DEFAULT_LOGO_SMK_SVG);

/**
 * Converts an image URL / SVG data URL into a crisp PNG data URL via Canvas
 * so jsPDF and ExcelJS can embed it reliably without format issues.
 */
export async function imageSrcToPngDataUrl(
  src: string,
  width = 240,
  height = 264
): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const targetW = width;
      const aspect = img.naturalHeight && img.naturalWidth ? img.naturalHeight / img.naturalWidth : height / width;
      const targetH = Math.round(targetW * aspect);
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas 2D unavailable'));
        return;
      }
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);
      resolve({
        dataUrl: canvas.toDataURL('image/png'),
        width: targetW,
        height: targetH,
      });
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}
