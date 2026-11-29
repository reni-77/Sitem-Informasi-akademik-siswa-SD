import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  BookOpenCheck,
  School,
  Star,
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
import {
  DAFTAR_MAPEL,
  JenisPenilaian,
  KelasData,
  NilaiData,
  PageId,
  SiswaData,
} from '../types';
import {
  MascotBadge,
  SafeImage,
  STUDENT_BOOKS_IMG,
} from '../components/SchoolDecorations';

interface DashboardSiswaPageProps {
  onNavigate: (page: PageId) => void;
}

export function DashboardSiswaPage({ onNavigate }: DashboardSiswaPageProps) {
  const { userProfile } = useAuth();
  const [kelasInfo, setKelasInfo] = useState<KelasData | null>(null);
  const [siswaInfo, setSiswaInfo] = useState<SiswaData | null>(null);
  const [nilaiList, setNilaiList] = useState<NilaiData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userProfile) return;
    setLoading(true);

    if (userProfile.kelasId) {
      getDoc(doc(db, 'kelas', userProfile.kelasId))
        .then((snap) => {
          if (snap.exists()) {
            setKelasInfo({
              id: snap.id,
              namaKelas: String(snap.data().namaKelas || userProfile.kelasId),
              tahunAjaran: String(snap.data().tahunAjaran || '2026/2027'),
              waliKelasId: String(snap.data().waliKelasId || ''),
            });
          }
        })
        .catch((err) =>
          handleFirestoreError(
            err,
            OperationType.GET,
            `kelas/${userProfile.kelasId}`
          )
        );
    }

    const unsubSiswa = onSnapshot(
      query(collection(db, 'siswa'), where('userId', '==', userProfile.uid)),
      (snap) => {
        if (!snap.empty) {
          const d = snap.docs[0];
          setSiswaInfo({
            id: d.id,
            nis: String(d.data().nis || ''),
            nama: String(d.data().nama || ''),
            kelasId: String(d.data().kelasId || ''),
            userId: String(d.data().userId || ''),
          });
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'siswa')
    );

    const unsubNilai = onSnapshot(
      query(collection(db, 'nilai'), where('siswaUid', '==', userProfile.uid)),
      (snap) => {
        setNilaiList(
          snap.docs.map((d) => ({
            id: d.id,
            siswaId: String(d.data().siswaId || ''),
            siswaUid: String(d.data().siswaUid || ''),
            mapel: String(d.data().mapel || ''),
            jenis: d.data().jenis as JenisPenilaian,
            skor: Number(d.data().skor ?? 0),
            guruId: String(d.data().guruId || ''),
            kelasId: String(d.data().kelasId || ''),
            tanggal: d.data().tanggal?.toDate ? d.data().tanggal.toDate() : null,
          }))
        );
        setLoading(false);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'nilai')
    );

    return () => {
      unsubSiswa();
      unsubNilai();
    };
  }, [userProfile]);

  const rataRataKeseluruhan = useMemo(() => {
    if (nilaiList.length === 0) return '—';
    const total = nilaiList.reduce((acc, n) => acc + n.skor, 0);
    return (total / nilaiList.length).toFixed(1);
  }, [nilaiList]);

  const mapelStats = useMemo(() => {
    return DAFTAR_MAPEL.map((m) => {
      const scores = nilaiList.filter((n) => n.mapel === m.nama);
      const avg =
        scores.length > 0
          ? (
              scores.reduce((acc, n) => acc + n.skor, 0) / scores.length
            ).toFixed(1)
          : null;
      return {
        theme: m,
        count: scores.length,
        avg,
      };
    });
  }, [nilaiList]);

  const bestMapel = useMemo(() => {
    const withAvg = mapelStats.filter((m) => m.avg !== null);
    if (withAvg.length === 0) return 'Belum ada nilai';
    withAvg.sort((a, b) => Number(b.avg) - Number(a.avg));
    return `${withAvg[0].theme.nama} (${withAvg[0].avg})`;
  }, [mapelStats]);

  return (
    <div className="space-y-8">
      {/* Banner Playful Siswa */}
      <section className="bg-gradient-to-br from-[#E0F2FE]/80 via-[#FFE4EC]/60 to-[#FEF3C7]/75 border border-[#BAE6FD] rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-3">
            <MascotBadge size="md" />
            <div className="text-xs font-semibold text-[#075985]">
              {kelasInfo?.namaKelas || 'Siswa Sekolah Dasar'}
              {siswaInfo?.nis ? ` · NIS ${siswaInfo.nis}` : ''}
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#2D2A3E]">
              Halo, Semangat Belajar!
            </h2>
            <p className="text-sm sm:text-base text-[#4A4563] leading-relaxed">
              Hai{' '}
              <span className="font-bold text-[#2D2A3E]">
                {siswaInfo?.nama || userProfile?.nama}
              </span>
              ! Yuk lihat perkembangan nilai tugas, UTS, dan UAS kamu di sini.
              Setiap usaha belajarmu sangat berarti!
            </p>
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => onNavigate('rekap-nilai')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#F43F5E] hover:bg-[#E11D48] text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpenCheck className="w-4 h-4" />
              Lihat Rekap Nilai Lengkap
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-3xl overflow-hidden border border-white/80 bg-white/60 shadow-xs">
            <SafeImage
              src={STUDENT_BOOKS_IMG}
              alt="Ilustrasi tas sekolah dan buku-buku pastel ceria"
              fallbackTitle="Semangat Belajar!"
              className="w-full h-48 sm:h-56 object-cover"
            />
          </div>
        </div>
      </section>

      {/* Kartu Informasi Nilai Siswa */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#FBCFE8] rounded-3xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6E6A85]">
              Rata-Rata Nilai
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#FFE4EC] text-[#9D174D] flex items-center justify-center">
              <Award className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="font-mono-num text-3xl font-bold text-[#2D2A3E]">
            {rataRataKeseluruhan}
          </div>
          <div className="text-xs text-[#7D7893]">
            Dihitung otomatis dari nilai
          </div>
        </div>

        <div className="bg-white border border-[#BAE6FD] rounded-3xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6E6A85]">
              Kelas Kamu
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#E0F2FE] text-[#075985] flex items-center justify-center">
              <School className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="font-display text-2xl font-bold text-[#2D2A3E]">
            {kelasInfo?.namaKelas || '—'}
          </div>
          <div className="text-xs text-[#7D7893] font-mono-num">
            {kelasInfo?.tahunAjaran || '2026/2027'}
          </div>
        </div>

        <div className="bg-white border border-[#A7F3D0] rounded-3xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6E6A85]">
              Total Nilai Masuk
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#D1FAE5] text-[#065F46] flex items-center justify-center">
              <BookOpen className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="font-mono-num text-3xl font-bold text-[#2D2A3E]">
            {nilaiList.length}
          </div>
          <div className="text-xs text-[#7D7893]">Tugas, UTS, & UAS</div>
        </div>

        <div className="bg-white border border-[#FDE68A] rounded-3xl p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6E6A85]">
              Nilai Tertinggi Mapel
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] text-[#92400E] flex items-center justify-center">
              <Star className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="font-display text-base font-bold text-[#2D2A3E] leading-snug pt-1">
            {bestMapel}
          </div>
          <div className="text-xs text-[#7D7893]">Pertahankan prestasimu!</div>
        </div>
      </section>

      {/* Daftar Mata Pelajaran */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-bold text-[#2D2A3E]">
              Daftar Mata Pelajaran
            </h3>
            <p className="text-xs sm:text-sm text-[#6E6A85]">
              Ringkasan rata-rata nilai kamu pada setiap mata pelajaran.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('rekap-nilai')}
            className="text-sm font-semibold text-[#9D174D] hover:underline cursor-pointer whitespace-nowrap"
          >
            Buka Rekap Nilai
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-32 rounded-3xl bg-[#F7F3F8] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {mapelStats.map(({ theme, count, avg }) => (
              <div
                key={theme.nama}
                className={`rounded-3xl border ${theme.borderClass} ${theme.bgClass} p-5 flex flex-col justify-between gap-4 transition-transform duration-150 hover:-translate-y-0.5`}
              >
                <div className="space-y-1">
                  <div className={`font-display font-bold text-base ${theme.textClass}`}>
                    {theme.nama}
                  </div>
                  <div className="text-xs text-[#5C5873] font-mono-num">
                    {count > 0 ? `${count} nilai tercatat` : 'Belum ada nilai'}
                  </div>
                </div>

                <div className="flex items-end justify-between pt-2 border-t border-black/5">
                  <span className="text-xs font-medium text-[#5C5873]">
                    Rata-rata
                  </span>
                  <span className="font-mono-num text-2xl font-bold text-[#2D2A3E]">
                    {avg ?? '—'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
