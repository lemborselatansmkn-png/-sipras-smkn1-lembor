import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  HardHat,
  Image as ImageIcon,
  Landmark,
  LogOut,
  Package,
  Palette,
  QrCode,
  Route,
  School,
  Settings,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import {
  AuthSession,
  KIB_METADATA,
  KibDataMap,
  KibType,
  SchoolProfile,
} from '../types/bmd';
import {
  formatAngka,
  formatHariTanggalIndonesia,
  formatRupiah,
} from '../utils/formatters';
import {
  DEFAULT_LOGO_NTT_DATA_URL,
  DEFAULT_LOGO_SMK_DATA_URL,
} from '../utils/kopLogos';
import { getThemeTokens } from '../utils/themeConfig';

export type DashboardMenuDestination =
  | 'home'
  | 'kib'
  | 'cards'
  | 'reports'
  | 'reports_ruangan'
  | 'rekap'
  | 'users'
  | 'master'
  | 'profile'
  | 'profile_appearance';

interface DashboardHomeProps {
  profile: SchoolProfile;
  kibData: KibDataMap;
  session: AuthSession;
  onNavigateToKib: (kib: KibType) => void;
  onNavigateMenu: (menu: DashboardMenuDestination) => void;
  onLogout: () => void;
}

interface FlatAssetSummary {
  id: string;
  kib: KibType;
  kodeBarang: string;
  namaBarang: string;
  ruangan: string;
  kondisi: string;
  harga: number;
  jumlah: number;
  tanggalDitambahkan: string;
  orderIndex: number;
}

const KIB_ICONS: Record<KibType, React.ReactNode> = {
  A: <Landmark className="w-5 h-5" />,
  B: <Wrench className="w-5 h-5" />,
  C: <Building2 className="w-5 h-5" />,
  D: <Route className="w-5 h-5" />,
  E: <BookOpen className="w-5 h-5" />,
  F: <HardHat className="w-5 h-5" />,
};

