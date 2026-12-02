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
      <header className="clay-card rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-3 max-w-2xl">
            <div className="w-16 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827] dark:text-[#f2efe4]">
              Proyek Rekayasa & Robotika
            </h1>
            <p className="text-sm sm:text-base text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
              Jelajahi eksperimen perangkat keras, simpul sensor IoT ESP32, dan
              karya robotika yang dikembangkan oleh anggota VECTOR SMA YPVDP.
              Pilih proyek untuk melihat arsitektur, komponen, dan proses
              pengembangannya.
            </p>
          </div>

          {isEditor && (
            <button
              type="button"
              onClick={() => onOpenEditor('projects')}
              className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl text-xs font-bold text-white btn-tactile whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Kelola Proyek
            </button>
          )}
        </div>
      </header>

      {/* Tab Filter Kategori */}
      <div
        role="tablist"
        aria-label="Filter proyek berdasarkan kategori"
        className="flex items-center gap-1.5 p-1.5 rounded-xl clay-inset overflow-x-auto w-fit max-w-full"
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
              className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all duration-150 ${
                active
                  ? 'btn-tactile text-white'
                  : 'text-[#4b5c78] dark:text-[#9aa8c4] hover:text-[#111827] dark:hover:text-[#f2efe4]'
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
        <div className="clay-card rounded-2xl p-12 text-center space-y-2">
          <p className="text-base font-bold text-[#111827] dark:text-[#f2efe4]">
            Belum ada proyek pada kategori{' '}
            {selectedCategory === 'All'
              ? 'Semua Proyek'
              : formatProjectCategory(selectedCategory)}
            .
          </p>
          <p className="text-sm text-[#5b6d8a] dark:text-[#8696b5]">
            Pilih kategori lain atau tambahkan proyek baru melalui Mode Editor.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
                        <span>{project.status}</span>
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
                    <h2 className="text-lg font-bold text-[#111827] dark:text-[#f2efe4] group-hover:text-[#1d4ed8] dark:group-hover:text-[#33c7f2] transition-colors">
                      {project.title}
                    </h2>
                    <p className="text-sm text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
                      {project.shortDescription}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1d4ed8] dark:text-[#33c7f2]">
                    <span>Lihat Detail Teknis</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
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
