import type {
  AboutConfig,
  CanvasBlock,
  CanvasBlockAlign,
  CanvasBlockType,
  CanvasBlockVariant,
  CanvasButtonLayout,
  CanvasButtonVariant,
  CanvasFontSize,
  CanvasImagePosition,
  CategoryOption,
  DocumentationCategory,
  DocumentationItem,
  DocumentationType,
  KeychainMediaMode,
  LandingConfig,
  OledPatternType,
  PageKey,
  ProjectCategory,
  ProjectItem,
  StudioConfig,
} from '../types.ts';
import {
  DEFAULT_DOC_CATEGORIES,
  DEFAULT_PROJECT_CATEGORIES,
} from './labels.ts';
import {
  MAX_BLOCK_HEIGHT_PX,
  MAX_CANVAS_Y_PX,
  MIN_BLOCK_HEIGHT_PX,
  MIN_BLOCK_WIDTH_PCT,
} from './snapLayout.ts';

export const FIRESTORE_ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
export const MAX_ID_LENGTH = 128;
export const MAX_MEDIA_DATA_URL_LENGTH = 750000;
export const ALLOWED_MEDIA_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
] as const;

export const ALLOWED_PROJECT_CATEGORIES: ProjectCategory[] = [
  'IoT & ESP32',
  'Robotics',
  'Electronics',
  'Embedded Systems',
];

export const ALLOWED_DOC_TYPES: DocumentationType[] = [
  'photo',
  'youtube',
  'instagram',
];

export const ALLOWED_DOC_CATEGORIES: DocumentationCategory[] = [
  'Activity',
  'Workshop',
  'Event',
  'Development',
];

export const ALLOWED_OLED_PATTERNS: OledPatternType[] = [
  'smiley',
  'wink',
  'robot',
  'heart',
  'wave',
];

export function isValidFirestoreId(value: string): boolean {
  return (
    typeof value === 'string' &&
    value.length >= 1 &&
    value.length <= MAX_ID_LENGTH &&
    FIRESTORE_ID_PATTERN.test(value)
  );
}

