export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'vector_theme_preference';

export function resolveInitialTheme(
  storedPreference: string | null | undefined,
  systemPrefersDark: boolean
): ThemeMode {
  if (storedPreference === 'dark') return 'dark';
  if (storedPreference === 'light') return 'light';
  return systemPrefersDark ? 'dark' : 'light';
}

export function toggleThemeMode(current: ThemeMode): ThemeMode {
  return current === 'dark' ? 'light' : 'dark';
}

export interface RetroAccent {
  name: string;
  hex: string;
  darkHex: string;
  softBgClass: string;
  textClass: string;
  barColor: string;
}

/**
 * 4-color cassette-futurism retro palette inspired by vintage hardware & ARC Raiders:
 * Crimson Red, Arcade Amber/Gold, Signal Green, and Retro Cyan-Blue.
 */
export const RETRO_SPECTRUM: readonly RetroAccent[] = [
  {
    name: 'red',
    hex: '#e0242d',
    darkHex: '#f85149',
    softBgClass:
      'bg-[#fdf0ef] dark:bg-[#2a1519] border-[#f6c4c0] dark:border-[#63292d]',
    textClass: 'text-[#cf2028] dark:text-[#ff6b63]',
    barColor: '#e0242d',
  },
  {
    name: 'amber',
    hex: '#e5920c',
    darkHex: '#f5b82e',
    softBgClass:
      'bg-[#fdf6e7] dark:bg-[#2a2112] border-[#f5dca6] dark:border-[#5e471a]',
    textClass: 'text-[#be7405] dark:text-[#f5b82e]',
    barColor: '#f5a623',
  },
  {
    name: 'green',
    hex: '#11a84d',
    darkHex: '#25d366',
    softBgClass:
      'bg-[#ecf9f1] dark:bg-[#11281d] border-[#aee6c5] dark:border-[#1e5339]',
    textClass: 'text-[#0e8f41] dark:text-[#2fd672]',
    barColor: '#13c25a',
  },
  {
    name: 'cyan',
    hex: '#0e95c9',
    darkHex: '#26c2f0',
    softBgClass:
      'bg-[#ecf7fc] dark:bg-[#112536] border-[#b2e0f4] dark:border-[#1e4c6e]',
    textClass: 'text-[#0c82b0] dark:text-[#33c7f2]',
    barColor: '#12b5e5',
  },
] as const;

export function getRetroAccent(index: number): RetroAccent {
  const safeIndex = Math.abs(index) % RETRO_SPECTRUM.length;
  return RETRO_SPECTRUM[safeIndex];
}
