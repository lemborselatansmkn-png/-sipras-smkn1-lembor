export type KibType = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export type KondisiBarang = 'B' | 'KB' | 'RB';

export type ThemeKey = 'biru' | 'hijau' | 'teal' | 'indigo' | 'merah';

export type UserRole = 'Admin / Pengurus Barang' | 'Kepala Sekolah' | 'Petugas';

export interface UserAccount {
  id: string;
  username: string;
  password: string;
  nama: string;
  role: UserRole;
  nip?: string;
  jabatanDetail?: string;
  avatarDataUrl?: string;
}

export interface AuthSession {
  userId: string;
  username: string;
  nama: string;
  role: UserRole;
  nip?: string;
  avatarDataUrl?: string;
  rememberMe: boolean;
  loggedInAt: string;
}

export interface SchoolProfile {
  namaOpd: string;
  namaUnit: string;
  kodeLokasi: string;
  kabupatenKota: string;
  tahunPencatatan: string;
  unitPengguna: string;
  tempatTtd: string;
  alamatSekolah: string;
  pengurusBarangNama: string;
  pengurusBarangNip: string;
  pengurusBarangJabatanTambahan: string;
  kepalaSekolahNama: string;
  kepalaSekolahNip: string;
  // Official Kop Surat Resmi fields
  kopBaris1: string;
  kopBaris2: string;
  kopBaris3: string;
  kopBaris4: string;
  kopBaris5: string;
  kopEmail: string;
  kopAlamat: string;
  logoKiriDataUrl?: string;
  logoKananDataUrl?: string;
  kopCustomImageDataUrl?: string;
  useCustomKopImage?: boolean;
  showKopInReports: boolean;
  // Appearance & Login / Dashboard Theme Settings
  themeColor?: ThemeKey;
  loginBgColor?: string;
  loginBgImageDataUrl?: string;
  dashboardBgColor?: string;
  dashboardBgImageDataUrl?: string;
}

export interface PermendagriCode {
  kode: string;
  nama: string;
  kib: KibType;
  kelompok: string;
  satuanDefault?: string;
}

export interface PermendagriMeta {
  totalCodes: number;
  lastUpdated: string;
  sourceFileName?: string;
}

export interface KibAItem {
  id: string;
  noUrut: number;
  namaBarang: string;
  kodeBarang: string;
  nomorRegister: string;
  luas: number;
  tahunPengadaan: string;
  letakAlamat: string;
  statusHak: string;
  sertifikatTanggal: string;
  sertifikatNomor: string;
  penggunaan: string;
  asalUsul: string;
  harga: number;
  keterangan: string;
  kondisi?: KondisiBarang;
}

export interface KibBItem {
  id: string;
  noUrut: number;
  kodeBarang: string;
  namaBarang: string;
  nomorRegister: string;
  merekTipe: string;
  ukuranCC: string;
  bahan: string;
  tahunPembelian: string;
  nomorPabrik: string;
  nomorRangka: string;
  nomorMesin: string;
  nomorPolisi: string;
  nomorBpkb: string;
  asalUsul: string;
  harga: number;
  keterangan: string;
  jumlah?: number;
  hargaSatuan?: number;
  kondisi?: KondisiBarang;
  ruangan?: string;
}

export interface KibCItem {
  id: string;
  noUrut: number;
  namaBarang: string;
  kodeBarang: string;
  nomorRegister: string;
  kondisiBangunan: KondisiBarang | string;
  konstruksiBertingkat: string;
  konstruksiBeton: string;
  luasLantai: number;
  letakAlamat: string;
  dokumenTanggal: string;
  dokumenNomor: string;
  luasTanah: number;
  statusTanah: string;
  nomorKodeTanah: string;
  asalUsul: string;
  harga: number;
  keterangan: string;
  tahunPerolehan?: string;
}

export interface KibDItem {
  id: string;
  noUrut: number;
  namaBarang: string;
  kodeBarang: string;
  nomorRegister: string;
  konstruksi: string;
  panjang: number;
  lebar: number;
  luas: number;
  letakLokasi: string;
  dokumenTanggal: string;
  dokumenNomor: string;
  statusTanah: string;
  nomorKodeTanah: string;
  asalUsul: string;
  harga: number;
  kondisi: KondisiBarang | string;
  keterangan: string;
  tahunPerolehan?: string;
}

