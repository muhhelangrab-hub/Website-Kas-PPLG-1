/**
 * Compresses an uploaded image File to a lightweight JPEG Data URL
 * using an offscreen HTML5 Canvas so localStorage quota stays safe during demos.
 */
export async function compressImageToDataUrl(
  file: File,
  maxWidth = 600,
  quality = 0.7
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('File harus berupa gambar (JPG, PNG, atau WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        let targetW = img.width;
        let targetH = img.height;

        if (targetW > maxWidth) {
          targetH = Math.round((targetH * maxWidth) / targetW);
          targetW = maxWidth;
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia di browser ini.'));
          return;
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Generates a small, sharp sample receipt/transfer proof SVG Data URL
 * for pre-populated demo items so previews never break and use negligible storage.
 */
export function createSampleReceiptDataUrl(
  title: string,
  subtitle: string,
  amountText: string,
  accentColor = '#059669'
): string {
  const safe = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="280" viewBox="0 0 420 280">
    <rect width="420" height="280" fill="#f8fafc"/>
    <rect x="20" y="20" width="380" height="240" rx="8" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
    <rect x="20" y="20" width="380" height="44" rx="8" fill="${accentColor}"/>
    <rect x="20" y="52" width="380" height="12" fill="${accentColor}"/>
    <text x="38" y="48" font-family="sans-serif" font-size="14" font-weight="700" fill="#ffffff">${safe(title)}</text>
    <text x="38" y="96" font-family="sans-serif" font-size="12" fill="#64748b">Keterangan</text>
    <text x="38" y="116" font-family="sans-serif" font-size="14" font-weight="600" fill="#0f172a">${safe(subtitle)}</text>
    <line x1="38" y1="138" x2="382" y2="138" stroke="#e2e8f0" stroke-dasharray="4 4"/>
    <text x="38" y="166" font-family="sans-serif" font-size="12" fill="#64748b">Nominal Tercatat</text>
    <text x="38" y="196" font-family="monospace" font-size="24" font-weight="700" fill="#0f172a">${safe(amountText)}</text>
    <text x="38" y="236" font-family="sans-serif" font-size="11" fill="#94a3b8">Lampiran Bukti Resmi · Kas XII PPLG 1</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Crisp default QRIS SVG Data URL used when no custom QRIS image has been uploaded
 * to centralized localStorage (`kas_pplg1_qris`) yet.
 */
export function createDefaultQrisDataUrl(): string {
  // Deterministic 15x15 QR-like module matrix (excluding 3 corner finder patterns)
  const cells: string[] = [];
  const size = 15;
  const startX = 55;
  const startY = 72;
  const mod = 14;

  const isFinderArea = (r: number, c: number) =>
    (r < 5 && c < 5) || (r < 5 && c >= size - 5) || (r >= size - 5 && c < 5);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isFinderArea(r, c)) continue;
      // Deterministic pseudo-random pattern for realistic QR look
      const hash = (r * 31 + c * 17 + r * c * 7) % 11;
      if (hash < 5 || (r === 6 && c % 2 === 0) || (c === 6 && r % 2 === 0)) {
        cells.push(
          `<rect x="${startX + c * mod}" y="${startY + r * mod}" width="${mod - 1}" height="${mod - 1}" rx="1.5" fill="#0f172a"/>`
        );
      }
    }
  }

  const finder = (x: number, y: number) => `
    <rect x="${x}" y="${y}" width="56" height="56" rx="6" fill="#0f172a"/>
    <rect x="${x + 8}" y="${y + 8}" width="40" height="40" rx="3" fill="#ffffff"/>
    <rect x="${x + 16}" y="${y + 16}" width="24" height="24" rx="2" fill="#0f172a"/>
  `;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="360" viewBox="0 0 320 360">
    <rect width="320" height="360" rx="12" fill="#ffffff"/>
    <rect x="12" y="12" width="296" height="336" rx="8" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
    <text x="28" y="42" font-family="sans-serif" font-size="18" font-weight="800" fill="#0f172a">QRIS</text>
    <text x="84" y="40" font-family="sans-serif" font-size="11" font-weight="600" fill="#64748b">KAS XII PPLG 1</text>
    <line x1="24" y1="54" x2="296" y2="54" stroke="#e2e8f0" stroke-width="1.5"/>
    ${finder(startX, startY)}
    ${finder(startX + (size - 4) * mod, startY)}
    ${finder(startX, startY + (size - 4) * mod)}
    ${cells.join('')}
    <rect x="139" y="156" width="42" height="42" rx="6" fill="#ffffff" stroke="#059669" stroke-width="2.5"/>
    <text x="160" y="182" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="800" fill="#059669">P1</text>
    <line x1="24" y1="298" x2="296" y2="298" stroke="#e2e8f0" stroke-width="1.5"/>
    <text x="160" y="322" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="#0f172a">ILUSTRASI QRIS DEFAULT</text>
    <text x="160" y="338" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#64748b">Ganti dengan QRIS asli di menu Bendahara</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_QRIS_DATA_URL = createDefaultQrisDataUrl();
