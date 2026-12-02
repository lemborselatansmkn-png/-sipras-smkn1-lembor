import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AuthSession,
  SchoolProfile,
  UserAccount,
  UserRole,
} from '../types/bmd';
import { createId } from '../utils/formatters';

interface DataPenggunaViewProps {
  users: UserAccount[];
  session: AuthSession;
  profile: SchoolProfile;
  onSaveUsers: (next: UserAccount[]) => void;
  onSyncCurrentSession: (updatedUser: UserAccount) => void;
}

const ALLOWED_ROLES: UserRole[] = [
  'Admin / Pengurus Barang',
  'Kepala Sekolah',
  'Petugas',
];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file'));
    reader.readAsDataURL(file);
  });
}

export const DataPenggunaView: React.FC<DataPenggunaViewProps> = ({
  users,
  session,
  profile,
  onSaveUsers,
  onSyncCurrentSession,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);

  const [username, setUsername] = useState('');
  const [nama, setNama] = useState('');
  const [role, setRole] = useState<UserRole>('Petugas');
  const [nip, setNip] = useState('');
  const [jabatanDetail, setJabatanDetail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [avatarDataUrl, setAvatarDataUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const openAdd = () => {
    setEditingUser(null);
    setUsername('');
    setNama('');
    setRole('Petugas');
    setNip('');
    setJabatanDetail('');
    setNewPassword('');
    setAvatarDataUrl('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (u: UserAccount) => {
    setEditingUser(u);
    setUsername(u.username);
    setNama(u.nama);
    setRole(u.role);
    setNip(u.nip || '');
    setJabatanDetail(u.jabatanDetail || '');
    setNewPassword('');
    setAvatarDataUrl(u.avatarDataUrl || '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const url = await readFileAsDataUrl(file);
      setAvatarDataUrl(url);
    } catch {
      // Ignore read errors
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanUsername = username.trim().toLowerCase();
    if (!cleanUsername || !nama.trim()) {
      setFormError('Username dan Nama lengkap wajib diisi.');
      return;
    }
    if (cleanUsername === 'operator' || String(role).toLowerCase().includes('operator')) {
      setFormError('Akun atau role tersebut tidak diizinkan. Gunakan Admin, Kepala Sekolah, atau Petugas.');
      return;
    }

    const duplicate = users.find(
      (u) =>
        u.username.trim().toLowerCase() === cleanUsername &&
        u.id !== editingUser?.id
    );
    if (duplicate) {
      setFormError(`Username "${cleanUsername}" sudah digunakan oleh akun lain.`);
      return;
    }

    if (!editingUser && !newPassword.trim()) {
      setFormError('Password baru wajib diisi saat menambah pengguna.');
      return;
    }

    if (editingUser) {
      const updatedUser: UserAccount = {
        ...editingUser,
        username: cleanUsername,
        nama: nama.trim(),
        role,
        nip: nip.trim(),
        jabatanDetail: jabatanDetail.trim(),
        avatarDataUrl,
        password: newPassword.trim() ? newPassword.trim() : editingUser.password,
      };
      const next = users.map((u) => (u.id === editingUser.id ? updatedUser : u));
      onSaveUsers(next);
      if (session.userId === updatedUser.id) {
        onSyncCurrentSession(updatedUser);
      }
      setNotice(`Data pengguna "${updatedUser.nama}" berhasil diperbarui.`);
    } else {
      const created: UserAccount = {
        id: createId('usr'),
        username: cleanUsername,
        password: newPassword.trim(),
        nama: nama.trim(),
        role,
        nip: nip.trim(),
        jabatanDetail: jabatanDetail.trim(),
        avatarDataUrl,
      };
      onSaveUsers([...users, created]);
      setNotice(`Pengguna baru "${created.nama}" berhasil ditambahkan.`);
    }
    setModalOpen(false);
  };

  const handleDelete = (u: UserAccount) => {
    if (u.id === session.userId) {
      setNotice('Akun yang sedang aktif login tidak dapat dihapus.');
      return;
    }
    const adminCount = users.filter((x) => x.role === 'Admin / Pengurus Barang').length;
    if (u.role === 'Admin / Pengurus Barang' && adminCount <= 1) {
      setNotice('Minimal harus tersisa 1 akun Admin / Pengurus Barang.');
      return;
    }
    onSaveUsers(users.filter((x) => x.id !== u.id));
    setNotice(`Akun "${u.nama}" dihapus.`);
  };

  return (
    <div className="max-w-5xl space-y-5">
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Data Pengguna &amp; Pejabat Pengelola SIPRAS
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Daftar akun resmi aktif: Admin / Pengurus Barang, Kepala Sekolah, dan Petugas (tanpa
            menampilkan password).
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          TAMBAH PENGGUNA
        </button>
      </section>

      {notice && (
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs rounded-lg">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{notice}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Ringkasan Pejabat Penandatangan Sekolah */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="text-[11px] font-bold text-blue-700 uppercase">
            Pengurus Barang Sekolah
          </div>
          <div className="font-display text-base font-bold text-slate-900">
            {profile.pengurusBarangNama}
          </div>
          <div className="font-mono-tabular text-xs text-slate-600">
            NIP. {profile.pengurusBarangNip || '-'}
          </div>
          <div className="text-xs text-slate-500">{profile.namaUnit}</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="text-[11px] font-bold text-blue-700 uppercase">Kepala Sekolah</div>
          <div className="font-display text-base font-bold text-slate-900">
            {profile.kepalaSekolahNama}
          </div>
          <div className="font-mono-tabular text-xs text-slate-600">
            NIP. {profile.kepalaSekolahNip || '-'}
          </div>
          <div className="text-xs text-slate-500">{profile.namaUnit}</div>
        </div>
      </section>

      {/* Tabel Data Pengguna (Password TIDAK PERNAH ditampilkan) */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-800 font-bold text-left">
                <th className="px-4 py-3">Pengguna</th>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Role / Jabatan</th>
                <th className="px-4 py-3">NIP</th>
                <th className="px-4 py-3">Keterangan Jabatan</th>
                <th className="px-4 py-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = u.id === session.userId;
                return (
                  <tr key={u.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {u.avatarDataUrl ? (
                          <img
                            src={u.avatarDataUrl}
                            alt={u.nama}
                            className="w-8 h-8 rounded-full object-cover border border-slate-300"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-xs">
                            {u.nama.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-slate-900">{u.nama}</div>
                          {isSelf && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                              <UserCheck className="w-3 h-3" />
                              Sedang Login
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono-tabular font-semibold text-slate-800">
                      {u.username}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 bg-slate-50 font-semibold text-slate-800">
                        <ShieldCheck className="w-3 h-3 text-blue-700" />
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-slate-600">
                      {u.nip || '-'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{u.jabatanDetail || '-'}</td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => handleDelete(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Hapus
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-slate-900">
                {editingUser ? 'Edit Data Pengguna' : 'Tambah Pengguna Baru'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            {formError && (
              <div className="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 text-red-800 text-xs rounded">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-3.5 text-xs">
              <div className="flex items-center gap-3">
                {avatarDataUrl ? (
                  <img
                    src={avatarDataUrl}
                    alt="Foto Profil"
                    className="w-12 h-12 rounded-full object-cover border border-slate-300"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-600">
                    {(nama || 'U').charAt(0).toUpperCase()}
                  </div>
                )}
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 rounded-md font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload Foto Profil
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Username</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full font-mono-tabular px-3 py-2 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nama Tampilan</label>
                  <input
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
                  >
                    {ALLOWED_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">NIP</label>
                  <input
                    type="text"
                    value={nip}
                    onChange={(e) => setNip(e.target.value)}
                    className="w-full font-mono-tabular px-3 py-2 border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Keterangan Jabatan
                </label>
                <input
                  type="text"
                  value={jabatanDetail}
                  onChange={(e) => setJabatanDetail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {editingUser ? 'Ganti Password (kosongkan jika tidak diubah)' : 'Password Baru'}
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={editingUser ? '••••••••' : 'Masukkan password'}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-md font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-md font-semibold cursor-pointer"
                >
                  Simpan Pengguna
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
