import type { CanvasBlock, CanvasBlockType, PageKey } from '../types.ts';

export const CANVAS_COLUMNS = 24;
export const COLUMN_PCT_STEP = 100 / CANVAS_COLUMNS;
export const VERTICAL_PX_STEP = 16;
export const MIN_BLOCK_WIDTH_PCT = COLUMN_PCT_STEP * 3; // 12.5%
export const MIN_BLOCK_HEIGHT_PX = 80;
export const MAX_BLOCK_HEIGHT_PX = 2400;
export const MAX_CANVAS_Y_PX = 8000;

export type HomeBuiltInSectionId =
  | 'home-sec-intro'
  | 'home-sec-projects'
  | 'home-sec-docs'
  | 'home-sec-cta';

export type AboutBuiltInSectionId =
  | 'about-sec-intro'
  | 'about-sec-possibilities'
  | 'about-sec-roadmap'
  | 'about-sec-keychain'
  | 'about-sec-programs';

export const DEFAULT_HOME_CANVAS_BLOCKS: CanvasBlock[] = [
  {
    id: 'home-sec-intro',
    page: 'home',
    type: 'intro-widget',
    xPct: 0,
    yPx: 32,
    wPct: 100,
    hPx: 560,
    zIndex: 10,
    text: 'Dari Rangkaian Pertama Menuju Prototipe Nyata.',
    subtitle: '',
    textAlign: 'left',
    fontSize: 'xl',
    variant: 'minimal',
    imageUrl: '',
    buttonEnabled: true,
    buttonText: 'Peta Jalan Belajar 5 Tahap',
    buttonHref: '/about#roadmap',
    buttonVariant: 'primary',
    buttonLayout: 'bottom',
  },
  {
    id: 'home-sec-projects',
    page: 'home',
    type: 'projects-widget',
    xPct: 0,
    yPx: 640,
    wPct: 100,
    hPx: 608,
    zIndex: 11,
    text: '',
    subtitle: '',
    textAlign: 'left',
    fontSize: 'xl',
    variant: 'minimal',
    imageUrl: '',
    filterCategory: 'Featured',
    maxItems: 3,
    showHeaderButton: true,
    buttonText: 'Semua Proyek',
    buttonHref: '/projects',
  },
  {
    id: 'home-sec-docs',
    page: 'home',
    type: 'docs-widget',
    xPct: 0,
    yPx: 1296,
    wPct: 100,
    hPx: 960,
    zIndex: 12,
    text: '',
    subtitle: '',
    textAlign: 'left',
    fontSize: 'xl',
    variant: 'minimal',
    imageUrl: '',
    filterCategory: 'Featured',
    maxItems: 3,
    includePreviewPhotos: true,
    showHeaderButton: true,
    buttonText: 'Buka Arsip',
    buttonHref: '/documentation',
  },
  {
    id: 'home-sec-cta',
    page: 'home',
    type: 'text',
    xPct: 0,
    yPx: 2304,
    wPct: 100,
    hPx: 272,
    zIndex: 13,
    kicker: 'Pembelajaran Terstruktur, Perangkat Nyata, dan Program Kerja 2027.',
    text: 'Mari Berkembang Bersama VECTOR SMA YPVDP.',
    subtitle:
      'Lihat peluang proyek terapan, lima tahap pembelajaran dari nol hingga otonom, serta program kerja tahunan resmi.',
    textAlign: 'left',
    fontSize: '2xl',
    variant: 'oled',
    imageUrl: '',
    buttonEnabled: true,
    buttonText: 'Tentang VECTOR',
    buttonHref: '/about',
    buttonVariant: 'light',
    buttonLayout: 'right',
  },
];

export function getDefaultHomeSectionBlock(id: HomeBuiltInSectionId): CanvasBlock {
  const found = DEFAULT_HOME_CANVAS_BLOCKS.find((b) => b.id === id);
  return structuredClone(found || DEFAULT_HOME_CANVAS_BLOCKS[0]);
}

