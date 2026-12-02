import React, { useEffect, useMemo, useState } from 'react';
import { X, Calculator, AlertTriangle, AlertCircle } from 'lucide-react';
import {
  KIB_METADATA,
  KibDataMap,
  KibType,
  PermendagriCode,
  PermendagriMeta,
} from '../types/bmd';
import { formatRupiah, parseNumeric, terbilangRupiah } from '../utils/formatters';
import {
  getNextRegisterForKode,
  mapKodeToKib,
  validateAssetAgainstPermendagri,
} from '../utils/permendagriMatcher';
import { KodeBarangCombobox } from './KodeBarangCombobox';

interface KibFormModalProps {
  isOpen: boolean;
  kibType: KibType;
  editingItem: any | null;
  allKibData: KibDataMap;
  masterCodes: PermendagriCode[];
  permendagriMeta: PermendagriMeta;
  onClose: () => void;
  onSave: (item: any, targetKib: KibType) => void;
}

const ASAL_USUL_OPTIONS = [
  'Dana BOS',
  'APBD Provinsi',
  'DAK Pendidikan',
  'DAK Fisik SMK',
  'APBN / Bantuan Pemerintah',
  'Hibah Pemerintah Daerah',
  'Pembelian APBD',
  'Sumbangan / Komite',
];

