import { useState } from 'react';
import { Lightbulb, Menu, X } from 'lucide-react';
import type { ThemeMode } from '../utils/theme.ts';
import { ThemeToggle } from './ThemeToggle.tsx';

export type RoutePath =
  | { page: 'home' }
  | { page: 'projects' }
  | { page: 'project-detail'; slug: string }
  | { page: 'ideas' }
  | { page: 'documentation' }
  | { page: 'about' };

interface NavbarProps {
  currentPage: RoutePath['page'];
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
}

const NAV_ITEMS: Array<{
  label: string;
  path: string;
  match: RoutePath['page'][];
  highlighted?: boolean;
}> = [
  { label: 'Beranda', path: '/', match: ['home'] },
  { label: 'Proyek', path: '/projects', match: ['projects', 'project-detail'] },
  {
    label: 'Board of Ideas',
    path: '/ideas',
    match: ['ideas'],
    highlighted: true,
  },
  { label: 'Dokumentasi', path: '/documentation', match: ['documentation'] },
  { label: 'Tentang', path: '/about', match: ['about'] },
];

export function Navbar({
  currentPage,
  theme,
  onToggleTheme,
  onNavigate,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 px-3 sm:px-6 pt-3 pb-2 pointer-events-none">
      <div className="max-w-[1220px] mx-auto pointer-events-auto clay-card rounded-2xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8 relative">
        {/* Zone 1: Brand wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('/');
          }}
          className="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#111827] dark:text-[#f2efe4] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563eb] rounded-xl"
        >
          <span className="w-9 h-9 overflow-hidden rounded-xl shrink-0 flex items-center justify-center bg-white border border-[#dbe7fa] shadow-sm">
            <img
              src="/assets/aistudio/IMG-20261121-WA0000_3ca5ff4c.jpg"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain scale-[1.3]"
            />
          </span>
          <span>VECTOR</span>
        </a>

        {/* Zone 2: Navigation links (Board of Ideas centered & highlighted) */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-4 lg:gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const active = item.match.includes(currentPage);

            if (item.highlighted) {
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.path);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563eb] ${
                    active
                      ? 'btn-tactile text-white'
                      : 'retro-idea-pill text-[#111827] dark:text-[#f2efe4] hover:-translate-y-0.5'
                  }`}
                >
                  <Lightbulb
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#f5b82e]' : 'text-[#e5920c]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </a>
              );
            }

            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.path);
                }}
                aria-current={active ? 'page' : undefined}
                className={`relative px-2.5 py-1.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563eb] ${
                  active
                    ? 'text-[#1d4ed8] dark:text-[#33c7f2]'
                    : 'text-[#43536e] dark:text-[#a8b5cf] hover:text-[#111827] dark:hover:text-[#f2efe4]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 -bottom-0.5 h-[3px] rounded-full retro-stripe-bar"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Theme switch + primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
          <a
            href="/about#programs"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/about#programs');
            }}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-xs font-bold text-white rounded-xl btn-tactile whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
          >
            Program 2027
          </a>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl btn-tactile-secondary text-[#111827] dark:text-[#f2efe4]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Navigasi seluler"
          className="md:hidden max-w-[1220px] mx-auto mt-2 pointer-events-auto clay-card rounded-2xl p-3 space-y-2"
        >
          {NAV_ITEMS.map((item) => {
            const active = item.match.includes(currentPage);
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.path);
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                  item.highlighted
                    ? active
                      ? 'btn-tactile text-white'
                      : 'retro-idea-pill text-[#111827] dark:text-[#f2efe4]'
                    : active
                      ? 'clay-inset text-[#1d4ed8] dark:text-[#33c7f2]'
                      : 'text-[#43536e] dark:text-[#a8b5cf] hover:bg-[#e5eefb]/60 dark:hover:bg-[#212a42]/60'
                }`}
              >
                {item.highlighted && (
                  <Lightbulb
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#f5b82e]' : 'text-[#e5920c]'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
