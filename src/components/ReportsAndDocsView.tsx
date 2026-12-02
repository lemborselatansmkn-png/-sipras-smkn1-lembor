import React, { useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { KIB_METADATA, KibDataMap, KibType, SchoolProfile } from '../types/bmd';
import {
  formatAngka,
  formatRupiah,
  formatTanggalIndonesia,
  terbilangRupiah,
} from '../utils/formatters';
import { OfficialKopSurat } from './OfficialKopSurat';
import {
  exportGenericTableReportPdf,
  exportKibToPdf,
  exportOfficialLetterPdf,
} from '../utils/pdfService';
import { exportGenericReportToExcel, exportKibToExcel } from '../utils/excelService';

export type DocTab = 'barang' | 'ruangan' | 'kib' | 'berita_acara' | 'serah_terima';

interface ReportsAndDocsViewProps {
  kibData: KibDataMap;
  profile: SchoolProfile;
  initialTab?: DocTab;
}

interface FlatAsset {
  kib: KibType;
  kodeBarang: string;
  namaBarang: string;
  nomorRegister: string;
  ruangan: string;
  tahun: string;
  kondisi: string;
  asalUsul: string;
  jumlah: number;
  nilai: number;
}

export const ReportsAndDocsView: React.FC<ReportsAndDocsViewProps> = ({
  kibData,
  profile,
  initialTab = 'barang',
}) => {
  const [activeTab, setActiveTab] = useState<DocTab>(initialTab);
  const [selectedReportKib, setSelectedReportKib] = useState<KibType>('A');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Editable fields for Berita Acara & Surat Serah Terima
  const [baNomor, setBaNomor] = useState('027/BA-BMD/SMKN1-LS/2026');
  const [baKeterangan, setBaKeterangan] = useState(
    'Telah dilakukan pemeriksaan fisik, pencocokan kode barang Permendagri 108/2016, serta pendataan aset KIB A sampai KIB F di lingkungan sekolah.'
  );
  const [bastNomor, setBastNomor] = useState('028/BAST-BMD/SMKN1-LS/2026');
  const [bastPenerimaNama, setBastPenerimaNama] = useState('Koordinator Lab / Bengkel Jurusan');
  const [bastPenerimaJabatan, setBastPenerimaJabatan] = useState(
    'Penanggung Jawab Ruang Praktik'
  );
  const [bastPenerimaNip, setBastPenerimaNip] = useState('-');
  const [bastRuangan, setBastRuangan] = useState('Lab Komputer 1');

  const allAssets = useMemo<FlatAsset[]>(() => {
    const out: FlatAsset[] = [];

    kibData.A.forEach((x) =>
      out.push({
        kib: 'A',
        kodeBarang: x.kodeBarang || '-',
        namaBarang: x.namaBarang,
        nomorRegister: x.nomorRegister || '-',
        ruangan: x.penggunaan || 'Lahan / Tanah Sekolah',
        tahun: x.tahunPengadaan || '-',
        kondisi: x.kondisi || 'B',
        asalUsul: x.asalUsul || '-',
        jumlah: 1,
        nilai: x.harga || 0,
      })
    );

    kibData.B.forEach((x) =>
      out.push({
        kib: 'B',
        kodeBarang: x.kodeBarang || '-',
        namaBarang: x.namaBarang,
        nomorRegister: x.nomorRegister || '-',
        ruangan: x.ruangan || x.keterangan || 'Ruang Umum Sekolah',
        tahun: x.tahunPembelian || '-',
        kondisi: x.kondisi || 'B',
        asalUsul: x.asalUsul || '-',
        jumlah: Math.max(1, x.jumlah || 1),
        nilai: x.harga || 0,
      })
    );

    kibData.C.forEach((x) =>
      out.push({
        kib: 'C',
        kodeBarang: x.kodeBarang || '-',
        namaBarang: x.namaBarang,
        nomorRegister: x.nomorRegister || '-',
        ruangan: x.letakAlamat || 'Kompleks Bangunan Sekolah',
        tahun: (x.dokumenTanggal || x.tahunPerolehan || '-').slice(0, 4),
        kondisi: String(x.kondisiBangunan || 'B'),
        asalUsul: x.asalUsul || '-',
        jumlah: 1,
        nilai: x.harga || 0,
      })
    );

    kibData.D.forEach((x) =>
      out.push({
        kib: 'D',
        kodeBarang: x.kodeBarang || '-',
        namaBarang: x.namaBarang,
        nomorRegister: x.nomorRegister || '-',
        ruangan: x.letakLokasi || 'Lingkungan Sekolah',
        tahun: (x.dokumenTanggal || x.tahunPerolehan || '-').slice(0, 4),
        kondisi: String(x.kondisi || 'B'),
        asalUsul: x.asalUsul || '-',
        jumlah: 1,
        nilai: x.harga || 0,
      })
    );

    kibData.E.forEach((x) =>
      out.push({
        kib: 'E',
        kodeBarang: x.kodeBarang || '-',
        namaBarang: x.namaBarang,
        nomorRegister: x.nomorRegister || '-',
        ruangan: 'Perpustakaan & Ekstrakurikuler',
        tahun: x.tahunCetakPembelian || '-',
        kondisi: x.kondisi || 'B',
        asalUsul: x.asalUsul || '-',
        jumlah: Math.max(1, x.jumlah || 1),
        nilai: x.harga || 0,
      })
    );

    kibData.F.forEach((x) =>
      out.push({
        kib: 'F',
        kodeBarang: x.kodeBarang || '1.3.6',
        namaBarang: x.namaBarang,
        nomorRegister: x.nomorRegister || '-',
        ruangan: x.letakAlamat || 'Area Pembangunan',
        tahun: (x.tanggalMulai || '-').slice(0, 4),
        kondisi: 'KDP',
        asalUsul: x.asalUsulPembiayaan || '-',
        jumlah: 1,
        nilai: x.nilaiKontrak || 0,
      })
    );

    return out;
  }, [kibData]);

  const totalNilai = useMemo(
    () => allAssets.reduce((sum, a) => sum + a.nilai, 0),
    [allAssets]
  );

  const ruanganGroups = useMemo(() => {
    const map = new Map<
      string,
      { ruangan: string; items: FlatAsset[]; totalUnit: number; totalNilai: number }
    >();
    allAssets.forEach((a) => {
      const key = a.ruangan || 'Umum';
      const existing = map.get(key) || {
        ruangan: key,
        items: [],
        totalUnit: 0,
        totalNilai: 0,
      };
      existing.items.push(a);
      existing.totalUnit += a.jumlah;
      existing.totalNilai += a.nilai;
      map.set(key, existing);
    });
    return Array.from(map.values());
  }, [allAssets]);

  const todayStr = formatTanggalIndonesia(new Date());

  const selectedKibAssets = useMemo(
    () => allAssets.filter((a) => a.kib === selectedReportKib),
    [allAssets, selectedReportKib]
  );

  const selectedKibTotalNilai = useMemo(
    () => selectedKibAssets.reduce((sum, a) => sum + a.nilai, 0),
    [selectedKibAssets]
  );

  const handleDownloadBarangPdf = () => {
    exportGenericTableReportPdf({
      title: 'LAPORAN DATA BARANG INVENTARIS SEKOLAH (REKAP KIB A s/d F)',
      subtitle: `${profile.namaUnit} · Tahun Pencatatan ${profile.tahunPencatatan}`,
      fileName: 'Laporan_Data_Barang.pdf',
      head: [
        [
          'No',
          'Kode Barang',
          'Nama Barang / Uraian',
          'KIB',
          'No. Register',
          'Tahun',
          'Kondisi',
          'Asal Usul',
          'Jml',
          'Nilai Aset (Rp)',
        ],
      ],
      body: allAssets.map((a, i) => [
        i + 1,
        a.kodeBarang,
        a.namaBarang,
        `KIB ${a.kib}`,
        a.nomorRegister,
        a.tahun,
        a.kondisi,
        a.asalUsul,
        a.jumlah,
        formatRupiah(a.nilai),
      ]),
      footerText: `TOTAL BARANG: ${allAssets.length} Baris    |    TOTAL NILAI ASET: ${formatRupiah(
        totalNilai
      )}`,
      terbilangText: terbilangRupiah(totalNilai),
      profile,
      rightAlignCols: [8, 9],
    });
  };

  const handleDownloadBarangExcel = () => {
    exportGenericReportToExcel({
      sheetName: 'Laporan Data Barang',
      title: 'LAPORAN DATA BARANG INVENTARIS SEKOLAH (REKAP KIB A s/d F)',
      subtitle: `${profile.namaUnit} | Tahun Pencatatan ${profile.tahunPencatatan}`,
      headers: [
        'No',
        'Kode Barang',
        'Nama Barang / Uraian',
        'KIB',
        'Nomor Register',
        'Ruangan / Lokasi',
        'Tahun',
        'Kondisi',
        'Asal Usul',
        'Jumlah',
        'Nilai Aset (Rp)',
      ],
      rows: allAssets.map((a, i) => [
        i + 1,
        a.kodeBarang,
        a.namaBarang,
        `KIB ${a.kib}`,
        a.nomorRegister,
        a.ruangan,
        a.tahun,
        a.kondisi,
        a.asalUsul,
        a.jumlah,
        a.nilai,
      ]),
      priceColIndex: 10,
      totalLabel: `TOTAL NILAI ASET (${allAssets.length} baris)`,
      totalValue: totalNilai,
      fileName: 'Laporan_Data_Barang.xlsx',
      profile,
    });
  };

  const handleDownloadRuanganPdf = () => {
    exportGenericTableReportPdf({
      title: 'LAPORAN DATA RUANGAN DAN PENEMPATAN BARANG (KIR)',
      subtitle: `${profile.namaUnit} · Tahun Pencatatan ${profile.tahunPencatatan}`,
      fileName: 'Laporan_Data_Ruangan.pdf',
      head: [
        [
          'No',
          'Nama Ruangan / Lokasi',
          'Daftar Barang & Kode',
          'Jumlah Baris',
          'Total Unit',
          'Total Nilai Aset (Rp)',
        ],
      ],
      body: ruanganGroups.map((g, i) => [
        i + 1,
        g.ruangan,
        g.items.map((it) => `${it.namaBarang} (${it.kodeBarang})`).join('; '),
        g.items.length,
        g.totalUnit,
        formatRupiah(g.totalNilai),
      ]),
      footerText: `TOTAL RUANGAN/LOKASI: ${ruanganGroups.length} Lokasi    |    TOTAL NILAI: ${formatRupiah(
        totalNilai
      )}`,
      terbilangText: terbilangRupiah(totalNilai),
      profile,
      rightAlignCols: [3, 4, 5],
    });
  };

  const handleDownloadRuanganExcel = () => {
    exportGenericReportToExcel({
      sheetName: 'Laporan Data Ruangan',
      title: 'LAPORAN DATA RUANGAN DAN PENEMPATAN BARANG (KIR)',
      subtitle: `${profile.namaUnit} | Tahun Pencatatan ${profile.tahunPencatatan}`,
      headers: [
        'No',
        'Nama Ruangan / Lokasi',
        'Daftar Barang & Kode',
        'Jumlah Baris',
        'Total Unit',
        'Total Nilai Aset (Rp)',
      ],
      rows: ruanganGroups.map((g, i) => [
        i + 1,
        g.ruangan,
        g.items.map((it) => `${it.namaBarang} (${it.kodeBarang})`).join('; '),
        g.items.length,
        g.totalUnit,
        g.totalNilai,
      ]),
      priceColIndex: 5,
      totalLabel: `TOTAL (${ruanganGroups.length} Ruangan / Lokasi)`,
      totalValue: totalNilai,
      fileName: 'Laporan_Data_Ruangan.xlsx',
      profile,
    });
  };

  const handleDownloadBeritaAcaraPdf = () => {
    exportOfficialLetterPdf({
      title: 'BERITA ACARA PEMERIKSAAN INVENTARIS BARANG MILIK DAERAH',
      nomorSurat: baNomor,
      paragraphs: [
        `Pada hari ini, ${todayStr}, bertempat di ${profile.namaUnit} (${profile.alamatSekolah}), telah dilaksanakan pemeriksaan dan pencocokan data Barang Milik Daerah Tahun Pencatatan ${profile.tahunPencatatan}.`,
        baKeterangan,
      ],
      tableHead: [['No', 'Golongan KIB', 'Jumlah Baris', 'Total Unit', 'Total Nilai Aset (Rp)']],
      tableBody: (['A', 'B', 'C', 'D', 'E', 'F'] as KibType[]).map((k, idx) => {
        const subset = allAssets.filter((a) => a.kib === k);
        const subUnits = subset.reduce((s, x) => s + x.jumlah, 0);
        const subVal = subset.reduce((s, x) => s + x.nilai, 0);
        return [idx + 1, `KIB ${k}`, subset.length, subUnits, formatRupiah(subVal)];
      }),
      closingParagraph: `Demikian Berita Acara pemeriksaan inventarisasi barang milik daerah ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya. Total nilai aset tercatat sebesar ${formatRupiah(
        totalNilai
      )} (${terbilangRupiah(totalNilai)}).`,
      leftSignerTitle: 'Kepala Sekolah',
      leftSignerName: profile.kepalaSekolahNama,
      leftSignerNip: profile.kepalaSekolahNip,
      rightSignerTitle: 'Pengurus Barang',
      rightSignerName: profile.pengurusBarangNama,
      rightSignerNip: profile.pengurusBarangNip,
      fileName: 'Berita_Acara_Inventaris_BMD.pdf',
      profile,
    });
  };

  const handleDownloadSerahTerimaPdf = () => {
    const selectedItems = allAssets.slice(0, 12);
    exportOfficialLetterPdf({
      title: 'BERITA ACARA SERAH TERIMA BARANG INVENTARIS SEKOLAH',
      nomorSurat: bastNomor,
      paragraphs: [
        `Pada hari ini, ${todayStr}, kami yang bertanda tangan di bawah ini: ${profile.pengurusBarangNama} (Pengurus Barang ${profile.namaUnit}) selaku PIHAK PERTAMA menyerahkan barang inventaris untuk penempatan di ${bastRuangan} kepada ${bastPenerimaNama} (${bastPenerimaJabatan}) selaku PIHAK KEDUA.`,
      ],
      tableHead: [['No', 'Kode Barang', 'Nama Barang', 'No. Register', 'Jumlah', 'Kondisi']],
      tableBody: selectedItems.map((it, idx) => [
        idx + 1,
        it.kodeBarang,
        it.namaBarang,
        it.nomorRegister,
        it.jumlah,
        it.kondisi,
      ]),
      closingParagraph:
        'Barang tersebut telah diterima dalam keadaan baik dan menjadi tanggung jawab penempatan/penggunaan sesuai daftar di atas.',
      leftSignerTitle: 'Kepala Sekolah',
      leftSignerName: profile.kepalaSekolahNama,
      leftSignerNip: profile.kepalaSekolahNip,
      rightSignerTitle: 'Pengurus Barang',
      rightSignerName: profile.pengurusBarangNama,
      rightSignerNip: profile.pengurusBarangNip,
      fileName: 'Surat_Serah_Terima_Barang.pdf',
      profile,
    });
  };

  return (
    <div className="space-y-5">
      {/* Sub-Tabs */}
      <section className="no-print bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Laporan &amp; Dokumen Resmi Sekolah
            </h2>
            <p className="text-xs text-slate-500">
              Semua laporan, berita acara, dan surat serah terima otomatis memuat Kop Surat Resmi
              Sekolah (sesuai pengaturan Tampilkan Kop: ON / OFF).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              CETAK / PRINT
            </button>

            {activeTab === 'barang' && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadBarangExcel}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  DOWNLOAD EXCEL
                </button>
                <button
                  type="button"
                  onClick={handleDownloadBarangPdf}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  DOWNLOAD PDF
                </button>
              </>
            )}

            {activeTab === 'ruangan' && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadRuanganExcel}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  DOWNLOAD EXCEL
                </button>
                <button
                  type="button"
                  onClick={handleDownloadRuanganPdf}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  DOWNLOAD PDF
                </button>
              </>
            )}

            {activeTab === 'kib' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    exportKibToExcel(selectedReportKib, kibData[selectedReportKib], profile)
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  DOWNLOAD EXCEL KIB {selectedReportKib}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportKibToPdf(selectedReportKib, kibData[selectedReportKib], profile)
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  DOWNLOAD PDF KIB {selectedReportKib}
                </button>
              </>
            )}

            {activeTab === 'berita_acara' && (
              <button
                type="button"
                onClick={handleDownloadBeritaAcaraPdf}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                DOWNLOAD PDF
              </button>
            )}

            {activeTab === 'serah_terima' && (
              <button
                type="button"
                onClick={handleDownloadSerahTerimaPdf}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                DOWNLOAD PDF
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
          {(
            [
              { key: 'barang', label: 'Laporan Data Barang' },
              { key: 'ruangan', label: 'Laporan Data Ruangan' },
              { key: 'kib', label: 'Laporan KIB A s/d F' },
              { key: 'berita_acara', label: 'Berita Acara' },
              { key: 'serah_terima', label: 'Surat Serah Terima' },
            ] as Array<{ key: DocTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.key
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'kib' && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
            <span className="text-xs font-semibold text-slate-600 mr-1">Pilih Golongan KIB:</span>
            {(['A', 'B', 'C', 'D', 'E', 'F'] as KibType[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setSelectedReportKib(k)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                  selectedReportKib === k
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {KIB_METADATA[k].buttonLabel} ({kibData[k].length})
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Printable Document Sheet */}
      <section className="print-container bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        {/* Official Kop Surat Sekolah */}
        <OfficialKopSurat profile={profile} />

        {/* 1. LAPORAN DATA BARANG */}
        {activeTab === 'barang' && (
          <div className="space-y-4">
            <div className="text-center">
              <h3 className="font-display text-base font-bold text-slate-900 uppercase">
                Laporan Rekapitulasi Data Barang Inventaris (KIB A s/d F)
              </h3>
              <p className="text-xs text-slate-600">
                Unit: {profile.namaUnit} · Kode Lokasi: {profile.kodeLokasi} · Tahun{' '}
                {profile.tahunPencatatan}
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-300">
              <table className="kib-print-table w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-bold text-center">
                    <th className="border border-slate-300 px-2 py-2">No</th>
                    <th className="border border-slate-300 px-2 py-2">Kode Barang</th>
                    <th className="border border-slate-300 px-2 py-2">Nama Barang / Uraian</th>
                    <th className="border border-slate-300 px-2 py-2">KIB</th>
                    <th className="border border-slate-300 px-2 py-2">No. Register</th>
                    <th className="border border-slate-300 px-2 py-2">Tahun</th>
                    <th className="border border-slate-300 px-2 py-2">Kondisi</th>
                    <th className="border border-slate-300 px-2 py-2">Asal Usul</th>
                    <th className="border border-slate-300 px-2 py-2">Jml</th>
                    <th className="border border-slate-300 px-2 py-2">Nilai Aset (Rp)</th>
                  </tr>
                </thead>
                <tbody>
                  {allAssets.map((a, i) => (
                    <tr key={`${a.kib}-${a.nomorRegister}-${i}`}>
                      <td className="border border-slate-200 px-2 py-1.5 text-center font-mono-tabular">
                        {i + 1}
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5 font-mono-tabular">
                        {a.kodeBarang}
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5 font-medium">
                        {a.namaBarang}
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5 text-center font-semibold whitespace-nowrap">
                        KIB {a.kib}
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5 text-center font-mono-tabular">
                        {a.nomorRegister}
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5 text-center font-mono-tabular">
                        {a.tahun}
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5 text-center font-semibold">
                        {a.kondisi}
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5">{a.asalUsul}</td>
                      <td className="border border-slate-200 px-2 py-1.5 text-right font-mono-tabular">
                        {formatAngka(a.jumlah)}
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5 text-right font-mono-tabular font-semibold">
                        {formatRupiah(a.nilai)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded p-3 text-xs space-y-1">
              <div className="font-bold text-slate-900">
                TOTAL JUMLAH BARANG: {allAssets.length} Baris · TOTAL NILAI ASET:{' '}
                <span className="font-mono-tabular text-teal-800">
                  {formatRupiah(totalNilai)}
                </span>
              </div>
              <div className="italic text-slate-700">
                Terbilang: {terbilangRupiah(totalNilai)}
              </div>
            </div>
          </div>
        )}

        {/* 2. LAPORAN DATA RUANGAN */}
        {activeTab === 'ruangan' && (
          <div className="space-y-4">
            <div className="text-center">
              <h3 className="font-display text-base font-bold text-slate-900 uppercase">
                Laporan Data Ruangan &amp; Penempatan Barang (KIR)
              </h3>
              <p className="text-xs text-slate-600">
                Unit: {profile.namaUnit} · Tahun Pencatatan {profile.tahunPencatatan}
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-300">
              <table className="kib-print-table w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-bold text-center">
                    <th className="border border-slate-300 px-2 py-2 w-10">No</th>
                    <th className="border border-slate-300 px-3 py-2">Nama Ruangan / Lokasi</th>
                    <th className="border border-slate-300 px-3 py-2">Daftar Barang</th>
                    <th className="border border-slate-300 px-2 py-2">Jenis Baris</th>
                    <th className="border border-slate-300 px-2 py-2">Total Unit</th>
                    <th className="border border-slate-300 px-3 py-2">Total Nilai Aset (Rp)</th>
                  </tr>
                </thead>
                <tbody>
                  {ruanganGroups.map((g, i) => (
                    <tr key={g.ruangan}>
                      <td className="border border-slate-200 px-2 py-2 text-center font-mono-tabular">
                        {i + 1}
                      </td>
                      <td className="border border-slate-200 px-3 py-2 font-semibold text-slate-900">
                        {g.ruangan}
                      </td>
                      <td className="border border-slate-200 px-3 py-2">
                        <ul className="list-disc pl-4 space-y-0.5">
                          {g.items.map((it, idx) => (
                            <li key={idx}>
                              {it.namaBarang}{' '}
                              <span className="font-mono-tabular text-slate-500">
                                ({it.kodeBarang} · Reg {it.nomorRegister})
                              </span>
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="border border-slate-200 px-2 py-2 text-center font-mono-tabular">
                        {g.items.length}
                      </td>
                      <td className="border border-slate-200 px-2 py-2 text-center font-mono-tabular">
                        {formatAngka(g.totalUnit)}
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-right font-mono-tabular font-semibold">
                        {formatRupiah(g.totalNilai)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 2B. LAPORAN KIB A s/d F */}
        {activeTab === 'kib' && (
          <div className="space-y-4">
            <div className="text-center space-y-0.5">
              <h3 className="font-display text-base font-bold text-slate-900 uppercase">
                {KIB_METADATA[selectedReportKib].officialTitle}
              </h3>
              <p className="text-xs font-bold text-slate-800 uppercase">
                {KIB_METADATA[selectedReportKib].shortTitle}
              </p>
              <p className="text-xs text-slate-600">
                OPD: {profile.namaOpd} · Unit: {profile.namaUnit} · Kode Lokasi:{' '}
                {profile.kodeLokasi} · TA {profile.tahunPencatatan}
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-300">
              <table className="kib-print-table w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-bold text-center">
                    <th className="border border-slate-300 px-2 py-2">No</th>
                    <th className="border border-slate-300 px-2 py-2">Kode Barang</th>
                    <th className="border border-slate-300 px-2 py-2">Nama Barang / Uraian</th>
                    <th className="border border-slate-300 px-2 py-2">No. Register</th>
                    <th className="border border-slate-300 px-2 py-2">Lokasi / Ruangan</th>
                    <th className="border border-slate-300 px-2 py-2">Tahun</th>
                    <th className="border border-slate-300 px-2 py-2">Kondisi</th>
                    <th className="border border-slate-300 px-2 py-2">Asal Usul</th>
                    <th className="border border-slate-300 px-2 py-2">Jml</th>
                    <th className="border border-slate-300 px-2 py-2">Nilai Aset (Rp)</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedKibAssets.length === 0 ? (
                    <tr>
                      <td
                        colSpan={10}
                        className="border border-slate-200 px-3 py-6 text-center text-slate-500"
                      >
                        Belum ada data aset pada {KIB_METADATA[selectedReportKib].buttonLabel}.
                      </td>
                    </tr>
                  ) : (
                    selectedKibAssets.map((a, i) => (
                      <tr key={`${a.kib}-${a.nomorRegister}-${i}`}>
                        <td className="border border-slate-200 px-2 py-1.5 text-center font-mono-tabular">
                          {i + 1}
                        </td>
                        <td className="border border-slate-200 px-2 py-1.5 font-mono-tabular">
                          {a.kodeBarang}
                        </td>
                        <td className="border border-slate-200 px-2 py-1.5 font-medium">
                          {a.namaBarang}
                        </td>
                        <td className="border border-slate-200 px-2 py-1.5 text-center font-mono-tabular">
                          {a.nomorRegister}
                        </td>
                        <td className="border border-slate-200 px-2 py-1.5">{a.ruangan}</td>
                        <td className="border border-slate-200 px-2 py-1.5 text-center font-mono-tabular">
                          {a.tahun}
                        </td>
                        <td className="border border-slate-200 px-2 py-1.5 text-center font-semibold">
                          {a.kondisi}
                        </td>
                        <td className="border border-slate-200 px-2 py-1.5">{a.asalUsul}</td>
                        <td className="border border-slate-200 px-2 py-1.5 text-right font-mono-tabular">
                          {formatAngka(a.jumlah)}
                        </td>
                        <td className="border border-slate-200 px-2 py-1.5 text-right font-mono-tabular font-semibold">
                          {formatRupiah(a.nilai)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded p-3 text-xs space-y-1">
              <div className="font-bold text-slate-900">
                TOTAL ITEM KIB {selectedReportKib}: {selectedKibAssets.length} Baris · TOTAL NILAI
                ASET:{' '}
                <span className="font-mono-tabular text-blue-800">
                  {formatRupiah(selectedKibTotalNilai)}
                </span>
              </div>
              <div className="italic text-slate-700">
                Terbilang: {terbilangRupiah(selectedKibTotalNilai)}
              </div>
            </div>
          </div>
        )}

        {/* 3. BERITA ACARA */}
        {activeTab === 'berita_acara' && (
          <div className="space-y-4">
            <div className="no-print grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-md p-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor Berita Acara
                </label>
                <input
                  type="text"
                  value={baNomor}
                  onChange={(e) => setBaNomor(e.target.value)}
                  className="w-full font-mono-tabular text-xs px-3 py-2 border border-slate-300 rounded-md bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Uraian Pemeriksaan
                </label>
                <input
                  type="text"
                  value={baKeterangan}
                  onChange={(e) => setBaKeterangan(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-md bg-white"
                />
              </div>
            </div>

            <div className="text-center space-y-0.5">
              <h3 className="font-display text-base font-bold text-slate-900 uppercase underline">
                BERITA ACARA PEMERIKSAAN INVENTARIS BARANG MILIK DAERAH
              </h3>
              <p className="font-mono-tabular text-xs text-slate-700">Nomor: {baNomor}</p>
            </div>

            <div className="text-xs leading-relaxed text-slate-800 space-y-2">
              <p>
                Pada hari ini, <strong>{todayStr}</strong>, bertempat di{' '}
                <strong>{profile.namaUnit}</strong> ({profile.kopAlamat}), kami telah melaksanakan
                pemeriksaan dan verifikasi data Barang Milik Daerah Tahun Pencatatan{' '}
                <strong>{profile.tahunPencatatan}</strong>.
              </p>
              <p>{baKeterangan}</p>
            </div>

            <table className="kib-print-table w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-800 font-bold text-center">
                  <th className="border border-slate-300 px-2 py-2 w-10">No</th>
                  <th className="border border-slate-300 px-3 py-2">Golongan Kartu Inventaris</th>
                  <th className="border border-slate-300 px-2 py-2">Jumlah Baris</th>
                  <th className="border border-slate-300 px-2 py-2">Total Unit</th>
                  <th className="border border-slate-300 px-3 py-2">Total Nilai Aset (Rp)</th>
                </tr>
              </thead>
              <tbody>
                {(['A', 'B', 'C', 'D', 'E', 'F'] as KibType[]).map((k, idx) => {
                  const sub = allAssets.filter((a) => a.kib === k);
                  const units = sub.reduce((s, x) => s + x.jumlah, 0);
                  const val = sub.reduce((s, x) => s + x.nilai, 0);
                  return (
                    <tr key={k}>
                      <td className="border border-slate-200 px-2 py-1.5 text-center font-mono-tabular">
                        {idx + 1}
                      </td>
                      <td className="border border-slate-200 px-3 py-1.5 font-semibold">
                        KIB {k}
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5 text-center font-mono-tabular">
                        {sub.length}
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5 text-center font-mono-tabular">
                        {formatAngka(units)}
                      </td>
                      <td className="border border-slate-200 px-3 py-1.5 text-right font-mono-tabular font-semibold">
                        {formatRupiah(val)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <p className="text-xs leading-relaxed text-slate-800">
              Demikian Berita Acara ini dibuat dengan sebenar-benarnya dengan total nilai aset
              tercatat sebesar <strong>{formatRupiah(totalNilai)}</strong> (
              <em>{terbilangRupiah(totalNilai)}</em>).
            </p>
          </div>
        )}

        {/* 4. SURAT SERAH TERIMA */}
        {activeTab === 'serah_terima' && (
          <div className="space-y-4">
            <div className="no-print grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-md p-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor Surat
                </label>
                <input
                  type="text"
                  value={bastNomor}
                  onChange={(e) => setBastNomor(e.target.value)}
                  className="w-full font-mono-tabular text-xs px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Penerima (Pihak II)
                </label>
                <input
                  type="text"
                  value={bastPenerimaNama}
                  onChange={(e) => setBastPenerimaNama(e.target.value)}
                  className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jabatan Penerima
                </label>
                <input
                  type="text"
                  value={bastPenerimaJabatan}
                  onChange={(e) => setBastPenerimaJabatan(e.target.value)}
                  className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Lokasi Penempatan
                </label>
                <input
                  type="text"
                  value={bastRuangan}
                  onChange={(e) => setBastRuangan(e.target.value)}
                  className="w-full text-xs px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                />
              </div>
            </div>

            <div className="text-center space-y-0.5">
              <h3 className="font-display text-base font-bold text-slate-900 uppercase underline">
                BERITA ACARA SERAH TERIMA BARANG INVENTARIS SEKOLAH
              </h3>
              <p className="font-mono-tabular text-xs text-slate-700">Nomor: {bastNomor}</p>
            </div>

            <p className="text-xs leading-relaxed text-slate-800">
              Pada hari ini, <strong>{todayStr}</strong>, yang bertanda tangan di bawah ini,{' '}
              <strong>{profile.pengurusBarangNama}</strong> (Pengurus Barang {profile.namaUnit})
              selaku <strong>PIHAK PERTAMA</strong>, menyerahkan barang inventaris sekolah untuk
              penempatan di <strong>{bastRuangan}</strong> kepada{' '}
              <strong>{bastPenerimaNama}</strong> ({bastPenerimaJabatan}
              {bastPenerimaNip && bastPenerimaNip !== '-' ? `, NIP. ${bastPenerimaNip}` : ''})
              selaku <strong>PIHAK KEDUA</strong>, dengan rincian sebagai berikut:
            </p>

            <table className="kib-print-table w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-800 font-bold text-center">
                  <th className="border border-slate-300 px-2 py-2 w-10">No</th>
                  <th className="border border-slate-300 px-2 py-2">Kode Barang</th>
                  <th className="border border-slate-300 px-3 py-2">Nama Barang</th>
                  <th className="border border-slate-300 px-2 py-2">No. Register</th>
                  <th className="border border-slate-300 px-2 py-2">Jumlah</th>
                  <th className="border border-slate-300 px-2 py-2">Kondisi</th>
                </tr>
              </thead>
              <tbody>
                {allAssets.slice(0, 12).map((it, idx) => (
                  <tr key={`${it.kib}-${idx}`}>
                    <td className="border border-slate-200 px-2 py-1.5 text-center font-mono-tabular">
                      {idx + 1}
                    </td>
                    <td className="border border-slate-200 px-2 py-1.5 font-mono-tabular">
                      {it.kodeBarang}
                    </td>
                    <td className="border border-slate-200 px-3 py-1.5 font-medium">
                      {it.namaBarang}
                    </td>
                    <td className="border border-slate-200 px-2 py-1.5 text-center font-mono-tabular">
                      {it.nomorRegister}
                    </td>
                    <td className="border border-slate-200 px-2 py-1.5 text-center font-mono-tabular">
                      {it.jumlah}
                    </td>
                    <td className="border border-slate-200 px-2 py-1.5 text-center font-semibold">
                      {it.kondisi}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p className="text-xs leading-relaxed text-slate-800">
              Barang inventaris tersebut telah diterima dalam kondisi baik untuk dipergunakan dalam
              kegiatan pembelajaran dan operasional di {profile.namaUnit}.
            </p>
          </div>
        )}

        {/* Official Signature Block (Kepala Sekolah & Pengurus Barang - NO Operator) */}
        <footer className="signature-print-block pt-6 pb-2 grid grid-cols-2 gap-8 text-xs text-slate-900">
          <div className="text-center space-y-16">
            <div>
              <p>Mengetahui,</p>
              <p className="font-semibold">Kepala Sekolah</p>
            </div>
            <div>
              <p className="font-bold underline">{profile.kepalaSekolahNama}</p>
              <p className="font-mono-tabular">NIP. {profile.kepalaSekolahNip}</p>
            </div>
          </div>

          <div className="text-center space-y-16">
            <div>
              <p>
                {profile.tempatTtd || 'Lembor Selatan'}, {todayStr}
              </p>
              <p className="font-semibold">Pengurus Barang</p>
            </div>
            <div>
              <p className="font-bold underline">{profile.pengurusBarangNama}</p>
              <p className="font-mono-tabular">NIP. {profile.pengurusBarangNip}</p>
            </div>
          </div>
        </footer>
      </section>
    </div>
  );
};
