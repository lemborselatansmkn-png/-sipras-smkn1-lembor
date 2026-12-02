export function formatRupiah(amount: number | string | undefined | null): string {
  const num = typeof amount === 'number' ? amount : parseNumeric(amount);
  if (!Number.isFinite(num)) return 'Rp 0';
  return 'Rp ' + Math.round(num).toLocaleString('id-ID');
}

export function formatAngka(amount: number | string | undefined | null): string {
  const num = typeof amount === 'number' ? amount : parseNumeric(amount);
  if (!Number.isFinite(num)) return '0';
  return num.toLocaleString('id-ID');
}

export function parseNumeric(val: unknown): number {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : 0;
  }
  if (typeof val !== 'string') return 0;
  const trimmed = val.trim();
  if (!trimmed) return 0;

  // Handle Indonesian formatted strings like "Rp 1.500.000" or "1.500.000,50" or plain "1500000"
  let cleaned = trimmed.replace(/rp/gi, '').replace(/\s+/g, '');

  // If both dot and comma exist, assume dot is thousand separator and comma is decimal
  if (cleaned.includes('.') && cleaned.includes(',')) {
    cleaned = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes('.')) {
    // Check if dots look like thousand separators (e.g., 1.500.000 or 150.000)
    const parts = cleaned.split('.');
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
      cleaned = cleaned.replace(/\./g, '');
    }
  } else if (cleaned.includes(',')) {
    const parts = cleaned.split(',');
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
      cleaned = cleaned.replace(/,/g, '');
    } else {
      cleaned = cleaned.replace(',', '.');
    }
  }

  cleaned = cleaned.replace(/[^0-9.-]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

const SATUAN = [
  '',
  'Satu',
  'Dua',
  'Tiga',
  'Empat',
  'Lima',
  'Enam',
  'Tujuh',
  'Delapan',
  'Sembilan',
  'Sepuluh',
  'Sebelas',
];

function terbilangRecursive(n: number): string {
  const num = Math.floor(n);
  if (num === 0) return '';
  if (num < 12) return SATUAN[num];
  if (num < 20) return `${terbilangRecursive(num - 10)} Belas`;
  if (num < 100) {
    const puluh = Math.floor(num / 10);
    const sisa = num % 10;
    return `${SATUAN[puluh]} Puluh${sisa > 0 ? ' ' + terbilangRecursive(sisa) : ''}`;
  }
  if (num < 200) {
    const sisa = num - 100;
    return `Seratus${sisa > 0 ? ' ' + terbilangRecursive(sisa) : ''}`;
  }
  if (num < 1000) {
    const ratus = Math.floor(num / 100);
    const sisa = num % 100;
    return `${SATUAN[ratus]} Ratus${sisa > 0 ? ' ' + terbilangRecursive(sisa) : ''}`;
  }
  if (num < 2000) {
    const sisa = num - 1000;
    return `Seribu${sisa > 0 ? ' ' + terbilangRecursive(sisa) : ''}`;
  }
  if (num < 1_000_000) {
    const ribu = Math.floor(num / 1000);
    const sisa = num % 1000;
    return `${terbilangRecursive(ribu)} Ribu${sisa > 0 ? ' ' + terbilangRecursive(sisa) : ''}`;
  }
  if (num < 1_000_000_000) {
    const juta = Math.floor(num / 1_000_000);
    const sisa = num % 1_000_000;
    return `${terbilangRecursive(juta)} Juta${sisa > 0 ? ' ' + terbilangRecursive(sisa) : ''}`;
  }
  if (num < 1_000_000_000_000) {
    const miliar = Math.floor(num / 1_000_000_000);
    const sisa = num % 1_000_000_000;
    return `${terbilangRecursive(miliar)} Miliar${sisa > 0 ? ' ' + terbilangRecursive(sisa) : ''}`;
  }
  const triliun = Math.floor(num / 1_000_000_000_000);
  const sisa = num % 1_000_000_000_000;
  return `${terbilangRecursive(triliun)} Triliun${sisa > 0 ? ' ' + terbilangRecursive(sisa) : ''}`;
}

export function terbilangRupiah(amount: number): string {
  const clean = Math.round(Math.abs(amount || 0));
  if (clean === 0) return 'Nol Rupiah';
  return `${terbilangRecursive(clean).replace(/\s+/g, ' ').trim()} Rupiah`;
}

const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const HARI_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export function formatTanggalIndonesia(date: Date = new Date()): string {
  const d = date.getDate();
  const m = BULAN_ID[date.getMonth()];
  const y = date.getFullYear();
  return `${d} ${m} ${y}`;
}

export function formatHariTanggalIndonesia(date: Date = new Date()): string {
  const day = HARI_ID[date.getDay()];
  return `${day}, ${formatTanggalIndonesia(date)}`;
}

export function generateNextRegister(existingRegisters: string[]): string {
  let maxNum = 0;
  for (const reg of existingRegisters) {
    const digits = parseInt(String(reg || '').replace(/\D/g, ''), 10);
    if (!Number.isNaN(digits) && digits > maxNum) {
      maxNum = digits;
    }
  }
  return String(maxNum + 1).padStart(4, '0');
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function extractYear(text: string | undefined | null): string {
  if (!text) return '';
  const match = String(text).match(/(19|20)\d{2}/);
  return match ? match[0] : String(text).trim();
}