export const DEFAULT_ABOUT_CANVAS_BLOCKS: CanvasBlock[] = [
  {
    id: 'about-sec-intro',
    page: 'about',
    type: 'about-intro-widget',
    xPct: 0,
    yPx: 16,
    wPct: 100,
    hPx: 512,
    zIndex: 10,
    text: '',
    subtitle: '',
    textAlign: 'left',
    fontSize: 'xl',
    variant: 'minimal',
    imageUrl: '',
  },
  {
    id: 'about-sec-possibilities',
    page: 'about',
    type: 'about-possibilities-widget',
    xPct: 0,
    yPx: 576,
    wPct: 100,
    hPx: 672,
    zIndex: 11,
    text: '',
    subtitle: '',
    textAlign: 'left',
    fontSize: 'xl',
    variant: 'minimal',
    imageUrl: '',
  },
  {
    id: 'about-sec-roadmap',
    page: 'about',
    type: 'about-roadmap-widget',
    xPct: 0,
    yPx: 1296,
    wPct: 100,
    hPx: 720,
    zIndex: 12,
    text: '',
    subtitle: '',
    textAlign: 'left',
    fontSize: 'xl',
    variant: 'minimal',
    imageUrl: '',
  },
  {
    id: 'about-sec-keychain',
    page: 'about',
    type: 'about-keychain-widget',
    xPct: 0,
    yPx: 2064,
    wPct: 100,
    hPx: 512,
    zIndex: 13,
    text: '',
    subtitle: '',
    textAlign: 'left',
    fontSize: 'xl',
    variant: 'minimal',
    imageUrl: '',
  },
  {
    id: 'about-sec-programs',
    page: 'about',
    type: 'about-programs-widget',
    xPct: 0,
    yPx: 2624,
    wPct: 100,
    hPx: 960,
    zIndex: 14,
    text: '',
    subtitle: '',
    textAlign: 'left',
    fontSize: 'xl',
    variant: 'minimal',
    imageUrl: '',
  },
];

export function getDefaultAboutSectionBlock(id: AboutBuiltInSectionId): CanvasBlock {
  const found = DEFAULT_ABOUT_CANVAS_BLOCKS.find((b) => b.id === id);
  return structuredClone(found || DEFAULT_ABOUT_CANVAS_BLOCKS[0]);
}

export interface AlignmentGuide {
  axis: 'x' | 'y';
  posPct?: number;
  posPx?: number;
  label?: string;
}

export interface SnapRectInput {
  xPct: number;
  yPx: number;
  wPct: number;
  hPx: number;
}

