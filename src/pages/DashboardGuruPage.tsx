import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ClipboardList,
  GraduationCap,
  PenLine,
  School,
} from 'lucide-react';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { KelasData, NilaiData, PageId, SiswaData } from '../types';
import { MascotBadge } from '../components/SchoolDecorations';

interface DashboardGuruPageProps {
  onNavigate: (page: PageId) => void;
}

export function DashboardGuruPage({ onNavigate }: DashboardGuruPageProps) {
  const { userProfile } = useAuth();
  const [kelasInfo, setKelasInfo] = useState<KelasData | null>(null);
  const [siswaList, setSiswaList] = useState<SiswaData[]>([]);
  const [nilaiList, setNilaiList] = useState<NilaiData[]>([]);
  const [loading, setLoading] = useState(true);

  const kelasId = userProfile?.kelasId || '';

  useEffect(() => {
    if (!kelasId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    getDoc(doc(db, 'kelas', kelasId))
      .then((snap) => {
        if (snap.exists()) {
          setKelasInfo({
            id: snap.id,
            namaKelas: String(snap.data().namaKelas || kelasId),
            tahunAjaran: String(snap.data().tahunAjaran || '2026/2027'),
            waliKelasId: String(snap.data().waliKelasId || ''),
          });
        }
      })
      .catch((err) =>
        handleFirestoreError(err, OperationType.GET, `kelas/${kelasId}`)
      );

    const qSiswa = query(
      collection(db, 'siswa'),
      where('kelasId', '==', kelasId)
    );
    const unsubSiswa = onSnapshot(
      qSiswa,
      (snap) => {
        const items = snap.docs
          .map((d) => ({
            id: d.id,
            nis: String(d.data().nis || ''),
            nama: String(d.data().nama || ''),
            kelasId: String(d.data().kelasId || ''),
            userId: String(d.data().userId || ''),
          }))
          .sort((a, b) => a.nama.localeCompare(b.nama));
        setSiswaList(items);
        setLoading(false);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'siswa')
    );

    const qNilai = query(
      collection(db, 'nilai'),
      where('kelasId', '==', kelasId)
    );
    const unsubNilai = onSnapshot(
      qNilai,
      (snap) => {
        setNilaiList(
          snap.docs.map((d) => ({
            id: d.id,
            siswaId: String(d.data().siswaId || ''),
            siswaUid: String(d.data().siswaUid || ''),
            mapel: String(d.data().mapel || ''),
            jenis: d.data().jenis,
            skor: Number(d.data().skor || 0),
            guruId: String(d.data().guruId || ''),
            kelasId: String(d.data().kelasId || ''),
            tanggal: d.data().tanggal?.toDate ? d.data().tanggal.toDate() : null,
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'nilai')
    );

    return () => {
      unsubSiswa();
      unsubNilai();
    };
  }, [kelasId]);

  const rataRataKelas =
    nilaiList.length > 0
      ? (
          nilaiList.reduce((acc, n) => acc + n.skor, 0) / nilaiList.length
        ).toFixed(1)
      : '—';

  return (
    <div className="space-y-8">
      {/* Banner Sapaan Guru */}
      <section className="bg-gradient-to-r from-[#EDE9FE]/85 via-[#FEF3C7]/60 to-[#D1FAE5]/70 border border-[#DDD6FE] rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <MascotBadge size="lg" />
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#5B21B6]">
              Ruang Kerja Bapak/Ibu Guru
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#2D2A3E]">
              Halo, Bapak/Ibu Guru!
            </h2>
            <p className="text-sm text-[#5C5873]">
              Selamat datang,{' '}
              <span className="font-semibold text-[#2D2A3E]">
                {userProfile?.nama}
              </span>
              . Kelola penilaian siswa dengan cepat dan akurat.
            </p>
          </div>
        </div>

        {kelasId && (
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('input-nilai')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <PenLine className="w-4 h-4" />
              Input Nilai Siswa
            </button>
            <button
              type="button"
              onClick={() => onNavigate('rekap-nilai')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white border border-[#A7F3D0] text-[#065F46] hover:bg-[#D1FAE5]/50 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <ClipboardList className="w-4 h-4" />
              Rekap Nilai
            </button>
          </div>
        )}
      </section>

      {!kelasId ? (
        <div className="bg-[#FEF3C7]/70 border border-[#FDE68A] rounded-3xl p-6 flex items-start gap-3 text-[#92400E]">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="font-bold text-base">
              Kelas Ampuan Belum Ditentukan
            </h3>
            <p className="text-sm">
              Akun guru Anda belum dihubungkan ke salah satu kelas (Kelas 1–6).
              Silakan hubungi Admin Sekolah untuk menetapkan kelas yang Anda
              ampu.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Kartu Info Kelas yang Diampu */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-[#DDD6FE] rounded-3xl p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#6E6A85]">
                  Kelas yang Diampu
                </span>
                <div className="w-9 h-9 rounded-xl bg-[#EDE9FE] text-[#5B21B6] flex items-center justify-center">
                  <School className="w-4.5 h-4.5" />
                </div>
              </div>
              <div className="font-display text-2xl font-bold text-[#2D2A3E]">
                {kelasInfo?.namaKelas || kelasId}
              </div>
              <div className="text-xs text-[#7D7893] font-mono-num">
                Tahun Ajaran {kelasInfo?.tahunAjaran || '2026/2027'}
              </div>
            </div>

            <div className="bg-white border border-[#BAE6FD] rounded-3xl p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#6E6A85]">
                  Jumlah Siswa Kelas
                </span>
                <div className="w-9 h-9 rounded-xl bg-[#E0F2FE] text-[#075985] flex items-center justify-center">
                  <GraduationCap className="w-4.5 h-4.5" />
                </div>
              </div>
              <div className="font-mono-num text-3xl font-bold text-[#2D2A3E]">
                {siswaList.length}
              </div>
              <div className="text-xs text-[#7D7893]">
                Siswa aktif di kelas ini
              </div>
            </div>

            <div className="bg-white border border-[#A7F3D0] rounded-3xl p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#6E6A85]">
                  Rata-Rata Nilai Kelas
                </span>
                <div className="w-9 h-9 rounded-xl bg-[#D1FAE5] text-[#065F46] flex items-center justify-center">
                  <BookOpen className="w-4.5 h-4.5" />
                </div>
              </div>
              <div className="font-mono-num text-3xl font-bold text-[#2D2A3E]">
                {rataRataKelas}
              </div>
              <div className="text-xs text-[#7D7893] font-mono-num">
                Dari {nilaiList.length} catatan nilai
              </div>
            </div>
          </section>

          {/* Daftar Siswa di Kelas Ampuan */}
          <section className="bg-white border border-[#EFE6EE] rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#2D2A3E]">
                  Daftar Siswa {kelasInfo?.namaKelas || ''}
                </h3>
                <p className="text-xs sm:text-sm text-[#6E6A85]">
                  Anda hanya dapat melihat dan menilai siswa di kelas yang Anda
                  ampu.
                </p>
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-11 rounded-xl bg-[#F7F3F8] animate-pulse"
                  />
                ))}
              </div>
            ) : siswaList.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#6E6A85]">
                Belum ada siswa yang terdaftar pada kelas ini. Hubungi Admin
                untuk menambahkan siswa.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#F2ECE6] text-xs font-semibold text-[#6E6A85]">
                      <th className="py-3 px-4">No</th>
                      <th className="py-3 px-4">NIS</th>
                      <th className="py-3 px-4">Nama Siswa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F6F1F5] text-sm">
                    {siswaList.map((s, idx) => (
                      <tr key={s.id} className="hover:bg-[#FDFBFC]">
                        <td className="py-3 px-4 font-mono-num text-[#7D7893]">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4 font-mono-num font-semibold text-[#2D2A3E]">
                          {s.nis}
                        </td>
                        <td className="py-3 px-4 font-semibold text-[#2D2A3E]">
                          {s.nama}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
