import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Pencil,
  Plus,
  School,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  OperationType,
  createAuthAccountAsAdmin,
  db,
  handleFirestoreError,
  translateAuthError,
} from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  KELAS_STANDAR,
  KelasData,
  PageId,
  Peran,
  SiswaData,
  UserProfile,
} from '../types';
import { MascotBadge } from '../components/SchoolDecorations';

interface DashboardAdminPageProps {
  onNavigate: (page: PageId) => void;
}

export function DashboardAdminPage({ onNavigate }: DashboardAdminPageProps) {
  const { userProfile } = useAuth();
  const [kelasList, setKelasList] = useState<KelasData[]>([]);
  const [siswaList, setSiswaList] = useState<SiswaData[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Modal Tambah/Edit Akun Pengguna (Guru / Admin)
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [formNama, setFormNama] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formPeran, setFormPeran] = useState<Peran>('guru');
  const [formKelasId, setFormKelasId] = useState('kelas_1');
  const [savingUser, setSavingUser] = useState(false);

  // Modal Edit Kelas
  const [editingKelas, setEditingKelas] = useState<KelasData | null>(null);
  const [kelasTahun, setKelasTahun] = useState('2026/2027');
  const [kelasWaliId, setKelasWaliId] = useState('');
  const [savingKelas, setSavingKelas] = useState(false);

  // Modal Konfirmasi Hapus Pengguna
  const [deletingUser, setDeletingUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    setLoading(true);
    const unsubKelas = onSnapshot(
      collection(db, 'kelas'),
      (snap) => {
        const items: KelasData[] = snap.docs
          .map((d) => ({
            id: d.id,
            namaKelas: String(d.data().namaKelas || ''),
            tahunAjaran: String(d.data().tahunAjaran || '2026/2027'),
            waliKelasId: String(d.data().waliKelasId || ''),
          }))
          .sort((a, b) => a.namaKelas.localeCompare(b.namaKelas));
        setKelasList(items);
        setLoading(false);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'kelas')
    );

    const unsubSiswa = onSnapshot(
      collection(db, 'siswa'),
      (snap) => {
        setSiswaList(
          snap.docs.map((d) => ({
            id: d.id,
            nis: String(d.data().nis || ''),
            nama: String(d.data().nama || ''),
            kelasId: String(d.data().kelasId || ''),
            userId: String(d.data().userId || ''),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'siswa')
    );

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const items: UserProfile[] = snap.docs
          .map((d) => ({
            uid: d.id,
            nama: String(d.data().nama || ''),
            email: String(d.data().email || ''),
            peran: (d.data().peran as Peran) || 'siswa',
            kelasId: String(d.data().kelasId || ''),
          }))
          .sort((a, b) => a.peran.localeCompare(b.peran) || a.nama.localeCompare(b.nama));
        setUsersList(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );

    return () => {
      unsubKelas();
      unsubSiswa();
      unsubUsers();
    };
  }, []);

  const guruList = usersList.filter((u) => u.peran === 'guru');

  const handleSeedKelas = async () => {
    setStatusMsg(null);
    try {
      for (const k of KELAS_STANDAR) {
        await setDoc(
          doc(db, 'kelas', k.id),
          {
            namaKelas: k.namaKelas,
            tahunAjaran: '2026/2027',
            waliKelasId: '',
          },
          { merge: true }
        );
      }
      setStatusMsg({
        type: 'success',
        text: 'Kelas 1 sampai Kelas 6 berhasil disiapkan!',
      });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: translateAuthError(err),
      });
    }
  };

  const openAddUserModal = () => {
    setEditingUser(null);
    setFormNama('');
    setFormEmail('');
    setFormPassword('');
    setFormPeran('guru');
    setFormKelasId(kelasList[0]?.id || 'kelas_1');
    setUserModalOpen(true);
  };

  const openEditUserModal = (user: UserProfile) => {
    setEditingUser(user);
    setFormNama(user.nama);
    setFormEmail(user.email);
    setFormPassword('');
    setFormPeran(user.peran);
    setFormKelasId(user.kelasId || kelasList[0]?.id || 'kelas_1');
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    if (!formNama.trim()) {
      setStatusMsg({ type: 'error', text: 'Nama lengkap wajib diisi.' });
      return;
    }
    if (!formEmail.trim()) {
      setStatusMsg({ type: 'error', text: 'Email wajib diisi.' });
      return;
    }

    setSavingUser(true);
    try {
      const assignedKelasId = formPeran === 'admin' ? '' : formKelasId;

      if (editingUser) {
        await updateDoc(doc(db, 'users', editingUser.uid), {
          nama: formNama.trim(),
          email: formEmail.trim(),
          peran: formPeran,
          kelasId: assignedKelasId,
        });
        if (formPeran === 'guru' && assignedKelasId) {
          const targetKelas = kelasList.find((k) => k.id === assignedKelasId);
          if (targetKelas) {
            await updateDoc(doc(db, 'kelas', assignedKelasId), {
              waliKelasId: editingUser.uid,
            });
          }
        }
        setStatusMsg({
          type: 'success',
          text: `Data akun ${formNama.trim()} berhasil diperbarui.`,
        });
      } else {
        if (formPassword.length < 6) {
          setStatusMsg({
            type: 'error',
            text: 'Kata sandi minimal 6 karakter.',
          });
          setSavingUser(false);
          return;
        }
        // Pastikan kelas tersedia sebelum menautkan guru
        if (assignedKelasId && !kelasList.some((k) => k.id === assignedKelasId)) {
          const std = KELAS_STANDAR.find((k) => k.id === assignedKelasId);
          if (std) {
            await setDoc(doc(db, 'kelas', std.id), {
              namaKelas: std.namaKelas,
              tahunAjaran: '2026/2027',
              waliKelasId: '',
            });
          }
        }

        const newUid = await createAuthAccountAsAdmin(formEmail, formPassword);
        await setDoc(doc(db, 'users', newUid), {
          nama: formNama.trim(),
          email: formEmail.trim(),
          peran: formPeran,
          kelasId: assignedKelasId,
        });

        if (formPeran === 'guru' && assignedKelasId) {
          await updateDoc(doc(db, 'kelas', assignedKelasId), {
            waliKelasId: newUid,
          });
        }

        setStatusMsg({
          type: 'success',
          text: `Akun ${formPeran === 'guru' ? 'Guru' : 'Admin'} atas nama ${formNama.trim()} berhasil dibuat.`,
        });
      }

      setUserModalOpen(false);
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: translateAuthError(err),
      });
    } finally {
      setSavingUser(false);
    }
  };

  const handleSaveKelas = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingKelas) return;
    setSavingKelas(true);
    setStatusMsg(null);
    try {
      await updateDoc(doc(db, 'kelas', editingKelas.id), {
        tahunAjaran: kelasTahun.trim() || '2026/2027',
        waliKelasId: kelasWaliId,
      });
      if (kelasWaliId) {
        await updateDoc(doc(db, 'users', kelasWaliId), {
          kelasId: editingKelas.id,
        });
      }
      setStatusMsg({
        type: 'success',
        text: `Pengaturan ${editingKelas.namaKelas} berhasil disimpan.`,
      });
      setEditingKelas(null);
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: translateAuthError(err),
      });
    } finally {
      setSavingKelas(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deletingUser) return;
    try {
      await deleteDoc(doc(db, 'users', deletingUser.uid));
      setStatusMsg({
        type: 'success',
        text: `Profil akun ${deletingUser.nama} berhasil dihapus dari sistem.`,
      });
      setDeletingUser(null);
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: translateAuthError(err),
      });
      setDeletingUser(null);
    }
  };

  const getKelasName = (kelasId: string) => {
    if (!kelasId) return '—';
    return (
      kelasList.find((k) => k.id === kelasId)?.namaKelas ||
      KELAS_STANDAR.find((k) => k.id === kelasId)?.namaKelas ||
      kelasId
    );
  };

  const getGuruName = (uid: string) => {
    if (!uid) return 'Belum ditentukan';
    return usersList.find((u) => u.uid === uid)?.nama || 'Guru Terdaftar';
  };

  return (
    <div className="space-y-8">
      {/* Banner Sapaan Admin */}
      <section className="bg-gradient-to-r from-[#FFE4EC]/80 via-[#F5F3FF]/80 to-[#E0F2FE]/80 border border-[#FBCFE8] rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <MascotBadge size="lg" />
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#9D174D]">
              Panel Pengelola Sekolah Dasar
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#2D2A3E]">
              Halo, Admin!
            </h2>
            <p className="text-sm text-[#5C5873] max-w-xl">
              Kelola data kelas 1 sampai 6, akun guru, dan data seluruh siswa
              agar proses belajar mengajar berjalan tertib.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('kelola-siswa')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#F43F5E] hover:bg-[#E11D48] text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <Users className="w-4 h-4" />
            Buka Kelola Siswa
          </button>
        </div>
      </section>

      {statusMsg && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 p-4 rounded-2xl border text-sm ${
            statusMsg.type === 'success'
              ? 'bg-[#D1FAE5]/70 border-[#A7F3D0] text-[#065F46]'
              : 'bg-[#FFE4EC]/80 border-[#F9A8D4] text-[#9D174D]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            aria-label="Tutup pesan"
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Kartu Ringkasan KPI */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#FBCFE8] rounded-3xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6E6A85]">
              Total Siswa Terdaftar
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#FFE4EC] text-[#9D174D] flex items-center justify-center">
              <GraduationCap className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="font-mono-num text-3xl font-bold text-[#2D2A3E]">
            {siswaList.length}
          </div>
          <div className="text-xs text-[#7D7893]">Tersebar di Kelas 1–6</div>
        </div>

        <div className="bg-white border border-[#BAE6FD] rounded-3xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6E6A85]">
              Jumlah Kelas Aktif
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#E0F2FE] text-[#075985] flex items-center justify-center">
              <School className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="font-mono-num text-3xl font-bold text-[#2D2A3E]">
            {kelasList.length}
          </div>
          <div className="text-xs text-[#7D7893]">Tingkat Kelas 1 s.d. 6</div>
        </div>

        <div className="bg-white border border-[#DDD6FE] rounded-3xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6E6A85]">
              Jumlah Akun Guru
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#EDE9FE] text-[#5B21B6] flex items-center justify-center">
              <UserCheck className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="font-mono-num text-3xl font-bold text-[#2D2A3E]">
            {guruList.length}
          </div>
          <div className="text-xs text-[#7D7893]">Wali kelas & pengajar</div>
        </div>

        <div className="bg-white border border-[#A7F3D0] rounded-3xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6E6A85]">
              Tahun Ajaran
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#D1FAE5] text-[#065F46] flex items-center justify-center">
              <BookOpen className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="font-mono-num text-2xl font-bold text-[#2D2A3E] pt-1">
            {kelasList[0]?.tahunAjaran || '2026/2027'}
          </div>
          <div className="text-xs text-[#7D7893]">Semester Berjalan</div>
        </div>
      </section>

      {/* Manajemen Kelas 1 sampai 6 */}
      <section className="bg-white border border-[#EFE6EE] rounded-3xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#2D2A3E]">
              Daftar Kelas 1 sampai 6
            </h3>
            <p className="text-xs sm:text-sm text-[#6E6A85]">
              Atur tahun ajaran dan wali kelas untuk setiap tingkat sekolah dasar.
            </p>
          </div>
          {kelasList.length < 6 && (
            <button
              type="button"
              onClick={handleSeedKelas}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#075985] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Siapkan Kelas 1–6 Otomatis
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-28 rounded-2xl bg-[#F7F3F8] animate-pulse"
              />
            ))}
          </div>
        ) : kelasList.length === 0 ? (
          <div className="rounded-2xl bg-[#FEF3C7]/45 border border-[#FDE68A] p-6 text-center space-y-3">
            <p className="text-sm font-medium text-[#92400E]">
              Belum ada data kelas tersimpan. Klik tombol di atas untuk membuat
              Kelas 1 sampai Kelas 6 secara instan.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {kelasList.map((kelas) => {
              const countSiswa = siswaList.filter(
                (s) => s.kelasId === kelas.id
              ).length;
              return (
                <div
                  key={kelas.id}
                  className="rounded-2xl border border-[#EFE6EE] bg-[#FFFDF9] p-4 flex flex-col justify-between gap-3 hover:border-[#DDD6FE] transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-display font-bold text-base text-[#2D2A3E]">
                        {kelas.namaKelas}
                      </div>
                      <div className="text-xs text-[#6E6A85] mt-0.5 flex items-center gap-1.5">
                        <span className="font-mono-num">{kelas.tahunAjaran}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{countSiswa} siswa</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingKelas(kelas);
                        setKelasTahun(kelas.tahunAjaran);
                        setKelasWaliId(kelas.waliKelasId);
                      }}
                      className="p-2 rounded-xl bg-white border border-[#EFE6EE] text-[#5C5873] hover:text-[#2D2A3E] hover:bg-[#EDE9FE]/50 transition-colors cursor-pointer"
                      aria-label={`Ubah ${kelas.namaKelas}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-xs text-[#5C5873] pt-2 border-t border-[#F3ECF2] truncate">
                    Wali Kelas:{' '}
                    <span className="font-semibold text-[#2D2A3E]">
                      {getGuruName(kelas.waliKelasId)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Manajemen Akun Pengguna (Guru & Admin) */}
      <section className="bg-white border border-[#EFE6EE] rounded-3xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#2D2A3E]">
              Kelola Akun Pengguna (Guru & Admin)
            </h3>
            <p className="text-xs sm:text-sm text-[#6E6A85]">
              Daftarkan akun Guru beserta kelas yang diampu agar dapat login dan
              menginput nilai. Akun Siswa dapat dibuat langsung di menu Kelola
              Siswa.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddUserModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#5B21B6] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            Tambah Akun Guru / Admin
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#F2ECE6] text-xs font-semibold text-[#6E6A85]">
                <th className="py-3 px-4">Nama Lengkap</th>
                <th className="py-3 px-4">Email Login</th>
                <th className="py-3 px-4">Peran</th>
                <th className="py-3 px-4">Kelas</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F6F1F5] text-sm">
              {usersList.map((u) => (
                <tr key={u.uid} className="hover:bg-[#FDFBFC] transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-[#2D2A3E]">
                    {u.nama}
                  </td>
                  <td className="py-3.5 px-4 text-[#5C5873]">{u.email}</td>
                  <td className="py-3.5 px-4 capitalize text-[#4A4563]">
                    {u.peran}
                  </td>
                  <td className="py-3.5 px-4 text-[#5C5873]">
                    {getKelasName(u.kelasId)}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditUserModal(u)}
                        className="p-2 rounded-xl bg-[#FEF3C7]/60 hover:bg-[#FEF3C7] text-[#92400E] transition-colors cursor-pointer"
                        aria-label={`Ubah akun ${u.nama}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {u.uid !== userProfile?.uid && (
                        <button
                          type="button"
                          onClick={() => setDeletingUser(u)}
                          className="p-2 rounded-xl bg-[#FFE4EC]/70 hover:bg-[#FFE4EC] text-[#9D174D] transition-colors cursor-pointer"
                          aria-label={`Hapus akun ${u.nama}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {usersList.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-sm text-[#7D7893]"
                  >
                    Belum ada pengguna terdaftar.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Tambah / Edit Pengguna */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2A3E]/35 backdrop-blur-xs">
          <div className="bg-white border border-[#EFE6EE] rounded-3xl max-w-md w-full p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#2D2A3E]">
                {editingUser ? 'Ubah Data Akun' : 'Tambah Akun Guru / Admin'}
              </h3>
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="p-2 rounded-xl hover:bg-[#F7F3F8] text-[#6E6A85] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#4A4563]">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  placeholder="Contoh: Ibu Siti Aminah, S.Pd"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFEA] text-sm focus:outline-none focus:ring-2 focus:ring-[#DDD6FE]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#4A4563]">
                  Email Login
                </label>
                <input
                  type="email"
                  required
                  disabled={Boolean(editingUser)}
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="contoh: siti@sekolah.sch.id"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFEA] text-sm disabled:bg-[#F7F3F8] focus:outline-none focus:ring-2 focus:ring-[#DDD6FE]"
                />
              </div>

              {!editingUser && (
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#4A4563]">
                    Kata Sandi Awal (min. 6 karakter)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFEA] text-sm focus:outline-none focus:ring-2 focus:ring-[#DDD6FE]"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#4A4563]">
                    Peran
                  </label>
                  <select
                    value={formPeran}
                    onChange={(e) => setFormPeran(e.target.value as Peran)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFEA] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#DDD6FE]"
                  >
                    <option value="guru">Guru</option>
                    <option value="admin">Admin</option>
                    {editingUser?.peran === 'siswa' && (
                      <option value="siswa">Siswa</option>
                    )}
                  </select>
                </div>

                {formPeran !== 'admin' && (
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-[#4A4563]">
                      Kelas yang Diampu
                    </label>
                    <select
                      value={formKelasId}
                      onChange={(e) => setFormKelasId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFEA] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#DDD6FE]"
                    >
                      {(kelasList.length > 0 ? kelasList : KELAS_STANDAR).map(
                        (k) => (
                          <option key={k.id} value={k.id}>
                            {k.namaKelas}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#E6DFEA] text-sm font-semibold text-[#5C5873] hover:bg-[#F7F3F8] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingUser}
                  className="px-5 py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {savingUser ? 'Menyimpan...' : 'Simpan Akun'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Kelas */}
      {editingKelas && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2A3E]/35 backdrop-blur-xs">
          <div className="bg-white border border-[#EFE6EE] rounded-3xl max-w-md w-full p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#2D2A3E]">
                Atur {editingKelas.namaKelas}
              </h3>
              <button
                type="button"
                onClick={() => setEditingKelas(null)}
                className="p-2 rounded-xl hover:bg-[#F7F3F8] text-[#6E6A85] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveKelas} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#4A4563]">
                  Tahun Ajaran
                </label>
                <input
                  type="text"
                  required
                  value={kelasTahun}
                  onChange={(e) => setKelasTahun(e.target.value)}
                  placeholder="2026/2027"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFEA] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#4A4563]">
                  Wali Kelas (Guru)
                </label>
                <select
                  value={kelasWaliId}
                  onChange={(e) => setKelasWaliId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFEA] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
                >
                  <option value="">— Belum Ditentukan —</option>
                  {guruList.map((g) => (
                    <option key={g.uid} value={g.uid}>
                      {g.nama} ({g.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingKelas(null)}
                  className="px-4 py-2.5 rounded-xl border border-[#E6DFEA] text-sm font-semibold text-[#5C5873] hover:bg-[#F7F3F8] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingKelas}
                  className="px-5 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {savingKelas ? 'Menyimpan...' : 'Simpan Pengaturan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Akun */}
      {deletingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2A3E]/35 backdrop-blur-xs">
          <div className="bg-white border border-[#FBCFE8] rounded-3xl max-w-sm w-full p-6 shadow-xl space-y-4">
            <h3 className="font-display text-lg font-bold text-[#2D2A3E]">
              Hapus Profil Pengguna?
            </h3>
            <p className="text-sm text-[#5C5873] leading-relaxed">
              Anda akan menghapus profil{' '}
              <span className="font-semibold text-[#2D2A3E]">
                {deletingUser.nama}
              </span>{' '}
              ({deletingUser.email}) dari sistem akademik.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingUser(null)}
                className="px-4 py-2 rounded-xl border border-[#E6DFEA] text-sm font-semibold text-[#5C5873] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteUser}
                className="px-4 py-2 rounded-xl bg-[#F43F5E] hover:bg-[#E11D48] text-white text-sm font-semibold cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
