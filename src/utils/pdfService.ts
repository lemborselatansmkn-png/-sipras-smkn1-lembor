import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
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
  formatAngka,
  formatRupiah,
  formatTanggalIndonesia,
  terbilangRupiah,
} from './formatters';
import {
  DEFAULT_LOGO_NTT_DATA_URL,
  DEFAULT_LOGO_SMK_DATA_URL,
  imageSrcToPngDataUrl,
} from './kopLogos';

/**
 * Draws the official Kop Surat Sekolah onto page 1 of a jsPDF document
 * and returns the Y coordinate immediately below the double rule.
 */
export async function drawPdfKopSurat(
  doc: jsPDF,
  profile: SchoolProfile,
  startY = 8
): Promise<number> {
  if (profile.showKopInReports === false) {
    return startY;
  }

  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 12;

  if (profile.useCustomKopImage && profile.kopCustomImageDataUrl) {
    try {
      const png = await imageSrcToPngDataUrl(profile.kopCustomImageDataUrl, 1200, 260);
      const maxW = pageWidth - marginX * 2;
      const ratio = png.height / png.width;
      const drawH = Math.min(34, maxW * ratio);
      const drawW = drawH / ratio;
      doc.addImage(png.dataUrl, 'PNG', (pageWidth - drawW) / 2, startY, drawW, drawH);
      return startY + drawH + 4;
    } catch {
      // Fallback to structured Kop if custom image fails
    }
  }

  const leftSrc = profile.logoKiriDataUrl || DEFAULT_LOGO_NTT_DATA_URL;
  const rightSrc = profile.logoKananDataUrl || DEFAULT_LOGO_SMK_DATA_URL;

  try {
    const [leftPng, rightPng] = await Promise.all([
      imageSrcToPngDataUrl(leftSrc, 260, 286),
      imageSrcToPngDataUrl(rightSrc, 260, 286),
    ]);
    const logoW = 20;
    const logoH = 22;
    doc.addImage(leftPng.dataUrl, 'PNG', marginX + 2, startY + 1, logoW, logoH);
    doc.addImage(
      rightPng.dataUrl,
      'PNG',
      pageWidth - marginX - logoW - 2,
      startY + 1,
      logoW,
      logoH
    );
  } catch {
    // Continue rendering text Kop even if canvas rasterization is unavailable
  }

  const centerX = pageWidth / 2;
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');

  doc.setFontSize(10.5);
  doc.text(
    (profile.kopBaris1 || 'PEMERINTAH PROVINSI NUSA TENGGARA TIMUR').toUpperCase(),
    centerX,
    startY + 4.5,
    { align: 'center' }
  );
  doc.text(
    (profile.kopBaris2 || 'DINAS PENDIDIKAN DAN KEBUDAYAAN').toUpperCase(),
    centerX,
    startY + 9,
    { align: 'center' }
  );
  doc.setFontSize(9.5);
  doc.text(
    (profile.kopBaris3 || 'CABANG DINAS PENDIDIKAN WILAYAH VI').toUpperCase(),
    centerX,
    startY + 13.2,
    { align: 'center' }
  );
  doc.setFontSize(8.5);
  doc.text(
    (
      profile.kopBaris4 ||
      '(KAB. MANGGARAI BARAT, KAB. MANGGARAI KAB. MANGGARAI TIMUR)'
    ).toUpperCase(),
    centerX,
    startY + 17,
    { align: 'center' }
  );
  doc.setFontSize(11);
  doc.text(
    (
      profile.kopBaris5 ||
      'SEKOLAH MENENGAH KEJURUAN NEGERI 1 LEMBOR SELATAN'
    ).toUpperCase(),
    centerX,
    startY + 21.5,
    { align: 'center' }
  );
  doc.setFontSize(8);
  doc.text(
    `Email : ${profile.kopEmail || 'smknlemborselatan966@gmail.com'}`,
    centerX,
    startY + 25.3,
    { align: 'center' }
  );
  doc.text(
    `Alamat: ${
      profile.kopAlamat ||
      'Wae Mege-Desa Watu Tiri-Kec. Lembor Selatan-Kab. Manggarai Barat-Prov.NTT'
    }`,
    centerX,
    startY + 29,
    { align: 'center' }
  );

  // Thick double border under Kop text
  const lineY = startY + 31.5;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.3);
  doc.line(marginX, lineY, pageWidth - marginX, lineY);
  doc.setLineWidth(1.0);
  doc.line(marginX, lineY + 1.1, pageWidth - marginX, lineY + 1.1);
  doc.setLineWidth(0.3);
  doc.line(marginX, lineY + 2.2, pageWidth - marginX, lineY + 2.2);

  return lineY + 6;
}

