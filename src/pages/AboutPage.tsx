import { LayoutGrid, Pencil } from 'lucide-react';
import type { AboutConfig } from '../types.ts';
import { useEdit } from '../contexts/EditContext.tsx';
import { PageCanvasLayer } from '../components/PageCanvasLayer.tsx';

interface AboutPageProps {
  about: AboutConfig;
  isEditor: boolean;
  onNavigate: (path: string) => void;
  onOpenEditor: (tab: 'about') => void;
}

const ABOUT_QUICK_LINKS = [
  { href: '#intro', anchor: 'intro', label: '01. Pengenalan' },
  { href: '#possibilities', anchor: 'possibilities', label: '02. Peluang Proyek' },
  { href: '#roadmap', anchor: 'roadmap', label: '03. Peta Jalan' },
  { href: '#keychain', anchor: 'keychain', label: '04. Proyek Perdana' },
  { href: '#programs', anchor: 'programs', label: '05. Program Kerja 2027' },
] as const;

export function AboutPage({
  isEditor,
  onOpenEditor,
}: AboutPageProps) {
  const edit = useEdit();
  const isEditingAboutCanvas = Boolean(
    isEditor && edit?.canvasEditPage === 'about'
  );

  const handleQuickJump = (e: React.MouseEvent, anchor: string) => {
    const target =
      document.getElementById(anchor) ||
      document.querySelector<HTMLElement>(`[data-about-anchor="${anchor}"]`);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', `/about#${anchor}`);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-6">
      {/* Navigasi Bagian Halaman dalam Recessed Track */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Bagian halaman Tentang"
          className="flex items-center gap-1.5 p-1.5 rounded-xl skeuo-well overflow-x-auto max-w-full"
        >
          {ABOUT_QUICK_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleQuickJump(e, link.anchor)}
              className="px-3.5 py-2 rounded-lg text-xs font-extrabold text-[#334155] dark:text-[#cbd5e1] hover:text-[#0b1322] dark:hover:text-white hover:bg-white/75 dark:hover:bg-[#1f293d] whitespace-nowrap shrink-0 transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {isEditor && (
          <button
            type="button"
            onClick={() => onOpenEditor('about')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key whitespace-nowrap shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            Edit Halaman Tentang
          </button>
        )}
      </div>

      {/* Bilah Pintasan Kanvas Bebas untuk Editor */}
      {isEditor && !isEditingAboutCanvas && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl skeuo-well">
          <span className="text-xs font-bold text-[#334155] dark:text-[#cbd5e1]">
            Semua bagian di halaman Tentang bebas digeser, diubah ukuran,
            ditambah blok teks/gambar/tombol, atau dihapus lewat Kanvas Tentang.
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => edit?.setCanvasEditPage('about')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold text-white skeuo-btn-coral"
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              Atur Tata Letak Kanvas
            </button>
          </div>
        </div>
      )}

      {/* Kanvas Terpadu Halaman Tentang */}
      <section aria-label="Konten Halaman Tentang VECTOR">
        <PageCanvasLayer page="about" flowMode />
      </section>
    </div>
  );
}
