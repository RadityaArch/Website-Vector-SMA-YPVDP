import { useState } from 'react';
import { Lightbulb, Menu, X } from 'lucide-react';

export type RoutePath =
  | { page: 'home' }
  | { page: 'projects' }
  | { page: 'project-detail'; slug: string }
  | { page: 'ideas' }
  | { page: 'documentation' }
  | { page: 'about' };

interface NavbarProps {
  currentPage: RoutePath['page'];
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

export function Navbar({ currentPage, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#f6f9fe]/95 backdrop-blur-sm border-b border-[#d4e1f3]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('/');
          }}
          className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#0a1d37] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d4ed8] rounded-[2px]"
        >
          <span className="w-9 h-9 overflow-hidden rounded-[2px] shrink-0 flex items-center justify-center">
            <img
              src="/assets/aistudio/IMG-20261121-WA0000_3ca5ff4c.jpg"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain scale-[1.35] mix-blend-multiply"
            />
          </span>
          <span>VECTOR</span>
        </a>

        {/* Zone 2: Navigation links (Board of Ideas centered & highlighted) */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-5 lg:gap-7"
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
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] text-sm font-semibold whitespace-nowrap shrink-0 border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d4ed8] ${
                    active
                      ? 'bg-[#1d4ed8] text-white border-[#1d4ed8] shadow-[0_2px_0_0_#1e3a8a]'
                      : 'bg-[#ebf3fe] text-[#1d4ed8] border-[#93c5fd] hover:bg-[#dbeafe] hover:border-[#60a5fa]'
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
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
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d4ed8] rounded-[2px] ${
                  active
                    ? 'text-[#1d4ed8] font-semibold'
                    : 'text-[#334e73] hover:text-[#0a1d37]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[#1d4ed8]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Primary action + mobile toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="/about#programs"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('/about#programs');
            }}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white rounded-[2px] btn-tactile whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]"
          >
            Program 2027
          </a>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-[2px] btn-tactile-secondary text-[#0a1d37]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Navigasi seluler"
          className="md:hidden border-t border-[#d4e1f3] bg-white px-4 py-3 space-y-1.5"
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
                className={`flex items-center gap-2 px-3 py-2.5 rounded-[2px] text-sm font-medium ${
                  item.highlighted
                    ? active
                      ? 'bg-[#1d4ed8] text-white font-semibold'
                      : 'bg-[#ebf3fe] text-[#1d4ed8] border border-[#93c5fd] font-semibold'
                    : active
                      ? 'bg-[#ebf2fc] text-[#1d4ed8] font-semibold'
                      : 'text-[#334e73] hover:bg-[#f6f9fe]'
                }`}
              >
                {item.highlighted && (
                  <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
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
