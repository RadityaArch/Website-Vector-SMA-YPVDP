import { useState, type MouseEvent } from 'react';
import { ArrowRight, Lightbulb, Pencil } from 'lucide-react';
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

  return (
    <div className="space-y-14 sm:space-y-20 pb-8">
      {/* Hero Full-Bleed Photo Stage with Middle-Aligned VECTOR + SMA YPVDP + Description */}
      <section className="px-4 sm:px-6 pt-3 sm:pt-5">
        <div
          onMouseMove={handleHeroMouseMove}
          className="max-w-[1220px] mx-auto relative rounded-[20px] overflow-hidden min-h-[520px] sm:min-h-[590px] flex items-center justify-center clay-card"
        >
          {/* Background Photo with Gentle Motion */}
          <div className="absolute inset-0 overflow-hidden bg-[#0a0d16]">
            <SmartImage
              src={resolvedHeroBg}
              alt="Aktivitas laboratorium robotika dan elektronika VECTOR SMA YPVDP"
              className="w-full h-full object-cover hero-bg-motion opacity-85"
              hideFallbackContent
              eager
            />
          </div>

          {/* Contrast Scrim for Crisp WCAG AA Readability */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#080c17]/75 via-[#0c1324]/68 to-[#080c17]/90"
          />

          {/* ARC Raiders-inspired 4-Band Parallel Retro Diagonal Stripes Accent */}
          <svg
            aria-hidden="true"
            viewBox="0 0 420 420"
            className="absolute -top-6 -left-6 w-56 sm:w-80 h-56 sm:h-80 pointer-events-none opacity-80"
          >
            <g transform="rotate(-32 100 100)">
              <rect x="-40" y="34" width="520" height="11" fill="#e0242d" />
              <rect x="-40" y="51" width="520" height="11" fill="#f5a623" />
              <rect x="-40" y="68" width="520" height="11" fill="#13c25a" />
              <rect x="-40" y="85" width="520" height="11" fill="#12b5e5" />
            </g>
          </svg>

          {/* Subtle Mouse-Tracked Warm-Cyan Ambient Spotlight */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none transition-opacity duration-300"
            style={{
              background: `radial-gradient(520px circle at ${spotPos.x}% ${spotPos.y}%, rgba(18, 181, 229, 0.22), rgba(245, 166, 35, 0.12) 45%, transparent 78%)`,
            }}
          />

          {/* Middle-Aligned Hero Copy & Interactive Clay CTAs */}
          <div className="relative z-10 w-full max-w-3xl mx-auto px-6 sm:px-10 py-14 sm:py-20 text-center flex flex-col items-center space-y-6">
            <div className="space-y-2">
              <h1
                className="font-extrabold tracking-tight leading-none hero-clay-wordmark"
                style={{ fontSize: 'clamp(3.35rem, 9vw, 6.25rem)' }}
              >
                {displayTitle}
              </h1>
              <p className="font-serif italic tracking-[0.22em] text-base sm:text-xl font-bold text-[#f5b82e] drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]">
                SMA YPVDP
              </p>
            </div>

            {/* Crisp 4-Band Cassette Retro Divider */}
            <div
              aria-hidden="true"
              className="w-32 sm:w-40 h-1.5 rounded-full retro-stripe-bar shadow-[0_4px_14px_rgba(0,0,0,0.45)]"
            />

            <p className="text-sm sm:text-lg text-[#e8ecf4] leading-relaxed max-w-2xl font-medium drop-shadow-[0_1px_3px_rgba(0,0,0,0.75)]">
              {landing.heroSubheadline}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
              <a
                href="/projects"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/projects');
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white btn-tactile whitespace-nowrap shrink-0"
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
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-[#111827] bg-[#f7f2e3] hover:bg-[#efe6ce] border border-white/85 shadow-[0_10px_20px_-6px_rgba(245,166,35,0.42),inset_0_3px_6px_rgba(255,255,255,0.95),inset_0_-3px_6px_rgba(196,154,69,0.3)] transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
              >
                <Lightbulb className="w-4 h-4 text-[#e5920c]" aria-hidden="true" />
                <span>Board of Ideas</span>
              </a>

              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/about');
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-[#f2efe4] bg-[#161c2e]/75 hover:bg-[#1e2740]/90 border border-[#f2efe4]/30 backdrop-blur-md shadow-[0_10px_20px_-6px_rgba(0,0,0,0.5),inset_0_2px_4px_rgba(242,239,228,0.16)] transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
              >
                <span>Tentang VECTOR</span>
              </a>

              {isEditor && (
                <button
                  type="button"
                  onClick={() => onOpenEditor('landing')}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl text-xs font-bold text-[#111827] bg-[#f7f6f1] hover:bg-white shadow-md whitespace-nowrap shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#1d4ed8]" aria-hidden="true" />
                  Edit Beranda
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Pengenalan VECTOR & 4 Bidang Inti Claymorphic */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1200px] mx-auto clay-card rounded-2xl p-6 sm:p-10 lg:p-11">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div
                aria-hidden="true"
                className="w-16 h-1.5 rounded-full retro-stripe-bar"
              />
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-[#f2efe4]">
                {landing.introSectionTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
                {landing.introSectionBody}
              </p>
              <div className="pt-2">
                <a
                  href="/about#roadmap"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/about#roadmap');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-[#1d4ed8] dark:text-[#33c7f2] btn-tactile-secondary"
                >
                  <span>Lihat Peta Jalan Belajar 5 Tahap</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {landing.disciplines.map((item, idx) => {
                const accent = getRetroAccent(idx);
                return (
                  <div
                    key={`${item.index}-${idx}`}
                    className="clay-soft rounded-2xl p-6 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`font-serif text-base font-bold tabular-nums ${accent.textClass}`}
                      >
                        {item.index}.
                      </span>
                      <span
                        aria-hidden="true"
                        className="w-8 h-1.5 rounded-full"
                        style={{ backgroundColor: accent.barColor }}
                      />
                    </div>
                    <h3 className="text-base font-bold text-[#111827] dark:text-[#f2efe4]">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Pratinjau Proyek Pilihan */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1200px] mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-[#f2efe4]">
                {landing.featuredProjectsTitle}
              </h2>
              <p className="text-sm text-[#4b5c78] dark:text-[#9aa8c4] max-w-xl">
                {landing.featuredProjectsSubtitle}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {isEditor && (
                <button
                  type="button"
                  onClick={() => onOpenEditor('landing')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#1d4ed8] dark:text-[#33c7f2] btn-tactile-secondary whitespace-nowrap shrink-0"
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
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#1d4ed8] dark:text-[#33c7f2] btn-tactile-secondary whitespace-nowrap shrink-0"
              >
                <span>Semua Proyek</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
                  className="group clay-card clay-card-interactive rounded-2xl p-3.5 flex flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
                >
                  <div className="aspect-[4/3] rounded-xl clay-inset overflow-hidden">
                    <SmartImage
                      src={project.thumbnailUrl}
                      alt={project.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-3 pt-4 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#5b6d8a] dark:text-[#8696b5]">
                        <div className="flex items-center gap-2">
                          <span className={`font-bold ${accent.textClass}`}>
                            {formatProjectCategory(project.category)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-serif tabular-nums">
                            {project.year}
                          </span>
                        </div>
                        <span
                          aria-hidden="true"
                          className="w-6 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: accent.barColor }}
                        />
                      </div>
                      <h3 className="text-base font-bold text-[#111827] dark:text-[#f2efe4] group-hover:text-[#1d4ed8] dark:group-hover:text-[#33c7f2] transition-colors">
                        {project.title}
                      </h3>
                      <p className="text-sm text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed line-clamp-3">
                        {project.shortDescription}
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1d4ed8] dark:text-[#33c7f2]">
                      <span>Lihat Detail Proyek</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pratinjau Aktivitas & Dokumentasi Terkini */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1200px] mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-[#f2efe4]">
                {landing.featuredDocsTitle}
              </h2>
              <p className="text-sm text-[#4b5c78] dark:text-[#9aa8c4] max-w-xl">
                {landing.featuredDocsSubtitle}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {isEditor && (
                <button
                  type="button"
                  onClick={() => onOpenEditor('landing')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#1d4ed8] dark:text-[#33c7f2] btn-tactile-secondary whitespace-nowrap shrink-0"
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
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#1d4ed8] dark:text-[#33c7f2] btn-tactile-secondary whitespace-nowrap shrink-0"
              >
                <span>Buka Arsip</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {previewPhotos.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {previewPhotos.map((photo, idx) => {
                const accent = getRetroAccent(idx + 1);
                return (
                  <figure
                    key={photo.id}
                    className="clay-card rounded-2xl p-3.5"
                  >
                    <div className="aspect-[4/3] rounded-xl clay-inset overflow-hidden">
                      <SmartImage
                        src={photo.imageUrl}
                        alt={photo.caption}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <figcaption className="p-3 pt-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-bold ${accent.textClass}`}>
                          {photo.categoryLabel}
                        </span>
                        <span
                          aria-hidden="true"
                          className="w-6 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: accent.barColor }}
                        />
                      </div>
                      <div className="text-sm font-bold text-[#111827] dark:text-[#f2efe4]">
                        {photo.caption}
                      </div>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          )}

          {featuredDocs.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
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
                    className="clay-soft clay-card-interactive rounded-2xl p-5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[#5b6d8a] dark:text-[#8696b5]">
                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${accent.textClass}`}>
                          {formatDocCategory(doc.category)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-serif tabular-nums">{doc.date}</span>
                      </div>
                      <span
                        aria-hidden="true"
                        className="w-6 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: accent.barColor }}
                      />
                    </div>
                    <h3 className="text-sm font-bold text-[#111827] dark:text-[#f2efe4]">
                      {doc.title}
                    </h3>
                    <p className="text-xs text-[#4b5c78] dark:text-[#9aa8c4] line-clamp-2 leading-relaxed">
                      {doc.description}
                    </p>
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Jalur Menuju Tentang & Program Kerja 2027 */}
      <section className="px-4 sm:px-6">
        <div className="max-w-[1200px] mx-auto">
          <div className="rounded-[20px] relative overflow-hidden bg-gradient-to-br from-[#0e1526] via-[#152344] to-[#1e3a8a] text-[#f2efe4] p-8 sm:p-11 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-[0_20px_38px_-12px_rgba(10,16,34,0.5),inset_0_3px_10px_rgba(242,239,228,0.14),inset_0_-7px_16px_rgba(4,7,18,0.68)] border border-[#f2efe4]/15">
            {/* Subtle corner retro racing stripe */}
            <svg
              aria-hidden="true"
              viewBox="0 0 260 260"
              className="absolute -bottom-10 -right-10 w-44 h-44 pointer-events-none opacity-45"
            >
              <g transform="rotate(-32 130 130)">
                <rect x="-20" y="60" width="320" height="8" fill="#e0242d" />
                <rect x="-20" y="73" width="320" height="8" fill="#f5a623" />
                <rect x="-20" y="86" width="320" height="8" fill="#13c25a" />
                <rect x="-20" y="99" width="320" height="8" fill="#12b5e5" />
              </g>
            </svg>
            <div className="relative z-10 lg:col-span-8 space-y-3">
              <div className="w-16 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
              <p className="font-serif italic text-sm text-[#f5b82e]">
                {landing.ctaKicker}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f2efe4]">
                {landing.ctaTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#cbd5e1] leading-relaxed max-w-2xl">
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
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold text-[#111827] bg-[#f7f6f1] hover:bg-white shadow-[0_10px_22px_-6px_rgba(0,0,0,0.45),inset_0_3px_6px_rgba(255,255,255,0.95)] transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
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
