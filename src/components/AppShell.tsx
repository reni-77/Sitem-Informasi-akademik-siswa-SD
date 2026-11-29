import React, { useState } from 'react';
import {
  BookOpenCheck,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  PenLine,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { PageId, Peran } from '../types';
import { MascotBadge } from './SchoolDecorations';

interface NavItem {
  id: PageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeBg: string;
  activeText: string;
}

const NAV_BY_ROLE: Record<Peran, NavItem[]> = {
  admin: [
    {
      id: 'dashboard-admin',
      label: 'Dashboard Admin',
      icon: LayoutDashboard,
      activeBg: 'bg-[#FFE4EC]',
      activeText: 'text-[#9D174D]',
    },
    {
      id: 'kelola-siswa',
      label: 'Kelola Siswa',
      icon: Users,
      activeBg: 'bg-[#E0F2FE]',
      activeText: 'text-[#075985]',
    },
  ],
  guru: [
    {
      id: 'dashboard-guru',
      label: 'Dashboard Guru',
      icon: LayoutDashboard,
      activeBg: 'bg-[#EDE9FE]',
      activeText: 'text-[#5B21B6]',
    },
    {
      id: 'input-nilai',
      label: 'Input Nilai',
      icon: PenLine,
      activeBg: 'bg-[#FEF3C7]',
      activeText: 'text-[#92400E]',
    },
    {
      id: 'rekap-nilai',
      label: 'Rekap Nilai',
      icon: ClipboardList,
      activeBg: 'bg-[#D1FAE5]',
      activeText: 'text-[#065F46]',
    },
  ],
  siswa: [
    {
      id: 'dashboard-siswa',
      label: 'Dashboard Siswa',
      icon: LayoutDashboard,
      activeBg: 'bg-[#E0F2FE]',
      activeText: 'text-[#075985]',
    },
    {
      id: 'rekap-nilai',
      label: 'Rekap Nilai',
      icon: BookOpenCheck,
      activeBg: 'bg-[#FFE4EC]',
      activeText: 'text-[#9D174D]',
    },
  ],
};

const ROLE_LABEL: Record<Peran, string> = {
  admin: 'Admin Sekolah',
  guru: 'Guru Kelas',
  siswa: 'Siswa SD',
};

interface AppShellProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  pageTitle: string;
  children: React.ReactNode;
}

export function AppShell({
  currentPage,
  onNavigate,
  pageTitle,
  children,
}: AppShellProps) {
  const { userProfile, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!userProfile) return null;

  const navItems = NAV_BY_ROLE[userProfile.peran];

  const handleNavClick = (id: PageId) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-[#2D2A3E] flex flex-col lg:flex-row">
      {/* Sidebar Desktop Pastel */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[264px] lg:shrink-0 bg-[#FDF7FA] border-r border-[#F3E8EF] p-5 justify-between">
        <div className="space-y-7">
          {/* Brand */}
          <div className="flex items-center gap-3 px-1">
            <MascotBadge size="sm" />
            <div className="min-w-0">
              <div className="font-display font-bold text-base leading-tight text-[#2D2A3E] truncate">
                SIAKAD SD
              </div>
              <div className="text-xs text-[#6E6A85] truncate">
                Sekolah Dasar Ceria
              </div>
            </div>
          </div>

          {/* Menu Navigasi */}
          <nav className="space-y-1.5" aria-label="Navigasi Utama">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? `${item.activeBg} ${item.activeText} shadow-xs`
                      : 'text-[#5C5873] hover:bg-white hover:text-[#2D2A3E]'
                  }`}
                >
                  <Icon className="w-4.5 h-4.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Kartu Profil & Keluar */}
        <div className="space-y-3 pt-4 border-t border-[#F3E8EF]">
          <div className="bg-white border border-[#EFE6EE] rounded-2xl p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#6E6A85]">
              <GraduationCap className="w-3.5 h-3.5 text-[#8B5CF6] shrink-0" />
              <span>{ROLE_LABEL[userProfile.peran]}</span>
            </div>
            <div className="font-semibold text-sm text-[#2D2A3E] truncate">
              {userProfile.nama}
            </div>
            <div className="text-xs text-[#7D7893] truncate">
              {userProfile.email}
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#FBCFE8] text-[#9D174D] text-sm font-semibold hover:bg-[#FFE4EC]/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Drawer Navigasi Mobile / Tablet */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#2D2A3E]/30 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-[#FDF7FA] h-full p-5 flex flex-col justify-between shadow-xl z-10">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <MascotBadge size="sm" />
                  <span className="font-display font-bold text-base text-[#2D2A3E]">
                    SIAKAD SD
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Tutup Menu"
                  className="w-10 h-10 rounded-xl bg-white border border-[#EFE6EE] flex items-center justify-center text-[#5C5873] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="space-y-1.5" aria-label="Menu Mobile">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? `${item.activeBg} ${item.activeText}`
                          : 'text-[#5C5873] hover:bg-white'
                      }`}
                    >
                      <Icon className="w-4.5 h-4.5 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-3 pt-4 border-t border-[#F3E8EF]">
              <div className="bg-white border border-[#EFE6EE] rounded-2xl p-3">
                <div className="text-xs text-[#6E6A85]">
                  {ROLE_LABEL[userProfile.peran]}
                </div>
                <div className="font-semibold text-sm text-[#2D2A3E] truncate">
                  {userProfile.nama}
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#FBCFE8] text-[#9D174D] text-sm font-semibold cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Keluar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Ringkas */}
        <header className="sticky top-0 z-30 bg-[#FFFDF9]/90 backdrop-blur-sm border-b border-[#F2ECE6] px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka Menu"
              className="lg:hidden w-10 h-10 rounded-xl bg-white border border-[#EFE6EE] flex items-center justify-center text-[#2D2A3E] shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#7D7893] whitespace-nowrap">
                {ROLE_LABEL[userProfile.peran]}
              </span>
              <span className="hidden sm:inline text-[#C9C3D8]" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-bold text-base sm:text-lg text-[#2D2A3E] truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden md:inline text-sm font-medium text-[#5C5873] truncate max-w-[200px]">
              {userProfile.nama}
            </span>
            <button
              type="button"
              onClick={logout}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFE4EC] text-[#9D174D] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </header>

        {/* Viewport Konten */}
        <main className="flex-1 px-4 sm:px-8 py-6 pb-24 lg:pb-10 max-w-[1280px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Bottom Bar Mobile Compact (<= 15% tinggi layar) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-sm border-t border-[#F2ECE6] px-2 py-1.5 flex items-center justify-around"
        aria-label="Navigasi Cepat Bawah"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-colors min-h-[44px] cursor-pointer ${
                isActive ? `${item.activeBg} ${item.activeText}` : 'text-[#6E6A85]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
