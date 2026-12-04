import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, Settings2 } from 'lucide-react';
import type { ProjectCategory, ProjectItem } from '../types.ts';
import { DEFAULT_STUDIO_CONFIG } from '../utils/content.ts';
import { DEFAULT_PROJECT_CATEGORIES, formatProjectCategory } from '../utils/labels.ts';
import { filterProjectsByCategory, sortItemsByOrder } from '../utils/media.ts';
import { getRetroAccent } from '../utils/theme.ts';
import { getRequiredCanvasHeightPx } from '../utils/snapLayout.ts';
import { useEdit } from '../contexts/EditContext.tsx';
import { EditableText } from '../components/EditableText.tsx';
import { PageCanvasLayer } from '../components/PageCanvasLayer.tsx';
import { SmartImage } from '../components/SmartImage.tsx';

interface ProjectsPageProps {
  projects: ProjectItem[];
  isEditor: boolean;
  onNavigate: (path: string) => void;
  onOpenEditor: (tab: 'projects') => void;
}

export function ProjectsPage({
  projects,
  isEditor,
  onNavigate,
  onOpenEditor,
}: ProjectsPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProjectCategory>(
    'All'
  );
  const [reordering, setReordering] = useState(false);

  const edit = useEdit();
  const studio = edit?.content.studio ?? DEFAULT_STUDIO_CONFIG;
  const projectCategories = studio.projectCategories ?? DEFAULT_PROJECT_CATEGORIES;
  const orderedProjects = sortItemsByOrder(projects, studio.projectOrder);

  useEffect(() => {
    if (
      selectedCategory !== 'All' &&
      !projectCategories.some((c) => c.id === selectedCategory)
    ) {
      setSelectedCategory('All');
    }
  }, [projectCategories, selectedCategory]);

  const filtered = filterProjectsByCategory(orderedProjects, selectedCategory);
  const blocks = (studio.canvasBlocks || []).filter((b) => b.page === 'projects');
  const canvasMinH =
    edit?.canvasEditPage === 'projects'
      ? Math.max(680, getRequiredCanvasHeightPx(blocks))
      : getRequiredCanvasHeightPx(blocks);

  const handleMoveCard = async (projectId: string, direction: 'up' | 'down') => {
    if (!edit || reordering) return;
    const visIdx = filtered.findIndex((p) => p.id === projectId);
    const swapIdx = direction === 'up' ? visIdx - 1 : visIdx + 1;
    if (visIdx === -1 || swapIdx < 0 || swapIdx >= filtered.length) return;

    const fullIds = orderedProjects.map((p) => p.id);
    const idxA = fullIds.indexOf(filtered[visIdx].id);
    const idxB = fullIds.indexOf(filtered[swapIdx].id);
    if (idxA === -1 || idxB === -1) return;

    const nextOrder = [...fullIds];
    [nextOrder[idxA], nextOrder[idxB]] = [nextOrder[idxB], nextOrder[idxA]];

    setReordering(true);
    try {
      await edit.updateStudioConfig({ projectOrder: nextOrder });
    } finally {
      setReordering(false);
    }
  };

  return (
    <div
      className="relative max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-10"
      style={canvasMinH > 0 ? { minHeight: `${canvasMinH}px` } : undefined}
    >
      <PageCanvasLayer page="projects" />
      <header className="skeuo-card rounded-2xl p-7 sm:p-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="w-14 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
            <EditableText
              as="h1"
              target={{
                kind: 'pageText',
                key: 'projects.title',
                label: 'Judul Utama Halaman Proyek',
                fallback: 'Proyek Rekayasa & Robotika',
              }}
              className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0b1322] dark:text-[#f8fafc] leading-tight block"
            />
            <EditableText
              as="p"
              target={{
                kind: 'pageText',
                key: 'projects.subtitle',
                label: 'Subjudul Halaman Proyek',
                fallback:
                  'Eksperimen perangkat keras, simpul sensor IoT ESP32, dan karya robotika anggota VECTOR SMA YPVDP.',
                multiline: true,
              }}
              className="text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed block"
            />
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

      {/* Skeuomorphic Segmented Switch Track + Editor Quick Category Link */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter proyek berdasarkan kategori"
          className="flex items-center gap-1.5 p-1.5 rounded-xl skeuo-well overflow-x-auto w-fit max-w-full"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'All'}
            onClick={() => setSelectedCategory('All')}
            className={`px-4 py-2.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition-all duration-150 ${
              selectedCategory === 'All'
                ? 'skeuo-btn-primary text-white'
                : 'text-[#334155] dark:text-[#cbd5e1] hover:text-[#0b1322] dark:hover:text-white'
            }`}
          >
            <EditableText
              nestedInInteractive
              target={{
                kind: 'pageText',
                key: 'projects.filterAll',
                label: 'Label Tab Semua Proyek',
                fallback: 'Semua Proyek',
              }}
            />
          </button>
          {projectCategories.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition-all duration-150 ${
                  active
                    ? 'skeuo-btn-primary text-white'
                    : 'text-[#334155] dark:text-[#cbd5e1] hover:text-[#0b1322] dark:hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {isEditor && (
          <button
            type="button"
            onClick={() => onOpenEditor('projects')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] skeuo-btn-key whitespace-nowrap shrink-0"
          >
            <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
            Atur Kategori &amp; Urutan
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="skeuo-card rounded-2xl p-12 text-center space-y-2">
          <EditableText
            as="p"
            target={{
              kind: 'pageText',
              key: 'projects.emptyTitle',
              label: 'Judul Status Kosong Proyek',
              fallback: 'Belum ada proyek pada kategori ini.',
            }}
            className="text-lg font-extrabold text-[#0b1322] dark:text-[#f8fafc] block"
          />
          <EditableText
            as="p"
            target={{
              kind: 'pageText',
              key: 'projects.emptyBody',
              label: 'Penjelasan Status Kosong Proyek',
              fallback:
                'Pilih kategori lain atau tambahkan proyek baru melalui Mode Editor.',
            }}
            className="text-sm text-[#334155] dark:text-[#cbd5e1] block"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((project, idx) => {
            const accent = getRetroAccent(idx);
            return (
              <div
                key={project.id}
                className="group skeuo-card skeuo-card-interactive rounded-2xl p-4 flex flex-col"
              >
                {isEditor && edit && (
                  <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-300/60 dark:border-white/10">
                    <span className="text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] tabular-nums">
                      Urutan #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0 || reordering}
                        onClick={() => handleMoveCard(project.id, 'up')}
                        aria-label={`Geser ${project.title} ke posisi lebih awal`}
                        title="Geser maju"
                        className="w-7 h-7 rounded-lg skeuo-btn-key flex items-center justify-center text-[#0b1322] dark:text-[#f8fafc] disabled:opacity-40"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === filtered.length - 1 || reordering}
                        onClick={() => handleMoveCard(project.id, 'down')}
                        aria-label={`Geser ${project.title} ke posisi berikutnya`}
                        title="Geser mundur"
                        className="w-7 h-7 rounded-lg skeuo-btn-key flex items-center justify-center text-[#0b1322] dark:text-[#f8fafc] disabled:opacity-40"
                      >
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
                <a
                  href={`/projects/${project.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/projects/${project.slug}`);
                  }}
                  className="flex-1 flex flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb] rounded-xl"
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
                          {formatProjectCategory(project.category, projectCategories)}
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
                      <EditableText
                        nestedInInteractive
                        target={{
                          kind: 'pageText',
                          key: 'projects.cardCta',
                          label: 'Teks Tautan Kartu Proyek',
                          fallback: 'Lihat Detail Teknis',
                        }}
                      />
                      <ArrowRight
                        className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
