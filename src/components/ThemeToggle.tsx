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
      className={`group relative inline-flex items-center rounded-xl p-1 skeuo-well transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb] shrink-0 cursor-pointer ${
        compact ? 'w-[70px] h-9' : 'w-[78px] h-10'
      }`}
    >
      {/* Left slot icon (Sun) inside recessed channel */}
      <span
        aria-hidden="true"
        className={`w-1/2 flex items-center justify-center transition-opacity duration-200 ${
          isDark ? 'opacity-50 text-[#94a3b8]' : 'opacity-0'
        }`}
      >
        <Sun className="w-3.5 h-3.5" />
      </span>

      {/* Right slot icon (Moon) inside recessed channel */}
      <span
        aria-hidden="true"
        className={`w-1/2 flex items-center justify-center transition-opacity duration-200 ${
          isDark ? 'opacity-0' : 'opacity-55 text-[#334155]'
        }`}
      >
        <Moon className="w-3.5 h-3.5" />
      </span>

      {/* Physical molded rocker switch keycap with tactile grip grooves */}
      <span
        aria-hidden="true"
        className={`absolute top-1 bottom-1 left-1 rounded-lg flex items-center justify-center gap-1 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          compact ? 'w-7' : 'w-8'
        } ${
          isDark
            ? `${compact ? 'translate-x-[34px]' : 'translate-x-[38px]'} skeuo-rocker-slate text-white`
            : 'translate-x-0 skeuo-rocker-red text-white'
        }`}
      >
        <span className="w-[2px] h-3 rounded-full bg-white/40" />
        {isDark ? (
          <Moon className="w-3 h-3 fill-white/25" />
        ) : (
          <Sun className="w-3 h-3 fill-white/25" />
        )}
        <span className="w-[2px] h-3 rounded-full bg-white/40" />
      </span>
    </button>
  );
}