export interface KibEItem {
  id: string;
  noUrut: number;
  namaBarang: string;
  kodeBarang: string;
  nomorRegister: string;
  bukuJudulPencipta: string;
  bukuSpesifikasi: string;
  kesenianAsalDaerah: string;
  kesenianPencipta: string;
  kesenianBahan: string;
  hewanJenis: string;
  hewanUkuran: string;
  jumlah: number;
  tahunCetakPembelian: string;
  asalUsul: string;
  harga: number;
  keterangan: string;
  hargaSatuan?: number;
  kondisi?: KondisiBarang;
}

export interface KibFItem {
  id: string;
  noUrut: number;
  namaBarang: string;
  bangunan: string;
  konstruksiBertingkat: string;
  konstruksiBeton: string;
  luas: number;
  letakAlamat: string;
  dokumenTanggal: string;
  dokumenNomor: string;
  tanggalMulai: string;
  statusTanah: string;
  nomorKodeTanah: string;
  asalUsulPembiayaan: string;
  nilaiKontrak: number;
  keterangan: string;
  kodeBarang?: string;
  nomorRegister?: string;
  tahunMulai?: string;
}

export interface KibDataMap {
  A: KibAItem[];
  B: KibBItem[];
  C: KibCItem[];
  D: KibDItem[];
  E: KibEItem[];
  F: KibFItem[];
}

export type AnyKibItem =
  | KibAItem
  | KibBItem
  | KibCItem
  | KibDItem
  | KibEItem
  | KibFItem;

export const KIB_METADATA: Record<
  KibType,
  {
    code: KibType;
    shortTitle: string;
    officialTitle: string;
    buttonLabel: string;
    golonganKode: string;
    description: string;
  }
> = {
  A: {
    code: 'A',
    shortTitle: 'TANAH',
    officialTitle: 'KARTU INVENTARIS BARANG (KIB) A',
    buttonLabel: 'KIB A - TANAH',
    golonganKode: '1.3.1',
    description: 'Tanah persil, tanah bangunan sekolah, lapangan, dan lahan pertanian/praktik',
  },
  B: {
    code: 'B',
    shortTitle: 'PERALATAN DAN MESIN',
    officialTitle: 'KARTU INVENTARIS BARANG (KIB) B',
    buttonLabel: 'KIB B - PERALATAN DAN MESIN',
    golonganKode: '1.3.2',
    description: 'Alat praktik kejuruan, komputer, meubelair, kendaraan dinas, dan peralatan kantor',
  },
  C: {
    code: 'C',
    shortTitle: 'GEDUNG DAN BANGUNAN',
    officialTitle: 'KARTU INVENTARIS BARANG (KIB) C',
    buttonLabel: 'KIB C - GEDUNG DAN BANGUNAN',
    golonganKode: '1.3.3',
    description: 'Ruang kelas, bengkel/lab praktik, kantor sekolah, perpustakaan, dan bangunan penunjang',
  },
  D: {
    code: 'D',
    shortTitle: 'JALAN, IRIGASI DAN JARINGAN',
    officialTitle: 'KARTU INVENTARIS BARANG (KIB) D',
    buttonLabel: 'KIB D - JALAN, IRIGASI DAN JARINGAN',
    golonganKode: '1.3.4',
    description: 'Jalan lingkungan sekolah, saluran drainase/irigasi, instalasi air bersih, dan jaringan listrik/internet',
  },
  E: {
    code: 'E',
    shortTitle: 'ASET TETAP LAINNYA',
    officialTitle: 'KARTU INVENTARIS BARANG (KIB) E',
    buttonLabel: 'KIB E - ASET TETAP LAINNYA',
    golonganKode: '1.3.5',
    description: 'Buku perpustakaan, barang kesenian/kebudayaan, koleksi hewan ternak, dan tanaman',
  },
  F: {
    code: 'F',
    shortTitle: 'KONSTRUKSI DALAM PENGERJAAN',
    officialTitle: 'KARTU INVENTARIS BARANG (KIB) F',
    buttonLabel: 'KIB F - KONSTRUKSI DALAM PENGERJAAN',
    golonganKode: '1.3.6',
    description: 'Pembangunan gedung, rehabilitasi, atau infrastruktur yang masih dalam tahap pengerjaan',
  },
};