export function drawPdfSignatureBlock(
  doc: jsPDF,
  profile: SchoolProfile,
  sigY: number
): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const leftX = 48;
  const rightX = pageWidth - 52;
  const tanggalStr = formatTanggalIndonesia(new Date());
  const tempat = profile.tempatTtd || 'Lembor Selatan';

  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Mengetahui,', leftX, sigY, { align: 'center' });
  doc.text('Kepala Sekolah', leftX, sigY + 4.5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.text(profile.kepalaSekolahNama || '-', leftX, sigY + 22, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.text(`NIP. ${profile.kepalaSekolahNip || '-'}`, leftX, sigY + 26.5, {
    align: 'center',
  });

  doc.text(`${tempat}, ${tanggalStr}`, rightX, sigY, { align: 'center' });
  doc.text('Pengurus Barang', rightX, sigY + 4.5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.text(
    profile.pengurusBarangNama || 'Vinsensia Mumu, S.Pd',
    rightX,
    sigY + 22,
    { align: 'center' }
  );
  doc.setFont('helvetica', 'normal');
  doc.text(`NIP. ${profile.pengurusBarangNip || '-'}`, rightX, sigY + 26.5, {
    align: 'center',
  });
}

export async function exportKibToPdf(
  kibType: KibType,
  items: any[],
  profile: SchoolProfile
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const meta = KIB_METADATA[kibType];
  const pageWidth = doc.internal.pageSize.getWidth();

  let cursorY = await drawPdfKopSurat(doc, profile, 8);

  // Official KIB Title & Identity
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(meta.officialTitle, pageWidth / 2, cursorY, { align: 'center' });
  doc.setFontSize(9.5);
  doc.text(meta.shortTitle, pageWidth / 2, cursorY + 4.5, { align: 'center' });

  cursorY += 10;
  doc.setFontSize(8);
  const leftLabels: Array<[string, string]> = [
    ['NAMA OPD', profile.namaOpd],
    ['NAMA UNIT', profile.namaUnit],
    ['KODE LOKASI', profile.kodeLokasi],
  ];
  const rightLabels: Array<[string, string]> = [
    ['KABUPATEN/KOTA', profile.kabupatenKota],
    ['TAHUN PENCATATAN', profile.tahunPencatatan],
    ['UNIT PENGGUNA', profile.unitPengguna],
  ];

  leftLabels.forEach(([k, v], i) => {
    const y = cursorY + i * 4.2;
    doc.setFont('helvetica', 'bold');
    doc.text(k, 12, y);
    doc.setFont('helvetica', 'normal');
    doc.text(`: ${v || '-'}`, 42, y);
  });

  rightLabels.forEach(([k, v], i) => {
    const y = cursorY + i * 4.2;
    doc.setFont('helvetica', 'bold');
    doc.text(k, pageWidth / 2 + 10, y);
    doc.setFont('helvetica', 'normal');
    doc.text(`: ${v || '-'}`, pageWidth / 2 + 46, y);
  });

  const tableStartY = cursorY + 14;

  let head: any[] = [];
  let body: any[] = [];
  let totalNilai = 0;
  let totalJumlah = 0;
  let priceColIdx = 12;

  if (kibType === 'A') {
    priceColIdx = 12;
    head = [
      [
        { content: 'No Urut', rowSpan: 3 },
        { content: 'Jenis Barang / Nama Barang', rowSpan: 3 },
        { content: 'Kode Barang', rowSpan: 3 },
        { content: 'Nomor Register', rowSpan: 3 },
        { content: 'Luas (m2)', rowSpan: 3 },
        { content: 'Tahun Pengadaan', rowSpan: 3 },
        { content: 'Letak / Alamat', rowSpan: 3 },
        { content: 'Status Tanah', colSpan: 3 },
        { content: 'Penggunaan', rowSpan: 3 },
        { content: 'Asal Usul', rowSpan: 3 },
        { content: 'Harga (Rp)', rowSpan: 3 },
        { content: 'Keterangan', rowSpan: 3 },
      ],
      [
        { content: 'Hak', rowSpan: 2 },
        { content: 'Sertifikat', colSpan: 2 },
      ],
      ['Tanggal', 'Nomor'],
    ];
    body = (items as KibAItem[]).map((x, idx) => {
      totalNilai += x.harga || 0;
      totalJumlah += 1;
      return [
        idx + 1,
        x.namaBarang,
        x.kodeBarang,
        x.nomorRegister,
        formatAngka(x.luas),
        x.tahunPengadaan,
        x.letakAlamat,
        x.statusHak,
        x.sertifikatTanggal,
        x.sertifikatNomor,
        x.penggunaan,
        x.asalUsul,
        formatRupiah(x.harga),
        x.keterangan,
      ];
    });
  } else if (kibType === 'B') {
    priceColIdx = 14;
    head = [
      [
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
      ],
    ];
    body = (items as KibBItem[]).map((x, idx) => {
      totalNilai += x.harga || 0;
      totalJumlah += x.jumlah || 1;
      return [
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
        formatRupiah(x.harga),
        x.keterangan,
      ];
    });
  } else if (kibType === 'C') {
    priceColIdx = 15;
    head = [
      [
        { content: 'No Urut', rowSpan: 2 },
        { content: 'Nama Barang', rowSpan: 2 },
        { content: 'Kode Barang', rowSpan: 2 },
        { content: 'Nomor Register', rowSpan: 2 },
        { content: 'Kondisi Bangunan', rowSpan: 2 },
        { content: 'Konstruksi', colSpan: 2 },
        { content: 'Luas Lantai (m2)', rowSpan: 2 },
        { content: 'Letak / Lokasi Alamat', rowSpan: 2 },
        { content: 'Dokumen Gedung', colSpan: 2 },
        { content: 'Luas Tanah (m2)', rowSpan: 2 },
        { content: 'Status Tanah', rowSpan: 2 },
        { content: 'Nomor Kode Tanah', rowSpan: 2 },
        { content: 'Asal Usul', rowSpan: 2 },
        { content: 'Harga (Rp)', rowSpan: 2 },
        { content: 'Keterangan', rowSpan: 2 },
      ],
      ['Bertingkat / Tidak', 'Beton / Tidak', 'Tanggal', 'Nomor'],
    ];
    body = (items as KibCItem[]).map((x, idx) => {
      totalNilai += x.harga || 0;
      totalJumlah += 1;
      return [
        idx + 1,
        x.namaBarang,
        x.kodeBarang,
        x.nomorRegister,
        x.kondisiBangunan,
        x.konstruksiBertingkat,
        x.konstruksiBeton,
        formatAngka(x.luasLantai),
        x.letakAlamat,
        x.dokumenTanggal,
        x.dokumenNomor,
        formatAngka(x.luasTanah),
        x.statusTanah,
        x.nomorKodeTanah,
        x.asalUsul,
        formatRupiah(x.harga),
        x.keterangan,
      ];
    });
  } else if (kibType === 'D') {
    priceColIdx = 14;
    head = [
      [
        { content: 'No Urut', rowSpan: 2 },
        { content: 'Nama Barang', rowSpan: 2 },
        { content: 'Kode Barang', rowSpan: 2 },
        { content: 'Nomor Register', rowSpan: 2 },
        { content: 'Konstruksi', rowSpan: 2 },
        { content: 'Panjang (km)', rowSpan: 2 },
        { content: 'Lebar (m)', rowSpan: 2 },
        { content: 'Luas (m2)', rowSpan: 2 },
        { content: 'Letak / Lokasi', rowSpan: 2 },
        { content: 'Dokumen', colSpan: 2 },
        { content: 'Status Tanah', rowSpan: 2 },
        { content: 'Nomor Kode Tanah', rowSpan: 2 },
        { content: 'Asal Usul', rowSpan: 2 },
        { content: 'Harga (Rp)', rowSpan: 2 },
        { content: 'Kondisi (B/KB/RB)', rowSpan: 2 },
        { content: 'Keterangan', rowSpan: 2 },
      ],
      ['Tanggal', 'Nomor'],
    ];
    body = (items as KibDItem[]).map((x, idx) => {
      totalNilai += x.harga || 0;
      totalJumlah += 1;
      return [
        idx + 1,
        x.namaBarang,
        x.kodeBarang,
        x.nomorRegister,
        x.konstruksi,
        formatAngka(x.panjang),
        formatAngka(x.lebar),
        formatAngka(x.luas),
        x.letakLokasi,
        x.dokumenTanggal,
        x.dokumenNomor,
        x.statusTanah,
        x.nomorKodeTanah,
        x.asalUsul,
        formatRupiah(x.harga),
        x.kondisi,
        x.keterangan,
      ];
    });
  } else if (kibType === 'E') {
    priceColIdx = 14;
    head = [
      [
        { content: 'No Urut', rowSpan: 2 },
        { content: 'Nama Barang', rowSpan: 2 },
        { content: 'Kode Barang', rowSpan: 2 },
        { content: 'Nomor Register', rowSpan: 2 },
        { content: 'Buku', colSpan: 2 },
        { content: 'Kesenian', colSpan: 3 },
        { content: 'Hewan', colSpan: 2 },
        { content: 'Jumlah', rowSpan: 2 },
        { content: 'Tahun Cetak / Pembelian', rowSpan: 2 },
        { content: 'Asal Usul', rowSpan: 2 },
        { content: 'Harga (Rp)', rowSpan: 2 },
        { content: 'Keterangan', rowSpan: 2 },
      ],
      [
        'Judul / Pencipta',
        'Spesifikasi',
        'Asal Daerah',
        'Pencipta',
        'Bahan',
        'Jenis',
        'Ukuran',
      ],
    ];
    body = (items as KibEItem[]).map((x, idx) => {
      totalNilai += x.harga || 0;
      totalJumlah += x.jumlah || 1;
      return [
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
        formatRupiah(x.harga),
        x.keterangan,
      ];
    });
  } else if (kibType === 'F') {
    priceColIdx = 13;
    head = [
      [
        { content: 'No Urut', rowSpan: 2 },
        { content: 'Nama Barang', rowSpan: 2 },
        { content: 'Bangunan (P/SP/D)', rowSpan: 2 },
        { content: 'Konstruksi', colSpan: 2 },
        { content: 'Luas (m2)', rowSpan: 2 },
        { content: 'Letak / Lokasi Alamat', rowSpan: 2 },
        { content: 'Dokumen', colSpan: 2 },
        { content: 'Tgl Mulai', rowSpan: 2 },
        { content: 'Status Tanah', rowSpan: 2 },
        { content: 'Nomor Kode Tanah', rowSpan: 2 },
        { content: 'Asal Usul Pembiayaan', rowSpan: 2 },
        { content: 'Nilai Kontrak (Rp)', rowSpan: 2 },
        { content: 'Keterangan', rowSpan: 2 },
      ],
      ['Bertingkat / Tidak', 'Beton / Tidak', 'Tanggal', 'Nomor'],
    ];
    body = (items as KibFItem[]).map((x, idx) => {
      totalNilai += x.nilaiKontrak || 0;
      totalJumlah += 1;
      return [
        idx + 1,
        x.namaBarang,
        x.bangunan,
        x.konstruksiBertingkat,
        x.konstruksiBeton,
        formatAngka(x.luas),
        x.letakAlamat,
        x.dokumenTanggal,
        x.dokumenNomor,
        x.tanggalMulai,
        x.statusTanah,
        x.nomorKodeTanah,
        x.asalUsulPembiayaan,
        formatRupiah(x.nilaiKontrak),
        x.keterangan,
      ];
    });
  }

  autoTable(doc, {
    startY: tableStartY,
    margin: { left: 10, right: 10 },
    head,
    body,
    theme: 'grid',
    styles: {
      fontSize: 6.2,
      cellPadding: 1.3,
      textColor: [15, 23, 42],
      lineColor: [148, 163, 184],
      lineWidth: 0.15,
      valign: 'middle',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 8 },
      [priceColIdx]: { halign: 'right', fontStyle: 'bold' },
    },
  });

  const finalY = (doc as any).lastAutoTable?.finalY || 140;
  let y = finalY + 6;
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + 45 > pageHeight) {
    doc.addPage();
    y = 16;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(
    `TOTAL JUMLAH BARANG: ${items.length} baris (${totalJumlah} unit)    |    TOTAL NILAI ASET: ${formatRupiah(totalNilai)}`,
    12,
    y
  );
  y += 4.5;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.text(`Terbilang: ${terbilangRupiah(totalNilai)}`, 12, y);

  drawPdfSignatureBlock(doc, profile, y + 9);

  const pdfNames: Record<KibType, string> = {
    A: 'KIB_A_Tanah.pdf',
    B: 'KIB_B_Peralatan_dan_Mesin.pdf',
    C: 'KIB_C_Gedung_dan_Bangunan.pdf',
    D: 'KIB_D_Jalan_Irigasi_dan_Jaringan.pdf',
    E: 'KIB_E_Aset_Tetap_Lainnya.pdf',
    F: 'KIB_F_Konstruksi_Dalam_Pengerjaan.pdf',
  };

  doc.save(pdfNames[kibType]);
}

export async function exportGenericTableReportPdf(opts: {
  title: string;
  subtitle: string;
  fileName: string;
  head: string[][];
  body: (string | number)[][];
  footerText: string;
  terbilangText?: string;
  profile: SchoolProfile;
  orientation?: 'landscape' | 'portrait';
  rightAlignCols?: number[];
}): Promise<void> {
  const doc = new jsPDF({
    orientation: opts.orientation || 'landscape',
    unit: 'mm',
    format: 'a4',
  });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = await drawPdfKopSurat(doc, opts.profile, 8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(opts.title, pageWidth / 2, y, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(opts.subtitle, pageWidth / 2, y + 4.5, { align: 'center' });

  const columnStyles: Record<number, any> = { 0: { halign: 'center', cellWidth: 10 } };
  (opts.rightAlignCols || []).forEach((c) => {
    columnStyles[c] = { halign: 'right', fontStyle: 'bold' };
  });

  autoTable(doc, {
    startY: y + 9,
    margin: { left: 12, right: 12 },
    head: opts.head,
    body: opts.body,
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 1.8,
      textColor: [15, 23, 42],
      lineColor: [148, 163, 184],
      lineWidth: 0.15,
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles,
  });

  const finalY = (doc as any).lastAutoTable?.finalY || 130;
  let nextY = finalY + 6;
  const pageHeight = doc.internal.pageSize.getHeight();
  if (nextY + 42 > pageHeight) {
    doc.addPage();
    nextY = 16;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(opts.footerText, 12, nextY);
  if (opts.terbilangText) {
    nextY += 4.5;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.text(`Terbilang: ${opts.terbilangText}`, 12, nextY);
  }

  drawPdfSignatureBlock(doc, opts.profile, nextY + 8);
  doc.save(opts.fileName);
}

export async function exportOfficialLetterPdf(opts: {
  title: string;
  nomorSurat: string;
  paragraphs: string[];
  tableHead: string[][];
  tableBody: (string | number)[][];
  closingParagraph: string;
  leftSignerTitle: string;
  leftSignerName: string;
  leftSignerNip: string;
  rightSignerTitle: string;
  rightSignerName: string;
  rightSignerNip: string;
  fileName: string;
  profile: SchoolProfile;
}): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = await drawPdfKopSurat(doc, opts.profile, 8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text(opts.title, pageWidth / 2, y + 2, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Nomor: ${opts.nomorSurat}`, pageWidth / 2, y + 7, { align: 'center' });

  y += 14;
  doc.setFontSize(9.5);
  for (const p of opts.paragraphs) {
    const lines = doc.splitTextToSize(p, pageWidth - 28);
    doc.text(lines, 14, y);
    y += lines.length * 4.8 + 2.5;
  }

  autoTable(doc, {
    startY: y + 1,
    margin: { left: 14, right: 14 },
    head: opts.tableHead,
    body: opts.tableBody,
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 2,
      textColor: [15, 23, 42],
      lineColor: [100, 116, 139],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      halign: 'center',
    },
  });

  let afterTableY = ((doc as any).lastAutoTable?.finalY || y + 30) + 6;
  const closingLines = doc.splitTextToSize(opts.closingParagraph, pageWidth - 28);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(closingLines, 14, afterTableY);
  afterTableY += closingLines.length * 4.8 + 10;

  const leftX = 50;
  const rightX = pageWidth - 52;
  const tempat = opts.profile.tempatTtd || 'Lembor Selatan';
  const tanggal = formatTanggalIndonesia(new Date());

  doc.setFontSize(9);
  doc.text('Mengetahui,', leftX, afterTableY, { align: 'center' });
  doc.text(opts.leftSignerTitle, leftX, afterTableY + 4.5, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.text(opts.leftSignerName, leftX, afterTableY + 23, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.text(`NIP. ${opts.leftSignerNip}`, leftX, afterTableY + 27.5, { align: 'center' });

  doc.text(`${tempat}, ${tanggal}`, rightX, afterTableY, { align: 'center' });
  doc.text(opts.rightSignerTitle, rightX, afterTableY + 4.5, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.text(opts.rightSignerName, rightX, afterTableY + 23, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.text(`NIP. ${opts.rightSignerNip}`, rightX, afterTableY + 27.5, { align: 'center' });

  doc.save(opts.fileName);
}
