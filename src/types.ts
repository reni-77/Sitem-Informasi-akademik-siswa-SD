export type Peran = 'admin' | 'guru' | 'siswa';

export type JenisPenilaian = 'tugas' | 'UTS' | 'UAS';

export type PageId =
  | 'login'
  | 'dashboard-admin'
  | 'kelola-siswa'
  | 'dashboard-guru'
  | 'input-nilai'
  | 'rekap-nilai'
  | 'dashboard-siswa';

export interface UserProfile {
  uid: string;
  nama: string;
  email: string;
  peran: Peran;
  kelasId: string;
}

export interface KelasData {
  id: string;
  namaKelas: string;
  tahunAjaran: string;
  waliKelasId: string;
}

export interface SiswaData {
  id: string;
  nis: string;
  nama: string;
  kelasId: string;
  userId: string;
}

export interface NilaiData {
  id: string;
  siswaId: string;
  siswaUid: string;
  mapel: string;
  jenis: JenisPenilaian;
  skor: number;
  guruId: string;
  kelasId: string;
  tanggal: Date | null;
}

export interface MapelTheme {
  nama: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  accentBg: string;
}

export const DAFTAR_MAPEL: MapelTheme[] = [
  {
    nama: 'Pendidikan Agama',
    bgClass: 'bg-[#FEF3C7]/60',
    textClass: 'text-[#92400E]',
    borderClass: 'border-[#FDE68A]',
    accentBg: 'bg-[#FDE68A]',
  },
  {
    nama: 'Pendidikan Pancasila',
    bgClass: 'bg-[#FFE4EC]/65',
    textClass: 'text-[#9D174D]',
    borderClass: 'border-[#FBCFE8]',
    accentBg: 'bg-[#FBCFE8]',
  },
  {
    nama: 'Bahasa Indonesia',
    bgClass: 'bg-[#E0F2FE]/70',
    textClass: 'text-[#075985]',
    borderClass: 'border-[#BAE6FD]',
    accentBg: 'bg-[#BAE6FD]',
  },
  {
    nama: 'Matematika',
    bgClass: 'bg-[#EDE9FE]/70',
    textClass: 'text-[#5B21B6]',
    borderClass: 'border-[#DDD6FE]',
    accentBg: 'bg-[#DDD6FE]',
  },
  {
    nama: 'IPAS',
    bgClass: 'bg-[#D1FAE5]/65',
    textClass: 'text-[#065F46]',
    borderClass: 'border-[#A7F3D0]',
    accentBg: 'bg-[#A7F3D0]',
  },
  {
    nama: 'Seni Budaya & Prakarya',
    bgClass: 'bg-[#FFEDD5]/70',
    textClass: 'text-[#9A3412]',
    borderClass: 'border-[#FED7AA]',
    accentBg: 'bg-[#FED7AA]',
  },
  {
    nama: 'PJOK',
    bgClass: 'bg-[#CCFBF1]/70',
    textClass: 'text-[#115E59]',
    borderClass: 'border-[#99F6E4]',
    accentBg: 'bg-[#99F6E4]',
  },
  {
    nama: 'Bahasa Inggris',
    bgClass: 'bg-[#FCE7F3]/70',
    textClass: 'text-[#831843]',
    borderClass: 'border-[#F9A8D4]',
    accentBg: 'bg-[#F9A8D4]',
  },
];

export const KELAS_STANDAR: Array<{ id: string; namaKelas: string }> = [
  { id: 'kelas_1', namaKelas: 'Kelas 1' },
  { id: 'kelas_2', namaKelas: 'Kelas 2' },
  { id: 'kelas_3', namaKelas: 'Kelas 3' },
  { id: 'kelas_4', namaKelas: 'Kelas 4' },
  { id: 'kelas_5', namaKelas: 'Kelas 5' },
  { id: 'kelas_6', namaKelas: 'Kelas 6' },
];

export const JENIS_PENILAIAN_OPTIONS: Array<{ value: JenisPenilaian; label: string }> = [
  { value: 'tugas', label: 'Tugas' },
  { value: 'UTS', label: 'UTS' },
  { value: 'UAS', label: 'UAS' },
];
