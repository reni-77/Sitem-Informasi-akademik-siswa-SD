import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Save,
  School,
} from 'lucide-react';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  db,
  handleFirestoreError,
  translateAuthError,
} from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  DAFTAR_MAPEL,
  JENIS_PENILAIAN_OPTIONS,
  JenisPenilaian,
  KelasData,
  NilaiData,
  PageId,
  SiswaData,
} from '../types';

interface InputNilaiPageProps {
  onNavigate: (page: PageId) => void;
}

export function InputNilaiPage({ onNavigate }: InputNilaiPageProps) {
  const { userProfile } = useAuth();
  const kelasId = userProfile?.kelasId || '';

  const [kelasInfo, setKelasInfo] = useState<KelasData | null>(null);
  const [siswaList, setSiswaList] = useState<SiswaData[]>([]);
  const [nilaiList, setNilaiList] = useState<NilaiData[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedMapel, setSelectedMapel] = useState<string>(
    DAFTAR_MAPEL[0].nama
  );
  const [selectedJenis, setSelectedJenis] = useState<JenisPenilaian>('tugas');
  const [draftScores, setDraftScores] = useState<Record<string, string>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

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

  // Map existing nilai per siswaId untuk kombinasi mapel + jenis saat ini
  const existingNilaiMap = useMemo(() => {
    const map: Record<string, NilaiData> = {};
    for (const n of nilaiList) {
      if (n.mapel === selectedMapel && n.jenis === selectedJenis) {
        map[n.siswaId] = n;
      }
    }
    return map;
  }, [nilaiList, selectedMapel, selectedJenis]);

  // Sinkronkan draft saat mengganti mapel, jenis, atau data siswa berubah
  useEffect(() => {
    const initial: Record<string, string> = {};
    for (const s of siswaList) {
      const existing = existingNilaiMap[s.id];
      initial[s.id] = existing !== undefined ? String(existing.skor) : '';
    }
    setDraftScores(initial);
    setFieldErrors({});
  }, [siswaList, existingNilaiMap, selectedMapel, selectedJenis]);

  const validateScoreValue = (raw: string): string | null => {
    const trimmed = raw.trim();
    if (trimmed === '') return null; // Kosong berarti tidak diinput pada sesi ini
    const num = Number(trimmed);
    if (Number.isNaN(num) || !Number.isFinite(num)) {
      return 'Nilai harus berupa angka.';
    }
    if (num < 0 || num > 100) {
      return 'Nilai harus di antara 0 sampai 100.';
    }
    return null;
  };

  const handleScoreChange = (siswaId: string, val: string) => {
    setDraftScores((prev) => ({ ...prev, [siswaId]: val }));
    const err = validateScoreValue(val);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (err) {
        next[siswaId] = err;
      } else {
        delete next[siswaId];
      }
      return next;
    });
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !kelasId) return;
    setStatusMsg(null);

    const newErrors: Record<string, string> = {};
    let filledCount = 0;

    for (const s of siswaList) {
      const raw = (draftScores[s.id] ?? '').trim();
      if (raw !== '') {
        filledCount += 1;
        const err = validateScoreValue(raw);
        if (err) {
          newErrors[s.id] = err;
        }
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      setStatusMsg({
        type: 'error',
        text: 'Terdapat nilai di luar rentang 0–100. Periksa kembali kolom bertanda merah sebelum menyimpan.',
      });
      return;
    }

    if (filledCount === 0) {
      setStatusMsg({
        type: 'error',
        text: 'Masukkan minimal satu nilai siswa (angka 0–100) sebelum menyimpan.',
      });
      return;
    }

    setSaving(true);
    try {
      let savedCount = 0;
      for (const s of siswaList) {
        const raw = (draftScores[s.id] ?? '').trim();
        if (raw === '') continue;
        const skorNum = Math.round(Number(raw) * 100) / 100;
        const existing = existingNilaiMap[s.id];

        if (existing) {
          if (existing.skor !== skorNum) {
            await updateDoc(doc(db, 'nilai', existing.id), {
              skor: skorNum,
              guruId: userProfile.uid,
              tanggal: serverTimestamp(),
            });
            savedCount += 1;
          }
        } else {
          await addDoc(collection(db, 'nilai'), {
            siswaId: s.id,
            siswaUid: s.userId || '',
            mapel: selectedMapel,
            jenis: selectedJenis,
            skor: skorNum,
            guruId: userProfile.uid,
            kelasId,
            tanggal: serverTimestamp(),
          });
          savedCount += 1;
        }
      }

      setStatusMsg({
        type: 'success',
        text:
          savedCount > 0
            ? `Berhasil menyimpan ${savedCount} nilai ${selectedJenis.toUpperCase()} mata pelajaran ${selectedMapel}!`
            : 'Semua nilai sudah sesuai dengan data terbaru di database.',
      });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: translateAuthError(err),
      });
    } finally {
      setSaving(false);
    }
  };

  if (!kelasId) {
    return (
      <div className="bg-[#FEF3C7]/70 border border-[#FDE68A] rounded-3xl p-6 flex items-start gap-3 text-[#92400E]">
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
        <div>
          <h3 className="font-bold">Kelas Ampuan Belum Diatur</h3>
          <p className="text-sm mt-1">
            Anda belum terhubung ke kelas mana pun. Hubungi Admin Sekolah untuk
            mengatur kelas yang Anda ampu.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Panel Pemilih Kelas, Mapel, dan Jenis Penilaian */}
      <section className="bg-white border border-[#EFE6EE] rounded-3xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2D2A3E]">
              Input Nilai Siswa
            </h2>
            <p className="text-sm text-[#5C5873]">
              Pilih mata pelajaran dan jenis penilaian, lalu masukkan nilai
              antara 0 sampai 100.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#EDE9FE]/70 border border-[#DDD6FE] text-[#5B21B6] text-sm font-semibold whitespace-nowrap shrink-0">
            <School className="w-4 h-4" />
            <span>Kelas Ampuan: {kelasInfo?.namaKelas || kelasId}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {/* Pilih Mata Pelajaran */}
          <div className="space-y-1.5">
            <label
              htmlFor="select-mapel"
              className="block text-xs font-semibold text-[#4A4563]"
            >
              Mata Pelajaran
            </label>
            <select
              id="select-mapel"
              value={selectedMapel}
              onChange={(e) => {
                setSelectedMapel(e.target.value);
                setStatusMsg(null);
              }}
              className="w-full px-4 py-3 rounded-2xl border border-[#E6DFEA] bg-[#FFFDF9] text-sm font-medium text-[#2D2A3E] focus:outline-none focus:ring-2 focus:ring-[#DDD6FE]"
            >
              {DAFTAR_MAPEL.map((m) => (
                <option key={m.nama} value={m.nama}>
                  {m.nama}
                </option>
              ))}
            </select>
          </div>

          {/* Pilih Jenis Penilaian */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[#4A4563]">
              Jenis Penilaian
            </span>
            <div className="grid grid-cols-3 gap-2 bg-[#FDF7FA] p-1.5 rounded-2xl border border-[#F3E8EF]">
              {JENIS_PENILAIAN_OPTIONS.map((opt) => {
                const active = selectedJenis === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setSelectedJenis(opt.value);
                      setStatusMsg(null);
                    }}
                    className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#FEF3C7] text-[#92400E] shadow-xs'
                        : 'text-[#5C5873] hover:text-[#2D2A3E]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {statusMsg && (
        <div
          role="status"
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border text-sm ${
            statusMsg.type === 'success'
              ? 'bg-[#D1FAE5]/75 border-[#A7F3D0] text-[#065F46]'
              : 'bg-[#FFE4EC]/85 border-[#F9A8D4] text-[#9D174D]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0" />
            )}
            <span className="font-medium">{statusMsg.text}</span>
          </div>
          {statusMsg.type === 'success' && (
            <button
              type="button"
              onClick={() => onNavigate('rekap-nilai')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#065F46] text-xs font-semibold border border-[#A7F3D0] hover:bg-[#ECFDF5] cursor-pointer whitespace-nowrap shrink-0"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              Lihat Rekap Nilai
            </button>
          )}
        </div>
      )}

      {/* Tabel Input Nilai Siswa */}
      <form
        onSubmit={handleSaveAll}
        className="bg-white border border-[#EFE6EE] rounded-3xl p-6 shadow-xs space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#2D2A3E]">
              Daftar Siswa {kelasInfo?.namaKelas || ''}
            </h3>
            <p className="text-xs text-[#6E6A85]">
              Penilaian:{' '}
              <span className="font-semibold text-[#2D2A3E]">
                {selectedMapel}
              </span>{' '}
              ·{' '}
              <span className="font-semibold text-[#2D2A3E]">
                {selectedJenis === 'tugas' ? 'Tugas' : selectedJenis}
              </span>{' '}
              · Rentang skor valid: 0–100
            </p>
          </div>
          <button
            type="submit"
            disabled={saving || loading || siswaList.length === 0}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#7C3AED] hover:bg-[#6D28D9] disabled:opacity-60 text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Menyimpan Nilai...' : 'Simpan Nilai'}
          </button>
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
        ) : siswaList.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#6E6A85]">
            Belum ada siswa terdaftar di kelas ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F2ECE6] text-xs font-semibold text-[#6E6A85]">
                  <th className="py-3 px-4">No</th>
                  <th className="py-3 px-4">NIS</th>
                  <th className="py-3 px-4">Nama Siswa</th>
                  <th className="py-3 px-4">Nilai Tersimpan</th>
                  <th className="py-3 px-4 w-56">Input Nilai (0–100)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F6F1F5] text-sm">
                {siswaList.map((s, idx) => {
                  const saved = existingNilaiMap[s.id];
                  const err = fieldErrors[s.id];
                  return (
                    <tr key={s.id} className="hover:bg-[#FDFBFC]">
                      <td className="py-3.5 px-4 font-mono-num text-[#7D7893]">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4 font-mono-num font-semibold text-[#2D2A3E]">
                        {s.nis}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[#2D2A3E]">
                        {s.nama}
                      </td>
                      <td className="py-3.5 px-4 font-mono-num text-[#5C5873]">
                        {saved !== undefined ? (
                          <span className="text-[#065F46] font-semibold">
                            {saved.skor}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <input
                            type="number"
                            inputMode="decimal"
                            step="any"
                            min={0}
                            max={100}
                            value={draftScores[s.id] ?? ''}
                            onChange={(e) =>
                              handleScoreChange(s.id, e.target.value)
                            }
                            placeholder="0–100"
                            aria-label={`Nilai ${s.nama}`}
                            className={`w-full px-3.5 py-2 rounded-xl border text-sm font-mono-num focus:outline-none focus:ring-2 ${
                              err
                                ? 'border-[#F43F5E] bg-[#FFE4EC]/40 text-[#9D174D] focus:ring-[#F9A8D4]'
                                : 'border-[#E6DFEA] bg-[#FFFDF9] text-[#2D2A3E] focus:ring-[#DDD6FE]'
                            }`}
                          />
                          {err && (
                            <div className="flex items-center gap-1 text-[11px] font-medium text-[#9D174D]">
                              <AlertCircle className="w-3 h-3 shrink-0" />
                              <span>{err}</span>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </form>
    </div>
  );
}
