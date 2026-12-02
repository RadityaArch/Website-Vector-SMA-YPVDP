import { Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../utils/theme.ts';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
  compact?: boolean;
}

export function ThemeToggle({ theme, onToggle, compact = false }: ThemeToggleProps) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
      title={isDark ? 'Mode Gelap Aktif (klik untuk Terang)' : 'Mode Terang Aktif (klik untuk Gelap)'}
      onClick={onToggle}
      className={`group relative inline-flex items-center rounded-full p-1 transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb] shrink-0 cursor-pointer ${
        compact ? 'w-[60px] h-8' : 'w-[68px] h-9'
      } ${
        isDark
          ? 'bg-gradient-to-r from-[#0e1424] to-[#1a243d] border border-[#f2efe4]/15 shadow-[inset_0_3px_8px_rgba(2,4,10,0.9),0_6px_14px_-4px_rgba(18,181,229,0.28)]'
          : 'bg-gradient-to-r from-[#e3edf7] via-[#f7efe0] to-[#f7e2a8] border border-white/95 shadow-[inset_0_3px_6px_rgba(17,28,54,0.16),0_6px_12px_-4px_rgba(229,146,12,0.25)]'
      }`}
    >
      {/* Decorative night stars / day dots inside switch track */}
      <span
        aria-hidden="true"
        className={`absolute left-2.5 flex items-center gap-1 transition-opacity duration-200 ${
          isDark ? 'opacity-90' : 'opacity-0'
        }`}
      >
        <span className="w-1 h-1 rounded-full bg-[#f5b82e]" />
        <span className="w-1.5 h-1.5 rounded-full bg-[#26c2f0]" />
      </span>

      <span
        aria-hidden="true"
        className={`absolute right-2.5 flex items-center gap-0.5 transition-opacity duration-200 ${
          isDark ? 'opacity-0' : 'opacity-85'
        }`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#e0242d]" />
        <span className="w-1 h-1 rounded-full bg-[#13c25a]" />
      </span>

      {/* Sliding 3D clay orb */}
      <span
        aria-hidden="true"
        className={`relative z-10 flex items-center justify-center rounded-full transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          compact ? 'w-6 h-6' : 'w-7 h-7'
        } ${
          isDark
            ? `${compact ? 'translate-x-7' : 'translate-x-8'} bg-gradient-to-br from-[#26c2f0] to-[#1d4ed8] text-white shadow-[0_3px_8px_rgba(2,6,16,0.75),inset_0_2px_4px_rgba(255,255,255,0.55),inset_0_-2px_4px_rgba(10,28,82,0.72)]`
            : 'translate-x-0 bg-gradient-to-br from-[#f5b82e] to-[#e0242d] text-white shadow-[0_3px_8px_rgba(224,36,45,0.34),inset_0_2px_4px_rgba(255,255,255,0.72),inset_0_-2px_4px_rgba(153,27,27,0.45)]'
        }`}
      >
        {isDark ? (
          <Moon className="w-3.5 h-3.5 fill-white/25" />
        ) : (
          <Sun className="w-3.5 h-3.5 fill-white/25" />
        )}
      </span>
    </button>
  );
}
