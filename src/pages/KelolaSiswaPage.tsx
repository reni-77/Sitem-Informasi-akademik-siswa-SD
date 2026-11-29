import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  createAuthAccountAsAdmin,
  db,
  handleFirestoreError,
  translateAuthError,
} from '../firebase';
import { KELAS_STANDAR, KelasData, SiswaData } from '../types';

export function KelolaSiswaPage() {
  const [siswaList, setSiswaList] = useState<SiswaData[]>([]);
  const [kelasList, setKelasList] = useState<KelasData[]>([]);
  const [selectedKelas, setSelectedKelas] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Modal Tambah / Edit Siswa
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSiswa, setEditingSiswa] = useState<SiswaData | null>(null);
  const [formNis, setFormNis] = useState('');
  const [formNama, setFormNama] = useState('');
  const [formKelasId, setFormKelasId] = useState('kelas_1');
  const [buatAkunLogin, setBuatAkunLogin] = useState(true);
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Modal Hapus Siswa
  const [deletingSiswa, setDeletingSiswa] = useState<SiswaData | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setLoading(true);
    const unsubKelas = onSnapshot(
      collection(db, 'kelas'),
      (snap) => {
        const items = snap.docs
          .map((d) => ({
            id: d.id,
            namaKelas: String(d.data().namaKelas || ''),
            tahunAjaran: String(d.data().tahunAjaran || '2026/2027'),
            waliKelasId: String(d.data().waliKelasId || ''),
          }))
          .sort((a, b) => a.namaKelas.localeCompare(b.namaKelas));
        setKelasList(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'kelas')
    );

    const unsubSiswa = onSnapshot(
      collection(db, 'siswa'),
      (snap) => {
        const items = snap.docs
          .map((d) => ({
            id: d.id,
            nis: String(d.data().nis || ''),
            nama: String(d.data().nama || ''),
            kelasId: String(d.data().kelasId || ''),
            userId: String(d.data().userId || ''),
          }))
          .sort((a, b) => a.kelasId.localeCompare(b.kelasId) || a.nama.localeCompare(b.nama));
        setSiswaList(items);
        setLoading(false);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'siswa')
    );

    return () => {
      unsubKelas();
      unsubSiswa();
    };
  }, []);

  const availableKelas = kelasList.length > 0 ? kelasList : KELAS_STANDAR.map((k) => ({ ...k, tahunAjaran: '2026/2027', waliKelasId: '' }));

  const filteredSiswa = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return siswaList.filter((s) => {
      const matchKelas = selectedKelas === 'all' || s.kelasId === selectedKelas;
      const matchSearch =
        !q ||
        s.nama.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q);
      return matchKelas && matchSearch;
    });
  }, [siswaList, selectedKelas, searchQuery]);

  const getKelasName = (kelasId: string) =>
    availableKelas.find((k) => k.id === kelasId)?.namaKelas || kelasId;

  const openAddModal = () => {
    setEditingSiswa(null);
    setFormNis('');
    setFormNama('');
    setFormKelasId(selectedKelas !== 'all' ? selectedKelas : availableKelas[0].id);
    setBuatAkunLogin(true);
    setFormEmail('');
    setFormPassword('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (siswa: SiswaData) => {
    setEditingSiswa(siswa);
    setFormNis(siswa.nis);
    setFormNama(siswa.nama);
    setFormKelasId(siswa.kelasId);
    setBuatAkunLogin(false);
    setFormEmail('');
    setFormPassword('');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveSiswa = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setStatusMsg(null);

    const cleanNis = formNis.trim();
    const cleanNama = formNama.trim();

    if (!cleanNis || !/^[a-zA-Z0-9-]+$/.test(cleanNis)) {
      setFormError('NIS wajib diisi (hanya huruf, angka, atau tanda hubung).');
      return;
    }
    if (!cleanNama) {
      setFormError('Nama lengkap siswa wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      // Validasi NIS tidak boleh sama atau ganda
      const nisQuery = query(
        collection(db, 'siswa'),
        where('nis', '==', cleanNis)
      );
      const nisSnap = await getDocs(nisQuery);
      const duplicate = nisSnap.docs.find(
        (d) => !editingSiswa || d.id !== editingSiswa.id
      );
      if (duplicate) {
        setFormError(
          `NIS "${cleanNis}" sudah digunakan oleh ${duplicate.data().nama}. NIS tidak boleh ganda.`
        );
        setSaving(false);
        return;
      }

      // Pastikan dokumen kelas ada di Firestore sebelum membuat siswa
      if (!kelasList.some((k) => k.id === formKelasId)) {
        const std = KELAS_STANDAR.find((k) => k.id === formKelasId);
        if (std) {
          await setDoc(doc(db, 'kelas', std.id), {
            namaKelas: std.namaKelas,
            tahunAjaran: '2026/2027',
            waliKelasId: '',
          });
        }
      }

      if (editingSiswa) {
        await updateDoc(doc(db, 'siswa', editingSiswa.id), {
          nis: cleanNis,
          nama: cleanNama,
          kelasId: formKelasId,
          userId: editingSiswa.userId,
        });
        if (editingSiswa.userId) {
          await updateDoc(doc(db, 'users', editingSiswa.userId), {
            nama: cleanNama,
            kelasId: formKelasId,
          });
        }
        setStatusMsg({
          type: 'success',
          text: `Data siswa ${cleanNama} berhasil diperbarui.`,
        });
      } else {
        let siswaUid = '';
        if (buatAkunLogin) {
          if (!formEmail.trim()) {
            setFormError('Email login siswa wajib diisi.');
            setSaving(false);
            return;
          }
          if (formPassword.length < 6) {
            setFormError('Kata sandi siswa minimal 6 karakter.');
            setSaving(false);
            return;
          }
          siswaUid = await createAuthAccountAsAdmin(formEmail, formPassword);
          await setDoc(doc(db, 'users', siswaUid), {
            nama: cleanNama,
            email: formEmail.trim(),
            peran: 'siswa',
            kelasId: formKelasId,
          });
        }

        await addDoc(collection(db, 'siswa'), {
          nis: cleanNis,
          nama: cleanNama,
          kelasId: formKelasId,
          userId: siswaUid,
        });

        setStatusMsg({
          type: 'success',
          text: `Siswa ${cleanNama} (${getKelasName(formKelasId)}) berhasil ditambahkan.`,
        });
      }

      setModalOpen(false);
    } catch (err) {
      setFormError(translateAuthError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingSiswa) return;
    setDeleting(true);
    setStatusMsg(null);
    try {
      await deleteDoc(doc(db, 'siswa', deletingSiswa.id));
      if (deletingSiswa.userId) {
        try {
          await deleteDoc(doc(db, 'users', deletingSiswa.userId));
        } catch {
          // Abaikan jika dokumen user sudah tidak ada
        }
      }
      setStatusMsg({
        type: 'success',
        text: `Data siswa ${deletingSiswa.nama} berhasil dihapus.`,
      });
      setDeletingSiswa(null);
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: translateAuthError(err),
      });
      setDeletingSiswa(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Halaman & Tombol Tambah */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#EFE6EE] rounded-3xl p-6 shadow-xs">
        <div className="space-y-1">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2D2A3E]">
            Kelola Data Siswa SD
          </h2>
          <p className="text-sm text-[#5C5873]">
            Tampilkan, tambah, ubah, atau hapus data siswa dari Kelas 1 hingga
            Kelas 6 dengan validasi NIS unik.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#F43F5E] hover:bg-[#E11D48] text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Siswa Baru
        </button>
      </div>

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
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Kelas 1-6 & Pencarian */}
      <div className="bg-white border border-[#EFE6EE] rounded-3xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 bg-[#FDF7FA] p-1.5 rounded-2xl border border-[#F3E8EF]">
            <button
              type="button"
              onClick={() => setSelectedKelas('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selectedKelas === 'all'
                  ? 'bg-white text-[#9D174D] shadow-xs'
                  : 'text-[#5C5873] hover:text-[#2D2A3E]'
              }`}
            >
              Semua Kelas ({siswaList.length})
            </button>
            {availableKelas.map((k) => {
              const count = siswaList.filter((s) => s.kelasId === k.id).length;
              const active = selectedKelas === k.id;
              return (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setSelectedKelas(k.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#E0F2FE] text-[#075985] shadow-xs'
                      : 'text-[#5C5873] hover:text-[#2D2A3E]'
                  }`}
                >
                  {k.namaKelas} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#8D87A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama atau NIS..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#FDFBFC] border border-[#E6DFEA] text-sm text-[#2D2A3E] placeholder:text-[#9D97B2] focus:outline-none focus:ring-2 focus:ring-[#BAE6FD]"
            />
          </div>
        </div>

        {/* Tabel Siswa */}
        {loading ? (
          <div className="space-y-3 py-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-12 rounded-xl bg-[#F7F3F8] animate-pulse"
              />
            ))}
          </div>
        ) : filteredSiswa.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <p className="text-sm text-[#6E6A85]">
              {searchQuery
                ? 'Tidak ditemukan siswa yang cocok dengan pencarian Anda.'
                : 'Belum ada data siswa pada kelas yang dipilih.'}
            </p>
            {!searchQuery && (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFE4EC] text-[#9D174D] text-xs font-semibold cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Tambah Siswa Pertama
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F2ECE6] text-xs font-semibold text-[#6E6A85]">
                  <th className="py-3 px-4">NIS</th>
                  <th className="py-3 px-4">Nama Lengkap Siswa</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 px-4">Akun Login</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F6F1F5] text-sm">
                {filteredSiswa.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-[#FDFBFC] transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono-num font-semibold text-[#2D2A3E]">
                      {s.nis}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#2D2A3E]">
                      {s.nama}
                    </td>
                    <td className="py-3.5 px-4 text-[#4A4563]">
                      {getKelasName(s.kelasId)}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {s.userId ? (
                        <span className="text-[#065F46] font-medium">
                          Terhubung ke akun siswa
                        </span>
                      ) : (
                        <span className="text-[#92400E] font-medium">
                          Belum ada akun login
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(s)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FEF3C7]/70 hover:bg-[#FEF3C7] text-[#92400E] text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Ubah
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingSiswa(s)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFE4EC]/80 hover:bg-[#FFE4EC] text-[#9D174D] text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Siswa */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2A3E]/35 backdrop-blur-xs">
          <div className="bg-white border border-[#EFE6EE] rounded-3xl max-w-md w-full p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#2D2A3E]">
                {editingSiswa ? 'Ubah Data Siswa' : 'Tambah Siswa Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl hover:bg-[#F7F3F8] text-[#6E6A85] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#FFE4EC] border border-[#F9A8D4] text-[#9D174D] text-xs leading-relaxed"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveSiswa} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#4A4563]">
                  NIS (Nomor Induk Siswa)
                </label>
                <input
                  type="text"
                  required
                  value={formNis}
                  onChange={(e) => setFormNis(e.target.value)}
                  placeholder="Contoh: 20260101"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFEA] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#F9A8D4]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#4A4563]">
                  Nama Lengkap Siswa
                </label>
                <input
                  type="text"
                  required
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  placeholder="Contoh: Rani Putri Wijaya"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFEA] text-sm focus:outline-none focus:ring-2 focus:ring-[#F9A8D4]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#4A4563]">
                  Kelas
                </label>
                <select
                  value={formKelasId}
                  onChange={(e) => setFormKelasId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DFEA] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#F9A8D4]"
                >
                  {availableKelas.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.namaKelas}
                    </option>
                  ))}
                </select>
              </div>

              {!editingSiswa && (
                <div className="pt-2 border-t border-[#F2ECE6] space-y-3">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-[#2D2A3E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={buatAkunLogin}
                      onChange={(e) => setBuatAkunLogin(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#F43F5E]"
                    />
                    Sekaligus buatkan akun login Email & Kata Sandi untuk siswa
                  </label>

                  {buatAkunLogin && (
                    <div className="space-y-3 bg-[#FDF7FA] p-3.5 rounded-2xl border border-[#F3E8EF]">
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-[#4A4563]">
                          Email Login Siswa
                        </label>
                        <input
                          type="email"
                          required
                          value={formEmail}
                          onChange={(e) => setFormEmail(e.target.value)}
                          placeholder="contoh: rani.kelas1@sekolah.sch.id"
                          className="w-full px-3.5 py-2 rounded-xl border border-[#E6DFEA] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#F9A8D4]"
                        />
                      </div>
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
                          className="w-full px-3.5 py-2 rounded-xl border border-[#E6DFEA] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#F9A8D4]"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#E6DFEA] text-sm font-semibold text-[#5C5873] hover:bg-[#F7F3F8] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#F43F5E] hover:bg-[#E11D48] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deletingSiswa && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2A3E]/35 backdrop-blur-xs">
          <div className="bg-white border border-[#FBCFE8] rounded-3xl max-w-sm w-full p-6 shadow-xl space-y-4">
            <h3 className="font-display text-lg font-bold text-[#2D2A3E]">
              Hapus Data Siswa?
            </h3>
            <p className="text-sm text-[#5C5873] leading-relaxed">
              Apakah Anda yakin ingin menghapus{' '}
              <span className="font-semibold text-[#2D2A3E]">
                {deletingSiswa.nama}
              </span>{' '}
              (NIS: <span className="font-mono-num">{deletingSiswa.nis}</span>)?
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingSiswa(null)}
                className="px-4 py-2 rounded-xl border border-[#E6DFEA] text-sm font-semibold text-[#5C5873] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-[#F43F5E] hover:bg-[#E11D48] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
