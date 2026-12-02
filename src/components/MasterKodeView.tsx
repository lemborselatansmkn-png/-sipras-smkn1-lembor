import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { KIB_METADATA, KibType, PermendagriCode, PermendagriMeta } from '../types/bmd';
import {
  exportMasterKodeToExcel,
  importPermendagriExcel,
  mapKodeToKib,
  smartSearchPermendagri,
} from '../utils/permendagriMatcher';

interface MasterKodeViewProps {
  codes: PermendagriCode[];
  permendagriMeta: PermendagriMeta;
  onAddCode: (code: PermendagriCode) => void;
  onUpdateCode: (oldKode: string, updated: PermendagriCode) => void;
  onDeleteCode: (kode: string) => void;
  onReplaceAllCodes: (codes: PermendagriCode[], fileName: string) => void;
}

const PAGE_SIZE = 100;

export const MasterKodeView: React.FC<MasterKodeViewProps> = ({
  codes,
  permendagriMeta,
  onAddCode,
  onUpdateCode,
  onDeleteCode,
  onReplaceAllCodes,
}) => {
  const [filterKib, setFilterKib] = useState<'ALL' | KibType>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingKode, setEditingKode] = useState<string | null>(null);
  const [form, setForm] = useState<PermendagriCode>({
    kode: '',
    nama: '',
    kib: 'B',
    kelompok: '',
  });
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    if (!search.trim()) {
      return filterKib === 'ALL' ? codes : codes.filter((c) => c.kib === filterKib);
    }
    return smartSearchPermendagri(codes, search, {
      kibFilter: filterKib,
      limit: 500,
    });
  }, [codes, filterKib, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const openAdd = () => {
    setEditingKode(null);
    setForm({
      kode: '',
      nama: '',
      kib: filterKib === 'ALL' ? 'B' : filterKib,
      kelompok: '',
    });
    setModalOpen(true);
  };

  const openEdit = (item: PermendagriCode) => {
    setEditingKode(item.kode);
    setForm({ ...item });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.kode.trim() || !form.nama.trim()) return;
    const mapped = mapKodeToKib(form.kode) || form.kib;
    const payload = { ...form, kib: mapped };
    if (editingKode) {
      onUpdateCode(editingKode, payload);
    } else {
      onAddCode(payload);
    }
    setModalOpen(false);
  };

  const handleUploadPermendagri = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const res = await importPermendagriExcel(file);
      onReplaceAllCodes(res.codes, file.name);
      setPage(1);
      setNotice({
        type: 'success',
        text: `Berhasil mengimpor ${res.codes.length.toLocaleString(
          'id-ID'
        )} kode Permendagri dari sheet "${res.sheetUsed}" (${file.name}). Data lama diganti tanpa duplikasi.`,
      });
    } catch (err: any) {
      setNotice({
        type: 'error',
        text: err?.message || 'Gagal membaca file Excel Permendagri.',
      });
    }
  };

  return (
    <div className="space-y-5">
      <section className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Master Kode Barang — Permendagri 108/2016
            </h2>
            <p className="text-xs text-slate-500">
              Tersanding dengan Permendagri 108/2016 - Total{' '}
              <strong className="font-mono-tabular text-slate-800">
                {permendagriMeta.totalCodes.toLocaleString('id-ID')}
              </strong>{' '}
              Kode - Terakhir update: <strong>{permendagriMeta.lastUpdated}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleUploadPermendagri}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-teal-700" />
              UPLOAD ULANG FILE PERMENDAGRI
            </button>
            <button
              type="button"
              onClick={() => exportMasterKodeToExcel(codes)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              DOWNLOAD MASTER KODE
            </button>
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Kode Manual
            </button>
          </div>
        </div>

        {notice && (
          <div
            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-md border text-xs ${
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
            <button type="button" onClick={() => setNotice(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari pintar: mis. '1.3.2.05', 'mejaKerja', 'kursi siswa', 'komputer'..."
              className="w-full text-sm pl-9 pr-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-md">
            {(['ALL', 'A', 'B', 'C', 'D', 'E', 'F'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setFilterKib(k);
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  filterKib === k
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {k === 'ALL' ? 'Semua' : `KIB ${k}`}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>
            Menampilkan{' '}
            <strong className="font-mono-tabular text-slate-900">
              {pageItems.length}
            </strong>{' '}
            dari{' '}
            <strong className="font-mono-tabular text-slate-900">
              {filtered.length.toLocaleString('id-ID')}
            </strong>{' '}
            kode cocok (Halaman {safePage} / {totalPages})
          </span>
          {totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 bg-white rounded disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Sebelumnya
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 bg-white rounded disabled:opacity-40 cursor-pointer"
              >
                Berikutnya
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-xs font-bold text-slate-700">
                <th className="px-4 py-2.5 w-16 text-center">No</th>
                <th className="px-4 py-2.5 w-48">Kode Barang</th>
                <th className="px-4 py-2.5">Nama Barang / Uraian</th>
                <th className="px-4 py-2.5 w-24">KIB</th>
                <th className="px-4 py-2.5">Kelompok</th>
                <th className="px-4 py-2.5 w-24 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {pageItems.map((c, idx) => (
                <tr key={c.kode} className="hover:bg-slate-50">
                  <td className="px-4 py-2 text-center font-mono-tabular text-slate-500">
                    {(safePage - 1) * PAGE_SIZE + idx + 1}
                  </td>
                  <td className="px-4 py-2 font-mono-tabular font-semibold text-slate-900">
                    {c.kode}
                  </td>
                  <td className="px-4 py-2 font-medium text-slate-900">{c.nama}</td>
                  <td className="px-4 py-2 font-semibold text-teal-800">KIB {c.kib}</td>
                  <td className="px-4 py-2 text-slate-600">{c.kelompok}</td>
                  <td className="px-4 py-2 text-center whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded"
                        title="Edit kode"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCode(c.kode)}
                        className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded"
                        title="Hapus kode"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {pageItems.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Kode / Nama tidak ditemukan di Permendagri 108/2016.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg shadow-xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                {editingKode ? 'Edit Kode Barang' : 'Tambah Kode Barang Permendagri 108'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kode Barang
                </label>
                <input
                  type="text"
                  required
                  value={form.kode}
                  onChange={(e) => {
                    const kode = e.target.value;
                    const mapped = mapKodeToKib(kode);
                    setForm({ ...form, kode, kib: mapped || form.kib });
                  }}
                  placeholder="Contoh: 1.3.2.05.01.04.005"
                  className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Golongan KIB (Otomatis dari awalan kode)
                </label>
                <select
                  value={form.kib}
                  onChange={(e) => setForm({ ...form, kib: e.target.value as KibType })}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md bg-white"
                >
                  {(['A', 'B', 'C', 'D', 'E', 'F'] as KibType[]).map((k) => (
                    <option key={k} value={k}>
                      {KIB_METADATA[k].buttonLabel} ({KIB_METADATA[k].golonganKode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Uraian / Nama Barang
                </label>
                <input
                  type="text"
                  required
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  placeholder="Contoh: Meja Kerja"
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kelompok
                </label>
                <input
                  type="text"
                  value={form.kelompok}
                  onChange={(e) => setForm({ ...form, kelompok: e.target.value })}
                  placeholder="Contoh: Meubelair Kantor"
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md"
                >
                  Simpan Kode
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
