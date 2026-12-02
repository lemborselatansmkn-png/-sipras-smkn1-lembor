import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Image as ImageIcon,
  Layers,
  Palette,
  RotateCcw,
  Save,
  Upload,
} from 'lucide-react';
import {
  PermendagriCode,
  PermendagriMeta,
  SchoolProfile,
  ThemeKey,
} from '../types/bmd';
import { OfficialKopSurat } from './OfficialKopSurat';
import {
  exportMasterKodeToExcel,
  importPermendagriExcel,
} from '../utils/permendagriMatcher';
import { THEME_CONFIGS } from '../utils/themeConfig';

interface SchoolProfileViewProps {
  profile: SchoolProfile;
  masterCodes: PermendagriCode[];
  permendagriMeta: PermendagriMeta;
  focusSection?: 'appearance' | null;
  onClearFocusSection?: () => void;
  onSaveProfile: (updated: SchoolProfile) => void;
  onReplaceMasterCodes: (codes: PermendagriCode[], fileName: string) => void;
  onOpenMasterKodePage: () => void;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.readAsDataURL(file);
  });
}

export const SchoolProfileView: React.FC<SchoolProfileViewProps> = ({
  profile,
  masterCodes,
  permendagriMeta,
  focusSection,
  onClearFocusSection,
  onSaveProfile,
  onReplaceMasterCodes,
  onOpenMasterKodePage,
}) => {
  const [form, setForm] = useState<SchoolProfile>({ ...profile });
  const [savedNotice, setSavedNotice] = useState(false);
  const [masterNotice, setMasterNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const leftLogoInputRef = useRef<HTMLInputElement | null>(null);
  const rightLogoInputRef = useRef<HTMLInputElement | null>(null);
  const fullKopInputRef = useRef<HTMLInputElement | null>(null);
  const permendagriFileRef = useRef<HTMLInputElement | null>(null);
  const loginBgInputRef = useRef<HTMLInputElement | null>(null);
  const dashboardBgInputRef = useRef<HTMLInputElement | null>(null);
  const appearanceSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (focusSection === 'appearance' && appearanceSectionRef.current) {
      appearanceSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      onClearFocusSection?.();
    }
  }, [focusSection, onClearFocusSection]);

  const handleUploadPermendagri = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const res = await importPermendagriExcel(file);
      onReplaceMasterCodes(res.codes, file.name);
      setMasterNotice({
        type: 'success',
        text: `Berhasil mengimpor ${res.codes.length.toLocaleString(
          'id-ID'
        )} kode Permendagri dari "${file.name}" (sheet "${res.sheetUsed}").`,
      });
    } catch (err: any) {
      setMasterNotice({
        type: 'error',
        text: err?.message || 'Gagal mengimpor file Master Kode Permendagri.',
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({ ...form, pengurusBarangJabatanTambahan: '' });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3500);
  };

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field:
      | 'logoKiriDataUrl'
      | 'logoKananDataUrl'
      | 'kopCustomImageDataUrl'
      | 'loginBgImageDataUrl'
      | 'dashboardBgImageDataUrl'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const updated: SchoolProfile = {
        ...form,
        [field]: dataUrl,
        ...(field === 'kopCustomImageDataUrl' ? { useCustomKopImage: true } : {}),
      };
      setForm(updated);
      onSaveProfile(updated);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch {
      // Ignore read errors
    }
  };

  const handleSelectTheme = (themeKey: ThemeKey) => {
    const updated: SchoolProfile = { ...form, themeColor: themeKey };
    setForm(updated);
    onSaveProfile(updated);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const toggleShowKop = () => {
    const updated = { ...form, showKopInReports: !(form.showKopInReports !== false) };
    setForm(updated);
    onSaveProfile(updated);
  };

  const isKopOn = form.showKopInReports !== false;

  return (
    <div className="max-w-5xl space-y-5">
      <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Pengaturan &rsaquo; Profil Sekolah &amp; Kop Surat Resmi
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Setiap perubahan pada Email, Alamat, Logo, atau Teks Kop otomatis memperbarui seluruh
            KIB A–F, Laporan Data Barang, Data Ruangan, Kartu Barcode, Berita Acara, dan Ekspor
            Excel/PDF.
          </p>
        </div>

        <button
          type="button"
          onClick={toggleShowKop}
          className={`px-4 py-2 text-xs font-bold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
            isKopOn
              ? 'bg-emerald-700 text-white border-emerald-700 hover:bg-emerald-800'
              : 'bg-slate-200 text-slate-800 border-slate-300 hover:bg-slate-300'
          }`}
        >
          TAMPILKAN KOP DI LAPORAN: {isKopOn ? 'ON' : 'OFF'}
        </button>
      </section>

      {savedNotice && (
        <div className="flex items-center gap-2 px-4 py-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm rounded-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            Pengaturan Profil Sekolah, Tema, Background, dan Kop Surat berhasil disimpan dan
            langsung aktif.
          </span>
        </div>
      )}

      {/* Tema Beranda & Background Login / Beranda */}
      <section
        ref={appearanceSectionRef}
        className="bg-white border border-slate-200 rounded-lg p-5 space-y-5"
      >
        <div className="pb-3 border-b border-slate-200 flex items-center gap-2">
          <Palette className="w-4 h-4 text-blue-700" />
          <h3 className="font-display text-sm font-bold text-slate-900">
            Pengaturan Tema Beranda &amp; Background Halaman Login
          </h3>
        </div>

        {/* Theme Swatches */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700">
            Tema Warna Beranda &amp; Navigasi (langsung berubah saat dipilih)
          </label>
          <div className="flex flex-wrap gap-2.5">
            {(Object.keys(THEME_CONFIGS) as ThemeKey[]).map((key) => {
              const t = THEME_CONFIGS[key];
              const isSelected = (form.themeColor || 'biru') === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectTheme(key)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/60 shrink-0"
                    style={{ backgroundColor: t.swatchHex }}
                  />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Background Login & Beranda */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          <div className="space-y-2.5 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
            <div className="text-xs font-bold text-slate-900">
              Background Halaman Login (Foto Gedung Sekolah + Warna)
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                <span>Warna Dasar:</span>
                <input
                  type="color"
                  value={form.loginBgColor || '#1e3a8a'}
                  onChange={(e) => {
                    const updated = { ...form, loginBgColor: e.target.value };
                    setForm(updated);
                    onSaveProfile(updated);
                  }}
                  className="w-8 h-7 p-0.5 rounded border border-slate-300 cursor-pointer"
                />
              </label>
              <input
                ref={loginBgInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleUploadImage(e, 'loginBgImageDataUrl')}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => loginBgInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-md cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5 text-blue-700" />
                Upload Foto Gedung Sekolah
              </button>
              {form.loginBgImageDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    const updated = { ...form, loginBgImageDataUrl: '' };
                    setForm(updated);
                    onSaveProfile(updated);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-md cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Hapus Foto
                </button>
              )}
            </div>
            {form.loginBgImageDataUrl && (
              <img
                src={form.loginBgImageDataUrl}
                alt="Pratinjau Background Login"
                className="w-full h-24 object-cover rounded border border-slate-300"
              />
            )}
          </div>

          <div className="space-y-2.5 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
            <div className="text-xs font-bold text-slate-900">
              Background Halaman Beranda / Dashboard
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                <span>Warna Latar:</span>
                <input
                  type="color"
                  value={form.dashboardBgColor || '#f8fafc'}
                  onChange={(e) => {
                    const updated = { ...form, dashboardBgColor: e.target.value };
                    setForm(updated);
                    onSaveProfile(updated);
                  }}
                  className="w-8 h-7 p-0.5 rounded border border-slate-300 cursor-pointer"
                />
              </label>
              <input
                ref={dashboardBgInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleUploadImage(e, 'dashboardBgImageDataUrl')}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => dashboardBgInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-md cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5 text-emerald-700" />
                Upload Background Beranda
              </button>
              {form.dashboardBgImageDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    const updated = { ...form, dashboardBgImageDataUrl: '' };
                    setForm(updated);
                    onSaveProfile(updated);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-md cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Hapus Foto
                </button>
              )}
            </div>
            {form.dashboardBgImageDataUrl && (
              <img
                src={form.dashboardBgImageDataUrl}
                alt="Pratinjau Background Beranda"
                className="w-full h-24 object-cover rounded border border-slate-300"
              />
            )}
          </div>
        </div>
      </section>

      {/* Live Preview & Logo/Kop Upload Controls */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <h3 className="font-display text-sm font-bold text-slate-900">
            Pratinjau &amp; Pengaturan Logo / Gambar Kop Resmi
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={leftLogoInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleUploadImage(e, 'logoKiriDataUrl')}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => leftLogoInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-red-700" />
              GANTI LOGO KIRI
            </button>
            {form.logoKiriDataUrl && (
              <button
                type="button"
                onClick={() => {
                  const updated = { ...form, logoKiriDataUrl: '' };
                  setForm(updated);
                  onSaveProfile(updated);
                }}
                title="Kembalikan Logo NTT bawaan"
                className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 rounded"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}

            <input
              ref={rightLogoInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleUploadImage(e, 'logoKananDataUrl')}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => rightLogoInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-blue-700" />
              GANTI LOGO KANAN
            </button>
            {form.logoKananDataUrl && (
              <button
                type="button"
                onClick={() => {
                  const updated = { ...form, logoKananDataUrl: '' };
                  setForm(updated);
                  onSaveProfile(updated);
                }}
                title="Kembalikan Logo SMK bawaan"
                className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 rounded"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}

            <input
              ref={fullKopInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => handleUploadImage(e, 'kopCustomImageDataUrl')}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fullKopInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              GANTI KOP
            </button>
            {form.kopCustomImageDataUrl && (
              <button
                type="button"
                onClick={() => {
                  const updated = {
                    ...form,
                    useCustomKopImage: false,
                    kopCustomImageDataUrl: '',
                  };
                  setForm(updated);
                  onSaveProfile(updated);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
              >
                <RotateCcw className="w-3 h-3" />
                Pakai Kop Teks Bawaan
              </button>
            )}
          </div>
        </div>

        <div className="border border-slate-300 rounded-md p-4 bg-white">
          <OfficialKopSurat profile={form} forceShow />
        </div>
        {!isKopOn && (
          <p className="text-xs font-medium text-amber-700">
            Status saat ini: <strong>OFF</strong> — Laporan cetak, PDF, dan Excel akan dibuat
            tanpa Kop Surat.
          </p>
        )}
      </section>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-lg p-6 space-y-6"
      >
        {/* Editable 7 Kop Lines */}
        <div className="space-y-4">
          <h3 className="font-display text-sm font-bold text-slate-900 pb-2 border-b border-slate-200">
            Teks Kop Surat Resmi (7 Baris Tengah)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Baris 1 (Pemerintah Provinsi)
              </label>
              <input
                type="text"
                value={form.kopBaris1}
                onChange={(e) => setForm({ ...form, kopBaris1: e.target.value })}
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Baris 2 (Dinas)
              </label>
              <input
                type="text"
                value={form.kopBaris2}
                onChange={(e) => setForm({ ...form, kopBaris2: e.target.value })}
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Baris 3 (Cabang Dinas)
              </label>
              <input
                type="text"
                value={form.kopBaris3}
                onChange={(e) => setForm({ ...form, kopBaris3: e.target.value })}
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Baris 4 (Cakupan Kabupaten)
              </label>
              <input
                type="text"
                value={form.kopBaris4}
                onChange={(e) => setForm({ ...form, kopBaris4: e.target.value })}
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Baris 5 (Nama Lengkap Sekolah)
              </label>
              <input
                type="text"
                value={form.kopBaris5}
                onChange={(e) => setForm({ ...form, kopBaris5: e.target.value })}
                className="w-full text-sm font-semibold px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Baris 6 — Email Sekolah
              </label>
              <input
                type="text"
                value={form.kopEmail}
                onChange={(e) => setForm({ ...form, kopEmail: e.target.value })}
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Baris 7 — Alamat Sekolah
              </label>
              <input
                type="text"
                value={form.kopAlamat}
                onChange={(e) =>
                  setForm({
                    ...form,
                    kopAlamat: e.target.value,
                    alamatSekolah: e.target.value,
                  })
                }
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
          </div>
        </div>

        {/* Identitas Unit KIB */}
        <div className="space-y-4">
          <h3 className="font-display text-sm font-bold text-slate-900 pb-2 border-b border-slate-200">
            Identitas OPD &amp; Unit Pengguna (Kop Tabel KIB)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NAMA OPD
              </label>
              <input
                type="text"
                required
                value={form.namaOpd}
                onChange={(e) => setForm({ ...form, namaOpd: e.target.value })}
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NAMA UNIT
              </label>
              <input
                type="text"
                required
                value={form.namaUnit}
                onChange={(e) => setForm({ ...form, namaUnit: e.target.value })}
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                KODE LOKASI
              </label>
              <input
                type="text"
                required
                value={form.kodeLokasi}
                onChange={(e) => setForm({ ...form, kodeLokasi: e.target.value })}
                className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                KABUPATEN / KOTA
              </label>
              <input
                type="text"
                required
                value={form.kabupatenKota}
                onChange={(e) => setForm({ ...form, kabupatenKota: e.target.value })}
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                TAHUN PENCATATAN
              </label>
              <input
                type="text"
                required
                value={form.tahunPencatatan}
                onChange={(e) => setForm({ ...form, tahunPencatatan: e.target.value })}
                className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                UNIT PENGGUNA
              </label>
              <input
                type="text"
                required
                value={form.unitPengguna}
                onChange={(e) => setForm({ ...form, unitPengguna: e.target.value })}
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tempat Penandatanganan
              </label>
              <input
                type="text"
                required
                value={form.tempatTtd}
                onChange={(e) => setForm({ ...form, tempatTtd: e.target.value })}
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
          </div>
        </div>

        {/* Pejabat Penandatangan */}
        <div className="space-y-4">
          <h3 className="font-display text-sm font-bold text-slate-900 pb-2 border-b border-slate-200">
            Pejabat Penandatangan Laporan
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Pengurus Barang
              </label>
              <input
                type="text"
                required
                value={form.pengurusBarangNama}
                onChange={(e) => setForm({ ...form, pengurusBarangNama: e.target.value })}
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NIP Pengurus Barang
              </label>
              <input
                type="text"
                value={form.pengurusBarangNip}
                onChange={(e) => setForm({ ...form, pengurusBarangNip: e.target.value })}
                className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Jabatan Penandatangan
              </label>
              <input
                type="text"
                readOnly
                value="Pengurus Barang"
                className="w-full text-sm px-3 py-2 border border-slate-200 rounded-md bg-slate-50 text-slate-700 font-semibold"
              />
            </div>
            <div className="hidden md:block" />
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Kepala Sekolah
              </label>
              <input
                type="text"
                required
                value={form.kepalaSekolahNama}
                onChange={(e) => setForm({ ...form, kepalaSekolahNama: e.target.value })}
                className="w-full text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NIP Kepala Sekolah
              </label>
              <input
                type="text"
                value={form.kepalaSekolahNip}
                onChange={(e) => setForm({ ...form, kepalaSekolahNip: e.target.value })}
                className="w-full font-mono-tabular text-sm px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-200">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Simpan Profil &amp; Kop Sekolah
          </button>
        </div>
      </form>

      {/* Master Kode Permendagri 108/2016 Management Section in Pengaturan */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900">
              Database Master Kode Permendagri Nomor 108 Tahun 2016
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tersanding dengan Permendagri 108/2016 - Total{' '}
              <strong className="font-mono-tabular text-slate-800">
                {permendagriMeta.totalCodes.toLocaleString('id-ID')}
              </strong>{' '}
              Kode - Terakhir update: <strong>{permendagriMeta.lastUpdated}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={permendagriFileRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleUploadPermendagri}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => permendagriFileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-teal-700" />
              UPLOAD ULANG FILE PERMENDAGRI
            </button>
            <button
              type="button"
              onClick={onOpenMasterKodePage}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md whitespace-nowrap cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              LIHAT SEMUA KODE
            </button>
            <button
              type="button"
              onClick={() => exportMasterKodeToExcel(masterCodes)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              DOWNLOAD MASTER KODE
            </button>
          </div>
        </div>

        {masterNotice && (
          <div
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-md border text-xs ${
              masterNotice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            {masterNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
            )}
            <span>{masterNotice.text}</span>
          </div>
        )}
      </section>
    </div>
  );
};
