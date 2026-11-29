import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  LOGIN_MASCOT_IMG,
  PastelSkyDecoration,
  PENCIL_BUDDY_IMG,
  SafeImage,
} from '../components/SchoolDecorations';

export function LoginPage() {
  const { loginWithEmail, authError, clearAuthError } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const displayedError = localError || authError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    if (!email.trim()) {
      setLocalError('Silakan masukkan alamat email Anda terlebih dahulu.');
      return;
    }
    if (!password) {
      setLocalError('Silakan masukkan kata sandi Anda terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Gagal masuk. Silakan coba lagi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen relative bg-[#FFFDF9] flex items-center justify-center p-4 sm:p-8 overflow-hidden">
      <PastelSkyDecoration />

      <div className="relative z-10 w-full max-w-5xl bg-white border border-[#F3E8EF] rounded-3xl shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Panel Ilustrasi Pastel */}
        <div className="lg:col-span-6 bg-gradient-to-br from-[#FFF1F5] via-[#F5F3FF] to-[#E0F2FE] p-6 sm:p-10 flex flex-col justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white border border-[#FBCFE8] flex items-center justify-center text-[#9D174D] shadow-xs shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display font-bold text-lg text-[#2D2A3E] leading-tight">
                Sistem Informasi Akademik Siswa SD
              </div>
              <div className="text-xs text-[#6E6A85]">
                Portal Belajar & Penilaian Sekolah Dasar
              </div>
            </div>
          </div>

          <div className="rounded-3xl overflow-hidden border border-white/80 bg-white/70 shadow-xs">
            <SafeImage
              src={LOGIN_MASCOT_IMG}
              alt="Ilustrasi anak sekolah dasar Indonesia dan maskot pensil ceria"
              fallbackTitle="Selamat Datang di Sekolah Kita!"
              className="w-full h-56 sm:h-72 object-cover"
            />
          </div>

          <div className="flex items-center gap-3.5 bg-white/85 border border-[#FDE68A] rounded-2xl p-4">
            <div className="w-12 h-12 rounded-xl overflow-hidden border border-[#FDE68A] shrink-0">
              <SafeImage
                src={PENCIL_BUDDY_IMG}
                alt="Maskot Pensil Ceria"
                fallbackTitle="Pensil"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-xs sm:text-sm text-[#4A4563] leading-relaxed">
              Pantau perkembangan nilai tugas, UTS, dan UAS dengan rapi, mudah,
              dan menyenangkan untuk Admin, Guru, serta Siswa.
            </p>
          </div>
        </div>

        {/* Panel Form Login */}
        <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9D174D]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Portal Akademik Sekolah Dasar</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2D2A3E] leading-tight">
                Selamat Datang di Sekolah Kita!
              </h1>
              <p className="text-sm text-[#5C5873]">
                Masuk menggunakan email dan kata sandi akun sekolah Anda.
              </p>
            </div>

            {displayedError && (
              <div
                role="alert"
                className="flex items-start gap-3 p-4 rounded-2xl bg-[#FFE4EC]/80 border border-[#F9A8D4] text-[#9D174D] text-sm"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold">Tidak Dapat Masuk</div>
                  <p className="text-xs sm:text-sm leading-relaxed">
                    {displayedError}
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold text-[#2D2A3E]"
                >
                  Email Sekolah
                </label>
                <div className="relative">
                  <Mail className="w-4.5 h-4.5 text-[#8D87A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contoh: budi@sekolah.sch.id"
                    className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#FDFBFC] border border-[#E6DFEA] text-sm text-[#2D2A3E] placeholder:text-[#9D97B2] focus:outline-none focus:ring-2 focus:ring-[#F9A8D4] focus:border-[#F472B6] transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-[#2D2A3E]"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="w-4.5 h-4.5 text-[#8D87A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full pl-11 pr-12 py-3 rounded-2xl bg-[#FDFBFC] border border-[#E6DFEA] text-sm text-[#2D2A3E] placeholder:text-[#9D97B2] focus:outline-none focus:ring-2 focus:ring-[#F9A8D4] focus:border-[#F472B6] transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? 'Sembunyikan kata sandi'
                        : 'Tampilkan kata sandi'
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#7D7893] hover:text-[#2D2A3E] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-[#F472B6] hover:bg-[#EC4899] disabled:opacity-60 text-white font-semibold text-sm shadow-xs transition-all duration-150 cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-4.5 h-4.5" />
                {submitting ? 'Sedang Memeriksa...' : 'Masuk ke Dashboard'}
              </button>
            </form>

            <p className="text-xs text-[#7D7893] text-center leading-relaxed pt-1">
              Belum memiliki akun? Hubungi Admin Sekolah untuk dibuatkan akun
              Guru atau Siswa.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
