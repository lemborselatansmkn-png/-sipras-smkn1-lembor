import * as XLSX from 'xlsx';
import ExcelJS from 'exceljs';
import { KibDataMap, KibType, PermendagriCode } from '../types/bmd';

/**
 * Maps a Permendagri 108/2016 code prefix to its corresponding KIB (A - F).
 */
export function mapKodeToKib(kode: string | undefined | null): KibType | null {
  const clean = String(kode || '').trim();
  if (clean.startsWith('1.3.1')) return 'A';
  if (clean.startsWith('1.3.2')) return 'B';
  if (clean.startsWith('1.3.3')) return 'C';
  if (clean.startsWith('1.3.4')) return 'D';
  if (clean.startsWith('1.3.5')) return 'E';
  if (clean.startsWith('1.3.6')) return 'F';
  return null;
}

/**
 * Normalizes query text: splits camelCase ("mejaKerja" -> "meja kerja"),
 * lowercases, strips punctuation, and collapses whitespace.
 */
export function normalizeSearchText(text: string): string {
  return String(text || '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeQuery(query: string): string[] {
  const norm = normalizeSearchText(query);
  if (!norm) return [];
  return norm.split(' ').filter(Boolean);
}

/**
 * Smart multi-token search across 14,194+ Permendagri codes.
 * Matches regardless of case, spaces, camelCase ("mejaKerja"), or partial codes.
 */
export function smartSearchPermendagri(
  codes: PermendagriCode[],
  query: string,
  options?: { kibFilter?: 'ALL' | KibType; limit?: number }
): PermendagriCode[] {
  const kibFilter = options?.kibFilter ?? 'ALL';
  const limit = options?.limit ?? 60;

  const pool =
    kibFilter === 'ALL' ? codes : codes.filter((c) => c.kib === kibFilter);

  const trimmed = query.trim();
  if (!trimmed) {
    return pool.slice(0, limit);
  }

  const tokens = tokenizeQuery(trimmed);
  const compactQuery = trimmed.toLowerCase().replace(/[^a-z0-9]/g, '');

  const scored: Array<{ item: PermendagriCode; score: number }> = [];

  for (let i = 0; i < pool.length; i++) {
    const item = pool[i];
    const kodeLower = item.kode.toLowerCase();
    const namaNorm = normalizeSearchText(item.nama);
    const namaCompact = namaNorm.replace(/\s+/g, '');
    const combined = `${kodeLower} ${namaNorm}`;

    // Exact code or prefix match gets highest priority
    if (kodeLower === trimmed.toLowerCase()) {
      scored.push({ item, score: 1000 });
      continue;
    }

    let allTokensMatch = true;
    for (let t = 0; t < tokens.length; t++) {
      const tok = tokens[t];
      if (!combined.includes(tok) && !namaCompact.includes(tok)) {
        allTokensMatch = false;
        break;
      }
    }

    if (!allTokensMatch && compactQuery.length >= 3) {
      if (namaCompact.includes(compactQuery) || kodeLower.replace(/\./g, '').includes(compactQuery)) {
        allTokensMatch = true;
      }
    }

    if (!allTokensMatch) continue;

    let score = 10;
    if (kodeLower.startsWith(trimmed.toLowerCase())) score += 500;
    if (namaNorm === normalizeSearchText(trimmed)) score += 450;
    if (namaNorm.startsWith(normalizeSearchText(trimmed))) score += 200;
    // Prefer shorter/more direct names when score ties
    score -= Math.min(50, item.nama.length * 0.2);

    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}

/**
 * Validates whether a (kodeBarang, namaBarang) pair exists and matches Permendagri 108/2016.
 */
export function validateAssetAgainstPermendagri(
  codes: PermendagriCode[],
  kodeBarang: string,
  namaBarang: string,
  preferKib?: KibType
): {
  status: 'valid' | 'code_not_found' | 'mismatch';
  matchedByCode?: PermendagriCode;
  suggestedMatch?: PermendagriCode;
} {
  const cleanKode = String(kodeBarang || '').trim().toLowerCase();
  const cleanNamaNorm = normalizeSearchText(namaBarang);

  const byCode = codes.find((c) => c.kode.toLowerCase() === cleanKode);
  if (!byCode) {
    const similar = smartSearchPermendagri(codes, namaBarang || kodeBarang, {
      kibFilter: preferKib || 'ALL',
      limit: 1,
    })[0];
    return {
      status: 'code_not_found',
      suggestedMatch: similar,
    };
  }

  const masterNamaNorm = normalizeSearchText(byCode.nama);
  // Check exact normalized match or strong overlap
  if (masterNamaNorm === cleanNamaNorm) {
    return { status: 'valid', matchedByCode: byCode };
  }

  // Check if user typed a different Permendagri item's exact name with a mismatched code
  const byExactName = codes.find(
    (c) => normalizeSearchText(c.nama) === cleanNamaNorm
  );
  if (byExactName && byExactName.kode.toLowerCase() !== cleanKode) {
    return {
      status: 'mismatch',
      matchedByCode: byCode,
      suggestedMatch: byExactName,
    };
  }

  // If nama differs significantly from the code's official Uraian, treat as mismatch
  return {
    status: 'mismatch',
    matchedByCode: byCode,
    suggestedMatch: byCode,
  };
}

/**
 * Checks whether an existing stored row is properly synced ("Tersanding") or "Belum Tersanding".
 */
export function isItemSyncedWithPermendagri(
  codes: PermendagriCode[],
  kodeBarang: string | undefined,
  namaBarang: string | undefined
): boolean {
  const cleanKode = String(kodeBarang || '').trim().toLowerCase();
  if (!cleanKode) return false;
  const found = codes.find((c) => c.kode.toLowerCase() === cleanKode);
  if (!found) return false;
  if (!namaBarang) return false;
  return normalizeSearchText(found.nama) === normalizeSearchText(namaBarang);
}

/**
 * Finds the best matching Permendagri code for an unsynced legacy item.
 */
export function findBestPermendagriForLegacyItem(
  codes: PermendagriCode[],
  kodeBarang: string | undefined,
  namaBarang: string | undefined,
  kib: KibType
): PermendagriCode | null {
  const cleanKode = String(kodeBarang || '').trim().toLowerCase();
  if (cleanKode) {
    const exactCode = codes.find((c) => c.kode.toLowerCase() === cleanKode);
    if (exactCode) return exactCode;
  }

  const nama = String(namaBarang || '').trim();
  if (!nama) return null;

  // 1. Try within same KIB first
  const sameKibMatches = smartSearchPermendagri(codes, nama, {
    kibFilter: kib,
    limit: 3,
  });
  if (sameKibMatches.length > 0) return sameKibMatches[0];

  // 2. Try token-by-token overlap scoring within same KIB
  const tokens = tokenizeQuery(nama);
  const kibPool = codes.filter((c) => c.kib === kib);
  let best: PermendagriCode | null = null;
  let bestScore = 0;

  for (const item of kibPool) {
    const itemNorm = normalizeSearchText(item.nama);
    let hits = 0;
    for (const t of tokens) {
      if (t.length >= 2 && itemNorm.includes(t)) hits += 1;
    }
    const score = tokens.length > 0 ? hits / tokens.length : 0;
    if (score > bestScore && hits >= 1) {
      bestScore = score;
      best = item;
    }
  }

  if (best) return best;

  // 3. Fallback across all KIBs
  const anyMatches = smartSearchPermendagri(codes, nama, { limit: 1 });
  return anyMatches[0] || null;
}

/**
 * Generates sequential Nomor Register (0001, 0002, ...) specifically per Kode Barang.
 */
export function getNextRegisterForKode(
  items: any[],
  kodeBarang: string,
  excludeId?: string
): string {
  const cleanKode = String(kodeBarang || '').trim().toLowerCase();
  const matching = cleanKode
    ? items.filter(
        (it) =>
          it.id !== excludeId &&
          String(it.kodeBarang || '').trim().toLowerCase() === cleanKode
      )
    : items.filter((it) => it.id !== excludeId);

  let maxNum = 0;
  for (const it of matching) {
    const digits = parseInt(String(it.nomorRegister || '').replace(/\D/g, ''), 10);
    if (!Number.isNaN(digits) && digits > maxNum) {
      maxNum = digits;
    }
  }
  return String(maxNum + 1).padStart(4, '0');
}

/**
 * Imports up to 15,000+ Permendagri 108/2016 codes from an uploaded Excel file
 * (looking specifically for sheet "SEMUA KODE" and columns KODE & URAIAN).
 */
export async function importPermendagriExcel(file: File): Promise<{
  codes: PermendagriCode[];
  sheetUsed: string;
}> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  if (workbook.SheetNames.length === 0) {
    throw new Error('File Excel tidak memiliki sheet.');
  }

  const targetSheetName =
    workbook.SheetNames.find((s) => s.trim().toUpperCase() === 'SEMUA KODE') ||
    workbook.SheetNames.find((s) => s.toUpperCase().includes('KODE')) ||
    workbook.SheetNames[0];

  const sheet = workbook.Sheets[targetSheetName];
  const rows: unknown[][] = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: '',
    raw: false,
  });

  let headerRowIdx = -1;
  let colKode = -1;
  let colUraian = -1;
  let colKelompok = -1;

  for (let i = 0; i < Math.min(rows.length, 25); i++) {
    const row = rows[i].map((c) => String(c || '').trim().toUpperCase());
    const idxK = row.findIndex((c) => c === 'KODE' || c.includes('KODE BARANG') || c === 'KODE_BARANG');
    const idxU = row.findIndex(
      (c) => c === 'URAIAN' || c.includes('NAMA BARANG') || c.includes('URAIAN BARANG')
    );
    if (idxK !== -1 && idxU !== -1) {
      headerRowIdx = i;
      colKode = idxK;
      colUraian = idxU;
      colKelompok = row.findIndex((c) => c.includes('KELOMPOK') || c.includes('GOLONGAN'));
      break;
    }
  }

  // Fallback if header labels are absent: look for first row starting with 1.3.x
  if (headerRowIdx === -1) {
    for (let i = 0; i < Math.min(rows.length, 30); i++) {
      const idxK = rows[i].findIndex((c) => /^1\.3\.[1-6]/.test(String(c || '').trim()));
      if (idxK !== -1) {
        headerRowIdx = i - 1;
        colKode = idxK;
        colUraian = idxK + 1;
        break;
      }
    }
  }

  if (colKode === -1 || colUraian === -1) {
    throw new Error(
      'Kolom KODE dan URAIAN tidak ditemukan pada sheet "' + targetSheetName + '".'
    );
  }

  const seen = new Map<string, PermendagriCode>();

  for (let r = headerRowIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row) continue;
    const rawKode = String(row[colKode] || '').trim();
    const rawUraian = String(row[colUraian] || '').trim();

    if (!rawKode || !rawUraian) continue;
    if (!/^1\.3\.[1-6]/.test(rawKode)) {
      // Allow general 1.x codes if structured, otherwise skip header/notes
      if (!/^\d+\.\d+/.test(rawKode)) continue;
    }

    const kib = mapKodeToKib(rawKode) || 'B';
    const kelompok =
      colKelompok >= 0 && row[colKelompok]
        ? String(row[colKelompok]).trim()
        : `Golongan ${rawKode.split('.').slice(0, 4).join('.')}`;

    seen.set(rawKode, {
      kode: rawKode,
      nama: rawUraian,
      kib,
      kelompok,
    });
  }

  const codes = Array.from(seen.values());
  if (codes.length === 0) {
    throw new Error('Tidak ada kode Permendagri yang valid terbaca dari file.');
  }

  return { codes, sheetUsed: targetSheetName };
}

