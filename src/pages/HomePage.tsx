import { useState, type MouseEvent } from 'react';
import { ArrowRight, ChevronDown, Lightbulb, Pencil } from 'lucide-react';
import type { SiteContent } from '../types.ts';
import { formatDocCategory, formatProjectCategory } from '../utils/labels.ts';
import { getRetroAccent } from '../utils/theme.ts';
import { SmartImage } from '../components/SmartImage.tsx';
import defaultHeroPhoto from '../assets/images/hero_vector_robotics_workshop_1796231292950.jpg';

interface HomePageProps {
  content: SiteContent;
  isEditor: boolean;
  onNavigate: (path: string) => void;
  onOpenEditor: (tab: 'landing' | 'projects' | 'documentation') => void;
}

const DEFAULT_HERO_PHOTO = defaultHeroPhoto;

export function HomePage({
  content,
  isEditor,
  onNavigate,
  onOpenEditor,
}: HomePageProps) {
  const { landing } = content;
  const featuredProjects = content.projects.filter((p) => p.featuredOnLanding);
  const displayedProjects =
    featuredProjects.length > 0 ? featuredProjects : content.projects.slice(0, 3);

  const featuredDocs = content.documentation.filter((d) => d.featuredOnLanding);
  const previewPhotos = landing.previewPhotos;

  const [spotPos, setSpotPos] = useState({ x: 50, y: 45 });

  const resolvedHeroBg =
    !landing.heroImageUrl || landing.heroImageUrl === '/images/hero-vector-lab.svg'
      ? DEFAULT_HERO_PHOTO
      : landing.heroImageUrl;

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
    const el = document.getElementById('intro-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-20 sm:space-y-24 pb-8">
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
            <h1
              className="font-extrabold tracking-tight leading-none hero-clay-wordmark"
              style={{ fontSize: 'clamp(3.5rem, 10vw, 6.75rem)' }}
            >
              {displayTitle}
            </h1>
            <p className="font-serif italic tracking-[0.26em] text-base sm:text-xl font-bold text-[#fbbf24] drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
              SMA YPVDP
            </p>
          </div>

          <div
            aria-hidden="true"
            className="w-24 sm:w-32 h-1.5 rounded-full retro-stripe-bar animate-reveal-1"
          />

          <p className="animate-reveal-2 text-base sm:text-xl text-[#f1f5f9] leading-relaxed max-w-2xl font-medium drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
            {landing.heroSubheadline}
          </p>

          <div className="animate-reveal-3 flex flex-wrap items-center justify-center gap-4 pt-3">
            <a
              href="/projects"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/projects');
              }}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-extrabold text-white skeuo-btn-primary whitespace-nowrap shrink-0"
            >
              <span>Jelajahi Proyek</span>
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
              <span>Board of Ideas</span>
            </a>

            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/about');
              }}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-extrabold text-[#0b1322] bg-[#f5f8fc] hover:bg-white border border-white/90 shadow-[0_10px_22px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,1)] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 whitespace-nowrap shrink-0"
            >
              <span>Tentang VECTOR</span>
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

      {/* Pengenalan & 4 Bidang Inti (Uncrowded Bold Typography + Recessed Dials) */}
      <section id="intro-section" className="px-4 sm:px-6 scroll-mt-24">
        <div className="max-w-[1200px] mx-auto skeuo-card rounded-2xl p-7 sm:p-11 lg:p-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5 space-y-5">
              <div
                aria-hidden="true"
                className="w-14 h-1.5 rounded-full retro-stripe-bar"
              />
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0b1322] dark:text-[#f8fafc] leading-tight">
                {landing.introSectionTitle}
              </h2>
              <p className="text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
                {landing.introSectionBody}
              </p>
              <div className="pt-2">
                <a
                  href="/about#roadmap"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/about#roadmap');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key"
                >
                  <span>Peta Jalan Belajar 5 Tahap</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {landing.disciplines.map((item, idx) => {
                const accent = getRetroAccent(idx);
                return (
                  <div
                    key={`${item.index}-${idx}`}
                    className="skeuo-soft skeuo-card-interactive rounded-2xl p-6 space-y-3.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`w-10 h-10 rounded-xl skeuo-well flex items-center justify-center font-serif text-sm font-bold tabular-nums ${accent.textClass}`}
                      >
                        {item.index}
                      </span>
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full shadow-inner"
                        style={{ backgroundColor: accent.barColor }}
                      />
                    </div>
                    <h3 className="text-lg font-extrabold text-[#0b1322] dark:text-[#f8fafc] leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Proyek Pilihan dalam Bezel Skeuomorphic */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1200px] mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0b1322] dark:text-[#f8fafc]">
                {landing.featuredProjectsTitle}
              </h2>
              <p className="text-base text-[#334155] dark:text-[#cbd5e1] max-w-xl">
                {landing.featuredProjectsSubtitle}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {isEditor && (
                <button
                  type="button"
                  onClick={() => onOpenEditor('landing')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key whitespace-nowrap shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  Kelola Pilihan
                </button>
              )}
              <a
                href="/projects"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/projects');
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key whitespace-nowrap shrink-0"
              >
                <span>Semua Proyek</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {displayedProjects.map((project, idx) => {
              const accent = getRetroAccent(idx);
              return (
                <a
                  key={project.id}
                  href={`/projects/${project.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/projects/${project.slug}`);
                  }}
                  className="group skeuo-card skeuo-card-interactive rounded-2xl p-4 flex flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
                >
                  <div className="aspect-[4/3] rounded-xl skeuo-well p-1.5 overflow-hidden">
                    <div className="w-full h-full rounded-lg overflow-hidden">
                      <SmartImage
                        src={project.thumbnailUrl}
                        alt={project.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                  </div>
                  <div className="p-3 pt-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs text-[#334155] dark:text-[#cbd5e1]">
                        <span className={`font-extrabold ${accent.textClass}`}>
                          {formatProjectCategory(project.category)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-serif font-bold tabular-nums">
                          {project.year}
                        </span>
                      </div>
                      <h3 className="text-lg font-extrabold text-[#0b1322] dark:text-[#f8fafc] group-hover:text-[#1d4ed8] dark:group-hover:text-[#60a5fa] transition-colors">
                        {project.title}
                      </h3>
                      <p className="text-sm text-[#334155] dark:text-[#cbd5e1] leading-relaxed line-clamp-2">
                        {project.shortDescription}
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa]">
                      <span>Detail Proyek</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sorotan Dokumentasi & Galeri */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1200px] mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0b1322] dark:text-[#f8fafc]">
                {landing.featuredDocsTitle}
              </h2>
              <p className="text-base text-[#334155] dark:text-[#cbd5e1] max-w-xl">
                {landing.featuredDocsSubtitle}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {isEditor && (
                <button
                  type="button"
                  onClick={() => onOpenEditor('landing')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key whitespace-nowrap shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  Kelola Foto
                </button>
              )}
              <a
                href="/documentation"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/documentation');
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key whitespace-nowrap shrink-0"
              >
                <span>Buka Arsip</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {previewPhotos.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {previewPhotos.map((photo, idx) => {
                const accent = getRetroAccent(idx + 1);
                return (
                  <figure
                    key={photo.id}
                    className="skeuo-card skeuo-card-interactive rounded-2xl p-4"
                  >
                    <div className="aspect-[4/3] rounded-xl skeuo-well p-1.5 overflow-hidden">
                      <div className="w-full h-full rounded-lg overflow-hidden">
                        <SmartImage
                          src={photo.imageUrl}
                          alt={photo.caption}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                    <figcaption className="p-3 pt-4 space-y-1.5">
                      <span className={`block text-xs font-extrabold ${accent.textClass}`}>
                        {photo.categoryLabel}
                      </span>
                      <div className="text-base font-extrabold text-[#0b1322] dark:text-[#f8fafc] leading-snug">
                        {photo.caption}
                      </div>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          )}

          {featuredDocs.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredDocs.slice(0, 3).map((doc, idx) => {
                const accent = getRetroAccent(idx + 2);
                return (
                  <a
                    key={doc.id}
                    href="/documentation"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/documentation');
                    }}
                    className="skeuo-soft skeuo-card-interactive rounded-2xl p-6 space-y-2.5"
                  >
                    <div className="flex items-center gap-2 text-xs text-[#334155] dark:text-[#cbd5e1]">
                      <span className={`font-extrabold ${accent.textClass}`}>
                        {formatDocCategory(doc.category)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-serif font-bold tabular-nums">{doc.date}</span>
                    </div>
                    <h3 className="text-base font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                      {doc.title}
                    </h3>
                    <p className="text-sm text-[#334155] dark:text-[#cbd5e1] line-clamp-2 leading-relaxed">
                      {doc.description}
                    </p>
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Banner Program Kerja 2027 */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1200px] mx-auto">
          <div className="rounded-2xl relative overflow-hidden oled-housing text-[#f8fafc] p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="relative z-10 lg:col-span-8 space-y-3.5">
              <div className="w-14 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
              <p className="font-serif italic text-sm font-bold text-[#fbbf24]">
                {landing.ctaKicker}
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                {landing.ctaTitle}
              </h2>
              <p className="text-base text-[#cbd5e1] leading-relaxed max-w-2xl">
                {landing.ctaBody}
              </p>
            </div>
            <div className="relative z-10 lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/about');
                }}
                className="inline-flex items-center gap-2 px-6 py-4 rounded-xl text-sm font-extrabold text-[#0b1322] bg-[#f5f8fc] hover:bg-white shadow-[0_10px_22px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,1)] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 whitespace-nowrap shrink-0"
              >
                <span>Tentang VECTOR</span>
                <ArrowRight className="w-4 h-4 text-[#1d4ed8]" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
