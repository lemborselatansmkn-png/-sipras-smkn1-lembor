import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Link2, Search } from 'lucide-react';
import { KIB_METADATA, KibType, PermendagriCode } from '../types/bmd';
import {
  mapKodeToKib,
  normalizeSearchText,
  smartSearchPermendagri,
} from '../utils/permendagriMatcher';

interface KodeBarangComboboxProps {
  kibType: KibType;
  masterCodes: PermendagriCode[];
  kodeBarang: string;
  namaBarang: string;
  duplicateCount?: number;
  onSelectPair: (kode: string, nama: string, mappedKib: KibType) => void;
  onChangeKodeRaw: (kode: string) => void;
  onChangeNamaRaw: (nama: string) => void;
  namaLabel?: string;
}

export const KodeBarangCombobox: React.FC<KodeBarangComboboxProps> = ({
  kibType,
  masterCodes,
  kodeBarang,
  namaBarang,
  duplicateCount = 0,
  onSelectPair,
  onChangeKodeRaw,
  onChangeNamaRaw,
  namaLabel = 'Nama Barang / Uraian',
}) => {
  const [activeDropdown, setActiveDropdown] = useState<'kode' | 'nama' | null>(null);
  const [searchAllKib, setSearchAllKib] = useState(true);

  const detectedKib: KibType = mapKodeToKib(kodeBarang) || kibType;

  const suggestions = useMemo(() => {
    const query = activeDropdown === 'kode' ? kodeBarang : namaBarang;
    return smartSearchPermendagri(masterCodes, query, {
      kibFilter: searchAllKib ? 'ALL' : kibType,
      limit: 40,
    });
  }, [masterCodes, kodeBarang, namaBarang, activeDropdown, searchAllKib, kibType]);

  const notFoundState = useMemo(() => {
    const k = kodeBarang.trim();
    const n = namaBarang.trim();
    if (!k && !n) return null;

    if (activeDropdown === 'kode' && k.length >= 3) {
      const hasMatch = smartSearchPermendagri(masterCodes, k, { limit: 1 }).length > 0;
      if (!hasMatch) {
        return {
          message:
            'Kode / Nama tidak ditemukan di Permendagri 108/2016. Cek lagi atau pilih yang paling mirip.',
          similar: smartSearchPermendagri(masterCodes, n || k.slice(0, 5), {
            kibFilter: kibType,
            limit: 5,
          }),
        };
      }
    }

    if (activeDropdown === 'nama' && n.length >= 2) {
      const hasMatch = smartSearchPermendagri(masterCodes, n, { limit: 1 }).length > 0;
      if (!hasMatch) {
        return {
          message:
            'Kode / Nama tidak ditemukan di Permendagri 108/2016. Cek lagi atau pilih yang paling mirip.',
          similar: masterCodes.filter((c) => c.kib === kibType).slice(0, 5),
        };
      }
    }

    return null;
  }, [activeDropdown, kodeBarang, namaBarang, masterCodes, kibType]);

  const exactPair = useMemo(() => {
    const k = kodeBarang.trim().toLowerCase();
    const n = normalizeSearchText(namaBarang);
    if (!k || !n) return null;
    return masterCodes.find(
      (c) => c.kode.toLowerCase() === k && normalizeSearchText(c.nama) === n
    );
  }, [masterCodes, kodeBarang, namaBarang]);

  const handleKodeChange = (val: string) => {
    onChangeKodeRaw(val);
    setActiveDropdown('kode');
    const exact = masterCodes.find(
      (c) => c.kode.toLowerCase() === val.trim().toLowerCase()
    );
    if (exact) {
      onSelectPair(exact.kode, exact.nama, mapKodeToKib(exact.kode) || exact.kib);
    }
  };

  const handleNamaChange = (val: string) => {
    onChangeNamaRaw(val);
    setActiveDropdown('nama');
    const norm = normalizeSearchText(val);
    const exact = masterCodes.find((c) => normalizeSearchText(c.nama) === norm);
    if (exact) {
      onSelectPair(exact.kode, exact.nama, mapKodeToKib(exact.kode) || exact.kib);
    }
  };

  const handlePickItem = (item: PermendagriCode) => {
    const mapped = mapKodeToKib(item.kode) || item.kib;
    onSelectPair(item.kode, item.nama, mapped);
    setActiveDropdown(null);
  };

  return (
    <div className="relative space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-teal-900 bg-teal-50/80 border border-teal-200 px-3 py-1.5 rounded-md">
        <span className="flex items-center gap-1.5 font-medium">
          <Link2 className="w-3.5 h-3.5 shrink-0 text-teal-700" />
          Sanding 2 Arah Permendagri 108/2016 (Pilih Kode &harr; Nama &amp; KIB Otomatis)
        </span>
        <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={searchAllKib}
            onChange={(e) => setSearchAllKib(e.target.checked)}
            className="rounded border-teal-400 text-teal-700"
          />
          Cari di semua KIB (A–F)
        </label>
      </div>

      {/* 3 Columns Side-by-Side: Kode Barang | Nama Barang / Uraian | KIB */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-4">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Kode Barang <span className="text-red-600">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              required
              value={kodeBarang}
              onChange={(e) => handleKodeChange(e.target.value)}
              onFocus={() => setActiveDropdown('kode')}
              placeholder="Ketik 1.3.2.05..."
              className="w-full font-mono-tabular text-sm px-3 py-2 pr-8 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <Search className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
          </div>
        </div>

        <div className="md:col-span-5">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {namaLabel} <span className="text-red-600">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              required
              value={namaBarang}
              onChange={(e) => handleNamaChange(e.target.value)}
              onFocus={() => setActiveDropdown('nama')}
              placeholder="Ketik Meja, Kursi, Komputer..."
              className="w-full text-sm px-3 py-2 pr-8 border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <Search className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
          </div>
        </div>

        <div className="md:col-span-3">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            KIB (Otomatis)
          </label>
          <div className="px-3 py-2 border border-slate-200 bg-slate-100 rounded-md text-xs font-bold text-slate-900 truncate h-[38px] flex items-center">
            {KIB_METADATA[detectedKib].buttonLabel}
          </div>
        </div>
      </div>

      {/* Sync / Duplicate / Not Found Status Messages */}
      {exactPair && (
        <div className="flex items-center gap-1.5 text-xs text-emerald-800">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          <span>
            Tersanding valid dengan Permendagri 108/2016 ({exactPair.kode} — {exactPair.nama}).
          </span>
        </div>
      )}

      {duplicateCount > 0 && (
        <div className="flex items-center gap-1.5 text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-md">
          <Info className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <span>
            Kode <strong>{kodeBarang}</strong> sudah dipakai oleh {duplicateCount} barang lain. Anda
            tetap boleh menyimpan karena 1 kode dapat digunakan untuk banyak barang (Nomor Register
            dibuat otomatis berurutan).
          </span>
        </div>
      )}

      {notFoundState && (
        <div className="bg-red-50 border border-red-200 rounded-md p-2.5 text-xs text-red-800 space-y-1.5">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{notFoundState.message}</span>
          </div>
          {notFoundState.similar.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="text-[11px] text-red-700">Pilih yang mirip:</span>
              {notFoundState.similar.map((sim) => (
                <button
                  key={sim.kode}
                  type="button"
                  onClick={() => handlePickItem(sim)}
                  className="text-[11px] px-2 py-0.5 bg-white border border-red-300 hover:bg-red-100 rounded font-medium text-slate-900"
                >
                  {sim.kode} · {sim.nama}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Searchable Dropdown */}
      {activeDropdown && suggestions.length > 0 && (
        <div className="relative z-40">
          <div className="absolute left-0 right-0 top-0 bg-white border border-slate-300 rounded-md shadow-xl max-h-60 overflow-y-auto divide-y divide-slate-100">
            <div className="sticky top-0 flex items-center justify-between px-3 py-1.5 bg-slate-100 text-[11px] font-semibold text-slate-600 border-b border-slate-200">
              <span>
                Hasil Pencarian Pintar Permendagri 108/2016 ({suggestions.length} ditampilkan)
              </span>
              <button
                type="button"
                onClick={() => setActiveDropdown(null)}
                className="text-slate-700 hover:text-slate-900 underline cursor-pointer"
              >
                Tutup
              </button>
            </div>
            {suggestions.map((s) => {
              const mapped = mapKodeToKib(s.kode) || s.kib;
              return (
                <button
                  key={s.kode}
                  type="button"
                  onClick={() => handlePickItem(s)}
                  className="w-full text-left px-3 py-2 hover:bg-teal-50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-medium text-slate-900 truncate">
                      {s.nama}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{s.kelompok}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-tabular text-xs font-bold text-teal-800">
                      {s.kode}
                    </div>
                    <div className="text-[10px] font-semibold text-slate-500">KIB {mapped}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
