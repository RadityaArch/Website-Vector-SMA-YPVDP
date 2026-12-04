import { useState } from 'react';
import { Lightbulb, Menu, X } from 'lucide-react';
import type { ThemeMode } from '../utils/theme.ts';
import { EditableText } from './EditableText.tsx';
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
  textKey: string;
  label: string;
  path: string;
  match: RoutePath['page'][];
  highlighted?: boolean;
}> = [
  { textKey: 'nav.home', label: 'Beranda', path: '/', match: ['home'] },
  { textKey: 'nav.projects', label: 'Proyek', path: '/projects', match: ['projects', 'project-detail'] },
  {
    textKey: 'nav.ideas',
    label: 'Board of Ideas',
    path: '/ideas',
    match: ['ideas'],
    highlighted: true,
  },
  { textKey: 'nav.documentation', label: 'Dokumentasi', path: '/documentation', match: ['documentation'] },
  { textKey: 'nav.about', label: 'Tentang', path: '/about', match: ['about'] },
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
    <header className="fixed top-0 inset-x-0 z-40 px-3 sm:px-6 pt-3 pb-2 pointer-events-none">
      <div className="max-w-[1220px] mx-auto pointer-events-auto skeuo-card rounded-2xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8 relative">
        {/* Zone 1: Brand wordmark + recessed lens emblem */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('/');
          }}
          className="inline-flex items-center gap-3 text-lg font-extrabold tracking-tight text-[#0b1322] dark:text-[#f8fafc] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563eb] rounded-xl"
        >
          <span className="w-9 h-9 overflow-hidden rounded-xl shrink-0 flex items-center justify-center bg-white skeuo-well p-0.5">
            <img
              src="/assets/aistudio/IMG-20261121-WA0000_3ca5ff4c.jpg"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain rounded-lg scale-[1.28]"
            />
          </span>
          <EditableText
            nestedInInteractive
            target={{
              kind: 'pageText',
              key: 'nav.brand',
              label: 'Nama Brand Navbar',
              fallback: 'VECTOR',
            }}
          />
        </a>

        {/* Zone 2: Centered navigation links (Board of Ideas highlighted in center) */}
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
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-extrabold whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563eb] ${
                    active
                      ? 'skeuo-btn-coral text-white'
                      : 'retro-idea-pill text-[#0b1322] dark:text-[#f8fafc] hover:-translate-y-0.5'
                  }`}
                >
                  <Lightbulb
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#fff3cd]' : 'text-[#ea431c] dark:text-[#f59e0b]'
                    }`}
                    aria-hidden="true"
                  />
                  <EditableText
                    nestedInInteractive
                    target={{
                      kind: 'pageText',
                      key: item.textKey,
                      label: `Tautan ${item.label}`,
                      fallback: item.label,
                    }}
                  />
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
                className={`relative px-2.5 py-1.5 rounded-xl text-sm font-bold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563eb] ${
                  active
                    ? 'text-[#1d4ed8] dark:text-[#60a5fa]'
                    : 'text-[#334155] dark:text-[#cbd5e1] hover:text-[#0b1322] dark:hover:text-white'
                }`}
              >
                <EditableText
                  nestedInInteractive
                  target={{
                    kind: 'pageText',
                    key: item.textKey,
                    label: `Tautan ${item.label}`,
                    fallback: item.label,
                  }}
                />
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

        {/* Zone 3: Skeuomorphic Rocker Switch + Primary CTA + Mobile Toggle */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
          <a
            href="/about#programs"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/about#programs');
            }}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-xs font-extrabold text-white rounded-xl skeuo-btn-primary whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
          >
            <EditableText
              nestedInInteractive
              target={{
                kind: 'pageText',
                key: 'nav.cta',
                label: 'Tombol Utama Navbar',
                fallback: 'Program 2027',
              }}
            />
          </a>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl skeuo-btn-key text-[#0b1322] dark:text-[#f8fafc]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Navigasi seluler"
          className="md:hidden max-w-[1220px] mx-auto mt-2 pointer-events-auto skeuo-card rounded-2xl p-3 space-y-2"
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
                className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                  item.highlighted
                    ? active
                      ? 'skeuo-btn-coral text-white'
                      : 'retro-idea-pill text-[#0b1322] dark:text-[#f8fafc]'
                    : active
                      ? 'skeuo-well text-[#1d4ed8] dark:text-[#60a5fa]'
                      : 'text-[#334155] dark:text-[#cbd5e1] hover:bg-white/50 dark:hover:bg-[#232d45]'
                }`}
              >
                {item.highlighted && (
                  <Lightbulb
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#fff3cd]' : 'text-[#ea431c] dark:text-[#f59e0b]'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <EditableText
                  nestedInInteractive
                  target={{
                    kind: 'pageText',
                    key: item.textKey,
                    label: `Tautan ${item.label}`,
                    fallback: item.label,
                  }}
                />
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
