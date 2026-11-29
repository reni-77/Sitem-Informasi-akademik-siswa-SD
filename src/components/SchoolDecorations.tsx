import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';

export const LOGIN_MASCOT_IMG =
  '/src/assets/images/login_school_mascot_1795209599473.jpg';
export const PENCIL_BUDDY_IMG =
  '/src/assets/images/mascot_pencil_buddy_1795209599026.jpg';
export const STUDENT_BOOKS_IMG =
  '/src/assets/images/student_hero_books_1795209598727.jpg';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle = 'Ilustrasi Sekolah',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#FFE4EC] via-[#EDE9FE] to-[#E0F2FE] text-[#5B21B6] p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="w-8 h-8 opacity-80" />
        <span className="text-xs font-semibold text-center">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function PastelSkyDecoration() {
  return (
    <div
      className="pointer-events-none select-none overflow-hidden absolute inset-0 z-0"
      aria-hidden="true"
    >
      {/* Awan lembut kiri atas */}
      <svg
        className="absolute -top-6 -left-8 w-56 h-32 text-[#E0F2FE]/60"
        viewBox="0 0 220 120"
        fill="currentColor"
      >
        <path d="M40 95h140c18 0 32-13 32-29 0-15-12-27-27-29-4-18-20-31-40-31-18 0-34 11-40 27-4-2-9-3-14-3-16 0-29 12-31 28-14 2-24 14-24 27 0 6 2 10 4 10z" />
      </svg>

      {/* Pelangi pastel sudut kanan atas */}
      <svg
        className="absolute -top-4 right-8 w-44 h-24 opacity-45"
        viewBox="0 0 180 100"
        fill="none"
      >
        <path
          d="M15 90 C15 35, 165 35, 165 90"
          stroke="#FBCFE8"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M28 90 C28 45, 152 45, 152 90"
          stroke="#FDE68A"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M41 90 C41 55, 139 55, 139 90"
          stroke="#A7F3D0"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M54 90 C54 65, 126 65, 126 90"
          stroke="#BAE6FD"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>

      {/* Bintang kecil */}
      <svg
        className="absolute bottom-12 left-10 w-7 h-7 text-[#FBBF24]/50"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 2l2.6 6.2 6.7.6-5.1 4.4 1.5 6.6L12 16.3 6.3 19.8l1.5-6.6-5.1-4.4 6.7-.6z" />
      </svg>
      <svg
        className="absolute top-1/3 right-6 w-5 h-5 text-[#C4B5FD]/70"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 2l2.6 6.2 6.7.6-5.1 4.4 1.5 6.6L12 16.3 6.3 19.8l1.5-6.6-5.1-4.4 6.7-.6z" />
      </svg>
    </div>
  );
}

export function MascotBadge({
  size = 'md',
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const dim =
    size === 'sm'
      ? 'w-11 h-11'
      : size === 'lg'
        ? 'w-20 h-20'
        : 'w-14 h-14';
  return (
    <div
      className={`${dim} rounded-2xl overflow-hidden border border-[#FDE68A] bg-[#FEF3C7]/60 shrink-0 shadow-xs ${className}`}
    >
      <SafeImage
        src={PENCIL_BUDDY_IMG}
        alt="Maskot Pensil Ceria Sekolah Dasar"
        fallbackTitle="Pensil Ceria"
        className="w-full h-full object-cover"
      />
    </div>
  );
}