export const KibFormModal: React.FC<KibFormModalProps> = ({
  isOpen,
  kibType,
  editingItem,
  allKibData,
  masterCodes,
  permendagriMeta,
  onClose,
  onSave,
}) => {
  const [form, setForm] = useState<Record<string, any>>({});
  const [useQtyCalc, setUseQtyCalc] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [mismatchWarning, setMismatchWarning] = useState<{
    message: string;
    suggestedKode: string;
    suggestedNama: string;
    suggestedKib: KibType;
  } | null>(null);

  const effectiveKib: KibType = useMemo(
    () => mapKodeToKib(form.kodeBarang) || kibType,
    [form.kodeBarang, kibType]
  );

  const targetKibItems = useMemo(
    () => allKibData[effectiveKib] || [],
    [allKibData, effectiveKib]
  );

  const duplicateCount = useMemo(() => {
    const clean = String(form.kodeBarang || '').trim().toLowerCase();
    if (!clean) return 0;
    return targetKibItems.filter(
      (it: any) =>
        it.id !== editingItem?.id &&
        String(it.kodeBarang || '').trim().toLowerCase() === clean
    ).length;
  }, [targetKibItems, form.kodeBarang, editingItem]);

  useEffect(() => {
    if (!isOpen) return;
    setValidationError(null);
    setMismatchWarning(null);

    if (editingItem) {
      setForm({ ...editingItem });
      setUseQtyCalc(
        kibType === 'E' ||
          (kibType === 'B' && (editingItem.jumlah > 1 || editingItem.hargaSatuan > 0))
      );
      return;
    }

    const existingItems = allKibData[kibType] || [];
    const nextReg = getNextRegisterForKode(existingItems, '');
    const nextNo = existingItems.length + 1;
    const currentYear = String(new Date().getFullYear());

    if (kibType === 'A') {
      setForm({
        noUrut: nextNo,
        namaBarang: '',
        kodeBarang: '',
        nomorRegister: nextReg,
        luas: 0,
        tahunPengadaan: currentYear,
        letakAlamat: '',
        statusHak: 'Hak Pakai',
        sertifikatTanggal: '',
        sertifikatNomor: '',
        penggunaan: '',
        asalUsul: 'APBD Provinsi',
        harga: 0,
        keterangan: '',
        kondisi: 'B',
      });
    } else if (kibType === 'B') {
      setForm({
        noUrut: nextNo,
        kodeBarang: '',
        namaBarang: '',
        nomorRegister: nextReg,
        merekTipe: '',
        ukuranCC: '',
        bahan: '',
        tahunPembelian: currentYear,
        nomorPabrik: '-',
        nomorRangka: '-',
        nomorMesin: '-',
        nomorPolisi: '-',
        nomorBpkb: '-',
        asalUsul: 'Dana BOS',
        jumlah: 1,
        hargaSatuan: 0,
        harga: 0,
        kondisi: 'B',
        ruangan: '',
        keterangan: '',
      });
      setUseQtyCalc(true);
    } else if (kibType === 'C') {
      setForm({
        noUrut: nextNo,
        namaBarang: '',
        kodeBarang: '',
        nomorRegister: nextReg,
        kondisiBangunan: 'B',
        konstruksiBertingkat: 'Tidak',
        konstruksiBeton: 'Beton',
        luasLantai: 0,
        letakAlamat: '',
        dokumenTanggal: '',
        dokumenNomor: '',
        luasTanah: 0,
        statusTanah: 'Hak Pakai',
        nomorKodeTanah: '1.3.1.01.01.02.001',
        asalUsul: 'DAK Pendidikan',
        harga: 0,
        keterangan: '',
      });
    } else if (kibType === 'D') {
      setForm({
        noUrut: nextNo,
        namaBarang: '',
        kodeBarang: '',
        nomorRegister: nextReg,
        konstruksi: 'Beton / Paving',
        panjang: 0,
        lebar: 0,
        luas: 0,
        letakLokasi: '',
        dokumenTanggal: '',
        dokumenNomor: '',
        statusTanah: 'Hak Pakai',
        nomorKodeTanah: '1.3.1.01.01.02.001',
        asalUsul: 'APBD Provinsi',
        harga: 0,
        kondisi: 'B',
        keterangan: '',
      });
    } else if (kibType === 'E') {
      setForm({
        noUrut: nextNo,
        namaBarang: '',
        kodeBarang: '',
        nomorRegister: nextReg,
        bukuJudulPencipta: '-',
        bukuSpesifikasi: '-',
        kesenianAsalDaerah: '-',
        kesenianPencipta: '-',
        kesenianBahan: '-',
        hewanJenis: '-',
        hewanUkuran: '-',
        jumlah: 1,
        hargaSatuan: 0,
        tahunCetakPembelian: currentYear,
        asalUsul: 'Dana BOS',
        harga: 0,
        kondisi: 'B',
        keterangan: '',
      });
      setUseQtyCalc(true);
    } else if (kibType === 'F') {
      setForm({
        noUrut: nextNo,
        namaBarang: '',
        bangunan: 'P',
        konstruksiBertingkat: 'Tidak',
        konstruksiBeton: 'Beton',
        luas: 0,
        letakAlamat: '',
        dokumenTanggal: '',
        dokumenNomor: '',
        tanggalMulai: '',
        statusTanah: 'Hak Pakai',
        nomorKodeTanah: '1.3.1.01.01.02.001',
        asalUsulPembiayaan: 'DAK Fisik SMK',
        nilaiKontrak: 0,
        keterangan: '',
        kodeBarang: '',
        nomorRegister: nextReg,
      });
    }
  }, [isOpen, editingItem, kibType, allKibData]);

  if (!isOpen) return null;

  const updateField = (key: string, value: any) => {
    setValidationError(null);
    setMismatchWarning(null);
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if ((effectiveKib === 'E' || (effectiveKib === 'B' && useQtyCalc)) && (key === 'jumlah' || key === 'hargaSatuan')) {
        const qty = Math.max(1, Number(key === 'jumlah' ? value : next.jumlah) || 1);
        const unit = Number(key === 'hargaSatuan' ? value : next.hargaSatuan) || 0;
        if (unit > 0) {
          next.harga = qty * unit;
        }
      }
      if (effectiveKib === 'D' && (key === 'panjang' || key === 'lebar')) {
        const p = Number(key === 'panjang' ? value : next.panjang) || 0;
        const l = Number(key === 'lebar' ? value : next.lebar) || 0;
        if (p > 0 && l > 0) {
          next.luas = Math.round(p * 1000 * l * 100) / 100;
        }
      }
      return next;
    });
  };

  const handlePriceRawChange = (field: string, rawStr: string) => {
    const digitsOnly = rawStr.replace(/[^\d]/g, '');
    const numericVal = digitsOnly ? Number(digitsOnly) : 0;
    updateField(field, numericVal);
  };

  const finalizeSave = (payload: Record<string, any>, destKib: KibType) => {
    const cleaned = { ...payload };
    if (destKib === 'F') {
      cleaned.tahunMulai = (cleaned.tanggalMulai || '').match(/\d{4}/)?.[0] || '';
      if (cleaned.nilaiKontrak === undefined) {
        cleaned.nilaiKontrak = Number(cleaned.harga || 0);
      }
    } else if (cleaned.harga === undefined && cleaned.nilaiKontrak !== undefined) {
      cleaned.harga = Number(cleaned.nilaiKontrak || 0);
    }
    if (destKib === 'C' || destKib === 'D') {
      cleaned.tahunPerolehan = (cleaned.dokumenTanggal || '').match(/\d{4}/)?.[0] || '';
    }
    onSave(cleaned, destKib);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const check = validateAssetAgainstPermendagri(
      masterCodes,
      form.kodeBarang || '',
      form.namaBarang || '',
      kibType
    );

    if (check.status === 'code_not_found') {
      setValidationError(
        'Kode / Nama tidak ditemukan di Permendagri 108/2016. Cek lagi atau pilih kode resmi dari daftar pencarian di atas sebelum menyimpan.'
      );
      return;
    }

    if (check.status === 'mismatch' && check.suggestedMatch) {
      setMismatchWarning({
        message: `Kode ${form.kodeBarang} dan Nama "${form.namaBarang}" TIDAK COCOK. Yang benar menurut Permendagri adalah ${check.suggestedMatch.kode} (${check.suggestedMatch.nama}). Mau perbaiki otomatis?`,
        suggestedKode: check.suggestedMatch.kode,
        suggestedNama: check.suggestedMatch.nama,
        suggestedKib: mapKodeToKib(check.suggestedMatch.kode) || check.suggestedMatch.kib,
      });
      return;
    }

    finalizeSave(form, effectiveKib);
  };

  const priceFieldName = effectiveKib === 'F' ? 'nilaiKontrak' : 'harga';
  const currentTotalPrice = Number(form[priceFieldName] ?? form.harga ?? form.nilaiKontrak ?? 0);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-lg shadow-xl w-full max-w-4xl max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              {editingItem ? 'Edit Data Barang' : 'Tambah Barang Baru'} —{' '}
              {KIB_METADATA[effectiveKib].buttonLabel}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Kode Barang, Nama Barang, dan KIB otomatis tersanding dengan Permendagri 108/2016.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-md"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
          <KodeBarangCombobox
            kibType={effectiveKib}
            masterCodes={masterCodes}
            kodeBarang={form.kodeBarang || ''}
            namaBarang={form.namaBarang || ''}
            duplicateCount={duplicateCount}
            namaLabel={
              effectiveKib === 'A'
                ? 'Jenis Barang / Nama Barang'
                : 'Nama Barang / Uraian'
            }
            onSelectPair={(kode, nama, mappedKib) => {
              setValidationError(null);
              setMismatchWarning(null);
              setForm((prev) => {
                const itemsInMapped = allKibData[mappedKib] || [];
                const nextReg = !editingItem
                  ? getNextRegisterForKode(itemsInMapped, kode)
                  : prev.nomorRegister;
                return {
                  ...prev,
                  kodeBarang: kode,
                  namaBarang: nama,
                  nomorRegister: nextReg,
                };
              });
            }}
            onChangeKodeRaw={(kode) => updateField('kodeBarang', kode)}
            onChangeNamaRaw={(nama) => updateField('namaBarang', nama)}
          />

          {effectiveKib !== kibType && !editingItem && (
            <div className="text-xs bg-slate-100 border border-slate-300 text-slate-800 px-3 py-2 rounded-md">
              Berdasarkan awalan kode <strong>{form.kodeBarang}</strong>, barang ini otomatis
              dipetakan dan akan disimpan ke <strong>{KIB_METADATA[effectiveKib].buttonLabel}</strong>.
            </div>
          )}

          {/* Shared Top Row: No Urut & Nomor Register */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                No Urut
              </label>
              <input
                type="number"
                min={1}
                value={form.noUrut ?? 1}
                onChange={(e) => updateField('noUrut', Number(e.target.value) || 1)}
                className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor Register (Otomatis per Kode)
              </label>
              <input
                type="text"
                value={form.nomorRegister || ''}
                onChange={(e) => updateField('nomorRegister', e.target.value)}
                placeholder="0001"
                className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>

            {effectiveKib === 'A' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tahun Pengadaan
                </label>
                <input
                  type="text"
                  value={form.tahunPengadaan || ''}
                  onChange={(e) => updateField('tahunPengadaan', e.target.value)}
                  placeholder="2025"
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
            )}

            {effectiveKib === 'B' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tahun Pembelian
                </label>
                <input
                  type="text"
                  value={form.tahunPembelian || ''}
                  onChange={(e) => updateField('tahunPembelian', e.target.value)}
                  placeholder="2025"
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
            )}

            {effectiveKib === 'C' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kondisi Bangunan
                </label>
                <select
                  value={form.kondisiBangunan || 'B'}
                  onChange={(e) => updateField('kondisiBangunan', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md bg-white"
                >
                  <option value="B">B (Baik)</option>
                  <option value="KB">KB (Kurang Baik)</option>
                  <option value="RB">RB (Rusak Berat)</option>
                </select>
              </div>
            )}

            {effectiveKib === 'D' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kondisi (B / KB / RB)
                </label>
                <select
                  value={form.kondisi || 'B'}
                  onChange={(e) => updateField('kondisi', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md bg-white"
                >
                  <option value="B">B (Baik)</option>
                  <option value="KB">KB (Kurang Baik)</option>
                  <option value="RB">RB (Rusak Berat)</option>
                </select>
              </div>
            )}

            {effectiveKib === 'E' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tahun Cetak / Pembelian
                </label>
                <input
                  type="text"
                  value={form.tahunCetakPembelian || ''}
                  onChange={(e) => updateField('tahunCetakPembelian', e.target.value)}
                  placeholder="2025"
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
            )}

            {effectiveKib === 'F' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bangunan (P / SP / D)
                </label>
                <select
                  value={form.bangunan || 'P'}
                  onChange={(e) => updateField('bangunan', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md bg-white"
                >
                  <option value="P">P (Permanen)</option>
                  <option value="SP">SP (Semi Permanen)</option>
                  <option value="D">D (Darurat)</option>
                </select>
              </div>
            )}
          </div>

          {/* KIB A Specific Fields */}
          {effectiveKib === 'A' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Luas (m2)
                </label>
                <input
                  type="number"
                  step="any"
                  value={form.luas ?? 0}
                  onChange={(e) => updateField('luas', parseNumeric(e.target.value))}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Letak / Alamat
                </label>
                <input
                  type="text"
                  value={form.letakAlamat || ''}
                  onChange={(e) => updateField('letakAlamat', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Tanah - Hak
                </label>
                <input
                  type="text"
                  value={form.statusHak || ''}
                  onChange={(e) => updateField('statusHak', e.target.value)}
                  placeholder="Hak Pakai / Hak Milik"
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Tanah - Sertifikat Tanggal
                </label>
                <input
                  type="date"
                  value={form.sertifikatTanggal || ''}
                  onChange={(e) => updateField('sertifikatTanggal', e.target.value)}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Tanah - Sertifikat Nomor
                </label>
                <input
                  type="text"
                  value={form.sertifikatNomor || ''}
                  onChange={(e) => updateField('sertifikatNomor', e.target.value)}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Penggunaan
                </label>
                <input
                  type="text"
                  value={form.penggunaan || ''}
                  onChange={(e) => updateField('penggunaan', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Asal Usul
                </label>
                <input
                  type="text"
                  list="asal-usul-list"
                  value={form.asalUsul || ''}
                  onChange={(e) => updateField('asalUsul', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
            </div>
          )}

          {/* KIB B Specific Fields */}
          {effectiveKib === 'B' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Merek / Tipe
                </label>
                <input
                  type="text"
                  value={form.merekTipe || ''}
                  onChange={(e) => updateField('merekTipe', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ukuran / CC
                </label>
                <input
                  type="text"
                  value={form.ukuranCC || ''}
                  onChange={(e) => updateField('ukuranCC', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bahan
                </label>
                <input
                  type="text"
                  value={form.bahan || ''}
                  onChange={(e) => updateField('bahan', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor Pabrik
                </label>
                <input
                  type="text"
                  value={form.nomorPabrik || ''}
                  onChange={(e) => updateField('nomorPabrik', e.target.value)}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor Rangka
                </label>
                <input
                  type="text"
                  value={form.nomorRangka || ''}
                  onChange={(e) => updateField('nomorRangka', e.target.value)}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor Mesin
                </label>
                <input
                  type="text"
                  value={form.nomorMesin || ''}
                  onChange={(e) => updateField('nomorMesin', e.target.value)}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor Polisi
                </label>
                <input
                  type="text"
                  value={form.nomorPolisi || ''}
                  onChange={(e) => updateField('nomorPolisi', e.target.value)}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor BPKB
                </label>
                <input
                  type="text"
                  value={form.nomorBpkb || ''}
                  onChange={(e) => updateField('nomorBpkb', e.target.value)}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Asal Usul
                </label>
                <input
                  type="text"
                  list="asal-usul-list"
                  value={form.asalUsul || ''}
                  onChange={(e) => updateField('asalUsul', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kondisi Barang
                </label>
                <select
                  value={form.kondisi || 'B'}
                  onChange={(e) => updateField('kondisi', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md bg-white"
                >
                  <option value="B">B (Baik)</option>
                  <option value="KB">KB (Kurang Baik)</option>
                  <option value="RB">RB (Rusak Berat)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Lokasi / Ruangan
                </label>
                <input
                  type="text"
                  value={form.ruangan || ''}
                  onChange={(e) => updateField('ruangan', e.target.value)}
                  placeholder="Contoh: Lab Komputer 1"
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
            </div>
          )}

          {/* KIB C Specific Fields */}
          {effectiveKib === 'C' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Konstruksi - Bertingkat / Tidak
                </label>
                <select
                  value={form.konstruksiBertingkat || 'Tidak'}
                  onChange={(e) => updateField('konstruksiBertingkat', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md bg-white"
                >
                  <option value="Tidak">Tidak</option>
                  <option value="Bertingkat">Bertingkat</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Konstruksi - Beton / Tidak
                </label>
                <select
                  value={form.konstruksiBeton || 'Beton'}
                  onChange={(e) => updateField('konstruksiBeton', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md bg-white"
                >
                  <option value="Beton">Beton</option>
                  <option value="Tidak">Tidak</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Luas Lantai (m2)
                </label>
                <input
                  type="number"
                  step="any"
                  value={form.luasLantai ?? 0}
                  onChange={(e) => updateField('luasLantai', parseNumeric(e.target.value))}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Letak / Lokasi Alamat
                </label>
                <input
                  type="text"
                  value={form.letakAlamat || ''}
                  onChange={(e) => updateField('letakAlamat', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dokumen Gedung - Tanggal
                </label>
                <input
                  type="date"
                  value={form.dokumenTanggal || ''}
                  onChange={(e) => updateField('dokumenTanggal', e.target.value)}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dokumen Gedung - Nomor
                </label>
                <input
                  type="text"
                  value={form.dokumenNomor || ''}
                  onChange={(e) => updateField('dokumenNomor', e.target.value)}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Luas Tanah (m2)
                </label>
                <input
                  type="number"
                  step="any"
                  value={form.luasTanah ?? 0}
                  onChange={(e) => updateField('luasTanah', parseNumeric(e.target.value))}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Tanah
                </label>
                <input
                  type="text"
                  value={form.statusTanah || ''}
                  onChange={(e) => updateField('statusTanah', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor Kode Tanah
                </label>
                <input
                  type="text"
                  value={form.nomorKodeTanah || ''}
                  onChange={(e) => updateField('nomorKodeTanah', e.target.value)}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Asal Usul
                </label>
                <input
                  type="text"
                  list="asal-usul-list"
                  value={form.asalUsul || ''}
                  onChange={(e) => updateField('asalUsul', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
            </div>
          )}

          {/* KIB D Specific Fields */}
          {effectiveKib === 'D' && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Konstruksi
                </label>
                <input
                  type="text"
                  value={form.konstruksi || ''}
                  onChange={(e) => updateField('konstruksi', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Panjang (km)
                </label>
                <input
                  type="number"
                  step="any"
                  value={form.panjang ?? 0}
                  onChange={(e) => updateField('panjang', parseNumeric(e.target.value))}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Lebar (m)
                </label>
                <input
                  type="number"
                  step="any"
                  value={form.lebar ?? 0}
                  onChange={(e) => updateField('lebar', parseNumeric(e.target.value))}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Luas (m2)
                </label>
                <input
                  type="number"
                  step="any"
                  value={form.luas ?? 0}
                  onChange={(e) => updateField('luas', parseNumeric(e.target.value))}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Letak / Lokasi
                </label>
                <input
                  type="text"
                  value={form.letakLokasi || ''}
                  onChange={(e) => updateField('letakLokasi', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dokumen - Tanggal
                </label>
                <input
                  type="date"
                  value={form.dokumenTanggal || ''}
                  onChange={(e) => updateField('dokumenTanggal', e.target.value)}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dokumen - Nomor
                </label>
                <input
                  type="text"
                  value={form.dokumenNomor || ''}
                  onChange={(e) => updateField('dokumenNomor', e.target.value)}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Tanah
                </label>
                <input
                  type="text"
                  value={form.statusTanah || ''}
                  onChange={(e) => updateField('statusTanah', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor Kode Tanah
                </label>
                <input
                  type="text"
                  value={form.nomorKodeTanah || ''}
                  onChange={(e) => updateField('nomorKodeTanah', e.target.value)}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Asal Usul
                </label>
                <input
                  type="text"
                  list="asal-usul-list"
                  value={form.asalUsul || ''}
                  onChange={(e) => updateField('asalUsul', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
            </div>
          )}

          {/* KIB E Specific Fields */}
          {effectiveKib === 'E' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Buku - Judul / Pencipta
                </label>
                <input
                  type="text"
                  value={form.bukuJudulPencipta || ''}
                  onChange={(e) => updateField('bukuJudulPencipta', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Buku - Spesifikasi
                </label>
                <input
                  type="text"
                  value={form.bukuSpesifikasi || ''}
                  onChange={(e) => updateField('bukuSpesifikasi', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kesenian - Asal Daerah
                </label>
                <input
                  type="text"
                  value={form.kesenianAsalDaerah || ''}
                  onChange={(e) => updateField('kesenianAsalDaerah', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kesenian - Pencipta
                </label>
                <input
                  type="text"
                  value={form.kesenianPencipta || ''}
                  onChange={(e) => updateField('kesenianPencipta', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kesenian - Bahan
                </label>
                <input
                  type="text"
                  value={form.kesenianBahan || ''}
                  onChange={(e) => updateField('kesenianBahan', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hewan - Jenis
                </label>
                <input
                  type="text"
                  value={form.hewanJenis || ''}
                  onChange={(e) => updateField('hewanJenis', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hewan - Ukuran
                </label>
                <input
                  type="text"
                  value={form.hewanUkuran || ''}
                  onChange={(e) => updateField('hewanUkuran', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Asal Usul
                </label>
                <input
                  type="text"
                  list="asal-usul-list"
                  value={form.asalUsul || ''}
                  onChange={(e) => updateField('asalUsul', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kondisi
                </label>
                <select
                  value={form.kondisi || 'B'}
                  onChange={(e) => updateField('kondisi', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md bg-white"
                >
                  <option value="B">B (Baik)</option>
                  <option value="KB">KB (Kurang Baik)</option>
                  <option value="RB">RB (Rusak Berat)</option>
                </select>
              </div>
            </div>
          )}

          {/* KIB F Specific Fields */}
          {effectiveKib === 'F' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tgl Mulai
                </label>
                <input
                  type="date"
                  value={form.tanggalMulai || ''}
                  onChange={(e) => updateField('tanggalMulai', e.target.value)}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Konstruksi - Bertingkat / Tidak
                </label>
                <select
                  value={form.konstruksiBertingkat || 'Tidak'}
                  onChange={(e) => updateField('konstruksiBertingkat', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md bg-white"
                >
                  <option value="Tidak">Tidak</option>
                  <option value="Bertingkat">Bertingkat</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Konstruksi - Beton / Tidak
                </label>
                <select
                  value={form.konstruksiBeton || 'Beton'}
                  onChange={(e) => updateField('konstruksiBeton', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md bg-white"
                >
                  <option value="Beton">Beton</option>
                  <option value="Tidak">Tidak</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Luas (m2)
                </label>
                <input
                  type="number"
                  step="any"
                  value={form.luas ?? 0}
                  onChange={(e) => updateField('luas', parseNumeric(e.target.value))}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Letak / Lokasi Alamat
                </label>
                <input
                  type="text"
                  value={form.letakAlamat || ''}
                  onChange={(e) => updateField('letakAlamat', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dokumen - Tanggal
                </label>
                <input
                  type="date"
                  value={form.dokumenTanggal || ''}
                  onChange={(e) => updateField('dokumenTanggal', e.target.value)}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Dokumen - Nomor
                </label>
                <input
                  type="text"
                  value={form.dokumenNomor || ''}
                  onChange={(e) => updateField('dokumenNomor', e.target.value)}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Tanah
                </label>
                <input
                  type="text"
                  value={form.statusTanah || ''}
                  onChange={(e) => updateField('statusTanah', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor Kode Tanah
                </label>
                <input
                  type="text"
                  value={form.nomorKodeTanah || ''}
                  onChange={(e) => updateField('nomorKodeTanah', e.target.value)}
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Asal Usul Pembiayaan
                </label>
                <input
                  type="text"
                  list="asal-usul-list"
                  value={form.asalUsulPembiayaan || ''}
                  onChange={(e) => updateField('asalUsulPembiayaan', e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
            </div>
          )}

          {/* Harga & Jumlah Calculation Section */}
          <div className="pt-3 border-t border-slate-200 bg-slate-50/70 p-3.5 rounded-md space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 text-teal-700" />
                {effectiveKib === 'F' ? 'Nilai Kontrak (Rp)' : 'Harga & Jumlah Barang'}
              </span>
              {(effectiveKib === 'B' || effectiveKib === 'E') && (
                <span className="text-[11px] text-slate-500">
                  Isi Jumlah &amp; Harga Satuan untuk menghitung Total otomatis (Harga Satuan &times; Jumlah)
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(effectiveKib === 'B' || effectiveKib === 'E') && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Jumlah {effectiveKib === 'E' ? '(Kolom Jumlah)' : '(Unit)'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={form.jumlah ?? 1}
                      onChange={(e) => updateField('jumlah', Math.max(1, Number(e.target.value) || 1))}
                      className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Harga Satuan (Rp)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={form.hargaSatuan ? String(form.hargaSatuan) : ''}
                      onChange={(e) => handlePriceRawChange('hargaSatuan', e.target.value)}
                      placeholder="Ketik angka saja, mis. 1500000"
                      className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md bg-white"
                    />
                  </div>
                </>
              )}

              <div className={effectiveKib === 'B' || effectiveKib === 'E' ? '' : 'sm:col-span-2'}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {effectiveKib === 'F' ? 'Nilai Kontrak (Rp)' : 'Harga Total (Rp)'}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={currentTotalPrice ? String(currentTotalPrice) : ''}
                  onChange={(e) => handlePriceRawChange(priceFieldName, e.target.value)}
                  placeholder="Ketik angka saja, mis. 1500000"
                  className="w-full font-mono-tabular text-sm font-semibold px-3 py-2 border border-slate-300 rounded-md bg-white"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs pt-1 border-t border-slate-200/80">
              <span className="font-mono-tabular font-bold text-slate-900">
                Tampilan Resmi: {formatRupiah(currentTotalPrice)}
              </span>
              <span className="italic text-slate-600">
                {terbilangRupiah(currentTotalPrice)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Keterangan
            </label>
            <textarea
              rows={2}
              value={form.keterangan || ''}
              onChange={(e) => updateField('keterangan', e.target.value)}
              placeholder="Catatan kondisi, lokasi ruangan, atau informasi tambahan aset..."
              className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>

          <datalist id="asal-usul-list">
            {ASAL_USUL_OPTIONS.map((opt) => (
              <option key={opt} value={opt} />
            ))}
          </datalist>

          {/* Validation Error Banner (Block Save if Code Not Found) */}
          {validationError && (
            <div className="flex items-start gap-2 px-3.5 py-2.5 bg-red-50 border border-red-300 rounded-md text-xs text-red-900">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span className="font-semibold">{validationError}</span>
            </div>
          )}

          {/* Mismatch Warning Dialog (YA, PERBAIKI OTOMATIS / TETAP SIMPAN) */}
          {mismatchWarning && (
            <div className="bg-amber-50 border border-amber-300 rounded-md p-3.5 space-y-2.5">
              <div className="flex items-start gap-2 text-xs text-amber-950">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span className="font-medium">{mismatchWarning.message}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const fixed = {
                      ...form,
                      kodeBarang: mismatchWarning.suggestedKode,
                      namaBarang: mismatchWarning.suggestedNama,
                    };
                    setForm(fixed);
                    setMismatchWarning(null);
                    finalizeSave(fixed, mismatchWarning.suggestedKib);
                  }}
                  className="px-3.5 py-1.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded cursor-pointer"
                >
                  YA, PERBAIKI OTOMATIS
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMismatchWarning(null);
                    finalizeSave(form, effectiveKib);
                  }}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded cursor-pointer"
                >
                  TETAP SIMPAN
                </button>
              </div>
            </div>
          )}

          {/* Footer info & actions */}
          <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="text-[11px] text-slate-500">
              Tersanding dengan Permendagri 108/2016 - Total{' '}
              <strong className="font-mono-tabular text-slate-700">
                {permendagriMeta.totalCodes.toLocaleString('id-ID')}
              </strong>{' '}
              Kode - Terakhir update: <strong>{permendagriMeta.lastUpdated}</strong>
            </div>
            <div className="flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md whitespace-nowrap cursor-pointer"
              >
                {editingItem ? 'Simpan Perubahan' : 'Simpan Barang'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
