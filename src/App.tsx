import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/AppShell';
import { MascotBadge } from './components/SchoolDecorations';
import { LoginPage } from './pages/LoginPage';
import { DashboardAdminPage } from './pages/DashboardAdminPage';
import { KelolaSiswaPage } from './pages/KelolaSiswaPage';
import { DashboardGuruPage } from './pages/DashboardGuruPage';
import { InputNilaiPage } from './pages/InputNilaiPage';
import { RekapNilaiPage } from './pages/RekapNilaiPage';
import { DashboardSiswaPage } from './pages/DashboardSiswaPage';
import { PageId, Peran } from './types';

const DEFAULT_PAGE_BY_ROLE: Record<Peran, PageId> = {
  admin: 'dashboard-admin',
  guru: 'dashboard-guru',
  siswa: 'dashboard-siswa',
};

const ALLOWED_PAGES_BY_ROLE: Record<Peran, PageId[]> = {
  admin: ['dashboard-admin', 'kelola-siswa'],
  guru: ['dashboard-guru', 'input-nilai', 'rekap-nilai'],
  siswa: ['dashboard-siswa', 'rekap-nilai'],
};

const PAGE_TITLES: Record<PageId, string> = {
  login: 'Masuk Sekolah',
  'dashboard-admin': 'Dashboard Admin',
  'kelola-siswa': 'Kelola Siswa',
  'dashboard-guru': 'Dashboard Guru',
  'input-nilai': 'Input Nilai',
  'rekap-nilai': 'Rekap Nilai',
  'dashboard-siswa': 'Dashboard Siswa',
};

function AppRouter() {
  const { userProfile, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState<PageId>('login');

  useEffect(() => {
    if (loading) return;
    if (!userProfile) {
      setCurrentPage('login');
      return;
    }

    const allowed = ALLOWED_PAGES_BY_ROLE[userProfile.peran];
    if (!allowed.includes(currentPage)) {
      setCurrentPage(DEFAULT_PAGE_BY_ROLE[userProfile.peran]);
    }
  }, [userProfile, loading, currentPage]);

  const handleNavigate = (page: PageId) => {
    if (!userProfile) return;
    const allowed = ALLOWED_PAGES_BY_ROLE[userProfile.peran];
    if (allowed.includes(page)) {
      setCurrentPage(page);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFFDF9] flex flex-col items-center justify-center gap-4 p-6">
        <MascotBadge size="lg" />
        <div className="text-center space-y-1">
          <div className="font-display font-bold text-lg text-[#2D2A3E]">
            Memuat Sistem Akademik SD...
          </div>
          <div className="text-xs text-[#6E6A85]">
            Menyiapkan ruang belajar sekolah dasar
          </div>
        </div>
      </div>
    );
  }

  if (!userProfile) {
    return <LoginPage />;
  }

  const activePage = ALLOWED_PAGES_BY_ROLE[userProfile.peran].includes(
    currentPage
  )
    ? currentPage
    : DEFAULT_PAGE_BY_ROLE[userProfile.peran];

  return (
    <AppShell
      currentPage={activePage}
      onNavigate={handleNavigate}
      pageTitle={PAGE_TITLES[activePage]}
    >
      {activePage === 'dashboard-admin' && (
        <DashboardAdminPage onNavigate={handleNavigate} />
      )}
      {activePage === 'kelola-siswa' && <KelolaSiswaPage />}
      {activePage === 'dashboard-guru' && (
        <DashboardGuruPage onNavigate={handleNavigate} />
      )}
      {activePage === 'input-nilai' && (
        <InputNilaiPage onNavigate={handleNavigate} />
      )}
      {activePage === 'rekap-nilai' && <RekapNilaiPage />}
      {activePage === 'dashboard-siswa' && (
        <DashboardSiswaPage onNavigate={handleNavigate} />
      )}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </ErrorBoundary>
  );
}
