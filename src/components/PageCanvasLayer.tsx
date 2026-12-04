import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Cloud,
  FolderKanban,
  Grid,
  ImagePlus,
  Layers,
  Magnet,
  MousePointerClick,
  Move,
  Pencil,
  RotateCcw,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import type {
  CanvasBlock,
  CanvasBlockAlign,
  CanvasBlockType,
  CanvasBlockVariant,
  CanvasButtonLayout,
  CanvasButtonVariant,
  CanvasFontSize,
  CanvasImagePosition,
  PageKey,
} from '../types.ts';
import { useEdit } from '../contexts/EditContext.tsx';
import { DEFAULT_STUDIO_CONFIG } from '../utils/content.ts';
import { formatReadableClientError } from '../utils/media.ts';
import {
  CANVAS_COLUMNS,
  MAX_BLOCK_HEIGHT_PX,
  MIN_BLOCK_HEIGHT_PX,
  createStarterCanvasBlock,
  getDefaultAboutSectionBlock,
  getDefaultHomeSectionBlock,
  getRequiredCanvasHeightPx,
  snapMoveWithGuides,
  snapResizeRect,
  tidyBlockToGrid,
  type AboutBuiltInSectionId,
  type AlignmentGuide,
  type HomeBuiltInSectionId,
} from '../utils/snapLayout.ts';
import { CanvasWidgetContent } from './CanvasWidgetContent.tsx';

interface PageCanvasLayerProps {
  page: PageKey;
  flowMode?: boolean;
}

type DragSession =
  | {
      mode: 'move';
      blockId: string;
      startClientX: number;
      startClientY: number;
      startRect: { xPct: number; yPx: number; wPct: number; hPx: number };
      containerWidth: number;
    }
  | {
      mode: 'resize';
      handle: 'se' | 'e' | 's';
      blockId: string;
      startClientX: number;
      startClientY: number;
      startRect: { xPct: number; yPx: number; wPct: number; hPx: number };
      containerWidth: number;
    };

const VARIANT_CLASSES: Record<CanvasBlockVariant, string> = {
  card: 'skeuo-card rounded-2xl text-[#0b1322] dark:text-[#f8fafc]',
  well: 'skeuo-well rounded-2xl text-[#0b1322] dark:text-[#f8fafc]',
  oled: 'oled-housing rounded-2xl text-white',
  minimal: 'bg-transparent rounded-2xl text-[#0b1322] dark:text-[#f8fafc]',
};

const PAGE_LABELS: Record<PageKey, string> = {
  home: 'Beranda',
  projects: 'Proyek',
  ideas: 'Board of Ideas',
  documentation: 'Dokumentasi',
  about: 'Tentang',
};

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

const STATIC_ROUTE_OPTIONS = [
  { href: '/', label: 'Beranda (/)' },
  { href: '/projects', label: 'Halaman Proyek (/projects)' },
  { href: '/ideas', label: 'Board of Ideas (/ideas)' },
  { href: '/documentation', label: 'Dokumentasi (/documentation)' },
  { href: '/about', label: 'Tentang VECTOR (/about)' },
  { href: '/about#roadmap', label: 'Peta Jalan 5 Tahap (/about#roadmap)' },
  { href: '/about#programs', label: 'Program Kerja 2027 (/about#programs)' },
];

function getBlockInspectorTitle(type: CanvasBlockType): string {
  switch (type) {
    case 'image':
      return 'Inspektor Blok Gambar';
    case 'intro-widget':
      return 'Inspektor Widget Pengenalan';
    case 'projects-widget':
      return 'Inspektor Widget Proyek';
    case 'docs-widget':
      return 'Inspektor Widget Dokumentasi';
    case 'about-intro-widget':
      return 'Inspektor Bagian 01 · Pengenalan';
    case 'about-possibilities-widget':
      return 'Inspektor Bagian 02 · Peluang Proyek';
    case 'about-roadmap-widget':
      return 'Inspektor Bagian 03 · Peta Jalan';
    case 'about-keychain-widget':
      return 'Inspektor Bagian 04 · Proyek Perdana';
    case 'about-programs-widget':
      return 'Inspektor Bagian 05 · Program Kerja';
    default:
      return 'Inspektor Blok Teks';
  }
}

