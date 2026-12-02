import React, { useEffect, useState } from 'react';
import {
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import {
  AuthSession,
  KibDataMap,
  KibType,
  PermendagriCode,
  PermendagriMeta,
  SchoolProfile,
  UserAccount,
} from './types/bmd';
import {
  DEFAULT_KIB_DATA,
  DEFAULT_SCHOOL_PROFILE,
  DEFAULT_USERS,
  sanitizeUsers,
} from './data/defaultData';
import { DEFAULT_PERMENDAGRI_108_CODES } from './data/permendagri108';
import { createId, formatTanggalIndonesia } from './utils/formatters';
import { autoSyncAllKibItems } from './utils/permendagriMatcher';
import { getThemeTokens } from './utils/themeConfig';
import {
  DashboardHome,
  DashboardMenuDestination,
} from './components/DashboardHome';
import { KibDataView } from './components/KibDataView';
import { InventoryCardView } from './components/InventoryCardView';
import { MasterKodeView } from './components/MasterKodeView';
import { SchoolProfileView } from './components/SchoolProfileView';
import { DocTab, ReportsAndDocsView } from './components/ReportsAndDocsView';
import { PortalEntryView } from './components/PortalEntryView';
import { DataPenggunaView } from './components/DataPenggunaView';
import { RekapAsetView } from './components/RekapAsetView';

type MenuKey =
  | 'home'
  | 'barang'
  | 'ruangan'
  | 'cards'
  | 'kib'
  | 'reports'
  | 'rekap'
  | 'master'
  | 'users'
  | 'profile';

type TopNavGroup = 'home' | 'barang' | 'ruangan' | 'cards' | 'kib' | 'reports' | 'profile';

const LS_PROFILE_KEY = 'simbmd_school_profile_v1';
const LS_KIB_KEY = 'simbmd_kib_data_v1';
const LS_MASTER_KEY = 'simbmd_master_kode_v1';
const LS_META_KEY = 'simbmd_permendagri_meta_v1';
const LS_USERS_KEY = 'sipras_users_v1';
const LS_SESSION_KEY = 'sipras_auth_session_v1';

const KIB_SUBMENU_ITEMS: Array<{ kib: KibType; label: string }> = [
  { kib: 'A', label: 'KIB A - TANAH' },
  { kib: 'B', label: 'KIB B - PERALATAN' },
  { kib: 'C', label: 'KIB C - GEDUNG' },
  { kib: 'D', label: 'KIB D - JALAN' },
  { kib: 'E', label: 'KIB E - LAINNYA' },
  { kib: 'F', label: 'KIB F - KDP' },
];

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function loadSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(LS_SESSION_KEY) || sessionStorage.getItem(LS_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (
      !parsed ||
      !parsed.username ||
      parsed.username.trim().toLowerCase() === 'operator' ||
      String(parsed.role || '').toLowerCase().includes('operator')
    ) {
      localStorage.removeItem(LS_SESSION_KEY);
      sessionStorage.removeItem(LS_SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export default function App() {
  const [users, setUsers] = useState<UserAccount[]>(() =>
    sanitizeUsers(loadFromStorage<UserAccount[]>(LS_USERS_KEY, DEFAULT_USERS))
  );
  const [session, setSession] = useState<AuthSession | null>(() => loadSession());

  const [activeMenu, setActiveMenu] = useState<MenuKey>('home');
  const [activeKib, setActiveKib] = useState<KibType>('A');
  const [reportsTab, setReportsTab] = useState<DocTab>('barang');
  const [profileFocusSection, setProfileFocusSection] = useState<'appearance' | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [profile, setProfile] = useState<SchoolProfile>(() => ({
    ...DEFAULT_SCHOOL_PROFILE,
    ...loadFromStorage<Partial<SchoolProfile>>(LS_PROFILE_KEY, {}),
    pengurusBarangJabatanTambahan: '',
  }));
  const [kibData, setKibData] = useState<KibDataMap>(() =>
    loadFromStorage(LS_KIB_KEY, DEFAULT_KIB_DATA)
  );
  const [masterCodes, setMasterCodes] = useState<PermendagriCode[]>(() =>
    loadFromStorage(LS_MASTER_KEY, DEFAULT_PERMENDAGRI_108_CODES)
  );
  const [permendagriMeta, setPermendagriMeta] = useState<PermendagriMeta>(() => {
    const stored = loadFromStorage<PermendagriMeta | null>(LS_META_KEY, null);
    if (stored) return stored;
    return {
      totalCodes: DEFAULT_PERMENDAGRI_108_CODES.length,
      lastUpdated: 'Lampiran 2020 (Default)',
    };
  });

  const [focusedCardAsset, setFocusedCardAsset] = useState<{
    kib: KibType;
    id: string;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(LS_USERS_KEY, JSON.stringify(sanitizeUsers(users)));
    } catch {
      // Ignore storage quota errors
    }
  }, [users]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_KIB_KEY, JSON.stringify(kibData));
    } catch {
      // Ignore storage quota errors
    }
  }, [kibData]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_MASTER_KEY, JSON.stringify(masterCodes));
    } catch {
      // Ignore storage quota errors
    }
    setPermendagriMeta((prev) =>
      prev.totalCodes === masterCodes.length
        ? prev
        : { ...prev, totalCodes: masterCodes.length }
    );
  }, [masterCodes]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_META_KEY, JSON.stringify(permendagriMeta));
    } catch {
      // Ignore storage quota errors
    }
  }, [permendagriMeta]);

  const handleLoginSuccess = (newSession: AuthSession) => {
    setSession(newSession);
    setActiveMenu('home');
    try {
      const payload = JSON.stringify(newSession);
      if (newSession.rememberMe) {
        localStorage.setItem(LS_SESSION_KEY, payload);
        sessionStorage.removeItem(LS_SESSION_KEY);
      } else {
        sessionStorage.setItem(LS_SESSION_KEY, payload);
        localStorage.removeItem(LS_SESSION_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

  const handleLogout = () => {
    setSession(null);
    setMobileMenuOpen(false);
    try {
      localStorage.removeItem(LS_SESSION_KEY);
      sessionStorage.removeItem(LS_SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleSyncCurrentSession = (updatedUser: UserAccount) => {
    if (!session) return;
    const nextSession: AuthSession = {
      ...session,
      username: updatedUser.username,
      nama: updatedUser.nama,
      role: updatedUser.role,
      nip: updatedUser.nip,
      avatarDataUrl: updatedUser.avatarDataUrl,
    };
    handleLoginSuccess(nextSession);
  };

  const handleAddKibItem = (kib: KibType, item: any) => {
    const newItem = {
      ...item,
      id: item.id || createId(`kib_${kib.toLowerCase()}`),
      createdAt: item.createdAt || new Date().toISOString().slice(0, 10),
    };
    setKibData((prev) => ({
      ...prev,
      [kib]: [...prev[kib], newItem].map((it: any, idx: number) => ({
        ...it,
        noUrut: idx + 1,
      })),
    }));
  };

  const handleUpdateKibItem = (kib: KibType, updatedItem: any) => {
    setKibData((prev) => ({
      ...prev,
      [kib]: prev[kib].map((it: any) => (it.id === updatedItem.id ? updatedItem : it)),
    }));
  };

  const handleMoveItemToKib = (fromKib: KibType, toKib: KibType, updatedItem: any) => {
    setKibData((prev) => {
      const remainingSource = prev[fromKib]
        .filter((it: any) => it.id !== updatedItem.id)
        .map((it: any, index: number) => ({ ...it, noUrut: index + 1 }));
      const targetList = [
        ...prev[toKib].filter((it: any) => it.id !== updatedItem.id),
        updatedItem,
      ].map((it: any, index: number) => ({ ...it, noUrut: index + 1 }));
      return {
        ...prev,
        [fromKib]: remainingSource,
        [toKib]: targetList,
      };
    });
  };

  const handleDeleteKibItem = (kib: KibType, id: string) => {
    setKibData((prev) => ({
      ...prev,
      [kib]: prev[kib]
        .filter((it: any) => it.id !== id)
        .map((it: any, index: number) => ({ ...it, noUrut: index + 1 })),
    }));
  };

  const handleBulkImport = (
    kib: KibType,
    importedItems: any[],
    mode: 'append' | 'replace'
  ) => {
    setKibData((prev) => {
      const merged =
        mode === 'replace' ? importedItems : [...prev[kib], ...importedItems];
      const renumbered = merged.map((it, idx) => ({ ...it, noUrut: idx + 1 }));
      return {
        ...prev,
        [kib]: renumbered,
      };
    });
  };

  const handleReplaceAllMasterCodes = (newCodes: PermendagriCode[], fileName: string) => {
    setMasterCodes(newCodes);
    setPermendagriMeta({
      totalCodes: newCodes.length,
      lastUpdated: formatTanggalIndonesia(new Date()),
      sourceFileName: fileName,
    });
  };

  const handleAutoSyncLegacy = (): { fixedCount: number } => {
    const res = autoSyncAllKibItems(kibData, masterCodes);
    if (res.fixedCount > 0) {
      setKibData(res.updated);
    }
    return { fixedCount: res.fixedCount };
  };

  const handleDashboardNavigate = (dest: DashboardMenuDestination) => {
    if (dest === 'reports_ruangan') {
      setReportsTab('ruangan');
      setActiveMenu('ruangan');
      return;
    }
    if (dest === 'reports') {
      setReportsTab('barang');
      setActiveMenu('reports');
      return;
    }
    if (dest === 'profile_appearance') {
      setProfileFocusSection('appearance');
      setActiveMenu('profile');
      return;
    }
    setActiveMenu(dest);
  };

  const handleSelectTopNav = (group: TopNavGroup) => {
    setMobileMenuOpen(false);
    if (group !== 'cards') setFocusedCardAsset(null);

    if (group === 'home') {
      setActiveMenu('home');
      return;
    }
    if (group === 'barang') {
      setActiveKib('B');
      setActiveMenu('barang');
      return;
    }
    if (group === 'ruangan') {
      setReportsTab('ruangan');
      setActiveMenu('ruangan');
      return;
    }
    if (group === 'cards') {
      setActiveMenu('cards');
      return;
    }
    if (group === 'kib') {
      setActiveMenu('kib');
      return;
    }
    if (group === 'reports') {
      setReportsTab('barang');
      setActiveMenu('reports');
      return;
    }
    if (group === 'profile') {
      setActiveMenu('profile');
    }
  };

  // RULE: Halaman Login muncul PERTAMA KALI saat buka aplikasi. Jika belum login, tidak bisa buka Beranda atau Top Nav.
  if (!session) {
    return (
      <PortalEntryView
        profile={profile}
        users={users}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  const theme = getThemeTokens(profile.themeColor);

  const topNavButtons: Array<{ key: TopNavGroup; label: string }> = [
    { key: 'home', label: '🏠 BERANDA' },
    { key: 'barang', label: '📦 DATA BARANG' },
    { key: 'ruangan', label: '🏫 DATA RUANGAN' },
    { key: 'cards', label: '🪪 KARTU + BARCODE' },
    { key: 'kib', label: '📚 DATA ASET KIB' },
    { key: 'reports', label: '📋 LAPORAN' },
    { key: 'profile', label: '⚙️ PENGATURAN' },
  ];

  const isTopGroupActive = (group: TopNavGroup): boolean => {
    if (group === 'reports') return activeMenu === 'reports' || activeMenu === 'rekap';
    if (group === 'profile') {
      return activeMenu === 'profile' || activeMenu === 'users' || activeMenu === 'master';
    }
    return activeMenu === group;
  };

  const showKibSubMenu = activeMenu === 'kib';
  const showLaporanSubMenu = activeMenu === 'reports' || activeMenu === 'rekap';
  const showPengaturanSubMenu =
    activeMenu === 'profile' || activeMenu === 'users' || activeMenu === 'master';

  return (
    <div
      className="min-h-screen flex flex-col text-slate-900"
      style={{
        backgroundColor: profile.dashboardBgColor || '#f8fafc',
        backgroundImage: profile.dashboardBgImageDataUrl
          ? `linear-gradient(rgba(248,250,252,0.88), rgba(248,250,252,0.92)), url(${profile.dashboardBgImageDataUrl})`
          : undefined,
        backgroundSize: 'cover',
        backgroundAttachment: 'fixed',
        backgroundPosition: 'center',
      }}
    >
      {/* 1. HEADER ATAS + MENU NAVIGASI BIRU + SUB-MENU (STICKY DI ATAS SEMUA HALAMAN) */}
      <header className="no-print sticky top-0 z-30 bg-white shadow-sm border-b border-slate-200">
        {/* Baris 1: Brand Kiri & Halo User + Logout Kanan */}
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => handleSelectTopNav('home')}
            className="text-left min-w-0 cursor-pointer"
          >
            <div className="font-display font-extrabold text-xl sm:text-2xl leading-none tracking-tight text-slate-900">
              SIPRAS
            </div>
            <div className="text-[11px] sm:text-xs font-semibold text-slate-600 truncate mt-0.5">
              {profile.namaUnit || 'SMKN 1 Lembor Selatan'}
            </div>
          </button>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <span className="hidden sm:inline text-xs sm:text-sm font-medium text-slate-700 whitespace-nowrap">
              Halo, <strong className="text-slate-900">{session.nama}</strong>
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md whitespace-nowrap cursor-pointer"
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle Menu Navigasi"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              MENU
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              LOGOUT
            </button>
          </div>
        </div>

        {/* Baris 2: Bar Menu Warna Biru (Selalu Muncul di Semua Halaman) */}
        <nav
          aria-label="Navigasi Utama SIPRAS"
          className={`${theme.topBarBg} border-t border-white/15`}
        >
          <div className="max-w-[1600px] mx-auto px-2 sm:px-6 flex items-stretch overflow-x-auto no-scrollbar">
            {topNavButtons.map((item) => {
              const active = isTopGroupActive(item.key);
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleSelectTopNav(item.key)}
                  className={`px-3.5 sm:px-4 py-2.5 text-xs font-bold tracking-wide whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? theme.topBarActive : `${theme.topBarHover} border-b-4 border-transparent`
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Mobile Vertical Menu Panel (ketika tombol [ ☰ MENU ] diklik di HP) */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-slate-900 text-white border-t border-slate-700 px-4 py-3 space-y-1.5">
            <div className="text-[11px] text-slate-300 pb-1.5 border-b border-slate-800">
              Halo, <strong className="text-white">{session.nama}</strong> ({session.role})
            </div>
            <div className="grid grid-cols-1 gap-1">
              {topNavButtons.map((item) => {
                const active = isTopGroupActive(item.key);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelectTopNav(item.key)}
                    className={`w-full text-left px-3 py-2 text-xs font-bold rounded-md whitespace-nowrap ${
                      active
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Baris 3A: Sub-Menu KIB A s/d F */}
        {showKibSubMenu && (
          <div className="bg-slate-100 border-t border-slate-200">
            <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-2 flex items-center gap-1.5 overflow-x-auto">
              <span className="text-[11px] font-bold text-slate-600 uppercase whitespace-nowrap mr-1">
                Pilih KIB:
              </span>
              {KIB_SUBMENU_ITEMS.map((sub) => {
                const active = activeKib === sub.kib;
                return (
                  <button
                    key={sub.kib}
                    type="button"
                    onClick={() => setActiveKib(sub.kib)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? theme.subBarActive
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {sub.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Baris 3B: Sub-Menu LAPORAN */}
        {showLaporanSubMenu && (
          <div className="bg-slate-100 border-t border-slate-200">
            <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-2 flex items-center gap-1.5 overflow-x-auto">
              <span className="text-[11px] font-bold text-slate-600 uppercase whitespace-nowrap mr-1">
                Menu Laporan:
              </span>
              <button
                type="button"
                onClick={() => {
                  setReportsTab('barang');
                  setActiveMenu('reports');
                }}
                className={`px-3 py-1.5 text-xs font-bold rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeMenu === 'reports' && reportsTab === 'barang'
                    ? theme.subBarActive
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                LAPORAN BARANG
              </button>
              <button
                type="button"
                onClick={() => {
                  setReportsTab('ruangan');
                  setActiveMenu('reports');
                }}
                className={`px-3 py-1.5 text-xs font-bold rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeMenu === 'reports' && reportsTab === 'ruangan'
                    ? theme.subBarActive
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                LAPORAN RUANGAN
              </button>
              <button
                type="button"
                onClick={() => {
                  setReportsTab('kib');
                  setActiveMenu('reports');
                }}
                className={`px-3 py-1.5 text-xs font-bold rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeMenu === 'reports' && reportsTab === 'kib'
                    ? theme.subBarActive
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                LAPORAN KIB
              </button>
              <button
                type="button"
                onClick={() => setActiveMenu('rekap')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeMenu === 'rekap'
                    ? theme.subBarActive
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                REKAP ASET
              </button>
            </div>
          </div>
        )}

        {/* Baris 3C: Sub-Menu PENGATURAN */}
        {showPengaturanSubMenu && (
          <div className="bg-slate-100 border-t border-slate-200">
            <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-2 flex items-center gap-1.5 overflow-x-auto">
              <span className="text-[11px] font-bold text-slate-600 uppercase whitespace-nowrap mr-1">
                Pengaturan:
              </span>
              <button
                type="button"
                onClick={() => setActiveMenu('profile')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeMenu === 'profile'
                    ? theme.subBarActive
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                PROFIL, TEMA &amp; KOP
              </button>
              <button
                type="button"
                onClick={() => setActiveMenu('users')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeMenu === 'users'
                    ? theme.subBarActive
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                DATA PENGGUNA
              </button>
              <button
                type="button"
                onClick={() => setActiveMenu('master')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeMenu === 'master'
                    ? theme.subBarActive
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                MASTER KODE 108/2016
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
        {activeMenu === 'home' && (
          <DashboardHome
            profile={profile}
            kibData={kibData}
            session={session}
            onNavigateToKib={(kib) => {
              setActiveKib(kib);
              setActiveMenu('kib');
            }}
            onNavigateMenu={handleDashboardNavigate}
            onLogout={handleLogout}
          />
        )}

        {(activeMenu === 'kib' || activeMenu === 'barang') && (
          <KibDataView
            activeKib={activeKib}
            onSelectKib={setActiveKib}
            kibData={kibData}
            profile={profile}
            masterCodes={masterCodes}
            permendagriMeta={permendagriMeta}
            onAddItem={handleAddKibItem}
            onUpdateItem={handleUpdateKibItem}
            onMoveItemToKib={handleMoveItemToKib}
            onDeleteItem={handleDeleteKibItem}
            onBulkImport={handleBulkImport}
            onAutoSyncLegacy={handleAutoSyncLegacy}
            onOpenCardForAsset={(kib, id) => {
              setFocusedCardAsset({ kib, id });
              setActiveMenu('cards');
            }}
          />
        )}

        {activeMenu === 'cards' && (
          <InventoryCardView
            kibData={kibData}
            profile={profile}
            focusedAsset={focusedCardAsset}
            onClearFocus={() => setFocusedCardAsset(null)}
            onBackToKib={(kib) => {
              setActiveKib(kib);
              setActiveMenu('kib');
            }}
          />
        )}

        {(activeMenu === 'reports' || activeMenu === 'ruangan') && (
          <ReportsAndDocsView
            kibData={kibData}
            profile={profile}
            initialTab={activeMenu === 'ruangan' ? 'ruangan' : reportsTab}
          />
        )}

        {activeMenu === 'rekap' && (
          <RekapAsetView
            kibData={kibData}
            profile={profile}
            onNavigateToKib={(kib) => {
              setActiveKib(kib);
              setActiveMenu('kib');
            }}
          />
        )}

        {activeMenu === 'master' && (
          <MasterKodeView
            codes={masterCodes}
            permendagriMeta={permendagriMeta}
            onAddCode={(newCode) =>
              setMasterCodes((prev) => [
                ...prev.filter((c) => c.kode !== newCode.kode),
                newCode,
              ])
            }
            onUpdateCode={(oldKode, updated) =>
              setMasterCodes((prev) =>
                prev.map((c) => (c.kode === oldKode ? updated : c))
              )
            }
            onDeleteCode={(kode) =>
              setMasterCodes((prev) => prev.filter((c) => c.kode !== kode))
            }
            onReplaceAllCodes={handleReplaceAllMasterCodes}
          />
        )}

        {activeMenu === 'users' && (
          <DataPenggunaView
            users={users}
            session={session}
            profile={profile}
            onSaveUsers={(next) => setUsers(sanitizeUsers(next))}
            onSyncCurrentSession={handleSyncCurrentSession}
          />
        )}

        {activeMenu === 'profile' && (
          <SchoolProfileView
            profile={profile}
            masterCodes={masterCodes}
            permendagriMeta={permendagriMeta}
            focusSection={profileFocusSection}
            onClearFocusSection={() => setProfileFocusSection(null)}
            onSaveProfile={setProfile}
            onReplaceMasterCodes={handleReplaceAllMasterCodes}
            onOpenMasterKodePage={() => setActiveMenu('master')}
          />
        )}
      </main>
    </div>
  );
}
