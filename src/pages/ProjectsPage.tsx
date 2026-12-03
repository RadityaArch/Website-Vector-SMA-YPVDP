import { useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import type { ProjectCategory, ProjectItem } from '../types.ts';
import { formatProjectCategory } from '../utils/labels.ts';
import { filterProjectsByCategory } from '../utils/media.ts';
import { getRetroAccent } from '../utils/theme.ts';
import { SmartImage } from '../components/SmartImage.tsx';

interface ProjectsPageProps {
  projects: ProjectItem[];
  isEditor: boolean;
  onNavigate: (path: string) => void;
  onOpenEditor: (tab: 'projects') => void;
}

const CATEGORIES: Array<'All' | ProjectCategory> = [
  'All',
  'IoT & ESP32',
  'Robotics',
  'Electronics',
  'Embedded Systems',
];

export function ProjectsPage({
  projects,
  isEditor,
  onNavigate,
  onOpenEditor,
}: ProjectsPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProjectCategory>(
    'All'
  );

  const filtered = filterProjectsByCategory(projects, selectedCategory);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-10">
      <header className="skeuo-card rounded-2xl p-7 sm:p-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="w-14 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0b1322] dark:text-[#f8fafc] leading-tight">
              Proyek Rekayasa &amp; Robotika
            </h1>
            <p className="text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
              Eksperimen perangkat keras, simpul sensor IoT ESP32, dan karya
              robotika anggota VECTOR SMA YPVDP.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-xl skeuo-well text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] tabular-nums">
              {filtered.length} Proyek
            </div>
            {isEditor && (
              <button
                type="button"
                onClick={() => onOpenEditor('projects')}
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Kelola Proyek
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Skeuomorphic Segmented Switch Track */}
      <div
        role="tablist"
        aria-label="Filter proyek berdasarkan kategori"
        className="flex items-center gap-1.5 p-1.5 rounded-xl skeuo-well overflow-x-auto w-fit max-w-full"
      >
        {CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-2.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition-all duration-150 ${
                active
                  ? 'skeuo-btn-primary text-white'
                  : 'text-[#334155] dark:text-[#cbd5e1] hover:text-[#0b1322] dark:hover:text-white'
              }`}
            >
              {category === 'All'
                ? 'Semua Proyek'
                : formatProjectCategory(category)}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="skeuo-card rounded-2xl p-12 text-center space-y-2">
          <p className="text-lg font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
            Belum ada proyek pada kategori{' '}
            {selectedCategory === 'All'
              ? 'Semua Proyek'
              : formatProjectCategory(selectedCategory)}
            .
          </p>
          <p className="text-sm text-[#334155] dark:text-[#cbd5e1]">
            Pilih kategori lain atau tambahkan proyek baru melalui Mode Editor.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((project, idx) => {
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
                      <span>{project.status}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-serif font-bold tabular-nums">
                        {project.year}
                      </span>
                    </div>
                    <h2 className="text-lg font-extrabold text-[#0b1322] dark:text-[#f8fafc] group-hover:text-[#1d4ed8] dark:group-hover:text-[#60a5fa] transition-colors leading-snug">
                      {project.title}
                    </h2>
                    <p className="text-sm text-[#334155] dark:text-[#cbd5e1] leading-relaxed line-clamp-2">
                      {project.shortDescription}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa]">
                    <span>Lihat Detail Teknis</span>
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
      )}
    </div>
  );
}
