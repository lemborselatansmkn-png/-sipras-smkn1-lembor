import * as XLSX from 'xlsx';
import ExcelJS from 'exceljs';
import {
  KIB_METADATA,
  KibAItem,
  KibBItem,
  KibCItem,
  KibDItem,
  KibEItem,
  KibFItem,
  KibType,
  SchoolProfile,
} from '../types/bmd';
import {
  createId,
  formatTanggalIndonesia,
  parseNumeric,
  terbilangRupiah,
} from './formatters';
import {
  DEFAULT_LOGO_NTT_DATA_URL,
  DEFAULT_LOGO_SMK_DATA_URL,
  imageSrcToPngDataUrl,
} from './kopLogos';

function normalizeText(val: unknown): string {
  return String(val ?? '')
    .toLowerCase()
    .replace(/\n|\r/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cellText(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) {
    return val.toISOString().slice(0, 10);
  }
  return String(val).trim();
}

function isColumnNumberRow(row: unknown[]): boolean {
  const nonEmpty = row.map((c) => normalizeText(c)).filter(Boolean);
  if (nonEmpty.length < 5) return false;
  const numericMatches = nonEmpty.filter((v) => /^\(?0*[1-9]\d?\)?$/.test(v));
  return numericMatches.length >= Math.floor(nonEmpty.length * 0.7);
}

function isFooterRow(row: unknown[]): boolean {
  const joined = row.map((c) => normalizeText(c)).join(' ');
  if (!joined) return true;
  if (
    joined.includes('jumlah total') ||
    joined.includes('total nilai') ||
    joined.includes('total jumlah') ||
    joined.startsWith('jumlah ') ||
    joined.startsWith('total ') ||
    joined.includes('terbilang:') ||
    joined.includes('mengetahui') ||
    joined.includes('kepala sekolah') ||
    joined.includes('pengurus barang') ||
    joined.includes('petugas sarana') ||
    joined.includes('lembor selatan,')
  ) {
    return true;
  }
  return false;
}

function detectKibMismatch(topText: string, targetKib: KibType): string | null {
  const norm = normalizeText(topText);
  const checks: Array<{ kib: KibType; patterns: RegExp[] }> = [
    { kib: 'A', patterns: [/kib\s*a\b/, /\(kib\)\s*a\b/, /kartu inventaris barang.*tanah/] },
    { kib: 'B', patterns: [/kib\s*b\b/, /\(kib\)\s*b\b/, /peralatan dan mesin/] },
    { kib: 'C', patterns: [/kib\s*c\b/, /\(kib\)\s*c\b/, /gedung dan bangunan/] },
    { kib: 'D', patterns: [/kib\s*d\b/, /\(kib\)\s*d\b/, /jalan.*irigasi.*jaringan/] },
    { kib: 'E', patterns: [/kib\s*e\b/, /\(kib\)\s*e\b/, /aset tetap lainnya/] },
    { kib: 'F', patterns: [/kib\s*f\b/, /\(kib\)\s*f\b/, /konstruksi dalam pengerjaan/] },
  ];

  for (const item of checks) {
    if (item.kib !== targetKib && item.patterns.some((p) => p.test(norm))) {
      return `File Excel yang diunggah terdeteksi sebagai ${KIB_METADATA[item.kib].buttonLabel}, bukan ${KIB_METADATA[targetKib].buttonLabel}. Silakan unggah pada tab KIB ${item.kib} agar data tidak tertukar.`;
    }
  }
  return null;
}

export interface ExcelImportResult<T> {
  items: T[];
  warnings: string[];
}

export async function importKibFromExcel(
  file: File,
  targetKib: KibType
): Promise<ExcelImportResult<any>> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('File Excel kosong atau tidak memiliki lembar kerja (sheet).');
  }

  const sheet = workbook.Sheets[sheetName];
  const rawRows: unknown[][] = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: '',
    raw: true,
  });

  if (rawRows.length === 0) {
    throw new Error('Tidak ada data yang ditemukan di dalam file Excel.');
  }

  const merges = (sheet['!merges'] || []) as XLSX.Range[];
  const rows = rawRows.map((r) => [...r]);
  for (const merge of merges) {
    if (merge.s.r <= 30) {
      const topVal = rows[merge.s.r]?.[merge.s.c];
      if (topVal !== undefined && topVal !== '') {
        for (let r = merge.s.r; r <= Math.min(merge.e.r, 30); r++) {
          if (!rows[r]) rows[r] = [];
          for (let c = merge.s.c; c <= merge.e.c; c++) {
            if (!rows[r][c]) rows[r][c] = topVal;
          }
        }
      }
    }
  }

  const topText = rows
    .slice(0, 16)
    .map((r) => r.join(' '))
    .join(' ');
  const mismatch = detectKibMismatch(topText + ' ' + file.name, targetKib);
  if (mismatch) {
    throw new Error(mismatch);
  }

  let headerStartIdx = -1;
  for (let i = 0; i < Math.min(rows.length, 35); i++) {
    const joined = rows[i].map((c) => normalizeText(c)).join(' | ');
    if (
      (joined.includes('nama barang') || joined.includes('jenis barang')) &&
      (joined.includes('no') || joined.includes('urut') || joined.includes('kode') || joined.includes('bangunan'))
    ) {
      headerStartIdx = i;
      break;
    }
  }

  if (headerStartIdx === -1) {
    throw new Error(
      `Header tabel resmi ${KIB_METADATA[targetKib].buttonLabel} tidak ditemukan pada file Excel ini.`
    );
  }

  let headerEndIdx = headerStartIdx;
  const maxColCount = Math.max(
    ...rows.slice(headerStartIdx, headerStartIdx + 4).map((r) => r.length)
  );

  for (let offset = 1; offset <= 2; offset++) {
    const candidate = rows[headerStartIdx + offset];
    if (!candidate) break;
    if (isColumnNumberRow(candidate)) {
      headerEndIdx = headerStartIdx + offset;
      break;
    }
    const normStr = candidate.map((c) => normalizeText(c)).join(' ');
    const looksLikeSubHeader =
      /tanggal|nomor|bertingkat|beton|hak|sertifikat|judul|pencipta|spesifikasi|asal daerah|bahan|jenis|ukuran/.test(
        normStr
      ) && !/\b20\d{2}\b|\b19\d{2}\b/.test(normStr);
    if (looksLikeSubHeader) {
      headerEndIdx = headerStartIdx + offset;
    } else {
      break;
    }
  }

  const combinedHeaders: string[] = [];
  for (let c = 0; c < maxColCount; c++) {
    const parts: string[] = [];
    for (let r = headerStartIdx; r <= headerEndIdx; r++) {
      if (rows[r] && !isColumnNumberRow(rows[r])) {
        const txt = normalizeText(rows[r][c]);
        if (txt && !parts.includes(txt)) {
          parts.push(txt);
        }
      }
    }
    combinedHeaders.push(parts.join(' '));
  }

  let dataStartIdx = headerEndIdx + 1;
  if (rows[dataStartIdx] && isColumnNumberRow(rows[dataStartIdx])) {
    dataStartIdx += 1;
  }

  const findCol = (patterns: RegExp[], fallbackIdx?: number): number => {
    for (const p of patterns) {
      const idx = combinedHeaders.findIndex((h) => p.test(h));
      if (idx !== -1) return idx;
    }
    return fallbackIdx !== undefined && fallbackIdx < combinedHeaders.length
      ? fallbackIdx
      : -1;
  };

  const warnings: string[] = [];
  const parsedItems: any[] = [];

  for (let r = dataStartIdx; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.every((c) => cellText(c) === '')) continue;
    if (isFooterRow(row)) break;

    const getVal = (idx: number) => (idx >= 0 && idx < row.length ? row[idx] : '');

    if (targetKib === 'A') {
      const idxNo = findCol([/no\s*urut/, /^no$/], 0);
      const idxNama = findCol([/jenis barang/, /nama barang/], 1);
      const idxKode = findCol([/kode barang/], 2);
      const idxReg = findCol([/register/], 3);
      const idxLuas = findCol([/luas/], 4);
      const idxTahun = findCol([/tahun/], 5);
      const idxLetak = findCol([/letak/, /alamat/], 6);
      const idxHak = findCol([/hak/], 7);
      const idxSertTgl = findCol([/sertifikat.*tanggal/, /tanggal.*sertifikat/, /tgl.*sertifikat/], 8);
      const idxSertNo = findCol([/sertifikat.*nomor/, /nomor.*sertifikat/], 9);
      const idxPenggunaan = findCol([/penggunaan/], 10);
      const idxAsal = findCol([/asal/], 11);
      const idxHarga = findCol([/harga/], 12);
      const idxKet = findCol([/keterangan/], 13);

      const namaBarang = cellText(getVal(idxNama));
      if (!namaBarang) continue;

      const item: KibAItem = {
        id: createId('kib_a'),
        noUrut: Math.round(parseNumeric(getVal(idxNo))) || parsedItems.length + 1,
        namaBarang,
        kodeBarang: cellText(getVal(idxKode)),
        nomorRegister: cellText(getVal(idxReg)) || String(parsedItems.length + 1).padStart(4, '0'),
        luas: parseNumeric(getVal(idxLuas)),
        tahunPengadaan: cellText(getVal(idxTahun)),
        letakAlamat: cellText(getVal(idxLetak)),
        statusHak: cellText(getVal(idxHak)),
        sertifikatTanggal: cellText(getVal(idxSertTgl)),
        sertifikatNomor: cellText(getVal(idxSertNo)),
        penggunaan: cellText(getVal(idxPenggunaan)),
        asalUsul: cellText(getVal(idxAsal)),
        harga: parseNumeric(getVal(idxHarga)),
        keterangan: cellText(getVal(idxKet)),
        kondisi: 'B',
      };
      parsedItems.push(item);
    } else if (targetKib === 'B') {
      const idxNo = findCol([/no\s*urut/, /^no$/], 0);
      const idxKode = findCol([/kode barang/], 1);
      const idxNama = findCol([/nama barang/, /jenis barang/], 2);
      const idxReg = findCol([/register/], 3);
      const idxMerek = findCol([/merek/, /tipe/], 4);
      const idxUkuran = findCol([/ukuran/, /\bcc\b/], 5);
      const idxBahan = findCol([/bahan/], 6);
      const idxTahun = findCol([/tahun/], 7);
      const idxPabrik = findCol([/pabrik/], 8);
      const idxRangka = findCol([/rangka/], 9);
      const idxMesin = findCol([/mesin/], 10);
      const idxPolisi = findCol([/polisi/], 11);
      const idxBpkb = findCol([/bpkb/], 12);
      const idxAsal = findCol([/asal/], 13);
      const idxHarga = findCol([/harga/], 14);
      const idxKet = findCol([/keterangan/], 15);

      const namaBarang = cellText(getVal(idxNama));
      if (!namaBarang) continue;

      const harga = parseNumeric(getVal(idxHarga));
      const item: KibBItem = {
        id: createId('kib_b'),
        noUrut: Math.round(parseNumeric(getVal(idxNo))) || parsedItems.length + 1,
        kodeBarang: cellText(getVal(idxKode)),
        namaBarang,
        nomorRegister: cellText(getVal(idxReg)) || String(parsedItems.length + 1).padStart(4, '0'),
        merekTipe: cellText(getVal(idxMerek)),
        ukuranCC: cellText(getVal(idxUkuran)),
        bahan: cellText(getVal(idxBahan)),
        tahunPembelian: cellText(getVal(idxTahun)),
        nomorPabrik: cellText(getVal(idxPabrik)),
        nomorRangka: cellText(getVal(idxRangka)),
        nomorMesin: cellText(getVal(idxMesin)),
        nomorPolisi: cellText(getVal(idxPolisi)),
        nomorBpkb: cellText(getVal(idxBpkb)),
        asalUsul: cellText(getVal(idxAsal)),
        harga,
        jumlah: 1,
        hargaSatuan: harga,
        kondisi: 'B',
        keterangan: cellText(getVal(idxKet)),
      };
      parsedItems.push(item);
    } else if (targetKib === 'C') {
      const idxNo = findCol([/no\s*urut/, /^no$/], 0);
      const idxNama = findCol([/nama barang/, /jenis barang/], 1);
      const idxKode = findCol([/kode barang/], 2);
      const idxReg = findCol([/register/], 3);
      const idxKondisi = findCol([/kondisi/], 4);
      const idxBertingkat = findCol([/bertingkat/], 5);
      const idxBeton = findCol([/beton/], 6);
      const idxLuasLantai = findCol([/luas lantai/], 7);
      const idxLetak = findCol([/letak/, /lokasi/, /alamat/], 8);
      const idxDokTgl = findCol([/dokumen.*tanggal/, /tanggal/], 9);
      const idxDokNo = findCol([/dokumen.*nomor/, /nomor(?!.*register)(?!.*kode)/], 10);
      const idxLuasTanah = findCol([/luas tanah/, /^luas$/], 11);
      const idxStatusTanah = findCol([/status tanah/], 12);
      const idxKodeTanah = findCol([/kode tanah/], 13);
      const idxAsal = findCol([/asal/], 14);
      const idxHarga = findCol([/harga/], 15);
      const idxKet = findCol([/keterangan/], 16);

      const namaBarang = cellText(getVal(idxNama));
      if (!namaBarang) continue;

      const dokTgl = cellText(getVal(idxDokTgl));
      const item: KibCItem = {
        id: createId('kib_c'),
        noUrut: Math.round(parseNumeric(getVal(idxNo))) || parsedItems.length + 1,
        namaBarang,
        kodeBarang: cellText(getVal(idxKode)),
        nomorRegister: cellText(getVal(idxReg)) || String(parsedItems.length + 1).padStart(4, '0'),
        kondisiBangunan: cellText(getVal(idxKondisi)) || 'B',
        konstruksiBertingkat: cellText(getVal(idxBertingkat)) || 'Tidak',
        konstruksiBeton: cellText(getVal(idxBeton)) || 'Beton',
        luasLantai: parseNumeric(getVal(idxLuasLantai)),
        letakAlamat: cellText(getVal(idxLetak)),
        dokumenTanggal: dokTgl,
        dokumenNomor: cellText(getVal(idxDokNo)),
        luasTanah: parseNumeric(getVal(idxLuasTanah)),
        statusTanah: cellText(getVal(idxStatusTanah)),
        nomorKodeTanah: cellText(getVal(idxKodeTanah)),
        asalUsul: cellText(getVal(idxAsal)),
        harga: parseNumeric(getVal(idxHarga)),
        keterangan: cellText(getVal(idxKet)),
        tahunPerolehan: dokTgl.match(/\d{4}/)?.[0] || '',
      };
      parsedItems.push(item);
    } else if (targetKib === 'D') {
      const idxNo = findCol([/no\s*urut/, /^no$/], 0);
      const idxNama = findCol([/nama barang/, /jenis barang/], 1);
      const idxKode = findCol([/kode barang/], 2);
      const idxReg = findCol([/register/], 3);
      const idxKonstruksi = findCol([/konstruksi/], 4);
      const idxPanjang = findCol([/panjang/], 5);
      const idxLebar = findCol([/lebar/], 6);
      const idxLuas = findCol([/luas/], 7);
      const idxLetak = findCol([/letak/, /lokasi/], 8);
      const idxDokTgl = findCol([/dokumen.*tanggal/, /tanggal/], 9);
      const idxDokNo = findCol([/dokumen.*nomor/, /nomor(?!.*register)(?!.*kode)/], 10);
      const idxStatus = findCol([/status tanah/], 11);
      const idxKodeTanah = findCol([/kode tanah/], 12);
      const idxAsal = findCol([/asal/], 13);
      const idxHarga = findCol([/harga/], 14);
      const idxKondisi = findCol([/kondisi/], 15);
      const idxKet = findCol([/keterangan/], 16);

      const namaBarang = cellText(getVal(idxNama));
      if (!namaBarang) continue;

      const dokTgl = cellText(getVal(idxDokTgl));
      const item: KibDItem = {
        id: createId('kib_d'),
        noUrut: Math.round(parseNumeric(getVal(idxNo))) || parsedItems.length + 1,
        namaBarang,
        kodeBarang: cellText(getVal(idxKode)),
        nomorRegister: cellText(getVal(idxReg)) || String(parsedItems.length + 1).padStart(4, '0'),
        konstruksi: cellText(getVal(idxKonstruksi)),
        panjang: parseNumeric(getVal(idxPanjang)),
        lebar: parseNumeric(getVal(idxLebar)),
        luas: parseNumeric(getVal(idxLuas)),
        letakLokasi: cellText(getVal(idxLetak)),
        dokumenTanggal: dokTgl,
        dokumenNomor: cellText(getVal(idxDokNo)),
        statusTanah: cellText(getVal(idxStatus)),
        nomorKodeTanah: cellText(getVal(idxKodeTanah)),
        asalUsul: cellText(getVal(idxAsal)),
        harga: parseNumeric(getVal(idxHarga)),
        kondisi: cellText(getVal(idxKondisi)) || 'B',
        keterangan: cellText(getVal(idxKet)),
        tahunPerolehan: dokTgl.match(/\d{4}/)?.[0] || '',
      };
      parsedItems.push(item);
    } else if (targetKib === 'E') {
      const idxNo = findCol([/no\s*urut/, /^no$/], 0);
      const idxNama = findCol([/nama barang/, /jenis barang/], 1);
      const idxKode = findCol([/kode barang/], 2);
      const idxReg = findCol([/register/], 3);
      const idxJudul = findCol([/judul/, /buku.*pencipta/], 4);
      const idxSpes = findCol([/spesifikasi/], 5);
      const idxAsalDaerah = findCol([/asal daerah/], 6);
      const idxSeniPencipta = findCol([/kesenian.*pencipta/, /pencipta/], 7);
      const idxBahan = findCol([/kesenian.*bahan/, /bahan/], 8);
      const idxHewanJenis = findCol([/hewan.*jenis/, /^jenis$/], 9);
      const idxHewanUkuran = findCol([/hewan.*ukuran/, /ukuran/], 10);
      const idxJumlah = findCol([/jumlah/], 11);
      const idxTahun = findCol([/tahun/], 12);
      const idxAsal = findCol([/asal usul/, /asal/], 13);
      const idxHarga = findCol([/harga/], 14);
      const idxKet = findCol([/keterangan/], 15);

      const namaBarang = cellText(getVal(idxNama));
      if (!namaBarang) continue;

      const jumlah = Math.max(1, Math.round(parseNumeric(getVal(idxJumlah))) || 1);
      const harga = parseNumeric(getVal(idxHarga));
      const item: KibEItem = {
        id: createId('kib_e'),
        noUrut: Math.round(parseNumeric(getVal(idxNo))) || parsedItems.length + 1,
        namaBarang,
        kodeBarang: cellText(getVal(idxKode)),
        nomorRegister: cellText(getVal(idxReg)) || String(parsedItems.length + 1).padStart(4, '0'),
        bukuJudulPencipta: cellText(getVal(idxJudul)),
        bukuSpesifikasi: cellText(getVal(idxSpes)),
        kesenianAsalDaerah: cellText(getVal(idxAsalDaerah)),
        kesenianPencipta: cellText(getVal(idxSeniPencipta)),
        kesenianBahan: cellText(getVal(idxBahan)),
        hewanJenis: cellText(getVal(idxHewanJenis)),
        hewanUkuran: cellText(getVal(idxHewanUkuran)),
        jumlah,
        tahunCetakPembelian: cellText(getVal(idxTahun)),
        asalUsul: cellText(getVal(idxAsal)),
        harga,
        hargaSatuan: jumlah > 0 ? Math.round(harga / jumlah) : harga,
        kondisi: 'B',
        keterangan: cellText(getVal(idxKet)),
      };
      parsedItems.push(item);
    } else if (targetKib === 'F') {
      const idxNo = findCol([/no\s*urut/, /^no$/], 0);
      const idxNama = findCol([/nama barang/, /jenis barang/], 1);
      const idxBangunan = findCol([/bangunan/], 2);
      const idxBertingkat = findCol([/bertingkat/], 3);
      const idxBeton = findCol([/beton/], 4);
      const idxLuas = findCol([/luas/], 5);
      const idxLetak = findCol([/letak/, /lokasi/, /alamat/], 6);
      const idxDokTgl = findCol([/dokumen.*tanggal/], 7);
      const idxDokNo = findCol([/dokumen.*nomor/], 8);
      const idxTglMulai = findCol([/mulai/], 9);
      const idxStatus = findCol([/status tanah/], 10);
      const idxKodeTanah = findCol([/kode tanah/], 11);
      const idxAsal = findCol([/asal usul/, /pembiayaan/], 12);
      const idxNilai = findCol([/nilai kontrak/, /harga/], 13);
      const idxKet = findCol([/keterangan/], 14);

      const namaBarang = cellText(getVal(idxNama));
      if (!namaBarang) continue;

      const tglMulai = cellText(getVal(idxTglMulai));
      const item: KibFItem = {
        id: createId('kib_f'),
        noUrut: Math.round(parseNumeric(getVal(idxNo))) || parsedItems.length + 1,
        namaBarang,
        bangunan: cellText(getVal(idxBangunan)) || 'P',
        konstruksiBertingkat: cellText(getVal(idxBertingkat)) || 'Tidak',
        konstruksiBeton: cellText(getVal(idxBeton)) || 'Beton',
        luas: parseNumeric(getVal(idxLuas)),
        letakAlamat: cellText(getVal(idxLetak)),
        dokumenTanggal: cellText(getVal(idxDokTgl)),
        dokumenNomor: cellText(getVal(idxDokNo)),
        tanggalMulai: tglMulai,
        statusTanah: cellText(getVal(idxStatus)),
        nomorKodeTanah: cellText(getVal(idxKodeTanah)),
        asalUsulPembiayaan: cellText(getVal(idxAsal)),
        nilaiKontrak: parseNumeric(getVal(idxNilai)),
        keterangan: cellText(getVal(idxKet)),
        tahunMulai: tglMulai.match(/\d{4}/)?.[0] || '',
      };
      parsedItems.push(item);
    }
  }

  if (parsedItems.length === 0) {
    warnings.push('Header tabel ditemukan, namun tidak ada baris data barang yang terbaca.');
  }

  return { items: parsedItems, warnings };
}