export function clampString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function slugifyFirestoreId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  if (cleaned && FIRESTORE_ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now()}`;
}

export function sanitizeLandingPayload(landing: LandingConfig): LandingConfig {
  return {
    heroKicker: clampString(landing.heroKicker, 200) || 'VECTOR',
    heroImageUrl:
      clampString(landing.heroImageUrl, 2048) || '/images/hero-vector-lab.svg',
    heroHeadline: clampString(landing.heroHeadline, 300) || 'VECTOR',
    heroSubheadline: clampString(landing.heroSubheadline, 2000),
    introSectionTitle: clampString(landing.introSectionTitle, 300) || 'VECTOR',
    introSectionBody: clampString(landing.introSectionBody, 3000),
    disciplines: (Array.isArray(landing.disciplines) ? landing.disciplines : [])
      .slice(0, 12)
      .map((d, i) => ({
        index: clampString(d.index, 20) || String(i + 1).padStart(2, '0'),
        title: clampString(d.title, 150) || 'Bidang',
        description: clampString(d.description, 1000),
      })),
    featuredProjectsTitle: clampString(landing.featuredProjectsTitle, 200),
    featuredProjectsSubtitle: clampString(landing.featuredProjectsSubtitle, 1000),
    featuredDocsTitle: clampString(landing.featuredDocsTitle, 200),
    featuredDocsSubtitle: clampString(landing.featuredDocsSubtitle, 1000),
    previewPhotos: (
      Array.isArray(landing.previewPhotos) ? landing.previewPhotos : []
    )
      .slice(0, 24)
      .map((p, i) => ({
        id: isValidFirestoreId(p.id) ? p.id : `lp-${i + 1}-${Date.now()}`,
        imageUrl: clampString(p.imageUrl, 2048),
        caption: clampString(p.caption, 300),
        categoryLabel: clampString(p.categoryLabel, 80) || 'Aktivitas',
      })),
    ctaKicker: clampString(landing.ctaKicker, 200),
    ctaTitle: clampString(landing.ctaTitle, 300),
    ctaBody: clampString(landing.ctaBody, 2000),
  };
}

export function sanitizeAboutPayload(about: AboutConfig): AboutConfig {
  const rawSlug = clampString(about.keychainProjectSlug, 128);
  const safeSlug =
    rawSlug === '' || isValidFirestoreId(rawSlug)
      ? rawSlug
      : slugifyFirestoreId(rawSlug, 'keychain');

  const safeOled = (
    Array.isArray(about.oledScreens) ? about.oledScreens : []
  )
    .slice(0, 12)
    .map((s) => ({
      label: clampString(s.label, 80) || 'Smiley',
      pattern: ALLOWED_OLED_PATTERNS.includes(s.pattern) ? s.pattern : 'smiley',
    }));

  if (safeOled.length === 0) {
    safeOled.push({ label: 'Smiley', pattern: 'smiley' });
  }

  const keychainMediaMode: KeychainMediaMode =
    about.keychainMediaMode === 'image' || about.keychainMediaMode === 'both'
      ? about.keychainMediaMode
      : 'oled';

  return {
    introTitle: clampString(about.introTitle, 300) || 'VECTOR',
    introParagraph1: clampString(about.introParagraph1, 3000),
    introParagraph2: clampString(about.introParagraph2, 3000),
    charterPeriodLabel: clampString(about.charterPeriodLabel, 200),
    organizationName: clampString(about.organizationName, 150) || 'VECTOR',
    chairpersonName: clampString(about.chairpersonName, 150),
    coreFocus: clampString(about.coreFocus, 250),
    primaryPlatform: clampString(about.primaryPlatform, 250),
    footerDescription: clampString(about.footerDescription, 1500),
    possibilities: (
      Array.isArray(about.possibilities) ? about.possibilities : []
    )
      .slice(0, 20)
      .map((item, i) => ({
        id: isValidFirestoreId(item.id) ? item.id : `poss-${i + 1}`,
        title: clampString(item.title, 200),
        summary: clampString(item.summary, 1500),
        focus: clampString(item.focus, 200),
        hardware: clampString(item.hardware, 400),
        imageUrl: clampString(item.imageUrl, 2048),
      })),
    roadmapStages: (
      Array.isArray(about.roadmapStages) ? about.roadmapStages : []
    )
      .slice(0, 20)
      .map((st, i) => ({
        stage: clampString(st.stage, 20) || String(i + 1).padStart(2, '0'),
        title: clampString(st.title, 200),
        duration: clampString(st.duration, 100),
        summary: clampString(st.summary, 1500),
        topics: (Array.isArray(st.topics) ? st.topics : [])
          .map((t) => clampString(t, 400))
          .filter(Boolean)
          .slice(0, 20),
        imageUrl: clampString(st.imageUrl, 2048),
      })),
    keychainTitle: clampString(about.keychainTitle, 300),
    keychainDescription: clampString(about.keychainDescription, 3000),
    keychainProjectSlug: safeSlug,
    keychainImageUrl: clampString(about.keychainImageUrl, 2048),
    keychainMediaMode,
    oledScreens: safeOled,
    workPrograms: (
      Array.isArray(about.workPrograms) ? about.workPrograms : []
    )
      .slice(0, 20)
      .map((wp, i) => ({
        number: clampString(wp.number, 20) || String(i + 1).padStart(2, '0'),
        title: clampString(wp.title, 300),
        period: clampString(wp.period, 120),
        mentor: clampString(wp.mentor, 150),
        objectives: clampString(wp.objectives, 2000),
        outcomes: clampString(wp.outcomes, 2000),
      })),
    workProgramPdfUrl: clampString(about.workProgramPdfUrl, 2048),
  };
}

export function sanitizeProjectPayload(
  project: ProjectItem,
  sortOrder = 0
): ProjectItem & { sortOrder: number } {
  const id = isValidFirestoreId(project.id)
    ? project.id
    : slugifyFirestoreId(project.title || 'project', 'proj');
  const slug = isValidFirestoreId(project.slug)
    ? project.slug
    : slugifyFirestoreId(project.title || id, 'proj');
  const category = clampString(project.category, 64) || 'IoT & ESP32';

  return {
    id,
    slug,
    title: clampString(project.title, 200) || 'Proyek VECTOR',
    category,
    year: clampString(project.year, 20) || '2027',
    status: clampString(project.status, 100) || 'Prototipe',
    shortDescription:
      clampString(project.shortDescription, 1000) || 'Proyek teknik VECTOR.',
    thumbnailUrl: clampString(project.thumbnailUrl, 2048),
    overview: clampString(project.overview, 5000),
    problemStatement: clampString(project.problemStatement, 5000),
    objectives: (Array.isArray(project.objectives) ? project.objectives : [])
      .map((o) => clampString(o, 500))
      .filter(Boolean)
      .slice(0, 20),
    howItWorks: clampString(project.howItWorks, 5000),
    components: (Array.isArray(project.components) ? project.components : [])
      .slice(0, 40)
      .map((c) => ({
        name: clampString(c.name, 200),
        role: clampString(c.role, 400),
      }))
      .filter((c) => c.name.length > 0),
    developmentProcess: (
      Array.isArray(project.developmentProcess) ? project.developmentProcess : []
    )
      .slice(0, 25)
      .map((s) => ({
        step: clampString(s.step, 200),
        detail: clampString(s.detail, 1000),
      }))
      .filter((s) => s.step.length > 0),
    galleryImages: (
      Array.isArray(project.galleryImages) ? project.galleryImages : []
    )
      .map((g) => clampString(g, 2048))
      .filter(Boolean)
      .slice(0, 20),
    videoUrl: clampString(project.videoUrl, 2048),
    resultsOutcomes: clampString(project.resultsOutcomes, 5000),
    featuredOnLanding: Boolean(project.featuredOnLanding),
    sortOrder,
  };
}

export function sanitizeDocumentationPayload(
  item: DocumentationItem,
  sortOrder = 0
): DocumentationItem & { sortOrder: number } {
  const id = isValidFirestoreId(item.id)
    ? item.id
    : slugifyFirestoreId(item.title || 'doc', 'doc');
  const type = ALLOWED_DOC_TYPES.includes(item.type) ? item.type : 'photo';
  const category = clampString(item.category, 64) || 'Activity';

  return {
    id,
    title: clampString(item.title, 200) || 'Dokumentasi VECTOR',
    type,
    category,
    date: clampString(item.date, 32) || new Date().toISOString().slice(0, 10),
    description: clampString(item.description, 3000),
    imageUrl: clampString(item.imageUrl, 2048),
    externalUrl: clampString(item.externalUrl, 2048),
    featuredOnLanding: Boolean(item.featuredOnLanding),
    sortOrder,
  };
}

export function sanitizeIdeaInput(authorName: string, description: string): {
  authorName: string;
  description: string;
} {
  const safeAuthor = clampString(authorName, 80);
  const safeDesc = clampString(description, 1200);

  if (safeAuthor.length < 1) {
    throw new Error('Nama wajib diisi.');
  }
  if (safeDesc.length < 3) {
    throw new Error('Deskripsi ide minimal terdiri dari 3 karakter.');
  }
  return {
    authorName: safeAuthor,
    description: safeDesc,
  };
}

export const ALLOWED_PAGE_KEYS: PageKey[] = [
  'home',
  'projects',
  'ideas',
  'documentation',
  'about',
];

export const ALLOWED_BLOCK_VARIANTS: CanvasBlockVariant[] = [
  'card',
  'well',
  'oled',
  'minimal',
];

export const ALLOWED_FONT_SIZES: CanvasFontSize[] = [
  'sm',
  'base',
  'lg',
  'xl',
  '2xl',
];

export const ALLOWED_BLOCK_ALIGNS: CanvasBlockAlign[] = [
  'left',
  'center',
  'right',
];

export const ALLOWED_BLOCK_TYPES: CanvasBlockType[] = [
  'text',
  'image',
  'intro-widget',
  'projects-widget',
  'docs-widget',
  'about-intro-widget',
  'about-possibilities-widget',
  'about-roadmap-widget',
  'about-keychain-widget',
  'about-programs-widget',
];

export const ALLOWED_BUTTON_VARIANTS: CanvasButtonVariant[] = [
  'primary',
  'coral',
  'light',
];

export const ALLOWED_BUTTON_LAYOUTS: CanvasButtonLayout[] = ['right', 'bottom'];

export const ALLOWED_IMAGE_POSITIONS: CanvasImagePosition[] = [
  'top',
  'left',
  'right',
];

function sanitizeCategoryList(
  rawList: unknown,
  fallback: CategoryOption[]
): CategoryOption[] {
  if (!Array.isArray(rawList)) {
    return structuredClone(fallback);
  }
  const seen = new Set<string>();
  const out: CategoryOption[] = [];
  for (const raw of rawList.slice(0, 24)) {
    const id = clampString((raw as CategoryOption | undefined)?.id, 64);
    const label = clampString((raw as CategoryOption | undefined)?.label, 64) || id;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push({ id, label });
  }
  return out;
}

function sanitizeOrderIds(rawOrder: unknown, maxLen: number): string[] {
  if (!Array.isArray(rawOrder)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const val of rawOrder.slice(0, maxLen)) {
    const id = clampString(val, MAX_ID_LENGTH);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

export function sanitizeStudioPayload(studio: StudioConfig | undefined): StudioConfig {
  const rawTexts = studio?.pageTexts && typeof studio.pageTexts === 'object'
    ? studio.pageTexts
    : {};
  const safeTexts: Record<string, string> = {};
  for (const [rawKey, rawVal] of Object.entries(rawTexts).slice(0, 120)) {
    const safeKey = clampString(rawKey, 80);
    if (!safeKey || !/^[a-zA-Z0-9_.\-]+$/.test(safeKey)) continue;
    safeTexts[safeKey] = clampString(rawVal, 1500);
  }

  const rawBlocks = Array.isArray(studio?.canvasBlocks) ? studio.canvasBlocks : [];
  const safeBlocks: CanvasBlock[] = rawBlocks.slice(0, 64).map((blk, i) => {
    const page: PageKey = ALLOWED_PAGE_KEYS.includes(blk?.page) ? blk.page : 'home';
    const type: CanvasBlockType = ALLOWED_BLOCK_TYPES.includes(blk?.type)
      ? blk.type
      : 'text';
    const variant: CanvasBlockVariant = ALLOWED_BLOCK_VARIANTS.includes(blk?.variant)
      ? blk.variant
      : 'card';
    const fontSize: CanvasFontSize = ALLOWED_FONT_SIZES.includes(blk?.fontSize)
      ? blk.fontSize
      : 'lg';
    const textAlign: CanvasBlockAlign = ALLOWED_BLOCK_ALIGNS.includes(blk?.textAlign)
      ? blk.textAlign
      : 'left';
    const buttonVariant: CanvasButtonVariant = ALLOWED_BUTTON_VARIANTS.includes(
      blk?.buttonVariant as CanvasButtonVariant
    )
      ? (blk.buttonVariant as CanvasButtonVariant)
      : 'primary';
    const buttonLayout: CanvasButtonLayout = ALLOWED_BUTTON_LAYOUTS.includes(
      blk?.buttonLayout as CanvasButtonLayout
    )
      ? (blk.buttonLayout as CanvasButtonLayout)
      : 'bottom';
    const imagePosition: CanvasImagePosition = ALLOWED_IMAGE_POSITIONS.includes(
      blk?.imagePosition as CanvasImagePosition
    )
      ? (blk.imagePosition as CanvasImagePosition)
      : 'top';

    const rawW = Number(blk?.wPct);
    const wPct = Number.isFinite(rawW)
      ? Math.min(100, Math.max(MIN_BLOCK_WIDTH_PCT, Math.round(rawW * 100) / 100))
      : 33.33;
    const rawH = Number(blk?.hPx);
    const hPx = Number.isFinite(rawH)
      ? Math.min(MAX_BLOCK_HEIGHT_PX, Math.max(MIN_BLOCK_HEIGHT_PX, Math.round(rawH)))
      : 160;
    const maxX = Math.max(0, 100 - wPct);
    const rawX = Number(blk?.xPct);
    const xPct = Number.isFinite(rawX) ? Math.min(maxX, Math.max(0, Math.round(rawX * 100) / 100)) : 0;
    const rawY = Number(blk?.yPx);
    const yPx = Number.isFinite(rawY) ? Math.min(MAX_CANVAS_Y_PX, Math.max(0, Math.round(rawY))) : 128;
    const rawZ = Number(blk?.zIndex);
    const zIndex = Number.isFinite(rawZ) ? Math.min(50, Math.max(1, Math.round(rawZ))) : 10 + i;
    const rawMaxItems = Number(blk?.maxItems);
    const maxItems = Number.isFinite(rawMaxItems)
      ? Math.min(12, Math.max(1, Math.round(rawMaxItems)))
      : 3;

    return {
      id: isValidFirestoreId(blk?.id) ? blk.id : `blk-${Date.now()}-${i}`,
      page,
      type,
      xPct,
      yPx,
      wPct,
      hPx,
      zIndex,
      kicker: clampString(blk?.kicker, 200),
      text: clampString(blk?.text, 500),
      subtitle: clampString(blk?.subtitle, 1500),
      textAlign,
      fontSize,
      variant,
      imageUrl: clampString(blk?.imageUrl, 2048),
      imagePosition,
      caption: clampString(blk?.caption, 300),
      aspectLock: Boolean(blk?.aspectLock),
      buttonEnabled: Boolean(blk?.buttonEnabled),
      buttonText: clampString(blk?.buttonText, 80),
      buttonHref: clampString(blk?.buttonHref, 512),
      buttonVariant,
      buttonLayout,
      filterCategory: clampString(blk?.filterCategory, 64) || 'Featured',
      maxItems,
      includePreviewPhotos: Boolean(blk?.includePreviewPhotos),
      showHeaderButton: blk?.showHeaderButton !== false,
    };
  });

  return {
    pageTexts: safeTexts,
    canvasBlocks: safeBlocks,
    projectCategories: sanitizeCategoryList(
      studio?.projectCategories,
      DEFAULT_PROJECT_CATEGORIES
    ),
    documentationCategories: sanitizeCategoryList(
      studio?.documentationCategories,
      DEFAULT_DOC_CATEGORIES
    ),
    projectOrder: sanitizeOrderIds(studio?.projectOrder, 100),
    documentationOrder: sanitizeOrderIds(studio?.documentationOrder, 150),
    homeCanvasSeeded: studio?.homeCanvasSeeded !== false,
    aboutCanvasSeeded: studio?.aboutCanvasSeeded !== false,
  };
}

export function sortIdeasByTopUpvotes<
  T extends { upvotes: number; netScore: number; createdAtMs: number }
>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (b.upvotes !== a.upvotes) {
      return b.upvotes - a.upvotes;
    }
    if (b.netScore !== a.netScore) {
      return b.netScore - a.netScore;
    }
    return b.createdAtMs - a.createdAtMs;
  });
}

