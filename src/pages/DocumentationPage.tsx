import { useState } from 'react';
import { ExternalLink, Play, Plus, X } from 'lucide-react';
import type { DocumentationCategory, DocumentationItem } from '../types.ts';
import { formatDocCategory } from '../utils/labels.ts';
import { filterDocumentation, getYouTubeEmbedUrl } from '../utils/media.ts';
import { getRetroAccent } from '../utils/theme.ts';
import { SmartImage } from '../components/SmartImage.tsx';

interface DocumentationPageProps {
  documentation: DocumentationItem[];
  isEditor: boolean;
  onOpenEditor: (tab: 'documentation') => void;
}

const FILTERS: Array<'All' | DocumentationCategory | 'Videos'> = [
  'All',
  'Workshop',
  'Activity',
  'Event',
  'Development',
  'Videos',
];

function getFilterLabel(filter: 'All' | DocumentationCategory | 'Videos'): string {
  if (filter === 'All') return 'Semua Entri';
  if (filter === 'Videos') return 'Video';
  return formatDocCategory(filter);
}

export function DocumentationPage({
  documentation,
  isEditor,
  onOpenEditor,
}: DocumentationPageProps) {
  const [activeFilter, setActiveFilter] = useState<
    'All' | DocumentationCategory | 'Videos'
  >('All');
  const [selectedItem, setSelectedItem] = useState<DocumentationItem | null>(null);

  const items = filterDocumentation(documentation, activeFilter);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-10">
      <header className="clay-card rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-3 max-w-2xl">
            <div className="w-16 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827] dark:text-[#f2efe4]">
              Dokumentasi Aktivitas & Media
            </h1>
            <p className="text-sm sm:text-base text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
              Arsip visual kegiatan workshop, sesi pengembangan prototipe, acara
              organisasi, video demonstrasi YouTube, serta unggahan Instagram
              VECTOR SMA YPVDP.
            </p>
          </div>
          {isEditor && (
            <button
              type="button"
              onClick={() => onOpenEditor('documentation')}
              className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl text-xs font-bold text-white btn-tactile whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Kelola Dokumentasi
            </button>
          )}
        </div>
      </header>

      {/* Filter Kategori */}
      <div
        role="tablist"
        aria-label="Filter entri dokumentasi"
        className="flex items-center gap-1.5 p-1.5 rounded-xl clay-inset overflow-x-auto w-fit max-w-full"
      >
        {FILTERS.map((filter) => {
          const active = activeFilter === filter;
          return (
            <button
              key={filter}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveFilter(filter)}
              className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all duration-150 ${
                active
                  ? 'btn-tactile text-white'
                  : 'text-[#4b5c78] dark:text-[#9aa8c4] hover:text-[#111827] dark:hover:text-[#f2efe4]'
              }`}
            >
              {getFilterLabel(filter)}
            </button>
          );
        })}
      </div>

      {items.length === 0 ? (
        <div className="clay-card rounded-2xl p-12 text-center space-y-2">
          <p className="text-base font-bold text-[#111827] dark:text-[#f2efe4]">
            Belum ada dokumentasi untuk kategori "{getFilterLabel(activeFilter)}".
          </p>
          <p className="text-sm text-[#566782] dark:text-[#9aa8c4]">
            Pilih filter lain atau tambahkan dokumentasi melalui Mode Editor.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item, idx) => {
            const isVideo = item.type === 'youtube' || item.type === 'instagram';
            const accent = getRetroAccent(idx);
            return (
              <article
                key={item.id}
                className="clay-card clay-card-interactive rounded-2xl p-3 flex flex-col"
              >
                <div className="relative aspect-[4/3] rounded-xl clay-inset overflow-hidden">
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
                      <span className="w-13 h-13 rounded-xl bg-[#f7f6f1] text-[#2563eb] flex items-center justify-center shadow-lg">
                        <Play className="w-6 h-6 ml-0.5" aria-hidden="true" />
                      </span>
                    </button>
                  )}
                  {item.type === 'photo' && (
                    <button
                      type="button"
                      onClick={() => setSelectedItem(item)}
                      aria-label={`Lihat foto: ${item.title}`}
                      className="absolute inset-0 bg-transparent hover:bg-[#0a0d16]/10 transition-colors"
                    />
                  )}
                </div>

                <div className="p-3.5 pt-4 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-[#566782] dark:text-[#9aa8c4]">
                      <span
                        aria-hidden="true"
                        className="w-5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: accent.barColor }}
                      />
                      <span className={`font-bold ${accent.textClass}`}>
                        {formatDocCategory(item.category)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-serif tabular-nums">{item.date}</span>
                      {isVideo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {item.type === 'youtube' ? 'YouTube' : 'Instagram'}
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="text-base font-bold text-[#111827] dark:text-[#f2efe4]">
                      {item.title}
                    </h2>
                    <p className="text-sm text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="pt-1">
                    {item.type === 'photo' && (
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="text-xs font-bold text-[#2563eb] dark:text-[#60a5fa] hover:underline"
                      >
                        Lihat Foto Penuh
                      </button>
                    )}
                    {item.type === 'youtube' && (
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => setSelectedItem(item)}
                          className="text-xs font-bold text-[#2563eb] dark:text-[#60a5fa] hover:underline"
                        >
                          Putar Video
                        </button>
                        {item.externalUrl && (
                          <a
                            href={item.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#4b5c78] dark:text-[#9aa8c4] hover:text-[#111827] dark:hover:text-[#f2efe4]"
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
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563eb] dark:text-[#60a5fa] hover:underline"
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
          className="fixed inset-0 z-50 bg-[#0a0d16]/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-3xl clay-card rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#dde3ec] dark:border-[#242e47] flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="w-12 h-1 rounded-full retro-stripe-bar" aria-hidden="true" />
                <h2
                  id="doc-modal-title"
                  className="text-base font-bold text-[#111827] dark:text-[#f2efe4]"
                >
                  {selectedItem.title}
                </h2>
                <div className="text-xs text-[#566782] dark:text-[#9aa8c4] font-serif tabular-nums">
                  {formatDocCategory(selectedItem.category)} · {selectedItem.date}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Tutup penampil dokumentasi"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[#4b5c78] dark:text-[#9aa8c4] btn-tactile-secondary"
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
                <div className="max-h-[65vh] rounded-xl overflow-hidden clay-inset">
                  <SmartImage
                    src={selectedItem.imageUrl}
                    alt={selectedItem.title}
                    className="w-full h-full object-contain max-h-[65vh]"
                  />
                </div>
              )}

              <p className="text-sm text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
                {selectedItem.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