/**
 * Exports all Master Kode Permendagri records to Excel (sheet: SEMUA KODE).
 */
export async function exportMasterKodeToExcel(codes: PermendagriCode[]): Promise<void> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('SEMUA KODE');

  ws.columns = [
    { header: 'KODE', key: 'kode', width: 24 },
    { header: 'URAIAN', key: 'nama', width: 52 },
    { header: 'KIB', key: 'kib', width: 10 },
    { header: 'KELOMPOK', key: 'kelompok', width: 32 },
  ];

  const headerRow = ws.getRow(1);
  headerRow.font = { name: 'Arial', size: 10, bold: true };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE2E8F0' },
  };

  codes.forEach((c) => {
    ws.addRow({
      kode: c.kode,
      nama: c.nama,
      kib: `KIB ${c.kib}`,
      kelompok: c.kelompok,
    });
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Master_Kode_Permendagri_108_2016.xlsx';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Bulk auto-syncs all legacy items across KIB A-F whose Kode/Nama are "Belum Tersanding".
 */
export function autoSyncAllKibItems(
  kibData: KibDataMap,
  codes: PermendagriCode[]
): { updated: KibDataMap; fixedCount: number } {
  let fixedCount = 0;
  const next: KibDataMap = {
    A: [...kibData.A],
    B: [...kibData.B],
    C: [...kibData.C],
    D: [...kibData.D],
    E: [...kibData.E],
    F: [...kibData.F],
  };

  (['A', 'B', 'C', 'D', 'E', 'F'] as KibType[]).forEach((kib) => {
    next[kib] = next[kib].map((item: any) => {
      if (isItemSyncedWithPermendagri(codes, item.kodeBarang, item.namaBarang)) {
        return item;
      }
      const match = findBestPermendagriForLegacyItem(
        codes,
        item.kodeBarang,
        item.namaBarang,
        kib
      );
      if (match) {
        fixedCount += 1;
        return {
          ...item,
          kodeBarang: match.kode,
          namaBarang: match.nama,
        };
      }
      return item;
    });
  });

  return { updated: next, fixedCount };
}
