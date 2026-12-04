import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, Play, Plus, Settings2, X } from 'lucide-react';
import type { CategoryOption, DocumentationCategory, DocumentationItem } from '../types.ts';
import { useEdit } from '../contexts/EditContext.tsx';
import { DEFAULT_STUDIO_CONFIG } from '../utils/content.ts';
import { DEFAULT_DOC_CATEGORIES, formatDocCategory } from '../utils/labels.ts';
import { filterDocumentation, getYouTubeEmbedUrl, sortItemsByOrder } from '../utils/media.ts';
import { getRequiredCanvasHeightPx } from '../utils/snapLayout.ts';
import { getRetroAccent } from '../utils/theme.ts';
import { EditableText } from '../components/EditableText.tsx';
import { PageCanvasLayer } from '../components/PageCanvasLayer.tsx';
import { SmartImage } from '../components/SmartImage.tsx';

interface DocumentationPageProps {
  documentation: DocumentationItem[];
  isEditor: boolean;
  onOpenEditor: (tab: 'documentation') => void;
}

function getFilterLabel(
  filter: 'All' | DocumentationCategory | 'Videos',
  docCategories: CategoryOption[]
): string {
  if (filter === 'All') return 'Semua Entri';
  if (filter === 'Videos') return 'Video';
  return formatDocCategory(filter, docCategories);
}

