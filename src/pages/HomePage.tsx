import { useState, type MouseEvent } from 'react';
import {
  ArrowRight,
  ChevronDown,
  LayoutGrid,
  Lightbulb,
  Pencil,
} from 'lucide-react';
import type { SiteContent } from '../types.ts';
import { useEdit } from '../contexts/EditContext.tsx';
import { EditableText } from '../components/EditableText.tsx';
import { PageCanvasLayer } from '../components/PageCanvasLayer.tsx';
import { SmartImage } from '../components/SmartImage.tsx';

interface HomePageProps {
  content: SiteContent;
  isEditor: boolean;
  isHeroSyncing?: boolean;
  onNavigate: (path: string) => void;
  onOpenEditor: (tab: 'landing' | 'projects' | 'documentation') => void;
}

export function HomePage({
  content,
  isEditor,
  isHeroSyncing = false,
  onNavigate,
  onOpenEditor,
}: HomePageProps) {
  const { landing } = content;
  const edit = useEdit();

  const [spotPos, setSpotPos] = useState({ x: 50, y: 45 });

  const sanitizedHeroUrl =
    landing.heroImageUrl &&
    !landing.heroImageUrl.includes('hero_vector_robotics_workshop_')
      ? landing.heroImageUrl
      : '/images/hero-vector-lab.svg';

  const resolvedHeroBg = isHeroSyncing ? '' : sanitizedHeroUrl;

  const displayTitle =
    !landing.heroHeadline ||
    landing.heroHeadline ===
      'Merancang Masa Depan Lewat Kode, Rangkaian, dan Robotika.'
      ? 'VECTOR'
      : landing.heroHeadline;

  const handleHeroMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setSpotPos({ x, y });
  };

  const handleScrollToIntro = () => {
    const el =
      document.getElementById('intro-section') ||
      document.getElementById('home-canvas-stage');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const isEditingHomeCanvas = Boolean(
    isEditor && edit?.canvasEditPage === 'home'
  );

  return (
    <div className="space-y-8 sm:space-y-10 pb-8">
      {/* Full-Screen Cinematic Hero Photo Stage */}
      <section
        onMouseMove={handleHeroMouseMove}
        className="relative w-full min-h-[100svh] overflow-hidden flex items-center justify-center bg-[#080c16]"
      >
        {/* Full-bleed Photo with Gentle Cinema Zoom */}
        <div className="absolute inset-0 overflow-hidden">
          <SmartImage
            src={resolvedHeroBg}
            alt="Aktivitas laboratorium robotika dan elektronika VECTOR SMA YPVDP"
            className="w-full h-full object-cover hero-bg-motion opacity-90"
            hideFallbackContent
            eager
          />
        </div>

        {/* Measured Cinematic Scrim for High Readability Contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#070b14]/80 via-[#0a101d]/58 to-[#070b14]/92"
        />

        {/* Subtle Interactive Light Reflection */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none transition-opacity duration-300"
          style={{
            background: `radial-gradient(620px circle at ${spotPos.x}% ${spotPos.y}%, rgba(59, 130, 246, 0.2), rgba(234, 67, 28, 0.1) 46%, transparent 76%)`,
          }}
        />

        {/* Center-Aligned Bold Hero Typography & Tactile Hardware Actions */}
        <div className="relative z-10 w-full max-w-4xl mx-auto px-6 sm:px-10 pt-24 pb-20 text-center flex flex-col items-center space-y-6">
          <div className="space-y-3 animate-reveal-1">
            <EditableText
              as="h1"
              target={{
                kind: 'landing',
                field: 'heroHeadline',
                label: 'Judul Utama Hero',
              }}
              fallback={displayTitle}
              className="font-extrabold tracking-tight leading-none hero-clay-wordmark block"
              style={{ fontSize: 'clamp(3.5rem, 10vw, 6.75rem)' }}
            />
            <EditableText
              as="p"
              target={{
                kind: 'pageText',
                key: 'home.heroSubTitle',
                label: 'Sub-judul Sekolah di Hero',
                fallback: 'SMA YPVDP',
              }}
              className="font-serif italic tracking-[0.26em] text-base sm:text-xl font-bold text-[#fbbf24] drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] inline-block"
            />
          </div>

          <div
            aria-hidden="true"
            className="w-24 sm:w-32 h-1.5 rounded-full retro-stripe-bar animate-reveal-1"
          />

          <EditableText
            as="p"
            target={{
              kind: 'landing',
              field: 'heroSubheadline',
              label: 'Paragraf Pengantar Hero',
              multiline: true,
            }}
            fallback={landing.heroSubheadline}
            className="animate-reveal-2 text-base sm:text-xl text-[#f1f5f9] leading-relaxed max-w-2xl font-medium drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] block"
          />

          <div className="animate-reveal-3 flex flex-wrap items-center justify-center gap-4 pt-3">
            <a
              href="/projects"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/projects');
              }}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-extrabold text-white skeuo-btn-primary whitespace-nowrap shrink-0"
            >
              <EditableText
                nestedInInteractive
                target={{
                  kind: 'pageText',
                  key: 'home.ctaProjects',
                  label: 'Tombol CTA Proyek Hero',
                  fallback: 'Jelajahi Proyek',
                }}
              />
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>

            <a
              href="/ideas"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/ideas');
              }}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-extrabold text-white skeuo-btn-coral whitespace-nowrap shrink-0"
            >
              <Lightbulb className="w-4 h-4 text-[#fff3cd]" aria-hidden="true" />
              <EditableText
                nestedInInteractive
                target={{
                  kind: 'pageText',
                  key: 'home.ctaIdeas',
                  label: 'Tombol CTA Board of Ideas Hero',
                  fallback: 'Board of Ideas',
                }}
              />
            </a>

            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/about');
              }}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-extrabold text-[#0b1322] bg-[#f5f8fc] hover:bg-white border border-white/90 shadow-[0_10px_22px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,1)] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 whitespace-nowrap shrink-0"
            >
              <EditableText
                nestedInInteractive
                target={{
                  kind: 'pageText',
                  key: 'home.ctaAbout',
                  label: 'Tombol CTA Tentang Hero',
                  fallback: 'Tentang VECTOR',
                }}
              />
            </a>

            {isEditor && (
              <button
                type="button"
                onClick={() => onOpenEditor('landing')}
                className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-xl text-xs font-extrabold text-[#0b1322] bg-[#e5ebf3] hover:bg-white shadow-md whitespace-nowrap shrink-0"
              >
                <Pencil className="w-3.5 h-3.5 text-[#1d4ed8]" aria-hidden="true" />
                Edit Beranda
              </button>
            )}
          </div>
        </div>

        {/* Animated Tactile Scroll Dial Cue */}
        <button
          type="button"
          onClick={handleScrollToIntro}
          aria-label="Gulir ke pengenalan VECTOR"
          className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/30 text-white flex items-center justify-center shadow-[0_8px_20px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.4)] animate-float-cue cursor-pointer transition-colors"
        >
          <ChevronDown className="w-5 h-5" aria-hidden="true" />
        </button>
      </section>

      {/* Kanvas Terpadu Beranda (Semua Bagian Bebas Digeser, Diubah Ukuran, Ditambah, atau Dihapus) */}
      <section
        id="home-canvas-stage"
        aria-label="Bagian Konten Beranda"
        className="px-4 sm:px-6 scroll-mt-24"
      >
        <div className="max-w-[1200px] mx-auto space-y-4">
          {isEditor && !isEditingHomeCanvas && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl skeuo-well">
              <span className="text-xs font-bold text-[#334155] dark:text-[#cbd5e1]">
                Semua bagian di bawah ini dapat digeser, diubah ukuran, ditambah
                tombol, atau dihapus lewat Kanvas Beranda.
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => edit?.setCanvasEditPage('home')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold text-white skeuo-btn-coral"
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                  Atur Tata Letak Kanvas
                </button>
              </div>
            </div>
          )}

          <PageCanvasLayer page="home" flowMode />
        </div>
      </section>
    </div>
  );
}
