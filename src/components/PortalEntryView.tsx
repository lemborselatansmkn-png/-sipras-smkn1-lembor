import React, { useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  HelpCircle,
  Lock,
  LogIn,
  User,
  X,
} from 'lucide-react';
import { AuthSession, SchoolProfile, UserAccount } from '../types/bmd';

interface PortalEntryViewProps {
  profile: SchoolProfile;
  users: UserAccount[];
  onLoginSuccess: (session: AuthSession) => void;
}

const SCHOOL_LOGO_URL = '/assets/aistudio/IMG-20261126-WA6151_0201e379.jpg';
const LOGIN_SIDE_PHOTO_URL = '/assets/aistudio/Screenshot_2026-12-02_152617_bf638385.png';

export const PortalEntryView: React.FC<PortalEntryViewProps> = ({
  profile,
  users,
  onLoginSuccess,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showForgotInfo, setShowForgotInfo] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanUser = username.trim().toLowerCase();
    // Explicitly forbid legacy "operator" account permanently
    if (!cleanUser || cleanUser === 'operator') {
      setErrorMsg('Username atau Password Salah, Coba Lagi');
      return;
    }

    const found = users.find(
      (u) =>
        u.username.trim().toLowerCase() === cleanUser &&
        u.password === password &&
        !String(u.role || '').toLowerCase().includes('operator')
    );

    if (!found) {
      setErrorMsg('Username atau Password Salah, Coba Lagi');
      return;
    }

    onLoginSuccess({
      userId: found.id,
      username: found.username,
      nama: found.nama,
      role: found.role,
      nip: found.nip,
      avatarDataUrl: found.avatarDataUrl,
      rememberMe,
      loggedInAt: new Date().toISOString(),
    });
  };

  const bgColor = profile.loginBgColor || '#1e3a8a';
  const bgImage = profile.loginBgImageDataUrl;

  return (
    <div
      className="min-h-screen relative flex items-center justify-center py-8 px-4 sm:px-6 overflow-y-auto"
      style={{
        backgroundColor: bgColor,
        backgroundImage: bgImage
          ? `linear-gradient(to bottom, rgba(15, 23, 42, 0.72), rgba(15, 23, 42, 0.78)), url(${bgImage})`
          : `radial-gradient(circle at top right, rgba(255,255,255,0.14), transparent 45%), linear-gradient(160deg, ${bgColor} 0%, #0f172a 100%)`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Clean Login Layout (Tanpa Kop Surat): Foto Sekolah di Samping Kiri + Kotak Login di Kanan */}
      <div className="w-full max-w-5xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Samping Kiri: Foto Sekolah + Judul SIPRAS */}
        <div className="lg:col-span-7 bg-gradient-to-br from-blue-950 via-slate-900 to-blue-900 p-5 sm:p-7 flex flex-col justify-between gap-5 text-white">
          <div className="flex items-center gap-3.5">
            <div className="bg-white rounded-xl p-1.5 shadow-md shrink-0">
              <img
                src={SCHOOL_LOGO_URL}
                alt="Logo SMK Negeri 1 Lembor Selatan"
                className="w-14 h-14 sm:w-16 sm:h-16 object-contain block rounded-lg"
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                SIPRAS
              </h1>
              <p className="font-display text-xs sm:text-sm font-bold tracking-wide text-blue-200 uppercase">
                SISTEM INFORMASI SARANA DAN PRASARANA SEKOLAH
              </p>
              <p className="text-xs text-slate-300 mt-0.5">
                {profile.namaUnit || 'SMKN 1 Lembor Selatan'}
              </p>
            </div>
          </div>

          <div className="rounded-xl overflow-hidden border-2 border-white/20 shadow-xl bg-slate-950">
            <img
              src={LOGIN_SIDE_PHOTO_URL}
              alt="Keluarga Besar SMKN 1 Lembor Selatan"
              className="w-full aspect-[16/10] object-cover object-center block"
            />
          </div>

          <div className="text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
            <span className="font-semibold text-white">
              {profile.namaUnit || 'SMKN 1 Lembor Selatan'}
            </span>
            <span>Inventaris Aset Berbasis KIB A s/d F &amp; Permendagri 108/2016</span>
          </div>
        </div>

        {/* Samping Kanan: Form Login */}
        <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-center space-y-5 bg-white">
          <div className="text-center space-y-2 border-b border-slate-100 pb-4">
            <div className="inline-flex items-center justify-center bg-slate-50 border border-slate-200 rounded-2xl p-1.5 shadow-xs mx-auto lg:hidden">
              <img
                src={SCHOOL_LOGO_URL}
                alt="Logo SMK Negeri 1 Lembor Selatan"
                className="w-16 h-16 object-contain block rounded-xl"
              />
            </div>
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              SELAMAT DATANG, SILAHKAN LOGIN
            </h2>
            <p className="text-xs text-slate-500">
              Masukkan username dan password akun pengelola sarana prasarana sekolah
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-300 text-red-800 text-xs font-semibold"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5"
              >
                USERNAME
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="Ketik username..."
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold text-slate-700 uppercase tracking-wide"
                >
                  PASSWORD
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
                >
                  {showPassword ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      SEMBUNYIKAN PASSWORD
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      LIHAT PASSWORD
                    </>
                  )}
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="Ketik password..."
                  className="w-full pl-9 pr-10 py-2.5 text-sm border border-slate-300 rounded-lg bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute right-2.5 top-2.5 p-0.5 text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span className="font-medium">Ingat Saya</span>
              </label>

              <button
                type="button"
                onClick={() => setShowForgotInfo(true)}
                className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-blue-700 cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                LUPA PASSWORD? Hubungi Admin
              </button>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold tracking-wide rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              MASUK
            </button>
          </form>

          {showForgotInfo && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-slate-700 space-y-1 relative">
              <button
                type="button"
                onClick={() => setShowForgotInfo(false)}
                aria-label="Tutup bantuan"
                className="absolute top-2 right-2 text-slate-500 hover:text-slate-800"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <div className="font-bold text-blue-900">Bantuan Reset Password</div>
              <p>
                Silakan hubungi <strong>Admin / Pengurus Barang</strong> (
                <strong>{profile.pengurusBarangNama}</strong>) atau melalui email sekolah{' '}
                <strong>{profile.kopEmail}</strong> untuk mengatur ulang password akun Anda.
              </p>
            </div>
          )}

          {/* Akun Demo */}
          <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
            <div className="font-bold text-slate-700">Akun Demo:</div>
            <div className="grid grid-cols-1 gap-1 font-mono-tabular">
              <div className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1">
                <span className="font-sans font-semibold text-slate-700">Admin:</span> admin /
                admin123
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1">
                <span className="font-sans font-semibold text-slate-700">Kepsek:</span> kepsek /
                kepsek123
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1">
                <span className="font-sans font-semibold text-slate-700">Petugas:</span> petugas /
                petugas123
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