export const DashboardHome: React.FC<DashboardHomeProps> = ({
  profile,
  kibData,
  session,
  onNavigateToKib,
  onNavigateMenu,
  onLogout,
}) => {
  const kibTypes: KibType[] = ['A', 'B', 'C', 'D', 'E', 'F'];
  const theme = getThemeTokens(profile.themeColor);

  const summary = useMemo(() => {
    let grandTotalNilai = 0;
    let grandTotalRows = 0;
    let grandTotalUnits = 0;
    let goodUnits = 0;
    let damagedUnits = 0;
    const ruanganSet = new Set<string>();
    const flatItems: FlatAssetSummary[] = [];
    let runningIdx = 0;

    const perKib = kibTypes.map((k) => {
      const list = kibData[k] || [];
      let nilai = 0;
      let units = 0;

      list.forEach((it: any) => {
        runningIdx += 1;
        const val = Number(k === 'F' ? it.nilaiKontrak || 0 : it.harga || 0);
        const qty = k === 'B' || k === 'E' ? Math.max(1, Number(it.jumlah || 1)) : 1;
        nilai += val;
        units += qty;

        const rawKondisi = String(
          k === 'C' ? it.kondisiBangunan || 'B' : k === 'F' ? 'B' : it.kondisi || 'B'
        ).toUpperCase();
        const isDamaged =
          rawKondisi === 'KB' ||
          rawKondisi === 'RB' ||
          rawKondisi.includes('RUSAK') ||
          rawKondisi.includes('KURANG');
        if (isDamaged) {
          damagedUnits += qty;
        } else {
          goodUnits += qty;
        }

        const room =
          k === 'A'
            ? it.penggunaan || 'Lahan Sekolah'
            : k === 'B'
            ? it.ruangan || it.keterangan || 'Ruang Umum'
            : k === 'C'
            ? it.letakAlamat || 'Gedung Sekolah'
            : k === 'D'
            ? it.letakLokasi || 'Lingkungan Sekolah'
            : k === 'E'
            ? 'Perpustakaan / Ekskul'
            : it.letakAlamat || 'Area Pembangunan';
        if (room) ruanganSet.add(room.trim());

        const tanggal =
          it.createdAt ||
          it.sertifikatTanggal ||
          it.dokumenTanggal ||
          it.tanggalMulai ||
          it.tahunPembelian ||
          it.tahunPengadaan ||
          it.tahunCetakPembelian ||
          profile.tahunPencatatan;

        flatItems.push({
          id: it.id,
          kib: k,
          kodeBarang: it.kodeBarang || `1.3.${k === 'F' ? 6 : ''}`,
          namaBarang: it.namaBarang,
          ruangan: room,
          kondisi: k === 'F' ? 'Dalam Pengerjaan' : rawKondisi,
          harga: val,
          jumlah: qty,
          tanggalDitambahkan: tanggal,
          orderIndex: runningIdx,
        });
      });

      grandTotalNilai += nilai;
      grandTotalRows += list.length;
      grandTotalUnits += units;

      return {
        kib: k,
        meta: KIB_METADATA[k],
        rows: list.length,
        units,
        nilai,
      };
    });

    const latest5 = [...flatItems]
      .sort((a, b) => {
        const da = String(a.tanggalDitambahkan || '');
        const db = String(b.tanggalDitambahkan || '');
        if (da !== db && /^\d{4}-\d{2}-\d{2}/.test(da) && /^\d{4}-\d{2}-\d{2}/.test(db)) {
          return db.localeCompare(da);
        }
        return b.orderIndex - a.orderIndex;
      })
      .slice(0, 5);

    const attentionItems = flatItems.filter((item) => {
      const c = item.kondisi.toUpperCase();
      return c === 'KB' || c === 'RB' || c.includes('RUSAK') || c.includes('KURANG');
    });

    return {
      perKib,
      grandTotalNilai,
      grandTotalRows,
      grandTotalUnits,
      totalRuangan: ruanganSet.size,
      goodUnits,
      damagedUnits,
      latest5,
      attentionItems,
    };
  }, [kibData, profile.tahunPencatatan]);

  const leftLogo = profile.logoKiriDataUrl || DEFAULT_LOGO_NTT_DATA_URL;
  const rightLogo = profile.logoKananDataUrl || DEFAULT_LOGO_SMK_DATA_URL;
  const todayFullStr = formatHariTanggalIndonesia(new Date());

  const mainMenuButtons: Array<{
    title: string;
    desc: string;
    icon: React.ReactNode;
    onClick: () => void;
  }> = [
    {
      title: 'DATA BARANG',
      desc: 'Tambah, edit, hapus barang, Harga, Jumlah, Total Rupiah, & Kode Permendagri',
      icon: <Package className="w-6 h-6" />,
      onClick: () => onNavigateToKib('B'),
    },
    {
      title: 'DATA RUANGAN',
      desc: 'Kelola & lihat inventaris per ruangan: Kelas, Lab, Perpustakaan, Bengkel',
      icon: <School className="w-6 h-6" />,
      onClick: () => onNavigateMenu('reports_ruangan'),
    },
    {
      title: 'KARTU INVENTARIS + BARCODE',
      desc: 'Cetak kartu inventaris barang resmi lengkap dengan QR / Barcode otomatis',
      icon: <QrCode className="w-6 h-6" />,
      onClick: () => onNavigateMenu('cards'),
    },
    {
      title: 'DATA ASET KIB A s/d F',
      desc: 'Tabel Permendagri resmi untuk KIB A Tanah sampai KIB F KDP',
      icon: <FolderKanban className="w-6 h-6" />,
      onClick: () => onNavigateMenu('kib'),
    },
    {
      title: 'LAPORAN',
      desc: 'Cetak laporan resmi, Berita Acara, Serah Terima, download Excel & PDF',
      icon: <ClipboardList className="w-6 h-6" />,
      onClick: () => onNavigateMenu('reports'),
    },
    {
      title: 'PENGATURAN',
      desc: 'Edit Profil Sekolah, Logo Kiri Kanan, Background, Tema, Kepsek & Pengurus Barang',
      icon: <Settings className="w-6 h-6" />,
      onClick: () => onNavigateMenu('profile'),
    },
    {
      title: 'DATA PENGGUNA',
      desc: 'Kelola akun Admin, Kepala Sekolah, Petugas & NIP Pengurus Barang',
      icon: <Users className="w-6 h-6" />,
      onClick: () => onNavigateMenu('users'),
    },
    {
      title: 'REKAP ASET',
      desc: 'Lihat rekapitulasi aset terpadu per Ruangan dan per Golongan KIB A–F',
      icon: <BarChart3 className="w-6 h-6" />,
      onClick: () => onNavigateMenu('rekap'),
    },
  ];

  const userInitial = (session.nama || 'A').trim().charAt(0).toUpperCase();

  return (
    <div className="space-y-6">
      {/* A. HEADER ATAS BERANDA: KOP SEKOLAH VERSI RINGKAS + PROFIL USER & LOGOUT */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Kop Sekolah Versi Ringkas: Logo Kiri + Logo Kanan + Nama Sekolah + Alamat */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <img
              src={leftLogo}
              alt="Logo Provinsi NTT"
              className="w-11 h-12 sm:w-13 sm:h-14 object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-slate-500 truncate">
                {profile.kopBaris1} · {profile.kopBaris2}
              </div>
              <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-900 uppercase truncate">
                {profile.kopBaris5 || profile.namaUnit}
              </h2>
              <p className="text-[11px] text-slate-600 truncate">
                {profile.kopAlamat || profile.alamatSekolah}
              </p>
            </div>
            <img
              src={rightLogo}
              alt="Logo SMKN 1 Lembor Selatan"
              className="w-11 h-12 sm:w-13 sm:h-14 object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
          </div>

          {/* Kanan Atas: Foto Profil Kecil, Nama, Jabatan, Tombol LOGOUT Merah */}
          <div className="flex items-center justify-between lg:justify-end gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 shrink-0">
            <div className="flex items-center gap-2.5">
              {session.avatarDataUrl ? (
                <img
                  src={session.avatarDataUrl}
                  alt={session.nama}
                  className="w-10 h-10 rounded-full object-cover border border-slate-300"
                />
              ) : (
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-sm text-white ${theme.sidebarAccentBg}`}
                >
                  {userInitial}
                </div>
              )}
              <div className="text-xs leading-tight">
                <div className="font-bold text-slate-900">Halo, {session.nama}</div>
                <div className="text-slate-600">
                  Nama: <strong className="text-slate-800">{session.nama}</strong>
                </div>
                <div className="text-[11px] text-slate-500">Jabatan: {session.role}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              LOGOUT
            </button>
          </div>
        </div>
      </section>

      {/* B. UCAPAN SELAMAT DATANG (KOTAK BESAR TEMA DINAMIS) */}
      <section className={`rounded-xl border shadow-sm p-6 ${theme.heroBg}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Selamat Datang, {session.nama}!
            </h1>
            <p className={`text-sm sm:text-base font-medium ${theme.heroSubText}`}>
              {profile.namaUnit || 'SMKN 1 Lembor Selatan'} - Sistem Informasi Sarana dan Prasarana
              Sekolah
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className={`px-2.5 py-1 rounded-md border font-medium ${theme.heroBadgeBg}`}>
                Hari ini: <strong>{todayFullStr}</strong>
              </span>
              <span className={`px-2.5 py-1 rounded-md border font-medium ${theme.heroBadgeBg}`}>
                Login sebagai: <strong>{session.nama}</strong> ({session.role})
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateMenu('profile_appearance')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white/15 hover:bg-white/25 text-white border border-white/30 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5" />
              GANTI TEMA
            </button>
            <button
              type="button"
              onClick={() => onNavigateMenu('profile_appearance')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              GANTI BACKGROUND
            </button>
          </div>
        </div>
      </section>

      {/* C. KOTAK REKAP - 6 KOTAK DI ATAS (KLIK BISA MASUK KE MENU-NYA) */}
      <section className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <button
            type="button"
            onClick={() => onNavigateToKib('B')}
            className={`text-left bg-white border border-slate-200 ${theme.accentBorderHover} rounded-xl p-4 shadow-xs transition-all cursor-pointer flex items-center justify-between gap-3`}
          >
            <div>
              <div className="text-xs font-semibold text-slate-500">Total Jenis Barang</div>
              <div className="font-mono-tabular text-2xl font-extrabold text-slate-900 mt-1">
                {formatAngka(summary.grandTotalRows)} Jenis
              </div>
              <div className={`text-[11px] font-semibold mt-1 ${theme.accentText}`}>
                Lihat Data Barang &rarr;
              </div>
            </div>
            <div className={`p-3 rounded-lg border ${theme.accentSoftBg}`}>
              <Package className="w-6 h-6" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateToKib('B')}
            className={`text-left bg-white border border-slate-200 ${theme.accentBorderHover} rounded-xl p-4 shadow-xs transition-all cursor-pointer flex items-center justify-between gap-3`}
          >
            <div>
              <div className="text-xs font-semibold text-slate-500">Total Semua Barang</div>
              <div className="font-mono-tabular text-2xl font-extrabold text-slate-900 mt-1">
                {formatAngka(summary.grandTotalUnits)} Unit
              </div>
              <div className={`text-[11px] font-semibold mt-1 ${theme.accentText}`}>
                Kelola Inventaris &rarr;
              </div>
            </div>
            <div className={`p-3 rounded-lg border ${theme.accentSoftBg}`}>
              <FolderKanban className="w-6 h-6" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateMenu('reports')}
            className={`text-left bg-white border border-slate-200 ${theme.accentBorderHover} rounded-xl p-4 shadow-xs transition-all cursor-pointer flex items-center justify-between gap-3`}
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-500">Total Nilai Aset</div>
              <div className="font-mono-tabular text-xl sm:text-2xl font-extrabold text-slate-900 mt-1 truncate">
                {formatRupiah(summary.grandTotalNilai)}
              </div>
              <div className={`text-[11px] font-semibold mt-1 ${theme.accentText}`}>
                Buka Laporan Nilai Aset &rarr;
              </div>
            </div>
            <div className={`p-3 rounded-lg border shrink-0 ${theme.accentSoftBg}`}>
              <Wallet className="w-6 h-6" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateMenu('reports_ruangan')}
            className={`text-left bg-white border border-slate-200 ${theme.accentBorderHover} rounded-xl p-4 shadow-xs transition-all cursor-pointer flex items-center justify-between gap-3`}
          >
            <div>
              <div className="text-xs font-semibold text-slate-500">Total Ruangan</div>
              <div className="font-mono-tabular text-2xl font-extrabold text-slate-900 mt-1">
                {formatAngka(summary.totalRuangan)} Ruangan
              </div>
              <div className={`text-[11px] font-semibold mt-1 ${theme.accentText}`}>
                Lihat Data Ruangan &rarr;
              </div>
            </div>
            <div className={`p-3 rounded-lg border ${theme.accentSoftBg}`}>
              <School className="w-6 h-6" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateMenu('rekap')}
            className="text-left bg-white border border-slate-200 hover:border-emerald-600 rounded-xl p-4 shadow-xs transition-all cursor-pointer flex items-center justify-between gap-3"
          >
            <div>
              <div className="text-xs font-semibold text-slate-500">Barang Baik</div>
              <div className="font-mono-tabular text-2xl font-extrabold text-emerald-700 mt-1">
                {formatAngka(summary.goodUnits)} Unit
              </div>
              <div className="text-[11px] font-semibold text-emerald-700 mt-1">
                Kondisi Layak Pakai &rarr;
              </div>
            </div>
            <div className="p-3 rounded-lg border bg-emerald-50 border-emerald-200 text-emerald-700">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateMenu('rekap')}
            className="text-left bg-white border border-slate-200 hover:border-amber-600 rounded-xl p-4 shadow-xs transition-all cursor-pointer flex items-center justify-between gap-3"
          >
            <div>
              <div className="text-xs font-semibold text-slate-500">Barang Rusak / Rusak Berat</div>
              <div className="font-mono-tabular text-2xl font-extrabold text-amber-700 mt-1">
                {formatAngka(summary.damagedUnits)} Unit
              </div>
              <div className="text-[11px] font-semibold text-amber-700 mt-1">
                Perlu Perhatian &rarr;
              </div>
            </div>
            <div className="p-3 rounded-lg border bg-amber-50 border-amber-200 text-amber-700">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </button>
        </div>

        {/* 6 KOTAK KIB DI BAWAHNYA */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {summary.perKib.map(({ kib, meta, rows, nilai }) => (
            <button
              key={kib}
              type="button"
              onClick={() => onNavigateToKib(kib)}
              className={`group text-left bg-white border border-slate-200 ${theme.accentBorderHover} rounded-xl p-4 shadow-xs transition-all flex items-center justify-between gap-3 cursor-pointer`}
            >
              <div className="min-w-0">
                <div className={`text-[11px] font-mono-tabular font-bold ${theme.accentText}`}>
                  Golongan {meta.golonganKode}
                </div>
                <div className="font-display text-sm font-bold text-slate-900 truncate mt-0.5">
                  {meta.buttonLabel}
                </div>
                <div className="font-mono-tabular text-xs text-slate-600 mt-1.5">
                  <strong className="text-slate-900">{rows} Item</strong> |{' '}
                  <strong className={theme.accentText}>{formatRupiah(nilai)}</strong>
                </div>
              </div>
              <div className={`p-2.5 rounded-lg border shrink-0 ${theme.accentSoftBg}`}>
                {KIB_ICONS[kib]}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* D. MENU UTAMA DI BERANDA - TOMBOL BESAR 3 KOLOM BISA DIKLIK */}
      <section className="space-y-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Menu Utama SIPRAS {profile.namaUnit}
          </h2>
          <p className="text-xs text-slate-500">
            Klik salah satu menu di bawah untuk membuka modul manajemen inventaris &amp; laporan sekolah.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {mainMenuButtons.map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={item.onClick}
              className={`group text-left bg-white border border-slate-200 ${theme.accentBorderHover} rounded-xl p-4 shadow-xs transition-all flex items-start gap-3.5 cursor-pointer`}
            >
              <div className={`p-3 rounded-lg border shrink-0 ${theme.accentSoftBg}`}>
                {item.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-extrabold text-slate-900">
                    {item.title}
                  </h3>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                </div>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* E. TABEL TERBARU DI BERANDA */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* 5 Barang Terakhir Ditambahkan */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                5 Barang Terakhir Ditambahkan
              </h3>
              <p className="text-[11px] text-slate-500">
                Rekaman aset terbaru lintas KIB A sampai KIB F
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateToKib('B')}
              className={`text-xs font-semibold hover:underline cursor-pointer ${theme.accentText}`}
            >
              Semua Data &rarr;
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold text-left">
                  <th className="px-3 py-2">Kode Barang</th>
                  <th className="px-3 py-2">Nama Barang</th>
                  <th className="px-3 py-2">Ruangan</th>
                  <th className="px-3 py-2 text-center">Kondisi</th>
                  <th className="px-3 py-2 text-right">Harga</th>
                  <th className="px-3 py-2 text-center">Tgl Ditambahkan</th>
                </tr>
              </thead>
              <tbody>
                {summary.latest5.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-slate-500">
                      Belum ada barang tercatat.
                    </td>
                  </tr>
                ) : (
                  summary.latest5.map((row) => (
                    <tr
                      key={`${row.kib}-${row.id}`}
                      onClick={() => onNavigateToKib(row.kib)}
                      className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="px-3 py-2 font-mono-tabular text-slate-700 whitespace-nowrap">
                        {row.kodeBarang}
                      </td>
                      <td className="px-3 py-2 font-semibold text-slate-900">
                        {row.namaBarang}
                      </td>
                      <td className="px-3 py-2 text-slate-600">{row.ruangan}</td>
                      <td className="px-3 py-2 text-center font-semibold">{row.kondisi}</td>
                      <td className="px-3 py-2 text-right font-mono-tabular font-semibold whitespace-nowrap">
                        {formatRupiah(row.harga)}
                      </td>
                      <td className="px-3 py-2 text-center font-mono-tabular text-slate-600 whitespace-nowrap">
                        {row.tanggalDitambahkan}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Barang Perlu Perhatian (Rusak / Kurang Baik / Rusak Berat) */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                Barang Perlu Perhatian
              </h3>
              <p className="text-[11px] text-slate-500">
                Aset berstatus Kurang Baik (KB) atau Rusak Berat (RB)
              </p>
            </div>
            <span className="font-mono-tabular text-xs font-bold text-amber-700">
              {summary.attentionItems.length} Item
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold text-left">
                  <th className="px-3 py-2">Kode Barang</th>
                  <th className="px-3 py-2">Nama Barang</th>
                  <th className="px-3 py-2">Ruangan</th>
                  <th className="px-3 py-2 text-center">Kondisi</th>
                  <th className="px-3 py-2 text-right">Harga</th>
                </tr>
              </thead>
              <tbody>
                {summary.attentionItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
                      Semua barang inventaris saat ini dalam kondisi Baik (B).
                    </td>
                  </tr>
                ) : (
                  summary.attentionItems.slice(0, 6).map((row) => (
                    <tr
                      key={`att-${row.kib}-${row.id}`}
                      onClick={() => onNavigateToKib(row.kib)}
                      className="border-b border-slate-100 hover:bg-amber-50/50 cursor-pointer"
                    >
                      <td className="px-3 py-2 font-mono-tabular text-slate-700 whitespace-nowrap">
                        {row.kodeBarang}
                      </td>
                      <td className="px-3 py-2 font-semibold text-slate-900">
                        {row.namaBarang}
                      </td>
                      <td className="px-3 py-2 text-slate-600">{row.ruangan}</td>
                      <td className="px-3 py-2 text-center font-bold text-amber-800">
                        {row.kondisi}
                      </td>
                      <td className="px-3 py-2 text-right font-mono-tabular font-semibold whitespace-nowrap">
                        {formatRupiah(row.harga)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