export function PageCanvasLayer({
  page,
  flowMode = false,
}: PageCanvasLayerProps) {
  const edit = useEdit();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const serverStudio = useMemo(
    () => edit?.content.studio ?? DEFAULT_STUDIO_CONFIG,
    [edit?.content.studio]
  );

  const [localBlocks, setLocalBlocks] = useState<CanvasBlock[]>(
    serverStudio.canvasBlocks
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [guides, setGuides] = useState<AlignmentGuide[]>([]);
  const [saving, setSaving] = useState(false);
  const [statusError, setStatusError] = useState('');

  const dragRef = useRef<DragSession | null>(null);
  const latestBlocksRef = useRef<CanvasBlock[]>(localBlocks);
  latestBlocksRef.current = localBlocks;

  useEffect(() => {
    if (!dragRef.current) {
      setLocalBlocks(serverStudio.canvasBlocks);
    }
  }, [serverStudio.canvasBlocks]);

  const isCanvasEditing = Boolean(
    edit?.isEditor && edit?.canvasEditPage === page
  );

  const pageBlocks = useMemo(
    () =>
      localBlocks
        .filter((b) => b.page === page)
        .sort((a, b) => a.zIndex - b.zIndex),
    [localBlocks, page]
  );

  const mobileOrderedBlocks = useMemo(
    () =>
      [...pageBlocks].sort(
        (a, b) => a.yPx - b.yPx || a.xPct - b.xPct || a.zIndex - b.zIndex
      ),
    [pageBlocks]
  );

  const selectedBlock = useMemo(
    () => pageBlocks.find((b) => b.id === selectedId) ?? null,
    [pageBlocks, selectedId]
  );

  const missingHomeSections = useMemo(
    () =>
      page === 'home'
        ? HOME_RESTORE_ITEMS.filter(
            (item) => !pageBlocks.some((b) => b.id === item.id)
          )
        : [],
    [page, pageBlocks]
  );

  const missingAboutSections = useMemo(
    () =>
      page === 'about'
        ? ABOUT_RESTORE_ITEMS.filter(
            (item) => !pageBlocks.some((b) => b.id === item.id)
          )
        : [],
    [page, pageBlocks]
  );

  useEffect(() => {
    if (!isCanvasEditing) {
      setSelectedId(null);
      setGuides([]);
      setStatusError('');
    }
  }, [isCanvasEditing]);

  const persistBlocks = async (nextAllBlocks: CanvasBlock[]) => {
    if (!edit) return;
    setSaving(true);
    setStatusError('');
    try {
      await edit.persistStudioConfig({
        ...serverStudio,
        canvasBlocks: nextAllBlocks,
        homeCanvasSeeded: true,
        aboutCanvasSeeded: true,
      });
    } catch (err) {
      setStatusError(
        formatReadableClientError(err, 'Gagal menyimpan blok kanvas.')
      );
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (!isCanvasEditing) return;

    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dxPx = e.clientX - drag.startClientX;
      const dyPx = e.clientY - drag.startClientY;
      const dxPct = (dxPx / Math.max(drag.containerWidth, 320)) * 100;

      const currentBlocks = latestBlocksRef.current;
      const siblings = currentBlocks.filter(
        (b) => b.page === page && b.id !== drag.blockId
      );

      if (drag.mode === 'move') {
        const res = snapMoveWithGuides(
          {
            ...drag.startRect,
            xPct: drag.startRect.xPct + dxPct,
            yPx: drag.startRect.yPx + dyPx,
          },
          siblings,
          snapEnabled
        );
        setGuides(res.guides);
        setLocalBlocks((prev) =>
          prev.map((blk) =>
            blk.id === drag.blockId
              ? { ...blk, xPct: res.xPct, yPx: res.yPx }
              : blk
          )
        );
      } else {
        const res = snapResizeRect(
          drag.startRect,
          dxPct,
          dyPx,
          drag.handle,
          snapEnabled
        );
        setGuides([]);
        setLocalBlocks((prev) =>
          prev.map((blk) =>
            blk.id === drag.blockId
              ? { ...blk, wPct: res.wPct, hPx: res.hPx }
              : blk
          )
        );
      }
    };

    const handlePointerUp = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      setGuides([]);
      void persistBlocks(latestBlocksRef.current);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  });

  if (!edit) return null;
  if (pageBlocks.length === 0 && !isCanvasEditing) {
    return null;
  }

  const requiredHeight = Math.max(
    getRequiredCanvasHeightPx(pageBlocks),
    isCanvasEditing ? 680 : 0
  );

  const handleAddBlock = async (
    type: CanvasBlockType,
    imageUrl?: string,
    withButton = false
  ) => {
    const newId = `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    let preferredY: number | undefined;
    if (!flowMode && typeof window !== 'undefined') {
      preferredY = Math.min(Math.max(120, Math.round(window.scrollY + 120)), 2400);
    }
    const starter = createStarterCanvasBlock({
      id: newId,
      page,
      type,
      existingOnPage: pageBlocks,
      imageUrl,
      preferredY,
      withButton,
    });
    const nextAll = [...localBlocks, starter];
    setLocalBlocks(nextAll);
    setSelectedId(starter.id);
    await persistBlocks(nextAll);
  };

  const handleRestoreHomeSection = async (secId: HomeBuiltInSectionId) => {
    if (localBlocks.some((b) => b.id === secId)) return;
    const restored = getDefaultHomeSectionBlock(secId);
    const nextAll = [...localBlocks, restored];
    setLocalBlocks(nextAll);
    setSelectedId(restored.id);
    await persistBlocks(nextAll);
  };

  const handleRestoreAboutSection = async (secId: AboutBuiltInSectionId) => {
    if (localBlocks.some((b) => b.id === secId)) return;
    const restored = getDefaultAboutSectionBlock(secId);
    const nextAll = [...localBlocks, restored];
    setLocalBlocks(nextAll);
    setSelectedId(restored.id);
    await persistBlocks(nextAll);
  };

  const handleUploadNewImageBlock = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaving(true);
    setStatusError('');
    try {
      const url = await edit.uploadMediaFile(file);
      await handleAddBlock('image', url);
    } catch (err) {
      setStatusError(
        formatReadableClientError(err, 'Gagal mengunggah foto ke kanvas.')
      );
    } finally {
      setSaving(false);
      e.target.value = '';
    }
  };

  const handleReplaceBlockImage = async (
    blockId: string,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaving(true);
    setStatusError('');
    try {
      const url = await edit.uploadMediaFile(file);
      const nextAll = localBlocks.map((b) =>
        b.id === blockId ? { ...b, imageUrl: url } : b
      );
      setLocalBlocks(nextAll);
      await persistBlocks(nextAll);
    } catch (err) {
      setStatusError(
        formatReadableClientError(err, 'Gagal mengganti gambar blok.')
      );
    } finally {
      setSaving(false);
      e.target.value = '';
    }
  };

  const updateBlock = (
    blockId: string,
    patch: Partial<CanvasBlock>,
    commit = false
  ) => {
    const nextAll = localBlocks.map((b) =>
      b.id === blockId ? { ...b, ...patch } : b
    );
    setLocalBlocks(nextAll);
    if (commit) {
      void persistBlocks(nextAll);
    }
  };

  const handleDeleteBlock = async (blockId: string) => {
    const nextAll = localBlocks.filter((b) => b.id !== blockId);
    setLocalBlocks(nextAll);
    if (selectedId === blockId) {
      setSelectedId(null);
    }
    await persistBlocks(nextAll);
  };

  const handleTidyAll = async () => {
    const nextAll = localBlocks.map((b) =>
      b.page === page ? tidyBlockToGrid(b) : b
    );
    setLocalBlocks(nextAll);
    await persistBlocks(nextAll);
  };

  const startMoveDrag = (e: React.PointerEvent, block: CanvasBlock) => {
    if (!isCanvasEditing) return;
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    e.preventDefault();
    e.stopPropagation();
    setSelectedId(block.id);
    const width = containerRef.current?.getBoundingClientRect().width || 1200;
    dragRef.current = {
      mode: 'move',
      blockId: block.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startRect: {
        xPct: block.xPct,
        yPx: block.yPx,
        wPct: block.wPct,
        hPx: block.hPx,
      },
      containerWidth: width,
    };
  };

  const startResizeDrag = (
    e: React.PointerEvent,
    block: CanvasBlock,
    handle: 'se' | 'e' | 's'
  ) => {
    if (!isCanvasEditing) return;
    e.preventDefault();
    e.stopPropagation();
    setSelectedId(block.id);
    const width = containerRef.current?.getBoundingClientRect().width || 1200;
    dragRef.current = {
      mode: 'resize',
      handle,
      blockId: block.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startRect: {
        xPct: block.xPct,
        yPx: block.yPx,
        wPct: block.wPct,
        hPx: block.hPx,
      },
      containerWidth: width,
    };
  };

  const destinationOptions = [
    ...STATIC_ROUTE_OPTIONS,
    ...edit.content.projects.map((p) => ({
      href: `/projects/${p.slug}`,
      label: `Proyek: ${p.title}`,
    })),
  ];

  const renderHrefSelector = (
    currentHref: string | undefined,
    onChangeHref: (nextHref: string) => void,
    inputId: string,
    labelText: string
  ) => {
    const matched = destinationOptions.some((o) => o.href === currentHref);
    return (
      <div className="space-y-1.5">
        <label
          htmlFor={inputId}
          className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd]"
        >
          {labelText}
        </label>
        <select
          id={inputId}
          value={matched ? currentHref : '__custom__'}
          onChange={(e) => {
            if (e.target.value !== '__custom__') {
              onChangeHref(e.target.value);
            }
          }}
          className="w-full px-2.5 py-2 rounded-xl skeuo-well text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
        >
          {destinationOptions.map((opt) => (
            <option key={opt.href} value={opt.href}>
              {opt.label}
            </option>
          ))}
          <option value="__custom__">URL Kustom / Eksternal...</option>
        </select>
        <input
          type="text"
          aria-label={`${labelText} (URL)`}
          placeholder="/projects atau https://..."
          value={currentHref || ''}
          onChange={(e) => onChangeHref(e.target.value)}
          className="w-full px-3 py-1.5 rounded-xl skeuo-well text-xs font-medium text-[#0b1322] dark:text-[#f8fafc]"
        />
      </div>
    );
  };

  return (
    <>
      {/* Bilah Alat Kanvas + Snap Mengambang Saat Mode Kanvas Aktif */}
      {isCanvasEditing && (
        <div
          role="toolbar"
          aria-label={`Kontrol Kanvas ${PAGE_LABELS[page]}`}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-1.5rem)] oled-housing rounded-2xl p-1.5 flex flex-wrap items-center justify-center gap-1.5 text-white shadow-2xl"
        >
          <span className="px-2 py-1 text-[11px] font-extrabold text-[#fbbf24] whitespace-nowrap shrink-0">
            Kanvas {PAGE_LABELS[page]}
          </span>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleAddBlock('text')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold text-white skeuo-btn-primary whitespace-nowrap shrink-0"
          >
            <Type className="w-3.5 h-3.5" aria-hidden="true" />
            <span>+ Teks</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleAddBlock('text', undefined, true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold text-white bg-indigo-600 hover:bg-indigo-500 whitespace-nowrap shrink-0"
          >
            <MousePointerClick className="w-3.5 h-3.5" aria-hidden="true" />
            <span>+ Teks &amp; Tombol</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleAddBlock('projects-widget')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold text-[#0b1322] bg-[#f5f8fc] hover:bg-white whitespace-nowrap shrink-0"
          >
            <FolderKanban className="w-3.5 h-3.5 text-[#1d4ed8]" aria-hidden="true" />
            <span>+ Proyek Pilihan</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleAddBlock('docs-widget')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold text-[#0b1322] bg-[#f5f8fc] hover:bg-white whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#ea431c]" aria-hidden="true" />
            <span>+ Dokumentasi</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleAddBlock('image')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold text-white skeuo-btn-coral whitespace-nowrap shrink-0"
          >
            <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>+ Gambar</span>
          </button>

          {edit.canUploadDirectly ? (
            <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold text-[#0b1322] bg-[#f5f8fc] hover:bg-white cursor-pointer whitespace-nowrap shrink-0">
              <Upload className="w-3.5 h-3.5 text-[#1d4ed8]" aria-hidden="true" />
              <span>Unggah Foto</span>
              <input
                type="file"
                accept="image/*"
                disabled={saving}
                className="sr-only"
                onChange={handleUploadNewImageBlock}
              />
            </label>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() => void edit.connectGoogleAdmin()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold text-white bg-white/15 hover:bg-white/25 whitespace-nowrap shrink-0"
            >
              <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Login &amp; Unggah</span>
            </button>
          )}

          <button
            type="button"
            aria-pressed={snapEnabled}
            onClick={() => setSnapEnabled((prev) => !prev)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors ${
              snapEnabled
                ? 'bg-emerald-600 text-white'
                : 'bg-white/10 text-white/80 hover:bg-white/20'
            }`}
          >
            <Magnet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{snapEnabled ? 'Snap: Aktif' : 'Snap: Bebas'}</span>
          </button>

          <button
            type="button"
            aria-pressed={showGrid}
            onClick={() => setShowGrid((prev) => !prev)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors ${
              showGrid ? 'bg-white/20 text-white' : 'bg-white/10 text-white/75'
            }`}
          >
            <Grid className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Grid</span>
          </button>

          <button
            type="button"
            disabled={saving || pageBlocks.length === 0}
            onClick={() => void handleTidyAll()}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold bg-white/10 hover:bg-white/20 text-white whitespace-nowrap shrink-0 disabled:opacity-40"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#fbbf24]" aria-hidden="true" />
            <span className="hidden sm:inline">Rapikan</span>
          </button>

          <button
            type="button"
            onClick={() => edit.setCanvasEditPage(null)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold text-[#0b1322] bg-[#fbbf24] hover:bg-[#fcd34d] whitespace-nowrap shrink-0"
          >
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Selesai</span>
          </button>
        </div>
      )}

      {/* Bilah Pulihkan Bagian Bawaan Beranda / Tentang jika ada yang dihapus */}
      {isCanvasEditing && missingHomeSections.length > 0 && (
        <div className="mb-4 max-w-[1200px] mx-auto px-4 py-2.5 rounded-2xl skeuo-card flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] inline-flex items-center gap-1.5">
            <RotateCcw className="w-3.5 h-3.5 text-[#1d4ed8]" aria-hidden="true" />
            Pulihkan bagian Beranda yang terhapus:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {missingHomeSections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                disabled={saving}
                onClick={() => void handleRestoreHomeSection(sec.id)}
                className="px-3 py-1.5 rounded-xl text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key"
              >
                + {sec.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {isCanvasEditing && missingAboutSections.length > 0 && (
        <div className="mb-4 max-w-[1200px] mx-auto px-4 py-2.5 rounded-2xl skeuo-card flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] inline-flex items-center gap-1.5">
            <RotateCcw className="w-3.5 h-3.5 text-[#1d4ed8]" aria-hidden="true" />
            Pulihkan bagian Halaman Tentang yang terhapus:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {missingAboutSections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                disabled={saving}
                onClick={() => void handleRestoreAboutSection(sec.id)}
                className="px-3 py-1.5 rounded-xl text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key"
              >
                + {sec.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {isCanvasEditing && statusError && (
        <div
          role="alert"
          className="fixed top-44 left-1/2 -translate-x-1/2 z-40 max-w-md bg-[#fef2f2] dark:bg-[#3b151a] text-[#b91c1c] dark:text-[#fca5a5] border border-[#fecaca] dark:border-[#7f1d1d] rounded-xl px-4 py-2.5 text-xs font-bold shadow-xl flex items-center gap-3"
        >
          <span>{statusError}</span>
          <button
            type="button"
            onClick={() => setStatusError('')}
            aria-label="Tutup galat kanvas"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Lapisan Desktop (Freeform 24-Kolom + Snap Vertikal 16px) */}
      <div
        ref={containerRef}
        data-testid={`canvas-layer-${page}`}
        className={`hidden md:block ${
          flowMode ? 'relative w-full' : 'absolute inset-x-0 top-0 h-full'
        } z-20 ${isCanvasEditing || flowMode ? 'overflow-visible' : 'overflow-hidden'} ${
          isCanvasEditing ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
        style={{
          minHeight: `${requiredHeight}px`,
        }}
        onClick={() => {
          if (isCanvasEditing) {
            setSelectedId(null);
          }
        }}
      >
        {/* Latar Grid 24 Kolom & 16px Baris Saat Mengedit */}
        {isCanvasEditing && showGrid && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: `
                linear-gradient(to right, rgba(37, 99, 235, 0.14) 1px, transparent 1px),
                linear-gradient(to bottom, rgba(37, 99, 235, 0.08) 1px, transparent 1px)
              `,
              backgroundSize: `${100 / CANVAS_COLUMNS}% 16px`,
            }}
          />
        )}

        {isCanvasEditing && pageBlocks.length === 0 && (
          <div className="max-w-lg mx-auto my-20 skeuo-card rounded-2xl p-8 text-center space-y-3 pointer-events-auto">
            <p className="text-base font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
              Kanvas {PAGE_LABELS[page]} masih kosong.
            </p>
            <p className="text-xs text-[#334155] dark:text-[#cbd5e1]">
              Gunakan tombol di bilah atas (+ Teks, + Teks &amp; Tombol, + Proyek Pilihan, + Dokumentasi, atau + Gambar) untuk menambahkan elemen baru ke kanvas.
            </p>
          </div>
        )}

        {/* Garis Panduan Magnetik (#ea431c) */}
        {isCanvasEditing &&
          guides.map((g, idx) =>
            g.axis === 'x' && typeof g.posPct === 'number' ? (
              <div
                key={`gx-${idx}`}
                aria-hidden="true"
                className="absolute inset-y-0 border-l-2 border-dashed border-[#ea431c] pointer-events-none z-40"
                style={{ left: `${g.posPct}%` }}
              >
                {g.label && (
                  <span className="inline-block ml-1 mt-24 px-2 py-0.5 rounded bg-[#ea431c] text-white text-[10px] font-extrabold whitespace-nowrap">
                    {g.label}
                  </span>
                )}
              </div>
            ) : g.axis === 'y' && typeof g.posPx === 'number' ? (
              <div
                key={`gy-${idx}`}
                aria-hidden="true"
                className="absolute inset-x-0 border-t-2 border-dashed border-[#ea431c] pointer-events-none z-40"
                style={{ top: `${g.posPx}px` }}
              >
                {g.label && (
                  <span className="inline-block ml-4 -mt-5 px-2 py-0.5 rounded bg-[#ea431c] text-white text-[10px] font-extrabold whitespace-nowrap">
                    {g.label}
                  </span>
                )}
              </div>
            ) : null
          )}

        {/* Blok Bebas & Widget yang Ditempatkan */}
        {pageBlocks.map((block) => {
          const isSelected = isCanvasEditing && selectedId === block.id;
          return (
            <div
              key={block.id}
              data-testid={`canvas-block-${block.id}`}
              onClick={(e) => {
                if (!isCanvasEditing) return;
                e.stopPropagation();
                setSelectedId(block.id);
              }}
              onPointerDown={(e) => {
                if (isCanvasEditing) {
                  startMoveDrag(e, block);
                }
              }}
              style={{
                left: `${block.xPct}%`,
                top: `${block.yPx}px`,
                width: `${block.wPct}%`,
                height: `${block.hPx}px`,
                zIndex: isSelected ? 50 : block.zIndex,
              }}
              className={`absolute pointer-events-auto transition-shadow ${
                VARIANT_CLASSES[block.variant]
              } ${
                isCanvasEditing
                  ? isSelected
                    ? 'ring-2 ring-[#ea431c] cursor-move shadow-2xl'
                    : 'ring-1 ring-[#2563eb]/60 hover:ring-2 hover:ring-[#2563eb] cursor-move'
                  : ''
              }`}
            >
              {isCanvasEditing && (
                <div className="absolute -top-7 left-0 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-t-lg bg-[#0b1322] text-white text-[10px] font-extrabold whitespace-nowrap pointer-events-none tabular-nums">
                  <Move className="w-3 h-3 text-[#fbbf24]" aria-hidden="true" />
                  <span>
                    {Math.round(block.xPct)}% · {Math.round(block.yPx)}px ·{' '}
                    {Math.round(block.wPct)}%×{Math.round(block.hPx)}px
                  </span>
                </div>
              )}

              <CanvasWidgetContent
                block={block}
                content={edit.content}
                isCanvasEditing={isCanvasEditing}
                onNavigate={edit.navigate}
              />

              {/* Handle Ubah Ukuran (Resize) */}
              {isSelected && (
                <>
                  <button
                    type="button"
                    aria-label="Ubah lebar kanan"
                    onPointerDown={(e) => startResizeDrag(e, block, 'e')}
                    className="absolute top-1/2 -right-2 -translate-y-1/2 w-3.5 h-8 rounded-full bg-[#2563eb] border-2 border-white shadow cursor-ew-resize"
                  />
                  <button
                    type="button"
                    aria-label="Ubah tinggi bawah"
                    onPointerDown={(e) => startResizeDrag(e, block, 's')}
                    className="absolute -bottom-2 left-1/2 -translate-x-1/2 h-3.5 w-8 rounded-full bg-[#2563eb] border-2 border-white shadow cursor-ns-resize"
                  />
                  <button
                    type="button"
                    aria-label="Ubah ukuran sudut kanan bawah"
                    onPointerDown={(e) => startResizeDrag(e, block, 'se')}
                    className="absolute -bottom-2 -right-2 w-4.5 h-4.5 rounded-full bg-[#ea431c] border-2 border-white shadow cursor-nwse-resize"
                  />
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Tampilan Responsif Seluler untuk Blok Kanvas (Tanpa Overflow Horizontal) */}
      {(mobileOrderedBlocks.length > 0 || isCanvasEditing) && (
        <div className="md:hidden px-4 py-4 space-y-6">
          {isCanvasEditing && (
            <div className="skeuo-well rounded-xl p-3 text-xs font-semibold text-[#334155] dark:text-[#cbd5e1]">
              Mode Kanvas aktif pada {PAGE_LABELS[page]}. Untuk mengatur posisi
              drag-and-drop 24-kolom, gunakan layar desktop atau ketuk blok di
              bawah untuk mengedit properti.
            </div>
          )}
          {mobileOrderedBlocks.map((block) => (
            <div
              key={block.id}
              onClick={() => {
                if (isCanvasEditing) setSelectedId(block.id);
              }}
              className={`${
                block.type.endsWith('-widget')
                  ? ''
                  : `${VARIANT_CLASSES[block.variant]}`
              } ${
                isCanvasEditing && selectedId === block.id
                  ? 'ring-2 ring-[#ea431c] rounded-2xl'
                  : ''
              }`}
            >
              <CanvasWidgetContent
                block={block}
                content={edit.content}
                isCanvasEditing={isCanvasEditing}
                isMobile
                onNavigate={edit.navigate}
              />
            </div>
          ))}
        </div>
      )}

      {/* Inspektor Kontekstual Blok Terpilih */}
      {isCanvasEditing && selectedBlock && (
        <aside
          aria-label="Inspektor Blok Kanvas"
          className="fixed bottom-16 left-3 sm:left-4 z-40 w-[360px] max-w-[calc(100vw-1.5rem)] max-h-[72vh] overflow-y-auto skeuo-card rounded-2xl p-4 space-y-3.5 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-300/60 dark:border-white/10">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
              <Layers className="w-4 h-4 text-[#ea431c]" aria-hidden="true" />
              <span>{getBlockInspectorTitle(selectedBlock.type)}</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label="Tutup inspektor blok"
              className="w-7 h-7 rounded-lg flex items-center justify-center skeuo-btn-key text-[#334155] dark:text-[#cbd5e1]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Preset Ukuran & Posisi Cepat */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd]">
              Ukuran Cepat ({Math.round(selectedBlock.wPct)}% ×{' '}
              {Math.round(selectedBlock.hPx)}px)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '100% Lebar', patch: { xPct: 0, wPct: 100 } },
                { label: '50% Lebar', patch: { wPct: 50 } },
                { label: '33% Lebar', patch: { wPct: 33.33 } },
                {
                  label: 'Tinggi +64',
                  patch: {
                    hPx: Math.min(MAX_BLOCK_HEIGHT_PX, selectedBlock.hPx + 64),
                  },
                },
                {
                  label: 'Tinggi -64',
                  patch: {
                    hPx: Math.max(MIN_BLOCK_HEIGHT_PX, selectedBlock.hPx - 64),
                  },
                },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => updateBlock(selectedBlock.id, preset.patch, true)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold skeuo-btn-key text-[#0b1322] dark:text-[#f8fafc]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {selectedBlock.type === 'text' && (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="inspector-text-kicker"
                  className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1"
                >
                  Label Kecil Atas (Kicker, Opsional)
                </label>
                <input
                  id="inspector-text-kicker"
                  type="text"
                  value={selectedBlock.kicker || ''}
                  onChange={(e) =>
                    updateBlock(selectedBlock.id, { kicker: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl skeuo-well text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
                />
              </div>

              <div>
                <label
                  htmlFor="inspector-text-main"
                  className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1"
                >
                  Judul / Teks Utama
                </label>
                <input
                  id="inspector-text-main"
                  type="text"
                  value={selectedBlock.text}
                  onChange={(e) =>
                    updateBlock(selectedBlock.id, { text: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl skeuo-well text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
                />
              </div>

              <div>
                <label
                  htmlFor="inspector-text-sub"
                  className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1"
                >
                  Subteks / Keterangan
                </label>
                <textarea
                  id="inspector-text-sub"
                  rows={2}
                  value={selectedBlock.subtitle || ''}
                  onChange={(e) =>
                    updateBlock(selectedBlock.id, { subtitle: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl skeuo-well text-xs font-medium text-[#0b1322] dark:text-[#f8fafc]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="inspector-font-size"
                    className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1"
                  >
                    Ukuran Huruf
                  </label>
                  <select
                    id="inspector-font-size"
                    value={selectedBlock.fontSize}
                    onChange={(e) =>
                      updateBlock(
                        selectedBlock.id,
                        { fontSize: e.target.value as CanvasFontSize },
                        true
                      )
                    }
                    className="w-full px-2.5 py-2 rounded-xl skeuo-well text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
                  >
                    <option value="sm">Kecil</option>
                    <option value="base">Sedang</option>
                    <option value="lg">Besar</option>
                    <option value="xl">Judul</option>
                    <option value="2xl">Spanduk</option>
                  </select>
                </div>

                <div>
                  <span className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1">
                    Perataan
                  </span>
                  <div className="flex items-center gap-1 p-1 rounded-xl skeuo-well">
                    {(
                      [
                        { id: 'left', icon: AlignLeft, label: 'Rata kiri' },
                        { id: 'center', icon: AlignCenter, label: 'Rata tengah' },
                        { id: 'right', icon: AlignRight, label: 'Rata kanan' },
                      ] as const
                    ).map((opt) => {
                      const Icon = opt.icon;
                      const active = selectedBlock.textAlign === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-label={opt.label}
                          onClick={() =>
                            updateBlock(
                              selectedBlock.id,
                              { textAlign: opt.id as CanvasBlockAlign },
                              true
                            )
                          }
                          className={`flex-1 py-1.5 rounded-lg flex items-center justify-center ${
                            active
                              ? 'skeuo-btn-primary text-white'
                              : 'text-[#334155] dark:text-[#cbd5e1]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Pengaturan Gambar Opsional di Dalam Blok Teks */}
              <div className="p-3 rounded-xl skeuo-well space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="inspector-text-img-url"
                    className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd]"
                  >
                    Gambar di Dalam Blok (Opsional)
                  </label>
                  {selectedBlock.imageUrl?.trim() && (
                    <button
                      type="button"
                      onClick={() =>
                        updateBlock(selectedBlock.id, { imageUrl: '' }, true)
                      }
                      className="text-[11px] font-extrabold text-[#b91c1c] dark:text-[#fca5a5] hover:underline"
                    >
                      Hapus Gambar
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    id="inspector-text-img-url"
                    type="text"
                    placeholder="https://... atau /images/..."
                    value={selectedBlock.imageUrl || ''}
                    onChange={(e) =>
                      updateBlock(selectedBlock.id, { imageUrl: e.target.value })
                    }
                    className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-[#0f1522] border border-slate-300/60 dark:border-white/10 text-xs font-medium text-[#0b1322] dark:text-[#f8fafc]"
                  />
                  {edit.canUploadDirectly ? (
                    <label
                      aria-label="Unggah foto ke dalam blok"
                      className="p-2 rounded-xl skeuo-btn-key cursor-pointer shrink-0"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#1d4ed8]" />
                      <input
                        type="file"
                        accept="image/*"
                        disabled={saving}
                        className="sr-only"
                        onChange={(e) =>
                          void handleReplaceBlockImage(selectedBlock.id, e)
                        }
                      />
                    </label>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void edit.connectGoogleAdmin()}
                      aria-label="Login Google untuk unggah foto"
                      className="p-2 rounded-xl skeuo-btn-key shrink-0"
                    >
                      <Cloud className="w-3.5 h-3.5 text-[#1d4ed8]" />
                    </button>
                  )}
                </div>

                <div className="space-y-1">
                  <span className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd]">
                    Posisi Gambar
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'top', label: 'Atas' },
                        { id: 'left', label: 'Kiri' },
                        { id: 'right', label: 'Kanan' },
                      ] as const
                    ).map((pos) => {
                      const active =
                        (selectedBlock.imagePosition || 'top') === pos.id;
                      return (
                        <button
                          key={pos.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            updateBlock(
                              selectedBlock.id,
                              { imagePosition: pos.id as CanvasImagePosition },
                              true
                            )
                          }
                          className={`py-1.5 rounded-lg text-[11px] font-extrabold transition-colors ${
                            active
                              ? 'skeuo-btn-primary text-white'
                              : 'skeuo-btn-key text-[#0b1322] dark:text-[#f8fafc]'
                          }`}
                        >
                          {pos.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Pengaturan Tombol CTA di Dalam Blok Teks */}
              <div className="p-3 rounded-xl skeuo-well space-y-2.5">
                <label className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(selectedBlock.buttonEnabled)}
                    onChange={(e) =>
                      updateBlock(
                        selectedBlock.id,
                        {
                          buttonEnabled: e.target.checked,
                          buttonText: selectedBlock.buttonText || 'Jelajahi',
                          buttonHref: selectedBlock.buttonHref || '/projects',
                        },
                        true
                      )
                    }
                    className="w-4 h-4 accent-[#1d4ed8]"
                  />
                  Tampilkan Tombol CTA di Dalam Blok
                </label>

                {selectedBlock.buttonEnabled && (
                  <div className="space-y-2 pt-1">
                    <div>
                      <label
                        htmlFor="inspector-btn-text"
                        className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1"
                      >
                        Teks Tombol CTA
                      </label>
                      <input
                        id="inspector-btn-text"
                        type="text"
                        value={selectedBlock.buttonText || ''}
                        onChange={(e) =>
                          updateBlock(selectedBlock.id, {
                            buttonText: e.target.value,
                          })
                        }
                        className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-[#0f1522] border border-slate-300/60 dark:border-white/10 text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
                      />
                    </div>

                    {renderHrefSelector(
                      selectedBlock.buttonHref,
                      (nextHref) =>
                        updateBlock(
                          selectedBlock.id,
                          { buttonHref: nextHref },
                          true
                        ),
                      'inspector-btn-href',
                      'Tujuan Halaman Tombol'
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label
                          htmlFor="inspector-btn-style"
                          className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1"
                        >
                          Warna Tombol
                        </label>
                        <select
                          id="inspector-btn-style"
                          value={selectedBlock.buttonVariant || 'primary'}
                          onChange={(e) =>
                            updateBlock(
                              selectedBlock.id,
                              {
                                buttonVariant: e.target
                                  .value as CanvasButtonVariant,
                              },
                              true
                            )
                          }
                          className="w-full px-2 py-1.5 rounded-xl bg-white dark:bg-[#0f1522] border border-slate-300/60 dark:border-white/10 text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
                        >
                          <option value="primary">Biru Utama</option>
                          <option value="coral">Coral Aksen</option>
                          <option value="light">Putih Kontras</option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="inspector-btn-layout"
                          className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1"
                        >
                          Posisi Tombol
                        </label>
                        <select
                          id="inspector-btn-layout"
                          value={selectedBlock.buttonLayout || 'bottom'}
                          onChange={(e) =>
                            updateBlock(
                              selectedBlock.id,
                              {
                                buttonLayout: e.target
                                  .value as CanvasButtonLayout,
                              },
                              true
                            )
                          }
                          className="w-full px-2 py-1.5 rounded-xl bg-white dark:bg-[#0f1522] border border-slate-300/60 dark:border-white/10 text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
                        >
                          <option value="bottom">Di Bawah Teks</option>
                          <option value="right">Sejajar Kanan</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {selectedBlock.type === 'intro-widget' && (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="inspector-intro-title"
                  className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1"
                >
                  Judul Pengenalan
                </label>
                <input
                  id="inspector-intro-title"
                  type="text"
                  placeholder={edit.content.landing.introSectionTitle}
                  value={selectedBlock.text}
                  onChange={(e) =>
                    updateBlock(selectedBlock.id, { text: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl skeuo-well text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
                />
              </div>
              <div>
                <label
                  htmlFor="inspector-intro-body"
                  className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1"
                >
                  Penjelasan Pengenalan
                </label>
                <textarea
                  id="inspector-intro-body"
                  rows={2}
                  placeholder={edit.content.landing.introSectionBody}
                  value={selectedBlock.subtitle || ''}
                  onChange={(e) =>
                    updateBlock(selectedBlock.id, { subtitle: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl skeuo-well text-xs font-medium text-[#0b1322] dark:text-[#f8fafc]"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedBlock.buttonEnabled !== false}
                  onChange={(e) =>
                    updateBlock(
                      selectedBlock.id,
                      { buttonEnabled: e.target.checked },
                      true
                    )
                  }
                  className="w-4 h-4 accent-[#1d4ed8]"
                />
                Tampilkan Tombol Aksi
              </label>
              {selectedBlock.buttonEnabled !== false && (
                <div className="space-y-2">
                  <input
                    type="text"
                    aria-label="Teks tombol pengenalan"
                    placeholder="Peta Jalan Belajar 5 Tahap"
                    value={selectedBlock.buttonText || ''}
                    onChange={(e) =>
                      updateBlock(selectedBlock.id, {
                        buttonText: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl skeuo-well text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
                  />
                  {renderHrefSelector(
                    selectedBlock.buttonHref || '/about#roadmap',
                    (nextHref) =>
                      updateBlock(
                        selectedBlock.id,
                        { buttonHref: nextHref },
                        true
                      ),
                    'inspector-intro-href',
                    'Tujuan Tombol'
                  )}
                </div>
              )}
            </div>
          )}

          {(selectedBlock.type === 'projects-widget' ||
            selectedBlock.type === 'docs-widget') && (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="inspector-widget-title"
                  className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1"
                >
                  Judul Seksi Widget
                </label>
                <input
                  id="inspector-widget-title"
                  type="text"
                  placeholder={
                    selectedBlock.type === 'projects-widget'
                      ? edit.content.landing.featuredProjectsTitle
                      : edit.content.landing.featuredDocsTitle
                  }
                  value={selectedBlock.text}
                  onChange={(e) =>
                    updateBlock(selectedBlock.id, { text: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl skeuo-well text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
                />
              </div>

              <div>
                <label
                  htmlFor="inspector-widget-sub"
                  className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1"
                >
                  Subjudul Seksi Widget
                </label>
                <textarea
                  id="inspector-widget-sub"
                  rows={2}
                  placeholder={
                    selectedBlock.type === 'projects-widget'
                      ? edit.content.landing.featuredProjectsSubtitle
                      : edit.content.landing.featuredDocsSubtitle
                  }
                  value={selectedBlock.subtitle || ''}
                  onChange={(e) =>
                    updateBlock(selectedBlock.id, { subtitle: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl skeuo-well text-xs font-medium text-[#0b1322] dark:text-[#f8fafc]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="inspector-widget-filter"
                    className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1"
                  >
                    Filter Item
                  </label>
                  <select
                    id="inspector-widget-filter"
                    value={selectedBlock.filterCategory || 'Featured'}
                    onChange={(e) =>
                      updateBlock(
                        selectedBlock.id,
                        { filterCategory: e.target.value },
                        true
                      )
                    }
                    className="w-full px-2.5 py-2 rounded-xl skeuo-well text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
                  >
                    <option value="Featured">Pilihan Beranda</option>
                    <option value="All">Semua Item</option>
                    {selectedBlock.type === 'docs-widget' && (
                      <option value="Videos">Hanya Video</option>
                    )}
                    {(selectedBlock.type === 'projects-widget'
                      ? serverStudio.projectCategories ?? []
                      : serverStudio.documentationCategories ?? []
                    ).map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="inspector-widget-max"
                    className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1"
                  >
                    Maksimal Kartu
                  </label>
                  <input
                    id="inspector-widget-max"
                    type="number"
                    min={1}
                    max={12}
                    value={selectedBlock.maxItems ?? 3}
                    onChange={(e) =>
                      updateBlock(
                        selectedBlock.id,
                        {
                          maxItems: Math.min(
                            12,
                            Math.max(1, Number(e.target.value) || 3)
                          ),
                        },
                        true
                      )
                    }
                    className="w-full px-2.5 py-2 rounded-xl skeuo-well text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
                  />
                </div>
              </div>

              {selectedBlock.type === 'docs-widget' && (
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0b1322] dark:text-[#f8fafc] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(selectedBlock.includePreviewPhotos)}
                    onChange={(e) =>
                      updateBlock(
                        selectedBlock.id,
                        { includePreviewPhotos: e.target.checked },
                        true
                      )
                    }
                    className="w-4 h-4 accent-[#1d4ed8]"
                  />
                  Tampilkan Galeri Foto Pratinjau Beranda
                </label>
              )}

              <div className="p-3 rounded-xl skeuo-well space-y-2">
                <label className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedBlock.showHeaderButton !== false}
                    onChange={(e) =>
                      updateBlock(
                        selectedBlock.id,
                        { showHeaderButton: e.target.checked },
                        true
                      )
                    }
                    className="w-4 h-4 accent-[#1d4ed8]"
                  />
                  Tampilkan Tombol Header Widget
                </label>
                {selectedBlock.showHeaderButton !== false && (
                  <div className="space-y-2">
                    <input
                      type="text"
                      aria-label="Teks tombol header widget"
                      placeholder={
                        selectedBlock.type === 'projects-widget'
                          ? 'Semua Proyek'
                          : 'Buka Arsip'
                      }
                      value={selectedBlock.buttonText || ''}
                      onChange={(e) =>
                        updateBlock(selectedBlock.id, {
                          buttonText: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-[#0f1522] border border-slate-300/60 dark:border-white/10 text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
                    />
                    {renderHrefSelector(
                      selectedBlock.buttonHref ||
                        (selectedBlock.type === 'projects-widget'
                          ? '/projects'
                          : '/documentation'),
                      (nextHref) =>
                        updateBlock(
                          selectedBlock.id,
                          { buttonHref: nextHref },
                          true
                        ),
                      'inspector-widget-href',
                      'Tujuan Tombol Header'
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {(selectedBlock.type === 'about-intro-widget' ||
            selectedBlock.type === 'about-possibilities-widget' ||
            selectedBlock.type === 'about-roadmap-widget' ||
            selectedBlock.type === 'about-keychain-widget' ||
            selectedBlock.type === 'about-programs-widget') && (
            <div className="p-3.5 rounded-xl skeuo-well space-y-3">
              <p className="text-xs text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
                Bagian bawaan halaman Tentang ini dapat digeser, diubah ukuran,
                atau dihapus. Untuk mengedit isi teks, foto item Peluang, foto
                tahap Peta Jalan, maupun mode foto/OLED Proyek Perdana, buka
                Editor Tentang.
              </p>
              <button
                type="button"
                onClick={() => {
                  edit.setCanvasEditPage(null);
                  edit.openStudioTab('about');
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                Edit Isi &amp; Gambar Bagian Ini
              </button>
            </div>
          )}

          {selectedBlock.type === 'image' && (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="inspector-img-url"
                  className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1"
                >
                  URL Gambar atau Unggah
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="inspector-img-url"
                    type="text"
                    value={selectedBlock.imageUrl}
                    onChange={(e) =>
                      updateBlock(selectedBlock.id, { imageUrl: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl skeuo-well text-xs font-medium text-[#0b1322] dark:text-[#f8fafc]"
                  />
                  {edit.canUploadDirectly && (
                    <label
                      aria-label="Unggah pengganti gambar blok"
                      className="p-2 rounded-xl skeuo-btn-key cursor-pointer shrink-0"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#1d4ed8]" />
                      <input
                        type="file"
                        accept="image/*"
                        disabled={saving}
                        className="sr-only"
                        onChange={(e) =>
                          void handleReplaceBlockImage(selectedBlock.id, e)
                        }
                      />
                    </label>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="inspector-img-caption"
                  className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1"
                >
                  Keterangan Foto (Caption)
                </label>
                <input
                  id="inspector-img-caption"
                  type="text"
                  value={selectedBlock.caption || ''}
                  onChange={(e) =>
                    updateBlock(selectedBlock.id, { caption: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl skeuo-well text-xs font-medium text-[#0b1322] dark:text-[#f8fafc]"
                />
              </div>
            </div>
          )}

          {/* Gaya Bingkai & Lapisan */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="inspector-variant"
                className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1"
              >
                Gaya Bingkai
              </label>
              <select
                id="inspector-variant"
                value={selectedBlock.variant}
                onChange={(e) =>
                  updateBlock(
                    selectedBlock.id,
                    { variant: e.target.value as CanvasBlockVariant },
                    true
                  )
                }
                className="w-full px-2.5 py-2 rounded-xl skeuo-well text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc]"
              >
                <option value="card">Kartu Skeuo</option>
                <option value="well">Panel Cekung</option>
                <option value="oled">Panel Gelap OLED</option>
                <option value="minimal">Tanpa Bingkai</option>
              </select>
            </div>

            <div>
              <span className="block text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1">
                Urutan Lapisan (Z: {selectedBlock.zIndex})
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateBlock(
                      selectedBlock.id,
                      { zIndex: Math.min(80, selectedBlock.zIndex + 1) },
                      true
                    )
                  }
                  className="flex-1 py-2 rounded-xl skeuo-btn-key text-xs font-bold flex items-center justify-center gap-1 text-[#0b1322] dark:text-[#f8fafc]"
                >
                  <ArrowUp className="w-3 h-3" />
                  Maju
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateBlock(
                      selectedBlock.id,
                      { zIndex: Math.max(1, selectedBlock.zIndex - 1) },
                      true
                    )
                  }
                  className="flex-1 py-2 rounded-xl skeuo-btn-key text-xs font-bold flex items-center justify-center gap-1 text-[#0b1322] dark:text-[#f8fafc]"
                >
                  <ArrowDown className="w-3 h-3" />
                  Mundur
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-300/60 dark:border-white/10">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleDeleteBlock(selectedBlock.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold text-[#b91c1c] dark:text-[#fca5a5] bg-[#fef2f2] dark:bg-[#3b151a] border border-[#fecaca] dark:border-[#7f1d1d]"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Hapus Blok
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => void persistBlocks(localBlocks)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              {saving ? 'Menyimpan...' : 'Terapkan'}
            </button>
          </div>
        </aside>
      )}
    </>
  );
}