export interface SnapMoveResult {
  xPct: number;
  yPx: number;
  guides: AlignmentGuide[];
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function snapColumnPct(rawPct: number, snapEnabled = true): number {
  if (!snapEnabled) return round2(clampNumber(rawPct, 0, 100));
  const snapped = Math.round(rawPct / COLUMN_PCT_STEP) * COLUMN_PCT_STEP;
  return round2(clampNumber(snapped, 0, 100));
}

export function snapVerticalPx(rawPx: number, snapEnabled = true): number {
  if (!snapEnabled) return Math.round(clampNumber(rawPx, 0, MAX_CANVAS_Y_PX));
  const snapped = Math.round(rawPx / VERTICAL_PX_STEP) * VERTICAL_PX_STEP;
  return Math.round(clampNumber(snapped, 0, MAX_CANVAS_Y_PX));
}

export function clampBlockDimensions(
  wPct: number,
  hPx: number,
  snapEnabled = true
): { wPct: number; hPx: number } {
  const safeW = clampNumber(
    snapEnabled ? snapColumnPct(wPct, true) : wPct,
    MIN_BLOCK_WIDTH_PCT,
    100
  );
  const safeH = clampNumber(
    snapEnabled ? snapVerticalPx(hPx, true) : Math.round(hPx),
    MIN_BLOCK_HEIGHT_PX,
    MAX_BLOCK_HEIGHT_PX
  );
  return {
    wPct: round2(safeW),
    hPx: Math.round(safeH),
  };
}

export function clampBlockPosition(
  rect: SnapRectInput,
  snapEnabled = true
): { xPct: number; yPx: number } {
  const safeW = clampNumber(rect.wPct, MIN_BLOCK_WIDTH_PCT, 100);
  const maxX = Math.max(0, 100 - safeW);
  const rawX = clampNumber(rect.xPct, 0, maxX);
  const snappedX = snapEnabled ? snapColumnPct(rawX, true) : round2(rawX);
  const finalX = round2(clampNumber(snappedX, 0, maxX));
  const finalY = snapVerticalPx(clampNumber(rect.yPx, 0, MAX_CANVAS_Y_PX), snapEnabled);
  return { xPct: finalX, yPx: finalY };
}

export function snapMoveWithGuides(
  movingRect: SnapRectInput,
  siblings: CanvasBlock[],
  snapEnabled = true,
  thresholdPct = 1.8,
  thresholdPx = 12
): SnapMoveResult {
  const guides: AlignmentGuide[] = [];
  const safeW = clampNumber(movingRect.wPct, MIN_BLOCK_WIDTH_PCT, 100);
  const safeH = clampNumber(movingRect.hPx, MIN_BLOCK_HEIGHT_PX, MAX_BLOCK_HEIGHT_PX);
  const maxX = Math.max(0, 100 - safeW);

  let targetX = clampNumber(movingRect.xPct, 0, maxX);
  let targetY = clampNumber(movingRect.yPx, 0, MAX_CANVAS_Y_PX);

  if (!snapEnabled) {
    return {
      xPct: round2(targetX),
      yPx: Math.round(targetY),
      guides,
    };
  }

  // Magnetic snap against canvas centerlines and outer margins
  const centerX = targetX + safeW / 2;
  const xCandidates: Array<{ delta: number; snappedX: number; guidePct: number; label: string }> = [
    { delta: Math.abs(centerX - 50), snappedX: 50 - safeW / 2, guidePct: 50, label: 'Tengah Halaman' },
    { delta: Math.abs(targetX - 0), snappedX: 0, guidePct: 0, label: 'Tepi Kiri' },
    { delta: Math.abs(targetX + safeW - 100), snappedX: 100 - safeW, guidePct: 100, label: 'Tepi Kanan' },
  ];

  for (const sib of siblings) {
    const sibLeft = sib.xPct;
    const sibCenter = sib.xPct + sib.wPct / 2;
    const sibRight = sib.xPct + sib.wPct;

    xCandidates.push(
      { delta: Math.abs(targetX - sibLeft), snappedX: sibLeft, guidePct: sibLeft, label: 'Sejajar Kiri' },
      { delta: Math.abs(centerX - sibCenter), snappedX: sibCenter - safeW / 2, guidePct: sibCenter, label: 'Sejajar Tengah' },
      { delta: Math.abs(targetX + safeW - sibRight), snappedX: sibRight - safeW, guidePct: sibRight, label: 'Sejajar Kanan' }
    );
  }

  xCandidates.sort((a, b) => a.delta - b.delta);
  const bestX = xCandidates[0];
  if (bestX && bestX.delta <= thresholdPct) {
    targetX = clampNumber(bestX.snappedX, 0, maxX);
    guides.push({ axis: 'x', posPct: round2(bestX.guidePct), label: bestX.label });
  } else {
    targetX = clampNumber(snapColumnPct(targetX, true), 0, maxX);
  }

  // Magnetic snap vertically against sibling tops/bottoms
  const yCandidates: Array<{ delta: number; snappedY: number; guidePx: number; label: string }> = [];
  for (const sib of siblings) {
    const sibTop = sib.yPx;
    const sibBottom = sib.yPx + sib.hPx;
    yCandidates.push(
      { delta: Math.abs(targetY - sibTop), snappedY: sibTop, guidePx: sibTop, label: 'Sejajar Atas' },
      { delta: Math.abs(targetY - (sibBottom + 16)), snappedY: sibBottom + 16, guidePx: sibBottom + 16, label: 'Spasi 16px' },
      { delta: Math.abs(targetY + safeH - sibBottom), snappedY: sibBottom - safeH, guidePx: sibBottom, label: 'Sejajar Bawah' }
    );
  }

  yCandidates.sort((a, b) => a.delta - b.delta);
  const bestY = yCandidates[0];
  if (bestY && bestY.delta <= thresholdPx) {
    targetY = clampNumber(bestY.snappedY, 0, MAX_CANVAS_Y_PX);
    guides.push({ axis: 'y', posPx: Math.round(bestY.guidePx), label: bestY.label });
  } else {
    targetY = snapVerticalPx(targetY, true);
  }

  return {
    xPct: round2(targetX),
    yPx: Math.round(targetY),
    guides,
  };
}

export function snapResizeRect(
  startRect: SnapRectInput,
  deltaPctX: number,
  deltaPxY: number,
  handle: 'se' | 'e' | 's',
  snapEnabled = true
): SnapRectInput {
  let nextW = startRect.wPct;
  let nextH = startRect.hPx;

  if (handle === 'se' || handle === 'e') {
    const maxW = Math.max(MIN_BLOCK_WIDTH_PCT, 100 - startRect.xPct);
    const rawW = clampNumber(startRect.wPct + deltaPctX, MIN_BLOCK_WIDTH_PCT, maxW);
    nextW = clampNumber(snapEnabled ? snapColumnPct(rawW, true) : round2(rawW), MIN_BLOCK_WIDTH_PCT, maxW);
  }

  if (handle === 'se' || handle === 's') {
    const rawH = clampNumber(startRect.hPx + deltaPxY, MIN_BLOCK_HEIGHT_PX, MAX_BLOCK_HEIGHT_PX);
    nextH = clampNumber(
      snapEnabled ? snapVerticalPx(rawH, true) : Math.round(rawH),
      MIN_BLOCK_HEIGHT_PX,
      MAX_BLOCK_HEIGHT_PX
    );
  }

  return {
    xPct: round2(startRect.xPct),
    yPx: Math.round(startRect.yPx),
    wPct: round2(nextW),
    hPx: Math.round(nextH),
  };
}

export function tidyBlockToGrid(block: CanvasBlock): CanvasBlock {
  const { wPct, hPx } = clampBlockDimensions(block.wPct, block.hPx, true);
  const { xPct, yPx } = clampBlockPosition({ xPct: block.xPct, yPx: block.yPx, wPct, hPx }, true);
  return {
    ...block,
    xPct,
    yPx,
    wPct,
    hPx,
  };
}

export function createStarterCanvasBlock(params: {
  id: string;
  page: PageKey;
  type: CanvasBlockType;
  existingOnPage: CanvasBlock[];
  imageUrl?: string;
  text?: string;
  subtitle?: string;
  preferredY?: number;
  withButton?: boolean;
  filterCategory?: string;
}): CanvasBlock {
  const isImage = params.type === 'image';
  const isWidget =
    params.type === 'intro-widget' ||
    params.type === 'projects-widget' ||
    params.type === 'docs-widget' ||
    params.type === 'about-intro-widget' ||
    params.type === 'about-possibilities-widget' ||
    params.type === 'about-roadmap-widget' ||
    params.type === 'about-keychain-widget' ||
    params.type === 'about-programs-widget';

  const defaultW = isWidget
    ? 100
    : params.withButton
      ? 100
      : isImage
        ? round2(COLUMN_PCT_STEP * 8)
        : round2(COLUMN_PCT_STEP * 9);
  const defaultH =
    params.type === 'intro-widget'
      ? 560
      : params.type === 'projects-widget'
        ? 608
        : params.type === 'docs-widget'
          ? 768
          : params.type === 'about-intro-widget'
            ? 512
            : params.type === 'about-possibilities-widget'
              ? 672
              : params.type === 'about-roadmap-widget'
                ? 720
                : params.type === 'about-keychain-widget'
                  ? 512
                  : params.type === 'about-programs-widget'
                    ? 960
                    : params.withButton
                      ? 256
                      : isImage
                        ? 224
                        : 192;

  const count = params.existingOnPage.length;
  const maxZ = params.existingOnPage.reduce((acc, b) => Math.max(acc, b.zIndex), 10);

  const rawX =
    isWidget || params.withButton
      ? 0
      : count % 2 === 0
        ? COLUMN_PCT_STEP * 2
        : COLUMN_PCT_STEP * 12;

  const bottomOfExisting = params.existingOnPage.reduce(
    (maxBottom, b) => Math.max(maxBottom, b.yPx + b.hPx),
    0
  );
  const baseY =
    typeof params.preferredY === 'number'
      ? params.preferredY
      : bottomOfExisting > 0
        ? bottomOfExisting + 32
        : 32;

  const { wPct, hPx } = clampBlockDimensions(defaultW, defaultH, true);
  const { xPct, yPx } = clampBlockPosition({ xPct: rawX, yPx: baseY, wPct, hPx }, true);

  if (params.type === 'projects-widget') {
    return {
      id: params.id,
      page: params.page,
      type: 'projects-widget',
      xPct,
      yPx,
      wPct,
      hPx,
      zIndex: maxZ + 1,
      text: params.text ?? 'Proyek Pilihan VECTOR',
      subtitle:
        params.subtitle ??
        'Karya perangkat keras, simpul IoT ESP32, dan prototipe robotika anggota.',
      textAlign: 'left',
      fontSize: 'xl',
      variant: 'minimal',
      imageUrl: '',
      filterCategory: params.filterCategory ?? 'Featured',
      maxItems: 3,
      showHeaderButton: true,
      buttonText: 'Semua Proyek',
      buttonHref: '/projects',
    };
  }

  if (params.type === 'docs-widget') {
    return {
      id: params.id,
      page: params.page,
      type: 'docs-widget',
      xPct,
      yPx,
      wPct,
      hPx,
      zIndex: maxZ + 1,
      text: params.text ?? 'Dokumentasi Aktivitas & Workshop',
      subtitle:
        params.subtitle ??
        'Sorotan sesi praktik laboratorium, perakitan komponen, dan kegiatan VECTOR.',
      textAlign: 'left',
      fontSize: 'xl',
      variant: 'minimal',
      imageUrl: '',
      filterCategory: params.filterCategory ?? 'Featured',
      maxItems: 3,
      includePreviewPhotos: false,
      showHeaderButton: true,
      buttonText: 'Buka Arsip',
      buttonHref: '/documentation',
    };
  }

  if (params.type === 'intro-widget') {
    return {
      id: params.id,
      page: params.page,
      type: 'intro-widget',
      xPct,
      yPx,
      wPct,
      hPx,
      zIndex: maxZ + 1,
      text: 'Dari Rangkaian Pertama Menuju Prototipe Nyata.',
      subtitle: '',
      textAlign: 'left',
      fontSize: 'xl',
      variant: 'minimal',
      imageUrl: '',
      buttonEnabled: true,
      buttonText: 'Peta Jalan Belajar 5 Tahap',
      buttonHref: '/about#roadmap',
      buttonVariant: 'primary',
      buttonLayout: 'bottom',
    };
  }

  if (
    params.type === 'about-intro-widget' ||
    params.type === 'about-possibilities-widget' ||
    params.type === 'about-roadmap-widget' ||
    params.type === 'about-keychain-widget' ||
    params.type === 'about-programs-widget'
  ) {
    return {
      id: params.id,
      page: params.page,
      type: params.type,
      xPct,
      yPx,
      wPct,
      hPx,
      zIndex: maxZ + 1,
      text: params.text ?? '',
      subtitle: params.subtitle ?? '',
      textAlign: 'left',
      fontSize: 'xl',
      variant: 'minimal',
      imageUrl: '',
    };
  }

  return {
    id: params.id,
    page: params.page,
    type: params.type,
    xPct,
    yPx,
    wPct,
    hPx,
    zIndex: maxZ + 1,
    kicker: params.withButton
      ? 'Pembelajaran Terstruktur, Perangkat Nyata, dan Program Kerja 2027.'
      : '',
    text:
      params.text ??
      (isImage
        ? 'Foto Baru'
        : params.withButton
          ? 'Kartu Informasi, Gambar & Tombol Aksi'
          : 'Catatan atau Sorotan Baru'),
    subtitle:
      params.subtitle ??
      (isImage
        ? ''
        : params.withButton
          ? 'Tambahkan teks, foto (atas/kiri/kanan), serta tombol menuju halaman atau URL tujuan di inspektor blok.'
          : 'Klik blok ini di Mode Kanvas untuk mengubah teks, menambahkan foto, ukuran, tombol, dan posisi snap.'),
    textAlign: 'left',
    fontSize: params.withButton ? '2xl' : 'lg',
    variant: params.withButton ? 'oled' : 'card',
    imageUrl: params.imageUrl ?? (isImage ? '/images/doc-workshop-esp32.svg' : ''),
    imagePosition: 'top',
    caption: isImage ? 'Tambahan visual halaman' : '',
    aspectLock: isImage,
    buttonEnabled: Boolean(params.withButton),
    buttonText: params.withButton ? 'Jelajahi Sekarang' : 'Lihat Detail',
    buttonHref: '/projects',
    buttonVariant: params.withButton ? 'light' : 'primary',
    buttonLayout: params.withButton ? 'right' : 'bottom',
  };
}

export function getRequiredCanvasHeightPx(blocks: CanvasBlock[]): number {
  if (blocks.length === 0) return 0;
  return blocks.reduce((maxH, block) => Math.max(maxH, block.yPx + block.hPx + 64), 0);
}

