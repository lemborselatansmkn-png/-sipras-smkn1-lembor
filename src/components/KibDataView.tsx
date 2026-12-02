import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Pencil,
  Plus,
  Printer,
  QrCode,
  Search,
  Trash2,
  Upload,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  X,
} from 'lucide-react';
import {
  KIB_METADATA,
  KibAItem,
  KibBItem,
  KibCItem,
  KibDItem,
  KibDataMap,
  KibEItem,
  KibFItem,
  KibType,
  PermendagriCode,
  PermendagriMeta,
  SchoolProfile,
} from '../types/bmd';
import {
  extractYear,
  formatAngka,
  formatRupiah,
  formatTanggalIndonesia,
  terbilangRupiah,
} from '../utils/formatters';
import {
  isItemSyncedWithPermendagri,
  mapKodeToKib,
} from '../utils/permendagriMatcher';
import { exportKibToExcel, importKibFromExcel } from '../utils/excelService';
import { exportKibToPdf } from '../utils/pdfService';
import { KibFormModal } from './KibFormModal';
import { OfficialKopSurat } from './OfficialKopSurat';

interface KibDataViewProps {
  activeKib: KibType;
  onSelectKib: (kib: KibType) => void;
  kibData: KibDataMap;
  profile: SchoolProfile;
  masterCodes: PermendagriCode[];
  permendagriMeta: PermendagriMeta;
  onAddItem: (kib: KibType, item: any) => void;
  onUpdateItem: (kib: KibType, item: any) => void;
  onMoveItemToKib: (fromKib: KibType, toKib: KibType, item: any) => void;
  onDeleteItem: (kib: KibType, id: string) => void;
  onBulkImport: (kib: KibType, items: any[], mode: 'append' | 'replace') => void;
  onAutoSyncLegacy: () => { fixedCount: number };
  onOpenCardForAsset: (kib: KibType, id: string) => void;
}

const KIB_TYPES: KibType[] = ['A', 'B', 'C', 'D', 'E', 'F'];

