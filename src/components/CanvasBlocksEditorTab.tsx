import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import {
  BookOpen,
  Cloud,
  FolderKanban,
  ImagePlus,
  LayoutGrid,
  MousePointerClick,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import type {
  CanvasBlock,
  CanvasBlockType,
  CanvasBlockVariant,
  CanvasButtonLayout,
  CanvasButtonVariant,
  CanvasImagePosition,
  PageKey,
  SiteContent,
} from '../types.ts';
import { saveStudioConfig } from '../utils/api.ts';
import { DEFAULT_STUDIO_CONFIG } from '../utils/content.ts';
import {
  createStarterCanvasBlock,
  getDefaultAboutSectionBlock,
  getDefaultHomeSectionBlock,
  tidyBlockToGrid,
  type AboutBuiltInSectionId,
  type HomeBuiltInSectionId,
} from '../utils/snapLayout.ts';
import { SmartImage } from './SmartImage.tsx';

interface CanvasBlocksEditorTabProps {
  content: SiteContent;
  activeRoutePage?: PageKey | null;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  canUploadDirectly: boolean;
  onConnectGoogle?: () => Promise<void>;
  onUploadFile: (file: File) => Promise<string>;
  onNotify: (msg: string) => void;
  onFail: (err: unknown) => void;
  onContentUpdated: (next: SiteContent) => void;
  onOpenInteractiveCanvas: (page: PageKey) => void;
}

const PAGES: Array<{ key: PageKey; label: string }> = [
  { key: 'home', label: 'Beranda' },
  { key: 'projects', label: 'Proyek' },
  { key: 'ideas', label: 'Board of Ideas' },
  { key: 'documentation', label: 'Dokumentasi' },
  { key: 'about', label: 'Tentang' },
];

const HOME_RESTORE_ITEMS: Array<{ id: HomeBuiltInSectionId; label: string }> = [
  { id: 'home-sec-intro', label: 'Pengenalan & 4 Pilar' },
  { id: 'home-sec-projects', label: 'Proyek Pilihan' },
  { id: 'home-sec-docs', label: 'Dokumentasi & Galeri' },
  { id: 'home-sec-cta', label: 'Banner Proker 2027' },
];

const ABOUT_RESTORE_ITEMS: Array<{ id: AboutBuiltInSectionId; label: string }> = [
  { id: 'about-sec-intro', label: '01. Pengenalan & Plakat' },
  { id: 'about-sec-possibilities', label: '02. Peluang Proyek' },
  { id: 'about-sec-roadmap', label: '03. Peta Jalan Belajar' },
  { id: 'about-sec-keychain', label: '04. Proyek Perdana OLED' },
  { id: 'about-sec-programs', label: '05. Program Kerja 2027' },
];

const STATIC_ROUTES = [
  { href: '/', label: 'Beranda (/)' },
  { href: '/projects', label: 'Halaman Proyek (/projects)' },
  { href: '/ideas', label: 'Board of Ideas (/ideas)' },
  { href: '/documentation', label: 'Dokumentasi (/documentation)' },
  { href: '/about', label: 'Tentang VECTOR (/about)' },
  { href: '/about#roadmap', label: 'Peta Jalan 5 Tahap (/about#roadmap)' },
  { href: '/about#programs', label: 'Program Kerja 2027 (/about#programs)' },
];

const inputClass =
  'w-full px-3.5 py-2.5 rounded-xl skeuo-well text-sm font-medium text-[#0b1322] dark:text-[#f8fafc] focus:outline-2 focus:outline-[#2563eb]';

function getBlockTypeBadge(type: CanvasBlockType): string {
  switch (type) {
    case 'image':
      return 'Blok Gambar';
    case 'intro-widget':
      return 'Widget Pengenalan';
    case 'projects-widget':
      return 'Widget Proyek Pilihan';
    case 'docs-widget':
      return 'Widget Dokumentasi';
    case 'about-intro-widget':
      return 'Bagian 01 · Pengenalan Tentang';
    case 'about-possibilities-widget':
      return 'Bagian 02 · Peluang Proyek';
    case 'about-roadmap-widget':
      return 'Bagian 03 · Peta Jalan';
    case 'about-keychain-widget':
      return 'Bagian 04 · Proyek Perdana OLED';
    case 'about-programs-widget':
      return 'Bagian 05 · Program Kerja 2027';
    default:
      return 'Blok Teks';
  }
}

export function CanvasBlocksEditorTab({
  content,
  activeRoutePage,
  busy,
  setBusy,
  canUploadDirectly,
  onConnectGoogle,
  onUploadFile,
  onNotify,
  onFail,
  onContentUpdated,
  onOpenInteractiveCanvas,
}: CanvasBlocksEditorTabProps) {
  const studio = content.studio ?? DEFAULT_STUDIO_CONFIG;
  const [selectedPage, setSelectedPage] = useState<PageKey>(
    activeRoutePage || 'home'
  );
  const [blocksDraft, setBlocksDraft] = useState<CanvasBlock[]>(
    () => structuredClone(studio.canvasBlocks)
  );

  useEffect(() => {
    setBlocksDraft(structuredClone(content.studio?.canvasBlocks || []));
  }, [content.studio?.canvasBlocks]);

  const pageBlocks = useMemo(
    () => blocksDraft.filter((b) => b.page === selectedPage),
    [blocksDraft, selectedPage]
  );

  const missingHomeSections = useMemo(
    () =>
      selectedPage === 'home'
        ? HOME_RESTORE_ITEMS.filter(
            (item) => !pageBlocks.some((b) => b.id === item.id)
          )
        : [],
    [pageBlocks, selectedPage]
  );

  const missingAboutSections = useMemo(
    () =>
      selectedPage === 'about'
        ? ABOUT_RESTORE_ITEMS.filter(
            (item) => !pageBlocks.some((b) => b.id === item.id)
          )
        : [],
    [pageBlocks, selectedPage]
  );

  const updateDraftBlock = (id: string, patch: Partial<CanvasBlock>) => {
    setBlocksDraft((prev) =>
      prev.map((blk) => (blk.id === id ? { ...blk, ...patch } : blk))
    );
  };

  const handleAddBlock = (
    type: CanvasBlockType,
    imageUrl?: string,
    withButton = false
  ) => {
    const starter = createStarterCanvasBlock({
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      page: selectedPage,
      type,
      existingOnPage: pageBlocks,
      imageUrl,
      withButton,
    });
    setBlocksDraft((prev) => [...prev, starter]);
    onNotify(
      `${getBlockTypeBadge(type)} ditambahkan ke draf halaman ${PAGES.find((p) => p.key === selectedPage)?.label}.`
    );
  };

  const handleRestoreHomeSection = (secId: HomeBuiltInSectionId) => {
    if (blocksDraft.some((b) => b.id === secId)) return;
    setBlocksDraft((prev) => [...prev, getDefaultHomeSectionBlock(secId)]);
    onNotify('Bagian bawaan Beranda dipulihkan ke draf kanvas.');
  };

  const handleRestoreAboutSection = (secId: AboutBuiltInSectionId) => {
    if (blocksDraft.some((b) => b.id === secId)) return;
    setBlocksDraft((prev) => [...prev, getDefaultAboutSectionBlock(secId)]);
    onNotify('Bagian bawaan halaman Tentang dipulihkan ke draf kanvas.');
  };

  const handleUploadNewImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const url = await onUploadFile(file);
      handleAddBlock('image', url);
    } catch (err) {
      onFail(err);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleReplaceBlockImage = async (
    id: string,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const url = await onUploadFile(file);
      updateDraftBlock(id, { imageUrl: url });
      onNotify('Gambar blok diperbarui. Klik "Simpan Kanvas Halaman" untuk menerapkannya.');
    } catch (err) {
      onFail(err);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleTidyPage = () => {
    setBlocksDraft((prev) =>
      prev.map((b) => (b.page === selectedPage ? tidyBlockToGrid(b) : b))
    );
    onNotify('Seluruh blok pada halaman ini telah dirapikan ke grid presisi 24-kolom.');
  };

  const handleSaveCanvas = async () => {
    setBusy(true);
    try {
      const res = await saveStudioConfig({
        ...studio,
        canvasBlocks: blocksDraft,
        homeCanvasSeeded: true,
        aboutCanvasSeeded: true,
      });
      onContentUpdated(res.content);
      onNotify('Seluruh blok kanvas bebas & widget berhasil disimpan permanen.');
    } catch (err) {
      onFail(err);
    } finally {
      setBusy(false);
    }
  };

  const routeOptions = [
    ...STATIC_ROUTES,
    ...content.projects.map((p) => ({
      href: `/projects/${p.slug}`,
      label: `Proyek: ${p.title}`,
    })),
  ];

  return (
    <div className="space-y-5 pb-20">
      {/* Header Peluncur Kanvas Interaktif */}
      <div className="skeuo-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <h3 className="text-base font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
            Kanvas Bebas, Widget Halaman, &amp; Tombol CTA (Precision Snap)
          </h3>
          <p className="text-xs sm:text-sm text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
            Tambahkan teks dengan tombol tautan, gambar bebas, widget Proyek Pilihan,
            atau widget Dokumentasi di halaman mana pun. Seret dan ubah ukurannya
            dengan snap 24-kolom langsung di situs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenInteractiveCanvas(selectedPage)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white skeuo-btn-coral whitespace-nowrap shrink-0"
        >
          <LayoutGrid className="w-4 h-4" aria-hidden="true" />
          Buka Kanvas Snap di Halaman Ini
        </button>
      </div>

      {/* Pemilih Halaman & Tombol Tambah Blok */}
      <div className="skeuo-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {PAGES.map((p) => {
            const count = blocksDraft.filter((b) => b.page === p.key).length;
            const active = selectedPage === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => setSelectedPage(p.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-all tabular-nums ${
                  active
                    ? 'skeuo-btn-primary text-white'
                    : 'skeuo-btn-key text-[#334155] dark:text-[#cbd5e1]'
                }`}
              >
                {p.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-300/60 dark:border-white/10">
          <button
            type="button"
            disabled={busy}
            onClick={() => handleAddBlock('text')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold skeuo-btn-key text-[#0b1322] dark:text-[#f8fafc]"
          >
            <Type className="w-3.5 h-3.5 text-[#1d4ed8]" aria-hidden="true" />
            + Blok Teks
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleAddBlock('text', undefined, true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold skeuo-btn-key text-[#0b1322] dark:text-[#f8fafc]"
          >
            <MousePointerClick className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
            + Teks &amp; Tombol
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleAddBlock('projects-widget')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold skeuo-btn-key text-[#0b1322] dark:text-[#f8fafc]"
          >
            <FolderKanban className="w-3.5 h-3.5 text-[#1d4ed8]" aria-hidden="true" />
            + Widget Proyek
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleAddBlock('docs-widget')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold skeuo-btn-key text-[#0b1322] dark:text-[#f8fafc]"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#ea431c]" aria-hidden="true" />
            + Widget Dokumentasi
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleAddBlock('image')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold skeuo-btn-key text-[#0b1322] dark:text-[#f8fafc]"
          >
            <ImagePlus className="w-3.5 h-3.5 text-[#ea431c]" aria-hidden="true" />
            + Blok Gambar
          </button>
          {canUploadDirectly ? (
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold skeuo-btn-primary text-white cursor-pointer">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Unggah Foto
              <input
                type="file"
                accept="image/*"
                disabled={busy}
                className="sr-only"
                onChange={handleUploadNewImage}
              />
            </label>
          ) : (
            onConnectGoogle && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void onConnectGoogle()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold skeuo-btn-primary text-white"
              >
                <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                Login Google &amp; Unggah
              </button>
            )
          )}
        </div>

        {missingHomeSections.length > 0 && (
          <div className="pt-2 border-t border-slate-300/60 dark:border-white/10 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#334155] dark:text-[#cbd5e1] inline-flex items-center gap-1">
              <RotateCcw className="w-3.5 h-3.5 text-[#1d4ed8]" aria-hidden="true" />
              Pulihkan bagian bawaan Beranda:
            </span>
            {missingHomeSections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => handleRestoreHomeSection(sec.id)}
                className="px-2.5 py-1 rounded-lg text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key"
              >
                + {sec.label}
              </button>
            ))}
          </div>
        )}

        {missingAboutSections.length > 0 && (
          <div className="pt-2 border-t border-slate-300/60 dark:border-white/10 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#334155] dark:text-[#cbd5e1] inline-flex items-center gap-1">
              <RotateCcw className="w-3.5 h-3.5 text-[#1d4ed8]" aria-hidden="true" />
              Pulihkan bagian bawaan Tentang:
            </span>
            {missingAboutSections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => handleRestoreAboutSection(sec.id)}
                className="px-2.5 py-1 rounded-lg text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key"
              >
                + {sec.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Daftar Blok Pada Halaman Terpilih */}
      {pageBlocks.length === 0 ? (
        <div className="skeuo-card rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
            Belum ada blok pada halaman{' '}
            {PAGES.find((p) => p.key === selectedPage)?.label}.
          </p>
          <p className="text-xs text-[#334155] dark:text-[#cbd5e1] max-w-md mx-auto">
            Tambahkan blok teks, tombol CTA, widget Proyek, widget Dokumentasi, atau
            foto di atas, lalu klik &ldquo;Buka Kanvas Snap di Halaman Ini&rdquo;
            untuk menggesernya langsung di layar.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {pageBlocks.map((block, idx) => (
            <div
              key={block.id}
              className="skeuo-card rounded-2xl p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
            >
              <div className="md:col-span-3">
                {block.type === 'image' ? (
                  <div className="aspect-[4/3] skeuo-well rounded-xl p-1 overflow-hidden">
                    <SmartImage
                      src={block.imageUrl || '/images/doc-workshop-esp32.svg'}
                      alt={block.caption || block.text || 'Gambar kanvas'}
                      className="w-full h-full object-cover rounded-lg"
                    />
                  </div>
                ) : block.type === 'text' && block.imageUrl?.trim() ? (
                  <div className="space-y-2">
                    <div className="aspect-[4/3] skeuo-well rounded-xl p-1 overflow-hidden">
                      <SmartImage
                        src={block.imageUrl.trim()}
                        alt={block.text || 'Ilustrasi blok'}
                        className="w-full h-full object-cover rounded-lg"
                      />
                    </div>
                    <div className="text-[11px] font-extrabold text-[#1d4ed8] dark:text-[#60a5fa]">
                      {getBlockTypeBadge(block.type)} #{idx + 1} (Posisi:{' '}
                      {block.imagePosition === 'left'
                        ? 'Kiri'
                        : block.imagePosition === 'right'
                          ? 'Kanan'
                          : 'Atas'}
                      )
                    </div>
                  </div>
                ) : (
                  <div className="aspect-[4/3] skeuo-well rounded-xl p-3 flex flex-col justify-center">
                    <div className="text-[11px] font-extrabold text-[#1d4ed8] dark:text-[#60a5fa]">
                      {getBlockTypeBadge(block.type)} #{idx + 1}
                    </div>
                    <div className="text-xs font-bold text-[#0b1322] dark:text-[#f8fafc] line-clamp-3 mt-1">
                      {block.text || block.filterCategory || block.id}
                    </div>
                    {block.buttonEnabled && (
                      <span className="mt-2 inline-block px-2 py-0.5 rounded bg-[#2563eb]/15 text-[#1d4ed8] dark:text-[#93c5fd] text-[10px] font-bold w-fit">
                        Tombol: {block.buttonText || 'Aksi'}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="md:col-span-7 space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#334155] dark:text-[#cbd5e1] tabular-nums">
                  <span className="px-2.5 py-1 rounded-lg skeuo-well">
                    X: {Math.round(block.xPct)}%
                  </span>
                  <span className="px-2.5 py-1 rounded-lg skeuo-well">
                    Y: {Math.round(block.yPx)}px
                  </span>
                  <span className="px-2.5 py-1 rounded-lg skeuo-well">
                    L: {Math.round(block.wPct)}%
                  </span>
                  <span className="px-2.5 py-1 rounded-lg skeuo-well">
                    T: {Math.round(block.hPx)}px
                  </span>
                </div>

                {block.type === 'image' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      aria-label={`URL gambar blok ${idx + 1}`}
                      value={block.imageUrl}
                      onChange={(e) =>
                        updateDraftBlock(block.id, { imageUrl: e.target.value })
                      }
                      placeholder="URL Gambar"
                      className={inputClass}
                    />
                    <input
                      type="text"
                      aria-label={`Keterangan gambar blok ${idx + 1}`}
                      value={block.caption || ''}
                      onChange={(e) =>
                        updateDraftBlock(block.id, { caption: e.target.value })
                      }
                      placeholder="Keterangan gambar (opsional)"
                      className={inputClass}
                    />
                  </div>
                ) : block.type === 'about-intro-widget' ||
                  block.type === 'about-possibilities-widget' ||
                  block.type === 'about-roadmap-widget' ||
                  block.type === 'about-keychain-widget' ||
                  block.type === 'about-programs-widget' ? (
                  <div className="p-3 rounded-xl skeuo-well text-xs text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
                    Bagian bawaan Halaman Tentang ini mengambil isi, gambar item
                    Peluang/Peta Jalan, dan mode OLED/Foto langsung dari tab{' '}
                    <strong className="text-[#0b1322] dark:text-white">
                      Halaman Tentang
                    </strong>
                    . Anda dapat menggeser, mengubah ukuran, atau mengganti gaya
                    bingkainya di kanvas.
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        aria-label={`Judul utama blok ${idx + 1}`}
                        value={block.text}
                        onChange={(e) =>
                          updateDraftBlock(block.id, { text: e.target.value })
                        }
                        placeholder="Judul / teks utama"
                        className={inputClass}
                      />
                      <input
                        type="text"
                        aria-label={`Subteks blok ${idx + 1}`}
                        value={block.subtitle || ''}
                        onChange={(e) =>
                          updateDraftBlock(block.id, { subtitle: e.target.value })
                        }
                        placeholder="Subjudul / deskripsi singkat"
                        className={inputClass}
                      />
                    </div>

                    {block.type === 'text' && (
                      <div className="p-3 rounded-xl skeuo-well space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#1e3a8a] dark:text-[#93c5fd]">
                            Gambar dalam Blok (Opsional)
                          </span>
                          <div className="flex items-center gap-2">
                            {canUploadDirectly && (
                              <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold skeuo-btn-key text-[#1d4ed8] dark:text-[#60a5fa] cursor-pointer">
                                <Upload className="w-3 h-3" aria-hidden="true" />
                                Unggah Foto
                                <input
                                  type="file"
                                  accept="image/*"
                                  disabled={busy}
                                  className="sr-only"
                                  onChange={(e) =>
                                    void handleReplaceBlockImage(block.id, e)
                                  }
                                />
                              </label>
                            )}
                            {block.imageUrl?.trim() && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraftBlock(block.id, { imageUrl: '' })
                                }
                                className="text-[11px] font-bold text-[#b91c1c] dark:text-[#fca5a5] hover:underline"
                              >
                                Hapus Gambar
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            aria-label={`URL gambar dalam blok teks ${idx + 1}`}
                            placeholder="https://... atau /images/..."
                            value={block.imageUrl || ''}
                            onChange={(e) =>
                              updateDraftBlock(block.id, {
                                imageUrl: e.target.value,
                              })
                            }
                            className="sm:col-span-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0f1522] border border-slate-300/60 dark:border-white/10 text-xs font-medium text-[#0b1322] dark:text-[#f8fafc]"
                          />
                          <select
                            aria-label={`Posisi gambar blok teks ${idx + 1}`}
                            value={block.imagePosition || 'top'}
                            onChange={(e) =>
                              updateDraftBlock(block.id, {
                                imagePosition: e.target
                                  .value as CanvasImagePosition,
                              })
                            }
                            className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#0f1522] border border-slate-300/60 dark:border-white/10 text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
                          >
                            <option value="top">Gambar di Atas</option>
                            <option value="left">Gambar di Kiri</option>
                            <option value="right">Gambar di Kanan</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {(block.type === 'projects-widget' ||
                      block.type === 'docs-widget') && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <select
                          aria-label={`Filter widget blok ${idx + 1}`}
                          value={block.filterCategory || 'Featured'}
                          onChange={(e) =>
                            updateDraftBlock(block.id, {
                              filterCategory: e.target.value,
                            })
                          }
                          className={inputClass}
                        >
                          <option value="Featured">Pilihan Beranda</option>
                          <option value="All">Semua Item</option>
                          {block.type === 'docs-widget' && (
                            <option value="Videos">Hanya Video</option>
                          )}
                          {(block.type === 'projects-widget'
                            ? studio.projectCategories ?? []
                            : studio.documentationCategories ?? []
                          ).map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.label}
                            </option>
                          ))}
                        </select>

                        <input
                          type="number"
                          min={1}
                          max={12}
                          aria-label={`Jumlah maksimal item blok ${idx + 1}`}
                          value={block.maxItems ?? 3}
                          onChange={(e) =>
                            updateDraftBlock(block.id, {
                              maxItems: Math.min(
                                12,
                                Math.max(1, Number(e.target.value) || 3)
                              ),
                            })
                          }
                          className={inputClass}
                        />

                        {block.type === 'docs-widget' && (
                          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0b1322] dark:text-[#f8fafc] px-2">
                            <input
                              type="checkbox"
                              checked={Boolean(block.includePreviewPhotos)}
                              onChange={(e) =>
                                updateDraftBlock(block.id, {
                                  includePreviewPhotos: e.target.checked,
                                })
                              }
                              className="w-4 h-4 accent-[#1d4ed8]"
                            />
                            Sertakan Galeri Foto
                          </label>
                        )}
                      </div>
                    )}

                    {/* Konfigurasi Tombol CTA untuk Teks & Widget */}
                    {(block.type === 'text' ||
                      block.type === 'intro-widget' ||
                      block.type === 'projects-widget' ||
                      block.type === 'docs-widget') && (
                      <div className="p-3 rounded-xl skeuo-well space-y-2">
                        <label className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={
                              block.type === 'projects-widget' ||
                              block.type === 'docs-widget'
                                ? block.showHeaderButton !== false
                                : block.type === 'intro-widget'
                                  ? block.buttonEnabled !== false
                                  : Boolean(block.buttonEnabled)
                            }
                            onChange={(e) =>
                              block.type === 'projects-widget' ||
                              block.type === 'docs-widget'
                                ? updateDraftBlock(block.id, {
                                    showHeaderButton: e.target.checked,
                                  })
                                : updateDraftBlock(block.id, {
                                    buttonEnabled: e.target.checked,
                                    buttonText: block.buttonText || 'Jelajahi',
                                    buttonHref: block.buttonHref || '/projects',
                                  })
                            }
                            className="w-4 h-4 accent-[#1d4ed8]"
                          />
                          {block.type === 'projects-widget' ||
                          block.type === 'docs-widget'
                            ? 'Tampilkan Tombol Aksi Header'
                            : 'Tampilkan Tombol CTA di Dalam Blok'}
                        </label>

                        {((block.type === 'text' && block.buttonEnabled) ||
                          (block.type === 'intro-widget' &&
                            block.buttonEnabled !== false) ||
                          ((block.type === 'projects-widget' ||
                            block.type === 'docs-widget') &&
                            block.showHeaderButton !== false)) && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <input
                              type="text"
                              placeholder="Teks Tombol"
                              value={block.buttonText || ''}
                              onChange={(e) =>
                                updateDraftBlock(block.id, {
                                  buttonText: e.target.value,
                                })
                              }
                              className="px-3 py-2 rounded-xl bg-white dark:bg-[#0f1522] border border-slate-300/60 dark:border-white/10 text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
                            />
                            <select
                              aria-label={`Tujuan tautan blok ${idx + 1}`}
                              value={
                                routeOptions.some(
                                  (o) => o.href === block.buttonHref
                                )
                                  ? block.buttonHref
                                  : '__custom__'
                              }
                              onChange={(e) => {
                                if (e.target.value !== '__custom__') {
                                  updateDraftBlock(block.id, {
                                    buttonHref: e.target.value,
                                  });
                                }
                              }}
                              className="px-3 py-2 rounded-xl bg-white dark:bg-[#0f1522] border border-slate-300/60 dark:border-white/10 text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
                            >
                              {routeOptions.map((opt) => (
                                <option key={opt.href} value={opt.href}>
                                  {opt.label}
                                </option>
                              ))}
                              <option value="__custom__">URL Kustom...</option>
                            </select>
                            <input
                              type="text"
                              placeholder="Atau ketik URL tujuan (/about, https://...)"
                              value={block.buttonHref || ''}
                              onChange={(e) =>
                                updateDraftBlock(block.id, {
                                  buttonHref: e.target.value,
                                })
                              }
                              className="sm:col-span-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0f1522] border border-slate-300/60 dark:border-white/10 text-xs font-medium text-[#0b1322] dark:text-[#f8fafc]"
                            />
                            {block.type === 'text' && (
                              <>
                                <select
                                  aria-label="Warna tombol"
                                  value={block.buttonVariant || 'primary'}
                                  onChange={(e) =>
                                    updateDraftBlock(block.id, {
                                      buttonVariant: e.target
                                        .value as CanvasButtonVariant,
                                    })
                                  }
                                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#0f1522] border border-slate-300/60 dark:border-white/10 text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
                                >
                                  <option value="primary">Tombol Biru</option>
                                  <option value="coral">Tombol Coral</option>
                                  <option value="light">Tombol Putih</option>
                                </select>
                                <select
                                  aria-label="Posisi tombol"
                                  value={block.buttonLayout || 'bottom'}
                                  onChange={(e) =>
                                    updateDraftBlock(block.id, {
                                      buttonLayout: e.target
                                        .value as CanvasButtonLayout,
                                    })
                                  }
                                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#0f1522] border border-slate-300/60 dark:border-white/10 text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
                                >
                                  <option value="bottom">Di Bawah Teks</option>
                                  <option value="right">Sejajar Kanan</option>
                                </select>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Gaya bingkai blok ${idx + 1}`}
                    value={block.variant}
                    onChange={(e) =>
                      updateDraftBlock(block.id, {
                        variant: e.target.value as CanvasBlockVariant,
                      })
                    }
                    className="px-3 py-1.5 rounded-xl skeuo-well text-xs font-bold text-[#0b1322] dark:text-[#f8fafc]"
                  >
                    <option value="card">Kartu Skeuo</option>
                    <option value="well">Panel Cekung</option>
                    <option value="oled">Panel Gelap OLED</option>
                    <option value="minimal">Tanpa Bingkai</option>
                  </select>

                  {block.type === 'image' && canUploadDirectly && (
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold skeuo-btn-key text-[#1d4ed8] dark:text-[#60a5fa] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      Ganti Foto
                      <input
                        type="file"
                        accept="image/*"
                        disabled={busy}
                        className="sr-only"
                        onChange={(e) => void handleReplaceBlockImage(block.id, e)}
                      />
                    </label>
                  )}
                </div>
              </div>

              <div className="md:col-span-2 flex md:flex-col items-stretch justify-end gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setBlocksDraft((prev) =>
                      prev.filter((b) => b.id !== block.id)
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold text-[#b91c1c] dark:text-[#fca5a5] bg-[#fef2f2] dark:bg-[#3b151a] border border-[#fecaca] dark:border-[#7f1d1d]"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Bilah Simpan Tetap */}
      <div className="sticky bottom-0 z-20 -mx-5 sm:-mx-7 -mb-5 sm:-mb-7 px-5 sm:px-7 py-3.5 bg-[#e5ebf3] dark:bg-[#111724] border-t border-slate-300/80 dark:border-white/10 shadow-[0_-8px_20px_rgba(11,19,34,0.08)] dark:shadow-[0_-8px_20px_rgba(0,0,0,0.4)] flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={busy || pageBlocks.length === 0}
          onClick={handleTidyPage}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] skeuo-btn-key disabled:opacity-40"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#ea431c]" aria-hidden="true" />
          Rapikan Semua ke Grid
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void handleSaveCanvas()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary disabled:opacity-60"
        >
          <Save className="w-3.5 h-3.5" aria-hidden="true" />
          {busy ? 'Menyimpan...' : 'Simpan Kanvas Halaman'}
        </button>
      </div>
    </div>
  );
}