function applyThinBorders(cell: ExcelJS.Cell) {
  cell.border = {
    top: { style: 'thin', color: { argb: 'FF000000' } },
    left: { style: 'thin', color: { argb: 'FF000000' } },
    bottom: { style: 'thin', color: { argb: 'FF000000' } },
    right: { style: 'thin', color: { argb: 'FF000000' } },
  };
}

/**
 * Adds Official Kop Surat Sekolah (Logo Kiri, 7 centered lines, Logo Kanan, double bottom border)
 * to an ExcelJS worksheet and returns the next available row index.
 */
export async function addExcelKopSurat(
  wb: ExcelJS.Workbook,
  ws: ExcelJS.Worksheet,
  profile: SchoolProfile,
  totalCols: number
): Promise<number> {
  if (profile.showKopInReports === false) {
    return 1;
  }

  if (profile.useCustomKopImage && profile.kopCustomImageDataUrl) {
    try {
      const png = await imageSrcToPngDataUrl(profile.kopCustomImageDataUrl, 1200, 240);
      const base64 = png.dataUrl.split(',')[1];
      const imgId = wb.addImage({ base64, extension: 'png' });
      const targetWidth = Math.min(1100, totalCols * 75);
      const targetHeight = Math.round(targetWidth * (png.height / png.width));
      ws.addImage(imgId, {
        tl: { col: 0, row: 0 },
        ext: { width: targetWidth, height: Math.min(140, targetHeight) },
      });
      for (let r = 1; r <= 6; r++) ws.getRow(r).height = 20;
      return 8;
    } catch {
      // Fallback to structured Kop
    }
  }

  const kopLines: Array<{ text: string; size: number }> = [
    { text: (profile.kopBaris1 || 'PEMERINTAH PROVINSI NUSA TENGGARA TIMUR').toUpperCase(), size: 11 },
    { text: (profile.kopBaris2 || 'DINAS PENDIDIKAN DAN KEBUDAYAAN').toUpperCase(), size: 11 },
    { text: (profile.kopBaris3 || 'CABANG DINAS PENDIDIKAN WILAYAH VI').toUpperCase(), size: 10 },
    { text: (profile.kopBaris4 || '(KAB. MANGGARAI BARAT, KAB. MANGGARAI KAB. MANGGARAI TIMUR)').toUpperCase(), size: 9.5 },
    { text: (profile.kopBaris5 || 'SEKOLAH MENENGAH KEJURUAN NEGERI 1 LEMBOR SELATAN').toUpperCase(), size: 12 },
    { text: `Email : ${profile.kopEmail || 'smknlemborselatan966@gmail.com'}`, size: 9 },
    { text: `Alamat: ${profile.kopAlamat || 'Wae Mege-Desa Watu Tiri-Kec. Lembor Selatan-Kab. Manggarai Barat-Prov.NTT'}`, size: 9 },
  ];

  kopLines.forEach((line, idx) => {
    const r = idx + 1;
    ws.mergeCells(r, 2, r, Math.max(2, totalCols - 1));
    const cell = ws.getCell(r, 2);
    cell.value = line.text;
    cell.font = { name: 'Arial', size: line.size, bold: true, color: { argb: 'FF000000' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(r).height = 17;
  });

  // Double heavy border below row 7
  for (let c = 1; c <= totalCols; c++) {
    ws.getCell(7, c).border = {
      bottom: { style: 'double', color: { argb: 'FF000000' } },
    };
    ws.getCell(8, c).border = {
      top: { style: 'medium', color: { argb: 'FF000000' } },
    };
  }
  ws.getRow(8).height = 6;

  // Embed Left & Right Logos
  try {
    const leftSrc = profile.logoKiriDataUrl || DEFAULT_LOGO_NTT_DATA_URL;
    const rightSrc = profile.logoKananDataUrl || DEFAULT_LOGO_SMK_DATA_URL;
    const [leftPng, rightPng] = await Promise.all([
      imageSrcToPngDataUrl(leftSrc, 220, 242),
      imageSrcToPngDataUrl(rightSrc, 220, 242),
    ]);
    const leftId = wb.addImage({
      base64: leftPng.dataUrl.split(',')[1],
      extension: 'png',
    });
    const rightId = wb.addImage({
      base64: rightPng.dataUrl.split(',')[1],
      extension: 'png',
    });

    ws.addImage(leftId, {
      tl: { col: 0.15, row: 0.2 },
      ext: { width: 82, height: 90 },
    });
    ws.addImage(rightId, {
      tl: { col: Math.max(2, totalCols - 1.3), row: 0.2 },
      ext: { width: 82, height: 90 },
    });
  } catch {
    // Ignore image errors in headless environments
  }

  return 9;
}

export async function exportKibToExcel(
  kibType: KibType,
  items: any[],
  profile: SchoolProfile
): Promise<void> {
  const wb = new ExcelJS.Workbook();
  const meta = KIB_METADATA[kibType];
  const ws = wb.addWorksheet(`KIB ${kibType}`, {
    pageSetup: {
      paperSize: 9,
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  const colCountMap: Record<KibType, number> = {
    A: 14,
    B: 16,
    C: 17,
    D: 17,
    E: 16,
    F: 15,
  };
  const totalCols = colCountMap[kibType];

  const startRow = await addExcelKopSurat(wb, ws, profile, totalCols);

  // Title & KOP identitas unit from School Profile
  ws.mergeCells(startRow, 1, startRow, totalCols);
  const titleCell = ws.getCell(startRow, 1);
  titleCell.value = meta.officialTitle;
  titleCell.font = { name: 'Arial', size: 12, bold: true };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(startRow + 1, 1, startRow + 1, totalCols);
  const subTitleCell = ws.getCell(startRow + 1, 1);
  subTitleCell.value = meta.shortTitle;
  subTitleCell.font = { name: 'Arial', size: 11, bold: true };
  subTitleCell.alignment = { horizontal: 'center', vertical: 'middle' };

  const kopEntries: Array<[string, string]> = [
    ['NAMA OPD', profile.namaOpd],
    ['NAMA UNIT', profile.namaUnit],
    ['KODE LOKASI', profile.kodeLokasi],
    ['KABUPATEN/KOTA', profile.kabupatenKota],
    ['TAHUN PENCATATAN', profile.tahunPencatatan],
    ['UNIT PENGGUNA', profile.unitPengguna],
  ];

  kopEntries.forEach(([label, val], idx) => {
    const r = startRow + 3 + idx;
    ws.mergeCells(r, 1, r, 2);
    ws.getCell(r, 1).value = label;
    ws.getCell(r, 1).font = { name: 'Arial', size: 9, bold: true };
    ws.getCell(r, 3).value = `: ${val || '-'}`;
    ws.getCell(r, 3).font = { name: 'Arial', size: 9 };
  });

  const headerStart = startRow + 10;
  let dataStartRow = headerStart + 3;

  if (kibType === 'A') {
    const r1 = headerStart;
    const r2 = headerStart + 1;
    const r3 = headerStart + 2;
    const singleCols = [
      { col: 1, label: 'No Urut' },
      { col: 2, label: 'Jenis Barang / Nama Barang' },
      { col: 3, label: 'Kode Barang' },
      { col: 4, label: 'Nomor Register' },
      { col: 5, label: 'Luas (m2)' },
      { col: 6, label: 'Tahun Pengadaan' },
      { col: 7, label: 'Letak / Alamat' },
      { col: 11, label: 'Penggunaan' },
      { col: 12, label: 'Asal Usul' },
      { col: 13, label: 'Harga (Rp)' },
      { col: 14, label: 'Keterangan' },
    ];
    for (const s of singleCols) {
      ws.mergeCells(r1, s.col, r3, s.col);
      ws.getCell(r1, s.col).value = s.label;
    }
    ws.mergeCells(r1, 8, r1, 10);
    ws.getCell(r1, 8).value = 'Status Tanah';
    ws.mergeCells(r2, 8, r3, 8);
    ws.getCell(r2, 8).value = 'Hak';
    ws.mergeCells(r2, 9, r2, 10);
    ws.getCell(r2, 9).value = 'Sertifikat';
    ws.getCell(r3, 9).value = 'Tanggal';
    ws.getCell(r3, 10).value = 'Nomor';
    dataStartRow = r3 + 1;
  } else if (kibType === 'B') {
    const r1 = headerStart;
    const headers = [
      'No Urut',
      'Kode Barang',
      'Nama Barang',
      'Nomor Register',
      'Merek / Tipe',
      'Ukuran / CC',
      'Bahan',
      'Tahun Pembelian',
      'Nomor Pabrik',
      'Nomor Rangka',
      'Nomor Mesin',
      'Nomor Polisi',
      'Nomor BPKB',
      'Asal Usul',
      'Harga (Rp)',
      'Keterangan',
    ];
    headers.forEach((h, i) => {
      ws.getCell(r1, i + 1).value = h;
    });
    dataStartRow = r1 + 1;
  } else if (kibType === 'C') {
    const r1 = headerStart;
    const r2 = headerStart + 1;
    const singles = [
      { col: 1, label: 'No Urut' },
      { col: 2, label: 'Nama Barang' },
      { col: 3, label: 'Kode Barang' },
      { col: 4, label: 'Nomor Register' },
      { col: 5, label: 'Kondisi Bangunan' },
      { col: 8, label: 'Luas Lantai (m2)' },
      { col: 9, label: 'Letak / Lokasi Alamat' },
      { col: 12, label: 'Luas Tanah (m2)' },
      { col: 13, label: 'Status Tanah' },
      { col: 14, label: 'Nomor Kode Tanah' },
      { col: 15, label: 'Asal Usul' },
      { col: 16, label: 'Harga (Rp)' },
      { col: 17, label: 'Keterangan' },
    ];
    for (const s of singles) {
      ws.mergeCells(r1, s.col, r2, s.col);
      ws.getCell(r1, s.col).value = s.label;
    }
    ws.mergeCells(r1, 6, r1, 7);
    ws.getCell(r1, 6).value = 'Konstruksi';
    ws.getCell(r2, 6).value = 'Bertingkat / Tidak';
    ws.getCell(r2, 7).value = 'Beton / Tidak';

    ws.mergeCells(r1, 10, r1, 11);
    ws.getCell(r1, 10).value = 'Dokumen Gedung';
    ws.getCell(r2, 10).value = 'Tanggal';
    ws.getCell(r2, 11).value = 'Nomor';
    dataStartRow = r2 + 1;
  } else if (kibType === 'D') {
    const r1 = headerStart;
    const r2 = headerStart + 1;
    const singles = [
      { col: 1, label: 'No Urut' },
      { col: 2, label: 'Nama Barang' },
      { col: 3, label: 'Kode Barang' },
      { col: 4, label: 'Nomor Register' },
      { col: 5, label: 'Konstruksi' },
      { col: 6, label: 'Panjang (km)' },
      { col: 7, label: 'Lebar (m)' },
      { col: 8, label: 'Luas (m2)' },
      { col: 9, label: 'Letak / Lokasi' },
      { col: 12, label: 'Status Tanah' },
      { col: 13, label: 'Nomor Kode Tanah' },
      { col: 14, label: 'Asal Usul' },
      { col: 15, label: 'Harga (Rp)' },
      { col: 16, label: 'Kondisi (B / KB / RB)' },
      { col: 17, label: 'Keterangan' },
    ];
    for (const s of singles) {
      ws.mergeCells(r1, s.col, r2, s.col);
      ws.getCell(r1, s.col).value = s.label;
    }
    ws.mergeCells(r1, 10, r1, 11);
    ws.getCell(r1, 10).value = 'Dokumen';
    ws.getCell(r2, 10).value = 'Tanggal';
    ws.getCell(r2, 11).value = 'Nomor';
    dataStartRow = r2 + 1;
  } else if (kibType === 'E') {
    const r1 = headerStart;
    const r2 = headerStart + 1;
    const singles = [
      { col: 1, label: 'No Urut' },
      { col: 2, label: 'Nama Barang' },
      { col: 3, label: 'Kode Barang' },
      { col: 4, label: 'Nomor Register' },
      { col: 12, label: 'Jumlah' },
      { col: 13, label: 'Tahun Cetak / Pembelian' },
      { col: 14, label: 'Asal Usul' },
      { col: 15, label: 'Harga (Rp)' },
      { col: 16, label: 'Keterangan' },
    ];
    for (const s of singles) {
      ws.mergeCells(r1, s.col, r2, s.col);
      ws.getCell(r1, s.col).value = s.label;
    }
    ws.mergeCells(r1, 5, r1, 6);
    ws.getCell(r1, 5).value = 'Buku';
    ws.getCell(r2, 5).value = 'Judul / Pencipta';
    ws.getCell(r2, 6).value = 'Spesifikasi';

    ws.mergeCells(r1, 7, r1, 9);
    ws.getCell(r1, 7).value = 'Kesenian';
    ws.getCell(r2, 7).value = 'Asal Daerah';
    ws.getCell(r2, 8).value = 'Pencipta';
    ws.getCell(r2, 9).value = 'Bahan';

    ws.mergeCells(r1, 10, r1, 11);
    ws.getCell(r1, 10).value = 'Hewan';
    ws.getCell(r2, 10).value = 'Jenis';
    ws.getCell(r2, 11).value = 'Ukuran';
    dataStartRow = r2 + 1;
  } else if (kibType === 'F') {
    const r1 = headerStart;
    const r2 = headerStart + 1;
    const singles = [
      { col: 1, label: 'No Urut' },
      { col: 2, label: 'Nama Barang' },
      { col: 3, label: 'Bangunan (P / SP / D)' },
      { col: 6, label: 'Luas (m2)' },
      { col: 7, label: 'Letak / Lokasi Alamat' },
      { col: 10, label: 'Tgl Mulai' },
      { col: 11, label: 'Status Tanah' },
      { col: 12, label: 'Nomor Kode Tanah' },
      { col: 13, label: 'Asal Usul Pembiayaan' },
      { col: 14, label: 'Nilai Kontrak (Rp)' },
      { col: 15, label: 'Keterangan' },
    ];
    for (const s of singles) {
      ws.mergeCells(r1, s.col, r2, s.col);
      ws.getCell(r1, s.col).value = s.label;
    }
    ws.mergeCells(r1, 4, r1, 5);
    ws.getCell(r1, 4).value = 'Konstruksi';
    ws.getCell(r2, 4).value = 'Bertingkat / Tidak';
    ws.getCell(r2, 5).value = 'Beton / Tidak';

    ws.mergeCells(r1, 8, r1, 9);
    ws.getCell(r1, 8).value = 'Dokumen';
    ws.getCell(r2, 8).value = 'Tanggal';
    ws.getCell(r2, 9).value = 'Nomor';
    dataStartRow = r2 + 1;
  }

  for (let r = headerStart; r < dataStartRow; r++) {
    ws.getRow(r).height = 24;
    for (let c = 1; c <= totalCols; c++) {
      const cell = ws.getCell(r, c);
      cell.font = { name: 'Arial', size: 8.5, bold: true };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE2E8F0' },
      };
      applyThinBorders(cell);
    }
  }

  const numRowIdx = dataStartRow;
  for (let c = 1; c <= totalCols; c++) {
    const cell = ws.getCell(numRowIdx, c);
    cell.value = c;
    cell.font = { name: 'Arial', size: 8, italic: true };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF8FAFC' },
    };
    applyThinBorders(cell);
  }
  dataStartRow += 1;

  let totalNilai = 0;
  let totalJumlah = 0;

  items.forEach((item, idx) => {
    const rowIdx = dataStartRow + idx;
    let rowValues: any[] = [];
    let priceCol = totalCols - 1;

    if (kibType === 'A') {
      const x = item as KibAItem;
      totalNilai += x.harga || 0;
      totalJumlah += 1;
      priceCol = 13;
      rowValues = [
        idx + 1,
        x.namaBarang,
        x.kodeBarang,
        x.nomorRegister,
        x.luas,
        x.tahunPengadaan,
        x.letakAlamat,
        x.statusHak,
        x.sertifikatTanggal,
        x.sertifikatNomor,
        x.penggunaan,
        x.asalUsul,
        x.harga,
        x.keterangan,
      ];
    } else if (kibType === 'B') {
      const x = item as KibBItem;
      totalNilai += x.harga || 0;
      totalJumlah += x.jumlah || 1;
      priceCol = 15;
      rowValues = [
        idx + 1,
        x.kodeBarang,
        x.namaBarang,
        x.nomorRegister,
        x.merekTipe,
        x.ukuranCC,
        x.bahan,
        x.tahunPembelian,
        x.nomorPabrik,
        x.nomorRangka,
        x.nomorMesin,
        x.nomorPolisi,
        x.nomorBpkb,
        x.asalUsul,
        x.harga,
        x.keterangan,
      ];
    } else if (kibType === 'C') {
      const x = item as KibCItem;
      totalNilai += x.harga || 0;
      totalJumlah += 1;
      priceCol = 16;
      rowValues = [
        idx + 1,
        x.namaBarang,
        x.kodeBarang,
        x.nomorRegister,
        x.kondisiBangunan,
        x.konstruksiBertingkat,
        x.konstruksiBeton,
        x.luasLantai,
        x.letakAlamat,
        x.dokumenTanggal,
        x.dokumenNomor,
        x.luasTanah,
        x.statusTanah,
        x.nomorKodeTanah,
        x.asalUsul,
        x.harga,
        x.keterangan,
      ];
    } else if (kibType === 'D') {
      const x = item as KibDItem;
      totalNilai += x.harga || 0;
      totalJumlah += 1;
      priceCol = 15;
      rowValues = [
        idx + 1,
        x.namaBarang,
        x.kodeBarang,
        x.nomorRegister,
        x.konstruksi,
        x.panjang,
        x.lebar,
        x.luas,
        x.letakLokasi,
        x.dokumenTanggal,
        x.dokumenNomor,
        x.statusTanah,
        x.nomorKodeTanah,
        x.asalUsul,
        x.harga,
        x.kondisi,
        x.keterangan,
      ];
    } else if (kibType === 'E') {
      const x = item as KibEItem;
      totalNilai += x.harga || 0;
      totalJumlah += x.jumlah || 1;
      priceCol = 15;
      rowValues = [
        idx + 1,
        x.namaBarang,
        x.kodeBarang,
        x.nomorRegister,
        x.bukuJudulPencipta,
        x.bukuSpesifikasi,
        x.kesenianAsalDaerah,
        x.kesenianPencipta,
        x.kesenianBahan,
        x.hewanJenis,
        x.hewanUkuran,
        x.jumlah,
        x.tahunCetakPembelian,
        x.asalUsul,
        x.harga,
        x.keterangan,
      ];
    } else if (kibType === 'F') {
      const x = item as KibFItem;
      totalNilai += x.nilaiKontrak || 0;
      totalJumlah += 1;
      priceCol = 14;
      rowValues = [
        idx + 1,
        x.namaBarang,
        x.bangunan,
        x.konstruksiBertingkat,
        x.konstruksiBeton,
        x.luas,
        x.letakAlamat,
        x.dokumenTanggal,
        x.dokumenNomor,
        x.tanggalMulai,
        x.statusTanah,
        x.nomorKodeTanah,
        x.asalUsulPembiayaan,
        x.nilaiKontrak,
        x.keterangan,
      ];
    }

    rowValues.forEach((val, colIdx) => {
      const cell = ws.getCell(rowIdx, colIdx + 1);
      cell.value = val;
      cell.font = { name: 'Arial', size: 8.5 };
      cell.alignment = {
        vertical: 'middle',
        horizontal: colIdx === 0 ? 'center' : colIdx + 1 === priceCol ? 'right' : 'left',
        wrapText: true,
      };
      if (colIdx + 1 === priceCol) {
        cell.numFmt = '#,##0';
      }
      applyThinBorders(cell);
    });
  });

  const totalRowIdx = dataStartRow + items.length;
  const priceColIdx =
    kibType === 'A'
      ? 13
      : kibType === 'B'
      ? 15
      : kibType === 'C'
      ? 16
      : kibType === 'D'
      ? 15
      : kibType === 'E'
      ? 15
      : 14;

  ws.mergeCells(totalRowIdx, 1, totalRowIdx, priceColIdx - 1);
  ws.getCell(totalRowIdx, 1).value = `JUMLAH TOTAL (${items.length} baris / ${totalJumlah} unit barang)`;
  ws.getCell(totalRowIdx, priceColIdx).value = totalNilai;
  ws.getCell(totalRowIdx, priceColIdx).numFmt = '#,##0';

  for (let c = 1; c <= totalCols; c++) {
    const cell = ws.getCell(totalRowIdx, c);
    cell.font = { name: 'Arial', size: 9, bold: true };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF1F5F9' },
    };
    cell.alignment = {
      vertical: 'middle',
      horizontal: c === priceColIdx ? 'right' : 'center',
    };
    applyThinBorders(cell);
  }

  const terbilangRowIdx = totalRowIdx + 1;
  ws.mergeCells(terbilangRowIdx, 1, terbilangRowIdx, totalCols);
  const tbCell = ws.getCell(terbilangRowIdx, 1);
  tbCell.value = `Terbilang: ${terbilangRupiah(totalNilai)}`;
  tbCell.font = { name: 'Arial', size: 9, italic: true, bold: true };

  // Signature block (Kepala Sekolah & Pengurus Barang - NO Operator)
  const sigStart = terbilangRowIdx + 3;
  const leftColStart = 2;
  const leftColEnd = 5;
  const rightColStart = totalCols - 4;
  const rightColEnd = totalCols - 1;

  const tanggalStr = formatTanggalIndonesia(new Date());
  const tempat = profile.tempatTtd || 'Lembor Selatan';

  ws.mergeCells(sigStart, leftColStart, sigStart, leftColEnd);
  ws.getCell(sigStart, leftColStart).value = 'Mengetahui,';
  ws.mergeCells(sigStart + 1, leftColStart, sigStart + 1, leftColEnd);
  ws.getCell(sigStart + 1, leftColStart).value = 'Kepala Sekolah';

  ws.mergeCells(sigStart + 5, leftColStart, sigStart + 5, leftColEnd);
  ws.getCell(sigStart + 5, leftColStart).value = profile.kepalaSekolahNama || '-';
  ws.getCell(sigStart + 5, leftColStart).font = { name: 'Arial', size: 9, bold: true, underline: true };
  ws.mergeCells(sigStart + 6, leftColStart, sigStart + 6, leftColEnd);
  ws.getCell(sigStart + 6, leftColStart).value = `NIP. ${profile.kepalaSekolahNip || '-'}`;

  ws.mergeCells(sigStart, rightColStart, sigStart, rightColEnd);
  ws.getCell(sigStart, rightColStart).value = `${tempat}, ${tanggalStr}`;
  ws.mergeCells(sigStart + 1, rightColStart, sigStart + 1, rightColEnd);
  ws.getCell(sigStart + 1, rightColStart).value = 'Pengurus Barang';

  ws.mergeCells(sigStart + 5, rightColStart, sigStart + 5, rightColEnd);
  ws.getCell(sigStart + 5, rightColStart).value = profile.pengurusBarangNama || 'Vinsensia Mumu, S.Pd';
  ws.getCell(sigStart + 5, rightColStart).font = { name: 'Arial', size: 9, bold: true, underline: true };
  ws.mergeCells(sigStart + 6, rightColStart, sigStart + 6, rightColEnd);
  ws.getCell(sigStart + 6, rightColStart).value = `NIP. ${profile.pengurusBarangNip || '-'}`;

  for (let r = sigStart; r <= sigStart + 6; r++) {
    for (const c of [leftColStart, rightColStart]) {
      const cell = ws.getCell(r, c);
      if (!cell.font) cell.font = { name: 'Arial', size: 9 };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    }
  }

  for (let c = 1; c <= totalCols; c++) {
    ws.getColumn(c).width = c === 1 ? 14 : c === 2 || c === 3 ? 22 : c === priceColIdx ? 18 : 15;
  }

  const fileNames: Record<KibType, string> = {
    A: 'KIB_A_Tanah.xlsx',
    B: 'KIB_B_Peralatan_dan_Mesin.xlsx',
    C: 'KIB_C_Gedung_dan_Bangunan.xlsx',
    D: 'KIB_D_Jalan_Irigasi_dan_Jaringan.xlsx',
    E: 'KIB_E_Aset_Tetap_Lainnya.xlsx',
    F: 'KIB_F_Konstruksi_Dalam_Pengerjaan.xlsx',
  };

  const outBuffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([outBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileNames[kibType];
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function exportGenericReportToExcel(opts: {
  sheetName: string;
  title: string;
  subtitle: string;
  headers: string[];
  rows: (string | number)[][];
  priceColIndex?: number;
  totalLabel: string;
  totalValue?: number;
  fileName: string;
  profile: SchoolProfile;
}): Promise<void> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(opts.sheetName, {
    pageSetup: {
      paperSize: 9,
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  const totalCols = Math.max(6, opts.headers.length);
  let r = await addExcelKopSurat(wb, ws, opts.profile, totalCols);

  ws.mergeCells(r, 1, r, totalCols);
  ws.getCell(r, 1).value = opts.title;
  ws.getCell(r, 1).font = { name: 'Arial', size: 12, bold: true };
  ws.getCell(r, 1).alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(r + 1, 1, r + 1, totalCols);
  ws.getCell(r + 1, 1).value = opts.subtitle;
  ws.getCell(r + 1, 1).font = { name: 'Arial', size: 9.5 };
  ws.getCell(r + 1, 1).alignment = { horizontal: 'center', vertical: 'middle' };

  const headerRow = r + 3;
  opts.headers.forEach((h, i) => {
    const cell = ws.getCell(headerRow, i + 1);
    cell.value = h;
    cell.font = { name: 'Arial', size: 9, bold: true };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
    applyThinBorders(cell);
  });
  ws.getRow(headerRow).height = 24;

  opts.rows.forEach((rowVals, rowIdx) => {
    const rowNum = headerRow + 1 + rowIdx;
    rowVals.forEach((val, colIdx) => {
      const cell = ws.getCell(rowNum, colIdx + 1);
      cell.value = val;
      cell.font = { name: 'Arial', size: 8.5 };
      cell.alignment = {
        vertical: 'middle',
        horizontal: colIdx === 0 ? 'center' : colIdx === opts.priceColIndex ? 'right' : 'left',
        wrapText: true,
      };
      if (colIdx === opts.priceColIndex && typeof val === 'number') {
        cell.numFmt = '#,##0';
      }
      applyThinBorders(cell);
    });
  });

  const sumRow = headerRow + 1 + opts.rows.length;
  ws.mergeCells(sumRow, 1, sumRow, Math.max(1, (opts.priceColIndex ?? opts.headers.length - 1)));
  ws.getCell(sumRow, 1).value = opts.totalLabel;
  if (opts.priceColIndex !== undefined && opts.totalValue !== undefined) {
    ws.getCell(sumRow, opts.priceColIndex + 1).value = opts.totalValue;
    ws.getCell(sumRow, opts.priceColIndex + 1).numFmt = '#,##0';
  }
  for (let c = 1; c <= opts.headers.length; c++) {
    const cell = ws.getCell(sumRow, c);
    cell.font = { name: 'Arial', size: 9, bold: true };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
    applyThinBorders(cell);
  }

  const sigStart = sumRow + 3;
  const tanggalStr = formatTanggalIndonesia(new Date());
  const tempat = opts.profile.tempatTtd || 'Lembor Selatan';

  ws.mergeCells(sigStart, 1, sigStart, 3);
  ws.getCell(sigStart, 1).value = 'Mengetahui,';
  ws.mergeCells(sigStart + 1, 1, sigStart + 1, 3);
  ws.getCell(sigStart + 1, 1).value = 'Kepala Sekolah';
  ws.mergeCells(sigStart + 5, 1, sigStart + 5, 3);
  ws.getCell(sigStart + 5, 1).value = opts.profile.kepalaSekolahNama;
  ws.getCell(sigStart + 5, 1).font = { name: 'Arial', size: 9, bold: true, underline: true };
  ws.mergeCells(sigStart + 6, 1, sigStart + 6, 3);
  ws.getCell(sigStart + 6, 1).value = `NIP. ${opts.profile.kepalaSekolahNip}`;

  const rc1 = Math.max(4, totalCols - 2);
  ws.mergeCells(sigStart, rc1, sigStart, totalCols);
  ws.getCell(sigStart, rc1).value = `${tempat}, ${tanggalStr}`;
  ws.mergeCells(sigStart + 1, rc1, sigStart + 1, totalCols);
  ws.getCell(sigStart + 1, rc1).value = 'Pengurus Barang';
  ws.mergeCells(sigStart + 5, rc1, sigStart + 5, totalCols);
  ws.getCell(sigStart + 5, rc1).value = opts.profile.pengurusBarangNama;
  ws.getCell(sigStart + 5, rc1).font = { name: 'Arial', size: 9, bold: true, underline: true };
  ws.mergeCells(sigStart + 6, rc1, sigStart + 6, totalCols);
  ws.getCell(sigStart + 6, rc1).value = `NIP. ${opts.profile.pengurusBarangNip}`;

  for (let row = sigStart; row <= sigStart + 6; row++) {
    for (const col of [1, rc1]) {
      ws.getCell(row, col).alignment = { horizontal: 'center', vertical: 'middle' };
    }
  }

  for (let c = 1; c <= totalCols; c++) {
    ws.getColumn(c).width = c === 1 ? 14 : 20;
  }

  const outBuffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([outBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = opts.fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
