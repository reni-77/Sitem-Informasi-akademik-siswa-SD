import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Search,
  Sparkles,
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
  JENIS_PENILAIAN_OPTIONS,
  JenisPenilaian,
  KelasData,
  NilaiData,
  SiswaData,
} from '../types';

export function RekapNilaiPage() {
  const { userProfile } = useAuth();
  const isGuru = userProfile?.peran === 'guru';
  const kelasId = userProfile?.kelasId || '';

  const [kelasInfo, setKelasInfo] = useState<KelasData | null>(null);
  const [siswaList, setSiswaList] = useState<SiswaData[]>([]);
  const [nilaiList, setNilaiList] = useState<NilaiData[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterMapel, setFilterMapel] = useState<string>('all');
  const [filterJenis, setFilterJenis] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    if (!userProfile) return;
    setLoading(true);

    if (kelasId) {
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
    }

    if (isGuru) {
      if (!kelasId) {
        setLoading(false);
        return;
      }

      const unsubSiswa = onSnapshot(
        query(collection(db, 'siswa'), where('kelasId', '==', kelasId)),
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

      const unsubNilai = onSnapshot(
        query(collection(db, 'nilai'), where('kelasId', '==', kelasId)),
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
              tanggal: d.data().tanggal?.toDate
                ? d.data().tanggal.toDate()
                : null,
            }))
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'nilai')
      );

      return () => {
        unsubSiswa();
        unsubNilai();
      };
    } else {
      // Mode Siswa: hanya mengambil siswa & nilai milik sendiri
      const unsubSiswa = onSnapshot(
        query(collection(db, 'siswa'), where('userId', '==', userProfile.uid)),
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

      const unsubNilai = onSnapshot(
        query(
          collection(db, 'nilai'),
          where('siswaUid', '==', userProfile.uid)
        ),
        (snap) => {
          const items = snap.docs
            .map((d) => ({
              id: d.id,
              siswaId: String(d.data().siswaId || ''),
              siswaUid: String(d.data().siswaUid || ''),
              mapel: String(d.data().mapel || ''),
              jenis: d.data().jenis as JenisPenilaian,
              skor: Number(d.data().skor ?? 0),
              guruId: String(d.data().guruId || ''),
              kelasId: String(d.data().kelasId || ''),
              tanggal: d.data().tanggal?.toDate
                ? d.data().tanggal.toDate()
                : null,
            }))
            .sort((a, b) => {
              const tA = a.tanggal ? a.tanggal.getTime() : 0;
              const tB = b.tanggal ? b.tanggal.getTime() : 0;
              return tB - tA;
            });
          setNilaiList(items);
          setLoading(false);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'nilai')
      );

      return () => {
        unsubSiswa();
        unsubNilai();
      };
    }
  }, [userProfile, isGuru, kelasId]);

  // Perhitungan Rekap untuk Mode Guru
  const guruRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return siswaList
      .filter(
        (s) =>
          !q ||
          s.nama.toLowerCase().includes(q) ||
          s.nis.toLowerCase().includes(q)
      )
      .map((s) => {
        const studentGrades = nilaiList.filter(
          (n) =>
            n.siswaId === s.id &&
            (filterMapel === 'all' || n.mapel === filterMapel)
        );
        const tugasList = studentGrades.filter((n) => n.jenis === 'tugas');
        const utsList = studentGrades.filter((n) => n.jenis === 'UTS');
        const uasList = studentGrades.filter((n) => n.jenis === 'UAS');

        const avg = (arr: NilaiData[]) =>
          arr.length > 0
            ? (arr.reduce((sum, x) => sum + x.skor, 0) / arr.length).toFixed(1)
            : '—';

        return {
          siswa: s,
          jumlahNilai: studentGrades.length,
          tugasAvg: avg(tugasList),
          utsAvg: avg(utsList),
          uasAvg: avg(uasList),
          rataRata: avg(studentGrades),
          rawRata:
            studentGrades.length > 0
              ? studentGrades.reduce((sum, x) => sum + x.skor, 0) /
                studentGrades.length
              : null,
        };
      });
  }, [siswaList, nilaiList, filterMapel, searchQuery]);

  // Perhitungan Rekap untuk Mode Siswa
  const siswaFilteredNilai = useMemo(() => {
    return nilaiList.filter((n) => {
      const matchMapel = filterMapel === 'all' || n.mapel === filterMapel;
      const matchJenis = filterJenis === 'all' || n.jenis === filterJenis;
      return matchMapel && matchJenis;
    });
  }, [nilaiList, filterMapel, filterJenis]);

  const siswaOverallAvg = useMemo(() => {
    if (nilaiList.length === 0) return '—';
    const total = nilaiList.reduce((sum, n) => sum + n.skor, 0);
    return (total / nilaiList.length).toFixed(1);
  }, [nilaiList]);

  const siswaFilteredAvg = useMemo(() => {
    if (siswaFilteredNilai.length === 0) return '—';
    const total = siswaFilteredNilai.reduce((sum, n) => sum + n.skor, 0);
    return (total / siswaFilteredNilai.length).toFixed(1);
  }, [siswaFilteredNilai]);

  const formatTanggal = (d: Date | null) => {
    if (!d) return 'Baru saja';
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(d);
  };

  if (isGuru && !kelasId) {
    return (
      <div className="bg-[#FEF3C7]/70 border border-[#FDE68A] rounded-3xl p-6 flex items-start gap-3 text-[#92400E]">
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
        <div>
          <h3 className="font-bold">Kelas Ampuan Belum Diatur</h3>
          <p className="text-sm mt-1">
            Hubungi Admin Sekolah untuk menetapkan kelas yang Anda ampu agar
            rekap nilai dapat ditampilkan.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Rekap */}
      <section className="bg-white border border-[#EFE6EE] rounded-3xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2D2A3E]">
              {isGuru
                ? `Rekap Nilai ${kelasInfo?.namaKelas || 'Kelas'}`
                : 'Rekap Hasil Belajarku'}
            </h2>
            <p className="text-sm text-[#5C5873]">
              {isGuru
                ? 'Pantau perkembangan nilai Tugas, UTS, UAS, dan rata-rata setiap siswa.'
                : 'Semua nilai mata pelajaran dan rata-rata nilai Anda dihitung otomatis dari database.'}
            </p>
          </div>

          {!isGuru && (
            <div className="flex items-center gap-3 bg-[#FFE4EC]/65 border border-[#FBCFE8] rounded-2xl px-4 py-3 shrink-0">
              <Award className="w-5 h-5 text-[#9D174D]" />
              <div>
                <div className="text-[11px] font-semibold text-[#9D174D]">
                  Rata-Rata Keseluruhan
                </div>
                <div className="font-mono-num text-xl font-bold text-[#2D2A3E]">
                  {siswaOverallAvg}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Kontrol Filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter Mata Pelajaran"
              value={filterMapel}
              onChange={(e) => setFilterMapel(e.target.value)}
              className="px-4 py-2.5 rounded-2xl border border-[#E6DFEA] bg-[#FFFDF9] text-sm font-medium text-[#2D2A3E] focus:outline-none focus:ring-2 focus:ring-[#A7F3D0]"
            >
              <option value="all">Semua Mata Pelajaran</option>
              {DAFTAR_MAPEL.map((m) => (
                <option key={m.nama} value={m.nama}>
                  {m.nama}
                </option>
              ))}
            </select>

            {!isGuru && (
              <div className="flex items-center gap-1 bg-[#FDF7FA] p-1 rounded-2xl border border-[#F3E8EF]">
                <button
                  type="button"
                  onClick={() => setFilterJenis('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    filterJenis === 'all'
                      ? 'bg-white text-[#9D174D] shadow-xs'
                      : 'text-[#5C5873]'
                  }`}
                >
                  Semua Jenis
                </button>
                {JENIS_PENILAIAN_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFilterJenis(opt.value)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      filterJenis === opt.value
                        ? 'bg-[#E0F2FE] text-[#075985] shadow-xs'
                        : 'text-[#5C5873]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {isGuru && (
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-[#8D87A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama atau NIS siswa..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#FDFBFC] border border-[#E6DFEA] text-sm text-[#2D2A3E] focus:outline-none focus:ring-2 focus:ring-[#A7F3D0]"
              />
            </div>
          )}
        </div>
      </section>

      {/* Tabel Rekap Mode Guru */}
      {isGuru ? (
        <section className="bg-white border border-[#EFE6EE] rounded-3xl p-6 shadow-xs space-y-4">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-12 rounded-xl bg-[#F7F3F8] animate-pulse"
                />
              ))}
            </div>
          ) : guruRows.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#6E6A85]">
              Tidak ada data siswa yang ditampilkan.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#F2ECE6] text-xs font-semibold text-[#6E6A85]">
                    <th className="py-3 px-4">NIS</th>
                    <th className="py-3 px-4">Nama Siswa</th>
                    <th className="py-3 px-4 text-right">Tugas</th>
                    <th className="py-3 px-4 text-right">UTS</th>
                    <th className="py-3 px-4 text-right">UAS</th>
                    <th className="py-3 px-4 text-right">Rata-Rata</th>
                    <th className="py-3 px-4">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F6F1F5] text-sm">
                  {guruRows.map((row) => {
                    let statusLabel = 'Belum ada nilai';
                    let statusColor = 'text-[#7D7893]';
                    if (row.rawRata !== null) {
                      if (row.rawRata >= 85) {
                        statusLabel = 'Sangat Baik';
                        statusColor = 'text-[#065F46] font-semibold';
                      } else if (row.rawRata >= 70) {
                        statusLabel = 'Baik';
                        statusColor = 'text-[#075985] font-semibold';
                      } else {
                        statusLabel = 'Perlu Bimbingan';
                        statusColor = 'text-[#9D174D] font-semibold';
                      }
                    }

                    return (
                      <tr key={row.siswa.id} className="hover:bg-[#FDFBFC]">
                        <td className="py-3.5 px-4 font-mono-num font-semibold text-[#2D2A3E]">
                          {row.siswa.nis}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-[#2D2A3E]">
                          {row.siswa.nama}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-[#4A4563]">
                          {row.tugasAvg}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-[#4A4563]">
                          {row.utsAvg}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-[#4A4563]">
                          {row.uasAvg}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num font-bold text-[#2D2A3E]">
                          {row.rataRata}
                        </td>
                        <td className={`py-3.5 px-4 text-xs ${statusColor}`}>
                          {statusLabel}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        /* Tabel & Ringkasan Rekap Mode Siswa */
        <section className="space-y-6">
          {/* Info Ringkas Filter Siswa */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-[#BAE6FD] rounded-3xl p-5 shadow-xs space-y-1">
              <div className="text-xs font-semibold text-[#6E6A85]">
                Nama & Kelas
              </div>
              <div className="font-display font-bold text-lg text-[#2D2A3E] truncate">
                {siswaList[0]?.nama || userProfile?.nama}
              </div>
              <div className="text-xs text-[#075985] font-medium">
                {kelasInfo?.namaKelas || 'Siswa SD'} · NIS{' '}
                <span className="font-mono-num">
                  {siswaList[0]?.nis || '—'}
                </span>
              </div>
            </div>

            <div className="bg-white border border-[#A7F3D0] rounded-3xl p-5 shadow-xs space-y-1">
              <div className="text-xs font-semibold text-[#6E6A85]">
                Rata-Rata Pilihan Ini
              </div>
              <div className="font-mono-num text-3xl font-bold text-[#065F46]">
                {siswaFilteredAvg}
              </div>
              <div className="text-xs text-[#6E6A85]">
                {filterMapel === 'all' ? 'Semua mata pelajaran' : filterMapel}
              </div>
            </div>

            <div className="bg-white border border-[#FDE68A] rounded-3xl p-5 shadow-xs space-y-1">
              <div className="text-xs font-semibold text-[#6E6A85]">
                Jumlah Penilaian Tercatat
              </div>
              <div className="font-mono-num text-3xl font-bold text-[#92400E]">
                {siswaFilteredNilai.length}
              </div>
              <div className="text-xs text-[#6E6A85]">
                Tugas, UTS, dan UAS
              </div>
            </div>
          </div>

          {/* Daftar Rincian Nilai Pribadi */}
          <div className="bg-white border border-[#EFE6EE] rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#5B21B6]" />
              <h3 className="font-display text-lg font-bold text-[#2D2A3E]">
                Rincian Nilai per Penilaian
              </h3>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-12 rounded-xl bg-[#F7F3F8] animate-pulse"
                  />
                ))}
              </div>
            ) : siswaFilteredNilai.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Sparkles className="w-7 h-7 mx-auto text-[#C4B5FD]" />
                <p className="text-sm text-[#6E6A85]">
                  Belum ada nilai yang tercatat untuk filter ini. Terus semangat
                  belajar ya!
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#F2ECE6] text-xs font-semibold text-[#6E6A85]">
                      <th className="py-3 px-4">Mata Pelajaran</th>
                      <th className="py-3 px-4">Jenis Penilaian</th>
                      <th className="py-3 px-4 text-right">Skor</th>
                      <th className="py-3 px-4">Capaian</th>
                      <th className="py-3 px-4 text-right">Tanggal Input</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F6F1F5] text-sm">
                    {siswaFilteredNilai.map((n) => {
                      const label =
                        n.skor >= 85
                          ? 'Hebat!'
                          : n.skor >= 70
                            ? 'Bagus'
                            : 'Terus Berlatih';
                      const labelCls =
                        n.skor >= 85
                          ? 'text-[#065F46]'
                          : n.skor >= 70
                            ? 'text-[#075985]'
                            : 'text-[#92400E]';
                      return (
                        <tr key={n.id} className="hover:bg-[#FDFBFC]">
                          <td className="py-3.5 px-4 font-semibold text-[#2D2A3E]">
                            {n.mapel}
                          </td>
                          <td className="py-3.5 px-4 text-[#4A4563]">
                            {n.jenis === 'tugas' ? 'Tugas' : n.jenis}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono-num font-bold text-[#2D2A3E]">
                            {n.skor}
                          </td>
                          <td
                            className={`py-3.5 px-4 text-xs font-semibold ${labelCls}`}
                          >
                            {label}
                          </td>
                          <td className="py-3.5 px-4 text-right text-xs text-[#7D7893] font-mono-num">
                            {formatTanggal(n.tanggal)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