export function DocumentationPage({
  documentation,
  isEditor,
  onOpenEditor,
}: DocumentationPageProps) {
  const edit = useEdit();
  const studio = edit?.content.studio ?? DEFAULT_STUDIO_CONFIG;
  const docCategories = studio.documentationCategories ?? DEFAULT_DOC_CATEGORIES;
  const orderedDocs = sortItemsByOrder(documentation, studio.documentationOrder);

  const canvasBlocks = (studio.canvasBlocks ?? []).filter(
    (b) => b.page === 'documentation'
  );
  const canvasMinH =
    edit?.canvasEditPage === 'documentation'
      ? Math.max(680, getRequiredCanvasHeightPx(canvasBlocks))
      : getRequiredCanvasHeightPx(canvasBlocks);

  const [activeFilter, setActiveFilter] = useState<
    'All' | DocumentationCategory | 'Videos'
  >('All');
  const [selectedItem, setSelectedItem] = useState<DocumentationItem | null>(null);
  const [reordering, setReordering] = useState(false);

  useEffect(() => {
    if (
      activeFilter !== 'All' &&
      activeFilter !== 'Videos' &&
      !docCategories.some((c) => c.id === activeFilter)
    ) {
      setActiveFilter('All');
    }
  }, [activeFilter, docCategories]);

  const items = filterDocumentation(orderedDocs, activeFilter);

  const handleMoveCard = async (docId: string, direction: 'up' | 'down') => {
    if (!edit || reordering) return;
    const visIdx = items.findIndex((d) => d.id === docId);
    const swapIdx = direction === 'up' ? visIdx - 1 : visIdx + 1;
    if (visIdx === -1 || swapIdx < 0 || swapIdx >= items.length) return;

    const fullIds = orderedDocs.map((d) => d.id);
    const idxA = fullIds.indexOf(items[visIdx].id);
    const idxB = fullIds.indexOf(items[swapIdx].id);
    if (idxA === -1 || idxB === -1) return;

    const nextOrder = [...fullIds];
    [nextOrder[idxA], nextOrder[idxB]] = [nextOrder[idxB], nextOrder[idxA]];

    setReordering(true);
    try {
      await edit.updateStudioConfig({ documentationOrder: nextOrder });
    } finally {
      setReordering(false);
    }
  };

  return (
    <div
      className="relative max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-10"
      style={canvasMinH > 0 ? { minHeight: `${canvasMinH}px` } : undefined}
    >
      <PageCanvasLayer page="documentation" />

      <header className="skeuo-card rounded-2xl p-7 sm:p-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="w-14 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
            <EditableText
              as="h1"
              target={{
                kind: 'pageText',
                key: 'docs.title',
                label: 'Judul Halaman Dokumentasi',
                fallback: 'Dokumentasi & Media',
              }}
              className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0b1322] dark:text-[#f8fafc] leading-tight"
            />
            <EditableText
              as="p"
              target={{
                kind: 'pageText',
                key: 'docs.subtitle',
                label: 'Subjudul Dokumentasi',
                multiline: true,
                fallback:
                  'Arsip kegiatan workshop, pengembangan prototipe, video YouTube, serta unggahan Instagram VECTOR SMA YPVDP.',
              }}
              className="text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-xl skeuo-well text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] tabular-nums">
              {items.length} Entri
            </div>
            {isEditor && (
              <button
                type="button"
                onClick={() => onOpenEditor('documentation')}
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Kelola Dokumentasi
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Milled Filter Switch Rail + Editor Quick Category Link */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter entri dokumentasi"
          className="flex items-center gap-1.5 p-1.5 rounded-xl skeuo-well overflow-x-auto w-fit max-w-full"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeFilter === 'All'}
            onClick={() => setActiveFilter('All')}
            className={`px-4 py-2.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition-all duration-150 ${
              activeFilter === 'All'
                ? 'skeuo-btn-primary text-white'
                : 'text-[#334155] dark:text-[#cbd5e1] hover:text-[#0b1322] dark:hover:text-white'
            }`}
          >
            <EditableText
              nestedInInteractive
              target={{
                kind: 'pageText',
                key: 'docs.filterAll',
                label: 'Label Tab Semua Entri',
                fallback: 'Semua Entri',
              }}
            />
          </button>

          {docCategories.map((cat) => {
            const active = activeFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveFilter(cat.id)}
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

          <button
            type="button"
            role="tab"
            aria-selected={activeFilter === 'Videos'}
            onClick={() => setActiveFilter('Videos')}
            className={`px-4 py-2.5 rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 transition-all duration-150 ${
              activeFilter === 'Videos'
                ? 'skeuo-btn-primary text-white'
                : 'text-[#334155] dark:text-[#cbd5e1] hover:text-[#0b1322] dark:hover:text-white'
            }`}
          >
            Video
          </button>
        </div>

        {isEditor && (
          <button
            type="button"
            onClick={() => onOpenEditor('documentation')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] skeuo-btn-key whitespace-nowrap shrink-0"
          >
            <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
            Atur Kategori &amp; Urutan
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="skeuo-card rounded-2xl p-12 text-center space-y-2">
          <p className="text-lg font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
            Belum ada dokumentasi untuk kategori "{getFilterLabel(activeFilter, docCategories)}".
          </p>
          <EditableText
            as="p"
            target={{
              kind: 'pageText',
              key: 'docs.emptyHint',
              label: 'Keterangan Saat Dokumentasi Kosong',
              fallback: 'Pilih filter lain atau tambahkan dokumentasi melalui Mode Editor.',
            }}
            className="text-sm text-[#334155] dark:text-[#cbd5e1]"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {items.map((item, idx) => {
            const isVideo = item.type === 'youtube' || item.type === 'instagram';
            const accent = getRetroAccent(idx);
            return (
              <article
                key={item.id}
                className="skeuo-card skeuo-card-interactive rounded-2xl p-4 flex flex-col"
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
                        onClick={() => handleMoveCard(item.id, 'up')}
                        aria-label={`Geser ${item.title} ke posisi lebih awal`}
                        title="Geser maju"
                        className="w-7 h-7 rounded-lg skeuo-btn-key flex items-center justify-center text-[#0b1322] dark:text-[#f8fafc] disabled:opacity-40"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === items.length - 1 || reordering}
                        onClick={() => handleMoveCard(item.id, 'down')}
                        aria-label={`Geser ${item.title} ke posisi berikutnya`}
                        title="Geser mundur"
                        className="w-7 h-7 rounded-lg skeuo-btn-key flex items-center justify-center text-[#0b1322] dark:text-[#f8fafc] disabled:opacity-40"
                      >
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="relative aspect-[4/3] rounded-xl skeuo-well p-1.5 overflow-hidden">
                  <div className="w-full h-full rounded-lg overflow-hidden relative">
                    <SmartImage
                      src={item.imageUrl || '/images/doc-workshop-esp32.svg'}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                    {item.type === 'youtube' && (
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        aria-label={`Putar video YouTube: ${item.title}`}
                        className="absolute inset-0 flex items-center justify-center bg-[#0a0d16]/40 hover:bg-[#0a0d16]/50 transition-colors"
                      >
                        <span className="w-14 h-14 rounded-2xl skeuo-btn-coral text-white flex items-center justify-center">
                          <Play className="w-6 h-6 ml-0.5 fill-white" aria-hidden="true" />
                        </span>
                      </button>
                    )}
                    {item.type === 'photo' && (
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        aria-label={`Lihat foto: ${item.title}`}
                        className="absolute inset-0 bg-transparent hover:bg-[#0a0d16]/10 transition-colors cursor-pointer"
                      />
                    )}
                  </div>
                </div>

                <div className="p-3 pt-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-[#334155] dark:text-[#cbd5e1]">
                      <span className={`font-extrabold ${accent.textClass}`}>
                        {formatDocCategory(item.category, docCategories)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-serif font-bold tabular-nums">{item.date}</span>
                      {isVideo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold">
                            {item.type === 'youtube' ? 'YouTube' : 'Instagram'}
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="text-lg font-extrabold text-[#0b1322] dark:text-[#f8fafc] leading-snug">
                      {item.title}
                    </h2>
                    <p className="text-sm text-[#334155] dark:text-[#cbd5e1] leading-relaxed line-clamp-2">
                      {item.description}
                    </p>
                  </div>

                  <div className="pt-1">
                    {item.type === 'photo' && (
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] hover:underline"
                      >
                        <EditableText
                          nestedInInteractive
                          target={{
                            kind: 'pageText',
                            key: 'docs.photoAction',
                            label: 'Label Tombol Foto Penuh',
                            fallback: 'Lihat Foto Penuh',
                          }}
                        />
                      </button>
                    )}
                    {item.type === 'youtube' && (
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => setSelectedItem(item)}
                          className="text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] hover:underline"
                        >
                          <EditableText
                            nestedInInteractive
                            target={{
                              kind: 'pageText',
                              key: 'docs.videoAction',
                              label: 'Label Tombol Putar Video',
                              fallback: 'Putar Video',
                            }}
                          />
                        </button>
                        {item.externalUrl && (
                          <a
                            href={item.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#334155] dark:text-[#cbd5e1] hover:text-[#0b1322] dark:hover:text-white"
                          >
                            <span>Buka YouTube</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    )}
                    {item.type === 'instagram' && item.externalUrl && (
                      <a
                        href={item.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] hover:underline"
                      >
                        <span>Buka di Instagram</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Lightbox / Video */}
      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="doc-modal-title"
          className="fixed inset-0 z-50 bg-[#070b14]/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-3xl skeuo-card rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-300/50 dark:border-white/10 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="w-12 h-1 rounded-full retro-stripe-bar" aria-hidden="true" />
                <h2
                  id="doc-modal-title"
                  className="text-base font-extrabold text-[#0b1322] dark:text-[#f8fafc]"
                >
                  {selectedItem.title}
                </h2>
                <div className="text-xs text-[#334155] dark:text-[#cbd5e1] font-serif font-bold tabular-nums">
                  {formatDocCategory(selectedItem.category, docCategories)} · {selectedItem.date}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Tutup penampil dokumentasi"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[#0b1322] dark:text-[#f8fafc] skeuo-btn-key"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {selectedItem.type === 'youtube' &&
              getYouTubeEmbedUrl(selectedItem.externalUrl) ? (
                <div className="aspect-video rounded-xl overflow-hidden bg-[#0a0d16]">
                  <iframe
                    src={getYouTubeEmbedUrl(selectedItem.externalUrl) || ''}
                    title={selectedItem.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                </div>
              ) : (
                <div className="max-h-[65vh] rounded-xl overflow-hidden skeuo-well p-1.5">
                  <SmartImage
                    src={selectedItem.imageUrl}
                    alt={selectedItem.title}
                    className="w-full h-full object-contain max-h-[62vh] rounded-lg"
                  />
                </div>
              )}

              <p className="text-sm sm:text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
                {selectedItem.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