export const KibDataView: React.FC<KibDataViewProps> = ({
  activeKib,
  onSelectKib,
  kibData,
  profile,
  masterCodes,
  permendagriMeta,
  onAddItem,
  onUpdateItem,
  onMoveItemToKib,
  onDeleteItem,
  onBulkImport,
  onAutoSyncLegacy,
  onOpenCardForAsset,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTahun, setFilterTahun] = useState('ALL');
  const [filterKondisi, setFilterKondisi] = useState('ALL');
  const [filterAsal, setFilterAsal] = useState('ALL');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const [pendingImport, setPendingImport] = useState<{
    items: any[];
    fileName: string;
  } | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const items = kibData[activeKib] || [];
  const meta = KIB_METADATA[activeKib];

  const handleSwitchKib = (kib: KibType) => {
    onSelectKib(kib);
    setSearchQuery('');
    setFilterTahun('ALL');
    setFilterKondisi('ALL');
    setFilterAsal('ALL');
    setNotice(null);
  };

  // Extract filter options dynamically from active KIB items
  const getItemYear = (item: any): string => {
    if (activeKib === 'A') return extractYear(item.tahunPengadaan);
    if (activeKib === 'B') return extractYear(item.tahunPembelian);
    if (activeKib === 'C') return extractYear(item.dokumenTanggal || item.tahunPerolehan);
    if (activeKib === 'D') return extractYear(item.dokumenTanggal || item.tahunPerolehan);
    if (activeKib === 'E') return extractYear(item.tahunCetakPembelian);
    return extractYear(item.tanggalMulai || item.tahunMulai);
  };

  const getItemKondisi = (item: any): string => {
    if (activeKib === 'C') return String(item.kondisiBangunan || 'B');
    return String(item.kondisi || 'B');
  };

  const getItemAsal = (item: any): string => {
    if (activeKib === 'F') return String(item.asalUsulPembiayaan || '');
    return String(item.asalUsul || '');
  };

  const getItemValue = (item: any): number => {
    if (activeKib === 'F') return Number(item.nilaiKontrak || 0);
    return Number(item.harga || 0);
  };

  const getItemQty = (item: any): number => {
    if (activeKib === 'E' || activeKib === 'B') return Math.max(1, Number(item.jumlah || 1));
    return 1;
  };

  const availableYears = useMemo(() => {
    const set = new Set<string>();
    items.forEach((it) => {
      const y = getItemYear(it);
      if (y) set.add(y);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [items, activeKib]);

  const availableAsal = useMemo(() => {
    const set = new Set<string>();
    items.forEach((it) => {
      const a = getItemAsal(it).trim();
      if (a) set.add(a);
    });
    return Array.from(set).sort();
  }, [items, activeKib]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item: any) => {
      if (q) {
        const kode = String(item.kodeBarang || '').toLowerCase();
        const nama = String(item.namaBarang || '').toLowerCase();
        const reg = String(item.nomorRegister || '').toLowerCase();
        if (!kode.includes(q) && !nama.includes(q) && !reg.includes(q)) {
          return false;
        }
      }
      if (filterTahun !== 'ALL' && getItemYear(item) !== filterTahun) {
        return false;
      }
      if (filterKondisi !== 'ALL' && getItemKondisi(item) !== filterKondisi) {
        return false;
      }
      if (filterAsal !== 'ALL' && getItemAsal(item) !== filterAsal) {
        return false;
      }
      return true;
    });
  }, [items, searchQuery, filterTahun, filterKondisi, filterAsal, activeKib]);

  const totalNilaiAset = useMemo(
    () => filteredItems.reduce((sum, it) => sum + getItemValue(it), 0),
    [filteredItems, activeKib]
  );

  const totalUnitBarang = useMemo(
    () => filteredItems.reduce((sum, it) => sum + getItemQty(it), 0),
    [filteredItems, activeKib]
  );

  const unsyncedCounts = useMemo(() => {
    let total = 0;
    let activeCount = 0;
    KIB_TYPES.forEach((k) => {
      const list = kibData[k] || [];
      list.forEach((it: any) => {
        if (!isItemSyncedWithPermendagri(masterCodes, it.kodeBarang, it.namaBarang)) {
          total += 1;
          if (k === activeKib) activeCount += 1;
        }
      });
    });
    return { total, activeCount };
  }, [kibData, masterCodes, activeKib]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const result = await importKibFromExcel(file, activeKib);
      if (result.items.length === 0) {
        setNotice({
          type: 'error',
          text:
            result.warnings[0] ||
            'Tidak ada baris data yang terbaca dari file Excel tersebut.',
        });
        return;
      }

      if (items.length === 0) {
        onBulkImport(activeKib, result.items, 'replace');
        setNotice({
          type: 'success',
          text: `Berhasil mengimpor ${result.items.length} baris data dari "${file.name}" ke KIB ${activeKib}.`,
        });
      } else {
        setPendingImport({ items: result.items, fileName: file.name });
      }
    } catch (err: any) {
      setNotice({
        type: 'error',
        text: err?.message || 'Gagal membaca file Excel. Pastikan format sesuai KIB.',
      });
    }
  };

  const handleDownloadExcel = async () => {
    try {
      await exportKibToExcel(activeKib, filteredItems, profile);
      setNotice({
        type: 'success',
        text: `File Excel KIB ${activeKib} berhasil diunduh beserta Kop dan Tanda Tangan resmi.`,
      });
    } catch (err: any) {
      setNotice({
        type: 'error',
        text: err?.message || 'Gagal mengekspor Excel.',
      });
    }
  };

  const handleDownloadPdf = () => {
    try {
      exportKibToPdf(activeKib, filteredItems, profile);
      setNotice({
        type: 'success',
        text: `File PDF Landscape KIB ${activeKib} berhasil diunduh.`,
      });
    } catch (err: any) {
      setNotice({
        type: 'error',
        text: err?.message || 'Gagal membuat PDF.',
      });
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const todayFormatted = formatTanggalIndonesia(new Date());

  return (
    <div className="space-y-5">
      {/* 6 Large Clickable KIB Tabs / Buttons */}
      <section className="no-print" aria-label="Pilihan Kartu Inventaris Barang">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {KIB_TYPES.map((kib) => {
            const m = KIB_METADATA[kib];
            const list = kibData[kib] || [];
            const sumVal = list.reduce(
              (acc: number, it: any) =>
                acc + Number(kib === 'F' ? it.nilaiKontrak || 0 : it.harga || 0),
              0
            );
            const isActive = activeKib === kib;
            return (
              <button
                key={kib}
                type="button"
                onClick={() => handleSwitchKib(kib)}
                className={`text-left px-4 py-3.5 rounded-lg border transition-all cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-slate-900 border-slate-200 hover:border-teal-600 hover:bg-slate-50/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-sm tracking-tight">
                    [ {m.buttonLabel} ]
                  </span>
                  <span
                    className={`font-mono-tabular text-xs font-semibold shrink-0 ${
                      isActive ? 'text-teal-300' : 'text-teal-700'
                    }`}
                  >
                    {list.length} Baris
                  </span>
                </div>
                <div
                  className={`mt-1.5 flex items-center justify-between text-xs ${
                    isActive ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  <span className="truncate pr-2">Golongan {m.golonganKode}</span>
                  <span className="font-mono-tabular font-semibold shrink-0">
                    {formatRupiah(sumVal)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Legacy Unsynced Warning & Bulk Auto-Sync */}
      {unsyncedCounts.total > 0 && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg border border-amber-300 bg-amber-50 text-amber-950 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              Ditemukan <strong>{unsyncedCounts.total} barang lama</strong> (
              {unsyncedCounts.activeCount} di KIB {activeKib}) berstatus{' '}
              <strong>Belum Tersanding</strong> dengan kode &amp; uraian resmi Permendagri 108/2016.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              const res = onAutoSyncLegacy();
              setNotice({
                type: 'success',
                text:
                  res.fixedCount > 0
                    ? `${res.fixedCount} barang lama berhasil disandingkan otomatis dengan kode Permendagri 108/2016.`
                    : 'Semua barang sudah disandingkan.',
              });
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            SANDINGKAN OTOMATIS SEKARANG
          </button>
        </div>
      )}

      {/* Notice Banner */}
      {notice && (
        <div
          className={`no-print flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-sm ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-current opacity-70 hover:opacity-100 p-1"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Action & Filter Toolbar */}
      <section className="no-print bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setIsModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              TAMBAH BARANG
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-teal-700" />
              UPLOAD EXCEL KIB INI
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              DOWNLOAD EXCEL KIB INI
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              CETAK / PRINT KIB INI
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              DOWNLOAD PDF KIB INI
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 pt-2 border-t border-slate-100">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari Kode Barang, Nama Barang, atau Nomor Register..."
              className="w-full text-sm pl-9 pr-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={filterTahun}
              onChange={(e) => setFilterTahun(e.target.value)}
              aria-label="Filter per Tahun"
              className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md bg-white"
            >
              <option value="ALL">Semua Tahun</option>
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  Tahun {y}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={filterKondisi}
              onChange={(e) => setFilterKondisi(e.target.value)}
              aria-label="Filter per Kondisi"
              className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md bg-white"
            >
              <option value="ALL">Semua Kondisi</option>
              <option value="B">B (Baik)</option>
              <option value="KB">KB (Kurang Baik)</option>
              <option value="RB">RB (Rusak Berat)</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={filterAsal}
              onChange={(e) => setFilterAsal(e.target.value)}
              aria-label="Filter per Asal Usul"
              className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md bg-white"
            >
              <option value="ALL">Semua Asal Usul</option>
              {availableAsal.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Official Document Container (Screen + Landscape Print) */}
      <section className="print-container bg-white border border-slate-200 rounded-lg p-5 space-y-5">
        {/* Kop Surat Resmi Sekolah */}
        <OfficialKopSurat profile={profile} />

        {/* KOP Otomatis dari Profil Sekolah */}
        <header className="space-y-4">
          <div className="text-center border-b border-slate-300 pb-3">
            <h2 className="font-display text-base sm:text-lg font-bold tracking-wide text-slate-900">
              {meta.officialTitle}
            </h2>
            <p className="font-display text-sm font-bold text-slate-800 mt-0.5">
              {meta.shortTitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1.5 text-xs">
            <div className="space-y-1">
              <div className="grid grid-cols-12">
                <span className="col-span-4 font-semibold text-slate-700">NAMA OPD</span>
                <span className="col-span-8 text-slate-900">: {profile.namaOpd || '-'}</span>
              </div>
              <div className="grid grid-cols-12">
                <span className="col-span-4 font-semibold text-slate-700">NAMA UNIT</span>
                <span className="col-span-8 text-slate-900">: {profile.namaUnit || '-'}</span>
              </div>
              <div className="grid grid-cols-12">
                <span className="col-span-4 font-semibold text-slate-700">KODE LOKASI</span>
                <span className="col-span-8 font-mono-tabular text-slate-900">
                  : {profile.kodeLokasi || '-'}
                </span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="grid grid-cols-12">
                <span className="col-span-5 font-semibold text-slate-700">KABUPATEN/KOTA</span>
                <span className="col-span-7 text-slate-900">: {profile.kabupatenKota || '-'}</span>
              </div>
              <div className="grid grid-cols-12">
                <span className="col-span-5 font-semibold text-slate-700">TAHUN PENCATATAN</span>
                <span className="col-span-7 font-mono-tabular text-slate-900">
                  : {profile.tahunPencatatan || '-'}
                </span>
              </div>
              <div className="grid grid-cols-12">
                <span className="col-span-5 font-semibold text-slate-700">UNIT PENGGUNA</span>
                <span className="col-span-7 text-slate-900">: {profile.unitPengguna || '-'}</span>
              </div>
            </div>
          </div>
        </header>

        {/* Dedicated Permendagri Table per KIB */}
        <div className="overflow-x-auto border border-slate-300">
          {activeKib === 'A' && (
            <KibATable
              items={filteredItems as KibAItem[]}
              masterCodes={masterCodes}
              onEdit={(it) => {
                setEditingItem(it);
                setIsModalOpen(true);
              }}
              onDelete={(it) => setDeleteTarget({ id: it.id, name: it.namaBarang })}
              onOpenCard={(it) => onOpenCardForAsset('A', it.id)}
            />
          )}
          {activeKib === 'B' && (
            <KibBTable
              items={filteredItems as KibBItem[]}
              masterCodes={masterCodes}
              onEdit={(it) => {
                setEditingItem(it);
                setIsModalOpen(true);
              }}
              onDelete={(it) => setDeleteTarget({ id: it.id, name: it.namaBarang })}
              onOpenCard={(it) => onOpenCardForAsset('B', it.id)}
            />
          )}
          {activeKib === 'C' && (
            <KibCTable
              items={filteredItems as KibCItem[]}
              masterCodes={masterCodes}
              onEdit={(it) => {
                setEditingItem(it);
                setIsModalOpen(true);
              }}
              onDelete={(it) => setDeleteTarget({ id: it.id, name: it.namaBarang })}
              onOpenCard={(it) => onOpenCardForAsset('C', it.id)}
            />
          )}
          {activeKib === 'D' && (
            <KibDTable
              items={filteredItems as KibDItem[]}
              masterCodes={masterCodes}
              onEdit={(it) => {
                setEditingItem(it);
                setIsModalOpen(true);
              }}
              onDelete={(it) => setDeleteTarget({ id: it.id, name: it.namaBarang })}
              onOpenCard={(it) => onOpenCardForAsset('D', it.id)}
            />
          )}
          {activeKib === 'E' && (
            <KibETable
              items={filteredItems as KibEItem[]}
              masterCodes={masterCodes}
              onEdit={(it) => {
                setEditingItem(it);
                setIsModalOpen(true);
              }}
              onDelete={(it) => setDeleteTarget({ id: it.id, name: it.namaBarang })}
              onOpenCard={(it) => onOpenCardForAsset('E', it.id)}
            />
          )}
          {activeKib === 'F' && (
            <KibFTable
              items={filteredItems as KibFItem[]}
              masterCodes={masterCodes}
              onEdit={(it) => {
                setEditingItem(it);
                setIsModalOpen(true);
              }}
              onDelete={(it) => setDeleteTarget({ id: it.id, name: it.namaBarang })}
              onOpenCard={(it) => onOpenCardForAsset('F', it.id)}
            />
          )}
        </div>

        {/* Summary Totals & Terbilang */}
        <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs sm:text-sm font-semibold text-slate-800">
              TOTAL JUMLAH BARANG:{' '}
              <span className="font-mono-tabular font-bold text-slate-900">
                {filteredItems.length} Baris ({formatAngka(totalUnitBarang)} Unit)
              </span>
            </div>
            <div className="text-sm sm:text-base font-bold text-slate-900">
              TOTAL NILAI ASET:{' '}
              <span className="font-mono-tabular text-teal-800">
                {formatRupiah(totalNilaiAset)}
              </span>
            </div>
          </div>
          <div className="text-xs text-slate-700 pt-1 border-t border-slate-200">
            <span className="font-semibold">Terbilang:</span>{' '}
            <span className="italic font-medium">{terbilangRupiah(totalNilaiAset)}</span>
          </div>
        </div>

        {/* Status Info Master Kode Permendagri 108/2016 */}
        <div className="no-print text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2 px-1">
          <span>
            Tersanding dengan Permendagri 108/2016 - Total{' '}
            <strong className="font-mono-tabular text-slate-900">
              {permendagriMeta.totalCodes.toLocaleString('id-ID')}
            </strong>{' '}
            Kode - Terakhir update: <strong>{permendagriMeta.lastUpdated}</strong>
          </span>
        </div>

        {/* Official Signature Block (Hanya Kepala Sekolah & Pengurus Barang - TANPA Operator) */}
        <footer className="signature-print-block pt-6 pb-2 grid grid-cols-2 gap-8 text-xs text-slate-900">
          <div className="text-center space-y-16">
            <div>
              <p>Mengetahui,</p>
              <p className="font-semibold">Kepala Sekolah</p>
            </div>
            <div>
              <p className="font-bold underline">
                {profile.kepalaSekolahNama || '........................................'}
              </p>
              <p className="font-mono-tabular">
                NIP. {profile.kepalaSekolahNip || '........................................'}
              </p>
            </div>
          </div>

          <div className="text-center space-y-16">
            <div>
              <p>
                {profile.tempatTtd || 'Lembor Selatan'}, {todayFormatted}
              </p>
              <p className="font-semibold">Pengurus Barang</p>
            </div>
            <div>
              <p className="font-bold underline">
                {profile.pengurusBarangNama || 'Vinsensia Mumu, S.Pd'}
              </p>
              <p className="font-mono-tabular">
                NIP. {profile.pengurusBarangNip || '........................................'}
              </p>
            </div>
          </div>
        </footer>
      </section>

      {/* Add / Edit Modal */}
      <KibFormModal
        isOpen={isModalOpen}
        kibType={activeKib}
        editingItem={editingItem}
        allKibData={kibData}
        masterCodes={masterCodes}
        permendagriMeta={permendagriMeta}
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
        }}
        onSave={(saved, targetKib) => {
          if (editingItem) {
            if (targetKib !== activeKib) {
              onMoveItemToKib(activeKib, targetKib, saved);
              onSelectKib(targetKib);
              setNotice({
                type: 'success',
                text: `Data "${saved.namaBarang}" dipindahkan ke KIB ${targetKib} sesuai kode ${saved.kodeBarang}.`,
              });
            } else {
              onUpdateItem(activeKib, saved);
              setNotice({
                type: 'success',
                text: `Data "${saved.namaBarang}" pada KIB ${activeKib} berhasil diperbarui.`,
              });
            }
          } else {
            onAddItem(targetKib, saved);
            if (targetKib !== activeKib) {
              onSelectKib(targetKib);
            }
            setNotice({
              type: 'success',
              text: `Barang baru "${saved.namaBarang}" ditambahkan ke KIB ${targetKib} (No. Reg ${saved.nomorRegister}) dan otomatis tersinkron ke Kartu Inventaris Barang.`,
            });
          }
          setIsModalOpen(false);
          setEditingItem(null);
        }}
      />

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg shadow-xl max-w-md w-full p-5 space-y-4">
            <h3 className="font-display font-bold text-base text-slate-900">
              Konfirmasi Hapus Barang
            </h3>
            <p className="text-sm text-slate-600">
              Apakah Anda yakin ingin menghapus{' '}
              <span className="font-semibold text-slate-900">"{deleteTarget.name}"</span> dari
              KIB {activeKib}?
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteItem(activeKib, deleteTarget.id);
                  setDeleteTarget(null);
                  setNotice({
                    type: 'success',
                    text: `Baris "${deleteTarget.name}" berhasil dihapus dari KIB ${activeKib}.`,
                  });
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md"
              >
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Excel Import Mode Modal */}
      {pendingImport && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg shadow-xl max-w-md w-full p-5 space-y-4">
            <h3 className="font-display font-bold text-base text-slate-900">
              Konfirmasi Impor Excel ke KIB {activeKib}
            </h3>
            <p className="text-sm text-slate-600">
              Ditemukan <span className="font-bold text-slate-900">{pendingImport.items.length} baris</span>{' '}
              barang dari file <span className="font-medium">{pendingImport.fileName}</span>. Pilih cara
              memasukkan data:
            </p>
            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onBulkImport(activeKib, pendingImport.items, 'append');
                  setNotice({
                    type: 'success',
                    text: `${pendingImport.items.length} baris berhasil ditambahkan ke KIB ${activeKib}.`,
                  });
                  setPendingImport(null);
                }}
                className="px-3.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-300 rounded-md hover:bg-teal-100"
              >
                Tambahkan ke Tabel
              </button>
              <button
                type="button"
                onClick={() => {
                  onBulkImport(activeKib, pendingImport.items, 'replace');
                  setNotice({
                    type: 'success',
                    text: `Data KIB ${activeKib} diganti dengan ${pendingImport.items.length} baris dari Excel.`,
                  });
                  setPendingImport(null);
                }}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800"
              >
                Ganti Seluruh Data KIB {activeKib}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * DEDICATED PERMENDAGRI TABLES FOR KIB A, B, C, D, E, F
 * ============================================================================ */

interface TableActionProps<T> {
  items: T[];
  masterCodes: PermendagriCode[];
  onEdit: (item: T) => void;
  onDelete: (item: T) => void;
  onOpenCard: (item: T) => void;
}

const thClass =
  'border border-slate-300 bg-slate-100 px-2 py-2 text-[11px] font-bold text-slate-800 text-center align-middle';
const tdClass =
  'border border-slate-200 px-2 py-2 text-xs text-slate-800 align-top';

function NameCellWithSyncStatus({
  namaBarang,
  kodeBarang,
  masterCodes,
}: {
  namaBarang: string;
  kodeBarang?: string;
  masterCodes: PermendagriCode[];
}) {
  const synced = isItemSyncedWithPermendagri(masterCodes, kodeBarang, namaBarang);
  return (
    <td className={`${tdClass} font-medium text-slate-900`}>
      <div>{namaBarang}</div>
      {!synced && (
        <span className="no-print inline-block mt-1 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-300 rounded">
          Belum Tersanding
        </span>
      )}
    </td>
  );
}

function RowActions<T>({
  item,
  onEdit,
  onDelete,
  onOpenCard,
}: {
  item: T;
  onEdit: (item: T) => void;
  onDelete: (item: T) => void;
  onOpenCard: (item: T) => void;
}) {
  return (
    <td className={`${tdClass} no-print text-center whitespace-nowrap`}>
      <div className="inline-flex items-center gap-1">
        <button
          type="button"
          onClick={() => onEdit(item)}
          title="Edit Baris"
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded"
        >
          <Pencil className="w-3 h-3" />
          Edit
        </button>
        <button
          type="button"
          onClick={() => onOpenCard(item)}
          title="Lihat Kartu Inventaris & Barcode"
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded"
        >
          <QrCode className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(item)}
          title="Hapus Baris"
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded"
        >
          <Trash2 className="w-3 h-3" />
          Hapus
        </button>
      </div>
    </td>
  );
}

const EmptyRow: React.FC<{ colSpan: number }> = ({ colSpan }) => (
  <tr>
    <td colSpan={colSpan} className="py-10 text-center text-sm text-slate-500">
      Belum ada data barang pada tabel ini. Klik <strong>+ TAMBAH BARANG</strong> atau{' '}
      <strong>UPLOAD EXCEL KIB INI</strong> untuk mengisi data.
    </td>
  </tr>
);

const KibATable: React.FC<TableActionProps<KibAItem>> = ({
  items,
  masterCodes,
  onEdit,
  onDelete,
  onOpenCard,
}) => (
  <table className="kib-print-table w-full border-collapse min-w-[1320px]">
    <thead>
      <tr>
        <th rowSpan={3} className={`${thClass} w-10`}>No Urut</th>
        <th rowSpan={3} className={`${thClass} min-w-[130px]`}>Kode Barang</th>
        <th rowSpan={3} className={`${thClass} min-w-[160px]`}>Jenis Barang / Nama Barang</th>
        <th rowSpan={3} className={`${thClass} w-16`}>KIB</th>
        <th rowSpan={3} className={thClass}>Nomor Register</th>
        <th rowSpan={3} className={thClass}>Luas (m2)</th>
        <th rowSpan={3} className={thClass}>Tahun Pengadaan</th>
        <th rowSpan={3} className={`${thClass} min-w-[160px]`}>Letak / Alamat</th>
        <th colSpan={3} className={thClass}>Status Tanah</th>
        <th rowSpan={3} className={`${thClass} min-w-[140px]`}>Penggunaan</th>
        <th rowSpan={3} className={thClass}>Asal Usul</th>
        <th rowSpan={3} className={`${thClass} min-w-[120px]`}>Harga (Rp)</th>
        <th rowSpan={3} className={`${thClass} min-w-[130px]`}>Keterangan</th>
        <th rowSpan={3} className={`${thClass} no-print w-28`}>Aksi</th>
      </tr>
      <tr>
        <th rowSpan={2} className={thClass}>Hak</th>
        <th colSpan={2} className={thClass}>Sertifikat</th>
      </tr>
      <tr>
        <th className={thClass}>Tanggal</th>
        <th className={thClass}>Nomor</th>
      </tr>
    </thead>
    <tbody>
      {items.length === 0 ? (
        <EmptyRow colSpan={16} />
      ) : (
        items.map((item, idx) => (
          <tr key={item.id} className="hover:bg-slate-50/80">
            <td className={`${tdClass} text-center font-mono-tabular`}>{idx + 1}</td>
            <td className={`${tdClass} font-mono-tabular`}>{item.kodeBarang}</td>
            <NameCellWithSyncStatus
              namaBarang={item.namaBarang}
              kodeBarang={item.kodeBarang}
              masterCodes={masterCodes}
            />
            <td className={`${tdClass} text-center font-semibold whitespace-nowrap`}>
              KIB {mapKodeToKib(item.kodeBarang) || 'A'}
            </td>
            <td className={`${tdClass} text-center font-mono-tabular`}>{item.nomorRegister}</td>
            <td className={`${tdClass} text-right font-mono-tabular`}>{formatAngka(item.luas)}</td>
            <td className={`${tdClass} text-center font-mono-tabular`}>{item.tahunPengadaan}</td>
            <td className={tdClass}>{item.letakAlamat}</td>
            <td className={tdClass}>{item.statusHak}</td>
            <td className={`${tdClass} text-center font-mono-tabular whitespace-nowrap`}>
              {item.sertifikatTanggal}
            </td>
            <td className={`${tdClass} font-mono-tabular`}>{item.sertifikatNomor}</td>
            <td className={tdClass}>{item.penggunaan}</td>
            <td className={tdClass}>{item.asalUsul}</td>
            <td className={`${tdClass} text-right font-mono-tabular font-semibold whitespace-nowrap`}>
              {formatRupiah(item.harga)}
            </td>
            <td className={tdClass}>{item.keterangan}</td>
            <RowActions item={item} onEdit={onEdit} onDelete={onDelete} onOpenCard={onOpenCard} />
          </tr>
        ))
      )}
    </tbody>
  </table>
);

const KibBTable: React.FC<TableActionProps<KibBItem>> = ({
  items,
  masterCodes,
  onEdit,
  onDelete,
  onOpenCard,
}) => (
  <table className="kib-print-table w-full border-collapse min-w-[1460px]">
    <thead>
      <tr>
        <th className={`${thClass} w-10`}>No Urut</th>
        <th className={`${thClass} min-w-[130px]`}>Kode Barang</th>
        <th className={`${thClass} min-w-[160px]`}>Nama Barang / Uraian</th>
        <th className={`${thClass} w-16`}>KIB</th>
        <th className={thClass}>Nomor Register</th>
        <th className={thClass}>Merek / Tipe</th>
        <th className={thClass}>Ukuran / CC</th>
        <th className={thClass}>Bahan</th>
        <th className={thClass}>Tahun Pembelian</th>
        <th className={thClass}>Nomor Pabrik</th>
        <th className={thClass}>Nomor Rangka</th>
        <th className={thClass}>Nomor Mesin</th>
        <th className={thClass}>Nomor Polisi</th>
        <th className={thClass}>Nomor BPKB</th>
        <th className={thClass}>Asal Usul</th>
        <th className={`${thClass} min-w-[120px]`}>Harga (Rp)</th>
        <th className={`${thClass} min-w-[130px]`}>Keterangan</th>
        <th className={`${thClass} no-print w-28`}>Aksi</th>
      </tr>
    </thead>
    <tbody>
      {items.length === 0 ? (
        <EmptyRow colSpan={18} />
      ) : (
        items.map((item, idx) => (
          <tr key={item.id} className="hover:bg-slate-50/80">
            <td className={`${tdClass} text-center font-mono-tabular`}>{idx + 1}</td>
            <td className={`${tdClass} font-mono-tabular`}>{item.kodeBarang}</td>
            <NameCellWithSyncStatus
              namaBarang={item.namaBarang}
              kodeBarang={item.kodeBarang}
              masterCodes={masterCodes}
            />
            <td className={`${tdClass} text-center font-semibold whitespace-nowrap`}>
              KIB {mapKodeToKib(item.kodeBarang) || 'B'}
            </td>
            <td className={`${tdClass} text-center font-mono-tabular`}>{item.nomorRegister}</td>
            <td className={tdClass}>{item.merekTipe}</td>
            <td className={tdClass}>{item.ukuranCC}</td>
            <td className={tdClass}>{item.bahan}</td>
            <td className={`${tdClass} text-center font-mono-tabular`}>{item.tahunPembelian}</td>
            <td className={`${tdClass} font-mono-tabular`}>{item.nomorPabrik}</td>
            <td className={`${tdClass} font-mono-tabular`}>{item.nomorRangka}</td>
            <td className={`${tdClass} font-mono-tabular`}>{item.nomorMesin}</td>
            <td className={`${tdClass} font-mono-tabular`}>{item.nomorPolisi}</td>
            <td className={`${tdClass} font-mono-tabular`}>{item.nomorBpkb}</td>
            <td className={tdClass}>{item.asalUsul}</td>
            <td className={`${tdClass} text-right font-mono-tabular font-semibold whitespace-nowrap`}>
              {formatRupiah(item.harga)}
            </td>
            <td className={tdClass}>{item.keterangan}</td>
            <RowActions item={item} onEdit={onEdit} onDelete={onDelete} onOpenCard={onOpenCard} />
          </tr>
        ))
      )}
    </tbody>
  </table>
);

const KibCTable: React.FC<TableActionProps<KibCItem>> = ({
  items,
  masterCodes,
  onEdit,
  onDelete,
  onOpenCard,
}) => (
  <table className="kib-print-table w-full border-collapse min-w-[1510px]">
    <thead>
      <tr>
        <th rowSpan={2} className={`${thClass} w-10`}>No Urut</th>
        <th rowSpan={2} className={`${thClass} min-w-[130px]`}>Kode Barang</th>
        <th rowSpan={2} className={`${thClass} min-w-[160px]`}>Nama Barang / Uraian</th>
        <th rowSpan={2} className={`${thClass} w-16`}>KIB</th>
        <th rowSpan={2} className={thClass}>Nomor Register</th>
        <th rowSpan={2} className={thClass}>Kondisi Bangunan</th>
        <th colSpan={2} className={thClass}>Konstruksi</th>
        <th rowSpan={2} className={thClass}>Luas Lantai (m2)</th>
        <th rowSpan={2} className={`${thClass} min-w-[150px]`}>Letak / Lokasi Alamat</th>
        <th colSpan={2} className={thClass}>Dokumen Gedung</th>
        <th rowSpan={2} className={thClass}>Luas Tanah (m2)</th>
        <th rowSpan={2} className={thClass}>Status Tanah</th>
        <th rowSpan={2} className={thClass}>Nomor Kode Tanah</th>
        <th rowSpan={2} className={thClass}>Asal Usul</th>
        <th rowSpan={2} className={`${thClass} min-w-[120px]`}>Harga (Rp)</th>
        <th rowSpan={2} className={`${thClass} min-w-[130px]`}>Keterangan</th>
        <th rowSpan={2} className={`${thClass} no-print w-28`}>Aksi</th>
      </tr>
      <tr>
        <th className={thClass}>Bertingkat / Tidak</th>
        <th className={thClass}>Beton / Tidak</th>
        <th className={thClass}>Tanggal</th>
        <th className={thClass}>Nomor</th>
      </tr>
    </thead>
    <tbody>
      {items.length === 0 ? (
        <EmptyRow colSpan={19} />
      ) : (
        items.map((item, idx) => (
          <tr key={item.id} className="hover:bg-slate-50/80">
            <td className={`${tdClass} text-center font-mono-tabular`}>{idx + 1}</td>
            <td className={`${tdClass} font-mono-tabular`}>{item.kodeBarang}</td>
            <NameCellWithSyncStatus
              namaBarang={item.namaBarang}
              kodeBarang={item.kodeBarang}
              masterCodes={masterCodes}
            />
            <td className={`${tdClass} text-center font-semibold whitespace-nowrap`}>
              KIB {mapKodeToKib(item.kodeBarang) || 'C'}
            </td>
            <td className={`${tdClass} text-center font-mono-tabular`}>{item.nomorRegister}</td>
            <td className={`${tdClass} text-center font-semibold`}>{item.kondisiBangunan}</td>
            <td className={`${tdClass} text-center`}>{item.konstruksiBertingkat}</td>
            <td className={`${tdClass} text-center`}>{item.konstruksiBeton}</td>
            <td className={`${tdClass} text-right font-mono-tabular`}>{formatAngka(item.luasLantai)}</td>
            <td className={tdClass}>{item.letakAlamat}</td>
            <td className={`${tdClass} text-center font-mono-tabular whitespace-nowrap`}>
              {item.dokumenTanggal}
            </td>
            <td className={`${tdClass} font-mono-tabular`}>{item.dokumenNomor}</td>
            <td className={`${tdClass} text-right font-mono-tabular`}>{formatAngka(item.luasTanah)}</td>
            <td className={tdClass}>{item.statusTanah}</td>
            <td className={`${tdClass} font-mono-tabular`}>{item.nomorKodeTanah}</td>
            <td className={tdClass}>{item.asalUsul}</td>
            <td className={`${tdClass} text-right font-mono-tabular font-semibold whitespace-nowrap`}>
              {formatRupiah(item.harga)}
            </td>
            <td className={tdClass}>{item.keterangan}</td>
            <RowActions item={item} onEdit={onEdit} onDelete={onDelete} onOpenCard={onOpenCard} />
          </tr>
        ))
      )}
    </tbody>
  </table>
);

const KibDTable: React.FC<TableActionProps<KibDItem>> = ({
  items,
  masterCodes,
  onEdit,
  onDelete,
  onOpenCard,
}) => (
  <table className="kib-print-table w-full border-collapse min-w-[1510px]">
    <thead>
      <tr>
        <th rowSpan={2} className={`${thClass} w-10`}>No Urut</th>
        <th rowSpan={2} className={`${thClass} min-w-[130px]`}>Kode Barang</th>
        <th rowSpan={2} className={`${thClass} min-w-[160px]`}>Nama Barang / Uraian</th>
        <th rowSpan={2} className={`${thClass} w-16`}>KIB</th>
        <th rowSpan={2} className={thClass}>Nomor Register</th>
        <th rowSpan={2} className={thClass}>Konstruksi</th>
        <th rowSpan={2} className={thClass}>Panjang (km)</th>
        <th rowSpan={2} className={thClass}>Lebar (m)</th>
        <th rowSpan={2} className={thClass}>Luas (m2)</th>
        <th rowSpan={2} className={`${thClass} min-w-[150px]`}>Letak / Lokasi</th>
        <th colSpan={2} className={thClass}>Dokumen</th>
        <th rowSpan={2} className={thClass}>Status Tanah</th>
        <th rowSpan={2} className={thClass}>Nomor Kode Tanah</th>
        <th rowSpan={2} className={thClass}>Asal Usul</th>
        <th rowSpan={2} className={`${thClass} min-w-[120px]`}>Harga (Rp)</th>
        <th rowSpan={2} className={thClass}>Kondisi (B / KB / RB)</th>
        <th rowSpan={2} className={`${thClass} min-w-[130px]`}>Keterangan</th>
        <th rowSpan={2} className={`${thClass} no-print w-28`}>Aksi</th>
      </tr>
      <tr>
        <th className={thClass}>Tanggal</th>
        <th className={thClass}>Nomor</th>
      </tr>
    </thead>
    <tbody>
      {items.length === 0 ? (
        <EmptyRow colSpan={19} />
      ) : (
        items.map((item, idx) => (
          <tr key={item.id} className="hover:bg-slate-50/80">
            <td className={`${tdClass} text-center font-mono-tabular`}>{idx + 1}</td>
            <td className={`${tdClass} font-mono-tabular`}>{item.kodeBarang}</td>
            <NameCellWithSyncStatus
              namaBarang={item.namaBarang}
              kodeBarang={item.kodeBarang}
              masterCodes={masterCodes}
            />
            <td className={`${tdClass} text-center font-semibold whitespace-nowrap`}>
              KIB {mapKodeToKib(item.kodeBarang) || 'D'}
            </td>
            <td className={`${tdClass} text-center font-mono-tabular`}>{item.nomorRegister}</td>
            <td className={tdClass}>{item.konstruksi}</td>
            <td className={`${tdClass} text-right font-mono-tabular`}>{formatAngka(item.panjang)}</td>
            <td className={`${tdClass} text-right font-mono-tabular`}>{formatAngka(item.lebar)}</td>
            <td className={`${tdClass} text-right font-mono-tabular`}>{formatAngka(item.luas)}</td>
            <td className={tdClass}>{item.letakLokasi}</td>
            <td className={`${tdClass} text-center font-mono-tabular whitespace-nowrap`}>
              {item.dokumenTanggal}
            </td>
            <td className={`${tdClass} font-mono-tabular`}>{item.dokumenNomor}</td>
            <td className={tdClass}>{item.statusTanah}</td>
            <td className={`${tdClass} font-mono-tabular`}>{item.nomorKodeTanah}</td>
            <td className={tdClass}>{item.asalUsul}</td>
            <td className={`${tdClass} text-right font-mono-tabular font-semibold whitespace-nowrap`}>
              {formatRupiah(item.harga)}
            </td>
            <td className={`${tdClass} text-center font-semibold`}>{item.kondisi}</td>
            <td className={tdClass}>{item.keterangan}</td>
            <RowActions item={item} onEdit={onEdit} onDelete={onDelete} onOpenCard={onOpenCard} />
          </tr>
        ))
      )}
    </tbody>
  </table>
);

const KibETable: React.FC<TableActionProps<KibEItem>> = ({
  items,
  masterCodes,
  onEdit,
  onDelete,
  onOpenCard,
}) => (
  <table className="kib-print-table w-full border-collapse min-w-[1510px]">
    <thead>
      <tr>
        <th rowSpan={2} className={`${thClass} w-10`}>No Urut</th>
        <th rowSpan={2} className={`${thClass} min-w-[130px]`}>Kode Barang</th>
        <th rowSpan={2} className={`${thClass} min-w-[160px]`}>Nama Barang / Uraian</th>
        <th rowSpan={2} className={`${thClass} w-16`}>KIB</th>
        <th rowSpan={2} className={thClass}>Nomor Register</th>
        <th colSpan={2} className={thClass}>Buku</th>
        <th colSpan={3} className={thClass}>Kesenian</th>
        <th colSpan={2} className={thClass}>Hewan</th>
        <th rowSpan={2} className={thClass}>Jumlah</th>
        <th rowSpan={2} className={thClass}>Tahun Cetak / Pembelian</th>
        <th rowSpan={2} className={thClass}>Asal Usul</th>
        <th rowSpan={2} className={`${thClass} min-w-[120px]`}>Harga (Rp)</th>
        <th rowSpan={2} className={`${thClass} min-w-[130px]`}>Keterangan</th>
        <th rowSpan={2} className={`${thClass} no-print w-28`}>Aksi</th>
      </tr>
      <tr>
        <th className={thClass}>Judul / Pencipta</th>
        <th className={thClass}>Spesifikasi</th>
        <th className={thClass}>Asal Daerah</th>
        <th className={thClass}>Pencipta</th>
        <th className={thClass}>Bahan</th>
        <th className={thClass}>Jenis</th>
        <th className={thClass}>Ukuran</th>
      </tr>
    </thead>
    <tbody>
      {items.length === 0 ? (
        <EmptyRow colSpan={18} />
      ) : (
        items.map((item, idx) => (
          <tr key={item.id} className="hover:bg-slate-50/80">
            <td className={`${tdClass} text-center font-mono-tabular`}>{idx + 1}</td>
            <td className={`${tdClass} font-mono-tabular`}>{item.kodeBarang}</td>
            <NameCellWithSyncStatus
              namaBarang={item.namaBarang}
              kodeBarang={item.kodeBarang}
              masterCodes={masterCodes}
            />
            <td className={`${tdClass} text-center font-semibold whitespace-nowrap`}>
              KIB {mapKodeToKib(item.kodeBarang) || 'E'}
            </td>
            <td className={`${tdClass} text-center font-mono-tabular`}>{item.nomorRegister}</td>
            <td className={tdClass}>{item.bukuJudulPencipta}</td>
            <td className={tdClass}>{item.bukuSpesifikasi}</td>
            <td className={tdClass}>{item.kesenianAsalDaerah}</td>
            <td className={tdClass}>{item.kesenianPencipta}</td>
            <td className={tdClass}>{item.kesenianBahan}</td>
            <td className={tdClass}>{item.hewanJenis}</td>
            <td className={tdClass}>{item.hewanUkuran}</td>
            <td className={`${tdClass} text-right font-mono-tabular font-semibold`}>
              {formatAngka(item.jumlah)}
            </td>
            <td className={`${tdClass} text-center font-mono-tabular`}>{item.tahunCetakPembelian}</td>
            <td className={tdClass}>{item.asalUsul}</td>
            <td className={`${tdClass} text-right font-mono-tabular font-semibold whitespace-nowrap`}>
              {formatRupiah(item.harga)}
            </td>
            <td className={tdClass}>{item.keterangan}</td>
            <RowActions item={item} onEdit={onEdit} onDelete={onDelete} onOpenCard={onOpenCard} />
          </tr>
        ))
      )}
    </tbody>
  </table>
);

const KibFTable: React.FC<TableActionProps<KibFItem>> = ({
  items,
  masterCodes,
  onEdit,
  onDelete,
  onOpenCard,
}) => (
  <table className="kib-print-table w-full border-collapse min-w-[1480px]">
    <thead>
      <tr>
        <th rowSpan={2} className={`${thClass} w-10`}>No Urut</th>
        <th rowSpan={2} className={`${thClass} min-w-[130px]`}>Kode Barang</th>
        <th rowSpan={2} className={`${thClass} min-w-[170px]`}>Nama Barang / Uraian</th>
        <th rowSpan={2} className={`${thClass} w-16`}>KIB</th>
        <th rowSpan={2} className={thClass}>Bangunan (P / SP / D)</th>
        <th colSpan={2} className={thClass}>Konstruksi</th>
        <th rowSpan={2} className={thClass}>Luas (m2)</th>
        <th rowSpan={2} className={`${thClass} min-w-[150px]`}>Letak / Lokasi Alamat</th>
        <th colSpan={2} className={thClass}>Dokumen</th>
        <th rowSpan={2} className={thClass}>Tgl Mulai</th>
        <th rowSpan={2} className={thClass}>Status Tanah</th>
        <th rowSpan={2} className={thClass}>Nomor Kode Tanah</th>
        <th rowSpan={2} className={thClass}>Asal Usul Pembiayaan</th>
        <th rowSpan={2} className={`${thClass} min-w-[130px]`}>Nilai Kontrak (Rp)</th>
        <th rowSpan={2} className={`${thClass} min-w-[130px]`}>Keterangan</th>
        <th rowSpan={2} className={`${thClass} no-print w-28`}>Aksi</th>
      </tr>
      <tr>
        <th className={thClass}>Bertingkat / Tidak</th>
        <th className={thClass}>Beton / Tidak</th>
        <th className={thClass}>Tanggal</th>
        <th className={thClass}>Nomor</th>
      </tr>
    </thead>
    <tbody>
      {items.length === 0 ? (
        <EmptyRow colSpan={18} />
      ) : (
        items.map((item, idx) => (
          <tr key={item.id} className="hover:bg-slate-50/80">
            <td className={`${tdClass} text-center font-mono-tabular`}>{idx + 1}</td>
            <td className={`${tdClass} font-mono-tabular`}>{item.kodeBarang || '1.3.6'}</td>
            <NameCellWithSyncStatus
              namaBarang={item.namaBarang}
              kodeBarang={item.kodeBarang}
              masterCodes={masterCodes}
            />
            <td className={`${tdClass} text-center font-semibold whitespace-nowrap`}>
              KIB {mapKodeToKib(item.kodeBarang) || 'F'}
            </td>
            <td className={`${tdClass} text-center font-semibold`}>{item.bangunan}</td>
            <td className={`${tdClass} text-center`}>{item.konstruksiBertingkat}</td>
            <td className={`${tdClass} text-center`}>{item.konstruksiBeton}</td>
            <td className={`${tdClass} text-right font-mono-tabular`}>{formatAngka(item.luas)}</td>
            <td className={tdClass}>{item.letakAlamat}</td>
            <td className={`${tdClass} text-center font-mono-tabular whitespace-nowrap`}>
              {item.dokumenTanggal}
            </td>
            <td className={`${tdClass} font-mono-tabular`}>{item.dokumenNomor}</td>
            <td className={`${tdClass} text-center font-mono-tabular whitespace-nowrap`}>
              {item.tanggalMulai}
            </td>
            <td className={tdClass}>{item.statusTanah}</td>
            <td className={`${tdClass} font-mono-tabular`}>{item.nomorKodeTanah}</td>
            <td className={tdClass}>{item.asalUsulPembiayaan}</td>
            <td className={`${tdClass} text-right font-mono-tabular font-semibold whitespace-nowrap`}>
              {formatRupiah(item.nilaiKontrak)}
            </td>
            <td className={tdClass}>{item.keterangan}</td>
            <RowActions item={item} onEdit={onEdit} onDelete={onDelete} onOpenCard={onOpenCard} />
          </tr>
        ))
      )}
    </tbody>
  </table>
);
